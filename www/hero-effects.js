/* Windows extension of the existing hero editor. Its live and preview panels
   use the same controls but retain their own options and save/cancel behavior. */
(()=>{
 'use strict';
 const eclipse=()=>document.documentElement.hasAttribute('data-eclipse-nav');
 function normalize(saved,isEclipse=eclipse()){
  const number=(key,min,max,fallback,scale=1)=>{
   const n=saved?.[key];
   return Number.isFinite(n)?Math.round(Math.max(min,Math.min(max,n))*scale)/scale:fallback;
  };
  const x=number('sparkleX',0,99,0),y=number('sparkleY',0,99,0);
  return {
   sparkleCount:number('sparkleCount',0,128,isEclipse?21:64),
   sparkleX:x,sparkleY:y,
   sparkleWidth:Math.min(100-x,number('sparkleWidth',1,100,75)),
   sparkleHeight:Math.min(100-y,number('sparkleHeight',1,100,100)),
   // The original dust was drawn over the Classic photo, under the Eclipse tint.
   sparkleLayer:['above','below'].includes(saved?.sparkleLayer)?saved.sparkleLayer:(isEclipse?'below':'above'),
   ribbonGlow:number('ribbonGlow',0,1,!saved&&isEclipse ? .35 : 0,100),
   waveAmplitude:number('waveAmplitude',0,2,1,100),
   ...isEclipse?{
    rankOpacity:number('rankOpacity',0,1,.36,100),
    rankBlur:number('rankBlur',0,16,4),
    rankBorderOpacity:number('rankBorderOpacity',0,1,null,100),
    rankBorder:saved?.rankBorder==='none'?'none':typeof saved?.rankBorder==='string'&&/^#[a-f0-9]{6}$/i.test(saved.rankBorder)?saved.rankBorder.toLowerCase():null
   }:{}
  };
 }

 // A missing preference preserves the original translucent Auto border and
 // opaque custom colours. An explicit opacity follows subsequent colour changes.
 const borderOpacity=opts=>opts.rankBorderOpacity??(opts.rankBorder&&opts.rankBorder!=='none'?1:.14);
 function borderColor(opts){
  if(opts.rankBorder==='none')return 'transparent';
  const alpha=Math.round(255*borderOpacity(opts));
  return (opts.rankBorder||'#ffffff')+(alpha===255?'':alpha.toString(16).padStart(2,'0'));
 }

 function paint(banner,options){
  const values=normalize(options);
  banner.dataset.sparkleLayer=values.sparkleLayer;
  banner.dataset.sparkles=String(values.sparkleCount);
  for(const key of ['X','Y','Width','Height'])
   banner.style.setProperty('--hero-sparkle-'+key.toLowerCase(),values['sparkle'+key]+'%');
  banner.style.setProperty('--hero-ribbon-glow',String(values.ribbonGlow));
  banner.style.setProperty('--hero-wave-amplitude',String(values.waveAmplitude));
  if(eclipse()){
   banner.style.setProperty('--ech-rank-opacity',String(values.rankOpacity));
   banner.style.setProperty('--ech-rank-blur',values.rankBlur+'px');
   // A transparent edge keeps the card's position and dimensions unchanged.
   banner.style.setProperty('--ech-rank-border',borderColor(values));
  }
  // Preserve the phase and position of existing particles. Only the changed
  // tail of the collection is touched, including on a cloned preview.
  const dust=banner.querySelector('.hero-dust');
  if(dust){
   while(dust.childElementCount>values.sparkleCount)dust.lastElementChild.remove();
   for(let i=dust.childElementCount;i<values.sparkleCount;i++){
    const dot=document.createElement('span');
    dot.className='hero-particle';dot.append(document.createElement('i'));
    dot.style.cssText='left:'+((i*47+11)%97)+'%;top:'+((i*31+7)%94)+'%;--drift-factor:'+
      (.8+(i%7)*.19)+';--twinkle-factor:'+(.09+(i%5)*.035)+';--phase:'+(-i*.73)+'s;--spark-size:'+(i%4===0?1.8:1)+'px';
    dust.append(dot);
   }
  }
  // Both strokes start together. No SVG IDs, filters on the entire photo,
  // timers or animation loops are required.
  const wave=banner.querySelector('.hero-wave');
  if(wave&&!wave.querySelector('.hero-ribbon-halo')){
   const lines=wave.querySelector('g');
   if(lines){
    const glow=lines.cloneNode(true);
    lines.setAttribute('class','hero-ribbon-lines');
    glow.setAttribute('class','hero-ribbon-halo');lines.before(glow);
   }
  }
 }

 // Eclipse already observes the Home banner. Only observe it here in Classic.
 function pauseClassic(){
  const hero=document.querySelector('.hero');
  if(!hero||!window.IntersectionObserver)return;
  let active=false;
  const observer=new IntersectionObserver(([entry])=>{
   hero.toggleAttribute('data-hfx-offscreen',active&&!entry.isIntersecting);
  });
  return ()=>{
   const classic=!eclipse();
   if(active===classic)return;
   active=classic;
   if(active)observer.observe(hero);
   else{observer.disconnect();hero.removeAttribute('data-hfx-offscreen')}
  };
 }

 function controls({panel,options,range,changed,live}){
  const sync=[()=>Object.assign(options,normalize(options))];
  const pause=live&&pauseClassic();
  if(pause)sync.push(pause);
  const dom=(tag,cls)=>{const el=document.createElement(tag);el.className=cls;return el};
  const id=name=>(live?'':'preview-')+name;
  function group(key,title){
   const section=dom('section','hfx-group hfx-'+key),heading=dom('h4','hfx-title'),grid=dom('div','hfx-grid');
   heading.textContent=title;section.append(heading,grid);panel.append(section);return grid;
  }
  function field(grid,label,input,wide){
   const box=dom('div','hfx-field'+(wide?' hfx-wide':''));
   box.append(label,input);grid.append(box);
  }
  function move(grid,name,short,wide=false){
   const input=panel.querySelector('#'+id(name)),label=input?.previousElementSibling;
   if(!label)return;
   if(short)label.firstChild.nodeValue=short+' ';
   field(grid,label,input,wide);return input;
  }
  function slider(grid,key,title,short,min,max,step,format,wide=false){
   const name='hero'+key[0].toUpperCase()+key.slice(1);
   sync.push(range(key,name,title,min,max,step,format));
   return move(grid,name,short,wide);
  }
  const motion=group('atmosphere','Motion & layering');
  move(motion,'heroEffectsSpeed');move(motion,'heroEffectsOpacity');
  const label=dom('label','hfx-layer-label'),layer=dom('select','hfx-layer');
  label.textContent='Effects layer';label.htmlFor=layer.id=id('heroSparkleLayer');
  layer.add(new Option('Below colour fade','below'));layer.add(new Option('Above colour fade','above'));
  field(motion,label,layer,true);
  layer.onchange=()=>{options.sparkleLayer=layer.value;changed('sparkleLayer')};
  sync.push(()=>{layer.value=options.sparkleLayer});

  const sparks=group('sparkles','Sparkles');
  slider(sparks,'sparkleCount','Sparkle count','Count',0,128,1,String,true);
  for(const [key,other,text] of [['Width','X','Width'],['Height','Y','Height'],['X','Width','Horizontal'],['Y','Height','Vertical']]){
   const size=key==='Width'||key==='Height';
   const input=slider(sparks,'sparkle'+key,'Sparkle area '+text.toLowerCase(),text,size?1:0,size?100:99,1,n=>n+'%');
   // The edge the user is moving wins. Keep the whole rectangle visible.
   const run=input.oninput;
   input.oninput=event=>{
    options['sparkle'+other]=Math.min(options['sparkle'+other],100-Number(input.value));
    run.call(input,event);
   };
  }
  const ribbon=group('ribbon','Ribbon'),percent=n=>Math.round(n*100)+'%';
  move(ribbon,'heroRibbonOpacity','Ribbon opacity',true);
  slider(ribbon,'ribbonGlow','Ribbon glow','Glow',0,1,.01,percent);
  slider(ribbon,'waveAmplitude','Wave amplitude','Amplitude',0,2,.01,percent);
  move(ribbon,'heroWaveHorizontal','Horizontal');move(ribbon,'heroWaveVertical','Vertical');
  if(!live&&eclipse()){
   const rank=group('rank','Rank card');
   slider(rank,'rankOpacity','Rank background opacity','Background opacity',0,1,.01,percent);
   slider(rank,'rankBlur','Rank blur','Blur',0,16,1,n=>n+' px');
   const edge=slider(rank,'rankBorderOpacity','Border Opacity','Border Opacity',0,1,.01,()=>percent(borderOpacity(options)));
   sync.push(()=>{
    edge.value=borderOpacity(options);
    edge.disabled=options.rankBorder==='none';
   });
   if(window.XianColours?.paletteRow){
    const box=dom('div','hfx-field hfx-wide logo-border-panel'),title=dom('span','hfx-layer-label');
    const select=value=>{options.rankBorder=value;changed('rankBorder')};
    const palette=window.XianColours.paletteRow(()=>options.rankBorder==='none'?null:options.rankBorder,select,'logo');
    const auto=palette.row.querySelector('.xp-auto'),none=dom('button','xp-auto hfx-no-border');
    none.type='button';none.textContent='No border';none.onclick=()=>select('none');
    if(auto)auto.after(none);else palette.row.prepend(none);
    title.textContent='Border Color';title.id=id('heroRankBorderTitle');
    palette.row.id=id('heroRankBorder');palette.row.setAttribute('role','group');
    palette.row.setAttribute('aria-labelledby',title.id);
    box.append(title,palette.row);rank.append(box);
    sync.push(()=>{
     palette.refresh();
     none.setAttribute('aria-pressed',String(options.rankBorder==='none'));
     if(auto)auto.setAttribute('aria-pressed',String(options.rankBorder===null));
    });
   }
  }
  return sync;
 }
 window.XianHeroCustom={normalize,paint,controls};
})();

