import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { computeClassroomWarScore, normalizeExact10Details, rankGameRecordRows } from '../worker/game-records.mjs';

const root = path.resolve(import.meta.dirname, '..');

test('Classroom War score is recomputed from bounded run details', () => {
  const score = computeClassroomWarScore({
    survivalTenths: 1234,
    kills: 10,
    bossKills: 1,
    hazardsDestroyed: 2,
    maxArmy: 100
  });
  assert.equal(score, 1829);
  assert.equal(computeClassroomWarScore({ survivalTenths: 10, kills: 1, bossKills: 2, hazardsDestroyed: 0, maxArmy: 1 }), null);
});

test('exact 10 second records only accept a literal 10.00 classic result', () => {
  assert.deepEqual(normalizeExact10Details({ targetHundredths: 1000, elapsedHundredths: 1000 }), {
    targetHundredths: 1000,
    elapsedHundredths: 1000
  });
  assert.equal(normalizeExact10Details({ targetHundredths: 1000, elapsedHundredths: 999 }), null);
  assert.equal(normalizeExact10Details({ targetHundredths: 900, elapsedHundredths: 1000 }), null);
});

test('class game records rank high scores and mark the current student', () => {
  const rows = rankGameRecordRows([
    { student_id:'s2', nickname:'감자왕', value:800, details_json:'{"survivalTenths":300}', achieved_at:'2026-09-16T00:02:00.000Z' },
    { student_id:'s1', nickname:'번개토끼', value:1000, details_json:'{"survivalTenths":420}', achieved_at:'2026-09-16T00:03:00.000Z' },
    { student_id:'s3', nickname:'푸른용', value:1000, details_json:'{"survivalTenths":400}', achieved_at:'2026-09-16T00:01:00.000Z' }
  ], 's1');
  assert.equal(rows[0].nickname, '푸른용');
  assert.equal(rows[0].rank, 1);
  assert.equal(rows[1].nickname, '번개토끼');
  assert.equal(rows[1].self, true);
  assert.equal(rows[2].value, 800);
});

test('game record migration and game integrations are included in the Cloudflare artifact', () => {
  const migration = fs.readFileSync(path.join(root, 'migrations/0004_game_records.sql'), 'utf8');
  assert.match(migration, /CREATE TABLE IF NOT EXISTS game_records/);

  const builtClassroomWar = fs.readFileSync(path.join(root, 'dist/games/high_classroom_war_3d/교실전쟁 3D.html'), 'utf8');
  assert.match(builtClassroomWar, /classroom-war-records\.js\?v=20261214-1/);
  assert.match(builtClassroomWar, /classroom-war-records-observer\.js\?v=20260916-1/);
  assert.ok(fs.existsSync(path.join(root, 'dist/classroom-war-records.js')));
  assert.ok(fs.existsSync(path.join(root, 'dist/classroom-war-records-observer.js')));

  const builtTiming = fs.readFileSync(path.join(root, 'dist/딱! 타임 LCD.html'), 'utf8');
  assert.match(builtTiming, /timing-exact10-records\.js\?v=20260916-1/);
  assert.ok(fs.existsSync(path.join(root, 'dist/timing-exact10-records.js')));
});

test('timing client records only classic 10.00 results and uses cumulative metric', () => {
  const client = fs.readFileSync(path.join(root, 'timing-exact10-records.js'), 'utf8');
  assert.match(client, /exact_10_hits/);
  assert.match(client, /activeMode !== 'classic'/);
  assert.match(client, /match\[1\] !== '10\.00'/);
  assert.match(client, /elapsedHundredths: 1000/);

  const worker = fs.readFileSync(path.join(root, 'worker/game-records.mjs'), 'utf8');
  assert.match(worker, /strategy: 'sum'/);
  assert.match(worker, /game_records\.value \+ excluded\.value/);
  assert.match(worker, /TIMING_EXACT_COOLDOWN_MS = 8000/);
});

import {skillFor,piDetails} from '../worker/skill-ranks.mjs';
import {handleGameRecordRequest} from '../worker/game-records.mjs';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import vm from 'node:vm';

test('catalog coverage, unplaced and noncompetitive records',()=>{
  const catalog=JSON.parse(fs.readFileSync('data/games.json'));
  const rows=fs.readFileSync('docs/skill-rank-catalog.md','utf8').split('\n').filter(s=>s.startsWith('| ')).slice(1);
  assert.deepEqual(rows.map(r=>r.split('|')[1].trim()).sort(),(catalog.games||catalog).filter(g=>!g.disabled).map(g=>g.id).sort());
  assert.equal(skillFor('math_timing_lcd',300),null);
  assert.equal(skillFor('math_pi_memory',null).tier,'배치 전');
});

