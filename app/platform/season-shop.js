let loading;
function runtime(){
  if(window.KidscadeAvatarV4)return Promise.resolve(window.KidscadeAvatarV4);
  return loading ||= new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='/app/features/avatar/avatar-v4-runtime.js';
    script.onload=()=>resolve(window.KidscadeAvatarV4);
    script.onerror=()=>{loading=null;reject(Error());};
    document.head.append(script);
  });
}

export async function portrait(host,item){
  const box=document.createElement('div');
  box.style.cssText='position:relative;width:164px;height:164px;margin:8px auto;border-radius:50%;background:radial-gradient(#fff,#d9eaff)';
  const art={
    cape:'<path d="M61 78 Q35 91 17 145 L41 140 52 152 83 141 110 152 124 140 147 145 Q130 86 103 78Z" fill="#6541bb" stroke="#362773" stroke-width="3"/><path d="M59 85L28 139 42 134 53 145 70 100M104 85L136 138 123 134 110 145 94 99" fill="#9972ee"/><path d="M37 120l4 7 7 3-7 2-4 6-2-6-7-2 7-3z" fill="#ffe990"/>',
    crown:'<path d="M58 36L53 12 70 23 82 5 95 23 111 12 106 36Z" fill="#ffc540" stroke="#994912" stroke-width="3"/><path d="M58 31H106" stroke="#fff195" stroke-width="5"/><path d="M82 16l7 9-7 9-7-9z" fill="#ef536d"/>',
    orbit:'<ellipse cx="82" cy="88" rx="79" ry="26" transform="rotate(-26 82 88)" fill="none" stroke="#4a86cd" stroke-width="3" stroke-dasharray="6 4"/>'+[[22,110],[130,49],[135,84],[45,127]].map(([x,y])=>`<path transform="translate(${x} ${y})" d="M0 -13L4 -4 13 0 4 4 0 13 -4 4 -13 0 -4 -4Z" fill="#ffce43" stroke="#b45e13" stroke-width="2"/>`).join('')
  };
  if(art[item])box.innerHTML='<svg viewBox="0 0 164 164" style="position:absolute;inset:0;width:100%;z-index:'+(item==='cape'?0:2)+'">'+art[item]+'</svg>';
  host.replaceChildren(box);
  try{
    const api=await runtime();
    await api.init();
    if(!box.isConnected)return;
    const img=new Image();
    img.alt='내 V4 프로필';
    img.style.cssText='position:absolute;top:29px;left:18px;width:128px;z-index:1';
    img.src=api.frame(window.KidscadeStorage?.getRaw?.('avatarV4',null)||'000000000');
    box.append(img);
  }catch{box.textContent='미리보기 불러오기 실패';}
}

export async function openShop(host,headers,profile){
  const api='/api/account/game-records/shop';
  async function load(order){
    host.textContent='상점 확인 중…';
    try{
      const res=await fetch(api,{headers,cache:'no-store',method:order?'POST':'GET',body:JSON.stringify(order)});
      const data=await res.json();
      if(!host.isConnected)return;
      if(!res.ok||!data.ok)throw Error();
      const worn=data.items.find(i=>i.worn);
      profile.outfit=worn?{item:worn.id,expires:worn.expires}:null;
      host.textContent='사용 가능 '+data.balance+' SP · 사용 '+data.spent+' SP';
      const preview=document.createElement('div');
      host.append(preview);
      portrait(preview,worn?.id);
      host.append('내 랭크 프로필 전용 · 한 번에 하나씩 · 품목별 시즌 1회');
      for(const item of data.items){
        const card=document.createElement('article');
        card.style.cssText='padding:12px;margin-top:10px;background:white;border-radius:14px';
        card.textContent=item.name+' · '+item.term;
        if(item.expires)card.append(' · '+new Date(item.expires).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+' 만료');
        const row=document.createElement('div');
        card.append(row);host.append(card);
        function button(text,click){
          const b=document.createElement('button');
          b.style.cssText='border:0;background:#205498;color:white;padding:11px;border-radius:10px;margin:6px 6px 0 0';
          b.textContent=text;b.onclick=click;row.append(b);
        }
        button('미리보기',()=>portrait(preview,item.id));
        const action=item.worn?'remove':item.owned?'wear':'buy';
        if(item.owned||item.available){
          button(item.worn?'벗기':item.owned?'착용':item.price?item.price+' SP 구매':'보상 받기',()=>{
            if(action==='buy'&&item.price&&!confirm(item.name+' · '+item.term+'\n'+item.price+' SP를 사용할까요?'))return;
            load({item:item.id,season:data.season,action});
          });
        }else row.append(item.used?'기간 만료':item.price?item.price+' SP 필요':'목표 달성 전');
      }
    }catch{host.textContent='처리 결과를 확인하지 못했어요. 상점을 다시 열어 잔액을 확인해 주세요.';}
  }
  await load();
}
