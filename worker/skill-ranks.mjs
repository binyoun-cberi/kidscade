// Pilot thresholds. Re-evaluate with classroom play before granting any rewards.
const tiers=['브론즈','실버','골드','플래티넘','다이아몬드','마스터','레전드'];
const points=[0,200,400,600,750,900,1000];
const rules=new Map([
  ['high_classroom_war_3d',[0,1000,2500,5000,8000,12000,20000]],
  ['math_pi_memory',[0,5,10,20,30,50,100]]
]);

export function skillFor(gameId,best){
  const marks=rules.get(gameId);
  if(!marks)return null;
  if(!Number.isSafeInteger(best)||best<0)return {tier:'배치 전',points:null};
  const i=marks.findLastIndex(mark=>best>=mark);
  const next=marks[i+1];
  const score=next===undefined?1000:points[i]+Math.floor(
    (best-marks[i])*(points[i+1]-points[i])/(next-marks[i]));
  return {tier:tiers[i],points:score,next:next===undefined?null:{tier:tiers[i+1],target:next}};
}

// Machin formula, same precision guard as the game. Compute once per isolate.
let prefix;
export function piDetails(raw){
  const digits=raw?.digits;
  if(typeof digits!=='string'||digits.length<1||digits.length>1000)return null;
  if(!prefix){
    function atan(x){
      let term=10n**1012n/x,sum=term;
      for(let k=3n;term;k+=2n){
        term=-term/(x*x);
        sum+=term/k;
      }
      return sum;
    }
    prefix=String(16n*atan(5n)-4n*atan(239n)).slice(1,1001);
  }
  return prefix.startsWith(digits)?{count:digits.length}:null;
}
