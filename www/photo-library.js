// Paired pictures use the same verified private image store as guide illustrations.
// Personal recents and the crop for each favourite belong only to this device.
window.XianPhotos=(()=>{
 const mobile=document.documentElement.hasAttribute('data-mobile-app'),content=window.XianContent;
 const make=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;if(text)e.textContent=text;return e};
 function button(label,fn){
  const b=make('button','xp-action',label);b.type='button';b.onclick=fn;return b;
 }
 const prefs='xian.photo.preferences.v1';
 function read(){try{return JSON.parse(localStorage.getItem(prefs))||{}}catch{return {}}}
 function change(fn){const data=read();fn(data);localStorage.setItem(prefs,JSON.stringify(data))}
 const style=make('style','');
 style.textContent=`
 .xp-tools{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:8px 0}
 html body button.xp-action{display:inline-flex!important;align-items:center;justify-content:center;gap:6px;min-height:34px!important;min-width:34px!important;padding:6px 11px!important;border-radius:8px!important;border:1px solid var(--pc-393939,#393939)!important;background:var(--pc-202020,#202020)!important;color:var(--pc-eee,#eee)!important;font:600 13px/1.3 "Segoe UI",sans-serif!important;cursor:pointer}
 html body button.xp-action:is(:hover,:focus-visible){border-color:var(--pc-4299e1,#4299e1)!important}
 html body button.xp-action[aria-pressed=true]{color:#e8bc66!important;border-color:#96733d!important}
 html body button.xp-action:disabled{opacity:.5;cursor:default}
 html body dialog.xp-library{box-sizing:border-box;position:fixed;inset:0;margin:auto!important;background:var(--pc-161616,#161616)!important;color:#fafafa!important;width:min(670px,94vw)!important;border-radius:16px!important;padding:16px!important;border:1px solid var(--pc-3c3c3c,#3c3c3c)!important;max-height:82dvh!important;overflow:auto;overscroll-behavior:contain}
 .xp-library::backdrop{background:#0009}
 .xp-title{display:flex;align-items:center;justify-content:space-between;font-size:17px;font-weight:650}
 .xp-desc{font:400 13px/1.5 "Segoe UI",sans-serif!important;color:var(--pc-bbb,#bbb)!important;margin:10px 0!important}
 .xp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(124px,1fr));gap:10px;margin-top:12px}
 .xp-tile{position:relative;min-width:0}
 html body button.xp-pic{padding:0!important;display:block;width:100%;height:100px!important;min-height:0!important;background:var(--pc-1f1f1f,#1f1f1f)!important;overflow:hidden;border:1px solid var(--pc-404040,#404040)!important;border-radius:10px!important;cursor:pointer}
 .xp-pic img{width:100%!important;height:100%!important;object-fit:cover!important;pointer-events:none}
 html body button.xp-pic:hover{border-color:var(--pc-4299e1,#4299e1)!important}
 html body .xp-tile button.xp-action{position:absolute;right:4px;top:4px;padding:4px!important;min-height:30px!important;min-width:30px!important;background:var(--pc-111d,#111d)!important}
 .xp-recents{display:flex;gap:7px;overflow-x:auto;max-width:100%;min-width:0;padding:2px 0 6px}
 .xp-recents:empty{display:none}
 html body .xp-recents button.xp-pic{position:relative;width:65px!important;height:46px!important;flex:none}
 .xp-recents b{position:absolute;top:0;right:0;padding:0 4px;color:#ffca66;background:var(--pc-111a,#111a);border-radius:4px}
 html body .xp-recents button.xp-pic[aria-pressed=true]{border:2px solid var(--pc-4299e1,#4299e1)!important}
 .xp-error{color:#f79c99;font-size:12px}
 `;
 document.head.append(style);
 async function clean(file){
  if(!file||file.size>20*1024*1024)throw Error('Choose an image up to 20 MB.');
  const bit=await createImageBitmap(file);
  const c=document.createElement('canvas'),s=Math.min(1,2400/Math.max(bit.width,bit.height));
  c.width=Math.max(1,Math.round(bit.width*s));c.height=Math.max(1,Math.round(bit.height*s));
  c.getContext('2d').drawImage(bit,0,0,c.width,c.height);bit.close();
  const out=await new Promise(r=>c.toBlob(r,'image/webp',.94));
  if(!out||out.size>10*1024*1024)throw Error('This image is too large.');
  return out;
 }
 function chooseFile(multi,fn){
  const f=make('input','');f.type='file';f.accept='image/png,image/jpeg,image/webp,image/avif,.avif,.webp';f.multiple=multi;
  f.onchange=()=>fn([...f.files]);f.click();
 }
 function thumbnail(id,fn,observer){
  const b=make('button','xp-pic'),img=make('img','');b.type='button';b.setAttribute('aria-label','Use picture');
  img.loading='lazy';img.decoding='async';img.alt='Loading picture';img.dataset.noteImage=id;b.append(img);b.onclick=fn;
  if(observer)observer.observe(img);else requestAnimationFrame(()=>{if(b.isConnected)content.hydrate(img)});return b;
 }
 function open(pick){
  const dialog=make('dialog','xp-library'),title=make('div','xp-title','Photo library'),close=button('Done',()=>dialog.close());
  const grid=make('div','xp-grid'),note=make('p','xp-desc'),status=make('div','xp-error'),actions=make('div','xp-tools');
  status.setAttribute('role','status');dialog.setAttribute('aria-label','Photo library');title.append(close);dialog.append(title,note,actions,status,grid);
  // Don't pull a full library over a mobile connection when only the first row is visible.
  const observer=new IntersectionObserver(entries=>{
   for(const {target,isIntersecting} of entries)if(isIntersecting&&target.isConnected){
    observer.unobserve(target);content.hydrate(target);
   }
  },{root:dialog,rootMargin:'180px'});
  function draw(){
   observer.disconnect();
   const ids=content.library();grid.replaceChildren();
   note.textContent=mobile?'Pictures from your linked PC. Add pictures in Settings on Windows.':ids.length+' / 120 pictures · Private to your linked devices. Choose multiple pictures at once, up to 20 MB each.';
   if(!ids.length)grid.append(make('p','xp-desc','No pictures yet.'));
   for(const id of ids){
    const tile=make('div','xp-tile'),b=thumbnail(id,async()=>{
     try{
      const blob=await content.photo(id);
      if(!blob){status.textContent='Still syncing. Keep your PC connected and try again.';return}
      if(pick){await pick(blob,id);dialog.close()}
      else {const preview=make('dialog','xp-library');const im=make('img','');im.style.width='100%';im.src=URL.createObjectURL(blob);preview.append(button('Close',()=>preview.close()),im);document.body.append(preview);preview.onclose=()=>{URL.revokeObjectURL(im.src);preview.remove()};preview.showModal()}
     }catch{status.textContent='Could not open this picture.'}
    },observer);
    tile.append(b);
    if(!mobile){
     const del=button('×',()=>{
      if(!confirm('Remove this picture from the shared library? Applied banners and saved favourites keep their copies.'))return;
      content.updateLibrary(content.library().filter(k=>k!==id));
     });
     del.setAttribute('aria-label','Remove picture from library');tile.append(del);
    }
    grid.append(tile);
   }
  }
  if(!mobile){
   const add=button('＋ Add photos',()=>chooseFile(true,async files=>{
    add.disabled=true;let skipped=0;const ids=[];
    try{
     for(const file of files){
      if(content.library().length+ids.length>=120){skipped++;continue}
      try{ids.push(await content.storePhoto(await clean(file)))}catch{skipped++}
     }
     if(ids.length)content.updateLibrary([...new Set([...ids,...content.library()])].slice(0,120));
     status.textContent=skipped?skipped+' skipped. Check file size, format or library space.':'';
    }finally{add.disabled=false}
   }));actions.append(add);
  }
  window.addEventListener('xian-private-photos',draw);
  dialog.onclose=()=>{observer.disconnect();window.removeEventListener('xian-private-photos',draw);dialog.remove()};
  dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}};
  document.body.append(dialog);dialog.showModal();draw();
 }
 function send(file,blob){
  const dt=new DataTransfer();
  dt.items.add(new File([blob],'library.webp',{type:blob.type}));
  file.files=dt.files;file.dispatchEvent(new Event('change',{bubbles:true}));
 }
 function picker(file){return button('Photo library',()=>open(blob=>send(file,blob)))}
 function tools(host,scope,apply,get,restore,initial=read().active?.[scope]){
  const tools=make('div','xp-tools'),strip=make('div','xp-recents'),err=make('div','xp-error');
  let active=initial,busy=false;
  async function select(blob,id,upload=false){
   if(busy)return;
   busy=true;err.textContent='';
   try{
    if(upload)blob=await clean(blob);
    if(!blob)throw Error('Picture unavailable');
    id=id||await content.storePhoto(blob);
    const saved=read().stars?.[scope]?.[id];
    await apply(blob,id);
    if(saved)restore(saved);
    active=id;
    change(data=>{
     (data.active??={})[scope]=id;
     data.recent=[id,...(data.recent||[]).filter(k=>k!==id)].slice(0,10);
    });draw();
   }catch{err.textContent='Choose a supported picture up to 20 MB.'}
   finally{busy=false}
  }
  const star=button('☆',()=>{
   if(!active)return;
   change(data=>{
    const fav=((data.stars??={})[scope]??={});
    if(fav[active])delete fav[active];else fav[active]=get();
   });draw();
  });
  const own=button('＋ Own photo',()=>chooseFile(false,files=>select(files[0],null,true)));
  tools.append(own,button('Photo library',()=>open(select)),star);host.append(tools,strip,err);
  function draw(){
   const data=read(),saved=data.stars?.[scope]||{};
   if(scope==='home')host.dispatchEvent(new Event('xian-photos-change'));
   star.disabled=!active;star.textContent=saved[active]?'★':'☆';star.setAttribute('aria-pressed',String(!!saved[active]));star.setAttribute('aria-label',saved[active]?'Remove favourite':'Save favourite with settings');
   strip.replaceChildren();
   for(const id of new Set([...Object.keys(saved),...(data.recent||[])])){
    const b=thumbnail(id,async()=>{try{await select(await content.photo(id),id)}catch{err.textContent='Picture unavailable.'}});b.setAttribute('aria-pressed',String(id===active));
    if(saved[id])b.append(make('b','','★'));strip.append(b);
   }
  }
  draw();
  return {select,cancel:()=>change(data=>{if(initial)(data.active??={})[scope]=initial;else if(data.active)delete data.active[scope]}),clear:()=>{active=null;change(data=>{if(data.active)delete data.active[scope]});draw()},save:()=>{if(active&&read().stars?.[scope]?.[active])change(data=>data.stars[scope][active]=get())}};
 }
 return {open,picker,tools,send,clean,thumbnail,homeStars:()=>read().stars?.home||{}};
})();
