(()=>{'use strict';
// The first Eclipse layout starts with a copy. Reading or switching never writes
// to the other layout, including its photo references. Its undo log is only stored smaller.
const classicKey='xian-dashboard-editor-v1',eclipseKey='xian-dashboard-editor-eclipse-v1';
const activeKey=()=>document.documentElement.hasAttribute('data-eclipse-nav')?eclipseKey:classicKey;
// A card without its own ID is stored under its title. Move what was saved under an old title to the new one.
// A place chosen since the new title wins. Nothing is written until the next save.
function renameCard(layout,from,to){
 if(!JSON.stringify(layout).includes(from))return layout;
 const filled=v=>v!=null&&(typeof v!=='object'||Object.keys(v).length>0);
 if(filled(layout.cards?.[to]))for(const map of [layout.cards,layout.deletedWidgets])if(map)delete map[from];
 const swap=v=>{
  if(typeof v==='string')return v.split(from).join(to);
  if(Array.isArray(v)){const list=v.map(swap);return list.filter((x,i)=>typeof x!=='string'||!x.includes(to)||list.indexOf(x)===i)}
  if(!v||typeof v!=='object')return v;
  const next={};
  for(const [k,x] of Object.entries(v)){const name=swap(k);if(name===k?filled(x)||!(k in next):!filled(v[name]))next[name]=swap(x)}
  return next;
 };
 return swap(layout);
}
// A label whose size or colour was changed also kept its words. The old name of the game goes, the style stays.
function forgetOldName(layout){
 for(const [key,text] of Object.entries(layout.texts||{}))if(key.startsWith('overview-growth-dungeon-0')&&/^\s*daily\s+dungeons?\s*$/i.test(text?.content||''))delete text.content;
 return layout;
}
// The Checklist cards on Windows replaced the small tiles. A copy on Home follows its new card.
function boardPins(layout){
 const next={'checklist-basic':'checklist-energy','checklist-charged':'checklist-energy','checklist-cube':'checklist-cube-keys','checklist-shugo':'checklist-shugo-keys'};
 if(Array.isArray(layout.pins)&&!document.documentElement.hasAttribute('data-mobile-app'))layout.pins=[...new Set(layout.pins.map(id=>next[id]||id))];
 return layout;
}
function readLayout(id){
 try{
  const raw=localStorage.getItem(id)??(id===eclipseKey?localStorage.getItem(classicKey):null);
  const object=JSON.parse(raw);
  if(object&&typeof object==='object'&&!Array.isArray(object))return boardPins(forgetOldName(renameCard(object,'overview-daily-dungeon-0','overview-growth-dungeon-0')));
 }catch{}
 return {};
}
let key=activeKey(),prefs=readLayout(key);
prefs.cards??={};prefs.rows??={};prefs.grids??={};let editing=false,drag=null,serial=0;const main=document.querySelector('main');if(!main)return;
const save=(label='Dashboard preferences')=>{
 // A large undo journal must never block the much smaller layout, or
 // record a change that did not actually reach storage.
 try{localStorage.setItem(key,JSON.stringify(prefs))}
 catch{status.textContent='Could not save preferences. Check local storage and retry.';return false}
 try{rememberEdit(label)}
 catch{status.textContent='Saved. Undo for this change is available in this session only.'}
 return true;
};
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
const defaultHeroTitle=[...(document.querySelector('.hero-copy h1')?.childNodes||[])].map(n=>n.nodeName==='BR'?'\n':n.textContent).join('');
const bridge=window.chrome?.webview;const notifyBounds=()=>{const r=main.getBoundingClientRect();bridge?.postMessage({action:'viewport',left:r.left,width:innerWidth});};
const bar=el('div',undefined,'dashboard-editor-bar');bar.dataset.editorUi='true';bar.hidden=true;bar.append(el('strong','Edit layout'),el('span','Arrange rows and cards · make it yours.'));
const status=el('span','','editor-status');bar.append(status);document.body.append(bar);
function button(label,action,parent=bar){const b=el('button',label);b.type='button';b.onclick=action;parent.append(b);return b}
const footer=document.querySelector('.desktop-menu-footer');
const pencil='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15z"/></svg>';
const checkIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
function editLabel(){editButton.classList.toggle('editor-save',editing);editButton.innerHTML='<span class="nav-ico">'+(editing?checkIcon:pencil)+'</span><span></span>';editButton.lastElementChild.textContent=editing?'Save':prefs.menu?.labels?.['utility-edit']||'Edit layout';editButton.setAttribute('aria-label',editing?'Save layout':'Edit layout')}
const editButton=button('',()=>toggle(),footer||bar);editButton.dataset.utility='true';editButton.classList.add('desktop-native-button');
let collapse;
if(footer){
 const settings=footer.querySelector('#openSettings'),connection=footer.querySelector('#app-connection-menu');
 if(connection)connection.innerHTML='<span class="nav-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3v5m8-5v5M6 8h12v3a6 6 0 0 1-5 6v4h-2v-4a6 6 0 0 1-5-6z"/></svg></span><span>App connection</span>';
 footer.append(editButton);if(connection)footer.append(connection);if(settings)footer.append(settings);
 const bottom=el('div',undefined,'desktop-menu-bottom');const version=el('small',window.XianVersionLabel);bottom.append(version);document.querySelector('.sidebar').append(bottom);
 collapse=button('',()=>{prefs.collapsed=!prefs.collapsed;save();applyBrand()},bottom);collapse.dataset.utility='true';collapse.title='Collapse / expand menu';collapse.setAttribute('aria-label','Collapse or expand menu');
}else collapse=el('button');
const customize=el('div',undefined,'editor-customize-actions');bar.append(customize);
actionIcon(button('Logo',()=>branding.open('logo'),customize),'M12 2 22 12 12 22 2 12Z M12 8l4 4-4 4-4-4Z').classList.add('editor-customize');
actionIcon(button('Hero image',()=>branding.open(location.hash==='#character'?'character':'hero'),customize),'M3 4h18v16H3z M3 17l5-5 4 4 5-6 4 5 M9 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0').classList.add('editor-customize');
const finish=el('div',undefined,'editor-finish-actions');bar.append(finish);
const saveButton=button('',()=>toggle(false),finish);saveButton.innerHTML=checkIcon+'<span>Save</span>';saveButton.setAttribute('aria-label','Save layout');saveButton.classList.add('editor-save');
let altDraft=null;
window.XianChecklistLayout={
 arrow:step=>toolSvg(step<0?"up":"down"),
 editAltOrder,
 signature:()=>JSON.stringify([prefs.checklistOrder||{},altDraft]),
 order(group,keys){const saved=group==='Alts'&&altDraft?altDraft:prefs.checklistOrder?.[group];return [...new Set([...(Array.isArray(saved)?saved:[]),...keys])].filter(k=>keys.includes(k))},
 move(group,keys,id,step){if(!editing||!['Daily','Weekly'].includes(group))return;const i=keys.indexOf(id),j=i+step;if(i<0||j<0||j>=keys.length)return;
  const next=[...keys];[next[i],next[j]]=[next[j],next[i]];(prefs.checklistOrder??={})[group]=next;save('Reordered '+group.toLowerCase()+' checklist');window.dispatchEvent(new Event('xian-checklist-layout'))}
};
function toggle(value=!editing){
const mark=value&&(!previewing||previewMarked);
previewing=false;backToEdit.hidden=true;editing=value;document.documentElement.classList.toggle('app-text-editing',mark);markTexts.setAttribute('aria-pressed',String(mark));if(!editing)save();if(editing){main.style.visibility="";delete document.documentElement.dataset.nativePage;bridge?.postMessage({action:"dashboard"});}document.documentElement.classList.toggle('dashboard-editing',editing);bar.hidden=!editing;editLabel();const settingsEdit=document.getElementById('toggleLayoutEdit');if(settingsEdit)settingsEdit.textContent=editing?'Save':'Edit layout';document.getElementById('hubSettingsDialog')?.close();scan();}
document.getElementById('toggleLayoutEdit')?.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();toggle();},true);if(document.getElementById('toggleLayoutEdit'))document.getElementById('toggleLayoutEdit').textContent='Edit layout';
const cards=()=>[...main.querySelectorAll('.card,.quick-track-card')].filter(c=>!c.closest('[data-editor-ui]')&&(!c.closest('[data-pin-source]')||c.matches('[data-pin-source]')));
function cardTitle(c){if(c.dataset.editorCardTitle)return c.dataset.editorCardTitle;if(c.classList.contains('app-text-block'))return (c.querySelector('h2,p')?.textContent.trim()||'Custom text').slice(0,70);if(c.id==='newsFeed')return 'News & Patchnotes';if(c.closest('section')?.id==='notes')return 'Notes';if(c.id==='gatherMapCard')return 'Gathering map';if(c.id==='dailyFarmRecommendation')return 'Best gathering pick';const heading=c.querySelector('h3,h2,.label,.metric-label,.stat-label,small');return (heading?[...heading.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join(' ').trim()||heading.textContent:c.getAttribute('aria-label')||'Card').trim().slice(0,70)}
function gridKey(parent){return parent.id||parent.dataset.layoutKey||parent.dataset.appRowId||[...parent.children].filter(n=>n.matches('.card,.quick-track-card')).map(n=>n.dataset.editKey).filter(Boolean).sort().join('|')}
function wrapHelp(label,input){
 const message='Automatically use fewer columns when the window gets narrower. Turn off to keep the chosen number of columns.';
 const tip=el('div',message,'wrap-help');tip.setAttribute('role','tooltip');
 tip.id='wrap-tip-'+(++serial);input.setAttribute('aria-description',message);
 let timer;
 function hide(){clearTimeout(timer);tip.remove();window.removeEventListener('scroll',hide,true);window.removeEventListener('resize',hide)}
 function show(){
  hide();
  timer=setTimeout(()=>{
   if(!editing||!label.isConnected||!label.getClientRects().length)return;
   document.body.append(tip);
   const r=label.getBoundingClientRect();
   tip.style.left=Math.max(8,Math.min(innerWidth-tip.offsetWidth-8,r.right-tip.offsetWidth))+'px';
   tip.style.top=(r.bottom+tip.offsetHeight+12<innerHeight?r.bottom+9:r.top-tip.offsetHeight-9)+'px';
   window.addEventListener('scroll',hide,true);window.addEventListener('resize',hide);
  },330);
 }
 label.onpointerenter=show;label.onpointerleave=hide;label.onpointerdown=hide;
 input.onfocus=()=>{if(input.matches(':focus-visible'))show()};input.onblur=hide;
 input.onkeydown=e=>{if(e.key==='Escape')hide()};
}
// A grid can name how many columns fit from which width on, widest first.
function columnStep(parent,width){return parent.dataset.columnSteps?JSON.parse(parent.dataset.columnSteps).find(([from])=>width>=from)?.[1]:0}
function columnPicker(parent){const label=el('div',undefined,'editor-column-control');label.append(el('span','Columns'));const select=el('select');select.setAttribute('aria-label','Columns for '+rowTitle(parent));for(const [v,t]of [['0','Auto'],['1','1'],['2','2'],['3','3'],['4','4'],['5','5']]){const o=el('option',t);o.value=v;select.append(o)}select.onchange=()=>{prefs.grids[gridKey(parent)]={...prefs.grids[gridKey(parent)],columns:Number(select.value)};save();scan()};label.append(select);const wrap=el('label',undefined,'editor-responsive-control'),check=el('input');check.type='checkbox';check.checked=prefs.grids[gridKey(parent)]?.responsive!==false;check.onchange=()=>{const setting=prefs.grids[gridKey(parent)]??={};setting.responsive=check.checked;if(!check.checked&&!setting.columns)setting.columns=Number(parent.dataset.editorColumns)||1;save('Row responsive setting');scan()};wrapHelp(wrap,check);wrap.append(check,el('span','Wrap to fit'));label.append(wrap);return label}
function siblingCards(c){return [...c.parentElement.children].filter(n=>n.matches('.card,.quick-track-card')).sort((a,b)=>(prefs.cards[a.dataset.editKey]?.order??(Number(getComputedStyle(a).order)||0))-(prefs.cards[b.dataset.editKey]?.order??(Number(getComputedStyle(b).order)||0)));}
// Arrows step over removed (invisible) items, so one press always moves the item past the next one you can see.
function shownInLayout(n){return !n.hasAttribute('data-editor-deleted')&&!n.hasAttribute('data-editor-row-deleted')&&!(n.dataset.energySource==='folded'&&joinedRows())&&getComputedStyle(n).display!=='none'}
// Home-energy.js shows its rows as one block, unless all card options are open.
function joinedRows(){return !document.documentElement.hasAttribute('data-energy-cards')}
function rowGroup(row){return row.dataset.energySource&&joinedRows()?rowPeers(row).filter(n=>['row','folded'].includes(n.dataset.energySource)):[row]}
function stepPast(list,item,d){const from=list.indexOf(item);let to=from+d;while(to>=0&&to<list.length&&!shownInLayout(list[to]))to+=d;if(to<0||to>=list.length)return false;list.splice(from,1);list.splice(list.indexOf(list[d>0?to-1:to])+(d>0?1:0),0,item);return true}
// Move the card, keeping the geometry and drop slots of both positions.
function swapCards(cards,a,b){
 if(!cards[a]||!cards[b])return;
 const ids=cards.map(n=>n.dataset.editKey);
 const first=ids[a],second=ids[b],swap=id=>id===first?second:id===second?first:id;
 const left=prefs.cards[first]??={},right=prefs.cards[second]??={};
 for(const prop of ['slot','span','split','beside','place']){
  const x=left[prop],y=right[prop];
  if(y==null)delete left[prop];else left[prop]=y;
  if(x==null)delete right[prop];else right[prop]=x;
 }
 for(const [i,id] of ids.entries()){
  const setting=prefs.cards[swap(id)]??={};
  setting.order=i;
  if(setting.beside)setting.beside=swap(setting.beside);
 }
 save('Moved '+cardTitle(cards[a]));scan();
 cards[a].scrollIntoView({block:'nearest',behavior:'instant'});
}
function cardArrows(visual,cells,locked=false){
 const positions=cells.map((cell,i)=>!locked&&shownInLayout(visual[i])?cell:null);
 const neighbours=window.XianDashboardLayout.neighbours(positions);
 visual.forEach((card,i)=>{
  const tools=card.querySelector(':scope>.edit-card-tools');
  if(!tools)return;
  const targets=neighbours[i]||{};
  for(const name of ['left','right','up','down']){
   const horizontal=name==='left'||name==='right';
   const others=horizontal?['left','right']:['up','down'];
   let control=tools.querySelector(':scope>[data-tool="'+name+'"]');
   const visible=others.some(d=>targets[d]!=null);
   if(!visible){if(control)control.hidden=true;continue}
   if(!control){
    control=button('',null,tools);iconTool(control,name,'Move '+name);
    tools.querySelector('label')?.before(control);
   }
   const next=targets[name],label='Move '+cardTitle(card)+' '+name;
   control.hidden=false;control.disabled=next==null;
   control.title=label;control.setAttribute('aria-label',label);
   control.onclick=()=>swapCards(visual,i,next);
  }
 });
}

const paddingOverrides=new WeakMap();
function measureTools(c){const a=c.querySelector(':scope>.edit-card-tools'),b=c.querySelector(':scope>.edit-row-tools');// A card that is its own row shows both toolbars on one line.
const ha=a?.getBoundingClientRect().height||0,hb=b?.getBoundingClientRect().height||0;const space=(a&&b?Math.max(ha,hb):ha+hb)+16;c.style.setProperty('--editor-card-space',space+'px');c.style.setProperty('--editor-row-space','8px');if(editing){if(!paddingOverrides.has(c))paddingOverrides.set(c,{value:c.style.getPropertyValue('padding-top'),priority:c.style.getPropertyPriority('padding-top')});c.style.setProperty('padding-top',space+'px','important')}else if(paddingOverrides.has(c)){const old=paddingOverrides.get(c);if(old.value)c.style.setProperty('padding-top',old.value,old.priority);else c.style.removeProperty('padding-top');paddingOverrides.delete(c)}}
const toolObserver=new ResizeObserver(entries=>{for(const e of entries){const c=e.target.parentElement;if(c?.matches('.card,.quick-track-card'))measureTools(c)}});
function stackGrid(parent){
 if(parent.matches('section'))return false;
 const count=prefs.grids[gridKey(parent)]?.columns||Number(parent.dataset.defaultColumns);
 return count===1||(!count&&parent.querySelectorAll(':scope>.card,:scope>.quick-track-card').length===1);
}
function unpair(id){
 removeBelow(id);
 for(const [key,setting] of Object.entries(prefs.cards)){
  if(key===id||setting.beside===id){delete setting.beside;delete setting.place}
 }
}
function setCardWidth(c,value){
 const id=c.dataset.editKey,parent=c.parentElement,setting=prefs.cards[id]??={};
 unpair(id);
 if(stackGrid(parent)){
  setting.split=Number(value)||1;delete setting.span;
 }else{
  setting.span=value==='full'?'full':Number(value);
  const grid=prefs.grids[gridKey(parent)]??={};
  if(Number(value)>(grid.columns||Number(parent.dataset.defaultColumns)||5))grid.columns=Number(value);
 }
 save('Changed card width');scan();
}
function stackHole(parent,cell){
 const empty=el('div',undefined,'editor-empty-slot');
 empty.dataset.editorUi='true';empty.setAttribute('aria-label','Empty column '+(cell.place+1));
 empty.append(el('span','Drop a card here'));
 empty.style.gridColumn=cell.column+' / span '+cell.span;
 empty.style.gridRow=String(cell.row+1);
 empty.style.marginInline=cell.left+'px '+cell.right+'px';
 const allowed=()=>editing&&drag&&drag.parentElement===parent&&drag.dataset.editKey!==cell.host;
 empty.ondragover=e=>{if(allowed()){e.preventDefault();empty.classList.add('editor-drop-active')}};
 empty.ondragleave=()=>empty.classList.remove('editor-drop-active');
 empty.ondrop=e=>{
  if(!allowed())return;
  e.preventDefault();e.stopPropagation();
  const id=drag.dataset.editKey;drag=null;unpair(id);
  Object.assign(prefs.cards[id]??={},{beside:cell.host,place:cell.place,split:1});
  save('Placed card beside another');scan();
 };
 parent.append(empty);
}
function assignCardKeys(list){
 const seen=new Map(),used=new Set(list.map(c=>c.dataset.editKey).filter(Boolean));
 for(const c of list){let id=c.dataset.editKey;if(!id){const section=c.closest('section')?.id||'home';const base=c.id||c.dataset.layoutItem||section+'-'+cardTitle(c).toLowerCase().replace(/[^a-z0-9]+/g,'-');let n=seen.get(base)||0;while(used.has(base+"-"+n))n++;seen.set(base,n+1);id=c.dataset.editKey=base+'-'+n;}}
}
function bossLimitTool(tools){
 let select=tools.querySelector('.home-boss-limit');
 if(!select){
  select=el('select',undefined,'home-boss-limit');
  select.setAttribute('aria-label','Field bosses shown on Home');
  select.title='Active bosses appear first, even above this limit. Choose bosses on the Field Bosses page.';
  select.add(new Option('All bosses','0'));
  for(let i=1;i<=20;i++)select.add(new Option(i+(i===1?' boss':' bosses'),String(i)));
  select.onchange=()=>{
   prefs.homeBossLimit=Number(select.value);
   window.XianHomeBossLimit=prefs.homeBossLimit;
   save('Field bosses shown on Home');
   window.dispatchEvent(new Event('xian-home-boss-limit'));
  };
  tools.append(select);
 }
 select.value=String(window.XianHomeBossLimit);
}
function scan(){
 window.XianHomeBossLimit=prefs.homeBossLimit??0;
 window.dispatchEvent(new Event('xian-checklist-layout'));
let layoutChanged=false;const list=cards(),parents=new Set(main.querySelectorAll('.app-widget-row'));assignCardKeys(list);for(const c of list){const id=c.dataset.editKey;
if(c.matches('.quick-track-card')){if(editing&&c.hasAttribute('href')){c.dataset.editorHref=c.getAttribute('href');c.removeAttribute('href');}else if(!editing&&c.dataset.editorHref){c.setAttribute('href',c.dataset.editorHref);delete c.dataset.editorHref;}}const setting=prefs.cards[id]||{};c.classList.toggle('editor-hidden-card',!!setting.hidden);c.classList.toggle('editor-edit-card',editing);if(setting.hidden)c.style.setProperty('display','none','important');else if(c.dataset.editorHid)c.style.removeProperty('display');c.dataset.editorHid=setting.hidden?'1':'';
if(setting.order!==undefined)c.style.order=String(setting.order);else if(c.id==='gatherMapCard')c.style.order='-1';else c.style.removeProperty('order');parents.add(c.parentElement);
let tools=c.querySelector(':scope>.edit-card-tools');if(!tools){tools=el('div',undefined,'edit-card-tools');tools.dataset.editorUi='true';tools.addEventListener('click',e=>e.stopPropagation());const grip=button('⠿ Move',()=>{},tools);grip.draggable=true;grip.setAttribute('aria-label','Drag '+cardTitle(c));grip.ondragstart=e=>{drag=c;e.dataTransfer.setData('text/plain',id);e.stopPropagation()};grip.ondragend=()=>drag=null;const label=el('label');const check=document.createElement('input');check.type='checkbox';check.setAttribute('aria-label','Show '+cardTitle(c));check.onchange=()=>{(prefs.cards[id]??={}).hidden=!check.checked;save();scan()};label.append(check,el('span','Show'));tools.append(label);c.prepend(tools);toolObserver.observe(tools);c.addEventListener('dragover',e=>{if(editing&&drag&&drag.parentElement===c.parentElement)e.preventDefault()});c.addEventListener('drop',e=>{if(!editing||!drag||drag===c||drag.parentElement!==c.parentElement)return;e.preventDefault();const peers=siblingCards(c);const from=peers.indexOf(drag),to=peers.indexOf(c);unpair(drag.dataset.editKey);peers.splice(from,1);peers.splice(to,0,drag);peers.forEach((n,i)=>Object.assign(prefs.cards[n.dataset.editKey]??={},{order:i,slot:undefined}));drag=null;save();scan()});}
ticketEditor.attach(c,tools);
if(!tools.querySelector('.editor-width-control select')&&!c.parentElement.matches('section')){const label=el('label',undefined,'editor-width-control');label.append(el('span','Width'));const select=el('select');select.setAttribute('aria-label','Width of '+cardTitle(c));for(const [v,t]of [['1','1 col'],['2','2 cols'],['3','3 cols'],['4','4 cols'],['5','5 cols'],['full','Full']]){const o=el('option',t);o.value=v;select.append(o)}select.onchange=()=>setCardWidth(c,select.value);label.append(select);tools.append(label)}const widthControl=tools.querySelector('.editor-width-control select');
if(widthControl){
 const stacked=stackGrid(c.parentElement);
 if(stacked&&setting.beside&&!widthControl.querySelector('[value=joined]')){
  const option=new Option('Joined','joined');option.disabled=true;option.hidden=true;widthControl.add(option);
 }
 widthControl.value=String(stacked?(setting.beside?'joined':setting.split||1):setting.span||1);
 widthControl.title=stacked?'Split this row into columns':'Card width in columns';
 widthControl.querySelector('[value=full]').hidden=stacked;
}
if(c.id==='field-bosses')bossLimitTool(tools);
stackTools(c,tools);tools.hidden=!editing;tools.querySelector('input').checked=!setting.hidden;
}
for(const c of measured)if(!c.isConnected||!c.parentElement.matches('[data-editor-grid]'))clearPile(c);
for(const parent of parents){
 const children=[...parent.children].filter(c=>c.matches('.card,.quick-track-card')&&!prefs.deletedWidgets?.[c.dataset.editKey]);if((!children.length&&!parent.matches('.app-widget-row'))||parent.matches('section')||parent.dataset.layoutManual==='true')continue;
 const width=parent.clientWidth;if(!width)continue;
 const eclipse=document.documentElement.hasAttribute('data-eclipse-nav');
 const minWidth=Number(parent.dataset.minWidth)||(eclipse&&parent.dataset.layoutKey==='checklist-resources'?206:parent.dataset.columnSteps?120:parent.classList.contains('overview-grid')?(eclipse?159:180):parent.matches('.home-world-grid,.desktop-events,.ech-row')?330:parent.classList.contains('overview-quick-trackers')?220:parent.classList.contains('news-feed')?360:270);
 const unreadFirst=parent.dataset.unreadFirst==='true';
 const requested=prefs.grids[gridKey(parent)]?.columns||columnStep(parent,width)||Number(parent.dataset.defaultColumns)||0,allCards=unreadFirst?children:[...children].sort((a,b)=>(Number(getComputedStyle(a).order)||0)-(Number(getComputedStyle(b).order)||0));
 const groups=window.XianDashboardLayout.columnGroups(allCards.map(c=>({id:c.dataset.editKey,under:unreadFirst?null:prefs.cards[c.dataset.editKey]?.under,depth:prefs.cards[c.dataset.editKey]?.depth,hidden:!shownInLayout(c)})));
 const visual=groups.roots.map(i=>allCards[i]);
 const grouped=new Set();
 const stacks=visual.map((card,i)=>{
  const members=groups.members.get(groups.roots[i]);
  if(!members)return [card];
  const list=[card,...members.map(j=>allCards[j])];list.forEach(c=>grouped.add(c));return list;
 });
 for(const c of allCards)if(!grouped.has(c))clearPile(c);
 const vertical=stackGrid(parent);
 const stack=vertical&&visual.some(c=>prefs.cards[c.dataset.editKey]?.split>1);
 const layout=stack?window.XianDashboardLayout.splitRows(width,visual.map(c=>({...prefs.cards[c.dataset.editKey],id:c.dataset.editKey})),prefs.grids[gridKey(parent)]?.responsive!==false):window.XianDashboardLayout.fit(width,minWidth,visual.map(c=>({span:prefs.cards[c.dataset.editKey]?.span||window.XianPhoneScenes.span(c)||1,slot:unreadFirst?undefined:prefs.cards[c.dataset.editKey]?.slot})),requested,prefs.grids[gridKey(parent)]?.responsive!==false,unreadFirst);
 const signature=width+'|'+JSON.stringify(layout)+'|'+visual.map(c=>c.dataset.editKey+':'+!!prefs.cards[c.dataset.editKey]?.hidden).join(',');if(parent.dataset.editorLayout!==signature){layoutChanged=true;parent.dataset.editorLayout=signature}parent.dataset.editorColumns=String(stack?1:layout.columns);parent.dataset.editorGrid='true';
 const gap=parent.classList.contains('ech-row')?'var(--eh-space,16px)':'16px';
 for(const [property,value]of Object.entries({display:'grid','grid-template-columns':'repeat('+layout.columns+',minmax(0,1fr))','grid-template-areas':'none','align-items':'stretch',gap:stack?'16px 0':gap}))parent.style.setProperty(property,value,'important');
 stacks.forEach((list,i)=>{for(const c of list){const cell=layout.cells[i];for(const p of ['flex','width','grid-area'])c.style.removeProperty(p);c.style.setProperty('grid-column',cell.column+' / span '+cell.span,'important');c.style.setProperty('grid-row',String(cell.row+(editing?1:0)),'important');c.style.setProperty('min-width','0','important');c.style.setProperty('margin',stack?'0 '+(cell.right||0)+'px 0 '+(cell.left||0)+'px':'0','important');c.toggleAttribute('data-split-card',!!stack&&cell.span<layout.columns);if(list.length>1)c.style.setProperty('margin-top','var(--pile-offset,0px)','important')}
  if(list.length>1)placePile(list,layout.cells[i].span<layout.columns);
 });
 if(editing)cardArrows(visual,layout.cells,unreadFirst);
 // A spacing control on a stacked card operates on its whole visual row.
 const rowOwners=new Map();
 visual.forEach((card,i)=>{
  const cell=layout.cells[i];
  if(vertical&&cell.column===1)rowOwners.set(cell.row,card.dataset.editKey);
 });
 visual.forEach((card,i)=>{
  const cell=layout.cells[i],owner=rowOwners.get(cell.row);
  for(const member of stacks[i].slice(1)){
   if(owner){member.dataset.stackGap='stack:'+owner;member.dataset.stackLast=String(cell.row===layout.rows);stackSpacing(member)}
   else delete member.dataset.stackGap;
  }
  if(owner){
   card.dataset.stackGap='stack:'+owner;
   card.dataset.stackLast=String(cell.row===layout.rows);
   stackSpacing(card);
  }else delete card.dataset.stackGap;
  const actions=card.querySelector(':scope>.edit-card-tools');
  if(!actions||card.hasAttribute('data-row-key'))return;
  const gapTool=actions.querySelector('.tx-gap-button');
  if(!owner)gapTool?.remove();
  else if(editing&&!gapTool)addGapButton(card,actions,cardTitle(card),false);
 });
 if(parent.dataset.layoutKey==='checklist-panels' && !editing && layout.columns===2 && visual.length===4
    && visual.every(c=>!Object.keys(prefs.cards[c.dataset.editKey]||{}).length) && !prefs.grids[gridKey(parent)]?.columns){
  const slots={'checklist-daily':[1,'1'],'checklist-weekly':[2,'1 / span 3'],'checklist-entries-keys':[1,'2'],'checklist-character':[1,'3']};
  if(visual.every(c=>slots[c.dataset.editKey]))for(const c of visual){
   const [col,row]=slots[c.dataset.editKey];c.style.setProperty('grid-column',String(col),'important');c.style.setProperty('grid-row',row,'important');c.style.alignSelf='start';
  }
 }
 const placeholderSignature=signature+'|'+editing;if(parent.dataset.placeholderSignature!==placeholderSignature){parent.dataset.placeholderSignature=placeholderSignature;parent.querySelectorAll(':scope>.editor-empty-slot').forEach(n=>n.remove());
 if(editing&&stack){for(const cell of layout.holes)stackHole(parent,cell)}else if(editing){const holes=new Set(layout.empty);visual.forEach((c,i)=>{if(prefs.cards[c.dataset.editKey]?.hidden)for(let j=0;j<layout.cells[i].span;j++)holes.add(layout.cells[i].slot+j)});for(const slot of holes){const empty=el('div',undefined,'editor-empty-slot');empty.dataset.editorUi='true';empty.setAttribute('aria-label','Empty column '+(slot%layout.columns+1));empty.append(el('span','Drop a card here'));empty.style.gridColumn=String(slot%layout.columns+1);empty.style.gridRow=String(Math.floor(slot/layout.columns)+2);empty.ondragover=e=>{const source=drag||(rowDrag?.matches('.card,.quick-track-card')?rowDrag:null);if(source&&source.closest('section')===parent.closest('section')){e.preventDefault();empty.classList.add('editor-drop-active')}};empty.ondragleave=()=>empty.classList.remove('editor-drop-active');empty.ondrop=e=>{const c=drag||(rowDrag?.matches('.card,.quick-track-card')?rowDrag:null);if(!c)return;e.preventDefault();e.stopPropagation();drag=rowDrag=null;if(c.closest('section')===parent.closest('section'))moveInto(c,parent,slot)};if(parent.matches('.app-widget-row'))slot57(empty,parent,slot);parent.append(empty)}}
 } const picker=parent.querySelector(':scope>.edit-row-tools .editor-column-control select');if(picker)picker.value=String(requested);
}
scanRows();for(const c of list){measureTools(c)}if(layoutChanged)requestAnimationFrame(()=>window.dispatchEvent(new Event('xian-layout-change')));
}
// A changing timer or price inside a card does not change the dashboard layout.
const layoutParts='.card,.quick-track-card,[data-layout-item],[data-app-row-id],[data-row-key],.grid,.news-filter-row,.app-widget-row';
function layoutMutation(record){
 if(record.target.closest?.('[data-editor-ui]'))return false;
 for(const nodes of [record.addedNodes,record.removedNodes])for(const node of nodes){
  if(node.nodeType!==1||node.hasAttribute('data-editor-ui'))continue;
  if(editing||node.matches(layoutParts)||node.firstElementChild&&node.querySelector(layoutParts))return true;
 }
 return false;
}
let pending;new MutationObserver(records=>{
 if(!records.some(layoutMutation))return;
 clearTimeout(pending);pending=setTimeout(scan,100);
}).observe(main,{childList:true,subtree:true});
window.addEventListener('hashchange',()=>{requestAnimationFrame(()=>{scan();notifyBounds()})});window.addEventListener('resize',()=>{scan();applyBrand()});
let sentAppearance;
function mirrorAppearance(){
 const eclipse=document.documentElement.hasAttribute('data-eclipse-color'),modern=key===eclipseKey,collapsed=!!prefs.collapsed;
 const signature=[eclipse,modern,collapsed].join('/');
 if(signature===sentAppearance)return;
 sentAppearance=signature;
 bridge?.postMessage({action:'startup-appearance',eclipse,modern,collapsed});
}
function applyBrand(){mirrorAppearance();const compact=!!prefs.collapsed||innerWidth<=760;document.documentElement.classList.toggle('desktop-menu-collapsed',compact);collapse.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(compact?'m9 6 6 6-6 6':'m15 6-6 6 6 6')+'"/></svg>';collapse.setAttribute('aria-expanded',String(!compact));branding.apply();const heroTitle=document.querySelector('.hero-copy h1');if(heroTitle){const title=displayText(textSettings('hero-title'),defaultHeroTitle);if(heroTitle.textContent!==title)heroTitle.textContent=title;heroTitle.style.whiteSpace='pre-line';for(const [prop,v]of [['font-size',prefs.heroTypography?.size?prefs.heroTypography.size+'px':null],['font-weight',prefs.heroTypography?.weight]]){if(v)heroTitle.style.setProperty(prop,String(v),'important');else heroTitle.style.removeProperty(prop)}heroTitle.hidden=!!prefs.heroTypography?.hidden;}if(textDraft?.id==='hero-title')applyTexts('hero-title');requestAnimationFrame(notifyBounds)}
const dialog=document.createElement('dialog');dialog.className='dashboard-customize-dialog';dialog.dataset.editorUi='true';document.body.append(dialog);
const branding=window.XianBranding.create({prefs,save,el,button,dialog,dialogStart,frameDialog});window.XianBrandingLive={get prefs(){return prefs},save,branding};window.addEventListener('armory-edit-banner',()=>branding.open('character'));
window.addEventListener('home-edit-banner',()=>branding.open('hero'));
// Rows keep their existing containers, listeners and card state.
const rowDefaults=new Map();let rowDrag=null;
function rowTitle(row){if(row.dataset.editorRowTitle)return row.dataset.editorRowTitle;if(row.classList.contains('news-filter-row'))return 'News filters';if(row.classList.contains('desktop-events'))return 'Events & field bosses';if(row.dataset.layoutKey==='app-sync-widgets')return 'Sync widgets';if(row.classList.contains('market-hero-grid'))return 'Map & gathering pick';return ({'energy-cards':'Energy & progress','server-widgets':'Events, bosses & server','quick-trackers':'Tickets & Arcana','gather-pick':'Gathering recommendation'})[row.dataset.layoutItem]||cardTitle(row)}
function rowPeers(row){return [...row.parentElement.children].filter(n=>n.dataset.rowKey)}
function saveRows(parent,rows){prefs.rows[parent.id]=rows.map(n=>n.dataset.rowKey);save();scan()}
function rowPast(row,delta){const rows=rowPeers(row),group=rowGroup(row);let to=rows.indexOf(row)+delta;while(rows[to]&&(group.includes(rows[to])||!shownInLayout(rows[to])))to+=delta;return rows[to]||null}
function placeRow(row,target,after){const group=rowGroup(row),rows=rowPeers(row).filter(n=>!group.includes(n));rows.splice(rows.indexOf(target)+(after?1:0),0,...group);saveRows(row.parentElement,rows)}
function moveRow(row,delta){const target=rowPast(row,delta);if(target)placeRow(row,target,delta>0)}
const canDropRow=row=>editing&&!!rowDrag&&rowDrag.parentElement===row.parentElement&&!rowGroup(row).includes(rowDrag);
function dropRow(row){if(!canDropRow(row))return;const peers=rowPeers(row),after=peers.indexOf(rowDrag)<peers.indexOf(row),from=rowDrag;rowDrag=null;placeRow(from,row,after)}
function rowOrder(parent,rows){
 // Eclipse cards must never renumber legacy Home rows. The saved order is
 // authoritative after the first move. Undo can restore a pre-Eclipse order
 // while the actual DOM is still in the edited order.
 let index=0;
 const eclipse=[];
 for(const row of rows){
  if(row.dataset.echOrder!==undefined){eclipse.push(row);continue}
  row.dataset.rowKey ||= row.dataset.layoutItem||row.id||parent.id+'-'+index;
  index++;
 }
 if(!rowDefaults.has(parent.id))rowDefaults.set(parent.id,rows.filter(r=>r.dataset.echOrder===undefined).map(r=>r.dataset.rowKey));
 let order=prefs.rows[parent.id]||rowDefaults.get(parent.id);
 if(eclipse.length){
  const missing=eclipse.filter(row=>!order.includes(row.dataset.rowKey));
  if(missing.length)order=[...missing.sort((a,b)=>a.dataset.echOrder-b.dataset.echOrder).map(row=>row.dataset.rowKey),...order];
 }
 // Keep the new balances beside the tickets on pre-existing custom Home layouts.
 if(parent.id==='overview'&&order.includes('quick-trackers')&&!order.includes('home-wallet')){
  order=[...order];order.splice(order.indexOf('quick-trackers')+1,0,'home-wallet');
 }
 return order;
}
// A row can have a heading above its cards. Its own grid is marked with data-row-grid.
const rowGrid=row=>row.querySelector(':scope>[data-row-grid]')||row;
function scanRows(){for(const parent of main.querySelectorAll('section.section,#season-preparation,#checklist-board')){
 const rows=[...parent.children].filter(n=>!n.hasAttribute('data-editor-ui')&&(n.matches('.card,[data-layout-item],[data-app-row-id],[data-row-key],.grid,.news-filter-row')||!!n.querySelector(':scope>.card,:scope>.quick-track-card')));if(rows.length<2&&!rows.some(r=>r.matches('[data-app-row-id],[data-row-key]')||!r.matches('.card')&&r.querySelectorAll(':scope>.card,:scope>.quick-track-card').length>1))continue;
 const order=rowOrder(parent,rows);
 const sorted=[...rows].sort((a,b)=>{const ai=order.indexOf(a.dataset.rowKey),bi=order.indexOf(b.dataset.rowKey);return (ai<0?1e6:ai)-(bi<0?1e6:bi)});
 if(sorted.some((r,i)=>r!==rows[i])){let anchor=document.createComment('row-order');rows[0].before(anchor);for(const row of sorted){anchor.after(row);anchor=row}for(const n of [...parent.childNodes])if(n.nodeType===8&&n.textContent==='row-order')n.remove()}
 for(const row of rows){const group=!row.matches('.card');row.classList.toggle('editor-row-group',group&&editing);let tools=row.querySelector(':scope>.edit-row-tools');
 if(!tools){tools=el('div',undefined,'edit-row-tools');tools.dataset.editorUi='true';tools.addEventListener('click',e=>e.stopPropagation());const handle=button('⠿ Row',()=>{},tools);handle.draggable=true;handle.setAttribute('aria-label','Drag row '+rowTitle(row));handle.ondragstart=e=>{rowDrag=row;e.stopPropagation();e.dataTransfer.setData('text/plain',row.dataset.rowKey)};handle.ondragend=()=>rowDrag=null;button('↑',()=>moveRow(row,-1),tools).setAttribute('aria-label','Move row '+rowTitle(row)+' up');button('↓',()=>moveRow(row,1),tools).setAttribute('aria-label','Move row '+rowTitle(row)+' down');tools.append(el('span',rowTitle(row)));row.prepend(tools);if(!group)toolObserver.observe(tools);
 row.addEventListener('dragover',e=>{if(canDropRow(row))e.preventDefault()});row.addEventListener('drop',e=>{if(!canDropRow(row))return;e.preventDefault();e.stopPropagation();dropRow(row)})}
 // Cards can arrive after the row itself, so the column choice is added as soon as there is something to arrange.
 if(group&&!tools.querySelector('.editor-column-control')&&(row.matches('.app-widget-row')||rowGrid(row).querySelector(':scope>.card,:scope>.quick-track-card')))tools.append(columnPicker(rowGrid(row)));
 tools.hidden=!editing;
 if(editing){
  const shown=sorted.filter(shownInLayout);
  const position=shown.indexOf(row);
  const [,up,down]=tools.querySelectorAll(':scope>button');
  if(up)up.disabled=position<=0;
  if(down)down.disabled=position<0||position===shown.length-1;
 }
 const picker=tools.querySelector('.editor-column-control select');if(picker)picker.value=String(prefs.grids[gridKey(rowGrid(row))]?.columns||0);
 }
}}
// The block on Home offers these tools on its own parts and asks here for every change, so Undo and Save stay the same.
window.XianLayoutEdit={
 moveRow,canMoveRow:(row,delta)=>!!rowPast(row,delta),
 dragRow(row){rowDrag=row},canDropRow,dropRow,rescan:()=>scan(),
 arrange(list,card){
  const id=card.dataset.editKey;if(!editing||!id)return;
  unpair(id);
  [...list,...siblingCards(card).filter(n=>!list.includes(n))].forEach((n,i)=>Object.assign(prefs.cards[n.dataset.editKey]??={},{order:i,slot:undefined}));
  save('Moved '+cardTitle(card));scan();
 }
};
// Only applied card pictures are mirrored to the paired phone. Recents and favourites stay local.
const ticketEditor=(()=>{
 const assets=branding.ticketImages;
 const cards=[...main.querySelectorAll('#overview .quick-track-card[data-progress]')];
 const originals=new Map(), rendered=new WeakMap(), sizes=new WeakMap();
 const defaults={titleSize:13,titleWeight:600,valueSize:12,valueWeight:700,icon:16};
 const photoDefaults={x:50,y:50,zoom:100,opacity:80,brightness:100,saturation:100};
 // Picture cards on the Checklist have a place and blend of their own. Only the original artwork follows Home.
 const isScene=c=>!!c.dataset.scene,scenePart=c=>c.querySelector('.ck-pic');
 // An emblem is the small picture of the first cards. It has a glow behind it, a photo has a shade under the text.
 const emblem=c=>c.querySelector('.ck-picture'),sceneDefaults={...photoDefaults,opacity:100,shade:100,glow:100};
 const stock=c=>isScene(c)?{...sceneDefaults,x:+scenePart(c).dataset.x,y:+scenePart(c).dataset.y}:{...photoDefaults,opacity:c.dataset.progress==='arcana'?60:72};
 const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
 const fileKey=k=>typeof k==='string' && /^ticket-v-(?:private-)?[a-z0-9]+-[a-z0-9]+$/.test(k);
 const picture=c=>isScene(c)?window.XianPhoneScenes.picture(prefs.checklistPictures?.[c.dataset.scene],c.dataset.scene):prefs.ticketPictures?.[c.dataset.progress]||{};
 const title=c=>isScene(c)?c.dataset.editorCardTitle:c.querySelector(':scope>span small').textContent.trim();
 const data=src=>new Promise((resolve,reject)=>{
  const img=new Image();
  img.onload=()=>resolve({url:src,w:img.naturalWidth,h:img.naturalHeight});
  img.onerror=()=>reject(new Error('Cannot open this image.'));
  img.src=src;
 });
 async function fromBlob(blob){
  const url=URL.createObjectURL(blob);
  try{return await data(url)}catch(e){URL.revokeObjectURL(url);throw e}
 }
 function release(pic){if(pic?.url.startsWith('blob:'))URL.revokeObjectURL(pic.url)}
 function setType(c,style){
  for(const [key,fallback] of Object.entries(defaults)){
   const n=Number(style?.[key])||fallback;
   c.style.setProperty('--tk-'+key,n+(key.endsWith('Weight')?'':'px'));
  }
 }
 function paint(c,pic,v){
  if(!pic)return;
  const w=c.clientWidth,h=c.clientHeight;
  const scale=Math.max(w/pic.w,h/pic.h)*v.zoom/100;
  const width=Math.ceil(pic.w*scale-1e-6),height=Math.ceil(pic.h*scale-1e-6);
  const props={photo:'url("'+pic.url+'")',width:width+'px',height:height+'px',
   x:v.x+'%',y:v.y+'%',zoom:v.zoom/100,opacity:v.opacity/100,brightness:v.brightness/100,saturation:v.saturation/100};
  for(const [k,value] of Object.entries(props))c.style.setProperty('--tk-'+k,value);
  c.classList.add('tk-card');
  if(typeof v.mono==='boolean')c.dataset.tkMono=v.mono?'on':'off';else delete c.dataset.tkMono;
  return {dx:width-w,dy:height-h};
 }
 // The same crop as above, written in percentages so the card can change size without a new measurement.
 function paintScene(c,pic,v,own){
  const n=scenePart(c),zoom=v.zoom/100,art=n.parentElement,small=emblem(c),filter=v.brightness===100&&v.saturation===100?'':'brightness('+v.brightness/100+') saturate('+v.saturation/100+')';
  if(small){
   art.toggleAttribute('data-own',own);
   if(!own){
    n.removeAttribute('style');art.style.setProperty('--ck-glow-part',v.glow/100);art.style.setProperty('--ck-glow-x',v.x+'%');
    Object.assign(small.style,{left:v.x+'%',translate:'0 '+(v.y-50)*2+'px',scale:String(zoom),opacity:String(v.opacity/100),filter});
    return {dx:-art.clientWidth,dy:-200};
   }
  }
  art.style.setProperty('--ck-shade',v.shade/100);
  Object.assign(n.style,{inset:'auto',width:v.zoom+'%',height:v.zoom+'%',left:(1-zoom)*v.x+'%',top:(1-zoom)*v.y+'%',
   backgroundImage:'url("'+pic.url+'")',backgroundPosition:v.x+'% '+v.y+'%',opacity:String(v.opacity/100),filter});
  if(!pic.w)return null;
  const w=n.parentElement.clientWidth,h=n.parentElement.clientHeight,scale=Math.max(w/pic.w,h/pic.h)*zoom;
  return {dx:pic.w*scale-w,dy:pic.h*scale-h};
 }
 const photoOf=key=>window.XianPhoneScenes.photo(key)||assets.read(key);
 const scenes=new WeakMap();
 async function drawScene(c){
  const v={...stock(c),...picture(c)},key=fileKey(v.selected)?v.selected:null,turn={key};
  const before=scenes.get(c);turn.pic=before?.key===key?before.pic:null;scenes.set(c,turn);
  if(key&&!turn.pic){
   // Until the photo is read the card keeps what it showed.
   try{turn.pic=await fromBlob(await photoOf(key))}catch{/* An unavailable photo falls back to the original artwork. */}
   if(scenes.get(c)!==turn){release(turn.pic);return}
  }
  const src=scenePart(c).dataset.src;
  if(turn.pic||src)paintScene(c,turn.pic||{url:src},v,!!turn.pic);
  // A copy on Home may still show the old photo for a moment.
  if(before?.pic&&before.pic!==turn.pic)setTimeout(()=>release(before.pic),4000);
 }
 window.XianScenes={paint(c){drawScene(c);return true},open,redraw(){drawScenes()},reset(){delete prefs.checklistPictures;save('Reset the pictures on the Checklist');drawScenes();assets.prune().catch(()=>{})},changed:()=>Object.keys(prefs.checklistPictures||{}).length>0};
 const drawScenes=()=>{for(const c of main.querySelectorAll('[data-scene]'))drawScene(c)};
 const resize=new ResizeObserver(entries=>{
  for(const {target:c} of entries){
   if(!c.clientWidth)continue;
   if(!editing)sizes.set(c,c.offsetWidth);
   paint(c,rendered.get(c),{...stock(c),...picture(c)});
  }
 });
 const sharedKeys=new Map();
 let revision=0;
 // Use the private image store for the selected photos of Home and the Checklist, including pre-update choices.
 async function sharePictures(rev){
  const content=window.XianContent;
  if(!content||window.XianPrivate?.status().role!=='pc'||!cards.length)return;
  const photos=content.tickets(),chosen=new Map([...cards.map(c=>[c.dataset.progress,picture(c)]),...Object.entries(prefs.checklistPictures||{}).map(([id,v])=>['checklist-'+id,v||{}])]);
  for(const id of Object.keys(photos))if(!chosen.has(id))delete photos[id];
  for(const [id,v] of chosen){
   if(!fileKey(v.selected)){delete photos[id];sharedKeys.delete(id);continue}
   const previous=sharedKeys.get(id);
   if(previous?.key===v.selected&&photos[id]?.image===previous.image){
    photos[id]={...v,image:previous.image};continue;
   }
   try{
    const blob=await assets.read(v.selected);
    if(rev!==revision)return;
    if(blob){
     const image=await content.storePhoto(blob);
     if(rev!==revision)return;
     sharedKeys.set(id,{key:v.selected,image});
     photos[id]={...v,image};
    }
   }catch{/* Keep the last working picture when local storage is unavailable. */}
  }
  if(rev===revision)content.publishTickets(photos);
 }
 async function reload(){
  const rev=++revision;
  drawScenes();
  sharePictures(rev).catch(()=>{});
  await Promise.all(cards.map(async c=>{
   setType(c,prefs.ticketStyle);
   const v={...stock(c),...picture(c)};
   let pic;
   try{
    if(fileKey(v.selected))pic=await fromBlob(await assets.read(v.selected));
   }catch{/* An unavailable photo falls back to the original artwork. */}
   pic??=await originals.get(c);
   if(rev!==revision){release(pic);return}
   const previous=rendered.get(c);
   rendered.set(c,pic);paint(c,pic,v);
   if(previous!==pic)release(previous);
  }));
 }
 for(const c of cards){
  const src=c.querySelector(':scope>img')?.src||'assets/xian-app-arcana.webp';
  originals.set(c,data(src).catch(()=>null));resize.observe(c);
 }
 reload();
 function attach(c,tools){
  if(!originals.has(c)&&!isScene(c)||tools.querySelector('[data-tool=picture]'))return;
  const b=button('',e=>{e.preventDefault();open(c)},tools);
  b.className='editor-icon';b.dataset.tool='picture';b.title='Edit '+title(c)+' image';
  b.setAttribute('aria-label',b.title);
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m4 18 5-5 3 3 4-5 5 6"/></svg>';
 }
 function open(c){
  const scene=isScene(c),small=scene&&!!emblem(c),store=scene?'checklistPictures':'ticketPictures';
  const id=scene?c.dataset.scene:c.dataset.progress, saved=picture(c);
  const v={...stock(c),...saved}, style={...defaults,...prefs.ticketStyle};
  const modal=el('dialog',undefined,'tk-editor');window.XianPhoneScenes.sheet(modal,()=>close.click());modal.id='tk-editor';
  modal.dataset.editorUi='true';modal.setAttribute('aria-labelledby','tk-title');
  const head=el('header'),h=el('h2','Edit '+title(c)+' image');h.id='tk-title';head.append(h);
  const close=button('',()=>modal.close(),head);
  close.setAttribute('aria-label','Close');
  close.innerHTML='<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  const frame=el('div',undefined,'tk-frame'),copy=scene?c.cloneNode(true):el('div',undefined,'tk-card tk-preview');
  const text=scene?null:c.querySelector(':scope>span').cloneNode(true),ring=scene?null:c.querySelector(':scope>i').cloneNode(true);
  if(scene){copy.removeAttribute('style');for(const k of ['editKey','scene','rowKey','pinLook'])delete copy.dataset[k];copy.classList.remove('card','editor-edit-card');copy.classList.add('tk-scene');for(const k of ['role','tabindex','aria-expanded','aria-controls'])copy.removeAttribute(k);copy.querySelector('.ck-n').style.setProperty('font-size',getComputedStyle(c.querySelector('.ck-n')).fontSize,'important')}
  else copy.append(text,ring);
  copy.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
  copy.querySelectorAll('[data-app-text-key]').forEach(n=>n.removeAttribute('data-app-text-key'));
  copy.querySelectorAll('[data-editor-ui]').forEach(n=>n.remove());
  const poster=!scene&&window.XianHomeEnergy?.frame?.(c)||null;
  const previewWidth=poster?.width||sizes.get(c)||c.offsetWidth||270;
  if(scene){copy.style.height=c.offsetHeight+'px';if(c.closest('[data-short-tickets]'))frame.dataset.shortTickets='';frame.classList.add('cl-board')}
  if(poster){copy.classList.add('tk-poster');copy.style.height=poster.height+'px'}
  const stage=el('div',undefined,'tk-stage');
  copy.style.width=previewWidth+'px';stage.append(copy);
  function fit(){
   const scale=Math.min(poster?1.25:1,stage.clientWidth/previewWidth);
   if(scene)stage.style.width='100%';
   copy.style.transform='scale('+scale+')';stage.style.height=copy.offsetHeight*scale+'px';
  }
  // Update only the counters while the editor is open. Keep the crop draft intact.
  const sourceValue=c.querySelector(scene?'.ck-n':':scope>span b'),sourceRing=c.querySelector(':scope>i');
  function counters(){
   const value=text.querySelector('b');
   if(!poster){value.replaceChildren(...Array.from(sourceValue.childNodes,n=>n.cloneNode(true)));return}
   const r=window.XianHomeEnergy.reading(sourceValue.textContent);
   value.replaceChildren(r.count==null?'—':r.count.toLocaleString('en-US'),el('i',r.cap?'/ '+r.cap.toLocaleString('en-US'):''));
  }
  if(poster)counters();
  const changes=new MutationObserver(()=>{
   counters();
   ring.textContent=sourceRing.textContent;
   ring.style.setProperty('--progress',sourceRing.style.getPropertyValue('--progress'));
  });
  if(!scene)changes.observe(sourceValue,{subtree:true,childList:true,characterData:true});
  if(!scene)changes.observe(sourceRing,{childList:true,characterData:true,attributes:true,attributeFilter:['style']});
  const hint=el('p','Drag the picture to its place. Zoom in for more room. Only this phone changes.','tk-hint');
  frame.append(stage,hint);
  const scroller=el('div',undefined,'tk-scroll'),footer=el('footer');
  const status=el('div','','tk-status');status.setAttribute('role','status');
  modal.append(head,frame,scroller,status,footer);document.body.append(modal);
  let current=null,pan=null,overflow,working=false,applying=false;
  const thumbs=[],syncs=[];
  function render(){
   if(scene){if(current)overflow=paintScene(copy,current,v,!!v.selected);for(const fn of syncs)fn();return}
   setType(copy,style);
   overflow=paint(copy,current,v);
   if(poster)for(const [k,n] of Object.entries(window.XianHomeEnergy.look({opacity:v.opacity/100,brightness:v.brightness/100,saturation:v.saturation/100},!v.selected)))copy.style.setProperty('--tk-'+k,n);
   for(const fn of syncs)fn();
  }
  const obs=new ResizeObserver(()=>{render();fit()});obs.observe(copy);obs.observe(stage);
  modal.addEventListener('close',()=>{obs.disconnect();changes.disconnect();thumbs.forEach(t=>release(t.pic));modal.remove()},{once:true});
  const signature=()=>JSON.stringify([favorites,v,style,current?.key,thumbs.map(t=>t.key)]);
  let initial;
  close.onclick=editorDismiss(modal,()=>initial&&signature()!==initial,()=>applying);
  const group=(name,open=false)=>{
   const section=el('details');section.open=open;
   const summary=el('summary',name);section.append(summary);scroller.append(section);
   return section;
  };
  function range(parent,label,obj,key,min,max,step,suffix){
   const line=el('label',undefined,'tk-range'),input=el('input'),out=el('output');line.input=input;
   input.type='range';input.min=min;input.max=max;input.step=step;input.setAttribute('aria-label',label);
   input.oninput=()=>{obj[key]=input.valueAsNumber;render()};
   line.append(el('span',label),input,out);parent.append(line);
   syncs.push(()=>{const low=Number(input.min);input.value=obj[key];input.style.setProperty('--fill',100*(obj[key]-low)/(max-low)+'%');out.value=obj[key]+suffix});
   return line;
  }
  // The first three cards start with the picture that Home shows.
  const originalName=scene&&['nightmare','ascension','growth'].includes(id)?'As on Home':'Original';
  const pic=group('Picture',true),row=el('div',undefined,'tk-file'),library=el('div',undefined,'tk-library');
  const file=el('input');file.type='file';file.accept=window.XianUploads.accept();file.hidden=true;
  const choose=button('Choose image…',()=>file.click(),row);
  const favorites=structuredClone(saved.favorites||{}),libraryPick=XianPhotos.picker(file);
  const favorite=button('☆',()=>{
   if(!v.selected)return;
   if(favorites[v.selected])delete favorites[v.selected];else rememberCrop();
   reflectStar();
  },row);
  function rememberCrop(){favorites[v.selected]=Object.fromEntries(Object.keys(scene?sceneDefaults:photoDefaults).map(k=>[k,v[k]]))}
  function reflectStar(){favorite.textContent=favorites[v.selected]?'★':'☆';favorite.disabled=!v.selected;favorite.title='Keep this photo with its settings'}
  const count=el('small');row.append(libraryPick,count,file);pic.append(row,library);
  function select(entry){
   if(v.selected&&favorites[v.selected])rememberCrop();
   // An emblem and a photo each have a size and place of their own.
   if(small&&!v.selected!==!entry.key)Object.assign(v,entry.key?sceneDefaults:stock(c));
   current=entry.pic;v.selected=entry.key;
   if(favorites[v.selected])Object.assign(v,favorites[v.selected]);reflectStar();
   for(const t of thumbs)t.pick.setAttribute('aria-pressed',String(t===entry));
   render();
  }
  function updateCount(){
   count.textContent=(thumbs.length-1)+' / 5 photos';
   libraryPick.disabled=choose.disabled=working||thumbs.length>=6;
   choose.title=thumbs.length>=6?'Remove a photo to free a slot':'PNG, JPEG, WebP or AVIF';
  }
  function add(pic,key,blob){
   const item=el('div',undefined,'tk-thumb'),entry={pic,key,blob};
   entry.pick=button('',()=>select(entry),item);
   const name=key?'Choose saved image '+thumbs.length:'Use original image';
   entry.pick.setAttribute('aria-label',name);entry.pick.title=name;
   const img=el('img');img.src=pic.url;img.alt='';if(small&&!key)img.style.objectFit='contain';entry.pick.append(img);
   if(!key)entry.pick.append(el('span',originalName));
   else if(window.XianPhoneScenes.isPc(key))entry.pick.append(el('span','Your PC'));
   else{
    const remove=button('',()=>{
     if(favorites[entry.key]&&!confirm('Remove this favourite and its settings?'))return;
     delete favorites[entry.key];thumbs.splice(thumbs.indexOf(entry),1);item.remove();release(pic);
     if(v.selected===entry.key)select(thumbs[0]);
     updateCount();
    },item);
    remove.className='tk-delete';remove.title='Remove image';remove.setAttribute('aria-label','Remove image');
    remove.innerHTML='<svg viewBox="0 0 24 24"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></svg>';
   }
   library.append(item);thumbs.push(entry);
   return entry;
  }
  // The switches for the Checklist are the ones in Checklist settings.
  const look=scene&&['cube','shugo','nightmare','ascension','growth'].includes(id)?window.XianChecklist?.look:null;
  if(look)v.mono=look.mono(id);else if(scene)delete v.mono;
  if(poster||look){
   // Nothing chosen yet: the artwork of the app turns grey at 0 tickets, an own photo keeps its colour.
   const line=el('label',undefined,'tk-mono'),box=el('input'),words=el('span');
   box.type='checkbox';box.className='app-switch';box.setAttribute('role','switch');
   words.append(el('b','Black and white at 0 tickets'),el('small','The picture gets its colour back with your next ticket.'));
   box.onchange=()=>{v.mono=box.checked;render()};
   syncs.push(()=>{
    box.checked=v.mono??!v.selected;
    if(look)for(const n of [copy,copy.querySelector('.ck-art')])n.toggleAttribute('data-mono',box.checked&&sourceValue.querySelector('b')?.textContent==='0'&&!sourceValue.querySelector('em'));
    else copy.toggleAttribute('data-mono',box.checked&&window.XianHomeEnergy.spent(window.XianHomeEnergy.reading(sourceValue.textContent)));
   });
   line.append(words,box);pic.append(line);
  }
  if(small)syncs.push(()=>{zoom.input.min=v.selected?100:50});
  const zoom=range(pic,small?'Size':'Zoom',v,'zoom',100,300,1,'%');
  range(pic,'Horizontal',v,'x',0,100,1,'%');
  range(pic,'Vertical',v,'y',0,100,1,'%');
  const blend=group(scene?'Opacity and blend':'Blend with the banner');
  range(blend,'Photo opacity',v,'opacity',0,100,1,'%');
  if(scene){
   // Tickets without their rewards have the text beside the picture, so there is no shade to change.
   const shade=range(blend,'Shade over photo',v,'shade',0,100,1,'%'),glow=small?range(blend,'Glow',v,'glow',0,100,1,'%'):null;
   syncs.push(()=>{shade.hidden=small&&!v.selected||'shortTickets' in frame.dataset;if(glow)glow.hidden=!!v.selected});
  }
  range(blend,'Brightness',v,'brightness',30,150,1,'%');
  range(blend,'Saturation',v,'saturation',0,160,1,'%');
  const type=scene?el('details'):group('Text & icons');if(scene)type.append(el('summary'));
  type.querySelector('summary').append(el('small','All four cards'));
  range(type,'Title size',style,'titleSize',11,18,1,' px');
  range(type,'Title weight',style,'titleWeight',400,900,100,'');
  range(type,'Number size',style,'valueSize',10,17,1,' px');
  range(type,'Number weight',style,'valueWeight',400,900,100,'');
  if(!poster)range(type,'Icon size',style,'icon',12,32,1,' px');
  button('Reset text & icons',()=>{Object.assign(style,defaults);render()},type).className='tk-quiet';
  for(const s of [pic,blend,type])s.ontoggle=()=>{
   if(!s.open)return;
   for(const other of [pic,blend,type])if(s!==other)other.open=false;
   scroller.scrollTop=0;
  };
  copy.onpointerdown=e=>{
   if(!current||!overflow||e.button!==0)return;
   const scale=copy.getBoundingClientRect().width/previewWidth;e.preventDefault();
   pan={x:e.clientX,y:e.clientY,px:v.x,py:v.y,dx:overflow.dx*scale,dy:overflow.dy*scale};
   copy.setPointerCapture(e.pointerId);
  };
  copy.onpointermove=e=>{
   if(!pan)return;
   if(Math.abs(pan.dx)>.5)v.x=clamp(Math.round(pan.px-(e.clientX-pan.x)*100/pan.dx),0,100);
   if(Math.abs(pan.dy)>.5)v.y=clamp(Math.round(pan.py-(e.clientY-pan.y)*100/pan.dy),0,100);
   render();
  };
  copy.onlostpointercapture=copy.onpointerup=copy.onpointercancel=()=>pan=null;
  button('Reset picture',()=>{Object.assign(v,stock(c));if(look)v.mono=true;else delete v.mono;const pc=window.XianPhoneScenes.shared(id);select(thumbs.find(t=>pc&&t.key===pc.selected)||thumbs[0]);if(pc){Object.assign(v,pc);render()}},footer).className='tk-quiet';
  button('Cancel',()=>modal.close(),footer);
  const apply=button('Apply',async()=>{
   if(working)return;
   status.textContent='';applying=true;busy(true);
   const beforePictures=prefs[store],beforeStyle=prefs.ticketStyle;
   try{
    const keys=[],kept={};if(v.selected&&favorites[v.selected])rememberCrop();
    let selected=v.selected;
    for(const entry of thumbs.slice(1)){
     const key=entry.blob?await assets.put('ticket',entry.blob):entry.key;
     if(entry.key===v.selected)selected=key;if(favorites[entry.key])kept[key]=favorites[entry.key];
     keys.push(key);
    }
    const next={...v,selected,keys,favorites:kept};if(scene)delete next.mono;
    prefs[store]={...beforePictures,[id]:next};
    if(scene&&window.XianPhoneScenes.same(id,{...v,keys:thumbs.slice(1).map(t=>t.key)},stock(c)))delete prefs[store][id];
    if(!scene)prefs.ticketStyle={...style};
    if(!save('Edit '+title(c)+(scene?' picture on the Checklist':' picture and shared ticket style')))throw new Error();
    if(look&&look.mono(id)!==v.mono)look.setMono(id,v.mono);
    if(scene){await drawScene(c);sharePictures(revision).catch(()=>{})}else await reload();
    modal.close();assets.prune().catch(()=>{});
   }catch{
    prefs[store]=beforePictures;prefs.ticketStyle=beforeStyle;
    status.textContent='Could not save your changes. Free some storage and try again.';
   }finally{applying=false;busy(false)}
  },footer);
  apply.className='tk-apply';apply.insertAdjacentHTML('afterbegin',checkIcon);
  function busy(value){
   working=value;apply.disabled=value;scroller.inert=value;close.disabled=applying;
   footer.querySelectorAll('button:not(.tk-apply)').forEach(b=>b.disabled=value);
   updateCount();
  }
  file.onchange=async()=>{
   const f=window.XianUploads.file(file.files[0]);file.value='';
   if(!f||working||thumbs.length>=6)return;
   busy(true);status.textContent='';
   try{
    if(f.size>20*1024*1024)throw new Error();
    const bitmap=await createImageBitmap(f);
    const scale=Math.min(1,2400/Math.max(bitmap.width,bitmap.height));
    const canvas=el('canvas');
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
    const blob=await new Promise(r=>canvas.toBlob(r,'image/webp',.94));
    const image=await fromBlob(blob);
    if(!modal.open){release(image);return}
    if(v.selected&&favorites[v.selected])rememberCrop();v.selected=null;Object.assign(v,scene?sceneDefaults:photoDefaults);
    select(add(image,crypto.randomUUID(),blob));
   }catch{status.textContent='Choose a valid PNG, JPEG, WebP or AVIF up to 20 MB.'}
   finally{busy(false)}
  };
  head.tabIndex=-1;busy(true);modal.showModal();head.focus({preventScroll:true});
  (async()=>{
   const original=await(scene?data(scenePart(c).dataset.src).catch(()=>null):originals.get(c));
   if(!modal.open)return;
   if(!original){status.textContent='Original artwork unavailable. Close and reopen the editor.';footer.querySelectorAll('button').forEach(b=>b.disabled=false);return}
   add(original,null);
   for(const k of (saved.keys||[]).filter(fileKey).slice(0,5)){
    try{
     const image=await fromBlob(await photoOf(k));
     if(!modal.open){release(image);return}
     add(image,k);
    }catch{status.textContent='A saved photo could not be loaded.'}
   }
   select(thumbs.find(t=>t.key===v.selected)||thumbs[0]);initial=signature();busy(false);
  })();
 }
 return {reload,attach};
})();

// Dashboard text editor. A draft belongs to this dialog only. Rescans must
// render the same draft, even when the underlying card has been replaced.
let textDraft=null;
const textModes=[
 ['original','As typed'],['sentence','Sentence case'],['first','FIRST word'],['title','Title Case'],['upper','UPPERCASE'],['lower','lowercase']
];
function displayText(v,original){
 const s=v?.content??original;
 switch(v?.letterCase){
  case 'upper':return s.toUpperCase();
  case 'lower':return s.toLowerCase();
  case 'sentence':return s.toLowerCase().replace(/\p{L}/u,c=>c.toUpperCase());
  case 'first':return s.replace(/[\p{L}\p{N}]+/u,m=>m.toUpperCase());
  case 'title':return s.toLowerCase().replace(/(^|[\s\-–—/])(\p{L})/gu,m=>m.toUpperCase());
  default:return s;
 }
}
// Bind live numbers by identity. Keep their contents, bonus spans and icons under
// the control of the existing live data renderers.
function bindTextFields(){
 const subtitle=main.querySelector('.hero-copy p');
 if(subtitle){
  subtitle.dataset.appTextKey='hero-subtitle';
  if(prefs.subtitle!==undefined||prefs.hideSubtitle!==undefined){
   prefs.texts['hero-subtitle']??={content:prefs.subtitle,hidden:!!prefs.hideSubtitle};
   delete prefs.subtitle;delete prefs.hideSubtitle;
  }
 }
 for(const link of main.querySelectorAll('#overview .wallet-link[data-currency]:has(>span>span):has(>span>strong)')){
  const id='wallet-'+link.dataset.currency;
  link.querySelector(':scope>span>span').dataset.appTextKey=id+'-label';
  link.querySelector(':scope>span>strong').dataset.appTextKey=id+'-value';
 }
 for(const n of main.querySelectorAll('#overview .card .stat-value,#overview .quick-track-card>span>b,#checklist .cl-tile .stat-value,#checklist .ck-card .stat-value')){
  const owner=n.closest('[data-edit-key]');
  if(!owner||owner.closest('[data-pin-source]'))continue;
  const suffix=n.id||owner.dataset.editKey;
  n.dataset.appTextKey='live-'+suffix;
 }
}
const liveSelector='.wallet-link>span>strong,.stat-value,.quick-track-card>span>b';
function stylePeers(node){
 const owner=node?.closest('.wallet-link,.card,.quick-track-card');
 if(!owner||owner.matches('.app-text-block')||owner.parentElement.matches('section'))return [];
 const selector=['.wallet-link>span>span','.wallet-link>span>strong','.stat-value','.stat-label','.quick-track-card>span>b','.quick-track-card>span>small','h2','h3'].find(s=>node.matches(s));
 if(!selector)return [];
 const keys=[];
 for(const item of owner.parentElement.children){
  if(owner.dataset.stackGap&&item.dataset.stackGap!==owner.dataset.stackGap)continue;
  if(item===owner||!item.matches('.wallet-link,.card,.quick-track-card')||item.matches('[data-pin-source],.app-text-block,[data-editor-deleted]'))continue;
  const peer=item.querySelector(selector+'[data-app-text-key]');
  if(peer&&peer.closest('.wallet-link,.card,.quick-track-card')===item)keys.push(peer.dataset.appTextKey);
 }
 return keys;
}
function copyTypography(target,style){
 const copy={...target};
 for(const k of ['size','weight','spacing','colour','letterCase']){
  if(style[k]==null)delete copy[k];else copy[k]=style[k];
 }
 return copy;
}
function storeTextDraft(draft,{reset=false}={}){
 const {id,value}=draft;
 if(id==='hero-title'){
  if(reset){delete prefs.heroTitle;delete prefs.heroTypography}
  else{const {content,...style}=value;prefs.heroTitle=content;prefs.heroTypography=style}
  return;
 }
 if(reset)delete prefs.texts[id];
 else prefs.texts[id]=value;
 // Apply and Reset share the row selection. Only the edited title owns its text and visibility.
 const style=reset?{}:draft.style;
 for(const peer of draft.all){
  const next=copyTypography(prefs.texts[peer],style);
  if(Object.keys(next).length)prefs.texts[peer]=next;
  else delete prefs.texts[peer];
 }
}
function textSettings(id){
 if(textDraft?.all?.includes(id))return copyTypography(prefs.texts[id],textDraft.style);
 if(textDraft?.id===id)return textDraft.value;
 return id==='hero-title'?{...prefs.heroTypography,content:prefs.heroTitle}:prefs.texts[id];
}
function setTextGap(row,key){
 row.dataset.gapKey=key;
 const gap=textDraft?.block===key?textDraft.gap:textDraft?.aboveKey===key?textDraft.above:rowGapDraft?.textKey===key?rowGapDraft.above:prefs.textSpacing?.[key];
 const topKey='top:'+key;
 const top=textDraft?.aboveKey===topKey?textDraft.above:prefs.textSpacing?.[topKey];
 if(top!=null)row.style.setProperty('margin-top',top+'px','important');
 else if(row.hasAttribute('data-tx-top'))row.style.removeProperty('margin-top');
 row.toggleAttribute('data-tx-top',top!=null);
 if(gap==null){
  if(row.hasAttribute('data-tx-gap')){row.style.removeProperty('margin-bottom');row.removeAttribute('data-tx-gap')}
  return;
 }
 row.setAttribute('data-tx-gap','');
 row.style.setProperty('margin-bottom',Math.max(0,Math.min(96,gap))+'px','important');
}
// Assign the space to the title. Ignore hidden and removed rows when finding
// its neighbour, including after a reorder, a restore or a live rescan.
function syncTextGaps(){
 const following=new Set();
 for(const title of main.querySelectorAll('[data-tx-gap]')){
  if(getComputedStyle(title).display==='none')continue;
  let next=title.nextElementSibling;
  while(next&&(next.matches('script,style,[data-editor-ui]')||getComputedStyle(next).display==='none'))next=next.nextElementSibling;
  if(next)following.add(next);
 }
 for(const prev of main.querySelectorAll('[data-tx-follows]'))if(!following.has(prev))prev.removeAttribute('data-tx-follows');
 for(const next of following)next.toggleAttribute('data-tx-follows',true);
}
function ensureExtraTexts(){
 const specs=[...(prefs.extraTexts||[])];
 if(textDraft?.extra)specs.push(textDraft.extra);
 for(const spec of specs){
  if(!spec.id?.startsWith('app-text-')||document.getElementById(spec.id))continue;
  const section=document.getElementById(spec.section);
  if(!section?.matches('main>section'))continue;
  const block=el('article',undefined,'card app-text-block');
  block.id=spec.id;block.dataset.editKey=spec.id;
  if(spec.kind){
   const line=el(spec.kind==='title'?'h2':'p',spec.content);
   line.dataset.appTextKey=spec.id+'-line';block.append(line);
  }else block.append(el('h2',spec.title||(spec.banner?'':'Text')),el('p',spec.content||''));
  section.append(block);
 }
 for(const block of main.querySelectorAll('.app-text-block')){
  if(!specs.some(s=>s.id===block.id)){
   origins.get(block.id)?.anchor.remove();origins.delete(block.id);
   for(const n of block.querySelectorAll('[data-app-text-key]'))textDefaults.delete(n.dataset.appTextKey);
   block.remove();continue;
  }
  setTextGap(block,block.id);renderBanner57(block,specs.find(s=>s.id===block.id));
 }
}
let rowGapDraft=null;
function rowGapValue(key){
 if(rowGapDraft?.key===key)return rowGapDraft.value;
 if(rowGapDraft?.aboveKey===key)return rowGapDraft.above;
 if(textDraft?.aboveKey==='row:'+key)return textDraft.above;
 return prefs.rowGaps?.[key];
}
function precedingRow(row){
 let prev=row.previousElementSibling;
 while(prev&&(prev.matches('[data-editor-ui],script,style')||!shownInLayout(prev)))prev=prev.previousElementSibling;
 return prev;
}
function applyRowGap(row){
 const key=rowRemovalKey(row);
 // A first row has no preceding boundary. Its top spacing only applies while first.
 const top=rowGapValue('top:'+key);
 const prev=top!=null?precedingRow(row):null;
 if(top!=null&&!prev?.dataset.gapKey&&!prev?.hasAttribute('data-row-key'))row.style.setProperty('margin-top',top+'px','important');
 else if(row.hasAttribute('data-row-top'))row.style.removeProperty('margin-top');
 row.toggleAttribute('data-row-top',top!=null);
 const gap=rowGapValue(key);
 if(gap==null){
  if(row.hasAttribute('data-row-gap')){
   row.removeAttribute('data-row-gap');row.removeAttribute('data-tx-gap');
   row.style.removeProperty('margin-bottom');
  }
  return;
 }
 row.toggleAttribute('data-row-gap',true);row.toggleAttribute('data-tx-gap',true);
 row.style.setProperty('margin-bottom',Math.max(0,Math.min(96,gap))+'px','important');
}
function stackSpacing(card){
 const key=card.dataset.stackGap,gap=rowGapValue(key);
 const top=card.style.gridRowStart===(editing?'2':'1')?rowGapValue('top:'+key):null;
 if(top!=null||card.hasAttribute('data-stack-top')){
  const offset=card.dataset.pile?'var(--pile-offset,0px)':'0px';
  card.style.setProperty('margin-top','calc('+offset+' + '+(top??0)+'px)','important');
  card.toggleAttribute('data-stack-top',top!=null);
 }
 // A grid already supplies 16 px between tracks, but none below the last.
 card.style.setProperty('margin-bottom',gap==null?'0px':(gap-(card.dataset.stackLast==='true'?0:16))+'px','important');
}
function openRowGap(row){
 const stackKey=row.dataset.stackGap;
 const key=stackKey||rowRemovalKey(row),root=document.documentElement;
 const marked=root.classList.contains('app-text-editing');
 const panel=textPanel('Row spacing'),dlg=panel.dialog;
 editing=false;bar.hidden=true;root.classList.remove('app-text-editing','dashboard-editing');scan();
 // Use the previous visible track in a grid, even when the cards have been reordered.
 const peers=()=>[...row.parentElement.children].filter(c=>c.dataset.stackGap&&shownInLayout(c));
 const prev=stackKey?peers().find(c=>+c.style.gridRowStart===+row.style.gridRowStart-1):precedingRow(row);
 const textKey=!stackKey&&prev?.dataset.gapKey;
 const aboveKey=textKey?null:prev?.dataset.stackGap||(prev?.hasAttribute('data-row-key')?rowRemovalKey(prev):'top:'+key);
 const old=prefs.rowGaps?.[key],oldAbove=textKey?prefs.textSpacing?.[textKey]:prefs.rowGaps?.[aboveKey];
 rowGapDraft={key,value:old,aboveKey,textKey,above:oldAbove};
 const bounds=()=>row.getBoundingClientRect();
 function renderGap(){
  if(stackKey){
   for(const c of peers())if(c.dataset.stackGap===stackKey||c.dataset.stackGap===aboveKey)stackSpacing(c);
  }else{
   if(textKey)setTextGap(prev,textKey);
   else if(prev?.hasAttribute('data-row-key'))applyRowGap(prev);
   applyRowGap(row);syncTextGaps();
  }
 }
 function distance(above){
  if(stackKey)return above?(prev?16:0):(row.dataset.stackLast==='true'?0:16);
  if(above)return prev?bounds().top-prev.getBoundingClientRect().bottom:parseFloat(getComputedStyle(row).marginTop);
  const next=rowPeers(row).slice(rowPeers(row).indexOf(row)+1).find(shownInLayout);
  return next?next.getBoundingClientRect().top-bounds().bottom:parseFloat(getComputedStyle(row).marginBottom);
 }
 panel.body.append(el('strong',rowName(row)));
 function slider(name,prop){
  const input=el('input');input.type='range';input.min=0;input.max=96;input.step=1;input.setAttribute('aria-label',name);
  const field=txField(name,input),result=el('output');
  field.classList.add('tx-gap');field.append(result);panel.body.append(field);
  input.oninput=()=>{rowGapDraft[prop]=Number(input.value);paint()};
  return {input,paint(){
   const value=rowGapDraft[prop];
   input.value=value??Math.round(distance(prop==='above')||0);
   result.textContent=input.value+' px'+(value==null?' · Default':'');
  }};
 }
 const upper=slider('Space above','above'),lower=slider('Space below','value');
 function paint(){renderGap();upper.paint();lower.paint()}
 paint();
 dlg.hasChanges=()=>rowGapDraft.value!==old||rowGapDraft.above!==oldAbove;
 panel.actions(()=>{
  const values=prefs.rowGaps??={};
  if(rowGapDraft.value==null)delete values[key];else values[key]=rowGapDraft.value;
  const aboveMap=textKey?(prefs.textSpacing??={}):values;
  if(rowGapDraft.above==null)delete aboveMap[textKey||aboveKey];else aboveMap[textKey||aboveKey]=rowGapDraft.above;
  save('Changed row spacing');dlg.close();
 },()=>{rowGapDraft.above=rowGapDraft.value=undefined;paint()},'Default spacing');
 dlg.addEventListener('close',()=>{
  rowGapDraft=null;renderGap();editing=true;bar.hidden=false;
  root.classList.add('dashboard-editing');root.classList.toggle('app-text-editing',marked);scan();
  row.scrollIntoView({block:'nearest',behavior:'instant'});
 },{once:true});
 row.scrollIntoView({block:'center',behavior:'instant'});dlg.showModal();
 const edge=bounds().bottom;
 panel.position(innerWidth-dlg.offsetWidth-24,edge>dlg.offsetHeight+55?edge-dlg.offsetHeight-45:edge+45);
 upper.input.focus();
}
function rowName(row){
 const custom=prefs.rowNames?.[rowRemovalKey(row)];
 if(custom)return custom;
 if(isExtraText(row))return (row.querySelector('h2,p')?.textContent.trim()||'Text').slice(0,70);
 return rowTitle(row);
}
function rowButtons(row,tools){
 const name=tools.querySelector(':scope>span');
 if(!name)return;
 let caption=name.querySelector('.tx-row-name');
 if(!caption){
  caption=el('span',undefined,'tx-row-name');name.replaceChildren(caption);
  const rename=button('',()=>renameRow(row),name);
  rename.className='editor-icon tx-pencil';rename.innerHTML=pencil;
  rename.title='Rename row';rename.setAttribute('aria-label','Rename row');
 }
 const title=rowName(row);
 tools.querySelector('.editor-column-control select')?.setAttribute('aria-label','Columns for '+title);
 if(caption.textContent!==title)caption.textContent=title;
 caption.title=title;
 const isText=isExtraText(row);
 const actions=row.matches('.card')?row.querySelector(':scope>.edit-card-tools'):tools;
 if(actions&&!actions.querySelector('.tx-gap-button'))addGapButton(row,actions,title,isText);
}
function addGapButton(row,actions,title,isText){
 const b=button('',()=>{if(!isText)return openRowGap(row);const line=row.querySelector('[data-app-text-key]');if(line)openTextElement(line,true)},actions);
 b.className='editor-icon tx-gap-button';b.title='Adjust space above and below '+title;b.setAttribute('aria-label',b.title);
 b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h16M4 21h16M12 6v12m-3-9 3-3 3 3m-6 6 3 3 3-3"/></svg>';
 actions.querySelector('.editor-trash')?.before(b);
}
function renameRow(row){
 const id=rowRemovalKey(row);
 const panel=textPanel('Rename row');
 const name=el('input');name.type='text';name.maxLength=70;name.value=rowName(row);
 panel.body.append(txField('Row name',name),el('small','Only visible in Edit layout.','tx-muted'));
 function write(value){
  if(value)(prefs.rowNames??={})[id]=value;
  else if(prefs.rowNames)delete prefs.rowNames[id];
  save('Rename dashboard row');panel.dialog.close();scan();
 }
 const beforeName=name.value;panel.dialog.hasChanges=()=>name.value!==beforeName;
 panel.actions(()=>write(name.value.trim()),()=>write(''),'Reset name');
 name.onkeydown=e=>{if(e.key==='Enter')write(name.value.trim())};
 panel.dialog.showModal();name.select();
}
function txField(label,control){
 const field=el('label',undefined,'tx-field');
 field.append(el('span',label),control);control.setAttribute('aria-label',label);return field;
}
function textPanel(title){
 const dlg=el('dialog',undefined,'tx-panel');dlg.id='tx-editor';dlg.dataset.editorUi='true';
 dlg.setAttribute('aria-label',title);
 const head=el('header'),body=el('div',undefined,'tx-body'),foot=el('footer');
 head.append(el('h2',title));
 const dismiss=editorDismiss(dlg,()=>dlg.hasChanges?.());
 const x=button('',dismiss,head);
 x.setAttribute('aria-label','Close');x.innerHTML='<svg viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6"/></svg>';
 dlg.append(head,body,foot);document.body.append(dlg);
 function position(x,y){
  dlg.style.margin='0';dlg.style.inset='auto';
  dlg.style.left=Math.max(8,Math.min(x,innerWidth-dlg.offsetWidth-8))+'px';
  dlg.style.top=Math.max(8,Math.min(y,innerHeight-dlg.offsetHeight-8))+'px';
 }
 let dragOffset;
 head.onpointerdown=e=>{
  if(e.button||e.target.closest('button'))return;
  const r=dlg.getBoundingClientRect();
  dragOffset=[e.clientX-r.left,e.clientY-r.top];head.setPointerCapture(e.pointerId);
 };
 head.onpointermove=e=>{if(dragOffset&&head.hasPointerCapture(e.pointerId))position(e.clientX-dragOffset[0],e.clientY-dragOffset[1])};
 head.onlostpointercapture=()=>dragOffset=null;
 const fit=()=>{if(dlg.open&&dlg.style.left)position(dlg.offsetLeft,dlg.offsetTop)};
 window.addEventListener('resize',fit);
 const observer=new ResizeObserver(fit);observer.observe(dlg);
 dlg.addEventListener('close',()=>{observer.disconnect();window.removeEventListener('resize',fit);dlg.remove()},{once:true});
 function actions(apply,reset,label='Reset text'){
  if(reset)button(label,reset,foot).className='tx-reset';
  button('Cancel',()=>dlg.close(),foot);
  const ok=button('',apply,foot);ok.className='tx-save';ok.innerHTML=checkIcon+'<span>Apply</span>';
  return ok;
 }
 return {dialog:dlg,head,body,actions,position};
}
function weightPicker(panel,initial,change){
 const wrap=el('div',undefined,'tx-field'),value=el('span'),arrow=el('span',undefined,'tx-arrow');
 wrap.append(el('span','Font weight'));
 const trigger=button('',toggle,wrap);
 trigger.append(value,arrow);trigger.setAttribute('aria-label','Font weight');trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');
 const list=el('div',undefined,'tx-weights');list.id='tx-weights';list.popover='manual';list.setAttribute('role','listbox');
 list.setAttribute('aria-label','Font weight');trigger.setAttribute('aria-controls',list.id);panel.dialog.append(list);
 let active=initial;
 const options=[...new Set([300,400,500,600,700,800,850,900,initial])].sort((a,b)=>a-b);
 function close(){
  if(!list.matches(':popover-open'))return;
  list.hidePopover();trigger.setAttribute('aria-expanded','false');
 }
 function toggle(){
  if(list.matches(':popover-open')){close();return}
  const r=trigger.getBoundingClientRect(),width=Math.min(innerWidth-24,Math.max(r.width,286));
  const below=innerHeight-r.bottom-14,above=r.top-14,down=below>=274||below>=above;
  Object.assign(list.style,{width:width+'px',left:Math.max(10,r.right-width)+'px',maxHeight:Math.min(300,Math.max(below,above))+'px'});
  list.showPopover();list.style.top=(down?r.bottom+5:r.top-list.offsetHeight-5)+'px';
  trigger.setAttribute('aria-expanded','true');
  list.children[options.indexOf(active)].focus();
 }
 for(const w of options){
  const b=button('',()=>{active=w;close();change();trigger.focus()},list);
  b.setAttribute('role','option');b.append(el('small',String(w)),el('span'));
  b.lastChild.style.fontWeight=w;
 }
 panel.dialog.addEventListener('pointerdown',e=>{if(!list.contains(e.target)&&!trigger.contains(e.target))close()});
 panel.body.addEventListener('scroll',close);
 panel.dialog.addEventListener('cancel',e=>{if(list.matches(':popover-open')){e.preventDefault();close();trigger.focus()}});
 trigger.onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();toggle()}};
 list.onkeydown=e=>{
  const i=[...list.children].indexOf(document.activeElement);
  if(e.key==='Tab'||e.key==='Escape'){e.preventDefault();close();trigger.focus();return}
  const j={ArrowDown:i+1,ArrowUp:i-1,Home:0,End:options.length-1}[e.key];
  if(j!==undefined){e.preventDefault();list.children[(j+options.length)%options.length].focus()}
 };
 return {wrap,weight:()=>active,set:w=>{active=w},render(text,family,spacing,colour){
  value.textContent=String(active);value.style.fontWeight=active;
  for(const [i,b] of [...list.children].entries()){
   b.setAttribute('aria-selected',String(options[i]===active));
   b.lastChild.style.letterSpacing=spacing;b.lastChild.style.color=colour;b.lastChild.style.fontFamily=family;b.lastChild.textContent=text||'Sample text';
  }
 }};
}
function openTextElement(node,spacingOnly=false){
 if(textDraft)return;
 const adding=!node;
 const section=adding?[...main.querySelectorAll(':scope>section')].find(s=>getComputedStyle(s).display!=='none'):null;
 if(adding&&!section)return;
 const extra=adding?{id:'app-text-'+Date.now().toString(36),section:section.id,kind:'title',content:''}:null;
 const id=adding?extra.id+'-line':node.dataset.appTextKey;
 const heading=node?.closest('section.section>.section-head');
 const block=extra?.id||node.closest('.app-text-block')?.id||(heading&&node.matches('h1,h2')?'heading:'+id:null);
 const current=textSettings(id)||{},original=textDefaults.get(id);
 const root=document.documentElement;
 const scrollBefore=window.scrollY;
 const marked=root.classList.contains('app-text-editing');
 const live=!!node?.matches(liveSelector);
 const peers=spacingOnly?[]:stylePeers(node);
 const panel=textPanel(adding?'Add text':spacingOnly?'Text spacing':live?'Style value':'Edit text');
 const dlg=panel.dialog;
 const gapStart=prefs.textSpacing?.[block];
 const draft=textDraft={id,extra,block,gap:gapStart,value:{...current}};
 // Use the actual display layout, including real row heights and responsive grids.
 editing=false;bar.hidden=true;root.classList.remove('app-text-editing','dashboard-editing');
 scan();
 const target=()=>textDefaults.get(id)?.node||node;
 const cs=getComputedStyle(target()),family=cs.fontFamily,actualSize=parseFloat(cs.fontSize),actualWeight=Number(cs.fontWeight)||400;
 const body=panel.body,fields=el('div',undefined,'tx-fields');
 const content=el('textarea');content.maxLength=500;content.rows=1;
 content.placeholder='Type your text';content.value=current.content??original?.content??'';
 const size=el('input');size.type='number';size.min=9;size.max=80;size.step=1;size.value=actualSize;
 size.setAttribute('aria-label','Font size');
 const steps=el('div',undefined,'tx-steps');
 function step(delta){size.value=Math.min(80,Math.max(9,Math.round(Number(size.value)||actualSize)+delta));update()}
 button('−',()=>step(-1),steps).setAttribute('aria-label','Decrease font size');
 steps.append(size,el('small','px'));
 button('+',()=>step(1),steps).setAttribute('aria-label','Increase font size');
 const sizeField=el('div',undefined,'tx-field');sizeField.append(el('span','Font size'),steps);
 const weight=weightPicker(panel,actualWeight,update);
 const letterCase=el('select');
 for(const [key,label] of textModes)letterCase.append(new Option(label,key));
 letterCase.value=current.letterCase||'original';
 const run=()=>target().querySelector(':scope>[data-app-text-content]')||target();
 const originalSpacing=getComputedStyle(run()).letterSpacing;
 const spacing=el('input');spacing.type='number';spacing.min=-1;spacing.max=8;spacing.step=.1;
 spacing.setAttribute('aria-label','Letter spacing');
 const startSpacing=current.spacing??(parseFloat(originalSpacing)||0);
 spacing.value=normalise(startSpacing);
 const tracking=el('div',undefined,'tx-steps');
 function normalise(value){return Math.max(-1,Math.min(8,Math.round(value*10)/10))}
 function adjust(delta){spacing.value=normalise((Number(spacing.value)||0)+delta);update()}
 button('−',()=>adjust(-.1),tracking).setAttribute('aria-label','Decrease letter spacing');
 tracking.append(spacing,el('small','px'));
 button('+',()=>adjust(.1),tracking).setAttribute('aria-label','Increase letter spacing');
 const trackField=el('div',undefined,'tx-field');trackField.append(el('span','Letter spacing'),tracking);
 spacing.onblur=()=>{spacing.value=normalise(Number(spacing.value)||0);update()};
 const casing=el('div',undefined,'tx-typography');casing.append(txField('Capitalization',letterCase),trackField);
 let colour=current.colour;
 const palette=window.XianColours.paletteRow(()=>colour,c=>{colour=c;palette.refresh();update()},'text');
 const ink=el('div',undefined,'tx-field');ink.append(el('span','Text colour'),palette.row);
 const hidden=el('input');hidden.type='checkbox';hidden.setAttribute('role','switch');hidden.checked=!!current.hidden;
 const hideLabel=el('label',undefined,'tx-switch');hideLabel.append(el('span','Hide this text'),hidden);
 const typography=el('div',undefined,'tx-typography');typography.append(sizeField,weight.wrap);
 if(live){
  casing.firstElementChild.remove();
  typography.append(trackField);
  fields.append(el('small','Only the appearance changes. The value stays live.','tx-muted'));
 }else fields.append(txField('Text',content));
 fields.append(typography);if(!live)fields.append(casing);fields.append(ink);
 const all=el('input');all.type='checkbox';all.setAttribute('role','switch');
 if(peers.length){
  const label=el('label',undefined,'tx-switch');
  label.append(el('span',live?'Apply to all values in this row':'Apply to all titles in this row'),all);
  label.title='Share font settings only. Names and values stay separate.';
  fields.append(label);all.onchange=update;
 }
 let placement;
 if(node?.matches('.kicker,.section-head p')){
  placement=el('select');placement.append(new Option('Original position','original'),new Option('Under the title','after-heading'));
  placement.value=current.placement||'original';fields.append(txField('Position',placement));
 }
 if(!adding&&!live)fields.append(hideLabel);
 const sample=el('div',undefined,'tx-sample'),preview=el('div',undefined,'tx-field');
 sample.style.fontFamily=family;preview.append(el('span','Live preview'),sample);
 let gap,resetGaps;
 if(block){
  const row=heading||target().closest('.app-text-block');
  // The upper slider and the preceding row edit the same boundary.
  const prev=precedingRow(row);
  const previousRow=prev?.hasAttribute('data-row-key')&&!prev.dataset.gapKey;
  draft.aboveKey=previousRow?'row:'+rowRemovalKey(prev):prev?.dataset.gapKey||'top:'+block;
  draft.above=previousRow?prefs.rowGaps?.[rowRemovalKey(prev)]:prefs.textSpacing?.[draft.aboveKey];
  function slider(name,prop){
   const input=el('input');input.type='range';input.min=0;input.max=96;input.step=1;
   input.setAttribute('aria-label',name);
   const field=txField(name,input),result=el('output');
   field.classList.add('tx-gap');field.append(result);body.append(field);
   function paint(){
    const n=prop==='above'?prev:row;
    const px=prop==='above'&&prev?row.getBoundingClientRect().top-prev.getBoundingClientRect().bottom:parseFloat(getComputedStyle(n||row)[n?'marginBottom':'marginTop']);
    input.value=draft[prop]??Math.round(px||0);
    result.textContent=input.value+' px'+(draft[prop]==null?' · Default':'');
   }
   input.oninput=()=>{draft[prop]=Number(input.value);refreshGaps()};
   return {input,paint};
  }
  const upper=slider('Space above','above'),lower=slider('Space below','gap');
  gap=lower.input;
  function refreshGaps(){
   if(previousRow)applyRowGap(prev);
   else if(prev?.dataset.gapKey)setTextGap(prev,prev.dataset.gapKey);
   setTextGap(row,block);syncTextGaps();upper.paint();lower.paint();
  }
  resetGaps=()=>{draft.above=undefined;draft.gap=undefined;refreshGaps()};
  if(!spacingOnly)button('Default spacing',resetGaps,body).className='tx-default-gap';
  refreshGaps();
 }
 const kindTabs=el('div',undefined,'tx-kinds');
 if(adding){
  for(const kind of ['title','text']){
   const b=button(kind==='title'?'Title':'Text',()=>{
    if(kind===extra.kind)return;
    const line=target(),next=el(kind==='title'?'h2':'p','');
    next.dataset.appTextKey=id;extra.kind=kind;
    textDefaults.get(id)?.anchor.remove();textDefaults.delete(id);line.replaceWith(next);
    draft.value={};applyTexts();size.value=kind==='title'?20:14;weight.set(kind==='title'?700:400);
    update();content.focus();
   },kindTabs);b.dataset.kind=kind;
  }
 }
 body.prepend(fields);if(adding)body.prepend(kindTabs);
 body.append(preview);
 if(spacingOnly){fields.hidden=true;preview.hidden=true}
 let commit=false;
 function update(){
  if(adding)for(const b of kindTabs.children)b.setAttribute('aria-pressed',String(b.dataset.kind===extra.kind));
  if(adding)content.previousElementSibling.textContent=extra.kind==='text'?'Text':'Title';
  content.rows=(adding?extra.kind==='text':node.matches('p,.app-card-help')||content.value.includes('\n'))?4:1;
  const px=Math.min(80,Math.max(9,Number(size.value)||actualSize));
  const v={...current,content:content.value,letterCase:letterCase.value,hidden:hidden.checked};
  if(colour)v.colour=colour;else delete v.colour;
  const amount=normalise(Number(spacing.value)||0);
  if(current.spacing!==undefined||amount!==normalise(startSpacing))v.spacing=amount;
  if(adding||current.size!==undefined||px!==actualSize)v.size=px;
  if(adding||current.weight!==undefined||weight.weight()!==actualWeight)v.weight=weight.weight();
  if(placement)v.placement=placement.value;
  if(live){delete v.content;delete v.letterCase;delete v.hidden}
  draft.value=v;
  const refreshPeers=all.checked||draft.all?.length;
  draft.all=all.checked?peers:[];
  draft.style={...v,size:px,weight:weight.weight(),spacing:amount};
  const text=live?target().textContent:displayText(v,'');
  sample.textContent=text||'Your text';sample.style.fontSize=px+'px';sample.style.fontWeight=weight.weight();
  sample.style.opacity=v.hidden?'.4':'1';
  applyTexts(id);
  if(refreshPeers)for(const peer of peers)applyTexts(peer);
  const inkStyle=getComputedStyle(run());
  sample.style.setProperty('color',inkStyle.color,'important');
  sample.style.setProperty('letter-spacing',inkStyle.letterSpacing,'important');
  weight.render(text,family,inkStyle.letterSpacing,inkStyle.color);ok.disabled=adding&&!text.trim();
 }
 const reset=()=>{
  storeTextDraft(draft,{reset:true});
  commit=true;save(spacingOnly?'Reset text spacing':'Reset text');dlg.close();
 };
 const ok=panel.actions(()=>{
  update();
  if(adding&&!draft.value.content.trim())return;
  if(!spacingOnly&&colour)window.XianColours.remember(colour);
  if(adding){extra.content=draft.value.content;prefs.extraTexts.push(extra)}
  if(!spacingOnly)storeTextDraft(draft);
  if(block){
   const gaps=prefs.textSpacing??={};
   if(draft.gap==null)delete gaps[block];else gaps[block]=draft.gap;
   const isRow=draft.aboveKey.startsWith('row:');
   const map=isRow?(prefs.rowGaps??={}):gaps;
   const key=isRow?draft.aboveKey.slice(4):draft.aboveKey;
   if(draft.above==null)delete map[key];else map[key]=draft.above;
  }
  commit=true;save(spacingOnly?'Changed text spacing':live?'Styled live value':(adding?'Added text: ':'Text: ')+draft.value.content.slice(0,50));dlg.close();
 },spacingOnly?resetGaps:adding?null:reset,spacingOnly?'Default spacing':live?'Reset style':'Reset text');
 for(const field of [content,size,spacing,letterCase,hidden,placement])field?.addEventListener('input',update);
 size.onblur=()=>{size.value=Math.min(80,Math.max(9,Number(size.value)||actualSize))};
 dlg.addEventListener('close',()=>{
  textDraft=null;
  editing=true;bar.hidden=false;root.classList.add('dashboard-editing');root.classList.toggle('app-text-editing',marked);
  applyBrand();scan();
  if(adding&&!commit){window.scrollTo({top:scrollBefore,behavior:'instant'});return}
  const focus=target();
  if(focus?.isConnected&&!focus.hidden)focus.scrollIntoView({block:'nearest',behavior:'instant'});
 },{once:true});
 update();const initialDraft=JSON.stringify(draft);dlg.hasChanges=()=>JSON.stringify(draft)!==initialDraft;dlg.showModal();
 const anchor=target().closest('.app-text-block')||target();
 anchor.scrollIntoView({block:'center',behavior:'instant'});
 const r=anchor.getBoundingClientRect();
 const right=r.left+r.width/2<=innerWidth/2||r.width>innerWidth/2;
 const x=right?innerWidth-dlg.offsetWidth-24:Math.max(14,main.getBoundingClientRect().left+12);
 panel.position(x,(innerHeight-dlg.offsetHeight)/2);
 if(spacingOnly)gap.focus();else if(live)size.focus();else{content.focus();content.select()}
}

