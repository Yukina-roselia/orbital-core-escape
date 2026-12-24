'use strict';
function createTouchSettings($,panel){
  const key='orbital.mobile.input.v1';
  const basics={floating:0,autoRun:1,lean:1,dragFire:1,dragAim:1};
  const sensitivity={hip:100,dot:63,scope125:80,scope35:28,scope725:14,vertical:88,
    fireHip:100,fireDot:63,fireScope125:80,fireScope35:28,fireScope725:14,fireVertical:105};
  const gyroSensitivity={gyroHip:150,gyroDot:120,gyroScope125:120,gyroScope35:42,gyroScope725:20,gyroVertical:100};
  const values={...basics,sprint:50,...sensitivity,...gyroSensitivity,gyroMode:0,gyroFlipX:0,gyroFlipY:0};
  const minimum=k=>k==='sprint'?0:5;
  const limit=k=>k==='sprint'?100:Object.hasOwn(gyroSensitivity,k)&&k!=='gyroVertical'?400:240;
  const rows=[
    ['hip','不开镜'],['dot','红点 / 机瞄'],['scope125','1.25 倍据枪'],['scope35','3.5 倍镜'],['scope725','7.25 倍镜'],['vertical','垂直系数']
  ];
  const toggles=[
    ['floating','移动方式','固定摇杆','跟手摇杆','左半屏移动'],['autoRun','前推摇杆','保持走路','自动疾跑'],
    ['lean','探头方式','按住探头','点击探头'],['dragFire','右开火键转向','关闭','开启'],
    ['dragAim','开镜与探头键转向','关闭','开启']
  ];
  let stored=false;
  try{
    const data=JSON.parse(localStorage.getItem(key)||'{}');
    for(const k of Object.keys(values)){
      const n=data?.[k];if(!Number.isInteger(n))continue;
      const toggle=Object.hasOwn(basics,k)||k.startsWith('gyroFlip')||k==='gyroMode';
      const max=k==='gyroMode'||k==='floating'?2:1;
      if(toggle?n>=0&&n<=max:n>=minimum(k)&&n<=limit(k))values[k]=n;
    }
    stored=true;
  }catch{}
  const prefs=$('options'),nav=prefs.querySelector('.prefs-nav');
  $('keyPrefs').remove();
  $('sens').closest('label').hidden=true;
  $('settingsTitle').textContent='设置';
  $('generalPrefs').insertAdjacentHTML('afterbegin',
    '<label>目标帧率<select id="frameRate" aria-describedby="frameNote">'+
    '<option value="60">60 帧</option><option value="90">90 帧</option><option value="120">120 帧</option></select></label>'+
    '<label>显示实时帧率<select id="showFps"><option value="0">关闭</option><option value="1">开启</option></select></label>'+
    '<small id="frameNote">实际帧率取决于屏幕、浏览器和设备性能。帧率不稳时，可把渲染精度调为「流畅」。</small>');
  nav.innerHTML='<button id="touchTab" aria-controls="touchPrefs">操作</button>'+
    '<button id="sensTab" aria-controls="touchSens">灵敏度</button>'+
    '<button id="gyroTab" aria-controls="touchGyro">陀螺仪</button>'+
    '<button id="generalTab" aria-controls="generalPrefs">画面与声音</button>';
  prefs.insertAdjacentHTML('afterbegin','<span id="saveState" role="status"></span>');
  nav.insertAdjacentHTML('afterend',
    '<div id="touchPrefs"><button id="keysTab" aria-haspopup="dialog" aria-controls="padEditor">'+
    '<svg><use href="#target"/></svg><strong>自定义键位</strong><span id="padProfile"></span><svg><use href="#arrow"/></svg></button>'+
    '<div id="touchModes"></div></div>'+
    '<div id="touchSens" hidden><div class="sens-blocks"></div>'+
    '<div class="sens-tail"><span>拖动滑杆或点数字输入 5%–240%。垂直系数只影响上下视角。</span>'+
    '<button class="quiet" id="resetSens">重置灵敏度</button></div></div>'+
    '<div id="touchGyro" class="sens-blocks" hidden>'+
      '<section class="gyro-control">'+
        '<div id="gyroModes" role="group" aria-label="陀螺仪模式">'+
          '<button data-gyro="0">关闭</button><button data-gyro="1">仅开镜</button><button data-gyro="2">始终开启</button>'+
        '</div>'+
        '<div id="gyroPreview"><span id="gyroScope"></span><button id="gyroZero" hidden>静置校准</button>'+
          '<i id="gyroDot" aria-hidden="true"><svg><use href="#padSight"/></svg></i></div>'+
        '<div class="gyro-info"><span id="gyroState" role="status"></span><button id="gyroRetry" hidden>重新检测</button></div>'+
        '<div class="gyro-flips"><button id="gyroFlipX">水平反转</button><button id="gyroFlipY">垂直反转</button></div>'+
      '</section>'+
      '<section id="gyroRanges"><h3><svg><use href="#padSight"/></svg>陀螺仪灵敏度<button id="resetGyro">恢复默认</button></h3></section>'+
      '<div class="gyro-help">点选一档倍率试瞄，拖动滑杆或点数字调整。垂直系数只影响上下瞄准。</div>'+
    '</div>');
  const output=$('saveState');
  const layout=createTouchLayout($,status);
  function status(message){
    output.textContent=message;
    $('padProfile').textContent=layout.profile()+'布局';
  }
  function save(){
    try{localStorage.setItem(key,JSON.stringify(values));stored=true;status('已自动保存')}
    catch{stored=false;status('仅本次有效')}
  }
  const modes=$('touchModes'),sprintPrefs=document.createElement('div');
  sprintPrefs.id='sprintPrefs';
  sprintPrefs.innerHTML='<small id="sprintHint"></small>';
  function hint(){
    $('sprintHint').textContent=values.autoRun?'数值越高，触发冲刺所需的前推距离越短。':'选择「自动疾跑」后生效，手动疾跑键不受影响。';
  }
  for(const [id,title,...options] of toggles){
    const el=document.createElement('label');
    const pick=document.createElement('select');
    pick.id='touch-'+id;el.append(title,pick);
    options.forEach((text,i)=>pick.add(new Option(text,i)));
    pick.value=values[id];pick.onchange=()=>{values[id]=+pick.value;hint();save()};
    modes.append(el);
    if(id==='autoRun')modes.append(sprintPrefs,$('aimMode').closest('label'));
  }
  const gyro=createTouchGyro($,panel,values,layout.meta,save);
  function syncRange(k,input,typing=false){
    input.value=values[k];
    const field=input.nextElementSibling.firstElementChild;
    if(!typing)field.value=values[k];
    input.style.setProperty('--fill',(values[k]-input.min)*100/(input.max-input.min)+'%');
  }
  function range(id,label,title){
    const row=document.createElement('div'),min=minimum(id),max=limit(id);
    row.className='sens-line';
    row.innerHTML='<label for="padSens-'+id+'">'+label+'</label><input type="range" id="padSens-'+id+'" min="'+min+'" max="'+max+'" step="1" aria-label="'+title+'">'+
      '<span class="sens-value"><input id="padNum-'+id+'" type="text" inputmode="numeric" maxlength="3" autocomplete="off" enterkeyhint="done" aria-label="'+title+'百分比">%</span>';
    const input=row.querySelector('input'),field=row.querySelector('[inputmode]');
    syncRange(id,input);
    input.oninput=()=>{values[id]=+input.value;syncRange(id,input);save()};
    field.onfocus=()=>field.select();
    field.oninput=()=>{
      field.value=field.value.normalize('NFKC').replace(/\D/g,'');
      const n=+field.value;
      if(field.value!==''&&n>=min&&n<=max){values[id]=n;syncRange(id,input,true);save()}
    };
    field.onblur=()=>{
      if(field.value!=='')values[id]=Math.max(min,Math.min(max,+field.value));
      field.value=values[id];syncRange(id,input);save();
    };
    field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();field.blur()}};
    return row;
  }
  sprintPrefs.prepend(range('sprint','冲刺灵敏度','冲刺灵敏度'));hint();
  $('padSens-sprint').setAttribute('aria-describedby','sprintHint');
  for(const kind of ['','fire','gyro']){
    const motion=kind==='gyro',fire=kind==='fire';
    const section=motion?$('gyroRanges'):document.createElement('section');
    if(!motion)section.innerHTML='<h3><svg><use href="#'+(fire?'padFire':'padSight')+'"/></svg>'+(fire?'开火灵敏度':'镜头灵敏度')+'</h3>';
    for(const [key,label] of rows){
      const id=kind?kind+key[0].toUpperCase()+key.slice(1):key;
      const row=range(id,label,(motion?'陀螺仪':fire?'开火':'镜头')+label);
      if(motion&&key!=='vertical'){
        row.onpointerdown=row.onfocusin=row.oninput=()=>gyro.scope(id,label);
      }
      section.append(row);
    }
    if(!motion)$('touchSens').firstElementChild.append(section);
  }
  $('resetGyro').onclick=()=>{
    Object.assign(values,gyroSensitivity);
    for(const k of Object.keys(gyroSensitivity))syncRange(k,$('padSens-'+k));
    gyro.reset();save();
  };
  $('resetSens').onclick=()=>{
    Object.assign(values,sensitivity);
    for(const k of Object.keys(sensitivity))syncRange(k,$('padSens-'+k));
    save();
  };
  // The general settings share the game renderer and mixer. Their reset
  // does not erase touch preferences or change the current aiming mode.
  $('reset').textContent='恢复画面与声音';
  const tabs=[...nav.children];
  function select(active){
    for(const button of tabs){
      button.setAttribute('aria-pressed',active===button);
      $(button.getAttribute('aria-controls')).hidden=button!==active;
    }
    gyro.preview(active===$('gyroTab'));
    panel.scrollTop=0;prefs.scrollTop=0;
    status(stored?'自动保存到本机':'仅本次有效');
  }
  for(const button of tabs)button.onclick=()=>select(button);
  $('keysTab').onclick=layout.edit;
  function show(edit){
    select(tabs[0]);if(edit)layout.edit();
  }
  function guide(room,map,hard){
    const list=[
      ['移动与疾跑',['拖动移动摇杆','在摇杆附近滑动','在左半屏空白处滑动'][values.floating]],
      ['对局设置','点齿轮打开菜单，可在自定义键位中移动齿轮'],
      ['瞄准与压枪','在右侧空白处滑动'],
      ['陀螺仪瞄准','在设置中开启，转动手机微调准星'],
      ['开火 / 挥刀','点按或按住子弹键'],
      ['开镜与收镜',+$('aimMode').value?'点击准镜键切换':'按住准镜键，松开收镜'],
      ['左右探头',values.lean?'点按切换，再点收回':'按住探头键，松开收回'],
      ['蹲下 / 滑铲','点蹲下，疾跑时滑铲'],
      ['跳跃 / 翻越','靠近障碍点跳跃'],
      ['切换装备 / 检视','点底部武器键切换，再点当前武器检视'],
      ['KRM-262 霰弹枪','近距离散射，逐发装填，有弹时可开火打断换弹'],
      ['切换射击模式 / 倍率','点武器栏旁的模式键'],
      ['AWM 战术据枪','点倍率键选 1.25×，再点开镜键用镭射瞄准'],
      ['整张地图','点小地图展开，点 × 关闭']
    ];
    if(!map.arena)list.push(['黄梯 / 滑索 / 扑火','用出现的手掌键，途中再点换向']);
    if(room)list.push(['扫描','点雷达键显示其他玩家 4 秒']);
    $('guide').querySelector('p').textContent='横放手机操作，'+(values.autoRun?'前推摇杆自动疾跑，冲刺灵敏度越高，所需距离越短。':'移动时点跑步键疾跑。')+
      '设置中的「操作」可切换左半屏移动、调整冲刺灵敏度和按键布局。';
    $('guide').querySelector('.tip').textContent=room?'打开菜单时对局继续。轻点“联机说明”查看规则。':hard?'困难模式有 '+mission.count(map)+' 名守卫，随机刷新 '+mission.supplyCount(map)+' 个补给箱。每个最多回复 '+mission.supplyHp+' 血并补满弹药。阵亡后可观战，联机时打开菜单对局继续。':'绿色补给箱能恢复生命和备用弹药。轻点“人机说明”查看目标和兵种。';
    $('bindings').replaceChildren();
    for(const [name,desc] of list){
      const row=document.createElement('div'),text=document.createElement('span');
      row.textContent=name;text.textContent=desc;row.append(text);$('bindings').append(row);
    }
  }
  show(false);
  return {values,layout,show,guide,gyro};
}
