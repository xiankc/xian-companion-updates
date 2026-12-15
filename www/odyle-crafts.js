(() => {
  'use strict';
  const materials = [
    {name:'Pure Odyle', icon:'pure-odyle', grade:'epic', perCraft:1, tradeId:610610015, boundId:630610003},
    {name:'Fine Odyle', icon:'fine-odyle', grade:'rare', perCraft:5, tradeId:610610014, boundId:630610002},
    {name:'Odyle', icon:'odyle', grade:'common', perCraft:25, tradeId:610610013, boundId:630610001}
  ];
  const validCount = n => Number.isSafeInteger(n) && n >= 0;
  const validReserve = n => [1,2,3].includes(n);

  function plan(alts, stock, prices, fee, reserve = 1) {
    const weekly = 20 + 4 * alts;
    const rows = materials.map((m,i) => {
      const {trade,bound} = stock[i];
      const need = weekly * m.perCraft;
      const target = need * reserve;
      if (!validCount(trade) || !validCount(bound)) return {need,target};
      const total = trade + bound;
      const tradeNeeded = Math.max(0,target-bound);
      const sell = Math.max(0,trade-tradeNeeded);
      const price = prices[i];
      const gross = sell === 0 ? 0 : Number.isFinite(price) && price > 0 ? sell * price : null;
      return {total,need,target,tradeNeeded,sell,gross,short:Math.max(0,tradeNeeded-trade)};
    });
    const crafts = rows.every(r=>r.total != null) ? Math.min(...rows.map((r,i)=>Math.floor(r.total/materials[i].perCraft))) : null;
    const weeks = crafts == null ? null : Math.floor(crafts/weekly);
    const gross = rows.every(r=>r.gross != null) ? rows.reduce((sum,r)=>sum+r.gross,0) : null;
    return {weekly,crafts,weeks,reserve,rows,gross,net:gross == null ? null : Math.floor(gross*(1-fee))};
  }

  function inventoryStock(reading, mode, material) {
    const bag = reading?.counts;
    const shared = reading?.shared;
    if ((mode !== 'shared' && !bag) || (mode !== 'bag' && !shared)) return {trade:null,bound:null};
    const amount = id => (mode==='shared' ? 0 : bag[id] ?? 0) + (mode==='bag' ? 0 : shared[id] ?? 0);
    return {trade:amount(material.tradeId),bound:amount(material.boundId)};
  }

  function mount({prefs,persist,quote,fee}) {
    const el = id => document.getElementById(id);
    const fmt = n => n == null ? '—' : n.toLocaleString('en-GB');
    const alt=el('odyleAlts'), source=el('odyleStockMode'), reserve=el('odyleReserveWeeks');
    const manual = () => source.value==='manual';
    const bridge=window.chrome?.webview;
    // V1.2 stored a different depot under shared. Its bag counts are still usable.
    if(prefs.bag?.shared && prefs.bag.storageSchema!==2){delete prefs.bag.shared;persist();}
    for (let i=0;i<=12;i++) alt.add(new Option(i===1?'1 alt':i+' alts',String(i)));
    alt.value=String(validCount(prefs.alts) && prefs.alts<=12 ? prefs.alts : 1);
    reserve.value=String(validReserve(prefs.reserveWeeks) ? prefs.reserveWeeks : 1);
    const phone=document.documentElement.hasAttribute('data-mobile-app');
    const linked=()=>document.documentElement.classList.contains('mobile-pc-linked');
    function configureStock(){
      const automatic=!!bridge||phone&&(linked()||!!prefs.bag);
      source.value=automatic ? (['bag','shared','manual'].includes(prefs.mode) ? prefs.mode : 'combined') : 'manual';
      for(const option of source.options) option.disabled=!automatic && option.value!=='manual';
      if(phone)source.hidden=!automatic;
    }
    configureStock();
    const fields = materials.map((m,i) => {
      const card=document.createElement('div');
      card.className='odyle-material odyle-material-'+m.grade;
      card.innerHTML='<div class="odyle-name"><img alt="" src="assets/icons/'+m.icon+'.png" class="quality-'+m.grade+'"><strong>'+m.name+'</strong></div><div class="odyle-stock-count"><b class="odyle-total"></b><small class="odyle-bound" hidden></small></div><small class="odyle-need"></small><div class="odyle-inputs"><label>Tradeable<input type="number" min="0" max="2147483647" step="1" inputmode="numeric"></label><label>Bound<input type="number" min="0" max="2147483647" step="1" inputmode="numeric"></label></div>';
      el('odyleMaterials').append(card);
      const inputs=[...card.querySelectorAll('input')];
      inputs.forEach((input,j)=>{
        const key=j ? 'bound' : 'trade';
        input.setAttribute('aria-label',m.name+' '+key);
        input.value=prefs.stock?.[i] && key in prefs.stock[i] ? prefs.stock[i][key] ?? '' : (j ? 0 : '');
        input.addEventListener('input',()=>{
          prefs.stock ||= {};
          prefs.stock[i] ||= {bound:0};
          prefs.stock[i][key]=input.validity.valid && validCount(input.valueAsNumber) ? input.valueAsNumber : null;
          persist();render();
        });
      });
      const row=el('odyleBreakdown').insertRow();
      const label=document.createElement('th');
      label.scope='row';label.className='odyle-material-'+m.grade;
      label.append(card.querySelector('.odyle-name').cloneNode(true));row.append(label);
      const cells=Array.from({length:6},()=>row.insertCell());
      return {card,inputs,cells};
    });

    function render() {
      const reading=prefs.bag;
      const stock=materials.map((m,i)=>manual()
        ? {trade:fields[i].inputs[0].validity.valid ? fields[i].inputs[0].valueAsNumber : null,bound:fields[i].inputs[1].validity.valid ? fields[i].inputs[1].valueAsNumber : null}
        : inventoryStock(reading,source.value,m));
      const quotes=materials.map(m=>quote(m.grade));
      const prices=quotes.map(q=>q?.price==null ? null : Number(q.price));
      const tax=fee();
      const partial=!manual() && reading?.complete===false;
      const stockText=n=>partial ? (n>0?'≥ '+fmt(n):'—') : fmt(n);
      const p=plan(Number(alt.value),stock,prices,tax,Number(reserve.value));
      const horizon=p.reserve+(p.reserve===1?' week':' weeks');
      fields.forEach(({card,cells},i)=>{
        const row=p.rows[i], m=materials[i];
        card.querySelector('.odyle-total').textContent=stockText(row.total);
        const boundLabel=card.querySelector('.odyle-bound');
        const bound=stock[i].bound;
        boundLabel.hidden=!validCount(bound) || (partial && bound===0);
        boundLabel.textContent=boundLabel.hidden ? '' : stockText(bound)+' bound';
        const split=source.value==='combined' && row.total!=null
          ? stockText((reading.counts[m.tradeId]??0)+(reading.counts[m.boundId]??0))+' in bag · '+stockText((reading.shared[m.tradeId]??0)+(reading.shared[m.boundId]??0))+' in storage'
          : fmt(row.need)+' needed / week';
        card.querySelector('.odyle-need').textContent=split;
        card.querySelector('.odyle-inputs').hidden=!manual();
        if(phone){
          card.classList.toggle('has-pc-stock',!manual());
          card.querySelector('.odyle-total').textContent=stockText(stock[i].trade)+' tradeable';
          if(!manual()){boundLabel.hidden=false;boundLabel.textContent=stockText(bound)+' bound'}
        }
        cells[0].textContent=validCount(stock[i].trade) ? stockText(stock[i].trade) : '—';
        cells[1].textContent=partial && row.tradeNeeded>0 ? '≤ '+fmt(row.tradeNeeded) : fmt(row.tradeNeeded);
        cells[2].textContent=fmt(partial && row.short>0 ? null : row.short);
        cells[3].textContent=stockText(row.sell);
        cells[4].textContent=fmt(prices[i]);
        cells[5].textContent=stockText(row.gross);
        cells[2].classList.toggle('short',!partial && row.short>0);
        cells[3].classList.toggle('for-sale',row.sell>0);
        cells[4].title=quotes[i]?.captured ? 'Bakarma · '+quotes[i].captured : '';
      });
      el('odyleWeekly').textContent=fmt(p.weekly)+' crafts / week · '+fmt(p.weekly*40)+' energy · '+fmt(p.weekly*50000)+' Kinah';
      el('odyleTarget').textContent='Keep for '+horizon;
      const planned=p.reserve*p.weekly;
      let coverage='Awaiting stock';
      if(partial){
        coverage=p.crafts>0 ? 'Materials observed for at least '+fmt(p.crafts)+' crafts' : 'Awaiting more inventory stacks';
      }else if(p.crafts!=null){
        const period=p.reserve===1 ? 'this week' : 'over '+horizon;
        coverage='Materials for '+fmt(Math.min(p.crafts,planned))+' of '+fmt(planned)+' planned crafts '+period;
        if(p.crafts>planned) coverage+=' · '+fmt(p.crafts-planned)+' more possible after that';
      }
      el('odyleWeeks').textContent=coverage;
      el('odyleSaleCoin').hidden=p.net==null || (partial && p.net<=0);
      el('odyleSales').textContent=partial ? (p.net>0 ? '≥ '+fmt(p.net)+' Kinah' : '—') : p.net==null ? (p.weeks==null ? '—' : 'Missing unit price') : fmt(p.net)+' Kinah';
      el('odyleNetLabel').textContent='Estimated sale after '+Math.round(tax*100)+'% tax';
      const captured=[...new Set(quotes.map(q=>q?.captured).filter(Boolean))];
      let priceDate='';
      if(captured.length===1){
        const stamp=captured[0], date=new Date(stamp);
        priceDate=' · '+(Number.isNaN(date.getTime())?stamp:date.toLocaleString());
      }
      el('odyleReserve').textContent='Bakarma · Elyos market'+priceDate+' · Bound stock is reserved for crafting first. Only tradeable surplus is valued.';
      el('odyleStockStatus').textContent=manual() ? 'Manual stock · enter the combined inventory of your planned characters.' :
        partial ? 'Partial inventory · ≥ shows the amount seen so far · '+new Date(reading.at).toLocaleString() :
        p.weeks!=null ? source.selectedOptions[0].text+' · last read '+new Date(reading.at).toLocaleString() :
        phone ? 'Open XIAN on your PC, then pull down to sync your stock.' :
        source.value==='bag' ? 'Waiting for XIAN’s inventory.' : 'Waiting for XIAN’s shared storage reading. Open shared storage in game.';
    }
    alt.onchange=()=>{prefs.alts=Number(alt.value);persist();render();};
    reserve.onchange=()=>{prefs.reserveWeeks=Number(reserve.value);persist();render();};
    source.onchange=()=>{prefs.mode=source.value;persist();render();};
    const validCounts = counts => counts && typeof counts==='object' && !Array.isArray(counts) && Object.values(counts).every(validCount);
    bridge?.addEventListener('message',({data})=>{
      if(!data?.main || !['hidden-cubes','checklist'].includes(data.type))return;
      const bag=data.odyle;
      if(!bag || !Number.isSafeInteger(bag.At) || bag.At<=(prefs.bag?.at??0) || !validCounts(bag.Counts) || !validCounts(bag.SharedCounts))return;
      prefs.bag={at:bag.At,counts:bag.Counts,shared:bag.SharedCounts,storageSchema:2,complete:bag.Complete!==false};persist();render();
    });
    if(phone){
      function receiveStock(){
        const profile=window.XianContent?.profile(),bag=profile?.odyle;
        if(profile&&(profile.epoch||null)!==(prefs.stockEpoch||null)){
          delete prefs.bag;prefs.stockEpoch=profile.epoch||null;persist();
        }
        if(bag&&bag.at>(prefs.bag?.at||0)&&!(prefs.bag?.complete&&!bag.complete)){
          prefs.bag=bag;persist();
        }
        configureStock();render();
      }
      window.addEventListener('xian-private-roster',receiveStock);
      window.addEventListener('DOMContentLoaded',receiveStock,{once:true});
      let paired=linked();
      new MutationObserver(()=>{
        if(paired!==linked()){paired=linked();receiveStock()}
      }).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
      receiveStock();
    }
    window.addEventListener('xian-market-prices',render);
    render();
  }
  globalThis.XianOdyleCrafts={mount,plan,inventoryStock};
})();
