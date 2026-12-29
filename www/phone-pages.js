// Pages that came from Windows (Players, Legion, Abyss): the tab line, the details sheet and the
// Android back button. Their content comes from the shared page files, their sizes from phone-pages.css.
(()=>{
 'use strict';
 const bars='.pl-tabs';
 const chosen=bar=>bar.querySelector(':scope>[aria-selected=true]');
 // One line under the tabs that slides to the chosen tab, like Character and the bottom bar.
 function place(bar,follow){
  let line=bar.querySelector(':scope>.phone-tab-line');
  if(!line){line=document.createElement('span');line.className='phone-tab-line';line.setAttribute('aria-hidden','true');line.style.transition='none';bar.append(line)}
  const tab=chosen(bar);if(!tab?.offsetWidth)return;
  const first=tab===bar.firstElementChild,x=tab.offsetLeft+(first?2:12),w=tab.offsetWidth-(first?14:24);
  line.style.width=w+'px';line.style.transform='translateX('+x+'px)';
  if(line.style.transition)requestAnimationFrame(()=>requestAnimationFrame(()=>{line.style.transition=''}));
  if(!follow)return;
  const left=tab.offsetLeft-12;
  if(left<bar.scrollLeft||tab.offsetLeft+tab.offsetWidth>bar.scrollLeft+bar.clientWidth)bar.scrollTo({left,behavior:'smooth'});
 }
 function watch(host){
  const seen=new WeakSet(),look=()=>{for(const bar of host.querySelectorAll(bars))if(!seen.has(bar)){seen.add(bar);place(bar,false)}};
  new MutationObserver(list=>{
   look();
   for(const bar of new Set(list.filter(m=>m.attributeName==='aria-selected').map(m=>m.target.parentElement)))if(bar?.matches(bars))place(bar,true);
  }).observe(host,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-selected']});
  addEventListener('resize',()=>host.querySelectorAll(bars).forEach(bar=>place(bar,false)));
  // A page that is not on screen has no widths yet.
  addEventListener('hashchange',()=>requestAnimationFrame(()=>host.querySelectorAll(bars).forEach(bar=>place(bar,false))));
  look();
 }
 // The details of an item, skill or stat become a sheet above the tab bar. The Windows rules (close
 // when the pointer leaves) would close it as soon as a finger lifts.
 function detail(tip,close){
  tip.classList.add('mobile-alt-tip');
  const shade=document.createElement('div');shade.className='mobile-tip-shade';shade.hidden=true;document.body.append(shade);
  const sync=()=>{
   const open=!tip.hidden;shade.hidden=!open;document.documentElement.classList.toggle('mobile-tip-open',open);
   if(open)tip.dataset.mobileClosable='';else delete tip.dataset.mobileClosable;
  };
  new MutationObserver(sync).observe(tip,{attributes:true,attributeFilter:['hidden']});sync();
  tip.onpointerleave=null;tip.addEventListener('mobile-close',close);
  const mine=node=>node===tip||node?.getAttribute?.('aria-describedby')===tip.id;
  for(const type of ['pointerleave','blur'])document.addEventListener(type,e=>{if((type==='blur'||e.pointerType!=='mouse')&&mine(e.target))e.stopPropagation()},true);
  window.XianMobile?.swipeToClose(tip,close);
 }
 // The back button first closes an opened player, then leaves the page.
 function back(){
  if(location.hash!=='#players')return false;
  const button=document.querySelector('#players .pl-return')||[...document.querySelectorAll('#players .pl-foot button,#players .pl-problem .pl-more')].find(b=>/^(Other|Back)/.test(b.textContent));
  button?.click();return !!button;
 }
 // Combat History: the newest fight and the saved encounters of the Combat Meter page.
 let records=[],revision=0,showFights=null,fightSkills=new Map(),farm=[];
 const hasSkills=()=>fightSkills.size>0;
 function skills(id,accept){const data=fightSkills.get(id);if(data)accept(data)}
 // The live round only knows today. Every other day comes from the private copy.
 const farmDays=(live,today)=>[...live,...farm.filter(d=>d.date!==today||!live.some(l=>l.character===d.character))];
 function fights({main,sections,after,el,drawLatest,mountHistory}){
  const section=el('section','section cm-page'),link=el('a'),latest=el('div','card cm-hero'),history=el('article','card cm-history'),head=el('header');
  section.id='combat-meter';section.setAttribute('aria-label','Combat History');link.href='#combat-meter';link.append(el('span','nav-ico'),el('span','','Combat History'));after.after(link);
  head.append(el('h2','','Encounter history'));history.append(head);section.append(el('h1','desktop-page-title','Combat History'),latest,history);
  main.append(section);sections.push(section);
  const list=mountHistory(history);let drawn=null;
  // Up to 250 party tables are only made while the page is open.
  showFights=()=>{if(location.hash==='#combat-meter'&&drawn!==records){drawn=records;drawLatest(latest,records);list(records,[...fightSkills.keys()])}};
  drawLatest(latest,[]);window.addEventListener('hashchange',()=>showFights());
  window.XianPrivate?.onStatus(()=>{if(!records.length)drawLatest(latest,[])});
  return {open(){showFights()}};
 }
 // The own profile, also while Character shows an alt. Legion takes its name, logo and portraits from it.
 let mine=null;
 const own=()=>mine??=window.XianArmoryPage?.main?.()||null;
 async function freshOwn(){
  const old=JSON.stringify(own());
  try{await window.XianArmoryPage?.prefetch(null)}catch{return}
  mine=null;if(JSON.stringify(own())!==old)window.XianLegionPage?.redraw();
 }
 addEventListener('hashchange',()=>{if(location.hash==='#legion')freshOwn()});
 // Copies from the PC go into the same pages that Windows feeds with its own messages.
 function feed(names){
  const read=name=>names.includes(name)?window.XianPhoneMirror?.read(name):null,abyss=read('abyss'),legion=read('legion'),combat=read('combat'),skillCopy=read('skills'),loot=read('loot');
  if(skillCopy)fightSkills=skillCopy.fights;
  if(loot){farm=loot.farm;window.XianFarmDays?.()}
  if(abyss){window.XianAbyssPage?.accept(abyss.log);window.XianAbyssPage?.accept(abyss.live)}
  if(legion){window.XianLegionPage?.accept(legion);window.XianPhonePortrait.keep(legion.members)}
  if(skillCopy&&!combat){records=[...records];showFights?.()}
  if(combat){records=combat.records;showFights?.();window.XianEclipsePerformance?.accept({records,revision:++revision})}
 }
 addEventListener('xian-mirror',e=>feed(e.detail));
 addEventListener('DOMContentLoaded',()=>{feed(['abyss','legion','combat','skills','loot']);if(location.hash==='#legion')freshOwn()});
 // An open dropdown list closes first: Escape and the back button leave the sheet or page below it alone.
 const openList=()=>{try{return document.querySelector('select:open')}catch{return null}};
 function closeList(){
  const list=openList();if(!list)return false;
  list.style.setProperty('appearance','none','important');void list.offsetWidth;list.style.removeProperty('appearance');list.focus({preventScroll:true});
  return true;
 }
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&openList())e.stopPropagation()},true);
 window.XianPhonePages={own,watch,detail,back,fights,skills,hasSkills,farmDays,hasFarmDays:()=>farm.length>0,closeList};
})();