// A stack uses one grid cell. Keep the original cards in their original DOM
// so live renderers, keyboard controls, pinning and drag handles keep working.
const piles=new WeakMap(),measured=new Set();
function measurePile(list){
 let top=0;
 for(const card of list){
  if(!card.isConnected)continue;
  const offset=top+'px';
  if(card.style.getPropertyValue('--pile-offset')!==offset)card.style.setProperty('--pile-offset',offset);
  top+=card.offsetHeight+16;
 }
}
const pileObserver=new ResizeObserver(entries=>{
 const groups=new Set(entries.map(e=>piles.get(e.target)).filter(Boolean));
 for(const list of groups)measurePile(list);
});
function clearPile(card){
 if(!measured.delete(card))return;
 pileObserver.unobserve(card);piles.delete(card);card.removeAttribute('data-pile');
 card.style.removeProperty('--pile-offset');
}
function placePile(list,split){
 for(const [i,card] of list.entries()){
  card.dataset.pile=i?'member':'top';
  card.toggleAttribute('data-split-card',split);
  piles.set(card,list);
  if(!measured.has(card)){measured.add(card);pileObserver.observe(card)}
 }
 measurePile(list);
}
function removeBelow(id){
 const setting=prefs.cards[id];if(!setting)return;
 delete setting.under;delete setting.depth;delete setting.beforeStack;
}
function unstackCard(card){
 const id=card.dataset.editKey;
 const v=prefs.cards[id];
 if(v&&'beforeStack' in v){
  if(v.beforeStack)prefs.placements[id]=v.beforeStack;else delete prefs.placements[id];
 }
 removeBelow(id);save('Unstacked '+cardTitle(card));scan();
}
function stackTarget(source,dest){
 if(!source||!dest||source===dest||source.closest('section')!==dest.closest('section')||source.closest('.news-feed')||dest.closest('.news-feed'))return false;
 if(!dest.parentElement.matches('[data-editor-grid]')||!shownInLayout(dest))return false;
 if(source.parentElement!==dest.parentElement){
  const row=dest.parentElement,origin=origins.get(source.dataset.editKey);
  if(!origin||rowRegistry.get(row.dataset.appRowId)!==row||source.contains(row)||row.contains(source))return false;
  if(!row.matches('.app-widget-row')&&!row.parentElement.matches('section'))return false;
 }
 return source.dataset.pile!=='top';
}
function putBelow(card,anchor){
 if(!stackTarget(card,anchor))return;
 const root=piles.get(anchor)?.[0]||anchor;
 const next=(piles.get(root)||[root]).filter(n=>n!==card);
 next.splice(next.indexOf(anchor)+1,0,card);
 const id=card.dataset.editKey;
 const previous=prefs.cards[id]?.beforeStack??prefs.placements[id]??'';
 unpair(id);
 if(card.parentElement!==anchor.parentElement)prefs.placements[id]=anchor.parentElement.dataset.appRowId;
 if((prefs.placements[id]||'')!==previous)(prefs.cards[id]??={}).beforeStack=previous;
 next.slice(1).forEach((item,depth)=>{
  const v=prefs.cards[item.dataset.editKey]??={};
  v.under=root.dataset.editKey;v.depth=depth;
 });
 save('Stacked '+cardTitle(card)+' below '+cardTitle(anchor));scan();
 window.dispatchEvent(new Event('xian-layout-change'));
}
function stackOptions(c){
 const targets=siblingCards(c).filter(t=>stackTarget(c,t));
 if(!targets.length)return;
 const select=el('select');select.setAttribute('aria-label','Stack under');
 for(const [i,target] of targets.entries())select.add(new Option(cardTitle(target),String(i)));
 dialog.append(el('p','Keep cards together in one column'),select);
 button('Stack below',()=>{putBelow(c,targets[select.selectedIndex]);dialog.close()},dialog);
}
function stackTools(c,tools){
 const id=c.dataset.editKey,attached=!!prefs.cards[id]?.under;
 let back=tools.querySelector('.pile-exit');
 if(attached&&!back){
  back=button('',()=>unstackCard(c),tools);back.className='editor-icon pile-exit';
  back.title='Unstack · restore original position';back.setAttribute('aria-label','Unstack '+cardTitle(c));
  actionIcon(back,'M5 10V4h6M5 4l8 8M14 5h5v14H5v-5');
 }
 if(back)back.hidden=!attached;
 const skills=c.querySelector(':scope>.dc-skills:has(.dc-skill-group)');
 if(!skills)return;
 const config=prefs.cards[id];
 const split=config?.skillColumns!==1&&!(config?.split>1||config?.beside||config?.under);
 skills.classList.toggle('skill-columns',split);
 let picker=tools.querySelector('.skill-picker');
 if(!picker){
  picker=el('select',undefined,'skill-picker');
  picker.setAttribute('aria-label','Skill columns');picker.title='Active and passive skills inside this card';
  picker.add(new Option('Skills · 1 col','1'));picker.add(new Option('Skills · 2 cols','2'));
  picker.onchange=()=>{
   (prefs.cards[id]??={}).skillColumns=Number(picker.value);
   if(picker.value==='2'&&stackGrid(c.parentElement)){
    unpair(id);prefs.cards[id].split=1;
   }
   save('Skill columns');scan();
  };
  tools.append(picker);
 }
 picker.value=split?'2':'1';
}
const insertHint=el('div',undefined,'pile-hint');
insertHint.dataset.editorUi='true';insertHint.hidden=true;document.body.append(insertHint);
function belowPoint(event){
 const moving=drag||(rowDrag?.matches('.card,.quick-track-card')?rowDrag:null);
 if(!editing||!moving?.isConnected||moving.closest('.news-feed'))return null;
 const parent=event.target.closest('[data-editor-grid]');
 if(!parent||parent.closest('section')!==moving.closest('section'))return null;
 const x=event.clientX,y=event.clientY;
 let dest=null,edge=-Infinity;
 for(const card of parent.children){
  if(!card.matches('.card,.quick-track-card')||!card.offsetWidth)continue;
  const r=card.getBoundingClientRect();
  if(x<r.left||x>r.right||r.top>y||r.top<edge)continue;
  edge=r.top;
  dest=y>=r.bottom-Math.min(60,Math.max(20,r.height*.3))?card:null;
 }
 if(!dest||!stackTarget(moving,dest)||event.target.closest('.editor-empty-slot'))return null;
 return dest;
}
document.addEventListener('dragover',e=>{
 const dest=belowPoint(e);
 insertHint.hidden=!dest;
 if(!dest)return;
 e.preventDefault();
 const r=dest.getBoundingClientRect();
 const caption='↓  Stack below · '+cardTitle(dest);
 if(insertHint.textContent!==caption)insertHint.textContent=caption;
 insertHint.style.left=r.left+'px';insertHint.style.width=r.width+'px';
 insertHint.style.top=Math.max(2,Math.min(innerHeight-34,r.bottom-20))+'px';
},true);
document.addEventListener('drop',e=>{
 const dest=belowPoint(e);
 if(!dest)return;
 e.preventDefault();e.stopImmediatePropagation();
 const source=drag||rowDrag;drag=rowDrag=null;clearDrag57();putBelow(source,dest);
},true);

