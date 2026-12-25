// Players page on the phone. Windows answers "player-lookup?…" in PlayerLookup.cs; the phone asks the
// same public NCSOFT pages itself. A page can only open a result of a search made here.
(()=>{
 'use strict';
 const ROOT='https://aion2.plaync.com/api/character/';
 const validSearch=(term,region,server)=>['eu','nae','naw','as','la'].includes(region)&&/^(?:[12][1-9]\d{2})?$/.test(server)&&/^[\p{L}\p{N}\p{M}_-]{2,32}$/u.test(term);
 // A missing part stays null, so the page can tell "unavailable" from "none".
 function shape(info,worn,at){
  if(!info?.profile||typeof info.profile!=='object')throw Error('Unexpected');
  const profile={...info.profile};delete profile.characterId;
  return {at,profile,stats:info.stat?.statList??null,titles:info.title??null,boards:info.daevanion?.boardList??null,
   gear:worn?.equipment?.equipmentList??null,appearance:worn?.equipment?.skinList??null,companions:worn?.petwing??null,skills:worn?.skill?.skillList??null};
 }
 // "item-5" or "board-31". Only a slot or board of the opened profile, never a free item ID.
 function detailPath(snapshot,key,query){
  const m=/^(board|item)-(\d+)$/.exec(key),board=m?.[1]==='board',n=Number(m?.[2]);
  const row=m&&(board?snapshot.boards:snapshot.gear)?.find(x=>Number(board?x.id:x.slotPos)===n);
  if(!row)throw Error('Unknown');
  return board?'daevanion/detail'+query+'&boardId='+n:'equipment/item'+query+['id','slotPos','enchantLevel','exceedLevel'].map(k=>'&'+k+'='+Number(row[k]||0)).join('');
 }
 function belongs(snapshot,key,data){
  const n=Number(key.split('-')[1]);
  if(key.startsWith('board-'))return Array.isArray(data?.nodeList)&&data.nodeList.some(x=>x.type&&x.type!=='None')&&data.nodeList.every(x=>x.boardId===n);
  return String(data?.id)===String(snapshot.gear?.find(x=>Number(x.slotPos)===n)?.id);
 }
 // read(url) returns JSON and throws an error with the HTTP status. Searches and profiles take turns.
 function create(read,{now=()=>Date.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms)),gap=900}={}){
  const results=new Map(),open=[];let last=null,next=0,paused=0,turn=Promise.resolve(),serial=0;
  const same=(a,b)=>a.name===b.name&&a.serverId===b.serverId&&a.region===b.region&&a.id===b.id;
  const space=async()=>{const wait=next-now();if(wait>0)await sleep(wait);next=now()+gap};
  const inTurn=fn=>{const run=turn.then(fn);turn=run.catch(()=>{});return run};
  const query=p=>'?region='+p.region+'&lang=en-US&serverId='+p.serverId+'&characterId='+encodeURIComponent(p.id);
  async function search(term,region,server){
   const answer=await read('https://api-search.plaync.com/aion2global/search/v2/character?localeInfo=en-US&region='+region+(server?'&serverId='+server:'')+'&keyword='+encodeURIComponent(term)+'&page=1&size=30');
   if(!Array.isArray(answer?.list))throw Error('Unexpected');
   const matches=[],found=new Map();
   for(const row of answer.list.slice(0,30)){
    const name=String(row?.name||'').replace(/<[^>]*>/g,'').replace(/&(amp|lt|gt|quot|#39);/g,(_,k)=>({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"})[k]);
    let id='';try{id=decodeURIComponent(row?.characterId||'')}catch{}
    const serverId=String(row?.serverId??'');
    if(!name||name.length>64||!id.trim()||id.length>256||!/^[1-9]\d{0,6}$/.test(serverId)||row.region!=null&&row.region!==region)continue;
    const player={name,serverId,region,id},key=open.find(o=>same(o.player,player))?.key||'p'+(++serial);
    if(found.has(key))continue;found.set(key,player);
    const pic=row.profileImageUrl;
    matches.push({key,name,server:row.serverName||serverId,serverId,region,level:row.level==null?null:String(row.level),pcId:row.pcId==null?null:String(row.pcId),race:row.race==null?null:String(row.race),
     portrait:typeof pic==='string'&&pic.startsWith('/')?'https://profileimg.plaync.com'+pic:null});
   }
   results.clear();for(const [k,p] of found)results.set(k,p);
   return {matches,total:Math.max(Number(answer.pagination?.total)||0,matches.length),preview:false};
  }
  async function profile(player){
   const info=await read(ROOT+'info'+query(player));let worn=null;
   try{worn=await read(ROOT+'equipment'+query(player))}catch(e){if(e?.status===429)throw e}
   const result=shape(info,worn,new Date(now()).toISOString());
   if(result.profile.characterName!==player.name||String(result.profile.serverId)!==player.serverId)throw Error('Unexpected');
   return {...result,region:player.region};
  }
  function detail(page,key){
   if(page.details.has(key))return page.details.get(key);
   const task=(async()=>{const data=await read(ROOT+detailPath(page.snapshot,key,query(page.player)));if(!belongs(page.snapshot,key,data))throw Error('Unexpected');return data})();
   page.details.set(key,task);task.catch(()=>{if(page.details.get(key)===task)page.details.delete(key)});
   return task;
  }
  return async params=>{
   const key=params.get('key'),part=params.get('detail'),term=(params.get('term')||'').trim(),region=params.get('region')||'',server=params.get('server')||'';
   if(key==null&&!validSearch(term,region,server))return [400];
   if(now()<paused)return [429];
   try{
    if(key!=null&&part!=null){const page=open.find(o=>o.key===key);return page?[200,await detail(page,part)]:[410]}
    return await inTurn(async()=>{
     if(key!=null){
      const page=open.find(o=>o.key===key);
      if(page&&now()-page.at<(params.get('refresh')==='1'?20000:300000))return [200,page.snapshot];
      const player=page?.player||results.get(key);if(!player)return [410];
      await space();
      // A refresh is a new page: details of the old gear are not mixed with it.
      const fresh={key,player,snapshot:await profile(player),at:now(),details:new Map()};
      const i=open.findIndex(o=>o.key===key);if(i>=0)open.splice(i,1);
      open.push(fresh);if(open.length>6)open.shift();
      return [200,fresh.snapshot];
     }
     const wanted=region+'|'+server+'|'+term;
     if(last?.wanted===wanted&&now()<last.until)return [200,last.data];
     await space();const data=await search(term,region,server);last={wanted,data,until:now()+300000};
     return [200,data];
    });
   }catch(e){if(e?.status===429){paused=now()+60000;return [429]}return [503]}
  };
 }
 if(typeof module==='object'&&module.exports){module.exports={create,validSearch,shape,detailPath,belongs};return}
 window.XianPlayerLookup=create;
})();
