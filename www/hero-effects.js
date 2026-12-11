(()=>{
 'use strict';
 const hero=document.querySelector('.hero'),grid=document.querySelector('.hub-settings-grid');if(!hero||!grid)return;
 const key='xian.heroEffects.v1',defaults={enabled:true,speed:1,opacity:.28,waveOpacity:1,waveX:0,waveY:0};let prefs={...defaults};
 const desktop=new URLSearchParams(location.search).get('desktop')==='1';
 const storageKey=()=>desktop?key+'.'+(document.documentElement.dataset.dashboardTheme==='questlog'?'dark':'blue'):key;
 function read(){
 prefs={...defaults};
 try{const saved=JSON.parse(localStorage.getItem(storageKey())||localStorage.getItem(key)||'null');if(saved){prefs.enabled=typeof saved.enabled==='boolean'?saved.enabled:true;prefs.speed=Number.isFinite(saved.speed)?Math.max(.25,Math.min(2,saved.speed)):1;prefs.opacity=Number.isFinite(saved.opacity)?Math.max(0,Math.min(.6,saved.opacity)):.28;prefs.waveOpacity=Number.isFinite(saved.waveOpacity)?Math.max(0,Math.min(1,saved.waveOpacity)):1;
  for(const axis of ['waveX','waveY'])if(Number.isFinite(saved[axis]))prefs[axis]=Math.max(-50,Math.min(50,saved[axis]));}}catch{}
 }
 read();
 const layer=document.createElement('div');layer.className='hero-atmosphere';layer.setAttribute('aria-hidden','true');layer.innerHTML='<svg class="hero-wave" viewBox="0 0 900 300" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke-linecap="round"><path d="M-80 302 C230 330 300 286 480 172 S710 64 1000 42" stroke="#65cfff" stroke-opacity=".7" stroke-width="1"/><path d="M-80 310 C220 350 320 280 500 166 S730 50 1000 35" stroke="#90dfff" stroke-opacity=".28" stroke-width=".7"/><path d="M-80 314 C240 360 340 274 520 160 S750 40 1000 30" stroke="#66aee4" stroke-opacity=".3" stroke-width="3"/><path d="M-100 286 C220 350 350 230 540 158 S790 80 1020 26" stroke="#5faff3" stroke-opacity=".4" stroke-width=".8"/></g></svg><div class="hero-dust"></div>';
 const dust=layer.querySelector('.hero-dust');
 for(let i=0;i<64;i++){const particle=document.createElement('span');particle.className='hero-particle';particle.innerHTML='<i></i>';particle.style.cssText='left:'+((i*47+11)%97)+'%;top:'+((i*31+7)%94)+'%;--drift-factor:'+(0.8+(i%7)*.19)+';--twinkle-factor:'+(0.09+(i%5)*.035)+';--phase:'+(-i*.73)+'s;--spark-size:'+(i%4===0?1.8:1)+'px';dust.append(particle);}
 const waveLayer=layer.cloneNode(false);
 waveLayer.classList.add('hero-wave-layer');
 waveLayer.append(layer.querySelector('.hero-wave'));
 hero.prepend(waveLayer,layer);
 function paint(banner,options){
  banner.style.setProperty('--hero-wave-x',options.waveX+'%');
  banner.style.setProperty('--hero-wave-y',options.waveY+'%');
  banner.dataset.effectsEnabled=String(options.enabled);
  banner.style.setProperty('--hero-effect-duration',(24/options.speed)+'s');
  banner.style.setProperty('--hero-effect-opacity',String(options.opacity));
  banner.style.setProperty('--hero-ribbon-opacity',String(options.waveOpacity));
 }
 function save(options,target=storageKey()){
  try{localStorage.setItem(target,JSON.stringify(options))}catch{}
  if(target===storageKey()){prefs={...options};paint(hero,prefs)}
 }
 function editor(banner){
  const live=banner===hero,editKey=storageKey();
  const options={...prefs};
  const panel=document.createElement('section');
  panel.className='settings-panel hero-effects-settings';
  panel.innerHTML='<div class="settings-panel-title"><div><h3>Hero atmosphere</h3><p>Soft waves, particles and edge light · dashboard only</p></div></div>';
  const label=document.createElement('label'),enabled=document.createElement('input');
  enabled.type='checkbox';enabled.id=live?'heroEffectsEnabled':'previewHeroEffectsEnabled';
  label.append(enabled,' Enable background effects');panel.append(label);

  function range(key,id,title,min,max,step,format){
   const label=document.createElement('label'),output=document.createElement('output'),input=document.createElement('input');
   input.type='range';input.id=live?id:'preview-'+id;
   Object.assign(input,{min,max,step});
   label.htmlFor=input.id;input.setAttribute('aria-label',title);label.append(title+' ',output);panel.append(label,input);
   input.oninput=()=>{options[key]=Number(input.value);changed()};
   return ()=>{input.value=options[key];output.textContent=format(options[key]);input.setAttribute('aria-valuetext',output.textContent)};
  }
  const percent=n=>Math.round(n*100)+'%';
  const offset=(minus,plus)=>n=>n===0?'Centre':Math.abs(n)+'% '+(n<0?minus:plus);
  const controls=[
   range('speed','heroEffectsSpeed','Speed',.25,2,.25,n=>n+'×'),
   range('opacity','heroEffectsOpacity','Atmosphere opacity',0,.6,.02,percent),
   range('waveOpacity','heroRibbonOpacity','Ribbon opacity',0,1,.01,percent),
   range('waveX','heroWaveHorizontal','Wave horizontal position',-50,50,1,offset('left','right')),
   range('waveY','heroWaveVertical','Wave vertical position',-50,50,1,offset('up','down'))
  ];
  function refresh(){enabled.checked=options.enabled;controls.forEach(update=>update());paint(banner,options)}
  function changed(){refresh();if(live)save(options)}
  enabled.oninput=()=>{options.enabled=enabled.checked;changed()};
  const hint=document.createElement('p');hint.className='small';hint.textContent='Respects reduced-motion preferences. Pauses when this tab is hidden.';panel.append(hint);
  refresh();
  return {panel,commit(){save(options,editKey);settings.sync()},sync(){Object.assign(options,prefs);refresh()}};
 }
 const settings=editor(hero);grid.append(settings.panel);
 if(desktop){window.XianHeroAtmosphere={editor};window.addEventListener('xian-banner-theme',()=>{read();settings.sync()})}
 function visibility(){hero.classList.toggle('hero-effects-paused',document.hidden);}document.addEventListener('visibilitychange',visibility);paint(hero,prefs);visibility();
})();
