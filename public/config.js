export const S=['hp','atk','def','spa','spd','spe'];
export const SHORT=['H','A','B','C','D','S'];
export const NATURES={Hardy:[],Lonely:['atk','def'],Brave:['atk','spe'],Adamant:['atk','spa'],Naughty:['atk','spd'],Bold:['def','atk'],Docile:[],Relaxed:['def','spe'],Impish:['def','spa'],Lax:['def','spd'],Timid:['spe','atk'],Hasty:['spe','def'],Serious:[],Jolly:['spe','spa'],Naive:['spe','spd'],Modest:['spa','atk'],Mild:['spa','def'],Quiet:['spa','spe'],Bashful:[],Rash:['spa','spd'],Calm:['spd','atk'],Gentle:['spd','def'],Sassy:['spd','spe'],Careful:['spd','spa'],Quirky:[]};
export const NAMES={hp:'HP',atk:'攻击',def:'防御',spa:'特攻',spd:'特防',spe:'速度'};
export function natureEffects(n){return NATURES[n]??[];}
export function pointTotal(sp){const total=S.reduce((a,k)=>a+Number(sp[k]||0),0);return {total,delta:total-66,text:`${total}/66 (${total>66?'+':''}${total-66})`};}
export function statValues(base,sp,nature,boosts={}){const [up,down]=natureEffects(nature);return Object.fromEntries(S.map(k=>{if(!base||base[k]==null)return [k,null];const v=k==='hp'?(base.hp===1?1:base.hp+75+(sp.hp||0)):Math.floor((base[k]+20+(sp[k]||0))*(k===up?1.1:k===down?0.9:1)+1e-8);const b=Number(boosts[k]||0);return [k,{raw:v,value:k==='hp'?v:Math.floor(v*(b>=0?(2+b)/2:2/(2-b)))}];}));}
export function matchingSpreads(row,nature){if(!row)return [];return (row.jointSpreads??row.spreads??[]).filter(x=>x.nature?.toLowerCase()===nature?.toLowerCase()).map(x=>({...x,paired:true})).sort((a,b)=>b.rate-a.rate);}
export const variableMoves={'Last Respects':{label:'己方倒下次数',max:100,base:50,step:50},'Rage Fist':{label:'受到攻击次数',max:6,base:50,step:50}};
export function movePower(move,n){const x=variableMoves[move];if(!x)return undefined;n=Number(n);if(!Number.isInteger(n)||n<0||n>x.max)throw Error('招式威力条件超出范围');return x.multiply?x.base*2**n:x.base+x.step*n;}
export function spriteSlugs(name){const slug=String(name??'').toLowerCase().replace(/[^a-z0-9-]/g,'');let fixed=slug.replace(/-mega-([xyz])$/,'-mega$1').replace(/-(curly|droopy|stretchy)-mega$/,'-$1mega').replace(/-paldea-(aqua|blaze|combat)$/,'-paldea$1').replace(/-low-key$/,'-lowkey');if(fixed==='meowstic-m-mega')fixed='meowstic-mega';if(fixed==='meowstic-f-mega')fixed='meowstic-fmega';return [...new Set([fixed,slug])];}
export function spriteUrls(name){const slugs=spriteSlugs(name);return ['gen5','dex','ani'].flatMap(dir=>slugs.map(s=>`https://play.pokemonshowdown.com/sprites/${dir}/${s}.${dir==='ani'?'gif':'png'}`)).concat([...slugs].reverse().map(s=>`https://raw.githubusercontent.com/KevinToodlepoot/pokemon-champions-sprites/main/sprites/${s}.png`));}
const dexId=s=>String(s??'').toLowerCase().replace(/[^a-z0-9]/g,'');
export function selectedForm(p,dex){if(!p)return '';const g=dex.pokemon?.find(x=>dexId(x.name)===dexId(p.name));const name=g?.name??p.name;if(p.mega!==false&&p.item){const map=Object.entries(dex.megaStones??{}).find(([item])=>dexId(item)===dexId(p.item))?.[1];const form=Object.entries(map??{}).find(([base])=>dexId(base)===dexId(name))?.[1];const species=dex.pokemon?.find(x=>dexId(x.name)===dexId(form));if(form&&species)return species.name;}return name;}
export function resolvedAbility(p,dex){if(!p)return '';const name=selectedForm(p,dex),species=dex.pokemon?.find(x=>dexId(x.name)===dexId(name));return (lockedStone(name,dex)?species?.ability:undefined)||p.ability||species?.ability||'';}
export function normalizeAttacker(p,dex){const name=selectedForm(p,dex),stone=lockedStone(name,dex);return {...p,name,item:stone||p.item||'',mega:false,ability:resolvedAbility(p,dex)};}
// Defender changes live in a single attacker selection, not persistent storage.
export function switchAttacker(state,next){return state.selected!==next?{selected:next,overrides:{}}:state;}
export function customPower(raw){if(raw===undefined||raw===null||raw==='')return undefined;const n=Number(raw);if(!Number.isInteger(n)||n<1||n>5050)throw Error('自定义基础威力须为1–5050整数');return n;}
// Each form receives its own target ID. Source rank is retained separately.
export function megaChoices(name,dex){return Object.entries(dex.megaStones??{}).flatMap(([item,map])=>Object.entries(map).filter(([base,form])=>base===name&&dex.pokemon?.some(x=>x.name===form)).map(([,form])=>({item,form})));}
export function lockedStone(name,dex){for(const [item,map] of Object.entries(dex.megaStones??{}))if(Object.values(map).some(form=>dexId(form)===dexId(name)))return item;return '';}
export function expandTargets(rows,dex){const output=[];for(const row of rows){const choices=megaChoices(row.name,dex);const rates=new Map(row.items??[]);const known=choices;const sum=known.reduce((a,x)=>a+Number(rates.get(x.item)??0),0);const exactStone=lockedStone(row.name,dex);const ordinary=(row.items??[]).find(([item])=>!choices.some(x=>x.item===item))?.[0]??(choices.some(x=>x.item===row.default.item)?'':row.default.item);const add=(name,item,mega)=>{const species=dex.pokemon.find(x=>x.name===name);output.push({...row,sourceRank:row.rank,rank:output.length+1,name,baseName:row.name,default:{...row.default,name,item,mega:false,ability:mega?(species?.ability??''):row.default.ability},lockedItem:mega?item:''});};if(exactStone)add(row.name,exactStone,true);else if(sum<=99||!known.length)add(row.name,ordinary,false);for(const x of known)add(x.form,x.item,true);}return output;}
export function orderOptions(list,usage=[]){const rates=new Map(usage.map(([n,v],i)=>[String(n).toLowerCase(),{rate:v==null?undefined:Number(v),index:i}]));return [...list].map(x=>({...x,usage:rates.get(x.name.toLowerCase())?.rate,usageOrder:rates.get(x.name.toLowerCase())?.index??Infinity})).sort((a,b)=>(b.usage??-1)-(a.usage??-1)||a.usageOrder-b.usageOrder||0);}

