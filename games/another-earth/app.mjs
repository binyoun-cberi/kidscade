import map from "./map.mjs";
import {createWorld,advance,ally,palette,MAX_YEAR} from "./engine.mjs";

const $=id=>document.getElementById(id);
const project=([x,y])=>[(x+12)*20,(50-y)*20];
const sites=map.nodes.map(({x,y})=>project([x,y]));
const land=new Path2D();
function pathLine(path,coordinates,close=false) {
  coordinates.forEach((point,i)=>path[i?"lineTo":"moveTo"](...project(point)));
  if(close)path.closePath();
}
map.land.forEach(points=>pathLine(land,points,true));
const rivers=new Path2D();
map.river.forEach(points=>pathLine(rivers,points));

function cell(site) {
  let polygon=[[0,0],[1000,0],[1000,520],[0,520]];
  for (const other of sites) {
    if(site===other)continue;
    const [dx,dy]=[other[0]-site[0],other[1]-site[1]];
    const mid=(other[0]**2+other[1]**2-site[0]**2-site[1]**2)/2;
    const signed=([x,y])=>x*dx+y*dy-mid;
    polygon=polygon.flatMap((a,i)=>{
      const b=polygon[(i+1)%polygon.length],u=signed(a),v=signed(b);
      if((u<=0)===(v<=0))return u<=0?[a]:[];
      const t=u/(u-v), cross=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
      return u<=0?[a,cross]:[cross];
    });
  }
  const path=new Path2D();
  polygon.forEach((point,i)=>path[i?"lineTo":"moveTo"](...point));
  path.closePath();
  return path;
}
const cells=sites.map(cell);

let world,reference,history,referenceHistory,chosenYear,forkYear,playing=false,elapsed=0,lastTime=0;
const color=id=>id<palette.length?palette[id]:"hsl("+Math.round(id*137.508%360)+" 43% 63%)";

function draw(canvas,state,highlight) {
  const ctx=canvas.getContext("2d");
  ctx.fillStyle="#194953";
  ctx.fillRect(0,0,1000,520);
  ctx.strokeStyle="#3b6770";
  ctx.lineWidth=0.5;
  for(let i=40;i<1000;i+=80){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,520);ctx.stroke();}
  for(let i=20;i<520;i+=80){ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(1000,i);ctx.stroke();}
  ctx.save();
  ctx.clip(land);
  ctx.fillStyle="#d9bb86";
  ctx.fill(land);
  state.owner.forEach((id,i)=>{
    ctx.fillStyle=color(id);
    ctx.strokeStyle=color(id);
    ctx.lineWidth=1.2;
    ctx.fill(cells[i]);
    ctx.stroke(cells[i]);
  });
  state.owner.forEach((_,i)=>{
    const [x,y]=sites[i];
    const terrain=map.nodes[i].terrain;
    if(terrain==="산지"){
      ctx.strokeStyle="#534638";
      ctx.lineWidth=1.1;
      ctx.beginPath();ctx.moveTo(x-5,y+3);ctx.lineTo(x,y-4);ctx.lineTo(x+5,y+3);ctx.stroke();
    }
  });
  ctx.strokeStyle="#2f6978";
  ctx.lineWidth=1.5;
  ctx.stroke(rivers);
  ctx.restore();
  ctx.strokeStyle="#eee2b4";
  ctx.lineWidth=1.3;
  ctx.stroke(land);
  const counts=territories(state);
  const labels=[];
  ctx.font="bold 14px system-ui";
  ctx.textAlign="center";
  counts.forEach(([id])=>{
    const point=state.owner[state.capitals[id]]===id?state.capitals[id]:state.owner.indexOf(id);
    const [x,y]=sites[point];
    ctx.fillStyle="#222b27";
    ctx.beginPath();ctx.arc(x,y,3.1,0,Math.PI*2);ctx.fill();
    const w=ctx.measureText(state.names[id]).width+10;
    const label=[Math.max(w/2,Math.min(1000-w/2,x)),y-8,w];
    if(labels.some(([a,b,c])=>Math.abs(a-label[0])<(w+c)/2&&Math.abs(b-label[1])<18))return;
    labels.push(label);
    ctx.lineWidth=3.4;ctx.strokeStyle="#262e28";
    ctx.strokeText(state.names[id],label[0],label[1]);
    ctx.fillStyle="#fff0d1";
    ctx.fillText(state.names[id],label[0],label[1]);
  });
  if(highlight&&highlight.from!==undefined){
    const a=sites[highlight.from],b=sites[highlight.to];
    ctx.strokeStyle="#fff1ab";ctx.lineWidth=3;
    ctx.setLineDash([5,4]);
    ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();ctx.arc(...b,9,0,Math.PI*2);ctx.stroke();
  }
}

