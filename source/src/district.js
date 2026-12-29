'use strict';
// World layout follows the north bank, from the dorms to the factory gates.
// Each support and collision plane shares coordinates with its visible mesh.
function createNorthDistrict(zones,{begin,solid,surface,flight,roadY,shore,solids,floors}){
 const first=zones.length;
 for(const [name,tone] of [
   ['中控桥','#ffb65b'],['中控桥 · 跨河滑索','#70d2df'],['中控 · 门厅','#ffcb71'],
   ['宿舍楼 · 庭院','#f2bc86'],['宿舍楼 · 一楼','#ffd3aa'],['宿舍楼 · 二楼','#ffbe8d'],
   ['宿舍沙地','#e4c589'],['牢区沙地','#e4c589'],['二员 · 员工通道','#88dedc'],
   ['二员 · 检查站','#8ce4d8'],['宿舍滨岸','#f2bc86'],['中控 · 二楼','#e69e80'],['二员 · 黄管','#fbd167'],['中控桥 · 上层','#ffc877'],['中控 · 滑索','#ffda78'],
   ['工业区 · 货运道','#ffd384'],['工业区 · 打印室','#ffd384'],['打印室 · 二楼','#ffe398'],
   ['工业区 · 吊装室','#ffbe6b'],['工业区 · 组装室','#ffbe6b'],['组装室 · 二楼','#ffda89'],
   ['工业区 · 装卸场','#ecbc77'],['罐装区 · 南场','#95dedf'],['罐装区 · 检修桥','#7aeeec'],
   ['工业区 · 东桥','#9adce4'],['东区吊桥 · 北引桥','#f5c45a'],['工业区 · 进场闸','#9fcd80']
 ])zones.push({name,tone});
 const firstStaff=zones.push({name:'一员 · 员工通道',tone:'#e4c589'})-1;
 const underStaff=zones.push({name:'二员 · 临水通道',tone:'#88dedc'})-1;
 const floor=-8,upper=-4.4,low=-10.6,high=-5.4;
 const staffEast=-41;
 // Upper bridge, two compact boarding terraces and open water between.
 const spanEnd=-51.8,spanHalf=2.75,spanStart=-83.8;
 const landing=-9.25,bankWidth=2.1;
 const docks=[
   {bank:-60,step:-62.8,edge:-65.6,half:9,dir:-1},
   {bank:-82,step:-79.2,edge:-76.4,half:6.5,dir:1}
 ];
 for(const d of docks)d.stop=(d.step+d.edge)/2;
 const onForedeck=(x,z)=>Math.abs(x)<=spanHalf&&z>=-56.5&&z<=spanEnd;
 // Bound the district by the actual waterfront. In particular the new
 // western car park and the industrial approach can own the adjacent cells.
 function inNorth(x,z){
   if(x< -125||x>=82||z< -132)return false;
   if(x< -83)return z>=-106&&z<=-62||x>=-103&&x<=-90&&z> -62&&z<=-46;
   if(z>=-60)return onForedeck(x,z)||!!shore&&z===-60&&x>=-66&&x<=-61;
   if(z<=-82)return z>=(x< -24?-129:x<53?-132:-117);
   if(x< -21)return z<=-74&&x<=staffEast||x>=-67&&x<=-61&&z<=-68||
       z>=-68&&x>=-67&&x<=-27;
   if(x<=22)return true;
   return x>=46.5&&x<=52.5||x>=54&&x<=80&&z<=-72;
 }
 function southSpan(x,z){return onForedeck(x,z)||z>=-60&&z<=-56.42&&Math.abs(x)<11.32}
 // The two gatehouses now open onto a transfer court. The filling yard
 // sits one road-width farther south than the three production halls.
 const factory=siteFrame(37,11),tanks=siteFrame(37,23);
 const bridgeDeck=[[55,89,-55.5,-49.5],[83,89,-49.5,-44.5],[83,92,-44.5,-38.5]];
 const approach=[],shoulders=[],northLimit=-150,eastLimit=163;
 // Flatten a common landing at the west hoist stairs. The verge rails,
 // support planes and deck drawing all use this same longitudinal section.
 const transfer=[[55,roadY(55)],[58.45,-6.7],[61.4,-6.7],[64,floor]];
 function onApproach(x,z){
   return x>=88&&x<107&&z>=-38.5&&z<=5.4&&approach.some(f=>onSurface(f,x,z));
 }
 function inWorks(x,z){
   if(x<=55||x>eastLimit||z<northLimit||z>32)return false;
   if(z< -117)return x>=93&&(x<=118||x<=157&&z>=-138);
   if(z<=-71)return x>=82&&x<=157;
   if(z<=-44.5&&x>=92&&x<=157)return true;
   if(x<92){
     for(const [l,r,n,s] of bridgeDeck)if(x>=l&&x<=r&&z>=n&&z<=s)return true;
   }
   if(z>=-44.5&&z<=-38.5&&x>=92&&x<=157)return true;
   if(onApproach(x,z))return true;
   if(z< -38.5)return false;
   if(z<=-38)return x>=101&&x<=157;
   if(z<=-23)return x>=101&&(x>=107||z<=-35);
   return x>=107&&x<=149;
 }
 function multilevel(x,z){
   if(x>=82){
     if(onApproach(x,z))return z>=-23;
     x-=factory.ox;
     if(z>=-23){
       z-=tanks.oz;
       return x>=80.5&&x<=100.9&&z>=-42.6&&z<=4.3||
              x>=70&&x<=80.6&&z>=-43&&z<=9;
     }
     z-=factory.oz;
     return x>=79&&x<=109.5&&z>=-110&&z<=-85||
            x>=95.5&&x<=109.5&&z>=-77&&z<=-57;
   }
   return x>=-122.1&&x<=-92.9&&z>=-92.1&&z<=-65.9||
          x>=-125&&x<=-122&&z>=-80.65&&z<=-77.35||
          x>=-101.1&&x<=-90&&z>=-66&&z<=-49.9||
          x>=54&&x<=80&&z>=-102&&z<=-72||
          Math.abs(x)<=24.11&&z>=-132&&z<=-98.7||
          onForedeck(x,z)||Math.abs(x)<=11.33&&z> -98.7&&z< -56.4;
 }
 function level(x,z,y){
   if(!multilevel(x,z))return 1;
   if(x>=82){
     if(onApproach(x,z))return y>=-6.2?2:1;
     x-=factory.ox;z-=z>=-23?tanks.oz:factory.oz;
     const incline=z< -82?x>=95.8&&x<=98.2:z< -46?x<=98.3:x<=79.8||z<=-34.8||z>=-3.5;
     return y>=(incline?-6.2:upper-.13)?2:1;
   }
   if(x< -83){
     const stair=x>=-106.2&&x< -103.4||x>=-92.65&&x<=-90.35&&z>=-62.6&&z<=-56.25;
     return y>=(stair?-6.2:upper-.13)?2:1;
   }
   if(x>=54)return 1;
   const u=Math.abs(x);
   if(z<=-98.7)return y>=-6.21?2:1;
   if(u<=2.81&&z>=-100.25)return y>=upper-.16?2:1;
   if(u<=11.3&&(z>=-87&&z<=-83.8||southSpan(x,z)))return y>=(upper+(z< -60?floor:roadY(x)))*.5?2:1;
   return 1;
 }
 function zone(x,z,y){
   if(inWorks(x,z)){
     const story=level(x,z,y);
     if(onApproach(x,z))return first+25;
     if(x>=92&&x<=102.5&&z>=-69&&z<=-44.5)return first+18;
     if(x<=92)return first+(z<=-71?26:24);
     if(x>149)return first+(z>=-38?21:15);
     x-=factory.ox;z-=z>=-23?tanks.oz:factory.oz;
     if(x<64&&z> -82)return first+24;
     if(x<=79.8&&z>=-34&&(z< -14||y>=upper-.18))return first+25;
     if(x<69.55&&z>=-100.25&&z<=-82)return first+26;
     if(z>=-46)return first+(story===2?23:22);
     if(z>=-80&&z<=-54&&x>=65.5&&x<=109.5)return first+(x<84?18:story===2?20:19);
     if(z>=-110&&z<=-85&&x>=79&&x<=109.5)return first+(story===2?17:16);
     return first+(z< -110||z> -54?21:15);
   }
   if(x< -83){
     const central=x>=-122&&x<=-110&&(z>=-92&&z<=-82||z>=-76&&z<=-66);
     const east=x>=-101&&x<=-93&&(z>=-90&&z<=-82||z>=-76&&z<=-66||z>=-60&&z<=-50);
     return first+(level(x,z,y)===2?5:central||east?4:3);
   }
   if(x< -21&&z> -82)return z>=-68?first+10:firstStaff;
   if(x>=54&&y<floor-.3)return underStaff;
   if(x>=46.5&&x<=52.5&&z>=-84.14)return first+12;
   if(x>=31.45&&x<=55.85&&z>=-94.1)return first+8;
   if(z> -82&&x>53)return first+8;
   if(level(x,z,y)===2)return first+(z< -98.7?11:z< -89.8?14:13);
   if(z> -82)return first+(y< -8.6||Math.abs(x)>3.68?1:0);
   if(z< -99&&Math.abs(x)<=24)return first+2;
   if(x< -24)return z> -96?firstStaff:first+6;
   if(x< -11)return first+6;
   if(x<=11)return first;
   return first+(x<53?7:z< -94?9:8);
 }
 begin('north');
 const art=[],grades=[],flights=[];
 let part='span';
 function block(kind,l,r,n,s,b,h,style){
   const q=solid(kind,l,r,n,s,b,h,style,false);
   q.part=part;art.push(q);return q;
 }
 function slab(l,r,n,s,y,style,visible=true){
   const f=surface(l,r,n,s,y,style,0,'z',false);
   if(visible)art.push({part,kind:'deck',style,x:f.x,z:f.z,w:f.w,d:f.d,base:y-.2,h:y});
   return f;
 }
 const wall=(l,r,n,s,b,h,c='wall')=>block('wall',l,r,n,s,b,h,c);
 const X=(z,l,r,b,h,c)=>wall(l,r,z-.1,z+.1,b,h,c);
 const Z=(x,n,s,b,h,c)=>wall(x-.1,x+.1,n,s,b,h,c);
 const lintel=(l,r,n,s,b,h,c)=>block('beam',l,r,n,s,b,h,c);
 // Use the cushion for the first step. The narrow back still supports
 // a foot and blocks gunfire at the full height of the sofa.
 function sofa(x,z,w,d,b,h,side=-1,draw=true){
   const seat=solid('prop',x-w/2,x+w/2,z-d/2,z+d/2,b,b+.53,'seat',false);
   seat.caseTop=true;
   const edge=z+side*d*.39;
   const back=solid('prop',seat.x1,seat.x2,edge-.105,edge+.105,seat.h,b+h,'seatBack',false);
   back.stand=back.stepOnly=true;
   if(draw)art.push({...seat,h:back.h,part,side});
   return seat;
 }
 // Both ends of a parked vehicle are low enough for a pull-up. Match
 // the real hood and cabin separately, retaining a clear step to the roof.
 function parking(x,z,shuttle=false){
   const w=shuttle?2.06:2.02,d=shuttle?4.52:4.66,style=shuttle?'shuttle':'parked';
   const hood=shuttle?1.02:.98,top=shuttle?1.56:1.52;
   const body=solid('prop',x-w/2,x+w/2,z-d/2,z+d/2,floor,floor+hood,style,false);
   const roof=solid('prop',body.x1,body.x2,body.z1+.9,z+1.2,body.h,floor+top,'carRoof',false);
   body.caseTop=roof.caseTop=true;
   if(!shuttle)art.push({...body,part,h:roof.h,cabin:roof});
 }
 function item(x,z,w,d,b,h,c='crate'){
   if(c==='seat'&&(part==='dorm'||part==='hub'))return sofa(x,z,w,d,b,h);
   const q=block('prop',x-w/2,x+w/2,z-d/2,z+d/2,b,b+h,c);
   if(['bed','bench','desk','bales','trunk','rock','rim','seat','cart','hub'].includes(c))q.caseTop=true;
   if(part==='hub'&&['dispatch','counter','planter'].includes(c))q.caseTop=true;
   if(c==='rim'&&part!=='dorm'&&part!=='span'&&!(part==='westLink'&&x< -35&&z< -65)){
     const stem=solid('prop',x-.18,x+.18,z-.18,z+.18,q.h,q.h+4.3,'tree',false);
     stem.rounding=.18;
   }
   return q;
 }
 const rail=(l,r,n,s,b,c='guard')=>Object.assign(block('prop',l,r,n,s,b,b+1.07,c),{rail:true});
 const pack=(x,z,w,d,h=1.13,b=floor)=>item(x,z,w,d,b,h);
 function rise(l,r,n,s,a,b){
   const f=surface(l,r,n,s,a,'grade',b-a,'z',false);
   grades.push({...f,part});
   // Match the ray mesh of the existing forecourt slope.
   const dz=(s-n)/24;
   for(let i=0;i<24;i++){
     const y=a+(b-a)*(i+.5)/24;
     solid('deck',l,r,n+dz*i,n+dz*(i+1),y-.24,y,'grade',false);
   }
 }
 function steps(l,r,n,s,a,b,count,railHalf=.045){
   flight(l,r,n,s,a,b,count,'z','northStep',false);
   flights.push({part,l,r,n,s,a,b,count});
   // A solid skirt on each rise prevents movement into the closed stringer.
   // On top, the shared continuous floor takes priority over the risers.
   const dz=(s-n)/count;
   for(let i=0;i<count;i++){
     const h=a+(b-a)*(i+.5)/count;
     for(const x of [l,r]){
       const rail=solid('prop',x-railHalf,x+railHalf,n+i*dz,n+(i+1)*dz,Math.min(a,b),h+1.04,'banister',false);
       rail.rail=true;
     }
   }
 }
 // Local room plans include hand-placed fixtures. Translate every operation
 // once, before objects enter the shared ray, floor and collision indices.
 const parcels={hut:siteFrame(-9,0),staff:siteFrame(18,0),dorm:siteFrame(-70,20)};
 function parcel({ox:dx,oz:dz}){
   const rect=(fn,k=0)=>(...a)=>{
     a[k]+=dx;a[k+1]+=dx;a[k+2]+=dz;a[k+3]+=dz;
     return fn(...a);
   };
   const anchor=fn=>(x,z,...a)=>fn(x+dx,z+dz,...a);
   return {solid:rect(solid,1),block:rect(block,1),slab:rect(slab),steps:rect(steps),
     wall:rect(wall),rail:rect(rail),lintel:rect(lintel),item:anchor(item),pack:anchor(pack),
     sofa:anchor(sofa),parking:anchor(parking),
     X:(z,l,r,...a)=>X(z+dz,l+dx,r+dx,...a),Z:(x,n,s,...a)=>Z(x+dx,n+dz,s+dz,...a)};
 }
 // The upper passenger bridge has transverse stairs at both landings.
 // Real sloping support and solid riser skirts share the same dimensions.
 function northBridgeFlight(sign,edgeX,z1,z2,lowEnd,count,paint){
   const a=2.75*sign,b=edgeX*sign,t=(b-a)/count;
   const stairs=flight(Math.min(a,b),Math.max(a,b),z1,z2,sign<0?lowEnd:upper,sign<0?upper:lowEnd,count,'x','northStep',false);
   // On the plaza the continuous road also runs below the solid risers.
   // Only the treads are playable inside the footprint.
   if(z1> -60){stairs.closed=true;stairs.closedTo=upper}
   const floorAt=x=>z1> -60?roadY(x):floor;
   for(let i=0;i<count;i++){
     const x=a+t*(i+.5),h=upper+(lowEnd-upper)*(i+.5)/count;
     for(const z of [z1,z2]){
       const q=solid('prop',x-Math.abs(t)/2,x+Math.abs(t)/2,z-.047,z+.047,floorAt(x)-.18,h+1.03,'banister',false);
       q.rail=true;
     }
   }
   solid('wall',a-.03,a+.03,z1,z2,floorAt(a)-.07,upper-.37,'pier',false);
 }
 // No ground-level crossing. Each stair stops on its own bank, with a
 // clear boarding lane below the bridge. The water is never a floor.
 for(const {bank,step,edge,half,dir,stop} of docks){
   const south=dir<0,n=Math.min(bank,step),s=Math.max(bank,step);
   steps(-bankWidth,bankWidth,n,s,south?landing:floor,south?floor:landing,8);
   slab(-half,half,Math.min(step,edge),Math.max(step,edge),landing,'boarding');
   for(const f of [-1,1]){
     const side=(a,b)=>f<0?[-b,-a]:[a,b];
     slab(...side(bankWidth,half),n,s,landing,'boarding');
     rail(...side(half-.105,half),Math.min(bank,edge),Math.max(bank,edge),landing);
     rail(...side(1.34,half-.1),edge-dir*.13-.05,edge-dir*.13+.05,landing);
     // The bridge rests on shore piers, leaving the entire channel open.
     item(2.58*f,bank+dir*1.62,.62,.92,landing,upper-landing-.2,'pier');
     solid('prop',...side(1.28,1.44),stop-.105,stop+.105,landing,landing+2.98,'rig',false);
     if(!south){
       rail(...side(bankWidth,f<0?21:22),-82.135,-82.035,floor);
       X(-82,...side(bankWidth,f<0?21:22),-12.2,floor-.035,'pier');
       item(2.19*f,-85.37,.58,1.1,floor,3.4,'pier');
     }
   }
   solid('beam',-1.46,1.46,stop-.14,stop+.14,landing+2.78,landing+3.02,'rig',false);
 }
 // Match the sloping plaza retaining wall, leaving the stairs open.
 X(-60,-21,-17,-12.2,low,'pier');
 for(const l of [-17,7])for(let x=l;x<l+10;x+=2)X(-60,x,x+2,-12.2,roadY(x+1)-.4,'pier');
 for(const [l,r] of [[-7,-bankWidth],[bankWidth,7]])X(-60,l,r,-12.2,floor-.04,'pier');
 X(-60,17,22,-12.2,high,'pier');
 for(const f of [-1,1])item(f*5.55,-61.11,4.43,1.29,landing,.84,'rim');
 pack(7.63,-64.02,1.42,1.2,1.03,landing);
 pack(-5.32,-78.46,1.2,1.23,.95,landing);
 // The copper-coloured cable terminal has an open stairhead across
 // both sides. The through deck starts at the south edge of that landing.
 slab(-spanHalf,spanHalf,-89.75,spanStart,upper,'gallery');
 slab(-spanHalf,spanHalf,spanStart,-60.1,upper,'track');
 for(const f of [-1,1]){
   const x=f*2.719;
   for(const [n,s] of [[-89.75,-87],[spanStart,-60.1],[-56.5,spanEnd]]){
     const b=solid('prop',x-.049,x+.049,n,s,upper,upper+1.04,'guard',false);
     b.rail=true;
   }
   northBridgeFlight(f,11,-87,-83.8,floor,21,0x89283e);
 }
 // Alternating freight creates angled cover without sealing either level.
 pack(1.75,-80.43,1.61,1.67,1.69,upper);
 pack(1.95,-82.015,1.15,1.31,.85,upper);
 pack(-1.79,-66.64,1.68,2.12,1.36,upper);
 pack(-2.06,-66.73,1.16,1.41,1.11,upper+1.36);
 pack(-1.53,-68.41,1.11,1.24,.85,upper);
 solid('deck',-3.38,3.38,-81.18,-63.58,upper+3.86,upper+4.11,'cap',false);
 // Both lines have the same bidirectional control. Heights, graphics and
 // network validation are derived from their own end stops and curvature.
 function spanCable(n,s,y,duration,bow,river=false){
   return {
     x:0,n,s,y,duration,river,
     near(p){
       if(Math.abs(p.y-y)>(river?.04:.11)||Math.abs(p.x)>.99)return 0;
       if(Math.hypot(p.x,p.z-this.n)<1.91)return -1;
       return Math.hypot(p.x,p.z-this.s)<1.91?1:0;
     },
     mount(p,dir){
       const target=dir<0?this.n:this.s;
       p.ride={crossing:true,river,dir,time:dir<0?this.duration:0,
         anchor:target,dx:p.x,dz:p.z-target,join:Math.hypot(p.x,p.z-target)/4.6};
       p.ride.span=p.ride.join;
       p.prone=p.onGround=false;p.peek=null;p.vx=p.vy=p.vz=0;
     },
     lift(t){return bow*(4*t*(1-t))},
     contains(x,h,z){
       if(Math.abs(x)>.025||z<this.n-.01||z>this.s+.01)return false;
       return Math.abs(h-y-this.lift((this.s-z)/(this.s-this.n)))<.034;
     },
     advance(p,dt){
       const r=p.ride;
       p.vx=p.vy=p.vz=0;p.onGround=false;
       if(r.join>0){
         const part=Math.min(dt,r.join);
         r.join-=part;dt-=part;
         const u=r.join/r.span;
         p.x=r.dx*u;p.z=r.anchor+r.dz*u;
         if(!dt)return;
       }
       r.time=Math.min(this.duration,Math.max(0,r.time+dt*r.dir));
       const t=r.time/this.duration;
       p.x=this.x;p.z=this.s+(this.n-this.s)*t;p.y=y+this.lift(t);
       if(r.time===0||r.time===this.duration){p.ride=null;p.onGround=true}
     }
   };
 }
 const cable=spanCable(-100.2,-88,upper,2.15,1.04);
 const river=spanCable(docks[1].stop,docks[0].stop,landing,2.55,-.32,true);
 const lineAt=z=>z< -82?cable:river;
 part='span';
 slab(-spanHalf,spanHalf,-60.1,spanEnd,upper,'track');
 // Flush pedestrian paving carries the original lower route right
 // through the bridge's two-level spatial cell on the plaza.
 slab(-spanHalf,spanHalf,-56.5,spanEnd,floor,'apron',false);
 rail(-spanHalf,spanHalf,spanEnd-.1,spanEnd,upper,'parapet');
 for(const dir of [-1,1]){
   northBridgeFlight(dir,11.25,-59.85,-56.5,roadY(dir*11.25),22,0x8c3342);
   solid('prop',dir*2.37-.19,dir*2.37+.19,-58.57,-58.03,floor,-5.82,'pier',false);
   const x=dir*4.29;
   X(-60,x-.65,x+.65,floor-.11,floor+1.06,'pier');
   for(const [z,ext] of [[-89.71,2.75],[-98.79,8.65]]){
     const [l,r]=dir>0?[1.05,ext]:[-ext,-1.05];
     rail(l,r,z-.04,z+.04,upper);
     item(1.025*dir,z,.13,.16,upper,2.84,'rig');
   }
 }
 // The footbridge at Staff 01 meets a low quay behind the two lookout
 // buildings. A second gate to the plaza avoids a long detour around them.
 part='westLink';
 // Continue the waterside deck east to the end of the staff parcel.
 // The former edge at x=-56 is level with the road, with no rail across it.
 slab(-83,staffEast,-82,-74,floor,'apron');
 for(const [l,r] of [[-83,-67],[-61,staffEast]])X(-74.1,l,r,-12.2,floor-.035,'pier');
 Z(staffEast-.1,-82,-74.2,-12.2,floor-.035,'pier');
 for(const [l,r] of [[-83,-67],[-61,-55.97],[-51.35,staffEast]])rail(l,r,-74.12,-74.01,floor);
 X(-74.1,-55.97,-51.35,floor,floor+1.86,'perimeter');
 // Staff 01 opens across the head of the ramp. The reader on the return
 // side follows the ramp down to the low quay.
 const firstDoor=solid('wall',-67,-61,-74.75,-74.55,floor,floor+3.34,'shutter',false);
 const staffOne=cardGate('一号员工通道','员工通道卡',[firstDoor],(x,y,z)=>{
   const h=floor-Math.max(0,z+74)*2.6/6;
   return x>=-67&&x<=-61&&Math.abs(z+74.65)<=2.35&&y>=h-.09&&y<=h+1.09;
 });
 for(const [l,r] of [[-70.25,-67],[-61,-57.75]])X(-74.65,l,r,floor,floor+3.78,'perimeter');
 solid('beam',-67,-61,-74.99,-74.31,floor+3.34,floor+4.2,'rig',false);
 rail(staffEast-.1,staffEast,-82,-74,floor);
 rise(-67,-61,-74,-68,floor,low);
 slab(-67,-27,-68,-60,low,'quay');
 for(const x of [-67,-61]){
   for(let j=0;j<12;j++){
     const z=-74+j*.5,h=floor-(j+.5)*2.6/12;
     solid('prop',x-.055,x+.055,z,z+.5,h-.36,h+1.04,'banister',false).rail=true;
   }
 }
 rail(-61,-27,-68,-67.88,low);
 rail(-67,-66.88,-68,-60,low);
 rail(-27.12,-27,-68,-60,low);
 if(shore){
   // The southern crossing shares its full 5 m mouth with the low quay.
   // Keep both signposts outside that mouth, clear of the walking plane.
   for(const [l,r] of [[-67,-66],[-61,-53]])X(-60,l,r,low-.16,low+1.28,'perimeter');
   for(const x of [-66.33,-60.67])item(x,-60.39,.242,.242,low,4.198,'rig');
   solid('beam',-66.465,-60.535,-60.514,-60.266,-7.338,-6.402,'rig',false);
 }else X(-60,-67,-53,low-.16,low+1.28,'perimeter');
 solid('prop',-32.33,-32.13,-61.845,-61.555,low,-6.71,'rig',false);
 item(-76.4,-78.2,5.63,2.28,floor,.82,'rim');
 item(-58.32,-78.83,2.7,3.1,floor,.84,'rim');
 for(const x of [-70.37,-59.43])item(x,-81.41,.32,.32,floor,5.68,'rig');
 for(const x of [-57,-49.26]){
   item(x,-67.68,.32,.32,low,5.92,'rig');
   item(x,-61.12,.31,.31,low,4.51,'rig');
 }
 item(-58.87,-63.02,3.5,.86,low,.56,'bench');
 item(-46.86,-66.37,2.06,1.96,low,.74,'rim');
 pack(-31.91,-63.8,1.71,2.25,1.19,low);
 pack(-36.11,-66.9,1.65,1.34,1.17,low);
 pack(-68.54,-75.86,1.77,1.52,1.21);
 // Staff 02. Only the inside face of the east door has a reader.
 // Both shutters wind into the header. Raising the same boxes in place
 // preserves the spatial indices for walking, leaning and line of fire.
 function createStaffGate(){
   const hut=parcels.hut,x=hut.X(54,-86.7),z=-86.7;
   const reader={x:x-.2,y:floor+1.46,z:z-1.8};
   const doors=[
     solid('wall',x-.079,x+.079,z-1.45,z+1.45,floor,floor+2.84,'shutter',false),
     solid('wall',46.5,52.5,-60.089,-59.911,high,high+3.24,'shutter',false)
   ];
   function near(xp,y,zp){
     return y>=floor-.05&&y<floor+1.1&&xp<=x-.1&&xp>=x-2.24&&
       zp>=reader.z-.44&&zp<=z+1.31;
   }
   function contains(u,y,v){
     return y>=floor-.09&&(v>=-91.8&&v<=-82&&u>x&&u<55.75||v> -82&&v< -60&&u>=46.5&&u<=52.5);
   }
   return Object.assign(cardGate('二员黄管通道','员工通道卡',doors,near,530),{reader,contains});
 }
 const staffGate=createStaffGate();
 // The vertical elbows start inside a fenced service court, not on the
 // public quay. A blue pallet and a taller case give two real handholds.
 part='eastLink';
 const wallTop=floor+4.45;
 X(-91.8,45,55.75,floor,wallTop,'perimeter');
 Z(55.75,-91.8,-82,floor,wallTop,'perimeter');
 Z(45,-83.65,-82,floor,wallTop,'perimeter');
 for(const [l,r] of [[45,46.5],[52.5,55.75]])X(-82,l,r,floor,floor+1.82,'meshFence');
 X(-82,46.5,52.5,-12.2,floor-.035,'pier');
 pack(53.74,-85.52,1.94,1.4,1.14).staffStep=true;
 pack(53.72,-83.53,2.36,2.57,2.15).staffStep=true;
 // A single crown on all four cylinders avoids catching feet on the collars.
 const bend=solid('prop',46.5,52.5,-84.14,-82,floor,high,'elbows',false);
 bend.caseTop=true;
 slab(46.5,52.5,-82,-60,high,'pipes',false);
 lintel(46.4,52.6,-60.19,-59.81,high+3.24,high+4.36,'hubWall');
 for(const x of [46.4,52.6])Z(x,-60.18,-59.82,high,high+4.36,'hubWall');
 // Sand, hit traces and footsteps all sample the same two triangles per cell.
 // The upper eastern exit is flush with a drift falling to the freight lot.
 const banks=[];
 function sand(l,r,n,s,hills){
   const v=surface(l,r,n,s,floor,'sand',0,'z',false);
   const rows=s-n,cols=r-l,W=cols+1,H=new Float32Array(W*(rows+1));
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
     const x=l+i,z=n+j;
     if(x>=24)H[j*W+i]=Math.max(0,Math.min(1,(42-x)/16,(-114-z)/8))*(upper-floor);
     for(const [u,m,w,d,h] of hills){
       const px=x-u,pz=z-m;
       const v=Math.max(0,1-((px+pz*.19)/w)**2-(pz/d)**2);
       H[j*W+i]=Math.max(H[j*W+i],v*v*h);
     }
   }
   // Shared base deck catches straight downward shots through flat cells.
   // Each raised cell bounds just two planes in the existing ray index.
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
     const at=j*W+i,A=H[at],B=H[at+1],C=H[at+W],D=H[at+W+1],peak=Math.max(A,B,C,D);
     if(!peak)continue;
     const q=solid('deck',l+i,l+i+1,n+j,n+j+1,floor,floor+peak,'dune',false);
     q.bank=[floor+A,B-A,C-A,floor+B+C-D,D-C,D-B];
   }
   v.elevation=(x,z)=>{
     const i=Math.min(cols-1,Math.max(0,Math.floor(x-l))),j=Math.min(rows-1,Math.max(0,Math.floor(z-n)));
     const at=j*W+i,dx=x-l-i,dz=z-n-j;
     return floor+(dx+dz<=1?H[at]*(1-dx-dz)+H[at+1]*dx+H[at+W]*dz:
       H[at+W+1]*(dx+dz-1)+H[at+1]*(1-dz)+H[at+W]*(1-dx));
   };
   art.push({part,kind:'deck',style:'sand',x:v.x,z:v.z,w:r-l,d:s-n,base:floor-.2,h:floor,H});
   banks.push(v);
 }
 function sandY(x,z){
   const v=banks.find(q=>x>=q.l&&x<=q.r&&z>=q.n&&z<=q.s);
   return v?v.elevation(x,z):floor;
 }
 part='sand';
 sand(-83,-24,-129,-82,[
   [-74.5,-118,8.2,8.8,2.17],[-63.55,-106.25,8.13,7.6,1.82],[-54.4,-122,6.5,6.8,1.84],
   [-38.75,-111.25,10.13,6.49,1.43],[-29.88,-122.5,5.4,5.4,1.27],[-30.4,-86.43,5.82,3.46,.73]
 ]);
 sand(24,53,-132,-82,[
   [30.45,-110.26,5.94,5.32,1.42],[44.38,-121.9,6.2,8.35,2.11],
   [27.6,-86.26,3.57,3.78,.82]
 ]);
 slab(-24,24,-102,-82,floor,'apron');
 X(-129,-83,-24,floor,floor+5.25,'perimeter');
 Z(-83,-129,-106,floor,floor+4.96,'perimeter');
 Z(-24,-132,-129,floor,floor+5.52,'perimeter');
 X(-132,24,53,floor,floor+7.06,'perimeter');
 Z(53,-132,-117,floor,floor+5.59,'perimeter');
 X(-117,53,82,floor,floor+5.32,'perimeter');
 // The two banks part at the central crossing. Low barriers at the
 // approaches keep the stairs, zipline and shore paths in sight.
 for(const [l,r] of [[staffEast,-21],[22,45],[55.75,56],[58.5,76],[79,82]]){
   rail(l,r,-82.135,-82.035,floor,'guard');
   if(r<=56||l>=79)X(-82,l,r,-12.2,floor-.035,'pier');
 }
 for(const [l,r] of [[-39.1,-35.4],[-26.98,-24.25],[22,25.5],[30.6,34.84],[40.2,44.89]])
   X(-81.93,l,r,floor,floor+1.86,'perimeter');
 // Containers, palms and shuttered checkpoints alternate with forked
 // approaches to the western dwellings and eastern security building.
 for(const [x,z,w,d,t,c] of [
   [-79.04,-90.5,2.46,5.32,2.55,'container'],[-72.24,-86.15,3.4,1.87,1.06,'bales'],
   [-65.29,-96.01,5.18,1.66,.75,'rim'],[-58.32,-86.11,2.68,1.82,1.11,'crate'],
   [-47.17,-87.63,4.61,1.27,1.15,'bales'],[-43.18,-98.77,2.36,6.03,2.5,'container'],
   [-32.82,-85.75,1.84,2.05,1.52,'crate'],[-32.04,-101.07,3.9,1.84,1.42,'rock'],
   [-78.95,-111.5,4.54,5.73,2.16,'rock'],[-67.62,-115.37,4.51,4.89,1.88,'rock'],
   [-58.53,-125.8,3.57,2.63,1.28,'rock'],[-52.36,-108,3.65,4.78,1.79,'rock'],
   [-40.54,-120.47,6.74,2.73,1.75,'rock'],[-29.68,-115.34,2.73,1.39,1.11,'bales'],
   [-19.6,-88.6,3.7,2.12,.84,'rim'],[-12.53,-96.56,2.2,3.6,1.34,'crate'],
   [15.46,-86,3.25,1.64,.72,'rim'],[17.67,-94.62,4.14,1.49,1.29,'bales'],
   [20.5,-89.1,2.28,1.74,1.56,'crate'],[12.58,-94.33,1.1,4.32,1.53,'break'],
   [36.53,-128.03,7.08,2.61,2.42,'container'],[31.37,-120.57,2.34,5.29,1.85,'container'],
   [42.12,-116.05,5.9,2.41,2.32,'container'],[46.96,-125.62,3.76,2.53,1.28,'rock'],
   [50.94,-119.71,2.9,4.69,2.19,'rock'],[35.08,-111.05,3.98,2.41,1.01,'rock'],
   [27.57,-103.39,2.85,2.34,1.12,'crate'],[43.62,-103.29,2.17,4.25,.74,'rim'],
   [27.57,-103.39,2.85,2.34,1.12,'crate'],[61.7,-91.65,5.76,2.47,2.6,'container'],[30.24,-85.63,2.12,1.74,1.3,'crate'],
   [70.81,-85.8,4.21,1.27,.93,'bales'],[50.17,-98.71,2.57,1.88,1.55,'crate']
 ]){
   const peak=sandY(x,z)+t;
   // Planters sit on the level apron. Their buried trim used to put the
   // take-off surface below the floor used by the room's jump check.
   const base=c==='container'||c==='rock'?floor-.08:Math.max(c==='rim'?floor:floor-.09,peak-t-.49);
   if(c==='container'||c==='rim'){item(x,z,w,d,base,peak-base,c);continue}
   // Keep the exposed top eligible as a take-off surface on both sides
   // of the dune. A foundation buried below the sand is never a handhold.
   // The rock ring starts half a segment away from the axes. Use its
   // physical radius before the small per-vertex variations in dune().
   const radius=c==='rock'?.491*Math.cos(Math.PI/16)**.46:.5;
   const lip=peak-.74,u=w*radius,v=d*radius;
   const foot=solid('prop',x-u,x+u,z-v,z+v,base,lip,'sandFoot',false);
   const cap=solid('prop',foot.x1,foot.x2,foot.z1,foot.z2,lip,peak,c,false);
   foot.stand=foot.noPull=true;cap.caseTop=true;
   if(c==='rock')foot.rounding=cap.rounding=.14*Math.min(w,d);
   art.push({...cap,part,base,w,d,x1:x-w/2,x2:x+w/2,z1:z-d/2,z2:z+d/2});
 }
 for(const [x,z] of [[-74,-101.1],[-74.43,-120.1],[-51.3,-116.77],[-49.4,-103.6],
   [-39.81,-101.8],[-29.56,-109.01],[-17.1,-100.62],
   [47.3,-114.8],[29.47,-112.39],[39.03,-109.09],[29,-87.05]])
   item(x,z,.48,.48,sandY(x,z)-.04,5.36,'palmStem');
 // Triangular shade spans and a staggered row of park-and-ride vehicles.
 for(const [x,z] of [[-69.04,-101.06],[-51.9,-101.62],[-68.54,-111.2],[-58.93,-119.07],[-49.44,-110.1],
   [-82.24,-106.6],[-77.28,-99.1],[-75.63,-113.61],[-67.83,-124.8],[-53.22,-125.1],
   [-47.29,-120.36],[-47.11,-100.03],[-72.75,-97.52]])
   item(x,z,.24,.24,sandY(x,z),5.03,'rig');
 for(const [x,z] of [[-58.1,-96.8],[-32.78,-96.8],[43.12,-96.8],[49.1,-107.66]]){
   parking(x,z);
 }
 // A glazed guard post faces the turn out of the west dorms.
 for(const z of [-94.33,-87.75])X(z,-70.5,-65.5,floor,-4.89,'boothGlass');
 for(const x of [-70.5,-65.5]){
   for(const [a,b] of [[-94.33,-92.17],[-89.91,-87.75]])Z(x,a,b,floor,-4.89,'booth');
   lintel(x-.1,x+.1,-92.17,-89.91,-5.41,-4.89,'booth');
 }
 block('deck',-70.92,-65.08,-94.64,-87.46,-4.89,-4.57,'visor');
 item(-68,-88.52,3.1,1.02,floor,.92,'desk');
 // Both transverse stairs share the front atrium. Exterior steps end
 // at the taxi level and the zipline lands directly on the upper porch.
 part='hub';
 const hubRoof=-.44;
 const middle=(floor+upper)/2;
 {
   const cap='cap',porch='gallery';
   // The side galleries overlook two open wells, with pairs of returning
   // stair flights and a walk-through centre aisle below the bridge desk.
   slab(-24,24,-132,-116,floor,'apron');
   slab(-24,24,-109,-102,floor,'apron');
   for(const [a,b] of [[-24,-17.2],[-12.2,12.2],[17.2,24]])slab(a,b,-116,-109,floor,'apron');
   slab(-24,24,-132,-116,upper,porch);
   slab(-24,24,-109,-102,upper,porch);
   for(const [a,b] of [[-24,-17.2],[-5.35,5.35],[17.2,24]])slab(a,b,-116,-109,upper,porch);
   slab(-8.65,8.65,-102,-98.75,upper,porch);
   X(-132,-24,24,floor,hubRoof,'plaster');
   for(const f of [-1,1]){
     const pair=(l,r)=>f>0?[l,r]:[-r,-l];
     const col=(x,n,s,b,h,c)=>Z(x*f,n,s,b,h,c);
     const span=(z,l,r,b,h,c)=>X(z,...pair(l,r),b,h,c);
     steps(...pair(12.2,14.7),-113.4,-109,middle,floor,11);
     steps(...pair(14.7,17.2),-113.4,-109,middle,upper,11);
     slab(...pair(12.2,17.2),-116,-113.4,middle,porch);
     span(-116,12.2,17.2,floor,hubRoof,'plaster');
     // Keep both landing faces flush with the 45 mm banister line.
     // The old wall ends projected 55 mm into the two outer treads.
     wall(...pair(12.1,12.245),-116,-113.4,floor,middle+.94,'pier').rail=true;
     wall(...pair(17.155,17.3),-116,-109,floor,upper-.16,'plaster');
     span(-109,14.7,17.2,floor,upper-.19,'plaster');
     rail(...pair(5.35,12.2),-116.078,-115.99,upper,'balcony');
     rail(...pair(5.35,14.7),-109.014,-108.926,upper,'balcony');
     rail(...pair(5.32,5.41),-116,-109,upper,'balcony');
     rail(...pair(17.16,17.25),-116,-109,upper,'balcony');
     // The front facing is interrupted at each storey by an independent gate.
     for(const [a,b] of [[floor,upper-.2],[upper,hubRoof]]){
       span(-102,2.72,10.1,a,b,'glass');
       span(-102,10.1,12.1,a,b,'plaster');
       span(-102,12.1,21.2,a,b,'glass');
       span(-102,21.2,24,a,b,'plaster');
       col(24,-109,-102,a,b,'plaster');
       col(24,-120,-112.61,a,b,'plaster');
       if(a===floor){
         col(24,-132,-120,a,b,'plaster');
         lintel(f*24-.1,f*24+.1,-112.61,-109,a+2.83,b,'hubWall');
       }else{
         col(24,-112.61,-109,a,b,'glass');
         col(24,-122.4,-120,a,b,'plaster');
         col(24,-132,-126,a,b,'plaster');
         if(f>0)lintel(23.9,24.1,-126,-122.4,a+2.78,b,'hubWall');
         else col(24,-126,-122.4,a,b,'glass');
       }
     }
     rail(...pair(8.57,8.66),-102,-98.8,upper);
     item(f*5.34,-100.04,.59,.88,floor,3.4,'pier');
     // The rear wall of the dispatch desk doubles as an observation wall.
     col(10.2,-132,-126.02,upper,hubRoof,'glass');
     col(10.2,-122.98,-116,upper,hubRoof,'timber');
     lintel(f*10.2-.1,f*10.2+.1,-126.02,-122.98,upper+2.79,hubRoof,'hubWall');
     span(-116,3.06,10.2,upper,hubRoof,'glass');
     span(-116,10.2,12.2,upper,hubRoof,'plaster');
     col(10.2,-132,-124.3,floor,upper-.2,'plaster');
     col(10.2,-121.15,-116,floor,upper-.2,'glass');
     span(-116,3.06,10.2,floor,upper-.2,'timber');
     span(-116,10.2,12.2,floor,upper-.2,'plaster');
     // Round terminal benches below and workstations above the open atrium.
     for(const z of [-119.65,-127.48]){
       item(f*5.74,z,5.67,1.33,upper,.86,'dispatch');
       item(f*5.62,z,5.22,1.25,floor,.88,'desk');
     }
     item(f*19.71,-129.84,4.43,1.12,upper,.93,'seat');
     item(f*19.71,-127.9,2.85,1.01,upper,.48,'desk');
     item(f*19.88,-120.01,4.39,1.1,upper,.91,'seat');
     item(f*23.24,-117.52,1.08,1.43,upper,2.23,'vending');
     item(f*20.04,-118.98,4.93,1.21,floor,.85,'desk');
     item(f*14.27,-129.34,4.29,1.08,floor,.95,'seat');
     for(const b of [floor,upper]){
       item(f*6.65,-106.16,2.97,1.06,b,.9,'seat');
       item(f*22.39,-104.06,1.46,1.36,b,.75,'planter');
       item(f*22.73,-129.47,1.12,1.06,b,.71,'planter');
       item(f*11.11,-104.08,.58,.69,b,3.4,'pillar');
     }
     item(f*7.74,-114.44,4.71,.92,floor,.68,'planter');
     item(f*10.59,-110.96,1.36,1.41,floor,.83,'planter');
     item(f*4.02,-119.72,2.08,.48,upper+.86,.58,'monitor');
     item(f*4.02,-127.49,2.08,.48,upper+.86,.58,'monitor');
   }
   lintel(-2.72,2.72,-102.1,-101.9,floor+2.85,upper-.2,'hubWall');
   lintel(-2.72,2.72,-102.1,-101.9,upper+2.94,hubRoof,'hubWall');
   lintel(-3.06,3.06,-116.1,-115.9,floor+2.77,upper-.2,'hubWall');
   lintel(-3.06,3.06,-116.1,-115.9,upper+2.77,hubRoof,'hubWall');
   item(0,-108.21,4.79,1.05,upper,1.04,'counter');
   X(-110.32,-2.44,2.44,upper,hubRoof,'plaster');
   item(0,-112.32,4.6,1.08,floor,1.02,'counter');
   X(-114.39,-2.41,2.41,floor,upper-.2,'plaster');
   // The rear plant block backs onto the cliff, beyond the dispatch
   // wall. Cantilevered roof returns shelter both side arrivals, leaving
   // the sand paths and the upper east doorway clear beneath them.
   block('deck',-24.34,24.34,-136.2,-101.69,hubRoof,hubRoof+.33,cap);
   wall(-23.96,23.96,-136,-132.1,floor-.94,hubRoof,'hubWall');
   for(const f of [-1,1]){
     const [a,b]=f<0?[-28,-24.34]:[24.34,28.4];
     block('deck',a,b,-130.6,-121.1,hubRoof,hubRoof+.33,cap);
   }
 }
 for(const x of [-7.24,7.24])item(x,-90.8,2.25,3.74,floor,.78,'rim');
 pack(-4.18,-89.71,2.19,1.67,1.08);
 pack(-4.53,-89.67,1.43,1.59,1.02,floor+1.08);
 pack(6.23,-97.73,2.04,1.66,1.13);
 // Vehicle's collision volume follows the lower bonnet and the cabin;
 // no full-height box covers the hood or the foot clearance at the back.
 // Both exposed ends must take a 36 cm foot after the 46.5 cm pull.
 // Two short steps follow the windscreen without shrinking the body.
 for(const [l,r,y,h] of [[.37,4.94,0,.97],[1.24,4.04,.97,1.27],[1.53,3.43,1.27,1.52]]){
   const b=solid('prop',l,r,-97.07,-95.16,floor+y,floor+h,'taxi',false);
   b.caseTop=true;
 }
 // Keep the axis of the lower path clear between the two upper landings.
 for(const x of [-5.29,-2.46,2.46,5.29]){
   const q=item(x,-91.28,.714,.714,floor,.805,'bollard');
   q.rounding=.357;q.caseTop=true;
 }
 // Staff 02 has an open waterside undercroft. Stairs reach it from
 // either end of the quay and from the far lawn behind the loading bays.
 part='staff';
 slab(53,73,-117,-82,floor,'industrial');
 slab(76,82,-117,-82,floor,'industrial');
 slab(73,76,-117,-103,floor,'industrial');
 slab(73,76,-96.5,-82,floor,'industrial');
 // Match the .207 m cheeks from the first tread. Otherwise a player
 // grazing the rail walks inside the pier as the floor drops below it.
 steps(73,76,-103,-96.5,floor,low,16,.102);
 rail(73,76,-96.51,-96.39,floor);
 for(const x of [73,76])Z(x,-103,-96.5,low,floor-.2,'pier');
 X(-103,73,76,low,floor-.2,'pier');
 slab(59,73,-96.5,-82,low,'quay');
 slab(73,76,-96.5,-82,low,'quay');
 X(-96.5,59,73,low,floor,'pier');
 Z(59,-96.5,-82,low,floor,'pier');
 Z(76,-96.5,-82,low,floor,'pier');
 for(const [a,b] of [[59,63.5],[69.4,76]])X(-82,a,b,low,floor,'pier');
 for(const [a,b] of [[59,61.41],[64.68,70.62],[73.77,76]])X(-89.52,a,b,low,floor,'hubWall');
 for(const [x,z,w,d,h] of [[61.54,-86.96,1.44,2.06,.98],[71.95,-85.37,2.23,1.59,1.12],
      [69.44,-94.51,3.08,.97,1.36],[60.93,-94.1,1.54,2.48,1.12]])pack(x,z,w,d,h,low);
 slab(54,80,-75.5,-72,low,'quay');
 for(const [l,r] of [[54,56],[58.5,76],[79,80]])slab(l,r,-82,-75.5,low,'quay');
 for(const [l,r] of [[56,58.5],[76,79]])steps(l,r,-82,-75.5,floor,low,16);
 for(const [a,b] of [[54,56],[58.5,59],[79,80]])X(-82,a,b,low,floor,'pier');
 for(const x of [54,80])rail(x-.045,x+.045,-82,-72,low);
 rail(54,80,-72.12,-72,low);
 pack(60.64,-76.71,2.88,1.87,1.17,low);
 pack(70.13,-73.11,2.44,1.67,.91,low);
 item(71.18,-80.05,1.61,3.59,low,1.22,'bales');
 // A planted verge between the loading yard and the industrial gate.
 for(const [z,d] of [[-110.63,10.91],[-92.12,3.45]]){
   item(78.37,z,2.47,d,floor,.59,'rim');
 }
 pack(76.05,-84.34,1.27,1.38,1.18);
 pack(76.05,-84.34,.8,1.14,.61,floor+1.18).rampFloor=low;
 {
   const {block,X,Z,item,wall,lintel,pack}=parcel(parcels.hut);
   const top=floor+4.05;
   const rack=(x,z,w,d)=>Object.assign(item(x,z,w,d,floor,2.45,'rig'),{staffRack:true});
   const cabinet=(x,z,w,d,h)=>Object.assign(item(x,z,w,d,floor,h,'rig'),{staffBox:true,caseTop:true});
   const storeWall=(l,r,n,s)=>wall(l,r,n,s,floor,top,'hubWall');
   const z=-94;
   for(const [l,r] of [[40.5,48.15],[50.85,54.1]])storeWall(l,r,z-.1,z+.1);
   lintel(48.15,50.85,z-.1,z+.1,floor+2.84,top,'hubWall');
   storeWall(40.5,54.1,-83.75,-83.55);
   for(const [n,s] of [[-94,-89.9],[-87,-83.65]])storeWall(40.5,40.7,n,s);
   lintel(40.5,40.7,-89.9,-87,floor+2.84,top,'hubWall');
   for(const [n,s] of [[-94,-88.15],[-85.25,-83.65]])storeWall(53.9,54.1,n,s);
   lintel(53.9,54.1,-88.15,-85.25,floor+2.84,top,'hubWall');
   item(40.252,-91.41,.487,.886,floor,4.04,'rig');
   block('deck',40.35,54.3,-94.42,-83.32,top,top+.38,'cap');
   rack(45.81,-85.87,1.39,3.65);
   rack(51.39,-91.87,1.39,3.45);
   item(43.4,-93.19,3.88,1.17,floor,1.02,'desk');
   cabinet(46.46,-91.77,1.37,1.36,1.07);
   cabinet(42.21,-85.97,1.85,1.31,.97);
   item(52.15,-84.36,.65,.59,floor,1.36,'rig').staffLamp=true;
 }
 {
   const {block,X,Z,item,lintel,pack}=parcel(parcels.staff);
   const rack=(x,z,w,d)=>Object.assign(item(x,z,w,d,floor,2.45,'rig'),{staffRack:true});
   const cabinet=(x,z,w,d,h)=>Object.assign(item(x,z,w,d,floor,h,'rig'),{staffBox:true,caseTop:true});
   // The freight yard now overlooks the lower waterside exit.
   for(const [x,z,w,d,h] of [[43.77,-98.57,3.65,.84,1.07],[52.97,-98.57,3.67,.84,1.07],
     [39.56,-95.3,2.84,.79,.91]])cabinet(x,z,w,d,h);
   item(44.64,-85.53,4.14,2.87,floor,.69,'rim');
   item(41.42,-91.27,1.07,4.16,floor,.98,'bales');
   item(37.49,-100.8,3.42,1.72,floor,.75,'rim');
   // A tucked-in loading bay with one closed shutter, two open bays
   // and a west service door facing the sand.
   const eave=floor+5.13;
   for(const [n,s] of [[-116.97,-114.19],[-111.53,-108.6]])Z(40.2,n,s,floor,eave,'hubWall');
   lintel(40.1,40.3,-114.19,-111.53,floor+2.84,eave,'hubWall');
   for(const x of [40.44,45.54,50.64,55.38])item(x,-108.62,.78,.86,floor,5.13,'stripe');
   X(-108.62,50.97,55.03,floor,eave,'hubWall');
   lintel(40.67,55.64,-108.98,-108.31,floor+3.66,eave,'hubWall');
   block('deck',39.65,55.97,-117,-108,eave,eave+.35,'visor');
   rack(54.94,-113.38,1.39,4.72);
   cabinet(50.96,-112.77,2.98,1.55,1.46);
   pack(43.18,-114.96,3.37,1.98,2.26);
   pack(45.56,-111.6,1.82,1.55,.93);
   // Service truck, pallet and cargo box break the line of sight to the north.
   item(43.64,-103.52,6.52,2.72,floor,2.43,'rig').staffTruck=true;
   cabinet(39.71,-103.52,1.12,1.48,.83);
   pack(53.26,-103.97,2.62,2.14,1.69);
   item(36.99,-111.65,2.62,5.87,floor,2.72,'container');
   cabinet(37.17,-107.83,1.81,1.29,1.05);
   item(53.39,-100.88,.34,.34,floor,5.46,'rig').staffPost=true;
 }
 // West residential block. The garden level runs underneath the elevated
 // terrace. Three distinct residences meet on a common, open-air balcony.
 part='dorm';
 {
   const {solid,block,X,Z,slab,steps,rail,lintel,item,pack,sofa,parking}=parcel(parcels.dorm);
   // Ground-level footways run under the elevated terrace. Leave holes
   // at the stair runs so the ground mesh cannot capture descending feet.
   slab(-55,-36.2,-117,-82,floor,'pavers');
   for(const [n,s] of [[-117,-109],[-101,-97],[-89,-82]])slab(-36.2,-33.4,n,s,floor,'pavers');
   // The east lane remains open to the sand field, Staff 01 and the
   // north motor road. The west apartment arcade crosses above the gate.
   slab(-33.4,-13,-117,-82.6,floor,'pavers');
   for(const [l,r] of [[-33.4,-22.65],[-20.35,-13]])slab(l,r,-82.6,-82,floor,'pavers');
   slab(-55,-13,-126,-117,floor,'apron');
   X(-126,-55,-13,floor,floor+4.65,'perimeter');
   for(const [l,r] of [[-55,-47],[-39,-31]])X(-117,l,r,floor,floor+1.1,'perimeter').rail=true;
   for(const [n,s] of [[-126,-125],[-118,-102],[-96,-82]])Z(-55,n,s,floor,floor+4.2,'perimeter');
   for(const [l,r] of [[-55,-45],[-37,-33],[-20,-19.3],[-14.3,-13]])X(-82,l,r,floor,floor+2.76,'perimeter');
   Z(-13,-94,-82,floor,floor+2.73,'perimeter');
   if(!shore){
     Z(-55,-125,-118,floor,floor+3.5,'perimeter');
     Z(-55,-102,-96,floor,floor+3.5,'perimeter');
     X(-82,-45,-37,floor,floor+2.76,'perimeter');
     X(-82,-19.3,-14.3,floor,floor+2.76,'perimeter');
     for(const x of [-33,-20])Z(x,-82,-66,floor,floor+2.76,'perimeter');
     X(-66,-33,-20,floor,floor+2.76,'perimeter');
   }
   const ceiling=-.88,lintHeight=2.72;
   const throughX=(z,l,r,b,t)=>lintel(l,r,z-.1,z+.1,b+lintHeight,t,'plaster');
   const throughZ=(x,n,s,b,t)=>lintel(x-.1,x+.1,n,s,b+lintHeight,t,'plaster');
   const inset=(x,z,w,d,b,h,style)=>{
     const q=solid('prop',x-w/2,x+w/2,z-d/2,z+d/2,b,b+h,style,false);
     if(h<=1.35)q.caseTop=true;
   };
   // The passage between the west buildings stays open on the lower floor.
   // The upper-level terrace runs to house 01 above, not through, that passage.
   slab(-52,-36.2,-112,-86,upper,'gallery');
   slab(-36.2,-31,-101,-97,upper,'gallery');
   slab(-31,-23,-110,-97,upper,'gallery');
   steps(-36.2,-33.4,-109,-101,floor,upper,20);
   steps(-36.2,-33.4,-97,-89,upper,floor,20);
   for(const z of [-112,-86])rail(-40,-36.2,z-.046,z+.046,upper);
   for(const [n,s] of [[-112,-101],[-97,-86]])rail(-36.24,-36.16,n,s,upper);
   rail(-33.42,-31,-101.045,-100.955,upper);
   for(const [l,r] of [[-33.42,-28.6],[-25.4,-23]])rail(l,r,-97.045,-96.955,upper);
   rail(-23.045,-22.955,-102,-97,upper);
   rail(-31.045,-30.955,-102,-101,upper);
   if(shore){
     slab(-55,-52,-100.65,-97.35,upper,'gallery');
     for(const z of [-100.65,-97.35])rail(-55,-52,z-.045,z+.045,upper,'balcony');
     for(const [n,s] of [[-102,-100.65],[-97.35,-96]])rail(-52.045,-51.955,n,s,upper);
   }else rail(-52.045,-51.955,-102,-96,upper);
   for(const side of [-1,1]){
     const near=-99+side*3,far=-99+side*13,mid=-99+side*8;
     const n=Math.min(near,far),s=Math.max(near,far);
     const z=(d)=>mid+d*side;
     const strip=(x,a,v,b,t,style)=>Z(x,Math.min(z(a),z(v)),Math.max(z(a),z(v)),b,t,style);
     block('deck',-52.39,-35.88,n-.41,s+.41,ceiling,ceiling+.32,'cap');
     for(const k of [-1,1])item(-36.67,mid+k*4.7,.48,.5,floor,ceiling-floor,'pillar');
     for(const [b,t] of [[floor,upper-.2],[upper,ceiling]]){
       const up=b===upper;
       // Each ground-floor living room opens to the central court. The
       // bedrooms upstairs face the street through corner windows.
       strip(-52,-5,2.1,b,t,'plaster');
       solid('wall',-52.1,-51.9,Math.min(z(2.1),far),Math.max(z(2.1),far),b,t,'roomGlass',false);
       solid('wall',-52,-47.05,far-.1,far+.1,b,t,'roomGlass',false);
       X(far,-47.05,-43.42,b,t,'plaster');
       if(up)X(far,-43.42,-40.74,b,t,'roomGlass');
       else throughX(far,-43.42,-40.74,b,t);
       X(far,-40.74,-40,b,t,'plaster');
       X(near,-52,-48.12,b,t,'plaster');
       X(near,-45.62,-43.42,b,t,'timber');
       X(near,-40.74,-40,b,t,'plaster');
       throughX(near,-43.42,-40.74,b,t);
       throughX(near,-48.12,-45.62,b,t);
       strip(-43.42,-5,-1.16,b,t,'timber');
       strip(-43.42,1.16,5,b,t,'timber');
       throughZ(-43.42,mid-1.16,mid+1.16,b,t);
       strip(-40,-5,-1.61,b,t,'plaster');
       strip(-40,1.14,5,b,t,'roomGlass');
       const e0=z(-1.61),e1=z(1.14);
       throughZ(-40,Math.min(e0,e1),Math.max(e0,e1),b,t);
       if(up){
         item(-50.04,z(1.05),3.21,side>0?2.36:1.7,b,.69,'bed');
         if(side<0)item(-50.04,z(-1.28),3.21,1.7,b,.69,'bed');
         else item(-50.1,z(-1.84),2.98,1.1,b,.96,'seat');
         item(-44.64,z(-4.28),1.89,1.11,b,2.45,'locker');
         item(-45.86,z(4.29),3.45,.92,b,.85,'desk');
       }else{
         sofa(-49.54,z(3.87),3.92,1.2,b,.95,side,false);
         item(-49.57,z(1.9),2.16,.98,b,.52,'desk');
         item(-44.66,z(-3.31),1.93,1.21,b,1.15,'desk');
         inset(-51.44,z(-1.57),.89,4.95,b,2.58,'library');
         item(-44.76,z(4.05),2.18,1.25,b,.84,'desk');
       }
     }
   }
   // The detached, east-facing block keeps both street-level shortcuts
   // and a second-floor route all the way from the enclosed gallery.
   for(const [b,t] of [[floor,upper-.2],[upper,ceiling]]){
     for(const x of [-31,-23]){
       Z(x,-110,-107.41,b,t,x===-23?'roomGlass':'plaster');
       Z(x,-104.59,-102,b,t,'plaster');
       if(b===floor)throughZ(x,-107.41,-104.59,b,t);
       else Z(x,-107.41,-104.59,b,t,x===-23?'roomGlass':'plaster');
     }
     X(-110,-31,-26.4,b,t,'plaster');
     X(-110,-26.4,-23,b,t,'roomGlass');
     X(-102,-31,-27.34,b,t,'roomGlass');
     X(-102,-24.66,-23,b,t,'plaster');
     throughX(-102,-27.34,-24.66,b,t);
   }
   block('deck',-31.42,-22.6,-110.38,-101.21,ceiling,ceiling+.36,'cap');
   sofa(-27.65,-109.15,4.1,1.12,floor,.97,-1,false);
   item(-29.32,-103.9,1.82,1.14,floor,.9,'desk');
   item(-29.02,-108.04,3.15,2.31,upper,.69,'bed');
   item(-29.62,-102.88,2.13,1.2,upper,.87,'desk');
   item(-24.1,-108.99,1.72,1.24,upper,2.5,'locker');
   item(-29.59,-97.8,2.06,.84,upper,.54,'bench');
   for(const [x,z,w,d] of [[-21.27,-87.88,1.7,2.85],[-43.9,-114,5.12,1.39],[-48,-84.3,5,1.62]]){
     item(x,z,w,d,floor,.76,'rim');
     inset(x,z,.37,.37,floor+.76,4.3,'tree');
   }
   item(-21.27,-86.02,1.7,.75,floor,.56,'bench');
   pack(-35.82,-84.17,2.04,1.47,1.33);
   pack(-26,-113.8,2.02,1.87,1.35);
   parking(-20.4,-110.25,true);
   inset(-50.05,-96.48,2.94,.62,upper,.89,'flowers');
   inset(-24.33,-97.38,2.01,.62,upper,.89,'flowers');
   inset(-38.04,-103.42,1.78,1.04,floor,2.27,'dispenser');
   // Houses 04 and 05 have an east-west passage at grade and an open
   // continuous residential gallery above. The stair at the south end
   // rejoins the street without crossing either front door.
   slab(-33,-22.65,-82,-66,floor,'pavers');
   slab(-20.35,-20,-82,-66,floor,'pavers');
   slab(-22.65,-20.35,-76.25,-66,floor,'pavers');
   steps(-22.65,-20.35,-82.6,-76.25,upper,floor,20);
   slab(-28.6,-25.4,-97,-96,upper,'gallery');
   for(const x of [-28.6,-25.4])rail(x-.045,x+.045,-97,-96,upper,'balcony');
   slab(-28.6,-25.4,-86,-80,upper,'gallery');
   slab(-25.4,-20.15,-85.6,-82.6,upper,'gallery');
   rail(-28.645,-28.555,-86,-80,upper,'balcony');
   for(const [n,s] of [[-86,-85.6],[-82.6,-80]])rail(-25.445,-25.355,n,s,upper,'balcony');
   rail(-25.4,-20.15,-85.645,-85.555,upper,'balcony');
   rail(-20.195,-20.105,-85.6,-82.6,upper,'balcony');
   rail(-25.4,-22.65,-82.645,-82.555,upper,'balcony');
   for(const z of [-91,-75]){
     const n=z-5,s=z+5;
     slab(-31,-23,n,s,upper,'gallery');
     block('deck',-31.29,-22.71,n-.29,s+.29,ceiling,ceiling+.32,'cap');
     for(const [b,t] of [[floor,upper-.2],[upper,ceiling]]){
       for(const x of [-31,-23]){
         Z(x,n,z-1.25,b,t,x===-31?'timber':'roomGlass');
         Z(x,z+1.25,s,b,t,x===-31?'roomGlass':'plaster');
         if(b===floor)throughZ(x,z-1.25,z+1.25,b,t);
         else Z(x,z-1.25,z+1.25,b,t,'roomGlass');
       }
       for(const a of [n,s]){
         X(a,-31,-28.4,b,t,'plaster');
         X(a,-25.6,-23,b,t,'timber');
         if(b===upper&&a===-70)X(a,-28.4,-25.6,b,t,'roomGlass');
         else throughX(a,-28.4,-25.6,b,t);
       }
       item(-29.751,z-3.2,2.12,1.11,b,.88,'desk');
       item(-24.238,z+3.68,1.63,1.11,b,2.44,'locker');
       if(b===upper)item(-29.65,z+2.76,2.32,1.74,b,.69,'bed');
       else sofa(-29.65,z+3.66,2.32,1.01,b,.85,1);
     }
   }
   // Keep the through lane at z=-101.5 clear of the north parking bays.
   for(const x of [-45.41,-42.45,-29.31])parking(x,-118.24);
   item(-52.07,-124.41,3.49,1.21,floor,.93,'bench');
   item(-33,-124.49,4.45,1.7,floor,.76,'rim');
   inset(-33,-124.49,.37,.37,floor+.76,4.3,'tree');
 }
 // EAST WORKS. Keep the incline, side protection and ballistic plane in
 // one record so the two approaches line up at either frame rate.
 function factoryGrade(l,r,n,s,a,b,rails=true){
   const f=surface(l,r,n,s,a,'grade',b-a,'z',false);
   const q=solid('deck',l,r,n,s,Math.min(a,b)-.24,Math.max(a,b),'grade',false);
   const slope=(b-a)/(s-n);
   q.bank=[a,0,slope,a,0,slope];
   art.push({...f,part,kind:'prop',style:'rig',base:Math.min(a,b),factoryGrade:true,guarded:rails});
   if(!rails)return;
   const count=Math.ceil((s-n)/.52);
   for(const x of [l,r])for(let i=0;i<count;i++){
     const z=n+(s-n)*i/count,h=a+(b-a)*(i+.5)/count;
     solid('prop',x-.062,x+.062,z,z+(s-n)/count,floor,h+1.04,'banister',false).rail=true;
   }
 }
 // Keep the low autonomous tug separate from its taller freight body.
 // Its rounded nose is cover at knee height and may be climbed.
 function freight(x,z,w,d,base,slope=0){
   const side=w>d,l=x-w/2,r=x+w/2,n=z-d/2,s=z+d/2;
   if(slope){
     // The tow pod is a landing. Keep its surface level across the two
     // wheels, and fit the taller body to the rising road in short spans.
     const split=n+2.34,top=base+(split-z)*slope+1.19;
     const pod=solid('prop',l,r,n,split,base-slope*d/2,top,'rig',false);
     pod.rounding=.28;pod.caseTop=true;
     for(let i=0;i<5;i++){
       const a=split+(s-split)*i/5,b=split+(s-split)*(i+1)/5;
       solid('prop',l,r,a,b,base+(a-z)*slope,base+((a+b)*.5-z)*slope+3.36,'rig',false);
     }
   }else{
     const cargo=solid('prop',l,side?r-2.34:r,side?n:n+2.34,s,base,base+3.36,'rig',false);
     cargo.rounding=.15;
     const pod=solid('prop',side?r-2.34:l,r,n,side?s:n+2.34,base,base+1.19,'rig',false);
     pod.rounding=.36;pod.caseTop=true;
   }
   art.push({part,kind:'prop',style:'rig',vehicle:'shuttle',x,z,w,d,base,h:base+3.36,slope});
 }
 // The pressure shells have an open bore, including the two that face
 // down the southbound paint line. A ray can pass through either end.
 function worksHull(l,r,z,b,alongZ=false){
   const shape=(kind,u,v,a,c)=>alongZ?
     solid(kind,u,v,l,r,b+a,b+c,'printHull',false):solid(kind,l,r,u,v,b+a,b+c,'printHull',false);
   for(const f of [-1,1])for(const [a,c,u,v] of [[0,.39,1.4,1.74],[.39,2.07,1.65,1.947],[2.07,2.52,1.36,1.706],[2.52,2.8,.93,1.39]]){
     shape('wall',z+(f>0?u:-v),z+(f>0?v:-u),a,c);
   }
   shape('beam',z-1.05,z+1.05,2.8,3.175);
   art.push({part,kind:'prop',style:'rig',factoryHull:true,alongZ,l,r,center:z,base:b,h:b+3.175,
     x:alongZ?z:(l+r)/2,z:alongZ?(l+r)/2:z,w:alongZ?3.9:r-l,d:alongZ?r-l:3.9});
 }
 // Keep the blue-room landing fixed. Two turns on a single level put
 // the last section on the axis of the shifted factory ramp.
 part='crosswalk';
 for(const [l,r,n,s] of bridgeDeck)slab(l,r,n,s,high,'crosswalk',false);
 for(const [z,l,r] of [[-55.44,55,89],[-49.56,55,56],[-49.56,shore?76:56,83],[-44.44,89,92],[-38.56,83,92]])
   rail(l,r,z-.06,z+.06,high);
 rail(88.88,89,-55.5,-44.5,high);
 rail(83,83.12,-49.5,-38.5,high);
 // The industrial canal road falls into the loading apron. Its western
 // edge bows out over the water, leaving a separate passage to the east
 // of the labs. Clip both the walking plane and bullet deck to each bend.
 if(shore){
   part='approach';
   const [x0,z0]=siteFrame(51.6,51.6,-Math.PI/4).point(-4.9,-61);
   const height=z=>floor+(upper-floor)*Math.min(1,Math.max(0,(z+23)/20));
   const strip=(pts)=>{
     const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);
     const l=Math.min(...xs),r=Math.max(...xs),n=Math.min(...zs),s=Math.max(...zs);
     const y=height(n),h=height(s),slope=(h-y)/(s-n);
     const f=surface(l,r,n,s,y,'canalRoad',h-y,'z',false);
     const q=h===y?solids.at(-1):solid('deck',l,r,n,s,y-.24,h,'canalRoad',false);
     f.outline=pts;
     q.edges=f.edges=quayEdges(pts);
     if(h!==y)q.bank=[y,0,slope,y,0,slope];
     approach.push(f);
   };
   function edge(x,z,u,v){
     const a=height(z),b=height(v),len=Math.hypot(u-x,v-z);
     const count=Math.max(1,Math.ceil(Math.abs(b-a)/.093));
     for(let i=0;i<count;i++){
       const t=(i+.5)/count,cx=x+(u-x)*t,cz=z+(v-z)*t;
       const half=len*.5/count+.022,y=a+(b-a)*t;
       const curb=solid('prop',cx-half,cx+half,cz-.071,cz+.071,y-.12,y+1.04,'banister',false);
       curb.rail=true;orientBox(curb,Math.atan2(z-v,u-x));
       orientBox(solid('wall',cx-half,cx+half,cz-.06,cz+.06,-11.92,y-.09,'pier',false),Math.atan2(z-v,u-x));
     }
     shoulders.push([[x,a,z],[u,b,v]]);
   }
   strip([[92,-38.5],[101,-38.5],[101,-35],[92,-35]]);
   edge(92,-38.5,92,-35);
   const runs=[[92,107,-35],[92,107,-23],[91.74,106.49,-18],[90.96,105.4,-13],
     [89.71,103.61,-8],[88,101.2,-3]];
   for(let i=1;i<runs.length;i++){
     const [l,r,n]=runs[i-1],[u,v,s]=runs[i];
     strip([[l,n],[r,n],[v,s],[u,s]]);
     edge(l,n,u,s);
     if(n>=-23)edge(r,n,v,s);
   }
   strip([[88,-3],[x0,-3],[x0,z0],[88,2.12]]);
   strip([[x0,-3],[97,-3],[97,3.25],[x0,z0]]);
   strip([[97,-3],[101.2,-3],[101.2,5.4],[97,3.25]]);
   edge(88,-3,88,2.12);edge(88,2.12,x0,z0);edge(101.2,-3,101.2,5.4);
   item(93.68,-29.74,2.02,4.66,floor,1.52,'parked').caseTop=true;
   pack(104.56,-24.25,1.68,1.31,.96);
   item(92.64,-32.87,.26,.26,floor,6.5,'rig').worksLight=true;
   item(100.47,2.09,.26,.26,upper,6.5,'rig').bridgeMast=true;
 }
 const startBlock=solids.length,startFloor=floors.length,startArt=art.length;
 // Only the planter lips and bare benches have a usable top. The
 // production equipment also uses 'rig', but has moving parts above it.
 const workSurface=(tag,x,z,w,d,h)=>Object.assign(item(x,z,w,d,floor,h,'rig'),{[tag]:true,caseTop:true});
 part='works';
 {
   const pad=(l,r,n,s)=>slab(l,r,n,s,floor,'works',false);
   pad(45,56,-128,-82);
   // The two doors on the Staff 02 side stay at their surveyed centres.
   // Wide apron turns serve the higher truck door and the shorter exit.
   Z(45,-128,-111.25,floor,-3.8,'perimeter');
   Z(45,-105.75,-99.64,floor,-3.8,'perimeter');
   Z(45,-95.88,-93,floor,-3.8,'perimeter');
   lintel(44.86,45.14,-111.25,-105.75,-4.25,-2.93,'rig');
   lintel(44.86,45.14,-99.64,-95.88,-5.12,-3.8,'rig');
   Z(45,-93,-82,-12.24,floor,'pier');
   rail(45,45.13,-93,-82,floor,'parapet');
   X(-82,45,55,-12.24,floor,'pier');
   rail(45,55,-82.15,-82.02,floor,'parapet');
   item(47.06,-122.89,2.71,7.55,floor,2.63,'container');
   item(54.41,-115.14,2.31,5.14,floor,2.46,'container');
   workSurface('hedge',54.28,-104.7,2.43,4.13,.55);
   pack(52.34,-123.33,2.13,2.87,1.12);
   pack(52.4,-123.44,1.67,1.25,.88,floor+1.12);
   pack(46.07,-91.41,1.61,2.22,1.17);
   pack(48.52,-83.13,2.82,1.38,1.24);
   item(53.77,-91.62,1.28,2.56,floor,.65,'rim');
   for(const z of [-112.98,-94.75])item(45.74,z,.26,.26,floor,6.5,'rig').worksLight=true;
   pad(56,112,-128,-114.6);
   pad(56,87.6,-114.6,-110);pad(92.4,112,-114.6,-110);
   pad(56,79,-110,-85);pad(109.5,112,-110,-85);
   pad(56,112,-85,-82);pad(64,112,-82,-80);
   Z(56,-128,-100.25,floor,-3.8,'perimeter');
   Z(56,-94.75,-88.64,floor,-3.8,'perimeter');
   Z(56,-84.88,-82,floor,-3.8,'perimeter');
   lintel(55.86,56.14,-100.25,-94.75,-4.25,-2.93,'rig');
   lintel(55.86,56.14,-88.64,-84.88,-5.12,-3.8,'rig');
   // The north-facing rail spur reaches beyond the roof of the print
   // hall, beside a smaller truck yard that steps back at its east edge.
   pad(56,81,-161,-128);pad(81,120,-149,-128);pad(112,120,-128,-82);
   X(-128,45,56,floor,-2.9,'perimeter');
   X(-161,56,81,floor,-2.9,'perimeter');
   Z(56,-161,-128,floor,-3.8,'perimeter');
   Z(81,-161,-149,floor,-3.1,'perimeter');
   X(-149,81,120,floor,-3.1,'perimeter');
   Z(120,-149,-82,floor,-3.1,'perimeter');
   for(const x of [58.4,67.7])for(const z of [-151.47,-142.97]){
     item(x,z,.48,.48,floor,5.38,'stripe');
   }
   block('deck',57.44,68.67,-152.38,-141.99,-2.62,-2.37,'visor');
   item(60.31,-147.42,2.37,8.92,floor,2.68,'container');
   pack(66.01,-146.43,1.51,3.51,1.1);
   for(const [x,z,w,d,h] of [[60.88,-156.17,2.16,2.59,1.29],[63.32,-156.17,2.28,2.25,1.1],
     [78.56,-155.64,2.32,5.71,2.48],[83.4,-133.61,1.6,2.12,.77],[107.46,-135.77,1.72,2.37,1.06],
     [105.56,-135.77,1.93,2.14,1.24],[110.07,-144.81,2.48,2.35,1.34],[117.64,-103.55,2.33,2.16,1.37],
     [113.76,-91.44,2.57,2.11,1.31]])pack(x,z,w,d,h);
   freight(65.17,-134.09,8.39,2.72,floor);
   freight(98.42,-143.91,9.26,2.74,floor);
   freight(114.85,-132.67,2.75,8.86,floor);
   item(87.57,-147.21,9.36,2.53,floor,2.59,'container');
   item(92.53,-131.95,7.85,2.68,floor,2.57,'container');
   item(113.68,-116.17,2.21,7.17,floor,2.61,'container');
   item(103.22,-137.58,2.02,4.66,floor,1.52,'parked').caseTop=true;
   item(69.47,-156.87,2.02,4.66,floor,1.52,'parked').caseTop=true;
   for(const [x,z] of [[56.7,-156.64],[80.19,-149.72],[109.4,-148.37],[119.37,-125.46],[119.37,-98.5]])
     item(x,z,.26,.26,floor,6.5,'rig').worksLight=true;
   for(const x of [72.71,75.29])item(x,-160.15,.45,.481,floor,1.52,'rig');
   solid('beam',72.2,75.83,-160.19,-159.97,-7.07,-6.73,'buffer',false);
   // Open apron follows the two loading lanes into the west lift bay.
   // The low exit from Staff 02 opens south of the road. Leave the grass
   // walkable and the inspection arm raised, with room around the truck.
   for(const z of [-88.64,-84.88])X(z,56.03,60.85,floor,-4.77,'hubWall');
   block('deck',56,60.92,-88.76,-84.76,-5.12,-4.77,'cap');
   for(const z of [-100.35,-94.65])item(69.55,z,.67,.59,floor,5.72,'stripe');
   block('deck',68.27,70.83,-100.7,-94.3,-2.7,-2.29,'visor');
   item(68.55,-99.35,.44,.44,floor,1.12,'rig').barrier=true;
   for(const [x,z] of [[61.9,-84.55],[65.52,-85.52],[68.7,-83.7],[77.85,-113.47],[77.87,-120.2]])
     item(x,z,.31,.31,floor,4.25,'palmStem').rounding=.155;
   for(const [x,z] of [[61.64,-89.6],[67.73,-89.6],[69.41,-85.4]])
     item(x,z,.15,.15,floor,.82,'rig').marker=true;
   workSurface('hedge',64.62,-89.75,4.04,.82,.55);
   workSurface('hedge',77.62,-105.92,1.08,5.56,.54);
   // Rail transporter and the electric shuttles sit off their crossing axes.
   const car=(x,z,w,d,h,style)=>Object.assign(item(x,z,w,d,floor,h,'rig'),{vehicle:style});
   car(74,-112.8,3.52,21.4,4.43,'tanker').rounding=.37;
   freight(62.55,-99.52,7.78,2.64,floor);
   car(64,-106,2.95,7.37,3.09,'cargo').rounding=.26;
   car(61.8,-93.12,2.76,4.41,2.32,'tow').rounding=.25;
   for(const z of [-110.7,-106.44,-102.19]){
     item(76.38,z,.24,.24,floor,5.65,'stripe');
   }
   for(const [x,z,w,d,h] of [[58.8,-112.8,2.65,2.44,1.37],[61.49,-112.93,2.4,1.95,1.21],
     [62.2,-119.6,1.9,2.32,1.14],[69.39,-104,2.35,1.65,.88],[77.42,-90,1.33,2.71,1.06],
     [65.12,-84,1.57,1.38,.91],[81.2,-82.26,2.21,1.43,1.31],[107.3,-81.17,2.72,1.75,.87]]){
     pack(x,z,w,d,h);
   }
   item(67.45,-122.79,2.82,6.48,floor,2.6,'container');
   item(68.43,-92.24,3.97,1.52,floor,.72,'rim');
   item(58.08,-104.38,1.83,3.37,floor,.79,'rim');
   for(const [x,z] of [[60,-124],[70.76,-114.1],[69.81,-88.3],[65.46,-100.94]]){
     item(x,z,.26,.26,floor,6.5,'rig').worksLight=true;
   }
   part='eastBridge';
   pad(64,65.5,-80,-54);pad(109.5,112,-80,-54);pad(64,112,-54,-46);
   pad(112,120,-82,-49);
   pad(112,126,-49,-34);
   Z(120,-82,-49,floor,-3.1,'perimeter');
   X(-49,120,126,floor,-3.1,'perimeter');
   Z(126,-49,-34,floor,-3.1,'perimeter');
   X(-34,112,126,floor,-3.1,'perimeter');
   for(const [x,z] of [[113.87,-71.52],[117.71,-54.09],[122.51,-36.14]])pack(x,z,2.36,2.58,1.28);
   item(117.83,-62.92,2.33,7.33,floor,2.58,'container');
   freight(119.76,-46.95,8.24,2.73,floor);
   item(125.39,-41.67,.26,.26,floor,6.5,'rig').worksLight=true;
   item(113.44,-39.21,2.02,4.66,floor,1.52,'parked').caseTop=true;
   // A west annex behind the bank-side gate. The two lateral doorways
   // open onto the lift tracks, not a sealed decorative shell.
   const [, [west,landing], [east]]=transfer;
   pad(55,64,-82,-58.43);
   pad(55,west,-58.43,-55.5);pad(east,64,-58.43,-55.5);
   steps(west,east,-58.43,-55.5,floor,landing,8);
   Z(55,-82,-55.5,-12.12,floor,'pier');rail(55,55.14,-82,-55.5,floor,'parapet');
   Z(55.24,-79.9,-55.63,floor,.86,'plaster');
   for(const [z,b] of [[-79.9,63.32],[-55.64,65.51]]){
     X(z,55.19,57.86,floor,.86,'plaster');
     X(z,62.11,b,floor,.86,'plaster');
     lintel(57.86,62.11,z-.1,z+.1,-3.21,.86,'hubWall');
   }
   block('deck',55.1,65.5,-80,-55.5,.86,1.12,'cap');
   for(const z of [-78.07,-69.47,-61.87,-57.52])
     item(55.92,z,.62,.68,floor,8.31,'stripe');
   for(const z of [-74.76,-60.25])pack(57.17,z,2.16,2.93,1.17);
   pack(57.17,-60.25,1.92,1.56,1.14,floor+1.17);
   item(63.77,-69.17,2.21,6.52,floor,2.56,'container');
   solid('beam',57.26,62.97,-70.06,-68.78,-2.81,-1.63,'hook',false);
   if(!shore){
     X(-46,64,70,-12.12,floor,'pier');rail(64,70,-46.14,-46,floor,'parapet');
   }
   // The footpath from the blue hall drops to the hoist entrance, then
   // down again to the loading apron. Keep the stair mouth free of rail.
   solid('beam',54.875,55.165,-55.73,-49.27,-1.455,-.205,'linkFrame',false);
   for(const z of [-55.44,-49.56])solid('prop',54.875,55.165,z-.17,z+.17,-5.515,-.905,'linkPost',false);
   for(let i=1;i<transfer.length;i++){
     const [a,h]=transfer[i-1],[b,k]=transfer[i],count=Math.ceil(Math.abs(k-h)/.085)||1;
     surface(a,b,-55.5,-49.5,h,'eastSlope',k-h,'x',false);
     if(h!==k){
       const q=solid('deck',a,b,-55.5,-49.5,Math.min(h,k)-.3,Math.max(h,k),'grade',false);
       q.bank=[h,(k-h)/(b-a),0,h,(k-h)/(b-a),0];
     }
     for(let j=0;j<count;j++){
       const x=a+(b-a)*j/count,y=h+(k-h)*(j+.5)/count;
       for(const z of h===k?[-49.56]:[-55.44,-49.56])
         solid('prop',x,x+(b-a)/count,z-.06,z+.06,y-.12,y+1.04,'banister',false).rail=true;
     }
   }
   pack(79.64,-48,2.77,2.03,1.18);
   pack(82.15,-47.8,1.86,1.75,1.25);
   pack(102.1,-48.12,1.29,1.53,1.1);
   freight(93.28,-47.91,8.6,2.72,floor);
   freight(73.8,-47.83,7.86,2.73,floor);
   for(const x of [68,82.8,99.96])workSurface('hedge',x,-53.54,2.26,.78,.49);
   item(67.25,-47.59,2.56,1.52,floor,.69,'rim');
   // Between the loading street and the tanks a low pipe gantry spans
   // the service lanes. Keep the west road and both tank entrances clear.
   pad(70,112,-46,-34);
   Z(70,-46,-34,-12.12,floor,'pier');
   if(!shore)rail(70,70.14,-46,-34,floor,'parapet');
   for(const x of [79.94,95.21,109.74])item(x,-38.8,.41,.49,floor,5.24,'stripe');
   lintel(79.72,109.92,-39.05,-38.55,-3.33,-2.76,'rig');
   item(110.23,-42.97,2.65,4.91,floor,2.55,'container');
   workSurface('hedge',94.57,-38.84,3.11,1.62,.54);
   for(const [x,z,w,d,h] of [[89.66,-42.84,1.69,2.46,1.1],[91.67,-42.82,1.94,2.44,.87],
       [97.28,-36.7,1.74,2.12,1.07]])pack(x,z,w,d,h);
   pack(89.66,-42.92,1.42,1.68,.84,floor+1.1);
   item(70.44,-39.85,.26,.26,floor,6.5,'rig').worksLight=true;
 }
 // North fabrication hall. Two open pressure hulls on different levels
 // let a raid pass beneath the print line or through the shell itself.
 part='printing';
 {
   const roof=1.94;
   // North door loading apron: pallet ramp on the left of the steps,
   // with a short downhill run on the inside. No competing floor at the lip.
   const landing=floor+1.08;
   slab(79,87.6,-110,-106.2,floor,'works',false);
   slab(92.4,95.8,-110,-106.2,floor,'works',false);
   slab(79,95.8,-106.2,-85,floor,'works',false);
   factoryGrade(89.59,92.4,-114.6,-111.1,floor,landing,false);
   steps(87.6,89.59,-114.6,-111.1,floor,landing,6);
   slab(87.6,92.4,-111.1,-109.6,landing,'gallery');
   factoryGrade(87.6,92.4,-109.6,-106.2,landing,floor);
   for(const x of [87.6,92.4]){
     Z(x,-111.1,-109.6,floor,landing,'hubWall');
     rail(x-.052,x+.052,-111.1,-110.12,landing);
   }
   // Keep the stringer outside the ramp. The higher adjacent chord
   // must not catch a foot travelling just inside the painted edge.
   for(let i=0;i<8;i++)solid('wall',92.4,92.424,-114.6+i*.4375,-114.6+(i+1)*.4375,floor,floor+1.08*(i+.5)/8,'gradeLip',false);
   for(const [n,s] of [[-110,-107.2],[-100,-95],[-87.8,-85]])slab(95.8,98.2,n,s,floor,'works',false);
   slab(98.2,109.5,-110,-85,floor,'works',false);
   // Two landings, with nominally 18 cm treads. Keep the lower cross aisle
   // between the two risers open even when the upper walkway is occupied.
   steps(95.8,98.2,-107.2,-100,floor,upper,20);
   steps(95.8,98.2,-95,-87.8,upper,floor,20);
   for(const z of [-99.85,-95.15])X(z,95.8,98.2,floor,upper-.22,'hubWall');
   slab(98.2,109.27,-109.89,-85.11,upper,'gallery');
   slab(82.35,98.2,-100,-95,upper,'gallery');
   for(const [n,s] of [[-109.86,-100],[-95,-85.14]])rail(98.23,98.31,n,s,upper);
   for(const z of [-99.94,-95.06])rail(82.36,95.8,z-.04,z+.04,upper);
   rail(82.37,82.45,-99.96,-95.04,upper);
   for(const x of [82.7,87.41,93.24,98.48])for(const z of [-99.68,-95.32])item(x,z,.38,.42,floor,3.4,'stripe');
   for(const z of [-108.87,-103.6,-91.4,-86.13])item(98.48,z,.38,.42,floor,3.4,'stripe');
   // Three loading bays on the rail side, with the middle leaf held up.
   for(const [x,n,s,h] of [[79.3,-100.25,-94.75,5.68],[109.27,-99,-96,2.89]]){
     Z(x,-110,n,floor,roof,'plaster');
     Z(x,s,-85,floor,roof,'plaster');
     lintel(x-.1,x+.1,n,s,floor+h,roof,'plaster');
   }
   for(const z of [-110,-85]){
     for(const [l,r] of [[79.3,87.6],[92.4,102.55],[105.45,109.27]])X(z,l,r,floor,roof,'plaster');
     lintel(87.6,92.4,z-.1,z+.1,floor+4.73,roof,'plaster');
     lintel(102.55,105.45,z-.1,z+.1,floor+2.88,roof,'hubWall');
   }
   // The cantilever shelters the north freight stairs and ends before
   // the painted east traffic lane. Preserve the actual door planes.
   const eaves={east:3.32,north:4.32};
   block('deck',79.06,109.48+eaves.east,-110.18-eaves.north,-84.82,roof,roof+.38,'cap').eaves=eaves;
   // Open-ended shells. Follow the bore with stepped chords so a shot
   // down the axis clears the end rings and a cross shot hits the skin.
   worksHull(-93.73,-87.69,90,floor,true);
   worksHull(84.75,92.4,-97.5,upper);
   workSurface('workbench',83.89,-106.85,4.21,1.07,1.03);
   workSurface('workbench',83.89,-102.46,3.83,1.04,.99);
   for(const x of [87.65,92.35])rail(x-.06,x+.06,-84.68,-81.86,floor);
   // Long inspection table and a compact gantry printer to its south.
   item(84.48,-90.85,5.61,3.44,floor,1.06,'rig').caseTop=true;
   for(const x of [82.04,86.92])item(x,-90.85,.55,3.449,floor+1.06,2.36,'rig');
   solid('beam',82.24,86.72,-91.47,-90.23,floor+2.69,floor+3.45,'press',false);
   item(84.8,-90.85,1.17,1.05,floor+1.06,.72,'rig');
   for(const [x,z,w,d,h,dy=0] of [[81.64,-94.16,2.24,1.16,1.14],[85.87,-94.17,1.22,1.14,.83],
     [94.16,-105.54,1.83,1.87,1.03],[94.19,-105.49,1.26,1.05,.84,1.03],[94.21,-89.24,1.92,1.32,1.34],
     [85.31,-108.83,2.63,1.44,1.59],[94.31,-102.61,1.43,1.52,.97],[93.65,-92.51,1.38,1.24,1.08]])
     pack(x,z,w,d,h,floor+dy);
   // Manufacture downstairs and a glazed control room facing the elevated line.
   for(const z of [-101.26,-93.74]){
     X(z,98.3,102.5,floor,upper-.2,'roomGlass');
     X(z,105.5,109.27,floor,upper-.2,'hubWall');
   }
   for(const [n,s] of [[-109.87,-106.3],[-103.9,-99.12],[-95.88,-91.1],[-88.7,-85.13]])
     Z(101.29,n,s,upper,upper+3.11,'roomGlass');
   for(const z of [-102.07,-92.93]){
     X(z,101.3,102.72,upper,upper+3.11,'hubWall');
     X(z,105.28,109.27,upper,upper+3.11,'hubWall');
   }
   for(const z of [-104.7,-90.3]){
     item(106.95,z,2.82,1.18,floor,1.04,'desk');
     item(100.53,z,2.01,1.17,floor,1.22,'rig').caseTop=true;
     item(107.31,z,2.62,1.2,upper,.86,'desk');
   }
   for(const [x,z] of [[106.88,-109.18],[106.97,-93.43]])item(x,z,2.72,.97,upper,2.02,'locker');
   item(107.09,-100.72,2.92,1.2,upper,.87,'desk');
   item(108.72,-94.86,.86,1.35,floor,1.54,'rig');
   item(100.12,-99.97,2.2,1.42,floor,1.08,'crate');
   item(100.14,-94.87,1.98,1.22,floor,1.37,'crate');
   // North freight yard. Both staff and production doors have a clear
   // straight approach, while the transfer trolley breaks the sight line.
   item(83.28,-123.72,6.55,2.72,floor,2.68,'container');
   item(101.92,-114.37,2.95,7.37,floor,3.09,'rig').vehicle='cargo';
   item(107.56,-115.1,2.81,6.08,floor,2.81,'container');
   item(82.14,-114.51,2.71,5.81,floor,2.64,'container');
   for(const [x,z,w,d,h] of [[86.22,-113.47,2.41,1.43,1.08],[85.81,-119.26,2.87,1.71,.94],
     [94.56,-113.7,3.1,1.47,1.36],[107.46,-121.94,2.77,2.11,1.14],
     [99.67,-124.71,2.47,1.63,1.17],[92.67,-123.12,1.55,2.09,1.13]])pack(x,z,w,d,h);
   for(const x of [94.81,101.49])item(x,-119.85,.64,1.3,floor,5.79,'rig');
   item(98.18,-119.85,4.42,2.23,floor,.61,'rig').caseTop=true;
   item(98.18,-119.85,3.98,1.92,floor+.61,1.85,'rig');
 }
 // The through rail bay under the crane shares three passages with the
 // assembly floor. The second storey is a loop, reached from both ends.
 part='assembly';
 {
   const roof=1.76,mezz=-1.04;
   const gate=(z,l,r,h)=>lintel(l,r,z-.1,z+.1,floor+h,roof,'hubWall');
   const machine=(tag,x,z,w,d,t,b=floor)=>{
     const q=item(x,z,w,d,b,t,'rig');
     q.factory=tag;if(t<=1.44)q.caseTop=true;
     return q;
   };
   // There is no competing lower support under either stair.
   for(const [l,r] of [[65.5,95.5],[98.3,109.5]])slab(l,r,-80,-54,floor,'works',false);
   for(const [n,s] of [[-80,-77],[-70.5,-63.5],[-57,-54]])slab(95.5,98.3,n,s,floor,'works',false);
   for(const z of [-79.9,-54.1]){
     const northBay=z< -67;
     for(const [l,r] of [[65.5,70.55],[77.45,northBay?87.34:78.04],[105.64,109.5]])X(z,l,r,floor,roof,'plaster');
     gate(z,70.55,77.45,5.82);
     gate(z,102.36,105.64,3.08);
     if(northBay){
       X(z,92.66,102.36,floor,roof,'plaster');
       gate(z,87.34,92.66,4.56);
     }else{
       X(z,81.46,85.75,floor,roof,'plaster');
       X(z,88.55,102.36,floor,roof,'plaster');
       gate(z,78.04,81.46,5.82);
       gate(z,85.75,88.55,2.95);
     }
   }
   Z(109.4,-79.8,-54.2,floor,roof,'plaster');
   for(const [n,s] of [[-79.8,-75.9],[-72.1,-61.9],[-58.1,-54.2]])Z(65.6,n,s,floor,roof,'plaster');
   for(const z of [-74,-60])lintel(65.5,65.7,z-1.9,z+1.9,floor+3.75,roof,'hubWall');
   for(const [n,s] of [[-79.8,-75.9],[-72.1,-68.8],[-65.2,-61.9],[-58.1,-54.2]])
     Z(84,n,s,floor,roof,'plaster');
   for(const z of [-74,-67,-60]){
     const t=z===-67?1.8:1.9;
     lintel(83.9,84.1,z-t,z+t,floor+3.75,roof,'hubWall');
   }
   block('deck',65.5,109.5,-80,-54,roof,roof+.26,'cap');
   // Crane legs sit outside the track. The under-slung compressor leaves
   // over three metres of clearance and has its own overhead shot volume.
   for(const x of [67.18,81.92])for(const z of [-76.95,-70.98,-63.02,-57.05])
     machine('girder',x,z,.56,.68,8.03);
   solid('deck',72.62,75.38,-70.55,-63.45,-4.65,-1.9,'hoist',false);
   for(const z of [-77.62,-56.37])machine('drum',69.36,z,2.14,2.66,1.99);
   machine('controls',78.92,-68,1.01,2.65,1.38);
   machine('drum',79.82,-77.95,2.04,2.41,1.90);
   for(const [x,z,w,d,h] of [[67.57,-67.15,2.49,2.69,1.31],[69.83,-67.22,1.92,1.55,.93],
     [79.48,-63.54,2.64,2.16,1.16],[83.13,-55.6,1.26,1.39,1.55],
     [85.19,-70.25,1.22,1.75,1.04],[85.17,-63.6,1.19,1.67,1.26],
     [90.91,-55.76,3.04,1.76,1.04],[99.7,-78.69,2.16,1.34,1.54],
     [100.37,-55.76,1.66,1.39,.96]])pack(x,z,w,d,h);
   pack(67.42,-67.5,1.61,1.45,.87,floor+1.31);
   pack(85.19,-70.25,1.11,1.53,1.03,floor+1.04);
   // The line from the print shop continues through an open pressure
   // shell. The arms work from the side, keeping the west aisle clear.
   worksHull(-72.38,-61.62,90,floor,true);
   for(const z of [-71.47,-67,-62.53])machine('belt',93.77,z,2.32,3.46,1.07);
   for(const [x,z] of [[94.28,-70.3],[94.27,-63.7]]){
     machine('robot',x,z,1.04,1.03,1.73,floor+1.07);
   }
   machine('motor',93.77,-67,1.77,2.33,1.28,floor+1.07);
   machine('power',85.45,-77.73,1.86,2.18,2.36);
   for(const z of [-69.76,-64.24])for(const x of [96.05,100.68])
     item(x,z,.4,.4,floor,3.4,'stripe');
   // Two opposed stairs reach a single lookout and the blue control suite.
   steps(95.5,98.3,-77,-70.5,floor,upper,22);
   steps(95.5,98.3,-63.5,-57,upper,floor,22);
   slab(95.5,98.3,-70.5,-63.5,upper,'gallery');
   slab(98.3,109.3,-76.5,-57.5,upper,'gallery');
   rail(95.46,95.54,-70.5,-63.5,upper);
   for(const [n,s] of [[-76.5,-70.5],[-63.5,-57.5]])rail(98.31,98.39,n,s,upper);
   for(const z of [-76.45,-57.55]){
     rail(98.3,101.25,z-.04,z+.04,upper);
     X(z,101.25,109.3,upper,mezz,'roomGlass');
     for(const [l,r] of [[101.25,102.55],[105.45,109.3]])X(z,l,r,floor,upper-.2,'plaster');
     lintel(102.55,105.45,z-.1,z+.1,floor+2.75,upper-.2,'hubWall');
   }
   for(const [n,s] of [[-76.45,-68.55],[-65.45,-57.55]])Z(101.25,n,s,floor,upper-.2,'boothGlass');
   lintel(101.15,101.35,-68.55,-65.45,floor+2.76,upper-.2,'hubWall');
   for(const [n,s] of [[-76.45,-73.85],[-70.95,-63.05],[-60.15,-57.55]])
     Z(101.25,n,s,upper,mezz,'roomGlass');
   for(const z of [-72.4,-61.6])lintel(101.15,101.35,z-1.45,z+1.45,upper+2.72,mezz,'hubWall');
   block('deck',101.06,109.3,-76.59,-57.41,mezz,mezz+.22,'visor');
   for(const y of [floor,upper]){
     for(const z of [-73.12,-60.88]){
       machine('bench',108.58,z,1.33,4.19,.88,y);
       machine('stool',107.56,z-Math.sign(z+67)*.98,.66,.67,.982,y);
     }
     item(106.51,-75.95,1.65,.68,y,2.1,'locker');
   }
   machine('power',107.83,-67,1.51,3.14,2.36);
   item(105.86,-67,3.62,1.56,upper,.84,'desk');
   pack(102.05,-69.72,.91,1.42,1.26,upper);
   pack(102.16,-63.5,1.08,1.48,1.02);
 }
 // Filling yard. The two stairsteps have no coincident pavement below
 // them. Both crossovers, including the path under each, stay traversable.
 const tankBlock=solids.length,tankFloor=floors.length,tankArt=art.length;
 part='tanks';
 {
   Z(112,-46,9,floor,-3.1,'perimeter');
   if(shore){
     X(9,70,76,floor,upper-.32,'perimeter');
     X(9,86,112,floor,-3.1,'perimeter');
   }else X(9,70,112,floor,-3.1,'perimeter');
   Z(70,-46,9,-12.12,floor,'pier');
   rail(70,70.14,-46,-43,floor,'parapet');
   rail(70,70.14,-19,9,floor,'parapet');
   const pad=(l,r,n,s)=>slab(l,r,n,s,floor,'tankPad',false);
   // The loaded road climbs to the east drawbridge, above the service
   // road. The lower lane goes under the level span, never into the fill.
   const riseStart=-43,crest=-19,slope=(upper-floor)/(crest-riseStart);
   pad(70,80.6,-46,riseStart);pad(79.8,80.6,riseStart,crest);
   pad(70,80.6,crest,9);
   factoryGrade(70,79.8,riseStart,crest,floor,upper);
   X(crest,70,79.8,floor,upper-.21,'pier');
   slab(70,79.8,crest,9,upper,'tankRoad',false);
   // Blue transporter on the inbound ramp. Leave the kerbside line and
   // the opposing lane clear at the start of the drawbridge approach.
   freight(72.56,-31.4,2.61,8.4,floor+(-31.4-riseStart)*slope,slope);
   // Westbound drawbridge branch z=10..22. The lower service lane
   // remains fenced against the water underneath the open upper turn.
   if(shore){
     rail(70,70.14,crest,-13,upper,'parapet');
     rail(70,70.14,-1,9,upper,'parapet');
   }else rail(70,70.14,crest,9,upper,'parapet');
   for(const [n,s] of [[crest,-13.35],[-10.35,9]])rail(79.66,79.8,n,s,upper,'parapet');
   slab(79.8,80.6,-13.35,-10.35,upper,'tankWalk');
   for(const z of [-13.35,-10.35])rail(79.74,80.6,z-.043,z+.043,upper);
   for(const z of [-8.15,3.46])for(const x of [70.74,79.14])
     Object.assign(item(x,z,.73,.95,floor,3.35,'rig'),{detail:'post',stand:true,noPull:true});
   freight(72.4,4.35,2.73,7.72,upper);
   pack(78.39,3.09,1.61,1.86,1.18,upper);
   pack(78.34,3.09,1.3,1.46,1.02,upper+1.18);
   item(71.62,-44.53,1.86,2.39,floor,.56,'rim');
   item(80.71,-35.64,1.42,3.43,floor,.56,'rim');
   // A planted verge sits down in the gap between the approach slope
   // and the pipe walk. Keep the upper crossover and service lane clear.
   item(80.62,-30.54,1.38,5.63,floor,.47,'rim');
   item(80.20,-20.43,.69,11.76,floor,.47,'rim');
   freight(85.51,-19.14,2.74,7.73,floor);
   pad(80.6,83.6,-46,-3.5);
   pad(80.6,83.6,4.3,9);
   pad(83.6,97.8,-46,9);
   pad(97.8,100.75,-46,-42.6);
   pad(97.8,100.75,-34.8,9);
   pad(100.75,112,-46,9);
   // Cylinder radii are shared by the player, the ray grid and the shell.
   const rig=(x,z,w,d,h,detail)=>Object.assign(item(x,z,w,d,floor,h,'rig'),{detail});
   for(const [i,[x,z]] of [[92.6,-31.5],[91,-18.4],[89,-5.3]].entries()){
     Object.assign(rig(x,z,8.9,8.9,9.6,'reservoir'),{rounding:4.45,drum:i});
   }
   steps(97.8,100.75,-42.6,-34.8,floor,upper,22);
   steps(80.6,83.6,-3.5,4.3,upper,floor,22);
   for(const [x,z] of [[99.275,-34.77],[82.1,-3.53]])rig(x,z,2.94,.063,3.39,'riser');
   const deck=(l,r,n,s)=>slab(l,r,n,s,upper,'tankWalk');
   deck(97.8,100.75,-34.8,-3.5);
   deck(80.6,83.6,-27,-3.5);
   for(const [n,s] of [[-26.4,-23.5],[-13.35,-10.35]]){
     deck(83.6,97.8,n,s);
     for(const z of [n,s])rail(83.6,97.8,z-.044,z+.044,upper);
   }
   for(const [x,n] of [[97.8,-34.8],[83.6,-27]]){
     for(const [a,b] of [[n,-26.4],[-23.5,-13.35],[-10.35,-3.5]])rail(x-.044,x+.044,a,b,upper);
   }
   for(const [n,s] of [[-27,-13.35],[-10.35,-3.5]])rail(80.56,80.64,n,s,upper);
   rail(100.71,100.79,-34.8,-3.5,upper);
   rail(80.6,83.6,-27.04,-26.96,upper);
   rail(97.8,100.75,-3.54,-3.46,upper);
   for(const x of [80.85,100.5]){
     for(const z of [-26.16,-23.74,-18.4,-13.11,-10.59,-4.24])rig(x,z,.28,.32,3.4,'post');
   }
   for(const [x,z] of [[90.8,-26.16],[89.3,-13.11]])rig(x,z,.32,.32,3.4,'post');
   for(const x of [98.05,100.5])rig(x,-34.42,.28,.32,3.4,'post');
   pack(81.11,-18.78,.78,2.04,1.16,upper);
   pack(98.29,-29.56,.72,1.72,1.03,upper);
   pack(100.27,-7.1,.74,1.74,.98,upper);

   // The pump shed occupies the east shoulder, clear of the bridge mouth.
   for(const x of [104.78,111.4])for(const z of [-36.43,-29.55])rig(x,z,.32,.32,4.36,'post');
   block('deck',104.3,111.88,-36.92,-29.06,floor+4.36,floor+4.6,'visor');
   for(const z of [-35.53,-30.43])rig(108.09,z,4.88,1.52,1.81,'pump');
   rig(111.36,-30.75,.54,1.84,2.1,'panel');
   for(const z of [-36.9,-29,-18.4,-7,1.5])rig(101.6,z,.32,.37,6.95,'rack');
   rig(71.48,-38,.24,.24,6.2,'light');
   for(const z of [-13.98,1.22])item(70.39,z,.24,.24,upper,6.2,'rig').detail='light';
   for(const z of [-33.2,-14.8,2.48])rig(110.87,z,.24,.24,6.2,'light');
   // The portal is a real overhead obstruction when firing from a high deck.
   solid('beam',80.3,94.8,-39.23,-38.77,floor+4.32,floor+5.3,'portal',false);
   for(const x of [80.5,94.6])rig(x,-39,.4,.4,5.24,'post');
   rig(106.86,-12.32,2.77,5.52,2.22,'flatbed');
   for(const [x,z,w,d,h] of [[83.9,-32.62,1.65,2.4,1.18],[83.92,-30.58,1.65,1.58,.94],
      [76.84,1.91,1.47,1.54,1.44],[77.39,3.82,2.28,1.47,1.65],
      [88.5,1.16,2.43,1.31,1.21],[90.52,1.15,1.38,1.32,.88],
      [106.75,-27.1,2.1,2.41,1.57],[109.1,-27.1,2.24,2.4,2.26],
      [106.79,-17.9,2.26,1.61,1.22],[108.65,-2,2.03,1.86,1.36],
      [96.45,-21.52,1.32,1.53,1.32]])pack(x,z,w,d,h);
   item(108.63,-6.38,2.67,6.34,floor,2.68,'container');
   for(const [x,z,w,d] of [[109.3,-20.1,2.36,4.59],[109.31,4.64,2.36,5.44]])
     item(x,z,w,d,floor,.64,'rim');
 }
 // Keep the draw lists in local metres. Move every wall, rail, stair
 // and deck together, including the invisible ray-only supports.
 const worldArt=art.slice();
 for(let j=startArt;j<art.length;j++){
   const local={...art[j]};
   if(art[j].x1==null)worldArt[j]=(j<tankArt?factory:tanks).move({...local});
   art[j]=local;
 }
 for(let j=startBlock;j<solids.length;j++)(j<tankBlock?factory:tanks).move(solids[j]);
 for(let j=startFloor;j<floors.length;j++)(j<tankFloor?factory:tanks).move(floors[j]);
 return {staffGate,staffOne,art,worldArt,factory,tanks,bridgeDeck,transfer,approach,shoulders,parcels,grades,flights,level,zone,spanEnd,spanStart,cable,river,lineAt,docks,southSpan,multilevel,inNorth,inWorks,shore,top:northLimit,right:eastLimit};
}
