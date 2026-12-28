'use strict';
// Read one motion stream only. During a slow frame Edge can combine a full
// flick into a single large delta. Inspect its samples before rejecting any
// jumps, so fast continuous movement keeps the player's exact sensitivity.
function listenMouseLook(view,enabled,turn){
  let start,last,x0,y0,pending;
  function reset(){
    start=performance.now();last=-Infinity;x0=y0=0;pending=false;
  }
  function sample(event,now){
    const x=event.movementX,y=event.movementY;
    if(!Number.isFinite(x+y)||(!x&&!y))return;
    const t=event.timeStamp>1e12?event.timeStamp-performance.timeOrigin:event.timeStamp;
    if(!Number.isFinite(t)||t<start-1||t<last||t<now-150)return;
    const peak=Math.max(Math.abs(x),Math.abs(y));
    if(peak>1536)return;
    const prior=Math.max(Math.abs(x0),Math.abs(y0));
    const continuous=t-last<28&&x*x0+y*y0>peak*prior*.5&&Math.min(peak,prior)*3>=Math.max(peak,prior);
    // An isolated recenter warp can be hundreds of pixels. Only that
    // exceptional sample waits for confirmation; ordinary aim never waits.
    if(continuous&&pending)turn(x0,y0);
    pending=!continuous&&peak>(t-start<48?96:192);
    if(!pending)turn(x,y);
    last=t;x0=x;y0=y;
  }
  reset();
  document.addEventListener('pointerlockchange',reset);
  const coalesced=typeof window.PointerEvent?.prototype.getCoalescedEvents==='function';
  document.addEventListener(coalesced?'pointermove':'mousemove',event=>{
    if(document.pointerLockElement!==view||document.hidden||!enabled()||
       event.pointerType&&event.pointerType!=='mouse')return;
    const now=performance.now(),batch=event.getCoalescedEvents?.();
    if(batch?.length>1){
      let moved=false;
      for(const part of batch){
        if(part.movementX||part.movementY){moved=true;sample(part,now)}
      }
      // Some implementations expose the relative movement on the parent
      // only when the cursor position is fixed by pointer lock.
      if(moved)return;
    }
    sample(event,now);
  },{passive:true});
  return reset;
}

