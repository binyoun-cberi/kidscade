/* Phase 1: read-only wardrobe reward candidates. No account, storage or render writes. */
((factory)=>{
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(typeof window!=='undefined')window.KidscadeAvatarRewards=api;
})(()=>{
  'use strict';
  // Stable V4 slot and zero-based option ID; never use display names as keys.
  const SLOT_COUNTS=Object.freeze([24,24,16,24,16,24,16,16,16,8]);
  const rows=[
    [5,23,'워커','cube3d',['landmark_restorer'],'생존 탐험에서 랜드마크 설계실을 복원하세요.'],
    [1,3,'초록 눈','high_micro_evolution',['multicellular'],'초기 다세포 생물 단계에 진입하세요.'],
    [7,14,'번개','infinite_gugudan',['first_win','combo_10'],'CPU 대결에서 승리하고 한 경기 또는 연산 도전에서 10콤보를 달성하세요. 두 업적은 별도 도전에서 달성해도 됩니다.'],
    [4,6,'밤색 바지','high_human_history_cards',['iron_age'],'철기 생활 단계에 진입하세요.'],
    [3,18,'멜빵 셔츠','high_factory_tycoon',['zero_waste_30'],'폐기 없이 제품 30개를 연속 출고하세요.'],
    [3,17,'야구 점퍼','high_seed_baseball',['first_win'],'3이닝 야구 경기에서 승리하세요.'],
    [7,11,'물방울','high_weathercaster_simulator',['forecast_perfect'],'핵심 날씨·변화·생활 정보를 모두 맞히세요.'],
    [0,5,'바다 물결','job_scuba_diver',['hadal_mission'],'최심부 탐사 의뢰를 완료하고 무사히 귀환하세요.'],
    [3,4,'귤 후드','job_maratang_simulator',['campaign_15'],'15일 타이쿤 캠페인을 완주하세요.'],
    [8,15,'별빛 궤도','science_cosmic_growth',['black_hole'],'항성질량 블랙홀 단계에 도달하세요.'],
    [6,4,'데이지','high_little_world',['food_chain'],'식생·초식동물·포식동물이 공존하는 생태계를 만드세요.'],
    [7,9,'선글라스','job_driver_license',['first_mission'],'연습이 아닌 장내기능시험에 합격하세요.']
  ];
  const valid=(slot,option)=>Number.isInteger(slot)&&Number.isInteger(option)&&slot>=0&&slot<SLOT_COUNTS.length&&option>=0&&option<SLOT_COUNTS[slot];
  const isBasic=(slot,option)=>valid(slot,option)&&option<(slot<6?2:1);
  const rewards=Object.freeze(rows.map(([slot,option,label,gameId,suffixes,condition])=>Object.freeze({
    slot,option,label,gameId,condition,achievementIds:Object.freeze(suffixes.map(suffix=>gameId+'.'+suffix))
  })));
  const byItem=new Map(rewards.map(reward=>[reward.slot+':'+reward.option,reward]));
  const byGame=new Map(rewards.map(reward=>[reward.gameId,reward]));
  const getReward=(slot,option)=>valid(slot,option)?byItem.get(slot+':'+option)||null:null;
  const getGameReward=gameId=>byGame.get(gameId)||null;
  function inspect(slot,option,{achievementState,definitionFor}={}){
    if(!valid(slot,option))return Object.freeze({status:'invalid'});
    if(isBasic(slot,option))return Object.freeze({status:'basic'});
    const reward=getReward(slot,option);
    if(!reward)return Object.freeze({status:'unassigned'});
    const unlocked=achievementState?.unlocked;
    const checks=reward.achievementIds.map(id=>{
      const definition=typeof definitionFor==='function'?definitionFor(id):null;
      const supported=definition?.id===id&&definition.gameId===reward.gameId&&definition.enabled===true;
      const record=unlocked&&Object.hasOwn(unlocked,id)?unlocked[id]:null;
      const at=record?.unlockedAt;
      return Object.freeze({id,supported,complete:supported&&typeof at==='number'&&Number.isFinite(at)&&at>0});
    });
    const status=checks.some(check=>!check.supported)?'unavailable':checks.every(check=>check.complete)?'candidate':'incomplete';
    // A candidate is only a display/validation signal, not authorization or ownership.
    return Object.freeze({status,reward,checks:Object.freeze(checks)});
  }
  return Object.freeze({SLOT_COUNTS,rewards,isBasic,getReward,getGameReward,inspect});
});
