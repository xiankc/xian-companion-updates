// Main-character readings share the checklist's per-character cache and native updates.
window.XianHomeKeys=(()=>{
 'use strict';
 const cubeCache='xian-checklist-1316-elyos-XIAN-cube-v1',resourceCache='xian-checklist-1316-elyos-XIAN-resources-v1';
 function read(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
 const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=100000;
 let cube=read(cubeCache),shugo=read(resourceCache)?.[1],otherCharacter=false,altShugo=null;
 function accept(m){
  if(!m)return;
  if(m.type==='game-status'){
   otherCharacter=m.running&&m.main===false;
   if(otherCharacter){altShugo={count:m.keys,extra:m.extra,at:m.observedAt};return}
   if(m.running&&count(m.keys)&&count(m.extra)&&m.observedAt>0&&m.observedAt>=(shugo?.at||0))
    shugo={count:m.keys,extra:m.extra,at:m.observedAt};
  }else if(m.type==='hidden-cubes'||m.type==='checklist'){
   if(m.main!==true)return;
   const keys=m.type==='hidden-cubes'?m.keys:m.cubeKeys;
   if(m.inventoryAt>0&&m.inventoryAt>=Math.max(cube?.at||0,cube?.uncertainAt||0)){
    if(count(keys))cube={keys,at:m.inventoryAt,partial:!!(m.partialKeys??m.partial)};
    else if(cube&&m.discardSavedKeys)cube={...cube,uncertain:true,uncertainAt:m.inventoryAt};
   }
   const t=m.tickets?.[1];
   if(t&&count(t.count)&&count(t.extra)&&t.at>0&&t.at>=(shugo?.at||0))shugo=t;
  }
 }
 const shugoCap=21;
 const day=86400000,resetOffset=7*3600000;
 function projectShugo(t,now=Date.now()){
  if(!count(t?.count)||!count(t.extra)||!Number.isFinite(t.at)||t.at<=0||t.at>now+2000)return null;
  const resets=Math.floor((now-resetOffset)/day)-Math.floor((t.at-resetOffset)/day);
  if(resets<=0)return t;
  // The daily refill only applies to base keys. Never reduce a confirmed balance.
  return {...t,count:Math.max(t.count,Math.min(shugoCap,t.count+3*resets)),estimated:true};
 }
 function currentShugo(now){return projectShugo(otherCharacter?altShugo:shugo,now)}
 function eligible(now){const t=currentShugo(now);return !!t&&(t.count>0||t.extra>0)}
 // Use the in-game base (+bonus) / maximum format on Home and every checklist tab.
 function renderShugo(target,t){
  if(!target)return;
  if(!t){if(target.textContent!=='—')target.textContent='—';return}
  const bonus=t.extra>0?' (+'+t.extra+')':'',limit=' / '+shugoCap;
  if(target.textContent===t.count+bonus+limit)return;
  target.textContent=String(t.count);
  if(bonus){
   const extra=document.createElement('span');extra.className='shugo-bonus';extra.textContent=bonus;
   target.append(extra);
  }
  target.append(limit);
 }
 function render(){
  const show=(id,text)=>{const n=document.getElementById(id);if(n&&n.textContent!==text)n.textContent=text};
  show('home-cube-count',count(cube?.keys)?String(cube.keys):'—');
  show('home-cube-detail',!count(cube?.keys)?'Awaiting XIAN’s inventory':cube.uncertain||cube.partial?'Last known · total unconfirmed':'Regular cube · 1 key · Large cube · 5 keys');
  const t=projectShugo(shugo);
  renderShugo(document.getElementById('home-shugo-count'),t);
  show('home-shugo-detail',t?.estimated?'Estimated after daily reset':t?(t.extra?'Base + extra reward keys':'Festival reward keys'):'Awaiting XIAN’s tickets');
 }
 window.chrome?.webview?.addEventListener('message',({data:m})=>{
  if(m?.type==='game-status'||m?.type==='hidden-cubes'||m?.type==='checklist'){accept(m);render()}
 });
 function onReset(){
  render();
  window.setTimeout?.(onReset,day-((Date.now()-resetOffset)%day));
 }
 // Read-only server snapshot (website and phone). Only newer readings replace what is shown.
 function acceptSynced(s){
  if(s?.character!=='XIAN'||String(s.serverId)!=='1316'||s.region!=='eu')return;
  const inv=s.inventory,at=Date.parse(inv?.observedAt);
  if(count(inv?.cubeKeys)&&at>Math.max(cube?.at||0,cube?.uncertainAt||0))cube={keys:inv.cubeKeys,at,partial:!!inv.partial};
  const t=s.tickets?.shugo,tAt=Date.parse(t?.observedAt);
  if(count(t?.count)&&count(t.bonus)&&tAt>(shugo?.at||0))shugo={count:t.count,extra:t.bonus,at:tAt};
  render();
 }
 document.addEventListener?.('visibilitychange',render);
 onReset();return {eligible,currentShugo,projectShugo,renderShugo,acceptSynced};
})();
