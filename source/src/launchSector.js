'use strict';
// Work in the launch island's survey frame. +z follows the raised rail line
// from the broken bridge to the pad. The flight stands to the left of it.
function createLaunchSector(S){
 const {slab,plaza,wall,beam,prop,crate,rail,steps}=S;
 const F=-7.34,U=-3.74,pi=Math.PI,half=pi/2;
 const steel=0x445768,navy=0x213543,dark=0x152632,metal=0x8696a3,light=0xc4cfd0,
   pearl=0xe9ebe9,orange=0xe65d23,gold=0xf6ae37,teal=0x157d85,azure=0x18597a;
 const names=['发射区 · 前场','发射区 · 整备库','发射区 · 塔下','发射区 · 发射台','发射区 · 指挥舱',
   '发射区 · 燃料场','发射区 · 运载轨道','发射区 · 输送管廊'];
 // Track stations use v = z + 40.5. The first level section after the
 // broken bridge carries the cable. From there the run to the two pipes
 // is 58.2 m, followed by the blue apron and the mast at station 175.13.
 const start=49.5,zip=51.3,quay=68.5,end=148,run=end-start,mid=(start+end)*.5;
 const track=-42,car=71.5,span=19.9,saddle=9.04;
 // The pair of exposed feed lines is on the pad side of the service
 // walk. The web over the tubes finishes flush with the handrail.
 const feeds=[111.69,112.95],riser=[-35.15,-13.36],bend=.9,pipeR=.43;
 const inlet=riser[0]+bend,outlet=riser[1]-bend,pipeTop=U+1.06;
 const pipeY=pipeTop-pipeR,bendY=pipeY-bend,pipeMid=(inlet+outlet)*.5;
 const decks=[
   [-48,-36,start,end],[-52,-48,117,146],[-36,-27,114,124],[-36,-9,124,143],
   [-36,-8,108,111],[-8,13,108,111],[9.5,13,111,123],[-8,13,123,126]
 ];
 const runs=[
   [-36,-33,100,108,F,U,'z'],[-7.6,-4.6,100,108,F,U,'z'],[9.5,12.5,126,134,U,F,'z'],
   [-22,-18,116,124,F,U,'z'],[-9,-1,128.5,132,U,F,'x']
 ];
 function level(x,z,y){
   if(y<F+1.8)return 1;
   if(y>=U&&x>=riser[0]-.48&&x<=riser[1]+.48&&z>111&&z<113.57)return 2;
   for(const [l,r,n,s] of runs)if(x>=l&&x<=r&&z>=n&&z<=s)return 2;
   if(y>=U-.16)for(const [l,r,n,s] of decks)if(x>=l&&x<=r&&z>=n&&z<=s)return 2;
   return 1;
 }
 function zone(x,z,y){
   const up=level(x,z,y)===2;
   if(x<=-36&&up)return names[6];
   if(x>=-8&&z>=98)return names[5];
   if(up&&z>=108&&z<=113.57)return names[7];
   if(z<114)return names[0];
   if(x>=-36&&x<=-27&&z<=124)return names[1];
   if(z>=132&&x>=-21&&x<=-9&&up)return names[4];
   return names[up?3:2];
 }
 const points=[
   ['发射台',-19.5,126,U],['整备库',-31,118,U],['指挥舱',-18,135,U],
   ['塔下',-24,126,F],['燃料场',3,117,F],['轨道',-44,111,U],['输送管廊',-13,109.5,U],
   ['发射前场',-24,70,F],['装卸场',-27,144,F]
 ];
 // The diagonal starts behind the last crate, six metres beyond the
 // return stairs. Clip the atlas, sea wall, map and feet to this outline.
 const apron=[[-52,88],[14,88],[14,140],[2.65,146],[-52,146]];
 plaza(apron,F,false);
 // The point at the channel splits into two banks. The western one
 // passes below the last level span, clear of the broken plates. Leave
 // the water between the eastern corner and the service bridge open.
 const point=[[-36.4,56.7],[-27.15,50.08],[-21.65,50.08],[-15.31,56.7]];
 slab(-49.6,-3.4,56.7,quay,F,0x879599);
 plaza(point,F,0xb8baba);
 slab(-52,14,quay,88,F,0x879599);
 slab(-52,2.65,146,end,F,0x788991);
 for(const e of [
   [-52,quay,-49.6,quay],[-49.6,quay,-49.6,56.7],[-49.6,56.7,...point[0]],
   [...point[0],...point[1]],[...point[1],...point[2]],[...point[2],...point[3]],
   [...point[3],-3.4,56.7],[-3.4,56.7,-3.4,quay],[-3.4,quay,.5,quay],[7.5,quay,14,quay],
   [13.92,quay,13.92,139.95],[13.92,139.95,2.65,145.91],[2.65,145.91,2.65,end],
   [2.65,end,-51.92,end],[-51.92,end,-51.92,quay]
 ])rail(...e,F);
 for(const [i,[l,r,n,s]] of decks.entries()){
   slab(l,r,n,s,U,[false,0x65798e,0x65798e,0x576875,false,light,light,light][i],2);
   if(i<4)beam(l+.02,r-.02,n+.02,s-.02,U-.55,U-.2,steel).stand=true;
 }
 for(const [l,r,n,s,a,b,axis] of runs)steps(l,r,n,s,a,b,22,axis);
 for(const e of [
   [-36.06,start,-36.06,56.7],[-47.94,54,-47.94,56.7],
   [-52,117,-48,117],[-52,145.9,-48,145.9],
   [-47.93,145.9,-47.93,end-.08],[-36.07,143,-36.07,end-.08],[-47.93,end-.08,-36.07,end-.08],
   [-36,114,-27,114],[-27,114,-27,124],[-27,124,-22,124],[-18,124,-9,124],
   [-9,124,-9,128.5],[-36,143,-9,143],
   [-33,108,-7.6,108],[-4.6,108,13,108],[-36,111,9.5,111],[13,108,13,126],
   [9.5,111,9.5,123],[-8,123,9.5,123],[-8,123,-8,126],[-8,126,9.5,126],[12.5,126,13,126]
 ])rail(...e,U);
 // A screen on the outboard edge shields the dock. The opposite side is
 // open over the road, with the stair landing beside the two silver pipes.
 const screens=[[-47.92,56.7,117],[-51.9,117,146]];
 for(const [x,n,s] of screens)wall(x-.06,x+.06,n,s,U,U+2.32,false);
 const legs=[];
 for(const x of [-47.38,-36.64])for(const z of [89.7,97.8,107.3,115.6,125.8,134.6,142.4])legs.push([x,z]);
 for(const x of [-33.5,-25.3,-9.5])for(const z of [125,141.97])legs.push([x,z]);
 legs.push([-51.1,118.5],[-51.1,140.3]);
 for(const [x,z] of legs)prop(x,z,.6,.6,F,U-F-.55,steel).stand=true;
 // Keep both ends open under the viaduct. The columns have the same
 // footprints at the terminal and at the north approach to the pad.
 const bents=[59.26,68.77,78.2,145.65];
 for(const z of bents){
   for(const x of [-46.55,-37.45])prop(x,z,.91,1.18,F,2.73,steel).stand=true;
   beam(-47.32,-36.68,z-.67,z+.67,U-.87,U-.55,navy).stand=true;
 }
 // The yellow transfer building sits below the inbound end of the train.
 // Keep the service road and the covered lane separate from the track.
 const plant=[-16,63.96,13.21,11.24,8.09];
 prop(plant[0],plant[1],plant[2],plant[3],F,plant[4],false);
 prop(-12.33,62.59,4.23,5.34,F+plant[4],5.12,false);
 // Drive-through canopy just behind the angled quay. Two protection
 // walls flank a second walking line from the front yard to the tip.
 beam(-33.26,-15.12,76.42,81.74,F+3.08,F+3.45,steel);
 for(const x of [-32.82,-15.56])for(const z of [76.91,81.25])
   prop(x,z,.36,.36,F,3.08,navy);
 // Leave space for the vault arc under both canopy openings. Use the
 // sill's finished height, including the steel cap, for the handhold.
 const canopySill=1.04,canopyHead=2.98;
 for(const [l,r] of [[-31.92,-26.23],[-21.57,-16.4]]){
   wall(l,r,76.75,77.08,F,F+canopySill,light).rail=true;
   beam(l,r,76.75,77.08,F+canopyHead,F+3.08,azure);
   for(const x of [l+.046,r-.046])prop(x,76.916,.093,.141,F+canopySill,canopyHead-canopySill,metal);
 }
 // Power cabinets and pipe manifolds on the stepped end of the island;
 // the lane along the southern edge stays open on the seaward side.
 const banks=[[-29.78,145.66,9.88,1.62,2.27],[-5.85,141.17,4.35,1.71,1.51]];
 for(const [x,z,w,d,h] of banks)prop(x,z,w,d,F,h,navy);
 const drums=[-11.53,-7.79,-4.05];
 const drumLine=145.49,jib=144.96;
 for(const x of drums)prop(x,drumLine,2.45,2.45,F,3.64,false).rounding=1.225;
 // The small loading jib faces outboard so that the two shoulders stay clear.
 prop(-36.74,jib,.47,.49,U,5.76,metal);
 beam(-37.13,-32.32,jib-.21,jib+.21,U+5.38,U+5.77,steel);
 prop(track,end-1.02,3.72,.41,U,.74,navy);
 crate(-46.56,143.28,1.65,2.04,U,1.23,steel);
 // Separate the collars, tube and walkable edges of the transporter.
 // A solid block across a collar would stop shots through the open
 // space on either side of the tube. The curved shell has no handholds.
 prop(track,car,4.31,span,U,1.62,false);
 for(const dir of [-1,1]){
   const z=car+saddle*dir;
   beam(track-2.255,track+2.255,z-.395,z+.395,U+4.28,U+4.7,false);
   prop(track,z,4.63,.91,U+1.245,.57,false).caseTop=false;
   prop(track,z+dir*.934,1.57,dir>0?.28:.154,U+2.12,1.58,false);
   for(const s of [-1,1]){
     const x=track+s*2.29;
     prop(x,z,.47,.82,U+1.475,3.15,false);
     prop(x,z,.61,1.13,U,.69,false);
     for(const h of [1.815,3.65])prop(track+s*1.655,z,.8,.53,U+h,.57,false).caseTop=false;
   }
 }
 for(const [w,h] of [[.68,2.58],[1.68,2.24],[2.25,1.75],[2.59,.92]])
   prop(track,car,w,span-.18,U+2.91-h/2,h,false).caseTop=false;
 // The cross-deck clears a supply truck below it. Its surface is a thin
 // metal grid over the two actual conduits, flush with the rail shoulder.
 beam(-36,-8,108,111,U-1.03,U-.2,false).stand=true;
 for(const x of [-32.54,-8.43])for(const z of [108.17,110.83])prop(x,z,.32,.32,F,2.58,steel).stand=true;
 // Split the elbow at equal intervals of *squared* height. This keeps
 // the radial error below 4 cm even at the crown and leaves the curved
 // undercut open. The tighter inner bend gets three short intervals.
 const rack=[];
 const outer2=(bend+pipeR)**2,inner2=(bend-pipeR)**2;
 const cut=i=>i<=3?inner2*i/3:inner2+(outer2-inner2)*(i-3)/10;
 for(const z of feeds)for(const s of [-1,1]){
   const x=s<0?inlet:outlet,p=x+s*bend;
   Object.assign(prop(p,z,2*pipeR,2*pipeR,F,bendY-F,false),{rounding:pipeR,stand:true,noPull:true});
   for(let i=0;i<13;i++){
     const h=cut(i),t=cut(i+1),a=(h+t)*.5;
     const outer=Math.sqrt(outer2-a),inner=Math.sqrt(Math.max(0,inner2-a));
     const b=beam(x+(s<0?-outer:inner),x+(s<0?-inner:outer),z-pipeR,z+pipeR,
        bendY+Math.sqrt(h),bendY+Math.sqrt(t),false);
     b.stand=b.noPull=true;
   }
 }
 for(const z of feeds){
   const b=prop(pipeMid,z,outlet-inlet,pipeR*2,pipeY-pipeR,pipeTop-pipeY+pipeR,false);
   b.stand=true;
 }
 // Maintenance tread between the pipes and the two cap strips. These
 // support a vault across the yellow rail, leaving the road open below.
 for(const [z,d] of [[111.16,.22],[112.32,.46],[113.48,.22]]){
   const b=beam(inlet,outlet,z-d/2,z+d/2,pipeTop-.13,pipeTop,false);
   b.stand=true;rack.push([z,d]);
 }
 const palms=[[-26.45,103.35],[-9.34,101.65]];
 for(const [x,z] of palms){
   prop(x,z,1.56,1.56,F,.37,0x87988e);
   prop(x,z,.31,.31,F+.37,4.07,false).rounding=.155;
 }
 prop(-21.8,100.98,3.12,10.93,F,3.04,false).rounding=.28;
 for(const [x,z] of [[-31,98],[-10.1,116.2],[-22.63,122]])prop(x,z,.19,.19,F,5.5,false);
 // The roof of the west workshop forms the blue apron alongside the pad.
 for(const z of [114.1,123.9])for(const [l,r] of [[-36,-33.5],[-29.5,-27]])
   wall(l,r,z-.1,z+.1,F,U-.55,light);
 for(const x of [-35.9,-27.1])for(const [n,s] of [[114.2,117],[120.8,123.8]])
   wall(x-.1,x+.1,n,s,F,U-.55,light);
 for(const z of [114,124])beam(-33.5,-29.5,z-.12,z+.12,F+2.72,U-.55,navy);
 for(const x of [-36,-27])beam(x-.12,x+.12,117,120.8,F+2.72,U-.55,navy);
 prop(-34.01,121.91,2.5,1.33,F,1.06,steel);
 // The east sill replaces the deck fence. A second rail through the
 // opening would still catch the body during a drop to the yard.
 const boothHead=U+2.92;
 for(const [l,r] of [[-21,-19.55],[-16.45,-9]]){
   wall(l,r,132,132.24,U,U+.94,teal).rail=true;
   beam(l,r,132,132.24,boothHead,U+3.44,navy);
 }
 beam(-19.55,-16.45,132,132.24,boothHead,U+3.44,navy);
 wall(-21,-20.75,132.24,142.75,U,U+3.44,light);
 wall(-21,-9,142.75,143,U,U+3.44,light);
 wall(-9.24,-9,132.24,142.75,U,U+.94,teal).rail=true;
 beam(-9.24,-9,132.24,142.75,boothHead,U+3.44,navy);
 beam(-21.32,-8.8,131.6,143.21,U+3.44,U+3.7,steel);
 for(const [x,z] of [[-19.6,132.12],[-16.39,132.12],[-9.13,132.13],[-9.13,137.72],[-9.13,142.67]])
   prop(x,z,.24,.24,U,3.44,metal);
 for(const x of [-17.91,-11.99])prop(x,141.8,4.31,1.25,U,.97,steel);
 prop(-12.98,133.01,4,1.17,U,.88,navy);
 // A broad dark base and a tapering three-leg mast are the long-distance
 // silhouette. Foot traffic can pass between the four perimeter legs.
 const tx=-28.22,tz=134.63;
 for(const x of [tx-4.42,tx+4.42])for(const z of [tz-4.38,tz+4.38])
   prop(x,z,1.08,1.08,U,3.78,navy);
 prop(tx,tz,4.53,4.53,F,U-F-.55,dark);
 prop(tx,tz,4.53,4.53,U,4.42,navy);
 beam(tx-5.65,tx+5.65,tz-5.65,tz+5.65,U+3.78,U+6.84,false);
 for(const [w,b,t] of [[3.33,6.84,17],[2.22,17,27],[1.23,27,35],[.48,35,40]])
   prop(tx,tz,w,w,U+b,t-b,false);
 for(const x of [-7.63,9.97,12.95])for(const z of [108.31,110.67,123.35,125.67])
   if((x>0||z>=120)&&!(x===9.97&&z>125))prop(x,z,.213,.214,F,3.36,navy);
 // Three upright cryogenic tanks, a horizontal vessel and a return walk.
 const tanks=[[-5.04,116.4,9.95],[.42,116.4,9.95],[5.88,116.4,9.95]];
 for(const [x,z,h] of tanks)prop(x,z,4.09,4.09,F,h,false).rounding=2.045;
 prop(5.17,104.55,12.61,3.7,F,4.04,false).rounding=1.85;
 prop(1.35,120.79,6.38,1.27,F,1.31,metal);
 const walls=[[-8.18,-7.92,98,107.8],[-8.18,-7.92,111,117],[-8.18,-7.92,121,126],
   [-4.53,1.1,98,98.25],[6.9,14,98,98.25],[-8,-1.3,125.75,126],[2.7,8.13,125.75,126],[13.58,13.86,98,126]];
 for(const row of walls)wall(...row,F,F+2.87,navy);
 // The white and amber launch control stack borders the east service spur.
 prop(11.13,92.84,4.94,8.08,F,10.62,light);
 const cargo=[
   [-25.72,53.04,2.31,1.73,1.25,navy],[-6.73,60.79,3.63,1.58,1.39,metal],
   [-18.31,83.62,2.79,1.63,1.69,teal],[-31.02,85.72,3.23,1.47,1.15,azure],
   [-21.93,145.31,4.08,2.14,1.47,teal],[-16.96,145.29,2.32,2.31,1.34,light],
   [-32.72,69.61,3.39,2.03,1.63,azure],[-50.12,143.29,1.94,2.64,1.11,steel],
   [-49.53,93.81,2.68,1.97,1.35,teal],[-30.92,91.42,4,1.74,1.22,light],[-27.58,96.68,2.52,2.07,1.32,metal],
   [-10.27,89.94,4.14,1.55,1.57,light],[-3.32,97.14,2.61,1.62,1.23,metal],
   [-28.67,105.36,2.07,2.85,1.26,steel],[-31.84,112.47,2.38,1.41,1.07,light],
   // Keep the western climb start out from under the ascending flight.
   [-10.14,112.76,2.17,1.44,1.09,light],[-15.69,121.51,1.96,1.52,1.75,teal],
   // The deck girders leave 3.05 m here. Keep 1.94 m above each lid.
   [-38.95,132.13,2.6,1.71,1.11,teal],[-33.5,138.61,2.26,2.23,1.11,steel],
   [-11.43,134.45,2.61,1.4,1.11,metal],[-22.05,141.56,1.97,2.71,1.14,light],
   [-1.27,141.65,1.67,3.41,1.48,teal],[8.83,138.15,3.93,1.77,1.57,light],
   [-38.12,52.6,2.32,2.17,1.64,0x596471,U],
   [-38.27,111.42,1.93,1.45,1.21,navy,U],[-46.74,114.08,1.9,2.42,1.42,light,U],
   [-37.48,120.63,2.15,1.79,1.39,light,U],[-51.03,126.6,1.34,4.3,2.18,steel,U],
   [-49.02,126.6,2.1,4.3,1.71,metal,U],[-50.31,134.71,2.12,3.05,1.26,azure,U],
   [-30.11,120.55,2.31,2.53,1.17,azure,U],[-34.11,124.87,2.44,1.85,1.29,metal,U],
   [-23.42,129.12,2.44,2.15,1.32,steel,U],[-12.36,127.44,2.36,1.8,1.28,metal,U]
 ];
 for(const [x,z,w,d,h,c,y=F] of cargo)crate(x,z,w,d,y,h,c);
 // One page of UVs for the painted apron and all of the bilingual signs.
 // The shadows are a static projection of the actual decks and cargo; no
 // per-frame shadow caster or material per sign is needed.
 function markings(K){
   const {mobile,T,stamp,mat,mesh}=K;
   const panels=[
     ['发射区','L 07   /   LAUNCH COMPLEX','#ff963f'],['整备库','01   /   ASSEMBLY','#62d9e5'],
     ['发射台','02   /   LAUNCH PAD','#ffab3f'],['指挥舱','03   /   TELEMETRY','#61e2db'],
     ['燃料场','04   /   STORAGE','#f6ba48'],['运载轨道','01   /   TRANSFER LINE','#62d9e5'],
     ['水平试车间','NE   /   TEST STAND','#ffd45b'],['码头','02   /   QUAY','#76e0e8']
   ];
   const tex=stamp((c,w,h)=>{
     c.scale(w/1536,h/1024);
     c.save();c.beginPath();c.rect(0,0,1024,1024);c.clip();
     c.scale(1024/66,1024/58);c.translate(52,-88);
     const paint=(x,z,a,b,col)=>{c.fillStyle=col;c.fillRect(x,z,a,b)};
     const line=(pts,w,col,dashes=[])=>{
       c.strokeStyle=col;c.lineWidth=w;c.setLineDash(dashes);
       c.beginPath();for(const [x,z] of pts)c.lineTo(x,z);c.stroke();c.setLineDash([]);
     };
     const write=(x,z,txt,w,rot=pi,col='#e5dfbe')=>{
       c.save();c.translate(x,z);c.rotate(rot);c.scale(.01,.01);c.textAlign='center';
       c.textBaseline='middle';c.font='900 149px Arial,sans-serif';c.fillStyle=col;c.fillText(txt,0,0,w*100);c.restore();
     };
     const road='#55626a',gold='#f6c153',white='#e8e3cf';
     paint(-52,88,66,58,'#949fa2');paint(-52,92,66,6,road);
     paint(-33,91,24.32,39,road);paint(-49.53,98,14.17,48,'#51616c');
     paint(-36,124,28,19,'#617583');paint(-8,98,22,28,'#465d74');
     paint(-8,126,22,20,road);paint(.49,88,7.02,10,road);
     let seed=1720;const rnd=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
     for(let x=-52;x<14;x+=2.75)for(let z=88;z<146;z+=2.9){
       paint(x,z,2.75,2.9,rnd()<.5?'#e9e5e011':'#1e344410');
       paint(x,z,.048,2.9,'#283c465c');paint(x,z,2.75,.047,'#253a495a');
     }
     for(const z of [92.24,97.8])line([[-51.7,z],[-36,z]],.12,white);
     line([[.77,88],[.77,92],[-11,92]],.13,white);line([[7.24,88],[7.24,92],[8.67,92]],.13,white);
     line([[4,88],[4,95],[-14.15,95],[-14.15,128.3],[13.9,128.3]],.1,gold,[1.68,1.02]);
     line([[-11,97.4],[-11,125.4],[13.94,125.4]],.12,white);
     line([[-17.3,97.4],[-17.3,123.5]],.12,white);
     line([[-42,90],[-42,145.8]],.11,white,[1.8,1.21]);
     for(const [x,z] of [[-19.96,116],[-6.1,100],[-34.5,100]])for(const d of [0,-.65])
       line([[x-.76,z+d-.54],[x,z+d-.1],[x+.76,z+d-.54]],.18,gold);
     for(let i=0;i<10;i++)paint(1.28+i*.55,90.2,.33,1.31,white);
     for(const [x,z] of tanks){
       c.beginPath();c.arc(x,z,2.42,0,2*pi);c.strokeStyle=gold;c.lineWidth=.13;c.stroke();
     }
     write(-20,113,'L 07',4.02);write(-31.5,126.2,'01',3.1,0);write(4,136.8,'04',3.1,half);
     for(const [x,z,w,d,,,level] of cargo)if(!level){
       c.strokeStyle='#f0d19b';c.lineWidth=.088;c.strokeRect(x-w*.5-.24,z-d*.5-.24,w+.48,d+.48);
     }
     for(let i=0;i<2100;i++)paint(rnd()*66-52,rnd()*58+88,.05+rnd()*.15,.06,rnd()>.5?'#212e3540':'#e7eced39');
     c.beginPath();
     function cast(l,r,n,s,t){
       const x=t*.54,z=-t*.4;
       c.moveTo(l,n);c.lineTo(l+x,n+z);c.lineTo(r+x,n+z);c.lineTo(r+x,s+z);
       c.lineTo(r,s);c.lineTo(l,s);c.closePath();
     }
     for(const d of decks)cast(...d,3.6);for(const d of runs)cast(...d.slice(0,4),2.2);
     for(const [x,z,w,d,h,,level] of cargo)if(!level)cast(x-w/2,x+w/2,z-d/2,z+d/2,h);
     for(const [x,z,h] of tanks)cast(x-1.83,x+1.83,z-1.55,z+1.55,h);
     cast(-1.13,11.47,102.7,106.4,4);cast(-21,-9,132,143,7.3);
     cast(tx-1.19,tx+1.19,tz-1.19,tz+1.19,36);cast(-23.36,-20.24,95.52,106.44,3.04);
     for(const d of walls)cast(...d,2.87);
     c.fillStyle='#0d273d4d';c.fill();
     for(const [l,r,n,s] of decks)paint(l,n,r-l,s-n,'#081d3334');
     line([[13.52,136],[13.52,139.71],[2.54,145.51]],.13,gold);
     c.restore();
     panels.forEach(([title,en,tint],i)=>{
       c.save();c.translate(1024,128*i);
       paint(0,0,512,128,'#122632');paint(10,10,9,108,tint);paint(414,108,82,5,tint);
       c.fillStyle='#f5fafa';c.font='bold 51px "Microsoft YaHei",sans-serif';c.fillText(title,37,68,425);
       c.fillStyle=tint;c.font='bold 21px Arial,sans-serif';c.fillText(en,39,103,445);c.restore();
     });
   },mobile?1152:1536,mobile?768:1024);
   const atlas=mat(0xffffff,{map:tex.map});
   const paving=new T.BufferGeometry();
   paving.setAttribute('position',new T.Float32BufferAttribute(apron.flatMap(([x,z])=>[x,F,z]),3));
   paving.setAttribute('uv',new T.Float32BufferAttribute(apron.flatMap(([x,z])=>[
     (1+(x+52)*1022/66)/1536,(146-z)/58
   ]),2));
   paving.setIndex([0,2,1,0,3,2,0,4,3]);
   mesh(paving,atlas);
   function panel(x,y,z,w,a,i){
     const g=new T.PlaneGeometry(w,w/4),uv=g.getAttribute('uv');
     for(let j=0;j<4;j++){
       const u=uv.getX(j),v=uv.getY(j);
       uv.setXY(j,(1026+u*508)/1536,1-(128*i+2+124*(1-v))/1024);
     }
     mesh(g,atlas,x,y,z,a);
   }
   return panel;
 }
 function draw(K,G,D){
   const {box,beam,mesh,sign,rod,mobile,T}=K,{white,red,hazard,patch,cyl,glass,screen}=D;
   const panel=markings(K);
   const n=mobile?12:18;
   const hoop=(x,y,z,r,len,c,a=0,b=0)=>mesh(new T.CylinderGeometry(r,r,len,n,1,true),c,x,y,z,0,a,b);
   const sheet=(x,y,z,w,d,c)=>mesh(new T.PlaneGeometry(w,d),c,x,y,z,0,0,-half);
   // The custom painted polygon has no rectangular foundation. Close
   // every face below the waterline without extending a slab over the sea.
   for(let j=0;j<apron.length;j++){
     const [x,z]=apron[j],[u,v]=apron[(j+1)%apron.length];
     const width=Math.hypot(u-x,v-z),yaw=Math.atan2(z-v,u-x);
     for(const [depth,h,d,c] of [[1.86,3.716,.058,0x536571],[.423,.326,.105,navy],[2.74,.135,.094,0xb7b49a]])
       box((x+u)/2,F-depth,(z+v)/2,width,h,d,c,yaw);
   }
   for(const [x,z] of legs){
     box(x,F+.25,z,.75,.49,.75,navy);box(x,U-.67,z,.94,.25,.94,metal);
   }
   // One continuous pair of rails runs onto the island. The white kerbs
   // are shallow enough to cross sideways at walking speed.
   box(track,U-.1,mid,12,.2,run,0x35414e);
   // A steel expansion joint spans the last sloping and first level
   // triangles so neither bank exposes an open sub-pixel edge at 45°.
   box(track,U-.012,start,11.99,.088,.163,metal);
   box(4,F-.027,quay,6.96,.093,.144,metal);
   sheet(track,U+.022,mid,.45,run,0x28477a);
   for(const s of [-1,1]){
     const X=track+s*3.85;
     box(X,U-.014,mid,4.3,.068,run,pearl);
     box(track+5.94*s,U-.284,mid,.16,.53,run,0x5c6870);
     for(const [off,w,c] of [[.36,.14,pearl],[.54,.08,metal],[5.41,.095,0xe8b22b]])
       box(track+off*s,U+.026,mid,w,.022,run,c);
     // A dark rebate, steel channel and a thin bevel shade the inside
     // edge of each shoulder. The raised illusion is all in the paint:
     // running, sliding and landing still use the one continuous slab.
     for(const [off,w,c] of [[1.095,.19,0x2c3741],[1.26,.14,0x1f2931],
        [1.5,.34,0x10171c],[1.688,.036,0x77818a],[1.749,.086,0xc1c6c7],[1.82,.056,0xd9dada]])
       sheet(track+s*off,U+.025,mid,w,run,c);
     for(let z=start+1.6;z<end;z+=mobile?6.4:3.2){
       sheet(track+1.391*s,U+.03,z,.622,.184,0x485460);
       sheet(track+1.391*s,U+.031,z-.099,.622,.036,metal);
     }
     for(let z=start+4;z<end;z+=4)sheet(X,U+.024,z,4.3,.03,metal);
     // Baked contact strip below the carriage and each outrigger.
     sheet(track+2.192*s,U+.028,car,.688,span+.17,0x7b8690);
     sheet(track+2.6075*s,U+.028,car,.143,span+.17,0xa8b1b7);
     for(const dir of [-1,1]){
       const pos=car+dir*saddle;
       patch(track+2.36*s,U+.022,pos,3.18,3.68);
     }
     for(const z of [65,80,96,112,128,143])box(X,U-.623,z,2.38,.129,.38,white);
     const tx=track+s*1.28;
     box(tx,U+.46,end-1.276,.54,.38,.13,dark);
     box(tx,U+.53,end-1.351,.37,.122,.03,red);
     for(const z of bents){
       const x=track+4.55*s;
       box(x,F+.65,z,.947,.16,1.205,gold);
       box(x,F+.842,z,.947,.193,1.205,navy);
       for(const i of [-1,1])beam([x,F+2.31,z],[x,F+2.93,z+i*1.55],.21,metal);
     }
   }
   sign(track,U+.462,end-1.229,1.79,.28,hazard,pi);
   for(const z of [end-4.4,end-3.7,end-3])sheet(track,U+.037,z,3.52,.155,gold);
   beam([-36.74,U+3.74,jib],[-34.49,U+5.45,jib],.151,steel);
   for(const a of [-.08,.08])rod([-32.7+a,U+5.38,jib],[-32.7+a,U+3.54,jib],.027,dark);
   box(-32.7,U+3.48,jib,.35,.26,.29,gold);
   if(!mobile)mesh(new T.TorusGeometry(.152,.032,5,9,pi*1.53),steel,-32.7,U+3.24,jib,0,pi);
   // The tripod and cable are drawn by paintHarbourLine. Keep the landing
   // flat at both ends of the ride and carry the load into the viaduct.
   box(-46.09,U-.371,zip+.43,3.82,.563,4.44,steel);
   for(const off of [-1.37,.3,1.97])
     beam([-47.78,U-.566,zip+off],[-45.24,U-1.34,zip+off],.219,navy);
   for(const z of [start+.08,54]){
     box(-47.935,U+.59,z,.129,1.18,.132,orange);
     box(-47.935,U+1.17,z,.139,.109,.139,white);
   }
   for(let j=0;j<11;j++)box(-47.69,U+.047,start+.4+j*.349,.5,.016,.166,gold,pi/7);
   panel(-47.8,U+1.39,58.87,2.86,half,7);
   box(-47.939,U+1.39,58.87,.17,.84,2.98,navy);
   for(const [x,a,b] of screens){
     const z=(a+b)*.5,h=b-a;
     box(x,U+.29,z,.142,.58,h,navy);
     box(x,U+1.41,z,.029,1.67,h,glass);
     box(x,U+2.27,z,.16,.12,h,steel);box(x,U+2.21,z,.163,.043,h,orange);
     const cuts=Math.ceil(h/4.7);
     for(let i=0;i<=cuts;i++)box(x,U+1.17,a+i*h/cuts,.199,2.4,.15,steel);
   }
   for(const [x,z,w,d,,,y=F] of cargo)patch(x,y+.017,z,w+1.44,d+1.28);
   // Continue the apron below the original rail gauge. Short inlaid
   // strips cross the seams, leaving the three outside railings legible.
   const stripe=(x,z,w,d,c)=>box(x,F+.015,z,w,.023,d,c);
   for(const [a,b,z] of [[-36.4,-15.31,56.7],[-49.6,-3.4,quay],[-52,14,88],[-52,2.65,146]]){
     box((a+b)/2,F-.027,z,b-a,.083,.156,metal);
     stripe((a+b)/2,z,b-a,.037,navy);
   }
   for(const [a,b] of [[56.7,88],[146,end]]){
     box(track,F+.004,(a+b)/2,12,.006,b-a,steel);
     for(const s of [-1,1])stripe(track+s*3.83,(a+b)/2,.091,b-a,pearl);
     for(let j=a+1.17;j<b-.76;j+=2.29)stripe(track,j,.136,1.34,gold);
   }
   // A yellow launch services stack marks the bend between the low
   // causeway and the railway. The bulk of both volumes is collidable.
   {
     const [x,z,w,d,h]=plant;
     const cap=0xf7ad21;
     box(x,F+h*.5,z,w,h,d,light);
     box(x,F+2.39,z,w+.048,4.72,d+.046,cap);
     for(const y of [.17,4.84,h-.1])box(x,F+y,z,w+.21,.273,d+.22,navy);
     box(x,F+6.48,z,w+.056,.923,d+.058,steel);
     box(-12.33,F+h+2.56,62.59,4.23,5.12,5.34,pearl);
     for(const [a,b,c] of [[.21,.42,navy],[3.91,.41,cap],[4.66,.81,dark]])
       box(-12.33,F+h+a,62.59,4.36,b,5.48,c);
     for(const s of [-1,1]){
       const p=x+s*(w/2+.04);
       box(p,F+1.61,z,.112,3.18,2.67,navy);
       box(p+s*.041,F+1.44,z,.073,2.84,2.38,metal);
       for(const offset of [-3.94,3.94])box(p,F+1.54,z+offset,.068,1.11,1.98,steel);
       for(let j=-2;j<=2;j++)box(p,F+6.52,z+2*j,.108,1.17,.112,metal);
     }
     panel(x,F+5.94,z+d/2+.081,5,0,0);
     patch(x,F+.009,z,w+2,d+2);
     box(4,F+.005,78.25,7,.009,19.5,0x55626a);
     for(const p of [.77,7.24])stripe(p,78.25,.133,19.5,pearl);
     for(let j=0;j<6;j++)stripe(4,70+j*3.06,.13,1.91,gold);
     for(let j=0;j<6;j++)stripe(-25.5+j*.51,72,.23,1.13,pearl);
   }
   stripe(-24,84.6,.092,6.51,gold);
   stripe(-24,66.7,.092,21.72,gold);
   for(const x of [-25.77,-22.23]){
     stripe(x,79.24,.125,6.47,pearl);
     box(x,F+3.028,79.08,.266,.14,4.67,dark);
     box(x,F+2.947,79.08,.112,.038,4.54,white);
   }
   for(const x of [-32.82,-15.56])for(const z of [76.91,81.25]){
     box(x,F+.621,z,.401,.158,.401,gold);
     box(x,F+2.821,z,.433,.518,.437,metal);
     for(const s of [-1,1])beam([x,F+2.39,z],[x+s*.39,F+3.08,z],.102,steel);
   }
   for(const z of [76.439,81.729]){
     const s=z<80?-1:1;
     box(-24.19,F+3.288,z,18.22,.284,.147,navy);
     box(-24.19,F+3.189,z+.062*s,18.21,.071,.062,orange);
     for(const x of [-29.89,-18.48])box(x,F+3.269,z+.081*s,3.11,.074,.065,white);
   }
   for(const [x,w] of [[-29.075,5.69],[-18.985,5.17]]){
     box(x,F+canopySill-.026,76.915,w,.062,.369,steel);
     box(x,F+.249,76.914,w,.36,.354,azure);
   }
   // Paint the forward loading bay and the service strip behind the mast.
   for(const s of [-1,1]){
     stripe(-32.72,69.61+s*1.57,4.41,.081,gold);
     stripe(-32.72+s*2.17,69.61,.081,3.14,gold);
   }
   stripe(-22,143.68,29,.103,pearl);
   for(let j=0;j<7;j++)stripe(-35.18+4.18*j,147.18,2.38,.094,gold);
   for(const [x,z,w,d,h] of banks){
     box(x,F+h+.022,z,w+.056,.072,d+.046,metal);
     for(const s of [-1,1]){
       const p=z+d*.5*s;
       box(x,F+.16,p,w,.228,.046,orange);
       box(x,F+h*.615,p,w-.24,h*.566,.067,steel);
       for(const k of [-1,0,1]){
         const u=x+k*w/3;
         box(u,F+h*.61,p+s*.038,w/3-.237,h*.453,.066,dark);
         for(let j=1;j<=3;j++)box(u,F+h*(.399+j*.103),p+s*.077,w/3-.36,.046,.041,metal);
       }
     }
     patch(x,F,z,w+.88,d+.96);
   }
   for(const x of drums){
     cyl(x,F+1.83,drumLine,1.202,3.53,light,n);
     for(const [h,t,c] of [[.16,.31,navy],[1.14,.186,orange],[3.43,.31,steel]])
       hoop(x,F+h,drumLine,1.238,t,c);
     cyl(x,F+3.613,drumLine,.736,.083,navy,n);
     for(const s of [-1,1])box(x+s*.834,F+2.31,drumLine-.859,.097,1.94,.097,metal);
     patch(x,F,drumLine,3.73,3.77);
   }
   patch(-24.24,F,79.11,20.64,7.33);
   patch(-42,F,144.58,14.48,6.58);
   // Rail transporter with an octagonal end frame, shock mounts and a
   // long launch tube. The approach and return present different ends.
   box(track,U+.48,car,3.47,.88,span-.17,dark);
   box(track,U+1.22,car,4.29,.66,span,navy);
   box(track,U+1.585,car,4.31,.07,span,steel);
   cyl(track,U+2.91,car,1.286,span-.18,pearl,n,0,half);
   patch(track,U+.023,car,7.4,span+3.7);
   for(const [off,w,c] of [[-9.68,.41,dark],[-7.28,.36,gold],[-6.8,.14,steel],[0,.11,metal],
      [5.91,.41,azure],[6.43,.23,orange],[9.63,.5,navy]])hoop(track,U+2.91,car+off,1.31,w,c,0,half);
   for(const s of [-1,1]){
     const z=car+saddle*s,frame=s<0?dark:0x77848b;
     cyl(track,U+2.91,z+s*.751,1.08,.342,steel,n,0,half);
     cyl(track,U+2.91,z+s*.931,.925,.05,dark,n,0,half);
     if(s<0){
       cyl(track,U+2.91,z-.978,.736,.064,0x465f71,n,0,half);
       hoop(track,U+2.91,z-.969,.783,.087,metal,0,half);
     }else{
       // The nozzle sits inside the rear collar. Three concentric lips
       // give it depth without filling the hole in the outer frame.
       for(const [k,r,col] of [[.973,.81,metal],[1.014,.69,navy],[1.056,.48,dark]])
         cyl(track,U+2.91,z+k,r,.04,col,n,0,half);
     }
     box(track,U+4.49,z,4.51,.42,.79,frame);
     box(track,U+1.53,z,4.63,.57,.91,frame);
     for(const t of [-1,1]){
       const x=track+t*2.29;
       box(x,U+3.05,z,.47,3.15,.82,frame);
       box(x,U+.517,z,.61,.346,1.13,metal);
       box(track+t*2.56,U+.57,z,.095,.126,.69,gold);
       beam([track+t*1.45,U+1.48,z],[x,U+.63,z],.29,steel);
       for(const j of [-1,1]){
         beam([track+t*.86,U+2.91+j*.85,z],[x,U+3.04+j*1.36,z],.36,dark);
         beam([track+t*1.39,U+3.04+j*1.46,z],[x,U+3.04+j*.62,z],.319,frame,.817);
         cyl(track+t*2.28,U+3.05+j*1.3,z+s*.428,.112,.072,light,8,0,half);
       }
       box(track+t*1.76,U+.436,z-s*1.32,.53,.62,2.33,steel);
       if(!mobile)for(const off of [.64,1.41,2.15])
         cyl(track+t*1.956,U+.387,z-s*off,.373,.195,dark,10,half);
     }
     for(const j of [-1,1])box(track+s*2.139,U+1.2+j*.195,car,.067,.046,span-3.5,metal);
     box(track+s*1.29,U+2.91,car,.041,.23,4.69,azure);
     for(const k of [-6.31,-.47,6.27])box(track+s*2.14,U+1.184,car+k,.073,.12,.51,gold);
   }
   // The blue staging apron meets the unbroken shoulder just before the
   // mast. Mark the edge, lane and tie-downs without adding another step.
   sheet(-31.5,U+.014,119,8.82,9.82,0x3e6188);
   sheet(-31.5,U+.014,126.8,8.82,5.78,0x3e6188);
   for(const x of [-35.68,-27.32])sheet(x,U+.021,121.99,.105,15.86,pearl);
   for(const z of [114.27,119.42,124.62,129.52])sheet(-31.5,U+.021,z,8.23,.064,metal);
   for(const x of [-31.66,-28.56])for(const z of [119.04,122.07]){
     sheet(x,U+.029,z,.52,.071,gold);sheet(x,U+.029,z,.072,.52,gold);
   }
   // Sources and service lines are usable cover. The exposed silver
   // tubes sit inside their walkable steel web across the road.
   for(const s of [-1,1]){
     const z=109.5+s*.75;
     cyl(-21.95,U-.473,z,.457,28.1,light,n,half);
     for(const x of [-35.21,-30.37,-25.5,-20.64,-15.8,-8.58])hoop(x,U-.473,z,.488,.24,steel,half);
     for(const h of [-.058,-.95])box(-22,U+h,109.5+s*1.412,28,.134,.17,steel);
     for(let i=0;i<17;i++){
       const x=-36+i*28/17;
       beam([x,U-.91,109.5+s*1.395],[x+28/17,U-.111,109.5+s*1.395],.129,metal);
     }
   }
   // The continuous centre tread closes the gap between rounded pipes.
   // Toe strips leave the sides of both pipes visible from the roadway.
   box(-22,U-.054,109.5,28,.11,.68,steel);
   for(const s of [-1,1]){
     box(-22,U-.032,109.5+s*1.24,28,.086,.36,steel);
     box(-22,U+.016,109.5+s*.309,28,.02,.051,gold);
   }
   for(let i=0;i<=14;i++)box(-35.94+i*1.99,U-.016,109.5,.12,.075,2.96,metal);
   for(const x of [-23,-14])patch(x,F,109.5,12,5.8);
   // The silver feed returns rise out of the yard and curl onto the
   // elevated rack. Each bend has a true circular section at both ends.
   const len=outlet-inlet,pipeTint=0xacbac5;
   const elbow=new T.TorusGeometry(bend,pipeR,mobile?8:12,mobile?6:8,half);
   for(const z of feeds){
     hoop(pipeMid,pipeY,z,pipeR,len,pipeTint,half);
     for(const s of [-1,1]){
       const x=s<0?inlet:outlet,p=x+s*bend;
       mesh(elbow,pipeTint,x,bendY,z,0,s<0?half:0);
       hoop(p,(F+bendY)*.5,z,pipeR,bendY-F,steel);
       for(const [h,r,t,c] of [[F+.16,.479,.32,navy],[F+.45,.452,.16,gold],
          [bendY-.21,.456,.22,navy],[bendY-.062,.491,.102,metal]])
         cyl(p,h,z,r,t,c,mobile?8:12);
       patch(p,F,z,1.98,1.98);
     }
     for(let j=0;j<=4;j++)hoop(inlet+.15+(len-.3)*j/4,pipeY,z,.449,.182,steel,half);
   }
   for(const [z,d] of rack)box(pipeMid,pipeTop-.065,z,len,.13,d,navy);
   for(const s of [-1,1]){
     const z=112.32+s*1.197;
     box(pipeMid,pipeY-pipeR+.016,z,len,.137,.128,dark);
     for(let j=0;j<14;j++){
       const x=inlet+len*j/14;
       beam([x,pipeY-pipeR,z],[x+len/14,pipeTop-.061,z],.108,steel);
     }
   }
   for(let j=0;j<=14;j++){
     const x=inlet+.055+(len-.11)*j/14;
     box(x,pipeTop-.019,112.32,.11,.07,2.53,steel);
     if(j%2===0)for(const z of [111.123,113.517])box(x,pipeY,z,.112,.78,.128,navy);
   }
   for(const [x,z] of palms)G.palm(x,F+.37,z,5.89);
   // Long electric tractor with a blue chevron, wheel wells and side skirts.
   {
     const x=-21.8,z=100.98;
     patch(x,F,z,6,14);
     box(x,F+.64,z,2.78,.65,10.81,steel);box(x,F+1.97,z-.19,3.06,2.1,10.55,light);
     box(x,F+1.874,z-.19,3.083,1.75,10.29,0x153c74);
     box(x,F+1.27,z+5.15,2.77,1.11,.48,navy);
     box(x,F+1.27,z+5.417,2.48,.065,.07,white);
     for(const s of [-1,1]){
       for(const dz of [-4.33,-3.03,3.42,4.71]){
         const zz=z+dz;
         cyl(x+s*1.39,F+.5,zz,.5,.39,dark,10,half);
         cyl(x+s*1.594,F+.51,zz,.365,.065,metal,10,half);
       }
       for(const j of [-1,1])box(x+s*1.553,F+1.88+j*.37,z+.85,.062,.88,2.13,pearl,0,0,j*.383);
       box(x+s*1.559,F+1.88,z-.859,.059,1.79,.28,azure);
     }
   }
   for(const [x,z] of [[-31,98],[-10.1,116.2],[-22.63,122]]){
     box(x,F+2.66,z,.18,5.32,.18,metal);
     beam([x,F+5.22,z],[x+.45,F+5.65,z],.189,steel);
     box(x+.877,F+5.62,z,.948,.173,.329,steel);box(x+.877,F+5.52,z,.848,.051,.3,white);
   }
   for(const [l,r,a,b] of walls){
     const x=(l+r)/2,z=(a+b)/2,w=r-l,d=b-a;
     box(x,F+2.89,z,w+.047,.127,d+.047,orange);
     box(x,F+.129,z,w+.087,.238,d+.087,metal);
   }
   for(const [x,z,h] of tanks){
     cyl(x,F+h*.5,z,2,h,steel,n);
     for(const [b,len,r,c] of [[.3,.6,2.06,navy],[3.51,.118,2.02,light],[6.17,.1,2.02,metal],[h-.18,.22,2.067,metal]])hoop(x,F+b,z,r,len,c);
     mesh(new T.CylinderGeometry(2.014,2.014,h-.29,4,1,true,-2.33,.53),0x0f4c91,x,F+h*.49,z);
     cyl(x,F+h+.158,z,.56,.313,navy,10);
     cyl(x,F+h+.3,z,.727,.079,metal,10);
     for(const dx of [-.39,.39])box(x+dx,F+h-.21,z-2.043,.113,.168,.22,steel);
     patch(x,F,z,7.5,7.5);
   }
   {
     const x=5.17,z=104.55,w=12.1;
     cyl(x,F+2.2,z,1.81,w,pearl,n,half);
     for(const s of [-1,1]){
       const end=x+s*5.9;
       cyl(end,F+2.2,z,1.78,.48,metal,n,half);
       cyl(end+s*.28,F+2.2,z,.717,.32,navy,n,half);
       hoop(x+s*3.78,F+2.2,z,1.846,.31,navy,half);
       box(x+s*3.78,F+.38,z,.438,.76,3.31,steel);
     }
     patch(x,F,z,14.1,5.9);
   }

   for(const [x,z,yaw] of [[-7.85,102.46,half],[-8.24,114.23,-half]])panel(x,F+1.86,z,3.57,yaw,4);
   box(11.13,F+2.53,92.84,4.97,5.1,8.1,0xe4a01c);
   for(const h of [5.19,9.91])box(11.13,F+h,92.84,5.05,.37,8.18,navy);
   box(11.13,F+10.74,92.84,5.44,.253,8.71,steel);
   box(8.58,F+7.47,92.84,.079,4.34,7.65,0x637d95);
   for(const z of [89.23,91,92.84,94.62,96.47])box(8.53,F+7.47,z,.117,4.5,.099,metal);
   panel(8.582,F+2.97,92.84,5.76,-half,0);panel(11.13,F+3.16,88.73,4.21,pi,6);
   // The mast's form shows the launch direction clearly from offshore.
   const M=(x,h,z,w,t,d,c)=>box(tx+x,U+h,tz+z,w,t,d,c);
   const spar=(x,h,z,a,b,c,d,col)=>beam([tx+x,U+h,tz+z],[tx+a,U+b,tz+c],d,col);
   patch(tx,U,tz,14.21,14.21);
   for(const [h,t,w,c] of [[3.94,.32,11.26,dark],[5.19,2.22,10.88,navy],[6.43,.31,11.47,dark],[6.75,.18,10.26,steel]])M(0,h,0,w,t,w,c);
   for(const s of [-1,1]){
     for(const x of [-4.79,-2.4,0,2.4,4.79]){
       M(x,5.23,s*5.486,.145,2.08,.098,steel);
       M(s*5.486,5.23,x,.098,2.08,.145,steel);
     }
     for(const z of [-4.38,4.38]){
       M(s*4.42,.445,z,1.368,.89,1.36,steel);
       M(s*4.42,2.76,z,1.138,.238,1.12,gold);
     }
     for(const h of [4.78,5.77]){
       M(0,h,s*5.52,10.88,.08,.102,steel);
       M(s*5.52,h,0,.102,.08,10.88,steel);
     }
     M(0,6.38,s*5.77,11.41,.078,.108,metal);
     M(s*5.77,6.38,0,.108,.078,11.41,metal);
     M(0,3.716,s*4.94,4.62,.129,.229,white);
     M(s*4.91,3.716,0,.229,.129,4.62,white);
     panel(tx,U+5.208,tz+s*5.605,3.79,s>0?0:pi,2);
     sign(tx+s*2.307,U+1.08,tz,3.27,.31,hazard,s*half);
   }
   const mast=[[6.84,1.65],[16.81,1.65],[17.15,1.106],[26.78,1.106],[27.14,.605],[34.9,.605],[35.2,.23],[40,.23]];
   for(let i=1;i<mast.length;i++){
     const [a,u]=mast[i-1],[b,v]=mast[i];
     mesh(new T.CylinderGeometry(v*1.12,u*1.12,b-a,8,1,false,pi/8),i%2?navy:metal,tx,U+(a+b)*.5,tz);
   }
   for(const s of [-1,1]){
     for(const j of [-1,1]){
       const d=s*4.61,v=j*4.61;
       spar(d,6.78,v,1.1*s,16.74,1.1*j,.368,steel);
       spar(d,6.78,v,1.15*s,9.28,j*1.23,.26,dark);
       spar(3.14*s,10.81,3.14*j,1.15*s,10.81,1.23*j,.18,steel);
       spar(3.14*s,10.81,3.14*j,1.12*s,13.47,1.13*j,.15,steel);
       rod([tx+d,U+6.78,tz+v],[tx+s*.47,U+27.29,tz+j*.47],.032,steel);
       M(s*.75,29.1,j*.75,.073,6.37,.078,metal);
     }
     M(s*2.71,23.11,0,4.12,.49,1.21,metal);
     spar(s*4.48,23.13,0,s,21.17,0,.23,navy);
     M(0,12.11,s*1.723,.186,10.22,.127,metal);
     M(s*.986,21.91,.46,.221,10.12,.086,light);
     M(s*4.66,23.4,0,.26,.19,.23,red);
   }
   M(0,27.43,0,2.44,.59,2.44,light);M(0,35.1,0,1.35,.34,1.36,metal);M(0,40.1,0,.47,.33,.47,red);
   for(const [x,z,w,a] of [[-31.5,114,4,pi],[-31.5,124,4,0],[-36,118.9,3.8,-half],[-27,118.9,3.8,half]]){
     const c=Math.cos(a),s=Math.sin(a);
     for(const t of [-1,1])box(x+c*t*w*.5,F+1.417,z-s*t*w*.5,.145,2.834,.253,navy,a);
     box(x,F+2.697,z,w-.31,.041,.223,white,a);
     panel(x+.143*s,F+2.93,z+.143*c,1.27,a,1);
   }
   for(const x of [-17.91,-11.99]){
     box(x,U+1.023,141.8,4.39,.108,1.28,metal);
     box(x,U+2.076,142.646,3.24,1.27,.186,dark);
     sign(x,U+2.076,142.549,3.11,1.128,screen,pi);
     box(x,U+3.383,137.87,.41,.095,6.67,white);
   }
   panel(-18,U+3.061,131.975,2.56,pi,3);
   panel(-41.98,U-.266,87.966,1.98,pi,5);
   for(const [x,z,w,a,c] of [[-18,123.95,3.7,0,1],[-34.5,108.06,2.77,0,0],[-6.1,108.06,2.77,0,0],
      [11,125.95,2.79,0,0],[-9.05,130.25,3.23,half,0]])box(x,U+.025,z+(c?.16:0),w,.026,.089,gold,a);
 }
 // Only the inboard edge beyond the end of the short guard is open.
 const dropEdge={x:decks[0][1],from:screens[0][1],to:runs[0][2],top:U};
 return {names,level,zone,draw,points,dropEdge};
}
