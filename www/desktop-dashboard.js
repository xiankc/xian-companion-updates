/* App-only Steam article renderer. Source text never becomes executable markup. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{root.XianAppNews=api;if(new URLSearchParams(location.search).get('desktop')==='1')root.renderSteamNewsBody=api.render}})(typeof window==='undefined'?globalThis:window,()=>{
 const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function url(value){try{const v=String(value).trim().replace(/^["']|["']$/g,'').replace(/\{STEAM_CLAN_IMAGE\}/gi,'https://clan.akamai.steamstatic.com/images');const u=new URL(v);return u.protocol==='https:'?u.href:null}catch{return null}}
 function image(value){const src=url(value);return src?'<figure class="news-reader-image"><img src="'+escape(src)+'" alt="" loading="lazy" referrerpolicy="no-referrer"></figure>':''}
 function sanitizeHtml(source){const doc=new DOMParser().parseFromString(source,'text/html');const allowed=new Set(['P','DIV','BR','H1','H2','H3','H4','STRONG','B','I','EM','U','S','UL','OL','LI','BLOCKQUOTE','PRE','CODE','HR','TABLE','THEAD','TBODY','TR','TH','TD']);function visit(n){if(n.nodeType===3)return escape(n.textContent);if(n.nodeType!==1)return '';if(['SCRIPT','STYLE','IFRAME','OBJECT','FORM'].includes(n.tagName))return '';if(n.tagName==='IMG')return image(n.getAttribute('src'));const children=[...n.childNodes].map(visit).join('');if(n.tagName==='A'){const href=url(n.getAttribute('href'));return href?'<a href="'+escape(href)+'" target="_blank" rel="noopener">'+children+'</a>':children}if(!allowed.has(n.tagName))return children;const tag=n.tagName.toLowerCase();return '<'+tag+'>'+children+(['BR','HR'].includes(n.tagName)?'':'</'+tag+'>')}return [...doc.body.childNodes].map(visit).join('')}
 function render(source,fallback=''){
 let raw=String(source||fallback||'No full article text was supplied.').replace(/\r/g,''),html;
 if(typeof DOMParser!=='undefined'&&/<(?:p|div|table|img|h[1-4])\b/i.test(raw))html=sanitizeHtml(raw);
 else{const embeds=[];const token=value=>{const id='XIANEMBEDTOKEN'+embeds.length+'END';embeds.push([id,value]);return id};
 raw=raw.replace(/\[img([^\]]*)\]([\s\S]*?)\[\/img\]/gi,(_,attrs,body)=>{const src=attrs.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1]||attrs.match(/\bsrc\s*=\s*([^\s]+)/i)?.[1]||body||attrs.replace(/^=/,'');return token(image(src))});
 raw=raw.replace(/\[url(?:=([^\]]+))?\]([\s\S]*?)\[\/url\]/gi,(_,href,label)=>{const h=url(href||label);return token(h?'<a href="'+escape(h)+'" target="_blank" rel="noopener">'+escape(label)+'</a>':escape(label))});
 raw=raw.replace(/\[previewyoutube=([a-z0-9_-]{11})(?:;[^\]]*)?\]([\s\S]*?)\[\/previewyoutube\]/gi,(_,id,label)=>token('<a class="news-reader-video" href="https://www.youtube.com/watch?v='+id+'" target="_blank" rel="noopener"><img src="https://img.youtube.com/vi/'+id+'/hqdefault.jpg" alt="" loading="lazy"><span>'+escape(label||'Watch video')+'</span></a>'));
 html=escape(raw);const tags={h1:'h2',h2:'h3',h3:'h4',b:'strong',i:'em',u:'u',strike:'s',quote:'blockquote',code:'pre',list:'ul',olist:'ol',table:'table',tr:'tr',th:'th',td:'td'};
 html=html.replace(/\[(\/?)(h[1-3]|b|i|u|strike|quote|code|list|olist|table|tr|th|td)(?:\s[^\]]*)?\]/gi,(_,close,tag)=>'<'+close+tags[tag.toLowerCase()]+'>').replace(/\[\*\]/g,'<li>').replace(/\[hr\]/gi,'<hr>').replace(/\[\/?p\]/gi,'<br>').replace(/\[\/?(?:center|noparse)\]/gi,'').replace(/\n/g,'<br>');
 for(const [id,value]of embeds)html=html.split(id).join(value);
 html=html.replace(/\[\/?carousel\]/gi,'').replace(/(<\/?(?:table|thead|tbody|tr)[^>]*>)(?:\s*<br>)+/gi,'$1');}
 html=html.replace(/<table>/gi,'<div class="news-table-wrap" tabindex="0" aria-label="Article table"><table>').replace(/<\/table>/gi,'</table></div>');
 return '<div class="steam-news-body">'+html+'</div>';
 }
 function summary(source){return String(source||'').replace(/\[img\b[^\]]*\][\s\S]*?\[\/img\]/gi,' ').replace(/\[(?:img|url|carousel)[^\]]*$/gi,' ').replace(/\[\/?(?:p|b|i|u|h[1-6]|list|olist|\*|quote|code|carousel|img|url|table|tr|th|td)(?:[=\s][^\]]*)?\]/gi,' ').replace(/\s+/g,' ').trim()}
 return{render,url,summary};
});

/* Extract data from the public upgrade pages without executing remote markup or script. */
window.XianRangerRankings = (() => {
  'use strict';
  const path='/c/eu/bakarma/XIAN/upgrades';
  const finite=(v,max=Infinity)=>Number.isFinite(v)&&v>=0&&v<=max;
  const text=v=>typeof v==='string'&&v.length>0&&v.length<=180&&!v.startsWith('$');
  const list=(v,test)=>Array.isArray(v)&&v.length<=100&&v.every(test);
  function requireData(ok){if(!ok)throw Error('Unsupported Ranger reference')}
  function line(v){
    return v&&text(v.name)&&['stat','skill'].includes(v.kind)&&text(v.status)&&finite(v.share,100)&&
      (v.rank===null||Number.isInteger(v.rank)&&v.rank>0);
  }
  function piece(v){
    return v&&text(v.name)&&text(v.tier)&&Number.isInteger(v.capacity)&&v.capacity>0&&v.capacity<=16&&
      list(v.lines,l=>line(l)&&text(l.standing)&&text(String(l.value??'')))&&v.lines.length===v.capacity&&
      finite(v.score,100)&&finite(v.projected,100)&&finite(v.perSync)&&['sync','solid'].includes(v.verdict)&&
      list(v.replace,text)&&list(v.steps,n=>finite(n,100))&&list(v.swaps,s=>text(s.line)&&text(s.target))&&
      (v.verdict==='sync'?Number.isInteger(v.syncs)&&v.syncs>0&&v.sync&&finite(v.sync.chanceUseful,1)&&
        list(v.sync.targets,t=>line(t)&&finite(t.chance,1))&&v.sync.targets.length>0:v.sync===null);
  }
  function card(v){
    const skill=t=>t&&text(t.name)&&finite(t.share,100);
    return v&&text(v.partName)&&finite(v.enchant,100)&&['meta','keep','craft','unique','enchant'].includes(v.verdict)&&
      list(v.lines,t=>skill(t)&&Number.isInteger(t.level)&&finite(t.level,100)&&finite(t.levelMax,100))&&
      list(v.best,skill)&&v.lines.length>0&&v.best.length>0&&(v.beats==null||finite(v.beats,1));
  }
  // A new optional slot must not invalidate the other equipment or the previous cache.
  const optional=(group,key)=>group==='pieces'?key==='Bracelet1':key==='Arcana6';
  function validate(mode,baseline){
    for(const [group,test] of [['pieces',piece],['cards',card]]){
      const slots=Object.keys(baseline[group]);
      requireData(mode?.[group]&&slots.every(key=>Object.hasOwn(mode[group],key))&&
        Object.keys(mode[group]).every(key=>(slots.includes(key)||optional(group,key))&&test(mode[group][key])));
    }
    return mode;
  }
  function sourceGroups(html){
    requireData(typeof html==='string'&&html.length<=1024*1024);
    const prefix='self.__next_f.push([1,',end='])</script>',chunks=[];
    let start=0;
    while((start=html.indexOf(prefix,start))>=0){
      start+=prefix.length;
      const stop=html.indexOf(end,start);requireData(stop>=start);
      const chunk=JSON.parse(html.slice(start,stop));requireData(typeof chunk==='string');
      chunks.push(chunk);start=stop+end.length;
    }
    const groups=[];
    function visit(value,record){
      if(!Array.isArray(value))return;
      if(value[0]==='$'){
        const props=value[3];
        if(Array.isArray(props?.pieces))groups.push({props,record});
        else visit(props?.children,record);
      }else for(const child of value)visit(child,record);
    }
    for(const row of chunks.join('').split('\n')){
      if(!row.includes('"pieces":['))continue;
      const colon=row.indexOf(':');
      if(/^[a-f\d]+$/i.test(row.slice(0,colon))&&row[colon+1]==='[')
        visit(JSON.parse(row.slice(colon+1)),row.slice(0,colon));
    }
    return groups;
  }
  function parse(html,mode,baseline,gear){
    const groups=sourceGroups(html);
    const equipment=groups.filter(({props:p})=>p.className==='Ranger'&&p.meta?.mode===mode&&p.meta.pveHref===path&&p.meta.pvpHref===path+'?meta=pvp');
    const arcana=groups.filter(({props:p})=>p.classPlural==='Rangers'&&p.pvp===(mode==='pvp'));
    requireData(equipment.length===1&&arcana.length===1);
    const data={pieces:{},cards:{}};
    for(const [group,source] of [['pieces',equipment[0]],['cards',arcana[0]]]){
      const rows=source.props.pieces;
      for(const row of rows){
        const key=row.key;requireData(text(key)&&(Object.hasOwn(baseline[group],key)||optional(group,key))&&!Object.hasOwn(data[group],key)&&text(row.name));
        const match=gear.find(g=>g.slotPosName===key&&g.name===row.name&&g.icon===row.icon);
        const item={...row.check,id:match?.id??null};
        if(group==='pieces'){
          let tier=row.tier;
          if(typeof tier==='string'){
            const parts=tier.split(':');
            requireData(parts[0]==='$'+source.record&&parts.at(-3)==='pieces'&&/^\d+$/.test(parts.at(-2))&&parts.at(-1)==='tier');
            tier=rows[Number(parts.at(-2))]?.tier;
          }
          item.tier=tier?.label;item.name=row.name;
        }else item.enchant=row.enchantLevel;
        data[group][key]=item;
      }
    }
    return validate(data,baseline);
  }
  // Match labels across NC and the two ranking sources. Keep "Attack" and
  // "Attack increase", and identically named skills and stats, distinct.
  const keyOf=name=>name.normalize('NFKC').toLowerCase().replace(/[‐‑‒–—−-]/g,' ').replace(/[’‘]/g,"'").trim().replace(/\s+/g,' ');
  const lineKey=line=>line.kind+'|'+keyOf(line.name);
  const sameName=(a,b)=>typeof a==='string'&&typeof b==='string'&&keyOf(a)===keyOf(b);
  const distinct=list=>new Set(list.map(lineKey)).size===list.length;
  const total=list=>list.reduce((sum,t)=>sum+t.chance,0);
  // Global weights (26 Nov 2026). Only retained rolls leave the draw pool.
  // A repeat of the discarded stat still consumes probability, but is never a gain.
  function targetOdds(pool,held,targets,maxSkills){
    if(!pool||!targets.length)return null;
    const weights=new Map(Object.entries(pool.weights).map(([name,value])=>[keyOf(name),value]));
    if(weights.size!==Object.keys(pool.weights).length)return null;
    const stats=held.filter(v=>v.kind==='stat'),skills=held.length-stats.length;
    const weightLeft=[...weights.values()].reduce((a,b)=>a+b,0)-stats.reduce((sum,v)=>sum+weights.get(keyOf(v.name)),0);
    if(!finite(weightLeft))return null;
    const skillsLeft=pool.skillCount-skills;
    const skillRate=skillsLeft>0&&skills<(maxSkills??Infinity)?pool.skillChance:0;
    const outcomes=targets.map(t=>({...t,chance:t.kind==='skill'?(skillsLeft>0?skillRate/skillsLeft:0):
      weightLeft>0?(1-skillRate)*weights.get(keyOf(t.name))/weightLeft:NaN}));
    if(outcomes.some(t=>!finite(t.chance,1)))return null;
    return outcomes.filter(t=>t.chance>0);
  }
  function assess(item,detail,ref,pool){
    const raw=[...(detail.subStats||[]).map(v=>({...v,kind:'stat'})),
      ...(detail.subSkills||[]).map(v=>({...v,kind:'skill',value:'+'+v.level}))];
    const valid=raw.every(v=>text(v.name));
    const catalogue=new Map([...(ref.sync?.targets||[]),...ref.lines].map(v=>[lineKey(v),v]));
    const sameItem=ref.id!=null&&item.id===ref.id;
    const lines=raw.map(v=>({...sameItem&&valid&&catalogue.get(lineKey(v)),...v,name:text(v.name)?v.name:'Unknown roll'}));
    const held=new Set(lines.map(lineKey)),unheld=t=>!held.has(lineKey(t));
    const signature=v=>JSON.stringify([lineKey(v),String(v.value).trim().replace(',','.')]);
    const original=ref.lines.map(signature).sort();
    const sameLineTypes=valid&&held.size===raw.length&&ref.lines.length===raw.length&&ref.lines.every(l=>held.has(lineKey(l)));
    const exact=sameItem&&sameLineTypes&&lines.map(signature).sort().every((v,i)=>v===original[i]);
    const ranked=[...catalogue.values()].filter(v=>Number.isInteger(v.rank)&&v.rank>0).sort((a,b)=>a.rank-b.rank);
    const top=ranked.filter(v=>v.rank<=ref.capacity);
    const completeTop=new Set(top.map(v=>v.rank)).size===ref.capacity;
    const publishedTargets=new Set((ref.sync?.targets||[]).map(lineKey));
    const missing=ranked.filter(v=>unheld(v)&&(v.rank<=ref.capacity||publishedTargets.has(lineKey(v))));
    // Only reuse source odds when they describe these exact types and distinct outcomes.
    const sync=ref.sync,replaceable=v=>ref.replace.some(n=>sameName(n,v.name));
    const cleanSync=sync&&distinct(sync.targets)&&sync.targets.every(t=>t.chance>0&&t.chance<=1)&&
      Math.abs(total(sync.targets)-sync.chanceUseful)<.0001&&ref.lines.filter(l=>sameName(l.name,sync.line)).length===1;
    if(pool&&sync){
      const retained=ref.lines.filter(l=>!sameName(l.name,sync.line));
      const check=targetOdds(pool,retained,sync.targets,detail.subSkillCountMax);
      if(!cleanSync||!check||check.length!==sync.targets.length||
        check.some((t,i)=>Math.abs(t.chance-sync.targets[i].chance)>.0001))pool=null;
    }
    const poolStats=new Set(Object.keys(pool?.weights||{}).map(keyOf));
    const unknownStat=lines.some(l=>l.kind==='stat'&&!catalogue.has(lineKey(l))&&!poolStats.has(keyOf(l.name)));
    const plans=[];
    const fixed=detail.subStatRandom===false||detail.subStatCount===0&&detail.subSkillCountMax===0;
    const problem=fixed?'Fixed effects':!sameItem?'Different item':!valid?'Unknown roll':!distinct(lines)?'Duplicate roll':
      raw.length!==ref.capacity?'Line count differs':!distinct(ref.lines)?'Ambiguous reference':unknownStat?'Unrecognized stat':null;
    if(!problem){
      for(const line of lines){
        if(line.added||line.standing==='best'||(line.rank!=null&&line.rank<=ref.capacity))continue;
        if(!(replaceable(line)||(!exact&&(line.standing==='off'||(completeTop&&line.rank==null)))))continue;
        const retainedSkills=lines.filter(l=>l!==line&&l.kind==='skill').length;
        const eligible=t=>unheld(t)&&(line.rank==null||t.rank<line.rank)&&
          (t.kind!=='skill'||retainedSkills<(detail.subSkillCountMax??Infinity));
        const published=sameLineTypes&&cleanSync&&sameName(sync.line,line.name);
        const options=published?sync.targets.filter(eligible):
          targetOdds(pool,lines.filter(v=>v!==line),missing.filter(eligible),detail.subSkillCountMax);
        if(!options?.length)continue;
        const chance=total(options);
        if(!(chance>0&&chance<=1+1e-8))continue;
        const gain=options.reduce((sum,t)=>sum+t.chance*(t.share-(line.share??0)),0);
        plans.push({line:line.name,key:lineKey(line),chance:Math.min(1,chance),gain,targets:options.slice().sort((a,b)=>a.rank-b.rank)});
      }
    }
    plans.sort((a,b)=>b.chance-a.chance||b.gain-a.gain||a.line.localeCompare(b.line));
    const uncertain=missing.length&&lines.some(l=>l.rank==null||l.rank>ref.capacity&&replaceable(l));
    const reason=problem||(!plans.length&&uncertain?'Unverified odds':null);
    return {...(exact?ref:{}),lines,exact,sameLineTypes,plans,needsReview:!!reason,reason,targets:problem?[]:missing,replace:plans.map(p=>p.line)};
  }
  // Secondary PvE check, KISK gear/upgrades and scoring, 17 Dec 2026.
  // A high-share stat is not a disposable roll just because skills rank above it.
  // The KISK comparison is a dated guide, never a second probability pool.
  function advise(item,detail,ref,pool,mode){
    const a=assess(item,detail,ref,pool);
    const has=(name,kind='stat')=>a.lines.some(l=>l.kind===kind&&sameName(l.name,name));
    const slot=item.slotPosName;
    if(mode==='pve'&&!a.needsReview){
      const good=l=>l.status==='best'||l.standing==='best'||l.share>=90;
      const protect=a.lines.filter(good);
      a.plans=a.plans.filter(p=>!protect.some(l=>lineKey(l)===p.key));
      if(/^Ring[12]$/.test(slot)&&has('Precision')&&has('Attack')&&a.lines.filter(l=>l.kind==='skill'&&l.share>=50).length===4){
        a.plans=[];a.note='Strong PvE combination. Keep the four skill bonuses, Attack and Precision.';
      }
      if(slot==='SubHand'&&['Multi-hit Chance','Might','Weapon Damage Boost','Combat Speed'].every(n=>has(n))){
        const plan=a.plans.find(p=>sameName(p.line,'Accuracy'));
        if(plan){
          const preferred=plan.targets.filter(t=>t.kind==='stat'&&['Damage Boost','Attack'].some(n=>sameName(t.name,n)));
          if(preferred.length===2){
            const other=plan.targets.filter(t=>!preferred.includes(t));
            if(other.length===1&&sameName(other[0].name,'Precision')){
              plan.also={target:other[0],combined:plan.chance};
              plan.targets=preferred;plan.chance=total(preferred);
              plan.gain=preferred.reduce((s,t)=>s+t.chance*t.share,0);
            }
          }
        }
      }
    }
    // A verified choice of line takes precedence over a slightly higher chance
    // of any improvement. Never reintroduce a plan filtered out above.
    if(a.sameLineTypes&&ref.sync){
      a.plans.sort((x,y)=>Number(sameName(y.line,ref.sync.line))-Number(sameName(x.line,ref.sync.line)));
    }
    a.replace=a.plans.map(p=>p.line);
    if(!a.plans.length){
      if(a.reason==='Fixed effects')a.note='This item has no editable rolls.';
      else if(a.reason==='Different item')a.note='No verified Sync pool for this item.';
      else if(a.reason==='Line count differs')a.note='Your item has '+a.lines.length+' lines. The reference has '+ref.capacity+'. Refresh the item before spending a Sync.';
      else if(a.reason==='Unrecognized stat')a.note='A stat is missing from this item’s verified roll pool. Refresh the roll list before spending a Sync.';
      else if(a.reason==='Unverified odds')a.note='The current lines differ from the ranked sample and their odds cannot be verified. Treat missing stats as ideas only.';
      else if(a.reason)a.note='This reading cannot identify each line uniquely. Refresh the equipped item before rerolling.';
      else if(!a.note)a.note=a.targets.length?'Your existing rolls are strong for this slot. No clear replacement. Alternatives are shown for comparison only.':'No higher priority roll is missing from this slot reference.';
    }
    return a;
  }


  function priorityOrder(a,b){
    return b.plans[0].chance-a.plans[0].chance||b.plans[0].gain-a.plans[0].gain;
  }
  return {parse,validate,assess,advise,priorityOrder};
})();

// Character and Build Advisor share the same saved profile. No new lookups.
// Sources, Global dates and recommendation limits: docs/ECLIPSE_STONES.md.
window.XianStonesData=(()=>{
  'use strict';
  const slots={
    1:'Main hand',2:'Off hand',3:'Helmet',4:'Shoulders',5:'Chest',6:'Pants',7:'Gloves',8:'Boots',19:'Cape',
    10:'Necklace',11:'Earring 1',12:'Earring 2',13:'Ring 1',14:'Ring 2',15:'Bracelet 1',16:'Bracelet 2'
  };
  const known={
    AmplifyAllDamage:'Damage Boost',AmplifyWeaponDamage:'Weapon Damage Boost',
    AmplifyCriticalDamage:'Critical Damage Boost',WeaponFixingDamage:'Attack',
    Critical:'Critical Hit',Accuracy:'Accuracy Bonus',CriticalResist:'Critical Hit Resist',
    HPMax:'HP',MPMax:'MP',ArmorDefense:'Defense',Block:'Block',Evasion:'Evasion Bonus'
  };
  const text=v=>typeof v==='string'?v.trim():'';
  const statName=row=>text(row?.name)||(Object.hasOwn(known,row?.id)?known[row.id]:'');
  const stoneIcon=kind=>'https://assets.playnccdn.com/static-aion2-gamedata/resources/Icon_Item_Usable_Enchant_'+
    (kind==='soul'?'Soul':'Magic')+'Stone_A_c_003.png';
  const points=value=>/^\+?\d+$/.test(value)&&Number.isSafeInteger(+value)?+value:null;
  const unread=['unknown','Unrated','No verified PvE target for this effect.'];
  const ratings=new Map([
    ['Damage Boost',['alternative','Useful','General damage bonus. Keep a strong roll.']],
    ['Critical Damage Boost',['alternative','Useful','Increases damage on critical hits.']],
    ['Attack',['alternative','Useful','A useful second line alongside a damage bonus.']],
    ['Back Attack Damage Boost',['alternative','Conditional','Only helps when attacking from behind.']],
    ['Critical Hit',['alternative','Conditional','Useful below the critical hit cap for this boss.']],
    ['Accuracy Bonus',['alternative','Conditional','Useful if the boss still parries your hits.']],
    ['HP',['review','Other','Adds survivability instead of damage.']],
    ['MP',['review','Other','Helps sustain skills when MP runs low.']]
  ]);
  function rate(name,value){
    if(name==='Weapon Damage Boost')
      return points(value)===100?['good','Best','Top PvE roll. +100 adds 1% Weapon Damage Boost.']:
        ['alternative','Useful','Priority stat. Aim for +100 on long-term gear.'];
    if(name==='Front Attack Damage Boost')
      return ['alternative','Conditional','Top roll at +100 if you attack from the front.'];
    if(/^PvP\b/.test(name))return ['review','Other','Applies in PvP.'];
    if(['Block','Critical Hit Resist','Defense','Evasion Bonus'].includes(name))
      return ['review','Other','Defensive effect outside the PvE damage priorities.'];
    return ratings.get(name)||unread;
  }
  // Both magicStoneStat families use zero-based line positions. Preserve
  // repeated stats in distinct sockets, including two identical Attack rolls.
  function readLines(d,kind,guide){
    const theo=kind==='theo',list=theo?d?.godStoneStat:d?.magicStoneStat;
    const size=theo?d?.godStoneSlotCount:d?.magicStoneSlotCount;
    const capacity=Number.isSafeInteger(size)&&size>=0?size:null;
    const rows=new Map();
    if(Array.isArray(list))list.forEach((row,index)=>{
      const pos=row?.slotPos??index;
      if(!Number.isSafeInteger(pos)||pos<0||capacity!==null&&pos>=capacity)return;
      if(rows.has(pos)){rows.set(pos,null);return}
      const name=statName(row);
      if(!name)return;
      const value=typeof row.value==='number'&&Number.isFinite(row.value)?String(row.value):text(row.value);
      const [status,goal,note]=theo?['unknown','Effect',text(row.desc)]:
        !guide?['unknown','Unrated','']:points(value)===null?['unknown','Unrated','Value unavailable.']:rate(name,value);
      rows.set(pos,{name,value,goal,status,note,icon:text(row.icon)||(theo?'':stoneIcon(kind)),grade:text(row.grade)});
    });
    const lines=[...rows.keys()].sort((a,b)=>a-b).map(i=>rows.get(i)).filter(Boolean);
    const n=lines.length,partial=capacity!==null&&n<capacity;
    const summary=partial?n+' of '+capacity+' shown':n?n+(n===1?' effect':' effects'):'No details';
    return {lines,summary,partial,capacity};
  }
  function highlights(lines,partial){
    const counts=new Map();
    for(const l of lines)counts.set(l.name,(counts.get(l.name)||0)+1);
    const totals=['Damage Boost','Weapon Damage Boost'].map(label=>{
      // These totals exclude Soul Binding, Theostones and the directional,
      // critical and PvP damage stats. Only points have the +100 = 1% scale.
      const matching=lines.filter(l=>l.name===label),values=matching.map(l=>points(l.value));
      const total=values.reduce((sum,n)=>sum+n,0);
      const available=matching.length&&!values.includes(null)&&Number.isSafeInteger(total);
      const note=available?'+'+(total/100)+'% · '+matching.length+(matching.length===1?' line':' lines'):
        matching.length?'Value unavailable':lines.length?'No matching lines':'No details';
      return {label,value:available?'+'+total:'—',note:note+(partial?' · Partial':''),icon:matching[0]?.icon||stoneIcon('mana')};
    });
    const best=Math.max(0,...counts.values()),winners=[...counts.keys()].filter(k=>counts.get(k)===best);
    const tie=winners.length>1;
    totals.push({label:'Most Used',value:tie?winners.length+' tied':winners[0]||'—',
      note:best?'Your gear · '+best+' of '+lines.length+(tie?' each':' lines')+(partial?' · Partial':''):'No details',
      icon:!tie&&best?lines.find(l=>l.name===winners[0]).icon:stoneIcon('mana')});
    return totals;
  }
  function build(input,options={}){
    const snapshot=input?.snapshot||input?.cur,job=text(snapshot?.profile?.className);
    const mode=input?.mode||options.mode,comparison=input?.comparison||options.comparison;
    const age=Date.now()-Date.parse(snapshot?.at);
    const recent=age>=-300000&&age<=2*86400000;
    const guide=recent&&job==='Ranger'&&mode==='PvE'&&comparison!=='pvp'&&snapshot.profile.characterLevel>=45;
    const mana={id:'mana',title:'Manastones',description:'Weapons and armor · One line per socket.',items:[]};
    const soul={id:'soul',title:'Soulstones',description:'Accessories · Same engraving bonuses as Manastones.',items:[]};
    const theo={id:'theo',title:'Theostones',description:'Separate weapon effects · Excluded from the totals.',items:[]};
    const gear=Array.isArray(snapshot?.gear)?snapshot.gear:[];
    const items=Array.isArray(input?.items)?input.items:[];
    const lines=[];
    let partial=false;
    for(const key of Object.keys(slots)){
      const slot=+key,pieces=gear.filter(x=>x?.slotPos===slot&&!x.preview);
      if(!pieces.length)continue;
      const x=pieces[0];
      if(pieces.length!==1||!Number.isSafeInteger(x.id)||x.id<=0){partial=true;continue}
      const matches=items.filter(i=>i?.x?.slotPos===slot&&i.x.id===x.id&&!i.x.preview);
      const detail=matches.length===1?matches[0].d:
        input.cur===snapshot&&input.complete===true&&typeof input.detail==='function'?input.detail('item',x):null;
      const d=detail?.id===x.id&&(detail.slotPos==null||detail.slotPos===slot)?detail:null;
      const slotName=slots[key],name=text(x.name)||text(d?.name)||slotName;
      const item={slot,slotName,name,icon:text(x.icon)||text(d?.icon),grade:text(x.grade)||text(d?.grade)};
      const section=slot>=10&&slot<=16?soul:mana;
      const effects=readLines(d,section.id,guide);
      if(effects.capacity!==0){
        section.items.push({...item,lines:effects.lines,summary:effects.summary});
        lines.push(...effects.lines);
        if(!effects.lines.length||effects.partial)partial=true;
      }
      if(slot<=2){
        const extra=readLines(d,'theo',false);
        if(extra.lines.length)theo.items.push({...item,lines:extra.lines,summary:extra.summary});
      }
    }
    const sections=[mana,soul,theo].filter(s=>s.items.length);
    const status=!snapshot?'No saved profile':!sections.length?'No stone details':
      (!recent?'Saved profile':guide?'Ranger · PvE · Season 2':[job,mode,'Equipped effects'].filter(Boolean).join(' · '))+
      (partial?' · Partial':'');
    return {guide,status,highlights:highlights(lines,partial),sections,
      advice:guide?'Aim for two strong lines per item. Prefer +100 Weapon Damage Boost or +100 Front Attack Damage Boost when facing the target. Attack is a useful second line.':'',
      source:guide?'Loyd & Allyria · Ranger PvE · 21 Dec 2026':'',
      sourceUrl:guide?'https://loyd.gg/en/guides/ranger':''};
  }
  return {build};
})();

/* Windows · The Character tab and Build Advisor share the same verified item data. */
window.XianEclipseStones=(()=>{
  'use strict';
  const selections=new WeakMap();
  function el(tag,cls,text){
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    if(text!=null)n.textContent=text;
    return n;
  }
  function copy(label,name,note){
    const text=el('span','est-copy');
    if(label)text.append(el('small','',label));
    text.append(el('strong','',name));
    if(note)text.append(el('span','',note));
    return text;
  }
  function choice(cls,key,action){
    const b=el('button',cls);
    b.type='button';b.dataset.focus='stones|'+key;b.onclick=action;
    return b;
  }
  function render(host,input){
    const layout=el('div','est-layout');
    const focused=host.contains(document.activeElement)?document.activeElement?.dataset.focus:null;
    const profile=input?.snapshot,model=profile&&window.XianStonesData.build(input);
    if(!model?.sections.length){
      layout.append(el('p','est-empty',model?.status||'Refresh Character to load equipped stones.'));
      host.replaceChildren(layout);
      return;
    }
    const state=selections.get(profile)||{slots:new Map()};
    selections.set(profile,state);
    const icon=(url,fallback='◇')=>{
      const image=url&&input.img?.(url);
      if(!image)return el('span','est-icon',fallback);
      image.className='est-icon';image.alt='';
      return image;
    };
    const stamp=Date.parse(profile.at);
    const time=Number.isFinite(stamp)?new Date(stamp).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):'';
    layout.append(el('div','est-status',[model.status,time].filter(Boolean).join(' · ')));
    const banner=el('header','est-banner');
    for(const entry of model.highlights){
      const card=el('div','est-highlight');
      card.append(icon(entry.icon),copy(entry.label,entry.value,entry.note));
      banner.append(card);
    }
    if(banner.children.length)layout.append(banner);
    const sections=el('nav','est-sections'),body=el('div','est-body');
    const slots=el('nav','est-slots'),detail=el('aside','est-detail');
    sections.setAttribute('aria-label','Stone categories');
    slots.setAttribute('aria-label','Equipment slots');
    detail.setAttribute('aria-live','polite');
    body.append(slots,detail);layout.append(sections,body);
    function selectItem(section,item){
      state.slots.set(section.id,item.slot);
      for(const b of slots.children)b.setAttribute('aria-pressed',String(b.dataset.slot===String(item.slot)));
      const title=el('div','est-title'),list=el('div','est-list');
      title.dataset.grade=item.grade||'';
      title.append(icon(item.icon),copy(item.slotName,item.name,section.description));
      for(const [index,line] of item.lines.entries()){
        const row=el('div','est-stat'),mark=el('span','est-priority');
        row.dataset.status=line.status;row.dataset.priority=String(index+1);
        row.dataset.grade=line.grade||'';
        if(line.grade)row.title=line.grade;
        mark.append(icon(line.icon,String(index+1)));
        row.append(mark,copy('',line.name,line.note),el('span','est-goal',line.goal),el('strong','est-value',line.value));
        list.append(row);
      }
      if(!item.lines.length)list.append(el('p','est-empty',item.summary||'No stone effects reported.'));
      detail.replaceChildren(title,list);
      detail.scrollTop=0;
    }
    function selectSection(section){
      state.section=section.id;
      for(const b of sections.children)b.setAttribute('aria-pressed',String(b.dataset.section===section.id));
      slots.replaceChildren();
      for(const item of section.items){
        const b=choice('est-slot',section.id+'|'+item.slot,()=>{
          selectItem(section,item);
          if(getComputedStyle(detail).position==='static')detail.scrollIntoView({block:'nearest'});
        });
        b.dataset.slot=String(item.slot);b.dataset.grade=item.grade||'';
        b.title=[item.slotName,item.name,item.summary].filter(Boolean).join(' · ');
        b.append(icon(item.icon),copy(item.slotName,item.name,item.summary));
        slots.append(b);
      }
      const selected=section.items.find(x=>x.slot===state.slots.get(section.id));
      selectItem(section,selected||section.items.find(x=>x.lines.length)||section.items[0]);
    }
    for(const section of model.sections){
      const b=choice('est-section',section.id,()=>selectSection(section));
      b.dataset.section=section.id;b.textContent=section.title;sections.append(b);
    }
    selectSection(model.sections.find(group=>group.id===state.section)||model.sections[0]);
    if(model.advice||model.source){
      const notes=el('div','est-notes');
      if(model.advice)notes.append(el('span','',model.advice));
      if(model.source&&/^https:\/\//.test(model.sourceUrl)){
        const link=el('a','',model.source+' ↗');link.href=model.sourceUrl;
        link.target='_blank';link.rel='noopener noreferrer';notes.append(link);
      }else if(model.source)notes.append(el('span','',model.source));
      layout.append(notes);
    }
    host.replaceChildren(layout);
    if(focused)[...sections.children,...slots.children].find(b=>b.dataset.focus===focused)?.focus({preventScroll:true});
  }
  return {render};
})();

/* Windows · A read-only view over the active Armory observation. No polling, storage or new requests. */
window.XianEclipseAdvisor=(()=>{
  'use strict';
  // Personal Ranger minima for alignment. The Arcana guide has independent card priorities.
  const activeGoals=[['Deadshot',20],['Burst Arrow',20],['Drill Dart',20],['Gale Arrow',16],
    ['Arrow Scattershot',16],['Snipe',16],['Tempest Shot',16],['Marking Shot',12],['Snare Shot',12],['Explosion Trap',8],['Defiance',8]];
  const stigmaGoals=["Vaizel's Authority",'Bow of Blessing','Explosive Arrow','Supporting Fire','Griffon Arrow'].map(name=>[name,20]);
  const cards=['Chalice of Vigor','Parchment of Vigor','Compass of Punishment','Bell of Punishment','Mirror of Punishment','Scales of Punishment'];
  const norm=name=>String(name||'').trim().toLowerCase().replace(/’/g,"'");
  const integer=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
  const categories=[
    ['Equipment','Enhancement and amplification levels reached per item','Upgrades'],
    ['Skills','Personal skill targets · Total levels include all bonuses','Skills'],
    ['Arcana','Equipped cards matching the PvE set','Arcana'],
    ['Stigmas','Equipped PvE stigmas up to level 20','Skills'],
    ['Soul binding','Average binding rate on items with random rolls','Upgrades']
  ];
  function analyse(input){
    const groups=categories.map(([name,description,tab])=>({name,description,tab,rows:[]}));
    const [equipment,skills,arcana,stigmas,binding]=groups;
    const steps=[],stones=[],seen=new Set();
    function add(group,name,ratio,detail){
      group.rows.push({name,ratio,detail});
    }
    function step(rank,order,category,title,goal,tab,icon,pos,item){
      steps.push({rank,order,category,title,goal,tab,icon,pos,item});
    }
    const {snapshot,mode,items=[],img}=input||{};
    const job=snapshot?.profile?.className;
    const build=job==='Ranger'&&mode==='PvE'&&input.comparison!=='pvp'&&snapshot.profile.characterLevel>=45;
    const at=snapshot?.at;
    const age=Date.now()-Date.parse(at);
    const valid=!!job&&age>=-300000&&age<=2*86400000;
    const status=!snapshot?'Waiting for a saved profile':!valid?'Refresh the character profile':build?'Ranger · PvE · Season 2':
      [job,mode||'Unknown loadout','Gear only'].join(' · ');
    function compareSkills(category,goals,group){
      goals.forEach(([name,goal],i)=>{
        const matches=snapshot.skills.filter(s=>s.category===category&&norm(s.name)===norm(name));
        const s=matches[0];
        if(matches.length!==1||!s.acquired||!integer(s.skillLevel,100)||s.skillLevel===0)return;
        if(category==='Dp'&&![0,1,true,false].includes(s.equip))return;
        const equipped=category!=='Dp'||!!s.equip;
        add(group,name,equipped?Math.min(1,s.skillLevel/goal):0,(equipped?'':'Unequipped · ')+s.skillLevel+' / '+goal);
        if(category==='Active')Object.assign(group.rows.at(-1),{icon:s.icon,level:s.skillLevel,goal});
        if(!equipped||s.skillLevel<goal){
          const rank=category==='Dp'?1:i<3?0:3;
          step(rank,i,category==='Dp'?'Stigma':'Skill target',name,!equipped?'Equip · Lv. '+s.skillLevel:'Lv. '+s.skillLevel+' → '+goal,'Skills',s.icon);
        }
      });
    }
    if(valid&&build){
      compareSkills('Active',activeGoals,skills);
      compareSkills('Dp',stigmaGoals,stigmas);
    }
    // Paired slots can carry the same item ID. Keep each action attached to
    // the equipped piece that supplied it, even after sorting the priorities.
    const gear=Array.isArray(snapshot?.gear)?new Map(snapshot.gear.map(x=>[x?.slotPos,x])):null;
    const text=value=>typeof value==='string'?value.trim():'';
    if(valid)for(const {x,d,label,a} of items){
      if(!x||!Number.isSafeInteger(x.id)||x.id<=0||!Number.isInteger(x.slotPos)||x.slotPos<1||seen.has(x.slotPos))continue;
      const piece=gear?gear.get(x.slotPos):x;
      if(piece?.id!==x.id||d?.slotPos!=null&&d.slotPos!==x.slotPos)continue;
      seen.add(x.slotPos);
      const detail=d?.id===x.id?d:null;
      const name=text(label)||text(piece.slotPosName)||'Equipment';
      const item={name:text(piece.name)||text(detail?.name)||name,slot:name,grade:text(piece.grade)||text(detail?.grade)};
      const image=text(piece.icon)||text(detail?.icon);
      if(x.slotPos>=41){
        const target=cards[x.slotPos-41];
        if(build&&target&&x.name&&norm(x.name).startsWith(norm(target).split(' of ')[0]+' of ')){
          const match=norm(x.name)===norm(target);
          add(arcana,x.name,Number(match),match?'Match':target);
          if(!match)step(5,x.slotPos,'Arcana',x.name,target,'Arcana',image,undefined,item);
        }
        continue;
      }
      if(!detail)continue;
      const enchant=d.enchantable===true&&integer(d.maxEnchantLevel,100)&&d.maxEnchantLevel>0&&integer(x.enchantLevel,d.maxEnchantLevel);
      const amplify=enchant&&d.surpassable===true&&integer(d.maxExceedEnchantLevel,100)&&d.maxExceedEnchantLevel>0&&integer(x.exceedLevel,d.maxExceedEnchantLevel);
      const improve=enchant&&x.enchantLevel<d.maxEnchantLevel;
      if(enchant){
        const level=x.enchantLevel+(amplify?x.exceedLevel:0);
        const max=d.maxEnchantLevel+(amplify?d.maxExceedEnchantLevel:0);
        add(equipment,name,level/max,'+'+x.enchantLevel+' / '+d.maxEnchantLevel+(amplify?' · Amp +'+x.exceedLevel+' / '+d.maxExceedEnchantLevel:''));
      }
      // The public item schema serializes the decimal binding rate as text.
      const rate=typeof d.soulBindRate==='string'&&/^\d+(?:\.\d+)?$/.test(d.soulBindRate)?Number(d.soulBindRate):d.soulBindRate;
      if(d.subStatRandom===true&&d.subStatCount>0&&Number.isFinite(rate)&&rate>=0&&rate<=100)
        add(binding,name,rate/100,rate+'%');
      for(const rows of [d.magicStoneStat,d.godStoneStat]){
        if(!Array.isArray(rows))continue;
        for(const stone of rows)if(stone?.name)stones.push({...stone,slot:name});
      }
      // A single next step per physical slot. The detail view keeps the other options.
      const option=build&&a?.plans?.[0];
      if(option?.targets?.length){
        step(2,-option.chance,'Soul binding · '+name,option.line,option.targets.map(t=>t.name).join(' / '),'Upgrades',image,x.slotPos,item);
      }else if(improve||amplify&&x.exceedLevel<d.maxExceedEnchantLevel){
        const level=improve?x.enchantLevel:x.exceedLevel;
        step(4,x.slotPos,improve?'Enhance':'Amplify',name,'+'+level+' → +'+(level+1),'Upgrades',image,x.slotPos,item);
      }
    }
    const measured=groups.filter(g=>g.rows.length);
    for(const g of measured)g.ratio=g.rows.reduce((sum,r)=>sum+r.ratio,0)/g.rows.length;
    const score=measured.length?Math.round(100*measured.reduce((sum,g)=>sum+g.ratio,0)/measured.length):null;
    steps.sort((a,b)=>a.rank-b.rank||a.order-b.order);
    // Home omits this secondary skill. Keep the full guide and its score intact.
    const top=steps.filter(s=>s.category!=='Skill target'||s.title!=='Explosion Trap').slice(0,3);
    return {groups,score,steps,top,measured:measured.length,stones,build,valid,status,at,img};
  }
  function el(tag,cls,text){
    const item=document.createElement(tag);item.className=cls;
    if(text!=null)item.textContent=text;
    return item;
  }
  function button(label,action,cls='xea-link'){
    const b=el('button',cls,label);b.type='button';b.onclick=action;return b;
  }
  function upgradeLink(go,alignment=false){
    const b=button('',()=>go('Upgrades'),alignment?'xea-plan':'xea-link');
    b.innerHTML=(alignment?'Build Advisor':'View plan')+
      '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>';
    return b;
  }
  function details(label){
    const wrap=el('details','xea-section');wrap.append(el('summary','',label));return wrap;
  }
  function icon(model,x){
    const box=el('span','xea-icon');
    if(x.icon&&model.img)box.append(model.img(x.icon));
    else box.textContent='↑';
    return box;
  }
  function alignment(model,go){
    const row=el('div','xea-alignment'),identity=el('div','xea-id'),label=el('span','');
    const dial=el('strong','xea-score',model.score??'—');
    dial.style.setProperty('--score',(model.score||0)+'%');
    const title=model.build||!model.valid?'Build alignment':'Gear progress';
    const note=model.valid?model.measured+' of '+model.groups.length+' measured':model.status;
    label.append(el('b','',title),el('small','',note));identity.append(dial,label);
    identity.title=[model.status,'Equal weight per measured category. Missing data is excluded.',...model.groups.filter(g=>g.rows.length).map(g=>g.name+' · '+g.rows.length+' checks')].join('\n');
    const bars=el('div','xea-bars');
    for(const g of model.groups){
      const metric=button('',()=>go(g.tab,null,'basis'),'xea-metric');
      const value=g.ratio==null?'—':Math.round(g.ratio*100);
      metric.title=g.description+' · '+(g.rows.length?g.rows.length+' checks':'No eligible data');
      metric.append(el('span','',g.name),el('b','',value));
      const rail=el('span','xea-rail'),bar=el('i','');
      if(g.ratio!=null)bar.style.width=value+'%';
      rail.append(bar);metric.append(rail);bars.append(metric);
    }
    bars.append(upgradeLink(go,true));
    row.append(identity,bars);
    const tracked=model.groups.find(g=>g.name==='Skills').rows;
    if(tracked.length){
      const goals=el('div','xea-goals'),label=el('span','xea-goals-label','Skill targets');
      const done=tracked.filter(x=>x.level>=x.goal).length;
      label.append(el('small','',done+' of '+tracked.length+' met'));
      goals.append(label);
      for(const goal of new Set(tracked.map(t=>t.goal))){
        const tier=el('div','xea-tier');tier.append(el('small','','Lv. '+goal));
        for(const target of tracked.filter(t=>t.goal===goal)){
          const reached=target.level>=goal;
          const tile=button('',()=>go('Skills',undefined,undefined,target.name),'xea-goal'+(reached?' is-met':''));
          tile.title=target.name+' · Lv. '+target.level+' / '+goal+(reached?' · Target met':'');
          tile.ariaLabel=tile.title;
          if(target.icon&&model.img)tile.append(model.img(target.icon));
          else tile.append(el('span','',target.name.split(' ').map(word=>word[0]).join('')));
          tile.append(el('b','',target.level));
          if(reached)tile.append(el('i','','✓'));
          tier.append(tile);
        }
        goals.append(tier);
      }
      row.append(goals);
    }
    return row;
  }
  function priority(row,model,i,go){
    const line=button('',()=>go(row.tab,row.pos,undefined,row.title),'xea-step'),copy=el('span','xea-copy');
    const art=icon(model,row),item=row.item;
    if(item){
      const action=row.category.startsWith('Soul binding')?'Soul Binding · '+row.title+' → '+row.goal:
        row.category==='Arcana'?'Arcana · Aim for '+row.goal:row.category+' · '+row.goal;
      const grade=item.grade==='Epic'?'Heroic':item.grade;
      if(grade)art.dataset.grade=grade;
      copy.append(el('b','',item.name),el('small','',action));
      line.title=[item.name,item.slot!==item.name&&item.slot,grade,action,'Open '+row.tab].filter(Boolean).join(' · ');
    }else{
      copy.append(el('small','',row.category),el('b','',row.title+' · '+row.goal));
      line.title=row.title+' · '+row.goal+' · Open '+row.tab;
    }
    line.append(el('span','xea-no',String(i+1).padStart(2,'0')),art,copy);
    return line;
  }
  function priorities(model,go){
    const box=el('div','xea-priorities'),header=el('div','xea-heading');
    header.append(el('b','','Top priorities'),upgradeLink(go));
    box.append(header);
    if(!model.top.length)box.append(el('p','xea-note',!model.valid?model.status:'No confirmed next step. Open Upgrades for current item details.'));
    model.top.forEach((row,i)=>box.append(priority(row,model,i,go)));
    return box;
  }
  function render(host,armory,openTab,prioritiesHost){
    const model=analyse(armory?.advisorData?.());
    host.replaceChildren(alignment(model,openTab));
    const box=priorities(model,openTab);
    if(prioritiesHost)prioritiesHost.replaceChildren(box);
    else host.append(box);
  }
  function advisorSection(key,title,hint,count){
    const section=details(''),copy=el('span','xea-copy');
    section.dataset.key=key;
    copy.append(el('b','',title),el('small','',hint));
    section.firstElementChild.append(copy,el('span','xea-count',count));
    return section;
  }
  function actionCopy(step){
    const {category,title,goal}=step;
    if(category==='Skill target')return ['Active skill','Raise '+title,goal];
    if(category==='Stigma'){
      const equip=goal.startsWith('Equip · ');
      return [category,(equip?'Equip ':'Raise ')+title,equip?goal.slice('Equip · '.length)+' · Unequipped':goal];
    }
    if(category==='Arcana')return [category,'Aim for '+goal,'Equipped · '+title];
    if(category.startsWith('Soul binding'))return [category,'Reroll '+title,'Aim for '+goal.replaceAll(' / ',' or ')];
    return ['Equipment',category+' '+title,goal];
  }
  function planAction(step,model,index,go){
    const [label,action,goal]=actionCopy(step);
    const line=button('',()=>go(step.tab,step.pos,step.title,step.category),'xea-step'),copy=el('span','xea-copy');
    const arrow=el('span','xea-open');
    arrow.setAttribute('aria-hidden','true');
    copy.append(el('small','',label),el('b','',action),el('small','',goal));
    line.append(el('span','xea-no',String(index+1).padStart(2,'0')),icon(model,step),copy,arrow);
    line.dataset.focus=step.tab+'|'+(step.pos??step.title);
    line.title='Open '+(step.tab==='Upgrades'?'item details':step.tab);
    return line;
  }
  function detailView(host,input,go){
    const model=analyse(input);
    const expanded=new Set([...host.querySelectorAll('details[open]')].map(x=>x.dataset.key));
    const focused=host.contains(document.activeElement)?document.activeElement:null;
    const key=focused?.closest('details')?.dataset.key;
    const top=el('div','xea-heading'),title=el('b','','Build Advisor');
    title.setAttribute('role','heading');title.setAttribute('aria-level','2');
    const status=!model.valid?(input?.snapshot?'Profile out of date':'No saved profile'):
      input.comparison==='pvp'?'PvP comparison · Gear only':model.status;
    top.append(title,el('small','',status));
    const intro=!model.valid?'Refresh Character to get advice for your current gear.':
      model.build?'Check gear limits, personal skill targets and Allyria’s PvE goals for stigmas and Arcana.':
      'Check which items you can enhance or amplify. Guide targets require a level 45+ Ranger in PvE.';
    host.replaceChildren(top,el('p','xea-note xea-intro',intro));
    if(!model.valid)return;
    const count=model.steps.length;
    const hint=count?'Next · '+actionCopy(model.steps[0])[1]:'No confirmed upgrades yet.';
    const plan=advisorSection('steps','Upgrade plan',hint,count+' step'+(count===1?'':'s'));
    if(count){
      plan.append(el('p','xea-note',model.build?
        'Core skills and stigmas come first, followed by Sync, other skills, gear and Arcana. Select a step to see details.':
        'Select an item to see its current level and limits.'));
      const list=el('div','xea-list xea-actions');
      model.steps.forEach((s,i)=>list.append(planAction(s,model,i,go)));
      plan.append(list,el('p','xea-note','The plan shows one next step per item. Costs and DPS gains are unknown.'));
    }else plan.append(el('p','xea-note','Only confirmed levels and item details count. Refresh Character if your gear has changed.'));
    const coverage=model.measured?model.measured+' measured '+(model.measured===1?'category':'categories')+' · See how your score is calculated.':'Waiting for item or skill details.';
    const basis=advisorSection('basis',model.build?'Build alignment':'Gear progress',coverage,model.score==null?'—':model.score+' / 100');
    basis.append(el('p','xea-note','Each measured category counts equally. Within each one, we average progress up to each target. Missing data has no effect on your score.'));
    if(model.build)basis.append(el('p','xea-note','Skill levels include bonuses. Unequipped stigmas count as zero.'));
    for(const group of model.groups){
      const title=el('div','xea-heading');
      const link=button(group.name,()=>go(group.tab));
      link.dataset.focus=group.name;
      link.title='Open '+group.tab;
      const missing=!model.build&&group.tab!=='Upgrades'?'Ranger PvE only':'No data';
      title.append(link,el('small','',group.ratio==null?missing:Math.round(group.ratio*100)+' / 100'));
      basis.append(title);
      if(!group.rows.length)continue;
      basis.append(el('p','xea-note',group.description));
      const list=el('div','xea-list');
      for(const {name,detail,level,goal} of group.rows){
        const met=goal!=null&&level>=goal;
        const row=el('div',met?'xea-row is-met':'xea-row');
        row.append(el('span','',name),el('b','',detail+(met?' ✓':'')));list.append(row);
      }
      basis.append(list);
    }
    const stones=advisorSection('stones','Equipped stones',model.stones.length?'Check each slot and its bonuses.':'No stones reported yet.',model.stones.length||'—');
    // Build the slot list on first expansion. Reuse this observation, including its loadout and timestamp.
    const makeStones=()=>{
      if(!stones.open||stones.children.length>1)return;
      const body=el('div','xea-stones-body');
      stones.append(body);
      window.XianEclipseStones.render(body,input);
    };
    stones.ontoggle=makeStones;
    host.append(plan,basis,stones);
    for(const section of [plan,basis,stones]){
      section.open=expanded.has(section.dataset.key);
      if(section===stones)makeStones();
      if(key!==section.dataset.key)continue;
      const target=focused.dataset.focus&&[...section.querySelectorAll('[data-focus]')].find(x=>x.dataset.focus===focused.dataset.focus);
      (target||section.firstElementChild).focus({preventScroll:true});
    }
  }
  function regionView(host,advice){
    const region=details('Regional usage');
    region.classList.add('xea-region');
    const {regions}=advice.observation;
    // Populate only when requested, since each slot can have many comparisons.
    region.ontoggle=()=>{
      if(!region.open||region.children.length>1)return;
      function line(name,values){
        const row=el('div','xea-row');row.append(el('span','',name));
        for(const v of values)row.append(el('b','',v));
        region.append(row);
      }
      line('Items',regions.map(r=>r.region+' · '+r.usable));
      for(const roll of [...advice.lines,...advice.bis]){
        if(!roll.regional?.some(Number.isFinite))continue;
        line(roll.name,roll.regional.map(n=>Number.isFinite(n)?Number(n.toFixed(1))+'%':'—'));
      }
      region.append(el('p','xea-note','Share of items with this roll. Both builds and all grades count. A dash means fewer than 10 items or an unidentified option.'));
    };
    host.append(region);
  }
  return {analyse,render,detailView,regionView};
})();

/* Eclipse presents the same skill rows and cached level sources as Original.
   Stigmas unlock in order. Other skills keep their own specialty choices. */
window.XianEclipseSkills=(()=>{
  'use strict';
  const create=(tag,cls,text)=>{
    const el=document.createElement(tag);if(cls)el.className=cls;
    if(text!=null)el.textContent=text;return el;
  };
  const button=(cls,text)=>{const b=create('button',cls,text);b.type='button';return b};
  const normalize=s=>String(s||'').trim().replace(/’/g,"'").toLowerCase();
  const viewsByLayout=new WeakMap();
  const isStigma=skill=>skill.category==='Dp'||skill.category==='Stigma';
  const stigmaLevels=[5,10,15,20];
  let lastOwner,lastSkill;
  function identity(profile,mode){
    if(!profile?.serverId||!profile.characterName||!profile.className)return null;
    return JSON.stringify([profile.serverId,profile.pcId??null,profile.characterName,profile.className,mode||'']);
  }
  // Match by artwork and effect together. A changed effect or missing icon
  // must not inherit a check from a previous guide occupying the same slot.
  function specialtyState(owner,skill,specs,confirmed){
    if(isStigma(skill)){
      // The reference description can be from a different level. Only the
      // current skill total decides which Stigma effects have unlocked.
      const level=Number.isFinite(skill.skillLevel)&&skill.skillLevel>=0?skill.skillLevel:null;
      const thresholds=stigmaLevels.slice(0,specs.length);
      return {
        automatic:true,editable:false,thresholds,level,
        selected:i=>level!==null&&level>=thresholds[i],
        count:()=>thresholds.filter(required=>level!==null&&level>=required).length,
        canMark:()=>false,toggle:()=>false,reset:()=>false
      };
    }
    const token=spec=>spec?.icon&&spec.effect?JSON.stringify([spec.icon,spec.effect]):null;
    const tokens=specs.map(token);
    const valid=t=>!!t&&tokens.indexOf(t)===tokens.lastIndexOf(t)&&tokens.includes(t);
    const key=owner&&skill.id?'xian-eclipse-specialties-v1/'+JSON.stringify([owner,skill.id,skill.name]):null;
    // The current public profile has no verified choices. A future adapter
    // may pass confirmed effects, including an explicitly empty selection.
    const automatic=Array.isArray(confirmed);
    const editable=!automatic&&!!key&&!!skill.acquired&&skill.skillLevel>0;
    let picks=new Set();
    if(automatic)picks=new Set(confirmed.map(token).filter(valid));
    else if(editable)try{
      const data=JSON.parse(localStorage.getItem(key));
      if(Array.isArray(data))picks=new Set(data.filter(valid));
    }catch{}
    function save(next){
      try{
        if(next.size)localStorage.setItem(key,JSON.stringify([...next]));
        else localStorage.removeItem(key);
        picks=next;return true;
      }catch{return false}
    }
    const canMark=i=>editable&&valid(tokens[i]);
    return {
      automatic,editable,canMark,selected:i=>picks.has(tokens[i]),count:()=>picks.size,
      reset:()=>editable&&save(new Set()),
      toggle(i){
        if(!canMark(i))return false;
        const next=new Set(picks),t=tokens[i];
        if(next.has(t))next.delete(t);else next.add(t);
        return save(next);
      }
    };
  }
  function specialties(panel,state,specs,img){
    const group=create('div','esk-specialties'),top=create('div','esk-subhead');
    top.append(create('strong','','Specialties'));group.append(top);
    if(state.thresholds){
      group.classList.add('esk-stigma');
      state.thresholds.forEach((required,i)=>{
        const row=create('div','esk-choice esk-fixed'),spec=specs[i],unlocked=state.selected(i);
        row.dataset.level=String(required);row.dataset.unlocked=String(unlocked);
        row.setAttribute('role','group');
        row.setAttribute('aria-label',state.level===null?'Level unavailable':unlocked?'Unlocked':'Locked');
        if(spec.icon)row.append(img(spec.icon));
        const tick=create('i','esk-check');tick.setAttribute('aria-hidden','true');
        row.append(create('span','',spec.effect),create('small','esk-threshold','Lv. '+required),tick);
        group.append(row);
      });
      panel.append(group);return;
    }
    const status=create('span','esk-mark-status'),reset=button('esk-reset','Reset');
    reset.setAttribute('aria-label','Reset local marks for this skill');
    status.setAttribute('role','status');
    top.append(reset);group.append(status);
    const buttons=specs.map((spec,i)=>{
      const b=button('esk-choice');
      if(spec.icon)b.append(img(spec.icon));
      const tick=create('i','esk-check');tick.setAttribute('aria-hidden','true');
      b.append(create('span','',spec.effect),tick);
      b.disabled=!state.canMark(i);
      b.onclick=()=>sync(state.toggle(i));group.append(b);return b;
    });
    function sync(saved=true){
      status.textContent=!saved?'Could not save your local marks.':state.automatic?'Confirmed by profile':
        !state.editable?'Reference effects only':state.count()?'Marked by you · local':'Not in profile · mark your choices locally';
      reset.hidden=!state.editable||!state.count();
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(state.selected(i))));
    }
    reset.onclick=()=>{sync(state.reset());if(reset.hidden)buttons.find(b=>!b.disabled)?.focus({preventScroll:true})};
    sync();panel.append(group);
  }
  function reference(panel,skill,data){
    if(!data){panel.append(create('p','esk-muted','No reference effects available for this skill.'));return}
    const tags=create('div','esk-tags');
    for(const text of data.tags||[])tags.append(create('span','',text));
    if(data.level!==skill.skillLevel)tags.append(create('small','',data.level==null?'Base reference':'Reference · Lv. '+data.level));
    if(tags.childElementCount)panel.append(tags);
    const description=create('p','esk-description');
    for(const part of (data.description||'').split(/(\{\{.*?\}\})/g)){
      if(part.startsWith('{{'))description.append(create('em','',part.slice(2,-2)));
      else description.append(document.createTextNode(part));
    }
    panel.append(description);
    if(data.traits?.length)panel.append(create('p','esk-effects',data.traits.join(' · ')));
    if(data.stats?.length){
      const stats=create('div','esk-stats');
      for(const [k,v] of data.stats){
        const stat=create('div');stat.append(create('small','',k),create('strong','',v));stats.append(stat);
      }
      panel.append(stats);
    }
  }
  function refreshSources(host,entry){
    const {bar,chips,more}=entry,open=host.querySelector('details')?.open;
    const extra=create('details','esk-levels');extra.open=!!open;
    extra.append(create('summary','','Level sources'));
    for(const row of more.querySelectorAll('.dc-sk-line'))extra.append(row.cloneNode(true));
    host.replaceChildren(bar.cloneNode(true),chips.cloneNode(true),extra);
  }
  function mount({views,profile,mode,notes,img,confirmed}){
    const owner=identity(profile,mode),layout=create('div','esk-layout');
    const groups=create('div','esk-groups'),panel=create('aside','esk-panel');
    const sources=create('div','esk-sources'),entries=[];
    let selected;
    groups.dataset.defaultColumns='1';groups.dataset.layoutKey='ech-skill-groups';
    panel.id='esk-skill-detail';panel.setAttribute('aria-label','Selected skill');
    layout.append(groups,panel);views.append(layout);
    function choose(entry,focus=false){
      if(focus){
        entry.tile.focus({preventScroll:true});
        entry.tile.scrollIntoView({block:'nearest',inline:'nearest'});
      }
      if(entry===selected)return;
      selected?.tile.setAttribute('aria-pressed','false');
      selected=entry;
      const {skill,tile,more}=entry,data=notes[skill.id];
      lastOwner=owner;lastSkill=skill.id;
      for(const peer of tile.parentElement.children)peer.tabIndex=peer===tile?0:-1;
      tile.setAttribute('aria-pressed','true');
      const header=create('div','esk-title'),name=create('div');
      name.setAttribute('aria-live','polite');
      name.append(create('strong','',skill.name),create('span','',entry.status));
      header.append(img(skill.icon),name,create('b','','Lv. '+skill.skillLevel));
      const original=more.querySelector('button');
      if(original){
        const help=button('esk-info','i');
        help.setAttribute('aria-label','Skill details');help.title='Skill details';
        if(window.XianArmory.bindPinnedControl(original,help))header.append(help);
      }
      panel.replaceChildren(header);
      reference(panel,skill,data);
      if(data?.specs?.length){
        const state=specialtyState(owner,skill,data.specs,isStigma(skill)?undefined:confirmed?.(skill));
        specialties(panel,state,data.specs,img);
      }
      sources.replaceChildren();refreshSources(sources,entry);
      panel.append(sources);panel.scrollTop=0;
    }
    function add(card,skill,bar,chips,more){
      let grid=card.querySelector('.esk-grid');
      if(!grid){
        grid=create('div','esk-grid');grid.setAttribute('role','group');
        grid.setAttribute('aria-label',card.querySelector('h2').textContent);card.append(grid);
      }
      const tile=button('esk-tile'),art=create('span','esk-art');
      const kind=isStigma(skill)?'Stigma':skill.category;
      const learned=!!skill.acquired,equipped=learned&&!!skill.equip&&skill.category!=='Passive';
      const status=!learned?'Not learned':skill.category==='Passive'?'Learned':equipped?'Equipped':'Not equipped';
      const entry={skill,tile,bar,chips,more,status:kind+' · '+status};entries.push(entry);
      tile.dataset.eskSkill=skill.name;
      tile.toggleAttribute('data-equipped',equipped);tile.toggleAttribute('data-locked',!learned);
      tile.setAttribute('aria-controls',panel.id);tile.setAttribute('aria-pressed','false');
      tile.setAttribute('aria-label',tile.title=skill.name+' · Lv. '+skill.skillLevel+' · '+entry.status);
      art.append(img(skill.icon),create('b','',learned?skill.skillLevel:'—'));
      tile.append(art,create('span','esk-name',skill.name));
      tile.tabIndex=grid.childElementCount?-1:0;grid.append(tile);
      tile.onclick=()=>choose(entry);
      tile.onkeydown=e=>{
        if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
        const siblings=entries.filter(item=>item.tile.parentElement===grid);
        const cols=getComputedStyle(grid).gridTemplateColumns.split(' ').length;
        const at=siblings.indexOf(entry);
        const next={ArrowLeft:at-1,ArrowRight:at+1,ArrowUp:at-cols,ArrowDown:at+cols,Home:0,End:siblings.length-1}[e.key];
        e.preventDefault();if(siblings[next])choose(siblings[next],true);
      };
      return ()=>{if(selected===entry)refreshSources(sources,entry)};
    }
    viewsByLayout.set(layout,name=>{
      const entry=entries.find(x=>normalize(x.skill.name)===normalize(name));
      if(!entry||!entry.tile.getClientRects().length)return false;
      choose(entry,true);return true;
    });
    return {groups,add,ready(){
      const entry=entries.find(x=>owner&&lastOwner===owner&&x.skill.id===lastSkill)||entries[0];
      if(entry)choose(entry);
    }};
  }
  function select(name){
    const layout=document.querySelector('#character .esk-layout');
    return !!viewsByLayout.get(layout)?.(name);
  }
  return {mount,select};
})();

// Global Season 2 rewards. Heroic and Unique drops only, chances per boss as the game lists them.
// Sources and cross-checks are documented in docs/DUNGEON_PLANNER.md.
(()=>{
 'use strict';
 const shelf=id=>'storage/'+id+'.webp',shop=name=>'merchant/items/'+name+'.webp';
 // A chance above 1 means that many sure rolls plus the remainder. Each boss rolls on its own.
 const hits=(chance,share)=>{
  const rolls=[];
  for(let left=chance;left>1e-9;left-=1)rolls.push(Math.min(1,left)*share);
  return rolls;
 };
 const any=rolls=>rolls.some(r=>r>=1)?1:-Math.expm1(rolls.reduce((sum,r)=>sum+Math.log1p(-r),0));
 function odds(pool,share,times=1){
  const s=typeof share==='number'?{mid:share,boss:share}:share;
  const rolls=[...pool.mid.flatMap(c=>hits(c,s.mid*times)),...hits(pool.boss,s.boss*times)];
  return {p:any(rolls),mean:rolls.reduce((sum,r)=>sum+r,0)};
 }
 // items: [id, name, picture]. More than one item makes a group with equal shares.
 function drop(grade,label,pool,share,items,extra={}){
  const group=items.length>1;
  return {grade,label,...odds(pool,share,items.length),each:group?odds(pool,share).p:null,
   items:items.map(([id,name,art])=>({id,name,art:art||shelf(id)})),...extra};
 }
 const level=data=>({...data,rows:data.sections.flatMap((section,i)=>section.rows.map(row=>({...row,section:i})))});
 const three=(mid,boss)=>({mid:[mid,mid],boss});
 const words=(prefix,ids)=>Object.entries(ids).map(([name,id])=>[id,prefix+' '+name]);

 const voucher=id=>[id,'Substance Change Voucher',shelf(632510012)];
 const curse=[[610511019,'Wrathful Curse',shelf(630511025)]];
 const wrath=[[610511013,'Wrathful Mind'],[610511014,'Wrathful Will'],[610511015,'Wrathful Ego']];
 const fearsome=[[610511037,'Rampaging Fearsome Mind',shelf(630511040)]];
 const odyle=[[610610016,'Radiant Odyle']];
 const refining=[[610530010,"Artisan’s Ultimate Refining Stone",shop('Icon_Item_Craft_SmeltStone_Equip_A_e_002')]];
 const amplify=[[631800004,'Amplify Stone Fragments']];
 // The number of pieces is a range without a published distribution, so no average is claimed.
 const fragments=max=>drop('unique','Amplify Stone Fragments',three(.2,.2),1,amplify,{mean:null,note:'Bound · 1–'+max+' pieces'});
 const radiant=()=>drop('unique','Radiant Odyle',{mid:[],boss:2},.0075,odyle);

 function expedition(hard,{set,heroic,unique,trophy,bosses,pick}){
  const key=three(.02,.06),gear=three(.0375,.075),stone=three(.6,1.8);
  const best=three(hard?.005:.0025,hard?.01:.005),prize=three(.005,.015);
  const share={mid:.5,boss:hard?.4:.5};
  const kinah=hard?720000:570000;
  return level({label:hard?'Conquest · Hard':'Conquest',cp:hard?220:180,kinah,pick,
   sections:[
    {title:'Heroic drops',rows:[
     total('heroic','Any Ancient Spirit piece',best),...heroic(best),
     drop('heroic','Wrathful Curse',key,.4,curse),
     ...(hard?[drop('heroic',trophy.heroic[1],{mid:[],boss:.015},.2,[trophy.heroic])]:[]),
     drop('heroic','Rampaging Fearsome Mind',{mid:[],boss:.0001},1,fearsome)]},
    {title:'Unique drops',rows:[
     total('unique','Any '+set+' piece',gear),...unique(gear),
     drop('unique','Wrathful Mind, Will or Ego',key,.2,wrath,{note:'1 in 4 bound'}),
     drop('unique',trophy.wings[1],prize,share,[trophy.wings]),
     drop('unique',trophy.art[1],prize,share,[trophy.art]),
     radiant(),drop('unique',refining[0][1],stone,.00745156,refining),fragments(7)]}],
   bosses:bosses.map(([name,art],i)=>{
    const last=i===bosses.length-1;
    return {name,art,role:last?'Final boss':'Mini boss '+(i+1),kinah:kinah/bosses.length,
     stats:[['Heroic gear',last?best.boss:best.mid[0],'heroic'],['Unique gear',last?gear.boss:gear.mid[0],'unique'],
      ['Curse, Mind, Will or Ego',last?key.boss:key.mid[0],'unique']]};
   }),
   note:hard?'Hard doubles the chance of Ancient Spirit gear.':'Unique gear drops as often here as on Hard.'});
 }
 const cradle={set:'Afflicted Bakarma',
  heroic:pool=>[
   drop('heroic','Ancient Spirit weapon',pool,.4/9,words('Ancient Spirit',{Greatsword:110120011,Longsword:110220011,Dagger:110320011,
    Bow:110420011,Spellbook:110520011,Orb:110620011,Mace:110720011,Staff:110820011,Fist:110920011})),
   drop('heroic','Ancient Spirit Breastplate',pool,.3,[[210120011,'Ancient Spirit Breastplate']]),
   drop('heroic','Ancient Spirit Pauldrons',pool,.3,[[210420011,'Ancient Spirit Pauldrons']])],
  unique:pool=>[
   drop('unique','Afflicted Bakarma weapon',pool,.05108698,words('Afflicted Bakarma',{Claymore:110130086,Sword:110230086,Kukri:110330086,
    Longbow:110430086,Dogma:110530086,Jewel:110630086,Mace:110730086,Staff:110830086,Gauntlet:110930086})),
   drop('unique','Afflicted Bakarma Ring',pool,.22988615,[[310330097,'Afflicted Bakarma Ring']]),
   drop('unique','Afflicted Bakarma Earrings',pool,.17240307,[[310230097,'Afflicted Bakarma Earrings']]),
   drop('unique','Afflicted Bakarma Necklace',pool,.137928,[[310130095,'Afflicted Bakarma Necklace']])],
  trophy:{heroic:[503700137,'Artwork: Wrathful Cradle of Nihility'],wings:[602460008,'Sealed Dead Ego Wings'],art:[514310122,'Artwork: Cradle of Nihility']},
  bosses:[['Multiverse Veltiras','veltiras'],['Solemn Valkan','valkan'],['Afflicted Bakarma','afflicted-bakarma']],
  pick:{every:28,text:'Afflicted Bakarma Necklace, Earrings or Ring, or a Substance Change Voucher',
   items:[[310130095,'Afflicted Bakarma Necklace'],[310230097,'Afflicted Bakarma Earrings'],[310330097,'Afflicted Bakarma Ring'],voucher(632510024)]}
 };
 const durvati=[['Breastplate',210130094,.08474725],['Greaves',210230093,.11299822],['Helm',210330093,.13559423],['Pauldrons',210430093,.13559423],
  ['Gloves',210530093,.16948596],['Boots',210630093,.13559422],['Cloak',210730093,.16948596],['Guard',115030084,.05649993]];
 const dramata={set:'Durvati',
  heroic:pool=>[['Guard',115020011,.4],['Greaves',210220011,.3],['Helm',210320011,.3]].map(([slot,id,share])=>
   drop('heroic','Ancient Spirit '+slot,pool,share,[[id,'Ancient Spirit '+slot]])),
  unique:pool=>durvati.map(([slot,id,share])=>drop('unique','Durvati '+slot,pool,share,[[id,'Durvati '+slot]])),
  trophy:{heroic:[503700138,"Artwork: Wrathful Dying Dramata’s Nest"],wings:[602460009,'Sealed Dramata Nest Wings'],art:[514310053,"Artwork: Dying Dramata’s Nest"]},
  bosses:[['Manager Nasium','nasium'],['Broodkeeper Nayatman','nayatman'],['Decaying Durvati','durvati']],
  pick:{every:28,text:'Any Durvati armor piece except the Guard, or a Substance Change Voucher',
   items:[...durvati.slice(0,-1).map(([slot,id])=>[id,'Durvati '+slot]),voucher(632510023)]}
 };

 // Arcana cards. Four slots share three quarters of a pool, the two rarer slots the rest.
 const seasonSets=[['Punishment',5],['Protection',6],['Indomitability',7]];
 const slots={Bell:53514300,Compass:53513300,Mirror:53515300,Parchment:53512300,Chalice:53511300,Scales:53516300};
 const classicArt={Bell:'Bell',Compass:'Compass',Mirror:'Mirror',Parchment:'Parchment',Chalice:'Grail'};
 const card=(slot,pool,share)=>drop('unique',slot,pool,share,seasonSets.map(([set,n])=>[slots[slot]*10+n,slot+' of '+set]));
 const classic=(slot,pool,share)=>drop('unique',slot,pool,share,[['Vigor',1,'PveSet2'],['Magic',2,'DefenceSet2']].map(([set,n,art])=>
  [slots[slot]*10+n,slot+' of '+set,shop('Icon_Arcana_'+classicArt[slot]+'_u_'+art)]));
 const total=(grade,label,pool,note='')=>({grade,label,...odds(pool,1),each:null,items:[],total:true,note});
 function trial(i,{cp,kinah,bound=false,pool,rows,max,bosses,pick=null,note}){
  return level({label:'Stage '+(i+1),cp,kinah,bound,pick,note,
   sections:rows.length?[{title:'Unique Arcana',rows:[total('unique','Any Unique card',pool),...rows]},{title:'Unique materials',rows:[...(cp>=180?[radiant()]:[]),fragments(max)]}]:
    [{title:'Unique drops',rows:[fragments(max)]}],
   bosses:bosses.map(([name,art],n)=>{
    const last=n===bosses.length-1;
    return {name,art,role:last?'Final boss':'Mini boss '+(n+1),kinah:kinah/bosses.length,bound,
     stats:[...(rows.length?[['Unique Arcana',last?pool.boss:pool.mid[0],'unique']]:[]),['Amplify Stone Fragments',.2,'unique']]};
   })});
 }
 const temple=[0,1,2].map(i=>{
  const pool=three([.3,.4,.5][i],[.9,1.2,1.5][i]);
  return trial(i,{cp:180+30*i,kinah:600000+60000*i,pool,max:22,
   rows:[...['Bell','Compass','Mirror','Parchment'].map(slot=>card(slot,pool,.0625)),...['Chalice','Scales'].map(slot=>card(slot,pool,.125/3))],
   bosses:[['Singing Ellyde','ellyde'],['Deep Sea Pydeon','pydeon'],['Submerged Emon','emon']],
   pick:{every:28,text:'Substance Change Voucher',items:[voucher(602500004)]},
   note:'Sets of Punishment, Protection and Indomitability. All cards are bound.'});
 });
 const classicStages=(pair,bosses)=>[0,1].map(i=>{
  const pool=three(.2,.6);
  return trial(i,{cp:i?100:60,kinah:i?480000:300000,bound:!i,pool,max:i?22:12,bosses,
   rows:i?[...pair.map(slot=>classic(slot,pool,.1875)),classic('Chalice',pool,.125)]:[],
   note:i?'Vigor and Magic sets. All cards are bound.':'This stage has no Unique cards. They start at Stage 2.'});
 });

 // Eternal Ludra's Unique gear: [id, name, picture, share of the pool without the Abyssal Bracelet].
 const ludraSets={
  'Abyssal':[
    [310330062,'Abyssal Ring','Icon_ACC_Ring_n_02',0.0170854],[210530058,'Abyssal Gloves','Icon_GM_0108_T04_Gloves',0.0128148],
    [210730058,'Abyssal Cloak','Icon_GM_0108_T04_Cape',0.0128148],[310230062,'Abyssal Earrings','Icon_ACC_ER_Sun_02',0.0128148],
    [210330058,'Abyssal Helm','Icon_GM_0108_T04_Helmet',0.0102508],[210430058,'Abyssal Pauldrons','Icon_GM_0108_T04_Shoulder',0.0102508],
    [210630058,'Abyssal Boots','Icon_GM_0108_T04_Boots',0.0102508],[310130060,'Abyssal Necklace','Icon_ACC_NL_Sun_02',0.0102508],
    [210230058,'Abyssal Greaves','Icon_GM_0108_T04_Pants',0.0085427],[210130058,'Abyssal Breastplate','Icon_GM_0108_T04_Torso',0.0064074],
    [115030058,'Abyssal Guard','Icon_Weapon_Guarder_U_009',0.0042716],[110130060,'Abyssal Claymore','Icon_Equip_WP_L_GS_0086_T06',0.003797],
    [110230060,'Abyssal Longsword','Icon_WP_SW_0086_T06',0.003797],[110330060,'Abyssal Dagger','Icon_Equip_WP_L_DA_0086_T06',0.003797],
    [110430060,'Abyssal Bow','Icon_WP_BW_0086_T06',0.003797],[110530060,'Abyssal Spellbook','Icon_WP_MB_0086_T06',0.003797],
    [110630060,'Abyssal Orb','Icon_WP_OR_0086_T06',0.003797],[110730060,'Abyssal Mace','Icon_WP_MA_0086_T06',0.003797],
    [110830060,'Abyssal Staff','Icon_WP_ST_0086_T06',0.003797],[110930060,'Abyssal Gauntlet',0,0.003797]],
  'Enraged Kromede':[
    [310330053,'Enraged Kromede Ring','Icon_ACC_Ring_0053',0.0170854],[310230053,'Enraged Kromede Earrings','Icon_ACC_ER_0053',0.0128148],
    [310130051,'Enraged Kromede Necklace','Icon_ACC_NL_0053',0.0102507],[110130051,'Enraged Kromede Claymore','Icon_Equip_WP_L_GS_0041_T06',0.003797],
    [110230051,'Enraged Kromede Sword','Icon_WP_SW_0041_T06',0.003797],[110330051,'Enraged Kromede Silver Dagger','Icon_WP_DA_0041_T06',0.003797],
    [110430051,'Enraged Kromede Longbow','Icon_WP_BW_0041_T06',0.003797],[110530051,'Enraged Kromede Spellbook','Icon_Equip_WP_L_MB_0041_T06',0.003797],
    [110630051,'Enraged Kromede Jewel','Icon_Equip_WP_L_OR_0041_T06',0.003797],
    [110730051,'Enraged Kromede Warhammer','Icon_Equip_WP_L_MA_0041_T06',0.003797],[110830051,'Enraged Kromede Rod','Icon_WP_ST_0041_T06',0.003797],
    [110930051,'Enraged Kromede Gauntlet',0,0.003797]],
  'Nuakum':[
    [210530053,'Nuakum Gloves','Icon_Equip_AR_L_Idris_01_Gloves',0.0128148],[210730053,'Nuakum Cloak','Icon_Equip_AR_L_Idris_01_Cape',0.0128148],
    [210330053,'Nuakum Helm','Icon_Equip_AR_L_Idris_01_Helmet',0.0102507],[210430053,'Nuakum Pauldrons','Icon_Equip_AR_L_Idris_01_Shoulder',0.0102507],
    [210630053,'Nuakum Boots','Icon_Equip_AR_L_Idris_01_Boots',0.0102507],[210230053,'Nuakum Greaves','Icon_Equip_AR_L_Idris_01_Pants',0.0085427],
    [210130053,'Nuakum Breastplate','Icon_Equip_AR_L_Idris_01_Torso',0.0064074],[115030053,'Nuakum Guard','Icon_Weapon_Guarder_L_012',0.0042716]],
  'Aulamus':[
    [310330052,'Aulamus Ring','Icon_ACC_Ring_0072',0.0293539],[310230052,'Aulamus Earrings','Icon_ACC_ER_0072',0.0220154],
    [310130050,'Aulamus Necklace','Icon_ACC_NL_0072',0.0176123],[110130050,'Aulamus Greatsword','Icon_Equip_WP_L_GS_0028_T05',0.0065237],
    [110230050,'Aulamus Longsword','Icon_WP_SW_0028_T05',0.0065237],[110330050,'Aulamus Dagger','Icon_WP_DA_0028_T05',0.0065237],
    [110430050,'Aulamus Bow','Icon_WP_BW_0028_T05',0.0065237],[110530050,'Aulamus Spellbook','Icon_WP_MB_0028_T05',0.0065237],
    [110630050,'Aulamus Orb','Icon_WP_OR_0028_T05',0.0065237],[110730050,'Aulamus Mace','Icon_WP_MA_0028_T05',0.0065237],
    [110830050,'Aulamus Staff','Icon_WP_ST_0028_T05',0.0065237],[110930050,'Aulamus Fist',0,0.0065237]],
  'Vakron':[
    [210530052,'Vakron Gloves','Icon_Equip_AR_L_0028_T05_Gloves',0.0220154],[210730052,'Vakron Cloak','Icon_Equip_AR_L_0028_T05_Cape',0.0220154],
    [210330052,'Vakron Helm','Icon_Equip_AR_L_0028_T05_Helmet',0.0176123],[210430052,'Vakron Pauldrons','Icon_Equip_AR_L_0028_T05_Shoulder',0.0176123],
    [210630052,'Vakron Boots','Icon_Equip_AR_L_0028_T05_Boots',0.0176123],[210230052,'Vakron Greaves','Icon_Equip_AR_L_0028_T05_Pants',0.0146769],
    [210130052,'Vakron Breastplate','Icon_Equip_AR_L_0028_T05_Torso',0.0110077],[115030052,'Vakron Guard','Icon_Weapon_Guarder_U_003',0.0073392]],
  'Bakarma':[
    [210530038,'Bakarma Gloves','Icon_GM_0059_T05_Gloves',0.0378176],[210730038,'Bakarma Cloak','Icon_GM_0059_T05_Cape',0.0378176],
    [210330038,'Bakarma Helm','Icon_GM_0059_T05_Helmet',0.0302633],[210430038,'Bakarma Pauldrons','Icon_GM_0059_T05_Shoulder',0.0302633],
    [210630038,'Bakarma Boots','Icon_GM_0059_T05_Boots',0.0302633],[210230038,'Bakarma Greaves','Icon_GM_0059_T05_Pants',0.025216],
    [210130038,'Bakarma Breastplate','Icon_GM_0059_T05_Torso',0.0189136],[115030038,'Bakarma Guard','Icon_Weapon_Guarder_L_011',0.0126101]],
  'Berk':[
    [310330051,'Berk Ring','Icon_ACC_Ring_0066',0.050432],[310230051,'Berk Earrings','Icon_ACC_ER_0066',0.0378176],
    [310130049,'Berk Necklace','Icon_ACC_NL_0066',0.0302633]],
  'Rupture':[
    [110130049,'Rupture Claymore','Icon_Equip_WP_L_GS_0031_T06',0.011209],[110230049,'Rupture Sword','Icon_WP_SW_0031_T06',0.011209],
    [110330049,'Rupture Knife','Icon_WP_DA_0031_T06',0.011209],[110430049,'Rupture Longbow','Icon_WP_BW_0031_T06',0.011209],
    [110530049,'Rupture Tome','Icon_WP_MB_0031_T06',0.011209],[110630049,'Rupture Jewel','Icon_WP_OR_0031_T06',0.011209],
    [110730049,'Rupture Warhammer','Icon_WP_MA_0031_T06',0.011209],[110830049,'Rupture Rod','Icon_WP_ST_0031_T06',0.011209],
    [110930049,'Rupture Gauntlet',0,0.011209]]
 };
 const ludraWeapons=[
    [110120003,'Ludra’s Blade of Extinction',shop('Icon_WP_GS_0108_T06')],[110220003,'Ludra’s Scale Sword',shop('Icon_WP_SW_0108_T06')],
    [110320003,'Ludra’s Claw',shop('Icon_WP_DA_0108_T06')],[110420003,'Ludra’s Fatal Bow',shop('Icon_WP_BW_0108_T06')],
    [110520003,'Ludra’s Grimoire',shop('Icon_WP_MB_0108_T06')],[110620003,'Ludra’s Abyssal Jade',shop('Icon_WP_OR_0108_T06')],
    [110720003,'Ludra’s Fatal Mace',shop('Icon_WP_MA_0108_T06')],[110820003,'Ludra’s Heavenbound Staff',shop('Icon_WP_ST_0108_T06')],
    [110920003,'Ludra’s Fist of Extinction']];
 const sure={mid:[],boss:1};
 function ludra(i){
  const hard=i===2,bracelet=[0,.1,.2][i],points=[8,4,2][i],draws=hard?[1-bracelet,1]:[1-bracelet];
  // Hard rolls a second time on the pool without the Bracelet.
  const roll=share=>{const rolls=draws.map(w=>w*share);return {p:any(rolls),mean:rolls.reduce((a,b)=>a+b,0)}};
  const prize={mid:[],boss:.025},main={mid:[],boss:.15};
  const gear=Object.entries(ludraSets).map(([set,pieces])=>({grade:'unique',label:set+' gear',...roll(pieces.reduce((n,x)=>n+x[3],0)),each:null,
   note:pieces.length+' pieces',items:pieces.map(([id,name,art,share])=>({id,name,art:art?shop(art):shelf(id),p:roll(share).p}))}));
  return level({label:['Easy','Normal','Hard'][i],cp:[160,180,200][i],kinah:1000000,weekly:1,scope:'Only Eternal Ludra pays rewards',
   note:['No enrage timer and no revive limit. No Abyssal Bracelet, Artwork or wings.','Same Ludra weapon chance as Hard, with one Unique gear drop per reward.',
    'Two Unique gear drops per reward and twice the Bracelet chance of Normal.'][i],
   hint:'One final boss kill a week, shared by Easy, Normal and Hard. Ludra and Abyssal gear is bound.',
   sections:[
    {title:'Raid drops',rows:[
     total('unique','Any Ludra weapon or guard',main),
     drop('unique','Ludra weapon',main,.5/9,ludraWeapons),
     drop('unique','Ludra’s Heart',main,.5,[[115020003,'Ludra’s Heart',shop('Icon_Weapon_Guarder_U_010')]],{note:'Guard'}),
     ...(i?[drop('heroic','Artwork: Abyssal Ludra',prize,1,[[514310109,'Artwork: Abyssal Ludra',shop('icon_AD_pic_A_u_MOB_Durbati_01_V01')]]),
      drop('unique','Abyssal Bracelet',{mid:[],boss:bracelet},1,[[310430041,'Abyssal Bracelet',shop('Icon_ACC_Bracelet_n_02')]]),
      drop('unique','Sealed Abyssal Waves Wings',prize,1,[[602460007,'Sealed Abyssal Waves Wings',shop('Icon_G_Item_Craft_Wing_A_u_007')]])]:[])]},
    {title:'Unique gear and materials',rows:[...gear,
     drop('unique','Wrathful Mind, Will or Ego',sure,1/3,wrath,{note:'7 in 10 bound'}),
     drop('unique',refining[0][1],{mid:[],boss:.0353},1,refining),
     drop('unique','Amplify Stone Fragments',sure,1,amplify,{mean:null,note:'Bound · 4–9 pieces'})]}],
   bosses:[...[['Central Abyss Fusion Reactor','reactor'],['Isolation Specialist Rahu','2301006'],['Abyssal Wings Ketu','2301007']].map(([name,art],n)=>
     ({name,art,role:'Boss '+(n+1),stats:[],empty:'No rewards'})),
    {name:'Eternal Ludra',art:'2301014',role:'Final boss',kinah:1000000,stats:[['Ludra weapon or guard',.15,'unique'],['Unique gear',draws.length,'unique'],
     ...(i?[['Artwork, or wings',.025,'heroic']]:[])]}],
   pick:{every:points,text:'Substance Change Voucher: Ludra. Three of them and 5,000,000 Kinah make Ludra’s Bracelet.',items:[voucher(0)]}});
 }
 // Announced by NC without chances. Nothing here is estimated.
 const muspel=[0,1,2].map(i=>level({label:['Easy','Normal','Hard'][i],cp:[280,320,360][i],kinah:null,opens:'27 Jan 2027',group:'10 players',
  scope:'Announced by NC',note:['Combat Power is planned and may change.','Drops the same gear as Hard. Combat Power is planned and may change.',
   'Adds a guaranteed-reward ticket over Normal. Combat Power is planned and may change.'][i],
  hint:'Names from NC’s Season 2 Preview. Chances follow once the raid is live on Global.',
  sections:[{title:'Announced drops',rows:[['heroic','Muspel Bracelet'],['heroic','Heroic crafting materials'],['heroic','Heroic Sanctuary Artwork'],['unique','Unique Brooch']]
   .map(([grade,label])=>({grade,label,p:null,mean:null,each:null,items:[],note:'Chance not known yet'}))}],
  bosses:[['Iscariel','iscariel','Gatekeeper'],['Kaldrix','kaldrix','Final boss']].map(([name,art,role])=>({name,art,role,stats:[],empty:'Rewards not known yet'}))}));

 const routes=[
  {name:'Dying Dramata’s Nest',type:'Expedition',art:'durvati',guide:'dying-dramatas-nest',levels:[expedition(false,dramata),expedition(true,dramata)]},
  {name:'Cradle of Nihility',type:'Expedition',art:'afflicted-bakarma',guide:'cradle-of-nihility',levels:[expedition(false,cradle),expedition(true,cradle)]},
  {name:'Submerged Life Temple',type:'Transcendence',art:'emon',guide:'sunken-temple-of-life',levels:temple},
  {name:'Deus Research Base',type:'Transcendence',art:'2320601',guide:'deus-research-base',
   levels:classicStages(['Bell','Compass'],[['Nazmun','2320615'],['Gelcos','2320616'],['Atiel','2320601']])},
  {name:'Shattered Arkanis',type:'Transcendence',art:'2330709',guide:'shattered-arkanis',
   levels:classicStages(['Mirror','Parchment'],[['Siliator of Deceit','2330707'],['Ruthilis of Pain','2330708'],['Talisra of the Void','2330709']])},
  {name:'Abyssal Forge: Ludra',type:'Raids',art:'2301014',guide:'ludra',levels:[0,1,2].map(ludra)},
  {name:'Chalice of Muspel',type:'Raids',art:'kaldrix',guide:'chalice-of-muspel',levels:muspel}
 ];
 const loot={routes,odds,drop,level,shelf,shop};
 if(typeof module==='object'&&module.exports)module.exports=loot;else window.XianDungeonLoot=loot;
})();

// Windows only. Global Season 2, full clears. Loot tables live in dungeon-loot.js.
// Sources and assumptions are documented in docs/DUNGEON_PLANNER.md.
(()=>{
 'use strict';
 const {routes}=typeof module==='object'&&module.exports?require('./dungeon-loot.js'):window.XianDungeonLoot||{};
 function runBreakdown(claims,double){
   if(!claims)return 'No runs planned';
   if(!double||claims===1)return claims===1?'1 single reward':'1 reward per run';
   const pairs=Math.floor(claims/2);
   return claims%2?pairs+' double + 1 single':'2 rewards per run';
 }
 const count=n=>Number.isSafeInteger(n)&&n>=0;
 const chance=(p,n)=>!n||!p?0:p===1?1:-Math.expm1(n*Math.log1p(-p));
 function inventory(name,main,stock,alt){
   const own=name==='XIAN',energy=own?main:alt?.energy,items=own?stock?.charges:alt?.odyleItems;
   const basic=count(energy?.count)?energy.count:null,charged=count(energy?.extra)?energy.extra:null;
   const packs=(big,small)=>count(big)&&count(small)?{big,small,sum:big*40+small*10}:null;
   const bag=own?packs(items?.Large,items?.Small):packs(items?.count,items?.extra);
   const storage=own?packs(items?.StoredLarge,items?.StoredSmall):null;
   const live=basic!=null&&charged!=null?basic+charged:null;
   return {basic,charged,live,bag,storage,energyAt:energy?.at,bagAt:own?stock?.at:items?.at};
 }
 function plan(input,level,{packs=true,stored=true,double=true,limit=null}={}){
   const total=input.live==null?null:input.live+(packs?input.bag?.sum||0:0)+(stored?input.storage?.sum||0:0);
   const perRun=double?2:1;
   const result=(claims,more)=>({claims,runs:Math.ceil(claims/perRun),total,kinah:level.kinah==null?null:claims*level.kinah,...more,
     rows:level.rows.map(r=>({...r,expected:r.mean==null?null:r.mean*claims,any:r.p==null?null:chance(r.p,claims)}))});
   // A weekly raid is limited by its kills. Energy refills between weeks, so only the next clear is checked.
   if(level.weekly){
     const need=40*perRun,ready=total==null?null:total>=need;
     return result(count(limit)&&limit?limit:perRun*level.weekly,{max:null,need,ready,left:ready?total-need:null});
   }
   if(total==null)return null;
   const max=Math.floor(total/40),claims=count(limit)?Math.min(max,limit):max;
   return result(claims,{max,left:total-40*claims});
 }
 const fmt=(n,d=0)=>n==null?'—':n.toLocaleString('en-US',{maximumFractionDigits:d});
 // Rare weapons need a third decimal. A tiny miss chance never reads as certain.
 const pct=p=>p==null?'—':p<1&&p>=.99995?'>99.99%':fmt(100*p,p<.001?3:2)+'%';
 // One boss can roll more than once: 120% is one sure drop and a 20% chance of a second.
 const rate=c=>{const sure=Math.floor(c+1e-9),rest=c-sure;return sure?sure+' sure'+(rest>1e-9?' + '+pct(rest):''):pct(c)};
 if(typeof module==='object'&&module.exports){module.exports={routes,inventory,plan,chance,runBreakdown,pct,rate};return}
 const chest='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M3 11V8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v3M3 11h18v8H3zM7 5v14M17 5v14"/><path d="M10 10h4v4h-4z" fill="currentColor"/></svg>';
 const crown='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="m3 7 4.5 4L12 5l4.5 6L21 7l-2 11H5z"/></svg>';
 // Weapon groups list one weapon per class in this order.
 const jobs=['Gladiator','Templar','Assassin','Ranger','Sorcerer','Spiritmaster','Cleric','Chanter','Brawler'];
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
 const art=src=>{const i=el('img');i.alt='';i.src='assets/'+src;return i};
 const runLimits=new Map();
 const stamp=t=>count(t)&&t?new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'unknown';
 function mount(views,name,cp,job){
   const key='xian.dungeons.v1.'+name;
   let saved={};
   try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
   const root=document.createElement('article');
   root.className='dg-plan';
   root.innerHTML=`
    <div class="dg-controls">
      <label>Dungeon<select class="dg-route"></select></label>
      <label>Difficulty<select class="dg-level"></select></label>
      <label>Rewards per run<select class="dg-double"><option value="1">1 × 40</option><option value="2">2 × 40 · Member</option></select></label>
      <label><span data-dg="runsLabel">Plan runs</span><input class="dg-runs" type="number" step="1" min="1" placeholder="All" aria-label="Plan runs, leave blank for all available runs"></label>
      <button type="button" class="dg-max">Max</button>
    </div>
    <div class="dg-summary">
      <div><span data-dg="l0"></span><strong data-dg="runs"></strong><small data-dg="split"></small></div>
      <div><span data-dg="l1"></span><strong><b data-dg="claims"></b><em data-dg="capacity"></em></strong><small data-dg="claimCost"></small></div>
      <div><span data-dg="l2"></span><strong><img alt="" src="assets/xian-app-energy.webp"><b data-dg="left"></b></strong><small data-dg="extra"></small></div>
      <div><span data-dg="l3"></span><strong><img class="dg-coin" alt="" src="assets/checklist/kina.png"><b data-dg="cash"></b></strong><small data-dg="cashInfo"></small></div>
      <i class="dg-boss" aria-hidden="true"></i>
    </div>
    <div class="dg-grid">
      <section>
        <div class="dg-heading"><b><img alt="" src="assets/xian-app-energy.webp">Odyle Energy</b><span data-dg="owner"></span></div>
        <div class="dg-stat"><span>Basic + charged</span><b data-dg="live"></b></div>
        <div class="dg-pack"><label><input type="checkbox" class="dg-bag">Inventory</label><b data-dg="bag"></b></div>
        <div class="dg-pack dg-stored"><label><input type="checkbox" class="dg-storage">Storage</label><b data-dg="storage"></b></div>
        <div class="dg-stat"><span>Extra energy</span><b class="dg-pack-total"><small data-dg="packBonus"></small><span data-dg="packed"></span></b></div>
        <div class="dg-stat dg-sum"><span><img src="assets/xian-app-energy.webp" alt="">Total included</span><b data-dg="total"></b></div>
        <div class="dg-ready" hidden><svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="10" r="8"/><path d="m6.5 10 2.4 2.5 4.7-5"/></svg><div><b>Enough energy</b><small data-dg="budget"></small></div></div>
        <p data-dg="stamp"></p>
        <p class="dg-warn" data-dg="missing"></p>
      </section>
      <section class="dg-loot" data-part="0"></section>
    </div>
    <section class="dg-loot dg-wide" data-part="1"></section>
    <section class="dg-perf"></section>
    <section class="dg-foes">
      <div class="dg-heading"><b>${crown}Bosses</b><button type="button" class="dg-guide">Boss guide</button></div>
      <div class="dg-foe-list"></div>
      <div class="dg-pick"><span class="dg-pick-art"></span><div><b data-dg="pickTitle"></b><small data-dg="pickText"></small></div><span data-dg="pickPlan"></span></div>
    </section>
    <div class="dg-hint" data-dg="hint"></div>`;
   views.append(root);
   const q=s=>root.querySelector(s),out=(id,v)=>{q('[data-dg="'+id+'"]').textContent=v};
   const route=q('.dg-route'),level=q('.dg-level'),mult=q('.dg-double'),packs=q('.dg-bag'),stored=q('.dg-storage'),runs=q('.dg-runs');
   for(const type of new Set(routes.map(r=>r.type))){
     const group=el('optgroup');group.label=type==='Expedition'?'Expeditions':type;
     routes.forEach((r,i)=>{if(r.type===type)group.append(new Option(r.name,i))});
     route.append(group);
   }
   route.selectedIndex=count(saved.route)&&routes[saved.route]?saved.route:1;
   runs.value=runLimits.get(name)||'';
   mult.value=saved.double===false?'1':'2';
   packs.checked=saved.packs!==false;
   stored.checked=name==='XIAN'&&saved.stored!==false;
   q('.dg-stored').hidden=name!=='XIAN';
   out('owner',name);
   function levels(preferred){
     const rows=routes[route.selectedIndex].levels;
     level.replaceChildren(...rows.map((r,i)=>new Option(r.label,i)));
     level.selectedIndex=count(preferred)&&rows[preferred]?preferred:Math.max(0,rows.findLastIndex(r=>cp>=r.cp*1000));
   }
   levels(saved.level);
   const open=new Set(),own=jobs.indexOf(job);
   function lootRow(r){
     const tr=el('tr',r.grade),first=tr.insertCell(),many=r.items.length>1,mine=many&&own>=0?r.items.find(x=>Math.floor(x.id/1e5)===1101+own):null;
     const label=el(many?'button':'span','dg-drop'),text=el('span','dg-name',r.label);
     const each=r.each??mine?.p,about=many&&each!=null?(mine?mine.name.replace(/^.* /,'')+' ':'')+pct(each)+(mine?'':' each'):'';
     const note=[r.each==null?r.note:about,r.each==null?about:r.note].filter(Boolean).join(' · ');
     if(note)text.append(el('small','',note));
     label.append(r.items.length?art((mine||r.items[0]).art):el('i','dg-gem'),text);
     first.append(label);
     for(const v of [pct(r.p),r.any===1&&r.p<1?'>99.99%':pct(r.any),r.expected>0&&r.expected<.005?'<0.01':fmt(r.expected,2)])tr.insertCell().textContent=v;
     if(r.total)tr.classList.add('dg-any');
     if(!many)return [tr];
     const key=route.value+'/'+r.label,more=el('tr','dg-more '+r.grade),cell=more.insertCell(),list=el('ul');
     cell.colSpan=4;
     for(const x of r.items){const li=el('li',x===mine?'dg-own':'');li.append(art(x.art),el('span','',x.name));if(x.p!=null)li.append(el('em','',pct(x.p)));if(x===mine)li.title='Your class weapon';list.append(li)}
     cell.append(el('p','',r.each==null?'Chance per reward':pct(r.each)+' each per reward'),list);
     const set=on=>{label.setAttribute('aria-expanded',String(on));more.hidden=!on};
     label.type='button';label.onclick=()=>{const on=more.hidden;on?open.add(key):open.delete(key);set(on)};
     set(open.has(key));
     return [tr,more];
   }
   function loot(row,rows){
     root.querySelectorAll('.dg-loot').forEach((box,i)=>{
       const part=row.sections[i],mine=rows.filter(r=>r.section===i);
       box.hidden=!part;box.replaceChildren();
       if(!part)return;
       const head=el('div','dg-heading'),title=el('b');
       title.innerHTML=chest;title.append(part.title);
       head.append(title,el('span','',i?row.scope||'Per reward covers all '+row.bosses.length+' bosses':row.label+' · '+row.cp+'K CP'));
       const tables=el('div','dg-tables'),half=i&&mine.length>3?Math.ceil(mine.length/2):mine.length;
       for(const list of [mine.slice(0,half),mine.slice(half)]){
         if(!list.length)continue;
         const table=el('table'),top=table.createTHead().insertRow();
         for(const h of ['Item','Per reward','At least 1','Avg. items']){const th=el('th','',h);th.scope='col';top.append(th)}
         table.createTBody().append(...list.flatMap(lootRow));tables.append(table);
       }
       box.append(head,tables);
       if(!i)box.append(el('p','',row.note));
     });
   }
   function foes(row,p){
     q('.dg-foe-list').dataset.count=row.bosses.length;
     q('.dg-foe-list').replaceChildren(...row.bosses.map(b=>{
       const card=el('div','dg-foe'),photo=el('i','dg-photo'),text=el('div'),stats=el('dl');
       photo.setAttribute('aria-hidden','true');photo.style.backgroundImage='url("assets/guides/'+b.art+'.webp")';
       for(const [label,c,grade] of b.stats){const line=el('div',grade);line.append(el('dt','',label),el('dd','',rate(c)));stats.append(line)}
       if(b.empty)stats.append(el('div','dg-none',b.empty));
       if(b.kinah==null){text.append(el('small','',b.role),el('b','',b.name),stats);card.append(photo,text);return card}
       const pay=el('div','dg-pay'),coin=art('checklist/'+(b.bound?'kina-bound':'kina')+'.png'),sum=el('dd');
       sum.append(coin,fmt(b.kinah));pay.append(el('dt','',b.bound?'Bound Kinah':'Kinah'),sum);stats.append(pay);
       text.append(el('small','',b.role),el('b','',b.name),stats);card.append(photo,text);return card;
     }));
     q('.dg-pick').hidden=!row.pick;
     if(!row.pick)return;
     q('.dg-pick-art').replaceChildren(...row.pick.items.map(([id,label,src])=>{const i=art(src||'storage/'+id+'.webp');i.title=label;return i}));
     out('pickTitle','Guaranteed after '+row.pick.every+' rewards');
     out('pickText',row.pick.text);
     out('pickPlan',p?'This plan: '+fmt(p.claims)+' of '+row.pick.every:'');
   }
   let last='',frame=0;
   function draw(){
     frame=0;
     if(!root.isConnected||document.hidden||location.hash!=='#character')return;
     const stock=window.XianDungeonStock?.(),info=inventory(name,window.XianChecklist?.bowInputs?.().energy,stock,window.XianRoster?.member(name)?.values);
     const opts={route:route.selectedIndex,level:level.selectedIndex,double:mult.value==='2',packs:packs.checked,stored:stored.checked};
     const content=routes[opts.route],announced=!!content.levels[opts.level].opens;
     q('.dg-perf').hidden=announced;
     if(!announced)window.XianEclipsePerformance?.dungeon(q('.dg-perf'),{name,title:content.name,bosses:content.levels[opts.level].bosses.map(b=>({name:b.name,art:b.art}))});
     const signature=JSON.stringify([info,opts,runs.value]);
     if(signature===last)return;
     last=signature;
     const row=routes[opts.route].levels[opts.level],n=runs.valueAsNumber;
     const p=plan(info,row,{...opts,limit:count(n)&&n>0?n*(opts.double?2:1):null});
     const raid=!!row.weekly,soon=!!row.opens,perRun=opts.double?2:1;
     const max=p?.max==null?null:Math.ceil(p.max/perRun);
     root.classList.toggle('dg-raid',raid);root.classList.toggle('dg-soon',soon);
     runs.placeholder=raid?'1':max==null?'All':String(max);
     runs.setAttribute('aria-label',raid?'Plan clears, leave blank for one weekly clear':'Plan runs, leave blank for all available runs');
     out('runsLabel',raid?'Plan clears':'Plan runs');
     const labels=soon?['Opens','Group','Combat Power','Drop chances']:[raid?'Clears planned':'Runs needed','Cube rewards',raid?'Energy after one clear':'Energy left','Estimated Kinah'];
     labels.forEach((v,i)=>out('l'+i,v));
     if(soon){
       out('runs',row.opens);out('split','Planned date');
       out('claims',row.group);out('capacity','');out('claimCost','Sanctuary raid');
     }else{
       out('runs',fmt(p?.runs));
       out('split',raid?'1 a week, more with kill tickets':p?runBreakdown(p.claims,opts.double):'Waiting for energy');
       out('claims',fmt(p?.claims));
       out('capacity',!raid&&p&&p.claims<p.max?'of '+fmt(p.max)+' available':'');
       out('claimCost',raid?perRun+' per clear · 40 energy each':p?fmt(p.claims)+' × 40 = '+fmt(40*p.claims)+' energy':'40 energy each');
     }
     q('.dg-boss').style.backgroundImage='url("assets/guides/'+routes[opts.route].art+'.webp")';
     out('left',soon?row.cp+'K':fmt(p?.left));
     const packClaims=p&&!raid?p.max-Math.floor(info.live/40):0;
     out('packBonus',packClaims?'+'+fmt(packClaims)+' reward'+(packClaims===1?'':'s'):'');
     const unspent=p&&p.max-p.claims;
     out('extra',soon?'Planned, may change':raid?(p.ready==null?'Waiting for energy':p.ready?fmt(p.need)+' energy per clear':fmt(p.need-p.total)+' energy short'):!p?'':unspent?fmt(unspent)+' more reward'+(unspent===1?'':'s')+' possible':fmt(40-p.left)+' to next reward');
     out('cash',soon?'—':fmt(p?.kinah));
     out('cashInfo',soon?'Not known yet':fmt(row.kinah)+(row.bound?' bound':'')+' per reward');
     const coin=q('.dg-coin'),src='assets/checklist/'+(row.bound?'kina-bound':'kina')+'.png';
     if(coin.getAttribute('src')!==src)coin.src=src;
     out('live',fmt(info.basic)+' + '+fmt(info.charged));
     for(const id of ['bag','storage']){
       const b=info[id],box=q('[data-dg="'+id+'"]');
       if(!b){box.removeAttribute('aria-label');out(id,'Unknown');continue}
       if(!box.querySelector('img')){
         box.innerHTML='<span><img src="assets/storage/503700031.png" alt=""><b></b> × 40</span><span><img src="assets/storage/503700032.png" alt=""><b></b> × 10</span>';
       }
       const [big,small]=box.querySelectorAll('b');
       big.textContent=fmt(b.big);small.textContent=fmt(b.small);
       box.setAttribute('aria-label',fmt(b.big)+' packs of 40 and '+fmt(b.small)+' packs of 10');
       box.firstChild.classList.toggle('dg-none',!b.big);
       box.lastChild.classList.toggle('dg-none',!b.small);
     }
     const missingPack=opts.packs&&!info.bag||opts.stored&&!info.storage;
     const packed=(opts.packs?info.bag?.sum||0:0)+(opts.stored?info.storage?.sum||0:0);
     out('packed',missingPack?(packed?fmt(packed)+' recorded':'Unknown'):fmt(packed));
     out('total',fmt(p?.total));
     const ready=raid?p.ready:!soon&&p?.claims>0&&(!runs.value||count(n)&&n>0&&n<=max);
     const state=q('.dg-ready');
     state.hidden=!ready;
     if(ready)out('budget',fmt(p.total)+' available · '+(raid?fmt(p.need)+' for one clear':fmt(40*p.claims)+' planned'));
     out('stamp','Energy · '+stamp(info.energyAt)+'   /   Bag · '+stamp(info.bagAt));
     out('missing',info.live==null?'Log in as '+name+' for an energy reading.':!info.bag&&opts.packs?'Inventory unknown. Only recorded amounts count.':opts.stored&&!info.storage?'Storage unknown and excluded.':'');
     loot(row,p?.rows||row.rows);
     foes(row,p);
     q('.dg-guide').dataset.guide=routes[opts.route].guide;
     out('hint',[
       cp&&cp<row.cp*1000?'Below the listed CP requirement.':'',
       !soon&&runs.value&&(!count(n)||!n)?raid?'Enter a whole number above zero.':'Enter a whole number above zero or use Max.':!raid&&!soon&&p&&n>max?'Limited to '+fmt(max)+' runs by available energy.':'',
       'Heroic and Unique drops only.',row.hint||'Energy budget, before weekly Kinah reductions and entry limits.'
     ].filter(Boolean).join(' '));
   }
   function schedule(){if(!frame&&!document.hidden&&location.hash==='#character')frame=requestAnimationFrame(draw)}
   root.onchange=e=>{
     if(e.target===route)levels();
     try{localStorage.setItem(key,JSON.stringify({route:route.selectedIndex,level:level.selectedIndex,double:mult.value==='2',packs:packs.checked,stored:stored.checked}))}catch{}
     schedule();
   };
   runs.oninput=()=>{runLimits.set(name,runs.value);schedule()};
   q('.dg-max').onclick=()=>{runs.value='';runLimits.delete(name);schedule()};
   // The guide list owns its own selection, so use its button instead of a second route.
   q('.dg-guide').onclick=e=>{
     document.querySelector('#guides [data-guide-key="'+e.currentTarget.dataset.guide+'"]')?.click();location.hash='#guides';
   };
   const events=['xian-roster','xian-bow-input','hashchange'];
   events.forEach(id=>window.addEventListener(id,schedule));
   document.addEventListener('visibilitychange',schedule);
   draw();
   return ()=>{events.forEach(id=>window.removeEventListener(id,schedule));document.removeEventListener('visibilitychange',schedule);cancelAnimationFrame(frame)};
 }
 window.XianDungeonPlanner={mount};
})();

// Windows only. Character → Inventory: what the bag and storages are worth on the Bakarma market.
// storage-value.js owns the reading, the prices and the list of items to keep. This file only draws them.
(()=>{
 'use strict';
 const places={1:'Inventory',15:'Character storage',2:'Server storage'};
 const views=[['all','Everything'],['bag',places[1]],['character',places[15]],['server',places[2]]];
 function list(rows,{search='',show='all',sort='total',dir=-1}={}){
  const words=search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter(r=>(show==='all'||(show==='keep')===r.excluded)&&words.every(w=>r.name.toLowerCase().includes(w)))
   .sort((a,b)=>dir*(sort==='name'?a.name.localeCompare(b.name):a[sort]-b[sort])||a.name.localeCompare(b.name));
 }
 function summary(calc){
  const selling=calc.rows.filter(r=>!r.excluded).sort((a,b)=>b.total-a.total);
  const top=selling.slice(0,5).reduce((sum,r)=>sum+r.total,0);
  return {best:selling[0]||null,kept:calc.rows.filter(r=>r.excluded).reduce((sum,r)=>sum+r.total,0),
   top:selling.length>5&&calc.gross?Math.round(100*top/calc.gross):null};
 }
 const reasons={Restricted:'Bound or locked','No current listing':'No current listing',Unverified:'Not on the market'};
 if(typeof module==='object'&&module.exports){module.exports={list,summary};return}
 if(!window.XianInventory)return;
 const api=window.XianInventory,settings='xian.inventory.page.v1';
 const fmt=n=>n==null?'—':n.toLocaleString('en-US');
 const stamp=t=>t?new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'unknown';
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
 const bag='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 10a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M8 21v-5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v5M8 10h8"/></svg>';
 const coin='<img class="dg-coin" alt="" src="assets/checklist/kina.png">';
 function mount(host,name){
  const root=el('article','dg-plan iv-page');host.append(root);
  if(name!=='XIAN'){
   const box=el('section'),head=el('div','dg-heading'),title=el('b','','Inventory');title.insertAdjacentHTML('afterbegin',bag);head.append(title);
   box.append(head,el('p','','Inventory values follow XIAN. The saved readings of '+name+' only hold energy and tickets, not the whole bag.'));
   root.append(box);return ()=>{};
  }
  let opts={view:'all',show:'all',sort:'total',dir:-1};
  try{
   const saved=JSON.parse(localStorage.getItem(settings))||{};
   if(views.some(v=>v[0]===saved.view))opts.view=saved.view;
   if(['all','sell','keep'].includes(saved.show))opts.show=saved.show;
   if(['name','qty','price','total'].includes(saved.sort)){opts.sort=saved.sort;opts.dir=saved.dir===1?1:-1}
  }catch{}
  const save=()=>{try{localStorage.setItem(settings,JSON.stringify(opts))}catch{}};
  let search='',openRest=false;
  root.innerHTML=`
   <div class="dg-summary iv-summary">
    <div><span>Sale value</span><strong>${coin}<b data-iv="gross"></b></strong><small data-iv="top"></small></div>
    <div><span data-iv="feeLabel"></span><strong>${coin}<b data-iv="net"></b></strong><small data-iv="cash"></small></div>
    <div><span>Keeping</span><strong>${coin}<b data-iv="kept"></b></strong><small data-iv="keptInfo"></small></div>
    <div><span>Items to sell</span><strong><b data-iv="count"></b></strong><small data-iv="rest"></small></div>
    <i class="iv-best" aria-hidden="true"></i>
   </div>
   <div class="iv-places" role="group" aria-label="Show items from"></div>
   <section>
    <div class="dg-heading"><b>${bag}Items</b><span data-iv="found"></span>
     <div class="iv-tools">
      <input type="search" class="iv-search" placeholder="Search items" aria-label="Search items" spellcheck="false">
      <select class="iv-show" aria-label="Filter items"><option value="all">All items</option><option value="sell">To sell</option><option value="keep">Keeping</option></select>
      <button type="button" class="iv-all"></button>
      <button type="button" class="iv-refresh">Refresh prices</button>
     </div>
    </div>
    <table><thead><tr></tr></thead><tbody></tbody></table>
    <p class="iv-empty" role="status"></p>
   </section>
   <section class="iv-rest"><button type="button" class="iv-toggle" aria-expanded="false"><b></b><span></span></button><div class="iv-rest-list" hidden></div></section>
   <div class="dg-hint" data-iv="hint"></div>`;
  const q=s=>root.querySelector(s),out=(id,v)=>{q('[data-iv="'+id+'"]').textContent=v};
  const heads=[['name','Item'],['qty','Quantity'],['price','Unit price'],['total','Total Kinah']].map(([id,label])=>{
   const th=el('th'),b=el('button','',label);th.scope='col';b.type='button';
   b.onclick=()=>{opts.dir=opts.sort===id?-opts.dir:id==='name'?1:-1;opts.sort=id;save();draw()};
   th.append(b);q('thead tr').append(th);return {id,th};
  });
  const tiles=views.map(([id,label])=>{
   const b=el('button','iv-place'),text=el('span','',label),sum=el('strong'),info=el('small'),bar=el('i');
   b.type='button';b.append(text,sum,info,bar);b.onclick=()=>{opts.view=id;save();draw()};
   q('.iv-places').append(b);return {id,b,sum,info,bar};
  });
  const find=q('.iv-search'),show=q('.iv-show'),all=q('.iv-all'),refresh=q('.iv-refresh'),body=q('tbody');
  show.value=opts.show;
  find.oninput=()=>{search=find.value;draw()};
  show.onchange=()=>{opts.show=show.value;save();draw()};
  refresh.onclick=()=>api.refresh(true);
  q('.iv-toggle').onclick=()=>{openRest=!openRest;draw()};
  const whereText=where=>[1,15,2].filter(c=>where[c]).map(c=>places[c]+(Object.keys(where).length>1?' '+fmt(where[c]):'')).join(' · ');
  function withNote(parent,r,note){
   api.itemLabel(parent,r);const text=parent.querySelector('.sv-label');
   text.replaceChildren(el('span','iv-name',r.name),el('small','',note));
  }
  // Unchanged rows keep their element, so a pickup never reloads every picture.
  const made=new Map();
  function line(r){
   const key=JSON.stringify([r.name,r.qty,r.price,r.excluded,r.where,r.change]),old=made.get(r.id);
   if(old?.key===key)return old.tr;
   const tr=el('tr',r.excluded?'iv-kept':''),first=tr.insertCell(),label=el('label'),box=el('input');
   box.type='checkbox';box.checked=!r.excluded;box.dataset.item=r.id;box.disabled=!api.snapshot().canEdit;box.setAttribute('aria-label',(r.excluded?'Sell ':'Keep ')+r.name);
   box.onchange=()=>api.toggle(r.id);
   label.append(box);withNote(label,r,(r.excluded?'Keeping · ':'')+whereText(r.where));
   label.title=r.excluded?'Click to sell this item':'Click to keep this item';
   first.append(label);tr.insertCell().textContent=fmt(r.qty);
   const price=tr.insertCell();price.append(el('span','',fmt(r.qty)+' × '+fmt(r.price)));
   const change=r.change==null?0:Number(r.change.toFixed(1));
   if(change){const s=el('small','iv-change',change>999?'>+999%':(change>0?'+':'−')+Math.abs(change).toFixed(1)+'%');s.dataset.sign=Math.sign(change);s.title='Recent price change on aion2.exchange';price.append(s)}
   tr.insertCell().textContent=fmt(r.total);
   made.set(r.id,{key,tr});return tr;
  }
  function draw(){
   if(!root.isConnected||document.hidden||location.hash!=='#character')return;
   const state=api.snapshot(),byView=Object.fromEntries(views.map(([id])=>[id,api.value(id)])),calc=byView[opts.view];
   const focused=document.activeElement?.dataset?.item,info=calc&&summary(calc);
   for(const t of tiles){
    const c=byView[t.id],missing=t.id==='bag'&&!state.hasBag;
    t.b.setAttribute('aria-pressed',String(t.id===opts.view));
    t.sum.textContent=!c||missing?'—':fmt(c.gross);
    t.info.textContent=missing?'Waiting for a reading':!c?'':fmt(c.count)+(c.count===1?' item':' items')+' to sell';
    t.bar.style.width=c&&byView.all?.gross?100*c.gross/byView.all.gross+'%':'0';
   }
   out('gross',calc?fmt(calc.gross):'—');out('net',calc?fmt(calc.net):'—');out('feeLabel','After '+state.fee+'% fee');
   out('top',info?.top?'Top 5 items are '+info.top+'% of it':info?.best?'Lowest listings on Bakarma':'');
   out('cash',calc?.cash?'+ '+fmt(calc.cash)+' stored Kinah':'');
   out('kept',info?fmt(info.kept):'—');
   const kept=calc?calc.rows.length-calc.count:0;
   out('keptInfo',!calc?'':kept?fmt(kept)+(kept===1?' item stays':' items stay')+' with you':'Untick items you want to keep');
   out('count',calc?fmt(calc.count)+(kept?' / '+fmt(calc.rows.length):''):'—');
   out('rest',calc?.rest.length?fmt(calc.rest.length)+' without a sale price':'');
   const art=q('.iv-best'),best=info?.best?.id;
   if(art.dataset.item!==String(best??'')){
    art.dataset.item=best??'';art.replaceChildren();
    if(best){api.itemLabel(art,info.best);art.querySelector('.sv-label')?.remove()}
   }
   const rows=calc?list(calc.rows,{...opts,search}):[];
   for(const {id,th} of heads)th.setAttribute('aria-sort',id===opts.sort?(opts.dir>0?'ascending':'descending'):'none');
   for(const id of made.keys())if(!calc?.rows.some(r=>r.id===id))made.delete(id);
   const next=rows.map(line);
   if(next.length!==body.children.length||next.some((tr,i)=>tr!==body.children[i]))body.replaceChildren(...next);
   if(focused&&document.activeElement?.dataset?.item!==focused)body.querySelector('[data-item="'+focused+'"]')?.focus({preventScroll:true});
   q('table').hidden=!rows.length;
   out('found',calc?fmt(rows.length)+(rows.length===calc.rows.length?'':' of '+fmt(calc.rows.length)):'');
   q('.iv-empty').textContent=rows.length?'':!state.at?window.XianPrivate?.status().available?'Waiting for your storage. Open XIAN Companion on your PC.':'Pair your PC in Settings to see your items.':
    !calc?(state.error?'The market is unavailable right now. Try Refresh prices.':'Waiting for Bakarma prices.'):
    opts.view==='bag'&&!state.hasBag?'Your bag has not been read by this version yet. Enter XIAN from character selection once.':
    calc.rows.length?'No items match this search or filter.':'No items with a current sale price here.';
   // One button for the rows on screen: keep them all, or sell them all when nothing is left to keep.
   const selling=rows.filter(r=>!r.excluded).length;
   all.textContent=selling||!rows.length?'Keep '+(search||opts.show!=='all'?'these':'all'):'Sell '+(search||opts.show!=='all'?'these':'all');
   all.disabled=!rows.length||!state.canEdit;
   all.onclick=()=>{
    // Items kept earlier but not in stock right now stay on the list.
    const keep=new Set(api.excluded());
    for(const r of rows)selling?keep.add(r.id):keep.delete(r.id);
    api.setExcluded(keep);
   };
   refresh.disabled=state.busy;refresh.textContent=state.busy?'Refreshing…':'Refresh prices';
   const rest=calc?.rest||[],more=q('.iv-rest'),toggle=q('.iv-toggle'),box=q('.iv-rest-list');
   more.hidden=!rest.length;toggle.setAttribute('aria-expanded',String(openRest));box.hidden=!openRest;
   toggle.firstChild.textContent='Not included ('+fmt(rest.length)+')';toggle.lastChild.textContent='Bound, or without a current listing';
   if(openRest){
    const key=JSON.stringify(rest);
    if(box.dataset.key!==key){
     box.dataset.key=key;box.replaceChildren(...rest.map(r=>{
      const row=el('div');withNote(row,r,(reasons[r.reason]||r.reason)+' · '+whereText(r.where));
      row.append(el('b','','× '+fmt(r.qty)));return row;
     }));
    }
   }
   out('hint',['Reading '+stamp(state.at),'Prices '+stamp(state.pricesAt)+(state.error?' (market unavailable, saved prices)':''),
    state.selectionError?'Could not save your selection':'','Lowest asking prices on Bakarma, actual sales can differ',
    'Your selection also applies to Calculator → Storage value'].filter(Boolean).join(' · '));
  }
  // Many pickups can arrive in a second. Draw the first at once and the rest together.
  let timer=0,last=0;
  const schedule=()=>{
   if(timer)return;
   const wait=Math.max(0,400-(Date.now()-last));
   timer=setTimeout(()=>{timer=0;last=Date.now();draw()},wait);
  };
  const events=['xian-inventory','hashchange'];
  events.forEach(id=>window.addEventListener(id,schedule));document.addEventListener('visibilitychange',schedule);
  const stop=api.watch(()=>root.isConnected&&location.hash==='#character');
  draw();
  return ()=>{events.forEach(id=>window.removeEventListener(id,schedule));document.removeEventListener('visibilitychange',schedule);clearTimeout(timer);stop()};
 }
 window.XianInventoryPage={mount};
})();

// Global Season 2, 16 Dec 2026. A local practice tool, independent of game input.
window.XianS2=(()=>{
 const tabs=['Ranger','Arcana','Dungeons','Weekly','Market'];
 const dungeons=[['Krao, Urugugu, Fire Temple · Exploration',0],['Draupnir · Exploration',40],['Vakron · Exploration',60],['Horn Den · Exploration',80],['Krao & Draupnir · Normal',40],['Urugugu & Vakron · Normal',60],['Fire Temple & Horn Den · Normal',80],['All six above · Hard',120],['Cradle of Nihility · Normal',180],['Cradle of Nihility · Hard',220],['Deus & Arkanis · 1',60],['Deus & Arkanis · 2',100],['Submerged Life Temple · 1',180],['Submerged Life Temple · 2',210],['Submerged Life Temple · 3',240]];
 const css=`
 body button.x2-open{display:flex!important;align-items:center;justify-content:space-between;width:100%;margin:12px 0;padding:12px 15px;border:1px solid #494052;border-radius:12px;background:linear-gradient(100deg,#26222d,#19181c);color:#e4caff;font:inherit;font-weight:600;cursor:pointer;text-align:left;gap:8px;grid-column:1/-1}
 .x2-open span{font-size:12px;color:#dedbe5;font-weight:500;text-align:right}
 body dialog#xian-season{box-sizing:border-box;position:fixed;inset:0;margin:auto!important;padding:0!important;width:min(690px,95vw)!important;max-width:95vw;max-height:88dvh;overflow:hidden!important;color:#f5f4fa;background:#18181c!important;border:1px solid #48434f;border-radius:18px;box-shadow:0 20px 60px #0009;font:14px/1.5 system-ui;text-align:left;color-scheme:dark}
 #xian-season::backdrop{background:#07070ac9}
 #xian-season[open]{display:flex;flex-direction:column}
 #xian-season *{box-sizing:border-box}
 #xian-season header,#xian-season .x2-row{display:flex;align-items:center;gap:8px;justify-content:space-between}
 #xian-season header{padding:14px 18px 8px;font-size:18px;font-weight:650}
 #xian-season .x2-tabs{display:flex;flex-wrap:wrap;gap:4px;padding:2px 14px 12px;border-bottom:1px solid #343438}
 #xian-season button,#xian-season input,#xian-season select{min-width:0;max-width:100%;margin:0;border:1px solid #424146;border-radius:9px;background:#28282f;color:#f6f5fb;font:600 13px/1.3 system-ui;padding:10px;height:auto;cursor:pointer}
 #xian-season .x2-tabs button{flex:1;padding:9px 5px}
 #xian-season button[aria-pressed=true],#xian-season button.x2-go{background:#dbc3fb;color:#201629;border-color:transparent}
 #xian-season button:disabled{opacity:.52}
 #xian-season .x2-body{overflow:auto;overscroll-behavior:contain;padding:16px 18px 24px;margin-bottom:8px}
 #xian-season h3{margin:0 0 8px;color:#fff;font:650 17px/1.35 system-ui}
 #xian-season p{margin:6px 0 15px;font:14px/1.55 system-ui;color:#c7c7d0}
 #xian-season b,#xian-season summary{color:#f6f3fb}
 #xian-season summary{cursor:pointer;padding:7px 0}
 #xian-season .x2-box{background:#222228;padding:14px;border:1px solid #39383e;border-radius:13px;margin:0 0 14px}
 #xian-season .x2-row{font-size:13px;padding:9px 0;border-bottom:1px solid #39383e}
 #xian-season .x2-row b{flex:none;min-width:61px;text-align:right}
 #xian-season .x2-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:12px}
 #xian-season label{display:block;color:#ceced8;font-size:13px}
 #xian-season input,#xian-season select{display:block;width:100%;margin-top:5px;background:#161619}
 #xian-season select{padding-right:28px;appearance:auto}
 #xian-season output{display:block;color:#e0c3ff;font-weight:650;margin:10px 0;font-variant-numeric:tabular-nums}
 #xian-season a{display:block;color:#dbc3fb;font-size:12px;margin-top:18px}
 @media(max-width:480px){#xian-season .x2-tabs{padding-inline:9px;gap:2px}#xian-season .x2-tabs button{font-size:11px;padding:11px 2px}#xian-season .x2-body{padding:14px}body button.x2-open{font-size:13px;padding:11px}}
 `;
 const style=document.createElement('style');style.textContent=css;document.head.append(style);
 const sections=[
 `<h3>Precision → Inspiration</h3><p>Suggested boss opener · Cast <b>Marking Shot</b> for +300 Critical Hit and +5% All Element Damage Boost. Precision immediately enables <b>Burst Arrow</b>. Burst Arrow grants Inspiration, called Resonance in the Global patch notes.</p>
 <div class="x2-box"><label>Resonance duration<select id="x2-time"><option value="5">Standard · 5 seconds</option><option value="7">Burst specialty 5 · 7 seconds</option></select></label>
 <output id="x2-clock">Practise the timing after Marking Shot</output><div class="x2-row"><button class="x2-go" id="x2-action">Burst Arrow</button><button id="x2-clear">Reset</button></div></div>
 <p><b>Burst Arrow</b> · +20% All Element Damage Boost during Resonance. Cooldown 15s. PvE ≈ +100%, PvP ≈ +30%. Specialty 4 adds damage on hit.</p>
 <p><b>Explosive Arrow</b> · Use during Resonance for +50% additional damage. PvE ≈ +80%. At Lv. 5 the cooldown drops by 20s. Lv. 10 adds 50% damage during Inspiration. At Lv. 15 hits are critical. At Lv. 20 a hit during Inspiration halves Explosive Arrow’s own cooldown.</p>
 <p><b>Arrow Scattershot</b> · Start within 3s of Explosive Arrow. Barrage grants +1% all element damage per hit for 5s, up to 10 stacks. PvP ≈ −30%. Specialty 1 absorbs 1.5% HP.</p>
 <p>Watch for the red bow rune and listen for the chime after Burst Arrow. Fire Explosive Arrow immediately, then start Arrow Scattershot within 3 seconds.</p><details><summary>Allyria · three in-game chains</summary><p><b>Q</b> · Marking Shot → Burst Arrow → Griffon Arrow → Snare Shot</p><p><b>T</b> · Gale Arrow → Drill Dart → Arrow Scattershot → Tempest Shot</p><p><b>8</b> · Vaizel’s Authority → Bow of Blessing → Supporting Fire</p><p>Example keys only. Use Explosive Arrow manually on the cue.</p></details><h3>Between bursts</h3><p>Prioritise <b>Drill Dart</b> (4s cooldown, −75% incoming healing, −37.5% absorption) and <b>Deadshot</b>. Both gain ≈30% PvE damage. Tempest Shot costs 70 MP and loses ≈25% PvE damage. Snare Shot slows for 3s.</p>
 <details><summary>Other Ranger changes</summary><p>Bow of Blessing · 60s cooldown. Supporting Fire · ≈ +15% PvE and a 30% HP shield for 30s. Griffon Arrow · specialty 2 extends damage over time by 10s.</p><p>Explosion Trap · quicker placement without moving, specialty 3 strips shields. Ambush Kick · Lv. 10 grants 1s of Stealth on use. Mother Nature’s Breath · 10s, recovery 35%.</p><p>Vaizel’s Authority · specialty 3 boosts Hunter’s Resolve ×1.5, specialty 4 has a 50% chance on critical hit to reduce its own cooldown by 1s. Assault Smite · up to 80% Defense and All Element Tolerance for 5s, +50% skill speed, unaffected by cooldown reduction.</p></details>`,
 `<h3>Scales · sixth Arcana slot</h3><p><b>Allyria · PvE until Kromede</b><br>Chalice and Parchment of Vigor · Compass, Bell, Mirror and Scales of Punishment.</p><p><b>Primal Vigor · 2</b> grants +60 PvE Attack at ≥70% HP. With Punishing Overture 4, both sets together give +160 PvE Attack and +5% Boss Damage Boost above that threshold, including exactly 70%.</p><details><summary>Six cards · skill targets</summary><p>Active skill targets use total levels from all sources. Bell and Mirror show the bonus on the card. Stop at each target and spend the next roll on a missing skill. On Chalice and Scales, finish the active skills before looking for passives.</p><p>Chalice of Vigor · Deadshot +20, Gale Arrow +16</p><p>Parchment of Vigor · Drill Dart +20, Burst Arrow +20</p><p>Compass of Punishment · Deadshot +20, Gale Arrow +16, Arrow Scattershot +16</p><p>Bell of Punishment · Hunter’s Resolve +4</p><p>Mirror of Punishment · Focused Eye +4, Hunter’s Soul +3</p><p>Scales of Punishment · Deadshot or Drill Dart +20, Burst Arrow +20</p><p>Enhance the card to +1 or +2 before deciding whether to invest further. +5 is the card limit.</p></details><p>The patch lists no specific ring requirement.</p>
 <div class="x2-box"><h3>New Arcana costs</h3><div class="x2-fields"><label>Filters per card<select id="x2-filters"><option>1</option><option>2</option><option>3</option><option>4</option></select></label><label>Cards<input id="x2-cards" type="number" min="0" max="9999" value="1"></label></div>
 <label>Redistributions on fully enhanced +5 cards<input id="x2-rolls" type="number" min="0" max="9999" value="0"></label><output id="x2-cost"></output>Each redistribution costs 2 crystals and 100,000 Kina.</div>
 <h3>Punishing Overture</h3><p>2 · +5% PvE Damage Tolerance<br>4 · +100 PvE Attack and +5% Boss Damage Boost at ≥70% HP.</p>
 <h3>Protected Soul</h3><p>2 · +5% Restoration<br>4 · +10% Status Effect Resist. At ≤30% HP gain a 10,000 damage shield for 5s, cooldown 120s.</p>
 <h3>Indomitable Dedication</h3><p>2 · +5% PvP Damage Tolerance<br>4 · +50% PvP Damage Tolerance and +1,000 Critical Hit Resist for 5s on Stun, Knockdown, Airborne, Grab, Frost or Fear. Cooldown 150s.</p>
 <p>New sets grant twice the extraction points and XP of Vigor or Magic and require twice the XP to level.</p>`,
 `<h3>Combat Power check</h3><p>Global entry thresholds · CP only. Check tickets and unlocks in game.</p><div class="x2-fields"><label>XIAN · CP<input id="x2-main" inputmode="numeric" placeholder="180000"></label><label>X1AN · CP<input id="x2-alt" inputmode="numeric" placeholder="120000"></label></div>
 <div id="x2-levels"></div><p>✓ meets CP · − shows missing CP. Dashes mean no reading.</p>
 <h3>Odyle and guarantees</h3><p>One claim or two with Membership. Odyle now drops in Expedition cubes except Exploration. Normal and Hard share a guarantee per dungeon. Exploration stays separate. Missed cubes cap at 20. Some T3 Kina is bound. T1–3 Hard guarantees exclude weapons and guards.</p>
 <p>Transcendence · 1 hour, shared guarantee per dungeon. Stage 1 of Deus and Arkanis awards Bound Kina. Submerged Life Temple has three stages, Epic and Unique Arcana and a 5-minute frenzy timer. Cradle of Nihility final boss · 5 minutes Normal, 4 minutes Hard with three revives on Hard.</p>
 <div class="x2-box"><h3>Sanctuary · 8 shared points</h3><div class="x2-fields"><label>Points held<input id="x2-held" type="number" min="0" max="8" value="0"></label><label>Membership<select id="x2-member"><option value="1">No</option><option value="2">Yes</option></select></label></div><output id="x2-cubes"></output></div>`,
 `<h3>Bakarma · weekly purchases</h3><p>Manual counts on this device. Resets Wednesday at 08:00 CET. Ascension Trial now shares 3 weekly entries across the server. Check your combined balance in Checklist.</p>
 <div id="x2-week" class="x2-box"></div>
 <p>Shugo · +2 keys per day. Radiant Odyle costs 250 Centuryroot Tokens each. Rift Stones cost 10,000 Kina each and expire 13 January. Lower and Outer Abyss each add 1 hour per character per week. Previous time carries over. Outer Abyss Commands · 12 per server.</p>
 <h3>Before 13 January</h3><p>Use the first Wind Breeze energy batch by 08:00 CET. Shop and Morph energy have four-week cycles. Season 2 ends before maintenance on 10 March 2027.</p>
 <h3>Growth Support · Ctrl + H</h3><p>Each route once per account. Exciting First Step at level 10, Taking Flight at 45, Slow But Steady at 45 with Membership. Premium costs 100,000 Kina per route. Brawler adds a fifth free character slot.</p>`,
 `<h3>Exchange · minimum sale price</h3><p>Use the current adjusted limits from Exchange or World Exchange. Without them the grade floor alone cannot confirm a listing.</p>
 <div class="x2-box"><label>Item grade<select id="x2-grade"><option value="40">Rare · 40 Quna</option><option value="200">Epic · 200 Quna</option><option value="1000">Unique · 1,000 Quna</option></select></label><div class="x2-fields"><label>Lower limit<input type="number" min="0" id="x2-low"></label><label>Upper limit<input type="number" min="0" id="x2-high"></label></div><output id="x2-range"></output></div>
 <h3>Heroic upgrades</h3><p>T4 Unique · item level 98. Ancient Spirit · 110. Heroic crafts · 118 or Splendent 126. Keep Wise and Ebony Dragon pieces for Transfer Crafting until you check the recipe.</p><p>Unique to Heroic uses one Heroic Transfer Stone. Check the preview for your new level. Unique Amplification +5 converts to Heroic Enhancement +20. Two Unique Amplify Stones can be transmuted to one Heroic stone.</p>`];
 let dialog,body,timer;
 const get=id=>body.querySelector('#x2-'+id);
 const num=id=>Number(get(id).value);
 const valid=id=>get(id).value!==''&&get(id).checkValidity();
 const fmt=n=>n.toLocaleString('en-US');
 function show(i){
  clearInterval(timer);
  dialog.querySelectorAll('.x2-tabs button').forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
  body.innerHTML=sections[i]+'<a href="https://aion2.plaync.com/en-us/board/update/view?articleId=6b224500b91033e0fd9468f2" target="_blank" rel="noopener">Global patch notes · 16 Dec 2026 ↗</a>';
  body.scrollTop=0;body.oninput=null;
  if(i===0){
   let phase=0,end=0;
   const action=get('action'),clock=get('clock');
   const tick=()=>{
    const left=(end-performance.now())/1000;
    if(left<=0){clearInterval(timer);action.disabled=true;clock.textContent='Window closed · reset to retry';return}
    clock.textContent=(phase===1?'Resonance':'Scattershot')+' · '+left.toFixed(1)+'s';
   };
   action.onclick=()=>{
    clearInterval(timer);
    if(phase&&performance.now()>=end){tick();return}
    if(++phase===3){action.disabled=true;clock.textContent='Chain complete · continue with Drill Dart';return}
    get('time').disabled=true;end=performance.now()+1000*(phase===1?num('time'):3);
    action.textContent=phase===1?'Explosive Arrow':'Arrow Scattershot';tick();timer=setInterval(tick,80);
   };
   get('clear').onclick=()=>show(0);
  }
  if(i===1)body.oninput=()=>{
   const f=num('filters')-1,c=num('cards'),r=num('rolls');
   get('cost').textContent=['cards','rolls'].every(valid)?fmt([10,30,50,70][f]*c+2*r)+' Mysterious Crystals · '+fmt([2,5,8,11][f]*1e6*c+1e5*r)+' Kina':'Use whole numbers from 0 to 9,999.';
  };
  if(i===2)body.oninput=()=>{
   const result=(id,k)=>{
    const text=get(id).value.trim().toLowerCase();
    if(!text)return '—';
    if(!/^(?:\d{1,8}|\d{1,3}(?:[., ]\d{3}){1,2}|\d{1,5}(?:[.,]\d{1,3})?k)$/.test(text))return '?';
    const cp=text.endsWith('k')?Math.round(Number(text.slice(0,-1).replace(',','.'))*1000):Number(text.replace(/[., ]/g,''));
    return cp>=k*1000?'✓':'−'+fmt(k*1000-cp);
   };
   get('levels').innerHTML='<div class="x2-row"><strong>Requirement</strong><b style="margin-left:auto">XIAN</b><b>X1AN</b></div>'+dungeons.map(([n,k])=>'<div class="x2-row"><span>'+n+' · '+(k?k+'K':'Free')+'</span><b style="margin-left:auto">'+result('main',k)+'</b><b>'+result('alt',k)+'</b></div>').join('');
   get('cubes').textContent=valid('held')?'Cubes left · '+['Easy','Normal','Hard'].map((m,j)=>m+' '+Math.ceil((8-num('held'))/(2**j*num('member')))).join(' / '):'Enter 0–8 points.';
  };
  if(i===3){
   const week=()=>Math.floor((Date.now()-Date.UTC(2026,11,16,7))/604800000);
   const start=week(),key='xian.s2.bakarma.';let saved={};
   try{const item=JSON.parse(localStorage.getItem(key));if(item?.week===start)saved=item.values||{}}catch{}
   for(const [id,label,cap] of [['radiant','Radiant Odyle',3],['fissure','Fissure instant clears',28],['lower','Lower Rift Stones',6],['outer','Outer Rift Stones',2],['boss','Named bosses · XIAN',5]]){
    const row=document.createElement('div');row.className='x2-row';
    row.innerHTML='<span style="flex:1">'+label+'</span><button aria-label="Remove one '+label+'">−</button><b></b><button aria-label="Add one '+label+'">+</button>';
    const [minus,plus]=row.querySelectorAll('button');
    function update(delta){
     if(delta&&start!==week())return show(3);
     saved[id]=Math.min(cap,Math.max(0,(Number(saved[id])||0)+delta));
     if(delta)try{localStorage.setItem(key,JSON.stringify({week:start,values:saved}))}catch{get('week').title='Storage unavailable'}
     row.querySelector('b').textContent=saved[id]+' / '+cap;minus.disabled=!saved[id];plus.disabled=saved[id]>=cap;
    }
    minus.onclick=()=>update(-1);plus.onclick=()=>update(1);update(0);get('week').append(row);
   }
   timer=setInterval(()=>{if(start!==week())show(3)},1000);
  }
  if(i===4)body.oninput=()=>{
   const l=Math.max(num('grade'),num('low')),h=num('high');
   get('range').textContent=!get('low').checkValidity()||!get('high').checkValidity()?'Enter whole, non-negative limits.':get('high').value===''?'Minimum · '+fmt(l)+' Quna':l>h?'No valid price within these limits':fmt(l)+' – '+fmt(h)+' Quna';
  };
  body.oninput?.();
 }
 function open(i){
  if(!dialog){
   dialog=document.createElement('dialog');dialog.id='xian-season';dialog.setAttribute('aria-label','Season 2');
   dialog.innerHTML='<header>Season 2<button aria-label="Close Season 2">Close</button></header><div class="x2-tabs"></div><div class="x2-body"></div>';
   dialog.querySelector('button').onclick=()=>dialog.close();
   // A native dialog reports backdrop clicks on itself, including clicks on its own padding.
   const outside=e=>{
    if(e.target!==dialog)return false;
    const r=dialog.getBoundingClientRect();
    return e.clientX<r.left||e.clientX>=r.right||e.clientY<r.top||e.clientY>=r.bottom;
   };
   let press;
   dialog.addEventListener('pointerdown',e=>{
    press=e.isPrimary&&e.button===0&&outside(e)?{x:e.clientX,y:e.clientY}:null;
   });
   dialog.addEventListener('pointercancel',()=>{press=null});
   dialog.addEventListener('click',e=>{
    const start=press;press=null;
    if(start&&outside(e)&&Math.hypot(start.x-e.clientX,start.y-e.clientY)<10)dialog.close();
   });
   dialog.addEventListener('close',()=>{press=null;clearInterval(timer)});
   tabs.forEach((name,j)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>show(j);dialog.querySelector('.x2-tabs').append(b)});
   body=dialog.lastElementChild;document.body.append(dialog);
  }
  show(i);dialog.showModal();
 }
 function mountNews(){
  const head=document.querySelector('#news .section-head');
  if(!head||document.querySelector('#news .x2-open'))return;
  const b=document.createElement('button');
  b.type='button';b.className='x2-open';b.setAttribute('aria-haspopup','dialog');
  b.innerHTML='Season 2<span>Ranger rotation · Arcana ›</span>';
  b.onclick=()=>open(0);head.after(b);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountNews,{once:true});
 else mountNews();
 return {open};
})();


/* Public Global armory. All tabs use the selected character’s own Bakarma profile and details. */
window.XianArmory = (() => {
  'use strict';
  const stonesEnabled=!!window.XianEclipseStones;
  const planner=window.XianDungeonPlanner,inventoryPage=window.XianInventoryPage;
  const base='assets/armory/', tabs=['Overview','Stats',...(stonesEnabled?['Stones']:[]),'Arcana','Pantheon','Genus Insight','Daevanion','Upgrades',...(planner?['Dungeons']:[]),...(inventoryPage?['Inventory']:[]),'Skills','Titles','History','Alts'];
  const boardTier=name=>name==='Ariel'?'orange':name==='Azphel'?'purple':'blue';
  const boardNote=name=>name==='Ariel'?'Hard mode dungeons':name==='Azphel'?'PvP · Abyss shop':'';
  const tabIcons={Overview:'layout-grid',Arcana:'cards',Pantheon:'temple',Daevanion:'network',Upgrades:'trending-up',Skills:'zap',History:'history',Alts:'users'};
  const statsIcon='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M2 21h20" stroke="black" stroke-width="2" stroke-linecap="round"/><rect x="4" y="12" width="4" height="6" rx=".8"/><rect x="10" y="7" width="4" height="11" rx=".8"/><rect x="16" y="2" width="4" height="16" rx=".8"/></svg>');
  const stoneIcon='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M7 3h10l5 6-10 12L2 9zM2 9h20M10 3 8 9l4 12 4-12-2-6" fill="none" stroke="black" stroke-width="1.8" stroke-linejoin="round"/></svg>');
  const bagIcon='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M5 10a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M8 21v-5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v5M8 10h8" fill="none" stroke="black" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>');
  const tabIcon=name=>name==='Dungeons'?'assets/menu/castle.svg':name==='Titles'?'assets/menu/award.svg':name==='Inventory'?bagIcon:name==='Stats'?statsIcon:name==='Stones'?stoneIcon:name==='Genus Insight'?'assets/menu/paw-print.svg':base+'tab-'+tabIcons[name]+'.svg';
  const date=at=>new Date(at).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
  const fmt=n=>Number.isFinite(n)?n.toLocaleString('en-US'):'—';
  const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el};
  const button=(text,action)=>{const b=node('button','btn',text);b.type='button';b.onclick=action;return b};
  // The page shows the main (who is null) or one alt; an alt keeps its own saved copies and history.
  let who=null;
  // n: another character than the one on screen (background refresh); null is the main.
  const keyFor=(k,n=who)=>'xian-armory-1/'+(n?'alt/'+n+'/':'')+k;
  const read=(k,n=who)=>{try{return JSON.parse(localStorage.getItem(keyFor(k,n)))}catch{return null}};
  const store=(k,v,n=who)=>{try{localStorage.setItem(keyFor(k,n),JSON.stringify(v))}catch{/* keep the current observation in memory */}};
  // Three measured presets and seventeen independent planning slots. Only the native
  // Windows reader can originate a measurement. No profile, token or frame is relayed.
  const panSync=(()=>{
    const api=window.XianPrivate,desktop=window.chrome?.webview,cache='pantheon-sync-v2';
    const rows=new Map(),id=(owner,key)=>'p'+Array.from(new TextEncoder().encode(owner),v=>v.toString(16).padStart(2,'0')).join('')+'_'+key;
    const validName=s=>typeof s==='string'&&/^[\p{L}\p{N}_-]+$/u.test(s)&&new TextEncoder().encode(s).length<=34;
    const row=(owner,key,value,updatedAt)=>({id:id(owner,key),updatedAt,data:{owner,key,value}});
    function validRow(r){
      const d=r?.data;
      if(!validName(d?.owner)||!/^([g][123]|m([0-9]|1[0-6]))$/.test(d.key)||r.id!==id(d.owner,d.key)||!Number.isSafeInteger(r.updatedAt))return false;
      const val=d.value;
      if(d.key.startsWith('g'))return Array.isArray(val)&&val.length===17&&val.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=100000);
      return val===null||typeof val==='string'||(val?.custom===true&&typeof val.name==='string'&&val.stats&&typeof val.stats==='object');
    }
    function insert(r){
      if(!validRow(r)||r.updatedAt<=(rows.get(r.id)?.updatedAt||0))return false;
      rows.set(r.id,r);return true;
    }
    let notify=()=>{},syncedAt=0,error='';
    function persist(){
      try{localStorage.setItem(keyFor(cache,null),JSON.stringify([...rows.values()]));error='';return true}
      catch{error='Could not save on this device.';return false}
    }
    const saved=read(cache,null);if(Array.isArray(saved))saved.forEach(insert);
    // Migrate old boards once. A dated edit always outranks a legacy slot.
    try{
      let migrated=false;
      for(let i=0;i<localStorage.length;i++){
        const match=/^xian-armory-1\/(?:alt\/([^/]+)\/)?pantheon-v1$/.exec(localStorage.key(i));
        if(!match)continue;
        const owner=match[1]||'XIAN',old=read('pantheon-v1',match[1]||null);
        if(validName(owner)&&Array.isArray(old))old.slice(0,17).forEach((value,i)=>{
          if(value&&insert(row(owner,'m'+i,value,1600000000001+(desktop?1:0))))migrated=true;
        });
      }
      if(migrated)persist();
    }catch{}
    function ingest(items,local){
      const owners=new Set();
      for(const r of items)if(insert(r))owners.add(r.data.owner);
      if(!owners.size)return;
      persist();if(local)api?.changed('pantheon',350);
      for(const name of owners)notify(name);
    }
    desktop?.addEventListener('message',({data:m})=>{
      if(m?.type!=='pantheon'||!m.boards)return;
      const batch=[];
      for(const [name,presets] of Object.entries(m.boards)){
        if(!validName(name))continue;
        for(const [n,b] of Object.entries(presets||{}))if(String(b?.preset)===n)batch.push(row(name,'g'+n,b.slots,b.at));
      }
      ingest(batch,true);
    });
    api?.register('pantheon',{
      items:()=>[...rows.values()].filter(r=>!!desktop||r.data.key[0]==='m'),
      busy:()=>false,apply:items=>ingest(items,false),
      synced:({at})=>{syncedAt=at;notify(null)}
    });
    api?.onStatus?.(()=>notify(null));
    return {
      watch(fn){notify=fn},
      status(){
        if(error)return error;
        if(!api?.status().available)return 'Local · Pair your phone in App connection to sync.';
        if(api.status().online===false)return 'Offline · Saved changes will retry.';
        return syncedAt?'Private sync · '+new Date(syncedAt).toLocaleTimeString():'Private sync · Waiting for connection';
      },
      presets(owner){return [1,2,3].map(n=>rows.get(id(owner,'g'+n))).filter(Boolean).sort((a,b)=>b.updatedAt-a.updatedAt)},
      planned(owner,i){return rows.get(id(owner,'m'+i))?.data.value},
      // Commit only changed manual slots. Keep game presets read-only and sync the edit as one batch.
      savePlan(owner,values){
        if(!Array.isArray(values)||values.length!==17)return false;
        const before=new Map(rows),now=Date.now();
        for(const [i,value] of values.entries()){
          const key='m'+i,old=rows.get(id(owner,key));
          if(JSON.stringify(old?.data.value??null)===JSON.stringify(value))continue;
          if(!insert(row(owner,key,value,Math.max(now,(old?.updatedAt||0)+1)))){
            rows.clear();before.forEach((v,k)=>rows.set(k,v));return false;
          }
        }
        if(!persist()){rows.clear();before.forEach((v,k)=>rows.set(k,v));return false}
        api?.changed('pantheon',400);return true;
      },
      change(owner,i,value){
        const key='m'+i,at=Math.max(Date.now(),1+(rows.get(id(owner,key))?.updatedAt||0));
        if(!insert(row(owner,key,value,at)))return false;
        const ok=persist();api?.changed('pantheon',400);return ok;
      }
    };
  })();


  const live=(path,extra,n=who)=>'armory-live/'+path+(n||extra?'?'+[n?'character='+encodeURIComponent(n):'',extra||''].filter(Boolean).join('&'):'');
  // Same profile apart from the moment it was read: nothing on the page has to be drawn again.
  const same=(a,b)=>!!a&&!!b&&JSON.stringify({...a,at:0})===JSON.stringify({...b,at:0});
  const CLASS_ICON={Ranger:'ranger',Templar:'templar',Gladiator:'gladiator',Sorcerer:'sorcerer',Chanter:'chanter',Cleric:'cleric',Assassin:'assassin',Spiritmaster:'elementalist',Brawler:'fighter'};
  // Combat Power as in game: 263.4K.
  const short=n=>Number.isFinite(n)&&n>=10000?(n/1000).toFixed(1).replace(/\.0$/,'')+'K':fmt(n);
  async function json(url){const r=await fetch(url,{credentials:'omit',cache:'no-store'});if(!r.ok)throw Error('Unavailable');return r.json()}
  const human=s=>String(s||'').replace(/([a-z])([A-Z0-9])/g,'$1 $2');
  // NCSOFT's item data calls the in-game Heroic grade Epic.
  const gradeName=g=>g==='Epic'?'Heroic':g;
  const slot=x=>({MainHand:'Main hand',SubHand:'Off hand',EarringR:'Right earring',EarringL:'Left earring'})[x.slotPosName]||human(x.slotPosName);
  function valid(s,n=who){return s?.profile?.characterName===(n||'XIAN')&&s.profile.serverId==1316&&(n||s.profile.raceName==='Elyos')&&['gear','skills','stats','boards','appearance'].every(k=>Array.isArray(s[k]))&&Array.isArray(s.titles?.titleList)&&s.companions&&Number.isFinite(Date.parse(s.at))}
  function tipGroup(box,label,rows,img){
    if(!rows?.length)return;box.append(node('h4','',label));
    for(const row of rows){const line=node('div','arm-tip-line');if(row.icon)line.append(img(row.icon));line.append(node('span','',row.desc||row.name||row));if(row.value!=null)line.append(node('b','',row.value));box.append(line)}
  }
  // One worn item with its public details. The character page and the Players page draw the same card.
  function itemTip(tip,x,d,img,note=''){
    tip.classList.add('arm-item-tip');tip.dataset.grade=x.grade||'';tip.replaceChildren();
    const group=(box,label,rows)=>tipGroup(box,label,rows,img);
    const band=node('header','arm-tip-band'),lead=node('div');
    lead.append(node('strong','arm-name',(x.enchantLevel?'+'+x.enchantLevel+' ':'')+x.name),
      node('span','',[gradeName(x.grade),d.categoryName].filter(Boolean).join(' ')));
    if(d.level!=null)lead.append(node('small','','Item Level '+d.level+(d.levelValue?'(+'+d.levelValue+')':'')));
    band.append(lead,img(x.icon));
    const levels=node('div','arm-diamonds');
    for(const [level,max,mode] of [[x.enchantLevel,d.maxEnchantLevel,'enchant'],[x.exceedLevel,d.maxExceedEnchantLevel,'exceed']]){
      if(!Number.isInteger(max)||max<1||!Number.isInteger(level))continue;
      const strip=node('span','arm-pips');strip.title=(mode==='enchant'?'Enhancement ':'Breakthrough ')+level+'/'+max;
      for(let i=0;i<Math.min(max,40);i++)strip.append(node('i',mode+(i<level?' filled':'')));
      levels.append(strip);
    }
    if(levels.childElementCount){band.append(levels,node('small','arm-tip-level',[d.maxEnchantLevel?x.enchantLevel+'/'+d.maxEnchantLevel:null,d.maxExceedEnchantLevel?'exceed '+x.exceedLevel+'/'+d.maxExceedEnchantLevel:null].filter(Boolean).join('   ·   ')))}
    tip.append(band);
    function stats(rows){
      for(const t of rows||[]){const row=node('div','arm-tip-line'+(t.added?' arm-added':''));row.append(node('span','',t.name),node('b','',t.value));tip.append(row)}
    }
    stats(d.mainStats?.map(t=>({...t,value:[t.minValue,t.value].filter(a=>a!=null).join('–')+(Number(t.extra)?'(+'+t.extra+')':'')})));
    if(d.soulBindRate!=null){const row=node('div','arm-binding');row.append(node('span','','Soul Binding Rate'),node('b','',d.soulBindRate+'%'));const bar=node('progress');bar.max=100;bar.value=Number(d.soulBindRate);row.append(bar);tip.append(row)}
    stats(d.subStats);group(tip,'Skill bonuses',d.subSkills?.map(t=>({...t,value:'+'+t.level})));
    if(d.magicStoneStat?.length){
      const stones=node('div','arm-stones');stones.setAttribute('aria-label','Manastones');
      for(const t of d.magicStoneStat){const stone=node('span','arm-stone');stone.dataset.grade=t.grade;stone.title=t.name+' '+t.value;stone.append(img(t.icon),node('b','',stone.title));stones.append(stone)}tip.append(stones)
    }
    for(const t of d.godStoneStat||[]){const stone=node('div','arm-godstone');stone.dataset.grade=t.grade;
      const copy=node('div');copy.append(node('strong','arm-name',t.name),node('small','',t.desc));stone.append(img(t.icon),copy);tip.append(stone)}
    if(d.desc)group(tip,'Effect',[d.desc]);
    if(d.set){group(tip,d.set.name,d.set.items?.map(t=>({name:t.name,value:t.equipped?'Equipped':''})));group(tip,'Set effects',d.set.bonuses?.map(t=>t.degree+' pieces · '+t.descriptions.join(' · ')))}
    const foot=node('footer');if(d.costumes?.length)foot.append(node('span','arm-skin','Item skin · '+d.costumes.join(' · ')));
    if(d.equipLevel!=null)foot.append(node('span','','Requires level '+d.equipLevel));
    const sources=[d.classNames?.join(' / '),d.sources?.length?'Source · '+d.sources.join(' / '):null].filter(Boolean);
    if(sources.length)foot.append(node('small','',sources.join(' · ')));
    if(note)foot.append(node('small','arm-status',note));
    if(foot.childElementCount)tip.append(foot);
  }
  const tooltipBindings=new WeakMap();
  function bindPinnedControl(original,copy){
    const binding=tooltipBindings.get(original);
    if(!binding)return false;
    const ownClick=original.onclick===binding.click;
    binding.attach(copy,ownClick);
    return ownClick;
  }
  function mount(root){
    let seed,images={},benchmarks,syncPools,current,ready,busy=false,attempt=0,lastManual=0,liveAt='',active='Overview',boardId;
    let statusText='',version=0,characterChange=0,history=read('history');
    history=Array.isArray(history)?history.filter(r=>r&&Array.isArray(r.gear)&&Number.isFinite(Date.parse(r.at))).slice(-100):[];
    const inflight=new Map(), detailCache=new Map();
    const head=node('header','arm-hero'),bar=node('div','arm-tabs'),views=node('div','arm-views');
    const artwork=node('div','arm-art');artwork.setAttribute('aria-hidden','true');head.append(artwork);
    views.dataset.defaultColumns='1';
    const status=node('span','arm-status');status.setAttribute('role','status');
    function iconButton(label,image,action){
      const b=button('',action);b.title=label;b.setAttribute('aria-label',label);
      const glyph=node('span','arm-action-icon');glyph.style.maskImage='url('+image+')';b.append(glyph);return b;
    }
    const refresh=iconButton('Refresh',base+'refresh.svg',()=>{if(location.hash==='#character'&&window.XianRefreshPrivate)window.dispatchEvent(new Event('xian-phone-refresh'));else update(true)});
    const nav=node('nav','arm-tablist');nav.setAttribute('aria-label','Character');
    // Only tab clicks reset the content position. Background refreshes keep the reading position.
    function showFromNav(name){
      if(window.XianMobile?.startTab){views.classList.toggle('arm-pinned-view',!!window.XianMobile.startTab(bar));show(name);return}
      const style=getComputedStyle(bar),inset=parseFloat(style.top);
      const pinned=style.position==='sticky'&&bar.getBoundingClientRect().top<=inset+1;
      views.classList.toggle('arm-pinned-view',pinned);
      if(pinned){
        const delta=views.getBoundingClientRect().top-inset-bar.offsetHeight-parseFloat(style.marginBottom);
        window.scrollBy({top:delta,behavior:'instant'});
      }
      show(name);
    }
    const controls=tabs.map(name=>{
      const b=button('',()=>showFromNav(name)),icon=node('span','arm-tab-icon');
      b.dataset.armTab=name;icon.style.maskImage='url("'+tabIcon(name)+'")';icon.setAttribute('aria-hidden','true');
      b.append(icon,document.createTextNode(name));nav.append(b);return b;
    });
    // Move the existing buttons, preserving their listeners and the selected view.
    // The roster has its own picker. Missing or newly added tabs keep their default order.
    nav.defaultTabs=tabs.filter(name=>name!=='Alts');
    nav.setTabOrder=order=>{
      const names=new Set([...(Array.isArray(order)?order:[]),...nav.defaultTabs]);
      const sorted=[...names].filter(name=>nav.defaultTabs.includes(name)).map(name=>controls[tabs.indexOf(name)]);
      let anchor=nav.firstElementChild;
      if(sorted.every((b,i)=>nav.children[i]===b))return;
      for(const b of sorted){
        if(b===anchor)anchor=b.nextElementSibling;
        else nav.insertBefore(b,anchor);
      }
      nav.dispatchEvent(new Event('arm-order'));
    };
    // Both desktop toolbars use the same editors. An alt always keeps its
    // own photo library and crop controls, including when Home is visible.
    function editBanner(){
      // The Eclipse toolbar is shared by Home and Character. On Home both
      // the main and alts use the full crop, colour and atmosphere editor.
      if(root.ownerDocument?.querySelector('html[data-eclipse-nav] main>.hero:not(.desktop-page-hidden)'))
        return window.dispatchEvent(new Event('home-edit-banner'));
      if(!who)return window.dispatchEvent(new Event('armory-edit-banner'));
      const alt=root.querySelector('.dc-alt-actions button[aria-label="Edit banner"]');
      if(!alt)return false;
      alt.click();return true;
    }
    const actions=node('div','arm-tab-actions');actions.append(iconButton('Edit banner','assets/menu/settings.svg',editBanner),refresh);bar.append(nav,actions);root.append(head,bar,views);
    const tip=node('aside','arm-tip');tip.id='xian-armory-detail';tip.hidden=true;tip.tabIndex=0;document.body.append(tip);
    let anchor=null,pinned=false,timer,leaveTimer,drawId=0;
    const anchorSize=new ResizeObserver(()=>{if(anchor)place()});
    function closeTip(){tip.classList.remove('xp-tip');anchorSize.disconnect();clearTimeout(timer);clearTimeout(leaveTimer);anchor?.removeAttribute('aria-describedby');anchor=null;pinned=false;tip.hidden=true;drawId++}
    function place(){
      if(!anchor?.isConnected||!anchor.getClientRects().length){closeTip();return}
      const r=anchor.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
      const left=r.right+w+16<=innerWidth?r.right+6:r.left>=w+14?r.left-w-6:Math.min(Math.max(8,r.left),innerWidth-w-8);
      tip.style.left=left+'px';tip.style.top=Math.max(8,Math.min(r.top,innerHeight-h-8))+'px';
    }
    function leave(){if(!pinned){clearTimeout(leaveTimer);leaveTimer=setTimeout(closeTip,230)}}
    tip.onpointerenter=()=>clearTimeout(leaveTimer);tip.onpointerleave=leave;
    document.addEventListener('pointerdown',e=>{if(anchor&&!tip.contains(e.target)&&!anchor.contains(e.target))closeTip()});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&anchor){closeTip()}});
    window.addEventListener('resize',()=>{if(anchor)place()});
    window.addEventListener('scroll',e=>{if(anchor&&!tip.contains(e.target)){if(pinned||document.activeElement===anchor)place();else closeTip()}},true);
    function img(url){
      const im=node('img','arm-img');im.alt='';im.loading='lazy';im.decoding='async';
      if(images[url])im.src=base+images[url];
      else if(/^https:\/\/(?:assets\.playnccdn\.com\/static-aion2-gamedata\/resources\/[\w.-]+\.png|profileimg\.plaync\.com\/game_profile_images\/aion2global\/images\?[\w=&%-]+)$/.test(url||''))im.src='armory-image?url='+encodeURIComponent(url);
      im.onerror=()=>{im.hidden=true};return im;
    }
    // One history row per change in Combat Power, Item Level or gear. Returns the new list, or null if nothing changed.
    function withRow(list,s){
      const row={at:s.at,cp:s.profile.combatPower,level:s.stats.find(x=>x.type==='ItemLevel')?.value,gear:s.gear.map(x=>[x.slotPos,x.name,x.enchantLevel,x.exceedLevel])};
      const last=list.at(-1);
      if(last&&JSON.stringify([last.cp,last.level,last.gear])===JSON.stringify([row.cp,row.level,row.gear]))return null;
      return [...list.slice(-99),row];
    }
    function record(s){const next=withRow(history,s);if(next){history=next;store('history',history)}}
    // Show the verified alt while NCSOFT has no usable public profile for it.
    function showLocalAlt(loading){
      const roster=window.XianRoster,member=roster?.member(who);
      const identity=node('div','arm-identity'),meta=node('div','arm-meta');
      identity.append(node('h1','',who));
      if(member?.job)meta.append(roster.badge(who),node('strong','',member.job));
      if(member?.level)meta.append(node('span','','Lv. '+member.level));
      meta.append(node('b','arm-faction','Elyos'),node('span','','Bakarma'));
      identity.append(meta,node('div','arm-region',loading?'Checking NCSOFT…':'No public profile available. Refresh later for gear and stats.'));
      identity.dataset.localAlt=JSON.stringify([who,member?.job,member?.level]);
      head.replaceChildren(artwork,identity);
      window.dispatchEvent(new Event('xian-armory-profile'));
    }
    window.addEventListener('xian-roster',()=>{
      if(!who||current)return;
      const identity=head.querySelector('[data-local-alt]'),member=window.XianRoster?.member(who);
      if(identity&&identity.dataset.localAlt!==JSON.stringify([who,member?.job,member?.level]))showLocalAlt(busy);
    });
    function hero(){
      const p=current.profile;
      const portrait=img(p.profileImage);portrait.className='arm-portrait';
      if(current!==seed && p.profileImage){
        portrait.onerror=()=>{portrait.onerror=null;if(images[p.profileImage])portrait.src=base+images[p.profileImage];else portrait.hidden=true};
        portrait.src='armory-image?url='+encodeURIComponent(p.profileImage)+(liveAt===current.at?'&observation='+encodeURIComponent(current.at):'');
      }
      const identity=node('div','arm-identity');identity.append(node('small','arm-title',p.titleName),node('h1','',p.characterName));
      const meta=node('div','arm-meta');const cls=node('img');cls.src=who?base+'combat-'+(CLASS_ICON[p.className]||'ranger')+'.webp':base+'ranger.webp';cls.alt='';
      meta.append(cls,node('strong','',p.className),node('span','','Lv. '+(p.characterLevel??'—')),node('b','arm-faction',p.raceName));identity.append(meta,node('div','arm-region',[p.serverName,'Europe',p.legionName].filter(Boolean).join(' · ')));
      function metric(label,value,icon){
        const block=node('div','arm-metric'),v=node('strong');if(icon){const i=node('img');i.src=base+icon+'.webp';i.alt='';v.append(i)}
        v.append(document.createTextNode(label==='Combat Power'?short(value):fmt(value)));if(label==='Combat Power'&&Number(value)>=10000)v.title=fmt(value);block.append(node('small','',label),v);return block;
      }
      const identityRow=node('div','arm-identity-row');identityRow.append(portrait,identity);
      head.replaceChildren(artwork,identityRow,metric('Combat Power',p.combatPower,'power'),metric('Item Level',current.stats.find(x=>x.type==='ItemLevel')?.value));
      head.append(status);status.title='Time the Companion checked the public profile';
      status.textContent=statusText+' · '+date(current.at);
      window.dispatchEvent(new Event('xian-armory-profile'));
    }
    function sameDetail(k,x,y){return x&&y&&(k==='board'?x.id===y.id&&x.openNodeCount===y.openNodeCount:x.id===y.id&&x.enchantLevel===y.enchantLevel&&x.exceedLevel===y.exceedLevel)}
    const bundledDetails=new Map();
    const detailKey=(kind,x)=>kind+'-'+(kind==='board'?x.id:x.slotPos);
    const matches=(kind,x,d)=>kind==='board'?Array.isArray(d?.nodeList)&&d.nodeList.some(n=>n.type!=='None')&&d.nodeList.every(n=>n.boardId===x.id):d?.id===x.id;
    async function savedDetail(kind,x,s=current){
      const key=detailKey(kind,x),saved=detailCache.get(s.at+'|'+key)||read(key);
      if(saved && sameDetail(kind,x,saved.item||saved.data) && matches(kind,x,saved.data))return saved;
      if(who)return null;
      const reference=(kind==='board'?seed.boards:seed.gear).find(y=>detailKey(kind,y)===key);
      if(!sameDetail(kind,x,reference))return null;
      if(!bundledDetails.has(key))bundledDetails.set(key,json(base+key+'.json').catch(()=>{bundledDetails.delete(key);return null}));
      const data=await bundledDetails.get(key);
      return matches(kind,x,data)?{at:seed.at,data,item:reference}:null;
    }
    async function details(kind,x){
      const s=current,n=who,stamp=s.at,key=detailKey(kind,x),cacheKey=stamp+'|'+key;
      // Detail requests are keyed by currently published slot, never by a saved loadout.
      if(kind==='item'&&!sameDetail(kind,x,s.gear.find(t=>t.slotPos===x.slotPos)))return savedDetail(kind,x,s);
      if(detailCache.has(cacheKey))return detailCache.get(cacheKey);
      if(inflight.has(cacheKey))return inflight.get(cacheKey);
      const work=(async()=>{
        const saved=await savedDetail(kind,x,s);
        if(saved?.at===stamp||current!==s||s.at!==stamp||who!==n)return saved;
        try{
          const data=await json(live(key,'',n));
          if(current===s && who===n && stamp===s.at && matches(kind,x,data)){
            const result={at:s.at,data,item:x};store(key,result);return result;
          }
        }catch{}
        return saved;
      })();
      inflight.set(cacheKey,work);
      try{const result=await work;if(current===s&&s.at===stamp&&result?.at===stamp)detailCache.set(cacheKey,result);return result}
      finally{if(inflight.get(cacheKey)===work)inflight.delete(cacheKey)}
    }
    const group=(box,label,rows)=>tipGroup(box,label,rows,img);
    function skillTip(x){
      tip.classList.add('arm-skill-tip');tip.replaceChildren(node('strong','arm-skill-title',x.name+' Lv. '+x.skillLevel));
      const data=skillNotes[x.id],tags=node('div','arm-tags');
      for(const label of data?.tags||[]){const tag=node('span','',label);tag.dataset.tag=label;tags.append(tag)}tip.append(tags);
      if(data){
        const description=node('p','arm-description');
        if(data.level!==x.skillLevel)tip.append(node('small','arm-reference-level',data.level==null?'Base skill reference':'Reference description · Lv. '+data.level));
        for(const part of data.description.split(/(\{\{.*?\}\})/g)){
          if(part.startsWith('{{'))description.append(node('em','',part.slice(2,-2)));else description.append(document.createTextNode(part));
        }
        tip.append(description);
        for(const trait of data.traits)tip.append(node('div','arm-trait',trait));
        if(data.specs.length){tip.append(node('h4','','Specialty'));for(const spec of data.specs){const row=node('div','arm-specialty');row.append(img(spec.icon),node('span','',spec.effect));tip.append(row)}}
        if(data.stats.length){const footer=node('footer');for(const [key,value] of data.stats){const row=node('div','arm-tip-line');row.append(node('span','',key),node('b','',value));footer.append(row)}tip.append(footer)}
      }
      const levels=x.notes?.filter(t=>t.startsWith('Level bonuses'))||[];
      if(levels.length)tip.append(node('small','arm-note',levels.join(' · ')));
    }
    function renderTip(x,d,at){
      tip.classList.remove('arm-item-tip','arm-skill-tip');if(x.category && x.skillLevel!=null){skillTip(x);return}tip.replaceChildren();const hh=node('header');if(x.icon)hh.append(img(x.icon));const label=node('div');label.append(node('strong','arm-name',x.name),node('small','',[gradeName(x.grade),x.summary||slot(x)].filter(Boolean).join(' · ')));hh.append(label);tip.dataset.grade=x.grade||'';tip.append(hh);
      if(x.notes)group(tip,'Details',x.notes);
      if(!d)return;
      itemTip(tip,x,d,img,at&&at!==current.at?'Detail saved '+date(at):'');
    }
    function bind(original,x,kind){
      function attach(b,ownClick){
        async function display(pin){
          if(!b.isConnected || !b.getClientRects().length || pinned&&anchor!==b&&!pin)return;clearTimeout(leaveTimer);clearTimeout(timer);
          if(anchor!==b){anchor?.removeAttribute('aria-describedby');anchorSize.disconnect();anchorSize.observe(b)}
          anchor=b;pinned=pin||pinned;const id=++drawId;b.setAttribute('aria-describedby',tip.id);
          renderTip(x);tip.hidden=false;place();
          if(kind==='item'){const saved=await savedDetail(kind,x);if(id!==drawId)return;
            if(saved){renderTip(x,saved.data,saved.at);place()}
            const r=await details(kind,x).catch(()=>null);if(id!==drawId)return;
            renderTip(x,r?.data,r?.at);if(!r)tip.append(node('small','','Item details unavailable'));place()}
        }
        b.onpointerenter=e=>{if(e.pointerType==='touch')return;clearTimeout(leaveTimer);clearTimeout(timer);timer=setTimeout(()=>display(false),110)};
        b.onpointerleave=()=>{clearTimeout(timer);leave()};b.onfocus=()=>display(false);b.onblur=leave;
        if(ownClick)b.onclick=()=>{if(pinned&&anchor===b)closeTip();else display(true)};
      }
      attach(original,true);
      tooltipBindings.set(original,{attach,click:original.onclick});
    }
    function tile(x,kind,sub){
      const b=node('button','arm-tile');b.type='button';b.dataset.grade=x.grade||'';
      if(x.category==='Dp')b.dataset.stigma=x.equip?'equipped':x.skillLevel===0?'inactive':'learned';
      const art=node('span','arm-tile-art');if(x.icon){art.append(img(x.icon));b.append(art)}const copy=node('span','arm-tile-copy'),name=node('strong','arm-name',x.name);
      copy.append(name,node('small','',sub||x.summary||[slot(x),gradeName(x.grade)].filter(Boolean).join(' · ')));b.append(copy);
      if(x.enchantLevel>0&&!x.exceedLevel)art.append(node('b','arm-enh','+'+x.enchantLevel));
      if(x.exceedLevel>0)art.append(node('b','arm-break','+'+x.exceedLevel));
      if(kind==='board'){
        b.dataset.tier=boardTier(x.name);
        b.onclick=()=>openBoard(x.id);
      }else bind(b,x,kind);
      return b;
    }
    function section(name,parent=views){
      const article=node('article','card arm-card');article.id='arm-'+active.toLowerCase()+'-'+(name==='Pet & Wings'?'pets-wings':name.toLowerCase().replace(/[^a-z0-9]+/g,'-'));article.append(node('h2','',name));parent.append(article);return article;
    }
    function grid(parent,list,kind){const g=node('div','arm-grid');for(const x of list)g.append(tile(x,kind));parent.append(g);return g}
    // Windows draws Overview like the Players page: large pictures, grouped per kind. The phone keeps its lists.
    const rich=document.documentElement.hasAttribute('data-desktop-app');
    function lookTile(x,kind,sub){
      const text=sub||x.summary||slot(x),b=tile(x,kind,text),broken=+x.exceedLevel>0;
      if(broken){
        b.querySelector('.arm-break').remove();
        if(+x.enchantLevel>0)b.querySelector('.arm-tile-art')?.append(node('b','arm-enh','+'+x.enchantLevel));
        const mark=node('i','arm-exceed',x.exceedLevel);mark.title='Breakthrough '+x.exceedLevel;b.querySelector('small').append(mark);
      }
      b.setAttribute('aria-label',[x.name,text,gradeName(x.grade),+x.enchantLevel>0?'enhancement '+x.enchantLevel:'',broken?'breakthrough '+x.exceedLevel:''].filter(Boolean).join(', '));
      return b;
    }
    function lookGrid(parent,cls,tiles){const g=node('div','arm-grid arm-look '+cls);g.append(...tiles);parent.append(g);return g}
    // The link to the full tab sits on the line of the title.
    function moreLink(card,label,run,text){
      const bar=node('div','arm-more arm-look'),b=button(label,run);b.className='arm-more-link';
      if(text)bar.append(node('span','',text));bar.append(b);card.querySelector('h2').after(bar);
    }
    const svgPart=(tag,attrs,...kids)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const k in attrs)n.setAttribute(k,attrs[k]);n.append(...kids);return n};
    const divineOrder=['Justice','Freedom','Illusion','Life','Time','Destruction','Death','Wisdom','Destiny','Space'];
    const statArt=(type,divine)=>base+'stat-'+(divine?'lords-':'')+encodeURIComponent(type.toLowerCase())+'.webp';
    // Ten divine stats around a circle. The values are in the list beside it.
    function divineRadar(stats){
      const rows=divineOrder.map(t=>stats.find(x=>x.type===t)),box=node('div','arm-radar arm-look');
      if(rows.some(x=>!x))return null;
      const mid=160,far=112,top=Math.ceil(Math.max(20,...rows.map(x=>+x.value||0))/20)*20;
      const at=(i,part)=>{const a=i*Math.PI/5-Math.PI/2;return [mid+far*part*Math.cos(a),mid+far*part*Math.sin(a)].map(n=>n.toFixed(1))};
      const ring=part=>divineOrder.map((_,i)=>at(i,part).join(',')).join(' ');
      const chart=svgPart('svg',{viewBox:'0 0 320 320','aria-hidden':'true'});
      for(const part of [.25,.5,.75,1])chart.append(svgPart('polygon',{class:'grid',points:ring(part)}));
      rows.forEach((_,i)=>{const [x,y]=at(i,1);chart.append(svgPart('line',{class:'grid',x1:mid,y1:mid,x2:x,y2:y}))});
      const spots=rows.map((x,i)=>at(i,Math.min(1,(+x.value||0)/top)));
      chart.append(svgPart('polygon',{class:'shape',points:spots.map(p=>p.join(',')).join(' ')}),...spots.map(([cx,cy])=>svgPart('circle',{class:'dot',cx,cy,r:3.4})));
      box.append(chart);
      rows.forEach((x,i)=>{
        const a=i*Math.PI/5-Math.PI/2,b=button('');b.className='arm-axis';b.setAttribute('aria-label',x.name+' '+x.value);
        b.style.left=50+44*Math.cos(a)+'%';b.style.top=50+44*Math.sin(a)+'%';b.style.setProperty('--stat-image','url("'+statArt(x.type,true)+'")');
        bind(b,{name:x.name,summary:String(x.value),notes:x.statSecondList||[]});box.append(b);
      });
      return box;
    }
    // One quiet line per board. What a board is for, and the exact count on a narrow page, is in its hover text.
    function boardLine(x){
      const part=Math.min(1,(+x.openNodeCount||0)/Math.max(1,x.totalNodeCount)),b=button('',()=>openBoard(x.id)),note=boardNote(x.name),count=x.openNodeCount+' of '+x.totalNodeCount+' nodes open';
      b.className='arm-boardline';b.dataset.tier=boardTier(x.name);b.style.setProperty('--at',part);b.title=[count,note].filter(Boolean).join(' · ');b.setAttribute('aria-label',[x.name,count,note].filter(Boolean).join(', '));
      const copy=node('span','arm-boardline-copy');copy.append(node('strong','',x.name),node('b','',x.openPercent+'%'),node('small','',x.openNodeCount+'/'+x.totalNodeCount));
      b.append(node('i',''),copy,node('span','arm-boardline-bar'));return b;
    }
    const info=(card,text)=>{const p=node('p','arm-note');p.append(node('span','',text));card.append(p)};
    // One bounded queue for Arcana and Skills. Never fill a new character's panels from an old request.
    const pendingLoadouts=new WeakMap();
    async function loadout(){
      const s=current;
      if(!s)return null;
      if(pendingLoadouts.has(s))return pendingLoadouts.get(s);
      const queue=[...s.boards.map(x=>['board',x]),...s.gear.map(x=>['item',x])],out=new Map();
      let complete=true;
      async function worker(){
        while(queue.length&&current===s){
          const [kind,x]=queue.shift(),result=await details(kind,x).catch(()=>null);
          if(result?.at!==s.at)complete=false;
          if(result)out.set(detailKey(kind,x),result.data);
        }
      }
      const work=Promise.all([worker(),worker(),worker()]).then(()=>current===s?
        {cur:s,complete,detail:(k,x)=>out.get(detailKey(k,x))}:null);
      pendingLoadouts.set(s,work);
      try{return await work}finally{pendingLoadouts.delete(s)}
    }
    const stigmaOrder=["Vaizel's Authority",'Bow of Blessing','Supporting Fire','Explosive Arrow','Griffon Arrow',"Mother Nature's Breath",'Ambush Kick','Stealth'];
    function stigmaRank(x){
      const i=stigmaOrder.indexOf(x.name);
      if(i>=0&&i<3)return i;
      return (x.equip?3:100)+(i>=0?i:stigmaOrder.length);
    }
    function skills(list){
      return list.map(x=>x.category==='Dp'?{...x,equip:!!x.equip && x.skillLevel>0}:x).sort((a,b)=>a.category==='Dp'&&b.category==='Dp'?stigmaRank(a)-stigmaRank(b):0).map(x=>({
        ...x,summary:(x.category==='Dp'?'Stigma':x.category)+' · Lv. '+x.skillLevel,
        notes:[x.acquired?'Learned':'Not learned',x.equip?'Equipped':'Not equipped','Required character level '+x.needLevel]
      }));
    }
    // Overview and Skills use the same expandable rows. Fill in the sources without replacing an open row.
    // Skills and Arcana must count each equipped source exactly once, including Scales.
    function skillSources(data){
      const sources=new Map();
      let complete=data.complete && data.cur.boards.length>0;
      function add(skill,kind,name,n){
        if(!skill||!Number.isInteger(+n)||+n<1){complete=false;return}
        if(!sources.has(skill))sources.set(skill,[]);
        sources.get(skill).push({kind,name,n:+n});
      }
      for(const b of data.cur.boards){
        const board=data.detail('board',b);
        if(!Array.isArray(board?.openSkillEffectList)){complete=false;continue}
        for(const e of board.openSkillEffectList){
          const m=e.desc?.match(/^(.+) \+(\d+)$/);
          if(m)add(m[1],'board',b.name,m[2]);else complete=false;
        }
      }
      for(const g of data.cur.gear){
        const item=data.detail('item',g);
        if(!item){complete=false;continue}
        const arcana=g.slotPos>=41&&g.slotPos<=46;
        for(const k of item.subSkills||[])add(k.name,arcana?'arcana':'gear',g.name,k.level);
      }
      return {sources,complete};
    }
    function arcanaSkill(profile,bonus){
      const skill=profile.skills.find(x=>bonus.id&&x.id===bonus.id)||
        profile.skills.find(x=>x.name===bonus.name&&(!bonus.id||!x.id));
      return skill?.acquired&&Number.isInteger(skill.skillLevel)&&skill.skillLevel>0?skill:null;
    }
    // Only the Ranger rotation needs a mastery reminder, even if a card was removed.
    const masterySkills=['Deadshot','Burst Arrow','Drill Dart','Gale Arrow','Arrow Scattershot',
      'Snipe','Tempest Shot','Marking Shot','Snare Shot'];
    function arcanaTraining(skill,breakdown){
      if(!breakdown.complete||!skill?.acquired||skill.category!=='Active'||
          !masterySkills.includes(skill.name)||!Number.isInteger(skill.skillLevel))return null;
      const parts=breakdown.sources.get(skill.name)||[];
      const base=skill.skillLevel-parts.reduce((n,p)=>n+p.n,0);
      if(base<1||base>=10)return null;
      return {base,remaining:10-base};
    }
    // The layout editor owns the columns. Remember its choice, so a new drawing starts with the right height.
    let skillSplit=true;
    function skillRows(card,list,full=false,compact){
      const prefix=document.documentElement.hasAttribute('data-mobile-app')?'mobile-':'dc-';
      const part=(tag,cls,label)=>node(tag,prefix+cls,label);
      const box=part('div','skills'),legend=part('div','sk-legend'),rows=[];
      box.style.setProperty('--sk-gear','#5fc38a');
      for(const [k,t] of [['base','Base'],['board','Daevanion'],['arcana','Arcana'],['gear','Gear']])legend.append(part('span','sk-'+k,t));
      if(rich&&!full)box.classList.toggle('skill-columns',skillSplit);
      box.append(legend);card.append(box);
      if(!list.length){info(box,'No learned skills yet.');return}
      for(const category of new Set(list.map(x=>x.category))){
        let container=box;
        if(!full){
          container=part('div','skill-group');container.dataset.kind=category;box.append(container);
          container.append(part('h3','arc-title',category+' skills'));
        }
        container.classList.add('arm-skill-rows');
        const group=skills(list.filter(x=>x.category===category));
        if(category!=='Dp')group.sort((a,b)=>Number(!!b.equip)-Number(!!a.equip));
        for(const x of group){
          const row=part('details','sk'+(!x.acquired?' unlearned':'')),top=node('summary'),icon=img(x.icon);icon.className='';
          const mid=part('div','sk-mid'),bar=part('div','sk-bar'),chips=part('div','sk-chips'),more=part('div','sk-more');
          mid.append(node('strong','',x.name),bar,chips);top.append(icon,mid,part('b','sk-level','Lv. '+x.skillLevel));
          row.append(top,more);container.append(row);
          const updatePanel=compact?.add(card,x,bar,chips,more);
          const line=(k,label,n)=>{const r=part('div','sk-line '+prefix+'sk-'+k);r.append(node('span','',label),node('b','',n));more.append(r)};
          const total=()=>{line('total',!x.acquired?'Not learned':x.category==='Passive'?'Total · passive':x.equip?'Total · equipped':'Total · not equipped','Lv. '+x.skillLevel);
            if(x.needLevel)line('required','Required level',x.needLevel);
            if(skillNotes[x.id]){const b=button('Skill details');bind(b,x);more.append(b)}
            updatePanel?.();
          };
          chips.append(node('span','arm-note',x.acquired?'Loading level sources…':'Not learned'));total();
          if(!x.acquired)continue;
          rows.push((sources,complete)=>{
            const parts=sources.get(x.name)||[],sum=k=>parts.filter(p=>p.kind===k).reduce((n,p)=>n+p.n,0);
            const base=x.skillLevel-sum('board')-sum('gear')-sum('arcana');
            chips.replaceChildren();more.replaceChildren();
            const add=(kind,label,n)=>{
              if(n>0){const seg=part('i','sk-'+kind);seg.style.flexGrow=n;bar.append(seg)}
              chips.append(part('span','sk-'+kind,label+(kind==='base'?' ':' +')+n));
            };
            if(complete&&base>=0){add('base','Base',base);line('base','Base level',base)}
            else chips.append(node('span','arm-note','Partial breakdown'));
            if(sum('board'))add('board','Daevanion',sum('board'));
            for(const p of parts.filter(p=>p.kind==='arcana'))add('arcana',p.name,p.n);
            if(sum('gear'))add('gear','Gear',sum('gear'));
            for(const [kind,label] of [['board','Daevanion'],['arcana','Arcana'],['gear','Gear']]){
              for(const p of parts.filter(p=>p.kind===kind))line(kind,label+' · '+p.name,'+'+p.n);
            }
            total();
          });
        }
      }
      loadout().then(data=>{
        if(!data||!box.isConnected)return;
        const {sources,complete}=skillSources(data);
        for(const fill of rows)fill(sources,complete);
      });
    }
    let skillNotes={},reference;
    function titleRows(){return current.titles.titleList.map(x=>({...x,summary:x.equipCategory+' · '+x.ownedCount+' / '+x.totalCount,notes:['Equipped · '+x.ownedPercent+'% of category collected',...(x.equipStatList||[]).map(t=>t.desc),...(x.statList||[]).map(t=>'Collection · '+t.desc)]}))}
    function titleTiles(card){
      lookGrid(card,'arm-three arm-title-tiles',titleRows().map(x=>{
        const kind=({Attack:'Offense',Etc:'Other'})[x.equipCategory]||x.equipCategory,b=lookTile(x,'',kind+' · '+x.ownedCount+' / '+x.totalCount);
        b.querySelector('.arm-tile-copy').append(node('span','arm-title-stats',(x.equipStatList||[]).map(t=>t.desc).join(' · ')));return b;
      }));
    }
    function openBoard(id){
      if(id!=null)boardId=id;
      showFromNav('Daevanion');
      bar.scrollIntoView({block:'nearest',behavior:'instant'});
      views.querySelector('.arm-board-picker [aria-pressed=true]')?.focus({preventScroll:true});
    }
    // Aion-DPS-Meter bb71cc8, species_stats, stat_sheet and attribute IDs.
    /* MIT License

       Copyright (c) 2026 SkeeveTV

       Permission is hereby granted, free of charge, to any person obtaining a copy
       of this software and associated documentation files (the "Software"), to deal
       in the Software without restriction, including without limitation the rights
       to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
       copies of the Software, and to permit persons to whom the Software is
       furnished to do so, subject to the following conditions:

       The above copyright notice and this permission notice shall be included in all
       copies or substantial portions of the Software.

       THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
       IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
       FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
       AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
       LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
       OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
       SOFTWARE. */
    const attributeIds={"STR":1,"DEX":2,"AGI":5,"WIS":6,"INT":3,"CON":4,"Justice":7,"Destruction":13,"Death":14,"Wisdom":15,"Destiny":16,"Space":17,"Time":11,"Life":10,"Illusion":9,"Freedom":8};
    const genusStats={"19":["Attack Bonus",false],
      "28":["Damage Boost",true],
      "31":["Max Attack",false],
      "38":["Critical Attack",false],
      "41":["Critical Damage Defense",false],
      "44":["Critical Damage Boost",true],
      "47":["Critical Damage Tolerance",true],
      "50":["Boss Attack",false],
      "51":["Boss Defense",false],
      "52":["Defense Bonus",false],
      "56":["PvE Attack",false],
      "57":["PvE Defense",false],
      "69":["Power Shard Damage",false],
      "70":["Damage Tolerance",true],
      "98":["Back Attack",false],
      "99":["Back Defense",false],
      "100":["Back Attack Critical Hit",false],
      "101":["Back Attack Critical Hit Resist",false],
      "102":["Back Attack Damage Boost",true],
      "103":["Back Attack Damage Tolerance",true],
      "104":["Accuracy Bonus",false],
      "110":["PvE Accuracy",false],
      "116":["Evasion Bonus",false],
      "122":["PvE Evasion",false],
      "128":["Critical Hit",false],
      "133":["Critical Hit Resist",false],
      "158":["Status Effect Chance",true],
      "159":["Status Effect Resist",true],
      "193":["HP",false],
      "196":["HP increase",true],
      "199":["MP",false],
      "255":["Block",false],
      "284":["Penetration",false],
      "379":["PvE Damage Boost",true],
      "380":["PvE Damage Tolerance",true],
      "393":["Cogni Attack",false],
      "394":["Cogni Defense",false],
      "395":["Cogni Accuracy",false],
      "396":["Cogni Evasion",false],
      "397":["Cogni Critical Hit",false],
      "398":["Cogni Critical Hit Resist",false],
      "400":["Cogni Block",false],
      "401":["Fera Attack",false],
      "402":["Fera Defense",false],
      "403":["Fera Accuracy",false],
      "404":["Fera Evasion",false],
      "405":["Fera Critical Hit",false],
      "406":["Fera Critical Hit Resist",false],
      "408":["Fera Block",false],
      "409":["Natura Attack",false],
      "410":["Natura Defense",false],
      "411":["Natura Accuracy",false],
      "412":["Natura Evasion",false],
      "413":["Natura Critical Hit",false],
      "414":["Natura Critical Hit Resist",false],
      "416":["Natura Block",false],
      "417":["Varian Attack",false],
      "418":["Varian Defense",false],
      "419":["Varian Accuracy",false],
      "420":["Varian Evasion",false],
      "421":["Varian Critical Hit",false],
      "422":["Varian Critical Hit Resist",false],
      "424":["Varian Block",false],
      "442":["Perfect Chance",true],
      "443":["Double Chance",true],
      "444":["Restoration",true],
      "445":["Endurance",true],
      "446":["Perfect Resist",true],
      "447":["Double Resist",true],
      "448":["Restoration Penetration",true],
      "449":["Endurance Penetration",true],
      "587":["Front Attack",false],
      "588":["Front Defense",false],
      "589":["Front Attack Damage Boost",true],
      "590":["Front Attack Damage Tolerance",true],
      "591":["Front Attack Critical Hit",false],
      "592":["Front Attack Critical Hit Resist",false]};
    const sheet={
      'Main Stats':[
        {"name":"Attack","fmt":"n","sum":[[317,1],[19,1],[31,0.5],[33,0.5]],"mult":425},
        {"name":"Defense","fmt":"n","sum":[[52,1],[307,1]],"mult":426},
        {"name":"Accuracy","fmt":"n","sum":[[104,1],[318,1]],"mult":427},
        {"name":"Evasion","fmt":"n","sum":[[116,1],[312,1]],"mult":428},
        {"name":"Critical Hit","fmt":"n","sum":[[128,1]],"mult":429},
        {"name":"Critical Hit Resist","fmt":"n","sum":[[133,1]],"mult":430},
        {"name":"HP","fmt":"n","sum":[[193,1]],"mult":196,"ceil":true},
        {"name":"MP","fmt":"n","sum":[[199,1]],"mult":197,"ceil":true},
        {"name":"Combat Speed","fmt":"p","id":282},
        {"name":"Move Speed","fmt":"p","id":205}
      ],
      'Combat':[
        {"name":"Penetration","fmt":"n","id":284},
        {"name":"Power Shard Damage","fmt":"n","id":69},
        {"name":"Critical Attack","fmt":"n","id":38},
        {"name":"Critical Damage Defense","fmt":"n","id":41},
        {"name":"Back Attack","fmt":"n","id":98},
        {"name":"Back Defense","fmt":"n","id":99},
        {"name":"Front Attack","fmt":"n","id":587},
        {"name":"Front Defense","fmt":"n","id":588},
        {"name":"Damage Boost","fmt":"p","id":28},
        {"name":"Damage Tolerance","fmt":"p","id":70},
        {"name":"Weapon Damage Boost","fmt":"p","id":32},
        {"name":"Critical Damage Boost","fmt":"p","id":44},
        {"name":"Critical Damage Tolerance","fmt":"p","id":47},
        {"name":"Back Attack Damage Boost","fmt":"p","id":102},
        {"name":"Back Attack Damage Tolerance","fmt":"p","id":103},
        {"name":"Front Attack Damage Boost","fmt":"p","id":589},
        {"name":"Front Attack Damage Tolerance","fmt":"p","id":590}
      ],
      'Hit Detection':[
        {"name":"Multi-Hit Chance","fmt":"p","id":146},
        {"name":"Multi-Hit Resist","fmt":"p","id":147},
        {"name":"Back Attack Critical Hit","fmt":"n","id":100},
        {"name":"Back Attack Critical Hit Resist","fmt":"n","id":101},
        {"name":"Front Attack Critical Hit","fmt":"n","id":591},
        {"name":"Front Attack Critical Hit Resist","fmt":"n","id":592},
        {"name":"Block Penetration","fmt":"n","id":256},
        {"name":"Block","fmt":"n","sum":[[255,1]],"mult":432},
        {"name":"Endurance Penetration","fmt":"p","id":449},
        {"name":"Endurance","fmt":"p","id":445},
        {"name":"Restoration Penetration","fmt":"p","id":448},
        {"name":"Restoration","fmt":"p","id":444},
        {"name":"Perfect Chance","fmt":"p","id":442},
        {"name":"Perfect Resist","fmt":"p","id":446},
        {"name":"Double Chance","fmt":"p","id":443},
        {"name":"Double Resist","fmt":"p","id":447}
      ],
      'Status Effects':[
        {"name":"Stun Chance","fmt":"p","sum":[[158,1],[321,1]]},
        {"name":"Status Effect Chance","fmt":"p","id":158},
        {"name":"Status Effect Resist","fmt":"p","id":159}
      ],
      'PvP':[
        {"name":"PvP Attack","fmt":"n","id":58},
        {"name":"PvP Defense","fmt":"n","id":61},
        {"name":"PvP Damage Boost","fmt":"p","id":65},
        {"name":"PvP Damage Tolerance","fmt":"p","id":76},
        {"name":"PvP Accuracy","fmt":"n","id":113},
        {"name":"PvP Evasion","fmt":"n","id":125},
        {"name":"PvP Critical Hit","fmt":"n","id":132},
        {"name":"PvP Critical Hit Resist","fmt":"n","id":136},
        {"name":"PvP Block","fmt":"n","sum":[[569,1]],"mult":432}
      ],
      'PvE':[
        {"name":"PvE Attack","fmt":"n","id":56},
        {"name":"PvE Defense","fmt":"n","id":57},
        {"name":"PvE Accuracy","fmt":"n","id":110},
        {"name":"PvE Evasion","fmt":"n","id":122},
        {"name":"PvE Damage Boost","fmt":"p","id":379},
        {"name":"PvE Damage Tolerance","fmt":"p","id":380},
        {"name":"Boss Attack","fmt":"n","id":50},
        {"name":"Boss Defense","fmt":"n","id":51},
        {"name":"Boss Damage Boost","fmt":"p","id":520},
        {"name":"Boss Damage Tolerance","fmt":"p","id":521}
      ],
      'Genus':[
        {"name":"Cogni Attack","fmt":"n","id":393},
        {"name":"Cogni Defense","fmt":"n","id":394},
        {"name":"Cogni Accuracy","fmt":"n","id":395},
        {"name":"Cogni Evasion","fmt":"n","id":396},
        {"name":"Cogni Critical Hit","fmt":"n","id":397},
        {"name":"Cogni Critical Hit Resist","fmt":"n","id":398},
        {"name":"Cogni Block","fmt":"n","id":400},
        {"name":"Fera Attack","fmt":"n","id":401},
        {"name":"Fera Defense","fmt":"n","id":402},
        {"name":"Fera Accuracy","fmt":"n","id":403},
        {"name":"Fera Evasion","fmt":"n","id":404},
        {"name":"Fera Critical Hit","fmt":"n","id":405},
        {"name":"Fera Critical Hit Resist","fmt":"n","id":406},
        {"name":"Fera Block","fmt":"n","id":408},
        {"name":"Natura Attack","fmt":"n","id":409},
        {"name":"Natura Defense","fmt":"n","id":410},
        {"name":"Natura Accuracy","fmt":"n","id":411},
        {"name":"Natura Evasion","fmt":"n","id":412},
        {"name":"Natura Critical Hit","fmt":"n","id":413},
        {"name":"Natura Critical Hit Resist","fmt":"n","id":414},
        {"name":"Natura Block","fmt":"n","id":416},
        {"name":"Varian Attack","fmt":"n","id":417},
        {"name":"Varian Defense","fmt":"n","id":418},
        {"name":"Varian Accuracy","fmt":"n","id":419},
        {"name":"Varian Evasion","fmt":"n","id":420},
        {"name":"Varian Critical Hit","fmt":"n","id":421},
        {"name":"Varian Critical Hit Resist","fmt":"n","id":422},
        {"name":"Varian Block","fmt":"n","id":424}
      ],
      'Special':[
        {"name":"Mount Ground Move Speed","fmt":"n","id":208},
        {"name":"Mount Sprint Stamina Cost Reduction Rate","fmt":"p","id":210},
        {"name":"Cooldown","fmt":"p","sum":[[215,-1],[385,1]]}
      ],
      'Resources':[
        {"name":"Stamina","fmt":"n","id":242,"div":100},
        {"name":"Flight Power","fmt":"n","id":298,"div":100},
        {"name":"Combat Natural HP Regen","fmt":"n","sum":[[194,1],[275,1]]},
        {"name":"Out-of-Combat Natural HP Regen","fmt":"n","sum":[[194,1],[195,1]]},
        {"name":"HP Potion Recovery","fmt":"n","id":221},
        {"name":"HP Potion Recovery increase","fmt":"p","id":220},
        {"name":"Combat Natural MP Regen","fmt":"n","sum":[[200,1],[276,1]]},
        {"name":"Out-of-Combat Natural MP Regen","fmt":"n","sum":[[200,1],[201,1]]},
        {"name":"MP Cost","fmt":"p","id":386},
        {"name":"Combat Natural Stamina Regen","fmt":"n","sum":[[243,1],[277,1]],"div":100},
        {"name":"Out-of-Combat Natural Stamina Regen","fmt":"n","sum":[[243,1],[244,1]],"div":100},
        {"name":"Combat Natural Flight Power Regen","fmt":"n","id":300,"div":100},
        {"name":"Out-of-Combat Natural Flight Power Regen","fmt":"n","id":301,"div":100}
      ]
    };

    function statWheel(){
      const wheel=node('div','st-wheel');
      // Paths stay sharp at fractional display scales. Keep ornaments outside every label.
      const pin='<path d="M288 8Q290 31 300 36Q310 31 312 8M296 14L300 9 304 14 300 19Z"/>';
      wheel.innerHTML=`<svg aria-hidden="true" viewBox="0 0 600 600" class="st-rims">
       <defs>
        <!-- The six source masks have 40% opacity. Restore their alpha without blurring the contours. -->
        <filter id="st-attribute-ink" color-interpolation-filters="sRGB">
         <feComponentTransfer><feFuncA type="linear" slope="2.5"/></feComponentTransfer>
        </filter>
       </defs>
       <g fill="none" stroke="currentColor">
        <circle cx="300" cy="300" r="297" opacity=".34"/>
        <circle cx="300" cy="300" r="291" opacity=".17" stroke-width="2"/>
        <circle cx="300" cy="300" r="189" opacity=".46"/>
        <circle cx="300" cy="300" r="184" opacity=".12" stroke-width="2"/>
        <path d="M258 115a190 190 0 0 1 84 0M258 485a190 190 0 0 0 84 0" opacity=".9"/>
        <path d="M293 111l7-7 7 7-7 7zM293 489l7-7 7 7-7 7z" fill="#15222e"/>
        <g opacity=".8">${pin}<g transform="rotate(180 300 300)">${pin}</g></g>
        <circle cx="300" cy="300" r="34" opacity=".23"/>
        <path d="M300 251Q304 296 359 300Q304 304 300 349Q296 304 241 300Q296 296 300 251Z" opacity=".5"/>
        <ellipse cx="300" cy="300" rx="60" ry="16" opacity=".23"/>
       </g>
       <g class="st-spark"><path fill="#9adfff" d="M300 274 L302 297 328 300 302 303 300 326 298 303 272 300 298 297Z"/>
       <path fill="white" d="M300 289 303 296 309 291 305 298 312 300 305 302 309 309 303 305 300 311 297 305 291 309 295 302 288 300 295 298 291 291 297 296Z"/></g>
      </svg>`;
      return wheel;
    }
    function sheetValues(entry){
      const values={},v=entry.values;
      for(const rows of Object.values(sheet))for(const r of rows){
        let n=v[r.id];
        if(r.sum){
          if(!r.sum.some(([id])=>Object.hasOwn(v,id)))continue;
          n=r.sum.reduce((sum,[id,w])=>sum+(v[id]??0)*w,0);
          if(r.mult)n=n*(10000+(v[r.mult]??0))/10000;
        }
        if(!Number.isFinite(n))continue;
        n/=r.div||1;
        values[r.name]=r.fmt==='p'?Math.trunc(n/10)/10+'%':String(r.ceil?Math.ceil(n):Math.trunc(n));
      }
      return values;
    }


    // Global Genus Insight roll bounds per genus / slot / effect, in game display units.
    // Facts from wikily.gg/aion-2/genus-insight, via sam-t-anderson/Aion-2-tools
    // (aion2calc/data/global/genus_properties.json). No chances or build data.
    // [percent, Common, Rare, Epic, Unique, Heroic]. null = unavailable grade.
    const rollRanges=[
      [0,[7,14],[10,20],null,null,null],
      [0,[5,10],[7,14],null,null,null],
      [0,[30,60],[40,80],null,null,null],
      [0,[10,20],[20,40],[30,60],[40,80],[50,100]],
      [0,[5,10],[10,20],[15,30],[20,40],[25,50]],
      [0,null,null,[6,12],[8,16],[10,20]],
      [0,null,null,null,[6,12],[8,16]],
      [0,null,null,null,[8,16],[10,20]],
      [0,null,null,null,[80,160],[100,200]],
      [0,null,[10,20],null,null,null],
      [0,null,[5,10],null,null,null],
      [0,null,[7,14],null,null,null],
      [0,null,null,[60,120],[80,160],[100,200]],
      [0,null,null,null,[15,30],[20,40]],
      [0,null,null,null,[10,20],[15,30]],
      [0,null,null,null,[60,120],[80,160]],
      [1,null,null,null,[0.6,1.2],[0.8,1.6]],
      [0,null,null,[10,20],[15,30],[20,40]],
      [0,null,null,[4,8],[6,12],[8,16]],
      [0,null,null,[15,30],[20,40],[25,50]],
      [0,null,null,null,[20,40],[25,50]],
      [0,null,null,[15,30],null,null],
      [0,null,null,[6,12],null,null],
      [0,null,null,[60,120],null,null],
      [0,null,null,[10,20],null,null],
      [1,null,null,null,[2,4],[2.4,4.8]],
      [1,null,null,null,[1,2],[1.5,3]],
      [1,null,null,null,[1.5,3],[2,4]],
      [0,[2,4],[3,6],[4,8],[6,12],[8,16]],
      [0,[4,8],[5,10],[6,12],[8,16],[10,20]],
      [0,[3,6],[5,10],[6,12],[8,16],[10,20]],
      [0,[30,60],[50,100],[60,120],[80,160],[100,200]],
      [0,[5,10],[7,14],[10,20],[15,30],[20,40]],
      [0,[30,60],[40,80],[60,120],[80,160],[100,200]],
      [0,[3,6],[5,10],[7,14],[10,20],[15,30]],
      [0,[20,40],[30,60],[40,80],[60,120],[80,160]],
      [1,[0.1,0.3],[0.2,0.6],[0.4,0.8],[0.6,1.2],[0.8,1.6]],
      [0,[7,14],[10,20],[15,30],[20,40],[25,50]],
      [1,[0.1,0.3],[0.25,0.75],[0.5,1.5],[1,2],[1.5,3]]
    ];
    const rollEffects=[
      {"Cogni Block":0,"Cogni Critical Hit Resist":1,"Cogni Defense":2,"Cogni Evasion":1,"HP":3,"MP":4,"Back Attack":5,"Boss Attack":5,"Front Attack":5,"PvE Attack":5,"Attack Bonus":6,"Critical Attack":7,"Max Attack":7,"Penetration":8,"Cogni Accuracy":9,"Cogni Attack":10,"Cogni Critical Hit":11},
      {"Cogni Block":0,"Cogni Critical Hit Resist":1,"Cogni Defense":2,"Cogni Evasion":1,"HP":3,"MP":4,"Back Defense":12,"Boss Defense":12,"Front Defense":12,"PvE Defense":12,"Back Attack Critical Hit Resist":13,"Critical Damage Defense":8,"Critical Hit Resist":14,"Defense Bonus":15,"Front Attack Critical Hit Resist":13,"HP increase":16,"Cogni Accuracy":9,"Cogni Attack":10,"Cogni Critical Hit":11},
      {"Cogni Block":0,"Cogni Critical Hit Resist":1,"Cogni Defense":2,"Cogni Evasion":1,"HP":3,"MP":4,"Back Attack Critical Hit":17,"Front Attack Critical Hit":17,"Power Shard Damage":18,"PvE Accuracy":19,"Accuracy Bonus":13,"Block":20,"Critical Hit":14,"Evasion Bonus":14,"Cogni Accuracy":9,"Cogni Attack":10,"Cogni Critical Hit":11},
      {"Cogni Block":0,"Cogni Critical Hit Resist":1,"Cogni Defense":2,"Cogni Evasion":1,"HP":3,"MP":4,"PvE Accuracy":21,"PvE Attack":22,"PvE Defense":23,"PvE Evasion":24,"Accuracy Bonus":13,"Attack Bonus":6,"Block":20,"Cogni Damage Boost":25,"Critical Damage Boost":26,"Critical Hit":14,"Damage Boost":26,"Endurance Penetration":26,"Evasion Bonus":14,"PvE Damage Boost":27,"Restoration Penetration":26,"Status Effect Chance":26,"Cogni Accuracy":9,"Cogni Attack":10,"Cogni Critical Hit":11},
      {"Cogni Block":0,"Cogni Critical Hit Resist":1,"Cogni Defense":2,"Cogni Evasion":1,"HP":3,"MP":4,"PvE Accuracy":21,"PvE Attack":22,"PvE Defense":23,"PvE Evasion":24,"Accuracy Bonus":13,"Block":20,"Cogni Damage Tolerance":25,"Critical Damage Tolerance":26,"Critical Hit":14,"Damage Tolerance":26,"Defense Bonus":15,"Endurance":26,"Evasion Bonus":14,"PvE Damage Tolerance":27,"Restoration":26,"Status Effect Resist":26,"Cogni Accuracy":9,"Cogni Attack":10,"Cogni Critical Hit":11},
      {"Fera Block":0,"Fera Critical Hit Resist":1,"Fera Defense":2,"Fera Evasion":1,"HP":3,"MP":4,"Back Attack":5,"Boss Attack":5,"Front Attack":5,"PvE Attack":5,"Attack Bonus":6,"Critical Attack":7,"Max Attack":7,"Penetration":8,"Fera Accuracy":9,"Fera Attack":10,"Fera Critical Hit":11},
      {"Fera Block":0,"Fera Critical Hit Resist":1,"Fera Defense":2,"Fera Evasion":1,"HP":3,"MP":4,"Back Defense":12,"Boss Defense":12,"Front Defense":12,"PvE Defense":12,"Back Attack Critical Hit Resist":13,"Critical Damage Defense":8,"Critical Hit Resist":14,"Defense Bonus":15,"Front Attack Critical Hit Resist":13,"HP increase":16,"Fera Accuracy":9,"Fera Attack":10,"Fera Critical Hit":11},
      {"Fera Block":0,"Fera Critical Hit Resist":1,"Fera Defense":2,"Fera Evasion":1,"HP":3,"MP":4,"Back Attack Critical Hit":17,"Front Attack Critical Hit":17,"Power Shard Damage":18,"PvE Accuracy":19,"Accuracy Bonus":13,"Block":20,"Critical Hit":14,"Evasion Bonus":14,"Fera Accuracy":9,"Fera Attack":10,"Fera Critical Hit":11},
      {"Fera Block":0,"Fera Critical Hit Resist":1,"Fera Defense":2,"Fera Evasion":1,"HP":3,"MP":4,"PvE Accuracy":21,"PvE Attack":22,"PvE Defense":23,"PvE Evasion":24,"Accuracy Bonus":13,"Attack Bonus":6,"Block":20,"Critical Hit":14,"Damage Boost":26,"Endurance Penetration":26,"Evasion Bonus":14,"Fera Damage Boost":25,"PvE Damage Boost":27,"Restoration Penetration":26,"Status Effect Chance":26,"Weapon Damage Boost":26,"Fera Accuracy":9,"Fera Attack":10,"Fera Critical Hit":11},
      {"Fera Block":0,"Fera Critical Hit Resist":1,"Fera Defense":2,"Fera Evasion":1,"HP":3,"MP":4,"PvE Accuracy":21,"PvE Attack":22,"PvE Defense":23,"PvE Evasion":24,"Accuracy Bonus":13,"Block":20,"Critical Hit":14,"Damage Tolerance":26,"Defense Bonus":15,"Endurance":26,"Evasion Bonus":14,"Fera Damage Tolerance":25,"PvE Damage Tolerance":27,"Restoration":26,"Status Effect Resist":26,"Weapon Damage Tolerance":26,"Fera Accuracy":9,"Fera Attack":10,"Fera Critical Hit":11},
      {"HP":3,"MP":4,"Natura Block":0,"Natura Critical Hit Resist":1,"Natura Defense":2,"Natura Evasion":1,"Back Attack":5,"Boss Attack":5,"Front Attack":5,"PvE Attack":5,"Attack Bonus":6,"Critical Attack":7,"Max Attack":7,"Penetration":8,"Natura Accuracy":9,"Natura Attack":10,"Natura Critical Hit":11},
      {"HP":3,"MP":4,"Natura Block":0,"Natura Critical Hit Resist":1,"Natura Defense":2,"Natura Evasion":1,"Back Defense":12,"Boss Defense":12,"Front Defense":12,"PvE Defense":12,"Back Attack Critical Hit Resist":13,"Critical Damage Defense":8,"Critical Hit Resist":14,"Defense Bonus":15,"Front Attack Critical Hit Resist":13,"HP increase":16,"Natura Accuracy":9,"Natura Attack":10,"Natura Critical Hit":11},
      {"HP":3,"MP":4,"Natura Block":0,"Natura Critical Hit Resist":1,"Natura Defense":2,"Natura Evasion":1,"Back Attack Critical Hit":17,"Front Attack Critical Hit":17,"Power Shard Damage":18,"PvE Accuracy":19,"Accuracy Bonus":13,"Block":20,"Critical Hit":14,"Evasion Bonus":14,"Natura Accuracy":9,"Natura Attack":10,"Natura Critical Hit":11},
      {"HP":3,"MP":4,"Natura Block":0,"Natura Critical Hit Resist":1,"Natura Defense":2,"Natura Evasion":1,"PvE Accuracy":21,"PvE Attack":22,"PvE Defense":23,"PvE Evasion":24,"Accuracy Bonus":13,"Attack Bonus":6,"Block":20,"Critical Hit":14,"Endurance Penetration":26,"Evasion Bonus":14,"Multi-hit Chance":26,"Natura Damage Boost":25,"Perfect Chance":26,"PvE Damage Boost":27,"Restoration Penetration":26,"Status Effect Chance":26,"Natura Accuracy":9,"Natura Attack":10,"Natura Critical Hit":11},
      {"HP":3,"MP":4,"Natura Block":0,"Natura Critical Hit Resist":1,"Natura Defense":2,"Natura Evasion":1,"PvE Accuracy":21,"PvE Attack":22,"PvE Defense":23,"PvE Evasion":24,"Accuracy Bonus":13,"Block":20,"Critical Hit":14,"Defense Bonus":15,"Endurance":26,"Evasion Bonus":14,"Multi-hit Resist":26,"Natura Damage Tolerance":25,"Perfect Resist":26,"PvE Damage Tolerance":27,"Restoration":26,"Status Effect Resist":26,"Natura Accuracy":9,"Natura Attack":10,"Natura Critical Hit":11},
      {"HP":3,"MP":4,"Varian Block":0,"Varian Critical Hit Resist":1,"Varian Defense":2,"Varian Evasion":1,"Back Attack":5,"Boss Attack":5,"Front Attack":5,"PvE Attack":5,"Attack Bonus":6,"Critical Attack":7,"Max Attack":7,"Penetration":8,"Varian Accuracy":9,"Varian Attack":10,"Varian Critical Hit":11},
      {"HP":3,"MP":4,"Varian Block":0,"Varian Critical Hit Resist":1,"Varian Defense":2,"Varian Evasion":1,"Back Defense":12,"Boss Defense":12,"Front Defense":12,"PvE Defense":12,"Back Attack Critical Hit Resist":13,"Critical Damage Defense":8,"Critical Hit Resist":14,"Defense Bonus":15,"Front Attack Critical Hit Resist":13,"HP increase":16,"Varian Accuracy":9,"Varian Attack":10,"Varian Critical Hit":11},
      {"HP":3,"MP":4,"Varian Block":0,"Varian Critical Hit Resist":1,"Varian Defense":2,"Varian Evasion":1,"Back Attack Critical Hit":17,"Front Attack Critical Hit":17,"Power Shard Damage":18,"PvE Accuracy":19,"Accuracy Bonus":13,"Block":20,"Critical Hit":14,"Evasion Bonus":14,"Varian Accuracy":9,"Varian Attack":10,"Varian Critical Hit":11},
      {"HP":3,"MP":4,"Varian Block":0,"Varian Critical Hit Resist":1,"Varian Defense":2,"Varian Evasion":1,"PvE Accuracy":21,"PvE Attack":22,"PvE Defense":23,"PvE Evasion":24,"Accuracy Bonus":13,"Attack Bonus":6,"Back Attack Damage Boost":26,"Block":20,"Critical Hit":14,"Endurance Penetration":26,"Evasion Bonus":14,"Front Attack Damage Boost":26,"PvE Damage Boost":27,"Restoration Penetration":26,"Status Effect Chance":26,"Varian Damage Boost":25,"Varian Accuracy":9,"Varian Attack":10,"Varian Critical Hit":11},
      {"HP":3,"MP":4,"Varian Block":0,"Varian Critical Hit Resist":1,"Varian Defense":2,"Varian Evasion":1,"PvE Accuracy":21,"PvE Attack":22,"PvE Defense":23,"PvE Evasion":24,"Accuracy Bonus":13,"Back Attack Damage Tolerance":26,"Block":20,"Critical Hit":14,"Defense Bonus":15,"Endurance":26,"Evasion Bonus":14,"Front Attack Damage Tolerance":26,"PvE Damage Tolerance":27,"Restoration":26,"Status Effect Resist":26,"Varian Damage Tolerance":25,"Varian Accuracy":9,"Varian Attack":10,"Varian Critical Hit":11},
      {"Attack Bonus":28,"Back Attack":29,"Boss Attack":29,"Critical Attack":29,"Front Attack":29,"HP":3,"MP":4,"Max Attack":30,"Penetration":31,"PvE Attack":29},
      {"Back Attack Critical Hit Resist":32,"Back Defense":33,"Boss Defense":33,"Critical Damage Defense":33,"Critical Hit Resist":34,"Defense Bonus":35,"Front Attack Critical Hit Resist":32,"Front Defense":33,"HP":3,"HP increase":36,"MP":4,"PvE Defense":33},
      {"Accuracy Bonus":32,"Back Attack Critical Hit":32,"Block":37,"Critical Hit":34,"Evasion Bonus":34,"Front Attack Critical Hit":32,"HP":3,"MP":4,"Power Shard Damage":28,"PvE Accuracy":37},
      {"Accuracy Bonus":32,"Attack Bonus":28,"Back Attack Damage Boost":38,"Block":37,"Critical Damage Boost":38,"Critical Hit":34,"Damage Boost":38,"Double Chance":38,"Endurance Penetration":38,"Evasion Bonus":34,"Front Attack Damage Boost":38,"Status Effect Chance":38},
      {"Accuracy Bonus":32,"Back Attack Damage Tolerance":38,"Block":37,"Critical Damage Tolerance":38,"Critical Hit":34,"Damage Tolerance":38,"Defense Bonus":35,"Double Resist":38,"Endurance":38,"Evasion Bonus":34,"Front Attack Damage Tolerance":38,"Status Effect Resist":38}
    ];
    const genusSlots=[[0,1,2,3,0,2,4,1,2],[5,6,7,8,5,7,9,6,7],[10,11,12,13,10,12,14,11,12],[15,16,17,18,15,17,19,16,17],[20,21,22,23,20,22,24,21,22]];
    function slotEffects(g,i){return rollEffects[genusSlots[g]?.[i]]||{}}
    function rollInfo(g,i,row){
      if(!row)return;
      const stats=slotEffects(g,i);
      const key=row.stat.trim().toLowerCase().replace(/^regeneration/,'restoration').replace(/^power shard damage bonus$/,'power shard damage');
      const match=Object.keys(stats).find(n=>n.toLowerCase()===key);
      if(!match)return;
      const [percent,...ranges]=rollRanges[stats[match]];
      if(!!percent!==!!row.percent)return;
      const best=Math.max(...ranges.map(r=>r?.[1]??0));
      const valid=r=>r&&row.value>=r[0]&&row.value<=r[1];
      if(!ranges.some(valid))return;
      return {best,ranges,max:row.value===best&&(row.grade<0||!!valid(ranges[row.grade]))};
    }

    let genusPreset=3,genusIndex=0,allApplied=false,stopInsight=()=>{};
    function insightPage(){
      const host=section('Genus Insight'),store=window.XianContent;
      host.id='arm-genus-insight';host.classList.add('gi-host');
      const names=['Cogni','Fera','Natura','Varian','Special'],grades=['Common','Rare','Epic','Unique','Heroic'];
      const colors=['#c8c9cd','#48db81','#47aeff','#ffd75b','#ff912e'],shards=['#69b6ff','#ff7374','#5bda9a','#c995ff','#ffc54d'];
      // Line emblems for the five account genera, reused at both sizes.
      const paths=[
        'M9 10Q18 19 32 19T55 10L50 34Q48 46 32 54Q16 46 14 34ZM13 21L32 32L51 21M17 25Q15 40 29 34M47 25Q49 40 35 34M27 37L32 45L37 37M23 15L32 7L41 15',
        'M6 9L22 18L32 12L42 18L58 9L51 31L46 42L32 55L18 42L13 31ZM13 17L23 22L28 38L17 30M51 17L41 22L36 38L47 30M25 42L32 40L39 42L32 49ZM32 15V31',
        'M32 54V19M32 7Q16 20 32 33Q48 20 32 7ZM32 42Q28 21 9 21Q12 42 32 42Q36 21 55 21Q52 42 32 42ZM21 55Q30 55 32 47Q34 55 43 55',
        'M32 5L39 14L51 13L50 25L59 32L50 39L51 51L39 50L32 59L25 50L13 51L14 39L5 32L14 25L13 13L25 14ZM32 17A15 15 0 1 1 31 17Q48 37 25 43',
        'M32 5L39 24L58 31L39 39L32 59L25 39L6 31L25 24ZM25 24L11 11L17 27M39 24L53 11L47 27M25 39L11 53L17 36M39 39L53 53L47 36M32 25L38 32L32 39L26 32Z'
      ];
      function emblem(j,cls=''){
        const mark=node('span',cls);
        mark.innerHTML='<svg viewBox="0 '+[-1.5,0,-1,0,0][j]+' 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[j]+'"/></svg>';
        return mark;
      }

      const top=node('div','gi-top'),presets=node('div','xp-tabs gi-tabs'),counters=node('div','gi-counters');
      const layout=node('div','gi-layout'),rail=node('div','gi-rail'),dial=node('div','gi-dial'),panel=node('div','gi-detail');
      const context=node('div','gi-context'),board=node('div','gi-board');
      top.append(presets);board.append(rail,dial);context.append(top,board);layout.append(context,panel);
      const source=node('div','st-source'),stamp=node('small','arm-note');
      source.append(stamp);host.append(layout,source);
      let game;
      const lines=(g=genusIndex)=>{
        const page=game?.groups[g].pages[genusPreset-1]||[];
        return Array.from({length:Math.max(9,page.length)},(_,i)=>{
          const [kind,stat,raw]=page[i]||[];
          if(!stat)return null;
          const item=genusStats[stat],percent=item?.[1]||false;
          return {stat:item?.[0]||('Stat #'+stat+' (raw)'),value:raw/(percent?100:1),percent,grade:kind>=1&&kind<=5?kind-1:-1};
        });
      };
      const level=g=>game?.groups[g].level;
      function selectTab(group,options,selected,change){
        group.replaceChildren();
        options.forEach((text,i)=>{
          const b=button(text,()=>{
            if(i===selected)return;
            const prev=group.children[selected],dx=prev.offsetLeft-b.offsetLeft,scale=prev.offsetWidth/b.offsetWidth;
            change(i);render();
            const next=group.children[i];
            if(next&&!matchMedia('(prefers-reduced-motion: reduce)').matches)next.animate([{transform:'translateX('+dx+'px) scaleX('+scale+')'},{transform:'none'}],{pseudoElement:'::after',duration:220,easing:'ease-out'});
            next?.focus({preventScroll:true});
          });
          b.setAttribute('aria-pressed',String(i===selected));group.append(b);
        });
      }
      const modes=node('div','xp-tabs gi-tabs'),detail=node('div','gi-readout');
      const controls=node('div','gi-controls');
      controls.append(counters,modes);panel.append(controls,detail);
      function crystal(k){
        const title=k===5?'Universal':names[k];
        // Login counters are currency. Unused crystal items in Storage are separate.
        const amount=game?.crystals?.[[1,0,2,3,4,5][k]];
        const b=button('',null);b.disabled=true;
        b.className='gi-crystal';
        const jewel=node('img');jewel.alt='';jewel.src='assets/atlas/soul-'+(531900004+k)+'.png';
        b.title=title+' Soul Crystals · '+(amount!=null?'Last login · '+date(game.at):'Waiting for a login reading');
        const count=amount?.toLocaleString('en-US')??'—';
        b.setAttribute('aria-label',title+' Soul Crystals · '+count);
        b.append(jewel,node('b','',count));
        return b;
      }
      function render(){
        game=store.gameReadings()?.insight;
        stamp.textContent=game?'Account-wide · '+date(game.at)+(game.groups[genusIndex].pages[genusPreset-1]?'':' · Preset unavailable'):'Waiting for a game login';
        const g=genusIndex,lv=level(g),list=lines();
        selectTab(presets,['1','2','3','4','5'],genusPreset-1,i=>genusPreset=i+1);
        counters.replaceChildren(crystal(g),crystal(5));
        layout.style.setProperty('--genus',shards[g]);
        rail.replaceChildren();
        names.forEach((name,j)=>{
          const b=button('',()=>{genusIndex=j;allApplied=false;render()});
          b.className='gi-genus';b.setAttribute('aria-pressed',String(j===g));
          b.style.setProperty('--genus',shards[j]);
          const slots=lines(j),filled=slots.filter(Boolean).length;
          const dots=node('span','gi-dots');
          for(const row of slots){const dot=node('i');if(row)dot.style.background=colors[row.grade];dots.append(dot)}
          const copy=node('span','gi-caption'),count=node('small','',filled+'/'+slots.length);
          copy.append(node('strong','',name),count,dots);
          b.append(emblem(j,'gi-seal'),copy);rail.append(b);
        });
        dial.replaceChildren();dial.style.setProperty('--tone',shards[g]);
        const center=node('div','gi-center');
        center.append(emblem(g),node('strong','',names[g]),node('small','',lv!=null?'Lv. '+lv:'—'));
        dial.append(center);
        list.forEach((row,i)=>{
          const a=(-104-i*264/(list.length-1))*Math.PI/180,b=button(String(i+1),null);b.disabled=true;
          b.className='gi-orb';b.style.left=50+44*Math.cos(a)+'%';b.style.top=50+44*Math.sin(a)+'%';
          b.style.setProperty('--tone',row&&row.grade>=0?colors[row.grade]:'#546271');
          b.title='Slot '+(i+1)+' · '+(row?row.stat+' '+row.value+(row.percent?'%':''):'No reading');
          b.setAttribute('aria-label',b.title);dial.append(b);
        });
        selectTab(modes,['Insight Info','All Applied Effects'],+allApplied,i=>allApplied=!!i);
        detail.replaceChildren();
        if(allApplied){
          const sums=new Map();
          for(let j=0;j<names.length;j++)for(const row of lines(j))if(row){
            const key=row.stat.toLowerCase()+'|'+row.percent;
            const item=sums.get(key)||{...row,value:0};item.value+=row.value;sums.set(key,item);
          }
          const received=game?.groups.filter(x=>x.pages[genusPreset-1]?.length).length??0;
          if(received>0&&received<5)detail.append(node('small','gi-incomplete','Partial total · '+received+' of 5 groups available'));
          for(const row of sums.values()){
            const line=node('div','gi-line');line.append(node('span','',row.stat),node('b','',Number(row.value.toFixed(2))+(row.percent?'%':'')));detail.append(line);
          }
          if(!sums.size)detail.append(node('p','','No effects recorded yet.'));
          return;
        }
        const heading=node('div','gi-heading');
        heading.append(node('strong','',names[g]+' Insight'),node('span','',lv==null?'—':'Lv. '+lv+(lv===10?' (MAX)':'')));
        const bar=node('progress');bar.max=10;bar.value=lv||0;bar.setAttribute('aria-label','Genus level');
        const columns=node('div','gi-columns');
        columns.append(node('span','','Analysis effect'),node('span','','Roll'),node('span','','Best'));
        detail.append(heading,bar,columns);
        let openRange=null;
        list.forEach((row,i)=>{
          const line=node('div','gi-line'),slot=node('span','gi-lock',String(i+1)),name=button(row?.stat||'—',null);
          slot.setAttribute('aria-label','Slot '+(i+1));
          name.className='gi-effect';name.style.setProperty('--tone',row&&row.grade>=0?colors[row.grade]:'#98aaba');
          name.disabled=true;name.title=grades[row?.grade]||'Game reading';
          const roll=rollInfo(g,i,row),suffix=row?.percent?'%':'',orb=dial.querySelectorAll('.gi-orb')[i];
          const best=roll?button('',null):node('span','gi-missing','—');
          line.classList.add('gi-slot');
          if(roll){
            const label=roll.max?'MAX':roll.best+suffix;
            const ranges=node('div','gi-ranges');
            const currentRange=roll.ranges[row.grade];
            const action='Best '+row.stat+' · '+roll.best+suffix;
            best.title=action+(currentRange?' · '+grades[row.grade]+' '+currentRange[0]+suffix+' – '+currentRange[1]+suffix:'');
            best.className='gi-limit';
            best.setAttribute('aria-label',best.title+' · Roll ranges');
            best.append(node('span','',label));
            if(roll.max)line.classList.add('gi-max');
            for(const [j,pair] of roll.ranges.entries()){
              if(!pair)continue;
              const part=node('div'),tier=node('span','',grades[j]);
              tier.style.setProperty('--tier',colors[j]);
              part.append(tier,node('b','',pair[0]+suffix+' – '+pair[1]+suffix));
              ranges.append(part);
            }
            const setExpanded=open=>{
              ranges.hidden=!open;
              for(const control of [best,name,orb])control.setAttribute('aria-expanded',String(open));
            };
            setExpanded(false);
            const toggleRange=()=>{
              if(openRange&&openRange!==setExpanded)openRange(false);
              setExpanded(ranges.hidden);
              openRange=ranges.hidden?null:setExpanded;
            };
            line.onclick=e=>{if(!ranges.contains(e.target))toggleRange()};
            name.disabled=false;name.title=best.title;
            orb.disabled=false;orb.onclick=()=>{
              toggleRange();
              if(!ranges.hidden){best.focus({preventScroll:true});line.scrollIntoView({block:'nearest'})}
            };
            orb.title+=' · '+action;
            orb.setAttribute('aria-label',orb.title);
            line.append(slot,name,node('b','',row.value+suffix),best,ranges);
          }else{
            line.append(slot,name,node('b','',row?row.value+suffix:'—'),best);
          }
          const highlight=on=>{orb.classList.toggle('gi-lit',on);line.classList.toggle('gi-lit',on)};
          for(const el of [line,orb]){
            el.onmouseenter=el.onfocusin=()=>highlight(true);
            el.onmouseleave=el.onfocusout=()=>highlight(false);
          }
          detail.append(line);
        });
      }
      window.addEventListener('xian-game-readings',render);
      stopInsight=()=>window.removeEventListener('xian-game-readings',render);
      render();
    }



    function slidingTabs(labels,start,change){
      const bar=node('div','xp-tabs gi-tabs');
      labels.forEach((text,i)=>{
        const b=button(text,()=>{
          const prev=bar.querySelector('[aria-pressed=true]');
          if(prev===b)return;
          prev.setAttribute('aria-pressed','false');b.setAttribute('aria-pressed','true');
          if(!matchMedia('(prefers-reduced-motion: reduce)').matches)b.animate([{transform:'translateX('+(prev.offsetLeft-b.offsetLeft)+'px) scaleX('+prev.offsetWidth/b.offsetWidth+')'},{transform:'none'}],{pseudoElement:'::after',duration:220,easing:'ease-out'});
          change(i);
        });
        b.setAttribute('aria-pressed',String(i===start));bar.append(b);
      });
      return bar;
    }
    // NCSOFT exposes a single published loadout, with no preset number.
    // Save only its own slot. Never copy a preview or a stale, opposite preset.
    const gearSlots=[1,2,3,4,5,6,7,8,19,17,10,22,11,12,13,14,15,16,23,24,41,42,43,44,45,46];
    const jewelSlots=new Set([10,11,12,13,14,15,16,22,23,24]);
    const gearIndex=x=>gearSlots.includes(+x.slotPos)?gearSlots.indexOf(+x.slotPos):gearSlots.length;
    const setKey=i=>'equipment-set-'+i,gearTab=new Map();
    const gearLabels=['PvE','PvP'];
    function equipmentMode(gear){
      let pve=false,pvp=false;
      for(const x of gear){
        if(![17,22,23,24].includes(+x.slotPos))continue;
        const name=String(x.name||'').trim();
        if([215230002,311030002,311040002,311050002,310900002].includes(+x.id)||/^(Devotion Rune|Fighting Spirit Belt|Fierce (Battle )?Amulet)$/i.test(name))pvp=true;
        if([215230001,215240001,215250001,311030001,311040001,311050001,310900001].includes(+x.id)||/^(Clash Rune|Noble Belt|Revelation Amulet)$/i.test(name))pve=true;
      }
      return pve===pvp?null:pvp?1:0;
    }
    function equipmentCopy(s){
      return {at:s.at,gear:s.gear.slice().sort((a,b)=>gearIndex(a)-gearIndex(b)),companions:s.companions};
    }
    function savedEquipment(i,n){
      const entry=read(setKey(i),n);
      if(!entry?.gear?.length||!Array.isArray(entry.gear)||!Number.isFinite(Date.parse(entry.at))||!entry.gear.every(x=>x&&x.slotPos!=null&&!x.preview))return null;
      // Previous versions could label a cached PvE profile as PvP.
      const mode=equipmentMode(entry.gear);
      return mode===i||mode==null&&entry.assigned===true?entry:null;
    }
    function rememberEquipment(s,n,assigned=null){
      if(!s?.gear?.length||s===seed)return false;
      const mode=equipmentMode(s.gear),i=mode??assigned;
      if(i==null||assigned!=null&&i!==assigned)return false;
      const previous=savedEquipment(i,n),snapshot=equipmentCopy(s);
      if(previous&&Date.parse(previous.at)>Date.parse(snapshot.at))return false;
      if(mode==null)snapshot.assigned=true;
      if(previous?.at===snapshot.at&&JSON.stringify(previous.gear)===JSON.stringify(snapshot.gear))return true;
      store(setKey(i),snapshot,n);
      return savedEquipment(i,n)?.at===snapshot.at;
    }
    function equipmentPage(card){
      const owner=who,guess=equipmentMode(current.gear),snapshot=equipmentCopy(current);
      const persisted=rememberEquipment(current,owner);
      const sets=[savedEquipment(0,owner),savedEquipment(1,owner)];
      const top=node('div','gi-top'),body=node('div'),desc=node('small','arm-note'),sum=node('div','arm-sum arm-look');
      let selected=gearTab.get(owner)??guess??0;
      const tabs=slidingTabs(gearLabels,selected,i=>{selected=i;gearTab.set(owner,i);draw()});
      top.append(tabs,desc);if(rich)top.append(sum);card.append(top,body);
      function draw(){
        body.replaceChildren();
        const observed=sets[selected],source=observed||snapshot;
        desc.hidden=!!observed;
        desc.textContent=observed?'':selected?'PvP preview · Suggested swaps':'Profile preview · Slot unverified';
        const choices={17:['Fighting Spirit Belt','Icon_Acc_Belt_C_021','Belt'],22:['Fierce Battle Amulet','Icon_Equip_EB_EmblemD_MI_abyssshop_L_u_003','Amulet'],23:['Devotion Rune','Icon_Acc_Rune_R_004','Rune 1'],24:['Devotion Rune','Icon_Acc_Rune_R_004','Rune 2']};
        const items=source.gear.map(x=>{
          const swap=choices[x.slotPos];
          // A published Season 2 belt may have no image. Only the displayed icon falls back.
          if(!x.icon&&+x.id===215230002)return {...x,icon:'https://assets.playnccdn.com/static-aion2-gamedata/resources/'+choices[17][1]+'.png'};
          if(observed||!selected||!swap)return x;
          return {name:swap[0],icon:'https://assets.playnccdn.com/static-aion2-gamedata/resources/'+swap[1]+'.png',summary:swap[2]+' · Preview',grade:x.slotPos>=23?'Special':'Unique',slotPos:x.slotPos,preview:true};
        });
        const make=rich?lookTile:tile,groups=new Map();
        if(rich){
          const parts=node('div','arm-parts arm-look');body.append(parts);
          for(const [key,title] of [['gear','Weapons and armor'],['jewels','Accessories'],['cards','Arcana'],['wings','Wings and pet']]){
            const part=node('div','arm-part'),head=node('div','arm-part-head',title),list=node('div','arm-grid');
            part.dataset.part=key;head.dataset.glyph=key;head.setAttribute('role','heading');head.setAttribute('aria-level','3');
            part.append(head,list);parts.append(part);groups.set(key,list);
          }
          const worn=items.filter(x=>+x.slotPos<41),grades=new Map(),add=key=>worn.reduce((n,x)=>n+(+x[key]||0),0);
          for(const x of worn)grades.set(x.grade,(grades.get(x.grade)||0)+1);
          sum.replaceChildren(...[...grades].map(([grade,n])=>{const b=node('b','',n+' '+gradeName(grade));b.dataset.grade=grade;return b}));
          for(const [label,key] of [['Enhancement','enchantLevel'],['Breakthrough','exceedLevel']]){const part=node('span','',label);part.append(node('strong','',add(key)));sum.append(part)}
          sum.hidden=items.some(x=>x.preview);
        }else groups.set('all',node('div','arm-grid')),body.append(groups.get('all'));
        const place=(key,n)=>(groups.get(key)||groups.get('all')).append(n);
        for(const x of items)place(+x.slotPos>=41?'cards':jewelSlots.has(+x.slotPos)?'jewels':'gear',x.preview?make(x):make(x,'item'));
        if(!items.some(x=>Number(x.slotPos)===46||x.slotPosName==='Arcana6'||/^Scales\b/i.test(x.name))){
          const empty=button('',()=>show('Arcana'));empty.className='arm-tile gi-scales';
          const copy=node('span','arm-tile-copy');copy.append(node('strong','arm-name','Scales'),node('small','','Arcana 6 · Not on profile'));
          empty.append(node('span','arm-tile-art',rich?'':'⚖'),copy);place('cards',empty);
        }
        for(const key of ['wing','pet']){const x=source.companions?.[key];if(x?.name)place('wings',make({...x,summary:key==='wing'?'Wings':'Pet · Lv. '+x.level}))}
        for(const list of groups.values())if(!list.childElementCount)list.parentElement.remove();
        const footer=node('div','gi-foot'),label=gearLabels[selected];
        const text=node('small','arm-note',guess===selected&&current!==seed&&!persisted?'Could not save this set on this device.':
          'Equip '+label+' in game, then refresh. NCSOFT publishes one set and may take time to catch up.');
        text.setAttribute('role','status');
        footer.dataset.gearMode=selected;
        const assign=button('Refresh & save '+label,async()=>{
          if(busy||Date.now()-lastManual<5000){text.textContent='Profile checked recently. Retry in a few seconds.';return}
          const target=selected,selection=characterChange,prior=current;
          gearTab.set(owner,target);
          assign.disabled=true;text.textContent='Checking NCSOFT for '+label+'…';
          try{await update(true)}finally{assign.disabled=false}
          if(selection!==characterChange||gearTab.get(owner)!==target)return;
          // A successful refresh recreates the overview, including this button.
          const panel=views.querySelector('[data-gear-mode="'+target+'"]');
          if(!panel)return;
          const note=panel.querySelector('[role=status]');
          if(!current||current===prior||Date.parse(current.at)<=Date.parse(prior.at)){
            note.textContent='No newer NCSOFT profile received. '+label+' unchanged.';return;
          }
          const mode=equipmentMode(current.gear);
          if(mode===target){
            note.textContent=savedEquipment(target,owner)?.at===current.at?
              label+' saved on this device · '+date(current.at):'Could not save '+label+' on this device.';
          }else if(mode!=null){
            note.textContent='NCSOFT still shows '+gearLabels[mode]+'. '+label+' unchanged. Try again after the profile updates.';
          }else if(current.gear.length){
            const checked=current;
            note.textContent='Unclear set · '+checked.gear.filter(x=>choices[x.slotPos]).map(x=>x.name).join(' · ');
            const confirm=button('Confirm as '+label,()=>{
              if(current!==checked||selection!==characterChange||gearTab.get(owner)!==target)return;
              if(!rememberEquipment(checked,owner,target)){note.textContent='Could not save '+label+' on this device.';return}
              redraw();
            });
            panel.append(confirm);
          }else note.textContent='No equipment received. '+label+' unchanged.';
        });
        footer.append(text,assign);body.append(footer);
      }
      draw();
    }


    function statsPage(){
      const host=section('Stats'),owner=who,profile=current;
      const getSheet=()=>window.XianContent.gameReadings()?.sheets?.[owner||'XIAN'];
      const content=node('div','st-body'),status=node('small','arm-note');
      let page=0,available=true;
      const collapsed=new Set();
      const rows=(profile?.stats||[]).filter(x=>x.type!=='ItemLevel');
      const sections=Object.fromEntries(Object.entries(sheet).map(([k,rs])=>[k,rs.map(x=>x.name)]));
      let game,values;
      function drawGrid(container,labels,filter){
        const grid=node('div','st-grid');
        for(const name of labels){
          const value=values[name];
          if(filter&&(value==null||parseFloat(value)===0))continue;
          const line=node('div');line.append(node('span','',name),node('b','',value??'—'));grid.append(line);
        }
        container.append(grid);return grid.childElementCount;
      }
      function draw(){
        content.replaceChildren();
        game=getSheet();
        values=game?sheetValues(game):{};
        status.textContent=game?'Game · '+(owner||'XIAN')+' · '+date(game.at):'Waiting for a game reading';
        if(page===0){
          const wheel=statWheel();
          const inner=['STR','DEX','AGI','WIS','INT','CON'],outer=['Destruction','Death','Wisdom','Destiny','Space','Time','Life','Illusion','Freedom','Justice'];
          for(const [j,key] of [...inner,...outer].entries()){
            const stat=rows.find(x=>x.type===key),inside=j<6;
            const angle=(inside?j*60-90:(j-6)*36-72)*Math.PI/180,r=inside?20.5:40;
            const b=node('button','st-point '+(inside?'st-inner':'st-outer')),icon=node('img');
            b.type='button';b.style.left=50+r*Math.cos(angle)+'%';b.style.top=50+r*Math.sin(angle)+'%';
            const name=stat?.name||({STR:'Might',DEX:'Dexterity',INT:'Intelligence',CON:'Constitution',AGI:'Precision',WIS:'Willpower'})[key]||key;
            const score=game?game.values[attributeIds[key]]:stat?.value;
            icon.src=base+'stat-'+(inside?'':'lords-')+key.toLowerCase()+'.webp';icon.alt='';
            b.setAttribute('aria-label',name+' '+(score??'—'));
            b.append(icon);if(inside)b.append(node('span','',name));b.append(node('b','',score??'—'));
            bind(b,{name,summary:String(score??'—'),notes:game&&String(score)!==String(stat?.value)?[]:stat?.statSecondList||[]});wheel.append(b);
          }
          const side=node('div','st-readout');side.append(node('h3','',game?'Character stats':'Main values'));drawGrid(side,sections['Main Stats'],false);
          side.append(node('p','arm-note',game?'Hover or tap an attribute for details.':profile?'NCSoft profile · '+date(profile.at)+' · Hover or tap for details.':'Waiting for a character profile.'));
          const columns=node('div','st-columns');columns.append(wheel,side);content.append(columns);
        }else{
          const toggle=node('label','st-toggle'),box=node('input');box.type='checkbox';box.checked=available;
          box.onchange=()=>{available=box.checked;draw();content.querySelector('.st-toggle input').focus({preventScroll:true})};toggle.append(box,' Show available stats only');content.append(toggle);
          let found=0;
          for(const [name,labels] of Object.entries(sections).slice(1)){
            const group=node('details','xp-plan st-group'),head=node('summary');
            head.append(node('strong','st-heading',name));group.append(head);
            const n=drawGrid(group,labels,available);
            if(!n)continue;
            group.open=!collapsed.has(name);
            group.ontoggle=()=>{
              if(!group.isConnected)return;
              if(group.open)collapsed.delete(name);else collapsed.add(name);
            };
            content.append(group);found+=n;
          }
          if(!found)info(content,'No substats recorded. Turn off the filter to see the categories.');
        }
      }
      const footer=node('div','gi-foot');
      footer.append(status);
      const updated=()=>{
        if(host.isConnected&&game?.at!==getSheet()?.at)draw();
      };
      window.addEventListener('xian-game-readings',updated);
      stopInsight=()=>window.removeEventListener('xian-game-readings',updated);
      host.append(slidingTabs(['Main Stats','Sub Stats'],0,i=>{page=i;draw()}),content,footer);draw();
    }


    function skinSource(){return (liveAt===current.at?'NCSOFT profile':'Last known NCSOFT profile')+' · '+date(current.at)}
    function overview(){
      const layout=node('div','arm-overview');layout.dataset.layoutKey='character-overview';layout.dataset.defaultColumns='1';views.append(layout);
      const glyphs={Equipment:'gear',Appearance:'look',Attributes:'stats',Arcana:'cards','Pet & Wings':'wings',Skills:'skills','Equipped Stigmas':'jewels',Daevanion:'boards',Titles:'titles'};
      const block=name=>{const card=section(name,layout);if(rich)card.querySelector('h2').dataset.glyph=glyphs[name];return card};
      const gear=equipmentCopy(current).gear;
      equipmentPage(block('Equipment'));
      const appearance=block('Appearance');
      // The public skin list and the skins extractable from gear are different data.
      if(current===seed){
        appearance.append(node('p','arm-note','Waiting for the NCSOFT profile. Refresh to check for skins.'));
      }else{
        const skins=current.appearance.slice().sort((a,b)=>a.slotPos-b.slotPos).map(x=>({...x,summary:'Appearance · '+slot(x)}));
        if(current.companions.wingSkin?.name)skins.push({...current.companions.wingSkin,summary:'Appearance · Wings'});
        const note=node('p','arm-note');
        const source=node('span','arm-skin-source',skinSource());
        const attribution=node('span','arm-skin-attribution');
        attribution.append(source,' · ');
        note.append(attribution,skins.length?'Profile skins may differ from your visible outfit.':'No skins reported.');
        appearance.append(note);
        if(skins.length){if(rich)lookGrid(appearance,'',skins.map(x=>lookTile(x)));else grid(appearance,skins)}
      }
      const attrs=block('Attributes'),basic=current.stats.filter(x=>x.type!=='ItemLevel');
      for(const [label,rows] of [['Attributes',basic.slice(0,6)],['Divine stats',basic.slice(6)]]){
        if(label==='Divine stats')attrs.append(node('h3','',label));const g=node('div',label==='Divine stats'?'arm-stat-grid arm-divine':'arm-stat-grid');
        if(rich)g.classList.add('arm-look',...label==='Divine stats'?[]:['arm-traits']);
        for(const x of rows){const b=node('button','arm-stat');b.type='button';const si=node('span','arm-stat-icon');si.setAttribute('aria-hidden','true');
          const iconFile='stat-'+(label==='Divine stats'?'lords-':'')+encodeURIComponent(x.type.toLowerCase())+'.webp';
          si.style.setProperty('--stat-image','url("'+base+iconFile+'")');const copy=node('span','arm-stat-text');copy.append(node('small','',x.name.replace(' [',' · ').replace(']','')));
          if(label==='Divine stats'){copy.append(node('span','arm-stat-effect',x.statSecondList?.[0]));const scale=node('meter');scale.min=0;scale.max=Math.max(...rows.map(stat=>stat.value),1);scale.value=x.value;b.append(si,copy,scale)}else b.append(si,copy);
          b.append(node('strong','',x.value));bind(b,{name:x.name,summary:String(x.value),notes:x.statSecondList||[]});g.append(b)}
        const radar=rich&&label==='Divine stats'?divineRadar(rows):null;
        if(radar){const pair=node('div','arm-divine-look');pair.append(radar,g);attrs.append(pair)}else attrs.append(g)}
      const cards=block('Arcana');
      if(rich){
        cards.classList.add('dc-rich');
        // The cards stand in their place at once, so nothing below them moves when the details arrive.
        const fill=window.XianArcanaCards;
        if(fill){fill(cards,{cur:current,waiting:true,detail:()=>null});loadout().then(data=>{if(data&&cards.isConnected)fill(cards,data)})}
      }
      const deck=grid(cards,gear.filter(x=>x.slotPos>=41),'item');
      if(!gear.some(x=>Number(x.slotPos)===46||x.slotPosName==='Arcana6'||/^Scales\b/i.test(x.name)))deck.append(button('Scales · View Arcana',()=>show('Arcana')));
      const c=current.companions;
      if(rich)lookGrid(block('Pet & Wings'),'arm-three',[['wing','Wings'],['wingSkin','Wing skin'],['pet','Pet']].filter(([k])=>c[k]?.name).map(([k,label])=>lookTile({...c[k],summary:label+(c[k].level?' · Lv. '+c[k].level:'')})));
      else grid(block('Pet & Wings'),Object.entries(current.companions).filter(([,x])=>x?.name).map(([k,x])=>({...x,summary:human(k)+(x.level?' · Lv. '+x.level:'')})));
      const sk=block('Skills');skillRows(sk,current.skills.filter(x=>x.acquired&&x.category!=='Dp'));if(rich)moreLink(sk,'All skills',()=>show('Skills'));else sk.append(button('All skills  →',()=>show('Skills')));
      const stigmas=skills(current.skills.filter(x=>x.equip&&x.category==='Dp')),stigmaCard=block('Equipped Stigmas');
      if(rich)lookGrid(stigmaCard,'arm-stigmas',stigmas.map(x=>lookTile({...x,summary:x.skillLevel?'Level '+x.skillLevel:'Not learned'})));else grid(stigmaCard,stigmas);
      const bd=block('Daevanion');
      if(rich){
        const lines=node('div','arm-boardlines arm-look');lines.append(...current.boards.map(boardLine));lines.style.setProperty('--boards',current.boards.length||1);bd.append(lines);
        moreLink(bd,'All boards',()=>openBoard(),fmt(current.boards.reduce((n,b)=>n+(+b.openNodeCount||0),0))+' nodes open');
      }else{
      grid(bd,current.boards.map(x=>({...x,summary:[boardNote(x.name),x.openNodeCount+' / '+x.totalNodeCount+' nodes',x.openPercent+'%'].filter(Boolean).join(' · ')})),'board');
      bd.append(button('All boards  →',()=>openBoard()));
      }
      const tt=block('Titles');
      if(rich){
        const {ownedCount:own,totalCount:all}=current.titles;
        titleTiles(tt);
        moreLink(tt,'All titles',()=>show('Titles'),own!=null&&all!=null?fmt(own)+' of '+fmt(all)+' collected':'');
      }else{grid(tt,titleRows());tt.append(button('All titles  →',()=>show('Titles')))}
    }
    function boards(){
      const card=section('Daevanion'),layout=node('div','arm-board-layout'),choices=node('div','arm-board-picker');
      const center=node('div','arm-board-panel'),effects=node('div','arm-board-effects');
      const all=current.boards,initial=all.find(b=>b.id===boardId)||all[0];
      if(!initial){info(card,'No public boards yet.');return}
      for(const board of all){
        const choice=button('',()=>select(board));
        choice.dataset.tier=boardTier(board.name);choice.setAttribute('aria-label',board.name);
        const meter=node('progress');meter.max=100;meter.value=board.openPercent;
        choice.append(node('strong','',board.name),node('span','',board.openPercent+'%'),meter,node('small','',board.openNodeCount+' / '+board.totalNodeCount+' nodes'));
        const note=boardNote(board.name);if(note)choice.append(node('em','mobile-board-note',note));
        choices.append(choice);
      }
      choices.append(node('small','arm-note',all.reduce((n,b)=>n+b.openNodeCount,0)+' nodes unlocked'));
      layout.append(choices,center,effects);card.append(layout);const v=version;
      let request=0;
      // Only the two detail panels change. Keep all six controls, focus and scroll position intact.
      async function select(x,retry=false){
        if(!retry&&request&&boardId===x.id)return;
        const turn=++request,isCurrent=()=>v===version&&turn===request;
        boardId=x.id;closeTip();
        choices.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(all[i].id===x.id)));
        center.style.minHeight=center.offsetHeight+'px';
        center.replaceChildren(node('p','arm-note','Loading '+x.name+'…'));effects.replaceChildren();
        const saved=await savedDetail('board',x);if(!isCurrent())return;
        if(saved)draw(x,saved);
        const fresh=await details('board',x).catch(()=>null);if(!isCurrent())return;
        if(fresh&&fresh.at!==saved?.at)draw(x,fresh);
        if(!fresh&&!saved){
          center.replaceChildren(node('p','arm-note',x.name+' could not be loaded.'),button('Retry',()=>select(x,true)));
        }
        center.style.minHeight='';
      }
      select(initial);
      function draw(x,r){
        const d=r.data,rows=d.nodeList.filter(n=>n.type!=='None');if(!rows.length)return;
        const cols=rows.map(n=>n.col),rs=rows.map(n=>n.row),minCol=Math.min(...cols),minRow=Math.min(...rs);
        const width=Math.max(...cols)-minCol+1,height=Math.max(...rs)-minRow+1;
        // This heading is profile data. Keep it out of the editor's static text defaults.
        const title=node('div','arm-board-heading'),heading=node('h3','',x.name+' board');
        heading.id='arm-board-name';heading.dataset.tier=boardTier(x.name);title.append(heading,node('small','',x.openNodeCount+' / '+x.totalNodeCount+' nodes · '+width+'×'+height));
        const matrix=node('div','arm-board');matrix.style.gridTemplateColumns='repeat('+width+', minmax(0,1fr))';
        const skillIcon=name=>current.skills.find(s=>s.name===name)?.icon;
        for(const n of rows){
          const b=node('button','arm-node');b.type='button';b.dataset.open=String(!!n.open);b.style.gridColumn=n.col-minCol+1;b.style.gridRow=n.row-minRow+1;
          const grade=['common','rare','legend','unique'].includes(n.grade?.toLowerCase())?n.grade.toLowerCase():'common';
          const art=node('img');art.alt='';art.src=base+'board_icon_'+(n.type==='Start'&&current.profile.className==='Ranger'?'start_ranger':grade+(n.open?'_open':''))+'.webp';b.append(art);
          if(n.type==='Start'&&current.profile.className!=='Ranger'&&CLASS_ICON[current.profile.className])art.src=base+'combat-'+CLASS_ICON[current.profile.className]+'.webp';
          const icon=n.type==='SkillLevel' && skillIcon(n.name?.replace(/^Skill Level Up - /,''));
          if(icon){const skill=img(icon);skill.className='arm-node-skill';b.append(skill)}
          b.setAttribute('aria-label',(n.name||n.type)+' · '+(n.open?'Unlocked':'Locked'));bind(b,{name:n.name||n.type,grade:n.grade,summary:n.open?'Unlocked':'Locked',notes:(n.effectList||[]).map(e=>e.desc)});matrix.append(b);
        }
        center.replaceChildren(title,matrix);window.XianMobileBoard?.(matrix,title);
        effects.replaceChildren(node('h3','','This board'));
        if(!x.openNodeCount)info(effects,x.open?'No nodes unlocked yet.':'Board locked.');
        for(const [name,items] of [['Stat bonuses',d.openStatEffectList],['Skill levels',d.openSkillEffectList]]){
          if(!items?.length)continue;effects.append(node('h4','',name));
          for(const e of items){const match=e.desc?.match(/^(.*) ([+-][\d.%]+)$/),row=node('div','arm-board-effect');
            const icon=name==='Skill levels'&&skillIcon(match?.[1]);if(icon)row.append(img(icon));row.append(node('span','',match?.[1]||e.desc));if(match)row.append(node('b','',match[2]));effects.append(row)}
        }
        if(r.at!==current.at)info(center,'Board saved '+date(r.at));
      }
    }
    let benchmarkMode='pve',arcanaSlot;
    function rankingNote(){
      return 'Rangers by Combat Power · Public server boards · PvE and PvP combined';
    }
    // Belt, amulet and both runes have fixed effects. Keep them in Equipment only.
    const rollSlot=x=>Number.isSafeInteger(x?.id)&&x.id>0&&Number.isInteger(x.slotPos)&&x.slotPos>=1&&x.slotPos<=46&&![17,22,23,24].includes(x.slotPos);
    function powerNote(s){
      const gear=s.gear.filter(rollSlot);
      const samples=gear.map(x=>window.XianContent?.rangerSample?.(x.slotPos,x.id,s.profile.characterName,'Ranger'))
        .filter(x=>x?.basis==='cp-slot'&&Date.now()-Date.parse(x.at)<=2*86400000).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
      const latest=samples[0];
      if(!latest)return 'Waiting for ranked equipment from the desktop app. PvE builds are available now.';
      const counts=latest.regions.map(r=>r.region+' '+r.checked+'/100').join(' · ');
      const detail=latest.regions.map(r=>r.region+' · '+r.low.toLocaleString('en-US')+' – '+r.high.toLocaleString('en-US')+' CP · '+r.boards+'/'+r.expected+' server boards with data').join('\n');
      return {counts:counts+' · '+samples.filter(x=>x.at===latest.at).length+'/'+gear.length+' slots · '+date(latest.at),detail};

    }
    const pct=n=>Number.isFinite(n)?Number(n.toFixed(1))+'%':'—';
    function quality(b,assessment){
      const q=node('span','arm-quality'),marks=node('span','arm-marks');
      for(const line of assessment.lines){const status=line.review||assessment.plans.some(p=>p.line===line.name)?'weak':line.retain?'best':'unknown';const m=node('span','',status==='weak'?'☆':status==='unknown'?'·':'★');m.dataset.line=status;m.title=line.name+' · '+status;marks.append(m)}
      q.append(marks);b.append(q);
    }
    // This reads equipped lines only. Never feed sample counts into Sync odds.
    // A single queue for the roster. Pin every request and write to the owner
    // selected at enqueue time, even when a different character is on screen.
    const rangerTasks=new Map();
    const rosterNames=()=>[...new Set(['XIAN',...(window.XianRoster?.names?.()||[])])];
    let surveyTimer,surveyRunning=false,surveyRoster='';
    async function refreshRangers(){
      if(surveyRunning)return;
      surveyRunning=true;
      const owners=rosterNames(),batches=[],paused=new Set();
      surveyRoster=JSON.stringify(owners);
      let delay=3600000;
      try{
        for(const owner of owners){
          const n=owner==='XIAN'?null:owner;
          try{
            const p=await json(live('profile','',n));
            if(!valid(p,n)||!p.profile.className)continue;
            const job=p.profile.className;
            const slots=p.gear.filter(rollSlot);
            const last=new Map(slots.map(x=>{
              const r=window.XianContent?.rangerSample?.(x.slotPos,x.id,owner,job);
              return [x,r?.basis===(job==='Ranger'?'cp-slot':'class-slot')?Date.parse(r.at)||0:0];
            }));
            // Complete the main BiS categories first on a new ranking cycle.
            const order=[4,19,10,11,12,1,2,3,5,6,7,8,13,14,15,16];
            const priority=x=>order.includes(x.slotPos)?order.indexOf(x.slotPos):100+x.slotPos;
            slots.sort((a,b)=>last.get(a)-last.get(b)||priority(a)-priority(b));
            if(slots.length)batches.push({owner,job,slots});
          }catch{delay=Math.min(delay,900000)}
        }
        // Give every character a turn before starting a second slot.
        while(batches.length){
          const batch=batches.shift(),{owner,job,slots}=batch;
          if(paused.has(job))continue;
          try{
            const sample=await rangerSample(slots.shift(),owner,job);
            if(sample.regions.some(r=>r.partial)){
              delay=Math.min(delay,900000);
              if(sample.paused)paused.add(job);
            }else delay=Math.min(delay,Math.max(300000,Date.parse(sample.at)+86400000-Date.now()));
          }catch{delay=Math.min(delay,900000)}
          if(slots.length)batches.push(batch);
        }
      }finally{
        surveyRunning=false;
        if(surveyRoster!==JSON.stringify(rosterNames()))delay=30000;
        surveyTimer=setTimeout(refreshRangers,delay);
      }
    }
    if(!document.documentElement.hasAttribute('data-mobile-app')){
      surveyRoster=JSON.stringify(rosterNames());
      surveyTimer=setTimeout(refreshRangers,60000);
      window.addEventListener?.('xian-roster',()=>{
        const next=JSON.stringify(rosterNames());
        if(surveyRunning||surveyRoster===next)return;
        surveyRoster=next;clearTimeout(surveyTimer);
        surveyTimer=setTimeout(refreshRangers,30000);
      });
    }
    async function rangerSample(x,owner,job){
      const n=owner==='XIAN'?null:owner;
      const id='equipped-sample-v2-'+x.slotPos+'-'+x.id;
      const valid=data=>data?.id===x.id&&data.slot===x.slotPos&&data.regions?.length===3;
      const stored=window.XianContent?.rangerSample?.(x.slotPos,x.id,owner,job)??(!n&&job==='Ranger'?read(id,null):null);
      const age=Date.now()-Date.parse(stored?.at);
      if(valid(stored)&&stored.basis===(job==='Ranger'?'cp-slot':'class-slot')&&age>=0&&age<(stored.regions.some(r=>r.partial)?300000:86400000)){
        if(!n)window.XianContent?.publishRangers?.(stored,owner,job);
        return stored;
      }
      const path=live('rangers-'+x.slotPos,'',n);
      // The public observations for identical pieces are shared in native code.
      const key=owner+'|'+job+'|'+id;
      if(!rangerTasks.has(key)){
        const task=json(path).then(data=>{
          if(!valid(data))throw Error();
          window.XianContent?.publishRangers?.(data,owner,job);
          return data;
        }).finally(()=>rangerTasks.delete(key));
        rangerTasks.set(key,task);
      }
      return rangerTasks.get(key);
    }


    // Public Questlog snapshots, 2026-12-20. Each tuple has the item, random lines and optional Philosopher's Stone.
    // The lines are descriptive. No probabilities or votes enter the live sample.
    const buildReferences=[
      {author:'Whelps',title:'S2 End Game Ranger Dungeon Heroic Armor',url:'https://questlog.gg/aion-2/en/character-builder/AelonCommandAndTheSharpMerchant?build-id=8655',items:{
        1:['Splendent Horned Dragon Lord Bow','Combat Speed|Damage Boost|Weapon Damage Boost|Might|Multi-Hit Chance','Attack'],
        2:['Splendent Horned Dragon Lord Guard','Combat Speed|Damage Boost|Weapon Damage Boost|Might|Multi-Hit Chance|Attack','Precision'],
        3:['Ancient Spirit Helm',"Double Chance|Attack Increase|Attack|Critical Hit|Focused Eye","Hunter's Resolve"],
        4:['Ancient Spirit Pauldrons','Critical Damage Boost|Double Chance|Critical Hit|Attack|Focused Eye',"Hunter's Resolve"],
        5:['Ancient Spirit Breastplate',"Damage Boost|Critical Hit|Focused Eye|Attack|Hunter's Resolve",'Perfect Chance'],
        6:['Ancient Spirit Greaves','Damage Tolerance|Attack Increase|Critical Hit|Attack|Focused Eye',"Hunter's Resolve"],
        7:['Ancient Spirit Gloves',"Combat Speed|Critical Hit|Focused Eye|Attack|Hunter's Resolve",'Perfect Chance'],
        8:['Ancient Spirit Boots',"Move Speed|Focused Eye|Critical Hit|Attack|Hunter's Resolve",'Perfect Chance'],
        19:['Ancient Spirit Cloak','Double Chance|Attack Increase|Critical Hit|Attack|Focused Eye',"Hunter's Resolve"],
        10:['Splendent Horned Dragon Lord Necklace',"Combat Speed|Might|Critical Hit|Hunter's Resolve|Attack|Focused Eye",'Accuracy'],
        11:['Splendent Horned Dragon Lord Earrings',"Focused Eye|Might|Critical Hit|Move Speed|Attack|Hunter's Resolve"],
        13:['Splendent Horned Dragon Lord Ring','Might|Attack|Drill Dart|Gale Arrow|Deadshot|Burst Arrow','Critical Hit'],
        15:["Ludra's Bracelet",'Illusion [Kaisinel]|Wisdom [Lumiel]|Destruction [Zikel]|Death [Triniel]','Freedom [Vaizel]']
      }},
      {author:'j0ei',title:'Unemployment Final Boss',url:'https://questlog.gg/aion-2/en/character-builder/ExplosiveCoupleAndTop?build-id=11402',items:{
        1:['Splendent Wise Dragon Lord Bow','Combat Speed|Weapon Damage Boost|Multi-Hit Chance|Damage Boost|Might'],
        2:['Splendent Wise Dragon Lord Guard','Combat Speed|Weapon Damage Boost|Multi-Hit Chance|Might|Damage Boost'],
        3:['Nuakum Helm','Attack Increase|Attack|Critical Hit|Double Chance'],
        4:['Nuakum Pauldrons','Critical Damage Boost|Double Chance|Attack|Critical Hit'],
        5:['Nuakum Breastplate','Damage Boost|Perfect Chance|Attack|Critical Hit'],
        6:['Nuakum Greaves','Damage Tolerance|Perfect Chance|Attack Increase|Attack'],
        7:['Nuakum Gloves','Combat Speed|Perfect Chance|Attack|Critical Hit'],
        8:['Nuakum Boots','Move Speed|Perfect Chance|Attack|Critical Hit'],
        19:['Nuakum Cloak','Double Chance|Attack Increase|Attack|Critical Hit'],
        13:['Splendent Wise Dragon Lord Ring','Might|Precision|Deadshot|Tempest Shot',null,'Partial']
      }},
      {author:'j0ei',title:'PVE FINAL BOSS',url:'https://questlog.gg/aion-2/en/character-builder/ExplosiveCoupleAndTop?build-id=11402',items:{
        1:['Splendent Noble Dragon Lord Bow','Combat Speed|Damage Boost|Weapon Damage Boost|Multi-Hit Chance|Might','Precision'],
        2:['Splendent Noble Dragon Lord Guard','Combat Speed|Damage Boost|Weapon Damage Boost|Multi-Hit Chance|Might|Precision','Attack'],
        3:['Splendent Noble Dragon Lord Helm',"Attack Increase|Critical Hit|Hunter's Resolve|Double Chance|Focused Eye|Accuracy",'Attack'],
        4:['Splendent Noble Dragon Lord Pauldrons',"Critical Damage Boost|Double Chance|Critical Hit|Hunter's Resolve|Focused Eye|Accuracy",'Attack'],
        5:['Splendent Noble Dragon Lord Breastplate',"Damage Boost|Perfect Chance|Critical Hit|Hunter's Resolve|Focused Eye|Accuracy",'Attack'],
        6:['Splendent Noble Dragon Lord Greaves',"Damage Tolerance|Perfect Chance|Attack Increase|Hunter's Resolve|Focused Eye|Accuracy",'Attack'],
        7:['Splendent Noble Dragon Lord Gloves',"Combat Speed|Perfect Chance|Critical Hit|Hunter's Resolve|Focused Eye|Accuracy",'Attack'],
        8:['Splendent Noble Dragon Lord Boots',"Move Speed|Perfect Chance|Critical Hit|Hunter's Resolve|Focused Eye|Accuracy",'Attack'],
        19:['Splendent Noble Dragon Lord Cloak',"Double Chance|Attack Increase|Attack|Hunter's Resolve|Focused Eye|Critical Hit",'Attack'],
        10:['Splendent Wise Dragon Lord Necklace',"Combat Speed|Might|Precision|Focused Eye|Hunter's Resolve",'Attack'],
        11:['Splendent Wise Dragon Lord Earrings',"Might|Precision|Critical Hit|Focused Eye|Hunter's Resolve",'Attack'],
        13:['Splendent Wise Dragon Lord Ring','Might|Drill Dart|Deadshot|Gale Arrow|Arrow Scattershot','Precision'],
        15:["Ludra's Bracelet",'Death [Triniel]|Destruction [Zikel]|Wisdom [Lumiel]|Illusion [Kaisinel]','Justice [Nezekan]']
      }},
      {author:'j0ei',title:'Global Andy Starter pack',url:'https://questlog.gg/aion-2/en/character-builder/ExplosiveCoupleAndTop?build-id=11402',items:{
        3:['Vakron Helm','Attack Increase|Attack|Critical Hit|Double Chance'],
        4:['Vakron Pauldrons','Critical Damage Boost|Double Chance|Attack|Critical Hit'],
        5:['Vakron Breastplate','Damage Boost|Perfect Chance|Attack|Critical Hit'],
        6:['Vakron Greaves','Damage Tolerance|Perfect Chance|Attack Increase|Attack'],
        7:['Vakron Gloves','Combat Speed|Perfect Chance|Attack|Critical Hit'],
        8:['Vakron Boots','Move Speed|Perfect Chance|Attack|Critical Hit'],
        19:['Vakron Cloak','Double Chance|Attack Increase|Attack|Critical Hit'],
        13:['Aulamus Ring','Might|Precision|Deadshot|Tempest Shot']
      }}
    ];
    // A single target list per slot family, regardless of item name or grade.
    // Measured usage is not a Sync probability. Never mix the old level search
    // or an unrelated class into the Combat Power population.
    function rollAdvice(a,x,mode,sample,names,skillCap,evidence){
      const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
      const {data,pool,rule}=evidence||{};
      // Some bracelets have several named effects but no editable lines.
      if(data&&(data.subStatRandom===false||data.subStatCount===0&&data.subSkillCountMax===0)){
        return {...a,plans:[],targets:[],replace:[],bis:[],reason:'Fixed effects',needsReview:false,
          note:'These effects cannot be rerolled.',lines:a.lines.map(l=>({...l,retain:true}))};
      }
      const pos=({12:11,14:13,16:15,24:23})[x.slotPos]||x.slotPos;
      const guides=mode==='pve'?buildReferences.map(b=>b.items[pos]).filter(g=>g&&!g[3]):[];
      const held=new Set(a.lines.map(l=>norm(l.name)));
      if(!a.lines.length||held.size!==a.lines.length||held.has('')||held.has('unknownroll')||
         ['Unknown roll','Duplicate roll','Older reading'].includes(a.reason)){
        if(a.reason==='Different item'){a.reason='Incomplete rolls';a.note='Refresh the equipped item to read its rolls.'}
        return a;
      }
      const votes=new Map(),wanted=new Map(),counts=new Map(),byId=new Map(),skills=new Set();
      for(const [id,name] of names)if(id.startsWith('skill:'))skills.add(norm(name));
      for(const l of a.lines)if(l.id!=null)byId.set(l.kind+':'+l.id,l.name);
      // First guide is the endgame PvE build. Count only normal rolls, never
      // promote a bonus Stone as a reroll. Multiple builds can corroborate a stat.
      for(const g of guides)for(const name of g[1].split('|')){
        const key=norm(name);
        votes.set(key,(votes.get(key)||0)+1);
        if(g===guides[0]||votes.get(key)>=2)wanted.set(key,name);
      }
      const age=Date.now()-Date.parse(sample?.at);
      const source=mode==='class'?'class-slot':'cp-slot';
      const regions=sample?.basis===source&&sample.id===x.id&&sample.slot===x.slotPos&&age>=-300000&&age<=2*86400000?sample.regions:[];
      const size=regions.reduce((n,r)=>n+r.usable,0);
      if(size>=10){
        const totals=new Map();
        for(const r of regions)for(const l of r.rolls)totals.set(l.key,(totals.get(l.key)||0)+l.n);
        for(const [id,n] of totals){
          const name=byId.get(id)||names.get(id);
          if(!name)continue;
          const key=norm(name);
          counts.set(key,Math.max(counts.get(key)||0,n));
          if(id.startsWith('skill:'))skills.add(key);
          if(n*2>=size)wanted.set(key,name);
        }
        a.observation={size,regions};
      }
      // Item pools are keyed by ID. A similar name, a guide or an observation
      // alone never certifies that a stat can be rolled on this specific piece.
      const weights=new Set(Object.entries(pool?.weights||{}).filter(([,n])=>n>0).map(([name])=>norm(name)));
      const exact=rule?.id===x.id&&rule?.id!=null;
      const skillPool=new Set((exact?[...(rule.sync?.targets||[]),...rule.lines]:[]).filter(t=>t.kind==='skill').map(t=>norm(t.name)));
      for(const key of skillPool)skills.add(key);
      const skillCount=a.lines.filter(l=>l.kind==='skill').length;
      const adjustable=data?.subStatRandom===true&&data.id===x.id&&data.subStatCount>0&&
        data.subStatCount===a.lines.filter(l=>!l.added).length&&
        (!Number.isInteger(skillCap)||skillCount<=skillCap)&&
        a.lines.every(l=>l.kind==='skill'||weights.has(norm(l.name)))&&
        !['Unrecognized stat','Ambiguous reference','Unknown roll','Duplicate roll'].includes(a.reason);
      const available=(key,skill)=>!evidence||adjustable&&(skill?skillCap>0&&skillPool.has(key):weights.has(key));
      const support=l=>counts.get(norm(l.name))||0;
      const priority=l=>Number(wanted.has(norm(l.name)))*2+support(l)/Math.max(1,size);
      const prefer=(l,r)=>priority(r)-priority(l)||(votes.get(norm(r.name))||0)-(votes.get(norm(l.name))||0);
      const protect=new Set();
      if(guides[0]?.[2])protect.add(norm(guides[0][2]));
      for(const l of a.lines){
        const key=norm(l.name);
        // An extra effect counts as held but its editability on Global is unconfirmed.
        if(l.added||wanted.has(key)||protect.has(key)||(!guides.length&&(l.standing==='best'||l.status==='best'||l.share>=90))){
          protect.add(key);l.retain=true;
        }
      }
      // Preserve verified odds only for the precise allowed outcomes on this item.
      // Recalculate the total when some targets are not slot priorities.
      const original=a.plans.length;
      a.plans=a.plans.filter(p=>!protect.has(norm(p.line))&&(!evidence||exact&&adjustable));
      for(const plan of a.plans){
        if(plan.targets.length){
          const heldSkills=a.lines.filter(l=>l.kind==='skill'&&norm(l.name)!==norm(plan.line)).length;
          const best=plan.targets.filter(t=>(!guides.length||wanted.has(norm(t.name)))&&
            available(norm(t.name),t.kind==='skill')&&(!evidence||t.kind!=='skill'||heldSkills<skillCap));
          if(best.length!==plan.targets.length){
            plan.targets=best;plan.chance=best.reduce((n,t)=>n+t.chance,0);
            plan.gain=best.reduce((n,t)=>n+t.chance*(t.share||0),0);
            delete plan.also;
          }
          if(plan.also&&(!wanted.has(norm(plan.also.target.name))||!available(norm(plan.also.target.name),plan.also.target.kind==='skill')))delete plan.also;
        }
        plan.targets.sort(prefer);
      }
      a.plans=a.plans.filter(p=>p.chance>0);
      a.replace=a.plans.map(p=>p.line);
      if(original&&!a.plans.length){
        a.note='Keep these rolls. No verified change improves a priority roll.';
        a.targets=[];
      }
      if(a.observation){
        const frequency=l=>{
          const key=norm(l.name);
          if(counts.has(key)||byId.get(l.kind+':'+l.id)===l.name)l.usage=100*support(l)/size;
        };
        a.lines.forEach(frequency);
        for(const plan of a.plans)plan.targets.forEach(frequency);
      }
      // Number only missing priorities so rerolls and Sync odds point to visible rows.
      // Slot priorities include alternatives, even if they cannot all fit at once.
      const ranking=new Map(wanted);
      const referenceRanks=new Map();
      if(!guides.length&&mode==='pvp'){
        for(const t of [...a.lines,...(a.targets||[]),...a.plans.flatMap(p=>p.targets)]){
          const key=norm(t.name);
          if(t.retain||t.standing==='best'||t.status==='best')ranking.set(key,t.name);
          if(t.rank>0)referenceRanks.set(key,t.rank);
        }
      }
      const targets=new Set();
      for(const plan of a.plans)for(const t of plan.targets){
        const key=norm(t.name);
        targets.add(key);
        if(!ranking.has(key))ranking.set(key,t.name);
      }
      a.bis=[...ranking].filter(([key])=>!held.has(key)).map(([key,name])=>({
        name,target:targets.has(key),kind:skills.has(key)?'skill':'stat',
        guide:votes.has(key),available:available(key,skills.has(key)),
        usage:counts.has(key)?100*counts.get(key)/size:undefined
      })).sort((l,r)=>prefer(l,r)||(referenceRanks.get(norm(l.name))??Number.MAX_SAFE_INTEGER)-(referenceRanks.get(norm(r.name))??Number.MAX_SAFE_INTEGER));
      const positions=new Map();
      a.bis.forEach((t,i)=>{t.position=i+1;positions.set(norm(t.name),t.position)});
      for(const plan of a.plans)plan.targets=plan.targets.map(t=>({...t,position:positions.get(norm(t.name))}));
      if(!a.plans.length&&(a.needsReview||guides.length||a.observation)){
        const weaker=a.lines.filter(l=>!l.retain).sort((l,r)=>support(l)-support(r));
        const options=weaker.slice(),goals=[];
        let openSkills=Number.isInteger(skillCap)?Math.max(0,skillCap-skillCount):evidence?0:Infinity;
        // Every proposed swap must work independently on the current item.
        // At the cap a skill can only replace another editable skill. Never
        // spend room that a different, hypothetical swap would free up.
        for(const target of a.bis){
          if(!options.length)break;
          if(!target.available||!wanted.has(norm(target.name))||evidence&&(mode!=='pve'||!target.guide))continue;
          const skill=target.kind==='skill';
          let index=options.findIndex(l=>(l.kind==='skill')===skill);
          if(index<0){
            if(skill&&openSkills<=0)continue;
            if(skill)openSkills--;
            index=0;
          }
          const [candidate]=options.splice(index,1);
          candidate.review=true;candidate.targetIndex=target.position;target.target=true;
          goals.push(target);
        }
        a.targets=[];
        if(goals.length){
          a.goals=goals;
          a.needsReview=true;
          a.note='Slot priorities · Confirm the available rolls on this item before using Sync.';
          a.reason='Target '+a.goals.map(t=>t.name).join(' · ');
        }else if(evidence&&a.bis.length&&weaker.length){
          a.reason='Compare slot';a.needsReview=true;
          a.note='No verified replacement for this item. Slot choices are for comparison only.';
        }else if(!weaker.length||wanted.size){
          a.reason=null;a.needsReview=false;
          a.note='No higher priority roll missing for this slot.';
        }else{
          a.reason='No clear upgrade';
          a.note=!a.observation?'Waiting for more same-class equipment readings ('+size+'/10).':'No stronger replacement identified for the remaining rolls.';
        }
      }
      if(evidence&&a.observation){
        // Keep the sample denominator per region. Never infer zero from an
        // unidentified line, or display a rate below the ten-item threshold.
        const lookup=new Map([...names,...byId].map(([id,name])=>[id.split(':')[0]+':'+norm(name),id]));
        for(const l of [...a.lines,...a.bis]){
          const key=l.id!=null?l.kind+':'+l.id:lookup.get(l.kind+':'+norm(l.name));
          l.regional=regions.map(r=>!key||r.usable<10?null:100*(r.rolls.find(t=>t.key===key)?.n||0)/r.usable);
        }
      }
      return a;
    }

    function dailyAdvice(x,data,rule,mode,names=rollNames()){
      const a=window.XianRangerRankings.advise(x,data,rule,syncPools[x.id],mode);
      const sample=window.XianContent?.rangerSample?.(x.slotPos,x.id,current.profile.characterName,current.profile.className);
      return rollAdvice(a,x,mode,sample,names,data.subSkillCountMax,{data,pool:syncPools[x.id],rule});
    }
    function rollNames(){
      const names=new Map(current.skills.map(k=>['skill:'+k.id,k.name]));
      for(const entry of current.gear){
        const cached=read(detailKey('item',entry));
        if(cached?.data?.id===entry.id)for(const stat of cached.data.subStats||[])names.set('stat:'+stat.id,stat.name);
      }
      names.set('stat:WeaponFixingDamage','Attack');
      for(const [id,label] of Object.entries({STR:'Might',AGI:'Precision',MoveSpeed:'Move Speed',CombatSpeed:'Combat Speed',AdditionalHitRate:'Multi-Hit Chance',AmplifyWeaponDamage:'Weapon Damage Boost',AmplifyAllDamage:'Damage Boost',DamageRatio:'Attack Increase',HardHit:'Double Chance',AmplifyCriticalDamage:'Critical Damage Boost',Critical:'Critical Hit',HPRegen:'Natural HP Regen',MPRegen:'Natural MP Regen',MPMax:'MP',HPMax:'HP',DEX:'Dexterity',CON:'Constitution',WIS:'Willpower',Block:'Block',ArmorDefense:'Defense',ArmorEvasion:'Evasion',CriticalResist:'Critical Hit Resist',CriticalDamageDefense:'Critical Damage Defense',FrontAttackDefense:'Front Defense',BackAttackDefense:'Back Defense',WeaponAccuracy:'Accuracy',AbnormalResistance:'Status Effect Resist'}))names.set('stat:'+id,label);
      return names;
    }
    function slotAdvice(x,result,s,names){
      if(!result||result.at!==s.at)return node('p','arm-note','Waiting for current rolls.');
      const data=result.data,stats=data.subStats||[],skills=data.subSkills||[];
      if(data.subStatRandom===false||data.subStatCount===0&&data.subSkillCountMax===0)return node('p','arm-note','Fixed effects · No reroll needed.');
      if(!stats.length&&!skills.length)return node('p','arm-note','No readable rolls.');
      const sample=window.XianContent?.rangerSample?.(x.slotPos,x.id,s.profile.characterName,s.profile.className);
      const lines=[...stats.map(l=>({...l,kind:'stat'})),...skills.map(l=>({...l,kind:'skill'}))];
      // Never use Ranger builds or their probability tables for another class.
      const ranger=s.profile.className==='Ranger';
      if(!ranger){
        if(sample?.basis!=='class-slot'||Date.now()-Date.parse(sample.at)>2*86400000)return node('p','arm-note','Waiting for '+s.profile.className+' data.');
        const usable=sample.regions.reduce((sum,r)=>sum+r.usable+(r.peerCount||0),0);
        if(usable<10)return node('p','arm-note','Too few matching '+s.profile.className+' items ('+usable+'/10).');
      }
      const a=rollAdvice({lines,plans:[],needsReview:true},x,ranger?benchmarkMode:'class',sample,names,data.subSkillCountMax,{data});
      const keep=lines.filter(l=>l.retain).map(l=>l.name);
      const tips=[];
      if(keep.length)tips.push('Keep '+keep.join(' · '));
      if(a.bis?.length)tips.push('Compare only · '+a.bis.map(t=>t.name).join(' · '));
      return node('p','arm-note',tips.join(' / ')||'No verified upgrade yet.');
    }
    // A completed PC observation or a phone sync updates the existing advice.
    let redrawRangers=null,adviceTimer,advisorCache;
    window.addEventListener('xian-rangers',()=>{
      advisorCache=null;
      clearTimeout(adviceTimer);
      adviceTimer=setTimeout(()=>{
        if(active==='Upgrades')redrawRangers?.();
        if(window.XianEclipseAdvisor&&document.documentElement.hasAttribute('data-eclipse-nav'))
          window.dispatchEvent(new Event('xian-advisor-changed'));
      },180);
    });

    // Use only the selected character's current observation. Do not fetch a
    // second set of equipment or use the bundled profile as personal advice.
    function advisorData(comparison,entries){
      const s=current;
      if(!s||s===seed)return null;
      if(!comparison&&advisorCache?.snapshot===s&&advisorCache.stamp===s.at&&advisorCache.size===detailCache.size&&
        Date.now()-advisorCache.calculated<60000)return advisorCache;
      const mode=gearLabels[equipmentMode(s.gear)];
      const pve=mode==='PvE'&&comparison!=='pvp'&&s.profile.className==='Ranger';
      const names=pve&&!entries?rollNames():null;
      const items=s.gear.map(x=>{
        const key=detailKey('item',x),saved=detailCache.get(s.at+'|'+key)||read(key);
        const d=saved?.at===s.at&&sameDetail('item',x,saved.item||saved.data)&&matches('item',x,saved.data)?saved.data:null;
        const rule=pve&&d&&benchmarks.pve.pieces[x.slotPosName];
        const a=rule&&syncPools[x.id]?(entries?entries.find(e=>e.x===x)?.a:dailyAdvice(x,d,rule,'pve',names)):null;
        return {x,d,label:slot(x),a};
      });
      const result={snapshot:s,stamp:s.at,size:detailCache.size,calculated:Date.now(),mode,comparison,items,img};
      if(!comparison)advisorCache=result;
      return result;
    }
    // Both destinations use the same validated snapshot. Only fill missing
    // equipment details, never a second set of board or Arcana requests.
    async function stonesPage(){
      const s=current,v=version,stamp=s?.at,host=node('div','arm-stone-host');
      section('Stones').append(host);
      const render=input=>window.XianEclipseStones.render(host,input);
      const input=advisorData();
      const queue=input?.items.filter(({x,d})=>!d&&x.slotPos<41&&rollSlot(x))||[];
      if(!queue.length){render(input);return}
      const mounted=()=>current===s&&version===v&&s.at===stamp;
      if(input.items.some(({x,d})=>d&&x.slotPos<41))render(input);
      const pending=node('p','arm-note','Reading equipped stones…');
      pending.setAttribute('role','status');host.append(pending);
      if(liveAt!==stamp)await update(false);
      if(!mounted())return;
      async function worker(){
        while(queue.length&&mounted()&&liveAt===stamp){
          const {x}=queue.shift();
          await details('item',x).catch(()=>null);
        }
      }
      await Promise.all([worker(),worker(),worker()]);
      if(mounted())render(advisorData());
    }
    function advisorPanel(card,comparison,entries){
      const advisor=window.XianEclipseAdvisor;
      if(!advisor)return;
      card.dataset.advisorAnchor='';
      if(!document.documentElement.hasAttribute('data-eclipse-nav'))return;
      function reveal(target){
        if(!target)return;
        if(!target.matches('summary,button'))target.tabIndex=-1;
        target.focus({preventScroll:true});
        target.scrollIntoView({block:'center'});
      }
      let host=views.querySelector('.xea-advisor');
      if(!host){
        host=node('section','xea-advisor');
        host.id='arm-build-advisor';host.tabIndex=-1;
        host.setAttribute('aria-label','Build Advisor');
        views.append(host);
        const jump=node('button','xea-jump','Build Advisor');
        jump.type='button';jump.setAttribute('aria-controls',host.id);
        jump.onclick=()=>{
          const plan=host.querySelector('details[data-key="steps"]');
          if(plan)plan.open=true;
          reveal(plan?.firstElementChild||host);
        };
        const choices=card.querySelector('.arm-board-choices');
        if(choices)choices.append(jump);
        else card.querySelector('h2')?.after(jump);
      }
      const go=(name,pos,title,category)=>{
        if(name!=='Upgrades'){
          const ready=()=>{
            if(title&&name==='Skills'&&window.XianEclipseSkills?.select(title))return;
            const tile=title&&name==='Arcana'?[...views.querySelectorAll('.xa-deck .arm-name')].find(x=>x.textContent===title):null;
            reveal(tile?.closest('button')||views.querySelector('h2'));
          };
          if(window.XianEclipseNav?.character)return window.XianEclipseNav.character(name,'',ready);
          showFromNav(name);ready();return;
        }
        const item=pos&&card.querySelector('.arm-tile[data-advisor-slot="'+pos+'"]');
        if(item&&(category==='Enhance'||category==='Amplify'))return reveal(item);
        const row=pos&&views.querySelector('.arm-recommend[data-slot="'+pos+'"]');
        if(row)row.open=true;
        reveal(row?.firstElementChild||item||card.querySelector('.arm-rated-grid,.arm-grid'));
      };
      advisor.detailView(host,advisorData(comparison,entries),go);
    }
    window.addEventListener('xian-appearance',()=>{
      if(active==='Upgrades'&&current&&document.documentElement.hasAttribute('data-eclipse-nav')){
        const card=views.querySelector('[data-advisor-anchor]');
        if(card)advisorPanel(card,current.profile.className==='Ranger'?benchmarkMode:'class');
      }
    });

    function recommendation(card,entry,number,expanded){
      const {x,a}=entry;
      const plan=a.plans[0],box=node('details','arm-recommend arm-rolls'),summary=node('summary');
      box.dataset.slot=x.slotPos;box.open=expanded;
      const label=node('span','arm-rec-label'),choice=plan?'Reroll '+plan.line:a.reason||'Keep current rolls';
      label.dataset.grade=x.grade||'';label.append(node('strong','',x.name),node('small','',slot(x)+' · '+choice));
      const art=node('span','arm-tile-art');art.dataset.grade=x.grade;art.append(img(x.icon));
      if(x.exceedLevel||x.enchantLevel)art.append(node('b',x.exceedLevel?'arm-break':'arm-enh','+'+(x.exceedLevel||x.enchantLevel)));
      if(plan||a.goals)summary.append(node('b','arm-index',number));
      summary.append(art,label);
      if(plan)summary.append(node('b','arm-gain','≈ '+'Est. '+pct(plan.chance*100)+' per Sync'));
      const chevron=node('span','arm-chevron');chevron.setAttribute('aria-hidden','true');summary.append(chevron);box.append(summary);
      const body=node('div','arm-comparison'),left=node('div','roll-panel'),right=node('div','roll-panel');
      const shareOf=l=>a.observation?l.usage:undefined;
      function head(panel,text,last){
        const h=node('div','roll-title');h.append(node('strong','',text),node('span','',a.observation?'Equipped':'Rangers'),node('span','',last));panel.append(h);
      }
      function add(panel,line,num,action,style){
        const row=node('div','arm-compare-line');row.dataset.action=style;
        const name=node('span','arm-line-label');
        if(num)name.append(node('b','roll-number',num));
        const icon=line.kind==='skill'&&current.skills.find(s=>s.name===line.name)?.icon;
        if(icon)name.append(img(icon));
        name.append(node('strong','',line.name));
        if(!num&&line.value!=null)name.append(node('b','roll-value',String(line.value)));
        const share=node('span','roll-share');
        if(Number.isFinite(shareOf(line))){const bar=node('progress');bar.max=100;bar.value=shareOf(line);bar.setAttribute('aria-label','Rangers with '+line.name);share.append(bar)}
        share.append(node('span','',pct(shareOf(line))));
        row.append(name,share,node('b','roll-action',action));panel.append(row);
      }
      const note=(panel,txt)=>panel.append(node('p','roll-note',txt));
      if(!a.lines.some(l=>Number.isFinite(shareOf(l))))left.classList.add('arm-actions-only');
      head(left,'Current rolls','Action');
      for(const line of a.lines){
        const next=a.plans.some(p=>p.line===line.name);
        const first=next&&line.name===plan?.line;
        const check=!line.retain&&(a.reason||line.share==null);
        add(left,line,0,line.added?'Extra':first?'Reroll':next?'Option':line.review?'Reroll '+line.targetIndex:check?'—':'Keep',first||line.review?'reroll':next?'later':check?'check':'keep');
      }
      if(a.observation)note(left,a.observation.size+' items · All names and grades · '+a.observation.regions.map(r=>r.region+' '+r.usable).join(' · '));
      if(a.observation&&window.XianEclipseAdvisor)window.XianEclipseAdvisor.regionView(left,a);
      if(!a.lines.length)note(left,'Rolls unavailable');
      if(a.bis?.length){
        right.classList.add('arm-bis-list');
        if(!a.bis.some(t=>Number.isFinite(t.usage)))right.classList.add('arm-actions-only');
        head(right,'Missing rolls','Status');
        for(const t of a.bis)add(right,t,t.position,t.target?'Target':t.guide?'Guide':t.usage!=null?'Usage':'Rank',t.target?'target':'alternative');
        if(a.bis.some(t=>!t.target))note(right,'Only Target indicates a confirmed option on this item. Other rolls are slot comparisons.');
      }else{
        right.append(node('strong','roll-advice','Missing rolls'));
        note(right,a.note||'No verified priorities for this slot yet.');
      }
      let odds;
      if(plan){
        odds=node('details','arm-sync-odds');
        odds.append(node('summary','','Sync chances · estimated'));
        note(odds,'Estimated from Global reference weights · 26 Nov 2026. Check current odds in game.');
        a.plans.forEach(option=>{
          const group=node('div','arm-reroll-choice');
          const caption=node('strong','arm-reroll-label','Reroll '+option.line);
          group.append(caption);
          head(group,'Aim for','Per Sync');
          option.targets.forEach(t=>add(group,t,t.position,pct(t.chance*100),'target'));
          const outcome=node('div','roll-outcome');
          outcome.append(node('span','','Any listed target'),node('strong','',pct(option.chance*100)));group.append(outcome);
          if(option.also)note(group,'Alternative · '+option.also.target.name+' ('+pct(option.also.target.chance*100)+'). Including it gives '+pct(option.also.combined*100)+' for this line.');
          odds.append(group);
        });
        left.append(odds);
        if(a.plans.length>1)note(odds,'Separate options for your current item. Change one line, then refresh. Chances cannot be added across options.');
      }
      body.append(left,right);box.append(body);
      if(plan&&a.exact&&a.swaps?.length&&a.sync?.line===plan.line&&a.swaps.every(s=>a.plans.some(p=>p.line===s.line&&p.targets.some(t=>t.name===s.target)))){
        const preview=node('details','arm-project');preview.append(node('summary','','Preview upgraded'));
        const changes=node('div','arm-eclipse-swaps');
        a.swaps.forEach((swap,i)=>{
          const row=node('div','arm-arc-target',(i+1)+'. '+swap.line+' → '+swap.target);
          preview.append(row);changes.append(row.cloneNode(true));
        });
        odds.append(changes);
        box.append(preview);
      }
      card.append(box);
    }


    // Other classes combine their own equipment limits and same-class daily observations.
    async function equipmentUpgrades(){
      const s=current,v=version,card=section('Equipment upgrades'),advice=[],names=rollNames();
      advisorPanel(card,'class');
      function renderAdvice(entry){
        const note=slotAdvice(entry.x,entry.result,s,names);
        entry.hint.textContent=note.textContent;
      }
      redrawRangers=()=>{if(v===version&&current===s)advice.forEach(renderAdvice)};
      info(card,s.profile.className+' · Daily targets use the same class and equipment category. At least 10 readable matches are required.');
      const gear=s.gear.filter(rollSlot);
      if(!gear.length){info(card,'No eligible equipment yet.');return}
      const count=node('p','arm-note','Checking upgrade limits…');count.id='arm-equipment-limit-count';card.append(count);
      const queue=[];
      for(const [name,items] of [['Equipment',gear.filter(x=>x.slotPos<41)],['Arcana',gear.filter(x=>x.slotPos>=41)]]){
        if(!items.length)continue;
        const g=node('div','arm-grid');card.append(node('h3','',name),g);
        for(const x of items){
          const b=tile(x,'item'),copy=b.querySelector('.arm-tile-copy');
          b.dataset.advisorSlot=x.slotPos;
          g.append(b);queue.push({x,copy});
        }
      }
      let upgrades=0,unverified=0;
      async function worker(){
        while(queue.length&&v===version){
          const {x,copy}=queue.shift(),result=await details('item',x).catch(()=>null);
          if(v!==version)return;
          const d=result?.data;
          if(!d){unverified++;copy.append(node('small','','Details unavailable'));continue}
          let hasLimit=false,canUpgrade=false;
          for(const [name,level,max] of [['Enchant',x.enchantLevel,d.maxEnchantLevel],['Breakthrough',x.exceedLevel,d.maxExceedEnchantLevel]]){
            if(!(max>0))continue;
            hasLimit=true;
            const left=Math.max(0,max-(level||0));if(left)canUpgrade=true;
            copy.append(node('small',left?'arm-board-bonus':'',name+' '+(level||0)+' / '+max+(left?' · +'+left+' left':' · Max')));
          }
          if(!hasLimit)copy.append(node('small','','No upgrade limit listed'));
          if(result.at!==s.at)copy.append(node('small','','Saved '+date(result.at)));
          for(const stat of d.subStats||[])names.set('stat:'+stat.id,stat.name);
          const hint=node('small','arm-class-advice'),entry={hint,x,result};
          copy.append(hint);advice.push(entry);renderAdvice(entry);
          if(canUpgrade)upgrades++;
        }
      }
      await Promise.all([worker(),worker(),worker()]);
      if(v===version)advice.forEach(renderAdvice);
      if(v===version){
        count.textContent=upgrades+' of '+gear.length+' items below their limit'+(unverified?' · '+unverified+' unverified':'');
        advisorPanel(card,'class');
      }
    }
    async function upgrades(){
      if(current.profile.className!=='Ranger')return equipmentUpgrades();
      const v=version,s=current,ref=benchmarks[benchmarkMode];
      const labels=section('Soul lines'),switcher=node('div','arm-board-choices');
      for(const [mode,text] of [['pve','PvE'],['pvp','PvP']]){const b=button(text,()=>{benchmarkMode=mode;show('Upgrades')});b.setAttribute('aria-pressed',String(mode===benchmarkMode));switcher.append(b)}
      const power=node('details','arm-power-source'),summary=node('summary'),explanation=node('div','arm-note');
      const modes=node('div','arm-upgrade-mode'),counts=node('div','arm-eclipse-counts');
      const sourceLabel=node('span','arm-source-label');
      summary.append(sourceLabel);
      summary.title='Ranger survey details';
      summary.setAttribute('aria-label',summary.title);
      power.append(summary,counts,explanation);modes.append(switcher,power);labels.append(modes);
      function showSource(){
        const model=powerNote(s);
        sourceLabel.textContent='Ranger CP · '+(model.counts||'Waiting for ranked data');
        counts.textContent=model.counts||'';
        explanation.textContent=(model.detail||model)+'\nHighest Combat Power among Rangers indexed on public Shugo.GG server boards. Gear from NCSOFT. Both play modes count. Equipped shows how often a roll appears on items of this type.';
      }
      const gear=s.gear.filter(rollSlot);
      const items=gear.filter(x=>x.slotPos<41).sort((a,b)=>a.slotPos-b.slotPos);
      const gridBox=node('div','arm-grid arm-rated-grid');labels.append(gridBox);
      const entries=items.map(x=>{const b=tile(x,'item');b.dataset.advisorSlot=x.slotPos;gridBox.append(b);return {x,b}});
      const desktop=true;
      const arcana=desktop?gear.filter(x=>x.slotPos>=41).sort((a,b)=>a.slotPos-b.slotPos):
        gear.filter(x=>ref.cards[x.slotPosName]||x.slotPos===46||/^(Arcana6|Scales)$/i.test(x.slotPosName));
      const all=[...entries,...arcana.map(x=>({x}))],results=new Map();
      const reports=node('div','arm-upgrade-reports'),message=node('p','arm-note arm-roll-status');reports.dataset.defaultColumns='1';labels.append(message);views.append(reports);
      const names=rollNames();
      const mounted=()=>v===version&&current===s;
      const missing=()=>all.filter(e=>!results.has(e.x));
      let reading=true;
      // Edit layout must not restore a progress message as a static label.
      message.id='arm-roll-status';
      message.setAttribute('role','status');
      function apply(entry,result){
        if(!result||result.at!==s.at||s===seed)return;
        results.set(entry.x,result);
        for(const stat of result.data.subStats||[])names.set('stat:'+stat.id,stat.name);
        if(entry.b){const rule=ref.pieces[entry.x.slotPosName]??{lines:[],capacity:0,replace:[]};entry.a=dailyAdvice(entry.x,result.data,rule,benchmarkMode,names);
          entry.b.querySelector('.arm-quality')?.remove();quality(entry.b,entry.a)}
      }
      const saved=await Promise.all(all.map(e=>savedDetail('item',e.x,s)));if(v!==version)return;
      all.forEach((e,i)=>apply(e,saved[i]));
      redrawRangers=()=>{
        if(v!==version||current!==s)return;
        for(const e of entries)apply(e,results.get(e.x));
        draw();
      };
      function status(){
        const pending=missing();
        message.hidden=!pending.length;
        if(!pending.length){message.replaceChildren();return}
        if(reading){
          message.textContent='Reading rolls from NCSOFT · '+results.size+' / '+all.length;
          return;
        }
        const retry=button('Retry',()=>{
          if(!mounted())return;
          if(liveAt!==s.at)update(true);
          else loadRolls();
        });
        message.replaceChildren(node('span','','Rolls unavailable from NCSOFT · '+pending.map(e=>slot(e.x)).join(', ')),retry);
      }
      function draw(){
        const oddsOpen=new Set([...reports.querySelectorAll('.arm-sync-odds[open]')].map(e=>e.closest('.arm-recommend').dataset.slot));
        const regionalOpen=new Set([...reports.querySelectorAll('.xea-region[open]')].map(e=>e.closest('.arm-recommend').dataset.slot));
        const expanded=new Map([...reports.querySelectorAll('.arm-recommend')].map(e=>[e.dataset.slot,e.open]));
        const focus=document.activeElement?.closest('.arm-recommend')?.dataset.slot;
        const focusedCard=document.activeElement?.closest('.arm-arcana-gallery button')?.dataset.slot;
        showSource();advisorPanel(labels,benchmarkMode,entries);reports.replaceChildren();labels.querySelector('.arm-resonance')?.remove();
        status();
        const fresh=e=>results.get(e.x)?.at===s.at;
        const priority=entries.filter(e=>fresh(e)&&e.a?.plans.length).sort((a,b)=>window.XianRangerRankings.priorityOrder(a.a,b.a)||a.x.slotPos-b.x.slotPos);
        function routes(title,rows,first,caption){
          const c=section(title,reports);c.querySelector('h2').append(node('small','arm-count xian-count-badge',String(rows.length)));
          info(c,caption);rows.forEach((e,i)=>recommendation(c,e,i+1,first&&i===0));
        }
        const suggestions=entries.filter(e=>fresh(e)&&e.a?.goals?.length&&!e.a.plans.length);
        const upgrades=[...priority,...suggestions];
        if(upgrades.length)routes('Upgrade priority',upgrades,true,'Red marks a replacement option. Equipped shows popularity across grades and builds. Check the current item before spending a Sync.');
        const unverified=entries.filter(e=>fresh(e)&&e.a?.needsReview&&!upgrades.includes(e));
        if(unverified.length)routes('Awaiting data',unverified,false,'These rolls have no confirmed replacement yet.');
        const kept=entries.filter(e=>fresh(e)&&e.a&&!e.a.needsReview&&!e.a.plans.length);
        if(kept.length)routes('Keep for now',kept,false,'These items have no clear next upgrade in this comparison. Expand to check their rolls.');
        const cards=section('Arcana',reports),note=node('p','arm-note');
        note.append(node('span','arm-arcana-intro','Allyria’s Season 2 goals are shown first. '),'Comparisons below use historical KR samples.');
        const gallery=node('div','arm-arcana-gallery'),g=node('div','arm-arcana-grid');cards.append(note,gallery,g);
        const selected=arcana.some(x=>x.slotPos===arcanaSlot)?arcanaSlot:arcana[0]?.slotPos;
        const season=desktop&&benchmarkMode==='pve';
        if(season)note.textContent='Allyria · Season 2 Ranger PvE · Counts show priority skills on each card. Total levels include all bonuses.';
        else if(desktop)note.textContent='Historical KR sample · Counts show popular skills, not PvE priorities.';
        function pick(pos){
          arcanaSlot=pos;
          gallery.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.slot)===pos)));
          g.querySelectorAll('.arm-arcana-report').forEach(c=>{c.hidden=Number(c.dataset.slot)!==pos});
        }
        for(const x of arcana){const r=results.get(x),comparison=ref.cards[desktop?'Arcana'+(x.slotPos-40):x.slotPosName];
          const sample=desktop?(comparison?.id===x.id?comparison:null):/Punish|Protect|Indomit/i.test(x.name)?null:comparison;
          const block=node('article','arm-arcana-report');
          block.dataset.slot=x.slotPos;block.hidden=x.slotPos!==selected;
          const select=tile(x,'item',sample?.partName||cardNames[x.slotPos-41]||x.slotPosName);select.dataset.slot=x.slotPos;select.setAttribute('aria-pressed',String(x.slotPos===selected));
          select.onclick=()=>{closeTip();pick(x.slotPos)};gallery.append(select);
          block.append(node('h3','',x.name));
          const goal=["Chalice of Vigor · Deadshot +20, Gale Arrow +16","Parchment of Vigor · Drill Dart +20, Burst Arrow +20","Compass of Punishment · Deadshot +20, Gale Arrow +16, Arrow Scattershot +16","Bell of Punishment · Hunter’s Resolve +4","Mirror of Punishment · Focused Eye +4, Hunter’s Soul +3","Scales of Punishment · Deadshot or Drill Dart +20, Burst Arrow +20"][x.slotPos-41];
          if(season){
            const plan=arcanaProgress(s,x,r);
            showArcanaGoals(plan,select,block);
            if(r&&sample){
              const details=node('details'),historical=node('summary','','Historical KR popularity · '+sample.partName);
              details.append(historical);showArcanaSample(details,sample,r.data.subSkills||[]);block.append(details);
            }
            if(plan.held!=null&&plan.held<plan.lines.length){
              const missing=plan.lines.filter(l=>!l.present).map(l=>l.choices.map(t=>t.label).join(' or '));
              info(block,'Missing on this card · '+missing.join(' · ')+'. Check total levels before replacing it.');
            }
            g.append(block);continue;
          }
          if(!desktop&&goal)block.append(node('p','arm-note','Season 2 PvE goal · '+goal));
          block.append(slotAdvice(x,r,s,names));
          if(!sample){
            block.append(node('p','','Season 2 · No verified benchmark for this card.'));
            for(const t of r?.data?.subSkills||[])block.append(node('p','',t.name+' +'+t.level));
            g.append(block);continue;
          }
          if(r){
            const observed=new Map([...sample.lines,...sample.best].map(t=>[t.name,t]));
            const skills=r.data.subSkills||[],best=new Set(sample.best.map(t=>arcanaKey(t.name))),held=new Set(skills.map(t=>arcanaKey(t.name)).filter(k=>best.has(k))).size;
            const matches=sample.id===x.id && sample.enchant===x.enchantLevel && skills.length===sample.lines.length && skills.every(t=>sample.lines.some(l=>l.name===t.name&&l.level===t.level));
            const verdict=matches?({meta:'On meta',keep:'Keep',craft:'Craft a new card',unique:'Upgrade grade',enchant:'Enhance'})[sample.verdict]:null;
            const summary=node('span','arm-arc-fit');summary.append(node('b','','◆'.repeat(held)+'◇'.repeat(Math.max(0,best.size-held))),node('small','',held+' of '+best.size+(desktop?' popular skills':' best skills')));select.append(summary);
            for(const t of skills){const row=node('span','arm-arc-skill');row.dataset.best=String(best.has(arcanaKey(t.name)));
              const source=observed.get(t.name)?.icon||t.icon||s.skills.find(skill=>skill.name===t.name)?.icon;if(source)row.append(img(source));
              const copy=node('span');copy.append(node('strong','',t.name),pips(t.level,observed.get(t.name)?.levelMax||4));row.append(copy);select.append(row)}
            const footer=node('span','arm-arc-verdict',!desktop&&verdict||'Current rolls');footer.dataset.meta=String(!desktop&&matches&&sample.verdict==='meta');select.append(footer);

            if(!desktop&&matches&&['keep','craft'].includes(sample.verdict)&&Number.isFinite(sample.beats))info(block,'Chance for a crafted card to improve the skill mix · '+pct(sample.beats*100));
            block.append(node('h4','',desktop?'Historical KR popularity · '+sample.partName:'Best '+best.size+' on a '+sample.partName+' · top Rangers'));
            showArcanaSample(block,sample,skills);
            if(r.at!==s.at)info(block,'Rolls saved '+date(r.at));
          }else info(block,'Card details unavailable.');g.append(block)}
        if(focusedCard)gallery.querySelector('[data-slot="'+focusedCard+'"]')?.focus({preventScroll:true});
        for(const box of reports.querySelectorAll('.arm-recommend')){
          if(expanded.has(box.dataset.slot))box.open=expanded.get(box.dataset.slot);
          if(oddsOpen.has(box.dataset.slot))box.querySelector('.arm-sync-odds')?.setAttribute('open','');
          if(regionalOpen.has(box.dataset.slot))box.querySelector('.xea-region')?.setAttribute('open','');
          if(box.dataset.slot===focus)box.firstElementChild.focus({preventScroll:true});
        }
      }
      function showArcanaGoals(plan,select,block){
        select.append(arcanaCount(plan));
        for(const t of plan.rolls){
          const row=node('span','arm-arc-skill'),copy=node('span');
          row.dataset.best=String(t.priority);
          if(t.icon)row.append(img(t.icon));
          copy.append(node('strong','',t.name),pips(t.level,4));row.append(copy);select.append(row);
        }
        if(!plan.matchesSet)select.append(node('span','arm-arc-verdict','PvE target · '+plan.title));
        block.append(node('h4','','Priority skills · '+plan.title));
        const targets=node('div','arm-arc-targets');
        for(const group of plan.lines){
          for(const t of group.choices){
            const line=node('div','arm-arc-target');
            const total='Total Lv. '+(t.total??'—')+(plan.perCard?'':' / '+t.goal+(t.total>=t.goal?' ✓':''));
            const bonus='Card '+(t.bonus==null?'—':t.bonus?'+'+t.bonus:'0')+(plan.perCard?' / +'+t.goal+(t.bonus>=t.goal?' ✓':''):'');
            const name=node('strong','',t.label);
            line.append(t.icon?img(t.icon):node('span'),name,node('small','',bonus));
            if(t.bonus!=null)line.append(pips(t.bonus,4));else line.append(node('span'));
            line.append(node('small','',total));
            targets.append(line);
          }
        }
        block.append(targets);
        const pair=plan.lines.find(l=>l.choices.length>1);
        if(pair)info(block,'Deadshot or Drill Dart counts once. Pair Burst Arrow with whichever still needs levels.');
        if(plan.other)info(block,(plan.title.startsWith('Chalice')||pair?'After active targets':'Other rolls')+' · '+plan.other);
        else info(block,'Alternative · Marking Shot to total Lv. 12 (skill tier, excluded from the count).');
      }
      function showArcanaSample(block,sample,skills){
        const targets=node('div','arm-arc-targets');
        for(const t of sample.best){
          const line=node('div','arm-arc-target'),owned=skills.find(s=>arcanaKey(s.name)===arcanaKey(t.name));
          if(t.icon)line.append(img(t.icon));
          line.append(node('strong','',t.name));
          if(Number.isFinite(t.share)){
            const meter=node('progress');meter.max=100;meter.value=t.share;
            meter.setAttribute('aria-label',t.name+' · Historical KR popularity');
            line.append(meter,node('span','',pct(t.share)));
          }
          line.append(node('small','',owned?'✓ On yours':'Missing'),pips(owned?.level||0,4));targets.append(line);
        }
        block.append(targets);
      }
      function pips(level,maximum){
        const row=node('span','arm-arc-pips');row.setAttribute('aria-label','Level '+level+' of '+maximum);
        for(let i=0;i<Math.max(level,maximum);i++)row.append(node('i',i<level?'filled':''));return row;
      }
      // After a restart or character switch the saved profile can be recent
      // while individual rolls still belong to an older observation.
      async function loadRolls(){
        reading=true;status();
        if(liveAt!==s.at)await update(false);
        if(!mounted())return;
        if(liveAt===s.at){
          for(let pass=0;pass<2;pass++){
            const queue=missing();
            if(!queue.length)break;
            if(pass)await new Promise(resolve=>setTimeout(resolve,1500));
            async function worker(){
              while(queue.length&&mounted()){
                const e=queue.shift(),fresh=await details('item',e.x).catch(()=>null);
                if(!mounted())return;
                apply(e,fresh);status();
              }
            }
            await Promise.all([worker(),worker()]);
            if(!mounted())return;
            draw();
          }
        }
        reading=false;status();
      }
      draw();
      if(missing().length)await loadRolls();
    }

    const cardNames=['Chalice','Parchment','Compass','Bell','Mirror','Scales'];
    // Allyria's Season 2 Ranger guide, Arcana priority stars. Each group is
    // one line. Set bonuses and optional rolls are separate. Active targets
    // use total levels, passive targets use the bonus on this card only.
    const arcanaPriorities=[
      {lines:[['Deadshot',20],['Gale Arrow',16]],other:'Focused Eye · Hunter’s Resolve'},
      {lines:[['Drill Dart',20],['Burst Arrow',20]],other:'Snipe and Tempest Shot to total Lv. 16'},
      {lines:[['Deadshot',20],['Gale Arrow',16],['Arrow Scattershot',16]],other:''},
      {lines:[['Hunter’s Resolve',4]],other:'Revitalization Contract · Vigilant Eye · Rooting Eye (Slow or Root)'},
      {lines:[['Focused Eye',4],['Hunter’s Soul',3]],other:'Concentrated Fire · Melee Fire or Unyielding Resolve for defense'},
      {lines:[['Deadshot',20,'Drill Dart'],['Burst Arrow',20]],other:'Focused Eye · Hunter’s Resolve'}
    ];
    const arcanaKey=name=>String(name||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]/g,'');
    function arcanaProgress(s,x,result){
      const i=x.slotPos-41,plan=arcanaPriorities[i];
      if(s?.profile?.className!=='Ranger'||!plan)return null;
      const title=cardNames[i]+' of '+(i<2?'Vigor':'Punishment'),perCard=i===3||i===4;
      const skills=Array.isArray(s.skills)?s.skills:[];
      const raw=s.at&&result?.at===s.at&&result.data?.id===x.id?result.data.subSkills:null;
      // An absent, unreadable or stale observation must never become a zero.
      const known=Array.isArray(raw)&&raw.length>0&&raw.every(t=>t?.name&&Number.isInteger(t.level)&&t.level>0&&t.level<=4);
      const rolls=known?raw.map(t=>{
        const skill=t.id&&skills.find(k=>k.id===t.id);
        const key=arcanaKey(skill?.name||t.name);
        return {...t,key,icon:t.icon||skill?.icon,priority:false};
      }):[];
      const lines=plan.lines.map(([name,goal,alternative])=>{
        const choices=(alternative?[name,alternative]:[name]).map(label=>{
          const key=arcanaKey(label),matched=skills.filter(k=>arcanaKey(k.name)===key);
          const skill=matched.length===1?matched[0]:null;
          const total=skill?.acquired&&Number.isInteger(skill.skillLevel)&&skill.skillLevel>0?skill.skillLevel:null;
          const owned=rolls.filter(t=>t.key===key&&(!skill?.id||!t.id||skill.id===t.id));
          for(const t of owned)t.priority=true;
          return {label,goal,total,bonus:known?Math.max(0,...owned.map(t=>t.level)):null,icon:owned[0]?.icon||skill?.icon};
        });
        return {choices,present:choices.some(c=>c.bonus>0)};
      });
      return {title,perCard,rolls,lines,matchesSet:arcanaKey(x.name)===arcanaKey(title),held:known?lines.filter(l=>l.present).length:null,other:plan.other};
    }
    function arcanaCount(plan){
      const summary=node('span','arm-arc-fit'),n=plan.lines.length;
      if(plan.held==null)summary.append(node('small','','Priority skills unavailable'));
      else{
        const marks=node('b','','◆'.repeat(plan.held)+'◇'.repeat(n-plan.held));
        marks.setAttribute('aria-hidden','true');
        summary.append(marks,node('small','',plan.held+' of '+n+' priority '+(n===1?'skill':'skills')));
      }
      summary.title='Allyria · Season 2 PvE · Counts distinct priority skills on this card, regardless of level';
      return summary;
    }
    const setEffects=[
      ['Vigor','Primal Vigor','+60 PvE Attack at 70% HP or higher.','+150 PvE Attack at 70% HP or higher.'],
      ['Magic','Magic Armor','Restore 1,500 MP at 20% MP or lower. Cooldown 30s.','+1,000 PvE Defense at 50% MP or higher.'],
      ['Punishment','Punishing Overture','+5% PvE Damage Tolerance.','+100 PvE Attack and +5% Boss Damage Boost at 70% HP or higher.'],
      ['Protection','Protected Soul','+5% Restoration.','+10% Status Effect Resist. At 30% HP or lower, shield 10,000 damage for 5s. Cooldown 120s.'],
      ['Indomitability','Indomitable Dedication','+5% PvP Damage Tolerance.','On Stun, Knockdown, Airborne, Grab, Frost or Fear, gain +50% PvP Damage Tolerance and +1,000 Critical Hit Resist for 5s. Cooldown 150s.']
    ];
    function arcanaPage(){
      const s=current,v=version,deck=section('Arcana'),slots=node('div','xa-deck'),effects=section('All set effects'),list=node('div','xa-sets');
      const cards=cardNames.map((name,i)=>s?.gear.find(x=>Number(x.slotPos)===41+i||x.slotPosName==='Arcana'+(i+1)||(i===5&&/^Scales\b/i.test(x.name))));
      const rangerDesktop=s&&s!==seed&&s.profile.className==='Ranger';
      const detailsBySlot=[];
      info(deck,(who||'XIAN')+' · '+(s?cards.filter(Boolean).length+' / 6 equipped · '+date(s.at):'No public gear yet'));
      deck.append(slots);
      info(effects,'Global · Season 2 · Highlighted tiers meet the card count. HP, MP and combat conditions still apply.');
      effects.append(list);
      function renderEffects(){
        list.replaceChildren();
        const matches=cards.map((x,i)=>setEffects.findIndex(([type,title])=>detailsBySlot[i]?.set?.name===title||x?.name?.toLowerCase().includes('of '+type.toLowerCase())));
        setEffects.forEach(([type,title,two,four],i)=>{
          const count=matches.filter(m=>m===i).length,box=node('div','xa-set'),h=node('div','xa-heading');
          h.append(node('strong','',title),node('b','',s?count+' equipped':'—'));
          box.append(h,node('small','','Of '+type+' · '+(i<2?'Chalice to Mirror':'Includes Scales')));
          for(const [tier,text] of [[2,two],[4,four]]){
            const row=node('div','xa-bonus'+(count>=tier?' reached':''));
            row.append(node('b','',(count>=tier?'✓ ':'')+tier+' pc'),node('span','',text));box.append(row);
          }
          list.append(box);
        });
      }
      renderEffects();
      cardNames.forEach((name,i)=>{
        const x=cards[i],box=node('div','xa-item');slots.append(box);
        box.append(node('small','xa-label','0'+(i+1)+'   /   '+name));
        if(!x){box.append(node('strong','',s?'Not shown on profile':'No profile data'));if(i===5)box.append(node('small','','Punishment · Protection · Indomitability'));return}
        const lines=node('div','xa-lines','Loading effects…');box.append(tile(x,'item',x.grade),lines);
        details('item',x).catch(()=>null).then(result=>{
          if(v!==version||s!==current)return;
          const d=result?.data;lines.replaceChildren();
          if(!d){lines.textContent='Card details unavailable';return}
          detailsBySlot[i]=d;renderEffects();
          if(result.at!==s.at)lines.append(node('small','','Saved details · '+date(result.at)));
          if(rangerDesktop){
            const plan=arcanaProgress(s,x,result);
            if(plan){
              lines.append(arcanaCount(plan));
              lines.append(node('small','','PvE · '+plan.title));
            }
          }
          for(const m of d.mainStats||[]){
            const stat=m.name.split(' [')[0],points=Number(m.value)+Number(m.extra||0);
            const row=node('span','xa-main');
            row.append(node('strong','',m.name),node('b','',Number.isFinite(points)?points:m.value));lines.append(row);
            if(pantheonStats[stat]&&Number.isFinite(points))lines.append(node('small','xa-pair',pantheonStats[stat].split(' · ').map(t=>t+' '+(points/10).toFixed(1)+'%').join(' · ')));
          }
          for(const k of d.subSkills||[]){
            const row=node('span','xa-skill'),skill=arcanaSkill(s,k),icon=k.icon||skill?.icon;
            if(icon)row.append(img(icon));
            row.append(node('span','',k.name),node('b','','Lv. +'+k.level));
            if(skill&&result.at===s.at){
              const badge=node('b','xa-total',skill.skillLevel);
              badge.title=k.name+' · Total Lv. '+skill.skillLevel+' including all bonuses';
              badge.setAttribute('aria-label',badge.title);
              row.append(badge);
            }
            lines.append(row);
          }
        });
      });
      if(!s?.skills.some(x=>x.category==='Active'&&masterySkills.includes(x.name)))return;
      const notes=node('div','xa-training');
      deck.append(notes);
      // A stale item may still be useful as a preview, but never mix it into skill advice.
      loadout().then(data=>{
        if(!data||s!==current||v!==version||!deck.isConnected)return;
        const breakdown=skillSources(data);
        if(!breakdown.complete){
          notes.append(node('small','','Refresh your character to check Skill Mastery.'));
          return;
        }
        for(const name of masterySkills){
          const plan=arcanaTraining(s.skills.find(x=>x.name===name),breakdown);
          if(!plan)continue;
          const row=node('small','xa-training-row');
          row.append(node('b','',name),node('span','','Skill Mastery '+plan.base+'/10'),
            node('span','','+'+plan.remaining+(plan.remaining===1?' level':' levels')+' with skill points'));
          notes.append(row);
        }
      });
    }
    const pantheonStats={
      Illusion:'Cooldown reduction · Endurance Penetration',Wisdom:'MP cost reduction · Double Chance',
      Life:'HP · Regeneration Chance',Destiny:'MP · Endurance Chance',
      Death:'Critical Hit · Regeneration Penetration',Freedom:'Accuracy · Evasion',Space:'Movement Speed · Block Chance',
      Time:'Combat Speed · Double Resist',Destruction:'Attack · Perfect Resist',Justice:'Defense · Perfect Chance'
    };
    let panCatalog,panPicker;
    async function pantheonPage(){
      const c=section('Pantheon'),v=version,owner=who||'XIAN';
      const waiting=node('p','arm-note','Loading decorations…');c.append(waiting);
      try{panCatalog??=await json(base+'pantheon.json')}catch{waiting.textContent='Decoration list unavailable. Reopen this tab to retry.';return}
      if(v!==version)return;
      waiting.remove();
      const names=['Artwork','Statue','Colossus'],type=i=>i<12?0:i<16?1:2;
      // Game order runs clockwise for paintings, counterclockwise for statues.
      // The visible outer ring has a 6% inset. Keep all twelve centres on its radius.
      const coords=[-53.5,-36.5,-8,8,36.5,53.5,126.5,143.5,172,188,216.5,233.5].map(deg=>{
        const angle=deg*Math.PI/180;
        return [50+44*Math.cos(angle),50+44*Math.sin(angle)];
      }).concat([[32,32],[32,68],[68,68],[68,32],[50,50]]);
      const grades=['','Common','Rare','Legendary','Unique','Heroic'];
      const pct=n=>(n/10).toFixed(1)+'%';
      const animate=(el,offset=0)=>{
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
          el.animate([{opacity:.55,transform:'translateX('+offset+'px)'},{opacity:1,transform:'translateX(0)'}],{duration:210,easing:'ease-out'});
      };
      const catalogs=panCatalog.map(group=>group.filter(x=>x.side!=='Asmodians'));
      function planned(){
        return coords.map((_,i)=>{
          const x=panSync.planned(owner,i);
          return x?.custom?x:catalogs[type(i)].find(t=>t.name===x)||null;
        });
      }
      let mine=planned(),mode='auto';
      const modes=node('div','xp-filter xp-tabs'),syncLabel=node('small','xp-message');
      const currentPreset=()=>panSync.presets(owner).find(x=>mode==='auto'||mode===x.data.key);
      const measured=reading=>reading.data.value.map((n,i)=>n===0?null:panCatalog[type(i)].find(x=>x.displayId===n||x.alternateId===n)||{unknown:true,name:names[type(i)]+' #'+n,stats:{}});
      // Same sliding active background as the dashboard tabs. Capture before the board rebuild.
      function tabRect(group){return group.querySelector('button[aria-pressed=true]')?.getBoundingClientRect()}
      function slide(group,from){
        const next=group.querySelector('button[aria-pressed=true]'),to=next?.getBoundingClientRect();
        if(!from?.width||!to?.width||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
        next.animate([{transform:'translate('+(from.x-to.x)+'px,'+(from.y-to.y)+'px) scaleX('+from.width/to.width+')'},{transform:'none'}],
          {pseudoElement:'::after',duration:210,easing:'cubic-bezier(.22,.75,.22,1)'});
      }
      function choicesForBoard(){
        modes.replaceChildren();
        const all=panSync.presets(owner),latest=all[0]?.data.key;
        const choose=(key,title,on)=>{
          const b=button(title,()=>{const from=tabRect(modes);mode=key;message.textContent='';draw();slide(modes,from);[...modes.children].find(t=>t.textContent===title)?.focus({preventScroll:true})});
          b.setAttribute('aria-pressed',String(on));modes.append(b);
        };
        choose('auto',latest?'Auto · '+latest.slice(1):'Auto · Waiting',mode==='auto'&&!!latest);
        for(const x of [...all].sort((a,b)=>a.data.key.localeCompare(b.data.key)))choose(x.data.key,'Preset '+x.data.key.slice(1),mode===x.data.key);
        choose('plan','Planner 1',mode==='plan'||(!latest&&mode==='auto'));
      }

      const count=node('span','xp-count');
      c.querySelector('h2').append(count);
      const note=node('div','xp-note'),layout=node('div','xp-layout'),stage=node('div','xp-wheel'),totals=node('div','xp-totals'),caption=node('div','xp-caption');
      const left=node('div','xp-left'),right=node('div','xp-right'),foot=node('div','xp-foot');
      left.append(stage,caption);right.append(modes,totals);layout.append(left,right);
      foot.append(note,syncLabel);c.append(layout,foot);
      const message=node('small','xp-message');message.setAttribute('role','status');c.append(message);
      const gallery=section('Decoration catalog'),filters=node('div','xp-filter'),results=node('div','xp-list');
      const catalog=node('details','xp-plan xp-catalog'),catalogHead=node('summary');
      catalogHead.append(gallery.querySelector('h2'));gallery.append(catalog);
      const catalogTabs=node('div','xp-tabs');
      catalog.append(catalogHead,filters,results);
      info(catalog,'Global · Both factions · '+panCatalog.flat().length+' entries. Your board offers Elyos and shared pieces. Use Custom for a missing drop.');
      catalog.ontoggle=()=>{if(catalog.open&&!results.childElementCount)filter()};
      function art(x,k){
        const el=node('span','xp-art');el.dataset.grade=x?.grade||0;
        el.append(node('span','',x?x.name.split(' ').map(a=>a[0]).join('').slice(0,2):['▧','♜','✦'][k]));
        if(x?.icon){const icon=img('https://assets.playnccdn.com/static-aion2-gamedata/resources/'+x.icon+'.png');icon.className='xp-icon';icon.onload=()=>el.classList.add('loaded');el.append(icon)}
        return el;
      }
      const effects=x=>x.unknown?'Unknown decoration · Stats pending':Object.entries(x.stats).map(([k,n])=>k+' +'+n).join(' · ');
      const describe=(x,label)=>{caption.replaceChildren(node('strong','',x?.name||label),node('span','',x?effects(x):'Select a slot to place a decoration.'))};
      const planner=section('Ranger upgrades'),panel=node('details','xp-plan xp-upgrades'),summary=node('summary');
      summary.append(planner.querySelector('h2'));
      gallery.before(planner);
      const controls=node('div','xp-filter'),picks=node('div','xp-picks'),offers=node('div','xp-offers'),status=node('small','xp-message');
      status.setAttribute('role','status');
      offers.setAttribute('aria-label','Suggested replacements');
      offers.setAttribute('role','list');
      const select=label=>{const el=node('select');el.setAttribute('aria-label',label);controls.append(el);return el};
      const focus=select('Ranger priority'),out=select('Replace slot'),order=select('Price filter');
      focus.append(new Option('Ranger · PvE','all'),new Option('Cooldown reduction','Illusion'),new Option('Double Chance','Wisdom'));
      order.append(new Option('Best gains','all'),new Option('Lowest price first','price'));
      const refresh=button('Refresh prices',()=>loadAsks(true));
      controls.append(refresh);panel.append(summary,controls,status,picks,offers);planner.append(panel);
      const priorities=node('small','xp-priorities');
      panel.append(priorities);
      function kinah(amount){
        const value=node('span','xp-kinah'),coin=node('img');
        coin.src='assets/checklist/kina.png';coin.alt='Unbound Kinah';coin.title=coin.alt;
        value.append(coin,fmt(amount));
        return value;
      }
      const price=x=>{const q=asks.get(x.itemId);return q&&q.at>=Date.now()-86400000?q:null};
      let showCost=null;
      let asks=new Map(),loading=false,loaded=false,failed=false,compare=()=>{},scope;
      async function loadAsks(force){
        if(loading||v!==version)return;
        loading=true;refresh.disabled=true;compare();showCost?.();
        try{
          const sheet=await window.XianBakarmaAsks(force);
          if(v!==version)return;
          asks=sheet.prices;failed=sheet.error;loaded=true;
          if(sheet.busy)setTimeout(()=>{if((panel.open||showCost)&&v===version)loadAsks(false)},900);
        }catch{failed=true}
        finally{loading=false;refresh.disabled=false;if(v===version){compare();showCost?.()}}
      }
      panel.ontoggle=()=>{if(panel.open)loadAsks(false)};
      controls.onchange=()=>compare();
      function upgrades(board,key,partial){
        const id='pantheon-targets-'+key,stored=read(id,owner);
        const label=i=>names[type(i)]+' '+(i<12?i+1:i<16?i-11:'');
        const prev=scope===key?out.value:'';scope=key;
        out.replaceChildren(new Option('Any slot',''),...board.map((x,i)=>new Option(label(i)+' · '+(x?.name||'Empty'),i)));
        out.value=prev;
        const chosen=new Map(),used=(k,x)=>board.some((y,i)=>type(i)===k&&x.name===y?.name)||[...chosen].some(([i,y])=>type(i)===k&&x.name===y.name);
        for(let i=0;i<17;i++){
          const rec=stored?.[i],x=catalogs[type(i)].find(t=>t.name===rec?.target);
          if(x&&rec.from===(board[i]?.name||'')&&!used(type(i),x))chosen.set(i,x);
        }
        const changes=(n,o)=>Object.fromEntries(Object.keys(pantheonStats).map(stat=>[stat,(n?.stats[stat]||0)-(o?.stats[stat]||0)]));
        // Tiers represent Ranger preferences, not damage estimates.
        function priority(k,x){
          const s=x?.stats||{};
          if(k===0){
            const pair=s.Illusion&&s.Wisdom;
            return {tier:pair?(s.Life?2:s.Destiny?1:0):0,points:(s.Illusion||0)+(s.Wisdom||0)};
          }
          if(k===1){
            const pair=s.Freedom&&s.Space;
            const tier=pair&&s.Death?3:pair?2:s.Death&&(s.Freedom||s.Space)?1:0;
            return {tier,points:(s.Freedom||0)+(s.Space||0)+(s.Death||0)};
          }
          return {tier:x?.displayId===5001?1:0,points:0}; // Season 2: Kaisinel only.
        }
        function recommendations(){
          const candidates=[],specific=focus.value!=='all',priced=order.value==='price';
          for(const [i,current] of board.entries()){
            if(chosen.has(i)||(out.value!==''&&i!==+out.value))continue;
            const k=type(i),before=priority(k,current);
            for(const x of catalogs[k]){
              if(used(k,x)||priced&&!price(x))continue;
              const after=priority(k,x);
              if(!after.tier||k===1&&x.grade<3)continue;
              const gain=after.points-before.points,tierGain=after.tier-before.tier;
              // Never sacrifice the main pair for a third line, or trade Life for filler.
              if(gain<0||tierGain<0||!gain&&!tierGain)continue;
              const focusGain=specific?changes(x,current)[focus.value]:0;
              if(specific&&focusGain<=0)continue;
              candidates.push({i,x,k,gain,tier:after.tier,tierGain,focusGain,cost:price(x)?.price??Infinity});
            }
          }
          candidates.sort((a,b)=>(priced?a.cost-b.cost:0)||b.focusGain-a.focusGain||
            b.tierGain-a.tierGain||b.tier-a.tier||b.gain-a.gain||a.cost-b.cost||a.i-b.i||a.x.name.localeCompare(b.x.name));
          // Allocate each replacement and each source once, including existing picks.
          const slots=new Set(),targets=new Set();
          return candidates.filter(({i,x,k})=>{
            const target=k+'|'+x.name;
            if(slots.has(i)||targets.has(target))return false;
            slots.add(i);targets.add(target);return true;
          });
        }
        const pack=x=>x?.custom?x:x?.name||null;
        function choose(i,x){
          if(x)chosen.set(i,x);else chosen.delete(i);
          store(id,Object.fromEntries([...chosen].map(([j,t])=>[j,{from:board[j]?.name||'',target:t.name}])),owner);
          out.value='';compare();
        }
        function deltaLine(d){
          const line=node('div','xp-changes'),points=node('div','xp-points'),bonuses=node('div','xp-bonuses');
          const changes=Object.entries(d).filter(([,n])=>n).sort((a,b)=>b[1]-a[1]);
          // Show the net change versus the item being replaced, before character caps.
          for(const [stat,n] of changes){
            const cls=n>0?'xp-gain':'xp-loss',sign=n>0?'+':'−';
            const effects=pantheonStats[stat].split(' · '),percentage=sign+pct(Math.abs(n));
            const chip=node('span',cls);
            chip.append(node('b','',sign+Math.abs(n)),stat);
            chip.title=effects.map(effect=>effect+' '+percentage).join(' · ');
            points.append(chip);
            // Give the Ranger's primary bonuses a permanent label, also on touch screens.
            const main=stat==='Wisdom'?effects[1]:effects[0];
            const effect=node('span','',main+' ');
            effect.append(node('b',cls,percentage));bonuses.append(effect);
          }
          if(!changes.length)line.append(node('small','','No stat change'));
          else line.append(points,bonuses);
          return line;
        }
        function swap(i,before,after){
          const pair=node('div','xp-swap');
          for(const [x,title] of [[before,'Current'],[after,'Upgrade']]){
            const piece=node('div'),copy=node('span');
            const heading=title==='Current'?label(i):'Upgrade';
            copy.append(node('small','',heading),node('strong','',x?.name||'Empty'));
            if(x)piece.title=effects(x);
            piece.append(art(x,type(i)),copy);
            if(title==='Upgrade'){
              const arrow=node('span','xp-arrow');
              arrow.setAttribute('aria-label','Replace with');
              arrow.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h18m-7-7 7 7-7 7"/></svg>';
              pair.append(arrow);
            }
            pair.append(piece);
          }
          return pair;
        }
        function row(i,x,added){
          const q=price(x),el=node('div','xp-trade'),cost=node('div','xp-cost');
          if(!added)el.setAttribute('role','listitem');
          if(q)cost.append(kinah(q.price),node('small','',date(q.at)));
          else cost.append(node('small','xp-no-price',loading?'Checking price…':'No verified price'));
          const action=button(added?'Remove':'Add',()=>choose(i,added?null:x));
          action.title=(added?'Remove ':'Select ')+x.name;
          el.append(swap(i,board[i],x),deltaLine(changes(x,board[i])),cost,action);
          return el;
        }
        function saveSelection(){
          if(v!==version||!chosen.size||partial)return;
          const values=board.map((x,i)=>pack(chosen.get(i)||x));
          const snapshot=()=>Array.from({length:17},(_,i)=>panSync.planned(owner,i)??null);
          const before=snapshot(),diff=values.map((x,i)=>i).filter(i=>JSON.stringify(before[i])!==JSON.stringify(values[i]));
          const dialog=node('dialog','xp-dialog xp-confirm'),title=node('strong','','Save to Planner 1'),actions=node('div','xp-actions');
          panPicker=dialog;dialog.setAttribute('aria-label',title.textContent);
          const close=()=>{dialog.close();dialog.remove();if(panPicker===dialog)panPicker=null};
          dialog.oncancel=close;
          const occupied=diff.some(i=>before[i]!=null);
          const desc=node('p','',diff.length?'Copy this board with '+chosen.size+' selected upgrade'+(chosen.size===1?'':'s')+' to the shared plan for '+owner+'? The game stays unchanged.':'Planner 1 already matches this selection.');
          dialog.append(title,desc);
          if(diff.length){
            const list=node('div','xp-review');
            for(const i of diff){
              const line=node('div'),from=before[i],to=values[i];
              line.append(node('small','',label(i)),node('span','',(from?.name||from||'Empty')+' → '+(to?.name||to||'Empty')));
              list.append(line);
            }
            dialog.append(list);
          }
          actions.append(button(diff.length?'Cancel':'Close',close));
          if(diff.length)actions.append(button(occupied?'Replace in Planner 1':'Save plan',()=>{
            if(v!==version)return close();
            if(JSON.stringify(snapshot())!==JSON.stringify(before)||compare!==source||scope!==key){
              desc.textContent='The board changed. Close this preview and review the updated selection.';
              actions.replaceChildren(button('Close',close));return;
            }
            if(!panSync.savePlan(owner,values)){desc.textContent='Could not save. Your previous plan is unchanged.';return}
            store('pantheon-v1',values);close();
            mine=planned();mode='plan';draw();
            message.textContent='Saved to Planner 1 · '+owner;
            modes.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
            c.scrollIntoView({block:'start'});
          }));
          const source=compare;
          dialog.append(actions);document.body.append(dialog);dialog.showModal();
        }

        compare=()=>{
          offers.replaceChildren();picks.replaceChildren();
          if(partial){status.textContent='Complete the board identification before comparing swaps.';return}
          status.textContent='Bakarma · Elyos · '+(loading?'Checking prices…':failed?'Market unavailable. Check saved timestamps.':'Asking prices up to 24h old');
          priorities.textContent=(focus.value==='all'?'Artworks favor Illusion and Wisdom with Life before Destiny. Statues favor Freedom, Space and Death. Colossus target is Kaisinel.':'Ranked by '+focus.value+' gain.')+' Changes are per swap, before caps. Selections stay on this device.';
          if(chosen.size){
            const actions=node('div','xp-actions');
            let cost=0,missing=0;
            const delta=changes(null,null);
            for(const [i,x] of chosen){
              const q=price(x);if(q)cost+=q.price;else missing++;
              for(const [k,n] of Object.entries(changes(x,board[i])))delta[k]+=n;
              picks.append(row(i,x,true));
            }
            const total=node('strong','xp-total',chosen.size+' selected · ');
            if(missing===chosen.size)total.append('Price unknown');
            else{
              total.append(kinah(cost));
              if(missing)total.append(' + '+missing+' unpriced');
            }
            actions.append(total,button('Save to Planner 1',saveSelection));
            const base=board.reduce((sum,x)=>sum+(x?.stats.Illusion||0),0);
            picks.prepend(actions,deltaLine(delta),node('small','xp-reduction','Cooldown reduction '+pct(base)+' → '+pct(base+delta.Illusion)));
          }
          const list=recommendations();
          offers.append(...list.map(({i,x})=>row(i,x,false)));
          offers.scrollTop=0;
          if(!list.length)offers.append(node('small','','No upgrades for these filters.'));
        };
        compare();
      }

      // Auto and Planner 1 use the same most recent reading for this character.
      function comparePlan(board,partial){
        showCost=null;
        if(currentPreset())return null;
        const presets=panSync.presets(owner),latest=presets[0];
        const unavailable=text=>{totals.append(node('small','xp-message',text));return null};
        if(!latest)return unavailable('Waiting for a game preset to compare with Planner 1.');
        const baseline=measured(latest);
        if(partial||baseline.some(x=>x?.unknown))return unavailable('Comparison pending · Unidentified decorations on the board.');
        const before={};
        for(const x of baseline)if(x)for(const [k,n] of Object.entries(x.stats))before[k]=(before[k]||0)+Number(n);
        totals.append(node('small','xp-message xp-baseline','Planner 1 vs Game · Preset '+latest.data.key.slice(1)+' · '+date(latest.updatedAt)));
        // A decoration can move or be shared across presets. Never charge for it twice.
        const owned=new Set(),key=(x,i)=>type(i)+'/'+x.name;
        for(const preset of presets)measured(preset).forEach((x,i)=>{if(x&&!x.unknown)owned.add(key(x,i))});
        const added=board.filter((x,i)=>x&&(x.custom||!owned.has(key(x,i))));
        if(!added.length){
          totals.append(node('strong','xp-no-cost','No new decorations · 0 Kinah'));
          return before;
        }
        const cost=node('div','xp-budget'),details=node('details','xp-plan xp-prices'),summary=node('summary');
        const refreshCost=button('Refresh prices',()=>loadAsks(true));
        const rows=node('div'),hint=node('small','xp-message');
        details.append(summary,rows);cost.append(details,refreshCost,hint);totals.append(cost);
        showCost=()=>{
          refreshCost.disabled=loading;
          let total=0,missing=0;
          rows.replaceChildren();
          for(const x of added){
            const q=x.custom?null:price(x),row=node('div');
            if(q)total+=q.price;else missing++;
            row.append(node('span','',x.name),q?kinah(q.price):node('b','','Unpriced'));
            if(q)row.title='Bakarma Elyos · '+date(q.at);
            rows.append(row);
          }
          if(loading||missing===added.length)summary.textContent=loading?'Checking Bakarma…':'Price unknown · '+missing+' unpriced';
          else{
            summary.replaceChildren(missing?'Subtotal':'Estimated cost',kinah(total));
            if(missing)summary.append('+ '+missing+' unpriced');
          }
          hint.textContent=(failed?'Market unavailable. ':'')+'Bakarma Elyos · Listings ≤ 24h · Excludes saved game pieces.';
        };
        showCost();
        return before;
      }

      function draw(){
        closeTip();
        const live=currentPreset();
        const board=live?measured(live):mine;
        count.textContent=board.filter(Boolean).length+' / 17';
        choicesForBoard();
        syncLabel.textContent=panSync.status();
        if(live)message.textContent='';
        const partial=board.some(x=>x?.unknown);
        let text=live?'Game · Preset '+live.data.key.slice(1)+' · '+date(live.updatedAt)+' · Read only. Use Planner 1 for changes.'+(partial?' Unknown decorations are excluded from totals.':''):
          (panSync.presets(owner).length?'':'Waiting for a PC reading. Log in or switch Pantheon presets in AION 2. ')+'Select a slot to edit. Changes stay outside the game.';
        note.replaceChildren(node('span','',text));

        stage.replaceChildren();totals.replaceChildren();
        stage.append(node('i','xp-orbit'));
        const sum={};
        board.forEach((x,i)=>{
          const k=type(i),label=names[k]+(i===16?'':' '+(i<12?i+1:i-11));
          const b=button('',()=>{if(live)showPiece(true);else{closeTip();pick(i,label)}});
          b.className='xp-slot xp-k'+k;b.style.left=coords[i][0]+'%';b.style.top=coords[i][1]+'%';
          b.dataset.grade=x?.grade||0;b.setAttribute('aria-label',label+' · '+(x?x.name+' · '+effects(x):'Empty'));
          function showPiece(pin=false){
            closeTip();describe(x,label);if(!x)return;
            anchor=b;pinned=pin;anchorSize.observe(b);b.setAttribute('aria-describedby',tip.id);
            tip.classList.remove('arm-skill-tip','arm-item-tip');tip.classList.add('xp-tip');tip.dataset.grade=x.grade||0;
            const head=node('header'),copy=node('div');
            copy.append(node('strong','',x.name),node('small','',[grades[x.grade],label].filter(Boolean).join(' · ')));
            head.append(art(x,k),copy);tip.replaceChildren(head);
            if(x.unknown)tip.append(node('small','',effects(x)));
            for(const [stat,n] of Object.entries(x.stats)){
              const line=node('div','arm-tip-line');
              line.append(node('span','',stat),node('b','','+'+n+' · '+pct(n)));tip.append(line);
            }
            tip.hidden=false;place();
          }
          b.onpointerenter=e=>{if(e.pointerType!=='touch')showPiece()};
          b.onpointerleave=leave;b.onfocus=()=>showPiece();b.onblur=closeTip;
          if(k===1){
            const hex=document.createElementNS('http://www.w3.org/2000/svg','svg');
            hex.setAttribute('viewBox','0 0 100 100');
            hex.setAttribute('aria-hidden','true');
            hex.innerHTML='<path vector-effect="non-scaling-stroke" stroke-linejoin="round" d="M50 1.5 92 25.75V74.25L50 98.5 8 74.25V25.75Z"/>';
            b.append(hex);
          }
          b.append(art(x,k));stage.append(b);
          if(x){b.dataset.level=x.unknown?'unknown':Math.max(...Object.values(x.stats));for(const [stat,n] of Object.entries(x.stats))sum[stat]=(sum[stat]||0)+Number(n)}
        });
        if(board.some(Boolean))describe(board[16]||board.find(Boolean));else caption.replaceChildren(node('strong','','12 Artworks · 4 Statues · 1 Colossus'),node('span','','Select the centre to start with a Colossus.'));
        const title=node('div','xp-stat-head');
        title.append(node('strong','',partial?'Known effects · partial':'Total effects'));
        totals.append(title);
        totals.classList.remove("xp-with-deltas");
        const before=comparePlan(board,partial);
        const slots=[...stage.querySelectorAll('.xp-slot')];
        let pinnedStat='';
        function light(stat){
          if(stat){
            const sources=board.filter(x=>x?.stats[stat]).length;
            caption.replaceChildren(node('strong','',stat+' +'+sum[stat]+' · '+sources+(sources===1?' source':' sources')),
              node('span','',pantheonStats[stat].split(' · ').map(t=>t+' '+pct(sum[stat])).join(' · ')));
          }else if(board.some(Boolean))describe(board[16]||board.find(Boolean));
          slots.forEach((b,i)=>{
            const match=!!board[i]?.stats[stat];
            b.classList.toggle('xp-lit',match);b.classList.toggle('xp-dim',!!stat&&!match);
          });
          for(const row of totals.querySelectorAll('.xp-stat'))row.setAttribute('aria-pressed',String(row.dataset.stat===pinnedStat));
        }
        for(const [stat,sub] of Object.entries(pantheonStats).sort(([a],[b])=>(sum[b]||0)-(sum[a]||0))){
          const n=sum[stat]||0,line=button('',()=>{pinnedStat=pinnedStat===stat?'':stat;light(pinnedStat)}),icon=node('img'),t=node('span');
          line.className='xp-stat';line.dataset.stat=stat;line.setAttribute('aria-pressed','false');
          icon.src=base+'stat-lords-'+stat.toLowerCase()+'.webp';icon.alt='';
          t.append(node('strong','',stat),node('b','','+'+n));
          const delta=before?n-(before[stat]||0):0;
          if(delta){
            totals.classList.add('xp-with-deltas');
            const sign=delta>0?'+':'−';
            const change=node('small',delta>0?'xp-gain':'xp-loss',sign+Math.abs(delta)+(Math.abs(delta)===1?' pt':' pts'));
            change.title='Game +'+(before[stat]||0)+' → Planner +'+n;
            t.append(change);
          }
          const pair=node('span','xp-pair');
          for(const effect of sub.split(' · ')){
            const effectRow=node('span');
            effectRow.append(node('span','',effect),node('b','',(n?'+':'')+pct(n)));
            if(delta){
              const value=effectRow.lastChild;
              value.append(node('span',delta>0?'xp-gain':'xp-loss',' '+(delta>0?'+':'−')+pct(Math.abs(delta))));
            }
            pair.append(effectRow);
          }
          line.append(icon,t,pair);
          if(n){
            line.classList.add('reached');
            line.onpointerenter=e=>{if(e.pointerType!=='touch')light(stat)};
            line.onfocus=()=>light(stat);line.onblur=line.onpointerleave=()=>light(pinnedStat);
            line.onkeydown=e=>{if(e.key==='Escape'){pinnedStat='';light('')}};
          }else{
            line.disabled=true;
            if(delta)line.classList.add('xp-removed');
          }
          totals.append(line);
        }
        totals.append(node('small','xp-message','Board bonuses before caps · Select a stat to highlight its sources.'));
        upgrades(board,live?.data.key||'plan',partial);
        if(showCost&&!loaded&&!loading)void loadAsks(false);
      }
      function entry(x,k,click){
        const row=click?button('',click):node('div');row.className='xp-piece';
        const copy=node('span');copy.append(node('strong','',x.name+(x.side==='both'||!x.side?'':' · '+x.side)),node('small','',effects(x)));row.append(art(x,k),copy);return row;
      }
      let selected=0;
      const find=node('input');find.type='search';find.placeholder='Search name or stat';find.setAttribute('aria-label',find.placeholder);
      const choices=names.map((label,k)=>button(label+' · '+panCatalog[k].length,()=>{const from=tabRect(catalogTabs);selected=k;find.value='';filter();slide(catalogTabs,from);results.scrollTop=0}));
      catalogTabs.append(...choices);filters.append(catalogTabs,find);find.oninput=filter;
      function match(x,q){return (x.name+' '+effects(x)).toLowerCase().includes(q.trim().toLowerCase())}
      function filter(){
        choices.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===selected)));
        results.replaceChildren(...panCatalog[selected].filter(x=>match(x,find.value)).map(x=>entry(x,selected)));
        if(!results.childElementCount)results.append(node('small','','No matches.'));
      }
      function pick(i,label){
        const k=type(i),dialog=node('dialog','xp-dialog'),bar=node('div','xa-heading'),tools=node('div','xp-filter'),body=node('div','xp-list');
        panPicker=dialog;dialog.setAttribute('aria-label',label);
        const close=()=>{dialog.close();dialog.remove();if(panPicker===dialog)panPicker=null};
        dialog.oncancel=close;
        bar.append(node('strong','',label+' · '+owner),button('Close',close));
        const search=find.cloneNode();search.value='';
        const taken=new Set(mine.filter((x,j)=>x&&type(j)===k&&j!==i).map(x=>x.name.trim().toLowerCase()));
        function save(x){
          if(v!==version)return close();
          mine=planned();mine[i]=x;mode='plan';
          const payload=mine.map(x=>x?.custom?x:x?.name||null);
          const ok=panSync.change(owner,i,payload[i]);
          if(ok)store('pantheon-v1',payload);
          message.textContent=ok?'Plan saved for '+owner+'.':'Storage unavailable. Changes are temporary.';
          close();draw();stage.querySelectorAll('button')[i].focus({preventScroll:true});
        }
        function populate(){
          body.replaceChildren();
          for(const x of catalogs[k].filter(x=>match(x,search.value))){
            const row=entry(x,k,()=>save(x));
            if(taken.has(x.name.toLowerCase())){row.disabled=true;row.append(node('small','','Placed'))}
            if(mine[i]?.name===x.name)row.setAttribute('aria-pressed','true');
            body.append(row);
          }
          if(!body.childElementCount)body.append(node('small','','No matches. Use Custom to enter the in-game values.'));
        }
        search.oninput=populate;
        function custom(){
          const form=node('form','xp-custom'),title=node('input'),fields=[];
          title.placeholder='Decoration name';title.required=true;title.maxLength=72;title.setAttribute('aria-label',title.placeholder);
          const old=mine[i]?.custom?mine[i]:null;title.value=old?.name||search.value;
          form.append(title);
          for(const s of Object.keys(pantheonStats)){
            const l=node('label','',s),n=node('input');n.type='number';n.min=0;n.max=999;n.placeholder='0';n.value=old?.stats[s]||'';l.append(n);fields.push([s,n]);form.append(l);
          }
          const error=node('small'),submit=node('button','btn','Place');submit.type='submit';form.append(error,submit);
          form.onsubmit=e=>{
            e.preventDefault();const name=title.value.trim(),stats=Object.fromEntries(fields.filter(([,n])=>+n.value>0).map(([s,n])=>[s,+n.value]));
            if(!name||taken.has(name.toLowerCase())||!Object.keys(stats).length){error.textContent='Use a unique name and at least one stat.';return}
            save({name,stats,custom:true});
          };
          body.replaceChildren(form);title.focus();
        }
        tools.append(search,button('Custom',custom));if(mine[i])tools.append(button('Remove',()=>save(null)));
        dialog.append(bar,tools,body);document.body.append(dialog);populate();dialog.showModal();
      }
      panSync.watch(name=>{
        if(v!==version)return;
        syncLabel.textContent=panSync.status();
        if(name!==owner)return;
        mine=planned();draw();
      });
      draw();
    }

    window.addEventListener('xian-appearance',()=>{
      if(active!=='Skills'||!current?.skills.length||!window.XianEclipseSkills)return;
      if(!!views.querySelector('.esk-layout')!==document.documentElement.hasAttribute('data-eclipse-nav'))show('Skills');
    });
    function show(name){
      stopInsight();stopInsight=()=>{};
      panSync.watch(()=>{});
      if(panPicker){panPicker.close();panPicker.remove();panPicker=null}
      if(name==='Alts'&&active===name&&views.querySelector('.rr-armory'))return;
      const drawn=views.querySelector('#arm-overview-skills>.dc-skills');if(drawn)skillSplit=drawn.classList.contains('skill-columns');
      active=name;root.classList.toggle('arm-show-alts',name==='Alts');version++;closeTip();views.replaceChildren();
      controls.forEach((b,i)=>b.setAttribute('aria-pressed',String(tabs[i]===name)));if(name==='Alts'){window.XianRoster.armory(views,img);return}
      if(name==='Arcana')return arcanaPage();
      if(name==='Dungeons'&&planner){
        stopInsight=planner.mount(views,who||'XIAN',current?.profile?.combatPower,current?.profile?.className);
        return;
      }
      if(name==='Inventory'&&inventoryPage){stopInsight=inventoryPage.mount(views,who||'XIAN');return}
      if(name==='Stones'&&stonesEnabled)return void stonesPage();
      if(name==='Genus Insight')return insightPage();
      if(name==='Stats')return statsPage();
      if(name==='Pantheon')return void pantheonPage();
      if(!current)return;
      if(name==='Overview')overview();
      else if(name==='Daevanion')boards();
      else if(name==='Upgrades')upgrades();
      else if(name==='Skills'){
        const compact=current.skills.length&&document.documentElement.hasAttribute('data-eclipse-nav')?
          window.XianEclipseSkills?.mount({views,profile:current.profile,mode:gearLabels[equipmentMode(current.gear)],notes:skillNotes,img}):undefined;
        for(const category of new Set(current.skills.map(x=>x.category))){
          const card=section(category==='Dp'?'Stigma skills':category+' skills',compact?.groups);
          skillRows(card,current.skills.filter(x=>x.category===category),true,compact);
        }
        compact?.ready();
        if(!current.skills.length)info(section('Skills'),'No public skills yet.');
      }
      else if(name==='Titles'){const card=section('Equipped titles');if(rich)card.querySelector('h2').dataset.glyph='titles';if(current.profile.titleName)info(card,current.profile.titleName+' · Displayed title');if(rich)titleTiles(card);else grid(card,titleRows());if(current.titles.ownedCount!=null&&current.titles.totalCount!=null)info(card,current.titles.ownedCount+' / '+current.titles.totalCount+' titles collected');else if(!current.titles.titleList.length)info(card,'No title data available yet.')}
      else{const card=section('Progress history');for(let i=history.length-1;i>=0;i--){const h=history[i],line=node('div','arm-history');line.append(node('strong','',date(h.at)),node('span','','Combat Power '+fmt(h.cp)+' · Item Level '+fmt(h.level)));if(i){const prev=new Map(history[i-1].gear.map(x=>[x[0],x]));for(const g of h.gear){const old=prev.get(g[0]);if(JSON.stringify(old)!==JSON.stringify(g))line.append(node('small','',[old,g].filter(Boolean).map(v=>v[1]+' +'+v[2]+' ✦'+v[3]).join(' → ')))}for(const old of prev.values())if(!h.gear.some(g=>g[0]===old[0]))line.append(node('small','',old[1]+' · Unequipped'))}card.append(line)}}
    }
    async function init(){
      [seed,images,benchmarks,skillNotes,reference,syncPools]=await Promise.all(['profile','images','ranger-benchmarks','skill-notes','reference','ranger-sync-pools'].map(k=>json(base+k+'.json')));
      if(!valid(seed))throw Error();const cached=read('profile');current=valid(cached)&&Date.parse(cached.at)>Date.parse(seed.at)?cached:seed;
      statusText=current===seed?'Bundled NCSOFT profile':'Saved NCSOFT profile';record(current);hero();show(active);
    }
    let request=null;
    function update(force){
      const selection=characterChange;
      if(request?.selection===selection&&(request.force||!force||busy))return request.result;
      const task={selection,force};
      task.result=fetchUpdate(force,selection).finally(()=>{if(request===task)request=null});
      request=task;return task.result;
    }
    async function fetchUpdate(force,selection){
      if(!ready)ready=init().catch(e=>{ready=null;head.textContent='Character profile could not be loaded.';throw e});
      try{await ready}catch{return}
      if(characterChange!==selection)return false;
      const needsDetails=()=>active==='Upgrades'||active==='Stones';
      if(busy || !force && current && (Date.now()-attempt<60000 || (!needsDetails()||liveAt===current.at)&&Date.now()-Date.parse(current.at)<900000))return;
      if(force && Date.now()-lastManual<5000){if(current)status.textContent='Last check · '+date(current.at);return;}
      busy=true;attempt=Date.now();if(force)lastManual=attempt;refresh.disabled=true;if(force)status.textContent='Refreshing profile…';
      try{const fresh=await json(live('profile',force?'refresh=1':''));if(selection!==characterChange)return;if(!valid(fresh))throw Error();
        const unchanged=!needsDetails()&&current!==seed&&same(fresh,current)&&!force;
        liveAt=fresh.at;rememberEquipment(fresh,who);store('profile',fresh);record(fresh);statusText='NCSOFT profile';
        if(unchanged){
          current.at=fresh.at;status.textContent=statusText+' · '+date(fresh.at);
          window.dispatchEvent(new Event('xian-armory-profile'));
          const source=views.querySelector('.arm-skin-source');if(source)source.textContent=skinSource();
        }
        else{current=fresh;detailCache.clear();inflight.clear();redraw()}
      }catch{if(selection!==characterChange)return;statusText=current===seed?'Offline · bundled profile':'Offline · saved profile';if(current)hero();else if(who)showLocalAlt(false)}
      finally{if(selection===characterChange){busy=false;refresh.disabled=false}}
    }
    // Redraw with the page keeping its height until the new pictures are in, so nothing jumps up and down.
    let releaseHeight=0;
    function redraw(){
      const h=root.offsetHeight;if(h)root.style.minHeight=h+'px';
      hero();show(active);
      clearTimeout(releaseHeight);releaseHeight=setTimeout(()=>{root.style.minHeight=''},1500);
    }
    // Background refresh of a character that is not on screen: stored, so switching to it shows it at once.
    const prefetching=new Map();
    async function prefetch(name){
      const n=name&&name!=='XIAN'?name:null;
      if(n===who)return update(false).then(()=>current);
      const cached=read('profile',n);
      if(valid(cached,n)&&Date.now()-Date.parse(cached.at)<900000)return cached;
      if(prefetching.has(n))return prefetching.get(n);
      const work=(async()=>{
        try{const fresh=await json(live('profile','',n));if(!valid(fresh,n))return valid(cached,n)?cached:null;
          rememberEquipment(fresh,n);store('profile',fresh,n);
          let list=read('history',n);list=Array.isArray(list)?list.filter(r=>r&&Array.isArray(r.gear)&&Number.isFinite(Date.parse(r.at))).slice(-100):[];
          const next=withRow(list,fresh);if(next)store('history',next,n);
          return fresh}
        catch{return valid(cached,n)?cached:null}
      })().finally(()=>prefetching.delete(n));
      prefetching.set(n,work);return work;
    }
    let refreshTimer,nextAutomatic=0;
    function onVisible(){
      if(document.hidden)return;
      if(Date.now()<nextAutomatic)return;
      if(current && Date.now()-Date.parse(current.at)>=900000)nextAutomatic=Date.now()+900000;
      update(false);
    }
    root.addEventListener('xian-prepare-home-pins',()=>update(false));
    async function askProfile(){
      await update(false);
      if(!current||current===seed||who)return null;
      const observed=current, gear=[],priorities={pve:[],pvp:[]};
      const observedDetails=new Map(),pending=observed.gear.filter(x=>benchmarks.pve.pieces[x.slotPosName]);
      async function loadRolls(){
        while(pending.length&&current===observed){
          const x=pending.shift();
          observedDetails.set(x,await details('item',x));
        }
      }
      await Promise.all([loadRolls(),loadRolls()]);
      for(const x of observed.gear){
        const row={slot:slot(x),item:x.name,enhancement:x.enchantLevel,breakthrough:x.exceedLevel};
        const detail=observedDetails.get(x);
        if(detail?.at===observed.at){
          row.rolls=[...(detail.data.subStats||[]).map(r=>[r.name,r.value]),...(detail.data.subSkills||[]).map(r=>[r.name,r.level])];
          for(const mode of ['pve','pvp']){
            const rule=benchmarks[mode].pieces[x.slotPosName];
            if(!rule)continue;
            const assessment=dailyAdvice(x,detail.data,rule,mode);
            if(assessment.plans.length)priorities[mode].push({item:x.name,assessment});
          }
        }
        gear.push(row);
      }
      for(const mode of ['pve','pvp'])priorities[mode]=priorities[mode]
        .sort((a,b)=>window.XianRangerRankings.priorityOrder(a.assessment,b.assessment)).slice(0,3)
        .map(({item,assessment})=>({item,line:assessment.plans[0].line,chancePerSync:pct(100*assessment.plans[0].chance),targets:assessment.plans[0].targets.map(t=>t.name)}));
      return {at:observed.at,job:observed.profile.className,level:observed.profile.characterLevel,combatPower:observed.profile.combatPower,gear,priorities,rankingSource:rankingNote()};
    }
    // Home reads the same verified profile, stat formulas, images and item tooltips
    // as Character. Only current equipment may request live details on hover.
    function homeData(){
      const name=who||'XIAN',game=window.XianContent?.gameReadings?.()?.sheets?.[name];
      const data={name,values:game?.values?sheetValues(game):{},readAt:game?.at};
      if(!current)return data;
      const s=current,gear=equipmentCopy(s).gear.filter(x=>+x.slotPos<41);
      return {...data,profile:s.profile,at:s.at,source:status.textContent,mode:gearLabels[equipmentMode(gear)],
        itemLevel:s.stats.find(x=>x.type==='ItemLevel')?.value,stats:s.stats,
        portrait:()=>head.querySelector('.arm-portrait')?.cloneNode(),
        classIcon:()=>head.querySelector('.arm-meta img')?.cloneNode(),
        gear:()=>gear.map(x=>{
          const b=tile(x,'item');
          if(x.exceedLevel>0&&x.enchantLevel>0){
            const art=b.querySelector('.arm-tile-art');
            art?.append(node('b','arm-enh','+'+x.enchantLevel));
            b.setAttribute('aria-label',x.name+' · Enhancement +'+x.enchantLevel+' · Amplification +'+x.exceedLevel);
          }
          return b;
        })};
    }
    // Switch the whole page (every tab) to another character; the main is XIAN.
    async function setCharacter(name){
      name=name&&name!=='XIAN'?name:null;
      if(!ready)ready=init().catch(e=>{ready=null;throw e});
      try{await ready}catch{return}
      if(name===who&&current)return;
      who=name;characterChange++;version++;closeTip();detailCache.clear();inflight.clear();liveAt='';attempt=0;lastManual=0;boardId=undefined;
      history=read('history');history=Array.isArray(history)?history.filter(r=>r&&Array.isArray(r.gear)&&Number.isFinite(Date.parse(r.at))).slice(-100):[];
      const cached=read('profile');
      if(!who){current=valid(cached)&&Date.parse(cached.at)>Date.parse(seed.at)?cached:seed;statusText=current===seed?'Bundled NCSOFT profile':'Saved NCSOFT profile'}
      else{current=valid(cached)?cached:null;statusText='Saved NCSOFT profile'}
      root.dataset.armoryCharacter=who||'';
      if(current){hero();show(active)}else{showLocalAlt(true);if(['Pantheon','Arcana','Genus Insight','Stats','Stones','Dungeons','Inventory'].includes(active))show(active);else views.replaceChildren()}
      // Switching shows the stored copy at once. It is fetched again only when older than 15 minutes
      // (the background refresh usually keeps it newer), and then redrawn only if something changed.
      busy=false;refresh.disabled=false;await update(false);
    }
    return {loadout,askProfile,homeData,advisorData,editBanner,prepareHome:()=>update(false),setCharacter,prefetch,currentProfile:()=>current?.profile,snapshot:()=>current,main:()=>{const c=read('profile',null);return valid(c,null)?c.profile:null},character:()=>who,refresh:()=>update(true),open:()=>{onVisible();refreshTimer??=setInterval(onVisible,60000)},close:()=>{clearInterval(refreshTimer);refreshTimer=null;closeTip()}};

  }
  return {mount,bindPinnedControl,itemTip};
})();

// Both panels control the same native PresentMon sampler.
window.XianDisplayPanel = function(parent, bridge) {
  const panel = document.createElement('section');
  panel.className = 'at-display-options';
  panel.innerHTML = '<label class="at-trackall"><span>Monitor display mode</span><input type="checkbox" role="switch"></label><dl></dl><button type="button" class="btn">Check now</button><small role="status"></small><small class="flip-recovery"></small>';
  parent?.append(panel);
  const toggle=panel.querySelector('input'), check=panel.querySelector('button'), list=panel.querySelector('dl');
  const status=panel.querySelector('[role=status]'), recovery=panel.querySelector('.flip-recovery');
  const rows=Object.entries({withoutMap:'Map & merchant hidden',withMap:'Map open',withMerchant:'Black Market open',withBoth:'Map & Black Market open'}).map(([key,label])=>{
    const row=document.createElement('div'),name=document.createElement('dt'),value=document.createElement('dd');
    name.textContent=label; row.append(name,value); list.append(row);
    return {key,row,value};
  });
  const send=(command,extra={})=>bridge?.postMessage({action:'atlas-display-mode',command,...extra});
  toggle.onchange=()=>send('set',{enabled:toggle.checked});
  check.onclick=()=>send('check');
  return state=>{
    toggle.checked=state.enabled;
    check.disabled=!state.enabled;
    list.hidden=!state.enabled;
    for(const {key,row,value} of rows){
      const sample=state[key],mode=sample?.Mode;
      row.hidden=!sample&&(key==='withBoth'||key==='withMerchant');
      value.dataset.tone=mode?.Tone||'neutral';
      value.textContent=mode?[mode.Label,Number.isFinite(mode.P95Ms)?'P95 '+mode.P95Ms+' ms':null,new Date(sample.At).toLocaleTimeString()].filter(Boolean).join(' · '):'—';
      value.title=mode?.Detail||'No measurement yet';
    }
    status.textContent=state.enabled?(state.current?.Mode.Detail||(state.status==='Focus AION 2'?'Return to AION 2 to measure.':state.status)):'';
    recovery.textContent=state.enabled&&Number.isFinite(state.confirmedAfterHide)?'Direct presentation confirmed '+state.confirmedAfterHide+' s after hiding the last popup.':'';
  };
};
/* World coordinates in the catalogue are normalized to the original map artwork. */
window.XianAtlasMap = function(page, api) {
  'use strict';
  const {data,cfg,get,genus,state,pic,opt,svg,escape,selectPhase,save,hasReading}=api;
  const tabs=['Pets','Traces','Gathering','Monsters','Items','Routes'];
  let pref={pointer:true,predict:true,follow:false,liveGathering:false,world:1010,tracked:[],layers:['Borders','Places'],routes:{},allPets:false,done:false,sort:'Nearest'};
  try{Object.assign(pref,JSON.parse(localStorage.getItem('xian-atlas-map-v1')||'{}'))}catch{}
  const mapKey='xian-atlas-map-v1';
  const pointerKey='xian-atlas-pointer-v1';
  const arrowShapes={
    Arrow:[[14,2],[26,24],[17,19],[14,23],[11,19],[2,24]],
    Triangle:[[14,2],[26,24],[2,24]],
    Chevron:[[14,3],[26,23],[14,17],[2,23]],
    Dot:null
  };
  const defaultArrow={shape:'Arrow',size:26,fill:'#4299e1',outline:'#26394a',stale:'#607a8c',stroke:1.35,round:0.6,shadow:0};
  function arrowStyle(value){
    const style={...defaultArrow};
    if(!value||typeof value!=='object')return style;
    if(Object.hasOwn(arrowShapes,value.shape))style.shape=value.shape;
    for(const key of ['fill','outline','stale'])if(/^#[0-9a-f]{6}$/i.test(value[key]))style[key]=value[key];
    for(const [key,min,max] of [['size',14,54],['stroke',0,4],['round',0,4],['shadow',0,8]]){
      if(Number.isFinite(value[key]))style[key]=Math.max(min,Math.min(max,value[key]));
    }
    return style;
  }
  let arrow=arrowStyle();
  try{arrow=arrowStyle(JSON.parse(localStorage.getItem(pointerKey)))}catch{}
  // Older installations displayed Kisk markers as part of Locations.
  if(!pref.kiskLayerSplit){
    if(pref.layers.includes('Locations')&&!pref.layers.includes('Kisks'))pref.layers=[...pref.layers,'Kisks'];
    pref.kiskLayerSplit=true;
  }
  // Eligible cubes were always visible before they had their own layer.
  if(!pref.cubeLayerAdded){
    if(!pref.layers.includes('Cubes'))pref.layers.push('Cubes');
    pref.cubeLayerAdded=true;
  }
  const sizes = {travelSize:'Kisk / teleport points', markerSize:'Other map icons'};
  for(const key of Object.keys(sizes)){
    const value=pref[key];
    pref[key]=Number.isFinite(value)?Math.max(50,Math.min(300,value)):100;
  }
  // Merge only changed keys so panning or opening a menu cannot overwrite
  // a tracker or layer that was just changed in the other window.
  let previousPrefs={};
  try{previousPrefs=JSON.parse(localStorage.getItem(mapKey)||'{}')}catch{}
  function persist(){
    try{
      const latest=JSON.parse(localStorage.getItem(mapKey)||'{}');
      for(const [key,value] of Object.entries(pref)){
        if(JSON.stringify(previousPrefs[key])!==JSON.stringify(value))latest[key]=value;
      }
      previousPrefs=structuredClone(pref);
      localStorage.setItem(mapKey,JSON.stringify(latest));
    }catch{}
  }
  if(!pref.characterDistanceAvailable){if(pref.sort==='Nearest to map center')pref.sort='Nearest';pref.characterDistanceAvailable=true;persist()}
  let world,groups=[],available=false,images=[],items=null,tab='Pets',query='',region='',focused=null;
  let center=[50,50],zoom=1,visible=false,frame=0,token=0,drag=null,routeDraft=null,selected=[],hit=[],cards=[],limit=60;
  let previewPet=null;
  let groupIndex=new Map(),rowCache=new Map(),regionCache=new Map(),bossTimer=0;
page.innerHTML='<div class="at-map-layout"><div class="at-map-stage"><canvas tabindex="0" aria-label="World map. Arrow keys pan, plus and minus zoom."></canvas><span class="at-player-dot" aria-label="Your character" hidden><i class="at-uncertainty"></i><svg viewBox="0 0 28 28" aria-hidden="true"><g transform="rotate(90 14 14)"><path class="at-arrow-body"/></g></svg></span><div class="at-map-tools"><div class="at-worlds"><select aria-label="Map world"></select><select aria-label="Map region"></select></div><div class="at-layer-tools"><button class="btn" data-mode="pointer">'+svg('pointer')+' Pointer</button><button class="btn" data-mode="predict">'+svg('routes')+' Position prediction</button><button class="btn" data-mode="follow">'+svg('follow')+' Follow</button><button class="btn" data-layers aria-expanded="false" aria-controls="at-layers">'+svg('layers')+' Layers</button><button type="button" class="btn at-map-settings" aria-label="Map settings" title="Map settings" aria-expanded="false" aria-controls="at-marker-settings"><i aria-hidden="true"></i></button><div id="at-layers" class="at-layer-list" hidden></div><div id="at-marker-settings" class="at-layer-list at-marker-settings" hidden></div></div></div><div class="at-zoom"><button aria-label="Zoom in">+</button><button aria-label="Zoom out">−</button><button aria-label="Fit map">⌖</button></div><output class="at-hit" hidden></output><details class="at-boss" hidden><summary>Next field bosses</summary><div></div></details><button type="button" class="btn at-reopen" aria-label="Expand tracker" aria-controls="at-map-tracker" aria-expanded="false" hidden>'+svg('arrow')+'<span>Tracker</span></button></div><aside class="at-tracker" id="at-map-tracker"><header><div><h2>Tracker</h2><small></small></div><button class="at-icon" aria-label="Collapse tracker" aria-controls="at-map-tracker" aria-expanded="true">'+svg('arrow')+'</button></header><nav></nav><div class="at-track-tools"><input type="search" aria-label="Search tracker"><select aria-label="Tracker order">'+['Nearest','Closest to done','Nearest to map center','Name','Most spawns'].map(v=>opt(v,v)).join('')+'</select></div><div class="at-live-status" hidden><span></span><button class="at-track" data-find-player hidden>Show character</button></div><div class="at-track-options"></div><div class="at-results"></div></aside></div>';
  const $=s=>page.querySelector(s),canvas=$('canvas'),ctx=canvas.getContext('2d'),stage=$('.at-map-stage');
  const ws=$('[aria-label="Map world"]'),rs=$('[aria-label="Map region"]'),list=$('.at-results'),options=$('.at-track-options'),layers=$('.at-layer-list'),tip=$('.at-hit');
  const settings=$('#at-marker-settings');
  const bridge=window.chrome?.webview;
  function settingsGroup(title,open=false){
    const section=document.createElement('details'),summary=document.createElement('summary');
    section.className='at-settings-group';section.name='at-map-settings-group';section.open=open;
    summary.textContent=title;section.append(summary);settings.append(section);
    return section;
  }
  const popupGroup=bridge?settingsGroup('Detached map',true):null;
  const pointerGroup=settingsGroup('Character pointer',!bridge);
  const markerGroup=settingsGroup('Map icons');
  const cameraGroup=bridge?settingsGroup('Minimap camera'):null;
  for(const [key,label] of Object.entries(sizes)){
    markerGroup.insertAdjacentHTML('beforeend','<label><span>'+label+'</span><output for="at-'+key+'">'+pref[key]+'%</output><input id="at-'+key+'" type="range" aria-label="'+label+'" min="50" max="300" step="10" value="'+pref[key]+'"></label>');
    const slider=settings.querySelector('#at-'+key);
    slider.oninput=()=>{
      pref[key]=slider.valueAsNumber;
      slider.previousElementSibling.value=pref[key]+'%';
      redraw();
    };
    slider.onchange=persist;
  }
  const panels=[[layers,$('[data-layers]')],[settings,$('.at-map-settings')]];
  function showPanel(open){
    if(open===settings){
      bridge?.postMessage({action:'atlas-shortcut',command:'read'});
      bridge?.postMessage({action:'atlas-corners'});
      bridge?.postMessage({action:'atlas-display-mode',command:'read'});
    }
    for(const [panel,button] of panels){
      panel.hidden=panel!==open;
      button.setAttribute('aria-expanded',String(!panel.hidden));
    }
  }
  document.addEventListener('pointerdown',e=>{
    if(e.target.closest('.ecn-settings[aria-controls="at-marker-settings"]'))return;
    if(panels.some(([panel])=>!panel.hidden)&&!e.target.closest('.at-layer-tools'))showPanel(null);
  });
  $('.at-layer-tools').onkeydown=e=>{
    if(e.key!=='Escape')return;
    const open=panels.find(([panel])=>!panel.hidden);
    if(open){
      showPanel(null);
      const proxy=open[1].hasAttribute('data-eca-proxy')&&document.querySelector('.ecn-settings[aria-controls="at-marker-settings"]');
      (proxy||open[1]).focus({preventScroll:true});
    }
  };
  const worlds=new Map(data.worlds.map(w=>[w.id,w]));
  const worldIds=new Map(data.worlds.flatMap(w=>[w.id,...w.aliases].map(id=>[id,w])));
  const playerDot=$('.at-player-dot'),status=$('.at-live-status');
  const popup=location.pathname==='/atlas-window';
  const locate=popup?document.querySelector('#map-locate'):null;
  const note=locate?document.createElement('span'):null;
  if(note){
    note.className='map-location-note';note.hidden=true;note.setAttribute('role','status');
    stage.append(note);
    locate.onclick=()=>showCharacter(true);
  }
  const placeTitle=popup?document.querySelector('#map-place'):null;
  const editor=document.createElement('section');
  editor.className='at-arrow-editor';
  const sampleGlyph=playerDot.querySelector('svg').outerHTML;
  editor.innerHTML='<header><button type="button" class="btn" data-reset-arrow>Reset pointer</button></header>'+
    '<div class="at-arrow-preview">'+[['confirmed','Current'],['last-known','Last known']].map(([quality,label])=>
      '<div><span class="at-player-dot" data-quality="'+quality+'">'+sampleGlyph+'</span><small>'+label+'</small></div>').join('')+'</div>'+
    '<label>Shape <select data-arrow="shape">'+Object.keys(arrowShapes).map(shape=>opt(shape,shape)).join('')+'</select></label>'+
    '<div class="at-arrow-colors">'+[['fill','Pointer'],['outline','Border'],['stale','Last known']].map(([key,title])=>
      '<label>'+title+'<input type="color" data-arrow="'+key+'"></label>').join('')+'</div>'+
    [['size','Size',14,54,1],['stroke','Border width',0,4,.05],['round','Corner radius',0,4,.2],['shadow','Shadow',0,8,.5]].map(([key,title,min,max,step])=>
      '<label><span>'+title+'</span><output for="at-arrow-'+key+'"></output><input type="range" id="at-arrow-'+key+'" data-arrow="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>').join('');
  pointerGroup.append(editor);
  const glyphs=[playerDot,...editor.querySelectorAll('.at-player-dot')];
  function arrowPath(){
    const points=arrowShapes[arrow.shape];
    if(!points)return 'M14 4a10 10 0 1 1 0 20a10 10 0 1 1 0-20Z';
    return points.map(([x,y],i)=>{
      const towards=([a,b])=>{
        const length=Math.hypot(a-x,b-y),fraction=Math.min(.45,arrow.round/length);
        return (x+(a-x)*fraction)+' '+(y+(b-y)*fraction);
      };
      return (i?'L':'M')+towards(points[(i+points.length-1)%points.length])+'Q'+x+' '+y+' '+towards(points[(i+1)%points.length]);
    }).join('')+'Z';
  }
  function applyArrow(){
    const path=arrowPath();
    for(const glyph of glyphs){
      glyph.querySelector('path').setAttribute('d',path);
      for(const [key,css] of Object.entries({size:arrow.size+'px',fill:arrow.fill,outline:arrow.outline,stale:arrow.stale,stroke:arrow.stroke+'px',shadow:arrow.shadow?'drop-shadow(0 1px '+arrow.shadow+'px #000b)':'none'}))
        glyph.style.setProperty('--arrow-'+key,css);
    }
    for(const input of editor.querySelectorAll('[data-arrow]')){
      const key=input.dataset.arrow;
      input.value=arrow[key];
      if(input.type==='range')input.previousElementSibling.value=arrow[key]+' px';
      if(key==='round')input.disabled=arrow.shape==='Dot';
    }
  }
  function saveArrow(){try{localStorage.setItem(pointerKey,JSON.stringify(arrow))}catch{}}
  editor.oninput=e=>{
    const input=e.target,key=input.dataset.arrow;
    if(!key)return;
    arrow=arrowStyle({...arrow,[key]:input.type==='range'?input.valueAsNumber:input.value});applyArrow();
  };
  editor.onchange=saveArrow;
  editor.querySelector('[data-reset-arrow]').onclick=()=>{arrow=arrowStyle();applyArrow();saveArrow()};
  editor.onclick=e=>e.stopPropagation();
  applyArrow();
  const cameraUI=document.createElement('div');
  cameraUI.className='at-camera-settings';
  cameraUI.innerHTML='<small>Keep north up and select the small white circle around your arrow. The map uses the camera direction and checks whether the terrain moves. Select the circle again if you move the minimap or change resolution.</small><div><button type="button" class="btn" data-camera-select>Select circle</button><button type="button" class="btn" data-camera-clear hidden>Clear</button></div><label hidden><input type="checkbox">Point arrow with camera</label><small role="status"></small>';
  cameraGroup?.append(cameraUI);
  const cameraArrow=cameraUI.querySelector('input'),cameraClear=cameraUI.querySelector('[data-camera-clear]');
  const popupOptions=document.createElement('section');
  popupOptions.className='at-popup-options';
  popupOptions.innerHTML='<div class="at-shortcut"><span>Open / close shortcut</span><button type="button" class="btn" data-shortcut="set" aria-label="Set map popup shortcut">Set key</button><button type="button" class="btn" data-shortcut="clear" hidden>Clear</button></div><small data-shortcut-hint role="status">Opens or closes the map popup from any tab.</small><label class="at-trackall"><span>Hide in fullscreen game menus</span><input type="checkbox" role="switch" aria-describedby="at-menu-hint"></label><small id="at-menu-hint"></small>';
  popupGroup?.append(popupOptions);
  const gameShortcut=document.createElement('button');
  gameShortcut.type='button';
  gameShortcut.className='btn';
  gameShortcut.hidden=true;
  gameShortcut.dataset.shortcut='game-enable';
  const retryGameShortcut=document.createElement('button');
  retryGameShortcut.type='button';
  retryGameShortcut.className='btn';
  retryGameShortcut.dataset.shortcut='game-retry';
  retryGameShortcut.textContent='Retry now';
  retryGameShortcut.hidden=true;
  popupOptions.querySelector('[data-shortcut-hint]').after(gameShortcut,retryGameShortcut);
  popupOptions.onclick=e=>{
    const button=e.target.closest('[data-shortcut]');
    if(button){e.stopPropagation();bridge?.postMessage({action:'atlas-shortcut',command:button.dataset.shortcut})}
  };
  const hideInMenus=popupOptions.querySelector('input'),menuHint=popupOptions.querySelector('#at-menu-hint');
  const cornerControls=new Map();
  if(popupGroup){
    const group=document.createElement('fieldset');
    group.className='at-corners';
    const legend=document.createElement('legend');legend.textContent='Popup corner radius';group.append(legend);
    for(const [key,name] of Object.entries({TopLeft:'Top left',TopRight:'Top right',BottomLeft:'Bottom left',BottomRight:'Bottom right'})){
      const label=document.createElement('label'),slider=document.createElement('input'),value=document.createElement('output');
      slider.type='range';slider.min=0;slider.max=24;slider.value=8;slider.id='at-corner-'+key;
      slider.setAttribute('aria-label',name+' corner radius');value.htmlFor=slider.id;
      const show=px=>{slider.value=px;value.value=px+' px';slider.setAttribute('aria-valuetext',value.value)};
      show(8);cornerControls.set(key,show);
      slider.oninput=()=>show(slider.valueAsNumber);
      slider.onchange=()=>bridge.postMessage({action:'atlas-corners',corner:key,radius:slider.valueAsNumber});
      label.append(name,value,slider);group.append(label);
    }
    popupGroup.append(group);
  }
  const showDisplayMode=window.XianDisplayPanel(popupGroup,bridge);
  let circleConfigured=null;
  function showMenuOption(){
    hideInMenus.checked=pref.hidePopupInMenus===true;
    const hint=hideInMenus.checked && circleConfigured===false?'Use Select circle under Minimap camera to set this up.':
      hideInMenus.checked && pref.readMinimap===false?'Turn on Read minimap to use this option.':
      'The popup returns when the in-game minimap is visible again.';
    if(menuHint.textContent!==hint)menuHint.textContent=hint;
  }
  function syncMenuOption(){
    showMenuOption();
    bridge?.postMessage({action:'atlas-menu-visibility',enabled:hideInMenus.checked && pref.readMinimap!==false});
  }
  hideInMenus.onchange=()=>{pref.hidePopupInMenus=hideInMenus.checked;persist();syncMenuOption()};
  showMenuOption();
  const sampleLabel=document.createElement('label'),sampleMinimap=document.createElement('input');
  sampleMinimap.type='checkbox';
  sampleLabel.append(sampleMinimap,'Read minimap');
  cameraArrow.parentElement.before(sampleLabel);
  sampleLabel.hidden=true;
  sampleMinimap.checked=pref.readMinimap!==false;
  sampleMinimap.onchange=()=>{
    pref.readMinimap=sampleMinimap.checked;persist();
    syncMenuOption();
    if(player)player.camera=null;
    cameraArrow.disabled=!sampleMinimap.checked;
    placePlayer();
  };
  cameraArrow.checked=pref.cameraArrow!==false;
  cameraUI.onclick=e=>{
    e.stopPropagation();
    const b=e.target.closest('button');
    if(b)bridge?.postMessage({action:b===cameraClear?'atlas-camera-clear':'atlas-camera-select'});
  };
  cameraArrow.onchange=()=>{pref.cameraArrow=cameraArrow.checked;persist();placePlayer()};
  function updatePlaceTitle(){
    if(!placeTitle||!world)return;
    const p=here(),local=p&&world.regions.find(r=>r.rank===1&&r.polygons.some(poly=>inside(p,poly)));
    placeTitle.textContent=local?.name||region||world.name;
  }
  const reopen=$('.at-reopen');
  if(popup){
    const toolsToggle=document.querySelector('#map-tools-toggle');
    toolsToggle.before(reopen);
    toolsToggle.onclick=()=>{
      const hide=document.body.classList.toggle('map-tools-hidden');
      toolsToggle.setAttribute('aria-pressed',String(!hide));
      if(hide){showPanel(null);closePicker()}
      else if(innerWidth<=700)trackerCollapsed(true);
    };
    reopen.onclick=()=>{trackerCollapsed(false).focus({preventScroll:true});redraw()};
  }
  let windowReady=false,popupOpened=false;
  let detached=false,restore=popup?window.XianInitialMap:null;
  const popupViewKey='xian-atlas-popup-view-v1';
  let savedPopupView='';
  if(popup&&!restore){
    try{
      savedPopupView=localStorage.getItem(popupViewKey)||'';
      const saved=savedPopupView&&JSON.parse(savedPopupView);
      if(worlds.has(saved?.world))restore=saved;
    }catch{}
  }
  let detachButton=null;
  let cubeMap=window.XianMapCubes?.()||{canOpen:false,markers:[]};
  function updateCubes(value){
    if(!value||!Array.isArray(value.markers))return;
    cubeMap=value;redraw();
  }
  if(popup){
    const channel=new BroadcastChannel('xian-map-cubes');
    channel.onmessage=e=>updateCubes(e.data);
    channel.postMessage('request');
  }else window.addEventListener('xian-map-cubes',e=>updateCubes(e.detail));
  if(bridge&&!popup){
    const detach=detachButton=document.createElement('button');
    detach.setAttribute('aria-pressed','false');
    detach.type='button';detach.className='btn at-detach';detach.title='Detach map';detach.setAttribute('aria-label','Detach map');
    detach.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6m0-6-9 9M9 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>';
    $('.at-zoom').after(detach);
    detach.onclick=()=>bridge.postMessage(detached?{action:'atlas-window-dock'}:{action:'atlas-window-open',view:window.XianMapSnapshot()});
    const channel=new BroadcastChannel('xian-map-bosses');
    channel.onmessage=e=>{
      if(Number.isInteger(e.data?.world))channel.postMessage({map:e.data.world,rows:window.XianAtlasBosses?.(e.data.world)||[]});
    };
  }
  window.XianMapSnapshot=()=>world&&({world:world.id,region,tab,query,center:[...center],zoom,followWorld,
    collapsed:page.classList.contains('at-hide-tracker'),draft:routeDraft,bossOpen:$('.at-boss').open});
  function rememberPopupView(){
    if(!popup||!available)return;
    const snapshot=JSON.stringify(window.XianMapSnapshot());
    if(snapshot===savedPopupView)return;
    try{localStorage.setItem(popupViewKey,snapshot);savedPopupView=snapshot}catch{}
  }
  if(popup){
    for(const event of ['pointerup','keyup','click','change','pagehide'])window.addEventListener(event,rememberPopupView);
  }
  function trackerCollapsed(hide){
    page.classList.toggle('at-hide-tracker',hide);
    const collapse=$('[aria-label="Collapse tracker"]');
    if(hide){showPanel(null);closePicker();notify('')}
    else{
      if(popup&&innerWidth<=700){
        document.body.classList.add('map-tools-hidden');
        document.querySelector('#map-tools-toggle').setAttribute('aria-pressed','false');
        showPanel(null);closePicker();
      }
      if(available)rankAndRender(true);
    }
    reopen.hidden=!hide;collapse.setAttribute('aria-expanded',String(!hide));
    return hide?reopen:collapse;
  }
  const liveSwitch=document.createElement('label');
  liveSwitch.className='at-trackall at-gather-filter';
  liveSwitch.hidden=true;
  liveSwitch.innerHTML=svg('gathering')+'<span><strong>Live gathering</strong><small></small></span><input type="checkbox" aria-label="Live gathering">';
  options.after(liveSwitch);
  const liveCheck=liveSwitch.querySelector('input'),liveHint=liveSwitch.querySelector('small');
  const possible=document.createElement('fieldset');
  possible.className='at-spot-modes';possible.hidden=true;
  possible.innerHTML='<legend>Possible spots for tracked materials</legend>';
  liveSwitch.after(possible);
  const currentView=popup?'popup':'app';
  const spotModes={app:'icons',popup:'hidden'};
  const spotLabels={icons:'Material icons',circles:'Circles',hidden:'Hidden'};
  const spotControls=new Map();
  for(const [view,labelText] of [['app','App map'],['popup','Map popup']]){
    if(view==='popup'&&!bridge)continue;
    const storageKey='xian-atlas-gather-spots-'+view+'-v1';
    const label=document.createElement('label');
    label.textContent=labelText;
    const select=document.createElement('select');
    for(const [value,title] of Object.entries(spotLabels))select.add(new Option(title,value));
    label.append(select);possible.append(label);
    const defaultMode=spotModes[view];
    function readMode(){
      let value;
      try{value=localStorage.getItem(storageKey)}catch{}
      spotModes[view]=Object.hasOwn(spotLabels,value)?value:defaultMode;
      select.value=spotModes[view];
    }
    readMode();
    spotControls.set(storageKey,{view,readMode});
    select.onchange=()=>{
      spotModes[view]=select.value;
      try{localStorage.setItem(storageKey,select.value)}catch{}
      if(view===currentView)redraw();
    };
  }
  const recent=document.createElement('div');
  recent.className='at-possible at-sighting-duration';recent.hidden=true;
  recent.innerHTML='<label><input type="checkbox"> Remember sightings</label><select aria-label="Remember sightings for"></select>';
  possible.before(recent);
  const rememberCheck=recent.querySelector('input');
  const duration=recent.querySelector('select');
  for(let minutes=1;minutes<=10;minutes++)duration.add(new Option(minutes+' min',String(minutes)));
  function gatherMinutes(){
    const minutes=pref.gatherMinutes;
    return Number.isInteger(minutes)&&minutes>=1&&minutes<=10?minutes:3;
  }
  duration.onchange=()=>{
    pref.gatherMinutes=Number(duration.value);
    persist();pollPosition();
  };
  rememberCheck.onchange=()=>{pref.rememberGathering=rememberCheck.checked;persist();refresh();redraw()};
  liveCheck.checked=!!pref.liveGathering;
  let gatherMap=null,gatherRevision=-1,gatherPoints=new Map(),liveRegionCache=new Map();
  function liveStatus(){
    liveSwitch.hidden=tab!=='Gathering';
    recent.hidden=possible.hidden=liveSwitch.hidden||!pref.liveGathering;
    rememberCheck.checked=pref.rememberGathering!==false;
    duration.value=String(gatherMinutes());
    duration.disabled=!rememberCheck.checked;
    const text=!pref.liveGathering?'Show confirmed nodes around your character.':
      !gatherMap?'Waiting for the game to report your map.':gatherMap!==world?'Character in '+gatherMap.name:
      rememberCheck.checked?'Faded icons mark nodes last seen out of range.':
      'Showing available nodes in range.';
    if(liveHint.textContent!==text)liveHint.textContent=text;
  }
  function acceptGathering(view){
    const map=worldIds.get(view?.world)||null;
    if(gatherMap===map&&(!map||view.revision===gatherRevision))return;
    gatherMap=null;gatherRevision=-1;gatherPoints.clear();liveRegionCache.clear();
    if(map&&Array.isArray(view.nodes)){
      gatherMap=map;gatherRevision=view.revision;
      for(const node of view.nodes){
        if(!Number.isFinite(node.x)||!Number.isFinite(node.y))continue;
        const point=[(node.x-map.origin[0])*100/map.span[0],(node.y-map.origin[1])*100/map.span[1]];
        if(!point.every(v=>v>=0&&v<=100))continue;
        point.remembered=node.remembered===true;
        if(!gatherPoints.has(node.material))gatherPoints.set(node.material,[]);
        gatherPoints.get(node.material).push(point);
      }
    }
    liveStatus();redraw();
    if(visible&&available&&(tab==='Gathering'||tab==='Items'))updateCards();
  }
  liveCheck.onchange=()=>{
    pref.liveGathering=liveCheck.checked;persist();acceptGathering(null);
    liveRegionCache.clear();refresh();pollPosition();
  };
  let player=null,positionTimer=0,positionPending=false,positionSent=0,lastReply=0,followWorld=pref.sort==='Nearest';
  let distanceTimer=0;
  function queueDistances(){
    if(distanceTimer)return;
    distanceTimer=setTimeout(()=>{distanceTimer=0;if(visible&&!page.classList.contains('at-hide-tracker'))rankAndRender(true)},250);
  }
  let resumeFollowTimer=0,displayHeading=null;
  function showCharacter(follow){
    if(routeDraft)return;
    clearTimeout(resumeFollowTimer);resumeFollowTimer=0;stopZoom();
    followWorld=true;seeking=true;pref.pointer=true;
    if(follow)pref.follow=true;
    persist();syncModes();
    if(popup&&innerWidth<=700)trackerCollapsed(true);
    if(player)centerOnPlayer();
    else if(!positionPending)pollPosition();
    placePlayer();
  }
  function centerOnPlayer(){
    if(!visible||!player||routeDraft||drag||resumeFollowTimer)return;
    if(world!==player.map){focused=null;changeWorld(player.map.id)}
    center=[...player.point];redraw();
  }
  // Browsing is temporary. Only explicit follow controls change the saved preference.
  function browseMap(){
    if(!pref.follow)return;
    clearTimeout(resumeFollowTimer);
    resumeFollowTimer=setTimeout(()=>{resumeFollowTimer=0;if(pref.follow)centerOnPlayer()},5000);
  }
  function here(){return player&&player.map===world?player.point:null}
  // Opening the map restores the last view, which may not include the character. Show the
  // character once on opening and after arriving on another map, until the map is moved by hand.
  let seeking=false;
  function findOnOpen(){
    if(!seeking||!visible||!available||!player||player.map!==world||drag||routeDraft||resumeFollowTimer)return;
    seeking=false;center=[...player.point];redraw();
  }
  let missing='Waiting for character position';
  function placePlayer(){
    const point=here();playerDot.hidden=!point||!pref.pointer;
    playerDot.dataset.quality=player?.quality||'';
    if(point){
      const [x,y]=screen(point),[width,height]=dimensions();
      playerDot.style.left=x+'px';playerDot.style.top=y+'px';
      playerDot.style.setProperty('--ring-w',(2*player.radius*width/world.span[0])+'px');
      playerDot.style.setProperty('--ring-h',(2*player.radius*height/world.span[1])+'px');
      const direction=pref.cameraArrow!==false&&player.camera!=null?player.camera:player.heading;
      if(direction!=null){
        const delta=displayHeading==null?0:((direction-displayHeading)%360+540)%360-180;
        displayHeading=displayHeading==null?direction:displayHeading+delta;
        playerDot.style.setProperty('--heading',displayHeading+'deg');
      }else displayHeading=null;
      playerDot.classList.toggle('at-no-heading',direction==null);
      playerDot.toggleAttribute('data-camera',player.camera!=null);
      if(player.camera!=null)playerDot.style.setProperty('--camera',(player.camera+90)+'deg');
    }
    status.hidden=!pref.pointer&&pref.sort!=='Nearest';
    const label=point?(player.quality==='estimated'?'Estimated character position':player.quality==='last-known'?'Last known position · waiting for a fresh location':'From your character'):player?'Character in '+player.map.name:missing;
    if(locate){
      const reason=routeDraft?'Finish the route to follow your character':player?'Show and follow character':missing;
      if(locate.title!==reason){locate.title=reason;locate.setAttribute('aria-label',reason)}
      if(locate.disabled!==!!routeDraft)locate.disabled=!!routeDraft;
      locate.toggleAttribute('data-ready',!!player&&!!pref.pointer&&!!pref.follow);
      const message=!player?missing:!pref.pointer?'Pointer hidden · Use the crosshair to follow':player.quality==='last-known'?'Last known position · Waiting for movement':'';
      if(note.textContent!==message){note.textContent=message;note.hidden=!message}
    }
    if(playerDot.getAttribute('aria-label')!==label)playerDot.setAttribute('aria-label',label);
    if(status.firstChild.textContent!==label)status.firstChild.textContent=label;
    status.lastChild.hidden=!player;
  }
  function acceptPosition(fix,waitingForCharacter=false){
    const map=worldIds.get(fix?.world);
    const point=map&&Number.isFinite(fix.x)&&Number.isFinite(fix.y)
      ?[(fix.x-map.origin[0])*100/map.span[0],(fix.y-map.origin[1])*100/map.span[1]]:null;
    const next=point&&point.every(v=>v>=0&&v<=100)?{map,point,quality:fix.quality||'confirmed',radius:Number.isFinite(fix.radius)?Math.max(0,fix.radius):0,
        heading:Number.isFinite(fix.heading)?fix.heading:null,camera:Number.isFinite(fix.camera)?fix.camera:null}:null;
    if(!next&&bridge){
      const reason=fix?(map?'Position outside the mapped area':'Map unavailable for this area'):
        waitingForCharacter?'Waiting for character · Teleport or re-enter the world':'Waiting for character position';
      if(reason!==missing){missing=reason;if(!player)placePlayer()}
    }
    const samePoint=player?.map===next?.map&&player?.point[0]===next?.point[0]&&player?.point[1]===next?.point[1];
    if(samePoint&&player?.radius===next?.radius&&player?.heading===next?.heading&&player?.camera===next?.camera&&player?.quality===next?.quality){findOnOpen();return;}
    const previousMap=player?.map;
    player=next;
    if(!samePoint)updatePlaceTitle();
    // After a dungeon, a teleport or opening the popup, show the map the character is on
    // unless the map was deliberately moved away from the character.
    const arrived=!!player&&player.map!==previousMap&&(!previousMap||previousMap===world);
    if(player&&!resumeFollowTimer&&!drag&&(pref.follow||followWorld&&pref.sort==='Nearest'||arrived)&&player.map!==world&&!routeDraft){
      if(arrived)seeking=true;
      focused=null;changeWorld(player.map.id);return;
    }
    findOnOpen();
    if(pref.follow&&!samePoint)centerOnPlayer();
    placePlayer();
    if(!samePoint&&available&&!page.classList.contains('at-hide-tracker')&&tab!=='Routes'&&(pref.sort==='Nearest'||tab==='Gathering'&&pref.liveGathering))queueDistances();
  }
  // The expanded popup supplies both maps. If it is rolled up, minimized
  // or closed the dashboard resumes its own requests.
  const feed=bridge?new BroadcastChannel('xian-atlas-position'):null;
  let lastRelay=-Infinity,lastSubscribe=-Infinity,subscriberUntil=0,sendNodes=false;
  function receivePosition(message){
    if(message.type==='atlas-position'){
      if(circleConfigured!==message.cameraConfigured){circleConfigured=message.cameraConfigured;showMenuOption()}
      positionPending=false;lastReply=performance.now();acceptPosition(message.fix,message.waitingForCharacter);
      sampleLabel.hidden=cameraArrow.parentElement.hidden=cameraClear.hidden=!message.cameraConfigured;
      cameraArrow.disabled=!sampleMinimap.checked;
      if(pref.liveGathering){
        const view=message.gathering;
        if(view&&view.minutes!=null&&view.minutes!==gatherMinutes())return;
        if(!view||Array.isArray(view.nodes)||view.revision===gatherRevision)acceptGathering(view);
        else if(!popup)feed?.postMessage('nodes');
      }
    }else if(message.type==='atlas-camera-heading'&&sampleMinimap.checked&&player&&worldIds.get(message.world)===player.map&&Number.isFinite(message.angle)){
      player.camera=message.angle;placePlayer();
    }
  }
  if(feed)feed.onmessage=({data})=>{
    if(popup){
      if(data==='nodes')sendNodes=true;
      if(data==='subscribe'){
        if(performance.now()>subscriberUntil)sendNodes=true;
        subscriberUntil=performance.now()+2200;
      }
    }else if(detached&&visible&&!document.hidden&&data?.type){
      if(data.type==='atlas-position')lastRelay=performance.now();
      receivePosition(data);
    }
  };
  window.addEventListener('storage',e=>{
    const control=spotControls.get(e.key);
    if(control){
      control.readMode();
      if(control.view===currentView)redraw();
      return;
    }
    if(e.key===pointerKey){
      try{arrow=arrowStyle(JSON.parse(localStorage.getItem(pointerKey)));applyArrow()}catch{}
      return;
    }
    if(e.key!==mapKey||!e.newValue)return;
    let latest;
    try{latest=JSON.parse(localStorage.getItem(mapKey)||'{}')}catch{return}
    const wasFollowing=pref.follow;
    let dirty=false,liveChanged=false,menuChanged=false;
    for(const [key,value] of Object.entries(latest)){
      if(key==='world'||JSON.stringify(pref[key])===JSON.stringify(value))continue;
      pref[key]=value;previousPrefs[key]=structuredClone(value);dirty=true;
      if(key==='liveGathering')liveChanged=true;
      if(key==='hidePopupInMenus'||key==='readMinimap')menuChanged=true;
    }
    if(!dirty)return;
    if(menuChanged)showMenuOption();
    if(liveChanged)acceptGathering(null);
    liveCheck.checked=!!pref.liveGathering;
    cameraArrow.checked=pref.cameraArrow!==false;sampleMinimap.checked=pref.readMinimap!==false;
    if(player&&!sampleMinimap.checked)player.camera=null;
    for(const key of Object.keys(sizes)){
      const slider=settings.querySelector('#at-'+key);
      slider.value=pref[key];slider.previousElementSibling.value=pref[key]+'%';
    }
    if(pref.tracked.some(k=>k.startsWith('Items:'))&&!items)loadItems();
    syncModes();
    if(visible){if(bridge&&!wasFollowing&&pref.follow)centerOnPlayer();refresh();redraw()}
  });
  bridge?.addEventListener('message',e=>{
    const message=e.data;
    if(message?.type==='atlas-corners')
      for(const [key,show] of cornerControls)if(Number.isInteger(message.corners?.[key]))show(message.corners[key]);
    if(message?.type==='atlas-display-mode')showDisplayMode(message);
    if(message?.type==='atlas-shortcut'){
      popupOptions.querySelector('[data-shortcut="set"]').textContent=message.label||'Set key';
      popupOptions.querySelector('[data-shortcut="clear"]').hidden=!message.label;
      gameShortcut.hidden=!message.registered&&!message.automatic;
      gameShortcut.dataset.shortcut=message.automatic?'game-disable':'game-enable';
      gameShortcut.textContent=message.automatic?'Turn off automatic start':'Enable in-game shortcut';
      retryGameShortcut.hidden=!message.automatic||!message.registered||message.starting||message.game;
      popupOptions.querySelector('[data-shortcut-hint]').textContent=message.error||(message.starting?
        'Waiting for Windows permission…':message.game?
        'Active. The helper starts when you open Companion.':message.automatic&&!message.label?
        'Choose a key to resume automatic start.':message.registered?
        'Start the helper with Companion to use this key in AION 2. Windows may ask for permission.':
        'Opens or closes the map popup from any tab.');
    }
    if(!popup&&message?.type==='atlas-window-state'){
      detached=!!message.open;lastRelay=lastSubscribe=-Infinity;
      detachButton.setAttribute('aria-pressed',String(detached));
      detachButton.title=detached?'Close map popup':'Detach map';
      detachButton.setAttribute('aria-label',detachButton.title);
      if(message.error)notify(message.error);
    }
    if(message?.type==='atlas-position'||message?.type==='atlas-camera-heading'){
      if(!visible||document.hidden||document.body.classList.contains('map-rolled'))return;
      if(popup&&subscriberUntil>performance.now())feed.postMessage(message);
      receivePosition(message);
    }
    if(message?.type==='atlas-camera-status')cameraUI.lastElementChild.textContent=message.text;
  });
  function pollPosition(){
    if(!visible||document.hidden||document.body.classList.contains('map-rolled'))return;
    if(!popup&&detached&&feed){
      const now=performance.now();
      if(now-lastSubscribe>=1000){lastSubscribe=now;feed.postMessage('subscribe')}
      if(now-lastRelay<500)return;
    }
    if(performance.now()-lastReply>2200){acceptPosition(null);acceptGathering(null)}
    if(positionPending&&performance.now()-positionSent<800)return;
    positionPending=true;positionSent=performance.now();
    const ask={predict:!!pref.predict,camera:sampleMinimap.checked&&!!(pref.predict||pref.pointer),gathering:!!pref.liveGathering,gatherMinutes:gatherMinutes(),gatherRevision:sendNodes?-1:gatherRevision};
    sendNodes=false;
    if(bridge){bridge.postMessage({action:'atlas-position',...ask});return}
    // Phone: a paired phone mirrors the PC's position through mobile-private.js (store "live").
    window.XianAtlasRemote?.request(ask,message=>{if(visible&&!document.hidden&&message?.type==='atlas-position')receivePosition(message)});
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden){acceptPosition(null);acceptGathering(null)}else pollPosition()});
  const mapGroups={
    elyos:['Elyos','map'],asmodians:['Asmodian','map'],abyss:['Abyss','abyss-artifact'],
    'elyos-dungeons':['Elyos Dungeons','dungeon-entrance'],'asmodian-dungeons':['Asmodian Dungeons','dungeon-entrance'],
    dungeons:['Dungeons','dungeon-entrance'],pvp:['PvP','arena']
  };
  const regionGroups={battlefield:['Hunting Grounds','monsters'],village:['Settlements','stronghold']};
  function groupInfo(key,definitions){
    return definitions[key]||[key.replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase()),'map'];
  }
  function groupIcon(key,definitions){
    const icon=groupInfo(key,definitions)[1];
    return data.icons[icon] ? '<img alt="" src="assets/atlas/'+escape(data.icons[icon])+'">' : svg(icon);
  }
  function groupedOptions(select,entries,definitions){
    for(const key of new Set([...Object.keys(definitions),...entries.map(e=>e.group)])){
      const members=entries.filter(e=>e.group===key);
      if(!members.length)continue;
      const group=document.createElement('optgroup');
      group.label=groupInfo(key,definitions)[0];group.dataset.key=key;
      for(const entry of members)group.append(new Option(entry.name,String(entry.id)));
      select.append(group);
    }
  }
  groupedOptions(ws,data.worlds,mapGroups);
  const pickerHost=$('.at-worlds');
  const pickers=[ws,rs].map((select,i)=>{
    select.hidden=true;
    const btn=document.createElement('button');btn.className='at-picker-button';btn.type='button';
    btn.setAttribute('aria-label',i?'Choose map region':'Choose map world');
    btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-controls','at-map-picker');
    btn.innerHTML='<i class="at-picker-symbol">'+svg(i?'routes':'map')+'</i>'+'<span><b></b><small></small></span>'+svg('arrow');
    pickerHost.append(btn);return btn;
  });
  const picker=document.createElement('div');picker.id='at-map-picker';picker.className='at-picker-menu';picker.hidden=true;
  picker.innerHTML='<div class="at-picker-heading"><strong></strong><small></small></div><input type="search"><div class="at-picker-list"></div>';
  pickerHost.append(picker);
  const pickerInput=picker.querySelector('input'),pickerList=picker.lastChild;
  let picking=-1;
  function closePicker(){picker.hidden=true;picking=-1;pickers.forEach(b=>b.setAttribute('aria-expanded','false'))}
  function sizePicker(){
    if(picker.hidden)return;
    const available=stage.getBoundingClientRect().bottom-picker.getBoundingClientRect().top-8;
    picker.style.maxHeight=Math.max(0,Math.floor(available))+'px';
  }
  function updatePickers(){
    if(!world)return;
    updatePlaceTitle();
    for(const [i,btn] of pickers.entries()){
      btn.querySelector('b').textContent=i?(region||'All regions'):world.name;
      btn.querySelector('small').textContent=i?(rs.options.length-1)+' regions':groupInfo(world.group,mapGroups)[0]+' · '+world.count.toLocaleString('en-US')+' markers';
      btn.disabled=i===1&&rs.disabled;
      if(!i){btn.dataset.group=world.group;btn.firstElementChild.innerHTML=groupIcon(world.group,mapGroups)}
    }
  }
  function renderPicker(){
    const select=picking===0?ws:rs,term=pickerInput.value.trim().toLowerCase();
    pickerList.replaceChildren();
    function appendChoice(parent,option){
      const b=document.createElement('button');b.type='button';b.dataset.value=option.value;
      const name=document.createElement('span');name.textContent=option.text;b.append(name);
      if(picking===0){
        const count=document.createElement('small');count.textContent=worlds.get(+option.value).count.toLocaleString('en-US');
        count.setAttribute('aria-label',count.textContent+' markers');b.append(count);
      }
      b.setAttribute('aria-pressed',String(option.selected));
      b.onclick=()=>{const trigger=pickers[picking];select.value=option.value;closePicker();select.onchange();trigger.focus()};
      parent.append(b);
    }
    for(const group of select.children){
      if(group.tagName==='OPTION'){
        if(group.text.toLowerCase().includes(term))appendChoice(pickerList,group);
        continue;
      }
      const options=[...group.children].filter(o=>(group.label+' '+o.text).toLowerCase().includes(term));
      if(!options.length)continue;
      const section=document.createElement('section');section.className='at-choice-group';section.dataset.group=group.dataset.key;
      const title=document.createElement('h3');
      title.innerHTML=groupIcon(group.dataset.key,picking===0?mapGroups:regionGroups)+'<span>'+escape(group.label)+'</span><small>'+options.length+'</small>';
      section.append(title);
      const grid=document.createElement('div');grid.className='at-choice-grid';section.append(grid);
      options.forEach(option=>appendChoice(grid,option));pickerList.append(section);
    }
    pickerList.scrollTop=0;
    if(!pickerList.childElementCount)pickerList.textContent='No matches';
  }
  pickers.forEach((btn,i)=>btn.onclick=()=>{
    if(picking===i){closePicker();return}
    closePicker();picking=i;picker.hidden=false;btn.setAttribute('aria-expanded','true');
    picker.dataset.kind=i?'regions':'maps';
    picker.querySelector('strong').textContent=i?'Regions':'Maps';
    picker.querySelector('.at-picker-heading small').textContent=i?rs.options.length-1:ws.options.length;
    pickerInput.value='';pickerInput.placeholder=i?'Search regions…':'Search maps…';
    pickerInput.setAttribute('aria-label',pickerInput.placeholder);renderPicker();sizePicker();pickerInput.focus({preventScroll:true});
  });
  pickerInput.oninput=renderPicker;
  picker.onkeydown=e=>{if(e.key==='Escape'){const btn=pickers[picking];closePicker();btn.focus()}
    if(e.key==='ArrowDown'&&e.target===pickerInput){e.preventDefault();pickerList.querySelector('button')?.focus()}};
  document.addEventListener('pointerdown',e=>{if(picking>=0&&!pickerHost.contains(e.target))closePicker()});
  const layerNames=['Borders','Places','Kisks','Cubes','Monsters','Gathering','Traces','Services','Locations','NPCs'];
  const layerFor=g=>g.category==='teleport-artifact'?'Kisks':g.category==='hidden-cube'?'Gathering':g.category==='monolith'?'Traces':({monster:'Monsters',gatherable:'Gathering',collectable:'Locations',npc:'NPCs',location:'Locations',service:'Services'}[g.type]);
  function groupKey(g){return g.db+':'+g.id}
  function inRegion(g,all,cache){
    if(!region)return all;
    if(!cache.has(g)){
      const area=world.regions.find(r=>r.name===region);
      cache.set(g,area?all.filter(p=>area.polygons.some(ring=>inside(p,ring))):all);
    }
    return cache.get(g);
  }
  function points(g){
    if(pref.liveGathering&&g.type==='gatherable'){
      const nearby=gatherMap===world?gatherPoints.get(g.id):null;
      if(!nearby)return [];
      const scoped=inRegion(g,nearby,liveRegionCache);
      return pref.rememberGathering===false?scoped.filter(p=>!p.remembered):scoped;
    }
    return inRegion(g,g.points,regionCache);
  }
  function inside([x,y],polygon){
    let inRing=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
      const [a,b]=polygon[i],[c,d]=polygon[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inRing=!inRing;
    }return inRing;
  }
  function base(){return Math.min(canvas.clientWidth/world.columns,canvas.clientHeight/world.rows)}
  function dimensions(){const size=base()*zoom;return [size*world.columns,size*world.rows]}
  function screen(p){const [w,h]=dimensions();return [(p[0]-center[0])*w/100+canvas.clientWidth/2,(p[1]-center[1])*h/100+canvas.clientHeight/2]}
  function coord(x,y){const [w,h]=dimensions();return [center[0]+(x-canvas.clientWidth/2)*100/w,center[1]+(y-canvas.clientHeight/2)*100/h]}
  function bounds(positions){
    stopZoom();
    let x=Infinity,y=Infinity,r=-Infinity,b=-Infinity;for(const p of positions){x=Math.min(x,p[0]);y=Math.min(y,p[1]);r=Math.max(r,p[0]);b=Math.max(b,p[1])}
    if(!Number.isFinite(x))return;
    center=[(x+r)/2,(y+b)/2];zoom=Math.max(.7,Math.min(14,canvas.clientWidth*82/((r-x||6)*base()*world.columns),canvas.clientHeight*82/((b-y||6)*base()*world.rows)));
    redraw();
  }
  function fit(){
    stopZoom();
    center=[50,50];zoom=1;
    if(world.regions.length)bounds(world.regions.flatMap(r=>r.polygons.flat()));redraw();
  }
  function redraw(){if(visible&&!frame)frame=requestAnimationFrame(()=>{frame=0;draw()})}
  const trackedMaterials=new Set();
  const symbols=new Map();
  let materialIcons=new Map();
  const loadMaterialIcons=fetch('assets/gathering-catalog.json').then(res=>res.json()).then(items=>{
    materialIcons=new Map(items.map(item=>[item.name,item.mapImage||item.image]));
  }).catch(()=>{});
  function iconFor(g){
    if(g?.type==='gatherable'&&materialIcons.has(g.name))return materialIcons.get(g.name);
    const file=g?.category==='hidden-cube'?'cube-red.png':data.icons[g?.category];
    return file?'assets/atlas/'+file:null;
  }
  function symbol(file){
    if(!file)return null;
    if(!symbols.has(file)){const im=new Image();im.onload=im.onerror=redraw;im.src=file;symbols.set(file,im)}
    const im=symbols.get(file);return im.complete&&im.naturalWidth?im:null;
  }
  function draw(){
    if(!world||!visible)return;
    const width=canvas.clientWidth,height=canvas.clientHeight;if(!width||!height)return;
    placePlayer();
    const dpr=Math.min(devicePixelRatio,2);
    if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr)}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
    const [w,h]=dimensions(),[left,top]=screen([0,0]),cw=w/world.columns,ch=h/world.rows;
    images.forEach((im,i)=>{if(im.complete&&im.naturalWidth)ctx.drawImage(im,left+i%world.columns*cw,top+Math.floor(i/world.columns)*ch,cw+.3,ch+.3)});
    const path=pts=>{ctx.beginPath();pts.forEach((p,i)=>{const x=left+p[0]*w/100,y=top+p[1]*h/100;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)})};
    if(pref.layers.includes('Borders'))for(const r of world.regions){if(r.rank!==1)continue;ctx.lineWidth=r.name===region?2:1;ctx.strokeStyle=r.name===region?'#66e8db':'#d1d8cc80';for(const ring of r.polygons){path(ring);ctx.closePath();ctx.stroke()}}
    if(pref.layers.includes('Places')){
      ctx.font='bold 11px "Segoe UI",sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.lineJoin='round';
      const used=[];for(const r of world.regions){if(r.rank>1&&zoom<5)continue;const [x,y]=screen(r.label),label=r.name.toUpperCase(),half=ctx.measureText(label).width/2;
        if(x+half<0||x-half>width||y<0||y>height||used.some(v=>Math.abs(v.y-y)<13&&Math.abs(v.x-x)<v.half+half+3))continue;
        ctx.strokeStyle='#152127';ctx.fillStyle='white';ctx.strokeText(label,x,y);ctx.fillText(label,x,y);used.push({x,y,half});
      }
    }
    hit=[];const drawn=new Set(),showLiveCubes=pref.layers.includes('Cubes')&&cubeMap.canOpen;
    const selectedMaterials=new Set(selected.flatMap(row=>row.groups.filter(g=>g.type==='gatherable')));
    const spotMode=spotModes[currentView];
    if(pref.liveGathering&&spotMode!=='hidden'){
      ctx.save();ctx.lineWidth=1.5;ctx.strokeStyle='rgba(206,221,231,.78)';
      const scale=pref.markerSize/100;
      for(const g of trackedMaterials){
        const icon=spotMode==='icons'?symbol(iconFor(g)):null;
        const radius=icon?8*scale:4;
        const clearance=11*scale+radius;
        const live=points(g);
        ctx.globalAlpha=icon?0.68:1;
        for(const p of inRegion(g,g.points,regionCache)){
          const x=left+p[0]*w/100,y=top+p[1]*h/100;
          if(x+radius<0||y+radius<0||x-radius>width||y-radius>height)continue;
          if(live.some(q=>Math.abs(p[0]-q[0])*w/100<=clearance&&Math.abs(p[1]-q[1])*h/100<=clearance))continue;
          if(icon)ctx.drawImage(icon,x-radius,y-radius,radius*2,radius*2);
          else{ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.stroke()}
          hit.push({x,y,radius:Math.max(5,radius),label:g.name+' · possible spot'});
        }
      }
      ctx.restore();
    }
    function dots(gs,color,radius,name,portrait,highlight=false){
      ctx.fillStyle=color;ctx.strokeStyle=highlight?'#09090b':'#142434';ctx.lineWidth=highlight?2:1;
      for(const g of gs){
        const travel=g.category==='teleport-artifact'||g.category==='teleport'||g.category==='revive';
        const scale=(travel?pref.travelSize:pref.markerSize)/100;
        // Tracked atlas spots are possible locations, even without keys or a live feed.
        const cubeSpot=g.category==='hidden-cube';
        const file=highlight?null:portrait||iconFor(g);
        const im=symbol(file);
        if(g.type==='gatherable'&&file&&!im&&!symbols.get(file).complete)continue;
        // Use the map's rendered size so small popups and high phone marker settings
        // still leave terrain visible. Detected cubes keep their full size and ring.
        const size=cubeSpot?Math.min(22*scale,Math.max(12,Math.min(w,h)/150)):(radius===6?22:15)*scale;
        const spacing=cubeSpot?Math.max(12,size*.8):radius*2;
        const extent=im?size/2:radius*scale;
        for(const p of points(g)){
          const x=left+p[0]*w/100,y=top+p[1]*h/100;
          if(x+extent<0||y+extent<0||x-extent>width||y-extent>height)continue;
          const cell=(cubeSpot?'cube:':travel?'travel:':'')+radius+'-'+Math.round(x/spacing)+'-'+Math.round(y/spacing);if(drawn.has(cell))continue;drawn.add(cell);
          if(p.remembered)ctx.globalAlpha=.55;
          if(!im||(!cubeSpot&&g.type!=='gatherable')){
            ctx.beginPath();ctx.arc(x,y,radius*scale,0,Math.PI*2);ctx.fill();ctx.stroke();
          }
          if(im)ctx.drawImage(im,x-size/2,y-size/2,size,size);
          if(p.remembered)ctx.globalAlpha=1;
          hit.push({x,y,radius:Math.max(8,extent),label:(name||g.name)+(cubeSpot?' · possible spot':p.remembered?' · last seen':'')});
        }
      }
    }
    const filterMaterials=pref.liveGathering&&(trackedMaterials.size>0||pref.tracked.some(k=>k.startsWith('Gathering:')&&k!=='Gathering:Hidden Cube'));
    for(const g of groups){
      if(selectedMaterials.has(g))continue;
      if(pref.liveGathering&&g.type==='gatherable'){
        if(!filterMaterials)dots([g],'#72df9b',3);
      }else if(pref.layers.includes(layerFor(g))&&g.category!=='hidden-cube')dots([g],g.type==='gatherable'?'#72df9b':'#94cafa',3);
    }
    for(const row of selected){
      if(previewPet&&row.p)continue;
      dots(row.groups,row.color||'#ffc466',6,row.name,row.p?'assets/atlas/'+row.p.icon+'.png':null);
    }
    if(previewPet)dots(previewPet.groups,previewPet.color,8,previewPet.name,null,true);
    const routes=pref.routes[world.id]||[];
    for(const route of [...routes,...(routeDraft?[routeDraft]:[])]){path(route.points);ctx.strokeStyle='#57e7d7';ctx.lineWidth=2.5;ctx.stroke();for(const p of route.points){const [x,y]=screen(p);ctx.beginPath();ctx.arc(x,y,3,0,7);ctx.fillStyle='#fff';ctx.fill()}}
    for(const cube of showLiveCubes?cubeMap.markers:[]){
      if(cube.look==='large'||worldIds.get(cube.world)!==world||!Number.isFinite(cube.x)||!Number.isFinite(cube.y))continue;
      const [x,y]=screen([(cube.x-world.origin[0])*100/world.span[0],(cube.y-world.origin[1])*100/world.span[1]]);
      const large=cube.look==='large',size=(large?29:22)*pref.markerSize/100;
      if(x< -size||y< -size||x>width+size||y>height+size)continue;
      ctx.beginPath();ctx.arc(x,y,size*.53,0,Math.PI*2);ctx.fillStyle='#16202b';ctx.fill();
      ctx.lineWidth=large?2.5:1.5;ctx.strokeStyle=large?'#bd93ff':'#f3bf64';ctx.stroke();
      const im=symbol('assets/atlas/cube-'+(cube.look==='red'?'red':'gold')+'.png');
      if(im)ctx.drawImage(im,x-size/2,y-size/2,size,size);
      hit.push({x,y,radius:size*.55,label:cube.look==='gold'?'Golden Hidden Cube · 1 key':'Hidden Cube · 1 key'});
    }
  }
  let zoomFrame=0,targetZoom=1,zoomAt=[0,0],lastZoomTime=0;
  function stopZoom(){cancelAnimationFrame(zoomFrame);zoomFrame=0;lastZoomTime=0}
  function stepZoom(time){
    const [x,y]=zoomAt,anchor=coord(x,y),dt=lastZoomTime?time-lastZoomTime:16;
    const finish=Math.abs(targetZoom-zoom)<.002 || matchMedia('(prefers-reduced-motion: reduce)').matches;
    zoom=finish?targetZoom:zoom+(targetZoom-zoom)*(1-Math.exp(-dt/58));
    const next=coord(x,y);
    center=[center[0]+anchor[0]-next[0],center[1]+anchor[1]-next[1]];
    lastZoomTime=time;redraw();
    if(finish){stopZoom();rememberPopupView();if(pref.sort==='Nearest to map center')rankAndRender(true)}
    else zoomFrame=requestAnimationFrame(stepZoom);
  }
  function changeZoom(delta,x=canvas.clientWidth/2,y=canvas.clientHeight/2){
    if(!world||!visible)return;
    if(pref.follow&&here()&&!resumeFollowTimer&&!routeDraft){x=canvas.clientWidth/2;y=canvas.clientHeight/2}
    targetZoom=Math.max(.6,Math.min(28,(zoomFrame?targetZoom:zoom)*delta));
    zoomAt=[x,y];
    if(!zoomFrame)zoomFrame=requestAnimationFrame(stepZoom);
  }
  function notify(msg){tip.textContent=msg;tip.hidden=!msg}
  async function changeWorld(id,focus,view){
    stopZoom();previewPet=null;const seq=++token;world=worlds.get(+id)||worlds.get(1010);pref.world=world.id;persist();ws.value=world.id;
    placePlayer();region='';regionCache.clear();liveRegionCache.clear();rowCache.clear();rs.innerHTML=opt('','All regions');
    groupedOptions(rs,world.regions.filter(r=>r.rank===1).sort((a,b)=>a.name.localeCompare(b.name)).map(r=>({id:r.name,name:r.name,group:r.kind||'regions'})),regionGroups);
    rs.disabled=rs.options.length===1;groups=[];groupIndex.clear();selected=[];trackedMaterials.clear();available=false;routeDraft=null;
    images=world.images.map(url=>{const im=new Image();im.onload=redraw;im.onerror=()=>{if(seq===token)notify('Map artwork unavailable')};im.src=url;return im});
    notify('');fit();
    if(world.regions.length>12){const areas=world.regions.filter(r=>r.rank===1);const middle=axis=>areas.map(r=>r.label[axis]).sort((a,b)=>a-b)[Math.floor(areas.length/2)];center=[middle(0),middle(1)];zoom=Math.min(14,zoom*1.65);redraw()}
    if(pref.follow&&here()&&!resumeFollowTimer)center=[...player.point];updatePickers();
    if(picking>=0)closePicker();
    list.textContent='Loading tracker…';$('.at-tracker header small').textContent=world.name;
    try{
      const [rows]=await Promise.all([get('world-'+world.id),loadMaterialIcons]);if(seq!==token)return;groups=rows;
      for(const g of groups){const k=groupKey(g);if(!groupIndex.has(k))groupIndex.set(k,[]);groupIndex.get(k).push(g)}
      if(view){
        if(rs.options.length&&Array.from(rs.options).some(o=>o.value===view.region)){rs.value=view.region;region=rs.value}
        if(view.center?.length===2&&view.center.every(Number.isFinite)&&Number.isFinite(view.zoom)){
          center=[...view.center];zoom=Math.max(.6,Math.min(28,view.zoom));
        }
        routeDraft=view.draft||null;$('.at-boss').open=!!view.bossOpen;updatePickers();
      }
      available=true;bosses();refresh();if(focus)focusPet(focus);else findOnOpen();
      rememberPopupView();
      if(popup&&!windowReady){windowReady=true;syncMenuOption();bridge?.postMessage({action:'atlas-window-ready'})}
    }catch{if(seq===token){list.innerHTML='<p>Map locations unavailable.</p><button class="btn" data-retry>Retry</button>'}}
  }
  function syncModes(){
    for(const button of page.querySelectorAll('[data-mode]'))button.setAttribute('aria-pressed',String(!!pref[button.dataset.mode]));
  }
  syncModes();
  const key=(t,id)=>t+':'+id;
  function byIds(db,ids){return ids.flatMap(id=>groupIndex.get(db+':'+id)||[])}
  function rows(t){
    if(rowCache.has(t))return rowCache.get(t);
    let rows;
    if(t==='Pets')rows=data.pets.filter(p=>p.worlds[world.id]).map(p=>({id:p.id,p,name:p.name,color:genus[p.genus][1],groups:byIds('npc',p.monsters.map(m=>m.id))}));
    else if(t==='Items')rows=(items||[]).map(v=>({id:v.id,name:v.name,groups:[...byIds('npc',v.npcs),...byIds('gatherable',v.gatherables)]})).filter(v=>v.groups.length);
    else {
      const buckets=new Map();
      for(const g of groups){if(!(t==='Traces'?g.category==='monolith':t==='Gathering'?layerFor(g)==='Gathering':t==='Monsters'&&g.type==='monster'))continue;
        const id=t==='Traces'?g.id:g.name;if(!buckets.has(id))buckets.set(id,{id,name:g.name,groups:[]});buckets.get(id).groups.push(g)}
      rows=[...buckets.values()];
    }
    rowCache.set(t,rows);return rows;
  }
  function tracked(t,r){return pref.tracked.includes(key(t,r.id))}
  function showMarkers(){
    selected=[];trackedMaterials.clear();
    for(const t of tabs.slice(0,-1)){
      if(!pref.tracked.some(v=>v.startsWith(t+':'))&&!(t==='Pets'&&pref.allPets))continue;
      const active=rows(t).filter(r=>tracked(t,r)||t==='Pets'&&pref.allPets&&hasReading()&&cfg.genera.includes(r.p.genus)&&state(r.p).level<cfg.phase);
      selected.push(...active);
      if(t==='Gathering'||t==='Items'){
        for(const row of active)for(const g of row.groups)if(g.type==='gatherable')trackedMaterials.add(g);
      }
    }
    if(focused)selected.push(focused);redraw();
  }
  function focusRow(r){
    seeking=false;
    const p=r.groups.flatMap(points);
    if(!p.length){notify('No '+r.name+' reported in this area');return}
    browseMap();focused=r;bounds(p);showMarkers();notify(r.name+' · '+p.length+' spawn'+(p.length===1?'':'s'));
  }
  function focusPet(p){const r=rows('Pets').find(r=>r.id===p.id);if(r)focusRow(r)}
  page.addEventListener('xian-eclipse-refresh',()=>{if(world){refresh();redraw()}});
  function refresh(){
    if(!world||!available)return;
    if(!popup&&window.XianSupplyMaterial){
      const wanted=window.XianSupplyMaterial;delete window.XianSupplyMaterial;
      tab='Gathering';query=wanted;limit=60;$('.at-track-tools input').value=query;trackerCollapsed(false);
      const found=rows(tab).find(r=>r.name.toLowerCase()===wanted.toLowerCase());
      if(found&&!tracked(tab,found)){pref.tracked.push(key(tab,found.id));persist()}
    }
    previewPet=null;showMarkers();placePlayer();
    liveStatus();
    const pets=tab==='Pets',routes=tab==='Routes';$('.at-track-tools').hidden=routes;
    $('.at-track-tools input').placeholder=pets?'Search pets…':"Search this region’s "+tab.toLowerCase()+'…';
    $('[aria-label="Tracker order"]').hidden=!pets;$('[aria-label="Tracker order"]').value=pref.sort;
    $('.at-tracker nav').innerHTML=tabs.map(t=>'<button aria-pressed="'+(t===tab)+'" data-tab="'+t+'">'+svg(t.toLowerCase())+'<span>'+t+'</span>'+((pref.tracked.filter(k=>k.startsWith(t+':')).length)?'<sup class="xian-count-badge">'+pref.tracked.filter(k=>k.startsWith(t+':')).length+'</sup>':'')+'</button>').join('');
    layers.innerHTML=layerNames.map(l=>'<label><input type="checkbox" data-layer="'+l+'" '+(pref.layers.includes(l)?'checked':'')+'> '+(l==='Cubes'?'Live cubes':l)+'</label>').join('');
    const localPets=rows('Pets').filter(r=>cfg.genera.includes(r.p.genus)&&r.groups.some(g=>points(g).length));
    const needed=localPets.filter(r=>hasReading()&&state(r.p).level<cfg.phase).length;
    const manual=pref.tracked.some(k=>k.startsWith('Pets:'));
    const hint=pref.allPets?needed+' in '+world.name+' · tracking one pet turns this off':
      manual?'Off · turning it on clears individual pets':needed+' in '+world.name;
    options.innerHTML=pets?'<div class="at-chips">'+Object.entries(genus).map(([k,[name,c]])=>
      '<button data-g="'+k+'" aria-pressed="'+cfg.genera.includes(k)+'" style="--genus:'+c+'"><i></i>'+name+'</button>').join('')+
      '</div><div class="at-goals"><span>Goal</span><div>'+[1,2,3].map(n=>
      '<button data-phase="'+n+'" aria-pressed="'+(n===cfg.phase)+'">Lv. '+n+' <small>'+(hasReading()?localPets.filter(r=>state(r.p).level>=n).length:'—')+'/'+localPets.length+'</small></button>').join('')+
      '</div></div><label class="at-trackall">'+svg('pets')+'<span><strong>Track every pet I still need</strong><small>'+escape(hint)+'</small></span><input type="checkbox" data-all '+(pref.allPets?'checked':'')+' '+(hasReading()?'':'disabled')+'></label>':'';
    if(routes){
      list.innerHTML='<p>'+(routeDraft?'Click the map to add waypoints.':'Save a route by marking waypoints on this map.')+'</p>'+(routeDraft?'<input maxlength="50" aria-label="Route name" placeholder="Route name" value="'+escape(routeDraft.name)+'"><button class="btn" data-save-route '+(routeDraft.points.length<2?'disabled':'')+'>Save route</button><button class="btn" data-cancel>Cancel</button>':'<button class="btn" data-new>New route</button>')+(pref.routes[world.id]||[]).map((r,i)=>'<div class="at-result"><button data-route="'+i+'">'+escape(r.name)+' · '+r.points.length+' points</button><button data-remove="'+i+'" aria-label="Remove route">×</button></div>').join('');return;
    }
    if(tab==='Items'&&!items){cards=[];list.textContent='Loading items…';return}
    updateCards();
  }
  function updateCards(){
    const term=query.toLowerCase();cards=rows(tab).filter(r=>(!r.p||cfg.genera.includes(r.p.genus)&&(pref.done||tracked('Pets',r)||!hasReading()||state(r.p).level<cfg.phase))&&(r.name.toLowerCase().includes(term)||r.p?.search.includes(term))&&r.groups.some(g=>points(g).length||pref.liveGathering&&tab==='Gathering'&&g.type==='gatherable'&&inRegion(g,g.points,regionCache).length)).map(r=>{
      const positions=r.groups.flatMap(points);
      return {...r,positions,n:positions.length};
    });
    rankAndRender();
  }
  function rankAndRender(positionOnly=false){
    if(!available||tab==='Routes'||tab==='Items'&&!items)return;
    const pets=tab==='Pets',nearby=tab==='Gathering'&&pref.liveGathering,live=pets&&pref.sort==='Nearest',origin=nearby?(player?.quality!=='last-known'?here():null):live?here():pets&&pref.sort==='Nearest to map center'?center:null;
    const sx=world.span[0]/10000,sy=world.span[1]/10000; // raw coordinates are centimetres
    for(const r of cards){
      r.nearest=Infinity;r.closestPoint=null;
      if(origin)for(const p of r.positions){
        const dx=(origin[0]-p[0])*sx,dy=(origin[1]-p[1])*sy,dist=dx*dx+dy*dy;
        if(dist<r.nearest){r.nearest=dist;r.closestPoint=p}
      }
    }
    cards.sort((a,b)=>(tab==='Gathering'?Number(b.groups[0]?.category==='hidden-cube')-Number(a.groups[0]?.category==='hidden-cube')||b.n-a.n:origin?a.nearest-b.nearest:pref.sort==='Most spawns'?b.n-a.n:pref.sort==='Closest to done'&&pets?state(a.p).left-state(b.p).left:0)||a.name.localeCompare(b.name));
    const distance=r=>{
      if((!live&&!nearby)||!origin||!Number.isFinite(r.nearest)||nearby&&r.groups[0]?.type!=='gatherable')return '';
      const metres=Math.round(Math.sqrt(r.nearest));
      return (player.quality==='confirmed'?'':'≈ ')+(metres>=1000?(metres/1000).toFixed(1)+' km':metres+' m');
    };
    const pinned=pets?cards.filter(r=>tracked('Pets',r)):[];
    const others=pinned.length?cards.filter(r=>!tracked('Pets',r)):cards;
    const sections=[];
    if(pinned.length)sections.push({key:'mine',label:'My pets',rows:pinned});
    sections.push({key:'area',label:pets&&!pref.done?'Needed in '+world.name:world.name,rows:others});
    let remaining=limit;
    for(const section of sections){section.shown=section.rows.slice(0,remaining);remaining-=section.shown.length}
    if(positionOnly){
      let valid=true;
      for(const section of sections){
        const body=list.querySelector('[data-group="'+section.key+'"] .at-group-rows');
        if(!body){valid=false;break}
        const nodes=new Map([...body.children].map(n=>[n.dataset.rowKey,n]));
        if(nodes.size!==section.shown.length||!section.shown.every(r=>nodes.has(String(r.id)))){valid=false;break}
        let cursor=body.firstElementChild;
        for(const r of section.shown){
          const node=nodes.get(String(r.id)),range=node.querySelector('[data-distance]');
          if(range&&range.textContent!==distance(r))range.textContent=distance(r);
          if(node!==cursor)body.insertBefore(node,cursor);
          cursor=node.nextElementSibling;
        }
      }
      if(valid)return;
    }
    function renderRow(r){
      const isTracked=tracked(tab,r),id=escape(r.id),s=r.p?state(r.p):null;
      const icon=iconFor(r.groups[0]);
      const portrait=r.p?pic(r.p):icon?'<img class="at-portrait" alt="" loading="lazy" src="'+escape(icon)+'">':svg(tab.toLowerCase());
      const progress=s&&s.level!==null&&s.level<3?'<progress value="'+s.souls+'" max="'+[5,25,75][s.level]+'"></progress>':'';
      const liveMaterial=pref.liveGathering&&r.groups[0]?.type==='gatherable';
      const remembered=liveMaterial?r.positions.filter(p=>p.remembered).length:0;
      const counts=liveMaterial?(r.n-remembered)+' nearby'+(remembered?' · '+remembered+' last seen':''):r.n+' possible spawns';
      const detail=s?(s.level===null?'Level unknown':s.level===3?'Max level':'<strong>'+s.souls+'</strong> / '+[5,25,75][s.level]+' to Lv. '+(s.level+1)):
        r.groups[0]?.category==='hidden-cube'?r.n+' possible spots':escape(r.groups[0]?.category)+' · '+counts;
      const diamonds=s&&s.level!==null?'<span class="at-level" aria-label="Level '+s.level+'">'+'◆'.repeat(s.level)+'◇'.repeat(3-s.level)+'</span>':'';
      return '<article data-row-key="'+id+'" class="at-result '+(pets?'at-pet-result':'at-resource-result')+'" style="--genus:'+(r.color||'#76cee0')+'"><button class="at-target" data-focus="'+id+'">'+portrait+
        '<span class="at-pet-copy"><span class="at-title-row"><b>'+escape(r.name)+'</b>'+diamonds+'<span data-distance>'+distance(r)+'</span></span><small>'+detail+'</small>'+progress+
        '</span></button><button class="at-track" aria-pressed="'+isTracked+'" data-track="'+id+'">'+(isTracked?'<svg class="at-track-tick" aria-hidden="true" viewBox="0 0 16 16"><path d="m2 8 3.6 3.6L14 3.8"/></svg>Tracked':'+ Track')+'</button><footer>'+
        escape([...new Set(r.groups.map(g=>g.name))].join(', '))+'<span>'+(r.n===1?'one spawn':r.n+' spawns')+' here</span></footer></article>';
    }
    list.innerHTML=sections.map(section=>'<section data-group="'+section.key+'"><div class="at-listhead">'+escape(section.label)+' · '+section.rows.length+
      (pets&&section.key==='area'?'<button data-done aria-pressed="'+pref.done+'">'+(pref.done?'Hide done':'Show done')+'</button>':'')+
      '</div><div class="at-group-rows">'+section.shown.map(renderRow).join('')+'</div></section>').join('')+
      (cards.length>limit?'<button class="btn" data-more>Show more</button>':'')+(!cards.length?'<p>No matches in this area.</p>':'');
    updatePreview(list.querySelector('.at-pet-result:hover')||list.querySelector('.at-pet-result:focus-within'));
  }
  function updatePreview(target){
    const id=target?.closest('.at-pet-result')?.dataset.rowKey;
    const row=id?cards.find(r=>String(r.id)===id):null;
    if(row!==previewPet){previewPet=row;redraw()}
  }
  list.onpointerover=e=>updatePreview(e.target);
  list.onpointerout=e=>updatePreview(e.relatedTarget);
  list.onfocusin=e=>updatePreview(e.target);
  list.onfocusout=e=>updatePreview(e.relatedTarget);
  function loadItems(){if(items)return;get('items').then(a=>{items=a;rowCache.delete('Items');refresh()}).catch(()=>{if(tab==='Items')list.innerHTML='<button class="btn" data-items-retry>Retry item catalogue</button>'})}
  ws.onchange=()=>{seeking=false;browseMap();followWorld=false;focused=null;changeWorld(+ws.value)};
  rs.onchange=()=>{browseMap();region=rs.value;updatePickers();regionCache.clear();liveRegionCache.clear();const r=world.regions.find(r=>r.name===region);if(r)bounds(r.polygons.flat());else fit();refresh()};
  $('.at-tracker input').oninput=e=>{query=e.target.value;limit=60;refresh()};
  $('[aria-label="Tracker order"]').onchange=e=>{pref.sort=e.target.value;followWorld=pref.sort==='Nearest';persist();if(followWorld&&player&&world!==player.map){focused=null;changeWorld(player.map.id)}else refresh()};
  page.onchange=e=>{const t=e.target;if(t.dataset.layer){const l=t.dataset.layer;pref.layers=t.checked?[...pref.layers,l]:pref.layers.filter(v=>v!==l);persist();redraw()}if(t.hasAttribute('data-all')){pref.allPets=t.checked;if(t.checked)pref.tracked=pref.tracked.filter(k=>!k.startsWith('Pets:'));persist();refresh()}};
  page.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    const d=b.dataset;
    if(d.mode){
      if(d.mode==='follow'){
        pref.follow=!pref.follow;clearTimeout(resumeFollowTimer);resumeFollowTimer=0;
        if(pref.follow){followWorld=true;centerOnPlayer()}
      }else{pref[d.mode]=!pref[d.mode];if(d.mode==='predict'){acceptPosition(null);pollPosition()}}
      persist();syncModes();placePlayer();redraw();return;
    }
    const panel=panels.find(([,button])=>button===b);
    if(panel){showPanel(panel[0].hidden?panel[0]:null);return}
    showPanel(null);
    if(b.closest('.at-zoom')){const i=[...b.parentElement.children].indexOf(b);if(i===2){browseMap();fit()}else changeZoom(i===0?1.4:1/1.4);return}
    if(b.closest('.at-tracker header')||b.matches('.at-reopen')){trackerCollapsed(!page.classList.contains('at-hide-tracker')).focus({preventScroll:true});redraw();return}
    if(d.bossNpc){const gs=byIds('npc',[+d.bossNpc]);if(gs.length)focusRow({name:gs[0].name,groups:gs});return}
    if(d.tab){tab=d.tab;query='';$('.at-track-tools input').value='';limit=60;if(tab==='Items'&&!items)loadItems();refresh();return}
    if(d.phase){selectPhase(+d.phase);return}
    if(d.g){cfg.genera=cfg.genera.includes(d.g)?cfg.genera.filter(k=>k!==d.g):[...cfg.genera,d.g];save();refresh();return}
    if('retry' in d){changeWorld(world.id);return}if('itemsRetry' in d){loadItems();return}
    if('done' in d)pref.done=!pref.done;
    if('more' in d)limit+=60;
    if('findPlayer' in d&&player&&bridge){showCharacter(false);return}
    if('findPlayer' in d&&player){followWorld=true;if(world!==player.map){focused=null;changeWorld(player.map.id)}center=[...player.point];redraw();return}
    if('focus' in d){const r=cards.find(c=>String(c.id)===d.focus);if(r){focusRow(r);if(pref.sort==='Nearest'&&r.closestPoint)bounds([r.closestPoint])}return}
    if('track' in d){if(tab==='Pets')pref.allPets=false;const r=cards.find(c=>String(c.id)===d.track);if(!r)return;const k=key(tab,r.id);pref.tracked=tracked(tab,r)?pref.tracked.filter(v=>v!==k):[...pref.tracked,k];if(focused?.id===r.id)focused=null}
    if('new' in d)routeDraft={name:'',points:[]};
    if('cancel' in d)routeDraft=null;
    if('saveRoute' in d&&routeDraft?.points.length>=2){routeDraft.name=routeDraft.name.trim()||'Route '+((pref.routes[world.id]?.length||0)+1);(pref.routes[world.id]??=[]).push(routeDraft);routeDraft=null}
    if('route' in d){browseMap();bounds(pref.routes[world.id][+d.route].points);return}
    if('remove' in d)pref.routes[world.id].splice(+d.remove,1);
    persist();refresh();
  };
  list.oninput=e=>{if(routeDraft&&e.target.matches('input'))routeDraft.name=e.target.value};
  canvas.onwheel=e=>{e.preventDefault();seeking=false;changeZoom(Math.exp(-Math.max(-250,Math.min(250,e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?200:1)))*.002),e.offsetX,e.offsetY) };
  canvas.onkeydown=e=>{const step=8/zoom;if(['+','=','-'].includes(e.key))changeZoom(e.key==='-'?.8:1.25);else if(e.key.startsWith('Arrow')){browseMap();center[0]+=e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0;center[1]+=e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0;redraw()}else return;e.preventDefault();if(pref.sort==='Nearest to map center')refresh()};
  canvas.onpointerdown=e=>{if(!world||e.button!==0)return;stopZoom();seeking=false;canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,c:[...center]}};
  canvas.onpointermove=e=>{if(!world)return;if(!drag){const p=hit.findLast(p=>Math.hypot(p.x-e.offsetX,p.y-e.offsetY)<p.radius);notify(p?.label||'');return}
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>3)browseMap();
    const [w,h]=dimensions();center=[drag.c[0]-(e.clientX-drag.x)*100/w,drag.c[1]-(e.clientY-drag.y)*100/h];redraw()};
  canvas.onpointerup=e=>{if(!drag)return;const click=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4;drag=null;
    if(!click)browseMap();
    if(click&&routeDraft){routeDraft.points.push(coord(e.offsetX,e.offsetY));refresh()}else if(pref.sort==='Nearest to map center')refresh()};
  canvas.onlostpointercapture=canvas.onpointercancel=()=>{if(drag){drag=null;browseMap()}};canvas.onpointerleave=()=>notify('');
  new ResizeObserver(()=>{sizePicker();redraw()}).observe(stage);
  function bosses(){
    const rows=window.XianAtlasBosses?.(world?.id)||[];
    $('.at-boss').hidden=!rows.length;
    if(!$('.at-boss').open)return;
    const list=$('.at-boss div');
    const key=rows.map(row=>row.npc).join(',');
    if(list.dataset.order!==key){
      list.dataset.order=key;
      list.innerHTML=rows.map(r=>'<button type="button" class="at-map-boss" data-boss-npc="'+Number(r.npc)+'"><img alt="" src="'+escape(r.icon)+'"><span>'+escape(r.name)+'</span><b></b></button>').join('');
    }
    rows.forEach((row,i)=>{
      const timer=list.children[i].lastElementChild;
      if(timer.textContent!==row.text)timer.textContent=row.text;
    });
  }
  $('.at-boss').ontoggle=()=>{if($('.at-boss').open)bosses()};
  let pending=null;
  function openMap(){
      visible=true;seeking=!pending;
      if(popup&&!popupOpened){popupOpened=true;trackerCollapsed(true)}
      if(restore&&!pending){
        const view=restore;restore=null;followWorld=!!view.followWorld;focused=null;
        tab=tabs.includes(view.tab)?view.tab:'Gathering';query=view.query||'';$('.at-track-tools input').value=query;
        if(!popup)trackerCollapsed(!!view.collapsed);changeWorld(view.world,null,view);
        if(tab==='Items'&&!items)loadItems();
      }
      if(!positionTimer){pollPosition();positionTimer=setInterval(pollPosition,125)}
      if(!bossTimer)bossTimer=setInterval(()=>{
        if($('.at-boss').open||$('.at-boss').hidden)bosses();
        if(popup&&pref.follow)rememberPopupView();
      },1000);
      if(pending){const p=pending;pending=null;const id=p.worlds[pref.world]?pref.world:Number(Object.keys(p.worlds)[0]);tab='Pets';query='';$('.at-track-tools input').value='';focused=null;changeWorld(id,p)}
      else if(!world)changeWorld(pref.world);else{refresh();redraw()}
      if(pref.tracked.some(k=>k.startsWith('Items:'))&&!items)loadItems();
  }
  function stop(){$('.at-boss').open=false;showPanel(null);previewPet=null;stopZoom();closePicker();visible=false;drag=null;player=null;displayHeading=null;clearTimeout(resumeFollowTimer);resumeFollowTimer=0;clearTimeout(distanceTimer);distanceTimer=0;positionPending=false;acceptGathering(null);playerDot.hidden=true;clearInterval(positionTimer);positionTimer=0;clearInterval(bossTimer);bossTimer=0}
  return {
    open(){if(!popup)bridge?.postMessage({action:'atlas-window-status'});openMap()},
    close:stop,
    locate(p){browseMap();followWorld=false;pending=p},refresh
  };
};

/* The collection and tracker share one target phase and one native account reading. */
window.XianPetAtlas = (() => {
  'use strict';
  const genus = {intellect:['Cogni','#60a5fa'],feral:['Fera','#f87171'],nature:['Natura','#4ade80'],trans:['Varian','#c084fc'],special:['Special','#fbbf24']};
  const sources = ['Elyos','Asmodian','Abyss','Dungeons','Black Market','Other'];
  const limits = [5,25,75];
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // Phosphor Bold, licensed under MIT (see PHOSPHOR-LICENSE.txt).
  const trackerPaths = {
    "pets": "M236 108a24 24 0 1 1-24-24a24 24 0 0 1 24 24m-168 0a24 24 0 1 0-24 24a24 24 0 0 0 24-24m24-24a24 24 0 1 0-24-24a24 24 0 0 0 24 24m72 0a24 24 0 1 0-24-24a24 24 0 0 0 24 24m48 100a44 44 0 0 1-61.1 40.55a60.15 60.15 0 0 0-45.8 0A44 44 0 0 1 67 145.34a31.33 31.33 0 0 0 14.91-18.74a48 48 0 0 1 92.18 0A31.34 31.34 0 0 0 189 145.34A44 44 0 0 1 212 184m-24 0a20 20 0 0 0-10.49-17.6l-.1-.06a55.22 55.22 0 0 1-26.37-33a24 24 0 0 0-46.08 0a55.2 55.2 0 0 1-26.37 33.05l-.1.06A20 20 0 0 0 88 204a19.8 19.8 0 0 0 7.8-1.58h.13a84 84 0 0 1 64.14 0h.13A19.8 19.8 0 0 0 168 204a20 20 0 0 0 20-20",
    "traces": "M224.11 31.92a68 68 0 0 0-96.11-.05l-70.12 69.3A19.9 19.9 0 0 0 52 115.31V187l-28.48 28.51a12 12 0 0 0 17 17L69 204h71.7a19.87 19.87 0 0 0 14.15-5.86h.05l69.21-70a68.06 68.06 0 0 0 0-96.22m-79.21 17A44 44 0 0 1 210 108h-45l27.52-27.51a12 12 0 0 0-17-17L124 115V69.54ZM76 117l24-23.72V139l-24 24Zm63 63H93l48-48h45.5Z",
    "gathering": "M227.42 39.86a12 12 0 0 0-11.28-11.28c-39.6-2.33-74.59 2.34-104 13.87C84 53.48 62.31 70.58 49.39 91.9c-17.62 29.11-17.66 64.45-.45 98.19l-17.43 17.43a12 12 0 0 0 17 17l17.43-17.43c16.74 8.54 33.88 12.85 50.45 12.85a91.3 91.3 0 0 0 47.74-13.3c21.32-12.92 38.42-34.62 49.45-62.75c11.5-29.43 16.17-64.43 13.84-104.03m-75.76 146.22C131.57 198.25 108 199.17 83.94 189l84.54-84.54a12 12 0 1 0-17-17L67 172.06c-10.14-24-9.22-47.63 3-67.72c20.91-34.53 70.54-53.72 134-52.25c1.38 63.44-17.81 113.08-52.34 133.99",
    "monsters": "M216 28h-64a12 12 0 0 0-9.33 4.45L79.5 110.51l-4.66-4.65a20 20 0 0 0-28.29 0l-16.69 16.69a20 20 0 0 0 0 28.29L45 166l-21.14 21.17a20 20 0 0 0 0 28.28l16.69 16.69a20 20 0 0 0 28.28 0L90 211l15.17 15.16a20 20 0 0 0 28.29 0l16.69-16.69a20 20 0 0 0 0-28.3l-4.65-4.65l78.06-63.17A12 12 0 0 0 228 104V40a12 12 0 0 0-12-12M54.69 212.34l-11-11L62 183l11 11Zm64.61-6L49.65 136.7l11.05-11l69.65 69.65ZM204 98.27l-75.58 61.17L121 152l47.51-47.5a12 12 0 0 0-17-17L104 135l-7.45-7.44L157.73 52H204Z",
    "items": "m225.6 62.64l-88-48.17a19.91 19.91 0 0 0-19.2 0l-88 48.17A20 20 0 0 0 20 80.19v95.62a20 20 0 0 0 10.4 17.55l88 48.17a19.89 19.89 0 0 0 19.2 0l88-48.17a20 20 0 0 0 10.4-17.55V80.19a20 20 0 0 0-10.4-17.55M128 36.57L200 76l-21.43 11.73l-72-39.42Zm0 78.83L56 76l25.56-14l72 39.41ZM44 96.79l72 39.4v76.67l-72-39.42Zm96 116.07v-76.67l24-13.13V152a12 12 0 0 0 24 0v-42.08l24-13.13v76.65Z",
    "routes": "M200 164a36.07 36.07 0 0 0-33.94 24H72a28 28 0 0 1 0-56h96a44 44 0 0 0 0-88H72a12 12 0 0 0 0 24h96a20 20 0 0 1 0 40H72a52 52 0 0 0 0 104h94.06A36 36 0 1 0 200 164m0 48a12 12 0 1 1 12-12a12 12 0 0 1-12 12"
};
  const svg = key => trackerPaths[key] ? '<svg class="at-ph" aria-hidden="true" viewBox="0 0 256 256"><path d="'+trackerPaths[key]+'"/></svg>' : '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+({
    pointer:'m4 3 6 17 3-7 7-3z',follow:'M12 2v4m0 12v4M2 12h4m12 0h4M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0z',map:'m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',arrow:'m9 6 6 6-6 6',help:'M9.5 9a2.5 2.5 0 1 1 4 2c-1 .7-1.5 1-1.5 3M12 17h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',layers:'m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5'
  }[key]||'')+'"/></svg>';
  const opt=(v,t)=>'<option value="'+escape(v)+'">'+escape(t)+'</option>';
  const pic=p=>'<img class="at-portrait" alt="" loading="lazy" src="assets/atlas/'+p.icon+'.png">';
  function mount(main,sections,nav,after){
    const pages={};
    for(const [id,title] of [['pets','Pets'],['map','Map']]){
      const page=document.createElement('section');page.className='section at-page';page.id=id;pages[id]=page;main.append(page);sections.push(page);
      const a=document.createElement('a');a.href='#'+id;a.innerHTML='<span class="nav-ico"></span><span>'+title+'</span>';after.after(a);after=a;
    }
    let cfg={phase:3,genera:Object.keys(genus),sources:['Elyos'],sort:'closest',excluded:[]};
    try{Object.assign(cfg,JSON.parse(localStorage.getItem('xian-pet-goals-v1')||'{}'))}catch{}
    for(const [key,choices] of [['sources',sources],['genera',Object.keys(genus)]])cfg[key]=Array.isArray(cfg[key])?cfg[key].filter(v=>choices.includes(v)):choices.slice();
    if(!limits[cfg.phase-1])cfg.phase=3;
    if(!Array.isArray(cfg.excluded))cfg.excluded=[];
    let data,loading,collection=null,info={},active='',tracker,search='',opened=new Set(['Needed now','Collection not read']);
    const save=()=>{try{localStorage.setItem('xian-pet-goals-v1',JSON.stringify(cfg))}catch{}};
    const get=async file=>{const r=await fetch('assets/atlas/'+file+'.json');if(!r.ok)throw Error('Catalogue unavailable');return r.json()};
    const count=(v,total)=> (collection?v:'—')+'/'+total;
    function state(p){
      if(!collection)return {level:null,souls:0,left:null};
      let {level=0,souls=0}=collection.get(p.id)||{};
      while(level<3 && souls>=limits[level])souls-=limits[level++];
      return {level,souls,left:Math.max(0,limits.slice(level,cfg.phase).reduce((a,b)=>a+b,0)-souls)};
    }
    function eligible(p){return cfg.genera.includes(p.genus)&&p.sources.some(s=>cfg.sources.includes(s))&&!cfg.excluded.includes(p.id)}
    function changed(){save();if(active==='pets')render();if(active==='map')tracker?.refresh()}
    window.addEventListener('storage',e=>{
      if(e.key!=='xian-pet-goals-v1'||!e.newValue)return;
      try{Object.assign(cfg,JSON.parse(e.newValue))}catch{return}
      if(data&&active==='pets')render();else if(active==='map')tracker?.refresh();
    });
    function selectPhase(n){cfg.phase=n;changed()}
    function sortMenu(select){
      const trigger=document.createElement('button'),menu=document.createElement('div');
      trigger.type='button';trigger.className='pet-sort-trigger';
      trigger.setAttribute('aria-haspopup','menu');trigger.setAttribute('aria-expanded','false');
      menu.className='pet-sort-menu';menu.id='pet-sort-options';menu.hidden=true;
      menu.setAttribute('role','menu');menu.setAttribute('aria-label','Sort pets');
      trigger.setAttribute('aria-controls',menu.id);
      select.replaceWith(trigger);document.body.append(menu);
      function paint(){
        trigger.textContent=select.selectedOptions[0].textContent;
        trigger.setAttribute('aria-label','Sort pets · '+trigger.textContent);
        for(const b of menu.children)b.setAttribute('aria-checked',String(b.value===select.value));
      }
      function close(focus=false){
        menu.hidden=true;trigger.setAttribute('aria-expanded','false');
        if(focus)trigger.focus({preventScroll:true});
      }
      function show(){
        if(!menu.hidden)return close();
        menu.hidden=false;trigger.setAttribute('aria-expanded','true');
        const rect=trigger.getBoundingClientRect(),width=menu.offsetWidth,h=menu.offsetHeight;
        const below=innerHeight-rect.bottom-12,above=rect.top-12,flip=below<h&&above>below;
        menu.style.left=Math.max(8,Math.min(innerWidth-width-8,rect.right-width))+'px';
        menu.style.maxHeight=Math.max(40,flip?above:below)+'px';
        menu.style.top=(flip?rect.top-6-menu.offsetHeight:rect.bottom+6)+'px';
        menu.querySelector('[aria-checked=true]').focus({preventScroll:true});
      }
      for(const option of select.options){
        const b=document.createElement('button');b.type='button';b.value=option.value;b.textContent=option.textContent;
        b.setAttribute('role','menuitemradio');
        b.onclick=()=>{select.value=b.value;paint();close(true);select.dispatchEvent(new Event('change'))};
        menu.append(b);
      }
      trigger.onclick=show;
      menu.onkeydown=e=>{
        if(e.key==='Escape'){e.preventDefault();return close(true)}
        if(e.key==='Tab')return close(true);
        const buttons=[...menu.children],i=buttons.indexOf(document.activeElement);
        const next={ArrowDown:(i+1)%buttons.length,ArrowUp:(i+buttons.length-1)%buttons.length,Home:0,End:buttons.length-1}[e.key];
        if(next!=null){e.preventDefault();buttons[next].focus()}
      };
      document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!trigger.contains(e.target))close()},true);
      for(const type of ['scroll','resize','hashchange'])window.addEventListener(type,()=>{if(!menu.hidden)close()},{passive:true});
      paint();
    }
    let checkOnEntry=false;
    const petLabels={str:'Might',accuracy:'Accuracy Bonus',evasion:'Evasion Bonus',dex:'Dexterity',spmax:'Stamina',con:'Constitution',groundvehiclespeed:'Mount Ground Move Speed',agi:'Precision',critical:'Critical Hit',vehiclesprintcost:'Mount Sprint Stamina Cost Reduction Rate',criticalresist:'Critical Hit Resist',hpmax:'HP'};
    function petSummary(){
      const page=pages.pets,box=page.querySelector('.gi-owned');
      if(!collection?.size){box.textContent='Waiting for your pet collection.';return}
      const totals={},levels={},sources={},changes=[];
      for(const p of data.pets){
        // Count only learned levels. Extra souls can make a level available before it is learned.
        const level=levels[p.id]=collection.get(p.id)?.level||0;
        const tier=p.stats.find(t=>t.level===level);
        for(const s of tier?.stats||[]){
          totals[s.id]=(totals[s.id]||0)+s.value;
          sources[s.id]=genus[p.genus];
        }
      }
      const sourceLabel=pair=>pair?'<small style="--genus:'+pair[1]+'">'+escape(pair[0])+'</small>':'';
      const statText=(k,n)=>k==='vehiclesprintcost'?(n/100).toFixed(1)+'%':k==='spmax'?String(n/100):String(n);
      box.innerHTML='<h2>All Owned Effects</h2><p>All learned pets · Independent of farming filters and Genus Insight.</p><div>'+Object.entries(petLabels).map(([k,name])=>'<div><span>'+name+sourceLabel(sources[k])+'</span><b>'+statText(k,totals[k]||0)+'</b></div>').join('')+'</div>';
      if(!checkOnEntry||page.querySelector('dialog[open]'))return;
      checkOnEntry=false;
      const key='xian.pet.levels.v1.'+(info.collectionKey||'main');
      let old;
      try{old=JSON.parse(localStorage.getItem(key))}catch{}
      if(old)for(const p of data.pets){
        const prev=old[p.id]||0,next=levels[p.id];
        if(next>prev)changes.push({p,prev,next});
        levels[p.id]=Math.max(next,prev);
      }
      try{localStorage.setItem(key,JSON.stringify(levels))}catch{}
      if(changes.length)showPetGains(page,changes);
    }
    function showPetGains(page,changes){
      const dialog=page.querySelector('dialog');
      if(!changes.length||dialog.open)return;
      dialog.firstChild.innerHTML='<h2 id="pet-gains">Congratulations!</h2><p>Pet progress since your last visit</p><div class="gi-gains">'+changes.map(({p,prev,next})=>'<div>'+pic(p)+'<div><strong>'+escape(p.name)+'</strong><span>'+ (prev?'Lv. '+prev:'New')+' → <b>Lv. '+next+'</b></span><i role="progressbar" aria-label="'+escape(p.name)+'" aria-valuenow="'+next+'" aria-valuemin="0" aria-valuemax="3"><i style="--from:'+prev/3+';--to:'+next/3+'"></i></i></div></div>').join('')+'</div>';
      dialog.setAttribute('aria-labelledby','pet-gains');
      dialog.addEventListener('close',()=>dialog.removeAttribute('aria-labelledby'),{once:true});
      dialog.showModal();
    }
    function petTabs(page){
      const tabs=page.querySelector('.gi-pet-tabs'),tools=document.createElement('div'),toggle=document.createElement('button');
      tools.className='gi-pet-actions';toggle.type='button';toggle.className='btn at-filter-toggle';toggle.textContent='Filters';
      page.querySelector('.at-filters').id='at-pet-filters';
      toggle.setAttribute('aria-controls','at-pet-filters');toggle.setAttribute('aria-expanded','false');
      toggle.onclick=()=>toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded')!=='true'));
      tabs.before(tools);tools.append(tabs,toggle);
      // Keep the filters directly below the tab bar, including at larger text and zoom settings.
      new ResizeObserver(()=>{
        if(tools.offsetHeight)page.style.setProperty('--pet-nav-height',tools.offsetHeight+'px');
      }).observe(tools);
      tabs.onclick=e=>{
        const target=e.target.closest('button');if(!target)return;
        window.XianMobile?.startTab(tools);
        const last=tabs.querySelector('[aria-pressed=true]'),dx=last.offsetLeft-target.offsetLeft;
        last.setAttribute('aria-pressed','false');target.setAttribute('aria-pressed','true');
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)target.animate([{transform:'translateX('+dx+'px) scaleX('+last.offsetWidth/target.offsetWidth+')'},{transform:'none'}],{pseudoElement:'::after',duration:220,easing:'ease-out'});
        page.classList.toggle('gi-effects-tab',target===tabs.lastElementChild);
      };
    }


    function setup(){
      const page=pages.pets;
      page.innerHTML='<header class="at-header"><div><h1>Pets</h1><p>Your pet levels, souls and farming locations.</p></div><div class="at-header-actions"><span class="at-status"></span><button type="button" class="btn" data-help aria-label="How it works">'+svg('help')+'</button><a class="btn at-primary" href="#map">'+svg('map')+' Open the map</a></div></header><div class="gi-pet-tabs"><button class="btn" aria-pressed="true">Pets</button><button class="btn" aria-pressed="false">All Owned Effects</button></div><div class="gi-owned"></div><div class="at-columns"><aside class="at-filters"></aside><div class="at-content"><div class="at-list-toolbar"><div class="at-summary"></div><div class="at-tools"><input type="search" placeholder="Search pets or monsters" aria-label="Search pets or monsters"><select aria-label="Sort pets">'+[['closest','Closest to done'],['level','Monster level'],['spawns','Most spawns'],['name','Name']].map(x=>opt(...x)).join('')+'</select></div></div><div class="at-table"></div></div></div><dialog class="at-dialog"><div></div><button class="btn" autofocus>Close</button></dialog>';
      petTabs(page);
      const dialog=page.querySelector('dialog');dialog.querySelector('button').onclick=()=>dialog.close();
      const show=html=>{dialog.firstChild.innerHTML=html;dialog.showModal()};
      page.querySelector('[data-help]').onclick=()=>show('<h2>How it works</h2><p>Choose a target level and the sources you farm. Unlocking a pet takes 5 souls, followed by 25 for level 2 and 75 for level 3. Progress includes souls already collected.</p><p>The collection syncs from your paired Windows app. Select a pet for its monsters or use the map button to track its spawns.</p>');
      page.querySelector('input').oninput=e=>{search=e.target.value.toLowerCase().trim();table()};
      page.querySelector('select').value=cfg.sort;if(!page.querySelector('select').value)page.querySelector('select').value=cfg.sort='closest';page.querySelector('select').onchange=e=>{cfg.sort=e.target.value;changed()};
      if(mobile)sortMenu(page.querySelector('select'));
      page.onclick=e=>{
        const b=e.target.closest('[data-phase],[data-genus],[data-source],[data-reset],[data-pet-map],[data-pet],[data-exclude]');if(!b)return;
        if(b.hasAttribute('data-phase'))return selectPhase(+b.dataset.phase);
        for(const [attr,key] of [['genus','genera'],['source','sources']])if(b.dataset[attr]){const v=b.dataset[attr];cfg[key]=cfg[key].includes(v)?cfg[key].filter(x=>x!==v):[...cfg[key],v];return changed()}
        if(b.hasAttribute('data-reset')){cfg.sources=['Elyos'];return changed()}
        const p=data.pets.find(p=>p.id===Number(b.dataset.petMap||b.dataset.pet||b.dataset.exclude));if(!p)return;
        if(b.dataset.petMap){tracker.locate(p);location.hash='map';return}
        if(b.dataset.exclude){cfg.excluded=cfg.excluded.includes(p.id)?cfg.excluded.filter(id=>id!==p.id):[...cfg.excluded,p.id];dialog.close();return changed()}
        show('<header>'+pic(p)+'<h2>'+escape(p.name)+'</h2></header><b style="color:'+genus[p.genus][1]+'">'+genus[p.genus][0]+'</b><p>'+escape(p.where.join(' · ')||'Other')+'</p>'+p.monsters.map(m=>'<p>'+escape(m.name)+' · Lv. '+m.level+'</p>').join('')+p.stats.map(t=>'<p><b>Lv. '+t.level+'</b> · '+t.stats.map(s=>escape(s.id)+' +'+escape(s.value)).join(' · ')+'</p>').join('')+'<button class="btn" data-exclude="'+p.id+'">'+(cfg.excluded.includes(p.id)?'Include in farming':'Leave out of farming')+'</button>');
      };
      page.querySelector('.at-table').addEventListener('toggle',e=>{if(e.target.tagName==='DETAILS'){if(e.target.open)opened.add(e.target.dataset.group);else opened.delete(e.target.dataset.group)}},true);
      tracker=window.XianAtlasMap(pages.map,{data,cfg,get,genus,state,pic,opt,svg,escape,selectPhase,save,hasReading:()=>!!collection});
    }
    let marketOnly=false;
    function table(){
      const candidates=data.pets.filter(p=>(!marketOnly||p.shop&&collection&&state(p).level===0)&&p.search.includes(search));
      const groups=new Map();
      for(const p of candidates){
        const s=state(p),g=!marketOnly&&!eligible(p)?'Not farmed':!collection?'Collection not read':s.level>=cfg.phase?'Done for this phase':'Needed now';
        if(!groups.has(g))groups.set(g,[]);groups.get(g).push({p,s});
      }
      const sort=(a,b)=> (cfg.sort==='closest'?a.s.left-b.s.left:cfg.sort==='spawns'?b.p.spawns-a.p.spawns:cfg.sort==='level'?a.p.low-b.p.low:0)||a.p.name.localeCompare(b.p.name);
      const row=({p,s})=>'<div class="at-row" style="--genus:'+genus[p.genus][1]+'"><button class="at-name" data-pet="'+p.id+'">'+pic(p)+'<span><strong>'+escape(p.name)+'</strong><small>● '+genus[p.genus][0]+'</small></span></button><span>'+(s.level===null?'—':'Lv. '+s.level)+'</span><span class="at-souls">'+(s.level===null?'—':s.level===3?'<em>Max level</em>':'<b>'+s.souls+'</b> / '+limits[s.level]+' <progress max="'+limits[s.level]+'" value="'+s.souls+'"></progress>')+'</span><span class="at-mon">'+escape(p.monsters[0]?.name||'—')+(p.monsters[0]?' · Lv. '+p.monsters[0].level:'')+'</span><span class="at-where">'+escape(p.where.join(', ')||'Other')+'</span>'+(Object.keys(p.worlds).length?'<button class="at-icon" data-pet-map="'+p.id+'" aria-label="Show '+escape(p.name)+' on map">'+svg('map')+'</button>':'<span></span>')+'</div>';
      pages.pets.querySelector('.at-table').innerHTML='<div class="at-row at-labels"><span>Pet</span><span>Level</span><span>Souls</span><span class="at-mon">Monster</span><span class="at-where">Where</span></div>'+['Needed now','Collection not read','Done for this phase','Not farmed'].filter(g=>groups.has(g)).map(g=>{const pets=groups.get(g);return '<details data-group="'+g+'" '+(opened.has(g)?'open':'')+'><summary>'+escape(g)+' <small>'+pets.length+' pets'+(g==='Needed now'?' · '+pets.reduce((sum,r)=>sum+r.s.left,0)+' souls':'')+'</small></summary>'+pets.sort(sort).map(row).join('')+'</details>'}).join('')+(!candidates.length?'<p>No matching pets.</p>':'');
    }
    // The phone consumes the private collection, never the public armory's equipped pet.
    function readPhonePets(){
      const pets=window.XianContent?.profile()?.pets;
      if(pets?.at===info.at)return;
      info=pets||{};
      collection=pets?new Map(pets.entries.map(x=>[x.id,x])):null;
      if(data&&active==='pets')render();
      if(active==='map')tracker?.refresh();
    }
    const mobile=document.documentElement.hasAttribute('data-mobile-app');
    if(mobile){readPhonePets();window.addEventListener('xian-private-roster',readPhonePets)}
    let expanded='';
    function foldFilters(owned){
      const panel=pages.pets.querySelector('.at-filters');
      for(const heading of [...panel.querySelectorAll('h3')]){
        const title=heading.firstChild.textContent.trim();
        const group=document.createElement('details'),summary=document.createElement('summary'),body=document.createElement('div'),countLabel=document.createElement('span');
        group.className='pet-section';group.open=expanded===title;
        summary.append(title,countLabel);group.append(summary,body);
        const reset=heading.querySelector('button');if(reset)body.append(reset);
        while(heading.nextElementSibling&&!heading.nextElementSibling.matches('h3'))body.append(heading.nextElementSibling);
        const selected=[...body.querySelectorAll('button[aria-pressed=true] span')];
        countLabel.textContent=title==='Collection'?count(owned,data.pets.length):selected.length===1?selected[0].textContent:
          selected.length===body.querySelectorAll('button[aria-pressed]').length?'All':selected.length+' selected';
        heading.replaceWith(group);
        group.ontoggle=()=>{
          if(!group.isConnected)return;
          if(!group.open){if(expanded===title)expanded='';return}
          expanded=title;
          for(const other of panel.querySelectorAll('details[open]'))if(other!==group)other.open=false;
        };
      }
      if(!collection)marketOnly=false;
      if(collection){
        const missing=data.pets.filter(p=>p.shop&&state(p).level===0).length;
        const toggle=document.createElement('button');toggle.type='button';toggle.className='pet-missing';
        toggle.textContent='Black Market · '+missing+' unowned';
        toggle.setAttribute('aria-pressed',String(marketOnly));
        toggle.onclick=()=>{
          marketOnly=!marketOnly;
          if(marketOnly)opened.add('Needed now');
          toggle.setAttribute('aria-pressed',String(marketOnly));table();
        };
        panel.append(toggle);
      }
      const status=pages.pets.querySelector('.at-status');
      status.classList.toggle('has-reading',!!collection);
      status.textContent=collection?'Saved · '+new Date(info.at).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):
        document.documentElement.classList.contains('mobile-pc-linked')?'No PC reading yet':'PC not linked';
      if(!collection)pages.pets.querySelector('.at-goal-label span').remove();
    }
    function render(){
      if(!data)return;
      const selected=data.pets.filter(eligible),done=n=>selected.filter(p=>collection&&state(p).level>=n).length;
      const owned=data.pets.filter(p=>state(p).level>0).length;
      const filter=(key,value,label,checked,detail='',color='#65b9f4')=>'<button data-'+key+'="'+escape(value)+'" aria-pressed="'+checked+'" style="--genus:'+color+'"><i class="at-filter-mark" aria-hidden="true"></i><span>'+label+'</span><small>'+detail+'</small></button>';
      pages.pets.querySelector('.at-status').textContent=collection?(info.saved?'Saved account':'Account · '+(info.character||'last reading'))+' · '+new Date(info.at).toLocaleString():'Awaiting pet collection';
      const next=[5,10,20,30,40,...Array.from({length:17},(_,i)=>50+i*10)].find(n=>n>owned);
      pages.pets.querySelector('.at-filters').innerHTML='<h3>Phase</h3>'+limits.map((_,i)=>filter('phase',i+1,'Lv. '+(i+1),cfg.phase===i+1,count(done(i+1),selected.length))).join('')+'<h3>Genus insight</h3>'+Object.entries(genus).map(([k,[n,c]])=>{const a=data.pets.filter(p=>p.genus===k);return filter('genus',k,n,cfg.genera.includes(k),count(a.filter(p=>state(p).level>0).length,a.length),c)}).join('')+'<h3>Sources <button class="at-reset" data-reset>Reset</button></h3>'+sources.map(s=>filter('source',s,s,cfg.sources.includes(s))).join('')+'<h3>Collection</h3><p>Collected <b>'+count(owned,data.pets.length)+'</b></p>'+(collection&&next?'<p>'+ (next%50?'100 soul crystals':'10 candies')+' <b>at '+next+' pets</b></p>':'');
      const complete=done(cfg.phase);
      pages.pets.querySelector('.at-summary').innerHTML=svg('pets')+'<div><div class="at-goal-label"><b>Every pet to Lv. '+cfg.phase+'</b><span>'+(collection?(selected.length-complete)+' pets needed · '+selected.reduce((n,p)=>n+state(p).left,0)+' souls':'')+'</span></div><div class="at-goal-progress"><progress aria-label="Pet collection progress" value="'+complete+'" max="'+(selected.length||1)+'"></progress><small>'+count(complete,selected.length)+'</small></div></div>';
      if(mobile)foldFilters(owned);
      table();petSummary();
    }
    function open(id){
      const previous=active;active=id;
      if(previous!==id){
        checkOnEntry=id==='pets';
        if(!checkOnEntry)pages.pets.querySelector('dialog[open]')?.close();
      }
      if(id!=='map')tracker?.close();if(!['pets','map'].includes(id))return;
      if(previous!==id)window.chrome?.webview?.postMessage({action:'atlas-pets'});
      if(data){if(id==='pets')render();else tracker.open();return}
      if(loading)return;
      pages[id].textContent='Loading catalogue…';
      loading=get('index').then(c=>{
        const worlds=new Map(c.worlds.map(w=>[w.id,w]));
        for(const p of c.pets){
          const maps=Object.keys(p.worlds).map(id=>worlds.get(+id)).filter(Boolean);
          p.where=maps.map(w=>w.name);if(p.shop)p.where.push('Black Market');
          p.sources=[...new Set(maps.map(w=>({elyos:'Elyos',asmodians:'Asmodian',abyss:'Abyss'}[w.group]||(w.group.includes('dungeons')?'Dungeons':'Other'))))];
          if(p.shop)p.sources.push('Black Market');if(!p.sources.length)p.sources.push('Other');
          p.search=[p.name,...p.monsters.map(m=>m.name)].join(' ').toLowerCase();p.low=Math.min(...p.monsters.map(m=>m.level));p.spawns=Object.values(p.worlds).reduce((a,b)=>a+b,0);
        }
        data=c;setup();open(active);
      }).catch(()=>{for(const page of Object.values(pages)){page.textContent='Catalogue unavailable. ';const b=document.createElement('button');b.className='btn';b.textContent='Retry';b.onclick=()=>open(active);page.append(b)}}).finally(()=>loading=null);
    }
    window.chrome?.webview?.addEventListener('message',e=>{if(e.data?.type!=='atlas-pets')return;info=e.data;collection=Array.isArray(info.entries)?new Map(info.entries.map(x=>[x.id,x])):null;if(active==='pets'&&tracker)render();if(active==='map')tracker?.refresh()});
    return {open};
  }
  return {mount};
})();

/* Home and Dungeons read the existing Windows encounter history only. No live meter sampling. */
(()=>{
 'use strict';
 // The current roster and profile reader are scoped to Bakarma. Legacy records
 // without an owner or a server cannot be attributed using a party name alone.
 // Difficulty is not saved with a fight. The party's total damage to a defeated boss
 // follows its health, so a clear step in that total separates different versions.
 function sameBoss(samples){
  const sets=[];
  for(const sample of [...samples].sort((a,b)=>a.total-b.total)){
   const set=sets.at(-1);
   if(set&&sample.total<=set.at(-1).total*1.15)set.push(sample);else sets.push([sample]);
  }
  return sets;
 }
 function performanceGroups(records,name,server=1316){
  if(!Array.isArray(records)||typeof name!=='string'||!name.trim())return [];
  const groups=new Map(),seen=new Set();
  for(const row of records.slice(0,250)){
   if(!row||row.character!==name||row.serverId!==server||typeof row.id!=='string'||!row.id||seen.has(row.id))continue;
   if(typeof row.target!=='string'||!row.target.trim()||typeof row.dummy!=='boolean'||!Array.isArray(row.members))continue;
   const at=typeof row.started==='string'?Date.parse(row.started):NaN,seconds=row.seconds;
   if(!Number.isFinite(at)||!Number.isSafeInteger(seconds)||seconds<=0)continue;
   const owners=row.members.filter(m=>m?.name===name);
   if(owners.length!==1||!Number.isSafeInteger(owners[0].damage)||owners[0].damage<=0)continue;
   const timed=row.dummy&&row.endReason==='Timed test';
   if(timed&&(row.members.length!==1||![30,60,90].includes(seconds)))continue;
   if(!row.dummy&&row.endReason!=='Defeated')continue;
   if(row.dummy&&!timed&&row.endReason)continue;
   seen.add(row.id);
   const kind=timed?'timed':row.dummy?'practice':'boss';
   const key=JSON.stringify([kind,row.target,timed?seconds:null]);
   if(!groups.has(key))groups.set(key,{key,kind,target:row.target,samples:[]});
   groups.get(key).samples.push({at,seconds,dps:owners[0].damage/seconds,
    total:row.members.reduce((sum,m)=>sum+(Number.isSafeInteger(m?.damage)&&m.damage>0?m.damage:0),0),
    build:timed&&typeof row.buildName==='string'?row.buildName:''});
  }
  return [...groups.values()].flatMap(group=>{
   group.samples.sort((a,b)=>a.at-b.at);
   if(group.kind!=='boss')return [group];
   const newest=group.samples.at(-1),sets=sameBoss(group.samples);
   return sets.map(set=>{
    set.sort((a,b)=>a.at-b.at);
    // The newest version keeps the plain key, so a chosen boss stays chosen.
    return {...group,samples:set,versions:sets.length,
     key:set.includes(newest)?group.key:JSON.stringify([group.kind,group.target,set[0].at])};
   });
  }).map(group=>{
   // Free practice has no fixed length, so only its latest attempt is shown.
   const samples=group.kind==='practice'?group.samples.slice(-1):group.samples;
   const latest=samples.at(-1),last=samples.at(-2);
   return {...group,savedCount:group.samples.length,samples,latest,
    mean:last?samples.reduce((sum,s)=>sum+s.dps,0)/samples.length:null,
    best:last?Math.max(...samples.map(s=>s.dps)):null,
    change:last?(latest.dps/last.dps-1)*100:null};
  }).sort((a,b)=>b.latest.at-a.latest.at);
 }
 // The bosses of one dungeon in fight order. A fight belongs to the current run until
 // that boss returns, the final boss has fallen or half an hour has passed.
 // The difficulty is not saved, so a run never claims one.
 function dungeonRuns(records,name,bosses,server=1316){
  if(!Array.isArray(records)||!Array.isArray(bosses)||typeof name!=='string'||!name)return [];
  const place=target=>typeof target==='string'?bosses.findIndex(b=>b===target||!b.includes(' ')&&target.split(' ').includes(b)):-1;
  const seen=new Set(),fights=[];
  for(const row of records.slice(0,250)){
   if(!row||row.dummy!==false||row.character!==name||row.serverId!==server||row.endReason!=='Defeated'||!row.id||seen.has(row.id)||!Array.isArray(row.members))continue;
   const boss=place(row.target),at=typeof row.started==='string'?Date.parse(row.started):NaN;
   if(boss<0||!Number.isFinite(at)||!Number.isSafeInteger(row.seconds)||row.seconds<=0)continue;
   const own=row.members.filter(m=>m?.name===name),amount=n=>Number.isSafeInteger(n)&&n>0?n:0;
   if(own.length>1)continue;
   seen.add(row.id);
   fights.push({boss,at,seconds:row.seconds,damage:amount(own[0]?.damage),total:row.members.reduce((sum,m)=>sum+amount(m?.damage),0)});
  }
  const runs=[];let run=null;
  for(const f of fights.sort((a,b)=>a.at-b.at)){
   if(!run||run.fights.some(x=>x.boss===f.boss)||run.fights.at(-1).boss===bosses.length-1||f.at-run.fights.at(-1).at>18e5)
    runs.push(run={at:f.at,fights:[]});
   run.fights.push(f);
  }
  // Without own damage there is nothing to compare. A boss without it stays listed inside its run.
  return runs.map(r=>{
   const own=r.fights.filter(f=>f.damage),damage=own.reduce((n,f)=>n+f.damage,0),seconds=own.reduce((n,f)=>n+f.seconds,0);
   return {...r,damage,seconds,dps:seconds?damage/seconds:0};
  }).filter(r=>r.dps>0);
 }
 // One horizontal step per completed attempt. Cubic Hermite tangents use
 // the harmonic mean of neighbouring slopes and flatten at turns, ties and
 // the two ends. Controls remain inside each pair of real measurements.
 function performancePlot(samples){
  if(!Array.isArray(samples)||samples.length<2)return null;
  const shown=samples.slice(-8);
  if(shown.some(s=>!Number.isFinite(s?.dps)||s.dps<=0))return null;
  const values=shown.map(s=>s.dps),lo=Math.min(...values),hi=Math.max(...values);
  // Give peaks room and keep a near-constant series from filling the chart.
  const pad=Math.max((hi-lo)*.22,hi*.06),lower=Math.max(0,lo-pad),upper=hi+pad;
  const left=108,right=692,top=21,bottom=162,step=(right-left)/(shown.length-1);
  const ticks=Array.from({length:4},(_,i)=>({
   y:top+(bottom-top)*i/3,value:lower+(upper-lower)*(3-i)/3
  }));
  const points=shown.map((sample,i)=>({
   x:left+step*i,y:bottom-(bottom-top)*(sample.dps-lower)/(upper-lower),
   sample,index:samples.length-shown.length+i+1
  }));
  const slopes=points.map(({y},i)=>{
   if(!i||i===points.length-1)return 0;
   const before=y-points[i-1].y,after=points[i+1].y-y;
   return before*after>0?2*before*after/(before+after):0;
  });
  let line='M'+left+' '+points[0].y;
  for(let i=1;i<points.length;i++){
   const from=points[i-1],to=points[i];
   line+='C'+[from.x+step/3,from.y+slopes[i-1]/3,to.x-step/3,to.y-slopes[i]/3,to.x,to.y].join(' ');
  }
  return {left,right,bottom,ticks,points,line};
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={performanceGroups,performancePlot,dungeonRuns};return}

 const el=(tag,cls,text)=>{
  const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;
 };
 const svg=(tag,attrs)=>{
  const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [key,value] of Object.entries(attrs))n.setAttribute(key,value);
  return n;
 };
 const glyph=path=>{
  const mark=svg('svg',{viewBox:'0 0 24 24','aria-hidden':'true',class:'ecp-glyph'});
  mark.append(svg('path',{d:path}));return mark;
 };
 const fmt=new Intl.NumberFormat('en-US',{maximumFractionDigits:0});
 const axis=new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1});
 const date=new Intl.DateTimeFormat(undefined,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
 const chartPath='M3 4v16h18M6 14l5-5 4 3 6-7m-5 0h5v5';
 // Two charts can be on screen in different pages, each with its own gradient.
 function chart({left,right,bottom,ticks,points,line},fillId='ecp-fill',picked=0){
  const graph=svg('svg',{viewBox:'0 0 735 238',role:'img',class:'ecp-plot',
   'aria-label':'Personal DPS, oldest to newest. '+points.map(p=>'#'+p.index+' '+fmt.format(p.sample.dps)).join(', ')});
  const defs=svg('defs',{}),fill=svg('linearGradient',{id:fillId,x1:'0',x2:'0',y1:'0',y2:'1'});
  for(const [offset,opacity] of [[0,.44],[.48,.24],[1,0]])fill.append(svg('stop',{offset,'stop-color':'currentColor','stop-opacity':opacity}));
  defs.append(fill);graph.append(defs);
  for(const {y,value} of ticks){
   const amount=svg('text',{x:23,y:y+5,class:'ecp-axis'});
   amount.textContent=axis.format(value).replace('K','k');
   graph.append(amount,svg('path',{d:'M95 '+y+'H704',class:'ecp-grid'}));
  }
  graph.append(svg('path',{d:line+'V'+bottom+'H'+left+'Z',fill:'url(#'+fillId+')'}),svg('path',{d:line,class:'ecp-trace'}));
  points.forEach(({x:cx,y:cy,sample,index})=>{
   const node=svg('g',{class:'ecp-point'+(index===picked?' ecp-picked':''),'data-index':index}),title=svg('title',{});
   title.textContent=[date.format(sample.at),fmt.format(sample.dps)+' DPS',sample.build].filter(Boolean).join(' · ');
   const label=svg('text',{x:cx,y:198,'text-anchor':'middle'});
   label.textContent='#'+index;
   node.append(title,svg('circle',{cx,cy,r:11,class:'ecp-halo'}),svg('circle',{cx,cy,r:5.7,class:'ecp-dot'}),
    svg('circle',{cx,cy,r:16,fill:'transparent'}),label);
   graph.append(node);
  });
  return graph;
 }
 const setup='In Combat Meter, choose Target Dummies. Complete two solo tests on the same dummy with the same timer (30, 60 or 90 s).';
 const attemptsOf=({kind,savedCount:n})=>n+' '+(kind==='boss'?(n===1?'victory':'victories'):
  kind==='timed'?(n===1?'test':'tests'):(n===1?'pull':'pulls'));
 function body(group,picker,trend){
  const panel=el('div','ecp-results');
  const {kind,latest,samples,mean,best,change}=group;
  const score=el('div','ecp-score');
  score.append(el('strong','',fmt.format(latest.dps)),el('span','','DPS'));
  const info=[date.format(latest.at),latest.seconds+' s',latest.build];
  const noun=kind==='boss'?'victory':'test';
  if(change!=null){
   const rounded=Number(change.toFixed(1)),sign=Math.sign(rounded);
   const delta=el('small','ecp-change');
   delta.dataset.sign=String(sign);
   if(sign)delta.append(glyph(sign>0?'M5 19 19 5M6 5h13v13':'M5 5l14 14m0-13v13H6'));
   delta.append(el('span','',Math.abs(rounded).toFixed(1)+'% vs prior'));
   delta.setAttribute('aria-label',(sign>0?'Up ':sign<0?'Down ':'')+Math.abs(rounded).toFixed(1)+'% vs previous matching '+noun);
   delta.title='Previous matching '+noun+' · '+fmt.format(samples.at(-2).dps)+' DPS';
   score.append(delta);
   info.push('Avg '+fmt.format(mean)+' DPS','Best '+fmt.format(best)+' DPS','All '+samples.length+' matching saved '+(kind==='boss'?'victories':'tests'));
  }
  score.title=info.filter(Boolean).join(' · ');
  score.setAttribute('aria-description',score.title);
  const target=el('div','ecp-target'),label=el('span','ecp-name',group.target);
  const attempts=attemptsOf(group);
  const description=[group.target,kind==='timed'?latest.seconds+' s solo':kind==='boss'?'Party damage '+axis.format(latest.total):'Free practice',attempts].join(' · ');
  target.append(label);
  if(kind==='timed')target.append(el('span','ecp-duration',latest.seconds+' s solo'));
  target.append(el('span','ecp-count',attempts));
  target.title=description;
  if(picker){
   picker.title=description;
   target.append(picker,glyph('m6 9 6 6 6-6'));
  }
  panel.append(score,target);
  const plot=performancePlot(samples);
  if(plot)panel.append(chart(plot));
  else{
   const reason=kind==='timed'?'One timed test saved.':kind==='boss'?(group.versions>1?'One victory with this total damage.':'One victory saved.'):
    'Free practice has no fixed timer.';
   const action=trend?'Choose a series marked “Trend” from the target list above.':
    kind==='boss'?'Defeat this boss again to see your trend.':
    kind==='timed'?'Repeat this '+latest.seconds+' s solo test on the same dummy to see your trend.':setup;
   panel.append(el('p','ecp-note',reason+' '+action));
  }
  return panel;
 }

 let host=null,name='',records=[],revision=-1,announced=-1,selected='',painted='',requested=false;
 const visible=()=>host?.isConnected&&!document.hidden&&document.documentElement.hasAttribute('data-eclipse-nav')&&
  !document.querySelector('main>.hero')?.classList.contains('desktop-page-hidden');
 function paint(){
  if(!visible())return;
  const signature=JSON.stringify([name,revision]);
  if(painted===signature&&host.firstChild)return;
  painted=signature;
  const card=el('section','ecp-card'),head=el('header','ecp-head'),title=el('strong','','Combat performance');
  title.prepend(glyph(chartPath));
  const details=el('a','','Details');
  details.href='#combat-meter';details.setAttribute('aria-label','Open Combat Meter and encounter history');
  details.append(glyph('m9 6 6 6-6 6'));head.append(title,details);
  details.addEventListener('click',()=>requestAnimationFrame(()=>{
   if(location.hash==='#combat-meter')document.querySelector('#combat-meter .cm-history')?.scrollIntoView({block:'start'});
  }));
  card.append(head);
  const groups=performanceGroups(records,name);
  if(groups.length){
   const select=el('select','ecp-picker');select.setAttribute('aria-label','Saved target and test duration');
   // History is newest first. Prefer the latest comparable series over an
   // isolated fight, without overriding an explicit choice on this visit.
   // Three or more attempts say more than a single step between two.
   const trend=groups.find(g=>g.samples.length>2)||groups.find(g=>g.samples.length>1);
   const chosen=groups.find(g=>g.key===selected);
   if(!chosen)selected='';
   const current=chosen||trend||groups[0];
   // Targets with a chart first, each part still newest first.
   for(const g of [...groups.filter(g=>g.samples.length>1),...groups.filter(g=>g.samples.length<2)]){
    const type=g.kind==='timed'?g.latest.seconds+' s solo':g.kind==='boss'?attemptsOf(g)+(g.versions>1?' · '+axis.format(g.latest.total)+' damage':''):'Free practice';
    const marker=g.samples.length>1?'Trend · ':'';
    const option=el('option',marker?'ecp-trend':'',marker+g.target+' · '+type);option.value=g.key;select.append(option);
   }
   select.value=current.key;
   let panel=body(current,groups.length>1?select:null,trend);card.append(panel);
   select.onchange=()=>{
    const next=groups.find(g=>g.key===select.value);
    if(!next)return;
    const focused=document.activeElement===select;
    selected=next.key;
    const updated=body(next,select,trend);panel.replaceWith(updated);panel=updated;
    if(focused)select.focus({preventScroll:true});
   };
  }else{
   const empty=el('div','ecp-empty');
   empty.append(glyph('M2 12h5l3-8 4 16 3-8h5'));
   const copy=el('div');
   copy.append(el('b','',revision<0?'Reading encounter history…':'No saved damage for '+name),
    el('p','ecp-note',revision<0?'':'Defeat the same boss twice, or use a training dummy. '+setup));
   empty.append(copy);card.append(empty);
  }
  host.replaceChildren(card);
 }
 // One dungeon at a time on Character → Dungeons. The page owns the host and the choice.
 let board=null,boardPaint='',boardRun=0,boardBoss=-1;
 const boardVisible=()=>board?.host.isConnected&&!document.hidden&&location.hash==='#character';
 const clock=seconds=>{const m=Math.floor(seconds/60);return (m?m+'m ':'')+seconds%60+'s'};
 function dungeon(target,data){
  if(!target)return;
  const same=board&&board.host===target&&board.name===data.name&&board.title===data.title;
  if(!same){boardRun=0;boardBoss=-1;boardPaint=''}
  board={host:target,...data};
  if(!boardVisible())return;
  paintBoard();
  if(!requested)readHistory();
 }
 function paintBoard(focus=''){
  if(!boardVisible())return;
  const {host,name,title,bosses}=board,signature=JSON.stringify([name,title,revision,boardRun,boardBoss]);
  if(boardPaint===signature&&host.firstChild)return;
  boardPaint=signature;
  const runs=dungeonRuns(records,name,bosses.map(b=>b.name));
  const head=el('div','dg-heading'),heading=el('b','','Combat performance');heading.prepend(glyph(chartPath));
  head.append(heading,el('span','',title+(runs.length?' · '+runs.length+(runs.length===1?' run':' runs'):'')));
  if(!runs.length){
   const empty=el('p','',revision<0?'Your runs come from XIAN Companion on your PC.':'No saved '+title+' run for '+name+' yet. Every boss you defeat while Companion reads the game is added here.');
   host.replaceChildren(head,empty);return;
  }
  // Every run keeps its own number, also when only one boss is compared.
  const value=run=>{
   if(boardBoss<0)return {dps:run.dps,seconds:run.seconds};
   const f=run.fights.find(f=>f.boss===boardBoss&&f.damage);return f?{dps:f.damage/f.seconds,seconds:f.seconds}:null;
  };
  const list=runs.map((run,i)=>({run,no:i+1,at:run.at,...value(run)})).filter(x=>x.dps>0);
  const picker=el('select','dg-perf-boss');picker.setAttribute('aria-label','Compare the whole run or one boss');
  picker.append(new Option('Whole run',-1),...bosses.map((b,i)=>new Option(b.name,i)));picker.value=String(boardBoss);
  picker.onchange=()=>{boardBoss=Number(picker.value);paintBoard('.dg-perf-boss')};
  head.append(picker);
  const main=el('div','dg-perf-main'),side=el('div','dg-perf-runs');
  const at=Math.max(0,list.findIndex(x=>x.no===boardRun)),chosen=boardRun&&list.some(x=>x.no===boardRun)?list[at]:list.at(-1);
  if(!chosen){
   main.append(el('p','','No own damage saved for '+bosses[boardBoss].name+' yet.'));
   host.replaceChildren(head,main);if(focus)host.querySelector(focus)?.focus({preventScroll:true});return;
  }
  const index=list.indexOf(chosen),prior=list[index-1],best=Math.max(...list.map(x=>x.dps));
  const score=el('div','ecp-score');score.append(el('strong','',fmt.format(chosen.dps)),el('span','','DPS'));
  if(prior){
   const change=Number(((chosen.dps/prior.dps-1)*100).toFixed(1)),sign=Math.sign(change),delta=el('small','ecp-change');delta.dataset.sign=String(sign);
   if(sign)delta.append(glyph(sign>0?'M5 19 19 5M6 5h13v13':'M5 5l14 14m0-13v13H6'));
   delta.append(el('span','',Math.abs(change).toFixed(1)+'% vs run #'+prior.no));score.append(delta);
  }
  if(list.length>1&&chosen.dps===best)score.append(el('small','dg-perf-best','Best'));
  main.append(score,el('p','dg-perf-when','Run #'+chosen.no+' · '+date.format(chosen.at)+' · '+clock(chosen.seconds)+' in combat'));
  // Keep the chosen run inside the eight points of the chart.
  const end=index>=list.length-8?list.length:Math.min(list.length,Math.max(8,index+4)),plot=performancePlot(list.slice(0,end));
  if(plot){
   plot.points.forEach(p=>{p.index=p.sample.no});
   const graph=chart(plot,'ecp-fill-dungeon',chosen.no);
   graph.onclick=e=>{const p=e.target.closest?.('.ecp-point');if(p){boardRun=Number(p.dataset.index);paintBoard()}};
   main.append(graph);
  }else main.append(el('p','','One run saved. Clear '+title+' again to see your trend.'));
  const rows=el('div','dg-perf-bosses');
  bosses.forEach((b,i)=>{
   const f=chosen.run.fights.find(f=>f.boss===i),row=el('div',f?.damage?'':'dg-none'),photo=el('i','dg-perf-photo'),text=el('span','',b.name),info=el('small');
   photo.setAttribute('aria-hidden','true');photo.style.backgroundImage='url("assets/guides/'+b.art+'.webp")';
   info.textContent=!f?'Not recorded':f.damage?clock(f.seconds)+(f.total>f.damage?' · '+Math.round(100*f.damage/f.total)+'% of the party':' · Solo'):'No own damage';
   if(f?.damage)text.append(el('b','',fmt.format(f.damage/f.seconds)+' DPS'));
   text.append(info);row.append(photo,text);rows.append(row);
  });
  main.append(rows);
  const names=el('div','dg-perf-list');names.setAttribute('role','group');names.setAttribute('aria-label','Choose a saved run');
  for(const x of [...list].reverse()){
   const b=el('button',x===chosen?'dg-on':''),bar=el('i'),text=el('span','','#'+x.no);
   b.type='button';b.dataset.run=x.no;b.setAttribute('aria-pressed',String(x===chosen));
   text.append(el('small','',date.format(x.at)));bar.style.width=Math.max(4,100*x.dps/best)+'%';
   b.append(text,el('small','dg-perf-count',x.run.fights.length+' of '+bosses.length+' bosses'),el('b','',fmt.format(x.dps)),bar);
   b.onclick=()=>{boardRun=x.no;paintBoard('[data-run="'+x.no+'"]')};names.append(b);
  }
  side.append(names);
  const scroll=host.querySelector('.dg-perf-list')?.scrollTop||0;
  const body=el('div','dg-perf-body');body.append(main,side);host.replaceChildren(head,body);
  names.scrollTop=scroll;
  if(focus)host.querySelector(focus)?.focus({preventScroll:true});
 }
 function render(target,owner){
  if(!target||!owner)return;
  if(host!==target||owner!==name){host=target;name=owner;selected='';painted=''}
  if(!visible())return;
  paint();
  if(!requested)readHistory();
 }
 function readHistory(){
  if(!window.chrome?.webview)return;
  requested=true;
  window.chrome.webview.postMessage({action:'combat-history'});
 }
 // The desktop timer signals a change only when saved attempts change.
 // No polling or history payloads for a hidden dashboard.
 function changed(next){
  if(!Number.isInteger(next)||next<=revision||next<=announced||!visible()&&!boardVisible())return;
  announced=next;
  readHistory();
 }
 function accept(data){
  if(!Number.isInteger(data?.revision)||data.revision<=revision||!Array.isArray(data.records))return;
  revision=data.revision;records=data.records;paint();paintBoard();
 }
 const reset=()=>{
  if(visible()||boardVisible())return;
  requested=false;
  if(!document.hidden&&selected){selected='';painted=''}
 };
 window.addEventListener('hashchange',reset);
 window.addEventListener('xian-appearance',reset);
 document.addEventListener('visibilitychange',reset);
 window.XianEclipsePerformance={render,dungeon,accept,changed};
})();

// Skill names per family (first four digits of the skill number), from SkeeveAN/Aion-DPS-Meter bfcbc687.
// MIT, see companion/Assets/Combat-LICENSE.txt. Icons are the official ones from NCSOFT.
window.XianSkillNames={
1100:["Basic Attack","CO_SKILL_001"],
1101:["Rending Blow","GL_SKILL_001"],
1102:["Keen Strike","GL_SKILL_002"],
1103:["Rupture Strike","GL_SKILL_003"],
1104:["Wrathful Strike","GL_SKILL_004"],
1105:["Crushing Wave","GL_SKILL_005"],
1106:["Frenzied Wave","GL_SKILL_006"],
1108:["Blade Toss","GL_SKILL_008"],
1109:["Blade Dance","GL_SKILL_009"],
1110:["Ruinous Blow","GL_SKILL_010"],
1111:["Focused Block","GL_SKILL_011"],
1112:["Blood Absorption","GL_SKILL_012"],
1113:["Armor of Balance","GL_SKILL_013"],
1114:["Intimidating Roar","GL_SKILL_014"],
1117:["Overhead Slam","GL_SKILL_017"],
1118:["Reckless Strike","GL_SKILL_018"],
1119:["Leaping Slam","GL_SKILL_019"],
1120:["Ankle Slice","GL_SKILL_020"],
1121:["Ankle Smash","GL_SKILL_021"],
1123:["Rush","GL_SKILL_015"],
1124:["Wrath Wave","GL_SKILL_007"],
1125:["Zikel's Blessing","GL_SKILL_024"],
1126:["Defiance","CO_SKILL_002"],
1127:["Survival Stance","GL_SKILL_026"],
1128:["Sword Aura Rampage","TE_SKILL_034"],
1129:["Mocking Blade","GL_SKILL_028"],
1130:["Aerial Snare","GL_SKILL_015"],
1131:["Doom Advent","GL_SKILL_030"],
1132:["Wrath Burst","GL_SKILL_032"],
1133:["Madness Blow","GL_SKILL_015"],
1134:["Lifestealing Blade","GL_SKILL_034"],
1135:["Wrathful Strike","GL_SKILL_022"],
1136:["Rush Strike","GL_SKILL_036"],
1137:["Forced Fall","GL_SKILL_016"],
1138:["Tenaciousness","GL_SKILL_038"],
1139:["Rage Burst","GL_SKILL_039"],
1140:["Lunge Stance","GL_SKILL_040"],
1141:["Wave Armor","GL_SKILL_041"],
1142:["Smashing Blow","GL_SKILL_042"],
1143:["Forced Restraint","GL_SKILL_043"],
1144:["Upward Strike","TE_SKILL_016"],
1145:["Fracturing Rush","GL_SKILL_045"],
1146:["Destructive Rush","GL_SKILL_046"],
1147:["Unsheathing Rush","GL_SKILL_047"],
1170:["Assault Strike","CO_SKILL_003"],
1171:["Survival Stance","GL_SKILL_Passive_001"],
1172:["Protection Armor","GL_SKILL_Passive_002"],
1173:["Blood Absorption","GL_SKILL_Passive_003"],
1174:["Identify Weakness","GL_SKILL_Passive_004"],
1175:["Attack Preparation","GL_SKILL_Passive_005"],
1176:["Impact Hit","GL_SKILL_Passive_006"],
1177:["Destructive Impulse","GL_SKILL_Passive_007"],
1178:["Experienced Counterstrike","GL_SKILL_Passive_008"],
1179:["Survival Willpower","GL_SKILL_Passive_009"],
1180:["Murderous Burst","GL_SKILL_Passive_010"],
1200:["Basic Attack","TE_TEMP_020_Effect_001"],
1201:["Vicious Strike","TE_SKILL_001"],
1202:["Decisive Strike","TE_SKILL_002"],
1203:["Desperate Strike","TE_SKILL_003"],
1204:["Pummel","TE_SKILL_006"],
1206:["Punishing Strike","TE_SKILL_014"],
1207:["Doom Shield","TE_SKILL_007"],
1208:["Provoke <DNT>","TE_SKILL_008"],
1209:["Punishment","TE_SKILL_009"],
1210:["Shield Smite","TE_SKILL_010"],
1211:["Shield of Protection","TE_SKILL_011"],
1212:["Taunt","TE_SKILL_012"],
1213:["Poach","TE_SKILL_013"],
1218:["Punishing Benediction","TE_SKILL_001"],
1219:["Second Skin","TE_SKILL_018"],
1220:["Armor of Balance","TE_SKILL_001"],
1221:["Fury","TE_SKILL_001"],
1222:["Grapple","TE_SKILL_021"],
1223:["Noble Armor","TE_SKILL_022"],
1224:["Judgment","TE_SKILL_004"],
1225:["Comrade in Arms","TE_SKILL_001"],
1226:["Defiance","CO_SKILL_002"],
1227:["Debilitating Smash","TE_SKILL_025"],
1229:["Bone-chilling Roar","TE_SKILL_001"],
1230:["Annihilate","TE_SKILL_028"],
1231:["Empyrean Lord's Punishment","TE_SKILL_029"],
1232:["Nezekan's Shield","TE_SKILL_030"],
1233:["Capture","TE_SKILL_033"],
1234:["Flash Rampage","GL_SKILL_027"],
1235:["Warding Strike","TE_SKILL_035"],
1241:["Executing Blade","TE_SKILL_041"],
1242:["Blade Storm","TE_SKILL_023"],
1243:["Shield Rush","TE_SKILL_015"],
1244:["Threatening Blow","TE_SKILL_044"],
1245:["Battlefield Banner","TE_SKILL_045"],
1270:["Assault Fury","CO_SKILL_003"],
1271:["Enhance Health","TE_SKILL_Passive_001"],
1272:["Warding Shield","TE_SKILL_Passive_002"],
1273:["Punishing Benediction","TE_SKILL_Passive_003"],
1274:["Ironclad Defense","TE_SKILL_Passive_004"],
1275:["Guarding Seal","TE_SKILL_Passive_005"],
1276:["Impact Hit","TE_SKILL_Passive_006"],
1277:["Insulting Roar","TE_SKILL_Passive_007"],
1278:["Fury","TE_SKILL_Passive_008"],
1279:["Survival Willpower","TE_SKILL_Passive_009"],
1280:["Block Pain","TE_SKILL_Passive_010"],
1300:["Basic Attack","CO_SKILL_001"],
1301:["Quick Slice","AS_SKILL_001"],
1302:["Throw Shadowblade","AS_SKILL_031"],
1303:["Breaking Slice","AS_SKILL_003"],
1304:["Swift Slice","AS_SKILL_004"],
1305:["Flash Slice","AS_SKILL_005"],
1306:["Ambush","AS_SKILL_006"],
1307:["Shadowstrike","AS_SKILL_007"],
1308:["Evasion Stance","AS_SKILL_024"],
1309:["Shadowblade Pursuit","AS_SKILL_017"],
1310:["Savage Roar","AS_SKILL_009"],
1311:["Savage Back Kick","AS_SKILL_010"],
1312:["Savage Smash","AS_SKILL_011"],
1313:["Insignia Explosion","AS_SKILL_013"],
1314:["Shadowstep","AS_SKILL_014"],
1315:["Frenzied Accord","AS_SKILL_015"],
1316:["Apply Poison","AS_SKILL_014"],
1317:["Surging Bloodlust","AS_SKILL_015"],
1318:["Shadow Walk","AS_SKILL_016"],
1321:["Whirlwind Slice","AS_SKILL_019"],
1322:["Shadow Fall","AS_SKILL_020"],
1323:["Aerial Bind","AS_SKILL_026"],
1324:["Aerial Slaughter","AS_SKILL_021"],
1325:["Smoke Bomb","AS_SKILL_023"],
1326:["Defiance","CO_SKILL_002"],
1327:["Savage Fang","AS_SKILL_025"],
1328:["Spiral Slice","AS_SKILL_022"],
1329:["Prepare to Assassinate","AS_SKILL_027"],
1330:["Triniel's Dagger","AS_SKILL_028"],
1331:["Illusive Clone","AS_SKILL_029"],
1333:["Storm Slice","AS_SKILL_033"],
1334:["Storm Rampage","AS_SKILL_034"],
1335:["Heart Gore","AS_SKILL_035"],
1336:["Infiltrate","AS_SKILL_036"],
1337:["Evasion Contract","AS_SKILL_039"],
1338:["Dark Strike","AS_SKILL_038"],
1339:["Swift Contract","AS_SKILL_037"],
1370:["Assault Ambush","CO_SKILL_003"],
1371:["Heightened Sixth Sense","AS_SKILL_Passive_001"],
1372:["Exploit Weakness","AS_SKILL_Passive_002"],
1373:["Apply Poison","AS_SKILL_Passive_003"],
1374:["Rear Smite","AS_SKILL_Passive_004"],
1375:["Assault Stance","AS_SKILL_Passive_006"],
1376:["Impact Hit","AS_SKILL_Passive_011"],
1377:["Ambush Stance","AS_SKILL_Passive_007"],
1378:["Defense Break","AS_SKILL_Passive_008"],
1379:["Revitalization Contract","AS_SKILL_Passive_009"],
1380:["Determination","AS_SKILL_Passive_010"],
1400:["Basic Attack","CO_SKILL_001"],
1401:["Deadshot","RA_SKILL_002"],
1402:["Snipe","RA_SKILL_001"],
1403:["Rapid Fire","RA_SKILL_003"],
1404:["Spiral Arrow","RA_SKILL_004"],
1405:["Drill Dart","RA_SKILL_005"],
1406:["Griffon Arrow","RA_SKILL_006"],
1407:["Suppressing Arrow","RA_SKILL_007"],
1408:["Burst Arrow","RA_SKILL_008"],
1409:["Marking Shot","RA_SKILL_031"],
1410:["Tempest Arrow","RA_SKILL_010"],
1411:["Gale Arrow","RA_SKILL_011"],
1412:["Ambush Kick","RA_SKILL_012"],
1413:["Snare Shot","RA_SKILL_013"],
1414:["Shackling Arrow","RA_SKILL_014"],
1415:["Illusory Arrow","RA_SKILL_015"],
1416:["Sealing Arrow","RA_SKILL_016"],
1417:["Explosion Trap","RA_SKILL_017"],
1418:["Ensnaring Trap","RA_SKILL_018"],
1419:["Stealth","RA_SKILL_019"],
1420:["Guerilla Strike","RA_SKILL_020"],
1421:["Eye of Rapid Burst","RA_SKILL_021"],
1422:["Bow of Blessing","RA_SKILL_030"],
1423:["Explosive Arrow","RA_SKILL_023"],
1424:["Afterimage","RA_SKILL_024"],
1425:["Hunter's Resolve","RA_SKILL_025"],
1426:["Defiance","CO_SKILL_002"],
1427:["Arrow Storm","RA_SKILL_026"],
1429:["Arrow of Space-time","RA_SKILL_028"],
1430:["Dust Arrow","RA_SKILL_029"],
1431:["Vaizel's Authority","RA_SKILL_022"],
1432:["Impact Kick","RA_SKILL_032"],
1433:["Arrow Scattershot","RA_SKILL_033"],
1434:["Tempest Shot","RA_SKILL_034"],
1435:["Mother Nature's Breath","RA_SKILL_035"],
1436:["Explosive Arrow","RA_SKILL_023"],
1437:["Lightning Arrow","RA_SKILL_037"],
1438:["Supporting Fire","RA_SKILL_038"],
1470:["Assault Smite","CO_SKILL_003"],
1471:["Vigilant Eye","RA_SKILL_Passive_004"],
1472:["Concentrated Fire","RA_SKILL_Passive_003"],
1473:["Wind Vigor","RA_SKILL_Passive_006"],
1474:["Focused Eye","RA_SKILL_Passive_001"],
1475:["Hunter's Resolve","RA_SKILL_Passive_011"],
1476:["Unyielding Resolve","RA_SKILL_Passive_012"],
1477:["Rooting Eye","RA_SKILL_Passive_008"],
1478:["Melee Fire","RA_SKILL_Passive_013"],
1479:["Revitalization Contract","RA_SKILL_Passive_009"],
1480:["Hunter's Soul","RA_SKILL_Passive_007"],
1500:["Basic Attack","TE_SKILL_001"],
1501:["Flame Scattershot","SO_SKILL_001"],
1502:["Firebomb","SO_SKILL_002"],
1503:["Burst","SO_SKILL_003"],
1504:["Firestorm","SO_SKILL_004"],
1505:["Blaze","SO_SKILL_005"],
1506:["Hellfire","SO_SKILL_006"],
1508:["Cold Snap","SO_SKILL_008"],
1509:["Ice Chain","SO_SKILL_009"],
1510:["Cold Wave","SO_SKILL_010"],
1511:["Winter's Shackles","SO_SKILL_011"],
1512:["Glacial Smite","SO_SKILL_012"],
1513:["Soul Freeze","SO_SKILL_013"],
1514:["Curse: Tree","SO_SKILL_014"],
1515:["Frost","SO_SKILL_015"],
1516:["Steel Barrier","SO_SKILL_016"],
1518:["Vaizel's Wisdom","SO_SKILL_018"],
1520:["Cold Storm","SO_SKILL_019"],
1521:["Flame Arrow","SO_SKILL_020"],
1522:["Frost Burst","SO_SKILL_022"],
1523:["Arctic Armor","SO_SKILL_021"],
1524:["Defiance","CO_SKILL_002"],
1525:["Pyroclasm","SO_SKILL_023"],
1527:["Summon Flame","SO_SKILL_024"],
1528:["Bittercold Wind","SO_SKILL_025"],
1529:["Illusion","SO_SKILL_026"],
1530:["Lumiel's Space","SO_SKILL_017"],
1531:["Wish of Concentration","SO_SKILL_028"],
1532:["Delayed Explosion","SO_SKILL_032"],
1533:["Winter's Illusion","SO_SKILL_033"],
1534:["Curse: Old Tree","SO_SKILL_014"],
1535:["Magic Energy Blast","SO_SKILL_024"],
1536:["Divine Burst","SO_SKILL_036"],
1538:["Lumiel's Authority","SO_SKILL_038"],
1539:["Fire Wall","SO_SKILL_039"],
1540:["Element Enhancement","SO_SKILL_040"],
1541:["Hibernation","SO_SKILL_041"],
1570:["Assault Bombardment","CO_SKILL_003"],
1571:["Fire Mark","SO_SKILL_Passive_002"],
1572:["Robe of Earth","SO_SKILL_Passive_006"],
1573:["Cold Snap","SO_SKILL_Passive_003"],
1574:["Robe of Flame","SO_SKILL_Passive_004"],
1575:["Robe of Cold","SO_SKILL_Passive_005"],
1576:["Absorb Essence","SO_SKILL_Passive_001"],
1577:["Grace of Resistance","SO_SKILL_038"],
1578:["Grace of Enhancement","SO_SKILL_Passive_007"],
1579:["Revitalization Contract","AS_SKILL_Passive_009"],
1580:["Vitality Evaporation","SO_SKILL_Passive_008"],
1600:["Spirit Attack","TE_SKILL_001"],
1601:["Cold Shock","EL_SKILL_001"],
1602:["Vacuum Explosion","EL_SKILL_002"],
1603:["Earth Tremor","EL_SKILL_003"],
1604:["Combustion","EL_SKILL_004"],
1605:["Ashy Call","EL_SKILL_005"],
1606:["Siphon","EL_SKILL_006"],
1607:["Soul's Cry","EL_SKILL_007"],
1608:["Cry of Terror","EL_SKILL_008"],
1609:["Magic Backflow",""],
1610:["Fire Spirit","EL_SKILL_010"],
1611:["Water Spirit","EL_SKILL_011"],
1612:["Wind Spirit","EL_SKILL_012"],
1613:["Earth Spirit","EL_SKILL_013"],
1614:["Jointstrike: Curse","EL_SKILL_014"],
1615:["Jointstrike: Corrode","EL_SKILL_015"],
1616:["Spirit Protection",""],
1617:["Command: Proxy","EL_SKILL_017"],
1618:["Spirit Momentum",""],
1619:["Enhance: Spirit's Benediction","EL_SKILL_019"],
1620:["Defiance","CO_SKILL_002"],
1621:["Curse of Despair","EL_SKILL_021"],
1622:["Cursed Cloud","EL_SKILL_022"],
1623:["Seize Magic","EL_SKILL_023"],
1624:["Jointstrike: Destructive Attack","EL_SKILL_024"],
1625:["Ancient Spirit","EL_SKILL_025"],
1626:["Magic Block","EL_SKILL_026"],
1627:["Elemental Replenishment",""],
1628:["Continuous Impact",""],
1629:["Dismiss: Fire Spirit","EL_SKILL_029"],
1630:["Elemental Fusion","EL_SKILL_030"],
1631:["Extract Vitality",""],
1633:["Dimensional Control","EL_SKILL_033"],
1634:["Rapid Scattershot","EL_SKILL_034"],
1635:["Soul Decimation",""],
1636:["Kaisinel's Power","EL_SKILL_036"],
1637:["Flame Blessing","EL_SKILL_037"],
1670:["Assault Terror","CO_SKILL_003"],
1671:["Spirit Strike","EL_SKILL_Passive_004"],
1672:["Spirit Protection","EL_SKILL_Passive_002"],
1673:["Spirit's Descent","EL_SKILL_Passive_003"],
1674:["Corrode","EL_SKILL_Passive_012"],
1675:["Spirit Revitalization","EL_SKILL_Passive_011"],
1676:["Mental Focus","EL_SKILL_Passive_006"],
1677:["Spirit Communion","EL_SKILL_Passive_007"],
1678:["Element Unification","EL_SKILL_Passive_008"],
1679:["Revitalization Contract","AS_SKILL_Passive_009"],
1680:["Consecutive Countercurrent","EL_SKILL_Passive_013"],
1699:["Spirit Basic Attack",""],
1700:["Basic Attack","CO_SKILL_001"],
1701:["Earth's Retribution","CL_SKILL_001"],
1702:["Thunder and Lightning","CL_SKILL_002"],
1703:["Discharge","CL_SKILL_003"],
1704:["Judgment Thunder","CL_SKILL_004"],
1705:["Divine Punishment","CL_SKILL_005"],
1706:["Bolt","CL_SKILL_006"],
1707:["Chain of Torment","CL_SKILL_007"],
1708:["Debilitating Mark","CL_SKILL_008"],
1709:["Light of Regeneration","CL_SKILL_009"],
1710:["Healing Light","CL_SKILL_010"],
1712:["Radiant Recovery","CL_SKILL_012"],
1715:["Divine Aura","CL_SKILL_015"],
1716:["Benevolence","CL_SKILL_016"],
1719:["Root","CL_SKILL_019"],
1724:["Defiance","CO_SKILL_002"],
1727:["Salvation","CL_SKILL_027"],
1728:["Power Burst","CL_SKILL_028"],
1729:["Absolution","CL_SKILL_029"],
1730:["Voice of Doom","CL_SKILL_030"],
1732:["Blessing of Regeneration","CL_SKILL_032"],
1735:["Condemnation","CL_SKILL_035"],
1737:["Lightning Strike Scattershot","CL_SKILL_037"],
1739:["Summon Resurrection","CL_SKILL_039"],
1740:["Earth Punishment","CL_SKILL_040"],
1741:["Light of Protection","CL_SKILL_041"],
1742:["Yustiel's Power","CL_SKILL_042"],
1743:["Prayer of Amplification","CL_SKILL_043"],
1744:["Noble Aura","CL_SKILL_044"],
1770:["Assault Mark","CO_SKILL_003"],
1771:["Warm Benediction","CL_SKILL_Passive_001"],
1772:["Empyrean Lords' Benediction","CL_SKILL_Passive_002"],
1773:["Empyrean Lord's Grace","CL_SKILL_Passive_012"],
1774:["Healing Enhancement","CL_SKILL_Passive_004"],
1775:["Immortal Veil","CL_SKILL_Passive_005"],
1776:["Heal Block","CL_SKILL_Passive_006"],
1777:["Prayer of Concentration","CL_SKILL_Passive_007"],
1778:["Earth's Grace","CL_SKILL_Passive_008"],
1779:["Survival Willpower","CL_SKILL_Passive_009"],
1780:["Radiant Benediction","CL_SKILL_Passive_010"],
1800:["Basic Attack","TE_SKILL_001"],
1801:["Onslaught","TE_SKILL_001"],
1802:["Resonance Crush","CH_SKILL_002"],
1803:["Bolt Crush","CH_SKILL_003"],
1804:["Incandescent Blow","CH_SKILL_004"],
1805:["Bursting Blow","CH_SKILL_005"],
1806:["Impactful Crush","CH_SKILL_006"],
1807:["Crushing Blow","CH_SKILL_007"],
1808:["Wave Blow","CH_SKILL_008"],
1809:["Rushing Smash","CH_SKILL_009"],
1810:["Dark Crush","CH_SKILL_010"],
1812:["Recuperation","CH_SKILL_012"],
1813:["Fracturing Blow","CH_SKILL_043"],
1814:["Focused Defense","CH_SKILL_014"],
1815:["Heat Wave Blow","CH_SKILL_015"],
1816:["Sprint Mantra","CH_SKILL_016"],
1817:["Healing Touch","CH_SKILL_017"],
1819:["Undefeated Mantra","CH_SKILL_019"],
1820:["Defiance","CO_SKILL_002"],
1821:["Tremor Crush","CH_SKILL_021"],
1822:["Obliterate","CH_SKILL_022"],
1823:["Ensnaring Mark","CH_SKILL_023"],
1824:["Impeding Authority","CH_SKILL_024"],
1825:["Power of the Storm","CH_SKILL_025"],
1829:["Spinning Strike","CH_SKILL_029"],
1830:["Gust Rampage","CH_SKILL_030"],
1833:["Marchutan's Wrath","CH_SKILL_033"],
1837:["Storm Chain","CH_SKILL_037"],
1839:["Surging Strike","CH_SKILL_039"],
1840:["Piercing Strike","CH_SKILL_040"],
1841:["Crushing Strike","CH_SKILL_041"],
1842:["Guardian Blessing","CH_SKILL_042"],
1844:["Barrier Spell","CH_SKILL_044"],
1870:["Assault Shock","CO_SKILL_003"],
1871:["Blessing of Life","CH_SKILL_Passive_001"],
1872:["Crossguard","CH_SKILL_Passive_002"],
1873:["Protection Circle","CH_SKILL_Passive_003"],
1874:["Inspiring Spell","CH_SKILL_Passive_011"],
1875:["Attack Preparation","CH_SKILL_Passive_005"],
1876:["Impact Hit","CH_SKILL_Passive_006"],
1877:["Raging Spell","CH_SKILL_Passive_007"],
1878:["Earth's Promise","CH_SKILL_Passive_008"],
1879:["Survival Willpower","CH_SKILL_Passive_009"],
1880:["Wind's Promise","CH_SKILL_Passive_010"],
1900:["Basic Attack","CO_SKILL_001"],
1901:["Flurry","GT_SKILL_001"],
1902:["Torrent","GT_SKILL_002"],
1903:["Beatdown","GT_SKILL_003"],
1904:["Roundhouse","GT_SKILL_004"],
1905:["Cross Hook","GT_SKILL_005"],
1906:["Haymaker","GT_SKILL_006"],
1907:["Whirlwind","GT_SKILL_007"],
1908:["Whirlwind [Rampage]","GT_SKILL_008"],
1909:["Ground Smash","GT_SKILL_009"],
1910:["Ground Smash [Rampage]","GT_SKILL_010"],
1911:["Relentless Kick","GT_SKILL_011"],
1912:["Relentless Kick [Rampage]","GT_SKILL_012"],
1913:["Rampage","GT_SKILL_013"],
1914:["Rampage",""],
1915:["Ascending Blow [Rampage]","GT_SKILL_016"],
1916:["Ascending Blow","GT_SKILL_015"],
1917:["Sweeping Kick","GT_SKILL_017"],
1918:["Sweeping Kick [Rampage]","GT_SKILL_017"],
1919:["Exploding Fist [Rampage]","GT_SKILL_020"],
1920:["Exploding Fist","GT_SKILL_019"],
1921:["Phantom Kick [Rampage]",""],
1922:["Phantom Kick [Rampage]","GT_SKILL_022"],
1923:["Shoulder Tackle","GT_SKILL_023"],
1924:["Shoulder Tackle [Rampage]","GT_SKILL_023"],
1925:["Typhoon Flurry","GT_SKILL_025"],
1926:["Typhoon Flurry [Rampage]","GT_SKILL_025"],
1927:["Hurricane Kick","GT_SKILL_027"],
1928:["Ferocity","GT_SKILL_028"],
1929:["Surging Cleave","GT_SKILL_029"],
1930:["Quake","GT_SKILL_030"],
1931:["Pulverize","GT_SKILL_031"],
1932:["Sever Bloodstream","GT_SKILL_032"],
1933:["Phantom","GT_SKILL_033"],
1934:["Circulation [Normal]","GT_SKILL_028"],
1935:["Focused Block","GT_SKILL_035"],
1936:["Unstoppable","GT_SKILL_036"],
1937:["Full Force","GT_SKILL_037"],
1938:["Assault Blow","CO_SKILL_003"],
1939:["Discharge Energy","GT_SKILL_039"],
1940:["Time Bomb","GT_SKILL_040"],
1941:["Rewind","GT_SKILL_041"],
1942:["Chain Fist","GT_SKILL_042"],
1943:["Chain Fist [Rampage]","GT_SKILL_042"],
1944:["Phantom Kick [Rampage]",""],
1945:["Defiance","CO_SKILL_002"],
1946:["Flash Step","GT_SKILL_046"],
1947:["Shadowslicer","GT_SKILL_047"],
1951:["Flurry [Rampage]","GT_SKILL_001"],
1952:["Torrent [Rampage]","GT_SKILL_002"],
1953:["Beatdown [Rampage]","GT_SKILL_003"],
1954:["Roundhouse [Rampage]","GT_SKILL_004"],
1955:["Cross Hook [Rampage]","GT_SKILL_005"],
1956:["Haymaker [Rampage]","GT_SKILL_006"],
1971:["Hold the Line","GT_SKILL_Passive_001"],
1972:["Shatter Frontline","GT_SKILL_Passive_002"],
1973:["Mental Conversion","GT_SKILL_Passive_003"],
1974:["Dominance","GT_SKILL_Passive_004"],
1975:["Rampage Boost","GT_SKILL_Passive_005"],
1976:["Impact Hit","GT_SKILL_Passive_006"],
1977:["Massive Rage","GT_SKILL_Passive_007"],
1978:["Impact Blow","GT_SKILL_Passive_008"],
1979:["Revitalization Contract","GT_SKILL_Passive_009"],
1980:["Lightweight","GT_SKILL_Passive_010"]
};
// The skills of one saved encounter, beside the list. The page only holds the encounter that is shown.
window.XianCombatSkills=function(tools){
 const {el,compact,fmt,badge,jobs,portrait,ownMember,date,clock,ask}=tools,names=window.XianSkillNames??{};
 const TOP=8,seen=new Map(),box=el('aside','cm-skills');box.setAttribute('aria-label','Damage per skill');
 let record=null,saved=new Set(),asked=new Set(),who='',all=false,late=0;
 const ring=()=>{const n=el('span','cm-ring');n.setAttribute('role','status');n.setAttribute('aria-label','Loading skills');return n};
 function row([id,damage,hits,crits,,max],top,total){
  const [name,art]=names[id]??['Skill '+id,''],item=el('li','cm-skill'),icon=el('span','cm-skill-icon'),text=el('span','cm-skill-name'),bar=el('i','cm-skill-bar');
  if(art){const img=el('img');img.alt='';img.loading='lazy';img.src='https://assets.playnccdn.com/static-aion2-gamedata/resources/ICON_'+art+'.png';img.onerror=()=>img.remove();icon.append(img)}
  text.append(el('b','',name),el('small','',hits?[fmt.format(hits)+(hits===1?' hit':' hits'),Math.round(100*crits/hits)+'% crit','highest '+compact(max)].join(' · '):'Damage over time'));
  const score=el('span','cm-skill-score');score.append(el('b','',compact(damage)),el('small','',(100*damage/total).toFixed(1)+'%'));score.title=fmt.format(damage)+' damage';
  bar.style.setProperty('--part',Math.max(.5,100*damage/top)+'%');item.append(icon,text,score,bar);return item;
 }
 function draw(){
  clearTimeout(late);
  if(!record){box.replaceChildren(el('p','cm-skill-note','Open an encounter to see its skills.'));return}
  const head=el('header','cm-skill-head'),title=el('span','cm-fight-title');
  title.append(el('strong','',record.buildName||record.target),el('small','',date.format(new Date(record.started))+' · '+clock(record.seconds)));head.append(portrait(record),title);
  const body=el('div','cm-skill-body'),rows=seen.get(record.id);
  if(!saved.has(record.id))body.append(el('p','cm-skill-note',window.XianPhonePages.hasSkills()?'Your phone keeps the skills of your newest encounters.':'Damage per skill comes from XIAN Companion on your PC.'));
  else if(!rows){
   // A quick answer never flashes a wheel.
   late=setTimeout(()=>body.append(ring()),150);
  }else{
   const members=record.members.filter(m=>rows.has(m.name)),member=members.find(m=>m.name===who)??members.find(m=>m===ownMember(record))??members[0];
   if(members.length>1){
    const pick=el('div','cm-skill-players');pick.setAttribute('role','group');pick.setAttribute('aria-label','Player');
    for(const m of members){const b=el('button');b.type='button';if(jobs[m.job])b.append(badge(m.job,jobs[m.job][0])),b.style.setProperty('--job',jobs[m.job][1]);b.append(el('span','',m.name));
     b.setAttribute('aria-pressed',String(m===member));b.onclick=()=>{who=m.name;all=false;draw();box.querySelector('.cm-skill-players [aria-pressed=true]')?.focus({preventScroll:true})};pick.append(b)}
    body.append(pick);
   }
   if(!member)body.append(el('p','cm-skill-note','No damage by a skill in this encounter.'));
   else{
    const list=rows.get(member.name),total=list.reduce((n,s)=>n+s[1],0),hits=list.reduce((n,s)=>n+s[2],0),crits=list.reduce((n,s)=>n+s[3],0);
    const facts=el('div','cm-skill-facts');
    for(const [label,value] of [['DPS',compact(total/record.seconds)],['Damage',compact(total)],['Crit',hits?Math.round(100*crits/hits)+'%':'—'],['Hits',fmt.format(hits)]]){const f=el('span');f.append(el('small','',label),el('b','',value));facts.append(f)}
    const ol=el('ol','cm-skill-list');for(const s of all?list:list.slice(0,TOP))ol.append(row(s,list[0][1],total));
    body.append(facts,ol);
    if(list.length>TOP){const b=el('button','cm-ghost cm-more',all?'Show less':'Show all '+list.length+' skills');b.type='button';b.setAttribute('aria-expanded',String(all));b.onclick=()=>{all=!all;draw();box.querySelector('.cm-more')?.focus({preventScroll:true})};body.append(b)}
   }
  }
  box.replaceChildren(head,body);
 }
 return {box,
  has:id=>saved.has(id),
  known(ids){saved=new Set(ids);asked.clear()},
  show(next,player){
   if(record?.id!==next?.id){all=false;who=''}
   if(player){who=player;all=false}
   record=next;draw();
   if(record&&saved.has(record.id)&&!asked.has(record.id)){asked.add(record.id);ask(record.id)}
  },
  accept(data){
   // phone-mirror.js asks for encounters too. Those are not for this page.
   if(!Array.isArray(data?.members)||!asked.has(data.id))return;
   seen.delete(data.id);seen.set(data.id,new Map(data.members.filter(m=>m.skills?.length).map(m=>[m.name,m.skills])));
   if(seen.size>12){const old=seen.keys().next().value;seen.delete(old);asked.delete(old)}
   if(record?.id===data.id)draw();
  }};
};

(()=>{
'use strict';
const bridge=window.chrome?.webview;
const jobs={
 Templar:['templar','#81a5ff'],Ranger:['ranger','#4bb693'],Sorcerer:['sorcerer','#b88dfe'],
 Chanter:['chanter','#eea638'],Cleric:['cleric','#e9d165'],Gladiator:['gladiator','#6ce2f7'],
 Assassin:['assassin','#90e386'],Spiritmaster:['elementalist','#d367d3'],Brawler:['fighter','#e85a66']
};
function classBadge(job,icon){
 const badge=el('span','cm-class');
 const src=window.XianCombatIcons?.[icon]??'assets/armory/combat-'+icon+'.webp';
 badge.style.setProperty('--class-icon','url("'+src+'")');
 badge.title=job;badge.setAttribute('aria-label',job);badge.setAttribute('role','img');
 return badge;
}
const demo={seconds:58,members:[
 {name:'XIAN',job:'Ranger',damage:586100},{name:'Varkas',job:'Templar',damage:512400},
 {name:'Sylvaine',job:'Sorcerer',damage:501900},{name:'Mirela',job:'Chanter',damage:474300},
 {name:'Aurelith',job:'Cleric',damage:192300}
]};
const textFields=[
 ['name','Player name',1,'#f9fafb',true],['power','Combat power',.78,'#b8c0ca',false],
 ['rate','DPS / HPS',1,'#ffffff',true],['share','Share',.88,'#e3e6eb',false],['amount','Total',.88,'#e3e6eb',false]
];
// Only explicit overrides are persisted. Auto follows the current colour scheme.
// Existing Text and Style values remain the single source for those controls.
const colourSections=[
 ['Header',[
  ['head','Header background','#22262b','#0b0a11'],['brand','XIAN Companion','#bdc1c5','#c3b9d7'],
  ['timer','Fight timer','#f9fafb','#f3f0fa'],['status','Fight status','#bdc1c5','#b8b6c3'],
  ['score','Overall DPS / HPS','#429ee8','#f6f5fa'],['unit','DPS / HPS label','#b6b9c0','#b0aac2','#aabac7'],
  ['columns','Column headings','#c4c7ca','#b8b6c3'],['actions','Dock and reset icons','#f9fafb','#dad5ea']
 ]],
 ['Boss',[
  ['track','Boss background','#17181a','#101017'],['hp','HP fill','#653738','#613237'],
  ['edge','HP marker','#e8a8a8','#dc959b'],['target','Boss name','#f9fafb','#f3f0fa'],
  ['health','Health value','#f9fafb','#f3f0fa'],['stagger','Stagger bar','#a6d9ff','#b595ed']
 ]],
 ['Players',[
  ['row','Row background','#151619','#111018'],...textFields.map(([id,label,,color])=>[id,label,color]),
  ['extra','Crit and multi-hit','#f9fafb','#f3f0fa'],['swords','Combat power icon','#80cfdf','#bfb9cd'],
  ['icons','All class icons'],['bars','All damage bars']
 ]],
 ['Class overrides',Object.entries(jobs).flatMap(([job,[,color]])=>[
   ['icon'+job,job+' icon',color],['bar'+job,job+' bar',color]
 ])],
 ['Footer',[
  ['foot','Footer background','#22262b','#0b0a11'],['signal','Connection icon','#4dce7b'],['ping','Latency','#79d9a0'],
  ['resources','Resource values','#e6e8ec','#f3f0fa'],['charged','Charged Energy','#429ee8','#f6f5fa'],
  ['odyle','Energy icon'],['abyss','Abyss icon'],['rank','Rank icon','#c182e5'],
  ['damage','Total damage','#b6b9c0','#b0aac2','#aabac7']
 ]],
 ['Frame',[
  ['borderColor','Border','#373737','#464058','#374c5e'],['backdropColor','Gap fill','#101215'],
  ['empty','Waiting text','#b6b9c0','#b0aac2','#aabac7'],['rail','Grade background','#17191e','#111018']
 ]]
];
const fontKeys=new Set(textFields.map(([id])=>id));
const colourKeys=new Set(colourSections.flatMap(([,items])=>items.map(([id])=>id)).filter(id=>!fontKeys.has(id)&&!['borderColor','backdropColor'].includes(id)));
const validColour=value=>typeof value==='string' && /^#[0-9a-f]{6}$/i.test(value);
function meterColours(raw){
 return Object.fromEntries(Object.entries(raw||{}).filter(([id,value])=>colourKeys.has(id)&&validColour(value)));
}
function classColours(job,opts){
 const fallback=opts.colour?jobs[job]?.[1]||'#999':'var(--cm-accent)';
 const c=opts.colours;
 return [c['icon'+job]||c.icons||fallback,c['bar'+job]||c.bars||fallback];
}
function paintColours(box,opts){
 const c=opts.colours;
 if(!Object.keys(c).length)return;
 const set=(name,value)=>box.style.setProperty('--cm-'+name,value);
 for(const [id,value] of Object.entries(c))set('pick-'+id,value);
 const surface=hex=>'color-mix(in srgb,'+hex+' '+opts.background+'%,transparent)';
 if(c.head)set('panel',surface(c.head));
 if(c.row)set('strip',surface(c.row));
 if(c.foot)set('foot',surface(c.foot));
 if(c.rail)set('rail',surface(c.rail));
}
const defaults={border:false,showHeader:true,brand:true,timer:true,showSummary:true,summaryWeight:'700',opacity:100,background:90,stagger:true,ap:true,rank:true,nameEffects:true,hideZero:false,width:380,size:13,rows:5,gap:3,share:true,total:true,colour:true,ping:true,dps:true,
 power:true,grades:true,resources:true,targetDetails:true,crit:false,multi:false,columns:true,icons:true,target:true,footerDamage:false,bold:true,fade:false,
 backdrop:false,autoDetach:false,autoDock:true,openWorld:true,dummyTime:'0',scope:'all',players:'party',keep:'next',contrast:'normal',hp:'percent',metric:'damage'};
const choices={dummyTime:['0','30','60','90'],summaryWeight:['400','500','600','700','800'], scope:['boss','all','dummy'],players:['party','self','all'],keep:['next','10','30','60','120'],contrast:['normal','strong','soft'],hp:['percent','total','off'],metric:['damage','healing','taken']};
const sampleHits=[[63,25,9],[69,21,6],[47,17,3],[65,15,5],[38,6,2]];
demo.members.forEach((m,i)=>{[m.hits,m.crits,m.multis]=sampleHits[i];m.healing=[0,93000,0,446000,2370000][i];m.taken=[238000,1350000,158000,102000,93000][i]});
const sampleGrades=[['#6','ranked'],['63','blue'],['#1','champion'],['81','gold'],['34','green']];
demo.members.forEach((m,i)=>{m.power=[340000,320000,340000,310000,300000][i];m.grade=sampleGrades[i];});
const key='xian-combat-style-v1';
const bounded=(n,min,max,fallback)=>Number.isFinite(n)?Math.min(max,Math.max(min,Math.round(n))):fallback;
function settings(raw={}){
 const fonts={};
 for(const [id,,,color,bold] of textFields){
   const saved=raw.fonts?.[id];
   fonts[id]={offset:bounded(saved?.offset,-3,5,0),color:/^#[0-9a-f]{6}$/i.test(saved?.color)?saved.color:color,
     bold:typeof saved?.bold==='boolean'?saved.bold:id==='name'?(raw.bold??bold):bold};
 }
 return {fonts,colours:meterColours(raw.colours),raidAware:true,backdropColor:/^#[0-9a-f]{6}$/i.test(raw.backdropColor)?raw.backdropColor:'#101215',backdropOpacity:bounded(raw.backdropOpacity,10,100,85),borderColor:/^#[0-9a-f]{6}$/i.test(raw.borderColor)?raw.borderColor:null,
 radius:bounded(raw.radius,0,20,4),shadow:bounded(raw.shadow,0,100,0),summarySize:Number.isFinite(raw.summarySize)?bounded(raw.summarySize,10,36,19):null,background:bounded(raw.background,25,100,90),opacity:bounded(raw.opacity,40,100,100),width:bounded(raw.width,280,640,380),size:bounded(raw.size,11,17,13),rows:bounded(raw.rows,1,12,5),
 gap:bounded(raw.gap,0,10,3),
 ...Object.fromEntries(Object.entries(choices).map(([k,values])=>[k,values.includes(raw[k])?raw[k]:defaults[k]])),
 ...Object.fromEntries(Object.keys(defaults).filter(k=>typeof defaults[k]==='boolean').map(k=>[k,typeof raw[k]==='boolean'?raw[k]:defaults[k]]))};
}
// Enter a run, leave a run. World 0 is a loading screen, so the last known place still counts.
// A meter that was docked by hand stays docked until the next run.
function followRun(last,place,opts,popup){
 if(place.game&&!place.world)return {key:last,act:null};
 const key=place.game&&place.run?place.run+':'+(place.name||place.world):'';
 if(key===last)return {key,act:null};
 if(key)return {key,act:opts.autoDetach&&!popup.open?'open':null};
 return {key,act:opts.autoDock&&popup.open&&popup.own?'close':null};
}
const runKinds={dungeon:'Dungeon',trans:'Transcendence',raid:'Raid',abyss:'Abyss',world:'Open world'};
const historyTabs=[['All',()=>true],['Dungeons',r=>r.kind==='dungeon'],['Transcendence',r=>r.kind==='trans'],['Raids',r=>r.kind==='raid'],
 ['Other',r=>!r.dummy&&!['dungeon','trans','raid'].includes(r.kind)],['Training',r=>r.dummy]];
const summarySize=opts=>opts.summarySize??Math.round(opts.size*.82*1.76);
const metricLabels={damage:['DPS','DMG','damage'],healing:['HPS','Heal','healing'],taken:['DTPS','Taken','direct damage taken']};
const el=(tag,cls,value)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(value!==undefined)node.textContent=value;return node;};
const clock=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const compact=n=>n>=1000000?(n/1000000).toFixed(2)+'M':n>=1000?(n/1000).toFixed(1)+'K':String(Math.round(n));
const fmt=new Intl.NumberFormat('en');
function powerLabel(value){
 const label=el('small','cm-power',compact(value).replace(/\.0K$/,'K'));
 label.title='Combat power · '+fmt.format(value);
 return label;
}
const timed=opts=>opts.scope==='dummy'&&opts.dummyTime!=='0';
const timedRecord=r=>r.dummy&&r.endReason==='Timed test';
const bestKey=r=>timedRecord(r)?JSON.stringify([r.target,r.seconds,r.serverId,r.character]):r.target;
function trainingStatus(reading){
 if(reading?.active)return 'Testing';
 if(reading?.cooldownSeconds>0)return 'Cooldown '+reading.cooldownSeconds+'s';
 return reading?.endReason==='Timed test'?'Complete':'Ready';
}
function render(host,state,opts,preview,sampleJob=null){
 let reading=preview?demo:state?.reading;
 const test=!preview&&timed(opts);
 if(test&&reading?.testSeconds!==Number(opts.dummyTime))reading=null;
 if(!test && !preview && !reading?.active && !reading?.bossResult && opts.keep!=='next' && reading?.idleSeconds>=15+Number(opts.keep))reading=null;
 const metric=opts.metric,[rateLabel,totalLabel,unit]=metricLabels[metric];
 const members=(reading?.members??[]).filter(m=>(!preview||opts.players!=='self'||m.name==='XIAN') && (reading?.force||m[metric]>0))
   .map(m=>({...m,value:m[metric]??0})).sort((a,b)=>b.value-a.value),seconds=reading?.seconds??0;
 const damage=members.reduce((v,m)=>v+m.value,0),dps=damage/Math.max(1,seconds);
 const box=el('div','cm-meter');paintColours(box,opts);box.style.setProperty('--cm-font',opts.size+'px');box.style.width=opts.width+'px';
 for(const [id,,ratio] of textFields){
   const font=opts.fonts[id];box.style.setProperty('--cm-'+id+'-scale',(ratio+font.offset/opts.size)+'em');
   box.style.setProperty('--cm-'+id+'-ink',font.color);box.style.setProperty('--cm-'+id+'-weight',font.bold?'700':'400');
 }
 box.style.setProperty('--cm-opacity',opts.background+'%');
 box.style.opacity=opts.opacity/100;
 if(opts.backdrop){const h=opts.backdropColor;box.classList.add('cm-has-backdrop');box.style.background='rgb('+parseInt(h.slice(1,3),16)+' '+parseInt(h.slice(3,5),16)+' '+parseInt(h.slice(5,7),16)+' / '+opts.backdropOpacity+'%)';}
 if(opts.borderColor)box.style.setProperty('--cm-border',opts.borderColor);
 box.dataset.border=String(opts.border);
 box.style.setProperty('--cm-radius',opts.radius+'px');
 if(preview&&opts.shadow&&!document.body.classList.contains('cm-detached'))
   box.style.filter='drop-shadow(0 0 5px rgb(0 0 0 / '+opts.shadow+'%))';
 box.style.gap=opts.gap+'px';box.dataset.contrast=opts.contrast;
 box.classList.toggle('cm-normal-text',!opts.bold);box.classList.toggle('cm-dim',opts.fade&&!preview&&!reading?.active);
 const head=el(sampleJob?'div':'header','cm-head'),top=el('div','cm-top');
 const detached=!!sampleJob||document.body.classList.contains('cm-detached');
 if(opts.brand)top.append(el('span','cm-brand','XIAN COMPANION'));
 if(test||opts.timer)top.append(el('strong','cm-time',test?clock(seconds)+' / '+clock(Number(opts.dummyTime)):clock(seconds)));
 if(top.childElementCount){
   const status=test?trainingStatus(reading):preview?(detached?'Preview':''):reading?.active?'In combat':reading?.bossResult?(reading.endReason||'Last boss'):members.length?'Last fight':'Live';
   if(status)top.append(el('span',test&&reading?.cooldownSeconds>0?'cm-mode cm-cooldown':'cm-mode',status));
   head.append(top);
 }
 if(opts.showSummary){
   const score=el('div','cm-score');
   score.style.setProperty('--cm-summary-size',summarySize(opts)+'px');
   score.style.setProperty('--cm-summary-weight',opts.summaryWeight);
   score.append(el('strong','',dps>=1000&&dps<1000000?(dps/1000).toFixed(2)+'K':compact(dps)),el('span','',rateLabel));
   head.append(score);
 }
 const target=preview?(opts.scope==='dummy'?'Training Dummy':'Cruel Sumakihi'):reading?.target;
 if(opts.target&&target){
   const line=el('div','cm-target');line.append(el('strong','',target));
   const showcase=preview&&opts.scope!=='dummy';
   if(showcase&&opts.targetDetails)line.append(el('span','cm-enrage','◴ 3:20'));
   const hp=preview?773000:reading.hp,max=preview?1000000:reading.maxHp;
   if(opts.hp!=='off' && Number.isFinite(hp) && max>0 && hp<=max){
     const percent=100*hp/max;line.style.setProperty('--hp',percent+'%');line.classList.add('cm-target-hp');
     line.append(el('span','',opts.hp==='percent'?percent.toFixed(1)+'%':compact(hp)+' / '+compact(max)));
   }head.append(line);
   if(showcase&&opts.stagger){const stagger=el('div','cm-stagger');stagger.title='Sample stagger gauge';head.append(stagger);}
 }
 const cols=[['dps',rateLabel],['share','Share'],['total',totalLabel],['crit','Crit'],['multi','Multi']].filter(([k])=>opts[k] && (metric==='damage'||!['crit','multi'].includes(k)));
 box.classList.toggle('cm-many-columns',cols.length>3);
 box.style.setProperty('--cm-numeric-count',cols.length);
 box.style.setProperty('--cm-cols','minmax(0,1fr)'+cols.map(([k])=>k==='total'?' minmax(0,3.9em)':' minmax(0,3.2em)').join(''));
 if(opts.columns&&cols.length){const titles=el('div','cm-col-head');titles.append(el('span'));for(const [,title] of cols)titles.append(el('span','',title));head.append(titles);}
 const hasHeader=opts.showHeader&&head.childElementCount>0;
 if(hasHeader)box.append(head);
 const visible=members.slice(0,reading?.force?10:opts.rows);
 const showGrades=opts.grades&&metric==='damage'&&opts.scope!=='dummy'&&visible.some(m=>m.grade);
 if(showGrades)box.classList.add('cm-graded');
 for(const m of visible){
   const job=sampleJob&&m===visible[0]?sampleJob:m.job;
   const icon=jobs[job]?.[0],row=el('div','cm-member');
   const [iconInk,barInk]=classColours(job,opts);
   row.style.setProperty('--job',barInk);
   row.style.setProperty('--cm-icon-ink',iconInk);
   row.style.setProperty('--fill',Math.round(100*m.value/Math.max(1,members[0].value))+'%');
   const who=el('div','cm-who');
   const name=el('b','',m.name);
   if(opts.icons&&icon)who.append(classBadge(job,icon));
   if(preview&&opts.nameEffects&&m.grade&&['ranked','champion'].includes(m.grade[1]))name.classList.add('cm-nameplate',m.grade[1]);
   who.append(name);
   if(opts.power&&m.power>0)who.append(powerLabel(m.power));
   row.append(who);
   if(opts.dps)row.append(el('strong','',compact(m.value/Math.max(1,seconds))));
   if(opts.share)row.append(el('span','cm-share',(100*m.value/Math.max(1,damage)).toFixed(1)+'%'));
   if(opts.total)row.append(el('span','cm-total',compact(m.value)));
   for(const [k,v] of [['crit',m.crits],['multi',m.multis]])if(metric==='damage'&&opts[k])row.append(el('span','cm-rate',m.hits?Math.round(100*v/m.hits)+'%':'—'));
   row.title=m.name+' · '+m.job+' · '+fmt.format(m.value)+' '+unit;box.append(row);
 }
 if(!members.length)box.append(el('p','cm-empty',test&&state?.connected&&!reading?.members?.length?'Hit a training dummy to start':state?.connected?(metric==='healing'?'Waiting for healing in combat…':metric==='taken'?'Waiting for an incoming hit…':'Waiting for the first hit…'):'Waiting for your character…'));
 if(showGrades){
   const rail=el('aside','cm-grade-rail');rail.style.gridRow=(hasHeader?2:1)+' / span '+visible.length;rail.style.rowGap=opts.gap+'px';
   for(const m of visible){
     const cell=el('div','cm-grade-cell');
     if(m.grade){const [label,tier]=m.grade;cell.dataset.tier=tier;cell.append(el('b','cm-stamp',label));cell.title=m.name+' · '+label;}
     rail.append(cell);
   }
   box.append(rail);
 }
 const energy=preview?{basic:640,charged:120}:state?.energy;
 if(opts.ping||opts.footerDamage||(preview&&(opts.ap||opts.rank))||(opts.resources&&energy&&(!opts.hideZero||energy.basic||energy.charged))){
   const latency=preview?42:state?.ping,foot=el('footer','cm-foot'),signal=el('i','cm-signal');
   {
     const resource=(icon,value,title)=>{
       const node=el('span','cm-resource'),img=el('img');img.alt='';img.src=window.XianCombatIcons?.[icon]??({abyss:'assets/checklist/abyss.png',odyle:'assets/xian-app-energy.webp'})[icon];
       let image=img;
       if(opts.colours[icon]){
         image=el('i','cm-tinted-icon');
         image.style.mask='url("'+img.src+'") center / contain no-repeat';
         image.style.backgroundColor=opts.colours[icon];
       }
       node.title=title;node.append(image,el('b','',value));foot.append(node);return node;
     };
     if(preview&&opts.ap)resource('abyss','+1.2K','Sample Abyss Points gain');
     if(preview&&opts.rank){const rank=el('span','cm-resource cm-rank','+2.3K');rank.title='Sample rank points gain';foot.append(rank);}
     if(opts.resources&&energy&&(!opts.hideZero||energy.basic||energy.charged)){const node=resource('odyle',String(energy.basic),'Basic and Charged Energy');node.append(el('em','','+'+energy.charged));}
   }
   if(opts.footerDamage)foot.append(el('span','cm-footer-damage',totalLabel+' · '+compact(damage)));
   signal.setAttribute('aria-hidden','true');if(opts.ping)foot.append(signal,el('span','',latency==null?'— ms':latency+' ms'));box.append(foot);
 }
 if(showGrades)box.append(el('small','cm-grade-caption','After a clear'));
 if(detached){
   const actions=el('span','cm-window-actions');
   if(!preview||sampleJob){
     const reset=el('button','cm-fight-reset','↻');reset.type='button';
     reset.title='Reset fight';reset.setAttribute('aria-label',reset.title);
     reset.onclick=()=>bridge?.postMessage('combat-reset');actions.append(reset);
   }
   const dock=el('button','cm-dock','↙');dock.type='button';dock.title='Dock in Companion';dock.setAttribute('aria-label',dock.title);
   dock.onclick=()=>bridge?.postMessage('combat-dock');
   actions.append(dock);
   if(sampleJob)actions.inert=true;
   if(hasHeader&&top.parentElement)top.append(actions);
   else{
     const footer=box.querySelector('.cm-foot');
     const player=box.querySelector('.cm-who');
     if(footer)footer.append(actions);
     else if(player){
       player.prepend(actions);
     }else box.querySelector('.cm-empty').append(actions);
   }
 }
 host.dataset.preview=String(preview);host.style.setProperty('--cm-width',opts.width+'px');host.replaceChildren(box);
}
function trainingScore(total,seconds,best){
 const dps=total/seconds;
 const gap=best-dps;
 return {
   value:fmt.format(Math.round(dps))+' DPS',
   damage:fmt.format(total)+' total damage',
   detail:'¹ Personal best · '+seconds+' s · '+fmt.format(Math.round(best))+' DPS'+
     (gap>0?' · '+(gap<1?'<1':fmt.format(Math.round(gap)))+' DPS below best':'')
 };
}
const portraits=new Map();
function portrait(r){
 if(!portraits.size)for(const guide of window.XianGuideData?.guides??[])for(const boss of guide.bosses??[])if(boss.icon)portraits.set(boss.name,boss.icon);
 const box=el('span','cm-portrait'),art=!r.dummy&&portraits.get(r.target);
 box.innerHTML='<svg class="cm-ico" viewBox="0 0 24 24" aria-hidden="true">'+(r.dummy?'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>':
   '<path d="M9 21v-3H7a3 3 0 0 1-3-3v-3a8 8 0 0 1 16 0v3a3 3 0 0 1-3 3h-2v3"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/>')+'</svg>';
 if(art){
   const img=el('img');img.alt='';img.loading='lazy';img.src='assets/guides/'+art+'.webp';img.onerror=()=>img.remove();
   box.append(img);
 }
 return box;
}
function outcome(reason){
 const [name,...rest]=(reason||'').split(' · ');
 if(!name||name==='Timed test')return null;
 const chip=el('em','cm-outcome',name);chip.dataset.end=name;
 // Inline, so the theme's automatic accent conversion leaves win and loss alone.
 const tone={Defeated:'#7fdcae',Wipe:'#ff8b93'}[name];if(tone)chip.style.setProperty('--end',tone);if(rest.length)chip.title=rest.join(' · ');
 return chip;
}
const partyDamage=r=>r.members.reduce((n,m)=>n+m.damage,0);
const ownMember=r=>r.members.find(m=>m.name===r.character);
const encounterDate=new Intl.DateTimeFormat(undefined,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
// The newest boss fight, or the newest training when there is no boss fight yet.
function drawLatest(box,records){
 const r=records.find(r=>!r.dummy)??records[0];
 const facts=el('div','cm-hero-facts');
 const fact=(label,value,note='')=>{const n=el('div');n.append(el('span','',label),el('strong','',value),el('small','',note));facts.append(n)};
 if(!r){
   const text=el('div','cm-hero-name');text.append(el('span','','Latest fight'),el('strong','','No fights yet'),el('small','',window.XianPrivate?.status().available?'Fights from XIAN Companion on your PC appear here.':'Pair your PC in Settings to see your fights here.'));
   for(const label of ['Your DPS','Party DPS','Fight time'])fact(label,'—');
   box.replaceChildren(text,facts);return;
 }
 const own=ownMember(r),total=partyDamage(r),name=el('strong','',r.buildName||r.target),end=outcome(r.endReason),text=el('div','cm-hero-name');
 const mine=own?.damage>0?own.damage/r.seconds:0;
 const best=mine?Math.max(...records.filter(x=>bestKey(x)===bestKey(r)&&x.character===r.character).map(x=>(ownMember(x)?.damage??0)/x.seconds)):0;
 if(end)name.append(end);
 text.append(el('span','','Latest fight'),name,el('small','',[r.place??runKinds[r.kind],encounterDate.format(new Date(r.started))].filter(Boolean).join(' · ')));
 fact('Your DPS',mine?compact(mine):'—',mine?(best>mine?'Best '+compact(best):'Personal best'):'');
 if(!r.dummy)fact('Party DPS',compact(total/r.seconds),r.members.length+(r.members.length===1?' player':' players'));
 if(!r.dummy&&mine)fact('Your share',(100*own.damage/total).toFixed(1)+'%','#'+(1+r.members.filter(m=>m.damage>own.damage).length)+' of '+r.members.length);
 fact('Fight time',clock(r.seconds),compact(total)+' damage');
 box.replaceChildren(portrait(r),text,facts);
}
function mountHistory(panel){
 const drafts=new Map();
 function buildEditor(r){
   const form=el('form','cm-build'),label=el('label','','Build name'),input=el('input'),save=el('button','cm-ghost','Save');
   input.type='text';input.id='cm-build-'+r.id;label.htmlFor=input.id;
   input.maxLength=60;input.autocomplete='off';input.placeholder='Name this test';
   input.value=drafts.get(r.id)??r.buildName??'';
   save.type='submit';
   const changed=()=>{
     save.disabled=input.value.trim()===(r.buildName??'');
     if(save.disabled)drafts.delete(r.id);else drafts.set(r.id,input.value);
   };
   input.oninput=changed;changed();
   input.onkeydown=e=>{if(e.key==='Escape'){input.value=r.buildName??'';changed();input.blur();}};
   form.onsubmit=e=>{
     e.preventDefault();
     if(!save.disabled)bridge?.postMessage({action:'combat-rename',id:r.id,name:input.value.trim()});
   };
   const actions=el('div','cm-test-actions'),remove=el('button','cm-ghost cm-remove','Delete test');
   const cancel=el('button','cm-ghost','Cancel'),confirm=el('button','cm-ghost cm-remove','Delete');
   for(const button of [remove,cancel,confirm])button.type='button';
   remove.onclick=()=>{
     // Keep Cancel under the pointer in case the first click was a double click.
     actions.replaceChildren(el('span','','Delete this test?'),confirm,cancel);
     cancel.focus();
   };
   cancel.onclick=()=>{actions.replaceChildren(remove);remove.focus();};
   actions.onkeydown=e=>{if(e.key==='Escape'&&actions.contains(cancel)){e.preventDefault();cancel.click();}};
   confirm.onclick=()=>bridge?.postMessage({action:'combat-delete-training',id:r.id});
   actions.append(remove);
   form.append(label,input,save,actions);
   return form;
 }
 const tabKey='xian-combat-history-tab';
 const PAGE=10;
 let records=[],filter='All',limit=PAGE,loading=0,best=new Map(),bestByPlayer=new Map();
 try{const saved=localStorage.getItem(tabKey);if(historyTabs.some(([name])=>name===saved))filter=saved}catch{}
 const filters=el('div','cm-history-filters'),list=el('div','cm-history-list');
 // The phone has no skills. There the list keeps the whole card.
 const skills=window.XianCombatSkills?.({el,compact,fmt,badge:classBadge,jobs,portrait,ownMember,date:encounterDate,clock,ask:id=>window.XianPhonePages.skills(id,data=>skills.accept(data))});
 const more=el('button','cm-ghost cm-more cm-history-more');more.type='button';more.hidden=true;more.append(el('span','cm-ring'),el('span','','View more'));
 const column=el('div','cm-history-column'),body=el('div','cm-history-body');
 column.append(list,more);body.append(column);
 panel.querySelector('header').append(filters);panel.append(body);
 const date=encounterDate,sum=partyDamage;
 let picked='',opened=false,narrow=false;
 const matching=()=>records.filter(historyTabs.find(([name])=>name===filter)[1]);
 // Without room for two columns the skills open inside the encounter itself.
 function place(){
   if(!skills)return;
   const open=list.querySelector('.cm-fight[open][data-picked=true]');
   if(!narrow){if(skills.box.parentNode!==body)body.append(skills.box)}
   else if(open){if(skills.box.parentNode!==open)open.append(skills.box)}
   else skills.box.remove();
 }
 function choose(r,player){
   if(!skills)return;
   picked=r?.id??'';
   for(const n of list.children)if(n.dataset.id)n.dataset.picked=String(n.dataset.id===picked);
   skills.show(r,player);place();
 }
 function fill(entry,r){
   if(entry.childElementCount>1)return;
   const total=sum(r),group=bestKey(r);

   const table=el('table','cm-party-table'),head=table.createTHead().insertRow();
   for(const h of ['Player','DPS','Best DPS¹','Share','Damage','Taken'])head.append(el('th','',h));
   const rows=table.createTBody();
   for(const m of r.members){const tr=rows.insertRow(),who=el('td','cm-history-name'),job=jobs[m.job];
     if(job){who.style.setProperty('--job',job[1]);who.append(classBadge(m.job,job[0]));}
     if(skills?.has(r.id)&&m.damage>0){const b=el('button','',m.name);b.type='button';b.title='Show the skills of '+m.name;b.onclick=()=>{opened=true;choose(r,m.name);skills.box.scrollIntoView({block:'nearest',behavior:'smooth'})};who.append(b)}
     else who.append(el('span','',m.name));
     if(m.power>0)who.append(' ',powerLabel(m.power));
     tr.append(who);
     for(const value of [compact(m.damage/r.seconds),compact(bestByPlayer.get(group).get(m.name)),total?(100*m.damage/total).toFixed(1)+'%':'—',fmt.format(m.damage),fmt.format(m.taken)]){const cell=el('td','',value);cell.dataset.label=['DPS','Best¹','Share','Damage','Taken'][tr.cells.length-1];tr.append(cell)}
   }
   const wrap=el('div','cm-table-wrap');wrap.append(table);
   entry.append(wrap,el('p','cm-best',timedRecord(r)?trainingScore(total,r.seconds,best.get(group)).detail:'¹ Best on this target in saved encounters · Party best '+compact(best.get(group))+' DPS'));
 }
 function row(r,open){
   const group=bestKey(r),total=sum(r),dps=total/r.seconds,entry=el('details','cm-fight'),summary=el('summary');
   entry.dataset.id=r.id;
   const title=el('span','cm-fight-title');const name=el('strong','',r.target),end=outcome(r.endReason);if(end)name.append(end);
   title.append(name,el('small','',[r.place??runKinds[r.kind],r.character].filter(Boolean).map(t=>t+' · ').join('')+date.format(new Date(r.started))+' · '+clock(r.seconds)+' · '+r.members.length+(r.members.length===1?' player':' players')));
   const training=r.dummy?trainingScore(total,r.seconds,best.get(group)):null;
   const score=el('span','cm-fight-score');
   score.append(el('strong','',training?.value??compact(dps)),el('small','',training?.damage??'Party DPS'));
   const own=!r.dummy&&r.members.length>1&&ownMember(r);
   if(own?.damage>0){const mine=el('span','cm-fight-score cm-own');mine.append(el('strong','',compact(own.damage/r.seconds)),el('small','','Your DPS'));summary.append(mine)}
   if(r.dummy){
     if(r.buildName){
       title.firstChild.textContent=r.buildName;
       title.lastChild.prepend(r.target+' · ');
     }
     if(timedRecord(r)){
       summary.append(el('span','cm-duration',r.seconds+' s'));
       title.lastChild.textContent=[r.character,date.format(new Date(r.started))].filter(Boolean).join(' · ');
     }
   }
   summary.prepend(portrait(r),title);summary.append(score,el('span','cm-chevron',''));entry.append(summary);
   // The table is only made for an encounter that opens, before it does.
   summary.onclick=()=>{fill(entry,r);if(entry.open)return;opened=true;choose(r);if(narrow)entry.append(skills.box)};
   if(open){fill(entry,r);entry.open=true}
   return entry;
 }
 function foot(){
   const left=matching().length-limit;more.hidden=left<=0;
   more.setAttribute('aria-label','View '+Math.min(PAGE,left)+' more encounters');
 }
 // The next ten appear together once their portraits are in, so the list never moves twice.
 async function next(){
   if(loading)return;
   const ticket=loading=Date.now()+Math.random();more.setAttribute('aria-busy','true');
   const rows=matching().slice(limit,limit+PAGE).map(r=>row(r));
   const wait=ms=>new Promise(r=>setTimeout(r,ms)),art=rows.flatMap(n=>[...n.querySelectorAll('img')]);
   // Outside the page a lazy picture never starts. A quick answer keeps the wheel long enough to see it.
   await Promise.all([Promise.race([Promise.all(art.map(i=>{i.loading='eager';return i.decode?.().catch(()=>{})})),wait(1500)]),wait(300)]);
   if(loading!==ticket)return;
   const focused=document.activeElement===more;
   limit+=PAGE;list.append(...rows);stopLoading();foot();
   if(focused&&more.hidden)rows[0]?.firstChild.focus({preventScroll:true});
 }
 function stopLoading(){loading=0;more.removeAttribute('aria-busy')}
 more.onclick=next;
 function draw(){
   const focus=list.contains(document.activeElement)&&document.activeElement.matches('.cm-build input')?document.activeElement:null;
   const cursor=focus&&[focus.selectionStart,focus.selectionEnd];
   const unfolded=new Set([...list.querySelectorAll('details[open]')].map(d=>d.dataset.id));
   stopLoading();list.replaceChildren();best=new Map();bestByPlayer=new Map();
   for(const r of records){
     const group=bestKey(r);
     best.set(group,Math.max(best.get(group)??0,sum(r)/r.seconds));
     if(!bestByPlayer.has(group))bestByPlayer.set(group,new Map());
     const players=bestByPlayer.get(group);
     for(const m of r.members)players.set(m.name,Math.max(players.get(m.name)??0,m.damage/r.seconds));
   }
   for(const b of filters.children)b.lastChild.textContent=records.filter(historyTabs.find(([name])=>name===b.dataset.tab)[1]).length||'';
   const shown=matching();foot();
   if(!shown.length)list.append(el('p','cm-history-empty',records.length?'Nothing saved under '+filter+' yet.':'Fights from XIAN Companion on your PC appear here.'));
   for(const r of shown.slice(0,limit))list.append(row(r,unfolded.has(r.id)));
   body.dataset.empty=String(!shown.length);
   // Keep the encounter that was opened, otherwise start with the newest one that has skills.
   const kept=opened&&shown.find(r=>r.id===picked);opened=!!kept;
   choose(kept||shown.find(r=>skills?.has(r.id))||shown[0]);
   if(focus){
     const input=document.getElementById(focus.id);
     if(input&&list.contains(input)){input.focus({preventScroll:true});input.setSelectionRange(...cursor);}
   }
 }
 filters.setAttribute('role','group');filters.setAttribute('aria-label','Kind of fight');
 for(const [name] of historyTabs){
   const b=el('button','',name);b.type='button';b.dataset.tab=name;b.append(el('span','cm-count'));b.setAttribute('aria-pressed',String(name===filter));
   if(name==='Other')b.title='World, Abyss and solo bosses';
   b.onclick=()=>{if(filter!==name)limit=PAGE;filter=name;try{localStorage.setItem(tabKey,name)}catch{}[...filters.children].forEach(n=>n.setAttribute('aria-pressed',String(n===b)));draw()};
   filters.append(b);
 }
 filters.onkeydown=e=>{
   const all=[...filters.children],at=all.indexOf(e.target),to={ArrowLeft:at-1,ArrowRight:at+1,Home:0,End:all.length-1}[e.key];
   if(at<0||to==null)return;
   e.preventDefault();const next=all[(to+all.length)%all.length];next.click();next.focus({preventScroll:true});
 };
 if(skills){
   const fit=()=>{const w=body.clientWidth;if(!w||narrow===(w<900))return;narrow=!narrow;body.dataset.narrow=String(narrow);place()};
   new ResizeObserver(fit).observe(body);
   bridge?.addEventListener('message',({data})=>{if(data?.type==='combat-skills')skills.accept(data)});
 }
 draw();return (items,withSkills)=>{
   records=items;if(withSkills)skills?.known(withSkills);
   for(const [id,text] of drafts){
     const item=items.find(r=>r.id===id);
     if(!item||text.trim()===(item.buildName??''))drafts.delete(id);
   }
   draw();
 };
}
function mount(main,sections,after){
 let opts=settings();try{
   const saved=JSON.parse(localStorage.getItem(key))||{};
   if(!saved.raidAware && saved.players==='all'){
     saved.players='party';saved.raidAware=true;localStorage.setItem(key,JSON.stringify(saved));
   }
   opts=settings(saved);
 }catch{}
 let preview=true,state=null,timer=0,active=false,lastReading='',detached=false,ownPopup=false,run='',place=null;
 const section=el('section','section cm-page');section.id='combat-meter';
 const link=el('a');link.href='#combat-meter';link.append(el('span','nav-ico'),el('span','','Combat Meter'));after.after(link);
 section.innerHTML=`<h1 class="desktop-page-title">Combat Meter</h1>
 <div class="card cm-hero" data-layout-item="meter-latest"></div>
 <div class="card cm-bar"><strong class="cm-status-text" role="status">Waiting for your character</strong><div class="cm-quick"></div>
</div>
 <div class="cm-grid"><article class="card cm-stage"><header class="cm-stage-head"><div class="cm-bar-actions"><div class="cm-tabs" role="group" aria-label="Meter source"></div><span class="cm-bar-sep" aria-hidden="true"></span>
 <button type="button" class="cm-ghost cm-reset" title="Start a new measurement"><svg class="cm-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg><span>Reset</span></button>
 <button type="button" class="cm-ghost cm-detach" title="Open the meter in its own window"><svg class="cm-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg><span>Detach</span></button>
 <button type="button" class="cm-ghost cm-settings-open" aria-haspopup="dialog"><svg class="cm-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg><span>Settings</span></button></div></header><div class="cm-surface"></div><p class="cm-help" role="status"></p></article>
 <article class="card cm-runs" data-layout-item="meter-runs"><header><h2>Runs</h2></header></article></div>
 <article class="card cm-history"><header><h2>Encounter history</h2></header></article>
 <dialog class="cm-settings-dialog" aria-label="Meter settings"><article class="cm-options"><header><h2>Meter settings</h2></header></article></dialog>`;
 // Keep the connection colours out of the dashboard's automatic accent conversion.
 // The meter's own inline overrides still take precedence over these inherited defaults.
 for(const [id,,colour] of colourSections.find(([title])=>title==='Footer')[1]){
   if(id==='signal'||id==='ping')section.style.setProperty('--cm-pick-'+id,colour);
 }
 main.append(section);sections.push(section);
 const find=s=>section.querySelector(s),host=find('.cm-surface'),panel=find('.cm-options'),help=find('.cm-help');
 const listHistory=mountHistory(find('.cm-history')),showHistory=(items,skills)=>{drawLatest(find('.cm-hero'),items);listHistory(items,skills)};
 drawLatest(find('.cm-hero'),[]);
 let historyRevision=-1,requestedRevision=null,deferredHistory=null;
 const dark=()=>document.documentElement.dataset.dashboardTheme==='questlog';
 const positionKey='xian-combat-popup-position';
 const send=(action,auto)=>{
   let position; if(action==='combat-window')try{position=JSON.parse(localStorage.getItem(positionKey))}catch{}
   bridge?.postMessage({action,auto,options:{...opts,preview,dark:dark(),eclipse:document.documentElement.hasAttribute('data-eclipse-color')},position});
 };
 const draw=()=>render(host,state,opts,preview);
 const tabs=[];
 for(const label of ['Live','Preview']){
   const button=el('button','',label);button.type='button';button.onclick=()=>select(label==='Preview');
   tabs.push(button);find('.cm-tabs').append(button);
 }
 function poll(){if(timer)clearInterval(timer);timer=0;if(active&&bridge){send('combat-read');timer=setInterval(()=>send('combat-read'),preview?2500:750);}}
 function select(isPreview){
   preview=isPreview;try{localStorage.setItem('xian-combat-source',preview?'preview':'live')}catch{}
   tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(preview))));
   find('.cm-reset').hidden=preview;
   help.textContent='';
   draw();poll();send('combat-style');
 }
 function save(){refreshControls.forEach(fn=>fn());try{localStorage.setItem(key,JSON.stringify(opts))}catch{}draw();send('combat-style');}
 const groups={},refreshControls=[];
 const nav=el('div','cm-options-tabs');
 const reset=el('button','cm-icon-button');reset.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';reset.type='button';reset.title='Reset meter settings';reset.setAttribute('aria-label',reset.title);
 const settingsDialog=find('.cm-settings-dialog'),closeSettings=el('button','cm-close');closeSettings.type='button';closeSettings.setAttribute('aria-label','Close meter settings');closeSettings.onclick=()=>settingsDialog.close();
 const headActions=el('div','cm-head-actions');headActions.append(reset,closeSettings);panel.querySelector('header').append(headActions);panel.append(nav);
 find('.cm-settings-open').onclick=()=>{settingsDialog.showModal();openColours()};
 settingsDialog.addEventListener('pointerdown',e=>{if(e.target===settingsDialog){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)settingsDialog.close()}});
 for(const title of ['Data','Layout','Boss','Footer','Text','Style','Colours']){
   const button=el('button','',title),group=el('div','cm-settings-group');button.type='button';
   nav.append(button);panel.append(group);groups[title]=group;
   button.onclick=()=>{for(const [name,content] of Object.entries(groups))content.hidden=name!==title;
     [...nav.children].forEach(b=>b.setAttribute('aria-pressed',String(b===button)));openColours();};
 }
 // A separate sample keeps live fights, target filters and the detached meter
 // running while colours are edited. The sample never enters local history.
 const colours=groups.Colours,previewPane=el('div','cm-colour-preview'),sample=el('div','cm-colour-sample');
 const list=el('div','cm-colour-list'),resets=el('div','cm-colour-resets');
 const resetColours=el('button','','Reset colours'),undo=el('button','','Undo');
 let sampleClass='Ranger',undoColours=null,colourFrame=0;
 resetColours.type=undo.type='button';undo.hidden=true;
 resets.append(resetColours,undo);
 previewPane.append(el('strong','','Preview'),sample,el('p','','Sample party · Colours save automatically. Layout and visibility follow your meter settings.'),resets);
 colours.append(previewPane,list);
 function drawSample(){
   if(!settingsDialog.open||colours.hidden)return;
   render(sample,null,{...opts,width:Math.min(380,opts.width)},true,sampleClass);
 }
 const isEclipse=()=>document.documentElement.hasAttribute('data-eclipse-color');
 const controls=[];
 function current(id){
   if(fontKeys.has(id))return opts.fonts[id].color;
   if(id==='borderColor'||id==='backdropColor')return opts[id];
   return opts.colours[id];
 }
 function updateColour(id,value){
   if(fontKeys.has(id))opts.fonts[id].color=value||textFields.find(f=>f[0]===id)[3];
   else if(id==='borderColor')opts.borderColor=value;
   else if(id==='backdropColor')opts.backdropColor=value||'#101215';
   else if(value)opts.colours[id]=value;
   else delete opts.colours[id];
   undoColours=null;
   if(!colourFrame)colourFrame=requestAnimationFrame(flushColour);
 }
 function flushColour(){
   if(!colourFrame)return;
   cancelAnimationFrame(colourFrame);colourFrame=0;save();
 }
 function refreshColours(){
   if(!settingsDialog.open||colours.hidden)return;
   for(const fn of controls)fn();
   undo.hidden=!undoColours;
   drawSample();
 }
 function openColours(){
   settingsDialog.classList.toggle('cm-editing-colours',!colours.hidden);
   settingsDialog.scrollTop=0;
   if(colours.hidden){undoColours=null;sample.replaceChildren();flushColour();return}
   refreshColours();
 }
 const resetIcon='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11a9 9 0 1 1 2 7M3 5v6h6"/></svg>';
 function picker([id,label,normal,eclipse,blue],job){
   const wrap=el('div','cm-pick'),chip=el('input'),hex=el('input'),auto=el('button');
   chip.type='color';chip.setAttribute('aria-label',label);
   hex.type='text';hex.maxLength=7;hex.autocomplete='off';hex.spellcheck=false;hex.setAttribute('aria-label',label+' hex');
   auto.type='button';auto.innerHTML=resetIcon;auto.setAttribute('aria-label','Reset '+label);
   const defaultValue=()=>job?(opts.colours[id.startsWith('icon')?'icons':'bars']||
       (opts.colour?normal:isEclipse()?'#ceb4ff':dark()?'#4299e1':'#5ad8df')):
       isEclipse()?eclipse||normal:dark()?normal:blue||normal;
   function refresh(){
     const picked=current(id),fallback=defaultValue(),value=picked||fallback;
     if(document.activeElement!==hex)hex.value=value?.toUpperCase()||'';
     hex.placeholder='Auto';
     chip.value=value||'#ffffff';
     chip.classList.toggle('cm-auto',!value);
     auto.disabled=fontKeys.has(id)||id==='backdropColor'?picked===normal:!picked;
   }
   function choose(value){
     if(job)sampleClass=job;
     updateColour(id,value);
   }
   chip.oninput=()=>choose(chip.value);
   hex.oninput=()=>{
     const raw=hex.value.trim(),v=raw.startsWith('#')?raw:'#'+raw;
     if(!raw)choose(null);
     else if(validColour(v))choose(v.toLowerCase());
   };
   hex.onfocus=()=>hex.select();
   hex.onblur=refresh;
   hex.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();hex.blur()}};
   auto.onclick=()=>choose(null);
   if(job)wrap.addEventListener('focusin',()=>{if(sampleClass!==job){sampleClass=job;drawSample()}});
   controls.push(refresh);wrap.append(chip,hex,auto);
   return wrap;
 }
 for(const [title,entries] of colourSections){
   const block=el('details','cm-colour-block'),summary=el('summary','',title);
   block.name='meter-colours';block.open=title==='Header';block.append(summary);
   if(title==='Class overrides'){
     block.append(el('p','','Individual colours take priority over All class icons and All damage bars.'));
     const labels=el('div','cm-class-picks');labels.append(el('span','','Class'),el('span','','Icon'),el('span','','Bar'));block.append(labels);
     for(const [job,[icon,ink]] of Object.entries(jobs)){
       const row=el('div','cm-class-picks'),name=el('span','',job);
       name.style.setProperty('--job',ink);name.prepend(classBadge(job,icon));
       row.append(name,picker(entries.find(f=>f[0]==='icon'+job),job),picker(entries.find(f=>f[0]==='bar'+job),job));
       block.append(row);
     }
   }else{
     if(title==='Frame')block.append(el('p','','Enable borders and gap fill in Style to show them.'));
     for(const field of entries){
       const row=el('div','cm-pick-row');row.append(el('span','',field[1]),picker(field));block.append(row);
     }
   }
   block.addEventListener('toggle',()=>{
     if(block.open&&settingsDialog.open&&!colours.hidden)list.scrollTop+=block.getBoundingClientRect().top-list.getBoundingClientRect().top;
   });
   list.append(block);
 }
 function paletteValues(){return {colours:{...opts.colours},borderColor:opts.borderColor,backdropColor:opts.backdropColor,
   fonts:Object.fromEntries(textFields.map(([id])=>[id,opts.fonts[id].color]))}}
 function loadPalette(values){
   opts.colours=values.colours;opts.borderColor=values.borderColor;opts.backdropColor=values.backdropColor;
   for(const [id,color] of Object.entries(values.fonts))opts.fonts[id].color=color;
   save();
 }
 resetColours.onclick=()=>{
   undoColours=paletteValues();
   loadPalette({colours:{},borderColor:null,backdropColor:'#101215',fonts:Object.fromEntries(textFields.map(([id,,,color])=>[id,color]))});
 };
 undo.onclick=()=>{const saved=undoColours;undoColours=null;if(saved)loadPalette(saved)};
 refreshControls.push(refreshColours);
 settingsDialog.addEventListener('close',()=>{flushColour();sample.replaceChildren();undoColours=null});
 window.addEventListener('pagehide',flushColour);
 settingsDialog.addEventListener('keydown',e=>{
   if(!nav.contains(e.target)||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
   const buttons=[...nav.querySelectorAll('button')],i=buttons.indexOf(e.target);
   const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;
   e.preventDefault();buttons[next].focus();buttons[next].click();
 });
 nav.firstChild.click();

 function labelEl(text){const span=el('span','cm-label'),m=/^(.*) · preview$/.exec(text);span.textContent=m?m[1]:text;if(m){const b=el('span','cm-badge','Preview');b.title='Shown with sample data until the game provides it';span.append(b)}return span}
 function segmented(parent,label,values,get,set){
   const row=el('div','cm-setting-line'),bar=el('div','cm-segments');
   bar.setAttribute('role','group');bar.setAttribute('aria-label',label);
   for(const [value,title] of values){
     const b=el('button','',title);b.type='button';b.onclick=()=>set(value);bar.append(b);
     refreshControls.push(()=>b.setAttribute('aria-pressed',String(get()===value)));
   }
   row.append(labelEl(label),bar);parent.append(row);
 }
 function choose(parent,key,label,labels){
   segmented(parent,label,choices[key].map((v,i)=>[v,labels[i]]),()=>opts[key],v=>{opts[key]=v;save()});
 }
 function toggle(parent,key,label){
   const wrap=el('label','cm-toggle'),cb=el('input','app-switch');cb.type='checkbox';
   cb.onchange=()=>{opts[key]=cb.checked;save()};refreshControls.push(()=>cb.checked=opts[key]);
   wrap.append(labelEl(label),cb);parent.append(wrap);
 }
 function slider(parent,key,label,min,max,step,unit,getValue=options=>options[key]){
   const wrap=el('label','cm-setting'),range=el('input'),out=el('output');range.type='range';
   Object.assign(range,{min,max,step});range.setAttribute('aria-label',label);
   range.oninput=()=>{opts[key]=Number(range.value);save()};
   refreshControls.push(()=>{range.value=getValue(opts);out.textContent=range.value+unit;});
   wrap.append(labelEl(label),range,out);parent.append(wrap);
 }
 function dummyTimer(parent,quick=false){
   choose(parent,'dummyTime','Dummy timer',['Off','30 s','60 s','90 s']);
   const row=parent.lastElementChild;
   row.classList.add('cm-dummy-option');
   if(quick)refreshControls.push(()=>row.hidden=opts.scope!=='dummy');
 }
 function filterControls(parent){
   choose(parent,'scope','Targets',['Bosses','All targets','Target Dummies']);
   choose(parent,'players','Players',['Party / Force','Me','Everyone']);
   const players=parent.lastElementChild;
   players.classList.add('cm-dummy-option');
   refreshControls.push(()=>players.hidden=timed(opts));
   dummyTimer(parent,true);
 }
 filterControls(find('.cm-quick'));
 // The meter follows your runs. The same switches are in Settings, under Data.
 const runs=find('.cm-runs'),where=el('span','cm-where');runs.querySelector('header').append(where);
 runs.hidden=!bridge;
 function runSwitches(parent,notes){
   for(const [key,label,note] of [['autoDetach','Detach in dungeons, Transcendence and raids','Opens by itself where you last placed it.'],
     ['autoDock','Dock again after the run','Only when it opened by itself.'],['openWorld','Measure world and Abyss bosses','Off: these fights are not measured or saved.']]){
     toggle(parent,key,label);const row=parent.lastElementChild;row.classList.add('cm-run-switch');
     if(notes)row.firstChild.append(el('small','',note));else row.title=note;
     if(key==='autoDock')refreshControls.push(()=>{row.querySelector('input').disabled=!opts.autoDetach;row.classList.toggle('cm-off',!opts.autoDetach)});
   }
 }
 runSwitches(runs,true);
 if(bridge)runSwitches(groups.Data,false);
 function drawPlace(){
   where.textContent=!place?.game?'Game not running':place.run?(place.name||runKinds[place.run]):run?'Loading':'Not in a run';
   const inside=!!(place?.game&&place.run);where.dataset.run=String(inside);where.style.setProperty('--where',inside?'#7fdcae':'var(--cm-muted)');
 }
 drawPlace();
 function follow(data){
   place=data;if(typeof data.open==='boolean'&&data.open!==detached)showDetached(data.open);
   const next=followRun(run,data,opts,{open:detached,own:ownPopup});run=next.key;drawPlace();
   if(next.act==='open'){ownPopup=true;if(preview)select(false);send('combat-window',true)}
   else if(next.act==='close')bridge?.postMessage({action:'combat-close'});
 }
 function showDetached(open){
   detached=open;if(!open)ownPopup=false;
   const d=find('.cm-detach');d.lastChild.textContent=open?'Dock':'Detach';d.title=open?'Dock the meter back into Companion':'Open the meter in its own window';d.classList.toggle('on',open);
 }
 dummyTimer(groups.Data);
 groups.Data.append(el('p','cm-dummy-note','Select Target Dummies for a solo test. Your first direct hit starts the timer. After each test, hits are ignored for 15 seconds. Your next direct hit then starts a new test. Name each result under Training.'));
 const hint=el('span','cm-dummy-note','Solo test · 15 s cooldown between tests');
 find('.cm-quick').append(hint);
 refreshControls.push(()=>hint.hidden=!timed(opts));
 choose(groups.Data,'keep','Keep other fights',['Until next','10 s','30 s','60 s','120 s']);
 choose(groups.Data,'metric','Measure',['Damage','Healing','Damage taken']);
 const chipRow=el('div','cm-setting-line cm-chip-line'),chips=el('div','cm-chips');chips.setAttribute('role','group');chips.setAttribute('aria-label','Columns');chipRow.append(labelEl('Columns'),chips);groups.Data.append(chipRow);
 for(const [key,label] of [['dps','Per second'],['share','Share'],['total','Total'],['crit','Critical hits'],['multi','Multi-hit']]){
   const b=el('button','',label);b.type='button';chips.append(b);b.onclick=()=>{opts[key]=!opts[key];save()};
   refreshControls.push(()=>{b.setAttribute('aria-pressed',String(opts[key]));b.hidden=opts.metric!=='damage'&&['crit','multi'].includes(key);});
 }
 find('.cm-reset').onclick=()=>send('combat-reset');
 toggle(groups.Layout,'showHeader','Show meter header');
 toggle(groups.Layout,'brand','XIAN Companion name');
 toggle(groups.Layout,'timer','Fight timer');
 slider(groups.Layout,'rows','Visible members',1,12,1,'');
 slider(groups.Layout,'width','Meter width',280,640,10,' px');
 slider(groups.Layout,'gap','Row spacing',0,10,1,' px');
 for(const [key,label] of [['power','Combat power'],['columns','Column headings'],['icons','Class icons'],['grades','Dungeon grades · preview'],['nameEffects','Name effects · preview']])toggle(groups.Layout,key,label);
 toggle(groups.Boss,'target','Show boss or target');
 choose(groups.Boss,'hp','Boss HP',['Percentage','Total HP','Hidden']);
 toggle(groups.Boss,'targetDetails','Enrage timer · preview');toggle(groups.Boss,'stagger','Stagger gauge · preview');
 for(const [key,label] of [['ap','Abyss Points gained · preview'],['rank','Rank Points gained · preview'],['resources','Odyle Energy'],['ping','Server latency'],['footerDamage','Group total'],['hideZero','Hide energy at zero']])toggle(groups.Footer,key,label);
 toggle(groups.Text,'showSummary','Show overall DPS');
 slider(groups.Text,'summarySize','Overall DPS size',10,36,1,' px',summarySize);
 choose(groups.Text,'summaryWeight','Overall DPS weight',['Regular','Medium','Semibold','Bold','Extra bold']);
 slider(groups.Text,'size','Base text size',11,17,1,' px');
 for(const [id,label,ratio] of textFields){
   const row=el('div','cm-font-row'),bold=el('button','','B'),minus=el('button','','−'),plus=el('button','','+'),color=el('input'),num=el('output');
   for(const [b,action] of [[bold,'Bold'],[minus,'Decrease size'],[plus,'Increase size']]){
     b.type='button';b.setAttribute('aria-label',action+' · '+label);
   }
   bold.onclick=()=>{opts.fonts[id].bold=!opts.fonts[id].bold;save()};
   for(const [b,delta] of [[minus,-1],[plus,1]])b.onclick=()=>{opts.fonts[id].offset=bounded(opts.fonts[id].offset+delta,-3,5,0);save()};
   color.type='color';color.setAttribute('aria-label','Colour · '+label);color.oninput=()=>{opts.fonts[id].color=color.value;save()};
   refreshControls.push(()=>{const f=opts.fonts[id];bold.setAttribute('aria-pressed',String(f.bold));num.textContent=Math.round(opts.size*ratio+f.offset);
     minus.disabled=f.offset<=-3;plus.disabled=f.offset>=5;color.value=f.color;});
   row.append(el('span','',label),bold,minus,num,plus,color);groups.Text.append(row);
 }
 choose(groups.Style,'contrast','Class colours',['Normal','Bright','Faded']);toggle(groups.Style,'colour','Use class colours');
 slider(groups.Style,'radius','Corner radius',0,20,1,' px');
 toggle(groups.Style,'border','Show border');
 toggle(groups.Style,'backdrop','Fill gaps behind the rows');
 const backRow=el('div','cm-setting-line cm-border-colour'),backLabel=el('label','','Fill colour'),backSwatch=el('input');
 backSwatch.id='cm-backdrop-colour';backSwatch.type='color';backLabel.htmlFor=backSwatch.id;backSwatch.oninput=()=>{opts.backdropColor=backSwatch.value;save()};
 backRow.append(backLabel,backSwatch);groups.Style.append(backRow);
 slider(groups.Style,'backdropOpacity','Fill strength',10,100,1,'%');const backSlider=groups.Style.lastElementChild;
 refreshControls.push(()=>{backRow.hidden=backSlider.hidden=!opts.backdrop;backSwatch.value=opts.backdropColor});
 const borderRow=el('div','cm-setting-line cm-border-colour'),borderLabel=el('label','','Border colour');
 const swatch=el('input'),themeBorder=el('button','','Use theme colour');
 swatch.id='cm-border-colour';swatch.type='color';borderLabel.htmlFor=swatch.id;
 swatch.oninput=()=>{opts.borderColor=swatch.value;save()};
 themeBorder.type='button';themeBorder.onclick=()=>{opts.borderColor=null;save()};
 borderRow.append(borderLabel,swatch,themeBorder);groups.Style.append(borderRow);
 const refreshBorder=()=>{
   borderRow.hidden=!opts.border;
   swatch.value=opts.borderColor??getComputedStyle(section).getPropertyValue('--cm-frame').trim();
   themeBorder.disabled=!opts.borderColor;
 };
 refreshControls.push(refreshBorder);
 slider(groups.Style,'shadow','Drop shadow',0,100,1,'%');
 slider(groups.Style,'background','Row background',25,100,1,'%');slider(groups.Style,'opacity','Opacity',40,100,1,'%');toggle(groups.Style,'fade','Dim after combat');
 reset.onclick=()=>{undoColours=null;opts=settings();save()};
 refreshControls.forEach(fn=>fn());
 find('.cm-detach').onclick=()=>{if(bridge)send(detached?'combat-dock':'combat-window');else help.textContent='Open Companion on Windows to detach the meter.';};
 bridge?.addEventListener('message',({data})=>{
   if(data?.type==='combat-position'){try{localStorage.setItem(positionKey,JSON.stringify({x:data.x,y:data.y}))}catch{}return;}
   if(data?.type==='combat-detached'){showDetached(data.open===true);return;}
   if(data?.type==='combat-place'){follow(data);return;}
   if(data?.type==='combat-window-status'){help.textContent=data.text;return;}
   if(data?.type==='combat-history-changed'){
     window.XianEclipsePerformance?.changed(data.revision);
     return;
   }
   if(data?.type==='combat-history'){
     // Home uses only the saved personal damage. Don't build up to 100 hidden
     // party tables while reading it, or lose an update when the meter opens.
     if(active)showHistory(data.records,data.skills);
     else if(historyRevision!==data.revision)deferredHistory=[data.records,data.skills];
     historyRevision=data.revision;requestedRevision=null;
     window.XianEclipsePerformance?.accept(data);
     return;
   }
   if(data?.type!=='combat-state')return;
   if(active&&historyRevision!==data.historyRevision&&requestedRevision!==data.historyRevision){requestedRevision=data.historyRevision;send('combat-history');}
   const status=find('.cm-status-text');status.dataset.live=String(data.connected===true);
   const character=data.character||'Character';
   status.textContent=data.connected?(data.reading?.active?'In combat · '+character:character+' connected · ready for combat'):'Waiting for your character';
   if(!preview&&timed(opts)&&data.connected){
     const phase=trainingStatus(data.reading?.testSeconds===Number(opts.dummyTime)?data.reading:null);
     status.textContent=character+' · '+(phase==='Complete'?'Complete · Hit to restart':phase==='Ready'?'Ready for test':phase);
   }
   if(data.savePending)status.textContent+=' · history save pending';
   const signature=JSON.stringify(data);state=data;
   if(active&&!preview&&signature!==lastReading)draw();lastReading=signature;
 });
 new MutationObserver(()=>{refreshBorder();refreshColours();send('combat-style')}).observe(document.documentElement,{attributes:true,attributeFilter:['data-dashboard-theme','data-eclipse-color']});
 let initialPreview=false;try{initialPreview=localStorage.getItem('xian-combat-source')==='preview'}catch{}
 select(initialPreview);
 return {open(id){
   const was=active;active=id===section.id;
   if(active&&deferredHistory){showHistory(...deferredHistory);deferredHistory=null}
   if(active&&!was&&preview){select(false);return}
   poll();if(active)draw();
 }};
}
window.XianCombatMeter={mount:(main,sections,after)=>window.XianPhonePages.fights({main,sections,after,el,drawLatest,mountHistory})};
if(document.body?.classList.contains('cm-detached')){
 let preview=true,opts=settings(),state=null,signature='';
 const host=document.getElementById('meter');
 let pendingFrame=false;
 function fit(){
   if(pendingFrame)return;
   pendingFrame=true;queueMicrotask(reportFrame);
 }
 function reportFrame(){
   pendingFrame=false;
   const meterBox=host.querySelector('.cm-meter.cm-has-backdrop');const rows=meterBox?[(r=>[r.left,r.top,r.width,r.height,opts.radius])(meterBox.getBoundingClientRect())]:[...host.querySelectorAll('.cm-meter > *')].map(n=>{const r=n.getBoundingClientRect();return [r.left,r.top,r.width,r.height,n.classList.contains('cm-grade-caption')?0:opts.radius]});
   if(!rows.length)return;
   function buttonBounds(selector){
     const r=host.querySelector(selector)?.getBoundingClientRect();
     return r?[r.x,r.y,r.width,r.height]:null;
   }
   bridge?.postMessage({rows,scale:devicePixelRatio,shadow:Math.round(opts.shadow*opts.opacity/100),
     dock:buttonBounds('.cm-dock'),reset:buttonBounds('.cm-fight-reset')});
 }
 host.addEventListener('pointerdown',e=>{if(e.button===0&&!e.target.closest('button')){e.preventDefault();bridge?.postMessage('combat-drag');}});
 window.addEventListener('resize',fit);new ResizeObserver(fit).observe(host);
 host.addEventListener('load',fit,true);

 bridge?.addEventListener('message',({data})=>{
   if(data.type==='combat-action-hover'){
     document.body.dataset.hoverAction=data.action||'';fit();return;
   }
   if(data.type==='combat-style'){
     opts=settings(data.options);preview=data.options.preview===true;
     document.documentElement.dataset.dashboardTheme=data.options.dark?'questlog':'blue';
     document.documentElement.toggleAttribute('data-eclipse-color',data.options.eclipse===true);
     if(!preview)bridge.postMessage('combat-read');
   }else if(data.type==='combat-state'){
     const next=JSON.stringify(data);if(signature===next)return;signature=next;state=data;
   }else return;
   render(host,state,opts,preview);fit();
 });
 bridge?.postMessage('combat-ready');
}
})();

window.XianAsk = { mount(main,sections,nav,armory) {
 'use strict';
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
 const icon=d=>{const n=document.createElementNS('http://www.w3.org/2000/svg','svg');n.setAttribute('viewBox','0 0 24 24');n.setAttribute('aria-hidden','true');n.innerHTML='<path d="'+d+'"/>';return n};
 const button=(label,action,cls='btn')=>{const b=el('button',cls,label);b.type='button';b.onclick=action;return b};
 const bridge=window.XianAskBridge||window.chrome?.webview,post=(command,fields={})=>bridge?.postMessage({action:'ask-xian',command,...fields});
 const page=el('section','section ask-page');page.id='ask-xian';sections.push(page);main.append(page);
 const link=el('a');link.href='#ask-xian';link.append(el('span','nav-ico'),el('span','','Daeva Assistant'));nav.append(link);
 const heading=el('header','ask-heading'),intro=el('div');intro.append(el('h1','desktop-page-title','Daeva Assistant'));
 const modelBadge=el('span','ask-model-badge');intro.append(modelBadge);
 const newChat=button('New chat',resetChat,'btn ask-new-chat');newChat.prepend(icon('M12 20h8M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z'));heading.append(intro,newChat);page.append(heading);
 const usageKey='xian.ask.usage.v1';
 let usage={budget:null,sinceBudget:0,months:{}};
 try{const u=JSON.parse(localStorage.getItem(usageKey)||'null');if(u&&typeof u==='object')usage={budget:Number(u.budget)>0?Number(u.budget):null,sinceBudget:Number(u.sinceBudget)||0,months:u.months&&typeof u.months==='object'?u.months:{}}}catch{}
 const usageBox=el('details','ask-usage'),usageSummary=el('summary'),usagePanel=el('div','ask-usage-panel');
 usageSummary.title='Usage and budget';usageBox.append(usageSummary,usagePanel);
 const money=v=>'$'+(v<100?v.toFixed(2):v.toFixed(0));
 const monthKey=()=>new Date().toISOString().slice(0,7);
 function saveUsage(){try{localStorage.setItem(usageKey,JSON.stringify(usage))}catch{}}
 function addUsage(cost){
  if(!(cost>0))return;const m=usage.months[monthKey()]||(usage.months[monthKey()]={cost:0,questions:0});
  m.cost+=cost;m.questions++;usage.sinceBudget+=cost;saveUsage();renderUsage();
 }
 // Usage ring like Claude's limit indicator: the share of the entered credit that is used.
 const ring=(size,used,width)=>{
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),r=(size-width)/2,c=2*Math.PI*r;
  svg.setAttribute('viewBox','0 0 '+size+' '+size);svg.setAttribute('width',size);svg.setAttribute('height',size);svg.setAttribute('aria-hidden','true');svg.classList.add('ask-ring');
  const track='<circle class="ask-ring-track" cx="'+size/2+'" cy="'+size/2+'" r="'+r+'" stroke-width="'+width+'"/>';
  const arc=used==null?'':'<circle class="ask-ring-fill" cx="'+size/2+'" cy="'+size/2+'" r="'+r+'" stroke-width="'+width+'" stroke-dasharray="'+(c*Math.min(1,used)).toFixed(2)+' '+c.toFixed(2)+'" transform="rotate(-90 '+size/2+' '+size/2+')"/>';
  svg.innerHTML=track+arc;return svg;
 };
 function renderUsage(){
  const m=usage.months[monthKey()]||{cost:0,questions:0},all=Object.values(usage.months);
  const totalQ=all.reduce((a,x)=>a+(x.questions||0),0),totalC=all.reduce((a,x)=>a+(x.cost||0),0),avg=totalQ?totalC/totalQ:0;
  const left=usage.budget!=null?Math.max(0,usage.budget-usage.sinceBudget):null;
  const used=usage.budget!=null?Math.min(1,usage.sinceBudget/usage.budget):null,pct=used==null?null:Math.round(used*100);
  const level=used==null?'none':used>=.95?'out':used>=.8?'low':'ok';
  usageBox.dataset.level=level;
  // Header: only the ring; the numbers show on hover and in the panel.
  const tip=used==null?'Usage · set your credit to track it':pct+'% of credit used · '+money(left)+' left';
  usageSummary.replaceChildren(ring(18,used,2.5));usageSummary.dataset.tip=tip;usageSummary.setAttribute('aria-label',tip);usageSummary.removeAttribute('title');
  const top=el('div','ask-usage-top'),gauge=el('div','ask-usage-gauge'),copy=el('div');
  gauge.append(ring(52,used,5),el('span','',pct==null?'—':pct+'%'));
  if(left!=null)copy.append(el('p','ask-usage-big',money(left)+' left'),el('small','','of '+money(usage.budget)+' credit'+(avg>0?' · about '+Math.floor(left/avg).toLocaleString('en')+' questions':'')));
  else copy.append(el('p','ask-usage-big','Track your credit'),el('small','','Enter what you bought to see what is left.'));
  top.append(gauge,copy);
  const stats=el('dl');
  for(const [k,v] of [['This month',money(m.cost)],['Questions this month',String(m.questions)],['Average per question',avg?'$'+avg.toFixed(3):'—']])stats.append(el('dt','',k),el('dd','',v));
  const budgetForm=el('form','ask-usage-form'),group=el('label','ask-money'),field=el('input'),save=el('button','ask-usage-save','Save');
  field.type='number';field.min='1';field.step='1';field.inputMode='decimal';field.placeholder='20';field.value=usage.budget??'';field.setAttribute('aria-label','Credit you bought, in dollars');save.type='submit';save.disabled=true;
  field.oninput=()=>{save.disabled=String(usage.budget??'')===field.value.trim()};
  group.append(el('span','','$'),field);
  budgetForm.append(el('span','ask-usage-label','Credit bought'),group,save);
  budgetForm.onsubmit=e=>{e.preventDefault();const v=Number(field.value);usage.budget=v>0?v:null;usage.sinceBudget=0;saveUsage();renderUsage()};
  const note=el('small','ask-usage-note','Estimated on this PC. Save again after each top-up. ');
  const exact=el('a','','Exact balance ↗');exact.href='https://platform.claude.com/settings/billing';exact.target='_blank';exact.rel='noopener noreferrer';note.append(exact);
  usagePanel.replaceChildren(el('strong','','Usage'),top,stats,budgetForm,note);
 }
 renderUsage();
 const setup=el('details','ask-setup'),summary=el('summary'),steps=el('div','ask-steps');
 // API connections sit behind a gear next to the usage ring.
 summary.append(icon('M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'));summary.setAttribute('aria-label','API connections');summary.dataset.tip='API connections';
 setup.append(summary,steps);page.append(setup);
 const connections={};
 function connectRow(provider,n,purpose,url){
  const row=el('div','ask-step'),copy=el('div'),title=el('strong','',n+'. '+provider);
  const account=el('a','','Create a key ↗');account.href=url;account.target='_blank';account.rel='noopener noreferrer';
  copy.append(title,el('small','',purpose),account);
  const edit=button('Enter key',()=>post('key',{provider})),status=el('small');
  const actions=el('div','ask-step-actions');actions.append(status,edit);
  row.append(copy,actions);steps.append(row);connections[provider]={status,edit};
 }
 connectRow('Anthropic',1,'Powers the chat with Claude. Create a key in the Claude Console and add credit, then choose Enter key.','https://platform.claude.com/settings/keys');
 const modelRow=el('label','ask-step ask-model'),modelCopy=el('div'),modelPick=el('select');
 modelCopy.append(el('strong','','2. Model'),el('small','','Opus answers best, Haiku costs the least. You can switch at any time.'));
 modelPick.setAttribute('aria-label','Claude model');modelPick.onchange=()=>post('model',{model:modelPick.value});
 modelRow.append(modelCopy,modelPick);steps.append(modelRow);
 const stream=el('div','ask-stream');stream.setAttribute('role','log');stream.setAttribute('aria-label','Conversation');page.append(stream);
 const blank=el('div','ask-welcome'),spark=el('span','ask-spark');spark.setAttribute('aria-hidden','true');
 blank.append(spark,el('h2','','How can I help?'),el('p','','Boss guides, patch notes and advice based on your own characters.'));const suggestions=el('div','ask-suggestions');blank.append(suggestions);stream.append(blank);
 const form=el('form','ask-compose'),input=el('textarea');input.rows=1;input.maxLength=4000;input.placeholder='Ask anything, or paste a screenshot…';input.setAttribute('aria-label','Your question');
 const tools=el('div','ask-tools'),options=el('div','ask-options'),actions=el('div','ask-actions');
 function checkbox(label,checked){const wrap=el('label'),check=el('input');check.type='checkbox';check.checked=checked;wrap.append(check,document.createTextNode(label));options.append(wrap);return check}
 const useCharacter=checkbox('Use my characters',true),character=el('select');character.setAttribute('aria-label','Character for advice');options.append(character);
 const characterOptions=el('div','ask-character-options');options.append(characterOptions);characterOptions.append(useCharacter.parentElement,character);
 const web=checkbox('Web search',true);useCharacter.onchange=()=>controls();
 const send=el('button','ask-send');send.type='submit';send.setAttribute('aria-label','Send');send.title='Send (Enter)';send.append(icon('M12 19V5M5 12l7-7 7 7'));
 const stop=button('',()=>{cancelCurrent();feedback.textContent='Stopped.'},'ask-send ask-stop');stop.setAttribute('aria-label','Stop');stop.title='Stop';stop.append(icon('M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Z'));stop.hidden=true;
 const tray=el('div','ask-attachments');tray.hidden=true;
 const picker=el('input');picker.type='file';picker.accept=window.XianUploads.accept(true);picker.multiple=true;picker.hidden=true;
 const attach=button('',()=>picker.click(),'ask-attach');attach.append(icon('M21.4 11.1 12.6 19.9a5.5 5.5 0 0 1-7.8-7.8l8.5-8.5a3.7 3.7 0 0 1 5.2 5.2l-8.5 8.5a1.8 1.8 0 0 1-2.6-2.6l7.8-7.8'));
 attach.setAttribute('aria-label','Add a picture');attach.title='Add a picture (or paste one)';
 actions.append(stop,send);tools.append(attach,actions);form.append(tray,input,tools,picker);page.append(form);
 // Pictures: up to four, scaled so the long side is at most 1568 px (Claude's recommended size), sent as base64.
 const MAX_PICTURES=4,MAX_SIDE=1568;let attachments=[],lastAttachments=[];
 async function encode(file){
  const bitmap=await createImageBitmap(file),scale=Math.min(1,MAX_SIDE/Math.max(bitmap.width,bitmap.height));
  const draw=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);return c};
  const full=draw(bitmap.width*scale,bitmap.height*scale);
  let type='image/png',url=full.toDataURL(type);
  if(url.length>4_800_000){type='image/jpeg';url=full.toDataURL(type,.88)}
  const t=Math.min(1,240/Math.max(bitmap.width,bitmap.height)),thumb=draw(bitmap.width*t,bitmap.height*t).toDataURL('image/jpeg',.78);
  bitmap.close?.();return {type,data:url.slice(url.indexOf(',')+1),thumb};
 }
 async function addPictures(files){
  const images=[...files].map(f=>window.XianUploads.file(f,true)).filter(Boolean);
  if(!images.length)return false;
  for(const file of images){
   if(attachments.length>=MAX_PICTURES){feedback.textContent='You can add up to '+MAX_PICTURES+' pictures.';break}
   try{attachments.push(await encode(file))}catch{feedback.textContent='This picture could not be read.'}
  }
  renderTray();controls();input.focus();return true;
 }
 function renderTray(){
  tray.replaceChildren(...attachments.map((a,i)=>{
   const item=el('div','ask-attachment'),img=el('img');img.src=a.thumb;img.alt='Picture '+(i+1);
   const remove=button('',()=>{attachments.splice(i,1);renderTray();controls();input.focus()},'ask-attachment-remove');
   remove.append(icon('M7 7l10 10M17 7 7 17'));remove.setAttribute('aria-label','Remove picture '+(i+1));
   item.append(img,remove);return item}));
  tray.hidden=!attachments.length;
 }
 picker.onchange=()=>{addPictures(picker.files);picker.value=''};
 input.addEventListener('paste',e=>{
  const files=[...(e.clipboardData?.files||[])];if(!files.some(f=>window.XianUploads.file(f,true)))return;
  if(!e.clipboardData.getData('text/plain'))e.preventDefault();addPictures(files);
 });
 form.addEventListener('dragover',e=>{if([...e.dataTransfer.items].some(i=>i.kind==='file')){e.preventDefault();form.classList.add('ask-dragging')}});
 form.addEventListener('dragleave',e=>{if(!form.contains(e.relatedTarget))form.classList.remove('ask-dragging')});
 form.addEventListener('drop',e=>{form.classList.remove('ask-dragging');if(e.dataTransfer.files.length){e.preventDefault();addPictures(e.dataTransfer.files)}});
 const feedback=el('p','ask-feedback');feedback.setAttribute('role','status');page.append(feedback);
 const disclaimer=el('p','ask-disclaimer','Daeva Assistant can make mistakes. Check important details in game.');
 function grow(){input.style.height='auto';input.style.height=Math.min(input.scrollHeight,220)+'px'}
 let thinking=null;
 function working(text){
  if(!busy){thinking?.remove();thinking=null;return}
  if(!thinking){thinking=el('article','ask-message assistant ask-thinking');const dots=el('span','ask-dots');dots.append(el('i'),el('i'),el('i'));const line=el('div','ask-thinking-line');line.append(dots,el('span','ask-thinking-text'));thinking.append(avatar(),line);stream.append(thinking)}
  thinking.querySelector('.ask-thinking-text').textContent=text;stream.scrollTop=stream.scrollHeight;
 }
 function avatar(){const a=el('span','ask-avatar');a.setAttribute('aria-hidden','true');return a}
 let state={anthropic:false},configured=false,pending=0,sequence=0,exchanges=[],lastQuestion='',busy=false;
 const layout=el('div','ask-layout'),conversation=el('div','ask-conversation'),side=el('aside','ask-history');
 const historyTitle=el('h2','','Chats'),historyList=el('div','ask-history-list');
 const headActions=el('div','ask-head-actions');headActions.append(usageBox,setup,newChat);usageBox.ontoggle=()=>{if(usageBox.open)setup.open=false};setup.ontoggle=()=>{if(setup.open)usageBox.open=false};heading.append(headActions);side.append(historyTitle,historyList);const frame=el('div','ask-stream-frame');frame.append(stream);const footer=el('div','ask-footer');footer.append(options,disclaimer);conversation.append(frame,form,footer,feedback);layout.append(conversation,side);page.append(layout);
 // Popups close on a click or tap anywhere outside them, and on Escape.
 document.addEventListener('pointerdown',e=>{
  for(const box of [usageBox,setup])if(box.open&&!box.contains(e.target)&&!(box===setup&&e.target.closest?.('.ecn-settings[aria-controls="ecn-api"]')))box.open=false;
  if(editingChat&&!e.target.closest?.('.ask-history-row'))cancelEdit();
 });
 document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  for(const box of [usageBox,setup])if(box.open){
   box.open=false;
   const proxy=box===setup&&document.querySelector('.ecn-settings[aria-controls="ecn-api"]');
   (proxy||box.querySelector('summary')).focus({preventScroll:true});
  }
 });
 function cancelEdit(){editingChat=null;historyMenu()}
 const storageKey='xian.ask.conversations.v1';let chats=[],active=null,applyingSync=false;
 try{
  const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');
  if(Array.isArray(saved.chats))chats=saved.chats.filter(c=>c&&Array.isArray(c.turns)&&typeof c.title==='string');
  // Chats from before sync carry no edit time; give them one so they reach the other devices.
  const start=Date.now();chats.forEach((c,i)=>{if(!Number.isInteger(c.updatedAt))c.updatedAt=start-i});
  active=chats.find(c=>c.id===saved.active)||null;
 }catch{}
 function persist(){
  try{localStorage.setItem(storageKey,JSON.stringify({chats,active:active?.id}));if(!applyingSync)window.XianPrivate?.changed('chats')}
  catch{historyTitle.textContent='Chats · storage unavailable'}
 }
 let editingChat=null;
 function historyMenu(){
  historyList.replaceChildren();
  for(const chat of chats){
   const b=button(chat.title,()=>openChat(chat),'ask-history-item');
   b.title=chat.title;b.disabled=busy;b.setAttribute('aria-current',String(chat===active));const row=el('div','ask-history-row');
   const tools=el('div','ask-chat-tools');
   const renameIcon=button('',()=>{editingChat={id:chat.id,mode:'rename'};historyMenu()},'ask-chat-more');renameIcon.append(icon('M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3ZM14 8l2 2'));
   const deleteIcon=button('',()=>{editingChat={id:chat.id,mode:'delete'};historyMenu()},'ask-chat-more ask-chat-trash');deleteIcon.append(icon('M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3'));
   renameIcon.setAttribute('aria-label','Rename '+chat.title);renameIcon.title='Rename';deleteIcon.setAttribute('aria-label','Delete '+chat.title);deleteIcon.title='Delete';
   renameIcon.disabled=deleteIcon.disabled=busy;tools.append(renameIcon,deleteIcon);
   row.append(b,tools);historyList.append(row);
   if(editingChat?.id!==chat.id||busy)continue;
   const panel=el('div','ask-chat-panel');
   const close=()=>{editingChat=null;historyMenu()};
   panel.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();close()}};
   const rename=()=>{
    const field=el('input');field.value=chat.title;field.maxLength=80;field.setAttribute('aria-label','Chat name');
    const save=()=>{const title=field.value.trim();if(!title){field.focus();return}chat.title=title;chat.updatedAt=Date.now();persist();close()};
    field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();save()}};
    const saveName=button('Save',save);saveName.classList.add('ask-rename-save');saveName.prepend(icon('m5 12 4 4L19 6'));
    panel.replaceChildren(field,saveName,button('Cancel',close));row.append(panel);field.select();
   };
   const remove=()=>{
    const cancel=button('Cancel',close);
    panel.replaceChildren(el('span','','Delete this chat?'),cancel,button('Delete',()=>{
     editingChat=null;chats=chats.filter(c=>c!==chat);window.XianPrivate?.deleted('chats',chat.id);
     if(active===chat)resetChat();else{persist();historyMenu()}
     input.focus();
    },'btn ask-delete'));row.append(panel);cancel.focus();
   };
   editingChat.mode==='rename'?rename():remove();

  }
 }
 function openChat(chat){
  editingChat=null;
  if(busy)return;
  active=chat;stream.replaceChildren(blank);exchanges=[];input.value='';feedback.textContent='';
  roster();useCharacter.checked=chat.personal!==false;character.value=chat.character||'XIAN';
  attachments=[];renderTray();
  for(const t of chat.turns){show(t.role,t.text,t.sources,t.images);if(!t.localOnly)exchanges.push({role:t.role,text:t.text||'(shared a picture)'})}
  persist();controls();
 }
 function record(role,text,sources,localOnly=false,images){
  if(!active){
   active={id:crypto.randomUUID(),title:(text||'Picture').slice(0,80),personal:useCharacter.checked,character:character.value,turns:[]};
   chats.unshift(active);
  }
  active.turns.push({role,text,sources,localOnly,...(images?.length?{images}:{})});active.updatedAt=Date.now();persist();historyMenu();
 }
 function roster(){
  const name=character.value||'XIAN',names=window.XianRoster?.names()||['XIAN'];
  character.replaceChildren(...names.map(n=>new Option(n,n)));character.value=names.includes(name)?name:'XIAN';
 }
 function controls(){
  send.disabled=busy||!state.anthropic||(!input.value.trim()&&!attachments.length);attach.disabled=busy;
  stop.hidden=!busy;send.hidden=busy;useCharacter.disabled=busy;character.disabled=busy||!useCharacter.checked;
  historyMenu();web.disabled=busy;newChat.disabled=busy||!stream.querySelector('.ask-message');
 }
 function cancelCurrent(){if(!busy)return;post('cancel');pending=0;busy=false;working();if(!input.value)input.value=lastQuestion;if(!attachments.length){attachments=lastAttachments;renderTray()}grow();controls()}
 function resetChat(){
  cancelCurrent();editingChat=null;active=null;persist();exchanges=[];lastQuestion='';stream.replaceChildren(blank);input.value='';feedback.textContent='';attachments=[];renderTray();controls();
 }
 function formatMessage(role,text){
  if(role==='user')return el('p','',text);
  const body=el('div','ask-answer');let list=null;
  for(const line of text.split(/\r?\n/)){
   const bullet=/^\s*[-*] /,heading=/^#{1,6} /;
   if(!bullet.test(line))list=null;
   if(!line.trim())continue;
   if(bullet.test(line)&&!list){list=el('ul');body.append(list)}
   const block=el(list?'li':heading.test(line)?'h3':'p');
   // Markdown links, bare web addresses, inline code, bold and italic.
   for(const part of line.replace(bullet,'').replace(heading,'').split(/(\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<>()\[\]]+|`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g)){
    const md=/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(part);
    if(md||/^https?:\/\//.test(part)){
     let href=md?md[2]:part,tail='';
     if(!md){const m=/[.,;:!?'"]+$/.exec(href);if(m){tail=m[0];href=href.slice(0,-tail.length)}}
     let url=null;try{url=new URL(href)}catch{}
     if(url&&/^https?:$/.test(url.protocol)){const link=el('a','ask-link',md?md[1]:href);link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';link.title=url.href;block.append(link)}
     else block.append(document.createTextNode(md?md[1]:href));
     if(tail)block.append(document.createTextNode(tail));
    }
    else if(part.length>2&&part.startsWith('`')&&part.endsWith('`'))block.append(el('code','',part.slice(1,-1)));
    else if(part.startsWith('**')&&part.endsWith('**'))block.append(el('strong','',part.slice(2,-2)));
    else if(part.startsWith('*')&&part.endsWith('*')&&part.length>2)block.append(el('em','',part.slice(1,-1)));
    else {
     const previous=block.lastChild;
     const needsSpace=previous?.nodeType===1&&/:$/.test(previous.textContent)&&/^\p{L}/u.test(part);
     block.append(document.createTextNode(needsSpace?' '+part:part));
    }
   }
   (list||body).append(block);
  }
  return body;
 }
 function show(role,text,sources,images){
  blank.remove();thinking?.remove();thinking=null;const bubble=el('article','ask-message '+role);
  if(role==='user'){
   const wrap=el('div','ask-user');
   if(images?.length){const pics=el('div','ask-user-images');for(const src of images){if(!/^data:image\/jpeg;base64,/.test(src))continue;const img=el('img');img.src=src;img.alt='Pasted picture';pics.append(img)}wrap.append(pics)}
   if(text)wrap.append(formatMessage(role,text));bubble.append(wrap);
  }
  else{const body=el('div','ask-body');body.append(el('strong','ask-speaker','Daeva Assistant'),formatMessage(role,text));bubble.append(avatar(),body);
   const copy=button('Copy',()=>navigator.clipboard?.writeText(text).then(()=>{copy.textContent='Copied';setTimeout(()=>copy.textContent='Copy',1500)}),'ask-copy');body.append(copy)}
  if(sources?.length){
   const list=el('div','ask-sources');
   for(const [i,s] of sources.entries()){
    let url;try{url=new URL(s.url)}catch{continue}if(url.protocol!=='https:')continue;
    const a=el('a','','['+(i+1)+'] '+(s.title||url.hostname));a.href=url.href;a.rel='noopener noreferrer';a.target='_blank';list.append(a);
   }(bubble.querySelector('.ask-body')||bubble).insertBefore(list,bubble.querySelector('.ask-copy'));
  }
  stream.append(bubble);while(stream.children.length>24)stream.firstElementChild.remove();stream.scrollTop=stream.scrollHeight;
 }
 function submit(){
  const text=input.value.trim();if((!text&&!attachments.length)||busy||!state.anthropic)return;
  const q=text||'What do you see in this picture? Explain it for AION 2.',pictures=attachments;
  const id=++sequence;pending=id;busy=true;controls();
  try{
   const thumbs=pictures.map(a=>a.thumb);lastQuestion=text;lastAttachments=pictures;attachments=[];renderTray();
   record('user',text,null,false,thumbs);show('user',text,null,thumbs);input.value='';grow();feedback.textContent='';working(pictures.length?'Looking at your picture…':'Thinking…');
   if(active){active.personal=useCharacter.checked;active.character=character.value;persist()}
   post('send',{id,question:q,character:character.value,useData:useCharacter.checked,web:web.checked,history:exchanges.slice(-20),images:pictures.map(({type,data})=>({type,data}))});
  }catch(e){if(id===pending){busy=false;pending=0;feedback.textContent=e.message||'Could not prepare your question.';controls()}}
 }
 // Claude asks for app data while it works on an answer; reply with JSON for that one call.
 const appTools={
  async list_characters(){return {main:window.XianRoster.main,characters:window.XianRoster.names(),selectedInChat:character.value}},
  async get_character({name}){
   const names=window.XianRoster.names(),match=names.find(n=>n.toLowerCase()===String(name||'').trim().toLowerCase());
   if(!match)return {error:'Unknown character',characters:names};
   let profile=null;
   try{profile=await (match===window.XianRoster.main?armory.askProfile():window.XianRoster.askProfile(match))}catch{}
   return {character:match,server:'Bakarma · EU Elyos',isMain:match===window.XianRoster.main,profile:profile??'No saved profile yet',readings:window.XianChecklist.askReadings(match)};
  }
 };
 async function runTool(m){
  let result;
  try{
   if(m.id!==pending||!useCharacter.checked||!Object.hasOwn(appTools,m.name))throw Error('This data is not available.');
   working(m.name==='get_character'?'Reading '+(m.input?.name||'character')+'…':'Checking your characters…');
   result=JSON.stringify(await appTools[m.name](m.input||{}));
  }catch(e){result=JSON.stringify({error:e.message||'Could not read app data.'})}
  post('tool-result',{call:m.call,result});
 }
 form.onsubmit=e=>{e.preventDefault();submit()};
 input.oninput=()=>{grow();controls()};input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!send.disabled)submit()}};
 for(const [label,prompt] of [
  ['Today’s priorities','What should I focus on today?'],
  ['Boss mechanics','Find a current Global guide to Eternal Ludra and explain the orb mechanic.'],
  ['My next upgrade','Which equipment roll should I improve first for PvE, and why?'],
  ['Season energy','Can I spend energy today according to my Season 2 plan?']]){
  const card=button('',()=>{if(busy)return;input.value=prompt;grow();controls();input.focus()},'ask-suggestion');card.append(el('strong','',label),el('span','',prompt));suggestions.append(card);
 }
 bridge?.addEventListener('message',({data:m})=>{
  if(m?.type==='ask-status'){
   if(!configured)setup.open=!m.anthropic;
   const connected=!!m.anthropic,row=connections.Anthropic;
   row.status.textContent=connected?'Connected':'Not connected';row.status.dataset.connected=String(connected);row.edit.textContent=connected?'Manage key':'Enter key';
   if(Array.isArray(m.models))modelPick.replaceChildren(...m.models.map(x=>new Option(x.label,x.id)));
   modelPick.value=m.model;modelBadge.textContent=(m.models||[]).find(x=>x.id===m.model)?.label.split(' · ')[0]||'';modelBadge.hidden=!connected;
   state=m;configured=true;controls();
  }else if(m?.type==='ask-tool')runTool(m);
  else if(m?.type==='ask-result'&&m.id===pending){
   busy=false;pending=0;
   if(m.error){working();feedback.textContent=m.error;if(!input.value)input.value=lastQuestion;if(!attachments.length){attachments=lastAttachments;renderTray()}grow()}
   else{exchanges.push({role:'user',text:lastQuestion||'(shared a picture)'},{role:'assistant',text:m.text});exchanges=exchanges.slice(-20);record('assistant',m.text,m.sources);show('assistant',m.text,m.sources);addUsage(Number(m.cost));feedback.textContent=''}
   controls();
  }
 });
 // Chats are the same on the PC and paired phones (private-sync.js); latest change wins per chat,
 // and a chat changed on two devices at once keeps the other version as a "(copy)" chat.
 window.XianPrivate?.register('chats',{
  items:()=>chats.map(c=>({id:c.id,updatedAt:c.updatedAt,data:{title:c.title,personal:c.personal!==false,character:c.character||'',turns:c.turns.map(t=>({role:t.role,text:t.text||'',...(t.sources?.length?{sources:t.sources}:{}),...(t.images?.length?{images:t.images}:{}),...(t.localOnly?{localOnly:true}:{})}))}})),
  busy:()=>busy||!!editingChat,
  apply(upserts,removals){
   const byId=new Map(chats.map(c=>[c.id,c]));
   for(const id of removals)byId.delete(id);
   for(const u of upserts)byId.set(u.id,{...u.data,id:u.id,updatedAt:u.updatedAt});
   const wasActive=active?.id;
   chats=[...byId.values()].sort((a,b)=>b.updatedAt-a.updatedAt);
   active=chats.find(c=>c.id===wasActive)||null;
   applyingSync=true;try{persist()}finally{applyingSync=false}
   if(wasActive&&!active)resetChat();
   else if(active&&upserts.some(u=>u.id===active.id)&&!input.value.trim()&&!attachments.length)openChat(active);
   else historyMenu();
  }
 });
 if(active)openChat(active);else historyMenu();
 return {open(){roster();controls();post('status')}};
}};

/* Instance data · XIAN's own write-up. Class guides are credited separately.
   Diagram shapes (0–100 grid): boss, p (player; 'mark' = targeted), danger/safe/zone circles, donut, sector, rect, wave, ring, bar, arrow, rock, pillar, orb, star, grid, text. */
(()=>{
const RU1={id:'mMjaSbaVTjc',channel:'BIGSKALA',lang:'ru',title:'AION 2 dungeon boss guide (Taiwan servers)'};
const LUDRA={id:'tl1pHI-10D0',channel:'FRESHY',lang:'en',title:'Abyssal Forge: Ludra Sanctuary explained'};
const V=(id,channel,title)=>({id,channel,lang:'en',title});
const EXP=(explore,conquest,hard)=>[{id:'explore',label:'Exploration',req:explore,intro:'Exploration is the easier version: the same bosses with softer hits. The Conquest mechanics below still apply.'},{id:'normal',label:'Conquest',req:CP(conquest+'K')},{id:'hard',label:'Hard',req:CP(hard+'K')}];
const S={g:'guides',t:'aion2t',i:'inven',n:'nc',p:'preview',h:'hub',c:'chosun'};
const CP=(v,planned)=>'Combat Power '+v+(planned?' (planned)':'');
window.XianGuideData={
sources:{
 guides:{name:'aion2-guides.info',url:'https://aion2-guides.info/en/dungeons'},
 aion2t:{name:'aion2t.com',url:'https://aion2t.com/guides'},
 inven:{name:'Inven (KR)',url:'https://www.inven.co.kr/board/aion2/6493'},
 preview:{name:'NC Season 2 Preview',url:'https://aion2.plaync.com/en-us/board/notice/view?articleId=6b1c01e04e6662e14249edd3'},
 nc:{name:'NC Season 2 roadmap',url:'https://aion2.plaync.com/en-us/board/notice/view?articleId=6b04bc90d66fab562628226c'},
 hub:{name:'aion2hub (client data)',url:'https://aion2hub.com/database/instance/krao-cave'},
 chosun:{name:'Gamechosun (KR)',url:'https://www.gamechosun.co.kr/webzine/article/view.php?no=220103'}
},
groups:[
 {id:'overview',label:'Season 2',single:'Overview'},
 {id:'expedition',label:'Dungeons',single:'Expedition'},
 {id:'transcendence',label:'Transcendence',single:'Transcendence'},
 {id:'sanctuary',label:'Raids',single:'Sanctuary raid'},
 {id:'characters',label:'Characters',single:'Class guide'},
 {id:'nightmare',label:'Nightmare',single:'Nightmare · solo'}
],
guides:[
{id:'season-2',name:'Season 2 path',cat:'overview',bosses:[],sub:'Season 2 starts on EU/NA on 16 December 2026',source:{name:'NC\'s Season 2 Preview',url:'https://aion2.plaync.com/en-us/board/notice/view?articleId=6b1c01e04e6662e14249edd3'},
 intro:['From 16 December Expeditions, Transcendence, and the Ascension Trial check Combat Power (CP) instead of item level. CP counts your whole character, Daevanion and Arcana included.','The first Season 2 dungeons open at 180K CP, which Season 1 content is enough to reach. NC kept the bars low on purpose so tanks and healers can join groups sooner.'],
 roadmap:[
  {date:'2026-12-16',name:'Cradle of Nihility',type:'Expedition · first Season 2 gear',cp:'180K',guide:'cradle-of-nihility'},
  {date:'2026-12-16',name:'Submerged Life Temple',type:'Transcendence · stages 1–3',cp:'180K',guide:'sunken-temple-of-life'},
  {date:'2026-12-16',name:'Brawler',type:'New class',text:'Gauntlet melee damage dealer. Hits build Rage; a full gauge unlocks Rampage. Every account gets a fifth free character slot.'},
  {date:'2026-12-16',name:'Scales Arcana slot',type:'Sixth Arcana slot',text:'Run a four-piece and a two-piece set together. Three new sets with two- and four-piece bonuses.'},
  {date:'2026-12-16',name:'Marchutan Daevanion board',type:'New board',text:'Weapon damage boost and tolerance; fragments unlock about 70% of the board.'},
  {date:'2026-12-23',name:'Dying Dramata\'s Nest',type:'Expedition',cp:'180K',guide:'dying-dramatas-nest'},
  {date:'2026-12-30',name:'Middle Abyss',type:'Abyss PvP on the ground',cp:'~200K*',text:'No flying; new boss Enraged Guardian Lord Nahma.'},
  {date:'2026-12-30',name:'Outland',type:'100-player battle royale · level 45+',text:'Everyone starts equal at level 1; gear and CP do not count.'},
  {date:'2027-01-13',name:'Hall of Illusion',type:'Expedition · drops the new Brooch slot',cp:'200K*',guide:'hall-of-illusion'},
  {date:'2027-01-13',name:'Housing',type:'Own estate for 1 million Bound Kina',text:'No stats and no CP: purely cosmetic.'},
  {date:'2027-01-20',name:'Azure Breath Island',type:'Expedition · also drops Brooches',cp:'200K*',guide:'azure-breath-island'},
  {date:'2027-01-27',name:'Chalice of Muspel',type:'Sanctuary raid · 10 players',cp:'280K*',guide:'chalice-of-muspel'},
  {date:'2027-02-03',name:'Mirror of Scarlet Desire',type:'Transcendence · stages 1 and 2',cp:'240K*',guide:'mirror-of-scarlet-desire'}
 ],
 tips:['Characters, gear, Arcana, wings, skins, dungeon tickets and charged Odyle Energy carry over.','Season 2 coins last until 10 March 2027.','Coupon SEASON2CELEBRATION works from 11 December until the 10 March 2027 maintenance (bound items, including an Abyssal Forge Reward Voucher).','Growth Support (three per account) helps a new or existing character catch up; support gear matches Urugugu/Vakron and Fire Temple/Horn Den gear.','Normal and Hard Expeditions now put the Odyle in the cube reward, so there is nothing left to gather after a clear.','Heroic gear (Cradle and later) enhances to +20; you can transfer Unique gear into it.']},
// ───────────── EXPEDITION ─────────────
{id:'krao-cave',name:'Krao Cave',cat:'expedition',season:1,players:5,video:V('WNiBZXjgIxg','Somonul Gaming','Krao Cave Conquest guide: every boss explained'),sources:[S.g,S.t,S.h],
 modes:EXP('No CP minimum',40,120),
 intro:'A short starter expedition. The first two bosses only punish standing in fire; the final boss, Ultimate Berk, is the real check: learn his rocks and his stagger bar.',
 bosses:[
  {name:'Neglected Gadioton',icon:'gadioton',at:'0:17',summary:'Lava pools, a straight laser and falling rocks. Keep him turned away from the group and walk out of every pool straight away.',
   mechanics:[{name:'Lava pools',tag:'warn',text:'Pools stay on the floor for a while. Fight him in a clean part of the room and move him before the space runs out.'}]},
  {name:'Enhanced Harcon',icon:'harcon',at:'1:14',summary:'Same tool kit as the first boss, plus a crossfire.',
   mechanics:[{name:'Crossfire',tag:'wipe',modes:['hard'],text:'Lines fire across the room in a cross. Stand between the arms of the cross, not on them; on Hard a full hit is lethal.'}]},
  {name:'Ultimate Berk',icon:'2300171',at:'2:12',mechanics:[
   {name:'Hide behind a rock',tag:'wipe',at:'4:06',text:['He flies to the middle and four rocks appear around him. While his long cast runs, everyone must stand in the shadow behind a rock, on the side away from him.','Anyone left in the open is killed in one hit. Watch his cast bar and be behind a rock before it ends.'],
    diagram:{caption:'Stand in the shadow behind a rock, away from Berk.',shapes:[['zone',50,50,45,'danger'],['arc',50,50,28,44,-11,11],['arc',50,50,28,44,79,101],['arc',50,50,28,44,169,191],['arc',50,50,28,44,259,281],['rock',50,24],['rock',76,50],['rock',50,76],['rock',24,50],['boss',50,50],['p',50,12],['p',88,50],['p',50,88],['p',12,50],['p',30,30,'red'],['text',30,23,'dead']]}},
   {name:'Only one safe rock',tag:'wipe',modes:['hard'],text:'On Hard only one of the four rocks protects you. Find the right rock early and get the whole group behind it.'},
   {name:'Bleed spin',tag:'warn',at:'3:12',text:'After a slashing hit he spins towards one player and leaves a bleed. Step out of his path; newer players can dodge, drink a potion or use an invulnerability.'},
   {name:'Lunge',tag:'warn',text:'He lunges twice in a row at a player. Sidestep both; the second one follows the first.'},
   {name:'Break the stagger bar',tag:'wipe',at:'4:29',text:'When he raises his claws a stagger bar appears. Throw every stun, knockdown and stagger skill at him. If the bar breaks he is stunned for a short moment; if it holds, the group wipes.',
    diagram:{caption:'Everyone uses control skills on Berk while the bar is up.',shapes:[['boss',50,50,6],['arrow',22,26,42,44],['arrow',78,26,58,44],['arrow',22,74,42,56],['arrow',78,74,58,56],['p',18,22],['p',82,22],['p',18,78],['p',82,78],['rect',30,8,40,5,'gold'],['text',50,18,'stagger bar']]}}
  ]}
 ]},
{id:'draupnir',name:'Draupnir',cat:'expedition',season:1,players:5,video:V('YqttC451ZG8','Player Ay','The Draupnir Hard mode expedition guide'),mvideo:RU1,sources:[S.g,S.t,S.h],
 modes:EXP('Combat Power 40K',40,120),
 intro:'Two easy bosses lead to Transcendent Bakarma. His ring jumps and the stagger right after them decide the run.',
 bosses:[
  {name:'Predator Saraswati',icon:'saraswati',at:'1:00',summary:'Poison pools appear under players. Leave them right away; standing in poison adds up quickly.',mechanics:[]},
  {name:'Phantasmal Lakshmi',icon:'lakshmi',at:'3:14',summary:'Falling projectiles and a big circular attack around the boss.',mechanics:[
   {name:'Big circle attack',tag:'warn',text:'Get out of the large circle before it lands. Being stunned inside it means death, so keep a stun break ready.'},
   {name:'Minion at half health',tag:'tip',text:'Around 50% she brings in a minion. Kill it first, then go back to her.'}]},
  {name:'Transcendent Bakarma',icon:'2310471',at:'4:51',mechanics:[
   {name:'Jump the rings',tag:'wipe',at:'2:45',text:['The screen goes dark and players are moved to the edges of the room. Rings roll outwards from Bakarma; jump over each ring and work your way in to the safe zone next to him.','As soon as you arrive, break his stagger bar. If it is not broken in time, the group wipes.'],
    diagram:{caption:'Start at the edge, jump every ring, finish next to the boss.',shapes:[['wave',50,50,16],['wave',50,50,26],['wave',50,50,36],['safe',50,50,9],['boss',50,50],['p',50,92],['p',8,50],['p',92,50],['arrow',50,88,50,62],['arrow',12,50,38,50],['arrow',88,50,62,50]]}},
   {name:'Dive on every player',tag:'warn',at:'3:36',text:'He dives at each player in turn. Spread out and keep moving. A large area hit ends this part; afterwards the ring phase comes back with tornadoes on the water.'},
   {name:'Hard: faster rings',tag:'warn',modes:['hard'],text:'On Hard the rings come faster and extra whirlwinds and orbs join the fight. Time your jumps on the ring itself, not on the sound.'}
  ]}
 ]},
{id:'urugugu-canyon',name:'Urugugu Canyon',cat:'expedition',season:1,players:5,video:V('wIqZ1HJYt3o','Player Ay','The Urugugu Canyon expedition guide'),mvideo:RU1,sources:[S.g,S.t,S.h],
 modes:EXP('No CP minimum',60,120),
 intro:'Three bosses. The middle one is simple; the first punishes greedy damage and the final bird punishes standing in front of it.',
 bosses:[
  {name:'Guardian Captain Raur',icon:'2310206',at:'0:36',mechanics:[
   {name:'Counter stance',tag:'wipe',text:['Now and then he lowers his shield and a damage zone forms under him. Stop attacking and walk well away until it ends.','Damage he takes during the stance is reflected into his next area attack, so hitting him makes it worse for everyone.'],
    diagram:{caption:'Stop hitting and leave the zone until the stance ends.',shapes:[['danger',50,50,22],['boss',50,50],['p',50,12],['p',86,40],['p',80,78],['p',16,72],['p',20,28],['arrow',50,38,50,20],['text',50,8,'stop attacking']]}}]},
  {name:'Judge Urahum',icon:'2310207',at:'2:19',summary:'Leaves poison puddles and enrages around 65%, after which he moves and attacks faster. Keep the fight in a clean spot and use defensive skills during the enrage.',mechanics:[]},
  {name:'Divine Auldor',icon:'2310218',at:'5:00',mechanics:[
   {name:'Grab from the front',tag:'warn',at:'4:30',text:'Winds blow in front of the bird. Anyone caught is picked up in its beak and slammed down. Only the tank stands in front; everyone else stays behind it.'},
   {name:'Share the marked hit',tag:'wipe',at:'4:45',text:['It flies up and marks one player with an eye. Arrows come in from four sides. The whole group stacks inside the marked player\'s circle to split the final hit.','If the group does not stack, the marked player dies. In the second phase the same happens from the centre, with a vortex around the arena.'],
    diagram:{caption:'Everyone stacks in the marked player\'s circle.',shapes:[['safe',50,50,12],['p',50,50,'mark'],['p',46,46],['p',54,46],['p',46,54],['p',54,54],['arrow',50,6,50,32,'danger'],['arrow',94,50,68,50,'danger'],['arrow',50,94,50,68,'danger'],['arrow',6,50,32,50,'danger']]}}
  ]}
 ]},
{id:'vakron-sky-island',name:'Vakron Sky Island',cat:'expedition',season:1,players:5,video:V('9CzHIEc5YgE','Player Ay','The definitive Vakron Sky Island expedition guide'),mvideo:RU1,sources:[S.g,S.t,S.h],
 modes:EXP('Combat Power 60K',60,120),
 intro:'The whole island puts a cold debuff on you that builds up to three stacks. Clear it at a fountain or spirit stone before it peaks.',
 prep:['At three stacks you are rooted and take damage; healers and supports can break the roots.','On Hard, three stacks kill you. Clean your stacks between pulls.','After the second boss, carry the four element spheres in flight mode to the statue with the same element to open the path.'],
 bosses:[
  {name:'Tiere',icon:'2310810',at:'1:00',mechanics:[
   {name:'Healing flower',tag:'warn',text:'She grows a flower that heals her. Kill it as soon as it appears. Poison lands on each player and stays on the floor, so move as a group and leave the poison behind.'},
   {name:'Poisoned arena',tag:'wipe',at:'5:48',text:'She goes to the middle and poisons everything except a small circle. A flower inside that circle has to die to clear the poison.',
    diagram:{caption:'All in the clean circle, kill the flower there.',shapes:[['zone',50,50,45,'purple'],['safe',68,34,12],['orb',68,34,3,'safe'],['boss',50,50],['p',62,30],['p',74,30],['p',64,40],['p',72,40],['p',68,26]]}}]},
  {name:'Thamon',icon:'2310811',at:'4:33',mechanics:[
   {name:'Turned to stone',tag:'wipe',at:'6:24',text:'Circles of light appear under players. Stay in one and you turn to stone. The others must break the stone fast, before a big area attack. On Hard, a player who is not freed dies.'},
   {name:'Red or purple aura',tag:'wipe',at:'6:36',text:'In the second phase he gets a draining buff. A red glow means physical damage heals him: melee stop. A purple glow means magic heals him: casters stop. Hitting the wrong colour heals him a lot.',
    diagram:{caption:'Red: melee stop. Purple: casters stop.',arena:'none',shapes:[['zone',28,50,20,'danger'],['zone',72,50,20,'purple'],['boss',28,50],['boss',72,50],['text',28,82,'melee stop'],['text',72,82,'casters stop']]}}]},
  {name:'Vakron',icon:'2310812',at:'6:44',mechanics:[
   {name:'Seed root',tag:'warn',text:'A seed roots one player in spikes with damage over time, and it spreads to players close by. The rooted player steps a little away from the group, but stays close enough to be freed.'},
   {name:'Red floor waves',tag:'wipe',at:'7:15',text:'The floor turns red and three waves roll out. Jump each one. Attacks come from the centre in two alternating sets, and a blast follows the third wave: jump it, then press jump again to glide over the blast.',
    diagram:{caption:'Jump each wave; glide over the blast after the third.',shapes:[['zone',50,50,45,'danger'],['wave',50,50,18],['wave',50,50,30],['wave',50,50,40],['boss',50,50],['p',50,88],['path','M50 86 Q54 70 50 56']]}},
   {name:'Pulled into the rocks',tag:'wipe',at:'7:45',text:'He pulls everyone in and rocks grow around the group. One rock is reddish: break that one and run out through the gap before the cast ends, or the whole group dies.',
    diagram:{caption:'Break the red rock and escape through the gap.',shapes:[['rock',50,24],['rock',72,34],['rock',72,62],['rock',50,74],['rock',28,62],['rock',28,34,'safe'],['danger',50,50,16],['boss',50,50],['p',44,46],['p',56,46],['p',48,56],['p',56,56],['arrow',40,44,16,30]]}}
  ]}
 ]},
{id:'fire-temple',name:'Fire Temple',cat:'expedition',season:1,players:5,video:V('dtqdQaFOdxM','AzuriteTV','Fire Temple guide (Conquest Normal & Hard)'),mvideo:RU1,sources:[S.g,S.t,S.h],
 modes:EXP('No CP minimum',80,120),
 intro:'The most farmed expedition. Lots of burning debuffs, so bring cleanse.',
 prep:['Carry yellow potions to remove debuffs.','Chanters and Clerics: put a cleanse on your bar.','Two coolant consoles on the way are optional.'],
 bosses:[
  {name:'Red Spark Ignus',icon:'ignus',at:'0:07',summary:'Leaves lava pools from about 75%. Around 65% he speeds up and follows with a donut attack: stand close to him, inside the ring.',mechanics:[]},
  {name:'Black Smoke Murute',icon:'murute',at:'2:09',summary:'Slams his arm down and leaves circles that explode a moment later. From about 50% his stomps send out expanding waves to jump.',mechanics:[]},
  {name:'Kromede\'s Desire',icon:'2310371',at:'3:31',mechanics:[
   {name:'Bow up, bow down',tag:'warn',text:'Bow raised: arrows rain down, keep moving. Bow lowered: balls fly out in several directions and leave a debuff. After that she leaps from player to player with area hits, and later does a three-stage leap with a growing radius.'},
   {name:'Walls of fire',tag:'wipe',at:'9:30',text:'Walls of fire sweep across the room, each with one safe window. The windows switch between left and right, so zigzag. Turn early if your ping is high. The second time, fireballs fly around the room as well.',
    diagram:{caption:'Each wall has one gap; gaps alternate sides.',arena:'square',shapes:[['rect',8,22,52,5],['rect',76,22,16,5],['rect',8,50,16,5],['rect',40,50,52,5],['rect',8,78,52,5],['rect',76,78,16,5],['path','M68 12 L68 24 L32 40 L32 54 L68 68 L68 90'],['p',68,10]]}},
   {name:'Clones',tag:'warn',at:'10:12',text:'Clones attack fast, then run together and hit one area at the same time. Dash out. After the second fire wall they shoot fire arrows from the edges.'},
   {name:'Blazing Judgment',tag:'wipe',modes:['hard'],text:'On Hard, at about 25%, everyone has 14 seconds to reach the safe circle. Anyone outside it is killed in one hit.'}
  ]}
 ]},
{id:'ferocious-horn-den',name:'Ferocious Horn Den',cat:'expedition',season:1,players:5,video:V('faFkrnmjZa8','Player Ay','The Ferocious Horn Den expedition guide'),mvideo:RU1,sources:[S.g,S.t,S.h],
 modes:EXP('Combat Power 80K',80,120),
 intro:'A farm spot for armour pieces. The last boss needs one player to aim his attacks into an orb.',
 bosses:[
  {name:'Watchdog Kwapo',icon:'2310908',at:'0:34',mechanics:[
   {name:'Collect the fireballs',tag:'warn',text:'The wolf jumps around while area hits rain down and fireballs appear. Collect the balls quickly; each one slows you a little. At the end a wave comes from the middle: jump it. Balls nobody picked up explode.'}]},
  {name:'Necromancer Duanka',icon:'2310909',at:'3:13',mechanics:[
   {name:'Totem room bombs',tag:'tip',at:'2:21',video:V('faFkrnmjZa8','Player Ay','The Ferocious Horn Den expedition guide'),text:'Before the boss, grab bombs from both staircases (three at a time) to clear the totems and adds.'},
   {name:'Souls and the orb',tag:'warn',text:'He summons four souls. One player, usually a ranged one, takes the orb so the group can damage them. He also marks a player for heavy damage: supports stand in the circle to share it.'},
   {name:'Soul pull',tag:'wipe',text:'He pulls everyone in and spreads a zone. Run out and dodge the souls flying back to him.'}]},
  {name:'Ferocious Horn Nuakum',icon:'2310910',at:'5:41',mechanics:[
   {name:'Illusion leap',tag:'wipe',at:'12:48',text:['He jumps onto a statue, marks and roots a player, and an illusion jumps away while a circle grows. Small circle: supports run in. Large circle: run out.','Another player must stand in the illusion\'s path, or its debuff kills the marked player. Two jumps the first time, three the second.']},
   {name:'Bleed stacks',tag:'warn',text:'Bleed stacks up. At three stacks you explode into a blood puddle that hurts those around you. Cleanse or step away.'},
   {name:'Aim through the orb',tag:'wipe',at:'13:42',text:'An orb in the middle pulls players slightly. He jumps aside and marks a player. The marked player runs so that his ranged strike passes through the orb. Three of the four strikes must hit the orb; he jumps to a new spot each time.',
    diagram:{caption:'Marked player lines the strike up through the orb.',shapes:[['orb',50,50,7,'purple'],['boss',18,30],['p',82,70,'mark'],['bar',18,30,82,70,'thin'],['star',50,50],['p',30,74],['p',70,22],['p',40,84]]}}
  ]}
 ]},
// ───────────── TRANSCENDENCE ─────────────
{id:'deus-research-base',name:'Deus Research Base',cat:'transcendence',season:1,players:5,req:'Combat Power 60K / 100K',video:V('kzQ7HukR_Gg','Player Ay','The definitive Deus Research Base Transcendence guide'),mvideo:RU1,sources:[S.g,S.t,S.h],
 intro:'Kill mobs and bosses for points; enough points open the way to the final boss. Stages 1 and 2 require 60K and 100K Combat Power. Stage 1 grants Bound Kina.',
 prep:['Clear the starting mobs and everything at the first teleporter.','Avoid purple puddles.','A debuff on every boss builds to three stacks and then explodes on the whole group: spread out when you get close to three.'],
 bosses:[
  {name:'Gelcos',icon:'2320616',at:'1:39',mechanics:[
   {name:'Charge and drag',tag:'warn',text:'He marks a player and charges twice, leaving electric puddles. The marked player drags him into a corner so the puddles stay out of the way. Dodge the ground pound from the middle before the big whip. Stay behind him when you can.'},
   {name:'Great whip',tag:'wipe',at:'16:03',text:'A large ring appears and he whips in every direction. Run out of the ring or block with a defensive skill.',
    diagram:{caption:'Leave the big ring before the whip.',shapes:[['danger',50,50,30],['boss',50,50],['p',50,10],['p',88,56],['p',18,84],['p',12,32],['p',80,86]]}}]},
  {name:'Nazmun',icon:'2320615',at:'4:57',summary:'Easier. Three devices send electric threads around in a circle: jump them. A big ticking zone lands on one player, who carries it away from the group. Dodge the three bombs and watch for a group stun.',mechanics:[]},
  {name:'Atiel',icon:'2320601',at:'7:29',mechanics:[
   {name:'Threads and winds',tag:'warn',text:'A thread links players: run apart to break it. A rooted player gets a circle; everyone shares the damage in it. Waves hurt and stun briefly. Wind pushes you to the edge, which explodes at the end.'},
   {name:'Stagger the copies',tag:'wipe',at:'17:32',text:'Copies rush through like a train. A red thread punishes going too far. Then a stagger bar spawns while wind blows melee away: close the gap with skills and break the bar. If it holds, the run fails. On the highest stage she also enrages after about five minutes.'}
  ]}
 ]},
{id:'shattered-arkanis',name:'Shattered Arkanis',cat:'transcendence',season:1,players:5,req:'Combat Power 60K / 100K',video:V('YcP5QFGEnaQ','Player Ay','The definitive Shattered Arkanis Transcendence guide'),mvideo:RU1,sources:[S.g,S.t,S.h],
 intro:'Clear the mobs after the gates open and keep moving; most of them deal magic damage. Activate the obelisk so a wipe does not send you back to the start. The rotating walls hit hard: the safest place is in the middle, by the pillar they come from.',
 bosses:[
  {name:'Siliator of Deceit',icon:'2330707',at:'1:47',mechanics:[
   {name:'Cross the rings',tag:'wipe',at:'18:57',text:['First she throws rings at a few players, then the rest fly out; read their path to find a safe spot.','The main check is for two players: two rings come slowly at them along red bars. Stand so the bars cross and the rings collide in the middle. If one player moves late, the rings fly past and must be lined up again; a failed try sends them after you and hurts everyone.'],
    diagram:{caption:'Two players make the bars cross; the rings meet.',shapes:[['bar',14,40,86,64],['bar',26,82,74,18],['p',14,40,'mark'],['p',26,82,'mark'],['ring',30,45,4],['ring',36,68,4],['arrow',33,46,44,50],['arrow',38,64,45,56],['star',50,52]]}},
   {name:'Returning chakrams',tag:'warn',text:'At about 60% the rings come back after they are thrown. Watch both directions.'}]},
  {name:'Ruthilis of Pain',icon:'2330708',at:'4:38',mechanics:[
   {name:'Red arena',tag:'warn',text:'Avoid the pizza-slice attacks. When the arena turns red, run to her: right next to her is safe. Lightning then strikes several times; anyone hit sends a circle across the arena at the end, which you jump.'}]},
  {name:'Talisra of the Void',icon:'2330709',at:'7:27',mechanics:[
   {name:'Spears',tag:'tip',text:'Four spears appear: three purple, one white. Hit the white one. Circles on the water mean chaotic fire beams.'},
   {name:'Colour orbs and domes',tag:'wipe',at:'21:03',text:['Purple and white orbs fly in. Agree in advance who takes which colour; every missed orb makes her hit harder.','Then each player gets a dome in their colour. Do not stand close to each other or the domes vanish. Stand under the first colour she shows, then move to the second. The second time there are three colours and waves.'],
    diagram:{caption:'Split by colour; keep domes apart.',shapes:[['zone',28,32,11,'purple'],['zone',72,32,11,'white'],['zone',28,70,11,'white'],['zone',72,70,11,'purple'],['p',28,32],['p',72,32],['p',28,70],['p',72,70],['boss',50,50]]}},
   {name:'Break the cage',tag:'wipe',at:'22:09',text:'One player is locked in a damaging cage. Spears with yellow bars appear at the other three: aim all three at the cage. Three hits break it.'}
  ]}
 ]},
// ───────────── SANCTUARY ─────────────
{id:'ludra',name:'Abyssal Forge: Ludra',cat:'sanctuary',season:1,players:10,video:LUDRA,sources:[S.g,S.t,S.h],
 modes:[{id:'easy',label:'Easy',req:'Confirm in Sanctuary',intro:'Easy keeps the same mechanics with less damage.'},{id:'normal',label:'Normal',req:'Confirm in Sanctuary'},{id:'hard',label:'Hard',req:'Confirm in Sanctuary'}],
 intro:'All modes share an 8-point guarantee. Easy, Normal and Hard grant 1, 2 and 4 points per cube, doubled with Membership. A 10-player raid (two parties of five). After the first boss the raid splits: one group fights Rahu while the other clears three platforms (their crystal buffs the boss group). For Ketu the groups swap. Everyone fights Ludra together.',
 prep:['Bring a Cleric for resurrections and a Ranger for Ketu\'s spirit phase.','Three puddles on Rahu wipe his group.','Ludra\'s grid phases kill anyone who is not in the safe square.'],
 bosses:[
  {name:'Central Abyss Fusion Reactor',icon:'reactor',role:'Boss 1',at:'0:13',mechanics:[
   {name:'Reactors shield the core',tag:'warn',at:'0:22',text:'The core alternates a ring blast and an X-shaped blast and spawns adds; kill them and step out. A reactor then appears left, right or in the middle (the on-screen text tells you) and shields the core. One or two players take the jump pad, break the reactor and come back. Repeat until the core dies.'}]},
  {name:'Isolation Specialist Rahu',icon:'2301006',role:'Boss 2 · group A',at:'0:52',mechanics:[
   {name:'Pass the purple circle',tag:'wipe',at:'0:54',text:'A purple circle hurts the player inside it. When it runs out, another player must take it over. An untaken circle leaves a damaging puddle, and three puddles wipe the group. Always pass it on.',
    diagram:{caption:'Hand the circle over before it runs out.',shapes:[['zone',38,50,10,'purple'],['p',38,50],['p',60,50],['arrow',44,50,56,50],['zone',76,24,7,'danger'],['zone',72,80,7,'danger'],['text',76,38,'puddle 1'],['text',72,94,'puddle 2'],['boss',50,22]]}},
   {name:'Safe cone behind him',tag:'warn',at:'1:16',text:'Almost the whole arena lights up except a thin cone behind him. One player gets a red line: lead it away from the cone, then get back behind him before it fires.'},
   {name:'Thrown around',tag:'warn',at:'1:38',text:'At 75% he throws everyone around and puts a stack marker down: run back and stack. Drop puddles at the edge, and avoid the front blow and the laser behind him.'},
   {name:'Four quarters',tag:'warn',at:'2:11',text:'At 50% lines split the arena into four. Move to the south quarter and only cross a line when you have to. Stack in the red donuts. This repeats until 25%.'},
   {name:'Aim through the mobs',tag:'wipe',at:'2:37',text:'At 25% four mob circles appear and random players get red lines. Aim the lines through the mobs. Every mob that survives leaves a puddle, and those count toward the three-puddle wipe.'}]},
  {name:'Abyssal Wings Ketu',icon:'2301007',role:'Boss 3 · group B',at:'2:58',mechanics:[
   {name:'Spirit phase',tag:'wipe',at:'3:20',text:['He flies to the centre and cannot be targeted while spirits spawn. Split into two groups and clear from south to north, one clockwise and one anticlockwise; a Ranger can clear one side alone.','White triangles sweep south to north. Do not touch them and do not let them reach a living spirit: it explodes and fears the group. Meet in the north afterwards.']},
   {name:'Eyes',tag:'warn',at:'4:00',text:'A white safe zone appears in the centre while he hits the arena: stand in it. Then eyes: red means face him, blue means look away.'},
   {name:'Soul Stones',tag:'wipe',at:'4:39',text:['A big red cone lands on everyone and Soul Stones sit at the edge. The cone breaks the stones; breaking one gives you a short invulnerability while he hits again and again.','The clean way is for each player to break their own stone just before a hit. Many groups instead let everyone except the Cleric die; the Cleric survives on stones and resurrects the rest.']}]},
  {name:'Eternal Ludra',icon:'2301014',at:'5:33',mechanics:[
   {name:'Five towers',tag:'warn',at:'5:57',text:'Four blue towers and one red. Jump into a blue tower to soak it. The red one needs a block or an invulnerability: decide who takes it, usually the tank. The red donut leaves a purple puddle, so stay near the centre.'},
   {name:'Find the safe square',tag:'wipe',at:'7:02',text:'At 50% a grid covers the floor and a 15-second cast wipes the raid. One square is safe. Pairs drop ground blasts from different corners, going clockwise, to reveal it. Once it is found, everyone moves in; Ludra is staggered for 10 seconds.',
    diagram:{caption:'One square survives; everyone moves in.',arena:'none',shapes:[['grid',5,17],['p',46,62],['p',54,62],['p',46,70],['p',54,70],['p',50,66]]}},
   {name:'Red and blue',tag:'wipe',at:'8:23',text:'At 35% every player turns red or blue. Players of different colours who get close are tethered and take fast damage. Keep colours apart, for example blue left and red right, and only take towers on your own side.'},
   {name:'Grid again',tag:'wipe',at:'8:51',text:'At 25% the grid returns with two sets of jumpable circles. Get into the safe square and wait out the stagger. Colours come back with three new attacks; the sweeping breath always leaves the right side safe.'},
   {name:'Coloured circles at 10%',tag:'wipe',at:'9:38',text:'He turns invulnerable and places red and blue circles, one per player. Step into a circle of your current colour with about 1.5 to 2 seconds left on the cast, not earlier, one player per circle. Resurrect the dead and finish him.'}
  ]}
 ]},
// ───────────── NIGHTMARE ─────────────
{id:'zikel',name:'Nightmare: Zikel',cat:'nightmare',season:1,players:1,video:V('dpZTnFHjKTM','MrRosaPony','Zikel Nightmare boss guide'),mvideo:RU1,sources:[S.g],
 intro:'A solo boss where every hit hurts. Beating him unlocks his statue in the solo shop for the Pantheon.',
 prep:['Bring HP potions, yellow debuff potions and food.','His hits and combos cause bleeding: clear it with potions or skills.'],
 bosses:[
  {name:'Zikel',at:'1:36',mechanics:[
   {name:'Tether and sword',tag:'warn',text:'One attack tethers you and lifts you up; a huge sword lands right after. Strikes come from one side and then the other, so move from lane to lane.'},
   {name:'Lanes',tag:'wipe',at:'24:00',text:['He jumps to the edge and slams. A safe lane forms after the strike: step in only then. He reappears on the other side and slams a lane next to it; start moving when the purple glow fades.','If the arena lights purple while you are outside a lane, you die. He then dives to the middle: jump just before the landing wave. Round two adds area hits and a third side. The last safe spot is right next to him.'],
    diagram:{caption:'Wait for the strike, then step into the lane.',arena:'square',shapes:[['rect',8,8,84,84,'purple'],['rect',38,8,14,84,'safe'],['boss',45,96],['p',45,50],['arrow',24,50,36,50]]}}
  ]}
 ]},
// ───────────── SEASON 2 (dates and Combat Power from NC's Season 2 Preview, 11 Dec 2026; mechanics mostly from the Korean version) ─────────────
{id:'cradle-of-nihility',name:'Cradle of Nihility',cat:'expedition',season:2,opens:'2026-12-16',video:V('4rE31zu_kMw','BoredAF','Cradle of Nihility guide: Conquest & Hard'),sources:[S.p,S.t,S.c],
 modes:[{id:'normal',label:'Normal',req:CP('180K'),intro:'Final boss frenzy after 5 minutes.'},{id:'hard',label:'Hard',req:CP('220K'),intro:'Hard allows three final boss revives and enrages after 240 seconds: bring a party that can finish the fight in time.'}],
 intro:'Season 2 expedition with three bosses and a new unique weapon. The final boss, Afflicted Bakarma, is a different fight from Draupnir\'s Transcendent Bakarma.',
 note:'Both difficulties grant a Marchutan Fragment. Normal and Hard share a guarantee. Thresholds follow the 16 December Global update, the mechanics are from the Korean version and may be tuned on EU/NA.',
 prep:['Drops: Afflicted Bakarma Unique weapons and accessories, Heroic Ancient Spirit gear (bound), Dead Ego Wings (tradeable). Use the guaranteed Substance Change Voucher for an Ancient Treasure Selection Chest via Morph.'],
 bosses:[
  {name:'Multiverse Veltiras',icon:'veltiras',at:'0:06',mechanics:[
   {name:'Blue orbs and beams',tag:'wipe',text:'Blue orbs fill up and explode. Two explosions on the same player are lethal. When an orb is nearly full, jump away from it, or take the beam it fires instead of the blast.'},
   {name:'Dome of your colour',tag:'wipe',text:'Every player gets a colour and must stand under a dome of that same colour. The wrong dome kills instantly. Agree on colour names before the pull so calls are quick.',
    diagram:{caption:'Each player under the dome of their own colour.',shapes:[['zone',30,34,12,'purple'],['zone',70,34,12,'gold'],['zone',50,72,12,'blue'],['p',30,34],['p',70,34],['p',50,72],['boss',50,50]]}}]},
  {name:'Solemn Valkan',icon:'valkan',at:'0:32',mechanics:[
   {name:'Clear the path first',tag:'tip',text:'Clear the mobs on the way before you pull him; adds during the fight make the obelisks much harder. Stay at mid range.'},
   {name:'Charge into the obelisks',tag:'wipe',text:'He charges at players and smashes the obelisks around the room. Only one obelisk may break at a time: if two break at once, the group wipes. Bait his charge so he hits one obelisk, never two.',
    diagram:{caption:'Bait the charge into a single obelisk.',shapes:[['pillar',22,30],['pillar',78,30],['pillar',22,74],['pillar',78,74],['boss',46,52],['p',22,40,'mark'],['arrow',43,49,26,36,'danger'],['p',66,56],['p',58,64],['p',70,62]]}},
   {name:'Spirit shield',tag:'warn',text:'He raises a shield of spirits. Break it quickly; it soaks a lot of damage and makes the next phase longer.'}]},
  {name:'Afflicted Bakarma',icon:'afflicted-bakarma',at:'1:15',mechanics:[
   {name:'Spinning swords',tag:'warn',text:'He teleports to the centre and spins swords around himself. Watch which way they turn and walk around him in that same direction.'},
   {name:'Stay near the tank',tag:'warn',text:'Keep the group close behind the tank. A large red zone is followed by green slices; the flying swords show which way the slices go.'},
   {name:'Eye on a player',tag:'warn',text:'An eye marks one player. That player moves away from the group until the hit lands.'},
   {name:'Red arrow field',tag:'warn',text:'Around 50% the floor fills with red arrows. Spread out and stand towards the edges; set up a little before, at about 55%.'},
   {name:'Shared box',tag:'wipe',text:'A box locks onto a player and its damage is shared by everyone near them. Players low on health can die and cause a wipe, so heal up before it lands.'},
   {name:'Bleed stacks',tag:'wipe',modes:['hard'],text:'On Hard the bleed stacks up to three and then drains health very fast. A Healing Potion removes one stack: drink one before you reach three.'}]}
 ]},
{id:'dying-dramatas-nest',name:'Dying Dramata\'s Nest',cat:'expedition',season:2,opens:'2026-12-23',video:V('G_WUrHFjsdY','BoredAF','Dying Dramata\'s Nest: Conquest guide'),sources:[S.p,S.i,S.c],
 modes:[{id:'normal',label:'Normal',req:CP('180K')},{id:'hard',label:'Hard',req:CP('220K')}],
 intro:'Season 2 expedition. The bosses test damage more than tricky patterns. Eggs along the route spawn tough adds when touched or hit, so walk around them.',
 note:'Opens 23 December. Combat Power and the name Decaying Durvati are official (NC\'s Season 2 Preview); the other boss names follow the English videos.',
 prep:['Drops: Durvati Unique guards and armour, Heroic Ancient Spirit gear (bound), Dramata Nest Wings (tradeable). Hard has a higher Heroic drop rate.'],
 bosses:[
  {name:'Broodkeeper Nayatman',icon:'nayatman',at:'0:18',mechanics:[
   {name:'Spear rings',tag:'warn',text:'A spear is thrown at a random player. It stays in the ground and sends out three growing rings: move away from it. Below half health three spears come at once.'},
   {name:'Wisps',tag:'tip',text:'White wisps chase players and explode on contact. Spread out and pop them on purpose, away from the group.'},
   {name:'Rope link',tag:'warn',text:'Two players are tied together and drift apart. Walk back to each other within about three seconds, or both take heavy damage and are stunned.'}]},
  {name:'Manager Nasium',icon:'nasium',at:'0:54',mechanics:[
   {name:'Blades and pillars',tag:'wipe',text:'A blade hunts one player until it crashes into one of the stone pillars at the edge. Keep the pillar directly between you and the blade. Stand at an angle and it curls around the pillar and keeps chasing you.',
    diagram:{caption:'Put the pillar straight between you and the blade.',shapes:[['pillar',50,20],['pillar',80,50],['pillar',50,80],['pillar',20,50],['boss',50,50],['p',86,40,'mark'],['orb',64,58,2.6,'danger'],['arrow',66,57,76,53,'danger'],['bar',64,58,86,40,'thin']]}},
   {name:'Thrown weapons',tag:'warn',text:'Weapons thrown at players leave damage zones on the floor. Step out and keep the middle clean.'}]},
  {name:'Decaying Durvati',icon:'durvati',at:'1:21',mechanics:[
   {name:'Front and tail',tag:'warn',text:'Only the tank stands in front: the breath there hits hard. Melee stand on the left flank, ranged further out. A wide tail sweep hits anyone behind.'},
   {name:'Jump the stomp',tag:'warn',text:'Durvati stomps with both front paws and a shockwave rolls out. Jump it; gliding does not help.'},
   {name:'Poison pools on the eggs',tag:'tip',text:'Four poison pools land on players. Drop them on the eggs to break them (small eggs one hit, big eggs three), never on the safe rocks. Get back to the boss quickly: a fear follows that hits anyone far away.'},
   {name:'Poison Marsh',tag:'wipe',text:'Durvati moves to the centre and floods the floor with poison. Climb onto the rocks around the edge, one player per rock, because everyone carries a poison aura. Crawl up rather than jump. At about 10% a bigger flood comes: climb to the top.',
    diagram:{caption:'One player per rock while the floor is poison.',shapes:[['zone',50,50,45,'purple'],['rock',50,12,'safe'],['rock',86,40,'safe'],['rock',72,84,'safe'],['rock',28,84,'safe'],['rock',14,40,'safe'],['p',50,12],['p',86,40],['p',72,84],['p',28,84],['p',14,40],['boss',50,50]]}},
   {name:'Hatching eggs',tag:'warn',text:'Eggs left alive hatch. Crawlers from small eggs destroy the safe rocks, so kill them first; big eggs release brutes.'}]}
 ]},
{id:'sunken-temple-of-life',name:'Submerged Life Temple',cat:'transcendence',season:2,opens:'2026-12-16',req:'Combat Power 180K – 240K',video:V('4KSaqgaT2KU','BurstsMMO','New Transcendence guide (Submerged Life Temple)'),sources:[S.p,S.i],
 intro:'Season 2 Transcendence dungeon in three stages, with a lot of damage over time. Ride the updraft after the first boss and glide into an updraft to reach the final boss.',
 prep:['Bring healing potions that cure status effects, and stamina drinks.','Higher stages: hitting the boss builds stacks that fire projectiles; blue crystals send waves that trap players in bubbles.','Highest stage (Korean version): killing elite enemies spawns a poison sac that follows players.'],
 note:'Stage 1 needs 180K, stage 2 210K and stage 3 240K Combat Power. All three stages open on 16 December. Rewards are Epic or Unique Arcana; higher stages raise the Unique odds. Stage details below come from the Korean version.',
 bosses:[
  {name:'Singing Ellyde',icon:'ellyde',at:'0:39',mechanics:[
   {name:'Safe spots in order',tag:'warn',text:'Three blasts go off one after another, and the safe spots light up in the same order. Remember the order, then step into each safe spot in turn.'},
   {name:'Water bubble',tag:'tip',text:'A water bubble traps a player and deals damage over time. A teammate frees them by touching or jumping into the bubble.'},
   {name:'Water wall',tag:'warn',text:'A wall of water slides in from one side with a gap in it. Walk through the gap.'}]},
  {name:'Deep Sea Pydeon',icon:'pydeon',at:'1:54',mechanics:[
   {name:'Red and blue stones',tag:'wipe',text:'Four stones circle the boss: three red, one blue. When they stop, stand on the blue side. The red ones explode.',
    diagram:{caption:'When the stones stop, stand by the blue one.',shapes:[['orb',50,20,5,'danger'],['orb',80,50,5,'danger'],['orb',20,50,5,'danger'],['orb',50,80,5,'blue'],['safe',50,80,12],['boss',50,50],['p',44,76],['p',56,76],['p',50,86]]}},
   {name:'Charge and stomps',tag:'warn',text:'He charges forward, then stomps four times with shockwaves. Melee should not follow straight behind him.'},
   {name:'Rotating lasers',tag:'warn',text:'A rotating wall of lasers starts in a random direction and turns back after a short pause. Staying close to the boss makes it easier to follow.'}]},
  {name:'Submerged Emon',icon:'emon',role:'Final boss · Captain of the Guardians of Life',at:'2:34',mechanics:[
   {name:'Soul pull',tag:'warn',text:'Players in front of him are pulled in, and a soul stays at their old spot and hurts until someone touches it. Touch it right away. Start the fight with everyone but the tank behind him.'},
   {name:'Waste pools',tag:'tip',text:'The two players furthest away drop lasting pools. Put them at the outer edge, never in the middle. The tank turns his hammer spin away from the pools.'},
   {name:'Raging Storm',tag:'wipe',text:'At about 70% and again late in the fight he goes to the centre. Step on a glowing sigil at the edge to be launched up, then glide into the rotating zone. Anyone who does not land inside dies. Later he keeps moving, so aim your landing.',
    diagram:{caption:'Launch from a sigil, glide into the zone.',shapes:[['safe',50,50,14],['boss',50,50],['ring',50,10,4,'gold'],['ring',90,50,4,'gold'],['ring',50,90,4,'gold'],['ring',10,50,4,'gold'],['p',14,50],['path','M14 50 Q28 34 42 46']]}},
   {name:'Twisted Soul Judgment',tag:'wipe',text:'At about 50% rotating walls appear and souls spawn. Spread out first and collect every soul: ranged take the inner ones, melee the outer ones. One soul left is survivable; two or more can wipe the group.'},
   {name:'The edge',tag:'warn',text:'Falling off the arena kills you and you cannot be resurrected.'}]}
 ]},
{id:'chalice-of-muspel',name:'Chalice of Muspel',cat:'sanctuary',season:2,opens:'2027-01-27',players:10,video:V('WZgwcA_2tns','Eddu PG','Chalice of Muspel: Kaldrix, Sanctuary 3'),sources:[S.p,S.t],
 modes:[{id:'easy',label:'Easy',req:CP('280K',1)},{id:'normal',label:'Normal',req:CP('320K',1)},{id:'hard',label:'Hard',req:CP('360K',1)}],
 intro:'The Season 2 Sanctuary raid for 10 players, planned for 27 January 2027. Iscariel guards the way and has to be beaten again every time you re-enter. Kaldrix is the final boss.',
 note:'Combat Power values are planned and may change; NC will confirm each mode\'s opening closer to release. Normal and Hard drop the same gear (Heroic Muspel Bracelet, Unique Brooch); Hard only adds a guaranteed-reward ticket.',
 bosses:[
  {name:'Iscariel',icon:'iscariel',role:'Gatekeeper',at:'1:17',mechanics:[
   {name:'Small stacks only',tag:'wipe',text:'Stack markers in the first phase may hold at most three players. More than three in one marker wipes the raid.'},
   {name:'Shield phase',tag:'wipe',text:'In the second phase Iscariel is shielded and the raid has to land four hits on the shield mechanic in time. A failed attempt wipes the raid.'},
   {name:'Portals and shapes',tag:'wipe',text:'In the fourth phase portals open and shapes appear on the floor. Getting this wrong wipes the raid; watch the video before your first try.'}]},
  {name:'Kaldrix',icon:'kaldrix',at:'8:36',mechanics:[
   {name:'Lava and breath',tag:'warn',text:'Lava spreads over the floor during the fight. Jump to dodge his breath attacks.'},
   {name:'Targeted cones',tag:'wipe',text:'Cones are aimed at several players at once. Point them away from each other: overlapping cones kill in one hit.'},
   {name:'Coloured orb lanes',tag:'wipe',text:'Red, green and blue orbs roll down lanes. Never take two at once, and a third hit in total also wipes. Rotate who soaks.'},
   {name:'Final cast',tag:'wipe',text:'In the last phase he starts a cast of about 42 seconds. Destroy all eight orbs before it ends, or the raid wipes.'}]}
 ]},
{id:'hall-of-illusion',name:'Hall of Illusion',cat:'expedition',season:2,opens:'2027-01-13',sources:[S.p],
 modes:[{id:'normal',label:'Normal',req:CP('200K',1)},{id:'hard',label:'Hard',req:CP('220K',1)}],
 intro:'Season 2 expedition. High Priestess Reda sealed spirits in this hall; her broken desires now live on as mirror creatures, led by Nathara.',
 note:'Opens 13 January. Only NC\'s preview is known so far; the full guide follows once it is live.',
 prep:['Drops: Unique weapons and accessories, the new Brooch slot, Heroic Ancient Spirit gear (bound), Illusory Echo Wings (tradeable).'],
 bosses:[{name:'Nathara, the Refraction of Reda',mechanics:[
  {name:'Twin illusions',tag:'wipe',text:'Nathara splits into illusions. Late in the fight the party pulls two of them together and kills them at almost the same moment.'}]}]},
{id:'azure-breath-island',name:'Azure Breath Island',cat:'expedition',season:2,opens:'2027-01-20',sources:[S.p],
 modes:[{id:'normal',label:'Normal',req:CP('200K',1)},{id:'hard',label:'Hard',req:CP('220K',1)}],
 intro:'Season 2 expedition on an island in the primordial sea, overgrown after Fafnite\'s power erupted. Awakened Alturadon leads the wilds.',
 note:'Opens 20 January. Only NC\'s preview is known so far; the full guide follows once it is live.',
 prep:['Drops: Unique guards and armour, Brooch, Heroic Ancient Spirit gear (bound), Azure Flash Wings (tradeable).'],
 bosses:[{name:'Awakened Alturadon',mechanics:[
  {name:'Light orbs',tag:'warn',text:'Light orbs appear across the field. Split up and collect them before the boss absorbs them.'}]}]},
{id:'mirror-of-scarlet-desire',name:'Mirror of Scarlet Desire',cat:'transcendence',season:2,opens:'2027-02-03',req:'Combat Power 240K – 300K (planned)',sources:[S.p],
 intro:'Season 2 Transcendence dungeon: a dream world made from the part of Kromede\'s heart that held her love. Kromede\'s Desolation waits at the end of the Path of the Vow.',
 note:'Stage 1 needs 240K, stage 2 270K and stage 3 300K Combat Power (planned). Stages 1 and 2 open on 3 February, stage 3 later. Every stage drops Unique Arcana with four new stat types: Key, Hourglass, Dice and Lantern.',
 bosses:[{name:'Kromede\'s Desolation',mechanics:[
  {name:'Mirror puzzle',tag:'wipe',text:'The final fight is a mirror puzzle the whole party solves together before the timer runs out.'}]}]}

]};
// Adapted from Allyria’s supplied Global PvE guide. Load the chapters only when requested.
window.XianGuideData.guides.push({
 id:'ranger',name:'Ranger',cat:'characters',icon:'assets/armory/combat-ranger.webp',
 source:'assets/armory/ranger-guide.json',author:'Allyria · XIAN S2 notes',updated:'16 Dec 2026',
 chapters:[
  ['overview','Overview'],['skills','Skills & Traits'],['stigmas','Stigmas'],
  ['boards','Daevanion Boards'],['rotation','Season 2 rotation'],['gear','Gear & Stats'],
  ['account','Progression Systems'],['damage','Damage Formula'],['showcase','Showcase'],['changelog','Changelog']
 ]
});
// Global class guides use the same local chapter reader as Ranger.
for(const [id,name] of [['chanter','Chanter'],['cleric','Cleric']]){
 window.XianGuideData.guides.push({
  id,name,cat:'characters',icon:'assets/armory/combat-'+id+'.webp',
  source:'assets/armory/'+id+'-guide.json',author:'XIAN',updated:'15 Dec 2026',
  chapters:[
   ['overview', 'First Steps'], ['macro', 'Hotbar & Macro'],
   ['play', 'Solo & Party'], ['skills', 'Skills & Priorities'],
   ['stigmas', 'Five Stigmas'], ['gear', 'Gear & Stats'],
   ['boards', 'Daevanion Boards'], ['arcana', 'Arcana'],
   ['account', 'Titles & Pantheon'], ['sources', 'Sources']
  ]
 });
}
})();

// Attach corrections to the original paragraph or encounter on both clients.
// Never write user markup into a guide. Only validated video IDs reach the player.
window.XianGuideChanges=(()=>{
 let repaint=()=>{};
 window.addEventListener('xian-guide-content',()=>repaint());
 function hash(s){
  let h=2166136261;
  for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
  return (h>>>0).toString(36);
 }
 function mount(view,scope,openVideo,stamp){
  const desk=window.XianGuideTools===true;
  const tasks=[],seen=new Map();
  function track(label,node,draw,edit){
   const count=seen.get(label)||0;seen.set(label,count+1);
   const id='g'+hash(scope)+'_'+hash(label+'#'+count);
   tasks.push(changes=>draw(changes[id]||{}));
   if(!desk)return;
   node.classList.add('gc-edit');
   node.type='button';node.dataset.editorUi='true';
   node.onclick=e=>{
    e.stopPropagation();
    window.XianGuideEditor?.(id,edit,XianContent.changes()[id]||{});
   };
  }
  function control(label){
   const btn=document.createElement('button');
   btn.textContent=label;btn.title='Edit guide content · also shared with your paired phone';
   return btn;
  }
  const texts=view.querySelectorAll('.gd-intro p,.gd-prep li,.gd-boss-summary,.gd-mech-body p,.gd-book-intro,.rg-content :is(p,li,blockquote,td,.rg-rank small),.gd-figure figcaption');
  for(const node of texts){
   if(node.querySelector('button,a,input,video,p,ul,ol,table,small')||node.closest('button,a'))continue;
   if([...node.querySelectorAll('img')].some(img=>!img.matches('.rg-ic,.rg-si,.rg-skill')))continue;
   const tip=node.querySelector(':scope>.gd-tag');
   const original=[...node.childNodes].filter(n=>n!==tip&&n.nodeName!=='IMG');
   const text=original.map(n=>n.textContent).join('').trim();
   if(!text)continue;
   const edit=control('Edit text'),custom=document.createElement('span');
   edit.classList.add('gc-pencil');edit.setAttribute('aria-label','Edit text');
   edit.innerHTML='<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" viewBox="0 0 24 24"><path d="m4 16 12-12 4 4-12 12-5 1zM14 6l4 4"/></svg>';
   custom.style.whiteSpace='pre-line';custom.style.overflowWrap='anywhere';
   if(desk)node.append(edit);
   track('text:'+text,edit,v=>{
    if(v.text!=null){
     original.forEach(n=>n.remove());custom.textContent=v.text;
     if(!custom.parentElement)node.insertBefore(custom,edit.parentNode?edit:null);
    }else if(custom.parentElement)custom.replaceWith(...original);
   },{text});
  }
  function videoTarget(node,anchor,name){
   const button=node||document.createElement('button'),edit=control(node?'Edit video':'Add video');
   if(!node){button.type='button';button.className='gd-time';anchor.append(button)}
   if(desk)button.after(edit);
   const click=button.onclick,title=button.title,original=[...button.childNodes];
   const video=button.dataset.video,start=Number(button.dataset.start||0);
   track('video:'+name+':'+(video||''),edit,v=>{
    button.hidden=!v.video&&!node;if(!node)button.style.display=v.video?'':'none';
    if(!node&&!v.video){edit.textContent='Add video';return}
    if(v.video){
     button.textContent='▶ '+stamp(v.start);
     button.title='Watch from '+stamp(v.start);
     button.onclick=()=>openVideo({id:v.video},v.start,name);
    }else if(button.onclick!==click){button.replaceChildren(...original);button.title=title;button.onclick=click}
    if(!node)edit.textContent=v.video?'Edit video':'Add video';
   },{video:video||'',start});
  }
  for(const btn of view.querySelectorAll('.gd-time,[data-video]')){
   const name=btn.closest('.gd-mech-head,.gd-boss-head')?.querySelector('h3,h4')?.textContent||view.querySelector('.gd-title')?.textContent;
   videoTarget(btn,null,name);
  }
  for(const group of view.querySelectorAll('.gd-guide-head,.gd-boss-head,.gd-mech-head,.rg-content h3')){
   const name=group.querySelector('h2,h3,h4')?.textContent||group.textContent.trim();
   const anchor=group.querySelector('.gd-boss-role,.gd-meta')||group;
   if(!group.querySelector('.gd-time'))videoTarget(null,anchor,name);
   const edit=control('Add photo');
   if(desk)anchor.append(edit);
   let img;
   track('image:'+name,edit,v=>{
    edit.textContent=v.image?'Edit photo':'Add photo';
    if(img&&img.dataset.noteImage===v.image)return;
    img?.remove();img=null;
    if(!v.image)return;
    img=document.createElement('img');img.className='gc-photo';img.alt='Screenshot · '+name;
    img.dataset.noteImage=v.image;img.loading='lazy';
    img.style.cssText='display:block;max-width:100%;max-height:420px;object-fit:contain;cursor:zoom-in;margin:12px auto;border-radius:8px';
    group.after(img);XianContent.hydrate(img);
    img.onclick=()=>{
     if(!img.src)return;
     const dlg=document.createElement('dialog'),full=document.createElement('img');
     dlg.style.cssText='padding:4px;background:#101215;border:1px solid #444;border-radius:10px';
     full.src=img.src;full.alt=img.alt;full.style.cssText='display:block;max-width:90vw;max-height:85vh;cursor:zoom-out';
     dlg.append(full);document.body.append(dlg);dlg.onclick=()=>dlg.close();dlg.onclose=()=>dlg.remove();dlg.showModal();
    };
   },{image:true});
  }
  repaint=()=>{const edits=XianContent.changes();for(const task of tasks)task(edits)};
  repaint();
 }
 return {mount};
})();

/* Guides · instance and boss guides with own mechanic diagrams and in-app video at the right moment.
   Text and diagrams are XIAN's own write-up of facts cross-checked on several guide sites (credited per guide). */
window.XianGuides = { mount(main,sections,nav,before) {
 'use strict';
 const data=window.XianGuideData;if(!data)return null;
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
 const svgNS='http://www.w3.org/2000/svg';
 const bridge=window.chrome?.webview,send=(action,extra={})=>bridge?.postMessage({action,...extra});
 const store={get(k,d){try{return localStorage.getItem('xian.guides.'+k)??d}catch{return d}},set(k,v){try{localStorage.setItem('xian.guides.'+k,v)}catch{}}};
 const secs=t=>{if(typeof t==='number')return t;const p=String(t).split(':').map(Number);return p.reduce((a,v)=>a*60+v,0)};
 const opensAt=g=>g.opens?Date.parse(g.opens+'T00:00:00Z'):0,isOpen=g=>Date.now()>=opensAt(g);
 const day=d=>new Date(Date.parse(d+'T12:00:00Z')).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
 const seasonText=g=>isOpen(g)?'Season 2':'Season 2 · opens '+day(g.opens);
 const stamp=s=>{s=secs(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=String(s%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+r:m+':'+r};

 const page=el('section','section guides-page');page.id='guides';sections.push(page);main.append(page);
 const link=el('a');link.href='#guides';link.append(el('span','nav-ico'),el('span','','Guides'));
 if(before?.parentNode===nav)nav.insertBefore(link,before);else nav.append(link);

 const head=el('header','gd-head'),title=el('h1','desktop-page-title','Guides');
 head.append(title);
 const layout=el('div','gd-layout'),side=el('nav','gd-nav'),view=el('article','gd-view');
// Inside XianGuides.mount. Keep the desktop 1.48 library and chapters alongside the phone's existing video player.
 data.groups.splice(data.groups.findIndex(group=>group.id==='nightmare'),0,{id:'characters',label:'Characters',single:'Class guide'});
 // Adapted from Allyria’s supplied Global PvE guide. Load the chapters only when requested.
 data.guides.push({
  id:'ranger',name:'Ranger',cat:'characters',icon:'assets/armory/combat-ranger.webp',
  source:'assets/armory/ranger-guide.json',author:'Allyria · XIAN S2 notes',updated:'16 Dec 2026',
  chapters:[
   ['overview','Overview'],['skills','Skills & Traits'],['stigmas','Stigmas'],
   ['boards','Daevanion Boards'],['rotation','Season 2 rotation'],['gear','Gear & Stats'],
   ['account','Progression Systems'],['damage','Damage Formula'],['showcase','Showcase'],['changelog','Changelog']
  ]
 });
// Global class guides use the same local chapter reader as Ranger.
for(const [id,name] of [['chanter','Chanter'],['cleric','Cleric']]){
 data.guides.push({
  id,name,cat:'characters',icon:'assets/armory/combat-'+id+'.webp',
  source:'assets/armory/'+id+'-guide.json',author:'XIAN',updated:'15 Dec 2026',
  chapters:[
   ['overview', 'First Steps'], ['macro', 'Hotbar & Macro'],
   ['play', 'Solo & Party'], ['skills', 'Skills & Priorities'],
   ['stigmas', 'Five Stigmas'], ['gear', 'Gear & Stats'],
   ['boards', 'Daevanion Boards'], ['arcana', 'Arcana'],
   ['account', 'Titles & Pantheon'], ['sources', 'Sources']
  ]
 });
}
 side.setAttribute('aria-label','Guide library');layout.append(side,view);page.append(head,layout);

 const guides=new Map(data.guides.map(g=>[g.id,g]));
 let current=guides.get(store.get('instance',''))||data.guides[0];
 const items=new Map(),groupBoxes=[];
 const chapters=new Map(),books=new Map();
 let priorGroups=null;
 // Show the class emblem in the picker and in the chapter header.
 function classIcon(g){
  const icon=el('span','gd-class-icon');icon.dataset.guideClass=g.id;
  icon.style.maskImage='url("'+g.icon+'")';icon.setAttribute('aria-hidden','true');return icon;
 }
 // Season filter: All / S1 / S2 (the Season 2 overview counts as S2)
 const seasonOf=g=>g.season||2;
 const filter=el('div','gd-filter');filter.setAttribute('role','tablist');filter.setAttribute('aria-label','Season');
 const navList=el('div','gd-nav-list');side.append(filter,navList);
 let season=store.get('season','all');if(!['all','1','2'].includes(season))season='all';
 const fbtn=new Map();
 for(const [id,label] of [['all','All'],['1','S1'],['2','S2']]){const b=el('button','gd-filter-btn',label);b.type='button';b.setAttribute('role','tab');b.onclick=()=>setSeason(id,true);fbtn.set(id,b);filter.append(b)}
 for(const group of data.groups){
  const list=data.guides.filter(g=>g.cat===group.id);if(!list.length)continue;
  const box=el('details','gd-group');box.open=true;box.append(el('summary','gd-group-title',group.label));
  for(const g of list){
   const b=el('button','gd-item');b.type='button';b.append(el('span','gd-item-name',g.name));
   if(g.season===2){const s=el('span','gd-s2','S2');s.title=seasonText(g);b.append(s)}
   items.set(g.id,b);box.append(b);
   if(g.chapters){
    b.prepend(classIcon(g));b.append(el('span','gd-s2','PvE'));
    const sub=el('div','gd-chapters');sub.hidden=true;sub.id='gd-chapters-'+g.id;
    b.setAttribute('aria-controls',sub.id);b.setAttribute('aria-expanded','false');
    chapters.set(g.id,sub);box.append(sub);
    // Browsing a class only changes the chapter list. Selecting a chapter opens the guide.
    b.onclick=()=>showChapters(sub.hidden?g.id:null);
    g.chapters.forEach(([key,name],i)=>{
     const entry=el('button','gd-chapter');entry.type='button';
     entry.append(el('span','',String(i+1).padStart(2,'0')),name);
     entry.onclick=()=>select(g.id,true,key);sub.append(entry);
    });
   }else b.onclick=()=>select(g.id,true);
  }
  navList.append(box);groupBoxes.push([box,list]);
 }
 function showChapters(id){
  for(const [key,sub] of chapters){
   const open=key===id;
   sub.hidden=!open;
   items.get(key).setAttribute('aria-expanded',String(open));
  }
  // Keep the new heading and first choices in view when a longer list above it folds.
  const sub=chapters.get(id);
  if(!sub||!navList.clientHeight)return;
  const list=navList.getBoundingClientRect(),button=items.get(id).getBoundingClientRect();
  if(button.top<list.top||button.bottom+Math.min(sub.offsetHeight,120)>list.bottom)
   navList.scrollTop+=button.top-list.top-4;
 }
 // Class guides remain available in either season.
 function setSeason(id,user){
  season=id;store.set('season',id);
  for(const [k,b]of fbtn){b.classList.toggle('active',k===id);b.setAttribute('aria-selected',String(k===id))}
  const vis=g=>!!g.chapters||id==='all'||String(seasonOf(g))===id;
  for(const [box,list]of groupBoxes){let any=false;for(const g of list){const v=vis(g);items.get(g.id).hidden=!v;any||=v}box.hidden=!any}
  if(user&&!vis(current)){const first=data.guides.find(vis);if(first)select(first.id,false)}
  if(user){
   for(const [box] of groupBoxes)box.open=false;
   if(priorGroups)priorGroups.fill(false);
   navList.scrollTop=0;
  }
 }

 // Dungeons open on Hard, raids on Normal; tabs still switch within a guide.
 const defaultMode=g=>{const ids=(g.modes||[]).map(m=>m.id);if(g.cat==='expedition'&&ids.includes('hard'))return 'hard';if(g.cat==='sanctuary'&&ids.includes('normal'))return 'normal';return ids[0]||''};
 // Remember the previous instance groups while a class guide is open.
 function select(id,scroll,chapter,anchor){
  const g=guides.get(id);if(!g)return;current=g;store.set('instance',id);
  if(g.chapters&&!priorGroups){
   priorGroups=groupBoxes.map(([box])=>box.open);
   for(const [box,list] of groupBoxes)box.open=list.includes(g);
   navList.scrollTop=0;
  }else if(!g.chapters&&priorGroups){
   groupBoxes.forEach(([box],i)=>box.open=priorGroups[i]);
   priorGroups=null;
  }
  items.get(id).closest('details').open=true;
  // Page controls should leave the menu alone while reading the same guide.
  if(!items.get(id).classList.contains('active')){
   navList.querySelector('.gd-chapter[aria-current]')?.removeAttribute('aria-current');
   showChapters(id);
  }
  if(scroll&&g.modes)store.set('mode.'+id,defaultMode(g));
  for(const [k,b]of items){const on=k===id;b.classList.toggle('active',on);if(on)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')}
  if(g.chapters)renderChapter(g,chapter,anchor);else render();
  if(scroll)window.scrollTo({top:0,behavior:'instant'});
 }

 // Class guides use local, preprocessed chapter data. Only mount the selected chapter.
 function renderChapter(g,key,anchor){
  key=key||store.get('chapter.'+g.id,'');
  const index=Math.max(0,g.chapters.findIndex(([id])=>id===key));
  const [chapter,name]=g.chapters[index];
  store.set('chapter.'+g.id,chapter);
  const sub=chapters.get(g.id);
  Array.from(sub.children).forEach((btn,i)=>{
   if(i===index)btn.setAttribute('aria-current','page');else btn.removeAttribute('aria-current');
  });
  const active=sub.children[index];
  requestAnimationFrame(()=>{
   if(sub.hidden||!active.offsetWidth)return;
   const bounds=navList.getBoundingClientRect(),pos=active.getBoundingClientRect();
   if(pos.bottom>bounds.bottom)navList.scrollTop+=pos.bottom-bounds.bottom+6;
   if(pos.top<bounds.top)navList.scrollTop-=bounds.top-pos.top+6;
  });
  const top=el('header','gd-guide-head gd-book-head'),heading=el('div','gd-book-name');
  heading.append(classIcon(g),g.name,el('span','','Global PvE'));
  const pager=el('div','gd-pager');
  // Navigate without running past either end of the guide.
  function step(delta,label){
   const next=g.chapters[index+delta],button=el('button','gd-step',label);
   button.type='button';button.disabled=!next;
   button.title=next?next[1]:label;
   button.setAttribute('aria-label',label+' chapter'+(next?' · '+next[1]:''));
   button.onclick=()=>select(g.id,true,next[0]);return button;
  }
  pager.append(step(-1,'Previous'),el('span','',String(index+1).padStart(2,'0')+' / '+g.chapters.length),step(1,'Next'));
  top.append(heading,pager,el('h2','gd-title',name));
  const body=el('div','rg-content'),foot=el('footer','gd-sources gd-credit');
  foot.append(el('span','',g.name+' PvE guide by '+g.author+' · '+g.updated),el('span','','Game images © NCSOFT'));
  view.replaceChildren(top,body,foot);
  // Render the chosen chapter only if the reader is still on it.
  function show(book){
   if(!view.contains(body))return;
   const part=book[chapter];
   if(part.intro)top.append(el('p','gd-book-intro',part.intro));
   // Trusted package assets only. No user-authored markup or remote resources.
   body.innerHTML=part.blocks.join('\n');
   const headings=body.querySelectorAll(':scope>h3');
   if(part.shortcuts||headings.length>2){
    const shortcuts=el('div',part.shortcuts?'rg-start':'rg-jumps');
    shortcuts.setAttribute('role','group');shortcuts.setAttribute('aria-label',part.shortcuts?'Quick start':'On this page');
    if(part.shortcuts){
     for(const item of part.shortcuts){
      const b=el('button','gd-step'),icon=el('img');
      icon.src=item.icon;icon.alt='';b.type='button';
      b.append(icon,item.label);b.onclick=()=>select(g.id,true,item.key);shortcuts.append(b);
     }
    }else for(const h of headings){
     const b=el('button','gd-step',h.textContent);b.type='button';
     b.onclick=()=>h.scrollIntoView({block:'start'});shortcuts.append(b);
    }
    body.prepend(shortcuts);
   }
   wireChapter(body,g);
   XianGuideChanges.mount(view,g.id+'/'+chapter,openVideo,stamp);
   const next=g.chapters[index+1];
   if(next){
    const jump=step(1,'Next');jump.classList.add('gd-forward');jump.textContent='Next · '+next[1];body.append(jump);
   }
   if(anchor)requestAnimationFrame(()=>{
    if(view.contains(body))body.querySelector(anchor)?.scrollIntoView({block:'start'});
   });
  }
  if(books.has(g.id)){show(books.get(g.id));return}
  body.textContent='Opening guide…';
  fetch(g.source).then(r=>{if(!r.ok)throw Error('Missing guide');return r.json()}).then(book=>{
   books.set(g.id,book);show(book);
  }).catch(()=>{
   if(!view.contains(body))return;
   const retry=el('button','gd-step','Try again');retry.type='button';retry.onclick=()=>renderChapter(g,chapter,anchor);
   body.replaceChildren(el('p','','This chapter could not be opened.'),retry);
  });
 }
 // Activate the board tabs, references, video buttons and accessible image controls.
 function wireChapter(body,g){
  for(const list of body.querySelectorAll('[role=tablist]')){
   const tabs=Array.from(list.querySelectorAll('[role=tab]'));
   for(const [i,t] of tabs.entries()){
    t.onclick=()=>{
     for(const tab of tabs){
      tab.tabIndex=tab===t?0:-1;tab.setAttribute('aria-selected',String(tab===t));
      body.querySelector('#'+tab.getAttribute('aria-controls')).hidden=tab!==t;
     }
    };
    t.onkeydown=e=>{
     const k={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:tabs.length-1}[e.key];if(k==null)return;
     e.preventDefault();const next=tabs[(k+tabs.length)%tabs.length];next.focus();next.click();
    };
   }
  }
  for(const a of body.querySelectorAll('[data-chapter]'))a.onclick=e=>{
   e.preventDefault();
   const dest=body.querySelector(a.hash);
   if(dest)dest.scrollIntoView({block:'start'});else select(g.id,true,a.dataset.chapter,a.hash);
  };
  for(const b of body.querySelectorAll('[data-video]'))b.onclick=()=>{
   const label=[b.querySelector('b')?.textContent,b.querySelector('.rg-mode')?.textContent].filter(Boolean).join(' · ');
   openVideo({id:b.dataset.video,channel:g.author},0,label||g.name);
  };
  for(const img of body.querySelectorAll('img.rg-z')){
   img.tabIndex=0;img.setAttribute('role','button');img.title='Enlarge image';
   img.setAttribute('aria-label','Enlarge '+(img.alt||'guide image'));
   // The phone handles taps with the same zoom and rotation controls as Notes.
   img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();img.click()}};
  }
 }
 // ---------- Portraits: own stylised crest tiles, no third-party artwork ----------
 function portrait(boss,final){
  const hue=boss.hue??[...boss.name].reduce((a,c)=>(a*31+c.charCodeAt(0))%360,7);
  const tile=el('div','gd-portrait'+(final?' final':''));tile.style.setProperty('--h',hue);tile.setAttribute('aria-hidden','true');
  const words=boss.name.replace(/['’]s\b/g,'').split(/\s+/).filter(w=>/^[A-Z]/.test(w));
  const letter=(boss.short||words[words.length-1]||boss.name)[0];
  tile.innerHTML='<svg viewBox="0 0 52 52"><path class="gd-crest" d="M26 5 44 15v22L26 47 8 37V15Z"/><path class="gd-crest-in" d="M26 10.5 39.5 18v16L26 41.5 12.5 34V18Z"/></svg>';
  tile.append(el('span','gd-portrait-letter',letter));
  if(boss.icon){const img=el('img','gd-portrait-img');img.alt='';img.decoding='async';img.src='assets/guides/'+boss.icon+'.webp';img.onload=()=>tile.classList.add('has-img');img.onerror=()=>img.remove();tile.append(img)}
  return tile;
 }

 // ---------- Mechanic diagrams: a tiny shape language drawn in the app's own style ----------
 function diagram(spec){
  const s=document.createElementNS(svgNS,'svg');s.setAttribute('viewBox','0 0 100 100');s.setAttribute('class','gd-diagram');s.setAttribute('role','img');
  if(spec.caption)s.setAttribute('aria-label',spec.caption);
  const add=(tag,attrs,cls)=>{const n=document.createElementNS(svgNS,tag);for(const k in attrs)n.setAttribute(k,attrs[k]);if(cls)n.setAttribute('class',cls);s.append(n);return n};
  const defs=add('defs',{});defs.innerHTML='<marker id="gdA" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="currentColor"/></marker>';
  const polar=(cx,cy,r,deg)=>{const a=(deg-90)*Math.PI/180;return [cx+r*Math.cos(a),cy+r*Math.sin(a)]};
  const sector=(cx,cy,r,a1,a2)=>{const [x1,y1]=polar(cx,cy,r,a1),[x2,y2]=polar(cx,cy,r,a2);return 'M'+cx+' '+cy+'L'+x1.toFixed(2)+' '+y1.toFixed(2)+'A'+r+' '+r+' 0 '+((a2-a1+360)%360>180?1:0)+' 1 '+x2.toFixed(2)+' '+y2.toFixed(2)+'Z'};
  if(spec.arena!=='none'){if(spec.arena==='square')add('rect',{x:5,y:5,width:90,height:90,rx:6},'gd-arena');else add('circle',{cx:50,cy:50,r:45},'gd-arena')}
  for(const [type,...a]of spec.shapes||[]){
   if(type==='danger'||type==='safe'||type==='zone')add('circle',{cx:a[0],cy:a[1],r:a[2]},'gd-'+(type==='zone'?(a[3]||'danger'):type));
   else if(type==='donut'){add('path',{d:'M'+(a[0]-a[3])+' '+a[1]+'a'+a[3]+' '+a[3]+' 0 1 0 '+a[3]*2+' 0a'+a[3]+' '+a[3]+' 0 1 0 '+(-a[3]*2)+' 0ZM'+(a[0]-a[2])+' '+a[1]+'a'+a[2]+' '+a[2]+' 0 1 1 '+a[2]*2+' 0a'+a[2]+' '+a[2]+' 0 1 1 '+(-a[2]*2)+' 0Z','fill-rule':'evenodd'},'gd-'+(a[4]||'danger'))}
   else if(type==='sector')add('path',{d:sector(a[0],a[1],a[2],a[3],a[4])},'gd-'+(a[5]||'danger'));
   else if(type==='arc'){const [cx,cy,r1,r2,a1,a2]=a,p=(r,d)=>polar(cx,cy,r,d).map(v=>v.toFixed(2)).join(' ');add('path',{d:'M'+p(r1,a1)+'L'+p(r2,a1)+'A'+r2+' '+r2+' 0 0 1 '+p(r2,a2)+'L'+p(r1,a2)+'A'+r1+' '+r1+' 0 0 0 '+p(r1,a1)+'Z'},'gd-'+(a[6]||'safe'))}
   else if(type==='rect')add('rect',{x:a[0],y:a[1],width:a[2],height:a[3],rx:1.5},'gd-'+(a[4]||'danger'));
   else if(type==='wave')add('circle',{cx:a[0]??50,cy:a[1]??50,r:a[2]},'gd-wave');
   else if(type==='ring')add('circle',{cx:a[0],cy:a[1],r:a[2]},'gd-ring'+(a[3]?' gd-'+a[3]:''));
   else if(type==='bar')add('line',{x1:a[0],y1:a[1],x2:a[2],y2:a[3]},'gd-bar'+(a[4]?' gd-'+a[4]:''));
   else if(type==='path')add('path',{d:a[0]},'gd-'+(a[1]||'route'));
   else if(type==='arrow')add('line',{x1:a[0],y1:a[1],x2:a[2],y2:a[3],'marker-end':'url(#gdA)'},'gd-arrow'+(a[4]?' gd-'+a[4]:''));
   else if(type==='rock')add('rect',{x:a[0]-4.5,y:a[1]-3.5,width:9,height:7,rx:2.5},'gd-rock'+(a[2]?' gd-'+a[2]:''));
   else if(type==='pillar'){add('circle',{cx:a[0],cy:a[1],r:a[2]||4},'gd-pillar'+(a[3]?' gd-'+a[3]:''))}
   else if(type==='orb')add('circle',{cx:a[0],cy:a[1],r:a[2]||3},'gd-orb gd-'+(a[3]||'blue'));
   else if(type==='p')add('circle',{cx:a[0],cy:a[1],r:2.6},'gd-player'+(a[2]?' gd-'+a[2]:''));
   else if(type==='star')add('path',{d:'M'+a[0]+' '+(a[1]-5)+'l1.5 3.4 3.6.4-2.7 2.4.8 3.6-3.2-1.9-3.2 1.9.8-3.6-2.7-2.4 3.6-.4Z'},'gd-star');
   else if(type==='boss'){add('circle',{cx:a[0],cy:a[1],r:a[2]||5},'gd-boss');add('path',{d:'M'+a[0]+' '+(a[1]-2.6)+'l2 2.6-2 2.6-2-2.6Z'},'gd-boss-mark')}
   else if(type==='grid'){const n=a[0],safe=a[1],size=80/n;for(let i=0;i<n*n;i++)add('rect',{x:10+(i%n)*size+.6,y:10+Math.floor(i/n)*size+.6,width:size-1.2,height:size-1.2,rx:1.2},i===safe?'gd-safe':'gd-tile')}
   else if(type==='text'){const t=add('text',{x:a[0],y:a[1],'text-anchor':a[3]||'middle'},'gd-label');t.textContent=a[2]}
  }
  return s;
 }

 // ---------- Video modal (youtube-nocookie embed, starts at the chosen second) ----------
 const modal=el('div','gd-modal');modal.hidden=true;modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');
 const panel=el('div','gd-modal-panel'),bar=el('div','gd-modal-bar'),barText=el('div','gd-modal-title'),barName=el('strong'),barMeta=el('span');
 const ext=el('a','gd-modal-link','Open on YouTube');ext.target='_blank';ext.rel='noopener noreferrer';
 const close=el('button','gd-modal-close');close.type='button';close.setAttribute('aria-label','Close video');close.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
 const frameBox=el('div','gd-modal-frame');barText.append(barName,barMeta);bar.append(barText,ext,close);panel.append(bar,frameBox);modal.append(panel);document.body.append(modal);
 const langName={en:'English',ru:'Russian commentary',ko:'Korean',zh:'Chinese',none:'No commentary'};
 function openVideo(video,at,label){
  if(!video?.id)return;const start=secs(at);
  const f=el('iframe');f.title=label||'Guide video';f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';
  f.src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(video.id)+'?start='+start+'&autoplay=1&rel=0&modestbranding=1&vq=hd1080';
  frameBox.replaceChildren(f);barName.textContent=label||'';barMeta.textContent='▶ '+stamp(start)+' · '+[video.channel,langName[video.lang]].filter(Boolean).join(' · ');
  ext.href='https://www.youtube.com/watch?v='+encodeURIComponent(video.id)+'&t='+start+'s';
  modal.hidden=false;send('modal',{open:true});close.focus({preventScroll:true});
 }
 function closeVideo(){if(modal.hidden)return;modal.hidden=true;frameBox.replaceChildren();send('modal',{open:false})}
 close.onclick=closeVideo;modal.addEventListener('pointerdown',e=>{if(!panel.contains(e.target))closeVideo()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.hidden){e.preventDefault();closeVideo()}});
 window.addEventListener('hashchange',closeVideo);
 function chip(video,at,label){
  const b=el('button','gd-time','▶ '+stamp(at));b.type='button';
  if(video?.id){b.dataset.video=video.id;b.dataset.start=String(secs(at))}
  if(!video?.id){b.disabled=true;b.title='No video for this moment yet';return b}
  if(video.lang&&video.lang!=='en')b.append(el('span','gd-time-lang',video.lang.toUpperCase()));
  b.title='Watch from '+stamp(at)+(video.lang&&video.lang!=='en'?' · '+langName[video.lang]:'');b.onclick=()=>openVideo(video,at,label);return b;
 }

 // ---------- Guide view ----------
 const tagText={wipe:'WIPE',tip:'TIP',warn:'DANGER',info:'NOTE'};
 function render(){
  if(current.roadmap)return renderRoadmap(current);
  const g=current,modes=g.modes||[{id:'normal',label:'Normal'}];
  let mode=store.get('mode.'+g.id,'');if(!modes.some(m=>m.id===mode))mode=defaultMode(g)||modes[0].id;
  const m=modes.find(x=>x.id===mode),video=g.video;
  const top=el('header','gd-guide-head'),h=el('h2','gd-title',g.name),meta=el('div','gd-meta');
  top.append(h,meta);
  const req=m.req??g.req;if(req)meta.append(el('span','gd-req',req));
  if(g.players)meta.append(el('span','gd-meta-text',g.players+' players'));
  meta.append(el('span','gd-meta-text',data.groups.find(x=>x.id===g.cat)?.single||''));
  if(g.season===2)meta.append(el('span','gd-season'+(isOpen(g)?'':' soon'),seasonText(g)));
  if(video?.id){const v=chip(video,g.at||0,g.name);v.firstChild.textContent='▶ Video guide';v.classList.add('gd-time-wide');meta.append(v)}
  const out=[top];
  if(modes.length>1){
   const tabs=el('div','gd-tabs');tabs.setAttribute('role','tablist');
   for(const x of modes){const t=el('button','gd-tab'+(x.id===mode?' active':''),x.label);t.type='button';t.setAttribute('role','tab');t.setAttribute('aria-selected',String(x.id===mode));t.onclick=()=>{store.set('mode.'+g.id,x.id);render()};tabs.append(t)}
   out.push(tabs);
  }
  const intro=[g.intro,m.intro].filter(Boolean);
  if(intro.length||g.prep?.length||g.season===1){
   const c=el('section','gd-card gd-intro');for(const p of intro)c.append(el('p','',p));
   if(g.note)c.append(el('p','gd-note',g.note));
   if(g.season===1&&g.cat!=='nightmare')c.append(el('p','gd-note',(Date.now()>=Date.parse('2026-12-16')?'Since':'From')+' 16 December the entry check uses Combat Power instead of item level. NC has not published Combat Power values for Season 1 instances yet; the item levels here are the Season 1 gates.'));
   if(g.prep?.length){const ul=el('ul','gd-prep');for(const t of g.prep)ul.append(el('li','',t));c.append(ul)}
   out.push(c);
  }
  const shown=(x)=>!x.modes||x.modes.includes(mode);
  g.bosses.filter(shown).forEach((b,i,all)=>{
   const card=el('section','gd-card gd-boss'),bh=el('header','gd-boss-head'),names=el('div','gd-boss-names');
   const final=b.final??i===all.length-1;
   const role=el('div','gd-boss-role');role.append(el('span','',b.role||(final?'Final boss':'Boss '+(i+1))));
   if(video?.id&&b.at!=null)role.append(chip(video,b.at,g.name+' · '+b.name));
   names.append(el('h3','gd-boss-name',b.name),role);bh.append(portrait(b,final),names);card.append(bh);
   if(b.summary)card.append(el('p','gd-boss-summary',b.summary));
   for(const x of (b.mechanics||[]).filter(shown)){
    const row=el('div','gd-mech'+(x.tag==='wipe'?' wipe':'')+(x.diagram?' has-diagram':''));
    if(x.diagram){const fig=el('figure','gd-figure');fig.append(diagram(x.diagram));if(x.diagram.caption)fig.append(el('figcaption','',x.diagram.caption));row.append(fig)}
    const body=el('div','gd-mech-body'),mh=el('div','gd-mech-head');
    if(x.tag)mh.append(el('span','gd-tag gd-tag-'+x.tag,tagText[x.tag]));
    if(x.modes&&modes.length>1)mh.append(el('span','gd-tag gd-tag-mode',x.modes.map(id=>modes.find(y=>y.id===id)?.label||id).join(' · ')+' only'));
    mh.append(el('h4','gd-mech-name',x.name));
    const mv=x.video||g.mvideo||video;if(mv?.id&&x.at!=null)mh.append(chip(mv,x.at,b.name+' · '+x.name));
    body.append(mh);
    for(const p of [].concat(x.text||[]))body.append(el('p','',p));
    if(x.tip){const t=el('p','gd-inline-tip');t.append(el('span','gd-tag gd-tag-tip','TIP'),document.createTextNode(x.tip));body.append(t)}
    row.append(body);card.append(row);
   }
   out.push(card);
  });
  const foot=el('footer','gd-sources');
  for(const [label,vid] of [['Video',video],['Mechanic timestamps',g.mvideo]]){if(!vid?.id)continue;const v=el('p');v.append(label+': ');const a=el('a','',vid.title||vid.channel||'YouTube');a.href='https://www.youtube.com/watch?v='+vid.id;a.target='_blank';a.rel='noopener noreferrer';v.append(a,(vid.channel?' by '+vid.channel:'')+(vid.lang?' · '+langName[vid.lang]:''));foot.append(v)}
  const src=el('p');src.append('Written by XIAN from facts cross-checked on ');
  (g.sources||[]).forEach((id,i,arr)=>{const s=data.sources[id];if(!s)return;const a=el('a','',s.name);a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';src.append(a,i<arr.length-2?', ':i===arr.length-2?' and ':'')});
  src.append('. Diagrams are simplified; check in-game cues.');foot.append(src);
  if(g.bosses.some(b=>b.icon)){const p=el('p','','Boss portraits: AION 2 game art © NCSOFT');
   if(g.bosses.some(b=>b.icon&&!/^\d+$/.test(b.icon))){const a=el('a','','MetaBot.GG');a.href='https://metabot.gg/en/aion-2/dungeons';a.target='_blank';a.rel='noopener';p.append(', partly via ',a)}
   p.append('.');foot.append(p)}
  if(g.checked)foot.append(el('p','gd-checked','Last checked '+g.checked));
  out.push(foot);
  view.replaceChildren(...out);
  XianGuideChanges.mount(view,g.id+'/'+mode,openVideo,stamp);
 }
 function renderRoadmap(g){
  const top=el('header','gd-guide-head'),meta=el('div','gd-meta');top.append(el('h2','gd-title',g.name),meta);
  meta.append(el('span','gd-meta-text',g.sub));
  const out=[top],intro=el('section','gd-card gd-intro');for(const p of g.intro)intro.append(el('p','',p));out.push(intro);
  const card=el('section','gd-card gd-road'),list=el('ol','gd-road-list');card.append(el('h3','gd-road-title','Release timeline'));
  for(const r of g.roadmap){
   const li=el('li','gd-road-row'+(Date.now()>=Date.parse(r.date+'T00:00:00Z')?' live':''));
   const when=el('time','gd-road-date',day(r.date));when.dateTime=r.date;
   const what=el('div','gd-road-what'),name=r.guide&&guides.has(r.guide)?el('button','gd-road-link',r.name):el('strong','',r.name);
   if(name.tagName==='BUTTON'){name.type='button';name.onclick=()=>select(r.guide,true)}
   what.append(name,el('span','gd-road-type',r.type));if(r.text)what.append(el('p','',r.text));
   li.append(when,what);if(r.cp)li.append(el('span','gd-req',r.cp+' CP'));list.append(li);
  }
  card.append(list,el('p','gd-note','* Planned value, may change. The lowest mode or stage is shown; open a dungeon for all modes.'));out.push(card);
  if(g.tips?.length){const t=el('section','gd-card gd-intro');t.append(el('h3','gd-road-title','Good to know'));const ul=el('ul','gd-prep');for(const x of g.tips)ul.append(el('li','',x));t.append(ul);out.push(t)}
  const foot=el('footer','gd-sources'),p=el('p'),a=el('a','',g.source.name);a.href=g.source.url;a.target='_blank';a.rel='noopener noreferrer';
  p.append('Summarised by XIAN from ',a,' (published 11 December 2026).');foot.append(p);out.push(foot);
  view.replaceChildren(...out);
  XianGuideChanges.mount(view,g.id,openVideo,stamp);
 }
 setSeason(season,false);
 if(items.get(current.id)?.hidden){const f=data.guides.find(g=>!items.get(g.id).hidden);if(f)current=f}
 select(current.id);
 return {page,link};
}};

// Windows only. Reads the local PvP log. No DOM, no storage and no network in this file.
;(root=>{
 'use strict';
 const DAY=86400000,MIN=60000;
 // Season 2, first half: wikily.gg/aion-2/abyss/ranks, read 24 December 2026. A rank needs the place and the points.
 const points=[15000000,9750000,6750000,4500000,3150000,2625000,2100000,1575000,1125000,750000,563000,413000,263000,135000,56000,26000,9000,2000,0];
 const places=[1,2,4,6,20,40,70,100,150,200,250,300,400,500,600,700,800,1000,Infinity];
 // Official halves: 16 December to 27 January, and to 10 March. The hour follows the weekly maintenance.
 const halves=[Date.UTC(2026,11,16,7),Date.UTC(2027,0,27,7),Date.UTC(2027,2,10,7)];
 function half(now){
  const i=halves.findLastIndex(t=>now>=t);
  return i<0||i>=halves.length-1?null:{number:i+1,start:halves[i],end:halves[i+1]};
 }
 function gradeFor(rank,score){
  const byPlace=rank>0?places.findIndex(p=>rank<=p)+1:19,byPoints=points.findIndex(p=>score>=p)+1;
  return {place:byPlace,points:byPoints,grade:Math.max(byPlace,byPoints)};
 }
 function next(reading){
  if(!reading||!(reading.grade>1&&reading.grade<=19))return null;
  const grade=reading.grade-1,need=points[grade-1],place=places[grade-1],floor=points[reading.grade-1];
  const pointsOk=reading.points>=need,placeOk=reading.rank>0&&reading.rank<=place;
  return {grade,need,place,pointsOk,placeOk,missing:Math.max(0,need-reading.points),
   part:pointsOk?1:Math.max(0,Math.min(1,(reading.points-floor)/(need-floor)))};
 }

 // The server is only known for players who killed you. A name that belongs to one server is the same player.
 function keys(events){
  const servers=new Map();
  for(const e of events)if(e.server&&e.name){const s=servers.get(e.name)||new Set();s.add(e.server);servers.set(e.name,s)}
  return e=>{const s=servers.get(e.name);return s&&s.size>1?e.name+'@'+(e.server||'?'):e.name};
 }
 // Only fights between players count. An older log can still hold deaths by monsters.
 const fights=events=>events.filter(e=>e.kind==='kill'||e.kind==='death'||e.kind==='assist').sort((a,b)=>a.at-b.at);
 // Oldest first in, newest first out. Every row knows the tally and the streak at that moment.
 function feed(events){
  const list=fights(events),key=keys(list),tally=new Map(),rows=[];
  let streak=0;
  for(const e of list){
   const k=key(e),t=tally.get(k)||{kills:0,deaths:0,last:null,job:null};
   t.job=e.job||t.job;
   const row={...e,key:k};
   if(e.kind==='assist'){tally.set(k,t);rows.push(Object.assign(row,{kills:t.kills,deaths:t.deaths}));continue}
   if(e.kind==='kill'){t.kills++;streak++;row.streak=streak;row.revenge=t.last==='death'}
   else{t.deaths++;row.ended=streak;streak=0}
   t.last=e.kind;tally.set(k,t);rows.push(Object.assign(row,{kills:t.kills,deaths:t.deaths}));
  }
  for(const row of rows)if(row.key&&!row.job)row.job=tally.get(row.key).job;
  return rows.reverse();
 }
 function stats(events,from=0,to=Infinity){
  const list=fights(events).filter(e=>e.at>=from&&e.at<=to);
  const r={kills:0,deaths:0,assists:0,streak:0,best:0,first:list[0]?.at??null,last:list.at(-1)?.at??null};
  for(const e of list){
   if(e.kind==='assist'){r.assists++;continue}
   if(e.kind==='kill'){r.kills++;r.streak++;r.best=Math.max(r.best,r.streak)}
   else{r.deaths++;r.streak=0}
  }
  r.kd=r.kills+r.deaths?r.kills/Math.max(1,r.deaths):null;
  return r;
 }
 function rivals(events){
  const list=fights(events),key=keys(list),map=new Map();
  for(const e of list){
   if(e.kind==='assist')continue;
   const k=key(e),r=map.get(k)||{key:k,name:e.name,server:0,job:null,kills:0,deaths:0,at:0,last:null};
   r[e.kind==='kill'?'kills':'deaths']++;r.at=e.at;r.last=e.kind;r.job=e.job||r.job;r.server=e.server||r.server;map.set(k,r);
  }
  return [...map.values()].sort((a,b)=>(b.kills+b.deaths)-(a.kills+a.deaths)||b.at-a.at);
 }
 function classes(events){
  const map=new Map();
  for(const row of feed(events)){
   if(row.kind==='assist'||!row.job)continue;
   const c=map.get(row.job)||{job:row.job,kills:0,deaths:0};c[row.kind==='kill'?'kills':'deaths']++;map.set(row.job,c);
  }
  return [...map.values()].sort((a,b)=>(b.kills+b.deaths)-(a.kills+a.deaths)||a.job.localeCompare(b.job));
 }

 // The in-game ranking holds totals. The difference needs a ranking opened before and after.
 function between(readings,start,end,slack=30*MIN){
  const moments=readings.flatMap(r=>r.last>r.at?[[r.at,r],[r.last,r]]:[[r.at,r]]).sort((a,b)=>a[0]-b[0]);
  const before=moments.findLast(([t])=>t<=start&&start-t<=slack)||moments.find(([t])=>t>start&&t<end);
  const after=before&&moments.findLast(([t])=>t<=end+slack&&t>before[0]);
  if(!after)return null;
  const [from,a]=before,[to,b]=after;
  if(b.kills<a.kills||b.deaths<a.deaths||b.assists<a.assists)return null;
  return {from,to,partial:from>start+MIN,points:b.points-a.points,kills:b.kills-a.kills,deaths:b.deaths-a.deaths,assists:b.assists-a.assists};
 }
 const earned=(gains,from,to)=>gains.reduce((sum,g)=>g.at>=from&&g.at<to?sum+g.points:sum,0);
 function ranked(gains,from,to){const own=gains.filter(g=>g.at>=from&&g.at<to&&g.rank);return own.length?own.reduce((sum,g)=>sum+g.rank,0):null}
 // The game's own difference beats the live assist count. A log from before the live count has neither.
 function totals(s,game,rank,live){
  const seen=live||s.assists>0||rank!=null;
  return {game,assists:game?Math.max(game.assists,game.partial?s.assists:0):seen?s.assists:null,rank:rank??game?.points??null};
 }
 // The ranking is a moment. The live total can be newer, also after losing points.
 function latest(reading,score){
  return reading&&score&&score.at>reading.last?{...reading,points:score.points,scoredAt:score.at}:reading;
 }
 // The week turns on Wednesday 07:00 UTC, like the game's own weekly counters.
 function weekStart(now){
  const d=new Date(now);d.setUTCHours(7,0,0,0);while(d.getUTCDay()!==3||d>now)d.setUTCDate(d.getUTCDate()-1);
  return d.getTime();
 }
 const sources=[['fights','Monsters and players'],['quests','Quests and duties'],['supply','Supply requests'],['boxes','Boxes and items'],['abyss','Abyss events'],['dungeons','Dungeons'],['mail','Mail and rewards'],['other','Other']];
 // Everything earned since the reset. The game's weekly counter can know of points this PC never saw.
 function week({gains,start,limit,score,reading},now){
  const from=weekStart(now),reset=from+7*DAY,list=gains.filter(g=>g.at>=from),began=start?.reset===reset?start:null;
  const cap=limit&&limit.reset===reset&&limit.cap>0?limit:null,own=list.reduce((sum,g)=>sum+g.points+(g.away||0),0);
  const ap=began?.ap||own||cap?Math.max(own,cap?.earned||0):null,by=sources.map(([key,name])=>({key,name,points:list.reduce((sum,g)=>sum+(g.from?.[key]||0),0)}));
  by.push({key:'away',name:'Not seen live',points:(ap||0)-by.reduce((sum,s)=>sum+s.points,0)});
  const total=latest(reading,score)||score;
  return {reset,ap,since:cap&&cap.earned>=own?null:began?.ap||null,cap,by:by.filter(s=>s.points>0).sort((a,b)=>b.points-a.points),
   rank:began?.rank&&total&&(total.scoredAt||total.last||total.at)>=from?total.points-began.rankPoints:null,rankSince:began?.rank||null,total:total?.points??null};
 }

 // Thursday and Saturday at 21:00 are official. 22:00 as the end comes from players.
 function siegeOn(day){const s=new Date(day);s.setHours(21,0,0,0);const e=new Date(day);e.setHours(22,0,0,0);return {start:s.getTime(),end:e.getTime()}}
 function siege(now){
  for(let i=0;i<8;i++){
   const day=new Date(now);day.setDate(day.getDate()+i);
   if(day.getDay()!==4&&day.getDay()!==6)continue;
   const s=siegeOn(day);if(now<s.end)return {...s,active:now>=s.start};
  }
  return null;
 }
 function rift(now){
  const at=[];
  for(let d=0;d<2;d++)for(const hour of [2,5,8,11,14,17,20,23]){const t=new Date(now);t.setDate(t.getDate()+d);t.setHours(hour,0,0,0);at.push(t.getTime())}
  const start=at.find(t=>now<t+10*MIN);
  return {start,end:start+10*MIN,active:now>=start};
 }
 function sieges(log,now,count=12){
  const times=[...log.events.map(e=>e.at),...log.gains.map(g=>g.at)];
  if(!times.length)return [];
  const first=Math.min(...times),found=[];
  for(let i=0;i<92&&found.length<count;i++){
   const day=new Date(now);day.setDate(day.getDate()-i);
   if(day.getDay()!==4&&day.getDay()!==6)continue;
   const s=siegeOn(day);if(s.start>now)continue;if(s.end<first)break;
   const seen=fights(log.events).filter(e=>e.at>=s.start&&e.at<s.end&&(e.world===20||e.world===22||e.world===23));
   const ap=earned(log.gains,s.start,s.end),rank=ranked(log.gains,s.start,s.end),game=between(log.readings,s.start,s.end,60*MIN);
   if(!seen.length&&!ap&&!rank)continue;
   const own=stats(seen);
   found.push({...s,active:now<s.end,...own,ap,...totals(own,game,rank,false)});
  }
  return found;
 }
 function session(run,log,now){
  if(!run)return null;
  const end=run.live?now:run.end,own=stats(log.events,run.start,end);
  return {...run,end,...own,ap:run.points,...totals(own,between(log.readings,run.start,end),run.rank??null,!!run.live)};
 }
 // One point per ranking, only from the current half. The totals start again in the next one.
 function history(readings,now){
  const h=half(now);
  return readings.filter(r=>!h||r.last>=h.start).map(r=>({at:r.last,points:r.points,rank:r.rank,grade:r.grade,kills:r.kills,deaths:r.deaths,assists:r.assists}));
 }
 function days(gains,now,count=14){
  const list=[];
  for(let i=count-1;i>=0;i--){
   const from=new Date(now);from.setHours(0,0,0,0);from.setDate(from.getDate()-i);
   const to=new Date(from);to.setDate(to.getDate()+1);
   list.push({at:from.getTime(),points:earned(gains,from.getTime(),to.getTime())});
  }
  return list;
 }
 const api={points,places,halves,half,gradeFor,next,feed,stats,rivals,classes,between,earned,latest,weekStart,week,siege,rift,sieges,session,history,days,DAY};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.XianAbyssData=api;
})(typeof window==='undefined'?globalThis:window);

/* Windows only. The Abyss page and its separate window are two views of the same local PvP log.
   PvpLog.cs records, abyss-data.js calculates and this file draws. Neither view starts a reader. */
;(()=>{
 'use strict';
 const storageKey='xian.abyss.v1',themeKey='xian.abyss.theme';
 const parts=[['kda','Kills / deaths / assists / K/D'],['streak','Kill streak'],['ap','Abyss Points'],['points','Rank points'],['rank','Abyss rank'],['feed','Last fights']];
 function preferences(raw){
  const shown=Array.isArray(raw?.parts)?parts.map(p=>p[0]).filter(p=>raw.parts.includes(p)):[];
  const scale=Number.isInteger(raw?.scale)&&raw.scale>=75&&raw.scale<=175&&raw.scale%5===0?raw.scale:100;
  return {parts:shown.length?shown:parts.map(p=>p[0]),scale,auto:raw?.auto===true,board:raw?.board==='all'?'all':'class',range:['session','week','season'].includes(raw?.range)?raw.range:'season'};
 }
 // Opens by itself only when a new trip starts, and closes only what it opened itself.
 function autoPopup(before,now,prefs,opened){
  const trip=run=>run&&(run.zone==='abyss'||run.zone==='rift')?run.id:null,was=trip(before.active),is=trip(now.active);
  if(prefs.auto&&is&&is!==was&&!now.detached)return 'popout';
  return opened&&was&&!is&&now.detached?'popin':null;
 }
 if(typeof module==='object'&&module.exports){module.exports={preferences,autoPopup};return}
 const root=document.documentElement,popup=root.hasAttribute('data-abyss-popup'),A=window.XianAbyssData,game=window.XianGameState;
 if(!A||window.XianAbyssPage)return;
 const bridge=window.chrome?.webview,send=command=>bridge?.postMessage({action:popup?'abyss-pvp':'pvp',command});
 const me='XIAN',ownJob='Ranger',everyone=0,ownList=4,siegePlace=200;
 // The class numbers of the ranking are not those of the Combat Meter.
 const codes={2:'Gladiator',3:'Templar',4:'Ranger',5:'Assassin',6:'Spiritmaster',7:'Sorcerer',8:'Cleric',9:'Chanter',12:'Brawler'};
 // On the PC every part is a block of its own in Edit layout. The phone keeps the plain page.
 const blocks=!popup&&!root.hasAttribute('data-mobile-app');
 const jobs={Ranger:['ranger','#4bb693'],Templar:['templar','#81a5ff'],Gladiator:['gladiator','#6ce2f7'],Sorcerer:['sorcerer','#b88dfe'],Chanter:['chanter','#eea638'],
  Cleric:['cleric','#e9d165'],Assassin:['assassin','#90e386'],Spiritmaster:['elementalist','#d367d3'],Brawler:['fighter','#e85a66']};
 const paths={
  crown:'M11.56 3.27a.5.5 0 0 1 .88 0l2.95 5.6a1 1 0 0 0 1.52.29l4.27-3.66a.5.5 0 0 1 .8.52l-2.83 10.25a1 1 0 0 1-.96.73H5.81a1 1 0 0 1-.96-.73L2.02 6.02a.5.5 0 0 1 .8-.52l4.27 3.66a1 1 0 0 0 1.52-.29zM5 21h14',
  swords:'M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M14.5 6.5 18 3h3v3l-3.5 3.5M5 14l4 4M7 17l-3 3M3 19l2 2',
  skull:'M9 12h.01M15 12h.01M8 20v2h8v-2M12.5 17l-.5-1-.5 1zM16 20a2 2 0 0 0 1.6-3.2 8 8 0 1 0-11.2 0A2 2 0 0 0 8 20',
  flame:'M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-6 1-10z',
  trophy:'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8.5 20h7',
  shield:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  clock:'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z',
  chart:'M3 3v17h18M7 15l4-5 3 3 6-7',
  target:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  popout:'M13 4h7v7m0-7L10 14m9 0v5H5V5h5',options:'M3 7h3m6 0h9M3 17h9m6 0h3M6 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0ZM12 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z',
  minimize:'M5 12h14',close:'M5 5l14 14M19 5 5 19'
 };
 const el=(tag,cls,...kids)=>{const n=document.createElement(tag);if(cls)n.className=cls;n.append(...kids.filter(k=>k!=null));return n};
 function icon(key){
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('d',paths[key]);
  for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))s.setAttribute(k,v);
  s.append(p);return s;
 }
 const img=(src,cls,title='')=>{const n=el('img',cls);n.src='/'+src;n.alt=title;if(title)n.title=title;return n};
 // Pictures keep their element per place, so a live number never loads them again.
 const placed=new Map();
 function kept(place,src,cls,title){const key=place+'|'+src;let n=placed.get(place);if(n?.key!==key)placed.set(place,n={key,node:img(src,cls,title)});return n.node}
 const ap=place=>kept('ap-'+place,'assets/icons/wallet-abyss.png','ab-ap');
 const rankIcon=(grade,cls='ab-rank-icon',place='')=>{const g=game?.rankForGrade(grade);return !g?null:place?kept('rank-'+place,g.image,cls,g.name):img(g.image,cls,g.name)};
 function jobIcon(job){
  const n=el('i','ab-job'),info=jobs[job];n.setAttribute('role','img');n.setAttribute('aria-label',job||'Class unknown');n.title=job||'Class unknown';
  if(info){n.style.setProperty('--job',info[1]);n.style.setProperty('--art','url(/assets/armory/combat-'+info[0]+'.webp)')}else n.append('?');
  return n;
 }
 const fmt=n=>n==null?'—':Math.round(n).toLocaleString('en-US');
 const short=n=>n>=1e6?(n/1e6).toFixed(n%1e6?2:0).replace(/0$/,'')+'M':n>=1e4?Math.round(n/1e3)+'K':fmt(n);
 let returnTo=0;
 // A name opens the player page, which then has a way back to here.
 function who(row){
  const people=window.XianPlayerData;
  if(popup||!window.XianPlayerPage||!/^[\p{L}\p{N}\p{M}_-]{2,32}$/u.test(row.name||''))return el('b','',row.name);
  const region=row.server&&people?.regions.find(r=>r.at===Math.floor(row.server/100)%10)?.id||people?.home.region||'eu',known=!!people?.servers(region).some(s=>s.id===String(row.server));
  const b=button('ab-open',row.name+', open player page',()=>{returnTo=scrollY;window.XianPlayerPage.visit({name:row.name,region,serverId:known?String(row.server):'',job:row.job||null},'abyss')},null,false);
  b.append(el('b','',row.name));return b;
 }
 const signed=n=>n==null?'—':(n>0?'+':'')+fmt(n);
 const ratio=n=>n==null?'—':n.toFixed(2);
 const clock=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
 const date=t=>new Date(t).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});
 const moment=t=>new Date(t).toDateString()===new Date().toDateString()?'today, '+clock(t):date(t)+', '+clock(t);
 function left(ms){
  const s=Math.max(0,Math.ceil(ms/1000)),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60),two=n=>String(n).padStart(2,'0');
  return d?d+'d '+h+'h':h?h+':'+two(m)+':'+two(s%60):m+':'+two(s%60);
 }
 const length=ms=>{const m=Math.max(0,Math.round(ms/60000));return m>=60?Math.floor(m/60)+'h '+m%60+'m':m+'m'};
 const zones={abyss:'Abyss',rift:'Rift',arena:'Arena',manual:'Own timer'};
 const button=(cls,label,run,glyph,text=true)=>{const b=el('button',cls,glyph?icon(glyph):null,text?el('span','',label):null);b.type='button';b.title=label;b.setAttribute('aria-label',label);b.onclick=run;return b};

 let log={events:[],readings:[],sessions:[],gains:[],worlds:{}},live={active:null,week:null,detached:false},prefs=load(),ready=false,draw=null,opened=false,showAll=false;
 function load(){try{return preferences(JSON.parse(localStorage.getItem(storageKey)))}catch{return preferences()}}
 // The page and the window each change their own fields. Start from what is stored, not from an older copy.
 function save(change){prefs=preferences({...load(),...change});try{localStorage.setItem(storageKey,JSON.stringify(prefs))}catch{}draw?.()}
 // A ranking saved before this log existed still counts as the latest known one.
 function readings(){
  let old=null;try{old=popup?null:game?.abyss(state.companionAbyss)}catch{}
  const list=log.readings,last=list.at(-1);
  if(!old||old.expired||last&&last.last>=old.at-1000)return list;
  return [...list,{at:old.at,last:old.at,rank:old.rank,grade:old.gradeId,points:old.points,kills:old.kills,deaths:old.deaths,assists:old.assists}];
 }
 function current(now){
  const last=readings().at(-1),half=A.half(now);
  return last&&(!half||last.last>=half.start)?A.latest(last,live.score):null;
 }
 const running=now=>A.session(live.active&&{...live.active,live:true},{...log,readings:readings()},now);
 function accept(data){
  let light=false;
  if(data?.type==='pvp-log'&&Array.isArray(data.events)){log={...log,...data};ready=true}
  else if(data?.type==='pvp-live'){
   const before=live,recent=data.gains||[];live=data;light=before.active?.id===data.active?.id;
   if(recent.length)log.gains=[...log.gains.filter(g=>g.at<recent[0].at),...recent];
   if(!popup){
    const act=autoPopup(before,live,prefs,opened);
    if(act==='popout'){opened=true;send('popout')}else if(act==='popin'){opened=false;send('popin')}
    if(!live.detached&&before.detached)opened=false;
   }
  }else return;
  draw?.(light);
 }
 const thisWeek=now=>A.week({gains:log.gains,start:live.start,limit:live.week,score:live.score,reading:readings().at(-1)},now);

 // One fight. The winner always stands left of the swords, like a kill feed in a game.
 function fight(row,compact=false){
  const grade=current(Date.now())?.grade;
  const assist=row.kind==='assist',won=row.kind!=='death',other=el('span','ab-who',jobIcon(row.job),compact?el('b','',row.name):who(row)),own=el('span','ab-who self',rankIcon(grade)||jobIcon(ownJob),el('b','',me));
  if(row.server)other.title=row.name+' · server '+row.server;
  const notes=el('span','ab-notes');
  if(assist)notes.append(el('em','','Assist'));
  if(row.revenge)notes.append(el('em','revenge','Revenge'));
  if(won&&row.streak>=3)notes.append(el('em','streak',row.streak+' in a row'));
  if(!won&&row.ended>=3)notes.append(el('em','ended','Ended '+row.ended+' in a row'));
  const tally=el('span','ab-tally',el('b','',String(row.kills)),'–',el('b','',String(row.deaths)));tally.title='You '+row.kills+', '+row.name+' '+row.deaths;
  const n=el('li','ab-fight '+row.kind,won?own:other,el('span','ab-swords',icon('swords')),won?other:own,notes,tally,compact?null:el('time','',clock(row.at)));
  n.setAttribute('aria-label',(assist?me+' helped to kill '+row.name:won?me+' killed '+row.name:row.name+' killed '+me)+', '+clock(row.at)+', '+row.kills+' to '+row.deaths);
  return n;
 }
 const count=n=>n==null?'—':fmt(n);
 const tile=(label,value,note,glyph,cls='')=>el('div','ab-tile '+cls,el('span','',label),el('strong','',glyph||null,el('b','',value)),note?el('small','',note):null);

 function page(host){
  const now=()=>Date.now(),view=blocks?host:el('article','dg-plan ab-page');if(view!==host)host.append(view);
  const heading=(glyph,text,...more)=>el('header','dg-heading',el('b','',icon(glyph),text),...more);
  const card=(cls,...head)=>{const body=el('div'),n=el('section',cls,heading(...head),body);return {n,body}};
  // The frame around a part is what Edit layout moves, sizes and hides. The part inside can be drawn again without touching it.
  function block(id,name,part){
   if(!blocks)return part;
   const n=el('article','card layout-block',part);n.dataset.editKey=n.dataset.rowKey='abyss-'+id;n.dataset.editorCardTitle=name;n.dataset.pinLook='dg-plan ab-page';return n;
  }
  function group(cls,key,name,columns,...kids){
   const n=el('div',cls,...kids);if(!blocks)return n;
   n.dataset.layoutKey=n.dataset.rowKey='abyss-'+key;n.dataset.editorRowTitle=name;if(columns)n.dataset.defaultColumns=String(columns);return n;
  }
  // Hero
  const headline=text=>{const n=el('div','ab-name',text);n.setAttribute('role','heading');n.setAttribute('aria-level','2');return n};
  const hero=el('section','ab-hero');
  // Countdowns
  const times={},strip=el('div','ab-strip');
  function counter(key,label,glyph){const value=el('strong'),note=el('small'),n=el('div','ab-count',el('span','',icon(glyph),label),value,note);times[key]={n,value,note};strip.append(n)}
  counter('siege','Artifact Siege','shield');counter('rift','Rift','clock');
  counter('season','Rank season','crown');
  // What this week brought. The numbers change in place while playing.
  function weekly(label,place,cls){
   const mark=el('span','ab-mark'),value=el('b'),plus=el('em','ab-plus'),note=el('small'),bar=el('div','ab-bar',el('i')),n=el('div','ab-count ab-week '+cls,el('span','',mark,label),el('strong','',value,plus),bar,note);
   let shown=null,timer=0;strip.append(n);bar.hidden=true;plus.hidden=true;
   return {n,bar,put(number,text,line,glyph){
    if(glyph!==mark.firstChild)mark.replaceChildren(...(glyph?[glyph]:[]));
    if(value.textContent!==text)value.textContent=text;if(note.textContent!==line)note.textContent=line;
    const change=shown==null||number==null?0:number-shown;shown=number;if(!change)return;
    plus.textContent=signed(change);plus.classList.toggle('minus',change<0);plus.hidden=true;void plus.offsetWidth;plus.hidden=false;
    clearTimeout(timer);timer=setTimeout(()=>{plus.hidden=true},4000);
   }};
  }
  const apWeek=weekly('Abyss Points this week','ap','ab-week-ap'),rankWeek=weekly('Rank Points this week','rank','ab-week-rank');
  // Session
  const state=el('span','ab-state'),tools=el('div','ab-tools'),session=card('ab-session','target','Session',state,tools);
  const start=button('','Start',()=>send('start')),stop=button('','Stop',()=>send('stop')),pop=button('ab-pop','Pop out',()=>{opened=false;send('popout')},'popout');

  const auto=el('input'),autoLabel=el('label','ab-auto',auto,el('span','','Open the pop-out by itself when I enter the Abyss or a rift'));auto.type='checkbox';
  auto.onchange=()=>save({auto:auto.checked});
  const sessionValues=el('div','ab-tiles'),sessionNote=el('p');session.body.append(sessionValues,sessionNote);
  // A few choices with one sliding mark.
  function choice(label,options,run){
   const n=el('div','ab-segment'),mark=el('i'),last=options.length-1;mark.setAttribute('aria-hidden','true');n.setAttribute('role','group');n.setAttribute('aria-label',label);n.style.setProperty('--n',options.length);n.append(mark);
   const picks=options.map(([key,name],i)=>{
    const b=el('button','',name);b.type='button';b.onclick=()=>run(key);
    b.onkeydown=e=>{const to={ArrowLeft:i?i-1:last,ArrowRight:i<last?i+1:0,Home:0,End:last}[e.key];if(to==null)return;e.preventDefault();picks[to].click();picks[to].focus({preventScroll:true})};
    n.append(b);return b;
   });
   return {n,set(key){const at=options.findIndex(o=>o[0]===key);n.style.setProperty('--at',at);picks.forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===at));b.tabIndex=i===at?0:-1})}};
  }
  // Fights
  const period=choice('Period',[['session','Session'],['week','This week'],['season','This season']],key=>{showAll=false;save({range:key})});
  const feed=card('ab-feed','swords','Kill feed',period.n),list=el('ol','ab-fights'),more=button('ab-more','Show more',()=>{showAll=!showAll;drawFights(now());if(!showAll){list.scrollTop=0;more.scrollIntoView({block:'nearest',behavior:'instant'})}});feed.body.append(list,more);
  list.setAttribute('aria-label','Kill feed');
  const numbers=card('ab-numbers','flame','Your fights'),income=card('ab-income','chart','Abyss Points by source',el('span','','This week')),rivals=card('ab-rivals','skull','Opponents'),classes=card('ab-classes','shield','By class');
  const sieges=card('ab-sieges','shield','Sieges',el('span','','Thursday and Saturday, 21:00')),chart=card('ab-chart','chart','Rank points'),days=card('ab-days','chart','Abyss Points per day',el('span','','Last 14 days'));
  // The ranking starts with ten lines and grows by ten.
  const step=10,which=choice('Ranking',[['class','Rangers'],['all','All classes']],key=>{lines=step;save({board:key})}),board=card('ab-board','trophy','Abyss ranking',which.n);let lines=step,boardKey='';
  const boardList=el('div'),boardRead=el('small','ab-board-read'),wider=button('ab-more','View more',()=>{lines+=step;drawBoard(now())}),
   closer=button('ab-more','Show less',()=>{lines=step;drawBoard(now());board.n.scrollIntoView({block:'nearest',behavior:'instant'})});
  board.body.append(boardList,el('div','ab-board-more',wider,closer),boardRead);
  const trips=card('ab-trips','clock','Earlier sessions'),ladder=card('ab-ladder','crown','All ranks',el('span','','A rank needs the place and the points.'));
  const clear=button('ab-clear','Clear my fight log',()=>{
   if(clear.dataset.sure){delete clear.dataset.sure;clear.lastChild.textContent='Clear my fight log';send('clear');return}
   clear.dataset.sure='1';clear.lastChild.textContent='Click again to clear all fights and sessions';
   setTimeout(()=>{delete clear.dataset.sure;clear.lastChild.textContent='Clear my fight log'},5000);
  });
  const readLine=el('small','ab-read');
  const columns=el('div','ab-columns',
   group('ab-main','left','Left side',1,block('session','Session',session.n),block('feed','Kill feed',feed.n),block('board','Abyss ranking',board.n)),
   group('ab-side','right','Right side',1,block('numbers','Your fights',numbers.n),block('income','Abyss Points by source',income.n),block('rivals','Opponents',rivals.n),block('classes','By class',classes.n)));
  if(blocks){columns.dataset.layoutItem='abyss-columns';columns.dataset.editorRowTitle='Session, fights and opponents'}
  view.append(block('rank','Your rank',hero),block('times','Timers and this week',strip),columns,block('sieges','Sieges',sieges.n),
   group('ab-pair','charts','Charts',2,block('points','Rank points',chart.n),block('days','Abyss Points per day',days.n)),block('trips','Earlier sessions',trips.n),block('ladder','All ranks',ladder.n),el('footer','ab-foot',readLine,el('p','','Fights, names and points come privately from your paired PC.')));

  // A list of an earlier half of the season says nothing about today.
  const listed=(key,t)=>{const l=log.ranks?.[key],half=A.half(t);return l&&(!half||l.at>=half.start)?l:null};
  function places(r,t){
   const all=listed(everyone,t),own=all?.own,box=el('div','ab-places');
   const place=(value,label,note,title,cls='')=>{const n=el('div',cls,icon('trophy'),el('strong','',value),el('span','',label),note||null);if(title)n.title=title;box.append(n)};
   place(r.rank?'#'+fmt(r.rank):'—',r.rank?'among Rangers':'not in the top 1,000 Rangers yet');
   if(!log.ranks&&!blocks)return box;
   const safe=own&&own.place<=siegePlace,behind=all?.cut?all.cut-(own?.points??r.points):null;
   const why='The first '+siegePlace+' of all classes can enter the Abyss during a siege, also when it is full.';
   if(!all)place('—','of all classes',null,'Open the Abyss ranking in the game and choose all classes. '+why,'quiet');
   else place(own?'#'+fmt(own.place):fmt(all.count)+'+','of all classes',safe?el('em','','Top '+siegePlace):behind>0?el('small','',fmt(behind)+' points to #'+siegePlace):null,why+' Read '+moment(all.at)+'.');
   return box;
  }
  function drawBoard(t){
   const all=prefs.board==='all',list=listed(all?everyone:ownList,t),r=current(t),full=list?.top||[],top=full.slice(0,lines);
   which.set(prefs.board);if(!blocks)board.n.hidden=!listed(ownList,t)&&!listed(everyone,t);
   // The own line always has the newest numbers. The game sends those more often than the list, but only with the place among the own class.
   const newer=r&&(!list?.own||r.last>=list.at||r.points>=list.own.points),legion=list?.own?.legion||listed(ownList,t)?.own?.legion||listed(everyone,t)?.own?.legion;
   const mine=newer?{...r,place:all?list?.own?.place:r.rank,legion}:list?.own?{...list.own,legion}:null;
   const key=JSON.stringify([prefs.board,lines,list?.at,mine,new Date(t).toDateString(),!!window.XianPlayerPage]);if(key===boardKey)return;boardKey=key;
   const line=(x,self)=>{
    const g=game?.rankForGrade(x.grade),badge=el('span','ab-board-rank',rankIcon(x.grade)),name=self?el('b','',me):who({name:x.name,server:x.server,job:all?codes[x.job]:ownJob});
    if(g){badge.firstChild.removeAttribute('title');hint(badge,g.name,rankSteps(x,all))}
    return el('li',self?'mine':'',el('span','ab-board-place',x.place?'#'+fmt(x.place):'—'),badge,el('span','ab-board-name',name,self?el('em','','You'):null),el('span','ab-board-legion',x.legion||'—'),
     el('span','ab-board-kda',x.kills==null?'—':fmt(x.kills)+' / '+fmt(x.deaths)+' / '+fmt(x.assists)),el('b','ab-board-points',fmt(x.points)));
   };
   const kids=[],more=Math.min(full.length,lines)<full.length;
   wider.hidden=!more;closer.hidden=full.length<=step||lines<=step;wider.parentElement.hidden=wider.hidden&&closer.hidden;
   boardRead.hidden=!list;boardRead.textContent=list?'Ranking read '+moment(list.at)+'. Open it in the game to update'+(full.length<=step&&list.count>step?' and to see more players and their Legion.':'.'):'';
   if(top.length)kids.push(el('div','ab-board-head',el('span','','Place'),el('span'),el('span','','Player'),el('span','','Legion'),el('span','','Kills / deaths / assists'),el('span','','Rank Points')));
   else kids.push(el('p','ab-hint','Open the Abyss ranking in the game and choose '+(all?'all classes':'Ranger')+'. The highest players then appear here, with you below them.'));
   const rows=top.map(x=>{const n=line(x,false);if(list.own&&x.id===list.own.id)n.classList.add('self');return n});
   if(mine){
    const last=top.at(-1),behind=last&&mine.place>last.place?last.points-mine.points:0,own=line(mine,true);
    if(rows.length)rows.push(el('li','ab-board-gap',behind>0?fmt(behind)+' points behind #'+last.place:''));
    rows.push(own);
   }
   if(rows.length)kids.push(el('ol','ab-board-list',...rows));
   tip.hidden=true;boardList.replaceChildren(...kids);
  }
  // What a rank icon tells: the bar and the points to the next rank. The place that a rank needs counts within one class.
  function rankSteps(x,all){
   const n=A.next({grade:x.grade,rank:x.place,points:x.points}),name=n&&game.rankForGrade(n.grade)?.name;if(!name)return x.grade===1?['The highest rank there is']:[];
   const bar=el('div','ab-bar',el('i'));bar.firstChild.style.width=(n.part*100).toFixed(1)+'%';
   return [el('span','ab-tip-points',fmt(x.points)+(n.pointsOk?' points':' / '+fmt(n.need))),bar,n.pointsOk?'Enough points for '+name:fmt(n.missing)+' points to '+name,
    ...(all?n.pointsOk?['The place within the own class decides']:[]:n.placeOk?[]:['Place #'+fmt(n.place)+' or better needed'])];
  }
  function drawHero(t){
   const r=current(t),half=A.half(t),season=half?'Season 2, '+(half.number===1?'first':'second')+' half':'Ranger';
   hero.replaceChildren();hero.dataset.grade=r?r.grade:'';
   readLine.textContent=r?'Ranking read '+moment(r.last)+'.'+(r.scoredAt?' Points updated '+moment(r.scoredAt)+'.':'')+' Open the ranking in the game to update your place.':'';readLine.hidden=!r;
   if(!r){hero.append(el('div','ab-title',el('span','',season),headline('No ranking yet'),el('p','','Open the Abyss ranking in the game. Your rank, place and points then appear here.')));return}
   const g=game.rankForGrade(r.grade),next=A.next(r);
   const title=el('div','ab-title',el('span','',season),headline(g?.name||'Rank unavailable'),places(r,t,half));
   const values=el('div','ab-facts',tile('Rank points',fmt(r.points)),tile('Kills / deaths / assists',fmt(r.kills)+' / '+fmt(r.deaths)+' / '+fmt(r.assists)),tile('K/D',ratio(r.kills+r.deaths?r.kills/Math.max(1,r.deaths):null)));
   const line=el('div','ab-next');
   if(next){
    const bar=el('div','ab-bar',el('i'));bar.firstChild.style.width=(next.part*100).toFixed(1)+'%';bar.setAttribute('role','progressbar');bar.setAttribute('aria-valuenow',String(Math.round(next.part*100)));bar.setAttribute('aria-label','Points for the next rank');
    const nextName=game.rankForGrade(next.grade)?.name;
    const text=next.pointsOk?'Points are enough for '+nextName:fmt(next.missing)+' points to '+nextName;
    // Only mention the place while it still holds the next rank back.
    line.append(el('div','',el('b','',text),next.placeOk?null:el('span','','Place #'+fmt(next.place)+' or better needed')),bar,rankIcon(next.grade,'ab-rank-icon','next'));
   }else if(r.grade===1)line.append(el('b','','The highest rank there is'));
   hero.append(el('div','ab-emblem',rankIcon(r.grade,'','hero')),title,values,line);
  }
  function drawWeek(){
   const t=now(),w=thisWeek(t),since=at=>'Counted since '+moment(at);
   apWeek.put(w.ap,fmt(w.ap),w.cap?fmt(w.cap.earned)+' of '+fmt(w.cap.cap)+' towards the weekly limit':w.ap==null?'Starts when you enter the game':since(w.since),ap('week'));
   apWeek.bar.hidden=!w.cap;if(w.cap)apWeek.bar.firstChild.style.width=Math.min(100,100*w.cap.earned/w.cap.cap)+'%';
   rankWeek.put(w.rank,signed(w.rank),w.rank==null?'Starts with your first ranking or fight':since(w.rankSince),rankIcon(current(t)?.grade,'ab-rank-icon','week')||kept('rank-week','assets/icons/wallet-abyss.png','ab-ap'));
   const top=w.by[0]?.points;
   income.body.replaceChildren(...(top?w.by.map(s=>{const bar=el('div','ab-bar',el('i'));bar.firstChild.style.width=Math.max(1.5,100*s.points/top)+'%';return el('div','ab-source',el('span','',s.name),el('b','',fmt(s.points)),bar)}):
    [el('p','ab-hint','Points from fights, quests, supply requests, boxes and sieges are added up here while you play.')]));
  }
  function drawTimes(t){
   const s=A.siege(t),r=A.rift(t),h=A.half(t);
   const put=(key,active,value,note)=>{const c=times[key];c.n.toggleAttribute('data-active',active);if(c.value.textContent!==value)c.value.textContent=value;if(c.note.textContent!==note)c.note.textContent=note};
   if(s)put('siege',s.active,left((s.active?s.end:s.start)-t),s.active?'Under way until about '+clock(s.end):date(s.start)+', '+clock(s.start));
   put('rift',r.active,left((r.active?r.end:r.start)-t),r.active?'Open until '+clock(r.end):'Opens at '+clock(r.start));
   if(h)put('season',false,left(h.end-t),'Resets '+date(h.end));else put('season',false,'—','Dates not announced');
   const run=live.active;if(run)state.textContent=(zones[run.zone]||'Session')+' · '+length(t-run.start);
  }
  function drawSession(t){
   const run=running(t);
   state.textContent=run?(zones[run.zone]||'Session')+' · '+length(t-run.start):!window.XianPrivate?.status().available?'Pair your PC in Settings':live.game?'Starts in the Abyss or a rift':'Starts when you play on your PC';
   state.toggleAttribute('data-live',!!run);
   start.lastChild.textContent=run?'New session':'Start';start.title=run?'Close this session and count from zero':'Start counting now';stop.hidden=!run;
   pop.lastChild.textContent=live.detached?'Show pop-out':'Pop out';auto.checked=prefs.auto;
   const g=run?.game;
   sessionValues.replaceChildren(tile('Kills',run?fmt(run.kills):'—',null,null,'kill'),tile('Deaths',run?fmt(run.deaths):'—',null,null,'death'),
    tile('Assists',count(run?.assists)),tile('Kill streak',run?fmt(run.streak):'—',run?'Best '+run.best:null),
    tile('Abyss Points',run?signed(run.ap):'—',null,ap('session')),tile('Rank points',run?.rank==null?'—':signed(run.rank),null,rankIcon(current(t)?.grade,'ab-rank-icon','session')));
   sessionNote.textContent=!run?'':g?'Assists follow the in-game rankings of '+clock(g.from)+' and '+clock(g.to)+'.':'An assist counts when a player falls within 10 seconds of your last hit. Open the Abyss ranking before and after for the exact number.';
  }
  function bounds(t){
   if(prefs.range==='session'){const run=live.active||log.sessions.at(-1);return run?[run.start,live.active?Infinity:run.end]:[Infinity,Infinity]}
   if(prefs.range==='week')return [A.weekStart(t),Infinity];
   return [A.half(t)?.start??0,Infinity];
  }
  function drawFights(t){
   period.set(prefs.range);
   const [from,to]=bounds(t),all=A.feed(log.events),shown=all.filter(r=>r.at>=from&&r.at<=to),events=log.events.filter(e=>e.at>=from&&e.at<=to);
   let day='';const items=[];
   for(const row of shown.slice(0,showAll?300:10)){const d=date(row.at);if(d!==day){day=d;items.push(el('li','ab-day',new Date(row.at).toDateString()===new Date().toDateString()?'Today':d))}items.push(fight(row))}
   const any=all.length>0;
   if(!items.length)items.push(el('li','ab-empty',icon('swords'),el('b','',any?'No fights in this period':'No fights recorded yet'),
    el('span','',any?'Choose another period above.':'Kills, deaths and assists against players come from XIAN Companion on your PC.')));
   list.replaceChildren(...items);more.hidden=shown.length<=10;more.lastChild.textContent=more.title=showAll?'Show less':'Show more';more.setAttribute('aria-label',more.title);more.setAttribute('aria-expanded',String(showAll));
   list.toggleAttribute('data-all',showAll&&shown.length>10);if(list.hasAttribute('data-all'))list.tabIndex=0;else list.removeAttribute('tabindex');
   const s=A.stats(events),run=A.stats(log.events),rival=A.rivals(events),worst=[...rival].sort((a,b)=>b.deaths-a.deaths)[0],prey=[...rival].sort((a,b)=>b.kills-a.kills)[0];
   const stat=(label,value,note)=>el('div','dg-stat',el('span','',label),el('b','',value,note?el('small','',note):null));
   numbers.body.replaceChildren(el('div','ab-duel',el('div','kill',el('strong','',fmt(s.kills)),el('span','',s.kills===1?'Kill':'Kills')),el('div','ab-ratio',el('strong','',ratio(s.kd)),el('span','','K/D')),el('div','death',el('strong','',fmt(s.deaths)),el('span','',s.deaths===1?'Death':'Deaths'))),
    stat('Kills since your last death',fmt(run.streak)),stat('Best streak in this period',fmt(s.best)),
    stat('Killed most',prey?.kills?who(prey):'—',prey?.kills?prey.kills+'×':null),stat('Killed you most',worst?.deaths?who(worst):'—',worst?.deaths?worst.deaths+'×':null),
    ...(s.assists?[stat('Assists',fmt(s.assists))]:[]));
   // Empty parts stay in place, so the blocks around them never jump.
   if(!blocks)rivals.n.hidden=!rival.length;
   rivals.body.replaceChildren(...(rival.length?[]:[el('p','ab-hint','The players you fight most appear here.')]),...rival.slice(0,8).map(r=>{
    const bar=el('div','ab-split',el('i'));bar.firstChild.style.width=100*r.kills/(r.kills+r.deaths)+'%';
    const n=el('div','ab-rival',jobIcon(r.job),el('div','',el('span','',who(r),r.last==='death'?el('em','','Owes you one'):null),bar),el('span','ab-tally',el('b','',String(r.kills)),'–',el('b','',String(r.deaths))));
    n.title='You '+r.kills+', '+r.name+' '+r.deaths+' · last fight '+moment(r.at);return n;
   }));
   const by=A.classes(events);if(!blocks)classes.n.hidden=!by.length;
   classes.body.replaceChildren(by.length?'':el('p','ab-hint','Your score against each class appears here.'),el('div','ab-jobs',...by.map(c=>{
    const n=el('div','',jobIcon(c.job),el('span','',c.job),el('span','ab-tally',el('b','',String(c.kills)),'–',el('b','',String(c.deaths))));n.title=c.job+': you '+c.kills+', them '+c.deaths;return n;
   })));
  }
  function table(heads,lines){
   const head=el('tr','',...heads.map(h=>el('th','',h)));
   return el('div','ab-scroll',el('table','',el('thead','',head),el('tbody','',...lines.map(cells=>el('tr','',...cells.map((c,i)=>{const n=el('td','',...(Array.isArray(c)?c:[c]));n.dataset.label=heads[i];return n}))))));
  }
  const points=(n,cls)=>el('span','ab-gain'+(cls?' '+cls:''),n==null?'—':signed(n));
  function drawTables(t){
   const all={...log,readings:readings()},s=A.sieges(all,t);
   sieges.body.replaceChildren(s.length?table(['Siege','Kills','Deaths','Assists','Best streak','Abyss Points','Rank points'],s.map(x=>[
    [el('b','',date(x.start)),x.active?el('em','ab-live','Now'):null].filter(Boolean),fmt(x.kills),fmt(x.deaths),count(x.assists),fmt(x.best),points(x.ap),points(x.rank)])):
    el('p','ab-hint','Play a siege with the app open and its result appears here: kills, deaths, assists, best streak and points between 21:00 and 22:00.'));
   const old=[...log.sessions].reverse().slice(0,10).map(x=>A.session(x,all,t));if(!blocks)trips.n.hidden=!old.length;
   trips.body.replaceChildren(!old.length?el('p','ab-hint','Your finished sessions appear here.'):table(['Session','Time','Kills','Deaths','Assists','Abyss Points','Rank points'],old.map(x=>[
    [el('b','',date(x.start)+', '+clock(x.start)),el('small','',zones[x.zone]||'')],length(x.end-x.start),fmt(x.kills),fmt(x.deaths),count(x.assists),points(x.ap),points(x.rank)])));
   const mine=current(t)?.grade;
   ladder.body.replaceChildren(el('ol','ab-ranks',...A.points.map((need,i)=>{
    const g=game.rankForGrade(i+1),from=i?A.places[i-1]+1:1,to=A.places[i],n=el('li',i+1===mine?'mine':'',img(g.image,''),el('b','',g.name),el('span','',to===Infinity?'Everyone else':'Place '+fmt(from)+(to>from?'–'+fmt(to):'')),el('span','',need?fmt(need)+' points':'No minimum'));
    if(i+1===mine)n.setAttribute('aria-current','true');return n;
   })));
  }
  const tip=el('div','ab-tip');tip.hidden=true;view.append(tip);
  function hint(target,title,lines){
   const show=()=>{const a=target.getBoundingClientRect(),b=view.getBoundingClientRect();tip.replaceChildren(el('b','',title),...lines.map(l=>typeof l==='string'?el('span','',l):l));tip.hidden=false;
    tip.style.left=Math.max(6,Math.min(b.width-tip.offsetWidth-6,a.left+a.width/2-b.left-tip.offsetWidth/2))+'px';tip.style.top=a.top-b.top-tip.offsetHeight-8+'px'};
   target.onmouseenter=target.onfocus=show;target.onmouseleave=target.onblur=()=>{tip.hidden=true};
  }
  function drawCharts(t){
   tip.hidden=true;
   const h=A.history(readings(),t);
   if(h.length<2)chart.body.replaceChildren(el('p','ab-hint',h.length?'One ranking read so far. The line starts at the second one.':'Every ranking you open in the game becomes a point on this line.'));
   else{
    const low=Math.min(...h.map(p=>p.points)),high=Math.max(...h.map(p=>p.points)),pad=(high-low||high||1)*.12,min=Math.max(0,low-pad),max=high+pad,span=h.at(-1).at-h[0].at||1;
    const xy=h.map(p=>[(p.at-h[0].at)/span*100,100-(p.points-min)/(max-min)*100]);
    const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 100 100');s.setAttribute('preserveAspectRatio','none');s.setAttribute('aria-hidden','true');
    const line=xy.map(p=>p.map(n=>n.toFixed(2)).join(' ')).join('L');
    for(const [cls,d] of [['area','M'+line+'L100 100L0 100Z'],['line','M'+line]]){const p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('class',cls);p.setAttribute('d',d);s.append(p)}
    const plot=el('div','ab-plot',s);
    h.forEach((p,i)=>{const b=el('button');b.type='button';b.style.left=xy[i][0]+'%';b.style.top=xy[i][1]+'%';b.setAttribute('aria-label',moment(p.at)+', '+fmt(p.points)+' points');
     hint(b,moment(p.at),[fmt(p.points)+' points'+(i?' ('+signed(p.points-h[i-1].points)+')':''),'Place '+fmt(p.rank)+' · '+(game.rankForGrade(p.grade)?.name||''),fmt(p.kills)+' / '+fmt(p.deaths)+' / '+fmt(p.assists)]);plot.append(b)});
    chart.body.replaceChildren(el('div','ab-axis',el('span','',short(max)),el('span','',short(min))),plot,el('div','ab-dates',el('span','',date(h[0].at)),el('b','',signed(h.at(-1).points-h[0].points)+' points'),el('span','',date(h.at(-1).at))));
   }
   const d=A.days(log.gains,t),top=Math.max(...d.map(x=>x.points));
   if(!top)days.body.replaceChildren(el('p','ab-hint','Abyss Points you earn while the app is open are added up here per day.'));
   else days.body.replaceChildren(el('div','ab-bars',...d.map(x=>{const b=el('button','',el('i'));b.type='button';b.firstChild.style.height=x.points?Math.max(3,100*x.points/top)+'%':'0';b.setAttribute('aria-label',date(x.at)+', '+fmt(x.points)+' Abyss Points');hint(b,date(x.at),[fmt(x.points)+' Abyss Points']);return b})),
    el('div','ab-dates',el('span','',date(d[0].at)),el('b','','Best day '+short(top)),el('span','','Today')));
  }
  // What leaves this PC is phone-mirror.js: the last 15 days of fights, for a paired phone only.
  const keptText=view.querySelector('.ab-foot p'),alone=keptText.textContent;
  function drawKept(){
   const next=window.XianPhoneMirror?.paired?.()?'Fights, names and points are kept on this PC for 90 days. A private copy of the last 15 days goes to your paired phone.':alone;
   if(keptText.textContent!==next)keptText.textContent=next;
  }
  function theme(){
   const c=getComputedStyle(view),pick={};
   for(const [name,from] of [['card','--dg-card'],['line','--dg-line'],['text','--dg-text'],['soft','--dg-soft'],['light','--dg-light'],['raised','--dg-raised'],['accent','--ec-accent']]){const v=c.getPropertyValue(from).trim();if(v&&v.length<80)pick[name]=v}
   pick.accent??=pick.light;
   const next=JSON.stringify(pick);try{if(localStorage.getItem(themeKey)!==next)localStorage.setItem(themeKey,next)}catch{}
  }
  // A part on Home is a copy of the part here, so it also has to stay up to date while Home is open.
  const visible=()=>!document.hidden&&(location.hash==='#abyss'||!!document.querySelector('#overview:not(.desktop-page-hidden) [data-pin-source^="abyss-"]'));
  // A live number redraws its own places. Lists, tables and charts follow at most every twenty seconds.
  let full=0,late=false;
  draw=light=>{
   if(!visible())return;
   const t=now();drawHero(t);drawWeek();drawTimes(t);drawSession(t);
   if(light===true&&t-full<20000){late=true;return}
   full=t;late=false;drawFights(t);drawBoard(t);drawTables(t);drawCharts(t);drawKept();theme();
  };
  setInterval(()=>{if(!visible())return;drawTimes(now());if(late&&now()-full>=20000)draw()},1000);
  document.addEventListener('visibilitychange',()=>draw());host.addEventListener('xian-eclipse-refresh',()=>send('read'));
  window.addEventListener('xian-appearance',()=>setTimeout(theme,50));
  return ()=>{if(visible()){if(!ready)send('read');draw()}};
 }

 function mini(host){
  const box=el('div','abp'),bar=el('div','abp-bar'),tools=el('div','abp-tools'),settings=el('div','abp-settings'),body=el('div','abp-body');
  const act=name=>()=>bridge?.postMessage({action:'abyss-'+name});
  const options=button('','Display options',()=>{settings.hidden=!settings.hidden;options.setAttribute('aria-expanded',String(!settings.hidden))},'options',false);
  options.setAttribute('aria-expanded','false');settings.hidden=true;
  const place=el('strong','','Abyss'),time=el('span');
  tools.append(options,button('','Minimize',act('minimize'),'minimize',false),button('abp-close','Close',act('close'),'close',false));
  bar.append(el('div','abp-title',icon('crown'),place,time),tools);box.append(bar,settings,body);host.append(box);
  const chips=el('div','abp-chips'),toggles=parts.map(([key,label])=>{
   const b=el('button','',label);b.type='button';b.onclick=()=>{const on=prefs.parts.includes(key);if(on&&prefs.parts.length===1)return;save({parts:on?prefs.parts.filter(p=>p!==key):[...prefs.parts,key]})};chips.append(b);return [key,b];
  });
  const slider=el('input'),out=el('output');slider.type='range';slider.min=75;slider.max=175;slider.step=5;slider.setAttribute('aria-label','Size');
  slider.oninput=()=>size(Number(slider.value));slider.onchange=()=>save({scale:Number(slider.value)});
  const size=n=>{box.style.setProperty('--scale',n/100);out.textContent=n+'%'};
  settings.append(chips,el('label','',el('span','','Size'),slider,out),button('abp-new','New session',()=>send('start')));
  function theme(){
   let t={};try{t=JSON.parse(localStorage.getItem(themeKey))||{}}catch{}
   for(const k of ['card','line','text','soft','light','raised','accent'])if(typeof t[k]==='string'&&t[k].length<80)box.style.setProperty('--'+k,t[k]);
  }
  const has=key=>prefs.parts.includes(key);
  const title=()=>{const run=live.active;place.textContent=run?live.place||zones[run.zone]:'Abyss';time.textContent=run?length(Date.now()-run.start):''};
  draw=()=>{
   const t=Date.now(),run=running(t),r=current(t),kids=[];title();
   for(const [key,b] of toggles)b.setAttribute('aria-pressed',String(has(key)));slider.value=prefs.scale;size(prefs.scale);
   const kd=run&&run.kills+run.deaths?run.kills/Math.max(1,run.deaths):null;
   if(has('kda'))kids.push(el('div','abp-kda',el('div','kill',el('b','',run?fmt(run.kills):'–'),el('span','','Kills')),el('div','death',el('b','',run?fmt(run.deaths):'–'),el('span','','Deaths')),el('div','',el('b','',run?.assists==null?'–':fmt(run.assists)),el('span','','Assists')),el('div','ratio',el('b','',kd==null?'–':kd.toFixed(kd<10?2:1)),el('span','','K/D'))));
   const lines=el('div','abp-lines'),line=(glyph,label,value,note)=>lines.append(el('div','',glyph,el('span','',label),el('b','',value,note?el('small','',note):null)));
   if(has('streak'))line(icon('flame'),'Kill streak',run?fmt(run.streak):'–',run?.best>run?.streak?'best '+run.best:null);
   const w=thisWeek(t);
   if(has('ap'))line(ap('session'),'Abyss Points',run?signed(run.ap):'–',w.ap==null?null:'week '+short(w.ap));
   if(has('points'))line(icon('chart'),'Rank points',run?.rank==null?'–':signed(run.rank),w.rank==null?null:'week '+(w.rank>0?'+':w.rank<0?'-':'')+short(Math.abs(w.rank)));
   if(has('rank'))line(rankIcon(r?.grade,'abp-emblem','rank')||icon('crown'),game?.rankForGrade(r?.grade)?.name||'Rank',r?.rank?'#'+fmt(r.rank):'–');
   if(lines.childNodes.length)kids.push(lines);
   if(!run)kids.push(el('p','','Starts by itself in the Abyss or a rift.'));
   if(has('feed')&&run){const f=A.feed(log.events).filter(x=>x.at>=run.start).slice(0,4);if(f.length)kids.push(el('ol','ab-fights',...f.map(x=>fight(x,true))))}
   body.replaceChildren(...kids);
  };
  setInterval(title,15000);
  window.addEventListener('storage',e=>{if(e.key===themeKey||e.key===null)theme();if(e.key===storageKey||e.key===null){prefs=load();draw()}});
  let last='';
  new ResizeObserver(()=>{const w=Math.min(700,Math.ceil(box.offsetWidth)),h=Math.min(900,Math.ceil(box.offsetHeight)),k=w+'x'+h;if(w&&h&&k!==last){last=k;bridge?.postMessage({action:'abyss-size',width:w,height:h})}}).observe(box);
  theme();draw();bridge?.postMessage({action:'abyss-ready'});
 }

 function mount({main,nav,sections,after}){
  if(popup||draw)return;
  const host=el('section',blocks?'section dg-plan ab-page':'section'),link=el('a','',el('span','nav-ico'),el('span','','Abyss'));
  host.id='abyss';host.setAttribute('aria-label','Abyss');link.href='#abyss';
  const title=el('h1','desktop-page-title','Abyss');host.append(title);
  if(after)after.after(link);else nav.append(link);
  sections.push(host);main.append(host);
  // Home already shows the rank. The whole frame opens the rest.
  const rank=document.querySelector('#overview .hero-rank-data')||document.querySelector('.hero .hero-rank-data');
  if(rank&&!rank.querySelector('.hero-abyss-link')){
   const open=el('a','hero-abyss-link');open.href='#abyss';open.title='Open Abyss';open.setAttribute('aria-label','Open Abyss');rank.append(open);
  }
  window.XianPhonePages.watch(host);const open=page(host);window.addEventListener('hashchange',open);open();
 }
 window.XianAbyssPage={mount,accept,back:()=>setTimeout(()=>scrollTo({top:returnTo,behavior:'instant'}),0)};
 bridge?.addEventListener('message',({data})=>accept(data));
 if(popup){if(document.body)mini(document.body);else document.addEventListener('DOMContentLoaded',()=>mini(document.body),{once:true})}
})();

// Windows only. Servers, classes and sums for the Players page. No requests and no page parts here.
;(root=>{
 'use strict';
 // Official AION 2 Global lists. A server ID is faction, region and position: 1316 is Elyos, Europe, 16.
 const names={
  1:['Siel','Nezekan','Vaizel','Kaisinel','Yustiel','Ariel','Fregion','Meslamtaeda','Hithanya','Nania','Tahavatha','Luteros','Phernos','Daminu','Kasaka','Bakarma','Tsenka','Kochi','Ishtar','Tiamat','Gauss','Lamuatan','Nathara'],
  2:['Israphel','Zikel','Triniel','Lumiel','Marchutan','Azphel','Ereshkigal','Beritra','Nemon','Hadala','Ludra','Ulgorn','Munin','Odar','Zemurru','Kromede','Quai','Baba','Fafnir','Indnath','Agnita','Atiel','Tassin']
 };
 const regions=[{id:'eu',name:'Europe',at:3,count:23},{id:'nae',name:'NA East',at:1,count:9},{id:'naw',name:'NA West',at:2,count:5},{id:'as',name:'Asia',at:5,count:10},{id:'la',name:'Latin America',at:4,count:6}];
 const home={region:'eu',server:'1316'};
 const region=id=>regions.find(r=>r.id===id);
 const servers=id=>{
  const r=region(id);
  return r?[1,2].flatMap(race=>names[race].slice(0,r.count).map((name,i)=>({id:String(race*1000+r.at*100+i+1),name,race}))):[];
 };
 const serverName=(id,serverId)=>servers(id).find(s=>s.id===String(serverId))?.name||String(serverId??'');
 // NCSOFT gives every class four IDs: two factions times two genders.
 const jobs=['Gladiator','Templar','Ranger','Assassin','Spiritmaster','Sorcerer','Cleric','Chanter',null,null,'Brawler'];
 const jobOf=pcId=>Number(pcId)>=5?jobs[Math.floor((Number(pcId)-5)/4)]||null:null;
 const raceOf=value=>/^(1|elyos)$/i.test(value)?'Elyos':/^(2|asmodians?)$/i.test(value)?'Asmodian':'';
 const fold=s=>String(s||'').normalize('NFKC').toLowerCase();
 // The exact name first, then names that start with it, each by level.
 function sorted(matches,term){
  const want=fold(term),rank=m=>fold(m.name)===want?0:fold(m.name).startsWith(want)?1:2;
  return [...matches].sort((a,b)=>rank(a)-rank(b)||(+b.level||0)-(+a.level||0)||a.name.localeCompare(b.name));
 }
 const exact=(matches,person)=>matches.find(m=>m.name===person.name&&String(m.serverId)===String(person.serverId))||null;

 // Both columns of a character, from head to toe, and the names shown for each slot.
 // The server in a fight or ranking can be the one somebody came from. Only one player with the same name, class and race is surely the same.
 const only=(matches,person)=>{
  const race=String(person.serverId||'')[0],near=matches.filter(m=>m.name===person.name&&(!person.job||!m.job||m.job===person.job)&&(!race||String(m.serverId)[0]===race));
  return near.length===1?near[0]:null;
 };
 const slots={left:[1,2,3,4,5,7,6,8,19,17],right:[10,22,11,12,13,14,15,16,23,24],arcana:[41,42,43,44,45,46]};
 const slotNames={1:'Main hand',2:'Off hand',3:'Helmet',4:'Shoulders',5:'Chest',6:'Legs',7:'Gloves',8:'Boots',10:'Necklace',11:'Earring',12:'Earring',13:'Ring',14:'Ring',15:'Bracelet',16:'Bracelet',17:'Belt',19:'Cloak',22:'Amulet',23:'Rune',24:'Rune'};
 const slotName=x=>slotNames[x.slotPos]||String(x.slotPosName||'').replace(/([a-z])([A-Z0-9])/g,'$1 $2');
 const grades=['Common','Rare','Legend','Unique','Epic'];
 const gradeRank=g=>g==='Special'?grades.length:g==='Heroic'?grades.indexOf('Epic'):grades.indexOf(g);
 const gradeName=g=>g==='Epic'?'Heroic':g||'';
 const worn=s=>(s?.gear||[]).filter(x=>Number(x.slotPos)<41);
 const at=(s,slot)=>(s?.gear||[]).find(x=>Number(x.slotPos)===slot)||null;
 function gearSummary(s){
  const list=worn(s),count=new Map();
  for(const x of list)count.set(x.grade,(count.get(x.grade)||0)+1);
  return {items:list.length,enchant:list.reduce((n,x)=>n+(+x.enchantLevel||0),0),exceed:list.reduce((n,x)=>n+(+x.exceedLevel||0),0),
   grades:[...count].map(([grade,n])=>({grade,n})).sort((a,b)=>gradeRank(b.grade)-gradeRank(a.grade))};
 }
 const itemLevel=s=>s?.stats?.find(x=>x.type==='ItemLevel')?.value??null;
 const nodes=s=>s?.boards?s.boards.reduce((n,b)=>n+(+b.openNodeCount||0),0):null;
 // An equipped Stigma that is not learned has level 0 and does nothing.
 function skills(s){
  const list=s?.skills||[],use=x=>!!x.equip&&+x.skillLevel>0;
  const by=(a,b)=>Number(use(b))-Number(use(a))||b.skillLevel-a.skillLevel;
  const kind=c=>list.filter(x=>x.category===c&&x.acquired&&+x.skillLevel>0).sort(by).map(x=>({...x,used:use(x)}));
  return {active:kind('Active'),stigma:kind('Dp'),passive:kind('Passive')};
 }
 // Bonus lines of every worn item and card, and every Manastone, added up by name.
 function totals(details){
  const sum=new Map();
  for(const d of details)for(const x of [...(d?.subStats||[]),...(d?.magicStoneStat||[])]){
   const m=String(x.value??'').trim().match(/^([+-]?[\d,]*\.?\d+)(%?)$/);if(!m||!x.name)continue;
   const key=fold(x.name)+m[2],row=sum.get(key)||{name:x.name,value:0,percent:!!m[2]};
   row.value+=Number(m[1].replace(/,/g,''));sum.set(key,row);
  }
  return [...sum.values()].map(r=>({...r,value:Math.round(r.value*100)/100})).filter(r=>r.value).sort((a,b)=>a.name.localeCompare(b.name));
 }
 // One line per measure, only where both profiles have it.
 function compare(theirs,yours){
  const total=(s,list)=>list==null?null:list.reduce((n,x)=>n+(+x.skillLevel||0),0);
  const pick=s=>{const g=gearSummary(s),k=skills(s);return {
   power:s?.profile?.combatPower,level:itemLevel(s),enchant:s?.gear?g.enchant:null,exceed:s?.gear?g.exceed:null,
   stigma:s?.skills?total(s,k.stigma.filter(x=>x.used)):null,nodes:nodes(s),titles:s?.titles?.ownedCount};};
  const a=pick(theirs),b=pick(yours);
  return [['power','Combat Power'],['level','Item Level'],['enchant','Gear enhancement'],['exceed','Breakthrough'],['stigma','Equipped Stigma levels'],['nodes','Daevanion nodes'],['titles','Titles']]
   .map(([key,label])=>({key,label,theirs:a[key]==null?null:Number(a[key]),yours:b[key]==null?null:Number(b[key])}))
   .filter(r=>Number.isFinite(r.theirs)&&Number.isFinite(r.yours)&&r.theirs!=null&&r.yours!=null);
 }
 // Grade first, then enhancement and breakthrough. The list has no item power, so equal stays equal.
 function better(a,b){
  if(!a||!b)return a?1:b?-1:0;
  const score=x=>gradeRank(x.grade)*1000+(+x.enchantLevel||0)+(+x.exceedLevel||0);
  return Math.sign(score(a)-score(b));
 }
 const pairs=(theirs,yours)=>[...slots.left,...slots.right].map(slot=>({slot,theirs:at(theirs,slot),yours:at(yours,slot)}))
  .filter(p=>p.theirs||p.yours).map(p=>({...p,lead:better(p.theirs,p.yours)}));

 // Recently opened and saved players. Only public facts, and only on this computer.
 const same=(a,b)=>a.name===b.name&&a.region===b.region&&String(a.serverId)===String(b.serverId);
 function people(raw){
  const list=[];
  for(const p of Array.isArray(raw)?raw:[]){
   if(typeof p?.name!=='string'||!/^[\p{L}\p{N}\p{M}_-]{2,32}$/u.test(p.name)||!region(p.region)||!/^[12][1-9]\d\d$/.test(p.serverId)||list.some(q=>same(p,q)))continue;
   list.push({name:p.name,region:p.region,serverId:String(p.serverId),job:jobs.includes(p.job)?p.job:null,power:Number(p.power)>0?Number(p.power):null,level:Number(p.level)>0?Number(p.level):null,at:Number(p.at)||0,saved:p.saved===true});
  }
  list.sort((a,b)=>b.at-a.at);
  let recent=0;return list.filter(p=>p.saved||recent++<8);
 }
 function remember(list,entry){
  const old=list.find(p=>same(p,entry));
  return people([{...entry,saved:entry.saved??old?.saved===true},...list.filter(p=>!same(p,entry))]);
 }
 const forget=(list,entry)=>list.filter(p=>!same(p,entry));
 const api={regions,region,servers,serverName,home,jobOf,raceOf,sorted,exact,only,slots,slotName,grades,gradeName,gradeRank,worn,at,gearSummary,itemLevel,nodes,skills,totals,compare,better,pairs,people,remember,forget,same};
 root.XianPlayerData=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='object'?window:globalThis);

/* Windows only. Look up any AION 2 Global player and read the public NCSOFT profile.
   PlayerLookup.cs makes the requests, player-data.js calculates and this file draws. */
;(()=>{
 'use strict';
 const root=document.documentElement,P=window.XianPlayerData,storageKey='xian.players.v1',base='/assets/armory/';
 if(!P||window.XianPlayerPage)return;
 const jobs={Ranger:['ranger','#4bb693'],Templar:['templar','#81a5ff'],Gladiator:['gladiator','#6ce2f7'],Sorcerer:['sorcerer','#b88dfe'],Chanter:['chanter','#eea638'],
  Cleric:['cleric','#e9d165'],Assassin:['assassin','#90e386'],Spiritmaster:['elementalist','#d367d3'],Brawler:['fighter','#e85a66']};
 const paths={
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  star:'M11.5 3.2a.6.6 0 0 1 1 0l2.4 4.9 5.4.8a.6.6 0 0 1 .3 1l-3.9 3.8.9 5.4a.6.6 0 0 1-.8.6L12 17.2l-4.8 2.5a.6.6 0 0 1-.8-.6l.9-5.4-3.9-3.8a.6.6 0 0 1 .3-1l5.4-.8z',
  refresh:'M3 11a9 9 0 0 1 15-5l3 3m0-6v6h-6M21 13a9 9 0 0 1-15 5l-3-3m0 6v-6h6',
  back:'M14 5l-7 7 7 7',close:'M6 6l12 12M18 6 6 18',arrow:'m9 6 6 6-6 6',
  shield:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  cards:'M4 7l9-3 5 13-9 3zM15 5l5 1-1 11',
  bolt:'M13 2 4 14h7l-1 8 9-12h-7z',
  star4:'M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z',
  grid:'M12 3v18M3 12h18M12 3l9 9-9 9-9-9z',
  crown:'M11.56 3.27a.5.5 0 0 1 .88 0l2.95 5.6a1 1 0 0 0 1.52.29l4.27-3.66a.5.5 0 0 1 .8.52l-2.83 10.25a1 1 0 0 1-.96.73H5.81a1 1 0 0 1-.96-.73L2.02 6.02a.5.5 0 0 1 .8-.52l4.27 3.66a1 1 0 0 0 1.52-.29zM5 21h14',
  wing:'M3 5c7 0 12 2 18 9-4 0-6 0-8 1 1 2 1 3 0 5C9 18 4 13 3 5z',
  compare:'M7 4 3 8l4 4M3 8h12M17 12l4 4-4 4M21 16H9',
  shirt:'M8 3 2 7l3 5 3-2v11h8V10l3 2 3-5-6-4a4 4 0 0 1-8 0Z',
  clock:'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z'
 };
 const svgNode=(tag,attrs,...kids)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);n.append(...kids);return n};
 const icon=key=>svgNode('svg',{viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'},svgNode('path',{d:paths[key]}));
 const el=(tag,cls,...kids)=>{const n=document.createElement(tag);if(cls)n.className=cls;n.append(...kids.filter(k=>k!=null&&k!==false));return n};
 const button=(cls,label,run,glyph,text=true)=>{const b=el('button',cls,glyph?icon(glyph):null,text?el('span','',label):null);b.type='button';b.title=text?'':label;b.setAttribute('aria-label',label);b.onclick=run;return b};
 const heading=(glyph,text,...more)=>{const t=el('b','',icon(glyph),text);t.setAttribute('role','heading');t.setAttribute('aria-level','2');return el('header','dg-heading',t,...more)};
 const card=(cls,head,...kids)=>el('section',cls,head,...kids);
 const fmt=n=>n==null||n===''||!Number.isFinite(+n)?'—':(+n).toLocaleString('en-US');
 const signed=n=>(n>0?'+':n<0?'−':'')+fmt(Math.abs(n));
 const when=at=>new Date(at).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});

 // Pictures come through the app. The own set is used first, so nothing is loaded twice.
 let bundled={},notes={};
 const extras=Promise.all([fetch(base+'images.json').then(r=>r.json()).then(j=>{bundled=j}),fetch(base+'skill-notes.json').then(r=>r.json()).then(j=>{notes=j})].map(p=>p.catch(()=>{})));
 const portraitUrl=/^https:\/\/profileimg\.plaync\.com\/game_profile_images\/aion2global\/images\?[\w=&%-]+$/;
 const iconUrl=/^https:\/\/assets\.playnccdn\.com\/static-aion2-gamedata\/resources\/[\w.-]+\.png$/;
 const source=url=>bundled[url]?base+bundled[url]:iconUrl.test(url||'')?'/armory-image?url='+encodeURIComponent(url):portraitUrl.test(url||'')?'/armory-image?visitor=1&url='+encodeURIComponent(url):null;
 function img(url,cls='arm-img'){
  const n=el('img',cls),src=source(url);n.alt='';n.decoding='async';n.loading='lazy';
  if(src){n.src=src;n.onerror=()=>{n.hidden=true}}else n.hidden=true;return n;
 }
 const local=(name,cls)=>{const n=el('img',cls);n.alt='';n.src=base+name;return n};
 function jobIcon(job){
  const n=el('i','pl-job'),look=jobs[job];n.setAttribute('role','img');n.setAttribute('aria-label',job||'Class unknown');n.title=job||'Class unknown';
  if(look){n.style.setProperty('--job',look[1]);n.style.setProperty('--art','url('+base+'combat-'+look[0]+'.webp)')}else n.append('?');return n;
 }
 function face(url,job){
  const n=el('span','pl-face',jobIcon(job)),src=source(url);
  if(src){const i=el('img');i.alt='';i.loading='lazy';i.onload=()=>n.classList.add('loaded');i.onerror=()=>i.remove();i.src=src;n.append(i)}
  return n;
 }
 // A portrait that is on screen keeps its element, so drawing the page again never loads it again.
 const placed=new Map();
 function stay(place,url,make){
  const old=placed.get(place);if(old?.url===url)return old.node;
  const node=make();placed.set(place,{url,node});return node;
 }
 const portrait=(place,p,url=p.profileImage)=>stay(place,p.className+'|'+url,()=>face(url,p.className));

 // ---- Requests. One search at a time, and a newer search replaces a waiting one.
 const problems={400:'Use 2 to 32 letters or numbers.',410:'This result has expired. Search again.',429:'NCSOFT asks us to wait a minute. Try again shortly.'};
 async function ask(params,signal){
  let r;try{r=await fetch('/player-lookup?'+new URLSearchParams(params),{cache:'no-store',signal})}catch(e){if(e.name==='AbortError')throw e;throw Error('NCSOFT is unavailable. Try again later.')}
  if(!r.ok){const e=Error(problems[r.status]||'NCSOFT is unavailable. Try again later.');e.status=r.status;throw e}
  return r.json();
 }
 const search=async q=>{const data=await ask(q);return {...data,q,matches:P.sorted(data.matches.map(m=>({...m,job:P.jobOf(m.pcId)})),q.term)}};
 function finder(show){
  let timer,running=false,wanted=null,shown='';
  async function run(){
   if(running)return;running=true;
   while(wanted){
    const q=wanted;wanted=null;show({state:'busy',q});
    try{const data=await search(q);if(!wanted){shown=JSON.stringify(q);show({state:'done',data,q})}}
    catch(e){if(!wanted){shown='';show({state:'error',text:e.message,q})}}
   }
   running=false;
  }
  return {
   now(q){clearTimeout(timer);if(JSON.stringify(q)===shown&&!running)return;wanted=q;run()},
   type(q){clearTimeout(timer);if([...q.term].length>=3)timer=setTimeout(()=>this.now(q),600)},
   stop(){clearTimeout(timer);wanted=null},reset(){shown=''}
  };
 }
 // Name, region and server. The page and the search window at the top use the same fields.
 function fields(find){
  const input=el('input'),region=el('select'),server=el('select'),go=button('pl-go','Search',()=>{},'search');go.type='submit';
  input.type='search';input.placeholder='Character name';input.autocomplete='off';input.spellcheck=false;input.required=true;input.minLength=2;input.maxLength=32;
  input.setAttribute('aria-label','Character name');region.setAttribute('aria-label','Region');server.setAttribute('aria-label','Server');
  for(const r of P.regions)region.add(new Option(r.name,r.id));
  function fill(id=''){
   const list=P.servers(region.value);server.replaceChildren(new Option('All servers',''));
   for(const [race,label] of [[1,'Elyos'],[2,'Asmodian']]){const g=el('optgroup');g.label=label;for(const s of list)if(s.race===race)g.append(new Option(s.name,s.id));server.append(g)}
   server.value=list.some(s=>s.id===id)?id:'';
  }
  region.value=P.home.region;fill(P.home.server);
  const read=()=>({term:input.value.trim(),region:region.value,server:server.value});
  const form=el('form','pl-fields',input,region,server,go);
  form.onsubmit=e=>{e.preventDefault();input.blur();if(input.value.trim())find.now(read())};
  input.oninput=()=>find.type(read());
  const changed=()=>{if([...input.value.trim()].length>=2)find.now(read())};
  region.onchange=()=>{fill(region.value===P.home.region?P.home.server:'');changed()};server.onchange=changed;
  return {form,input,read,everywhere(){server.value='';find.now(read())},set(q){input.value=q.term;region.value=q.region;fill(q.server)}};
 }
 function hitCard(hit,run){
  const n=el('button','pl-hit',face(hit.portrait,hit.job),el('span','pl-hit-name',el('b','',hit.name),el('small','',[hit.job,P.raceOf(hit.race)].filter(Boolean).join(' · '))),
   el('span','pl-hit-place',el('span','',hit.server),el('small','',hit.level?'Level '+hit.level:'')),icon('arrow'));
  n.type='button';n.onclick=run;return n;
 }
 // Shared result list: a line that says what was found, then the players.
 function results(state,form,open){
  if(state.state==='busy')return [waiting('Searching '+place(state.q)+'…')];
  if(state.state==='error')return [el('p','pl-line',state.text)];
  const {matches,total}=state.data,shown=matches.length,line=el('p','pl-line',shown?(total>shown?'First '+shown+' of '+fmt(total):fmt(shown))+(total===1?' player':' players')+' on '+place(state.q)+'.':'No player with this name on '+place(state.q)+'.');
  const kids=[line,el('div','pl-hits',...matches.map(m=>hitCard(m,()=>open(m))))];
  if(state.q.server)kids.push(button('pl-wide','Search all servers in '+P.region(state.q.region).name,()=>form.everywhere(),'search'));
  return kids;
 }
 const place=q=>q.server?P.serverName(q.region,q.server):P.region(q.region)?.name||q.region;

 // ---- State
 let people=load(),page=null,opened=null,tab='Overview',loading=null,list=null,earlier=null,problem='',turn=0,origin='';
 function load(){try{return P.people(JSON.parse(localStorage.getItem(storageKey)))}catch{return []}}
 function keep(next){people=next;try{localStorage.setItem(storageKey,JSON.stringify(people))}catch{/* the list stays in memory */}}
 const entry=(s,region)=>({name:s.profile.characterName,region,serverId:String(s.profile.serverId),job:s.profile.className,power:s.profile.combatPower,level:s.profile.characterLevel,at:Date.now()});
 const own=()=>window.XianArmoryPage?.snapshot?.()||null;
 const isOwn=s=>{const o=own();return !!o&&o.profile.characterName===s.profile.characterName&&String(o.profile.serverId)===String(s.profile.serverId)};

 async function open(hit,refresh=false,from=''){
  if(!refresh&&!hit.retried)origin=from;
  const id=++turn,before=opened;loading={hit};problem='';
  if(!refresh){placed.clear();opened=null;tab='Overview';if(list)earlier=list;list=null;page?.find.reset()}
  if(location.hash!=='#players')location.hash='#players';
  if(refresh)page.banner();else{page?.draw();scrollTo({top:0})}
  try{
   const [s]=await Promise.all([ask({key:hit.key,...(refresh?{refresh:'1'}:{})}),extras]);
   if(id!==turn)return;
   const changed=!opened||opened.s.at!==s.at;
   if(changed)opened={hit,s,details:new Map()};
   keep(P.remember(people,entry(s,hit.region)));
  }catch(e){
   if(id!==turn)return;
   // A key only lives in this session. Find the same player again before giving up.
   if(e.status===410&&!hit.retried){loading=null;return again({name:hit.name,region:hit.region,serverId:hit.serverId},origin)}
   problem=e.message;
  }
  if(id!==turn)return;
  loading=null;if(refresh&&opened===before&&!problem)page.banner();else page?.draw(refresh);
 }
 // A saved player has no key any more: look the name up on its own server first.
 async function again(person,from=''){
  origin=from;
  const id=++turn;placed.clear();opened=null;list=earlier=null;tab='Overview';problem='';page?.find.reset();loading={hit:{name:person.name,region:person.region,serverId:person.serverId,server:P.serverName(person.region,person.serverId),job:person.job}};
  if(location.hash!=='#players')location.hash='#players';
  page?.draw();
  try{
   let hit=null;
   if(person.serverId){const data=await search({term:person.name,region:person.region,server:String(person.serverId)});if(id!==turn)return;hit=P.exact(data.matches,person)}
   if(!hit&&from==='abyss'){
    const data=await search({term:person.name,region:person.region,server:''});if(id!==turn)return;hit=P.only(data.matches,person);
    if(!hit&&data.matches.some(m=>m.name===person.name)){list={state:'done',data,q:data.q};loading=null;page?.draw();return}
   }
   if(hit)return open({...hit,retried:true});
   problem=person.serverId?person.name+' is not on '+P.serverName(person.region,person.serverId)+' any more. The name or server may have changed.':'NCSOFT has no player called '+person.name+' in this region.';
  }catch(e){if(id!==turn)return;problem=e.message}
  loading=null;page?.draw();
 }
 function detail(key){
  const o=opened;if(!o.details.has(key)){const p=ask({key:o.hit.key,detail:key});p.catch(()=>o.details.delete(key));o.details.set(key,p)}
  return o.details.get(key);
 }

 // ---- One card that explains an item, skill or stat
 const tip=el('aside','arm-tip pl-tip');tip.id='xian-player-detail';tip.hidden=true;
 let anchor=null,timer,leaving,drawing=0;
 function hideTip(){clearTimeout(timer);clearTimeout(leaving);anchor?.removeAttribute('aria-describedby');anchor=null;tip.hidden=true;drawing++}
 function placeTip(){
  if(!anchor?.isConnected){hideTip();return}
  const r=anchor.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
  tip.style.left=(r.right+w+14<=innerWidth?r.right+6:r.left>=w+14?r.left-w-6:Math.min(Math.max(8,r.left),innerWidth-w-8))+'px';
  tip.style.top=Math.max(8,Math.min(r.top,innerHeight-h-8))+'px';
 }
 function explain(node,fill){
  const show=async()=>{
   clearTimeout(leaving);if(anchor!==node)hideTip();anchor=node;const id=++drawing;
   if(!tip.isConnected){document.body.append(tip);window.XianPhonePages.detail(tip,hideTip)}
   tip.classList.remove('arm-item-tip');tip.dataset.grade='';tip.replaceChildren();node.setAttribute('aria-describedby',tip.id);
   const redraw=()=>{if(id===drawing){tip.hidden=false;placeTip()}return id===drawing};
   await fill(tip,redraw);redraw();
  };
  const leave=()=>{clearTimeout(timer);clearTimeout(leaving);leaving=setTimeout(hideTip,200)};
  node.addEventListener('pointerenter',e=>{if(e.pointerType==='touch')return;clearTimeout(timer);clearTimeout(leaving);timer=setTimeout(show,110)});
  node.addEventListener('pointerleave',leave);node.addEventListener('focus',()=>{if(node.matches(':focus-visible'))show()});node.addEventListener('blur',leave);
  if(!node.onclick)node.onclick=show;
  return node;
 }
 tip.onpointerenter=()=>clearTimeout(leaving);tip.onpointerleave=()=>{leaving=setTimeout(hideTip,200)};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&anchor)hideTip()});
 document.addEventListener('pointerdown',e=>{if(anchor&&!tip.contains(e.target)&&!anchor.contains(e.target))hideTip()});
 addEventListener('scroll',e=>{if(anchor&&!tip.contains(e.target))hideTip()},true);addEventListener('hashchange',hideTip);
 const lines=(title,sub,rows)=>box=>{
  box.append(el('strong','pl-tip-title',title),sub?el('small','',sub):'',...rows.filter(Boolean).map(r=>el('div','arm-tip-line',...[].concat(r).map((t,i)=>el(i?'b':'span','',String(t))))));
 };
 function itemCard(x,own){
  return async(box,redraw)=>{
   const head=()=>{box.dataset.grade=x.grade||'';box.replaceChildren(el('header','',img(x.icon),el('div','',el('strong','arm-name',x.name),el('small','',P.gradeName(x.grade)+' · '+P.slotName(x)))))};
   head();box.append(el('small','pl-tip-wait','Reading item details…'));redraw();
   if(own){head();return}
   const key=opened?.hit.key,d=await detail('item-'+x.slotPos).catch(()=>null);
   if(!redraw()||opened?.hit.key!==key)return;
   if(d)window.XianArmory.itemTip(box,x,d,img);else{head();box.append(el('small','','Item details are unavailable right now.'))}
  };
 }
 function skillCard(x,yours){
  return box=>{
   const n=notes[x.id];
   box.append(el('header','',img(x.icon),el('div','',el('strong','arm-name',x.name),el('small','',(x.category==='Dp'?'Stigma':x.category)+' · Level '+x.skillLevel+(x.used?' · equipped':'')))));
   if(yours!=null)box.append(el('div','arm-tip-line',el('span','','Your level'),el('b','',yours)));
   if(n?.description)box.append(el('p','arm-description',...n.description.split(/(\{\{.*?\}\})/g).map(t=>t.startsWith('{{')?el('em','',t.slice(2,-2)):t)),el('small','',n.level?'Description of level '+n.level:'Base description'));
  };
 }

 // ---- Parts
 const badge=(cls,text,title)=>{const b=el('em',cls,text);if(title)b.title=title;return b};
 function itemSlot(x,slot,{own:mine=false,compact=false}={}){
  if(!x)return el('span','pl-slot empty',el('span','pl-art'),el('span','pl-slot-text',el('b','','Empty'),el('small','',P.slotName({slotPos:slot}))));
  const n=el('button','pl-slot'+(compact?' compact':''),el('span','pl-art',img(x.icon),+x.enchantLevel?badge('pl-plus','+'+x.enchantLevel):null),
   el('span','pl-slot-text',el('b','',x.name),el('small','',P.slotName(x),+x.exceedLevel?badge('pl-break',x.exceedLevel,'Breakthrough '+x.exceedLevel):null)));
  n.type='button';n.dataset.grade=x.grade||'';
  n.setAttribute('aria-label',[P.slotName(x),x.name,P.gradeName(x.grade),+x.enchantLevel?'enhancement '+x.enchantLevel:'',+x.exceedLevel?'breakthrough '+x.exceedLevel:''].filter(Boolean).join(', '));
  return explain(n,itemCard(x,mine));
 }
 function skillTile(x,yours){
  const n=el('button','pl-skill'+(x.used?' used':''),img(x.icon),badge('pl-level',String(x.skillLevel)));n.type='button';
  n.setAttribute('aria-label',x.name+', level '+x.skillLevel);return explain(n,skillCard(x,yours));
 }
 const yourSkill=(o,s,x)=>o&&o.profile.className===s.profile.className?(o.skills||[]).find(k=>k.id===x.id||k.name===x.name)?.skillLevel??null:null;
 const divine=['Justice','Freedom','Illusion','Life','Time','Destruction','Death','Wisdom','Destiny','Space'],basic=['STR','DEX','AGI','WIS','INT','CON'];
 const stat=(s,type)=>s?.stats?.find(x=>x.type===type);
 const cleanName=x=>x.name.replace(/ \[.*\]$/,'');
 // Ten divine stats around a circle. The player is the filled shape, your character the dashed line.
 function radar(s,o){
  const box=el('div','pl-radar'),size=320,mid=size/2,far=104,all=divine.map(t=>[stat(s,t),stat(o,t)]);
  const top=Math.ceil(Math.max(20,...all.flat().map(x=>+x?.value||0))/20)*20;
  const point=(i,v)=>{const a=i*Math.PI/5-Math.PI/2,r=far*Math.min(1,v/top);return [mid+r*Math.cos(a),mid+r*Math.sin(a)]};
  const shape=j=>all.map((x,i)=>point(i,+x[j]?.value||0).map(n=>n.toFixed(1)).join(',')).join(' ');
  const chart=svgNode('svg',{viewBox:'0 0 '+size+' '+size,'aria-hidden':'true'});
  for(const p of [.25,.5,.75,1])chart.append(svgNode('polygon',{class:'pl-ring',points:divine.map((_,i)=>point(i,top*p).map(n=>n.toFixed(1)).join(',')).join(' ')}));
  divine.forEach((_,i)=>{const [x,y]=point(i,top);chart.append(svgNode('line',{class:'pl-ring',x1:mid,y1:mid,x2:x,y2:y}))});
  if(o)chart.append(svgNode('polygon',{class:'pl-yours',points:shape(1)}));
  chart.append(svgNode('polygon',{class:'pl-theirs',points:shape(0)}));
  all.forEach(([x],i)=>{const [cx,cy]=point(i,+x?.value||0);chart.append(svgNode('circle',{class:'pl-dot',cx,cy,r:3.2}))});
  box.append(chart);
  all.forEach(([x,y],i)=>{
   if(!x)return;const a=i*Math.PI/5-Math.PI/2,b=el('button','pl-axis',local('stat-lords-'+divine[i].toLowerCase()+'.webp'),el('b','',String(x.value)));b.type='button';
   b.style.left=50+42.5*Math.cos(a)+'%';b.style.top=50+42.5*Math.sin(a)+'%';b.setAttribute('aria-label',cleanName(x)+' '+x.value+(y?', yours '+y.value:''));
   box.append(explain(b,lines(cleanName(x),x.name.match(/\[(.*)\]/)?.[1],[['Value',x.value],y&&['Yours',y.value],...(x.statSecondList||[])])));
  });
  return box;
 }
 const legend=(s,o)=>o?el('div','pl-legend',el('span','theirs',s.profile.characterName),el('span','yours',o.profile.characterName)):null;
 function attributes(s,o,effects=false){
  const rows=basic.map(t=>[stat(s,t),stat(o,t),t]).filter(r=>r[0]),top=Math.max(1,...rows.flatMap(r=>[+r[0].value||0,+r[1]?.value||0]));
  return el('div','pl-attributes',...rows.map(([x,y,t])=>{
   const bar=el('span','pl-bar',el('i'));bar.style.setProperty('--at',(+x.value||0)/top);if(y){const m=el('u');bar.style.setProperty('--mine',(+y.value||0)/top);bar.append(m)}
   const n=el('div','pl-attribute',local('stat-'+t.toLowerCase()+'.webp'),el('span','',x.name),el('b','',fmt(x.value)),bar,effects&&x.statSecondList?.length?el('small','',x.statSecondList.join(' · ')):null);
   n.tabIndex=0;return explain(n,lines(x.name,'',[['Value',x.value],y&&['Yours',y.value],...(x.statSecondList||[])]));
  }));
 }
 const tier=b=>b.name==='Ariel'?'#ff9a5c':b.name==='Azphel'?'#c08bff':'#67aefc';
 function ring(b,run){
  const r=26,c=2*Math.PI*r,part=(+b.openNodeCount||0)/Math.max(1,b.totalNodeCount);
  const n=el('button','pl-board',el('span','pl-ringed',svgNode('svg',{viewBox:'0 0 64 64','aria-hidden':'true'},svgNode('circle',{cx:32,cy:32,r}),svgNode('circle',{cx:32,cy:32,r,class:'on','stroke-dasharray':c*part+' '+c,transform:'rotate(-90 32 32)'})),el('b','',Math.floor(part*100)+'%')),el('strong','',b.name),el('small','',b.openNodeCount+' / '+b.totalNodeCount));
  n.type='button';n.style.setProperty('--tier',tier(b));n.onclick=run;n.setAttribute('aria-label',b.name+', '+b.openNodeCount+' of '+b.totalNodeCount+' nodes');return n;
 }
 const kinds={Attack:'Offense',Defense:'Defense',Etc:'Other'};
 function titles(s){
  const t=s.titles;if(!t)return el('p','pl-quiet','Titles are unavailable right now.');
  return el('div','pl-titles',...(t.titleList||[]).map(x=>{
   const n=el('div','pl-title',el('small','',kinds[x.equipCategory]||x.equipCategory),el('b','',x.name),el('span','',(x.equipStatList||[]).map(k=>k.desc).join(' · ')));n.dataset.grade=x.grade||'';return n;
  }));
 }
 const none=text=>el('p','pl-quiet',text);
 // The circle in the place where the content will come.
 function waiting(text,more=''){const n=el('div','pl-loading',el('i'),el('b','',text),more?el('span','',more):null);n.setAttribute('role','status');return n}
 function companion(x,label,sub){
  if(!x?.name)return null;const n=el('div','pl-pet',el('span','pl-art',img(x.icon)),el('span','pl-slot-text',el('b','',x.name),el('small','',[label,sub].filter(Boolean).join(' · '))));n.dataset.grade=x.grade||'';return n;
 }

 // ---- Tabs
 function overview(s,o){
  const g=P.gearSummary(s),doll=el('div','pl-doll'),left=el('div','pl-side'),right=el('div','pl-side right');
  for(const slot of P.slots.left)left.append(itemSlot(P.at(s,slot),slot));
  for(const slot of P.slots.right)right.append(itemSlot(P.at(s,slot),slot));
  const figure=el('div','pl-figure',portrait('figure',s.profile),el('div','pl-figure-sum',...g.grades.map(x=>{const n=badge('pl-grade',x.n+' '+P.gradeName(x.grade));n.dataset.grade=x.grade;return n})),
   el('dl','',el('div','',el('dt','','Enhancement'),el('dd','','+'+g.enchant)),el('div','',el('dt','','Breakthrough'),el('dd','',String(g.exceed)))));
  doll.append(left,figure,right);
  const arcana=(s.gear||[]).filter(x=>x.slotPos>=41).sort((a,b)=>a.slotPos-b.slotPos),k=P.skills(s);
  const skillRow=(label,list)=>list.length?el('div','pl-skillrow',el('span','',label),el('div','',...list.map(x=>skillTile(x,yourSkill(o,s,x))))):null;
  const c=s.companions||{};
  return [
   el('div','pl-top',
    card('pl-gear',heading('shield','Equipment',button('pl-more','Bonus stats',()=>go('Equipment'),'arrow')),s.gear?doll:none('NCSOFT did not send the equipment. Try Refresh.')),
    el('div','pl-stack',
     card('pl-stats',heading('star4','Divine stats',legend(s,o)),s.stats?radar(s,o):none('Stats are unavailable right now.')),
     card('',heading('bolt','Attributes'),s.stats?attributes(s,o):none('Stats are unavailable right now.')))),
   card('',heading('cards','Arcana'),arcana.length?el('div','pl-arcana',...arcana.map(x=>itemSlot(x,x.slotPos))):none(s.gear?'No Arcana cards equipped.':'Arcana is unavailable right now.')),
   card('',heading('bolt','Skills',button('pl-more','All skills',()=>go('Skills'),'arrow')),s.skills?el('div','pl-skillrows',skillRow('Active',k.active.filter(x=>x.used)),skillRow('Stigma',k.stigma.filter(x=>x.used)),skillRow('Passive',k.passive)):none('Skills are unavailable right now.')),
   card('',heading('grid','Daevanion',s.boards?el('span','',fmt(P.nodes(s))+' nodes open'):null),s.boards?.length?el('div','pl-boards',...s.boards.map(b=>ring(b,()=>{board=b.id;go('Daevanion')}))):none(s.boards?'No public boards.':'Daevanion is unavailable right now.')),
   el('div','pl-half',
    card('',heading('crown','Titles',s.titles?el('span','',fmt(s.titles.ownedCount)+' of '+fmt(s.titles.totalCount)+' collected'):null),titles(s)),
    card('',heading('wing','Wings and pet'),el('div','pl-pets',companion(c.wing,'Wings',+c.wing?.enchantLevel?'+'+c.wing.enchantLevel:''),companion(c.wingSkin,'Wing skin'),companion(c.pet,'Pet',c.pet?.level?'level '+c.pet.level:''),c.wing?.name||c.pet?.name||c.wingSkin?.name?null:none('No wings or pet shown.'))))
  ];
 }
 // Thumbnails with the item card on hover, like the character page. The details behind them also fill the totals.
 function equipment(s){
  if(!s.gear)return [none('NCSOFT did not send the equipment. Try Refresh.')];
  const o=opened,worn=[...P.slots.left,...P.slots.right,...P.slots.arcana].map(slot=>P.at(s,slot)).filter(Boolean);
  const groups=[['shield','Weapons and armor',P.slots.left],['star4','Accessories',P.slots.right],['cards','Arcana',P.slots.arcana]].map(([glyph,name,list])=>{
   const items=worn.filter(x=>list.includes(+x.slotPos));
   return items.length?card('',heading(glyph,name,el('span','',items.length+(items.length===1?' item':' items'))),el('div','pl-tiles',...items.map(x=>itemSlot(x,x.slotPos)))):null;
  }).filter(Boolean);
  const sum=el('div','pl-totals'),count=el('span','','Reading 0 of '+worn.length),totals=card('',heading('bolt','Bonus stats and Manastones',count),sum);
  sum.append(waiting('Adding up the bonus stats of everything worn…'));
  let read=0;
  Promise.all(worn.map(x=>detail('item-'+x.slotPos).catch(()=>null).then(d=>{count.textContent='Reading '+(++read)+' of '+worn.length;return d}))).then(list=>{
   if(o!==opened)return;
   const rows=P.totals(list),missing=list.filter(d=>!d).length;
   count.textContent='Added up from everything worn';
   sum.replaceChildren(...rows.map(r=>el('div','',el('span','',r.name),el('b','','+'+fmt(r.value)+(r.percent?'%':'')))));
   if(missing)totals.append(none(missing+(missing===1?' item is':' items are')+' missing from these totals.'));
   if(!rows.length)sum.append(none('No bonus stats found.'));
  });
  return [...groups,totals];
 }
 function skillsTab(s,o){
  if(!s.skills)return [none('NCSOFT did not send the skills. Try Refresh.')];
  const k=P.skills(s),same=o&&o.profile.className===s.profile.className;
  const list=(glyph,name,rows)=>{
   const top=Math.max(20,...rows.map(x=>x.skillLevel));
   return card('',heading(glyph,name,el('span','',rows.some(x=>x.used)?rows.filter(x=>x.used).length+' equipped':rows.length+' learned')),rows.length?el('div','pl-skilllist',...rows.map(x=>{
    const mine=yourSkill(o,s,x),bar=el('span','pl-bar',el('i'));bar.style.setProperty('--at',x.skillLevel/top);if(mine!=null){bar.style.setProperty('--mine',mine/top);bar.append(el('u'))}
    const n=el('div','pl-skillline'+(x.used||x.category==='Passive'?'':' off'),img(x.icon),el('span','',x.name),mine!=null&&mine!==x.skillLevel?badge(x.skillLevel>mine?'up':'down',signed(x.skillLevel-mine),'Compared with '+o.profile.characterName+': level '+mine):null,el('b','',String(x.skillLevel)),bar);
    n.tabIndex=0;return explain(n,skillCard(x,mine));
   })):none('Nothing learned here.'));
  };
  return [same?el('div','pl-note',legend(s,o),el('span','','The mark on each bar is your own level.')):null,el('div','pl-thirds',list('bolt','Active',k.active),list('star4','Stigma',k.stigma),list('shield','Passive',k.passive))].filter(Boolean);
 }
 function statsTab(s,o){
  if(!s.stats)return [none('Stats are unavailable right now.')];
  const rows=divine.map(t=>[stat(s,t),stat(o,t),t]).filter(r=>r[0]);
  return [el('div','pl-half wide',
   card('pl-stats big',heading('star4','Divine stats',legend(s,o)),radar(s,o)),
   card('',heading('bolt','Attributes',legend(s,o)),attributes(s,o,true))),
   card('',heading('star4','What each divine stat gives'),el('div','pl-effects',...rows.map(([x,y,t])=>el('div','',local('stat-lords-'+t.toLowerCase()+'.webp'),el('span','',el('b','',cleanName(x)),el('small','',(x.statSecondList||[]).join(' · ')||'No bonus yet')),el('strong','',fmt(x.value),y?el('small','','you '+fmt(y.value)):null)))))];
 }
 let board=null;
 function daevanion(s){
  if(!s.boards?.length)return [none(s.boards?'No public boards.':'Daevanion is unavailable right now.')];
  if(!s.boards.some(b=>b.id===board))board=s.boards[0].id;
  const b=s.boards.find(x=>x.id===board),o=opened,view=el('div','pl-boardview',waiting('Reading '+b.name+'…'));
  const picks=el('div','pl-boards pick',...s.boards.map(x=>{const n=ring(x,()=>{board=x.id;page.draw(true)});n.setAttribute('aria-pressed',String(x.id===board));return n}));
  detail('board-'+b.id).then(d=>{
   if(o!==opened||!view.parentNode&&!view.isConnected)return;
   const nodes=d.nodeList.filter(n=>n.type!=='None'),col=Math.min(...nodes.map(n=>n.col)),row=Math.min(...nodes.map(n=>n.row)),width=Math.max(...nodes.map(n=>n.col))-col+1;
   const field=el('div','pl-field');field.style.setProperty('--cols',width);
   const skill=name=>s.skills?.find(k=>k.name===name)?.icon,job=jobs[s.profile.className];
   for(const n of nodes){
    const kind=['rare','legend','unique'].includes(n.grade?.toLowerCase())?n.grade.toLowerCase():'common',cell=el('button','pl-node'+(n.open?' on':''),n.type==='Start'&&job?local('combat-'+job[0]+'.webp'):local('board_icon_'+kind+(n.open?'_open':'')+'.webp'));
    cell.type='button';cell.style.gridArea=n.row-row+1+'/'+(n.col-col+1);
    const own=n.type==='SkillLevel'&&skill(n.name?.replace(/^Skill Level Up - /,''));if(own)cell.append(img(own,'pl-node-skill'));
    cell.setAttribute('aria-label',(n.name||n.type)+', '+(n.open?'open':'closed'));
    field.append(explain(cell,lines(n.name||n.type,n.open?'Open':'Closed',(n.effectList||[]).map(e=>e.desc))));
   }
   const effects=(name,rows)=>rows?.length?el('div','pl-effect-list',el('b','',name),...rows.map(e=>{const m=e.desc.match(/^(.*) ([+-][\d.,%]+)$/),pic=m&&skill(m[1]);return el('div','',pic?img(pic,'pl-mini'):null,el('span','',m?.[1]||e.desc),m?el('b','',m[2]):null)})):null;
   view.replaceChildren(field,el('div','pl-effects-side',effects('Stat bonuses',d.openStatEffectList),effects('Skill levels',d.openSkillEffectList),d.openStatEffectList?.length||d.openSkillEffectList?.length?null:none('No nodes open yet.')));
  }).catch(()=>{if(o===opened)view.replaceChildren(none(b.name+' is unavailable right now.'),button('pl-more','Try again',()=>page.draw(true),'refresh'))});
  const name=heading('grid',b.name,el('span','',b.openNodeCount+' of '+b.totalNodeCount+' nodes open'));
  return [card('',heading('grid','Boards'),picks),card('',name,view)];
 }
 function appearance(s){
  const skins=[...(s.appearance||[])].sort((a,b)=>a.slotPos-b.slotPos),c=s.companions||{};
  const tile=(x,label)=>{const n=el('div','pl-skin',el('span','pl-art',img(x.icon)),el('b','',x.name),el('small','',label));n.dataset.grade=x.grade||'';return n};
  const list=[...skins.map(x=>tile(x,String(x.slotPosName||'').replace(/([a-z])([A-Z0-9])/g,'$1 $2'))),c.wingSkin?.name?tile(c.wingSkin,'Wing skin'):null,c.wing?.name?tile(c.wing,'Wings'):null,c.pet?.name?tile(c.pet,'Pet · level '+(c.pet.level??'—')):null].filter(Boolean);
  return [el('div','pl-look',card('pl-portrait',stay('look',s.profile.profileImage,()=>img(s.profile.profileImage,'pl-photo'))),card('',heading('shirt','Worn skins',el('span','',list.length?list.length+' items':'')),list.length?el('div','pl-skins',...list):none('No skins shown.')))];
 }
 function compareTab(s,o){
  const rows=P.compare(s,o),them=s.profile.characterName,me=o.profile.characterName,same=s.profile.className===o.profile.className;
  const side=(x,cls)=>el('div','pl-duelist '+cls,portrait(cls,x.profile),el('div','',el('b','',x.profile.characterName),el('small','',x.profile.className+' · '+x.profile.serverName)));
  const line=r=>{
   const most=Math.max(1,r.theirs,r.yours),n=el('div','pl-versus',el('b',r.theirs>r.yours?'win':'',fmt(r.theirs)),el('span','pl-half-bar left',el('i')),el('span','',r.label,el('small','',r.theirs===r.yours?'equal':signed(r.theirs-r.yours))),el('span','pl-half-bar',el('i')),el('b',r.yours>r.theirs?'win':'',fmt(r.yours)));
   n.style.setProperty('--a',r.theirs/most);n.style.setProperty('--b',r.yours/most);return n;
  };
  const pairs=P.pairs(s,o),count=k=>pairs.filter(p=>p.lead===k).length;
  const diff=same?[...P.skills(s).active,...P.skills(s).stigma,...P.skills(s).passive].map(x=>({x,mine:yourSkill(o,s,x)??0})).filter(r=>r.x.skillLevel!==r.mine).sort((a,b)=>Math.abs(b.x.skillLevel-b.mine)-Math.abs(a.x.skillLevel-a.mine)).slice(0,12):[];
  return [
   card('pl-duel',el('header','pl-duel-head',side(s,'theirs'),icon('compare'),side(o,'yours')),el('div','pl-measures',...rows.map(line)),
    el('p','pl-quiet','The number under each name is the difference for '+them+'. Your side comes from your own character page, read '+when(o.at)+'.')),
   el('div','pl-half wide',
    s.stats&&o.stats?card('pl-stats big',heading('star4','Divine stats',legend(s,o)),radar(s,o)):null,
    s.stats&&o.stats?card('',heading('bolt','Attributes',legend(s,o)),attributes(s,o)):null),
   s.gear&&o.gear?card('',heading('shield','Equipment per slot',el('span','',count(1)+' ahead · '+count(0)+' equal · '+count(-1)+' behind')),
    el('div','pl-pairs',...pairs.map(p=>{
     const n=el('div','pl-pair',itemSlot(p.theirs,p.slot,{compact:true}),el('span','pl-lead',p.lead?icon('arrow'):'='),itemSlot(p.yours,p.slot,{own:true,compact:true}));n.dataset.lead=p.lead;
     n.querySelector('.pl-lead').title=p.lead>0?them+' is ahead':p.lead<0?'You are ahead':'Equal';return n})),
    el('p','pl-quiet',them+' is on the left, '+me+' on the right. Compared by grade, then by enhancement and breakthrough. Bonus stats are not part of this.')):null,
   diff.length?card('',heading('bolt','Biggest skill differences'),el('div','pl-diffs',...diff.map(({x,mine})=>explain(el('div','pl-diff',img(x.icon),el('span','',x.name),el('small','',x.skillLevel+' · you '+mine),badge(x.skillLevel>mine?'up':'down',signed(x.skillLevel-mine))),skillCard(x,mine))))):null
  ].filter(Boolean);
 }

 // The pages that open somebody here, and where the way back goes.
 const origins={legion:{name:'Legion',page:()=>window.XianLegionPage},abyss:{name:'Abyss',page:()=>window.XianAbyssPage}};
 function leave(){
  const back=origin;origin='';turn++;loading=opened=null;problem='';list=earlier;earlier=null;
  // Leave first, so the search page does not flash in between.
  if(back){addEventListener('hashchange',()=>{page.draw();origins[back].page()?.back()},{once:true});location.hash='#'+back}else{page.draw();if(!list)page.form.input.focus()}
 }
 // Always at the top left, also while a profile loads or cannot be found.
 const wayBack=()=>origin||earlier?button('pl-return','Back to '+(origins[origin]?.name||'results'),leave,'back'):null;
 const go=name=>{tab=name;page.draw(true);page.host.querySelector('.pl-tabs')?.scrollIntoView({block:'nearest',behavior:'instant'})};
 function hero(s,hit,o){
  const p=s?.profile,job=p?.className||hit.job,url=p?.profileImage||hit.portrait,name=p?.characterName||hit.name,region=P.region(hit.region)?.name||hit.region;
  const back=el('div','pl-backdrop',url?stay('back',url,()=>img(url,'')):null);back.setAttribute('aria-hidden','true');
  const n=el('section','pl-hero',back),frame=el('div','pl-frame',portrait('hero',{className:job},url),p?.characterLevel||hit.level?badge('pl-lv',String(p?.characterLevel||hit.level),'Level'):null);
  const h=el('div','pl-name',name);h.setAttribute('role','heading');h.setAttribute('aria-level','1');h.dataset.staticLabel='';
  const meta=el('div','pl-meta',jobIcon(job),el('b','',job||'Class unknown'),el('span','',P.raceOf(p?.raceName||hit.race)),el('span','',(p?.serverName||hit.server||P.serverName(hit.region,hit.serverId))+', '+region),p?.regionName||p?.legionName?el('span','pl-legion',icon('shield'),p.legionName||p.regionName):null);
  n.append(frame,el('div','pl-id',p?.titleName?(t=>{t.dataset.grade=p.titleGrade||'';return t})(el('span','pl-worn-title',p.titleName)):null,h,meta));
  if(jobs[job])n.style.setProperty('--job',jobs[job][1]);
  if(!s){n.classList.add('bare');return n}
  const number=(label,pic,value,mine)=>el('div','pl-number',el('small','',label),el('strong','',local(pic),fmt(value)),mine!=null&&value!=null?(d=>badge('pl-delta '+(d>0?'up':d<0?'down':''),d?signed(d)+' vs '+o.profile.characterName:'same as '+o.profile.characterName))(value-mine):null);
  n.append(el('div','pl-numbers',number('Combat Power','power.webp',p.combatPower,o?.profile.combatPower),number('Item Level','level.webp',P.itemLevel(s),P.itemLevel(o))));
  const saved=people.find(x=>P.same(x,entry(s,hit.region)))?.saved===true;
  const star=button('pl-save',saved?'Saved':'Save',()=>{keep(P.remember(people,{...entry(s,hit.region),saved:!saved}));page.banner()},'star');star.setAttribute('aria-pressed',String(saved));star.title=saved?'Remove from saved players':'Keep this player in your list';
  const again=button('pl-refresh','Refresh',()=>open(hit,true),'refresh');again.title='Read the NCSOFT profile again';again.disabled=!!loading;again.setAttribute('aria-busy',String(!!loading));
  n.append(el('div','pl-foot',el('span','',icon('clock'),'NCSOFT profile, '+when(s.at)),el('div','',origin||earlier?null:button('','Other player',leave,'back'),star,again)));
  return n;
 }
 const where=p=>P.serverName(p.region,p.serverId)+(p.region===P.home.region?'':', '+P.region(p.region).name);
 function personCard(p){
  const n=el('div','pl-person'),main=el('button','pl-person-main',jobIcon(p.job),el('span','pl-hit-name',el('b','',p.name),el('small','',where(p))),p.power?el('span','pl-person-power',local('power.webp'),fmt(p.power)):null);
  main.type='button';main.onclick=()=>again(p);
  const star=button('pl-star',p.saved?'Remove from saved players':'Save this player',()=>{keep(P.remember(people,{...p,saved:!p.saved}));page.draw(true)},'star',false);star.setAttribute('aria-pressed',String(p.saved));
  n.append(main,star);
  if(!p.saved)n.append(button('pl-drop','Remove from this list',()=>{keep(P.forget(people,p));page.draw(true)},'close',false));
  return n;
 }
 function start(){
  const saved=people.filter(p=>p.saved),recent=people.filter(p=>!p.saved),kids=[];
  if(saved.length)kids.push(card('',heading('star','Saved players'),el('div','pl-people',...saved.map(personCard))));
  if(recent.length)kids.push(card('',heading('clock','Opened before'),el('div','pl-people',...recent.map(personCard))));
  if(!kids.length)kids.push(card('pl-empty',icon('search'),el('b','','Look up any player'),el('span','','Type a name above. You see gear, skills, stats and Daevanion, and how it compares with your own character.')));
  return kids;
 }

 // ---- Page
 function mount({main,nav,sections,after}){
  if(page)return;
  const host=el('section','section'),link=el('a','',el('span','nav-ico'),el('span','','Players'));
  host.id='players';host.setAttribute('aria-label','Players');link.href='#players';
  if(after)after.after(link);else nav.append(link);
  const view=el('article','dg-plan pl-page'),find=finder(state=>{list=state;turn++;loading=null;opened=null;problem='';page.draw()}),form=fields(find),body=el('div','pl-body');
  view.append(el('section','pl-search',form.form),body);
  host.append(el('h1','desktop-page-title','Players'),view);sections.push(host);main.append(host);
  // Banner and tabs stay where they are. Another tab only changes the panel below them.
  let shell=null;
  const views={Overview:overview,Equipment:equipment,Skills:skillsTab,Stats:statsTab,Daevanion:daevanion,Appearance:appearance,Compare:compareTab};
  const changed=()=>host.dispatchEvent(new Event('xian-eclipse-controls'));
  function banner(){
   if(!shell||!opened)return;
   const at=[...shell.hero.querySelectorAll('button')].indexOf(document.activeElement),next=hero(opened.s,opened.hit,shell.mine);
   shell.hero.replaceWith(next);shell.hero=next;next.querySelectorAll('button')[at]?.focus({preventScroll:true});changed();
  }
  function tabBar(o){
   const names=Object.keys(views).filter(name=>o||name!=='Compare'),bar=el('div','pl-tabs');if(!names.includes(tab))tab='Overview';
   bar.setAttribute('role','tablist');bar.setAttribute('aria-label','Player profile');
   names.forEach((name,i)=>{
    const b=el('button','',name==='Compare'?'Compare with '+o.profile.characterName:name);b.type='button';b.dataset.tab=name;b.setAttribute('role','tab');
    b.onclick=()=>{if(tab!==name){window.XianMobile.startTab(bar);tab=name;draw(true)}};
    b.onkeydown=e=>{const to={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:names.length-1}[e.key];if(to==null)return;e.preventDefault();const next=bar.children[(to+names.length)%names.length];next.focus({preventScroll:true});next.click()};
    bar.append(b);
   });
   return bar;
  }
  function draw(keepPlace=false){
   hideTip();const y=scrollY,o=opened&&!isOwn(opened.s)?own():null;
   if(!opened||problem||shell?.opened!==opened||shell.mine!==o||!shell.bar.isConnected){
    shell=null;const kids=[];
    if(list&&!opened){if(origin)kids.push(wayBack());kids.push(card('pl-results',...results(list,form,hit=>open(hit,false,origin))))}
    else if(opened||loading||problem){
     const hit=opened?.hit||loading?.hit,top=hit?hero(opened?.s,hit,o):null;
     const up=wayBack();if(up)kids.push(up);
     if(top)kids.push(top);
     if(loading&&!opened)kids.push(card('pl-opening',waiting('Reading the profile of '+hit.name+'…','NCSOFT usually answers within a few seconds.')));
     if(problem)kids.push(card('pl-problem',el('p','',problem),origin||earlier?null:button('pl-more','Back to search',leave,'back')));
     if(opened){
      const panel=el('div','pl-panel');panel.setAttribute('role','tabpanel');
      shell={opened,mine:o,hero:top,bar:tabBar(o),panel};kids.push(shell.bar,panel);
     }
    }else kids.push(...start());
    body.replaceChildren(...kids);
   }
   if(shell){
    for(const b of shell.bar.children){const on=b.dataset.tab===tab;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1}
    const picked=document.activeElement?.matches('.pl-board');
    shell.panel.setAttribute('aria-label',tab);shell.panel.replaceChildren(...views[tab](opened.s,o));
    if(picked)shell.panel.querySelector('.pl-board[aria-pressed=true]')?.focus({preventScroll:true});
   }
   if(keepPlace&&scrollY!==y)scrollTo({top:y,behavior:'instant'});
   changed();
  }
  page={host,draw,banner,form,find};
  addEventListener('storage',e=>{if(e.key===storageKey||e.key===null){people=load();if(!opened)draw(true)}});
  window.XianPhonePages.watch(host);extras.then(()=>draw(true));draw();
 }

 // ---- Search window. Ctrl + K and the button at the top open it from every page.
 function dialog(){
  if(document.querySelector('dialog[open]'))return;
  const box=el('dialog','pl-dialog'),output=el('div','pl-found');box.setAttribute('aria-label','Find a player');
  let found=null;
  const find=finder(state=>{found=state;if(box.open)output.replaceChildren(...results(state,form,pick))}),form=fields(find);
  const pick=hit=>{box.close();list=found;open(hit)};
  box.append(el('header','',icon('search'),(t=>{t.setAttribute('role','heading');t.setAttribute('aria-level','2');return t})(el('b','','Find a player')),button('pl-x','Close',()=>box.close(),'close',false)),form.form,output);
  if(people.length)output.append(el('p','pl-line','Saved and opened before'),el('div','pl-hits',...[...people].sort((a,b)=>b.saved-a.saved||b.at-a.at).slice(0,6).map(p=>{
   const n=el('button','pl-hit',jobIcon(p.job),el('span','pl-hit-name',el('b','',p.name),el('small','',p.job||'')),el('span','pl-hit-place',el('span','',where(p)),el('small','',p.power?fmt(p.power)+' CP':'')),icon('arrow'));
   n.type='button';n.onclick=()=>{box.close();again(p)};return n})));
  else output.append(el('p','pl-line','Public NCSOFT profiles, AION 2 Global.'));
  // Only a press that also started outside closes it, so selecting text in the field does not.
  let outside=false;box.addEventListener('pointerdown',e=>{outside=e.target===box});
  box.addEventListener('click',e=>{if(outside&&e.target===box)box.close()});
  box.addEventListener('close',()=>{find.stop();box.remove()},{once:true});
  document.body.append(box);box.showModal();form.input.focus();
 }
 window.XianPlayerPage={mount,search:dialog,visit:again};
})();

// Windows only. Sorting, filters and sums for the Legion page. No requests and no page parts here.
;(root=>{
 'use strict';
 const DAY=86400000,HOUR=3600000,FRESH=15*60000;
 const ranks=['Legion Master','Elite Officer','Soldier'];
 const rankName=n=>ranks[n]||'Member';
 const fold=s=>String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase();
 // The list is a picture of one moment. Shortly after it, "online" still says something about now.
 const fresh=(at,now)=>at>0&&now-at<FRESH;
 const count=(n,word)=>n+' '+word+(n===1?'':'s');
 function ago(ms){
  if(!(ms>=60000))return 'just now';
  if(ms<HOUR)return count(Math.floor(ms/60000),'minute')+' ago';
  if(ms<2*DAY)return count(Math.floor(ms/HOUR),'hour')+' ago';
  return count(Math.floor(ms/DAY),'day')+' ago';
 }
 const away=(m,now)=>m.online?0:Math.max(0,now-m.active);
 const views=['all','online','offline'];
 const columns={
  name:(a,b)=>a.name.localeCompare(b.name,'en',{sensitivity:'base'}),
  rank:(a,b)=>b.rank-a.rank,
  level:(a,b)=>a.level-b.level,
  itemLevel:(a,b)=>a.itemLevel-b.itemLevel,
  power:(a,b)=>a.power-b.power,
  grown:(a,b)=>(a.grown??-Infinity)===(b.grown??-Infinity)?0:(a.grown??-Infinity)-(b.grown??-Infinity),
  seen:(a,b)=>Number(a.online)-Number(b.online)||(a.online?0:a.active-b.active)
 };
 function preferences(raw){
  return {sort:Object.hasOwn(columns,raw?.sort??'')?raw.sort:'power',up:raw?.up===true,view:views.includes(raw?.view)?raw.view:'all'};
 }
 function sorted(list,sort,up){
  const by=columns[sort]||columns.power;
  return [...list].sort((a,b)=>(up?1:-1)*by(a,b)||b.power-a.power||columns.name(a,b));
 }
 function filtered(list,{term='',view='all',job=''}={}){
  const want=fold(term.trim());
  return list.filter(m=>(view==='all'||m.online===(view==='online'))&&(!job||m.job===job)&&(!want||fold(m.name).includes(want)||fold(m.note).includes(want)));
 }
 function summary(list){
  const jobs=new Map(),average=key=>{const v=list.map(m=>m[key]).filter(n=>n>0);return v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length):null};
  for(const m of list)if(m.job)jobs.set(m.job,(jobs.get(m.job)||0)+1);
  return {members:list.length,online:list.filter(m=>m.online).length,power:average('power'),itemLevel:average('itemLevel'),
   jobs:[...jobs].map(([job,n])=>({job,n})).sort((a,b)=>b.n-a.n||a.job.localeCompare(b.job))};
 }
 // The game numbers a member by the server the character was made on, and a transfer never changes that.
 // Without the own character to ask, the server most of them started on is the best guess for the Legion.
 function home(list){
  const count=new Map();for(const m of list)if(m.server)count.set(m.server,(count.get(m.server)||0)+1);
  return [...count].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0]?.[0]??null;
 }
 const strongest=(list,n=5)=>sorted(list,'power').filter(m=>m.power>0).slice(0,n);
 // A place in the ranking says little after two weeks, and nothing after a new half began.
 const decorated=(list,now,start=0,n=5)=>list.filter(m=>m.abyss&&m.abyss.at>=Math.max(start,now-14*DAY))
  .sort((a,b)=>a.abyss.grade-b.abyss.grade||b.abyss.points-a.abyss.points||columns.name(a,b)).slice(0,n);
 // Three days without playing is normal. After that it is worth a look.
 const absent=(list,now,n=5)=>sorted(list.filter(m=>away(m,now)>=3*DAY),'seen',true).slice(0,n);
 // Only complete rows from the app reach the page.
 function abyss(a){
  const whole=v=>Number.isSafeInteger(v)&&v>0?v:null;
  return a&&whole(a.at)&&a.grade>=1&&a.grade<=19&&Number.isInteger(a.grade)&&a.points>=0?{at:a.at,points:a.points,grade:a.grade,place:whole(a.place),classPlace:whole(a.classPlace)}:null;
 }
 function read(data){
  const text=(v,max)=>typeof v==='string'&&v.length<=max?v:null,number=v=>Number.isFinite(v)&&v>=0?v:0;
  const members=(Array.isArray(data?.members)?data.members:[]).filter(m=>m&&text(m.name,48)&&Number.isInteger(m.id)&&Number.isInteger(m.server)).map(m=>({
   id:m.id,server:m.server,name:m.name,job:text(m.job,24),level:number(m.level),rank:number(m.rank),active:number(m.active),online:m.online===true,place:text(m.place,80),kind:text(m.kind,16),
   itemLevel:number(m.itemLevel),power:number(m.power),note:text(m.note,300),grown:Number.isFinite(m.grown)?m.grown:null,since:number(m.since),abyss:abyss(m.abyss)}));
  const changes=(Array.isArray(data?.changes)?data.changes:[]).filter(c=>c&&text(c.name,48)&&['joined','left'].includes(c.kind)&&c.at>0).map(c=>({at:c.at,kind:c.kind,name:c.name,job:text(c.job,24),power:number(c.power)}));
  return {at:number(data?.at),complete:data?.complete!==false,unread:number(data?.unread),ranked:number(data?.ranked),game:data?.game===true,members,changes};
 }
 const api={DAY,rankName,fresh,ago,away,preferences,sorted,filtered,summary,home,strongest,decorated,absent,read};
 if(typeof module!=='undefined')module.exports=api;else root.XianLegionData=api;
})(typeof window==='undefined'?globalThis:window);

/* Windows only. The members of the own Legion, as the game last sent them.
   LegionLog.cs reads, legion-data.js calculates and this file draws. A member opens on the Players page. */
;(()=>{
 'use strict';
 const root=document.documentElement,L=window.XianLegionData,P=window.XianPlayerData,storageKey='xian.legion.v1',base='/assets/armory/';
 if(!L||window.XianLegionPage)return;
 const bridge=window.chrome?.webview;
 const jobs={Ranger:['ranger','#4bb693'],Templar:['templar','#81a5ff'],Gladiator:['gladiator','#6ce2f7'],Sorcerer:['sorcerer','#b88dfe'],Chanter:['chanter','#eea638'],
  Cleric:['cleric','#e9d165'],Assassin:['assassin','#90e386'],Spiritmaster:['elementalist','#d367d3'],Brawler:['fighter','#e85a66']};
 const paths={
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',close:'M6 6l12 12M18 6 6 18',arrow:'m9 6 6 6-6 6',down:'m6 9 6 6 6-6',
  shield:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  users:'M18 21a8 8 0 0 0-16 0M15 8A5 5 0 1 1 5 8a5 5 0 0 1 10 0ZM22 20c0-3.4-2-6.5-4-8a5 5 0 0 0-.5-8.3',
  crown:'M11.56 3.27a.5.5 0 0 1 .88 0l2.95 5.6a1 1 0 0 0 1.52.29l4.27-3.66a.5.5 0 0 1 .8.52l-2.83 10.25a1 1 0 0 1-.96.73H5.81a1 1 0 0 1-.96-.73L2.02 6.02a.5.5 0 0 1 .8-.52l4.27 3.66a1 1 0 0 0 1.52-.29zM5 21h14',
  star:'M11.5 3.2a.6.6 0 0 1 1 0l2.4 4.9 5.4.8a.6.6 0 0 1 .3 1l-3.9 3.8.9 5.4a.6.6 0 0 1-.8.6L12 17.2l-4.8 2.5a.6.6 0 0 1-.8-.6l.9-5.4-3.9-3.8a.6.6 0 0 1 .3-1l5.4-.8z',
  bolt:'M13 2 4 14h7l-1 8 9-12h-7z',rise:'M3 17l6-6 4 4 8-8m0 0h-6m6 0v6',moon:'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z',
  medal:'m15.5 12.9 1.5 8.5a.5.5 0 0 1-.8.5l-3.6-2.7a1 1 0 0 0-1.2 0l-3.6 2.7a.5.5 0 0 1-.8-.5l1.5-8.5M18 8A6 6 0 1 1 6 8a6 6 0 0 1 12 0Z',
  swap:'M7 4 3 8l4 4M3 8h12M17 12l4 4-4 4M21 16H9',clock:'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z'
 };
 const el=(tag,cls,...kids)=>{const n=document.createElement(tag);if(cls)n.className=cls;n.append(...kids.filter(k=>k!=null&&k!==false));return n};
 function icon(key){
  const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');p.setAttribute('d',paths[key]);
  for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))s.setAttribute(k,v);
  s.append(p);return s;
 }
 const button=(cls,label,run,...kids)=>{const b=el('button',cls,...kids);b.type='button';b.setAttribute('aria-label',label);b.onclick=run;return b};
 const heading=(glyph,text,...more)=>{const t=el('b','',icon(glyph),text);t.setAttribute('role','heading');t.setAttribute('aria-level','2');return el('header','dg-heading',t,...more)};
 const local=name=>{const n=el('img');n.alt='';n.src=base+name;return n};
 const fmt=n=>n==null||!Number.isFinite(+n)?'—':(+n).toLocaleString('en-US');
 const signed=n=>(n>0?'+':n<0?'−':'')+fmt(Math.abs(n));
 const clock=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
 const day=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
 const moment=t=>new Date(t).toDateString()===new Date().toDateString()?'today at '+clock(t):day(t)+' at '+clock(t);
 function jobIcon(job){
  const n=el('i','pl-job'),look=jobs[job];n.setAttribute('role','img');n.setAttribute('aria-label',job||'Class unknown');n.title=job||'Class unknown';
  if(look){n.style.setProperty('--job',look[1]);n.style.setProperty('--art','url('+base+'combat-'+look[0]+'.webp)')}else n.append('?');return n;
 }

 // ---- State
 let data=L.read(null),prefs=load(),term='',job='',page=null,left=0;
 function load(){try{return L.preferences(JSON.parse(localStorage.getItem(storageKey)))}catch{return L.preferences()}}
 function save(change){prefs=L.preferences({...prefs,...change});try{localStorage.setItem(storageKey,JSON.stringify(prefs))}catch{/* kept in memory */}page?.list()}
 const own=()=>window.XianPhonePages.own();
 const number=m=>BigInt(m.server)<<48n|BigInt(m.id),ownNumber=()=>/[?&]charKey=(\d+)/.exec(own()?.profileImage||'')?.[1];
 const mine=m=>{const o=own(),key=ownNumber();return !!o&&o.characterName===m.name&&(!key||BigInt(key)===number(m))};
 // Everyone in a Legion plays on its server, wherever the character was made. The own profile knows which one.
 const home=()=>data.members.some(mine)&&Number(own().serverId)||L.home(data.members);
 // The own portrait proves how NCSOFT numbers a character. Without that proof class icons stay, never somebody else's face.
 function numbered(){
  return !!ownNumber()&&data.members.some(mine);
 }
 // A portrait keeps its element, so sorting, filtering or a new list never loads it again.
 const placed=new Map();
 function face(place,m){
  const proven=numbered()&&home(),key=m.server+'|'+m.id+'|'+m.job+'|'+proven,old=placed.get(place+key);if(old)return old;
  const n=el('span','pl-face',jobIcon(m.job));
  if(proven){
   const i=el('img');i.alt='';i.loading='lazy';i.decoding='async';i.onload=()=>n.classList.add('loaded');i.onerror=()=>i.remove();
   i.src='/legion-portrait?home='+proven+'&server='+m.server+'&id='+m.id;n.append(i);
  }
  placed.set(place+key,n);return n;
 }
 const region=server=>P?.regions.find(r=>r.at===Math.floor(server/100)%10)||P?.region('eu');
 const visit=m=>{left=scrollY;window.XianPlayerPage?.visit({name:m.name,region:region(home())?.id||'eu',serverId:String(home()),job:m.job},'legion')};
 function status(m,now){
  if(!m.online)return {text:L.ago(L.away(m,now)),title:'Last active '+moment(m.active)};
  const live=L.fresh(data.at,now),where=m.place||'In the game';
  return {on:true,live,text:where,title:live?'Online':'Online '+moment(data.at)};
 }

 // A Legion with its own logo in the app: home server and name as NCSOFT writes it.
 const marks={'1316|nV':'legion-nv.webp'},logos=new Map();
 const logoOf=file=>{if(!logos.has(file))logos.set(file,local(file));return logos.get(file)};

 // ---- Parts
 function hero(now){
  const s=L.summary(data.members),o=own(),server=home(),live=L.fresh(data.at,now),name=o?.regionName||o?.legionName||'My Legion';
  const number=(label,value,pic)=>el('div','pl-number',el('small','',label),el('strong','',pic?local(pic):null,fmt(value)));
  const title=el('div','pl-name',name);title.setAttribute('role','heading');title.setAttribute('aria-level','2');title.dataset.staticLabel='';
  const logo=marks[server+'|'+name],mark=el('span','lg-emblem',logo?logoOf(logo):icon('shield'));mark.toggleAttribute('data-logo',!!logo);
  const n=el('section','lg-hero',mark,
   el('div','pl-id',title,el('div','pl-meta',el('span','',o?.raceName||P?.raceOf(Math.floor(server/1000))||''),el('span','',P?P.serverName(region(server).id,server)+', '+region(server).name:''))),
   el('div','pl-numbers',number('Members',s.members),number(live?'Online':'Were online',s.online),number('Average Combat Power',s.power,'power.webp'),number('Average Item Level',s.itemLevel,'level.webp')));
  const strip=el('div','lg-classes');strip.setAttribute('role','group');strip.setAttribute('aria-label','Show one class');
  for(const {job:j,n:many} of s.jobs){
   const b=button('',j+', '+many+(many===1?' member':' members'),()=>{job=job===j?'':j;page.list()},jobIcon(j),el('b','',String(many)),el('span','',j));
   b.dataset.job=j;b.title=j;b.style.setProperty('--job',jobs[j]?.[1]||'#a5a1b2');strip.append(b);
  }
  n.append(strip,el('div','lg-read',icon('clock'),el('span','','Sent by the game '+moment(data.at)+(live?'.':'. Log in or open Legion in the game for a new list.')),
   data.complete?null:el('span','lg-warn','Part of the list could not be read.'),
   data.unread>data.at?el('span','lg-warn','The game sent a newer list '+moment(data.unread)+' that this version cannot read yet.'):null));
  return n;
 }
 function top(place,glyph,title,list,value,empty,more,under=m=>m.job||'Class unknown'){
  const n=el('section','lg-top lg-'+place+'-top',heading(glyph,title,more?el('span','',more):null));
  if(!list.length)n.append(el('p','lg-none',empty));
  else n.append(el('ol','',...list.map((m,i)=>el('li','',button('',m.name+', open player page',()=>visit(m),el('i','lg-place',String(i+1)),face(place,m),el('span','lg-who',el('b','',m.name),el('small','',under(m))),el('strong','',value(m)))))));
  return n;
 }
 const rankOf=m=>window.XianGameState?.rankForGrade(m.abyss.grade);
 function abyssRank(m){
  const rank=rankOf(m),art=el('img'),n=el('span','lg-abyss',fmt(m.abyss.points),art),a=m.abyss;art.alt='';if(rank)art.src=rank.image;else art.remove();
  n.title=[a.classPlace&&'#'+fmt(a.classPlace)+' among '+(m.job||'this class')+'s',a.place&&'#'+fmt(a.place)+' of all classes','read '+moment(a.at)].filter(Boolean).join(' · ');
  return n;
 }
 function highlights(now){
  const start=window.XianAbyssData?.half(now)?.start||0,ranked=data.ranked>=start?data.ranked:0;
  return [
   top('power','crown','Highest Combat Power',L.strongest(data.members),m=>fmt(m.power),'No Combat Power in this list.'),
   top('abyss','medal','Top Abyss Ranks',L.decorated(data.members,now,start),abyssRank,ranked?'Nobody of your Legion is in the ranking you opened. Open the list of a class as well.':'Open the Abyss ranking in the game. Your members in that list then appear here.',ranked?'Rank Points · '+day(ranked):null,m=>rankOf(m)?.name||m.job||'Class unknown'),
   top('away','moon','Away longest',L.absent(data.members,now),m=>L.ago(L.away(m,now)).replace(' ago',''),'Everybody was here in the last three days.')];
 }
 function changes(){
  const rows=[...data.changes].sort((a,b)=>b.at-a.at).slice(0,12);
  return el('section','lg-moves',heading('swap','Joined and left'),rows.length?null:el('p','lg-none','Whoever joins or leaves appears here.'),el('div','',...rows.map(c=>{const n=el('div','',jobIcon(c.job),el('b','',c.name),el('span','',c.kind==='joined'?'joined':'left'),el('small','',day(c.at)));n.dataset.kind=c.kind;return n})));
 }
 const columns=[['name','Member'],['rank','Rank'],['level','Level'],['itemLevel','Item Level'],['power','Combat Power'],['grown','Growth'],['seen','Last seen']];
 // Only the texts with a time in them change every minute, so nothing under the mouse is replaced.
 let times=[];
 function row(m,now,most){
  const s=status(m,now),me=mine(m),open=button('lg-open',m.name+', open player page',()=>visit(m),el('b','',m.name));
  const cell=(cls,...kids)=>{const c=el('div',cls,...kids);c.setAttribute('role','cell');return c};
  const bar=el('i','lg-bar');bar.style.setProperty('--at',most?m.power/most:0);bar.style.setProperty('--job',jobs[m.job]?.[1]||'#a5a1b2');
  const note=m.note?el('small','lg-note',m.note):null;if(note)note.title=m.note;
  const seen=cell('lg-seen',el('i','lg-dot'),el('span','',s.text));seen.title=s.title;seen.toggleAttribute('data-on',!!s.on);seen.toggleAttribute('data-old',!!s.on&&!s.live);
  const n=el('div','lg-row',
   cell('lg-member',face('list',m),el('span','lg-who',el('span','lg-line',open,me?el('em','','You'):null),el('small','',m.job||'Class unknown'),note)),
   cell('lg-rank',m.rank===0?icon('crown'):m.rank===1?icon('star'):null,el('span','',L.rankName(m.rank))),cell('lg-level',fmt(m.level)),cell('lg-item',fmt(m.itemLevel||null)),
   cell('lg-power',el('b','',fmt(m.power||null)),bar),cell('lg-grown'+(m.grown>0?' up':m.grown<0?' down':''),m.grown==null?'—':m.grown?signed(m.grown):'0'),seen,cell('lg-go',icon('arrow')));
  if(m.grown!=null)n.querySelector('.lg-grown').title='Since '+day(m.since);
  n.setAttribute('role','row');n.dataset.rank=m.rank;n.toggleAttribute('data-me',me);
  n.onclick=e=>{if(!e.target.closest('button'))visit(m)};times.push([seen.lastChild,m]);return n;
 }
 function waiting(){
  const seen=data.unread>0;
  return el('section','pl-empty',icon('users'),el('b','',seen?'This version cannot read the list yet':'Waiting for your Legion'),
   el('span','',seen?'The game sent a member list '+moment(data.unread)+', but in a layout the app does not know. Nothing was guessed.':window.XianPrivate?.status().available?'Open XIAN Companion on your PC and log in with XIAN. The members appear here by themselves.':'Pair your PC in Settings to see your Legion here.'));
 }

 // ---- Page
 function mount({main,nav,sections,after}){
  if(page)return;
  const host=el('section','section'),link=el('a','',el('span','nav-ico'),el('span','','Legion'));
  host.id='legion';host.setAttribute('aria-label','Legion');link.href='#legion';
  if(after)after.after(link);else nav.append(link);
  // Every part is a block of its own in Edit layout. Only what is inside a block is drawn again, so its place, size and tools stay.
  const pinLook='dg-plan pl-page lg-page';host.className='section '+pinLook;
  const block=(id,name,...kids)=>{
   const part=el('div','layout-part',...kids),n=el('article','card layout-block',part);n.dataset.editKey=n.dataset.rowKey='legion-'+id;n.dataset.editorCardTitle=name;n.dataset.pinLook=pinLook;
   return {n,fill:x=>part.replaceChildren(x)};
  };
  const banner=block('banner','Legion banner'),tops=[block('power','Highest Combat Power'),block('abyss','Top Abyss Ranks'),block('away','Away longest')],moves=block('moves','Joined and left');
  const row3=el('div','lg-tops',...tops.map(t=>t.n));Object.assign(row3.dataset,{layoutKey:'legion-tops',rowKey:'legion-tops',editorRowTitle:'Short lists',defaultColumns:'3'});
  const empty=el('div','lg-waiting');
  sections.push(host);main.append(host);
  // A block on Home is a copy of the block here, so it also has to stay up to date while Home is open.
  const visible=()=>host.isConnected&&getComputedStyle(host).display!=='none'||!!document.querySelector('#overview:not(.desktop-page-hidden) [data-pin-source^="legion-"]');
  const changed=()=>host.dispatchEvent(new Event('xian-eclipse-controls'));

  // The toolbar stays in place, so typing keeps its focus while the rows below change.
  const input=el('input');input.type='search';input.placeholder='Find a member';input.autocomplete='off';input.spellcheck=false;input.maxLength=48;input.setAttribute('aria-label','Find a member');
  input.oninput=()=>{term=input.value;list()};
  const names={all:'All',online:'Online',offline:'Offline'},segment=el('div','ab-segment',el('i'));segment.setAttribute('role','group');segment.setAttribute('aria-label','Show members');
  for(const key of Object.keys(names)){const b=button('',names[key],()=>save({view:key}),names[key]);b.dataset.view=key;segment.append(b)}
  const clear=button('lg-clear','Show every class',()=>{job='';list()},el('span'),icon('close')),found=el('span','lg-found');
  const table=el('div','lg-table'),head=el('div','lg-row lg-head'),rows=el('div','lg-rows');
  table.setAttribute('role','table');table.setAttribute('aria-label','Legion members');head.setAttribute('role','row');rows.setAttribute('role','rowgroup');
  for(const [key,label] of columns){
   const c=el('div','lg-'+({name:'member',itemLevel:'item'}[key]||key),button('','Sort by '+label,()=>save({sort:key,up:prefs.sort===key?!prefs.up:key==='name'}),el('span','',label),icon('down')));
   c.setAttribute('role','columnheader');c.dataset.sort=key;head.append(c);
  }
  head.append(el('div','lg-go'));table.append(head,rows);
  const members=el('section','lg-list',heading('users','Members',found),el('div','lg-tools',el('label','lg-find',icon('search'),input),segment,clear),table);
  host.append(el('h1','desktop-page-title','Legion'),empty,banner.n,row3,block('members','Members',members).n,moves.n);

  function list(){
   const now=Date.now(),shown=L.sorted(L.filtered(data.members,{term,view:prefs.view,job}),prefs.sort,prefs.up),most=Math.max(0,...data.members.map(m=>m.power));times=[];
  rows.replaceChildren(...(shown.length?shown.map(m=>row(m,now,most)):[el('p','lg-none',data.members.length?'No member matches this.':'')]));
   found.textContent=shown.length===data.members.length?fmt(shown.length):shown.length+' of '+data.members.length;
   for(const c of head.querySelectorAll('[data-sort]')){const on=c.dataset.sort===prefs.sort;c.setAttribute('aria-sort',on?(prefs.up?'ascending':'descending'):'none')}
   for(const b of segment.querySelectorAll('button')){const on=b.dataset.view===prefs.view;b.setAttribute('aria-pressed',String(on));if(on)segment.style.setProperty('--at',Object.keys(names).indexOf(prefs.view))}
   for(const b of banner.n.querySelectorAll('.lg-classes button'))b.setAttribute('aria-pressed',String(b.dataset.job===job));
   clear.hidden=!job;clear.firstChild.textContent=job;changed();
  }
  function draw(){
   const y=scrollY,now=Date.now();
   host.toggleAttribute('data-waiting',!data.members.length);
   if(!data.members.length){empty.replaceChildren(waiting());changed();return}
   if(job&&!data.members.some(m=>m.job===job))job='';
   banner.fill(hero(now));highlights(now).forEach((x,i)=>tops[i].fill(x));moves.fill(changes());
   list();
   if(location.hash==='#legion'&&scrollY!==y)scrollTo({top:y,behavior:'instant'});
  }
  let looks='';
  const look=now=>[L.fresh(data.at,now),numbered(),own()?.regionName].join('|');
  const ask=()=>bridge?.postMessage({action:'legion',command:'read'});
  function tick(){
   if(!visible()||document.hidden)return;
   const now=Date.now();if(!data.at){ask();return}
   if(looks!==look(now)){looks=look(now);draw();return}
   for(const [node,m] of times)node.textContent=status(m,now).text;
  }
  page={list,update(){looks=look(Date.now());draw()},back:()=>setTimeout(()=>scrollTo({top:left,behavior:'instant'}),0)};
  setInterval(tick,60000);addEventListener('hashchange',()=>setTimeout(tick,0));document.addEventListener('visibilitychange',tick);
  draw();ask();window.XianPrivate?.onStatus(()=>{if(!data.members.length)draw()});
 }
 function accept(message){
  if(message?.type!=='legion')return;
  data=L.read(message);page?.update();
 }
 window.XianLegionPage={mount,accept,redraw:()=>page?.update(),back:()=>page?.back()};
 bridge?.addEventListener('message',({data:message})=>accept(message));
})();

/* Packaged Windows presentation. The public website does not load this file. */
(()=>{'use strict';
if(new URLSearchParams(location.search).get('desktop')!=='1')return;
document.documentElement.dataset.desktopApp='true';
const bridge=window.chrome?.webview,send=(action,extra={})=>bridge?.postMessage({action,...extra});
const main=document.querySelector('main'),nav=document.querySelector('.nav'),hero=document.querySelector('.hero');if(!main||!nav)return;
const sections=['overview','market','progress','checklist','news','extras','notes'].map(id=>document.getElementById(id)).filter(Boolean);sections.forEach(s=>main.append(s));
window.XianEclipsePc?.mount({main,nav,sections});
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e};
const events=make('section','section');events.id='desktop-events';events.innerHTML='<h1 class="desktop-page-title">Event Timers</h1><div class="desktop-events"></div>';main.append(events);
for(const n of document.querySelectorAll('#event-timers>.card-title .inline-link,#field-bosses>.card-title .inline-link'))n.remove();
const timerCards=['event-timers','field-bosses'].map(id=>document.getElementById(id)).filter(Boolean).map(card=>{card.dataset.appTimer='true';const anchor=document.createComment('desktop timer position');card.before(anchor);return {card,anchor}});
const bossPage=make('section','section');bossPage.id='desktop-bosses';bossPage.innerHTML='<h1 class="desktop-page-title">Field Bosses</h1><p>Community timers and your latest map readings · Bakarma, Europe.</p><div class="app-boss-list"></div>';main.append(bossPage);
const alertsPage=make('section','section');alertsPage.id='event-alerts';alertsPage.innerHTML='<h1 class="desktop-page-title">Event Alerts</h1><p>Event reminders and field boss alerts, saved on this device.</p><div class="app-alert-settings"></div>';sections.push(alertsPage);main.append(alertsPage);
for(const [hash,title,path]of [['event-alerts','Event Alerts','M18 8a6 6 0 0 0-12 0c0 7-3 7-3 10h18c0-3-3-3-3-10M10 22h4'],['desktop-bosses','Field Bosses','M4 4 3 9l5 4 4-3 4 3 5-4-1-5M8 13l1 7 3-3 3 3 1-7']]){const a=make('a');a.href='#'+hash;a.innerHTML='<span class="nav-ico"><svg class="app-workspace-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="'+path+'"/></svg></span><span>'+title+'</span>';(nav.querySelector('a[href="#event-alerts"]')||nav.querySelector('a[href="#event-timers"]')).after(a)}
const homeLink=nav.querySelector('a[href="#overview"]');if(homeLink)homeLink.lastChild.textContent='Home';
const footer=make('div','desktop-menu-footer');document.querySelector('.sidebar').append(footer);
const nativeButton=(title,icon,action)=>{const b=make('button','desktop-native-button');b.type='button';b.setAttribute('aria-label',title);b.innerHTML='<span class="nav-ico">'+icon+'</span><span></span>';b.lastChild.textContent=title;b.onclick=action;return b};
const syncButton=nativeButton('Sync & Tests','↻',()=>{location.hash='app-sync';route()});footer.append(syncButton,document.getElementById('openSettings'));
const connection=nativeButton('App connection','⚙',()=>{main.style.visibility='hidden';document.documentElement.dataset.nativePage='settings';send('settings')});connection.id='app-connection-menu';footer.append(connection);
const character=make('section','section');character.id='character';
const armory=window.XianArmory.mount(character);window.XianArmoryPage=armory;window.XianArmoryPage=armory;
sections.push(character);main.append(character);
const charLink=make('a');charLink.href='#character';charLink.innerHTML='<span class="nav-ico"></span><span>Character</span>';const calcLink=nav.querySelector('a[href="#progress"]');
calcLink.lastChild.textContent='Calculator';calcLink.after(charLink);
const atlas=window.XianPetAtlas.mount(main,sections,nav,charLink);
window.XianChecklist?.mount();
const combat=window.XianCombatMeter?.mount(main,sections,charLink);
const ask=window.XianAsk?.mount(main,sections,nav,armory);
const guides=window.XianGuides?.mount(main,sections,nav,nav.querySelector('a[href="#ask-xian"]'));
window.XianAbyssPage?.mount({main,nav,sections,after:nav.querySelector('a[href="#combat-meter"]')});
window.XianPlayerPage?.mount({main,nav,sections,after:nav.querySelector('a[href="#abyss"]')||charLink});
window.XianLegionPage?.mount({main,nav,sections,after:nav.querySelector('a[href="#players"]')||charLink});
const menuIcons={'combat-meter':'swords',abyss:'crown',players:'user-search',legion:'shield-sword',pets:'paw-print',map:'map',overview:'house','event-timers':'calendar-clock',market:'store',progress:'calculator',character:'user-round',checklist:'list-checks',news:'newspaper',extras:'layers',notes:'notebook-pen'};
function setMenuIcon(control,icon){
 const slot=control?.querySelector('.nav-ico');if(!slot||!icon)return;
 slot.replaceChildren();slot.classList.add('xian-menu-line');slot.style.setProperty('--menu-icon','url("assets/menu/'+icon+'.svg")');slot.setAttribute('aria-hidden','true');
}
for(const link of document.querySelectorAll('.sidebar .nav>a,.desktop-menu-footer>a'))setMenuIcon(link,menuIcons[link.hash.slice(1)]);
setMenuIcon(nav.querySelector('a[href="#ask-xian"]'),'ask-xian');setMenuIcon(guides?.link,'guides');
document.getElementById('openSettings').removeAttribute('title');
setMenuIcon(document.getElementById('openSettings'),'settings');setMenuIcon(syncButton,'activity');setMenuIcon(connection,'cable');
const sync=make('section','section app-sync-page');sync.id='app-sync';sync.innerHTML='<div class="section-head"><div><span class="kicker">YOUR CONNECTION</span><h1>Sync & Tests</h1><p data-static-label>Live readings from your main character. Open a game menu when you need a fresh reading.</p></div></div><p class="app-main-status" data-sync="main">Waiting for Companion…</p><div class="app-widget-row" data-layout-key="app-sync-widgets"></div>';
const row=sync.querySelector('.app-widget-row');
function card(id,title,icon,description){const c=make('article','card app-sync-card');c.id=id;const h=make('header','app-card-heading'),img=make('img');img.src=icon;img.alt='';h.append(img,make('h2','',title));c.append(h,make('p','app-card-help',description));row.append(c);return c}
const energy=card('app-energy-sync','Odyle Energy Sync','assets/xian-app-energy.webp','Basic and Charged Energy · Npcap first, local OCR as fallback.');energy.innerHTML+='<div class="app-energy-values"><div><span data-static-label>Basic Energy</span><strong data-sync="basic">—</strong></div><div><span data-static-label>Charged Energy</span><strong data-sync="charged">—</strong></div></div><p data-sync="energy">Waiting for game data</p>';
const tickets=card('app-tickets-sync','Available Tickets','assets/xian-app-ticket.png','Remaining entries and extra stock stay separate from completed runs.');for(const [id,name]of [['4','Nightmare'],['101','Growth Dungeon'],['80000001','Ascension Trial']]){const line=make('div','app-sync-line');const label=make('span','',name);label.dataset.staticLabel='';line.append(label);const val=make('span','app-sync-value','Waiting for login data');val.dataset.mode='waiting';val.dataset.ticket=id;line.append(val);tickets.append(line)}const ticketStatus=make('p');ticketStatus.dataset.sync='ticketStatus';tickets.append(ticketStatus);
const arcana=card('app-arcana-sync','Arcana Cards','assets/icons/arcana-card.svg','Your saved counter area is reused when Arcana → Extract is visible.');const arcanaText=make('p');arcanaText.dataset.sync='arcana';arcana.append(arcanaText);const auto=make('label','editor-check'),checkbox=make('input');checkbox.type='checkbox';checkbox.checked=true;checkbox.id='app-arcana-auto';checkbox.onchange=()=>send('arcana-auto',{enabled:checkbox.checked});auto.append(checkbox,make('span','','Automatic Arcana'));arcana.append(auto);const choose=make('button','btn','Change Arcana area');choose.onclick=()=>send('arcana-area');arcana.append(choose);
const world=card('app-world-sync','Game Data Sync','assets/xian-app-activity.svg','These readings refresh when you open their corresponding menus in AION 2.');for(const [key,label,icon]of [['abyss','Abyss ranking','assets/icons/abyss-5-star-officer.webp'],['bosses','Field bosses','assets/xian-app-boss.webp'],['pets','Pet collection','assets/xian-app-pets.svg'],['merchant','Black Cloud Merchant','assets/icons/event-merchant.svg']]){const line=make('div','app-world-line'),img=make('img');img.src=icon;img.alt='';const copy=make('div');copy.append(make('h3','',label));const value=make('p','','Waiting for game data');value.dataset.sync=key;copy.append(value);const help=make('small','app-row-help',({abyss:'Open Abyss rankings with the Ranger filter.',bosses:'Open the field boss list on the world map.',pets:'Open your pet collection after logging in on XIAN.',merchant:'Open Pets, Skins or Special in the merchant shop.'})[key]);help.dataset.staticLabel='';copy.append(help);line.append(img,copy);world.append(line)}
const diagnostic=card('app-reader-tools','Reader tools','assets/xian-app-activity.svg','Detailed diagnostics and secure connection controls remain in the native reader.');for(const [label,action]of [['Reader details & OCR tools','sync'],['App connection','settings'],['Reset Window Size','reset-window']]){const b=make('button','btn',label);b.onclick=()=>send(action);diagnostic.append(b)}
const display=card('app-display-sync','AION 2 display mode','assets/xian-app-activity.svg','Compare 3-second samples on the same route. P95 is the frame duration that 95% of displayed frames stayed within.');
const renderDisplay=window.XianDisplayPanel(display,bridge);
bridge?.addEventListener('message',({data})=>{if(data?.type==='atlas-display-mode')renderDisplay(data)});
window.XianPrivate?.mountPhoneCard(card('app-phone-sync','Phone app','assets/menu/smartphone.svg','Pair your phone to share notes and Daeva Assistant chats. Your Abyss fights, Legion list, saved runs, drops, farm days and bag totals go to it as well, over the same private link. Your Anthropic key stays on each device.'));
sections.push(sync);main.append(sync);
function route(){main.style.visibility='';delete document.documentElement.dataset.nativePage;send('dashboard');
const hash=['#weekly','#season-preparation'].includes(location.hash)?'progress':location.hash.slice(1)||'overview',isBoss=['field-bosses','desktop-bosses'].includes(hash),isEvents=['event-timers','desktop-events'].includes(hash);
for(const {card,anchor}of timerCards){if(isEvents&&card.id==='event-timers')events.querySelector('.desktop-events').append(card);else if(isBoss&&card.id==='field-bosses')bossPage.querySelector('.app-boss-list').append(card);else anchor.after(card)}
const target=document.getElementById(hash),selected=sections.find(s=>s.id===hash||target&&s.contains(target))||sections[0];
if(selected.id==='ask-xian')ask?.open();
for(const s of sections){const hide=isEvents||isBoss||s!==selected;s.classList.toggle('desktop-page-hidden',hide);if(hide)s.style.setProperty('display','none','important');else s.style.removeProperty('display')}
events.classList.toggle('desktop-page-hidden',!isEvents);bossPage.classList.toggle('desktop-page-hidden',!isBoss);hero?.classList.toggle('desktop-page-hidden',isEvents||isBoss||selected.id!=='overview');
for(const a of document.querySelectorAll('.sidebar .nav>a,.desktop-menu-footer>a')){const active=isEvents?a.hash==='#event-timers':isBoss?a.hash==='#desktop-bosses':a.hash==='#'+selected.id;a.dataset.appActive=String(active);a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
for(const b of footer.querySelectorAll('button'))b.classList.toggle('desktop-native-active',b===syncButton&&selected===sync);window.scrollTo(0,0);window.dispatchEvent(new Event('resize'));if(selected===sync){send('app-sync');send('atlas-display-mode',{command:'read'})}if(selected===character)armory.open();else armory.close();atlas.open(selected.id);combat?.open(selected.id);
if(selected.id==='overview')window.XianWidgets?.refreshPins();
}
document.getElementById('hubSettingsDialog')?.addEventListener('close',route);
window.addEventListener('hashchange',route);nav.addEventListener('click',e=>{const link=e.target.closest('a');if(link&&link.hash===location.hash)route()});
footer.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.dataset.utility||b===syncButton)return;for(const a of document.querySelectorAll('.sidebar .nav>a,.desktop-menu-footer>a')){a.dataset.appActive='false';a.classList.remove('active');a.removeAttribute('aria-current')}for(const n of footer.querySelectorAll('button'))n.classList.toggle('desktop-native-active',n===b);if(b.id==='openSettings'){main.style.visibility='';send('dashboard')}});
bridge?.addEventListener('message',event=>{const m=event.data;if(m?.type==='merchant')window.XianMerchant?.accept(m.snapshot);else if(m?.type==='refresh')window.dispatchEvent(new Event('xian-merchant-open'));else if(m?.type==='sync-state'){

for(const n of sync.querySelectorAll('[data-sync]')){const v=m[n.dataset.sync],text=String(typeof v==='object'?v.text:v??'—');if(n.textContent!==text)n.textContent=text;n.dataset.mode=typeof v==='object'?v.mode:'info'}for(const n of sync.querySelectorAll('[data-ticket]')){const value=m.tickets?.[n.dataset.ticket]||'Waiting for login data',text=value.replace(/^(Nightmare|Daily Dungeon|Growth Dungeon|Ascension Trial)\s*[·:]\s*/i,'');if(n.textContent!==text)n.textContent=text;n.dataset.mode=/waiting|unknown|not verified/i.test(value)?'waiting':'info'}checkbox.checked=!!m.arcanaAuto;checkbox.disabled=!!m.preview;choose.disabled=!!m.preview;
}});
setInterval(()=>{if(!document.hidden&&(location.hash==='#app-sync'||document.querySelector('[data-pin-source^="app-"]')))send('app-sync')},1500);
bridge?.addEventListener('message',({data})=>{if(data?.type==='frame-mode')document.documentElement.toggleAttribute('data-frame-maximized',data.maximized===true);if(data?.type==='window-rest')document.documentElement.toggleAttribute('data-window-resting',data.resting===true)});
for(const [name,edge]of [['left',10],['bottom',15],['bottom-left',16]]){const grip=make('div','app-resize-edge app-resize-'+name);grip.setAttribute('aria-hidden','true');grip.onpointerdown=e=>{if(e.button===0){e.preventDefault();send('resize',{edge})}};document.body.append(grip)}
const clock=hero?.querySelector('.clock-card');if(clock){clock.querySelector('.clock-label').textContent='Local Time';clock.querySelector('.clock-note').textContent='Europe / Berlin Time'}
const clockSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';for(const label of hero?.querySelectorAll('.clock-label')||[])label.insertAdjacentHTML('afterbegin',clockSvg);
document.addEventListener('DOMContentLoaded',()=>{
const panel=make('article','settings-panel');const photos=make('article','settings-panel');
 photos.dataset.settingsKind='photos';
 photos.innerHTML='<div class="settings-panel-title"><span class="settings-panel-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m3 18 5-5 3 3 5-6 5 6"/></svg></span><div><h3>Photo library</h3><p>Choose photos for banners and widgets. Shared privately with linked phones.</p></div></div>';
 const library=make('button','btn','Open photo library');library.onclick=()=>window.XianPhotos.open();photos.append(library);
 document.querySelector('.hub-settings-grid')?.append(photos);
 panel.dataset.settingsKind='window';panel.innerHTML='<div class="settings-panel-title"><span class="settings-panel-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 8h18m-9 3v6m-3-3h6"/></svg></span><div><h3>App window</h3><p>Your last size and position are remembered on this device.</p></div></div>';const reset=make('button','btn','Reset Window Size');reset.onclick=()=>send('reset-window');panel.append(reset);document.querySelector('.hub-settings-grid')?.append(panel);
});
// Persist the four title-bar choices. A previously disabled telemetry switch stays disabled.
const meterKey='xian-title-meters-v1',storedMeters=localStorage.getItem(meterKey);
let meterMask=storedMeters!==null&&/^(?:[0-9]|1[0-5])$/.test(storedMeters)?Number(storedMeters):localStorage.getItem('xian-game-metrics')==='0'?0:3;
const styleKey='xian-meter-appearance-v1';
const boundaries=[['status','Game status → counters',16,2],['timing','FPS → MS',14,0],['groups','FPS / MS → CPU / GPU',18,0],['usage','CPU → GPU',14,0]];
const bounded=(v,min,max,initial)=>Number.isInteger(v)&&v>=min&&v<=max?v:initial;
let storedStyle;try{storedStyle=JSON.parse(localStorage.getItem(styleKey))}catch{}
const legacyScale=bounded(storedStyle?.scale,70,125,100);
const appearance={labelScale:bounded(storedStyle?.labelScale,70,125,legacyScale),valueScale:bounded(storedStyle?.valueScale,70,125,legacyScale),onlyInGame:storedStyle?.onlyInGame===true};
for(const [key,,space,line] of boundaries)appearance[key]={space:bounded(storedStyle?.[key]?.space,2,24,space),line:bounded(storedStyle?.[key]?.line,0,3,line)};
function sendMeters(extra={}){send('title-meters',{mask:meterMask,appearance,onlyInGame:appearance.onlyInGame,...extra})}
function saveMeterStyle(){localStorage.setItem(styleKey,JSON.stringify(appearance));sendMeters()}
sendMeters({test:false});
function buildMeterSettings(){
 const host=document.querySelector('.hub-settings-grid');if(!host||host.querySelector('[data-settings-kind="meters"]'))return;
 const panel=make('article','settings-panel');panel.dataset.settingsKind='meters';
 panel.innerHTML='<div class="settings-panel-title"><span class="settings-panel-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 12h5l3-7 4 14 3-7h5"/></svg></span><div><h3>Title bar counters</h3><p>Choose which AION 2 readings appear beside the game status.</p></div></div>';
 const grid=make('div','app-meter-options');
 for(const [bit,label,description] of [[1,'FPS','Rendered frames per second'],[2,'Ping (ms)','Round-trip time to the game server'],[4,'CPU usage','Game share of total CPU capacity'],[8,'GPU usage','Game usage on its busiest GPU engine']]){
   const row=make('label','app-meter-option'),input=make('input'),text=make('span');
   text.append(make('strong','',label),make('small','',description));input.type='checkbox';input.className='app-switch';input.checked=!!(meterMask&bit);input.setAttribute('aria-label',label);
   input.onchange=()=>{meterMask=input.checked?meterMask|bit:meterMask&~bit;localStorage.setItem(meterKey,String(meterMask));sendMeters()};
   row.append(text,input);grid.append(row);
 }
 const onlyRow=make('label','app-meter-option app-meter-running'),only=make('input');
 only.type='checkbox';only.className='app-switch';only.checked=appearance.onlyInGame;
 only.onchange=()=>{appearance.onlyInGame=only.checked;saveMeterStyle()};
 onlyRow.append(make('strong','','Only show counters while AION 2 is running'),only);
 const layout=make('details','app-meter-layout');layout.append(make('summary','','Size and spacing'));
 function range(label,min,max,step,value,unit,change){
   const wrap=make('label','app-meter-range'),input=make('input'),out=make('output');
   input.type='range';input.min=min;input.max=max;input.step=step;input.value=value;input.setAttribute('aria-label',label);
   out.textContent=value+unit;input.oninput=()=>{out.textContent=input.value+unit;change(Number(input.value));saveMeterStyle()};
   wrap.append(input,out);return wrap;
 }
 for(const [key,label] of [['valueScale','Counter value size'],['labelScale','Label size']]){
   const row=make('div','app-meter-size');
   row.append(make('strong','',label),range(label,70,125,5,appearance[key],'%',v=>appearance[key]=v));
   layout.append(row);
 }
 const table=make('div','app-meter-boundaries');
 for(const label of ['Between','Spacing','Divider'])table.append(make('small','app-meter-col',label));
 for(const [key,label] of boundaries){
   const select=make('select');select.setAttribute('aria-label',label+' divider');
   ['None','Short','Standard','Full height'].forEach((name,i)=>select.add(new Option(name,String(i))));
   select.value=appearance[key].line;select.onchange=()=>{appearance[key].line=Number(select.value);saveMeterStyle()};
   table.append(make('span','app-meter-pair',label),range(label+' spacing',2,24,1,appearance[key].space,' px',v=>appearance[key].space=v),select);
 }
 layout.append(table);
 let testing=false;
 const actions=make('div','app-meter-actions'),test=make('button','btn','Test counters'),status=make('small');
 test.type='button';status.setAttribute('role','status');
 function setTest(active){
   testing=active;test.textContent=testing?'Stop test':'Test counters';test.setAttribute('aria-pressed',String(active));
   const warning=document.documentElement.hasAttribute('data-eclipse-nav')?'Warnings':'Red';
   status.textContent=testing?'Simulated readings · 15 seconds':warning+' below 30 FPS or above 100 ms.';
 }
 const heading=panel.querySelector('h3'),description=panel.querySelector('p'),spacing=layout.querySelector('summary');
 const classicCopy=[heading.textContent,description.textContent,spacing.textContent];
 function meterCopy(){
   const eclipse=document.documentElement.hasAttribute('data-eclipse-nav');
   heading.textContent=eclipse?'PC Stats':classicCopy[0];
   description.textContent=eclipse?'Choose the AION 2 readings available on PC Stats and its pop-out.':classicCopy[1];
   spacing.textContent=eclipse?'Classic title bar · Size and spacing':classicCopy[2];
   setTest(testing);
 }
 window.addEventListener('xian-appearance',meterCopy);
 test.onclick=()=>{setTest(!testing);sendMeters({test:testing})};
 bridge?.addEventListener('message',({data})=>{if(data?.type==='meter-test-ended')setTest(false)});
 meterCopy();actions.append(test,status);panel.append(grid,onlyRow,layout,actions);host.append(panel);
}
if(document.readyState==='complete')buildMeterSettings();else document.addEventListener('DOMContentLoaded',buildMeterSettings,{once:true});
const steamPanel=document.querySelector('.steam-player-panel');
if(steamPanel){
 const host=steamPanel.closest('.server-card');host.querySelector('h3')?.after(steamPanel);
 const note=host.querySelector('#steamPlayerNote');
 const chart=document.createElementNS('http://www.w3.org/2000/svg','svg');chart.setAttribute('class','steam-trend');chart.setAttribute('role','img');chart.setAttribute('viewBox','0 0 300 40');chart.setAttribute('preserveAspectRatio','none');
 function drawTrend(data){
   const key='xian-steam-trend-v1',now=Date.now();let history=[];
   try{const saved=JSON.parse(localStorage.getItem(key));if(Array.isArray(saved))history=saved.filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[0]>=now-86400000&&p[0]<=now)}catch{}
   const at=Date.parse(data?.updatedAt),value=data?.currentPlayers;
   if(!data?.stale && Number.isFinite(value)&&Number.isFinite(at)&&at>=now-86400000&&at<=now+60000){
     history=history.filter(([t])=>Math.floor(t/300000)!==Math.floor(at/300000));history.push([at,value]);history.sort((a,b)=>a[0]-b[0]);
     try{localStorage.setItem(key,JSON.stringify(history.slice(-289)))}catch{}
   }
   if(history.length<2){chart.remove();return}
   const min=Math.min(...history.map(p=>p[1])),max=Math.max(...history.map(p=>p[1]));
   const points=history.map(([t,v])=>[2+296*(t-history[0][0])/(history.at(-1)[0]-history[0][0]),max===min?20:37-34*(v-min)/(max-min)].join(',')).join(' ');
   const line=document.createElementNS(chart.namespaceURI,'polyline');line.setAttribute('points',points);line.setAttribute('fill','none');line.setAttribute('stroke','currentColor');line.setAttribute('stroke-width','2');line.setAttribute('vector-effect','non-scaling-stroke');
   const desc='Worldwide Steam players sampled on this device · '+new Date(history[0][0]).toLocaleTimeString()+' – '+new Date(history.at(-1)[0]).toLocaleTimeString()+' · '+min.toLocaleString()+' to '+max.toLocaleString();
   chart.setAttribute('aria-label',desc);const tip=document.createElementNS(chart.namespaceURI,'title');tip.textContent=desc;chart.replaceChildren(tip,line);note?.before(chart);
 }
 drawTrend();window.addEventListener('xian-steam-sample',e=>drawTrend(e.detail));
}
// 1.43.8: the server card as one calm board: status, Steam players with a proper chart, and congestion as a meter.
(()=>{const card=null;if(!card)return;const $id=id=>document.getElementById(id);
 const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
 const svgNs='http://www.w3.org/2000/svg',svg=(tag,attrs)=>{const n=document.createElementNS(svgNs,tag);for(const [k,v] of Object.entries(attrs||{}))n.setAttribute(k,v);return n};
 const num=t=>{const v=Number(String(t||'').replace(/[^\d.]/g,''));return Number.isFinite(v)&&/\d/.test(String(t||''))?v:null};
 const board=node('div','app-server-board');
 const top=node('div','app-server-top'),ident=node('div','app-server-ident'),kicker=node('span','app-server-kicker'),name=node('b','app-server-name'),status=node('span','app-server-status');ident.append(kicker,name);top.append(ident,status);
 const stats=node('div','app-server-stats');const stat=(label,cls)=>{const box=node('div','app-server-stat '+cls),v=node('strong',undefined,'—'),l=node('small',undefined,label),sub=node('span','app-server-sub');box.append(l,v,sub);stats.append(box);return {v,sub}};
 const now=stat('Playing now','is-now'),peak=stat('24h peak','is-peak'),ever=stat('All-time peak','is-ever');
 const chartBox=node('div','app-server-chart'),chartMax=node('span','app-server-axis is-max'),chartMin=node('span','app-server-axis is-min'),chartFrom=node('span','app-server-axis is-from'),chartTo=node('span','app-server-axis is-to','Now'),dot=node('i','app-server-dot');
 const chart=svg('svg',{viewBox:'0 0 300 70',preserveAspectRatio:'none',role:'img'});chartBox.append(chart,dot,chartMax,chartMin,chartFrom,chartTo);
 const load=node('div','app-server-load'),loadHead=node('div','app-server-load-head'),loadLabel=node('span',undefined,'Server congestion'),loadValue=node('strong'),meter=node('div','app-server-meter'),meterFill=node('span'),loadNote=node('small','app-server-load-note');meter.append(meterFill);loadHead.append(loadLabel,loadValue);load.append(loadHead,meter,loadNote);
 const links=node('div','app-server-links');const link=(text,href,title)=>{const a=node('a',undefined,text);a.href=href;a.target='_blank';a.rel='noopener';a.title=title;links.append(a)};
 link('Live server status ↗',card.querySelector('a.inline-link')?.href||'https://aion2.gaming.tools/server-status','Open the live server status page');link('SteamDB charts ↗',card.querySelector('.steam-player-head a')?.href||'https://steamdb.info/app/3393110/charts/','Open Steam player charts');
 const note=node('small','app-server-note');
 board.append(top,stats,chartBox,note,load,links);card.append(board);card.classList.add('app-server-has-board');
 function drawChart(){let history=[];try{const saved=JSON.parse(localStorage.getItem('xian-steam-trend-v1'));if(Array.isArray(saved))history=saved.filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[0]>=Date.now()-86400000)}catch{}
  chartBox.hidden=history.length<2;if(history.length<2)return;
  const t0=history[0][0],t1=history.at(-1)[0],min=Math.min(...history.map(p=>p[1])),max=Math.max(...history.map(p=>p[1])),pad=(max-min)*.12||1,lo=min-pad,hi=max+pad;
  const xy=([t,v])=>[t1===t0?300:300*(t-t0)/(t1-t0),70-70*(v-lo)/(hi-lo)];const pts=history.map(xy);
  const line=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
  const defs=svg('defs'),grad=svg('linearGradient',{id:'appServerFill',x1:'0',y1:'0',x2:'0',y2:'1'});grad.append(svg('stop',{offset:'0','stop-color':'#7bb8ea','stop-opacity':'.28'}),svg('stop',{offset:'1','stop-color':'#7bb8ea','stop-opacity':'0'}));defs.append(grad);
  const area=svg('path',{d:line+' L300 70 L0 70 Z',fill:'url(#appServerFill)'}),stroke=svg('path',{d:line,fill:'none',stroke:'#7bb8ea','stroke-width':'1.8','vector-effect':'non-scaling-stroke','stroke-linejoin':'round'});
  const desc='Steam players sampled on this device · '+min.toLocaleString('en-US')+' to '+max.toLocaleString('en-US');chart.setAttribute('aria-label',desc);const tip=svg('title');tip.textContent=desc;chart.replaceChildren(tip,defs,area,stroke);
  const last=pts.at(-1);dot.style.left=(last[0]/3)+'%';dot.style.top='calc(16px + '+(last[1]/70).toFixed(4)+' * (100% - 34px))';
  chartMax.textContent=max.toLocaleString('en-US');chartMin.textContent=min.toLocaleString('en-US');const hours=(t1-t0)/3600000;chartFrom.textContent=hours>=1?Math.round(hours)+'h ago':Math.max(1,Math.round(hours*60))+' min ago'}
 let last='';function render(){const badge=$id('bakarmaStatusBadge'),pop=$id('bakarmaPopulation')?.textContent.trim()||'',snap=$id('bakarmaSnapshotNote')?.textContent.trim()||'';
  const vals=[card.querySelector('.world-kicker')?.textContent,card.querySelector('h3')?.textContent,badge?.textContent,badge?.className,$id('steamCurrentPlayers')?.textContent,$id('steamPeak24h')?.textContent,$id('steamAllTimePeak')?.textContent,pop,snap,$id('steamPlayerNote')?.textContent];const sig=JSON.stringify(vals);if(sig!==last){last=sig;
  // The text editor owns the two captions once bound. A player-count update
  // must not replace its spans or undo a custom caption.
  if(!kicker.dataset.appTextKey)kicker.textContent=(vals[0]||'').trim();
  if(!name.dataset.appTextKey)name.textContent=(vals[1]||'').trim();
  const st=(vals[2]||'').trim()||'Unknown';status.textContent=st;status.dataset.state=/online/i.test(st)?'online':/maint|offline|down/i.test(st)?'down':'other';const tone={online:['#6fd39a','#6fd39a40','#6fd39a12'],down:['#e58f97','#e58f9740','#e58f9712'],other:['#bdbdbd','#3a3a3a','#222222']}[status.dataset.state];status.style.setProperty('color',tone[0],'important');status.style.setProperty('border-color',tone[1],'important');status.style.setProperty('background',tone[2],'important');
  const n=num(vals[4]),p=num(vals[5]);now.v.textContent=(vals[4]||'—').trim();peak.v.textContent=(vals[5]||'—').trim();ever.v.textContent=(vals[6]||'—').trim();
  now.sub.textContent=n!=null&&p?Math.round(n/p*100)+'% of 24h peak':'';peak.sub.textContent='';ever.sub.textContent='Tracked';ever.v.parentElement.hidden=num(vals[6])==null;
  const pct=num(pop);loadValue.textContent=pct!=null?pct+'%':'—';meterFill.style.width=(pct!=null?Math.max(2,Math.min(100,pct)):0)+'%';meter.dataset.level=pct==null?'':pct>=80?'high':pct>=50?'mid':'low';
  const parts=snap.split(' · ');loadNote.textContent='Public snapshot'+(parts[1]?' · '+parts[1]:'')+' · how busy the server is, not a player count';
  note.textContent=(vals[9]||'').trim()}}
 let timer=0;const later=()=>{clearTimeout(timer);timer=setTimeout(render,120)};new MutationObserver(rs=>{if(rs.some(r=>!(r.target.nodeType===1?r.target:r.target.parentElement)?.closest('.app-server-board')))later()}).observe(card,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class']});
 window.addEventListener('xian-steam-sample',()=>setTimeout(drawChart,50));render();drawChart()})();
// 1.43.9: Charged Energy reads white until it is full; Odyle Energy shows its next tick on click.
(()=>{const charged=document.getElementById('overviewCharged');if(charged){const card=charged.closest('.card');const check=()=>{const text=charged.textContent,m=text.replace(/,/g,'').match(/(\d+)\s*\/\s*(\d+)/);card?.classList.toggle('app-energy-full',!!m&&Number(m[2])>0&&Number(m[1])>=Number(m[2]));
  // The maximum keeps its blue; the current amount and the slash are white.
  const parts=text.match(/^(.*?\/\s*)(\S.*)$/);if(parts&&!charged.querySelector('.app-energy-max')){const max=document.createElement('span');max.className='app-energy-max';max.textContent=parts[2];charged.replaceChildren(document.createTextNode(parts[1]),max)}};new MutationObserver(check).observe(charged,{childList:true,characterData:true,subtree:true});check()}
 // Home shortcuts use the checklist route so it always selects the main character.
 const editing=()=>document.documentElement.classList.contains('dashboard-editing');
 for(const card of document.querySelectorAll('#overview .quick-track-card')){
  card.href='#checklist';card.classList.add('app-home-action');
  card.addEventListener('click',e=>{if(editing())e.preventDefault()});
 }
 for(const id of ['charged-energy','home-cube-keys','home-shugo-keys']){
  const card=document.querySelector('#overview [data-layout-item="'+id+'"].card');if(!card)continue;
  card.classList.add('app-home-action');card.tabIndex=0;card.setAttribute('role','link');
  card.addEventListener('click',e=>{
   if(!editing()&&!e.target.closest('button,a,input,select,label,[data-editor-ui]'))location.hash='checklist';
  });
  card.addEventListener('keydown',e=>{
   if(e.target===card&&!editing()&&!e.repeat&&e.key==='Enter'){e.preventDefault();location.hash='checklist'}
  });
 }
})();
const eventHeading=document.querySelector('#event-timers h3');if(eventHeading&&!eventHeading.querySelector('img')){const icon=make('img','app-event-title-icon');icon.src='assets/xian-hourglass.svg';icon.alt='';eventHeading.prepend(icon)}
const seasonLabel=document.querySelector('[data-layout-item="season-countdown"] .stat-label');if(seasonLabel){const info=seasonLabel.querySelector('.info-tip');if(info){seasonLabel.title=info.title;info.remove()}const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('class','app-season-icon');icon.setAttribute('aria-hidden','true');icon.innerHTML='<path d="M8 3h8m-8 18h8M8 3v4l4 5-4 5v4m8-18v4l-4 5 4 5v4M8 7h8M8 17h8"/>';seasonLabel.prepend(icon)}
// Keep the filter buttons together, independently movable from the feed toolbar.
const newsFilters=document.querySelector('.news-filter-row');if(newsFilters)newsFilters.dataset.rowKey='news-filters';
for(const [imageId,titleSelector]of [['homeGatherIcon','#homeGatherName'],['dailyFarmIcon','#dailyFarmTitle']]){const img=document.getElementById(imageId),title=document.querySelector(titleSelector);if(!img||!title)continue;const heading=make('div','app-gather-heading');title.before(heading);heading.append(img,title)}
const gatherSizeObserver=new ResizeObserver(entries=>{for(const entry of entries)entry.target.classList.toggle('app-gather-compact',entry.contentRect.width<650)});for(const n of document.querySelectorAll('.home-gather-recommendation'))gatherSizeObserver.observe(n);
// 1.43.7: Home shows the three best gathering routes side by side, read from the Gathering & Market picks.
// 1.44.0: the same board also leads the Gathering & Market page.
function gatherPicksBoard(card,onMarket){return;
 const ranks=[['dailyFarmTopAlternative','dailyFarmTopQuick','1st pick'],['dailyFarmAlternative','dailyFarmAlt','2nd pick'],['dailyFarmThirdAlternative','dailyFarmThird','3rd pick']];
 const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
 const amount=t=>{const m=String(t||'').replace(/,/g,'').match(/([\d.]+)\s*([KMB])?/i);if(!m)return 0;return Number(m[1])*({K:1e3,M:1e6,B:1e9}[(m[2]||'').toUpperCase()]||1)};
 const short=n=>n>=1e9?(n/1e9).toFixed(2).replace(/\.?0+$/,'')+'B':n>=1e6?(n/1e6).toFixed(2).replace(/\.?0+$/,'')+'M':n>=1e3?(n/1e3).toFixed(1).replace(/\.0$/,'')+'K':String(Math.round(n));
 const board=node('div','app-gather-board');const head=node('div','app-gather-board-head');const title=node('span','app-gather-board-title',"Today's gathering picks");const meta=node('span','app-gather-board-meta');head.append(title,meta);
 const grid=node('div','app-gather-board-grid');board.append(head,grid);card.append(board);card.classList.add('app-gather-has-board');
 let last='';
 function read(){const picks=[];for(const [btn,pre,label] of ranks){const b=document.getElementById(btn),name=document.getElementById(pre+'Name')?.textContent.trim()||'';if(!b||b.hidden||!name||name==='—'||/^No /.test(name))continue;
   const value=document.getElementById(pre+'Value')?.textContent.trim()||'';picks.push({label,name,value:value.replace(/\s*\/\s*1,000$/,''),grey:(document.getElementById(pre+'Grey')?.textContent||'').replace(/^Common\s*·\s*/,'').replace(/\s*each$/,''),icon:document.getElementById(pre+'Icon')?.src||'',family:b.dataset.mapSelect||''})}
  if(!picks.length){const name=document.getElementById('homeGatherName')?.textContent.trim();if(name)picks.push({label:'1st pick',name,value:document.getElementById('homeGatherValue')?.textContent.trim()||'—',grey:'',icon:document.getElementById('homeGatherIcon')?.src||'',family:document.getElementById('homeGatherMap')?.dataset.mapSelect||'',waiting:true})}
  return picks}
 function render(){const picks=read(),blurb=document.getElementById('homeGatherBlurb')?.textContent.trim()||'';const sig=JSON.stringify([picks,blurb]);if(sig===last)return;last=sig;
  meta.textContent='1,000 attempts'+(blurb?' · '+blurb.replace(/\.$/,''):'');const top=amount(picks[0]?.value);grid.replaceChildren();
  picks.forEach((p,i)=>{const tile=node('a','app-gather-pick'+(i===0?' is-top':''));tile.href='#gatherMapCard';if(p.family)tile.dataset.mapSelect=p.family;tile.title='Show '+p.name+' on the map';
   tile.addEventListener('click',e=>{if(document.documentElement.classList.contains('dashboard-editing')){e.preventDefault();e.stopImmediatePropagation();return}if(onMarket)return;setTimeout(()=>{location.hash='#market';setTimeout(()=>document.getElementById('gatherMapCard')?.scrollIntoView({block:'start'}),350)},0)},true);
   const badge=node('span','app-gather-rank',p.label);const ident=node('div','app-gather-ident');const img=node('img');img.src=p.icon;img.alt='';img.loading='lazy';ident.append(img,node('b','app-gather-name',p.name));
   const val=node('div','app-gather-value');val.append(node('strong',undefined,p.value||'—'),node('small',undefined,'Kinah net per 1,000 gathers'));
   const v=amount(p.value),bar=node('div','app-gather-bar');const fill=node('span');fill.style.width=(top&&v?Math.max(4,Math.min(100,v/top*100)):0)+'%';bar.append(fill);
   const foot=node('div','app-gather-foot');const price=node('span','app-gather-price');if(p.grey&&p.grey!=='—'){price.append(node('span','grade-common','Common'),document.createTextNode(' '+p.grey+' each'))}else price.textContent=p.waiting?'Waiting for prices':'';
   const diff=i>0&&top&&v?node('span','app-gather-diff','−'+short(top-v)+' vs 1st'):node('span','app-gather-map','Show on map ↗');foot.append(price,diff);
   tile.append(badge,ident,val,bar,foot);grid.append(tile)});
  grid.dataset.count=String(picks.length)}
 let timer=0;const later=()=>{clearTimeout(timer);timer=setTimeout(render,120)};
 const watch=new MutationObserver(later);for(const n of [...['dailyFarmTopAlternative','dailyFarmAlternative','dailyFarmThirdAlternative','homeGatherRecommendation'].map(id=>document.getElementById(id)),card])if(n)watch.observe(n,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden','src','data-map-select']});
 render()}
gatherPicksBoard(document.getElementById('homeGatherRecommendation'),false);
gatherPicksBoard(document.getElementById('dailyFarmRecommendation'),true);
{const hero=null;if(hero&&!hero.dataset.defaultColumns){hero.dataset.defaultColumns='1';setTimeout(()=>dispatchEvent(new Event('resize')),0)}}
// Native secure controls are sibling windows above WebView. Temporarily hide them
// while ANY web dialog is open, then restore that same native page on close.
let modalState=false;function reportModal(){const open=!!document.querySelector('dialog[open],.ecn-picker:not([hidden]),.dc-alt-sheet');if(open!==modalState){modalState=open;send('modal',{open})}}
window.addEventListener('xian-picker-change',reportModal);
new MutationObserver(reportModal).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
let surfacePointer=null,surfaceFrame=0,surfacePosition;
const surfaceMessage=(phase,e)=>send('surface-drag',{phase,x:Math.round(e.screenX),y:Math.round(e.screenY)});
document.addEventListener('pointerdown',e=>{
 if(e.button!==0||document.documentElement.classList.contains('dashboard-editing')||document.querySelector('dialog[open]'))return;
 const n=e.target;if(!(n instanceof Element)||n.closest('button,a,input,select,textarea,label,summary,[contenteditable],canvas,.leaflet-container,.aion-map-canvas,.news-item,.alert-toast,.merchant-popup,[data-editor-ui],h1,h2,h3,p,span,b,strong,small,svg,img,table,figure'))return;
 if(n.matches('.app,.sidebar,.nav,main,.hero,.hero-copy,.card,.app-widget-row')){e.preventDefault();surfacePointer=e.pointerId;n.setPointerCapture(e.pointerId);surfaceMessage('start',e)}
});
document.addEventListener('pointermove',e=>{if(e.pointerId!==surfacePointer)return;surfacePosition=e;if(!surfaceFrame)surfaceFrame=requestAnimationFrame(()=>{surfaceFrame=0;if(surfacePointer!==null)surfaceMessage('move',surfacePosition)})});
function endSurface(e){if(e.pointerId!==surfacePointer)return;cancelAnimationFrame(surfaceFrame);surfaceFrame=0;surfaceMessage(e.type==='pointerup'?'end':'cancel',e);surfacePointer=null}
document.addEventListener('pointerup',endSurface);document.addEventListener('pointercancel',endSurface);document.addEventListener('lostpointercapture',endSurface);
const appGlyphIcons={"↻":"<path d=\"M21 12a9 9 0 1 1-3-6.7L21 8\"/><path d=\"M21 3v5h-5\"/>","☷":"<path d=\"M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6\"/>","◷":"<path d=\"M3 12a9 9 0 1 0 3-6.7L3 8\"/><path d=\"M3 3v5h5M12 7v5l3 2\"/>","⛶":"<path d=\"M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3\"/>","✕":"<path d=\"M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3\"/>","↗":"<path d=\"M7 17 17 7M8 7h9v9\"/>"};
function glyphIcons(){for(const b of document.querySelectorAll('.btn,.icon-button,.app-changelog-button')){if(b.closest('.cm-page'))continue;for(const n of [...b.childNodes]){if(n.nodeType!==3)continue;const m=/^(\s*)([↻☷◷⛶✕↗])(\s*)/.exec(n.nodeValue)||/(\s*)([↻☷◷⛶✕↗])(\s*)$/.exec(n.nodeValue);if(!m)continue;const g=m[2];if(g==='✕'&&!b.matches('.map-expand-button'))continue;const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','app-ico');svg.innerHTML=appGlyphIcons[g];const lead=m.index===0&&n.nodeValue.trimStart().startsWith(g);n.nodeValue=n.nodeValue.replace(m[0],lead?'':' ').trim();if(lead)b.insertBefore(svg,n);else n.after(svg);if(!n.nodeValue)n.remove();b.classList.add('has-app-ico');if(!b.textContent.trim()&&!b.getAttribute('aria-label')){const t=b.title||({'◷':'Changelog','⛶':'Expand map','✕':'Collapse map'})[g];if(t)b.setAttribute('aria-label',t)}}}}
function polish(){glyphIcons();for(const b of document.querySelectorAll('.rr-close,.settings-close,.editor-modal-close,.merchant-popup-close,dialog header button[aria-label^="Close"],.merchant-drag-handle button[aria-label^="Close"]')){if(b.classList.contains('app-x'))continue;b.classList.add('app-x');if(!b.querySelector('svg'))b.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg>'}for(const b of document.querySelectorAll('.alert-toast-close,button[aria-label="Close announcement"],.merchant-popup-close'))if(!b.querySelector('svg'))b.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg>';for(const p of document.querySelectorAll('.news-item>p')){const text=window.XianAppNews?window.XianAppNews.summary(p.textContent):p.textContent;if(p.textContent!==text)p.textContent=text}for(const article of document.querySelectorAll('.news-item')){if(article.dataset.appReadable)continue;article.dataset.appReadable='true';article.tabIndex=0;article.addEventListener('click',e=>{if(!e.target.closest('button,a,input,[data-editor-ui]')&&!document.documentElement.classList.contains('dashboard-editing'))article.querySelector('[data-news-open]')?.click()});article.addEventListener('keydown',e=>{if(e.target===article&&(e.key==='Enter'||e.key===' ')){e.preventDefault();article.querySelector('[data-news-open]')?.click()}})}for(const row of document.querySelectorAll('[data-boss-row]')){const status=row.querySelector('.boss-spawn-state');const fromMap=status?.textContent==='MAP READING'||row.title?.startsWith('Map reading');row.classList.toggle('app-map-reading',!!fromMap);if(fromMap&&status)status.hidden=true}
for(const img of document.querySelectorAll('.alert-toast-icon')){const title=img.closest('.alert-toast')?.querySelector('.alert-toast-copy b')?.textContent;const boss=[...document.querySelectorAll('.boss-spawn-name b')].some(n=>n.textContent===title);img.classList.toggle('app-boss-icon',boss)} }
let pending;new MutationObserver(()=>{clearTimeout(pending);pending=setTimeout(polish,80)}).observe(document.body,{childList:true,subtree:true,characterData:true});polish();route();
})();

/* Home timers, phone style on the desktop: every field boss shows its own portrait, and the open
   event and the next start within the hour (plus any start a few minutes after it) get a soft blue progress bar (no "Up next" label). */
(()=>{'use strict';
 if(!document.documentElement.hasAttribute('data-desktop-app')&&!new URLSearchParams(location.search).has('desktop'))return;
 if(document.documentElement.hasAttribute('data-mobile-app')||window.XianMobileBridge)return;
 let icons=null;
 fetch('assets/bosses/catalog.json').then(r=>r.ok?r.json():null).then(c=>{if(c?.schema===1&&Array.isArray(c.bosses)){icons=new Map(c.bosses.filter(b=>typeof b.icon==='string'&&/^assets\/bosses\/[a-z0-9-]+\.webp$/.test(b.icon)).map(b=>[String(b.name).toLowerCase(),b.icon]));tick()}}).catch(()=>{});
 const TOGETHER=300; // a second bar only for a start within 5 minutes of the next one (Gartua and Lagta, say)
 const seconds=t=>{const p=String(t||'').trim().split(':').map(Number);return p.length>1&&p.every(Number.isFinite)?p.reduce((a,b)=>a*60+b,0):null};
 function mark(rows,timeOf,liveOf){
  let next=null,best=Infinity;
  for(const r of rows){const s=seconds(timeOf(r));if(!liveOf(r)&&s!=null&&s<best){best=s;next=r}}
  for(const r of rows){
   let p=null;
   if(liveOf(r)){const v=parseFloat(r.style.getPropertyValue('--event-progress'));p=Number.isFinite(v)?v:100}
   else{const s=seconds(timeOf(r));if(s!=null&&s<3600&&s-best<=TOGETHER)p=Math.max(4,(1-s/3600)*100)}
   r.classList.toggle('xh-progress',p!=null);r.classList.toggle('xh-live',liveOf(r));r.classList.toggle('xh-next',r===next);
   if(p!=null)r.style.setProperty('--xh-progress',Math.round(p)+'%');else r.style.removeProperty('--xh-progress');
  }
 }
 function tick(){
  const home=document.getElementById('overview');if(!home)return;
  const bosses=[...home.querySelectorAll('.boss-spawn-row')];
  if(icons)for(const r of bosses){const img=r.querySelector('.boss-icon-frame img'),name=r.querySelector('.boss-spawn-name b')?.textContent.trim().toLowerCase(),src=name&&icons.get(name);if(img&&src&&img.getAttribute('src')!==src){img.src=src;img.alt=''}r.classList.toggle('xh-portrait',!!src)}
  mark(bosses,r=>r.querySelector('.boss-spawn-countdown')?.textContent,r=>r.classList.contains('spawn-now'));
  mark([...home.querySelectorAll('.event-timer-card .home-event-row')],r=>r.querySelector('.event-timer-stack b')?.textContent,r=>r.classList.contains('join-now')||r.classList.contains('shop-live'));
 }
 // A bell you click gives a short ring once it is on (rows can be rebuilt, so find it again by id).
 document.addEventListener('click',e=>{const b=e.target.closest?.('.event-bell-toggle');if(!b)return;const id=b.dataset.alertId;const all=()=>id?[...document.querySelectorAll('.event-bell-toggle[data-alert-id="'+CSS.escape(id)+'"]')]:[b];for(const x of all())x.classList.add('xh-ring');setTimeout(()=>{for(const x of all())x.classList.remove('xh-ring')},900)});
 setInterval(tick,1000);document.addEventListener('DOMContentLoaded',tick);tick();
})();

/* Daeva Assistant: the model sits in the message box, like the phone app. A click opens a small
   list with what each model is good at; the choice goes through the existing model select. */
(()=>{'use strict';
 if(!document.documentElement.hasAttribute('data-desktop-app')&&!new URLSearchParams(location.search).has('desktop'))return;
 if(document.documentElement.hasAttribute('data-mobile-app')||window.XianMobileBridge)return;
 const NOTES={'claude-opus-5-5':'Smartest. Best for builds, plans and tricky questions.','claude-sonnet-5-5':'Balanced. Quick and clever for most questions.','claude-haiku-5-5':'Cheapest. Fastest for short, simple questions.'};
 const name=t=>String(t).replace(/^Claude\s+/,'').replace(/\s*·.*$/,'');
 const fallback=t=>{const m=String(t).match(/·\s*(.+)$/);return m?m[1].charAt(0).toUpperCase()+m[1].slice(1)+'.':''};
 const mk=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
 function setup(){
  const page=document.getElementById('ask-xian'),pick=page?.querySelector('.ask-model select'),attach=page?.querySelector('.ask-compose .ask-attach'),badge=page?.querySelector('.ask-model-badge');
  if(!pick||!attach||page.dataset.xmModel)return false;
  page.dataset.xmModel='1';
  const wrap=mk('div','xm-model'),btn=mk('button','xm-model-btn'),pop=mk('div','xm-model-pop');
  btn.type='button';btn.setAttribute('aria-haspopup','true');btn.setAttribute('aria-expanded','false');btn.title='Choose a Claude model';pop.hidden=true;pop.setAttribute('role','menu');
  wrap.append(btn,pop);attach.after(wrap);
  const label=mk('span','xm-model-name');btn.append(label);btn.insertAdjacentHTML('beforeend','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>');
  const open=v=>{pop.hidden=!v;btn.setAttribute('aria-expanded',String(v));wrap.classList.toggle('open',v)};
  btn.onclick=()=>open(pop.hidden);
  document.addEventListener('pointerdown',e=>{if(!pop.hidden&&!wrap.contains(e.target))open(false)},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden){open(false);btn.focus()}});
  let sig='';
  const copy=()=>{
   const s=[...pick.options].map(o=>o.value+o.text).join('|')+'#'+pick.value+'#'+(badge?.hidden?0:1);if(s===sig)return;sig=s;
   const cur=pick.selectedOptions[0];label.textContent=cur?name(cur.text):'';
   wrap.hidden=!pick.options.length||(badge&&badge.hidden);
   pop.replaceChildren(...[...pick.options].map(o=>{
    const row=mk('button','xm-model-row');row.type='button';row.setAttribute('role','menuitemradio');row.setAttribute('aria-checked',String(o.value===pick.value));
    const txt=mk('span','xm-model-text');txt.append(mk('strong','',name(o.text)));const n=NOTES[o.value]||fallback(o.text);if(n)txt.append(mk('small','',n));
    row.append(txt);row.insertAdjacentHTML('beforeend','<svg class="xm-model-check" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>');
    row.onclick=()=>{pick.value=o.value;pick.dispatchEvent(new Event('change',{bubbles:true}));open(false);sig='';copy();page.querySelector('.ask-compose textarea')?.focus()};
    return row}));
  };
  new MutationObserver(copy).observe(pick,{childList:true,subtree:true,attributes:true});
  if(badge)new MutationObserver(copy).observe(badge,{attributes:true,childList:true});
  setInterval(()=>{if(page.offsetParent)copy()},1500);copy();
  return true;
 }
 if(!setup()){const t=setInterval(()=>{if(setup())clearInterval(t)},700)}
})();

/* Menu: one blue bar marks the open page and glides to the next one you pick. */
(()=>{'use strict';
 if(!document.documentElement.hasAttribute('data-desktop-app')&&!new URLSearchParams(location.search).has('desktop'))return;
 if(document.documentElement.hasAttribute('data-mobile-app')||window.XianMobileBridge)return;
 let marker=null,last='',glide=0,pending=null;
 function place(instant){
  const side=document.querySelector('body .app .sidebar');if(!side)return;
  if(!marker||marker.parentElement!==side){marker=document.createElement('span');marker.className='xm-nav-marker instant';marker.setAttribute('aria-hidden','true');side.append(marker);instant=true}
  const active=side.querySelector(':is(.nav>a,.desktop-menu-footer>a)[data-app-active="true"]');
  // The page you just clicked leads, so the bar starts moving before the page has switched.
  // The menu can be rebuilt on a click, so the clicked page is remembered by its link, not the element.
  const want=pending&&[...side.querySelectorAll(':is(.nav>a,.desktop-menu-footer>a)')].find(x=>x.getAttribute('href')===pending&&x.offsetParent);
  if(pending&&(!want||want===active||performance.now()-glide>1500))pending=null;
  const a=pending?want:active;
  if(!a||!a.offsetParent){marker.classList.remove('on');last='';return}
  const s=side.getBoundingClientRect(),r=a.getBoundingClientRect();
  // Overlay coordinates start inside the sidebar border. Keep scrolling items
  // clipped to the navigation list so the highlight never covers the logo or footer.
  const top=Math.round(r.top-s.top-side.clientTop+side.scrollTop),h=Math.round(r.height);
  const nav=a.closest('.nav')?.getBoundingClientRect();
  const cutTop=nav?Math.max(0,nav.top-r.top):0,cutBottom=nav?Math.max(0,r.bottom-nav.bottom):0;
  const key=[top,h,r.width,cutTop,cutBottom].join(':');
  if(key===last)return;last=key;
  marker.style.setProperty('--xm-width',r.width+'px');
  marker.style.clipPath=cutTop||cutBottom?'inset('+cutTop+'px 0 '+cutBottom+'px 0)':'none';
  if(instant)marker.classList.add('instant');
  if(!instant)glide=performance.now();marker.style.transform='translateY('+top+'px)';marker.style.height=h+'px';marker.classList.add('on');
  if(instant)requestAnimationFrame(()=>requestAnimationFrame(()=>marker.classList.remove('instant')));
 }
 let scheduled=false;
 const soon=()=>{
  if(scheduled)return;
  scheduled=true;requestAnimationFrame(()=>{scheduled=false;place(false)});
 };
 addEventListener('hashchange',()=>{glide=performance.now();soon()});addEventListener('resize',()=>place(performance.now()-glide>500));
 document.addEventListener('click',e=>{if(e.target.closest('.sidebar')){glide=performance.now();pending=e.target.closest('.sidebar :is(.nav>a,.desktop-menu-footer>a)')?.getAttribute('href')||null;setTimeout(soon,30)}},true);
 // A scroll right after a click (the menu scrolling the new page into view) must not cut the glide short.
 document.addEventListener('scroll',e=>{if(e.target.closest?.('.sidebar'))place(performance.now()-glide>500)},true);
 new MutationObserver(records=>{
  if(records.some(({target})=>target===document.documentElement||target===document.body||target!==marker&&target.closest('.sidebar')))soon();
 }).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['data-app-active','data-menu-density','class']});
 setInterval(()=>{if(!document.hidden)place(false)},1000);place(true);
})();

/* Character page, the phone app's look on the desktop: a top row with a character picker (main and
   alts, each with class icon and level), the profile time and the page buttons; Item Level with its
   icon; Arcana cards with their effects and set bonuses; skills showing where each level comes from;
   blue attribute numbers. An alt opens on the same page with its own banner and portrait, so the
   Alts tab is gone. Ported from the phone code (mobile-pages.js); class names use dc-. */
(()=>{'use strict';
 if(!document.documentElement.hasAttribute('data-desktop-app')&&!new URLSearchParams(location.search).has('desktop'))return;
 if(document.documentElement.hasAttribute('data-mobile-app')||window.XianMobileBridge)return;
 const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
 const later=fn=>{let t;return()=>{clearTimeout(t);t=setTimeout(fn,60)}};
 // Details next to the tile: right of it when there is room, else left; kept inside the window.
 function placeTip(tip,anchor){
  const r=anchor.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight,gap=10;
  let x=r.right+gap;if(x+w>innerWidth-8)x=Math.max(8,r.left-gap-w);
  const y=Math.min(Math.max(8,r.top),Math.max(8,innerHeight-h-8));
  tip.style.left=x+'px';tip.style.top=y+'px';
 }
 const armIcon=u=>u?'armory-image?url='+encodeURIComponent(u):'';
 const fmtPct=n=>(Math.round(n*10)/10).toString();
 // What a number of divine points gives, from the character's own stat line (each point is the same share).
 function divineEffect(cur,statName,points){
  const st=cur.stats.find(x=>x.name===statName);if(!st||!st.value)return '';
  return (st.statSecondList||[]).map(t=>{const m=t.match(/^(.*?)\s*([+-])\s*([\d.]+)%$/);return m?m[1]+' '+m[2]+fmtPct(Number(m[3])/st.value*points)+'%':''}).filter(Boolean).join(' · ');
 }
 function renderArcana(section,data){
  const cur=data.cur,cards=cur.gear.filter(x=>x.slotPos>=41).sort((a,b)=>a.slotPos-b.slotPos);
  const box=el('div','dc-arcana');box.dataset.at=cur.at;box.style.setProperty('--arc-green','#5fd39a');const sets=new Map();
  for(const x of cards){
   const d=data.detail('item',x),card=el('article','dc-arc');card.dataset.grade=(x.grade||'').toLowerCase();
   const head=el('header','dc-arc-head'),art=el('span','dc-arc-art'),pic=el('img');pic.alt='';pic.src=armIcon(x.icon);art.append(pic);
   if(x.enchantLevel)art.append(el('b','dc-arc-plus','+'+x.enchantLevel));
   const t=el('div');t.append(el('strong','',x.name),el('small','',(x.slotPosName||'').replace(/^Arcana(\d)$/,'Arcana $1')+' · '+(x.grade||'')));head.append(art,t);card.append(head);
   if(!d){card.append(el('p','dc-arc-empty',data.waiting?'Reading card details…':'Details unavailable right now.'));box.append(card);continue}
   card.append(el('h4','','Equipped effect'));
   for(const m of d.mainStats||[]){
    const pts=Number(m.value||0)+Number(m.extra||0),row=el('div','dc-arc-row');
    const name=el('span','dc-arc-stat',m.name.replace(' [',' · ').replace(']',''));row.append(name,el('b','',String(pts)));card.append(row);
    const eff=divineEffect(cur,m.name,pts);if(eff)card.append(el('small','dc-arc-note',eff));
   }
   for(const k of d.subSkills||[]){const row=el('div','dc-arc-row dc-arc-skill'),i=el('img');i.alt='';i.src=armIcon(k.icon);row.append(i,el('span','',k.name),el('b','','Lv. +'+k.level));card.append(row)}
   if(d.set?.id&&!sets.has(d.set.id))sets.set(d.set.id,d.set);
   box.append(card);
  }
  if(cards.length&&!cards.some(x=>+x.slotPos===46)){
   const card=el('article','dc-arc dc-arc-open'),head=el('header','dc-arc-head'),t=el('div');
   t.append(el('strong','','Scales'),el('small','','Arcana 6 · Not on profile'));head.append(el('span','dc-arc-art'),t);card.append(head);box.append(card);
  }
  if(data.waiting)box.classList.add('waiting');
  if(sets.size){
   box.append(el('h3','dc-arc-title','Set effects'));
   for(const set of sets.values()){
    const s=el('div','dc-set'),head=el('div','dc-set-head');head.append(el('strong','',set.name),el('span','',set.equippedCount+' / '+(set.items?.length||0)+' equipped'));s.append(head);
    for(const b of set.bonuses||[]){const row=el('div','dc-set-bonus'+(set.equippedCount>=b.degree?' on':''));row.append(el('i','',String(b.degree)),el('span','',(b.descriptions||[]).join(' · ')));s.append(row)}
    const mem=el('div','dc-set-members');for(const it of set.items||[])mem.append(el('span',it.equipped?'on':'',it.name));s.append(mem);
    box.append(s);
   }
  }
  const old=$(':scope>.dc-arcana',section);if(old)old.replaceWith(box);else section.append(box);
 }
 window.XianArcanaCards=renderArcana;
 // Overview: order, names, sorted divine stats and the richer Arcana and Skills.
 function tidyCharacterOverview(page){
  for(const b of $$('.arm-divine .arm-stat',page)){const v=Number($('strong',b)?.textContent)||0;const o=String(-v);if(b.style.order!==o)b.style.order=o}
  const arc=$('#arm-overview-arcana',page);
  if(arc&&!arc.dataset.loading&&!$('.dc-arcana',arc)){
   arc.dataset.loading='1';
   window.XianArmoryPage.loadout().then(data=>{
    if(data&&arc.isConnected){renderArcana(arc,data);arc.classList.add('dc-rich')}
   }).finally(()=>{delete arc.dataset.loading});
  }
 }
 // Banner picker: thumbnails of the pictures in the app, plus your own photo.
 function bannerGallery(){
  const dlg=$('dialog.hero-image-dialog[open]'),file=dlg&&$('input[type=file][aria-label="Choose character image"]',dlg);
  if(!file||$('.dc-banner-gallery',dlg))return;
  const wrap=el('div','dc-banner-gallery'),strip=el('div','dc-banner-thumbs');wrap.append(el('h4','','Choose a picture'),strip);
  const pick=async(src,b)=>{b.classList.add('loading');try{const blob=await(await fetch(src)).blob();const type=/^image\/(png|jpeg|webp|avif)$/.test(blob.type)?blob.type:'image/png';
    const dt=new DataTransfer();dt.items.add(new File([blob],'banner.'+type.split('/')[1],{type}));file.files=dt.files;file.dispatchEvent(new Event('change',{bubbles:true}));
    $$('.dc-banner-thumb',strip).forEach(x=>x.classList.toggle('active',x===b))}catch{}finally{b.classList.remove('loading')}};
  const thumb=(src,label)=>{const b=el('button','dc-banner-thumb');b.type='button';b.setAttribute('aria-label',label);const i=el('img');i.alt='';i.loading='lazy';i.onerror=()=>b.remove();i.src=src;b.append(i);b.onclick=()=>pick(src,b);strip.append(b)};
  const own=el('button','dc-banner-thumb dc-banner-own');own.type='button';own.setAttribute('aria-label','Your own photo');own.append(el('span','','+'),el('small','','Own photo'));own.onclick=()=>file.click();strip.append(own);
  const seen=new Set();
  // Character art, the app's own wide pictures (no icons or maps) and the PC banner photos.
  bannerSources((src,label)=>{if(!src||seen.has(src))return;seen.add(src);thumb(src,label)});
  file.hidden=true;file.before(wrap);
 }

 let altShown=null;
 // Banner per alt: a picture from the app or your own photo, kept on this PC.
 const altBannerDb=new Promise((resolve,reject)=>{const r=indexedDB.open('xian-dc-alt-banners',1);r.onupgradeneeded=()=>r.result.createObjectStore('banners');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
 const altBannerUrls=new Map();
 async function altBannerGet(n){const d=await altBannerDb;return new Promise((res,rej)=>{const r=d.transaction('banners').objectStore('banners').get(n);r.onsuccess=()=>res(r.result||null);r.onerror=()=>rej(r.error)})}
 // Home can read the original picture and crop. Only Character edits this store.
 window.XianAltBanners={read:altBannerGet};
 async function altBannerPut(n,v,keepUrl){
  const d=await altBannerDb;
  await new Promise((res,rej)=>{
   const t=d.transaction('banners','readwrite');
   if(v)t.objectStore('banners').put(v,n);else t.objectStore('banners').delete(n);
   t.oncomplete=res;t.onerror=t.onabort=()=>rej(t.error);
  });
  if(!keepUrl)altBannerUrls.delete(n);
  window.dispatchEvent(new CustomEvent('xian-alt-banner-changed',{detail:{name:n}}));
 }
 // Older alt banners and favourites start with sharpening turned off.
 const altLook=v=>({x:Number(v?.x??50),y:Number(v?.y??50),zoom:Number(v?.zoom??1),opacity:Number(v?.opacity??.72),sharpness:Number(v?.sharpness??0)});
 function fitAltImage(layer,b){
  const key=[b.url,b.zoom,b.x,b.y,b.opacity,b.sharpness].join('|');
  if(layer.dataset.crop===key||!window.XianBranding?.renderAlt)return;
  window.XianBranding.renderAlt(layer,b);layer.dataset.crop=key;
 }
 async function altBanner(n){
  if(altBannerUrls.has(n))return altBannerUrls.get(n);
  const v=await altBannerGet(n).catch(()=>null);const out=v?.blob instanceof Blob?{url:URL.createObjectURL(v.blob),...altLook(v)}:null;
  altBannerUrls.set(n,out);return out;
 }
 function paintAltArt(art,n){
  altBanner(n).then(b=>{
   if(!art.isConnected)return;let im=$(':scope>.dc-alt-banner',art);
   if(!b){im?.remove();art.classList.remove('has-image');return}
   if(!im){im=el('div','dc-alt-banner');art.append(im)}
   fitAltImage(im,b);art.classList.add('has-image');
  });
 }
 // The photo library already limits and encodes imports. Preserve its pixels for zoom.
 // Banner sources shared by the main banner editor and the alt banner sheet.
 function bannerSources(add){
  for(const [src,label] of [['assets/armory/hero.webp','Character art'],['assets/xian-character.jpg','XIAN banner'],['assets/xian-header-faded.png','XIAN header']])add(new URL(src,location.href).href,label);
  for(const i of document.images){const s=(i.currentSrc||i.src||'').replace(/\?.*$/,'');if(!s||/\.svg$/i.test(s)||i.closest('dialog,.dc-alt-sheet,.dc-alt-art')||!s.startsWith(location.origin))continue;
   if(i.naturalWidth>=360&&i.naturalWidth/i.naturalHeight>=1.1&&!/\/(atlas|bosses)\/map-|\/maps\//.test(s))add(s,'App picture')}
 }
 function altBannerSheet(n,onChange){
  $('.dc-alt-sheet')?.remove();$('.dc-alt-sheet-shade')?.remove();
  const shade=el('div','dc-tip-shade dc-alt-sheet-shade'),sheet=el('div','dc-alt-sheet');sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label','Banner for '+n);
  const close=()=>{sheet.remove();shade.remove();document.documentElement.classList.remove('dc-tip-open');window.dispatchEvent(new Event('xian-picker-change'));document.removeEventListener('keydown',esc)};
  const esc=e=>{if(e.key==='Escape')close()};document.addEventListener('keydown',esc);shade.onclick=close;
  const head=el('div','dc-alt-sheet-head');head.append(el('strong','','Banner · '+n));const done=el('button','dc-alt-sheet-done','Done');done.type='button';done.onclick=close;head.append(done);
  const strip=el('div','dc-banner-thumbs'),file=el('input');file.type='file';file.accept=window.XianUploads.accept(true);file.hidden=true;
  const look=altLook(null);
  const save=async(blob,b)=>{b?.classList.add('loading');try{await altBannerPut(n,blob?{blob,...look}:null);setTuning(!!blob);$$('.dc-banner-thumb',strip).forEach(x=>x.classList.toggle('active',x===b));onChange()}catch{}finally{b?.classList.remove('loading')}};
  const own=el('button','dc-banner-thumb dc-banner-own');own.type='button';own.append(el('span','','+'),el('small','','Own photo'));own.onclick=()=>file.click();
  file.onchange=()=>{const f=window.XianUploads.file(file.files?.[0],true);file.value='';if(f)save(f,own)};
  const none=el('button','dc-banner-thumb dc-banner-own');none.type='button';none.append(el('span','','×'),el('small','','No picture'));none.onclick=()=>save(null,none);
  strip.append(none);
  const seen=new Set();
  bannerSources((src,label)=>{if(!src||seen.has(src))return;seen.add(src);const b=el('button','dc-banner-thumb');b.type='button';b.setAttribute('aria-label',label);const i=el('img');i.alt='';i.loading='lazy';i.onerror=()=>b.remove();i.src=src;b.append(i);
   b.onclick=async()=>{try{await favorites.select(await(await fetch(src)).blob(),null,true)}catch{}};strip.append(b)});
  // Match the main character's banner controls. The hero updates live; the setting is stored shortly after.
  const tune=el('div','dc-alt-tune'),ranges={};let store=0;
  const slider=(key,title,min,max,step,format)=>{const label=el('label','dc-alt-range'),line=el('span','',title),out=el('output','',format(look[key]));line.append(out);const input=el('input');input.type='range';Object.assign(input,{min,max,step,value:look[key]});input.setAttribute('aria-label',title);
   input.oninput=()=>{look[key]=Number(input.value);out.textContent=format(look[key]);const c=altBannerUrls.get(n);if(c){Object.assign(c,look);onChange()}
    clearTimeout(store);store=setTimeout(async()=>{const v=await altBannerGet(n).catch(()=>null);if(v)await altBannerPut(n,{...v,...look},true).catch(()=>{})},250)};
   ranges[key]={input,out,format};label.append(line,input);tune.append(label)};
  const pct=v=>Math.round(v*100)+'%';
  slider('zoom','Zoom',1,3,.01,pct);slider('x','Horizontal position',0,100,1,v=>v+'%');slider('y','Vertical position',0,100,1,v=>v+'%');slider('opacity','Photo opacity',0,1,.01,pct);
  slider('sharpness','Sharpness',0,100,5,v=>v+'%');
  function setTuning(on){tune.classList.toggle('off',!on);for(const r of Object.values(ranges))r.input.disabled=!on}
  setTuning(false);altBannerGet(n).then(v=>{Object.assign(look,altLook(v));for(const [k,r] of Object.entries(ranges)){r.input.value=look[k];r.out.textContent=r.format(look[k])}setTuning(!!v)}).catch(()=>{});
  const photos=el('div'),favorites=XianPhotos.tools(photos,'alt-'+n,blob=>save(blob,own),()=>({...look}),values=>{
   for(const [k,r] of Object.entries(ranges)){r.input.value=values[k]??altLook(null)[k];r.input.dispatchEvent(new Event('input'))}
  });
  done.addEventListener('click',favorites.save);
  none.addEventListener('click',favorites.clear);
  sheet.append(el('div','dc-sheet-grip'),head,el('h4','','Choose a picture'),photos,strip,el('h4','','Adjust picture'),tune,file);
  document.body.append(shade,sheet);document.documentElement.classList.add('dc-tip-open');window.dispatchEvent(new Event('xian-picker-change'));
 }
 // The chosen alt uses the main's own page, with every tab; here only its banner and buttons.
 function altView(page,top){
  page.classList.toggle('dc-alt-on',!!altShown);
  let acts=$('.dc-alt-actions',top);
  if(!acts){
   acts=el('div','dc-alt-actions');
   const btn=(label,icon,run)=>{const b=el('button','btn');b.type='button';b.title=label;b.setAttribute('aria-label',label);const g=el('span','arm-action-icon');g.style.maskImage=g.style.webkitMaskImage='url('+icon+')';b.append(g);b.onclick=run;acts.append(b);return b};
   btn('Edit banner','assets/menu/settings.svg',()=>{const n=altShown;if(n)altBannerSheet(n,()=>paintHeroArt(page))});
   btn('Refresh','assets/armory/refresh.svg',async()=>{acts.classList.add('busy');try{await window.XianArmoryPage?.refresh()}finally{acts.classList.toggle('busy',false)}});
   top.append(acts);
  }
  paintHeroArt(page);
 }
 // The hero art shows the alt's own banner (or its class colour); the main's banner stays the main's.
 function paintHeroArt(page){
  const hero=$(':scope>.arm-hero',page),art=hero&&$(':scope>.arm-art',hero);if(!art)return;
  const n=altShown,old=$(':scope>.dc-alt-banner',art);
  if(!n){if(old)old.hidden=true;hero.classList.toggle('dc-alt-hero',false);hero.style.setProperty('--job-color','');return}
  hero.classList.add('dc-alt-hero');
  const job=CLASS_ICON[$('.arm-meta strong',hero)?.textContent.trim()];if(job)hero.style.setProperty('--job-color',job[1]);
  altBanner(n).then(b=>{
   if(altShown!==n||!art.isConnected)return;let im=$(':scope>.dc-alt-banner',art);
   if(!b){if(im)im.hidden=true;return}
   if(!im){im=el('div','dc-alt-banner');art.append(im)}
   im.hidden=false;fitAltImage(im,b);
  });
 }

 // Class and level per character: the main from its profile card, alts from their public profile.
 const CLASS_ICON={Ranger:['ranger','#4bb693'],Templar:['templar','#81a5ff'],Gladiator:['gladiator','#6ce2f7'],Sorcerer:['sorcerer','#b88dfe'],Chanter:['chanter','#eea638'],Cleric:['cleric','#e9d165'],Assassin:['assassin','#90e386'],Spiritmaster:['elementalist','#d367d3'],Brawler:['fighter','#e85a66']};
 function classIcon(job){const b=el('span','rr-class');b.setAttribute('role','img');b.setAttribute('aria-label',job||'Character');const c=CLASS_ICON[job];
  if(c){b.style.setProperty('--job-color',c[1]);b.style.maskImage=b.style.webkitMaskImage='url(assets/armory/combat-'+c[0]+'.webp)'}return b}
 const pickerProfiles=new Map();let altFetch=null;
 // Match the visible profile by name so an alt can never lend its level or icon to XIAN.
 function charInfo(n,roster){
  const shown=window.XianArmoryPage?.currentProfile();
  if(shown?.characterName===n)pickerProfiles.set(n,shown);
  const p=pickerProfiles.get(n)||roster.read('profile/'+n,null)?.profile,m=roster.member(n);
  return {job:p?.className||m?.job||(n===roster.main?'Ranger':''),level:Math.max(Number(p?.characterLevel)||0,m?.level||0)||null};
 }
 // Look up the alts once per visit so the list shows the right class and level.
 // Every character (main and alts) is kept fresh in the background, one after the other, so switching
 // on the Character page shows stored data at once instead of loading. A profile is fetched again only
 // when it is older than 15 minutes; this runs when the picker draws and every 10 minutes.
 function prefetchAlts(roster,done){
  if(altFetch)return;
  altFetch=(async()=>{
   for(const n of roster.names()){
    const main=n===roster.main;
    try{const d=await window.XianArmoryPage.prefetch(main?null:n);if(d?.profile?.characterName===n)pickerProfiles.set(n,d.profile)}catch{}
   }
   done();window.dispatchEvent(new Event('xian-picker-profiles'));
  })().finally(()=>setTimeout(()=>{altFetch=null},120000));
 }
 setInterval(()=>{const r=window.XianRoster;if(r&&!document.hidden)prefetchAlts(r,()=>{const p=$('.dc-char-pick');if(p)p.dataset.sig=''})},600000);

 /* Character picker on the Character page: main and alts with class icon and level. Picking an
    alt opens that character's public profile on the same page; picking the main goes back. */
 function characterPicker(page,top,nav){
  const roster=window.XianRoster;if(!roster)return;
  page.classList.remove('dc-alt-view');
  if(altShown&&!roster.names().includes(altShown))altShown=null;
  const current=altShown||roster.main;
  const info=n=>charInfo(n,roster);
  prefetchAlts(roster,()=>{const p=$('.dc-char-pick',top);if(p)p.dataset.sig='';tidy()});
  let pick=$('.dc-char-pick',top);
  if(!pick){
   pick=el('button','dc-char-pick');pick.type='button';pick.setAttribute('aria-haspopup','menu');pick.setAttribute('aria-expanded','false');
   top.prepend(pick,roster.orderButton());
   const close=()=>{$('.dc-char-menu',top)?.remove();pick.setAttribute('aria-expanded','false')};
   pick.onclick=()=>{
    if($('.dc-char-menu',top)){close();return}
    const menu=el('div','dc-char-menu');menu.setAttribute('role','menu');
    pick.setAttribute('aria-expanded','true');
    top.append(menu);
    fillMenu(menu);
   };
   // Keep the open list in sync when a character is identified or levels up.
   const fillMenu=menu=>{
    const names=roster.displayNames(),sig=JSON.stringify(names.map(n=>[n,info(n)]));
    if(menu.dataset.roster===sig)return;
    menu.dataset.roster=sig;
    const now=pick.dataset.name,focused=menu.contains(document.activeElement)?$('.dc-char-name',document.activeElement)?.textContent:null;
    menu.replaceChildren();
    for(const n of names){
     const item=el('button','dc-char-item');item.type='button';item.setAttribute('role','menuitemradio');item.setAttribute('aria-checked',String(n===now));
     const i=info(n);item.append(classIcon(i.job),el('span','dc-char-name',n),el('small','',i.level?'Lv. '+i.level:''));
     if(n===roster.main)item.append(el('em','dc-char-main','Main'));
     item.onclick=()=>{close();choose(n)};menu.append(item);
     if(n===focused)item.focus({preventScroll:true});
    }
   };
   const updateList=()=>{const menu=$('.dc-char-menu',top);if(menu)fillMenu(menu)};
   window.addEventListener('xian-roster',()=>{updateList();tidy()});
   window.addEventListener('xian-picker-profiles',updateList);
   window.addEventListener('xian-checklist-layout',updateList);
   const choose=n=>{
    altShown=n===roster.main?null:n;
    window.XianArmoryPage?.setCharacter(altShown);
    const when=$('.dc-arm-when',top);if(when)when.dataset.text='';
    scrollTo(0,0);tidy();
   };
   window.XianPickCharacter=n=>{if(roster.names().includes(n)){close();choose(n)}};
   document.addEventListener('pointerdown',e=>{if(!e.target.closest('.dc-char-pick,.dc-char-menu'))close()});
   document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
  }
  const ci=info(current),sig=current+'|'+(ci.level||'')+'|'+(ci.job||'');
  if(pick.dataset.sig!==sig){
   pick.dataset.sig=sig;pick.dataset.name=current;
   const chev=el('span','dc-char-chev');chev.setAttribute('aria-hidden','true');
   pick.replaceChildren(classIcon(ci.job),el('span','dc-char-name',current),el('small','',ci.level?'Lv. '+ci.level:''),chev);
   pick.setAttribute('aria-label','Character: '+current);
  }
 }

 let charTipWatch=null;
 // Details panel lines that are one sentence ("Attack increase +13.7%"): the value at the end turns blue.
 function tipNumbers(){
  for(const s of document.querySelectorAll(':is(#xian-armory-detail,.dc-alt-tip) .arm-tip-line>span:only-child')){
   if(s.children.length)continue;const m=/^(.*\S\s)([+\-\u2212]?\d[\d.,]*%?)$/.exec(s.textContent);if(!m)continue;
   s.replaceChildren(m[1],el('span','dc-tip-num',m[2]));
  }
 }
 const mobileApp=()=>document.documentElement.hasAttribute('data-mobile-app');
 // Leave room for the soft edge, so the chosen tab never sits underneath it.
 function revealTab(nav,behavior='instant'){
  const active=nav.querySelector('button[aria-pressed=true]');
  if(!active||!active.offsetWidth)return;
  const edge=mobileApp()?0:44,left=active.offsetLeft-edge,right=active.offsetLeft+active.offsetWidth+edge-nav.clientWidth;
  if(left<nav.scrollLeft)nav.scrollTo({left,behavior});
  else if(right>nav.scrollLeft)nav.scrollTo({left:right,behavior});
 }
 // One blue line under the Character tabs that slides to the chosen tab. The first tab's line starts at the very left.
 function armTabLine(nav){
  let line=nav.querySelector(':scope>.dc-arm-line');
  if(!line){
   line=el('span','dc-arm-line');line.setAttribute('aria-hidden','true');nav.append(line);
   nav.addEventListener('click',()=>setTimeout(()=>armTabLine(nav)));
  nav.addEventListener('arm-order',()=>{
   armTabLine(nav);revealTab(nav);
  });
   window.addEventListener('resize',()=>{line.dataset.ready='';armTabLine(nav)});
  }
  const tabs=[...nav.querySelectorAll(':scope>button:not(.dc-hidden-tab)')],cur=tabs.find(b=>b.getAttribute('aria-pressed')==='true');
  if(!cur||!cur.offsetWidth){line.style.opacity='0';line.dataset.ready='';return}
  // Match the icon and text exactly, also with the tighter spacing of a narrow window.
  const style=getComputedStyle(cur),inset=mobileApp()?12:parseFloat(style.paddingLeft),end=mobileApp()?12:parseFloat(style.paddingRight);
  const flush=cur===tabs[0]&&(mobileApp()||inset<=2),x=flush?0:cur.offsetLeft+inset,w=cur.offsetWidth-end-(flush?0:inset);
  const fresh=!line.dataset.ready;line.dataset.ready='1';
  if(fresh)line.style.transition='none';
  line.style.width=w+'px';line.style.transform='translateX('+x+'px)';line.style.opacity='1';
  if(fresh)requestAnimationFrame(()=>requestAnimationFrame(()=>{line.style.transition=''}));
 }
 // More tabs than fit: drag the menu itself, or use the arrow on the side that has more.
 function armTabScroll(nav){
  if(mobileApp()||nav.dataset.dragScroll)return;
  nav.dataset.dragScroll='1';
  const calm=matchMedia('(prefers-reduced-motion:reduce)');
  // Mouse shortcut only. With the keyboard, focus already brings each tab into view.
  const [back,next]=[-1,1].map(way=>{
   const more=el('span','dc-arm-more');more.dataset.way=way;more.setAttribute('aria-hidden','true');
   const hit=el('span');hit.title='More tabs';
   hit.innerHTML='<svg viewBox="0 0 24 24"><path d="'+(way<0?'m15 18-6-6 6-6':'m9 18 6-6-6-6')+'"/></svg>';
   hit.onclick=()=>nav.scrollBy({left:way*nav.clientWidth*.7,behavior:calm.matches?'instant':'smooth'});
   more.append(hit);nav.after(more);return more;
  });
  const range=()=>nav.scrollWidth-nav.clientWidth;
  const paint=()=>{
   back.toggleAttribute('data-show',range()>1&&nav.scrollLeft>1);
   next.toggleAttribute('data-show',range()>1&&nav.scrollLeft<range()-1);
  };
  // A press only becomes a drag after a few pixels, so a normal click still opens the tab.
  // Follow the mouse from the press on: a quick movement leaves this low menu at once.
  let press=null,moved=false;
  const move=e=>{
   if(!(e.buttons&1))return release();
   const shift=e.clientX-press.x;
   if(!moved){
    if(Math.abs(shift)<6)return;
    moved=true;nav.setPointerCapture(e.pointerId);nav.toggleAttribute('data-drag',true);
   }
   nav.scrollLeft=press.left-shift;
  };
  const ends=['pointerup','pointercancel','blur'];
  function release(){
   press=null;nav.removeAttribute('data-drag');
   window.removeEventListener('pointermove',move);
   for(const type of ends)window.removeEventListener(type,release);
   setTimeout(()=>{moved=false});
  }
  nav.addEventListener('pointerdown',e=>{
   if(press)release();
   if(e.button!==0||e.pointerType==='touch'||range()<=1)return;
   moved=false;press={x:e.clientX,left:nav.scrollLeft};
   window.addEventListener('pointermove',move);
   for(const type of ends)window.addEventListener(type,release);
  });
  nav.addEventListener('click',e=>{if(moved){e.preventDefault();e.stopImmediatePropagation()}},true);
  nav.addEventListener('scroll',paint,{passive:true});
  // A narrower window keeps the chosen tab in view.
  let width=0;
  const sizes=new ResizeObserver(()=>{
   if(width!==nav.clientWidth){width=nav.clientWidth;revealTab(nav)}
   paint();
  });
  sizes.observe(nav);
  for(const tab of nav.querySelectorAll(':scope>button'))sizes.observe(tab);
  paint();
 }
 function setupCharacter(){
  const page=$('#character');if(!page)return;
  const hero=$(':scope>.arm-hero',page)||$('.arm-hero:not(.dc-alt *)',page),nav=$('.arm-tablist',page),actions=$('.arm-tab-actions',page);
  if(!hero||!nav)return;
  for(const b of nav.querySelectorAll(':scope>button'))if(b.textContent.trim()==='Alts')b.classList.add('dc-hidden-tab');
  let top=$('.dc-arm-top',page);
  if(!top){
   top=document.createElement('div');top.className='dc-arm-top';
   const when=document.createElement('span');when.className='dc-arm-when';top.append(when);
  }
  if(top.nextElementSibling!==hero)hero.before(top);
  if(actions&&actions.parentElement!==top)top.append(actions);
  // Numbers like in game: Combat Power as 263.4K, Item Level with its helmet icon.
  for(const m of hero.querySelectorAll('.arm-metric')){
   const label=$('small',m)?.textContent.trim().toLowerCase(),v=$('strong',m);if(!v)continue;
   const text=[...v.childNodes].find(n=>n.nodeType===3&&/\d/.test(n.nodeValue));
   if(label==='item level'&&!v.querySelector('img')){const i=document.createElement('img');i.src='assets/armory/level.webp';i.alt='';i.className='dc-il-icon';v.prepend(i)}
  }
  const status=$('.arm-status',hero),when=$('.dc-arm-when',top);
  if(!status&&when.hasChildNodes()){when.replaceChildren();when.dataset.text='';when.title=''}
  if(status&&when.dataset.text!==status.textContent){when.dataset.text=status.textContent;const parts=status.textContent.split(' · ');when.replaceChildren(el('small','',parts[0]),el('span','',parts.slice(1).join(' · ')));when.title=status.title||''}
  characterPicker(page,top,nav);altView(page,top);armTabLine(nav);armTabScroll(nav);
  // Keep the chosen tab in view when it changes.
  const cur=nav.querySelector('[aria-pressed="true"]');if(cur&&nav.dataset.mobileShown!==cur.textContent){nav.dataset.mobileShown=cur.textContent;const l=cur.offsetLeft-12;if(!mobileApp())revealTab(nav,'smooth');else if(l<nav.scrollLeft||cur.offsetLeft+cur.offsetWidth>nav.scrollLeft+nav.clientWidth)nav.scrollTo({left:l,behavior:'smooth'})}
  tidyCharacterOverview(page);bannerGallery();tipNumbers();
 }

 const tidy=later(()=>{try{setupCharacter()}catch(e){console.warn('character page',e)}});
 new MutationObserver(tidy).observe(document.body,{childList:true,subtree:true,characterData:true});
 addEventListener('hashchange',tidy);tidy();
})();

// 1.44.0: the Gathering & Market map uses XIAN's own map artwork and catalogue, like the Map page.
(()=>{'use strict';
 if(document.documentElement.dataset.desktopApp!=='true')return;
 const card=null,layout=null;if(!card||!layout)return;
 const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
 const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
 const prefKey='xian-gather-map-v1';let pref={labels:true,dots:false};try{Object.assign(pref,JSON.parse(localStorage.getItem(prefKey)||'{}'))}catch{}
 const persist=()=>{try{localStorage.setItem(prefKey,JSON.stringify(pref))}catch{}};
 const wrap=node('div','app-gmap'),stage=node('div','app-gmap-stage'),canvas=node('canvas'),ctx=canvas.getContext('2d');
 const tools=node('div','app-gmap-tools');
 const labelsBtn=node('button','app-gmap-chip');labelsBtn.type='button';labelsBtn.innerHTML=icon('M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z')+'<span>Area names</span>';
 const style=node('div','app-gmap-seg');style.setAttribute('role','group');style.setAttribute('aria-label','Pin style');
 const iconsBtn=node('button',undefined,'Icons'),dotsBtn=node('button',undefined,'Dots');iconsBtn.type=dotsBtn.type='button';style.append(iconsBtn,dotsBtn);tools.append(labelsBtn,style);
 const zoomBox=node('div','app-gmap-zoom');const zin=node('button'),zout=node('button'),zfit=node('button');
 zin.innerHTML=icon('M12 5v14M5 12h14');zout.innerHTML=icon('M5 12h14');zfit.innerHTML=icon('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5');
 zin.title='Zoom in';zout.title='Zoom out';zfit.title='Show all pins';for(const b of [zin,zout,zfit]){b.type='button';b.setAttribute('aria-label',b.title)}zoomBox.append(zin,zout,zfit);
 const status=node('div','app-gmap-status'),credit=node('div','app-gmap-credit','Map art © NCSOFT');
 stage.append(canvas,tools,zoomBox,status,credit);
 const side=node('aside','app-gmap-side'),sideHead=node('div','app-gmap-side-head'),sideTitle=node('span',undefined,'Where to find'),sideCount=node('b'),list=node('div','app-gmap-list'),more=node('button','app-gmap-more');more.type='button';
 sideHead.append(sideTitle,sideCount);side.append(sideHead,list,more);
 wrap.append(stage,side);layout.before(wrap);card.classList.add('app-gmap-ready');
 let index=null,world=null,groups=null,art=[],pinImg=null,points=[],areas=[],picked=null,showAll=false,material='',view={x:50,y:50,z:1},frame=0,needFit=false;
 const cache=new Map();
 const load=file=>{if(!cache.has(file))cache.set(file,fetch('assets/atlas/'+file+'.json').then(r=>{if(!r.ok)throw Error(file);return r.json()}));return cache.get(file)};
 const size=()=>[canvas.clientWidth,canvas.clientHeight];
 const scale=()=>{const [w,h]=size();return Math.min(w,h)/100*view.z};
 const toScreen=([x,y])=>{const [w,h]=size(),s=scale();return [w/2+(x-view.x)*s,h/2+(y-view.y)*s]};
 const toMap=(sx,sy)=>{const [w,h]=size(),s=scale();return [view.x+(sx-w/2)/s,view.y+(sy-h/2)/s]};
 const redraw=()=>{if(!frame)frame=requestAnimationFrame(draw)};
 function inside([x,y],poly){let r=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,b]=poly[i],[c,d]=poly[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)r=!r}return r}
 function fit(list,pad=.14){const [w,h]=size();if(!w||!h)return;if(!list.length){view={x:50,y:50,z:1};redraw();return}
  let x0=100,y0=100,x1=0,y1=0;for(const [x,y] of list){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
  const bw=Math.max(4,x1-x0),bh=Math.max(4,y1-y0),base=Math.min(w,h)/100;
  view={x:(x0+x1)/2,y:(y0+y1)/2,z:Math.max(1,Math.min(14,Math.min(w/(bw*(1+pad*2)),h/(bh*(1+pad*2)))/base))};redraw()}
 function draw(){frame=0;const dpr=devicePixelRatio||1,[w,h]=size();if(!w||!h)return;
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
  if(needFit){needFit=false;fit(picked?points.filter(p=>picked.polygons.some(r=>inside(p,r))):points);return}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#0c0c0c';ctx.fillRect(0,0,w,h);if(!world)return;
  const s=scale(),[ox,oy]=toScreen([0,0]),cols=world.columns||1,rows=world.rows||1,tw=100*s/cols,th=100*s/rows;
  art.forEach((im,i)=>{if(im.complete&&im.naturalWidth)ctx.drawImage(im,ox+(i%cols)*tw,oy+Math.floor(i/cols)*th,tw+.5,th+.5)});
  const inPick=p=>!picked||picked.polygons.some(r=>inside(p,r));
  if(picked){ctx.save();ctx.lineWidth=2;ctx.strokeStyle='#4aa8ff';ctx.fillStyle='rgba(74,168,255,.08)';for(const ring of picked.polygons){ctx.beginPath();ring.forEach((p,i)=>{const [x,y]=toScreen(p);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.fill();ctx.stroke()}ctx.restore()}
  const pin=Math.max(18,Math.min(32,14+view.z*2.2));
  for(const p of points){const [x,y]=toScreen(p);if(x<-pin||y<-pin||x>w+pin||y>h+pin)continue;ctx.globalAlpha=inPick(p)?1:.28;
   if(pref.dots||!pinImg?.naturalWidth){ctx.beginPath();ctx.arc(x,y,Math.max(3.5,pin/5),0,Math.PI*2);ctx.fillStyle='#4aa8ff';ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='#0b1a2b';ctx.stroke()}
   else{ctx.shadowColor='rgba(0,0,0,.7)';ctx.shadowBlur=4;ctx.drawImage(pinImg,x-pin/2,y-pin/2,pin,pin);ctx.shadowBlur=0}}
  ctx.globalAlpha=1;
  if(pref.labels){ctx.font='700 '+(view.z>3?12:11)+'px Inter,"Segoe UI",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
   const hot=new Set(areas.map(a=>a.region)),boxes=[],order=[...(picked?[picked]:[]),...areas.map(a=>a.region),...world.regions.filter(r=>!hot.has(r))];for(const r of new Set(order)){if(r.rank!==1||!r.label)continue;const lit=hot.has(r);if(!lit&&view.z<3.2)continue;const [x,y]=toScreen(r.label);if(x<-80||y<-20||x>w+80||y>h+20)continue;const t=r.name.toUpperCase();const tw=ctx.measureText(t).width/2+4,box=[x-tw,y-9,x+tw,y+9];if(boxes.some(o=>box[0]<o[2]&&box[2]>o[0]&&box[1]<o[3]&&box[3]>o[1]))continue;boxes.push(box);
    ctx.lineWidth=3.2;ctx.strokeStyle='rgba(12,12,12,.9)';ctx.strokeText(t,x,y);ctx.fillStyle=picked===r?'#8cc8ff':lit?'#ffffff':'rgba(235,235,235,.72)';ctx.fillText(t,x,y)}}}
 function renderList(){list.replaceChildren();const top=areas[0]?.count||1,shown=showAll?areas:areas.slice(0,9);
  for(const a of shown){const row=node('button','app-gmap-area'+(picked===a.region?' is-active':''));row.type='button';row.title='Zoom to '+a.region.name;
   const img=node('img');img.alt='';if(pinImg)img.src=pinImg.src;const name=node('span','app-gmap-area-name',a.region.name),count=node('b',undefined,String(a.count));
   const bar=node('i');bar.style.width=Math.max(6,a.count/top*100)+'%';row.append(img,name,count,bar);
   row.onclick=()=>{picked=picked===a.region?null:a.region;fit(picked?points.filter(p=>picked.polygons.some(r=>inside(p,r))):points);renderList()};list.append(row)}
  more.hidden=areas.length<=9;more.textContent=showAll?'Show fewer areas':'Show all '+areas.length+' areas';
  sideCount.textContent=points.length+' pins'}
 more.onclick=()=>{showAll=!showAll;renderList()};
 function syncButtons(){labelsBtn.setAttribute('aria-pressed',String(!!pref.labels));iconsBtn.setAttribute('aria-pressed',String(!pref.dots));dotsBtn.setAttribute('aria-pressed',String(!!pref.dots))}
 labelsBtn.onclick=()=>{pref.labels=!pref.labels;persist();syncButtons();redraw()};
 iconsBtn.onclick=()=>{pref.dots=false;persist();syncButtons();redraw()};dotsBtn.onclick=()=>{pref.dots=true;persist();syncButtons();redraw()};
 const zoomBy=(f,sx,sy)=>{const [w,h]=size();sx??=w/2;sy??=h/2;const before=toMap(sx,sy);view.z=Math.max(.8,Math.min(28,view.z*f));const after=toMap(sx,sy);view.x+=before[0]-after[0];view.y+=before[1]-after[1];redraw()};
 zin.onclick=()=>zoomBy(1.5);zout.onclick=()=>zoomBy(1/1.5);zfit.onclick=()=>{picked=null;fit(points);renderList()};
 canvas.addEventListener('wheel',e=>{e.preventDefault();const r=canvas.getBoundingClientRect();zoomBy(e.deltaY<0?1.2:1/1.2,e.clientX-r.left,e.clientY-r.top)},{passive:false});
 canvas.addEventListener('dblclick',e=>{const r=canvas.getBoundingClientRect();zoomBy(1.8,e.clientX-r.left,e.clientY-r.top)});
 let drag=null;canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,vx:view.x,vy:view.y};canvas.setPointerCapture(e.pointerId);stage.classList.add('is-dragging')});
 canvas.addEventListener('pointermove',e=>{if(!drag)return;const s=scale();view.x=drag.vx-(e.clientX-drag.x)/s;view.y=drag.vy-(e.clientY-drag.y)/s;redraw()});
 const end=()=>{drag=null;stage.classList.remove('is-dragging')};canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
 new ResizeObserver(()=>{redraw()}).observe(stage);
 const current=()=>{const sel=document.getElementById('mapResourceSelect'),label=sel?.selectedOptions[0]?.textContent.trim()||document.getElementById('gatherMapTitle')?.textContent.trim()||'';
  return {name:label.replace(/\s+Herb$/i,''),icon:document.getElementById('mapResourceTriggerIcon')?.src||'',where:(document.getElementById('whereRegion')?.textContent||'').split('·')[0].trim()}};
 async function update(force){const want=current();const sig=want.name+'|'+want.where+'|'+want.icon;if(!want.name||(!force&&sig===material))return;material=sig;
  status.textContent='Loading map…';status.hidden=false;
  try{index??=await load('index');
   const homes=index.worlds.filter(w=>w.group==='elyos'||w.group==='asmodians');
   const named=index.worlds.find(w=>w.name.toLowerCase()===want.where.toLowerCase());
   let found=null;for(const w of [named,...homes].filter(Boolean)){const rows=await load('world-'+w.id);const pts=rows.filter(g=>g.type==='gatherable'&&g.name.toLowerCase()===want.name.toLowerCase()).flatMap(g=>g.points||[]);if(pts.length){found={w,pts};break}}
   if(material!==sig)return;
   const w=found?.w||named||index.worlds.find(w=>w.id===1010);
   if(world!==w){world=w;art=w.images.map(u=>{const im=new Image();im.onload=redraw;im.src=u;return im})}
   points=found?.pts||[];picked=null;showAll=false;
   pinImg=new Image();pinImg.onload=redraw;pinImg.src=want.icon;
   const regions=w.regions.filter(r=>r.rank===1&&r.polygons?.length);
   areas=regions.map(region=>({region,count:points.filter(p=>region.polygons.some(r=>inside(p,r))).length})).filter(a=>a.count).sort((a,b)=>b.count-a.count);
   status.hidden=!!points.length;status.textContent=points.length?'':'No map pins for '+want.name+' yet';
   renderList();needFit=true;redraw()}
  catch{status.textContent='Map data unavailable';status.hidden=false}}
 syncButtons();
 const watch=new MutationObserver(()=>update(false));
 for(const id of ['gatherMapTitle','whereRegion','mapResourceTriggerIcon','mapResourceSelect']){const n=document.getElementById(id);if(n)watch.observe(n,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['src','value']})}
 document.getElementById('mapResourceSelect')?.addEventListener('change',()=>update(false));
 addEventListener('hashchange',()=>{if(location.hash==='#market'){redraw();update(false)}});
 new MutationObserver(()=>setTimeout(()=>{if(points.length)fit(picked?points.filter(p=>picked.polygons.some(r=>inside(p,r))):points)},60)).observe(card,{attributes:true,attributeFilter:['class']});
 update(true);
})();

// 1.44.0: calmer market rows: no raw timestamps, short status chips, and no duplicated farm ref.
(()=>{'use strict';
 if(document.documentElement.dataset.desktopApp!=='true')return;
 const page=document.getElementById('market');if(!page)return;
 const chips=[[/thin market/i,'Thin market','warn'],[/sharp 24h drop/i,'Price drop','down'],[/sharp 24h (rise|jump|spike)/i,'Price rise','up']];
 function tidyPrice(row){const em=row.querySelector('.grade-item-name em');if(!em||em.dataset.appTidy===em.textContent)return;
  const raw=em.textContent;const n=raw.match(/(\d[\d,]*)\s+listings?/i);const parts=[];
  const out=document.createElement('em');out.className='app-price-meta';
  out.append(document.createTextNode(n?(n[1]==='0'?'No listings':n[1]+' listing'+(n[1]==='1'?'':'s')):raw.split('·')[0].trim()));
  for(const [re,label,tone] of chips)if(re.test(raw)){const c=document.createElement('span');c.className='app-price-chip';c.dataset.tone=tone;c.textContent=label;out.append(c)}
  out.dataset.appTidy=out.textContent;em.replaceWith(out);out.title=raw;
  const price=row.querySelector(':scope>b'),ref=row.querySelector('.market-price-ref');
  if(price&&ref){const main=[...price.childNodes].filter(x=>x.nodeType===3).map(x=>x.nodeValue).join('').trim();const refValue=ref.textContent.replace(/^farm ref\s*/i,'').trim();ref.hidden=!refValue||refValue==='—'||refValue===main}
 }
 function tidyRank(row){const small=row.querySelector('.farm-rank-material small');if(small&&small.dataset.appTidy!==small.textContent){const m=small.textContent.match(/(\d[\d,]*)\s+\w+\s+spots?/i);small.textContent=m?m[1]+' map spots':'';small.dataset.appTidy=small.textContent}
  const warn=row.querySelector('.farm-rank-listings small');if(warn&&!warn.classList.contains('app-rank-note')){warn.classList.add('app-rank-note');if(/alert/i.test(warn.textContent))warn.dataset.tone='warn'}}
 let timer=0;const run=()=>{clearTimeout(timer);timer=setTimeout(()=>{page.querySelectorAll('.grade-price-row').forEach(tidyPrice);page.querySelectorAll('.farm-rank-row').forEach(tidyRank)},60)};
 new MutationObserver(rs=>{if(rs.some(r=>!(r.target instanceof Element&&r.target.closest('.app-price-meta'))))run()}).observe(page,{subtree:true,childList:true,characterData:true});run();
})();

// Windows only. One block on Home for energy, entries and currencies.
// The original cards stay the source: their live values, names, pictures, order and hidden state are read here,
// and Edit layout keeps working on those cards. Nothing is requested or stored.
;(root=>{
 'use strict';
 // "2 (+4) / 14", "370 / 2,000" or "5". Anything the app does not know stays null.
 function reading(text){
  const m=/^(\d+|[?—-]?)(?:\(\+(\d+|\?)\))?(?:\/(\d+))?$/.exec(String(text??'').replace(/[\s,]/g,'')),n=v=>/^\d+$/.test(v||'')?+v:null;
  return m?{count:n(m[1]),extra:n(m[2]),cap:n(m[3])}:{count:null,extra:null,cap:null};
 }
 const total=list=>list.length&&list.every(r=>r.count!=null)?list.reduce((sum,r)=>sum+r.count,0):null;
 const part=r=>r.count!=null&&r.cap>0?Math.min(1,r.count/r.cap):0;
 const spent=r=>r.count===0&&!r.extra;
 // The switch in the photo window decides. Without a choice only the artwork of the app turns grey.
 const mono=(choice,own)=>choice==='on'||choice!=='off'&&!own;
 // Reading order: the row and column the editor gave a card, then its own place.
 const ordered=list=>list.map((x,i)=>({...x,i})).sort((a,b)=>a.row-b.row||a.column-b.column||a.i-b.i);
 // The artwork that comes with the app is dark. A picture the owner chose keeps the light it was given.
 const look=(v,stock)=>stock?{opacity:Math.min(1,v.opacity/.72),brightness:v.brightness*1.35,saturation:v.saturation*1.1}:{...v};
 const api={reading,total,part,spent,mono,ordered,look};
 if(typeof module==='object'&&module.exports){module.exports=api;return}

 const html=document.documentElement,home=document.getElementById('overview');
 if(!home)return;
 const make=(tag,cls,...kids)=>{const n=document.createElement(tag);if(cls)n.className=cls;n.append(...kids.filter(k=>k!=null));return n};
 const put=(n,text)=>{if(n.textContent!==text)n.textContent=text};
 const fmt=n=>n==null?'—':n.toLocaleString('en-US');
 const css=`
:host{display:block;container-type:inline-size;color:var(--t);--t:var(--eh-text,#fafafa);--m:var(--eh-soft,#bababa);--l:var(--eh-line,#373737);--c:var(--eh-card,#191919);--p:var(--eh-accent,#94cfff);--a:var(--ec-accent,#4299e1);--g:#dfb878;--dark:#0c0b12;font-family:inherit;line-height:1.4}
*{box-sizing:border-box;margin:0}[hidden]{display:none!important}
button{appearance:none;font:inherit;color:inherit;text-align:left;background:none;border:0;padding:0;cursor:pointer;min-width:0}
button:focus-visible{outline:2px solid var(--p);outline-offset:2px}
.note{font-size:12.5px;color:var(--m);margin-bottom:10px}
.top{display:grid;grid-template-columns:minmax(0,1.02fr) minmax(0,1.6fr);gap:16px}.top[data-one]{grid-template-columns:minmax(0,1fr)}
.energy{position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;gap:20px;min-height:212px;padding:22px 24px;border:1px solid var(--l);border-radius:14px;background:radial-gradient(120% 130% at 100% 0,color-mix(in srgb,var(--a) 32%,transparent),transparent 62%),var(--c)}
.art{position:absolute;right:22px;top:16px;width:74px;height:74px;object-fit:contain;pointer-events:none;filter:drop-shadow(0 0 26px color-mix(in srgb,var(--a) 34%,transparent))}
.energy p{font-size:13px;color:var(--m)}.big{font-size:42px;font-weight:700;letter-spacing:-.02em;line-height:1.15}
.num,.big,.v,.val{font-variant-numeric:tabular-nums}
.kinds{display:grid;gap:4px;margin:0 -10px -8px}
.kind{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 14px;padding:7px 10px 9px;border-radius:9px;font-size:13px}.kind:hover{background:#ffffff0a}
.kind>span{color:var(--m);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kind em{font-style:normal;color:var(--p);margin-left:9px}.kind b{font-weight:650}.kind i{color:var(--m);font-style:normal;font-weight:500}
.bar{grid-column:1/-1;height:4px;border-radius:4px;overflow:hidden;background:#ffffff17}.bar::before{content:"";display:block;width:calc(var(--at,0)*100%);height:100%;border-radius:4px;background:linear-gradient(90deg,color-mix(in srgb,var(--a) 82%,#000),var(--p));transition:width .25s ease}
.kind[data-full] b{color:var(--g)}.kind[data-full] .bar::before{background:var(--g)}
.posters{display:grid;grid-template-columns:repeat(var(--n,3),minmax(0,1fr));gap:12px}
.poster{position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;min-height:212px;padding:16px;border:1px solid var(--l);border-radius:14px;background:var(--c);transition:border-color .15s ease}
.poster:hover{border-color:color-mix(in srgb,var(--p) 55%,var(--l))}
.photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.poster::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(180deg,transparent 30%,color-mix(in srgb,var(--dark) 78%,transparent) 66%,color-mix(in srgb,var(--dark) 95%,transparent))}
.poster>span{position:relative;z-index:2}.name{font-size:calc(var(--title,13px) + 1px);font-weight:var(--title-weight,600);line-height:1.25}
.v{display:flex;align-items:baseline;flex-wrap:wrap;gap:0 7px;margin:2px 0 10px}.v b{font-size:calc(var(--value,12px)*2.167);font-weight:var(--value-weight,700);line-height:1.15}.v i{font-style:normal;font-weight:500;color:var(--m)}.x{margin-left:auto;font-size:12.5px;font-weight:600;color:var(--p);white-space:nowrap}
.steps{display:flex;gap:3px}.steps i{flex:1;height:4px;border-radius:2px;background:#ffffff2e}.steps i[data-on]{background:var(--p)}
.poster[data-mono] .photo{filter:grayscale(.85) brightness(.6)!important}.poster[data-spent] .v b{color:var(--m)}
.strip{display:flex;justify-content:space-between;gap:4px;margin-top:16px;padding:9px 16px;border:1px solid var(--l);border-radius:14px;background:var(--c)}
.item{display:flex;align-items:center;gap:10px;padding:7px 8px;border-radius:9px}.item>span{min-width:0}.item:hover{background:#ffffff0a}
.item img{width:28px;height:28px;object-fit:contain;flex:none}.item small{display:block;font-size:12px;color:var(--m);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.val{font-size:15.5px;font-weight:650;white-space:nowrap}.val i{font-style:normal;font-size:12.5px;font-weight:600;color:var(--p);margin-left:6px}
.item[data-gold] .val{color:var(--g)}
.cell{position:relative;display:grid;min-width:0}.tools,.edit{display:none}
:host([data-editing]) .edit{display:flex;align-items:center;gap:5px;margin-bottom:12px;padding:8px 10px;border:1px dashed var(--l);border-radius:12px}
.edit b{margin:0 auto 0 6px;font-size:13px;font-weight:600}.more{display:flex;align-items:center;height:28px;padding:0 12px;border:1px solid var(--l);border-radius:8px;font-size:12.5px;color:var(--m)}.more:hover{color:var(--t);border-color:var(--p)}.more[aria-pressed=true]{color:var(--t);border-color:var(--a);background:color-mix(in srgb,var(--a) 24%,transparent)}
.tool{display:grid;place-items:center;flex:none;width:26px;height:26px;border:1px solid var(--l);border-radius:7px;background:color-mix(in srgb,var(--c) 90%,transparent);color:var(--t)}.tool:hover:enabled{border-color:var(--p);color:var(--p)}.tool:disabled{opacity:.35;cursor:default}.tool[data-tool=trash]{color:#e58f97}.tool[data-tool=trash]:hover{color:#ffb3ba;border-color:#e58f97}
.tool svg,.pick svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.tool[data-tool=grip]{cursor:grab}.tool[data-tool=grip] svg{fill:currentColor;stroke:none}
:host([data-editing]) .cell{border-radius:14px;outline:1px dashed color-mix(in srgb,var(--p) 45%,transparent);outline-offset:-1px;cursor:grab}:host([data-editing]) .cell:hover{outline-color:var(--p)}
:host([data-editing]) :is(.kind,.poster,.item){pointer-events:none}:host([data-editing]) .energy{cursor:default}
:host([data-editing]) .tools{display:flex;flex-wrap:wrap;gap:3px;z-index:3}.posters .tools{position:absolute;inset:8px 8px auto}:host([data-editing]) .posters .cell{min-height:236px}
:is(.kinds,.strip) .tools{padding:8px 8px 2px}:host([data-editing]) .kinds{gap:8px;margin:0}:host([data-editing]) .strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(152px,1fr));gap:8px;padding:12px}
.pick{display:none;align-items:center;justify-content:center;gap:7px;position:absolute;z-index:3;left:50%;top:45%;translate:-50% -50%;height:32px;padding:0 12px;border:1px solid color-mix(in srgb,var(--p) 60%,var(--l));border-radius:9px;background:color-mix(in srgb,var(--c) 90%,transparent);font-size:12.5px;font-weight:600;white-space:nowrap}.pick:hover{border-color:var(--p);color:var(--p)}:host([data-editing]) .pick{display:flex}
.cell[data-lifted]{opacity:.45}.cell[data-drop]::after{content:"";position:absolute;z-index:4;inset:6px auto 6px -8px;width:3px;border-radius:3px;background:var(--p)}.cell[data-drop=after]::after{inset:6px -8px 6px auto}.kinds .cell[data-drop]::after{inset:-6px 6px auto;width:auto;height:3px}.kinds .cell[data-drop=after]::after{inset:auto 6px -6px}
:host([data-text]) .label{pointer-events:auto;cursor:text;width:fit-content;max-width:100%;outline:1px dashed #d8b45d99;outline-offset:2px;border-radius:2px}:host([data-text]) .label:hover{outline-color:#f0cc74}:host([data-text]) .kind>span{overflow:visible}:host([data-editing]) .item small{white-space:normal}
@container(max-width:1079px){.strip{display:grid;grid-template-columns:repeat(var(--half,4),minmax(0,1fr))}}
@container(max-width:899px){.top{grid-template-columns:minmax(0,1fr)}.energy{min-height:0}.poster{min-height:170px}}
@container(max-width:699px){.strip{grid-template-columns:repeat(auto-fill,minmax(168px,1fr))}}
@container(max-width:519px){.posters{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.poster{min-height:134px;padding:13px}.posters .cell:last-child:nth-child(odd){grid-column:1/-1}.strip{grid-template-columns:repeat(2,minmax(0,1fr));padding:9px 6px}.item small{white-space:normal}.energy{padding:18px}.big{font-size:36px}}
@media(prefers-reduced-motion:reduce){.bar::before,.poster{transition:none}}`;
 const board=make('div','home-energy');board.dataset.editorUi='true';board.setAttribute('role','group');board.setAttribute('aria-label','Energy, entries and currencies');
 const shade=board.attachShadow({mode:'open'});
 const art=make('img','art');art.alt='';
 const sumLabel=make('p','','Energy to spend'),sum=make('div','big','—'),kinds=make('div','kinds');
 const energy=make('div','energy',art,make('div','',sumLabel,sum),kinds),posters=make('div','posters'),top=make('div','top',energy,posters),strip=make('div','strip');
 shade.append(make('style','',css),top,strip);

 // ---- Edit layout. Every change goes through the editor of the app, so Undo, Save and the list of hidden items keep working.
 const glyphs={grip:'<circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/>',left:'<path d="m14 6-6 6 6 6"/>',right:'<path d="m10 6 6 6-6 6"/>',up:'<path d="m6 14 6-6 6 6"/>',down:'<path d="m6 10 6 6 6-6"/>',eye:'<path d="M2.500 12S6 6 12 6s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6z"/><circle cx="12" cy="12" r="2.600"/>',trash:'<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',photo:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m4 18 5-5 3 3 4-5 5 6"/>'};
 const svg=name=>{const t=document.createElement('template');t.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+glyphs[name]+'</svg>';return t.content.firstChild};
 const layout=()=>window.XianLayoutEdit,editing=()=>html.classList.contains('dashboard-editing'),marking=()=>html.classList.contains('app-text-editing');
 function tool(name,label,run){const b=make(run?'button':'span','tool',svg(name));b.dataset.tool=name;b.title=label;if(run){b.type='button';b.setAttribute('aria-label',label);b.onclick=e=>{e.stopPropagation();run()}}return b}
 const wallet=c=>c.matches('.wallet-link'),inside=(c,selector)=>c.querySelector(':scope>.edit-card-tools '+selector);
 let lifted=null,groups=[];
 const groupOf=c=>groups.find(g=>g.includes(c))||[],peers=c=>groupOf(c).filter(n=>n.parentElement===c.parentElement);
 // The new place in the whole row of the editor. Hidden cards keep theirs.
 function move(card,target){
  const list=ordered([...card.parentElement.children].filter(n=>n.matches(known)&&wallet(n)===wallet(card)).map(place)).map(x=>x.card),to=list.indexOf(target);
  if(card===target||to<0||!layout())return;
  list.splice(list.indexOf(card),1);list.splice(to,0,card);
  if(wallet(card))layout().currencies(list.map(n=>n.dataset.currency));else layout().arrange(list,card);
 }
 const step=(card,by)=>{const list=peers(card),next=list[list.indexOf(card)+by];if(next)move(card,next)};
 function cell(source,node,axis){
  const c=make('div','cell',node),[back,on]=axis==='y'?['up','down']:['left','right'],name=()=>node.querySelector('.label')?.textContent||'card';
  const tools=make('div','tools',tool('grip','Drag to move'),tool(back,'Move earlier',()=>step(source,-1)),tool(on,'Move later',()=>step(source,1)));
  if(!wallet(source))tools.append(tool('eye','Hide',()=>inside(source,'input[type=checkbox]')?.click()),tool('trash','Remove',()=>inside(source,'.editor-trash')?.click()));
  c.prepend(tools);
  if(source.matches('.quick-track-card')){const b=make('button','pick',svg('photo'),'Photo');b.type='button';b.onclick=e=>{e.stopPropagation();inside(source,'[data-tool=picture]')?.click()};c.append(b)}
  c.arm=()=>{
   const list=peers(source),at=list.indexOf(source),label=name();c.draggable=editing();
   for(const b of c.querySelectorAll('.tools>button,.pick')){const action={eye:'Hide ',trash:'Remove '}[b.dataset.tool]||(b.dataset.tool?'Move '+b.dataset.tool+': ':'Change photo of ');b.setAttribute('aria-label',action+label);b.title=action+label}
   tools.children[1].disabled=at<=0;tools.children[2].disabled=at<0||at===list.length-1;
  };
  const can=()=>lifted&&lifted!==source&&peers(source).includes(lifted),clear=()=>c.removeAttribute('data-drop');
  c.ondragstart=e=>{lifted=source;c.setAttribute('data-lifted','');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',name());e.stopPropagation()};
  c.ondragend=()=>{lifted=null;c.removeAttribute('data-lifted');for(const n of shade.querySelectorAll('[data-drop]'))n.removeAttribute('data-drop')};
  c.ondragover=e=>{if(!can())return;e.preventDefault();e.stopPropagation();const list=peers(source);c.dataset.drop=list.indexOf(lifted)<list.indexOf(source)?'after':'before'};
  c.ondragleave=e=>{if(!c.contains(e.relatedTarget))clear()};
  c.ondrop=e=>{if(!can())return;e.preventDefault();e.stopPropagation();const from=lifted;lifted=null;clear();move(from,source)};
  return c;
 }
 // The whole block moves as one row. The other options of the cards stay one click away.
 let anchor=null;
 const grip=tool('grip','Drag to move this block'),up=tool('up','Move block up',()=>layout()?.moveRow(anchor,-1)),down=tool('down','Move block down',()=>layout()?.moveRow(anchor,1));
 const more=make('button','more','All card options'),edit=make('div','edit',grip,up,down,make('b','','Energy, entries and currencies'),more);
 more.type='button';more.title='Width, columns, other pages and complete rows';
 more.onclick=()=>{html.toggleAttribute('data-energy-cards');layout()?.rescan();schedule()};
 grip.draggable=true;grip.ondragstart=e=>{e.dataTransfer.setData('text/plain','block');layout()?.dragRow(anchor);e.stopPropagation()};grip.ondragend=()=>layout()?.dragRow(null);
 board.addEventListener('dragover',e=>{if(anchor&&layout()?.canDropRow(anchor))e.preventDefault()});
 board.addEventListener('drop',e=>{if(!anchor||!layout()?.canDropRow(anchor))return;e.preventDefault();e.stopPropagation();layout().dropRow(anchor)});
 top.before(edit);
 // Clicking the free part of the energy card does what clicking the Odyle card always did.
 energy.onclick=e=>{if(!editing()&&!e.target.closest('button'))energySource()?.click()};
 const energySource=()=>document.querySelector('#overview [data-layout-item="basic-energy"]');

 // ---- One element per source card, so a new number never replaces a picture.
 const parts=new WeakMap();
 function own(source,build){if(!parts.has(source))parts.set(source,build());return parts.get(source)}
 const text=n=>n&&!n.hidden&&!n.hasAttribute('data-app-text-hidden')?n.textContent.replace(/\s+/g,' ').trim():'';
 function open(source,cls){const b=make('button',cls);b.type='button';b.onclick=e=>{if(!editing())source.click();else if(marking()&&e.target.closest('.label'))words(source)?.click()};return b}
 const words=source=>[...source.querySelectorAll('.stat-label,small,:scope>span>span')].flatMap(n=>[n,...n.querySelectorAll('*')]).find(n=>n.hasAttribute('data-app-text-key'));
 const speak=(name,r)=>name+', '+(r.count==null?'unknown':fmt(r.count))+(r.cap?' of '+fmt(r.cap):'')+(r.extra?', '+r.extra+' extra':'');

 function drawKind(source){
  const p=own(source,()=>{const n=open(source,'kind'),name=make('span'),next=make('em'),b=make('b'),cap=make('i'),bar=make('div','bar');name.append(make('span','label'),next);n.append(name,make('span','val num'),bar);n.lastChild.previousSibling.replaceWith(make('div','num',b,cap));return {n,cell:cell(source,n,'y'),name:name.firstChild,next,b,cap,bar}});
  const name=text(source.querySelector('.stat-label')),r=reading(source.querySelector('.stat-value')?.textContent),tick=source.querySelector('.live-energy-line');
  put(p.name,name);put(p.b,fmt(r.count));put(p.cap,r.cap?' / '+fmt(r.cap):'');p.bar.style.setProperty('--at',part(r));
  p.n.toggleAttribute('data-full',r.cap>0&&r.count>=r.cap);p.n.title=source.title;p.n.setAttribute('aria-label',speak(name,r));
  const details=source.classList.contains('app-show-next')&&tick;
  p.next.hidden=!details;if(details)put(p.next,text(tick).replace(/^Next\s*/i,'').replace(/ in\s*/,' in '));
  if(source.hasAttribute('aria-expanded'))p.n.setAttribute('aria-expanded',source.getAttribute('aria-expanded'));
  return {node:p.cell,reading:r};
 }
 function drawPoster(source){
  const p=own(source,()=>{const n=open(source,'poster'),img=make('img','photo'),name=make('span','name label'),b=make('b'),cap=make('i'),x=make('span','x'),steps=make('span','steps');img.alt='';n.append(img,name,make('span','v',b,cap,x),steps);return {n,cell:cell(source,n),img,name,b,cap,x,steps}});
  const name=text(source.querySelector(':scope>span small')),r=reading(source.querySelector(':scope>span b')?.textContent),style=source.style,at=k=>window.XianPhoneTicket?.(source,k)??style.getPropertyValue('--tk-'+k).trim();
  const src=/^url\(["']?(.*?)["']?\)$/.exec(at('photo'))?.[1]||source.querySelector(':scope>img')?.getAttribute('src')||'';
  if(src&&p.src!==src){p.src=src;p.img.src=src}
  const level=(k,fallback)=>at(k)===''?fallback:+at(k),tone=look({opacity:level('opacity',.72),brightness:level('brightness',1),saturation:level('saturation',1)},!/^(blob|data):/.test(src)),zoom=+at('zoom')||1,x=at('x')||'50%',y=at('y')||'50%';
  Object.assign(p.img.style,{objectPosition:x+' '+y,transformOrigin:x+' '+y,transform:zoom>1?'scale('+zoom+')':'',opacity:tone.opacity,filter:'brightness('+tone.brightness+') saturate('+tone.saturation+')'});
  for(const [mine,theirs] of [['title','titleSize'],['title-weight','titleWeight'],['value','valueSize'],['value-weight','valueWeight']])if(at(theirs))p.cell.style.setProperty('--'+mine,at(theirs));
  put(p.name,name);put(p.b,fmt(r.count));put(p.cap,r.cap?'/ '+fmt(r.cap):'');put(p.x,r.extra?'+'+fmt(r.extra)+' extra':'');
  const many=r.cap>0&&r.cap<=30?r.cap:0;
  p.steps.className=many?'steps':'bar';
  if(p.steps.childElementCount!==many)p.steps.replaceChildren(...Array.from({length:many},()=>make('i')));
  if(many)[...p.steps.children].forEach((n,i)=>n.toggleAttribute('data-on',r.count!=null&&i<r.count));else p.steps.style.setProperty('--at',part(r));
  p.n.toggleAttribute('data-spent',!!many&&spent(r));p.n.toggleAttribute('data-mono',mono(source.dataset.tkMono,/^(blob|data):/.test(src))&&!!many&&spent(r));p.n.title=[name,source.querySelector(':scope>i')?.title].filter(Boolean).join(' · ');p.n.setAttribute('aria-label',speak(name,r));
  return p.cell;
 }
 function drawItem(source){
  const p=own(source,()=>{const n=open(source,'item'),img=make('img'),name=make('small','label'),v=make('span'),x=make('i');img.alt='';n.append(img,make('span','',name,make('span','val',v,x)));return {n,cell:cell(source,n),img,name,v,x}});
  const money=wallet(source),raw=text(source.querySelector(money?':scope>strong,:scope>span>strong':'.stat-value'))||'—',r=reading(raw);
  let name=text(source.querySelector(money?':scope>span>span':'.stat-label')),value=r.count==null?(/\d/.test(raw)?raw:'—'):fmt(r.count);
  const src=source.querySelector(money?'img':'.stat-label img')?.getAttribute('src')||'';
  if(src&&p.src!==src){p.src=src;p.img.src=src}
  // A click on Abyss Points shows this week's gain in the same place.
  const week=source.querySelector('.home-abyss-week');
  if(week){p.n.title=[text(week.children[0]),text(week.children[1])].filter(Boolean).join(' · ')||source.title;if(!week.hidden){name='AP this week';value=/^[\d,]+/.exec(text(week.children[1]))?.[0]||'—'}}
  else p.n.title=source.title;
  put(p.name,name);put(p.v,value);put(p.x,r.extra?'+'+fmt(r.extra):'');
  p.n.toggleAttribute('data-gold',!!week);p.n.setAttribute('aria-label',name+', '+value+(r.extra?', '+r.extra+' extra':''));
  if(source.hasAttribute('aria-expanded'))p.n.setAttribute('aria-expanded',source.getAttribute('aria-expanded'));
  return p.cell;
 }

 // ---- Which cards take part
 const rowNames=['energy-cards','quick-trackers','home-wallet'];
 const known='.stat-card[data-layout-item]:not([data-pin-source]),.quick-track-card[data-progress]:not([data-pin-source]),.wallet-link';
 const gone=n=>n.matches('.editor-hidden-card,[data-editor-deleted],[data-editor-row-deleted],[hidden]')||!!window.XianMobileHome?.read().hidden.includes(window.XianMobileHome.keyOf(n));
 function sources(){
  const found=[];
  for(const name of rowNames){
   const row=home.querySelector(':scope>[data-layout-item="'+name+'"]');if(!row)continue;
   const cards=[...row.children].filter(n=>n.matches(known));found.push({row,cards,off:gone(row)});
  }
  return found;
 }
 function sync(host,nodes){
  if(nodes.length===host.childNodes.length&&nodes.every((n,i)=>host.childNodes[i]===n))return;
  // Keep the keyboard where it is when the order changes.
  const focus=shade.activeElement;host.replaceChildren(...nodes);if(focus?.isConnected&&focus!==shade.activeElement)focus.focus({preventScroll:true});
 }
 const place=c=>({card:c,row:+getComputedStyle(c).order||0,column:0});
 let watched=[];
 const watch=new MutationObserver(schedule),rows=new MutationObserver(schedule);
 function release(){
  watch.disconnect();watched=[];board.remove();html.removeAttribute('data-energy-cards');
  for(const n of home.querySelectorAll('[data-energy-source]'))n.removeAttribute('data-energy-source');
 }
 function draw(){
  if(!html.hasAttribute('data-phone-energy')){if(board.isConnected||watched.length)release();return}
  const list=sources();
  if(list.some(x=>!watched.includes(x.row))||watched.length!==list.length){
   watch.disconnect();watched=list.map(x=>x.row);
   for(const row of watched)watch.observe(row,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['style','class','hidden','src','title','aria-expanded','data-editor-deleted','data-editor-row-deleted','data-app-text-hidden','data-tk-mono']});
  }
  const first=list.filter(x=>!x.off).map(x=>x.row).sort((a,b)=>a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1)[0];
  for(const {row,cards} of list){
   for(const c of cards)if(!c.hasAttribute('data-energy-source'))c.setAttribute('data-energy-source','');
   // A row that also holds other cards stays, with only its known cards taken over.
   const all=![...row.children].some(n=>!cards.includes(n)&&!n.hasAttribute('data-editor-ui')&&!gone(n));
   const state=all?row===first?'row':'folded':null;
   if(row.getAttribute('data-energy-source')!==state){if(state)row.setAttribute('data-energy-source',state);else row.removeAttribute('data-energy-source')}
  }
  const shown=list.filter(x=>!x.off).flatMap(x=>ordered(x.cards.filter(c=>!gone(c)).map(place)).map(y=>y.card));
  const power=shown.filter(c=>c.matches('.energy-stat')),entries=shown.filter(c=>c.matches('.quick-track-card')),rest=shown.filter(c=>!power.includes(c)&&!entries.includes(c));
  groups=[power,entries,rest.filter(c=>!wallet(c)),rest.filter(wallet)];anchor=first||null;
  const values=power.map(drawKind);
  energy.hidden=!values.length;put(sum,fmt(total(values.map(v=>v.reading))));sync(kinds,values.map(v=>v.node));
  const icon=power[0]?.querySelector('.stat-label img')?.getAttribute('src');if(icon&&art.getAttribute('src')!==icon)art.src=icon;
  posters.hidden=!entries.length;posters.style.setProperty('--n',Math.min(5,entries.length)||1);sync(posters,entries.map(drawPoster));
  top.hidden=energy.hidden&&posters.hidden;top.toggleAttribute('data-one',energy.hidden||posters.hidden);
  strip.hidden=!rest.length;strip.style.marginTop=top.hidden?'0':'';strip.style.setProperty('--half',Math.max(2,Math.ceil(rest.length/2)));sync(strip,rest.map(drawItem));
  const busy=editing();
  // The edit tools make a ticket taller. The photo window needs the height it has the rest of the time.
  if(busy&&!board.hasAttribute('data-editing'))height=posters.firstChild?.offsetHeight||height;
  board.toggleAttribute('data-editing',busy);board.toggleAttribute('data-text',busy&&marking());
  if(!busy&&html.hasAttribute('data-energy-cards'))html.removeAttribute('data-energy-cards');
  more.setAttribute('aria-pressed',String(html.hasAttribute('data-energy-cards')));
  if(busy&&anchor&&layout()){up.disabled=!layout().canMoveRow(anchor,-1);down.disabled=!layout().canMoveRow(anchor,1)}
  for(const n of shade.querySelectorAll('.cell'))n.arm();
  board.hidden=!shown.length;board.style.order=String(Math.min(...shown.map(c=>+getComputedStyle(wallet(c)?c.parentElement:c).order||0),9999));
  if(first&&first.previousElementSibling!==board)first.before(board);
 }
 let frame=0,height=212;
 function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw()})}
 rows.observe(home,{childList:true});
 new MutationObserver(schedule).observe(html,{attributes:true,attributeFilter:['class','data-phone-energy','data-energy-cards']});
 for(const name of ['xian-appearance','xian-layout-change'])window.addEventListener(name,schedule);
 // The photo window asks how large this ticket stands on Home.
 api.frame=source=>{const n=parts.get(source)?.n;return board.isConnected&&n?.offsetWidth?{width:n.offsetWidth,height:editing()?height:n.offsetHeight}:null};
 api.redraw=schedule;root.XianHomeEnergy=api;draw();
})(typeof window==='object'?window:globalThis);
