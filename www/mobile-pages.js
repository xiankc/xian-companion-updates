/* Per-page phone adjustments for the shared Companion pages. Runs after mobile.js. */
(()=>{'use strict';
const cfg=window.XIAN_MOBILE||{};
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const go=hash=>{if(location.hash==='#'+hash)window.dispatchEvent(new HashChangeEvent('hashchange'));else location.hash=hash};
const later=fn=>{let t;return()=>{clearTimeout(t);t=setTimeout(fn,60)}};

/* Settings: keep alerts, theme and import/export. Desktop window, title bar counters
   (FPS/ping), merchant popup, hero waves and the desktop dashboard editor are hidden. */
const desktopSettings=['Dashboard theme','Hero atmosphere','Dashboard arrangement','Black Cloud Merchant popup','App window','Title bar counters'];
function tidySettings(){
 const d=$('#hubSettingsDialog');if(!d)return;
 for(const h of $$('h3',d))if(desktopSettings.includes(h.textContent.trim()))h.closest('.settings-panel')?.setAttribute('data-mobile-hidden','true');
}

/* Timers: one list of everything that starts soon (All), or only events / field bosses.
   The times come from the Event Alerts list, which already merges events and scheduled
   bosses; the bell switches that item's alert. A gear picks what the All tab shows. */
const TIMER_TABS=[['all','All'],['event','Events'],['boss','Field bosses']];
const TIMER_HIDDEN_KEY='xian.mobile.timers.hiddenInAll';
const timerState={tab:'all',rows:new Map(),list:null,root:null};
const readHidden=()=>{try{const v=JSON.parse(localStorage.getItem(TIMER_HIDDEN_KEY));return new Set(Array.isArray(v)?v:['reset:daily','reset:weekly'])}catch{return new Set(['reset:daily','reset:weekly'])}};
const timerSeconds=t=>{t=String(t||'').trim();if(!t||/progress|live|open|now/i.test(t))return -1;const p=t.split(':').map(Number);if(p.some(Number.isNaN))return 1e9;return p.reduce((a,b)=>a*60+b,0)};
const bellSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"></path></svg>';
function sourceTimers(){
 return $$('#event-alerts [data-alert-item]').map(r=>({id:r.dataset.alertItem,kind:r.dataset.alertItem.split(':')[0],name:r.querySelector('strong')?.textContent.trim()||'',img:r.querySelector('img')?.getAttribute('src')||'',next:r.querySelector('.app-next-in')?.textContent.trim()||'',sw:r.querySelector('.app-switch')}));
}
function timerRow(item){
 const row=el('div','home-event-row mobile-timer-row');row.dataset.timerId=item.id;
 const img=el('img','event-mini-icon');img.alt='';img.loading='lazy';
 const name=el('span','event-name');
 const stack=el('span','event-timer-stack'),state=el('small','event-state'),time=el('b');stack.append(state,time);
 const bell=el('button','event-bell-toggle');bell.type='button';bell.innerHTML=bellSvg;
 bell.onclick=()=>{const sw=sourceTimers().find(s=>s.id===item.id)?.sw;if(sw){sw.click();setTimeout(renderTimers,50)}};
 row.append(img,name,stack,bell);return row;
}
function renderTimers(){
 const {list,root}=timerState;if(!list||!root?.isConnected)return;
 const hidden=readHidden(),tab=timerState.tab,all=sourceTimers();
 // The alerts list is rebuilt now and then; skip a read that catches it empty.
 if(!all.length)return;
 const items=all.filter(i=>tab==='all'?!hidden.has(i.id):i.kind===tab).sort((a,b)=>timerSeconds(a.next)-timerSeconds(b.next));
 const keep=new Set(items.map(i=>i.id));
 for(const [id,row]of timerState.rows)if(!keep.has(id)){row.remove();timerState.rows.delete(id)}
 // Home's event rows already know how long an open event has left; reuse that for live rows.
 const home=new Map([...document.querySelectorAll('#overview .home-event-row')].map(r=>[r.querySelector('.event-name')?.textContent.trim(),r]));
 const nextIndex=items.findIndex(i=>timerSeconds(i.next)>=0);
 items.forEach((item,index)=>{
  let row=timerState.rows.get(item.id);if(!row){row=timerRow(item);timerState.rows.set(item.id,row)}
  const img=row.querySelector('img');if(item.img&&img.getAttribute('src')!==item.img)img.src=item.img;
  row.querySelector('.event-name').textContent=item.name;
  const secs=timerSeconds(item.next),live=secs<0,upNext=index===nextIndex,src=home.get(item.name);
  const state=row.querySelector('.event-state'),time=row.querySelector('b');
  let progress='';
  if(live){state.textContent=src?.querySelector('.event-state')?.textContent.trim()||'NOW';time.textContent=src?.querySelector('b')?.textContent.trim()||'Live';progress=src?.style.getPropertyValue('--event-progress')||'100%'}
  else if(upNext){state.textContent='UP NEXT';time.textContent=item.next;progress=Math.max(4,Math.min(100,(1-secs/3600)*100)).toFixed(1)+'%'}
  else{state.textContent='';time.textContent=item.next}
  state.hidden=!state.textContent;time.classList.toggle('timer-active',live||upNext);
  row.classList.toggle('join-now',live);row.classList.toggle('up-next',upNext);row.classList.toggle('has-progress',!!progress);
  if(progress)row.style.setProperty('--timer-progress',progress);else row.style.removeProperty('--timer-progress');
  const bell=row.querySelector('button'),on=!!item.sw?.checked;bell.classList.toggle('is-enabled',on);bell.setAttribute('aria-pressed',String(on));bell.setAttribute('aria-label',(on?'Disable':'Enable')+' alert for '+item.name);
  if(list.children[index]!==row)list.insertBefore(row,list.children[index]||null);
 });
 root.querySelector('.mobile-timers-empty').classList.toggle('is-shown',items.length===0);
}
function openTimerSettings(){
 const hidden=readHidden(),back=el('div','mobile-dialog-backdrop'),box=el('div','mobile-dialog');box.setAttribute('role','dialog');box.setAttribute('aria-label','Timers in All');
 box.append(el('h2','','Show in All'));
 const body=el('div','mobile-dialog-body mobile-timer-picks');
 const order={event:0,boss:1,reset:2},heads={event:'Events',boss:'Field bosses',reset:'Resets'};let last='';
 for(const item of sourceTimers().sort((a,b)=>(order[a.kind]??3)-(order[b.kind]??3)||a.name.localeCompare(b.name))){
  if(item.kind!==last){last=item.kind;body.append(el('div','mobile-pick-heading',heads[item.kind]||item.kind))}
  const lab=el('label','mobile-pick'),cb=el('input');cb.type='checkbox';cb.className='app-switch';cb.checked=!hidden.has(item.id);
  cb.onchange=()=>{cb.checked?hidden.delete(item.id):hidden.add(item.id);localStorage.setItem(TIMER_HIDDEN_KEY,JSON.stringify([...hidden]));renderTimers()};
  const img=el('img','event-mini-icon');img.src=item.img;img.alt='';
  lab.append(img,el('span','',item.name),cb);body.append(lab);
 }
 const actions=el('div','mobile-dialog-actions'),done=el('button','btn','Done');done.type='button';actions.append(done);
 box.append(body,actions);back.append(box);document.body.append(back);
 const close=()=>{back.remove();document.removeEventListener('keydown',esc)};const esc=e=>{if(e.key==='Escape')close()};
 done.onclick=close;back.addEventListener('click',e=>{if(e.target===back)close()});document.addEventListener('keydown',esc);
 back.dataset.mobileClosable='';back.addEventListener('mobile-close',close);
}
function addTimerSwitches(){
 const page=$('#desktop-events');if(!page)return;
 if($('.mobile-timers',page))return;
 page.querySelector('.desktop-events')?.setAttribute('data-mobile-hidden','true');
 const root=el('div','mobile-timers'),head=el('div','mobile-timers-head'),seg=el('div','mobile-segment');seg.setAttribute('role','tablist');
 for(const [id,label]of TIMER_TABS){const b=el('button','',label);b.type='button';b.setAttribute('role','tab');b.dataset.tab=id;
  b.onclick=()=>{timerState.tab=id;for(const x of seg.children){const on=x.dataset.tab===id;x.classList.toggle('active',on);x.setAttribute('aria-selected',String(on))}gear.hidden=id!=='all';renderTimers()};seg.append(b)}
 const gear=el('button','mobile-icon-button');gear.type='button';gear.setAttribute('aria-label','Choose timers for All');
 gear.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>';gear.onclick=openTimerSettings;
 head.append(seg,gear);
 const card=el('article','card mobile-timers-card'),list=el('div','mobile-timers-list'),empty=el('p','mobile-timers-empty','Nothing to show here. Use the settings button to add timers.');
 card.append(list,empty);const body=el('div','mobile-timers-body');body.append(card);root.append(head,body);
 page.querySelector('.desktop-page-title')?.after(root);
 timerState.root=root;timerState.list=list;timerState.rows.clear();
 seg.querySelector('[data-tab="all"]').click();
}
setInterval(()=>{if(!document.hidden&&timerState.root?.offsetParent)renderTimers()},1000);
// A map reading whose respawn time has passed reads "CHECK MAP" on Windows (open the map in
// game). On the phone that is not possible, so it says the boss is likely up.
function relabelBossStates(){
 for(const n of $$('.boss-spawn-countdown,.app-boss-status,[data-boss-status]')){
  if(n.childElementCount!==0)continue;
  const t=n.textContent.trim();
  if(/^check map$/i.test(t))n.textContent='Likely up';else if(/^due · refresh$/i.test(t))n.textContent='Due';
 }
}

/* Community boss timers. Windows fetches this public feed natively and posts it to the
   page; the phone fetches the same feed (native HTTP, no CORS) and posts it the same way. */
const bossFeedUrl=cfg.bossFeed||'https://questlog.gg/aion-2/api/trpc/fieldBoss.timers?input=%7B%22server%22%3A1316%2C%22language%22%3A%22en%22%7D';
async function refreshBossFeed(){
 const bridge=window.XianMobileBridge;if(!bridge||document.hidden)return;
 try{
  const r=await fetch(bossFeedUrl,{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);
  const text=await r.text();if(text.length>200000)throw new Error('Oversized feed');
  const data=JSON.parse(text)?.result?.data;if(!Array.isArray(data)||data.length>256)throw new Error('Invalid feed');
  const future=Date.now()+300000;
  const entries=data.filter(e=>Number.isSafeInteger(e?.id)&&e.id>0&&typeof e.alive==='boolean'&&Number.isSafeInteger(e.time)&&e.time>1e12&&e.time<4e12&&Number.isSafeInteger(e.seenAt)&&e.seenAt>1e12&&e.seenAt<=future).map(e=>({id:e.id,alive:e.alive,time:e.time,seenAt:e.seenAt}));
  bridge.deliver({type:'boss-feed',snapshot:{server:1316,entries,fetchedAt:Date.now()}});
 }catch{bridge.deliver({type:'boss-feed-error',message:'Community feed unavailable; saved readings retained.'})}
}

/* Small blocks two per row: the shared layout engine reads data-min-width per grid. */
const compactGrids={'#checklist .cl-resources':150,'.overview-grid':150};
function compactLayouts(){
 let changed=false;
 for(const [sel,min]of Object.entries(compactGrids))for(const g of $$(sel))if(g.dataset.minWidth!==String(min)){g.dataset.minWidth=String(min);changed=true}
 if(changed)dispatchEvent(new Event('resize'));
}

/* Checklist: characters side by side in one row that scrolls sideways. */
function tidyChecklist(){
 const tabs=$('#checklist .rr-tabs');if(!tabs||tabs.dataset.mobileReady)return;
 tabs.dataset.mobileReady='1';
 tabs.addEventListener('click',e=>{const b=e.target.closest('button');if(b)setTimeout(()=>b.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'}),30)});
}

/* Guides: the guide list folds into a bar that stays reachable. Picking a guide closes the
   list and scrolls to its content; scrolling up a little shows the bar again. */
function setupGuides(){
 const page=$('#guides'),layout=$('#guides .gd-layout'),nav=$('#guides .gd-nav');
 if(!page||!layout||!nav||page.dataset.mobileReady)return;
 page.dataset.mobileReady='1';
 const bar=el('button','mobile-guide-bar');bar.type='button';bar.setAttribute('aria-expanded','false');
 const label=el('span','mobile-guide-label'),hint=el('small','','Guide'),title=el('b','');label.append(hint,title);
 const chev=el('span','mobile-chevron');bar.append(label,chev);
 layout.before(bar);page.classList.add('mobile-guides-closed');
 const sync=()=>{title.textContent=$('#guides .gd-title')?.textContent.trim()||'Choose a guide'};
 const setOpen=open=>{bar.classList.remove('mobile-bar-away');if(open)page.style.setProperty('--mobile-guide-menu-top',Math.round(bar.getBoundingClientRect().bottom+6)+'px');page.classList.toggle('mobile-guides-closed',!open);bar.setAttribute('aria-expanded',String(open))};
 document.addEventListener('pointerdown',e=>{if(!page.classList.contains('mobile-guides-closed')&&!nav.contains(e.target)&&!bar.contains(e.target))setOpen(false)},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!page.classList.contains('mobile-guides-closed'))setOpen(false)});
 bar.onclick=()=>setOpen(page.classList.contains('mobile-guides-closed'));
 nav.addEventListener('click',e=>{
  if(!e.target.closest('.gd-nav-list button,.gd-nav-list a,.gd-nav-list [role="button"]'))return;
  setTimeout(()=>{sync();setOpen(false);const view=$('#guides .gd-view');if(view)window.scrollTo({top:view.getBoundingClientRect().top+scrollY-64,behavior:'smooth'})},40);
 });
 new MutationObserver(sync).observe($('#guides .gd-view')||page,{childList:true,subtree:true,characterData:true});sync();
 let lastY=scrollY;
 addEventListener('scroll',()=>{if(!page.classList.contains('mobile-guides-closed'))return;const y=scrollY,down=y>lastY+4,up=y<lastY-4;if(down)bar.classList.add('mobile-bar-away');else if(up)bar.classList.remove('mobile-bar-away');if(down||up)lastY=y},{passive:true});
}

/* Checklist settings: the daily/weekly reset countdowns sit quietly at the top. */
function setupChecklistResets(){
 const dlg=$('#checklist .rr-dialog');if(!dlg||dlg.dataset.mobileReady)return;dlg.dataset.mobileReady='1';
 const row=el('div','mobile-reset-row');let timer=0;
 const fill=()=>{const src=$$('#checklist .cl-clocks>div');row.replaceChildren(...src.map(d=>{const c=el('div');c.append(el('small','',d.querySelector('small')?.textContent||''),el('strong','',d.querySelector('strong')?.textContent||''));return c}))};
 const place=()=>{const head=dlg.querySelector('header');if(head&&row.previousElementSibling!==head)head.after(row)};
 new MutationObserver(()=>{clearInterval(timer);if(dlg.open){place();fill();timer=setInterval(fill,1000)}}).observe(dlg,{attributes:true,attributeFilter:['open']});
}

/* Home: simple phone editor. All Home cards share one two-column grid on the phone, so any
   card can be shown, hidden or moved up and down. Saved on this phone only. */
const HOME_KEY=window.XianMobileHome.key,readHome=window.XianMobileHome.read,homeItems=window.XianMobileHome.items,applyHome=window.XianMobileHome.apply,homeKey=window.XianMobileHome.keyOf,homeWide=window.XianMobileHome.isWide;
const homeLabels={'charged-energy':'Charged Energy','basic-energy':'Odyle Energy','home-cube-keys':'Hidden Cube Keys','home-shugo-keys':'Shugo Festival Keys','arcana-progress':'Arcana Cards owned','gather-pick':'Gathering pick','server-status':'Server status','event-timers':'Event Timers','field-bosses':'Field Bosses','reserve-mode':'Reserve mode','season-countdown':'Season countdown','overview-arcana-0':'Arcana tracker','overview-nightmare-0':'Nightmare tracker','overview-ascension-trial-0':'Ascension Trial tracker','overview-daily-dungeon-0':'Daily Dungeon tracker'};
const homeLabel=n=>homeLabels[homeKey(n)]||n.querySelector('.stat-label,.card-title,h3')?.textContent.trim().replace(/\s+/g,' ')||homeKey(n);
const sizeIcon=wide=>'<svg viewBox="0 0 24 16" aria-hidden="true">'+(wide?'<rect x="2" y="3" width="20" height="10" rx="2"/>':'<rect x="2" y="3" width="9" height="10" rx="2"/><rect x="13" y="3" width="9" height="10" rx="2" class="ghost"/>')+'</svg>';
function openHomeEditor(){
 if($('.mobile-home-editor'))return;
 if(!$('#overview')?.classList.contains('active'))window.XianMobile?.go?.('overview');
 const back=el('div','mobile-sheet-backdrop mobile-home-editor'),sheet=el('section','mobile-home-sheet');sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label','Edit Home');
 const head=el('div','mobile-home-sheet-head');head.append(el('div','mobile-sheet-grip'),el('h2','','Edit Home'),el('p','mobile-home-hint','Switch cards on or off, move them with the arrows, and pick half or full width.'));
 const list=el('div','mobile-home-list');
 const foot=el('div','mobile-home-foot');const reset=el('button','mobile-text-button mobile-home-reset','Reset layout');reset.type='button';const done=el('button','mobile-done','Done');done.type='button';foot.append(reset,done);
 sheet.append(head,list,foot);document.body.append(back,sheet);
 const byKey=new Map(homeItems().map(n=>[homeKey(n),n]));
 const save=(order,hidden,size)=>{localStorage.setItem(HOME_KEY,JSON.stringify({order,hidden,size}));draw()};
 const draw=()=>{
  const state=readHome(),order=applyHome(),top=list.scrollTop;list.replaceChildren();
  order.forEach((k,i)=>{
   const node=byKey.get(k);if(!node)return;
   const row=el('div','mobile-home-row'),name=el('span','',homeLabel(node));
   const wide=homeWide(k,state.size),size=el('button','mobile-size');size.type='button';size.innerHTML=sizeIcon(wide)+'<b>'+(wide?'Full':'Half')+'</b>';
   size.setAttribute('aria-label',name.textContent+': '+(wide?'full width, tap for half':'half width, tap for full'));
   size.onclick=()=>save(order,state.hidden,{...state.size,[k]:wide?'half':'full'});
   const up=el('button','mobile-arrow','↑'),down=el('button','mobile-arrow','↓');up.type=down.type='button';
   up.setAttribute('aria-label','Move '+name.textContent+' up');down.setAttribute('aria-label','Move '+name.textContent+' down');up.disabled=i===0;down.disabled=i===order.length-1;
   const move=d=>{const o=[...order];[o[i],o[i+d]]=[o[i+d],o[i]];save(o,state.hidden,state.size)};up.onclick=()=>move(-1);down.onclick=()=>move(1);
   const sw=el('input');sw.type='checkbox';sw.className='app-switch';sw.checked=!state.hidden.includes(k);sw.setAttribute('aria-label','Show '+name.textContent);
   sw.onchange=()=>save(order,sw.checked?state.hidden.filter(x=>x!==k):[...state.hidden,k],state.size);
   row.classList.toggle('is-off',!sw.checked);row.append(sw,name,size,up,down);list.append(row);
  });
  list.scrollTop=top;
 };
 draw();
 const close=()=>{back.remove();sheet.remove();document.removeEventListener('keydown',esc)};const esc=e=>{if(e.key==='Escape'&&!$('.mobile-confirm'))close()};
 reset.onclick=()=>confirmBox('Reset Home layout?','All cards come back in their original order and width. This cannot be undone.','Reset',()=>{localStorage.removeItem(HOME_KEY);draw()});
 done.onclick=close;back.onclick=close;document.addEventListener('keydown',esc);
 sheet.dataset.mobileClosable='';sheet.addEventListener('mobile-close',close);window.XianMobile?.swipeToClose?.(sheet,close,head);
}
/* Small confirm dialog for actions that cannot be undone. */
function confirmBox(title,text,label,run){
 const back=el('div','mobile-dialog-backdrop mobile-confirm'),box=el('div','mobile-dialog');box.setAttribute('role','alertdialog');
 box.append(el('h2','',title));const body=el('div','mobile-dialog-body');body.append(el('p','',text));box.append(body);
 const row=el('div','mobile-dialog-actions'),no=el('button','btn','Cancel'),yes=el('button','btn mobile-danger',label);no.type=yes.type='button';row.append(no,yes);box.append(row);back.append(box);document.body.append(back);
 const close=()=>{back.remove();document.removeEventListener('keydown',key,true)};const key=e=>{if(e.key==='Escape'){e.stopPropagation();close()}};
 no.onclick=close;yes.onclick=()=>{close();run()};back.addEventListener('click',e=>{if(e.target===back)close()});document.addEventListener('keydown',key,true);
 back.dataset.mobileClosable='';back.addEventListener('mobile-close',close);no.focus();
}
window.XianMobileEditHome=openHomeEditor;window.XianMobileConfirm=confirmBox;
function setupHomeEditor(){
 const page=$('#overview');if(!page)return;applyHome();
 const head=$(':scope>.section-head',page);if(!head||$('.mobile-home-edit',head))return;
 const b=el('button','mobile-home-edit');b.type='button';b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg><span>Edit</span>';
 b.setAttribute('aria-label','Edit Home');b.onclick=openHomeEditor;head.append(b);
}

/* Home clocks: real divider elements between the times, so each sits centred in its gap. */
function clockDividers(){
 const strip=$('.hero .hero-clock-strip');if(!strip)return;
 const cards=$$(':scope>.clock-card',strip);
 cards.slice(1).forEach(c=>{if(!c.previousElementSibling?.classList.contains('mobile-clock-divider'))c.before(el('span','mobile-clock-divider'))});
}

/* Map: pinch with two fingers to zoom (sent to the map's own wheel zoom), one finger pans.
   Desktop-only map tools (live pointer, prediction, follow) are hidden on the phone. */
function setupMapTouch(){
 const stage=$('#map .at-map-stage'),canvas=stage?.querySelector('canvas');
 if(!stage||!canvas||stage.dataset.mobileReady)return;stage.dataset.mobileReady='1';
 for(const mode of ['pointer','predict','follow'])stage.querySelector(`[data-mode="${mode}"]`)?.setAttribute('data-mobile-hidden','true');
 stage.querySelector('.at-map-settings')?.setAttribute('data-mobile-hidden','true');
 const touches=new Map();let pinch=null;
 const dist=()=>{const [a,b]=[...touches.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
 const mid=()=>{const [a,b]=[...touches.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
 stage.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'||e.target!==canvas)return;
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(touches.size===2){e.stopImmediatePropagation();pinch=dist();canvas.dispatchEvent(new PointerEvent('pointerup',{pointerId:[...touches.keys()][0],bubbles:true,clientX:e.clientX,clientY:e.clientY}))}
  else if(touches.size>2)e.stopImmediatePropagation();
 },true);
 stage.addEventListener('pointermove',e=>{
  if(!touches.has(e.pointerId))return;touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinch==null||touches.size<2)return;e.stopImmediatePropagation();
  const d=dist();if(!d||!pinch)return;const factor=d/pinch;if(Math.abs(factor-1)<.01)return;pinch=d;
  const m=mid();canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:-Math.log(factor)/.002,deltaMode:0,clientX:m.x,clientY:m.y,bubbles:true,cancelable:true}));
 },true);
 const end=e=>{if(!touches.delete(e.pointerId))return;if(pinch!=null){e.stopImmediatePropagation();if(touches.size<2)pinch=touches.size?pinch:null;if(!touches.size)pinch=null}};
 stage.addEventListener('pointerup',end,true);stage.addEventListener('pointercancel',end,true);
}

/* Run after the shared pages render, and again when they change. */
const tidy=later(()=>{compactLayouts();clockDividers();setupHomeEditor();tidySettings();addTimerSwitches();relabelBossStates();tidyChecklist();setupChecklistResets();setupGuides();setupMapTouch()});
new MutationObserver(tidy).observe(document.body,{childList:true,subtree:true,characterData:true});
addEventListener('hashchange',tidy);tidy();
refreshBossFeed();setInterval(refreshBossFeed,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshBossFeed()});
})();
