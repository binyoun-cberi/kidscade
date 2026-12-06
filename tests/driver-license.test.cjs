const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

const root=path.resolve(__dirname,'..');
const game=import('../games/job_driver_license/school-engine.mjs');
const source=file=>fs.readFileSync(path.join(root,file),'utf8');
const go={go:true},brake={brake:true};
const pick=(g,id)=>g.createRun(g.lessons.find(l=>l.id===id));
const tick=(g,r,inputs,t)=>{for(let i=0;i<Math.ceil(t*120);i++)g.step(r,inputs,1/120)};
function until(g,r,controls,condition,tag){
  for(let i=0;i<1400;i++){if(condition())return;g.step(r,controls,1/120)}
  assert.fail(tag+': '+JSON.stringify(r.car));
}

test('existing lobby route and SDK identity point to the rebuilt game and 3D view',()=>{
  const def=JSON.parse(source('data/games.json')).games.find(g=>g.id==='job_driver_license');
  assert.equal(def.title,'우리 동네 운전 연습');
  assert.match(def.href,/^games\/job_driver_license\/index\.html\?v=school3$/);
  assert.ok(fs.existsSync(path.join(root,def.cover)));
  const html=source('games/job_driver_license/index.html');
  assert.match(html,/data-game-id="job_driver_license"/);
  const board=html.slice(html.indexOf('<section class="board"'),html.indexOf('</section>'));
  assert.match(board,/id="scene"/);
  assert.match(board,/id="camera"/);
  assert.match(board,/id="open-lessons"/);
  assert.match(html,/<dialog id="lesson-dialog"/);
  assert.ok(source('main-shell.css').includes('src*="games/job_driver_license/index.html"]:not(.kc-game-frame-hidden)'));
  assert.match(source('games/job_driver_license/driver-license.css'),/\.board\{position:fixed;inset:0;[^}]+100dvh/);
  assert.match(source('games/job_driver_license/driver-license.js'),/if\(!paused&&!lessonDialog\.open&&started/);
  assert.match(board,/data-hold="brake"/);
  assert.match(board,/data-hold="go"/);
  assert.match(board,/data-gear="R"/);
  assert.match(source('games/job_driver_license/school-3d.mjs'),/new THREE.WebGLRenderer/);
  assert.match(source('games/job_driver_license/driver-license.js'),/if\(driveView\)driveView\(run,inp,view\);else painted\(run,inp\)/);
  assert.doesNotMatch(html,/three-r160|manualGate|ignition/);
});
test('first lesson starts in D, moves on a single input, and credits a full stop in the bay',async()=>{
  const g=await game,r=pick(g,'stop');
  assert.equal(r.car.gear,'D');
  tick(g,r,{},1);assert.equal(r.car.x,r.lesson.start.x);
  until(g,r,go,()=>r.car.x>577,'approach bay');
  tick(g,r,brake,1.1);
  assert.ok(r.complete);
  assert.equal(g.scoreFor(r),100);
});
test('holding both pedals brakes; changes while moving are blocked; reverse is capped',async()=>{
  const g=await game,r=pick(g,'reverse');
  tick(g,r,go,.65);assert.equal(g.changeGear(r,'R'),false);
  tick(g,r,{go:true,brake:true},.6);assert.equal(r.car.v,0);
  assert.ok(g.changeGear(r,'R'));const x=r.car.x;
  tick(g,r,go,.7);
  assert.ok(r.car.x<x&&r.car.v<0&&r.car.v>=-82);
});
test('turn lesson is completable with left and acceleration, with no pose teleporting',async()=>{
  const g=await game,r=pick(g,'turn');
  until(g,r,go,()=>r.car.x>393,'approach turn');
  until(g,r,{go:true,left:true},()=>r.car.a< -1.46,'left arc');
  until(g,r,go,()=>r.car.y<135,'approach bay');
  tick(g,r,brake,1.1);
  assert.ok(r.complete,JSON.stringify(r.car));
});
test('straight reversing needs real reverse movement and ends in the marked bay',async()=>{
  const g=await game,r=pick(g,'reverse');
  assert.equal(g.changeGear(r,'R'),true);
  until(g,r,go,()=>r.car.x<226,'reverse path');
  tick(g,r,brake,1.1);
  assert.ok(r.complete);
});
test('red light is recoverable; green entry stays valid after the light changes',async()=>{
  const g=await game,r=pick(g,'signal');
  until(g,r,go,()=>r.faults===1,'red line');
  tick(g,r,go,.7);
  assert.equal(r.faults,1);assert.ok(Math.max(...g.footprint(r.car).map(point=>point[0]))<=412);
  tick(g,r,brake,2);
  assert.equal(g.signalState(r).go,true);
  until(g,r,go,()=>r.entered,'green entry');
  tick(g,r,brake,7);
  assert.ok(r.entered);
  until(g,r,go,()=>r.car.x>593,'exit bay');
  tick(g,r,brake,1.1);
  assert.ok(r.complete);
});
test('a clean stop at the line changes the signal without a deduction',async()=>{
  const g=await game,r=pick(g,'signal');
  until(g,r,go,()=>r.car.x>361,'signal approach');
  tick(g,r,brake,1);
  assert.ok(r.redWait);assert.equal(r.faults,0);
  tick(g,r,brake,2);
  assert.ok(g.signalState(r).go);assert.equal(r.faults,0);
});
test('90-degree parking is passable with real steering and rejects wrong heading',async()=>{
  const g=await game,r=pick(g,'park');
  assert.ok(g.changeGear(r,'R'));
  tick(g,r,{right:true},.2);
  until(g,r,{go:true,right:true},()=>r.car.a< -1.45,'back into bend');
  until(g,r,go,()=>r.car.y>379,'reverse into bay');
  tick(g,r,brake,1.1);
  assert.ok(r.complete,JSON.stringify(r.car));
  assert.equal(g.aligned({...r,car:{...r.car,a:0}}),false);
});
test('free driving has no completion condition or timer and wall contact is escapable',async()=>{
  const g=await game,r=pick(g,'free');
  tick(g,r,go,14);
  assert.equal(r.complete,false);assert.ok(r.faults>0);
  const x=r.car.x;assert.ok(g.changeGear(r,'R'));
  tick(g,r,go,2);assert.ok(r.car.x<x);
});
