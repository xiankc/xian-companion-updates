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
 // Only pages that actually consume a reading or a paired content store.
 function mode(){
  switch(location.hash){
   case '':case '#overview':case '#checklist':return 'companion';
   case '#character':return 'profile';
   case '#event-timers':case '#desktop-events':case '#desktop-bosses':case '#field-bosses':return 'timers';
   case '#progress':case '#pets':case '#notes':case '#guides':return document.documentElement.classList.contains('mobile-pc-linked')?'content':null;
   default:return null;
  }
 }
 const space=document.createElement('div');space.className='phone-pull-space';
 app.append(handle);app.before(space);space.append(notice);
 function fit(){
  handle.hidden=['','#overview','#character','#checklist','#guides','#progress','#pets'].includes(location.hash)||!mode()||main.getBoundingClientRect().height<innerHeight;
 }
 new ResizeObserver(fit).observe(main);
 new MutationObserver(fit).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 window.addEventListener('resize',fit);fit();

 let drag=null,running=false,hide,lastScroll=-Infinity;
 window.addEventListener('scroll',()=>{lastScroll=performance.now()},{passive:true});
 function dismiss(){
  clearTimeout(hide);
  notice.hidden=true;handle.classList.remove('showing-status');space.classList.remove('dragging');
  space.style.height='0px';
  document.documentElement.classList.remove('phone-pulling');
 }
 function show(phase,text,bottom,progress=1){
  clearTimeout(hide);
  notice.dataset.phase=phase;
  handle.classList.toggle('showing-status',bottom);
  notice.classList.toggle('at-bottom',bottom);
  notice.style.setProperty('--pull',progress);
  space.classList.toggle('dragging',phase==='pull');
  if(!bottom){
   document.documentElement.classList.add('phone-pulling');
   space.style.height=(phase==='pull'?Math.min(94,progress*76):60)+'px';
  }
  if(notice.lastChild.textContent!==text)notice.lastChild.textContent=text;
  notice.hidden=false;
 }
 async function refresh(bottom=false){
  const kind=mode(),page=location.hash;
  if(running||!kind)return;
  drag=null;running=true;handle.disabled=true;
  const profile=kind==='profile',character=profile?(window.XianArmoryPage?.character()||'XIAN'):null;
  show('busy',profile?'Syncing '+character+' · NCSOFT…':'Syncing…',bottom);
  let message='Sync unavailable',phase='warning';
  try{
   const [snapshot,personal,extra]=await Promise.all([
    kind==='content'?null:window.XianRefreshSnapshot().catch(()=>false),
    kind==='timers'?null:window.XianRefreshPrivate(kind==='content').catch(()=>['failed']),
    profile?window.XianArmoryPage.refresh().catch(()=>false):kind==='timers'?window.XianRefreshTimers().catch(()=>false):null,
    new Promise(resolve=>setTimeout(resolve,950))
   ]);
   const results=[...(personal||[])];
   if(snapshot!==null)results.push(snapshot?'ok':'failed');
   if(profile||kind==='timers')results.push(extra?'ok':'failed');
   if(page==='#progress'&&results.every(s=>s==='ok')&&!window.XianContent?.profile()?.odyle)message='No stock received · Open XIAN on your PC';
   else if(results.includes('no-pets'))message='No collection received · Open Pets on your PC';
   else if(profile&&!extra)message='NCSOFT unavailable · Saved profile kept';
   else if(results.length&&results.every(s=>s==='ok')){
    phase='done';message=profile?character+' · Profile refreshed':!personal&&kind==='companion'?'Game data refreshed · PC not linked':'Synced';
   }else if(results.includes('deferred')&&!results.includes('failed')){
    message='Edits pending · Sync will retry';
   }else if(results.includes('ok'))message='Partially synced · Try again';
  }catch{ /* Keep the last readings available offline. */ }
  finally{
   running=false;handle.disabled=false;
   if(page!==location.hash||document.hidden||notice.hidden) dismiss();
   else{
    show(phase,message,bottom);
    hide=setTimeout(dismiss,phase==='done'?1000:2400);
   }
  }
 }
 handle.addEventListener('click',()=>refresh(true));
 window.addEventListener('xian-phone-refresh',()=>refresh(scrollY>1));
 function cancel(){
  if(drag?.active)dismiss();
  drag=null;
 }
 function blocked(target){
  if(target.closest('input,textarea,select,[contenteditable=true],canvas,#guides .gd-nav,.mobile-guide-bar,#ask-xian,.at-map-stage,.rr-tabs,[draggable=true],[role=slider]'))return true;
  if(document.querySelector('dialog[open],.mobile-banner-editing,.mobile-layout-editor,.mobile-menu-editor,.phone-note-held'))return true;
  for(const n of document.querySelectorAll('[role=dialog]'))if(n.getClientRects().length)return true;
  for(let n=target;n&&n!==app;n=n.parentElement){
   if(n.scrollHeight>n.clientHeight+1&&/auto|scroll/.test(getComputedStyle(n).overflowY))return true;
  }
  return false;
 }
 document.addEventListener('touchstart',e=>{
  cancel();
  if(!mode()||running||e.touches.length!==1||!app.contains(e.target))return;
  const bottom=handle.contains(e.target);
  if(blocked(e.target))return;
  if(!bottom&&(scrollY>0||performance.now()-lastScroll<320||space.offsetHeight>0))return;
  const t=e.touches[0];
  drag={x:t.clientX,y:t.clientY,bottom,threshold:bottom?50:132};
 },{passive:true});
 document.addEventListener('touchmove',e=>{
  if(!drag)return;
  if(e.touches.length!==1||e.defaultPrevented||!e.cancelable)return cancel();
  const t=e.touches[0],dy=t.clientY-drag.y,dx=Math.abs(t.clientX-drag.x);
  if(!drag.active){
   if(Math.max(dx,Math.abs(dy))<5)return;
   if(dy<=dx*1.65||(!drag.bottom&&scrollY>1)||blocked(e.target))return cancel();
   drag.active=true;
  }
  e.preventDefault();
  if(!drag.bottom&&dy<18){drag.ready=false;dismiss();return}
  drag.ready=dy>=drag.threshold;
  show('pull',drag.ready?'Release to sync':'Pull to sync',drag.bottom,Math.max(0,Math.min(1.2,dy/drag.threshold)));
 },{passive:false});
 document.addEventListener('touchend',e=>{
  if(!drag?.ready||e.touches.length)return cancel();
  refresh(drag.bottom);
 });
 document.addEventListener('touchcancel',cancel);
 document.addEventListener('visibilitychange',()=>{cancel();dismiss()});
 window.addEventListener('hashchange',()=>{cancel();dismiss();fit()});
})();
