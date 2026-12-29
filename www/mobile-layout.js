/* Block layouts for the phone. Keep the actual controls and their event handlers in place.
   Home keeps its original storage, banner and visibility settings. */
(()=>{'use strict';
const app=window.XianMobile;
const all=(root,sel)=>root?[...root.querySelectorAll(sel)]:[];
const text=(n,s)=>n.querySelector(s)?.textContent.trim()||'';
const current=()=>{const id=location.hash.slice(1)||'overview';return id==='event-timers'?'desktop-events':id};
const titles={'desktop-events':'Timers',market:'Gathering & Market',progress:'Calculator',character:'Character',
 checklist:'Checklist',guides:'Guides','event-alerts':'Event Alerts','desktop-bosses':'Field Bosses',map:'Map',
 news:'News',pets:'Pets',extras:'Extras',notes:'Notes','ask-xian':'Daeva Assistant'};
const prefix='xian.mobile.blocks.v1.';
const block=(node,key,label,half=false)=>({node,key,label,half});

// Describe the independent blocks on this view. Keep the headings, navigation and form fields together.
function groupsFor(page){
 const groups=[],find=s=>page.querySelector(s);
 const add=(root,id,rows,label='',offset=0)=>{
  const items=rows.filter(b=>b.node&&root?.contains(b.node)&&!b.node.hidden&&b.key);
  if(root&&items.length)groups.push({root,id,items,label,offset});
 };
 const fixed=(root,id,entries)=>add(root,id,entries.map(([key,label,selector])=>block(find(selector),key,label)));
 switch(page.id){
 case 'market':
  fixed(page,'market',[
   ['source','Market selection',':scope > .market-scope'],
   ['farm','Farm sessions',':scope > .farm-card'],
   ['picks','Gathering picks','#dailyFarmRecommendation'],
   ['map','Gathering map','#gatherMapCard'],
   ['routes','Best gathering routes','.overview-route-board'],

   ['prices','Unit prices','.grade-market-card']
  ]);break;
 case 'progress':break; // Single fixed calculator, ignore legacy planner visibility.
 case 'checklist':{
  const alt=page.dataset.rosterView==='overview';
  if(alt){
   const panels=find('.rr-checklist-panels');
   add(panels,'alt',all(panels,'.rr-table-section').map(n=>block(n,text(n,'h2'),text(n,'h2'))));
  }else for(const [selector,label,half,id=label] of [['.ck-today','Today',true],['.ck-daily','Every day',false],['.ck-tickets','Tickets',false],['.ck-entries','Other entries',false],['.ck-week-places','This week',true,'Places'],['.ck-week','More this week',true,'This week']]){
   const root=find(selector);
   add(root,id,all(root,':scope > article[data-edit-key]').map(n=>({...block(n,n.dataset.editKey,n.getAttribute('aria-label'),half&&!window.XianPhoneScenes.span(n)),art:()=>window.XianPhoneScenes.thumb(n),picture:!!n.dataset.scene})),label);
  }
  break;
 }
 case 'character':{
  const nav=find('.arm-tablist');
  if(nav?.defaultTabs){
   const items=all(nav,':scope>button[data-arm-tab]').filter(b=>nav.defaultTabs.includes(b.dataset.armTab))
    .map(b=>block(b,b.dataset.armTab,b.dataset.armTab));
   groups.push({root:nav,id:'tabs',label:'Character menu',items,orderOnly:true});
  }
  const overview=find('.arm-views .arm-overview');
  const root=overview||find('.arm-views');
  const order=['equipment','attributes','arcana','skills','equipped stigmas','daevanion','pet & wings','appearance','titles'];
  const cards=all(root,':scope > article.arm-card').map(n=>{
   const label=n.querySelector('h2 .xp-count')?'Pantheon':text(n,'h2');
   return block(n,label.toLowerCase(),label);
  });
  if(overview)cards.sort((a,b)=>order.indexOf(a.key)-order.indexOf(b.key));
  const active=nav?.querySelector('button[aria-pressed=true]')?.dataset.armTab;
  add(root,overview?'overview':active?'tab-'+active:'details',cards,'Page blocks');break;
 }
 case 'desktop-events':{
  const list=find('.mobile-timers-list'),tab=find('.mobile-timers-head .active')?.dataset.tab;
  add(list,tab||'all',all(list,'[data-timer-id]').map(n=>block(n,n.dataset.timerId,text(n,'.event-name'))));break;
 }
 case 'event-alerts':{
  const root=find('.app-alert-table');
  all(root,':scope > .app-table-group').forEach((header,index)=>{
   const rows=[];
   for(let n=header.nextElementSibling;n&&!n.matches('.app-table-group');n=n.nextElementSibling)
    if(n.dataset.alertItem)rows.push(block(n,n.dataset.alertItem,text(n,'strong')));
   add(root,'group'+index,rows,index?'No alert':'Alerts on',index*1000);
  });break;
 }
 case 'desktop-bosses':
  fixed(page,'bosses',[['filters','Filters & search','.app-boss-filters'],['status','Feed status','.app-feed-status'],['bosses','Field bosses','.app-workspace-table']]);break;
 case 'guides':{
  const root=find('.gd-view');
  add(root,text(page,'.gd-title')||'guide',all(root,':scope > .gd-card').map(n=>{
   const title=text(n,'h3')||'Introduction';return block(n,title,title);
  }));break;
 }
 case 'pets':fixed(find('.at-columns'),'pets',[['filters','Filters','.at-filters'],['pets','Pet collection','.at-content']]);break;
 case 'map':fixed(find('.at-map-layout'),'map',[['map','World map','.at-map-stage'],['tracker','Tracker','#at-map-tracker']]);break;
 case 'news':fixed(page,'news',[['filters','Categories','.news-filter-row'],['news','News feed','#newsFeed']]);break;
 case 'notes':fixed(page,'notes',[['write','New note',':scope > .card'],['notes','Saved notes','.note-cards']]);break;
 case 'extras':fixed(page,'extras',[
  ['character','Character sync','#xianCharacterCard'],['sync','Companion sync','#xianCompanionCard'],['energy','Energy calendar','#energy'],
  ['reserve','Energy reserve','#nextActionCard'],['signals','Market signals','.extra-undercut-details'],
  ['gathering','Gathering counter','#extraGatheringTools'],['samples','Gathering samples','#extraGatheringSamples'],['merchant','Black Cloud Merchant','#merchantPanel']
 ]);break;
 }
 return groups;
}

// Remember stable block keys and widths only. Returning to a different tab keeps its own choices.
function read(id){
 try{const data=JSON.parse(localStorage.getItem(prefix+id));if(data&&typeof data==='object'&&!Array.isArray(data))return data}catch{}
 return {};
}
// Restore the chosen widths and order, keeping newly available blocks at the end.
function arrange(group,prefs){
 if(group.id.startsWith('tab-')&&!prefs[group.id]&&prefs.details)prefs[group.id]=structuredClone(prefs.details);
 const saved=prefs[group.id],rank=new Map((Array.isArray(saved?.order)?saved.order:[]).map((key,i)=>[key,i]));
 const hidden=new Set(Array.isArray(saved?.hidden)?saved.hidden:[]);
 for(const item of group.items){
  if(item.hidden===undefined)item.hidden=hidden.has(item.key);
  const w=saved?.size?.[item.key];
  if(w==='half'||w==='full')item.half=w==='half';
 }
 if(rank.size)group.items.sort((a,b)=>(rank.get(a.key)??Infinity)-(rank.get(b.key)??Infinity));
}

// Let CSS place cards across desktop rows without moving elements between parents.
const originals=new Map();
function prepare(node,container=false,hidden=false){
 if(originals.has(node))return;
 const grid=container&&!node.matches('section.section');
 const props=grid?['display','grid-template-columns','grid-template-areas','grid-column','grid-row','gap','align-items']:['grid-column','grid-row'];
 if(hidden)props.push('display');
 const saved=props.map(k=>[k,node.style.getPropertyValue(k),node.style.getPropertyPriority(k)]);
 const manual=node.dataset.layoutManual;
 if(grid||hidden)node.dataset.layoutManual='true';
 for(const key of props)node.style.removeProperty(key);
 originals.set(node,()=>{
  for(const [k,v,priority]of saved)if(v)node.style.setProperty(k,v,priority);else node.style.removeProperty(k);
  if(manual===undefined)delete node.dataset.layoutManual;else node.dataset.layoutManual=manual;
  node.removeAttribute('data-phone-grid');node.removeAttribute('data-phone-flat');node.removeAttribute('data-phone-width');node.removeAttribute('data-phone-hidden');
  node.style.removeProperty('--phone-order');
 });
}
// Restore the shared layout on reset, including grids that are rebuilt on tab changes.
function restore(){
 for(const [node,undo] of originals)if(node.isConnected)undo();
 originals.clear();
}
// Change only customised grids so other sections keep their original layout.
function apply(prefs,groups){
 for(const node of originals.keys())if(!node.isConnected)originals.delete(node);
 const roots=new Set(groups.filter(g=>prefs[g.id]||(g.id.startsWith('tab-')&&prefs.details)).map(g=>g.root));
 for(const group of groups){
  const {root,offset}=group;if(!roots.has(root))continue;
  if(group.orderOnly){root.setTabOrder(prefs[group.id]?.order);continue}
  prepare(root,true);root.dataset.phoneGrid='';
  arrange(group,prefs);
  group.items.forEach(({node,half,hidden},i)=>{
   for(let p=node.parentElement;p&&p!==root;p=p.parentElement){prepare(p,true);p.dataset.phoneFlat=''}
   prepare(node,false,hidden);
   // Some desktop grids write display directly on the card. Restore it when shown again.
   if(hidden&&node.style.display!=='none')node.style.setProperty('display','none','important');
   node.toggleAttribute('data-phone-hidden',hidden);
   node.dataset.phoneWidth=half?'half':'full';
   node.style.setProperty('--phone-order',offset+i+1);
  });
 }
}

// Only watch the current page. Refresh new blocks after a timer tab, profile or guide changes.
let active,frame=0;
const observer=new MutationObserver(records=>{
 if(!frame&&records.some(r=>[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1)))
  frame=requestAnimationFrame(refresh);
});
// Reapply the layout when the app replaces a card or switches between tabs.
function refresh(){
 frame=0;
 const page=document.getElementById(current());
 if(!page||!active||active.page!==page)return;
 const groups=groupsFor(page),ids=groups.map(g=>g.id).join('|');
 if(active.ids!==ids){restore();active.ids=ids}
 apply(active.prefs,groups);
}
// Stop following the previous page when navigating or resetting the layout.
function watch(){
 observer.disconnect();cancelAnimationFrame(frame);frame=0;
 restore();active=null;
 const id=current(),page=document.getElementById(id);
 if(!page||!titles[id])return;
 const prefs=read(id);if(!Object.keys(prefs).length)return;
 active={page,prefs};refresh();
 observer.observe(page,{childList:true,subtree:true});
}
addEventListener('hashchange',watch);watch();

// Build the editor from the current view, without changing the route or the bottom menu.
app.editPage=()=>{
 const id=current();if(id==='overview')return window.XianMobileEditHome();
 const page=document.getElementById(id),timer=id==='desktop-events'?app.timerLayout():null;
 const title=timer?'Timers · '+timer.title:titles[id]||'Page';
 const groups=timer?[timer]:page?groupsFor(page):[],prefs=read(id);
 for(const group of groups)arrange(group,prefs);
 const save=(group,action,item)=>{
  if(action==='visibility'&&timer){timer.toggle(item);return}
  const state=prefs[group.id]??={};
  if(action==='order')state.order=group.items.map(b=>b.key);
  if(action==='size')state.size={...state.size,[item.key]:item.half?'half':'full'};
  if(action==='visibility'){
   const hidden=new Set(Array.isArray(state.hidden)?state.hidden:[]);
   if(item.hidden)hidden.add(item.key);else hidden.delete(item.key);
   state.hidden=[...hidden];
  }
  localStorage.setItem(prefix+id,JSON.stringify(prefs));watch();
 };
 const reset=()=>{
  if(timer){delete prefs[timer.id];timer.reset();localStorage.setItem(prefix+id,JSON.stringify(prefs))}
  else{localStorage.removeItem(prefix+id);if(id==='checklist')window.XianScenes?.reset();if(id==='character')page.querySelector('.arm-tablist')?.setTabOrder?.([])}
  watch();dispatchEvent(new Event('resize'));
 };
 app.openLayoutEditor({title,groups,save,reset,custom:timer?!!prefs[timer.id]||timer.custom:!!Object.keys(prefs).length||id==='checklist'&&!!window.XianScenes?.changed()});
};
})();
