import {login,googleSession} from './accounts.mjs';
import {join} from './class-invites.mjs';

const enc=new TextEncoder();
const cookie='__Host-kc-google';
const reply=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store'}});
const fail=status=>reply({ok:false},status);
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const decode=s=>JSON.parse(new TextDecoder().decode(bytes(s)));
async function hash(value){
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(value))),
    n=>n.toString(16).padStart(2,'0')).join('');
}

export function googleEnabled(req,env){
  return !!env.KIDSCADE_ACCOUNT_PEPPER && /^\d+-[\w-]+\.apps\.googleusercontent\.com$/.test(env.GOOGLE_CLIENT_ID)
    && req.url.startsWith('https://') && new URL(req.url).origin===env.KIDSCADE_GOOGLE_ORIGIN;
}

let keys=[],until=0;
async function verify(token,audience,nonce){
  if(typeof token!=='string'||!/^[-\w]+\.[-\w]+\.[-\w]+$/.test(token))return null;
  const [header,payload,sig]=token.split('.');
  const {alg,kid}=decode(header);
  const p=decode(payload);
  const now=Math.floor(Date.now()/1000);
  if(alg!=='RS256'||typeof kid!=='string'||p.aud!==audience||
     (p.azp!==undefined && p.azp!==audience)||p.nonce!==nonce||
     !['accounts.google.com','https://accounts.google.com'].includes(p.iss)||
     !Number.isSafeInteger(p.exp)||!Number.isSafeInteger(p.iat)||p.exp<=now||
     p.iat>now+60||p.iat<now-300||p.exp<=p.iat||p.exp>now+7200||
     typeof p.sub!=='string'||!p.sub.length||p.sub.length>255)return null;
  if(now>=until){
    const res=await fetch('https://www.googleapis.com/oauth2/v3/certs',{redirect:'error'});
    if(!res.ok)throw Error();
    const age=Number(res.headers.get('cache-control')?.match(/max-age=(\d+)/)?.[1]||0);
    keys=(await res.json()).keys;
    until=now+Math.min(600,Math.max(0,age-Number(res.headers.get('age')||0)));
  }
  const jwk=keys.find(k=>k.kid===kid&&k.kty==='RSA'&&k.alg==='RS256'&&k.use==='sig');
  if(!jwk)return null;
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  if(!await crypto.subtle.verify(key.algorithm.name,key,bytes(sig),enc.encode(header+'.'+payload)))return null;
  return {subject:await hash('google/'+p.sub),expires:p.exp*1000};
}

export async function handleGoogle(req,env){
  if(!googleEnabled(req,env))return fail(404);
  if(req.method!=='POST'||req.headers.get('origin')!==env.KIDSCADE_GOOGLE_ORIGIN||
    !/^application\/json(;|$)/i.test(req.headers.get('content-type'))||
    /(?:^|;\s*)(kc_session|kc_teacher_session)=./.test(req.headers.get('cookie')||''))return fail(403);
  const length=req.headers.get('content-length');
  if(length && Number(length)>8192)return fail(413);
  try{
    const path=new URL(req.url).pathname;
    if(path==='/api/google/start'){
      const secret=crypto.randomUUID();
      const res=reply({client_id:env.GOOGLE_CLIENT_ID,nonce:await hash(secret)});
      res.headers.set('set-cookie',cookie+'='+secret+'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=300');
      return res;
    }
    const secret=req.headers.get('cookie')?.match(/(?:^|;\s*)__Host-kc-google=([a-f0-9-]{36})(?:;|$)/)?.[1];
    if(!secret)return fail(401);
    const nonce=await hash(secret);
    const reader=req.body.getReader();
    const decoder=new TextDecoder();
    let raw='',size=0;
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      if((size+=value.length)>8192){
        await reader.cancel();
        return fail(413);
      }
      raw+=decoder.decode(value,{stream:true});
    }
    const data=JSON.parse(raw+decoder.decode());
    const db=env.DB;
    if(path==='/api/google/verify'){
      const verified=await verify(data.credential,env.GOOGLE_CLIENT_ID,nonce);
      if(!verified)return fail(401);
      const {subject,expires}=verified;
      const linked=await db.prepare('SELECT 1 FROM student_google WHERE subject_hash=?').bind(subject).first();
      const now=Date.now();
      await db.prepare('DELETE FROM google_attempts WHERE expires<=?').bind(now).run();
      const result=await db.prepare('INSERT OR IGNORE INTO google_attempts VALUES (?,?,?,?)')
        .bind(nonce,linked?null:subject,Math.min(now+300000,expires),expires).run();
      if(!result.meta.changes)return fail(409);
      return linked?await googleSession(env,subject):reply({choose:true,join:env.KIDSCADE_CLASS_INVITES==='1'});
    }
    if(path!=='/api/google/link'&&path!=='/api/google/join')return fail(404);
    // Another tab can replace the shared challenge cookie while this form is open.
    if(data.attempt!==nonce)return fail(401);
    // Keep the spent nonce until the signed credential expires, including on failure.
    const pending=await db.prepare('SELECT pending FROM google_attempts WHERE nonce=?').bind(nonce).first();
    if(!pending?.pending)return fail(401);
    const subject=pending.pending;
    const claim=await db.prepare('UPDATE google_attempts SET pending=NULL WHERE nonce=? AND pending=? AND deadline>?')
      .bind(nonce,subject,Date.now()).run();
    if(!claim.meta.changes)return fail(401);
    if(path.endsWith('/link')){
      const proof=new Request(req.url,{method:'POST',headers:{'content-type':'application/json'},body:raw});
      return await login(proof,env,async row=>{
        const linked=await db.prepare(`INSERT OR IGNORE INTO student_google SELECT ?,id FROM student_accounts
          WHERE id=? AND pin_hash=? AND disabled=0`).bind(subject,row.id,row.pin_hash).run();
        return linked.meta.changes?googleSession(env,subject):fail(409);
      });
    }
    if(env.KIDSCADE_CLASS_INVITES!=='1')return fail(404);
    const joined=await join(req,env,data,subject);
    return joined.ok?await googleSession(env,subject):joined;
  }catch{return fail(400);}
}