// Layout widgets belong to the current page. Content corrections have their own private store.
function field57(host,title,kind='text',value=''){
 const label=el('label',undefined,'tx-field'),input=el(kind==='multiline'?'textarea':'input');
 if(kind!=='multiline')input.type=kind;
 if(kind!=='file')input.value=value;
 input.setAttribute('aria-label',title);label.append(el('span',title),input);host.append(label);
 return input;
}
function slider57(host,label,min,max,value,changed){
 const range=field57(host,label,'range');
 range.min=min;range.max=max;range.value=value;
 const out=el('output');range.previousSibling.append(out);
 range.oninput=()=>{out.textContent=range.value;changed(+range.value)};
 range.oninput();return range;
}
function photo57(host,changed){
 const input=field57(host,'Choose image','file'),msg=el('small','PNG, JPEG, WebP or AVIF · up to 10 MB');
 input.accept=XianUploads.accept();host.append(XianPhotos.picker(input),msg);
 let version=0;
 input.onchange=async()=>{
  const ticket=++version;
  const apply=host.closest("dialog").querySelector(".tx-save");apply.disabled=true;
  try{
   const file=XianUploads.file(input.files[0]);
   if(!file||file.size>10*1024*1024)throw Error();
   msg.textContent='Preparing image…';
   const bitmap=await createImageBitmap(file);
   const ratio=Math.min(1,1920/Math.max(bitmap.width,bitmap.height)),canvas=el('canvas');
   canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
   canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
   const blob=await new Promise(r=>canvas.toBlob(r,'image/webp',.91));
   if(!blob)throw Error();
   if(ticket===version){changed(blob);msg.textContent='Ready · '+canvas.width+' × '+canvas.height}
  }catch{if(ticket===version){input.value='';msg.textContent='Choose a readable PNG, JPEG, WebP or AVIF under 10 MB.'}}
  finally{if(ticket===version)apply.disabled=false}
 };
 return ()=>{version++;host.closest('dialog').querySelector('.tx-save').disabled=false;input.value='';msg.textContent='Choose another image'};
}
function parseVideo57(value,offset){
 let url;
 try{url=new URL(value.trim())}catch{}
 const host=url?.hostname.replace(/^(www\.|m\.|music\.)/,'');
 let id;
 if(url?.protocol==='https:'&&!url.username&&!url.password&&!url.port){
  if(host==='youtu.be')id=url.pathname.slice(1);
  if(host==='youtube.com'||host==='youtube-nocookie.com')id=url.pathname==='/watch'?url.searchParams.get('v'):url.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)\/?$/)?.[1];
 }
 if(!/^[\w-]{11}$/.test(id))throw Error('Use an HTTPS YouTube watch or share link.');
 const t=(offset.trim()||url.searchParams.get('t')||url.searchParams.get('start')||url.hash.match(/^#t=(.+)$/)?.[1]||'0').toLowerCase();
 let start;
 if(/^\d+(?::[0-5]\d){0,2}$/.test(t))start=t.split(':').reduce((n,v)=>n*60+Number(v),0);
 else if(/^(?:\d+h)?(?:\d+m)?(?:\d+s)?$/.test(t))start=[...t.matchAll(/(\d+)([hms])/g)].reduce((n,m)=>n+(+m[1])*({h:3600,m:60,s:1}[m[2]]),0);
 if(!Number.isInteger(start)||start<0||start>86400)throw Error('Enter seconds or a timestamp such as 02:35 or 1:02:35.');
 return {video:id,start};
}
window.XianGuideEditor=(id,original,current)=>{
 const panel=textPanel(original.image?'Guide photo':original.text?'Guide text':'Guide video');
 const {dialog:dlg,body}=panel;
 dlg.classList.add('lib-form');
 let draft,dirty=false,reset=false,url;
 const message=el('p','Changes sync to your paired phone. Reset restores the original guide.');
 body.append(message);
 if(original.image){
  const img=el('img');img.className='lib-photo';body.append(img);
  if(current.image){img.dataset.noteImage=current.image;XianContent.hydrate(img)}else img.hidden=true;
  const clear=photo57(body,blob=>{
   if(url)URL.revokeObjectURL(url);
   delete img.dataset.noteImage;img.src=url=URL.createObjectURL(blob);img.hidden=false;draft=blob;
  });
  dlg.addEventListener('close',()=>{if(url)URL.revokeObjectURL(url)});
  draft=null;panel.reset=()=>{clear();img.hidden=true;draft=null};
 }else if(original.text){
  const input=field57(body,'Text','multiline',current.text??original.text);
  input.maxLength=8000;input.rows=7;draft=()=>({text:input.value.trim()});
  panel.reset=()=>input.value=original.text;
 }else{
  const link=field57(body,'YouTube link','url'),time=field57(body,'Start at','text');
  time.placeholder='From link or 0:00';
  function fill(v){link.value=v.video?'https://youtu.be/'+v.video:'';time.value=v.video?String(v.start):''}
  fill(current.video?current:original);panel.reset=()=>fill(original);
  link.oninput=()=>{time.value=''};
  draft=()=>parseVideo57(link.value,time.value);
 }
 const error=el('small');error.setAttribute('role','alert');body.append(error);
 body.oninput=()=>{dirty=true;reset=false;error.textContent=''};dlg.hasChanges=()=>dirty;
 const ok=panel.actions(async()=>{
  try{
   ok.disabled=true;
   let patch;
   if(!reset){
    if(original.image){
     if(!draft)throw Error('Choose a photo first.');
     patch={image:await XianContent.storePhoto(draft)};
    }else{
     patch=draft();
     if(original.text&&!patch.text)throw Error('Enter some text or reset the paragraph.');
    }
   }
   if(!dlg.open)return;
   XianContent.change(id,patch);
   if(current.image&&current.image!==patch?.image)XianContent.release(current.image);
   dlg.close();
  }catch(e){error.textContent=e.message;ok.disabled=false}
 },()=>{panel.reset();dirty=reset=true;error.textContent='Original version selected. Apply to confirm.'},'Reset');
 dlg.showModal();
};

// Only highlight targets that actually accepted dragover. Clean up after Escape as well as drop.
let held57,over57;
function clearDrag57(){
 insertHint.hidden=true;
 held57?.classList.remove('lib-held');over57?.classList.remove('lib-over');held57=over57=null;
 main.querySelectorAll('.editor-drop-active').forEach(n=>n.classList.remove('editor-drop-active'));
}
document.addEventListener('dragstart',e=>{
 const grip=e.target.closest('[draggable=true]');
 if(!editing||!grip||!grip.closest('.edit-row-tools,.edit-card-tools,.note-tile-head'))return;
 clearDrag57();
 held57=grip.closest('.edit-row-tools')?.parentElement||grip.closest('.card,.quick-track-card,.note-tile');
 if(!held57)return;
 e.dataTransfer.effectAllowed='move';held57.classList.add('lib-held');
 e.dataTransfer.setDragImage(held57,Math.max(0,e.clientX-held57.getBoundingClientRect().left),Math.max(0,e.clientY-held57.getBoundingClientRect().top));
},true);
document.addEventListener('dragover',e=>{
 if(!held57)return;
 const over=e.defaultPrevented?e.target.closest('.editor-empty-slot')||e.target.closest(held57.matches('.note-tile')?'.note-tile':rowDrag?'[data-row-key]':'.editor-empty-slot,.card,.quick-track-card'):null;
 if(over!==over57){over57?.classList.remove('lib-over');over57=over;if(over&&over!==held57)over.classList.add('lib-over')}
});
for(const event of ['dragend','drop'])document.addEventListener(event,clearDrag57,true);

function libCurrent(){return [...main.querySelectorAll(':scope>section')].find(s=>getComputedStyle(s).display!=='none')}
function reveal57(id){
 scan();requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:'center',behavior:'smooth'}));
}
function makeRow57(section,count){
 const id='app-row-'+crypto.randomUUID();
 prefs.customRows.push({id,section:section.id,columns:count});
 prefs.grids[id]={columns:count,responsive:true};
 save('Added '+count+' column row');reveal57(id);
}
function openWidgetPicker(target=null,slot){
 const section=target?.closest?.('section')||libCurrent();if(!section)return;
 const inSlot=Number.isInteger(slot);
 const {dialog:dlg,body}=textPanel('Add widgets');dlg.classList.add('lib-picker');
 function group(title){
  const grid=el('div',undefined,'lib-grid');body.append(el('h3',title),grid);return grid;
 }
 function tile(grid,title,shape,action){
  const b=button('',()=>{dlg.close();action()},grid);
  const icon=el('div',undefined,'lib-demo');
  icon.setAttribute('aria-hidden','true');
  if(typeof shape==='number')for(let i=0;i<shape;i++)icon.append(el('span'));
  else{icon.classList.add('lib-'+shape);icon.append(el('b',shape==='text'?'':'Aa'),el('i'))}
  b.append(icon,el('span',title));return b;
 }
 if(!inSlot){
  const layouts=group('Rows');
  for(const n of [1,2,3,4])tile(layouts,n===1?'Full width':n+' columns',n,()=>makeRow57(section,n));
 }
 const contents=group(inSlot?'Fill this column':'Content');
 for(const [kind,title] of [['title','Title'],['text','Text'],['both','Title + text'],['banner','Banner']]){
  tile(contents,title,kind,()=>compose57(section,kind,inSlot?target:null,slot));
 }
 if(!inSlot){
  const details=el('details'),summary=el('summary','Live cards on Home');
  details.append(summary);body.append(details);
  for(const c of widgetSources().filter(c=>!c.matches('.news-toolbar,.news-empty')&&!c.closest('#overview')&&origins.get(c.dataset.editKey)?.anchor.parentElement?.closest('section')?.id!=='overview'&&!prefs.pins.includes(c.dataset.editKey))){
   const sid=c.closest('section')?.id;if(!sid)continue;
   const page=document.querySelector('a[href="#'+CSS.escape(sid)+'"]')?.textContent.trim()||sid;
   button('+  '+page+'  ·  '+cardTitle(c),()=>{pin(c);dlg.close()},details);
  }
  if(details.children.length===1)details.append(el('p','All available cards are already on Home.'));
 }
 dlg.showModal();
}

