'use strict';
// All distances are in metres. The world renderer, tactical map, ray casts,
// patrol survey and multiplayer validator consume the same floor records.
function createCoast(zones,{begin,solid,surface,stairs,solids}){
 begin('coast');
 const regions=[],areas=new Map(),floorIndex=[],ids=new Map();
 const sea=-10.95,base=-7.34;
 function add(id,tone,make,frame){
   const start=solids.length,worldEdges=new Map();
   const shapes=[],floors=[],paths=[];
   const owner={id,tone,shapes,floors,paths};
   function save(form,b,color){
     b.area=id;
     if(color!==false)shapes.push({form,b,color});
     return b;
   }
   function slab(l,r,n,s,y,color=0x87939b,level=1){
     const f=surface(l,r,n,s,y,'quay',0,'z',false);
     f.story=level;floorIndex.push(f);floors.push(f);
     return save('slab',f,color);
   }
   const wall=(l,r,n,s,b,t,c=0xa8b5bc)=>save('wall',solid('wall',l,r,n,s,b,t,'bulkhead',false),c);
   const beam=(l,r,n,s,b,t,c=0x405369)=>save('beam',solid('beam',l,r,n,s,b,t,'header',false),c);
   function block(form,x,z,w,d,b,h,c){
     const q=solid('prop',x-w/2,x+w/2,z-d/2,z+d/2,b,b+h,form,false);
     if(h<=1.65&&Math.min(w,d)>.39)q.caseTop=true;
     return save(form,q,c);
   }
   const prop=(x,z,w,d,b,h,c=0x657889)=>block('prop',x,z,w,d,b,h,c);
   const crate=(x,z,w,d,b,h,c=0x72879a)=>block('crate',x,z,w,d,b,h,c);
   function rail(x,z,u,v,b,c=0xf4ae33){
     if(Math.abs(u-x)>.0001&&Math.abs(v-z)>.0001){
       const m=(x+u)/2,n=(z+v)/2,d=Math.hypot(u-x,v-z)/2+.043;
       const r=solid('prop',m-d,m+d,n-.043,n+.043,b,b+1.06,'rail',false);
       orientBox(r,Math.atan2(z-v,u-x));r.rail=true;r.ends=[x,z,u,v];
       return save('rail',r,c);
     }
     const r=solid('prop',Math.min(x,u)-.043,Math.max(x,u)+.043,Math.min(z,v)-.043,Math.max(z,v)+.043,b,b+1.06,'rail',false);
     r.rail=true;
     return save('rail',r,c);
   }
   function incline(l,r,n,s,a,b,count,axis,sides,c){
     const step=count>0,along=axis==='z',dx=along?0:r-l,dz=along?s-n:0;
     const f=surface(l,r,n,s,a,step?'coastStep':'grade',b-a,axis,false);
     f.count=count;f.sides=sides===true?[-1,1]:sides||[];
     floorIndex.push(f);floors.push(f);
     if(step){
       // Close the shallow end of each flight to the floor. Keep the
       // high end open only where the first open tread clears a head.
       f.closed=Math.min(count,Math.ceil(2.13*count/Math.abs(b-a)));
       f.closedTo=Math.min(a,b)+Math.abs(b-a)*f.closed/count;
       stairs.push(f);
       paths.push([f.x,f.z]);
     }else{
       // A single exact inclined ray surface. Don't add the bounding box
       // as a wall or the player would hit its high end on the way up.
       const slope=(b-a)/(dx+dz);
       const q=solid('deck',l,r,n,s,Math.min(a,b)-.24,Math.max(a,b),'slope',false);
       const t=[a,along?0:slope,along?slope:0];
       q.bank=t.concat(t);q.area=id;
     }
     const cuts=count||Math.ceil((dx+dz)/.5);
     for(let i=0;i<cuts;i++){
       const x=l+dx*i/cuts,z=n+dz*i/cuts,x2=along?r:l+dx*(i+1)/cuts,z2=along?n+dz*(i+1)/cuts:s;
       const j=b>a?i:cuts-1-i,skirt=step&&j<f.closed;
       if(step){
         const top=a+(b-a)*(i+(b>a?1:0))/cuts;
         solid('step',x,x2,z,z2,skirt?Math.min(a,b):top-.27,top,'coastStep',false).area=id;
         if(j===f.closed-1){
           const lip=top-Math.abs(b-a)*(.6/(dx+dz)+1/cuts)-.03;
           // The riser closes the undercroft, but ends below the tread.
           // An airborne foot above the lip can cross the adjacent rail.
           Object.assign(solid('wall',x,x2,z,z2,Math.min(a,b),lip,'stairFoot',false),
             {area:id,stand:true,noPull:true});
         }
       }
       for(const sign of f.sides){
         const u=sign<0?l:r,v=sign<0?n:s,y=a+(b-a)*(i+.5)/cuts;
         const q=solid('prop',along?u-.042:x,along?u+.042:x2,along?z:v-.042,along?z2:v+.042,
           skirt?Math.min(a,b):y-.19,y+1.06,'banister',false);
         q.rail=true;q.area=id;
       }
     }
     return save('incline',f,c);
   }
   const steps=(l,r,n,s,a,b,count,axis='z',sides=true,c=0x647485)=>incline(l,r,n,s,a,b,count,axis,sides,c);
   const grade=(l,r,n,s,a,b,axis='z',c=0x677987,sides=true)=>incline(l,r,n,s,a,b,0,axis,sides,c);
   function plaza(points,y,color=0x72828c,level=1,rise=0){
     const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
     const l=Math.min(...xs),r=Math.max(...xs),n=Math.min(...zs),s=Math.max(...zs);
     // Each slumped shoulder has the same clipped plane for feet and rays.
     // Keep the broken silhouette on the map, including the missing pieces.
     const f=rise?grade(l,r,n,s,y,y+rise,'z',false,false):slab(l,r,n,s,y,false,level);
     f.story=level;
     f.outline=points;solids.at(-1).edges=f.edges=quayEdges(points);
     return save('plaza',f,color);
   }
   function liftDeck(l,r,n,s,y){
     const surface=slab(l,r,n,s,y,false,2);
     return {surface,deck:solids.at(-1)};
   }
   Object.assign(owner,make({slab,plaza,wall,beam,prop,crate,rail,steps,grade,liftDeck}));
   owner.localFloors=floors;
   if(frame){
     owner.frame=frame;
     // Drawing callbacks and custom surface details stay in local metres.
     // The physics records, zone queries, routes and map are in world space.
     owner.localFloors=floors.map(b=>({...b}));
     for(const s of shapes)s.b={...s.b};
     for(const f of floors){
       frame.move(f);
       if(f.outline){
         const corners=f.outline.map(p=>frame.point(...p));
         const edges=quayEdges(corners);
         worldEdges.set(f.edges,edges);f.edges=edges;f.outline=corners;
       }
     }
     for(let i=start;i<solids.length;i++){
       const b=frame.move(solids[i]);
       if(b.edges)b.edges=worldEdges.get(b.edges);
     }
     owner.points=owner.points.map(([key,...p])=>[key,...frame.point(...p)]);
     owner.paths=paths.map(p=>frame.point(...p));
     for(const key of ['zone','level']){
       const resolve=owner[key];
       if(resolve)owner[key]=(x,z,y)=>resolve(frame.U(x,z),frame.V(x,z),y);
     }
   }
   for(let i=start;i<solids.length;i++)solids[i].area=id;
   for(const name of owner.names){
     if(ids.has(name))continue;
     ids.set(name,zones.length);zones.push({name,tone});
   }
   regions.push(owner);areas.set(id,owner);
 }
 const diagonal=-Math.PI/4,track=siteFrame(51.6,51.6,diagonal);
 const pier=siteFrame(13,14);
 const testing=siteFrame(...track.point(16.1,-1.7),diagonal,30,50);
 const launch=siteFrame(...track.point(0,128.5),diagonal,-42,88);
 add('westShore','#82d3ed',createWestShore);
 add('westService','#82d3ed',S=>createServiceRoad(S,false));
 add('eastService','#69ddec',S=>createServiceRoad(S,true));
 add('waterfront','#72f0cd',S=>createWaterfront(S,track));
 add('eastShore','#69ddec',S=>createEastShore(S,track));
 add('railway','#ecba5b',createRailway,track);
 add('pier','#5ed7fc',createPortSector,pier);
 add('testStand','#a5e5a8',createTestSector,testing);
 add('launchPad','#ffb850',createLaunchSector,launch);
 const westDoor=solid('wall',-105.66,-95.34,-22.1,-21.9,base,base+4.8,'shutter',false);
 westDoor.area='westShore';
 const westGate=cardGate('西区大门','西区大门卡',[westDoor],(x,y,z)=>
   Math.abs(x+100.5)<=5.3&&Math.abs(z+22)<=2.55&&y>=base-.08&&y<=base+1.08,1100);
 const {A,B,Y,left,right}=liftSpan;
 const doors=[A,B].map(t=>{
   const b=solid('wall',left,right,t-.1,t+.1,Y,Y+(B-A)/2,'shutter',false);
   b.area='railway';return track.move(b);
 });
 const {leaves}=areas.get('railway');
 const drawbridge=cardGate('东区吊桥','东区吊桥卡',doors,(x,y,z)=>{
   const u=track.U(x,z),v=track.V(x,z);
   return u>=left&&u<=right&&y>=Y-.1&&y<=Y+1.08&&(v<=A&&v>=A-2.8||v>=B&&v<=B+2.8);
 },1700,t=>{
   const angle=(1-t)*Math.PI/2,height=(B-A)/2*Math.sin(angle);
   for(const [i,{deck,surface,edge,guard}] of leaves.entries()){
     // The raised leaves seal the approaches. During the lowering animation
     // ray casts use their actual inclination, with no floor in midair.
     doors[i].h=t===0?Y+height:Y;
     surface.raised=t<1;
     edge.base=guard.base=t===1?Y:Infinity;
     deck.base=t===0?Infinity:Y-.2;
     deck.h=Y+height;
     const slope=(i?-1:1)*Math.tan(angle);
     deck.plane=t>0&&t<1?[Y+Math.abs(slope)*(B-A)/4,slope*track.s,slope*track.c]:null;
   }
 });
 drawbridge.reset();
 const at=indexFootprints(floorIndex,.0001);
 function region(x,z,y){
   let best,delta=Infinity;
   for(const f of at(x,z))if(onSurface(f,x,z)){
     if(y==null)return areas.get(f.area);
     const h=f.elevation?f.elevation(x,z):f.h+f.rise*(f.axis==='x'?(x-f.l)/f.w:(z-f.n)/f.d);
     const d=Math.abs(y-h)+(h>y+.21?5:0);
     if(d<delta){best=f.area;delta=d}
   }
   return areas.get(best);
 }
 const level=(x,z,y)=>region(x,z,y)?.level?.(x,z,y)||(cable.contains(x,y,z)?2:1);
 function zone(x,z,y){
   const a=region(x,z,y);
   if(!a&&cable.contains(x,y,z))return ids.get('码头 · 滑索平台');
   return a?ids.get(a.zone(x,z,y))??ids.get(a.names[0]):ids.get('中心花园');
 }
 const cable=harbourLine(launch.point(-46.8,51.3),pier.point(-41,71.5));
 return {westGate,drawbridge,sea,base,regions,areas,region,level,zone,cable,track,breakAt:railBreak.center,
   // The 30 cm patrol grid cannot resolve the hairline gaps between the
   // torn shoulders. Keep the AI on the continuous centre deck here.
   tornEdge(x,z){
     const t=track.V(x,z),q=Math.abs(track.U(x,z));
     return t>railBreak.start-.2&&t<railBreak.end+.2&&q>brokenTrackHalfWidth-.18&&q<6.1;
   },
   points:regions.flatMap(a=>a.points),paths:regions.flatMap(a=>a.paths),
   bounds:{left:-149,right:163,top:-150,bottom:221}};
}

