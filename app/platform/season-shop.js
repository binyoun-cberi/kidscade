let loading;
function runtime(){
  if(window.KidscadeAvatarV4)return Promise.resolve(window.KidscadeAvatarV4);
  return loading ||= new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='/app/features/avatar/avatar-v4-runtime.js';
    const fail=()=>{clearTimeout(timer);script.onload=script.onerror=null;script.remove();loading=null;reject(Error('V4 runtime unavailable'));};
    const timer=setTimeout(fail,10000);
    script.onload=()=>{if(!window.KidscadeAvatarV4)return fail();clearTimeout(timer);resolve(window.KidscadeAvatarV4);};
    script.onerror=fail;
    document.head.append(script);
  });
}

export async function portrait(host,item,theme){
  const box=document.createElement('div');
  box.style.cssText='position:relative;width:164px;height:164px;margin:8px auto;border-radius:50%;background:radial-gradient(#fff,#d9eaff)';
  host.replaceChildren(box);
  try{
    const api=await runtime();
    await api.init();
    if(!box.isConnected)return;
    const canvas=document.createElement('canvas');
    canvas.width=688;canvas.height=1080;
    canvas.setAttribute('aria-label','내 V4 프로필');
    canvas.style.cssText='width:104px;height:164px;margin:auto;display:block';
    const code=window.KidscadeStorage?.getRaw?.('avatarV4',null)||window.parent?.KidscadeStorage?.getRaw?.('avatarV4',null);
    const pose=api.motionPose('stand',0);
    if(item)pose.seasonGear={id:item,theme};
    api.render(canvas.getContext('2d'),api.decode(code)||api.blank(),pose,false);
    box.append(canvas);
  }catch{
    if(!box.isConnected)return;
    const retry=document.createElement('button');
    retry.type='button';retry.textContent='미리보기 다시 불러오기';
    retry.onclick=()=>portrait(host,item,theme);
    box.replaceChildren(retry);
  }
}

export async function openShop(host,headers,profile,onChange){
  const api='/api/account/game-records/shop';
  async function load(order){
    host.textContent='상점 확인 중…';
    try{
      const res=await fetch(api,{headers,cache:'no-store',method:order?'POST':'GET',body:JSON.stringify(order)});
      const data=await res.json();
      if(!host.isConnected)return;
      if(!res.ok||!data.ok)throw Error();
      onChange?.(data);
      const worn=data.items.find(i=>i.worn);
      profile.outfit=worn?{item:worn.id,theme:worn.theme,expires:worn.expires}:null;
      host.textContent='사용 가능 '+data.balance+' SP · 사용 '+data.spent+' SP';
      const preview=document.createElement('div');
      host.append(preview);
      portrait(preview,worn?.id,worn?.theme);
      host.append('내 랭크 · 새싹 옷장 · 씨앗 배구 · 한 번에 하나씩 · 품목별 시즌 1회');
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
        button('미리보기',()=>portrait(preview,item.id,item.theme));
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
