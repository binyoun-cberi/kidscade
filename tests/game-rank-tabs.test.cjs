const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
test('game rankings are on demand, scoped, escaped and cached',async()=>{
 const source=fs.readFileSync(path.join(__dirname,'../sprout-power.js'),'utf8');
 const nodes=new Map(),requests=[];
 const node=id=>{
   if(!nodes.has(id))nodes.set(id,{style:{},classList:{toggle(){}},value:'war'});
   return nodes.get(id);
 };
 const modal={querySelector:node,querySelectorAll:()=>[]};
 const account={loginId:'student-test',role:'student'};
 const context={window:{KidscadeAccount:{account}},document:{readyState:'loading',addEventListener(){},getElementById:id=>node('#'+id)},URLSearchParams,
   fetch:async url=>{requests.push(url);return {ok:true,json:async()=>({ok:true,top:[{rank:1,nickname:'<a>',value:10}],self:{rank:12,self:true,value:1}})}},modal};
 vm.runInNewContext(source.replace('  if (document.readyState', "  ensureModal=()=>modal;loginId=account().loginId;mode='games';\n  if (document.readyState"),context);
 const run=context.window.KidscadeSproutPower.refresh;
 assert.equal(requests.length,0);
 await run();await run();
 assert.equal(requests.length,1);assert.match(requests[0],/gameId=high_classroom_war_3d&metric=score&mode=v4/);
 assert.match(node('#ksp-list').innerHTML,/&lt;a&gt;/);assert.match(node('#ksp-list').innerHTML,/12/);
 node('#ksp-game').value='timing';await run();
 assert.match(requests[1],/gameId=math_timing_lcd&metric=exact_10_hits&mode=classic_v1/);
 assert.match(node('#ksp-list').innerHTML,/10회/);
});
