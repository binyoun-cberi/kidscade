import {WIDTH,HEIGHT,lessons,createRun,step,changeGear,hint,signalState,scoreFor} from './school-engine.mjs';
import {createPainter} from './school-map.mjs';

const $=s=>document.querySelector(s);
const painted=createPainter($('#map'));
const buttons=$('#lesson-list'),canvas=$('#map'),scene=$('#scene'),cameraButton=$('#camera'),lessonDialog=$('#lesson-dialog');
let driveView=null,view='follow';
function toggleView(){
  if(!driveView)return;
  view=view==='follow'?'overview':'follow';
  cameraButton.textContent=view==='follow'?'코스 전체 보기':'차 따라가기';
  repaint();
}
function showMap(){
  driveView=null;scene.hidden=true;canvas.hidden=false;cameraButton.hidden=true;
  repaint();
}
cameraButton.addEventListener('click',toggleView);
scene.addEventListener('webglcontextlost',e=>{e.preventDefault();showMap()});
import('./school-3d.mjs?v=school3').then(({createDriveView})=>{
  driveView=createDriveView(scene);
  scene.hidden=false;canvas.hidden=true;cameraButton.hidden=false;
  repaint();
}).catch(()=>showMap());
const keymap={
  ArrowUp:'go',KeyW:'go',ArrowDown:'brake',KeyS:'brake',Space:'brake',
  ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'
};
const keys=new Set(),touch=new Map();
const holdButtons=[...document.querySelectorAll('[data-hold]')];
const gearButtons=[...document.querySelectorAll('[data-gear]')];
const resultsKey='drivingSchoolResultsV1';
let best={},active=0,run=createRun(lessons[0]),started=false,paused=false,renderAt=0,accumulator=0;
try{
  const gameStorage=window.KidscadeStorage;
  const raw=gameStorage?gameStorage.getRaw(resultsKey):localStorage.getItem('kidscade_driving_school_results_v1');
  const saved=JSON.parse(raw||'{}');
  for(const l of lessons)if(l.target&&Number.isFinite(saved?.[l.id])&&saved[l.id]>=0&&saved[l.id]<=100)best[l.id]=saved[l.id];
}catch(_){}

