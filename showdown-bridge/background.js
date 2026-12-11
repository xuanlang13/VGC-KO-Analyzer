// Read the exact team-storage key, and return only VGC-format teams to the local app.
function readVgcTeams(){
  const raw=localStorage.getItem('showdown_teams')||'';
  const teams=[];
  for(const line of raw.split('\n')){
    const pipe=line.indexOf('|'),close=line.indexOf(']');
    if(pipe<0||close<=0||close>pipe)continue;
    const header=line.slice(0,close),format=header.slice(header.lastIndexOf('[')+1);
    if(!/^gen\d+.*vgc/i.test(format)||format.endsWith('-box'))continue;
    const name=line.slice(Math.max(close,line.lastIndexOf('/',pipe))+1,pipe),packed=line.slice(pipe+1);
    if(packed)teams.push({name,format,packed});
  }
  return teams;
}
chrome.runtime.onMessage.addListener((m,sender,respond)=>{
  if(m?.type!=='READ_VGC_TEAMS'||!/^http:\/\/(?:127\.0\.0\.1|localhost):8767\//.test(sender.url||''))return;
  (async()=>{
    try{
      const tabs=await chrome.tabs.query({url:['https://play.pokemonshowdown.com/*','https://psim.us/*']});
      if(!tabs.length){respond({error:'请先打开已保存队伍的 Pokémon Showdown 页面'});return;}
      const seen=new Set(),teams=[];let successes=0;
      for(const tab of tabs){try{const [r]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:readVgcTeams});successes++;for(const t of r.result||[]){const k=JSON.stringify(t);if(!seen.has(k)){seen.add(k);teams.push(t);}}}catch{}}
      respond(successes?{teams}:{error:'无法读取 Showdown 页面，请刷新该页面后重试'});
    }catch(e){respond({error:e.message});}
  })();return true;
});
