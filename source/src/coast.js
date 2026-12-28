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
   Object.assign(owner,make({slab,plaza,wall,beam,prop,crate,rail,steps,grade}));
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
 const launch=siteFrame(...track.point(0,109),diagonal,-42,88);
 add('westShore','#82d3ed',createWestShore);
 add('westService','#82d3ed',S=>createServiceRoad(S,false));
 add('eastService','#69ddec',S=>createServiceRoad(S,true));
 add('waterfront','#72f0cd',S=>createWaterfront(S,track));
 add('eastShore','#69ddec',S=>createEastShore(S,track));
 add('railway','#ecba5b',createRailway,track);
 add('pier','#5ed7fc',createPortSector,pier);
 add('testStand','#a5e5a8',createTestSector,testing);
 add('launchPad','#ffb850',createLaunchSector,launch);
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
 const cable=harbourLine(launch.point(-46.8,91.75),pier.point(-41,71.5));
 return {sea,base,regions,areas,region,level,zone,cable,track,breakAt:railBreak.center,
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
 const dx=u-x,dz=v-z,dist=Math.hypot(dx,dz),duration=dist/8.2,y=-3.74;
 const height=t=>{
   const q=Math.max(0,Math.min(1,(t-.075)/.81));
   return y-.56*4*q*(1-q);
 };
 return {x,z,u,v,y,dist,duration,height,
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
   points:[['西区检查场',-141,-20,b],['宿舍西门',-127,-79,y],['宿舍西翼',-134,-79,up],['西翼南楼',-131.5,-57.3,up],['西区停车场',-130,-101.5,y],['一号员工通道',-63.5,-53,-10.6],['西大门',-100.5,-22,b],
     ['停机坪',-93,-1,b],['离心西栈桥',-63,-2,b],['码头北路',-77,24,b]],
   draw(K,G,D){paintWestShore(K,G,D,cars,units)}};
}

