/* One crop renderer for the editor preview and the actual dashboard. */
(()=>{'use strict';
// The change history holds up to fifty layouts before and after an edit, and nearly all of their text is the same.
// Each layout is stored as the part that differs from the one before it. Reading gives back exactly what was saved.
const journal={
 pack(list){
  let last='';
  const part=value=>{
   const text=JSON.stringify(value),most=Math.min(text.length,last.length);let head=0,tail=0;
   while(head<most&&text.charCodeAt(head)===last.charCodeAt(head))head++;
   while(tail<most-head&&text.charCodeAt(text.length-1-tail)===last.charCodeAt(last.length-1-tail))tail++;
   last=text;return [head,tail,text.slice(head,text.length-tail)];
  };
  return JSON.stringify({v:2,edits:list.map(e=>[e.at,e.label,part(e.before),part(e.after)])});
 },
 unpack(raw){
  const saved=JSON.parse(raw||'[]');
  if(Array.isArray(saved))return saved; // Saved in full, before 1.99.2.
  if(saved?.v!==2)throw Error('Unknown change history');
  let last='';
  const whole=([head,tail,text])=>JSON.parse(last=last.slice(0,head)+text+last.slice(last.length-tail));
  return saved.edits.map(([at,label,before,after])=>({at,label,before:whole(before),after:whole(after)}));
 },
 // Replaces a history that was saved in full, but only when it reads back the same.
 compact(id){
  const raw=localStorage.getItem(id);if(!raw?.startsWith('['))return;
  const list=JSON.parse(raw),next=journal.pack(list);
  if(next.length<raw.length&&JSON.stringify(journal.unpack(next))===JSON.stringify(list))localStorage.setItem(id,next);
 }
};
window.XianBranding={journal,create({prefs,save,el,button,dialog,dialogStart,frameDialog}){
 const defaults={logo:'assets/xian-app-symbol.png',hero:'assets/xian-character.jpg',character:'assets/armory/hero.webp'};
 const hero=document.querySelector('.hero'),logo=document.querySelector('.brand-mark');
 const urls={};let heroBox={width:1000,height:280};
 const database=new Promise((resolve,reject)=>{const r=indexedDB.open('xian-dashboard-images',1);r.onupgradeneeded=()=>r.result.createObjectStore('images');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
 const theme=()=>document.documentElement.dataset.dashboardTheme==='questlog'?'dark':'blue';
 const altName=()=>document.documentElement.hasAttribute('data-eclipse-nav')?window.XianArmoryPage?.character?.()||'':'';
 const themeId=(role,name=altName())=>role==='hero'&&name?theme()+':home:'+name:theme();
 const inheritedKey='@character';
 let inherited=null;
 function settings(role,id=themeId(role)){
  if(role==='logo')return prefs;
  const own=prefs.bannerThemes?.[id];
  if(role==='hero'&&altName()){
   const follow=!own?.heroImageKey||own.heroImageKey===inheritedKey;
   const look=follow&&inherited?.name===altName()?inherited.look:{};
   return {heroImageKey:inheritedKey,...look,...own};
  }
  return {...prefs,...own};
 }
 async function characterPhoto(name){
  const item=await window.XianAltBanners?.read(name);
  if(!item||!(item.blob instanceof Blob))return {name,look:{},blob:null};
  const look={};
  for(const [field,min,max] of [['zoom',1,3],['x',0,100],['y',0,100],['opacity',0,1],['sharpness',0,100]]){
   const value=Number(item[field]);
   if(item[field]!=null&&Number.isFinite(value))look['hero'+field[0].toUpperCase()+field.slice(1)]=Math.max(min,Math.min(max,value));
  }
  return {name,look,blob:item.blob};
 }
 async function get(role){
  const key=settings(role)[role+'ImageKey']||role;
  if(role==='hero'&&key===inheritedKey){
   const item=await characterPhoto(altName());
   if(item.name===altName())inherited=item;
   return item.blob;
  }
  if(key==='default')return null;
  const blob=await read(key);
  if(!blob&&key!==role)throw new Error('Saved picture is missing');
  return blob;
 }
 async function read(key){const d=await database;return new Promise((resolve,reject)=>{const r=d.transaction('images').objectStore('images').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
 async function put(role,blob){if(!blob)return 'default';const d=await database,key=role+'-v-'+(blob.name==='library.webp'?'private-':'')+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);await new Promise((resolve,reject)=>{const t=d.transaction('images','readwrite');t.objectStore('images').put(blob,key);t.oncomplete=resolve;t.onabort=t.onerror=()=>reject(t.error||new Error('Picture storage interrupted'))});return key}
 async function prune(){
  const keep=new Set();
  function retain(state){
   if(!state)return;
   for(const gallery of Object.values(state.bannerLibrary||{}))for(const item of gallery)keep.add(item.key);
   for(const store of [state.ticketPictures,state.checklistPictures])for(const card of Object.values(store||{}))for(const id of card.keys||[])keep.add(id);
   keep.add(state.logoImageKey);keep.add(state.heroImageKey);keep.add(state.characterImageKey);
   for(const banner of Object.values(state.bannerThemes||{})){
    keep.add(banner.heroImageKey);keep.add(banner.characterImageKey);
   }
  }
  retain(prefs);
  try{
   for(const suffix of ['-v1','-eclipse-v1']){
    retain(JSON.parse(localStorage.getItem('xian-dashboard-editor'+suffix)));
    for(const entry of journal.unpack(localStorage.getItem('xian-app-edit-history'+suffix))){
     retain(entry.before);retain(entry.after);
    }
   }
  }catch{return} // Never prune while a layout cannot be read.
  const d=await database;const keys=await new Promise((resolve,reject)=>{const r=d.transaction('images').objectStore('images').getAllKeys();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});const t=d.transaction('images','readwrite');for(const key of keys)if(typeof key==='string'&&/^(logo|hero|character|ticket|alt-home)-v-/.test(key)&&!keep.has(key))t.objectStore('images').delete(key)}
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
  const recent=keys.filter(k=>typeof k==='string'&&!k.startsWith('hero-v-private-')&&/^hero-v-[0-9a-z]+-/.test(k)).map(k=>({key:k,at:parseInt(k.split('-')[2],36)})).filter(k=>Number.isSafeInteger(k.at)).sort((a,b)=>b.at-a.at).slice(0,5);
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
 function values(role){const p=settings(role);return {zoom:p[role+'Zoom']??1,x:p[role+'X']??50,y:p[role+'Y']??50,opacity:p[role+'Opacity']??.72,fade:p.heroFade!==false,fadeStyle:p.heroFadeStyle||(p.heroFade===false?'off':'torn'),fadeWidth:p.heroFadeWidth??null,width:p.heroWidth??null,brightness:p.heroBrightness??1,saturation:p.heroSaturation??1,sharpness:p[role+'Sharpness']??0,background:prefs.logoBackground??'#ffffff',transparent:!!prefs.logoTransparent,...(role==='logo'?{size:Math.min(68,Math.max(36,Number(prefs.logoSize)||52)),border:prefs.logoBorder!==false,borderWidth:prefs.logoBorderWidth??1,borderColour:prefs.logoBorderColour??null}:{})}}
 // Render the actual crop at its final size. Enlarging an already composited
 // image layer can interpolate a smaller raster, especially with other filters.
 function heroFilter(target,v,home){
  const filters=[];
  if(home&&v.brightness!==1)filters.push('brightness('+v.brightness+')');
  if(home&&v.saturation!==1)filters.push('saturate('+v.saturation+')');
  const strength=Math.min(100,Math.max(0,Number(v.sharpness)||0));
  let svg=target.querySelector(':scope>.hero-sharpen');
  if(!strength)svg?.remove();
  else{
   if(!svg){
    svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.classList.add('hero-sharpen');svg.setAttribute('aria-hidden','true');
    svg.style.cssText='position:absolute;width:0;height:0;pointer-events:none';
    svg.innerHTML='<defs><filter x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB"><feConvolveMatrix order="3" divisor="1" preserveAlpha="true" edgeMode="duplicate"/></filter></defs>';
    target.append(svg);
   }
   const filter=svg.querySelector('filter'),matrix=filter.firstElementChild;
   // A preview can be cloned from the live banner. Never reuse its filter ID.
   if(!filter.id)filter.id='hero-sharp-'+crypto.randomUUID();
   const k=strength/250;
   matrix.setAttribute('kernelMatrix',[0,-k,0,-k,1+4*k,-k,0,-k,0].join(' '));
   filters.push('url("#'+filter.id+'")');
  }
  return filters.join(' ')||'none';
 }
 // Break up vertical bands caused by rounding the same alpha down an entire column.
 // Reuse a static strip across resizes and the editor. Only the fade is textured.
 let softStrip;
 function softFade(width){
  if(softStrip===undefined){
   softStrip=null;
   const c=document.createElement('canvas'),ctx=c.getContext?.('2d');
   if(ctx){
    const w=c.width=1024,h=c.height=64,strip=ctx.createImageData(w,h);
    const stops=[[0,0],[.22,.06],[.48,.3],[.76,.72],[1,1]];
    let seed=12345,i=1;
    for(let x=0;x<w;x++){
     const t=x/(w-1);
     if(t>stops[i][0])i++;
     const [a,start]=stops[i-1],[b,end]=stops[i];
     const alpha=255*(start+(end-start)*(t-a)/(b-a));
     const amplitude=Math.min(4,alpha,255-alpha);
     for(let y=0;y<h;y++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      strip.data[(y*w+x)*4+3]=alpha+amplitude*(seed/2147483648-1);
     }
    }
    ctx.putImageData(strip,0,0);
    softStrip='url("'+c.toDataURL()+'")';
   }
  }
  if(!softStrip)return ['linear-gradient(to right,transparent,#000 '+width+'%)','100% 100%','no-repeat'];
  const edge='calc('+width+'% - 1px)';
  return [softStrip+',linear-gradient(to right,transparent '+edge+',#000 '+edge+')',width+'% 64px,100% 100%','repeat-y,no-repeat'];
 }
 function logoSize(v){
  const style=getComputedStyle(document.documentElement);
  const limit=parseInt(style.getPropertyValue('--ecn-logo-max'))||68;
  return Math.min(v.size||52,limit,(parseInt(style.getPropertyValue('--ec-nav-height'))||62)+6);
 }
 function render(target,role,v,src){
  if(!target)return;
  const set=(k,val)=>val==null?target.style.removeProperty(k):target.style.setProperty(k,val,'important');
  if(role==='hero'){
   // Photo width over the banner, the left edge (torn, soft or none) and its width, set on the photo area.
   const fade=v.fadeStyle||(v.fade?'torn':'off');target.dataset.fade=fade==='off'?'off':'on';target.dataset.fadeStyle=fade;
   set('width',v.width!=null?v.width+'%':null);
   set('--photo-edge',fade==='torn'&&v.fadeWidth!=null?v.fadeWidth+'%':null);
   if(fade==='soft'){
    const [mask,size,repeat]=softFade(v.fadeWidth??35);
    set('mask-image',mask);set('-webkit-mask-image',mask);set('mask-size',size);set('mask-repeat',repeat);
   }
   else for(const k of ['mask-image','-webkit-mask-image','mask-size','mask-repeat'])set(k,null);
  }
  let img=target.querySelector(':scope>img');if(!img){img=el('img');img.alt='';target.append(img)}
  img.classList.add('branding-crop-image');if(img.getAttribute('src')!==src)img.src=src;
  for(const [name,value] of Object.entries({position:'absolute',inset:role!=='logo'?((1-v.zoom)*v.y)+'% auto auto '+((1-v.zoom)*v.x)+'%':'0',width:role!=='logo'?v.zoom*100+'%':'100%',height:role!=='logo'?v.zoom*100+'%':'100%',maxWidth:'none',maxHeight:'none',objectFit:'cover',objectPosition:`${v.x}% ${v.y}%`,filter:role!=='logo'?heroFilter(target,v,role==='hero'):'none',transform:role!=='logo'?'none':'scale('+v.zoom+')',transformOrigin:`${v.x}% ${v.y}%`,borderRadius:'0',pointerEvents:'none'}))img.style.setProperty(name.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()),value,'important');
  target.style.setProperty('overflow','hidden','important');
  if(role==='logo'){
   set('position','relative');set('background',v.transparent?'transparent':v.background);
   if(document.documentElement.hasAttribute('data-eclipse-nav')){
    if(target===logo)set('--ecn-logo-request',(v.size||52)+'px');
    if(target.classList.contains('logo-border-sample'))set('width',logoSize(v)+'px');
   }else set('--ecn-logo-request',null);
   // The enlarged crop mirrors the proportion of the ring on the actual menu icon.
   const scale=target.classList.contains('logo-crop-preview')?target.offsetWidth/(document.documentElement.hasAttribute('data-eclipse-nav')?logoSize(v):logo.offsetWidth||46):1;
   set('border-width',v.border?Math.max(1,Math.min(5,v.borderWidth))*scale+'px':'0px');
   set('border-color',/^#[0-9a-f]{6}$/i.test(v.borderColour)?v.borderColour:null);
  }
  else{target.style.setProperty('background-image','none','important');// The main and alt images share a mask. Keep their opacity independent.
   (role==='character'?img:target).style.setProperty('opacity',String(v.opacity),'important');
   if(role==='character')target.style.setProperty('mask-image','linear-gradient(90deg,transparent 0%,#000 65%)','important')}
 }
 window.XianBranding.renderAlt=(target,look)=>render(target,'alt',look,look.url);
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
 // Keep the live banner's unscaled dimensions for the photo mask, text,
 // portrait and clocks. Only the complete preview shrinks to fit the dialog.
 function sizePreview(preview,stage,box,eclipse){
  const {width,height}=box,limit=width/height*32+'dvh';
  preview.style.setProperty('max-width',eclipse?'min('+width+'px,'+limit+')':limit,'important');
  preview.style.aspectRatio=width+'/'+height;
  stage.style.setProperty('width',width+'px','important');
  stage.style.setProperty('height',height+'px','important');
 }
 function fitPreview(preview,stage,box){
  const width=preview.getBoundingClientRect().width;
  if(width>0)stage.style.transform='scale('+(width/box.width)+')';
 }
 // The top bar can open Character settings while that page is hidden.
 // Measure the copy at the actual content width without exposing the page.
 function hiddenCharacterBox(stage,main){
  const css=getComputedStyle(main);
  const width=main.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight);
  if(!(width>0))return null;
  stage.style.setProperty('width',width+'px','important');
  stage.style.setProperty('height','auto','important');
  stage.style.removeProperty('min-height');
  const height=parseFloat(getComputedStyle(stage).height);
  return height>0?{width,height}:null;
 }
 function slider(parent,title,min,max,step,value,format,oninput){
  const label=el('label',undefined,'editor-range-label'),line=el('span',title),out=el('output',format(value));line.append(out);const input=el('input');input.type='range';Object.assign(input,{min,max,step,value});input.setAttribute('aria-label',title);input.oninput=()=>{out.textContent=format(Number(input.value));oninput(Number(input.value))};label.append(line,input);parent.append(label);return input;
 }
 // Colours for the banner background from the photo itself: the average along its left edge and up to
 // five main colours (similar shades merged). Works on any picture the editor shows (blob or app asset).
 async function photoColours(src){
  const im=new Image();im.src=src;await im.decode();
  const w=64,h=Math.max(1,Math.round(64*im.naturalHeight/Math.max(1,im.naturalWidth))),c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,w,h);const d=g.getImageData(0,0,w,h).data;
  const hex=(r,gr,b)=>'#'+[r,gr,b].map(n=>Math.round(n).toString(16).padStart(2,'0')).join('');
  let er=0,eg=0,eb=0,en=0;const edge=Math.max(1,Math.round(w*.1)),buckets=new Map();
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(d[i+3]<128)continue;const r=d[i],gr=d[i+1],b=d[i+2];
   if(x<edge){er+=r;eg+=gr;eb+=b;en++}
   const k=(r>>5)<<6|(gr>>5)<<3|(b>>5);const s=buckets.get(k)||[0,0,0,0];s[0]+=r;s[1]+=gr;s[2]+=b;s[3]++;buckets.set(k,s)}
  const main=[];
  for(const s of [...buckets.values()].sort((p,q)=>q[3]-p[3])){const col=[s[0]/s[3],s[1]/s[3],s[2]/s[3]];
   if(main.every(m=>Math.hypot(m[0]-col[0],m[1]-col[1],m[2]-col[2])>48))main.push(col);if(main.length===5)break}
  return {edge:en?hex(er/en,eg/en,eb/en):null,main:main.map(m=>hex(...m))};
 }
 function previewRank(stage){
  // The main character's real rank is deliberately hidden on an alt. Show
  // only the editable surface and an explanation on the detached copy.
  const rank=el('div',null,'hero-rank-data'),abyss=el('div',null,'hero-abyss'),copy=el('div');
  rank.setAttribute('data-rank-preview','');
  copy.append(el('b','Rank card preview'),el('span','No rank data for this character'));
  abyss.append(copy);rank.append(abyss);
  const previous=stage.querySelector('.hero-rank-data');
  if(previous)previous.replaceWith(rank);else stage.append(rank);
 }
 async function open(role){
  const owner=role==='hero'?altName():'';
  const editTheme=themeId(role);
  const title=role==='logo'?'Edit logo':role==='hero'&&document.documentElement.hasAttribute('data-eclipse-nav')?
    'Banner · '+(owner||window.XianRoster?.main||'XIAN'):'Edit hero image';
  const banner=role==='character'?document.querySelector('.arm-hero'):hero;
  const eclipse=role!=='logo'&&document.documentElement.hasAttribute('data-eclipse-nav');
  const main=eclipse&&role==='character'?banner.closest('main'):null;
  let box=heroBox;
  dialogStart(title);
  dialog.classList.toggle('hero-image-dialog',role!=='logo');
  let current;
  try{current=await get(role)}
  catch{
   const error=el('p','Could not open the saved picture. Your current banner has been kept.','editor-hint');
   const actions=el('div',undefined,'editor-dialog-actions');
   button('Retry',()=>open(role),actions).className='editor-save';
   dialog.append(error,actions);frameDialog();return;
  }
  const v=values(role);
  let src=current?URL.createObjectURL(current):defaults[role];
  const preview=el('div',undefined,'image-editor-preview '+(role!=='logo'?'hero-preview':'logo'));let target,stage,mini;
  if(role==='logo'){target=el('div',undefined,'logo-crop-preview');preview.append(target)}
  else{
   measure();const rect=banner.getBoundingClientRect();box=rect.width&&rect.height?rect:heroBox;stage=banner.cloneNode(true);stage.classList.remove('desktop-page-hidden');stage.classList.add('hero-crop-stage');stage.removeAttribute('id');stage.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));stage.querySelectorAll('[data-editor-ui]').forEach(n=>n.remove());stage.setAttribute('aria-hidden','true');
   stage.querySelectorAll('[data-app-text-key]').forEach(n=>n.removeAttribute('data-app-text-key'));
   stage.style.setProperty('border-color','transparent','important');
   stage.inert=true;
   stage.style.transformOrigin='0 0';
   if(eclipse)stage.classList.remove('ech-offscreen','hero-effects-paused');
   // The banner styles only apply inside the app frame, so the copy gets the same frame around it.
   const scope=el('div',undefined,'app hero-preview-scope'),scopeMain=document.createElement('div');scopeMain.className='hero-preview-main';
   for(const box of [scope,scopeMain])for(const [p,val] of Object.entries({display:'block',position:'static',padding:'0',margin:'0','min-height':'0',height:'auto',width:'auto','max-width':'none',background:'none',border:'0',overflow:'visible',transform:'none','box-shadow':'none'}))box.style.setProperty(p,val,'important');
   scopeMain.append(stage);scope.append(scopeMain);preview.append(scope);target=stage.querySelector(role==='character'?'.arm-art':'.hero-art');
   stage.style.setProperty('display',eclipse||role==='character'?'flex':'block','important');
   stage.style.setProperty('min-height','0','important');stage.style.setProperty('margin','0','important');
   sizePreview(preview,stage,box,eclipse);
  }
  const update=()=>{render(target,role,v,src);if(mini)render(mini,role,v,src);if(role==='hero')renderTint(stage,v.tint)};
  function resize(){
   if(!stage)return update();
   if(eclipse){
    const live=banner.getBoundingClientRect();
    const r=main&&!live.width?hiddenCharacterBox(stage,main):live;
    if(r?.width&&r.height&&(r.width!==box.width||r.height!==box.height)){
     box=r;sizePreview(preview,stage,box,true);
    }
   }
   fitPreview(preview,stage,box);
  }
  const observer=new ResizeObserver(resize);
  observer.observe(preview);if(eclipse)observer.observe(banner);if(main)observer.observe(main);
  const stick=el('div',undefined,role==='logo'?'editor-preview-block':'editor-preview-block editor-preview-sticky');stick.append(preview,el('p',role==='logo'?'This circle uses the same crop as your menu logo.':'Your actual banner, scaled to fit. Drag the picture to move it.','editor-preview-note'));dialog.append(stick);
  // Keep the clocks in the preview ticking with the real banner.
  const clockSync=stage?setInterval(()=>{const real=banner.querySelectorAll('.clock-value,.clock-note'),copy=stage.querySelectorAll('.clock-value,.clock-note');real.forEach((n,i)=>{if(copy[i]&&copy[i].textContent!==n.textContent)copy[i].textContent=n.textContent})},1000):0;
  if(eclipse&&owner)previewRank(stage);
  let atmosphere;
  const syncs=[];
  const group=title=>{const g=el('section',undefined,'editor-group');g.append(el('h3',title));dialog.append(g);return g};
  // A slider whose value can also be set back from code (reset, picture change) without saving a default.
  const tuned=(parent,title,min,max,step,get,put,format)=>{const input=slider(parent,title,min,max,step,get(),format,n=>{put(n);update()});
   syncs.push(()=>{input.value=get();const out=input.parentElement.querySelector('output');if(out)out.textContent=format(Number(input.value))});return input};
  // Picture: an own file button (the system one speaks the Windows language) and the crop.
  const pic=group('Picture');
  const file=el('input');file.type='file';file.accept=window.XianUploads.accept();file.hidden=true;file.setAttribute('aria-label','Choose '+role+' image');
  const fileRow=el('div',undefined,'editor-file-row');button('Choose image…',()=>file.click(),fileRow).classList.add('editor-file-button');
  const note=el('span','PNG, JPEG, WebP or AVIF · up to 10 MB · saved on this device','editor-file-note');fileRow.append(XianPhotos.picker(file),note,file);pic.append(fileRow);
  let suggest=()=>{};
  // Keep the draft entirely local. Only Apply writes blobs or updates the layout.
  const slot=role==='logo'?'logo':editTheme+'-'+role;
  const items=structuredClone(prefs.bannerLibrary?.[slot]||[]);
  const sources=new Map([['default',defaults[role]]]),pending=new Map();
  const following=!!owner&&settings(role).heroImageKey===inheritedKey;
  let selected=current||following?(settings(role)[role+'ImageKey']||role):'default';
  if(current||following)sources.set(selected,src);
  const gallery=el('div',undefined,'banner-library');
  const star=button('',()=>{
   remember();const item=items.find(i=>i.key===selected);
   item.starred=!item.starred;draw();
  },fileRow);
  star.className='banner-star';fileRow.insertBefore(star,note);
  star.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.8 2.9 6 6.6.9-4.8 4.7 1.2 6.6-5.9-3.1L6.1 21l1.2-6.6-4.8-4.7 6.6-.9Z"/></svg>';
  pic.append(gallery,el('p','Last 10 uploads · Star a picture to keep it with its settings. Apply saves your changes.','editor-hint'));
  // Alt effects follow the main per setting, independently of photo crops.
  const snapshot=()=>({values:{...v},...owner?{}:{effects:atmosphere?.snapshot()}});
  function remember(){
   let item=items.find(i=>i.key===selected);
   if(!item){item={key:selected};items.unshift(item)}
   Object.assign(item,snapshot());
  }
  function retained(){
   let count=0;
   return items.filter(i=>(i.key!=='default'&&count++<10)||i.starred||i.key===selected);
  }
  function draw(){
   const on=!!items.find(i=>i.key===selected)?.starred;
   star.setAttribute('aria-pressed',String(on));star.title=on?'Remove from favorites':'Add to favorites';
   star.setAttribute('aria-label',star.title);gallery.replaceChildren();
   for(const item of retained()){
    const url=sources.get(item.key);if(!url)continue;
    const b=button('',()=>choose(item),gallery),image=el('img');
    image.alt='';image.src=url;image.loading='lazy';b.append(image);
    b.title=(item.starred?'Favorite':'Picture')+' '+gallery.children.length;
    b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(item.key===selected));
    if(item.starred)b.append(el('span','★'));
   }
  }
  function refreshPicture(){
   syncs.forEach(f=>f());
   ranges.forEach((r,i)=>{r.value=[v.zoom,v.x,v.y,v.opacity][i];r.dispatchEvent(new Event('input'))});
   if(color){color.value=v.background;color.disabled=transparent.checked=v.transparent}
   draw();update();suggest();
  }
  function choose(item){
   if(selected===item.key)return;
   remember();selected=item.key;src=sources.get(selected);
   if(item.values)Object.assign(v,{tint:null,sharpness:0},item.values);
   if(!owner&&item.effects)atmosphere?.restore(item.effects);
   note.textContent=pending.get(selected)?.name||'PNG, JPEG, WebP or AVIF · up to 10 MB';
   refreshPicture();
  }
  let decoding=0;
  file.onchange=async()=>{
   const f=window.XianUploads.file(file.files[0]);file.value='';if(!f)return;
   if(f.size>10*1024*1024){note.textContent='Choose a PNG, JPEG, WebP or AVIF smaller than 10 MB.';return}
   const token=++decoding;
   applyButton.disabled=true;
   const url=URL.createObjectURL(f),img=new Image();img.src=url;
   try{await img.decode()}
   catch{
    URL.revokeObjectURL(url);
    if(token===decoding)note.textContent='This picture could not be opened.';
    return;
   }finally{if(token===decoding)applyButton.disabled=false}
   if(token!==decoding||!dialog.open||!gallery.isConnected||saving){URL.revokeObjectURL(url);return}
   remember();selected=crypto.randomUUID();pending.set(selected,f);sources.set(selected,url);
   src=url;note.textContent=f.name;remember();draw();update();suggest();
  };
  const ranges=[];ranges.push(slider(pic,'Zoom',1,3,.01,v.zoom,n=>Math.round(n*100)+'%',n=>{v.zoom=n;update()}));
  ranges.push(slider(pic,'Horizontal position',0,100,1,v.x,n=>n+'%',n=>{v.x=n;update()}));ranges.push(slider(pic,'Vertical position',0,100,1,v.y,n=>n+'%',n=>{v.y=n;update()}));
  let color,transparent;
  const pct=n=>Math.round(n*100)+'%';
  if(role!=='logo'){
   tuned(pic,'Sharpness',0,100,5,()=>v.sharpness,n=>v.sharpness=n,n=>n+'%');
   pic.append(el('p','Use a light touch to bring out edges. For high zoom, choose the original file at full resolution.','editor-hint'));
  }
  if(role==='hero'){
   // Blend: how much of the banner the photo covers, how its left edge fades, and its light.
   // The app's own photo width, measured without your saved width so Reset shows the real default.
   const art=hero?.querySelector('.hero-art');let ownWidth=60;
   if(art&&hero.offsetWidth){const was=art.style.getPropertyValue('width');art.style.removeProperty('width');ownWidth=Math.round(art.offsetWidth/hero.offsetWidth*100);if(was)art.style.setProperty('width',was,'important')}
   const defaultWidth=()=>Math.min(100,Math.max(30,ownWidth));
   const defaultFade=()=>v.fadeStyle==='soft'?35:Math.max(2,Math.min(20,Math.round(96/Math.max(1,(v.width??defaultWidth())/100*box.width)*100)));
   const blend=group('Blend with the banner');
   ranges.push(slider(blend,'Photo opacity',0,1,.01,v.opacity,pct,n=>{v.opacity=n;update()}));
   tuned(blend,'Photo width',30,100,1,()=>v.width??defaultWidth(),n=>{v.width=n},n=>n>=100?'Whole banner':n+'%');
   const edgeRow=el('div',undefined,'editor-segment-row');edgeRow.append(el('span','Left edge'));
   const segment=el('div',undefined,'editor-segment');segment.setAttribute('role','radiogroup');segment.setAttribute('aria-label','Left edge');
   const styles=[['torn','Torn'],['soft','Soft'],['off','None']];
   const fadeInput=tuned(blend,'Fade width',2,80,1,()=>v.fadeWidth??defaultFade(),n=>{v.fadeWidth=n},n=>n+'%');
   const syncEdge=()=>{for(const b of segment.children){const on=b.dataset.value===v.fadeStyle;b.setAttribute('aria-checked',String(on));b.classList.toggle('active',on)}fadeInput.disabled=v.fadeStyle==='off';fadeInput.parentElement.classList.toggle('editor-disabled',v.fadeStyle==='off');noPng.hidden=v.fadeStyle!=='off'};
   for(const [value,label] of styles){const b=button(label,()=>{v.fadeStyle=value;v.fadeWidth=null;syncs.forEach(f=>f());update()},segment);b.dataset.value=value;b.setAttribute('role','radio')}
   edgeRow.append(segment);blend.insertBefore(edgeRow,fadeInput.parentElement);
   const noPng=el('p','No fade: the transparency in your own PNG is used as it is.','editor-hint');blend.append(noPng);syncs.push(syncEdge);
   tuned(blend,'Brightness',.3,1.5,.01,()=>v.brightness,n=>{v.brightness=n},pct);
   tuned(blend,'Saturation',0,1.5,.01,()=>v.saturation,n=>{v.saturation=n},pct);
   // Background colour: the theme, the colour along the photo's left edge and its main colours, or your own.
   v.tint=settings(role).heroTint;
   const colours=group('Background colour');
   const swatches=el('div',undefined,'editor-swatches'),code=el('output',undefined,'editor-swatch-code');
   const swatch=(hex,label,cls)=>{const b=button('',()=>{v.tint=hex;syncTint();update()},swatches);b.className='editor-swatch'+(cls?' '+cls:'');b.dataset.hex=hex||'';b.title=label;b.setAttribute('aria-label',label);
    if(hex)b.style.setProperty('--swatch',hex);if(cls)b.append(el('span',cls==='editor-swatch-theme'?'Theme':'Edge'));return b};
   const themeColour=()=>getComputedStyle(hero).getPropertyValue('--hero-swatch-default').trim()||'#16283b';
   const themeSwatch=swatch(null,'Theme colour','editor-swatch-theme');themeSwatch.style.setProperty('--swatch',themeColour());
   const found=el('span',undefined,'editor-swatch-group');swatches.append(found);
   const own=el('label',undefined,'editor-swatch editor-swatch-own');own.title='Your own colour';const picker=el('input');picker.type='color';picker.setAttribute('aria-label','Your own colour');own.append(picker);swatches.append(own);
   picker.oninput=()=>{v.tint=picker.value;syncTint();update()};
   function syncTint(){
    const now=(v.tint||'').toLowerCase();let match=false;
    for(const b of swatches.querySelectorAll('button.editor-swatch')){const on=(b.dataset.hex||'')===now;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));match||=on}
    own.classList.toggle('active',!!now&&!match);if(now&&!match)own.style.setProperty('--swatch',now);else own.style.removeProperty('--swatch');
    picker.value=now||themeColour();code.textContent=now?now.toUpperCase():'Theme';
   }
   suggest=async()=>{
    const original=src;let colourSet;try{colourSet=await photoColours(src)}catch{colourSet=null}
    if(src!==original)return;
    found.replaceChildren();if(!colourSet)return syncTint();
    const add=(hex,label,cls)=>{const b=swatch(hex,label,cls);found.append(b)};
    if(colourSet.edge)add(colourSet.edge,'Colour along the left edge of the photo','editor-swatch-edge');
    for(const hex of colourSet.main)add(hex,'Colour from the photo '+hex.toUpperCase());
    syncTint();
   };
   swatches.append(code);colours.append(swatches);colours.append(el('p','Colours from your photo blend best. Edge is the colour along its left side.','editor-hint'));
   syncs.push(syncTint);syncEdge();syncTint();suggest();
  }
  else if(role!=='logo')ranges.push(slider(pic,'Photo opacity',0,1,.01,v.opacity,pct,n=>{v.opacity=n;update()}));
  else{const row=el('label','Circle background','editor-color-field');color=el('input');color.type='color';color.value=v.background;color.setAttribute('aria-label','Circle background');color.oninput=()=>{v.background=color.value;update()};row.append(color);const clear=el('label',undefined,'editor-check');transparent=el('input');transparent.type='checkbox';transparent.checked=v.transparent;transparent.onchange=()=>{v.transparent=transparent.checked;color.disabled=v.transparent;update()};color.disabled=v.transparent;clear.append(transparent,el('span','Transparent background'));pic.append(row,clear)}
  if(role==='logo'){
   if(document.documentElement.hasAttribute('data-eclipse-nav')){
    tuned(pic,'Menu logo size',36,68,1,()=>v.size,n=>v.size=n,n=>n+' px');
    pic.append(el('p','The logo scales down in a narrow or collapsed sidebar to keep the status visible.','editor-hint'));
   }
   const panel=group('Logo border');panel.classList.add('logo-border-panel');
   const line=el('div',null,'logo-border-line'),label=el('label',null,'editor-check');
   const enabled=el('input');enabled.type='checkbox';
   label.append(enabled,el('span','Show border'));
   mini=el('div',null,'logo-border-sample');
   mini.style.width=(logo.offsetWidth||46)+'px';mini.title='Menu size';
   line.append(label,mini);panel.append(line);
   const options=el('div');panel.append(options);
   tuned(options,'Thickness',1,5,1,()=>v.borderWidth,n=>v.borderWidth=n,n=>n+' px');
   const palette=window.XianColours.paletteRow(()=>v.borderColour,c=>{v.borderColour=c;palette.refresh();update()},'logo');
   options.append(el('span','Border colour','logo-border-title'),palette.row);
   const syncBorder=()=>{enabled.checked=v.border;options.hidden=!v.border;palette.refresh()};
   syncs.push(syncBorder);syncBorder();
   enabled.onchange=()=>{v.border=enabled.checked;syncBorder();update()};
  }
  if(role==='hero'&&window.XianHeroAtmosphere){atmosphere=window.XianHeroAtmosphere.editor(stage);atmosphere.panel.classList.remove('settings-panel');dialog.append(atmosphere.panel)}
  let saving=false;
  // Import photos still available from pre-library edits of this banner.
  if(!owner&&!prefs.bannerLibrary?.[slot]){
   try{
    const edits=journal.unpack(localStorage.getItem('xian-app-edit-history-v1'));
    for(const entry of edits.reverse()){
     for(const state of [entry.after,entry.before]){
      const p=role==='logo'?state:state?.bannerThemes?.[editTheme],key=p?.[role+'ImageKey'];
      if(key&&key!=='default'&&key!==selected&&!items.some(i=>i.key===key)&&items.length<10)items.push({key});
     }
    }
   }catch{}
  }
  remember();draw();
  for(const item of retained())if(!sources.has(item.key))read(item.key).then(blob=>{
   if(blob&&gallery.isConnected){sources.set(item.key,URL.createObjectURL(blob));draw()}
  }).catch(()=>{});
  const signature=()=>JSON.stringify([selected,snapshot(),items,owner&&atmosphere?.snapshot()]);
  const initial=signature();
  const actions=el('div',undefined,'editor-dialog-actions');dialog.append(actions);
  if(owner){
   const follow=button('Use Character banner',async()=>{
    follow.disabled=true;
    try{
     const item=await characterPhoto(owner);
     if(!dialog.open||!gallery.isConnected||saving)return;
     remember();inherited=item;selected=inheritedKey;
     const previous=sources.get(inheritedKey);
     if(previous?.startsWith('blob:'))URL.revokeObjectURL(previous);
     src=item.blob?URL.createObjectURL(item.blob):defaults.hero;
     sources.set(selected,src);
     const look=item.look;
     Object.assign(v,{zoom:look.heroZoom??1,x:look.heroX??50,y:look.heroY??50,opacity:look.heroOpacity??.72,
       sharpness:look.heroSharpness??0,width:null,fadeStyle:'torn',fadeWidth:null,brightness:1,saturation:1,tint:null});
     remember();refreshPicture();
    }catch{note.textContent='Cannot open the Character banner. Try again.'}
    finally{follow.disabled=false}
   },fileRow);
   follow.className='editor-file-button';
   follow.title='Follow the picture saved in Character → Overview';
  }
  button('Reset image',()=>{
   remember();selected='default';src=defaults[role];
   if(role==='logo')Object.assign(v,{size:52,border:true,borderWidth:1,borderColour:null});
   Object.assign(v,{zoom:1,x:50,y:50,opacity:.72,background:'#ffffff',transparent:false,width:null,fadeStyle:'torn',fadeWidth:null,brightness:1,saturation:1,sharpness:0,tint:null});
   refreshPicture();
  },actions).className='editor-quiet';
  button('Cancel',()=>{},actions).className='layout-cancel';
  const feedback=el('span','','image-save-message');
  feedback.setAttribute('role','alert');feedback.hidden=true;actions.append(feedback);
  const stored=new Map();
  const applyButton=button('Apply',async()=>{
   if(saving||applyButton.disabled)return;
   saving=true;dialog.inert=true;dialog.setAttribute('aria-busy','true');
   feedback.hidden=false;feedback.textContent='Saving…';
   let before,undoEffects,previousUrl=urls[role];
   try{
    if(role!=='logo'&&editTheme!==themeId(role))throw new Error('Character changed');
    before=structuredClone(prefs);
    remember();
    const library=structuredClone(retained());
    let imageKey=selected;
    for(const item of [...library].reverse())if(pending.has(item.key)){
     // A retry can reuse a blob already written before a settings failure.
     const key=stored.get(item.key)||await put(owner?'alt-home':role,pending.get(item.key));
     stored.set(item.key,key);
     if(item.key===selected)imageKey=key;
     item.key=key;
    }
    (prefs.bannerLibrary??={})[slot]=library;
    const dest=role==='logo'?prefs:((prefs.bannerThemes??={})[editTheme]??={});
    dest[role+'ImageKey']=imageKey;
    for(const [key,value] of Object.entries({Zoom:v.zoom,X:v.x,Y:v.y}))dest[role+key]=value;
    if(role==='hero'){dest.heroFade=v.fadeStyle!=='off';dest.heroFadeStyle=v.fadeStyle;dest.heroFadeWidth=v.fadeWidth;dest.heroWidth=v.width;dest.heroBrightness=v.brightness;dest.heroSaturation=v.saturation;dest.heroTint=v.tint||null}
    if(role!=='logo'){dest[role+'Opacity']=v.opacity;dest[role+'Sharpness']=v.sharpness;}else{
     if(document.documentElement.hasAttribute('data-eclipse-nav'))prefs.logoSize=v.size;
     prefs.logoBackground=v.background;prefs.logoTransparent=v.transparent;prefs.logoBorder=v.border;prefs.logoBorderWidth=v.borderWidth;prefs.logoBorderColour=v.borderColour}
    // When following Character, keep only crop overrides. A later change
    // of the Character picture or an inherited setting should follow it.
    if(owner&&selected===inheritedKey){
     const defaults={heroZoom:1,heroX:50,heroY:50,heroOpacity:.72,heroSharpness:0};
     for(const [k,value] of Object.entries({...defaults,...inherited?.look}))if(dest[k]===value)delete dest[k];
    }
    // Transfer the already decoded picture to the live banner. Do not
    // wait for another asynchronous read after saving the user's changes.
    loads[role]=Symbol();
    urls[role]=src.startsWith('blob:')?src:null;
    undoEffects=atmosphere?.prepare();
    apply();
    atmosphere?.commit();
    if(!save(role==='logo'?'Logo image and crop':'Hero image and crop'))throw new Error();
   }catch{
    if(before){
     for(const key of Object.keys(prefs))delete prefs[key];
     Object.assign(prefs,before);
    }
    urls[role]=previousUrl;
    try{undoEffects?.()}catch{}
    try{apply();window.XianHeroAtmosphere?.reload()}catch{}
    feedback.textContent='Could not save. Your changes are still here. Check local storage and retry.';
    return;
   }finally{
    saving=false;dialog.inert=false;dialog.removeAttribute('aria-busy');
   }
   if(previousUrl&&previousUrl!==urls[role])URL.revokeObjectURL(previousUrl);
   sources.delete(selected);
   dialog.close();
   if(role==='logo'&&v.border&&v.borderColour)window.XianColours?.remember(v.borderColour);
   if(role==='hero'&&v.tint)window.XianColours?.remember(v.tint);
   prune().catch(()=>{}).finally(()=>queueBannerSync());
  },actions);
  applyButton.className='editor-save';
  let pan;preview.style.touchAction='none';preview.onpointerdown=e=>{pan={x:e.clientX,y:e.clientY,vx:v.x,vy:v.y};preview.setPointerCapture(e.pointerId)};preview.onpointermove=e=>{if(!pan)return;v.x=Math.max(0,Math.min(100,Math.round(pan.vx-(e.clientX-pan.x)*100/preview.clientWidth)));v.y=Math.max(0,Math.min(100,Math.round(pan.vy-(e.clientY-pan.y)*100/preview.clientHeight)));ranges[1].value=v.x;ranges[2].value=v.y;ranges[1].dispatchEvent(new Event('input'));ranges[2].dispatchEvent(new Event('input'));update()};preview.onpointerup=preview.onpointercancel=()=>pan=null;
  dialog.addEventListener('close',()=>{
   observer.disconnect();clearInterval(clockSync);
   for(const url of sources.values())if(url.startsWith('blob:'))URL.revokeObjectURL(url);
  },{once:true});
  frameDialog(()=>signature()!==initial,()=>saving);update();
  if(stage)resize();
 }
 let displayedAlt=altName();
 function refreshOwner(){
  const name=altName();
  if(displayedAlt===name)return;
  displayedAlt=name;inherited=null;
  load('hero').catch(()=>{});
  window.XianHeroAtmosphere?.reload();
 }
 window.addEventListener('xian-armory-profile',refreshOwner);
 window.addEventListener('xian-appearance',refreshOwner);
 window.addEventListener('xian-alt-banner-changed',e=>{
  if(e.detail?.name===altName()&&settings('hero').heroImageKey===inheritedKey)load('hero').catch(()=>{});
 });
 window.addEventListener('xian-banner-theme',()=>{for(const role of ['hero','character'])load(role).catch(()=>{})});
 apply();for(const role of ['logo','hero','character'])load(role).catch(()=>{});queueBannerSync(8000);
 return {open,apply,ticketImages:{read,put,prune},reload:()=>Promise.all(['logo','hero','character'].map(role=>load(role).catch(()=>{})))};
}};
})();
