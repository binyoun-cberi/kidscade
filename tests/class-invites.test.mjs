import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash,randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {handleClassInvite} from '../worker/class-invites.mjs';
import {handleAccountRequest} from '../worker/accounts.mjs';

const origin='https://kidscade.test';
function setup(t){
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  for(const file of ['0002_student_accounts','0012_class_teacher_accounts','0013_teacher_main_profile','0019_class_invites','0019_class_invites'])
    db.exec(readFileSync(new URL('../migrations/'+file+'.sql',import.meta.url),'utf8'));
  db.exec("INSERT INTO kidscade_classes VALUES ('a','AAA','A','2026'),('b','BBB','B','2026')");
  db.exec("INSERT INTO class_teacher_accounts (class_id,login_id,password_hash,password_ciphertext,password_iv,created_at,updated_at) VALUES ('a','KT-AAA','dummy','dummy','dummy','2026','2026')");
  const token='d'.repeat(64);
  db.prepare("INSERT INTO class_teacher_sessions VALUES (?,'a','2026','2099-01-01')").run(createHash('sha256').update(token).digest('hex'));
  const DB={
    prepare(sql){
      const prepare=(...args)=>({
        first:async()=>db.prepare(sql).get(...args),
        all:async()=>({results:db.prepare(sql).all(...args)}),
        run:async()=>({meta:{changes:db.prepare(sql).run(...args).changes}}),
        execute:()=>/^\s*SELECT/i.test(sql)?{results:db.prepare(sql).all(...args)}:
          {meta:{changes:db.prepare(sql).run(...args).changes}}
      });
      return {bind:prepare,...prepare()};
    },
    async batch(items){
      db.exec('BEGIN');
      try{const results=items.map(q=>q.execute());db.exec('COMMIT');return results;}
      catch(e){db.exec('ROLLBACK');throw e;}
    }
  };
  const env={DB,KIDSCADE_CLASS_INVITES:'1',KIDSCADE_ACCOUNT_PEPPER:'fixture'};
  const post=(path,body,teacher=false,from=origin)=>new Request(origin+path,{method:'POST',
    headers:{origin:from,'content-type':'application/json',cookie:teacher?'kc_teacher_session='+token:''},
    body:JSON.stringify(body)});
  const send=(action,data,teacher,from)=>handleClassInvite(post('/api/class-invites/'+action,data,teacher,from),env);
  const manage=(data={})=>send('manage',{classId:'a',action:'issue',capacity:2,hours:1,...data},true);
  const join=(code,changes={})=>send('join',{code,nickname:'별',pin:'123456',requestId:randomUUID(),...changes});
  return {db,env,post,send,manage,join};
}

test('disabled by default, same-origin and class teacher required',async t=>{
  const {env,manage,send}=setup(t);
  delete env.KIDSCADE_CLASS_INVITES;
  assert.equal((await manage()).status,404);
  env.KIDSCADE_CLASS_INVITES='1';
  assert.equal((await send('manage',{classId:'a'})).status,401);
  assert.equal((await send('manage',{classId:'a'},true,'https://elsewhere.test')).status,403);
  assert.equal((await manage({classId:'b'})).status,403);
  assert.equal((await manage({capacity:51})).status,400);
});

test('registration reuses normal student PIN login and never grants staff rights',async t=>{
  const {db,env,post,manage,join}=setup(t);
  const {code}=await (await manage()).json();
  assert.match(code,/^[A-HJ-NP-Z2-9]{10}$/);
  const requestId=randomUUID();
  const first=await join(code,{requestId,role:'teacher',classId:'b'});
  assert.equal(first.headers.get('set-cookie'),null);
  const {loginId}=await first.json();
  assert.ok(loginId);
  assert.equal((await (await join(code,{requestId})).json()).loginId,loginId);
  assert.equal(db.prepare('SELECT count(*) n FROM student_accounts').get().n,1);
  const row=db.prepare('SELECT * FROM student_accounts').get();
  assert.equal(row.class_id,'a');
  assert.ok(row.qr_token_hash && row.pin_ciphertext);
  const login=pin=>handleAccountRequest(post('/api/account/login',{loginId,pin}),env);
  assert.equal((await login('654321')).status,401);
  const result=await login('123456');
  assert.equal(result.status,200);
  assert.equal((await result.json()).account.role,'student');
});

test('a busy class cannot overbook or use a replaced, expired or revoked invite',async t=>{
  const {db,manage,join}=setup(t);
  const issue=async()=> (await (await manage()).json()).code;
  const old=await issue(),code=await issue();
  assert.equal((await join(old)).status,400);
  const attempts=await Promise.all(Array.from({length:12},()=>join(code)));
  assert.equal(attempts.filter(r=>r.status===200).length,2);
  assert.equal(db.prepare('SELECT count(*) n FROM class_join_receipts').get().n,2);
  const expired=await issue();
  db.exec('UPDATE class_invites SET expires_at=0');
  assert.equal((await join(expired)).status,400);
  const last=await issue();
  assert.equal((await manage({action:'revoke'})).status,200);
  assert.equal((await join(last)).status,400);
  assert.equal(db.prepare('SELECT count(*) n FROM student_accounts').get().n,2);
});

test('invalid credentials are refused, attempts are bounded and no plaintext code is stored',async t=>{
  const {db,manage,join}=setup(t);
  const {code}=await (await manage()).json();
  assert.equal((await join(code,{pin:'1'})).status,400);
  assert.equal((await join(code,{nickname:'<tag>'})).status,400);
  assert.notEqual(db.prepare('SELECT digest FROM class_invites').get().digest,code);
  t.mock.method(Date,'now',()=>1797206400000);
  for(let i=0;i<100;i++)await join('XXXXXXXXXX');
  assert.equal((await join(code)).status,429);
});

test('the existing class limit applies even after a fresh invite is issued',async t=>{
  const {db,manage,join}=setup(t);
  for(let i=0;i<49;i++)db.prepare(`INSERT INTO student_accounts
    (id,login_id,class_id,nickname,pin_hash,created_at,updated_at) VALUES(?,?,'a','fixture','unused','2026','2026')`).run('id'+i,'student'+i);
  const {code}=await (await manage()).json();
  assert.equal((await join(code)).status,200);
  const next=await (await manage()).json();
  assert.equal((await join(next.code)).status,400);
  assert.equal(db.prepare('SELECT count(*) n FROM student_accounts').get().n,50);
  assert.equal((await join(next.code,{extra:'한'.repeat(800)})).status,413);
});

test('Worker exposes opt-in UI flag and routes teacher QR issue and student registration',async t=>{
  const {env,post}=setup(t);
  const {default:worker}=await import('../worker/main.mjs');
  const auth=await worker.fetch(new Request(origin+'/api/teacher/auth/me'),env,{});
  assert.equal(auth.status,401);
  assert.equal(auth.headers.get('x-kidscade-invites'),'1');
  const result=await worker.fetch(post('/api/class-invites/manage',
    {action:'issue',classId:'a',capacity:2,hours:24},true),env,{});
  const {code}=await result.json();
  assert.ok(code);
  const {runInNewContext}=await import('node:vm');
  const window={};
  runInNewContext(readFileSync(new URL('../teacher/qr-renderer.js',import.meta.url),'utf8'),{window,TextEncoder});
  assert.match(window.KidscadeQrRenderer.svg(origin+'/#join='+code),/^<svg/);
  const joined=await worker.fetch(post('/api/class-invites/join',
    {code,nickname:'구름',pin:'123456',requestId:randomUUID()}),env,{});
  assert.equal(joined.status,200);
  assert.equal(joined.headers.get('cache-control'),'no-store');
});
