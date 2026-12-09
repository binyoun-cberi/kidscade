const PACKET=9;
const validPoint=(p,w,h)=>p!==null&&typeof p==='object'&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.x<w&&p.y>=0&&p.y<h;

export function validRoute(route,w,h){
  return route && ['intake','outlet'].every(k=>validPoint(route[k],w,h))&&typeof route.open==='boolean';
}

// One water cell is exchanged for one fluid particle in this toy model.
// The receiver commits a whole packet before the source consumes any cells.
export function tickWaterway(grid,workshop,route){
  if(!route.open||!route.intake||!route.outlet||!workshop)return 'closed';
  if(workshop.waterRoom()<PACKET)return 'full';
  return grid.moveWater(route.intake.x,route.intake.y,PACKET,
    ()=>workshop.acceptWater(route.outlet.x/18,route.outlet.y/18,PACKET))
    ? 'flow' : 'empty';
}

export const rainRoute=()=>({intake:{x:171,y:149},outlet:{x:157,y:30},open:false});
export function seedRainBasin(grid){
  const put=(...args)=>grid.seedRect(...args);
  // Gutters lean into a catch basin. A little standing water makes the
  // example playable immediately; the overhead cloud can keep replenishing it.
  for(let x=38;x<114;x++)put('wall',x,84+Math.floor((x-38)*.44),3,3);
  for(let x=196;x<253;x++)put('wall',x,117-Math.floor((x-196)*.38),3,3);
  put('wall',113,117,3,39);put('wall',194,117,3,39);put('wall',113,153,84,3);
  put('water',120,137,70,16);put('cloud',57,25,165,5);
}
