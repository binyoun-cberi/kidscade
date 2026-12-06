import {WIDTH,HEIGHT,HALF_LENGTH,HALF_WIDTH,inRect,signalState,places} from './school-engine.mjs';

const rr=(ctx,x,y,w,h,rad,fill)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,rad);ctx.fillStyle=fill;ctx.fill()};
const path=(ctx,pts)=>{ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y))};
function arrow(ctx,x,y,a,fill='#91d9ff',size=8){
  ctx.save();ctx.translate(x,y);ctx.rotate(a);path(ctx,[[-size,-size*.7],[0,0],[-size,size*.7]]);ctx.strokeStyle=fill;ctx.lineWidth=3;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();ctx.restore();
}
function tree(ctx,x,y,i){
  const d=12+i%5*2;
  rr(ctx,x-d+6,y-d+8,d*2,d*2,d,'#51634365');
  rr(ctx,x-d,y-d,d*2,d*2,d,['#497958','#487252','#668d56'][i%3]);
  rr(ctx,x-d+3,y-d+2,d*1.48,d*1.44,d*.73,['#76a66a','#7aa775','#8cb068'][i%3]);
  rr(ctx,x-d+5,y-d+3,7,5,3,'#b8c982');
}
function building(ctx,x,y,w,h,text,tint){
  rr(ctx,x+6,y+7,w,h,9,'#4b5e3c5a');
  rr(ctx,x,y,w,h,8,'#5b6450');
  rr(ctx,x+2,y+2,w-4,h-8,6,tint);
  rr(ctx,x+8,y+8,w-16,12,4,'#ffffff48');
  ctx.fillStyle='#203d34';ctx.textAlign='center';ctx.font='800 15px system-ui';ctx.fillText(text,x+w/2,y+h*.64);
}
function staticMap(ctx,l){
  const grass=ctx.createLinearGradient(0,0,WIDTH,HEIGHT);grass.addColorStop(0,'#a8bd7e');grass.addColorStop(1,'#779b72');
  ctx.fillStyle=grass;ctx.fillRect(0,0,WIDTH,HEIGHT);
  for(let i=0;i<190;i++){
    const x=(i*113.173)%WIDTH,y=(i*72.727)%HEIGHT;
    ctx.fillStyle=i%4?'#dae7a633':'#4e764833';ctx.fillRect(x,y,i%3+1,2);
  }
  rr(ctx,24,28,WIDTH-48,HEIGHT-56,17,'#d5d5a230');
  ctx.strokeStyle='#e8e7b47a';ctx.lineWidth=2;ctx.setLineDash([5,7]);ctx.strokeRect(23,29,WIDTH-46,HEIGHT-58);ctx.setLineDash([]);
  l.roads.forEach(({x,y,w,h})=>rr(ctx,x-9,y-7,w+18,h+17,18,'#63795a88'));
  l.roads.forEach(({x,y,w,h})=>rr(ctx,x-5,y-5,w+10,h+10,12,'#e0d8a8'));
  l.roads.forEach(({x,y,w,h})=>rr(ctx,x,y,w,h,8,'#4b6062'));
  for(let i=0;i<22;i++){
    let x=31+(i*137.291)%690,y=55+(i*89.211)%400;
    if(!l.roads.some(z=>inRect(x,y,{x:z.x-21,y:z.y-21,w:z.w+42,h:z.h+42}))&&
      !places[l.id].some(([a,b,w,h])=>inRect(x,y,{x:a-12,y:b-12,w:w+24,h:h+24})))tree(ctx,x,y,i);
  }
  places[l.id].forEach(spec=>building(ctx,...spec));
  ctx.lineWidth=1.4;ctx.strokeStyle='#c5d3d352';ctx.setLineDash([10,9]);
  l.roads.forEach(z=>{
    const horizontal=z.w>z.h;
    if(l.id==='free'||l.id==='signal'){
      const mid=horizontal?z.y+z.h/2:z.x+z.w/2;
      path(ctx,horizontal?[[z.x+11,mid],[z.x+z.w-11,mid]]:[[mid,z.y+11],[mid,z.y+z.h-11]]);ctx.stroke();
    }
  });ctx.setLineDash([]);
  if(l.bay){
    ctx.strokeStyle='#dce4cf96';ctx.lineWidth=3;
    for(const x of [316,366,464,518,568]){path(ctx,[[x,341],[x,443]]);ctx.stroke()}
    path(ctx,[[316,442],[568,442]]);ctx.stroke();
    ctx.fillStyle='#dbe9d18a';ctx.font='800 15px system-ui';ctx.textAlign='center';ctx.fillText('주차 연습장',492,327);
  }
  if(l.signal){
    rr(ctx,408,197,5,124,1,'#fff2cc');
    for(let x=428;x<492;x+=12)rr(ctx,x,198,6,118,1,'#ebebd45e');
    ctx.fillStyle='#f7e6b5';ctx.font='800 15px system-ui';ctx.textAlign='center';ctx.fillText('정지선',383,310);
  }
  if(l.path.length>1){
    path(ctx,l.path);ctx.lineJoin='round';ctx.strokeStyle='#94d8ff92';ctx.setLineDash([5,10]);ctx.lineWidth=2.3;ctx.stroke();ctx.setLineDash([]);
    for(let i=1;i<l.path.length;i++){
      const a=l.path[i-1],b=l.path[i],d=Math.hypot(a[0]-b[0],a[1]-b[1]),angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
      for(let t=45;t<d-12;t+=69)arrow(ctx,a[0]+t*Math.cos(angle),a[1]+t*Math.sin(angle),angle);
    }
  }
}
function target(ctx,t,active,done){
  rr(ctx,t.x,t.y,t.w,t.h,8,active?'#459b6b':'#285f53');
  ctx.strokeStyle=active?'#f9f2b6':'#aadea6';ctx.lineWidth=2.5;
  ctx.beginPath();ctx.roundRect(t.x+3,t.y+3,t.w-6,t.h-6,7);ctx.stroke();
  for(let i=1;i<5;i++)rr(ctx,t.x+t.w*i/5-2,t.y+8,4,8,1,'#d3ecc5');
  ctx.fillStyle='#fff8db';ctx.font='900 19px system-ui';ctx.textAlign='center';ctx.fillText(done?'완료 ✓':'STOP',t.x+t.w/2,t.y+t.h/2+7);
}
function player(ctx,c,brake){
  ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.a);
  rr(ctx,-HALF_LENGTH+3,-HALF_WIDTH+4,HALF_LENGTH*2,HALF_WIDTH*2,7,'#0d282b8c');
  for(const y of [-12,12]){
    rr(ctx,-16,y-2,9,4,2,'#182c30');
    ctx.save();ctx.translate(13,y);ctx.rotate(c.steer);rr(ctx,-4,-2,8,4,2,'#182c30');ctx.restore();
  }
  rr(ctx,-HALF_LENGTH,-HALF_WIDTH,HALF_LENGTH*2,HALF_WIDTH*2,6,'#ffbf52');
  rr(ctx,-21,-9,40,18,5,'#ffda70');
  rr(ctx,-13,-8,23,16,5,'#284c56');
  rr(ctx,-9,-7,13,14,4,'#87afb8');
  rr(ctx,6,-7,5,14,2,'#46727e');
  for(const y of [-8,5]){
    rr(ctx,17,y,4,3,1,'#fff4cb');rr(ctx,-22,y,4,3,1,brake?'#ff473f':'#bc623e');
  }
  arrow(ctx,33,0,0,'#fff8c7',7);
  ctx.restore();
}
export function createPainter(canvas){
  const ctx=canvas.getContext('2d');
  const cache=document.createElement('canvas');cache.width=WIDTH;cache.height=HEIGHT;
  let lesson;
  return (run,controls)=>{
    if(lesson!==run.lesson){
      lesson=run.lesson;staticMap(cache.getContext('2d'),lesson);
    }
    ctx.drawImage(cache,0,0,canvas.width,canvas.height);
    ctx.save();ctx.scale(canvas.width/WIDTH,canvas.height/HEIGHT);
    if(lesson.target)target(ctx,lesson.target,run.hold>0,run.complete);
    if(lesson.signal){
      const go=signalState(run).go;
      rr(ctx,424,143,64,32,8,'#273632');rr(ctx,429,148,22,22,11,go?'#753f32':'#ff795e');rr(ctx,459,148,22,22,11,go?'#9af274':'#426b42');
    }
    player(ctx,run.car,controls.brake);ctx.restore();
  };
}