function quayEdges(points){
 const center=points.reduce(([a,b],[x,z])=>[a+x/points.length,b+z/points.length],[0,0]);
 return points.map(([a,b],i)=>{
   const [u,v]=points[(i+1)%points.length];
   const p=b-v,q=u-a,sign=p*(center[0]-a)+q*(center[1]-b)>0?1:-1;
   const x=p*sign/Math.hypot(p,q),z=q*sign/Math.hypot(p,q);
   return {x,z,d:x*a+z*b};
 });
}

// The harbour zip connects two raised landings above the water. It has
// no invisible road. A peer can only occupy the actual straight corridor.
function harbourLine([x,z],[u,v]){
 const dx=u-x,dz=v-z,dist=Math.hypot(dx,dz),speed=10.35,duration=dist/speed,y=-3.74;
 const height=t=>{
   const q=Math.max(0,Math.min(1,(t-.075)/.81));
   return y-.56*4*q*(1-q);
 };
 return {x,z,u,v,y,dist,speed,duration,height,
   near(p){
     if(Math.abs(p.y-y)>.14)return 0;
     return Math.hypot(p.x-x,p.z-z)<1.84?1:Math.hypot(p.x-u,p.z-v)<1.84?-1:0;
   },
   contains(a,h,b){
     const t=((a-x)*dx+(b-z)*dz)/(dist*dist);
     return t>=0&&t<=1&&Math.abs(h-height(t))<.04&&Math.hypot(x+dx*t-a,z+dz*t-b)<.04;
   },
   mount(p,dir){
     const ax=dir>0?x:u,az=dir>0?z:v,span=Math.hypot(p.x-ax,p.z-az)/5;
     p.ride={harbor:true,dir,span,join:span,ax,az,m:p.x-ax,n:p.z-az,time:dir>0?0:duration};
     p.onGround=false;p.prone=false;p.peek=null;p.vx=p.vy=p.vz=0;
   },
   advance(p,dt){
     const r=p.ride;
     p.vx=p.vy=p.vz=0;p.onGround=false;
     if(r.join>0){
       const step=Math.min(r.join,dt);dt-=step;r.join-=step;
       const f=r.join/r.span;
       p.x=r.ax+r.m*f;p.z=r.az+r.n*f;
       if(!dt)return;
     }
     r.time=Math.min(duration,Math.max(0,r.time+dt*r.dir));
     const t=r.time/duration;
     p.x=x+dx*t;p.z=z+dz*t;p.y=height(t);
     if(t===0||t===1){p.ride=null;p.onGround=true}
   }
 };
}

