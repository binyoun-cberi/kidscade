(() => {
  const host=window.parent;
  if(host===window)return;
  let owner;
  try{owner=host.KidscadeAccount?.account;}catch{return;}
  if(owner?.role!=='student')return;
  const login=owner.loginId;
  const headers={'x-kidscade-login':login,'content-type':'application/json'};
  let timer,version=0,dialog;
  function valid(){
    return host.KidscadeAccount?.account?.loginId===login && host.KidscadeAccount.account.role==='student';
  }
  function apply(value){
    clearTimeout(timer);
    window.KidscadeSeasonGear=value;
    document.dispatchEvent(new CustomEvent('kidscade:season-gear'));
  }
  function update(data){
    if(!valid())return reset();
    const item=data.items.find(i=>i.worn);
    const button=document.getElementById('seasonGear');
    if(button){
      button.hidden=false;
      button.textContent=item?item.name+' · '+(item.expires?Math.max(1,Math.ceil((item.expires-data.now)/86400000))+'일 남음':'영구'):'시즌 장식';
    }
    apply(item?{id:item.id,theme:item.theme}:null);
    if(item?.expires){
      const end=Date.now()+item.expires-data.now;
      const check=()=>{
        const left=end-Date.now();
        if(left>0)timer=setTimeout(check,Math.min(left,2147483647));
        else{
          apply(null);
          if(button)button.textContent='시즌 장식';
          dialog?.close();
        }
      };
      check();
    }
  }
  function reset(){
    ++version;
    apply(null);
    dialog?.close();
    const button=document.getElementById('seasonGear');
    if(button)button.hidden=true;
  }
  async function refresh(){
    const v=++version;
    try{
      const res=await fetch('/api/account/game-records/shop',{headers:{...headers,'x-kidscade-outfit':'1'},cache:'no-store'});
      const data=await res.json();
      if(v===version&&res.ok&&data.ok)update(data);
    }catch{/* Optional decorations never block the base avatar. */}
  }
  const button=document.getElementById('seasonGear');
  if(button)button.onclick=async()=>{
    if(!valid()||dialog?.open)return;
    dialog=document.createElement('dialog');
    dialog.style.cssText='width:min(420px,85vw);max-height:82vh;overflow:auto;border:0;border-radius:18px;background:#edf5ff;color:#183752';
    dialog.innerHTML='<button type="button" style="float:right">닫기 ×</button><h2>시즌 장식</h2><section></section>';
    const panel=dialog;
    panel.querySelector('button').onclick=()=>panel.close();
    panel.onclose=()=>{panel.remove();if(valid())refresh();};
    document.body.append(panel);
    panel.showModal();
    try{
      const mod=await import('../../platform/season-shop.js');
      if(panel.open&&valid())await mod.openShop(panel.querySelector('section'),headers,{},update);
    }catch{panel.querySelector('section').textContent='장식을 불러오지 못했어요.';}
  };
  function changed(){if(!valid())reset();}
  host.document.addEventListener('kidscade:account-changed',changed);
  window.addEventListener('pagehide',()=>{
    host.document.removeEventListener('kidscade:account-changed',changed);
    reset();
  },{once:true});
  refresh();
})();
