/* Rows preserve their explicit slots, including hidden cards. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.XianDashboardLayout=api})(typeof window==='undefined'?globalThis:window,()=>{
function fit(width,minWidth,items,requested=0,responsive=true,inOrder=false){
 const capacity=Math.max(1,Math.min(5,Math.floor((Math.max(0,width)+16)/(minWidth+16))));
 const wanted=Number.isInteger(requested)&&requested>=1&&requested<=5?requested:0;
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
}return{fit};
});
