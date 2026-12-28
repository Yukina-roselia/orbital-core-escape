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
