(function(root){
 'use strict';
 const DAY=86400000,HOUR=3600000;
 // Global client-table clock: 16:00 KST / 07:00 UTC, matching existing dashboard resets.
 // Forecasts are estimates; an observed game value always replaces the baseline.
 const rules=Object.freeze({
  nightmare:Object.freeze({cap:14,refill:2,cycle:'daily',extraCap:30,label:'Nightmare',refillLabel:'+2 daily · standard cap 14'}),
  daily:Object.freeze({cap:14,refill:14,cycle:'weekly',extraCap:30,label:'Growth Dungeon',refillLabel:'Refills to 14 on Wednesday · shared per server'}),
  ascension:Object.freeze({cap:3,refill:3,cycle:'weekly',extraCap:30,label:'Ascension Trial',refillLabel:'Refills to 3 on Wednesday · shared per server'})
 });
 function valid(entry){
  if(!entry||!Number.isFinite(Date.parse(entry.observedAt)))return false;
  if(entry.count===null&&entry.bonus===null)return true;
  return [entry.count,entry.bonus].every(v=>Number.isInteger(v)&&v>=0&&v<=100000);
 }
 function project(key,entry,now=Date.now()){
  const rule=rules[key];
  if(!rule||!valid(entry))return null;
  const observed=Date.parse(entry.observedAt);
  if(entry.count===null)return {count:null,bonus:null,cap:rule.cap,estimated:false};
  const observedDay=Math.floor((observed-7*HOUR)/DAY),currentDay=Math.floor((now-7*HOUR)/DAY);
  let count=entry.count;
  if(currentDay>observedDay){
   if(rule.cycle==='daily')count=Math.min(rule.cap,count+(currentDay-observedDay)*rule.refill);
   // Unix day zero is Thursday; day 6 is Wednesday. Weekly entries reset to cap.
   else if(Math.floor((currentDay-6)/7)>Math.floor((observedDay-6)/7))count=key==='ascension'?Math.max(count,rule.cap):rule.cap;
  }
  return {count,bonus:entry.bonus,cap:rule.cap,estimated:count!==entry.count};
 }
 function merge(current,incoming){
  const next={...(current||{})};let changed=false;
  for(const key of Object.keys(rules)){
   const entry=incoming?.[key];
   if(!valid(entry))continue;
   const previous=next[key];
   if(previous&&Date.parse(previous.observedAt)>Date.parse(entry.observedAt))continue;
   const clean={count:entry.count,bonus:entry.bonus,observedAt:entry.observedAt,source:entry.source||'companion'};
   if(JSON.stringify(previous)!==JSON.stringify(clean)){next[key]=clean;changed=true;}
  }
  return {tickets:next,changed};
 }
 const api=Object.freeze({rules,valid,project,merge});
 root.XianTicketCounters=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis==='object'?globalThis:this);
