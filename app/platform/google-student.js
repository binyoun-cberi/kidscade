let loading;
function loadGoogle(){
  if(window.google?.accounts?.id)return Promise.resolve();
  if(!loading)loading=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='https://accounts.google.com/gsi/client';
    script.onload=resolve;
    script.onerror=()=>{loading=null;script.remove();reject(Error());};
    document.head.append(script);
  });
  return loading;
}

async function post(action,data={}){
  const res=await fetch('/api/google/'+action,{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify(data),credentials:'same-origin',cache:'no-store'});
  if(!res.ok)throw Error();
  return res.json();
}

export async function beginGoogle(){
  if(document.querySelector('[data-google-dialog]'))return;
  const dialog=document.createElement('dialog');
  dialog.dataset.googleDialog='1';
  dialog.style.cssText='width:min(330px,84vw);padding:20px;border:0;border-radius:20px;color:#19345c';
  dialog.innerHTML=`<strong>Google 계정으로 시작하기</strong>
    <p role="status">Google을 불러오고 있어요…</p><div></div>
    <form hidden autocomplete="off">
      <label>학생 ID <input name="loginId" required maxlength="40"></label>
      <label>학급 코드 <input name="code" required maxlength="14"></label>
      <label>별명 <input name="nickname" required maxlength="12"></label>
      <label>PIN 숫자 6자리 <input name="pin" type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required></label>
      <button>확인</button>
    </form><button type="button">닫기</button>`;
  const status=dialog.querySelector('p'),box=dialog.querySelector('div'),form=dialog.querySelector('form');
  const close=dialog.lastElementChild;
  const style='display:block;width:100%;box-sizing:border-box;padding:12px;margin:8px 0;border:1px solid #c7d5e8;border-radius:12px;font-size:16px';
  dialog.querySelectorAll('input,button').forEach(el=>el.style.cssText=style);
  const primary=style+';background:#2758ac;color:white;font-weight:bold';
  form.querySelector('button').style.cssText=primary;
  close.onclick=()=>dialog.close();
  dialog.onclose=()=>{form.reset();dialog.remove();};
  dialog.oncancel=e=>{if(close.disabled)e.preventDefault();};
  document.body.append(dialog);
  dialog.showModal();
  function fail(){
    form.reset();form.hidden=true;box.replaceChildren();close.disabled=false;
    status.textContent='로그인을 마치지 못했어요. 닫고 다시 시도하거나 ID와 PIN으로 로그인해 주세요.';
  }
  let attempt;
  function choice(action,text){
    const btn=document.createElement('button');
    btn.textContent=text;btn.style.cssText=primary;box.append(btn);
    btn.onclick=()=>{
      box.replaceChildren();
      status.textContent=action==='link'?'내 학생 계정의 ID와 PIN을 입력해 주세요.':'선생님께 받은 코드와 새 PIN을 입력해 주세요.';
      form.hidden=false;
      for(const input of form.querySelectorAll('input')){
        input.disabled=input.name!=='pin' && (input.name==='loginId')!==(action==='link');
        input.parentElement.hidden=input.disabled;
      }
      form.onsubmit=async e=>{
        e.preventDefault();
        if(close.disabled)return;
        close.disabled=true;
        try{
          const data=Object.fromEntries(new FormData(form));
          data.attempt=attempt;
          data.requestId=crypto.randomUUID();
          if((await post(action,data)).ok)location.reload();
          else fail();
        }catch{fail();}
      };
    };
  }
  async function callback({credential}){
    if(!dialog.open||close.disabled)return;
    close.disabled=true;box.replaceChildren();status.textContent='계정을 확인하고 있어요…';
    try{
      const result=await post('verify',{credential});
      if(result.ok)return location.reload();
      if(!result.choose)return fail();
      close.disabled=false;
      status.textContent='이미 학생 ID가 있나요? 연결하면 기록과 옷이 그대로 남아요.';
      choice('link','내 학생 ID 연결하기');
      if(result.join)choice('join','처음이에요 · 학급 코드로 가입');
    }catch{fail();}
  }
  try{
    const [config]=await Promise.all([post('start'),loadGoogle()]);
    if(!dialog.open)return;
    status.textContent='내 Google 계정을 선택해 주세요. 공용 기기에서는 이용 후 로그아웃해 주세요.';
    attempt=config.nonce;
    const id=window.google.accounts.id;
    id.initialize({...config,callback,auto_select:false,ux_mode:'popup',use_fedcm_for_button:true});
    id.renderButton(box,{theme:'outline',size:'large',locale:'ko'});
  }catch{fail();}
}
