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
   bosses. Visibility belongs to the current tab. The bell controls alerts separately. */
const TIMER_TABS=[['all','All'],['event','Events'],['boss','Field bosses']];
const timerKeys={all:'xian.mobile.timers.hiddenInAll',event:'xian.mobile.timers.hiddenInEvents',boss:'xian.mobile.timers.hiddenInBosses'};
const timerState={tab:'all',rows:new Map(),list:null,root:null,items:[]};
// Keep the previous All selection. Extra bosses can be added even without a current reading.
function readHidden(tab,items){
 let value;try{value=JSON.parse(localStorage.getItem(timerKeys[tab]))}catch{}
 if(tab!=='all')return new Set(Array.isArray(value)?value:items.filter(i=>i.extra).map(i=>i.id));
 // Older All lists held only exclusions. Preserve earlier choices, including active catalogue alerts.
 const previous=Array.isArray(value)?value:null;
 const hidden=new Set(previous|| (Array.isArray(value?.hidden)?value.hidden:['reset:daily','reset:weekly']));
 const added=Array.isArray(value?.added)?new Set(value.added):null;
 for(const item of items)if(item.extra){
  const visible=added?added.has(item.id):item.enabled&&!hidden.has(item.alertId)&&!hidden.has(item.id);
  if(visible)hidden.delete(item.id);else hidden.add(item.id);
 }
 return hidden;
}
// Both the settings list and More > Edit write to the same selection for this tab.
function setTimerVisibility(tab,ids,shown){
 const hidden=readHidden(tab,timerState.items);
 for(const id of ids)if(shown)hidden.delete(id);else hidden.add(id);
 const prefs=tab==='all'?{hidden:[...hidden].filter(id=>!id.startsWith('catalog:')),
  added:timerState.items.filter(i=>i.extra&&!hidden.has(i.id)).map(i=>i.id)}:[...hidden];
 localStorage.setItem(timerKeys[tab],JSON.stringify(prefs));renderTimers();
}
const timerSeconds=t=>{t=String(t||'').trim();if(!t||/progress|live|open|now/i.test(t))return -1;const p=t.split(':').map(Number);if(p.some(Number.isNaN))return 1e9;return p.reduce((a,b)=>a*60+b,0)};
const bellSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"></path></svg>';
function sourceTimers(){
 return $$('#event-alerts [data-alert-item]').map(r=>({id:r.dataset.alertItem,kind:r.dataset.alertItem.split(':')[0],name:r.querySelector('strong')?.textContent.trim()||'',img:r.querySelector('img')?.getAttribute('src')||'',next:r.querySelector('.app-next-in')?.textContent.trim()||'',sw:r.querySelector('.app-switch[aria-label^="Enable "]')||r.querySelector('.app-switch')}));
}
// Group alternate feed IDs for the same NPC. Keep separate spawns and regions selectable.
let bossCatalogue,bossGroups;
function catalogueGroups(catalogue){
 if(bossCatalogue===catalogue)return bossGroups;
 const maps=new Map(catalogue.maps.map(m=>[m.id,m.name])),groups=new Map(),names=new Map();
 for(const b of catalogue.bosses){
  const key=b.map+':'+(b.npc||b.id);
  if(groups.has(key)){groups.get(key).aliases.push(b);continue}
  const nameKey=b.map+':'+b.name,number=(names.get(nameKey)||0)+1;
  names.set(nameKey,number);
  groups.set(key,{boss:b,aliases:[b],region:maps.get(b.map),nameKey,number});
 }
 bossCatalogue=catalogue;bossGroups=[...groups.values()];
 for(const g of bossGroups)g.name=g.boss.name+(names.get(g.nameKey)>1?' · '+g.number:'');
 return bossGroups;
}
// Keep scheduled countdowns, then supplement them with current readings from the full catalogue.
function fieldTimers(all){
 const api=window.XianMobileBosses,scheduled=all.filter(i=>i.kind==='boss');
 if(!api?.catalogue.bosses.length)return scheduled;
 const byName=new Map(scheduled.map(i=>[i.name,i])),used=new Set(),items=[];
 for(const {boss,aliases,name,region} of catalogueGroups(api.catalogue)){
  const base=![1110,1111].includes(boss.map)&&byName.get(boss.name);
  if(base&&!used.has(base.id)){used.add(base.id);items.push({...base,region,name,originalName:boss.name});continue}
  const active=aliases.find(b=>api.checked('catalog:'+b.id)),alertId='catalog:'+(active||boss).id;
  let reading=api.bossStatus(boss);
  for(const other of aliases.slice(1)){
   const s=api.bossStatus(other);
   if((s.seenAt||0)>(reading.seenAt||0))reading=s;
  }
  const next=reading.status==='spawns'?api.shortCountdown(reading.time-Date.now()):
   ({alive:'Alive',due:'Due',stale:'Outdated'}[reading.status]||'No reading');
  items.push({id:'catalog:'+boss.id,alertId,kind:'boss',extra:true,name,region,img:boss.icon,next,enabled:!!active});
 }
 return items.concat(scheduled.filter(i=>!used.has(i.id)));
}
// Include hidden rows in the editor even when the timer list on screen is empty.
window.XianMobile.timerLayout=()=>{
 const {tab,items}=timerState;
 return {id:tab,title:TIMER_TABS.find(([id])=>id===tab)[1],custom:localStorage.getItem(timerKeys[tab])!==null,
  items:items.map(i=>({key:i.id,label:(SHORT_TIMER_NAMES[i.name]||i.name)+(i.region?' · '+i.region:''),hidden:i.hidden})),
  toggle:item=>setTimerVisibility(tab,[item.key],!item.hidden),
  reset:()=>{localStorage.removeItem(timerKeys[tab]);renderTimers()}};
};
// Keep a local icon when the event artwork is unavailable offline.
function timerIconFallback(){
 if(this.getAttribute('src')!=='assets/xian-app-events.svg')this.src='assets/xian-app-events.svg';
}
// A bell shows its new state at once; the alerts list underneath is rebuilt a moment later.
const bellPending=new Map();
function timerRow(item){
 const row=el('div','home-event-row mobile-timer-row');row.dataset.timerId=item.id;
 const img=el('img','event-mini-icon');img.alt='';img.loading='lazy';img.onerror=timerIconFallback;
 const name=el('span','event-name');
 const stack=el('span','event-timer-stack'),state=el('small','event-state'),time=el('b');stack.append(state,time);
 const bell=el('button','event-bell-toggle');bell.type='button';bell.innerHTML=bellSvg;
 bell.onclick=e=>{
  e.stopPropagation();
  const current=item.id.startsWith('catalog:')?timerState.items.find(i=>i.id===item.id&&i.extra):null;
  const id=current?.alertId||item.id,sw=sourceTimers().find(s=>s.id===id)?.sw;
  if(!sw&&!current)return;
  if(sw)sw.click();else window.XianMobileBosses.holdSelection(id,!current.enabled);
  const on=sw?sw.checked:window.XianMobileBosses.checked(id);
  bellPending.set(item.id,{on,until:Date.now()+2500});
  // Switched on: a short ring.
  if(on){bell.classList.remove('xh-ring');void bell.offsetWidth;bell.classList.add('xh-ring');clearTimeout(bell.ringTimer);bell.ringTimer=setTimeout(()=>bell.classList.remove('xh-ring'),900)}
  if(on)window.XianMobile?.ensureNotifications?.();
  renderTimers();setTimeout(renderTimers,300);setTimeout(scheduleAlerts,600);
 };
 row.append(img,name,stack,bell);return row;
}
// One painter for every timer list: the Timers page and the two Home cards.
const homeViews=[];
// Names that fit one line on a phone.
const SHORT_TIMER_NAMES={'Battlefield · Arena of Tactics':'Battlefield'};
function paintRows(view,items){
 const {list,rows}=view;
 const keep=new Set(items.map(i=>i.id));
 for(const [id,row]of rows)if(!keep.has(id)){row.remove();rows.delete(id)}
 // Home's own event rows know how long an open event has left; reuse that for live rows.
 const home=new Map([...document.querySelectorAll('#overview .home-event-row:not(.mobile-timer-row)')].map(r=>[r.querySelector('.event-name')?.textContent.trim(),r]));
 const nextIndex=items.findIndex(i=>{const s=timerSeconds(i.next);return s>=0&&s<1e9});
 // A second bar only for a start within 5 minutes of the first of its kind (two bosses at once, say).
 const firstOf={};for(const i of items){const s=timerSeconds(i.next);if(s>=0&&!(firstOf[i.kind]<=s))firstOf[i.kind]=s}
 items.forEach((item,index)=>{
  let row=rows.get(item.id);if(!row){row=timerRow(item);rows.set(item.id,row)}
  const img=row.querySelector('img');if(item.img&&img.dataset.source!==item.img){img.dataset.source=item.img;img.src=item.img}
  const nm=row.querySelector('.event-name'),shown=SHORT_TIMER_NAMES[item.name]||item.name;if(nm.textContent!==shown)nm.textContent=shown;
  if(item.region){if(nm.dataset.region!==item.region)nm.dataset.region=item.region}else if(nm.dataset.region)delete nm.dataset.region;
  const secs=timerSeconds(item.next),live=secs<0,upNext=index===nextIndex,src=home.get(item.originalName||item.name);
  const state=row.querySelector('.event-state'),time=row.querySelector('b');
  let progress='',st='',tm=item.next;
  if(live&&!item.extra){st=src?.querySelector('.event-state')?.textContent.trim()||'NOW';tm=src?.querySelector('b')?.textContent.trim()||'Live';progress=src?.style.getPropertyValue('--event-progress')||'100%'}
  else if(live)progress='100%';
  else if(secs<3600&&secs-(firstOf[item.kind]??secs)<=300){if(upNext)st='UP NEXT';progress=Math.max(4,Math.min(100,(1-secs/3600)*100)).toFixed(1)+'%'}
  if(state.textContent!==st)state.textContent=st;if(time.textContent!==tm)time.textContent=tm;
  state.hidden=!st;time.classList.toggle('timer-active',live||!!progress);
  row.classList.toggle('join-now',live);row.classList.toggle('up-next',upNext);row.classList.toggle('has-progress',!!progress);
  if(progress)row.style.setProperty('--timer-progress',progress);else row.style.removeProperty('--timer-progress');
  const p=bellPending.get(item.id);let on=item.enabled??!!item.sw?.checked;if(p){if(p.until>Date.now())on=p.on;else bellPending.delete(item.id)}
  const bell=row.querySelector('button');bell.classList.toggle('is-enabled',on);bell.setAttribute('aria-pressed',String(on));bell.setAttribute('aria-label',(on?'Disable':'Enable')+' alert for '+item.name);
  if(list.children[index]!==row)list.insertBefore(row,list.children[index]||null);
 });
}
function renderTimers(){
 // The alerts list is rebuilt now and then; skip a read that catches it empty.
 const all=sourceTimers();if(!all.length)return;
 const sorted=all.sort((a,b)=>timerSeconds(a.next)-timerSeconds(b.next));
 const {list,root}=timerState;
 if(list&&root?.isConnected&&(root.offsetParent||location.hash==='#event-timers'||location.hash==='#desktop-events')){
  const tab=timerState.tab,choices=tab==='event'?sorted.filter(i=>i.kind==='event'):fieldTimers(sorted);
  if(tab==='all')choices.push(...sorted.filter(i=>i.kind==='event'||i.kind==='reset'));
  const hidden=readHidden(tab,choices);
  for(const item of choices)item.hidden=hidden.has(item.id);
  timerState.items=choices.sort((a,b)=>Number(a.hidden)-Number(b.hidden)||timerSeconds(a.next)-timerSeconds(b.next));
  const items=choices.filter(i=>!i.hidden);
  paintRows(timerState,items);
  root.querySelector('.mobile-timers-empty').classList.toggle('is-shown',items.length===0);
 }
 for(const v of homeViews)if(v.list.isConnected)paintRows(v,sorted.filter(i=>i.kind===v.kind&&!(v.kind==='event'&&i.id==='event:blackcloud')));
}
/* Home: the Event Timers and Field Bosses cards use the same rows as the Timers page
   (boss portraits, larger text, Up next, progress and one-tap bells). */
function mountHomeTimers(){
 for(const [sel,kind]of [['#overview .event-timer-card','event'],['#overview .boss-card','boss']]){
  const card=$(sel);if(!card||card.querySelector('.mobile-home-timers'))continue;
  const list=el('div','mobile-timers-list mobile-home-timers');card.append(list);
  for(const v of homeViews.splice(0))if(v.list.isConnected)homeViews.push(v);
  homeViews.push({kind,list,rows:new Map()});
 }
 renderTimers();
 const eventHead=$('#overview .event-timer-card h3');
 if(eventHead){
  const icon=eventHead.querySelector('img')||el('img','app-event-title-icon');
  icon.src='assets/home-hourglass.svg';icon.alt='';
  if(!icon.isConnected)eventHead.prepend(icon);
 }
}
/* Alerts on the phone: every timer with its bell on becomes an Android notification at the
   chosen lead time (5 minutes unless set otherwise), so it arrives with the app closed too. */
