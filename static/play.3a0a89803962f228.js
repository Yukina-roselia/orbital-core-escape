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

;
'use strict';
// Only temporary WebRTC setup messages belong here. Game state, nicknames,
// rules, chat and inputs have no route through this interface.
function openRoomSignal(code,id,{packet,online,error}){
 const addresses=['wss://broker.emqx.io:8084/mqtt','wss://broker.connectmq.com:8084/mqtt'];
 const host=id==='host',encode=s=>new TextEncoder().encode(s),decoder=new TextDecoder();
 const clients=new Set(),routes=new Set();
 const validId=s=>typeof s==='string'&&/^[A-HJ-NP-Z2-9]{16}$/.test(s);
 const validBody=s=>typeof s==='string'&&s.length<=4096&&/^[A-Za-z0-9_-]+$/.test(s);
 const validRescue=s=>typeof s==='string'&&/^[A-HJ-NP-Z2-9]{16}[01]$/.test(s);
 let closed=false,key,prefix,second,gotOffer=false;
 // A public topic contains neither the code nor the encryption key.
 // Separate halves of the derived material address and encrypt the room.
 async function init(){
   if(!globalThis.crypto?.subtle)throw Error();
   const material=await crypto.subtle.importKey('raw',encode(code),'PBKDF2',false,['deriveBits']);
   const bytes=new Uint8Array(await crypto.subtle.deriveBits({
     name:'PBKDF2',hash:'SHA-256',salt:encode('orbital-core/invitation/18'),iterations:180000
   },material,384));
   prefix='oce18/'+Array.from(bytes.subarray(0,16),v=>v.toString(16).padStart(2,'0')).join('')+'/';
   key=await crypto.subtle.importKey('raw',bytes.subarray(16),'AES-GCM',false,['encrypt','decrypt']);
   if(closed)return;
   start(addresses[0]);
   // The lobby also listens on a second service for friends on networks
   // that cannot reach the first. A guest uses it only on a slow/failing join.
   second=setTimeout(()=>{if(!closed&&(host||!gotOffer))start(addresses[1])},host?300:800);
 }
 function valid(kind,guest,body,fromHost){
   if(!validId(guest))return false;
   if(fromHost){
     if(kind==='bridge')return typeof body==='string'&&/^[A-HJ-NP-Z2-9]{16}[01]\.[a-zA-Z0-9_-]{1,64}\.[A-HJ-NP-Z2-9]{16}\.[A-HJ-NP-Z2-9]{32}$/.test(body);
     if(kind==='relayOnly')return validId(body);
     if(kind==='failed')return validRescue(body);
     if(kind==='seen'||kind==='unavailable')return body==='0'||body==='1';
     return kind==='offer'?validBody(body):kind==='full'&&body==='';
   }
   if(kind==='rescue')return validRescue(body);
   if(kind==='cancel')return validId(body);
   if(kind==='again')return body==='1';
   return kind==='answer'?validBody(body):kind==='knock'&&body==='';
 }
 async function send(route,kind,guest,body=''){
   if(closed||!routes.has(route)||!valid(kind,guest,body,host)||(!host&&guest!==id))return;
   const topic=encode(prefix+(host?guest:'host')),iv=crypto.getRandomValues(new Uint8Array(12));
   const encrypted=new Uint8Array(await crypto.subtle.encrypt(
     {name:'AES-GCM',iv,additionalData:topic},key,encode(JSON.stringify([kind,guest,body]))));
   if(!closed&&routes.has(route))route.publish(topic,iv,encrypted);
 }
 function start(address){
   if(closed||Array.from(clients).some(c=>c.address===address))return;
   let socket,retry,timeout,pulse,attempt=0,buf=new Uint8Array(),pending=0,lastAck=0;
   const topic=encode(prefix+id);
   const field=b=>[b.length>>8,b.length&255,...b];
   const route={address,close,publish:(to,iv,data)=>write(48,[...field(to),...iv,...data])};
   clients.add(route);
   function write(op,data){
     if(closed||socket?.readyState!==1||socket.bufferedAmount>65536)return;
     const head=[op];
     for(let n=data.length;;){
       const digit=n%128;n=Math.floor(n/128);head.push(digit+(n?128:0));if(!n)break;
     }
     const out=new Uint8Array(head.length+data.length);
     out.set(head);out.set(data,head.length);socket.send(out);
   }
   function close(){
     clearTimeout(retry);clearTimeout(timeout);clearInterval(pulse);
     routes.delete(route);
     if(socket){
       const ws=socket;socket=null;
       ws.onclose=ws.onmessage=ws.onerror=ws.onopen=null;
       if(ws.readyState===1)ws.send(Uint8Array.of(224,0));
       ws.close();
     }
   }
   function reconnect(){
     close();if(closed)return;
     online(routes.size);
     retry=setTimeout(connect,Math.min(12000,900*2**Math.min(attempt++,4)));
     if(!host&&address===addresses[0])start(addresses[1]);
   }
   async function handle(data,ws){
     if(pending>=24||data.length<32||data.length>4250)return;
     pending++;
     try{
       const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.subarray(0,12),additionalData:topic},key,data.subarray(12));
       if(closed||ws!==socket||!routes.has(route))return;
       const msg=JSON.parse(decoder.decode(clear));
       if(!Array.isArray(msg)||msg.length!==3)return;
       const [kind,guest,body]=msg;
       if(!valid(kind,guest,body,!host)||(!host&&guest!==id))return;
       if(kind==='offer')gotOffer=true;
       packet(kind,guest,body,route);
     }catch{/* Public topics may receive unrelated or unauthenticated frames. */}
     finally{pending--}
   }
   function dispatch(op,b){
     if(op===32){
       if(b.length!==2||b[1]!==0){reconnect();return}
       write(130,[0,1,...field(topic),0]);return;
     }
     if(op===144){
       if(b.length!==3||b[0]!==0||b[1]!==1||b[2]!==0){reconnect();return}
       if(routes.has(route))return;
       clearTimeout(timeout);attempt=0;lastAck=Date.now();routes.add(route);
       pulse=setInterval(()=>{
         if(Date.now()-lastAck>36000){reconnect();return}
         write(192,[]);
       },12000);
       online(routes.size);
       if(!host)send(route,'knock',id).catch(()=>{});
       return;
     }
     if(op===208){lastAck=Date.now();return}
     // Accept only non-retained QoS 0 publishes on this exact subscription.
     if(op!==48||!routes.has(route)||b.length<topic.length+30||b[0]*256+b[1]!==topic.length||
        !topic.every((v,i)=>b[2+i]===v))return;
     handle(b.subarray(topic.length+2),socket);
   }
   function read(chunk){
     if(!(chunk instanceof ArrayBuffer)||buf.length+chunk.byteLength>65536){reconnect();return}
     if(!buf.length)buf=new Uint8Array(chunk);
     else{
       const next=new Uint8Array(buf.length+chunk.byteLength);
       next.set(buf);next.set(new Uint8Array(chunk),buf.length);buf=next;
     }
     while(buf.length>=2){
       let pos=1,n=0,m=1,b;
       do{
         if(pos>=buf.length)return;
         b=buf[pos++];n+=(b&127)*m;m*=128;
         if(pos>5||n>8192){reconnect();return}
       }while(b&128);
       if(pos+n>buf.length)return;
       const op=buf[0],body=buf.subarray(pos,pos+n);
       buf=buf.subarray(pos+n);dispatch(op,body);
       if(!socket)return;
     }
   }
   function connect(){
     if(closed)return;
     buf=new Uint8Array();
     try{socket=new WebSocket(address,'mqtt')}catch{reconnect();return}
     socket.binaryType='arraybuffer';
     timeout=setTimeout(reconnect,14500);
     // MQTT 3.1.1 Clean Session, no account or retained publications.
     socket.onopen=()=>write(16,[0,4,77,81,84,84,4,2,0,50,...field(encode('oc'+roomToken()))]);
     socket.onmessage=e=>read(e.data);
     socket.onerror=socket.onclose=reconnect;
   }
   connect();
 }
 function post(kind,guest,body,via){
   if(closed)return;
   // If an answer was sent but the route went quiet, retry through the
   // backup as well. This still uses the existing WebRTC connection.
   if(!host&&!via&&(kind==='answer'||kind==='again'||kind==='rescue'))start(addresses[1]);
   const targets=routes.has(via)?[via]:routes;
   for(const route of targets)send(route,kind,guest,body).catch(()=>{});
 }
 function close(cancel){
   function finish(){
     if(closed)return;closed=true;clearTimeout(second);
     for(const r of clients)r.close();
     routes.clear();clients.clear();
   }
   // Best effort only. The host also expires pending seats independently.
   if(!host&&validId(cancel)&&routes.size){
     Promise.allSettled(Array.from(routes,r=>send(r,'cancel',id,cancel))).then(finish);
     setTimeout(finish,250);
   }else finish();
 }
 init().catch(()=>{if(!closed)error('此页面无法加密邀请，请使用新版 Chrome 或 Edge 打开游戏的 HTTPS 链接。')});
 return {post,close};
}

;
'use strict';
// A private two-person Netlib room is opened only when standard ICE failed.
// Isolating each pair avoids guest-to-guest connections or routing good links
// through a relay just because a different guest needs TURN.
function openRoomRelay(host,ticket,{invite,connected,packet,path,failed}){
 const game='c2f856fb-11e1-4f43-967a-eee344f2a5f3';
 const lib=globalThis.netlib;
 // Let ICE pick a one-sided relay if possible. A final direct path still
 // outranks relay candidates. Netlib gets its own short-lived TURN credentials.
 const n=new lib.Network(game,{iceServers:[
   {urls:['stun:stun.cloudflare.com:3478','stun:global.stun.twilio.com:3478']},
   ...lib.DefaultRTCConfiguration.iceServers.filter(s=>String(s.urls).includes('turn:'))
 ]});
 n.dataChannels={...lib.DefaultDataChannels,unreliable:{ordered:false,maxRetransmits:0}};
 let closed=false,ready=false,joining=false,other=null,verified=false,checking=false,early=null,statsTimer;
 let lobby='',password=host?roomToken():'',secret=host?roomToken()+roomToken():'',link='';
 const available=()=>!closed&&!n.closing;
 const reject=()=>{if(!closed)failed()};
 const allowed=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(s);
 function close(){
   if(closed)return;
   closed=true;clearTimeout(statsTimer);secret=password=link='';early=other=null;
   n.close();
 }
 async function begin(){
   if(!available()||!ready||joining||!host&&!lobby)return;
   joining=true;
   try{
     if(host){
       lobby=await n.create({public:false,maxPlayers:2,password,canUpdateBy:'none'});
       if(!available())return;
       if(!allowed(lobby)){reject();return}
       link=[ticket,lobby,password,secret].join('.');
       invite(link);
     }else if(!await n.join(lobby,password))reject();
   }catch{reject()}
 }
 function accept(value){
   if(host||closed||joining||lobby)return;
   const fields=value.split('.');
   if(fields.length!==4||fields[0]!==ticket||!allowed(fields[1])||
      !/^[A-HJ-NP-Z2-9]{16}$/.test(fields[2])||!/^[A-HJ-NP-Z2-9]{32}$/.test(fields[3]))return;
   [,lobby,password,secret]=fields;
   begin();
 }
 // The game invitation delivers a second, independent random key. Bind it
 // to both DTLS certificate fingerprints before accepting any game packet.
 // The lobby service never receives that key, the game invite, or a nickname.
 async function proof(peer,outgoing){
   const pc=peer.conn,fp=d=>d?.sdp.match(/^a=fingerprint:sha-256 ([A-Fa-f0-9:]+)\r?$/mi)?.[1].toUpperCase();
   const a=fp(pc.localDescription),b=fp(pc.remoteDescription);
   if(!secret||!a||!b||a===b)throw Error();
   const enc=new TextEncoder(),v=['oce19',ticket,host===outgoing?'host':'guest',outgoing?a:b,outgoing?b:a].join('|');
   const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
   return '!'+btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(v)))));
 }
 async function inspect(peer,tries=3){
   if(!available()||peer!==other)return;
   clearTimeout(statsTimer);
   try{
     const r=await peer.conn.getStats();
     if(!available()||other!==peer)return;
     const t=[...r.values()].find(x=>x.type==='transport'&&x.selectedCandidatePairId);
     const pair=r.get(t?.selectedCandidatePairId);
     const a=r.get(pair?.localCandidateId)?.candidateType,b=r.get(pair?.remoteCandidateId)?.candidateType;
     if(a&&b){path(a==='relay'||b==='relay'?'relay':'direct');return}
   }catch{/* The game connection remains usable if statistics are unavailable. */}
   if(available()&&tries>0)statsTimer=setTimeout(()=>inspect(peer,tries-1),600);
 }
 async function validate(peer,body){
   if(checking||!available()||verified||peer!==other)return;
   checking=true;
   try{
     const expected=await proof(peer,false);
     if(!available())return;
     if(body!==expected){reject();return}
     if(host){
       const ack=await proof(peer,true);
       if(!available())return;
       peer.send('reliable',ack);
     }
     verified=true;secret=password=link='';
     // The pinned Netlib browser build exposes these negotiated channels.
     // Share the same bufferedAmount checks as the native direct links.
     connected(peer.channels.reliable,peer.channels.unreliable);
     // ICE may nominate a better path after the data channel first opens.
     peer.conn.sctp?.transport?.iceTransport?.addEventListener('selectedcandidatepairchange',()=>inspect(peer));
     inspect(peer);
   }catch{reject()}
 }
 n.on('ready',()=>{ready=true;begin()});
 n.on('connected',async peer=>{
   if(!available()||other){peer.close();return}
   other=peer;
   if(host){
     if(early?.[0]===peer)validate(peer,early[1]);
     early=null;return;
   }
   try{
     const body=await proof(peer,true);
     if(available())peer.send('reliable',body);
   }catch{reject()}
 });
 n.on('message',(peer,channel,body)=>{
   if(!available()||typeof body!=='string'||body.length>16384)return;
   if(!verified){
     if(channel!=='reliable'||body.length!==45||body[0]!=='!')return;
     if(!other&&host)early=[peer,body];
     else validate(peer,body);
   }else if(peer===other)packet(body,channel==='unreliable');
 });
 n.on('reconnected',peer=>{if(verified&&other===peer)inspect(peer)});
 n.on('disconnected',peer=>{if(!other||other===peer)reject()});
 n.on('close',reject);
 n.on('failed',reject);
 // Netlib retries transient socket/ICE errors. The outer join deadline
 // also covers a blocked signaling service and failed TURN allocations.
 n.on('rtcerror',()=>{});
 n.on('signalingerror',()=>{});
 return {accept,close,repeat(){if(link&&!verified&&!closed)invite(link)}};
}

