import * as THREE from '../../assets/vendor/three-r160/three.module.js';
import {WIDTH,HEIGHT,places,signalState} from './school-engine.mjs';

const rgb={
  meadow:0x90ab72,curb:0xcfc59c,asphalt:0x4f646a,mark:0xdfdccc,
  path:0x9cddff,cream:0xffedb1,car:0xffc653,glass:0x436574
};
const block=new THREE.BoxGeometry(1,1,1);
const sphere=new THREE.IcosahedronGeometry(1,1);
const cylinder=new THREE.CylinderGeometry(1,1,1,12);
const circle=new THREE.CircleGeometry(1,24);
const plane=new THREE.PlaneGeometry(1,1);
const materialBank=new Map();
function paint(color,flat=false){
  const key=color+'-'+flat;
  if(!materialBank.has(key))materialBank.set(key,flat?new THREE.MeshBasicMaterial({color}):new THREE.MeshLambertMaterial({color}));
  return materialBank.get(key);
}
function shape(parent,geo,color,x,y,z,w,h,d,flat=false){
  const m=new THREE.Mesh(geo,paint(color,flat));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
}
const box=(p,color,x,y,z,w,h,d,flat)=>shape(p,block,color,x,y,z,w,h,d,flat);
function outline(group,color,rect,y){
  const {x,y:z,w,h:d}=rect;
  for(const v of [z,z+d])box(group,color,x+w/2,y,v,w,1,3,true);
  for(const u of [x,x+w])box(group,color,u,y,z+d/2,3,1,d,true);
}
function groundShadow(p,x,z,w,h){
  const m=shape(p,circle,0x53604e,x,.32,z,w,h,1,true);m.rotation.x=-Math.PI/2;return m;
}
function signTexture(text,fg,bg,cache){
  const key=text+'|'+fg+'|'+bg;
  if(cache.has(key))return cache.get(key);
  const c=document.createElement('canvas');c.width=256;c.height=80;
  const ctx=c.getContext('2d');if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,256,80)}
  ctx.fillStyle=fg;ctx.textBaseline='middle';ctx.textAlign='center';ctx.font='900 45px system-ui,sans-serif';
  ctx.fillText(text,128,42,241);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshBasicMaterial({map,transparent:!bg,depthWrite:!!bg,side:THREE.DoubleSide});
  cache.set(key,material);return material;
}
function label(p,cache,text,x,y,z,w,h,angle,flat=false,bg=null){
  const o=new THREE.Mesh(plane,signTexture(text,'#fff2cd',bg,cache));
  o.position.set(x,y,z);o.scale.set(w,h,1);
  if(flat){o.rotation.order='YXZ';o.rotation.x=-Math.PI/2;}
  o.rotation.y=angle;p.add(o);return o;
}
function line(p,x1,z1,x2,z2,y,color,width){
  const len=Math.hypot(x2-x1,z2-z1);
  const m=box(p,color,(x1+x2)/2,y,(z1+z2)/2,len,1,width,true);
  m.rotation.y=-Math.atan2(z2-z1,x2-x1);
}
function arrows(p,points){
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[x2,z2]=points[i],len=Math.hypot(x2-x,z2-z);
    const dx=(x2-x)/len,dz=(z2-z)/len;
    for(let u=14;u<len-8;u+=26){
      const px=x+dx*u,pz=z+dz*u;
      line(p,px-dx*7+dz*6,pz-dz*7-dx*6,px,pz,1.17,rgb.path,2.2);
      line(p,px-dx*7-dz*6,pz-dz*7+dx*6,px,pz,1.17,rgb.path,2.2);
    }
  }
}
function tree(p,x,z,i){
  const h=32+(i%4)*4;
  groundShadow(p,x+6,z+4,14,11);
  shape(p,cylinder,0x826443,x,h*.24,z,3.6,h*.49,3.6);
  shape(p,sphere,[0x5b8854,0x729c55,0x6e995f][i%3],x,h*.71,z,h*.41,h*.56,h*.41);
  shape(p,sphere,0x85aa61,x-5,h*.83,z-4,h*.30,h*.39,h*.32);
}
function building(p,cache,[left,top,w,d,name,tint],i){
  const x=left+w/2,z=top+d/2,h=25+(i%2)*8;
  box(p,0x788563,x+4,.39,z+4,w+12,1,d+13,true);
  box(p,0xe9d7ad,x,h/2,z,w,h,d);
  box(p,Number.parseInt(tint.slice(1),16),x,h+2,z,w+7,5,d+7);
  box(p,0xa77b55,x,h+5,z,w-8,3,d-8);
  box(p,0xe8c691,x,h+7,z,w-12,2,d-12);
  const sides=[z+d/2+.3,z-d/2-.3];
  for(const side of sides){
    for(let off=-w*.36;off<w*.43;off+=20)box(p,0x628388,x+off,h*.57,side,11,10,1);
    box(p,0x5a6455,x,h*.26,side,14,13,1.4);
  }
  label(p,cache,name,x,h*.8,z+d/2+1,w*.63,12,0,false,'#354f41');
  label(p,cache,name,x,h*.8,z-d/2-1,w*.63,12,Math.PI,false,'#354f41');
}
function road(p,l){
  for(const r of l.roads)box(p,rgb.curb,r.x+r.w/2,.37,r.y+r.h/2,r.w+10,.65,r.h+10);
  for(const r of l.roads)box(p,rgb.asphalt,r.x+r.w/2,.64,r.y+r.h/2,r.w,.7,r.h);
  if(l.id==='free'||l.id==='signal'){
    for(const r of l.roads){
      const along=r.w>=r.h,len=along?r.w:r.h;
      for(let i=12;i<len-9;i+=30)box(p,rgb.mark,along?r.x+i:r.x+r.w/2,1.03,along?r.y+r.h/2:r.y+i,along?12:2,.36,along?2:12,true);
    }
  }
}
function carBody(){
  const car=new THREE.Group(),wheelParts=[],tail=[];
  box(car,0x2f3733,0,4,0,44,4.8,21);
  box(car,rgb.car,0,8,0,43,8.4,21.5);
  box(car,0xffda7a,10,12.5,0,19,2.6,20);
  box(car,rgb.glass,-3,15,0,23,8,18);
  box(car,0xffd67b,-4,19.5,0,16,2.8,17.8);
  for(const z of [-7.5,7.5]){
    box(car,0xffeec3,22,9,z,1.3,2.6,5,true);
    tail.push(box(car,0xbf4a37,-22,9,z,1.3,2.8,5,true));
  }
  for(const x of [-13.5,13.5])for(const z of [-10.7,10.7]){
    const steer=new THREE.Group();steer.position.set(x,4.8,z);car.add(steer);
    const w=shape(steer,cylinder,0x253034,0,0,0,4.8,4,4.8);w.rotation.x=Math.PI/2;
    const hub=shape(steer,cylinder,0xc8cbc4,0,0,z>0?2.06:-2.06,2.55,.4,2.55);hub.rotation.x=Math.PI/2;
    if(x>0)wheelParts.push(steer);
  }
  return {car,wheelParts,tail};
}
function lightSet(p){
  const x=425,z=324;
  box(p,0x434d4a,x,18,z,4,36,4);box(p,0x233538,x,36,z,9,23,12);
  const red=shape(p,sphere,0xff6242,x-5,41,z,3.8,3.8,3.8,true);
  const green=shape(p,sphere,0x4a633c,x-5,32,z,3.8,3.8,3.8,true);
  return {red,green};
}
export function createDriveView(canvas){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.setClearColor(0xbed9dc);renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65));
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0xbcdad8);
  scene.fog=new THREE.Fog(0xcaddcf,530,1500);
  scene.add(new THREE.HemisphereLight(0xfff4df,0x667d66,2.15));
  const sun=new THREE.DirectionalLight(0xffebc3,2.1);sun.position.set(-180,280,-120);scene.add(sun);
  box(scene,rgb.meadow,WIDTH/2,-2,HEIGHT/2,2300,3,2000);
  const camera=new THREE.PerspectiveCamera(49,1,1,2200),overview=new THREE.OrthographicCamera();
  const camPos=new THREE.Vector3(),look=new THREE.Vector3(),nextCam=new THREE.Vector3(),nextLook=new THREE.Vector3();
  const {car,wheelParts,tail}=carBody();scene.add(car);
  const shadow=groundShadow(scene,0,0,24,13);shadow.position.y=1.12;
  const textures=new Map();
  let world,lesson,lastRun,lastGear,lastView,width=0,height=0,stepAt=0,light,bay;
  function build(l){
    if(world)scene.remove(world);
    world=new THREE.Group();scene.add(world);
    light=bay=null;
    road(world,l);
    for(let i=0;i<34;i++){
      const x=37+(i*137.291)%680,z=40+(i*89.211)%415;
      if(!l.roads.some(r=>x>r.x-23&&x<r.x+r.w+23&&z>r.y-23&&z<r.y+r.h+23)&&
        !places[l.id].some(([a,b,w,h])=>x>a-18&&x<a+w+18&&z>b-18&&z<b+h+18))tree(world,x,z,i);
    }
    places[l.id].forEach((b,i)=>building(world,textures,b,i));
    arrows(world,l.path);
    if(l.bay){
      for(const x of [316,366,464,518,568])line(world,x,341,x,443,1.17,rgb.mark,2.4);
      line(world,316,443,568,443,1.17,rgb.mark,2.4);
    }
    if(l.signal){
      box(world,rgb.cream,411,1.23,260,5,.65,125,true);
      for(let x=432;x<492;x+=12)box(world,0xbfc6b5,x,1.14,259,6,.38,117,true);
      light=lightSet(world);
    }
    if(l.target){
      const g=l.target,x=g.x+g.w/2,z=g.y+g.h/2;
      bay=box(world,0x367456,x,1.04,z,g.w,.44,g.h,true);
      outline(world,0xb4e6a8,g,1.4);
      label(world,textures,l.bay?'P':'정차',x,1.48,z,54,17,Math.PI/2,true);
    }
  }
  return (run,controls,view,now=performance.now())=>{
    const rect=canvas.getBoundingClientRect(),w=Math.round(rect.width),h=Math.round(rect.height);
    if(w<2||h<2)return;
    if(w!==width||h!==height){width=w;height=h;renderer.setSize(w,h,false);camera.aspect=w/h;
      // Tall phones need a minimum horizontal field of view to keep the road edges visible.
      camera.fov=Math.min(83,Math.max(49,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(.32)/camera.aspect))));
      camera.updateProjectionMatrix()}
    const newRun=run!==lastRun;
    if(run.lesson!==lesson){lesson=run.lesson;build(lesson)}
    const c=run.car;
    car.position.set(c.x,1.1,c.y);car.rotation.y=-c.a;
    shadow.position.set(c.x+3,1.12,c.y+3);
    shadow.rotation.z=c.a;
    for(const wheel of wheelParts)wheel.rotation.y=-c.steer;
    for(const lamp of tail)lamp.material=paint(controls.brake?0xff454a:0xba4539,true);
    if(light){const green=signalState(run).go;light.red.material=paint(green?0x713730:0xff6242,true);light.green.material=paint(green?0x9bfa79:0x425638,true)}
    if(bay)bay.material=paint(run.hold>0?0x50a06b:0x367456,true);
    const dt=stepAt?Math.max(0,Math.min(.08,(now-stepAt)/1000)):.016;
    stepAt=now;
    if(view==='overview'){
      const aspect=w/h,span=Math.max(578,830/aspect),hw=span*aspect/2;
      overview.left=-hw;overview.right=hw;overview.top=span/2;overview.bottom=-span/2;overview.near=1;overview.far=2200;
      overview.position.set(WIDTH/2,735,HEIGHT/2+268);overview.lookAt(WIDTH/2,0,HEIGHT/2+31);overview.updateProjectionMatrix();
      renderer.render(scene,overview);
    }else{
      const d=c.gear==='R'?-1:1,fx=Math.cos(c.a)*d,fz=Math.sin(c.a)*d;
      const compact=w/h<1.3,wide=w/h>2;
      const back=compact?111:wide?124:128,up=compact?143:wide?164:145,lead=compact?39:wide?40:47;
      nextCam.set(c.x-fx*back,up,c.y-fz*back);
      nextLook.set(c.x+fx*lead,3,c.y+fz*lead);
      const snap=newRun||lastGear!==c.gear||lastView!==view;
      camPos.lerp(nextCam,snap?1:1-Math.exp(-dt*9));
      look.lerp(nextLook,snap?1:1-Math.exp(-dt*11));
      camera.position.copy(camPos);camera.lookAt(look);
      renderer.render(scene,camera);
    }
    lastRun=run;lastGear=c.gear;lastView=view;
  };
}