const ALERT_IDS=[7000,7400];let alertSig='',alertBusy=false;
async function scheduleAlerts(){
 const ln=window.Capacitor?.Plugins?.LocalNotifications;if(!ln||alertBusy)return;
 const all=sourceTimers();if(!all.length)return;
 if(all.some(it=>it.kind==='catalog'&&it.sw?.checked)){
  const extras=new Map(fieldTimers(all).filter(i=>i.extra).map(i=>[i.alertId,i.next]));
  for(const it of all)if(extras.has(it.id)){it.next=extras.get(it.id);it.kind='boss'}
 }
 let prefs={};try{prefs=JSON.parse(localStorage.getItem('xian-alert-workspace-v1'))||{}}catch{}
 const now=Date.now(),plan=[];
 for(const it of all){
  if(!it.sw?.checked)continue;const s=timerSeconds(it.next);if(s<=0||s>=1e9)continue;
  const start=now+s*1000,leads=Array.isArray(prefs.items?.[it.id]?.leadMinutes)&&prefs.items[it.id].leadMinutes.length?prefs.items[it.id].leadMinutes:[5];
  for(const m of leads){const at=start-Number(m)*60000;if(at>now+5000)plan.push({it,at,m:Number(m)})}
 }
 plan.sort((a,b)=>a.at-b.at);const pick=plan.slice(0,40);
 const sig=JSON.stringify(pick.map(p=>[p.it.id,Math.round(p.at/30000)]));if(sig===alertSig)return;
 alertBusy=true;
 try{
  const perm=await ln.checkPermissions();if(perm.display!=='granted')return;
  const pending=(await ln.getPending()).notifications||[];
  const old=pending.filter(n=>Number(n.id)>=ALERT_IDS[0]&&Number(n.id)<ALERT_IDS[1]);
  if(old.length)await ln.cancel({notifications:old.map(n=>({id:Number(n.id)}))});
  const lead=m=>m<1?'30 seconds':m===1?'1 minute':m+' minutes';
  if(pick.length)await ln.schedule({notifications:pick.map((p,i)=>({id:ALERT_IDS[0]+i,channelId:'boss-timers',
   title:p.it.name,body:(p.it.kind==='boss'?'Field boss':'Starts')+' in '+lead(p.m),
   schedule:{at:new Date(p.at),allowWhileIdle:true},smallIcon:'ic_stat_xian',extra:{page:'desktop-events'}}))});
  alertSig=sig;
 }catch{}finally{alertBusy=false}
}
setInterval(()=>{if(!document.hidden)scheduleAlerts()},60000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)scheduleAlerts()});
// Filter only this tab. The boss picker groups the complete catalogue by region.
function openTimerSettings(){
 renderTimers();
 const {tab,items}=timerState,title=TIMER_TABS.find(([id])=>id===tab)[1];
 const back=el('div','mobile-dialog-backdrop'),box=el('div','mobile-dialog mobile-timer-dialog');box.setAttribute('role','dialog');box.setAttribute('aria-label','Timers in '+title);
 box.append(el('h2','','Show in '+title));
 const body=el('div','mobile-dialog-body mobile-timer-picks');
 const heads={event:'Events',boss:'Field bosses',catalog:'Field bosses',reset:'Resets'},groups=new Map();
 const search=el('input','mobile-timer-search'),summary=el('div','mobile-timer-summary'),count=el('span'),bulk=el('button');
 const rows=[];
 const update=()=>{
  const found=rows.filter(r=>!r.label.hidden),shown=found.filter(r=>r.cb.checked).length;
  count.textContent=shown+' of '+found.length+' shown';
  bulk.hidden=!found.length;bulk.textContent=shown===found.length?'Hide all':'Show all';
 };
 if(tab!=='event'){
  search.type='search';search.placeholder=tab==='all'?'Search timers or regions':'Search bosses or regions';search.setAttribute('aria-label',search.placeholder);
  bulk.type='button';summary.append(count,bulk);box.append(search,summary);
  bulk.onclick=()=>{
   const found=rows.filter(r=>!r.label.hidden),shown=found.some(r=>!r.cb.checked);
   for(const r of found)r.cb.checked=shown;
   setTimerVisibility(tab,found.map(r=>r.id),shown);update();
  };
 }
 for(const item of items){
  const group=item.region||heads[item.kind]||item.kind;
  if(!groups.has(group))groups.set(group,[]);
  groups.get(group).push(item);
 }
 const sections=[...new Set(['Events','Verteron','Eltnen','Lower Reshanta','Middle Reshanta',...groups.keys()])];
 for(const group of sections){
  if(!groups.has(group))continue;
  const heading=el('div','mobile-pick-heading',tab==='all'&&groups.get(group)[0].region?'Field bosses · '+group:group);
  if(tab!=='event')body.append(heading);
  for(const item of groups.get(group).sort((a,b)=>a.name.localeCompare(b.name))){
   const lab=el('label','mobile-pick'),cb=el('input');cb.type='checkbox';cb.className='app-switch';cb.checked=!item.hidden;
   cb.onchange=()=>{setTimerVisibility(tab,[item.id],cb.checked);update()};
   const img=el('img','event-mini-icon');img.onerror=timerIconFallback;img.src=item.img;img.alt='';
   lab.append(img,el('span','',item.name),cb);body.append(lab);
   rows.push({id:item.id,label:lab,cb,heading,text:(item.name+' '+heading.textContent).toLowerCase()});
  }
 }
 const empty=el('p','mobile-timer-no-match',tab==='all'?'No matching timers.':'No matching bosses.');empty.hidden=true;body.append(empty);
 search.oninput=()=>{
  const query=search.value.trim().toLowerCase(),visible=new Set();
  for(const r of rows){r.label.hidden=!r.text.includes(query);if(!r.label.hidden)visible.add(r.heading)}
  for(const r of rows)r.heading.hidden=!visible.has(r.heading);
  empty.hidden=visible.size>0;body.scrollTop=0;update();
 };
 update();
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
  b.onclick=()=>{timerState.tab=id;for(const x of seg.children){const on=x.dataset.tab===id;x.classList.toggle('active',on);x.setAttribute('aria-selected',String(on))}gear.setAttribute('aria-label','Choose timers for '+label);renderTimers()};seg.append(b)}
 const gear=el('button','mobile-icon-button');gear.type='button';gear.setAttribute('aria-haspopup','dialog');
 gear.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>';gear.onclick=openTimerSettings;
 head.append(seg,gear);
 const card=el('article','card mobile-timers-card'),list=el('div','mobile-timers-list'),empty=el('p','mobile-timers-empty','Nothing to show here. Use the settings button to add timers.');
 card.append(list,empty);const body=el('div','mobile-timers-body');body.append(card);root.append(head,body);
 page.querySelector('.desktop-page-title')?.after(root);
 timerState.root=root;timerState.list=list;timerState.rows.clear();
 seg.querySelector('[data-tab="all"]').click();
}
// Refresh immediately on entry without processing the full boss list in the background.
addEventListener('hashchange',()=>{if(['#event-timers','#desktop-events'].includes(location.hash))renderTimers()});
setInterval(()=>{if(!document.hidden&&(timerState.root?.offsetParent||homeViews.some(v=>v.list.offsetParent)))renderTimers()},1000);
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
let feedRequest;
function refreshBossFeed(){
 return feedRequest??=loadBossFeed().finally(()=>{feedRequest=null;setTimeout(()=>window.XianSplash?.step('bosses'),200)});
}
window.XianRefreshTimers=refreshBossFeed;
async function loadBossFeed(){
 const bridge=window.XianMobileBridge;if(!bridge||document.hidden)return;
 try{
  const r=await fetch(bossFeedUrl,{cache:'no-store',signal:AbortSignal.timeout(15000)});if(!r.ok)throw new Error('HTTP '+r.status);
  const text=await r.text();if(text.length>200000)throw new Error('Oversized feed');
  const data=JSON.parse(text)?.result?.data;if(!Array.isArray(data)||data.length>256)throw new Error('Invalid feed');
  const future=Date.now()+300000;
  const entries=data.filter(e=>Number.isSafeInteger(e?.id)&&e.id>0&&typeof e.alive==='boolean'&&Number.isSafeInteger(e.time)&&e.time>1e12&&e.time<4e12&&Number.isSafeInteger(e.seenAt)&&e.seenAt>1e12&&e.seenAt<=future).map(e=>({id:e.id,alive:e.alive,time:e.time,seenAt:e.seenAt}));
  bridge.deliver({type:'boss-feed',snapshot:{server:1316,entries,fetchedAt:Date.now()}});return true;
 }catch{bridge.deliver({type:'boss-feed-error',message:'Community feed unavailable; saved readings retained.'});return false}
}

/* Small blocks two per row: the shared layout engine reads data-min-width per grid. */
const compactGrids={'#checklist .cl-resources':150,'.overview-grid':150};
function compactLayouts(){
 let changed=false;
 for(const [sel,min]of Object.entries(compactGrids))for(const g of $$(sel))if(g.dataset.minWidth!==String(min)){g.dataset.minWidth=String(min);changed=true}
 if(changed)dispatchEvent(new Event('resize'));
}

