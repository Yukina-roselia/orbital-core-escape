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
