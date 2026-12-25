(function(root){
 'use strict';
 const ids=['eternal-gartua','silent-dartan','soul-ruler-kashapa','high-commander-lagta'];
 const seasonBoundary=Date.parse('2026-12-16T07:00:00Z'); // Existing season-2 dashboard boundary; update from verified season data.
 // Game grades are one-based, ordered from Supreme Commander to Trainee.
 const rankNames=["Supreme Commander","Commander","Marshal","General","5-Star Officer","4-Star Officer","3-Star Officer","2-Star Officer","1-Star Officer","First-Class Soldier","Second-Class Soldier","Third-Class Soldier","Fourth-Class Soldier","Fifth-Class Soldier","Sixth-Class Soldier","Seventh-Class Soldier","Eighth-Class Soldier","Ninth-Class Soldier","Trainee"];
 function rankForGrade(id){
  const name=Number.isInteger(id)&&rankNames[id-1];
  return name?{name,image:'assets/icons/abyss-'+name.toLowerCase().replaceAll(' ','-')+'.webp'}:null;
 }
 function time(value,now){const at=Date.parse(value||'');return Number.isFinite(at)&&at<=now+300000?at:null;}
 function abyss(value,now=Date.now()){
  if(!value||value.source!=='npcap'||value.playerClass!=='Ranger'||![2,4].includes(value.scope))return null;
  const at=time(value.observedAt,now);if(at===null)return null;
  for(const [key,min,max] of [['rank',0,1e6],['kills',0,1e9],['deaths',0,1e9],['assists',0,1e9],['points',0,1e15],['gradeId',0,100]])
   if(!Number.isSafeInteger(value[key])||value[key]<min||value[key]>max)return null;
  if(value.rank===0&&value.gradeId!==19)return null;
  return {...value,at,expired:now>=seasonBoundary&&at<seasonBoundary};
 }
 function bosses(value,now=Date.now()){
  if(!value||value.source!=='npcap'||value.mapId!==1010||!Array.isArray(value.entries)||value.entries.length!==4)return null;
  const at=time(value.observedAt,now);if(at===null)return null;
  const seen=new Set();
  for(const e of value.entries){
   if(!e||!ids.includes(e.bossId)||seen.has(e.bossId)||typeof e.alive!=='boolean'||!Object.hasOwn(e,'respawnAtMs'))return null;
   const t=e.respawnAtMs;if(t!==null&&(!Number.isSafeInteger(t)||t<1600000000000||t>2600000000000||e.alive))return null;
   seen.add(e.bossId);
  }
  return {...value,at};
 }
 function bossSpawn(spec,reading,lastKillAt,now=Date.now()){
  const b=bosses(reading,now),e=b?.entries.find(e=>e.bossId===spec.id);
  // A newer manual observation wins. Old map readings do not claim continuing server surveillance.
  if(!e||now-b.at>86400000||lastKillAt>b.at)return null;
  const startAt=e.alive?b.at:e.respawnAtMs,remaining=startAt===null?null:Math.max(0,startAt-now);
  return {...spec,kind:'boss',manual:true,lastKillAt,startAt,start:startAt===null?null:new Date(startAt),remaining,
   active:startAt!==null&&startAt<=now,soon:remaining!==null&&remaining>0&&remaining<=300000,
   near:remaining!==null&&remaining>0&&remaining<=600000,pending:startAt===null,fromMap:true,observedAt:b.at,
   aliveAtReading:e.alive};
 }
 function renderAbyss(value,now=Date.now(),doc=root.document){
  const a=abyss(value,now),panel=doc?.querySelector('.hero-rank-data');if(!a||!panel)return;
  const block=panel.querySelector('.hero-abyss'),stats=panel.querySelector('.hero-abyss-stats');
  // Recreate fixed markup to also restore the panel after a season reset.
  block.replaceChildren();stats.replaceChildren();
  const info=doc.createElement('div'),name=doc.createElement('b'),rank=doc.createElement('span');
  const grade=rankForGrade(a.gradeId);
  panel.dataset.abyssGrade=!a.expired&&grade?String(a.gradeId):'';
  name.textContent=a.expired?'Awaiting new season ranking':grade?.name||'Rank unavailable';
  rank.textContent=a.expired?'Previous season archived':a.rank?'RANGER #'+a.rank.toLocaleString('en-US'):'RANGER';info.append(name,rank);block.append(info);
  if(!a.expired&&grade){const icon=doc.createElement('img');icon.src=grade.image;icon.width=42;icon.height=42;icon.alt='';block.append(icon);}
  if(!a.expired){
   const fmt=n=>n.toLocaleString('en-US');
   for(const [label,text] of [['KDA:',`${fmt(a.kills)} / ${fmt(a.deaths)} / ${fmt(a.assists)}`],['RANK POINTS:',fmt(a.points)]]){
    const row=doc.createElement('span'),v=doc.createElement('b');row.append(doc.createTextNode(label+' '));v.textContent=text;row.append(v);stats.append(row);
   }
  }
  panel.title='Saved own Ranger reading · '+new Date(a.at).toLocaleString()+' · Npcap'+(now-a.at>86400000?' · outdated':'');
  panel.dataset.rankObservedAt=String(a.at);delete panel.dataset.rankExpired;
  const source=panel.querySelector('.hero-rank-source');
  if(source&&!a.expired){source.textContent='';source.hidden=true;}
 }
 const api={rankForGrade,abyss,bosses,bossSpawn,renderAbyss,seasonBoundary};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 root.XianGameState=api;
})(typeof window==='undefined'?globalThis:window);
