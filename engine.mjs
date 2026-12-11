import {installFieldPatch} from './engine-field-patch.mjs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs';
const require=createRequire(import.meta.url);
export const ENGINE_REF='e47f4745ce51d1c562af977101a4841cdecf9479';
const dist=new URL('./vendor/damage-calc-source/calc/dist/',import.meta.url);
export function checkEngine(calc){
  const g=calc.Generations.get(0);
  const required={species:['Heatran','Heatran-Mega','Regieleki','Regidrago','Latias-Mega','Latios-Mega','Terrakion','Dondozo','Tatsugiri'],items:['Assault Vest','Choice Specs','Choice Band','Heatranite'],moves:['Rock Slide','Snipe Shot']};
  const absent=Object.entries(required).flatMap(([k,names])=>names.filter(n=>!g[k].get(n.toLowerCase().replace(/[^a-z0-9]/g,''))).map(n=>`${k}:${n}`));
  if(g.num!==0||absent.length)throw Error('M-D 引擎缺少数据：'+absent.join(', '));
  return g;
}
export function loadEngine(){
  try{
    if(fs.readFileSync(new URL('.ko-engine-ref',dist),'utf8').trim()!==ENGINE_REF)throw Error('引擎版本不匹配');
    installFieldPatch(new URL('mechanics/champions.js',dist));
    const calc=require(fileURLToPath(new URL('index.js',dist)));
    return {calc,gen:checkEngine(calc)};
  }catch(e){throw Error('请先执行 bash setup.sh 安装 M-D 引擎。'+e.message,{cause:e});}
}
