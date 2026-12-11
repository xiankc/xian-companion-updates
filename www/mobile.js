/* XIAN Companion phone shell: bottom tabs, More sheet, update check and notifications.
   Runs after desktop-dashboard.js has built the shared app pages. */
(()=>{'use strict';
const cfg=window.XIAN_MOBILE||{};
const cap=window.Capacitor,plugins=cap?.Plugins||{},native=!!cap?.isNativePlatform?.();
const nav=document.querySelector('.sidebar .nav');if(!nav)return;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const go=hash=>{if(location.hash==='#'+hash)window.dispatchEvent(new HashChangeEvent('hashchange'));else location.hash=hash};

// Pages that need the Windows reader or a desktop window are left out on the phone.
const desktopOnly=new Set(['app-sync','combat-meter','ask-xian','character']);
for(const id of desktopOnly)document.querySelectorAll(`.sidebar a[href="#${id}"]`).forEach(a=>a.dataset.mobileHidden='true');
for(const id of ['app-connection-menu'])document.getElementById(id)?.setAttribute('data-mobile-hidden','true');
document.querySelectorAll('.desktop-native-button').forEach(b=>b.dataset.mobileHidden='true');
if(desktopOnly.has(location.hash.slice(1)))go('overview');

// Bottom tab bar.
const tabs=[
 {id:'overview',label:'Home',icon:'house',match:h=>h===''||h==='overview'},
 {id:'event-timers',label:'Timers',icon:'calendar-clock',match:h=>['event-timers','desktop-events'].includes(h)},
 {id:'checklist',label:'Checklist',icon:'list-checks',match:h=>h==='checklist'},
 {id:'guides',label:'Guides',icon:'guides',match:h=>h==='guides'},
];
const bar=el('nav','mobile-tabbar');bar.setAttribute('aria-label','Main');
const tabButton=(label,icon,onClick)=>{const b=el('button','mobile-tab');b.type='button';const i=el('span','mobile-tab-icon');i.style.setProperty('--icon',`url("assets/menu/${icon}.svg")`);b.append(i,el('span','mobile-tab-label',label));b.onclick=onClick;bar.append(b);return b};
for(const t of tabs)t.button=tabButton(t.label,t.icon,()=>{closeSheet();go(t.id)});
const moreButton=tabButton('More','layers',()=>sheet.hidden?openSheet():closeSheet());
document.body.append(bar);
function markActive(){
 const h=location.hash.slice(1);let any=false;
 for(const t of tabs){const on=t.match(h);any||=on;t.button.classList.toggle('active',on);t.button.toggleAttribute('aria-current',on)}
 moreButton.classList.toggle('active',!any||!sheet.hidden);
}
window.addEventListener('hashchange',()=>setTimeout(markActive));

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
const linkLabel=a=>(a.querySelector('.app-menu-label')||[...a.children].find(c=>c.tagName==='SPAN'&&!c.classList.contains('nav-ico')&&!c.hidden)||a).textContent.trim();
const linkIcon=a=>{const ico=a.querySelector('.nav-ico');return ico?.style.getPropertyValue('--menu-icon')||ico?.querySelector('svg')?.cloneNode(true)||''};
function renderSheet(){
 sheet.replaceChildren(el('div','mobile-sheet-grip'));
 const list=el('div','mobile-sheet-list');
 const tabIds=new Set(tabs.map(t=>t.id).concat('desktop-events'));
 for(const a of nav.querySelectorAll(':scope>a')){
  const id=a.hash.slice(1);if(!id||tabIds.has(id)||!visible(a))continue;
  list.append(row(linkLabel(a),linkIcon(a),()=>{closeSheet();go(id)}));
 }
 const settings=document.getElementById('openSettings');
 if(settings&&visible(settings))list.append(row('Settings','url("assets/menu/settings.svg")',()=>{closeSheet();settings.click()}));
 const phone=el('div','mobile-sheet-list mobile-sheet-phone');
 phone.append(el('h3','mobile-sheet-heading','Phone'));
 phone.append(row('Edit Home','url("assets/menu/settings.svg")',()=>{closeSheet();window.XianMobileEditHome?.()},'Order, size, show or hide'));
 phone.append(row('Test notification','url("assets/menu/calendar-clock.svg")',()=>{closeSheet();testNotification()},'Kashapa · in 5 sec'));
 phone.append(row('Check for updates','url("assets/menu/activity.svg")',()=>{closeSheet();checkForUpdate(true)},'App '+cfg.appVersion+(cfg.webVersion?' · pages '+cfg.webVersion.slice(6,8)+'-'+cfg.webVersion.slice(4,6)+' '+cfg.webVersion.slice(8,10)+':'+cfg.webVersion.slice(10,12):'')));
 sheet.append(list,phone);
}
function openSheet(){renderSheet();sheet.hidden=backdrop.hidden=false;requestAnimationFrame(()=>sheet.classList.add('open'));markActive()}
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
let updating=false;
async function checkForUpdate(manual){
 const key='xian-mobile-update-check';
 if(updating||(!manual&&Date.now()-Number(localStorage.getItem(key)||0)<3*3600e3))return;
 if(!live){if(manual)showDialog('Updates','Updates work in the Android app.');return}
 updating=true;
 try{
  const r=await live.update({});localStorage.setItem(key,String(Date.now()));
  const apk=r.apk&&APK_URL.test(r.apk.url||'')&&Number(r.apk.versionCode)>await appBuild()?r.apk:null;
  if(r.updated)showDialog('Update ready','New pages for XIAN Companion are downloaded. Restart to use them.',[{label:'Restart now',primary:true,run:()=>location.reload()}]);
  else if(apk||r.needsApk)showDialog('New app version',(apk?.notes||'This update needs a new app install.')+'\n\nYour data stays on the phone.',apk?[{label:'Download',primary:true,run:()=>openExternal(apk.url)}]:[]);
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
window.XianMobile={checkForUpdate,testNotification,openSheet,closeSheet,go};

// Android back button: close the sheet or dialog first, then go back through pages.
plugins.App?.addListener?.('backButton',({canGoBack})=>{
 if(dialog)return closeDialog();if(!sheet.hidden)return closeSheet();
 const extra=[...document.querySelectorAll('[data-mobile-closable]')].pop();if(extra)return extra.dispatchEvent(new Event('mobile-close'));
 const h=location.hash.slice(1);if(h&&h!=='overview')return go('overview');
 plugins.App.minimizeApp?.()??(canGoBack&&history.back());
});
plugins.App?.addListener?.('resume',()=>checkForUpdate(false));
markActive();
setTimeout(()=>checkForUpdate(false),2500);
})();
