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
 let generation=0,timer,playing=false,visible=false;
 function remove(frame){
  if(!frame)return;
  frame.remove();URL.revokeObjectURL(frame.querySelector('img').src);
 }
 function stop(){
  generation++;clearTimeout(timer);playing=false;
  original?.classList.remove('phone-slide-covered');
  hero?.querySelectorAll('.phone-slide-frame').forEach(remove);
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
  async function next(){
   for(let tries=0;tries<order.length;tries++){
    const id=order[index++%order.length];
    if(previous?.dataset.slideId===id)continue;
    let url;
    try{
     const blob=await XianContent.photo(id);
     if(run!==generation)return;
     if(!blob)continue;
     const img=new Image(),frame=document.createElement('div'),crop=settings[id];
     url=URL.createObjectURL(blob);img.src=url;img.alt='';
     await img.decode();
     if(run!==generation){URL.revokeObjectURL(url);return}
     frame.className='hero-art phone-slide-frame';frame.dataset.slideId=id;
     frame.setAttribute('aria-hidden','true');
     frame.style.setProperty('opacity',String(crop.opacity??.72),'important');
     const pos=(crop.x??50)+'% '+(crop.y??50)+'%';
     img.style.setProperty('object-position',pos,'important');
     img.style.transformOrigin=pos;img.style.transform='scale('+(crop.zoom||1)+')';
     frame.append(img);
     (previous||original).after(frame);
     const old=previous;previous=frame;
     original.classList.add('phone-slide-covered');
     if(old){
      if(matchMedia('(prefers-reduced-motion: reduce)').matches)remove(old);
      else{
       frame.animate([{opacity:0},{opacity:crop.opacity??.72}],{duration:500,easing:'ease-in-out'});
       const fade=old.animate([{opacity:getComputedStyle(old).opacity},{opacity:0}],{duration:500,easing:'ease-in-out'});
       fade.onfinish=()=>remove(old);
      }
     }
     timer=setTimeout(next,seconds*1000);return;
    }catch{if(url)URL.revokeObjectURL(url);if(run!==generation)return}
   }
   // A missing favourite never replaces the last good picture with a blank.
  }
  next();
 }
 if(original){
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
