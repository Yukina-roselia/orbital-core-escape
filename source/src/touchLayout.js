'use strict';
// Coordinates are percentages of the playable rectangle, outside notches and
// home indicators. Layouts survive address bar changes, rotation and tablets.
function createTouchLayout($,saveStatus){
  const grid=$('padGrid'),surface=$('touchSurface'),editor=$('padEditor'),tools=$('padTools');
  const choice=$('padChoice'),size=$('padSize'),opacity=$('padAlpha'),hide=$('padHide'),help=$('padHelp');
  const profiles=Array.from($('padProfiles').children);
  const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
  const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
  // name, symbol, centre X/Y, width/height, opacity. A second fire button
  // stays independent from the right-thumb aim gesture.
  const specs={
    map:['小地图','mapIcon',6.9,14.2,82,95,97],
    menu:['设置','gear',97,6.9,39,39,100],
    health:['生命值','',10,93.8,139,31,94],
    stick:['移动摇杆','',15.6,68.2,107,107,75],
    run:['疾跑','padRun',15.6,43,42,42,78],
    leftFire:['左开火','padFire',7.2,39.5,54,54,68],
    left:['左探头','padLean',72.1,16.8,44,44,73],
    right:['右探头','padLean',79.2,16.8,44,44,73],
    aim:['开镜','padSight',92.9,29,54,54,89],
    fire:['右开火','padFire',85.6,55.5,72,72,89],
    jump:['跳跃 / 攀爬','padJump',95.1,56,49,49,86],
    crouch:['蹲下 / 滑铲','padCrouch',90.7,77.5,52,52,87],
    prone:['趴下','padProne',82.2,84.7,46,46,76],
    reload:['换弹','padLoad',74.9,84.7,46,46,88],
    mode:['射击模式 / 倍率','',67.8,92,58,37,87],
    use:['爬梯 / 滑索 / 扑火','padHand',70.4,62,48,48,90],
    shrink:['缩小','padShrink',26.8,57.8,43,43,82],
    grow:['巨化','padGrow',33.6,57.8,43,43,82],
    scan:['联机扫描','radarIcon',27,75.8,48,48,90],
    slot1:['M14','padM14',26.4,92,75,45,94],
    slot2:['P9','padP9',35.4,92,64,45,89],
    slot3:['折光刀','padBlade',43.2,92,51,45,89],
    slot4:['AWM','padAWM',50.7,92,64,45,89],
    slot5:['KRM','padKRM',59.4,92,72,45,89]
  };
  const ids=Object.keys(specs),nodes={},boxes={},key='orbital.mobile.layouts.v1';
  const slots=ids.filter(id=>id.startsWith('slot')),loadout=createGameLoadout();
  function defaults(i){
    const out={};
    for(const [id,[,,x,y,,,alpha]] of Object.entries(specs))out[id]={x,y,size:100,alpha,hidden:false};
    if(i>=1){
      out.map.x=27;out.map.y=14.4;
      Object.assign(out.leftFire,{x:9.3,y:18.4,size:132,alpha:89});
      Object.assign(out.fire,{x:87.7,y:52,size:83,alpha:62});
    }
    if(i===2){
      Object.assign(out.aim,{x:86.5,y:15.5,size:122});
      Object.assign(out.left,{x:76.2,y:36});
      Object.assign(out.right,{x:83,y:36});
      Object.assign(out.fire,{x:84.7,y:56,size:74});
      Object.assign(out.jump,{x:94,y:43});
      Object.assign(out.crouch,{x:93,y:65});
      Object.assign(out.prone,{x:88,y:84});
    }
    return out;
  }
  function restore(){
    let data;
    try{data=JSON.parse(localStorage.getItem(key))}catch{}
    const active=[0,1,2].includes(data?.active)?data.active:0;
    const layouts=[0,1,2].map(i=>{
      const layout=defaults(i);
      const old=data?.layouts?.[i],upgrade=old?.slot4&&!old.slot5;
      const stock=upgrade&&[35.4,44.4,52.2,59.7].every((x,k)=>{
        const b=old[slots[k]];return b?.x===x&&b.y===92&&b.size===100;
      });
      for(const id of ids){
        const prop=data?.layouts?.[i]?.[id];
        if(!prop)continue;
        for(const [field,lo,hi] of [['x',0,100],['y',0,100],['size',+size.min,+size.max],['alpha',+opacity.min,+opacity.max]]){
          if(Number.isFinite(prop[field]))layout[id][field]=clamp(prop[field],lo,hi);
        }
        layout[id].hidden=id!=='menu'&&prop.hidden===true;
        if(stock&&slots.includes(id))layout[id].x=specs[id][2];
        if(stock&&id==='scan'&&prop.x===27&&prop.y===82.5)layout.scan.y=specs.scan[3];
      }
      if(upgrade&&!stock){
        // A customized fourth slot or reload button can occupy the new slot.
        // Fit only the new key, in the same design units used by resize().
        const [, , , ,w,h]=specs.slot5;
        const free=(x,y)=>ids.every(id=>{
          const b=layout[id],s=b.size/100;
          return id==='slot5'||b.hidden||
            Math.abs(x-b.x)*8.2>=(w+specs[id][4]*s)/2+2||
            Math.abs(y-b.y)*3.7>=(h+specs[id][5]*s)/2+2;
        });
        search:for(const y of [92,76,60,44,28,12])for(const x of [59.4,49.4,39.4,29.4,69.4,79.4,89.4,19.4,9.4]){
          if(free(x,y)){Object.assign(layout.slot5,{x,y});break search}
        }
      }
      // Do not obscure a button in an existing custom layout.
      for(const id of ['shrink','grow'])if(old&&!old[id]){
        search:for(const y of [57.8,43,72,28,14])for(const x of [specs[id][2],40.4,47.2,60.8,67.6,26.8,33.6]){
          if(ids.every(k=>k===id||layout[k].hidden||
              Math.abs(x-layout[k].x)*8.2>=(47+specs[k][4]*layout[k].size/100)/2||
              Math.abs(y-layout[k].y)*3.7>=(47+specs[k][5]*layout[k].size/100)/2)){
            Object.assign(layout[id],{x,y});break search;
          }
        }
      }
      return layout;
    });
    return {active,layouts};
  }
  let saved=restore(),draft=null,selected='fire',drag=null,resetTimer=null;
  const active=()=>draft??saved;
  const props=id=>active().layouts[active().active][id];
  const meta={width:0,height:0,u:1,left:0,right:0,top:0,bottom:0,rotated:false};
  for(const id of ids){
    const [title,symbol]=specs[id],el=nodes[id]=document.createElement('button');
    el.className='pad-button';el.type='button';el.dataset.pad=id;
    if(id==='menu')el.id='padMenu';
    el.setAttribute('aria-label',title);
    el.innerHTML=symbol?icon(symbol):'';
    if(id==='stick')el.innerHTML='<i></i><b></b>';
    else if(id==='health')el.innerHTML='<span>✚</span><b>100</b><small>HP</small><i></i>';
    else if(id==='map')el.innerHTML+='<span>小地图</span>';
    else if(id==='mode')el.innerHTML='<span>全自动</span>';
    else if(slots.includes(id)){
      const gun=loadout[slots.indexOf(id)],label=gun.melee?'':gun.mag+'/'+gun.stock;
      el.classList.add('pad-slot');el.innerHTML+='<span>'+title+'</span><b>'+label+'</b>';
    }else if(['use','scan','shrink','grow'].includes(id))el.innerHTML+='<span>'+({use:'交互',scan:'扫描'}[id]||title)+'</span>';
    grid.append(el);choice.add(new Option(title,id));
  }
  function place(id){
    const {x,y,size,alpha,hidden}=props(id),el=nodes[id],m=meta;
    const [, , , ,w,h]=specs[id],scale=id==='menu'?clamp(m.u,37/39,54/39):m.u;
    const u=Math.min(scale*size/100,m.w/w,m.h/h);
    const width=Math.max(31,w*u),height=Math.max(id==='health'?23:31,h*u);
    const left=m.left+clamp(m.w*x/100-width/2,0,m.w-width);
    const top=m.top+clamp(m.h*y/100-height/2,0,m.h-height);
    const style=el.style;
    style.width=width+'px';style.height=height+'px';style.left=left+'px';style.top=top+'px';
    style.fontSize=clamp(12*u,9,22)+'px';
    style.setProperty('--opacity',alpha/100);
    el.classList.toggle('pad-hidden',hidden);
    boxes[id]={left,top,width,height,alpha:hidden?0:alpha/100};
  }
  function placeAll(){for(const id of ids)place(id)}
  function resize(){
    const m=meta,s=getComputedStyle($('padInsets'));
    const edge=['Top','Right','Bottom','Left'].map(side=>parseFloat(s['padding'+side])||0);
    m.rotated=innerHeight>innerWidth;
    m.width=Math.max(innerWidth,innerHeight);m.height=Math.min(innerWidth,innerHeight);
    if(m.rotated)edge.push(edge.shift());
    [m.top,m.right,m.bottom,m.left]=edge.map(n=>Math.max(4,n));
    m.w=m.width-m.left-m.right;m.h=m.height-m.top-m.bottom;
    m.u=clamp(Math.min(m.w/820,m.h/370),.68,1.48);
    document.documentElement.classList.toggle('pad-rotated',m.rotated);
    const css=document.documentElement.style;
    for(const k of ['width','height','left','right','top','bottom'])css.setProperty('--pad-'+k,m[k]+'px');
    css.setProperty('--pad-unit',m.u+'px');
    placeAll();
  }
  function point(e){
    return meta.rotated?{x:e.clientY,y:meta.height-e.clientX}:{x:e.clientX,y:e.clientY};
  }
  function resetQuestion(){
    clearTimeout(resetTimer);resetTimer=null;$('padReset').textContent='重置布局';
  }
  function mark(id){
    resetQuestion();
    selected=id;choice.value=id;
    for(const code of ids)nodes[code].classList.toggle('pad-picked',id===code);
    const p=props(id);hide.checked=p.hidden;hide.disabled=id==='menu';
    for(const slider of [size,opacity]){
      slider.value=slider===size?p.size:p.alpha;
      slider.nextElementSibling.value=slider.value+'%';
      slider.style.setProperty('--fill',100*(slider.value-slider.min)/(slider.max-slider.min)+'%');
    }
    help.textContent=id==='menu'?'拖动齿轮调整位置。设置键不能隐藏。':
      p.hidden?'已隐藏，取消勾选即可恢复。':'拖动按键调整位置，收起面板可编辑中央区域。';
  }
  // Make a control dropped under the top bar reachable on the next edit.
  // Use landscape coordinates here even when the editor is rotated.
  function uncover(id){
    const b=boxes[id],x=b.left+b.width/2;
    const overlap=Math.abs(x-meta.width/2)<(tools.offsetWidth+b.width)/2+4&&b.top<meta.top+tools.offsetHeight+36;
    tools.classList.toggle('aside',overlap);
    tools.classList.toggle('end',overlap&&x<meta.width/2);
  }
  function profile(i){
    draft.active=i;
    profiles.forEach((el,j)=>el.setAttribute('aria-pressed',i===j));
    placeAll();mark(selected);uncover('menu');
  }
  function change(){
    Object.assign(props(selected),{size:+size.value,alpha:+opacity.value,hidden:selected!=='menu'&&hide.checked});
    place(selected);mark(selected);
  }
  size.oninput=opacity.oninput=hide.onchange=change;
  choice.onchange=()=>{mark(choice.value);uncover(selected)};
  for(const el of profiles)el.onclick=()=>profile(+el.dataset.profile);
  $('padReset').onclick=()=>{
    if(!resetTimer){
      $('padReset').textContent='确认重置';
      help.textContent='再次点按恢复当前预设，其他布局不变。';
      resetTimer=setTimeout(()=>mark(selected),3000);return;
    }
    draft.layouts[draft.active]=defaults(draft.active);profile(draft.active);
  };
  function fold(value){
    tools.classList.toggle('folded',value);
    $('padFold').setAttribute('aria-expanded',!value);
    $('padFold').setAttribute('aria-label',value?'展开工具栏':'收起工具栏');
  }
  $('padFold').onclick=()=>fold(!tools.classList.contains('folded'));
  function grab(e){
    if(!draft||drag||e.button!==0)return;
    const el=e.target.closest('[data-pad]');if(!el)return;
    e.preventDefault();mark(el.dataset.pad);
    const {x,y}=point(e),box=boxes[selected];
    drag={x,y,id:e.pointerId,box};
    el.setPointerCapture(e.pointerId);
  }
  function move(e){
    if(!drag||e.pointerId!==drag.id)return;
    const p=point(e),{x,y,box}=drag,m=meta;
    const at=props(selected);
    at.x=100*clamp(box.left+box.width/2+p.x-x-m.left,box.width/2,m.w-box.width/2)/m.w;
    at.y=100*clamp(box.top+box.height/2+p.y-y-m.top,box.height/2,m.h-box.height/2)/m.h;
    tools.classList.add('dragging');place(selected);
  }
  function drop(e){
    if(!drag||(e&&e.pointerId!==drag.id))return;
    drag=null;tools.classList.remove('dragging');
    if(selected==='menu')uncover(selected);
  }
  const preview=$('padPreview');
  // A fast drag is entirely ours. Suppress the browser's inertial scroll
  // gesture so the next tap on the edit bar isn't consumed as a stop.
  preview.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
  preview.addEventListener('pointerdown',grab);
  preview.addEventListener('pointermove',move);
  for(const event of ['pointerup','pointercancel','lostpointercapture'])preview.addEventListener(event,drop);
  function edit(){
    if(editor.open)return;
    const name={core:'art',yard:'yardArt',duel:'duelArt'}[$('home').dataset.map];
    $('padBackdrop').src=$(name).src||$('still').src;
    draft=JSON.parse(JSON.stringify(saved));
    preview.append(grid);fold(false);
    grid.className='';
    for(const id of ids){
      const el=nodes[id];el.hidden=false;el.classList.remove('lit','pressed','running');
    }
    nodes.map.querySelector('span').textContent='小地图';
    nodes.use.querySelector('span').textContent='交互';
    nodes.scan.querySelector('span').textContent='扫描';
    for(const id of ['shrink','grow'])nodes[id].querySelector('span').textContent=specs[id][0];
    nodes.mode.querySelector('span').textContent='全自动';
    editor.showModal();resize();profile(draft.active);
  }
  function finish(commit){
    if(!draft)return;
    resetQuestion();drop();
    if(commit){
      saved=draft;
      try{localStorage.setItem(key,JSON.stringify(saved));saveStatus('已保存到本机')}
      catch{saveStatus('当前浏览器无法保存，仅本次有效')}
    }
    draft=null;
    surface.prepend(grid);placeAll();nodes[selected].classList.remove('pad-picked');
    editor.close();$('padBackdrop').removeAttribute('src');
  }
  $('padCancel').onclick=()=>finish(false);
  $('padSave').onclick=()=>finish(true);
  editor.oncancel=e=>{e.preventDefault();finish(false)};
  $('panel').addEventListener('close',()=>finish(false));
  return {nodes,boxes,meta,point,edit,resize,profile:()=>profiles[saved.active].textContent};
}
