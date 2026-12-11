// Save-compatible joint geometry and bounded import validation.
export const LINK_LIMIT=100;
function localPoint(x,y,body){
  const dx=x-body[1],dy=y-body[2],a=body[3],cos=Math.cos(a),sin=Math.sin(a);
  return [dx*cos+dy*sin,-dx*sin+dy*cos];
}
export function worldPoint(x,y,body){
  const a=body[3],cos=Math.cos(a),sin=Math.sin(a);
  return [body[1]+x*cos-y*sin,body[2]+x*sin+y*cos];
}
export function makeLink(type,a,b,bodies){
  if(!['hinge','spring','rod'].includes(type)||a===b||!bodies[a]||!bodies[b]||(bodies[a][0]==='wall'&&bodies[b][0]==='wall'))return null;
  const A=bodies[a],B=bodies[b],length=Math.hypot(A[1]-B[1],A[2]-B[2]);
  if(length<.15||length>20)return null;
  const x=(A[1]+B[1])/2,y=(A[2]+B[2])/2;
  const [ax,ay]=type==='hinge'?localPoint(x,y,A):[0,0];
  const [bx,by]=type==='hinge'?localPoint(x,y,B):[0,0];
  return {type,a,b,ax,ay,bx,by,length,angle:B[3]-A[3]};
}
export function validateLinks(links,bodies){
  if(links===undefined)return [];
  if(!Array.isArray(links)||links.length>LINK_LIMIT)throw Error('invalid links');
  const pairs=new Set();
  for(const l of links){
    if(!l||!['hinge','spring','rod'].includes(l.type)||!Number.isInteger(l.a)||!Number.isInteger(l.b)||l.a===l.b||!bodies[l.a]||!bodies[l.b]||(bodies[l.a][0]==='wall'&&bodies[l.b][0]==='wall')||
       ![l.ax,l.ay,l.bx,l.by].every(v=>Number.isFinite(v)&&Math.abs(v)<=20)||!Number.isFinite(l.length)||l.length<.15||l.length>20||!Number.isFinite(l.angle)||Math.abs(l.angle)>300)throw Error('invalid links');
    const key=[l.a,l.b].sort((a,b)=>a-b).join(':');
    if(pairs.has(key))throw Error('duplicate link');
    pairs.add(key);
  }
  return links;
}
