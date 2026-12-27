'use strict';
// Read the introduction while the bundled game is still streaming. An invitation
// has its own waiting screen, so it never has to queue behind the introduction.
const lobbyScreen=(()=>{
  const $=id=>document.getElementById(id);
  const home=$('home'),deck=$('lobby'),intro=$('brief'),open=$('about'),enter=$('enterLobby'),skip=$('skipBrief');
  const store=document.documentElement.dataset.edition==='mobile'?'orbital.mobile.hideBrief':'orbital.hideBrief',invite=()=>/^#(?:join|direct|room)=/i.test(location.hash);
  const maps={
    core:{btn:$('mapCore'),art:$('art'),en:'AEROSPACE BASE',spec:'总裁室 · 浮力 · 离心 · 蓝室 · 黑室',title:document.title},
    yard:{btn:$('mapYard'),art:$('yardArt'),en:'FREIGHT YARD',spec:'07 号泊位 · 36 × 36 米',title:'装卸货场 · 07 号泊位 | 核心区突围'},
    duel:{btn:$('mapDuel'),art:$('duelArt'),en:'SUN COURT',spec:'日晷庭院 · 24 × 28 米',title:'斗牛场 · 日晷庭院 | 核心区突围'}
  };
  const order=Object.keys(maps);
  function loadArt(art){
    // The still is inline. Load only the selected full-size cover, after code.
    if(art.dataset.cover&&!deck.hasAttribute('data-loading')){
      art.src=art.dataset.cover;delete art.dataset.cover;
    }
  }
  function map(id,update=true){
    if(!Object.hasOwn(maps,id))id='core';
    const current=maps[id];
    if(home.dataset.map!==id||!$('still').hasAttribute('src')){
      home.dataset.map=id;
      $('still').src=current.btn.querySelector('img').src;
      loadArt(current.art);
      for(const name of order){
        maps[name].art.hidden=name!==id;
        maps[name].btn.setAttribute('aria-pressed',String(id===name));
      }
      deck.querySelector('em').textContent=String(order.indexOf(id)+1).padStart(2,'0');
      deck.querySelector('h1').textContent=current.btn.querySelector('strong').textContent;
      deck.querySelector('.sub').textContent=current.en;
      $('mapSpec').textContent=current.spec;
      document.title=current.title;
    }
    if(update){
      const url=new URL(location.href);
      if(id==='core')url.searchParams.delete('map');else url.searchParams.set('map',id);
      try{history.replaceState(history.state,'',url.href)}catch{}
    }
  }
  function bindMaps(select){
    for(const id of order)maps[id].btn.onclick=()=>select(id);
  }
  // The map strip remains usable while the larger engine scripts download.
  function ready(){
    deck.removeAttribute('data-loading');
    loadArt(maps[home.dataset.map].art);
    for(const el of document.querySelectorAll('#head [inert],#lobby [inert]'))el.removeAttribute('inert');
  }
  for(const img of document.querySelectorAll('.artwork img:not(#still)')){
    const reveal=()=>{if(img.naturalWidth)img.classList.add('loaded')};
    img.addEventListener('load',reveal,{once:true});reveal();
  }
  function show(reading,focus=false){
    home.classList.toggle('reading',reading);
    intro.hidden=!reading;open.hidden=deck.hidden=reading;
    if(reading)intro.scrollTop=0;
    if(focus)(reading?enter:deck.querySelector('h1')).focus({preventScroll:true});
  }
  try{skip.checked=localStorage.getItem(store)==='1'}catch{}
  skip.onchange=()=>{
    try{
      if(skip.checked)localStorage.setItem(store,'1');
      else localStorage.removeItem(store);
    }catch{
      skip.checked=false;
      $('skipHint').textContent='浏览器未允许保存';
    }
  };
  open.onclick=()=>show(true,true);
  enter.onclick=()=>show(false,true);
  window.addEventListener('keydown',e=>{
    if(home.hidden||intro.hidden||document.querySelector('dialog[open]'))return;
    if(e.code==='Escape'||(e.code==='Enter'&&!e.target.closest('button,input'))){
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat)show(false,true);
    }
  },true);
  window.addEventListener('hashchange',()=>{
    if(!invite()||home.hidden)return;
    const settings=$('panel');
    if(settings?.open)settings.close();
    show(false);
  });
  map(new URLSearchParams(location.search).get('map'),false);
  bindMaps(map);
  show(!invite()&&!skip.checked);
  function context(){
    const canvas=$('view'),antialias=document.documentElement.dataset.edition!=='mobile';
    return canvas.getContext('webgl2',{antialias,alpha:false,powerPreference:'high-performance'})||
      canvas.getContext('webgl',{antialias,alpha:false});
  }
  return {context,map,bindMaps,ready,get selected(){return home.dataset.map}};
})();

