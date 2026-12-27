'use strict';
// All distances are in metres. The world renderer, tactical map, ray casts,
// patrol survey and multiplayer validator consume the same floor records.
function createCoast(zones,{begin,solid,surface,stairs}){
 begin('coast');
 const regions=[],areas=new Map(),floorIndex=[],ids=new Map();
 const sea=-10.95,base=-7.34;
 function add(id,tone,make){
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
     const r=solid('prop',Math.min(x,u)-.043,Math.max(x,u)+.043,Math.min(z,v)-.043,Math.max(z,v)+.043,b,b+1.06,'rail',false);
     r.rail=true;
     return save('rail',r,c);
   }
   function incline(l,r,n,s,a,b,count,axis,sides,c){
     const step=count>0,along=axis==='z',dx=along?0:r-l,dz=along?s-n:0;
     const f=surface(l,r,n,s,a,step?'coastStep':'grade',b-a,axis,false);
     f.count=count;f.sides=sides;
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
           solid('wall',x,x2,z,z2,Math.min(a,b),lip,'stairFoot',false).area=id;
         }
       }
       if(sides)for(const sign of [-1,1]){
         const u=sign<0?l:r,v=sign<0?n:s,y=a+(b-a)*(i+.5)/cuts;
         const q=solid('prop',along?u-.042:x,along?u+.042:x2,along?z:v-.042,along?z2:v+.042,
           skirt?Math.min(a,b):y-.19,y+1.06,'banister',false);
         q.rail=true;q.area=id;
       }
     }
     return save('incline',f,c);
   }
   const steps=(l,r,n,s,a,b,count,axis='z',sides=true,c=0x647485)=>incline(l,r,n,s,a,b,count,axis,sides,c);
   const grade=(l,r,n,s,a,b,axis='z',c=0x677987)=>incline(l,r,n,s,a,b,0,axis,true,c);
   Object.assign(owner,make({slab,wall,beam,prop,crate,rail,steps,grade}));
   for(const name of owner.names){
     if(ids.has(name))continue;
     ids.set(name,zones.length);zones.push({name,tone});
   }
   regions.push(owner);areas.set(id,owner);
 }
 add('westShore','#82d3ed',createWestShore);
 add('waterfront','#72f0cd',createWaterfront);
 add('eastShore','#69ddec',createEastShore);
 add('pier','#5ed7fc',createPortSector);
 add('testStand','#a5e5a8',createTestSector);
 add('launchPad','#ffb850',createLaunchSector);
 const at=indexFootprints(floorIndex,.0001);
 function region(x,z){
   for(const f of at(x,z))if(x>=f.l-1e-6&&x<=f.r+1e-6&&z>=f.n-1e-6&&z<=f.s+1e-6)return areas.get(f.area);
 }
 const level=(x,z,y)=>region(x,z)?.level?.(x,z,y)||1;
 function zone(x,z,y){
   const a=region(x,z);
   return ids.get(a.zone(x,z,y))??ids.get(a.names[0]);
 }
 return {sea,base,regions,areas,region,level,zone,
   points:regions.flatMap(a=>a.points),paths:regions.flatMap(a=>a.paths),
   bounds:{left:-104,right:112,top:-128,bottom:146}};
}