;
'use strict';
// Game data stays on encrypted WebRTC data channels, including over TURN.
// Every guest has a separate connection to the host under one shared code.
function roomToken(){
 const letters='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
 return Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>letters[v&31]).join('');
}
const directRoom=(()=>{
 const base64=s=>btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 const from64=s=>atob(s.replace(/-/g,'+').replace(/_/g,'/'));
 // Only data-channel fields and direct addresses go through the encrypted
 // invitation. The per-seat ticket advertises fallback support. Older
 // clients ignore the optional trailing fields and still use direct ICE.
 function encode(desc,attempt=0,ticket=''){
   const s=desc.sdp,field=k=>s.match(new RegExp('^a='+k+':(\\S+)','m'))?.[1];
   const hex=s.match(/^a=fingerprint:sha-256 ([0-9A-F:]+)\r?$/im)?.[1].split(':');
   const candidates=[];
   for(const line of s.split(/\r?\n/)){
     const m=/^a=candidate:\S+ 1 udp (\d+) (\S+) (\d+) typ (host|srflx)\b/i.exec(line);
     if(m&&!candidates.some(c=>c[0]===m[2]&&c[1]===+m[3]))candidates.push([m[2],+m[3],+m[1],m[4].toLowerCase()==='srflx'?1:0]);
   }
   if(!candidates.length)return '';
   // Many virtual adapters can otherwise fill every slot before STUN replies.
   if(candidates.length>12)candidates.sort((a,b)=>b[3]-a[3]||b[2]-a[2]);
   const fp=base64(String.fromCharCode(...hex.map(c=>parseInt(c,16))));
   const data=[field('ice-ufrag'),field('ice-pwd'),fp,field('setup'),field('mid'),+field('sctp-port'),candidates.slice(0,12),attempt,ticket];
   return base64(JSON.stringify(data));
 }
 function decode(payload,reply){
   try{
     const [user,pwd,fp,role,mid,port,addresses,attempt,ticket]=JSON.parse(from64(payload));
     const ice=s=>typeof s==='string'&&/^[a-zA-Z0-9+/]{4,256}$/.test(s);
     const validPort=n=>Number.isInteger(n)&&n>=1&&n<=65535;
     if(!ice(user)||!ice(pwd)||pwd.length<22||!validPort(port)||typeof mid!=='string'||!/^[a-zA-Z0-9_-]{1,24}$/.test(mid)||
        (reply?!['active','passive'].includes(role):role!=='actpass')||typeof fp!=='string'||from64(fp).length!==32||
        ![undefined,0,1].includes(attempt)||!Array.isArray(addresses)||!addresses.length||addresses.length>12)throw Error();
     const candidates=[];
     const lines=['v=0','o=- 1 2 IN IP4 127.0.0.1','s=-','t=0 0','a=group:BUNDLE '+mid,
       'm=application 9 UDP/DTLS/SCTP webrtc-datachannel','c=IN IP4 0.0.0.0'];
     for(const [i,[address,p,priority,external]] of addresses.entries()){
       if(typeof address!=='string'||!/^([a-zA-Z0-9-]{1,63}\.local|[0-9a-fA-F:.]{2,45})$/.test(address)||
          ![0,1].includes(external)||!validPort(p)||!Number.isInteger(priority)||priority<1||priority>4294967295)throw Error();
       const line='candidate:'+(i+1)+' 1 udp '+priority+' '+address+' '+p+' typ '+(external?'srflx':'host');
       candidates.push({address,p,external,line});
       lines.push('a='+line);
     }
     const hash=Array.from(from64(fp),c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join(':').toUpperCase();
     lines.push('a=ice-ufrag:'+user,'a=ice-pwd:'+pwd,'a=fingerprint:sha-256 '+hash,'a=setup:'+role,
       'a=mid:'+mid,'a=sctp-port:'+port,'a=max-message-size:16384','a=ice-options:trickle','');
     return {type:reply?'answer':'offer',sdp:lines.join('\r\n'),user,mid,candidates,
       ticket:typeof ticket==='string'&&/^[A-HJ-NP-Z2-9]{16}$/.test(ticket)?ticket:'',
       attempt:attempt||0,modern:attempt!==undefined,session:JSON.stringify([user,pwd,fp,role,mid,port])};
   }catch{throw Error('连接信息无效，请重新加入房间。')}
 }
 function profile(candidates){
   const ports=new Map();
   let mapped=false,variable=false,publicHost=false;
   for(const {address,p,external} of candidates){
     if(!external){
       // mDNS and LAN-only addresses alone do not demonstrate WAN reachability.
       if(address.includes(':')?/^[23][0-9a-f]{3}:/i.test(address):
          /^\d+\./.test(address)&&!/^(?:10|127|0|169\.254|192\.168|172\.(?:1[6-9]|2\d|3[01])|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\./.test(address))publicHost=true;
       continue;
     }
     mapped=true;
     if(ports.has(address)&&ports.get(address)!==p)variable=true;
     ports.set(address,p);
   }
   return {external:mapped||publicHost,variable};
 }
 function socket(){
   const pc=new RTCPeerConnection({iceServers:[
     {urls:'stun:stun.cloudflare.com:3478'},
     {urls:'stun:global.stun.twilio.com:3478'}
   ]});
   return pc;
 }
 return {encode,decode,profile,socket};
})();

function createRoomNet(code,id,{ready,receive,problem,notice,disconnected,reach,quality}){
 const host=id==='host',peers=new Map(),now=()=>performance.now();
 function failure(p){
   if(!host&&p.modern&&!p.seen)return '找到了房间，但没收到房主的连接确认。请确认房主仍在大厅，再用原码重试。';
   const here=p.localInfo,there=p.remoteInfo;
   if(here&&there){
     if(!here.external||!there.external){
       const side=!here.external&&!there.external?'双方':!here.external?'本机':host?'对方':'房主';
       return side+'未查到外网地址，直连失败。可切换网络后用原码重试。';
     }
     if(here.variable||there.variable){
       const side=here.variable&&there.variable?'双方都':here.variable?'本机':host?'对方':'房主';
       return side+'测到多个外网端口，直连失败。可换用手机热点，或让第三位朋友开房。';
     }
   }
   return '已找到房间，直连没有响应。可换用手机热点，或让第三位朋友开房。';
 }
 // Give a route-specific diagnosis without disclosing addresses or ports.
 function routeNote(p){
   if(p.path!=='relay')return '';
   const a=p.localInfo,b=p.remoteInfo;
   const side=(x,y)=>x&&y?'双方':x?'本机':host?'对方':'房主';
   let hint='直连未响应';
   if(a?.external===false||b?.external===false)hint=side(a?.external===false,b?.external===false)+'未获取外网地址';
   else if(a?.variable||b?.variable)hint=side(a?.variable,b?.variable)+'测到多个外网端口';
   return hint+(p.recovery?.pending()?'，已用加密中继，后台重试直连。':'，已用加密中继。可换个网络再试。');
 }
 let closed=false,signal=null,lookupEnd=0,retryAt=0,foundService=false;
 const retired=new Set();
 function stopSignal(cancel){
   signal?.close(cancel);signal=null;
 }
 function compact(d){
   // Extended poses use the ordinary object form so an older host can
   // still process movement. State rows retain their original field order.
   if(d.kind==='pose'&&!d.dir&&d.transient&&d.spinPitch===undefined&&!d.fast&&!d.sliding&&!d.canted&&!d.inspecting)
     return ['p',d.round,d.seq,d.life,d.pos,d.slot,d.lean,d.pull,d.at,d.after||0];
   if(d.kind!=='state'||d.phase!=='play')return d;
   // Keep old guests in sync. They see a standard long gun rather than
   // rejecting the full snapshot when somebody draws the fifth weapon.
   let extras=0;
   const frame=['s',d.seq,d.round,d.goal,d.duration,d.maxHp,d.scores,d.remaining,
     d.players.map((b,i)=>{
       // Three independent 8-seat masks. Older clients read just the low 16 bits.
       extras|=((b.slot===4?1:0)|(b.inspecting?256:0)|(b.themed?65536:0))<<i;
       const row=[b.id,b.name,b.team,b.hp,b.kills,b.deaths,b.life,b.pos,b.slot===4?0:b.slot,b.lean,b.pull,
         Math.ceil(b.spawnIn*1000),Math.ceil(b.shield*1000),b.used,b.scanLeft,b.at,b.ack];
       if(b.spinPitch!==undefined)row.push(b.spinPitch);
       if(b.formCd||d.bigHead){row[18]=b.form||0;row[19]=Math.round((b.formCd||0)*1000)}
       if(d.bigHead||b.formCd)row[20]=d.bigHead?Math.round(b.headScale*1000):1000;
       // Append both clocks without reusing the head scale or the old animation field.
       if(b.formCd){
         row[21]=Math.round((b.shrinkCd??b.formCd)*1000);
         row[22]=Math.round((b.growCd??b.formCd)*1000);
       }
       return row;
     }),
     d.fx?.map(e=>[e.seq,e.slot,e.source,e.target,(e.head?1:0)|(e.kill?2:0)|(e.fresh?4:0)|(e.themed?8:0)|((e.refills||0)<<4)|(e.tight?128:0)|((e.intercepted||0)<<8),e.origin.map(v=>+v.toFixed(3)),
       e.dir.map(v=>+v.toFixed(4)),+e.dist.toFixed(3),...(e.also?[e.also]:[])]),d.mapId==="duel"?2:d.mapId==="yard"?1:0,
     // The low byte marks slides, the high byte marks canted rifles.
     // Eight players max. Older tabs read only the original low bits.
     d.players.reduce((mask,b,i)=>mask|((b.sliding?1:0)|(b.canted?256:0))<<i,0)];
   if(extras||d.coop)frame.push(extras);
   if(d.coop)frame.push(d.raid);
   if(d.bigHead)frame[14]=1;
   if(d.mapBits)frame[15]=d.mapBits;
   return frame;
 }
 function unpack(d){
   if(!Array.isArray(d))return d;
   if(host&&d[0]==='p'&&d.length===10){
     const [,round,seq,life,pos,slot,lean,pull,at,after]=d;
     return {kind:'pose',round,seq,life,pos,slot,lean,pull,at,after,transient:true};
   }
   if(host||d[0]!=='s'||!Array.isArray(d[8])||d[8].length>8)return;
   const [,seq,round,goal,duration,maxHp,scores,remaining,rows]=d;
   const poses=Number.isInteger(d[11])?d[11]:0;
   const extras=Number.isInteger(d[12])?d[12]:0;
   const players=rows.map(([id,name,team,hp,kills,deaths,life,pos,slot,lean,pull,spawn,guard,used,scanLeft,at,ack,spinPitch,form=0,cd=0,helmet=1000,shrink=cd,grow=cd],i)=>
      ({id,name,team,hp,kills,deaths,life,pos,slot:extras&(1<<i)?4:slot,lean,pull,spawnIn:spawn/1000,shield:guard/1000,used,scanLeft,at,ack,spinPitch:spinPitch??undefined,
        form,formCd:cd/1000,shrinkCd:shrink/1000,growCd:grow/1000,headScale:helmet/1000,
        sliding:!!(poses&(1<<i)),canted:!!(poses&(256<<i)),inspecting:!!(extras&(256<<i)),themed:!!(extras&(65536<<i))}));
   const fx=Array.isArray(d[9])&&d[9].length<=6?d[9].map(([seq,slot,source,target,flags,origin,dir,dist,also])=>
     ({kind:'effect',round,seq,slot,source,target,head:!!(flags&1),kill:!!(flags&2),fresh:!!(flags&4),themed:!!(flags&8),refills:(flags>>4)&7,tight:!!(flags&128),intercepted:flags>>>8,origin,dir,dist,also})):undefined;
   return {kind:'state',phase:'play',mapId:d[10]===2?'duel':d[10]===1?'yard':'core',seq,round,goal,duration,maxHp,scores,remaining,winner:null,reason:'',players,fx,bigHead:d[14]===1,mapBits:d[15]??0,...(d[13]?{coop:true,raid:d[13]}:{})};
 }
 function active(peer){return !closed&&peers.get(peer.key)===peer}
 function make(key){
   const peer={key,rtt:null,ping:0,probeAt:0,heard:now(),anchor:0,rx:0,tx:0,checked:0,remoteRx:0,orderedUntil:0,
     open:false,expiry:now()+21000};
   peers.set(key,peer);return peer;
 }
 function drop(key,replacing=false){
   const peer=peers.get(key);if(!peer)return;
   peers.delete(key);
   if(host&&!replacing){
     retired.add(key);
     if(retired.size>128)retired.delete(retired.values().next().value);
   }
   peer.endGather?.();peer.recovery?.close();
   if(peer.bridge)peer.bridge.close();
   else{peer.ch?.close();peer.motion?.close();peer.pc?.close()}
 }
 function lost(peer,reason){
   if(!active(peer))return;
   drop(peer.key);
   if(!host){stopSignal(peer.open?'':peer.ticket);problem(reason||(peer.open?'与房主的连接已断开，请重新加入。':failure(peer)))}
   else if(peer.open)disconnected(peer.key);
   else if(peer.confirming)notice(reason||failure(peer));
 }
 function transmit(peer,body,transient){
   if(!peer?.open||closed)return;
   try{
     const t=now(),fast=transient&&peer.motion?.readyState==='open'&&t>=peer.orderedUntil&&t-peer.anchor<155;
     const ch=fast?peer.motion:peer.ch;
     if(transient&&ch.bufferedAmount>2304)return;
     if(ch.readyState!=='open'||ch.bufferedAmount>65536){
       if(peer.recovery?.restore())transmit(peer,body,transient);
       else queueMicrotask(()=>lost(peer));
       return;
     }
     ch.send(body);
     if(fast)peer.tx++;
     else if(transient)peer.anchor=t;
   }catch{
     if(peer.recovery?.restore())transmit(peer,body,transient);
     else queueMicrotask(()=>lost(peer));
   }
 }
 function send(to,data){
   transmit(peers.get(to),JSON.stringify(compact(data)),data.transient);
 }
 function broadcast(ids,data){
   const body=JSON.stringify(compact(data));
   for(const other of ids)if(other!==id)transmit(peers.get(other),body,data.transient);
 }
 function route(peer,body){
   if(!active(peer)||!peer.open||typeof body!=='string'||body.length>16384)return;
   let data;try{data=unpack(JSON.parse(body))}catch{return}
   if(!data||typeof data!=='object')return;
   peer.heard=now();
   if(data.kind==='echo'){
     if(Number.isFinite(data.t))send(peer.key,{kind:'ack',t:data.t,motion:peer.rx});
   }else if(data.kind==='ack'){
     if(!peer.ping||data.t!==peer.ping)return;
     const t=now()-peer.ping;
     if(t>=0&&t<8000)peer.rtt=peer.rtt===null?t:peer.rtt*.56+t*.44;
     if(data.motion===peer.remoteRx&&peer.tx-peer.checked>=5)peer.orderedUntil=now()+2800;
     peer.remoteRx=data.motion;peer.checked=peer.tx;peer.ping=0;
     if(peer.rtt!==null)quality?.(peer.key,Math.max(1,Math.round(peer.rtt)),peer.path,routeNote(peer));
   }else receive(peer.key,data);
 }
 function opened(peer){
   if(!active(peer)||peer.open)return;
   peer.open=true;peer.heard=now();peer.endGather?.();
   peer.offer=peer.answer=peer.via=peer.session=peer.lastRemote=peer.addresses=null;
   if(!host){stopSignal();ready()}
 }
 function attach(peer,ch){
   if(!active(peer)||!['play','motion'].includes(ch.label)){ch.close();return}
   if(ch.label==='motion')peer.motion=ch;
   else{
     peer.ch=ch;
     ch.onopen=()=>opened(peer);
     ch.onclose=()=>{if(peer.open)lost(peer);else stalled(peer)};
     if(ch.readyState==='open')ch.onopen();
   }
   ch.onmessage=e=>{
     if(ch===peer.motion)peer.rx++;
     route(peer,e.data);
   };
 }
 function connection(key,attempt=0,ticket=''){
   const pc=directRoom.socket();
   const peer=make(key);peer.pc=pc;peer.attempt=attempt;peer.path='direct';
   peer.ticket=ticket||(host?roomToken():'');
   pc.onconnectionstatechange=()=>{
     if(!active(peer))return;
     if(pc.connectionState==='closed'||pc.connectionState==='failed')stalled(peer);
   };
   if(host){
     attach(peer,pc.createDataChannel('play'));
     attach(peer,pc.createDataChannel('motion',{ordered:false,maxRetransmits:0}));
   }else pc.ondatachannel=e=>attach(peer,e.channel);
   return peer;
 }
 // The fallback peer is already authenticated. A new direct-only attempt
 // uses its reliable channel for ICE exchange, never a second invitation.
 // Old versions ignore the capability marker and keep their original link.
 function watchRelay(p){
   const base=p.ch,baseMotion=p.motion;
   let trial=null,number=0,supported=false,retired=false;
   const schedule=[6000,30000,90000],start=now();
   const fresh=c=>active(p)&&trial===c;
   function control(body){
     if(!retired&&base.readyState==='open'&&base.bufferedAmount<65536){
       try{base.send('~'+body);return true}catch{}
     }
     return false;
   }
   function lanes(play,motion,path){
     p.ch=play;p.motion=motion;p.path=path;
     p.rtt=null;p.ping=p.probeAt=p.anchor=p.orderedUntil=0;
     p.tx=p.rx=p.remoteRx=p.checked=0;
   }
   function cancel(c,notify=true){
     if(!c||c!==trial)return;
     trial=null;clearTimeout(c.timer);
     if(notify&&active(p))control('X'+c.n);
     if(c.switched&&!retired)lanes(base,baseMotion,p.basePath);
     c.pc.close();
   }
   function restore(){
     if(!trial?.switched||retired||base.readyState!=='open')return false;
     cancel(trial);return true;
   }
   // The last reliable message on the old channel is the hand-off marker.
   // A faster direct packet can overtake it. Hold those reliable packets
   // until earlier controls have arrived, never replay stale motion frames.
   function switchTo(c){
     if(c.play.readyState!=='open'||c.motion.readyState!=='open'||!control('S'+c.n)){
       cancel(c);return;
     }
     c.switched=true;c.expires=now()+6500;
     lanes(c.play,c.motion,'direct');
   }
   function receiveNew(c,body,fast){
     if(!fresh(c)||typeof body!=='string'||body.length>16384)return;
     if(!fast&&body[0]==='~'){
       const seq=c.times.length;
       if(!host&&/^~[0-2]$/.test(body)){
         try{c.play.send(body)}catch{cancel(c)}
       }else if(host&&c.sent&&body==='~'+seq){
         c.times.push(now()-c.sent);c.sent=0;
         if(c.times.length===3){
           const median=c.times.sort((a,b)=>a-b)[1];
           if(p.rtt!==null&&median>p.rtt*1.1+10){cancel(c);return}
           switchTo(c);
         }
       }
       return;
     }
     if(!c.confirmed){
       if(fast)return;
       if(c.queue.length>=128||(c.bytes+=body.length)>65536){cancel(c);return}
       c.queue.push(body);return;
     }
     if(fast)p.rx++;
     route(p,body);
   }
   async function prepare(c,offer){
     const pc=c.pc;
     if(offer)await pc.setRemoteDescription(offer);
     if(!fresh(c))return;
     await pc.setLocalDescription(await (host?pc.createOffer():pc.createAnswer()));
     if(!fresh(c))return;
     function publish(){
       if(!fresh(c))return;
       clearTimeout(c.timer);pc.onicegatheringstatechange=null;
       try{
         const body=directRoom.encode(pc.localDescription);
         if(!body||!control((host?'O':'A')+c.n+body))cancel(c);
       }catch{cancel(c)}
     }
     if(pc.iceGatheringState==='complete')publish();
     else{
       c.timer=setTimeout(publish,2400);
       pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')publish()};
     }
   }
   function startTrial(n,offer){
     number=n;
     try{
       const pc=directRoom.socket();
       const c=trial={pc,n,queue:[],bytes:0,times:[],expires:now()+14500};
       const fail=()=>{if(fresh(c)){if(retired)lost(p);else cancel(c)}};
       c.play=pc.createDataChannel('play',{negotiated:true,id:0});
       c.motion=pc.createDataChannel('motion',{negotiated:true,id:1,ordered:false,maxRetransmits:0});
       c.play.onmessage=e=>receiveNew(c,e.data,false);
       c.motion.onmessage=e=>receiveNew(c,e.data,true);
       c.play.onclose=fail;
       pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'||pc.connectionState==='closed')fail()};
       prepare(c,offer).catch(()=>cancel(c));
     }catch{cancel(trial)}
   }
   function packet(body,fast){
     if(!active(p)||retired)return;
     const c=trial;
     if(body[0]!=='~'){
       if(c?.confirmed)return;
       if(fast)p.rx++;
       route(p,body);return;
     }
     if(fast||body.length>4096)return;
     if(body==='~R'){if(host&&!supported)control('R');supported=true;return}
     const op=body[1],n=+body[2];
     if(!Number.isInteger(n)||n<1||n>schedule.length)return;
     if(op==='X'&&!host&&!c&&n>number){number=n;return}
     if(op==='O'&&!host&&!c&&n>number){
       try{startTrial(n,directRoom.decode(body.slice(3),false))}catch{}
       return;
     }
     if(!c||c.n!==n)return;
     if(op==='X'){cancel(c,false);return}
     if(op==='A'&&host&&!c.answered){
       c.answered=true;
       try{c.pc.setRemoteDescription(directRoom.decode(body.slice(3),true)).catch(()=>cancel(c))}
       catch{cancel(c)}
     }
     if(op==='S'&&!c.confirmed&&(host?c.switched:!c.switched)){
       if(!host)switchTo(c);
       if(!fresh(c))return;
       c.confirmed=true;c.since=now();
       for(const value of c.queue)route(p,value);
       c.queue.length=0;
     }
   }
   function retire(){
     if(!trial?.confirmed)return false;
     if(!retired){retired=true;p.bridge.close()}
     return true;
   }
   function tick(t){
     if(retired)return;
     const c=trial;
     if(!c){
       if(host&&supported&&p.path==='relay'&&number<schedule.length&&t-start>=schedule[number])startTrial(number+1);
     }else if(c.confirmed){
       if(t-p.heard>3800)restore();
       else if(t-c.since>=10000&&p.rtt!==null)retire();
     }else if(t>=c.expires||(!c.switched&&p.basePath==='direct'))cancel(c);
     else if(host&&!c.switched&&!c.sent&&c.play.readyState==='open'&&c.motion.readyState==='open'){
       c.sent=t;
       try{c.play.send('~'+c.times.length)}catch{cancel(c)}
     }
   }
   if(!host)control('R');
   return {tick,packet,retire,restore,close(){cancel(trial,false)},
     basePath(value){if(!trial?.switched)p.path=value},
     pending:()=>!retired&&supported&&(!!trial||number<schedule.length)};
 }
 function bridgeFailure(p){
   if(!active(p))return;
   if(p.open){if(!p.recovery?.retire())lost(p);return}
   if(!host&&p.pass===0&&signal){fallback(p,1);return}
   if(host){
     signal?.post('failed',p.key,p.tag);
     if(p.pass===0&&!p.waitRetry){
       p.waitRetry=true;p.expiry=now()+17000;
       p.bridge?.close();
       return;
     }
   }
   lost(p,host?'一位朋友的直连和加密中继都未连通，其他人可继续加入。':
     '已找到房间，但直连和加密中继都未连通。请确认房主仍在大厅，点「重试加入」。');
 }
 function fallback(old,pass=0){
   if(!active(old)||old.open||!old.ticket||!signal||(old.pass??-1)>=pass)return;
   // Retire the old callbacks first. Neither a delayed offer nor onclose
   // from either previous ICE attempt may drop or replace a working link.
   const {key,ticket}=old;
   drop(key,true);
   const p=make(key);
   // A single fresh allocation, on the same seat, recovers a stalled TURN
   // handshake. The attempt suffix makes every late setup message harmless.
   p.ticket=ticket;p.pass=pass;p.tag=ticket+pass;
   p.localInfo=old.localInfo||(old.noIce?{external:false}:null);p.remoteInfo=old.remoteInfo;
   p.confirming=host;
   p.basePath=p.path='checking';p.expiry=now()+(host?23500:pass?17000:13200);
   if(!host){
     reach?.(pass?'relayAgain':'relay');
     retryAt=now()+1700;signal.post('rescue',id,p.tag);
   }
   try{
     p.bridge=openRoomRelay(host,p.tag,{
       invite(value){if(active(p)&&!p.open)signal?.post('bridge',key,value)},
       connected(ch,motion){
         if(!active(p))return;
         p.ch=ch;p.motion=motion;p.recovery=watchRelay(p);opened(p);
       },
       packet(body,fast){p.recovery?.packet(body,fast)},
       path(value){
         if(!active(p))return;
         p.basePath=value;
         if(p.recovery)p.recovery.basePath(value);else p.path=value;
       },
       failed(){bridgeFailure(p)}
     });
   }catch{bridgeFailure(p)}
 }
 // A fresh socket can recover from a stale mapping or transient packet loss.
 // Keep the same guest ID and seat. Only the guest starts a single retry.
 function stalled(p,timeout=false){
   if(!active(p))return;
   if(p.open){lost(p);return}
   if(p.tag){if(timeout)bridgeFailure(p);return}
   // Avoid throwing away a nominated ICE pair while DTLS is still opening.
   if(timeout&&!p.restarting&&!p.grace&&['connected','completed'].includes(p.pc?.iceConnectionState)){
     p.grace=true;p.expiry=now()+3000;return;
   }
   if(p.restarting){if(timeout){if(p.ticket)fallback(p);else lost(p)}return}
   // Both endpoints have already confirmed destination-dependent mappings.
   // Retry with TURN candidates included instead of repeating identical checks.
   if(!host&&p.ticket&&p.seen&&p.localInfo?.variable&&p.remoteInfo?.variable){
     fallback(p);return;
   }
   if(!host&&p.modern&&!p.attempt&&p.answer&&signal){
     p.restarting=true;p.endGather?.();p.expiry=now()+(p.ticket?5100:7800);
     reach?.('again');retryAt=now()+1800;
     signal.post('again',id,'1');
     return;
   }
   if(!host&&p.ticket&&signal){fallback(p);return}
   // The guest alone decides whether to retry or request a relay.
   if(host&&!timeout&&signal)return;
   lost(p);
 }
 async function gather(p){
   const pc=p.pc;
   await pc.setLocalDescription(await (host?pc.createOffer():pc.createAnswer()));
   if(!active(p)||p.open||!signal)return;
   let timer,stopped=false;
   const start=now();
   const stop=p.endGather=()=>{
     stopped=true;clearTimeout(timer);pc.onicecandidate=pc.onicegatheringstatechange=null;p.endGather=null;
   };
   const unavailable=()=>{
     stop();p.localInfo={external:false};
     if(host){
       p.noIce=true;p.expiry=now()+19000;
       signal.post('relayOnly',p.key,p.ticket,p.via);
     }else if(p.ticket)fallback(p);
     else lost(p,'本机没有可用的直连地址。请检查网络，或用新版 Chrome / Edge 重试。');
   };
   function publish(){
     clearTimeout(timer);
     if(stopped||!active(p)||p.open||!signal||p.restarting)return;
     const complete=pc.iceGatheringState==='complete',elapsed=now()-start;
     try{
       const kind=host?'offer':'answer';
       const body=directRoom.encode(pc.localDescription,p.attempt,p.ticket);
       if(!body){
         if(complete||elapsed>=6500)unavailable();
         else timer=setTimeout(publish,Math.max(1,6500-elapsed));
         return;
       }
       if(p[kind]!==body){
         const desc=directRoom.decode(body,!host);
         const profile=directRoom.profile(desc.candidates);
         // Briefly coalesce mDNS and fast STUN responses. Keep listening
         // after the initial exchange, even if it began with LAN addresses.
         const wait=p.modern===false?3000:450;
         if(!p[kind]&&!complete&&elapsed<wait){
           timer=setTimeout(publish,Math.max(1,wait-elapsed));return;
         }
         if(!p[kind]){
           p.sentAt=now();p.expiry=p.sentAt+(host?24000:p.ticket?(p.attempt?3800:6200):p.modern?12500:21000);
           if(!host)retryAt=now()+2200;
         }
         if(!host&&profile.external&&!p.localInfo?.external)allowChecks(p);
         p.localInfo=profile;p[kind]=body;
         signal.post(kind,host?p.key:id,body,p.via);
       }
       if(complete)stop();
     }catch{unavailable()}
   }
   pc.onicecandidate=pc.onicegatheringstatechange=publish;
   publish();
 }
 function allowChecks(p){
   // A path discovered just before a timeout still needs time for ICE /
   // DTLS. Never extend the original attempt indefinitely on duplicates.
   if(p.sentAt)p.expiry=Math.max(p.expiry,Math.min(p.sentAt+(p.ticket?10500:17500),now()+(p.ticket?3400:4700)));
 }
 // Both directions retransmit the latest complete set of candidates. Only
 // install the description once, then add new endpoints to that ICE session.
 // A reordered packet can never replace credentials or revoke a better path.
 async function acceptDescription(p,desc,body){
   if(p.lastRemote===body)return;
   if(p.session&&p.session!==desc.session)return;
   if(!p.session){
     p.session=desc.session;p.modern=desc.modern;p.addresses=new Map();
     p.install=p.pc.setRemoteDescription({type:desc.type,sdp:desc.sdp});
     for(const c of desc.candidates)p.addresses.set(c.address+'|'+c.p,c);
   }
   await p.install;
   if(!active(p)||p.open||p.restarting||!signal)return;
   p.lastRemote=body;
   for(const c of desc.candidates){
     if(!active(p)||p.open||p.restarting||!signal)return;
     const key=c.address+'|'+c.p;
     if(p.addresses.has(key)||p.addresses.size>=24)continue;
     p.addresses.set(key,c);
     try{await p.pc.addIceCandidate({candidate:c.line,sdpMid:desc.mid,usernameFragment:desc.user})}
     catch{if(p.addresses){p.addresses.delete(key);p.lastRemote=null}}
   }
   if(active(p)&&!p.open&&p.addresses){
     const profile=directRoom.profile(p.addresses.values());
     if(!host&&profile.external&&!p.remoteInfo?.external)allowChecks(p);
     p.remoteInfo=profile;
   }
 }
 async function signalPacket(kind,key,body,via){
   if(closed||!signal)return;
   if(host){
     let p=peers.get(key);
     if(retired.has(key)||p?.open)return;
     if(kind==='cancel'&&p?.ticket===body){drop(key);return}
     if(kind==='rescue'&&p?.ticket===body.slice(0,16)){
       if(p.waitRetry&&p.tag===body)signal.post('failed',key,body,via);
       else if(p.tag===body)p.bridge?.repeat();
       else fallback(p,+body[16]);
       return;
     }
     if(p?.tag)return;
     if(kind==='knock'||kind==='again'){
       const ticket=p?.ticket;
       if(kind==='again'){
         if(!p?.offer)return;
         if(!p.attempt){drop(key,true);p=null}
       }
       if(p){
         p.via=via;
         if(p.noIce)signal.post('relayOnly',key,p.ticket,via);
         else if(p.offer)signal.post('offer',key,p.offer,via);
         return;
       }
       if(peers.size>=7){signal.post('full',key,'',via);return}
       p=connection(key,kind==='again'?1:0,ticket);p.via=via;
       try{await gather(p)}
       catch{
         if(!active(p)||!signal)return;
         p.noIce=true;signal.post('relayOnly',key,p.ticket,via);
       }
     }else if(kind==='answer'&&p?.offer){
       let desc;
       try{desc=directRoom.decode(body,true)}catch{return}
       if(desc.attempt!==p.attempt||p.session&&p.session!==desc.session)return;
       const repeated=p.confirming;
       if(!repeated){p.confirming=true;p.expiry=now()+22000}
       p.via=via;
       try{
         await acceptDescription(p,desc,body);
         if(!active(p)||p.open||!signal)return;
         if(p.modern){
           signal.post('seen',key,String(p.attempt),via);
           // 0.18.0 replies to every offer. Never echo its own retry back.
           if(repeated)signal.post('offer',key,p.offer,via);
         }
       }catch{if(active(p))lost(p,'对方连接信息不完整，请双方刷新游戏后重试。')}
     }
     return;
   }
   if(key!==id)return;
   let p=peers.get('host');
   if(p?.tag){
     if(kind==='failed'&&body===p.tag)bridgeFailure(p);
     else if(kind==='bridge'&&body.startsWith(p.tag+'.')){
       p.gotBridge=true;
       p.bridge?.accept(body);
     }
     return;
   }
   if(kind==='relayOnly'){
     if(p&&p.ticket!==body)return;
     if(!p){p=make('host');p.ticket=body}
     p.remoteInfo={external:false};fallback(p);return;
   }
   if(kind==='full'&&!p){stopSignal();problem('房间已满，请等有人离开再加入。');return}
   if(kind==='unavailable'&&+body===(p?.restarting?1:p?.attempt||0)){
     if(p)drop('host');
     stopSignal();problem('房主未能取得直连地址。请让房主检查网络，或换人开房。');return;
   }
   if(kind==='seen'&&p?.answer&&+body===p.attempt&&!p.restarting){
     if(!p.seen){
       p.seen=true;reach?.(p.attempt?'testingAgain':'testing');
       if(p.ticket&&p.localInfo?.variable&&p.remoteInfo?.variable){
         p.expiry=Math.min(p.expiry,now()+(p.attempt?2400:3600));
       }
     }
     return;
   }
   if(kind!=='offer'||p?.open)return;
   let desc;
   try{desc=directRoom.decode(body,false)}catch{return}
   if(desc.attempt!==(p?.restarting?1:p?.attempt||0))return;
   if(p?.restarting){drop('host',true);p=null}
   const initial=!p;
   if(initial){
     p=connection('host',desc.attempt,desc.ticket);
     if(!desc.attempt)reach?.('found');
   }
   p.via=via;
   try{
     await acceptDescription(p,desc,body);
     if(!active(p)||p.open||!signal||!initial)return;
     await gather(p);
   }catch{if(active(p))lost(p,'无法处理房主的连接信息，请双方刷新游戏后重试。')}
 }
 function listen(){
   if(closed||signal)return;
   lookupEnd=now()+24000;retryAt=now()+2300;foundService=false;
   const service=openRoomSignal(code,id,{
     packet(...args){
       if(closed||signal!==service)return;
       signalPacket(...args).catch(()=>{
         if(!closed&&signal===service&&!host){stopSignal();problem('进房失败，请重试。')}
       });
     },
     online(n){
       if(closed||signal!==service)return;
       if(n&&!foundService){
         foundService=true;
         lookupEnd=Math.max(lookupEnd,now()+8000);
       }
       if(host||!peers.has('host'))reach?.(n?'online':'retry');
       if(n&&!host)retryAt=now()+2300;
     },
     error(s){if(!closed&&signal===service){stopSignal();problem(s)}}
   });
   signal=service;
 }
 function cancelInvites(){
   stopSignal();
   for(const p of peers.values())if(!p.open)drop(p.key);
 }
 function resumeInvites(){if(host)listen()}
 function startBrowser(){
   if(typeof RTCPeerConnection!=='function')throw Error('浏览器不支持 WebRTC 直连，请更新 Chrome 或 Edge。');
   if(host)ready();
   listen();
 }
 function watch(){
   const t=now();
   if(!host&&signal){
     const guest=peers.get('host');
     if(!guest&&t>=lookupEnd){
       stopSignal();
       problem(foundService?'未找到房间，请确认邀请码正确，房主还在等待且尚未开局。':'暂时连不上邀请服务，请检查网络后重试。');
       return;
     }
     if(t>=retryAt){
       retryAt=t+2400;
       if(!guest)signal.post('knock',id,'');
       else if(guest.tag){if(!guest.gotBridge)signal.post('rescue',id,guest.tag)}
       else if(guest.restarting)signal.post('again',id,'1');
       else if(guest.answer)signal.post('answer',id,guest.answer);
     }
   }
   for(const p of peers.values()){
     if(!p.open){
       if(t>=p.expiry)stalled(p,true);
       continue;
     }
     p.recovery?.tick(t);
     if(t-p.heard>12000){lost(p);continue}
     if(t>=p.probeAt&&(!p.ping||t-p.ping>2500)){
       p.ping=t;p.probeAt=t+690;
       send(p.key,{kind:'echo',t});
     }
   }
 }
 function status(){
   let total=0,direct=0,relay=0,ms=null;
   for(const p of peers.values())if(p.open){
     total++;if(p.path==='relay')relay++;else if(p.path==='direct')direct++;
     if(p.rtt!==null)ms=Math.max(ms||0,Math.round(p.rtt));
   }
   const mode=!total?'waiting':relay&&direct?'mixed':relay?'relay':direct?'direct':'checking';
   return {mode,ms,total,direct,relay};
 }
 const timer=setInterval(watch,200);
 function close(){
   if(closed)return;
   closed=true;clearInterval(timer);stopSignal(peers.get('host')?.ticket);
   for(const key of peers.keys())drop(key);
 }
 Promise.resolve().then(()=>{if(!closed)return startBrowser()})
 .catch(e=>{if(!closed)problem(e instanceof DOMException?'浏览器无法建立直连，请使用新版 Chrome 或 Edge。':e.message)});
 return {cancelInvites,resumeInvites,send,broadcast,drop,close,status};
}

;
'use strict';
// Shared by local travel and the host's horizontal movement check.
const evadeSpeedFactor=5;
const guerrilla={duration:3,speed:1.5,chance:.2};
const killHeal=5;
// Each cast starts its own clock. Only one body can be active at a time.
const formSkill={duration:10,cooldown:40,blend:.45,shrinkSpeed:1.4};
function bodyScaleAt(form,cd){
 if(!form||!cd)return 1;
 const elapsed=formSkill.cooldown-cd;
 const t=Math.max(0,Math.min(1,Math.min(elapsed,formSkill.duration-elapsed)/formSkill.blend));
 return 1+(form<0?-2/3:1.5)*t*t*(3-2*t);
}
function bodySpeed(form){return form<0?formSkill.shrinkSpeed:form>0?0.7:1}
// The same quantized head size drives the host, remote HUD and HP validation.
function headBonus(scale=1){
 return Math.min(headRules.maxBonus,Math.max(0,scale-headRules.initial)*headRules.bonus/headRules.step);
}
function healthLimit(unit,base){
 const gain=Math.round(base*headBonus(unit?.headScale));
 return (base+gain)*(unit?.form===1?5:1);
}
function formWait(unit,form){return (form<0?unit.shrinkCd:unit.growCd)??unit.formCd??0}
function formTime(unit){return Math.max(0,unit.formCd-formSkill.cooldown+formSkill.duration)}
function resetForms(unit){
 unit.form=unit.shrinkReady=unit.growReady=unit.shrinkCd=unit.growCd=unit.formCd=0;
 unit.size=1;
}
function advanceForm(unit,now){
 unit.shrinkCd=Math.max(0,(unit.shrinkReady||0)-now);
 unit.growCd=Math.max(0,(unit.growReady||0)-now);
 // The newest cast drives the visual transition and the legacy wire field.
 unit.formCd=Math.max(unit.shrinkCd,unit.growCd);
 if(unit.form&&(!unit.hp||unit.formCd<=formSkill.cooldown-formSkill.duration)){
   if(unit.form===1)unit.hp/=5;
   unit.form=0;
 }
 unit.size=bodyScaleAt(unit.form,unit.formCd);
}
function beginForm(unit,form,now){
 if((form!==-1&&form!==1)||!(unit.hp>0))return false;
 advanceForm(unit,now);
 if(unit.form||formWait(unit,form)>0)return false;
 if(form<0){unit.shrinkReady=now+formSkill.cooldown;unit.shrinkCd=formSkill.cooldown}
 else{unit.growReady=now+formSkill.cooldown;unit.growCd=formSkill.cooldown}
 unit.form=form;unit.formCd=formSkill.cooldown;
 if(form===1)unit.hp*=5;
 return true;
}
// A kill restarts the grace period. Death reduces size but never resets the timer.
const headRules={initial:2.5,step:.5,grace:20,decay:.05,bonus:.03,maxBonus:.30};
function headScaleAt(unit,now){
 return Math.max(1,(unit.headBase??headRules.initial)-Math.max(0,now-(unit.headFrom??now))*headRules.decay);
}
function syncHead(unit,now,base){
 unit.headScale=Math.round(headScaleAt(unit,now)*1000)/1000;
 // Decay can trim surplus HP. It must never inflict damage below the new limit.
 if(unit.hp>0)unit.hp=Math.min(unit.hp,healthLimit(unit,base));
}
function changeHead(unit,sign,now,base){
 syncHead(unit,now,base);
 const before=healthLimit(unit,base);
 unit.headBase=Math.max(1,headScaleAt(unit,now)+sign*headRules.step);
 unit.headFrom=sign>0?now+headRules.grace:Math.max(now,unit.headFrom||0);
 syncHead(unit,now,base);
 // Award the new capacity once, independently of the weapon's kill heal.
 if(sign>0&&unit.hp>0)unit.hp+=healthLimit(unit,base)-before;
}
// The animated character and the rewind ray test use the same local helmet pivot.
function avatarHelmet(low,flat,lean,scale){
 const x=-lean*(.46-.06*low-.16*flat);
 return {x,y:1.60-.51*low-.65*flat+.135*(scale-1)-.42*x*x,z:.135+.18*low+.05*flat,r:.17*scale};
}
function worldHelmet(x,y,z,yaw,low,flat,lean,scale,headScale){
 const h=avatarHelmet(low,flat,lean,headScale),c=Math.cos(yaw),s=Math.sin(yaw);
 return {cx:x+(-c*h.x+s*h.z)*scale,cy:y+h.y*scale,cz:z+(-s*h.x-c*h.z)*scale,radius:h.r*scale};
}
function avatarParts(parts,L,q,x,y,z,yaw,low,flat,lean,scale,headScale,big=headScale>1){
 const peek=lean?L.leanView(x,y,z,yaw,low,flat,lean,undefined,scale):null;
 const height=peek?peek.eye-y+.21*scale:(1.86-.56*low-.64*flat)*scale;
 const level=y+avatarHeadLevel(height/scale)*scale;
 if(big)parts.push({q,...worldHelmet(x,y,z,yaw,low,flat,peek?.lean||0,scale,headScale)});
 L.playerParts(x,y,z,height,.37*scale,peek,(cx,cz,base,size,radius)=>{
   if(big)size=Math.min(size,level-base);
   if(size>0)parts.push({q,cx,cz,base,size,radius,level});
 });
}
function rayAvatar(parts,x,eye,z,dx,dy,dz,dist){
 const den=dx*dx+dz*dz||1e-9;
 let victim,head=false;
 for(const {q,cx,cy,cz,base,size,radius,level} of parts){
   const sx=cx-x,sz=cz-z;
   if(cy!==undefined){
     const sy=cy-eye,t=sx*dx+sy*dy+sz*dz,gap=radius*radius-(sx-dx*t)**2-(sy-dy*t)**2-(sz-dz*t)**2;
     if(gap<0)continue;
     const half=Math.sqrt(gap),near=Math.max(0,t-half);
     if(t+half>=0&&near<dist){dist=near;victim=q;head=true}
     continue;
   }
   const top=base+size,t=(sx*dx+sz*dz)/den;
   const gap=radius*radius-(sx-dx*t)**2-(sz-dz*t)**2;
   if(gap<0||!dy&&(eye>top||eye<base))continue;
   const half=Math.sqrt(gap/den);
   const near=Math.max(0,t-half,dy?((dy>0?base:top)-eye)/dy:-Infinity);
   const far=Math.min(t+half,dy?((dy>0?top:base)-eye)/dy:Infinity);
   if(near<=far&&near<dist){dist=near;victim=q;head=eye+dy*near>level}
 }
 return {dist,victim,head};
}
// Called only by the simulation that owns HP, once per defeated target.
function creditKill(player,gun,maxHp){
 player.kills++;
 if(player.hp>0&&gun?.killHeal)player.hp=Math.min(maxHp,player.hp+gun.killHeal);
}
const rushPercent=Math.round((guerrilla.speed-1)*100)+'%';
// One independent roll per elimination, never one roll per pellet.
function guerrillaShells(count,roll=Math.random){
 let n=0;
 for(let i=0;i<count;i++)if(roll()<guerrilla.chance)n++;
 return n;
}
// Scale the pellet fan and the moving hip-fire aim offset together.
const shotgunSpreadScale=.765; // .9 × .85, for ADS, hip fire and movement
const pelletUnit=1.584; // 1.32 × 1.20 per original damage step
// Fresh game slots for each round. Solo and the room host read
// the same virtual attributes. No client-supplied score, reach or damage.
function headFactor(base=2.55,bonus=1){
 return Math.round(base*bonus*10000)/10000;
}
function createGameLoadout(){
 return [
   {name:'M14',cap:30,reserve:120,duration:1.72,delay:.212,autoDelay:.112,hit:33,headHit:56,shieldHit:56,roomHit:34,roomHead:80,reach:82,interval:.081,sound:'fire'},
   {name:'P9',cap:18,reserve:54,duration:1.27,delay:.17,autoDelay:.128,hit:33,roomHit:33,reach:82,interval:.093,sound:'side'},
   {name:'折光',cap:0,reserve:0,delay:.54,hit:60,roomHit:60,reach:2.05,interval:.46,sound:'swish',melee:true},
   // Round the loaded half-round up, keeping 1.5 × 20 = 30 total.
   {name:'AWM',cap:8,reserve:22,duration:2.42,delay:1.28,hit:112,roomHit:110,roomHead:250,reach:148,interval:1.12,sound:'deep',optic:true,headBonus:1.5,killHeal},
   {name:'KRM-262',finish:'巨擎涡轮',cap:9,reserve:32,duration:.53,delay:.84,hit:28.512,roomHit:23.76,roomHead:33.264,reach:30,interval:.80,
    sound:'scatter',pump:true,killHeal,pellets:14,cone:.0876*shotgunSpreadScale,tightCone:.0564*shotgunSpreadScale}
 ].map(s=>({...s,mag:s.cap,stock:s.reserve,auto:!!s.autoDelay,readyAt:0}));
}
// The host derives the entire fan from a single shot axis. The orthogonal
// basis keeps the spread circular when firing up a stairwell or down a shaft.
function scatterRays(gun,axis,tight){
 const [x,y,z]=axis,h=Math.hypot(x,z),rx=h?-z/h:1,rz=h?x/h:0;
 const radius=tight?gun.tightCone:gun.cone;
 const rays=[axis];
 for(let i=1;i<gun.pellets;i++){
   const inner=i<4,k=inner?(i-1)/3:(i-4)/(gun.pellets-4);
   const angle=(k+(inner?1/12:0))*Math.PI*2,r=radius*(inner?.42:1);
   const u=r*Math.cos(angle),v=r*Math.sin(angle);
   const dx=x+rx*u-rz*y*v,dy=y+h*v,dz=z+rz*u+rx*y*v;
   const length=Math.hypot(dx,dy,dz);
   rays.push([dx/length,dy/length,dz/length]);
 }
 return rays;
}
function pelletDamage(base,distance){
 // A close hit can drop a full-health opponent. A few distant pellets cannot.
 const fade=Math.max(0,Math.min(1,(distance-6)/20));
 // Keep the same distance bands and 80% falloff. One lost step is now 1.2672 HP.
 const steps=Math.round(base/pelletUnit);
 const lost=steps-Math.max(1,Math.round(steps*(1-.85*fade)));
 return Math.round((base-lost*pelletUnit*.8)*1e4)/1e4;
}
// A short, single-contact game gesture. Check sight to the same avatar
// volume in both modes and never leave a projectile behind.
function bladeContact(layout,kit,targets,allowed,source,axis,headTime){
 const {x,eye,z}=source,[ux,uy,uz]=axis;
 let victim=null,dist=kit.reach;
 for(const b of targets){
   if(!allowed(b))continue;
   const [bx,by,bz,,low=0,flat=0]=b.pos||[b.x,b.y,b.z];
   if(headTime!==undefined&&b.pos){
     const helmet=worldHelmet(bx,by,bz,b.pos[3],low,flat,b.peek?.lean||0,b.size||1,headScaleAt(b,headTime));
     const dx=helmet.cx-x,dy=helmet.cy-eye,dz=helmet.cz-z,span=Math.hypot(dx,dy,dz);
     const gap=Math.max(0,span-helmet.radius);
     if(gap<dist&&(!gap||dx*ux+dy*uy+dz*uz>=span*.806&&layout.trace(x,eye,z,dx/span,dy/span,dz/span,gap)>=gap-.012)){
       victim=b;dist=gap;
     }
   }
   const reach=kit.reach+.84*(b.size||1);
   if(Math.abs(bx-x)>reach||Math.abs(bz-z)>reach)continue;
   const height=b.peek?b.peek.eye-by+.21*(b.size||1):b.pos?(1.86-.56*low-.64*flat)*(b.size||1):(1.86-.42*(b.low||0))*(b.size||1);
   layout.playerParts(bx,by,bz,height,.37*(b.size||1),b.peek,(cx,cz,bottom,size,radius)=>{
     const dx=cx-x,dz=cz-z,h=Math.hypot(dx,dz);
     const dy=Math.min(bottom+size-.03,Math.max(bottom+.03,eye+uy*h))-eye;
     const span=Math.hypot(dx,dy,dz),gap=Math.max(0,span-radius);
     if(!span||gap>=dist||dx*ux+dy*uy+dz*uz<span*.806)return;
     if(layout.trace(x,eye,z,dx/span,dy/span,dz/span,span)<span-.012)return;
     victim=b;dist=gap;
   });
 }
 if(!victim&&layout.devices)dist=layout.trace(x,eye,z,ux,uy,uz,kit.reach);
 return {victim,dist};
}
// The head zone follows the stance and the camera rather than the top
// of an individual lean collider. Keep the eyes inside it while prone.
function avatarHeadLevel(height){
 return height-Math.min(.38,Math.max(.26,height*.29));
}
// A room lives in the host's tab. Only that tab can award points, select
// spawns, apply damage, or advance the round. Remote input is never HTML.
function createMatch(L,name,invitation,events,operation=null){
 const kit=createGameLoadout();
 const isHost=!invitation,code=invitation||roomToken().slice(0,8);
 const id=isHost?'host':roomToken();
 const clock=()=>performance.now()/1000,roster=new Map();
 let goal=15,duration=480,maxHp=100,armory=kit.length;
 let coop=!!(isHost&&operation),raid=null,clockAt=0,swarmAt=0;
 if(coop)maxHp=Number.isInteger(operation.maxHp)&&operation.maxHp>0&&operation.maxHp<=9999?operation.maxHp:mission.defaultHp;
 let mapId=L.id||'core',bigHead=false,randomStart=coop&&operation?.randomStart===true;
 // Both the host validator and the local renderer swap layout together. The
 // invitation URL is a preview only. A full/compact snapshot always wins.
 function selectMap(next){
   if(next!=='yard'&&next!=='duel'&&next!=='core')return false;
   if(next===mapId)return true;
   const level=events.selectMap?.(next);
   if(!level||level.id!==next)return false;
   L=level;mapId=next;return true;
 }
 const inRange=(n,max)=>Number.isSafeInteger(n)&&n>0&&n<=max;
 // Both peers must agree about traversable windows and access points.
 const bridgeLayout=10;
 const compatible=(next,heads,party,p)=>(!heads||p.northRules===1)&&
     (next!=='core'||p.bridgeLayout===bridgeLayout&&(!party||p.northRules===1));
 const validRules=m=>m&&(m.bigHead===undefined||typeof m.bigHead==='boolean')&&inRange(m.goal,999)&&inRange(m.duration,7200)&&m.duration%60===0&&inRange(m.maxHp,9999);
 function configure(m){
   if(!isHost||closed||phase!=='lobby'||!validRules(m))return false;
   const next=m.mapId??mapId,changed=next!==mapId;
   const nextHead=!coop&&(m.bigHead??bigHead)===true;
   if(Array.from(roster.values()).some(p=>p.id!==id&&(
     !compatible(next,nextHead,coop,p)||changed&&(next==='yard'&&p.legacy||next==='duel'&&!p.duel)))){
     events.notice?.('房间里有旧版本玩家，请刷新游戏后重新加入。');return false;
   }
   if(!selectMap(next))return false;
   if(changed)for(const b of roster.values())b.loaded='';
   const nextStart=coop&&(m.randomStart??randomStart)===true;
   if(!changed&&goal===m.goal&&duration===m.duration&&maxHp===m.maxHp&&nextStart===randomStart&&nextHead===bigHead)return true;
   bigHead=nextHead;
   randomStart=nextStart;
   ({goal,duration,maxHp}=m);
   for(const b of roster.values())b.hp=maxHp;
   publish(true);return true;
 }
 const count=team=>Array.from(roster.values()).filter(b=>b.team===team).length;
 const clean=s=>String(s).replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,12)||'玩家';
 let phase='lobby',round=0,deadline=0,scores=[0,0],winner=null,reason='',closed=false;
 let started=false,joined=isHost,seen=clock(),tick=0,lastSnap=-1,out=0,life=-1;
 let effectSeq=0,lastEffect=0;
 const receipts=[],delivered=new Set();
 // Movement can overtake a reliable action on the unordered channel. Track
 // the last ordered sequence, separately from the latest movement sample.
 let after=0,dirty=false,keyframeAt=0;
 const history=[];
 let lastInput='',lastSlot=-1,lastLean=0,lastPull=0,lastSpinPitch,lastFast=false,lastSlide=false,lastCant=false,lastInspect=false,lastThemed=false,lastMove=0,lastPulse=0,lastLobby='',frameAt=0;
 const spawns=[
   [[32.86,4.23,-4.2,-.17],[35.76,5.32,-4.2,-.54],[38.63,4.48,-4.2,-.96],[41.37,4.6,-4.2,-1.12]],
   [[-42.55,-42.2,-10.6,Math.PI],[-46.47,-41.53,-10.6,-2.85],[-38.13,-42.37,-10.6,Math.PI],[-44.66,-43.53,-10.6,2.73]]
 ];
 function member(key,nick,team){
   const b={id:key,name:clean(nick),team,life:0,kills:0,deaths:0,hp:maxHp,used:0,scanUntil:0,seen:clock(),seq:-1,spawn:0,shield:0};
   roster.set(key,b);return b;
 }
 if(isHost)member(id,name,0);
 function respawn(b,override){
   const spots=(L.teamPads||spawns)[b.team],occupied=Array.from(roster.values()).filter(q=>q!==b&&q.hp>0&&q.pos);
   const free=spots.find(([x,z])=>occupied.every(q=>Math.hypot(q.pos[0]-x,q.pos[2]-z)>1.15));
   const [x,z,y,angle]=free||spots[b.deaths%spots.length],s=override||{x,y,z,angle};
   b.pos=[s.x,s.y,s.z,s.angle,0,0,0];b.peek=null;b.pull=0;b.spinPitch=undefined;b.slot=override?0:b.slot??0;b.readyAt=kit.map(()=>0);
   b.life++;b.form=0;b.highUntil=0;b.size=1;b.squeeze=false;
   if(bigHead)syncHead(b,clock(),maxHp);
   b.hp=healthLimit(b,maxHp);b.rushEnd=0;b.spawn=0;b.shield=clock()+2;b.last=clock();b.fireAt=0;b.seq=-1;b.latest=-1;b.credit=.75;b.sent=null;
   b.held=null;b.fast=b.sliding=b.canted=b.inspecting=b.themed=false;b.lastAction=null;b.scheduled=0;b.slotTimes=kit.map(()=>null);
 }
 // Match test hook
 const broadcast=m=>net.broadcast(roster.keys(),m);
 // Keep first-time loading out of the round clock. A short-code joiner
 // may have downloaded a different world. Reconfirm on each lobby snapshot
 // until the host has the acknowledgement. Old core-only peers still work.
 function loading(){
   if(events.prepared?.(mapId)===false)return true;
   for(const b of roster.values())if(b.id!==id&&!b.legacy&&b.loaded!==mapId)return true;
   return false;
 }
 function prepared(){
   if(closed||!joined||phase!=='lobby'||events.prepared?.(mapId)===false)return;
   if(isHost)publish(true);else net.send('host',{kind:'prepared',mapId});
 }
 function publish(force=false){
   if(!isHost||closed||!started)return;
   const now=clock(),running=phase==='play';
   // Push new poses promptly, coalescing multiple guests within a frame.
   // Idle rooms only need clock updates and a periodic reliable keyframe.
   if(!force&&now-frameAt<(running?(dirty?.020:raid?.pending?.026:raid?.061:.18):1.7))return;
   frameAt=now;dirty=false;
   if(bigHead&&phase!=='lobby')for(const b of roster.values())syncHead(b,now,maxHp);
   // Only the display snapshot uses whole HP. Keep fractional hits on the host.
   const players=Array.from(roster.values(),b=>({
     id:b.id,name:b.name,team:b.team,hp:Math.ceil(b.hp),kills:b.kills,deaths:b.deaths,life:b.life,pos:b.pos,at:b.sent,ack:b.seq,slot:b.slot??0,lean:b.peek?.lean||0,pull:b.hp?b.pull||0:0,
     form:b.form||0,formCd:Math.round((b.formCd||0)*1000)/1000,
     shrinkCd:Math.round((b.shrinkCd||0)*1000)/1000,growCd:Math.round((b.growCd||0)*1000)/1000,
     headScale:bigHead&&phase!=='lobby'?b.headScale:1,
     spinPitch:running&&b.hp?b.spinPitch:undefined,
     sliding:!!(running&&b.hp&&b.sliding&&now-b.last<.8),
     canted:running&&b.hp&&b.canted?true:undefined,
     inspecting:running&&b.hp&&b.inspecting?true:undefined,
     themed:running&&b.themed?true:undefined,
     spawnIn:b.hp?0:Math.max(.01,b.spawn-now),shield:Math.max(0,b.shield-now),
     used:b.used,scanLeft:running?Math.max(0,Math.round((b.scanUntil-now)*1000)/1000):0
   }));
   const m={kind:'state',seq:++tick,round,phase,mapId,bigHead,preparing:phase==='lobby'&&loading(),goal,duration,maxHp,scores:scores.slice(),winner,reason,
     remaining:phase==='lobby'||coop?duration:Math.max(0,deadline-now),players};
   if(running&&L.devices)m.mapBits=L.devices.bits();
   if(coop){
     m.coop=true;
     if(phase==='lobby')m.randomStart=randomStart;
     if(raid){
       // Keep the pose lane independent of AI updates.
       const full=force||now>=swarmAt||now>=keyframeAt;
       if(full)swarmAt=now+.06;
       m.raid=raid.snapshot(full);
     }
   }
   if(!running){
     m.armory=kit.length;m.northRules=1;m.bridgeLayout=bridgeLayout;
     // Do not leave a new slot selected at the results screen of an older guest.
     for(const q of players)if(q.slot===4)q.slot=0;
   }
   const reliable=force||!running||now>=keyframeAt||m.raid?.[6].some(e=>e[1]!=='e'&&e[1]!=='c');
   if(reliable)keyframeAt=now+.46;
   else m.transient=true;
   // Confirm the event and HP together on the reliable channel.
   if(receipts.length)m.fx=receipts.splice(0);
   broadcast(m);
   if(running&&!coop){
     // Keep only published, immutable poses. Never restore historical
     // positions to the live simulation or accept them from a client.
     history.push({seq:m.seq,time:now,players});
     while(history.length>16||history[0].time<now-.22)history.shift();
   }else history.length=0;
   apply(m);
 }
 function deliver(e){
   if(!e||e.round!==round||phase!=='play'||!Number.isInteger(e.slot)||e.slot<0||e.slot>=kit.length||
      !Number.isSafeInteger(e.seq)||e.seq<1||e.seq<=lastEffect-64||delivered.has(e.seq)||
      ![e.origin,e.dir].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))||!Number.isFinite(e.dist)||
      Math.abs(Math.hypot(...e.dir)-1)>.011||e.dist>kit[e.slot].reach+.01)return;
   if(e.themed!==undefined&&typeof e.themed!=='boolean')return;
   if(e.intercepted!==undefined&&(!Number.isInteger(e.intercepted)||e.intercepted<0||e.intercepted>=(1<<(kit[e.slot].pellets||1))))return;
   if(e.tight!==undefined&&typeof e.tight!=='boolean')return;
   if(e.refills!==undefined&&(!Number.isInteger(e.refills)||e.refills<0||e.refills>4))return;
   if(e.also!==undefined&&(!Array.isArray(e.also)||e.also.length>3||
      e.also.some(row=>!Array.isArray(row)||row.length!==2||typeof row[0]!=='string'||
        !Number.isInteger(row[1])||row[1]<0||row[1]>3)))return;
   lastEffect=Math.max(lastEffect,e.seq);
   delivered.add(e.seq);
   for(const seq of delivered)if(seq<=lastEffect-64)delivered.delete(seq);
   events.effect(e);
 }
 function apply(m){
   if(!Number.isSafeInteger(m.seq)||!Array.isArray(m.players)||m.players.length>8)return;
   // The motion lane can outpace an ordered hit. Deliver its confirmation
   // once, but never apply an older pose, score or health snapshot.
   const fx=!isHost&&round===m.round&&phase==='play'&&Array.isArray(m.fx)&&m.fx.length<=6?m.fx:null;
   if(m.coop&&m.phase==='play'&&!validRaidPacket(m.raid,m.players.length,m.mapId))return;
   if(m.coop&&m.phase==='play'&&(phase!=='play'||m.round!==round)&&!m.raid[5])return;
   if(m.seq<=lastSnap){
     if(!isHost&&phase==='play'&&coop&&m.round===round&&m.phase==='play'&&m.coop)
       events.raidEvents?.(m.raid[6]);
     if(fx&&m.seq>lastSnap-24&&m.players.some(b=>b?.id===id&&b.life===life))
       for(const e of fx)deliver(e);
     return;
   }
   if(!['lobby','play','end'].includes(m.phase)||!Number.isSafeInteger(m.round)||
      !validRules(m)||!Number.isFinite(m.remaining)||m.remaining<0||m.remaining>m.duration||!Array.isArray(m.scores)||m.scores.length!==2||
      !m.scores.every(n=>Number.isInteger(n)&&n>=0&&n<=m.goal))return;
   if(m.coop&&(m.players.length>4||m.players.some(q=>q?.team!==0)))return;
   const elapsed=m.duration-m.remaining,earned=Math.floor((elapsed+1e-7)/30);
   if(!m.players.every(b=>b&&typeof b.id==='string'&&typeof b.name==='string'&&b.name.length<=12&&
      [b.hp,b.life,b.kills,b.deaths,b.spawnIn,b.shield,b.scanLeft].every(n=>Number.isFinite(n)&&n>=0)&&
       [-1,0,1].includes(b.form??0)&&[b.formCd,b.shrinkCd,b.growCd].every(v=>v===undefined||Number.isFinite(v)&&v>=0&&v<=formSkill.cooldown)&&
       Number.isFinite(b.headScale??1)&&(b.headScale??1)>=1&&(b.headScale??1)<=(m.bigHead?headRules.initial+headRules.step*b.kills:1)&&
       Number.isInteger(b.hp)&&b.hp<=healthLimit(b,m.maxHp)&&b.scanLeft<=4.000001&&Number.isInteger(b.used)&&b.used>=0&&b.used<=earned&&
      (b.team===0||b.team===1)&&
      (Number.isInteger(b.slot)&&b.slot>=0&&b.slot<kit.length)&&
       (b.lean===undefined||Number.isFinite(b.lean)&&Math.abs(b.lean)<=1)&&
       (b.canted===undefined||typeof b.canted==='boolean')&&
       (b.themed===undefined||typeof b.themed==='boolean')&&
       (b.spinPitch===undefined||Number.isFinite(b.spinPitch)&&Math.abs(b.spinPitch)<=1.571)&&
       (b.pull===undefined||Number.isFinite(b.pull)&&b.pull>=0&&b.pull<=1)&&
      (m.phase==='lobby'||Array.isArray(b.pos)&&b.pos.length===7&&b.pos.every(Number.isFinite))))return;
   const me=m.players.find(b=>b.id===id);
   if(!me){if(joined)events.error('已离开房间，请重新加入');return}
   const next=m.mapId??'core';
   if(!isHost&&m.phase==='lobby'&&!compatible(next,m.bigHead,m.coop,m)){
     events.error('房主还在使用旧版，请房主刷新游戏后重新开房。');return;
   }
   if(!isHost&&m.phase==='lobby')armory=m.armory===kit.length?kit.length:4;
   if(m.phase==='play'&&phase==='play'&&m.round===round&&next!==mapId)return;
   if(!selectMap(next))return;
   if(!isHost&&m.phase==='play'){
     if(phase!=='play'||m.round!==round)L.devices?.reset();
     L.devices?.apply(m.mapBits);
   }
   if(fx)for(const e of fx)deliver(e);
   lastSnap=m.seq;joined=true;seen=clock();phase=m.phase;round=m.round;
   ({goal,duration,maxHp}=m);
   coop=!!m.coop;bigHead=!!m.bigHead&&!coop;
   let tagged=0;
   for(const other of m.players)if(other.id!==id)tagged=Math.max(tagged,other.scanLeft);
   const state={...m,armory,scans:earned-me.used,nextScan:30*(earned+1)-elapsed,used:me.used,scanLeft:me.scanLeft,tagged,id,host:'host',code,team:me.team,running:phase==='play',kills:me.kills,deaths:me.deaths,shield:me.shield,spawnIn:me.spawnIn};
   if(phase==='lobby'){
     if(!isHost&&m.preparing)prepared();
     const key=JSON.stringify([mapId,m.preparing,goal,duration,maxHp,bigHead,m.randomStart,m.players]);
     if(key!==lastLobby){lastLobby=key;events.lobby(state)}
   }else if(phase==='play'){
     // Respawning resets the host's visible kit. Always send a reliable
     // equip even if the new life starts with the same rifle and finish.
     if(life!==me.life){lastInput=null;lastSlot=-1;lastMove=-Infinity;after=0}
     life=me.life;lastLobby='';state.network=net.status?.();events.frame(state,me);
   }else if(phase==='end'){
     life=-1;events.finish(state);
   }
 }
 function start(){
   if(closed||!isHost||phase!=='lobby'||!count(0)||!coop&&!count(1)||loading())return;
   net.cancelInvites?.();
   receipts.length=0;phase='play';scores=[0,0];round++;deadline=clock()+duration;winner=null;reason='';
   for(const b of roster.values()){
     b.kills=b.deaths=b.slot=b.scanUntil=b.used=b.morphId=0;resetForms(b);b.pos=null;
     b.headBase=headRules.initial;b.headFrom=clock()+headRules.grace;b.headScale=bigHead?headRules.initial:1;
   }
   // Reset the host's devices before drawing spawn points or baking paths.
   if(coop)L=events.coopLayout?.(mapId)||L;
   L.devices?.reset();
   if(coop){
     const seed=mission.newSeed(L,randomStart),pads=mission.pads(L,seed,randomStart);let i=0;
     for(const b of roster.values()){
       const [x,z,y,angle]=pads[i++];
       respawn(b,{x,y,z,angle});b.shield=b.burning=b.wet=b.hurtAt=b.healAt=0;
     }
     raid=events.createRaid(L,roster,maxHp,seed,pads);
     clockAt=clock();swarmAt=0;
   }else for(const b of roster.values())respawn(b);
   publish(true);
 }
 function finish(why){
   if(phase!=='play')return;
   winner=coop?(raid.done==='cleared'?0:1):!count(0)?1:!count(1)?0:scores[0]===scores[1]?-1:scores[0]>scores[1]?0:1;
   reason=why;phase='end';publish(true);
 }
 function leavePlayer(key){
   if(!roster.delete(key))return;
   net.drop(key);
   if(phase==='play'&&!coop&&(!count(0)||!count(1)))finish('对方队伍已离场');
   else publish(true);
 }
 function change(b,team){
   if(coop||phase!=='lobby'||!(team===0||team===1)||count(team)>=4)return;
   b.team=team;publish(true);
 }
 function team(t){
   if(isHost)change(roster.get(id),t);
   else net.send('host',{kind:'team',team:t});
 }
 function returnToRoom(){
   if(phase!=='end')return;
   if(isHost){
     phase='lobby';lastLobby='';scores=[0,0];winner=null;reason='';
     raid=null;
     net.resumeInvites?.();
     for(const b of roster.values()){
       b.used=b.scanUntil=b.kills=b.deaths=b.spawn=b.shield=b.pull=0;
       b.hp=maxHp;b.headScale=1;resetForms(b);b.pos=null;b.peek=null;
     }
     publish(true);
   }
   else events.wait();
 }
 // Earn on the host's round clock, including time spent respawning.
 // The next use number makes a delayed duplicate harmless even after
 // the 4-second reveal expires. Repeated key presses cannot drain the reserve.
 function activate(b,m){
   if(coop||phase!=='play'||!b.hp||m.round!==round||m.life!==b.life||m.use!==b.used+1)return false;
   const now=clock();
   if(now>=deadline||now<b.scanUntil||m.use*30>duration-(deadline-now)+1e-7)return false;
   b.used++;b.scanUntil=now+4;publish(true);return true;
 }
 let morphId=0;
 function transform(b,m){
   if(phase!=='play'||m.round!==round||m.life!==b.life||!Number.isSafeInteger(m.use)||m.use<=b.morphId)return false;
   b.morphId=m.use;
   const now=clock();
   if(!coop&&now>=deadline||!beginForm(b,m.form,now))return false;
   // A jump started just before expiry can still be in the air after the
   // body returns to normal. Only the host can grant this landing window.
   if(b.form===1)b.highUntil=now+formSkill.duration+1.5;
   publish(true);return true;
 }
 function morph(form){
   if(closed||phase!=='play'||life<0||(form!==-1&&form!==1))return false;
   const request={kind:'morph',round,life,form,use:++morphId};
   if(isHost)return transform(roster.get(id),request);
   net.send('host',request);return true;
 }
 function scan(used){
   if(closed||phase!=='play'||life<0||!Number.isSafeInteger(used))return false;
   const request={kind:'scan',round,life,use:used+1};
   if(isHost)return activate(roster.get(id),request);
   net.send('host',request);return true;
 }
 // The initiator plays immediately. Send one reliable cue to the other
 // participants only, independent of movement packets and team membership.
 let sentCue=0,roomCue=0;
 const validCue=m=>Number.isSafeInteger(m.seq)&&m.seq>0&&
   (m.cue==='reveal'||m.cue==='evade'||m.cue==='spin');
 function relayCue(b,m){
   if(phase!=='play'||!b.hp||m.round!==round||m.life!==b.life||
      !validCue(m)||m.seq<=(b.lastCue||0))return;
   b.lastCue=m.seq;
   if(b.id!==id)events.announce?.(m.cue);
   const recipients=[...roster.keys()].filter(key=>key!==b.id&&key!==id);
   net.broadcast(recipients,{kind:'cue',round,seq:++roomCue,cue:m.cue});
 }
 function announce(cue){
   if(closed||phase!=='play'||life<0)return;
   const m={kind:'cue',round,life,seq:++sentCue,cue};
   if(isHost)relayCue(roster.get(id),m);
   else net.send('host',m);
 }
 // Input snapshots carry a life number. Late packets from before a respawn
 // cannot move the new character back to the previous location.
 function validPosition(x,y,z,low,high,boost){
   if(L.lab.ladder.contains(x,y,z)||L.extra.north?.cable.contains(x,y,z)||
      L.extra.north?.river.contains(x,y,z)||L.extra.coast?.cable.contains(x,y,z))return true;
   return L.can(x,z,y,.35,null,low,high,boost)&&y>=L.ground(x,z,.358,y)-.08&&
     L.airOK(x,z,y,L.ground(x,z,.362,y),high,boost)&&y+1.81-.56*low<=L.overhead(x,z,.358,y)+.08;
 }
 function validSizedPosition(b,x,y,z,low,now){
   if(checkSizedPosition(b,x,y,z,low,now))return true;
   // Positions arrive rounded to millimetres. A diagonal coastline can
   // cut through that one cell. Test its corners with all the same rules.
   if(L.extra.coast&&!L.extra.section(x,z,y)){
     for(const u of [x-.0005,x+.0005])for(const v of [z-.0005,z+.0005])
       if(L.extra.section(u,v,y)==='coast'&&checkSizedPosition(b,u,y,v,low,now))return true;
   }
   return false;
 }
 function checkSizedPosition(b,x,y,z,low,now){
   // Only host-confirmed effects can extend horizontal take-off reach.
   // Include a final landing after the buff, never grant extra movement credit.
   const small=b.form===-1||b.shrinkReady>now+formSkill.cooldown-formSkill.duration-1.2;
   const boosted=b.rushEnd>0&&b.rushEnd>now-1.2;
   const boost=(small?formSkill.shrinkSpeed:1)*(boosted?guerrilla.speed:1);
   if(validPosition(x,y,z,low,b.highUntil>now,boost)){
     b.squeeze=b.form===-1;
     return true;
   }
   // On expiry allow a tiny player to walk away from a nearby crate
   // before restoring the standard clearance. The floor test must use
   // the same small footprint, or a box beside us becomes the floor.
   if(b.form!==-1&&!b.squeeze)return false;
   if(!L.can(x,z,y,.116,null,low,false,boost)||y<L.ground(x,z,.118,y)-.08||
      !L.airOK(x,z,y,L.ground(x,z,.122,y),false,boost)||y+1.81-.56*low>L.overhead(x,z,.118,y)+.08)return false;
   b.squeeze=true;return true;
 }
 function accept(b,m){
   if(phase!=='play'||!b.hp||m.life!==b.life||m.round!==round||
      !Number.isSafeInteger(m.seq)||m.seq<=b.latest)return;
   if(m.slot!==undefined&&(!Number.isInteger(m.slot)||m.slot<0||m.slot>=kit.length))return;
   const v=m.pos;
   if(!Array.isArray(v)||v.length!==7||!v.every(Number.isFinite))return;
   const [x,y,z,angle,low,flat,move]=v,now=clock(),lean=m.lean??0;
   advanceForm(b,now);
   if(!Number.isFinite(lean)||Math.abs(lean)>1)return;
   if(m.fast!==undefined&&typeof m.fast!=='boolean')return;
   if(m.sliding!==undefined&&typeof m.sliding!=='boolean')return;
   if(m.canted!==undefined&&typeof m.canted!=='boolean')return;
   if(m.inspecting!==undefined&&typeof m.inspecting!=='boolean')return;
   if(m.themed!==undefined&&typeof m.themed!=='boolean')return;
   if(m.tight!==undefined&&typeof m.tight!=='boolean')return;
   if(m.spinPitch!==undefined&&(!Number.isFinite(m.spinPitch)||Math.abs(m.spinPitch)>1.571))return;
   const pull=m.pull??0;
   if(!Number.isFinite(pull)||pull<0||pull>1||pull&&m.dir)return;
   if(m.transient&&!m.dir&&Number.isSafeInteger(m.after)&&m.after>0&&m.after>b.latest&&m.after<m.seq){
     // One pending sample per guest suffices. A dropped action on a path
     // change must not block movement indefinitely.
     if(!b.held||m.seq>b.held.packet.seq)b.held={packet:m,until:b.held?.until??now+.18};
     return;
   }
   if(Math.abs(angle)>1e6||Math.min(low,flat,move)<0||Math.max(low,flat,move)>1.001)return;
   // Keep a high-water mark even for a dropped sample. A later arrival
   // cannot replace a fresher position just because that sample was invalid.
   b.latest=m.seq;
   if(b.id!=='host'){
     // Measure from the last accepted sample across the entire disconnect
     // window. A 3s gap can legitimately cover 22m on this map.
     const [u,h,w]=b.pos,elapsed=Math.min(16,Math.max(0,now-b.last));
     // Deduct actual travel from host time, not the spacing of packets in a
     // burst. Sender deltas only trim unused time, they never grant credit.
     const budget=Math.min(16,b.credit+elapsed);
     // A final fast sample can be lost just before the reliable key-off
     // update. Account for that interval, then restore the normal limit.
     const rate=(m.fast||b.fast?evadeSpeedFactor:1)*bodySpeed(b.form);
     // Count just the boosted part of an interval spanning the expiry.
     // Only a kill resolved here on the host can raise the speed limit.
     const boosted=Math.max(0,Math.min(now,b.rushEnd)-Math.max(b.last,b.rushEnd-guerrilla.duration));
     const cable=L.extra.coast?.cable;
     // Use the cable's speed only while crossing its measured corridor.
     // A mixed foot/ride snapshot can straddle the mount or dismount.
     const riding=cable&&(cable.contains(x,y,z)||cable.contains(u,h,w));
     const travel=Math.hypot(x-u,z-w)/Math.max(8.3*rate,riding?cable.speed:0);
     const cost=Math.max(travel-(guerrilla.speed-1)*Math.min(boosted,travel/guerrilla.speed),Math.abs(y-h)/12);
     if(cost>budget)return;
     // Position is rounded to a millimetre on the wire. Test both sides
     // of a prop edge and allow for the floor falling away on downhill jumps.
     // A delayed pose must not skip the locked gate, even across a lost frame.
     const gate=L.extra?.north?.staffGate;
     if(gate&&!gate.unlocked&&gate.contains(x,y,z)||L.devices?.crosses(u,h,w,x,y,z))return;
     if(!validSizedPosition(b,x,y,z,low,now))return;
     const sent=Number.isSafeInteger(m.at)?m.at:null;
     const span=sent===null?elapsed:b.sent===null?0:Math.max(0,(sent-b.sent)/1000);
     b.credit=Math.min(budget-cost,Math.max(.75,budget-span));
     b.sent=sent;
   }else b.sent=Number.isSafeInteger(m.at)?m.at:null;
   dirty=true;
   b.pos=v;b.seq=m.seq;b.last=now;b.slot=m.slot??b.slot;b.pull=pull;b.spinPitch=m.spinPitch;b.fast=!!m.fast;
   // Visual only. Sliding gets the same position and speed checks as running.
   b.sliding=!!m.sliding&&!pull&&!b.fast;
   b.canted=b.slot===3&&!!m.canted&&!pull;
   // The reliable equip/shot carries the finish. Compact movement can omit it.
   b.themed=(b.slot===0||b.slot===3)&&(m.themed??(!!m.transient&&!!b.themed));
   b.inspecting=!!m.inspecting&&!m.dir&&!pull&&!b.canted&&!b.sliding;
   // Keep the seven movement fields compatible with earlier rooms. Peeking
   // never consumes movement credit or changes the player's floor.
   b.peek=lean?L.leanView(x,y,z,angle,low,flat,lean,undefined,b.size):null;
   if(m.dir)fire(b,m,now);
   if(b.held&&b.latest>=b.held.packet.after){
     const next=b.held.packet;b.held=null;
     if(next.seq>b.latest)accept(b,next);
   }
   if(dirty)publish();
 }
 function fire(b,m,now){
   if(!coop&&now>=deadline){finish('时间到');return}
   if(!Array.isArray(m.dir)||m.dir.length!==3||!m.dir.every(Number.isFinite)||
     Math.abs(Math.hypot(...m.dir)-1)>.01)return;
   const slot=b.slot,item=kit[slot];
   const due=Math.max(b.fireAt,b.readyAt[slot]);
   const stamp=Number.isSafeInteger(m.at)?m.at:null;
   // A burst of valid inputs may arrive together. Borrow at most 150 ms
   // against the next host deadline. Sender time can only veto, never
   // grant an unbounded rate or reset that deadline.
   if(now<due&&(due-now>.15||stamp===null||b.lastAction===null||stamp-b.lastAction<75||
      b.slotTimes[slot]!==null&&stamp-b.slotTimes[slot]<item.interval*1000))return;
   // Preserve the spacing of a running stream if the network stalls and then
   // delivers a batch. Recover only time already paid on the host clock;
   // a fresh burst cannot claim previous idle time or reset the rate cap.
   const gap=stamp!==null&&b.lastAction!==null?(stamp-b.lastAction)/1000:0;
   const paced=b.id!=='host'&&gap>=.075&&gap<=.5?Math.min(now,b.scheduled+gap):now;
   const when=b.scheduled=Math.max(due,now-.42,paced);
   b.fireAt=when+.075;b.readyAt[slot]=when+item.interval;b.shield=0;
   b.slotTimes[slot]=b.lastAction=stamp;
   if(raid){
     raid.fire(b,m.dir,slot,!!m.tight,b.themed,now);
     return;
   }
   const [px,y,pz,,low,flat]=b.pos;
   const {x,eye,z}=b.peek||{x:px,eye:y+(1.65-.56*low-.64*flat)*b.size,z:pz};
   // Classify all contacts against the same immutable pose and shield state.
   // Group all the pellets from one shell into a single hit receipt.
   const hits=new Map();
   let range=item.reach,intercepted=0;
   if(item.melee){
     const {victim,dist}=bladeContact(L,item,roster.values(),q=>q.hp>0&&q.team!==b.team&&q.shield<=now,{x,eye,z},m.dir,bigHead?now:undefined);
     range=dist;
     if(victim)hits.set(victim,{damage:item.roomHit,head:false});
     else if(dist<item.reach)L.devices?.strike(x+m.dir[0]*dist,eye+m.dir[1]*dist,z+m.dir[2]*dist);
   }else{
     const view=b.id!=='host'&&Number.isSafeInteger(m.view)?
       history.find(s=>s.seq===m.view&&now-s.time<=.22):null;
     const parts=[];
     for(const q of roster.values()){
       if(!q.hp||q.team===b.team||q.shield>now)continue;
       const seen=view?.players.find(player=>player.id===q.id);
       if(seen&&(!seen.hp||seen.life!==q.life))continue;
       const [u,h,w,yaw,c,f]=seen?.pos||q.pos;
       const scale=seen?bodyScaleAt(seen.form,seen.formCd):q.size||1;
       const helmet=bigHead?(seen?.headScale??headScaleAt(q,now)):1;
       avatarParts(parts,L,q,u,h,w,yaw,c,f,seen?seen.lean:q.peek?.lean||0,scale,helmet,bigHead);
     }
     const axes=item.pump?scatterRays(item,m.dir,m.tight===true):[m.dir];
     for(let i=0;i<axes.length;i++){
       const [dx,dy,dz]=axes[i];
       const {dist,victim,head}=rayAvatar(parts,x,eye,z,dx,dy,dz,L.trace(x,eye,z,dx,dy,dz,item.reach));
       range=Math.min(range,dist);
       if(!victim){
         if(dist<item.reach&&L.devices?.strike(x+dx*dist,eye+dy*dist,z+dz*dist))intercepted|=1<<i;
         continue;
       }
       intercepted|=1<<i;
       const total=hits.get(victim)||{damage:0,head:false};
       const base=head?(item.roomHead??item.roomHit):item.roomHit;
       total.damage+=item.pump?pelletDamage(base,dist):base;
       total.head||=head;
       hits.set(victim,total);
     }
   }
   L.devices?.commit();
   const event={kind:'effect',seq:++effectSeq,round,slot,source:b.id,head:false,kill:false,
     origin:[x,eye,z],dir:m.dir,dist:range};
   // Replicate the fan and the rays stopped by players using the same receipt.
   // A moving target must not leave holes in the wall behind it on other screens.
   if(item.pump&&m.tight===true)event.tight=true;
   if(intercepted)event.intercepted=intercepted;
   if(b.themed)event.themed=true;
   for(const [victim,{damage,head}] of hits){
     if(bigHead)syncHead(victim,now,maxHp);
     const fresh=victim.hp===healthLimit(victim,maxHp);
     victim.hp=Math.max(0,Math.round((victim.hp-damage)*1e4)/1e4);
     const kill=!victim.hp;
     if(kill){
       // A client can receive a newer health snapshot before the hit receipt.
       // Only the host can tell if this shell took a target from full to zero.
       if(item.pump){
         if(fresh)event.fresh=true;
         b.rushEnd=now+guerrilla.duration;
         event.refills=(event.refills||0)+guerrillaShells(1);
       }
       victim.deaths++;victim.spawn=now+3;victim.shield=0;
       advanceForm(victim,now);
       if(bigHead){changeHead(b,1,now,maxHp);changeHead(victim,-1,now,maxHp)}
       creditKill(b,item,healthLimit(b,maxHp));
       scores[b.team]=Math.min(goal,scores[b.team]+1);
     }
     if(!event.target)Object.assign(event,{target:victim.id,head,kill});
     else (event.also??=[]).push([victim.id,Number(head)+2*Number(kill)]);
   }
   events.effect(event);
   if(hits.size)receipts.push(event);
   else broadcast(event);
   if(scores[b.team]>=goal)finish('达到目标分数');
   else if(hits.size)publish(true);
 }
 function input(pos,dir,slot=0,lean=0,pull=0,reliable=false,spinPitch,fast=false,sliding=false,canted=false,inspecting=false,tight=false,themed=false){
   if(closed||phase!=='play'||life<0)return;
   const now=clock();
   // Deliver a final pose before pausing or using a position-bound reader.
   lean=Math.round(lean*1000)/1000;
   pull=Math.round(pull*1000)/1000;
   const release=reliable||themed!==lastThemed||fast!==lastFast||sliding!==lastSlide||canted!==lastCant||inspecting!==lastInspect||(spinPitch==null)!==(lastSpinPitch==null)||lastLean!==0&&lean===0||lastSlot!==slot||lastPull>0&&pull===0||lastInput?.[6]>0&&pos[6]===0;
   if(!dir&&!release&&now-lastMove<.016)return;
   if(!dir&&!release&&lastLean===lean&&lastPull===pull&&lastSpinPitch===spinPitch&&lastInput&&
      now-lastMove<.85&&pos.every((n,i)=>n===lastInput[i]))return;
   lastInput=pos;lastMove=now;lastLean=lean;lastSlot=slot;lastPull=pull;lastSpinPitch=spinPitch;
   const m={kind:'pose',round,seq:++out,life,pos,dir,slot,lean,pull,spinPitch,at:Math.round(now*1000),transient:!dir&&!release};
   lastFast=fast;lastSlide=sliding;lastCant=canted;lastInspect=inspecting;
   lastThemed=themed;
   if((slot===0||slot===3)&&themed)m.themed=true;
   if(inspecting)m.inspecting=true;
   if(dir&&slot===4&&tight)m.tight=true;
   if(canted)m.canted=true;
   if(sliding)m.sliding=true;
   if(fast)m.fast=true;
   if(dir)m.view=lastSnap;
   if(!m.transient)after=m.seq;
   else if(after)m.after=after;
   if(isHost){accept(roster.get(id),m);return}
   net.send('host',m);
 }
 // Only submit intentions. Check the accepted pose and life on the host.
 function fieldAction(b,m){
   if(phase!=='play'||m.round!==round||m.life!==b.life||!b.hp)return;
   if(m.action==='staff'){
     const id=m.index??0;
     if(!Number.isInteger(id)||id<0)return;
     const gate=L.devices?.gates[id];
     if(!gate||!b.pos||b.burning||b.wet||!coop&&clock()>=deadline)return;
     if(gate.near(b.pos[0],b.pos[1],b.pos[2])&&gate.swipe())publish(true);
     return;
   }
   if(!raid)return;
   if(m.action==='douse')raid.douse(b);
   if(m.action==='pickup')raid.pickup(b,m.index);
   dirty=true;publish();
 }
 function interact(action,index){
   if((!coop&&action!=='staff')||closed||phase!=='play')return;
   const m={kind:'field',action,index,round,life};
   if(isHost)fieldAction(roster.get(id),m);else net.send('host',m);
 }
 function receive(other,m){
   if(closed||!started)return;
   if(isHost){
     let b=roster.get(other);
     if(!b&&m.kind==='join'){
       const limit=coop?4:8;
       if(phase!=='lobby'||roster.size>=limit){
         net.send(other,{kind:'reject',full:roster.size>=limit});return;
       }
       if(!compatible(mapId,bigHead,coop,m)||
          coop&&m.coop!==2||mapId==='yard'&&m.maps!==1||mapId==='duel'&&(m.maps!==1||m.duel!==1)){
         net.send(other,{kind:'reject',update:true});
         events.notice?.('有玩家使用旧版，请把新版邀请链接发给对方。');return;
       }
       b=member(other,m.name,coop||count(0)<=count(1)?0:1);b.northRules=m.northRules;b.bridgeLayout=m.bridgeLayout;b.legacy=m.maps!==1;b.duel=!b.legacy&&m.duel===1;b.loaded=m.mapId===mapId?mapId:'';
       publish(true);return;
     }
     if(!b)return;
     b.seen=clock();
     if(m.kind==='join')publish(true);
     if(m.kind==='leave')leavePlayer(other);
     if(m.kind==='team')change(b,m.team);
     if(m.kind==='prepared'&&phase==='lobby'&&m.mapId===mapId&&b.loaded!==mapId){
       b.loaded=mapId;publish(true);
     }
     if(m.kind==='pose')accept(b,m);
     if(m.kind==='scan')activate(b,m);
     if(m.kind==='morph')transform(b,m);
     if(m.kind==='field')fieldAction(b,m);
     if(m.kind==='cue')relayCue(b,m);
   }else{
     if(m.kind==='state')apply(m);
     if(!joined&&m.kind==='reject')events.error(m.update?'请用房主分享的最新版链接重新加入。':m.full?'房间已满':'对局已开始，请等下一局再加入');
     if(m.kind==='closed')events.error('房主已离开，房间已解散');
     if(m.round!==round||phase!=='play')return;
     if(other==='host'&&m.kind==='cue'&&validCue(m)&&m.seq>roomCue){
       roomCue=m.seq;events.announce?.(m.cue);
     }
     // A living player's camera is driven by local physics. Even an older host's
     // delayed correction must not rewrite this client's position or velocity.
     if(m.kind==='effect')deliver(m);
   }
 }
 function pulse(){
   if(!started||closed)return;
   const now=clock();
   if(phase==='play')L.devices?.update();
   if(isHost){
     let revived=false;
     for(const b of roster.values()){
       if(b.id!==id&&now-b.seen>16){leavePlayer(b.id);continue}
       if(phase==='play'&&(b.form||b.shrinkCd||b.growCd)){
         const prev=b.size;
         advanceForm(b,now);
         if(prev!==b.size){
           dirty=true;
           if(b.peek)b.peek=L.leanView(...b.pos.slice(0,6),b.peek.lean,undefined,b.size);
         }
       }
       if(b.held&&b.held.until<=now){const pending=b.held.packet;b.held=null;pending.after=0;accept(b,pending)}
       if(!coop&&phase==='play'&&!b.hp&&now>=b.spawn){respawn(b);revived=true}
     }
     if(phase==='play'&&raid){
       raid.advance(Math.max(0,Math.min(.12,now-clockAt)));clockAt=now;
       if(raid.done)finish(raid.done==='cleared'?'已清除全部守卫':'全员阵亡');
       else publish();
     }else if(phase==='play'&&now>=deadline)finish('时间到');
     else publish(revived);
   }else{
     if(now-seen>16){events.error('房主响应超时，请重新加入房间。');return}
     if(now-lastPulse>(joined?2.1:1.35)){
       lastPulse=now;
       if(joined&&phase==='play'&&now-lastMove<1.05)return;
       net.send('host',joined?{kind:'ping'}:{kind:'join',name,maps:1,duel:1,mapId,coop:2,northRules:1,bridgeLayout});
     }
   }
 }
 const timer=setInterval(pulse,25);
 const net=createRoomNet(code,id,{
   ready(){started=true;seen=clock();lastPulse=-Infinity;if(isHost)publish(true);else pulse()},
   receive,problem:events.error,notice:events.notice,reach:events.reach,
   quality(other,ms,path,hint){if(!closed&&phase==='lobby')events.quality?.(other,ms,path,hint)},
   disconnected(other){if(!closed&&isHost&&roster.has(other))leavePlayer(other)}
 });
 function leave(){
   if(closed)return;closed=true;clearInterval(timer);
   if(started){
     if(isHost)broadcast({kind:'closed'});
     else net.send('host',{kind:'leave'});
   }
   net.close();
 }
 return {configure,start,team,input,scan,morph,announce,leave,returnToRoom,prepared,interact};
}

