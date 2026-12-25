/* Older dashboard panels have literal XIAN colours. Adapt their chrome once per
   stylesheet, at theme selection, while keeping the original declarations for restore. */
window.XianQuestlogTheme=(()=>{
  const root=document.documentElement;
  const originals=new Map(),scanned=new WeakSet();
  let enabled=false;
  const tokens=/url\((?:[^)"']|"[^"]*"|'[^']*')*\)|"[^"]*"|'[^']*'|#[\da-f]{8}\b|#[\da-f]{6}\b|#[\da-f]{4}\b|#[\da-f]{3}\b|rgba?\([\d., %/]+\)/gi;
  function chromeColour(token){
    let r,g,b,alpha=1;
    if(token[0]==='#'){
      let h=token.slice(1);if(h.length<5)h=[...h].map(v=>v+v).join('');
      [r,g,b]=h.match(/../g).slice(0,3).map(v=>parseInt(v,16));if(h.length===8)alpha=parseInt(h.slice(6),16)/255;
    }else if(/^rgba?\(/i.test(token)){
      const parts=token.slice(token.indexOf('(')+1,-1).trim().split(/[, /]+/);
      if(parts.some(v=>v.includes('%')))return token;
      [r,g,b,alpha=1]=parts.map(Number);
    }else return token;
    // Restrict the conversion to slate, blue and teal interface shades.
    if(!(g>=r&&b>=r&&Math.abs(g-b)<=Math.max(36,(Math.max(g,b)-r)*.85)))return token;
    const high=Math.max(r,g,b),chroma=high-r;
    if(chroma<5)return token;
    let rgb;
    if(high>165&&chroma>65)rgb=high-r>115?[66,153,225]:[123,184,234];
    else{
      const l=.2126*r+.7152*g+.0722*b;
      const n=l<18?13:l<31?18:l<43?24:l<58?31:l<77?43:l<99?55:l<129?79:l<170?157:l<213?194:240;
      rgb=[n,n,n];
    }
    // Keep the original dark RGB triplet as fallback. Eclipse only defines
    // these channels at its root, so a palette switch needs no CSSOM pass.
    const channel=rgb[0]===rgb[1]?'tone-'+rgb[0]:rgb[0]===66?'accent':'link';
    return 'rgba(var(--ec-'+channel+'-rgb,'+rgb.join(',')+'),'+alpha+')';
  }
  function visit(rules){
    for(const rule of rules){
      if(rule.name==='xianQuestlog'||rule.name==='xianLayout'||rule.name?.startsWith('xianEclipse'))continue;
      if(rule.cssRules?.length)visit(rule.cssRules);
      if(!rule.selectorText||!rule.style)continue;
      // Completed materials, price movements and estimated savings carry their own colours.
      if(/\.bp-(?:done|ready|down|up|sales)\b|#bp-resale\b/.test(rule.selectorText))continue;
      // A completed goal or a DPS gain is a status, even when its green
      // falls in the teal range of the legacy colour conversion.
      if(/\.xea-(?:goal|row)\.is-met\b|\.ecp-change\[data-sign\b/.test(rule.selectorText))continue;
      // Category, game rarity, chart series and author-selected colours carry meaning.
      if(/data-(?:grade|tier|quality|genus|rarity)|bp-done|bp-down|bp-sales|afterSales|tracker-palette|dashboard-theme|arm-(?:grade|break|enh|arc-|arcana|marks|quality|score|gain|stigma|metric:nth)|(?:grade|quality|odyle-material)-(?:common|rare|epic|unique|legend|special)|at-(?:player-dot|uncertainty|chips)|rarity-|questlog-theme/i.test(rule.selectorText))continue;
      const style=rule.style,old=style.cssText;
      const next=old.replace(tokens,chromeColour);
      if(next!==old){originals.set(style,[old,next]);style.cssText=next}
    }
  }
  function collect(){
    if(!enabled)return;
    for(const sheet of document.styleSheets){
      if(scanned.has(sheet)||sheet.disabled)continue;
      // User-generated styles and external libraries retain their own contents.
      const owner=sheet.ownerNode;
      if(sheet.href&&new URL(sheet.href).origin!==location.origin||owner?.matches('style[id],style[data-user-style]'))continue;
      try{visit(sheet.cssRules);scanned.add(sheet)}catch{/* A cross-origin or loading sheet may be unreadable. */}
    }
  }
  document.addEventListener('load',e=>{if(e.target.tagName==='LINK')collect()},true);
  document.addEventListener('DOMContentLoaded',collect);
  window.addEventListener('load',collect);
  return {apply(on){
    window.chrome?.webview?.postMessage({action:'app-theme',questlog:on});
    if(on===enabled)return;enabled=on;
    if(on)root.dataset.trackerPalette='graphite';else delete root.dataset.trackerPalette;
    for(const [style,[old,next]] of originals)style.cssText=on?next:old;
    if(on)collect();
  }};
})();

(()=>{
  'use strict';
  const root=document.documentElement,key='xian.dashboardTheme.v1';
  const desktop=window.XianQuestlogTheme;
  // On the desktop Xian Dark is the only theme for now; Blue is listed but switched off.
  const options=desktop ? [['questlog','XIAN Dark']] :
    [['xian','XIAN Blue'],['graphite','Graphite · warm charcoal'],['aurora','Aurora · violet slate']];
  let saved;
  try{saved=localStorage.getItem(key)}catch{}
  function apply(value){
    // The desktop app starts in Xian Dark until the player picks another theme.
    const theme=options.some(([id])=>id===value)?value:desktop?'questlog':'xian';
    root.dataset.dashboardTheme=theme;
    desktop?.apply(theme==='questlog');
    if(desktop)window.dispatchEvent(new Event('xian-banner-theme'));
    delete root.dataset.themePending;
    return theme;
  }
  const theme=apply(saved),host=document.querySelector('.hub-settings-grid');
  if(!host)return;
  const panel=document.createElement('section');panel.className='settings-panel';
  panel.innerHTML='<div class="settings-panel-title"><div><h3>Dashboard theme</h3><p>Choose your colours · game item rarity colours stay unchanged</p></div></div><label for="dashboardTheme">Colour scheme</label><select id="dashboardTheme"></select>';
  host.prepend(panel);
  const select=panel.querySelector('select');
  for(const [id,label] of options)select.add(new Option(label,id));
  if(desktop){const blue=new Option('XIAN Blue · not available yet','xian');blue.disabled=true;select.add(blue)}
  select.value=theme;
  select.addEventListener('change',()=>{const selected=apply(select.value);try{localStorage.setItem(key,selected)}catch{}});
})();