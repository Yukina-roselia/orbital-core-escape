'use strict';
function createControls($,panel){
  const {layout,values:pref,guide,show,gyro}=createTouchSettings($,panel);
  const frames=createTouchFrames($('padFPS'));
  const {nodes,boxes,meta:m,point}=layout,surface=$('touchSurface'),grid=$('padGrid');
  const fingers=new Map(),held=new Set();
  const titles={KeyO:'缩小',KeyP:'巨化',KeyF:'交互',KeyG:'扫描',Space:'跳跃',Tab:'小地图',KeyR:'换弹键',KeyV:'倍率键',KeyC:'模式键',KeyQ:'左探头',KeyE:'右探头'};
  const label=id=>titles[id]||id;
  const action=raw=>raw==='ShiftRight'?'ShiftLeft':raw==='ControlRight'?'ControlLeft':raw;
  function press(raw){
    const id=action(raw);
    if(held.has(id))return;
    held.add(id);return id;
  }
  function release(raw){const id=action(raw);if(held.delete(id))return id}
  const knob=nodes.stick.querySelector('b'),buttons=Object.keys(nodes).filter(id=>id.startsWith('slot'));
  const captions={},numbers={};
  for(const [key,el] of Object.entries(nodes)){
    captions[key]=el.querySelector('span');
    numbers[key]=el.querySelector('b');
  }
  const updateText=(el,value)=>{const s=String(value);if(el.textContent!==s)el.textContent=s};
  const visible=(el,on)=>{if(el.hidden===!!on)el.hidden=!on};
  const lights={};
  function lit(key,on){
    if(lights[key]!==!!on)nodes[key].classList.toggle('lit',lights[key]=!!on);
  }
  const nav=$('padMapNav'),floors=[...nav.querySelectorAll('[data-level]')];
  const score=$('padScore'),net=$('padMeta'),feed=$('padFeed'),status=$('padStatus');
  let api,active=false,x=0,z=0,run=false,cruise=false,stick=null,fireCount=0,scoreStyle='';
  let swipe=null,lean=null;
  const hpTitle=nodes.health.querySelector('small');
  function stopStick(){
    x=z=0;run=cruise=false;stick=null;
    knob.style.transform=nodes.stick.style.transform='';
    nodes.stick.classList.remove('running','pressed');
  }
  function clear(){
    held.clear();fingers.clear();stopStick();fireCount=0;lean=swipe=null;
    for(const el of Object.values(nodes))el.classList.remove('pressed');
  }
  function axis(id){
    if(id==='KeyW')return Math.max(0,cruise?1:z);
    if(id==='KeyS')return Math.max(0,-z);
    if(id==='KeyA')return Math.max(0,-x);
    if(id==='KeyD')return Math.max(0,x);
    if(id==='ShiftLeft')return run||cruise?1:0;
    return 0;
  }
  function resize(){
    const w=Math.max(innerWidth,innerHeight),h=Math.min(innerWidth,innerHeight);
    if(active&&(w!==m.width||h!==m.height||m.rotated!==(innerHeight>innerWidth)))api.reset();
    layout.resize();
  }
  function setActive(value){
    active=value;surface.hidden=!value;
    frames.reset();
    surface.classList.toggle('half-move',pref.floating===2);
    if(value){resize();grid.classList.remove('dead')}
    gyro.play(value?api:null);
  }
  function joystick(pt){
    const dx=pt.x-stick.cx,dy=pt.y-stick.cy,dist=Math.hypot(dx,dy);
    // Enlarging the hit target should not lengthen a thumb stroke.
    const rim=boxes.stick.width*.37,radius=Math.min(rim,34*m.u);
    const k=Math.min(dist,rim)/(dist||1),forward=-dy/(dist||1);
    const force=Math.max(0,Math.min(1,(dist/radius-.05)/.95));
    // At 50% keep the original start/release distances. Move both
    // thresholds together, with a gap to avoid flicker when holding still.
    const threshold=radius*(1.17+(50-pref.sprint)*.0114);
    const auto=pref.autoRun&&forward>.73&&dist>threshold*(run ? .97/1.17 : 1);
    if(forward*force<.35)stick.manualRun=false;
    run=!!(stick.manualRun||auto);
    const strength=auto&&threshold<radius?1:force;
    x=dx/(dist||1)*strength;z=forward*strength;
    stick.dx=dx*k;stick.dy=dy*k;stick.moved=true;
  }
  function beginStick(e,pt){
    if(stick)return;
    cruise=false;
    const b=boxes.stick,cx=b.left+b.width/2,cy=b.top+b.height/2;
    stick={id:e.pointerId,cx,cy};
    if(pref.floating){
      // The initial contact is neutral even if the thumb starts at an edge.
      stick.cx=pref.floating===2?pt.x:Math.max(m.left+b.width*.34,Math.min(m.width-m.right-b.width*.34,pt.x));
      stick.cy=pref.floating===2?pt.y:Math.max(m.top+b.height*.34,Math.min(m.height-m.bottom-b.height*.34,pt.y));
      nodes.stick.style.transform='translate('+(stick.cx-cx)+'px,'+(stick.cy-cy)+'px)';
    }
    nodes.stick.classList.add('pressed');joystick(pt);
  }
  function look(dx,dy){
    const a=api.state(),scoped=api.aim()||a.ads>.62;
    const scope=!scoped?'hip':a.slot!==3?'dot':a.zoom===1.25?'scope125':a.zoom===7.25?'scope725':'scope35';
    const fire=fireCount>0;
    const value=pref[fire?'fire'+scope[0].toUpperCase()+scope.slice(1):scope];
    const k=Math.PI*2*value/(100*m.width);
    api.look(dx*k,dy*k*pref[fire?'fireVertical':'vertical']/100);
  }
  function tap(code){api.press(code);api.release(code)}
  function switchLean(code){
    if(lean)api.release(lean);
    if(code===lean){lean=null;return}
    lean=code;api.press(code);
  }
  function stopCrouch(){if(held.has('ControlLeft'))api.release('ControlLeft')}
  function command(f,a){
    switch(f.key){
      case 'fire':case 'leftFire':
        if(!a.weapons[a.slot].pump&&!a.weapons[a.slot].optic)cruise=false;
        if(++fireCount===1)api.press('Mouse0');
        f.turn=f.key==='fire'&&pref.dragFire;
        break;
      case 'aim':
        cruise=false;api.press('Mouse2');f.turn=pref.dragAim;break;
      case 'left':case 'right': {
        const code=f.key==='left'?'KeyQ':'KeyE';
        if(pref.lean)switchLean(code);
        else{f.release=code;api.press(code)}
        f.turn=pref.dragAim;break;
      }
      case 'run':
        if(cruise){cruise=false;return}
        if(a.p.prone)tap('KeyZ');stopCrouch();
        if(api.aim()&&api.options().aimMode)tap('Mouse2');
        if(stick){
          run=stick.manualRun=!stick.manualRun;
          nodes.stick.classList.toggle('running',run);
        }else cruise=true;
        break;
      case 'crouch':
        if(held.has('ControlLeft'))stopCrouch();
        else{
          api.press('ControlLeft');
          if(a.p.slide)stopCrouch();
        }
        cruise=false;
        break;
      case 'prone':stopCrouch();cruise=false;tap('KeyZ');break;
      case 'jump':
        if(a.p.prone){tap('KeyZ');break}
        if(held.has('ControlLeft')){stopCrouch();break}
        tap('Space');break;
      case 'use':cruise=false;tap('KeyF');break;
      case 'scan':tap('KeyG');break;
      case 'shrink':tap('KeyO');break;
      case 'grow':tap('KeyP');break;
      case 'reload':tap('KeyR');break;
      case 'mode':tap((a.swapT?a.newSlot:a.slot)===3?'KeyV':'KeyC');break;
      case 'look':f.turn=true;break;
      default:if(buttons.includes(f.key)){
        const slot=buttons.indexOf(f.key);
        tap(slot===(a.swapT?a.newSlot:a.slot)?'KeyY':'Digit'+(slot+1));
      }
    }
  }
  function start(e){
    if(!active||e.button!==0||fingers.has(e.pointerId))return;
    e.preventDefault();
    const a=api.state(),target=e.target.closest('button');
    if(target===nodes.menu){api.pause();return}
    if(a.bigMap){
      if(target?.dataset.level)tap('Digit'+target.dataset.level);
      else if(target===$('padCloseMap'))api.release('Tab');
      return;
    }
    let key=target?.dataset.pad;
    if(key==='map'){api.reset();api.press('Tab');return}
    if(a.hp<=0||a.complete)return;
    const pt=point(e);
    // Only choose a role on contact. Crossing the centre with either thumb
    // must not switch roles, and action buttons always win over free space.
    if(pref.floating===2&&(!key||key==='health'||key==='stick')){
      key=pt.x<m.width/2?'stick':'look';
    }else if(!key||key==='health'){
      const home=boxes.stick;
      const side=home.left+home.width/2<m.width/2?pt.x<m.width*.41:pt.x>m.width*.59;
      key=pref.floating&&side&&pt.y>m.height*.28&&!stick&&!nodes.stick.classList.contains('pad-hidden')?'stick':'look';
    }
    if(key==='look'&&swipe!==null||key==='stick'&&stick)return;
    for(const active of fingers.values())if(active.key===key)return;
    const f={key,x:pt.x,y:pt.y,time:e.timeStamp};
    fingers.set(e.pointerId,f);
    try{surface.setPointerCapture(e.pointerId)}catch{}
    if(key==='stick'){beginStick(e,pt);return}
    if(key==='look')swipe=e.pointerId;
    else nodes[key].classList.add('pressed');
    command(f,a);
  }
  function sample(f,e,now){
    const dt=e.timeStamp-f.time;
    if(!(dt>=0)||dt===0&&f.raw&&e.type==='pointermove')return;
    const pt=point(e);
    if(!Number.isFinite(pt.x+pt.y))return;
    f.time=e.timeStamp;f.raw=e.type==='pointerrawupdate';
    if(pt.x===f.x&&pt.y===f.y)return;
    if(stick?.id===e.pointerId)joystick(pt);
    else if(f.turn){
      // A cancelled contact can report the screen origin on lift. A
      // discontinuity or a backlog must rebase the finger, not spin aim.
      const dx=pt.x-f.x,dy=pt.y-f.y;
      if(now-f.time<150&&Math.max(Math.abs(dx),Math.abs(dy))<m.width*(dt<12 ? .21 : .36)&&
         !(e.type==='pointerup'&&e.clientX===0&&e.clientY===0))look(dx,dy);
    }
    f.x=pt.x;f.y=pt.y;
  }
  function move(e){
    const f=fingers.get(e.pointerId);if(!active||!f||e.timeStamp<f.time)return;
    // Retain fast swipes during slow frames. A second frame-aligned event
    // must never replay the raw samples that have already been integrated.
    const now=performance.now(),batch=f.turn&&e.type!=='pointerup'&&e.getCoalescedEvents?.();
    if(batch?.length>1){
      for(const part of batch)sample(f,part,now);
    }else sample(f,e,now);
  }
  function end(e){
    if(e.type==='lostpointercapture'&&e.target!==surface)return;
    const f=fingers.get(e.pointerId);if(!f)return;
    if(e.type==='pointerup'&&f.turn)move(e);
    fingers.delete(e.pointerId);
    nodes[f.key]?.classList.remove('pressed');
    if(stick?.id===e.pointerId)stopStick();
    if(swipe===e.pointerId)swipe=null;
    if((f.key==='fire'||f.key==='leftFire')&&--fireCount===0)api.release('Mouse0');
    if(f.key==='aim')api.release('Mouse2');
    if(f.release)api.release(f.release);
  }
  surface.addEventListener('pointerdown',start);
  if('onpointerrawupdate' in window)surface.addEventListener('pointerrawupdate',move,{passive:true});
  surface.addEventListener('pointermove',move,{passive:true});
  for(const kind of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(kind,end);
  // Gesture capture is scoped to gameplay. Dialog scrolling and range inputs
  // keep native behaviour, even if the user has disabled fullscreen.
  for(const el of [surface,$('padEditor')])el.addEventListener('contextmenu',e=>e.preventDefault());
  surface.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
  const clock=s=>Math.floor(s/60).toString().padStart(2,'0')+':'+Math.floor(s%60).toString().padStart(2,'0');
  function scoreboard(a,v){
    const style=v?'team':'solo';
    if(scoreStyle!==style){
      scoreStyle=style;score.className=style;
      score.innerHTML=v?'<b></b><span></span><b></b>':'<span>清除守卫</span><b></b><small></small>';
    }
    const [left,mid,right]=score.children;
    const link=(v||a.party)?.network;
    const path=link?.mode==='relay'?'中继':link?.mode==='mixed'?'混合':link?.mode==='direct'?'直连':'测速';
    const timing=link?.ms!=null?' · '+path+' '+Math.round(link.ms)+' ms':'';
    if(v){
      updateText(left,v.scores[0]);updateText(right,v.scores[1]);updateText(mid,clock(Math.ceil(v.remaining)));
      updateText(net,(v.team?'蓝队':'橙队')+(v.bigHead?' · 大头 ×'+Number(a.headScale.toFixed(2)):' · '+v.kills+' 击败')+timing);
      net.classList.toggle('blue',!!v.team);
    }else{
      updateText(left,a.party?'困难合作':a.hard?'困难清剿':'清除守卫');
      updateText(mid,a.kills+' / '+a.bots.length);updateText(right,clock(a.missionTime??a.t));
      if(a.party){
        updateText(net,'小队 '+a.party.players.filter(q=>q.hp).length+' / '+a.party.players.length+' 存活 · '+a.party.kills+' 击败'+timing);
        net.classList.add('blue');
      }
    }
    visible(net,v||a.party);visible(feed,a.feed>0);
    if(a.feed>0)updateText(feed,a.feedText);
  }
  function update(a,here,floor){
    if(!active)return;
    const {p,pvp:v}=a;
    if(stick?.moved){
      knob.style.transform='translate3d('+stick.dx+'px,'+stick.dy+'px,0)';
      nodes.stick.classList.toggle('running',run);
      stick.moved=false;
    }
    visible(grid,!a.bigMap);visible(status,!a.bigMap);visible(nav,a.bigMap);
    if(a.bigMap){
      for(const b of floors){
        visible(b,!api.level().arena);
        b.classList.toggle('lit',+b.dataset.level===(a.mapFloor||floor));
      }
      return;
    }
    scoreboard(a,v);
    grid.classList.toggle('dead',a.hp<=0);
    updateText(captions.map,here);
    const fraction=Math.max(0,a.hp/(a.maxHp||100));
    if(numbers.health.textContent!==String(Math.ceil(a.hp))||nodes.health.dataset.max!==String(a.maxHp||100)){
      nodes.health.style.setProperty('--hp',100*fraction+'%');
      nodes.health.dataset.max=a.maxHp||100;
      nodes.health.classList.toggle('low',fraction<.35);updateText(numbers.health,Math.ceil(a.hp));
    }
    updateText(hpTitle,v?.shield>0?'保护 '+Math.ceil(v.shield)+'s':p.slide?'滑铲':p.prone?'卧倒':p.low>.6?'蹲伏':v?.bigHead?'/ '+a.maxHp:'HP');
    lit('aim',api.aim());lit('run',a.sprint>.5||cruise);
    lit('left',held.has('KeyQ'));lit('right',held.has('KeyE'));
    lit('crouch',held.has('ControlLeft')||!!p.slide);lit('prone',p.prone);lit('jump',a.mantleHint);
    const gun=a.weapons[a.slot];
    visible(nodes.aim,!gun.melee);visible(nodes.mode,!gun.melee&&!gun.pump);visible(nodes.reload,!gun.melee);
    lit('reload',a.reload>=0||!gun.mag&&gun.stock>0);
    updateText(captions.mode,gun.optic?a.zoom+'×':gun.auto?'全自动':'单点');
    lit('mode',gun.optic&&a.zoom===1.25);
    for(let i=0;i<buttons.length;i++){
      const k=buttons[i],g=a.weapons[i];
      lit(k,i===(a.swapT?a.newSlot:a.slot));
      if(!g.melee)updateText(numbers[k],g.mag+'/'+g.stock);
    }
    const remaining=Math.ceil(formTime(a));
    for(const id of ['shrink','grow']){
      const form=id==='shrink'?-1:1,on=a.form===form,cd=Math.ceil(formWait(a,form));
      lit(id,on);
      updateText(captions[id],on?Math.max(1,remaining)+'s':cd>0?cd+'s':id==='shrink'?'缩小':'巨化');
    }
    visible(nodes.scan,!!v);
    if(v){
      lit('scan',v.scans>0||v.reveal>0);
      updateText(captions.scan,v.reveal>0?'扫描中':v.scans?'×'+v.scans:Math.ceil(v.chargeIn)+'s');
    }
    const level=api.level(),riding=p.climb||p.ride;
    let use='';
    if(a.burn)use=a.douse?'扑火中':'扑火';
    else if(riding)use='换向';
    else if(!level.arena){
      if(level.lab.ladder.near(p)||level.east.machine?.near(p))use='爬梯';
      else if(level.extra.nearRope(p))use='滑索';
      else if(level.extra.north?.staffGate?.near(p.x,p.y,p.z))use='刷卡';
    }
    visible(nodes.use,!!use);
    if(use){updateText(captions.use,use);lit('use',true)}
  }
  const touch={
    attach(game){api=game;resize();if(!document.documentElement.requestFullscreen)$('full').hidden=true},
    get width(){return m.width},get height(){return m.height},get mapBox(){return boxes.map},
    get mapEdge(){return Math.max(m.left,m.right)+56},get top(){return m.top},
    // CSS score strip + optional team and kill rows, without reading layout
    // from the DOM while the canvas is being painted.
    statusBottom(team,showFeed){
      const em=Math.min(17,Math.max(11,12*m.u));
      return m.top+5+2.36*em+(Number(!!team)+Number(!!showFeed))*(3+1.84*.94*em);
    },
    guide,resize,setActive,axis,update,frames
  };
  resize();
  return {touch,show,label,slots:n=>buttons.slice(0,n).join(' / '),press,release,clear};
}
