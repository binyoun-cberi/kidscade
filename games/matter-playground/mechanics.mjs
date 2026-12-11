import factory from './vendor/Box2D.js';

const X=16,Y=10,LIMIT=2200,BODY_LIMIT=75;
const clamp=(a,l,h)=>Math.max(l,Math.min(a,h));
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;

export async function makeWorkshop(canvas) {
  const b=await factory({locateFile:f=>new URL('./vendor/'+f,import.meta.url).href});
  const ctx=canvas.getContext('2d');
  let world, tank, ground, things=[], grab=null;
  const vec=new b.b2Vec2();
  const vector=(x,y)=>{vec.Set(x,y);return vec;};
  function forget(obj) {
    if(obj) delete b.getCache(b.getClass(obj))[b.getPointer(obj)];
  }
  function block({key,x,y,a=0,w=.42,h=.42,vx=0,vy=0,av=0}) {
    if(things.length>=BODY_LIMIT && key!=='edge') return;
    const def=new b.b2BodyDef(), shape=new b.b2PolygonShape();
    def.position.Set(x,y);def.angle=a;
    def.type=['wall','edge'].includes(key)?b.b2_staticBody:b.b2_dynamicBody;
    const body=world.CreateBody(def);
    let pivot=null;
    const fixture=(halfW,halfH)=>{
      shape.SetAsBox(halfW,halfH);
      const f=body.CreateFixture(shape,key==='float'?.23:2.1);
      f.SetFriction(.38);forget(f);
    };
    if(key==='wheel'){
      fixture(w,h);fixture(h,w);
      const pin=new b.b2RevoluteJointDef();
      pin.Initialize(ground,body,vector(x,y));pivot=world.CreateJoint(pin);b.destroy(pin);
    }else fixture(w,h);
    if(def.type===b.b2_dynamicBody){
      body.SetLinearVelocity(vector(vx,vy));body.SetAngularVelocity(av);
    }
    forget(def.position);b.destroy(def);b.destroy(shape);
    const pos=body.GetPosition();
    if(key==='edge')forget(pos);else things.push({key,w,h,body,pos,pivot});
    if(key==='edge')forget(body); // world owns it
  }
  function release(){
    if(!grab)return;
    world.DestroyJoint(grab.joint);
    forget(grab.joint);forget(grab.base);grab=null;
  }
  function reset(){
    release();
    if(world){
      for(const t of things){forget(t.pos);forget(t.pivot);forget(t.body);}
      forget(ground);forget(tank);b.destroy(world);
    }
    things=[];
    world=new b.b2World(vector(0,10));
    const def=new b.b2BodyDef();ground=world.CreateBody(def);b.destroy(def);
    const psd=new b.b2ParticleSystemDef();
    psd.radius=.093;psd.dampingStrength=.35;psd.maxCount=LIMIT;
    tank=world.CreateParticleSystem(psd);tank.SetMaxParticleCount(LIMIT);b.destroy(psd);
    for(const [x,y,w,h] of [[.05,5,.12,5],[15.95,5,.12,5],[8,9.95,8,.12],[8,.05,8,.12]]) block({key:'edge',x,y,w,h});
  }
  function sprinkle(x,y){
    const d=new b.b2ParticleDef();
    const before=tank.GetParticleCount();
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      if(tank.GetParticleCount()>=LIMIT)break;
      d.position.Set(clamp(x+i*.16,.23,15.77),clamp(y+j*.16,.23,9.77));tank.CreateParticle(d);
    }
    forget(d.position);b.destroy(d);
    return tank.GetParticleCount()>before;
  }
  function acceptWater(x,y,n){
    if(n!==9||LIMIT-tank.GetParticleCount()<n)return false;
    x=clamp(x,.39,15.61);y=clamp(y,.39,9.61);
    const d=new b.b2ParticleDef(),created=[];
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      d.position.Set(clamp(x+i*.16,.23,15.77),clamp(y+j*.16,.23,9.77));
      const index=tank.CreateParticle(d);
      if(index>=0)created.push(index);
    }
    forget(d.position);b.destroy(d);
    if(created.length===n)return true;
    for(const i of created)tank.DestroyParticle(i,false);
    return false;
  }
  // LiquidFun marks removed particles as zombies until the next world step.
  // Ordinary water has zero flags; skip elastic/spring groups and zombies.
  function moveWater(x,y,n,accept){
    if(n!==9)return false;
    const pos=tank.GetPositionBuffer(),offset=b.getPointer(pos)/4,hits=[];
    const count=tank.GetParticleCount();
    for(let i=0;i<count;i++){
      if(tank.GetParticleFlags(i)!==0)continue;
      const j=offset+i*2,dx=b.HEAPF32[j]-x,dy=b.HEAPF32[j+1]-y;
      const d=dx*dx+dy*dy;
      if(d<=.85*.85)hits.push([i,d]);
    }
    forget(pos);
    if(hits.length<n)return false;
    hits.sort((a,c)=>a[1]-c[1]);
    if(!accept())return false;
    for(const [i] of hits.slice(0,n))tank.DestroyParticle(i,false);
    return true;
  }
  function gel(x,y,positions=null){
    if(tank.GetParticleCount()>LIMIT-(positions?positions.length/2:95))return;
    const sh=new b.b2CircleShape(),d=new b.b2ParticleGroupDef();
    sh.m_radius=.65;
    d.flags=b.b2_elasticParticle|b.b2_springParticle;
    d.strength=.88;
    let ptr=0;
    if(positions){
      ptr=b._malloc(positions.length*4);
      b.HEAPF32.set(positions,ptr/4);d.positionData=b.wrapPointer(ptr,b.b2Vec2);d.particleCount=positions.length/2;
    }else{
      d.shape=sh;d.position.Set(clamp(x,.8,15.2),clamp(y,.8,9.2));
    }
    forget(tank.CreateParticleGroup(d));
    if(ptr){forget(d.positionData);b._free(ptr);}
    forget(d.position);b.destroy(d);b.destroy(sh);
  }
  function hit(x,y,movable=false){
    for(let i=things.length-1;i>=0;i--){
      const t=things[i];
      if(movable&&t.key==='wall')continue;
      const dx=x-t.pos.x,dy=y-t.pos.y,a=t.body.GetAngle(),c=Math.cos(a),s=Math.sin(a);
      const lx=Math.abs(dx*c+dy*s),ly=Math.abs(-dx*s+dy*c);
      if((lx<=t.w+.12&&ly<=t.h+.12)||(t.key==='wheel'&&lx<=t.h+.12&&ly<=t.w+.12))return i;
    }
    return -1;
  }
  function action(tool,x,y,x0=x,y0=y){
    x=clamp(x,.24,15.76);y=clamp(y,.24,9.76);
    if(tool==='water')return sprinkle(x,y);
    if(tool==='gel')return gel(x,y);
    if(tool==='wheel')return block({key:tool,x,y,w:1.12,h:.12});
    if(tool==='float'||tool==='weight')return block({key:tool,x,y});
    if(tool==='wall'){
      const dx=x-x0,dy=y-y0,len=Math.hypot(dx,dy);
      return block({key:'wall',x:(x+x0)/2,y:(y+y0)/2,a:Math.atan2(dy,dx),w:Math.max(.25,len/2),h:.13});
    }
    if(tool==='grab'){
      const t=things[hit(x,y,true)];
      if(t){
        const def=new b.b2MouseJointDef();
        def.bodyA=ground;def.bodyB=t.body;def.target.Set(x,y);
        def.maxForce=90*t.body.GetMass();def.stiffness=32*t.body.GetMass();def.damping=5*t.body.GetMass();
        const base=world.CreateJoint(def),joint=b.castObject(base,b.b2MouseJoint);
        forget(def.target);b.destroy(def);grab={base,joint};
      }
    }
    if(tool==='erase'){
      const index=hit(x,y);
      if(index>=0){
        const [t]=things.splice(index,1);
        forget(t.pos);forget(t.pivot);world.DestroyBody(t.body);forget(t.body);
      }else{
        const pos=tank.GetPositionBuffer(),offset=b.getPointer(pos)/4;
        for(let i=0;i<tank.GetParticleCount();i++){
          const j=offset+i*2;
          if(Math.hypot(b.HEAPF32[j]-x,b.HEAPF32[j+1]-y)<.5)tank.DestroyParticle(i,false);
        }
        forget(pos);
      }
    }
  }
  function draw(ghost){
    const u=canvas.width/X;
    ctx.setTransform(u,0,0,u,0,0);ctx.clearRect(0,0,X,Y);
    const pos=tank.GetPositionBuffer(),offset=b.getPointer(pos)/4;
    for(let k=0;k<2;k++){
      ctx.fillStyle=k?'#b99cff':'#389ef2cc';
      ctx.beginPath();
      for(let i=0;i<tank.GetParticleCount();i++){
        if(Number(!!(tank.GetParticleFlags(i)&b.b2_elasticParticle))!==k)continue;
        const j=offset+i*2,x=b.HEAPF32[j],y=b.HEAPF32[j+1];
        ctx.moveTo(x+.12,y);ctx.arc(x,y,.12,0,Math.PI*2);
      }
      ctx.fill();
    }
    forget(pos);
    for(const {key,w,h,body,pos:p} of things){
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(body.GetAngle());
      ctx.fillStyle={wall:'#728da1',float:'#f7ce8d',weight:'#87d9b5',wheel:'#ec9e63'}[key];
      ctx.fillRect(-w,-h,w*2,h*2);ctx.strokeStyle='#e9faff';ctx.lineWidth=.025;ctx.strokeRect(-w,-h,w*2,h*2);
      if(key==='wheel'){
        ctx.fillRect(-h,-w,h*2,w*2);ctx.strokeRect(-h,-w,h*2,w*2);
        ctx.beginPath();ctx.arc(0,0,.16,0,2*Math.PI);ctx.fillStyle='#e9faff';ctx.fill();
      }
      ctx.restore();
    }
    if(ghost){
      ctx.beginPath();ctx.moveTo(ghost[0],ghost[1]);ctx.lineTo(ghost[2],ghost[3]);ctx.strokeStyle='#cedeffb0';ctx.lineWidth=.15;ctx.stroke();
    }
  }
  function example(key){
    reset();
    if(key==='wave'){
      for(const data of [[2.2,8,2.2,3.5],[13.8,8,13.8,3.5],[2.2,8,13.8,8]])action('wall',...data);
      const seed=new b.b2ParticleDef();
      for(let j=0;j<22;j++)for(let i=0;i<72;i++){
        seed.position.Set(2.42+i*.157+(j%2)*.035,7.7-j*.157);tank.CreateParticle(seed);
      }
      forget(seed.position);b.destroy(seed);
      block({key:'float',x:7,y:2.1});block({key:'weight',x:9,y:2.1});
    }else if(key==='bridge-wheel'){
      block({key:'wheel',x:8,y:5.6,w:1.12,h:.12});
      action('wall',9.8,8.4,13,7.9);
    }else if(key==='wheel'){
      block({key:'wheel',x:8,y:6,w:1.12,h:.12});
      action('wall',7.8,3.2,3,2.2);
      action('wall',9.7,8.4,13,7.9);
      for(let y=1;y<4;y+=.49)for(let x=8.45;x<9.15;x+=.28)sprinkle(x,y);
    }else if(key==='slide'){
      action('wall',8,5,2,3);action('wall',8,7.8,14.5,6);
      gel(3,2.3);block({key:'weight',x:5,y:2});block({key:'float',x:12,y:3});
    }
  }
  function snapshot(){
    const bodies=things.map(({key,w,h,body,pos})=>{
      const v=body.GetLinearVelocity();
      const values=[key,pos.x,pos.y,body.GetAngle(),w,h,v.x,v.y,body.GetAngularVelocity()];forget(v);
      return values;
    });
    const particles=[],groups=[],pos=tank.GetPositionBuffer(),offset=b.getPointer(pos)/4;
    const n=tank.GetParticleCount();
    for(let i=0;i<n;i++){
      if(tank.GetParticleFlags(i)&b.b2_elasticParticle)continue;
      particles.push(b.HEAPF32[offset+2*i],b.HEAPF32[offset+2*i+1]);
    }
    for(let g=tank.GetParticleGroupList();b.getPointer(g);){
      const c=g.GetParticleCount(),start=offset+g.GetBufferIndex()*2,next=g.GetNext();
      if(c)groups.push(Array.from(b.HEAPF32.subarray(start,start+c*2)));
      forget(g);g=next;
    }
    forget(pos);return {bodies,particles,groups};
  }
  function validate(data) {
    const {bodies,particles,groups}=data||{};
    const positions=a=>Array.isArray(a)&&a.length%2===0&&a.length<=LIMIT*2&&a.every(n=>finite(n,-2,18));
    if(!Array.isArray(bodies)||bodies.length>BODY_LIMIT || !bodies.every(a=>Array.isArray(a)&&a.length===9&&['wall','weight','float','wheel'].includes(a[0])&&a.slice(1).every((v,i)=>i===3||i===4?finite(v,.05,12):finite(v,-150,150)))||
       !positions(particles)||!Array.isArray(groups)||groups.length>LIMIT||!groups.every(positions)||particles.length+groups.reduce((n,g)=>n+g.length,0)>LIMIT*2)throw Error('invalid workshop');
    return {bodies,particles,groups};
  }
  function restore(data){
    const {bodies,particles,groups}=validate(data);
    reset();
    for(const [key,x,y,a,w,h,vx,vy,av] of bodies)block({key,x,y,a,w,h,vx,vy,av});
    const d=new b.b2ParticleDef();
    for(let i=0;i<particles.length;i+=2){d.position.Set(particles[i],particles[i+1]);tank.CreateParticle(d);}
    forget(d.position);b.destroy(d);
    for(const g of groups)if(g.length)gel(0,0,g);
  }
  reset();
  return {
    reset,action,draw,example,release,snapshot,restore,validate,acceptWater,moveWater,
    wheelSpeed(){let speed=0;for(const t of things)if(t.key==='wheel')speed=Math.max(speed,Math.abs(t.body.GetAngularVelocity()));return speed;},
    waterRoom(){return LIMIT-tank.GetParticleCount();},
    move(x,y){if(grab)grab.joint.SetTarget(vector(x,y));},
    advance(n=1){for(let i=0;i<n;i++)world.Step(1/60,6,2,2);},
    info(){return {particles:tank.GetParticleCount(),bodies:things.length,groups:tank.GetParticleGroupCount()};}
  };
}
