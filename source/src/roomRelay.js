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
