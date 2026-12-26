// Small portraits of the own Legion, with the same rules as LegionPortraits in the Windows app: only for a
// row that is on screen, at most once a week per member, two at a time, and never NCSOFT's grey figure.
window.XianPhonePortrait=(()=>{
 'use strict';
 const FRESH=7*86400000,SIZE=128,ready=new Map(),work=new Map(),quiet=new Map(),faces=new WeakMap(),queue=[];
 let busy=0,paused=0;
 const db=new Promise((resolve,reject)=>{
  const r=indexedDB.open('xian-legion-portraits',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('portraits');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
 });
 db.catch(()=>{}); // Without storage every portrait is simply asked for again after a restart.
 const store=(mode,run)=>db.then(d=>new Promise((resolve,reject)=>{
  const t=d.transaction('portraits',mode),r=run(t.objectStore('portraits'));
  t.oncomplete=()=>resolve(r?.result);t.onerror=t.onabort=()=>reject(t.error);
 }));
 // NCSOFT sends the same small PNG for everybody without a portrait. Real portraits are photos (JPEG).
 const grey=blob=>blob.type==='image/png'&&blob.size<12000;
 async function shrink(blob){
  const image=await createImageBitmap(blob),scale=Math.min(1,SIZE/Math.min(image.width,image.height)),canvas=document.createElement('canvas');
  canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);
  const pen=canvas.getContext('2d');pen.imageSmoothingQuality='high';pen.drawImage(image,0,0,canvas.width,canvas.height);image.close();
  return new Promise(resolve=>canvas.toBlob(b=>resolve(b||blob),'image/webp',.88));
 }
 async function download(url){
  if(busy>=2)await new Promise(go=>queue.push(go));
  busy++;
  try{
   if(Date.now()<paused)throw Error('paused');
   const r=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(15000)});
   if(r.status===429)paused=Date.now()+600000;
   if(!r.ok)throw Object.assign(Error('HTTP '+r.status),{answered:true});
   const blob=await r.blob();if(!/^image\/(png|jpeg|webp)$/.test(blob.type))throw Object.assign(Error('No picture'),{answered:true});
   return grey(blob)?null:await shrink(blob);
  }finally{busy--;queue.shift()?.()}
 }
 // An address for the picture, '' when there is none, or null when it could not be asked now.
 async function find(key,url){
  if(ready.has(key))return ready.get(key);
  const saved=await store('readonly',s=>s.get(key)).catch(()=>null);
  let picture=saved?.picture;
  if(!saved||Date.now()-saved.at>=FRESH){
   if(Date.now()<(quiet.get(key)||0)){if(!saved)return null}
   else try{picture=await download(url);await store('readwrite',s=>s.put({at:Date.now(),picture},key)).catch(()=>{})}
   catch(e){quiet.set(key,Date.now()+(e.answered?6*3600000:60000));if(!saved)return null}
  }
  const address=picture?URL.createObjectURL(picture):'';ready.set(key,address);return address;
 }
 const seen=new IntersectionObserver(list=>{for(const {isIntersecting,target} of list)if(isIntersecting)show(target)},{rootMargin:'250px 0px'});
 async function show(face){
  const {img,key,url}=faces.get(face)||{};if(!img)return;
  if(!work.has(key))work.set(key,find(key,url).finally(()=>work.delete(key)));
  const address=await work.get(key);
  if(address==null||!faces.has(face))return; // Asked again when the row comes back on screen.
  faces.delete(face);seen.unobserve(face);
  if(address)img.src=address;else img.dispatchEvent(new Event('error'));
 }
 // The page sets the address first and places the picture right after that.
 const portrait=(img,url,key)=>queueMicrotask(()=>{const face=img.parentElement;if(face){faces.set(face,{img,key,url});seen.observe(face)}});
 // Somebody who left the Legion also leaves the phone.
 portrait.keep=members=>{
  const own=new Set(members.map(m=>m.server+'|'+m.id)),gone=key=>!own.has(String(key).split('|').slice(1).join('|'));
  for(const [key,address] of ready)if(gone(key)){if(address)URL.revokeObjectURL(address);ready.delete(key)}
  return store('readwrite',s=>{const r=s.getAllKeys();r.onsuccess=()=>{for(const key of r.result)if(gone(key))s.delete(key)};return r}).catch(()=>{});
 };
 return portrait;
})();
