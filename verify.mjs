import assert from 'node:assert/strict';import fs from 'node:fs';import {loadEngine,ENGINE_REF} from './engine.mjs';import {buildDex} from './locale.mjs';import {searchEntries} from './public/search.js';import {normalizeMeta} from './core.mjs';
const {gen,calc}=loadEngine();const dex=buildDex(gen,calc);const rows=normalizeMeta(JSON.parse(fs.readFileSync(new URL('./data/meta-doubles.json',import.meta.url),'utf8'))).rows;
for(const query of ['烈咬陆鲨','lieyaolusha','garchomp','lyls','dilong'])assert(searchEntries(dex.pokemon,query).some(x=>x.name==='Garchomp'),query);
for(const query of ['雷','电','拳','leidian','thunder'])assert(searchEntries(dex.moves,query,200).some(x=>x.name==='Thunder Punch'),query);
assert(searchEntries(dex.moves,'电',200).some(x=>x.type==='Electric'));
for(const row of rows){const p=row.default;assert(gen.species.get(p.name.toLowerCase().replace(/[^a-z0-9]/g,'')),p.name);assert(gen.items.get(p.item.toLowerCase().replace(/[^a-z0-9]/g,'')),p.item);}
const a=new calc.Pokemon(gen,'Garchomp',{level:50,nature:'Adamant',evs:{atk:32}});const d=new calc.Pokemon(gen,'Heatran',{level:50,evs:{hp:32}});const result=calc.calculate(gen,a,d,new calc.Move(gen,'Earthquake'),new calc.Field({gameType:'Doubles'}));assert(Array.isArray(result.damage)&&result.damage.length===16);
for(const [kind,k] of [['pokemon','pokemon'],['moves','move'],['abilities','ability'],['items','item'],['natures','nature']]){const missing=dex[kind].filter(x=>!dex.locale[k][x.name.toLowerCase().replace(/[^a-z0-9]/g,'')]);console.log(`${kind}: ${dex[kind].length-missing.length}/${dex[kind].length} 中文名称`,missing.length?`缺少 ${missing.map(x=>x.name).slice(0,20).join(', ')}`:'');}
console.log('M-D 引擎、Top 50、拼音及属性搜索验证通过：'+ENGINE_REF);

import {movePower,statValues,selectedForm} from './public/config.js';
const over=new calc.Pokemon(gen,'Garchomp',{level:50,nature:'Adamant',evs:{hp:32,atk:32,def:32,spe:32}});
assert.equal(over.rawStats.hp,gen.species.get('garchomp').baseStats.hp+75+32);
assert.equal(over.rawStats.atk,statValues(gen.species.get('garchomp').baseStats,{atk:32},'Adamant').atk.raw);
for(const [species,move,limit] of [['Basculegion','Last Respects',3],['Annihilape','Rage Fist',6]]){
 const attacker=new calc.Pokemon(gen,species,{level:50,nature:'Adamant',evs:{atk:32}});
 const defender=new calc.Pokemon(gen,'Heatran',{level:50,evs:{hp:32}});
 const damage=n=>calc.calculate(gen,attacker,defender,new calc.Move(gen,move,{overrides:{basePower:movePower(move,n)}}),new calc.Field({gameType:'Doubles'})).range()[1];
 assert(damage(limit)>damage(0),move+' power override');
}
console.log('v0.4 超额能力点数及可变威力验证通过');

// v0.7: check field mechanics against the actual installed, patched Champions engine.
const fieldRolls=(species,defender,move,field={})=>calc.calculate(gen,new calc.Pokemon(gen,species,{level:50}),new calc.Pokemon(gen,defender,{level:50}),new calc.Move(gen,move),new calc.Field({gameType:'Doubles',...field})).range()[1];
const eq=(field={})=>fieldRolls('Garchomp','Heatran','Earthquake',field);
assert(eq({isSwordOfRuin:true})>eq(), 'Sword of Ruin');
assert(eq({isTabletsOfRuin:true})<eq(), 'Tablets of Ruin');
const sp=(field={})=>fieldRolls('Heatran','Garchomp','Flash Cannon',field);
assert(sp({isBeadsOfRuin:true})>sp(), 'Beads of Ruin');
assert(sp({isVesselOfRuin:true})<sp(), 'Vessel of Ruin');
const aura=(field={})=>fieldRolls('Garchomp','Heatran','Moonblast',field);
assert(aura({isFairyAura:true})>aura());
assert(aura({isFairyAura:true,isAuraBreak:true})<aura());
assert.equal(fieldRolls('Heatran','Garchomp','Flamethrower',{weather:'Heavy Rain'}),0);
assert.equal(fieldRolls('Garchomp','Heatran','Surf',{weather:'Harsh Sunshine'}),0);
assert(fieldRolls('Heatran','Pelipper','Thunderbolt',{weather:'Strong Winds'})<fieldRolls('Heatran','Pelipper','Thunderbolt'));
console.log('v0.7 特殊天气、气场与灾祸机制验证通过');