// Long loading sheds flank the core. The open portals are aligned on
// both ends so each lane is usable in both directions, even by heavy AI.
function createServiceRoad(S,east){
 const {slab,wall,beam,rail,prop,grade,crate}=S;
 const b=-7.34,deck=0x68777e,rim=0x2c434e,pearl=0xb6c5c8,trim=east?0x1a7951:0x167999;
 const [l,r,n,s]=east?[63.5,76,-31.3,-9.8]:[-69,-60,2.1,26.5];
 const cx=(l+r)*.5,cz=(n+s)*.5,opening=2.4,H=b+5.64;
 if(east){
   // Short downhill straight from the industrial bridge to H4.
   slab(56,76,-49.5,-42,-5.4,deck);
   grade(56,76,-42,-34,-5.4,b);
   slab(56,76,-34,-9,b,deck);
   slab(59.5,76,-9,-5.5,b,deck);
   slab(69,76,-5.5,22,b,deck);
   for(const x of [56,76])rail(x,-49.5,x,-42,-5.4,trim);
   rail(56,-34,56,-9,b,trim);rail(56,-9,59.5,-9,b);
   rail(59.5,-9,59.5,-5.5,b);rail(59.5,-5.5,69,-5.5,b);
   rail(69,-5.5,69,22,b,trim);
   rail(76,-34,76,n,b);rail(76,s,76,22,b);
 }else{
   // A second exit from the sunken Staff 01 crossing to the ring road.
   slab(-72,-66,-50,-44,-8,deck);
   grade(-66,-55,-50,-44,-10.6,-8);
   // The quay edge must not form a foothold outside the handrail.
   // Its old 37 mm lip held runners at quay height over the falling ramp.
   const edge=rail(-72,-50,-66,-50,-8,trim);
   Object.assign(wall(-72,-66,edge.z1,edge.z2,-10.6,-8,rim),{stand:true,noPull:true});
   slab(-72,-55,-35,-3.7,b,deck);
   rail(-55,-35,-55,-3.7,b,trim);
   slab(-72,-60,-.3,30,b,deck);
   for(const [a,c] of [[-.3,10.55],[21.45,29]]){
     slab(-60,-54.64,a,c,b,deck);
     rail(-54.64,a,-54.64,c,b,trim);
     for(const z of [a,c])if(z!==-.3)rail(-60,z,-54.64,z,b);
   }
   rail(-60,29,-60,30,b);rail(-55,-3.7,-54,-3.7,b);rail(-54.64,-.3,-54,-.3,b);
   rail(-60,30,-48,30,b,trim);
   slab(-60,-48,30,44,b,deck);
 }
 for(const z of [n+.12,s-.12]){
   wall(l,cx-opening,z-.12,z+.12,b,H,pearl);
   wall(cx+opening,r,z-.12,z+.12,b,H,pearl);
   beam(cx-opening,cx+opening,z-.12,z+.12,b+3.93,H,rim);
 }
 // Loading doors on the street side. The east wall backs onto the canal
 // or the H3 stair core. Only the solid clerestory runs uninterrupted.
 wall(r-.21,r,n,s,b,H,pearl);
 for(const [a,c] of [[n,cz-2.84],[cz+2.84,s]])wall(l,l+.23,a,c,b,H,pearl);
 beam(l,l+.23,cz-2.84,cz+2.84,b+3.83,H,rim);
 beam(l-.21,r+.21,n-.22,s+.22,H,H+.36,rim);
 for(const k of [-1,1]){
   crate(r-1.28,cz+k*6.94,2.13,3.57,b,2.3,trim);
   crate(l+1.38,cz+k*6.42,1.88,2.33,b,1.16,0xb0996d);
 }
 crate(r-1.7,cz,2.62,2.4,b,1.31,rim);
 if(east){
   crate(57.86,-24.15,2.27,4.03,b,2.51,0x266982);
   crate(70.23,5.21,1.89,3.8,b,1.68,rim);
   crate(74.48,14.04,2.24,3.63,b,1.31,0x237e72);
 }else{
   crate(-69.3,-29.33,2.44,4.2,b,2.45,0x386991);
   crate(-66.86,-29.22,1.99,2.01,b,1.15,rim);
   crate(-57.35,-14.8,2.37,3.83,b,1.55,0x227981);
   crate(-55.74,34.45,3.04,2.63,b,1.07,0x347b88);
   prop(-57.3,4.15,3.06,5.85,b,3.26,false).rounding=.25;
   crate(-57.29,26.7,2.6,2.76,b,1.16,rim);
 }
 const names=east?['核心区 · 东环路','东岸 · 转运仓']:['核心区 · 西环路','西岸 · 转运仓'];
 return {names,zone(x,z){return names[+(x>=l&&x<=r&&z>=n&&z<=s)]},
   points:[east?['东环路',72.4,.5,b]:['西环路',-61,-23,b],[east?'东转运仓':'西转运仓',cx,cz,b]],
   draw:(K,G,D)=>paintServiceRoad(K,D,east,l,r,n,s,b,H,trim)};
}

