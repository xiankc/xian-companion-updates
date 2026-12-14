// Share one refresh between the pull gesture, the end-of-page button and Checklist.
(()=>{
 'use strict';
 const app=document.querySelector('.app'),main=app?.querySelector('main');
 if(!main)return;
 const symbol='<svg class="phone-symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 5v6h-6 M20 11a8 8 0 1 0-2 6"/></svg>';
 const handle=document.createElement('button'),notice=document.createElement('div');
 handle.type='button';handle.className='phone-sync-handle';handle.hidden=true;
 handle.innerHTML=symbol+'Sync';handle.setAttribute('aria-label','Sync now');
 notice.className='phone-sync-status';notice.setAttribute('role','status');notice.hidden=true;
 notice.innerHTML=symbol+'<span></span>';
 app.append(handle);document.body.append(notice);
 function fit(){
  handle.hidden=main.getBoundingClientRect().height<innerHeight||location.hash==='#ask-xian';
 }
 new ResizeObserver(fit).observe(main);
 window.addEventListener('resize',fit);fit();

 let drag=null,running=false,hide;
 function show(phase,text,bottom,progress=1){
  clearTimeout(hide);
  notice.dataset.phase=phase;
  notice.classList.toggle('at-bottom',bottom);
  notice.style.setProperty('--pull',progress);
  if(notice.lastChild.textContent!==text)notice.lastChild.textContent=text;
  notice.hidden=false;
 }
 async function refresh(bottom=false){
  if(running)return;
  drag=null;running=true;handle.disabled=true;
  show('busy','Syncing…',bottom);
  let message='Sync unavailable',phase='warning';
  try{
   const [snapshot,personal]=await Promise.all([
    window.XianRefreshSnapshot().catch(()=>false),
    window.XianRefreshPrivate().catch(()=>['failed']),
    new Promise(resolve=>setTimeout(resolve,450))
   ]);
   const results=[snapshot?'ok':'failed',...(personal||[])];
   if(results.every(s=>s==='ok')){
    phase='done';message=personal?'Synced':'Game data refreshed · PC not linked';
   }else if(results.includes('deferred')&&!results.includes('failed')){
    message='Edits pending · Sync will retry';
   }else if(results.includes('ok'))message='Partially synced · Try again';
  }catch{ /* Keep the last readings available offline. */ }
  finally{
   running=false;handle.disabled=false;
   show(phase,message,bottom);
   hide=setTimeout(()=>{notice.hidden=true},phase==='done'?1900:3200);
  }
 }
 handle.addEventListener('click',()=>refresh(true));
 window.addEventListener('xian-phone-refresh',()=>refresh());
 function cancel(){
  if(drag?.active)notice.hidden=true;
  drag=null;
 }
 function blocked(target){
  if(target.closest('input,textarea,select,[contenteditable=true],canvas,#ask-xian,.at-map-stage,.rr-tabs,[draggable=true],[role=slider]'))return true;
  if(document.querySelector('dialog[open],.mobile-banner-editing,.mobile-layout-editor,.mobile-menu-editor,.phone-note-held'))return true;
  for(const n of document.querySelectorAll('[role=dialog]'))if(n.getClientRects().length)return true;
  for(let n=target;n&&n!==app;n=n.parentElement){
   if(n.scrollHeight>n.clientHeight+1&&/auto|scroll/.test(getComputedStyle(n).overflowY))return true;
  }
  return false;
 }
 document.addEventListener('touchstart',e=>{
  cancel();
  if(running||e.touches.length!==1||!app.contains(e.target))return;
  const bottom=handle.contains(e.target);
  if((!bottom&&scrollY>1)||blocked(e.target))return;
  const t=e.touches[0];
  drag={x:t.clientX,y:t.clientY,bottom,threshold:bottom?46:74};
 },{passive:true});
 document.addEventListener('touchmove',e=>{
  if(!drag)return;
  if(e.touches.length!==1||e.defaultPrevented||!e.cancelable)return cancel();
  const t=e.touches[0],dy=t.clientY-drag.y,dx=Math.abs(t.clientX-drag.x);
  if(!drag.active){
   if(Math.max(dx,Math.abs(dy))<6)return;
   if(dy<=dx*1.35||(!drag.bottom&&scrollY>1)||blocked(e.target))return cancel();
   drag.active=true;
  }
  e.preventDefault();
  drag.ready=dy>=drag.threshold;
  show('pull',drag.ready?'Release to sync':'Pull to sync',drag.bottom,Math.max(0,Math.min(1,dy/drag.threshold)));
 },{passive:false});
 document.addEventListener('touchend',e=>{
  if(!drag?.ready||e.touches.length)return cancel();
  refresh(drag.bottom);
 });
 document.addEventListener('touchcancel',cancel);
 document.addEventListener('visibilitychange',cancel);
 window.addEventListener('hashchange',()=>{cancel();fit()});
})();
