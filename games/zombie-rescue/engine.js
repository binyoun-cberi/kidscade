const ZombieRescue = (function engine(){
 const costs={shelter:180,guard:120,beacon:90};
 function graph(elements,lat,lon,span=.012){
  const nodes=[],edges=[],buildings=[],ids=new Map(),pairs=new Set(),ratio=Math.cos(lat*Math.PI/180);
  const project=p=>({x:500+(p.lon-lon)*1000*ratio/span,y:500-(p.lat-lat)*1000/span});
  function node(id,p){if(!ids.has(id)){ids.set(id,nodes.length);nodes.push({...project(p),links:[]})}return ids.get(id)}
  for(const w of elements){if(w.type!=="way"||!Array.isArray(w.geometry))continue;
   if(w.tags?.building){if(w.geometry.length>=3)buildings.push(w.geometry.map(project));continue}
   if(!w.tags?.highway||!w.nodes)continue;
   for(let i=1;i<w.geometry.length;i++){const a=node(w.nodes[i-1],w.geometry[i-1]),b=node(w.nodes[i],w.geometry[i]);if(a===b)continue;const k=[Math.min(a,b),Math.max(a,b)].join(":");if(pairs.has(k))continue;pairs.add(k);nodes[a].links.push(b);nodes[b].links.push(a);edges.push([a,b]);}
  }
  // Use the largest connected road component, with at least one on-screen road node.
  const seen=new Set();let largest=[];for(let i=0;i<nodes.length;i++){if(seen.has(i))continue;let q=[i];seen.add(i);for(let j=0;j<q.length;j++)for(const n of nodes[q[j]].links)if(!seen.has(n)){seen.add(n);q.push(n)}if(q.length>largest.length)largest=q}
  if(largest.length<8)throw Error("연결된 도로가 부족합니다.");
  const set=new Set(largest),usable=largest.filter(i=>nodes[i].x>=35&&nodes[i].x<=965&&nodes[i].y>=35&&nodes[i].y<=965);
  if(usable.length<5)throw Error("지도 내부의 도로가 부족합니다.");
  return {nodes,edges:edges.filter(([a,b])=>set.has(a)&&set.has(b)),buildings,usable};
 }
 function practice(){let elements=[],id=0;for(let y=0;y<11;y++)for(let x=0;x<11;x++){let n=y*11+x;const p=(x,y)=>({lat:(5-y)*.001,lon:(x-5)*.001});if(x<10)elements.push({type:"way",nodes:[n,n+1],geometry:[p(x,y),p(x+1,y)],tags:{highway:"residential"}});if(y<10)elements.push({type:"way",nodes:[n,n+11],geometry:[p(x,y),p(x,y+1)],tags:{highway:"residential"}});if(x<10&&y<10)for(let j=0;j<3;j++)for(let k=0;k<2;k++){let a=x+.13+j*.25,b=y+.17+k*.34;elements.push({type:"way",id:++id,geometry:[p(a,b),p(a+.18,b),p(a+.18,b+.22),p(a,b+.22),p(a,b)],tags:{building:"yes"}})}}return graph(elements,0,0)}
 function make(map,difficulty=1,random=Math.random){const pick=a=>a[Math.floor(random()*a.length)],agents=[];const total=480,initial=16+12*difficulty,origin=pick(map.usable);for(let i=0;i<total;i++){const n=i<initial?origin:pick(map.usable);agents.push({n,next:n,t:0,kind:i<initial?"z":"c",offset:random()*6-3})}
  return {map,agents,units:[],budget:800,difficulty,time:0,phase:"plan",total,initial,random,origin,charges:2,rescued:0,cured:0};
 }
 function near(map,x,y){let best=-1,d=Infinity;for(const i of map.usable){const n=map.nodes[i],v=(x-n.x)**2+(y-n.y)**2;if(v<d){d=v;best=i}}return d<=55**2?best:-1}
 function place(s,type,n){if(!["plan","run"].includes(s.phase)||!costs[type]||!s.map.usable.includes(n)||s.budget<costs[type]||s.units.some(u=>u.n===n))return false;s.budget-=costs[type];s.units.push({type,n,capacity:type==="shelter"?85:0,used:0});return true}
 function remove(s,n){if(s.phase!=="plan")return false;const i=s.units.findIndex(u=>u.n===n);if(i<0)return false;s.budget+=costs[s.units[i].type];s.units.splice(i,1);return true}
 function pos(s,a){const p=s.map.nodes[a.n],q=s.map.nodes[a.next];return {x:p.x+(q.x-p.x)*a.t,y:p.y+(q.y-p.y)*a.t}}
 function count(s){let c=0,z=0,safe=0;for(const a of s.agents){if(a.kind==="c")c++;else if(a.kind==="z")z++;else safe++}return {c,z,safe}}
 function field(s){const dist=new Map(),queue=[];for(const u of s.units)if(u.type==="shelter"&&u.used<u.capacity){dist.set(u.n,0);queue.push(u.n)}for(let k=0;k<queue.length;k++){let n=queue[k];for(const v of s.map.nodes[n].links)if(!dist.has(v)){dist.set(v,dist.get(n)+1);queue.push(v)}}return dist}
 function pulse(s,n){
  if(s.phase!=="run"||s.charges<=0||!s.map.usable.includes(n))return false;
  s.charges--;
  const p=s.map.nodes[n],targets=[];
  for(const agent of s.agents){
   if(agent.kind!=="z")continue;
   const q=pos(s,agent),distance=Math.hypot(q.x-p.x,q.y-p.y);
   if(distance<85)targets.push({agent,distance});
  }
  targets.sort((a,b)=>a.distance-b.distance);
  for(const {agent} of targets.slice(0,7)){
   agent.kind="c";
   s.cured++;
  }
  return true;
 }
 function advance(s,a,distance,distances){
  while(distance>0){
   if(a.next===a.n){
    const links=s.map.nodes[a.n].links;
    if(!links.length)return;
    let options=links;
    if(a.kind==="c"&&distances.has(a.n)){
     const lower=links.filter(v=>(distances.get(v)??Infinity)<distances.get(a.n));
     if(lower.length)options=lower;
    }
    a.next=options[Math.floor(s.random()*options.length)];
   }
   const from=s.map.nodes[a.n],to=s.map.nodes[a.next];
   const length=Math.max(1,Math.hypot(to.x-from.x,to.y-from.y));
   const remaining=(1-a.t)*length;
   if(distance<remaining){
    a.t+=distance/length;
    return;
   }
   distance-=remaining;
   a.n=a.next;
   a.t=0;
  }
 }
 function tick(s,dt){if(s.phase!=="run")return;s.time+=dt;const distances=field(s),bins=new Map(),active=s.agents.filter(a=>a.kind!=="safe");
  const key=(x,y)=>Math.floor(x/18)+","+Math.floor(y/18);
  for(const a of active)if(a.kind==="z"){let p=pos(s,a),k=key(p.x,p.y);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(p)}
  for(const a of active){const p=pos(s,a);let protectedBy=false;
   for(const u of s.units){const q=s.map.nodes[u.n],d=Math.hypot(q.x-p.x,q.y-p.y);
    if(u.type==="shelter"&&a.kind==="c"&&u.used<u.capacity&&d<15){a.kind="safe";u.used++;s.rescued++;break}
    if(u.type==="guard"&&d<65){protectedBy=true;if(a.kind==="z"&&s.random()<dt*1.15){a.kind="c";s.cured++}}
    if(u.type==="beacon"&&d<90)protectedBy=true;
   }
   if(a.kind==="safe")continue;
   if(a.kind==="c"&&!protectedBy){let bx=Math.floor(p.x/18),by=Math.floor(p.y/18),contact=false;for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(const z of bins.get((bx+dx)+","+(by+dy))||[])if(Math.hypot(z.x-p.x,z.y-p.y)<10)contact=true;if(contact&&s.random()<dt*(.8+.35*s.difficulty))a.kind="z"}
   advance(s,a,dt*(a.kind==="z"?24+3*s.difficulty:40),distances);
  }
  const c=count(s);if(c.z===0||c.c===0||s.time>=100)s.phase="end";
 }
 return {costs,graph,practice,make,near,place,remove,pos,count,pulse,tick};
})();
if (typeof module !== 'undefined') module.exports=ZombieRescue;
