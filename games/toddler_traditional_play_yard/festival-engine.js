(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FestivalEngine=api})(globalThis,function(){
'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),core=['tuho','jegi','hop'],W=480,H=320;
const spots=[{id:'tuho',x:105,y:160,name:'투호',npc:'나무 아저씨'},{id:'jegi',x:375,y:160,name:'제기차기',npc:'소리 누나'},{id:'hop',x:240,y:263,name:'사방치기',npc:'달이'}];
const decor=[{id:'flowers',name:'꽃 화단',price:3},{id:'lanterns',name:'청사초롱',price:4},{id:'pavilion',name:'잔치 쉼터',price:5}];
const walls=[{x:16,y:18,w:142,h:92},{x:169,y:16,w:142,h:96},{x:322,y:18,w:142,h:92},{x:11,y:221,w:62,h:58},{x:406,y:221,w:62,h:58}];
function cleanSave(raw){raw=raw&&typeof raw==='object'?raw:{};return{stamps:[...new Set((Array.isArray(raw.stamps)?raw.stamps:[]).filter(x=>core.includes(x)))],coins:Math.max(0,Math.floor(Number(raw.coins)||0)),soundOn:raw.soundOn!==false,tutorials:raw.tutorials||{},decor:decor.map(d=>d.id).filter(id=>Array.isArray(raw.decor)&&raw.decor.includes(id)),hopBest:clamp(Math.floor(Number(raw.hopBest)||0),0,22)}}
function buyDecor(save,id){const item=decor.find(d=>d.id===id);if(!item||save.decor.includes(id)||save.coins<item.price)return false;save.coins-=item.price;save.decor.push(id);return true}
function resident(spot,t,index=0){const phase=t*.72+index*2;return{x:spot.x+Math.sin(phase)*11,y:spot.y+Math.sin(phase*.6)*3,dir:Math.cos(phase)>=0?1:-1,walking:true}}
function visitor(index,t){const phase=t*(.24+index*.04)+index*2.1;return{x:240+Math.sin(phase)*(index===0?80:108),y:218+Math.cos(phase)*15,dir:Math.cos(phase)>=0?1:-1,walking:true}}
function award(save,id){if(!core.includes(id))return null;const first=!save.stamps.includes(id);if(first)save.stamps.push(id);save.coins+=first?3:1;return{first,mastery:first&&core.every(x=>save.stamps.includes(x))}}
function free(x,y){return x>=15&&x<=465&&y>=119&&y<=306&&!walls.some(r=>x>r.x-7&&x<r.x+r.w+7&&y>r.y-5&&y<r.y+r.h+5)}
function move(p,dx,dy,dt){const length=Math.hypot(dx,dy);if(length<.001)return false;const speed=92*Math.min(dt,.05)/Math.max(1,length);const nx=clamp(p.x+dx*speed,15,465),ny=clamp(p.y+dy*speed,119,306);const ox=p.x,oy=p.y;if(free(nx,p.y))p.x=nx;if(free(p.x,ny))p.y=ny;if(Math.abs(dx)>.05)p.dir=dx<0?-1:1;return Math.hypot(p.x-ox,p.y-oy)>.001}
function nearest(p,range=35){return spots.map(s=>({s,d:Math.hypot(s.x-p.x,s.y-p.y)})).filter(x=>x.d<=range).sort((a,b)=>a.d-b.d)[0]?.s||null}
function tuho(){return{aim:0,power:.5,jar:0,hits:0,tries:0,misses:0,shot:null,done:false,landing:null}}
function tolerance(s){return Math.min(30,(s.hits===0?22:19)+Math.max(0,s.misses-1)*3)}
function predict(s){const v=55+100*s.power,a=s.aim*Math.PI/180,vz=85+35*s.power,t=(vz+Math.sqrt(vz*vz-500))/125;return{x:Math.sin(a)*v*t,y:Math.cos(a)*v*t}}
function pullAim(dx,dy){return{aim:clamp(-dx*.55,-35,35),power:clamp(dy/76,.1,1)}}
function launch(s){if(s.shot||s.done)return false;s.tries++;const v=55+100*s.power,angle=s.aim*Math.PI/180;s.shot={x:0,y:0,z:18,vx:Math.sin(angle)*v,vy:Math.cos(angle)*v,vz:85+35*s.power};return true}
function stepThrow(s,dt){const p=s.shot;if(!p)return null;const prev={...p};p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt-62.5*dt*dt;p.vz-=125*dt;if(p.vz<0&&prev.z>=20&&p.z<=20){const k=clamp((prev.z-20)/(prev.z-p.z),0,1),x=prev.x+(p.x-prev.x)*k,y=prev.y+(p.y-prev.y)*k;const hit=Math.hypot(x-s.jar,y-174)<=tolerance(s);s.landing={x,y,hit};s.shot=null;if(hit){s.hits++;s.misses=0}else s.misses++;s.done=s.hits>=2;if(!s.done)s.jar=[0,-16,16][s.hits];return hit?'hit':'miss'}if(p.z<0||p.y>320){s.landing={x:p.x,y:p.y,hit:false};s.misses++;s.shot=null;return'miss'}return null}
function jegi(){return{x:240,dir:1,jx:240,z:105,vx:11,vz:0,score:0,best:0,done:false,cool:0,misses:0}}
function kickWindow(s){return{low:s.misses>=2?7:12,high:s.misses>=2?73:66,range:s.misses>=2?48:40}}
function readyKick(s){const w=kickWindow(s);return !s.done&&s.cool<=0&&s.vz<0&&s.z>=w.low&&s.z<=w.high&&Math.abs(s.jx-s.x)<=w.range}
function kick(s,foot){if(s.done||s.cool>0)return false;const ready=readyKick(s);s.cool=.14;if(!ready)return false;s.score++;s.best=Math.max(s.best,s.score);s.z=Math.max(25,s.z);s.vz=112;s.vx=foot==='L'?22:-22;s.dir=foot==='L'?1:-1;s.done=s.score>=5;return true}
function stepJegi(s,dt,dx){if(s.done)return null;s.x=clamp(s.x+dx*145*dt,26,454);if(Math.abs(dx)>.1)s.dir=dx<0?-1:1;s.cool=Math.max(0,s.cool-dt);s.jx+=s.vx*dt;s.z+=s.vz*dt-65*dt*dt;s.vz-=130*dt;if(s.jx<22||s.jx>458){s.jx=clamp(s.jx,22,458);s.vx=-s.vx}if(s.z<=0){s.misses++;s.score=0;s.z=105;s.vz=0;s.jx=s.x;s.vx=s.vx>=0?-11:11;return'drop'}return null}
const cells=[null,{x:240,y:253},{x:204,y:205},{x:276,y:205},{x:240,y:157},{x:204,y:109},{x:276,y:109}];
function hop(){return{target:1,stone:0,route:[],index:0,at:0,jump:null,throwing:null,done:false,beat:0,perfect:0,total:0,lastGrade:'',glow:0}}
// Cross each row once per direction. In paired rows either safe square is legal.
function rowsFor(n){return [[1],[2,3],[4],[5,6],[4],[2,3],[1],[0]].map(row=>row.filter(x=>x!==n)).filter(row=>row.length)}
function routeFor(n){return rowsFor(n).map(row=>row[0])}
function nextHop(s){return s.stone&&!s.done?(rowsFor(s.stone)[s.index]||[]):[]}
function hopBeat(s){return 1-Math.abs((s.beat%1.6)/.8-1)}
function hopGrade(s){return hopBeat(s)>=.58?'perfect':'good'}
function recordHop(save,s){if(!s.done)return false;const best=clamp(s.perfect,0,22);if(best<=(save.hopBest||0))return false;save.hopBest=best;return true}
function throwStone(s,n){if(s.stone||s.throwing||s.done||n<1||n>6)return false;s.throwing={n,t:0};return true}
function hopJump(s,n){if(!s.stone||s.jump||s.done||!nextHop(s).includes(n))return false;const grade=hopGrade(s);s.jump={from:s.at,to:n,t:0,grade};return true}
function stepHop(s,dt){s.glow=Math.max(0,s.glow-dt);if(s.stone&&!s.jump&&!s.done)s.beat+=dt;if(s.throwing){s.throwing.t+=dt;if(s.throwing.t>=.45){const n=s.throwing.n;s.throwing=null;if(n!==s.target)return'miss';s.stone=n;s.route=routeFor(n);s.index=0;s.beat=0;return'stone'}}if(s.jump){s.jump.t+=dt;if(s.jump.t>=.30){s.at=s.jump.to;s.lastGrade=s.jump.grade;s.total++;if(s.lastGrade==='perfect')s.perfect++;s.glow=.5;s.jump=null;s.beat=0;s.index++;if(s.index===s.route.length){if(s.target===3){s.done=true;return'win'}s.target++;s.stone=0;s.route=[];s.index=0;s.at=0;return'round'}return'land'}}return null}
return{W,H,core,spots,walls,decor,clamp,cleanSave,award,buyDecor,resident,visitor,free,move,nearest,tuho,tolerance,predict,pullAim,launch,stepThrow,jegi,kickWindow,readyKick,kick,stepJegi,cells,hop,rowsFor,routeFor,nextHop,hopBeat,hopGrade,recordHop,throwStone,hopJump,stepHop}
});
