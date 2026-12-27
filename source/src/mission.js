'use strict';
// Authoritative PvE lineup. Normal posts still come from the layout. A hard
// round moves the entire ground detachment and varies each rooftop position.
const mission=(()=>{
 const posts={2:'shield',3:'heavy',7:'flame',10:'shield',11:'heavy',13:'flame',15:'shield',18:'heavy',19:'flame',21:'shield',23:'sniper',24:'sniper',25:'sniper'};
 // Physical dimensions shared by the rendered helmet, shield and shot test.
 const shieldFit={center:.909,front:.48,back:.177,top:.882,half:.409,headY:1.563,headZ:.143,duck:.147,radius:.148};
 const ninjaSize=.85*1.05,infantrySize=.85*1.05*1.05;
 // Only normal PvE scales incoming damage. Retain tenths until HP is displayed.
 const normalDamage=base=>base*8/10;
 const normalHits={rifle:[8,10,12].map(normalDamage),heavy:normalDamage(6),jet:normalDamage(5),sniper:normalDamage(44)};
 const burnDamage=hard=>hard?3:normalDamage(3);
 const patterns={
   shield:{name:'盾兵',damage:normalDamage(8),size:1,bodyScale:2,capacity:1000,visor:4.8,color:'#73ebff',range:23,wind:.39,period:3,spacing:.074,spread:.46,live:.46,rest:2.15,ready:'护盾',cue:'瞄准',act:'连射',recover:'回充'},
   heavy:{name:'机枪兵',hp:1600,size:1.5,head:6,color:'#ffd564',range:20.4,wind:.79,live:.689*3,rest:2.15,ready:'警戒',cue:'预热',act:'连射',recover:'冷却'},
   flame:{name:'喷火兵',hp:1200,size:infantrySize,head:headFactor(undefined,1.5),color:'#ff9663',range:5.32,wind:.73,live:1.21*3,rest:2.43,ready:'接近',cue:'蓄热',act:'喷射',recover:'冷却'},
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
 // Use six of the existing outdoor patrols for the new approaches. Keeping
 // the roster length and slot order fixed also preserves the co-op packet budget.
 const districtPosts=[
   n=>n.z> -60&&n.z< -45, n=>n.z> -22&&n.z<16, n=>n.z>21,
   n=>n.x< -23&&n.z< -82, n=>Math.abs(n.x)>10&&Math.abs(n.x)<23&&n.z< -82,
   n=>n.x>34&&n.x<70&&n.z< -82, n=>Math.abs(n.x)<4.8&&n.z< -61&&n.z> -82&&n.y> -8.3,
   n=>n.x>=70&&n.x<=109.5&&n.z< -54&&n.z>=-110, n=>n.x>70&&n.z> -46
 ];
 // Three existing patrol slots fan out to separate southern approaches.
 // Keep each squad, weapon, rooftop and co-op packet size unchanged.
 const coastPosts=[
   n=>n.x< -38&&n.z>=30&&n.z<76,
   n=>n.z>=88&&n.x>=-52&&n.x<=14,
   n=>n.x>=30&&n.z>=50
 ];
 const totals={core:23+3+4+exterior.length+6,yard:15,duel:8};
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
   [-30,-85.5,-8,0],[.45,-101,-8,4],[20.4,-97.35,-8,2],[49.5,-88.45,-8,4],
   [74,-97.5,-8,4],[74,-67,-8,0],[74,-38,-8,0]
 ]);
 const coastEntries=districtEntries.concat([
   [-76,36,-7.34,4],[-16,93,-7.34,4],[42,60,-7.34,4],[-77,-31,-7.34,4]
 ]);
 const entryList=L=>L.extra?.coast?coastEntries:L.extra?.north?districtEntries:entries[L.id];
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
     [[39.15,19.95,-5],[-27.45,-49.35,-10.6],[49.95,-58.35,-5.4],[-22.95,28.95,-7.34],[5.85,-14.25,-5.4],[5.85,-55.65,-8],[7.65,22.65,-7.34],[67.05,28.05,-5],[-51.75,-56.55,-10.6],[28.35,-47.55,-5.4]]
   ],
   yard:[
     [[-5.25,-3.45,0],[15.45,16.35,0],[16.35,-16.95,0],[-16.95,-16.95,0],[-1.65,13.65,0],[-16.95,8.25,0],[10.95,0.15,0],[1.05,-16.95,0],[-16.95,-3.45,0],[7.35,9.15,0],[-0.75,4.65,0],[-7.95,-16.95,0]]
   ],
   duel:[
     [[-1.05,-1.25,0],[9.75,13.15,0],[-10.05,13.15,0],[10.65,-12.95,0],[-10.95,-12.95,0],[10.65,-0.35,0],[-0.15,-12.95,0],[-10.95,-3.05,0],[4.35,5.95,0],[-8.25,5.05,0],[6.15,-6.65,0],[-5.55,-7.55,0]]
   ]
 };
 const districtDrops=[
   [-41.53,-105.59,-4.4],[-46.05,-99,-8],[-30,-99.25,-8],[-14.89,-91.56,-8],
   [2.98,-108.71,-8],[-7.75,-68,-10.6],[19,-105,-8],[38.52,-92.73,-8],[49.4,-106.42,-8],
   [72.6,-85.4,-8],[90,-97.5,-4.4],[99.7,-67,-4.4],[73.8,-65.4,-8],
   [82.1,-11.85,-4.4],[104,-24.95,-8]
 ];
 const coastDrops=districtDrops.concat([
   [-65,50,-3.74],[-91,50,-7.34],[69,86,-3.74],[81,59,-7.34],
   [-18,135,-3.74],[-44,111,-3.74],[-88,-70,-8],[1,42,-7.34]
 ]);
 const supplyCount=L=>Math.max(1,L.supply.length-2);
 function drops(L,seed){
   const rand=rng(seed^0x2d71bb53),zones=supplyZones[L.id].slice();
   const count=supplyCount(L),out=[];
   const peripheral=L.extra?.north?Math.floor(rand()*count):-1;
   const outside=L.extra?.coast?coastDrops:districtDrops;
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
     const extra=L.arena?Array(L.yard?3:2).fill(0):[0,1,2,4,...exterior.map((_,i)=>L.extra?.coast&&i<3?7:L.extra?.north&&i>=3?6:5)];
     for(const [i,sector] of extra.entries())rows.push({type:1+i%2,sector,role:'',post:sector>=5?i-4:-1});
     for(let i=0;i<ninjaCount(L);i++)rows.push({type:2,sector:L.arena?0:i,role:'ninja'});
   }
   return rows;
 }
 function body(role,type,hard=false,sector=0){
   const pattern=(hard?hardPatterns:patterns)[role];
   const hp=pattern?.hp??[88,100,129][type]*(pattern?.bodyScale||1);
   const size=role?(pattern?.size??.85):infantrySize;
   const core={hp,maxHp:hp,size,low:0};
   if(!role)return {...core,patrol:!hard?normalPatrol:sector===5?outdoorPatrol:hardPatrol};
   return {...core,role,pattern,stage:'ready',progress:0,pulse:0,charge:0,action:0,
     field:pattern.capacity||0,screen:role==='shield'?1:0,glint:0,reset:0,hot:0,
     barrel:0,jet:0,jetPitch:0,jetTime:0,showRole:false};
 }
 function spawn(L,nav,seed,cases=drops(L,seed),starts=pads(L)){
   const rand=rng(seed),points=nav.patrolMap(),roster=lineup(L,true),out=[];
   // Reserve the full squad footprint, even for a solo entry. Ignore height:
   // an NPC directly upstairs or underneath is still too close to a start.
   const danger=L.arena?10:12;
   const unsafe=(x,z)=>starts.some(([u,w])=>(u-x)**2+(w-z)**2<danger**2);
   // A spawn must share the same walkable network as the main plaza.
   const outdoorIsland=L.arena?null:points[5].find(n=>n.z< -45&&Math.abs(n.x)<7)?.island;
   for(const [idx,row] of roster.entries()){
     const {sector,role,roof,post}=row;
     let chosen=null;
     if(roof)chosen={x:roof.x+(rand()-.5)*6.2,z:roof.z,y:roof.y};
     else{
       const list=points[sector],ambush=role==='ninja',large=role==='heavy';
       const preferred=sector>=5&&post>=0?(sector===7?coastPosts:L.extra?.north?districtPosts:exterior)[post]:null;
       let top=-Infinity;
       // Score independent samples. Separate floors by height, keep spawns
       // clear, and reserve corner cover for ambushers.
       const offset=Math.floor(rand()*list.length);
       for(let i=0;i<list.length;i++){
         const n=list[(offset+i)%list.length],{x,z,y}=n;
         // Reserve separate patrols for the halls and for the open tanks.
         if(sector>=6&&preferred&&!preferred(n))continue;
         if(sector>=5&&n.island!==outdoorIsland||large&&!n.large||unsafe(x,z))continue;
         if(cases.some(([u,w,h])=>(u-x)**2+(w-z)**2+(h-y)**2<2.56))continue;
         let d=1000;
         for(const b of out)d=Math.min(d,(b.x-x)**2+(b.z-z)**2+1.6*(b.y-y)**2);
         if(d<3.15)continue;
         let score=rand()*7+Math.min(4,d/11);
         if(preferred&&preferred(n))score+=18;
         if(ambush&&n.corner)score+=16;
         if(!L.arena&&sector<5&&Number.isFinite(row.y)&&Math.abs(y-row.y)<1.95)score+=4;
         if(score>top){top=score;chosen=n}
       }
     }
     if(!chosen||unsafe(chosen.x,chosen.z))throw new Error('无法生成可达巡逻点 '+L.id+' / '+sector+' / '+idx);
     const {x,y,z,local,corner}=chosen;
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
