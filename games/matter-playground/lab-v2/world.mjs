export const limit=1200;
export function createLab(b,positions=[[4,5.6],[11.7,6.3]]){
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
  const pins=new Map();
  function machine(x,y,w,wheel){
    bd.type=b.b2_dynamicBody;
    bd.position.Set(x,y);
    bd.angularDamping=wheel?.55:1.8;
    const body=world.CreateBody(bd);
    box(body,w,.11,1);
    if(wheel)box(body,.11,w,1);
    anchor(body,x,y,wheel);
    return body;
  }
  function anchor(body,x,y,wheel){
    const pin=new b.b2RevoluteJointDef();
    const v=new b.b2Vec2(x,y);
    pin.Initialize(ground,body,v);
    if(!wheel){
      pin.enableLimit=true;
      pin.lowerAngle=-.4;
      pin.upperAngle=.4;
    }
    pins.set(body,world.CreateJoint(pin));
    b.destroy(pin);
    b.destroy(v);
  }
  const wheel=machine(...positions[0],1.9,true);
  const plank=machine(...positions[1],2.7,false);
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
  function placementError(body,x,y){
    const rotor=body===wheel;
    if(!rotor&&body!==plank)return '장치를 선택해 주세요.';
    const rx=rotor?2:2.8,ry=rotor?2:1.25;
    if(!Number.isFinite(x)||!Number.isFinite(y)||x<rx+.3||x>15.7-rx||
        y<ry+1.2||y>9.7-ry)return '벽과 물을 붓는 곳에서 조금 더 떨어뜨려 주세요.';
    const other=(rotor?plank:wheel).GetPosition();
    if(Math.abs(x-other.x)<4.8&&Math.abs(y-other.y)<3.25)
      return '두 장치가 부딪힐 수 있어요. 조금 더 멀리 놓아 주세요.';
    let blocked=false;
    particles((px,py)=>{
      if(Math.abs(px-x)<rx+.1&&Math.abs(py-y)<ry+.1)blocked=true;
    });
    return blocked?'물이나 모래가 있어요. 빈 곳을 골라 주세요.':'';
  }
  function moveMachine(body,x,y){
    if(placementError(body,x,y))return false;
    world.DestroyJoint(pins.get(body));
    const point=new b.b2Vec2(x,y);
    body.SetTransform(point,0);
    point.Set(0,0);
    body.SetLinearVelocity(point);
    body.SetAngularVelocity(0);
    body.SetAwake(true);
    b.destroy(point);
    anchor(body,x,y,body===wheel);
    return true;
  }
  return {wheel,plank,placementError,moveMachine,pour,particles,count:()=>tank.GetParticleCount(),
    step:()=>world.Step(1/60,6,2,2),
    dispose(){b.destroy(drop);b.destroy(world);}
  };
}
