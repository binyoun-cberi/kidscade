import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import factory from '../games/matter-playground/vendor/Box2D.js';
import {createLab,limit} from '../games/matter-playground/lab-v2/world.mjs';
const wasmBinary=fs.readFileSync(new URL('../games/matter-playground/vendor/Box2D.wasm',import.meta.url));
const saved=globalThis.process;
let b;
try{globalThis.process=undefined;b=await factory({wasmBinary});}
finally{globalThis.process=saved;}

function experiment(name,run){
  test(name,()=>{
    const lab=createLab(b);
    try{run(lab);}finally{lab.dispose();}
  });
}
experiment('no drive at rest',lab=>{
  for(let i=0;i<180;i++)lab.step();
  assert.equal(lab.wheel.GetAngularVelocity(),0);
  assert.equal(lab.plank.GetAngle(),0);
  assert.equal(lab.count(),0);
});
for(const dir of [-1,1]){
  experiment('water and powder drive both machines '+dir,lab=>{
    for(let i=0;i<120;i++){
      if(i%5===0){
        lab.pour(4+dir*1.3,false);
        lab.pour(11.7-dir*1.7,true);
      }
      lab.step();
    }
    assert.ok(lab.wheel.GetAngularVelocity()*dir>1);
    assert.ok(lab.plank.GetAngle()*-dir>.25);
  });
}
experiment('mixed load stays enclosed and rejects overflow',lab=>{
  let elapsed=0;
  for(let i=0;i<1800;i++){
    if(i<1000&&i%5===0){
      assert.ok(lab.pour(i%10?2.7:5.3,false));
      assert.ok(lab.pour(i%10?10:13.4,true));
    }
    const start=performance.now();
    lab.step();
    if(i>=1000)elapsed+=performance.now()-start;
    if(i===1000)assert.equal(lab.pour(4,false),false);
    assert.equal(lab.count(),Math.min(limit,6*(1+Math.floor(i/5))));
    let grains=0;
    lab.particles((x,y,s)=>{
      assert.ok(x>=0&&x<=16&&y>=0&&y<=10);
      if(s)grains++;
    });
    assert.equal(grains,lab.count()/2);
  }
  console.log('mean full step ms',elapsed/800);
});

experiment('moving a hinge preserves particles and redirects the force',lab=>{
  assert.ok(lab.moveMachine(lab.wheel,5,4));
  assert.ok(lab.moveMachine(lab.plank,12,7));
  for(let i=0;i<120;i++){
    if(i%5===0){lab.pour(6.3,false);lab.pour(10.3,true);}
    lab.step();
  }
  assert.ok(lab.wheel.GetAngularVelocity()>0);
  assert.ok(lab.plank.GetAngle()<-.2);
  assert.equal(lab.wheel.GetPosition().x,5);
  assert.equal(lab.plank.GetPosition().y,7);
  assert.equal(lab.moveMachine(lab.wheel,12,7),false);
  assert.equal(lab.moveMachine(lab.plank,NaN,6),false);
  assert.equal(lab.moveMachine(lab.wheel,1,4),false);
  assert.equal(lab.count(),144);
});
experiment('clear material after swapping sides',lab=>{
  assert.ok(lab.moveMachine(lab.wheel,4,3.3));
  assert.ok(lab.moveMachine(lab.plank,4,7.2));
  assert.ok(lab.moveMachine(lab.wheel,12,5));
  lab.pour(7,true);
  for(let i=0;i<48;i++)lab.step();
  assert.equal(lab.moveMachine(lab.wheel,7,4),false);
  const clean=createLab(b,[[12,5],[4,7.2]]);
  try{
    clean.step();
    assert.equal(clean.count(),0);
    assert.equal(clean.wheel.GetPosition().x,12);
    assert.equal(clean.plank.GetPosition().x,4);
  }finally{clean.dispose();}
});
