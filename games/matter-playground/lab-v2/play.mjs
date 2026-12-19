import factory from '../vendor/Box2D.js';
import {createLab,limit} from './world.mjs';
const $=id=>document.getElementById(id);
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
const hint=$('hint');
async function launch(){
  const b=await factory({locateFile:f=>new URL('../vendor/'+f,import.meta.url).href});
  const lab=createLab(b);
  let sand=false,plank=false,paused=false,pointer=null,x=5.3,bursts=[];
  const guide='실험판을 누르거나 손가락으로 움직여 봐요. 바로 위에서 재료가 떨어져요.';
  hint.textContent=guide;
  function choose(value){
    sand=value;
    $('water').setAttribute('aria-pressed',String(!sand));
    $('sand').setAttribute('aria-pressed',String(sand));
  }
  $('water').onclick=()=>choose(false);
  $('sand').onclick=()=>choose(true);
  $('target').onclick=()=>{
    plank=!plank;
    $('target').textContent='조작 대상 · '+(plank?'시소':'물레방아');
  };
  function resume(){
    paused=false;
    $('pause').textContent='일시 정지';
  }
  $('pause').onclick=()=>{
    if(paused)return resume();
    paused=true;
    pointer=null;
    $('pause').textContent='계속하기';
  };
  $('reset').onclick=()=>location.reload();
  function burst(at,grain){
    resume();
    return {at,grain,remaining:25};
  }
  $('demo').onclick=()=>{bursts=[burst(5.3,false),burst(10,true)];};
  function side(dir){bursts=[burst(plank?11.7+dir*1.7:4+dir*1.3,sand)];}
  $('left').onclick=()=>side(-1);
  $('right').onclick=()=>side(1);
  function move(e){
    if(e.pointerId!==pointer)return;
    const rect=canvas.getBoundingClientRect();
    x=Math.max(.65,Math.min(15.35,(e.clientX-rect.left)*16/rect.width));
  }
  canvas.onpointerdown=e=>{
    if(pointer!==null)return;
    resume();
    bursts=[];
    pointer=e.pointerId;
    canvas.setPointerCapture(pointer);
    move(e);
    pour(x,sand);
    next=5;
  };
  canvas.onpointermove=move;
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
    if(pointer===e.pointerId)pointer=null;
  };
  function pour(at,grain){
    if(!lab.pour(at,grain))hint.textContent='실험판이 가득 찼어요. 초기화하면 다시 시작할 수 있어요.';
  }
  let next=0;
  function tick(){
    if(--next<=0){
      next=5;
      if(pointer!==null)pour(x,sand);
      bursts=bursts.filter(r=>{pour(r.at,r.grain);return --r.remaining>0;});
    }
    lab.step();
  }
  const c=ctx;
  c.scale(80,80);
  function circle(x,y,r,color){
    c.fillStyle=color;
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function machine(body,x,y,w,rotor){
    c.save();c.translate(x,y);
    c.fillStyle='#35536a';
    c.beginPath();c.moveTo(-.64,9.75-y);c.lineTo(0,-.2);c.lineTo(.64,9.75-y);c.fill();
    c.rotate(body.GetAngle());
    for(let i=0;i<(rotor?2:1);i++){
      c.fillStyle=rotor?'#64e4c6':'#ffa775';
      c.fillRect(-w,-.11,2*w,.22);
      c.fillStyle='#123044';
      for(let j=-w+.15;j<w;j+=.3)c.fillRect(j,-.1,.025,.07);
      c.rotate(Math.PI/2);
    }
    circle(0,0,.31,'#c4e2eb');circle(0,0,.2,'#24445c');circle(0,0,.085,'white');
    c.restore();
  }
  function draw(){
    c.clearRect(0,0,16,10);
    c.strokeStyle='#324d62';c.lineWidth=.015;
    c.beginPath();
    for(let i=1;i<16;i++){c.moveTo(i,0);c.lineTo(i,10);c.moveTo(0,i);c.lineTo(16,i);}
    c.stroke();
    c.strokeStyle='#29465e';c.lineWidth=.5;c.strokeRect(0,0,16,10);
    c.font='bold .5px system-ui';c.textAlign='center';
    c.fillStyle='#95c1d4';c.fillText('물레방아',4,1.6);c.fillText('시소',11.7,1.6);
    machine(lab.wheel,4,5.6,1.9,true);
    machine(lab.plank,11.7,6.3,2.7,false);
    lab.particles((px,py,s)=>circle(px,py,s?.082:.096,s?'#ffd371':'#52c8ff'));
    $('speed').textContent='회전 '+(lab.wheel.GetAngularVelocity()*30/Math.PI).toFixed(1)+' rpm';
    $('angle').textContent='기울기 '+Math.round(lab.plank.GetAngle()*180/Math.PI)+'°';
    $('count').textContent='입자 '+lab.count()+' / '+limit;
  }
  let last=performance.now(),time=0;
  function frame(now){
    time+=Math.min(80,now-last);last=now;
    while(time>=1000/60){if(!paused)tick();time-=1000/60;}
    if(!paused)draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
launch().catch(()=>{hint.textContent='물리 엔진을 열지 못했어요. 새로고침해 주세요.';});