// The garden and the waterfront face the two openings in the core.
function createWaterfront(S,T){
 const {slab,plaza,rail,prop,crate,grade}=S;
 const b=-7.34,stone=0xa2a79f,trim=0x3a5460,mint=0x46ab9a;
 // Both ends meet the same western edge of the diagonal viaduct.
 const end=T.ox+T.oz-16*Math.SQRT2,south=T.Z(-16,53),landing=end-41;
 slab(-25,24,31,landing,b,stone);
 slab(24,27,31,33,-5,stone);
 rail(24,31,24,33,-5,mint);
 grade(24,28,33,landing,-5,b);
 slab(28,33,33,landing,b,stone);
 plaza([[-25,landing],[41,landing],[end-south,south],[-25,65]],b,0x788387);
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
 rail(-25,65,end-south,south,b,mint);
 prop(-5.2,42.46,7.08,7.08,b,.51,false).rounding=3.54;
 prop(-5.2,42.46,1.84,1.84,b+.51,3.99,false).rounding=.92;
 const lawns=[[-20.6,46.56,3.94,1.46],[-13,33.75,3.14,1.36],[10.18,43.8,1.98,6.72],[-10.23,50,3.29,1.63],[8.75,50,3.73,1.67],
   [-20.06,60,6.3,1.97],[-6.2,63.1,2.32,5.34],[6.3,69.9,2.16,4.04],[23,45.62,8.2,2.24],[27.32,49.3,1.87,5.5],[15,58.84,8.31,1.74]];
 for(const [x,z,w,d] of lawns){
   prop(x,z,w,d,b,.64,0x798a7e);
   prop(x,z,.25,.25,b+.64,3.8,false);
 }
 const vans=[[-15.6,37.81,8.6,2.78],[20.23,51,9.63,2.79],[-.6,59.3,2.79,10.38],[30.36,40.15,2.8,7.96]];
 for(const [x,z,w,d] of vans)prop(x,z,w,d,b,3.26,false).rounding=.22;
 const cars=[[-16.6,55.2],[17.22,36.1],[9,63.28]];
 for(const [x,z] of cars){
   // Both ends fit a planted foot. The doors meet the roof sides, so the
   // body doesn't need to move through the lower sill to grab the roof.
   prop(x,z,4.42,1.94,b,1.075,false).rounding=.21;
   prop(x-.155,z,2.42,1.94,b+1.075,.53,false).rounding=.13;
 }
 for(const [x,z,w,d,h] of [[-12,57.32,2.1,2.24,1.14],[-8.4,55,3.3,2.78,1.42],[19,40.9,2.1,2.7,1.31],
    [6.6,36,2.7,2.2,1.28],[4.3,68.1,1.86,1.92,1.74],[18.94,58.24,2.16,2.7,1.44],[42.95,35.21,1.58,1.6,1.32]])
   crate(x,z,w,d,b,h,0x607280);
 const names=['中心花园','码头 · 东桥','离心 · 南坡','黑室 · 花园路','离心 · 装卸坪'];
 return {names,zone(x,z){return names[x<=-24&&z<=41?(x< -44?2:4):x< -25?1:x>25?3:0]},
   points:[['中心花园',1,42,b],['离心南坡',-46,35,-6.74],['离心装卸坪',-35,36.6,b],['码头东桥',-28,42,b],['花园东路',28,45.1,b]],
   draw:(K,G,D)=>paintWaterfront(K,G,D,lawns,vans,cars)};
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
 // A sweeping western exit for the bridge and two separate terminal
 // decks on the south bank. A flight connects the high and low roads.
 const [l,n]=T.point(-4.9,-61),[r,s]=T.point(4.9,-61);
 const bend=[[l,n],[97,3.25],[101.2,5.4],[107,10],[107,19.75],[r,s]];
 plaza(bend,U,deck,2);
 plaza([[r,s],[107,19.75],[107,22]],U,deck,2);
 rail(101.2,5.4,107,10,U);
 rail(r,s,107,22,U);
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
const railBreak={start:64,down:73,center:75,up:77,end:90};
function createRailway(S){
 const {slab,plaza,wall,crate,prop,beam,rail,steps,grade}=S;
 const F=-7.34,U=-3.74,Y=-4.4,metal=0x455564,ash=0x6c7e86,steel=0x9caab0,orange=0xefaa32;
 const cap=(a,b,n,s,y)=>slab(a,b,n,s,y,metal,2);
 // The fixed landing widens on both sides of the curved road. Keep the
 // original grade exactly between -47 and -31, inside the narrower span.
 const landing=[[4.9,-61],[6.42,-58.65],[6.42,-54.35],[4.9,-52.5]];
 const span=brokenTrackHalfWidth,low=U-1.68,booth=-19.23;
 const {start,down,center,up,end}=railBreak;
 const towers=[[-47.65,Y,1],[-26.85,U,-1]];
 const profile=[[-61,-52.5,Y,Y,4.9],[-52.5,-47,Y,Y,4.9],[-47,-31,Y,U,4.9],
   [-31,-22,U,U,4.9],[-22,start,U,U,6],[start,down,U,low,span],[down,up,low,low,span],
   [up,end,low,U,span],[end,109,U,U,6]];
 plaza([...landing,...landing.slice().reverse().map(([q,t])=>[-q,t])],Y,metal,2);
 for(const [n,s,a,b,w] of profile.slice(1)){
   if(a===b)cap(-w,w,n,s,a);
   else grade(-w,w,n,s,a,b,'z',0x566877,w!==span).story=2;
 }
 for(const i of [-1,1])rail(i*5.94,end,i*5.94,109,U);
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
 for(const i of [-1,1]){
   const x=i*4.84,u=i*5.94;
   for(let j=1;j<landing.length;j++){
     const [a,n]=landing[j-1],[b,s]=landing[j];
     rail(i*(a-.06),n,i*(b-.06),s,Y);
   }
   rail(x,-52.5,x,-47,Y);rail(x,-31,x,-22,U);
   rail(x,-22,u,-22,U);
   for(const [a,b] of i<0?[[-22,7],[11,start]]:[[-22,-12],[-8,53],[58,start]])rail(u,a,u,b,U);
   for(const [z,h] of towers)prop(i*4.5,z,.65,.95,h,2.2,orange);
 }
 // A small bridge watch station, a service lorry and pressure clamps.
 for(const [x,z,w,d,h] of [[3.86,-42.7,1.36,1.25,1.19],[-3.91,-19.45,2.08,2.4,1.2],
    [-4.21,-.15,2.34,4.44,1.3],[4.21,10.25,2.63,4.48,1.24],[-4.58,34,1.9,2.4,1.8],
    [4.46,41.6,2.47,2.44,1.08],[-4.8,58.23,1.7,4.42,1.13],[3.88,93.1,2.32,2.17,1.64]]){
   crate(x,z,w,d,z<-31?Y+.66*(z+47)/16:U,h,z<0?0x577a8b:0x596471);
 }
 wall(3.16,5.7,booth-1.97,booth+1.96,U,U+3.12,0x247a9b);
 beam(3.01,5.85,booth-2.12,booth+2.11,U+3.12,U+3.38,steel);
 prop(-4.31,24.63,2.37,7.13,U,3.06,false);
 for(const t of [17.5,45,61.08])for(const i of [-1,1]){
   prop(i*4.57,t,1.03,1.6,U,2.61,false);
 }
 for(const [n,s] of [[-15,-3],[12,21],[29,37],[46,55]]){
   wall(-6,-5.78,n,s,U,U+2.1,0xa6b3ba);
   beam(-5.77,-5.74,n,s,U+1.28,U+1.53,0xe67832);
 }
 // Plaza below the deck with a through tunnel and a service alcove.
 slab(-16,14,-15.5,53,F,ash);
 plaza([[-16,-15.5],[-11.5,-20],[14,-20],[14,-15.5]],F,ash);
 slab(-9,14,53,60,F,ash);
 // Join the northern and western workshop thresholds edge-to-edge.
 slab(14,72.1,-7,-1.7,F,ash);
 slab(14,16.1,-1.7,60,F,ash);
 plaza([[14,-20],[25,-20],[50,-7],[14,-7]],F,ash);
 for(const [a,b] of [[-6,25]])rail(a,-20,b,-20,F);
 rail(25,-20,50,-7,F);rail(50,-7,72.1,-7,F);rail(72.1,-7,72.1,-1.7,F);
 rail(-16,53,-9,53,F);rail(-9,53,-9,60,F);rail(-9,60,16.1,60,F);
 rail(16.1,51.3,16.1,60,F);
 // Keep the space below the moving deck fully playable.
 for(const i of [-1,1])for(const z of [-17,-3,6,14,24,39,50,58.8]){
   if(i>0&&z===50)continue;
   prop(i*4.62,z,1.14,1.17,F,U-F-.21,steel);
 }
 for(const [x,n,s] of [[-5.38,-3,5],[-5.38,11.5,19],[-5.38,25.5,30],[-5.38,37.5,44],
     [5.38,-5,10],[5.38,20,31],[5.38,37.5,48],[-.53,10,16],[-.53,27.4,35.5]]){
   wall(x-.28,x+.28,n,s,F,U-.23,0x486670);
   for(const dir of [-1,1])beam(x+dir*.29-.014,x+dir*.29+.014,n,s,F+.85,F+1.22,0xe2aa3c);
 }
 wall(-5.1,5.1,43.95,44.32,F,U-.2,0x283e49);
 for(const [x,z,w,d,h] of [[-9.1,1.73,3.48,1.86,1.36],[-12.1,18,2.1,2.65,1.25],[-3.12,15.03,1.95,2.1,1.36],
     [3.72,25.7,1.49,1.55,1.48],[-2.75,36.4,2.63,1.7,1.42],[1.84,41.47,2.58,1.69,1.19],
     [11.22,11,1.72,2.33,1.41],[-12.18,45.4,2.24,2.23,1.46],[18,-6.8,3.06,2.43,1.62],
     [24,-6,2.27,2.54,2.23],[34,-5.31,3.06,2.9,1.3],[57,-5.56,2.67,2.23,1.73]])crate(x,z,w,d,F,h,0x465865);
 steps(-13,-6,7,11,F,U,20,'x');
 steps(6,13,-12,-8,U,F,20,'x');
 const bank=grade(6,10.5,40,53,F,U,'z',0x74975b);
 bank.story=2;bank.closed=true;bank.closedTo=F+2.4;
 const back=40+13*2.4/(U-F);
 wall(6,10.5,back-.51,back,F,F+2.06,0x455769);
 cap(6,10.5,53,58,U);
 rail(10.5,53,10.5,58,U);rail(6,58,10.5,58,U);
 // Two bends in the low maintenance causeway between the islands.
 const edges=[[60,53.6],[67,53.6],[78,39.5],[84,39.5],[91,46],[109,46]];
 for(let j=1;j<edges.length;j++){
   const [n,x]=edges[j-1],[s,v]=edges[j];
   plaza([[x-3.5,n],[x+3.5,n],[v+3.5,s],[v-3.5,s]],F,ash);
   for(const i of [-3.5,3.5])rail(x+i,n,v+i,s,F);
 }
 const names=['东区吊桥','发射轨道','桥下通道','中心花园','水平试车 · 北路','发射区 · 断桥','发射区 · 辅桥','吊桥 · 东阶'];
 const level=(x,z,y)=>y>(z>start-1?-6:-5.56)?2:1;
 function zone(x,z,y){
   if(z>=60&&x>20)return names[6];
   if(level(x,z,y)===2)return names[z< -15?0:z>start?5:1];
   return names[x< -6?3:x>6?z< -7?7:4:2];
 }
 return {names,zone,level,points:[['东区吊桥',0,-37,-3.99],['花园西梯',-14,9,F],['发射轨道',0,15,U],
   ['桥下通道',0,22,F],['试车北路',39,-3.24,F],['断桥',0,center,U-1.68],['发射辅桥',39.5,82,F]],
   draw:(K,G,D)=>paintRailway(K,G,D,edges,fractures,{profile,towers,landing,booth})};
}