const cardNodes=lessons.map((lesson,index)=>{
  const b=document.createElement('button');
  b.type='button';b.className='lesson-btn';b.dataset.lesson=lesson.id;
  b.innerHTML='<i aria-hidden="true"></i><span><b></b><small></small></span><span class="complete-dot"></span>';
  b.querySelector('i').textContent=lesson.icon;
  b.querySelector('b').textContent=lesson.title;
  b.querySelector('small').textContent=lesson.summary;
  b.addEventListener('click',()=>{select(index);closeLessons()});
  buttons.append(b);return b;
});
function updateLessons(){
  const done=Object.keys(best).length;
  $('#progress').textContent='연습 '+done+' / 5 완료';
  cardNodes.forEach((b,i)=>{
    b.setAttribute('aria-current',String(active===i));
    b.querySelector('.complete-dot').textContent=best[lessons[i].id]!==undefined?'✓':'';
  });
}
function report(result){
  try{window.KidscadeGame?.result?.(result)}catch(_){}
}
function select(i){
  keys.clear();touch.clear();
  if(started&&!run.complete)report({scope:'session',status:'completed',practice:true,lessonId:run.lesson.id,outcome:'quit'});
  active=i;run=createRun(lessons[i]);started=false;accumulator=0;
  $('#finish').hidden=true;
  $('#map-number').textContent=run.lesson.target?String(i+1).padStart(2,'0'):'◎';
  $('#map-name').textContent=run.lesson.title;
  updateLessons();
  repaint();
}
function finish(){
  keys.clear();touch.clear();
  const score=scoreFor(run);
  const improved=best[run.lesson.id]===undefined||score>best[run.lesson.id];
  if(improved){
    best[run.lesson.id]=score;
    try{
      const value=JSON.stringify(best);
      if(window.KidscadeStorage)window.KidscadeStorage.setRaw(resultsKey,value);
      else localStorage.setItem('kidscade_driving_school_results_v1',value);
    }catch(_){}
  }
  report({scope:'session',status:'completed',practice:true,outcome:'clear',lessonId:run.lesson.id,score});
  const done=Object.keys(best).length;
  if(improved&&done===5){
    const score=Math.round(Object.values(best).reduce((a,b)=>a+b,0)/5);
    report({scope:'mission',status:'completed',outcome:'clear',passed:true,score,lessonCount:done});
  }
  updateLessons();
  $('#finish-title').textContent=done===5?'연습 배지 완성!':'연습 완료!';
  $('#finish-copy').textContent=run.lesson.title+' · '+(run.faults?'끝까지 해냈어요. 다시 하면 더 익숙해져요.':'한 번도 부딪히지 않고 끝냈어요.');
  const next=active+1;
  $('#next').textContent=lessons[next]?.target?'다음 연습 →':'자유 주행 →';
  $('#finish').hidden=false;
  $('#next').focus({preventScroll:true});
}
function markStart(){
  if(!started){started=true;try{window.KidscadeGame?.start?.({lessonId:run.lesson.id,mode:'driving-school'})}catch(_){}}
}
function controls(){
  const values=new Set([...keys].map(k=>keymap[k]));
  for(const control of touch.values())values.add(control);
  return Object.fromEntries([...values].filter(Boolean).map(n=>[n,true]));
}
function repaint(){
  const inp=controls(),speed=String(Math.round(Math.abs(run.car.v)*.18)),gh=run.car.gear;
  if($('#speed').textContent!==speed)$('#speed').textContent=speed;
  $('#map-gear').textContent=gh;
  const text=hint(run);
  if($('#hint').textContent!==text)$('#hint').textContent=text;
  for(const b of gearButtons)b.setAttribute('aria-pressed',String(b.dataset.gear===gh));
  for(const b of holdButtons)b.classList.toggle('held',!!inp[b.dataset.hold]);
  const lamp=$('#signal');
  lamp.hidden=!run.lesson.signal||run.entered;
  if(!lamp.hidden){
    const {go,remaining}=signalState(run),status=go?'● 초록불 · 출발':'● 빨간불 · 정지'+(remaining?' '+remaining+'초':'');
    if(lamp.textContent!==status)lamp.textContent=status;
    lamp.classList.toggle('green',go);
  }
  if(driveView)driveView(run,inp,view);else painted(run,inp);
}
for(const b of holdButtons){
  b.addEventListener('pointerdown',e=>{
    if(e.button!==0||paused||lessonDialog.open||run.complete)return;
    e.preventDefault();markStart();touch.set(e.pointerId,b.dataset.hold);
    try{b.setPointerCapture(e.pointerId)}catch(_){}
  });
  const release=e=>touch.delete(e.pointerId);
  for(const name of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(name,release);
  b.addEventListener('contextmenu',e=>e.preventDefault());
  b.addEventListener('keydown',e=>{
    if(!['Space','Enter'].includes(e.code)||paused||lessonDialog.open||run.complete)return;
    e.preventDefault();markStart();touch.set(-1,b.dataset.hold);
  });
  b.addEventListener('keyup',e=>{if(['Space','Enter'].includes(e.code)){e.preventDefault();touch.delete(-1)}});
  b.addEventListener('blur',()=>touch.delete(-1));
}
for(const b of gearButtons)b.addEventListener('click',()=>{if(!paused&&!lessonDialog.open&&!run.complete){markStart();changeGear(run,b.dataset.gear);repaint()}});
addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||paused||lessonDialog.open||run.complete)return;
  if(e.code==='KeyV'){if(!e.repeat)toggleView();return}
  if(e.code==='KeyR'){if(!e.repeat){markStart();changeGear(run,run.car.gear==='D'?'R':'D')}return}
  if(!keymap[e.code]||(e.code==='Space'&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();markStart();keys.add(e.code);
});
addEventListener('keyup',e=>keys.delete(e.code));
function clear(){keys.clear();touch.clear();accumulator=0;renderAt=0}
function openLessons(){
  if(lessonDialog.open)return;
  clear();run.car.v=0;
  lessonDialog.showModal();
}
function closeLessons(){
  if(lessonDialog.open)lessonDialog.close();
}
$('#open-lessons').addEventListener('click',openLessons);
$('#finish-lessons').addEventListener('click',openLessons);
$('#close-lessons').addEventListener('click',closeLessons);
lessonDialog.addEventListener('close',clear);
const fullscreenButton=$('#native-fullscreen');
if(document.fullscreenEnabled&&document.documentElement.requestFullscreen){
  fullscreenButton.hidden=false;
  const update=()=>{fullscreenButton.textContent=document.fullscreenElement?'브라우저 전체 화면 끄기':'브라우저 전체 화면'};
  document.addEventListener('fullscreenchange',update);
  fullscreenButton.addEventListener('click',async()=>{
    const status=$('#native-status');status.hidden=true;
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      update();closeLessons();
    }catch(_){status.textContent='브라우저에서 전체 화면 전환을 허용하지 않았어요.';status.hidden=false}
  });
}
addEventListener('blur',clear);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
try{window.KidscadeGame?.registerPauseHandlers?.({pause(){paused=true;clear()},resume(){paused=false;clear()}})}catch(_){}
$('#again').onclick=$('#reset').onclick=()=>select(active);
$('#next').onclick=()=>select(Math.min(active+1,lessons.length-1));
new ResizeObserver(()=>{
  const dpi=Math.min(devicePixelRatio||1,2);
  const w=Math.max(WIDTH,Math.round(canvas.clientWidth*dpi));
  canvas.width=w;canvas.height=Math.round(w*HEIGHT/WIDTH);repaint();
}).observe(canvas);

function loop(now){
  const dt=renderAt?Math.min((now-renderAt)/1000,.075):0;renderAt=now;
  if(!paused&&!lessonDialog.open&&started&&!run.complete){
    accumulator+=dt;
    const inp=controls();
    while(accumulator>=1/120&&!run.complete){step(run,inp,1/120);accumulator-=1/120}
    if(run.complete)finish();
  }
  if(!paused)repaint();
  requestAnimationFrame(loop);
}
select(0);requestAnimationFrame(loop);
