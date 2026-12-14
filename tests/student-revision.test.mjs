import test from 'node:test';
import assert from 'node:assert/strict';
import {handleAccountRequest} from '../worker/accounts.mjs';

function fixture() {
  const row = {student_id:'s',login_id:'A',class_code:'C',state_revision:0,
    state_json:'{}', expires_at:'2099-01-01T00:00:00Z'};
  const DB = {prepare(sql) {
    return {bind(...args) {
      return {
        first:async () => ({...row}),
        run:async () => {
          assert.match(sql,/UPDATE student_accounts[\s\S]*WHERE id = \? AND state_revision = \?/);
          if (args[3] !== row.student_id || args[4] !== row.state_revision) return {meta:{changes:0}};
          row.state_json=args[0];
          row.state_revision++;
          return {meta:{changes:1}};
        }
      };
    }};
  }};
  const send = (baseRevision,seeds,loginId='A') => handleAccountRequest(new Request('https://example.org/api/account/sync',{
    method:'POST',headers:{cookie:'kc_session='+'a'.repeat(64),'content-type':'application/json'},
    body:JSON.stringify({loginId,baseRevision,state:{seeds}})
  }),{DB,KIDSCADE_ACCOUNT_PEPPER:'fixture'});
  return {row,send};
}

test('a delayed PC cannot undo a tablet purchase or reuse a revision',async()=>{
  const {row,send}=fixture();
  assert.equal((await send(0,10)).status,200);
  assert.equal((await send(1,3)).status,200);
  assert.equal((await send(1,10)).status,409);
  assert.equal(JSON.parse(row.state_json).seeds,3);
  assert.equal(row.state_revision,2);
});

test('missing, malformed, future and other-account snapshots cannot write',async()=>{
  const {row,send}=fixture();
  for(const rev of [undefined,null,'0',false,-1,0.1,2]) assert.equal((await send(rev,10)).status,409);
  assert.equal((await send(0,10,'B')).status,409);
  assert.equal(row.state_revision,0);
});

test('two simultaneous saves have only one winner',async()=>{
  const {row,send}=fixture();
  const replies=await Promise.all([send(0,1),send(0,2)]);
  assert.deepEqual(replies.map(r=>r.status).sort(),[200,409]);
  assert.equal(row.state_revision,1);
});

test('offline recovery material is stable per student, separate from PIN hashes and absent from sync',async()=>{
  const {draftKeyForStudent,hashPin}=await import('../worker/accounts.mjs');
  const a=await draftKeyForStudent('first','fixture');
  assert.equal(Buffer.from(a,'base64').length,32);
  assert.equal(a,await draftKeyForStudent('first','fixture'));
  assert.notEqual(a,await draftKeyForStudent('second','fixture'));
  assert.notEqual(a,await draftKeyForStudent('first','another-fixture'));
  assert.notEqual(Buffer.from(a,'base64').toString('hex'),await hashPin('first','123456','fixture'));
  await assert.rejects(draftKeyForStudent('', 'fixture'));
  const response=await fixture().send(0,1);
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.equal(Object.hasOwn(await response.json(),'recoveryKey'),false);
});

test('oversize play history cannot silently replace the existing one',async()=>{
  const {sanitizeStudentSyncState}=await import('../worker/accounts.mjs');
  assert.throws(()=>sanitizeStudentSyncState({playHistory:{bad:'한'.repeat(20000)}},{}),/state-too-large/);
});
