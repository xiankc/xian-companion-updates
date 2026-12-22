(()=>{'use strict';
const key='xian-dashboard-editor-v1';let prefs;try{prefs=JSON.parse(localStorage.getItem(key)||'{}')}catch{prefs={}}if(!prefs||typeof prefs!=='object'||Array.isArray(prefs))prefs={};prefs.cards??={};prefs.rows??={};prefs.grids??={};let editing=false,drag=null,serial=0;const main=document.querySelector('main');if(!main)return;
const save=(label='Dashboard preferences')=>{try{rememberEdit(label);localStorage.setItem(key,JSON.stringify(prefs))}catch{status.textContent='Could not save preferences. Free some browser storage and retry.'}};
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
const defaultHeroTitle=[...(document.querySelector('.hero-copy h1')?.childNodes||[])].map(n=>n.nodeName==='BR'?'\n':n.textContent).join('');
const bridge=window.chrome?.webview;const notifyBounds=()=>{const r=main.getBoundingClientRect();bridge?.postMessage({action:'viewport',left:r.left,width:innerWidth});};
const bar=el('div',undefined,'dashboard-editor-bar');bar.dataset.editorUi='true';bar.hidden=true;bar.append(el('strong','Edit dashboard'),el('span','Arrange rows and cards · make it yours.'));
const status=el('span','','editor-status');bar.append(status);document.body.append(bar);
function button(label,action,parent=bar){const b=el('button',label);b.type='button';b.onclick=action;parent.append(b);return b}
const footer=document.querySelector('.desktop-menu-footer');
const pencil='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15z"/></svg>';
const checkIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
function editLabel(){editButton.classList.toggle('editor-save',editing);editButton.innerHTML='<span class="nav-ico">'+(editing?checkIcon:pencil)+'</span><span></span>';editButton.lastElementChild.textContent=editing?'Save':prefs.menu?.labels?.['utility-edit']||'Edit dashboard';editButton.setAttribute('aria-label',editing?'Save dashboard':'Edit dashboard')}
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
button('Logo',()=>branding.open('logo'),customize).classList.add('editor-customize');button('Hero image',()=>branding.open(location.hash==='#character'?'character':'hero'),customize).classList.add('editor-customize');
const finish=el('div',undefined,'editor-finish-actions');bar.append(finish);
button('Reset layout',confirmReset,finish).classList.add('editor-quiet');const saveButton=button('',()=>toggle(false),finish);saveButton.innerHTML=checkIcon+'<span>Save</span>';saveButton.setAttribute('aria-label','Save dashboard');saveButton.classList.add('editor-save');
function confirmReset(){dialog.classList.remove('hero-image-dialog');dialog.replaceChildren(el('h2','Reset dashboard layout?'),el('p','Card and row positions will return to their defaults and hidden cards will reappear. Your images, game data and settings are kept.'));const actions=el('div',undefined,'editor-dialog-actions');dialog.append(actions);button('Cancel',()=>dialog.close(),actions);button('Reset layout',()=>{prefs.checklistOrder={};prefs.cards={};prefs.rows={};prefs.grids={};prefs.placements={};prefs.customRows=[];prefs.pins=[];prefs.deletedWidgets={};prefs.deletedRows={};save('Reset layout');scan();dialog.close()},actions).classList.add('editor-save');dialog.showModal()}
window.XianChecklistLayout={
 signature:()=>JSON.stringify(prefs.checklistOrder||{}),
 order(group,keys){const saved=prefs.checklistOrder?.[group];return [...new Set([...(Array.isArray(saved)?saved:[]),...keys])].filter(k=>keys.includes(k))},
 move(group,keys,id,step){if(!editing||!['Daily','Weekly'].includes(group))return;const i=keys.indexOf(id),j=i+step;if(i<0||j<0||j>=keys.length)return;
  const next=[...keys];[next[i],next[j]]=[next[j],next[i]];(prefs.checklistOrder??={})[group]=next;save('Reordered '+group.toLowerCase()+' checklist');window.dispatchEvent(new Event('xian-checklist-layout'))}
};
function toggle(value=!editing){editing=value;if(!editing)document.documentElement.classList.remove('app-text-editing');if(!editing)save();if(editing){main.style.visibility="";delete document.documentElement.dataset.nativePage;bridge?.postMessage({action:"dashboard"});}document.documentElement.classList.toggle('dashboard-editing',editing);bar.hidden=!editing;editLabel();const settingsEdit=document.getElementById('toggleLayoutEdit');if(settingsEdit)settingsEdit.textContent=editing?'Save':'Edit dashboard';document.getElementById('hubSettingsDialog')?.close();scan();}
document.getElementById('toggleLayoutEdit')?.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();toggle();},true);if(document.getElementById('toggleLayoutEdit'))document.getElementById('toggleLayoutEdit').textContent='Edit dashboard';
const cards=()=>[...main.querySelectorAll('.card,.quick-track-card')].filter(c=>!c.closest('[data-editor-ui]')&&(!c.closest('[data-pin-source]')||c.matches('[data-pin-source]')));
function cardTitle(c){if(c.id==='newsFeed')return 'News';if(c.closest('section')?.id==='notes')return 'Notes';if(c.id==='gatherMapCard')return 'Gathering map';if(c.id==='dailyFarmRecommendation')return 'Best gathering pick';const heading=c.querySelector('h3,h2,.label,.metric-label,.stat-label,small');return (heading?[...heading.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join(' ').trim()||heading.textContent:c.getAttribute('aria-label')||'Card').trim().slice(0,70)}
function gridKey(parent){const peers=[...parent.children].filter(n=>n.matches('.card,.quick-track-card'));return parent.id||parent.dataset.layoutKey||parent.dataset.appRowId||peers.map(n=>n.dataset.editKey).filter(Boolean).sort().join('|')}
function columnPicker(parent){const label=el('label',undefined,'editor-column-control');label.append(el('span','Columns'));const select=el('select');select.setAttribute('aria-label','Columns for '+rowTitle(parent));for(const [v,t]of [['0','Auto'],['1','1'],['2','2'],['3','3'],['4','4'],['5','5']]){const o=el('option',t);o.value=v;select.append(o)}select.onchange=()=>{prefs.grids[gridKey(parent)]={...prefs.grids[gridKey(parent)],columns:Number(select.value)};save();scan()};label.append(select);const wrap=el('label',undefined,'editor-responsive-control'),check=el('input');check.type='checkbox';check.checked=prefs.grids[gridKey(parent)]?.responsive!==false;check.onchange=()=>{const setting=prefs.grids[gridKey(parent)]??={};setting.responsive=check.checked;if(!check.checked&&!setting.columns)setting.columns=Number(parent.dataset.editorColumns)||1;save('Row responsive setting');scan()};wrap.append(check,el('span','Wrap to fit'));label.append(wrap);return label}
function siblingCards(c){return [...c.parentElement.children].filter(n=>n.matches('.card,.quick-track-card')).sort((a,b)=>(prefs.cards[a.dataset.editKey]?.order??(Number(getComputedStyle(a).order)||0))-(prefs.cards[b.dataset.editKey]?.order??(Number(getComputedStyle(b).order)||0)));}
function move(c,d){const peers=siblingCards(c);const from=peers.indexOf(c),to=Math.max(0,Math.min(peers.length-1,from+d));[peers[from],peers[to]]=[peers[to],peers[from]];peers.forEach((e,i)=>{Object.assign(prefs.cards[e.dataset.editKey]??={},{order:i,slot:undefined})});save();scan();}
const paddingOverrides=new WeakMap();
function measureTools(c){const a=c.querySelector(':scope>.edit-card-tools'),b=c.querySelector(':scope>.edit-row-tools');const space=(a?.getBoundingClientRect().height||0)+(b?.getBoundingClientRect().height||0)+(b?24:16);c.style.setProperty('--editor-card-space',space+'px');c.style.setProperty('--editor-row-space',((b?.getBoundingClientRect().height||0)+12)+'px');if(editing){if(!paddingOverrides.has(c))paddingOverrides.set(c,{value:c.style.getPropertyValue('padding-top'),priority:c.style.getPropertyPriority('padding-top')});c.style.setProperty('padding-top',space+'px','important')}else if(paddingOverrides.has(c)){const old=paddingOverrides.get(c);if(old.value)c.style.setProperty('padding-top',old.value,old.priority);else c.style.removeProperty('padding-top');paddingOverrides.delete(c)}}
const toolObserver=new ResizeObserver(entries=>{for(const e of entries){const c=e.target.parentElement;if(c?.matches('.card,.quick-track-card'))measureTools(c)}});
function scan(){
 window.dispatchEvent(new Event('xian-checklist-layout'));
let layoutChanged=false;const list=cards(),seen=new Map(),parents=new Set(),used=new Set(list.map(c=>c.dataset.editKey).filter(Boolean));for(const c of list){let id=c.dataset.editKey;if(!id){const section=c.closest('section')?.id||'home';const base=c.id||c.dataset.layoutItem||section+'-'+cardTitle(c).toLowerCase().replace(/[^a-z0-9]+/g,'-');let n=seen.get(base)||0;while(used.has(base+"-"+n))n++;seen.set(base,n+1);id=c.dataset.editKey=base+'-'+n;}
if(c.matches('.quick-track-card')){if(editing&&c.hasAttribute('href')){c.dataset.editorHref=c.getAttribute('href');c.removeAttribute('href');}else if(!editing&&c.dataset.editorHref){c.setAttribute('href',c.dataset.editorHref);delete c.dataset.editorHref;}}const setting=prefs.cards[id]||{};c.classList.toggle('editor-hidden-card',!!setting.hidden);c.classList.toggle('editor-edit-card',editing);if(setting.hidden)c.style.setProperty('display','none','important');else if(c.dataset.editorHid)c.style.removeProperty('display');c.dataset.editorHid=setting.hidden?'1':'';
if(setting.order!==undefined)c.style.order=String(setting.order);else if(c.id==='gatherMapCard')c.style.order='-1';else c.style.removeProperty('order');parents.add(c.parentElement);
let tools=c.querySelector(':scope>.edit-card-tools');if(!tools){tools=el('div',undefined,'edit-card-tools');tools.dataset.editorUi='true';tools.addEventListener('click',e=>e.stopPropagation());const grip=button('⠿ Move',()=>{},tools);grip.draggable=true;grip.setAttribute('aria-label','Drag '+cardTitle(c));grip.ondragstart=e=>{drag=c;e.dataTransfer.setData('text/plain',id);e.stopPropagation()};grip.ondragend=()=>drag=null;button('←',()=>move(c,-1),tools).setAttribute('aria-label','Move '+cardTitle(c)+' earlier');button('→',()=>move(c,1),tools).setAttribute('aria-label','Move '+cardTitle(c)+' later');const label=el('label');const check=document.createElement('input');check.type='checkbox';check.setAttribute('aria-label','Show '+cardTitle(c));check.onchange=()=>{(prefs.cards[id]??={}).hidden=!check.checked;save();scan()};label.append(check,el('span','Show'));tools.append(label);c.prepend(tools);toolObserver.observe(tools);c.addEventListener('dragover',e=>{if(editing&&drag&&drag.parentElement===c.parentElement)e.preventDefault()});c.addEventListener('drop',e=>{if(!editing||!drag||drag===c||drag.parentElement!==c.parentElement)return;e.preventDefault();const peers=siblingCards(c);const from=peers.indexOf(drag),to=peers.indexOf(c);peers.splice(from,1);peers.splice(to,0,drag);peers.forEach((n,i)=>Object.assign(prefs.cards[n.dataset.editKey]??={},{order:i,slot:undefined}));drag=null;save();scan()});}
if(!tools.querySelector('select')&&!c.parentElement.matches('section')){const label=el('label',undefined,'editor-width-control');label.append(el('span','Width'));const select=el('select');select.setAttribute('aria-label','Width of '+cardTitle(c));for(const [v,t]of [['1','1 col'],['2','2 cols'],['3','3 cols'],['4','4 cols'],['5','5 cols'],['full','Full']]){const o=el('option',t);o.value=v;select.append(o)}select.onchange=()=>{(prefs.cards[id]??={}).span=select.value==='full'?'full':Number(select.value);save();scan()};label.append(select);tools.append(label)}if(tools.querySelector('select'))tools.querySelector('select').value=String(setting.span||1);tools.hidden=!editing;tools.querySelector('input').checked=!setting.hidden;
}
for(const parent of parents){
 const children=[...parent.children].filter(c=>c.matches('.card,.quick-track-card')&&!prefs.deletedWidgets?.[c.dataset.editKey]);if(!children.length||parent.matches('section')||parent.dataset.layoutManual==='true')continue;
 const width=parent.clientWidth;if(!width)continue;
 const minWidth=Number(parent.dataset.minWidth)||(parent.classList.contains('overview-grid')?180:parent.classList.contains('home-world-grid')||parent.classList.contains('desktop-events')?330:parent.classList.contains('overview-quick-trackers')?220:parent.classList.contains('news-feed')?360:270);
 const unreadFirst=parent.dataset.unreadFirst==='true';
 const requested=prefs.grids[gridKey(parent)]?.columns||Number(parent.dataset.defaultColumns)||0,visual=unreadFirst?children:[...children].sort((a,b)=>(Number(getComputedStyle(a).order)||0)-(Number(getComputedStyle(b).order)||0));
 const layout=window.XianDashboardLayout.fit(width,minWidth,visual.map(c=>({span:prefs.cards[c.dataset.editKey]?.span||1,slot:unreadFirst?undefined:prefs.cards[c.dataset.editKey]?.slot})),requested,prefs.grids[gridKey(parent)]?.responsive!==false,unreadFirst);
 const signature=width+'|'+JSON.stringify(layout)+'|'+visual.map(c=>c.dataset.editKey+':'+!!prefs.cards[c.dataset.editKey]?.hidden).join(',');if(parent.dataset.editorLayout!==signature){layoutChanged=true;parent.dataset.editorLayout=signature}parent.dataset.editorColumns=String(layout.columns);parent.dataset.editorGrid='true';
 for(const [property,value]of Object.entries({display:'grid','grid-template-columns':'repeat('+layout.columns+',minmax(0,1fr))','grid-template-areas':'none','align-items':'stretch',gap:'16px'}))parent.style.setProperty(property,value,'important');
 visual.forEach((c,i)=>{const cell=layout.cells[i];for(const p of ['flex','width','grid-area'])c.style.removeProperty(p);c.style.setProperty('grid-column',cell.column+' / span '+cell.span,'important');c.style.setProperty('grid-row',String(cell.row+(editing?1:0)),'important');c.style.setProperty('min-width','0','important');c.style.setProperty('margin','0','important')});
 if(parent.dataset.layoutKey==='checklist-panels' && !editing && layout.columns===2 && visual.length===4
    && visual.every(c=>!Object.keys(prefs.cards[c.dataset.editKey]||{}).length) && !prefs.grids[gridKey(parent)]?.columns){
  const slots={'checklist-daily':[1,'1'],'checklist-weekly':[2,'1 / span 3'],'checklist-entries-keys':[1,'2'],'checklist-character':[1,'3']};
  if(visual.every(c=>slots[c.dataset.editKey]))for(const c of visual){
   const [col,row]=slots[c.dataset.editKey];c.style.setProperty('grid-column',String(col),'important');c.style.setProperty('grid-row',row,'important');c.style.alignSelf='start';
  }
 }
 const placeholderSignature=signature+'|'+editing;if(parent.dataset.placeholderSignature!==placeholderSignature){parent.dataset.placeholderSignature=placeholderSignature;parent.querySelectorAll(':scope>.editor-empty-slot').forEach(n=>n.remove());
 if(editing){const holes=new Set(layout.empty);visual.forEach((c,i)=>{if(prefs.cards[c.dataset.editKey]?.hidden)for(let j=0;j<layout.cells[i].span;j++)holes.add(layout.cells[i].slot+j)});for(const slot of holes){const empty=el('div',undefined,'editor-empty-slot');empty.dataset.editorUi='true';empty.setAttribute('aria-label','Empty column '+(slot%layout.columns+1));empty.append(el('span','Drop a card here'));empty.style.gridColumn=String(slot%layout.columns+1);empty.style.gridRow=String(Math.floor(slot/layout.columns)+2);empty.ondragover=e=>{if(drag&&drag.closest('section')===parent.closest('section')){e.preventDefault();empty.classList.add('editor-drop-active')}};empty.ondragleave=()=>empty.classList.remove('editor-drop-active');empty.ondrop=e=>{if(!drag)return;e.preventDefault();e.stopPropagation();const c=drag;drag=null;moveInto(c,parent,slot)};parent.append(empty)}}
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
function applyBrand(){const compact=!!prefs.collapsed||innerWidth<=760;document.documentElement.classList.toggle('desktop-menu-collapsed',compact);collapse.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(compact?'m9 6 6 6-6 6':'m15 6-6 6 6 6')+'"/></svg>';collapse.setAttribute('aria-expanded',String(!compact));branding.apply();const heroTitle=document.querySelector('.hero-copy h1');if(heroTitle){const title=prefs.heroTitle??defaultHeroTitle;if(heroTitle.textContent!==title)heroTitle.textContent=title;heroTitle.style.whiteSpace='pre-line';for(const [prop,v]of [['font-size',prefs.heroTypography?.size?prefs.heroTypography.size+'px':null],['font-weight',prefs.heroTypography?.weight]]){if(v)heroTitle.style.setProperty(prop,String(v),'important');else heroTitle.style.removeProperty(prop)}heroTitle.hidden=!!prefs.heroTypography?.hidden;}const subtitle=document.querySelector('.hero-copy p');if(subtitle){if(prefs.subtitle!==undefined)subtitle.textContent=prefs.subtitle;subtitle.hidden=!!prefs.hideSubtitle;}requestAnimationFrame(notifyBounds)}
const dialog=document.createElement('dialog');dialog.className='dashboard-customize-dialog';dialog.dataset.editorUi='true';document.body.append(dialog);
const branding=window.XianBranding.create({prefs,save,el,button,dialog});window.XianBrandingLive={get prefs(){return prefs},save,branding};window.addEventListener('armory-edit-banner',()=>branding.open('character'));
// Rows keep their existing containers, listeners and card state.
const rowDefaults=new Map();let rowDrag=null;
function rowTitle(row){if(row.dataset.editorRowTitle)return row.dataset.editorRowTitle;if(row.classList.contains('news-filter-row'))return 'News filters';if(row.classList.contains('desktop-events'))return 'Events & field bosses';if(row.dataset.layoutKey==='app-sync-widgets')return 'Sync widgets';if(row.classList.contains('market-hero-grid'))return 'Map & gathering pick';return ({'energy-cards':'Energy & progress','server-widgets':'Events, bosses & server','quick-trackers':'Tickets & Arcana','gather-pick':'Gathering recommendation'})[row.dataset.layoutItem]||cardTitle(row)}
function rowPeers(row){return [...row.parentElement.children].filter(n=>n.dataset.rowKey)}
function saveRows(parent,rows){prefs.rows[parent.id]=rows.map(n=>n.dataset.rowKey);save();scan()}
function moveRow(row,delta){const rows=rowPeers(row),a=rows.indexOf(row),b=Math.max(0,Math.min(rows.length-1,a+delta));[rows[a],rows[b]]=[rows[b],rows[a]];saveRows(row.parentElement,rows)}
function scanRows(){for(const parent of main.querySelectorAll('section.section,#season-preparation')){
 const rows=[...parent.children].filter(n=>!n.hasAttribute('data-editor-ui')&&(n.matches('.card,[data-layout-item],[data-app-row-id],[data-row-key],.grid,.news-filter-row')||!!n.querySelector(':scope>.card,:scope>.quick-track-card')));if(rows.length<2&&!rows.some(r=>r.matches('[data-app-row-id],[data-row-key]')||!r.matches('.card')&&r.querySelectorAll(':scope>.card,:scope>.quick-track-card').length>1))continue;
 rows.forEach((row,i)=>{row.dataset.rowKey ||= row.dataset.layoutItem||row.id||parent.id+'-'+i});if(!rowDefaults.has(parent.id))rowDefaults.set(parent.id,rows.map(n=>n.dataset.rowKey));
 const order=prefs.rows[parent.id]||rowDefaults.get(parent.id);const sorted=[...rows].sort((a,b)=>{const ai=order.indexOf(a.dataset.rowKey),bi=order.indexOf(b.dataset.rowKey);return (ai<0?1e6:ai)-(bi<0?1e6:bi)});
 if(sorted.some((r,i)=>r!==rows[i])){let anchor=document.createComment('row-order');rows[0].before(anchor);for(const row of sorted){anchor.after(row);anchor=row}for(const n of [...parent.childNodes])if(n.nodeType===8&&n.textContent==='row-order')n.remove()}
 for(const row of rows){const group=!row.matches('.card');row.classList.toggle('editor-row-group',group&&editing);let tools=row.querySelector(':scope>.edit-row-tools');
 if(!tools){tools=el('div',undefined,'edit-row-tools');tools.dataset.editorUi='true';tools.addEventListener('click',e=>e.stopPropagation());const handle=button('⠿ Row',()=>{},tools);handle.draggable=true;handle.setAttribute('aria-label','Drag row '+rowTitle(row));handle.ondragstart=e=>{rowDrag=row;e.stopPropagation();e.dataTransfer.setData('text/plain',row.dataset.rowKey)};handle.ondragend=()=>rowDrag=null;button('↑',()=>moveRow(row,-1),tools).setAttribute('aria-label','Move row '+rowTitle(row)+' up');button('↓',()=>moveRow(row,1),tools).setAttribute('aria-label','Move row '+rowTitle(row)+' down');tools.append(el('span',rowTitle(row)));if(group&&row.querySelector(':scope>.card,:scope>.quick-track-card'))tools.append(columnPicker(row));row.prepend(tools);if(!group)toolObserver.observe(tools);
 row.addEventListener('dragover',e=>{if(editing&&rowDrag&&rowDrag.parentElement===row.parentElement)e.preventDefault()});row.addEventListener('drop',e=>{if(!editing||!rowDrag||rowDrag===row||rowDrag.parentElement!==row.parentElement)return;e.preventDefault();e.stopPropagation();const peers=rowPeers(row),from=peers.indexOf(rowDrag),to=peers.indexOf(row);peers.splice(from,1);peers.splice(to,0,rowDrag);rowDrag=null;saveRows(parent,peers)})}
 tools.hidden=!editing;const picker=tools.querySelector('.editor-column-control select');if(picker)picker.value=String(prefs.grids[gridKey(row)]?.columns||0);
 }
}}

// Shared app customization: existing cards, new widgets, text and menu all use prefs.
prefs.placements??={};prefs.customRows??=[];prefs.pins??=[];prefs.texts??={};prefs.menu??={};
if(prefs.pins.some(id=>typeof id==='string' && id.startsWith('arm-overview-')))document.getElementById('character')?.dispatchEvent(new Event('xian-prepare-home-pins'));
const historyKey='xian-app-edit-history-v1';let history=[];try{const h=JSON.parse(localStorage.getItem(historyKey)||'[]');if(Array.isArray(h))history=h.filter(e=>e&&typeof e.before==='object'&&typeof e.after==='object').slice(-50)}catch{}
let lastEdit=JSON.stringify(prefs),undoStack=[],redoStack=[],restoring=false;
function rememberEdit(label){const after=JSON.stringify(prefs);if(after===lastEdit)return;if(!restoring){const entry={at:new Date().toISOString(),label:typeof label==='string'?label:'Dashboard preferences',before:JSON.parse(lastEdit),after:JSON.parse(after)};history.push(entry);undoStack.push(entry);redoStack=[];while(history.length>50||JSON.stringify(history).length>1800000)history.shift();localStorage.setItem(historyKey,JSON.stringify(history))}lastEdit=after}
function restorePrefs(value,label){for(const k of Object.keys(prefs))delete prefs[k];Object.assign(prefs,structuredClone(value));prefs.cards??={};prefs.rows??={};prefs.grids??={};prefs.placements??={};prefs.customRows??=[];prefs.pins??=[];prefs.texts??={};prefs.menu??={};prefs.textPresets??={};prefs.extraTexts??=[];prefs.deletedWidgets??={};prefs.deletedRows??={};save(label);applyMenu();applyBrand();branding.reload?.();scan()}
function undo(){const e=undoStack.pop();if(!e)return;restoring=true;restorePrefs(e.before);restoring=false;redoStack.push(e)}
function redo(){const e=redoStack.pop();if(!e)return;restoring=true;restorePrefs(e.after);restoring=false;undoStack.push(e)}
function actionIcon(b,shape){const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');icon.classList.add('editor-action-icon');icon.innerHTML='<path d="'+shape+'"/>';b.prepend(icon);return b}
const historyActions=el('div',undefined,'editor-history-actions');bar.querySelector('strong').after(historyActions);
for(const [title,fn,shape]of [['Undo',undo,'M9 5 4 10l5 5M4 10h9a6 6 0 0 1 6 6'],['Redo',redo,'m15 5 5 5-5 5m5-5h-9a6 6 0 0 0-6 6']]){const b=button('',fn,historyActions);b.title=title;b.setAttribute('aria-label',title);b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+shape+'"/></svg>';}
actionIcon(button('Edit texts',()=>{document.documentElement.classList.toggle('app-text-editing');status.textContent=''},customize),'M4 5h16M12 5v15M8 20h8').classList.add('editor-customize');
actionIcon(button('Edit Menu',openMenu,customize),'M8 6h12M8 12h12M8 18h12M4 6h.1M4 12h.1M4 18h.1').classList.add('editor-customize');
actionIcon(button('Add widget',openWidgetPicker,customize),'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM17.5 14v7M14 17.5h7').classList.add('editor-customize');
function dialogStart(title){if(dialog.open)dialog.close();dialog.onclose=null;dialog.classList.remove('hero-image-dialog');dialog.replaceChildren();const header=el('header',undefined,'editor-modal-header');header.append(el('h2',title));const close=button('',()=>dialog.close(),header);close.className='editor-modal-close';close.setAttribute('aria-label','Close '+title);close.innerHTML='<svg viewBox="0 0 16 16"><path d="m4 4 8 8M12 4l-8 8"/></svg>';dialog.append(header)}
function dialogEnd(){const actions=el('div',undefined,'editor-dialog-actions');button('Close',()=>dialog.close(),actions);dialog.append(actions);dialog.showModal();dialog.scrollTop=0}
const menuNav=document.querySelector('.nav'),menuDefaults=[...menuNav.querySelectorAll(':scope>a')],utilityDefaults=[...footer.querySelectorAll(':scope>button')];
function menuId(n){if(n===editButton)return 'utility-edit';if(n.id==='openSettings')return 'utility-settings';return n.hash||(n.id==='app-connection-menu'?'utility-connection':'utility-sync')}
const menuLabel=a=>{if(a===editButton)return null;let label=a.querySelector(':scope>.app-menu-label');if(label)return label;const direct=[...a.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim());if(direct.length){label=el('span',direct.map(n=>n.textContent).join('').trim(),'app-menu-label');direct[0].before(label);direct.forEach(n=>n.remove())}else{label=[...a.children].find(n=>n.tagName==='SPAN'&&!n.classList.contains('nav-ico')&&!n.matches('[id]'));if(label)label.classList.add('app-menu-label')}return label};const menuOriginalLabels=new Map([...menuDefaults,...utilityDefaults].map(a=>[menuId(a),a===editButton?'Edit dashboard':menuLabel(a)?.textContent.trim()||a.title]));
const optionalTools=['utility-sync','utility-connection'];
const bottomPages=()=>new Set((prefs.menu.bottomPages||[]).filter(h=>h!=='#overview'));const navItems=()=>menuDefaults.filter(a=>!bottomPages().has(a.hash));const footItems=()=>[...menuDefaults.filter(a=>bottomPages().has(a.hash)),...utilityDefaults];
function applyMenu(){const groups=[[menuNav,navItems(),prefs.menu.order],[footer,footItems(),prefs.menu.utilityOrder]];for(const [parent,defaults,saved]of groups){const order=[...(saved||defaults.map(menuId))];if(parent===menuNav){for(const id of ['#event-alerts','#desktop-bosses'])if(!order.includes(id)){const after=id==='#event-alerts'?'#event-timers':'#event-alerts';order.splice(Math.max(0,order.indexOf(after)+1),0,id)}}for(const a of [...defaults].sort((a,b)=>(order.indexOf(menuId(a))<0?999:order.indexOf(menuId(a)))-(order.indexOf(menuId(b))<0?999:order.indexOf(menuId(b))))){parent.append(a);a.hidden=a.hash?(a.hash!=='#overview'&&!!prefs.menu.hidden?.includes(a.hash)):(optionalTools.includes(menuId(a))&&!!prefs.menu.hiddenTools?.includes(menuId(a)));const span=menuLabel(a);if(span&&a!==editButton){span.textContent=prefs.menu.labels?.[menuId(a)]??menuOriginalLabels.get(menuId(a));a.setAttribute('aria-label',span.textContent)}}}document.documentElement.dataset.menuDensity=prefs.menu.density==='compact'?'compact':'comfortable';editLabel()}
function openMenu(){dialogStart('Edit Menu');dialog.append(el('p','Rename pages and arrange the two groups. Home, Edit dashboard and Settings stay reachable.'));let from;
const density=el('div',undefined,'app-menu-density');density.append(el('h3','Menu spacing'));const seg=el('div',undefined,'app-menu-density-options');seg.setAttribute('role','group');seg.setAttribute('aria-label','Menu spacing');for(const [v,t]of [['comfortable','Comfortable (default)'],['compact','Compact']]){const b=button(t,()=>{prefs.menu.density=v;save('Menu spacing');applyMenu();paint()},seg);b.dataset.value=v}const paint=()=>{for(const b of seg.children)b.setAttribute('aria-pressed',String((prefs.menu.density==='compact'?'compact':'comfortable')===b.dataset.value))};paint();density.append(seg);dialog.append(density);
for(const [heading,parent,members,field]of [['Pages',menuNav,navItems,'order'],['Bottom group (below the line)',footer,footItems,'utilityOrder']]){const group=el('div',undefined,'app-menu-editor');group.append(el('h3',heading));const list=el('div');group.append(list);dialog.append(group);
const nodes=()=>[...parent.children].filter(n=>members().includes(n));function persist(){prefs.menu[field]=nodes().map(menuId);prefs.menu.hidden=[...menuNav.querySelectorAll('a[hidden]')].map(a=>a.hash);save('Menu order and labels')}
function render(){list.replaceChildren();for(const a of nodes()){const id=menuId(a),item=el('div',undefined,'app-menu-row'),handle=button('⠿',()=>{},item);handle.draggable=true;handle.title='Drag page';handle.ondragstart=()=>from=a;item.ondragover=e=>e.preventDefault();item.ondrop=e=>{e.preventDefault();if(from&&members().includes(from)&&from!==a){const v=nodes(),i=v.indexOf(from),j=v.indexOf(a);v.splice(i,1);v.splice(j,0,from);v.forEach(n=>parent.append(n));persist();render()}};const label=el('input');label.type='text';label.maxLength=50;label.value=prefs.menu.labels?.[id]??menuOriginalLabels.get(id);label.setAttribute('aria-label','Label for '+menuOriginalLabels.get(id));label.oninput=()=>{(prefs.menu.labels??={})[id]=label.value.trim()||menuOriginalLabels.get(id);save('Menu label');applyMenu()};item.append(label);for(const[d,glyph]of [[-1,'↑'],[1,'↓']])button(glyph,()=>{const v=nodes(),i=v.indexOf(a),j=Math.max(0,Math.min(v.length-1,i+d));[v[i],v[j]]=[v[j],v[i]];v.forEach(n=>parent.append(n));persist();render()},item);if(a.hash&&a.hash!=='#overview'){const toBottom=parent===menuNav,move=button('',()=>{const h=new Set(prefs.menu.bottomPages||[]);toBottom?h.add(a.hash):h.delete(a.hash);prefs.menu.bottomPages=[...h];const target=toBottom?footer:menuNav;if(toBottom)target.prepend(a);else target.append(a);prefs.menu.order=[...menuNav.children].filter(n=>navItems().includes(n)).map(menuId);prefs.menu.utilityOrder=[...footer.children].filter(n=>footItems().includes(n)).map(menuId);save('Menu group');applyMenu();openMenu()},item);move.className='app-menu-move';move.title=toBottom?'Move to the bottom group':'Move to Pages';move.setAttribute('aria-label',move.title);move.innerHTML=toBottom?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>'}
if(a.hash||optionalTools.includes(id)){const visibility=el('label',undefined,'editor-check'),check=el('input');check.type='checkbox';check.checked=!a.hidden;check.disabled=a.hash==='#overview';check.onchange=()=>{a.hidden=!check.checked;if(!a.hash){const h=new Set(prefs.menu.hiddenTools||[]);check.checked?h.delete(id):h.add(id);prefs.menu.hiddenTools=[...h]}persist()};visibility.append(check,el('span','Visible'));item.append(visibility)}list.append(item)}}render()}
button('Reset menu',()=>{prefs.menu={};applyMenu();save('Reset menu');openMenu()},dialog).classList.add('editor-quiet');dialogEnd()}
const origins=new Map(),rowRegistry=new Map();let placementBusy=false;
function baseCards(){return cards().filter(c=>!c.matches('[data-pin-source]'))}
function registerRows(){for(const c of cards()){const id=c.dataset.editKey;if(!id)continue;if(!origins.has(id)||!origins.get(id).node.isConnected){const anchor=document.createComment('app-widget-origin');c.before(anchor);origins.set(id,{node:c,anchor,parent:c.parentElement})}const p=c.parentElement;if(!p.matches('section')&&!p.closest('.news-feed')){p.dataset.appRowId ||= p.id||p.dataset.layoutKey||gridKey(p);rowRegistry.set(p.dataset.appRowId,p)}}}
function ensureRows(){for(const spec of prefs.customRows){if(!spec||typeof spec.id!=='string'||!spec.id.startsWith('app-row-'))continue;let row=document.getElementById(spec.id);if(row)continue;const section=document.getElementById(spec.section);if(!section?.matches('main>section'))continue;row=el('div',undefined,'app-widget-row');row.id=spec.id;row.dataset.appRowId=spec.id;row.dataset.layoutKey=spec.id;const anchor=origins.get(spec.anchor)?.node;if(anchor?.parentElement===section)anchor.before(row);else section.append(row);rowRegistry.set(spec.id,row)}}
function restorePlacements(){if(placementBusy)return;placementBusy=true;registerRows();ensureRows();for(const[id,o]of origins){const target=rowRegistry.get(prefs.placements[id]);if(target&&target.closest('section')===(o.node.dataset.appTimer?o.node.closest('section'):o.anchor.parentElement?.closest('section'))){if(o.node.parentElement!==target)target.append(o.node);o.node.dataset.appPlaced='true'}else if(o.node.dataset.appPlaced&&o.anchor.isConnected){if(!o.node.dataset.appTimer||o.node.closest('section')===o.anchor.parentElement?.closest('section'))o.anchor.after(o.node);delete o.node.dataset.appPlaced}}for(const row of main.querySelectorAll('.app-widget-row[id^="app-row-"]'))if(!prefs.customRows.some(r=>r.id===row.id)){row.remove();rowRegistry.delete(row.id)}placementBusy=false}
function newRow(c,anchor){const section=c.closest('section'),id='app-row-'+Date.now().toString(36)+'-'+(++serial);prefs.customRows.push({id,section:section.id,anchor:anchor?.dataset.editKey});ensureRows();return rowRegistry.get(id)}
function moveInto(c,target,slot){const row=target.matches('.card,.quick-track-card')?newRow(c,target):target;if(target.matches('.card,.quick-track-card')){row.append(target);prefs.placements[target.dataset.editKey]=row.id;target.dataset.appPlaced='true'}row.append(c);prefs.placements[c.dataset.editKey]=row.dataset.appRowId;const peers=[...row.children].filter(n=>n.matches('.card,.quick-track-card'));peers.forEach((n,i)=>{(prefs.cards[n.dataset.editKey]??={}).order=i});if(slot!==undefined){const old=prefs.cards[c.dataset.editKey]?.slot;for(const peer of peers)if(peer!==c&&prefs.cards[peer.dataset.editKey]?.slot===slot)(prefs.cards[peer.dataset.editKey]??={}).slot=old;Object.assign(prefs.cards[c.dataset.editKey]??={},{slot,span:1})}else{for(const peer of peers)delete (prefs.cards[peer.dataset.editKey]??={}).slot}save('Moved '+cardTitle(c)+' to another row');scan();window.dispatchEvent(new Event('xian-layout-change'))}
function openMove(c){dialogStart('Move '+cardTitle(c));dialog.append(el('p','Choose another row on this page, or place this card beside a standalone card.'));const section=c.closest('section'),targets=[...rowRegistry.values()].filter(r=>r.isConnected&&r.closest('section')===section&&r!==c.parentElement&&!prefs.deletedRows?.[rowRemovalKey(r)]&&!r.closest('.news-feed'));for(const target of targets)button('Row: '+rowTitle(target),()=>{moveInto(c,target);dialog.close()},dialog);for(const target of baseCards().filter(n=>n!==c&&n.parentElement===section))button('Beside '+cardTitle(target),()=>{moveInto(c,target);dialog.close()},dialog);button('New row',()=>{moveInto(c,newRow(c));dialog.close()},dialog);dialogEnd()}
main.addEventListener('dragover',e=>{if(editing&&drag&&e.target.closest('.card,.quick-track-card')?.closest('section')===drag.closest('section'))e.preventDefault()});
main.addEventListener('drop',e=>{const target=e.target.closest('.card,.quick-track-card');if(!editing||!drag||!target||target===drag||target.parentElement===drag.parentElement||target.closest('section')!==drag.closest('section'))return;e.preventDefault();e.stopImmediatePropagation();const source=drag;drag=null;moveInto(source,target.parentElement.matches('section')?target:target.parentElement)},true);
const pinNodes=new Map(),pinSignatures=new Map(), localPinClicks=new WeakSet(), pinOriginals=new WeakMap();
function widgetControls(source){return source?[...source.querySelectorAll('input,select,textarea,button,a')].filter(n=>!n.closest('[data-editor-ui]')):[]}
function widgetSources(){const feed=document.getElementById('newsFeed');if(feed)feed.dataset.editKey='news-feed-module';return [...baseCards(),...(feed?[feed]:[])]}
function pin(source){if(source.closest('#overview')||origins.get(source.dataset.editKey)?.anchor.parentElement?.closest('section')?.id==='overview')return;if(!prefs.pins.includes(source.dataset.editKey)){prefs.pins.push(source.dataset.editKey);save('Show '+cardTitle(source)+' on Home');scan()}}
function refreshPins(){const home=document.getElementById('overview');for(const id of prefs.pins){const source=widgetSources().find(c=>c.dataset.editKey===id);if(!source)continue;let mirror=pinNodes.get(id);if(!mirror){mirror=el('article',undefined,'card app-pinned-widget');mirror.dataset.pinSource=id;mirror.dataset.editKey='pin-'+id;const section=source.closest('section'),label=el('p',undefined,'app-pin-source');const link=el('a','Open '+(section?.querySelector('h1,h2')?.textContent||section?.id||'page')+' ↗');link.href='#'+section.id;label.append(link);const content=el('div',undefined,'app-pin-content');if(source===window.XianFarmHome?.source){mirror.append(content)}else if(section.id==='character'){label.classList.add('app-character-pin-footer');mirror.append(content,label)}else mirror.append(label,content);mirror.addEventListener('click',event=>{const control=event.target.closest('[data-pin-control]');if(!control||localPinClicks.has(control))return;const original=widgetControls(widgetSources().find(c=>c.dataset.editKey===id))[Number(control.dataset.pinControl)];if(!original)return;if(control.matches('input:not([type=checkbox]):not([type=radio]),textarea,select'))return;event.preventDefault();event.stopImmediatePropagation();original.click();setTimeout(refreshPins,0)},true);mirror.addEventListener('change',event=>{const control=event.target.closest('[data-pin-control]');if(!control||control.matches('[type=checkbox],[type=radio],button,a'))return;const original=widgetControls(widgetSources().find(c=>c.dataset.editKey===id))[Number(control.dataset.pinControl)];if(original){original.value=control.value;original.dispatchEvent(new Event('input',{bubbles:true}));original.dispatchEvent(new Event('change',{bubbles:true}))}});home.append(mirror);pinNodes.set(id,mirror)}
    if(source===window.XianFarmHome?.source){
      const content=mirror.querySelector('.app-pin-content');
      window.XianFarmHome.mount(content);
      const title=source.querySelector('h3')?.textContent, heading=content.querySelector('h3');
      if(title && heading && heading.textContent!==title)heading.textContent=title;
      continue;
    }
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
  }for(const[id,node]of pinNodes)if(!prefs.pins.includes(id)){node.remove();pinNodes.delete(id);pinSignatures.delete(id)}}
function openWidgetPicker(){dialogStart('Add widget to Home');dialog.append(el('p','Live views of existing cards. Their original pages and controls stay available.'));const select=el('select');select.setAttribute('aria-label','Widget to show on Home');for(const c of widgetSources().filter(c=>!c.matches('.news-toolbar,.news-empty')&&!c.closest('#overview')&&origins.get(c.dataset.editKey)?.anchor.parentElement?.closest('section')?.id!=='overview'&&!prefs.pins.includes(c.dataset.editKey))){const o=el('option',c.closest('section').id+' · '+cardTitle(c));o.value=c.dataset.editKey;select.append(o)}dialog.append(select);button('Show on Home',()=>{const c=widgetSources().find(n=>n.dataset.editKey===select.value);if(c)pin(c);dialog.close()},dialog);dialogEnd()}
const textDefaults=new Map();prefs.textPresets??={};prefs.extraTexts??=[];
function textCandidates(){return [...main.querySelectorAll('h1,h2,h3,.stat-label,.clock-label,.clock-note:not([id]),.kicker,.farm-pick-label,.quick-track-card small,.stat-foot:not([id]),.card-title>.hint:not([id]),.section-head p:not([id]),[data-static-label],.app-card-help,.card>p:not([id])')].filter(n=>!n.closest('[data-editor-ui],.news-item,#guides,.gd-modal,[data-pin-source],#character .arm-hero,#character .arm-tile,#character .arm-route,#character .arm-history')&&!n.matches('[data-sync],[data-ticket]')&&!n.querySelector('[id],[data-sync],[data-ticket]')&&!n.id&&(n.dataset.appTextKey||[...n.childNodes].some(c=>c.nodeType===3&&c.textContent.trim())))}
function textCategory(n){if(n.matches('.hero-copy h1'))return 'hero';if(n.matches('.kicker,.section-head p,.app-card-help,.clock-note,.stat-foot'))return 'subtitle';if(n.matches('h1,.section-head h2,.desktop-page-title'))return 'page';if(n.matches('h2,h3'))return 'card';return 'label'}
const categoryNames={hero:'Hero title',page:'Page titles',card:'Card titles',subtitle:'Subtitles & descriptions',label:'Small labels'};
function textContent(n){if(n.matches('.hero-copy h1'))return prefs.heroTitle??defaultHeroTitle;return n.querySelector(':scope>[data-app-text-content]')?.textContent??[...n.childNodes].filter(c=>c.nodeType===3||c.nodeName==='BR').map(c=>c.nodeName==='BR'?'\n':c.textContent).join('').trim()}
function applyTextStyle(n,v){if(v?.size!==undefined)n.style.setProperty('font-size',Math.min(80,Math.max(9,Number(v.size)||14))+'px','important');if(v?.weight!==undefined)n.style.setProperty('font-weight',String(v.weight),'important');n.toggleAttribute('data-app-text-hidden',!!v?.hidden);n.hidden=!!v?.hidden;}
function applyTexts(){
 const candidates=textCandidates(),used=new Set(candidates.map(n=>n.dataset.appTextKey).filter(Boolean));
 for(const n of candidates){if(!n.dataset.appTextKey){if(n.matches('.hero-copy h1'))n.dataset.appTextKey='hero-title';else{const owner=n.closest('[data-edit-key]'),scope=owner?.dataset.editKey||n.closest('section')?.id||'hero',base=scope+'-'+n.tagName+'-'+n.className.replace(/\s+/g,'-');let count=0;while(used.has(base+'-'+count))count++;n.dataset.appTextKey=base+'-'+count;used.add(n.dataset.appTextKey)}}
 const key=n.dataset.appTextKey,isHero=key==='hero-title';
 if(!textDefaults.has(key)){const cs=getComputedStyle(n),anchor=document.createComment('static-text-origin');n.before(anchor);textDefaults.set(key,{node:n,anchor,content:textContent(n),size:n.style.getPropertyValue('font-size'),sizePriority:n.style.getPropertyPriority('font-size'),weight:n.style.getPropertyValue('font-weight'),weightPriority:n.style.getPropertyPriority('font-weight'),fontSize:parseFloat(cs.fontSize),fontWeight:cs.fontWeight,fontFamily:cs.fontFamily,category:textCategory(n)})}
 const d=textDefaults.get(key);d.node=n;const v=isHero?{...prefs.heroTypography,content:prefs.heroTitle}:prefs.texts[key];
 if(!isHero){let body=n.querySelector(':scope>[data-app-text-content]');if(!body){body=el('span');body.dataset.appTextContent='true';const own=[...n.childNodes].filter(c=>c.nodeType===3||c.nodeName==='BR');if(own.length)own[0].before(body);else n.append(body);own.forEach(c=>c.remove())}const content=v?.content??d.content;if(body.textContent!==content)body.textContent=content;body.style.whiteSpace='pre-line';}
 for(const [prop,original,priority]of [['font-size',d.size,d.sizePriority],['font-weight',d.weight,d.weightPriority]]){if(original)n.style.setProperty(prop,original,priority);else n.style.removeProperty(prop)}
 applyTextStyle(n,v);n.toggleAttribute('data-app-text-applied',!!v);
 if(v?.placement==='after-heading'){const heading=n.parentElement?.querySelector(':scope>h1,:scope>h2,:scope>h3');if(heading&&heading!==n&&heading.nextElementSibling!==n)heading.after(n)}else if(d.anchor.isConnected&&n.previousSibling!==d.anchor)d.anchor.after(n);
 }
}
function renderHidden(){
 for(const section of main.querySelectorAll(':scope>section')){let tray=section.querySelector(':scope>.editor-hidden-tray');if(!editing){tray?.remove();continue}const hidden=cards().filter(c=>c.closest('section')===section&&prefs.cards[c.dataset.editKey]?.hidden&&!prefs.deletedWidgets?.[c.dataset.editKey]);const hiddenTexts=[...textDefaults.entries()].filter(([key,d])=>(d.node.closest('section')===section||section.id==='overview'&&d.node.closest('.hero'))&&(key==='hero-title'?prefs.heroTypography?.hidden:prefs.texts[key]?.hidden));if(!hidden.length&&!hiddenTexts.length){tray?.remove();continue}if(!tray){tray=el('aside',undefined,'editor-hidden-tray');tray.dataset.editorUi='true';section.append(tray)}tray.replaceChildren(el('h3','Hidden'),el('p','These items keep their saved position. Restore one whenever you need it.'));for(const c of hidden){const line=el('div');line.append(el('span',cardTitle(c)));button('Show',()=>{(prefs.cards[c.dataset.editKey]??={}).hidden=false;save('Restored '+cardTitle(c));scan()},line);tray.append(line)}for(const[key,d]of hiddenTexts){const line=el('div');line.append(el('span',(prefs.texts[key]?.content??d.content).slice(0,70)||'Hidden text'));button('Show text',()=>{if(key==='hero-title')prefs.heroTypography.hidden=false;else prefs.texts[key].hidden=false;save('Restored text');scan()},line);tray.append(line)}section.append(tray)}
}
function openTextElement(n){
 dialogStart('Edit text');const key=n.dataset.appTextKey,isHero=key==='hero-title',d=textDefaults.get(key),category=d?.category||textCategory(n),current=isHero?prefs.heroTypography||{}:prefs.texts[key]||{},cs=getComputedStyle(n),actualSize=parseFloat(cs.fontSize),actualWeight=cs.fontWeight,originalStyles=n.getAttribute('style'),originalHidden=n.hidden;
 const content=el('textarea');content.value=isHero?prefs.heroTitle??defaultHeroTitle:current.content??d.content;content.maxLength=500;content.setAttribute('aria-label','Text');const textLabel=el('label','Text');textLabel.append(content);
 const size=el('input');size.type='number';size.min=9;size.max=80;size.step='.1';size.value=actualSize;size.setAttribute('aria-label','Font size');const sizeLabel=el('label','Font size (px)');sizeLabel.append(size);
 const weight=el('select');for(const v of [...new Set([300,400,500,600,700,800,850,900,Number(actualWeight)])].sort((a,b)=>a-b)){const o=el('option',String(v));o.value=v;weight.append(o)}weight.value=actualWeight;weight.setAttribute('aria-label','Font weight');const weightLabel=el('label','Font weight');weightLabel.append(weight);
 const hidden=el('input');hidden.type='checkbox';hidden.checked=!!current.hidden;const hideLabel=el('label',undefined,'editor-check');hideLabel.append(hidden,el('span','Hide this text'));
 const preview=el('div',undefined,'editor-text-preview'),previewTitle=el('small','LIVE PREVIEW'),sample=el('div');sample.style.fontFamily=cs.fontFamily;preview.append(previewTitle,sample);
 const styleFields=el('div',undefined,'editor-text-fields');styleFields.append(sizeLabel,weightLabel);dialog.append(textLabel,styleFields,hideLabel,preview);
 const value=()=>({content:content.value,size:Math.min(80,Math.max(9,Number(size.value)||actualSize)),weight:Number(weight.value)||Number(actualWeight),hidden:hidden.checked});
 const body=()=>isHero?n:n.querySelector(':scope>[data-app-text-content]');
 function update(){const v=value();sample.textContent=v.content||'Your text preview';sample.style.fontSize=v.size+'px';sample.style.fontWeight=v.weight;sample.style.opacity=v.hidden?'.4':'1';const b=body();if(b)b.textContent=v.content;applyTextStyle(n,v)}
 for(const field of [content,size,weight,hidden])field.addEventListener('input',update);
 const presetBox=el('details',undefined,'editor-preset-box'),summary=el('summary','Style presets · '+categoryNames[category]);presetBox.append(summary);const preset=prefs.textPresets[category];const presetExample=el('div',categoryNames[category],'editor-preset-preview');presetExample.style.fontFamily=d.fontFamily;presetExample.style.fontSize=(preset?.size??d.fontSize)+'px';presetExample.style.fontWeight=preset?.weight??d.fontWeight;presetBox.append(presetExample);
 const presetActions=el('div',undefined,'editor-preset-actions');button('Use preset',()=>{const p=prefs.textPresets[category]||{size:d.fontSize,weight:d.fontWeight};size.value=p.size;weight.value=p.weight;update()},presetActions);button('Save current style as preset',()=>{const v=value();prefs.textPresets[category]={size:v.size,weight:v.weight};save('Updated '+categoryNames[category]+' preset');presetExample.style.fontSize=v.size+'px';presetExample.style.fontWeight=v.weight},presetActions);
 const all=el('input');all.type='checkbox';const allLabel=el('label',undefined,'editor-check');allLabel.append(all,el('span','Apply this style to all '+categoryNames[category].toLowerCase()));presetBox.append(presetActions,allLabel);dialog.append(presetBox);
 let placement;if(n.matches('.kicker,.section-head p')){const l=el('label','Position');placement=el('select');for(const[v,t]of [['original','Original position'],['after-heading','Under the title']]){const o=el('option',t);o.value=v;placement.append(o)}placement.value=current.placement||'original';l.append(placement);dialog.append(l)}
 let committed=false;function restorePreview(){if(originalStyles===null)n.removeAttribute('style');else n.setAttribute('style',originalStyles);n.hidden=originalHidden;applyBrand();applyTexts()}
 dialog.onclose=()=>{if(!committed)restorePreview()};
 const actions=el('div',undefined,'editor-dialog-actions');const apply=button('',()=>{const v=value();const saved={content:v.content,hidden:v.hidden};if(current.size!==undefined||v.size!==actualSize)saved.size=v.size;if(current.weight!==undefined||String(v.weight)!==actualWeight)saved.weight=v.weight;if(placement)saved.placement=placement.value;
 restorePreview();if(isHero){prefs.heroTitle=saved.content;prefs.heroTypography={size:saved.size,weight:saved.weight,hidden:saved.hidden}}else prefs.texts[key]=saved;
 if(all.checked){prefs.textPresets[category]={size:v.size,weight:v.weight};for(const[k,td]of textDefaults)if(td.category===category){if(k==='hero-title')Object.assign(prefs.heroTypography??={},{size:v.size,weight:v.weight});else Object.assign(prefs.texts[k]??={},{size:v.size,weight:v.weight})}}
 committed=true;save('Text: '+v.content.slice(0,50));applyBrand();scan();dialog.close()},actions);apply.innerHTML=checkIcon+'<span>Apply</span>';apply.classList.add('editor-save');button('Close',()=>dialog.close(),actions);button('Reset text',()=>{restorePreview();if(isHero){delete prefs.heroTitle;delete prefs.heroTypography}else delete prefs.texts[key];committed=true;save('Reset text');applyBrand();scan();dialog.close()},actions).classList.add('editor-quiet');dialog.append(actions);dialog.showModal();update();
}
main.addEventListener('click',e=>{if(!editing||!document.documentElement.classList.contains('app-text-editing'))return;const n=e.target.closest('[data-app-text-key]');if(n){e.preventDefault();e.stopImmediatePropagation();openTextElement(n)}},true);
function ensureExtraTexts(){for(const spec of prefs.extraTexts||[]){if(!spec.id?.startsWith('app-text-')||document.getElementById(spec.id))continue;const section=document.getElementById(spec.section);if(!section?.matches('main>section'))continue;const c=el('article',undefined,'card app-text-block');c.id=spec.id;c.dataset.editKey=spec.id;c.append(el('h2',spec.title||'Text'),el('p',spec.content||''));section.append(c)}for(const c of main.querySelectorAll('.app-text-block'))if(!prefs.extraTexts?.some(s=>s.id===c.id)){origins.get(c.dataset.editKey)?.anchor.remove();origins.delete(c.dataset.editKey);c.remove()}}
actionIcon(button('Add text',()=>{dialogStart('Add text block');const title=el('input');title.type='text';title.placeholder='Title';title.setAttribute('aria-label','New text title');const content=el('textarea');content.placeholder='Description';content.setAttribute('aria-label','New text description');dialog.append(title,content);button('Add text',()=>{const section=[...main.querySelectorAll(':scope>section')].find(s=>getComputedStyle(s).display!=='none');if(!section)return;prefs.extraTexts??=[];prefs.extraTexts.push({id:'app-text-'+Date.now().toString(36),section:section.id,title:title.value||'Text',content:content.value});save('Added text block');scan();dialog.close()},dialog).classList.add('editor-save');dialogEnd()},customize),'M4 5h12M10 5v15M6 20h8M19 13v8M15 17h8').classList.add('editor-customize');

function revertEdit(entry){const next=structuredClone(prefs),plain=v=>v&&typeof v==='object'&&!Array.isArray(v);function change(a,b,target){for(const key of new Set([...Object.keys(a||{}),...Object.keys(b||{})])){if(['__proto__','prototype','constructor'].includes(key)||JSON.stringify(a?.[key])===JSON.stringify(b?.[key]))continue;if(plain(a?.[key])||plain(b?.[key])){if(!plain(target[key]))target[key]={};change(plain(a?.[key])?a[key]:{},plain(b?.[key])?b[key]:{},target[key]);if(!Object.keys(target[key]).length)delete target[key]}else if(a&&Object.hasOwn(a,key))target[key]=structuredClone(a[key]);else delete target[key]}}change(entry.before,entry.after,next);restorePrefs(next,'Reverted '+entry.label)}
// Changelog destinations are app-owned, never parsed from remote release text.
const changeLogPhone=document.documentElement.hasAttribute('data-mobile-app');
const changeLogTopics=[
 ['Genus Insight','Characters',[
  ['Game reading','Start the Windows Companion before signing in to AION 2. Open any of the five account presets on Windows or a paired phone. Check the reading time after a reroll.','character','Genus Insight'],
  ['Roll, Best and MAX','Select a wheel number or a stat to see its ranges by grade. Selecting another closes the previous one. A full board (9/9) can still have room for improvement. MAX marks the best known roll for that effect and slot.','character','Genus Insight'],
  ['Effects and crystals','Insight Info and All Applied Effects now group your stats in a rounded panel below the wheel. Genus Insight and Stats use automatic readings. A dash means no value has been received.','character','Genus Insight']]],
 ['Pets','Collection',[
  ['Pet filters','The tabs no longer cover the reading status or Open the map on Android. Tabs and filters stay in view while scrolling. Filter options and counts are more compact. Reset has a rounded highlight.','pets'],
  ['Level-up alerts','Open Pets after leveling up to see the pets that gained levels since your last visit.','pets'],
  ['All Owned Effects','Review the twelve bonuses from learned pets, grouped by stat. The colors match the genus filters. Farming filters do not affect these totals.','pets',null,'owned']]],
 ['Pantheon','Characters',[
  ['Your board and effects','Inspect all 17 positions, rarity backgrounds and blue bonus percentages. Select an effect to highlight its sources.','character','Pantheon'],
  ['Ranger upgrades','Open Ranger upgrades from its title. Compare green gains and red losses per swap, with percentage changes and unbound Kinah prices. Artworks favor Illusion, Wisdom and Life. Statues favor Freedom, Space and Death. Kaisinel is the Season 2 Colossus target.','character','Pantheon','swaps'],
  ['Planner 1','Compare the plan with your latest game preset. Green shows gains and red shows losses. Missing Bakarma prices are listed separately.','character','Pantheon']]],
 ['Stats and equipment','Characters',[
  ['Upgrade priority','Red marks the roll to replace. Each item lists its own missing targets. Review explains missing data and Keep for now shows strong rolls.','character','Upgrades','rolls'],
  ['Equipment and appearance','Saved sets show just the PvE and PvP tabs. Appearance identifies the NCSOFT skin list and when it was checked.','character','Overview'],
  ['Character menu','After scrolling, switch tabs to see the new section from the top, just below the menu. This also works in Pets and Checklist. Use Edit layout to reorder Character tabs.','character','Overview'],
  ['Arcana skill totals','Blue squares show current skill levels. The reminder below the cards shows how many levels your core Ranger skills can still gain through Skill Mastery.','character','Arcana'],
  ['Skill levels','Learned skills keep their full icon brightness on Overview and Skills. Each level lines up with its bar and arrow.','character','Skills'],
  ['Sub Stats','Expand a group like Combat to see its stats together. The filter keeps your groups open or closed.','character','Stats','substats'],
  ['Stats wheel','White inner icons stay sharp when highlighted. Main values are grouped in a rounded panel. Windows and your paired phone use the same recorded character data.','character','Stats'],
  ['PvE and PvP equipment','Slot 1 is PvE and slot 2 is PvP. Equip the set in game, then use Refresh & save. Check the runes before confirming. Saved gear stays on this device.','character','Overview','equipment'],
  ['Arcana','Scales is the sixth slot. Skill icons and checkmarks show bonuses and the set tiers that meet the card count.','character','Arcana']]],
 ['Home and Checklist','Progress',[
  ['Sync now','PC link checks Season Points, weekly Abyss Points and Genus Insight. A refresh also recovers readings missed by earlier versions.','settings'],
  ['Ticket photos','Home ticket photos stay still when you hover. Only the border and shading change. Your crop and zoom settings are preserved.','overview'],
  ['Abyss and Season Points','Open Odyle Energy or Abyss Points to see both the recovery timer and weekly progress. Close either card to hide both details.','overview'],
  ['Hidden Cube spots','Track Hidden Cube under Gathering to see possible spots on the map, even without a key reading. The Live cubes layer controls detected cubes separately.','map'],
  ['Weekly purchases','Odyle purchases, morphs and Commands keep their confirmed progress until the weekly reset. Personal and server limits stay separate.','checklist'],
  ['Daily Kinah','Check your bound Kinah earned today and your weekly Abyss Points limit.','checklist'],
  ...changeLogPhone?[]:[['Card backgrounds','Hover over a Home card to zoom from the center. Your chosen crop and position stay in place.','overview']]]],
 ['News and guides','Season 2',[
  ['News read status','Open an article, mark it unread or clear your unread list. The next private sync updates matching articles on your paired device.','news'],
  ['Season 2 shortcuts','Open Season 2 on News. Click or tap the shaded area outside the guide to close it.','news'],
  ['Ranger guide','Check the revised skill chains, stigma priorities and Resonance cue, then practice the burst rotation.','guides']]],
 ...changeLogPhone?[]:[['Combat and alerts','Windows',[
  ['Combat Meter','The last attempt stays visible after a wipe or boss reset. New attempts restart the damage counter and timer.','combat-meter'],
  ['Shugo and Hidden Cubes','An open event countdown no longer blocks startup or navigation. Entry timers turn green when open and red for the final 30 seconds. Shugo shows base and bonus keys. Keep Invasion and Rift visible during entry in Event Alerts settings. Cube alerts with missing directions update when your position is known.','settings']]]]
];
// Remember read articles locally. Changing a description or destination makes it new again.
const xcReadKey='xian.changelog.read.v1';
const xcArticles=changeLogTopics.flatMap(([, ,items])=>items);
const xcKey=entry=>JSON.stringify(entry);
const xcPending=new Set();
function xcLoadRead(){
 const recent=new Set(['Arcana skill totals','Hidden Cube spots','Weekly purchases','Equipment and appearance','News read status','Sync now','Abyss and Season Points','Pet filters','Ticket photos','Upgrade priority','Character menu','Skill levels','Sub Stats','Stats wheel','Ranger upgrades','Shugo and Hidden Cubes','Season 2 shortcuts','Effects and crystals','Game reading']);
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
   const label=part==='substats'?'Sub Stats':part==='owned'?'All Owned Effects':part==='swaps'?'Ranger upgrades':part==='equipment'?'Equipment':tab||({news:'News',overview:'Home',checklist:'Checklist',guides:'Ranger guide',pets:'Pets','combat-meter':'Combat Meter',settings:'Settings'})[page];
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
function openChangelog(tab='release'){
 dialogStart('Changelog');changeLogTabs(tab);
 if(tab==='release'){
  changeLogList();
  const earlier=el('details');earlier.append(el('summary','Earlier updates'));const ul=el('ul');for(const t of ['Windows compositor now draws the main app frame; pixel-tested single-pixel popup borders.','Merchant discount and Seen percentages removed; item names have more room.','Skin login ordering supports reselecting characters; reception and rejection status shown in settings.','White aligned merchant text, aligned header controls and clean centered discount labels.','Initial skin collection survives login ticket ordering; later session boundaries still clear ownership.','Smoother window corners and inset rounded close-button hover.','Connection recovery: secondary sockets preserve identity, reordered game data recovers safely and stopped capture retries automatically.','Merchant TEST popup stays visible through game-session changes.','Merchant purchases remove items immediately after server confirmation; packed stock flags fixed.','Merchant supports alts locally; character uploads remain main-only.','Sharp native text, measured discount chips and XIAN blue branding; popup hides when the game cursor disappears.','Black Market: compact draggable native popup with lock, original images, genus colours, ownership and recommendation details.','Complete stock and confirmed-purchase updates go directly to the local popup; unknown ownership remains unknown.','All 1,114 original icons are bundled for 1,118 merchant items and 213 pets. Extras includes a synthetic Test popup and ownership filters.','Clean popup close cross, smooth alpha corners and transparent gaps; grouped cards remain draggable.','Longer alert durations: 1, 2, 5 or 10 minutes; readable selection summary and spaced settings buttons.','Smooth app corner coverage without a hard inner clip.','Matching alert icon frames with padded event artwork; a symmetric one-pixel app outline.','Home bosses sort after community readings; Merchant stays last and event status/countdown stacks align together.','Compact desktop alert cards: no header, smaller portrait, timer below the title and a quiet close cross with an arrow cursor.','Event Alerts sort by next start within each group; warning-time pickers close after a choice, outside click or Escape.','Desktop-only alerts with boss portraits, clearer countdowns and selectable boss/Shugo/Battlefield tests.','Selected event and boss countdowns in the menu, matching Questlog rounding.','Aligned Home timers, distinct smaller reset icons and refined input focus.','White update progress text and a compact rounded hover.','Field Bosses: stable alert switches, styled Asmodian filter and inset sort arrow.','Field Bosses and Event Alerts: continuous one-pixel table borders and boss portraits.','Compact update status beside the connection indicator.','App updates now download from a separate public package channel; source code and personal settings remain private.','Field Bosses: 61 Elyos bosses with community timers, portraits, drops and maps.','Event Alerts: per-item sounds, multiple warning times, volume and detached desktop alerts.','In-app update checks, verified packages, automatic restart and recovery.','Ticket artwork fills the whole card, including after moving cards to custom rows or editing their text size.','Visible one-pixel window outline, double-click title bar to maximize or restore, and drag blank backgrounds.','Changelog and other dialogs open above App connection and return you to that page after closing.','Remove empty rows, extra text and widgets with red trash buttons; live widgets ask for confirmation.','Recover removed items through Undo or the highlighted Deleted items history.','Transparent extra text, clearer editor icons and evenly padded ticket cards with full-cover backgrounds.','Compact hero clocks stay at the bottom with dividers centered in their gaps.'])ul.append(el('li',t));earlier.append(ul);dialog.append(earlier)}else{dialog.append(el('p','Last 50 local edits: text, layout, menu, crop and image versions. Connection secrets and game values are never included.'));if(!history.length)dialog.append(el('p','Your next customization will appear here.'));for(const entry of [...history].reverse().filter(e=>tab!=='removed'||e.label?.startsWith('Removed '))){const row=el('div',undefined,'app-history-entry');if(entry.label?.startsWith('Removed ')){row.classList.add('app-history-removal');row.append(el('b',entry.label.includes('live')?'LIVE WIDGET · RECOVERABLE':'REMOVED · RECOVERABLE','app-history-removal-label'))}row.append(el('strong',entry.label),el('small',new Date(entry.at).toLocaleString()));const changed=[...new Set([...Object.keys(entry.before),...Object.keys(entry.after)])].filter(k=>JSON.stringify(entry.before[k])!==JSON.stringify(entry.after[k]));row.append(el('p','Changed: '+changed.join(', ')));const details=el('details'),summary=el('summary','Before / after');details.append(summary);for(const k of changed){const pre=el('pre',k+'\nBefore: '+JSON.stringify(entry.before[k]??null,null,2)+'\nAfter: '+JSON.stringify(entry.after[k]??null,null,2));details.append(pre)}row.append(details);button(entry.label?.startsWith('Removed ')?'Restore this item':'Revert this edit',()=>{revertEdit(entry);openChangelog(tab)},row);dialog.append(row)}}dialogEnd();keepLogPosition(tab);
}
window.XianOpenChangelog=()=>openChangelog();

const bottom=document.querySelector('.desktop-menu-bottom');if(bottom){const changes=button('◷',()=>openChangelog(),bottom);changes.title='Changelog and my edits';changes.setAttribute('aria-label','Changelog and my edits');changes.className='app-changelog-button'}
xcSaveRead();
xcStartSync().catch(()=>{});
// Soft removal affects the layout only. Original modules and their live values remain.
prefs.deletedWidgets??={};prefs.deletedRows??={};
const trashSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg>';
const rowRemovalKey=row=>(row.closest('section')?.id||'page')+'::'+row.dataset.rowKey;
const isExtraText=c=>c.classList.contains('app-text-block');
function trashButton(parent,label,action){const b=button('',action,parent);b.className='editor-trash';b.title=label;b.setAttribute('aria-label',label);b.innerHTML=trashSvg;return b}
function confirmRemoval(title,important,action){if(!important){action();return}dialogStart('Remove '+title+'?');dialog.append(el('p','This contains live dashboard information. Removing it only removes this view from your layout. Your game data and sync keep working.'),el('p','You can restore it with Undo or Changelog → Deleted items.'));const actions=el('div',undefined,'editor-dialog-actions');button('Keep it',()=>dialog.close(),actions);const remove=button('Remove from layout',()=>{action();dialog.close()},actions);remove.className='editor-danger';dialog.append(actions);dialog.showModal()}
function removeWidget(c){const id=c.dataset.editKey,title=cardTitle(c),important=!isExtraText(c);confirmRemoval(title,important,()=>{prefs.deletedWidgets[id]=true;save('Removed '+(important?'live widget':'extra text')+' · '+title);scan()})}
function removeRow(row){const items=[...row.children].filter(n=>n.matches('.card,.quick-track-card')&&!prefs.deletedWidgets[n.dataset.editKey]);const content=[...row.children].some(n=>!n.hasAttribute('data-editor-ui')&&!n.matches('.card,.quick-track-card'));const important=items.some(c=>!isExtraText(c))||content,title=rowTitle(row);confirmRemoval('row '+title,important,()=>{prefs.deletedRows[rowRemovalKey(row)]=true;save('Removed '+(important?'row with live widgets':'empty or text row')+' · '+title);scan()})}
function applyRemovals(){
 for(const c of cards()){const deleted=!!prefs.deletedWidgets[c.dataset.editKey];c.toggleAttribute('data-editor-deleted',deleted);const tools=c.querySelector(':scope>.edit-card-tools');if(tools&&!tools.querySelector('.editor-trash'))trashButton(tools,'Remove '+cardTitle(c),()=>removeWidget(c))}
 for(const row of main.querySelectorAll('section>[data-row-key]')){const key=rowRemovalKey(row);row.toggleAttribute('data-editor-row-deleted',!!prefs.deletedRows[key]);if(row.matches('.card,.quick-track-card'))continue;const items=[...row.children].filter(n=>n.matches('.card,.quick-track-card')&&!prefs.deletedWidgets[n.dataset.editKey]);const content=[...row.children].some(n=>!n.hasAttribute('data-editor-ui')&&!n.matches('.card,.quick-track-card'));row.classList.toggle('editor-empty-row',!items.length&&!content);const tools=row.querySelector(':scope>.edit-row-tools');if(tools&&!tools.querySelector('.editor-trash'))trashButton(tools,'Remove row '+rowTitle(row),()=>removeRow(row));}
}

const oldScan=scan;let scanning=false;
scan=function(){if(scanning)return;scanning=true;try{ensureExtraTexts();applyRemovals();oldScan();restorePlacements();refreshPins();applyRemovals();oldScan();applyRemovals();for(const c of cards()){const tools=c.querySelector(':scope>.edit-card-tools');const pinCheck=tools?.querySelector('.editor-pin-control input');if(pinCheck)pinCheck.checked=prefs.pins.includes(c.dataset.editKey);if(!tools||tools.querySelector('.app-move-to'))continue;const move=button('Move to…',()=>openMove(c),tools);move.classList.add('app-move-to');if(c.closest('#overview')){if(c.dataset.pinSource)button('Remove from Home',()=>{prefs.pins=prefs.pins.filter(id=>id!==c.dataset.pinSource);save('Removed Home widget');scan()},tools)}else{const label=el('label',undefined,'editor-pin-control'),check=el('input');check.type='checkbox';check.checked=prefs.pins.includes(c.dataset.editKey);check.onchange=()=>{if(check.checked)pin(c);else{prefs.pins=prefs.pins.filter(id=>id!==c.dataset.editKey);save('Hide Home widget');scan()}};label.append(check,el('span','Show on Home'));tools.append(label)}}applyTexts();renderHidden();for(const c of cards())measureTools(c)}finally{scanning=false}};
let pinPending;new MutationObserver(records=>{if(!prefs.pins.length||records.every(r=>r.target.parentElement?.closest('[data-pin-source],[data-editor-ui]')))return;clearTimeout(pinPending);pinPending=setTimeout(refreshPins,300)}).observe(main,{subtree:true,childList:true,characterData:true});
window.XianWidgets={register(node,{id,section='overview',title}={}){if(!id||!node?.matches?.('.card'))throw Error('A widget needs a stable ID and a card element.');node.dataset.editKey=id;if(title)node.setAttribute('aria-label',title);document.getElementById(section)?.append(node);scan()},rescan:()=>scan()};
applyMenu();


editLabel();applyBrand();scan();
})();
