// The release builder inserts same-origin files with content-hashed names.
// Start all transfers at once, but install classic scripts in dependency order.
(async files=>{
  'use strict';
  const $=id=>document.getElementById(id),local=location.protocol==='file:';
  // The full AI graph is an optional accelerator. Keep file:// self-contained
  // and let a failed network transfer fall back to the same runtime survey.
  const patrol=!local&&files.find(f=>f.deferred);
  if(patrol){
    files=files.filter(f=>f!==patrol);
    globalThis.loadFullPatrol=async()=>{
      try{
        patrol.code=await transfer(patrol,false);
        await install(patrol);
      }catch{/* createNavigation computes the graph if the cache is unavailable. */}
    };
  }
  const total=files.reduce((sum,f)=>sum+f.bytes,0);
  const dom=new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}));
  let last=-1,boot,label,retry;
  function progress(){
    if(!label)return;
    const bytes=files.reduce((sum,f)=>sum+(f.received||0),0);
    const value=Math.floor(40*bytes/total);
    if(value<=last)return;
    last=value;
    label.textContent='下载游戏 '+value+'%';
    boot.style.setProperty('--done',value/100);
  }
  function again(){
    label.textContent='下载中断';
    retry.hidden=false;
    return new Promise(resolve=>{retry.onclick=()=>{
      retry.hidden=true;retry.onclick=null;last=-1;progress();resolve();
    }});
  }
  async function transfer(f,force){
    const ctrl=new AbortController();
    let timer;
    const watchdog=()=>{
      if(f.deferred&&timer)return;
      clearTimeout(timer);timer=setTimeout(()=>ctrl.abort(),f.deferred?4000:18000);
    };
    watchdog();
    try{
      const response=await fetch(f.url,{cache:force?'reload':'force-cache',signal:ctrl.signal});
      f.stale=response.status===404||response.status===410;
      if(!response.ok)throw new Error('HTTP '+response.status);
      const output=new Uint8Array(f.bytes);
      let count=0;
      if(response.body){
        const stream=response.body.getReader();
        for(;;){
          const {done,value}=await stream.read();
          if(done)break;
          output.set(value,count);count+=value.byteLength;
          f.received=Math.max(f.received||0,count);progress();watchdog();
        }
      }else{
        const data=await response.arrayBuffer();
        output.set(new Uint8Array(data));count=data.byteLength;
      }
      if(count!==f.bytes)throw new Error('Incomplete script');
      if(globalThis.crypto?.subtle){
        const hash=await crypto.subtle.digest('SHA-256',output);
        const key=Array.from(new Uint8Array(hash,0,8),b=>b.toString(16).padStart(2,'0')).join('');
        if(!f.url.endsWith('.'+key+'.js'))throw new Error('Wrong cached version');
      }
      f.received=f.bytes;progress();
      return new TextDecoder().decode(output);
    }finally{clearTimeout(timer)}
  }
  async function download(f){
    try{return await transfer(f,false)}
    catch{
      await new Promise(resolve=>setTimeout(resolve,400));
      return transfer(f,true);
    }
  }
  function remaining(){
    return Promise.all(files.filter(f=>!f.code).map(async f=>{
      try{f.code=await download(f)}catch{f.received=0}
    }));
  }
  // Request the bundles in the head so even the first visit can overlap
  // transfers with the guide, fonts and map previews.
  const first=local?null:remaining();
  await dom;
  boot=$('boot');label=$('bootLabel');retry=$('fetchRetry');
  $('lobby').dataset.meter='true';
  progress();
  if(!local){
    // A first WebGL context can take hundreds of milliseconds to start.
    // Overlap it with a slow transfer, preserving the first lobby paint.
    const prime=setTimeout(()=>{
      if(!document.hidden&&!files.every(f=>f.code))lobbyScreen.context();
    },350);
    // On an interrupted transfer the complete files stay in memory.
    await first;
    while(files.some(f=>!f.code)){
      await again();
      // A cached HTML page may reference a bundle retired by a later release.
      if(files.some(f=>!f.code&&f.stale)){location.reload();return}
      await remaining();
    }
    clearTimeout(prime);
  }
  if(local)files.unshift({url:'__LOCAL_AUDIO__',optional:true,bytes:0});
  async function install(f){
    const tag=document.createElement('script');
    if(local){
      // A downloaded repository can still be opened via file://.
      await new Promise((resolve,reject)=>{
        tag.src=f.url;tag.onload=resolve;tag.onerror=f.optional?resolve:reject;
        document.body.appendChild(tag);
      });
      f.received=f.bytes;progress();
    }else{
      tag.textContent=f.code;
      document.body.appendChild(tag);
      delete f.code;
    }
    tag.remove();
  }
  for(const f of files)await install(f);
  // Classic script execution errors go to window.onerror, not the loader's
  // promise. The client clears this flag synchronously once handlers exist.
  if($('lobby').hasAttribute('data-loading'))throw new Error('Client did not start');
})(/* release-files */).catch(()=>{
  document.getElementById('bootLabel').textContent='加载失败';
  const retry=document.getElementById('fetchRetry');
  retry.hidden=false;retry.onclick=()=>location.reload();
});