function compose57(section,kind,row,slot,spec){
 const banner=kind==='banner',panel=textPanel(spec?'Edit banner':banner?'Add banner':kind==='both'?'Add title + text':'Add '+kind);
 const {body,dialog:dlg}=panel;dlg.classList.add('lib-form');
 const id=spec?.id||'app-text-'+crypto.randomUUID();
 const title=kind!=='text'&&!spec?field57(body,'Title'):null;
 if(title)title.maxLength=140;
 const copy=kind!=='title'&&!spec?field57(body,'Text','multiline'):null;
 if(copy){copy.maxLength=3000;copy.rows=3}
 const options={height:160,position:50,shade:50,...spec?.banner};
 let favorites,url,dirty=false;
 if(banner){
  const example=el('div',undefined,'lib-example'),photo=el('img'),t=el('b'),p=el('span');
  example.append(photo,t,p);body.prepend(example);
  if(options.image){photo.dataset.noteImage=options.image;XianContent.hydrate(photo)}
  function show(){
   example.style.setProperty('--lib-preview',options.height+'px');photo.style.objectPosition='50% '+options.position+'%';photo.style.opacity=1-options.shade/100;
   const node=document.getElementById(id);
   t.textContent=title?.value||node?.querySelector('h2')?.textContent||'';
   p.textContent=copy?.value||node?.querySelector('p')?.textContent||'';
  }
  if(title)title.oninput=copy.oninput=show;
  const controls={};
  favorites=XianPhotos.tools(body,'widget-banner',(file,key)=>{
   if(url)URL.revokeObjectURL(url);
   dirty=true;options.image=key;delete photo.dataset.noteImage;photo.src=url=URL.createObjectURL(file);
  },()=>({height:options.height,position:options.position,shade:options.shade}),saved=>{
   for(const [name,input] of Object.entries(controls)){
    input.value=saved[name];input.dispatchEvent(new Event('input'));
   }
  },options.image||null);
  button('Remove photo',()=>{favorites.clear();delete options.image;delete photo.dataset.noteImage;photo.removeAttribute('src');dirty=true},body);
  for(const [name,label,min,max] of [['height','Minimum height (px)',80,360],['position','Vertical position (%)',0,100],['shade','Darken (%)',0,95]])
   controls[name]=slider57(body,label,min,max,options[name],v=>{options[name]=v;show()});
  dlg.addEventListener('close',()=>{if(url)URL.revokeObjectURL(url)});
 }
 const error=el('small');error.setAttribute('role','alert');body.append(error);
 body.oninput=()=>dirty=true;dlg.hasChanges=()=>dirty;
 const apply=panel.actions(async()=>{
  if(!banner&&[title,copy].some(i=>i&&!i.value.trim())){error.textContent='Fill in the text before adding this widget.';return}
  apply.disabled=true;
  try{
   if(!dlg.open)return;
   if(!spec){
    prefs.extraTexts.push({id,section:section.id,kind:kind==='both'||banner?null:kind,title:title?.value.trim(),content:kind==='title'?title.value.trim():copy?.value.trim(),banner:banner?options:undefined});
    if(row){prefs.placements[id]=row.dataset.appRowId;prefs.cards[id]={slot,span:1}}
   }else spec.banner=options;
   if(!save(spec?'Edited banner':'Added '+kind))throw Error('Storage unavailable.');
   favorites?.save();dlg.close();reveal57(id);
  }catch(e){apply.disabled=false;error.textContent=e.message}
 });
 dlg.showModal();
}
function renderBanner57(block,spec){
 const opts=spec?.banner;if(!opts)return;
 block.classList.add('lib-banner');
 let img=block.querySelector(':scope>.lib-background');
 if(!img){img=el('img',undefined,'lib-background');img.alt='';img.draggable=false;block.prepend(img)}
 if(opts.image!==img.dataset.noteImage){
  img.removeAttribute('src');delete img.dataset.noteImage;
  if(opts.image){img.dataset.noteImage=opts.image;XianContent.hydrate(img)}
 }
 block.style.setProperty('--lib-height',opts.height+'px');img.style.objectPosition='50% '+opts.position+'%';img.style.opacity=1-opts.shade/100;
 const tools=block.querySelector(':scope>.edit-card-tools');
 if(tools&&!tools.querySelector('.lib-picture')){
  const edit=button('',()=>compose57(block.closest('section'),'banner',null,null,prefs.extraTexts.find(x=>x.id===block.id)),tools);
  edit.title='Edit banner';edit.setAttribute('aria-label',edit.title);
  edit.className='editor-icon lib-picture';actionIcon(edit,'M3 4h18v16H3zM3 16l5-5 5 5 3-3 5 5M15 8h1v1h-1z');
 }
}
function slot57(empty,parent,slot){
 empty.tabIndex=0;empty.setAttribute('role','button');empty.title='Drop a card or add content';
 empty.firstElementChild.textContent='+  Add widget or drop a card';
 empty.onclick=()=>openWidgetPicker(parent,slot);
 empty.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();empty.click()}};
}

const newsDefaults57={lines:4,body:14,link:11,date:12,icon:'next'};
let newsDraft57=null;
function styleNews57(settings=newsDraft57||prefs.newsStyle){
 const feed=document.getElementById('newsFeed');if(!feed)return;
 const v={...newsDefaults57,...settings};
 for(const [prop,val] of Object.entries(v))feed.style.setProperty('--lib-'+prop,val+(['body','link','date'].includes(prop)?'px':''));
 for(const name of ['clock','ink'])if(!v[name])feed.style.removeProperty('--lib-'+name);
 window.XianNewsIcon?.(v.icon);
}
function editNews57(){
 const panel=textPanel('News cards'),{dialog:dlg,body}=panel;
 dlg.classList.add('lib-form');
 let draft={...newsDefaults57,...prefs.newsStyle},dirty=false;
 function controls(){
  newsDraft57=draft;body.replaceChildren();
  for(const [name,label,min,max] of [['lines','Preview lines',1,9],['body','Preview text (px)',11,20],['link','Read article (px)',9,17],['date','Date and time (px)',10,18]])
   slider57(body,label,min,max,draft[name],v=>{draft[name]=v;styleNews57(draft)});
  const label=el('label',undefined,'tx-field'),icons=el('select');
  for(const [key,name] of [['next','Arrow'],['out','Open'],['chevron','Chevron'],['none','No icon']])icons.add(new Option(name,key));
  label.append(el('span','Read article icon'),icons);body.append(label);
  icons.value=draft.icon;icons.onchange=()=>{draft.icon=icons.value;dirty=true;styleNews57(draft)};
  for(const [name,label,colour] of [['ink','Read article colour','#7bb8ea'],['clock','Clock colour','#bdbdbd']]){
   const input=field57(body,label,'color',draft[name]||colour);
   input.oninput=()=>{draft[name]=input.value;dirty=true;styleNews57(draft)};
  }
 }
 controls();body.addEventListener('input',()=>dirty=true);dlg.hasChanges=()=>dirty;
 panel.actions(()=>{prefs.newsStyle=draft;save('News card style');dlg.close()},()=>{
  draft={...newsDefaults57};dirty=true;controls();styleNews57(draft);
 },'Reset');
 dlg.onclose=()=>{newsDraft57=null;styleNews57()};dlg.showModal();
}
function library57(){
 const head=main.querySelector('#news .section-head');
 if(head&&!head.querySelector('.lib-news')){
  const style=button('News cards',editNews57,head);style.dataset.editorUi='true';style.className='lib-news btn';
 }
 styleNews57();
}


