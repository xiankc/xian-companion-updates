/* Android adaptation of the desktop Gathering & Market page (1.44.0).
   The shared page owns quotes, rankings and the selected resource. */
(()=>{'use strict';
 const $=s=>document.querySelector(s),page=$('#market');
 if(!page)return;
 const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
 const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
 let closeSheet=null;
 // Temporarily move the existing picker or list into a phone sheet, preserving its bindings.
 function showSheet(body,title){
  closeSheet?.();
  const back=node('div','mobile-tip-shade'),sheet=node('section','mobile-alt-sheet mobile-market-sheet');
  const head=node('div','mobile-alt-sheet-head'),done=node('button','mobile-alt-sheet-done','Done');
  const home=body.parentNode,after=body.nextSibling,wasHidden=body.hidden;
  done.type='button';head.append(node('strong','',title),done);
  sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label',title);sheet.setAttribute('aria-modal','true');
  sheet.dataset.mobileClosable='';body.hidden=false;sheet.append(node('div','mobile-sheet-grip'),head,body);
  const close=()=>{
   if(!sheet.isConnected)return;
   body.hidden=wasHidden;home.insertBefore(body,after);sheet.remove();back.remove();
   document.documentElement.classList.remove('mobile-tip-open');closeSheet=null;
   if(body.id==='mapResourceMenu')$('#mapResourceTrigger').setAttribute('aria-expanded','false');
  };
  done.onclick=back.onclick=close;sheet.addEventListener('mobile-close',close);
  window.XianMobile.swipeToClose(sheet,close);
  document.body.append(back,sheet);document.documentElement.classList.add('mobile-tip-open');closeSheet=close;
 }

 // Reuse XIAN's packaged map, ranked area list and marker preferences.
 function mountMap(){
 const card=document.getElementById('gatherMapCard'),layout=card?.querySelector('.gather-map-layout');if(!card||!layout)return;
 const prefKey='xian-gather-map-v1';let pref={labels:true,dots:false};try{Object.assign(pref,JSON.parse(localStorage.getItem(prefKey)||'{}'))}catch{}
 const persist=()=>{try{localStorage.setItem(prefKey,JSON.stringify(pref))}catch{}};
 const wrap=node('div','app-gmap'),stage=node('div','app-gmap-stage'),canvas=node('canvas'),ctx=canvas.getContext('2d');
 const tools=node('div','app-gmap-tools');
 const labelsBtn=node('button','app-gmap-chip');labelsBtn.type='button';labelsBtn.innerHTML=icon('M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z')+'<span>Area names</span>';
 labelsBtn.setAttribute('aria-label','Area names');
 const style=node('div','app-gmap-seg');style.setAttribute('role','group');style.setAttribute('aria-label','Pin style');
 const iconsBtn=node('button',undefined,'Icons'),dotsBtn=node('button',undefined,'Dots');iconsBtn.type=dotsBtn.type='button';style.append(iconsBtn,dotsBtn);tools.append(labelsBtn,style);
 const zoomBox=node('div','app-gmap-zoom');const zin=node('button'),zout=node('button'),zfit=node('button');
 zin.innerHTML=icon('M12 5v14M5 12h14');zout.innerHTML=icon('M5 12h14');zfit.innerHTML=icon('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5');
 zin.title='Zoom in';zout.title='Zoom out';zfit.title='Show all pins';for(const b of [zin,zout,zfit]){b.type='button';b.setAttribute('aria-label',b.title)}zoomBox.append(zin,zout,zfit);
 const status=node('div','app-gmap-status'),credit=node('div','app-gmap-credit','Map art © NCSOFT');
 stage.append(canvas,tools,zoomBox,status,credit);
 const side=node('aside','app-gmap-side'),sideHead=node('div','app-gmap-side-head'),sideTitle=node('span',undefined,'Where to find'),sideCount=node('b'),list=node('div','app-gmap-list'),more=node('button','app-gmap-more');more.type='button';
 sideHead.append(sideTitle,sideCount);side.append(sideHead,list,more);
 wrap.append(stage,side);layout.before(wrap);card.classList.add('app-gmap-ready');
 const select=$('#mapResourceSelect'),trigger=$('#mapResourceTrigger'),menu=$('#mapResourceMenu'),expand=$('#expandGatherMap');
 const areasButton=node('button','app-gmap-areas','Where to find');
 areasButton.type='button';wrap.append(areasButton);areasButton.onclick=()=>showSheet(side,'Where to find');
 canvas.setAttribute('role','img');
 // Open the existing icon menu above the tab bar, including in the enlarged map.
 trigger.addEventListener('click',e=>{
  e.stopImmediatePropagation();
  trigger.setAttribute('aria-expanded','true');showSheet(menu,'Map resource');
  const selected=menu.querySelector('.active');menu.scrollTop=selected?selected.offsetTop-menu.clientHeight/2:0;
 },true);
 menu.addEventListener('click',e=>{if(e.target.closest('[data-resource-option]'))closeSheet?.()});
 let world=null,art=[],pinImg=null,points=[],areas=[],picked=null,showAll=false,material='',view={x:50,y:50,z:1},frame=0;
 let icons=null,loaded='';
 // Use the packaged icons and the actual atlas count even when the price feed refreshes.
 function syncHeading(){
  const count=$('#gatherMapCount'),label=$('#whereRegion').textContent.trim()+' · '+points.length+' map pins';
  if(count.textContent!==label)count.textContent=label;
  const setIcon=(img,family)=>{
   const path=icons.get(family);
   if(img&&path&&img.getAttribute('src')!==path)img.src=path;
  };
  for(const img of menu.querySelectorAll('[data-resource-option] img'))setIcon(img,img.closest('[data-resource-option]').dataset.resourceOption);
  setIcon($('#gatherMapIcon'),select.value);setIcon($('#mapResourceTriggerIcon'),select.value);
 }
 const cache=new Map();
 const load=file=>{
  if(!cache.has(file))cache.set(file,fetch('assets/'+file+'.json').then(r=>{
   if(!r.ok)throw Error(file);return r.json();
  }).catch(err=>{cache.delete(file);throw err}));
  return cache.get(file);
 };
 const size=()=>[canvas.clientWidth,canvas.clientHeight];
 const scale=()=>Math.min(...size())/100*view.z;
 const redraw=()=>{if(!frame)frame=requestAnimationFrame(draw)};
 // Attribute pins to the actual region boundaries in the atlas.
 function inside([x,y],poly){let r=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,b]=poly[i],[c,d]=poly[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)r=!r}return r}
 // Keep the selected pins clear of both rows of controls.
 function fit(){
  const [w,h]=size();if(!w||!h)return;
  const list=picked?.pins||points;
  if(!list.length){view={x:50,y:50,z:1};redraw();return}
  let x0=100,y0=100,x1=0,y1=0;for(const [x,y] of list){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
  const extent=Math.min((w-36)/Math.max(4,x1-x0),(h-116)/Math.max(4,y1-y0));
  view={x:(x0+x1)/2,y:(y0+y1)/2,z:Math.max(.8,Math.min(14,100*extent/Math.min(w,h)))};redraw();
 }
 // Paint only visible pins. Cache membership so panning never repeats polygon tests.
 function draw(){
  frame=0;const [w,h]=size(),dpr=Math.min(devicePixelRatio||1,2.5);if(!w||!h)return;
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#0c0c0c';ctx.fillRect(0,0,w,h);if(!world)return;
  const s=scale(),toScreen=([x,y])=>[w/2+(x-view.x)*s,h/2+(y-view.y)*s];
  const [ox,oy]=toScreen([0,0]),cols=world.columns||1,rows=world.rows||1,tw=100*s/cols,th=100*s/rows;
  art.forEach((im,i)=>{if(im.complete&&im.naturalWidth)ctx.drawImage(im,ox+(i%cols)*tw,oy+Math.floor(i/cols)*th,tw+.5,th+.5)});
  if(picked){ctx.save();ctx.lineWidth=2;ctx.strokeStyle='#4aa8ff';ctx.fillStyle='rgba(74,168,255,.08)';for(const ring of picked.region.polygons){ctx.beginPath();ring.forEach((p,i)=>{const [x,y]=toScreen(p);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.fill();ctx.stroke()}ctx.restore()}
  const pin=Math.max(13,Math.min(32,10+view.z*2.7));
  for(const p of points){const [x,y]=toScreen(p);if(x<-pin||y<-pin||x>w+pin||y>h+pin)continue;ctx.globalAlpha=!picked||picked.members.has(p)?1:.26;
   if(pref.dots||!pinImg?.naturalWidth){ctx.beginPath();ctx.arc(x,y,Math.max(3.5,pin/5),0,Math.PI*2);ctx.fillStyle='#4aa8ff';ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='#0b1a2b';ctx.stroke()}
   else{ctx.shadowColor='rgba(0,0,0,.7)';ctx.shadowBlur=view.z>2?3:0;ctx.drawImage(pinImg,x-pin/2,y-pin/2,pin,pin);ctx.shadowBlur=0}}
  ctx.globalAlpha=1;
  if(pref.labels){ctx.font='700 '+(view.z>3?12:11)+'px Inter,"Segoe UI",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
   const hot=new Set(areas.map(a=>a.region)),boxes=[],order=[...(picked?[picked.region]:[]),...areas.map(a=>a.region),...world.regions.filter(r=>!hot.has(r))];for(const r of new Set(order)){if(r.rank!==1||!r.label)continue;const lit=hot.has(r);if(!lit&&view.z<3.2)continue;const [x,y]=toScreen(r.label);if(x<-80||y<-20||x>w+80||y>h+20)continue;const t=r.name.toUpperCase();const tw=ctx.measureText(t).width/2+4,box=[x-tw,y-9,x+tw,y+9];
    // In a half-width map, omit labels that would be cut off at the edges.
    if(w<220&&(box[0]<0||box[2]>w))continue;
    if(boxes.some(o=>box[0]<o[2]&&box[2]>o[0]&&box[1]<o[3]&&box[3]>o[1]))continue;boxes.push(box);
    ctx.lineWidth=3.2;ctx.strokeStyle='rgba(12,12,12,.9)';ctx.strokeText(t,x,y);ctx.fillStyle=picked?.region===r?'#8cc8ff':lit?'#ffffff':'rgba(235,235,235,.72)';ctx.fillText(t,x,y)}}}
 // Area taps zoom to the match and bring the map back into view.
 function renderList(){list.replaceChildren();const top=areas[0]?.count||1,shown=showAll?areas:areas.slice(0,9);
  for(const a of shown){const row=node('button','app-gmap-area'+(picked===a?' is-active':''));row.type='button';row.title='Zoom to '+a.region.name;
   const img=node('img');img.alt='';if(pinImg)img.src=pinImg.src;const name=node('span','app-gmap-area-name',a.region.name),count=node('b',undefined,String(a.count));
   const bar=node('i');bar.style.width=Math.max(6,a.count/top*100)+'%';row.append(img,name,count,bar);
   row.setAttribute('aria-pressed',String(picked===a));
   row.onclick=()=>{
    picked=picked===a?null:a;fit();renderList();closeSheet?.();
    if(!expanded())card.scrollIntoView({block:'start',behavior:'smooth'});
   };
   list.append(row)
  }
  more.hidden=areas.length<=9;more.textContent=showAll?'Show fewer areas':'Show all '+areas.length+' areas';
  sideCount.textContent=points.length+' pins';
 }
 more.onclick=()=>{showAll=!showAll;renderList()};
 // Keep the active marker style and area-name setting visible.
 function syncButtons(){labelsBtn.setAttribute('aria-pressed',String(!!pref.labels));iconsBtn.setAttribute('aria-pressed',String(!pref.dots));dotsBtn.setAttribute('aria-pressed',String(!!pref.dots))}
 labelsBtn.onclick=()=>{pref.labels=!pref.labels;persist();syncButtons();redraw()};
 iconsBtn.onclick=()=>{pref.dots=false;persist();syncButtons();redraw()};dotsBtn.onclick=()=>{pref.dots=true;persist();syncButtons();redraw()};
 // Pan with one finger and keep the point beneath two fingers fixed while pinching.
 function move(dx,dy,factor=1,cx=0,cy=0){
  const before=scale();if(!before)return;
  view.z=Math.max(.8,Math.min(28,view.z*factor));
  const after=scale();
  view.x=Math.max(0,Math.min(100,view.x+(cx-dx)/before-cx/after));
  view.y=Math.max(0,Math.min(100,view.y+(cy-dy)/before-cy/after));redraw();
 }
 zin.onclick=()=>move(0,0,1.5);zout.onclick=()=>move(0,0,1/1.5);
 zfit.onclick=()=>{picked=null;fit();renderList()};
 const touches=new Map();
 const gesture=()=>{
  const [a,b=a]=touches.values(),r=canvas.getBoundingClientRect();
  return {x:(a.clientX+b.clientX-r.left-r.right)/2,y:(a.clientY+b.clientY-r.top-r.bottom)/2,
   distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
 };
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||touches.size>=2)return;
  touches.set(e.pointerId,e);canvas.setPointerCapture(e.pointerId);stage.classList.add('is-dragging');
 });
 canvas.addEventListener('pointermove',e=>{
  if(!touches.has(e.pointerId))return;
  const a=gesture();touches.set(e.pointerId,e);const b=gesture();
  move(b.x-a.x,b.y-a.y,a.distance&&b.distance?b.distance/a.distance:1,b.x,b.y);
 });
 const end=e=>{touches.delete(e.pointerId);if(!touches.size)stage.classList.remove('is-dragging')};
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,end);
 canvas.addEventListener('wheel',e=>{e.preventDefault();move(0,0,Math.exp(-e.deltaY*.002),e.offsetX-canvas.clientWidth/2,e.offsetY-canvas.clientHeight/2)},{passive:false});
 canvas.addEventListener('dblclick',e=>move(0,0,1.8,e.offsetX-canvas.clientWidth/2,e.offsetY-canvas.clientHeight/2));

 // Resolve the region, local item art and gathering locations only when Market is open.
 function current(){
  const label=select.selectedOptions[0]?.textContent.trim()||$('#gatherMapTitle').textContent.trim();
  return {name:label.replace(/\s+Herb$/i,''),where:$('#whereRegion').textContent.split('·')[0].trim()};
 }
 async function update(){
  if(!page.offsetWidth)return;
  const want=current(),sig=want.name+'|'+want.where;
  if(!want.name)return;
  if(material===sig){if(loaded===sig)syncHeading();return}
  material=sig;status.textContent='Loading map…';status.hidden=false;
  try{
   const [index,items]=await Promise.all([load('atlas/index'),load('gathering-catalog')]);
   const w=index.worlds.find(w=>w.name===want.where)||index.worlds.find(w=>w.id===1010);
   const rows=await load('atlas/world-'+w.id);
   if(sig!==material)return;
   points=rows.filter(g=>g.type==='gatherable'&&g.name.toLowerCase()===want.name.toLowerCase()).flatMap(g=>g.points);
   picked=null;showAll=false;
   if(world!==w){
    world=w;art=w.images.map(u=>{
     const im=new Image();im.onload=redraw;im.onerror=()=>{status.hidden=false;status.textContent='Map artwork unavailable'};im.src=u;return im;
    });
   }
   icons??=new Map(items.filter(i=>i.grade==='common').map(i=>[i.family,i.image]));
   loaded=sig;syncHeading();
   pinImg=new Image();pinImg.onload=redraw;pinImg.src=icons.get(select.value)||$('#mapResourceTriggerIcon').src;
   areas=w.regions.filter(r=>r.rank===1&&r.polygons?.length).map(region=>{
    const pins=points.filter(p=>region.polygons.some(poly=>inside(p,poly)));
    return {region,pins,members:new Set(pins),count:pins.length};
   }).filter(a=>a.count).sort((a,b)=>b.count-a.count);
   canvas.setAttribute('aria-label',w.name+' · '+want.name+' · '+points.length+' pins');
   status.hidden=!!points.length;status.textContent=points.length?'':'No map pins for '+want.name+' yet';
   renderList();fit();
  }catch{if(material===sig){material='';status.textContent='Map data unavailable';status.hidden=false}}
 }
 // Respect the expanded view, Android Back and the user's position on the page.
 const expanded=()=>card.classList.contains('map-expanded');
 const collapse=()=>{if(expanded())expand.click()};
 expand.addEventListener('click',()=>{
  if(expanded())card.dataset.mobileClosable='';else delete card.dataset.mobileClosable;
  expand.setAttribute('aria-label',expanded()?'Close expanded map':'Expand map');
  expand.setAttribute('aria-expanded',String(expanded()));
  document.documentElement.classList.toggle('mobile-gmap-full',expanded());
  requestAnimationFrame(fit);
 });
 card.addEventListener('mobile-close',collapse);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(closeSheet)closeSheet();else collapse()}});
 addEventListener('hashchange',()=>{closeSheet?.();if(!page.offsetWidth)collapse();else update()});
 new ResizeObserver(()=>{if(stage.offsetWidth){update();fit()}}).observe(stage);
 const watch=new MutationObserver(update);
 for(const id of ['#gatherMapTitle','#whereRegion'])watch.observe($(id),{childList:true,subtree:true,characterData:true});
 select.addEventListener('change',update);
 syncButtons();update();
 }
 mountMap();

 // Short price signals and the unit price, without repeated reference values.
 const chips=[[/thin market/i,'Thin market','warn'],[/sharp 24h drop/i,'Price drop','down'],[/sharp 24h (rise|jump|spike)/i,'Price rise','up']];
 function tidyPrice(row){const em=row.querySelector('.grade-item-name em');if(!em||em.dataset.appTidy===em.textContent)return;
  const raw=em.textContent;const n=raw.match(/(\d[\d,]*)\s+listings?/i);
  const out=document.createElement('em');out.className='app-price-meta';
  out.append(document.createTextNode(n?(n[1]==='0'?'No listings':n[1]+' listing'+(n[1]==='1'?'':'s')):raw.split('·')[0].trim()));
  for(const [re,label,tone] of chips)if(re.test(raw)){const c=document.createElement('span');c.className='app-price-chip';c.dataset.tone=tone;c.textContent=label;out.append(c)}
  out.dataset.appTidy=out.textContent;em.replaceWith(out);out.title=raw;
  const price=row.querySelector(':scope>b'),ref=row.querySelector('.market-price-ref');
  if(price&&ref){const main=[...price.childNodes].filter(x=>x.nodeType===3).map(x=>x.nodeValue).join('').trim();const refValue=ref.textContent.replace(/^farm ref\s*/i,'').trim();ref.hidden=!refValue||refValue==='—'||refValue===main}
 }
 // Keep route spots and the warnings in their own rows on a narrow screen.
 function tidyRank(row){const small=row.querySelector('.farm-rank-material small');if(small&&small.dataset.appTidy!==small.textContent){const m=small.textContent.match(/(\d[\d,]*)\s+\w+\s+spots?/i);small.textContent=m?m[1]+' map spots':'';small.dataset.appTidy=small.textContent}
  const warn=row.querySelector('.farm-rank-listings small:last-child');
  if(warn&&!warn.classList.contains('app-rank-note')){
   warn.classList.add('app-rank-note');
   if(/alert/i.test(warn.textContent)){warn.dataset.tone='warn';warn.textContent=warn.textContent.replace(/\b1 price alerts\b/,'1 price alert')}
  }
 }
 // Only the two price lists need reformatting when the shared renderer replaces rows.
 for(const [id,selector,tidy] of [['#gradePriceTables','.grade-price-row',tidyPrice],['#farmRankingRows','.farm-rank-row',tidyRank]]){
  const root=$(id),run=()=>root.querySelectorAll(selector).forEach(tidy);
  new MutationObserver(run).observe(root,{childList:true});run();
 }
})();
