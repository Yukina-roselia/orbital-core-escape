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
