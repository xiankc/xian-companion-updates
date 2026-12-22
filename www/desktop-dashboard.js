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
 html=html.replace(/\[(\/?)(h[1-3]|b|i|u|strike|quote|code|list|olist|table|tr|th|td)(?:\s[^\]]*)?\]/gi,(_,close,tag)=>'<'+close+tags[tag.toLowerCase()]+'>').replace(/\[\*\]/g,'<li>').replace(/\[\/\*\]/g,'</li>').replace(/\[hr\]/gi,'<hr>').replace(/\[\/?p\]/gi,'<br>').replace(/\[\/?(?:center|noparse)\]/gi,'').replace(/\n/g,'<br>');
 // Steam lists put each [*] on its own line: drop the line breaks around list tags so bullets sit next to their text.
 html=html.replace(/(<(?:ul|ol|li)>)(?:\s*<br>)+/gi,(_,t)=>t).replace(/(?:<br>\s*)+(<\/?(?:ul|ol|li)>)/gi,(_,t)=>t);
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
    const lines=raw.map(v=>({...ref.id!=null&&item.id===ref.id&&valid&&catalogue.get(lineKey(v)),...v,name:text(v.name)?v.name:'Unknown roll'}));
    const sameItem=ref.id!=null&&item.id===ref.id;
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
    const problem=!sameItem?'Different item':!valid?'Unknown roll':!distinct(lines)?'Duplicate roll':
      raw.length!==ref.capacity?'Line count differs':!distinct(ref.lines)?'Ambiguous reference':unknownStat?'Unrecognized stat':null;
    if(!problem){
      for(const line of lines){
        if(line.standing==='best'||(line.rank!=null&&line.rank<=ref.capacity))continue;
        if(!(replaceable(line)||(!exact&&(line.standing==='off'||(completeTop&&line.rank==null)))))continue;
        const eligible=t=>unheld(t)&&(line.rank==null||t.rank<line.rank);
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
      if(a.reason==='Different item')a.note='No verified Sync pool for this item.';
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
 `<h3>Precision → Resonance</h3><p>Suggested boss opener · Cast <b>Marking Shot</b> for +300 Critical Hit and +5% All Element Damage Boost. Precision immediately enables <b>Burst Arrow</b>. No Slow or Root required.</p>
 <div class="x2-box"><label>Resonance duration<select id="x2-time"><option value="5">Standard · 5 seconds</option><option value="7">Burst specialty 5 · 7 seconds</option></select></label>
 <output id="x2-clock">Practise the timing after Marking Shot</output><div class="x2-row"><button class="x2-go" id="x2-action">Burst Arrow</button><button id="x2-clear">Reset</button></div></div>
 <p><b>Burst Arrow</b> · +20% All Element Damage Boost during Resonance. Cooldown 15s. PvE ≈ +100%, PvP ≈ +30%. Specialty 4 adds damage on hit.</p>
 <p><b>Explosive Arrow</b> · Use during Resonance for +50% additional damage. PvE ≈ +80%. Specialty 1 reduces cooldown by 20s, 2 adds 50% damage during Resonance and 4 halves cooldown on hit during Resonance.</p>
 <p><b>Arrow Scattershot</b> · Start within 3s of Explosive Arrow. Barrage grants +1% all element damage per hit for 5s, up to 10 stacks. PvP ≈ −30%. Specialty 1 absorbs 1.5% HP.</p>
 <p>Watch for the red bow rune and listen for the chime after Burst Arrow. Fire Explosive Arrow immediately, then start Arrow Scattershot within 3 seconds.</p><details><summary>Allyria · three in-game chains</summary><p><b>Q</b> · Marking Shot → Burst Arrow → Griffon Arrow → Snare Shot</p><p><b>T</b> · Gale Arrow → Drill Dart → Arrow Scattershot → Tempest Shot</p><p><b>8</b> · Vaizel’s Authority → Bow of Blessing → Supporting Fire</p><p>Example keys only. Use Explosive Arrow manually on the cue.</p></details><h3>Between bursts</h3><p>Prioritise <b>Drill Dart</b> (4s cooldown, −75% incoming healing, −37.5% absorption) and <b>Deadshot</b>. Both gain ≈30% PvE damage. Tempest Shot costs 70 MP and loses ≈25% PvE damage. Snare Shot slows for 3s.</p>
 <details><summary>Other Ranger changes</summary><p>Bow of Blessing · 60s cooldown. Supporting Fire · ≈ +15% PvE and a 30% HP shield for 30s. Griffon Arrow · specialty 2 extends damage over time by 10s.</p><p>Explosion Trap · quicker placement without moving, specialty 3 strips shields. Ambush Kick · specialties 2 and 5 grant 1s and 2s stealth. Mother Nature’s Breath · 10s, recovery 35%.</p><p>Vaizel’s Authority · specialty 3 boosts Hunter’s Resolve ×1.5, specialty 4 has a 50% chance on critical hit to reduce its own cooldown by 1s. Assault Smite · up to 80% Defense and All Element Tolerance for 5s, +50% skill speed, unaffected by cooldown reduction.</p></details>`,
 `<h3>Scales · sixth Arcana slot</h3><p><b>Allyria · PvE until Kromede</b><br>Chalice and Parchment of Vigor · Compass, Bell, Mirror and Scales of Punishment.</p><p><b>Primal Vigor · 2</b> grants +60 PvE Attack at ≥70% HP. With Punishing Overture 4, both sets together give +160 PvE Attack and +5% Boss Damage Boost above that threshold, including exactly 70%.</p><details><summary>Six cards · skill targets</summary><p>Use total skill levels from all sources. Stop at each target and spend the next roll on a missing skill. On Chalice and Scales, finish the active skills before looking for passives.</p><p>Chalice of Vigor · Deadshot +20, Gale Arrow +16</p><p>Parchment of Vigor · Drill Dart +20, Burst Arrow +20</p><p>Compass of Punishment · Deadshot +20, Gale Arrow +16, Arrow Scattershot +16</p><p>Bell of Punishment · Hunter’s Resolve +4</p><p>Mirror of Punishment · Focused Eye +4, Hunter’s Soul +3</p><p>Scales of Punishment · Deadshot or Drill Dart +20, Burst Arrow +20</p><p>Enhance the card to +1 or +2 before deciding whether to invest further. +5 is the card limit.</p></details><p>The patch lists no specific ring requirement.</p>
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
  const base='assets/armory/', tabs=['Overview','Stats','Arcana','Pantheon','Genus Insight','Daevanion','Upgrades','Skills','Titles','History','Alts'];
  const tabIcons={Overview:'layout-grid',Arcana:'cards',Pantheon:'temple',Daevanion:'network',Upgrades:'trending-up',Skills:'zap',Titles:'crown',History:'history',Alts:'users'};
  const statsIcon='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M2 21h20" stroke="black" stroke-width="2" stroke-linecap="round"/><rect x="4" y="12" width="4" height="6" rx=".8"/><rect x="10" y="7" width="4" height="11" rx=".8"/><rect x="16" y="2" width="4" height="16" rx=".8"/></svg>');
  const tabIcon=name=>name==='Stats'?statsIcon:name==='Genus Insight'?'assets/menu/paw-print.svg':base+'tab-'+tabIcons[name]+'.svg';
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
  const gradeName=g=>g==='Epic'?'Heroic':g;
  const slot=x=>({MainHand:'Main hand',SubHand:'Off hand',EarringR:'Right earring',EarringL:'Left earring'})[x.slotPosName]||human(x.slotPosName);
  function valid(s,n=who){return s?.profile?.characterName===(n||'XIAN')&&s.profile.serverId==1316&&(n||s.profile.raceName==='Elyos')&&['gear','skills','stats','boards','appearance'].every(k=>Array.isArray(s[k]))&&Array.isArray(s.titles?.titleList)&&s.companions&&Number.isFinite(Date.parse(s.at))}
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
    const refresh=iconButton('Refresh',base+'refresh.svg',()=>{
      if(location.hash==='#character'&&window.XianRefreshPrivate)window.dispatchEvent(new Event('xian-phone-refresh'));
      else update(true);
    });
    const nav=node('nav','arm-tablist');nav.setAttribute('aria-label','Character');
    // Reset only on navigation. Profile refreshes and in-tab changes still call show directly.
    function showFromNav(name){
      views.classList.toggle('arm-pinned-view',!!window.XianMobile?.startTab(bar));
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
    const actions=node('div','arm-tab-actions');actions.append(iconButton('Edit banner','assets/menu/settings.svg',()=>window.dispatchEvent(new Event('armory-edit-banner'))),refresh);bar.append(nav,actions);root.append(head,bar,views);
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
    }
    window.addEventListener('xian-roster',()=>{
      if(!who||current)return;
      const identity=head.querySelector('[data-local-alt]'),member=window.XianRoster?.member(who);
      if(identity&&identity.dataset.localAlt!==JSON.stringify([who,member?.job,member?.level]))showLocalAlt(busy);
    });
    function hero(){
      const p=current.profile,stamp='Community ranking · 25 Nov 2026';
      const portrait=img(p.profileImage);portrait.className='arm-portrait';
      if(current!==seed && p.profileImage){
        portrait.onerror=()=>{portrait.onerror=null;if(images[p.profileImage])portrait.src=base+images[p.profileImage];else portrait.hidden=true};
        portrait.src='armory-image?url='+encodeURIComponent(p.profileImage)+(liveAt===current.at?'&observation='+encodeURIComponent(current.at):'');
      }
      const identity=node('div','arm-identity');identity.append(node('small','arm-title',p.titleName),node('h1','',p.characterName));
      const meta=node('div','arm-meta');const cls=node('img');cls.src=who?base+'combat-'+(CLASS_ICON[p.className]||'ranger')+'.webp':base+'ranger.webp';cls.alt='';
      meta.append(cls,node('strong','',p.className),node('span','','Lv. '+(p.characterLevel??'—')),node('b','arm-faction',p.raceName));identity.append(meta,node('div','arm-region',[p.serverName,'Europe',p.legionName].filter(Boolean).join(' · ')));
      function metric(label,value,rank,icon){
        const block=node('div','arm-metric'),v=node('strong');
        if(label==='Combat Power')block.classList.add('arm-combat-power');
        if(icon){const i=node('img');i.src=base+icon+'.webp';i.alt='';v.append(i)}
        v.append(document.createTextNode(label==='Combat Power'?short(value):fmt(value)));if(label==='Combat Power'&&Number(value)>=10000)v.title=fmt(value);block.append(node('small','',label),v);
        if(!rank)return block;
        const foot=node('span','arm-rank',rank);const trophy=node('img');trophy.alt='';trophy.src=base+'rank.webp';foot.prepend(trophy);foot.title=stamp;foot.tabIndex=0;bind(foot,{name:'Community ranking',summary:rank,notes:[stamp]});block.append(foot);return block;
      }
      const identityRow=node('div','arm-identity-row');identityRow.append(portrait,identity);
      head.replaceChildren(artwork,identityRow,metric('Combat Power',p.combatPower,who?'':'#'+reference.ranks.ranger+' Ranger · #'+reference.ranks.server+' Bakarma','power'),metric('Item Level',current.stats.find(x=>x.type==='ItemLevel')?.value,who?'':'#'+fmt(reference.ranks.region)+' Europe'));
      head.append(status);status.title='Time the Companion checked the public profile';
      status.textContent=statusText+' · '+date(current.at);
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
    function group(box,label,rows){
      if(!rows?.length)return;box.append(node('h4','',label));
      for(const row of rows){const line=node('div','arm-tip-line');if(row.icon)line.append(img(row.icon));line.append(node('span','',row.desc||row.name||row));if(row.value!=null)line.append(node('b','',row.value));box.append(line)}
    }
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
      tip.classList.add('arm-item-tip');tip.replaceChildren();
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
      if(at&&at!==current.at)foot.append(node('small','arm-status','Detail saved '+date(at)));
      if(foot.childElementCount)tip.append(foot);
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
      if(kind==='board-link')b.onclick=()=>{boardId=x.id;showFromNav('Daevanion')};
      else bind(b,x,kind);
      return b;
    }
    function section(name,parent=views){
      const article=node('article','card arm-card');article.id='arm-'+active.toLowerCase()+'-'+(name==='Pet & Wings'?'pets-wings':name.toLowerCase().replace(/[^a-z0-9]+/g,'-'));article.append(node('h2','',name));parent.append(article);return article;
    }
    function grid(parent,list,kind){const g=node('div','arm-grid');for(const x of list)g.append(tile(x,kind));parent.append(g);return g}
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
    function arcanaTraining(skill,breakdown){
      if(!breakdown.complete||!skill||!['Active','Passive'].includes(skill.category))return null;
      const parts=breakdown.sources.get(skill.name)||[];
      const cards=parts.filter(p=>p.kind==='arcana').reduce((n,p)=>n+p.n,0);
      const base=skill.skillLevel-parts.reduce((n,p)=>n+p.n,0);
      if(!cards||base<1||base>10)return null;
      const potential=skill.skillLevel+10-base;
      const margin=level=>level<20?(20-level)+' short':Math.min(cards,level-20)+' removable';
      return {base,potential,now:margin(skill.skillLevel),trained:margin(potential)};
    }
    function skillRows(card,list,full=false){
      const prefix=document.documentElement.hasAttribute('data-mobile-app')?'mobile-':'dc-';
      const part=(tag,cls,label)=>node(tag,prefix+cls,label);
      const box=part('div','skills'),legend=part('div','sk-legend'),rows=[];
      box.style.setProperty('--sk-gear','#5fc38a');
      for(const [k,t] of [['base','Base'],['board','Daevanion'],['arcana','Arcana'],['gear','Gear']])legend.append(part('span','sk-'+k,t));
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
          const line=(k,label,n)=>{const r=part('div','sk-line '+prefix+'sk-'+k);r.append(node('span','',label),node('b','',n));more.append(r)};
          const total=()=>{line('total',!x.acquired?'Not learned':x.category==='Passive'?'Total · passive':x.equip?'Total · equipped':'Total · not equipped','Lv. '+x.skillLevel);
            if(x.needLevel)line('required','Required level',x.needLevel);
            if(skillNotes[x.id]){const b=button('Skill details');bind(b,x);more.append(b)}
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
    function boardRows(){return current.boards.map(x=>({...x,summary:x.openNodeCount+' / '+x.totalNodeCount+' nodes · '+x.openPercent+'%',notes:[x.open?'Board unlocked':'Board locked']}))}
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
      top.append(presets,counters);board.append(rail,dial);context.append(top,board);layout.append(context,panel);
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
      panel.append(modes,detail);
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
      const top=node('div','gi-top'),body=node('div'),desc=node('small','arm-note');
      let selected=gearTab.get(owner)??guess??0;
      const tabs=slidingTabs(gearLabels,selected,i=>{selected=i;gearTab.set(owner,i);draw()});
      top.append(tabs,desc);card.append(top,body);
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
          return {name:swap[0],icon:'https://assets.playnccdn.com/static-aion2-gamedata/resources/'+swap[1]+'.png',summary:swap[2]+' · Preview',grade:x.slotPos>=23?'Special':'Unique',preview:true};
        });
        const equipment=node('div','arm-grid');body.append(equipment);
        for(const x of items)equipment.append(x.preview?tile(x):tile(x,'item'));
        if(!items.some(x=>Number(x.slotPos)===46||x.slotPosName==='Arcana6'||/^Scales\b/i.test(x.name))){
          const empty=button('',()=>showFromNav('Arcana'));empty.className='arm-tile gi-scales';
          const copy=node('span','arm-tile-copy');copy.append(node('strong','arm-name','Scales'),node('small','','Arcana 6 · Not on profile'));
          empty.append(node('span','arm-tile-art','⚖'),copy);equipment.append(empty);
        }
        for(const key of ['wing','pet']){const x=source.companions?.[key];if(x?.name)equipment.append(tile({...x,summary:key==='wing'?'Wings':'Pet · Lv. '+x.level}))}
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
      const block=name=>section(name,layout);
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
        note.append(source,skins.length?' · Profile skins may differ from your visible outfit.':' · No skins reported.');
        appearance.append(note);
        if(skins.length)grid(appearance,skins);
      }
      const attrs=block('Attributes'),basic=current.stats.filter(x=>x.type!=='ItemLevel');
      for(const [label,rows] of [['Attributes',basic.slice(0,6)],['Divine stats',basic.slice(6)]]){
        if(label==='Divine stats')attrs.append(node('h3','',label));const g=node('div',label==='Divine stats'?'arm-stat-grid arm-divine':'arm-stat-grid');
        for(const x of rows){const b=node('button','arm-stat');b.type='button';const si=node('span','arm-stat-icon');si.setAttribute('aria-hidden','true');
          const iconFile='stat-'+(label==='Divine stats'?'lords-':'')+encodeURIComponent(x.type.toLowerCase())+'.webp';
          si.style.setProperty('--stat-image','url("'+base+iconFile+'")');const copy=node('span','arm-stat-text');copy.append(node('small','',x.name.replace(' [',' · ').replace(']','')));
          if(label==='Divine stats'){copy.append(node('span','arm-stat-effect',x.statSecondList?.[0]));const scale=node('meter');scale.min=0;scale.max=Math.max(...rows.map(stat=>stat.value),1);scale.value=x.value;b.append(si,copy,scale)}else b.append(si,copy);
          b.append(node('strong','',x.value));bind(b,{name:x.name,summary:String(x.value),notes:x.statSecondList||[]});g.append(b)}attrs.append(g)}
      const deck=grid(block('Arcana'),gear.filter(x=>x.slotPos>=41),'item');
      if(!gear.some(x=>Number(x.slotPos)===46||x.slotPosName==='Arcana6'||/^Scales\b/i.test(x.name)))deck.append(button('Scales · View Arcana',()=>showFromNav('Arcana')));
      grid(block('Pet & Wings'),Object.entries(current.companions).filter(([,x])=>x?.name).map(([k,x])=>({...x,summary:human(k)+(x.level?' · Lv. '+x.level:'')})));
      const sk=block('Skills');skillRows(sk,current.skills.filter(x=>x.acquired&&x.category!=='Dp'));sk.append(button('All skills  →',()=>showFromNav('Skills')));
      grid(block('Equipped Stigmas'),skills(current.skills.filter(x=>x.equip&&x.category==='Dp')));
      const bd=block('Daevanion');grid(bd,boardRows().map(x=>({...x,summary:x.openNodeCount+' / '+x.totalNodeCount+' Nodes'})),'board-link');bd.append(button('All boards  →',()=>showFromNav('Daevanion')));
      const tt=block('Titles');grid(tt,titleRows());tt.append(button('All titles  →',()=>showFromNav('Titles')));
    }
    function boards(){
      const card=section('Daevanion'),layout=node('div','arm-board-layout'),choices=node('div','arm-board-picker');
      const center=node('div','arm-board-panel'),effects=node('div','arm-board-effects');
      const all=boardRows(),initial=all.find(b=>b.id===boardId)||all[0];
      if(!initial){info(card,'No public boards yet.');return}
      choices.append(node('small','arm-note',all.reduce((n,b)=>n+b.openNodeCount,0)+' nodes unlocked'));
      for(const board of all){
        const choice=button('',()=>select(board));choice.setAttribute('aria-label',board.name);
        const meter=node('progress');meter.max=100;meter.value=board.openPercent;
        choice.append(node('strong','',board.name),node('span','',board.openPercent+'%'),meter,node('small','',board.openNodeCount+' / '+board.totalNodeCount+' nodes'));choices.append(choice);
      }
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
        heading.id='arm-board-name';title.append(heading,node('small','',x.openNodeCount+' / '+x.totalNodeCount+' nodes · '+width+'×'+height));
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
    function rollAdvice(a,x,mode,sample,names,skillCap){
      const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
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
      const support=l=>counts.get(norm(l.name))||0;
      const priority=l=>Number(wanted.has(norm(l.name)))*2+support(l)/Math.max(1,size);
      const prefer=(l,r)=>priority(r)-priority(l)||(votes.get(norm(r.name))||0)-(votes.get(norm(l.name))||0);
      const protect=new Set();
      if(guides[0]?.[2])protect.add(norm(guides[0][2]));
      for(const l of a.lines){
        const key=norm(l.name);
        if(wanted.has(key)||protect.has(key)||(!guides.length&&(l.standing==='best'||l.status==='best'||l.share>=90))){
          protect.add(key);l.retain=true;
        }
      }
      // Preserve verified odds only for the precise allowed outcomes on this item.
      // Recalculate the total when some targets are not slot priorities.
      const original=a.plans.length;
      a.plans=a.plans.filter(p=>!protect.has(norm(p.line)));
      for(const plan of a.plans){
        if(guides.length&&plan.targets.length){
          const best=plan.targets.filter(t=>wanted.has(norm(t.name)));
          if(best.length!==plan.targets.length){
            plan.targets=best;plan.chance=best.reduce((n,t)=>n+t.chance,0);
            plan.gain=best.reduce((n,t)=>n+t.chance*(t.share||0),0);
            delete plan.also;
          }
          if(plan.also&&!wanted.has(norm(plan.also.target.name)))delete plan.also;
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
        usage:counts.has(key)?100*counts.get(key)/size:undefined
      })).sort((l,r)=>prefer(l,r)||(referenceRanks.get(norm(l.name))??Number.MAX_SAFE_INTEGER)-(referenceRanks.get(norm(r.name))??Number.MAX_SAFE_INTEGER));
      const positions=new Map();
      a.bis.forEach((t,i)=>{t.position=i+1;positions.set(norm(t.name),t.position)});
      for(const plan of a.plans)plan.targets=plan.targets.map(t=>({...t,position:positions.get(norm(t.name))}));
      if(!a.plans.length&&(a.needsReview||guides.length||a.observation)){
        const weaker=a.lines.filter(l=>!l.retain).sort((l,r)=>support(l)-support(r));
        let freeSkills=Number.isInteger(skillCap)?skillCap-a.lines.filter(l=>l.retain&&l.kind==='skill').length:Infinity;
        const missing=a.bis.filter(l=>wanted.has(norm(l.name))).filter(l=>{
          if(!skills.has(norm(l.name)))return true;
          if(freeSkills<=0)return false;
          freeSkills--;return true;
        });
        const count=Math.min(weaker.length,missing.length);
        a.targets=[];
        if(count){
          a.goals=missing.slice(0,count);
          a.needsReview=true;
          a.note='Slot priorities · Confirm the available rolls on this item before using Sync.';
          a.reason='Target '+a.goals.map(t=>t.name).join(' · ');
          // Match a skill to another skill first when the piece is at its cap.
          const options=weaker.slice();
          for(const t of a.goals){
            const skill=skills.has(norm(t.name));
            const candidate=options.find(l=>(l.kind==='skill')===skill)||options[0];
            options.splice(options.indexOf(candidate),1);
            candidate.review=true;candidate.targetIndex=t.position;t.target=true;
          }
        }else if(!weaker.length||wanted.size){
          a.reason=null;a.needsReview=false;
          a.note='No higher priority roll missing for this slot.';
        }else{
          a.reason='No clear upgrade';
          a.note=!a.observation?'Waiting for more same-class equipment readings ('+size+'/10).':'No stronger replacement identified for the remaining rolls.';
        }
      }
      return a;
    }

    function dailyAdvice(x,data,rule,mode,names=rollNames()){
      const a=window.XianRangerRankings.advise(x,data,rule,syncPools[x.id],mode);
      const sample=window.XianContent?.rangerSample?.(x.slotPos,x.id,current.profile.characterName,current.profile.className);
      return rollAdvice(a,x,mode,sample,names,data.subSkillCountMax);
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
      if(!stats.length&&!skills.length)return node('p','arm-note',data.subStatCount===0&&data.subSkillCountMax===0?'Fixed effects · No reroll needed.':'No readable rolls.');
      const sample=window.XianContent?.rangerSample?.(x.slotPos,x.id,s.profile.characterName,s.profile.className);
      const lines=[...stats.map(l=>({...l,kind:'stat'})),...skills.map(l=>({...l,kind:'skill'}))];
      // Never use Ranger builds or their probability tables for another class.
      const ranger=s.profile.className==='Ranger';
      if(!ranger){
        if(sample?.basis!=='class-slot'||Date.now()-Date.parse(sample.at)>2*86400000)return node('p','arm-note','Waiting for '+s.profile.className+' data.');
        const usable=sample.regions.reduce((sum,r)=>sum+r.usable+(r.peerCount||0),0);
        if(usable<10)return node('p','arm-note','Too few matching '+s.profile.className+' items ('+usable+'/10).');
      }
      const a=rollAdvice({lines,plans:[],needsReview:true},x,ranger?benchmarkMode:'class',sample,names,data.subSkillCountMax);
      const keep=lines.filter(l=>l.retain).map(l=>l.name);
      const tips=[];
      if(keep.length)tips.push('Keep '+keep.join(' · '));
      if(a.goals)tips.push('Target '+a.goals.map(t=>t.name).join(' · '));
      return node('p','arm-note',tips.join(' / ')||'No verified upgrade yet.');
    }
    // A completed PC observation or a phone sync updates the existing advice.
    let redrawRangers=null,adviceTimer;
    window.addEventListener('xian-rangers',()=>{
      clearTimeout(adviceTimer);
      adviceTimer=setTimeout(()=>{if(active==='Upgrades')redrawRangers?.()},180);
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
      if(plan)summary.append(node('b','arm-gain',pct(plan.chance*100)+' per Sync'));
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
        add(left,line,0,first?'Reroll':next?'Option':line.review?'Reroll '+line.targetIndex:check?'—':'Keep',first||line.review?'reroll':next?'later':check?'check':'keep');
      }
      if(a.observation)note(left,a.observation.size+' items · All names and grades · '+a.observation.regions.map(r=>r.region+' '+r.usable).join(' · '));
      if(!a.lines.length)note(left,'Rolls unavailable');
      if(a.bis?.length){
        right.classList.add('arm-bis-list');
        if(!a.bis.some(t=>Number.isFinite(t.usage)))right.classList.add('arm-actions-only');
        head(right,'BiS stats','Status');
        for(const t of a.bis)add(right,t,t.position,t.target?'Target':'',t.target?'target':'alternative');
      }else{
        right.append(node('strong','roll-advice','BiS stats'));
        note(right,a.note||'No verified priorities for this slot yet.');
      }
      if(plan){
        const odds=node('details','arm-sync-odds');
        odds.append(node('summary','','Sync chances'));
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
        a.swaps.forEach((swap,i)=>preview.append(node('div','arm-arc-target',(i+1)+'. '+swap.line+' → '+swap.target)));
        box.append(preview);
      }
      card.append(box);
    }


    // Other classes combine their own equipment limits and same-class daily observations.
    async function equipmentUpgrades(){
      const s=current,v=version,card=section('Equipment upgrades'),advice=[],names=rollNames();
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
      if(v===version)count.textContent=upgrades+' of '+gear.length+' items below their limit'+(unverified?' · '+unverified+' unverified':'');
    }
    async function upgrades(){
      if(current.profile.className!=='Ranger')return equipmentUpgrades();
      const v=version,s=current,ref=benchmarks[benchmarkMode];
      const labels=section('Soul lines'),switcher=node('div','arm-board-choices');
      for(const [mode,text] of [['pve','PvE'],['pvp','PvP']]){const b=button(text,()=>{benchmarkMode=mode;show('Upgrades')});b.setAttribute('aria-pressed',String(mode===benchmarkMode));switcher.append(b)}
      const power=node('details','arm-power-source'),summary=node('summary'),explanation=node('div','arm-note');
      power.append(summary,explanation);labels.append(switcher,power);
      function showSource(){
        const model=powerNote(s);
        summary.textContent='Ranger CP · '+(model.counts||'Waiting for ranked data');
        explanation.textContent=(model.detail||model)+'\nHighest Combat Power among Rangers indexed on public Shugo.GG server boards. Gear from NCSOFT. Both play modes count. Equipped shows how often a roll appears on items of this type.';
      }
      const gear=s.gear.filter(rollSlot);
      const slots=[...new Set([...Object.keys(ref.pieces),'Bracelet1'])],items=slots.map(key=>gear.find(x=>x.slotPosName===key)).filter(Boolean);
      const gridBox=node('div','arm-grid arm-rated-grid');labels.append(gridBox);
      const entries=items.map(x=>{const b=tile(x,'item');gridBox.append(b);return {x,b}});
      const arcana=gear.filter(x=>ref.cards[x.slotPosName]||x.slotPos===46||/^(Arcana6|Scales)$/i.test(x.slotPosName));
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
        const expanded=new Map([...reports.querySelectorAll('.arm-recommend')].map(e=>[e.dataset.slot,e.open]));
        const focus=document.activeElement?.closest('.arm-recommend')?.dataset.slot;
        const focusedCard=document.activeElement?.closest('.arm-arcana-gallery button')?.dataset.slot;
        showSource();reports.replaceChildren();labels.querySelector('.arm-resonance')?.remove();
        status();
        const fresh=e=>results.get(e.x)?.at===s.at;
        const priority=entries.filter(e=>fresh(e)&&e.a?.plans.length).sort((a,b)=>window.XianRangerRankings.priorityOrder(a.a,b.a)||a.x.slotPos-b.x.slotPos);
        function routes(title,rows,first,caption){
          const c=section(title,reports);c.querySelector('h2').append(node('small','arm-count xian-count-badge',String(rows.length)));
          info(c,caption);rows.forEach((e,i)=>recommendation(c,e,i+1,first&&i===0));
        }
        const suggestions=entries.filter(e=>fresh(e)&&e.a?.goals?.length&&!e.a.plans.length);
        const upgrades=[...priority,...suggestions];
        if(upgrades.length)routes('Upgrade priority',upgrades,true,'BiS stats lists only missing rolls, highest priority first. Red marks the roll to replace. Check available targets in game before using Sync.');
        const unverified=entries.filter(e=>fresh(e)&&e.a?.needsReview&&!upgrades.includes(e));
        if(unverified.length)routes('Awaiting data',unverified,false,'These rolls have no confirmed replacement yet.');
        const kept=entries.filter(e=>fresh(e)&&e.a&&!e.a.needsReview&&!e.a.plans.length);
        if(kept.length)routes('Keep for now',kept,false,'These items have no clear next upgrade in this comparison. Expand to check their rolls.');
        const cards=section('Arcana',reports);info(cards,'Allyria’s Season 2 goals are shown first. Comparisons below use historical KR samples.');const gallery=node('div','arm-arcana-gallery'),g=node('div','arm-arcana-grid');cards.append(gallery,g);
        const selected=arcana.some(x=>x.slotPos===arcanaSlot)?arcanaSlot:arcana[0]?.slotPos;
        function pick(pos){
          arcanaSlot=pos;
          gallery.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.slot)===pos)));
          g.querySelectorAll('.arm-arcana-report').forEach(c=>{c.hidden=Number(c.dataset.slot)!==pos});
        }
        for(const x of arcana){const r=results.get(x),sample=/Punish|Protect|Indomit/i.test(x.name)?null:ref.cards[x.slotPosName],block=node('article','arm-arcana-report');
          block.dataset.slot=x.slotPos;block.hidden=x.slotPos!==selected;
          const select=tile(x,'item',sample?.partName||(x.slotPos===46?'Scales':x.slotPosName));select.dataset.slot=x.slotPos;select.setAttribute('aria-pressed',String(x.slotPos===selected));
          select.onclick=()=>{closeTip();pick(x.slotPos)};gallery.append(select);
          block.append(node('h3','',x.name));
          const goal=["Chalice of Vigor · Deadshot +20, Gale Arrow +16","Parchment of Vigor · Drill Dart +20, Burst Arrow +20","Compass of Punishment · Deadshot +20, Gale Arrow +16, Arrow Scattershot +16","Bell of Punishment · Hunter’s Resolve +4","Mirror of Punishment · Focused Eye +4, Hunter’s Soul +3","Scales of Punishment · Deadshot or Drill Dart +20, Burst Arrow +20"][x.slotPos-41];
          if(goal)block.append(node('p','arm-note','Season 2 PvE goal · '+goal));
          block.append(slotAdvice(x,r,s,names));
          if(!sample){
            block.append(node('p','','Season 2 · No verified benchmark for this card.'));
            for(const t of r?.data?.subSkills||[])block.append(node('p','',t.name+' +'+t.level));
            g.append(block);continue;
          }
          if(r){
            const observed=new Map([...sample.lines,...sample.best].map(t=>[t.name,t]));
            const skills=r.data.subSkills||[],best=new Set(sample.best.map(t=>t.name)),held=skills.filter(t=>best.has(t.name)).length;
            const matches=sample.id===x.id && sample.enchant===x.enchantLevel && skills.length===sample.lines.length && skills.every(t=>sample.lines.some(l=>l.name===t.name&&l.level===t.level));
            const verdict=matches?({meta:'On meta',keep:'Keep',craft:'Craft a new card',unique:'Upgrade grade',enchant:'Enhance'})[sample.verdict]:null;
            const summary=node('span','arm-arc-fit');summary.append(node('b','','◆'.repeat(held)+'◇'.repeat(Math.max(0,best.size-held))),node('small','',held+' of '+best.size+' best skills'));select.append(summary);
            for(const t of skills){const row=node('span','arm-arc-skill');row.dataset.best=String(best.has(t.name));
              const source=observed.get(t.name)?.icon||t.icon||s.skills.find(skill=>skill.name===t.name)?.icon;if(source)row.append(img(source));
              const copy=node('span');copy.append(node('strong','',t.name),pips(t.level,observed.get(t.name)?.levelMax||4));row.append(copy);select.append(row)}
            const footer=node('span','arm-arc-verdict',verdict||'Current rolls');footer.dataset.meta=String(matches&&sample.verdict==='meta');select.append(footer);

            if(matches&&['keep','craft'].includes(sample.verdict)&&Number.isFinite(sample.beats))info(block,'Chance for a crafted card to improve the skill mix · '+pct(sample.beats*100));
            block.append(node('h4','','Best '+best.size+' on a '+sample.partName+' · top Rangers'));const targets=node('div','arm-arc-targets');
            for(const t of sample.best){const line=node('div','arm-arc-target');const owned=skills.find(s=>s.name===t.name),meter=node('progress');meter.max=100;meter.value=t.share||0;
              if(t.icon)line.append(img(t.icon));line.append(node('strong','',t.name),meter,node('span','',pct(t.share)),node('small','',owned?'✓ On yours':'Missing'),pips(owned?.level||0,4));targets.append(line)}block.append(targets);
            if(r.at!==s.at)info(block,'Rolls saved '+date(r.at));
          }else info(block,'Card details unavailable.');g.append(block)}
        if(focusedCard)gallery.querySelector('[data-slot="'+focusedCard+'"]')?.focus({preventScroll:true});
        for(const box of reports.querySelectorAll('.arm-recommend')){if(expanded.has(box.dataset.slot))box.open=expanded.get(box.dataset.slot);if(oddsOpen.has(box.dataset.slot))box.querySelector('.arm-sync-odds')?.setAttribute('open','');if(box.dataset.slot===focus)box.firstElementChild.focus({preventScroll:true})}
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
        const lines=node('div','xa-lines','Loading effects…');box.append(tile(x,'item',gradeName(x.grade)),lines);
        details('item',x).catch(()=>null).then(result=>{
          if(v!==version||s!==current)return;
          const d=result?.data;lines.replaceChildren();
          if(!d){lines.textContent='Card details unavailable';return}
          detailsBySlot[i]=d;renderEffects();
          if(result.at!==s.at)lines.append(node('small','','Saved details · '+date(result.at)));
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
      if(!s||!cards.some(Boolean))return;
      const notes=node('div','xa-training');
      deck.append(notes);
      // A stale item may still be useful as a preview, but never mix it into skill advice.
      loadout().then(data=>{
        if(!data||s!==current||v!==version||!deck.isConnected)return;
        const breakdown=skillSources(data),seen=new Set(),rows=[];
        let partial=!breakdown.complete;
        if(!partial)for(const card of cards.filter(Boolean)){
          for(const k of data.detail('item',card)?.subSkills||[]){
            const skill=arcanaSkill(s,k);
            if(!skill){partial=true;continue}
            if(seen.has(skill.name))continue;
            seen.add(skill.name);
            const plan=arcanaTraining(skill,breakdown);
            if(!plan){partial=true;continue}
            if(plan.base===10)continue;
            rows.push({skill,plan});
          }
        }
        if(rows.length){
          notes.append(node('strong','','Below base Lv. 10'),node('small','',
            'Arcana levels you can remove and keep Lv. 20 across all cards. Full training assumes enough skill points and character level.'));
          rows.sort((a,b)=>b.skill.skillLevel-a.skill.skillLevel);
          for(const {skill,plan} of rows){
            const r=node('div','xa-training-row');
            r.append(node('b','',skill.name),node('span','','Base '+plan.base+'/10'),
              node('span','','Lv. '+skill.skillLevel+' · '+plan.now),
              node('span','','At 10/10 → Lv. '+plan.potential+' · '+plan.trained));
            notes.append(r);
          }
        }
        if(partial)notes.append(node('small','','Some skill sources are incomplete. Refresh your character to check base levels.'));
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

    function show(name){
      stopInsight();stopInsight=()=>{};
      panSync.watch(()=>{});
      if(panPicker){panPicker.close();panPicker.remove();panPicker=null}
      if(name==='Alts'&&active===name&&views.querySelector('.rr-armory'))return;
      active=name;root.classList.toggle('arm-show-alts',name==='Alts');version++;closeTip();views.replaceChildren();
      controls.forEach((b,i)=>b.setAttribute('aria-pressed',String(tabs[i]===name)));if(name==='Alts'){window.XianRoster.armory(views,img);return}
      if(name==='Arcana')return arcanaPage();
      if(name==='Genus Insight')return insightPage();
      if(name==='Stats')return statsPage();
      if(name==='Pantheon')return void pantheonPage();
      if(!current)return;
      if(name==='Overview')overview();
      else if(name==='Daevanion')boards();
      else if(name==='Upgrades')upgrades();
      else if(name==='Skills'){
        for(const category of new Set(current.skills.map(x=>x.category))){
          const card=section(category==='Dp'?'Stigma skills':category+' skills');
          skillRows(card,current.skills.filter(x=>x.category===category),true);
        }
        if(!current.skills.length)info(section('Skills'),'No public skills yet.');
      }
      else if(name==='Titles'){const card=section('Equipped titles');if(current.profile.titleName)info(card,current.profile.titleName+' · Displayed title');grid(card,titleRows());if(current.titles.ownedCount!=null&&current.titles.totalCount!=null)info(card,current.titles.ownedCount+' / '+current.titles.totalCount+' titles collected');else if(!current.titles.titleList.length)info(card,'No title data available yet.')}
      else{const card=section('Progress history');for(let i=history.length-1;i>=0;i--){const h=history[i],line=node('div','arm-history');line.append(node('strong','',date(h.at)),node('span','','Combat Power '+fmt(h.cp)+' · Item Level '+fmt(h.level)));if(i){const prev=new Map(history[i-1].gear.map(x=>[x[0],x]));for(const g of h.gear){const old=prev.get(g[0]);if(JSON.stringify(old)!==JSON.stringify(g))line.append(node('small','',[old,g].filter(Boolean).map(v=>v[1]+' +'+v[2]+' ✦'+v[3]).join(' → ')))}for(const old of prev.values())if(!h.gear.some(g=>g[0]===old[0]))line.append(node('small','',old[1]+' · Unequipped'))}card.append(line)}}
    }
    async function init(){
      [seed,images,benchmarks,skillNotes,reference,syncPools]=await Promise.all(['profile','images','ranger-benchmarks','skill-notes','reference','ranger-sync-pools'].map(k=>json(base+k+'.json')));
      if(!valid(seed))throw Error();const cached=read('profile');current=valid(cached)&&Date.parse(cached.at)>Date.parse(seed.at)?cached:seed;
      statusText=current===seed?'Bundled NCSOFT profile':'Saved NCSOFT profile';record(current);hero();show(active);
    }
    let request=null,lastSuccess=0;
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
      if(busy || !force && current && (Date.now()-attempt<60000 || (active!=='Upgrades'||liveAt===current.at)&&Date.now()-Date.parse(current.at)<900000))return;
      if(force && Date.now()-lastManual<5000){if(current)status.textContent='Last check · '+date(current.at);return lastSuccess>=lastManual;}
      busy=true;attempt=Date.now();if(force)lastManual=attempt;refresh.disabled=true;if(force)status.textContent='Refreshing profile…';
      try{const fresh=await json(live('profile',force?'refresh=1':''));if(selection!==characterChange)return;if(!valid(fresh))throw Error();
        const unchanged=active!=='Upgrades'&&current!==seed&&same(fresh,current)&&!force;
        liveAt=fresh.at;rememberEquipment(fresh,who);store('profile',fresh);record(fresh);statusText='NCSOFT profile';
        if(unchanged){
          current.at=fresh.at;status.textContent=statusText+' · '+date(fresh.at);
          const source=views.querySelector('.arm-skin-source');if(source)source.textContent=skinSource();
        }
        else{current=fresh;detailCache.clear();inflight.clear();redraw()}
        lastSuccess=Date.now();return true;
      }catch{if(selection!==characterChange)return;statusText='Offline · saved profile';if(current)hero();else if(who)showLocalAlt(false);return false}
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
    // Switch the whole page (every tab) to another character; the main is XIAN.
    async function setCharacter(name){
      name=name&&name!=='XIAN'?name:null;
      if(!ready)ready=init().catch(e=>{ready=null;throw e});
      try{await ready}catch{return}
      if(name===who&&current)return;
      who=name;characterChange++;version++;closeTip();detailCache.clear();inflight.clear();liveAt='';attempt=0;lastManual=0;lastSuccess=0;boardId=undefined;
      history=read('history');history=Array.isArray(history)?history.filter(r=>r&&Array.isArray(r.gear)&&Number.isFinite(Date.parse(r.at))).slice(-100):[];
      const cached=read('profile');
      if(!who){current=valid(cached)&&Date.parse(cached.at)>Date.parse(seed.at)?cached:seed;statusText=current===seed?'Bundled NCSOFT profile':'Saved NCSOFT profile'}
      else{current=valid(cached)?cached:null;statusText='Saved NCSOFT profile'}
      root.dataset.armoryCharacter=who||'';
      if(current){hero();show(active)}else{showLocalAlt(true);if(['Pantheon','Arcana','Genus Insight','Stats'].includes(active))show(active);else views.replaceChildren()}
      // Switching shows the stored copy at once. It is fetched again only when older than 15 minutes
      // (the background refresh usually keeps it newer), and then redrawn only if something changed.
      busy=false;refresh.disabled=false;await update(false);
    }
    return {loadout,askProfile,setCharacter,prefetch,currentProfile:()=>current?.profile,character:()=>who,refresh:()=>update(true),open:()=>{onVisible();refreshTimer??=setInterval(onVisible,60000)},close:()=>{clearInterval(refreshTimer);refreshTimer=null;closeTip()}};

  }
  return {mount,bindPinnedControl};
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
    if(panels.some(([panel])=>!panel.hidden)&&!e.target.closest('.at-layer-tools'))showPanel(null);
  });
  $('.at-layer-tools').onkeydown=e=>{
    if(e.key!=='Escape')return;
    const open=panels.find(([panel])=>!panel.hidden);
    if(open){showPanel(null);open[1].focus()}
  };
  const worlds=new Map(data.worlds.map(w=>[w.id,w]));
  const worldIds=new Map(data.worlds.flatMap(w=>[w.id,...w.aliases].map(id=>[id,w])));
  const playerDot=$('.at-player-dot'),status=$('.at-live-status');
  const popup=location.pathname==='/atlas-window';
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
  function centerOnPlayer(){
    if(!visible||!player||routeDraft||drag||resumeFollowTimer)return;
    if(world!==player.map){focused=null;changeWorld(player.map.id)}
    center=[...player.point];redraw();
  }
  // Browsing is temporary. Only the Follow button changes the saved preference.
  function browseMap(){
    if(!pref.follow)return;
    clearTimeout(resumeFollowTimer);
    resumeFollowTimer=setTimeout(()=>{resumeFollowTimer=0;if(pref.follow)centerOnPlayer()},5000);
  }
  function here(){return player&&player.map===world?player.point:null}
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
    const label=point?(player.quality==='estimated'?'Estimated character position':player.quality==='last-known'?'Last known position · waiting for a fresh location':'From your character'):player?'Character in '+player.map.name:'Waiting for character position';
    if(playerDot.getAttribute('aria-label')!==label)playerDot.setAttribute('aria-label',label);
    if(status.firstChild.textContent!==label)status.firstChild.textContent=label;
    status.lastChild.hidden=!player;
  }
  function acceptPosition(fix){
    const map=worldIds.get(fix?.world);
    const point=map&&Number.isFinite(fix.x)&&Number.isFinite(fix.y)
      ?[(fix.x-map.origin[0])*100/map.span[0],(fix.y-map.origin[1])*100/map.span[1]]:null;
    const next=point&&point.every(v=>v>=0&&v<=100)?{map,point,quality:fix.quality||'confirmed',radius:Number.isFinite(fix.radius)?Math.max(0,fix.radius):0,
        heading:Number.isFinite(fix.heading)?fix.heading:null,camera:Number.isFinite(fix.camera)?fix.camera:null}:null;
    const samePoint=player?.map===next?.map&&player?.point[0]===next?.point[0]&&player?.point[1]===next?.point[1];
    if(samePoint&&player?.radius===next?.radius&&player?.heading===next?.heading&&player?.camera===next?.camera&&player?.quality===next?.quality)return;
    player=next;
    if(!samePoint)updatePlaceTitle();
    if(player&&!resumeFollowTimer&&!drag&&(pref.follow||followWorld&&pref.sort==='Nearest')&&player.map!==world&&!routeDraft){
      focused=null;changeWorld(player.map.id);return;
    }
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
      positionPending=false;lastReply=performance.now();acceptPosition(message.fix);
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
    if(visible){refresh();redraw()}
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
      if(worldIds.get(cube.world)!==world||!Number.isFinite(cube.x)||!Number.isFinite(cube.y))continue;
      const [x,y]=screen([(cube.x-world.origin[0])*100/world.span[0],(cube.y-world.origin[1])*100/world.span[1]]);
      const large=cube.look==='large',size=(large?29:22)*pref.markerSize/100;
      if(x< -size||y< -size||x>width+size||y>height+size)continue;
      ctx.beginPath();ctx.arc(x,y,size*.53,0,Math.PI*2);ctx.fillStyle='#16202b';ctx.fill();
      ctx.lineWidth=large?2.5:1.5;ctx.strokeStyle=large?'#bd93ff':'#f3bf64';ctx.stroke();
      const im=symbol('assets/atlas/cube-'+(cube.look==='red'?'red':'gold')+'.png');
      if(im)ctx.drawImage(im,x-size/2,y-size/2,size,size);
      hit.push({x,y,radius:size*.55,label:large?'Large Hidden Cube · 5 keys':cube.look==='gold'?'Golden Hidden Cube · 1 key':'Hidden Cube · 1 key'});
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
      available=true;bosses();refresh();if(focus)focusPet(focus);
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
    const p=r.groups.flatMap(points);
    if(!p.length){notify('No '+r.name+' reported in this area');return}
    browseMap();focused=r;bounds(p);showMarkers();notify(r.name+' · '+p.length+' spawn'+(p.length===1?'':'s'));
  }
  function focusPet(p){const r=rows('Pets').find(r=>r.id===p.id);if(r)focusRow(r)}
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
  ws.onchange=()=>{browseMap();followWorld=false;focused=null;changeWorld(+ws.value)};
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
  canvas.onwheel=e=>{e.preventDefault();changeZoom(Math.exp(-Math.max(-250,Math.min(250,e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?200:1)))*.002),e.offsetX,e.offsetY) };
  canvas.onkeydown=e=>{const step=8/zoom;if(['+','=','-'].includes(e.key))changeZoom(e.key==='-'?.8:1.25);else if(e.key.startsWith('Arrow')){browseMap();center[0]+=e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0;center[1]+=e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0;redraw()}else return;e.preventDefault();if(pref.sort==='Nearest to map center')refresh()};
  canvas.onpointerdown=e=>{if(!world||e.button!==0)return;stopZoom();canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,c:[...center]}};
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
      visible=true;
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
const defaults={border:false,showHeader:true,brand:true,timer:true,showSummary:true,summaryWeight:'700',opacity:100,background:90,stagger:true,ap:true,rank:true,nameEffects:true,hideZero:false,width:380,size:13,rows:5,gap:3,share:true,total:true,colour:true,ping:true,dps:true,
 power:true,grades:true,resources:true,targetDetails:true,crit:false,multi:false,columns:true,icons:true,target:true,footerDamage:false,bold:true,fade:false,
 backdrop:false,scope:'all',players:'party',keep:'next',contrast:'normal',hp:'percent',metric:'damage'};
const choices={summaryWeight:['400','500','600','700','800'], scope:['boss','all','dummy'],players:['party','self','all'],keep:['next','10','30','60','120'],contrast:['normal','strong','soft'],hp:['percent','total','off'],metric:['damage','healing','taken']};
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
 return {fonts,raidAware:true,backdropColor:/^#[0-9a-f]{6}$/i.test(raw.backdropColor)?raw.backdropColor:'#101215',backdropOpacity:bounded(raw.backdropOpacity,10,100,85),borderColor:/^#[0-9a-f]{6}$/i.test(raw.borderColor)?raw.borderColor:null,
 radius:bounded(raw.radius,0,20,4),shadow:bounded(raw.shadow,0,100,0),summarySize:Number.isFinite(raw.summarySize)?bounded(raw.summarySize,10,36,19):null,background:bounded(raw.background,25,100,90),opacity:bounded(raw.opacity,40,100,100),width:bounded(raw.width,280,640,380),size:bounded(raw.size,11,17,13),rows:bounded(raw.rows,1,12,5),
 gap:bounded(raw.gap,0,10,3),
 ...Object.fromEntries(Object.entries(choices).map(([k,values])=>[k,values.includes(raw[k])?raw[k]:defaults[k]])),
 ...Object.fromEntries(Object.keys(defaults).filter(k=>typeof defaults[k]==='boolean').map(k=>[k,typeof raw[k]==='boolean'?raw[k]:defaults[k]]))};
}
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
function render(host,state,opts,preview){
 let reading=preview?demo:state?.reading;
 if(!preview && !reading?.active && !reading?.bossResult && opts.keep!=='next' && reading?.idleSeconds>=15+Number(opts.keep))reading=null;
 const metric=opts.metric,[rateLabel,totalLabel,unit]=metricLabels[metric];
 const members=(reading?.members??[]).filter(m=>(!preview||opts.players!=='self'||m.name==='XIAN') && (reading?.force||m[metric]>0))
   .map(m=>({...m,value:m[metric]??0})).sort((a,b)=>b.value-a.value),seconds=reading?.seconds??0;
 const damage=members.reduce((v,m)=>v+m.value,0),dps=damage/Math.max(1,seconds);
 const box=el('div','cm-meter');box.style.setProperty('--cm-font',opts.size+'px');box.style.width=opts.width+'px';
 for(const [id,,ratio] of textFields){
   const font=opts.fonts[id];box.style.setProperty('--cm-'+id+'-scale',(ratio+font.offset/opts.size)+'em');
   box.style.setProperty('--cm-'+id+'-ink',font.color);box.style.setProperty('--cm-'+id+'-weight',font.bold?'700':'400');
 }
 box.style.setProperty('--cm-panel','rgb(34 38 43 / '+opts.background+'%)');
 box.style.setProperty('--cm-strip','rgb(21 22 25 / '+opts.background+'%)');
 box.style.opacity=opts.opacity/100;
 if(opts.backdrop){const h=opts.backdropColor;box.classList.add('cm-has-backdrop');box.style.background='rgb('+parseInt(h.slice(1,3),16)+' '+parseInt(h.slice(3,5),16)+' '+parseInt(h.slice(5,7),16)+' / '+opts.backdropOpacity+'%)';}
 if(opts.borderColor)box.style.setProperty('--cm-border',opts.borderColor);
 box.dataset.border=String(opts.border);
 box.style.setProperty('--cm-radius',opts.radius+'px');
 if(preview&&opts.shadow&&!document.body.classList.contains('cm-detached'))
   box.style.filter='drop-shadow(0 0 5px rgb(0 0 0 / '+opts.shadow+'%))';
 box.style.gap=opts.gap+'px';box.dataset.contrast=opts.contrast;
 box.classList.toggle('cm-normal-text',!opts.bold);box.classList.toggle('cm-dim',opts.fade&&!preview&&!reading?.active);
 const head=el('header','cm-head'),top=el('div','cm-top');
 const detached=document.body.classList.contains('cm-detached');
 if(opts.brand)top.append(el('span','cm-brand','XIAN COMPANION'));
 if(opts.timer)top.append(el('strong','cm-time',clock(seconds)));
 if(top.childElementCount){
   const status=preview?(detached?'Preview':''):reading?.active?'In combat':reading?.bossResult?'Last boss':members.length?'Last fight':'Live';
   if(status)top.append(el('span','cm-mode',status));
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
   const [icon,colour]=jobs[m.job]??['','#999'];const row=el('div','cm-member');
   row.style.setProperty('--job',opts.colour?colour:'var(--cm-accent)');
   row.style.setProperty('--fill',Math.round(100*m.value/Math.max(1,members[0].value))+'%');
   const who=el('div','cm-who');
   const name=el('b','',m.name);
   if(opts.icons&&icon)who.append(classBadge(m.job,icon));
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
 if(!members.length)box.append(el('p','cm-empty',state?.connected?(metric==='healing'?'Waiting for healing in combat…':metric==='taken'?'Waiting for an incoming hit…':'Waiting for the first hit…'):'Waiting for your character…'));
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
       node.title=title;node.append(img,el('b','',value));foot.append(node);return node;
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
   if(!preview){
     const reset=el('button','cm-fight-reset','↻');reset.type='button';
     reset.title='Reset fight';reset.setAttribute('aria-label',reset.title);
     reset.onclick=()=>bridge?.postMessage('combat-reset');actions.append(reset);
   }
   const dock=el('button','cm-dock','↙');dock.type='button';dock.title='Dock in Companion';dock.setAttribute('aria-label',dock.title);
   dock.onclick=()=>bridge?.postMessage('combat-dock');
   actions.append(dock);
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
function mountHistory(panel){
 let records=[],filter='All';
 const filters=el('div','cm-history-filters'),list=el('div','cm-history-list');
 panel.querySelector('header').append(filters);panel.append(list);
 const date=new Intl.DateTimeFormat(undefined,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
 const sum=r=>r.members.reduce((n,m)=>n+m.damage,0);
 function draw(){
   const opened=new Set([...list.querySelectorAll('details[open]')].map(d=>d.dataset.id));
   list.replaceChildren();const best=new Map();
   const bestByPlayer=new Map();
   for(const r of records){
     best.set(r.target,Math.max(best.get(r.target)??0,sum(r)/r.seconds));
     if(!bestByPlayer.has(r.target))bestByPlayer.set(r.target,new Map());
     const players=bestByPlayer.get(r.target);
     for(const m of r.members)players.set(m.name,Math.max(players.get(m.name)??0,m.damage/r.seconds));
   }
   const shown=records.filter(r=>filter==='All'||r.dummy===(filter==='Training'));
   if(!shown.length){list.append(el('p','cm-history-empty',records.length?'No encounters in this category.':'Your next boss or training dummy encounter will appear here.'));return;}
   for(const r of shown){
     const total=sum(r),dps=total/r.seconds,entry=el('details','cm-fight'),summary=el('summary');
     entry.dataset.id=r.id;entry.open=opened.has(r.id);
     const title=el('span','cm-fight-title');title.append(el('strong','',r.target),el('small','',(r.character?r.character+' · ':'')+date.format(new Date(r.started))+' · '+clock(r.seconds)+' · '+r.members.length+(r.members.length===1?' player':' players')));
     const score=el('span','cm-fight-score');score.append(el('strong','',compact(dps)),el('small','','Party DPS'));
     summary.append(title,score,el('span','cm-chevron',''));entry.append(summary);
     const table=el('table','cm-party-table'),head=table.createTHead().insertRow();
     for(const h of ['Player','DPS','Best DPS¹','Share','Damage','Taken'])head.append(el('th','',h));
     const body=table.createTBody();
     for(const m of r.members){const tr=body.insertRow(),who=el('td','cm-history-name'),job=jobs[m.job];
       if(job){who.style.setProperty('--job',job[1]);who.append(classBadge(m.job,job[0]));}
       who.append(el('span','',m.name));
       if(m.power>0)who.append(' ',powerLabel(m.power));
       tr.append(who);
       for(const value of [compact(m.damage/r.seconds),compact(bestByPlayer.get(r.target).get(m.name)),total?(100*m.damage/total).toFixed(1)+'%':'—',fmt.format(m.damage),fmt.format(m.taken)])tr.append(el('td','',value));
     }
     const wrap=el('div','cm-table-wrap');wrap.append(table);entry.append(wrap);
     entry.append(el('p','cm-best','¹ Best on this target in saved encounters · Party best '+compact(best.get(r.target))+' DPS'));
     list.append(entry);
   }
 }
 for(const name of ['All','Bosses','Training']){
   const b=el('button','',name);b.type='button';b.setAttribute('aria-pressed',String(name===filter));b.onclick=()=>{filter=name;[...filters.children].forEach(n=>n.setAttribute('aria-pressed',String(n===b)));draw()};filters.append(b);
 }
 draw();return items=>{records=items;draw()};
}
function mount(main,sections,after){
 let opts=settings();try{
   const saved=JSON.parse(localStorage.getItem(key))||{};
   if(!saved.raidAware && saved.players==='all'){
     saved.players='party';saved.raidAware=true;localStorage.setItem(key,JSON.stringify(saved));
   }
   opts=settings(saved);
 }catch{}
 let preview=true,state=null,timer=0,active=false,lastReading='',detached=false;
 const section=el('section','section cm-page');section.id='combat-meter';
 const link=el('a');link.href='#combat-meter';link.append(el('span','nav-ico'),el('span','','Combat Meter'));after.after(link);
 section.innerHTML=`<h1 class="desktop-page-title">Combat Meter</h1><p>Track damage, healing and incoming hits for your current character and party.</p>
 <div class="card cm-bar"><strong class="cm-status-text" role="status">Waiting for your character</strong><div class="cm-quick"></div>
</div>
 <div class="cm-grid"><article class="card cm-stage"><header class="cm-stage-head"><div class="cm-bar-actions"><div class="cm-tabs" role="group" aria-label="Meter source"></div><span class="cm-bar-sep" aria-hidden="true"></span>
 <button type="button" class="cm-ghost cm-reset" title="Start a new measurement"><svg class="cm-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg><span>Reset</span></button>
 <button type="button" class="cm-ghost cm-detach" title="Open the meter in its own window"><svg class="cm-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg><span>Detach</span></button>
 <button type="button" class="cm-ghost cm-settings-open" aria-haspopup="dialog"><svg class="cm-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg><span>Settings</span></button></div></header><div class="cm-surface"></div><p class="cm-help" role="status"></p></article></div>
 <article class="card cm-history"><header><div><h2>Encounter history</h2><p>Last 100 boss and training encounters on this PC.</p></div></header></article>
 <dialog class="cm-settings-dialog" aria-label="Meter settings"><article class="cm-options"><header><h2>Meter settings</h2></header></article></dialog>`;
 main.append(section);sections.push(section);
 const find=s=>section.querySelector(s),host=find('.cm-surface'),panel=find('.cm-options'),help=find('.cm-help');
 const showHistory=mountHistory(find('.cm-history'));let historyRevision=-1,requestedRevision=null;
 const dark=()=>document.documentElement.dataset.dashboardTheme==='questlog';
 const positionKey='xian-combat-popup-position';
 const send=(action)=>{
   let position; if(action==='combat-window')try{position=JSON.parse(localStorage.getItem(positionKey))}catch{}
   bridge?.postMessage({action,options:{...opts,preview,dark:dark()},position});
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
 find('.cm-settings-open').onclick=()=>settingsDialog.showModal();
 settingsDialog.addEventListener('pointerdown',e=>{if(e.target===settingsDialog){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)settingsDialog.close()}});
 for(const title of ['Data','Layout','Boss','Footer','Text','Style']){
   const button=el('button','',title),group=el('div','cm-settings-group');button.type='button';
   nav.append(button);panel.append(group);groups[title]=group;
   button.onclick=()=>{for(const [name,content] of Object.entries(groups))content.hidden=name!==title;
     [...nav.children].forEach(b=>b.setAttribute('aria-pressed',String(b===button)));};
 }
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
 function filterControls(parent){
   choose(parent,'scope','Targets',['Bosses','All targets','Target Dummies']);
   choose(parent,'players','Players',['Party / Force','Me','Everyone']);
 }
 filterControls(find('.cm-quick'));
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
 reset.onclick=()=>{opts=settings();save()};
 refreshControls.forEach(fn=>fn());
 find('.cm-detach').onclick=()=>{if(bridge)send(detached?'combat-dock':'combat-window');else help.textContent='Open Companion on Windows to detach the meter.';};
 bridge?.addEventListener('message',({data})=>{
   if(data?.type==='combat-position'){try{localStorage.setItem(positionKey,JSON.stringify({x:data.x,y:data.y}))}catch{}return;}
   if(data?.type==='combat-detached'){detached=data.open;{const d=find('.cm-detach');d.lastChild.textContent=detached?'Dock':'Detach';d.title=detached?'Dock the meter back into Companion':'Open the meter in its own window';d.classList.toggle('on',detached)}return;}
   if(data?.type==='combat-window-status'){help.textContent=data.text;return;}
   if(data?.type==='combat-history'){historyRevision=data.revision;requestedRevision=null;showHistory(data.records);return;}
   if(data?.type!=='combat-state')return;
   if(active&&historyRevision!==data.historyRevision&&requestedRevision!==data.historyRevision){requestedRevision=data.historyRevision;send('combat-history');}
   const status=find('.cm-status-text');status.dataset.live=String(data.connected===true);
   const character=data.character||'Character';
   status.textContent=data.connected?(data.reading?.active?'In combat · '+character:character+' connected · ready for combat'):'Waiting for your character';
   if(data.savePending)status.textContent+=' · history save pending';
   const signature=JSON.stringify(data);state=data;
   if(active&&!preview&&signature!==lastReading)draw();lastReading=signature;
 });
 new MutationObserver(()=>{refreshBorder();send('combat-style')}).observe(document.documentElement,{attributes:true,attributeFilter:['data-dashboard-theme']});
 let initialPreview=false;try{initialPreview=localStorage.getItem('xian-combat-source')==='preview'}catch{}
 select(initialPreview);
 return {open(id){const was=active;active=id===section.id;if(active&&!was&&preview){select(false);return}poll();if(active)draw();}};
}
window.XianCombatMeter={mount};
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
 const newChat=button('New chat',resetChat,'btn ask-new-chat');newChat.prepend(icon('M12 5v14M5 12h14'));heading.append(intro,newChat);page.append(heading);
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
 const setup=el('details','ask-setup'),summary=el('summary','','API connections'),steps=el('div','ask-steps');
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
 const picker=el('input');picker.type='file';picker.accept='image/png,image/jpeg,image/webp,image/gif';picker.multiple=true;picker.hidden=true;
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
  const images=[...files].filter(f=>/^image\/(png|jpeg|webp|gif)$/.test(f.type));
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
  const files=[...(e.clipboardData?.files||[])];if(!files.some(f=>f.type.startsWith('image/')))return;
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
  for(const box of [usageBox,setup])if(box.open&&!box.contains(e.target))box.open=false;
  if(editingChat&&!e.target.closest?.('.ask-history-row'))cancelEdit();
 });
 document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  for(const box of [usageBox,setup])if(box.open){box.open=false;box.querySelector('summary').focus()}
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
    panel.replaceChildren(field,button('Save',save),button('Cancel',close));row.append(panel);field.select();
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

/* Guide data · XIAN's own write-up. Facts were cross-checked on the credited sites; no text, artwork or diagrams are copied.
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

/* Packaged Windows presentation. The public website does not load this file. */
(()=>{'use strict';
if(new URLSearchParams(location.search).get('desktop')!=='1')return;
document.documentElement.dataset.desktopApp='true';
const bridge=window.chrome?.webview,send=(action,extra={})=>bridge?.postMessage({action,...extra});
const main=document.querySelector('main'),nav=document.querySelector('.nav'),hero=document.querySelector('.hero');if(!main||!nav)return;
const sections=['overview','market','progress','checklist','weekly','news','extras','notes'].map(id=>document.getElementById(id)).filter(Boolean);sections.forEach(s=>main.append(s));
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
const armory=window.XianArmory.mount(character);window.XianArmoryPage=armory;
sections.push(character);main.append(character);
const charLink=make('a');charLink.href='#character';charLink.innerHTML='<span class="nav-ico"></span><span>Character</span>';nav.querySelector('a[href="#progress"]').after(charLink);
const atlas=window.XianPetAtlas.mount(main,sections,nav,charLink);
window.XianChecklist?.mount();
const combat=window.XianCombatMeter?.mount(main,sections,charLink);
const ask=window.XianAsk?.mount(main,sections,nav,armory);
const guides=window.XianGuides?.mount(main,sections,nav,nav.querySelector('a[href="#ask-xian"]'));
const menuIcons={'combat-meter':'swords',pets:'paw-print',map:'map',overview:'house','event-timers':'calendar-clock',market:'store',progress:'activity',character:'user-round',checklist:'list-checks',news:'newspaper',extras:'layers',notes:'notebook-pen'};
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
const tickets=card('app-tickets-sync','Available Tickets','assets/xian-app-ticket.png','Remaining entries and extra stock stay separate from completed runs.');for(const [id,name]of [['4','Nightmare'],['101','Daily Dungeon'],['80000001','Ascension Trial']]){const line=make('div','app-sync-line');const label=make('span','',name);label.dataset.staticLabel='';line.append(label);const val=make('span','app-sync-value','Waiting for login data');val.dataset.mode='waiting';val.dataset.ticket=id;line.append(val);tickets.append(line)}const ticketStatus=make('p');ticketStatus.dataset.sync='ticketStatus';tickets.append(ticketStatus);
const arcana=card('app-arcana-sync','Arcana Cards','assets/icons/arcana-card.svg','Your saved counter area is reused when Arcana → Extract is visible.');const arcanaText=make('p');arcanaText.dataset.sync='arcana';arcana.append(arcanaText);const auto=make('label','editor-check'),checkbox=make('input');checkbox.type='checkbox';checkbox.checked=true;checkbox.id='app-arcana-auto';checkbox.onchange=()=>send('arcana-auto',{enabled:checkbox.checked});auto.append(checkbox,make('span','','Automatic Arcana'));arcana.append(auto);const choose=make('button','btn','Change Arcana area');choose.onclick=()=>send('arcana-area');arcana.append(choose);
const world=card('app-world-sync','Game Data Sync','assets/xian-app-activity.svg','These readings refresh when you open their corresponding menus in AION 2.');for(const [key,label,icon]of [['abyss','Abyss ranking','assets/icons/abyss-5-star-officer.webp'],['bosses','Field bosses','assets/xian-app-boss.webp'],['pets','Pet collection','assets/xian-app-pets.svg'],['merchant','Black Cloud Merchant','assets/icons/event-merchant.svg']]){const line=make('div','app-world-line'),img=make('img');img.src=icon;img.alt='';const copy=make('div');copy.append(make('h3','',label));const value=make('p','','Waiting for game data');value.dataset.sync=key;copy.append(value);const help=make('small','app-row-help',({abyss:'Open Abyss rankings with the Ranger filter.',bosses:'Open the field boss list on the world map.',pets:'Open your pet collection after logging in on XIAN.',merchant:'Open Pets, Skins or Special in the merchant shop.'})[key]);help.dataset.staticLabel='';copy.append(help);line.append(img,copy);world.append(line)}
const diagnostic=card('app-reader-tools','Reader tools','assets/xian-app-activity.svg','Detailed diagnostics and secure connection controls remain in the native reader.');for(const [label,action]of [['Reader details & OCR tools','sync'],['App connection','settings'],['Reset Window Size','reset-window']]){const b=make('button','btn',label);b.onclick=()=>send(action);diagnostic.append(b)}
const display=card('app-display-sync','AION 2 display mode','assets/xian-app-activity.svg','Compare 3-second samples on the same route. P95 is the frame duration that 95% of displayed frames stayed within.');
const renderDisplay=window.XianDisplayPanel(display,bridge);
bridge?.addEventListener('message',({data})=>{if(data?.type==='atlas-display-mode')renderDisplay(data)});
window.XianPrivate?.mountPhoneCard(card('app-phone-sync','Phone app','assets/menu/smartphone.svg','Pair your phone to share notes and Daeva Assistant chats. Your Anthropic key stays on each device.'));
sections.push(sync);main.append(sync);
function route(){main.style.visibility='';delete document.documentElement.dataset.nativePage;send('dashboard');
const hash=location.hash.slice(1)||'overview',isBoss=['field-bosses','desktop-bosses'].includes(hash),isEvents=['event-timers','desktop-events'].includes(hash);
for(const {card,anchor}of timerCards){if(isEvents&&card.id==='event-timers')events.querySelector('.desktop-events').append(card);else if(isBoss&&card.id==='field-bosses')bossPage.querySelector('.app-boss-list').append(card);else anchor.after(card)}
const target=document.getElementById(hash),selected=sections.find(s=>s.id===hash||target&&s.contains(target))||sections[0];
if(selected.id==='ask-xian')ask?.open();
for(const s of sections){const hide=isEvents||isBoss||s!==selected&&!(selected?.id==='progress'&&s.id==='weekly');s.classList.toggle('desktop-page-hidden',hide);if(hide)s.style.setProperty('display','none','important');else s.style.removeProperty('display')}
events.classList.toggle('desktop-page-hidden',!isEvents);bossPage.classList.toggle('desktop-page-hidden',!isBoss);hero?.classList.toggle('desktop-page-hidden',isEvents||isBoss||selected.id!=='overview');
for(const a of document.querySelectorAll('.sidebar .nav>a,.desktop-menu-footer>a')){const active=isEvents?a.hash==='#event-timers':isBoss?a.hash==='#desktop-bosses':a.hash==='#'+selected.id;a.dataset.appActive=String(active);a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
for(const b of footer.querySelectorAll('button'))b.classList.toggle('desktop-native-active',b===syncButton&&selected===sync);window.scrollTo(0,0);window.dispatchEvent(new Event('resize'));if(selected===sync){send('app-sync');send('atlas-display-mode',{command:'read'})}if(selected===character)armory.open();else armory.close();atlas.open(selected.id);combat?.open(selected.id);
}
document.getElementById('hubSettingsDialog')?.addEventListener('close',route);
window.addEventListener('hashchange',route);nav.addEventListener('click',e=>{const link=e.target.closest('a');if(link&&link.hash===location.hash)route()});
footer.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.dataset.utility||b===syncButton)return;for(const a of document.querySelectorAll('.sidebar .nav>a,.desktop-menu-footer>a')){a.dataset.appActive='false';a.classList.remove('active');a.removeAttribute('aria-current')}for(const n of footer.querySelectorAll('button'))n.classList.toggle('desktop-native-active',n===b);if(b.id==='openSettings'){main.style.visibility='';send('dashboard')}});
bridge?.addEventListener('message',event=>{const m=event.data;if(m?.type==='merchant')window.XianMerchant?.accept(m.snapshot);else if(m?.type==='refresh')window.dispatchEvent(new Event('xian-merchant-open'));else if(m?.type==='sync-state'){

for(const n of sync.querySelectorAll('[data-sync]')){const v=m[n.dataset.sync];n.textContent=typeof v==='object'?v.text:v??'—';n.dataset.mode=typeof v==='object'?v.mode:'info'}for(const n of sync.querySelectorAll('[data-ticket]')){const value=m.tickets?.[n.dataset.ticket]||'Waiting for login data';n.textContent=value.replace(/^(Nightmare|Daily Dungeon|Ascension Trial)\s*[·:]\s*/i,'');n.dataset.mode=/waiting|unknown|not verified/i.test(value)?'waiting':'info'}checkbox.checked=!!m.arcanaAuto;checkbox.disabled=!!m.preview;choose.disabled=!!m.preview;
}});
setInterval(()=>{if(!document.hidden&&(location.hash==='#app-sync'||document.querySelector('[data-pin-source^="app-"]')))send('app-sync')},1500);
bridge?.addEventListener('message',({data})=>{if(data?.type==='frame-mode')document.documentElement.toggleAttribute('data-frame-maximized',data.maximized===true)});
for(const [name,edge]of [['left',10],['right',11],['bottom',15],['bottom-left',16],['bottom-right',17]]){const grip=make('div','app-resize-edge app-resize-'+name);grip.setAttribute('aria-hidden','true');grip.onpointerdown=e=>{if(e.button===0){e.preventDefault();send('resize',{edge})}};document.body.append(grip)}
const clock=hero?.querySelector('.clock-card');if(clock){clock.querySelector('.clock-label').textContent='Local Time';clock.querySelector('.clock-note').textContent='Europe / Berlin Time'}
const clockSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';for(const label of hero?.querySelectorAll('.clock-label')||[])label.insertAdjacentHTML('afterbegin',clockSvg);
document.addEventListener('DOMContentLoaded',()=>{
const panel=make('article','settings-panel');panel.dataset.settingsKind='window';panel.innerHTML='<div class="settings-panel-title"><span class="settings-panel-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 8h18m-9 3v6m-3-3h6"/></svg></span><div><h3>App window</h3><p>Your last size and position are remembered on this device.</p></div></div>';const reset=make('button','btn','Reset Window Size');reset.onclick=()=>send('reset-window');panel.append(reset);document.querySelector('.hub-settings-grid')?.append(panel);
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
 function setTest(active){testing=active;test.textContent=testing?'Stop test':'Test counters';test.setAttribute('aria-pressed',String(active));status.textContent=testing?'Simulated readings · 15 seconds':'Red below 30 FPS or above 100 ms.'}
 test.onclick=()=>{setTest(!testing);sendMeters({test:testing})};
 bridge?.addEventListener('message',({data})=>{if(data?.type==='meter-test-ended')setTest(false)});
 setTest(false);actions.append(test,status);panel.append(grid,onlyRow,layout,actions);host.append(panel);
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
const eventHeading=document.querySelector('#event-timers h3');if(eventHeading&&!eventHeading.querySelector('img')){const icon=make('img','app-event-title-icon');icon.src='assets/xian-app-events.svg';icon.alt='';eventHeading.prepend(icon)}
const seasonLabel=document.querySelector('[data-layout-item="season-countdown"] .stat-label');if(seasonLabel){const info=seasonLabel.querySelector('.info-tip');if(info){seasonLabel.title=info.title;info.remove()}const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('class','app-season-icon');icon.setAttribute('aria-hidden','true');icon.innerHTML='<path d="M8 3h8m-8 18h8M8 3v4l4 5-4 5v4m8-18v4l-4 5 4 5v4M8 7h8M8 17h8"/>';seasonLabel.prepend(icon)}
// Keep the filter buttons together, independently movable from the feed toolbar.
const newsFilters=document.querySelector('.news-filter-row');if(newsFilters)newsFilters.dataset.rowKey='news-filters';
// Keep the existing 0.10 row key so a saved bottom-toolbar position survives.
const newsToolbar=document.querySelector('.news-toolbar');if(newsToolbar)newsToolbar.dataset.rowKey='news-0';
for(const [imageId,titleSelector]of [['homeGatherIcon','#homeGatherName'],['dailyFarmIcon','#dailyFarmTitle']]){const img=document.getElementById(imageId),title=document.querySelector(titleSelector);if(!img||!title)continue;const heading=make('div','app-gather-heading');title.before(heading);heading.append(img,title)}
const gatherSizeObserver=new ResizeObserver(entries=>{for(const entry of entries)entry.target.classList.toggle('app-gather-compact',entry.contentRect.width<650)});for(const n of document.querySelectorAll('.home-gather-recommendation'))gatherSizeObserver.observe(n);
// Native secure controls are sibling windows above WebView. Temporarily hide them
// while ANY web dialog is open, then restore that same native page on close.
let modalState=false;function reportModal(){const open=!!document.querySelector('dialog[open]');if(open!==modalState){modalState=open;send('modal',{open})}}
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