/* Checklist: characters side by side in one row that scrolls sideways. */
/* News cards: the first picture of each post as a cover, read from the same public news feed. */
let newsCovers=null,newsCoverLoad=null;
function newsCoverMap(){
 if(newsCovers||newsCoverLoad)return newsCovers;
 newsCoverLoad=fetch('news-api.php').then(r=>r.json()).then(j=>{
  const map=new Map();
  for(const it of j.items||[]){const c=String(it.content||'');const m=c.match(/\[img[^\]]*?src\s*=\s*["']?([^"'\]\s]+)|\[img\]\s*([^\[\s]+)\s*\[\/img\]|<img[^>]+src=["']([^"']+)/i);const src=m&&window.XianAppNews?.url(m[1]||m[2]||m[3]);if(src)map.set(String(it.title||'').trim(),src)}
  newsCovers=map;tidyNews();
 }).catch(()=>{newsCoverLoad=null});
 return null;
}
function tidyNews(){
 const page=$('#news');if(!page||!$('#newsFeed>.news-item',page))return;
 // Steam escapes square brackets in summaries; show them plainly.
 for(const p of $$('#newsFeed>.news-item>p',page))if(p.textContent.includes('\\['))p.textContent=p.textContent.replace(/\\(?=[\[\]])/g,'');
 const map=newsCoverMap();if(!map)return;
 for(const card of $$('#newsFeed>.news-item',page)){
  if(card.querySelector('.mobile-news-cover'))continue;
  const src=map.get(card.querySelector('h3')?.textContent.trim()||'');if(!src)continue;
  const box=el('div','mobile-news-cover'),img=el('img');img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.onerror=()=>{box.hidden=true};img.src=src;box.append(img);
  card.querySelector('.news-item-top')?.before(box);
 }
}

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
 const dock=el('div','mobile-guide-dock');
 layout.before(dock);dock.append(bar,nav);page.classList.add('mobile-guides-closed');
 // One open group, including when a class guide restores the previous menu.
 const groups=[...nav.querySelectorAll('.gd-nav-list > details.gd-group')];
 const keepOnly=current=>{for(const group of groups)if(group!==current)group.open=false};
 keepOnly(nav.querySelector('.gd-item.active')?.closest('.gd-group'));
 for(const group of groups){
  group.setAttribute('name','mobile-guide-sections');
  group.addEventListener('toggle',()=>{if(group.open)keepOnly(group)});
 }

 new ResizeObserver(()=>page.style.setProperty('--mobile-guide-height',bar.offsetHeight+'px')).observe(bar);
 const sync=()=>{
  hint.textContent=$('.gd-book-head',page)?($('.gd-item.active .gd-item-name',nav)?.textContent||'Guide')+' · Chapters':'Guide';
  title.textContent=$('.gd-title',page)?.textContent.trim()||'Choose a guide';
 };
 // Keep the remembered chapter visible when the guide menu is reopened on a small screen.
 const setOpen=open=>{
  dock.classList.remove('mobile-bar-away');
  if(open){
   nav.dataset.mobileClosable='';
  }else delete nav.dataset.mobileClosable;
  page.classList.toggle('mobile-guides-closed',!open);bar.setAttribute('aria-expanded',String(open));
  if(open){
   const list=$('.gd-nav-list',nav),chapter=$('.gd-item.active + .gd-chapters:not([hidden]) .gd-chapter[aria-current]',nav);
   if(chapter?.offsetWidth){
    const r=chapter.getBoundingClientRect(),box=list.getBoundingClientRect();
    if(r.top<box.top||r.bottom>box.bottom)list.scrollTop+=r.top-box.top-(list.clientHeight-r.height)/2;
   }
  }
 };
 nav.addEventListener('mobile-close',()=>setOpen(false));
 addEventListener('hashchange',()=>{if(location.hash!=='#guides')setOpen(false)});
 // WebView can target the menu on a tap just outside its edge. Check the original touch point.
 document.addEventListener('pointerdown',e=>{
  if(page.classList.contains('mobile-guides-closed')||bar.contains(e.target))return;
  const r=nav.getBoundingClientRect();
  if(!nav.contains(e.target)||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)setOpen(false);
 },true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!page.classList.contains('mobile-guides-closed'))setOpen(false)});
 bar.onclick=()=>setOpen(page.classList.contains('mobile-guides-closed'));
 nav.addEventListener('click',e=>{
  if(e.target.closest('.gd-item[aria-expanded]'))return;
  if(!e.target.closest('.gd-nav-list button,.gd-nav-list a,.gd-nav-list [role="button"]'))return;
  setTimeout(()=>{sync();setOpen(false)},40);
 });
 new MutationObserver(sync).observe($('#guides .gd-view')||page,{childList:true,subtree:true,characterData:true});sync();
 let lastY=scrollY;
 addEventListener('scroll',()=>{if(!page.classList.contains('mobile-guides-closed'))return;const y=scrollY,down=y>lastY+4,up=y<lastY-4;if(up||y<bar.offsetHeight)dock.classList.remove('mobile-bar-away');else if(down)dock.classList.add('mobile-bar-away');if(down||up)lastY=y},{passive:true});
}

/* Checklist settings: the daily/weekly reset countdowns sit quietly at the top. */
function setupChecklistResets(){
 const dlg=$('#checklist .rr-dialog');if(!dlg||dlg.dataset.mobileReady)return;dlg.dataset.mobileReady='1';
 const row=el('div','mobile-reset-row');let timer=0;
 const fill=()=>{const src=$$('#checklist .cl-clocks>div');row.replaceChildren(...src.map(d=>{const c=el('div');c.append(el('small','',d.querySelector('small')?.textContent||''),el('strong','',d.querySelector('strong')?.textContent||''));return c}))};
 const place=()=>{const head=dlg.querySelector('header');if(head&&row.previousElementSibling!==head)head.after(row)};
 new MutationObserver(()=>{clearInterval(timer);if(dlg.open){place();fill();timer=setInterval(fill,1000)}}).observe(dlg,{attributes:true,attributeFilter:['open']});
}

// One set of ranked routes, images and prices for Home and Gathering & Market.
function mountGatherPicks(){
 const source=$('#dailyFarmRecommendation .top-three-picks');if(!source)return;
 const grids=$$('#homeGatherRecommendation,#dailyFarmRecommendation').map(card=>{
  const board=el('div','app-gather-board'),grid=el('div','app-gather-board-grid');
  board.append(el('div','app-gather-board-title',"Today's Gathering Picks"),grid);
  card.append(board);card.classList.add('app-gather-has-board');
  return grid;
 });
 // Compare displayed net amounts with the same K/M/B rounding as desktop.
 const amount=value=>{
  const m=value.replaceAll(',','').match(/^([\d.]+)\s*([KMB])?/);
  return m?Number(m[1])*({K:1e3,M:1e6,B:1e9}[m[2]]||1):0;
 };
 const short=n=>n>=1e9?+(n/1e9).toFixed(2)+'B':n>=1e6?+(n/1e6).toFixed(2)+'M':n>=1e3?+(n/1e3).toFixed(1)+'K':String(Math.round(n));
 let last='';
 // Keep the tiles in place when the market refreshes without changing the picks.
 function render(){
  const picks=$$('.route-rank:not([hidden])',source).map(row=>{
   const img=$('img',row);
   return {id:row.id,rank:$('.route-rank-badge',row).textContent,name:$('b',row).textContent.trim(),
    value:$('strong',row).textContent.replace(/\s*\/\s*1,000$/,'').trim(),
    price:$('.grey-ask',row).textContent.replace(/^Common\s*·\s*/,'').trim(),
    icon:img.getAttribute('src'),asset:img.dataset.asset,family:row.dataset.mapSelect};
  }).filter(p=>p.family&&p.name&&p.name!=='—'&&amount(p.value)>0);
  const waiting=$('#homeGatherName').textContent.trim(),sig=JSON.stringify(picks.length?picks:waiting);
  if(sig===last)return;
  last=sig;
  for(const grid of grids)grid.replaceChildren();
  if(!picks.length){for(const grid of grids)grid.append(el('span','app-gather-wait',waiting||'Waiting for prices'));return}
  const top=amount(picks[0].value);
  for(const grid of grids)picks.forEach((p,i)=>{
   const tile=el('a','app-gather-pick'+(i?'':' is-top')),ident=el('div','app-gather-ident'),img=el('img');
   tile.href='#market';tile.setAttribute('aria-label',p.rank+' · '+p.name+' · '+p.value+' Kinah net per 1,000 gathers · Show on map');
   // Use the market button to select the material and scroll once its page is visible.
   tile.onclick=e=>{
    const show=()=>document.getElementById(p.id)?.click();
    if(grid.closest('#market')){e.preventDefault();show()}
    else addEventListener('hashchange',()=>{if(location.hash==='#market')show()},{once:true});
   };
   img.alt='';img.loading='lazy';
   if(p.asset&&/^https?:/i.test(p.icon))img.onerror=()=>{img.onerror=null;img.src='assets/icons/'+p.asset+'.png'};
   img.src=p.icon;ident.append(img,el('b','app-gather-name',p.name));
   const value=el('div','app-gather-value'),bar=el('div','app-gather-bar'),fill=el('span'),net=amount(p.value);
   value.append(el('strong','',p.value),el('small','','Kinah net per 1,000 gathers'));
   fill.style.width=Math.max(4,Math.min(100,net/top*100))+'%';bar.append(fill);
   const foot=el('div','app-gather-foot'),price=el('span','app-gather-price');
   if(p.price&&!p.price.startsWith('—'))price.append(el('b','grade-common','Common'),' '+p.price);
   foot.append(price,i?el('span','app-gather-diff',net===top?'Tied for 1st':'−'+short(top-net)+' vs 1st'):el('span','app-gather-map','Show on map ↗'));
   tile.append(el('span','app-gather-rank',p.rank),ident,value,bar,foot);grid.append(tile);
  });
 }
 const watch=new MutationObserver(render);
 watch.observe(source,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden','src','data-map-select']});
 watch.observe($('#homeGatherName'),{childList:true,characterData:true,subtree:true});render();
}

// Draw the desktop area chart from the phone's existing Steam samples over the last day.
function mountSteamChart(box){
 box.innerHTML='<svg viewBox="0 0 300 70" preserveAspectRatio="none" role="img">'+
  '<defs><linearGradient id="mobileSteamFill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#7bb8ea" stop-opacity=".28"/><stop offset="1" stop-color="#7bb8ea" stop-opacity="0"/></linearGradient></defs>'+
  '<path fill="url(#mobileSteamFill)"/><path fill="none" stroke="#7bb8ea" stroke-width="1.8" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>';
 const chart=$('svg',box),[area,line]=$$('path',chart),dot=el('i','app-server-dot');
 const labels=['max','min','from','to'].map(k=>el('span','app-server-axis is-'+k));
 box.append(dot,...labels);
 // Leave the chart out until two distinct readings are available.
 function draw(){
  const now=Date.now();let points=[];
  try{
   const saved=JSON.parse(localStorage.getItem('xian-steam-trend-v1'));
   if(Array.isArray(saved))points=saved.filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[0]>=now-86400000&&p[0]<=now+60000);
  }catch{}
  box.hidden=points.length<2||points.at(-1)[0]<=points[0][0];if(box.hidden)return;
  const start=points[0][0],end=points.at(-1)[0],values=points.map(p=>p[1]),min=Math.min(...values),max=Math.max(...values);
  const pad=(max-min)*.12||1,y=v=>(max+pad-v)/(max-min+2*pad);
  const path=points.map(([t,v],i)=>(i?'L':'M')+(300*(t-start)/(end-start)).toFixed(1)+' '+(70*y(v)).toFixed(1)).join(' ');
  line.setAttribute('d',path);area.setAttribute('d',path+' L300 70 L0 70 Z');
  dot.style.top='calc(16px + '+y(values.at(-1))+' * (100% - 34px))';
  const ago=t=>now-t>=3600000?Math.round((now-t)/3600000)+'h ago':Math.max(1,Math.round((now-t)/60000))+' min ago';
  labels[0].textContent=max.toLocaleString('en-US');labels[1].textContent=min.toLocaleString('en-US');
  labels[2].textContent=ago(start);labels[3].textContent=now-end<600000?'Now':ago(end);
  chart.setAttribute('aria-label','Steam players sampled on this device · '+labels[1].textContent+' to '+labels[0].textContent);
 }
 window.addEventListener('xian-steam-sample',draw);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)draw()});
 draw();
}

// Home keeps the shared Steam counters and server links, grouped as on desktop.
function mountServerBoard(){
 const card=$('#overview .server-card');if(!card||$('.app-server-board',card))return;
 const board=el('div','app-server-board'),top=el('div','app-server-top'),ident=el('div','app-server-ident');
 ident.append(el('span','app-server-kicker',$('.world-kicker',card).textContent),el('b','app-server-name','Player Count'));
 const badge=$('#bakarmaStatusBadge');badge.classList.replace('status-online','is-online');badge.classList.add('app-server-status');top.append(ident,badge);
 const stats=el('div','app-server-stats'),now=$('#steamCurrentPlayers'),peak=$('#steamPeak24h'),ratio=el('span','app-server-sub');
 for(const [label,counter] of [['Playing now',now],['24h peak',peak]]){
  const stat=el('div','app-server-stat');stat.append(el('small','',label),counter);
  if(counter===now)stat.append(ratio);stats.append(stat);
 }
 // Match the percentage to the numbers the Steam feed actually displayed.
 function updateRatio(){
  const read=node=>Number(node.textContent.replaceAll(',',''));
  const n=read(now),p=read(peak);ratio.textContent=Number.isFinite(n)&&p>0?Math.round(n/p*100)+'% of 24h peak':'';
 }
 const watch=new MutationObserver(updateRatio);
 for(const counter of [now,peak])watch.observe(counter,{childList:true,characterData:true,subtree:true});
 updateRatio();
 const chart=el('div','app-server-chart'),load=el('div','app-server-load'),head=el('div','app-server-load-head');
 const meter=el('div','app-server-meter'),stamp=$('#bakarmaSnapshotNote').textContent.split(' · ')[1];
 head.append(el('span','','Server congestion'),$('#bakarmaPopulation'));meter.append($('#bakarmaPopulationMeter'));
 load.append(head,meter,el('small','','Public snapshot'+(stamp?' · '+stamp:'')+' · how busy the server is, not a player count'));
 const links=el('div','app-server-links'),status=$('a.inline-link',card),steam=$('.steam-player-head a',card);
 status.textContent='Live server status ↗';status.classList.remove('inline-link');steam.textContent='SteamDB charts ↗';links.append(status,steam);
 board.append(top,stats,chart,$('#steamPlayerNote'),load,links);card.append(board);card.classList.add('app-server-has-board');
 mountSteamChart(chart);
}
mountGatherPicks();mountServerBoard();

/* Home: simple phone editor. All Home cards share one two-column grid on the phone, so any
   card can be shown, hidden or moved up and down. Saved on this phone only. */