// Usage rows contain legal moves observed in the selected regulation; snapshot defaults fill gaps.
export function popularMoves(row,dex){if(row?.customTarget)return [...(row.default?.moves??[])];const available=new Map((dex.moves??[]).map(x=>[x.name.toLowerCase(),x.name]));const ranked=[...(row?.moves??[])].sort((a,b)=>Number(b[1]??-1)-Number(a[1]??-1)).map(x=>x[0]);return [...new Set([...ranked,...(row?.default?.moves??[])].map(x=>available.get(String(x).toLowerCase())).filter(Boolean))].slice(0,4);}
export function reverseSettings(shared,side={}){return {weather:shared.weather,terrain:shared.terrain,...Object.fromEntries(Object.entries(shared).filter(([k])=>/^is(?:Aura|Fairy|Dark|Beads|Sword|Tablets|Vessel)/.test(k))),crit:shared.crit,spread:shared.spread,helping:!!side.helping,friendGuard:!!side.friendGuard,reflect:!!side.reflect,screen:!!side.screen};}

// Intrinsic field-dependent move power, before STAB, weather/terrain damage multipliers,
// Helping Hand and other damage modifiers. Mirrors the pinned Champions engine.
export function grounded(p){return !!p&&(p.item==='Iron Ball'||(!p.types?.includes('Flying')&&!['Levitate','Eelevate'].includes(p.ability)&&!(p.item==='Air Balloon'&&p.ability!=='Klutz')));}
export function fieldMove(move,attacker={},defender=null,field={},basePower=move?.basePower??0){
 const name=move?.name,type=move?.type,weather=[attacker.ability,defender?.ability].some(a=>['Air Lock','Cloud Nine'].includes(a))?'':field.weather,terrain=field.terrain;
 let effectiveType=type,multiplier=1,conditional=false;
 if(name==='Weather Ball'){
  effectiveType=attacker.ability==='Mega Sol'?'Fire':({Sun:'Fire','Harsh Sunshine':'Fire',Rain:'Water','Heavy Rain':'Water',Sand:'Rock',Snow:'Ice',Hail:'Ice'})[weather]??'Normal';
  if(weather||attacker.ability==='Mega Sol')multiplier=2;
 }else if(name==='Terrain Pulse'&&grounded(attacker)&&terrain){effectiveType=({Electric:'Electric',Grassy:'Grass',Psychic:'Psychic',Misty:'Fairy'})[terrain]??type;multiplier=2;}
 else if(name==='Expanding Force'&&grounded(attacker)&&terrain==='Psychic')multiplier=1.5;
 else if(name==='Misty Explosion'&&grounded(attacker)&&terrain==='Misty')multiplier=1.5;
 else if(name==='Rising Voltage'&&terrain==='Electric'){conditional=!defender;if(grounded(defender))multiplier=2;}
 else if(['Solar Beam','Solar Blade'].includes(name)&&['Rain','Heavy Rain','Sand','Hail','Snow'].includes(weather)&&attacker.ability!=='Mega Sol')multiplier=.5;
 return {type:effectiveType,bp:basePower*multiplier,multiplier,conditional};
}
// A number of fixed/variable-damage attacks use zero as the dex power sentinel.
const nonstandardDamage=new Set(['seismictoss','nightshade','superfang','naturesmadness','ruination','finalgambit','endeavor','counter','mirrorcoat','metalburst','comeuppance','bide','psywave','dragonrage','sonicboom','fissure','guillotine','horndrill','sheercold','grassknot','lowkick','heavyslam','heatcrash','electroball','gyroball','flail','reversal','crushgrip','wringout','return','frustration','present','magnitude','naturalgift','fling','beatup','trumpcard','punishment','spitup','storedpower','powertrip','lastrespects','ragefist','hardpress','tripleaxel','triplekick','water spout','eruption','heat crash','dragonenergy','weatherball','terrainpulse'].map(dexId));
export function isDamagingMove(move){if(!move||dexId(move.name)==='auroraveil')return false;const category=dexId(move.category);if(category==='status'||!['physical','special'].includes(category))return false;return Number(move.basePower)>0||nonstandardDamage.has(dexId(move.name))||typeof move.damage==='number'||move.damage==='level';}
export function damagingIndices(moves,dex){return (moves??[]).map((m,i)=>({i,md:dex.moves?.find(x=>dexId(x.name)===dexId(m))})).filter(x=>isDamagingMove(x.md)).map(x=>x.i);}
export function attackStatText(p,move){if(!p||!move)return '';if(move.name==='Foul Play')return '对手 Atk';const stat=move.name==='Body Press'?'def':move.category==='Special'?'spa':'atk';const [up,down]=natureEffects(p.nature);const stage=Number(p.boosts?.[stat]??p[stat+'Boost']??0);return `${stage?`${stage>0?'+':''}${stage} `:''}${p.sp?.[stat]??0}${stat===up?'+':stat===down?'−':''} ${{atk:'Atk',spa:'SpA',def:'Def'}[stat]}`;}
// Packed team headers provide the roster without importing or changing the active team.
export function packedRoster(packed,dex){const normalize=s=>String(s??'').toLowerCase().replace(/[^a-z0-9]/g,'');return String(packed??'').split(']').filter(Boolean).slice(0,6).map(entry=>{const [nick,species,item]=entry.split('|');const name=dex.pokemon?.find(x=>normalize(x.name)===normalize(species||nick))?.name||(species||nick);const held=dex.items?.find(x=>normalize(x.name)===normalize(item))?.name??'';return selectedForm({name,item:held,mega:true},dex);}).filter(Boolean);}