;
'use strict';
// Authoritative PvE lineup. Normal posts still come from the layout. A hard
// round moves the entire ground detachment and varies each rooftop position.
const mission=(()=>{
 const posts={2:'shield',3:'heavy',7:'flame',10:'shield',11:'heavy',13:'flame',15:'shield',18:'heavy',19:'flame',21:'shield',23:'sniper',24:'sniper',25:'sniper'};
 // Physical dimensions shared by the rendered helmet, shield and shot test.
 const shieldFit={center:.909,front:.48,back:.177,top:.882,half:.409,headY:1.563,headZ:.143,duck:.147,radius:.148};
 // Scales are relative to the standard player, independent of temporary forms.
 const infantrySize=.985,flameSize=.85*1.05*1.05,ninjaSize=.85*1.05;
 // Only normal PvE scales incoming damage. Retain tenths until HP is displayed.
 const normalDamage=base=>base*8/10;
 const normalHits={rifle:[8,10,12].map(normalDamage),heavy:normalDamage(6),jet:normalDamage(5),sniper:normalDamage(44)};
 const burnDamage=hard=>hard?3:normalDamage(3);
 const patterns={
   shield:{name:'盾兵',damage:normalDamage(8),size:1,bodyScale:2,capacity:1000,visor:4.8,color:'#73ebff',range:23,wind:.39,period:3,spacing:.074,spread:.46,live:.46,rest:2.15,ready:'护盾',cue:'瞄准',act:'连射',recover:'回充'},
   heavy:{name:'机枪兵',hp:1600,size:1.5,head:6,color:'#ffd564',range:20.4,wind:.79,live:.689*3,rest:2.15,ready:'警戒',cue:'预热',act:'连射',recover:'冷却'},
   flame:{name:'喷火兵',hp:1200,size:flameSize,head:headFactor(undefined,1.5),color:'#ff9663',range:5.32,wind:.73,live:1.21*3,rest:2.43,ready:'接近',cue:'蓄热',act:'喷射',recover:'冷却'},
   sniper:{name:'狙击兵',hp:150,color:'#ffba73',range:72,wind:1.38,live:.14,rest:3.3,ready:'警戒',cue:'锁定',act:'射击',recover:'拉栓'},
   ninja:{name:'忍者',hp:165,size:ninjaSize,damage:43,color:'#dfb4ff',range:4.35,wind:.135,live:.34,rest:.4,slash:.36,ready:'潜伏',cue:'蓄力',act:'突刺',recover:'收刀'}
 };
 // Scale both shot and burst clocks, keeping seven rounds in each burst.
 const shieldRate=.85;
 const hardShield={...patterns.shield,damage:7.2,visor:5.52,wind:.23,period:patterns.shield.period/shieldRate,spacing:.064/shieldRate,spread:.25,accuracy:.85};
 const hardHeavy={...patterns.heavy,wind:1.5,live:patterns.heavy.live+2};
 const ninjaInterval=1.15;
 const hardNinja={...patterns.ninja,intervalScale:ninjaInterval,rest:patterns.ninja.rest*ninjaInterval};
 const hardPatterns={...patterns,shield:hardShield,heavy:hardHeavy,ninja:hardNinja};
 const defaultHp=150;
 // Riflemen cover a post. Measure each new leg from the original spawn so
 // repeated patrols (or players rounding multiple corners) cannot drag a squad away.
 const normalPatrol={radius:4,limit:7,memory:1.5};
 const hardPatrol={radius:6,limit:9,memory:1.8};
 const outdoorPatrol={radius:8,limit:11,memory:1.8};
 const fieldGuard={radius:7,limit:11,memory:4.3};
 function nearPost(b,x,z,r=b.patrol.limit){
   return (x-b.homeX)**2+(z-b.homeZ)**2<=r*r;
 }
 function canFollow(b,x,y,z){
   return !b.patrol||Math.abs(y-b.homeY)<1.25&&nearPost(b,x,z);
 }
 // Ease off the outward part of a strafe near the edge. A hard reversal
 // here would make a guard alternate between advancing and retreating.
 function defend(b,dx,dz){
   const x=b.x-b.homeX,z=b.z-b.homeZ,d=Math.hypot(x,z);
   if(d<=b.patrol.limit-2.5)return [dx,dz];
   const edge=Math.min(1,(d-b.patrol.limit+2.5)/2.5);
   const pull=edge*edge*(Math.max(0,(dx*x+dz*z)/d)+.85)/d;
   return [dx-x*pull,dz-z*pull];
 }
 const exterior=[
   n=>n.z< -45&&n.x< -17, n=>n.z< -45&&n.x>17,
   n=>n.z>=-41.4&&n.z< -18&&Math.abs(n.x)<16,
   n=>n.z>=-15&&n.z<=14&&Math.abs(n.x)<16,
   n=>n.z>21&&n.x>=0&&n.x<27, n=>n.z>17&&n.x>27,
   n=>n.z< -45&&Math.abs(n.x)<14, n=>n.x>30&&n.z> -23&&n.z< -12, n=>n.z>21&&n.x< -3
 ];
 // Fallback for layouts built without the southern and western extensions.
 const districtPosts=[
   n=>n.z> -60&&n.z< -45, n=>n.z> -22&&n.z<16, n=>n.z>21,
   n=>n.x< -83&&n.z< -62, n=>Math.abs(n.x)>10&&Math.abs(n.x)<23&&n.z< -82,
   n=>n.x>53&&n.x<82&&n.z< -82, n=>Math.abs(n.x)<4.8&&n.z< -61&&n.z> -82&&n.y> -8.3,
   n=>n.x>=96&&n.x<=135.5&&n.z< -54&&n.z>=-110, n=>n.x>96&&n.z> -46
 ];
 // Reassign existing actor slots, never their weapon or model. Leave 3, 4,
 // 3, 4, 3 indoors including one corner candidate in each building. Preserve
 // roof slots 23–25 and the six ninja slots 39–44 for the shared raid.
 const fieldPosts=[
   // North plaza and the ground level under the executive building.
   [5,1, n=>n.z< -46],
   [5,44,n=>Math.abs(n.x)<16&&n.z> -29&&n.z<16],
   // Dorms, bank, control, bridge, sand and staff checkpoints.
   [6,4, n=>n.x< -83&&n.z< -63],
   [6,6, n=>n.x>=-82&&n.x< -27&&n.z< -81],
   [6,8, n=>Math.abs(n.x)<14&&n.z< -99],
   [6,9, n=>Math.abs(n.x)<5&&n.z> -83&&n.z< -61&&n.y> -8.3],
   [6,14,n=>n.x>24&&n.x<53&&n.z< -83],
   [6,16,n=>n.x>53&&n.x<81&&n.z< -79],
   // Factory checks use the same local axes as the buildings.
   [6,19,n=>n.x>=81&&n.x<109&&n.z> -110&&n.z< -85,'factory'],
   [6,22,n=>n.x>56&&n.z< -96&&(n.x<80||n.z< -111),'factory'],
   [6,26,n=>n.x>=64&&n.x<83&&n.z> -81&&n.z< -54,'factory'],
   [6,27,n=>n.x>=85&&n.z> -81&&n.z< -54,'factory'],
   [6,28,n=>n.x>70&&n.z>=-46&&n.z< -20,'tanks'],
   [6,29,n=>n.x>70&&n.z>=-20,'tanks'],
   // West parking, west gate and helipad. Guard the garden and ascent bridge.
   [7,30,n=>n.x< -116&&n.z< -57],
   [7,31,n=>n.x< -74&&n.x> -116&&n.z>=-57&&n.z< -14],
   [7,32,n=>n.x< -72&&n.z>=-12&&n.z<24],
   [7,33,n=>n.x> -23&&n.x<12&&n.z>31&&n.z<=51],
   [7,34,n=>Math.abs(n.x)<5.8&&n.z>=-46&&n.z<22&&n.y> -4.5,'railway'],
   // Barge, transfer hall and south quay.
   [7,35,n=>n.x< -83&&n.z>=30&&n.z<69,'pier'],
   [7,13,n=>n.x> -68&&n.x< -49&&n.z>45&&n.z<62,'pier'],
   [7,36,n=>n.x> -80&&n.x< -38&&n.z>=63&&n.z<76,'pier'],
   // Drop, test bay, north apron and south access road.
   [7,37,n=>n.x>36&&n.x<48&&n.z>71&&n.z<83,'testStand'],
   [7,38,n=>n.x>54&&n.x<92&&n.z>66&&n.z<88,'testStand'],
   [7,45,n=>n.x>66&&n.z>50&&n.z<65,'testStand'],
   [7,46,n=>n.x>=30&&n.x<100&&n.z>=89&&n.z<=103,'testStand'],
   // Hangar, upper launch platform, control cabin and eastern tank yard.
   [7,47,n=>n.x< -36&&n.z>=88,'launchPad'],
   [7,2, n=>n.x>=-36&&n.x< -9&&n.z>108&&n.z<132&&n.y> -4,'launchPad'],
   [7,48,n=>n.x> -34&&n.x< -9&&n.z>=132,'launchPad'],
   [7,49,n=>n.x>=0&&n.x<=14&&n.z>=88,'launchPad']
 ];
 const postCache=new WeakMap();
 function postPools(L,points){
   if(!postCache.has(points)){
     const lists=[];
     const locations=new Map();
     for(const n of points[7]){
       const area=L.extra.coast.region(n.x,n.z,n.y);
       if(!area)continue;
       if(!locations.has(area.id))locations.set(area.id,[]);
       locations.get(area.id).push(n);
     }
     for(const [sector,slot,inside,site] of fieldPosts){
       const frame=(site==='factory'||site==='tanks')?L.extra.north[site]:L.extra.coast.areas.get(site)?.frame;
       const source=sector===7&&site?(locations.get(site)||[]):points[sector];
       lists[slot]=frame?source.filter(n=>inside({x:frame.U(n.x,n.z),z:frame.V(n.x,n.z),y:n.y})):source.filter(inside);
     }
     postCache.set(points,lists);
   }
   return postCache.get(points);
 }
 const totals={core:50,yard:15,duel:8};
 const count=L=>totals[L.id];
 const ninjaCount=L=>L.arena?(L.yard?3:2):6;
 // Each vetted entry has room for four operators on the same floor. Facing
 // is in eighth-turns clockwise from north. The default keeps the old pads.
 const entries={
   core:[[-47.25,-39.45,-10.6,3],[41.85,3.75,-4.2,-3],[-44.55,10.05,-7.34,2],
         [51.75,-36.75,-5.4,-2],[-.45,-39.45,-6.6,4],[24.75,23.55,-5,-2]],
   yard:[[-11.55,9.15,0,0],[15.45,-5.25,0,-2],null],
   duel:[[-9.15,-.35,0,2],[7.05,6.85,0,-1],null]
 };
 const districtEntries=entries.core.concat([
   [-40,-85.5,-8,0,'dorm'],[.45,-101,-8,4],[35,-98.65,-8,2],[67.5,-88.45,-8,4],
   [74,-97.5,-8,4,'factory'],[74,-67,-8,0,'factory'],[75.2,-45,-8,0,'tanks']
 ]);
 const coastEntries=districtEntries.concat([
   [-76,36,-7.34,4,'pier'],[-16,93,-7.34,4,'launchPad'],[42,60,-7.34,4,'testStand'],[-100.5,-26.5,-7.34,4]
 ]);
 const placed=new WeakMap();
 function sites(L){
   if(!placed.has(L)){
     const {coast,north}=L.extra;
     const convert=([x,z,y,turn,site])=>{
       if(!site)return turn==null?[x,z,y]:[x,z,y,turn];
       const frame=site==='dorm'?north.parcels.dorm:(site==='factory'||site==='tanks')?north[site]:coast.areas.get(site).frame;
       const q=frame.point(x,z,y);
       if(turn!=null)q.push(turn-frame.yaw*4/Math.PI);
       return q;
     };
     placed.set(L,{entries:(coast?coastEntries:districtEntries).map(convert),drops:(coast?coastDrops:districtDrops).map(convert)});
   }
   return placed.get(L);
 }
 const entryList=L=>L.extra?.north?sites(L).entries:entries[L.id];
 function startLabel(id){return id==='core'?'总裁室':id==='yard'?'南闸':'南庭'}
 function pads(L,seed,randomStart=false){
   if(!randomStart)return L.teamPads?.[0]||[0,-1.33,1.33,-2.66].map(d=>[L.spawn.x+d,L.spawn.z,0,L.spawn.angle]);
   const options=entryList(L),entry=options[seed%options.length];
   if(!entry)return L.teamPads[1];
   const [x,z,y,turn]=entry,angle=turn*Math.PI/4,u=Math.sin(angle),v=-Math.cos(angle);
   return [[0,0],[1.5,0],[-1.5,0],[0,1.5]].map(([side,back])=>[x-v*side-u*back,z+u*side-v*back,y,angle]);
 }
 // Avoid consecutive repeats, especially on the one-case arena maps.
 const lastCases=new Map(),lastEntry=new Map();
 function newSeed(L,randomStart=false){
   const prior=lastCases.get(L.id);
   let seed=Math.floor(Math.random()*0x7ffffffe)+1,points=drops(L,seed);
   const options=entryList(L).length;
   for(let i=0;i<64;i++){
     if((!randomStart||lastEntry.get(L.id)!==seed%options)&&!points.some(p=>prior?.includes(p)))break;
     seed=(seed+104728)%0x7ffffffe+1;
     points=drops(L,seed);
   }
   if(randomStart)lastEntry.set(L.id,seed%options);
   lastCases.set(L.id,points);
   return seed;
 }
 function rng(seed){
   return ()=>{
     seed=(Math.imul(seed,1664525)+1013904223)>>>0;
     return seed/4294967296;
   };
 }
 // One case per chosen zone, on verified level ground away from stairs
 // and spawn pads. Only the seed crosses the wire, never client coordinates.
 const supplyZones={
   core:[
     [[25.65,8.25,0],[-18.45,-25.95,0],[-9.45,11.85,1.35],[4.95,-12.45,0],[8.55,13.65,1.65],[-11.25,-6.15,0],[22.05,-7.95,0],[0.45,1.05,1.05]],
     [[-43.65,-43.05,-10.6],[-24.75,-8.85,-7.34],[-20.25,-30.45,0],[-44.55,-20.55,-7.34],[-33.75,-30.45,-5.6],[-38.25,-8.85,-7.34],[-21.15,-17.85,0],[-44.55,-30.45,-5.6]],
     [[37.35,3.75,-4.2],[66.15,14.55,-5],[55.35,-6.15,-4.2],[29.25,-10.65,-4.2],[50.85,10.05,-4.2],[41.85,-7.95,-4.2],[65.25,2.85,-5],[29.25,10.95,0]],
     [[-49.95,16.35,-3.34],[-16.65,12.75,-3.34],[-40.05,-7.95,-7.34],[-31.95,28.05,-3.34],[-33.75,9.15,-7.34],[-52.65,1.05,-7.34],[-44.55,28.05,-3.34],[-39.15,19.05,-7.34]],
     [[30.15,-34.05,-1.4],[52.65,-15.15,0.47],[51.75,-43.95,-1.4],[34.65,-15.15,0.47],[52.65,-28.65,-5.4],[37.35,-44.85,-5.4],[39.15,-25.95,-5.4],[25.65,-20.55,-1.4]],
     [[39.15,19.95,-5],[-27.45,-49.35,-10.6],[49.95,-58.35,-5.4],[-22.95,28.95,-7.34],[5.85,-14.25,-5.4],[5.85,-55.65,-8],[7.65,22.65,-7.34],[54.15,22.65,-5],[-51.75,-56.55,-10.6],[28.35,-47.55,-5.4]]
   ],
   yard:[
     [[-5.25,-3.45,0],[15.45,16.35,0],[16.35,-16.95,0],[-16.95,-16.95,0],[-1.65,13.65,0],[-16.95,8.25,0],[10.95,0.15,0],[1.05,-16.95,0],[-16.95,-3.45,0],[7.35,9.15,0],[-0.75,4.65,0],[-7.95,-16.95,0]]
   ],
   duel:[
     [[-1.05,-1.25,0],[9.75,13.15,0],[-10.05,13.15,0],[10.65,-12.95,0],[-10.95,-12.95,0],[10.65,-0.35,0],[-0.15,-12.95,0],[-10.95,-3.05,0],[4.35,5.95,0],[-8.25,5.05,0],[6.15,-6.65,0],[-5.55,-7.55,0]]
   ]
 };
 const districtDrops=[
   [-41.53,-105.59,-4.4,null,'dorm'],[-46.05,-99,-8,null,'dorm'],[-30,-99.25,-8,null,'dorm'],[-14.89,-91.56,-8],
   [2.98,-108.71,-8],[-5.05,-64.6,-9.25],[38,-105,-8],[56.52,-92.73,-8],[67.4,-106.42,-8],
   [72.6,-85.4,-8,null,'factory'],[90,-97.5,-4.4,null,'factory'],[99.7,-67,-4.4,null,'factory'],
   [73.8,-65.4,-8,null,'factory'],[82.1,-11.85,-4.4,null,'tanks'],[104,-24.95,-8,null,'tanks']
 ];
 const coastDrops=districtDrops.concat([
   [-65,50,-3.74,null,'pier'],[-91,50,-7.34,null,'pier'],[69,86,-3.74,null,'testStand'],[81,59,-7.34,null,'testStand'],
   [-18,135,-3.74,null,'launchPad'],[-44,111,-3.74,null,'launchPad'],[-134,-79,-4.4],[1,42,-7.34]
 ]);
 const supplyCount=L=>Math.max(1,L.supply.length-2);
 function drops(L,seed){
   const rand=rng(seed^0x2d71bb53),zones=supplyZones[L.id].slice();
   const count=supplyCount(L),out=[];
   const peripheral=L.extra?.north?Math.floor(rand()*count):-1;
   const outside=L.extra?.north?sites(L).drops:null;
   for(let i=0;i<count;i++){
     if(i===peripheral){out.push(outside[Math.floor(rand()*outside.length)]);continue}
     const zone=zones.splice(Math.floor(rand()*zones.length),1)[0];
     out.push(zone[Math.floor(rand()*zone.length)]);
   }
   return out;
 }
 function lineup(L,hard){
   const roles=L.roles||posts;
   const rows=L.spawns.map(([x,z,type,h,sector],i)=>{
     const role=roles[i]||'',roof=role==='sniper'?L.roofs[i-23]:null;
     return {x,y:roof?h:L.floorY(x,z,h),z,type,sector,role,roof};
   });
   if(hard){
     // Reinforcements along the approaches, not all on the main bridge.
     const extra=L.arena?Array(L.yard?3:2).fill(0):[0,1,2,4,...exterior.map((_,i)=>L.extra?.north&&i>=3?6:5)];
     for(const [i,sector] of extra.entries())rows.push({type:1+i%2,sector,role:'',post:sector>=5?i-4:-1});
     for(let i=0;i<ninjaCount(L);i++)rows.push({type:2,sector:L.arena?0:i,role:'ninja'});
     if(!L.arena){
       while(rows.length<totals.core)rows.push({type:1+rows.length%2,sector:5,role:''});
       if(L.extra?.coast)for(const [sector,slot] of fieldPosts)rows[slot].sector=sector;
     }
   }
   return rows;
 }
 function body(role,type,hard=false,sector=0){
   const pattern=(hard?hardPatterns:patterns)[role];
   const hp=pattern?.hp??[88,100,129][type]*(pattern?.bodyScale||1);
   const size=role?(pattern?.size??.85):infantrySize;
   const core={hp,maxHp:hp,size,low:0};
   if(!role)return {...core,patrol:!hard?normalPatrol:sector===5?outdoorPatrol:hardPatrol};
   return {...core,...(hard&&sector>=6?{patrol:fieldGuard}:{}),role,pattern,stage:'ready',progress:0,pulse:0,charge:0,action:0,
     field:pattern.capacity||0,screen:role==='shield'?1:0,glint:0,reset:0,hot:0,
     barrel:0,jet:0,jetPitch:0,jetTime:0,showRole:false};
 }
 function spawn(L,nav,seed,cases=drops(L,seed),starts=pads(L)){
   const rand=rng(seed),points=nav.patrolMap(),roster=lineup(L,true),out=[];
   // Reserve the full squad footprint, even for a solo entry. Ignore height:
   // an NPC directly upstairs or underneath is still too close to a start.
   const danger=L.arena?10:12;
   function unsafe(x,z){
     for(const p of starts)if((p[0]-x)**2+(p[1]-z)**2<danger**2)return true;
     return false;
   }
   function onSupply(x,y,z){
     for(const p of cases)if((p[0]-x)**2+(p[1]-z)**2+(p[2]-y)**2<2.56)return true;
     return false;
   }
   // A spawn must share the same walkable network as the main plaza.
   const outdoorIsland=L.arena?null:points[5].find(n=>n.z< -45&&Math.abs(n.x)<7)?.island;
   const pools=L.extra?.coast?postPools(L,points):null,occupied=[];
   // Keep the inner loop on three coordinates per guard. Actor objects have
   // different layouts for every weapon and include full combat state.
   const verticalWeight=pools?3:1.6;
   function clearance(x,y,z){
     let d=1000;
     for(let j=0;j<occupied.length;j++){
       const b=occupied[j];
       d=Math.min(d,(b.x-x)**2+(b.z-z)**2+verticalWeight*(b.y-y)**2);
     }
     return d;
   }
   for(const [idx,row] of roster.entries()){
     const {sector,role,roof,post}=row;
     let chosen=null;
     if(roof)chosen={x:roof.x+(rand()-.5)*6.2,z:roof.z,y:roof.y};
     else{
       const list=pools?.[idx]||points[sector],ambush=role==='ninja',large=role==='heavy';
       const preferred=!pools&&sector>=5&&post>=0?(L.extra?.north?districtPosts:exterior)[post]:null;
       let top=-Infinity,separated=false;
       // Sample across the whole post, not only the first street in survey
       // order. If entry pads or supply crates rule out most candidates,
       // keep searching the entire list. A coprime stride visits each cell once.
       const offset=Math.floor(rand()*list.length);
       const stride=pools&&list.length%53?53:1;
       const range2=sector>=5?20**2:11**2;
       for(let i=0;i<list.length;i++){
         if(pools&&i>=96&&separated&&(!ambush||chosen.corner))break;
         const n=list[(offset+i*stride)%list.length],{x,z,y}=n;
         if(sector>=6&&preferred&&!preferred(n))continue;
         if((pools||sector>=5)&&n.island!==outdoorIsland||large&&!n.large||unsafe(x,z))continue;
         if(onSupply(x,y,z))continue;
         const d=clearance(x,y,z);
         if(d<3.15)continue;
         const apart=d>=range2*.64;
         let score=rand()*7+(pools?Math.min(26,d*26/range2)+(apart?24:0):Math.min(4,d/11));
         if(preferred&&preferred(n))score+=18;
         if(ambush&&n.corner)score+=pools?12:16;
         if(!L.arena&&sector<5&&Number.isFinite(row.y)&&Math.abs(y-row.y)<1.95)score+=4;
         if(score>top){top=score;chosen=n;separated=apart}
       }
     }
     if(!chosen||unsafe(chosen.x,chosen.z))throw new Error('无法生成可达巡逻点 '+L.id+' / '+sector+' / '+idx);
     const {x,y,z,local,corner}=chosen;
     occupied.push({x,y,z});
     out.push({...row,...body(role,row.type,true,sector),idx,x,y,z,local,corner,lane:chosen.large,homeX:x,homeY:y,homeZ:z,
       angle:roof?(roof.side>0?0:Math.PI):rand()*Math.PI*2,wait:role==='ninja'?.45+rand()*1.05:rand()*.76,
       think:rand()*.093,phase:rand()*6,move:0,seen:0,flash:0,hit:0,alert:0,dead:0,cool:0,blocked:0,
       side:rand()<.5?1:-1,next:0,rollAt:0,hold:0});
   }
   return out;
 }
 // Shared fire clock for both difficulties. A launched burst plays out
 // against its last bearing. No second burst starts without line of sight.
 function ranged(b,time,dt,contact,dir,hard,shoot,cue){
   const shield=b.role==='shield',spec=b.pattern,lead=shield?spec.wind:(hard?.84:spec.wind);
   const period=shield?spec.period:hard?2.95:4.25,spacing=shield?spec.spacing:0;
   const live=shield?spacing*6+.052:.14;
   if(shield){
     b.glint=Math.max(0,b.glint-4.6*dt);b.pulse=Math.max(0,b.pulse-3.5*dt);
     b.reset=Math.max(0,b.reset-dt);
     if(!b.field&&!b.reset)b.field=spec.capacity;
     b.screen+=((b.field?1:0)-b.screen)*(1-Math.exp(-13*dt));
   }
   const visible=contact&&dir.d<=spec.range&&Math.cos(b.angle-dir.ang)>.83;
   if(!visible)b.acquireAt=null;
   else b.acquireAt??=time;
   if(b.stage==='act'){
     if(visible&&shield)b.aim=dir;
   }else if(!visible||time<(b.burstAt||0)-lead-1e-7){
     b.stage=time<(b.burstAt||0)?'rest':'ready';b.charge=0;b.aim=null;
     b.progress=b.stage==='ready'?0:Math.max(0,1-(b.burstAt-time)/period);
     return;
   }else{
     if(b.stage!=='wind'){
       b.stage='wind';b.fireTime=Math.max(b.burstAt||0,b.acquireAt+lead);
       cue(b,shield?'ward':'lock');
     }
     b.progress=b.charge=Math.min(1,1-(b.fireTime-time)/lead);
     if(shield||b.charge<.8||!b.aim)b.aim=dir;
     b.aimPitch=Math.atan2(b.aim.dy,b.aim.d);
     if(time+1e-7<b.fireTime)return;
     b.burstAt=b.fireTime+period;b.stage='act';b.fired=0;
   }
   b.progress=Math.min(1,(time-b.fireTime)/live);
   while(b.fired<(shield?7:1)&&time+1e-7>=b.fireTime+spacing*b.fired){
     b.fired++;
     const aim=b.aim;
     b.aimPitch=Math.atan2(aim.dy,aim.d);
     shoot(b,aim,shield?spec.spread:hard?.056:.108,shield?spec.damage:hard?44:normalHits.sniper,shield?30:78,shield?'rapid':'deep');
     b.flash=1;b.pulse=.68;
   }
   if(time>=b.fireTime+live){b.charge=b.progress=0;b.stage='rest';b.aim=null}
 }
 return {walkSpeed:4.75,normalHits,burnDamage,nearPost,canFollow,defend,shieldFit,defaultHp,hardHeavy,hardPatterns,supplyHp:100,drops,supplyCount,totals,count,ninjaCount,posts,patterns,pads,startLabel,newSeed,rng,body,lineup,spawn,ranged};
})();

