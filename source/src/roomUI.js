'use strict';
function createRoomUI({create,join,team,start,leave,configure,explain,dismiss,setRoomMode}){
 const $=id=>document.getElementById(id);
 const panel=$('roomPanel'),name=$('roomName'),code=$('roomCode'),status=$('roomStatus');
 const manual=$('roomManual'),startButton=$('roomStart');
 const network=$('roomNetwork'),note=$('roomNote'),share=$('roomShare');
 const privacy='优先 P2P 直连，失败时使用加密中继。仅邀请信任的好友。';
 const meters=new Map();
 let coopHp=0,randomStart=false,state=null,message='',copyTimer,revision=0,autoJoin='',explainInvite=false;
 function randomName(){
   const tags=['猎户','流星','星环','云雀','天鹰','星尘','极光','彗星','远航','天琴'];
   return tags[Math.floor(Math.random()*tags.length)]+Math.floor(100+Math.random()*900);
 }
 function readCode(text){
   let value=String(text||'').normalize('NFKC').trim();
   const fragment=value.match(/(?:^|#)join=([^#&?]+)/i);
   if(fragment)value=fragment[1];
   value=value.replace(/^(?:邀请|房间)码\s*:?\s*/,'').replace(/[\s-]/g,'').toUpperCase();
   return /^[A-HJ-NP-Z2-9]{8}$/.test(value)?value:'';
 }
 function pretty(value){return value.slice(0,4)+' '+value.slice(4)}
 function notice(text){say(text,'error')}
 function say(text,kind=''){
   clearTimeout(copyTimer);copyTimer=0;
   status.dataset.kind=kind;status.textContent=text;
 }
 function phase(next,title){
   const form=next==='form',waiting=next==='waiting';
   panel.dataset.phase=next;
   const host=next==='lobby'&&state?.id===state?.host;
   share.hidden=!host;
   if(next!=='lobby'&&note.parentNode!==panel)$('roomActions').before(note);
   note.textContent=form?privacy:host?'同一个邀请码可供多人使用。房主离开后，房间解散。':'房主负责对局。房主离开后，房间解散。';
   $('roomTitle').textContent=title;
   const coop=state?!!state.coop:!!coopHp;
   panel.classList.toggle('cooperative',coop);
   $('roomRules').hidden=!form||coop;
   $('coopRules').hidden=!form||!coop;
   $('coopSetup').hidden=!coop||next!=='lobby';
   if(form){
     $('roomCreate').querySelector('strong').textContent=coop?'创建合作房间':'创建房间';
     if(coop)$('coopRules').textContent='1–4 人组队　·　玩家血量上限 '+coopHp+' HP　·　每人一条命';
   }
   $('roomOptions').hidden=next!=='lobby';
   $('roomForm').hidden=!form;
   $('roomConnected').hidden=form||waiting;
   $('roomTeams').hidden=next!=='lobby';
   $('roomActions').hidden=form;
   note.hidden=waiting;
   $('roomLeave').textContent=waiting?'取消连接':'离开房间';
   $('roomClose').setAttribute('aria-label',form?'关闭':$('roomLeave').textContent);
   startButton.hidden=!host;
 }
 function display(focus){
   if(!panel.open){panel.showModal();setRoomMode?.(true)}
   if(focus){
     if(focus===name&&matchMedia('(pointer: coarse)').matches)focus=$('roomTitle');
     focus.focus({preventScroll:true});panel.scrollTop=0;
     if(focus===name)name.select();
   }
 }
 function form(errorText=''){
   explainInvite=false;
   revision++;state=null;manual.hidden=true;autoJoin='';
   phase('form',coopHp?'困难合作':'玩家对战');
   $('roomJoin').textContent=errorText&&code.value?'重试加入':'加入房间';
   $('roomForm').classList.toggle('has-code',!!code.value.trim());
   name.removeAttribute('aria-invalid');code.removeAttribute('aria-invalid');
   say(errorText,errorText?'error':'');
   display(code.value?code:name);
 }
 function open(hp=0,random=false){
   coopHp=hp;randomStart=random;
   if(state){display($('roomTitle'));return}
   if(!panel.open)form();
 }
 function hide(){
   explainInvite=false;dismiss();
   revision++;clearTimeout(copyTimer);copyTimer=0;manual.hidden=true;
   if(panel.open)panel.close();
 }
 function clear(){
   hide();state=null;message='';setRoomMode?.(false);
   autoJoin=code.value=manual.value='';
   meters.clear();network.textContent=$('roomNumber').textContent=$('roomKey').textContent='';
   delete network.dataset.network;
   for(const i of [0,1])$('roomRoster'+i).replaceChildren();
   if(/^#(?:join|room|direct)=/i.test(location.hash)){
     try{history.replaceState(history.state,'',location.pathname+location.search)}catch{}
   }
 }
 function exit(){
   const connected=!!state||panel.dataset.phase==='waiting';
   clear();
   if(connected)leave();
 }
 function waiting(text){
   revision++;state=null;manual.hidden=true;
   phase('waiting','正在连接');
   say(text||'正在连接房间…');
   display($('roomTitle'));
 }
 function error(text,retry){
   code.value=readCode(retry);
   form(text||'连接失败，请重试。');
 }
 function reach(step){
   if(!panel.open)return;
   if(panel.dataset.phase==='waiting'){
     const steps={
       online:'正在寻找房间…',found:'已找到房间，正在交换连接地址…',
       testing:'房主已确认，正在测试直连…',again:'首次直连未成功，正在自动重试…',
       testingAgain:'房主已确认，正在重新测试直连…',
       relay:'直连未成功，正在自动连接加密中继…',
       relayAgain:'正在重试加密中继，无需重新输入邀请码…'
     };
     say(steps[step]||'正在尝试其他连接…');
   }else if(editable()){
     network.dataset.network=step;
     network.textContent=step==='online'?'可邀请':step==='retry'?'邀请重连中':'准备邀请中';
   }
 }
 function routeNote(){
   if(panel.dataset.phase!=='lobby')return;
   const relay=[...meters.values()].find(item=>item.dataset.route==='relay'&&item.dataset.reason);
   const hint=relay&&(state.id===state.host?relay.dataset.name+' · ':'')+relay.dataset.reason;
   // The actions stay visible on short screens even while the roster scrolls.
   const actions=$('roomActions');
   if(hint&&note.parentNode!==actions)actions.prepend(note);
   else if(!hint&&note.parentNode===actions)actions.before(note);
   const line=hint||note.dataset.normal;
   if(line&&note.textContent!==line)note.textContent=line;
 }
 function quality(key,ms,path,hint=''){
   const item=meters.get(key);if(!item||!panel.open)return;
   item.dataset.slow=ms>=190?'yes':'no';
   item.dataset.route=path||'direct';
   item.dataset.reason=hint;
   item.title=hint||'与'+item.dataset.name+'的往返延迟';
   routeNote();
   item.textContent=(path==='relay'?'中继 ':path==='checking'?'测速 ':'直连 ')+ms+' ms';
 }
 function roster(players,index){
   const list=$('roomRoster'+index),button=$('roomTeam'+index);
   const mine=players.some(p=>p.id===state.id);
   $('roomCount'+index).textContent=players.length+' / 4';
   const rows=[];
   for(let i=0;i<4;i++){
     const p=players[i],li=document.createElement('li');
     if(p){
       li.dataset.player=p.id;
       const nick=document.createElement('bdi');nick.textContent=p.name;nick.title=p.name;li.append(nick);
       if(p.id!==state.id&&(state.id===state.host||p.id===state.host)){
         const meter=meters.get(p.id)||document.createElement('span');meter.className='room-rtt';
         if(!meter.textContent)meter.textContent='测速中';
         meter.dataset.name=p.id===state.host?'房主':p.name;
         meter.title=meter.dataset.reason||'与'+meter.dataset.name+'的往返延迟';
         meters.set(p.id,meter);li.append(meter);
       }
       if(p.id===state.host||p.id===state.id){
         const tag=document.createElement('small');
         tag.textContent=p.id===state.host?(p.id===state.id?'房主 · 我':'房主'):'我';
         li.append(tag);
       }
     }else li.textContent='空位';
     rows.push(li);
   }
   list.replaceChildren(...rows);
   button.disabled=mine||players.length>=4;
   button.textContent=mine?'当前队伍':players.length>=4?'队伍已满':index===0?'加入橙队':'加入蓝队';
 }
 const standardNote=$('ruleNote').textContent;
 const fields=[$('roomGoal'),$('roomDuration'),$('roomMaxHp')];
 const editable=()=>state&&state.host===state.id&&panel.dataset.phase==='lobby';
 function updateButtons(){
   for(const field of fields){
     const [less,more]=field.parentNode.querySelectorAll('button');
     less.disabled=!editable()||field.valueAsNumber<=+field.min;
     more.disabled=!editable()||field.valueAsNumber>=+field.max;
   }
 }
 function ruleError(){
   let message='';
   fields.forEach(field=>{
     const n=field.valueAsNumber;
     const valid=Number.isInteger(n)&&n>=+field.min&&n<=+field.max;
     if(valid)field.removeAttribute('aria-invalid');
     else{
       field.setAttribute('aria-invalid','true');
       if(!message)message=field.getAttribute('aria-label')+'请输入 '+field.min+' 至 '+field.max+' 的整数。';
     }
   });
   return message;
 }
 function syncRules(fresh){
   const values=[state.goal,state.duration/60,state.maxHp],host=editable();
   $('roomOptions').classList.toggle('readonly',!host);
   const id=state.mapId||'core';
   const bases=id==='duel'?['南庭','北庭']:id==='yard'?['南闸','北闸']:['黑室一楼','浮力一楼'];
   $('roomMap').value=id;$('roomMap').disabled=!host;
   const style=$('roomStyle');
   style.hidden=!!state.coop;style.disabled=!host||!!state.coop;
   style.value=state.bigHead?'big':'normal';
   $('ruleNote').textContent=state.bigHead?'初始 2.5 倍，击杀 +0.5，阵亡 −0.5。超过初始后每长大 0.5 倍，生命 +3%，最多 +30%。20 秒无击杀开始缩小。':standardNote;
   $('roomOptions').classList.toggle('big-head',!!state.bigHead);
   $('roomOptionTitle').textContent=state.coop?'行动设置':'对战规则';
   $('roomStart').querySelector('strong').textContent=state.coop?'开始行动':'开始对战';
   $('pad0').previousSibling.textContent=state.coop?'行动小队':'橙队';
   $('roomRoster0').setAttribute('aria-label',state.coop?'小队成员':'橙队成员');
   $('roomMaxHp').closest('.rule').querySelector('label').firstChild.textContent=state.coop?'玩家血量上限':'血量上限';
   if(state.coop){
     const entry=$('roomEntry');
     entry.options[0].textContent=mission.startLabel(id);
     entry.value=state.randomStart?'random':'fixed';entry.disabled=!host;
     const count=mission.totals[id];
     $('coopGoal').textContent='全队清除 '+count+' 名守卫。每人一条命，阵亡后可观战，全员阵亡则失败。';
   }
   $('pad0').textContent=state.coop?(state.randomStart?'随机出生':mission.startLabel(id)):bases[0];$('pad1').textContent=bases[1];
   $('ruleOwner').textContent=host?'房主可修改 · 自动同步':'由房主设置';
   fields.forEach((field,i)=>{
     field.readOnly=!host;field.tabIndex=host?0:-1;
     if(fresh||!host)field.value=values[i];
   });
   updateButtons();
 }
 function editRules(){
   if(!editable())return;
   updateButtons();
   const error=ruleError();
   if(error){startButton.disabled=true;say(error,'error');copyTimer=0;return}
   const [goal,minutes,maxHp]=fields.map(f=>f.valueAsNumber);
   if(configure({goal,duration:minutes*60,maxHp,bigHead:$('roomStyle').value==='big',mapId:$('roomMap').value,randomStart:$('roomEntry').value==='random'})===false){
     // An older guest may lack the selected health rules or the north map.
     // Restore all controls to the room's last accepted settings immediately.
     syncRules(true);return;
   }
   startButton.disabled=!!state.preparing||!state.coop&&!state.players.some(q=>q.team!==state.team);
   if(!copyTimer)say(message,'ready');
 }
 $('roomStyle').onchange=$('roomMap').onchange=$('roomEntry').onchange=editRules;
 for(const field of fields){
   field.addEventListener('input',editRules);
   field.addEventListener('focus',()=>{if(editable())field.select()});
   field.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();editRules();field.blur()}});
   const rule=field.closest('.rule');
   for(const btn of rule.querySelectorAll('button'))btn.onclick=()=>{
     if(!editable())return;
     const n=Number.isFinite(field.valueAsNumber)?Math.round(field.valueAsNumber):+field.defaultValue;
     field.value=Math.max(+field.min,Math.min(+field.max,n+Number(btn.dataset.delta)*Number(rule.dataset.jump)));
     editRules();
   };
 }
 function show(next){
   const running=!!next.running;
   const changed=!state||state.code!==next.code||running!==(panel.dataset.phase==='running');
   const fresh=changed||state?.round!==next.round||panel.dataset.phase!=='lobby';
   if(changed){revision++;clearTimeout(copyTimer);copyTimer=0;manual.hidden=true}
   state=next;
   phase(running?'running':'lobby',running?'对战进行中':state.coop?'困难合作':'对战房间');
   const capacity=state.coop?4:8;
   $('roomNumber').textContent=state.players.length+' / '+capacity;
   const host=state.id===state.host,full=state.players.length>=capacity;
   share.hidden=running||!host||full;
   $('roomKey').textContent=host?pretty(state.code):'';
   if(changed){
     network.textContent='';delete network.dataset.network;
     if(host&&!running)reach('pending');
   }
   network.hidden=!host||full;
   if(full&&host){manual.hidden=true;note.textContent='房间已满。房主离开后，房间解散。'}
   if(running){
     message='对局仍在进行，可回到对局继续游戏。';
   }else{
     const teams=[0,1].map(i=>state.players.filter(p=>p.team===i));
     for(const key of meters.keys())if(!state.players.some(p=>p.id===key))meters.delete(key);
     teams.forEach(roster);
     note.dataset.normal=note.textContent;routeNote();
     syncRules(fresh);
     const ready=state.coop||teams.every(t=>t.length>0);
     startButton.disabled=!!state.preparing||!ready||state.host!==state.id;
     message=state.preparing?'等待所有玩家加载地图…':state.coop?(host?'分享邀请码或链接，队友到齐后开始行动。':'已加入行动小队，等待房主开始。'):!ready?(state.id===state.host&&state.players.length===1?'点击上方邀请码或「复制邀请链接」，发给朋友即可。':'双方各有至少 1 人即可开始。'):state.id===state.host?'双方已就绪，可开始对战。':'等待房主开始对战。';
   }
   const error=running?'':ruleError();
   if(error){startButton.disabled=true;say(error,'error');copyTimer=0}
   else if(!copyTimer)say(message,'ready');
   if(!running||panel.open)display(changed?$('roomTitle'):null);
   // An invitation still joins immediately. The briefing can be read while
   // waiting and must never obstruct the transition to a live round.
   if(!running&&(explainInvite||changed&&state.coop&&!host)){
     explainInvite=false;explain(null,!!state.coop);
   }
 }
 function connect(isJoin){
   if($(isJoin?'roomJoin':'roomCreate').disabled)return;
   const nick=name.value.trim().slice(0,12),number=readCode(code.value);
   const field=!nick?name:isJoin&&!number?code:null;
   if(field){
     field.setAttribute('aria-invalid','true');
     say(field===name?'请输入昵称。':'请输入 8 位邀请码，或粘贴完整邀请链接。','error');
     field.focus();field.select();return;
   }
   name.value=nick;
   try{localStorage.setItem('orbital.nickname',nick)}catch{}
   code.value=autoJoin='';
   waiting(isJoin?'正在连接邀请服务…':'正在本机创建房间…');
   if(isJoin)$('roomTitle').textContent='正在加入 '+pretty(number);
   try{if(isJoin)join(nick,number);else create(nick,coopHp,randomStart)}catch(e){error(e.message,isJoin?number:'')}
 }
 async function copy(link){
   if(!editable()||share.hidden)return;
   const rev=revision;
   const suffix=document.documentElement.dataset.edition==='mobile'?'mobile/':'';
   const address=location.protocol==='file:'?'https://yukina-roselia.github.io/orbital-core-escape/'+suffix:location.origin+location.pathname;
   const version=$('version').textContent.match(/[0-9.]+$/)[0];
   const text=link?address+'?v='+version+(state.mapId&&state.mapId!=='core'?'&map='+state.mapId:'')+'#join='+state.code:state.code;
   manual.hidden=true;
   try{await navigator.clipboard.writeText(text)}
   catch{
     if(rev!==revision||!panel.open||share.hidden)return;
     manual.value=text;manual.hidden=false;manual.focus();manual.select();
     say('已选中'+(link?'邀请链接':'邀请码')+'，请手动复制。');return;
   }
   if(rev!==revision||!panel.open||share.hidden)return;
   say((link?'邀请链接':'邀请码')+'已复制，发给所有要加入的朋友即可。','ready');
   copyTimer=setTimeout(()=>{copyTimer=0;say(message,'ready')},2800);
 }
 function onReady(){
   if(!autoJoin||!panel.open||$('roomJoin').disabled)return;
   const ticket=autoJoin;autoJoin='';
   code.value=ticket;connect(true);
 }
 function invited(){
   if(!/^#(?:join|room|direct)=/i.test(location.hash))return;
   const number=readCode(location.hash);
   // Keep the shared code out of page requests and browser history.
   try{history.replaceState(history.state,'',location.pathname+location.search)}catch{}
   if(state||$('home').hidden||panel.dataset.phase==='waiting'&&panel.open)return;
   if(!number){code.value='';form('链接无效或版本过旧，请向房主要新的邀请码。');return}
   dismiss();explainInvite=true;autoJoin=number;waiting('地图加载好后将自动加入。');
   $('roomTitle').textContent='正在加入 '+pretty(number);
   onReady();
 }
 try{name.value=(localStorage.getItem('orbital.nickname')||'').trim().slice(0,12)}catch{}
 if(!name.value)name.value=randomName();
 $('pvp').onclick=()=>explain(open);
 $('roomRandom').onclick=()=>{name.value=randomName();name.removeAttribute('aria-invalid')};
 $('roomCreate').onclick=()=>connect(false);
 $('roomForm').onsubmit=e=>{e.preventDefault();connect(true)};
 for(const field of [name,code])field.oninput=()=>{
   if(field===code)$('roomJoin').textContent='加入房间';
   field.removeAttribute('aria-invalid');
   $('roomForm').classList.toggle('has-code',!!code.value.trim());
   if(status.dataset.kind==='error')say('');
 };
 name.onkeydown=e=>{
   if(e.key==='Enter'&&!e.isComposing){
     e.preventDefault();
     if(!e.repeat)connect(!!code.value.trim());
   }
 };
 for(const i of [0,1])$('roomTeam'+i).onclick=()=>team(i);
 $('roomInvite').onclick=()=>copy(true);
 $('roomCopyCode').onclick=()=>copy(false);
 manual.onclick=()=>manual.select();
 startButton.onclick=()=>{
   if(!editable()||startButton.disabled||startButton.hidden)return;
   editRules();
   if(!startButton.disabled)start();
 };
 $('roomLeave').onclick=$('roomClose').onclick=exit;
 panel.oncancel=e=>{e.preventDefault();exit()};
 panel.onkeydown=e=>e.stopPropagation();
 panel.onclick=e=>{
   if(e.target!==panel||panel.dataset.phase!=='form')return;
   const r=panel.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)exit();
 };
 window.addEventListener('hashchange',invited);
 invited();
 return {waiting,show,error,hide,open,clear,onReady,reach,notice,quality};
}