// Commands use their original DOM codes as stable IDs. The gameplay loop
// sees commands only. Physical codes and preferences never go over the wire.
function createControls($,panel){
  const groups=[
    ['移动与姿态',[
      ['KeyW','前进'],['KeyS','后退'],['KeyA','向左移动'],['KeyD','向右移动'],
      ['ShiftLeft','疾跑'],['ControlLeft','蹲下 / 疾跑时滑铲'],['KeyZ','趴下 / 起身'],
      ['Space','跳跃 / 攀爬 / 翻栏'],['KeyQ','向左探头'],['KeyE','向右探头']
    ]],
    ['键盘视角',[
      ['ArrowUp','向上看'],['ArrowDown','向下看'],['ArrowLeft','向左看'],['ArrowRight','向右看']
    ]],
    ['战斗与装备',[
      ['Mouse0','开火 / 挥刀'],['Mouse2','开镜'],['KeyR','换弹'],['KeyC','开火模式 / AWM 战术据枪'],
      ['KeyV','切换倍率'],['Digit1','M14'],['Digit2','P9'],['Digit3','折光刀'],['Digit4','AWM'],
      ['Digit5','KRM-262 霰弹枪'],['KeyY','检视武器']
    ]],
    ['交互与对局',[
      ['KeyF','爬梯 / 滑索 / 扑火 / 刷卡'],['KeyG','扫描玩家'],['Tab','地图 / 战绩'],['KeyO','缩小身体'],['KeyP','巨化身体'],['KeyL','暂停 / 对战菜单']
    ]]
  ];
  const names=new Map(groups.flatMap(([,list])=>list)),buttons=new Map();
  const titles={ShiftLeft:'Shift',ControlLeft:'Ctrl',Space:'Space',Tab:'Tab',Enter:'Enter',Backspace:'退格',
    ArrowLeft:'←',ArrowUp:'↑',ArrowRight:'→',ArrowDown:'↓',Mouse0:'左键',Mouse1:'中键',
    Mouse2:'右键',Mouse3:'侧键 1',Mouse4:'侧键 2',Minus:'-',Equal:'=',Backquote:'`',
    BracketLeft:'[',BracketRight:']',Backslash:'\\',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',
    Home:'Home',End:'End',Insert:'Ins',Delete:'Del',PageUp:'PgUp',PageDown:'PgDn',CapsLock:'Caps',
    NumpadAdd:'N+',NumpadSubtract:'N−',NumpadMultiply:'N×',NumpadDivide:'N÷',NumpadDecimal:'N.',NumpadEnter:'N↵'};
  const normalize=k=>k==='ShiftRight'?'ShiftLeft':k==='ControlRight'?'ControlLeft':k;
  const supported=k=>typeof k==='string'&&(Object.hasOwn(titles,k)||/^(Key[A-Z]|Digit\d|Numpad\d|F[1-9]|F10)$/.test(k));
  const title=k=>titles[k]??k.replace(/^(Key|Digit)/,'').replace(/^Numpad/,'N');
  const store='orbital.controls.v1';
  const actions=new Map(),buttonsFor=new Map(),held=new Map();
  const label=id=>buttonsFor.has(id)?title(buttonsFor.get(id)):id;
  const slots=(n,sep=' / ')=>Array.from({length:n},(_,i)=>label('Digit'+(i+1))).join(sep);
  function assign(id,physical){
    const old=buttonsFor.get(id);
    if(old)actions.delete(old);
    buttonsFor.set(id,physical);actions.set(physical,id);
  }
  function restore(data){
    actions.clear();buttonsFor.clear();
    // Old saves used P for the pause menu. Keep any custom binding.
    if(data&&data.KeyL==null&&data.KeyP!=null){
      data={...data,KeyL:data.KeyP==='KeyP'?undefined:data.KeyP,KeyP:undefined};
    }
    // Reserve existing bindings first, then place newly added actions.
    const add=[];
    for(const id of names.keys()){
      if(data&&['Digit5','KeyY','KeyL','KeyO','KeyP'].includes(id)&&data[id]==null){add.push(id);continue}
      const code=data?.[id]??id;
      if(!supported(code)||actions.has(code))return restore(null);
      assign(id,code);
    }
    for(const id of add){
      const keys=[id,...(id==='Digit5'?['Digit6','Digit7']:['KeyT','KeyI','KeyU','KeyJ','KeyK','KeyH','KeyX','KeyV','KeyR']),...names.keys()];
      assign(id,keys.find(k=>!actions.has(k)&&(k===id||!add.includes(k))));
    }
  }
  try{restore(JSON.parse(localStorage.getItem(store)))}catch{restore(null)}
  // Keep left/right modifiers interchangeable even if both are held.
  function press(raw){
    const id=actions.get(normalize(raw));
    if(!id||held.has(raw))return;
    const already=[...held.values()].includes(id);
    held.set(raw,id);return already?undefined:id;
  }
  function release(raw){
    const id=held.get(raw);held.delete(raw);
    return id&&![...held.values()].includes(id)?id:undefined;
  }

  const roots=$('keyGroups'),hint=$('keyHint'),swap=$('swapKeys'),cancel=$('cancelKey'),note=$('keyNote');
  const defaultHint='点击要修改的键位，再按键盘或鼠标键。更改会保存在此浏览器。';
  let pending='',conflict=null,discardMouse=-1,discardClick=false;
  const mouse=e=>'Mouse'+e.button;
  const eat=e=>{e.preventDefault();e.stopImmediatePropagation()};
  function sync(){
    for(const [id,b] of buttons){
      const active=pending===id,changed=buttonsFor.get(id)!==id;
      b.classList.toggle('modified',changed);
      b.classList.toggle('pending',active);
      b.classList.toggle('occupied',conflict?.other===id);
      b.setAttribute('aria-pressed',String(active));
      b.setAttribute('aria-label',names.get(id)+'，'+(active?'等待输入':label(id)));
      b.querySelector('kbd').textContent=active?conflict?title(conflict.code):'请按键':label(id);
    }
    $('ruleScanKey').textContent=$('roomScanKey').textContent=label('KeyG');
    const aim=$('aimMode').options;
    aim[0].textContent=label('Mouse2')+'按住开镜';
    aim[1].textContent=label('Mouse2')+'点击开镜';
    swap.hidden=!conflict;cancel.hidden=!pending;
    note.classList.toggle('listening',!!pending);
  }
  function end(text=defaultHint){
    conflict=null;pending='';hint.textContent=text;sync();
  }
  function save(text){
    try{localStorage.setItem(store,JSON.stringify(Object.fromEntries(buttonsFor)))}
    catch{text+=' · 浏览器未允许保存，仅本次生效'}
    end(text);
  }
  function capture(code){
    if(code==='Escape'){end();return}
    code=normalize(code);
    if(!supported(code)){
      hint.textContent='这个键不可用，请换一个键。按 Esc 取消。';return;
    }
    const other=actions.get(code);
    if(other===pending){end();return}
    if(other){
      conflict={other,code};
      hint.textContent=title(code)+' 已用于「'+names.get(other)+'」，与「'+names.get(pending)+'」交换键位？';
      sync();return;
    }
    const id=pending;
    assign(id,code);save('已设置　'+names.get(id)+'　'+label(id));
  }
  function show(open){
    end();$('keyPrefs').hidden=!open;$('generalPrefs').hidden=open;
    $('keysTab').setAttribute('aria-pressed',String(open));
    $('generalTab').setAttribute('aria-pressed',String(!open));
    panel.classList.toggle('editing-keys',open);
    roots.scrollTop=0;panel.scrollTop=0;
  }
  for(let i=0;i<groups.length;i++){
    const [name,items]=groups[i];
    if(i%2===0)roots.append(document.createElement('div'));
    const section=document.createElement('section'),head=document.createElement('h3');
    head.textContent=name;section.append(head);
    for(const [id,caption] of items){
      const button=document.createElement('button'),tag=document.createElement('kbd');
      button.dataset.key=id;button.textContent=caption;button.append(tag);
      button.onclick=()=>{
        pending=id;conflict=null;
        hint.textContent='为「'+caption+'」按下新键，或按 Esc 取消。';sync();
      };
      section.append(button);buttons.set(id,button);
    }
    roots.lastElementChild.append(section);
  }
  $('keysTab').onclick=()=>show(true);$('generalTab').onclick=()=>show(false);
  $('resetKeys').onclick=()=>{restore(null);save('已恢复全部默认键位')};
  cancel.onclick=()=>end();
  swap.onclick=()=>{
    if(!conflict||!pending)return;
    const id=pending,{other,code}=conflict,old=buttonsFor.get(id);
    // The two bindings change together. Do not leave stale reverse entries.
    buttonsFor.set(other,old);buttonsFor.set(id,code);actions.set(old,other);actions.set(code,id);
    save('已交换　'+names.get(id)+' '+label(id)+'　·　'+names.get(other)+' '+label(other));
  };
  window.addEventListener('keydown',e=>{
    if(!pending||!panel.open)return;
    eat(e);if(e.repeat)return;
    if(conflict){
      if(e.code==='Escape')end();
      else if(e.code==='Enter')swap.click();
      return;
    }
    capture(e.code);
  },true);
  window.addEventListener('mousedown',e=>{
    discardClick=false;
    if(!pending||conflict||!panel.open)return;
    if(e.button===0&&e.target.closest?.('#cancelKey,#generalTab,#keysTab,#resetKeys,.close'))return;
    eat(e);discardMouse=e.button;discardClick=e.button===0;capture(mouse(e));
  },true);
  window.addEventListener('mouseup',e=>{
    if(discardMouse===e.button){eat(e);discardMouse=-1}
  },true);
  window.addEventListener('click',e=>{
    if(discardClick&&e.detail){discardClick=false;eat(e)}
  },true);
  for(const type of ['auxclick','contextmenu'])window.addEventListener(type,e=>{
    if(panel.open&&!$('keyPrefs').hidden)eat(e);
  },true);
  panel.addEventListener('cancel',e=>{if(pending){e.preventDefault();end()}});
  panel.addEventListener('close',()=>{discardClick=false;discardMouse=-1;end()});
  window.addEventListener('blur',()=>{if(pending)end()});
  end();
  let resetLook;
  return {show,label,slots,press,release,
    listenMouse(view,enabled,turn){resetLook=listenMouseLook(view,enabled,turn)},
    clear(){held.clear();resetLook?.()}
  };
}