// Shared app customization: existing cards, new widgets, text and menu all use prefs.
prefs.placements??={};prefs.customRows??=[];prefs.pins??=[];prefs.texts??={};prefs.menu??={};
if(prefs.pins.some(id=>typeof id==='string' && id.startsWith('arm-overview-')))document.getElementById('character')?.dispatchEvent(new Event('xian-prepare-home-pins'));
const logKey=()=>key===classicKey?'xian-app-edit-history-v1':'xian-app-edit-history-eclipse-v1';
const journal=window.XianBranding.journal;
// Both layouts share one limited storage, so an older full history is made smaller for both. Its contents stay the same.
for(const id of ['xian-app-edit-history-v1','xian-app-edit-history-eclipse-v1'])try{journal.compact(id)}catch{}
function readHistory(){
 try{return journal.unpack(localStorage.getItem(historyKey)).filter(e=>e&&typeof e.before==='object'&&typeof e.after==='object').slice(-50)}catch{}
 return [];
}
let historyKey=logKey(),history=readHistory();
let lastEdit=JSON.stringify(prefs),undoStack=[],redoStack=[],restoring=false;
function rememberEdit(label){
 const after=JSON.stringify(prefs);
 if(after===lastEdit)return;
 const previous=lastEdit;
 lastEdit=after;
 if(restoring)return;
 const entry={at:new Date().toISOString(),label:typeof label==='string'?label:'Dashboard preferences',
   before:JSON.parse(previous),after:JSON.parse(after)};
 history.push(entry);undoStack.push(entry);redoStack=[];
 while(history.length>50)history.shift();
 let packed=journal.pack(history);
 while(packed.length>900000){history.shift();packed=journal.pack(history)}
 localStorage.setItem(historyKey,packed);
}
function restorePrefs(value,label,switching=false){for(const k of Object.keys(prefs))delete prefs[k];Object.assign(prefs,structuredClone(value));prefs.cards??={};prefs.rows??={};prefs.grids??={};prefs.placements??={};prefs.customRows??=[];prefs.pins??=[];prefs.texts??={};prefs.menu??={};prefs.extraTexts??=[];prefs.deletedWidgets??={};prefs.deletedRows??={};if(!switching)save(label);applyMenu();applyBrand();branding.reload?.();ticketEditor.reload();scan()}
function undo(){const e=undoStack.pop();if(!e)return;restoring=true;restorePrefs(e.before);restoring=false;redoStack.push(e)}
function redo(){const e=redoStack.pop();if(!e)return;restoring=true;restorePrefs(e.after);restoring=false;undoStack.push(e)}
function actionIcon(b,shape){const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');icon.classList.add('editor-action-icon');icon.innerHTML='<path d="'+shape+'"/>';b.prepend(icon);return b}
const historyActions=el('div',undefined,'editor-history-actions');bar.querySelector('strong').after(historyActions);
for(const [title,fn,shape]of [['Undo',undo,'M9 5 4 10l5 5M4 10h9a6 6 0 0 1 6 6'],['Redo',redo,'m15 5 5 5-5 5m5-5h-9a6 6 0 0 0-6 6']]){const b=button('',fn,historyActions);b.title=title;b.setAttribute('aria-label',title);b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+shape+'"/></svg>';}
const markTexts=actionIcon(button('Edit text',()=>{
 const on=document.documentElement.classList.toggle('app-text-editing');
 markTexts.setAttribute('aria-pressed',String(on));
},customize),'M4 5h16M12 5v15M8 20h8');
markTexts.classList.add('editor-customize');
actionIcon(button('Edit Menu',openMenu,customize),'M8 6h12M8 12h12M8 18h12M4 6h.1M4 12h.1M4 18h.1').classList.add('editor-customize');
actionIcon(button('Add widgets',()=>openWidgetPicker(),customize),'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM17.5 14v7M14 17.5h7').classList.add('editor-customize');
// Give every layout editor the same outside-click and Escape behaviour.
// Only clicks that both start and end on the backdrop can close it.
function editorDismiss(dlg,dirty=()=>false,busy=()=>false){
 let down=false;
 const outside=e=>{
  const r=dlg.getBoundingClientRect();
  return e.target===dlg&&(e.clientX<r.left||e.clientX>=r.right||e.clientY<r.top||e.clientY>=r.bottom);
 };
 function dismiss(){
  if(!dlg.open||busy())return;
  if(!dirty()){dlg.close();return}
  const prompt=el('dialog',undefined,'menu-warning'),actions=el('div');
  prompt.dataset.editorUi='true';
  prompt.append(el('h2','Discard changes?'),el('p','Keep editing to apply your changes, or discard them and close.'),actions);
  button('Keep editing',()=>prompt.close(),actions);
  button('Discard',()=>{prompt.close();dlg.close()},actions).className='menu-danger';
  prompt.onclose=()=>prompt.remove();
  document.body.append(prompt);prompt.showModal();
 }
 dlg.onpointerdown=e=>{down=e.button===0&&outside(e)};
 dlg.onclick=e=>{if(down&&outside(e))dismiss();down=false};
 dlg.oncancel=e=>{if(!e.defaultPrevented){e.preventDefault();dismiss()}};
 return dismiss;
}
function dialogStart(title){
 if(dialog.open)dialog.close();
 dialog.classList.remove('hero-image-dialog','hidden-preview');
 dialog.replaceChildren();dialog.setAttribute('aria-label',title);
 const header=el('header',undefined,'editor-modal-header');
 header.append(el('h2',title));
 const close=button('',()=>dialog.close(),header);
 close.className='editor-modal-close';close.setAttribute('aria-label','Close '+title);
 close.innerHTML='<svg viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6"/></svg>';dialog.append(header);
}
function frameDialog(dirty,busy){
 const body=el('div',undefined,'layout-scroll'),foot=dialog.querySelector(':scope>.editor-dialog-actions');
 for(const child of [...dialog.children])if(!child.matches('.editor-modal-header,.editor-preview-sticky,.editor-dialog-actions'))body.append(child);
 foot.before(body);
 const dismiss=editorDismiss(dialog,dirty,busy);
 dialog.querySelector('.editor-modal-close').onclick=dismiss;
 const cancel=foot.querySelector('.layout-cancel');if(cancel)cancel.onclick=dismiss;
 for(const b of foot.querySelectorAll('.editor-save'))if(!b.querySelector('svg'))b.insertAdjacentHTML('afterbegin',checkIcon);
 const head=dialog.querySelector('.editor-modal-header');head.tabIndex=-1;
 dialog.showModal();head.focus({preventScroll:true});body.scrollTop=0;
}
function dialogEnd(){
 const actions=el('div',undefined,'editor-dialog-actions'),primary=dialog.querySelector('.editor-inline-primary');
 button(primary?'Cancel':'Close',()=>dialog.close(),actions);
 if(primary){primary.classList.remove('editor-inline-primary');actions.append(primary)}
 dialog.append(actions);frameDialog();
}
const menuNav=document.querySelector('.nav'),menuDefaults=[...menuNav.querySelectorAll(':scope>a')],utilityDefaults=[...footer.querySelectorAll(':scope>button')];
function menuId(n){if(n===editButton)return 'utility-edit';if(n.id==='openSettings')return 'utility-settings';return n.hash||(n.id==='app-connection-menu'?'utility-connection':'utility-sync')}
const menuLabel=a=>{if(a===editButton)return null;let label=a.querySelector(':scope>.app-menu-label');if(label)return label;const direct=[...a.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim());if(direct.length){label=el('span',direct.map(n=>n.textContent).join('').trim(),'app-menu-label');direct[0].before(label);direct.forEach(n=>n.remove())}else{label=[...a.children].find(n=>n.tagName==='SPAN'&&!n.classList.contains('nav-ico')&&!n.matches('[id]'));if(label)label.classList.add('app-menu-label')}return label};const menuOriginalLabels=new Map([...menuDefaults,...utilityDefaults].map(a=>[menuId(a),a===editButton?'Edit layout':menuLabel(a)?.textContent.trim()||a.title]));
const optionalTools=['utility-sync','utility-connection'];
const classicPages=menuDefaults.filter(a=>a.dataset?.eclipseOnly===undefined);
const bottomPages=()=>new Set((prefs.menu.bottomPages||[]).filter(h=>h!=='#overview'));const navItems=()=>classicPages.filter(a=>!bottomPages().has(a.hash));const footItems=()=>[...classicPages.filter(a=>bottomPages().has(a.hash)),...utilityDefaults];
// Groups belong to the Eclipse layout. Existing page order, hidden tools and
// Character tab order are read without writing a migration to either layout.
function eclipseMenuPlan(menu,pages,tools,tabNames){
 const array=value=>Array.isArray(value)?value:[];
 const ordered=(ids,order)=>[...new Set([...array(order),...ids])].filter(id=>ids.includes(id));
 const bottom=pages.filter(id=>id!=='#overview'&&array(menu.bottomPages).includes(id));
 const tabs=tabNames.map(name=>name==='Overview'?'#character':'tab:'+name);
 const remaining=new Set(pages.filter(id=>!bottom.includes(id)));
 const take=ids=>ordered(ids.filter(id=>remaining.delete(id)),menu.order);
 // Abyss is a page of its own. It follows Field Bosses at the top.
 const place=(items,id)=>items.splice(id==='#abyss'&&items.includes('#desktop-bosses')?items.indexOf('#desktop-bosses')+1:items.length,0,id);
 const groups=[
  {id:'top',title:'Top',items:take(['#overview','#checklist','#event-timers','#desktop-bosses','#abyss','#ask-xian'])},
  {id:'character',title:'Character',items:tabs.filter(id=>id!=='#character'||remaining.delete(id))},
  {id:'tools',title:'Tools',items:take(['#combat-meter','#players','#legion','#progress','#market','#map','#pets'])},
  {id:'information',title:'Information',items:take(['#guides','#news','#notes','#event-alerts','#extras','#pc-stats',...remaining])},
  {id:'system',title:'System',items:ordered([...bottom,...tools],menu.utilityOrder)}
 ];
 const hidden=new Set([...array(menu.hidden).filter(id=>id!=='#overview'&&(pages.includes(id)||tabs.includes(id))),
  ...array(menu.hiddenTools).filter(id=>optionalTools.includes(id))]);
 const saved=array(menu.eclipseGroups);
 if(!saved.length){
  // In earlier Eclipse versions, moving or hiding Character removed its shortcuts.
  if(hidden.has('#character')||bottom.includes('#character'))for(const id of tabs)if(id!=='#character')hidden.add(id);
  return {groups,hidden};
 }
 const used=new Set(),available=new Set(groups.flatMap(g=>g.items)),known=new Set(available),copies=new Set();
 // V1.90 placed Abyss under Tools. Only an edit made since then keeps it there.
 const early=id=>id==='#abyss'&&menu.abyssPlaced!==true;
 const copy=id=>{const from=copiedItem(id);return !!from&&known.has(from)&&!copies.has(id)&&!!copies.add(id)};
 const normalize=g=>{
  used.add(g.id);
  const title=(typeof g.title==='string'&&g.title.trim().slice(0,40))||'Group';
  const items=array(g.items).filter(id=>canPlaceMenuItem(id,g.id)&&(copiedItem(id)?copy(id):!(early(id)&&g.id==='tools')&&available.delete(id)));
  return {id:g.id,title,items,...(g.id!=='top'&&g.hideTitle===true?{hideTitle:true}:{})};
 };
 const top=normalize(saved.find(g=>g?.id==='top')||{id:'top',items:[]});
 top.title='Top';
 const result=[top];
 for(const g of saved){
  if(g?.id!=='system'&&typeof g?.id==='string'&&g.id&&!used.has(g.id))result.push(normalize(g));
 }
 result.push(normalize(saved.find(g=>g?.id==='system')||{id:'system',title:'System'}));
 // New app features and newly discovered tabs stay reachable after an update.
 for(const group of groups){
  const destination=result.find(g=>g.id===group.id)||top;
  for(const id of group.items)if(available.delete(id))place(destination.items,id);
 }
 // A copy next to its own link would only be a double.
 top.items=top.items.filter(id=>!top.items.includes(copiedItem(id)));
 return {groups:result,hidden};
}
// "also:<id>" is a shortcut at the top. The link itself stays in its own group.
function copiedItem(id){return typeof id==='string'&&id.startsWith('also:')?id.slice(5):null}
function canPlaceMenuItem(id,group){
 if(typeof id!=='string')return false;
 if(copiedItem(id)!==null)return group==='top'&&!/^(utility-|#overview$)/.test(copiedItem(id));
 if(id.startsWith('utility-'))return group==='system';
 return id!=='#overview'||group!=='system';
}
function moveEclipseMenuItem(groups,id,group,before=null){
 const source=groups.find(g=>g.items.includes(id)),target=groups.find(g=>g.id===group);
 if(!source||!target||!canPlaceMenuItem(id,group)||before===id)return false;
 if(before!==null&&!target.items.includes(before))return false;
 source.items.splice(source.items.indexOf(id),1);
 target.items.splice(before===null?target.items.length:target.items.indexOf(before),0,id);
 return true;
}
function moveEclipseMenuGroup(groups,id,index){
 const from=groups.findIndex(g=>g.id===id);
 if(!Number.isInteger(index)||from<1||from===groups.length-1||index<1||index>=groups.length-1||from===index)return false;
 groups.splice(index,0,groups.splice(from,1)[0]);return true;
}
function eclipseMenuTabs(){
 const tabs=main.querySelector('#character .arm-tablist');
 const names=[...(tabs?.querySelectorAll('button[data-arm-tab]')||[])].map(b=>b.dataset.armTab).filter(n=>n!=='Alts');
 const standard=['Overview','Equipment',...(names.includes('Stones')?['Stones']:[]),'Skills','Arcana','Daevanion','Genus Insight','Pantheon','Upgrades',...['Dungeons','Inventory'].filter(n=>names.includes(n)),'Appearance','Stats','Titles','History'];
 if(names.length&&names.join()!==tabs.defaultTabs?.join())return names.flatMap(k=>k==='Overview'?[k,'Equipment','Appearance']:[k]);
 return [...new Set([...standard,...names])];
}
const eclipseNodes=new Map([...menuDefaults,...utilityDefaults].map(n=>[menuId(n),n]));
const eclipsePlan=()=>eclipseMenuPlan(prefs.menu,menuDefaults.map(menuId),utilityDefaults.map(menuId),eclipseMenuTabs());
window.XianEclipseMenu={plan:eclipsePlan,nodes:eclipseNodes,labels:()=>prefs.menu.labels||{}};
function applyEclipseMenu(){
 const {groups,hidden}=eclipsePlan();
 for(const group of groups){
  const parent=group.id==='system'?footer:menuNav;
  for(const id of group.items){
   const item=eclipseNodes.get(id);
   if(!item)continue; // Character shortcuts are owned by eclipse-nav.
   parent.append(item);item.hidden=hidden.has(id);
   const span=menuLabel(item);
   if(span&&item!==editButton){
    span.textContent=prefs.menu.labels?.[id]??menuOriginalLabels.get(id);
    item.setAttribute('aria-label',span.textContent);
   }
  }
 }
 applyEclipseSpacing(prefs.menu);
 editLabel();
}
// The three values are outer gaps only. Neither links nor headings lose
// padding when the player reduces the space between neighbouring rows.
function eclipseSpacing(menu){
 const preset=['comfortable-plus','compact','extra-compact'].includes(menu.density)?menu.density:'comfortable';
 const groups={comfortable:17,'comfortable-plus':3,compact:10,'extra-compact':0}[preset];
 const defaults={logo:12,items:preset==='extra-compact'?0:2,groups};
 const limits={logo:48,items:16,groups:36},values={...defaults};
 const saved=menu.eclipseSpacing?.[preset];
 for(const name of Object.keys(defaults)){
  const value=saved?.[name];
  if(Number.isInteger(value)&&value>=0&&value<=limits[name])values[name]=value;
 }
 return {preset,defaults,limits,values};
}
function applyEclipseSpacing(menu){
 const root=document.documentElement;
 const {preset,defaults,values}=eclipseSpacing(menu);
 root.dataset.menuDensity=preset;
 for(const [name,value] of Object.entries(values)){
  const property='--ecn-gap-'+name;
  if(value===defaults[name])root.style.removeProperty(property);
  else root.style.setProperty(property,value+'px');
 }
}
function applyMenu(){
 if(key===eclipseKey)return applyEclipseMenu();
 for(const name of ['logo','items','groups'])document.documentElement.style.removeProperty('--ecn-gap-'+name);
 for(const link of menuDefaults)if(link.dataset?.eclipseOnly!==undefined)link.remove();
 const groups=[[menuNav,navItems(),prefs.menu.order],[footer,footItems(),prefs.menu.utilityOrder]];for(const [parent,defaults,saved]of groups){const order=[...(saved||defaults.map(menuId))];if(parent===menuNav){for(const id of ['#event-alerts','#desktop-bosses'])if(!order.includes(id)){const after=id==='#event-alerts'?'#event-timers':'#event-alerts';order.splice(Math.max(0,order.indexOf(after)+1),0,id)}if(order.includes('#combat-meter')&&!order.includes('#abyss'))order.splice(order.indexOf('#combat-meter')+1,0,'#abyss')}for(const a of [...defaults].sort((a,b)=>(order.indexOf(menuId(a))<0?999:order.indexOf(menuId(a)))-(order.indexOf(menuId(b))<0?999:order.indexOf(menuId(b))))){parent.append(a);a.hidden=a.hash?(a.hash!=='#overview'&&!!prefs.menu.hidden?.includes(a.hash)):(optionalTools.includes(menuId(a))&&!!prefs.menu.hiddenTools?.includes(menuId(a)));const span=menuLabel(a);if(span&&a!==editButton){span.textContent=prefs.menu.labels?.[menuId(a)]??menuOriginalLabels.get(menuId(a));a.setAttribute('aria-label',span.textContent)}}}document.documentElement.dataset.menuDensity=prefs.menu.density==='compact'?'compact':'comfortable';editLabel()}
function openMenu(){
 const panel=textPanel('Edit menu'),dlg=panel.dialog,body=panel.body,foot=dlg.querySelector('footer');
 dlg.classList.add('menu-panel');
 const eclipse=key===eclipseKey;
 if(eclipse)dlg.classList.add('ecm-panel');
 const groups=[[menuNav,navItems,'order','Pages'],[footer,footItems,'utilityOrder','Bottom group']];
 const entries=([parent,members])=>[...parent.children].filter(a=>members().includes(a));
 const density=el('div',undefined,'menu-spacing'),seg=el('div',undefined,'tx-kinds');
 seg.setAttribute('role','group');seg.setAttribute('aria-label','Menu spacing');
 density.append(el('strong','Menu spacing'),seg);
 const hint=el('small','Changes are saved immediately. Use the eye to hide an item. Arrows skip hidden items.','tx-muted');
 if(eclipse)hint.textContent='Click a name to rename it. Drag links between groups or drag a group to reorder it. Use the pin to show a link at the top as well. Changes save automatically.';
 const sections=el('div',undefined,'menu-sections');
 body.append(hint,density,sections);
 let dragged;
 const collapsed=new Set();
 const spacings=eclipse?[['comfortable','Comfortable'],['comfortable-plus','Comfortable+'],['compact','Compact'],['extra-compact','Extra compact']]:
  [['comfortable','Comfortable (default)'],['compact','Compact']];
 const controls=[];
 let resetGaps;
 if(eclipse){
  const sliders=el('div',undefined,'ecm-gaps');
  const {limits}=eclipseSpacing(prefs.menu);
  for(const [name,label] of [['logo','Below logo'],['items','Between items'],['groups','Between groups']]){
   const field=el('label'),input=el('input'),out=el('output');
   input.type='range';input.min='0';input.max=String(limits[name]);input.step='1';
   input.dataset.gap=name;input.setAttribute('aria-label',label);
   if(name==='groups')input.title='Space between collapsed groups';
   function display(value){out.textContent=value+' px';input.setAttribute('aria-valuetext',out.textContent)}
   input.oninput=()=>{
    display(input.value);
    document.documentElement.style.setProperty('--ecn-gap-'+name,input.value+'px');
   };
   input.onchange=()=>{
    const {preset,values}=eclipseSpacing(prefs.menu);
    const stored={...prefs.menu.eclipseSpacing,[preset]:{...values,[name]:Number(input.value)}};
    prefs.menu.eclipseSpacing=stored;
    save('Menu spacing · '+label);applyEclipseSpacing(prefs.menu);syncDensity();
   };
   controls.push({input,display,name});
   field.append(el('span',label),out,input);sliders.append(field);
  }
  resetGaps=button('Reset gaps',()=>{
   const {preset}=eclipseSpacing(prefs.menu);
   if(prefs.menu.eclipseSpacing)delete prefs.menu.eclipseSpacing[preset];
   save('Reset menu spacing');applyEclipseSpacing(prefs.menu);syncDensity();
  },sliders);
  resetGaps.title='Reset only the three gaps for this spacing preset';
  resetGaps.className='ecm-reset-gaps';
  density.after(sliders);
 }
 function syncDensity(){
  if(eclipse){
   const {values,defaults}=eclipseSpacing(prefs.menu);
   for(const {input,display,name} of controls){input.value=String(values[name]);display(values[name])}
   resetGaps.disabled=controls.every(({name})=>values[name]===defaults[name]);
  }
  const active=spacings.find(([v])=>v===prefs.menu.density)?.[0]||'comfortable';
  for(const b of seg.children)b.setAttribute('aria-pressed',String(active===b.dataset.value));
 }
 for(const [v,t] of spacings){
  const b=button(t,()=>{prefs.menu.density=v;save('Menu spacing');if(eclipse)applyEclipseSpacing(prefs.menu);else applyMenu();syncDensity()},seg);b.dataset.value=v;
  if(v==='comfortable-plus')b.title='Comfortable links with less space between groups';
 }
 if(eclipse)seg.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  const buttons=[...seg.querySelectorAll('button')],index=buttons.indexOf(e.target);if(index<0)return;
  e.preventDefault();
  const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(index+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;
  buttons[next].click();buttons[next].focus();
 });
 function persist(reason){
  for(const group of groups)prefs.menu[group[2]]=entries(group).map(menuId);
  prefs.menu.hidden=classicPages.filter(a=>a.hidden).map(menuId);
  prefs.menu.hiddenTools=utilityDefaults.filter(a=>a.hidden&&optionalTools.includes(menuId(a))).map(menuId);
  save(reason);applyMenu();render();
 }
 function action(item,label,svg,handler){
  const b=button('',handler,item);b.setAttribute('aria-label',label);b.title=label;b.innerHTML=svg;return b;
 }
 const glyph=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
 function render(){
  const top=body.scrollTop;sections.replaceChildren();syncDensity();
  if(eclipse){editEclipseGroups(eclipsePlan());body.scrollTop=top;return}
  for(const group of groups){
   const [parent,,,title]=group;
   const list=el('div',undefined,'app-menu-editor'),nodes=entries(group);
   list.append(el('h3',title));sections.append(list);
   for(const [i,a] of nodes.entries()){
    const id=menuId(a),original=menuOriginalLabels.get(id),item=el('div',undefined,'app-menu-row');
    item.dataset.menuItem=id;item.classList.toggle('is-hidden',a.hidden);
    const grip=action(item,'Drag '+original,toolSvg('grip'),()=>{});
    grip.className='app-menu-grip';grip.draggable=true;grip.tabIndex=-1;
    grip.ondragstart=e=>{dragged=a;e.dataTransfer.setData('text/plain',id);e.dataTransfer.effectAllowed='move'};
    grip.ondragend=()=>{dragged=null;list.querySelectorAll('.drop-here').forEach(n=>n.classList.remove('drop-here'))};
    item.ondragover=e=>{if(dragged!==a&&nodes.includes(dragged)){e.preventDefault();item.classList.add('drop-here')}};
    item.ondragleave=e=>{if(!item.contains(e.relatedTarget))item.classList.remove('drop-here')};
    item.ondrop=e=>{
     e.preventDefault();if(!nodes.includes(dragged)||dragged===a)return;
     nodes.splice(nodes.indexOf(dragged),1);nodes.splice(i,0,dragged);dragged=null;
     parent.append(...nodes);persist('Menu order');
    };
    const label=el('input');label.type='text';label.maxLength=50;label.value=prefs.menu.labels?.[id]??original;
    label.setAttribute('aria-label','Label for '+original);
    label.oninput=()=>{(prefs.menu.labels??={})[id]=label.value.trim()||original;save('Menu label');applyMenu()};
    label.onblur=()=>label.value=label.value.trim()||original;
    item.append(label);
    if(a.hash&&a.hash!=='#overview'){
     const down=parent===menuNav;
     const move=action(item,down?'Move to the bottom group':'Move to Pages',glyph(down?'M4 15v4h16v-4M12 4v10M8 10l4 4 4-4':'M4 9V5h16v4M12 20V10M8 14l4-4 4 4'),()=>{
      const h=bottomPages();down?h.add(a.hash):h.delete(a.hash);prefs.menu.bottomPages=[...h];
      if(down)footer.prepend(a);else menuNav.append(a);
      persist('Menu group');
     });move.className='app-menu-move';
    }else item.append(el('span',undefined,'menu-placeholder'));
    const locked=a.hash==='#overview'||(!a.hash&&!optionalTools.includes(id));
    const eye=action(item,locked?'Always visible':(a.hidden?'Show ':'Hide ')+original,toolSvg(a.hidden?'eyeoff':'eye'),()=>{
     a.hidden=!a.hidden;persist('Menu visibility');
    });
    eye.className='menu-eye';eye.disabled=locked;eye.setAttribute('aria-pressed',String(!a.hidden));
    for(const step of [-1,1]){
     let j=i+step;
     while(!a.hidden&&nodes[j]?.hidden)j+=step;
     const arrow=action(item,'Move '+original+(step<0?' up':' down'),glyph(step<0?'M12 20V4m-7 7 7-7 7 7':'M12 4v16m-7-7 7 7 7-7'),()=>{
      if(!nodes[j])return;
      [nodes[i],nodes[j]]=[nodes[j],nodes[i]];parent.append(...nodes);persist('Menu order');
      const moved=[...sections.querySelectorAll('.app-menu-row')].find(n=>n.dataset.menuItem===id);
      moved?.scrollIntoView({block:'nearest',behavior:'instant'});
      moved?.querySelector('[data-step="'+step+'"]')?.focus({preventScroll:true});
     });
     arrow.disabled=!nodes[j];arrow.dataset.step=step;
    }
    list.append(item);
   }
  }
  body.scrollTop=top;
 }
 function saveGroups(groups,hidden,reason,redraw=true){
  prefs.menu.eclipseGroups=groups;prefs.menu.abyssPlaced=true;
  prefs.menu.hidden=[...hidden].filter(id=>!id.startsWith('utility-'));
  prefs.menu.hiddenTools=[...hidden].filter(id=>optionalTools.includes(id));
  save(reason);applyMenu();if(redraw)render();
 }
 function editEclipseGroups({groups,hidden}){
  const arrowPath=step=>glyph(step<0?'M12 20V4m-7 7 7-7 7 7':'M12 4v16m-7-7 7 7 7-7');
  function restoreFocus(type,id,selector){
   const row=[...sections.querySelectorAll(type==='link'?'[data-menu-item]':'[data-menu-group]')].find(
    n=>id===(type==='link'?n.dataset.menuItem:n.dataset.menuGroup));
   if(!row)return;
   const control=row.querySelector(selector);
   const target=control&&!control.disabled?control:row.querySelector('input');
   target?.scrollIntoView({block:'nearest',behavior:'instant'});
   target?.focus({preventScroll:true});
  }
  function finishMove(type,id,selector){
   saveGroups(groups,hidden,type==='link'?'Move menu link':'Move menu group');
   restoreFocus(type,id,selector);
  }
  function clearDrop(){
   for(const node of sections.querySelectorAll('[data-ecm-drop]'))delete node.dataset.ecmDrop;
  }
  function handle(parent,type,id,title){
   const grip=action(parent,'Drag '+title,toolSvg('grip'),()=>{});
   grip.className='app-menu-grip';grip.draggable=true;grip.tabIndex=-1;
   grip.ondragstart=e=>{
    dragged={type,id};e.dataTransfer.effectAllowed='move';
    e.dataTransfer.setData('application/x-xian-menu',id);
   };
   grip.ondragend=()=>{clearDrop();dragged=null};
  }
  function dropTarget(list,group,index){
   function position(e){
    if(!dragged)return;
    if(dragged.type==='group'){
     if(index===0||index===groups.length-1||dragged.id===group.id)return;
     return {mark:list,edge:groups.findIndex(g=>g.id===dragged.id)<index?'after':'before'};
    }
    if(!canPlaceMenuItem(dragged.id,group.id))return;
    const row=e.target.closest('[data-menu-item]');
    if(!row)return {mark:list,edge:'after',before:null};
    const id=row.dataset.menuItem;
    if(id===dragged.id)return;
    const rect=row.getBoundingClientRect(),after=e.clientY>=rect.top+rect.height/2;
    return {mark:row,edge:after?'after':'before',before:after?(group.items[group.items.indexOf(id)+1]??null):id};
   }
   list.ondragover=e=>{
    const point=position(e);
    if(!point){clearDrop();return}
    e.preventDefault();e.dataTransfer.dropEffect='move';
    if(point.mark.dataset.ecmDrop!==point.edge){clearDrop();point.mark.dataset.ecmDrop=point.edge}
   };
   list.ondragleave=e=>{if(!list.contains(e.relatedTarget))clearDrop()};
   list.ondrop=e=>{
    const point=position(e);if(!point)return;
    e.preventDefault();clearDrop();
    const {type,id}=dragged;dragged=null;
    if(type==='group'){
     if(moveEclipseMenuGroup(groups,id,index))finishMove(type,id,'.ecm-group-title');
    }else if(moveEclipseMenuItem(groups,id,group.id,point.before)){
     collapsed.delete(group.id);finishMove(type,id,'select');
    }
   };
  }
  function removeGroup(group,index){
   // Links stay reachable. Make the destination explicit before moving them.
   function remove(){
    groups[0].items.push(...group.items);groups.splice(index,1);collapsed.delete(group.id);
    saveGroups(groups,hidden,'Remove menu group');
   }
   if(!group.items.length){remove();return}
   const pop=el('dialog',undefined,'menu-warning'),buttons=el('div');
   pop.dataset.editorUi='true';pop.setAttribute('aria-label','Remove group?');
   pop.append(el('h2','Remove '+group.title+'?'),el('p','Its links will move to Top. Hidden links will stay hidden.'),buttons);
   button('Cancel',()=>pop.close(),buttons);
   button('Move links and remove',()=>{pop.close();remove()},buttons).className='menu-danger';
   pop.onclose=()=>pop.remove();document.body.append(pop);pop.showModal();
  }
  function editTitle(head,group,index){
   const pinned=group.id==='system',movable=!pinned&&index>0;
   if(movable)handle(head,'group',group.id,group.title);
   const toggle=action(head,'Show or hide links',glyph('m9 6 6 6-6 6'),()=>{
    if(collapsed.has(group.id))collapsed.delete(group.id);else collapsed.add(group.id);
    toggle.setAttribute('aria-expanded',String(!collapsed.has(group.id)));
    head.nextElementSibling.hidden=collapsed.has(group.id);
   });
   toggle.className='ecm-fold';toggle.setAttribute('aria-expanded',String(!collapsed.has(group.id)));
   if(index===0){
    toggle.remove();
    head.append(el('strong','Top'),el('small','Always open · No heading','tx-muted'));
   }
   else{
    const field=el('input',undefined,'ecm-group-title');
    field.type='text';field.value=group.title;field.maxLength=40;
    const original=group.title;
    field.setAttribute('aria-label','Group name for '+original);
    field.oninput=()=>{
     group.title=field.value.trim()||original;
     syncEye();
     for(const option of sections.querySelectorAll('option'))if(option.value===group.id)option.textContent=group.title;
     saveGroups(groups,hidden,'Menu group title',false);
    };
    field.onblur=()=>field.value=group.title;head.append(field);
    const eye=action(head,'',toolSvg(group.hideTitle?'eyeoff':'eye'),()=>{
     if(group.hideTitle)delete group.hideTitle;
     else group.hideTitle=true;
     saveGroups(groups,hidden,'Menu heading visibility',false);
     syncEye();
    });
    eye.className='ecm-heading-eye';
    function syncEye(){
     eye.title=(group.hideTitle?'Show ':'Hide ')+group.title+' heading';
     eye.setAttribute('aria-label',eye.title);
     eye.setAttribute('aria-pressed',String(!group.hideTitle));
     eye.innerHTML=toolSvg(group.hideTitle?'eyeoff':'eye');
    }
    syncEye();
   }
   head.append(el('span',String(group.items.length),'ecm-count'));
   if(!movable)return;
   for(const step of [-1,1]){
    const b=action(head,'Move '+group.title+' group '+(step<0?'up':'down'),arrowPath(step),()=>{
     if(moveEclipseMenuGroup(groups,group.id,index+step))finishMove('group',group.id,'[data-step="'+step+'"]');
    });
    b.disabled=index+step<1||index+step>=groups.length-1;b.dataset.step=step;
   }
   action(head,'Remove '+group.title+' group',glyph('M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14m-8 4v6m4-6v6'),()=>removeGroup(group,index)).className='ecm-remove';
  }
  const names={'#overview':'Home','#ask-xian':'Ask Daeva','#market':'Market','#news':'News','#character':'Character','tab:Skills':'Skills & Traits'};
  const nameOf=(id,section)=>id==='#character'&&section==='character'?'Overview':names[id]||menuOriginalLabels.get(id)||id.slice(4);
  const gone=id=>hidden.has(copiedItem(id)??id);
  const pinPath='M12 17v5M9 10.8a2 2 0 0 1-1.1 1.8l-1.8.9A2 2 0 0 0 5 15.2V17h14v-1.8a2 2 0 0 0-1.1-1.7l-1.8-.9a2 2 0 0 1-1.1-1.8V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1z';
  function moveButtons(row,group,id,index,description){
   for(const step of [-1,1]){
    let j=index+step;
    while(!gone(id)&&group.items[j]&&gone(group.items[j]))j+=step;
    const b=action(row,'Move '+description+(step<0?' up':' down'),arrowPath(step),()=>{
     if(!group.items[j])return;
     [group.items[index],group.items[j]]=[group.items[j],id];
     finishMove('link',id,'[data-step="'+step+'"]');
    });
    b.disabled=!group.items[j];b.dataset.step=step;
   }
  }
  // The shortcut follows the name and visibility of its own link.
  function editCopy(group,id,index){
   const from=copiedItem(id),home=groups.find(g=>g.items.includes(from)),name=nameOf(from),row=el('div',undefined,'app-menu-row ecm-copy');
   row.dataset.menuItem=id;row.classList.toggle('is-hidden',hidden.has(from));
   handle(row,'link',id,name+' shortcut');
   row.append(el('span',prefs.menu.labels?.[from]??name,'ecm-copy-name'),el('span','Also in '+(home?.title||'the menu'),'ecm-copy-home'));
   const off=action(row,'Remove '+name+' from the top',glyph(pinPath),()=>{
    group.items.splice(index,1);saveGroups(groups,hidden,'Remove from top');restoreFocus('link',from,'.menu-pin');
   });
   off.className='menu-pin';off.setAttribute('aria-pressed','true');
   row.append(el('span',undefined,'ecm-blank'));
   moveButtons(row,group,id,index,name+' shortcut');
   return row;
  }
  function editLink(group,id,index){
   if(copiedItem(id))return editCopy(group,id,index);
   const isTool=id.startsWith('utility-'),locked=id==='#overview'||(isTool&&!optionalTools.includes(id));
   const original=nameOf(id,group.id);
   const description=id==='#character'?'Character overview':original;
   const row=el('div',undefined,'app-menu-row');
   row.dataset.menuItem=id;row.classList.toggle('is-hidden',hidden.has(id));
   handle(row,'link',id,description);
   const label=el('input');
   label.type='text';label.maxLength=50;label.value=prefs.menu.labels?.[id]??original;
   label.setAttribute('aria-label','Label for '+description);label.title=description;
   label.oninput=()=>{
    if(label.value.trim())(prefs.menu.labels??={})[id]=label.value.trim();
    else if(prefs.menu.labels)delete prefs.menu.labels[id];
    save('Menu label');applyMenu();
    const copied=[...sections.querySelectorAll('.ecm-copy')].find(n=>n.dataset.menuItem==='also:'+id);
    if(copied)copied.querySelector('.ecm-copy-name').textContent=prefs.menu.labels?.[id]??nameOf(id);
   };
   label.onblur=()=>label.value=label.value.trim()||original;row.append(label);
   const select=el('select');select.setAttribute('aria-label','Group for '+description);
   for(const destination of groups)if(canPlaceMenuItem(id,destination.id))
    select.add(new Option(destination.title,destination.id));
   select.value=group.id;select.disabled=isTool;
   select.onchange=()=>{
    if(moveEclipseMenuItem(groups,id,select.value)){
     collapsed.delete(select.value);finishMove('link',id,'select');
    }
   };
   row.append(select);
   if(canPlaceMenuItem('also:'+id,'top')&&group.id!=='top'){
    const at=groups[0].items.indexOf('also:'+id),pin=action(row,'Also show '+description+' at the top',glyph(pinPath),()=>{
     if(at<0)groups[0].items.push('also:'+id);else groups[0].items.splice(at,1);
     saveGroups(groups,hidden,at<0?'Show at top':'Remove from top');restoreFocus('link',id,'.menu-pin');
    });
    pin.className='menu-pin';pin.setAttribute('aria-pressed',String(at>=0));
    pin.title=hidden.has(id)?'Show this link first':at<0?'Also show at the top':'Remove from the top';pin.disabled=hidden.has(id);
   }else row.append(el('span',undefined,'ecm-blank'));
   const eye=action(row,locked?'Always visible':(hidden.has(id)?'Show ':'Hide ')+description,toolSvg(hidden.has(id)?'eyeoff':'eye'),()=>{
    if(hidden.has(id))hidden.delete(id);else hidden.add(id);
    saveGroups(groups,hidden,'Menu visibility');restoreFocus('link',id,'.menu-eye');
   });
   eye.className='menu-eye';eye.disabled=locked;eye.setAttribute('aria-pressed',String(!hidden.has(id)));
   moveButtons(row,group,id,index,description);
   return row;
  }
  for(const [index,group] of groups.entries()){
   const list=el('div',undefined,'app-menu-editor'),head=el('div',undefined,'ecm-group-head'),items=el('div',undefined,'ecm-links');
   list.dataset.menuGroup=group.id;list.append(head,items);
   editTitle(head,group,index);dropTarget(list,group,index);
   items.hidden=collapsed.has(group.id);
   group.items.forEach((id,i)=>items.append(editLink(group,id,i)));
   if(!group.items.length)items.append(el('div','Drop links here','ecm-empty'));
   sections.append(list);
  }
 }
 function resetWarning(){
  const warning=el('dialog',undefined,'menu-warning');warning.dataset.editorUi='true';
  warning.setAttribute('aria-label','Reset menu?');
  const buttons=el('div');
  warning.append(el('h2','Reset menu?'),el('p','This restores the default names, visibility, groups, order and spacing. Your dashboard widgets and game data stay unchanged.'),buttons);
  button('Cancel',()=>warning.close(),buttons);
  button('Reset menu',()=>{
   if(eclipse){
    collapsed.clear();
    window.dispatchEvent(new Event('xian-ec-menu-reset'));
   }
   prefs.menu={};applyMenu();save('Reset menu');render();warning.close();
  },buttons).className='menu-danger';
  warning.onclose=()=>warning.remove();document.body.append(warning);warning.showModal();
 }
 button('Reset menu',resetWarning,foot).className='tx-reset';
 if(eclipse)button('Add group',()=>{
  const {groups,hidden}=eclipsePlan();
  let number=1;while(groups.some(g=>g.id==='custom-'+number))number++;
  const group={id:'custom-'+number,title:'New group',items:[]};
  groups.splice(groups.length-1,0,group);
  saveGroups(groups,hidden,'Add menu group');
  const input=sections.querySelector('[data-menu-group="'+group.id+'"] .ecm-group-title');
  input?.focus();input?.select();
 },foot).className='ecm-add';
 button('Done',()=>dlg.close(),foot).className='menu-done';

 panel.head.tabIndex=-1;render();dlg.showModal();panel.head.focus({preventScroll:true});
}
const origins=new Map(),rowRegistry=new Map();let placementBusy=false;
// Before a layout-specific row is detached, return both its own cards and
// any cards borrowed from persistent Home rows. Keep placements in prefs so
// the normal restore pass can apply them again after switching back.
function releaseRows(rows){
 for(const {node,anchor} of origins.values()){
  if(!node.dataset.appPlaced||!anchor.isConnected)continue;
  if(!rows.includes(node.parentElement)&&!rows.includes(anchor.parentElement))continue;
  anchor.after(node);delete node.dataset.appPlaced;
 }
 for(const row of rows)rowRegistry.delete(row.dataset.appRowId);
}
function baseCards(){return cards().filter(c=>!c.matches('[data-pin-source]'))}
function registerRows(){for(const c of cards()){const id=c.dataset.editKey;if(!id)continue;if(!origins.has(id)||!origins.get(id).node.isConnected){origins.get(id)?.anchor.remove();const anchor=document.createComment('app-widget-origin');c.before(anchor);origins.set(id,{node:c,anchor,parent:c.parentElement})}const p=c.parentElement;if(!p.matches('section')&&!p.closest('.news-feed')){p.dataset.appRowId ||= p.id||p.dataset.layoutKey||gridKey(p);rowRegistry.set(p.dataset.appRowId,p)}}}
function ensureRows(){for(const spec of prefs.customRows){if(!spec||typeof spec.id!=='string'||!spec.id.startsWith('app-row-'))continue;let row=document.getElementById(spec.id);if(row)continue;const section=document.getElementById(spec.section);if(!section?.matches('main>section'))continue;row=el('div',undefined,'app-widget-row');row.id=spec.id;row.dataset.appRowId=spec.id;row.dataset.layoutKey=spec.id;if(spec.columns)row.dataset.editorRowTitle='Custom row';const anchor=origins.get(spec.anchor)?.node;if(anchor?.parentElement===section)anchor.before(row);else section.append(row);rowRegistry.set(spec.id,row)}}
function restorePlacements(){if(placementBusy)return;placementBusy=true;registerRows();ensureRows();for(const[id,o]of origins){const target=rowRegistry.get(prefs.placements[id]);if(target&&target.closest('section')===(o.node.dataset.appTimer?o.node.closest('section'):o.anchor.parentElement?.closest('section'))){if(o.node.parentElement!==target)target.append(o.node);o.node.dataset.appPlaced='true'}else if(o.node.dataset.appPlaced&&o.anchor.isConnected){if(!o.node.dataset.appTimer||o.node.closest('section')===o.anchor.parentElement?.closest('section'))o.anchor.after(o.node);delete o.node.dataset.appPlaced}}for(const row of main.querySelectorAll('.app-widget-row[id^="app-row-"]'))if(!prefs.customRows.some(r=>r.id===row.id)){row.remove();rowRegistry.delete(row.id)}placementBusy=false}
function newRow(c,anchor){const section=c.closest('section'),id='app-row-'+Date.now().toString(36)+'-'+(++serial);prefs.customRows.push({id,section:section.id,anchor:anchor?.dataset.editKey});ensureRows();return rowRegistry.get(id)}
function moveInto(c,target,slot){unpair(c.dataset.editKey);const row=target.matches('.card,.quick-track-card')?newRow(c,target):target;if(target.matches('.card,.quick-track-card')){row.append(target);prefs.placements[target.dataset.editKey]=row.id;target.dataset.appPlaced='true'}row.append(c);prefs.placements[c.dataset.editKey]=row.dataset.appRowId;const peers=[...row.children].filter(n=>n.matches('.card,.quick-track-card'));peers.forEach((n,i)=>{(prefs.cards[n.dataset.editKey]??={}).order=i});if(slot!==undefined){const old=prefs.cards[c.dataset.editKey]?.slot;for(const peer of peers)if(peer!==c&&prefs.cards[peer.dataset.editKey]?.slot===slot)(prefs.cards[peer.dataset.editKey]??={}).slot=old;Object.assign(prefs.cards[c.dataset.editKey]??={},{slot,span:1})}else{for(const peer of peers)delete (prefs.cards[peer.dataset.editKey]??={}).slot}save('Moved '+cardTitle(c)+' to another row');scan();window.dispatchEvent(new Event('xian-layout-change'))}
function openMove(c){dialogStart('Move '+cardTitle(c));dialog.append(el('p','Choose another row on this page, or place this card beside a standalone card.'));const section=c.closest('section'),targets=[...rowRegistry.values()].filter(r=>r.isConnected&&r.closest('section')===section&&r!==c.parentElement&&!prefs.deletedRows?.[rowRemovalKey(r)]&&!r.closest('.news-feed'));for(const target of targets)button('Row: '+rowName(target),()=>{moveInto(c,target);dialog.close()},dialog);for(const target of baseCards().filter(n=>n!==c&&n.parentElement===section))button('Beside '+cardTitle(target),()=>{moveInto(c,target);dialog.close()},dialog);stackOptions(c);button('New row',()=>{moveInto(c,newRow(c));dialog.close()},dialog);dialogEnd()}
main.addEventListener('dragover',e=>{if(editing&&drag&&e.target.closest('.card,.quick-track-card')?.closest('section')===drag.closest('section'))e.preventDefault()});
main.addEventListener('drop',e=>{const target=e.target.closest('.card,.quick-track-card');if(!editing||!drag||!target||target===drag||target.parentElement===drag.parentElement||target.closest('section')!==drag.closest('section'))return;e.preventDefault();e.stopImmediatePropagation();const source=drag;drag=null;moveInto(source,target.parentElement.matches('section')?target:target.parentElement)},true);
const pinNodes=new Map(),pinSignatures=new Map(), localPinClicks=new WeakSet(), pinOriginals=new WeakMap();
function widgetControls(source){return source?[...source.querySelectorAll('input,select,textarea,button,a')].filter(n=>!n.closest('[data-editor-ui]')):[]}
function widgetSources(){const feed=document.getElementById('newsFeed');if(feed)feed.dataset.editKey='news-feed-module';return [...baseCards(),...(feed?[feed]:[])]}
function pin(source){if(source.closest('#overview')||origins.get(source.dataset.editKey)?.anchor.parentElement?.closest('section')?.id==='overview')return;if(!prefs.pins.includes(source.dataset.editKey)){prefs.pins.push(source.dataset.editKey);save('Show '+cardTitle(source)+' on Home');scan()}}
// A Home copy is made again only when its own block changed, and only while Home is open.
// The clocks on the page used to copy every pinned block each second.
const pinWatch=new Map(),pinStale=new Set(),pinControls=new Map();let pinPending;
const editorTool=n=>!!(n.nodeType===1?n:n.parentElement)?.closest('[data-editor-ui]');
function pinChanged(source,records){
 return records.some(r=>!(r.target===source&&r.type==='attributes')&&!editorTool(r.target)&&
  (r.type!=='childList'||[...r.addedNodes,...r.removedNodes].some(n=>!(n.nodeType===1&&n.matches('[data-editor-ui]')))));
}
function queuePins(){clearTimeout(pinPending);pinPending=setTimeout(refreshPins,300)}
function watchPin(id,source){
 const old=pinWatch.get(id);if(old?.source===source)return;
 old?.observer.disconnect();
 const observer=new MutationObserver(records=>{if(pinChanged(source,records)){pinStale.add(id);queuePins()}});
 observer.observe(source,{subtree:true,childList:true,characterData:true,attributes:true});
 pinWatch.set(id,{source,observer});pinStale.add(id);
}
const controlState=source=>JSON.stringify(widgetControls(source).map(n=>[n.value,n.checked]));
function refreshPins(){const home=document.getElementById('overview'),shown=!home.classList.contains('desktop-page-hidden'),sources=prefs.pins.length?widgetSources():[];for(const id of prefs.pins){const source=sources.find(c=>c.dataset.editKey===id);if(!source)continue;let mirror=pinNodes.get(id);if(!mirror){mirror=el('article',undefined,'card app-pinned-widget');if(source.dataset.pinLook)mirror.classList.add('app-pin-page',...source.dataset.pinLook.split(' '));mirror.dataset.pinSource=id;mirror.dataset.editKey='pin-'+id;const section=source.closest('section'),label=el('p',undefined,'app-pin-source');const link=el('a','Open '+(section?.querySelector('h1,h2')?.textContent||section?.id||'page'));link.insertAdjacentHTML('beforeend','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"/></svg>');link.href='#'+section.id;label.append(link);const content=el('div',undefined,'app-pin-content');if(source===window.XianFarmHome?.source){mirror.append(content)}else if(section.id==='character'){label.classList.add('app-character-pin-footer');mirror.append(content,label)}else mirror.append(label,content);mirror.addEventListener('click',event=>{const control=event.target.closest('[data-pin-control]');if(!control||localPinClicks.has(control))return;const original=widgetControls(widgetSources().find(c=>c.dataset.editKey===id))[Number(control.dataset.pinControl)];if(!original)return;if(control.matches('input:not([type=checkbox]):not([type=radio]),textarea,select'))return;event.preventDefault();event.stopImmediatePropagation();original.click();setTimeout(refreshPins,0)},true);mirror.addEventListener('change',event=>{const control=event.target.closest('[data-pin-control]');if(!control||control.matches('[type=checkbox],[type=radio],button,a'))return;const original=widgetControls(widgetSources().find(c=>c.dataset.editKey===id))[Number(control.dataset.pinControl)];if(original){original.value=control.value;original.dispatchEvent(new Event('input',{bubbles:true}));original.dispatchEvent(new Event('change',{bubbles:true}));queuePins()}});home.append(mirror);pinNodes.set(id,mirror)}
    if(source===window.XianFarmHome?.source){
      const content=mirror.querySelector('.app-pin-content');
      window.XianFarmHome.mount(content);
      const title=source.querySelector('h3')?.textContent, heading=content.querySelector('h3');
      if(title && heading && heading.textContent!==title)heading.textContent=title;
      continue;
    }
    watchPin(id,source);
    // Closed Home: remember that this block changed. Opening Home brings the copy up to date.
    if(!shown&&pinSignatures.has(id))continue;
    const state=controlState(source);
    if(!pinStale.has(id)&&pinControls.get(id)===state)continue;
    pinStale.delete(id);pinControls.set(id,state);
    const clone=source.cloneNode(true);clone.querySelectorAll('[data-editor-ui],.edit-card-tools,.edit-row-tools').forEach(n=>n.remove());clone.querySelectorAll('[aria-describedby="xian-armory-detail"]').forEach(n=>n.removeAttribute('aria-describedby'));clone.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));clone.removeAttribute('id');clone.querySelectorAll('label[for]').forEach(n=>n.removeAttribute('for'));clone.querySelectorAll('input,select,textarea,button,a').forEach((n,i)=>{n.dataset.pinControl=i;n.removeAttribute('id')});const signature=clone.innerHTML+JSON.stringify([...clone.querySelectorAll('input,select,textarea')].map(n=>[n.value,n.checked]));if(pinSignatures.get(id)!==signature){mirror.querySelector('.app-pin-content').replaceChildren(...clone.childNodes);pinSignatures.set(id,signature)}
    if(source.closest('#character')){
      const originals=widgetControls(source);
      for(const copy of mirror.querySelectorAll('[data-pin-control]')){
        const original=originals[Number(copy.dataset.pinControl)];
        if(!original||pinOriginals.get(copy)===original)continue;
        pinOriginals.set(copy,original);
        if(window.XianArmory.bindPinnedControl(original,copy))localPinClicks.add(copy);
        else localPinClicks.delete(copy);
      }
    }
  }for(const[id,node]of pinNodes)if(!prefs.pins.includes(id)){node.remove();pinNodes.delete(id);pinSignatures.delete(id);pinWatch.get(id)?.observer.disconnect();pinWatch.delete(id);pinStale.delete(id);pinControls.delete(id)}}