;
'use strict';
function ballisticContact(f,old,end,bots,players,L){
 const d=f.dir,{sin,cos}=Math;
 let victim=null,head=false,absorbed=false;
 const test=(b,x,z,bottom,height,radius,headAt=1.46)=>{
   let dx=x-f.x,dz=z-f.z,h2=d.x*d.x+d.z*d.z;
   const mid=(dx*d.x+dz*d.z)/(h2||1e-8);
   const dd=radius*radius-(dx-d.x*mid)**2-(dz-d.z*mid)**2;
   if(dd<0)return;
   const half=Math.sqrt(dd/(h2||1e-8));
   const lo=d.y===0?-Infinity:((d.y>0?bottom:bottom+height)-f.y)/d.y;
   const hi=d.y===0?Infinity:((d.y>0?bottom+height:bottom)-f.y)/d.y;
   if(d.y===0&&(f.y<bottom||f.y>bottom+height))return;
   const t=Math.max(old,mid-half,lo);
   if(t>Math.min(end,mid+half,hi))return;
   end=t;victim=b;head=f.y+d.y*t>bottom+headAt;absorbed=false;
 };
 if(bots){
   for(const b of bots)if(b.hp>0){
     const s=b.size||1,duck=b.stage==='roll'?Math.max(.42,Math.sin(Math.PI*b.progress)*.91):.42*(b.low||0);
     if(b.role!=='shield'){
       test(b,b.x,b.z,b.y+.02*s,(1.86-duck)*s,.398*s,(1.46-duck)*s);
       continue;
     }
     // A shield carrier tucks the helmet into the window. Keep shoulders
     // and helmet separate, including when fired on from the side or rear.
     const fit=mission.shieldFit,open=b.screen,nx=sin(b.angle),nz=cos(b.angle);
     const crown=fit.headY-fit.duck*open;
     test(b,b.x,b.z,b.y+.02,crown-.13,.347,Infinity);
     const hx=b.x+nx*fit.headZ-f.x,hy=b.y+crown-f.y,hz=b.z+nz*fit.headZ-f.z;
     const along=hx*d.x+hy*d.y+hz*d.z;
     const disc=fit.radius**2-(hx-d.x*along)**2-(hy-d.y*along)**2-(hz-d.z*along)**2;
     if(disc>=0){
       const half=Math.sqrt(disc),at=Math.max(old,along-half);
       if(at<=end&&at<=along+half){end=at;victim=b;head=true;absorbed=false}
     }
     if(!b.field||open<.5)continue;
     const toward=nx*d.x+nz*d.z;
     const depth=(f.x-b.x)*nx+(f.z-b.z)*nz;
     const side=(f.x-b.x)*nz-(f.z-b.z)*nx,across=d.x*nz-d.z*nx;
     const height=.018+.982*open;
     if(toward<-.001){
       const t=(fit.front-depth)/toward;
       if(t>=old&&t<=end){
         const u=Math.abs(side+across*t)/open,v=(f.y+d.y*t-b.y-fit.center)/height;
         if(v>-.702&&v<fit.top&&u<(v>.70?fit.half:.488)){
           end=t;victim=b;head=false;
           absorbed=u<=.35&&v>=.394&&v<=.623?'pane':true;
         }
       }
     }
     // The short, visible lip above the window catches downward shots.
     // Overhead fire beyond its rear edge can still hit the carrier.
     if(d.y<-.001){
       const t=(b.y+fit.center+fit.top*height-f.y)/d.y,z=depth+t*toward;
       if(t>=old&&t<=end&&z>=fit.back&&z<=fit.front&&Math.abs(side+across*t)<=fit.half*open){
         end=t;victim=b;head=false;absorbed=true;
       }
     }
   }

 }else for(const p of players){
   if(p.hp<=0)continue;
   const scale=p.size||1,height=(p.peek||p).eye-p.y+.17*scale,level=p.y+avatarHeadLevel(height/scale)*scale;
   L.playerParts(p.x,p.y,p.z,height,.34*scale,p.peek,(x,z,base,h,r)=>test(p,x,z,base,h,r,level-base));
 }
 return {end,victim,head,absorbed};
}

