/* XIAN Companion phone shell: bottom tabs, More sheet, update check and notifications.
   Runs after desktop-dashboard.js has built the shared app pages. */
(()=>{'use strict';
const cfg=window.XIAN_MOBILE||{};
const cap=window.Capacitor,plugins=cap?.Plugins||{},native=!!cap?.isNativePlatform?.();
const nav=document.querySelector('.sidebar .nav');if(!nav)return;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
// A part of Character has no address of its own: open the page, then its tab.
const armTabs=()=>[...document.querySelectorAll('#character .arm-tablist [data-arm-tab]')].filter(b=>!['Overview','Alts'].includes(b.dataset.armTab));
const armTab=id=>armTabs().find(b=>'tab:'+b.dataset.armTab===id);
const go=hash=>{if(hash.startsWith('tab:')){go('character');setTimeout(()=>{armTab(hash)?.click();markActive()});return}if(location.hash==='#'+hash)window.dispatchEvent(new HashChangeEvent('hashchange'));else location.hash=hash};

// Pages that need the Windows reader or a desktop window are left out on the phone.
const desktopOnly=new Set(['app-sync']);
for(const id of desktopOnly)document.querySelectorAll(`.sidebar a[href="#${id}"]`).forEach(a=>a.dataset.mobileHidden='true');
for(const id of ['app-connection-menu'])document.getElementById(id)?.setAttribute('data-mobile-hidden','true');
document.querySelectorAll('.desktop-native-button').forEach(b=>b.dataset.mobileHidden='true');
if(desktopOnly.has(location.hash.slice(1)))go('overview');

// Bottom tab bar: four pages the owner picks in Edit menu (More always stays last).
// Saved on this phone as [{id,label}]; labels are short so they fit under the icon.
const TABS_KEY='xian.mobile.tabs.v1',TAB_LABEL_MAX=10;
const builtIn=[
 {id:'overview',name:'Home',icon:'url("assets/menu/house.svg")'},
 {id:'event-timers',name:'Timers',icon:'url("assets/menu/calendar-clock.svg")'},
 {id:'checklist',name:'Checklist',icon:'url("assets/menu/list-checks.svg")'},
 {id:'guides',name:'Guides',icon:'url("assets/menu/guides.svg")'},
];
const DEFAULT_TABS=builtIn.map(p=>({id:p.id,label:p.name}));
const armOpen=()=>armTabs().find(b=>b.getAttribute('aria-pressed')==='true'||b.getAttribute('aria-current')==='page'||b.classList.contains('active'))?.dataset.armTab;
const matcher=id=>id.startsWith('tab:')?h=>h==='character'&&'tab:'+armOpen()===id:id==='character'?h=>h==='character'&&!tabs.some(t=>t.id==='tab:'+armOpen()):id==='overview'?h=>h===''||h==='overview':id==='event-timers'?h=>['event-timers','desktop-events'].includes(h):h=>h===id;
// Every page the phone can open: the four built-ins plus the visible sidebar pages.
function pageList(){
 const out=builtIn.map(p=>({...p})),seen=new Set(out.map(p=>p.id).concat('desktop-events'));
 for(const a of nav.querySelectorAll(':scope>a')){const id=a.hash.slice(1);if(!id||seen.has(id)||!visible(a))continue;seen.add(id);out.push({id,name:linkLabel(a),icon:linkIcon(a)})}
 // Parts of Character can have a tab of their own as well.
 for(const b of armTabs())out.push({id:'tab:'+b.dataset.armTab,name:b.dataset.armTab,icon:b.querySelector('.arm-tab-icon')?.style.maskImage||'',group:'Character'});
 return out;
}
const shortLabel=name=>name.length<=TAB_LABEL_MAX?name:(name.split(/[\s·:-]+/)[0]||name).slice(0,TAB_LABEL_MAX);
function readTabs(){
 try{const v=JSON.parse(localStorage.getItem(TABS_KEY));if(Array.isArray(v)&&v.length===4&&v.every(t=>t&&typeof t.id==='string'))return v.map(t=>({id:t.id,label:t.id==='progress'&&t.label==='Progress'?'Calculator':String(t.label||'').slice(0,TAB_LABEL_MAX)}))}catch{}
 return DEFAULT_TABS.map(t=>({...t}));
}
let tabs=[];
const bar=el('nav','mobile-tabbar');bar.setAttribute('aria-label','Main');
const tabButton=(label,icon,onClick)=>{const b=el('button','mobile-tab');b.type='button';let i;
 if(icon instanceof Element){i=el('span','mobile-tab-svg');i.append(icon.cloneNode(true))}else{i=el('span','mobile-tab-icon');i.style.setProperty('--icon',icon||'url("assets/menu/layers.svg")')}
 b.append(i,el('span','mobile-tab-label',label));b.onclick=onClick;bar.append(b);return b};
let moreButton;
function buildBar(){
 bar.replaceChildren();const pages=new Map(pageList().map(p=>[p.id,p]));
 tabs=readTabs().map(t=>{const p=pages.get(t.id)||builtIn.find(b=>b.id===t.id);return p?{id:t.id,label:t.label||shortLabel(p.name),icon:p.icon,match:matcher(t.id)}:null}).filter(Boolean);
 for(const t of tabs)t.button=tabButton(t.label,t.icon,()=>{closeSheet();go(t.id)});
 moreButton=tabButton('More','url("assets/menu/layers.svg")',()=>sheet.hidden?openSheet():closeSheet());
 markActive();updateNewsBadges();
}
document.body.append(bar);
function markActive(){
 const h=location.hash.slice(1);let any=false;
 // While the More sheet is open only More is lit, and it turns into Close; the current page is marked in the sheet.
 const open=!sheet.hidden;
 for(const t of tabs){const on=t.match(h);any||=on;t.button.classList.toggle('active',on&&!open);t.button.toggleAttribute('aria-current',on)}
 moreButton.classList.toggle('active',!any||open);moreButton.classList.toggle('mobile-more-open',open);
 const ml=moreButton.querySelector('.mobile-tab-label');if(ml)ml.textContent=open?'Close':'More';
 for(const r of sheet.querySelectorAll('.mobile-sheet-row[data-page]'))r.classList.toggle('current',matcher(r.dataset.page)(h));
 slideIndicator();
}
// One blue line that slides to the active tab.
let indicator;
function slideIndicator(){
 if(!indicator||!indicator.isConnected){indicator=el('span','mobile-tab-indicator');indicator.setAttribute('aria-hidden','true');bar.append(indicator)}
 const on=bar.querySelector('.mobile-tab.active');
 if(!on){indicator.style.opacity='0';return}
 const w=on.offsetWidth*.4,x=on.offsetLeft+(on.offsetWidth-w)/2;
 const first=!indicator.dataset.ready;indicator.dataset.ready='1';
 if(first)indicator.style.transition='none';
 indicator.style.width=w+'px';indicator.style.transform='translateX('+x+'px)';indicator.style.opacity='1';
 if(first)requestAnimationFrame(()=>{indicator.style.transition=''});
}
window.addEventListener('resize',()=>{if(indicator)indicator.dataset.ready='';slideIndicator()});
window.addEventListener('hashchange',()=>setTimeout(markActive));
document.addEventListener('click',e=>{if(e.target.closest?.('#character .arm-tablist'))setTimeout(markActive)});

// More sheet: every remaining page, in the order of the user's Edit Menu settings
// (the editor reorders and hides the sidebar links themselves).
const backdrop=el('div','mobile-sheet-backdrop');backdrop.hidden=true;
const sheet=el('section','mobile-sheet');sheet.hidden=true;sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label','More pages');
document.body.append(backdrop,sheet);

const visible=a=>a.dataset.mobileHidden!=='true'&&!a.hidden&&getComputedStyle(a).display!=='none';
function row(label,icon,onClick,extra){
 const b=el('button','mobile-sheet-row');b.type='button';
 let i;if(icon instanceof Element){i=el('span','mobile-sheet-svg');i.append(icon)}else{i=el('span','mobile-tab-icon');if(icon)i.style.setProperty('--icon',icon)}
 b.append(i,el('span','',label));if(extra)b.append(el('small','',extra));b.onclick=onClick;return b}
const linkLabel=a=>a.hash==='#progress'?'Calculator':(a.querySelector('.app-menu-label')||[...a.children].find(c=>c.tagName==='SPAN'&&!c.classList.contains('nav-ico')&&!c.hidden)||a).textContent.trim();
const linkIcon=a=>{if(a.hash==='#progress')return 'url("calculator.svg")';const ico=a.querySelector('.nav-ico');return ico?.style.getPropertyValue('--menu-icon')||ico?.querySelector('svg')?.cloneNode(true)||''};
// Pages in the More sheet, in the order the user chose in Edit menu (new pages go last).
const MORE_ORDER_KEY='xian.mobile.more.order.v1';
const readMoreOrder=()=>{try{const v=JSON.parse(localStorage.getItem(MORE_ORDER_KEY)||'[]');return Array.isArray(v)?v.filter(x=>typeof x==='string'):[]}catch{return []}};
const MORE_HIDDEN_KEY='xian.mobile.more.hidden.v1';
const readMoreHidden=()=>{try{const v=JSON.parse(localStorage.getItem(MORE_HIDDEN_KEY)||'[]');return new Set(Array.isArray(v)?v:[])}catch{return new Set()}};
function morePages(all){
 const tabIds=new Set(tabs.map(t=>t.id).concat('desktop-events'));
 const links=[...nav.querySelectorAll(':scope>a')].filter(a=>{const id=a.hash.slice(1);return id&&!tabIds.has(id)&&visible(a)});
 const order=readMoreOrder(),rank=id=>{const i=order.indexOf(id);return i<0?order.length+links.findIndex(a=>a.hash.slice(1)===id):i};
 const hidden=readMoreHidden();
 return links.map(a=>({id:a.hash.slice(1),link:a,hidden:hidden.has(a.hash.slice(1))})).filter(p=>all||!p.hidden).sort((x,y)=>rank(x.id)-rank(y.id));
}
// Top of More: the XIAN logo with the app name, and the main character's class, name and level.
function sheetBrand(){
 const box=el('div','mobile-sheet-brand'),img=el('img','mobile-sheet-logo');img.src='xian-logo-circle.webp';img.alt='';
 const text=el('div','mobile-sheet-brand-text');text.append(el('strong','','XIAN Companion'));
 const roster=window.XianRoster,main=roster?.names?.()[0]||'XIAN';
 const meta=window.XianArmoryPage?.character()?null:document.querySelector('#character>.arm-hero .arm-meta');
 let saved=null;try{saved=JSON.parse(localStorage.getItem('xian-armory-1/profile')||'null')?.profile}catch{}
 if(saved?.characterName!==main)saved=null;
 const job=saved?.className||roster?.member?.(main)?.job||roster?.read?.('profile/'+main,null)?.profile?.className||meta?.querySelector('strong')?.textContent.trim()||'Ranger';
 const level=saved?.characterLevel??roster?.member?.(main)?.level??roster?.read?.('profile/'+main,null)?.profile?.characterLevel??(meta?.textContent.match(/Lv\.\s*(\d+)/)||[])[1];
 const who=el('span','mobile-sheet-char'),icon=el('span','mobile-sheet-class');icon.setAttribute('role','img');icon.setAttribute('aria-label',job);
 const CLASS={Ranger:['ranger','#4bb693'],Templar:['templar','#81a5ff'],Gladiator:['gladiator','#6ce2f7'],Sorcerer:['sorcerer','#b88dfe'],Chanter:['chanter','#eea638'],Cleric:['cleric','#e9d165'],Assassin:['assassin','#90e386'],Spiritmaster:['elementalist','#d367d3']}[job];
 if(CLASS){icon.style.maskImage=icon.style.webkitMaskImage='url(assets/armory/combat-'+CLASS[0]+'.webp)';icon.style.background=CLASS[1]}else icon.hidden=true;
 who.append(icon,el('b','',main));if(level!=null)who.append(el('small','','Lv. '+level));
 text.append(who);box.append(img,text);return box;
}
function renderSheet(){
 sheet.replaceChildren(el('div','mobile-sheet-grip'),sheetBrand());
 const list=el('div','mobile-sheet-list');
 for(const {id,link:a} of morePages()){
  const r=row(linkLabel(a),linkIcon(a),()=>{closeSheet();go(id)});r.dataset.page=id;list.append(r);
 }
 const settings=document.getElementById('openSettings');
 const bottom=el('div','mobile-sheet-list mobile-sheet-phone');
 if(settings&&visible(settings))bottom.append(row('Settings','url("assets/menu/settings.svg")',()=>{closeSheet();settings.click()}));
 const pencil=document.createElementNS('http://www.w3.org/2000/svg','svg');
 pencil.setAttribute('viewBox','0 0 24 24');pencil.setAttribute('aria-hidden','true');
 pencil.innerHTML='<path d="M13 6 18 11M4 20l5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>';
 bottom.append(row('Edit',pencil,()=>{closeSheet();window.XianMobile.editPage()}));
 bottom.append(row('Changelog','url("assets/menu/layers.svg")',()=>{closeSheet();window.XianOpenChangelog()}));
 bottom.append(row('Check for updates','url("assets/menu/activity.svg")',()=>{closeSheet();checkForUpdate(true)},'V'+cfg.appVersion));
 sheet.append(list,bottom);
}
// Two small previews of the app: the choice shows at once behind the dialog.
function themePicker(){
 const group=el('div','mobile-themes');group.setAttribute('role','radiogroup');group.setAttribute('aria-label','Theme');
 const tiles=[['dark','Xian Dark',false],['eclipse','Eclipse',true]].map(([id,name,on])=>{
  const b=el('button','mobile-theme');b.type='button';b.dataset.theme=id;b.setAttribute('role','radio');
  const art=el('span','mobile-theme-art');art.setAttribute('aria-hidden','true');art.append(el('i'),el('i'),el('i'));
  b.append(art,el('span','mobile-theme-name',name));
  b.onclick=()=>{window.XianPhoneTheme.set(on);mark()};
  b.onkeydown=e=>{if(!/^Arrow/.test(e.key))return;e.preventDefault();const other=tiles.find(t=>t!==b);other.click();other.focus()};
  group.append(b);return b;
 });
 const mark=()=>tiles.forEach((t,i)=>{const on=window.XianPhoneTheme.eclipse===!!i;t.setAttribute('aria-checked',String(on));t.tabIndex=on?0:-1});
 mark();return group;
}
// Settings dialog: a "Phone" block at the top with the phone's own layout tools and alerts.
function phoneSettings(){
 const dlg=document.getElementById('hubSettingsDialog'),grid=dlg?.querySelector('.hub-settings-grid');if(!grid)return;
 let box=grid.querySelector(':scope>.mobile-settings-panel');
 if(!box){box=el('section','settings-panel mobile-settings-panel');grid.prepend(box)}
 const close=()=>dlg.open&&dlg.close();
 const item=(label,hint,icon,run)=>{const b=row(label,icon,()=>{close();run()},hint);b.classList.add('mobile-settings-row');return b};
 const alerts=el('label','mobile-sheet-row mobile-settings-row mobile-settings-switch');
 const ai=el('span','mobile-tab-icon');ai.style.setProperty('--icon','url("assets/menu/activity.svg")');
 const sw=el('input');sw.type='checkbox';sw.className='app-switch';sw.checked=newsAlertsOn();sw.setAttribute('aria-label','News alerts');
 sw.onchange=async()=>{if(sw.checked===newsAlertsOn())return;await toggleNewsAlerts();sw.checked=newsAlertsOn()};
 const txt=el('span','mobile-settings-text');txt.append(el('span','','News alerts'),el('small','','Official events, patch notes and announcements'));
 alerts.append(ai,txt,sw);
 box.replaceChildren(
  el('h3','mobile-settings-title','Appearance'),themePicker(),
  el('h3','mobile-settings-title','Phone'),
  item('Edit Home','Order, size, banner','url("assets/menu/settings.svg")',()=>window.XianMobileEditHome?.()),
  item('Edit menu','Bottom tabs and names','url("assets/menu/layers.svg")',openMenuEditor),
  alerts,
  item('Test news alert','Red dots + push','url("assets/menu/calendar-clock.svg")',testNewsAlert),
  item('Test notification','Kashapa · in 5 sec','url("assets/menu/calendar-clock.svg")',testNotification));
}
{const dlg=document.getElementById('hubSettingsDialog');if(dlg)new MutationObserver(()=>{if(dlg.open)phoneSettings()}).observe(dlg,{attributes:true,attributeFilter:['open']})}
function openSheet(){
 document.querySelector('.mobile-layout-editor')?.dispatchEvent(new Event('mobile-close'));
 renderSheet();updateNewsBadges();sheet.hidden=backdrop.hidden=false;requestAnimationFrame(()=>sheet.classList.add('open'));markActive();
}
function closeSheet(){if(sheet.hidden)return;sheet.classList.remove('open');sheet.hidden=backdrop.hidden=true;markActive()}
backdrop.addEventListener('click',closeSheet);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeSheet();closeDialog()}});

