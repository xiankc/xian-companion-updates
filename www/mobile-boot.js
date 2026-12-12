/* Phone boot: runs before the shared app scripts. No credentials are stored or sent here. */
(()=>{'use strict';
const cfg=window.XIAN_MOBILE||{};
document.documentElement.dataset.mobileApp='true';
// The phone app only uses Xian Dark (stored as "questlog"); Xian Blue is not offered.
try{localStorage.setItem('xian.dashboardTheme.v1','questlog')}catch{}
document.documentElement.dataset.dashboardTheme='questlog';
// The shared Companion UI only switches into app mode with ?desktop=1 (see desktop-dashboard.js).
const query=new URLSearchParams(location.search);
if(query.get('desktop')!=='1'){query.set('desktop','1');history.replaceState(history.state,'',location.pathname+'?'+query+location.hash)}
// Phone stand-in for the Windows bridge, used only by pages that opt in
// (alerts-workspace.js reads it when chrome.webview is missing). It carries public
// boss timers the phone fetches itself; commands sent to it are ignored.
const bridge=new EventTarget();
bridge.postMessage=()=>{};
bridge.deliver=data=>bridge.dispatchEvent(new MessageEvent('message',{data}));
window.XianMobileBridge=bridge;
// Daeva Assistant stand-in for the Windows bridge (ask-xian.js prefers it). mobile-private.js
// answers it; messages sent before that script runs wait in the queue.
const ask=new EventTarget();ask.queue=[];
ask.postMessage=m=>{ask.queue.push(m)};
ask.deliver=data=>ask.dispatchEvent(new MessageEvent('message',{data}));
window.XianAskBridge=ask;
// The Windows app lets people drag the window by empty areas of the page. That handler
// captures the pointer, which makes taps on a phone feel like they need a second press.
const addListener=EventTarget.prototype.addEventListener;
EventTarget.prototype.addEventListener=function(type,listener,options){
 if(this===document&&type==='pointerdown'&&typeof listener==='function'&&/surfaceMessage\(/.test(String(listener)))return;
 return addListener.call(this,type,listener,options);
};
// On Windows, every request the app does not answer itself goes to the website.
// On the phone the page is local, so relative website API calls go to the same server.
const server=String(cfg.server||'').replace(/\/$/,'');
const relativeApi=url=>typeof url==='string'&&!/^[a-z][a-z0-9+.-]*:|^\/\//i.test(url)&&/^(?:\.?\/)?[a-z0-9-]+\.php(?:[?#]|$)/i.test(url);
const toServer=url=>server+'/'+url.replace(/^\.?\//,'');
window.XIAN_MOBILE_API=url=>relativeApi(url)?toServer(url):url;
const pageFetch=window.fetch.bind(window);
window.fetch=(input,init)=>{
 if(relativeApi(input))input=toServer(input);
 else if(input instanceof Request){const u=new URL(input.url);if(u.origin===location.origin&&relativeApi(u.pathname.slice(1)+u.search))input=new Request(toServer(u.pathname.slice(1)+u.search),input)}
 return pageFetch(input,init);
};
// Images the website caches at runtime (asset-cache.php → assets/icons/*.png and similar)
// are not in the APK. When a relative image fails, load it once from the website instead.
document.addEventListener('error',e=>{
 const img=e.target;if(!(img instanceof HTMLImageElement)||img.dataset.mobileRetry)return;
 const src=img.getAttribute('src')||'';if(!src||/^[a-z][a-z0-9+.-]*:|^\/\//i.test(src))return;
 img.dataset.mobileRetry='1';img.src=toServer(src);
},true);
document.addEventListener('click',e=>{const a=e.target instanceof Element&&e.target.closest('a[href]');if(a&&relativeApi(a.getAttribute('href'))){e.preventDefault();window.open(toServer(a.getAttribute('href')),'_blank')}},true);
// Home on the phone: one two-column grid in the order and visibility the owner chose in
// Edit Home. Applied while the page loads so the desktop layout never flashes first.
const HOME_KEY='xian.mobile.home.layout';
const HOME_WIDE=new Set(['gather-pick','server-status','event-timers','field-bosses','quick-trackers']);
// Saved layout: order, hidden cards and per-card width ("half" or "full").
// The four progress trackers are separate cards on the phone; an older saved layout that
// still names the whole "quick-trackers" block is expanded to those four in its place.
const TRACKERS=['overview-arcana-0','overview-nightmare-0','overview-ascension-trial-0','overview-daily-dungeon-0'];
const readHome=()=>{let v;try{v=JSON.parse(localStorage.getItem(HOME_KEY))}catch{}
 const expand=l=>(Array.isArray(l)?l:[]).flatMap(k=>k==='quick-trackers'?TRACKERS:[k]);
 return {order:expand(v?.order),hidden:expand(v?.hidden),size:v?.size&&typeof v.size==='object'?v.size:{}}};
const keyOf=n=>n.dataset.layoutItem||n.dataset.editKey;
const isWide=(k,size)=>size[k]?size[k]==='full':HOME_WIDE.has(k)||TRACKERS.includes(k);
function unfit(box,kids){
 if(box.dataset.layoutManual==='true')return;box.dataset.layoutManual='true';
 for(const p of ['display','grid-template-columns','grid-template-areas','align-items','gap'])box.style.removeProperty(p);
 for(const c of kids)for(const p of ['grid-column','grid-row','grid-area','margin'])c.style.removeProperty(p);
}
function homeItems(){
 const page=document.getElementById('overview');if(!page)return [];
 const items=[];
 for(const child of page.children){
  if(!child.dataset.layoutItem)continue;
  const inner=child.matches('.overview-quick-trackers')?[...child.children].filter(c=>c.dataset.editKey):[...child.children].filter(c=>c.dataset.layoutItem);
  if(!child.matches('.card')&&inner.length){unfit(child,inner);child.classList.add('mobile-home-flat');items.push(...inner)}
  else items.push(child);
 }
 return items;
}
function applyHome(){
 const page=document.getElementById('overview');if(!page)return [];page.classList.add('mobile-home-grid');
 const {order,hidden,size}=readHome(),items=homeItems(),keys=items.map(keyOf);
 // Order and visibility live in one style sheet, so other scripts that rewrite a card's
 // inline style cannot make the layout jump.
 const esc=k=>String(k).replace(/["\\]/g,'');
 const css=items.map((n,i)=>{const k=keyOf(n),at=order.indexOf(k);n.classList.toggle('mobile-home-wide',isWide(k,size));
  const sel=n.dataset.layoutItem?'[data-layout-item="'+esc(k)+'"]':'[data-edit-key="'+esc(k)+'"]';
  return '#overview '+sel+'{order:'+(at>=0?at+1:1000+i)+'!important'+(hidden.includes(k)?';display:none!important':'')+'}'}).join('\n');
 let sheet=document.getElementById('mobile-home-order');
 if(!sheet){sheet=document.createElement('style');sheet.id='mobile-home-order';(document.head||document.documentElement).append(sheet)}
 if(sheet.textContent!==css)sheet.textContent=css;
 return [...order.filter(k=>keys.includes(k)),...keys.filter(k=>!order.includes(k))];
}
window.XianMobileHome={key:HOME_KEY,read:readHome,items:homeItems,apply:applyHome,keyOf,isWide};
const early=new MutationObserver(()=>{if(document.getElementById('overview'))applyHome()});
early.observe(document,{childList:true,subtree:true});
document.addEventListener('DOMContentLoaded',()=>{applyHome();setTimeout(()=>early.disconnect(),3000)});
})();