// One simulation for offline and hosted hard missions. Only the host owns
// guard decisions, damage, equipment pickups, flames and the victory clock.
const raidStages=['ready','wind','act','rest','roll'];
function createRaid(L,nav,roster,maxHp,seed,starts){
 const {sin,cos,hypot,atan2,abs,min,max,round}=Math;
 const cases=mission.drops(L,seed),shieldAim=mission.rng(seed^0xe2a5172);
 const rand=mission.rng(seed^0x4e9813),bots=mission.spawn(L,nav,seed,cases,starts),sites=nav.patrolMap();
 const ninjas=bots.filter(b=>b.role==='ninja');
 const routes=new Map();
 for(const area of sites)for(const n of area){
   if(!routes.has(n.local))routes.set(n.local,[]);
   routes.get(n.local).push(n);
 }
 for(const b of bots)if(b.patrol){
   b.stops=routes.get(b.local).filter(p=>abs(p.y-b.homeY)<.85&&mission.nearPost(b,p.x,p.z,b.patrol.radius));
 }
 // Pick two distinct indoor sectors with a real corner and a clear approach.
 // The seed fixes both the posts and the direction each sentry faces.
 if(!L.arena){
   const choose=mission.rng(seed^0x87ba91);
   const posts=ninjas.filter(b=>b.corner&&b.sector<5).map(b=>{
     const start=choose()*2*Math.PI;
     let angle=start,reach=0;
     for(let i=0;i<12;i++){
       const yaw=start+i*Math.PI/6;
       for(const d of [5,3,1.5]){
         if(d<=reach)break;
         const x=b.x+d*sin(yaw),z=b.z+d*cos(yaw);
         if(L.sectorAt(x,z,b.y)===b.sector&&abs(L.floorY(x,z,b.y)-b.y)<.15&&
            L.can(x,z,b.y,.39)&&nav.clearPath(b,x,z,b.y)){angle=yaw;reach=d;break}
       }
       if(reach===5)break;
     }
     return {b,angle,reach,score:reach+choose()*3};
   }).filter(p=>p.reach>0);
   for(const {b,angle} of posts.sort((a,b)=>b.score-a.score).slice(0,2)){
     b.ambush={x:b.x,y:b.y,z:b.z,angle};b.hiding=true;b.angle=angle;b.low=1;
   }
 }
 const projectiles=[],events=[],players=[],kit=createGameLoadout();
 let time=0,kills=0,supplies=0,serial=0,done='',finishAt=0;
 const clip=(x,l=0,r=1)=>Math.max(l,Math.min(r,x));
 const emit=(type,...args)=>events.push([++serial,type,...args]);
 const cue=(b,sound)=>emit('c',b.idx,sound);
 const snap=x=>round(x*1000)/1000;
 function refresh(){
   players.length=0;
   for(const q of roster.values()){
     if(!q.hp||!q.pos)continue;
     const [x,y,z,,low,flat]=q.pos;
     q.x=x;q.y=y;q.z=z;q.eye=y+(1.65-.56*low-.64*flat)*(q.size||1);
     players.push(q);
   }
 }
 function damage(q,amount,b,head=false,burn=false){
   if(!q?.hp||time<3.25||finishAt||!roster.has(q.id))return;
   q.hp=max(0,round((q.hp-amount)*10)/10);q.hurtAt=time;
   emit('h',q.id,b?.idx??-1,head?1:0,amount);
   if(!q.hp){
     q.deaths++;q.burning=0;q.wet=0;q.shield=0;
     if(!players.some(p=>p.hp>0&&roster.has(p.id)))finishAt=time+.55;
   }else if(burn&&!q.burning)q.burning=time+1;
 }
 function douse(q){
   if(q?.hp&&q.burning&&!q.wet)q.wet=time+2;
 }
 function pickup(q,i){
   const at=cases[i];
   if(!at||!q?.hp||!q.pos||supplies&(1<<i)||!Number.isInteger(i))return;
   const [x,y,z]=q.pos;
   if(hypot(at[0]-x,at[1]-z)>1.54||abs(y-L.floorY(at[0],at[1],at[2]||0))>1.05)return;
   const before=Math.ceil(q.hp);
   supplies|=1<<i;q.hp=min(healthLimit(q,maxHp),q.hp+mission.supplyHp);
   emit('s',q.id,i,Math.ceil(q.hp)-before);
 }
 function heal(q){
   if(q.burning){
     if(q.burning<=time+1e-8){q.burning+=1;damage(q,mission.burnDamage(true),null)}
     if(q.wet&&q.wet<=time+1e-8){q.burning=q.wet=0;emit('w',q.id)}
   }else if(q.hp>0&&q.hp<Math.ceil(healthLimit(q,maxHp)*.65)&&time-(q.hurtAt||0)>6.5&&time>=(q.healAt||0)){
     q.hp=min(Math.ceil(healthLimit(q,maxHp)*.65),q.hp+1);q.healAt=time+1/4.2;
   }
 }
 function fire(q,axis,slot,tight,themed,clock){
   if(!q?.hp||q.wet||done||finishAt||!q.pos)return;
   const gun=kit[slot],[px,y,pz,,low,flat]=q.pos;
   const origin=q.peek||{x:px,z:pz,eye:y+(1.65-.56*low-.64*flat)*(q.size||1)};
   const {x,eye,z}=origin;
   const rays=gun.pump?scatterRays(gun,axis,tight):[axis];
   const hits=new Map(),result=[];
   let mask=0,dist=gun.reach;
   for(let i=0;i<rays.length;i++){
     const [u,v,w]=rays[i];
     let victim,head=false,absorbed=false,end;
     if(gun.melee){
       ({victim,dist:end}=bladeContact(L,gun,bots,b=>b.hp>0,origin,axis));
       if(victim?.role==='shield')absorbed=victim.field>0&&victim.screen>.5&&
         (x-victim.x)*sin(victim.angle)+(z-victim.z)*cos(victim.angle)>.1;
     }else{
       const wall=L.trace(x,eye,z,u,v,w,gun.reach);
       ({victim,head,absorbed,end}=ballisticContact({x,y:eye,z,dir:{x:u,y:v,z:w}},0,wall,bots,null,L));
       nearShot(x,eye,z,u,v,w,end);
     }
     if(!victim){
       if(end<gun.reach&&L.devices?.strike(x+u*end,eye+v*end,z+w*end)){mask|=1<<i;dist=min(end,dist)}
       continue;
     }
     mask|=1<<i;dist=min(end,dist);
     const b=victim,h=hits.get(b)||{body:0,shield:0,pane:false,head:false};
     const base=gun.pump?pelletDamage(gun.hit,end):(absorbed?gun.shieldHit:head?gun.headHit:null)??gun.hit;
     if(absorbed){h.pane||=absorbed==='pane';h.shield+=base*(absorbed==='pane'?b.pattern.visor:1)}
     else{
       h.head||=head;
       // AWM body kills use the usual damage and scoring path, without a critical hit.
       const lethalBody=gun.optic&&b.role==='ninja'&&!head;
       h.body+=lethalBody?b.maxHp:base*(head?headFactor(b.pattern?.head,gun.headBonus):1);
     }
     hits.set(b,h);
   }
   let wins=0;
   for(const [b,h] of hits){
     const fresh=b.hp===b.maxHp;
     if(h.shield){
       b.field=max(0,round((b.field-h.shield)*1e6)/1e6);b.glint=1;
       if(!b.field){b.reset=5.45;b.stage='rest';b.charge=0;b.burstAt=max(b.burstAt||0,time+1.18)}
     }
     if(h.body){
       b.hp=max(0,round((b.hp-h.body)*1e6)/1e6);b.hit=1;b.headHit=h.head;
       if(!b.seen||b.enemy!==q.id)b.react=time+.13;
       b.last={x:px,y,z:pz};b.seen=b.patrol?.memory??(b.ambush?1.3:4.6);
       b.wait=0;b.hold=0;b.enemy=q.id;b.repath=0;
       if(!b.hp){
         kills++;wins++;creditKill(q,gun,healthLimit(q,maxHp));
         b.dead=.001;b.jet=b.charge=b.hot=b.screen=0;b.showRole=false;
         if(kills===bots.length)finishAt=time+1.52;
       }
     }
     result.push([b.idx,(h.head?1:0)|(!b.hp?2:0)|(h.shield?4:0)|(h.pane?8:0)|(fresh?16:0)|(h.shield&&!b.field?32:0)|(h.body?64:0)]);
   }
   L.devices?.commit();
   const shells=wins&&gun.pump?guerrillaShells(wins,rand):0;
   if(wins&&gun.pump)q.rushEnd=clock+guerrilla.duration;
   emit('p',q.id,slot,[x,eye,z].map(snap),axis.map(n=>round(n*1e5)/1e5),+!!tight,+!!themed,mask,snap(dist),result,shells);
 }
 function shot(b,aim,spread,damage,reach,sound){
   const h=b.y+(1.36-.395*b.low)*b.size;
   const jitter=()=>(rand()*2-1)*spread;
   let x=aim.dx+jitter(),y=aim.dy+jitter(),z=aim.dz+jitter();
   // A wider aim error on 15% of shield shots. The tracer and damage still
   // follow the same physical ray, even if someone steps into its path.
   if(b.role==='shield'&&shieldAim()>=b.pattern.accuracy){
     const side=(shieldAim()<.5?-1:1)*(.83+.45*shieldAim())/aim.d;
     x+=side*aim.dz;z-=side*aim.dx;
   }
   const d=hypot(x,y,z)||1;x/=d;y/=d;z/=d;
   const wall=L.trace(b.x,h,b.z,x,y,z,reach);
   const dir={x,y,z};
   const f={x:b.x,y:h,z:b.z,dir,dist:wall,wall:wall<reach,idx:b.idx,speed:b.role==='sniper'?168:76,damage,traveled:0};
   projectiles.push(f);
   const impact=ballisticContact(f,0,wall,null,players,L);
   emit('e',b.idx,sound,[b.x,h,b.z].map(snap),[x,y,z].map(n=>round(n*1e4)/1e4),
     snap(impact.end),+(!impact.victim&&wall<reach));
   b.flash=1;
 }
 function advanceBullets(dt){
   for(let i=projectiles.length-1;i>=0;i--){
     const f=projectiles[i],end=min(f.traveled+dt*f.speed,f.dist);
     const {victim,head}=ballisticContact(f,f.traveled,end,null,players,L);
     if(victim)damage(victim,f.damage,bots[f.idx],head);
     else if(f.wall&&end>=f.dist&&L.devices?.strike(f.x+f.dir.x*end,f.y+f.dir.y*end,f.z+f.dir.z*end))L.devices.commit();
     if(victim||end>=f.dist)projectiles.splice(i,1);
     else f.traveled=end;
   }
 }
 function sight(b,q){
   const eye=q.peek||q;
   const dx=eye.x-b.x,dz=eye.z-b.z,d=hypot(dx,dz)||.001;
   const h=b.y+(1.36-.395*b.low)*b.size,dy=eye.eye-.26*(q.size||1)-h,D=hypot(d,dy)||.001;
   const ang=atan2(dx,dz);
   return {dx,dy,dz,d,D,ang,h,eye,q};
 }
 function clear(b,t){
   const {dx,dy,dz,D,h}=t;
   return L.trace(b.x,h,b.z,dx/D,dy/D,dz/D,D)>=D-.01;
 }
 function findEnemy(b){
   const range=b.roof?72:b.role==='ninja'?24:31+3*b.type;
   let best=null,score=Infinity;
   for(const q of players){
     if(!q.hp)continue;
     if(b.ambush&&(abs(q.y-b.homeY)>1.1||!mission.nearPost(b,q.x,q.z,b.hiding?7:12)||
        L.sectorAt(q.x,q.z,q.y)!==b.sector))continue;
     const t=sight(b,q);
     if(t.D>range||t.D>13&&!b.seen&&!b.roof&&cos(b.angle-t.ang)<-.67&&q.pos[6]<.54)continue;
     const weight=t.D*(q.id===b.enemy?.8:1);
     if(weight<score&&clear(b,t)&&(!b.hiding||nav.clearPath(b,q.x,q.z,q.y))){best=t;score=weight}
   }
   return best;
 }
 function turn(b,a,speed,dt){
   b.angle+=clip(atan2(sin(a-b.angle),cos(a-b.angle)),-speed*dt,speed*dt);
 }
 function walk(b,u,v,speed,dt,burst=false){
   const n=hypot(u,v);
   if(n<1e-6||!speed)return 0;
   let dx=u/n,dz=v/n;
   // Give another patrol space at turns. Never deflect a committed thrust.
   if(!burst){
     for(const other of bots){
       if(other===b||!other.hp||other.sector!==b.sector||abs(other.y-b.y)>1)continue;
       const a=other.x-b.x,c=other.z-b.z,d2=a*a+c*c;
       const gap=b.patrol&&other.patrol?1.55:.4*(other.size+b.size);
       if(d2>=gap*gap||a*dx+c*dz<=0)continue;
       const amount=(1-d2/(gap*gap))*(dx*c-dz*a<0?-2.8:2.8);
       const scale=1/Math.sqrt(1+amount*amount);
       const u1=(dx+dz*amount)*scale;
       dz=(dz-dx*amount)*scale;dx=u1;
     }
   }
   const dist=dt*speed;
   const r=.33*b.size,parts=Math.ceil(dist/.088),step=dist/parts;
   const X=b.x,Z=b.z;
   function valid(x,z){
     if(b.patrol&&!mission.nearPost(b,x,z))return false;
     if(!L.can(x,z,b.y,r)||L.sectorAt(x,z,b.y)!==b.sector)return false;
     const y=L.floorY(x,z,b.y);
     if(!Number.isFinite(y)||abs(b.y-y)>.19||L.sectorAt(x,z,y)!==b.sector)return false;
     if(b.patrol&&abs(y-b.homeY)>=1.25||b.size>1&&L.overhead(x,z,r,y)-y<1.46*b.size)return false;
     return true;
   }
   for(let i=0;i<parts;i++){
     const x=b.x+dx*step,z=b.z+dz*step;
     if(valid(x,z)){b.x=x;b.z=z}
     else if(burst)break;
     else if(valid(x,b.z))b.x=x;
     else if(valid(b.x,z))b.z=z;
     else break;
     b.y=L.floorY(b.x,b.z,b.y);
   }
   return hypot(X-b.x,Z-b.z);
 }
 function destination(b){
   if(b.ambush)return b.ambush;
   if(b.patrol){
     const stops=b.stops;
     for(let k=0;k<min(20,stops.length*2);k++){
       const p=stops[Math.floor(rand()*stops.length)];
       if(hypot(p.x-b.x,p.z-b.z)<1.2)continue;
       if(bots.some(o=>o!==b&&o.hp&&o.sector===b.sector&&abs(o.y-p.y)<1.25&&
          (o.goal===p||(o.x-p.x)**2+(o.z-p.z)**2<2.25)))continue;
       if(nav.clearPath(b,p.x,p.z,p.y))return p;
     }
     return mission.nearPost(b,b.x,b.z,.5)?null:{x:b.homeX,y:b.homeY,z:b.homeZ};
   }
   const pool=routes.get(b.local),stealth=b.role==='ninja';
   let best=null,rank=-Infinity;
   for(let k=0;k<74;k++){
     const n=pool[Math.floor(rand()*pool.length)];
     if(b.size>1&&n.large!==b.lane)continue;
     const d=hypot(n.x-b.x,n.z-b.z);
     if(d<(pool.length<60?1.35:3.25)||d>(b.sector===5?33:24))continue;
     const score=(stealth&&n.corner?12:0)+rand()*5+min(2,d/8);
     if(score>rank){best=n;rank=score}
   }
   return best;
 }
 function patrol(b,dt){
   const stealth=b.role==='ninja',chasing=b.seen>0&&b.last&&mission.canFollow(b,b.last.x,b.last.y,b.last.z)&&
     (!b.ambush||mission.nearPost(b,b.last.x,b.last.z,12)&&abs(b.last.y-b.homeY)<1.1&&L.sectorAt(b.last.x,b.last.z,b.last.y)===b.sector);
   if(chasing&&(!b.goal||!b.chasing||time>=b.repath)){
     b.repath=time+.73;
     b.goal=b.last;b.chasing=true;b.path=null;
   }else if(!chasing){
     if(b.wait>0)return 0;
     if(!b.goal||b.chasing){
       b.goal=destination(b);b.path=null;b.chasing=false;
       if(!b.goal){b.wait=.29;return 0}
     }
   }
   const g=b.goal;
   if(!g)return 0;
   if(!b.path){
     b.path=nav.clearPath(b,g.x,g.z,g.y)?[g]:nav.path(b,g);
     if(!b.path){b.seen=0;b.goal=null;b.wait=.17;return 0}
   }
   while(b.path.length&&hypot(b.x-b.path[0].x,b.z-b.path[0].z)<.053)b.path.shift();
   if(!b.path.length){
     b.goal=null;b.seen=0;b.wait=stealth?.5+rand()*.85:rand()*.42;
     return 0;
   }
   const point=b.path[0],dx=point.x-b.x,dz=point.z-b.z;
   turn(b,atan2(dx,dz),stealth?13:6.3,dt);
   const speed=stealth?mission.walkSpeed*1.5:chasing?3.24:1.88+b.type*.24;
   const moved=walk(b,dx,dz,min(speed,hypot(dx,dz)/dt),dt);
   b.blocked=moved<.13*dt?b.blocked+dt:0;
   if(b.blocked>.56){b.goal=null;b.blocked=b.wait=b.seen=0;b.path=null}
   return moved;
 }
 // A close pass or a hit can provoke a lateral roll on the next tick. The
 // current shot is still resolved at the real pose, including the tucked body.
 function nearShot(x,y,z,u,v,w,end){
   for(const b of ninjas){
     if(!b.hp||b.stage!=='ready'||time<b.rollAt)continue;
     const dx=b.x-x,dz=b.z-z,h=u*u+w*w;
     if(h<.18)continue;
     const t=(u*dx+w*dz)/h;
     if(t<4||t>24||t>end+.45||abs(y+v*t-b.y-1.04*b.size)>1.2*b.size)continue;
     const lateral=dx*w-dz*u;
     if(lateral*lateral>h*1.08**2)continue;
     b.evadeUntil=time+.36;
     b.evadeSide=abs(lateral)<.08?b.side:lateral<0?1:-1;
   }
 }
 // Check both diagonals for space before committing to the roll. In a
 // narrow corridor, roll straight while tucked instead of clipping through a wall.
 function tryRoll(b,t,evading){
   const speed=mission.walkSpeed*2;
   const span=clip((t.d-2.65)/speed,.265,.378),dist=span*speed+.12;
   const angle=evading?.68*b.evadeSide:.38*b.side;
   for(const offset of [angle,-angle,angle*.48,-angle*.48,0]){
     const yaw=t.ang+offset,x=b.x+sin(yaw)*dist,z=b.z+cos(yaw)*dist;
     if(L.sectorAt(x,z,b.y)!==b.sector||!nav.clearPath(b,x,z))continue;
     b.stage='roll';b.since=time;b.progress=0;b.rollAt=time+1.12;
     b.rollSpan=span;b.lock=b.angle=yaw;b.side=offset>0?-1:1;
     b.evadeUntil=0;b.checkAt=0;
     cue(b,'roll');return true;
   }
   b.rollAt=time+.18;return false;
 }
 // Keep closing during recovery. Only the blade line is committed, so a
 // well-timed sidestep can still avoid the single contact per swing.
 function ninja(b,t,dt){
   const spec=b.pattern,speed=mission.walkSpeed*1.5;
   b.slash=max(0,(b.slash||0)-dt/spec.slash);
   b.showRole=!!t&&t.d<16&&b.stage!=='ready';
   if(b.stage==='wind'){
     b.progress=b.charge=clip((time-b.since)/spec.wind);
     if(b.progress>=1){
       b.stage='act';b.since=time;b.progress=0;b.landed=false;b.slash=1;
       cue(b,'swish');
     }else if(t?.d>2.8)return walk(b,sin(b.lock),cos(b.lock),speed*.54,dt,true);
     return 0;
   }
   if(b.stage==='act'||b.stage==='roll'){
     const rolling=b.stage==='roll',duration=rolling?b.rollSpan:spec.live;
     b.low=rolling?1:.13;
     b.progress=clip((time-b.since)/duration);
     const u=sin(b.lock),v=cos(b.lock);
     const moved=walk(b,u,v,mission.walkSpeed*2,dt,true);
     if(!rolling&&!b.landed){
       for(const q of players){
         if(!q.hp)continue;
         const line=sight(b,q),ahead=line.dx*u+line.dz*v;
         if(ahead<-.12||ahead>1.57||abs(line.dx*v-line.dz*u)>.68||abs(q.y-b.y)>1.06||!clear(b,line))continue;
         damage(q,spec.damage,b);b.landed=true;break;
       }
     }
     if(b.progress>=1||!rolling&&b.landed||moved<dt*.9){
       // A thrust can end early on contact. Stretch the full start-to-start
       // cycle without slowing the initial wind-up, movement or blade.
       if(!rolling)b.restSpan=spec.rest+(time-(b.attackAt??time))*(spec.intervalScale-1);
       b.stage=rolling?'ready':'rest';b.since=time;b.progress=b.charge=0;b.low=0;
       b.checkAt=0;
       if(!rolling)b.side*=-1;
     }
     return moved;
   }
   if(b.stage==='rest'){
     b.progress=clip((time-b.since)/(b.restSpan??spec.rest));
     if(b.progress>=1){b.stage='ready';b.progress=0}
   }
   if(!t&&b.ambush&&!b.seen&&mission.nearPost(b,b.x,b.z,.22)){
     b.hiding=true;b.low=1;b.chasing=false;b.goal=b.path=null;
     turn(b,b.ambush.angle,7,dt);return 0;
   }
   if(!t){b.low=b.wait>0?.98:0;return patrol(b,dt)}
   b.low=0;
   // Seeing a head over cover does not make the floor traversable.
   if(t.d>1.55&&L.sectorAt(t.q.x,t.q.z,t.q.y)===b.sector){
     if(time>=(b.checkAt||0)){
       b.checkAt=time+.16;
       b.detour=!nav.clearPath(b,t.q.x,t.q.z,t.q.y);
       if(!b.detour){b.goal=b.path=null;b.chasing=false}
     }
     if(b.detour)return patrol(b,dt);
   }
   turn(b,t.ang,18,dt);
   if(time<b.react||cos(b.angle-t.ang)<.76)return 0;
   if(b.stage==='rest'||time<3.25-spec.wind&&t.d<=spec.range){
     // Keep a little room at the point of contact, never pause for the full recovery.
     const advance=clip((t.d-2.55)*1.45,-.85,1),side=t.d>spec.range?.16:.93;
     return walk(b,t.dx*advance+t.dz*side*b.side,t.dz*advance-t.dx*side*b.side,speed,dt);
   }
   if(t.d<=spec.range&&abs(b.y-t.q.y)<1.1){
     b.stage='wind';b.attackAt=b.since=time;b.lock=b.angle=t.ang;b.progress=0;
     cue(b,'knife');return 0;
   }
   const evade=b.evadeUntil>time;
   if(t.d>spec.range&&t.d<(evade?24:14.8)&&time>=b.rollAt&&abs(b.y-t.q.y)<1.4&&tryRoll(b,t,evade))return 0;
   return walk(b,t.dx,t.dz,speed,dt);
 }
 function automatic(b,t,dt,canShoot){
   const heavy=b.role==='heavy',spec=b.pattern;
   if(!t||t.d>spec.range+1.4){
     if(b.stage==='act'||b.stage==='wind'){b.cool=.6;b.stage='rest';b.jet=b.charge=b.hot=0}
     return;
   }
   if(b.stage==='rest'&&b.cool<=0)b.stage='ready';
   if(b.stage==='ready'&&canShoot&&b.cool<=0&&t.d<=spec.range&&cos(b.angle-t.ang)>.86){
     b.stage='wind';b.since=time;b.progress=0;
     cue(b,heavy?'wind':'heat');
   }
   if(b.stage==='wind'){
     b.progress=b.charge=clip((time-b.since+(heavy?1e-8:0))/(heavy?spec.wind:.39));
     if(b.progress>=1){
       b.stage='act';b.since=time;b.jetTime=time;b.progress=b.fired=0;
       if(!heavy)cue(b,'flare');
     }
   }
   if(b.stage==='act'){
     b.progress=clip((time-b.since)/spec.live);
     if(heavy){
       if(time+1e-7>=b.since+b.fired*.091){
         b.fired++;shot(b,t,.26+.011*t.d,6,28,'rapid');
       }
     }else{
       b.jetPitch=atan2(t.dy,t.d);
       const c=cos(b.jetPitch),reach=spec.range*min(1,(time-b.since)*7,(1-b.progress)*6);
       b.jet=max(0,L.trace(b.x,b.y+1.30*b.size,b.z,sin(b.angle)*c,sin(b.jetPitch),cos(b.angle)*c,reach)-.04);
       b.flash=.8;
       if(time>=b.since+.11+b.fired*.19){
         b.fired++;
         for(const q of players)if(q.hp){
           const aim=sight(b,q);
           const span=.42+.118*aim.d;
           if(aim.D<=b.jet+.13&&cos(aim.ang-b.angle)>.5&&abs(sin(aim.ang-b.angle)*aim.d)<span&&
             abs(aim.dy-aim.d*Math.tan(b.jetPitch))<span&&clear(b,aim))damage(q,5,b,false,true);
         }
       }
     }
     if(b.progress>=1){b.stage='rest';b.cool=spec.rest*.72;b.jet=b.charge=b.progress=0}
   }else if(b.stage==='rest')b.progress=clip(1-b.cool/(spec.rest*.72));
   b.hot=b.charge;
   if(heavy)b.barrel=(b.barrel+dt*(b.hot*27+.29))%(2*Math.PI);
 }
 function think(b,dt){
   const X=b.x,Z=b.z;
   b.flash=max(0,b.flash-dt*11);b.hit=max(0,b.hit-dt*4.65);
   if(!b.hp){b.dead=min(1,b.dead+dt*1.27);return}
   if(b.size>1){
     const duck=clip((1.88-(L.overhead(b.x,b.z,.5,b.y)-b.y)/b.size)/.42);
     b.low=max(duck,b.low-dt*3);
   }
   b.wait-=dt;b.cool-=dt;b.next-=dt;
   const t=findEnemy(b);
   if(t){
     if(b.seen<=0||t.q.id!==b.enemy){
       b.react=time+(b.role==='ninja'?.085+rand()*.055:.205+rand()*.16-.025*b.type);b.next=0;
     }
     if(b.hiding){b.hiding=false;b.react=time+.025;b.rollAt=0;b.checkAt=0}
     b.seen=b.patrol?.memory??(b.ambush?1.3:4.3);b.enemy=t.q.id;b.last={x:t.q.x,y:t.q.y,z:t.q.z};
     b.wait=0;
     if(!b.detour){b.chasing=false;b.goal=b.path=null}
   }else b.seen=max(0,b.seen-dt);
   const fire=!!t&&time>b.react&&time>3.25;
   let moved=0;
   if(b.role==='ninja')moved=ninja(b,t,dt);
   else{
     b.showRole=!!b.role&&!!t&&t.d<(b.roof?65:23);
     if(t)turn(b,t.ang,b.role==='flame'&&b.stage==='act'?1.72:8.45,dt);
     if(b.roof||b.role==='shield')mission.ranged(b,time,dt,fire,t,true,shot,cue);
     else if(b.role)automatic(b,t,dt,fire);
     else if(fire&&b.cool<=0&&cos(b.angle-t.ang)>.865){
       const tight=rand()<[.62,.73,.82][b.type];
       shot(b,t,tight?.105:.31+.024*t.d,[6,8,10][b.type],49,'enemy');
       // 80% of the previous fire rate, including the random interval.
       b.cool=([.795,.674,.562][b.type]+rand()*.235)/.8;
     }
     if(!b.roof&&b.stage!=='wind'&&b.stage!=='act'){
       if(!t)moved=patrol(b,dt);
       else{
         if(b.next<=0){b.next=.6+rand();b.side=rand()<.5?-.68:.68}
         const range=b.role==='flame'?3.8:b.role==='shield'?6.1:10;
         const advance=t.d>range+1?1:t.d<range-1.8?-.63:0;
         const side=advance>0?.21*b.side:b.side;
         const dx=t.dx*advance+t.dz*side,dz=t.dz*advance-t.dx*side;
         if(b.patrol){
           const [u,v]=mission.defend(b,dx/t.d,dz/t.d);
           moved=walk(b,u,v,2.09*min(1,hypot(u,v)*2),dt);
         }else moved=walk(b,dx,dz,b.role==='heavy'?1.53:b.role==='flame'?2.79:1.61,dt);
       }
     }
   }
   b.phase+=moved*(b.role==='ninja'?2.87:5.05);b.move=clip(moved/dt*.8);
   b.speedX=(b.x-X)/dt;b.speedZ=(b.z-Z)/dt;b.alert=clip(b.alert+(t?1:-1)*dt*7);
 }
 function advance(elapsed){
   if(done)return;
   refresh();
   while(elapsed>1e-6){
     const dt=min(elapsed,1/60);elapsed-=dt;time+=dt;
     if(finishAt){if(time>=finishAt){done=kills===bots.length?'cleared':'lost';break}continue}
     if(!players.some(q=>q.hp)){finishAt=time+.25;continue}
     for(const q of players)heal(q);
     for(const b of bots){
       if(!b.hp&&b.dead>=1)continue;
       if(!b.seen&&!b.roof&&b.stage!=='act'&&b.stage!=='roll'&&b.hp&&
          !players.some(p=>(b.x-p.x)**2+(b.z-p.z)**2<24*24)){
         b.think+=dt;if(b.think<.1)continue;
         think(b,.1);b.think-=.1;
       }else{b.think=0;think(b,dt)}
     }
     advanceBullets(dt);
   }
 }
 // Small integer rows keep a full guard snapshot below the existing room
 // packet limit. Even a lost movement packet is healed by the next full row.
 function snapshot(withBots=true){
   const status=Array.from(roster.values(),q=>[+(!!q.burning),round(max(0,(q.wet||0)-time)*100)]);
   const rows=withBots?bots.map(b=>!b.hp?0:[
     round(b.x*100),round(b.y*100),round(b.z*100),round(atan2(sin(b.angle),cos(b.angle))*1000),Math.ceil(b.hp),
     raidStages.indexOf(b.stage||'ready')+(b.showRole?8:0)+(b.alert>.5?16:0)+(b.flash>.1?32:0)+(b.hit>.45?64:0)+(b.move>.21?128:0),
     round(100*(b.progress||0)),round(100*b.low),
     ...(b.role==='shield'?[Math.ceil(b.field),round(b.reset*50),round((b.aimPitch||0)*100)]:
       b.role==='flame'?[round(100*b.jet),round(b.jetPitch*100)]:b.roof?[round(100*(b.aimPitch||0))]:
       b.role==='ninja'?[round(100*(b.slash||0)),round(100*(b.rollSpan||0)),round(100*(b.restSpan||0))]:[])
   ]):null;
   return [seed,round(time*1000),kills,supplies,status,rows,events.splice(0,events.length)];
 }
 return {bots,cases,fire,advance,snapshot,douse,pickup,drain:()=>events.splice(0,events.length),
   get time(){return time},get kills(){return kills},get supplies(){return supplies},get done(){return done},
   get complete(){return !!finishAt},get pending(){return events.length>0}};
}

