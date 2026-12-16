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

// Inset each atlas cell slightly so adjacent scenes never bleed into the frame.
export async function paintScene(box,scene){
  if(!box)return;
  const n=scene?.tile;
  if(box.dataset&&box.tagName!=='SPAN'){
    box.dataset.landscape=String(n);
    if(!document.getElementById('kc-scene-motion')){
      const style=document.createElement('style');
      style.id='kc-scene-motion';
      style.textContent=`
      @media(prefers-reduced-motion:no-preference){
        [data-landscape]:is([data-landscape="3"],[data-landscape="5"],[data-landscape="6"],[data-landscape="7"],[data-landscape="8"],[data-landscape="10"],[data-landscape="11"],[data-landscape="13"])::after{
          content:"";position:absolute;inset:0;pointer-events:none;border-radius:inherit;
          background-image:radial-gradient(circle at 18% 23%,var(--flake,#fff) 1px,transparent 2px),radial-gradient(circle at 76% 68%,var(--flake,#fff) 1px,transparent 1.8px);
          background-size:73px 83px;opacity:.7;animation:kc-drift 6s linear infinite;
        }
        [data-landscape="3"]{--flake:#ffc3dd}
        [data-landscape="5"]::after{animation-duration:1s!important}
        [data-landscape="6"]{--flake:#ffe181}
        [data-landscape="6"]::after,[data-landscape="7"]::after,[data-landscape="13"]::after{animation-direction:reverse!important}
        @keyframes kc-drift{to{background-position:0 83px}}
      }`;
      document.head.append(style);
    }
  }
  if(!Number.isInteger(n)||n<0||n>15){box.style.background='';return}
  const pos=i=>100*(i*104+2)/316+'%';
  box.style.background="url('/app/features/avatar/scenes.png') "+pos(n%4)+' '+pos(Math.floor(n/4))+' / 416% 416% no-repeat';
}

export async function portrait(host,item,theme,scene){
  const box=document.createElement('div');
  box.style.cssText='position:relative;width:164px;height:164px;margin:8px auto;border-radius:50%;background:radial-gradient(#f6f9ed,#b7d4bd)';
  if(scene){paintScene(box,scene);box.style.borderRadius='10px'}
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
    retry.onclick=()=>portrait(host,item,theme,scene);
    box.replaceChildren(retry);
  }
}