// The west checkpoint runs from the dormitory to the harbour. The H2
// entrance is lower than both ends of this road, so its spur slopes east.
function createWestShore(S){
 const {slab,wall,beam,prop,crate,rail,grade}=S;
 const y=-8,b=-7.34,grey=0x657680,ink=0x364754,teal=0x087d8e,pale=0xb9c6c7;
 slab(-82,-55,-102,-96,y,grey);
 slab(-82,-72,-96,-86,y,grey);
 slab(-98,-72,-86,-44,y,grey);
 slab(-72,-65,-56,-50,y,grey);
 grade(-65,-53,-56,-50,y,-10.6,'x');
 grade(-82,-72,-44,-35,y,b);
 slab(-82,-72,-35,30,b,grey);
 slab(-72,-54,-3.7,-.3,b,grey);
 slab(-104,-82,-13,11,b,grey);
 for(const [x,n,s] of [[-82,-102,-86],[-98,-86,-44],[-82,-35,-13],[-104,-13,11],[-82,11,30],
     [-72,-96,-56],[-72,-50,-44],[-72,-35,-3.7],[-72,-.3,30]])rail(x,n,x,s,n<=-44?y:b,teal);
 for(const [z,l,r] of [[-102,-82,-55],[-96,-72,-55],[-86,-98,-82],[-44,-98,-82],[-56,-72,-65],[-50,-72,-65],
     [-13,-104,-82],[11,-104,-82],[-3.7,-72,-54],[-.3,-72,-54]])rail(l,z,r,z,z<=-44?y:b,teal);
 // Open on three sides. A short rear aisle between the parked vans
 // provides a second approach to the checkpoint.
 for(const z of [-82,-58]){
   for(const x of [-95.6,-84.2])prop(x,z,.34,.34,y,3.55,ink);
 }
 beam(-96.35,-83.4,-82.75,-57.25,y+3.55,y+3.88,0xc1cecf);
 const cars=[[-91.65,-78.6,0xda812e],[-91.65,-74.8,0x427793],[-91.65,-63,0xc2c9c3],
   [-86.55,-66.8,0x197875],[-90.35,-49.52,0x587ba0]];
 for(const [x,z] of cars){
   prop(x,z,4.78,2.08,y,1.06,false).rounding=.24;
   prop(x-.19,z,3.35,1.99,y+1.06,1.04,false).rounding=.17;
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
 // Paired lanes under the arch of West Gate.
 for(const x of [-81.4,-72.6])prop(x,-30.6,.71,1.16,b,5.31,ink);
 beam(-82,-72,-31.41,-29.79,b+4.15,b+5.38,teal);
 for(const [x,z,w,d,h] of [[-79.82,-91,2,2,1.26],[-74.8,-81,2.52,3.34,1.1],[-80,-70.23,2.37,2.35,1.74],
     [-74.37,-59.91,2.69,2,1.28],[-90.3,-54.67,2.77,2.48,1.07],[-74.13,-47,2.17,2.16,1.86],[-80.05,-20.77,2.27,3.15,1.09],
     [-74.23,-9.2,2.42,2.36,1.64],[-86.2,-10.53,2.7,2.16,1.3],[-100.83,8.08,3.72,2.88,1.11],
     [-79.94,7.95,2.17,2.8,1.39],[-74.63,18.4,2.49,3.8,1.19],[-79.57,25.82,2.32,2,1.17]])crate(x,z,w,d,z<=-44?y:b,h,z< -40?0x58798e:0x2d7f89);
 for(const z of [-17.8,16.7])prop(-81.36,z,.23,.23,b,6,ink);
 const names=['西区 · 停车场','西大门','一号员工通道','西区 · 停机坪','离心 · 西栈桥','码头 · 北路','宿舍 · 西门'];
 return {names,zone(x,z){return names[z< -86?6:x> -72?z< -35?2:4:z< -44?0:x< -82?3:z>11?5:1]},
   points:[['宿舍西门',-60,-99,y],['西区停车场',-88,-70,y],['一号员工通道',-70,-53,y],['西大门',-77,-30.6,b],
     ['停机坪',-93,-1,b],['离心西栈桥',-63,-2,b],['码头北路',-77,24,b]],
   draw(K,G,D){paintWestShore(K,G,D,cars)}};
}

// The garden fronts the actual H3/H4 court. It has a bridge across the
// water on each side and a level crossing to the launch apron.
function createWaterfront(S){
 const {slab,rail,prop,crate,beam}=S;
 const b=-7.34,deck=0x65747b,stone=0xb7b8ac,trim=0x3a5460,mint=0x46ab9a;
 slab(-23,12,31,48,b,stone);
 slab(-13,12,48,52,b,stone);
 slab(-38,-23,37,45,b,deck);
 slab(-7,7,52,88,b,deck);
 slab(7,30,55,63,b,deck);
 slab(-46,-38,76,88,b,deck);
 slab(14,30,92,99,b,deck);
 for(const [x,n,s] of [[-23,31,37],[-23,45,48],[-13,48,52],[12,31,52],[-7,52,88],[7,52,55],[7,63,88],[-46,76,88],[-38,76,88]])
   rail(x,n,x,s,b,mint);
 for(const [z,l,r] of [[37,-38,-23],[45,-38,-23],[48,-23,-13],[52,-13,-7],[52,7,12],[55,7,30],[63,7,30],[92,14,30],[99,14,30]])
   rail(l,z,r,z,b,mint);
 // The circular fountain and low planting beds leave a 4 m path
 // between the observation post and the west side of the pool.
 prop(-5.2,42.46,7.08,7.08,b,.51,false).rounding=3.54;
 prop(-5.2,42.46,1.84,1.84,b+.51,3.99,false).rounding=.92;
 for(const [x,z,w,d] of [[-20.6,46.56,3.94,1.46],[-13,33.75,3.14,1.36],[10.18,43.8,1.98,6.72],[-10.23,50,3.29,1.63],[8.75,50,3.73,1.67]]){
   prop(x,z,w,d,b,.64,0x798a7e);
   prop(x,z,.25,.25,b+.64,3.8,false);
 }
 // The same gateway silhouettes are visible from either bank.
 for(const z of [54.32,85.43]){
   for(const x of [-6.41,6.41])prop(x,z,.63,1.28,b,6.38,trim);
   beam(-6.77,6.77,z-.58,z+.58,b+5.55,b+6.35,trim);
 }
 for(const [x,z,w,d,h] of [[-4.75,60.88,2.73,2.15,1.23],[3.67,70.52,2.86,3.24,1.71],[-4.2,79.32,3.34,2.1,1.07],[18.89,56.82,2.73,1.99,1.36],
    [-31.34,43.48,2.69,1.64,1.3],[-44.51,82.33,1.77,2.15,1.02],[22.13,97.54,3.26,1.74,1.31]])
   crate(x,z,w,d,b,h,z>60?0xaa7145:0x458490);
 const names=['中心花园','码头 · 东桥','飞升桥','试车场 · 西桥','发射区 · 西桥','发射区 · 东桥'];
 return {names,zone(x,z){return names[z>=92?5:z>=76&&x< -30?4:x< -23?1:z<52?0:x>7?3:2]},
   points:[['中心花园',1,42,b],['飞升桥',0,70,b],['码头东桥',-28,41,b],['试车场西桥',22,59,b],
     ['发射区西桥',-42,82,b],['发射区东桥',23,95.5,b]],draw:(K,G,D)=>paintWaterfront(K,G,D)};
}

// The freight ramp connects Black's forecourt to the tank road. It meets
// the test apron at the same grade as the footbridge from the garden.
function createEastShore(S){
 const {slab,grade,rail,crate,prop,beam}=S;
 const b=-7.34,y=-8,deck=0x707f86,trim=0x42525c;
 slab(76,86,9,14,y,deck);
 grade(76,86,14,21,y,b);
 slab(76,86,21,50,b,deck);
 grade(68,76,22,27,-5,b,'x');
 grade(38,46,29,41,-5,b);
 slab(38,46,41,50,b,deck);
 for(const [x,n,s] of [[76,9,14],[86,9,14],[76,21,22],[76,27,50],[86,21,50],[38,41,50],[46,41,50]])
   rail(x,n,x,s,n===9?y:b,0xf5b445);
 for(const x of [76.42,85.58])prop(x,11.33,.44,.47,y,4.83,trim);
 beam(76,86,10.96,11.7,y+4,y+4.93,trim);
 // Signs on the south and east headers remain readable over the parked truck.
 beam(37.57,46.43,28.83,29.18,-.61,.69,trim);
 for(const x of [37.73,46.27])beam(x-.12,x+.12,28.88,29.13,-2.45,-.61,trim);
 beam(67.83,68.17,21.87,27.13,-.56,.66,trim);
 for(const [x,z,w,d,h] of [[78.11,33.34,2.59,2.72,1.36],[83.84,43.7,2.65,2.3,1.72],[39.73,44.42,2.3,2.12,1.27]])
   crate(x,z,w,d,b,h,0x667984);
 const names=['罐装区 · 南桥','黑室 · 东桥','黑室 · 试车桥','试车场 · 北路'];
 return {names,zone(x,z){return names[x<48?2:x<76?1:z<28?0:3]},
   points:[['罐装区南桥',81,11,y],['黑室东桥',72,24.5,-6.17],['黑室试车桥',42,47,b],['试车场北路',81,39,b]],
   draw:(K,G,D)=>paintEastShore(K,G,D)};
}
