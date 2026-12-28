'use strict';
// T-07: an east-facing hot-fire stand. All four approach lanes are at the
// same grade. The sheltered transfer pad and the hall are separate routes.
function createTestSector(S){
 const {slab,wall,beam,prop,crate,rail,steps}=S;
 const F=-7.34,U=-3.74,R=F+10.15;
 const zinc=0xbac8ce,ivory=0xd7e3e2,slate=0x405365,navy=0x1f3544,
   dark=0x142330,ink=0x0b1823,steel=0x778d9a,teal=0x087b83,
   ice=0x56b9b6,yellow=0xffb12c,rust=0xca5422,copper=0xb4764b;
 const names=['试车场 · 前场','丢包点','水平试车间','试车场 · 排焰道','试车场 · 南道','试车场 · 检修层','试车控制室'];
 function level(x,z,y){
   if(z<82.5||z>88.87)return 1;
   if(x>=57.2&&x<=86.8)return y>=U-.15?2:1;
   return x>=50&&x<=94&&z>=84.2&&z<=87.8&&y>=(F+U)*.5?2:1;
 }
 function zone(x,z,y){
   if(level(x,z,y)===2)return names[x>=62&&x<=77?6:5];
   if(z>89)return names[4];
   if(x>=35&&x<49&&z>=71&&z<83)return names[1];
   if(x>=50&&x<=94&&z>=65)return names[x>=83.6&&z>=71&&z<=82.5?3:2];
   return names[0];
 }
 const points=[['丢包点',42,77,F],['水平试车间',58,77,F],['试车控制室',69,86,U],
   ['排焰道',85,77,F],['试车前场',81,59,F]];

 // Walkable slabs do not continue underneath the stair flights. This keeps
 // the lower pavement from catching the descending capsule at the last step.
 slab(30,100,50,65,F,0x899699);
 slab(30,50,65,89,F,0x899699);
 slab(94,100,65,89,F,0x899699);
 slab(30,100,89,103,F,0x899699);
 // The launch causeway stays on its original line. This offset apron
 // mates the 7 m south portal to rail coordinates (50.1..57.1,60).
 slab(58.5,72.1,103,111.7,F,0x899699);
 rail(58.5,103,58.5,111.7,F);rail(72.1,103,72.1,111.7,F);
 rail(58.5,111.7,64,111.7,F);rail(71,111.7,72.1,111.7,F);
 for(const [l,r,n,s] of [[50,94,65,84.2],[50,94,87.8,89],[57.2,86.8,84.2,87.8]])
   slab(l,r,n,s,F,0x515f69);
 // Leave the entire width of the eastern portal clear of the last
 // oxidizer tank. Derive rail breaks, markings and lintels from it.
 const eastGate=82.5,eastHalf=3.5;
 for(const [l,r] of [[30,38],[46,eastGate-eastHalf],[eastGate+eastHalf,100]])rail(l,50.09,r,50.09,F);
 for(const [n,s] of [[50,55],[63,92],[99,103]])rail(30.09,n,30.09,s,F);
 // The outer service apron follows the angled sea wall. Preserve the
 // two perimeter lanes and a direct crossing from the test bay.
 const apron=[[100,54],[115,63],[114,95],[100,103]];
 S.plaza(apron,F,0x7d8a8f);
 for(let i=1;i<apron.length;i++)rail(...apron[i-1],...apron[i],F);
 for(const [n,s] of [[50,55],[63,71.2],[82,92],[99,103]])rail(99.91,n,99.91,s,F);
 rail(30,102.91,58.5,102.91,F);rail(65.5,102.91,100,102.91,F);

 // Raised wayfinding portals. The posts are outboard of the bridge rails.
 const gates=[[42,50.61,8,0],[eastGate,50.61,2*eastHalf,1],[30.61,59,8,2],[30.61,95.5,7,3],[62,102.44,7,4]];
 for(const [x,z,w,id] of gates){
   const along=id<2||id===4;
   for(const k of [-1,1]){
     const u=k*(w*.5+.19);
     prop(x+(along?u:0),z+(along?0:u),.38,.38,F,4.62,navy);
   }
   beam(x-(along?w*.5+.38:.19),x+(along?w*.5+.38:.19),z-(along?.19:w*.5+.38),z+(along?.19:w*.5+.38),F+4.4,F+4.92,slate);
 }
 // Transfer pad. Open down the centre (42,50 -> 42,103) and on both sides.
 const padPosts=[[37.1,73.5],[37.1,80.5],[46.9,73.5],[46.9,80.5]];
 for(const [x,z] of padPosts)prop(x,z,.28,.28,F,4.3,navy);
 beam(36.55,47.45,72.95,81.05,F+4.3,F+4.62,teal);
 prop(36.27,77,1.5,4.8,F,2.56,slate);
 prop(34.2,76.1,1.64,2.81,F,1.21,false);
 // North yard oxidizer skid and its movable yellow bridge crane.
 const cranePosts=[[52.6,52.4],[52.6,57.3],[70.4,52.4],[70.4,57.3]];
 for(const [x,z] of cranePosts)prop(x,z,.44,.56,F,6.58,yellow);
 beam(52.14,70.86,54.35,55.35,F+6.58,F+7.36,yellow);
 const skid=57.8;
 prop(skid,54.85,7.2,4.26,F,.67,navy);
 prop(skid,54.85,6.9,3.88,F+.67,3.03,false);
 prop(skid,54.85,6.64,2.34,F+3.7,.4,false).caseTop=false;

 // Each portal has a real opening up to its lintel. The west and east bays
 // have a cargo opening beside the independent stairs to the control deck.
 for(const x of [50,94]){
   for(const [n,s] of [[65,71.2],[82,84.2],[87.8,89]])wall(x-.14,x+.14,n,s,F,R,zinc);
   for(const [n,s,h] of [[71.2,82,6.65],[84.2,87.8,4.21]])beam(x-.14,x+.14,n,s,F+h,R,zinc);
 }
 const northDoors=[[54,62,5.7],[66,74,5.7],[78,87,5.7]];
 const southDoors=[[57.28,61.6,3.05],[71.3,75.5,3.05],[82.4,86.5,3.05]];
 for(const [z,doors] of [[65,northDoors],[89,southDoors]]){
   let prev=50;
   for(const [l,r,h] of doors){
     wall(prev,l,z-.13,z+.13,F,R,zinc);
     beam(l,r,z-.13,z+.13,F+h,R,zinc);
     prev=r;
   }
   wall(prev,94,z-.13,z+.13,F,R,zinc);
 }
 beam(49.55,94.45,64.55,89.45,R,R+.36,slate);
 // Keep the lower cargo wings and stairs intact under the central cap.
 const roofTop=R+1.26;
 beam(57.3,86.7,61.7,92.3,R+.36,roofTop,slate);
 // Overhead travelling rails and the load block. Keep the high flight path
 // and the long view from the observation desk free of stray collision.
 for(const z of [68.5,81.6])beam(50,94,z-.17,z+.17,F+8.03,F+8.47,navy);
 beam(67.7,69.7,68.16,81.94,F+7.48,F+8.04,yellow);
 slab(57.2,86.8,82.5,88.87,U,0x7f92a1,2);
 steps(50,57.2,84.2,87.8,F,U,22,'x');
 steps(86.8,94,84.2,87.8,U,F,22,'x');
 for(const x of [57.2,86.8]){
   wall(x-.05,x+.05,84.2,87.8,F,U-.2,slate);
   rail(x,82.55,x,84.2,U);rail(x,87.8,x,88.82,U);
 }
 for(const [l,r] of [[57.2,62],[77,86.8]])rail(l,82.55,r,82.55,U);
 for(const x of [57.2,62.4,70.7,77,86.8])prop(x,82.74,.36,.38,F,3.4,navy);
 for(const x of [62,77]){
   wall(x-.1,x+.1,82.5,84.55,U,U+3.56,ivory);
   wall(x-.1,x+.1,87.45,88.87,U,U+3.56,ivory);
   beam(x-.1,x+.1,84.55,87.45,U+2.65,U+3.56,teal);
 }
 wall(62,77,82.5,82.69,U,U+.91,teal);
 wall(62,77,82.5,82.69,U+.91,U+2.97,false);
 beam(62,77,82.5,82.69,U+2.97,U+3.56,teal);
 beam(61.76,77.24,82.17,88.9,U+3.56,U+3.8,navy);
 const desks=[64.46,69.5,74.54];
 for(const x of desks){
   prop(x,83.61,3.7,1.17,U,.89,slate);
   prop(x,83.42,1.77,.17,U+.89,.9,false);
 }
 for(const x of [64.3,74.7])prop(x,88.32,2.08,.88,U,2.42,slate);
 // The thrust rig has a continuous bed, but the narrowed neck and the two
 // visible shoulders follow the barrel. The exhaust cone widens eastward.
 prop(71.55,77,22.5,5.48,F,.66,navy);
 const stages=[[60.71,62.55,2.31],[62.55,68.4,2.4],[68.4,72.55,1.91],
   [72.55,75.45,1.67],[75.45,78.15,1.39],[78.15,79.65,1.68],
   [79.65,81.32,2.04],[81.32,82.96,2.4],[82.96,83.6,2.62]];
 prop(60.47,77,.42,1.24,F+2.94,1.24,false).caseTop=false;
 for(const [l,r,radius] of stages){
   const x=(l+r)*.5,h=3.56,r0=radius*.69;
   if(l<78){
     prop(x,77,r-l,radius*2,F+h-r0,r0*2,false);
     for(const k of [-1,1])prop(x,77,r-l,radius*1.48,F+h+(k<0?-radius:r0),radius-r0,false).caseTop=false;
   }else{
     // Four pairs of chords leave the mouth open. A shot along the
     // centreline stops at the throat instead of in the air at the rim.
     for(const k of [-1,1]){
       const chord=(z,w,b,t)=>{prop(x,77+k*z*radius,r-l,w*radius,F+h+b*radius,(t-b)*radius,false).caseTop=false};
       chord(.89,.22,-.51,.51);
       chord(0,1.08,k>0?.78:-1,k>0?1:-.78);
       for(const s of [-1,1])chord(.665,.39,s>0?.47:-.86,s>0?.86:-.47);
     }
   }
 }
 for(const x of [62.6,67.35,72.4,76.7,81.6])prop(x,77,.67,4.9,F+.66,1.7,false);
 // Slotted flame deflector opposite the bell. The service path between
 // nozzle and deflector is wide enough to cross the firing axis on foot.
 for(let i=0;i<4;i++)prop(87.38+i,77,1,8,F,1.21+i*1.68,i%2?slate:navy);
 // Tank centre lines also drive the pipework and equipment markings.
 const fuelRacks=[
   {y:roofTop,r:1.55,rows:[[74.7,60.8,65],[79.2,60.8,65],[84.2,60.8,65],[88.95,60.8,65]]},
   {y:F,r:1.355,rows:[[51.9,63.7,73.3],[56.3,63.7,73.3],[52.1,77.35]]},
   {y:F,r:1.355,rows:[[109.5,62.4,69.9]]}
 ];
 for(const {y,r,rows} of fuelRacks)for(const [z,...xs] of rows)for(const x of xs)
   prop(x,z,2*r,2*r,y,4.85,false).rounding=r;
 // Flatbed service truck. The cab, engine pallet and lower bed are
 // separate colliders so the empty tail and the gap above it stay usable.
 const truckX=110.65,truckZ=79.5;
 prop(truckX,truckZ,2.68,8.24,F,1.13,false);
 prop(truckX,truckZ-2.93,2.58,2.38,F+1.13,1.72,false);
 prop(truckX,truckZ+1.11,2.19,3.92,F+1.13,1.04,false);
 const cases=[
   [34.63,53.06,2.88,1.74,1.57],[49.63,55.29,2.6,2.42,1.68],[69,53.82,2.2,3.1,1.27],
   [89.38,54.2,3.9,2.13,1.61],[90.2,60.28,2.45,2.32,1.08],[93,60.28,2.41,2.32,2.13],
   [38,65.73,2.5,3.25,1.75],[50.22,62.88,3.79,1.67,1.17],[34.5,85.55,3.44,2.33,1.75],
   [45.9,89.23,2.67,1.55,1.08],[47.87,89.23,1.17,1.55,1.73],[38.82,100.3,2.3,1.41,1.04],
   [51.82,68.27,2.5,2.18,1.28],[63.93,69.71,3.5,1.95,1.01],[75.91,66.51,2.04,1.74,1.8],
   [90.6,68.35,3.41,2.62,1.47],[53.64,81.81,3.51,1.82,1.23],[66.41,85.55,4.03,1.95,1.46],
   [79.61,87.32,2.22,2.25,1.04],[95.8,82.25,1.41,2.73,1.25],
   [53.34,92.08,4.44,2.47,1.58],[67.95,91.1,2.41,1.7,1.04],[73.64,99.65,2.74,2,1.74],
   [90.56,93.04,4.39,2.09,1.89],[95.87,100.09,3.09,2.19,1.15],
   [108.55,66.26,2.95,1.89,1.41],[110.45,90.62,2.67,2.11,1.19],[108.47,90.55,1.24,1.94,1.85]
 ];
 for(const [i,[x,z,w,d,h]] of cases.entries())crate(x,z,w,d,F,h,[0x768791,0xa89c87,0x527488,0x8faba9][i%4]);

 function draw(K,G,D){
   const {T,box,mesh,sign,mobile,rod}=K;
   const {cyl,white,amber,blue,red,patch,hazard,screen,glass}=D;
   const {PI,sin,cos}=Math,half=PI/2,tau=2*PI,N=mobile?16:24;
   const B=(x,y,z,w,h,d,m,ry=0,rz=0,rx=0)=>box(x,F+y,z,w,h,d,m,ry,rz,rx);
   const cylinder=(x,y,z,r,h,m,n=N,rz=0,rx=0)=>cyl(x,F+y,z,r,h,m,n,rz,rx);
   const line=(x,z,w,d,m=yellow,y=0)=>B(x,y+.021,z,w,.012,d,m);
   const brace=(x,y,z,a,b,c,w,m)=>K.beam([x,F+y,z],[a,F+b,c],w,m);
   const tube=(x,y,z,a,b,c,r,m)=>rod([x,F+y,z],[a,F+b,c],r,m);

   // Eight signs and the stencil share a single cutout atlas. Reusing its
   // UV windows keeps the sign set at one draw on both editions.
   const labels=[
     ['黑室','CORE  /  H4'],['东区吊桥','EAST BRIDGE'],['中心花园','GARDEN'],['发射区','LAUNCH PAD'],
     ['水平试车间','T-07    HOT FIRE TEST'],['丢包点','D-1   BAG DROP'],['试车控制室','02   TEST CONTROL'],['排焰区','JET DEFLECTOR']
   ];
   const atlas=K.stamp((c,w,h)=>{
     c.scale(w/1024,h/768);
     for(const [i,[cn,en]] of labels.entries()){
       const x=i<6?0:512,y=(i%6)*128,a=i===5?'#ffc74d':i===7?'#ff8859':'#65e6df';
       c.fillStyle='#132837';c.fillRect(x,y,512,128);c.fillStyle=a;c.fillRect(x+7,y+7,9,114);
       c.font='bold 59px "Microsoft YaHei",sans-serif';c.fillStyle='#f2ffff';c.fillText(cn,x+37,y+69,350);
       c.font='bold 25px Arial';c.fillStyle=a;c.fillText(en,x+38,y+108,354);
       c.strokeStyle=a;c.lineWidth=8;
       for(let k=0;k<3;k++){
         const u=x+401+27*k;
         c.beginPath();c.moveTo(u,y+74);c.lineTo(u+13,y+48);c.lineTo(u+26,y+74);c.stroke();
       }
     }
     c.translate(768,512);
     for(const r of [234,219]){
       c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=r===234?'#ffb22b':'#f1ffff';
       c.lineWidth=r===234?13:4;c.setLineDash(r===234?[78,14]:[]);c.stroke();
     }
     c.fillStyle='#172d3ceb';c.beginPath();c.arc(0,0,206,0,tau);c.fill();
     c.fillStyle='#ffbf38';
     for(let i=0;i<4;i++){
       c.rotate(half);c.beginPath();c.moveTo(-23,-193);c.lineTo(23,-193);c.lineTo(0,-166);c.fill();
     }
     c.lineJoin='round';c.lineWidth=13;c.strokeStyle='#f3fcff';
     c.beginPath();c.moveTo(-30,-95);c.lineTo(-30,-120);c.lineTo(30,-120);c.lineTo(30,-95);c.stroke();
     c.beginPath();c.moveTo(-79,48);c.lineTo(-79,-55);c.quadraticCurveTo(-79,-95,-38,-95);
     c.lineTo(38,-95);c.quadraticCurveTo(79,-95,79,-55);c.lineTo(79,48);c.closePath();c.stroke();
     c.strokeRect(-52,-20,104,66);c.fillRect(-47,-61,94,11);
     c.font='bold 42px Arial';c.textAlign='center';c.fillText('DROP',0,119);
   },mobile?768:1024,mobile?576:768);
   atlas.transparent=false;atlas.alphaTest=.4;atlas.depthWrite=true;atlas.side=T.FrontSide;
   function panel(x,y,z,w,h,id,a=0){
     const badge=id===8,u=id<6?0:512,v=(id%6)*128,hh=badge?512:128;
     const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
     for(let i=0;i<4;i++)uv.setXY(i,(u+3+uv.getX(i)*506)/1024,1-(v+3+(1-uv.getY(i))*(hh-6))/768);
     mesh(g,atlas,x,F+y,z,a,0,badge?-half:0);
   }
   function tag(id,x,y,z,w,a=0){
     B(x,y,z,w+.08,w*.25+.08,.11,ink,a);
     panel(x+.066*sin(a),y,z+.066*cos(a),w,w*.25,id,a);
   }
   // Quay edge, guiding paint and direction boards.
   B(65,-1.86,76.5,69.97,3.32,52.97,slate);
   // Cover every rotated T-joint with a shallow steel expansion plate.
   // The end of the pier meets a much longer slab at each threshold.
   for(const [x,z,w,d] of [[42,50,8,.16],[eastGate,50,eastHalf*2,.16],
       [30,59,.16,8],[30,95.5,.16,7],[100,78.5,.16,49],[62,103,7,.16],[67.5,111.7,7,.16]])
     B(x,.005,z,w,.014,d,slate);
   for(const [x,z,w,id] of gates){
     const a=id<2||id===4?0:half;
     for(const k of [-1,1]){
       const u=k*(w*.5+.19),px=x+u*cos(a),pz=z-u*sin(a);
       B(px,.66,pz,.4,1.32,.4,yellow);
       for(const t of [.31,.92])B(px,t,pz,.41,.19,.41,ink);
       B(px,4.65,pz,.41,.16,.41,blue);
     }
     tag(id,x+.23*sin(a),4.66,z+.23*cos(a),4.4,a);
     tag(id===4?3:id===0||id===2?5:4,x-.23*sin(a),4.66,z-.23*cos(a),4.4,a+PI);
     B(x,4.34,z,w*.72,.095,.15,white,a);
   }
   for(const k of [-1,1]){
     line(42+k*2.96,61, .11,22,ivory);line(42+k*2.96,88.4,.11,14,ivory);
     line(eastGate+(eastHalf-.72)*k,57.5,.13,15,ivory);
     if(k<0)line(65,92.68,69.4,.14,ivory);
     else {
       line(44.72,98.32,28.84,.14,ivory);
       line(82.28,98.32,34.84,.14,ivory);
     }
     line(62+k*2.86,100.66,.14,4.69,ivory);
     line(55.43,k<0?58.12:61.13,50.72,.13,yellow);
     line(50.66,77+k*3.19,19.11,.11,yellow);
     line(71.55,77+k*3.47,22.7,.12,yellow);
     line(58+2.27*k,77,.12,23.5,ivory);
     line(85+1.13*k,77,.11,11.73,rust);
   }
   for(const z of [63.45,90.55])for(let i=0;i<6;i++)line(56.02+i*.79,z,.39,1.15,ivory);
   for(let i=0;i<11;i++)line(32+i*6.3,95.5,2.73,.12,yellow);
   for(const [x,z,w,d] of cases)patch(x+.24,F,z-.14,w*1.86,d*1.94);
   // Service apron. Only paint marks the vehicle bay. Walkers can cut
   // through the central opening or continue beside the retaining wall.
   for(let i=1;i<apron.length;i++){
     const [x,z]=apron[i-1],[u,v]=apron[i],d=Math.hypot(u-x,v-z);
     B((x+u)*.5,.022,(z+v)*.5,d,.014,.14,yellow,Math.atan2(z-v,u-x));
   }
   for(const k of [-1,1]){
     line(truckX+k*2.04,truckZ,.19,12.08,teal);
     line(truckX,truckZ+k*6.04,4.27,.19,teal);
     for(let i=-2;i<=2;i++)line(truckX+i*.8,truckZ+7*k,.39,.78,ivory);
   }
   for(let i=0;i<7;i++)line(103.6,62+i*5,.13,2.43,yellow);
   for(const z of [59,77,95.5])line(100,z,3.5,.12,yellow);
   // A cab-over utility carrier with a strapped generator on the flatbed.
   const truck=(dx,y,dz,w,h,d,m)=>B(truckX+dx,y,truckZ+dz,w,h,d,m);
   patch(truckX,F,truckZ,4.37,10.6);
   truck(0,.647,0,2.06,.68,8.09,dark);
   truck(0,1.017,0,2.68,.224,8.24,slate);
   truck(0,1.59,-2.93,2.58,.94,2.38,yellow);
   truck(0,2.39,-2.93,2.49,.75,2.31,navy);
   truck(0,2.78,-2.93,2.58,.14,2.38,yellow);
   truck(0,2.91,-2.41,.68,.12,.29,amber);
   truck(0,1.56,-4.123,1.48,.61,.069,ink);
   for(const y of [1.41,1.56,1.71])truck(0,y,-4.163,1.39,.042,.025,slate);
   truck(0,2.38,-4.086,.071,.68,.05,dark);
   truck(0,2.699,-4.124,2.59,.086,.16,slate);
   truck(0,.68,4.055,2.54,.16,.093,steel);
   sign(truckX,F+.688,truckZ+4.106,1.66,.124,hazard);
   truck(0,1.65,1.11,2.19,1.04,3.92,teal);
   truck(0,2.13,1.11,2.22,.1,3.94,zinc);
   truck(0,1.631,3.074,1.51,.64,.051,navy);
   for(let i=-2;i<=2;i++)truck(i*.261,1.631,3.106,.036,.59,.031,steel);
   truck(0,2.218,1.11,1.39,.09,1.41,slate);
   for(let i=-2;i<=2;i++)truck(0,2.262,i*.22+1.11,1.18,.038,.096,navy);
   const tire=new T.CylinderGeometry(.46,.46,.41,mobile?8:12);
   const hub=new T.CylinderGeometry(.225,.225,.065,8);
   for(const k of [-1,1]){
     truck(k*1.212,2.39,-4.016,.14,.72,.14,yellow);
     truck(k*1.23,2.39,-2.01,.11,.72,.47,yellow);
     truck(k*1.212,1.12,1.19,.14,.18,5.86,yellow);
     truck(k*1.298,1.39,-2.931,.043,.154,2.35,rust);
     truck(k*1.295,1.835,-2.36,.061,.074,.343,slate);
     truck(k*1.296,2.435,-3.748,.381,.065,.073,dark);
     truck(k*1.482,2.32,-3.782,.157,.34,.089,slate);
     truck(k*1.216,.601,.42,.18,.37,1.61,steel);
     truck(k*1.348,.99,1.114,.038,.079,4.65,ivory);
     truck(k*.989,1.398,-4.128,.42,.21,.056,white);
     truck(k*.988,.89,4.119,.43,.19,.063,red);
     truck(k*1.098,1.67,1.11,.054,.65,2.03,ink);
     for(let i=-2;i<=2;i++)truck(k*1.13,1.67,1.11+i*.32,.063,.65,.089,slate);
     truck(0,1.68,1.11+k*1.43,2.249,1.094,.137,rust);
     for(const dz of [-3,1.96,3.17]){
       mesh(tire,ink,truckX+k*1.13,F+.46,truckZ+dz,0,half);
       mesh(hub,steel,truckX+k*1.334,F+.46,truckZ+dz,0,half);
     }
   }
   // Bag-transfer awning with illuminated perimeter blades, a handling
   // rack and a large physical marker that's visible from either bridge.
   patch(42,F,77,18,15);
   panel(42,.042,77,5.66,5.66,8,PI);
   for(const k of [-1,1]){
     const z=77+k*4.09,x=42+k*5.48;
     B(42,4.44,z,11,.18,.14,yellow);B(x,4.44,77,.14,.18,8.23,yellow);
     const a=k<0?PI:0;
     tag(5,42,4.33,z+k*.104,5.5,a);
     tag(5,x+k*.104,4.33,77,4.8,k*half);
     B(42,4.26,77+k*2.18,7.93,.085,.16,white);
     for(let i=0;i<6;i++)line(42-2.6+i*1.04,77+k*3.65,.57,.168,yellow);
   }
   for(const [x,z] of padPosts){
     B(x,1.01,z,.31,2.02,.31,yellow);
     for(const h of [.38,.98,1.58])B(x,h,z,.342,.215,.342,ink);
     B(x,3.11,z,.3,.94,.3,amber);
   }
   for(let i=0;i<5;i++){
     const z=75.08+i*.96;
     B(37.04,1.27,z,.088,2.32,.87,i===2?teal:dark);
     for(let j=0;j<3;j++)B(37.095,1.94+j*.09,z,.046,.043,.6,steel);
     B(37.096,1.32,z+.28,.053,.34,.064,i===2?blue:zinc);
   }
   for(const y of [.22,1.01])B(34.2,y,76.1,1.64,.4,2.81,navy);
   for(const k of [-1,1]){
     B(34.2,.62,76.1+1.11*k,1.18,1.14,.38,yellow);
     cylinder(34.17,.43,76.1+k*1.02,.43,1.7,ink,12,half);
   }
   // Portals and ribbed fascia. Keep all trim just inside the built posts.
   for(const k of [-1,1]){
     const x=72+22*k,z=77+12*k,a=k<0?PI:0;
     const run=(u,y,v,w,h,d,m)=>B(x+k*v,y,77+u,d,h,w,m);
     B(72,9.23,z+k*.22,44.54,1.82,.24,navy);
     B(72,8.28,z+k*.27,44.55,.16,.27,teal);
     run(0,9.23,.22,24.49,1.81,.25,navy);
     run(0,8.28,.27,24.54,.17,.27,yellow);
     for(let i=0;i<24;i++)B(50.44+1.88*i,9.23,z+k*.39,.1,1.77,.15,slate);
     for(let i=0;i<14;i++)run(-11.62+i*1.79,9.23,.37,.109,1.79,.16,slate);
     B(72,10.52,z+k*.32,44.99,.18,.42,ivory);
     run(0,10.52,.32,24.99,.18,.42,ivory);
     B(72,8.1,z+k*.144,44,.12,.12,ice);
     for(const [l,r,h] of k<0?northDoors:southDoors){
       for(const i of [-1,1]){
         const u=(i<0?l:r)+i*.15;
         B(u,h*.5,z,.3,h,.47,navy);
         B(u-i*.09,h*.5,z,.097,h,.503,yellow);
         B(u,.37,z,.303,.74,.51,dark);
         B(u,.52,z,.324,.13,.54,yellow);
       }
       const m=(l+r)*.5,w=r-l;
       B(m,h+.15,z,w+.61,.3,.49,navy);
       B(m,h+.07,z,w,.14,.52,teal);
       B(m,h+.14,z+k*.28,w*.59,.08,.1,white);
       if(k<0)sign(m,F+h+.18,z+.259,w*.35,.24,hazard);
     }
     for(const [n,s,h] of [[71.2,82,6.65],[84.2,87.8,4.21]]){
       for(const i of [-1,1]){
         const v=(i<0?n:s)+i*.15;
         B(x,h*.5,v,.46,h,.3,navy);
         B(x,h*.5,v-i*.1,.49,h,.08,yellow);
         B(x,.63,v,.52,1.26,.3,teal);
       }
       B(x,h+.17,(n+s)*.5,.54,.34,s-n+.59,navy);
       B(x,h+.06,(n+s)*.5,.56,.09,(s-n)*.71,white);
     }
     tag(4,x+k*.26,7.52,76.6,5.4,k*half);
     tag(6,x+k*.24,4.99,86,3.29,k*half);
     tag(4,70,k<0?6.97:5.4,z+k*.26,6.39,a);
     for(const v of [67.8,83.2]){
       B(x+k*.17,1.37,v,.13,2.74,Math.min(3.45,(v-65)*1.6,v>80?1.44:3.45),teal);
       B(x+k*.18,5.47,v,.225,3.59,1.08,navy);
       for(let i=0;i<6;i++)B(x+k*.31,4.19+.5*i,v,.05,.21,.93,slate);
     }
   }
   // Cooling intakes for the turbine hall. Use the same solid wall spans
   // as the three south openings, leaving the full doorway width clear.
   for(const [l,r] of [[50,57.28],[61.6,71.3],[75.5,82.4],[86.5,94]]){
     const x=l+2.37,m=(l+r)*.5;
     B(m,.67,89.162,r-l-.58,1.34,.056,teal);
     B(m,1.425,89.162,r-l-.58,.083,.056,slate);
     B(x,4.71,89.17,2.74,1.29,.12,slate);
     B(x,4.71,89.24,2.56,1.13,.047,dark);
     for(let i=0;i<5;i++)B(x,4.32+i*.2,89.277,2.52,.078,.081,steel,0,0,-.21);
     B(x-1.543,4.07,89.207,.161,8.14,.158,navy);
     B(x-1.543,1.29,89.222,.178,.48,.18,yellow);
     B(x+.989,4.004,89.211,.524,.089,.099,yellow);
   }
   // Truss lines over the traverse. The upper galleries face the rig.
   for(const x of [51,59,67,75,83,91]){
     B(x,9.65,77,.22,1.01,24,slate);
     B(x,9.14,77,.46,.19,24,navy);
     for(let i=0;i<8;i++)brace(x+.145,9.15,65+i*3,x+.145,10.13,68+i*3,.104,steel);
     for(const z of [67.2,75.14,80.1]){
       B(x,9.016,z,4.85,.19,.44,dark);
       B(x,8.91,z,4.58,.06,.3,white);
     }
   }
   const cap=roofTop-F;
   for(const k of [-1,1]){
     B(72,cap-.29,77+k*15.31,29.47,.23,.13,teal);
     B(72+k*14.71,cap-.29,77,.13,.23,30.63,teal);
     B(72,cap,77+k*15.28,29.55,.13,.22,ivory);
     B(72+k*14.69,cap,77,.22,.13,30.64,ivory);
     for(const x of [58.9,65.5,72.1,78.7,85.3])
       brace(x,9.24,77+k*12.38,x,cap-.98,77+k*15.11,.145,steel);
   }
   for(const z of [67.2,73,79.2,85.28]){
     B(77.1,cap+.13,z,17.48,.35,2.14,steel);
     B(77.1,cap+.37,z,17.14,.15,1.93,navy);
     for(let i=0;i<5;i++)B(70.25+i*3.43,cap+.5,z,3.31,.27,1.85,0x48788c,0,0,.11);
   }

   for(const k of [-1,1]){
     B(68.7+k*1.02,7.76,75,.07,.24,13.64,navy);
     B(68.7+k*.81,7.44,75,.07,.12,13.74,steel);
     for(const z of [68.5,81.6])B(68.7+k*.54,8.36,z,1.12,.62,.97,dark);
     for(const z of [75,79])tube(68.7+k*.4,7.48,z,68.7+k*.4,6.82,z,.031,ink);
   }
   B(68.7,6.74,77,1.3,.3,4.34,navy);
   for(const k of [-1,1]){
     B(68.7,6.68,77+k*2.12,1.28,.42,.3,yellow);
     cylinder(68.7,6.78,77+k*2.28,.14,.12,red,8,0,half);
     tube(68.7,6.68,77+k*2.11,68.7,4.88,77+k*1.3,.032,ink);
   }

   // Azimuth cut of the horizontal nozzle. Two shells give the inside
   // surface its own normals and a hot copper liner without a black cap.
   function cone(x1,x2,r1,r2,y,z,col,inside=false){
     const g=new T.CylinderGeometry(r2,r1,x2-x1,N,1,true);
     if(inside){
       g.index.array.reverse();
       for(let i=0;i<g.attributes.normal.array.length;i++)g.attributes.normal.array[i]*=-1;
     }
     mesh(g,col,(x1+x2)*.5,F+y,z,0,-half);
   }
   const axle=3.56;
   const ring=(x,r,t,m)=>cylinder(x,axle,77,r,t,m,N,half);
   for(const k of [-1,1]){
     B(71.55,.51,77+k*2.72,22.54,.15,.13,yellow);
     B(71.55,.16,77+k*2.74,22.5,.18,.16,dark);
     for(let i=0;i<4;i++)sign(62.45+i*5.65,F+.34,77+k*2.756,2.4,.19,hazard,k<0?PI:0);
     tube(61.12,1.03,77+k*2.48,82.08,1.03,77+k*2.48,.13,teal);
     tube(61.12,1.27,77+k*2.48,82.08,1.27,77+k*2.48,.065,copper);
   }
   for(const x of [62.6,67.35,72.4,76.7,81.6]){
     B(x,1.26,77,.67,1.21,3.25,slate);
     for(const k of [-1,1]){
       B(x,1.03,77+k*2.18,.67,.74,.54,yellow);
       brace(x,1.17,77+k*2.18,x,2.34,77+k*1.2,.39,steel);
       B(x,.79,77+k*2.24,.84,.21,.79,dark);
     }
   }
   ring(64.94,2.29,6.73,ivory);
   for(const [x,r,t,c] of [[60.95,1.77,.45,navy],[61.37,2.24,.47,steel],[61.73,2.41,.43,teal],
    [62.11,2.31,.25,navy],[62.6,2.37,.31,steel],[63,2.32,.26,yellow],[67.35,2.4,.39,slate],
    [67.94,2.38,.75,teal],[68.48,2.07,.32,dark],[70.53,1.71,4.06,navy],[71.13,1.77,.45,ivory],
    [72.42,1.96,.33,steel],[74.14,1.36,3.18,copper],[73.12,1.54,.39,yellow],
    [75.4,1.55,.59,slate],[76.66,1.11,2.16,navy],[77.73,1.28,.59,steel]])ring(x,r,t,c);
   const count=mobile?12:18;
   for(let i=0;i<count;i++){
     const t=tau*i/count,c=cos(t),s=sin(t);
     B(60.621,axle+1.03*c,77+1.03*s,.17,.92,.16,i%2?zinc:steel,0,0,t+.36);
     B(65,axle+2.301*c,77+2.301*s,3.69,.084,.16,i%3?zinc:teal,0,0,t);
     B(67.85,axle+2.39*c,77+2.39*s,.28,.074,.136,ivory,0,0,t);
     B(70.27,axle+1.75*c,77+1.75*s,3.65,.18,.17,i%3===0?copper:slate,0,0,t);
     tube(72.73,axle+1.6*c,77+1.6*s,75.37,axle+1.46*c,77+1.46*s,.064,i%2?copper:steel);
     brace(77.84,axle+1.3*c,77+1.3*s,83.36,axle+2.58*c,77+2.58*s,.082,steel);
     if(!mobile)brace(78.18,axle+1.17*c,77+1.17*s,83.43,axle+2.38*c,77+2.38*s,.051,0xb85b30);
   }
   ring(60.59,.68,.31,slate);ring(60.45,.51,.22,teal);ring(60.32,.27,.12,blue);
   for(const k of [-1,1]){
     tube(68.24,4.54,77+k*2.03,71.28,4.54,77+k*2.03,.15,teal);
     tube(71.28,4.54,77+k*2.03,72.64,3.89,77+k*1.77,.15,teal);
     tube(72.64,3.89,77+k*1.77,75.53,3.89,77+k*1.77,.15,copper);
     cylinder(73.84,4.69,77+k*1.21,.44,2.27,rust,12,half);
     for(const x of [72.83,74.85])cylinder(x,4.69,77+k*1.21,.475,.13,zinc,12,half);
     B(64.97,axle,77+k*2.342,2.43,.53,.126,navy);
     B(64.97,axle,77+k*2.419,1.93,.097,.06,blue);
   }
   cone(77.83,83.46,1.29,2.57,axle,77,0x354859);
   cone(77.89,83.55,1.14,2.42,axle,77,0x522f24,true);
   ring(77.94,1.1,.13,rust);ring(78.04,.82,.1,amber);ring(78.13,.54,.12,ink);
   for(const x of [78.41,79.5,81.31,82.92,83.41]){
     const r=1.29+(x-77.83)*1.28/5.63;
     cone(x-.086,x+.086,r+.06,r+.095,axle,77,x===83.41?zinc:steel);
   }
   // The bell lip is an annulus; the centre remains open to the throat.
   mesh(new T.RingGeometry(2.39,2.68,N),zinc,83.51,F+axle,77,half);
   for(let i=0;i<4;i++){
     const x=87.38+i,h=1.21+i*1.68;
     B(x,h+.024,77,1,.05,7.98,ink);
     for(let j=0;j<9;j++)B(x,h+.057,73.42+j*.89,.98,.093,.094,copper);
     for(const k of [-1,1])B(x,h*.51,77+k*4,1,h,.09,steel);
   }
   for(const k of [-1,1])tag(7,89.87,4.48,77+k*4.17,2.43,k<0?PI:0);
   patch(71.3,F,77,31.7,10.3);
   // Raised control room and the passage under its floor. No structural
   // post intersects the two south portals or the interior return stairs.
   B(72,3.46,82.49,29.68,.32,.14,navy);
   B(72,3.37,82.4,29.64,.08,.066,yellow);
   for(const x of [57.2,62.4,70.7,77,86.8]){
     B(x,.54,82.74,.38,1.08,.4,yellow);
     B(x,.64,82.74,.4,.26,.42,navy);
     brace(x,2.71,82.89,x,3.37,83.54,.17,steel);
   }
   B(69.5,5.54,82.6,14.82,2.06,.066,glass);
   for(let i=0;i<=6;i++)B(62.08+i*2.47,5.54,82.6,.138,2.06,.225,navy);
   B(69.5,4.5,82.58,15.14,.13,.35,navy);
   B(69.5,6.55,82.58,15.14,.15,.39,navy);
   B(69.5,7.22,82.15,15.46,.069,.087,blue);
   tag(6,69.5,6.98,82.02,3.34,PI);
   for(const x of desks){
     B(x,4.48,83.61,3.74,.11,1.23,ivory);
     B(x,4.96,83.42,1.77,.89,.17,navy);
     sign(x,F+4.96,83.513,1.68,.813,screen);
     B(x,4.55,83.97,.97,.062,.31,dark);
     for(let i=0;i<5;i++)B(x+.83+i*.127,4.55,83.97,.08,.048,.09,i<3?blue:amber);
     B(x,7.05,86,2.9,.123,.24,white);
   }
   for(const x of [64.3,74.7]){
     for(let i=0;i<8;i++)B(x,3.97+i*.255,87.86,1.84,.147,.057,dark);
     for(let i=0;i<4;i++)B(x-.52+i*.21,5.79,87.813,.068,.048,.04,i===3?amber:blue);
   }
   B(69.5,5.41,88.79,4.73,2.34,.143,navy);sign(69.5,F+5.41,88.702,4.4,2.17,screen,PI);
   for(const x of [59.5,73.4,84.5]){
     B(x,3.299,85.59,2.46,.13,.32,white);
     line(x,87.77,2.47,.129,yellow);
   }
   for(const x of [62,77]){
     B(x,6.32,86,.3,.17,3.17,navy);
     B(x,6.32,86,.318,.045,1.57,white);
     for(const z of [84.46,87.54])B(x,4.92,z,.27,2.64,.18,navy);
   }

   // The transfer vessel echoes the trial hardware without a second nozzle.
   const tank=(x,r,w,c)=>cylinder(x,2.32,54.85,r,w,c,N,half);
   tank(skid,1.79,6.54,ivory);
   for(const dx of [-3.19,-2.49,-1.52,1.52,2.49,3.19]){
     tank(skid+dx,1.89,.16,slate);
     if(Math.abs(dx)===2.49)tank(skid+dx+.19,1.84,.21,teal);
   }
   for(const k of [-1,1]){
     tank(skid+3.28*k,1.69,.23,steel);
     tank(skid+3.44*k,.84,.19,navy);
     tank(skid+3.55*k,.57,.09,yellow);
     B(skid,2.32,54.85+k*1.8,2.57,.87,.132,teal);
     for(let i=0;i<3;i++)B(skid-.54+i*.54,2.32,54.85+k*1.89,.27,.53,.056,ivory,0,-.28);
     tube(skid-3.11,1.12,54.85+k*1.86,skid+3.11,1.12,54.85+k*1.86,.086,steel);
   }
   for(const [x,z] of cranePosts){
     B(x,.67,z,.49,1.34,.605,dark);B(x,.86,z,.51,.16,.612,yellow);
     brace(x,5.02,z,x,6.49,z+(54.85-z)*.61,.24,navy);
   }
   for(const x of [52.6,70.4]){
     B(x,6.45,54.85,.57,.45,5.83,slate);
     B(x,7.47,54.85,.32,.24,.3,red);
   }
   B(61.5,7.42,54.85,18.76,.144,1.14,navy);
   B(61.5,6.56,54.85,18.76,.15,1.17,slate);
   B(skid,6.32,54.85,2.45,.47,1.57,navy);
   sign(skid,F+6.32,55.65,2.06,.28,hazard);
   for(const k of [-1,1])tube(skid+k*.83,6.21,54.85,skid+k*.6,4.02,54.85,.038,slate);
   for(const {y,r,rows} of fuelRacks){
     const h=y-F,top=h+5.51,n=mobile?10:16;
     // Reuse open rings. Joining at the collision radius avoids a gap
     // behind the bands, and hidden caps don't accumulate in the batch.
     const rings=[];
     let low=0;
     for(const [high,color] of [[.24,navy],[.74,zinc],[.98,yellow],[3.92,zinc],[4.16,teal],[4.57,zinc],[4.81,navy]]){
       rings.push([new T.CylinderGeometry(r,r,high-low,n,1,true),color,(high+low)*.5]);
       low=high;
     }
     const lid=new T.CircleGeometry(r,n);
     let previous=new Map();
     for(const [z,...xs] of rows){
       for(const x of xs){
         for(const [part,color,Y] of rings)mesh(part,color,x,y+Y,z);
         mesh(lid,zinc,x,y+4.81,z,0,0,-half);
         cylinder(x,h+4.83,z,.54,.09,teal,n);
         tube(x,h+4.82,z,x,top,z,.116,steel);
         patch(x,y,z,3.72,3.72);
         for(const k of [-1,1]){
           const a=r+.32;
           line(x,z+k*a,2*a,.097,yellow,h);
           line(x+k*a,z,.097,2*a,yellow,h);
         }
         if(previous.has(x))tube(x,top,previous.get(x),x,top,z,.116,steel);
       }
       if(xs.length>1)tube(xs[0],top,z,xs.at(-1),top,z,.116,steel);
       else tube(rows[0].at(-1),top,rows[0][0],xs[0],top,z,.116,steel);
       previous=new Map(xs.map(x=>[x,z]));
     }
   }
   // Mark the dogleg between the tanks rather than directing traffic
   // straight at the first vessel outside the gate.
   for(let i=0;i<6;i++)line(60.04+i*.784,99.58,.39,1.12,ivory);
   for(const k of [-1,1]){
     const a=62+k*2.86,b=66.15+k*1.94,c=67.5+k*2.95;
     for(const [x,z,u,v] of [[a,103,a,104.65],[a,104.65,b,108],[b,108,b,110.25],[b,110.25,c,111.7]])
       brace(x,.021,z,u,.021,v,.062,yellow);
   }
   for(const [x,z,a] of [[62,103.45,0],[63.92,106.26,.89],[66.15,109.48,0]])
     B(x,.027,z,.12,.014,1.37,ivory,a);
 }
 return {names,points,zone,level,draw};
}
