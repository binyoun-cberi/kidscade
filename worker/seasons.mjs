import {overallSkills} from './skill-ranks.mjs';

const themes=['새싹의 시작','여름 대모험','가을 챔피언','겨울 왕국'];
export function seasonAt(time){
  const local=new Date(time+9*3600000);
  const month=local.getUTCMonth();
  const year=local.getUTCFullYear()-(month<2?1:0);
  const index=Math.floor(((month+10)%12)/3);
  return {id:year+'-'+(index+1),title:themes[index],start:Date.UTC(year,2+index*3,1)-9*3600000,end:Date.UTC(year,5+index*3,1)-9*3600000};
}

// Keep completed seasons on their original payout schedule.
export const entryRewards = season => season.id >= '2026-4';
// Points are cumulative per game, never per attempt. Silver includes bronze.
export function seasonProfile(season,rows){
  const profile=overallSkills(rows.filter(r=>r.season===season.id));
  let earned=0;
  for(const r of profile.records){
    r.sp=entryRewards(season)&&r.best>0&&r.points!==null?20:0;
    if(r.points>=200){
      r.sp=20+30+50;
      for(const [threshold,bonus] of [[400,80],[600,120],[750,180],[900,250],[1000,350]]){
        if(r.points>=threshold)r.sp+=bonus;
      }
    }
    earned+=r.sp;
  }
  return {...season,...profile,earned};
}
