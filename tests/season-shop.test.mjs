import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {shop,wornItem} from '../worker/season-shop.mjs';
import {handleGameRecordRequest} from '../worker/game-records.mjs';

const url='https://local.test/api/account/game-records/shop';
const now=Date.parse('2026-05-25T12:00:00+09:00');
function req(item,action='buy',season='2026-1',origin='https://local.test'){
  return new Request(url,{method:item?'POST':'GET',headers:{origin,'content-type':'application/json',
    cookie:'kc_session='+'a'.repeat(64),'x-kidscade-login':'a'},
    body:item?JSON.stringify({item,action,season,price:0,student:'b'}):undefined});
}
function setup(t){
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  for(const m of ['0002_student_accounts','0022_season_bests','0023_season_shop','0023_season_shop'])
    db.exec(readFileSync('migrations/'+m+'.sql','utf8'));
  db.exec("INSERT INTO kidscade_classes VALUES('c','C','class','2026')");
  for(const id of ['a','b'])db.prepare("INSERT INTO student_accounts(id,login_id,class_id,pin_hash,created_at,updated_at) VALUES(?,?,'c','x','2026','2026')").run(id,id);
  db.prepare("INSERT INTO student_sessions VALUES(?,'a','2026','2099-01-01')").run(createHash('sha256').update('a'.repeat(64)).digest('hex'));
  const DB={prepare:sql=>({bind:(...args)=>({
    first:()=>db.prepare(sql).get(...args),all:()=>({results:db.prepare(sql).all(...args)}),
    run:()=>db.prepare(sql).run(...args)
  })})};
  const score=(n,season='2026-1')=>db.prepare("INSERT OR REPLACE INTO season_bests VALUES('a',?,'math_pi_memory','challenge_v1',?)").run(season,n);
  const send=async(item,action,time=now,season)=> (await shop(req(item,action,season),DB,'a',time)).json();
  return {DB,score,send,db};
}
test('replays, different item race and student isolation',async t=>{
  const {DB,score,send}=setup(t);
  score(20);
  await Promise.all([send('cape'),send('cape'),send('orbit')]);
  const state=await send();
  assert.equal(state.earned,300);
  assert.equal(state.items.filter(i=>i.owned).length,1);
  assert.ok([200,300].includes(state.spent));
  assert.equal((await (await shop(req(),DB,'b',now)).json()).spent,0);
  assert.equal((await send('crown')).ok,false);
});
test('30 days crosses season, permanent reward survives, expired item cannot be worn or double billed',async t=>{
  const {send,score}=setup(t);
  score(100);
  await send('cape');await send('orbit');await send('crown');
  assert.equal((await send('cape','wear')).items[0].worn,true);
  const next=now+8*86400000;
  const state=await send(null,null,next);
  assert.equal(state.balance,0);
  assert.deepEqual(state.items.map(i=>i.owned),[true,false,true]);
  assert.equal((await send('orbit','wear',next,'2026-2')).ok,false);
  const expiry=now+30*86400000;
  assert.equal((await send('cape','wear',expiry,'2026-2')).ok,false);
  score(100,'2026-2');
  assert.equal((await send('cape','buy',expiry,'2026-2')).items[0].worn,false);
  assert.equal((await send('cape','buy',expiry+31*86400000,'2026-2')).ok,false);
  assert.equal((await send('crown','wear',expiry,'2026-2')).items[2].worn,true);
  assert.equal((await send('crown','remove',expiry,'2026-2')).items[2].worn,false);
});
test('disabled by default, session binding, origin, season and catalog enforced',async t=>{
  const {DB,score}=setup(t);
  const env={DB};
  assert.equal((await handleGameRecordRequest(req(),env)).status,404);
  env.KIDSCADE_SEASON_SHOP='1';
  const bad=req();bad.headers.set('x-kidscade-login','b');
  assert.equal((await handleGameRecordRequest(bad,env)).status,409);
  assert.equal((await handleGameRecordRequest(req(),env)).status,200);
  score(100);
  assert.equal((await shop(req('cape','buy','2026-1','https://other.test'),DB,'a',now)).status,403);
  assert.equal((await shop(req('cape','buy','2025-1'),DB,'a',now)).status,400);
  assert.equal((await shop(req('wardrobe_goal'),DB,'a',now)).status,400);
  await shop(req('crown'),DB,'a',now);
  await shop(req('crown','wear'),DB,'a',now);
  assert.equal((await wornItem(DB,'a')).item,'crown');
  assert.ok(!await wornItem(DB,'b'));
});

import vm from 'node:vm';
test('mock profile preview uses the V4 frame without rewriting avatar or wardrobe',async()=>{
  const make=()=>({style:{},children:[],isConnected:true,
    append(child){this.children.push(child);},replaceChildren(child){this.children=[child];}});
  const host=make();
  const context={document:{createElement:make},Image:class{style={}},
    window:{KidscadeStorage:{getRaw:key=>key==='avatarV4'?'010000000':null},
      KidscadeAvatarV4:{init:async()=>{},frame:code=>'frame-'+code}}};
  vm.runInNewContext(readFileSync('app/platform/season-shop.js','utf8').replaceAll('export async','async'),context);
  for(const id of ['cape','crown','orbit']){
    await context.portrait(host,id);
    assert.match(host.children[0].innerHTML,/<svg/);
    assert.equal(host.children[0].children[0].src,'frame-010000000');
  }
});
