import test from 'node:test';
import assert from 'node:assert/strict';
import {fieldTitleLabels,attackerField,matchupField} from '../public/field.js';
test('title shows active weather, terrain and independent effects in order',()=>{
 assert.deepEqual(fieldTitleLabels({}),[]);
 assert.deepEqual(fieldTitleLabels({weather:'Rain',terrain:'Electric',isAuraBreak:true,isFairyAura:true,isDarkAura:true,isSwordOfRuin:true,isBeadsOfRuin:true,isTabletsOfRuin:true,isVesselOfRuin:true}),['雨天','电气场地','气场破坏','妖精气场','暗黑气场','灾祸之剑','灾祸之玉','灾祸之简','灾祸之鼎']);
 assert.deepEqual(fieldTitleLabels({weather:'Harsh Sunshine',terrain:'Misty'}),['大日照','薄雾场地']);
});
test('title follows selected matchup and clears opponent effects on deselection',()=>{
 const own=attackerField({},'Drizzle');
 assert.deepEqual(fieldTitleLabels(matchupField(own,'Drought')),['雨天']);
 assert.deepEqual(fieldTitleLabels(matchupField(own,'Grassy Surge')),['雨天','青草场地']);
 assert.deepEqual(fieldTitleLabels(matchupField(own,'Beads of Ruin')),['雨天','灾祸之玉']);
 assert.deepEqual(fieldTitleLabels(matchupField(own,'Grassy Surge',['terrain'])),['雨天']);
 assert.deepEqual(fieldTitleLabels(own),['雨天']);
});
