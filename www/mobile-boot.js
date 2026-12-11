/* Phone boot: runs before the shared app scripts. No credentials are stored or sent here. */
(()=>{'use strict';
const cfg=window.XIAN_MOBILE||{};
document.documentElement.dataset.mobileApp='true';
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
})();
