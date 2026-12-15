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
        status.textContent='학급 순위와 게임별 공개 시즌 경쟁이 '+(data.enabled?'켜져':'꺼져')+' 있어요. 개인 기록과 업적은 유지돼요.';
        const toggle=document.createElement('button');
        toggle.style.cssText='padding:14px;border-radius:12px;background:#2359aa;color:white;border:0;font-weight:bold';
        toggle.textContent=data.enabled?'학급 순위 끄기':'학급 순위 켜기';
        toggle.onclick=()=>{toggle.disabled=true;load(!data.enabled);};
        body.append(toggle);
        return;
      }
      const tabs=document.createElement('div');
      const labels=['이번 시즌','역대 기록','지난 시즌'];
      if(data.shop)labels.push('SP 상점');
      const buttons=labels.map((name,i)=>{
        const button=document.createElement('button');
        button.textContent=name;
        button.style.cssText='border:0;border-radius:10px;padding:10px 8px;margin:2px;font-weight:bold';
        button.onclick=()=>render(i);
        tabs.append(button);
        return button;
      });
      function render(index){
        const view=[data.seasons[0],data,data.seasons[1]][index];
        body.replaceChildren(tabs);
        buttons.forEach((b,i)=>{
          b.style.background=i===index?'#2359aa':'#e0eafa';
          b.style.color=i===index?'white':'#173459';
          b.setAttribute('aria-pressed',String(i===index));
        });
        if(index===3||data.outfit){
          const host=document.createElement('div');
          body.append(host);
          import('./season-shop.js').then(mod=>{
            if(!host.isConnected)return;
            if(index===3)return mod.openShop(host,headers,data);
            if(data.outfit&&(!data.outfit.expires||data.outfit.expires>Date.now()))mod.portrait(host,data.outfit.item,data.outfit.theme);
          }).catch(()=>{host.textContent='장식을 불러오지 못했어요.';});
          if(index===3){status.textContent='시즌 상점';return;}
        }
        status.textContent='종합 '+view.tier+(view.score===null?' · '+view.areas+'/5개 분야 참여':' · '+view.score+'/1,000점');
        if(view.id)status.textContent=view.title+' · '+view.earned+' SP · '+status.textContent;
        const help=document.createElement('p');
        help.textContent='다섯 분야의 최고 실력 점수를 평균해요. 스포츠는 두 게임 중 높은 점수만 써요. ✓는 반영할 기록이에요.';
        if(view.id)help.textContent='시즌마다 실버에 도달하면 첫 100 SP를 받아요. 이후 승급 보상은 한 번씩만 계산해요. 표시된 SP는 사용 전 누적액이에요.';
        body.append(help);
        if(index===2){
          const hall=document.createElement('button');
          hall.textContent='교실전쟁 3D · 우리 반 명예의 전당';
          hall.style.cssText='border:0;padding:12px;border-radius:12px;background:#2359aa;color:white';
          body.append(hall);
          hall.onclick=async()=>{
            hall.disabled=true;
            try{
              const res=await fetch('/api/account/game-records/hall',{headers,cache:'no-store'});
              const result=await res.json();
              if(!res.ok||result.season!==view.id)throw Error();
              const board=document.createElement('section');
              board.textContent=result.top.length?'교실전쟁 3D · 우리 반 명예의 전당':'공개된 지난 시즌 기록이 없어요.';
              let rank=0;
              result.top.forEach((row,i)=>{
                if(!i||row.score!==result.top[i-1].score)rank=i+1;
                const entry=document.createElement('div');
                entry.textContent=rank+'위 · '+row.nickname+' · '+row.score+'점';
                board.append(entry);
              });
              hall.replaceWith(board);
            }catch{hall.textContent='다시 불러오기';hall.disabled=false;}
          };
        }
        for(const r of view.records){
          const card=document.createElement('article');
          card.style.cssText='background:white;border-radius:14px;padding:12px;margin:9px 0';
          const title=document.createElement('strong');
          title.textContent=(r.counted?'✓ ':'')+r.title+' · '+r.area;
          const detail=document.createElement('div');
          detail.textContent=r.points===null?'배치 전':r.tier+' '+r.points+'점 · 최고 '+r.best+r.unit+
            (r.next?' · '+r.next.tier+' 목표 '+r.next.target+r.unit:' · 최고 등급');
          if(r.sp)detail.textContent+=' · '+r.sp+' SP';
          card.append(title,detail);
          body.append(card);
        }
      }
      render(0);
    }catch{
      body.replaceChildren();
      status.textContent='확인하지 못했어요. 닫고 다시 열어 주세요.';
    }
  }
  await load();
}
