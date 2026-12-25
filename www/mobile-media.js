/* Full-screen Notes photos, guide illustrations and the Guides player share one rotatable surface.
   The Android activity and the dashboard underneath stay in portrait. */
(()=>{'use strict';
const root=document.documentElement;
const make=(tag,cls)=>{const n=document.createElement(tag);n.className=cls;return n};
const symbols={
 previous:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
 rotate:'M4 10a8 8 0 0 1 13-4l3 3m0-5v5h-5M20 14a8 8 0 0 1-13 4l-3-3m0 5v-5h5',
 close:'M6 6l12 12M18 6 6 18',minus:'M5 12h14',plus:'M5 12h14M12 5v14',
 external:'M14 4h6v6M20 4 10 14M10 5H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-5'
};
const icon=key=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+symbols[key]+'"/></svg>';
// Keep rotate and close in the same order for photos and videos.
function button(key,label){
 const b=make('button','mobile-media-button media-'+key);
 b.type='button';b.setAttribute('aria-label',label);b.innerHTML=icon(key);
 if(key==='rotate')b.append('Rotate');
 return b;
}

// Measure the safe area in portrait pixels and rotate just its contents. A button works
// even on devices without motion events. A fresh physical turn overrides the last tap.
function rotation(space,panel,turn,resize){
 let angle=0,physical=null,candidate,timer,lastMotion=-Infinity,manual=false;
 const layout=()=>{
  const w=space.clientWidth,h=space.clientHeight;
  if(!w||!h)return;
  const wide=angle!==0;
  panel.style.setProperty('--media-width',(wide?h:w)+'px');
  panel.style.setProperty('--media-height',(wide?w:h)+'px');
  panel.style.transform='rotate('+angle+'deg)';
  panel.classList.toggle('media-wide',wide||w>h);
  turn.setAttribute('aria-pressed',String(wide));
  turn.setAttribute('aria-label',wide?'Rotate back to portrait':'Rotate to landscape');
  resize?.(wide?h:w,wide?w:h,angle);
 };
 const sample=(x,y)=>{
  if(document.hidden||space.clientWidth>space.clientHeight)return;
  // Ignore a phone lying flat or passing through the diagonal during a turn.
  const next=Math.abs(x)>.73&&Math.abs(y)<.55?(x>0?90:-90):y>.73&&Math.abs(x)<.55?0:null;
  if(candidate===next)return;
  candidate=next;clearTimeout(timer);
  if(next===null||next===physical)return;
  timer=setTimeout(()=>{
   const initial=physical===null;physical=next;
   if(initial&&manual)return;
   if(angle!==next){angle=next;layout()}
  },230);
 };
 const motion=e=>{
  const g=e.accelerationIncludingGravity;
  if(!Number.isFinite(g?.x)||!Number.isFinite(g.y)||!Number.isFinite(g.z))return;
  const length=Math.hypot(g.x,g.y,g.z);if(length<7||length>13)return;
  lastMotion=performance.now();sample(g.x/length,g.y/length);
 };
 const orientation=e=>{
  if(performance.now()-lastMotion<900||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
  const b=e.beta*Math.PI/180,g=e.gamma*Math.PI/180;
  sample(-Math.cos(b)*Math.sin(g),Math.sin(b));
 };
 turn.onclick=()=>{
  clearTimeout(timer);if(candidate!=null)physical=candidate;
  manual=true;angle=angle?0:(physical||90);layout();
 };
 const observer=new ResizeObserver(layout);observer.observe(space);
 root.classList.add('mobile-media-open');layout();
 window.addEventListener('devicemotion',motion);
 window.addEventListener('deviceorientation',orientation);
 return ()=>{
  clearTimeout(timer);observer.disconnect();turn.onclick=null;
  window.removeEventListener('devicemotion',motion);
  window.removeEventListener('deviceorientation',orientation);
  root.classList.remove('mobile-media-open');
 };
}

// The PC sync placeholders are images too. Only browse actual decoded screenshots.
const readyPhoto=img=>img.src.startsWith('blob:')&&img.complete&&img.naturalWidth>0;

// View one guide illustration or the screenshots in a single note, preserving the scroll position.
function openPhoto(source){
 if(document.querySelector('.mobile-photo-viewer'))return;
 const note=source.closest('.note-rich');
 const dialog=make('dialog','mobile-photo-viewer'),space=make('div','mobile-photo-space'),panel=make('div','mobile-photo-panel');
 const surface=make('div','mobile-photo-surface'),strip=make('div','mobile-photo-strip');
 const photo=make('img','mobile-photo-image'),preview=make('img','mobile-photo-preview');
 photo.src=source.src;photo.alt=source.alt||'Screenshot';photo.draggable=false;preview.alt='';
 strip.append(photo);surface.append(strip);
 const header=make('div','mobile-photo-header'),name=make('strong','mobile-photo-title');
 name.textContent=note?(source.closest('.note-detail,.xian-note-dialog')?.querySelector('header h2')?.textContent||'Screenshot'):(source.alt||'Guide image');
 const turn=button('rotate','Rotate to landscape'),close=button('close','Close screenshot');
 const count=make('span','mobile-photo-count');count.setAttribute('aria-live','polite');
 header.append(name,count,turn,close);
 const toolbar=make('div','mobile-photo-zoom'),minus=button('minus','Zoom out'),plus=button('plus','Zoom in');
 const previous=button('previous','Previous screenshot'),next=button('next','Next screenshot');
 const fit=make('button','mobile-media-button media-fit');fit.type='button';fit.setAttribute('aria-label','Fit screenshot to screen');
 if(!note){close.setAttribute('aria-label','Close image');fit.setAttribute('aria-label','Fit image to screen')}
 toolbar.append(previous,minus,fit,plus,next);
 panel.append(surface,header,toolbar);space.append(panel);dialog.append(space);
 dialog.id='mobilePhotoViewer';dialog.setAttribute('aria-label',name.textContent);dialog.dataset.mobileClosable='';
 document.body.append(dialog);dialog.showModal();close.focus({preventScroll:true});

 let w,h,iw,ih,angle,x=0,y=0,z=1,max=8,tap,lastTap,tapTimer,pinch,swipe;
 let photos,index,slide,offset=0;
 const points=new Map(),clamp=(n,limit)=>Math.max(-limit,Math.min(limit,n));
 // Include screenshots that finish syncing while the viewer is open.
 function refreshGallery(){
  const loaded=note?[...note.querySelectorAll('img[data-note-image]')].filter(readyPhoto):[source];
  if(!loaded.includes(source))return;
  photos=loaded;index=photos.indexOf(source);
  previous.disabled=index===0;next.disabled=index===photos.length-1;
  previous.hidden=next.hidden=count.hidden=photos.length===1;
  count.textContent=(index+1)+' / '+photos.length;
 }
 refreshGallery();note?.addEventListener('load',refreshGallery,true);
 // Only allow panning over actual image pixels. A zoomed-out picture stays centred.
 function draw(){
  x=clamp(x,Math.max(0,(iw*z-w)/2));y=clamp(y,Math.max(0,(ih*z-h)/2));
  photo.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+z+')';
  const label=Math.round(z*100)+'%';if(fit.textContent!==label)fit.textContent=label;
  minus.disabled=z<=1;plus.disabled=z>=max;
 }
 // Preserve the zoom centre on rotation. A newly selected photo always opens fitted.
 function sizePhoto(){
  const old=iw,scale=Math.min(w/source.naturalWidth,h/source.naturalHeight);
  iw=source.naturalWidth*scale;ih=source.naturalHeight*scale;
  max=Math.min(24,Math.max(8,2/scale));z=Math.min(max,z);
  if(old){x*=iw/old;y*=iw/old}
  points.clear();swipe=pinch=tap=lastTap=null;clearTimeout(tapTimer);
  photo.style.width=iw+'px';photo.style.height=ih+'px';draw();
 }
 // Slide in the panel's own horizontal direction so landscape works on either side.
 function resetSlide(){
  slide?.cancel();slide=null;offset=0;strip.style.transform='';preview.remove();preview.removeAttribute('src');
 }
 function dragSlide(dx){
  const side=-Math.sign(dx),other=side&&photos[index+side];
  if(other){
   if(preview.src!==other.src)preview.src=other.src;
   preview.style.left=(side*100)+'%';
   if(!preview.parentNode)strip.append(preview);
  }else preview.remove();
  offset=other?clamp(dx,w):clamp(dx*.22,36);
  strip.style.transform='translateX('+offset+'px)';
 }
 // Commit immediately, then finish the movement without delaying the next gesture.
 function selectPhoto(step){
  const dest=photos[index+step],from=offset;
  resetSlide();
  if(step&&dest){
   source=dest;photo.src=dest.src;x=y=0;z=1;refreshGallery();sizePhoto();
  }else step=0;
  if(!(from||step)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  dragSlide(from+step*w);
  slide=strip.animate([{transform:strip.style.transform},{transform:'translateX(0)'}],{duration:170,easing:'ease-out'});
  offset=0;strip.style.transform='';
  slide.onfinish=e=>{if(slide===e.target)resetSlide()};
 }
 previous.onclick=()=>selectPhoto(-1);next.onclick=()=>selectPhoto(1);
 const stop=rotation(space,panel,turn,(width,height,degrees)=>{
  resetSlide();w=width;h=height;angle=degrees;sizePhoto();
 });
 // Translate fingers back to the photo's axes, even when the phone is held the other way round.
 function point(e){
  const r=space.getBoundingClientRect(),a=e.clientX-r.left-r.width/2,b=e.clientY-r.top-r.height/2;
  return angle===90?{x:b,y:-a}:angle===-90?{x:-b,y:a}:{x:a,y:b};
 }
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const gesture=()=>{
  const [a,b=a]=points.values();
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:dist(a,b)};
 };
 // Keep the part being read under the pinch centre throughout a zoom or drag.
 function zoom(value,from={x:0,y:0},to=from,start={x,y,z}){
  z=Math.min(max,Math.max(1,value));
  x=to.x+(start.x-from.x)*z/start.z;y=to.y+(start.y-from.y)*z/start.z;draw();
 }
 minus.onclick=()=>zoom(z/1.6);plus.onclick=()=>zoom(z*1.6);fit.onclick=()=>zoom(1);
 surface.onpointerdown=e=>{
  if(e.button!==0||points.size>=2)return;
  resetSlide();
  const p=point(e);points.set(e.pointerId,p);surface.setPointerCapture(e.pointerId);
  tap=points.size===1?{...p,at:performance.now()}:null;
  swipe=tap&&z===1&&photos.length>1?tap:null;
  if(!tap){pinch={x,y,z,origin:gesture()};lastTap=null;clearTimeout(tapTimer)}
 };
 surface.onpointermove=e=>{
  if(!points.has(e.pointerId))return;
  const a=gesture(),p=point(e);points.set(e.pointerId,p);const b=gesture();
  if(tap&&dist(tap,p)>7)tap=null;
  if(swipe&&!tap){
   const dx=p.x-swipe.x,dy=p.y-swipe.y;
   if(!offset&&Math.abs(dy)>Math.abs(dx))swipe=null;
   else{dragSlide(dx);lastTap=null;clearTimeout(tapTimer)}
   return;
  }
  // Both fingers move in separate events. Use one fixed origin to avoid drift at the edges.
  if(!pinch)zoom(z,a,b);
  else if(pinch.origin.d>2)zoom(pinch.z*b.d/pinch.origin.d,pinch.origin,b,pinch);
  else pinch={x,y,z,origin:b};
 };
 const end=e=>{
  if(!points.delete(e.pointerId))return;
  const p=point(e),now=performance.now();
  if(swipe&&(!tap||dist(swipe,p)>7)){
   const dx=p.x-swipe.x,dy=p.y-swipe.y;
   const far=Math.abs(dx)>=Math.min(96,w*.18)||(now-swipe.at<270&&Math.abs(dx)>=38);
   selectPhoto(e.type==='pointerup'&&far&&Math.abs(dx)>Math.abs(dy)*1.3?-Math.sign(dx):0);
  }else if(e.type==='pointerup'&&tap&&now-tap.at<320&&dist(tap,p)<8){
   clearTimeout(tapTimer);
   if(lastTap&&now-lastTap.at<300&&dist(lastTap,p)<34){
    zoom(z>1?1:2.5,p);lastTap=null;
   }else{
    lastTap={...p,at:now};
    tapTimer=setTimeout(()=>panel.classList.toggle('media-clear'),300);
   }
  }
  swipe=pinch=tap=null;
 };
 for(const type of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(type,end);
 surface.oncontextmenu=e=>e.preventDefault();
 const dismiss=()=>{
  if(!dialog.isConnected)return;
  stop();resetSlide();note?.removeEventListener('load',refreshGallery,true);
  clearTimeout(tapTimer);points.clear();removeEventListener('hashchange',dismiss);
  if(dialog.open)dialog.close();dialog.remove();
 };
 close.onclick=dismiss;dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
 dialog.addEventListener('close',dismiss);dialog.addEventListener('mobile-close',dismiss);
 addEventListener('hashchange',dismiss);
}
document.addEventListener('click',e=>{
 const img=e.target.closest?.('.note-rich img[data-note-image],#guides .rg-content img.rg-z');
 if(!img||!img.complete||!img.naturalWidth)return;
 if(img.hasAttribute('data-note-image')&&!readyPhoto(img))return;
 e.preventDefault();e.stopPropagation();openPhoto(img);
},true);

// Rotate the existing iframe in place, keeping playback, start time and the external YouTube link.
function guideVideo(modal){
 const bar=modal.querySelector('.gd-modal-bar'),panel=modal.querySelector('.gd-modal-panel');
 const close=bar.querySelector('.gd-modal-close'),link=bar.querySelector('.gd-modal-link');
 const turn=button('rotate','Rotate to landscape');close.before(turn);
 link.setAttribute('aria-label','Open on YouTube');link.innerHTML=icon('external');
 modal.addEventListener('mobile-close',()=>close.click());
 let stop;
 const update=()=>{
  if(modal.hidden){
   stop?.();stop=null;delete modal.dataset.mobileClosable;
  }else if(!stop){
   modal.dataset.mobileClosable='';stop=rotation(modal,panel,turn);
  }
 };
 new MutationObserver(update).observe(modal,{attributes:true,attributeFilter:['hidden']});update();
}
// The desktop dashboard creates the player when it mounts Guides.
function attachGuideVideo(){
 const modal=document.querySelector('.gd-modal');
 if(modal){guideVideo(modal);return true}
 return false;
}
if(!attachGuideVideo()){
 const watch=new MutationObserver(()=>{if(attachGuideVideo())watch.disconnect()});
 watch.observe(document.body,{childList:true});
}
})();
