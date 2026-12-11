export const key=s=>String(s??'').normalize('NFKC').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
// Each record holds English canonical identifier; search never changes the stored identifier.
export function rankMatch(item,query){
  const q=key(query);if(!q)return 10;
  const primary=[item.name,item.zh,...(item.aliases??[])].map(key).filter(Boolean);
  const phonetic=[item.py,item.initials,...(item.aliasPy??[])].map(key).filter(Boolean);
  const typ=[item.type,item.typeZh,item.typePy,item.typeInitials].map(key).filter(Boolean);
  if(primary.includes(q))return 0;
  if(phonetic.includes(q))return 1;
  if(primary.some(x=>x.startsWith(q)))return 2;
  if(phonetic.some(x=>x.startsWith(q)))return 3;
  if(primary.some(x=>x.includes(q)))return 4;
  if(phonetic.some(x=>x.includes(q)))return 5;
  if(typ.some(x=>x.includes(q)))return 6;
  return Infinity;
}
export function searchEntries(list,query,limit=60){return list.map((x,i)=>({x,i,r:rankMatch(x,query)})).filter(x=>Number.isFinite(x.r)).sort((a,b)=>a.r-b.r||a.i-b.i).slice(0,limit).map(x=>x.x);}
export function resolveEntry(list,value){const q=key(value);if(!q)return '';const exact=list.filter(x=>[x.name,x.zh,...(x.aliases??[])].some(s=>key(s)===q));if(exact.length===1)return exact[0].name;const matches=list.filter(x=>rankMatch(x,value)===1);if(!exact.length&&matches.length===1)return matches[0].name;throw Error('请从搜索结果中选择：'+value);}