// Small message dialog shared by updates and notification feedback.
let dialog=null;
function closeDialog(){dialog?.remove();dialog=null}
function showDialog(title,body,actions=[]){
 closeDialog();
 const back=el('div','mobile-dialog-backdrop'),box=el('div','mobile-dialog');box.setAttribute('role','alertdialog');
 back.addEventListener('click',e=>{if(e.target===back)closeDialog()});
 box.append(el('h2','',title));
 const text=el('div','mobile-dialog-body');for(const p of String(body).split(/\n{2,}/).slice(0,6))text.append(el('p','',p));box.append(text);
 const row=el('div','mobile-dialog-actions');
 for(const a of actions.concat({label:actions.length?'Later':'OK'})){const b=el('button',a.primary?'btn primary':'btn',a.label);b.type='button';b.onclick=()=>{closeDialog();a.run?.()};row.append(b)}
 box.append(row);back.append(box);document.body.append(back);dialog=back;
}

// Live updates: the app downloads only changed pages from the public update channel
// (LiveUpdate.java) and uses them after a restart. A new APK is only needed for phone
// features; the manifest's "apk" block then offers the download.
const live=plugins.XianLive;
const APK_URL=/^https:\/\/github\.com\/xiankc\/xian-companion-updates\/releases\/download\//;
async function appBuild(){try{return Number((await plugins.App?.getInfo())?.build)||0}catch{return 0}}
// Checked when the app opens, when it comes back from the background and every 10 minutes
// while it is on screen. A downloaded update keeps asking for a restart each time the app comes
// back, until the new pages run; a new APK is offered once per app session.
let updating=false,lastAuto=0,offeredApk='',readyShownAt='';
const typing=()=>{const a=document.activeElement;return !!a&&(a.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))};
async function checkForUpdate(manual,reason){
 if(updating)return;
 if(!manual){
  if(Date.now()-lastAuto<(reason==='resume'?10e3:60e3))return;
  if(typing()||dialog){setTimeout(()=>checkForUpdate(false,'later'),30e3);return}
 }
 if(!live){if(manual)showDialog('Updates','Updates work in the Android app.');return}
 updating=true;lastAuto=Date.now();
 try{
  const r=await live.update({});
  const st=await live.status?.().catch(()=>null);
  const staged=String(st?.liveVersion||''),running=String(cfg.webVersion||'');
  const ready=r.updated||(staged&&running&&staged>running);
  const apk=r.apk&&APK_URL.test(r.apk.url||'')&&Number(r.apk.versionCode)>await appBuild()?r.apk:null;
  if(ready){
   // While the app stays open, ask once per downloaded version; coming back from the background asks again.
   if(manual||reason!=='timer'||readyShownAt!==staged){readyShownAt=staged;showDialog('New update available','New pages for XIAN Companion are downloaded. Restart to use them.',[{label:'Restart now',primary:true,run:()=>location.reload()}])}
  }
  else if(apk||r.needsApk){const id=String(apk?.versionCode||'needs');if(manual||offeredApk!==id){offeredApk=id;showDialog('New app version',(apk?.notes||'This update needs a new app install.')+'\n\nYour data stays on the phone.',apk?[{label:'Download',primary:true,run:()=>openExternal(apk.url)}]:[])}}
  else if(manual)showDialog('Up to date','You have the newest version of XIAN Companion.');
 }catch(e){if(manual)showDialog('Update check failed','Could not reach the update channel. Check your internet connection and try again.')}
 finally{updating=false}
}
// A start that reaches this point is healthy: keep the downloaded pages.
setTimeout(()=>live?.confirm?.().catch?.(()=>{}),5000);
function openExternal(url){if(plugins.Browser?.open)plugins.Browser.open({url});else window.open(url,'_blank')}