// The west checkpoint runs from the dormitory to the harbour. The H2
// entrance is lower than both ends of this road, so its spur slopes east.
function createWestShore(S){
 const {slab,wall,beam,prop,crate,rail,grade}=S;
 const y=-8,b=-7.34,grey=0x657680,ink=0x364754,teal=0x087d8e,pale=0xb9c6c7;
 slab(-149,-125,-106,-44,y,grey);
 slab(-125,-103,-62,-44,y,grey);
 slab(-103,-90,-46,-44,y,grey);
 slab(-90,-72,-62,-44,y,grey);
 // A level T-junction at Staff 01. Keep the grade on the west bank so
 // that a player running down the north bridge needn't cross its railing.
 // The south side meets a retaining wall with its own level handrail.
 // Only the exposed north edge needs a sloping guard.
 grade(-72,-66,-56,-50,y,-10.6,'x',0x677987,[-1]);
 slab(-66,-53,-56,-50,-10.6,grey);
 slab(-66,-61,-60,-56,-10.6,grey);
 for(const x of [-66,-61])rail(x,-60,x,-56,-10.6,teal);
 rail(-55,-50,-53,-50,-10.6,teal);rail(-61,-56,-53,-56,-10.6,teal);
 // The long grade joins both the old parking court and the western apron.
 slab(-149,-55,-44,-43,y,grey);
 rail(-149,-44,-149,-43,y,teal);rail(-55,-44,-55,-43,y,teal);
 grade(-149,-55,-43,-35,y,b);
 slab(-149,-72,-35,-13,b,grey);
 slab(-104,-72,-13,11,b,grey);
 slab(-82,-72,11,30,b,grey);
 slab(-72,-54,-3.7,-.3,b,grey);
 const quay=[[-149,-13],[-104,-13],[-104,-8],[-121,0],[-138,5],[-149,5]];
 S.plaza(quay,b,grey);
 for(let i=2;i<quay.length;i++)rail(...quay[i],...quay[(i+1)%quay.length],b,teal);
 S.plaza([[-82,30],[-60,30],[-60,44],[-69,44]],b,grey);
 rail(-82,30,-69,44,b,teal);
 for(const [x,n,s] of [[-149,-106,-44],[-125,-106,-105],[-125,-98,-82],[-125,-76,-62],[-149,-35,-13],[-104,-8,11],[-82,11,30],
     [-72,-62,-56]])rail(x,n,x,s,n<=-44?y:b,teal);
 for(const [z,l,r] of [[-106,-149,-125],[-62,-125,-115],[-62,-107,-103],[-62,-90,-89.3],[-62,-84.3,-72],[11,-104,-82]])
   rail(l,z,r,z,z<=-44?y:b,teal);
 // A vehicle inspection shed with an open, double-width south exit.
 for(const x of [-147.45,-137.21,-127.25])for(const z of [-31.2,-24.4,-18.1])
   prop(x,z,.42,.42,b,4.63,ink);
 beam(-148.14,-126.61,-31.93,-17.4,b+4.63,b+4.97,ink);
 wall(-147.64,-147.31,-31.2,-18.1,b,b+4.63,pale);
 wall(-136.95,-131.65,-31.2,-27.11,b,b+3.77,0x415561);
 wall(-136.95,-131.65,-27.11,-26.94,b,b+1.02,pale);
 wall(-136.95,-131.65,-27.11,-26.94,b+1.02,b+3.09,0x284457);
 beam(-137.26,-131.34,-31.51,-26.69,b+3.09,b+3.77,ink);
 for(const x of [-121.84,-142.52])crate(x,-12.8,2.54,3.47,b,1.66,teal);
 crate(-124.81,-31.4,2.33,3.48,b,1.27,ink);
 crate(-146.59,.82,2.17,3.7,b,2.44,teal);
 // The two raised residential wings straddle a pedestrian passage. Their
 // upper-level bridge shares the west door datum with the dorm courtyard.
 const up=-4.4,roof=-1.1,clay=0xbc6b47;
 slab(-141,-129,-90,-66,up,0xbfc3bd,2);
 slab(-129,-125,-80.65,-77.35,up,grey,2);
 slab(-134,-130,-66,-64,up,grey,2);
 slab(-136,-126,-64,-53,up,pale,2);
 for(const z of [-80.65,-77.35])rail(-129,z,-125,z,up,teal);
 for(const x of [-134,-130])rail(x,-66,x,-64,up,teal);
 S.steps(-138,-135,-98,-90,y,up,20);
 S.steps(-126,-118,-58.8,-55.8,up,y,20,'x');
 const wing=(l,r,n,s)=>{
   for(const x of [l+.26,r-.26])for(const z of [n+.26,s-.26])
     prop(x,z,.48,.48,y,up-y-.2,ink);
   const cap=beam(l-.19,r+.19,n-.19,s+.19,roof,roof+.24,pale);
   cap.part='dormWest';
 };
 wing(-141,-129,-90,-66);wing(-136,-126,-64,-53);
 // Open undercroft, enclosed service core, lobby and the upper gallery.
 for(const z of [-81.82,-76.18])for(const x of [-140.74,-129.26])prop(x,z,.48,.48,y,3.4,ink);
 wall(-140.86,-136.94,-89.81,-83.43,y,up-.2,0xc1c8c8);
 wall(-140.82,-137.02,-73.81,-66.13,y,up-.2,0xc1c8c8);
 wall(-135.89,-131.84,-63.82,-58.51,y,up-.2,clay);
 wall(-141,-140.8,-90,-66,up,roof,pale);
 wall(-136,-135.8,-64,-53,up,roof,pale);
 wall(-136,-126,-53.2,-53,up,roof,pale);
 for(const [x,n,s] of [[-129,-90,-80.65],[-129,-77.35,-66],[-126,-64,-58.8],[-126,-55.8,-53]]){
   wall(x-.2,x,n,s,up,up+1.02,pale);
   beam(x-.21,x,n,s,up+2.72,roof,ink);
 }
 for(const [l,r,z] of [[-141,-138,-89.9],[-135,-129,-89.9],[-141,-134,-66.1],
     [-130,-129,-66.1],[-136,-134,-63.9],[-130,-126,-63.9]])
   wall(l,r,z-.1,z+.1,up,roof,pale);
 for(const z of [-81.85,-76.15]){
   wall(-141,-135,z-.09,z+.09,up,roof,clay);
   wall(-132.35,-129,z-.09,z+.09,up,roof,pale);
   beam(-135,-132.35,z-.09,z+.09,up+2.54,roof,ink);
 }
 for(const [x,z,w,d] of [[-139.68,-86.27,1.56,3.46],[-139.62,-71.71,1.56,3.46],[-134.62,-57.3,1.56,3.46]]){
   prop(x,z,w,d,up,.58,0x849eac);
   wall(x-w*.5,x+w*.5,z-d*.5,z-d*.5+.15,up+.58,up+1.01,ink);
 }
 prop(-138.9,-79,1.21,3.87,up,1.08,teal);
 prop(-127.73,-62.15,1.25,2.88,y,1.03,ink);
 // Park the vehicles along the northern service street, clear of the
 // stair foot and the through path to Staff 01.
 const cars=[[-132,-94.56,0xda812e],[-132,-98.23,0x427793],[-141.42,-102.88,0xc2c9c3],
   [-132.52,-86.52,0x197875],[-131.93,-69.52,0x587ba0],[-129,-55.07,0xa9b1a0],[-111,-17.3,0x487687,b],
   [-86.04,-47.1,0xd7dcdf],[-77.32,-16.6,0x39414d,b],[-114.6,-28.53,0xc4b698,b],
   [-141.86,-29.28,0xbcc9c8,b],[-132.16,-21.35,0x098099,b],[-136.31,-12.78,0x57738b,b],
   [-108.07,-10.07,0x2a515d,b],[-137.1,1.66,0x2a3b47,b]];
 for(const [x,z,,g=y] of cars){
   prop(x,z,4.78,2.08,g,1.06,false).rounding=.24;
   prop(x-.19,z,3.35,1.99,g+1.06,1.04,false).rounding=.17;
 }
 const units=[[-146.84,-98,4.32,12],[-146.12,-74,5.75,18],[-144,-51,9.3,8.8],[-111.7,-48.4,8,4.2],
   [-115.8,-23.4,8,5],[-87,-31,9,8],[-80,-23,8,6]];
 for(const [x,z,w,d] of units){
   const g=z<-40?y:b;
   wall(x-w/2,x+w/2,z-d/2,z+d/2,g,g+3.61,0x8f9c9e);
   beam(x-w/2-.14,x+w/2+.14,z-d/2-.14,z+d/2+.14,g+3.61,g+3.97,ink);
 }
 for(const x of [-106.1,-94.9])prop(x,-22,.93,1.18,b,6.06,ink);
 beam(-106.64,-94.36,-22.84,-21.16,b+4.8,b+6.28,teal);
 // Seal the immediate gaps against the flanking buildings. Leave
 // the separate loading yard and the west ring road open for detours.
 for(const [l,r,n,s] of [[-94.9,-84,-22.14,-21.86],[-111.8,-106.1,-22.14,-21.86]]){
   wall(l,r,n,s,b,b+4.1,ink);
   beam(l-.04,r+.04,n-.04,s+.04,b+3.68,b+3.87,teal);
 }
 // Walk-through guard post. The window is solid, the doors are open.
 wall(-85,-84.76,-55.6,-50.38,y,y+3.12,pale);
 wall(-80.68,-80.44,-55.6,-53.81,y,y+3.12,pale);
 wall(-80.68,-80.44,-53.81,-50.38,y,y+1.03,pale);
 wall(-80.68,-80.44,-53.81,-50.38,y+1.03,y+2.51,0x305a6d);
 beam(-80.68,-80.44,-53.81,-50.38,y+2.51,y+3.12,ink);
 for(const z of [-55.6,-50.38]){
   wall(-85,-83.65,z-.1,z+.1,y,y+3.12,pale);
   wall(-81.55,-80.44,z-.1,z+.1,y,y+3.12,pale);
 }
 beam(-85.32,-79.98,-56.03,-49.95,y+3.12,y+3.49,ink);
 prop(-84.27,-52.75,.8,2.8,y,.82,0x657e83);
 for(const [x,z,w,d,h] of [[-127,-94,2,2,1.26],[-143.2,-87,2.26,2.27,1.1],[-143.6,-60.23,2.37,2.35,1.74],
     [-74.37,-59.91,2.69,2,1.28],[-82.4,-58.83,2.77,2.48,1.07],[-74.13,-47,2.17,2.16,1.86],[-108.05,-27.77,2.27,3.15,1.09],
     [-74.23,-9.2,2.42,2.36,1.64],[-86.2,-10.53,2.7,2.16,1.3],[-100.83,8.08,3.72,2.88,1.11],
     [-129,-49.5,2.26,2.77,1.7],[-119,-48,2.5,2.14,1.33],[-119,-50.21,2.5,2.14,2.66],[-98.07,-31,2.4,2.3,1.2],
     [-79.94,7.95,2.17,2.8,1.39],[-74.63,18.4,2.49,3.8,1.19],[-79.57,25.82,2.32,2,1.17]])crate(x,z,w,d,z<=-44?y:b,h,z< -40?0x58798e:0x2d7f89);
 for(const z of [-17.8,16.7])prop(-81.36,z,.23,.23,b,6,ink);
 const names=['西区 · 停车场','西大门','一号员工通道','西区 · 停机坪','离心 · 西栈桥','码头 · 北路','宿舍 · 西门','宿舍 · 西翼','西区 · 检查场'];
 return {names,level:(x,z,h)=>h> -6.2?2:1,
   zone(x,z,h){return names[x< -120&&z>=-35?8:h> -6.2||x<=-126&&x>=-141&&z>=-90&&z<=-53?7:x< -125&&z< -62?x> -129&&z> -82&&z< -76?6:0:
     x> -72&&z< -35?2:x> -72&&z<11?4:z< -44?0:z>=-13&&x< -82?3:z>11?5:1]},
   points:[['西区检查场',-141,-20,b],['宿舍西门',-127,-79,y],['宿舍西翼',-134,-79,up],['西翼南楼',-131.5,-57.3,up],['西区停车场',-130,-101.5,y],['一号员工通道',-63.5,-53,-10.6],['西大门',-100.5,-24.5,b],
     ['停机坪',-93,-1,b],['离心西栈桥',-63,-2,b],['码头北路',-77,24,b]],
   draw(K,G,D){paintWestShore(K,G,D,cars,units)}};
}