import {fieldMove} from './public/config.js';
for(const [name,weather,terrain] of [['Weather Ball','Sun',''],['Weather Ball','Rain',''],['Weather Ball','Snow',''],['Weather Ball','Sand',''],['Terrain Pulse','','Grassy'],['Expanding Force','','Psychic'],['Misty Explosion','','Misty'],['Rising Voltage','','Electric'],['Solar Beam','Rain','']]){
 const md=dex.moves.find(m=>m.name===name);if(!md)continue;
 const attacker=new calc.Pokemon(gen,'Garchomp',{level:50}),defender=new calc.Pokemon(gen,'Heatran',{level:50});
 const field={weather:weather||undefined,terrain:terrain||undefined};
 const preview=fieldMove(md,attacker,defender,field);
 const result=calc.calculate(gen,attacker,defender,new calc.Move(gen,name),new calc.Field({gameType:'Doubles',...field}));
 assert.equal(result.move.type,preview.type,`${name} type`);
 // A type immunity can return before the power is evaluated.
 if(result.rawDesc.moveBP!==undefined)assert.equal(result.rawDesc.moveBP,preview.bp,`${name} BP`);
}
console.log('v0.8 动态招式属性与威力校验通过');

// v0.9: ensure the actual installed engine and frontend agree on Mega ability and damage category.
import {normalizeAttacker,isDamagingMove} from './public/config.js';
const importedCharizard=normalizeAttacker({name:'Charizard',item:'Charizardite Y',ability:'Blaze',mega:true},dex);
assert.equal(importedCharizard.ability,'Drought','Mega Charizard Y must acquire Drought on import');
assert.equal(normalizeAttacker({...importedCharizard,ability:'Blaze'},dex).ability,'Drought');
assert.equal(isDamagingMove(dex.moves.find(m=>m.name==='Aurora Veil')),false);
assert.equal(isDamagingMove(dex.moves.find(m=>m.name==='Weather Ball')),true);
console.log('v0.9 Mega 导入特性和招式过滤验证通过');

// v0.13: actual engine counterfactual checks, with unrelated effects preserved.
import {damageRelevantFields,abilityProvidesField} from './public/field.js';
import {distribution} from './core.mjs';
function titleDamage(species,defender,move,field){
 const evaluate=(conditions,key)=>{const a=new calc.Pokemon(gen,species,{level:50}),d=new calc.Pokemon(gen,defender,{level:50});for(const p of [a,d])if(key&&abilityProvidesField(p.ability,key))p.ability='Pressure';const rolls=isCrit=>distribution(calc.calculate(gen,a,d,new calc.Move(gen,move,{isCrit}),new calc.Field({gameType:'Doubles',...conditions,weather:conditions.weather||undefined,terrain:conditions.terrain||undefined})).damage);return {normal:rolls(false),critical:rolls(true)};};
 return damageRelevantFields(field,evaluate(field),evaluate,1/24);
}
assert.deepEqual(titleDamage('Charizard-Mega-Y','Garchomp','Heat Wave',{weather:'Sun',terrain:'Grassy'}),['weather']);
assert.deepEqual(titleDamage('Heatran','Garchomp','Flamethrower',{weather:'Rain',terrain:'Grassy'}),['weather']);
assert(titleDamage('Garchomp','Heatran','Earthquake',{terrain:'Grassy'}).includes('terrain'));
console.log('v0.13 实际伤害相关场地筛选验证通过');
