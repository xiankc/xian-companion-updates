/* Phone boot: runs before the shared app scripts. No credentials are stored or sent here. */
(()=>{'use strict';
const cfg=window.XIAN_MOBILE||{};
document.documentElement.dataset.mobileApp='true';
// The phone app only uses Xian Dark (stored as "questlog"); Xian Blue is not offered.
try{localStorage.setItem('xian.dashboardTheme.v1','questlog')}catch{}
document.documentElement.dataset.dashboardTheme='questlog';
// Eclipse recolours Xian Dark. The desktop stores its choice under the same key; the desktop's
// top navigation (nav) does not exist on the phone. Set before the first paint.
const themeKey='xian.eclipse.appearance.v1';
const savedTheme=()=>{try{return JSON.parse(localStorage.getItem(themeKey))||{}}catch{return {}}};
document.documentElement.toggleAttribute('data-eclipse-color',savedTheme().color===true);
window.XianPhoneTheme={
 get eclipse(){return document.documentElement.hasAttribute('data-eclipse-color')},
 set(on){
  if(on===this.eclipse)return;
  document.documentElement.toggleAttribute('data-eclipse-color',on);
  try{localStorage.setItem(themeKey,JSON.stringify({...savedTheme(),color:on,nav:false}))}catch{}
  window.dispatchEvent(new CustomEvent('xian-appearance',{detail:{color:on,nav:false}}));
 },
};
// The shared Companion UI only switches into app mode with ?desktop=1 (see desktop-dashboard.js).
const query=new URLSearchParams(location.search);
if(query.get('desktop')!=='1'){query.set('desktop','1');history.replaceState(history.state,'',location.pathname+'?'+query+location.hash)}
// Phone stand-in for the Windows bridge, used only by pages that opt in
// (alerts-workspace.js reads it when chrome.webview is missing). It carries public
// boss timers the phone fetches itself; commands sent to it are ignored.
// Alerts on the phone are Android notifications (mobile-pages.js). The browser's own
// Notification API waits for an answer that never comes in the app, which left a bell
// half switched on; without it the shared code skips that step.
try{delete window.Notification}catch{}
const bridge=new EventTarget();
bridge.postMessage=()=>{};
bridge.deliver=data=>bridge.dispatchEvent(new MessageEvent('message',{data}));
window.XianMobileBridge=bridge;
// Farm sessions reuse the PC widget. mobile-private.js connects it after pairing.
window.XianFarmBridge=new EventTarget();
window.XianFarmBridge.postMessage=()=>{};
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
// Character data. On Windows the app answers "armory-live/…" itself from NCSOFT's public
// character pages; the phone does the same here. These pages need no login, and the
// native HTTP layer (CapacitorHttp) makes the requests, so no website sits in between.
const external=url=>cfg.extProxy?cfg.extProxy+url.replace(/^https:\/\//,''):url;
// Match the Windows market feed. The normal market-api.php request is the Bakarma fallback.
function marketFeed(url){
 if(typeof url!=='string'||!url.startsWith('market-api.php?worldFeed='))return null;
 const query=new URLSearchParams(url.slice(url.indexOf('?')+1)),part=query.get('worldFeed');
 const api='https://aion2.exchange/api/',server=Number(query.get('server'));
 if(part==='storage'&&/^(?:0|[1-9]000)$/.test(query.get('offset')))
  return external(api+'items?limit=1000&server=11316&offset='+query.get('offset'));
 if(part==='worldStock'&&Number.isInteger(server)&&server>0&&server<=2147483647&&/^(?:0|[1-9]000)$/.test(query.get('offset')))
  return external(api+'items?limit=1000&server='+server+'&offset='+query.get('offset'));
 if(part==='servers')return external(api+'servers');
 if(part==='items'&&Number.isInteger(server)&&server>0&&server<=2147483647)
  return external(api+'items?section=materials&category=53&limit=1000&server='+server);
 return null;
}
window.xianOfficialUpdate=async id=>{
 if(!/^[a-f0-9]{24}$/.test(id))return null;
 const result=await readJson('https://api-global-community.plaync.com/aion2_global/board/update_en/article/'+id);
 const a=result?.article?.content;
 return a?.id===id&&typeof a.content==='string'?a.content:null;
};
const readJson=async url=>{const r=await pageFetch(external(url),{cache:'no-store',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
// Public Global boards. The Windows-only routes are unavailable inside Capacitor.
const ncBoard=board=>'https://api-global-community.plaync.com/'+(board==='event'?
 'mks_aion2_global/board/event_notice-us/':'aion2_global/board/'+board+'_en/');
let timelineAt=0,timeline=[];
window.xianBowNews=async query=>{
 const match=/^article=nc-(notice|event|update)-([a-f0-9]{24})$/.exec(query);
 if(match){
  const doc=await readJson(ncBoard(match[1])+'article/'+match[2]);
  const body=doc?.article?.content;
  return body?.id===match[2]&&typeof body.content==='string'?{content:body.content}:null;
 }
 if(query==='bowTimeline=1'){
  if(Date.now()<timelineAt)return timeline;
  timelineAt=Date.now()+3600000;timeline=[];
  const reply=await pageFetch(external('https://syndication.twitter.com/srv/timeline-profile/screen-name/aion2official'),
   {credentials:'omit',signal:AbortSignal.timeout(9000)});
  if(!reply.ok){
   const retry=reply.headers.get('Retry-After');
   if(retry)timelineAt=Math.max(timelineAt,(/^\d+$/.test(retry)?Date.now()+Number(retry)*1000:Date.parse(retry))||0);
   return [];
  }
  const data=(await reply.text()).match(/<script\b[^>]*\bid="__NEXT_DATA__"[^>]*>([^<]+)<\/script>/i);
  if(!data)return [];
  for(const entry of JSON.parse(data[1])?.props?.pageProps?.timeline?.entries?.slice(0,40)||[]){
   const post=entry?.content?.tweet;
   if(post?.user?.screen_name?.toLowerCase()!=='aion2official'||post.retweeted_status||!/^\d{15,20}$/.test(post.id_str))continue;
   timeline.push({id:'x-'+post.id_str,title:'AION 2 on X',date:Date.parse(post.created_at)/1000,summary:String(post.full_text||'').slice(0,4000)});
  }
  return timeline;
 }
 if(query!=='bow=1')return null;
 const stories=new Map();
 let sources=0;
 const plain=value=>String(value||'').replace(/<[^>]*>/g,' ').trim().slice(0,600);
 await Promise.all(['notice','update','event'].map(async board=>{
  const root=ncBoard(board);
  for(const pinned of [false,true]){
   if(document.hidden||location.hash!=='#progress')break;
   try{
    const doc=await readJson(root+(pinned?'noticeArticle':'article/search/moreArticle?isVote=true&moreSize=18&moreDirection=BEFORE&previousArticleId=0'));
    const list=pinned?doc.noticesList:doc.contentList;
    if(!Array.isArray(list))continue;
    sources++;
    for(const entry of list){
     const row=pinned?entry?.articleMeta:entry;
     if(!/^[a-f0-9]{24}$/.test(row?.id)||!row.title)continue;
     const id='nc-'+board+'-'+row.id;
     stories.set(id,{id,date:Date.parse(row.timestamps?.postedAt)/1000,updated:row.timestamps?.updatedAt,title:plain(row.title),
      summary:plain(row.summary),category:board==='update'?'patch':board,feed:'NCSOFT',
      url:'https://aion2.plaync.com/en-us/'+(board==='event'?'eventon/board/event_notice':'board/'+board)+'/view?articleId='+row.id});
    }
   }catch{}
  }
 }));
 return {ok:sources>0,stale:sources<6,items:[...stories.values()]};
};
const armories=new Map();
const ARMORY_ROOT='https://aion2.plaync.com/api/character/';
async function armoryRefresh(name,a){
 const found=await readJson('https://api-search.plaync.com/aion2global/search/v2/character?region=eu&serverId=1316&keyword='+encodeURIComponent(name)+'&page=1&size=100&localeInfo=en-US');
 const match=(found?.list||[]).find(x=>String(x.serverId)==='1316'&&String(x.name||'').replace(/<[^>]+>/g,'').toLowerCase()===name.toLowerCase());
 const id=match&&decodeURIComponent(match.characterId||'');if(!id)throw Error('Not found');
 const query='?region=eu&lang=en-US&serverId=1316&characterId='+encodeURIComponent(id);
 const [info,equipped]=await Promise.all([readJson(ARMORY_ROOT+'info'+query),readJson(ARMORY_ROOT+'equipment'+query)]);
 const profile=info?.profile,gear=equipped?.equipment?.equipmentList;
 if(profile?.characterName!==name||String(profile.serverId)!=='1316'||profile.raceName!=='Elyos'||!Array.isArray(gear))throw Error('Unexpected');
 const copy={...profile};delete copy.characterId;
 a.query=query;a.details.clear();
 a.current={at:new Date().toISOString(),profile:copy,gear,appearance:equipped.equipment.skinList||[],companions:equipped.petwing||{},
  skills:equipped.skill?.skillList||[],stats:info.stat?.statList||[],boards:info.daevanion?.boardList||[],titles:{...info.title,titleList:info.title?.titleList||[]}};
 return a.current;
}
async function armoryGet(name,key,force){
 let a=armories.get(name);if(!a)armories.set(name,a={current:null,query:'',details:new Map(),pending:null,retryAt:0});
 const now=Date.now();
 if(key==='profile'){
  if(a.pending)return a.pending;
  const fresh=a.current&&now-Date.parse(a.current.at)<900000;
  if(!force&&(fresh||now<a.retryAt)){if(a.current)return a.current;throw Error('Retry later')}
  a.retryAt=now+60000;
  try{a.pending=armoryRefresh(name,a);return await a.pending}finally{a.pending=null}
 }
 if(a.pending)await a.pending;
 if(!a.current)await armoryGet(name,'profile',false);
 if(a.details.has(key))return a.details.get(key);
 const m=/^(board|item)-(\d+)$/.exec(key);if(!m)throw Error('Unknown');
 const n=Number(m[2]),board=m[1]==='board';
 const item=(board?a.current.boards:a.current.gear).find(x=>Number(board?x.id:x.slotPos)===n);if(!item)throw Error('Unknown');
 const endpoint=board?'daevanion/detail'+a.query+'&boardId='+n:'equipment/item'+a.query+['id','slotPos','enchantLevel','exceedLevel'].map(k=>'&'+k+'='+Number(item[k]||0)).join('');
 // A partial response must not poison the session cache or the Retry button.
 const task=readJson(ARMORY_ROOT+endpoint).then(d=>{
  if(board?(!Array.isArray(d?.nodeList)||!d.nodeList.some(x=>x.type!=='None')||d.nodeList.some(x=>x.boardId!==n)):d?.id!==item.id)throw Error('Unexpected detail');
  return d;
 });
 a.details.set(key,task);
 try{return await task}catch(e){if(a.details.get(key)===task)a.details.delete(key);throw e}
}
async function armoryResponse(path){
 const u=new URL(path,'https://x/');const key=u.pathname.split('/').pop();
 const name=u.searchParams.get('character')||'XIAN';
 if(!/^[\p{L}\p{N}]{1,16}$/u.test(name))return new Response(null,{status:400});
 try{
  const data=await armoryGet(name,key,u.searchParams.get('refresh')==='1');
  return new Response(JSON.stringify(data),{status:200,headers:{'Content-Type':'application/json'}});
 }catch{return new Response(null,{status:503,statusText:'Profile unavailable'})}
}
const armoryPath=input=>{const s=typeof input==='string'?input:input instanceof Request&&new URL(input.url).origin===location.origin?new URL(input.url).pathname.slice(1)+new URL(input.url).search:'';return /^(?:\.?\/)?armory-live\//.test(s)?s.replace(/^\.?\//,''):null};
// The Players page asks "player-lookup?…"; player-lookup.js answers it from NCSOFT.
let playerLookup;
async function playerResponse(query,signal){
 playerLookup??=window.XianPlayerLookup(async url=>{
  const r=await pageFetch(external(url),{cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw Object.assign(Error('HTTP '+r.status),{status:r.status});return r.json();
 });
 const [status,data]=await playerLookup(new URLSearchParams(query));
 if(signal?.aborted)throw new DOMException('Aborted','AbortError');
 return new Response(data===undefined?null:JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
}
// Portraits and item icons: the Windows app serves "armory-image?url=…"; the phone loads
// the same NCSOFT picture directly (only these two picture hosts).
const imageSrc=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
Object.defineProperty(HTMLImageElement.prototype,'src',{configurable:true,enumerable:imageSrc.enumerable,get(){return imageSrc.get.call(this)},set(v){
 const legion=typeof v==='string'&&/^\/?legion-portrait\?home=([1-9]\d{0,6})&server=([1-9]\d{0,6})&id=([1-9]\d{0,14})$/.exec(v);
 if(legion){window.XianPhonePortrait(this,external('https://profileimg.plaync.com/game_profile_images/aion2global/images?gameServerKey='+legion[1]+'&charKey='+(BigInt(legion[2])<<48n|BigInt(legion[3]))),legion.slice(1).join('|'));return}
 if(typeof v==='string'&&/^\/?armory-image\?/.test(v)){const raw=new URLSearchParams(v.slice(v.indexOf('?')+1)).get('url')||'';
  if(/^https:\/\/(?:assets\.playnccdn\.com\/static-aion2-gamedata\/resources\/[\w.-]+\.png|profileimg\.plaync\.com\/game_profile_images\/aion2global\/images\?[\w=&%-]+)$/.test(raw))v=external(raw)}
 imageSrc.set.call(this,v)}});
window.fetch=(input,init)=>{
 {const p=armoryPath(input);if(p)return armoryResponse(p)}
 if(typeof input==='string'&&/^\/?player-lookup\?/.test(input))return playerResponse(input.slice(input.indexOf('?')+1),init?.signal);
 const feed=marketFeed(input);if(feed)return pageFetch(feed,init);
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
const HOME_WIDE=new Set(['home-wallet','gather-pick','server-status','event-timers','field-bosses','quick-trackers']);
// Saved layout: order, hidden cards and per-card width ("half" or "full").
// The four progress trackers are separate cards on the phone; an older saved layout that
// still names the whole "quick-trackers" block is expanded to those four in its place.
const TRACKERS=['overview-arcana-0','overview-nightmare-0','overview-ascension-trial-0','overview-growth-dungeon-0'];
// Daily Dungeon was renamed in 1.98. A saved place, switch and width move along with it.
const renamed=k=>k==='overview-daily-dungeon-0'?'overview-growth-dungeon-0':k;
const readHome=()=>{let v;try{v=JSON.parse(localStorage.getItem(HOME_KEY))}catch{}
 const expand=l=>(Array.isArray(l)?l:[]).flatMap(k=>k==='quick-trackers'?TRACKERS:[renamed(k)]);
 return {order:expand(v?.order),hidden:expand(v?.hidden),size:v?.size&&typeof v.size==='object'?Object.fromEntries(Object.entries(v.size).map(([k,s])=>[renamed(k),s])):{}}};
const keyOf=n=>n.dataset.layoutItem||n.dataset.editKey;
const isWide=(k,size)=>k==='home-wallet'||(size[k]?size[k]==='full':HOME_WIDE.has(k)||TRACKERS.includes(k));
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
// The energy block of the PC app, one card instead of the separate ones. Off until it is chosen in Edit Home.
const ENERGY_KEY='xian.mobile.home.energy.v1';
const energyBlock=on=>{
 if(on!==undefined){if(on)localStorage.setItem(ENERGY_KEY,'1');else localStorage.removeItem(ENERGY_KEY);document.documentElement.toggleAttribute('data-phone-energy',on)}
 return document.documentElement.hasAttribute('data-phone-energy');
};
document.documentElement.toggleAttribute('data-phone-energy',localStorage.getItem(ENERGY_KEY)==='1');
window.XianMobileHome={key:HOME_KEY,read:readHome,items:homeItems,apply:applyHome,keyOf,isWide,energyBlock};
const early=new MutationObserver(()=>{if(document.getElementById('overview'))applyHome()});
early.observe(document,{childList:true,subtree:true});
document.addEventListener('DOMContentLoaded',()=>{applyHome();setTimeout(()=>early.disconnect(),3000)});
})();
