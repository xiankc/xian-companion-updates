/* Rows preserve their explicit slots, including hidden cards. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.XianDashboardLayout=api})(typeof window==='undefined'?globalThis:window,()=>{
function fit(width,minWidth,items,requested=0,responsive=true,inOrder=false){
 // Six columns only on request, for the picture row of the Checklist.
 const capacity=Math.max(1,Math.min(requested===6?6:5,Math.floor((Math.max(0,width)+16)/(minWidth+16))));
 const wanted=Number.isInteger(requested)&&requested>=1&&requested<=6?requested:0;
 const values=items.map(v=>typeof v==='object'&&v!==null?v:{span:v});
 const units=values.reduce((n,v)=>n+(v.span==='full'?1:Math.max(1,Math.min(5,Number(v.span)||1))),0);
 let columns=wanted?(responsive?Math.min(wanted,capacity):wanted):Math.max(1,Math.min(capacity,units));
 if(responsive&&values.some(v=>Number(v.span)>1)&&capacity<(wanted||units))columns=1;
 const occupied=new Set(),cells=new Array(values.length);
 function available(slot,span){return slot%columns+span<=columns&&Array.from({length:span},(_,i)=>slot+i).every(i=>!occupied.has(i))}
 function place(index,slot){const span=values[index].span==='full'?columns:Math.max(1,Math.min(columns,Number(values[index].span)||1));while(!available(slot,span))slot++;for(let n=0;n<span;n++)occupied.add(slot+n);cells[index]={slot,column:slot%columns+1,row:Math.floor(slot/columns)+1,span};}
 values.forEach((v,i)=>{if((!wanted||columns===wanted)&&Number.isInteger(v.slot)&&v.slot>=0&&v.slot<=500)place(i,v.slot)});
 values.forEach((_,i)=>{if(!cells[i])place(i,inOrder&&i>0?cells[i-1].slot+cells[i-1].span:0)});
 const rows=Math.max(1,...cells.map(c=>c.row));
 const empty=Array.from({length:rows*columns},(_,slot)=>slot).filter(slot=>!occupied.has(slot));
 return{columns,spans:cells.map(c=>c.span*60/columns),cells,empty,rows};
}
// In a stack, "2 cols" opens the other half of that row. A selected
// neighbour is keyed by card ID, so a responsive wrap cannot lose the pairing.
function splitRows(width,items,responsive=true){
 const columns=60; // divisible by every offered count (1 through 5)
 const capacity=Math.max(1,Math.min(5,Math.floor((width+16)/316)));
 const cells=new Array(items.length),holes=[],positions=new Map();
 items.forEach((v,i)=>positions.set(v.id,i));
 const members=new Map();
 items.forEach((item,i)=>{
  const host=positions.get(item.beside);
  if(host===undefined||host===i||items[host].beside||!Number.isInteger(item.place)
      ||item.place<1||item.place>=Math.min(5,Number(items[host].split)||1))return;
  if(!members.has(host))members.set(host,new Map());
  const slots=members.get(host);
  if(!slots.has(item.place))slots.set(item.place,i);
 });
 const joined=new Set([...members.values()].flatMap(m=>[...m.values()]));
 let rows=0;
 items.forEach((v,i)=>{
  if(joined.has(i))return;
  const count=Math.max(1,Math.min(5,Math.floor(Number(v.split)||1)));
  const slots=members.get(i);
  if(responsive&&count>capacity){
   for(const k of [i,...[...(slots||[])].sort((a,b)=>a[0]-b[0]).map(x=>x[1])])
    cells[k]={column:1,row:++rows,span:columns};
   return;
  }
  rows++;
  const span=columns/count;
  for(let place=0;place<count;place++){
   const k=place?slots?.get(place):i;
   const cell={row:rows,column:1+place*span,span,left:place?8:0,right:place<count-1?8:0};
   if(k==null)holes.push({...cell,host:v.id,place});else cells[k]=cell;
  }
 });
 return {columns,cells,rows,empty:[],holes};
}
// Match the row seen on screen after wrapping. Prefer
// the closest centre in the next visible row. Never wrap left or right.
function neighbours(cells){
 const rows=new Map();
 cells.forEach((cell,i)=>{
  if(!cell)return;
  if(!rows.has(cell.row))rows.set(cell.row,[]);
  rows.get(cell.row).push(i);
 });
 const ordered=[...rows.keys()].sort((a,b)=>a-b);
 const result=[];
 for(const [j,key] of ordered.entries()){
  const line=rows.get(key).sort((a,b)=>cells[a].column-cells[b].column);
  line.forEach((i,k)=>{
   const from=cells[i];
   function vertical(other){
    let best,distance=Infinity;
    for(const n of rows.get(other)||[]){
     const to=cells[n],delta=Math.abs(from.column+from.span/2-to.column-to.span/2);
     if(delta<distance){distance=delta;best=n}
    }
    return best;
   }
   result[i]={left:line[k-1],right:line[k+1],up:vertical(ordered[j-1]),down:vertical(ordered[j+1])};
  });
 }
 return result;
}
// Group cards by their stable IDs before fitting the grid. Invalid or absent
// anchors leave a card independent, including while its host is hidden.
function columnGroups(items){
 const index=new Map(items.map((entry,i)=>[entry.id,i])),roots=[],members=new Map();
 items.forEach((v,i)=>{
  const parent=index.get(v.under);
  if(parent==null||parent===i||items[parent].under||items[parent].hidden||v.hidden){roots.push(i);return}
  if(!members.has(parent))members.set(parent,[]);
  members.get(parent).push(i);
 });
 for(const indices of members.values())indices.sort((a,b)=>(items[a].depth||0)-(items[b].depth||0));
 return {roots,members};
}
return{fit,splitRows,neighbours,columnGroups};
});