const textDefaults=new Map();prefs.extraTexts??=[];
// Dynamic panels can replace a label several times before the deferred
// layout scan runs. Style only new text nodes in the current paint cycle.
const editableSelector='.hero-copy p,.app-gather-board-title,.app-server-kicker,.app-server-name,.app-server-stat>small,.market-toolbar-title,.grade-price-panel>h4,.next-action-kicker,:is(#desktop-bosses,#event-alerts,#combat-meter)>p:not([class]):not([id]),.wallet-link>span>span,.wallet-link>span>strong,#overview .stat-value,#overview .quick-track-card>span>b,#checklist .cl-tile .stat-value,#checklist .ck-card .stat-value,h1,h2,h3,.stat-label,.clock-label,.clock-note:not([id]),.kicker,.farm-pick-label,.quick-track-card small,.stat-foot:not([id]),.card-title>.hint:not([id]),.section-head p:not([id]),[data-static-label],.app-card-help,.card>p:not([id])';
const inkObserver=new MutationObserver(records=>{
 if(!textDraft&&!prefs.heroTypography&&!prefs.heroTitle&&!Object.keys(prefs.texts).length)return;
 const fresh=new Set();
 for(const event of records){
  const host=event.target;
  if(!host.isConnected||host.closest('[data-editor-ui],[data-pin-source],.news-item,.gd-layout'))continue;
  if(host.hasAttribute('data-app-text-key')&&!host.matches(liveSelector)&&!host.querySelector(':scope>[data-app-text-content]'))fresh.add(host);
  for(const node of event.addedNodes){
   if(node.nodeType!==1||!node.isConnected||node.matches('[data-editor-ui],[data-pin-source],[data-app-text-content]'))continue;
   if(node.matches(editableSelector))fresh.add(node);
   for(const n of node.querySelectorAll(editableSelector))fresh.add(n);
  }
 }
 if(!fresh.size)return;
 if([...fresh].some(n=>n.closest('.card:not([data-edit-key]),.quick-track-card:not([data-edit-key])')))assignCardKeys(cards());
 applyTexts(null,fresh);
});
inkObserver.observe(main,{childList:true,subtree:true});
function textCandidates(){
 bindTextFields();
 return [...main.querySelectorAll(editableSelector)].filter(n=>n.matches(liveSelector)?!!n.dataset.appTextKey&&!n.closest('[data-pin-source],[data-editor-ui]'):!n.closest('[data-editor-ui],.news-item,#guides .gd-layout,.gd-modal,[data-pin-source],#character .arm-hero,#character .arm-tile,#character .arm-route,#character .arm-history')&&!n.matches('[data-sync],[data-ticket]')&&!n.querySelector('[id],[data-sync],[data-ticket]')&&!n.id&&(n.dataset.appTextKey||[...n.childNodes].some(c=>c.nodeType===3&&c.textContent.trim())))}
function textContent(n){if(n.matches('.hero-copy h1'))return prefs.heroTitle??defaultHeroTitle;return n.querySelector(':scope>[data-app-text-content]')?.textContent??[...n.childNodes].filter(c=>c.nodeType===3||c.nodeName==='BR').map(c=>c.nodeName==='BR'?'\n':c.textContent).join('').trim()}
// Apply colour and tracking to the text run alone. Preserve the icon box,
 // the flex gap and the original inline style on reset or cancellation.
const originalInk=new WeakMap();
function applyInk(node,v){
 const spacing=Number.isFinite(v?.spacing)?Math.max(-1,Math.min(8,v.spacing)):null;
 const colour=/^#[0-9a-f]{6}$/i.test(v?.colour)?v.colour:null;
 if(spacing==null&&!colour&&!originalInk.has(node))return;
 if(!originalInk.has(node))originalInk.set(node,new Map());
 const saved=originalInk.get(node);
 function property(prop,value){
  if(value!==null){
   if(!saved.has(prop))saved.set(prop,[node.style.getPropertyValue(prop),node.style.getPropertyPriority(prop)]);
   node.style.setProperty(prop,value,'important');
  }else if(saved.has(prop)){
   const [old,priority]=saved.get(prop);saved.delete(prop);
   if(old)node.style.setProperty(prop,old,priority);else node.style.removeProperty(prop);
  }
 }
 property('color',colour);
 property('-webkit-text-fill-color',colour);
 property('letter-spacing',spacing==null?null:spacing+'px');
 if(node.hasAttribute('data-app-text-content'))property('margin-inline-end',spacing==null?null:-spacing+'px');
}
function applyTextStyle(n,v){if(v?.size!==undefined)n.style.setProperty('font-size',Math.min(80,Math.max(9,Number(v.size)||14))+'px','important');if(v?.weight!==undefined)n.style.setProperty('font-weight',String(v.weight),'important');n.toggleAttribute('data-app-text-hidden',!!v?.hidden);n.hidden=!!v?.hidden;}
// Only inherit formatting. Keep live values, captions, visibility and placement independent.
function homeType(n,key){
 const own=textSettings(key);
 if(own||!n.matches('#overview .stat-card .stat-label,#overview .stat-card .stat-value,#overview .wallet-link>span>span,#overview .wallet-link>span>strong'))return own;
 // An unstyled Eclipse label uses the same responsive typography as Combat
 // Power. Reapplying an adjacent card's custom style here undoes Reset text.
 if(document.documentElement.hasAttribute('data-eclipse-nav')&&n.matches('.stat-label,.wallet-link>span>span'))return;
 if(!Object.keys(prefs.texts).length)return;
 const styles=new Map();
 for(const id of stylePeers(n)){
  const source=prefs.texts[id];if(!source)continue;
  const type=copyTypography({},source),signature=JSON.stringify(type);
  if(signature!=='{}')styles.set(signature,(styles.get(signature)||0)+1);
 }
 const top=[...styles].sort((a,b)=>b[1]-a[1]);
 if(top.length&&top[0][1]>(top[1]?.[1]||0))return JSON.parse(top[0][0]);
}
function applyTexts(only,fresh){
 const candidates=only?[textDefaults.get(only)?.node].filter(Boolean):textCandidates(),used=new Set(candidates.map(n=>n.dataset.appTextKey).filter(Boolean));
 for(const n of candidates){if(fresh&&!fresh.has(n))continue;if(!n.dataset.appTextKey){if(n.matches('.hero-copy h1'))n.dataset.appTextKey='hero-title';else{const owner=n.closest('[data-edit-key]'),scope=owner?.dataset.editKey||n.closest('section')?.id||'hero',base=scope+'-'+n.tagName+'-'+n.className.replace(/\s+/g,'-');let count=0;while(used.has(base+'-'+count))count++;n.dataset.appTextKey=base+'-'+count;used.add(n.dataset.appTextKey)}}
 }
 for(const n of candidates){
 if(fresh&&!fresh.has(n))continue;
 const key=n.dataset.appTextKey,isHero=key==='hero-title',live=n.matches(liveSelector);
 if(!textDefaults.has(key)||textDefaults.get(key).node!==n){const anchor=document.createComment('static-text-origin');n.before(anchor);textDefaults.set(key,{node:n,anchor,content:textContent(n),size:n.style.getPropertyValue('font-size'),sizePriority:n.style.getPropertyPriority('font-size'),weight:n.style.getPropertyValue('font-weight'),weightPriority:n.style.getPropertyPriority('font-weight'),transform:n.style.getPropertyValue('text-transform'),transformPriority:n.style.getPropertyPriority('text-transform')})}
 const d=textDefaults.get(key);d.node=n;const v=homeType(n,key);
  if(n.matches('section.section>.section-head>h1,section.section>.section-head>h2'))setTextGap(n.parentElement,'heading:'+key);
 if(!live&&!isHero){let body=n.querySelector(':scope>[data-app-text-content]');if(!body){body=el('span');body.dataset.appTextContent='true';const own=[...n.childNodes].filter(c=>c.nodeType===3||c.nodeName==='BR');if(own.length)own[0].before(body);else n.append(body);own.forEach(c=>c.remove())}const content=displayText(v,d.content);if(body.textContent!==content)body.textContent=content;body.style.whiteSpace='pre-line';
  for(const [prop,val] of [['font-size',v?.size],['font-weight',v?.weight]]){
   if(val!=null)body.style.setProperty(prop,'inherit','important');
   else body.style.removeProperty(prop);
  }
 }else if(isHero){
  const title=displayText(v,defaultHeroTitle);
  if(n.textContent!==title)n.textContent=title;
 }
 n.toggleAttribute('data-tx-case',!!v?.letterCase&&v.letterCase!=='original');
  if(n.hasAttribute('data-tx-case'))n.style.setProperty('text-transform','none','important');
  else if(d.transform)n.style.setProperty('text-transform',d.transform,d.transformPriority);
  else n.style.removeProperty('text-transform');
 for(const [prop,original,priority]of [['font-size',d.size,d.sizePriority],['font-weight',d.weight,d.weightPriority]]){if(original)n.style.setProperty(prop,original,priority);else n.style.removeProperty(prop)}
 applyInk(isHero||live?n:n.querySelector(':scope>[data-app-text-content]'),v);applyTextStyle(n,v);n.toggleAttribute('data-app-text-applied',!!v);
 if(v?.placement==='after-heading'){const heading=n.parentElement?.querySelector(':scope>h1,:scope>h2,:scope>h3');if(heading&&heading!==n&&heading.nextElementSibling!==n)heading.after(n)}else if(d.anchor.isConnected&&n.previousSibling!==d.anchor)d.anchor.after(n);
 }
}
function renderHidden(){
 for(const section of main.querySelectorAll(':scope>section')){
  let tray=section.querySelector(':scope>.editor-hidden-tray');
  if(!editing){tray?.remove();continue}
  const hidden=cards().filter(c=>c.closest('section')===section&&prefs.cards[c.dataset.editKey]?.hidden&&!prefs.deletedWidgets?.[c.dataset.editKey]&&!c.closest('[data-editor-row-deleted]'));
  const texts=[...textDefaults.entries()].filter(([key,d])=>d.node.isConnected&&!d.node.closest('.editor-hidden-card,[data-editor-deleted],[data-editor-row-deleted]')&&
   (d.node.closest('section')===section||section.id==='overview'&&d.node.closest('.hero'))&&(key==='hero-title'?prefs.heroTypography?.hidden:prefs.texts[key]?.hidden));
  const removed=cards().filter(c=>c.closest('section')===section&&prefs.deletedWidgets[c.dataset.editKey]&&!c.closest('[data-editor-row-deleted]'));
  const offRows=[...section.querySelectorAll(':scope>[data-editor-row-deleted]')];
  const hiddenRows=offRows.filter(n=>prefs.deletedRows[rowRemovalKey(n)]==='hidden');
  const removedRows=offRows.filter(n=>prefs.deletedRows[rowRemovalKey(n)]===true);
  const hiddenCount=hidden.length+texts.length+hiddenRows.length;
  const removedCount=removed.length+removedRows.length;
  if(!hiddenCount&&!removedCount){tray?.remove();continue}
  if(!tray){tray=el('aside',undefined,'editor-hidden-tray');tray.dataset.editorUi='true'}
  tray.replaceChildren(el('h3',hiddenCount?'Hidden items · '+hiddenCount:'Removed items'),el('p','Restore keeps the original position. Removing a widget only affects this layout.'));
  function entry(name,kind,node,restore,removable){
   const line=el('div'),label=el('span',name,'hidden-name');
   label.title=name;line.append(el('small',kind),label);
   function show(){restore();save('Restored '+name);scan()}
   button('Preview',()=>{
    dialogStart(name);dialog.classList.add('hidden-preview');
    const sample=el('div',undefined,'layout-sample'),copy=node.cloneNode(true);
    copy.querySelectorAll('[data-editor-ui],.edit-card-tools,.edit-row-tools,script,iframe').forEach(n=>n.remove());
    copy.classList.remove('editor-hidden-card','editor-edit-card');
    for(const n of [copy,...copy.querySelectorAll('*')]){
     for(const a of ['id','data-app-text-key','data-edit-key','data-layout-item','data-editor-deleted','data-app-text-hidden','autofocus'])n.removeAttribute(a);
    }
    copy.hidden=false;copy.style.removeProperty('display');copy.style.removeProperty('order');
    if(!removable&&(!copy.textContent.trim()||copy.matches('.app-text-hidden')))copy.textContent=name;
    sample.inert=true;sample.append(copy);dialog.append(sample);
    button('Restore',()=>{show();dialog.close()},dialog).className='editor-save editor-inline-primary';dialogEnd();
   },line);
   button('Restore',show,line).className='hidden-restore';
   const custom=node.closest('.app-text-block');
   if(removable||custom)trashButton(line,'Remove '+name,()=>removeWidget(custom||node));
   else line.append(el('span',undefined,'hidden-spacer'));
   tray.append(line);
  }
  for(const c of hidden){
   const name=cardTitle(c).replace(/^[↗\s]+/,'');
   entry(name,isExtraText(c)?'Custom text':'Widget',c,()=>{prefs.cards[c.dataset.editKey].hidden=false},true);
  }
  for(const [key,d] of texts)entry((prefs.texts[key]?.content??d.content)||'Hidden text','Label',d.node,()=>{
   if(key==='hero-title')prefs.heroTypography.hidden=false;else prefs.texts[key].hidden=false;
  },false);
  function rowEntry(target,n,hidden){
   const line=el('div'),name=layoutRowName(n);
   if(hidden)line.append(el('small','Row'));
   line.append(el('span',hidden?name:'Row · '+name,'hidden-name'));
   if(hidden)line.append(el('span'));
   button('Restore',()=>{
    delete prefs.deletedRows[rowRemovalKey(n)];
    save('Restored row · '+name);scan();
    n.scrollIntoView({block:'center',behavior:'instant'});
   },line).className='hidden-restore';
   if(hidden)trashButton(line,'Remove row '+name,()=>removeRow(n));
   target.append(line);
  }
  for(const n of hiddenRows)rowEntry(tray,n,true);
  if(removedCount){
   // Recovery is independent of the rolling change history.
   const list=el('details');list.open=!!tray.dataset.expanded;
   list.append(el('summary','Removed from this layout · '+removedCount));
   list.ontoggle=()=>{if(list.isConnected)tray.dataset.expanded=list.open?'yes':''};
   for(const n of removedRows)rowEntry(list,n,false);
   for(const c of removed){
    const id=c.dataset.editKey,row=el('div'),name=cardTitle(c);
    row.append(el('span',name,'hidden-name'));
    button('Restore',()=>{
     delete prefs.deletedWidgets[id];(prefs.cards[id]??={}).hidden=false;
     if(isExtraText(c))for(const n of c.querySelectorAll('[data-app-text-key]')){
      const text=prefs.texts[n.dataset.appTextKey];if(text)text.hidden=false;
     }
     save('Restored '+name);scan();
    },row);
    list.append(row);
   }
   tray.append(list);
  }
  if(section.lastElementChild!==tray)section.append(tray);
 }
}
main.addEventListener('click',e=>{if(!editing||!document.documentElement.classList.contains('app-text-editing'))return;const n=e.target.closest('[data-app-text-key]');if(n){e.preventDefault();e.stopImmediatePropagation();openTextElement(n)}},true);
actionIcon(button('Add text',()=>openTextElement(null),customize),'M4 5h12M10 5v15M6 20h8M19 13v8M15 17h8').classList.add('editor-customize');