// The garden and the waterfront face the two openings in the core.
function createWaterfront(S,T){
 const {slab,plaza,rail,prop,crate,grade}=S;
 const b=-7.34,stone=0xa2a79f,trim=0x3a5460,mint=0x46ab9a;
 // Both ends meet the same western edge of the diagonal viaduct.
 const end=T.ox+T.oz-16*Math.SQRT2,landing=end-41;
 slab(-25,24,31,landing,b,stone);
 slab(24,27,31,33,-5,stone);
 rail(24,31,24,33,-5,mint);
 grade(24,28,33,landing,-5,b);
 slab(28,33,33,landing,b,stone);
 // The road climbs onto the long promenade. Both planted wings and the
 // broad central steps meet its level lip. Cut away the old flat ground
 // underneath so walking, flying shots and the nav grid see one surface.
 const garden={l:-13.65,r:25.02,n:42.8,ridge:44.68,front:47.14,s:50.8,high:b+.8,
   landings:[],beds:[],tiers:[],trunks:[],rims:[]};
 const {l,r,n,ridge,front,s,high}=garden;
 const [cx,cz]=T.point(-16,53),cut=T.point(-9,53),toe=T.point(-9,60),west=[-6,84];
 plaza([[-25,landing],[41,landing],[end-n,n],[-25,n]],b,stone);
 slab(-25,l,n,s,b,stone);
 plaza([[r,n],[end-n,n],[end-s,s],[r,s]],b,stone);
 plaza([[-25,s],[end-s,s],[cx,cz],west,[-25,65]],b,0xafa99d);
 // The bevel is concave at the bridge foot. Keep it as two convex quays.
 plaza([[cx,cz],cut,toe,west],b,0xafa99d);
 const turf=(left,right,top,bottom,a,c)=>{
   const f=grade(left,right,top,bottom,a,c,'z',false,false);
   garden.landings.push(f);
 };
 turf(l,r,n,ridge,b,high);
 slab(l,r,ridge,front,high,0x757e81);
 // The two grassy banks taper at slightly different angles.
 slab(l,-7.55,front,front+.24,high,0x757e81);
 turf(l,-7.55,front+.24,s,high,b);
 S.steps(-7.55,8.14,front,s,high,b,5,'z',false,0xc9c5b8);
 turf(8.14,r,front,s,high,b);
 for(const [edge,dir] of [[l,-1],[r,1]]){
   const start=dir===1?n+1.18:n-.29;
   // Keep x=26 clear all the way down from the H4 ramp. A single
   // narrow ledge here gives access to the crest from the side road.
   const shelves=dir===1?[[.5,start,s+.12,b]]:
     [[1.35,start,s+.16,b],[.58,Math.max(start+.96,n+1.01),s-1.67,b+.4]];
   for(const [w,z1,z2,base] of shelves){
     const bed=prop(edge+dir*w/2,(z1+z2)/2,w,z2-z1,base,.4,false);
     garden.tiers.push(bed);
   }
 }
 grade(-48,-44,29,41,-6.14,b);
 slab(-48,-25,41,44,b,0x626e74);
 // The loading court shares its entire east edge with the garden.
 // The lip of the old dock is now an open lane, not a seaward railing.
 slab(-44,-24,29,31,b,0x6f787c);
 slab(-44,-25,31,41,b,0x6f787c);
 S.wall(-44,-24,29.086,29.426,b-.2,-3.46,0x687782);
 S.beam(-41.66,-25.94,29.27,32.67,-3.214,-2.888,trim);
 for(let j=0;j<12;j++)prop(-43.164,29.5+j,1.652,1,b,Math.max(.23,1.296-.1*j),false);
 for(const z of [32.85,39.32])prop(-42.97,z,.256,.25,b,4.31,false);
 for(const [x,z,w,d,h] of [[-39.43,31.46,2.61,2.41,1.77],[-38.6,34.18,1.42,1.82,.97],
    [-28.38,31.24,2.37,2.48,1.28],[-30.55,31.68,1.89,1.78,.91],[-31,39.15,2.28,1.74,1.63]])
   crate(x,z,w,d,b,h,0x637b87);
 rail(-48,41,-48,44,b,mint);
 rail(-40,44,-25,44,b,mint);
 rail(-25,44,-25,51,b,mint);rail(-25,59,-25,65,b,mint);
 rail(-25,65,...west,b,mint);rail(...west,...toe,b,mint);
 // Share the actual curved perimeter between the shallow pool, its inner
 // spillway and the collision survey. Each ledge is a normal walking step.
 function island(points,base,height){
   const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
   const l=Math.min(...xs),r=Math.max(...xs),n=Math.min(...zs),s=Math.max(...zs);
   const q=prop((l+r)/2,(n+s)/2,r-l,s-n,base,height,false);
   // Keep the exact extrema for vertical shots on a straight edge.
   // Centre ± half-width may round inward by one floating-point unit.
   q.x1=l;q.x2=r;q.z1=n;q.z2=s;
   q.outline=points;q.edges=quayEdges(points);
   return q;
 }
 for(const scale of [1,.54]){
   const corners=[[-14.26,52.62],[21.12,52.62],[5.85,60.76]].map(([x,z])=>
     [4.5+(x-4.5)*scale,55.5+(z-55.5)*scale]);
   const ring=[];
   for(let i=0;i<3;i++){
     const [x,z]=corners[i],[u,v]=corners[(i+2)%3],[a,c]=corners[(i+1)%3];
     for(let j=0;j<=6;j++){
       const t=j/6,h=.2*(1-t)**2,k=.2*t*t;
       ring.push([x+h*(u-x)+k*(a-x),z+h*(v-z)+k*(c-z)]);
     }
   }
   garden.rims.push(island(ring,scale===1?b:b+.43,scale===1?.43:.39));
 }
 // Low angular turf beds framing the diagonal road to the pier. Leave
 // wide crosscuts at both tunnel mouths and at the return to the steps.
 for(const corners of [
   [[-21.8,48.17],[-16.29,43.04],[-16.29,50.86],[-21.8,50.86]],
   [[-10.6,63.96],[.69,63.96],[.69,65.06],[-7.72,71.25],[-10.6,68.84]],
   [[-5.4,72.23],[1.86,66.97],[1.86,71.86],[-3.59,76.4],[-5.4,75.3]],
   [[-7.46,75.53],[-1.16,80.39],[-1.16,83.33],[-7.46,80.76]]
 ])garden.beds.push(island(corners,b,.31));
 const lawns=[[-13,33.62,3.14,1.36],[-20.86,60.02,5.42,1.52],[-19.37,64.39,4.73,1.42],
    [21.72,54.37,3.91,1.29],[15.92,60.48,3.88,1.25],[4.54,71.73,2.73,1.34],[-.58,77.91,2.94,1.29]];
 for(const [x,z,w,d] of lawns)prop(x,z,w,d,b,.51,0x8e968e);
 // Place the branching lights in the planted verges. Keep the stairs,
 // H4 approach and lanes through both bridge openings unobstructed.
 garden.lamps=[[-13.94,46.4,.8],[25.27,46.4,.4],[17.31,60.48,.51],[-18.59,60.02,.51],[.4,77.91,.51]];
 for(const [x,z,top] of garden.lamps)prop(x,z,.135,.135,b+top,5.42,false);
 garden.signs=[[-24.57,46.92,'←  码头','PIER   /   03',Math.PI/2],
   [21.67,54.37,'←  上桥','EAST LIFT BRIDGE',Math.PI],[-25.7,40.14,'离心   →','H3   /   WEST',Math.PI/2]];
 for(const [x,z,,,yaw] of garden.signs){
   const w=yaw===Math.PI?1.73:.05,d=yaw===Math.PI?.05:1.73;
   prop(x,z,.139,.139,b,2.54,false);
   S.beam(x-w,x+w,z-d,z+d,b+2.298,b+3.142,false);
 }
 for(const [x,z,top,h] of [[-17.82,48.43,.31,6.83],[-9.3,66.05,.31,6.36],[-2.28,72.76,.31,7.41],
    [-4.87,79.66,.31,6.85],[-20.85,60.02,.51,6.77],[12.96,61.32,0,7.42],[5.55,70,0,7.43],
    [24.53,52.53,0,7.1],[29.58,43.28,0,6.88],[-16.19,39.94,0,6.58]]){
   const trunk=prop(x,z,.39,.39,b+top,h*.73,false);trunk.rounding=.195;
   garden.trunks.push([x,z,top,h]);
 }
 // The H4 truck stops just short of the ramp. The central lane between
 // the fountain and the loading yard is no longer walled by trailers.
 const vans=[[-15.6,37.81,8.6,2.78],[19.42,32.56,8.86,2.55],[-13.82,68.91,2.79,9.86]];
 for(const [x,z,w,d] of vans)prop(x,z,w,d,b,3.26,false).rounding=.22;
 const cars=[[-16.6,55.2],[17.22,36.1],[9,63.28]];
 for(const [x,z] of cars){
   // Both ends fit a planted foot. The doors meet the roof sides, so the
   // body doesn't need to move through the lower sill to grab the roof.
   prop(x,z,4.42,1.94,b,1.075,false).rounding=.21;
   prop(x-.155,z,2.42,1.94,b+1.075,.53,false).rounding=.13;
 }
 for(const [x,z,w,d,h] of [[-12,57.32,2.1,2.24,1.14],[-7.1,61.21,3.3,2.78,1.42],[10.9,39.9,2.1,2.7,1.31],
    [10.4,32.63,2.7,2.2,1.28],[3.8,67.7,1.86,1.92,1.74],[18.94,58.14,2.16,2.7,1.44],[42.95,35.21,1.58,1.6,1.32]])
   crate(x,z,w,d,b,h,0x607280);
 const names=['中心花园','码头 · 东桥','离心 · 南坡','黑室 · 花园路','离心 · 装卸坪'];
 return {names,zone(x,z){return names[x<=-24&&z<=41?(x< -44?2:4):x< -25?1:x>25?3:0]},
   points:[['中心花园',1,42,b],['离心南坡',-46,35,-6.74],['离心装卸坪',-35,36.6,b],['码头东桥',-28,42,b],['花园东路',28,45.1,b],
     ['花园台阶',1,46.16,high],['喷泉东路',21,51.95,b],['花园南岸',.13,82.11,b]],
   garden,draw:(K,G,D)=>paintWaterfront(K,G,D,lawns,vans,cars,garden)};
}