// Reject malformed layouts, aim vectors and event indices before applying
// remote animation or spending time on extra traces.
function validRaidPacket(packet,n,id){
 if(!Array.isArray(packet)||packet.length!==7)return false;
 const [seed,ms,kills,boxes,status,rows,events]=packet;
 const num=mission.totals[id];
 if(!Number.isInteger(num))return false;
 const integer=(x,cap)=>Number.isSafeInteger(x)&&x>=0&&x<=cap;
 const vec=v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<1024);
 const ray=v=>vec(v)&&Math.abs(Math.hypot(...v)-1)<.015;
 if(!integer(seed,0x7fffffff)||!integer(ms,1e9)||!integer(kills,num)||!integer(boxes,127)||
    !Array.isArray(status)||status.length!==n||status.some(q=>!Array.isArray(q)||!integer(q[0],1)||!integer(q[1],200)))return false;
 if(rows!==null&&(!Array.isArray(rows)||rows.length!==num||rows.some(v=>v!==0&&
   (!Array.isArray(v)||v.length<8||v.length>11||!v.every((x,i)=>Number.isSafeInteger(x)&&Math.abs(x)<(i===2&&id==='core'?22500:20000))||
    !integer(v[4],2000)||!integer(v[5],255)||(v[5]&7)>4||!integer(v[6],100)||!integer(v[7],100)))))return false;
 return Array.isArray(events)&&events.length<=80&&events.every(e=>{
   if(!Array.isArray(e)||!integer(e[0],1e9))return false;
   const [_,type,actor,key,origin,dir]=e;
   if(type==='e')return integer(actor,num-1)&&['rapid','deep','enemy'].includes(key)&&vec(origin)&&ray(dir)&&Number.isFinite(e[6])&&e[6]>=0&&e[6]<=80;
   if(type==='c')return integer(actor,num-1)&&['ward','lock','swish','knife','roll','wind','heat','flare'].includes(key);
   if(typeof actor!=='string')return false;
   if(type==='s')return integer(key,6)&&integer(origin,mission.supplyHp);
   if(type==='h')return key===-1||integer(key,num-1);
   if(type==='w')return true;
   return type==='p'&&integer(key,4)&&vec(origin)&&ray(dir)&&integer(e[8],16383)&&Number.isFinite(e[9])&&e[9]>=0&&e[9]<149&&
     Array.isArray(e[10])&&e[10].length<=14&&e[10].every(k=>Array.isArray(k)&&integer(k[0],num-1)&&integer(k[1],127))&&integer(e[11],14);
 });
}

