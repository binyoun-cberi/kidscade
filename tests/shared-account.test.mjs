import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import {sanitizeSyncState} from '../worker/accounts.mjs';
import {matchesSnapshot} from '../worker/account-state.mjs';

function load(file, expose, env={}) {
  const source = readFileSync(new URL('../'+file,import.meta.url),'utf8');
  const data = new Map();
  const storage = {getItem:k=>data.get(k), setItem:(k,v)=>data.set(k,v), removeItem:k=>data.delete(k)};
  const ctx = {document:{readyState:'loading',addEventListener(){},getElementById(){return null}}, crypto:webcrypto,
    window:{alert(){}}, navigator:{locks:{request:(_,opts,fn)=>fn()}},
    localStorage:storage, sessionStorage:storage, clearTimeout, location:{reload(){}}, ...env};
  vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, 'globalThis.h={'+expose+'};})();'),ctx);
  return ctx.h;
}

test('wardrobe snapshot keeps unworn items and migrates flat lists',()=>{
  const state = sanitizeSyncState({avatarInventory:{top:['free','paid','paid'],unknown:['x']}});
  assert.deepEqual(state.avatarInventory,{top:['free','paid']});
  const h=load('account-client.js','wardrobe',{avatarDB:{top:[{id:'paid'}]}});
  assert.deepEqual(h.wardrobe(state.avatarInventory),state.avatarInventory);
  assert.equal(JSON.stringify(h.wardrobe(['paid'])), '{"top":["paid"]}');
  assert.equal(JSON.stringify(h.wardrobe([])), '{"top":[]}');
});
test('saves require the current owner and revision',()=>{
  for(const [id,revision,ok] of [['A',3,true],['B',3,false],['A',2,false],['A',undefined,false]]) {
    assert.equal(matchesSnapshot({loginId:id,revision},'A',3),ok);
  }
});
for(const role of ['teacher','student']) {
  test(role+' logout syncs first and only clears after success',async()=>{
    const paths=[],removed=[];
    let success=false;
    const account={role,loginId:'demo',revision:1};
    const h=load('account-client.js','logout,init(x){account=x;bindOwner(x.loginId)}',{
      window:{alert(){},KidscadeStorage:{remove:k=>removed.push(k)}},
      fetch:async (path,opts)=>{
        paths.push(path);
        const sync=path.endsWith('/sync');
        if(sync) assert.equal(JSON.parse(opts.body).revision,1);
        return {ok:sync||success,json:async()=>({ok:sync||success,account})};
      }
    });
    h.init(account);
    await h.logout();
    assert.equal(removed.length,0);
    success=true;
    await h.logout();
    const base=role==='teacher'?'/api/teacher/auth':'/api/account';
    assert.deepEqual(paths,[base+'/sync',base+'/logout',base+'/logout']);
    assert.ok(removed.includes('avatarInventory'));
  });
}
test('closing management clears cards immediately and rejects late replies',async()=>{
  const nodes={};
  const getElementById=id=>nodes[id]??={classList:{toggle(){},add(){nodes[id].hidden=true},remove(){nodes[id].hidden=false}}};
  const h=load('teacher-accounts.js',`api,endManagement,setCredentials,
    start(){authMode='global'},count(){return lastCredentials.length}`,{
    document:{readyState:'loading',addEventListener(){},getElementById},
    fetch:async()=>({ok:true,json:async()=>({ok:true})})
  });
  h.start();
  h.setCredentials({name:'sample'},[{loginId:'demo'}]);
  assert.match(nodes.credentials.innerHTML,/demo/);
  const pending=h.api('/mock');
  await h.endManagement();
  await assert.rejects(pending,/management_changed/);
  assert.equal(nodes['credential-card'].hidden,true);
  assert.equal(nodes.credentials.textContent,'');
  assert.equal(h.count(),0);
});

test('pixel purchases survive a cloud round trip without preview images',()=>{
  const pixelAvatar = {version:3,setId:'school-starter',assetIds:{upper:'school'},
    ownedAssets:{upper:['school','sports','sports']},avatarPurchaseCount:2,preview:'discard'};
  const stored = sanitizeSyncState({pixelAvatar}).pixelAvatar;
  assert.deepEqual(stored.ownedAssets.upper,['school','sports']);
  assert.equal(stored.preview,undefined);
  assert.equal(stored.avatarPurchaseCount,2);
  assert.deepEqual(sanitizeSyncState({pixelAvatar:stored}).pixelAvatar,stored);
});

test('switching accounts clears the previous pixel data and profile',()=>{
  const removed=[];
  const h=load('account-client.js','bindOwner,owner,pixelState,seed(){localStorage.setItem("kidscade-avatar-v3","{}")}',{
    window:{KidscadeStorage:{remove:k=>removed.push(k)}}
  });
  h.bindOwner('A');
  h.seed();
  assert.equal(h.bindOwner('A'),false);
  assert.ok(h.pixelState());
  assert.equal(h.bindOwner('B'),true);
  assert.equal(h.owner(),'B');
  assert.equal(h.pixelState(),null);
  assert.ok(removed.includes('profile'));
});
test('a stale save stops retries and keeps local data',async()=>{
  const removed=[],requests=[];
  const h=load('account-client.js','syncNow,init(x){account=x;bindOwner(x.loginId)}',{
    window:{alert(){},KidscadeStorage:{remove:k=>removed.push(k)}},
    fetch:async (path,opts)=>{
      requests.push(JSON.parse(opts.body));
      return {ok:false,status:409,json:async()=>({ok:false,error:'state_conflict'})};
    }
  });
  h.init({loginId:'A',revision:3,role:'student'});
  assert.equal(await h.syncNow(),false);
  assert.equal(await h.syncNow(),false);
  assert.equal(requests.length,1);
  assert.equal(requests[0].loginId,'A');
  assert.equal(requests[0].revision,3);
  assert.equal(removed.length,0);
});
