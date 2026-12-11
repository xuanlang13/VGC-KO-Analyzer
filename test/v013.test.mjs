import test from 'node:test';
import assert from 'node:assert/strict';
import {damageRelevantFields,relevantTitleLabels,abilityProvidesField,sameDamageDistribution} from '../public/field.js';
const rolls=(...xs)=>new Map(xs.map(x=>[x,1/xs.length]));
const damage=(...xs)=>({normal:rolls(...xs),critical:rolls(...xs.map(x=>x*1.5))});
test('heat wave title only retains sun, excludes irrelevant grass and physical ruin',()=>{
 const field={weather:'Sun',terrain:'Grassy',isSwordOfRuin:true};
 const baseline=damage(90,100);
 const keys=damageRelevantFields(field,baseline,(f,k)=>{assert(!f[k]);return k==='weather'?damage(60,65):baseline;},1/24);
 assert.deepEqual(keys,['weather']);
 assert.deepEqual(relevantTitleLabels(field,[{rank:1,field,relevantFields:keys}],1),['晴天']);
});
test('both decreases and interior roll changes count; irrelevant effects are omitted',()=>{
 const field={weather:'Rain',terrain:'Misty',isAuraBreak:true};
 const baseline=damage(10,15,20);
 const keys=damageRelevantFields(field,baseline,(f,k)=>k==='weather'?damage(20,30,40):k==='terrain'?damage(10,16,20):baseline,0);
 assert.deepEqual(keys,['weather','terrain']);
 assert(!sameDamageDistribution(rolls(10,15,20),rolls(10,16,20)));
});
test('conditional field titles follow selected target, overall title only shows own active conditions',()=>{
 const one={rank:1,field:{weather:'Sun',terrain:'Misty'},relevantFields:['weather','terrain']};
 const two={rank:2,field:{weather:'Sun',terrain:'Grassy'},relevantFields:['weather']};
 assert.deepEqual(relevantTitleLabels(one.field,[one,two],1),['晴天','薄雾场地']);
 assert.deepEqual(relevantTitleLabels(two.field,[one,two],2),['晴天']);
 assert.deepEqual(relevantTitleLabels({weather:'Sun'},[one,two]),['晴天']);
 assert.deepEqual(relevantTitleLabels(one.field,[],1),[]);
});
test('only relevant field abilities are neutralized, and only included crit mode affects title',()=>{
 assert(abilityProvidesField('Drought','weather'));assert(abilityProvidesField('Grassy Surge','terrain'));assert(!abilityProvidesField('Drought','terrain'));assert(!abilityProvidesField('Solar Power','weather'));
 const field={weather:'Sun'};const baseline=damage(10);const alternative={normal:rolls(10),critical:rolls(30)};
 assert.deepEqual(damageRelevantFields(field,baseline,()=>alternative,0),[]);
 assert.deepEqual(damageRelevantFields(field,baseline,()=>alternative,1/24),['weather']);
});
