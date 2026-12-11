if (location.port === '8767') window.addEventListener('message',async e=>{
  if(e.source!==window||e.origin!==location.origin||e.data?.type!=='VGC_KO_TEAMS_REQUEST'||typeof e.data.request!=='string')return;
  const request=e.data.request;let reply;
  try{reply=await chrome.runtime.sendMessage({type:'READ_VGC_TEAMS'});}catch(e){reply={error:e.message};}
  window.postMessage({type:'VGC_KO_TEAMS_RESULT',request,...reply},location.origin);
});
