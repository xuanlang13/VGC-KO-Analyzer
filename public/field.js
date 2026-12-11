export const FIELD_LABELS={weather:{'':'无天气',Sun:'晴天',Rain:'雨天',Sand:'沙暴',Snow:'雪天','Harsh Sunshine':'大日照','Heavy Rain':'大雨','Strong Winds':'乱流'},terrain:{'':'无场地',Electric:'电气场地',Grassy:'青草场地',Psychic:'精神场地',Misty:'薄雾场地'},isAuraBreak:'气场破坏',isFairyAura:'妖精气场',isDarkAura:'暗黑气场',isSwordOfRuin:'灾祸之剑',isBeadsOfRuin:'灾祸之玉',isTabletsOfRuin:'灾祸之简',isVesselOfRuin:'灾祸之鼎'};
export const FLAGS=Object.keys(FIELD_LABELS).filter(k=>k.startsWith('is'));
const effects={Drought:{weather:'Sun'},Drizzle:{weather:'Rain'},'Sand Stream':{weather:'Sand'},'Snow Warning':{weather:'Snow'},'Desolate Land':{weather:'Harsh Sunshine'},'Primordial Sea':{weather:'Heavy Rain'},'Delta Stream':{weather:'Strong Winds'},'Electric Surge':{terrain:'Electric'},'Grassy Surge':{terrain:'Grassy'},'Psychic Surge':{terrain:'Psychic'},'Misty Surge':{terrain:'Misty'},'Aura Break':{isAuraBreak:true},'Fairy Aura':{isFairyAura:true},'Dark Aura':{isDarkAura:true},'Sword of Ruin':{isSwordOfRuin:true},'Beads of Ruin':{isBeadsOfRuin:true},'Tablets of Ruin':{isTabletsOfRuin:true},'Vessel of Ruin':{isVesselOfRuin:true}};
export function abilityField(ability){return {...(effects[ability]??{})};}
export function cleanField(s={}){return {weather:Object.hasOwn(FIELD_LABELS.weather,s.weather)?s.weather:'',terrain:Object.hasOwn(FIELD_LABELS.terrain,s.terrain)?s.terrain:'',...Object.fromEntries(FLAGS.map(k=>[k,!!s[k]]))};}
// Explicit manual edits override own automatic effect until the attacker changes.
export function attackerField(manual,ability,manualOverrides=[]){const f=cleanField(manual);for(const [k,v] of Object.entries(abilityField(ability)))if(FLAGS.includes(k)||!manualOverrides.includes(k))f[k]=v;return f;}
// An opposing weather/terrain only fills an empty category; it cannot replace the active one.
// All independent aura/ruin flags can coexist. This is evaluated separately for each graph point.
export function matchupField(base,ability,blocked=[]){const f=cleanField(base);for(const [k,v] of Object.entries(abilityField(ability)))if((FLAGS.includes(k)||!blocked.includes(k))&&!f[k])f[k]=v;return f;}
export function fieldChanges(before,after){return Object.keys(FIELD_LABELS).filter(k=>before[k]!==after[k]).map(k=>typeof FIELD_LABELS[k]==='object'?`${FIELD_LABELS[k][before[k]??'']} → ${FIELD_LABELS[k][after[k]??'']}`:`${after[k]?'启用':'关闭'}${FIELD_LABELS[k]}`);}

// Only active effects belong in the attack title; retain field category order.
export function fieldTitleLabels(field){const f=cleanField(field);return [f.weather&&FIELD_LABELS.weather[f.weather],f.terrain&&FIELD_LABELS.terrain[f.terrain],...FLAGS.filter(k=>f[k]).map(k=>FIELD_LABELS[k])].filter(Boolean);}

// Counterfactual fields: remove one active effect, retaining every other condition.
export function activeFieldKeys(field){const f=cleanField(field);return ['weather','terrain',...FLAGS].filter(k=>f[k]);}
export function withoutFieldEffect(field,key){return {...cleanField(field),[key]:FLAGS.includes(key)?false:''};}
export function abilityProvidesField(ability,key){return Object.hasOwn(abilityField(ability),key);}
export function sameDamageDistribution(a,b){return a.size===b.size&&[...a].every(([x,p])=>b.has(x)&&Math.abs(p-b.get(x))<1e-12);}
export function damageRelevantFields(field,baseline,evaluate,criticalChance=0){return activeFieldKeys(field).filter(key=>{const alternative=evaluate(withoutFieldEffect(field,key),key);return (criticalChance<1&&!sameDamageDistribution(baseline.normal,alternative.normal))||(criticalChance>0&&!sameDamageDistribution(baseline.critical,alternative.critical));});}
// When no defender is selected, only show own conditions that affect at least one calculated target.
export function relevantTitleLabels(field,results,selectedRank){const rows=results.filter(r=>!r.error&&(selectedRank==null||r.rank===selectedRank));const f=cleanField(field);return fieldTitleLabels(Object.fromEntries(activeFieldKeys(f).filter(k=>rows.some(r=>r.relevantFields?.includes(k)&&r.field?.[k]===f[k])).map(k=>[k,f[k]])));}