function territories(state) {
  const counts=state.names.map(()=>0);
  state.owner.forEach(id=>counts[id]++);
  return counts.map((n,id)=>[id,n]).filter(([,n])=>n).sort((a,b)=>b[1]-a[1]);
}

function remember(state,archive) {
  archive[state.year]=structuredClone(state);
}

function render() {
  const state=history[chosenYear];
  const baseline=referenceHistory?.[chosenYear];
  const latest=state.events[0];
  draw($("map"),state,latest&&state.year-latest.year<=6?latest:null);
  $("reference-panel").hidden=!baseline;
  $("current-title").textContent=baseline?"개입한 역사":"관찰 지도";
  if(baseline)draw($("reference"),baseline);
  $("year").value=chosenYear+"년 / "+MAX_YEAR+"년";
  $("timeline").max=world.year;
  $("timeline").value=chosenYear;
  $("play").textContent=playing?"Ⅱ 정지":"▶ 재생";
  $("play").disabled=world.year===MAX_YEAR&&chosenYear===world.year;
  $("step").disabled=world.year===MAX_YEAR&&chosenYear===world.year;

  const rankings=territories(state);
  $("ranking").replaceChildren(...rankings.slice(0,6).map(([id,n])=>{
    const item=document.createElement("li");
    item.textContent=state.names[id]+" · "+n+"개 지역";
    return item;
  }));
  for(const id of ["first","second"]){
    const list=$(id), previous=list.value;
    const ids=rankings.map(([nation])=>String(nation));
    if(Array.from(list.options,o=>o.value).join()===ids.join())continue;
    list.replaceChildren(...ids.map(n=>new Option(state.names[n],n)));
    list.value=ids.includes(previous)?previous:ids[id==="first"?0:1]??"";
  }
  $("fork").disabled=rankings.length<2||chosenYear>=MAX_YEAR;
  $("status").textContent=baseline?forkYear+"년 협정에서 갈라진 두 역사입니다.":chosenYear<world.year?"과거를 보는 중입니다.":"";
  const log=state.events.slice(0,20).map(event=>{
    const item=document.createElement("li"),button=document.createElement("button");
    button.textContent=event.year+"년 · "+event.text;
    button.onclick=()=>seek(event.year);
    item.append(button);
    return item;
  });
  if(!log.length){
    const item=document.createElement("li");
    item.textContent="시간을 진행하면 주요 사건이 여기에 기록됩니다.";
    log.push(item);
  }
  $("events").replaceChildren(...log);
}

function seek(year) {
  playing=false;
  chosenYear=year;
  render();
}

function forward(amount) {
  const end=Math.min(MAX_YEAR,chosenYear+amount);
  while(world.year<end){
    advance(map,world,world.year+1);
    remember(world,history);
    if(reference){
      advance(map,reference,world.year);
      remember(reference,referenceHistory);
    }
  }
  chosenYear=end;
  if(end===MAX_YEAR)playing=false;
  render();
}

function reset(){
  const seed=Math.max(1,Math.min(4294967295,Math.trunc(Number($("seed").value)||1482)));
  $("seed").value=seed;
  world=createWorld(map,seed);
  reference=null;
  referenceHistory=null;
  history=[];
  remember(world,history);
  seek(0);
}

$("reset").onclick=reset;
$("timeline").oninput=()=>seek(Number($("timeline").value));
$("step").onclick=()=>forward(10);
$("play").onclick=()=>{playing=!playing;elapsed=0;render();};
$("fork").onclick=()=>{
  const a=Number($("first").value),b=Number($("second").value);
  if(a===b){$("status").textContent="서로 다른 두 나라를 골라 주세요.";return;}
  playing=false;
  forkYear=chosenYear;
  world=structuredClone(history[chosenYear]);
  reference=structuredClone(world);
  referenceHistory=[];
  remember(reference,referenceHistory);
  history.length=chosenYear+1;
  const locations=[a,b].map(id=>world.owner.indexOf(id));
  ally(world,a,b,...locations);
  remember(world,history);
  render();
};

function frame(time){
  if(playing){
    elapsed+=Math.min(100,time-lastTime);
    const interval=1000/Number($("speed").value);
    const years=Math.floor(elapsed/interval);
    if(years){elapsed-=years*interval;forward(years);}
  }
  lastTime=time;
  requestAnimationFrame(frame);
}
reset();
requestAnimationFrame(frame);
