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
  async function submit(node,details){
    const id=++latest;
    if(student()!==loginId||!node)return;
    if(!details){show(node,'이번 모드는 랭크에 반영되지 않아요.');return;}
    if(best && Date.now()<seasonEnd && ((details.stage && stages.get(details.stage)>=details.stars) ||
       (gameId==='swipe_spelling'&&quizBest>=details.correct))){
      show(node,message(best));return;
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
      if(gameId==='swipe_spelling')quizBest=details.correct;
      if(details.stage)stages.set(details.stage,details.stars);
      if(!best||record.best>=best.best)best=record;
      line.textContent=message(best);
    }catch{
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