// Local notifications. A boss portrait is shown as the large icon (res/drawable/boss_kashapa).
const LN=plugins.LocalNotifications;
async function ensureNotifications(){
 if(!LN)return false;
 let p=await LN.checkPermissions();if(p.display!=='granted')p=await LN.requestPermissions();
 if(p.display!=='granted')return false;
 await LN.createChannel?.({id:'boss-timers',name:'Boss & event timers',description:'Field boss, event and Shugo Festival reminders',importance:5,visibility:1,vibration:true,lights:true,lightColor:'#4299e1'});
 await LN.createChannel?.({id:'aion-news',name:'AION 2 news',description:'New patch notes, maintenance and events',importance:4,visibility:1});
 return true;
}
async function testNotification(){
 if(!native||!LN){showDialog('Notifications','Notifications work in the Android app.');return}
 try{
  if(!await ensureNotifications()){showDialog('Notifications are off','Allow notifications for XIAN Companion in Android settings to get boss and event reminders.');return}
  let exact=true;try{exact=(await LN.checkExactNotificationSetting?.())?.exact_alarm!=='denied'}catch{}
  await LN.schedule({notifications:[{id:9001,channelId:'boss-timers',title:'Soul Ruler Kashapa',body:'Test reminder: this is how a field boss alert looks.',largeIcon:'boss_kashapa',smallIcon:'ic_stat_xian',iconColor:'#4299e1',schedule:{at:new Date(Date.now()+5000),allowWhileIdle:true}}]});
  showDialog('Test notification set','You will get a Kashapa reminder in about 5 seconds. You can close the app to see it in the notification bar.'+(exact?'':'\n\nExact alarms are off, so Android may deliver timers a little late.'),exact?[]:[{label:'Allow exact alarms',primary:true,run:()=>LN.changeExactNotificationSetting?.()}]);
 }catch(e){showDialog('Notification failed',String(e?.message||e))}
}
// Edit menu: pick the four bottom tabs, their order and a short name.
function openMenuEditor(){
 if(document.querySelector('.mobile-menu-editor'))return;
 const back=el('div','mobile-sheet-backdrop mobile-menu-editor'),box=el('section','mobile-home-sheet mobile-menu-sheet');box.setAttribute('role','dialog');box.setAttribute('aria-label','Edit menu');
 const head=el('div','mobile-home-sheet-head');head.append(el('div','mobile-sheet-grip'),el('h2','','Edit menu'),el('p','mobile-home-hint','Choose the four pages in the bottom menu and give each a short name (up to '+TAB_LABEL_MAX+' characters). More always stays last.'));
 const list=el('div','mobile-home-list mobile-menu-list');
 // Two parts: the four bottom tabs, and the order of the pages in More.
 const seg=el('div','mobile-seg');seg.setAttribute('role','tablist');let part='bar';
 const segBtn=(id,label)=>{const b=el('button','mobile-seg-btn',label);b.type='button';b.setAttribute('role','tab');b.onclick=()=>{part=id;for(const x of seg.children)x.setAttribute('aria-selected',String(x===b));hint.textContent=id==='bar'?barHint:moreHint;draw()};seg.append(b);return b};
 const hint=head.querySelector('.mobile-home-hint'),barHint=hint.textContent,moreHint='Put the pages in the More menu in the order you like, and tap the eye to hide one. Settings, Edit and Check for updates stay at the bottom.';
 segBtn('bar','Bottom menu').setAttribute('aria-selected','true');segBtn('more','More menu').setAttribute('aria-selected','false');
 head.append(seg);
 const foot=el('div','mobile-home-foot'),reset=el('button','mobile-text-button mobile-home-reset','Reset menu'),done=el('button','mobile-done','Done');reset.type=done.type='button';foot.append(reset,done);
 box.append(head,list,foot);document.body.append(back,box);
 const drawMore=()=>{
  const items=morePages(true),top=list.scrollTop;list.replaceChildren();
  items.forEach((p,i)=>{
   const card=el('div','mobile-more-order-row');
   const ic=linkIcon(p.link);let icon;if(ic instanceof Element){icon=el('span','mobile-sheet-svg');icon.append(ic)}else{icon=el('span','mobile-tab-icon');if(ic)icon.style.setProperty('--icon',ic)}
   const up=el('button','mobile-arrow','↑'),down=el('button','mobile-arrow','↓');up.type=down.type='button';const target=d=>{let j=i+d;while(items[j]?.hidden&&!p.hidden)j+=d;return j};
   up.disabled=!items[target(-1)];down.disabled=!items[target(1)];
   const label=linkLabel(p.link);up.setAttribute('aria-label','Move '+label+' up');down.setAttribute('aria-label','Move '+label+' down');
   const move=d=>{const ids=items.map(x=>x.id),j=target(d);if(!items[j])return;[ids[i],ids[j]]=[ids[j],ids[i]];localStorage.setItem(MORE_ORDER_KEY,JSON.stringify(ids));drawMore()};
   up.onclick=()=>move(-1);down.onclick=()=>move(1);
   // Eye: show or hide this page in More (hidden pages stay here, dimmed, to bring them back).
   const eye=el('button','mobile-arrow mobile-eye');eye.type='button';eye.setAttribute('aria-pressed',String(!p.hidden));eye.setAttribute('aria-label',(p.hidden?'Show ':'Hide ')+label+' in More');
   eye.innerHTML=p.hidden?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 6.1A10 10 0 0 1 12 6c5 0 9 6 9 6a17 17 0 0 1-3.2 3.7M6.6 6.6C4.2 8.2 3 12 3 12s4 6 9 6a9 9 0 0 0 4-.9M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12s4-6 9-6 9 6 9 6-4 6-9 6-9-6-9-6Z"/><circle cx="12" cy="12" r="3"/></svg>';
   eye.onclick=()=>{const h=readMoreHidden();if(h.has(p.id))h.delete(p.id);else h.add(p.id);localStorage.setItem(MORE_HIDDEN_KEY,JSON.stringify([...h]));drawMore()};
   card.classList.toggle('is-hidden',p.hidden);
   card.append(icon,el('span','mobile-more-order-name',label),eye,up,down);list.append(card);
  });
  list.scrollTop=top;
 };
 const pages=pageList();
 const save=v=>{localStorage.setItem(TABS_KEY,JSON.stringify(v));buildBar()};
 const draw=focusIndex=>{
  if(part==='more'){drawMore();return}
  const cur=readTabs(),top=list.scrollTop;list.replaceChildren();
  cur.forEach((t,i)=>{
   const card=el('div','mobile-menu-slot'),row=el('div','mobile-menu-slot-head');
   row.append(el('span','mobile-menu-slot-title','Tab '+(i+1)));
   const up=el('button','mobile-arrow','←'),down=el('button','mobile-arrow','→');up.type=down.type='button';up.disabled=i===0;down.disabled=i===cur.length-1;
   up.setAttribute('aria-label','Move tab '+(i+1)+' left');down.setAttribute('aria-label','Move tab '+(i+1)+' right');
   const move=d=>{const v=[...cur];[v[i],v[i+d]]=[v[i+d],v[i]];save(v);draw()};up.onclick=()=>move(-1);down.onclick=()=>move(1);row.append(up,down);
   const pick=el('label','mobile-field mobile-select');pick.append(el('span','mobile-field-label','Page'));
   const sel=el('select'),part=el('optgroup');part.label='Part of Character';for(const p of pages){const o=el('option','',p.name);o.value=p.id;o.disabled=p.id!==t.id&&cur.some(c=>c.id===p.id);(p.group?part:sel).append(o)}if(part.children.length)sel.append(part);sel.value=t.id;pick.append(sel);
   sel.onchange=()=>{const p=pages.find(x=>x.id===sel.value);const v=[...cur];v[i]={id:p.id,label:shortLabel(p.name)};save(v);draw(i)};
   const name=el('label','mobile-field');name.append(el('span','mobile-field-label','Name in menu'));
   const wrap=el('span','mobile-input-wrap'),inp=el('input');inp.type='text';inp.maxLength=TAB_LABEL_MAX;inp.value=t.label;inp.setAttribute('enterkeyhint','done');
   const count=el('small','mobile-count');const upd=()=>{count.textContent=inp.value.length+'/'+TAB_LABEL_MAX;count.classList.toggle('is-full',inp.value.length>=TAB_LABEL_MAX)};upd();
   inp.oninput=()=>{upd();const v=readTabs();v[i]={id:v[i].id,label:inp.value.slice(0,TAB_LABEL_MAX)};save(v)};
   inp.onblur=()=>{if(!inp.value.trim()){const p=pages.find(x=>x.id===t.id);inp.value=shortLabel(p?.name||'Page');inp.oninput()}};
   inp.onkeydown=e=>{if(e.key==='Enter')inp.blur()};
   wrap.append(inp,count);name.append(wrap);
   card.append(row,pick,name);list.append(card);
  });
  list.scrollTop=top;if(focusIndex!=null)list.children[focusIndex]?.querySelector('input')?.focus();
 };
 draw();
 const close=()=>{back.remove();box.remove();document.removeEventListener('keydown',esc)};const esc=e=>{if(e.key==='Escape'&&!document.querySelector('.mobile-confirm'))close()};
 reset.onclick=()=>part==='more'
  ?(window.XianMobileConfirm||((t,b,l,run)=>run()))('Reset More menu?','The pages in More go back to their standard order and all show again.','Reset',()=>{localStorage.removeItem(MORE_ORDER_KEY);localStorage.removeItem(MORE_HIDDEN_KEY);draw()})
  :(window.XianMobileConfirm||((t,b,l,run)=>run()))('Reset menu?','The bottom menu goes back to Home, Timers, Checklist and Guides with their own names.','Reset',()=>{localStorage.removeItem(TABS_KEY);buildBar();draw()});
 done.onclick=close;back.onclick=close;document.addEventListener('keydown',esc);
 box.dataset.mobileClosable='';box.addEventListener('mobile-close',close);swipeToClose(box,close,head);
}
// Swipe a sheet down to close it. The swipe starts on the grab bar at the top (the top 40px of the
// sheet); the bar turns white while held. Anywhere else a swipe just scrolls the sheet.
function swipeToClose(panel,close,handle=panel){
 let y0=null,dy=0;
 const grab=e=>{if(e.touches.length!==1||e.target.closest('input,select,textarea,button'))return false;const r=panel.getBoundingClientRect();return e.touches[0].clientY-r.top<=40||!!e.target.closest('.mobile-sheet-grip')};
 panel.addEventListener('touchstart',e=>{if(!grab(e))return;y0=e.touches[0].clientY;dy=0;panel.classList.add('mobile-grab');panel.style.transition='none'},{passive:true});
 panel.addEventListener('touchmove',e=>{if(y0==null)return;e.preventDefault();dy=Math.max(0,e.touches[0].clientY-y0);panel.style.transform=dy?'translateY('+dy+'px)':''},{passive:false});
 const end=()=>{
  if(y0==null)return;y0=null;panel.classList.remove('mobile-grab');panel.style.transition='transform .16s ease';
  if(dy>60){panel.style.transform='translateY(110%)';setTimeout(()=>{panel.style.transition=panel.style.transform='';close()},160)}
  else{panel.style.transform='';setTimeout(()=>{panel.style.transition=''},170)}
 };
 panel.addEventListener('touchend',end);panel.addEventListener('touchcancel',end);
}
// News: red dot with the unread count on the News tab (or on More), on the News row in
// More, and an optional phone alert when new posts arrive. The count comes from the
// sidebar badge the shared page keeps up to date.
const NEWS_ALERTS_KEY='xian.mobile.news.alerts';
const newsAlertsOn=()=>localStorage.getItem(NEWS_ALERTS_KEY)==='on';
let newsTest=0,newsSeen=null;
function newsCount(){
 if(newsTest)return newsTest;
 const b=document.getElementById('newsNavBadge');if(!b||b.hidden)return 0;
 const t=b.textContent.trim();return t==='9+'?10:Number(t)||0;
}
function badgeText(n){return n>9?'9+':String(n)}
function setBadge(host,n){
 let b=host.querySelector(':scope>.mobile-badge');
 if(!n){b?.remove();return}
 if(!b){b=el('span','mobile-badge');host.append(b)}
 b.textContent=badgeText(n);b.setAttribute('aria-label',n+' unread');
}
function updateNewsBadges(){
 const n=newsCount(),tab=tabs.find(t=>t.id==='news');
 for(const t of tabs)setBadge(t.button,t.id==='news'?n:0);
 setBadge(moreButton,tab?0:n);
 const row=sheet.querySelector('[data-page="news"]');if(row)setBadge(row,n);
 // With the background check (XianNews) Android sends the alert itself; avoid a double one.
 if(newsSeen!=null&&n>newsSeen&&!newsTest&&newsAlertsOn()&&!plugins.XianNews)notifyNews(n-newsSeen,null);
 newsSeen=n;
}
async function notifyNews(added,title,delay=0){
 if(!native||!LN||!await ensureNotifications())return false;
 await LN.schedule({notifications:[{id:9100+Math.floor(Math.random()*800),channelId:'aion-news',title:title||(added===1?'New AION 2 post':added+' new AION 2 posts'),body:'Tap to open News.',smallIcon:'ic_stat_xian',extra:{page:'news'},schedule:{at:new Date(Date.now()+delay),allowWhileIdle:true}}]});
 return true;
}
const newsBadgeSource=new MutationObserver(updateNewsBadges);
function watchNewsBadge(){const b=document.getElementById('newsNavBadge');if(b&&!b.dataset.mobileWatched){b.dataset.mobileWatched='1';newsBadgeSource.observe(b,{attributes:true,childList:true,characterData:true,subtree:true})}updateNewsBadges()}
plugins.XianNews?.takePending?.().then(r=>{if(r?.page)go(r.page)}).catch(()=>{});
document.addEventListener('resume',()=>plugins.XianNews?.takePending?.().then(r=>{if(r?.page)go(r.page)}).catch(()=>{}));
// Enable the existing background worker for new events. Keep an explicit opt-out.
async function startNewsAlerts(){
 if(!native||!plugins.XianNews||localStorage.getItem(NEWS_ALERTS_KEY)==='off')return;
 if(!newsAlertsOn()){
  const allowed=await ensureNotifications();
  if(localStorage.getItem(NEWS_ALERTS_KEY)!=null)return;
  if(!allowed){localStorage.setItem(NEWS_ALERTS_KEY,'off');return}
 }
 await plugins.XianNews.configure({enabled:true});
 if(localStorage.getItem(NEWS_ALERTS_KEY)==='off')return;
 localStorage.setItem(NEWS_ALERTS_KEY,'on');
 const sw=document.querySelector('.mobile-settings-panel input[aria-label="News alerts"]');
 if(sw)sw.checked=true;
}
startNewsAlerts().catch(()=>{});
LN?.addListener?.('localNotificationActionPerformed',e=>{const page=e?.notification?.extra?.page;if(page)go(page)});setInterval(watchNewsBadge,30000);
async function toggleNewsAlerts(){
 if(newsAlertsOn()){localStorage.setItem(NEWS_ALERTS_KEY,'off');plugins.XianNews?.configure?.({enabled:false}).catch?.(()=>{});showDialog('News alerts off','You will no longer get a phone notification for new AION 2 news.');return}
 if(native&&!await ensureNotifications()){showDialog('Notifications are off','Allow notifications for XIAN Companion in Android settings first.');return}
 localStorage.setItem(NEWS_ALERTS_KEY,'on');
 const bg=plugins.XianNews?await plugins.XianNews.configure({enabled:true}).then(()=>true,()=>false):false;
 showDialog('News alerts on',bg?'You get a notification when a new AION 2 post appears, also when the app is closed. Android checks about every 30 minutes.':'You get a notification when a new AION 2 post appears while the app is open. Background alerts come with the next app install.');
}
async function testNewsAlert(){
 newsTest=3;updateNewsBadges();setTimeout(()=>{newsTest=0;updateNewsBadges()},20000);
 const sent=await notifyNews(1,'[Test] New patch notes',5000).catch(()=>false);
 showDialog('Test news alert','The red dots now show 3 unread for 20 seconds.'+(sent?'\n\nA test notification arrives in about 5 seconds; close the app to see it in the notification bar.':native?'\n\nAllow notifications for XIAN Companion to get the test notification.':''));
}
// Measure the menu in its normal position before replacing the current tab.
// If the header is still on screen, show it in full.
function startTab(bar){
 const style=getComputedStyle(bar),inset=parseFloat(style.top);
 if(style.position!=='sticky'||!Number.isFinite(inset)||!bar.offsetHeight)return false;
 const showHeader=()=>window.scrollTo({top:0,behavior:'instant'});
 if(bar.getBoundingClientRect().top>inset+1){showHeader();return false}
 const previous=bar.style.top;
 bar.style.top='auto';
 const delta=bar.getBoundingClientRect().top-inset;
 bar.style.top=previous;
 window.scrollBy({top:delta,behavior:'instant'});
 // Short lists can leave too little scroll range to keep the menu pinned.
 requestAnimationFrame(()=>{
  if(bar.isConnected&&bar.offsetHeight&&bar.getBoundingClientRect().top>inset+1)showHeader();
 });
 return true;
}
window.XianMobile={checkForUpdate,testNotification,openSheet,closeSheet,go,swipeToClose,openMenuEditor,ensureNotifications,startTab};