test('each skill scale is monotonic, reaches every tier exactly and caps at legend',()=>{
  for(const [id,marks] of [['math_pi_memory',[0,5,10,20,30,50,100]],['high_classroom_war_3d',[0,1000,2500,5000,8000,12000,20000]]]){
    assert.deepEqual(marks.map(n=>skillFor(id,n).points),[0,200,400,600,750,900,1000]);
    for(let n=1;n<=marks.at(-1)+1;n++){
      const skill=skillFor(id,n);
      assert.ok(skill.points>=skillFor(id,n-1).points && skill.points<=1000);
      if(skill.next)assert.ok(skill.next.target>n);
    }
  }
});

test('server checks full capped challenge against actual game digits',()=>{
  const html=fs.readFileSync('games/math_pi_memory/index.html','utf8');
  const code=html.slice(html.indexOf('function computePiDigits'),html.indexOf('function ensurePi'));
  const digits=vm.runInNewContext(code+';computePiDigits(1200)');
  assert.deepEqual(piDetails({digits:digits.slice(0,1000)}),{count:1000});
  assert.equal(piDetails({digits}),null);
  assert.equal(piDetails({digits:'14159x'}),null);
  for(const [,script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(script);
});

test('SQLite: isolated personal best, replay, forged results, class skill and privacy',async t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  for(const name of ['0002_student_accounts','0004_game_records'])db.exec(fs.readFileSync('migrations/'+name+'.sql','utf8'));
  db.exec("INSERT INTO kidscade_classes VALUES('c','C','class','2026')");
  for(const id of ['a','b']){
    db.prepare("INSERT INTO student_accounts(id,login_id,class_id,pin_hash,created_at,updated_at) VALUES(?,?,'c','x','2026','2026')").run(id,id);
    db.prepare("INSERT INTO student_sessions VALUES(?,?,'2026','2099-01-01')").run(createHash('sha256').update(id.repeat(64)).digest('hex'),id);
  }
  const DB={prepare:sql=>({bind:(...args)=>({
    first:()=>db.prepare(sql).get(...args),all:()=>({results:db.prepare(sql).all(...args)}),
    run:()=>({meta:db.prepare(sql).run(...args)})
  })})};
  const pi={gameId:'math_pi_memory',metric:'digits',mode:'challenge_v1'};
  const war={gameId:'high_classroom_war_3d',metric:'score',mode:'v4'};
  async function call(id,key,body){
    const headers={'content-type':'application/json',cookie:'kc_session='+id.repeat(64),'x-kidscade-login':id};
    const endpoint=body?'submit':'ranking?'+new URLSearchParams(key);
    const req=new Request('https://test.invalid/api/account/game-records/'+endpoint,
      {headers,method:body?'POST':'GET',body:body?JSON.stringify({...key,...body}):undefined});
    return (await handleGameRecordRequest(req,{DB})).json();
  }
  const run={loginId:'a',value:5,details:{digits:'14159'}};
  assert.equal((await call('b',pi,run)).error,'account_changed');
  assert.equal((await call('a',pi,{...run,value:999})).error,'record_value_mismatch');
  assert.ok((await call('a',pi,run)).improved);
  assert.equal((await call('a',pi,run)).improved,false);
  assert.equal((await call('a',pi,{loginId:'a',value:1,details:{digits:'1'}})).best,5);
  assert.equal((await call('a',pi)).skill.tier,'실버');
  assert.equal((await call('b',pi)).best,null);
  assert.equal(db.prepare('SELECT details_json FROM game_records').get().details_json,'{"count":5}');
  const details={survivalTenths:1200,kills:15,bossKills:1,hazardsDestroyed:2,maxArmy:20};
  const impossible={...details,survivalTenths:300};
  assert.equal((await call('a',war,{details:impossible,value:computeClassroomWarScore(impossible)})).error,'invalid_record_details');
  assert.equal((await call('b',war,{loginId:'a',details,value:computeClassroomWarScore(details)})).error,'account_changed');
  const saved=await call('a',war,{details,value:computeClassroomWarScore(details)});
  const board=await call('b',war);
  assert.deepEqual(board.top[0].skill,saved.skill);
  assert.equal(board.top[0].studentId,undefined);
  assert.equal(board.self,null);
});

test('Pi UI loads once, skips lower scores and refuses to submit after student change',async()=>{
  const html=fs.readFileSync('games/math_pi_memory/index.html','utf8');
  const source=html.slice(html.indexOf('  function student()'),html.indexOf('  function computePiDigits'));
  const account={role:'student',loginId:'A'};
  const elements={piRankHome:{},piRankResult:{}};
  const requests=[];
  const context={parent:{KidscadeAccount:{account}},URLSearchParams,$:id=>elements[id],
    fetch:async(url,options)=>{
      requests.push(url);
      const best=options.body?JSON.parse(options.body).value:5;
      return {ok:true,json:async()=>({ok:true,best,skill:skillFor('math_pi_memory',best)})};
    }};
  await vm.runInNewContext(source,context);
  await context.personal('14');
  assert.equal(requests.length,1);
  await context.personal('1415926535');
  assert.match(elements.piRankResult.textContent,/골드/);
  account.loginId='B';
  await context.personal('1415926535897');
  assert.equal(requests.length,2);
  assert.equal(elements.piRankHome.textContent,'');
});
