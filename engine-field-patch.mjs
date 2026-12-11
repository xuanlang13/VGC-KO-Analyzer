import fs from 'node:fs';
const MARK='/* VGC_KO_FIELD_V07 */';
// Apply only to the pinned compiled Champions module; fail closed if an anchor changes.
export function patchChampions(source){if(source.includes(MARK))return source;let s=source;const replace=(pattern,fn)=>{let n=0;s=s.replace(pattern,(...args)=>{n++;return typeof fn==='function'?fn(...args):fn;});if(n!==1)throw Error('Champions 场地补丁锚点不匹配: '+pattern+' ('+n+')');};
 replace(/(?:var|let|const) typeEffectiveness\s*=\s*type1Effectiveness\s*\*\s*type2Effectiveness\s*;/,()=>`var typeEffectiveness = type1Effectiveness * type2Effectiveness;
 if (field.hasWeather('Strong Winds')) {
   if (defender.types[0] === 'Flying' && type1Effectiveness > 1) typeEffectiveness /= type1Effectiveness;
   if (defender.types[1] === 'Flying' && type2Effectiveness > 1) typeEffectiveness /= type2Effectiveness;
 }
 if ((field.hasWeather('Harsh Sunshine') && move.hasType('Water')) || (field.hasWeather('Heavy Rain') && move.hasType('Fire'))) return result;`);
 // Exact weather equivalence in the existing weather-specific modifiers.
 s=s.replace(/field\.hasWeather\((['"])Sun\1\)/g,"field.hasWeather('Sun', 'Harsh Sunshine')").replace(/field\.hasWeather\((['"])Rain\1\)/g,"field.hasWeather('Rain', 'Heavy Rain')").replace(/field\.hasWeather\((['"])Rain\1,\s*(['"])Sand\2,/g,"field.hasWeather('Rain', 'Heavy Rain', 'Sand',");
 replace(/if\s*\(auraActive\)\s*\{\s*bpMods\.push\(5448\);/,()=>`if (auraActive) { bpMods.push(field.isAuraBreak || attacker.hasAbility('Aura Break') || defender.hasAbility('Aura Break') ? 3072 : 5448);`);
 replace(/(?:var|let|const) atMods\s*=\s*calculateAtModsChampions\(\s*gen,\s*attacker,\s*defender,\s*move,\s*field,\s*desc\s*\);/,m=>`${m}
 if ((attackStat === 'atk' && !attackSource.hasAbility('Tablets of Ruin') && (field.isTabletsOfRuin || attacker.hasAbility('Tablets of Ruin') || defender.hasAbility('Tablets of Ruin'))) || (attackStat === 'spa' && !attackSource.hasAbility('Vessel of Ruin') && (field.isVesselOfRuin || attacker.hasAbility('Vessel of Ruin') || defender.hasAbility('Vessel of Ruin'))) || (attackStat === 'def' && !attackSource.hasAbility('Sword of Ruin') && (field.isSwordOfRuin || attacker.hasAbility('Sword of Ruin') || defender.hasAbility('Sword of Ruin')))) atMods.push(3072);`);
 replace(/(?:var|let|const) dfMods\s*=\s*calculateDfModsChampions\(\s*gen,\s*attacker,\s*defender,\s*move,\s*field,\s*desc,\s*isCritical,\s*hitsPhysical\s*\);/,m=>`${m}
 if ((hitsPhysical && !defender.hasAbility('Sword of Ruin') && (field.isSwordOfRuin || attacker.hasAbility('Sword of Ruin') || defender.hasAbility('Sword of Ruin'))) || (!hitsPhysical && !defender.hasAbility('Beads of Ruin') && (field.isBeadsOfRuin || attacker.hasAbility('Beads of Ruin') || defender.hasAbility('Beads of Ruin')))) dfMods.push(3072);`);
 return MARK+'\n'+s;
}
export function installFieldPatch(file){const original=fs.readFileSync(file,'utf8');if(original.includes(MARK))return;const patched=patchChampions(original);const backup=new URL(file.href+'.ko-original');if(!fs.existsSync(backup))fs.writeFileSync(backup,original,{flag:'wx'});const temp=new URL(file.href+'.ko-tmp');fs.writeFileSync(temp,patched);fs.renameSync(temp,file);}