function revertEdit(entry){const next=structuredClone(prefs),plain=v=>v&&typeof v==='object'&&!Array.isArray(v);function change(a,b,target){for(const key of new Set([...Object.keys(a||{}),...Object.keys(b||{})])){if(['__proto__','prototype','constructor'].includes(key)||JSON.stringify(a?.[key])===JSON.stringify(b?.[key]))continue;if(plain(a?.[key])||plain(b?.[key])){if(!plain(target[key]))target[key]={};change(plain(a?.[key])?a[key]:{},plain(b?.[key])?b[key]:{},target[key]);if(!Object.keys(target[key]).length)delete target[key]}else if(a&&Object.hasOwn(a,key))target[key]=structuredClone(a[key]);else delete target[key]}}change(entry.before,entry.after,next);restorePrefs(next,'Reverted '+entry.label)}
// Changelog destinations are app-owned, never parsed from remote release text.
const changeLogPhone=document.documentElement.hasAttribute('data-mobile-app');
const changeLogTopics=[
 ...window.XianPhoneChanges,
 ...changeLogPhone?[]:[['Checklist','Windows',[
  ['A clear settings window','Checklist settings shows every card with its own picture. Show or hide cards per part of the page, pick your characters, and set what your tickets and pictures do.','checklist'],
  ['Opacity of every picture','In Edit layout, Energy, Daily Kinah, Gathering, Cube Keys and Shugo Keys now have a photo button too. Change size, place, opacity and glow or choose your own photo. On photo cards, Shade over photo sets how dark the layer under the text is.','checklist'],
  ['Dimensional Invasion per server','One entry a day, up to 7. At 0 the card gets a green edge and a check mark. After a daily reset the app counts one entry on until the game is read again.','checklist'],
  ['No gaps in a row','When you hide a card, the other cards share the whole row.','checklist'],
  ['Abyss orders by place','Lower Reshanta and Outer Reshanta each have a card with a picture and one total. Capital Commands stay apart. Outer Reshanta was not counted before.','checklist'],
  ['Arena wins and entries','Arena shows 1v1 or 5v5, whichever is further, and Arena of Tactics has its own card. Both show what a win and a match give. The counters are read again since the game update of 16 December and fill in at your next login or match.','checklist'],
  ['Tickets without rewards','Hide rewards makes the cards of Ascension Trial and Growth Dungeon smaller. Show rewards brings them back.','checklist'],
  ['Photos on the Checklist','In Edit layout, click the photo button on a picture card to choose your own photo and set its place, zoom and blend. Home keeps its own settings.','checklist'],
  ['Colour at 0','Cube Keys, Shugo Keys, Nightmare, Ascension Trial and Growth Dungeon turn black and white when nothing is left. Checklist settings has a switch for each.','checklist'],
  ['Checklist with pictures','Today comes first: Daily Kinah, Gathering, Energy, Cube Keys, Shugo Keys and Nightmare. Every card shows whether it counts for your character or your server. A task starts at 0 after the reset, and what is done stays green.','checklist'],
  ['Your drops while farming','Click Daily Kinah to see the Refining Stones and golden gear that dropped that day, what they are worth on the Bakarma market after the fee, and your best day. It counts from this update on.','checklist'],
  ['Saved energy items','The card shows your Basic and Charged Energy together. Click it to see both apart, the energy items in your bag and storage, and how much energy you have when you use them all.','checklist'],
  ['What your tickets give','Ascension Trial and Growth Dungeon show the rewards of one ticket and of all your tickets. Pick the Growth Dungeon you usually run on the card or in Checklist settings.','checklist'],
  ['Gathering per day','Click Gathering for the materials of today and the past week on all your characters, with a button to Farm sessions.','checklist'],
  ['Fragments from Nightmare','After your next clear, Nightmare shows how many Phantasmal Fragments your own rank gives per ticket.','checklist']
 ]]],
 ...changeLogPhone?[]:[['Settings and layout','Windows',[
  ['New Settings window','Every part has its own place in a list at the left, with Appearance on top. Done stays in view, and what no longer worked is gone.','settings'],
  ['Straight to the right editor','Settings now opens Edit layout, both banners, your photos and your alerts. Hero atmosphere stays where you use it, in the banner editor.','settings'],
  ['Pop-outs in one place','Choose in Settings which small windows may open by themselves: the Combat Meter, the Abyss window and the merchant.','settings'],
  ['Arrange Abyss and Legion','Open Edit layout to drag every block of Abyss and Legion up, down or beside another one, or to place it on Home.','abyss']
 ]]],
 ...changeLogPhone?[]:[['Phone app','Windows',[
  ['Room for your settings','The history of your layout changes takes far less room, and nothing in it is lost. Your Legion list and saved runs reach a paired phone again, also when the storage of the app is full.','app-sync'],
  ['Abyss and Legion on your phone','A paired phone now shows your Abyss fights, Legion list, saved runs, dungeon performance and the value of your bag. Your PC sends a private copy, at most once a minute per page, and nothing without a paired phone.','app-sync']
 ]]],
 ...changeLogPhone?[]:[['Home','Windows',[
  ['Lighter when left open','Blocks you pinned to Home are copied only when they change, and the clocks redraw only what moved. While you use another program, the app gives memory it no longer needs back to Windows.','overview'],
  ['Energy at the centre','Home shows your Odyle and Charged Energy together, with your entries as pictures beside it and keys, Abyss Points and currencies below. Edit layout still decides what you see.','overview'],
  ['One card at a time','A click on Odyle Energy shows only the next energy, and a click on Abyss Points only this week. They no longer change together.','overview'],
  ['Colour or black and white','A picture turns black and white when you have no tickets left. In Edit layout, Photo has a switch for it on every entry.','overview'],
  ['Growth Dungeon','Daily Dungeon is now called Growth Dungeon, as in the game, also on a card you changed before.','overview'],
  ['Edit the blocks on Home','Open Edit layout to drag, hide or remove Energy, your entries, keys and currencies on the block itself. Photo opens your own picture for an entry, and a click on a name changes it.','overview'],
  ['Shorter names on Home','Cube Keys, Shugo Tokens and Fragments replace the long names. Point at Shugo Tokens or Fragments to see the name the game uses.','overview'],
  ['Own menu icons','Legion has a shield with a sword, Dungeons a castle, Titles a medal and Equipment a helmet, so every page has its own icon.','legion']
 ]]],
 ...changeLogPhone?[]:[['XIAN Eclipse','Windows',[
  ['Equipped stones','Select an item to see each socket and its value. Most Used counts your own gear. Ranger PvE suggestions are separate.','character','Stones'],
  ['Personal skill targets','Green checks show which Ranger goals you have reached. Open a skill to see its current level and specialties.','overview'],
  ['Stigma specialties','Each Stigma shows automatic unlocks at 5, 10, 15 and 20. The Ranger descriptions include the new Burst Arrow combo.','character','Skills'],
  ['Arcana priorities','Check all six cards against Ranger PvE priorities. The card bonus and total skill level appear separately.','character','Upgrades'],
  ['Build Advisor','Open Upgrades to inspect measured targets, equipped stones and the next step for your character. Regional usage and estimated Sync chances are separate.','character','Upgrades'],
  ['Combat performance','Home compares personal damage across solo training sessions with the same target and time limit. Open history for individual boss victories.','combat-meter'],
  ['Try Eclipse','Use Appearance to switch themes or combine colours and navigation. Your Original layout stays separate.','settings'],
  ['Character dashboard','Switch characters from the avatar, inspect equipped items or open the checklist. Ctrl + K searches public profiles.','overview']
 ]]],
 ...changeLogPhone?[]:[['Legion','Windows',[
  ['Legion page','See every member with class, rank, item level, Combat Power and when they were last here. The game sends the list, so log in once or open Legion in the game.','legion'],
  ['From member to player','Click a member to open the full profile on the Players page.','legion'],
  ['Top Abyss Ranks','Open the Abyss ranking in the game and the highest ranked members of your Legion appear here, with their rank and Rank Points. Growth stays a column in the member list.','legion'],
  ['Strongest and away','Two short lists show the highest Combat Power and who has been away longest.','legion'],
  ['Joined and left','The page remembers who came and who went since your first list.','legion'],
  ['Home server','The banner names the server your Legion plays on. Members who transferred from another server show their portrait and open their profile there.','legion'],
  ['Back to Legion','Every profile you open from the list has a button at the top left that returns you to the same place.','legion']
 ]]],
 ...changeLogPhone?[]:[['Character','Windows',[
  ['Equipment in groups','Weapons and armor, accessories, Arcana, wings and pet each have their own block with large icons. Hover over an item for its rolls and Manastones.','character','Overview'],
  ['Gear at a glance','The top of Equipment counts your grades, total enhancement and breakthrough. The blue mark beside a slot is its breakthrough.','character','Overview'],
  ['Divine stats chart','See the balance of your ten divine stats in one shape, beside their values and bonuses.','character','Overview'],
  ['Daevanion on one line','All boards stand side by side with their progress. Click one to open it, or hover to see what it is for.','character','Overview'],
  ['Titles with their bonus','Your equipped titles now show what they give, on Overview and on the Titles tab.','character','Titles']
 ]]],
 ...changeLogPhone?[]:[['Players and updates','Windows',[
  ['Update button','One click on the version number starts the update, also right after you return to the app. The circle stays in one place while it fills.','overview'],
  ['Players page','Open any AION 2 Global player on a page of its own, with gear, Arcana, skills, stats, Daevanion, titles and appearance. Hover over an item for its rolls and Manastones.','players'],
  ['Search with server','Find a Player now asks for region and server and starts on Europe and Bakarma. Search one server, or all servers of a region.','players'],
  ['Compare with your character','Put a player next to your own character: Combat Power, stats, gear per slot and skill levels.','players'],
  ['Saved players','Keep players with the star. They stay at hand on the page and in the search window, only on this computer.','players']
 ]]],
 ...changeLogPhone?[]:[['Combat Meter','Windows',[
  ['Damage per skill','Open an encounter to see every skill with its damage, share, hits, crit rate and highest hit. Pick a party member to compare. It starts with your next fight.','combat-meter'],
  ['Ten encounters at a time','Encounter history opens with the last 10 encounters. View more adds the next 10.','combat-meter'],
  ['Meter follows your runs','Turn on Detach under Runs. The meter opens when you enter a dungeon, Transcendence or raid and docks again when you leave.','combat-meter'],
  ['History per kind of run','Encounter history has tabs for Dungeons, Transcendence, Raids, Other and Training, with boss portraits and your own DPS.','combat-meter'],
  ['World and Abyss bosses','Turn off Measure world and Abyss bosses to keep them out of the meter and the history. Saved fights stay.','combat-meter'],
  ['Latest fight','Your newest boss fight stands at the top of the page with your DPS, share and place in the party.','combat-meter']
 ]]],
 ...changeLogPhone?[]:[['Menu','Windows',[
  ['Links at the top','Use the pin in Edit layout, Edit Menu to show a link such as Upgrades at the top as well. It also stays in its own group. For the Eclipse navigation.','overview'],
  ['Abyss at the top','The Abyss page has its own place after Field Bosses. The rest of your menu stays as you arranged it.','abyss'],
  ['Abyss rank on Home','Click your Abyss rank in the Home banner to open the Abyss page.','overview']
 ]]],
 ...changeLogPhone?[]:[['Abyss','Windows',[
  ['Abyss ranking of all classes','Switch between Rangers and all classes. View more opens ten more places at a time, up to 100. You always stand below them. Open both lists of the Abyss ranking in the game once to fill it.','abyss'],
  ['Legion in the ranking','Every player in the ranking now shows their Legion.','abyss'],
  ['Points to the next rank','Point at a rank icon in the ranking to see its name, a bar and the points that are still needed.','abyss'],
  ['Only fights between players','Deaths by monsters no longer count anywhere and never end a kill streak.','abyss'],
  ['Your place at a glance','Your place among Rangers and among all classes stands beside a small trophy, with a mark for the top 200 or the points you still need.','abyss'],
  ['Open your opponents','Click an opponent or a Ranger to see the full profile. Back to Abyss returns you to the same place.','abyss'],
  ['Abyss Points this week','Every Abyss Point you earn counts live: monsters, players, quests, supply requests, boxes and sieges. Spending never lowers the number.','abyss'],
  ['Rank Points this week','See what you gained or lost since the weekly reset. It follows your fights live.','abyss'],
  ['Abyss Points by source','See which part came from fights, quests, supply requests, boxes and events.','abyss'],
  ['Live assists and rank points','Assists and rank points count during your session, in the pop-out and per siege. The in-game ranking stays the exact source for assists.','abyss'],
  ['Abyss page','See your rank, rank points and what the next rank needs, with countdowns for sieges, rifts and the season.','abyss'],
  ['Kill feed','Your last ten fights against players, with their class and the score between you. Show more opens a list you can scroll, Show less closes it. Please check your first real fights, this part is new.','abyss'],
  ['Abyss sessions and sieges','Trips and sieges are counted by themselves, with kills, deaths, assists and points.','abyss'],
  ['Abyss pop-out','Keep kills, deaths, assists, K/D and points beside your game, with the emblem of your rank. It can open by itself in the Abyss or a rift.','abyss']
 ]]],
 ...changeLogPhone?[]:[['Dungeons, raids and Inventory','Windows',[
  ['Dungeon and raid drops','See the Heroic and Unique drops of every dungeon with their icons and chances. Abyssal Forge: Ludra and the announced Chalice of Muspel are listed under Raids.','character','Dungeons'],
  ['Runs per dungeon','Combat performance on Dungeons only shows your runs of the selected dungeon. Pick a run or a single boss to compare your damage.','character','Dungeons'],
  ['Inventory value','See what your bag and storages are worth on the Bakarma market. Untick items you want to keep and the totals follow.','character','Inventory'],
  ['Farm days and your best day','Farm sessions shows the past week per day, and your best day stays for good, also when it is older. Click a day below the table to see its materials and Kinah. In the View list your best day is gold. All days use today\'s Bakarma prices.','progress'],
  ['Odyle and Kinah colours','Pure Odyle is blue and Fine Odyle is green. Kinah amounts have their own colour and coin.','progress']
 ]]],
 ['Bow planner','Calculator',[
  ['Weekly purchases','XIAN and X1AN have separate personal purchases. Only XIAN plans the shared 16. The bag timestamp and refresh button sit beside the bow title.','progress'],
  ['Performance','Timers and price updates no longer trigger a full layout check. The bow animation pauses when it leaves the screen.','progress'],
  ['Weekly plan','Main and alt show runs available now and estimates up to reset. Two planned Season Shop Minds count towards the bow.','progress'],
  ['Shopping list','Select the total for a breakdown of missing materials. X1AN now shows personal Energy packs alongside the weekly estimate.','progress'],
  ['Bow planner','Expand Still to earn for the gap after sales. Sellable surplus includes Unique drops. Green checks mark completed materials.','progress'],
  ['Weekly runs','Hover over the alt card or open Weekly plan to see regeneration, purchases, morphs and the number of double and single runs.','progress'],
  ['Inventory and news','Three more monthly 40-energy packs count. Open relevant material changes from the last 48 hours inside the app.','progress'],
  ['Season II','The five purchased Curses count only through inventory. Plan remaining Minds separately. Relevant official material news appears above the budget.','progress'],
  ['Splendent Noble Dragon Lord Bow','See the no-proc shopping list, Bakarma price changes, extra drops to sell and farm estimates for XIAN and X1AN.','progress'],
  ['Unique gear','Only verified tradable bag drops count. Weapons and armor use separate lowest Unique prices. Look for the Kinah and item icons in the planner.','progress'],
  ['Odyle Energy','Your 10 and 40 energy items are counted after collection. See bag and storage separately under Farm plan.','progress']]],
 ['Genus Insight','Characters',[
  ['Game reading','Start the Windows Companion before signing in to AION 2. Open any of the five account presets on Windows or a paired phone. Check the reading time after a reroll.','character','Genus Insight'],
  ['Roll, Best and MAX','Select a wheel number or a stat to see its ranges by grade. Selecting another closes the previous one. A full board (9/9) can still have room for improvement. MAX marks the best known roll for that effect and slot.','character','Genus Insight'],
  ['Effects and crystals','The wheel is slightly larger. Crystal counts and both tabs now line up with the left edge of the stats panel. Hover over a crystal for its name and source. Genus Insight and Stats use automatic readings. A dash means no value has been received.','character','Genus Insight']]],
 ['Pets','Collection',[
  ['Pet filters','Use the fixed tabs and filters to browse your collection. Filter options and counts are more compact. Reset has a rounded highlight.','pets'],
  ['Level-up alerts','Open Pets after leveling up to see the pets that gained levels since your last visit.','pets'],
  ['All Owned Effects','Review the twelve bonuses from learned pets, grouped by stat. The colors match the genus filters. Farming filters do not affect these totals.','pets',null,'owned']]],
 ['Pantheon','Characters',[
  ['Your board and effects','Inspect all 17 positions, rarity backgrounds and blue bonus percentages. Select an effect to highlight its sources.','character','Pantheon'],
  ['Ranger upgrades','Open Ranger upgrades from its title. Compare green gains and red losses per swap, with percentage changes and unbound Kinah prices. Artworks favor Illusion, Wisdom and Life. Statues favor Freedom, Space and Death. Kaisinel is the Season 2 Colossus target.','character','Pantheon','swaps'],
  ['Planner 1','Compare the plan with your latest game preset. Green shows gains and red shows losses. Missing Bakarma prices are listed separately.','character','Pantheon']]],
 ['Stats and equipment','Characters',[
  ['BiS stats','Only missing rolls appear in the ranked list, starting at 1 for each item. Current rolls stay on the left. Reroll numbers and Sync chances use the same ranking.','character','Upgrades'],
  ['Automatic rolls','Upgrades checks missing rolls with NCSOFT and retries once. Belts, runes and amulets stay in Overview and no longer appear in reroll advice.','character','Upgrades'],
  ['Ranger BiS by slot','Upgrades selects up to 100 Rangers per region by Combat Power from public Shugo.GG server boards. Gear comes from NCSOFT. All items of the same type share priorities. Match each red Reroll number to its BiS target.','character','Upgrades'],
  ['Ranger comparison','Upgrades now calculates daily advice for every character on your roster. Each uses its own gear and rolls. Other classes get same-class targets alongside their upgrade limits. Only verified item-specific odds appear under Per Sync. The paired phone receives each character’s results automatically.','character','Upgrades'],
  ['Heroic materials','Storage value now shows orange Heroic names, borders and icons for Season 2 materials, including Amplify Stone and Maddened Wrathful Curse.','progress'],
  ['Heroic items','Heroic gear is orange everywhere in the app, as in game. Upgrades shows each item name in its grade colour.','character','Upgrades'],
  ['Upgrade priority','Red marks the roll to replace. Each item lists its own missing targets. Keep for now lists items without a clear upgrade.','character','Upgrades','rolls'],
  ['Equipment and appearance','Pinned equipment on Home expands to fit all rows. Saved sets show just the PvE and PvP tabs. Appearance identifies the NCSOFT skin list and when it was checked.','character','Overview'],
  ['Character menu','Use Edit layout to reorder the tabs. Stats has a bar chart and Genus Insight uses the Pets paw.','character','Overview'],
  ['Arcana skill totals','Blue squares show current skill levels. The reminder below the cards shows how many levels your core Ranger skills can still gain through Skill Mastery.','character','Arcana'],
  ['Skill levels','Learned skills keep their full icon brightness on Overview and Skills. Each level lines up with its bar and arrow.','character','Skills'],
  ['Sub Stats','Expand a group like Combat to see its stats together. The filter keeps your groups open or closed.','character','Stats','substats'],
  ['Stats wheel','White inner icons stay sharp when highlighted. Main values are grouped in a rounded panel. Windows and your paired phone use the same recorded character data.','character','Stats'],
  ['PvE and PvP equipment','Slot 1 is PvE and slot 2 is PvP. Equip the set in game, then use Refresh & save. Check the runes before confirming. Saved gear stays on this device.','character','Overview','equipment'],
  ['Arcana','Scales is the sixth slot. Skill icons and checkmarks show bonuses and the set tiers that meet the card count.','character','Arcana']]],
 ['Home and Checklist','Progress',[
  ['Odyle Energy','Open Breeze Merchant → Special on any tracked character. The 4 personal purchases follow that character and the 16 server purchases are shared.','checklist'],
  ['Ticket photos','Home ticket photos stay still when you hover. Only the border and shading change. Your crop and zoom settings are preserved.','overview'],
  ['Abyss and Season Points','Open Odyle Energy to see when the next energy comes, or Abyss Points to see your weekly progress.','overview'],
  ['Hidden Cube spots','Track Hidden Cube under Gathering to see possible spots on the map, even without a key reading. The Live cubes layer controls detected cubes separately.','map'],
  ['Gather Limit','The checklist and map now use the live Season 2 gather total after each harvest. ≥ marks a local Farm minimum while the server reading is behind.','checklist'],
  ['Live Kinah and Breeze Merchant','Fixed a startup failure that rolled back the live Daily Kinah counter. Enable Odyle reading in Checklist settings and open Breeze Merchant → Special to refresh both Buy totals.','checklist'],
  ['Daily Kinah and Buy Odyle Energy','Daily Kinah keeps the highest confirmed reading until reset. A ≥ sign means the app saw purchases before receiving the full weekly count. Check the in-game shop for the full reading.','checklist'],
  ['Odyle crafts','Odyle crafts now counts XIAN’s character storage. Choose Bag + all storage or XIAN’s storage. Open XIAN’s storage in game once to read it.','progress'],
  ['Weekly purchases','Odyle purchases, morphs and Commands keep their confirmed progress until the weekly reset. Personal and server limits stay separate.','checklist'],
  ['Daily Kinah','Check your bound Kinah earned today and your weekly Abyss Points limit.','checklist'],
  ...changeLogPhone?[]:[['Card backgrounds','Hover over a Home card to zoom from the center. Your chosen crop and position stay in place.','overview']]]],
 ['News and guides','Season 2',[
  ['News read status','Open an article, mark it unread or clear your unread list. The next private sync updates matching articles on your paired device.','news'],
  ['Season 2 shortcuts','Open Season 2 on News. Click or tap the shaded area outside the guide to close it.','news'],
  ['Ranger guide','Check the revised skill chains, stigma priorities and Resonance cue, then practice the burst rotation.','guides']]],
 ...changeLogPhone?[]:[['Combat and alerts','Windows',[
  ['Training history','Open a training result to save a build name or delete a failed test. See total damage under DPS. Expand a timed test to compare with your personal best.','combat-meter'],
  ['Dummy timer','Select Target Dummies and choose 30, 60 or 90 seconds. Your first direct hit starts a solo test. A 15-second cooldown blocks extra hits before your next test.','combat-meter'],
  ['Combat Meter','After a wipe or boss reset, the next pull starts fresh, also in Eternal Ludra when a raid death is missed. Only bosses that refill HP during a phase keep the same timer and damage. Late hits from defeated players no longer replace a wipe with a one-second fight. History labels older matches as possible late hits.','combat-meter'],
  ['Map popup','When you open the popup, or after a dungeon or teleport, the map switches to your character’s map and centers on your arrow. Your zoom stays the same. Drag or zoom yourself and the map stays where you put it.','map'],
  ['Hidden Cubes in Season 2','Season 2 cubes are not recognised yet. Until the next update, the app notes the number of unknown cube-like objects in a local log on this PC, without positions, so they can be added.','settings'],
  ['Shugo and Hidden Cubes','An open event countdown no longer blocks startup or navigation. Entry timers turn green when open and red for the final 30 seconds. Shugo shows base and bonus keys. Keep Invasion and Rift visible during entry in Event Alerts settings. Cube alerts with missing directions update when your position is known.','settings']]]]
];
// Remember read articles locally. Changing a description or destination makes it new again.
const xcReadKey='xian.changelog.read.v1';
const xcArticles=changeLogTopics.flatMap(([, ,items])=>items);
const xcKey=entry=>JSON.stringify(entry);
const xcPending=new Set();
function xcLoadRead(){
 const recent=new Set([...window.XianPhoneChanges.flatMap(topic=>topic[2].map(item=>item[0])),'Abyss ranking of all classes','Legion in the ranking','Points to the next rank','Only fights between players','A clear settings window','Opacity of every picture','Dimensional Invasion per server','No gaps in a row','Abyss orders by place','Arena wins and entries','Tickets without rewards','Photos on the Checklist','Colour at 0','Checklist with pictures','Your drops while farming','Saved energy items','What your tickets give','Gathering per day','Fragments from Nightmare','Damage per skill','Ten encounters at a time','New Settings window','Straight to the right editor','Pop-outs in one place','Arrange Abyss and Legion','One card at a time','Colour or black and white','Your place at a glance','Open your opponents','Lighter when left open','Farm days and your best day','Room for your settings','Top Abyss Ranks','Abyss and Legion on your phone','Shorter names on Home','Edit the blocks on Home','Energy at the centre','Growth Dungeon','Own menu icons','Back to Legion','Legion page','From member to player','Strongest and away','Joined and left','Home server','Equipment in groups','Gear at a glance','Divine stats chart','Daevanion on one line','Titles with their bonus','Abyss Points this week','Rank Points this week','Abyss Points by source','Update button','Players page','Search with server','Compare with your character','Saved players','Meter follows your runs','History per kind of run','World and Abyss bosses','Latest fight','Links at the top','Abyss at the top','Abyss rank on Home','Live assists and rank points','Abyss page','Kill feed','Abyss sessions and sieges','Abyss pop-out','Dungeon and raid drops','Runs per dungeon','Inventory value','Odyle and Kinah colours','Equipped stones','Personal skill targets','Stigma specialties','Arcana priorities','Build Advisor','Combat performance','Try Eclipse','Character dashboard','Training history','Dummy timer','Arcana skill totals','Hidden Cube spots','Ranger comparison','Heroic materials','Gather Limit','Live Kinah and Breeze Merchant','Daily Kinah and Buy Odyle Energy','Weekly purchases','Equipment and appearance','News read status','Abyss and Season Points','Pet filters','Ticket photos','Upgrade priority','Character menu','Skill levels','Sub Stats','Stats wheel','Ranger upgrades','Shugo and Hidden Cubes','Season 2 shortcuts','Effects and crystals','Game reading']);
 try{
  const read=JSON.parse(localStorage.getItem(xcReadKey));
  if(Array.isArray(read)){
   const saved=new Set(read);
   // Older versions also stored unmarked history as read. Only migrate actual NEW entries.
   for(const entry of xcArticles)if(recent.has(entry[0])&&saved.has(xcKey(entry)))xcPending.add(entry);
   return saved;
  }
 }catch{}
 return new Set(xcArticles.filter(([title])=>!recent.has(title)).map(xcKey));
}
const xcRead=xcLoadRead();
const xcNew=entry=>!xcRead.has(xcKey(entry));
// Match only identical articles. Reading an earlier version never hides a revision.
const xcDigests=new Map();
function xcMergeRead(){
 const receipts=window.XianContent?.seenChanges?.();
 if(!receipts)return;
 let changed=false;
 for(const [entry,code] of xcDigests){
  if(xcNew(entry)&&receipts.has(code)){xcRead.add(xcKey(entry));changed=true}
 }
 if(changed)xcSaveRead();
}
function xcPublishRead(entries){
 if(!xcDigests.size){for(const entry of entries)xcPending.add(entry);return}
 try{window.XianContent?.markChanges?.(entries.map(entry=>xcDigests.get(entry)).filter(Boolean))}catch{}
}
async function xcStartSync(){
 if(!window.XianContent?.seenChanges||!window.XianPrivate)return;
 const encoder=new TextEncoder();
 const pairs=await Promise.all(xcArticles.map(async entry=>{
  const hash=await crypto.subtle.digest('SHA-256',encoder.encode(xcKey(entry)));
  return [entry,Array.from(new Uint8Array(hash,0,16),byte=>byte.toString(16).padStart(2,'0')).join('')];
 }));
 for(const pair of pairs)xcDigests.set(...pair);
 window.addEventListener('xian-changelog-read',xcMergeRead);
 xcMergeRead();
 // Import read changes saved before private sync was introduced. Already-known
 // codes are ignored, including reads received from another installation.
 xcPublishRead([...xcPending]);xcPending.clear();
}
function xcRefreshBadges(count){
 const tools=dialog.querySelector('.xc-read-tools');
 if(!tools)return;
 tools.firstChild.textContent=count+' new '+(count===1?'change':'changes');
 tools.hidden=!count;
 dialog.querySelectorAll('.xc-topic').forEach((group,i)=>{
  const items=changeLogTopics[i][2],tag=group.querySelector('summary .xc-new');
  const left=items.filter(xcNew).length;
  if(tag){
   if(left)tag.textContent=left>1?'NEW · '+left:'NEW';
   else tag.remove();
  }
  group.querySelectorAll('.xc-item').forEach((row,j)=>{
   if(!xcNew(items[j]))row.querySelector('.xc-new')?.remove();
  });
 });
}
function xcSaveRead(){
 try{localStorage.setItem(xcReadKey,JSON.stringify(xcArticles.filter(entry=>!xcNew(entry)).map(xcKey)))}catch{}
 const count=xcArticles.filter(xcNew).length;
 xcRefreshBadges(count);
 const trigger=document.querySelector('.app-changelog-button');
 if(trigger){
  trigger.classList.toggle('xc-unread',count>0);
  const title='Changelog and my edits'+(count?' · '+count+' new':'');
  trigger.title=title;trigger.setAttribute('aria-label',title);
 }
}
function xcMarkRead(entries){
 for(const entry of entries)xcRead.add(xcKey(entry));
 xcSaveRead();
 xcPublishRead(entries);
}
const logView={open:new Set(),top:0,focus:null};
let logNavigation;
function visitChange(page,tab,part){
 const scroll=dialog.querySelector('.layout-scroll')||dialog;
 logView.top=scroll.scrollTop;
 logView.focus=[...scroll.querySelectorAll('.xc-jump')].indexOf(document.activeElement);
 dialog.close();
 logNavigation?.();
 if(page==='settings'){document.getElementById('openSettings')?.click();return}
 if(location.hash==='#'+page)window.dispatchEvent(new HashChangeEvent('hashchange'));
 else location.hash=page;
 if(!tab&&!part&&page!=='guides')return;
 // Profile, atlas and Pantheon load asynchronously. Stop when leaving this destination.
 let picked=false;
 const observer=new MutationObserver(visit);
 const cancel=()=>{observer.disconnect();clearTimeout(limit);window.removeEventListener('hashchange',visit);logNavigation=null};
 const limit=setTimeout(cancel,6500);logNavigation=cancel;
 function visit(){
  if(location.hash!=='#'+page)return cancel();
  const host=document.getElementById(page);
  if(!host||host.classList.contains('desktop-page-hidden'))return;
  if(tab){
   const b=[...host.querySelectorAll('.arm-tablist button')].find(x=>x.textContent.trim()===tab);
   if(!b)return;
   if(!picked){picked=true;b.click()}
   if(b.getAttribute('aria-pressed')!=='true')return cancel();
  }
  let target=host.querySelector('.arm-tabs');
  if(page==='guides'){
   target=host.querySelector('[data-guide-key="ranger"]');
   if(!target)return;
   target.click();
   target=null;
  }
  if(part==='owned'){
   target=host.querySelector('.gi-pet-tabs button:last-child');
   if(!target)return;
   if(target.getAttribute('aria-pressed')!=='true')target.click();
  }
  if(part==='rolls'){target=host.querySelector('#arm-upgrades-upgrade-priority');if(!target)return}
  if(part==='skills'){
   target=host.querySelector('.arm-overview :is(.dc-skills,.mobile-skills)');
   if(!target)return;
  }
  if(part==='substats'){
   target=host.querySelector('#arm-stats-stats .gi-tabs button:last-child');
   if(!target)return;
   if(target.getAttribute('aria-pressed')!=='true')target.click();
  }
  if(part==='swaps'){
   target=host.querySelector('#arm-pantheon-ranger-upgrades .xp-plan');
   if(!target)return;
   target.open=true;
  }
  if(part==='equipment'){
   target=host.querySelector('#arm-overview-equipment')||host.querySelector('.gi-scales')?.closest('article');
   if(!target)return;
  }
  cancel();
  if(target)target.scrollIntoView({block:part==='swaps'||part==='equipment'?'center':'start',behavior:'instant'});
 }
 window.addEventListener('hashchange',visit);
 observer.observe(main,{subtree:true,childList:true});
 requestAnimationFrame(visit);
}
function changeLogList(){
 if(window.XianPrivate?.status?.().available)window.XianPrivate.changed('notes',100);
 const header=el('div',undefined,'xc-version');
 header.append(el('strong',changeLogPhone?'XIAN · Android':'XIAN Companion '+(window.XianVersionLabel||'')),el('small',changeLogPhone?window.XIAN_MOBILE?.webVersion:'Season 2'));
 dialog.append(header);
 if(!changeLogPhone&&window.XianReleaseSummary)dialog.append(el('p',window.XianReleaseSummary,'xc-summary'));
 const fresh=xcArticles.filter(xcNew);
 if(fresh.length){
  const tools=el('div',undefined,'xc-read-tools');
  tools.append(el('span',fresh.length+' new '+(fresh.length===1?'change':'changes')));
  const markAll=button('Mark all as read',()=>{
   xcMarkRead(fresh);
   dialog.querySelector('.xc-tabs [aria-pressed=true]')?.focus({preventScroll:true});
  },tools);
  markAll.title='Also marks these changes as read on paired devices.';
  dialog.append(tools);
 }
 const list=el('div',undefined,'xc-topics');dialog.append(list);
 for(const [name,section,items] of changeLogTopics){
  const group=el('details',undefined,'xc-topic'),head=el('summary');
  head.append(el('strong',name));
  const pending=items.filter(xcNew).length;
  if(pending)head.append(el('span',pending>1?'NEW · '+pending:'NEW','xc-new'));
  head.append(el('small',section));group.append(head);list.append(group);
  group.open=logView.open.has(name);
  group.ontoggle=()=>{if(group.isConnected){if(group.open)logView.open.add(name);else logView.open.delete(name)}};
  for(const entry of items){
   const [title,copy,page,tab,part]=entry;
   const item=el('div',undefined,'xc-item');
   const label=part==='substats'?'Sub Stats':part==='owned'?'All Owned Effects':part==='swaps'?'Ranger upgrades':part==='equipment'?'Equipment':tab||({news:'News',overview:'Home',checklist:'Checklist',guides:'Ranger guide',pets:'Pets','combat-meter':'Combat History',settings:'Settings',market:'Market',character:'Character',notes:'Notes',abyss:'Abyss',legion:'Legion',players:'Players',map:'Map',progress:'Calculator'})[page];
   item.append(el('strong',title));
   if(xcNew(entry)){
    const badge=button('NEW',()=>{
     xcMarkRead([entry]);
     link.focus({preventScroll:true});
    },item);
    badge.className='xc-new';badge.title='Mark as read';badge.setAttribute('aria-label','Mark as read · '+title);
   }
   item.append(el('p',copy));group.append(item);
   const link=button('Open '+label,()=>{xcMarkRead([entry]);visitChange(page,tab,part)},item);
   link.className='xc-jump';link.setAttribute('aria-label','Open '+label+' · '+title);
  }
 }
}
function changeLogTabs(tab){
 const tabs=el('div',undefined,'app-history-tabs xc-tabs');
 tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Changelog views');
 const labels=[['release','App updates'],['edits','My edits'],['removed','Deleted items']];
 for(const [key,label] of labels){
  const b=button(label,()=>{
   if(key===tab)return;
   const last=tabs.querySelector('[aria-pressed=true]').getBoundingClientRect();
   if(tab==='release')logView.top=(dialog.querySelector('.layout-scroll')||dialog).scrollTop;
   openChangelog(key);
   const next=dialog.querySelector('.xc-tabs [aria-pressed=true]'),rect=next.getBoundingClientRect();
   next.focus({preventScroll:true});
   if(rect.width&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
    next.animate([{transform:'translateX('+(last.left-rect.left)+'px) scaleX('+last.width/rect.width+')'},{transform:'none'}],{duration:210,easing:'cubic-bezier(.22,.75,.22,1)',pseudoElement:'::after'});
  },tabs);
  b.setAttribute('aria-pressed',String(tab===key));
 }
 tabs.onkeydown=e=>{
  const n=['ArrowLeft','ArrowRight','Home','End'].indexOf(e.key);
  if(n<0)return;
  e.preventDefault();
  const i=[...tabs.children].indexOf(e.target),count=tabs.childElementCount;
  tabs.children[n===2?0:n===3?count-1:(i+count+(n===0?-1:1))%count].click();
 };
 dialog.append(tabs);
}
function keepLogPosition(tab){
 const body=dialog.querySelector('.layout-scroll')||dialog;
 if(tab==='release'){
  if(logView.focus!=null)body.querySelectorAll('.xc-jump')[logView.focus]?.focus({preventScroll:true});
  body.scrollTop=logView.top;
 }
}
window.XianOpenChangelog=()=>openChangelog();
function openChangelog(tab='release'){
 dialogStart('Changelog');changeLogTabs(tab);
 if(tab==='release'){
  changeLogList();
  const earlier=el('details');earlier.append(el('summary','Earlier updates'));const ul=el('ul');for(const t of ['Windows compositor now draws the main app frame; pixel-tested single-pixel popup borders.','Merchant discount and Seen percentages removed; item names have more room.','Skin login ordering supports reselecting characters; reception and rejection status shown in settings.','White aligned merchant text, aligned header controls and clean centered discount labels.','Initial skin collection survives login ticket ordering; later session boundaries still clear ownership.','Smoother window corners and inset rounded close-button hover.','Connection recovery: secondary sockets preserve identity, reordered game data recovers safely and stopped capture retries automatically.','Merchant TEST popup stays visible through game-session changes.','Merchant purchases remove items immediately after server confirmation; packed stock flags fixed.','Merchant supports alts locally; character uploads remain main-only.','Sharp native text, measured discount chips and XIAN blue branding; popup hides when the game cursor disappears.','Black Market: compact draggable native popup with lock, original images, genus colours, ownership and recommendation details.','Complete stock and confirmed-purchase updates go directly to the local popup; unknown ownership remains unknown.','All 1,114 original icons are bundled for 1,118 merchant items and 213 pets. Extras includes a synthetic Test popup and ownership filters.','Clean popup close cross, smooth alpha corners and transparent gaps; grouped cards remain draggable.','Longer alert durations: 1, 2, 5 or 10 minutes; readable selection summary and spaced settings buttons.','Smooth app corner coverage without a hard inner clip.','Matching alert icon frames with padded event artwork; a symmetric one-pixel app outline.','Home bosses sort after community readings; Merchant stays last and event status/countdown stacks align together.','Compact desktop alert cards: no header, smaller portrait, timer below the title and a quiet close cross with an arrow cursor.','Event Alerts sort by next start within each group; warning-time pickers close after a choice, outside click or Escape.','Desktop-only alerts with boss portraits, clearer countdowns and selectable boss/Shugo/Battlefield tests.','Selected event and boss countdowns in the menu, matching Questlog rounding.','Aligned Home timers, distinct smaller reset icons and refined input focus.','White update progress text and a compact rounded hover.','Field Bosses: stable alert switches, styled Asmodian filter and inset sort arrow.','Field Bosses and Event Alerts: continuous one-pixel table borders and boss portraits.','Compact update status beside the connection indicator.','App updates now download from a separate public package channel; source code and personal settings remain private.','Field Bosses: 61 Elyos bosses with community timers, portraits, drops and maps.','Event Alerts: per-item sounds, multiple warning times, volume and detached desktop alerts.','In-app update checks, verified packages, automatic restart and recovery.','Ticket artwork fills the whole card, including after moving cards to custom rows or editing their text size.','Visible one-pixel window outline, double-click title bar to maximize or restore, and drag blank backgrounds.','Changelog and other dialogs open above App connection and return you to that page after closing.','Remove empty rows, extra text and widgets with red trash buttons; live widgets ask for confirmation.','Recover removed items through Undo or the highlighted Deleted items history.','Transparent extra text, clearer editor icons and evenly padded ticket cards with full-cover backgrounds.','Compact hero clocks stay at the bottom with dividers centered in their gaps.'])ul.append(el('li',t));earlier.append(ul);dialog.append(earlier)}else{dialog.append(el('p','Last 50 local edits: text, layout, menu, crop and image versions. Connection secrets and game values are never included.'));if(!history.length)dialog.append(el('p','Your next customization will appear here.'));for(const entry of [...history].reverse().filter(e=>tab!=='removed'||e.label?.startsWith('Removed '))){const row=el('div',undefined,'app-history-entry');if(entry.label?.startsWith('Removed ')){row.classList.add('app-history-removal');row.append(el('b',entry.label.includes('live')?'LIVE WIDGET · RECOVERABLE':'REMOVED · RECOVERABLE','app-history-removal-label'))}row.append(el('strong',entry.label),el('small',new Date(entry.at).toLocaleString()));const changed=[...new Set([...Object.keys(entry.before),...Object.keys(entry.after)])].filter(k=>JSON.stringify(entry.before[k])!==JSON.stringify(entry.after[k]));row.append(el('p','Changed: '+changed.join(', ')));const details=el('details'),summary=el('summary','Before / after');details.append(summary);for(const k of changed){const pre=el('pre',k+'\nBefore: '+JSON.stringify(entry.before[k]??null,null,2)+'\nAfter: '+JSON.stringify(entry.after[k]??null,null,2));details.append(pre)}row.append(details);button(entry.label?.startsWith('Removed ')?'Restore this item':'Revert this edit',()=>{revertEdit(entry);openChangelog(tab)},row);dialog.append(row)}}dialogEnd();keepLogPosition(tab);
}

const bottom=document.querySelector('.desktop-menu-bottom');if(bottom){const changes=button('◷',()=>openChangelog(),bottom);changes.title='Changelog and my edits';changes.setAttribute('aria-label','Changelog and my edits');changes.className='app-changelog-button'}
xcSaveRead();
xcStartSync().catch(()=>{});
// Soft removal affects the layout only. Original modules and their live values remain.
prefs.deletedWidgets??={};prefs.deletedRows??={};
const trashSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg>';
const rowRemovalKey=row=>(row.closest('section')?.id||'page')+'::'+row.dataset.rowKey;
const isExtraText=c=>c.classList.contains('app-text-block');
function trashButton(parent,label,action){const b=button('',action,parent);b.className='editor-trash';b.title=label;b.setAttribute('aria-label',label);b.innerHTML=trashSvg;return b}
function confirmRemoval(title,important,action){dialogStart('Remove '+title+'?');dialog.append(el('p',!important?'This removes the custom text or empty row from the layout.':'This contains live dashboard information. Removing it only removes this view from your layout. Your game data and sync keep working.'),el('p','Use Undo or restore it in Removed items at the bottom of the page.'));const actions=el('div',undefined,'editor-dialog-actions');button('Keep it',()=>dialog.close(),actions);const remove=button('Remove from layout',()=>{action();dialog.close()},actions);remove.className='editor-danger';dialog.append(actions);frameDialog()}
function removeWidget(c){const id=c.dataset.editKey,title=cardTitle(c),important=!isExtraText(c);confirmRemoval(title,important,()=>{prefs.deletedWidgets[id]=true;save('Removed '+(important?'live widget':'extra text')+' · '+title);scan()})}
function rowContents(row){
 return [...row.children].filter(n=>!n.hasAttribute('data-editor-ui')&&
  !(n.matches('.card,.quick-track-card')&&prefs.deletedWidgets[n.dataset.editKey]));
}
function layoutRowName(row){
 const name=rowName(row).replace(/^[↗\s]+/,'');
 return name==='Card'&&!rowContents(row).length?'Empty row':name;
}
function removeRow(row){
 const important=rowContents(row).some(c=>!isExtraText(c)),title=layoutRowName(row);
 confirmRemoval('row '+title,important,()=>{
  prefs.deletedRows[rowRemovalKey(row)]=true;
  save('Removed '+(important?'row with live widgets':'empty or text row')+' · '+title);scan();
 });
}
function applyRemovals(){
 for(const c of cards()){const deleted=!!prefs.deletedWidgets[c.dataset.editKey];c.toggleAttribute('data-editor-deleted',deleted);const tools=c.querySelector(':scope>.edit-card-tools');if(tools&&!tools.querySelector('.editor-trash'))trashButton(tools,'Remove '+cardTitle(c),()=>removeWidget(c))}
 for(const row of main.querySelectorAll('section>[data-row-key]')){
  const key=rowRemovalKey(row),removed=!!prefs.deletedRows[key];
  row.toggleAttribute('data-editor-row-deleted',removed);
  if(row.matches('.card,.quick-track-card'))continue;
  const empty=!rowContents(row).some(c=>!c.matches('.card,.quick-track-card')||!prefs.cards[c.dataset.editKey]?.hidden);
  row.classList.toggle('editor-empty-row',empty);
  // Release the inline grid override so the removal and empty-row CSS can take effect.
  if((removed||(!editing&&empty))&&row.hasAttribute('data-editor-grid')&&row.style.display==='grid')row.style.removeProperty('display');
  const tools=row.querySelector(':scope>.edit-row-tools');
  if(!tools||tools.querySelector('.editor-trash'))continue;
  const hide=button('',()=>{
   prefs.deletedRows[rowRemovalKey(row)]='hidden';
   save('Hidden row · '+layoutRowName(row));scan();
  },tools);
  iconTool(hide,'eye','Hide row '+layoutRowName(row));
  trashButton(tools,'Remove row '+layoutRowName(row),()=>removeRow(row));
 }
}

// Editor toolbars: small icon buttons with tooltips instead of rows of words.
const toolIcons={grip:'<circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/>',left:'<path d="m14 6-6 6 6 6"/>',right:'<path d="m10 6 6 6-6 6"/>',up:'<path d="m6 14 6-6 6 6"/>',down:'<path d="m6 10 6 6 6-6"/>',out:'<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',homeoff:'<path d="M4 11.5 12 5l8 6.5V20H4zM9 13l6 6M15 13l-6 6"/>',eye:'<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.6"/>',eyeoff:'<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><path d="M4 4l16 16"/>',home:'<path d="M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z"/>'};
const toolSvg=(name,cls='')=>'<svg class="'+cls+'" viewBox="0 0 24 24" aria-hidden="true">'+toolIcons[name]+'</svg>';
function iconTool(b,name,label){b.innerHTML=toolSvg(name);b.title=label;if(!b.getAttribute('aria-label'))b.setAttribute('aria-label',label);b.classList.add('editor-icon');b.dataset.tool=name}
function tidyTools(){for(const t of main.querySelectorAll('.edit-card-tools,.edit-row-tools')){const row=t.classList.contains('edit-row-tools');
 for(const b of t.querySelectorAll(':scope>button:not(.editor-icon,.editor-trash)')){const x=b.textContent.trim();
  if(x==='⠿ Move'||x==='⠿ Row')iconTool(b,'grip',row?'Drag to move this row':'Drag to move');else if(x==='←')iconTool(b,'left','Move earlier');else if(x==='→')iconTool(b,'right','Move later');else if(x==='↑')iconTool(b,'up','Move row up');else if(x==='↓')iconTool(b,'down','Move row down');else if(x==='Move to…')iconTool(b,'out','Move to another page…');else if(x==='Remove from Home')iconTool(b,'homeoff','Remove from Home')}
 for(const l of t.querySelectorAll(':scope>label:not(.editor-toggle)')){if(!l.querySelector(':scope>input[type=checkbox]'))continue;
  if(l.classList.contains('editor-pin-control')){l.classList.add('editor-toggle','editor-home-pin');l.title='Show on Home';l.insertAdjacentHTML('beforeend',toolSvg('home'))}
  else{l.classList.add('editor-toggle','editor-eye');l.title='Show or hide';l.insertAdjacentHTML('beforeend',toolSvg('eye','eye-on')+toolSvg('eyeoff','eye-off'))}}
 const w=t.querySelector(':scope>.editor-width-control');if(w)w.title='Width in columns';
 if(!row&&!t.querySelector(':scope>.editor-tools-spacer')){const sp=document.createElement('span');sp.className='editor-tools-spacer';t.append(sp)}
 const trash=t.querySelector(':scope>.editor-trash');if(trash)trash.dataset.tool='trash'}}
// Reorder the original links so keyboard order, corners and live balances stay together.
const defaultWalletOrder=new WeakMap();
let walletDraft=null;
let characterTabDraft=null;
function arrangeCharacterTabs(){
 const nav=main.querySelector('#character .arm-tablist');
 if(!nav?.defaultTabs)return;
 nav.setTabOrder(characterTabDraft??prefs.characterTabOrder);
 let control=nav.parentElement.querySelector(':scope>.arm-reorder');
 if(!control&&editing){
  control=button('',()=>{
   const initial=[...nav.querySelectorAll('button[data-arm-tab]')].map(b=>b.dataset.armTab).filter(id=>nav.defaultTabs.includes(id));
   editDisplayOrder({
    title:'Character menu',hint:'Drag tabs or use the arrows. The first tab appears on the left.',
    initial,defaults:nav.defaultTabs,
    describe(id){
     const tab=[...nav.children].find(b=>b.dataset.armTab===id);
     return {name:id,icon:tab?.querySelector('.arm-tab-icon')?.cloneNode()};
    },
    preview(order){characterTabDraft=order;arrangeCharacterTabs()},
    commit(order){prefs.characterTabOrder=order;save('Reordered Character tabs')}
   });
  },nav.parentElement);
  control.dataset.editorUi='true';control.className='arm-reorder';
  control.innerHTML=toolSvg('grip')+'Reorder tabs';
  nav.before(control);
 }
 if(control)control.hidden=!editing;
}

// Reorder existing nodes. Chapters travel with their guide and keep their state.
let guideDraft=null;
function arrangeGuideGroups(){
 const nav=main.querySelector('#guides .gd-nav-list');
 if(!nav)return;
 function arrange(parent,key,selector){
  const items=[...parent.querySelectorAll(':scope>'+selector)];
  const order=guideDraft&&guideDraft.key===key?guideDraft.order:prefs.guideOrder?.[key];
  const ids=Array.isArray(order)?order:[];
  const rank=n=>{const i=ids.indexOf(n.dataset.guideKey);return i<0?ids.length+Number(n.dataset.guideIndex):i};
  const sorted=[...items].sort((a,b)=>rank(a)-rank(b));
  if(sorted.some((n,i)=>n!==items[i]))for(const item of sorted){
   parent.append(item);
   const child=document.getElementById(item.getAttribute('aria-controls'));
   if(child&&child.parentElement===parent)parent.append(child);
  }
  let control=parent.parentElement.querySelector(':scope>.guide-order');
  if(key!=='groups')control=parent.querySelector(':scope>.guide-order');
  if(items.length<2)return sorted;
  if(!control&&editing){
   control=button('',()=>editGuideList(parent,key,selector),parent);
   control.dataset.editorUi='true';control.className='guide-order';
   control.innerHTML=toolSvg('grip')+(key==='groups'?'Reorder categories':'Reorder guides');
   if(key==='groups')nav.before(control);else parent.querySelector('summary').after(control);
  }
  if(control)control.hidden=!editing;
  return sorted;
 }
 for(const group of arrange(nav,'groups','.gd-group'))arrange(group,group.dataset.guideKey,'.gd-item');
}
function editGuideList(parent,key,selector){
 const items=[...parent.querySelectorAll(':scope>'+selector)];
 const ids=list=>list.map(n=>n.dataset.guideKey);
 const category=key==='groups';
 editDisplayOrder({
  title:category?'Guide categories':'Guide order',hint:'Drag to reorder or use the arrows. The order applies to every season.',
  initial:ids(items),defaults:ids([...items].sort((a,b)=>a.dataset.guideIndex-b.dataset.guideIndex)),
  describe(id){
   const item=items.find(n=>n.dataset.guideKey===id);
   return {name:item.querySelector(category?'summary':'.gd-item-name').textContent};
  },
  preview(order){guideDraft=order?{key,order}:null;arrangeGuideGroups()},
  commit(order){(prefs.guideOrder??={})[key]=order;save('Reordered guides')}
 });
}
// Animate just the selected background. No extra children in tab lists
// (some renderers iterate their buttons or rebuild their whole list).
const tabGroups='.gd-filter,.gd-tabs,.rg-tabs,.rr-tabs,.rr-segments,.tx-kinds,.editor-segment,.cm-tabs,.cm-segments,.cm-history-filters,.cm-options-tabs,.pl-tabs,.app-gmap-seg,.app-map-filter,.map-marker-style-toggle,.app-history-tabs,.news-filter-row,.odyle-options,.at-tracker nav';
const selectedTab=':scope>button:is([aria-pressed=true],[aria-selected=true],[aria-checked=true],.active)';
document.addEventListener('click',event=>{
 const button=event.target.closest?.('button');
 const group=button?.parentElement;
 if(!group?.matches(tabGroups)||group.classList.contains('xc-tabs')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const old=group.querySelector(selectedTab);
 if(!old||old===button)return;
 const from=old.getBoundingClientRect();
 const selector=tabGroups.split(',').find(s=>group.matches(s));
 const index=[...document.querySelectorAll(selector)].indexOf(group);
 requestAnimationFrame(()=>{
  const current=group.isConnected?group:document.querySelectorAll(selector)[index];
  const next=current?.querySelector(selectedTab);
  if(!next||next===old)return;
  const to=next.getBoundingClientRect();
  if(!to.width||!from.width||Math.abs(to.y-from.y)>to.height)return;
  next.animate([{transform:'translateX('+(from.x-to.x)+'px) scaleX('+from.width/to.width+')'},{transform:'none'}],
   {pseudoElement:'::after',duration:210,easing:'cubic-bezier(.22,.75,.22,1)'});
 });
},true);
function arrangeWallet(){
 const row=main.querySelector('#overview .home-wallet');
 if(!row)return;
 const links=[...row.querySelectorAll(':scope>.wallet-link')];
 if(!links.length)return;
 if(!defaultWalletOrder.has(row))defaultWalletOrder.set(row,links.map(n=>n.dataset.currency));
 const defaults=defaultWalletOrder.get(row);
 const order=walletDraft??prefs.walletOrder;
 const ids=Array.isArray(order)?[...new Set([...order,...defaults])]:defaults;
 const sorted=[...links].sort((a,b)=>ids.indexOf(a.dataset.currency)-ids.indexOf(b.dataset.currency));
 if(sorted.some((n,i)=>links[i]!==n))row.append(...sorted);
 const tools=row.querySelector(':scope>.edit-row-tools');
 if(!editing||!tools||tools.querySelector('.wallet-order'))return;
 const control=button('',()=>editWalletOrder(row,defaults),tools);
 control.className='wallet-order';control.setAttribute('aria-label','Reorder currencies');
 control.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 20V4m-4 4 4-4 4 4m6-4v16m-4-4 4 4 4-4"/></svg>Reorder';
 tools.querySelector('.editor-trash')?.before(control);
}
window.XianLayoutEdit.currencies=order=>{if(!editing)return;prefs.walletOrder=order;save('Reordered currencies');arrangeWallet()};
function editWalletOrder(row,defaults){
 const links=new Map([...row.querySelectorAll('.wallet-link')].map(n=>[n.dataset.currency,n]));
 editDisplayOrder({
  title:'Currency order',hint:'Drag to reorder or use the arrows. The first currency appears on the left.',
  initial:[...links.keys()],defaults,
  describe(id){
   const link=links.get(id);
   return {name:link.querySelector('span>span').textContent,icon:link.querySelector('img').cloneNode()};
  },
  preview(order){walletDraft=order;arrangeWallet()},
  commit(order){prefs.walletOrder=order;save('Reordered currencies')}
 });
}
function editAltOrder(){
 const roster=window.XianRoster;
 if(!editing||!roster)return;
 const alts=names=>names.filter(n=>n!==roster.main);
 const defaults=alts(roster.names());
 editDisplayOrder({
  title:'Alt order',hint:'Drag or use the arrows to arrange your alts in Checklist and Character. '+roster.main+' stays first.',
  initial:alts(roster.displayNames()),defaults,
  describe(name){return {name,icon:roster.badge(name)}},
  preview(order){altDraft=order;window.dispatchEvent(new Event('xian-checklist-layout'))},
  commit(order){
   // A partial roster may omit a known alt. Keep its saved slot until it returns.
   const saved=prefs.checklistOrder?.Alts;
   const pending=[...order],known=new Set(order);
   const next=Array.isArray(saved)?saved.map(n=>known.has(n)?pending.shift():n):[];
   (prefs.checklistOrder??={}).Alts=[...next,...pending];
   save('Reordered alts');
  }
 });
}
function editDisplayOrder({title,hint,initial,defaults,describe,preview,commit}){
 const panel=textPanel(title),list=el('div',undefined,'wallet-sort');
 let order=[...initial];
 panel.dialog.hasChanges=()=>JSON.stringify(order)!==JSON.stringify(initial);
 panel.body.append(el('small',hint,'tx-muted'),list);
 let dragId=null;
 function move(from,to){
  if(from<0||to<0||to>=order.length||from===to)return;
  order.splice(to,0,...order.splice(from,1));render();
 }
 function render(){
  list.replaceChildren();
  order.forEach((id,i)=>{
   const {name,icon}=describe(id);
   const item=el('div',undefined,'wallet-choice');item.draggable=true;
   const grip=el('span');grip.innerHTML=toolSvg('grip');
   item.append(grip);
   if(icon){icon.draggable=false;item.append(icon)}
   item.append(el('span',name));
   for(const step of [-1,1]){
    const b=button('',()=>{
     move(i,i+step);
     const controls=list.children[i+step].querySelectorAll('button');
     const preferred=controls[step===1?1:0];(preferred.disabled?controls[step===1?0:1]:preferred).focus();
    },item);
    const label='Move '+name+(step===1?' down':' up');
    b.title=label;b.setAttribute('aria-label',label);
    b.innerHTML=toolSvg(step===1?'down':'up');b.disabled=i+step<0||i+step>=order.length;
   }
   item.ondragstart=e=>{dragId=id;e.dataTransfer.setData('text/plain',id);e.dataTransfer.effectAllowed='move'};
   item.ondragover=e=>{if(dragId&&id!==dragId){e.preventDefault();item.classList.add('drop-here')}};
   item.ondragleave=e=>{if(!item.contains(e.relatedTarget))item.classList.remove('drop-here')};
   item.ondragend=()=>{dragId=null;list.querySelectorAll('.drop-here').forEach(n=>n.classList.remove('drop-here'))};
   item.ondrop=e=>{e.preventDefault();if(dragId)move(order.indexOf(dragId),i);dragId=null};
   list.append(item);
  });
  preview(order);
 }
 panel.actions(()=>{commit([...order]);panel.dialog.close()},()=>{
  order=[...defaults];render();
 },'Default order');
 panel.dialog.addEventListener('close',()=>{preview(null)},{once:true});
 render();panel.dialog.showModal();
}
// Preview uses the regular layout pass so spacing and wrapping are accurate.
let previewing=false,previewMarked=true;
const backToEdit=button('Back to editing',()=>toggle(true),document.body);
backToEdit.className='layout-preview-back';backToEdit.dataset.editorUi='true';backToEdit.hidden=true;
const previewButton=button('',()=>{
 const anchor=document.elementFromPoint(innerWidth*.52,innerHeight*.45)?.closest('[data-edit-key],[data-row-key]');
 previewMarked=markTexts.getAttribute('aria-pressed')==='true';
 toggle(false);previewing=true;backToEdit.hidden=false;
 if(anchor?.isConnected)anchor.scrollIntoView({block:'center',behavior:'instant'});
},historyActions);
previewButton.title='Preview layout';previewButton.setAttribute('aria-label',previewButton.title);
previewButton.innerHTML=toolSvg('eye');
window.addEventListener('keydown',e=>{
 if(previewing&&e.key==='Escape'&&!document.querySelector('dialog[open]')){e.preventDefault();toggle(true)}
});
const oldScan=scan;let scanning=false;
scan=function(){if(scanning)return;scanning=true;try{library57();ensureExtraTexts();applyRemovals();oldScan();restorePlacements();refreshPins();applyRemovals();oldScan();applyRemovals();for(const c of cards()){const tools=c.querySelector(':scope>.edit-card-tools');const pinCheck=tools?.querySelector('.editor-pin-control input');if(pinCheck)pinCheck.checked=prefs.pins.includes(c.dataset.editKey);if(!tools||tools.querySelector('.app-move-to'))continue;const move=button('Move to…',()=>openMove(c),tools);move.classList.add('app-move-to');if(c.closest('#overview')){if(c.dataset.pinSource)button('Remove from Home',()=>{prefs.pins=prefs.pins.filter(id=>id!==c.dataset.pinSource);save('Removed Home widget');scan()},tools)}else{const label=el('label',undefined,'editor-pin-control'),check=el('input');check.type='checkbox';check.checked=prefs.pins.includes(c.dataset.editKey);check.onchange=()=>{if(check.checked)pin(c);else{prefs.pins=prefs.pins.filter(id=>id!==c.dataset.editKey);save('Hide Home widget');scan()}};label.append(check,el('span','Show on Home'));tools.append(label)}}applyTexts();arrangeWallet();arrangeGuideGroups();arrangeCharacterTabs();
 for(const row of main.querySelectorAll('[data-row-key]:not(.app-text-block)'))applyRowGap(row);
 if(editing)for(const tools of main.querySelectorAll('.edit-row-tools'))rowButtons(tools.parentElement,tools);syncTextGaps();renderHidden();tidyTools();for(const c of cards())measureTools(c)}finally{scanning=false}};
window.XianWidgets={releaseRows,refreshPins,register(node,{id,section='overview',title}={}){if(!id||!node?.matches?.('.card'))throw Error('A widget needs a stable ID and a card element.');node.dataset.editKey=id;if(title)node.setAttribute('aria-label',title);document.getElementById(section)?.append(node);scan()},rescan:()=>scan()};
applyMenu();

window.addEventListener('xian-appearance',()=>{
 const next=activeKey();
 if(key===next){mirrorAppearance();return;}
 if(editing||previewing)toggle(false);
 key=next;
 historyKey=logKey();history=readHistory();undoStack=[];redoStack=[];
 restorePrefs(readLayout(key),null,true);
 lastEdit=JSON.stringify(prefs);
});
editLabel();applyBrand();scan();
})();
