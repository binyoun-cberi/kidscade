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