const HOME_KEY=window.XianMobileHome.key,readHome=window.XianMobileHome.read,homeItems=window.XianMobileHome.items,applyHome=window.XianMobileHome.apply,homeKey=window.XianMobileHome.keyOf,homeWide=window.XianMobileHome.isWide;
const homeLabels={'home-wallet':'Currencies','charged-energy':'Charged Energy','basic-energy':'Odyle Energy','home-cube-keys':'Hidden Cube Keys','home-shugo-keys':'Shugo Festival Keys','arcana-progress':'Abyss Points','gather-pick':'Gathering picks','server-status':'Player Count','event-timers':'Event Timers','field-bosses':'Field Bosses','reserve-mode':'Reserve mode','season-countdown':'Season countdown','overview-arcana-0':'Arcana tracker','overview-nightmare-0':'Nightmare tracker','overview-ascension-trial-0':'Ascension Trial tracker','overview-growth-dungeon-0':'Growth Dungeon tracker'};
const homeLabel=n=>homeLabels[homeKey(n)]||n.querySelector('.stat-label,.card-title,h3')?.textContent.trim().replace(/\s+/g,' ')||homeKey(n);
const sizeIcon=wide=>'<svg viewBox="0 0 24 16" aria-hidden="true">'+(wide?'<rect x="2" y="3" width="20" height="10" rx="2"/>':'<rect x="2" y="3" width="9" height="10" rx="2"/><rect x="13" y="3" width="9" height="10" rx="2" class="ghost"/>')+'</svg>';
function openHomeEditor(){
 if(location.hash&&location.hash!=='#overview'){addEventListener('hashchange',openHomeEditor,{once:true});window.XianMobile.go('overview');return}
 const state=readHome(),nodes=new Map(homeItems().map(n=>[homeKey(n),n]));
 const items=applyHome().filter(k=>nodes.has(k)).map(key=>({key,label:homeLabel(nodes.get(key)),half:!homeWide(key,state.size),hidden:state.hidden.includes(key)}));
 openLayoutEditor({home:true,title:'Home',groups:[{items}],custom:true,
  save:()=>{localStorage.setItem(HOME_KEY,JSON.stringify({order:items.map(x=>x.key),hidden:items.filter(x=>x.hidden).map(x=>x.key),size:Object.fromEntries(items.map(x=>[x.key,x.half?'half':'full']))}));applyHome();window.XianHomeEnergy?.redraw()},
  reset:()=>{localStorage.removeItem(HOME_KEY);applyHome();window.XianHomeEnergy?.redraw()}
 });
}
// One editor for Home and the current page. Two adjacent Half blocks share a row.
function openLayoutEditor({home=false,title,groups,custom,save,reset}){
 if($('.mobile-home-editor'))return;
 const back=el('div','mobile-sheet-backdrop mobile-home-editor'),sheet=el('section','mobile-home-sheet mobile-layout-editor');
 sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label','Edit '+title);
 const head=el('div','mobile-home-sheet-head');
 const hint=groups[0]?.orderOnly?'Move Character tabs with the arrows. The first tab appears on the left.':groups.length?'Use the switches to show or hide blocks and the arrows to move them. Set two neighbours to Half to place them side by side.':'This view has no separate blocks to arrange.';
 head.append(el('div','mobile-sheet-grip'),el('h2','','Edit '+title),el('p','mobile-home-hint',hint));
 if(home){
  const bannerBtn=el('button','mobile-banner-entry');bannerBtn.type='button';bannerBtn.innerHTML='<span class="mobile-banner-entry-icon" aria-hidden="true"></span><span><b>Home banner</b><small>Photo, position, look and animation</small></span><i aria-hidden="true">›</i>';
  bannerBtn.onclick=()=>{close();openBannerEditor()};head.append(bannerBtn);
  const energy=el('label','mobile-banner-entry phone-energy-choice'),on=el('input');on.type='checkbox';on.className='app-switch';on.checked=window.XianMobileHome.energyBlock();on.setAttribute('aria-label','Energy block');
  energy.innerHTML='<span class="phone-energy-icon" aria-hidden="true"></span><span><b>Energy block</b><small>Energy, entries and currencies as one card</small></span>';
  on.onchange=()=>window.XianMobileHome.energyBlock(on.checked);energy.append(on);head.append(energy);
 }
 if(home||location.hash==='#checklist'){
  const order=el('button','mobile-banner-entry');order.type='button';
  order.innerHTML='<span aria-hidden="true">⇅</span><span><b>Currency order</b><small>Reorder on Home and Checklist</small></span><i aria-hidden="true">›</i>';
  order.onclick=()=>window.XianWalletOrder();head.append(order);
 }
 const list=el('div','mobile-home-list'),foot=el('div','mobile-home-foot');
 const resetBtn=el('button','mobile-text-button mobile-home-reset','Reset layout'),done=el('button','mobile-done','Done');
 resetBtn.type=done.type='button';resetBtn.disabled=!custom;foot.append(resetBtn,done);
 sheet.append(head,list,foot);document.body.append(back,sheet);
 const draw=selected=>{
  const top=list.scrollTop;list.replaceChildren();
  for(const group of groups){
   if(group.label)list.append(el('h3','mobile-pick-heading',group.label));
   const {items}=group;
   items.forEach((item,i)=>{
    const row=el('div','mobile-home-row'),name=el('span','',item.label);
    const changed=action=>{save(group,action,item);resetBtn.disabled=false;draw(item)};
    const wide=!item.half,size=el('button','mobile-size');size.type='button';
    size.innerHTML=sizeIcon(wide)+'<b>'+(wide?'Full':'Half')+'</b>';
    size.setAttribute('aria-label',item.label+': '+(wide?'full width, tap for half':'half width, tap for full'));
    size.setAttribute('aria-pressed',String(item.half));
    if(item.key==='home-wallet'){size.disabled=true;size.setAttribute('aria-label','Currencies use the full row')}
    size.onclick=()=>{item.half=!item.half;changed('size')};
    const up=el('button','mobile-arrow','↑'),down=el('button','mobile-arrow','↓');up.type=down.type='button';
    up.setAttribute('aria-label','Move '+item.label+' up');down.setAttribute('aria-label','Move '+item.label+' down');
    up.disabled=i===0;down.disabled=i===items.length-1;
    const move=d=>{[items[i],items[i+d]]=[items[i+d],items[i]];changed('order')};
    up.onclick=()=>move(-1);down.onclick=()=>move(1);
    const sw=el('input');sw.type='checkbox';sw.className='app-switch';sw.checked=!item.hidden;sw.setAttribute('aria-label','Show '+item.label);
    sw.onchange=()=>{item.hidden=!sw.checked;changed('visibility')};
    if(group.orderOnly){
     const icon=item.node.querySelector('.arm-tab-icon')?.cloneNode();
     if(icon)row.append(icon);
     up.setAttribute('aria-label','Move '+item.label+' tab up');down.setAttribute('aria-label','Move '+item.label+' tab down');
    }else{row.append(sw);row.classList.toggle('is-off',item.hidden)}
    row.classList.toggle('is-selected',item===selected);row.append(name);if(!group.orderOnly)row.append(size);row.append(up,down);list.append(row);
   });
  }
  list.scrollTop=top;
  list.querySelector('.is-selected')?.scrollIntoView({block:'nearest',behavior:'instant'});
 };
 const close=()=>{back.remove();sheet.remove();document.removeEventListener('keydown',esc);removeEventListener('hashchange',close)};
 const esc=e=>{if(e.key==='Escape'&&!$('.mobile-confirm'))close()};
 resetBtn.onclick=()=>confirmBox('Reset '+title+' layout?','Restore the original order, widths and visibility for '+title+'?','Reset',()=>{
  reset();close();if(home)openHomeEditor();else window.XianMobile.editPage();
 });
 done.onclick=back.onclick=close;document.addEventListener('keydown',esc);addEventListener('hashchange',close);
 sheet.dataset.mobileClosable='';sheet.addEventListener('mobile-close',close);window.XianMobile.swipeToClose(sheet,close,head);
 draw();
}
window.XianMobile.openLayoutEditor=openLayoutEditor;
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
/* Home banner editor: the owner edits the real banner on Home. A panel above the bottom
   menu has folding sections (photo, position, look, animation). Save keeps the changes,
   Cancel puts everything back. Photos come from the PC app via the public snapshot. */