function createEastShore(S,T){
 const {slab,grade,rail,plaza,beam,steps,crate}=S;
 const b=-7.34,y=-8,deck=0x707f86,trim=0x42525c,U=-4.4;
 const [a,k]=T.point(-16,-15.5),[l0,n0]=T.point(-11.5,-20),[c,h]=T.point(-6,-20);
 const landing=a+k-41;
 grade(61,68,22,27,-5,b,'x');
 // Centre the entrance on the H4 loading lane. Its new forecourt
 // steps down into the garden before reaching the railway embankment.
 slab(27,46,29,33,-5,deck);
 for(const [l,r] of [[28,33],[41,46]]){
   Object.assign(S.wall(l,r,32.91,33.09,b-.21,-5,trim),{stand:true,noPull:true});
   rail(l,33,r,33,-5,trim);
 }
 Object.assign(S.wall(45.91,46.09,29,33,b-.21,-5,trim),{stand:true,noPull:true});
 rail(46,29,46,33,-5,trim);
 grade(33,41,33,landing,-5,b);
 plaza([[41,33],[46,33],[46,landing-5],[41,landing]],b,deck);
 plaza([[46,landing-5],[46,k],[a,k]],b,deck);
 plaza([[l0,n0],[65,29.2],[c,h]],b,deck);
 plaza([[65,29.2],[68,27],[75,27],[c,h]],b,deck);
 slab(68,79,22,27,b,deck);
 plaza([[75,27],[79,27],[c,h]],b,deck);
 rail(46,k,a,k,b);rail(l0,n0,65,29.2,b);rail(65,29.2,68,27,b);rail(68,22,69,22,b);rail(76,22,79,22,b);rail(79,22,79,27,b);rail(79,27,c,h,b);
 beam(32.57,41.43,32.83,33.18,-.61,.69,trim);
 for(const x of [32.73,41.27])beam(x-.12,x+.12,32.88,33.13,-5.38,-.61,trim);
 beam(60.83,61.17,21.87,27.13,-.56,.66,trim);
 beam(60.9,61.1,21.9,27.1,.66,4,false);
 for(const z of [21.83,27.17])beam(60.8,61.2,z-.156,z+.156,-5.38,-.56,trim);
 crate(47.91,30.46,1.52,1.28,b,1.32,0x48728b);
 // The canal freight track meets the two traffic lanes at the booth.
 // Partition the deck at the actual material seam, not down the roadway.
 const [l,n]=T.point(-4.9,-61),edge=T.point(4.9,-61),[r,s]=T.point(10.85,-61);
 plaza([[l,n],[97,3.25],[101.2,5.4],edge],U,0x455564,2);
 plaza([edge,[101.2,5.4],[107,10],[107,19.75],[r,s]],U,0x606a70,2);
 plaza([[r,s],[107,19.75],[107,22]],U,0x606a70,2);
 rail(101.2,5.4,107,10,U,0x9caab0);
 rail(r,s,107,22,U,0x9caab0);
 slab(107,116.8,32,41.5,U,deck,2);
 slab(113,125,32,44,y,deck);
 rail(107,32,107,41.5,U);rail(107,41.5,116.8,41.5,U);
 rail(116.8,32,116.8,34,U);rail(116.8,38,116.8,41.5,U);
 rail(113,32,113,44,y);rail(113,44,125,44,y);rail(125,32,125,44,y);
 steps(116.8,123,34,38,U,y,20,'x');
 crate(110.02,39.23,2.24,1.98,U,1.49,0x778691);
 crate(117.36,41.58,2.32,1.43,y,1.32,trim);
 const names=['罐装区 · 南岸','黑室 · 东桥','黑室 · 花园坡','东区吊桥 · 北岸'];
 return {names,zone(x,z,y){return names[x<59?2:x<90?1:y>-6.2?3:0]},
   level(x,z,y){return x>90&&y>-6.2?2:1},
   points:[['罐装区南岸',118,34,y],['黑室东桥',64.5,24.5,-6.17],['黑室花园坡',37,(landing+33)/2,-6.17],['吊桥北岸',101.5,10.7,U]],
   draw:(K,G,D)=>paintEastShore(K,G,D,T)};
}

// Across the diagonal quay x runs across the track, z towards the pad.
// The approach, viaduct, slumped span and launch cradle share one gauge.
const brokenTrackHalfWidth=3.24;
 // Measured along the 225° track from its origin. Share the four joints
 // between the ramp, the torn perimeter, the stranded pod and the HUD.