;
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

;
'use strict';

// A crouch press captures the current course once. Looking and aiming can
// change independently while friction brings the slide down to walking pace.
const slideDuration=.7;
// Sprint and slide use the same post-shot movement rule. Neither changes
// the weapon's firing timer or the bolt / pump animation.
function canRunAfterShot(a){
 const gun=a.weapons[a.slot];
 return !a.cooldown||gun.optic||gun.pump;
}
function startSlide(a){
 const p=a.p,speed=Math.hypot(p.vx,p.vz);
 if(p.slide||a.t<p.slideReadyAt||!p.onGround||p.prone||p.low>.2||p.flat>.1||
    p.climb||p.ride||p.mantle||p.release||a.douse||a.actions.evade||
    a.sprint<.5||a.move<.35||speed<5||!canRunAfterShot(a)||a.reload>=0)return false;
 p.slide={x:p.vx/speed,z:p.vz/speed,age:0};
 p.slideReadyAt=a.t+1.15;
 a.mantleHint=null;
 return true;
}
function cancelSlide(p){
 if(!p.slide)return;
 p.slide=null;p.vx=p.vz=0;
}

// Keep the rotating suit separate from the camera, movement and lean axes.
// Each observer integrates the same rate even between network snapshots.
const suitTurnRate=2*Math.PI*2.4;
function createRoundActions(layout){
 const state={spin:false,reveal:false,evade:false,rotating:false,dodging:false,turn:0,cycle:0,lock:null};
 const taps=new Map(),held=new Set();
 const options={KeyM:'spin',KeyB:'reveal',KeyN:'evade'};
 function clear(){
   taps.clear();held.clear();state.lock=null;state.rotating=state.dodging=false;
 }
 function press(e,p){
   const code=e.code;
   if(!Object.hasOwn(options,code)||held.has(code)||e.repeat||e.isComposing||e.altKey||e.metaKey)return;
   held.add(code);
   const gap=e.timeStamp-(taps.get(code)??-Infinity);
   if(gap<0||gap>340){taps.set(code,e.timeStamp);return}
   taps.delete(code);
   const id=options[code];
   state[id]=!state[id];
   if(id==='spin'){state.turn=0;state.rotating=false;state.lock=null}
   if(id==='evade'){
     state.cycle=0;state.dodging=false;
     if(state.evade)state.wasProne=p.prone;
     else p.prone=state.wasProne&&p.onGround;
   }
   return id;
 }
 function advance(a,dt){
   const p=a.p;
   const free=!a.bigMap&&!a.complete&&!a.douse&&!p.climb&&!p.ride&&!p.mantle&&!p.release;
   state.rotating=free&&state.spin;
   state.turn=state.rotating?(state.turn+suitTurnRate*dt)%(2*Math.PI):0;
   state.dodging=free&&state.evade&&p.onGround;
   if(!state.evade)return;
   if(!state.dodging){p.prone=false;state.cycle=0;return}
   state.cycle=(state.cycle+dt)%.64;
   p.prone=state.cycle<.32;
   state.side=state.cycle%.32<.16?-1:1;
 }

 // At arm's length a leaning torso can hide the centre of the head from
 // below. Check the exposed sides of the upper collider against the actual
 // lower parts. Never move the shot origin through cover to make a hit.
 function closeLean(p,goal,view,height,lean){
   const [x,h,z]=goal,dx=view.x-p.x,dz=view.z-p.z,R=Math.hypot(dx,dz);
   const offset=lean*(.46-.06*p.low-.16*p.flat);
   const bearing=Math.atan2(dx,-dz),top=h+height,base=h+Math.max(.75*height,avatarHeadLevel(height));
   for(const side of [0,-.12,.12,-.23,.23,-.32,.32,-.35,.35]){
     const s=(offset+side)/R;if(Math.abs(s)>=1)continue;
     const yaw=bearing-Math.asin(s),ux=Math.sin(yaw),uz=-Math.cos(yaw);
     const from=lean?layout.leanView(p.x,p.y,p.z,yaw,p.low,p.flat,lean):p;
     function entry(cx,cz){
       const u=cx-from.x,v=cz-from.z,cross=u*uz-v*ux;
       if(Math.abs(cross)>=.37)return Infinity;
       const mid=u*ux+v*uz,span=Math.sqrt(.37*.37-cross*cross);
       return mid+span<=0?Infinity:Math.max(0,mid-span);
     }
     const front=entry(view.x,view.z);
     if(!Number.isFinite(front)||front<.01)continue;
     const limit=(top-from.eye-.01)/front;
     let slope=(base-from.eye+.01)/front;
     layout.playerParts(x,h,z,height,.37,view,(u,w,bottom,size)=>{
       if(bottom+size>base+.001||bottom+size<from.eye)return;
       const d=entry(u,w);
       if(d<front)slope=Math.max(slope,(bottom+size-from.eye+.01)/d);
     });
     if(slope>=limit)continue;
     const pitch=Math.atan((slope+limit)/2),k=Math.cos(pitch),gap=front/k;
     if(layout.trace(from.x,from.eye,from.z,ux*k,Math.sin(pitch),uz*k,gap)>=gap-.001)return {yaw,pitch,gap,lean:from.lean};
   }
 }
 // Use the same stance, view offset and head volumes as the shot tests.
 // The latest confirmed room pose also identifies the snapshot used by fire().
 function acquire(a){
   const {p,pvp,bots}=a,gun=a.weapons[a.slot],prev=state.lock;
   state.lock=null;
   if(!state.spin||!a.hp||a.bigMap||a.complete||a.douse||p.climb||p.ride||p.mantle||p.release||gun.melee)return;
   const source=p.peek||p;
   let best=gun.reach,chosen=null,adjustedLean;
   function consider(b){
     if(!b.hp||pvp&&(b.team===pvp.team||b.shield>0))return;
     let x,y,z,r;
     if(pvp){
       const [u,h,w,yaw,c,f]=b.goal;
       const scale=b.size||1;
       const v=b.leanGoal?layout.leanView(u,h,w,yaw,c,f,b.leanGoal,undefined,scale):null;
       x=v?v.x:u;z=v?v.z:w;
       const height=v?v.eye-h+.21*scale:(1.86-.56*c-.64*f)*scale;
       if(pvp.bigHead){
         const helmet=worldHelmet(u,h,w,yaw,c,f,v?.lean||0,scale,b.headGoal||1);
         x=helmet.cx;y=helmet.cy;z=helmet.cz;r=helmet.radius;
       }else{
         y=h+(height+Math.max(height*.75,avatarHeadLevel(height/scale)*scale))*.5;r=.37*scale;
       }
       if(!pvp.bigHead&&scale===1&&(!p.size||p.size===1)&&v&&y>source.eye+.1&&Math.hypot(x-p.x,z-p.z)<2.5){
         const lean=p.peek?.lean||0;
         // A full lean can put the camera against the other suit's shoulder.
         // Shorten it only if the head is completely obscured at this angle.
         const shot=closeLean(p,b.goal,v,height,lean)||(lean&&closeLean(p,b.goal,v,height,lean*.68));
         if(shot){
           if(shot.gap<best){best=shot.gap;chosen=b;p.angle=shot.yaw;p.pitch=shot.pitch;adjustedLean=shot.lean}
           return;
         }
       }
     }else{
       const s=b.size||1;
       x=b.x;z=b.z;y=b.y+(1.68-.42*b.low)*s;r=.398*s;
       if(b.role==='shield'){
         const fit=mission.shieldFit;
         x+=Math.sin(b.angle)*fit.headZ;z+=Math.cos(b.angle)*fit.headZ;
         y=b.y+fit.headY-fit.duck*b.screen;r=fit.radius;
       }
       // A solo projectile travels at 162 m/s. Account for lateral motion
       // without extrapolating a turn all the way across the facility.
       const flight=Math.min(.26,Math.hypot(x-source.x,y-source.eye,z-source.z)/162);
       x+=(b.speedX||0)*flight;z+=(b.speedZ||0)*flight;
     }
     const dx=x-source.x,dz=z-source.z,dy=y-source.eye,span=Math.hypot(dx,dz);
     if(span<.001)return;
     // Match the first surface of the volume on steep upward shots.
     const near=Math.max(.01,span-r),rise=dy>0&&!pvp?.bigHead?dy*span/near:dy;
     const length=Math.hypot(span,rise),gap=length*near/span;
     if(gap>=best||layout.trace(source.x,source.eye,source.z,dx/length,rise/length,dz/length,gap)<gap-.001)return;
     best=gap;chosen=b;adjustedLean=undefined;
     p.angle=Math.atan2(dx,-dz);p.pitch=Math.atan2(rise,span);
   }
   // Keep a visible opponent until the ray is blocked or their life ends.
   if(prev&&bots.includes(prev))consider(prev);
   if(!chosen)for(const b of bots)if(b!==prev)consider(b);
   if(adjustedLean!=null)p.peek=layout.leanView(p.x,p.y,p.z,p.angle,p.low,p.flat,adjustedLean,p.eye);
   state.lock=chosen;
 }
 return Object.assign(state,{press,release:code=>held.delete(code),clear,advance,acquire});
}

