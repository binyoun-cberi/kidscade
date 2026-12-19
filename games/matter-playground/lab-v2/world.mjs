export const limit=1200;
export function createLab(b){
  const v=new b.b2Vec2(0,10);
  const world=new b.b2World(v);
  const bd=new b.b2BodyDef();
  const ground=world.CreateBody(bd);
  const shape=new b.b2PolygonShape();
  function box(body,w,h,density){
    shape.SetAsBox(w,h);
    body.CreateFixture(shape,density).SetFriction(.65);
  }
  for(const [x,y,w,h] of [[0,5,.25,5],[16,5,.25,5],[8,10,8,.25],[8,0,8,.25]]){
    bd.position.Set(x,y);
    box(world.CreateBody(bd),w,h,0);
  }
  function machine(x,y,w,wheel){
    bd.type=b.b2_dynamicBody;
    bd.position.Set(x,y);
    bd.angularDamping=wheel?.55:1.8;
    const body=world.CreateBody(bd);
    box(body,w,.11,1);
    if(wheel)box(body,.11,w,1);
    const pin=new b.b2RevoluteJointDef();
    v.Set(x,y);
    pin.Initialize(ground,body,v);
    if(!wheel){
      pin.enableLimit=true;
      pin.lowerAngle=-.4;
      pin.upperAngle=.4;
    }
    world.CreateJoint(pin);
    b.destroy(pin);
    return body;
  }
  const wheel=machine(4,5.6,1.9,true);
  const plank=machine(11.7,6.3,2.7,false);
  const spec=new b.b2ParticleSystemDef();
  spec.radius=.085;
  spec.dampingStrength=.35;
  spec.maxCount=limit;
  spec.destroyByAge=false;
  const tank=world.CreateParticleSystem(spec);
  for(const obj of [v,bd,shape,spec])b.destroy(obj);
  const drop=new b.b2ParticleDef();
  function pour(x,sand){
    if(!Number.isFinite(x)||tank.GetParticleCount()+3>limit)return false;
    x=Math.max(.65,Math.min(15.35,x));
    drop.flags=sand?b.b2_powderParticle:0;
    for(let i=-1;i<=1;i++){
      drop.position.Set(x+i*.17,.65);
      tank.CreateParticle(drop);
    }
    return true;
  }
  function particles(visit){
    const n=tank.GetParticleCount();
    if(!n)return;
    const p=b.getPointer(tank.GetPositionBuffer())/4;
    for(let i=0;i<n;i++)visit(b.HEAPF32[p+i*2],b.HEAPF32[p+i*2+1],!!(tank.GetParticleFlags(i)&b.b2_powderParticle));
  }
  return {wheel,plank,pour,particles,count:()=>tank.GetParticleCount(),
    step:()=>world.Step(1/60,6,2,2),
    dispose(){b.destroy(drop);b.destroy(world);}
  };
}
