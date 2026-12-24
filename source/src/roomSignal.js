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
