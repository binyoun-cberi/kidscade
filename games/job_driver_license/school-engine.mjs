export const WIDTH=760,HEIGHT=490;
export const HALF_LENGTH=22,HALF_WIDTH=11;
const E=0,N=-Math.PI/2;
const r=(x,y,w,h)=>({x,y,w,h});
const box=(x,y,w,h,angle)=>({...r(x,y,w,h),angle});
const line=(...points)=>points;
const pose=(x,y,a=E)=>({x,y,a});
export const lessons=[
  {id:'stop',title:'출발과 정차',label:'첫 수업',icon:'→',summary:'차를 앞으로 움직이고 초록 칸에 멈춰요.',
   start:pose(136,265),roads:[r(42,207,675,116)],target:box(545,224,116,82,E),path:line([167,265],[345,265],[603,265]),lessonHint:'초록 칸에 들어가면 가속에서 손을 떼고 브레이크를 눌러요.'},
  {id:'turn',title:'모퉁이 돌기',label:'핸들 연습',icon:'↰',summary:'속도를 줄이고 모퉁이를 돌아요.',
   start:pose(120,349),roads:[r(40,285,500,130),r(401,46,139,346)],target:box(420,65,102,116,N),path:line([150,349],[347,349],[403,338],[446,300],[470,244],[470,123]),gate:r(380,264,162,156),lessonHint:'길이 위로 꺾이는 곳에서 가속을 놓고 왼쪽을 눌러 보세요.'},
  {id:'reverse',title:'똑바로 후진',label:'기어 연습',icon:'R',summary:'R을 고르고 뒤쪽 초록 칸에 차를 넣어요.',
   start:pose(533,260),roads:[r(72,184,620,149)],target:box(155,215,108,90,E),path:line([499,260],[322,260],[209,260]),reverse:true,lessonHint:'멈춘 상태에서 R을 고른 뒤 가속을 누르면 뒤로 가요.'},
  {id:'signal',title:'신호등 건너기',label:'도로 연습',icon:'●',summary:'빨간불에는 멈추고, 초록불에 출발해요.',
   start:pose(121,260),roads:[r(40,194,676,132),r(400,61,143,343)],target:box(564,212,112,96,E),path:line([154,260],[363,260],[509,260],[620,260]),signal:true,lessonHint:'흰 정지선 앞에서 기다려요. 초록불이 켜지면 지나가세요.'},
  {id:'park',title:'후진 주차',label:'주차 연습',icon:'P',summary:'뒤로 돌아 주차 칸 안에 차를 세워요.',
   start:pose(488,248),roads:[r(49,167,662,154),r(309,273,266,183)],target:box(366,341,98,98,N),path:line([455,249],[431,271],[414,303],[415,390]),reverse:true,bay:true,lessonHint:'R을 고른 뒤 오른쪽을 누른 채 천천히 후진해요. 차가 위를 보면 핸들을 놓아요.'},
  {id:'free',title:'자유 주행',label:'자유 연습',icon:'∞',summary:'시간 제한 없이 동네를 돌아봐요.',
   start:pose(135,369),roads:[r(47,61,665,124),r(47,310,665,122),r(47,61,135,371),r(580,61,132,371),r(317,61,125,371),r(47,213,294,75)],path:[],lessonHint:'가고 싶은 길로 달려요. 막히면 R로 조금 물러나세요.'}
];
export const places={
  stop:[[82,95,167,65,'연습 센터','#f2cf83'],[470,349,124,61,'동네 도서관','#dfbe90']],
  turn:[[95,110,172,71,'운전 연습장','#f2cf83'],[581,304,104,65,'꽃집','#e2b09d']],
  reverse:[[98,84,150,59,'동네 세차장','#d6cee9'],[462,358,142,62,'정비소','#f6cc84']],
  signal:[[91,82,138,65,'우리 동네 학교','#f2cf83'],[568,350,119,59,'문구점','#e9b39a']],
  park:[[107,72,191,68,'동네 체육관','#e6c18d']],
  free:[[204,201,94,92,'동네 학교','#f2cf83'],[460,205,97,85,'도서관','#e4bca6']]
};
export const maxSpeed=l=>l.bay?63:l.reverse?82:l.id==='turn'?108:132;
export const inRect=(x,y,z)=>x>=z.x&&x<=z.x+z.w&&y>=z.y&&y<=z.y+z.h;
const norm=a=>Math.atan2(Math.sin(a),Math.cos(a));
const approach=(v,to,by)=>v<to?Math.min(v+by,to):Math.max(v-by,to);
export function createRun(lesson){
  return {lesson,car:{...lesson.start,v:0,steer:0,gear:'D'},elapsed:0,reverseDistance:0,
    hold:0,complete:false,redWait:false,entered:false,gate:false,faults:0,notice:'',noticeLeft:0,contact:false};
}
export function changeGear(run,gear){
  if(run.complete||!['D','R'].includes(gear)||run.car.gear===gear)return false;
  if(Math.abs(run.car.v)>6){say(run,'차를 멈춘 뒤 기어를 바꿔요.');return false}
  run.car.v=0;run.car.gear=gear;return true;
}
function say(run,msg){run.notice=msg;run.noticeLeft=1.7}
export function signalState(run){
  const phase=run.elapsed%12;
  if(!run.redWait&&!run.entered)return {go:false,remaining:null};
  return {go:phase>=6,remaining:Math.ceil((phase<6?6:12)-phase)};
}
export function footprint(c){
  const cs=Math.cos(c.a),sn=Math.sin(c.a);
  return [-1,1].flatMap(i=>[-1,1].map(j=>[
    c.x+i*HALF_LENGTH*cs-j*HALF_WIDTH*sn,c.y+i*HALF_LENGTH*sn+j*HALF_WIDTH*cs]));
}
export function aligned(run){
  const {car:c,lesson:l}=run,t=l.target;
  return !!t&&Math.abs(norm(c.a-t.angle))<(l.bay?.46:.72)&&footprint(c).every(([x,y])=>inRect(x,y,t));
}
function touchesBuilding(c, [x,y,w,h]){
  const dx=x+w/2-c.x,dy=y+h/2-c.y,cs=Math.cos(c.a),sn=Math.sin(c.a);
  const cabs=Math.abs(cs),sabs=Math.abs(sn),hx=w/2,hy=h/2;
  return Math.abs(dx)<hx+HALF_LENGTH*cabs+HALF_WIDTH*sabs &&
    Math.abs(dy)<hy+HALF_LENGTH*sabs+HALF_WIDTH*cabs &&
    Math.abs(dx*cs+dy*sn)<HALF_LENGTH+hx*cabs+hy*sabs &&
    Math.abs(-dx*sn+dy*cs)<HALF_WIDTH+hx*sabs+hy*cabs;
}
export function step(run,controls,dt){
  if(run.complete)return;
  const l=run.lesson,c=run.car,old={x:c.x,y:c.y,a:c.a};
  run.elapsed+=dt;run.noticeLeft=Math.max(0,run.noticeLeft-dt);
  const steer=(controls.right?1:0)-(controls.left?1:0);
  c.steer=approach(c.steer,steer*.53,dt*(steer?3.65:5.4));
  const road=l.roads.some(z=>inRect(c.x,c.y,z)),dir=c.gear==='R'?-1:1;
  const pace=road?(dir<0?Math.min(80,maxSpeed(l)):maxSpeed(l)):40;
  const throttle=!!controls.go&&!controls.brake;
  if(controls.brake)c.v=approach(c.v,0,dt*365);
  else if(throttle)c.v=approach(c.v,pace*dir,dt*130);
  else c.v=approach(c.v,0,dt*(steer?72:110));
  if(Math.abs(c.v)>.06){
    c.a=norm(c.a+c.v*Math.tan(c.steer)*dt/39);
    c.x+=c.v*Math.cos(c.a)*dt;c.y+=c.v*Math.sin(c.a)*dt;
  }
  const corners=footprint(c);
  const wall=corners.some(([x,y])=>x<24||x>WIDTH-24||y<30||y>HEIGHT-28);
  const building=places[l.id].some(b=>touchesBuilding(c,b));
  if(wall||building){
    Object.assign(c,old,{v:0});
    if(!run.contact){run.faults++;say(run,building?'건물 앞이에요. 반대 방향으로 조금 움직여요.':'가장자리에 닿았어요. 반대 방향으로 조금 움직여요.')}
  }
  run.contact=wall||building;
  if(c.v<0)run.reverseDistance+=-c.v*dt;
  if(l.gate&&inRect(c.x,c.y,l.gate))run.gate=true;
  if(l.signal&&!run.entered){
    const nose=Math.max(...footprint(c).map(([x])=>x));
    // The first red starts changing only after the player actually stops nearby.
    if(!run.redWait&&nose>=350&&nose<=411&&Math.abs(c.y-260)<48&&Math.abs(c.v)<3){
      run.redWait=true;run.elapsed=3.5;
    }
    if(nose>412&&Math.abs(c.y-260)<76){
      if(signalState(run).go)run.entered=true;
      else{
        Object.assign(c,old,{v:0});
        if(!run.redWaitingContact){run.faults++;say(run,'빨간불이에요. 흰 선 앞에서 잠시 기다려요.')}
        run.redWaitingContact=true;
        if(!run.redWait){run.redWait=true;run.elapsed=3.5}
      }
    }else if(nose<410)run.redWaitingContact=false;
  }
  const routeOK=(!l.signal||run.entered)&&(!l.gate||run.gate)&&(!l.reverse||run.reverseDistance>24);
  if(routeOK&&aligned(run)&&Math.abs(c.v)<2.5){run.hold+=dt;if(run.hold>=.5)run.complete=true}
  else run.hold=0;
}
export function scoreFor(run){return Math.max(0,100-run.faults*10)}
export function hint(run){
  if(run.complete)return '차를 칸 안에 잘 세웠어요.';
  if(run.noticeLeft>0)return run.notice;
  if(run.hold>0)return '좋아요! 그대로 잠깐 멈춰 있어요.';
  if(aligned(run))return '칸 안에 들어왔어요. 브레이크를 눌러요.';
  if(run.lesson.signal&&run.redWait&&!run.entered)return signalState(run).go?'초록불이에요. 이제 출발해요.':'좋아요. 초록불이 켜질 때까지 기다려요.';
  if(run.lesson.bay&&Math.abs(norm(run.car.a+Math.PI/2))<.37&&run.car.gear==='R')return '차가 위를 보고 있어요. 핸들을 놓고 똑바로 후진해요.';
  return run.lesson.lessonHint;
}
