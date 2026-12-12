/* One crop renderer for the editor preview and the actual dashboard. */
(()=>{'use strict';
window.XianBranding={create({prefs,save,el,button,dialog}){
 const defaults={logo:'assets/xian-app-symbol.png',hero:'assets/xian-character.jpg',character:'assets/armory/hero.webp'};
 const hero=document.querySelector('.hero'),logo=document.querySelector('.brand-mark');
 const urls={};let heroBox={width:1000,height:280};
 const database=new Promise((resolve,reject)=>{const r=indexedDB.open('xian-dashboard-images',1);r.onupgradeneeded=()=>r.result.createObjectStore('images');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
 const theme=()=>document.documentElement.dataset.dashboardTheme==='questlog'?'dark':'blue';
 function settings(role,id=theme()){
  return role==='logo'?prefs:{...prefs,...prefs.bannerThemes?.[id]};
 }
 async function get(role){const key=settings(role)[role+'ImageKey']||role;if(key==='default')return null;const d=await database;return new Promise((resolve,reject)=>{const r=d.transaction('images').objectStore('images').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
 async function put(role,blob){if(!blob)return 'default';const d=await database,key=role+'-v-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);await new Promise((resolve,reject)=>{const t=d.transaction('images','readwrite');t.objectStore('images').put(blob,key);t.oncomplete=resolve;t.onerror=()=>reject(t.error)});return key}
 async function prune(){
  const keep=new Set();
  function retain(state){
   if(!state)return;
   keep.add(state.logoImageKey);keep.add(state.heroImageKey);keep.add(state.characterImageKey);
   for(const banner of Object.values(state.bannerThemes||{})){
    keep.add(banner.heroImageKey);keep.add(banner.characterImageKey);
   }
  }
  retain(prefs);
  try{for(const entry of JSON.parse(localStorage.getItem('xian-app-edit-history-v1')||'[]')){retain(entry.before);retain(entry.after)}}catch{}
  const d=await database;const keys=await new Promise((resolve,reject)=>{const r=d.transaction('images').objectStore('images').getAllKeys();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});const t=d.transaction('images','readwrite');for(const key of keys)if(typeof key==='string'&&/^(logo|hero|character)-v-/.test(key)&&!keep.has(key))t.objectStore('images').delete(key)}
 // Windows app only: hand the newest Home banner photos to the Companion, which uploads them
 // so the phone can show them. Re-encoding at most 1600 px wide also drops photo metadata.
 const bridge=window.chrome?.webview;let bannerTimer=0;const encoded=new Map();
 async function shrink(blob){
  const bitmap=await createImageBitmap(blob),scale=Math.min(1,1600/bitmap.width);
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();
  for(const quality of [.85,.72,.6,.45]){
   // A browser without WebP encoding returns PNG; use JPEG then.
   let out=await new Promise(r=>canvas.toBlob(r,'image/webp',quality));
   if(out?.type!=='image/webp')out=await new Promise(r=>canvas.toBlob(r,'image/jpeg',quality));
   if(out&&out.size<=1400000)return new Promise((resolve,reject)=>{const f=new FileReader();f.onload=()=>resolve(String(f.result).split(',')[1]);f.onerror=()=>reject(f.error);f.readAsDataURL(out)});
  }
  return null;
 }
 async function syncBanners(){
  const d=await database;
  const keys=await new Promise((resolve,reject)=>{const r=d.transaction('images').objectStore('images').getAllKeys();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  const recent=keys.filter(k=>typeof k==='string'&&/^hero-v-[0-9a-z]+-/.test(k)).map(k=>({key:k,at:parseInt(k.split('-')[2],36)})).filter(k=>Number.isSafeInteger(k.at)).sort((a,b)=>b.at-a.at).slice(0,5);
  const photos=[];
  for(const {key,at} of recent){
   if(!encoded.has(key)){
    const blob=await new Promise((resolve,reject)=>{const r=d.transaction('images').objectStore('images').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
    encoded.set(key,blob instanceof Blob?await shrink(blob).catch(()=>null):null);
   }
   if(encoded.get(key))photos.push({data:encoded.get(key),updatedAt:at});
  }
  bridge.postMessage({action:'banner-photos',photos});
 }
 function queueBannerSync(delay=1500){if(!bridge)return;clearTimeout(bannerTimer);bannerTimer=setTimeout(()=>syncBanners().catch(()=>{}),delay)}
 function values(role){const p=settings(role);return {zoom:p[role+'Zoom']??1,x:p[role+'X']??50,y:p[role+'Y']??50,opacity:p[role+'Opacity']??.72,fade:p.heroFade!==false,background:prefs.logoBackground??'#ffffff',transparent:!!prefs.logoTransparent}}
 function render(target,role,v,src){
  if(!target)return;
  if(role==='hero')target.dataset.fade=v.fade?'on':'off';
  let img=target.querySelector(':scope>img');if(!img){img=el('img');img.alt='';target.append(img)}
  img.classList.add('branding-crop-image');if(img.getAttribute('src')!==src)img.src=src;
  for(const [name,value] of Object.entries({position:'absolute',inset:'0',width:'100%',height:'100%',maxWidth:'none',maxHeight:'none',objectFit:'cover',objectPosition:`${v.x}% ${v.y}%`,transform:`scale(${v.zoom})`,transformOrigin:`${v.x}% ${v.y}%`,borderRadius:'0',pointerEvents:'none'}))img.style.setProperty(name.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()),value,'important');
  target.style.setProperty('overflow','hidden','important');
  if(role==='logo'){target.style.setProperty('position','relative','important');target.style.setProperty('background',v.transparent?'transparent':v.background,'important')}
  else{target.style.setProperty('background-image','none','important');target.style.setProperty('opacity',String(v.opacity),'important');if(role==='character')target.style.setProperty('mask-image','linear-gradient(90deg,transparent 0%,#000 65%)','important')}
 }
 function renderTint(banner,tint){
  if(!banner)return;
  let wash=banner.querySelector(':scope>.hero-colour-wash');
  if(!/^#[0-9a-f]{6}$/i.test(tint||'')){wash?.remove();return}
  if(!wash){wash=el('div',undefined,'hero-colour-wash');wash.setAttribute('aria-hidden','true');banner.prepend(wash)}
  wash.style.backgroundColor=tint;

 }
 function apply(){renderTint(hero,settings('hero').heroTint);render(logo,'logo',values('logo'),urls.logo||defaults.logo);render(hero?.querySelector('.hero-art'),'hero',values('hero'),urls.hero||defaults.hero);render(document.querySelector('.arm-art'),'character',values('character'),urls.character||defaults.character)}
 const loads={};
 async function load(role){const request=Symbol();loads[role]=request;const blob=await get(role);if(loads[role]!==request)return;if(urls[role])URL.revokeObjectURL(urls[role]);urls[role]=blob?URL.createObjectURL(blob):null;apply()}
 function measure(){const r=hero?.getBoundingClientRect();if(r?.width&&r.height)heroBox={width:r.width,height:r.height}}
 if(hero)new ResizeObserver(measure).observe(hero);measure();
 function slider(parent,title,min,max,step,value,format,oninput){
  const label=el('label',undefined,'editor-range-label'),line=el('span',title),out=el('output',format(value));line.append(out);const input=el('input');input.type='range';Object.assign(input,{min,max,step,value});input.setAttribute('aria-label',title);input.oninput=()=>{out.textContent=format(Number(input.value));oninput(Number(input.value))};label.append(line,input);parent.append(label);return input;
 }
 let pickSequence=0;
 function pickFromDashboard(trigger,accept,feedback){
  const bridge=window.chrome?.webview;
  const id=++pickSequence,scroll=dialog.scrollTop;
  const listeners=new AbortController(),eventOptions={signal:listeners.signal,capture:true};
  const hint=el('span','Click a colour on Home · Esc to cancel','hero-pick-hint');
  dialog.append(hint);dialog.classList.add('hero-picking');
  let pending=false,timeout;
  function finish(colour,error){
   listeners.abort();bridge?.removeEventListener('message',reply);clearTimeout(timeout);
   dialog.classList.remove('hero-picking');hint.remove();
   if(dialog.open){trigger.focus({preventScroll:true});dialog.scrollTop=scroll}
   if(/^#[0-9a-f]{6}$/i.test(colour||''))accept(colour);
   else if(error)feedback.textContent='Could not sample this colour. Try again or use the colour swatch.';
  }
  function reply(e){if(e.data?.type==='hero-pick-colour'&&e.data.id===id)finish(e.data.colour,!e.data.colour)}
  dialog.addEventListener('cancel',e=>{e.preventDefault();finish()},eventOptions);
  dialog.addEventListener('close',()=>finish(),eventOptions);
  if(!bridge){
   if(!window.EyeDropper){finish(null,true);return}
   new EyeDropper().open({signal:listeners.signal}).then(r=>finish(r.sRGBHex),e=>{if(!listeners.signal.aborted)finish(null,e.name!=='AbortError')});
   return;
  }
  bridge.addEventListener('message',reply);
  dialog.addEventListener('wheel',e=>{e.preventDefault();window.scrollBy(0,e.deltaY)}, {...eventOptions,passive:false});
  dialog.addEventListener('click',e=>{
   e.preventDefault();e.stopImmediatePropagation();
   if(pending)return;
   pending=true;hint.hidden=true;
   const x=e.clientX/innerWidth,y=e.clientY/innerHeight;
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(listeners.signal.aborted)return;
    timeout=setTimeout(()=>finish(null,true),5000);
    bridge.postMessage({action:'hero-pick-colour',id,x,y});
   }));
  },eventOptions);
 }
 async function open(role){
  const editTheme=theme();
  const banner=role==='character'?document.querySelector('.arm-hero'):hero;
  let box=heroBox;
  dialog.replaceChildren(el('h2',role==='logo'?'Edit logo':'Edit hero image'));
  dialog.classList.toggle('hero-image-dialog',role!=='logo');
  let blob=null,reset=false,temp=null;const v=values(role),current=await get(role).catch(()=>null);temp=current?URL.createObjectURL(current):null;let src=temp||defaults[role];
  const preview=el('div',undefined,'image-editor-preview '+(role!=='logo'?'hero-preview':'logo'));let target,stage;
  if(role==='logo'){target=el('div',undefined,'logo-crop-preview');preview.append(target)}
  else{
   measure();const rect=banner.getBoundingClientRect();box=rect.width&&rect.height?rect:heroBox;stage=banner.cloneNode(true);stage.classList.remove('desktop-page-hidden');stage.classList.add('hero-crop-stage');stage.removeAttribute('id');stage.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));stage.querySelectorAll('[data-editor-ui]').forEach(n=>n.remove());stage.setAttribute('aria-hidden','true');preview.append(stage);target=stage.querySelector(role==='character'?'.arm-art':'.hero-art');
   stage.style.setProperty('display',role==='character'?'flex':'block','important');stage.style.setProperty('width',box.width+'px','important');stage.style.setProperty('height',box.height+'px','important');stage.style.setProperty('min-height','0','important');stage.style.setProperty('margin','0','important');preview.style.aspectRatio=box.width+'/'+box.height;
  }
  const update=()=>{render(target,role,v,src);if(role==='hero')renderTint(stage,v.tint);if(stage){const scale=preview.clientWidth/box.width;stage.style.transform=`scale(${scale})`;stage.style.transformOrigin='0 0'}};
  const observer=new ResizeObserver(update);observer.observe(preview);
  dialog.append(preview,el('p',role==='logo'?'This circle uses the same crop as your menu logo.':'Your actual banner, scaled to fit.'));
  let atmosphere;
  if(role==='hero'){
   v.tint=settings(role).heroTint;
   const field=el('div',undefined,'hero-colour-field');
   const label=el('label'),swatch=el('input'),code=el('output');
   swatch.type='color';swatch.setAttribute('aria-label','Front colour');
   label.append(swatch,el('span','Front colour'),code);field.append(label);
   const feedback=el('output');feedback.setAttribute('aria-live','polite');
   const picker=button('Pick from Home',()=>{feedback.textContent='';pickFromDashboard(picker,colour=>{v.tint=colour;syncTint();update()},feedback)},field);
   const resetTint=button('Use theme colour',()=>{v.tint=null;syncTint();update()},field);
   function syncTint(){
    swatch.value=v.tint||getComputedStyle(hero).getPropertyValue('--hero-swatch-default').trim()||'#16283b';
    code.textContent=v.tint?swatch.value.toUpperCase():'Theme';resetTint.disabled=!v.tint;
   }
   swatch.oninput=()=>{v.tint=swatch.value;syncTint();update()};
   syncTint();dialog.append(field,feedback);
  }
  const file=el('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';file.setAttribute('aria-label','Choose '+role+' image');dialog.append(file);
  const note=el('p','Saved on this device · PNG, JPEG or WebP · maximum 10 MB.');dialog.append(note);
  file.onchange=()=>{const f=file.files[0];if(!f)return;if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>10*1024*1024){note.textContent='Choose a PNG, JPEG or WebP smaller than 10 MB.';return}if(temp)URL.revokeObjectURL(temp);blob=f;reset=false;temp=URL.createObjectURL(f);src=temp;update()};
  const ranges=[];ranges.push(slider(dialog,'Zoom',1,3,.01,v.zoom,n=>Math.round(n*100)+'%',n=>{v.zoom=n;update()}));
  ranges.push(slider(dialog,'Horizontal position',0,100,1,v.x,n=>n+'%',n=>{v.x=n;update()}));ranges.push(slider(dialog,'Vertical position',0,100,1,v.y,n=>n+'%',n=>{v.y=n;update()}));
  let color,transparent;
  if(role!=='logo')ranges.push(slider(dialog,'Photo opacity',0,1,.01,v.opacity,n=>Math.round(n*100)+'%',n=>{v.opacity=n;update()}));
  else{const row=el('label','Circle background','editor-color-field');color=el('input');color.type='color';color.value=v.background;color.setAttribute('aria-label','Circle background');color.oninput=()=>{v.background=color.value;update()};row.append(color);const clear=el('label',undefined,'editor-check');transparent=el('input');transparent.type='checkbox';transparent.checked=v.transparent;transparent.onchange=()=>{v.transparent=transparent.checked;color.disabled=v.transparent;update()};color.disabled=v.transparent;clear.append(transparent,el('span','Transparent background'));dialog.append(row,clear)}
  if(role==='hero'){
   const row=el('label',undefined,'editor-check'),fade=el('input');
   fade.type='checkbox';fade.checked=v.fade;
   fade.onchange=()=>{v.fade=fade.checked;update()};
   row.append(fade,el('span','Fade left edge'));dialog.append(row);
   dialog.append(el('p','Turn off the app fade to use the transparency in your own PNG.'));
  }
  if(role==='hero'&&window.XianHeroAtmosphere){atmosphere=window.XianHeroAtmosphere.editor(stage);dialog.append(atmosphere.panel)}
  const actions=el('div',undefined,'editor-dialog-actions');dialog.append(actions);
  const resetButton=button('Reset image',()=>{reset=true;blob=null;src=defaults[role];Object.assign(v,{zoom:1,x:50,y:50,opacity:.72,background:'#ffffff',transparent:false});ranges.forEach((r,i)=>{r.value=[v.zoom,v.x,v.y,v.opacity][i];r.dispatchEvent(new Event('input'))});if(color){color.value=v.background;color.disabled=false;transparent.checked=false}update()},actions);resetButton.classList.add('editor-quiet');
  const closeButton=button('Close',()=>dialog.close(),actions);
  const applyButton=button('Apply',async()=>{try{const imageKey=(blob||reset)?await put(role,blob):null;
   const dest=role==='logo'?prefs:((prefs.bannerThemes??={})[editTheme]??={});
   if(imageKey)dest[role+'ImageKey']=imageKey;
   for(const [key,value] of Object.entries({Zoom:v.zoom,X:v.x,Y:v.y}))dest[role+key]=value;
   if(role==='hero'){dest.heroFade=v.fade;dest.heroTint=v.tint||null}
   if(role!=='logo')dest[role+'Opacity']=v.opacity;else{prefs.logoBackground=v.background;prefs.logoTransparent=v.transparent}save(role==='logo'?'Logo image and crop':'Hero image and crop');await load(role);atmosphere?.commit();prune().catch(()=>{}).finally(()=>queueBannerSync());dialog.close()}catch{note.textContent='Could not save the image. Try a smaller file.'}},actions);applyButton.classList.add('editor-save');
  actions.prepend(applyButton);actions.append(closeButton,resetButton);
  let pan;preview.style.touchAction='none';preview.onpointerdown=e=>{pan={x:e.clientX,y:e.clientY,vx:v.x,vy:v.y};preview.setPointerCapture(e.pointerId)};preview.onpointermove=e=>{if(!pan)return;v.x=Math.max(0,Math.min(100,Math.round(pan.vx-(e.clientX-pan.x)*100/preview.clientWidth)));v.y=Math.max(0,Math.min(100,Math.round(pan.vy-(e.clientY-pan.y)*100/preview.clientHeight)));ranges[1].value=v.x;ranges[2].value=v.y;ranges[1].dispatchEvent(new Event('input'));ranges[2].dispatchEvent(new Event('input'));update()};preview.onpointerup=preview.onpointercancel=()=>pan=null;
  dialog.onclose=()=>{observer.disconnect();if(temp)URL.revokeObjectURL(temp)};dialog.showModal();update();dialog.scrollTop=0;requestAnimationFrame(()=>dialog.scrollTop=0);
 }
 window.addEventListener('xian-banner-theme',()=>{for(const role of ['hero','character'])load(role).catch(()=>{})});
 apply();for(const role of ['logo','hero','character'])load(role).catch(()=>{});queueBannerSync(8000);
 return {open,apply,reload:()=>Promise.all(['logo','hero','character'].map(role=>load(role).catch(()=>{})))};
}};
})();
