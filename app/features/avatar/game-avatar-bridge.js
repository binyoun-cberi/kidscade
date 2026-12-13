// Shared V4 game adapter. Player data stays in the account/storage layer.
(function(root){
 'use strict';
 const kit=root.KidscadeAvatarV4;
 if(!kit)return;
 const cache=new Map();
 function readCode(){
   try{
     const value=localStorage.getItem(kit.CODE_KEY);
     if(value&&kit.decode(value))return value;
   }catch{}
   return '000000000';
 }
 let code=readCode();
 function clear(){cache.clear();code=readCode()}
 function renderPreviewFrame(mode,time,options){
   return kit.ready?kit.frame(code,mode,time,options):'';
 }
 function preview(){return renderPreviewFrame('stand',0)}
 function frame(mode='idle',now=performance.now()){
   const name=({charge:'idle',fire:'attack',hit:'hurt',lose:'dead',win:'victory',cheer:'victory'})[mode]||mode;
   return renderPreviewFrame(name,now/1000);
 }
 // Canvas tiles avoid PNG encoding and asynchronous decoding during a draw call.
 function tile(mode='idle',step=0,outfit=code){
   if(!kit.ready)return null;
   const key=outfit+':'+mode+':'+step;
   if(cache.has(key))return cache.get(key);
   const parts=kit.decode(outfit);
   if(!parts)return null;
   const c=document.createElement('canvas');c.width=c.height=128;
   const ctx=c.getContext('2d'),scale=128/1080;
   ctx.translate((128-688*scale)/2,0);ctx.scale(scale,scale);
   kit.render(ctx,parts,kit.motionPose(mode,step),false);
   if(cache.size>=48)cache.delete(cache.keys().next().value);
   cache.set(key,c);return c;
 }
 function applyImg(img,mode='idle'){
   const src=frame(mode);
   if(!img||!src)return false;
   if(img.src!==src)img.src=src;
   img.dataset.kidscadeAvatar='1';return true;
 }
 const ready=kit.init().catch(()=>false);
 root.KidscadeAvatarShop=Object.freeze({version:kit.VERSION,renderPreviewFrame,getPreviewDataURL:preview});
 root.KidscadeGameAvatar=Object.freeze({ready,frame,tile,applyImg,preview,clear,isAvailable:()=>kit.ready,get code(){return code}});
 root.addEventListener('storage',e=>{if(!e.key||e.key===kit.CODE_KEY)clear()});
 document.addEventListener('kidscade:storage-changed',e=>{if(e.detail?.key===kit.CODE_KEY)clear()});
})(window);
