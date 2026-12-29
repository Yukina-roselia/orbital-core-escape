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