// Only a completed local double tap gets feedback. A second toggle
// replaces its own status without hiding the other keys' feedback.
function createActionPopups(container){
 const cards=new Map();
 const names={spin:'旋转锁头',reveal:'全局透视',evade:'自动趴起与探头'};
 function dismiss(id){
   const entry=cards.get(id);
   if(!entry)return;
   clearTimeout(entry.timer);entry.card.remove();cards.delete(id);
 }
 function update(id,enabled,team){
   dismiss(id);
   const card=document.createElement('div');
   card.textContent=names[id]+(enabled?'已开启':'已关闭');
   card.toggleAttribute('data-on',enabled);
   container.toggleAttribute('data-team',team);
   container.append(card);
   cards.set(id,{card,timer:setTimeout(()=>dismiss(id),1800)});
 }
 return {update,clear:()=>cards.forEach((_,id)=>dismiss(id))};
}

;
'use strict';
// A collision box often sits a few cm ahead of the visible panel or behind
// its trim. Only after a map hit, find the painted surface on that same ray.
// Index the static batches once (12 triangles per leaf, 12 leaves per group).
// No raycasts over actors, moving props, distant scenery or the whole map.
function createImpactSurfaces(T,levels,omit){
 const leaf=36,branch=12,meshes=[];
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),q=new T.Vector3();
 const local=new T.Vector3(),ray=new T.Ray(),winner=new T.Vector3();
 function include(o){
   if(omit.has(o)||o.userData.retractable)return;
   if(o.isMesh&&!o.isInstancedMesh&&o.material.depthWrite!==false&&o.material.side!==T.BackSide){
     const g=o.geometry,pos=g.attributes.position,index=g.index?.array;
     if(pos?.itemSize===3&&!pos.isInterleavedBufferAttribute){
       const xyz=pos.array,n=index?Math.min(index.length,g.drawRange.count):pos.count;
       const leaves=Math.ceil(n/leaf),groups=Math.ceil(leaves/branch);
       const boxes=new Float32Array(6*(groups+leaves));
       for(let k=0;k<boxes.length;k+=6){
         boxes[k]=boxes[k+1]=boxes[k+2]=Infinity;
         boxes[k+3]=boxes[k+4]=boxes[k+5]=-Infinity;
       }
       for(let i=0;i<leaves;i++){
         const end=Math.min(n,(i+1)*leaf),off=6*(groups+i),parent=6*Math.floor(i/branch);
         for(let j=i*leaf;j<end;j++){
           const k=3*(index?index[j]:j);
           for(let u=0;u<3;u++){
             const v=xyz[k+u];
             if(v<boxes[off+u])boxes[off+u]=v;
             if(v>boxes[off+3+u])boxes[off+3+u]=v;
           }
         }
         for(let u=0;u<3;u++){
           boxes[parent+u]=Math.min(boxes[parent+u],boxes[off+u]);
           boxes[parent+3+u]=Math.max(boxes[parent+3+u],boxes[off+3+u]);
         }
       }
       const world=o.matrixWorld.clone(),inverse=world.clone().invert();
       meshes.push({xyz,index,boxes,n,groups,world,inverse,scale:inverse.getMaxScaleOnAxis(),double:o.material.side===T.DoubleSide});
     }
   }
   for(const child of o.children)include(child);
 }
 for(const level of levels){level.updateMatrixWorld(true);include(level)}
 function outside(box,i,x,y,z,r){
   return box[i]>x+r||box[i+3]<x-r||box[i+1]>y+r||box[i+4]<y-r||box[i+2]>z+r||box[i+5]<z-r;
 }
 return function locate(x,y,z,d,dist,point,normal){
   const front=Math.min(dist-.005,.22);
   if(front<=0)return false;
   ray.direction.copy(d);
   ray.origin.set(x,y,z).addScaledVector(d,dist-front);
   point.set(x,y,z).addScaledVector(d,dist);
   let best=(front+.23)**2,found=false;
   for(const m of meshes){
     local.copy(point).applyMatrix4(m.inverse);
     const {xyz,index,boxes,n,groups,world}=m,r=.231*m.scale;
     const X=local.x,Y=local.y,Z=local.z;
     for(let j=0;j<groups;j++){
       if(outside(boxes,6*j,X,Y,Z,r))continue;
       const stop=Math.min(n,(j+1)*branch*leaf);
       for(let k=j*branch;k*leaf<stop;k++){
         if(outside(boxes,6*(groups+k),X,Y,Z,r))continue;
         const limit=Math.min(stop,(k+1)*leaf);
         for(let i=k*leaf;i<limit;i+=3){
           a.fromArray(xyz,3*(index?index[i]:i)).applyMatrix4(world);
           b.fromArray(xyz,3*(index?index[i+1]:i+1)).applyMatrix4(world);
           c.fromArray(xyz,3*(index?index[i+2]:i+2)).applyMatrix4(world);
           if(!ray.intersectTriangle(a,b,c,!m.double,q))continue;
           const sq=q.distanceToSquared(ray.origin);
           if(sq>=best)continue;
           T.Triangle.getNormal(a,b,c,normal);
           if(normal.dot(d)>0)normal.negate();
           winner.copy(q);best=sq;found=true;
         }
       }
     }
   }
   if(found)point.copy(winner);
   return found;
 };
}

// Tracers and marks have fixed budgets, independent of shots fired. All
// randomness below is cosmetic and must never affect spread or perk rolls.
function createBallisticFX(T,mobile){
 const marks=new T.Scene(),strokes=new T.Scene(),screen=new T.Camera();
 let selected,seed=24947;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const tau=Math.PI*2;
 function impactTexture(){
   const canvas=document.createElement('canvas');
   canvas.width=canvas.height=256;
   const g=canvas.getContext('2d');g.translate(128,128);
   const smoke=g.createRadialGradient(0,0,27,0,0,123);
   smoke.addColorStop(0,'rgba(15,12,14,.92)');smoke.addColorStop(.47,'rgba(46,36,34,.36)');smoke.addColorStop(1,'rgba(45,37,32,0)');
   g.fillStyle=smoke;g.fillRect(-128,-128,256,256);
   for(let i=0;i<78;i++){
     g.rotate(tau*rnd());g.fillStyle=i%4?'rgba(12,8,10,.52)':'rgba(242,217,185,.68)';
     g.fillRect(46+54*rnd(),0,4+12*rnd(),1+4*rnd());
   }
   function ring(count,r,variety,ink){
     g.beginPath();
     for(let i=0;i<count;i++){
       const size=r+variety*rnd(),a=tau*i/count;
       g.lineTo(size*Math.cos(a),size*Math.sin(a));
     }
     g.closePath();g.fillStyle=ink;g.fill();
   }
   ring(43,52,35,'rgba(17,14,14,.67)');
   const lip=g.createLinearGradient(-18,-70,18,65);
   lip.addColorStop(0,'#faffef');lip.addColorStop(.4,'#958679');
   lip.addColorStop(.61,'#393338');lip.addColorStop(1,'#d4bc96');
   ring(36,43,29,lip);ring(27,36,16,'#382c29');
   ring(20,31,12,'#0b080a');ring(17,21,11,'#030307');
   const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
   return tex;
 }
 const capacity=mobile?320:640,stamp=new T.Object3D(),up=new T.Vector3(0,0,1);
 const point=new T.Vector3(),normal=new T.Vector3();
 const holes=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
   map:impactTexture(),transparent:true,depthWrite:false,polygonOffset:true,
   polygonOffsetFactor:-.7,polygonOffsetUnits:-2
 }),capacity);
 holes.frustumCulled=false;holes.count=0;holes.instanceMatrix.setUsage(T.DynamicDrawUsage);
 marks.add(holes);
 let cursor=0;
 function impact(x,y,z,d,dist,gun){
   if(!selected||!selected(x,y,z,d,dist,point,normal))return;
   const width=(gun?.pump?.10:gun?.optic?.216:gun?.name==='P9'?.126:.16)*(.89+.22*rnd());
   stamp.position.copy(point).addScaledVector(normal,.0012);
   stamp.quaternion.setFromUnitVectors(up,normal);
   stamp.rotateZ(rnd()*tau);stamp.scale.setScalar(width);stamp.updateMatrix();
   holes.setMatrixAt(cursor,stamp.matrix);holes.instanceMatrix.needsUpdate=true;
   holes.count=Math.min(capacity,holes.count+1);cursor=(cursor+1)%capacity;
 }
 // Screen-width ribbons retain the depth of both endpoints, so a foreground
 // wall hides the obstructed portion. A moving nose and short afterglow make
 // close shots visible even if they arrived in one simulation substep.
 const limit=mobile?96:160,geo=new T.BufferGeometry(),indices=[];
 const xyz=new T.BufferAttribute(new Float32Array(limit*12),3).setUsage(T.DynamicDrawUsage);
 const ink=new T.BufferAttribute(new Float32Array(limit*16),4).setUsage(T.DynamicDrawUsage);
 const uv=new T.BufferAttribute(new Float32Array(limit*8),2);
 const tracks=Array.from({length:limit},(_,i)=>{
   const j=i*4;
   indices.push(j,j+1,j+2,j+2,j+1,j+3);
   uv.setXY(j,0,-1);uv.setXY(j+1,0,1);uv.setXY(j+2,1,-1);uv.setXY(j+3,1,1);
   return {start:new T.Vector3(),shot:null};
 });
 geo.setAttribute('position',xyz);geo.setAttribute('uv',uv);geo.setAttribute('ink',ink);
 geo.setIndex(indices);geo.setDrawRange(0,0);
 const streaks=new T.Mesh(geo,new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:`attribute vec4 ink;
     varying vec4 tint;
     varying vec2 at;
     void main(){tint=ink;at=uv;gl_Position=vec4(position,1.0);}`,
   fragmentShader:`varying vec4 tint;
     varying vec2 at;
     void main(){
       float side=at.y*at.y,body=exp(-side*5.0),core=exp(-side*60.0);
       float head=exp(-(1.0-at.x)*(1.0-at.x)*165.0);
       float fade=smoothstep(0.0,.25,at.x)*(.56+.44*at.x);
       float alpha=fade*min(1.0,.94*core+body*(.32+head*.64));
       vec3 hot=mix(tint.rgb,vec3(1.0,.996,.943),min(1.0,core*.91+head*.45));
       gl_FragColor=vec4(hot,tint.a*alpha);
     }`
 }));
 streaks.frustumCulled=false;strokes.add(streaks);
 const colors={warm:[1,.51,.087],frost:[.11,.83,1],arc:[.075,.52,1],turbo:[.78,.32,1],hostile:[1,.26,.036]};
 const start=new T.Vector3(),from=new T.Vector3(),to=new T.Vector3();
 let next=0,active=0;
 function muzzle(vm,camera){
   // Map the actual flash socket through the viewmodel and world lenses.
   vm.camera.updateMatrixWorld();
   vm.muzzle.getWorldPosition(start).project(vm.camera);
   const proj=camera.projectionMatrix.elements;
   start.set(start.x/proj[0],start.y/proj[5],-1).applyQuaternion(camera.quaternion);
   return start.multiplyScalar(.58);
 }
 function track(shot,gun,source){
   const t=tracks[next];next=(next+1)%limit;
   if(!t.shot)active++;
   t.shot=shot;t.fade=0;t.pellet=!!gun?.pump;
   t.color=colors[shot.kind]||(t.pellet?colors.turbo:!gun?colors.hostile:colors.warm);
   t.width=t.pellet?.007:gun?.optic?.011:.0093;
   t.power=t.pellet?.78:1;
   t.start.set(shot.x,shot.y,shot.z);
   t.source=source;t.local=!!source?.camera;
   t.start.addScaledVector(shot.dir,Math.min(.49,shot.dist*.25));
 }
 function ribbon(t,camera,j){
   const f=t.shot,d=f.dir;
   const travel=f.traveled;
   if(travel<.025)return false;
   // Sample the actual flash socket once, after the current firing pose is
   // applied. At sprint speed the eye can pass the muzzle in 45 ms. Keep
   // the near end of the local afterglow ahead of the eye throughout.
   if(t.source){
     if(t.local)t.start.copy(muzzle(t.source,camera)).multiplyScalar(Math.min(1,f.dist*.82));
     else{
       t.source.getWorldPosition(start);
       if(start.distanceToSquared(t.start)<2.25)t.start.lerp(start,Math.min(1,f.dist*.78));
     }
     t.source=null;
   }
   from.copy(t.start);
   if(t.local)from.add(camera.position);
   from.applyMatrix4(camera.matrixWorldInverse);
   to.set(f.x+d.x*travel,f.y+d.y*travel,f.z+d.z*travel).applyMatrix4(camera.matrixWorldInverse);
   const near=-camera.near-.001;
   if(from.z>near&&to.z>near)return false;
   if(from.z>near)from.lerp(to,(near-from.z)/(to.z-from.z));
   if(to.z>near)to.lerp(from,(near-to.z)/(from.z-to.z));
   from.applyMatrix4(camera.projectionMatrix);to.applyMatrix4(camera.projectionMatrix);
   if(Math.min(from.x,to.x)>1.02||Math.max(from.x,to.x)<-1.02||
      Math.min(from.y,to.y)>1.02||Math.max(from.y,to.y)<-1.02)return false;
   const fade=t.fade/(t.pellet?.139:.156),extent=Math.max(0,1-19/travel);
   const tail=extent+(1-extent)*fade*fade;
   from.lerp(to,tail);
   const aspect=camera.aspect,vx=(to.x-from.x)*aspect,vy=to.y-from.y;
   const length=Math.hypot(vx,vy);
   if(length<.0005)return false;
   const w=t.width*(1-.44*fade)/length;
   const dx=-vy*w/aspect,dy=vx*w;
   xyz.setXYZ(j,from.x-.52*dx,from.y-.52*dy,from.z);
   xyz.setXYZ(j+1,from.x+.52*dx,from.y+.52*dy,from.z);
   xyz.setXYZ(j+2,to.x-dx,to.y-dy,to.z);xyz.setXYZ(j+3,to.x+dx,to.y+dy,to.z);
   const [r,g,b]=t.color,alpha=t.power*(1-fade*fade);
   for(let k=0;k<4;k++)ink.setXYZW(j+k,r,g,b,alpha);
   return true;
 }
 function render(renderer,camera,dt){
   if(holes.count)renderer.render(marks,camera);
   if(!active){geo.setDrawRange(0,0);return}
   let count=0;
   for(const t of tracks){
     if(!t.shot)continue;
     if(ribbon(t,camera,4*count))count++;
     if(t.shot.done){
       t.fade+=dt;
       if(t.fade>=(t.pellet?.139:.156)){t.shot=null;active--}
     }
   }
   geo.setDrawRange(0,count*6);
   if(count){xyz.needsUpdate=ink.needsUpdate=true;renderer.render(strokes,screen)}
 }
 function reset(surfaces){
   selected=surfaces;cursor=holes.count=next=active=0;
   for(const t of tracks)t.shot=null;
   geo.setDrawRange(0,0);
 }
 function warm(renderer,camera){
   holes.count=1;geo.setDrawRange(0,6);
   renderer.render(marks,camera);renderer.render(strokes,screen);
   holes.count=0;geo.setDrawRange(0,0);
 }
 return {track,muzzle,impact,reset,warm,render};
}

// All breakable panes share two instanced surfaces, including the jagged
// perimeter left in the frame. A bounded pool handles simultaneous hits.
function createWindowFX(T,mobile,audio){
 const scene=new T.Scene(),model=new T.Object3D(),plane=new T.PlaneGeometry();
 const limit=mobile?52:104;
 function sheet(broken){
   const canvas=document.createElement('canvas'),w=canvas.width=canvas.height=mobile?256:512;
   const c=canvas.getContext('2d');
   c.scale(w/512,w/512);
   if(!broken){
     const tint=c.createLinearGradient(0,0,115,512);
     for(const [v,k] of [[0,'#7bbacc66'],[.23,'#cdecf636'],[.68,'#7bc2da28'],[1,'#3e899f6b']])tint.addColorStop(v,k);
     c.fillStyle=tint;c.fillRect(0,0,512,512);
     c.strokeStyle='#c0f6ff80';c.lineWidth=3;c.strokeRect(2,2,508,508);
     c.save();c.transform(1,0,-.57,1,0,0);
     c.fillStyle='#defaff14';
     for(const [u,v] of [[248,27],[302,93],[627,22]])c.fillRect(u,0,v,512);
     c.restore();
     // A paired blue safety stripe distinguishes tempered panels in
     // silhouette, without obscuring a player's sight line.
     c.fillStyle='#71deefbf';c.fillRect(0,388,512,5);c.fillRect(0,400,512,2);
     c.fillStyle='#c6faff93';
     for(let i=0;i<16;i++)c.fillRect(8+i*32,382,7,2);
     c.translate(41,429);c.rotate(Math.PI*.25);c.lineWidth=3;
     c.strokeStyle='#c9fbffdb';c.strokeRect(-11,-11,22,22);
     c.fillStyle='#d0faffbb';c.fillRect(-4,-4,8,8);
   }else{
     for(let side=0;side<4;side++){
       for(let i=0;i<32;i++){
         const x=i*16,h=3+Math.random()*(Math.abs(i-16)>12?48:13);
         c.fillStyle=i%2?'#a0dae78a':'#70accb9f';c.strokeStyle='#dbfaffcf';c.lineWidth=1.65;
         c.beginPath();c.moveTo(x,0);c.lineTo(x+Math.random()*22,h);c.lineTo(x+18,0);c.fill();c.stroke();
       }
       c.translate(512,0);c.rotate(Math.PI/2);
     }
   }
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
   const material=new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true});
   const batch=new T.InstancedMesh(plane,material,27);
   batch.frustumCulled=false;batch.count=0;scene.add(batch);return batch;
 }
 const clear=sheet(false),rim=sheet(true);
 const shard=new T.BufferGeometry();
 shard.setAttribute('position',new T.Float32BufferAttribute([-.5,-.43,0,.49,-.29,0,.17,.64,0],3));
 const debris=new T.InstancedMesh(shard,new T.MeshBasicMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,opacity:.84
 }),limit);
 debris.instanceMatrix.setUsage(T.DynamicDrawUsage);debris.frustumCulled=false;debris.count=0;
 scene.add(debris);
 const chips=Array.from({length:limit},()=>({life:0}));
 const color=new T.Color();
 for(let i=0;i<limit;i++)debris.setColorAt(i,color.set([0xa4d8ed,0xfaffff,0x7bbdd6,0xd7f8ff][i%4]));
 let devices,last,contents,cursor=0,active=false;
 function reset(next){
   devices=next;contents=-1;last=next?.broken||0;active=false;
   for(const q of chips)q.life=0;
   debris.count=clear.count=rim.count=0;
 }
 function burst(b){
   const r=Math.random,mid=(b.h+b.sill)/2;
   const hit=b.point||{x:b.x,y:mid,z:b.z};
   for(let i=0;i<(mobile?26:48);i++){
     const q=chips[cursor];cursor=(cursor+1)%limit;
     const spread=i%3===0?.14:1;
     q.x=hit.x+(b.x+b.w*(r()-.5)-hit.x)*spread;
     q.z=hit.z+(b.z+b.d*(r()-.5)-hit.z)*spread;
     q.y=hit.y+(mid+(b.h-b.sill)*(r()-.5)-hit.y)*spread;
     q.vx=(r()-.5)*4.4;q.vz=(r()-.5)*4.4;q.vy=r()*3.3-1.85;
     q.life=.27+r()*.55;q.w=.036+r()*.135;q.h=q.w*(.44+r()*.9);q.spin=5+r()*21;
   }
   active=true;
 }
 function animate(dt){
   let n=0;
   for(const q of chips){
     if(q.life<=0||(q.life-=dt)<=0)continue;
     q.vy-=13*dt;q.x+=q.vx*dt;q.z+=q.vz*dt;q.y+=q.vy*dt;
     const k=Math.min(q.life*6,1),spin=q.spin*q.life;
     model.position.set(q.x,q.y,q.z);model.rotation.set(spin,spin*.68,q.spin+spin*.33);
     model.scale.set(q.w*k,q.h*k,1);model.updateMatrix();debris.setMatrixAt(n++,model.matrix);
   }
   debris.count=n;debris.instanceMatrix.needsUpdate=true;active=n>0;
 }
 function render(renderer,camera,dt,p,west,expansion){
   if(!devices)return;
   const broken=devices.broken,changed=broken&~last;
   const flags=+!!west+2*(+!!expansion.shows('blue'))+4*(+!!expansion.shows('spin'));
   const key=broken*8+flags;
   if(key!==contents){
     clear.count=rim.count=0;
     let near=32,pan=0;
     for(const b of devices.panes){
       const show=flags&(!b.group?1:b.group==='blue'?2:4);
       const mid=(b.h+b.sill)*.5;
       if(changed&b.bit){
         const dx=b.x-p.x,dz=b.z-p.z,range=Math.hypot(dx,mid-p.eye,dz);
         if(range<near){near=range;pan=(dx*Math.cos(p.angle)+dz*Math.sin(p.angle))/(range||1)}
         if(show&&range<45)burst(b);
       }
       if(!show)continue;
       const batch=broken&b.bit?rim:clear;
       model.position.set(b.x,mid,b.z);model.rotation.set(0,b.w>b.d?0:Math.PI/2,0);
       model.scale.set(Math.max(b.w,b.d),b.h-b.sill,1);model.updateMatrix();
       batch.setMatrixAt(batch.count++,model.matrix);
     }
     if(near<32)audio.play('glass',.88*(1-near/32),pan);
     clear.instanceMatrix.needsUpdate=rim.instanceMatrix.needsUpdate=true;
     last=broken;contents=key;
   }
   if(active)animate(dt);
   if(clear.count||rim.count||debris.count)renderer.render(scene,camera);
 }
 return {reset,render};
}

