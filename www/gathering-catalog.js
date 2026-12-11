(function(root){
 function merge(catalog,quotes){
  const rows=new Map();
  for(const item of catalog){rows.set(item.name.toLowerCase(),{name:item.name,family:item.family,grade:item.grade,image:item.image,price:null,listings:0,captured:'No current market quote'});}
  for(const item of quotes){
   const key=item.name.toLowerCase(),known=rows.get(key);
   rows.set(key,{...known,...item,image:known?.image||item.image});
  }
  return [...rows.values()];
 }
 const api={merge};root.XianGatheringCatalog=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis==='object'?globalThis:this);
