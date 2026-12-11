import fs from 'node:fs/promises';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {normalizeMeta} from './core.mjs';
const exec=promisify(execFile);
export const SOURCE='https://raw.githubusercontent.com/Gheist23/pokemonbattledata/main/data/builder/meta-doubles.json';
export const TTL=86400000;
const MD_START=Date.parse('2026-12-02T02:00:00Z');const MD_END=Date.parse('2027-03-03T02:00:00Z');
export async function getJson(url){
  try {
    const r=await fetch(url,{signal:AbortSignal.timeout(10000),headers:{'User-Agent':'VGC-KO-Analyzer/0.4'}});
    if(!r.ok)throw Error(`HTTP ${r.status}`);
    return await r.json();
  } catch(first){
    // curl respects the shell's HTTP(S)_PROXY settings, unlike default Node fetch.
    try{
      const {stdout}=await exec('curl',['--fail','--silent','--show-error','--location','--connect-timeout','5','--max-time','60','--user-agent','VGC-KO-Analyzer/0.4',url],{timeout:65000,maxBuffer:64*1024*1024});
      return JSON.parse(stdout);
    }catch(second){throw Error(first.cause?.code||first.cause?.message||first.message,{cause:second});}
  }
}
function check(d){if(Date.parse(d.generatedAt)<MD_START||Date.parse(d.generatedAt)>=MD_END)throw Error('快照日期不在 M-D 规则范围内');if(!Array.isArray(d.rows)||d.rows.length!==50||!d.generatedAt||!Number.isFinite(Date.parse(d.generatedAt))||d.rows.some((r,i)=>r.rank!==i+1||!r.default?.name))throw Error('缓存数据无效');return {...d,regulation:'M-D'};}
export function createMetaStore({cache,bundled,source=SOURCE,localFile=process.env.KO_META_FILE,fetchJson=getJson,now=Date.now,log=console.warn}){
  let current,init,refreshing,lastAttempt=0;
  async function initialize(){
    const options=[];
    try{options.push(check(JSON.parse(await fs.readFile(path.join(cache,'meta.json'),'utf8'))));}catch{}
    try{const d=normalizeMeta(JSON.parse(await fs.readFile(bundled,'utf8')));options.push(check({...d,fetchedAt:Date.parse(d.generatedAt),snapshot:true}));}catch(e){log('本地环境快照：'+e.message);}
    current=options.sort((a,b)=>Date.parse(b.generatedAt)-Date.parse(a.generatedAt)||(b.rows.reduce((n,r)=>n+(r.spreads?.length??0)+(r.items?.length??0)+(r.moves?.length??0),0)-a.rows.reduce((n,r)=>n+(r.spreads?.length??0)+(r.items?.length??0)+(r.moves?.length??0),0))||Number(!!a.snapshot)-Number(!!b.snapshot))[0];
  }
  async function update(){
    if(refreshing)return refreshing;
    lastAttempt=now();
    refreshing=(async()=>{
      try{
        const raw=localFile?JSON.parse(await fs.readFile(localFile,'utf8')):await fetchJson(source);
        const d=check({...normalizeMeta(raw),fetchedAt:now(),snapshot:false});
        if(current&&Date.parse(d.generatedAt)<Date.parse(current.generatedAt))throw Error('来源快照早于现有数据');
        await fs.mkdir(cache,{recursive:true});
        await fs.writeFile(path.join(cache,'meta.tmp'),JSON.stringify(d));
        await fs.rename(path.join(cache,'meta.tmp'),path.join(cache,'meta.json'));
        current=d;return d;
      }catch(e){log('环境更新失败：'+e.message);if(current)return {...current,warning:'更新失败，已保留现有环境数据'};throw e;}
    })();
    try{return await refreshing;}finally{refreshing=null;}
  }
  return async function getMeta(force=false){
    await (init??=initialize());
    if(force||!current||(localFile&&current.snapshot))return update();
    if(now()-(current.fetchedAt??0)>=TTL&&(!lastAttempt||now()-lastAttempt>=3600000))void update().catch(e=>log(e.message));
    return current;
  };
}
