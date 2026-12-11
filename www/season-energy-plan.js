// Weekly EU plan. Start balances are before the first top-up; each reset is included once.
(function(root){
 'use strict';
 const week=7*86400000,tick=3*3600000;
 function forecast({firstReset,deadline,basicStart,chargedStart,basicCap,chargedCap,target,items,itemEnergy,claimCost,claimsPerRun,bonusByReset={}}){
  let basic=Math.min(basicCap,basicStart),charged=Math.min(chargedCap,chargedStart);
  const weeks=[];
  for(let at=Math.max(firstReset,deadline-20*week);at<deadline;at+=week){
   const bonus=bonusByReset[at]||0;
   weeks.push({at,end:Math.min(at+week,deadline),items,bonus,supply:items*itemEnergy+bonus});
  }
  let futureSupply=weeks.reduce((sum,w)=>sum+w.supply,0);
  for(const w of weeks){
   futureSupply-=w.supply;
   w.final=w===weeks.at(-1);
   const keepCharged=Math.max(0,target-futureSupply);
   // Credit top-ups in batches as room opens. Only the balance carried forward is capped.
   let pool=charged+w.supply;
   w.claims=0;w.basicSpent=0;w.chargedSpent=0;
   const ticks=Math.floor((w.end-w.at)/tick);
   for(let i=0;i<ticks;i++){
    if(!w.final&&claimCost<=basicCap+chargedCap){
     const count=Math.floor((basic+Math.max(0,pool-keepCharged))/claimCost);
     const spent=count*claimCost,fromBasic=Math.min(basic,spent);
     basic-=fromBasic;pool-=spent-fromBasic;
     w.claims+=count;w.basicSpent+=fromBasic;w.chargedSpent+=spent-fromBasic;
    }
    basic=Math.min(basicCap,basic+15);
   }
   charged=Math.min(chargedCap,pool);
   w.excess=Math.max(0,pool-chargedCap);
   w.basic=basic;w.charged=charged;
   w.runs=Math.ceil(w.claims/claimsPerRun);w.lastClaims=w.claims%claimsPerRun;
  }
  return {weeks,stopAt:weeks.at(-1)?.at??null,basic,charged};
 }
 function phase(now,start,stop,end){
  if(now>=end)return 'finished';
  if(stop===null)return 'unscheduled';
  if(now>=stop)return 'reserve';
  return now>=start?'runs':'normal';
 }
 const api={forecast,phase};root.XianSeasonPlan=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
