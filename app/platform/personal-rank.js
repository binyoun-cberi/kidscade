(() => {
  'use strict';
  const gameId=document.currentScript.dataset.rankGame;
  const key={gameId,metric:'performance',mode:'pilot_v1'};
  const api='/api/account/game-records/';
  function student(){
    try{
      const a=window.parent.KidscadeAccount?.account;
      return a?.role==='student'?a.loginId:null;
    }catch{return null;}
  }
  const loginId=student();
  if(!loginId)return;
  let seasonOwner=null,latest=0,best=null;
  const stages=new Map();
  let seasonEnd=0,quizBest=-1;
  function message(record){
    const {tier,points,next}=record.skill;
    const unit=gameId==='high_bridge_builder'?'별 ':gameId==='swipe_spelling'?'정답 ':'기록 ';
    return '내 랭크 · '+tier+' '+points+'/1,000 · '+unit+record.best+
      (next?' · '+next.tier+' 목표 '+next.target:' · 최고 등급');
  }
  function show(node,text){
    if(!node)return;
    const line=document.createElement('div');
    line.setAttribute('role','status');
    line.style.cssText='font-size:14px;line-height:1.45;margin:5px 0;font-weight:700;overflow-wrap:anywhere';
    line.textContent=text;
    node.appendChild(line);
    return line;
  }
  function paint(node,line,record,compare=false){
    line.textContent=message(record);
    if(!node.closest?.('.kc-result')||!record.skill)return;
    line.className='kr-rank-card';
    line.textContent='';
    const add=(tag,cls,text)=>{
      const el=document.createElement(tag);el.className=cls;el.textContent=text;line.appendChild(el);return el;
    };
    const {tier,points,next}=record.skill;
    const prev=record.previousSkill;
    const improved=compare&&Number.isFinite(record.best)&&
      (record.previousBest===null||Number.isFinite(record.previousBest)&&record.best>record.previousBest);
    add('small','kr-rank-label',improved?(record.previousBest===null?'첫 개인 랭크 등록':'개인 최고 기록 갱신'):'현재 게임 실력 랭크');
    add('strong','kr-rank-tier',improved&&prev?.tier&&prev.tier!==tier?prev.tier+' → '+tier:tier);
    add('span','kr-rank-points',Number.isFinite(points)?points.toLocaleString('ko-KR')+' / 1,000 실력 점수':'배치 전');
    if(Number.isFinite(points)){
      const meter=add('div','kr-rank-meter','');
      meter.setAttribute('role','progressbar');meter.setAttribute('aria-label','실력 점수');
      meter.setAttribute('aria-valuemin','0');meter.setAttribute('aria-valuemax','1000');meter.setAttribute('aria-valuenow',String(points));
      const fill=document.createElement('i');fill.style.width=Math.max(0,Math.min(100,points/10))+'%';meter.appendChild(fill);
    }
    const unit=gameId==='high_bridge_builder'?'별 ':gameId==='swipe_spelling'?'정답 ':'기록 ';
    add('span','kr-rank-detail','개인 최고 '+unit+record.best+(next?' · 다음 '+next.tier+' 목표 '+next.target:' · 최고 등급'));
    if(Number.isFinite(record.seasonSP)&&Date.now()<record.seasonEnd){
      if(compare&&Number.isSafeInteger(record.earnedSP)&&record.earnedSP>0){
        add('strong','kr-earned-sp','이번 도전 +'+record.earnedSP.toLocaleString('ko-KR')+' SP');
      }
      add('span','kr-rank-sp','이번 시즌 이 게임 누적 '+record.seasonSP.toLocaleString('ko-KR')+' SP');
      // Rank comes from the same server transaction and is only returned for
      // participating, visible students. Never repeat cached public rank.
      if(compare&&Number.isSafeInteger(record.seasonRank)&&record.seasonRank>0){
        const previous=record.previousSeasonRank;
        const improved=Number.isSafeInteger(previous)&&previous>record.seasonRank;
        add('span','kr-season-rank',improved?'시즌 전체 순위 '+previous+'위 → '+record.seasonRank+'위':'시즌 전체 순위 '+record.seasonRank+'위');
      }
    }
  }
  async function submit(node,details){
    const id=++latest;
    if(student()!==loginId||!node)return;
    if(!details){show(node,'이번 모드는 랭크에 반영되지 않아요.');return;}
    if(best && Date.now()<seasonEnd && ((details.stage && stages.get(details.stage)>=details.stars) ||
       (gameId==='swipe_spelling'&&quizBest>=details.correct))){
      const cached=show(node,'');paint(node,cached,best);return;
    }
    const line=show(node,'내 랭크 확인 중…');
    try{
      const response=await fetch(api+'submit',{method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify({...key,loginId,details})});
      const record=await response.json();
      if(!response.ok||!record.ok||!record.skill)throw Error();
      if(student()!==loginId||id!==latest){line.remove();return;}
      if(record.seasonEnd!==seasonEnd){
        stages.clear();quizBest=-1;seasonEnd=record.seasonEnd;
      }
      if(gameId==='swipe_spelling')quizBest=Math.max(quizBest,details.correct);
      if(details.stage)stages.set(details.stage,Math.max(stages.get(details.stage)||0,details.stars));
      best=record;
      paint(node,line,record,true);
    }catch{
      if(student()!==loginId||id!==latest){line.remove();return;}
      line.textContent='계정 기록을 확인하지 못했어요.';
    }
  }
  if(gameId==='high_seed_fc_manager'){
    // Only credit complete league seasons owned by this account, including resumed saves.
    fetch(api+'ranking?'+new URLSearchParams(key),{cache:'no-store',headers:{'x-kidscade-login':loginId}})
      .then(r=>r.ok?r.json():null).then(data=>{
        if(student()!==loginId||!data?.owner)return;
        seasonOwner=data.owner;
        if(data.best!==null)show(document.getElementById('startScreen')?.querySelector('h1'),message(data));
      }).catch(()=>{});
  }
  window.KidscadeRank=Object.freeze({submit,get seasonOwner(){return loginId===student()?seasonOwner:null;}});
})();
