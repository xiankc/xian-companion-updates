// Phone only. Slideshow choices are separate from the selected still and PC settings.
window.XianBannerSlides=(()=>{
 'use strict';
 const key='xian.mobile.banner.slides.v1';
 const durations=[3,5,10,15,30,60,120,300];
 const stars=()=>XianPhotos.homeStars();
 function read(){
  let p;try{p=JSON.parse(localStorage.getItem(key))}catch{}
  const ids=Object.keys(stars());
  return {enabled:p?.enabled===true,seconds:durations.includes(p?.seconds)?p.seconds:10,
   order:Array.isArray(p?.order)?[...new Set(p.order.filter(id=>ids.includes(id)))]:ids};
 }
 const hero=document.querySelector('#overview .hero')||document.querySelector('.hero');
 const original=hero?.querySelector('.hero-art');
 // The clock text needs a fade even at full photo opacity. Vary alpha slightly
 // across each scanline so rounding doesn't leave solid horizontal bands.
 // Generate once for the still and the entire slideshow, never per frame.
 function prepareFade(){
  const strip=document.createElement('canvas'),w=strip.width=64,h=strip.height=512;
  const ctx=strip.getContext('2d');if(!ctx)return;
  const pixels=ctx.createImageData(w,h);
  let seed=12345;
  for(let y=0;y<h;y++){
   const t=y/(h-1);
   const alpha=255*(t<=.3?1:t<.62?1-.65*(t-.3)/.32:t<.92?.35*(.92-t)/.3:0);
   const amount=Math.min(4,alpha,255-alpha);
   for(let x=0;x<w;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    pixels.data[(y*w+x)*4+3]=alpha+amount*(seed/2147483648-1);
   }
  }
  ctx.putImageData(pixels,0,0);
  hero.style.setProperty('--phone-banner-mask','url("'+strip.toDataURL()+'") 0 0 / 64px 100% repeat-x');
 }
 let generation=0,timer,stage,pending,playing=false,visible=false;
 function remove(frame){
  if(!frame)return;
  frame.getAnimations().forEach(a=>a.cancel());
  frame.remove();URL.revokeObjectURL(frame.querySelector('img').src);
 }
 function stop(){
  generation++;clearTimeout(timer);playing=false;
  original?.classList.remove('phone-slide-covered');
  remove(pending);pending=null;
  stage?.querySelectorAll('.phone-slide-frame').forEach(remove);
  stage?.remove();stage=null;
 }
 function reconcile(){
  if(!original||!visible||document.hidden||document.documentElement.classList.contains('mobile-banner-editing')){
   if(playing)stop();
   return;
  }
  if(playing)return;
  const {enabled,seconds,order}=read();
  if(!enabled||order.length<2)return;
  const run=++generation,settings=stars();
  playing=true;
  let previous=null,index=0;
  function show(frame){
   if(run!==generation)return;
   pending=null;
   if(!stage){
    stage=document.createElement('div');stage.className='hero-art phone-slide-stage';
    stage.setAttribute('aria-hidden','true');
    original.after(stage);original.classList.add('phone-slide-covered');
   }
   stage.append(frame);
   const old=previous;previous=frame;
   const deadline=performance.now()+seconds*1000;
   // Fade just the incoming composite over the intact previous photo. One
   // shared vertical mask keeps the edges constant throughout the blend.
   if(old&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const blend=frame.animate([{opacity:0},{opacity:1}],{duration:800,easing:'ease-in-out'});
    blend.onfinish=()=>{if(run===generation){remove(old);prepare(deadline)}};
   }else{remove(old);prepare(deadline)}
  }
  async function prepare(deadline){
   for(let tries=0;tries<order.length;tries++){
    const id=order[index++%order.length];
    if(previous?.dataset.slideId===id)continue;
    let url;
    try{
     const blob=await XianContent.photo(id);
     if(run!==generation)return;
     if(!blob)continue;
     const img=new Image(),frame=document.createElement('div'),crop=settings[id];
     url=URL.createObjectURL(blob);img.decoding='async';img.src=url;img.alt='';
     await img.decode();
     if(run!==generation){URL.revokeObjectURL(url);return}
     frame.className='phone-slide-frame';frame.dataset.slideId=id;
     frame.style.backgroundColor=hero.querySelector('.hero-colour-wash')?.style.backgroundColor||'var(--hero-swatch-default,#151515)';
     img.style.opacity=String(crop.opacity??.72);
     const pos=(crop.x??50)+'% '+(crop.y??50)+'%';
     img.style.setProperty('object-position',pos,'important');
     img.style.transformOrigin=pos;img.style.transform='scale('+(crop.zoom||1)+')';
     frame.append(img);
     pending=frame;
     timer=setTimeout(()=>show(frame),Math.max(0,deadline-performance.now()));
     return;
    }catch{if(url)URL.revokeObjectURL(url);if(run!==generation)return}
   }
   // A missing favourite never replaces the last good picture with a blank.
  }
  prepare(0);
 }
 if(original){
  prepareFade();
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;reconcile()}).observe(hero);
  document.addEventListener('visibilitychange',reconcile);
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',reconcile);
 }
 function editor(section,tools,toggle,el){
  stop();
  const draft=read(),box=section('Slideshow'),speed=el('label','slide-speed'),select=el('select');
  const list=el('div','phone-slide-list'),hint=el('p','mobile-home-hint');
  const enable=toggle('Play favourites',()=>draft.enabled,v=>{draft.enabled=v;draw()});
  select.setAttribute('aria-label','Time per photo');
  for(const s of durations)select.add(new Option(s<60?s+' seconds':s===60?'1 minute':s/60+' minutes',s));
  select.value=draft.seconds;select.onchange=()=>draft.seconds=Number(select.value);
  speed.append(el('span','','Time per photo'),select);
  box.append(enable,speed,hint,list);
  function draw(){
   const ids=Object.keys(stars());
   draft.order=draft.order.filter(id=>ids.includes(id));
   const n=draft.order.length;
   const checkbox=enable.querySelector('input');
   if(ids.length<2)draft.enabled=false;
   checkbox.checked=draft.enabled;checkbox.disabled=ids.length<2;
   speed.hidden=!draft.enabled;list.hidden=!draft.enabled;
   hint.textContent=ids.length<2?'Star at least two photos under Photo to start a slideshow.':
    !draft.enabled?'Choose which favourites appear on Home and in what order.':
    n<2?'Select at least two photos to start.':n+' photos · Use the arrows to change the order.';
   list.replaceChildren();
   if(!draft.enabled)return;
   for(const [i,id] of [...draft.order,...ids.filter(k=>!draft.order.includes(k))].entries()){
    const item=el('div','slide-choice'),selected=i<n;
    const include=()=>{if(selected)draft.order.splice(i,1);else draft.order.push(id);draw()};
    const photo=XianPhotos.thumbnail(id,include);
    photo.setAttribute('aria-label',(selected?'Exclude':'Include')+' photo '+(i+1));
    photo.setAttribute('aria-pressed',String(selected));
    const label=el('label','slide-label'),cb=el('input');cb.type='checkbox';cb.checked=selected;cb.onchange=include;
    label.append(cb,el('span','',selected?'Photo '+(i+1):'Off'));
    item.append(photo,label);
    for(const delta of [-1,1]){
     const b=el('button','slide-move');b.type='button';
     b.setAttribute('aria-label','Move photo '+(i+1)+(delta<0?' up':' down'));
     b.innerHTML='<svg class="phone-symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="'+(delta<0?'m6 15 6-6 6 6':'m6 9 6 6 6-6')+'"/></svg>';
     b.disabled=!selected||i+delta<0||i+delta>=n;
     b.onclick=()=>{draft.order.splice(i,1);draft.order.splice(i+delta,0,id);draw()};
     item.append(b);
    }
    list.append(item);
   }
  }
  let known=new Set(Object.keys(stars()));
  tools.addEventListener('xian-photos-change',()=>{
   const ids=Object.keys(stars());
   for(const id of ids)if(!known.has(id)&&!draft.order.includes(id))draft.order.push(id);
   known=new Set(ids);draw();
  });
  draw();
  return {save(){
   if(draft.enabled&&draft.order.length<2){box.open=true;hint.scrollIntoView({block:'center'});return false}
   localStorage.setItem(key,JSON.stringify(draft));return true;
  }};
 }
 return {editor,reconcile};
})();