;/* Windows editor and live dashboard use the same normalized effect values.
   Original and Eclipse read the existing theme on first use, then save independently. */
(()=>{
 'use strict';
 const hero=document.querySelector('.hero'),grid=document.querySelector('.hub-settings-grid');
 if(!hero||!grid)return;
 const custom=window.XianHeroCustom,key='xian.heroEffects.v1';
 const baseKey=()=>key+'.'+(document.documentElement.dataset.dashboardTheme==='questlog'?'dark':'blue');
 const eclipse=()=>document.documentElement.hasAttribute('data-eclipse-nav');
 const mainKey=()=>baseKey()+(eclipse()?'.eclipse':'');
 function storageKey(){
  const alt=eclipse()&&window.XianArmoryPage?.character?.();
  return mainKey()+(alt?'.alt.'+alt:'');
 }
 function normalized(value){
  const saved=value&&typeof value==='object'?value:{};
  const limit=(id,min,max,fallback)=>Number.isFinite(saved[id])?Math.max(min,Math.min(max,saved[id])):fallback;
  return {enabled:saved.enabled!==false,speed:limit('speed',.25,2,1),opacity:limit('opacity',0,1,.28),
   waveOpacity:limit('waveOpacity',0,1,1),waveX:limit('waveX',-50,50,0),waveY:limit('waveY',-50,50,0),
   ...custom.normalize(value)};
 }
 function saved(id){
  try{
   const value=JSON.parse(localStorage.getItem(id));
   if(value&&typeof value==='object'&&!Array.isArray(value))return value;
  }catch{}
 }
 function mainEffects(){return normalized(saved(mainKey())??saved(baseKey())??saved(key))}
 function overrides(id){
  const own=saved(id)||{};
  // Earlier photo-only saves copied the complete Original fallback. Ignore
  // an exact copy, but keep existing custom snapshots and all sparse edits.
  const original=normalized(saved(baseKey())??saved(key));
  if(Object.keys(original).every(k=>own[k]===original[k]||(k.startsWith('rank')&&!(k in own))))return {};
  return own;
 }
 const paired={sparkleWidth:'sparkleX',sparkleHeight:'sparkleY'};
 function read(){
  const id=storageKey(),main=mainEffects();
  if(id===mainKey())return main;
  const own=overrides(id),merged={...main,...own};
  // A custom width or height may push an inherited origin out of bounds.
  for(const [size,origin] of Object.entries(paired))if(Number.isFinite(own[size])&&own[origin]==null)
   merged[origin]=Math.min(main[origin],100-own[size]);
  return normalized(merged);
 }
 let prefs=read();
 const layer=document.createElement('div');layer.className='hero-atmosphere';layer.setAttribute('aria-hidden','true');layer.innerHTML='<svg class="hero-wave" viewBox="0 0 900 300" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke-linecap="round"><path d="M-80 302 C230 330 300 286 480 172 S710 64 1000 42" stroke="#65cfff" stroke-opacity=".7" stroke-width="1"/><path d="M-80 310 C220 350 320 280 500 166 S730 50 1000 35" stroke="#90dfff" stroke-opacity=".28" stroke-width=".7"/><path d="M-80 314 C240 360 340 274 520 160 S750 40 1000 30" stroke="#66aee4" stroke-opacity=".3" stroke-width="3"/><path d="M-100 286 C220 350 350 230 540 158 S790 80 1020 26" stroke="#5faff3" stroke-opacity=".4" stroke-width=".8"/></g></svg><div class="hero-dust"></div>';
 const waveLayer=layer.cloneNode(false);
 waveLayer.classList.add('hero-wave-layer');
 waveLayer.append(layer.querySelector('.hero-wave'));
 hero.prepend(waveLayer,layer);
 function paint(banner,options){
  banner.style.setProperty('--hero-wave-x',options.waveX+'%');
  banner.style.setProperty('--hero-wave-y',options.waveY+'%');
  custom.paint(banner,options);
  banner.dataset.effectsEnabled=String(options.enabled);
  banner.style.setProperty('--hero-effect-duration',(24/options.speed)+'s');
  banner.style.setProperty('--hero-effect-opacity',String(options.opacity));
  banner.style.setProperty('--hero-ribbon-opacity',String(options.waveOpacity));
 }

 function editor(banner){
  const live=banner===hero,editKey=storageKey();
  const options=live?{...prefs}:read(),changedKeys=new Set();
  const panel=document.createElement('section');
  panel.className='settings-panel hero-effects-settings';
  panel.innerHTML='<div class="settings-panel-title"><div><h3>Hero atmosphere</h3><p>Ribbon and sparkles · dashboard only</p></div></div>';
  const label=document.createElement('label'),enabled=document.createElement('input');
  enabled.type='checkbox';enabled.id=live?'heroEffectsEnabled':'previewHeroEffectsEnabled';
  label.append(enabled,' Enable background effects');panel.append(label);

  function range(key,id,title,min,max,step,format){
   const label=document.createElement('label'),output=document.createElement('output'),input=document.createElement('input');
   input.type='range';input.id=live?id:'preview-'+id;
   Object.assign(input,{min,max,step});
   label.htmlFor=input.id;input.setAttribute('aria-label',title);label.append(title+' ',output);panel.append(label,input);
   input.oninput=()=>{options[key]=Number(input.value);changed(key)};
   return ()=>{input.value=options[key];output.textContent=format(options[key]);input.setAttribute('aria-valuetext',output.textContent)};
  }
  const percent=n=>Math.round(n*100)+'%';
  const offset=(minus,plus)=>n=>n===0?'Centre':Math.abs(n)+'% '+(n<0?minus:plus);
  const controls=[
   range('speed','heroEffectsSpeed','Speed',.25,2,.25,n=>n+'×'),
   range('opacity','heroEffectsOpacity','Atmosphere opacity',0,1,.01,percent),
   range('waveOpacity','heroRibbonOpacity','Ribbon opacity',0,1,.01,percent),
   range('waveX','heroWaveHorizontal','Wave horizontal position',-50,50,1,offset('left','right')),
   range('waveY','heroWaveVertical','Wave vertical position',-50,50,1,offset('up','down'))
  ];
  controls.push(...custom.controls({panel,options,range,changed,live}));
  const status=document.createElement('p');status.className='small';status.setAttribute('role','status');
  status.hidden=true;panel.append(status);
  function refresh(){enabled.checked=options.enabled;controls.forEach(update=>update());paint(banner,options)}
  function prepare(){
   const id=storageKey();
   if(!live&&editKey!==id)throw new Error('Theme changed');
   const alt=id!==mainKey();
   if(alt&&!changedKeys.size)return;
   let next=options;
   if(alt){
    const main=mainEffects();next=overrides(id);
    for(const k of changedKeys){
     if(options[k]===main[k])delete next[k];
     else next[k]=options[k];
    }
    // Keep an already customised rectangle inside the banner. Do not
    // store coordinates that still follow the main character.
    for(const [size,origin] of Object.entries(paired))if(changedKeys.has(size)||changedKeys.has(origin)){
     if(next[size]!=null&&next[origin]!=null){next[size]=options[size];next[origin]=options[origin]}
    }
   }
   const before=localStorage.getItem(id),after=Object.keys(next).length?JSON.stringify(next):null;
   if(before===after)return;
   const write=value=>value===null?localStorage.removeItem(id):localStorage.setItem(id,value);
   write(after);
   return ()=>write(before);
  }
  function changed(field){
   changedKeys.add(field);
   refresh();
   if(!live)return;
   try{
    prepare();changedKeys.clear();prefs={...options};status.hidden=true;
   }catch{
    status.hidden=false;status.textContent='Cannot save effects. Check local storage and try again.';
   }
  }
  enabled.oninput=()=>{options.enabled=enabled.checked;changed('enabled')};
  refresh();
  return {
   panel,snapshot:()=>({...options}),
   restore(value){
    // Older photos do not carry a rank card style. Keep the current one.
    const {rankOpacity,rankBlur,rankBorder,rankBorderOpacity}=options;
    Object.assign(options,normalized({rankOpacity,rankBlur,rankBorder,rankBorderOpacity,...value}));refresh();
   },
   // Persist before the layout write. Roll back this key if that write fails.
   prepare,
   commit:reload,
   sync(){
    changedKeys.clear();
    for(const key of Object.keys(options))if(!(key in prefs))delete options[key];
    Object.assign(options,prefs);refresh();
   }
  };
 }
 const settings=editor(hero);grid.append(settings.panel);
 window.XianHeroAtmosphere={editor,reload};
 function reload(){prefs=read();settings.sync()}
 window.addEventListener('xian-banner-theme',reload);
 window.addEventListener('xian-appearance',reload);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',reload,{once:true});
 function visibility(){hero.classList.toggle('hero-effects-paused',document.hidden)}
 document.addEventListener('visibilitychange',visibility);visibility();
})();
