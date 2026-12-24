'use strict';
// H3. The raised instrument room, switchback glass and both bridge ends
// share the same survey coordinates as the walk surfaces and balustrades.
function detailCentrifuge(K,G,plan,A){
 const {T,box,mesh,beam,rod,sign,stamp,mat,tile}=K;
 const {patch,shade,pool,cyl,frame,iron,silver,ice,navy,steel,white,blue,acid,amber,red,gold,
   plate,fixture,hazard,screen,planet,monitor,glass,fade,cool,redSpill,orangeFloor}=A;
 const C=-7.34,V=C+4,D=C+1.2,both=[-1,1],pi=Math.PI,half=pi/2,{sin,cos}=Math;
 const lamp=fade('#f9ffffac','#91e5ff33'),warm=fade('#ffde9bb9','#ffbf5c35'),
   dim=fade('#040914ac','#0b102a60'),gray=0x8d9ba5,ink=0x121e2a,cyan=0x087389;
 const banner=stamp((c,w,h)=>{
   c.fillStyle='#0b687b';c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(w,h);c.lineTo(h*.94,h);c.fill();
   c.fillStyle='#d6f8fa';c.font='bold 68px Arial';c.fillText('CENTRIFUGE',h*1.1,103);
   c.font='bold 22px monospace';c.fillText('H3   /   ROTATION LAB',h*1.12,48);
   c.fillRect(w-138,63,80,6);c.fillRect(w-138,78,45,6);
 },832,134);
 const energy=stamp((c,w,h)=>{
   const g=c.createLinearGradient(0,0,w,h);
   g.addColorStop(0,'#fff789');g.addColorStop(.46,'#ffcb09');g.addColorStop(1,'#ea8604');
   c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#fff6bd';
   c.beginPath();for(const [x,y] of [[230,20],[53,271],[97,271],[48,412],[195,208],[147,208]])c.lineTo(x,y);c.fill();
   c.fillStyle='#21221b';c.font='900 italic 52px Arial';c.fillText('VOLT',14,389);
   c.fillRect(15,31,46,9);c.font='bold 15px Arial';c.fillText('E N E R G Y',18,412);
 },224,448);
 const data=stamp((c,w,h)=>{
   c.fillStyle='#051527';c.fillRect(0,0,w,h);c.fillStyle='#0d3d57';c.fillRect(0,0,w,30);
   c.fillStyle='#ddf5ff';c.font='bold 15px monospace';c.fillText('03   /   R O T A T I O N         CHANNEL  02',16,20);
   for(let j=0;j<3;j++){
     const x=20+j*137;c.fillStyle='#83d9f6';c.font='bold 21px monospace';c.fillText(['17.5','1.03','24.8'][j],x,58);
     for(let i=0;i<22;i++){
       const z=(2+cos(i*.42+j)*1.5+sin(i*28+j*.83)) * 11;
       c.fillStyle=i%6?'#299ec6':'#98ead6';c.fillRect(x+i*5,127-z,3,z);
     }
     c.strokeStyle='#608091';c.strokeRect(x-3,66,115,65);
   }
   for(let i=0;i<7;i++)for(let j=0;j<5;j++){
     c.fillStyle=j===0?'#329cf4':'#a8d7cd';c.fillRect(j*83+17,i*11+152,25+28*(.5+sin(i*8+j)*.5),i%3===1?4:2);
   }
   c.strokeStyle='#37bfea';c.lineWidth=5;for(const r of [45,64,75]){c.beginPath();c.arc(508,134,r,.5,r*.19);c.stroke()}
   c.fillStyle='white';c.font='bold 24px Arial';c.fillText('98%',483,144);
 },612,248);
 const decal=stamp((c,w,h)=>{
   c.fillStyle='#f9ffff';c.font='bold 56px Arial';c.fillText('H3',12,64);c.fillRect(96,13,3,58);
   c.font='bold 26px Arial';c.fillText('CENTRIFUGE',116,39);c.font='16px monospace';c.fillText('RESEARCH   LAB',116,63);
 },312,84);
 function wheel(x,y,z){
   cyl(x,y+.215,z,.044,.286,iron,8);
   for(const f of both){
     box(x,y+.099,z,.69,.055,.054,iron,f*.68);
     for(const j of both)cyl(x+f*.269,y+.056,z+j*.211,.056,.05,ink,8,half);
   }
   box(x,y+.46,z,.58,.133,.51,0x374956);
   box(x,y+.722,z-.222,.523,.482,.083,ink,0,0,-.12);
   box(x,y+.739,z-.267,.411,.287,.03,0x39454b,0,0,-.12);
   for(const f of both)box(x+.31*f,y+.608,z,.045,.22,.26,iron);
   patch(x,y,z,1.43,1.23);
 }
 for(const b of plan.art)if(b.group==='spin'){
   const {x,z,w,d,base:y,style:s}=b;
   if(s==='h3chair')wheel(x,y,z);
   if(s==='h3locker'){
     box(x,y+.904,z,w-.03,1.8,d,iron);
     for(const f of both){
       const t=z+f*d*.243;
       box(x-w*.49,y+.936,t,.045,1.65,d*.472,0x697981);
       for(let i=0;i<4;i++)box(x-w*.53,y+1.46+i*.055,t,.046,.028,.52,ink);
       box(x-w*.54,y+.949,t+.289,.063,.208,.062,frame);
       box(x-w*.55,y+1.253,t,.028,.083,.255,ice);
     }
   }
   if(s==='sunKiosk'){
     box(x,y+1.092,z,w,2.184,d,ink);box(x-w*.5,y+1.2,z,.044,1.828,1.128,steel);
     sign(x-w*.5-.029,y+1.2,z,1.064,1.77,energy,-half);
     box(x-w*.5-.014,y+.192,z,.063,.146,.72,0x080e15);
     box(x-w*.5-.03,y+1.04,z+.56,.076,.51,.16,steel);
     box(x-w*.5-.07,y+1.14,z+.56,.024,.053,.11,acid);
     patch(x-.65,y+.01,z,2.22,2.87,warm);
   }
   if(s==='h3seat'){
     box(x,y+.409,z,w,.137,d,steel);
     box(x,y+.681,z+.333,w,.574,.093,iron,0,0,.15);
     for(const f of both)box(x+f*w*.396,y+.204,z,.107,.408,.62,iron);
     for(let i=-2;i<=2;i++)box(x+i*.675,y+.49,z,.649,.117,.59,0x283541);
     patch(x,y,z,w+.7,1.98);
   }
   if(s==='eastDesk'){
     box(x,y+.44,z,w-.18,.88,d-.12,0xc6cfd0); box(x,y+.907,z,w,.106,d,0xe4e6e4);
     box(x-.72,y+.56,z,.134,.74,d-.19,0xe2e3d9);
     box(x-.786,y+.23,z,.037,.044,d-.18,white);
     box(x-.692,y+.964,z,.128,.229,d-.31,silver);
     box(x-.794,y+.714,z,.027,.105,d-.17,cyan);
     for(const j of both){
       monitor(x-.035,y+.957,z+j*1.29,half,.82);
       box(x-.081,y+1.43,z+j*1.29,.03,.31,.58,iron);
       box(x-.127,y+.987,z+j*.7,.34,.053,.28,frame);
     }
     for(let i=0;i<4;i++)box(x-.22,y+.976+.028*i,z-.06,.38,.022,.295,i===2?navy:ice,i*.05);
     patch(x,y,z,w+1.8,d+1.2);
   }
   if(s==='redDrum'){
     for(const j of [0,1]){
       cyl(x,y+.462+j*.913,z,.358,.902,0xbfc4bf,14);
       for(const k of [.136,.732])cyl(x,y+k+j*.913,z,.367,.122,0xb7232f,14);
       cyl(x,y+.9+j*.913,z,.352,.041,iron,14);
     }
     patch(x,y,z,1.61,1.62);
   }
 }
 // Cargo entry, looking south. The left sliding leaf is parked behind
 // the fixed door return. Match the blue stripe to the curved room beyond.
 for(const x of [-52.215,-49.031]){
   box(x,C+1.493,2,.142,2.98,.348,ink);
   box(x,C+1.51,1.809,.047,2.966,.033,silver);
 }
 box(-47.481,C+1.464,1.881,2.962,2.85,.076,0x999f9e);
 for(const x of [-48.831,-46.172]){
   box(x,C+1.418,1.772,.055,2.719,.041,steel);
   box(x,C+1.269,1.729,.095,.51,.045,frame);
 }
 box(-48.982,C+3.03,1.839,6.462,.175,.228,ink);
 box(-50.592,C+2.985,1.705,2.265,.035,.11,white);
 box(-50.618,C+.021,1.936,3.111,.028,.139,iron);
 for(const z of [-5.018,-1.342])fixture(-49.327,C+5.118,z,3.165);
 for(const z of [4.116,10.0,13.111])fixture(-50.688,V-.23,z,2.969);
 for(const y of [C,V]){
   fixture(-56.381,y+3.843,12.966,2.785);
   box(-55.633,y+.016,12.993,3.231,.028,1.893,orangeFloor);
   for(const f of both)box(-54.767,y+.034,13.005+f*.243,.123,.014,.675,ice,.741*f);
 }
 box(-50.628,C+.016,1.921,1.888,.028,5.833,orangeFloor);
 box(-45.331,C+.014,-3.258,11.363,.027,1.716,orangeFloor);
 box(-50.647,C+.012,-1.623,1.903,.021,4.89,orangeFloor);
 for(const x of [-48.32,-45.77,-43.07])for(const f of both)
   box(x,C+.041,-3.273+f*.198,.075,.013,.544,ice,-f*.693);
 for(const z of [16.533,19.244])for(const f of both)
   box(-50.626+f*.214,C+.032,z,.609,.012,.073,ice,-f*.752);
 for(const x of [-55.243,-57.562]){
   fixture(x,V+3.891,18,1.934,half);
   patch(x,C+2,19.99,3.036,1.774,lamp);
 }
 // Glazed horizontal strip above the rounded corner of the chamber.
 const shell=tile(0xa8b6bc,1,1,3.9);
 for(const f of both){
   const X=-39+f*7.74;
   for(let i=0;i<12;i++){
     const a=(i+.5)*pi/24;
     function arc(y,h,r,d,m){
       box(X+f*r*sin(a),C+y,6.26-r*cos(a),r*.133,h,d,m,-f*a);
     }
     arc(3.996,7.993,1.229,.227,shell);
     for(const y of [.106,3.93,4.108,7.91])arc(y,.156,1.358,.077,iron);
     arc(.93,.146,1.346,.054,navy);arc(4.93,.146,1.346,.054,cyan);
     arc(2.998,.991,1.35,.064,ink);
     arc(3,.868,1.381,.035,i%3?0x274251:0x445560);
     arc(3.186,.03,1.404,.025,steel);
     if(i%4===1)arc(3.05,1.02,1.396,.048,frame);
   }
   const x=-39+9.122*f;
   box(x,C+2.991,8.22,.076,1.023,3.992,ink);
   for(let i=0;i<3;i++){
     const z=6.908+i*1.32;
     box(x+f*.049,C+3,z,.032,.854,1.219,0x325160);
     box(x+f*.068,C+3.181,z,.027,.041,1.22,steel);
   }
 }
 // The red rises step onto a carpeted control gallery. Its window sill
 // stays below the observer's eye, no computer screens in the glass.
 const top=D+.005;
 box(-39,top,26,11.939,.01,5.71,tile(0x3c515f,3,3,1.02));
 box(-39,D+.24,23.964,7.9,.465,1.4,frame);
 for(let j=0;j<3;j++){
   box(-39,D+.472+j*.112,24.46-.227*j,7.88,.11,.387,j?steel:iron);
   box(-39,D+.522+j*.112,24.65-.227*j,7.86,.015,.017,silver);
 }
 box(-39,D+.63,23.546,7.9,.365,.71,navy);
 box(-39,D+.055,24.739,7.91,.056,.074,white);
 box(-39,D+1.88,23.13,7.83,.035,.047,steel);
 for(const j of both)box(-39+j*3.867,D+.43,23.94,.137,.831,1.379,iron);
 for(const x of [-42,-39,-36]){
   box(x,D+.419,28.494,2.68,.787,.677,0x0e1a25);
   box(x,D+.81,28.407,2.817,.067,.923,ice);
   for(const f of both){
     box(x+f*1.199,D+.402,28.262,.062,.784,.419,silver);
     box(x+f*.656,D+.859,28.125,.65,.036,.242,ink);
     for(let i=0;i<3;i++)box(x+f*.656,D+.881,28.055+i*.063,.542,.007,.014,steel);
   }
   box(x,D+.314,28.139,2.258,.345,.041,0x163447);
   for(let i=0;i<5;i++)box(x-.85+.42*i,D+.42,28.111,.29,.018,.016,i===3?acid:blue);
   const panel=(X,Y,W,H,M,n=0)=>{
     const a=-.085+.047*n;
     box(X,Y,28.58,W+.085,H+.08,.133,ink,pi,0,a);
     mesh(new T.PlaneGeometry(W,H),M,X,Y+.073*sin(a),28.58-.073*cos(a),pi,0,a);
     box(X+W*.44,Y-H*.5-.012,28.463,.044,.012,.018,acid);
   };
   if(x===-39){
     panel(x,D+1.98,2.82,.872,data);
     for(const f of both)panel(x+f*.717,D+1.165,1.318,.601,screen,2);
   }else{
     panel(x,D+1.792,2.812,1.239,planet);
     box(x,D+1,28.61,.104,.36,.103,steel);
   }
   patch(x,D+.021,27.812,4.24,2.96,cool);
 }
 box(-39,D+2.474,28.78,9.72,.104,.238,cyan);
 for(const f of both){
   for(const x of [-44.364,-33.638]){
     box(x+f*.3,D+1.327,28.074,.026,1.966,.019,blue);
     for(let i=0;i<20;i++)box(x+f*.219,D+.42+i*.091,28.061,.047,.055,.026,i%4===2?acid:blue);
   }
   const x=f<0?-50.109:-30.872;
   box(x,D+1.326,28.762,4.597,2.501,.126,navy);
   box(x,D+1.744,28.612,3.821,1.537,.186,ink);
   sign(x,D+1.806,28.509,3.621,1.278,f<0?data:planet,pi);
   patch(x,D+.011,27.997,4.877,3.704,cool);
   // Twin bays flank the instrument wall, with inset green status lights.
   for(const j of both){
     const X=x+j*2.062;
     box(X,D+1.278,28.432,.425,2.53,.764,0x223240);
     for(let i=0;i<17;i++){
       const y=D+.253+i*.12;
       box(X,y,28.04,.349,.094,.034,i%2?ink:steel);
       box(X-.11,y,28.016,.036,.026,.023,i%5?blue:acid);
       box(X+.052,y,28.016,.122,.012,.016,gray);
     }
   }
 }
 // Panels of glass follow the slope, with vertical end cuts. Use the
 // same line for every pane, its handrail and the collision boundary.
 const smoky=mat(0x386677,{transparent:true,opacity:.43,side:T.DoubleSide,depthWrite:false,forceSinglePass:true});
 function balustrade(x,y,z,u,h,v,clear,accent=iron){
   const n=Math.ceil(Math.hypot(u-x,v-z)/1.64);
   const at=(p,r)=>[x+p*(u-x),y+p*(h-y)+r,z+p*(v-z)];
   for(const r of clear?[.071,1.024]:[.082,.538,1.032])beam(at(0,r),at(1,r),r===1.024?.077:.05,r<1?iron:accent);
   for(let i=0;i<=n;i++){
     const p=i/n;
     beam(at(p,0),at(p,1.044),.056,iron);beam(at(p,0),at(p,.133),.119,steel);
     if(clear&&i){
       const a=(i-.987)/n,b=(i-.014)/n;
       const geom=new T.BufferGeometry();
       geom.setAttribute('position',new T.Float32BufferAttribute([...at(a,.09),...at(b,.09),...at(b,.974),...at(a,.974)],3));
       geom.setIndex([0,1,2,0,2,3]);mesh(geom,smoky);
     }
   }
 }
 for(const f of plan.stairs)if(f.style==='foyer'){
   for(const x of [f.l,f.r]){
     if(x===-24||x===-15){
       const u=x+(x===-24?.122:-.122);
       rod([u,f.h+.94,f.n],[u,f.h+f.rise+.94,f.s],.036,silver);
       continue;
     }
     balustrade(x,f.h,f.n,x,f.h+f.rise,f.s,true);
     beam([x,f.h-.12,f.n],[x,f.h+f.rise-.12,f.s],.216,iron);
   }
   const y=f.h+.5*f.rise;
   box(f.x,y-.255,f.z,f.w,.253,Math.hypot(f.d,f.rise),steel,0,0,-Math.atan2(f.rise,f.d));
   for(let i=0;i<12;i++){
     const z=f.n+(i+.5)*f.d/12,top=f.h+f.rise*(i+(f.rise>0?1:0))/12;
     box(f.x,top+.012,z-Math.sign(f.rise)*.152,f.w-.06,.008,.03,iron);
   }
 }
 balustrade(-23.94,V,15.97,-15.1,V,15.97,true);
 balustrade(-21.01,C+2,6.45,-17.99,C+2,6.45,true);
 for(const z of [11.75,16.25])balustrade(-44.39,V,z,-33.61,V,z,false,gold);
 for(const x of [-16.55,-22.46]){
   for(const z of [4,9,14,18.55])fixture(x,V+3.91,z,1.91,half);
   for(const z of [12.2,14.75])fixture(x,V-.22,z,1.76);
   patch(x,C,13.3,4.91,7.88,lamp);
 }
 box(-19.46,V-.13,15.98,8.87,.19,.141,iron);
 box(-19.46,V-.183,15.991,7.95,.036,.143,white);
 for(const x of [-23.848,-15.148]){
   const r=x< -20?half:-half;
   sign(x,C+3.33,8.03,5.77,7.44,lamp,r);
   for(const z of [6.9,9.61]){
     box(x,C+4.346,z,.153,.17,.413,iron);
     box(x,C+4.226,z,.161,.055,.376,white);
   }
 }
 sign(-19.5,C+4.54,2.125,7.84,5.64,lamp);
 box(-19.53,C+1.008,6.556,2.868,1.94,.061,steel);
 for(const f of both)box(-19.53+f*.667,C+.937,6.591,1.311,1.836,.042,iron);
 plate(-19.53,C+1.5,6.62,1.46,'设备间','H3   /   UTILITY',0,'#d4b66e');
 box(-19.526,C+.094,6.608,2.181,.044,.064,amber);
 box(-16.477,C+1.811,11.058,2.939,3.57,.103,0x163f5b);
 sign(-16.477,C+2.326,11.125,2.789,1.276,data);
 sign(-15.117,C+2.157,15.544,4.314,1.853,planet,-half);
 box(-19.9,C+2.169,20.53,4.969,1.954,.07,navy);
 sign(-19.9,C+2.169,20.48,4.887,1.839,screen,pi);
 patch(-19.67,C,18.89,7.39,4.227,cool);patch(-19.44,C+2,4.07,8.412,4.332,pool);

 sign(-20.67,V+2.74,11.092,6.28,1.09,banner);
 box(-21.6,V+.018,14.029,4.755,.033,2.33,orangeFloor);
 box(-18.49,V+.019,13.371,2.28,.031,4.864,orangeFloor);
 plate(-23.811,V+3.55,14.02,2.94,'离心环廊   ↑','H3   /   BRIDGE',half,'#8cd9ef');
 plate(-24.213,V+3.55,14.02,2.94,'东梯   ↓','H3   /   RECEPTION',-half,'#8cd9ef');
 // Retracted pressure doors have separate inner seals. The parked
 // leaves remain behind the jambs on the corridor side of each cut.
 const seal=tile(0xcfd4d0,3,3,3.2);
 for(const f of both){
   const x=-39+f*9;
   for(const y of [C,V]){
     for(const j of both){
       const z=14+j*2.96;
       box(x+f*.122,y+1.47,z,.112,2.919,1.87,ink);
       box(x+f*.185,y+1.459,z,.091,2.781,1.732,seal);
       for(const u of [.177,.938,2.459])box(x+f*.24,y+u,z,.026,.043,1.654,u<.3?steel:cyan);
       box(x+f*.251,y+1.456,z-j*.788,.065,2.816,.05,iron);
       box(x+f*.288,y+1.443,z-j*.584,.036,.428,.038,iron);
       box(x+f*.289,y+1.54,z-j*.472,.033,.157,.12,red);
       box(x+f*.136,y+.016,14+j*1.223,.066,.025,1.42,iron);
       box(x+f*.07,y+.021,14+j*1.223,.024,.018,1.42,white);
     }
     box(x+f*.05,y+3.41,14,.396,1.141,5.97,steel);
     box(x+f*.099,y+2.872,14,.432,.078,6.224,ink);
     box(x+f*.276,y+2.966,14,.065,.109,3.191,red);
     sign(x+f*.263,y+3.398,14,2.367,.654,decal,f*half);
     sign(x+f*.334,y+3.12,14,6.95,2.62,redSpill,f*half);
     patch(x+f*.578,y+.028,14,3.175,4.72,redSpill);
     for(const k of both)box(x+f*.09,y+2.379,14+k*1.994,.17,.91,.093,0x354650);
   }
   // Light from the lower bays reaches up the inner lip; the roof
   // rail is dark and segmented, not a second luminous ring.
   if(f>0)box(-39,C+3.406,14+f*8.83,4.152,.81,.372,steel);
   for(const y of [C,V]){
     if(f>0&&y===C)continue;
     box(-39,y+3.482,14+f*8.9,4.121,1.039,.307,0x33444f);
     box(-39,y+2.991,14+f*8.9,4.146,.088,.401,ink);
     box(-39,y+2.933,14+f*8.9,2.796,.061,.17,white);
     for(const g of both)box(-39+g*1.957,y+1.501,14+f*8.966,.134,3.01,.246,frame);
   }
   if(f>0)for(const y of [V+.453,V+1.359,V+2.785]){
     cyl(-39,y,14,.635,.034,steel,32);
   }
   for(const j of both){
     for(const s of [3.58,6.91,11.14]){
       const t=-39+f*s;
       for(const d of [0,.319])box(t+d*f,V+.042,14+j*.293,.076,.013,.674,ice,j*f*-.774);
     }
     for(const y of [C,V]){
       box(x+f*.078,y+1.397,14+j*2.009,.192,2.826,.195,iron);
       patch(x-f*3.73,y-.006,14+j*4.84,4.741,3.36,y===C?lamp:dim);
     }
   }
   for(const j of both){
     const t=-39+j*2.932;
     for(const i of [0,.245])box(t+f*.287+i*j,V+.033,14+f*1.457,.088,.016,.422,gray,-f*j*.534);
   }
 }
 for(let i=0;i<16;i++){
   const t=i*pi/8,s=sin(t),c=cos(t);
   if(Math.abs(c)>.462){
     box(-39+s*6.54,V-.326,14+c*6.54,1.864,.108,.362,white,t);
     box(-39+s*6.54,V-.29,14+c*6.54,2.049,.108,.543,frame,t);
     for(const f of both)box(-39+s*5.84+c*.805*f,V+.182,14+c*5.84-s*.805*f,.049,.191,.069,steel,t);
   }
   box(-39+s*5.832,V+3.391,14+c*5.832,.168,.106,.496,ink,t);
   if(i%2===1)box(-39+s*7.962,V+3.873,14+c*7.962,1.849,.082,.101,ice,t);
   if(i%4===2){
     box(-39+s*8.651,V+3.127,14+c*8.651,.526,.149,.154,frame,t);
     box(-39+s*8.551,V+3.098,14+c*8.551,.369,.066,.093,red,t);
     sign(-39+s*8.487,V+3.087,14+c*8.487,3.859,2.676,redSpill,pi+t);
   }
   if(i%4!==0)patch(-39+s*7.364,C,14+c*7.364,4.37,4.87,lamp);
 }
 // Flush arrow paint, split panels and corner floor markings.
 for(const f of both){
   const z=14+f*.24;
   for(const x of [-27.66,-27.3])box(x,C+.021,z,.095,.023,.672,ice,-.76*f);
   for(const z0 of [9.72,18.84,23.34])for(const d of [0,.28])box(-27.6+f*.254,C+.036,z0+d,.681,.02,.091,ice,-.62*f);
   for(const z0 of [10.16,17.647,19.1])box(-27.6+f*1.088,C+.013,z0,.045,.015,2.279,silver);
 }
 for(const x of [-27.6,-50.68]){
   box(x,C+.009,18.634,.048,.012,12.866,0xd89636);
   for(const z of [5.02,12.67,15.33,22.68])for(const f of both){
     box(x+f*.974,C+.027,z,.49,.009,.059,ice);
     box(x+f*1.189,C+.027,z+.139,.061,.009,.312,ice);
   }
 }
 box(-24.893,V+.014,14.029,1.792,.02,2.329,orangeFloor);
 box(-26.902,V+.014,18.49,1.14,.018,7.22,orangeFloor);
 for(const f of both)for(const x of [-25.948,-25.584,-20.81,-20.441])
   box(x,V+.052,14.03+f*.274,.074,.012,.726,ice,.729*f);
 // Data station and numbered pneumatic sliding doors in the upper aisle.
 slideDoor(-15.139,V,13.358,-half);
 slideDoor(-29.858,V,20.216,half);
 slideDoor(-26.811,V,28.84,pi);
 for(const [x,z,a] of [[-50.91,2.12,0],[-26.81,28.87,pi],[-29.89,20.218,half]]){
   box(x,V+3.261,z,2.734,.762,.046,0x0a7188,a);
 }
 for(const f of both)box(-24.119,V+1.841,18.288+f*2.221,.09,3.44,.094,frame);
 box(-24.155,V+.442,18.29,.083,.055,4.406,steel);
 box(-53.85,V+1.573,8.373,.057,.83,1.787,frame);
 sign(-53.807,V+1.583,8.375,1.651,.75,data,half);
 box(-53.847,V+.549,6.728,.07,.299,.864,ink);
 for(let i=0;i<5;i++)box(-53.797,V+.447+i*.051,6.728,.033,.025,.816,steel);
 slideDoor(-50.91,V,2.144,0);
 slideDoor(-46.071,C,2.149,0);
 slideDoor(-35.33,V,2.141,0);
 slideDoor(-24.14,C,11.42,-half);
 slideDoor(-53.859,C,21.71,half);
 function slideDoor(x,y,z,a){
   const part=(u,h,v,w,b,d,m)=>box(x+u*cos(a)+v*sin(a),y+h,z+v*cos(a)-u*sin(a),w,b,d,m,a);
   part(0,1.416,0,2.666,2.859,.104,ink);
   for(const j of both){
     part(j*.598,1.293,.056,1.175,2.549,.052,0xc8cbc6);
     part(j*.598,.124,.09,1.175,.142,.023,gray);
     part(j*.094,1.329,.116,.053,.451,.047,steel);
     part(j*.641,1.873,.098,.729,.106,.023,0x778890);
   }
   part(0,2.695,.077,1.017,.061,.062,white);
   part(-1.493,1.352,0,.224,.364,.109,ink);
   part(-1.493,1.424,.071,.132,.051,.037,red);
 }
 box(-34.588,C+2.18,-1.76,4.003,1.62,.076,ink);
 sign(-34.588,C+2.18,-1.71,3.902,1.545,data);
 fixture(-34.16,V-.33,.25,3.773);patch(-34.827,C,.476,6.865,3.65,cool);
 plate(-31.553,C+3.141,2.124,2.432,'数据室','H3  /  DATA',0,'#78dcf2');
 sign(-24.141,V+2.646,7.48,8.01,1.273,banner,-half);
 sign(-53.863,V+2.673,8.525,7.13,1.143,banner,half);
 for(const x of [-47.76,-45.76,-42.92,-35.42,-32.42,-30.77]){
   fixture(x,V-.234,3.95,1.693);fixture(x,V+3.923,3.54,1.757);
 }
}