const SERVER_URL=String(window.XIAN_MOBILE?.server||'').replace(/\/$/,'');
const absUrl=u=>/^https?:/i.test(u)?u:SERVER_URL+'/'+String(u).replace(/^\//,'');
async function bannerPhotos(){try{const j=await(await fetch('companion-public-state.php?_='+Date.now())).json();return (j.snapshot?.bannerPhotos||[]).slice(0,5)}catch{return []}}
async function storeBannerImage(key,blob){
 const d=await new Promise((res,rej)=>{const r=indexedDB.open('xian-dashboard-images',1);r.onupgradeneeded=()=>r.result.createObjectStore('images');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
 await new Promise((res,rej)=>{const t=d.transaction('images','readwrite');t.objectStore('images').put(blob,key);t.oncomplete=res;t.onerror=()=>rej(t.error)});
}
function openBannerEditor(){
 const live=window.XianBrandingLive,hero=$('.hero');if(!live||!hero||$('.mobile-banner-panel'))return;
 if(!$('#overview')?.classList.contains('active'))window.XianMobile?.go?.('overview');
 scrollTo({top:0,behavior:'smooth'});
 const themes=(live.prefs.bannerThemes??={}),theme=(themes.dark??={}),before=JSON.parse(JSON.stringify(theme));
 const fxIds=['heroEffectsEnabled','heroEffectsSpeed','heroEffectsOpacity','heroRibbonOpacity'],fxInput=id=>document.getElementById(id);
 const fxBefore=fxIds.map(id=>{const i=fxInput(id);return i?(i.type==='checkbox'?i.checked:i.value):null});
 const setFx=(id,val)=>{const i=fxInput(id);if(!i)return;if(i.type==='checkbox')i.checked=val;else i.value=val;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))};
 const p=live.prefs,val=()=>({zoom:theme.heroZoom??p.heroZoom??1,x:theme.heroX??p.heroX??50,y:theme.heroY??p.heroY??50,opacity:theme.heroOpacity??p.heroOpacity??.72});
 const apply=()=>live.branding.apply();
 document.documentElement.classList.add('mobile-banner-editing');
 const panel=el('section','mobile-banner-panel');panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Edit banner');
 const head=el('div','mobile-banner-head');head.append(el('div','mobile-sheet-grip'),el('h2','','Edit banner'),el('p','mobile-home-hint','Drag the photo on the banner to move it.'));
 const body=el('div','mobile-banner-body');
 const section=(title,open)=>{const d=el('details','mobile-banner-section');d.open=!!open;d.append(el('summary','',title));body.append(d);return d};
 const slider=(label,min,max,step,get,set,fmt)=>{
  const row=el('div','mobile-slider'),top=el('span','mobile-slider-top'),out=el('b'),r=el('input'),track=el('div','banner-slider-track');
  top.append(el('span','',label),out);
  r.type='range';r.min=min;r.max=max;r.step=step;r.setAttribute('aria-label',label);
  const show=()=>{out.textContent=fmt(Number(r.value));r.setAttribute('aria-valuetext',out.textContent)};
  row.sync=()=>{r.value=get();show()};row.sync();
  r.oninput=()=>{set(Number(r.value));show()};
  // The range remains keyboard accessible. On touch, let the sheet scroll
  // until the user deliberately drags sideways, even when starting on the thumb.
  let drag;
  function update(e){
   const ratio=(e.clientX-drag.left)/drag.width,old=r.value;
   r.value=min+Math.max(0,Math.min(1,ratio))*(max-min);
   if(old!==r.value)r.oninput();
  }
  track.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   const rect=r.getBoundingClientRect();
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:rect.left+8,width:Math.max(1,rect.width-16),active:e.pointerType==='mouse'};
   track.setPointerCapture(e.pointerId);
   if(drag.active){r.focus({preventScroll:true});update(e)}
  };
  track.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return;
   if(!drag.active){
    const dx=Math.abs(e.clientX-drag.x),dy=Math.abs(e.clientY-drag.y);
    if(Math.max(dx,dy)<9)return;
    if(dx<dy*1.35){drag=null;return}
    drag.active=true;
   }
   update(e);
  };
  track.onpointerup=track.onpointercancel=track.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null};
  track.append(r);row.append(top,track);return row;
 };
 const toggle=(label,get,set)=>{const row=el('label','mobile-toggle-row'),cb=el('input');cb.type='checkbox';cb.className='app-switch';cb.checked=get();cb.onchange=()=>set(cb.checked);row.append(el('span','',label),cb);return row};
 // Photo: default art plus the newest PC banner photos.
 const photo=section('Photo',true),strip=el('div','mobile-banner-thumbs');const tools=el('div','phone-home-photo-tools');photo.append(tools,el('div','photo-strip-label','Default & PC banners'),strip);
 const favorites=XianPhotos.tools(tools,'home',async(blob,id)=>{
  const key='hero-phone-local-'+id;await storeBannerImage(key,blob);
  for(const item of strip.children)item.classList.remove('active');theme.heroImageKey=key;await live.branding.reload();apply();
 },()=>({...val(),effects:fxIds.map(id=>{const i=fxInput(id);return i?.type==='checkbox'?i.checked:i?.value})}),saved=>{
  Object.assign(theme,{heroZoom:saved.zoom,heroX:saved.x,heroY:saved.y,heroOpacity:saved.opacity});
  saved.effects?.forEach((value,i)=>{if(value!=null)setFx(fxIds[i],value)});
  for(const slider of $$('.mobile-slider',panel))slider.sync?.();
  apply();
 },theme.heroImageKey?.startsWith('hero-phone-local-')?theme.heroImageKey.slice('hero-phone-local-'.length):null);
 tools.querySelector('.xp-recents').before(el('div','photo-strip-label','Favourites & recent'));
 const thumb=(src,label,pick,active)=>{const b=el('button','mobile-banner-thumb');b.type='button';b.setAttribute('aria-label',label);const img=el('img');img.alt='';img.loading='lazy';img.src=src;b.append(img);b.classList.toggle('active',!!active);
  b.onclick=async()=>{if(b.classList.contains('loading'))return;$$('.mobile-banner-thumb',strip).forEach(x=>x.classList.remove('active'));b.classList.add('active','loading');try{await pick();b.classList.add('active')}catch{b.classList.remove('active')}finally{b.classList.remove('loading')}};strip.append(b);return b};
 thumb('assets/xian-character.jpg','Default banner',async()=>{await favorites.select(await(await fetch('assets/xian-character.jpg')).blob(),null,true)},theme.heroImageKey==='default');
 bannerPhotos().then(list=>{
  for(const ph of list){const url=absUrl(ph.url),key='hero-phone-'+String(ph.id).replace(/[^\w-]/g,'');thumb(url,'Banner photo',async()=>{const blob=await(await fetch(url)).blob();if(!/^image\//.test(blob.type))throw new Error('not an image');await favorites.select(blob,null,true)},theme.heroImageKey===key)}});
 // Position
 const pos=section('Position');
 const zoom=slider('Zoom',1,3,.05,()=>val().zoom,x=>{theme.heroZoom=x;apply()},x=>Math.round(x*100)+'%');
 const center=el('button','mobile-chip-button','Center photo');center.type='button';center.onclick=()=>{theme.heroX=50;theme.heroY=50;theme.heroZoom=1;zoom.sync();apply()};
 pos.append(zoom,center);
 // Look
 const look=section('Look');
 look.append(slider('Photo visibility',.1,1,.02,()=>val().opacity,x=>{theme.heroOpacity=x;apply()},x=>Math.round(x*100)+'%'));
 // Animation: drives the same controls as the settings page, so both stay in step.
 const anim=section('Animation');
 const slideshow=XianBannerSlides.editor(section,tools,toggle,el);
 if(fxInput('heroEffectsEnabled'))anim.append(toggle('Animated effects',()=>fxInput('heroEffectsEnabled').checked,on=>setFx('heroEffectsEnabled',on)));
 if(fxInput('heroEffectsSpeed'))anim.append(slider('Speed',.25,2,.25,()=>Number(fxInput('heroEffectsSpeed').value),x=>setFx('heroEffectsSpeed',x),x=>x+'×'));
 if(fxInput('heroEffectsOpacity'))anim.append(slider('Sparkles',0,.6,.02,()=>Number(fxInput('heroEffectsOpacity').value),x=>setFx('heroEffectsOpacity',x),x=>Math.round(x/.6*100)+'%'));
 if(fxInput('heroRibbonOpacity'))anim.append(slider('Light waves',0,1,.01,()=>Number(fxInput('heroRibbonOpacity').value),x=>setFx('heroRibbonOpacity',x),x=>Math.round(x*100)+'%'));
 const foot=el('div','mobile-home-foot'),cancel=el('button','mobile-text-button mobile-home-reset','Cancel'),save=el('button','mobile-done','Save');cancel.type=save.type='button';foot.append(cancel,save);
 panel.append(head,body,foot);document.body.append(panel);
 // Drag on the banner moves the photo; one finger only.
 let drag=null;
 const down=e=>{if(!e.isPrimary||e.target.closest('a,button,input'))return;const v=val();drag={x:e.clientX,y:e.clientY,v,w:hero.clientWidth,h:hero.clientHeight};hero.setPointerCapture?.(e.pointerId)};
 const move=e=>{if(!drag)return;e.preventDefault();const f=100/drag.v.zoom;theme.heroX=Math.round(Math.max(0,Math.min(100,drag.v.x-(e.clientX-drag.x)/drag.w*f))*10)/10;theme.heroY=Math.round(Math.max(0,Math.min(100,drag.v.y-(e.clientY-drag.y)/drag.h*f))*10)/10;apply()};
 const up=()=>{drag=null};
 hero.addEventListener('pointerdown',down);hero.addEventListener('pointermove',move);hero.addEventListener('pointerup',up);hero.addEventListener('pointercancel',up);
 const close=()=>{hero.removeEventListener('pointerdown',down);hero.removeEventListener('pointermove',move);hero.removeEventListener('pointerup',up);hero.removeEventListener('pointercancel',up);panel.remove();document.documentElement.classList.remove('mobile-banner-editing');XianBannerSlides.reconcile();document.removeEventListener('keydown',esc)};
 const restore=async()=>{for(const k of Object.keys(theme))delete theme[k];Object.assign(theme,before);fxIds.forEach((id,n)=>{if(fxBefore[n]!=null)setFx(id,fxBefore[n])});await live.branding.reload().catch(()=>{});apply()};
 cancel.onclick=async()=>{favorites.cancel();await restore();close()};
 save.onclick=()=>{if(!slideshow.save())return;favorites.save();live.save('Phone banner');close()};
 const esc=e=>{if(e.key==='Escape'&&!$('.mobile-confirm'))cancel.onclick()};document.addEventListener('keydown',esc);
 panel.dataset.mobileClosable='';panel.addEventListener('mobile-close',()=>cancel.onclick());window.XianMobile?.swipeToClose?.(panel,()=>cancel.onclick());
}
window.XianMobileEditBanner=openBannerEditor;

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
   The live tools (pointer, prediction, follow) show once the phone is paired with the PC. */
// Map icons are drawn for a desktop screen; on the phone they start bigger (once, before the map
// reads its settings). The map settings button lets the owner change them afterwards.
(()=>{const KEY='xian-atlas-map-v1';try{
 const p=JSON.parse(localStorage.getItem(KEY)||'{}');if(p.mobileIconsV1)return;
 for(const k of ['markerSize','travelSize'])p[k]=Math.max(Number.isFinite(p[k])?p[k]:100,170);
 p.mobileIconsV1=true;localStorage.setItem(KEY,JSON.stringify(p));
}catch{}})();
// Folded tracker: the map fills the screen and the page itself does not scroll.
function syncMapFull(){const m=$('#map'),on=location.hash==='#map'&&!!m?.classList.contains('at-hide-tracker');document.documentElement.classList.toggle('mobile-map-full',on);if(on)scrollTo(0,0)}
function setupMapTouch(){
 const stage=$('#map .at-map-stage'),canvas=stage?.querySelector('canvas');
 if(!stage||!canvas||stage.dataset.mobileReady)return;stage.dataset.mobileReady='1';
 for(const mode of ['pointer','predict','follow'])stage.querySelector(`[data-mode="${mode}"]`)?.setAttribute('data-mobile-live','true');
 // A shorter label keeps the tools and the settings button on one row.
 const predict=stage.querySelector('[data-mode="predict"]'),label=predict&&[...predict.childNodes].find(n=>n.nodeType===3&&/Position prediction/.test(n.textContent));
 if(label){label.textContent=' Prediction';predict.setAttribute('aria-label','Position prediction')}
 // Choosing a world or region should not pop up the keyboard; it opens when you tap the search field.
 const pickInput=$('#at-map-picker input');if(pickInput)pickInput.focus=()=>{};
 // Tracker header: the whole bar folds the tracker away (and back), the chevron shows which way.
 const head=$('#map .at-tracker header');
 if(head)head.addEventListener('click',e=>{if(!e.target.closest('button'))$('button',head)?.click();requestAnimationFrame(syncMapFull)});
 addEventListener('hashchange',()=>requestAnimationFrame(syncMapFull));syncMapFull();
 // Hide the controls on the map (pickers, Layers), keeping the markers. Remembered on this phone.
 const CLEAN='xian.mobile.map.clean';
 const clean=el('button','mobile-map-clean');clean.type='button';
 const EYE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',EYE_OFF='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.9 5.2A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-2.6 3.6M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="M2 2l20 20"/></svg>';
 const setClean=on=>{$('#map')?.classList.toggle('mobile-map-ui-off',on);clean.setAttribute('aria-pressed',String(on));clean.innerHTML=on?EYE_OFF:EYE;clean.setAttribute('aria-label',on?'Show map controls':'Hide map controls');try{localStorage.setItem(CLEAN,on?'1':'0')}catch{}};
 clean.onclick=()=>setClean(!$('#map').classList.contains('mobile-map-ui-off'));
 stage.append(clean);setClean(localStorage.getItem(CLEAN)==='1');
 const touches=new Map();let pinch=null,releasing=false;
 const dist=()=>{const [a,b]=[...touches.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
 const mid=()=>{const [a,b]=[...touches.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
 stage.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'||e.target!==canvas)return;
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(touches.size===2){e.stopImmediatePropagation();pinch=dist();
   // End the one-finger drag the map started, without forgetting that finger here.
   releasing=true;try{canvas.dispatchEvent(new PointerEvent('pointerup',{pointerId:[...touches.keys()][0],pointerType:'touch',bubbles:true,clientX:e.clientX,clientY:e.clientY}))}finally{releasing=false}}
  else if(touches.size>2)e.stopImmediatePropagation();
 },true);
 stage.addEventListener('pointermove',e=>{
  if(!touches.has(e.pointerId))return;touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinch==null||touches.size<2)return;e.stopImmediatePropagation();
  const d=dist();if(!d||!pinch)return;const factor=d/pinch;if(Math.abs(factor-1)<.01)return;pinch=d;
  const m=mid();canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:-Math.log(factor)/.002,deltaMode:0,clientX:m.x,clientY:m.y,bubbles:true,cancelable:true}));
 },true);
 const end=e=>{if(releasing||!touches.delete(e.pointerId))return;if(pinch!=null){e.stopImmediatePropagation();if(touches.size<2)pinch=touches.size?pinch:null;if(!touches.size)pinch=null}};
 stage.addEventListener('pointerup',end,true);stage.addEventListener('pointercancel',end,true);
}

/* Daeva Assistant on the phone: a chat-app layout. A slim top bar (chats button with the
   name, new chat on the right), a side panel with recent chats and "More" (API connections,
   usage), and the message box fixed above the bottom menu with the model inside it.
   The shared assistant keeps working underneath; its own controls are moved, not copied. */
const askIcon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
const RECENT_LIMIT=8;
function setupAsk(){
 const page=$('#ask-xian');
 if(!page||page.dataset.mobileReady||!$('.ask-compose',page)||!$('.ask-history-list',page)||!$('.ask-steps',page))return;
 page.dataset.mobileReady='1';page.classList.add('mobile-ask');
 const newChat=$('.ask-new-chat',page),list=$('.ask-history-list',page),steps=$('.ask-steps',page),usagePanel=$('.ask-usage-panel',page);
 const modelPick=$('.ask-model select',page),options=$('.ask-options',page),tools=$('.ask-tools',page),attach=$('.ask-attach',page),input=$('.ask-compose textarea',page);

 // Top bar.
 const bar=el('div','mobile-ask-bar'),open=el('button','mobile-ask-open'),fresh=el('button','mobile-ask-new');
 open.type=fresh.type='button';open.setAttribute('aria-label','Chats and settings');fresh.setAttribute('aria-label','New chat');
 open.innerHTML=askIcon('M4 7h16M4 12h10M4 17h16');open.append(el('span','mobile-ask-name','Daeva Assistant'));
 fresh.innerHTML=askIcon('M12 20h8M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z');
 fresh.onclick=()=>{newChat?.click();input?.focus()};
 bar.append(open,fresh);page.prepend(bar);

 // Side panel.
 const scrim=el('div','mobile-ask-scrim'),drawer=el('aside','mobile-ask-drawer');scrim.hidden=true;drawer.setAttribute('aria-label','Chats');
 const head=el('div','mobile-ask-drawer-head'),brand=el('div','mobile-ask-brand'),close=el('button','mobile-ask-close');
 brand.append(el('span','ask-spark'),el('strong','','Daeva Assistant'));close.type='button';close.setAttribute('aria-label','Close');close.innerHTML=askIcon('M6 6l12 12M18 6 6 18');
 head.append(brand,close);
 const startNew=el('button','mobile-ask-row mobile-ask-start');startNew.type='button';startNew.innerHTML=askIcon('M12 5v14M5 12h14');startNew.append(el('span','','New chat'));
 startNew.onclick=()=>{hide();fresh.click()};
 const recentHead=el('h3','mobile-ask-heading','Recents'),more=el('button','mobile-ask-more-chats','Show more');more.type='button';
 more.onclick=()=>{drawer.classList.toggle('show-all');sync()};
 const empty=el('p','mobile-ask-empty','No chats yet.');
 const extra=el('details','mobile-ask-extra'),extraSum=el('summary');extraSum.append(el('span','','More'),el('span','mobile-chevron'));
 // Usage gets its own row: a ring that fills with the credit used, and the details when opened.
 const usage=el('details','mobile-ask-extra mobile-ask-usage'),usageSum=el('summary'),usageIcon=el('span','mobile-ask-usage-ring'),usageNote=el('small','mobile-ask-usage-note');
 usageSum.append(usageIcon,el('span','','Usage'),usageNote,el('span','mobile-chevron'));usage.append(usageSum);if(usagePanel)usage.append(usagePanel);
 const ringSource=$('.ask-usage>summary',page);
 const paintUsage=()=>{const svg=ringSource?.querySelector('svg');usageIcon.replaceChildren(...(svg?[svg.cloneNode(true)]:[]));
  const tip=ringSource?.dataset.tip||'';const m=tip.match(/^(\d+)% of credit used/);usageNote.textContent=m?m[1]+'% used':'';usage.dataset.level=ringSource?.closest('.ask-usage')?.dataset.level||'none';
  const n=usagePanel?.querySelector('.ask-usage-note');if(n?.firstChild?.nodeType===3)n.firstChild.textContent=n.firstChild.textContent.replace('on this PC','on this phone (the PC counts its own)')};
 if(ringSource)new MutationObserver(paintUsage).observe(ringSource,{childList:true,subtree:true,attributes:true});paintUsage();
 const apiHead=el('h4','','API connections');extra.append(extraSum,apiHead,steps);
 const body=el('div','mobile-ask-drawer-body');body.append(startNew,recentHead,list,empty,more,usage,extra);
 drawer.append(head,body);page.append(scrim,drawer);
 function sync(){
  const rows=list.querySelectorAll(':scope>.ask-history-row').length;
  more.hidden=rows<=RECENT_LIMIT;empty.hidden=rows>0;
  more.textContent=drawer.classList.contains('show-all')?'Show less':'Show more';
  const current=list.querySelector('.ask-history-item[aria-current="true"]');
  open.querySelector('.mobile-ask-name').textContent=current?.textContent.trim()||'Daeva Assistant';
 }
 new MutationObserver(sync).observe(list,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-current']});sync();
 function show(){scrim.hidden=false;drawer.classList.add('open');page.classList.add('mobile-ask-drawer-open')}
 function hide(){drawer.classList.remove('open');page.classList.remove('mobile-ask-drawer-open');setTimeout(()=>{if(!drawer.classList.contains('open'))scrim.hidden=true},220)}
 open.onclick=show;close.onclick=hide;scrim.onclick=hide;
 // Opening a chat closes the panel; rename and delete keep it open.
 list.addEventListener('click',e=>{if(e.target.closest('.ask-history-item'))setTimeout(hide,60)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&drawer.classList.contains('open'))hide()});
 let sx=null;drawer.addEventListener('touchstart',e=>{sx=e.touches[0].clientX},{passive:true});
 drawer.addEventListener('touchend',e=>{if(sx!=null&&e.changedTouches[0].clientX-sx<-60)hide();sx=null},{passive:true});

 // Message box like a phone chat app: + menu (picture and options), text, send.
 // While typing the box grows: text on top, then + · model · send underneath.
 if(tools&&attach){
  const form=tools.closest('.ask-compose'),box=form.querySelector('textarea');
  box.placeholder='Ask Daeva';
  // The box grows with the text (up to the max height) instead of showing a scrollbar.
  const grow=()=>{box.style.height='auto';box.style.height=Math.min(box.scrollHeight,140)+'px';box.style.overflowY=box.scrollHeight>140?'auto':'hidden'};
  box.addEventListener('input',grow);new MutationObserver(grow).observe(form,{attributes:true,attributeFilter:['class']});setTimeout(grow);
  const menu=(cls,label,icon)=>{const wrap=el('div','mobile-ask-menu '+cls),btn=el('button','mobile-ask-menu-btn');btn.type='button';btn.setAttribute('aria-label',label);btn.setAttribute('aria-expanded','false');btn.innerHTML=icon;const pop=el('div','mobile-ask-pop');pop.hidden=true;wrap.append(btn,pop);return {wrap,btn,pop}};
  const pops=[];
  const setPop=(m,v)=>{for(const o of pops){const on=o===m&&v;o.pop.hidden=!on;o.btn.setAttribute('aria-expanded',String(on))}state()};
  const plus=menu('mobile-ask-plus','Add',askIcon('M12 5v14M5 12h14'));pops.push(plus);
  const pic=el('button','mobile-ask-pop-row');pic.type='button';pic.innerHTML=askIcon('M21.4 11.1 12.6 19.9a5.5 5.5 0 0 1-7.8-7.8l8.5-8.5a3.7 3.7 0 0 1 5.2 5.2l-8.5 8.5a1.8 1.8 0 0 1-2.6-2.6l7.8-7.8')+'<span>Add a picture</span>';
  pic.onclick=()=>{setPop(plus,false);attach.click()};
  plus.pop.append(pic);if(options)plus.pop.append(options);
  plus.btn.onclick=()=>setPop(plus,plus.pop.hidden);
  attach.before(plus.wrap);
  if(modelPick){
   const model=menu('mobile-ask-model','Claude model','');pops.push(model);model.btn.classList.add('mobile-ask-model-btn');
   const name=t=>String(t).replace(/^Claude\s+/,'').replace(/\s*·.*$/,'');
   const note=t=>{const m=String(t).match(/·\s*(.+)$/);return m?m[1].charAt(0).toUpperCase()+m[1].slice(1):''};
   const copy=()=>{
    const sig=[...modelPick.options].map(o=>o.value+o.text).join('|')+'#'+modelPick.value;if(model.wrap.dataset.sig===sig)return;model.wrap.dataset.sig=sig;
    const cur=modelPick.selectedOptions[0];model.btn.textContent=cur?name(cur.text):'';model.wrap.hidden=!modelPick.options.length;
    model.pop.replaceChildren(...[...modelPick.options].map(o=>{
     const row=el('button','mobile-ask-pop-row mobile-ask-model-row');row.type='button';row.setAttribute('aria-pressed',String(o.value===modelPick.value));
     const txt=el('span','mobile-ask-model-text');txt.append(el('strong','',name(o.text)));const n=note(o.text);if(n)txt.append(el('small','',n));
     row.append(txt);row.insertAdjacentHTML('beforeend','<svg class="mobile-ask-check" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>');
     row.onclick=()=>{modelPick.value=o.value;modelPick.dispatchEvent(new Event('change',{bubbles:true}));setPop(model,false);copy();box.focus()};
     return row}));
   };
   model.btn.onclick=()=>setPop(model,model.pop.hidden);
   new MutationObserver(copy).observe(modelPick,{childList:true,subtree:true,attributes:true});setInterval(()=>{if(page.offsetParent)copy()},1500);copy();
   attach.after(model.wrap);
  }
  document.addEventListener('pointerdown',e=>{for(const o of pops)if(!o.pop.hidden&&!o.wrap.contains(e.target))setPop(o,false)},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')for(const o of pops)if(!o.pop.hidden)setPop(o,false)});
  // Open while typing, while a menu is open, or when there is text; a tap inside the box keeps it open.
  let inside=false;
  const state=()=>form.classList.toggle('mobile-compose-open',document.activeElement===box||inside||!!box.value.trim()||pops.some(o=>!o.pop.hidden)||!!form.querySelector('.ask-attachments:not([hidden])'));
  form.addEventListener('pointerdown',()=>{inside=true;setTimeout(()=>{inside=false},400)},true);
  box.addEventListener('focus',state);box.addEventListener('input',state);
  box.addEventListener('blur',()=>setTimeout(state,200));
  new MutationObserver(state).observe(form,{subtree:true,attributes:true,attributeFilter:['hidden']});
  state();
 }
}

/* Character page on the phone: a small top row with the profile time and the two buttons,
   no Alts tab, tabs in one sideways row, rankings shown on a tap, and item details as a
   bottom panel that holds the page still while it is open. */
const armIcon=u=>u?'armory-image?url='+encodeURIComponent(u):'';
const fmtPct=n=>(Math.round(n*10)/10).toString();
// What a number of divine points gives, from the character's own stat line (each point is the same share).
function divineEffect(cur,statName,points){
 const st=cur.stats.find(x=>x.name===statName);if(!st||!st.value)return '';
 return (st.statSecondList||[]).map(t=>{const m=t.match(/^(.*?)\s*([+-])\s*([\d.]+)%$/);return m?m[1]+' '+m[2]+fmtPct(Number(m[3])/st.value*points)+'%':''}).filter(Boolean).join(' · ');
}
function renderArcana(section,data){
 const cur=data.cur,cards=cur.gear.filter(x=>x.slotPos>=41).sort((a,b)=>a.slotPos-b.slotPos);
 const box=el('div','mobile-arcana');box.dataset.at=cur.at;box.style.setProperty('--arc-green','#5fd39a');const sets=new Map();
 for(const x of cards){
  const d=data.detail('item',x),card=el('article','mobile-arc');card.dataset.grade=(x.grade||'').toLowerCase();
  const head=el('header','mobile-arc-head'),art=el('span','mobile-arc-art'),pic=el('img');pic.alt='';pic.src=armIcon(x.icon);art.append(pic);
  if(x.enchantLevel)art.append(el('b','mobile-arc-plus','+'+x.enchantLevel));
  const t=el('div');t.append(el('strong','',x.name),el('small','',(x.slotPosName||'').replace(/^Arcana(\d)$/,'Arcana $1')+' · '+(x.grade==='Epic'?'Heroic':x.grade||'')));head.append(art,t);card.append(head);
  if(!d){card.append(el('p','mobile-arc-empty','Details unavailable right now.'));box.append(card);continue}
  card.append(el('h4','','Equipped effect'));
  for(const m of d.mainStats||[]){
   const pts=Number(m.value||0)+Number(m.extra||0),row=el('div','mobile-arc-row');
   const name=el('span','mobile-arc-stat',m.name.replace(' [',' · ').replace(']',''));row.append(name,el('b','',String(pts)));card.append(row);
   const eff=divineEffect(cur,m.name,pts);if(eff)card.append(el('small','mobile-arc-note',eff));
  }
  for(const k of d.subSkills||[]){const row=el('div','mobile-arc-row mobile-arc-skill'),i=el('img');i.alt='';i.src=armIcon(k.icon);row.append(i,el('span','',k.name),el('b','','Lv. +'+k.level));card.append(row)}
  if(d.set?.id&&!sets.has(d.set.id))sets.set(d.set.id,d.set);
  box.append(card);
 }
 if(sets.size){
  box.append(el('h3','mobile-arc-title','Set effects'));
  for(const set of sets.values()){
   const s=el('div','mobile-set'),head=el('div','mobile-set-head');head.append(el('strong','',set.name),el('span','',set.equippedCount+' / '+(set.items?.length||0)+' equipped'));s.append(head);
   for(const b of set.bonuses||[]){const row=el('div','mobile-set-bonus'+(set.equippedCount>=b.degree?' on':''));row.append(el('i','',String(b.degree)),el('span','',(b.descriptions||[]).join(' · ')));s.append(row)}
   const mem=el('div','mobile-set-members');for(const it of set.items||[])mem.append(el('span',it.equipped?'on':'',it.name));s.append(mem);
   box.append(s);
  }
 }
 section.append(box);
}
// Zoom just the board around the two fingertips. At 1x, one finger scrolls the page as usual.
window.XianMobileBoard=(matrix,title)=>{
 const frame=el('div','mobile-board-frame'),tools=el('div','mobile-board-zoom');
 matrix.before(frame);frame.append(matrix);
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 let scale=1,x=0,y=0,gesture=null,dragged=false;
 const control=(label,txt,fn)=>{
  const b=el('button','',txt);b.type='button';b.setAttribute('aria-label',label);b.onclick=fn;tools.append(b);return b;
 };
 const step=z=>apply(z,0,0,(0-x)/scale,(0-y)/scale);
 const minus=control('Zoom out','−',()=>step(scale/1.5));
 const reset=control('Reset board zoom','100%',()=>step(1));
 const plus=control('Zoom in','+',()=>step(scale*1.5));
 tools.prepend(el('small','','Pinch to zoom'));title.after(tools);
 function apply(z,cx,cy,ax,ay){
  scale=clamp(z,1,5);
  const dx=frame.clientWidth*(scale-1)/2,dy=frame.clientHeight*(scale-1)/2;
  x=clamp(cx-ax*scale,-dx,dx);y=clamp(cy-ay*scale,-dy,dy);
  matrix.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+scale+')';
  frame.classList.toggle('zoomed',scale>1);
  reset.textContent=Math.round(scale*100)+'%';minus.disabled=reset.disabled=scale===1;plus.disabled=scale===5;
 }
 function point(t){
  const a=t[0],b=t[1]||a,r=frame.getBoundingClientRect();
  return {x:(a.clientX+b.clientX-r.width)/2-r.left,y:(a.clientY+b.clientY-r.height)/2-r.top,d:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};
 }
 function start(e){
  const t=e.touches;
  if(!t.length){gesture=null;frame.classList.remove('moving');return}
  if(e.type==='touchstart'&&t.length===1)dragged=false;
  if(t.length<2&&scale===1){gesture=null;return}
  if(t.length>1){dragged=true;if(e.cancelable)e.preventDefault()}
  const p=point(t);
  gesture={...p,ax:(p.x-x)/scale,ay:(p.y-y)/scale,z:scale};
 }
 frame.addEventListener('touchstart',start,{passive:false});
 frame.addEventListener('touchmove',e=>{
  if(!gesture)return;
  const p=point(e.touches);
  if(!dragged&&Math.hypot(p.x-gesture.x,p.y-gesture.y)<4)return;
  dragged=true;if(e.cancelable)e.preventDefault();
  frame.classList.add('moving');
  apply(gesture.z*p.d/gesture.d,p.x,p.y,gesture.ax,gesture.ay);
 },{passive:false});
 frame.addEventListener('touchend',start,{passive:false});
 frame.addEventListener('touchcancel',start,{passive:false});
 frame.addEventListener('click',e=>{if(dragged&&e.detail){e.preventDefault();e.stopPropagation()}},true);
 step(1);
};
const BOARD_TIER={Ariel:'orange',Azphel:'purple'};
const BOARD_NOTE={Ariel:'Hard mode dungeons',Azphel:'PvP · Abyss shop'};
const boardTier=name=>BOARD_TIER[name]||'blue';
function dressBoards(page){
 for(const t of $$('#arm-overview-daevanion .arm-tile',page)){const n=$('.arm-name',t)?.textContent.trim();if(!n||t.dataset.tier)continue;t.dataset.tier=boardTier(n);
}
 for(const b of $$('.arm-board-picker button',page)){const n=$('strong',b)?.textContent.trim();if(n&&!b.dataset.tier){b.dataset.tier=boardTier(n);if(BOARD_NOTE[n])b.append(el('em','mobile-board-note',BOARD_NOTE[n]))}}
 const h=$('.arm-board-heading h3',page);if(h&&!h.dataset.tier){const n=h.textContent.replace(/ board$/,'');h.dataset.tier=boardTier(n)}
}
// Overview on the phone: order, names, sorted divine stats and the richer Arcana and Skills.
function tidyCharacterOverview(page){
 for(const b of $$('.arm-divine .arm-stat',page)){const v=Number($('strong',b)?.textContent)||0;const o=String(-v);if(b.style.order!==o)b.style.order=o}
 dressBoards(page);
 const arc=$('#arm-overview-arcana',page);
 if(arc&&!arc.dataset.loading&&!$('.mobile-arcana',arc)){
  arc.dataset.loading='1';
  window.XianArmoryPage.loadout().then(data=>{
   if(data&&arc.isConnected){renderArcana(arc,data);arc.classList.add('mobile-rich')}
  }).finally(()=>{delete arc.dataset.loading});
 }
}
// Banner sheet: one look for the main and the alts. A bottom sheet with Done, the pictures in the
// app plus your own photo, and sliders for zoom, position and photo opacity. Changes show on the
// banner itself while you edit.
function bannerSheetBody(o){
 const box=el('div','mobile-bsheet'),head=el('div','mobile-alt-sheet-head'),done=el('button','mobile-alt-sheet-done','Done');done.type='button';done.onclick=o.done;head.append(el('strong','',o.title),done);
 const strip=el('div','mobile-banner-thumbs'),mark=b=>$$('.mobile-banner-thumb',strip).forEach(x=>x.classList.toggle('active',x===b));
 const tile=(sym,label,run)=>{const b=el('button','mobile-banner-thumb mobile-banner-own');b.type='button';b.append(el('span','',sym),el('small','',label));b.onclick=()=>run(b,mark);strip.append(b)};
 if(o.none)tile('\u00d7','No picture',(b,mark)=>{favorites.clear();o.none(b,mark)});
 const seen=new Set();
 bannerSources((src,label)=>{if(!src||seen.has(src))return;seen.add(src);const b=el('button','mobile-banner-thumb');b.type='button';b.setAttribute('aria-label',label);const i=el('img');i.alt='';i.loading='lazy';i.onerror=()=>b.remove();i.src=src;b.append(i);b.onclick=async()=>{try{await favorites.select(await(await fetch(src)).blob(),null,true);mark(b)}catch{}};strip.append(b)});
 const rows=el('div','mobile-bsheet-sliders');
 const inputs=o.sliders.map(s=>{const row=el('label','mobile-slider'),top=el('span','mobile-slider-top'),out=el('b'),r=el('input');r.type='range';r.min=s.min;r.max=s.max;r.step=s.step;r.value=s.value;
  const show=()=>{out.textContent=s.fmt(Number(r.value))};show();r.oninput=()=>{show();s.set(Number(r.value))};r.sync=v=>{r.value=v;show()};top.append(el('span','',s.label),out);row.append(top,r);rows.append(row);return r});
 const foot=el('div','mobile-bsheet-foot'),reset=el('button','mobile-bsheet-reset','Reset image');reset.type='button';reset.onclick=()=>{if(!o.applyBlob)favorites.clear();o.reset(inputs)};foot.append(reset);
 const photos=el('div');
 const favorites=XianPhotos.tools(photos,o.title,async blob=>{
  if(o.applyBlob)await o.applyBlob(blob);
  else XianPhotos.send(o.input,blob);
 },()=>inputs.map(r=>Number(r.value)),values=>inputs.forEach((r,i)=>{r.value=values[i];r.dispatchEvent(new Event('input'))}));
 let saved=false;done.addEventListener('click',()=>{saved=true;favorites.save()});
 box.cancel=()=>{if(!saved)favorites.cancel()};
 box.append(el('div','mobile-sheet-grip'),head,photos,strip,rows,foot);box.inputs=inputs;return box;
}
const pct=n=>Math.round(n*100)+'%',whole=n=>Math.round(n)+'%';
// Main: the PC's own banner editor still saves the picture and its crop; on the phone it is shown as
// this sheet, and the banner above shows each change straight away.
function bannerGallery(){
 const dlg=$('dialog.hero-image-dialog[open]'),file=dlg&&$('input[type=file][aria-label="Choose character image"]',dlg);
 if(!file||$(':scope>.mobile-bsheet',dlg))return;
 const ranges=$$('input[type=range]',dlg).slice(0,4);if(ranges.length<4)return;
 const action=t=>$$('.editor-dialog-actions button',dlg).find(b=>b.textContent.trim()===t);
 const stageArt=$('.hero-crop-stage .arm-art',dlg),realArt=$('#character>.arm-hero .arm-art')||$('.arm-art:not(.mobile-alt *)');
 const mirror=()=>{const si=stageArt&&$(':scope>img',stageArt);if(!si||!realArt)return;let ri=$(':scope>img',realArt);if(!ri){ri=el('img');ri.alt='';realArt.append(ri)}
  if(ri.getAttribute('src')!==si.getAttribute('src'))ri.src=si.getAttribute('src');ri.style.cssText=si.style.cssText;realArt.style.setProperty('opacity',stageArt.style.getPropertyValue('opacity')||'1','important')};
 const watch=stageArt?new MutationObserver(mirror):null;watch?.observe(stageArt,{subtree:true,childList:true,attributes:true});mirror();
 dlg.classList.add('mobile-hero-sheet');scrollTo({top:0});
 const body=bannerSheetBody({title:'Banner \u00b7 '+(window.XianRoster?.names?.()[0]||'XIAN'),done:()=>action('Apply')?.click(),
  input:file,
  sliders:ranges.map((r,i)=>({label:['Zoom','Horizontal position','Vertical position','Photo opacity'][i],min:r.min,max:r.max,step:r.step,value:r.value,fmt:[pct,whole,whole,pct][i],
   set:v=>{r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}))}})),
  reset:inputs=>{action('Reset image')?.click();ranges.forEach((r,i)=>inputs[i].sync(r.value))}});
 dlg.append(body);
 if(!dlg.dataset.mobileSheet){dlg.dataset.mobileSheet='1';
  grabToClose(dlg,()=>{if(dlg.open)dlg.close()});
  dlg.addEventListener('click',e=>{if(e.target===dlg&&dlg.classList.contains('mobile-hero-sheet')){const r=dlg.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)dlg.close()}});
 }
 dlg.addEventListener('close',()=>{watch?.disconnect();body.cancel();dlg.classList.remove('mobile-hero-sheet');body.remove();window.XianBrandingLive?.branding?.apply?.()},{once:true});
}