// Android back button: close the sheet or dialog first, then go back through pages.
plugins.App?.addListener?.('backButton',({canGoBack})=>{
 if(window.XianPhonePages?.closeList())return;
 if(dialog)return closeDialog();if(!sheet.hidden)return closeSheet();
 const extra=[...document.querySelectorAll('[data-mobile-closable]')].pop();if(extra)return extra.dispatchEvent(new Event('mobile-close'));
 if(window.XianPhonePages?.back())return;
 const note=document.querySelector('dialog.xian-note-dialog[open]');if(note)return note.close();
 const h=location.hash.slice(1);if(h&&h!=='overview')return go('overview');
 plugins.App.minimizeApp?.()??(canGoBack&&history.back());
});
plugins.App?.addListener?.('resume',()=>checkForUpdate(false,'resume'));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkForUpdate(false,'resume')});
setInterval(()=>{if(!document.hidden)checkForUpdate(false,'timer')},10*60e3);
// A saved unread count can be present on the very first render. Initialise the
// menu, badge helpers and phone API before building tabs and watching the feed.
buildBar();
swipeToClose(sheet,closeSheet);
watchNewsBadge();
setTimeout(()=>checkForUpdate(false),2500);
})();

/* Page scroll indicator: Android draws its own scrollbar over the full screen height, across the
   bottom menu. That one is hidden and this thin bar shows only between the top and the menu,
   while you scroll. */
{
 const track=document.createElement('div');track.className='mobile-scroll-track';track.setAttribute('aria-hidden','true');
 const thumb=document.createElement('div');thumb.className='mobile-scroll-thumb';track.append(thumb);document.body.append(track);
 let hideTimer=0,frame=0;
 const draw=()=>{
  frame=0;const doc=document.documentElement,total=doc.scrollHeight,view=innerHeight,h=track.clientHeight;
  if(total<=view+2||!h){track.classList.remove('show');return}
  const size=Math.max(36,h*view/total),pos=(h-size)*Math.min(1,scrollY/(total-view));
  thumb.style.height=size+'px';thumb.style.transform='translateY('+pos+'px)';
  track.classList.add('show');clearTimeout(hideTimer);hideTimer=setTimeout(()=>track.classList.remove('show'),900);
 };
 addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(draw)},{passive:true});
}

/* Back to top: on long pages a small round button appears above the bottom menu once you have
   scrolled down more than one and a half screens. Not on the assistant (its message box sits there)
   or the map. */
{
 const btn=document.createElement('button');btn.type='button';btn.className='mobile-to-top';btn.setAttribute('aria-label','Back to top');btn.tabIndex=-1;
 btn.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 14l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 btn.addEventListener('click',()=>scrollTo({top:0,behavior:'smooth'}));
 document.body.append(btn);
 let frame=0;
 const update=()=>{
  frame=0;const page=(location.hash||'#overview').slice(1);
  const show=!['ask-xian','map'].includes(page)&&scrollY>innerHeight*1.5;
  btn.classList.toggle('show',show);btn.tabIndex=show?0:-1;
 };
 addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(update)},{passive:true});
 addEventListener('hashchange',()=>setTimeout(update,50));
}