// Extra targets are explicit forms, independent of the Top 50 expansion.
// Match usage by canonical species/form. For historical fallback, prefer exact
// form data over base-form data; never substitute a different Mega form.
export function customTargetRow(name,catalog,dex,joint={}){
 const species=dex.pokemon?.find(x=>dexId(x.name)===dexId(name));if(!species)throw Error('未知宝可梦');name=species.name;
 const stone=lockedStone(name,dex),base=stone?Object.entries(dex.megaStones[stone]??{}).find(([,form])=>dexId(form)===dexId(name))?.[0]:undefined;
 const exact=(catalog??[]).find(r=>dexId(r.name)===dexId(name)),source=exact??(base?(catalog??[]).find(r=>dexId(r.name)===dexId(base)):undefined);
 const key=dexId(name),historical=joint.usage?.[key]??{},spreads=joint.entries?.[key]??[];
 const canonical=(kind,value)=>value?(Array.isArray(dex[kind])?dex[kind].find(x=>dexId(x.name)===dexId(value))?.name:String(value)):undefined;
 const ranked=(kind,rows)=>[...(rows??[])].sort((a,b)=>Number(b[1])-Number(a[1])).map(([v,r])=>[canonical(kind,v),r]).filter(([v])=>v);
 const histNatures=ranked('natures',historical.natures?.length?historical.natures:Object.entries(spreads.reduce((a,r)=>(a[r.nature]=(a[r.nature]??0)+r.rate,a),{}))).map(([n,rate])=>[n,historical.natures?.length?rate:null]);
 const hasCurrentSpread=!!(source?.default?.sp&&S.some(k=>Number(source.default.sp[k])>0));const currentNature=canonical('natures',source?.default?.nature);const currentNatures=ranked('natures',source?.natures),natures=currentNatures.length?currentNatures:currentNature&&(hasCurrentSpread||currentNature!=='Hardy')?[[currentNature,null],...histNatures.filter(([n])=>n!==currentNature)]:histNatures;
 let nature=natures[0]?.[0]??currentNature??'Hardy';let paired=spreads.find(r=>dexId(r.nature)===dexId(nature));if(hasCurrentSpread&&currentNature&&!paired&&nature!==currentNature){nature=currentNature;paired=spreads.find(r=>dexId(r.nature)===dexId(nature));}
 const fallback={name,item:'',ability:species.ability??'',nature,sp:Object.fromEntries(S.map(k=>[k,0])),moves:[],mega:false,hp:100};
 const d={...fallback,...source?.default,name,mega:false,nature};
 const currentSP=source?.default?.sp;const validSP=currentSP&&S.some(k=>Number(currentSP[k])>0)&&dexId(source.default.nature)===dexId(nature);
 d.sp=validSP?currentSP:paired?.sp??fallback.sp;
 const currentItems=ranked('items',source?.items),historyItems=ranked('items',historical.items),items=currentItems.length?currentItems:historyItems;
 const ordinaryItem=v=>v&&!megaChoices(name,dex).some(x=>x.item===v);
 d.item=stone||[...currentItems.map(x=>x[0]),canonical('items',source?.default?.item),...historyItems.map(x=>x[0])].find(ordinaryItem)||'';
 const currentAbilities=ranked('abilities',source?.abilities),historyAbilities=ranked('abilities',historical.abilities),abilities=currentAbilities.length?currentAbilities:historyAbilities;
 d.ability=stone?species.ability??'':currentAbilities[0]?.[0]||canonical('abilities',source?.default?.ability)||historyAbilities[0]?.[0]||species.ability||'';
 const currentMoves=ranked('moves',source?.moves),historyMoves=ranked('moves',historical.moves);const currentDefaultMoves=(source?.default?.moves??[]).map(m=>canonical('moves',m)).filter(Boolean);
 d.moves=[...new Set([...currentMoves.map(x=>x[0]),...currentDefaultMoves,...historyMoves.map(x=>x[0])])].slice(0,4);
 // Keep the chosen order when the M-D row has only a partial set.
 const moves=[...currentMoves,...currentDefaultMoves.filter(m=>!currentMoves.some(([x])=>x===m)).map(m=>[m,null]),...historyMoves.filter(([m])=>!currentMoves.some(([x])=>x===m)&&!currentDefaultMoves.includes(m))];
 const hasHistorical=!!(spreads.length||Object.values(historical).some(v=>v?.length));
 const historicalUsed=hasHistorical&&(!source||!validSP&&!!paired||!currentNatures.length&&!source?.default?.nature||d.moves.some(m=>!currentDefaultMoves.includes(m)&&!currentMoves.some(([x])=>x===m)));
 return {...source,name,baseName:source?.name??name,sourceRank:source?.rank??null,customTarget:true,hasUsage:!!source||hasHistorical,usageLabel:historicalUsed?`${source?'M-D / ':''}${joint.reg??'历史'} · Showdown`:source?'M-D · 实机统计':'默认配置',natureUsageLabel:currentNatures.length||currentNature&&(hasCurrentSpread||currentNature!=='Hardy')?'M-D · 实机统计':hasHistorical?`${joint.reg??'历史'} · ${joint.month??''} · Showdown`:'',lockedItem:stone,default:d,natures,items,abilities,moves:currentMoves.length?currentMoves:historyMoves,fallbackMoves:moves};
}
export function mergeCustomTargets(rows,names,catalog,dex,limit=200,joint={}){
 const merged=rows.slice(),seen=new Set(rows.map(r=>dexId(r.name)));
 for(const name of names){if(seen.has(dexId(name))||merged.length>=limit)continue;const row=customTargetRow(name,catalog,dex,joint);merged.push({...row,rank:merged.length+1});seen.add(dexId(name));}
 return merged;
}
