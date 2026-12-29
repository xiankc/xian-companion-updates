/* Pictures of the Checklist cards on the phone. The PC sends only the photo that is chosen there. The phone
   follows it until a card gets a place, size or photo of its own; that choice never goes back to the PC. */
;(root=>{
 'use strict';
 const prefix='ticket-v-pc-',looks=['x','y','zoom','opacity','brightness','saturation','shade','glow'];
 const isPc=key=>typeof key==='string'&&key.startsWith(prefix);
 const fromPc=p=>{const {image,...look}=p,key=prefix+image;return {glow:100,...look,selected:key,keys:[key],favorites:{}}};
 // What the phone saved. The photo of the PC can have changed since, or be gone when the phone is no longer paired.
 function own(saved,pc){
  if(!saved)return pc||{};
  const key=pc?.selected,keys=(saved.keys||[]).filter(k=>!isPc(k));
  if(isPc(saved.selected)&&!key)return {keys,favorites:saved.favorites};
  return {...saved,selected:isPc(saved.selected)?key:saved.selected,keys:key?[key,...keys]:keys};
 }
 // Nothing left that differs: the card follows the PC, or the original picture, again.
 function same(v,pc,stock){
  const base={...stock,...pc};
  return (v.selected||null)===(base.selected||null)&&!(v.keys||[]).some(k=>k&&!isPc(k))&&looks.every(k=>(v[k]??100)===(base[k]??100));
 }
 if(typeof module==='object'&&module.exports){module.exports={own,same,fromPc,isPc};return}

 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
 let photos={};const ready=new Map(),busy=new Set();
 const shared=scene=>{const p=photos['checklist-'+scene];return p&&ready.has(p.image)?fromPc(p):null};
 // A card keeps its original picture until the photo is really on this phone.
 async function load(image,content){
  if(ready.has(image)||busy.has(image))return;busy.add(image);
  try{
   let blob=await content.photo(image);
   if(!blob){
    const img=new Image(),box=el('div');img.dataset.noteImage=image;box.hidden=true;box.append(img);document.body.append(box);
    await content.hydrate(img);box.remove();blob=await content.photo(image);
   }
   if(blob){ready.set(image,blob);root.XianScenes?.redraw()}
  }catch{/* the next copy from the PC tries again */}finally{busy.delete(image)}
 }
 function update(pictures,content){
  const before=JSON.stringify(photos);
  photos=Object.fromEntries(Object.entries(pictures||{}).filter(([id])=>id.startsWith('checklist-')));
  for(const p of Object.values(photos))load(p.image,content);
  if(JSON.stringify(photos)!==before)root.XianScenes?.redraw();
 }
 // A window of Windows becomes a sheet from the bottom: a grip, swiping down and the back button close it.
 function sheet(win,close){
  win.classList.add('phone-dialog');win.prepend(el('div','mobile-sheet-grip'));
  const shut=()=>{const ask=document.querySelector('dialog.menu-warning[open]');if(ask)ask.close();else close()};
  let swipe=false;
  new MutationObserver(()=>{
   if(win.open)win.dataset.mobileClosable='';else delete win.dataset.mobileClosable;
   if(win.open&&!swipe&&root.XianMobile){swipe=true;root.XianMobile.swipeToClose(win,shut)}
  }).observe(win,{attributes:true,attributeFilter:['open']});
  win.addEventListener('mobile-close',shut);
 }
 // The way from Checklist settings to the editor of this phone.
 function settingsRow(close){
  const b=el('button','cks-row phone-arrange'),copy=el('span','cks-copy');b.type='button';
  copy.append(el('b','','Order, size and pictures'),el('small','','Only for this phone. Your PC keeps its own layout.'));
  b.append(copy);b.onclick=()=>{close();root.XianMobile.editPage()};return b;
 }
 // The small picture in front of a card in the editor.
 function thumb(card){
  const n=el('span','phone-thumb'),art=card.querySelector('.ck-art'),pic=card.querySelector('.ck-pic'),emblem=art?.querySelector('.ck-picture');
  if(pic&&!(emblem&&!art.hasAttribute('data-own'))){n.classList.add('is-photo');n.style.backgroundImage=pic.style.backgroundImage;n.style.backgroundPosition=pic.style.backgroundPosition||pic.dataset.x+'% '+pic.dataset.y+'%'}
  else{const img=(emblem||card.querySelector('.cl-icon'))?.cloneNode();if(img){img.removeAttribute('style');img.className='';img.alt='';n.append(img)}}
  return n;
 }
 // This week has two columns. An arena needs the whole row for its counters, and a last card without a neighbour takes it too.
 const wide=c=>/-(arena|battlefield)$/.test(c.dataset.editKey)||innerWidth<375&&c.classList.contains('ck-double');
 function span(card){
  if(!card.parentElement?.matches('.ck-week-places,.ck-week'))return 0;
  if(wide(card))return 2;
  const small=[...card.parentElement.querySelectorAll(':scope>.ck-card')].filter(c=>!wide(c));
  return small.length%2&&small.at(-1)===card?2:0;
 }
 root.XianPhoneScenes={isPc,span,shared,picture:(saved,scene)=>own(saved,shared(scene)),photo:key=>isPc(key)?Promise.resolve(ready.get(key.slice(prefix.length))):null,
  same:(scene,v,stock)=>same(v,shared(scene),stock),update,sheet,settingsRow,thumb};
})(typeof window==='undefined'?globalThis:window);
