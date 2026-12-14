export async function openSkills(account){
  if(!account||document.querySelector('[data-skill-panel]'))return;
  const teacher=account.role==='teacher';
  const dialog=document.createElement('dialog');
  dialog.dataset.skillPanel='1';
  dialog.style.cssText='box-sizing:border-box;width:min(92vw,460px);max-height:85vh;overflow:auto;padding:22px;border:0;border-radius:20px;color:#173459;background:#f5f9ff;line-height:1.55';
  dialog.innerHTML='<button type="button" aria-label="닫기" style="float:right;width:44px;height:44px;border:0;border-radius:50%;font-size:22px">×</button><h2 style="margin:4px 0"></h2><p role="status">불러오는 중…</p><section></section>';
  const status=dialog.querySelector('p'),body=dialog.querySelector('section');
  dialog.querySelector('h2').textContent=teacher?'우리 반 게임 순위':'나의 실력 랭크';
  const close=()=>dialog.close();
  dialog.querySelector('button').onclick=close;
  document.addEventListener('kidscade:account-changed',close);
  dialog.onclose=()=>{
    document.removeEventListener('kidscade:account-changed',close);
    dialog.remove();
  };
  document.body.append(dialog);
  dialog.showModal();
  async function load(enabled){
    try{
      const headers={'x-kidscade-login':account.loginId,'content-type':'application/json'};
      const response=await fetch('/api/account/game-records/'+(teacher?'competition':'summary'),{
        headers,cache:'no-store',method:enabled===undefined?'GET':'POST',
        body:enabled===undefined?undefined:JSON.stringify({enabled})
      });
      const data=await response.json();
      if(!dialog.open)return;
      if(!response.ok||!data.ok)throw Error();
      body.replaceChildren();
      if(teacher){
        status.textContent='교실전쟁과 딱! 타임의 학급 순위가 '+(data.enabled?'켜져':'꺼져')+' 있어요. 개인 기록과 업적은 유지돼요.';
        const toggle=document.createElement('button');
        toggle.style.cssText='padding:14px;border-radius:12px;background:#2359aa;color:white;border:0;font-weight:bold';
        toggle.textContent=data.enabled?'학급 순위 끄기':'학급 순위 켜기';
        toggle.onclick=()=>{toggle.disabled=true;load(!data.enabled);};
        body.append(toggle);
        return;
      }
      status.textContent='종합 '+data.tier+(data.score===null?' · '+data.areas+'/5개 분야 참여':' · '+data.score+'/1,000점');
      const help=document.createElement('p');
      help.textContent='다섯 분야의 최고 실력 점수를 평균해요. 스포츠는 두 게임 중 높은 점수만 써요. ✓는 반영할 기록이에요.';
      body.append(help);
      for(const r of data.records){
        const card=document.createElement('article');
        card.style.cssText='background:white;border-radius:14px;padding:12px;margin:9px 0';
        const title=document.createElement('strong');
        title.textContent=(r.counted?'✓ ':'')+r.title+' · '+r.area;
        const detail=document.createElement('div');
        detail.textContent=r.points===null?'배치 전':r.tier+' '+r.points+'점 · 최고 '+r.best+r.unit+
          (r.next?' · '+r.next.tier+' 목표 '+r.next.target+r.unit:' · 최고 등급');
        card.append(title,detail);
        body.append(card);
      }
    }catch{
      body.replaceChildren();
      status.textContent='확인하지 못했어요. 닫고 다시 열어 주세요.';
    }
  }
  await load();
}
