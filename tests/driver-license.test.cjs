const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

const root=path.resolve(__dirname,'..');
const dir=path.join(root,'games','job_driver_license');
const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const css=fs.readFileSync(path.join(dir,'driver-license.css'),'utf8');
const js=fs.readFileSync(path.join(dir,'driver-license.js'),'utf8');

test('Driver License keeps automatic/manual exam modes and full course stages',()=>{
  assert.match(html,/2종 자동/);
  assert.match(html,/1종 보통/);
  for(const stage of ['PREP','HILL','INTERSECTION','PARK','ACCEL','EMERGENCY','SECURE']){
    assert.match(js,new RegExp("stage==='"+stage+"'"));
  }
});

test('Driver License v8 uses SAT collision instead of AABB fallback',()=>{
  assert.match(js,/function rectsIntersectSAT/);
  assert.match(js,/function rectCorners2D/);
  assert.match(js,/return rectsIntersectSAT\(carRect\(\)/);
  assert.doesNotMatch(js,/const minX=Math\.min\(\.\.\.carPts/);
});

test('Driver License v8 has reverse camera and steering prediction guides',()=>{
  assert.match(html,/id="backupCamera"/);
  assert.match(css,/\.backup-camera\.show/);
  assert.match(js,/backupCamera=new THREE\.PerspectiveCamera/);
  assert.match(js,/function initBackupGuides/);
  assert.match(js,/function updateBackupGuide/);
  assert.match(js,/Math\.tan\(car\.wheelAngle\)\/2\.62/);
  assert.match(js,/currentDirection\(\)===-1/);
});

test('Driver License v8 records driving quality and parking alignment',()=>{
  assert.match(js,/let runStats=/);
  assert.match(js,/function parkingMetrics/);
  assert.match(js,/runStats\.maxSpeed/);
  assert.match(js,/runStats\.collisions/);
  assert.match(js,/runStats\.offroad/);
  assert.match(js,/주차 정렬/);
  assert.match(css,/result-summary/);
});

test('Driver License v9 touch pedals act like real pedals and can be feathered upward',()=>{
  assert.match(js,/touch\[kind\]=1/);
  assert.match(js,/const up=Math\.max\(0,startY-e\.clientY\)/);
  assert.match(js,/touch\[kind\]=clamp\(1-up\/travel,0,1\)/);
});

test('Driver License module syntax parses after removing ESM imports',()=>{
  const body=js.replace(/^import .*$/gm,'');
  assert.doesNotThrow(()=>new Function(body));
});


test('Driver License steering input targets a shaped angle instead of continuously accumulating',()=>{
  assert.match(js,/const rawSteer=Math\.abs\(inp\.steer\)<\.025\?0:inp\.steer/);
  assert.match(js,/const shapedSteer=Math\.sign\(rawSteer\)\*Math\.pow\(Math\.abs\(rawSteer\),1\.18\)/);
  assert.match(js,/const steerTarget=shapedSteer\*steerLimit/);
  assert.match(js,/approach\(car\.steeringWheel,steerTarget/);
  assert.doesNotMatch(js,/car\.steeringWheel\+inp\.steer\*330\*dt/);
});

test('Driver License v9 has examiner rules and immediate disqualification paths',()=>{
  assert.match(js,/const EXAM_RULES=/);
  assert.match(js,/function examinerMonitor/);
  assert.match(js,/function disqualify/);
  assert.match(js,/안전띠 미착용/);
  assert.match(js,/경사로 1m 이상 후방 밀림/);
  assert.match(js,/신호위반 또는 정지선 침범/);
  assert.match(js,/안전사고 발생/);
});

test('Driver License v17 evaluates emergency stop before the three-second hazard window',()=>{
  assert.match(html,/id="hazard"/);
  assert.match(js,/function toggleHazard/);
  assert.match(js,/emergencyStopLimit:2/);
  assert.match(js,/emergencyHazardLimit:3/);
  assert.match(js,/hazardElapsed=examiner\.emergencyStopTime===null\?0:emergencyTimer-examiner\.emergencyStopTime/);
  assert.match(js,/정지 후 3초 이내 비상등 조작 실패/);
  assert.match(js,/정지 전 비상등 조작/);
});

test('Driver License v9 requires three-second hill stop and parking-brake confirmation',()=>{
  assert.match(js,/hillStopSeconds:3/);
  assert.match(js,/parkingBrakeHold>=1/);
  assert.match(js,/parkingLimit:120/);
});

test('Driver License v9 exposes a live examiner panel',()=>{
  assert.match(html,/id="examinerPanel"/);
  assert.match(html,/id="examinerState"/);
  assert.match(html,/id="examinerText"/);
  assert.match(css,/#examinerPanel/);
});


test('Driver License v10 upgrades the exam course with shared 3D environment assets',()=>{
  for(const token of ['traffic-light.glb','construction-cone.glb','light-square.glb','tree-default.glb','tree-oak.glb','tree-pine-round-a.glb','construction-fence.glb','building-type-a.glb','building-type-b.glb','big-building.glb','sedan.glb']){
    assert.match(js,new RegExp(token.replace(/[.*+?^$\{\}()|[\]\\]/g,'\\$&')));
  }
  assert.match(js,/function rebuildVisualEnvironment/);
  assert.match(js,/function cloneVisual/);
  assert.match(js,/function makeEnhancedRoad/);
});

test('Driver License v10 uses tighter cinematic lighting, fog and driver FOV',()=>{
  assert.match(js,/new THREE\.Fog\(0x86c8e4,28,92\)/);
  assert.match(js,/new THREE\.PerspectiveCamera\(54/);
  assert.match(js,/sunLight\.shadow\.mapSize\.set\(2048,2048\)/);
  assert.match(js,/function updateShadowFocus/);
  assert.match(js,/new THREE\.DirectionalLight\(0x91c9ff,\.68\)/);
});

test('Driver License v10 adds a hood layer without exposing it in mirrors',()=>{
  assert.match(js,/function buildHood/);
  assert.match(js,/o\.layers\.set\(2\)/);
  assert.match(js,/camera\.layers\.enable\(2\)/);
});


test('Driver License v11 lets the driver complete PREP before seatbelt enforcement',()=>{
  assert.match(js,/if\(stage!=='PREP'&&!car\.seatbelt\)/);
  assert.doesNotMatch(js,/if\(!car\.seatbelt\)\{disqualify\('안전띠 미착용'\)/);
});

test('Driver License v11 preserves low-speed automatic creep',()=>{
  assert.match(js,/if\(Math\.abs\(car\.speed\)<\.002\)car\.speed=0/);
  assert.doesNotMatch(js,/if\(Math\.abs\(car\.speed\)<\.015\)car\.speed=0/);
  assert.match(js,/const creepTarget=1\.05/);
});


test('Driver License v12 uses a climbable ten-percent hill',()=>{
  assert.match(js,/return \(60-z\)\*\.1/);
  assert.match(js,/return \(z-40\)\*\.1/);
  assert.match(js,/return -\.1/);
  assert.match(js,/const ang=Math\.atan\(\.1\)/);
});

test('Driver License v12 automatic physics simulation reaches creep and climbs the hill',()=>{
  const dt=1/60;
  const approach=(v,target,amount)=>v<target?Math.min(target,v+amount):Math.max(target,v-amount);
  const gd=z=>z<=60&&z>=50?-.1:z<50&&z>=40?.1:0;
  const step=(state,throttle=0,brake=0)=>{
    let {speed,z}=state,drive=Math.pow(throttle,1.18)*2.15;
    if(throttle<.04&&brake<.04){
      const target=1.05;
      if(speed<target-.05)speed=approach(speed,target,.72*dt);
      else if(speed>target+.08)speed=approach(speed,target,.82*dt);
    }
    const gravity=-9.81*(gd(z)*-1);
    if(brake>.01)speed=approach(speed,0,(1.6+brake*5.6)*dt);
    else{
      speed+=(drive+gravity)*dt;
      if(throttle>=.04)speed=approach(speed,0,.08*dt);
    }
    speed=Math.max(-3.6,Math.min(9,speed));
    if(Math.abs(speed)<.002)speed=0;
    z-=speed*dt;
    return{speed,z};
  };
  let creep={speed:0,z:73};
  for(let i=0;i<180;i++)creep=step(creep,0,0);
  assert.ok(creep.speed*3.6>3,'automatic creep should exceed 3 km/h');

  let hill={speed:0,z:54};
  for(let i=0;i<120;i++)hill=step(hill,.7,0);
  assert.ok(hill.z<54,'70% throttle should move forward uphill');
  assert.ok(hill.speed>0,'hill start should remain forward');

  let braking={speed:20/3.6,z:75},distance=0;
  for(let i=0;i<60&&braking.speed>0;i++){
    const before=braking.z;braking=step(braking,0,1);distance+=Math.abs(braking.z-before);
  }
  assert.ok(braking.speed===0,'full brake should stop from 20 km/h within one second');
  assert.ok(distance<3,'20 km/h stopping distance should stay below 3m in the game model');
});


test('Driver License v13 keeps camera heading aligned with vehicle steering direction',()=>{
  assert.match(js,/camera\.rotation\.y=-car\.yaw\+headYaw/);
  assert.match(js,/const backYaw=-car\.yaw\+Math\.PI/);

  const dt=1/60,wheelbase=2.62,speed=10/3.6;
  let yaw=0,x=0,z=73;
  const wheelAngle=-30*Math.PI/180; // left steering
  for(let i=0;i<60;i++){
    yaw=Math.atan2(Math.sin(yaw+(speed/wheelbase)*Math.tan(wheelAngle)*dt),Math.cos(yaw+(speed/wheelbase)*Math.tan(wheelAngle)*dt));
    x+=Math.sin(yaw)*speed*dt;
    z-=Math.cos(yaw)*speed*dt;
  }
  const cameraYaw=-yaw;
  const cameraForwardX=-Math.sin(cameraYaw);
  assert.ok(x<0,'left steering must move the car toward world left');
  assert.ok(cameraForwardX<0,'driver camera must look toward the same leftward heading');
});

test('Driver License v13 steering returns quickly instead of feeling boat-like',()=>{
  assert.match(js,/const steerRate=Math\.abs\(rawSteer\)>\.025\?1650:2100/);
  assert.match(js,/Math\.pow\(Math\.abs\(rawSteer\),1\.18\)/);
  assert.match(js,/lerp\(500,265,clamp\(steerSpeedKmh\/38,0,1\)\)/);
});


test('driving test keeps QA-gated shared nature only where it fits the exam campus',()=>{
  assert.match(js,/shared-community-3d\.js/);
  assert.match(js,/shared-community-3d-runtime\.js/);
  assert.match(js,/prepareShared3DObject/);
  for(const id of ['nature.commonTreeA','nature.commonTreeB','nature.pineTreeA','nature.grass'])assert.match(js,new RegExp(id.replace(/\./g,'\\.')));
  for(const id of ['prop.waterTower','prop.well','vehicle.schoolBus','building.house'])assert.doesNotMatch(js,new RegExp(id.replace(/\./g,'\\.')));
  assert.match(html,/driver-license\.js\?v=20/);
});


test('Driver License v16 respects shared 3D performance policy',()=>{
  assert.match(js,/shared3DShouldLoad/);
  assert.match(js,/sharedCoarse/);
  assert.match(js,/shadows:key!==\'sharedGrass\'/);
  assert.match(html,/driver-license\.js\?v=20/);
});


test('Driver License v17 adds randomized stationary control tasks',()=>{
  assert.match(html,/id="headlight"/);
  assert.match(html,/id="wiper"/);
  assert.match(js,/const CONTROL_TASK_POOL=/);
  assert.match(js,/function verifyControlAction/);
  assert.match(js,/sectionResults=\{controls:'pending'/);
  assert.match(js,/운전장치 조작 오류/);
});

test('Driver License v17 requires the T-parking confirmation line',()=>{
  assert.match(js,/parkingSensorSeen/);
  assert.match(js,/확인선 감지/);
  assert.match(js,/parkingReverseSeen&&parkingSensorSeen&&kmh<\.7/);
  assert.match(js,/parkingSensorLine=line\(5\.45,\.24,42,36\.6,0xffffff,\.185\)/);
});

test('Driver License v17 suppresses coaching text during exam mode',()=>{
  assert.match(js,/mode==='exam'&&gameState==='playing'/);
  assert.match(js,/기능시험에서는 공략 설명을 숨기고/);
});


test('Driver License v18 rebuilds the grounds as an exam campus',()=>{
  for(const token of ['construction-fence.glb','building-type-a.glb','building-type-b.glb','hatchback-sports.glb']){
    assert.match(js,new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
  }
  assert.match(js,/const CAMPUS_BUILDINGS=/);
  assert.match(js,/const WAITING_CARS=/);
  assert.match(js,/makeParkingLot\(18,24,17\.5,70\.5\)/);
  assert.match(js,/시험차량 대기/);
  assert.doesNotMatch(js,/sharedWaterTower/);
  assert.doesNotMatch(js,/sharedWell/);
});

test('Driver License v18 turns the old L course into a return-lane campus route',()=>{
  assert.match(js,/const returnLane=Math\.abs\(x-110\)<=4\.55/);
  assert.match(js,/makeEnhancedRoad\(9,52,110,46/);
  assert.match(js,/종료장 ↑/);
  assert.match(js,/종료장 우측 방향지시등 미사용/);
  assert.match(js,/const inFinishZone=Math\.abs\(car\.x-110\)<3\.8&&car\.z>65&&car\.z<72/);
});

test('Driver License v18 uses road markings and practice-only parking sensor emphasis',()=>{
  assert.match(js,/makeGroundLabel\('출발'/);
  assert.match(js,/makeGroundLabel\('20 km\/h'/);
  assert.match(js,/makeCrosswalk\(0,25\.6,'z'\)/);
  assert.match(js,/parkingSensorLine\.material\.color\.set\(mode==='practice'\?0x46d9ff:0xffffff\)/);
});


test('Driver License v19 fixes the return-lane signal and explicit finish zone',()=>{
  assert.match(js,/우측 방향지시등을 켠 뒤 종료장/);
  assert.match(js,/우회전해 종료장으로 이동/);
  assert.match(js,/if\(car\.signal!==1\)addDeduction\('종료장 우측 방향지시등 미사용',5\)/);
  assert.match(js,/line\(9,\.42,110,65,0xffffff,\.20\)/);
  assert.match(js,/const inFinishZone=Math\.abs\(car\.x-110\)<3\.8&&car\.z>65&&car\.z<72/);
});

test('Driver License v19 keeps per-asset fallbacks when a GLB fails',()=>{
  assert.match(js,/obj\.userData\.fallbackFor=key/);
  assert.match(js,/o\.visible=!key\|\|!visualModels\.has\(key\)/);
  assert.match(js,/registerFallback\(mesh,'cone'\)/);
  assert.match(js,/registerFallback\(pole,'trafficLight'\)/);
  assert.match(js,/createFallbackBuilding\(b\.x,b\.z,color,10\.5,8\.5,5\.6,b\.key\)/);
});

test('Driver License v19 disables shadows on the long perimeter fence',()=>{
  assert.match(js,/if\(key==='fence'\)/);
  assert.match(js,/n\.castShadow=false;n\.receiveShadow=false/);
});


test('Driver License v19 gives waiting test cars a visible fallback',()=>{
  assert.match(js,/function createFallbackVehicle/);
  assert.match(js,/createFallbackVehicle\(x,z,rot,key\)/);
  assert.match(js,/registerFallback\(g,key\)/);
});

// Evaluate the production simulation without the WebGL boot sequence; the tests
// supply real input state and call the same fixed step as the browser.
function drivingGame(){
  const elements=new Map();
  function element(selector){
    if(!elements.has(selector))elements.set(selector,{
      textContent:'',classList:{toggle(){},remove(){},add(){}},style:{},append(){},
      querySelector:element,querySelectorAll:()=>[]
    });
    return elements.get(selector);
  }
  const body=js.replace(/^import .*$/gm,'').split("addEventListener('resize',resize);")[0];
  return new Function('document','navigator','matchMedia','shared3DPath','window',body+`
    return {car,touch,keys,physicsStep,resetCar,setAutoGear,stepExam:examStep,
      ui:getUi(),position(values){Object.assign(car,values)},
      setup(m,s){license='auto';mode=m;gameState='playing';resetCar();stage=s},
      stage:()=>stage,state:()=>gameState,events:()=>examEvents,score:()=>score,
      setLight(on){signalGreen=on},getStats:()=>runStats,getCameraMode:()=>practiceOverview,
      togglePracticeView,toggleHazard,sections:()=>sectionResults};
    function getUi(){return ui}
  `)({querySelector:element,createElement:()=>element('result-row')},{maxTouchPoints:0},
    ()=>({matches:false}),()=>'',{});
}
const stopped={brake:0,throttle:0,clutch:0,steer:0};
test('stop line judges entry once, not a green light turning red after entry',()=>{
  const d=drivingGame();d.setup('exam','INTERSECTION');
  d.position({x:0,z:31.3,yaw:0,speed:1,signal:1,seatbelt:true});
  d.setLight(false);d.stepExam(1/60,stopped);
  assert.equal(d.state(),'playing','staying behind the stop line is legal');
  d.position({z:31});d.setLight(true);d.stepExam(1/60,stopped);
  d.position({z:28});d.setLight(false);d.stepExam(1/60,stopped);
  assert.equal(d.state(),'playing','a later red cannot cancel a legal entry');
  d.position({x:8,z:20});d.stepExam(1/60,stopped);
  assert.equal(d.stage(),'PARK');
});
test('entering on red still disqualifies in the feature test',()=>{
  const d=drivingGame();d.setup('exam','INTERSECTION');
  d.position({x:0,z:31,yaw:0,speed:1,signal:1,seatbelt:true});
  d.setLight(false);d.stepExam(1/60,stopped);
  assert.equal(d.state(),'result');
  assert.ok(d.events().some(e=>e.label==='신호위반 또는 정지선 침범'));
});
test('stationary practice shift and uphill brake release do not require simultaneous inputs',()=>{
  const d=drivingGame();d.setup('practice','HILL');
  d.position({x:0,z:54,engine:true,seatbelt:true});
  assert.equal(d.setAutoGear('D'),true);
  d.position({parkingBrake:false});
  d.touch.brake=1;
  for(let i=0;i<190;i++)d.physicsStep(1/60);
  assert.ok(d.events().some(e=>e.label==='경사로')||/후방 밀림/.test(d.ui.examinerText.textContent));
  d.touch.brake=0;
  for(let i=0;i<48;i++)d.physicsStep(1/60);
  assert.equal(d.car.z,54);
  d.touch.throttle=1;
  for(let i=0;i<60;i++)d.physicsStep(1/60);
  assert.ok(d.car.z<53.6,'accelerating while the hold is active must still allow departure');
  assert.equal(d.setAutoGear('R'),false,'moving vehicles still need to stop');
  d.setup('exam','HILL');
  d.touch.brake=0;
  assert.equal(d.setAutoGear('D'),false,'the feature test keeps its brake interlock');
});
test('practice speed aid slows turns and reversing without preventing the acceleration task',()=>{
  const d=drivingGame();
  const apply=(stage,gear,pose,frames)=>{
    d.setup('practice',stage);d.position({gear,seatbelt:true,parkingBrake:false,engine:true,...pose});
    d.touch.throttle=1;
    for(let i=0;i<frames;i++)d.physicsStep(1/60);
  };
  apply('PARK','D',{x:15,z:20,yaw:Math.PI/2},300);
  assert.ok(d.car.speed<=3.1);
  apply('PARK','R',{x:42,z:28,yaw:0},180);
  assert.ok(d.car.speed<0&&Math.abs(d.car.speed)<=1.55);
  apply('ACCEL','D',{x:59,z:20,yaw:Math.PI/2},210);
  assert.ok(d.getStats().maxSpeed>=20);
  assert.equal(d.getCameraMode(),true);
  d.togglePracticeView();
  assert.equal(d.getCameraMode(),false);
  d.setup('exam','PARK');d.togglePracticeView();
  assert.equal(d.getCameraMode(),false);
});

test('an automatic practice run can drive from the start through parking and finish',()=>{
  const d=drivingGame();d.setup('practice','PREP');
  d.position({engine:true,seatbelt:true,signal:-1});
  assert.equal(d.setAutoGear('D'),true);
  d.position({parkingBrake:false});
  const tick=(n)=>{for(let i=0;i<n;i++)d.physicsStep(1/60)};
  const until=(label,fn,n=6000)=>{
    for(let i=0;i<n;i++){if(fn())return;tick(1)}
    assert.fail(label+': '+JSON.stringify(d.car)+' stage '+d.stage());
  };
  const stop=()=>{d.touch.steer=0;d.touch.throttle=0;d.touch.brake=1;tick(55);assert.equal(d.car.speed,0)};
  const go=(throttle=0)=>{d.touch.throttle=throttle;d.touch.brake=0};
  go(1);until('approach ramp',()=>d.car.z<54.8);stop();tick(185);
  assert.match(d.ui.examinerText.textContent,/3초 정지 확인/);
  go(1);until('reach signal',()=>d.car.z<32.6);stop();
  d.position({signal:1});go();
  until('near first turn',()=>d.car.z<24.9);
  d.touch.steer=1;
  until('turn right at intersection',()=>d.car.yaw>1.45&&d.car.x>4);
  d.touch.steer=0;go(1);
  until('approach parking',()=>d.car.x>45.2);stop();
  assert.equal(d.stage(),'PARK');
  assert.equal(d.setAutoGear('R'),true);
  d.touch.steer=1;go();
  until('turn into parking bay',()=>d.car.yaw<.13);
  d.touch.steer=0;
  until('reverse over parking sensor',()=>d.car.z>34.6);stop();
  d.position({parkingBrake:true});tick(70);
  assert.equal(d.stage(),'PARK_EXIT');
  d.position({parkingBrake:false});assert.equal(d.setAutoGear('D'),true);go();
  until('exit parking bay',()=>d.car.z<25.5);
  d.touch.steer=1;
  until('eastbound after parking',()=>d.car.yaw>1.48);
  d.touch.steer=0;go(1);
  until('reach emergency trigger',()=>d.events().some(e=>e.label==='돌발')&&d.car.x>92);
  stop();d.toggleHazard();tick(210);
  assert.equal(d.stage(),'FINISH');
  d.toggleHazard();d.position({signal:1});go();
  until('approach return-lane turn',()=>d.car.x>104.7);
  d.touch.steer=1;
  until('turn toward finish',()=>d.car.yaw>3.105);
  d.touch.steer=0;go(1);
  until('approach finish bay',()=>d.car.z>67);stop();
  assert.equal(d.stage(),'SECURE',JSON.stringify(d.car));
  assert.equal(d.setAutoGear('P'),true);
  d.position({parkingBrake:true,engine:false});tick(2);
  assert.equal(d.state(),'result');
  assert.equal(d.ui.resultTitle.textContent,'연습 완료');
  assert.equal(d.sections().parking,'ok');
  assert.equal(d.sections().acceleration,'ok');
  assert.equal(d.sections().emergency,'ok');
});
