// Touch interactions shared by the phone pages. No layout preferences are sent to the PC.
(()=>{
'use strict';
const one=(s,r=document)=>r.querySelector(s),all=(s,r=document)=>[...r.querySelectorAll(s)];
const make=(tag,cls,label)=>{const n=document.createElement(tag);n.className=cls;if(label)n.textContent=label;return n};
const paths={up:'M6 15l6-6 6 6',down:'M6 9l6 6 6-6',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',refresh:'M20 5v6h-6 M20 11a8 8 0 1 0-2 6',mail:'M3 6h12M3 6v13h18V11M3 6l9 7 4-3M22 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2',link:'M6 18 18 6M7 6h11v11'};
function icon(key){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.classList.add('phone-symbol');
 const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',paths[key]);svg.append(path);return svg;
}
function iconButton(key,label){
 const b=make('button','mobile-arrow');b.type='button';b.setAttribute('aria-label',label);b.append(icon(key));return b;
}
function arrows(root){
 for(const b of [root,...all('.mobile-arrow',root)]){
  if(!b.matches('.mobile-arrow'))continue;
  const key={'↑':'up','↓':'down','←':'left','→':'right'}[b.textContent];
  if(key)b.replaceChildren(icon(key));
 }
}
new MutationObserver(events=>{for(const e of events)for(const n of e.addedNodes)if(n.nodeType===1&&n.matches('.mobile-more-order-row,.mobile-menu-slot,.mobile-home-row,.mobile-home-sheet,.mobile-menu-sheet,.mobile-arrow'))arrows(n)}).observe(document.body,{childList:true,subtree:true});

const walletKey='xian.mobile.currencyOrder',wallets=all('.home-wallet');
function arrange(){
 let saved=[];try{const v=JSON.parse(localStorage.getItem(walletKey));if(Array.isArray(v))saved=v}catch{}
 for(const root of wallets){
  // Home uses Season 2 points in the same position as Checklist's Abyss balance.
  // Accept orders saved with either ID, without rewriting the existing preference.
  const cards=all(':scope>[data-currency]',root),current=cards.map(n=>n.dataset.currency);
  const alias=current.includes('930100029')?'930100029':'930100003';
  const order=saved.map(String).map(id=>id==='930100003'||id==='930100029'?alias:id);
  const ids=[...new Set([...order,...current])];
  // Put the actual cards in reading order. Layout refreshes can clear inline CSS.
  const sorted=cards.slice().sort((a,b)=>ids.indexOf(a.dataset.currency)-ids.indexOf(b.dataset.currency));
  if(sorted.some((card,i)=>cards[i]!==card))root.append(...sorted);
 }
}
arrange();
window.XianWalletOrder=()=>{
 const box=make('dialog','phone-currency-order'),head=make('h3','','Currency order'),list=make('div',''),close=make('button','mobile-done','Done');
 const cards=all('#overview .home-wallet [data-currency]');
 function render(){
  list.replaceChildren();
  cards.forEach((card,i)=>{
   const row=make('div','phone-cur-row'),name=one('.stat-label',card).cloneNode(true);row.append(name);
   for(const [delta,key] of [[-1,'up'],[1,'down']]){
    const b=iconButton(key,'Move '+name.textContent+' '+key);b.disabled=!cards[i+delta];row.append(b);
    b.onclick=()=>{cards.splice(i+delta,0,...cards.splice(i,1));localStorage.setItem(walletKey,JSON.stringify(cards.map(n=>n.dataset.currency)));arrange();render()};
   }
   list.append(row);
  });
 }
 box.append(head,make('p','','Home and Checklist · left to right, then top to bottom'),list,close);
 close.onclick=()=>box.close();box.onclose=()=>box.remove();document.body.append(box);render();box.showModal();
};
for(const c of all('#overview :is([data-layout-item="charged-energy"],[data-layout-item="home-cube-keys"],[data-layout-item="home-shugo-keys"],.quick-track-card)')){
 c.setAttribute('role','link');c.tabIndex=0;
 if(c.matches('a'))c.href='#checklist';
 const open=e=>{if(e.target.closest('[data-editor-ui]'))return;e.preventDefault();e.stopImmediatePropagation();window.XianMobile.go('checklist')};
 c.addEventListener('click',open,true);
 c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')open(e)});
}
// Keep the shared Odyle calculations. Only the mobile presentation changes.
const calc=one('#progress');
if(calc){
 const priceLabels=all('.odyle-table thead th',calc);
 for(const row of all('#odyleBreakdown tr',calc)){
  for(const cell of row.querySelectorAll('td'))cell.dataset.label=cell.cellIndex===2?'Reserve':priceLabels[cell.cellIndex].textContent;
 }
 const source=one('#odyleStockMode',calc);
 if(source&&[...source.options].filter(o=>!o.disabled).length===1)source.hidden=true;
}
// Animate the indicator, keeping the labels and their touch targets stationary.
function moveIndicator(b,prev,now){
 if(!prev||prev.b===b||!now.w||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 try{b.animate([{transform:'translateX('+(prev.x-now.x)+'px) scaleX('+prev.w/now.w+')'},{transform:'none'}],
   {duration:230,easing:'cubic-bezier(.2,.7,.2,1)',pseudoElement:'::after'})}catch{}
}
function slide(group,selector,line=false){
 if(!group)return;
 let prev;
 const paint=()=>{
  const b=one(selector,group);if(!b||!b.offsetWidth)return;
  const now={x:b.offsetLeft,w:b.offsetWidth};
  moveIndicator(b,prev,now);
  prev={...now,b};
 };
 group.classList.add(line?'phone-line':'phone-slide');
 new MutationObserver(paint).observe(group,{subtree:true,attributes:true,childList:true,attributeFilter:['class','aria-selected','aria-pressed']});
 new ResizeObserver(paint).observe(group);paint();
}
// Selecting a difficulty rebuilds the tab strip. Measure the old tab before render.
slide(one('#guides .gd-filter'),'button.active');
one('#guides')?.addEventListener('click',e=>{
 const target=e.target.closest('.gd-tab:not(.active)');if(!target)return;
 const old=one('.gd-tab.active',target.parentElement);if(!old)return;
 const prev={x:old.getBoundingClientRect().left,w:old.offsetWidth};
 requestAnimationFrame(()=>{
  const next=one('#guides .gd-tab.active');if(!next)return;
  moveIndicator(next,prev,{x:next.getBoundingClientRect().left,w:next.offsetWidth});
 });
},true);
slide(one('#checklist .rr-tabs'),'button[aria-pressed=true]',true);
slide(one('#checklist .rr-segments'),'button[aria-pressed=true]');
slide(one('#news .news-filter-row'),'button.active');
slide(one('#market .market-scope .odyle-options'),'button[aria-pressed=true]');
function initTimer(){
 const timer=one('.mobile-timers-head .mobile-segment');
 if(timer&&!timer.classList.contains('phone-slide'))slide(timer,'button.active');
}
initTimer();
const timerPage=one('#desktop-events');
if(timerPage)new MutationObserver(initTimer).observe(timerPage,{childList:true,subtree:true});
const market=one('#market'),badge=one('#marketApiBadge');
if(badge){
 const refresh=()=>badge.classList.toggle('is-connected',badge.textContent.trim()==='Bakarma feed connected');
 new MutationObserver(refresh).observe(badge,{childList:true,characterData:true,subtree:true});refresh();
 const info=one('.market-source-note',market);if(info)market.append(info);
}
const news=one('#news'),actions=one('.news-toolbar-actions',news),reader=one('#newsReaderDialog');
if(actions){
 const refresh=one('#refreshNews'),mark=make('button','phone-read-all','Mark all as read'),count=one('#newsUnreadCount');
 mark.onclick=()=>window.markPhoneNewsRead();
 const update=()=>{mark.hidden=!count.textContent.trim()};
 new MutationObserver(update).observe(count,{childList:true,characterData:true,subtree:true});update();
 actions.insertBefore(mark,refresh);refresh.setAttribute('aria-label','Refresh news');refresh.replaceChildren(icon('refresh'));
 one('.section-head',news).after(actions);
 const draw=()=>{
  for(const t of all('#newsFeed time,#newsReaderMeta'))if(!one('svg',t))t.prepend(icon('clock'));
  for(const b of all('.news-mark-unread'))if(!one('svg',b)){b.setAttribute('aria-label','Mark unread');b.replaceChildren(icon('mail'))}
  for(const b of all('#newsFeed .news-read-button,#newsReaderDialog .news-reader-footer a'))if(!one('svg',b)){b.textContent=b.textContent.replace('↗','').trim();b.append(icon('link'))}
 };
 const obs=new MutationObserver(draw);for(const root of [one('#newsFeed'),reader])if(root)obs.observe(root,{childList:true,subtree:true});draw();
}
})();

/* Native scrolling until a deliberate long press. Scroll at either edge on long lists. */
(()=>{
 let drag,frame=0,blockUntil=0;
 function track(){
  if(!drag?.active)return;
  const {x,y,card}=drag;
  const step=y<98?-10:y>innerHeight-130?10:0;
  if(step)scrollBy(0,step);
  const target=document.elementFromPoint(x,y)?.closest('[data-phone-note]');
  if(target&&target!==drag.target){
   drag.target?.classList.remove('phone-note-target');
   drag.target=target;
   if(target!==card)target.classList.add('phone-note-target');
  }
  frame=requestAnimationFrame(track);
 }
 function end(commit){
  if(!drag)return;
  const {card,target,active,timer}=drag;
  clearTimeout(timer);cancelAnimationFrame(frame);drag=null;
  card.classList.remove('phone-note-held');target?.classList.remove('phone-note-target');
  if(!active)return;
  blockUntil=performance.now()+450;
  if(commit&&target&&target!==card)card.dispatchEvent(new CustomEvent('phone-note-move',{bubbles:true,detail:{from:card.dataset.phoneNote,to:target.dataset.phoneNote}}));
 }
 document.addEventListener('touchstart',e=>{
  end(false);
  const card=e.target.closest('[data-phone-note]:not(.is-expanded)');
  if(!card||e.touches.length!==1||e.target.closest('button:not(.note-open),a,input'))return;
  const {clientX:x,clientY:y}=e.touches[0];
  drag={card,x,y,timer:setTimeout(()=>{
    if(!drag||!card.isConnected)return;
    card.classList.add('phone-note-held');drag.active=true;track();
  },420)};
 },{passive:true});
 document.addEventListener('touchmove',e=>{
  if(!drag)return;
  if(e.touches.length!==1)return end(false);
  const {clientX:x,clientY:y}=e.touches[0];
  if(!drag.active){if(Math.hypot(x-drag.x,y-drag.y)>8)end(false);return}
  if(e.cancelable)e.preventDefault();
  drag.x=x;drag.y=y;
 },{passive:false});
 document.addEventListener('touchend',()=>end(true));
 document.addEventListener('touchcancel',()=>end(false));
 document.addEventListener('contextmenu',e=>{if(drag?.active)e.preventDefault()});
 document.addEventListener('click',e=>{if(performance.now()<blockUntil&&e.target.closest('[data-phone-note]')){e.preventDefault();e.stopImmediatePropagation()}},true);
})();
