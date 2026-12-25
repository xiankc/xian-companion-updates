// Hidden Cube Keys belong to XIAN. Shugo keys are shared across this roster.
window.XianHomeKeys=(()=>{
 'use strict';
 const cubeCache='xian-checklist-1316-elyos-XIAN-cube-v1',resourceCache='xian-checklist-1316-elyos-XIAN-resources-v1';
 function read(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
 const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=100000;
 let cube=read(cubeCache),shugo=read(resourceCache)?.[1],altShugo=null;
 function accept(m){
  if(!m)return;
  if(m.type==='game-status'){
   const t={count:m.keys,extra:m.extra,at:m.observedAt};
   if(!m.running||!validShugo(t,Date.now()))return;
   if(m.main===false){
    if(t.at>=(altShugo?.at||0))altShugo=t;
   }else if(t.at>=(shugo?.at||0))shugo=t;
  }else if(m.type==='hidden-cubes'||m.type==='checklist'){
   if(m.main!==true)return;
   const keys=m.type==='hidden-cubes'?m.keys:m.cubeKeys;
   if(m.inventoryAt>0&&m.inventoryAt>=Math.max(cube?.at||0,cube?.uncertainAt||0)){
    if(count(keys))cube={keys,at:m.inventoryAt,partial:!!(m.partialKeys??m.partial)};
    else if(cube&&m.discardSavedKeys)cube={...cube,uncertain:true,uncertainAt:m.inventoryAt};
   }
   const t=m.tickets?.[1];
   if(validShugo(t,Date.now())&&t.at>=(shugo?.at||0))shugo=t;
  }
 }
 const shugoCap=21;
 const day=86400000,resetOffset=7*3600000;
 function validShugo(t,now){
  return count(t?.count)&&count(t.extra)&&Number.isSafeInteger(t.at)&&t.at>0&&t.at<=now+2000;
 }
 function projectShugo(t,now=Date.now()){
  if(!validShugo(t,now))return null;
  const resets=Math.floor((now-resetOffset)/day)-Math.floor((t.at-resetOffset)/day);
  if(resets<=0)return t;
  const cutover=Date.UTC(2026,11,16,7);
  const seasonTwo=Math.max(0,Math.min(resets,1+Math.floor((now-cutover)/day)));
  // The daily refill only applies to base keys. Never reduce a confirmed balance.
  return {...t,count:Math.max(t.count,Math.min(shugoCap,t.count+3*resets-seasonTwo)),estimated:true};
 }
 // Only compare original observations. An offline character's refill is not a new reading.
 function currentShugo(now=Date.now(),mainReading){
  const roster=window.XianRoster;
  const readings=[mainReading,shugo,altShugo];
  for(const name of roster?.names()||[])readings.push(roster.member(name)?.values?.['ticket-1']);
  let best=null;
  for(const t of readings){
   if(!t||t.estimated||best&&best.at>=t.at)continue;
   if(validShugo(t,now))best=t;
  }
  return projectShugo(best,now);
 }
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
  const t=currentShugo();
  renderShugo(document.getElementById('home-shugo-count'),t);
  show('home-shugo-detail',t?(t.extra?'Base + extra reward keys':'Festival reward keys'):'Awaiting XIAN’s tickets');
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
  const reading={count:t?.count,extra:t?.bonus,at:tAt};
  if(validShugo(reading,Date.now())&&tAt>(shugo?.at||0))shugo=reading;
  render();
 }
 window.addEventListener?.('xian-roster',render);
 document.addEventListener?.('visibilitychange',render);
 onReset();return {eligible,currentShugo,projectShugo,renderShugo,acceptSynced};
})();
