/* Compact settings, retaining the existing controls and their change handlers. */
(()=>{'use strict';
 const grid=document.querySelector('.hub-settings-grid');if(!grid)return;
 const arrow=()=>{const holder=document.createElement('span');holder.className='settings-chevron';holder.setAttribute('aria-hidden','true');holder.innerHTML='<svg viewBox="0 0 16 16"><path d="m4 6 4 4 4-4"/></svg>';return holder};
 const close=document.getElementById('closeHubSettings');if(close)close.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
 const paths={theme:'M12 3a9 9 0 1 0 0 18h2a2 2 0 0 0 0-4h-1a2 2 0 0 1 0-4h3a5 5 0 0 0 0-10z',atmosphere:'M3 8c5-7 9 7 18 0M3 16c5-7 9 7 18 0',layout:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',backup:'M12 3v12m-4-4 4 4 4-4M4 15v6h16v-6',alerts:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 10h18c0-3-3-3-3-10M10 22h4'};
 for(const panel of [...grid.children]){
  const title=panel.querySelector('.settings-panel-title');if(!title)continue;
  const text=title.querySelector('h3')?.textContent||'';const kind=/theme/i.test(text)?'theme':/atmosphere/i.test(text)?'atmosphere':/arrange/i.test(text)?'layout':/import/i.test(text)?'backup':'alerts';panel.dataset.settingsKind=kind;
  let icon=title.querySelector('.settings-panel-icon');if(!icon){icon=document.createElement('span');title.prepend(icon)}icon.className='settings-panel-icon';icon.setAttribute('aria-hidden','true');icon.innerHTML='<svg viewBox="0 0 24 24"><path d="'+paths[kind]+'"/></svg>';
  if(kind==='theme'){const select=panel.querySelector('select'),label=panel.querySelector('label');if(select&&label){const field=document.createElement('div');field.className='theme-selection';field.append(label,select);panel.append(field)}}
  if(kind==='layout'){const help=panel.querySelector('.settings-help');if(help)help.textContent='Move whole rows or individual cards, hide blocks and customize your images. Finish with Save.'}
  if(kind==='alerts'||kind==='atmosphere'){
   const details=document.createElement('details');details.className='settings-disclosure-inner';panel.classList.add('settings-disclosure');const summary=document.createElement('summary');summary.className='settings-panel-title';summary.append(...title.childNodes,arrow());details.append(summary);const body=document.createElement('div');body.className='settings-disclosure-body';for(const child of [...panel.childNodes])if(child!==title)body.append(child);details.append(body);panel.replaceChildren(details);
  }
 }
 const order=['theme','atmosphere','alerts','layout','backup'];[...grid.children].sort((a,b)=>order.indexOf(a.dataset.settingsKind)-order.indexOf(b.dataset.settingsKind)).forEach(p=>grid.append(p));
 const host=document.getElementById('alertPerItemSettings');
 function tidyRows(){if(!host)return;for(const row of host.querySelectorAll(':scope>.alert-setting-row')){
  const name=row.querySelector(':scope>b');if(!name)continue;const details=document.createElement('details');details.className='alert-setting-disclosure';const summary=document.createElement('summary');summary.append(name,arrow());details.append(summary);const body=document.createElement('div');body.className='alert-setting-fields';body.append(...row.children);details.append(body);row.replaceWith(details);
 }}
 if(host){new MutationObserver(tidyRows).observe(host,{childList:true});tidyRows()}
})();
