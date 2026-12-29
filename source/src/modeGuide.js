'use strict';
// Each mode can be skipped independently. Reading a guide from the pause
// menu must never start a new match or disconnect the current player.
function createModeGuide($,key,world,patterns,aimToggle){
 const dialog=$('modeBrief'),skip=$('skipMode'),accept=$('modeContinue');
 const slots=createGameLoadout(),art={core:'art',yard:'yardArt',duel:'duelArt'};
 const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
 const row=(symbol,title,copy,attr='')=>'<div class="mode-line">'+icon(symbol)+'<div><h4>'+title+
   (attr?'<span>'+attr+'</span>':'')+'</h4><p>'+copy+'</p></div></div>';
 // Only fixed strings and numeric gameplay stats are used for markup.
 // Current key labels are inserted as text after building the layout.
 const k=id=>'<kbd data-control="'+id+'"></kbd>';
 const touch=document.documentElement.dataset.edition==='mobile';
 const storageKey=kind=>(touch?'orbital.mobile.guide.':'orbital.guide.')+kind+'.v1';
 function render(kind,context){
   const team=kind==='team',hard=kind==='hard',map=world(),base=!map.arena,guest=context==='joined';
   dialog.dataset.map=map.id;
   const tile=$({core:'mapCore',yard:'mapYard',duel:'mapDuel'}[map.id]);
   const {shield,heavy,flame}=hard?mission.hardPatterns:patterns,bonus=slots[3].headBonus;
   $('modeArt').src=$(art[map.id]).src||tile.querySelector('img').src;
   $('modePlace').textContent=tile.querySelector('strong').textContent+'　/　'+(team?'2–8 人组队':hard?guest?'好友合作':'单人 / 1–4 人合作':'普通 · 单人挑战');
   $('modeTitle').textContent=team?'玩家对战':hard?'人机对战 · 困难':'人机对战';
   $('modeGoal').textContent=team?'击败对手得 1 分。先达目标分数或到时领先的队伍获胜，同分平局。':
     hard?'清除 '+mission.count(map)+' 名守卫。每局位置随机，敌人会在各自区域巡逻，发现你更快，开火更快、更准。':
     '清除'+(base?'核心区':'全图')+'的 '+map.spawns.length+' 名守卫，用时越短越好。';
   $('modeLeft').textContent=team?'组队与计分':'行动要领';
   $('modeRight').textContent=team?'对战技巧':base?'特殊兵种':'地图提示';
   const tactical=touch?'点倍率键选 1.25×，开镜后用镭射据枪。':k('KeyC')+' 切换 1.25× 镭射据枪，再按返回原倍率。';
   const wheel='滚轮切枪，AWM 开镜时滚轮变倍。';
   const pump=touch?'点 KRM 换霰弹枪，再点当前武器可检视。':k('Digit5')+' KRM-262 霰弹枪，'+k('KeyY')+' 检视武器。'+wheel;
   const recovery='用 AWM 或霰弹枪每击杀 1 名敌人，回复 '+killHeal+' 点生命。';
   const perk='<br>拉栓、换弹时可疾跑，拉栓时也能滑铲。霰弹枪可装 '+slots[4].cap+' 发，每发 '+slots[4].pellets+' 颗弹丸。换弹时可开火打断。游击技能在击杀后加速 '+rushPercent+'，持续 '+guerrilla.duration+' 秒，有 '+Math.round(guerrilla.chance*100)+'% 概率回填 1 发。';
   const gear=touch?row('target','切换装备','AWM 支持 3.5× 和 7.25×。'+tactical+'<br>'+pump+perk):row('keys','切换装备',
     k('Digit1')+' M14，'+k('Digit2')+' P9，'+k('Digit3')+' 切刀，'+k('Digit4')+' AWM。<br>'+tactical+'<br>'+pump+perk);
   const catchTip=touch?'在空中贴近箱沿，正对箱子再点一次跳跃才能抓边。只推摇杆不会自动攀爬。':
     '在空中贴近箱沿，正对箱子再按一次 '+k('Space')+' 才能抓边。按住不放不会自动攀爬。';
   const climb=row('climbIcon','攀爬与探头',(touch?'靠近低栏或矮箱点跳跃翻越。用左右探头键观察拐角，前推摇杆疾跑时点蹲下滑铲。':'靠近矮箱或低栏，按 '+k('Space')+' 攀上或翻越。按住 '+k('KeyQ')+' 或 '+k('KeyE')+' 向左或向右探头。')+catchTip);
   const supplies=row('aid','回血与补弹',(hard?'每局随机刷新 '+mission.supplyCount(map)+' 个绿色补给箱。每个最多回复 '+mission.supplyHp+' 点生命，补满所有枪的弹匣和备弹。':'靠近绿色补给箱，血包自动回满生命，同时补满备用弹药。')+'按 '+k('KeyR')+' 换弹。<br>'+recovery);
   const chart=touch?'轻点小地图查看全图':'按住 '+k('Tab')+' 查看地图';
   const glassGuide='浮力二楼、蓝室和离心的蓝纹玻璃可以打碎。先破窗，再射击。';
   const pipeGuide='随身带有三种通道卡。靠近西区大门、一员闸门、二员小屋内的读卡器或东区吊桥，'+
     (touch?'点「刷卡」':'按 '+k('KeyF')+' 刷卡')+'。一员和二员共用员工通道卡，分开刷。二员出门踩箱上黄管。'+glassGuide;
   if(team){
     $('modeBasics').innerHTML=
       row('squad',guest?'已加入房间':'和朋友开一局',guest?'选择橙队或蓝队，等待房主开始。房主可调整地图、目标分数、时长和生命上限。':
        '房主可设置地图、分数、时长和生命上限。发邀请链接或 8 位邀请码，双方各有一人就能开局。')+
       row('target','可选 · 大头模式','头部初始 2.5 倍，击杀 +0.5，阵亡 −0.5。超过初始后每长大 0.5 倍，当前生命和上限增加基础值的 3%，最多加 30%。20 秒无击杀后每秒缩小 0.05 倍，额外上限随之回落。头部最小 1 倍，增长无上限。')+
       row('respawnIcon','复活与保护','阵亡 3 秒后满血复活，保护持续 2 秒，开火会提前解除。打开菜单时对局继续。')+
       row('mapIcon','出生点与战绩','橙队从'+(map.arena?.bases[0]||'黑室一楼')+'出发，蓝队从'+(map.arena?.bases[1]||'浮力一楼')+'出发。'+chart+'和战绩。'+(base?'中控桥上步行过河，桥下按 '+k('KeyF')+' 乘滑索。'+pipeGuide+'南广场通往中心花园，向西去码头，上桥沿轨道向西南去发射区，穿过桥下通道向东南去丢包点。':''));
     $('modeRules').innerHTML=
       row('radarIcon','透视扫描','每 30 秒获得 1 次，可累积。按 '+k('KeyG')+' 隔墙标红其他玩家（含队友）4 秒。被扫描时会收到提示。')+
       climb+row('target','命中伤害','M14 身体 '+slots[0].roomHit+'，爆头 '+slots[0].roomHead+'。'+(touch?'近战刀':k('Digit3')+' 切刀，')+'命中 '+slots[2].roomHit+'。<br>'+
        (touch?'AWM':k('Digit4')+' AWM')+' 身体 '+slots[3].roomHit+'，爆头 '+slots[3].roomHead+'。'+tactical+'<br>'+recovery+'<br>'+pump+perk);
   }else{
     $('modeBasics').innerHTML=supplies+gear+row('mapIcon','寻找剩余守卫',chart+'和剩余守卫。'+(base?
       (touch?'点楼层号切层，':'滚轮切换楼层，')+'靠近黄梯或滑索按 '+k('KeyF')+' 上下，途中再按可换向。浮力实验池通往离心，蓝室后门通往黑室。南北广场附近有 3 名屋顶狙击兵。'+glassGuide:'靠近矮箱按 '+k('Space')+' 攀爬。'));
     if(hard){
       $('modeBasics').innerHTML=
         row('squad',guest?'已加入小队':'单人或组队',guest?'与队友一起清场。每人一条命，阵亡后可观战，全队阵亡则失败。':'可设血量和出发位置。选「好友合作」后发链接或邀请码，全队从同一区域出发。阵亡后可观战，全队阵亡则失败。')+
         supplies+row('mapIcon','查找目标',chart+'和守卫。'+(base?'从上层走中控桥，或在桥下按 '+k('KeyF')+' 乘滑索过河。经沙地、二员到工业区。'+pipeGuide+'沿罐装区西侧的东区吊桥向西南走到发射区，桥下可去花园和水平试车间。发射区与码头有双向滑索，从码头向北，沿南坡返回离心。':'留意身后和两翼。'))+
         row('keys','武器切换',touch?'点武器栏切刀或换枪，AWM 支持三档倍率。':k('Digit3')+' 切刀，'+k('Digit4')+' AWM，'+k('Digit5')+' 霰弹枪。'+k('KeyV')+' 切换倍率。'+wheel);
     }
     if(base){
       $('modeRules').innerHTML=
         row('shieldIcon',shield.name,(hard?'约每 '+shield.period.toFixed(2):'每 '+shield.period)+' 秒连射 7 发，每发 '+shield.damage+' 伤害。蓝框表示命中盾面，橙色菱形表示命中观察窗，对盾造成 '+shield.visor+' 倍伤害。','护盾 '+shield.capacity)+
         row('helmetIcon',heavy.name,(hard?'预热 '+heavy.wind+' 秒后持续扫射约 '+heavy.live.toFixed(1)+' 秒。':'预热后持续连射。')+'命中头部造成 '+heavy.head+' 倍伤害，AWM 爆头可造成 '+headFactor(heavy.head,bonus)+' 倍伤害。',heavy.hp+' HP')+
         row('flameIcon',flame.name,'爆头伤害 '+flame.head+' 倍。近身会持续喷火。着火后每秒失去 '+mission.burnDamage(hard)+' 点生命，按 '+k('KeyF')+'，2 秒后扑灭。',flame.hp+' HP')+
         row('target','屋顶狙击兵','南北两侧屋顶都有哨位。看见镜片闪光就躲进掩体，等枪响后再还击。','3 名');
     }else{
       $('modeRules').innerHTML=(map.yard?
         row('pin','穿过集装箱','南北闸之间有四条穿箱通道。地图上的青色箭头标出了通道位置。')+
         row('climbIcon','登上箱顶','先爬上矮货垛，再靠近相邻的单层集装箱按 '+k('Space')+'，就能登顶。'):
         row('pin','日晷庭院','中庭开阔，南北两道挡墙遮住出生点。东西两侧各有一个矮箱。'+(hard?'补给位置看小地图。':'拱廊旁有补给。'))+
         row('climbIcon','从掩体侧面观察',touch?'靠近挡墙使用左右探头键，观察墙后再开火。':'靠近挡墙，按住 '+k('KeyQ')+' 向左探头或 '+k('KeyE')+' 向右探头。松开按键收回。'))+
         row('target','爆头与变倍','AWM 爆头倍率再乘 '+bonus+'，按 '+k('KeyV')+' 切换 3.5×、7.25× 和 1.25×。');
     }
     if(hard){
       $('modeRules').innerHTML=row('target','太刀忍者',(base?'其中 2 名蹲守拐角，靠近会遭偷袭。':'')+'1.5 倍步速追击，2 倍步速翻滚和突刺。横移躲刀，AWM 命中躯干可一枪击杀。','共 '+mission.ninjaCount(map)+' 名 · 突刺 '+patterns.ninja.damage+' 伤害')+$('modeRules').innerHTML;
     }
   }
   if(!team)$('modeBasics').insertAdjacentHTML('beforeend',row('climbIcon','空中攀爬',catchTip));
   $('modeBasics').insertAdjacentHTML('beforeend',row('squad','变身技能',
     (touch?'点「缩小」':k('KeyO')+' 缩小')+'至 ⅓，移速变为 '+formSkill.shrinkSpeed+' 倍。'+(touch?'点「巨化」':k('KeyP')+' 巨化')+'至 2.5 倍，跳跃高度变为 '+map.jump.giantHeight+' 倍，生命和上限变为 5 倍，移速降低 30%。每次持续 '+formSkill.duration+' 秒，两种技能从发动起各自冷却 '+formSkill.cooldown+' 秒。变身结束后可使用另一种就绪的技能，巨化结束按剩余生命比例还原。'));
   const bar=[[['KeyW','KeyA','KeyS','KeyD'].map(k).join(''),'移动'],[k('Mouse0'),'开火'],[k('Mouse2'),aimToggle()?'点击开镜':'按住开镜'],
     [k('Space'),'跳跃 / 攀爬'],[k('ShiftLeft')+' → '+k('ControlLeft'),'疾跑滑铲'],team?[k('KeyR'),'换弹']:[k('KeyV'),'切换倍率']];
   $('modeKeys').innerHTML=touch?'<span>左手控制移动</span><span>右侧滑屏瞄准</span><span>按住开火键可拖动压枪</span><span>点齿轮调整键位</span>':bar.map(([buttons,label])=>'<span>'+buttons+' '+label+'</span>').join('');
   for(const el of dialog.querySelectorAll('kbd'))el.textContent=key(el.dataset.control);
   accept.querySelector('strong').textContent=context==='review'?'返回指南':guest?'返回房间':team?'创建或加入房间':hard?'单人开始':'开始行动';
 }
 const hp=$('opHp'),coop=$('coopStart');
 function validate(){
   const v=hp.valueAsNumber;
   const valid=Number.isInteger(v)&&v>=1&&v<=9999;
   hp.setAttribute('aria-invalid',String(!valid));
   $('opLimit').textContent=valid?'1–9999 HP':'请输入 1–9999 的整数';
   accept.disabled=coop.disabled=!valid;
   $('opLess').disabled=valid&&v===1;$('opMore').disabled=valid&&v===9999;
   return valid;
 }
 hp.oninput=validate;
 for(const [id,delta] of [['opLess',-50],['opMore',50]])$(id).onclick=()=>{
   const n=Number.isFinite(hp.valueAsNumber)?Math.round(hp.valueAsNumber):mission.defaultHp;
   hp.value=Math.max(1,Math.min(9999,n+delta));validate();
 };
 function dismiss(){if(dialog.open)dialog.close()}
 function open(kind,proceed,context='entry'){
   let skipNext=false;
   try{skipNext=localStorage.getItem(storageKey(kind))==='1'}catch{}
   if(skipNext&&kind!=='hard'&&context!=='review'){proceed?.();return}
   skip.checked=skipNext;
   render(kind,context);
   dialog.dataset.kind=kind;dialog.dataset.context=context;
   const setup=kind==='hard'&&context==='entry';
   skip.parentElement.hidden=kind==='hard';
   $('opConfig').hidden=coop.hidden=!setup;
   accept.disabled=false;
   if(setup){
     const entry=$('opStart');
     entry.options[0].textContent=mission.startLabel(world().id);
     if(!validate()){hp.value=mission.defaultHp;validate()}
     const go=online=>{if(!validate())return;dismiss();proceed(hp.valueAsNumber,online,entry.value==='random')};
     accept.onclick=()=>go(false);coop.onclick=()=>go(true);
   }else accept.onclick=()=>{
     if(kind!=='hard')try{localStorage.setItem(storageKey(kind),skip.checked?'1':'0')}catch{}
     dismiss();proceed?.();
   };
   if(!dialog.open)dialog.showModal();
   $('modeScroll').scrollTop=0;
   accept.focus({preventScroll:true});
 }
 $('modeClose').onclick=dismiss;
 for(const button of document.querySelectorAll('[data-mode-help]')){
   button.onclick=()=>open(button.dataset.modeHelp,null,'review');
 }
 function refresh(){
   if(dialog.open&&dialog.dataset.context==='joined'&&dialog.dataset.map!==world().id)render(dialog.dataset.kind,'joined');
 }
 return {open,dismiss,refresh};
}
