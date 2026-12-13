/* Phase 1–7: read-only wardrobe reward candidates. No account, storage or render writes. */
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
    [7,9,'선글라스','job_driver_license',['first_mission'],'연습이 아닌 장내기능시험에 합격하세요.'],
    [7,1,"동글 안경","hanja_sichuan",["mastery"],"한자 사천성에서 10콤보를 달성하세요."],
    [8,7,"달빛 날개","low_perfect_pitch",["mastery"],"음정 도전에서 10콤보를 달성하세요."],
    [9,7,"로봇 손","low_wordris",["mastery"],"알파벳 낙하에서 5콤보를 달성하세요."],
    [6,5,"곰돌이 귀","low_blind_elephant",["mastery"],"한 판에서 동물 12마리의 이름을 맞히세요."],
    [1,10,"은빛 눈","science_periodic_memory",["mastery"],"원소비에서 원소 기호 10개를 연속으로 맞히세요."],
    [7,7,"네모 안경","math_pi_memory",["mastery"],"원주율을 50자리 이상 정확하게 기억해 입력하세요."],
    [5,20,"하이탑","low_pong_battle",["mastery"],"한 경기에서 최고 랠리 20회를 달성하세요."],
    [2,9,"휘파람","low_speak_jjoayo",["mastery"],"영단어 10콤보를 달성하세요."],
    [8,5,"별 망토","low_word_blaster",["mastery"],"한 판에서 영단어 10개를 완성하세요."],
    [1,16,"매서운 눈","low_pattern_lock",["clears_10"],"패턴 잠금을 10회 해결하세요."],
    [6,15,"무지개","world_flag_master",["mastery"],"한 대륙에서 국기 마스터 기준을 달성하세요(최대 10개국 숙달)."],
    [5,3,"검정 구두","low_one_stroke",["secret"],"한붓그리기 퍼즐 10개를 완료하세요."],
    [0,17,"포니테일","number_maze",["clears_10"],"수의 미궁 퍼즐을 10회 해결하세요."],
    [4,4,"초록 바지","high_rule_lab",["clears_10"],"규칙 퍼즐을 10회 해결하세요."],
    [3,16,"세일러복","korea_marble",["mastery"],"한 경기에서 6개 대륙을 방문하고 경기를 마치세요."],
    [7,3,"별 스티커","picture_slide",["clears_10"],"그림 퍼즐을 10회 완성하세요."],
    [3,10,"하늘 후드","daily_english",["clears_10"],"영어 레슨 또는 복습 활동을 10회 완료하세요."],
    [9,4,"줄무늬","low_parabola_battle",["mastery"],"연습 모드의 6개 과녁을 모두 맞혀 캠페인을 완주하세요."],
    [8,10,"용 날개","language_word_siege",["mastery"],"워드 시즈의 방어전에서 승리하세요."],
    [0,22,"스포츠 컷","high_seed_volleyball",["mastery"],"7점제 이상 CPU 경기에서 승리하세요."],
    [3,22,"축구 셔츠","high_seed_fc_manager",["mastery"],"풋살 히스토리그 1부 리그에서 우승하세요."],
    [7,5,"주근깨","swipe_spelling",["mastery"],"일반 20문제에서 첫 시도 정답 18개 이상을 맞히세요(90% 이상)."],
    [9,5,"별 장갑","high_bridge_builder",["distinct_crossings_20"],"서로 다른 다리 20개를 안전하게 건너세요."],
    [6,9,"작은 악마","hell_departure",["mastery"],"일반 모드에서 지옥출발 30단계를 모두 돌파하세요."],
    [6,2,"고양이 귀","high_corn_maze",["mastery"],"옥수수밭 미로에서 출구를 찾아 탈출하세요(괴물 없는 모드 포함)."],
    [5,22,"나막신","yi_sun_sin",["mastery"],"이순신 역사 캠페인의 해전 한 곳에서 승리하세요."],
    [3,14,"장미 후드","squid_survival",["mastery"],"혼자 하기에서 여섯 미니게임을 모두 통과하세요."],
    [8,3,"꼬마 악마","high_ota_typographic_horror",["mastery"],"오타의 엔딩에 도달해 탈출하세요."],
    [2,12,"우물우물","high_midnight_diner",["mastery"],"안전한 한입을 10회 이상 선택하고 식당에서 무사히 나오세요."],
    [1,5,"초승달","high_folklore_night_guard",["mastery"],"6일차 특별 근무를 무사히 마치세요."],
    [6,7,"천사 링","high_haunted_school_exorcist",["mastery"],"생존 모드에서 8회 이상 봉인하고 임무에 성공하세요."],
    [6,8,"토끼 귀","openmon_expedition",["discoveries_5"],"서로 다른 키즈몬 5종을 포획하세요."],
    [5,17,"샌들","trivia_drift_survival",["mastery"],"구조 또는 정착 엔딩 중 하나에 도달하세요."],
    [1,11,"청록 눈","high_code_quest",["mastery"],"버그월드 40개 임무를 모두 해결하세요."],
    [8,1,"천사 날개","high_air_traffic_control",["mastery"],"한 근무에서 항공기 6대 이상을 안전하게 안내하고 사고 없이 근무를 마치세요."],
    [5,16,"장화","korean_farm",["mastery"],"농장에서 수확한 작물을 처음 판매하세요."],
    [9,1,"벙어리장갑","sim_tidy_king",["mastery"],"두 번째 청소 의뢰인 주방을 완전히 정리하세요."],
    [3,21,"정장","high_twelve_island",["autonomous_village","trust_90"],"2단계 자치 마을로 발전하고 공동체 신뢰 90 이상을 달성하세요."],
    [8,4,"민트 요정","high_ecopolis",["mastery"],"생태 복원 완료 시 복원율 90% 이상을 달성하세요."],
    [6,13,"귤 한 알","low_juice_maker",["mastery"],"과일 주스 다섯 주문을 모두 처리하세요."],
    [0,23,"땋은 머리","job_nail_artist",["mastery"],"별 4개 이상 콤보 3회 이상을 달성하고 성공한 주문을 마치세요."],
    [5,12,"검정 슈즈","job_police_car",["distinct_missions_3"],"서로 다른 종류의 경찰 임무 3개를 성공하세요."],
    [7,8,"하늘 안경","job_drone_pilot",["distinct_missions_3"],"튜토리얼 외 서로 다른 드론 임무 3종을 성공하세요."],
    [7,2,"반창고","job_internal_medicine",["mastery"],"게임 속 진료 하루 6명 중 5명 이상을 성공적으로 진료하세요."],
    [3,20,"줄무늬 티","job_teacher_classroom",["mastery"],"8일 성장 캠페인에서 모든 학생의 성장 목표를 달성하세요."],
    [4,3,"보라 체크","math_stationery_boss",["mastery"],"문방구 하루 영업을 정확도 90% 이상으로 마치세요."],
    [3,15,"우유 니트","math_icecream_division",["mastery"],"나눗셈 아이스크림 주문 10개를 모두 해결하세요."],
    [6,14,"꼬마 행성","alien_sandwich",["mastery"],"우주 손님 8명의 샌드위치 주문을 모두 완성하세요."],
    [1,8,"호박 눈","job_takoyaki_simulator",["mastery"],"12구 타코야키 팬에서 주문을 한 개 이상 완성하고 영업을 마치세요."],
    [3,12,"먹물 후드","job_steak_master",["mastery"],"일반 영업 5라운드를 마치고 총점 360점 이상(A등급 이상)을 받으세요."],
    [3,5,"민트 니트","job_bogle_bunsik",["mastery"],"하루 분식집 영업에서 목표 매출 5,200원 이상을 달성하세요."],
    [2,13,"브이","alien_pizza",["mastery"],"정확한 분수 피자 주문을 5콤보로 완성하세요."],
    [2,8,"헤헤","burger_master",["mastery"],"정확한 버거 주문을 5연속 성공하세요."],
    [4,12,"먹물 바지","high_metro_planner",["mastery"],"5개 이상 도시를 운행하고 한 달 흑자를 달성하세요."],
    [4,9,"레몬 치마","math_base10_blocks",["mastery"],"게임 속 한 주 동안 직접 요리한 식사를 3회 이상 마치세요."],
    [3,2,"숲 후드","high_quarantine_17",["mastery"],"8주 작전을 ‘철벽과 신뢰’ 엔딩으로 마치세요."],
    [6,1,"금빛 왕관","high_byeokrando_voyage",["mastery"],"총자산 12,000 이상으로 대상인 이상에 승급하세요."],
    [1,15,"무지개 눈","high_outbreak_korea",["mastery"],"대응에 성공해 대한민국 회복 결말을 달성하세요."],
    [8,11,"오로라","another_earth",["mastery"],"교역 협정 후 10년 이상 지난 두 역사를 비교하세요."],
    [6,3,"별 핀","probability_dice_survival",["mastery"],"솔로 모드에서 5회 연속 생존하세요."],
    [1,6,"별빛 눈","tod_mot_chatgetda_kkwaekkori",["mastery"],"연속 찾기 도전에서 제한 시간 안에 3단계를 완료하세요."]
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