// One shared visual treatment in the wardrobe and the skill profile. No new assets.
const shopCss=`
.kc-season-shop{--shop-green:#28644e;--shop-deep:#263e36;--shop-ink:#233b36;--shop-muted:#526c61;--shop-line:#a9bdb0;color:var(--shop-ink);font:600 14px/1.5 'Malgun Gothic',system-ui,sans-serif;min-width:0;overflow-wrap:anywhere}
.kc-season-shop *{box-sizing:border-box}.kc-season-shop p,.kc-season-shop h3,.kc-season-shop h4{margin:0}
.kc-season-shop button{font:inherit;cursor:pointer;min-height:44px;padding:7px 10px;border:1px solid var(--shop-line);border-radius:6px;color:var(--shop-ink);background:#f9faf4;touch-action:manipulation}
.kc-season-shop button:focus-visible{outline:3px solid #bd781c;outline-offset:2px}.kc-season-shop button:disabled{opacity:.55;cursor:default}
.kc-season-shop .ss-title{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 12px;border-radius:7px 7px 0 0;color:#f0f5ec;background:var(--shop-deep)}
.kc-season-shop .ss-title small{font-size:11px;letter-spacing:1px;color:#b9d1c2}.kc-season-shop .ss-title h3{font-size:16px;color:#f0f5ec}
.kc-season-shop .ss-wallet{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;border:1px solid var(--shop-line);background:var(--shop-line);border-radius:0 0 7px 7px;overflow:hidden}
.kc-season-shop .ss-wallet div{padding:8px 5px;background:#f3f5ed;text-align:center}.kc-season-shop .ss-wallet small{display:block;color:var(--shop-muted);font-size:11px}.kc-season-shop .ss-wallet strong{display:block;font-size:clamp(14px,3vw,19px);color:var(--shop-green);font-variant-numeric:tabular-nums}
.kc-season-shop .ss-layout{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr));gap:10px;margin-top:10px;align-items:start}
.kc-season-shop .ss-preview,.kc-season-shop .ss-list{border:1px solid var(--shop-line);border-radius:7px;background:#f3f5ed;padding:10px;min-width:0}
.kc-season-shop .ss-preview{text-align:center}.kc-season-shop .ss-preview h4{font-size:14px}.kc-season-shop .ss-preview p{font-size:12px;color:var(--shop-muted)}
.kc-season-shop .ss-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin-bottom:8px}.kc-season-shop .ss-tabs button{padding:5px 2px;font-size:12px}
.kc-season-shop .ss-tabs button[aria-pressed=true],.kc-season-shop .ss-primary{color:white;background:var(--shop-green);border-color:var(--shop-green)}
.kc-season-shop .ss-card{display:grid;grid-template-columns:1fr;gap:5px;border:1px solid #aab9a9;background:#fdfdf8;border-radius:5px;padding:8px;margin-top:6px;min-width:0}
.kc-season-shop .ss-card[data-selected=true]{outline:2px solid #367b57;outline-offset:-2px;background:#e9f3e3}.kc-season-shop .ss-card[data-worn=true]{border-color:#8d733c;box-shadow:inset 0 2px #d4b66e}
.kc-season-shop .ss-name{display:flex;gap:6px;justify-content:space-between;align-items:baseline;flex-wrap:wrap}.kc-season-shop .ss-name strong{font-size:14px}.kc-season-shop .ss-itemhead{display:flex;gap:8px;align-items:center}.kc-season-shop .ss-itemhead .ss-name{flex:1;min-width:0}.kc-season-shop .ss-art{display:block;width:48px;height:48px;flex:0 0 48px;object-fit:contain;border:1px solid #bca15e;background:#edf1e7;border-radius:5px}.kc-season-shop .ss-art[hidden]{display:none}.kc-season-shop .ss-state{font-size:11px;color:#365b48;font-weight:800}.kc-season-shop .ss-meta{font-size:12px;color:var(--shop-muted)}
.kc-season-shop .ss-actions{display:flex;gap:5px;flex-wrap:wrap}.kc-season-shop .ss-actions button{flex:1;min-width:90px;font-size:12px}
.kc-season-shop .ss-note{font-size:12px;color:var(--shop-muted);margin-top:10px;padding:8px 0;border-top:1px solid var(--shop-line)}
.kc-season-shop .ss-error{border:1px solid #b88c63;border-radius:6px;background:#fff7e9;padding:12px;color:#694a29}.kc-season-shop .ss-error button{margin-top:8px;width:100%}
`;
function node(tag,cls,text){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text!==undefined)el.textContent=text;
  return el;
}
function button(label,click,cls){
  const el=node('button',cls,label);el.type='button';el.onclick=click;return el;
}
function itemState(item){
  if(item.worn)return '착용 중';
  if(item.owned)return '보유 중';
  if(item.used)return '기간 만료';
  if(item.available)return item.price?'구매 가능':'보상 수령 가능';
  return item.price?'SP 부족':'목표 달성 전';
}
function itemTerm(item,now){
  if(item.expires){
    const days=Math.max(1,Math.ceil((item.expires-now)/86400000));
    return days+'일 남음 · '+new Date(item.expires).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+' 만료';
  }
  return item.owned?'영구 소유':item.term;
}
function filterItems(items,filter){
  return items.filter(i=>filter==='all'||(filter==='owned'?i.owned:!i.owned&&i.available));
}
export async function openShop(host,headers,profile,onChange){
  const api='/api/account/game-records/shop';
  let backgrounds=false,busy=false,filter='all',selected=null;
  const icons=new Map();
  function itemIcon(item){
    if(item.tile!=null){
      const tile=node('span','ss-art');paintScene(tile,item);return tile;
    }
    const img=node('img','ss-art');img.alt='';img.hidden=true;
    const key=item.id+':'+item.theme;
    if(!icons.has(key))icons.set(key,runtime().then(api=>{
      if(typeof api.drawSeasonIcon!=='function')return '';
      const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
      try{return api.drawSeasonIcon(canvas.getContext('2d'),{id:item.id,theme:item.theme})?canvas.toDataURL('image/png'):''}
      finally{canvas.width=canvas.height=0}
    }).catch(()=> ''));
    icons.get(key).then(src=>{if(src&&img.isConnected){img.src=src;img.hidden=false}});
    return img;
  }
  function render(data){
    host.replaceChildren();
    const style=node('style',null,shopCss);host.append(style);
    const root=node('div','kc-season-shop');host.append(root);
    const heading=node('div','ss-title');heading.append(node('h3',null,data.title||'시즌 상점'),node('small',null,'SEASON SHOP'));root.append(heading);
    const wallet=node('div','ss-wallet');
    for(const [label,value] of [['사용 가능',data.balance],['사용한 SP',data.spent],['시즌 누적',data.earned]]){
      const cell=node('div');cell.append(node('small',null,label),node('strong',null,value+' SP'));wallet.append(cell);
    }
    root.append(wallet);
    const worn=data.items.find(i=>i.worn&&i.tile==null);
    const scene=data.items.find(i=>i.worn&&i.tile!=null);
    if(scene){
      const group=node('div','ss-tabs');group.style.gridTemplateColumns='1fr 1fr';
      for(const [flag,label] of [[false,'장식'],[true,'배경']]){
        const tab=button(label,()=>{backgrounds=flag;selected=null;filter='all';render(data)});
        tab.setAttribute('aria-pressed',String(backgrounds===flag));group.append(tab);
      }
      root.append(group);
    }
    const layout=node('div','ss-layout'),previewPane=node('section','ss-preview'),list=node('section','ss-list');
    const previewTitle=node('h4',null,'착용 상태'),preview=node('div'),description=node('p');
    previewPane.append(previewTitle,preview,description,button('현재 착용 보기',()=>select(backgrounds?scene:worn||null)));
    const tabs=node('div','ss-tabs'),items=node('div');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','상점 필터');
    if(scene)items.style.cssText="max-height:43dvh;overflow:auto";
    list.append(tabs,items);layout.append(previewPane,list);root.append(layout);
    root.append(node('p','ss-note','미리보기는 저장된 코디 기준이에요. 장식과 배경을 하나씩 함께 쓸 수 있어요. 기간제는 만료 후 사용할 수 없으며, 품목별 시즌 1회만 구매할 수 있어요. SP는 게임 성취로 획득해요.'));
    const filters=[['all','전체'],['owned',backgrounds?'내 배경':'내 장식'],['available','획득 가능']];
    const tabsByKey=new Map();
    function renderList(){
      items.replaceChildren();
      for(const [key,tab] of tabsByKey)tab.setAttribute('aria-pressed',String(filter===key));
      const visible=filterItems(data.items.filter(i=>(i.tile!=null)===backgrounds),filter);
      if(!visible.length){items.append(node('p','ss-meta','표시할 상품이 없어요.'));return}
      for(const item of visible){
        const card=node('article','ss-card');
        card.dataset.selected=String(selected===item.id);card.dataset.worn=String(!!item.worn);
        const name=node('div','ss-name');
        name.append(node('strong',null,item.name),node('span','ss-state',itemState(item)));
        const actions=node('div','ss-actions');
        actions.append(button('미리보기',()=>select(item)));
        const action=item.worn?'remove':item.owned?'wear':'buy';
        const label=backgrounds&&item.worn?'사용 중':backgrounds&&item.owned?'적용':backgrounds&&item.goal?'업적 필요':item.worn?'벗기':item.owned?'착용':item.price?item.price+' SP 구매':'보상 받기';
        const act=button(label,()=>{
          if(busy||!host.isConnected)return;
          if(action==='buy'&&item.price&&!confirm(item.name+' · '+item.term+'\n'+item.price+' SP를 사용할까요?'))return;
          void load({item:item.id,season:data.season,action});
        },'ss-primary');
        act.disabled=(backgrounds&&item.worn)||!(item.owned||item.available);actions.append(act);
        const itemhead=node('div','ss-itemhead');itemhead.append(itemIcon(item),name);
        card.append(itemhead,node('p','ss-meta',itemTerm(item,data.now)),actions);items.append(card);
      }
    }
    function select(item){
      selected=item?.id||null;
      previewTitle.textContent=item?item.name:'기본 코디';
      description.textContent=item?(item.worn?'':'미리보기 · 실제 착용은 변경되지 않아요. ')+itemState(item):'시즌 장식을 착용하지 않은 모습이에요.';
      const gear=backgrounds?worn:item;
      void portrait(preview,gear?.id,gear?.theme,backgrounds?item:scene);
      renderList();
    }
    for(const [key,label] of filters){
      const tab=button(label,()=>{filter=key;renderList()});tabsByKey.set(key,tab);tabs.append(tab);
    }
    select(data.items.find(i=>i.id===selected)||(backgrounds?scene:worn)||null);
  }
  async function load(order){
    if(busy||!host.isConnected)return;
    busy=true;host.textContent=order?'서버에서 처리 결과 확인 중…':'상점 확인 중…';
    try{
      const res=await fetch(api,{headers,cache:'no-store',method:order?'POST':'GET',body:order?JSON.stringify(order):undefined});
      const data=await res.json();
      if(!host.isConnected)return;
      if(!res.ok||!data.ok)throw Error();
      onChange?.(data);
      if(!host.isConnected)return;
      const worn=data.items.find(i=>i.worn&&i.tile==null);
      profile.scene=data.items.find(i=>i.worn&&i.tile!=null);
      if(profile.scene&&typeof document.dispatchEvent==='function')document.dispatchEvent(new CustomEvent('kidscade:scene-change',{detail:profile.scene}));
      profile.outfit=worn?{item:worn.id,theme:worn.theme,expires:worn.expires}:null;
      if(order?.action==='wear'||order?.action==='remove')selected=(backgrounds?profile.scene:worn)?.id||null;
      render(data);
    }catch{
      if(!host.isConnected)return;
      host.replaceChildren(node('style',null,shopCss));
      const root=node('div','kc-season-shop'),error=node('div','ss-error','처리 결과를 확인하지 못했어요. 잔액과 보유 장식을 다시 확인해 주세요.');
      error.append(button('상점 다시 확인',()=>void load()));root.append(error);host.append(root);
    }finally{busy=false}
  }
  await load();
}