let altShown=null;
// Banner per alt: a picture from the app or your own photo, kept on this phone.
const altBannerDb=new Promise((resolve,reject)=>{const r=indexedDB.open('xian-mobile-alt-banners',1);r.onupgradeneeded=()=>r.result.createObjectStore('banners');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
const altBannerUrls=new Map();
async function altBannerGet(n){const d=await altBannerDb;return new Promise((res,rej)=>{const r=d.transaction('banners').objectStore('banners').get(n);r.onsuccess=()=>res(r.result||null);r.onerror=()=>rej(r.error)})}
async function altBannerPut(n,v){const d=await altBannerDb;await new Promise((res,rej)=>{const t=d.transaction('banners','readwrite');if(v)t.objectStore('banners').put(v,n);else t.objectStore('banners').delete(n);t.oncomplete=res;t.onerror=()=>rej(t.error)});altBannerUrls.delete(n)}
async function altBanner(n){
 if(altBannerUrls.has(n))return altBannerUrls.get(n);
 const v=await altBannerGet(n).catch(()=>null);const out=v?.blob instanceof Blob?{url:URL.createObjectURL(v.blob),...altLook(v)}:null;
 altBannerUrls.set(n,out);return out;
}
const altLook=v=>({zoom:Number(v?.zoom??1),x:Number(v?.x??50),y:Number(v?.y??50),opacity:Number(v?.opacity??.72)});
function styleAltArt(im,v){im.style.objectPosition=v.x+'% '+v.y+'%';im.style.transform='scale('+v.zoom+')';im.style.transformOrigin=v.x+'% '+v.y+'%';im.style.opacity=v.opacity}
function paintAltArt(art,n){
 altBanner(n).then(b=>{
  if(!art.isConnected||n!==altShown)return;let im=$(':scope>img',art);
  if(!b){im?.remove();art.classList.remove('has-image');return}
  if(!im){im=el('img');im.alt='';art.append(im)}
  if(im.getAttribute('src')!==b.url)im.src=b.url;styleAltArt(im,b);art.classList.add('has-image');
 });
}
async function shrinkImage(blob){
 try{const bm=await createImageBitmap(blob),scale=Math.min(1,1600/bm.width),c=document.createElement('canvas');c.width=Math.round(bm.width*scale);c.height=Math.round(bm.height*scale);
  c.getContext('2d').drawImage(bm,0,0,c.width,c.height);bm.close?.();const out=await new Promise(r=>c.toBlob(r,'image/webp',.85));return out||blob}catch{return blob}
}
// Banner sources shared by the main banner editor and the alt banner sheet.
function bannerSources(add){
 for(const [src,label] of [['assets/armory/hero.webp','Character art'],['assets/xian-character.jpg','XIAN banner'],['assets/xian-header-faded.png','XIAN header']])add(new URL(src,location.href).href,label);
 for(const i of document.images){const s=(i.currentSrc||i.src||'').replace(/\?.*$/,'');if(!s||/\.svg$/i.test(s)||i.closest('dialog,.mobile-alt-sheet,.mobile-alt-art')||!s.startsWith(location.origin))continue;
  if(i.naturalWidth>=360&&i.naturalWidth/i.naturalHeight>=1.1&&!/\/(atlas|bosses)\/map-|\/maps\//.test(s))add(s,'App picture')}
 bannerPhotos().then(list=>{for(const ph of list)add(absUrl(ph.url),'PC banner photo')});
}
function altBannerSheet(n,onChange){
 $('.mobile-alt-sheet')?.remove();$('.mobile-alt-sheet-shade')?.remove();
 const shade=el('div','mobile-tip-shade mobile-alt-sheet-shade'),sheet=el('div','mobile-alt-sheet');sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label','Banner for '+n);
 const close=()=>{clearTimeout(timer);store();sheet.remove();shade.remove();document.documentElement.classList.remove('mobile-tip-open');document.removeEventListener('keydown',esc)};
 const esc=e=>{if(e.key==='Escape')close()};document.addEventListener('keydown',esc);shade.onclick=close;
 let look=altLook(null),timer=0,dirty=false;
 const art=()=>$('#character .mobile-alt-art'),live=()=>{const im=art()&&$(':scope>img',art());if(im)styleAltArt(im,look)};
 const store=async()=>{if(!dirty)return;dirty=false;const v=await altBannerGet(n).catch(()=>null);if(v?.blob){await altBannerPut(n,{...v,...look}).catch(()=>{});onChange()}};
 const later=()=>{dirty=true;live();clearTimeout(timer);timer=setTimeout(store,300)};
 const save=async(blob,b,mark)=>{b?.classList.add('loading');try{const small=blob?await shrinkImage(blob):null;await altBannerPut(n,small?{blob:small,...look}:null);mark?.(b);onChange()}catch{}finally{b?.classList.remove('loading')}};
 const body=bannerSheetBody({title:'Banner \u00b7 '+n,done:close,
  applyBlob:blob=>save(blob),none:(b,mark)=>save(null,b,mark),
  sliders:[['Zoom',1,3,.01,'zoom',pct],['Horizontal position',0,100,1,'x',whole],['Vertical position',0,100,1,'y',whole],['Photo opacity',0,1,.01,'opacity',pct]]
   .map(([label,min,max,step,key,fmt])=>({label,min,max,step,value:look[key],fmt,set:v=>{look[key]=v;later()}})),
  reset:inputs=>{look=altLook(null);inputs.forEach((r,i)=>r.sync([look.zoom,look.x,look.y,look.opacity][i]));later()}});
 altBannerGet(n).then(v=>{if(v){look=altLook(v);body.inputs.forEach((r,i)=>r.sync([look.zoom,look.x,look.y,look.opacity][i]))}}).catch(()=>{});
 sheet.append(body);grabToClose(sheet,close);
 document.body.append(shade,sheet);document.documentElement.classList.add('mobile-tip-open');
}

// Details panels close with a swipe down that starts on the grab bar at the top (it turns white while
// held). Anywhere else a swipe just scrolls the details.
function grabToClose(panel,close){
 let y0=null,dy=0;
 panel.addEventListener('touchstart',e=>{if(e.touches.length!==1||e.target.closest('input,select,textarea,button'))return;const r=panel.getBoundingClientRect();if(e.touches[0].clientY-r.top>40)return;y0=e.touches[0].clientY;dy=0;panel.classList.add('mobile-grab');panel.style.transition='none'},{passive:true});
 panel.addEventListener('touchmove',e=>{if(y0==null)return;e.preventDefault();dy=Math.max(0,e.touches[0].clientY-y0);panel.style.transform=dy?'translateY('+dy+'px)':''},{passive:false});
 const end=()=>{
  if(y0==null)return;y0=null;panel.classList.remove('mobile-grab');panel.style.transition='transform .16s ease';
  if(dy>60){panel.style.transform='translateY(110%)';setTimeout(()=>{close();panel.style.transition=panel.style.transform=''},160)}
  else{panel.style.transform='';setTimeout(()=>{panel.style.transition=''},170)}
 };
 panel.addEventListener('touchend',end);panel.addEventListener('touchcancel',end);
}
// Keep the main banner mounted for the editor. An alt gets its own, separate image layer.
function characterArt(page,hero){
 const n=page.dataset.armoryCharacter||null;
 const job=$('.arm-meta strong',hero)?.textContent.trim()||window.XianRoster?.member(n)?.job;
 const colour=CLASS_ICON[job]?.[1]||(n?'#4299e1':'#4bb693');
 if(hero.style.getPropertyValue('--job-color')!==colour)hero.style.setProperty('--job-color',colour);
 let art=$('.mobile-alt-art',hero);
 if(!n){art?.remove();return}
 if(art?.dataset.for===n)return;
 art?.remove();art=el('div','mobile-alt-art');art.dataset.for=n;
 hero.append(art);paintAltArt(art,n);
}
// Import the last phone snapshot once, before the first profile check after updating.
function restoreAlt(n){
 try{
  const k='xian-mobile-alt-1/'+n,base='xian-armory-1/alt/'+n+'/';
  const saved=JSON.parse(localStorage.getItem(k)),cur=saved?.cur;
  if(cur?.profile?.characterName!==n||cur.profile.serverId!=1316||localStorage.getItem(base+'profile'))return;
  localStorage.setItem(base+'profile',JSON.stringify(cur));
  for(const [kind,items] of [['board',cur.boards],['item',cur.gear]]){
   for(const x of items){
    const id=kind==='board'?x.id:x.slotPos,data=(kind==='board'?saved.boards:saved.items)?.[id];
    const sig=kind==='board'?String(x.openNodeCount):[x.id,x.enchantLevel||0,x.exceedLevel||0].join('|');
    if(data?._k===sig&&(kind!=='board'||data.nodeList?.length))localStorage.setItem(base+kind+'-'+id,JSON.stringify({item:x,at:cur.at,data}));
   }
  }
  localStorage.removeItem(k);
 }catch{}
}
// Class and level per character: the main from its profile card, alts from their public profile.
const CLASS_ICON={Ranger:['ranger','#4bb693'],Templar:['templar','#81a5ff'],Gladiator:['gladiator','#6ce2f7'],Sorcerer:['sorcerer','#b88dfe'],Chanter:['chanter','#eea638'],Cleric:['cleric','#e9d165'],Assassin:['assassin','#90e386'],Spiritmaster:['elementalist','#d367d3'],Brawler:['fighter','#e85a66']};
function classIcon(job){const b=el('span','rr-class');b.setAttribute('role','img');b.setAttribute('aria-label',job||'Character');const c=CLASS_ICON[job];if(!c)b.style.maskImage='url(assets/menu/user-round.svg)';
 if(c){b.style.setProperty('--job-color',c[1]);b.style.maskImage=b.style.webkitMaskImage='url(assets/armory/combat-'+c[0]+'.webp)'}return b}
const altProfiles=new Map();let altFetch=null;
function charInfo(n,page,roster){
 const shown=window.XianArmoryPage?.currentProfile();
 if(shown?.characterName===n)altProfiles.set(n,shown);
 const p=altProfiles.get(n)||roster.read('profile/'+n,null)?.profile,m=roster.member(n);
 return {job:p?.className||m?.job||(n===roster.main?'Ranger':''),level:p?.characterLevel??m?.level};
}
// Look up the alts once per visit so the list shows the right class and level.
function prefetchAlts(roster,done){
 if(altFetch)return;
 altFetch=(async()=>{
  for(const n of roster.names().filter(x=>x!==roster.main)){
   restoreAlt(n);
   try{const d=await window.XianArmoryPage.prefetch(n);if(d?.profile?.characterName===n)altProfiles.set(n,d.profile)}catch{}
  }
  done();
 })().finally(()=>setTimeout(()=>{altFetch=null},900000));
}

/* Character picker on the Character page: main and alts with class icon and level. Picking an
   alt opens that character's public profile on the same page; picking the main goes back. */
function characterPicker(page,top,nav){
 const roster=window.XianRoster;if(!roster)return;
 page.classList.remove('mobile-alt-view');
 if(altShown&&!roster.names().includes(altShown)){altShown=null;window.XianArmoryPage.setCharacter(null)}
 const current=altShown||roster.main;
 const info=n=>charInfo(n,page,roster);
 prefetchAlts(roster,()=>{const p=$('.mobile-char-pick',top);if(p)p.dataset.sig='';tidy()});
 let pick=$('.mobile-char-pick',top);
 if(!pick){
  pick=el('button','mobile-char-pick');pick.type='button';pick.setAttribute('aria-haspopup','menu');pick.setAttribute('aria-expanded','false');
  top.prepend(pick);
  const close=()=>{$('.mobile-char-menu',top)?.remove();pick.setAttribute('aria-expanded','false')};
  pick.onclick=()=>{
   if($('.mobile-char-menu',top)){close();return}
   const menu=el('div','mobile-char-menu');menu.setAttribute('role','menu');
   const now=pick.dataset.name;
   for(const n of roster.names()){
    const item=el('button','mobile-char-item');item.type='button';item.setAttribute('role','menuitemradio');item.setAttribute('aria-checked',String(n===now));
    const i=info(n);item.append(classIcon(i.job),el('span','mobile-char-name',n),el('small','',i.level?'Lv. '+i.level:''));
    if(n===roster.main)item.append(el('em','mobile-char-main','Main'));
    item.onclick=()=>{close();choose(n)};menu.append(item);
   }
   top.append(menu);
  };
  const choose=n=>{
   altShown=n===roster.main?null:n;
   if(altShown)restoreAlt(altShown);
   window.XianArmoryPage.setCharacter(altShown);
   const when=$('.mobile-arm-when',top);if(when)when.dataset.text='';
   scrollTo(0,0);tidy();
  };
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.mobile-char-pick,.mobile-char-menu'))close()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
 }
 const ci=info(current),sig=current+'|'+(ci.level||'')+'|'+(ci.job||'');
 if(pick.dataset.sig!==sig){
  pick.dataset.sig=sig;pick.dataset.name=current;
  const chev=el('span','mobile-char-chev');chev.setAttribute('aria-hidden','true');
  pick.replaceChildren(classIcon(ci.job),el('span','mobile-char-name',current),el('small','',ci.level?'Lv. '+ci.level:''),chev);
  pick.setAttribute('aria-label','Character: '+current);
 }
}

let charTipWatch=null;
// Details panel lines that are one sentence ("Attack increase +13.7%"): the value at the end turns blue.
function tipNumbers(){
 for(const s of document.querySelectorAll(':is(#xian-armory-detail,.mobile-alt-tip) .arm-tip-line>span:only-child')){
  if(s.children.length)continue;const m=/^(.*\S\s)([+\-\u2212]?\d[\d.,]*%?)$/.exec(s.textContent);if(!m)continue;
  s.replaceChildren(m[1],el('span','mobile-tip-num',m[2]));
 }
}
// One blue line under the Character tabs that slides to the chosen tab. The first tab's line starts at the very left.
function armTabLine(nav){
 let line=nav.querySelector(':scope>.mobile-arm-line');
 if(!line){
  line=el('span','mobile-arm-line');line.setAttribute('aria-hidden','true');nav.append(line);
  nav.addEventListener('click',()=>setTimeout(()=>armTabLine(nav)));
  nav.addEventListener('arm-order',()=>{
   armTabLine(nav);
   const active=nav.querySelector('button[aria-pressed=true]');
   if(active&&active.offsetWidth){
    if(active.offsetLeft<nav.scrollLeft)nav.scrollLeft=active.offsetLeft;
    else if(active.offsetLeft+active.offsetWidth>nav.scrollLeft+nav.clientWidth)nav.scrollLeft=active.offsetLeft+active.offsetWidth-nav.clientWidth;
   }
  });
  window.addEventListener('resize',()=>{line.dataset.ready='';armTabLine(nav)});
 }
 const tabs=[...nav.querySelectorAll(':scope>button:not(.mobile-hidden-tab)')],cur=tabs.find(b=>b.getAttribute('aria-pressed')==='true');
 if(!cur||!cur.offsetWidth){line.style.opacity='0';line.dataset.ready='';return}
 const first=cur===tabs[0],x=first?0:cur.offsetLeft+12,w=first?cur.offsetWidth-12:cur.offsetWidth-24;
 const fresh=!line.dataset.ready;line.dataset.ready='1';
 if(fresh)line.style.transition='none';
 line.style.width=w+'px';line.style.transform='translateX('+x+'px)';line.style.opacity='1';
 if(fresh)requestAnimationFrame(()=>requestAnimationFrame(()=>{line.style.transition=''}));
}
function setupCharacter(){
 const page=$('#character');if(!page)return;
 const hero=$(':scope>.arm-hero',page)||$('.arm-hero:not(.mobile-alt *)',page),nav=$('.arm-tablist',page),actions=$('.arm-tab-actions',page);
 if(!hero||!nav)return;
 for(const b of nav.querySelectorAll(':scope>button'))if(b.textContent.trim()==='Alts')b.classList.add('mobile-hidden-tab');
 let top=$('.mobile-arm-top',page);
 if(!top){
  top=document.createElement('div');top.className='mobile-arm-top';
  top.addEventListener('click',e=>{
   const n=altShown;if(!n||!e.target.closest('[aria-label="Edit banner"]'))return;
   e.stopPropagation();
   altBannerSheet(n,()=>{const art=$('.mobile-alt-art',hero);if(art&&n===altShown)paintAltArt(art,n)});
  },true);
  const when=document.createElement('span');when.className='mobile-arm-when';top.append(when);
  if(!page.dataset.mobileRanks){page.dataset.mobileRanks='1';page.addEventListener('click',e=>{const m=e.target.closest('#character .arm-metric');if(m&&!e.target.closest('.arm-rank'))page.classList.toggle('mobile-show-ranks')})}
 }
 if(top.nextElementSibling!==hero)hero.before(top);
 if(actions&&actions.parentElement!==top)top.append(actions);
 // Numbers like in game: Combat Power as 263.4K, Item Level with its helmet icon.
 for(const m of hero.querySelectorAll('.arm-metric')){
  const label=$('small',m)?.textContent.trim().toLowerCase(),v=$('strong',m);if(!v)continue;
  const text=[...v.childNodes].find(n=>n.nodeType===3&&/\d/.test(n.nodeValue));
  if(label==='combat power'&&text&&/^[\d,.\s]+$/.test(text.nodeValue)){
   const n=Number(text.nodeValue.replace(/[^\d]/g,''));
   if(n>=10000){const k=(n/1000).toFixed(1).replace(/\.0$/,'')+'K';v.title=text.nodeValue.trim();text.nodeValue=k}
  }
  if(label==='item level'&&!v.querySelector('img')){const i=document.createElement('img');i.src='assets/armory/level.webp';i.alt='';i.className='mobile-il-icon';v.prepend(i)}
 }
 const status=$('.arm-status',hero),when=$('.mobile-arm-when',top);
 if(!status&&when.childElementCount){when.replaceChildren();when.dataset.text=''}
 if(status&&when.dataset.text!==status.textContent){when.dataset.text=status.textContent;const parts=status.textContent.split(' · ');when.replaceChildren(el('small','',parts[0]),el('span','',parts.slice(1).join(' · ')));when.title=status.title||''}
 characterPicker(page,top,nav);characterArt(page,hero);armTabLine(nav);
 // Keep the chosen tab in view when it changes.
 const cur=nav.querySelector('[aria-pressed="true"]');if(cur&&nav.dataset.mobileShown!==cur.textContent){nav.dataset.mobileShown=cur.textContent;const l=cur.offsetLeft-12;if(l<nav.scrollLeft||cur.offsetLeft+cur.offsetWidth>nav.scrollLeft+nav.clientWidth)nav.scrollTo({left:l,behavior:'smooth'})}
 tidyCharacterOverview(page);bannerGallery();tipNumbers();
 // Details panel: dim the page behind it and keep the page from scrolling under your finger.
 const tip=document.getElementById('xian-armory-detail');
 if(tip&&charTipWatch!==tip){
  charTipWatch=tip;
  const shade=document.createElement('div');shade.className='mobile-tip-shade';shade.hidden=true;document.body.append(shade);
  const sync=()=>{const open=!tip.hidden;shade.hidden=!open;document.documentElement.classList.toggle('mobile-tip-open',open)};
  new MutationObserver(sync).observe(tip,{attributes:true,attributeFilter:['hidden']});sync();
  // On a touch screen the details stay open while you scroll them: the PC hover rules (close when the
  // pointer leaves the item or the panel) would otherwise close them as soon as scrolling starts.
  tip.onpointerleave=null;
  document.addEventListener('pointerleave',e=>{if(e.pointerType!=='mouse'&&(e.target===tip||e.target.closest?.('#character')))e.stopPropagation()},true);
  document.addEventListener('blur',e=>{if(!tip.hidden&&(e.target===tip||e.target.getAttribute?.('aria-describedby')===tip.id))e.stopPropagation()},true);
  grabToClose(tip,()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})));
 }
}

/* Run after the shared pages render, and again when they change. */
const tidy=later(()=>{compactLayouts();clockDividers();setupHomeEditor();tidySettings();addTimerSwitches();mountHomeTimers();relabelBossStates();tidyChecklist();tidyNews();setupChecklistResets();setupGuides();setupMapTouch();setupAsk();setupCharacter()});
new MutationObserver(tidy).observe(document.body,{childList:true,subtree:true,characterData:true});
addEventListener('hashchange',tidy);tidy();
// Loading screen: the phone pages count as ready once Home has its Edit button and timer lists.
{const check=()=>{if($('#overview .mobile-home-edit')&&document.querySelectorAll('#overview .mobile-home-timers .mobile-timer-row').length){window.XianSplash?.step('pages');return}setTimeout(check,150)};check()}
refreshBossFeed();setInterval(refreshBossFeed,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshBossFeed()});
})();