const railBreak={start:64,down:73,center:75,up:77,end:90,sag:3.6};
const liftSpan={A:-46.95,B:-38.15,Y:-4.4,left:-4.9,right:10.85};
function createRailway(S){
 const {slab,plaza,wall,crate,prop,beam,rail,steps,grade}=S;
 const F=-7.34,U=-3.74,Y=-4.4,metal=0x455564,ash=0x6c7e86,steel=0x9caab0,orange=0xefaa32;
 const cap=(a,b,n,s,y,c=metal)=>slab(a,b,n,s,y,c,2);
 const span=brokenTrackHalfWidth,low=U-railBreak.sag,booth=-50.45;
 const {start,down,center,up,end}=railBreak;
 // The north checkpoint stands BETWEEN the guideway and the road. At
 // the fork only the guideway climbs. The road drops to the test yard.
 const fork=-27.6,foot=-14;
 const profile=[[-61,fork,Y,Y,4.9],[fork,foot,Y,U,6],[foot,start,U,U,6],
   [start,down,U,low,span],[down,up,low,low,span],[up,end,low,U,span]];
 const {A,B,left,right}=liftSpan;
 const leaves=[A,B].map((v,i)=>{
   const n=i?(A+B)/2:A,s=i?B:(A+B)/2;
   const {surface,deck}=S.liftDeck(left,right,n,s,Y);
   const edge=rail(10.79,n,10.79,s,Y,false);
   const guard=rail(-4.84,n,-4.84,s,Y,false);
   return {surface,deck,edge,guard};
 });
 for(const [n,s,a,b,w] of [[-61,A,Y,Y,4.9],[B,fork,Y,Y,4.9],...profile.slice(1)]){
   if(a===b)cap(-w,w,n,s,a);
   else grade(-w,w,n,s,a,b,'z',0x566877,w!==span).story=2;
 }
 cap(4.9,10.85,-61,A,Y,0x606a70);
 cap(4.9,10.85,B,fork,Y,0x606a70);
 cap(-6,-4.9,fork-2.5,fork,Y);
 const road=grade(6,10.85,fork,foot,Y,F,'z',0x606a70);
 road.closed=true;road.closedTo=Y;road.story=2;
 // A small lookout outside the parapet over the circular tank gallery.
 cap(10.85,13.33,-52.5,-49.6,Y,0x858b86);
 rail(10.79,-61,10.79,-52.5,Y,steel);
 rail(10.79,-49.6,10.79,A,Y,steel);
 rail(10.79,B,10.79,fork,Y,steel);
 rail(10.85,-52.5,13.33,-52.5,Y);rail(10.85,-49.6,13.33,-49.6,Y);
 rail(13.33,-52.5,13.33,-49.6,Y);
 rail(-4.84,-61,-4.84,A,Y,steel);
 rail(-4.84,B,-4.84,fork-2.5,Y,steel);
 rail(-5.94,fork-2.5,-4.84,fork-2.5,Y,steel);
 rail(-5.94,fork-2.5,-5.94,fork,Y,steel);
 const fractures=[];
 // Retain one continuous running surface between the snapped outer plates.
 // Each piece has a ragged outside edge and a flush join at the track.
 for(const dir of [-1,1]){
   for(const [a,b,h,t,profile] of [
     [start,down,U,low,dir<0?[6,5.12,4.57,3.76,5.14]:[5.95,5.68,3.89,4.87,4.45]],
     [down,up,low,low,dir<0?[5.68,5.85,5.1]:[4.63,3.44,3.86]],
     [up,end,low,U,dir<0?[4.03,3.72,5.27,5.49,6]:[4.94,5.84,5.33,4.22,5.92]]
   ]){
     const count=profile.length-1;
     for(let j=0;j<count;j++){
       const n=a+(b-a)*j/count,s=a+(b-a)*(j+1)/count,y=h+(t-h)*j/count,rise=(t-h)/count;
       const x=dir*span,u=dir*profile[j],v=dir*profile[j+1];
       const left=j===0?0:.17+(j%2)*.43,right=j===count-1?0:.23+(j%3)*.19;
       const corners=[[x,n],[u,n+left],[v,s-right],[x,s]];
       const color=[0x89949d,0xa7b0b2,0x75818c,0xadada3][(j+(a>down?2:0)+(dir>0?1:0))%4];
       plaza(corners,y,color,2,rise);
       fractures.push({dir,n,s,x,u,v,y,rise,left,right});
     }
   }
 }
 // A spent white transfer pod is stranded on the lowest broken plate.
 const pod=prop(-4.12,center-.05,1.58,2.55,low,1.44,false);
 orientBox(pod,.27);
 // The pod straddles a crack. Keep its roof in the coast footprint even
 // after network rounding, without filling either exposed end of the gap.
 const {c,s,u,v}=pod.orient;
 plaza([[-u,-v],[u,-v],[u,v],[-u,v]].map(([a,b])=>
   [pod.x+a*c+b*s,pod.z-a*s+b*c]),low,false,2);
 // A glazed checkpoint and the single broad yellow cantilever seen
 // from the north ramp. Leave the road and both shoulders independent.
 wall(2.65,4.86,booth-1.79,booth+1.79,Y,Y+2.85,0x273957);
 beam(1.66,5.96,booth-2.83,booth+2.83,Y+3.22,Y+3.51,steel);
 prop(3.42,booth+2.17,1.02,.64,Y,1.23,orange);
 const vehicles=[
   [6.33,Y,-54.39,1.94,4.42,true],
   [-10.86,F,10.49,8.52,2.79,false],
   [-11.85,F,26.5,1.94,4.42,true]
 ];
 for(const [x,h,t,w,d,car] of vehicles){
   if(!car){prop(x,t,w,d,h,3.26,false).rounding=.22;continue}
   prop(x,t,w,d,h,1.075,false).rounding=.21;
   prop(x,t+.155,1.94,2.42,h+1.075,.53,false).rounding=.13;
 }
 const stacks=[
   [10,-53.76,1.26,1.99,Y,1.26,2],[-3.82,-54.4,1.51,2.03,Y,1.1,1],
   [-4.84,-8.9,1.68,2.03,U,1.2,2],[-4.99,-4,1.26,2.59,U,1.08,1],
   [-4.8,3.1,1.67,2.34,U,1.11,1],[-4.97,19.87,1.42,2.05,U,1.13,2],
   [-4.97,26.46,1.35,2.08,U,1.06,2],[5.18,41.53,1.37,2.11,U,1.09,1],
   [-4.82,36.4,1.61,2.27,U,1.16,1],[-4.92,53.85,1.42,1.89,U,1.13,1],
   [4.87,56.25,1.63,1.48,U,1.16,1],
   [-3.91,6.93,2.43,1.78,F,1.18,2],[3.63,6.92,1.88,1.79,F,1.16,1],
   [-2.2,56.06,2.41,1.94,F,1.11,2],[2.28,56.17,2.44,1.88,F,1.11,1]
 ];
 for(const [x,t,w,d,b,h,count] of stacks)for(let j=0;j<count;j++)
   crate(x,t,w,d,b+j*h,h,j?0xa6a398:0x485762);
 const saddles=[4.68,26.43,43.67,60.55];
 for(const t of saddles)for(const i of [-1,1])prop(i*2.04,t,.85,1.41,U,1.91,false);
 for(const [a,b] of [[6.65,15.75],[16.84,21.81],[45.73,52.42],[53.7,58.54]]){
   for(const i of [-1,1])prop(i*1.79,(a+b)/2,.52,b-a,U,.83,0xafb4b4);
 }
 const screens=[[-6.93,22.05],[24.6,61.7]];
 for(const [n,s] of screens)wall(-5.99,-5.76,n,s,U,U+2.42,0x46525a);
 rail(-5.94,foot,-5.94,screens[0][0],U,steel);
 rail(5.94,foot,5.94,-12,U,steel);
 rail(5.94,-8,5.94,18.3,U,steel);
 rail(5.94,37.35,5.94,start,U,steel);
 rail(-5.94,61.7,-5.94,start,U,steel);
 // Lower pavement. Two full-width road underpasses continue to the
 // west garden and the test-stand gates. Do not fence the southern fill.
 slab(-16,14,-15.5,53,F,ash);
 plaza([[-16,-15.5],[-11.5,-20],[14,-20],[14,-15.5]],F,ash);
 slab(-9,14,53,60,F,ash);
 slab(14,72.1,-7,-1.7,F,ash);
 slab(14,16.1,-1.7,60,F,ash);
 plaza([[14,-20],[25,-20],[50,-7],[14,-7]],F,ash);
 rail(-6,-20,6,-20,F);rail(10.85,-20,25,-20,F);
 rail(25,-20,50,-7,F);rail(50,-7,72.1,-7,F);rail(72.1,-7,72.1,-1.7,F);
 rail(-9,60,16.1,60,F);rail(16.1,51.3,16.1,60,F);
 for(const [x,n] of [[-4.92,-16.84],[-4.92,-4.12],[4.92,-4.12],[-4.92,58.64],[4.92,58.64]])
   prop(x,n,1.02,1.14,F,U-F-.39,steel);
 steps(6,13,-12,-8,U,F,20,'x');
 for(const [x,z,w,d,h] of [[-9.1,1.73,3.48,1.86,1.36],[-12.1,36.1,2.1,2.65,1.25],
      [-12.18,41.4,2.24,2.23,1.46],[18,-6.8,3.06,2.43,1.62],[24,-6,2.27,2.54,2.23],
      [34,-5.31,3.06,2.9,1.3],[57,-5.56,2.67,2.23,1.73]])crate(x,z,w,d,F,h,0x465865);
 const beds=[[-2.56,16.19,3.63,1.11],[4.63,16.19,2.15,1.11],
   [-3.38,46.86,3.79,1.15],[4.44,46.86,2.28,1.15],[4.34,56.91,2.22,1.24],
   [-6.69,20.36,1.33,2.72],[-6.77,34.2,1.31,4.64]];
 for(const [x,t,w,d] of beds)prop(x,t,w,d,F,.51,0x617177);
 // The landing above the car is reached by two parallel flights, not
 // one transverse stair. The outer run starts just under the platform.
 const mid=(F+U)/2;
 cap(-10.2,-6,22.05,24.6,U,steel);
 cap(-10.2,-6,28.2,30.5,mid,steel);
 // There is less than a standing height below the half-landing and
 // upper run. Close the plinth while leaving the approach arch open.
 wall(-10.2,-6,28.2,30.5,F,mid-.2,0x414f59);
 wall(-8.1,-6,24.6,28.2,F,mid,0x414f59);
 steps(-10.2,-8.1,24.6,28.2,F,mid,10);
 steps(-8.1,-6,24.6,28.2,U,mid,10);
 for(const [a,b,h] of [[22.05,24.6,U],[28.2,30.5,mid]]){
   rail(-10.2,a,-10.2,b,h);
   const z=a===22.05?a:b;rail(-10.2,z,-6,z,h);
 }
 rail(-10.2,24.6,-8.1,24.6,U);rail(-6,28.2,-6,30.5,mid);
 for(const z of [22.16,30.39])for(const x of [-10.09,-6.13])
   prop(x,z,.169,.169,F,(z<26?U:mid)-F-.18,metal);
 // A solid abutment surrounds the narrow dogleg, so both entrances
 // really break line of sight. Yellow waist stripes follow these faces.
 const sides=[];
 const bank=(l,r,n,s,h=U-.2)=>{
   wall(l,r,n,s,F,h,0x485860);
   sides.push([l,r,n,s]);
 };
 bank(-5.94,5.94,4.26,5.16);
 bank(-5.94,-1.24,18.3,30.08);
 bank(-5.94,2.06,30.08,36.72);
 bank(-5.94,-1.24,36.72,45.9);
 // The retaining wall steps down with the apron. A full-height box
 // here intersects both return routes at the corridor's east wall.
 bank(2.26,8.96,18.3,24.73);
 bank(2.26,7.21,24.73,26.69);
 bank(5.56,7.21,26.69,32.61);
 bank(5.56,7.21,36.25,37.35);
 bank(5.56,5.94,37.35,40.11);
 bank(7.21,8.96,24.73,32.61,U-.6);
 bank(7.21,8.96,36.25,37.35,U-.6);
 bank(2.26,5.94,40.11,45.9);
 const entries=[18.3,45.9];
 for(const t of entries)beam(-1.24,2.26,t-.13,t+.13,F+2.55,U-.2,0x18202b);
 const cases=[
   [1.57,22,1.19,1.54,1.22],[-.62,29.18,.97,1.38,1.13],
   [4.88,31.22,1.05,1.32,1.07],[4.78,39.39,1.03,1.17,1.22],[9.91,27.38,1.48,3.26,1.49],
   [10.22,21.43,1.36,2.12,.78,0x616d6a],[11.58,21.43,1.36,2.12,1.56,0x55625c]
 ];
 for(const [x,t,w,d,h,c=0x314456] of cases)crate(x,t,w,d,F,h,c);
 // The offset spur climbs through a window onto an intermediate apron.
 // The low service lane at q=14.42 continues below it without a trace lip.
 const sill=F+2.34;
 const house=U+1.33;
 bank(8.96,13.35,18.3,20.37,house);
 bank(13,13.35,20.37,20.57,house);bank(13,13.35,23.68,24.73,house);
 bank(13,13.35,24.73,36.25,sill-.2);
 bank(8.96,13,36.25,37.35,sill-.2);
 wall(8.71,8.96,18.3,24.73,U-.2,house,0x176788);
 beam(8.71,13.35,18.3,24.73,house,house+.26,steel);
 beam(8.96,13.35,24.51,24.73,F+3.58,house,0x175d77);
 beam(13,13.35,20.57,23.68,sill+2.15,house,0x213840);
 // The box lids end far enough before the lintel to allow a reverse drop.
 crate(12.805,22.13,1.09,3.11,F,2.34,0x3f5657);
 cap(13.35,16,20.35,37.35,sill,0xbec4bf);
 cap(6,8.71,18.3,24.73,U,0x929c98);
 cap(6,7.21,24.73,37.35,U,0xaab1ab);
 rail(6,18.3,8.71,18.3,U);rail(13.35,20.35,16,20.35,sill);
 rail(16,20.35,16,37.35,sill);rail(13.35,37.35,16,37.35,sill);
 // These risers start above an occupied floor. Their first tread must
 // never replace the passage floor for someone running underneath.
 const returnFlight=steps(7.21,13.35,24.73,29.31,U,sill,9,'x',false,0xa6aaa7);
 returnFlight.closed=0;returnFlight.story=2;
 const grass=grade(7.21,13.35,29.31,37.35,U,sill,'x',0x719948,[1]);
 grass.story=2;
 rail(6,37.35,7.21,37.35,U);
 // Two bends in the low maintenance causeway between the islands.
 const edges=[[60,53.6],[67,53.6],[78,39.5],[84,39.5],[91,46],[109,46]];
 for(let j=1;j<edges.length;j++){
   const [n,x]=edges[j-1],[s,v]=edges[j];
   plaza([[x-3.5,n],[x+3.5,n],[v+3.5,s],[v-3.5,s]],F,ash);
   for(const i of [-3.5,3.5])rail(x+i,n,v+i,s,F);
 }
 const names=['东区吊桥','发射轨道','桥下通道','中心花园','水平试车 · 北路','发射区 · 断桥','发射区 · 辅桥','吊桥 · 东阶','花园 · 折梯','桥洞 · 检修道'];
 const level=(x,z,y)=>z>=start&&x<7||y> -5.56?2:1;
 function zone(x,z,y){
   if(z>=60&&x>20)return names[6];
   if(z>=22.05&&z<=30.5&&x<=-6&&x>=-10.2)return names[8];
   if(z>=18.3&&z<=45.9&&x>=-1.24&&x<=13.35&&y<sill-.02)return names[9];
   if(level(x,z,y)===2)return names[z< -14?0:z>=start?5:z>=20&&x>6?7:1];
   return names[x< -6?3:x>6?z< -7?7:4:2];
 }
 return {leaves,names,zone,level,points:[['东区吊桥',0,-37,Y],['花园西梯',-9,23.31,F],['发射轨道',0,15,U],
   ['桥下通道',0,15,F],['检修道',.45,25,F],['试车北路',39,-3.24,F],['断桥',0,center,low],['发射辅桥',39.5,82,F]],
   draw:(K,G,D)=>paintRailway(K,G,D,edges,fractures,{profile,booth,vehicles,saddles,screens,beds,sides,entries,sill,house,cases})};
}
