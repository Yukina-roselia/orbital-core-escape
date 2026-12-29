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
