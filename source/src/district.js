'use strict';
// The hard raid opens three cuts in the north parapet. All elevations are
// world heights, so the two side approaches meet the old grade exactly.
function createNorthDistrict(zones,{begin,solid,surface,flight,roadY,shore}){
 const first=zones.length;
 for(const [name,tone] of [
   ['中控桥','#ffb65b'],['中控桥 · 桥下','#70d2df'],['中控 · 门厅','#ffcb71'],
   ['宿舍楼 · 庭院','#f2bc86'],['宿舍楼 · 一楼','#ffd3aa'],['宿舍楼 · 二楼','#ffbe8d'],
   ['宿舍沙地','#e4c589'],['牢区沙地','#e4c589'],['二员 · 员工通道','#88dedc'],
   ['二员 · 检查站','#8ce4d8'],['宿舍滨岸','#f2bc86'],['中控 · 二楼','#e69e80'],['二员 · 黄管','#fbd167'],['中控桥 · 上层','#ffc877'],['中控 · 滑索','#ffda78'],
   ['工业区 · 货运道','#ffd384'],['工业区 · 打印室','#ffd384'],['打印室 · 二楼','#ffe398'],
   ['工业区 · 吊装室','#ffbe6b'],['工业区 · 组装室','#ffbe6b'],['组装室 · 二楼','#ffda89'],
   ['工业区 · 装卸场','#ecbc77'],['罐装区 · 南场','#95dedf'],['罐装区 · 检修桥','#7aeeec'],
   ['工业区 · 东桥','#9adce4']
 ])zones.push({name,tone});
 const floor=-8,upper=-4.4,low=-10.6,high=-5.4;
 function southSpan(x,z){return z>=-60&&z<=-56.42&&Math.abs(x)<11.32}
 // Two mouths east of Staff 02 and a return bridge over the canal.
 function inWorks(x,z){
   if(x>112||x<55||z< -128||z>9)return false;
   if(z<=-82)return x>=56;
   if(z<=-46)return x>=64||z>=-55.5&&z<=-49.5&&x>55;
   return x>=70;
 }
 function multilevel(x,z){
   if(x>=56)return x>=79&&x<=109.5&&z>=-110&&z<=-85||
     x>=95.5&&x<=109.5&&z>=-77&&z<=-57||
     x>=80.5&&x<=100.9&&z>=-42.6&&z<=4.3;
   return x>=-52.1&&x<=-23&&z>=-112.1&&z<=-85.9||
          Math.abs(x)<=11.33&&z>=-117&&z< -56.4;
 }
 function level(x,z,y){
   if(!multilevel(x,z))return 1;
   if(x>=56){
     const incline=z< -82?x>=95.8&&x<=98.2:z< -46?x<=98.3:z<=-34.8||z>=-3.5;
     return y>=(incline?-6.2:upper-.13)?2:1;
   }
   if(x< -23){
     if(x>=-33.4)return y>=upper-.13?2:1;
     return y>=(x>=-36.2?-6.2:upper-.13)?2:1;
   }
   const u=Math.abs(x);
   if(z<=-98.7)return y>=(z> -109&&u>=6.1&&u<=8.55?-6.2:upper-.13)?2:1;
   if(u<=2.81&&z>=-100.25)return y>=upper-.16?2:1;
   if(u<=11.3&&(z>=-87&&z<=-83.8||southSpan(x,z)))return y>=(upper+(z< -60?floor:roadY(x)))*.5?2:1;
   return 1;
 }
 function zone(x,z,y){
   if(x>=56||x>55&&z>=-55.5&&z<=-49.5){
     if(x<64&&z> -82)return first+24;
     if(z>=-46)return first+(level(x,z,y)===2?23:22);
     if(z>=-80&&z<=-54&&x>=65.5&&x<=109.5)return first+(x<84?18:level(x,z,y)===2?20:19);
     if(z>=-110&&z<=-85&&x>=79&&x<=109.5)return first+(level(x,z,y)===2?17:16);
     return first+(z< -110||z> -54?21:15);
   }
   if(z> -82&&x>22)return first+12;
   if(x> -12&&level(x,z,y)===2)return first+(z< -98.7?11:z< -89.8?14:13);
   if(z> -82)return first+(x< -21?10:y< -8.6||Math.abs(x)>3.68?1:0);
   if(x< -23)return first+(level(x,z,y)===2?5:
     x<=-40&&x>=-52&&z>=-112&&z<=-86||x>=-31&&z>=-110&&z<=-102?4:3);
   if(x< -9)return first+6;
   if(x<=10)return first+(z< -99?2:0);
   return first+(x<34?7:z< -94?9:8);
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
 function item(x,z,w,d,b,h,c='crate'){
   const q=block('prop',x-w/2,x+w/2,z-d/2,z+d/2,b,b+h,c);
   if(['bed','bench','desk','bales','trunk','rock','rim','seat','cart','hub'].includes(c))q.caseTop=true;
   if(c==='rim'&&part!=='dorm'&&!(part==='westLink'&&x< -35&&z< -65)){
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
 function steps(l,r,n,s,a,b,count){
   flight(l,r,n,s,a,b,count,'z','northStep',false);
   flights.push({part,l,r,n,s,a,b,count});
   // A solid skirt on each rise prevents movement into the closed stringer.
   // On top, the shared continuous floor takes priority over the risers.
   const dz=(s-n)/count;
   for(let i=0;i<count;i++){
     const h=a+(b-a)*(i+.5)/count;
     for(const x of [l,r]){
       const rail=solid('prop',x-.045,x+.045,n+i*dz,n+(i+1)*dz,Math.min(a,b),h+1.04,'banister',false);
       rail.rail=true;
     }
   }
 }
 // The upper passenger bridge has transverse stairs at both landings.
 // Real sloping support and solid riser skirts share the same dimensions.
 function northBridgeFlight(sign,edgeX,z1,z2,lowEnd,count,paint){
   const a=2.75*sign,b=edgeX*sign,t=(b-a)/count;
   flight(Math.min(a,b),Math.max(a,b),z1,z2,sign<0?lowEnd:upper,sign<0?upper:lowEnd,count,'x','northStep',false);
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
 // The service pontoon runs under the pedestrian crossing. The two stair
 // returns meet the same promenade at the mouths of the two sand lanes.
 slab(-21,22,-76,-60,low,'trench');
 for(const [l,r] of [[-21,-14],[-10,10],[14,22]]){
   slab(l,r,-82,-76,low,'trench');
   X(-82,l,r,low,floor,'pier');
 }
 for(const l of [-14,10])steps(l,l+4,-82,-76,floor,low,16);
 for(const x of [-21,22])rail(x-.058,x+.058,-82,-60,low,'guard');
 X(-60,-21,-17,low-1,low,'pier');
 for(const l of [-17,7])for(let x=l;x<l+10;x+=2)X(-60,x,x+2,low-1,roadY(x+1)-.4,'pier');
 for(const x of [-7,5])X(-60,x,x+2,low-1,floor-.4,'pier');
 X(-60,-5,5,low-1,floor-.01,'pier');
 X(-60,17,22,low-1,high,'pier');
 slab(-3.65,3.65,-82,-60,floor,'track');
 for(const [l,r] of [[-21,-14],[-10,-3.65],[3.65,10],[14,22]])rail(l,r,-82.08,-81.92,floor,'guard');
 for(const [x,z] of [[-16,-67],[-6.65,-72.43],[7.8,-66.4],[17.6,-72.3]])pack(x,z,2.5,1.86,1.33,low);
 for(const f of [-1,1]){
   const x=3.65*f;
   rail(x-.055,x+.055,-82,-60,floor,'guard');
   for(const z of [-65.4,-76.6])item(f*2.63,z,.77,1.18,low,2.4,'pier');
   for(const z of [-62.32,-72.68,-80.43,-85.37])item(f*2.19,z,.58,1.1,floor,3.4,'pier');
 }
 pack(-2.15,-67.78,1.76,2.05,1.42);
 pack(2,-76.84,1.68,1.57,1.04);
 slab(-2.75,2.75,-89.75,-60.1,upper,'track');
 for(const f of [-1,1]){
   const x=f*2.719;
   for(const [n,s] of [[-89.75,-87],[-83.8,-60.1]]){
     const b=solid('prop',x-.049,x+.049,n,s,upper,upper+1.04,'guard',false);
     b.rail=true;
   }
   northBridgeFlight(f,11,-87,-83.8,floor,21,0x89283e);
 }
 // Alternating freight creates angled cover without sealing either level.
 pack(1.75,-80.43,1.61,1.67,1.69,upper);
 pack(1.95,-82.015,1.15,1.31,.85,upper);
 pack(-1.71,-66.64,1.68,2.12,1.36,upper);
 pack(-1.98,-66.73,1.16,1.41,1.11,upper+1.36);
 pack(-1.45,-68.41,1.11,1.24,.85,upper);
 solid('deck',-3.38,3.38,-81.18,-63.58,upper+3.86,upper+4.11,'cap',false);
 // Separate motion controls keep the two boarding points usable in both
 // directions. Only the narrow path followed by the rider is legal in air.
 const cable={
   x:0,n:-100.2,s:-88,duration:2.15,
   near(p){
     if(Math.abs(p.y-upper)>.11||Math.abs(p.x)>.99)return 0;
     if(Math.hypot(p.x,p.z-this.n)<1.91)return -1;
     return Math.hypot(p.x,p.z-this.s)<1.91?1:0;
   },
   mount(p,dir){
     const target=dir<0?this.n:this.s;
     p.ride={crossing:true,dir,time:dir<0?this.duration:0,
       anchor:target,dx:p.x,dz:p.z-target,join:Math.hypot(p.x,p.z-target)/4.6};
     p.ride.span=p.ride.join;
     p.prone=p.onGround=false;p.peek=null;p.vx=p.vy=p.vz=0;
   },
   lift(t){return 1.04*(4*t*(1-t))},
   contains(x,y,z){
     if(Math.abs(x)>.025||z<this.n-.01||z>this.s+.01)return false;
     return Math.abs(y-upper-this.lift((this.s-z)/(this.s-this.n)))<.034;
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
     p.x=this.x;p.z=this.s+(this.n-this.s)*t;p.y=upper+this.lift(t);
     if(r.time===0||r.time===this.duration){p.ride=null;p.onGround=true}
   }
 };
 part='span';
 slab(-2.75,2.75,-60.1,-56.5,upper,'track');
 rail(-2.75,2.75,-56.56,-56.45,upper,'parapet');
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
 // A riverside concourse meets the residential entrance. It used to be
 // a narrow glazed box. Its broad apron now wraps the west watch post.
 part='westLink';
 slab(-55,-27,-74,-60,low,'quay');
 solid('prop',-32.33,-32.13,-61.845,-61.555,low,-6.71,'rig',false);
 rise(-55,-27,-82,-74,floor,low);
 Z(-55,-82,-60,low-.1,floor+2.4,'perimeter');
 X(-60,-55,-53,low-.1,low+3,'perimeter');
 rail(-27.1,-26.92,-74,-60,low,'guard');
 for(let i=0;i<12;i++){
   const z=-82+i*2/3,b=floor-(i+.5)*2.6/12;
   const q=solid('prop',-27.07,-26.93,z,z+2/3,b-.28,b+1.02,'banister',false);
   q.rail=true;
 }
 for(const [x,z,w,d,h] of [[-51.9,-70.8,3.4,4.4,.78],[-42.1,-69.66,2.7,2.69,.77],
     [-33.9,-68.78,2.84,2.7,.82],[-48.9,-63,3.8,1.92,.81]])item(x,z,w,d,low,h,'rim');
 for(const x of [-52.1,-44.2,-35.72]){
   item(x,-73.33,.32,.32,low,5.92,'rig');
   item(x,-66.68,.31,.31,low,4.51,'rig');
 }
 item(-39.1,-66.85,3.1,.82,low,.59,'bench');
 item(-51.85,-67.95,3.45,.75,low,.57,'bench');
 pack(-31.91,-63.8,1.71,2.25,1.19,low);
 pack(-38.33,-71.2,2.27,1.38,1.39,low);
 // Three exposed thermal conduits. The narrow metal walk strips meet
 // the crown of the pipes and keep the joins safe to sprint across.
 part='eastLink';
 slab(46.5,52.5,-74,-60,high,'pipes',false);
 solid('prop',52.06,52.38,-60.335,-60.065,high,-3.012,'rig',false);
 rise(46.5,52.5,-82,-74,floor,high);
 for(const x of [46.52,52.48])for(let i=0;i<11;i++){
   const z=-82+2*i,b=high-2.6*Math.max(0,(-75-z)/8);
   const q=solid('prop',x-.05,x+.05,z,z+2,b-.48,b+.46,'banister',false);q.rail=true;
 }
 // Sample the same triangular sand surface for physics, hits and geometry.
 // Low ripples escape the footprints of the old straight perimeter seams.
 const banks=[];
 function sand(l,r){
   const n=-117,s=-82,v=surface(l,r,n,s,floor,'sand',0,'z',false);
   const rows=s-n,cols=r-l,W=cols+1,H=new Float32Array(W*(rows+1));
   const hills=l<0?[[-17.6,-111.05,4.68,4.6,1.21],[-18.9,-94.3,4.04,5.4,.93],
     [-12.75,-99.2,3,5.65,.74]]:[[15.6,-91.4,4.94,5.75,1.32],[27.4,-91.5,6.1,5.4,1.45],
     [24.4,-109,6.52,5.83,1.68],[15.2,-110,4,4.52,1.04],[30.46,-101.9,3.43,4.43,1.03]];
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
     const x=l+i,z=n+j;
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
 function sandY(x,z){return (x<0?banks[0]:banks[1]).elevation(x,z)}
 // North bank. The two sandy approaches pass the control lobby on opposite sides.
 part='sand';
 for(const [l,r,style] of [[-55,-23,'pavers'],[-23,-9,'sand'],[-9,10,'apron'],[10,34,'sand'],[34,56,'industrial']]){
   if(style==='sand')sand(l,r);
   else if(l!==-55)slab(l,r,-117,-82,floor,style);
   else{
     // Cut out both external stair runs rather than leaving a walkable
     // floor under them. There is a real passage below the mid landing.
     slab(-55,-36.2,-117,-82,floor,style);
     for(const [n,s] of [[-117,-109],[-101,-97],[-89,-82]])slab(-36.2,-33.4,n,s,floor,style);
     slab(-33.4,-23,-117,-82,floor,style);
   }
 }
 X(-117,-55,56,floor,floor+4.9,'perimeter');
 if(shore){
   Z(-55,-117,-102,floor,floor+4.2,'perimeter');
   Z(-55,-96,-82,floor,floor+4.2,'perimeter');
 }else Z(-55,-117,-82,floor,floor+4.2,'perimeter');
 // The south lip of the bank looks over the channel. Leave a view through
 // from both ramps, with low railings interrupted by short concrete screens.
 for(const [l,r] of [[-27,-21],[22,46.5],[52.5,56]]){
   rail(l,r,-82.07,-81.93,floor,'guard');
   X(-82,l,r,-12.2,floor-.035,'pier');
 }
 for(const [l,r] of [[-26.98,-24.25],[22,25.5],[30.6,34.84],[40.2,45.99],[53.2,56]])
   X(-81.93,l,r,floor,floor+1.86,'perimeter');
 // The centre lanes lead through wind-shaped dunes. Keep the approaches
 // to both bridge staircases and the station-side emergency lane open.
 for(const [x,z,w,d,t,c] of [
   [-19.6,-88.6,3.7,2.12,.84,'rim'],[-12.53,-96.56,2.2,3.6,1.34,'crate'],
   [-18.26,-108.4,2.8,2.15,1.16,'rock'],[-12.8,-112.43,2.61,1.97,1.48,'rock'],
   [-20.48,-99.74,2.17,4.2,.81,'rim'],[-16.27,-102.76,4.31,1.14,1.18,'bales'],
   [15.46,-86,3.25,1.64,.72,'rim'],[26.9,-91.31,3.45,2.6,1.03,'rock'],
   [14.62,-102.38,2.31,3.32,1.56,'crate'],[24.78,-109.93,3.38,2.32,.83,'rock'],
   [30.7,-97.65,1.89,2.43,1.21,'crate'],[14.18,-113.28,2.1,1.47,1.1,'bales'],
   [22.86,-101.82,4.46,.93,1.12,'bales'],[31.3,-112.28,1.14,3.65,1.6,'break'],
   [20.5,-89.1,2.28,1.74,1.56,'crate'],[27.81,-105.6,2.21,1.94,2.16,'crate'],
   [30.96,-86.59,5.33,2.53,2.61,'container'],[12.58,-94.33,1.1,4.32,1.53,'break']
 ]){
   const base=sandY(x,z);
   item(x,z,w,d,Math.max(floor-.12,base-.52),t+Math.min(.52,base-floor+.12),c);
 }
 for(const [x,z] of [[-21,-93],[-15.13,-98.34],[-21.5,-113.72],[15.42,-94.57],
    [20.8,-105.15],[32.5,-102.25],[24.86,-86.4],[17.63,-113.8]])
   item(x,z,.48,.48,sandY(x,z)-.04,5.36,'palmStem');
 // The western fabric sunshades follow the path to the apartments.
 for(const [x,z] of [[-21.77,-102.6],[-15.6,-105.05],[-21.48,-108.61],[-17.9,-114.66],[-12.06,-107.32]])
   item(x,z,.24,.24,sandY(x,z),5.03,'rig');
 // Ground-level glazed entrance. A pair of side stairs leads to the
 // dispatch gallery and the cable platform above the porte-cochere.
 part='hub';
 const hubRoof=-.54;
 for(const [x,a,b] of [[-9,-8.55,-6.1],[10,6.1,8.55]]){
   Z(x,-117,-112.33,floor,hubRoof,'plaster');
   Z(x,-108.96,-105.82,floor,hubRoof,'plaster');
   lintel(x-.1,x+.1,-112.33,-108.96,floor+2.93,hubRoof,'hubWall');
   steps(a,b,-108.95,-101.8,floor,upper,21);
   wall(a,b,-101.93,-101.81,floor,upper-.31,'pier');
 }
 // The bronze central pair are separated from the rising stairs by solid
 // cheeks. The glass in the meeting rooms stops at the upper landing.
 for(const f of [-1,1]){
   Z(6*f,-108.95,-101.8,floor,upper-.2,'plaster');
   Z(5.99*f,-108.95,-104.92,upper,hubRoof,'glass');
   Z(5.99*f,-104.92,-101.8,upper,hubRoof,'plaster');
   Z(4.56*f,-108.61,-104.11,floor,upper-.2,'plaster');
   X(-104.11,f<0?-6:3.07,f<0?-3.07:6,floor,upper-.2,'glass');
   item(4.095*f,-104.98,.59,.55,floor,1.21,'pier');
   solid('wall',f*5.217-.036,f*5.217+.036,-104.248,-101.662,floor,upper-.35,'hubWall',false);
   solid('prop',f*4.876-.23,f*4.876+.23,-103.55,-102.81,floor,floor+1.27,'pier',false);
 }
 lintel(-3.07,3.07,-104.21,-104.01,-5.06,upper-.2,'hubWall');
 // A continuous deck with two full-width cutouts for the stair runs.
 slab(-9,10,-117,-108.95,upper,'gallery');
 slab(-6.1,6.1,-108.95,-101.8,upper,'gallery');
 slab(-8.65,8.65,-101.8,-98.75,upper,'gallery');
 for(const [l,r] of [[-9,-6.1],[6.1,10]])X(-108.95,l,r,upper,hubRoof,'glass');
 for(const x of [-8.64,8.64])rail(x-.045,x+.045,-101.8,-98.75,upper);
 for(const f of [-1,1]){
   item(f*5.34,-100.04,.59,.88,floor,3.4,'pier');
   item(f*5.61,-115.56,3.73,1.14,floor,.91,'seat');
   item(f*4.58,-113.38,2.42,1.37,upper,.96,'desk');
   Z(f*2.49,-117,-113.5,upper,hubRoof,'timber');
   Z(f*2.49,-110.75,-108.76,upper,hubRoof,'glass');
   X(-108.76,f<0?-5.98:2.49,f<0?-2.49:5.98,upper,hubRoof,'glass');
 }
 // North wall closes above the original low parapet.
 X(-116.88,-9,10,floor+4.88,hubRoof,'hubWall');
 block('deck',-9.35,10.35,-117.19,-108.58,hubRoof,hubRoof+.28,'cap');
 block('deck',-6.22,6.22,-108.58,-101.41,hubRoof,hubRoof+.28,'cap');
 for(const [l,r] of [[-6.1,-2.4],[2.4,6.1]])X(-101.82,l,r,upper,hubRoof,'glass');
 lintel(-2.4,2.4,-101.92,-101.72,upper+3.07,hubRoof,'hubWall');
 item(.05,-112.51,5.36,1.22,floor,1.11,'desk');
 item(-3.86,-103.22,1.78,1.22,upper,1.43,'crate');
 item(4.34,-102.94,1.46,1.3,upper,1.01,'crate');
 item(4.66,-102.86,.79,.84,upper+1.01,.61,'crate');
 for(const x of [-7.24,7.24])item(x,-92.27,2.25,3.74,floor,.78,'rim');
 pack(-4.18,-89.71,2.19,1.67,1.08);
 pack(-4.53,-89.67,1.43,1.59,1.02,floor+1.08);
 pack(6.23,-97.73,2.04,1.66,1.13);
 // Vehicle's collision volume follows the lower bonnet and the cabin;
 // no full-height box covers the hood or the foot clearance at the back.
 for(const [l,r,y,h] of [[.37,4.94,0,.92],[.98,4.38,.92,1.27],[1.4,3.97,1.27,1.49]]){
   const b=solid('prop',l,r,-97.07,-95.16,floor+y,floor+h,'taxi',false);
   b.caseTop=true;
 }
 // Keep the axis of the lower path clear between the two upper landings.
 for(const x of [-5.29,-2.46,2.46,5.29]){
   const q=item(x,-91.28,.714,.714,floor,.805,'bollard');
   q.rounding=.357;q.caseTop=true;
 }
 // Staff store on the canal bank. The pipe, the sand and the loading dock
 // each have their own exit. Four players can deploy inside the central aisle.
 part='staff';
 {
   const top=floor+4.05;
   const rack=(x,z,w,d)=>Object.assign(item(x,z,w,d,floor,2.45,'rig'),{staffRack:true});
   const cabinet=(x,z,w,d,h)=>Object.assign(item(x,z,w,d,floor,h,'rig'),{staffBox:true,caseTop:true});
   const storeWall=(l,r,n,s)=>wall(l,r,n,s,floor,top,'hubWall');
   for(const z of [-94,-83.65]){
     for(const [l,r] of [[40.5,48.15],[50.85,54.1]])storeWall(l,r,z-.1,z+.1);
     lintel(48.15,50.85,z-.1,z+.1,floor+2.84,top,'hubWall');
   }
   for(const [n,s] of [[-94,-89.9],[-87,-83.65]])storeWall(40.5,40.7,n,s);
   lintel(40.5,40.7,-89.9,-87,floor+2.84,top,'hubWall');
   for(const [n,s] of [[-94,-88.15],[-85.25,-83.65]])storeWall(53.9,54.1,n,s);
   lintel(53.9,54.1,-88.15,-85.25,floor+2.84,top,'hubWall');
   item(40.252,-91.41,.487,.886,floor,4.04,'rig');
   block('deck',40.35,54.3,-94.42,-83.32,top,top+.38,'cap');
   rack(45.81,-85.87,1.39,3.65);
   rack(53.12,-90.48,1.39,4.37);
   item(43.4,-93.19,3.88,1.17,floor,1.02,'desk');
   cabinet(46.46,-91.77,1.37,1.36,1.07);
   cabinet(42.21,-85.97,1.85,1.31,.97);
   item(52.15,-84.36,.65,.59,floor,1.36,'rig').staffLamp=true;
   // The chicane outside the north door has a cross-fire lane through its middle.
   for(const [x,z,w,d,h] of [[43.77,-98.57,3.65,.84,1.07],[52.97,-98.57,3.67,.84,1.07],
     [39.56,-95.3,2.84,.79,.91]])cabinet(x,z,w,d,h);
   item(36.64,-85.53,4.14,2.87,floor,.69,'rim');
   item(35.42,-91.27,1.07,4.16,floor,.98,'bales');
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
   rail(-33.42,-23,-97.045,-96.955,upper);
   rail(-23.045,-22.955,-102,-97,upper);
   rail(-31.045,-30.955,-102,-101,upper);
   rail(-52.045,-51.955,-102,-96,upper);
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
         inset(-49.54,z(3.87),3.92,1.2,b,.95,'seat');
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
   inset(-27.65,-109.15,4.1,1.12,floor,.97,'seat');
   item(-29.32,-103.9,1.82,1.14,floor,.9,'desk');
   item(-29.02,-108.04,3.15,2.31,upper,.69,'bed');
   item(-29.62,-102.88,2.13,1.2,upper,.87,'desk');
   item(-24.1,-108.99,1.72,1.24,upper,2.5,'locker');
   item(-29.59,-97.8,2.06,.84,upper,.54,'bench');
   for(const [x,z,w,d] of [[-28.53,-94,3.95,3.95],[-43.9,-114.9,5.12,1.75],[-48,-84.3,5,1.62]]){
     item(x,z,w,d,floor,.76,'rim');
     inset(x,z,.37,.37,floor+.76,4.3,'tree');
   }
   item(-28.72,-90.46,3.58,.83,floor,.56,'bench');
   pack(-37.87,-84.17,2.04,1.47,1.33);
   pack(-26,-113.8,2.02,1.87,1.35);
   inset(-24.64,-89.89,2.06,4.52,floor,1.6,'shuttle');
   inset(-50.05,-96.48,2.94,.62,upper,.89,'flowers');
   inset(-24.33,-97.38,2.01,.62,upper,.89,'flowers');
   inset(-38.04,-103.42,1.78,1.04,floor,2.27,'dispenser');
 }
 // EAST WORKS. Pavement and collision both reach the edges of the
 // halls. Their stair openings are cut in each hall's own floor plan.
 part='works';
 {
   const pad=(l,r,n,s)=>slab(l,r,n,s,floor,'works',false);
   pad(56,112,-128,-110);
   pad(56,79,-110,-85);pad(109.5,112,-110,-85);
   pad(56,112,-85,-82);pad(64,112,-82,-80);
   Z(56,-128,-100.25,floor,-3.8,'perimeter');
   Z(56,-94.75,-88.64,floor,-3.8,'perimeter');
   Z(56,-84.88,-82,floor,-3.8,'perimeter');
   lintel(55.86,56.14,-100.25,-94.75,-4.25,-2.93,'rig');
   lintel(55.86,56.14,-88.64,-84.88,-5.12,-3.8,'rig');
   X(-128,56,112,floor,-2.9,'perimeter');
   Z(112,-128,-82,floor,-3.1,'perimeter');
   X(-82,56,64,-12.24,floor,'pier');rail(56,64,-82.15,-82.02,floor,'parapet');
   // Rail tanker, load dock and a short electric tow unit. Each chassis
   // sits inside its own footprint. The three cross-streets stay open.
   const car=(x,z,w,d,h,style)=>Object.assign(item(x,z,w,d,floor,h,'rig'),{vehicle:style});
   car(74,-117.82,3.46,14.8,4.2,'tanker').rounding=.37;
   car(64,-106,2.95,7.37,3.09,'cargo').rounding=.26;
   car(61.8,-91.92,2.76,4.41,2.32,'tow').rounding=.25;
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
   Z(112,-82,-46,floor,-3.1,'perimeter');
   for(const [n,s] of [[-82,-55.5],[-49.5,-46]]){
     Z(64,n,s,-12.12,floor,'pier');rail(64,64.14,n,s,floor,'parapet');
   }
   X(-46,64,70,-12.12,floor,'pier');rail(64,70,-46.14,-46,floor,'parapet');
   // The factory end of the transfer bridge is 2.6 m lower than the
   // blue hall approach. One continuous ramp (and ray-only deck strips)
   // joins the two. The short guard sections follow the same slope.
   solid('beam',54.875,55.165,-55.73,-49.27,-1.455,-.205,'linkFrame',false);
   for(const z of [-55.44,-49.56])solid('prop',54.875,55.165,z-.17,z+.17,-5.515,-.905,'linkPost',false);
   const grade=x=>roadY(55)+(floor-roadY(55))*(x-55)/9;
   surface(55,64,-55.5,-49.5,grade(55),'eastSlope',floor-grade(55),'x',false);
   for(let i=0;i<30;i++){
     const a=55+i*.3,h=grade(a+.15);
     solid('deck',a,a+.3,-55.5,-49.5,h-.31,h,'grade',false);
     for(const z of [-55.44,-49.56])solid('prop',a,a+.3,z-.06,z+.06,h-.12,h+1.04,'banister',false).rail=true;
   }
   pack(79.64,-48,2.77,2.03,1.18);
   pack(82.15,-47.8,1.86,1.75,1.25);
   pack(102.1,-48.12,1.29,1.53,1.1);
   item(93.28,-47.91,6.3,2.72,floor,2.52,'container');
   item(67.25,-47.59,2.56,1.52,floor,.69,'rim');
   part='tanks';
   Z(112,-46,9,floor,-3.1,'perimeter');
   if(shore){
     X(9,70,76,floor,-3.1,'perimeter');
     X(9,86,112,floor,-3.1,'perimeter');
   }else X(9,70,112,floor,-3.1,'perimeter');
   Z(70,-46,9,-12.12,floor,'pier');
   rail(70,70.14,-46,9,floor,'parapet');
 }
 // North fabrication hall. Two open pressure hulls on different levels
 // let a raid pass beneath the print line or through the shell itself.
 part='printing';
 {
   const roof=1.94;
   slab(79,95.8,-110,-85,floor,'works',false);
   for(const [n,s] of [[-110,-107.2],[-100,-95],[-87.8,-85]])slab(95.8,98.2,n,s,floor,'works',false);
   slab(98.2,109.5,-110,-85,floor,'works',false);
   // Two landings, with nominally 18 cm treads. Keep the lower cross aisle
   // between the two risers open even when the upper walkway is occupied.
   steps(95.8,98.2,-107.2,-100,floor,upper,20);
   steps(95.8,98.2,-95,-87.8,upper,floor,20);
   for(const z of [-100.05,-94.95])X(z,95.8,98.2,floor,upper-.22,'hubWall');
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
   block('deck',79.06,109.48,-110.18,-84.82,roof,roof+.38,'cap');
   // Open-ended shells. Follow the bore with stepped chords so a shot
   // down the axis clears the end rings and a cross shot hits the skin.
   for(const [l,r,z,b] of [[81.63,87.43,-104.38,floor],[84.75,92.4,-97.5,upper]]){
     for(const f of [-1,1])for(const [a,c,u,v] of [[0,.39,1.4,1.74],[.39,2.07,1.65,1.947],[2.07,2.52,1.36,1.706],[2.52,2.8,.93,1.39]]){
       solid('wall',l,r,z+(f>0?u:-v),z+(f>0?v:-u),b+a,b+c,'printHull',false);
     }
     solid('beam',l,r,z-1.05,z+1.05,b+2.8,b+3.175,'printHull',false);
   }
   // Long inspection table and a compact gantry printer to its south.
   item(84.48,-90.85,5.61,3.44,floor,1.06,'rig').caseTop=true;
   for(const x of [82.04,86.92])item(x,-90.85,.55,3.449,floor+1.06,2.36,'rig');
   solid('beam',82.24,86.72,-91.47,-90.23,floor+2.69,floor+3.45,'press',false);
   item(84.8,-90.85,1.17,1.05,floor+1.06,.72,'rig');
   for(const [x,z,w,d,h,dy=0] of [[81.64,-94.16,2.24,1.16,1.14],[85.87,-94.17,1.22,1.14,.83],
     [93.46,-106.17,2.09,1.87,1.03],[93.64,-106.1,1.26,1.05,.84,1.03],[92.68,-89.24,2.83,1.32,1.34],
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
     for(const [l,r] of [[65.5,70.55],[77.45,northBay?87.34:102.36],[105.64,109.5]])X(z,l,r,floor,roof,'plaster');
     gate(z,70.55,77.45,5.82);
     gate(z,102.36,105.64,3.08);
     if(northBay){
       X(z,92.66,102.36,floor,roof,'plaster');
       gate(z,87.34,92.66,4.56);
     }
   }
   for(const x of [65.6,109.4])Z(x,-79.8,-54.2,floor,roof,'plaster');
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
   for(const z of [-74.25,-59.75])machine('drum',69.36,z,2.14,2.66,1.99);
   machine('controls',78.92,-68,1.01,2.65,1.38);
   machine('drum',79.82,-77.95,2.04,2.41,1.90);
   for(const [x,z,w,d,h] of [[67.57,-67.15,2.49,2.69,1.31],[69.83,-67.22,1.92,1.55,.93],
     [79.48,-63.54,2.64,2.16,1.16],[82.19,-55.6,2.61,1.39,1.55],
     [86.4,-70.25,2.25,1.75,1.04],[87.06,-63.6,3.12,1.67,1.26],
     [90.91,-55.76,3.04,1.76,1.04],[99.7,-78.69,2.16,1.34,1.54],
     [100.37,-55.76,1.66,1.39,.96]])pack(x,z,w,d,h);
   pack(67.42,-67.5,1.61,1.45,.87,floor+1.31);
   pack(86.19,-70.25,1.57,1.53,1.03,floor+1.04);
   // Each arm, conveyor section and covered power pack has its own footprint.
   for(const z of [-71.47,-67,-62.53])machine('belt',92.55,z,2.8,3.46,1.07);
   for(const [x,z] of [[93.24,-70.3],[91.86,-63.7]]){
     machine('robot',x,z,1.04,1.03,1.73,floor+1.07);
   }
   machine('motor',92.55,-67,1.77,2.33,1.28,floor+1.07);
   machine('power',86.41,-77.73,1.86,2.18,2.36);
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
 part='tanks';
 {
   const pad=(l,r,n,s)=>slab(l,r,n,s,floor,'tankPad',false);
   pad(70,80.6,-46,9);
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
   rail(80.56,80.64,-27,-3.5,upper);
   rail(100.71,100.79,-34.8,-3.5,upper);
   rail(80.6,83.6,-27.04,-26.96,upper);
   rail(97.8,100.75,-3.54,-3.46,upper);
   for(const x of [80.85,100.5]){
     for(const z of [-26.16,-23.74,-18.4,-13.11,-10.59,-4.24])rig(x,z,.28,.32,3.4,'post');
   }
   for(const [x,z] of [[90.8,-26.16],[89.3,-13.11]])rig(x,z,.32,.32,3.4,'post');
   for(const x of [98.05,100.5])rig(x,-34.42,.28,.32,3.4,'post');
   pack(81.13,-18.78,.94,2.04,1.16,upper);
   pack(98.38,-29.56,.88,1.72,1.03,upper);
   pack(100.23,-7.1,.92,1.74,.98,upper);

   // West valve shed. A through aisle runs between the opposing pump banks.
   for(const x of [78.9,85.52])for(const z of [-36.43,-29.55])rig(x,z,.32,.32,4.36,'post');
   block('deck',78.42,86,-36.92,-29.06,floor+4.36,floor+4.6,'visor');
   for(const z of [-35.53,-30.43])rig(82.21,z,4.88,1.52,1.81,'pump');
   rig(85.48,-30.75,.54,1.84,2.1,'panel');
   for(const z of [-36.9,-29,-18.4,-7,1.5])rig(101.6,z,.32,.37,6.95,'rack');
   for(const z of [-38,-18.1,2])rig(71.48,z,.24,.24,6.2,'light');
   for(const z of [-33.2,-14.8,2.48])rig(110.87,z,.24,.24,6.2,'light');
   // The portal is a real overhead obstruction when firing from a high deck.
   solid('beam',80.3,94.8,-39.23,-38.77,floor+4.32,floor+5.3,'portal',false);
   for(const x of [80.5,94.6])rig(x,-39,.4,.4,5.24,'post');
   rig(76.62,-18.52,2.77,5.52,2.22,'flatbed');
   for(const [x,z,w,d,h] of [[77.17,-32.62,1.65,2.4,1.18],[77.18,-30.58,1.65,1.58,.94],
      [76.84,-14.92,1.47,1.54,1.44],[77.39,-6.08,2.28,1.47,1.65],
      [88.5,1.16,2.43,1.31,1.21],[90.52,1.15,1.38,1.32,.88],
      [106.75,-27.1,2.1,2.41,1.57],[109.1,-27.1,2.24,2.4,2.26],
      [106.79,-17.9,2.26,1.61,1.22],[108.65,-2,2.03,1.86,1.36],
      [96.45,-21.52,1.32,1.53,1.32]])pack(x,z,w,d,h);
   item(108.63,-6.38,2.67,6.34,floor,2.68,'container');
   for(const [x,z,w,d] of [[71.34,-31,1.67,5.1],[71.28,-8.51,1.72,6.23],[109.3,-20.1,2.36,4.59]])
     item(x,z,w,d,floor,.64,'rim');
 }
 return {art,grades,flights,level,zone,cable,southSpan,multilevel,inWorks,top:-128,right:112};
}
