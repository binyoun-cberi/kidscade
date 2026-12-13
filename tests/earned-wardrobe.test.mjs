import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {slots} from '../worker/earned-wardrobe.mjs';
import {sanitizeStudentSyncState as sync} from '../worker/accounts.mjs';
const r=createRequire(import.meta.url)('../app/features/avatar/avatar-achievement-rewards.js');
test('all wardrobe goals required and preserved across sync',()=>{
 assert.deepEqual(slots,r.rewards.map(x=>[x.slot,x.option,x.achievementIds]));
 for(const [i,j,ids] of slots){
   const parts=Array(10).fill('0');parts[i]=j.toString(24);
   const avatarV4='x'+parts.join('');
   const first=sync({avatarV4,wardrobeGoals:ids.slice(1)}, {});
   assert.equal(first.avatarV4,'x0000000000');
   const earned=sync({avatarV4,wardrobeGoals:[ids[0],'unknown']},first);
   assert.equal(earned.avatarV4,avatarV4);
   assert.deepEqual(sync({avatarV4},earned).wardrobeGoals,[...ids].sort());
 }
 assert.equal(sync({avatarV4:'100111000'},{}).avatarV4,'100111000');
});

import fs from 'node:fs';
test('guest and two students keep different reward progress',()=>{
 const values=new Map();
 const localStorage={getItem:key=>values.get(key)||null,setItem:(k,v)=>values.set(k,v)};
 const win={KidscadeAccount:{account:null}};
 const run=file=>new Function('window','localStorage',fs.readFileSync(new URL('../'+file,import.meta.url),'utf8'))(win,localStorage);
 run('achievement-state.js');
 run('app/features/avatar/avatar-achievement-rewards.js');
 const policy=win.KidscadeAvatarRewards, api=win.KidscadeAchievements;
 const goal=policy.getGameReward('infinite_gugudan');
 api.registerDefinitions(goal.achievementIds.map(id=>({id,gameId:goal.gameId,enabled:true,title:id})));
 const allowed=()=>policy.canWear(goal.slot,goal.option);
 for(const id of goal.achievementIds)api.unlock(id);
 assert.equal(allowed(),true);
 const student=loginId=>win.KidscadeAccount.account={role:'student',classCode:'class',loginId};
 student('one');assert.equal(allowed(),false);
 api.unlock(goal.achievementIds[0]);assert.equal(allowed(),false);
 api.unlock(goal.achievementIds[1]);assert.equal(allowed(),true);
 student('two');assert.equal(allowed(),false);
 student('one');assert.equal(allowed(),true);
});

test('account fitting room randomizer selects only basic or earned options',()=>{
 const html=fs.readFileSync(new URL('../avatar-v4.html',import.meta.url),'utf8');
 const policy=html.slice(html.indexOf('const policy='),html.indexOf('function explain'));
 const random=html.slice(html.indexOf(" $('random').onclick="),html.indexOf(" $('undo').onclick="));
 const groups=r.SLOT_COUNTS.map(n=>Array(n+1).fill(''));
 const button={};
 const canWear=(i,j)=>r.isBasic(i,j)||(i===0&&j===2);
 let state=Array(10).fill(0);
 new Function('window','groups','$','choose','state','const connected=true,category=0;'+policy+random)(
   {parent:{KidscadeAvatarRewards:{canWear}}},groups,()=>button,next=>{state=next},state);
 for(let i=0;i<100;i++){button.onclick();assert.ok(state.every((v,k)=>canWear(k,v)))}
 assert.ok(html.includes("key='kidscade-v4-fitting-v1'"));
});
