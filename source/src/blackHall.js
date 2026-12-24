'use strict';
// Ground floor assembly hall. The south wall and its stair belong to the link.
function buildBlackHall(K,machine){
 const {T,box,rod,beam,mesh,sign,mat,stamp,tile}=K;
 const pi=Math.PI,f=-4.2,iron=0x39464d,steel=0x596c75,silver=0x9ba8a8,dark=0x17262c,black=0x0a161a,
   white=0xd6dfe2,pale=0xacb7b5,green=0x0c6732,gold=0xc18427,brass=0x9e702e,blue=0x253995;
 const light=mat(0xaffaff,{emissive:0xb4ecff}),ice=mat(0x71a3f4,{emissive:0x6197df}),
   red=mat(0x891713,{emissive:0x890d05}),warm=mat(0xf8b35c,{emissive:0xffbd70});
 function cyl(x,y,z,r,h,c,axis='y',n=20,base=r){
   mesh(new T.CylinderGeometry(r,base,h,n),c,x,y,z,0,axis==='x'?pi/2:0,axis==='z'?pi/2:0);
 }
 const torus=(x,y,z,r,d,c,ry=0,n=24)=>mesh(new T.TorusGeometry(r,d,6,n),c,x,y,z,ry);
 const pool=(inner,mid)=>stamp((c,w,h)=>{
   const g=c.createRadialGradient(w/2,h/2,1,w/2,h/2,w*.5);
   g.addColorStop(0,inner);g.addColorStop(.48,mid);g.addColorStop(1,inner.slice(0,7)+'00');
   c.fillStyle=g;c.fillRect(0,0,w,h);
 },128,128);
 const shadow=pool('#04111aff','#020708a3'),wash=pool('#ffffe2de','#ffcb8840'),flare=pool('#ff7c1ac2','#ff3b002e');
 const patch=(x,y,z,w,d,m=shadow)=>mesh(new T.PlaneGeometry(w,d),m,x,y+.009,z,0,0,-pi/2);
 const wall=tile(0xbac1bf,5,3),slab=tile(0x647274,14,14);
 box(38,f-.11,-2,20,.22,20,slab);
 box(38,7.91,-2,20,.22,20,tile(0x535f68,6,5));
 box(28.06,1.8,-2,.2,12,20,wall);
 box(47.949,1.8,-7.56,.2,12,8.88,wall);
 box(47.949,3.21,-2.04,.2,9.18,2.16,wall);
 box(47.949,1.8,.02,.2,12,1.96,wall);box(47.949,4.485,6.5,.2,6.63,3,wall);
 box(47.949,5.89,3,.2,3.82,4,wall);
 box(34.12,1.8,-11.947,12.24,12,.2,wall);box(45.22,1.8,-11.947,5.56,12,.2,wall);
 box(41.34,3.09,-11.947,2.2,9.42,.2,wall);
 for(const side of [-1,1]){
   const x=38+9.92*side;
   if(side<0)for(let z=-9.5;z<8;z+=5)box(x,1.36,z,.17,9.95,4.96,green);
   else{
     for(const [z,d] of [[-7.56,8.88],[.02,1.96]])box(x,1.36,z,.17,9.95,d,green);
     box(x,2.47,-2.04,.17,7.7,2.16,green);
     box(x,5.17,3,.17,2.31,4,green);
   }
   for(let z=-11.8;z<=8;z+=4.9)if(side<0||z< -3.2||z>7.9)box(38+side*9.82,1.8,z,.3,12,.36,dark);
   for(const y of [-3.9,1.15,5.94,7.47]){
     if(side<0||y>4)box(x-side*.09,y,-2,.22,.19,20,iron);
     else for(const [z,d] of [[-7.56,8.88],[.02,1.96]])box(x-.09,y,z,.22,.19,d,iron);
   }
   for(let z=-11;z<=7;z+=3)beam([x,5.94,z],[x,7.47,z+1.5],.105,steel);
 }
 // Suspended catwalk trusses, perforated overhead light panels and conduit.
 for(const z of [-10.8,-6.2,-1.6,3,7.58]){
   for(const y of [6.62,7.3])box(38,y,z,19.72,.102,.13,steel);
   for(let i=0;i<20;i++){
     const x=28.2+i*.98;
     beam([x,i%2?7.32:6.62,z],[x+.98,i%2?6.62:7.32,z],.069,silver);
     if(i%2===0)box(x,6.98,z,.085,.72,.084,silver);
   }
   if(z>7)continue;
   for(const x of [31.4,37.95,44.65]){
     if(x===37.95&&z<2||x!==37.95&&z===3)continue;
     box(x,7.61,z+1.31,4.99,.24,1.61,dark);
     box(x,7.468,z+1.31,4.73,.05,1.39,silver);
     for(let i=-1;i<=1;i++)box(x,7.431,z+1.31+i*.395,4.54,.036,.216,i===0?light:0x89999e);
   }
 }
 for(const x of [29,35.7,37.92,45.86]){
   box(x,6.52,-2,.12,.13,20,iron);
   rod([x+.2,6.86,-11.81],[x+.2,6.86,7.86],.067,dark);
 }
 // The blue ribbed high bay is closed at the back. Its curved canopy
 // continues towards the room without posts obstructing the floor.
 const blueSkin=stamp((c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);
   g.addColorStop(0,'#85a2bc');g.addColorStop(.6,'#6290ba');g.addColorStop(1,'#213960');
   c.fillStyle=g;c.fillRect(0,0,w,h);
   for(let i=0;i<w;i+=16){
     c.fillStyle='#01204b56';c.fillRect(i,0,4,h);c.fillStyle='#aad9ff6e';c.fillRect(i+5,0,2,h);
   }
 },1024,512).map;
 const ribs=mat(0xccedff,{map:blueSkin,emissive:0x0a2854,side:T.DoubleSide});
 const bay=34.54;
 box(bay,.75,-11.85,10.8,9.9,.13,ribs);
 for(const x of [28.24,29.09,40.01,42.68,47.69])box(x,1.8,-11.76,.36,12,.31,dark);
 for(const y of [-1.46,.25,5.8])box(38,y,-11.7,19.94,.16,.18,steel);
 for(const x of [31.4,36.88])box(x,-1.95,-11.7,.126,4.45,.17,iron);
 const emblem=stamp(c=>{
   c.font='900 101px Arial';c.fillStyle='#e1edeb';c.fillText('HΛWK',145,109);
   c.save();c.translate(67,70);c.rotate(pi*.25);c.strokeStyle='#e1edeb';c.lineWidth=16;c.strokeRect(-37,-37,74,74);c.restore();
 },512,144);
 sign(33.81,-.64,-11.76,2.81,.79,emblem);
 mesh(new T.CylinderGeometry(5.31,5.31,3.19,32,1,true,-pi/2,pi),ribs,bay,.31,-10.23,0,0,-pi/2);
 const arc=(r,i,z)=>[bay+r*Math.cos(i*pi/25),.31+r*Math.sin(i*pi/25),z];
 for(let i=0;i<25;i++){
   for(const z of [-11.64,-10.32,-8.69])beam(arc(5.24,i,z),arc(5.24,i+1,z),z===-8.69?.24:.104,steel);
   beam(arc(5.21,i,-8.551),arc(5.21,i+1,-8.551),.082,i%5===0?silver:ice);
   if(i%4===0)beam(arc(5.22,i,-11.67),arc(5.22,i,-8.69),.097,silver);
 }
 for(const s of [-1,1]){
   const x=bay+s*5.25;
   box(x,-1.93,-11.67,.2,4.51,.18,steel);
   box(x,-1.93,-11.564,.076,4.5,.041,ice);
   beam([x,.31,-8.69],[x,-1.24,-11.71],.182,steel);
   beam([x,.31,-8.69],[x,.31,-11.71],.15,silver);
 }
 // Tilt the end plate into the arrival sightline. All rings, gussets,
 // access rails and hinge blocks live in the same local reference frame.
 const doorYaw=-.978,dc=Math.cos(doorYaw),ds=Math.sin(doorYaw);
 const local=(u,h,v)=>[44.927+u*dc+v*ds,h-.003,-7.535-u*ds+v*dc];
 const face=(u,h,v,w,a,b,m)=>box(...local(u,h,v),w,a,b,m,doorYaw);
 const disk=(u,h,v,r,len,m,n=32,r0=r)=>{
   mesh(new T.CylinderGeometry(r,r0,len,n),m,...local(u,h,v),doorYaw,0,pi/2);
 };
 const radial=(r,t,v)=>local(r*Math.sin(t),r*Math.cos(t),v);
 const front=mat(0x102931,{emissive:0x030809}),outer=mat(0xd7e3e1,{emissive:0x3b4542});
 for(const [v,r,d,c,n,b] of [[-.364,4.22,.677,steel,16,4.28],[-.245,4.311,.092,iron,16],
   [-.068,4.35,.228,outer,16],[.07,4.186,.18,outer,16,4.347],[.144,4.012,.133,dark,16],
   [.22,3.934,.088,front,16],[.305,2.73,.248,0xb5c9c7,16,2.556],[.405,2.505,.165,black,16],
   [.522,1.526,.292,steel,28],[.687,1.418,.17,iron,28,1.496],[.792,1.299,.114,0x677e7b,28,1.422]])
   disk(0,0,v,r,d,c,n,b);
 for(const [r,v,m] of [[1.3,.844,dark],[1.433,.713,silver],[2.51,.471,iron]])
   torus(...local(0,0,v),r,.043,m,doorYaw,36);
 for(let i=0;i<16;i++){
   const a=(i+.5)*pi/8;
   disk(3.85*Math.sin(a),3.85*Math.cos(a),.268,.061,.06,steel,6);
   disk(2.581*Math.sin(a),2.581*Math.cos(a),.468,.051,.083,dark,6);
   beam(radial(4.21,a,-.172),radial(4.21,a,-.676),.082,dark);
 }
 for(let i=0;i<10;i++){
   const t=i*pi/5;
   beam(radial(1.438,t,.567),radial(2.512,t,.493),.196,0x9caba9,.142);
   beam(radial(1.433,t,.675),radial(2.481,t,.53),.072,0xc5d1cd);
   for(const j of [-1,1])beam(radial(1.484,t+j*.104,.533),radial(2.45,t+j*.013,.491),.052,steel);
 }
 // Small service door cut into the hub, and the top maintenance catwalk.
 for(const s of [-1,1]){
   face(.897*s,-.07,.871,.032,1.429,.043,iron);
   for(const y of [-.649,.684])face(.867*s,y,.911,.156,.063,.091,steel);
 }
 beam(local(-.888,-.578,.873),local(.899,.623,.873),.051,steel);
 face(.168,2.805,.496,3.14,.123,.756,steel);
 for(const h of [3.208,3.638])face(.168,h,.832,3.172,.056,.058,dark);
 for(const u of [-1.386,-.34,.749,1.724])face(u,3.211,.836,.067,.832,.069,dark);
 for(const u of [1.726,2.287]){
   rod(local(u,2.826,.82),local(u,2.107,.82),.036,dark);
   rod(local(u,2.107,.82),local(u+.96,1.146,.82),.036,dark);
   rod(local(u+.96,1.146,.82),local(u+.96,-2.941,.82),.039,dark);
 }
 for(let i=0;i<15;i++){
   const y=2.688-i*.39,u=1.726+Math.max(0,Math.min(.96,2.107-y));
   rod(local(u,y,.822),local(u+.561,y,.822),.025,silver);
 }
 for(const s of [-1,1]){
   const u=2.953*s;
   face(u,-2.736,-.18,2.254,2.912,.637,steel);
   face(u,-3.934,.128,2.394,.536,.649,dark);
   face(u,-4.022,.525,1.14,.132,.189,warm);
   beam(local(s*1.848,-3.838,.422),local(s*4.023,-.474,.196),.212,outer);
   beam(local(s*3.984,-2.991,.203),local(s*3.984,.235,.136),.183,outer);
   const [x,,z]=local(u,-3.996,.897);
   patch(x,f+.014,z,3.691,3.603,flare);
   sign(...local(u,-3.732,.651),3.35,2.728,flare,doorYaw);
 }
 for(const q of [-1,1]){
   const z=-7.204+q*2.11;
   box(47.72,1.58,z,.25,9.62,3.96,wall);
   for(const y of [-1.155,4.637])box(47.49,y,z,.179,.234,4.03,dark);
   for(let i=0;i<6;i++)box(47.633,5.552,z-1.557+i*.59,.13,1.514,.265,white);
 }
 // Green service room and concrete upper story beside the east aisle.
 for(const [z,d] of [[.05,1.9]]){
   box(47,-.44,z,2,7.52,d,wall);box(46.99,-2.81,z,2.031,2.78,d+.027,green);
   for(const y of [-4.065,-1.393,2.97])box(46.937,y,z,2.23,.208,d+.047,iron);
   box(45.87,2.52,z,.3,.18,.64,dark);
   box(45.762,2.414,z,.196,.041,.46,warm);
   sign(45.969,1.29,z,d,2.87,wash,-pi/2);patch(44.5,f,z,4.91,5.6,wash);
 }
 // Continuous concrete ribbon above the long observation window.
 box(47,-3.235,4.499,2,1.93,6.998,green);
 box(47,2.656,4.499,2,2.846,6.998,wall);
 for(const y of [1.312,3.998])box(47,y,4.499,2.204,.147,7.014,iron);
 for(const z of [2.193,4.462,6.824]){
   box(45.965,3.72,z,.254,.145,.516,dark);
   box(45.855,3.64,z,.103,.044,.362,warm);
   sign(45.971,2.679,z,2.266,2.561,wash,-pi/2);
   box(45.958,-1.207,z,.137,.069,2.269,iron);
 }
 function crate(x,y,z,w,h,d,c){
   box(x,y,z,w,h,d,c);
   for(const q of [-1,1]){
     box(x,y,z+q*d*.44,w+.035,h+.034,.078,dark);
     box(x,y+q*h*.46,z,w+.058,.069,d+.031,steel);
     box(x-w/2-.03,y-.36*h,z+q*d*.44,.064,.106,.057,brass);
     box(x+q*w*.46,y,z,.071,h+.01,d+.078,dark);
   }
   box(x-w/2-.015,y,z,.061,.15,d*.173,iron);
 }
 patch(45.08,f,4.9,3.78,6.8);
 patch(44.72,f,5.4,2.44,4.24);
 for(const z of [3.93,5.71])crate(45.208,-3.488,z,1.512,1.386,1.702,z>5?dark:0x74776e);
 crate(45.23,-2.086,4.88,1.496,1.386,1.91,0x727770);

 // Narrow wall-mounted inspection deck. Suspension rods and cantilevers
 // leave the space between the two stacks unobstructed at head height.
 const ledge=-.934,tx=29.984,tz=-5.294;
 box(tx,ledge-.121,tz,3.517,.242,6.125,dark);
 box(tx,ledge+.012,tz,3.49,.039,6.08,steel);
 for(let i=0;i<6;i++){
   const z=-8.216+i*1.17;
   box(tx,ledge-.263,z,3.493,.196,.12,iron);
   box(31.682,ledge+.481,z,.055,.969,.073,black);
   if(i%2===0){
     box(28.344,.724,z,.164,9.92,.154,steel);
     beam([31.616,-1.176,z],[28.54,1.648,z],.085,0x47555a);
     box(31.611,1.617,z,.05,5.377,.055,dark);
   }
 }
 for(const h of [.454,.959]){
   box(31.68,ledge+h,tz,.059,.055,6.123,h>.76?gold:iron);
   for(const z of [-8.244,-2.336])box(tx,ledge+h,z,3.446,.063,.052,iron);
 }
 for(const x of [28.596,29.687,30.728])for(const z of [-8.243,-2.336])
   box(x,ledge+.457,z,.047,.981,.058,iron);
 box(31.753,ledge-.094,tz,.044,.085,6.12,0xc79836);
 box(tx,ledge-.123,-2.212,3.508,.115,.044,0xc79836);
 for(const z of [-7.57,-3.36]){
   box(30.229,-1.284,z,1.643,.076,.319,iron);
   box(30.229,-1.332,z,1.399,.047,.163,warm);
   box(30.232,f+.027,z+.71,.836,.058,.318,black);
   box(30.232,f+.061,z+.71,.703,.035,.173,warm);
   patch(30.284,f+.015,z+.781,3.365,2.599,wash);
   sign(29.77,f+.251,z+.98,2.244,2.439,wash);
   patch(29.529,f,z,3.386,4.085);
 }
 crate(29.082,f+.583,-7.332,1.291,1.123,1.588,0x605742);
 crate(29.085,f+1.789,-7.332,1.263,1.232,1.599,0x5b6152);
 crate(29.091,f+.474,-3.75,1.31,.888,1.823,0x4b5645);
 crate(29.091,f+1.333,-3.75,1.268,.825,1.813,0x7f7260);
 for(const z of [-6.424,-2.796]){
   box(29.645,f+.938,z,.139,1.856,.095,dark);
   for(let j=0;j<6;j++)box(29.642,f+.216+j*.244,z+.053,.144,.077,.039,brass);
 }
 // The upper cladding catches daylight above the dark service shelf.
 for(let i=0;i<3;i++){
   const z=-7.32+i*2.384;
   box(28.385,3.456,z,.104,5.137,2.294,wall);
   box(28.493,3.328,z-1.184,.195,6.353,.085,iron);
 }
 box(28.568,3.519,-7.311,.192,5.096,1.479,brass);
 box(28.678,3.532,-7.314,.037,5.034,1.285,light);
 sign(28.707,3.083,-7.27,5.332,7.014,wash,pi*.5);
 // Recessed shuttle tracks turn into the recessed platform, continuing
 // across the rear of the hall to the loading door.
 const tealSteel=0x46565c;
 for(const z of [-5.37,1.54]){
   box(37.03,f+.009,z,8.847,.012,.208,dark);
   for(const v of [-1,1])box(37.03,f+.016,z+v*.078,8.85,.014,.024,silver);
 }
 for(const x of [32.994,41.066]){
   box(x,f+.012,-1.946,.287,.016,14.336,black);
   for(const j of [-1,1])box(x+j*.107,f+.022,-1.946,.042,.013,14.334,silver);
   for(let j=0;j<21;j++)box(x,f+.024,-8.98+j*.686,.182,.017,.037,steel);
   for(const z of [-9.096,5.244]){
     box(x,f+.02,z,.48,.023,.276,iron);
     box(x,f+.035,z,.304,.008,.055,brass);
   }
 }
 for(const x of [32.522,41.535]){
   for(const z of [-7.12,-.36,4.176])box(x,f+.015,z,.041,.016,2.051,white);
   for(const z of [-5.67,1.981])box(x,f+.015,z,.642,.023,.051,white);
 }
 for(let i=0;i<6;i++){
   const x=34.13+i*1.158;
   box(x,f+.012,1.392,.626,.015,.081,0xcb914a);
   patch(x,f+.016,1.323,1.621,.952,flare);
 }
 for(const x of [33.242,40.76])patch(x,f+.018,-1.84,.81,6.072,flare);
 for(let j=0;j<2;j++){
   const z=.731+j*1.096,x=44.783;
   box(x,-2.855,z,1.891,2.579,1.037,dark);
   box(x-.953,-2.815,z,.041,2.318,.953,black);
   for(let k=0;k<9;k++){
     const y=f+.258+k*.254;
     box(x-.997,y,z,.056,.217,.878,0x233037);
     box(x-1.028,y,z-.119,.031,.079,.464,black);
     box(x-1.033,y,z+.278,.034,.063,.095,k%3?ice:warm);
   }
   for(const e of [-1,1])box(x-.994,-2.914,z+e*.492,.061,2.543,.058,steel);
   patch(x,f,z,3.653,2.911);
 }
 crate(44.413,-3.567,-4.149,1.836,1.232,1.472,0x4f5b5b);
 patch(44.402,f,-4.171,3.423,3.071);
 for(const z of [-4.73,-3.63]){
   box(43.479,-3.143,z,.053,.181,.085,0xb6541f);
   box(43.477,-3.853,z,.053,.133,.095,brass);
 }
 // Beam brackets, service valves and warm inspection lights above the
 // right-hand aisle. The gantry clears the console banks below it.
 for(const x of [42.732,45.682]){
   for(const y of [-1.238,-.883])box(x,y,1.892,.155,.143,8.413,dark);
   for(let i=0;i<10;i++){
     const z=-2.286+.829*i;
     beam([x,-1.236,z],[x,-.882,z+.438],.055,tealSteel);
     beam([x,-.882,z+.438],[x,-1.236,z+.829],.055,tealSteel);
   }
   for(const z of [.12,3.517,5.871])box(x,3.006,z,.049,7.791,.042,iron);
 }
 for(const z of [-2.21,.127,2.401,4.722,6.018]){
   box(44.19,-.985,z,3.147,.192,.327,steel);
   if(z<5)box(44.112,-1.121,z,1.558,.036,.106,light);
 }
 for(let i=0;i<4;i++)rod([43.08+i*.31,-.742,-2.184],[43.08+i*.31,-.742,6.029],.087,i===3?brass:tealSteel);
 box(46.927,-1.121,-2.042,2.17,.401,2.618,iron);
 for(const z of [-3.121,-.964]){
   box(47.721,-2.849,z,.209,2.727,.183,green);
   box(47.599,-1.851,z,.093,.446,.058,light);
 }
 box(47.638,-2.816,-.573,.227,.479,.218,black);
 box(47.511,-2.715,-.573,.029,.108,.122,0x86ff77);
 for(const z of [-9.387,-4.75,.097,5.33]){
   for(const v of [-1,1]){
     const x=v<0?28.365:47.639;
     box(x,5.909,z,.32,.221,.537,dark);
     box(x-v*.097,5.768,z,.188,.079,.219,light);
     sign(x-v*.192,4.48,z,3.781,2.994,wash,-v*pi*.5);
   }
 }
 // Under-stair cage and a maintenance trolley against the blind west wall.
 for(const x of [29.18,31.52])for(const z of [3.273,6.727]){
   box(x,f+1.091,z,.097,2.145,.097,dark);
   box(x,f+.191,z,.136,.382,.153,steel);
 }
 for(const z of [4.146,5.87]){
   crate(30.299,f+.523,z,2.033,.93,1.534,0x536464);
   crate(30.299,f+1.313,z,1.997,.581,1.417,0x475358);
 }

 // Isolated platform with a red recessed chassis and a lit instrument mast.
 const {x:sx,z:sz,deck,top,angle}=machine;
 patch(sx,f,sz,12.91,10.21);
 for(const dx of [-2.6,0,2.6])patch(sx+dx,f,sz,4.98,8.88);
 box(sx,-4.104,sz,7.4,.191,6,iron);
 box(sx,-3.902,sz,7.11,.257,5.74,black);
 for(const s of [-1,1]){
   box(sx,-3.948,sz+s*2.89,6.71,.093,.055,red);
   box(sx+s*3.566,-3.95,sz,.061,.088,5.37,red);
   for(const dx of [-2.94,-1.05,1.05,2.94])
     beam([sx+dx,-4.06,sz+s*2.936],[sx+dx+s*.143,-3.74,sz+s*2.956],.123,steel);
 }
 box(sx,-3.573,sz,7.4,.395,6,iron);
 box(sx,-3.428,sz,7.387,.082,6.028,dark);
 box(sx,-3.335,sz,7.411,.11,6.01,tile(0x667478,7,5));
 for(const s of [-1,1]){
   const x=sx+s*3.59;
   for(const dz of [-2.79,-1.37,0,1.37,2.79])
     box(x,-2.902,sz+dz,.049,.78,.049,brass);
   for(const y of [-2.54,-2.91])box(x,y,sz,.053,.047,5.69,gold);
   for(const d of [-1,1]){
     const z=sz+d*2.791;
     box(sx+s*2.74,-2.54,z,1.76,.042,.049,gold);
     box(sx+s*1.91,-2.904,z,.046,.78,.045,brass);
     box(sx+s*3.13,-3.196,z,.234,.156,.125,warm);
   }
 }
 patch(sx,-3.28,sz,4.65,3.81);
 // Service access is centred in the two existing gaps in the guardrails.
 // The tread over the lip meets the angled instrument roof at foot level.
 for(const {side,railZ,rung} of machine.ladders){
   const tread=sz+side*1.44;
   box(sx,top-.048,tread,.9,.074,.91,iron);
   for(let i=-4;i<=4;i++)box(sx,top-.006,tread+i*.098*side,.83,.012,.047,steel);
   box(sx,top-.034,railZ+side*.043,.9,.068,.031,gold);
   for(const s of [-1,1]){
     const x=sx+s*.417;
     box(x,(deck+top)/2,railZ,.056,top-deck,.065,gold);
     box(x,deck+.107,railZ,.086,.214,.089,dark);
     box(x,deck+.06,railZ+side*.046,.047,.042,.008,warm);
     for(const y of [deck+.298,-1.134,.512]){
       const length=y<-.8?1.24:.896;
       box(x,y,railZ-side*length*.5,.044,.06,length,steel);
       box(x,y,railZ,.076,.115,.08,brass);
     }
     box(x,top-.255,railZ,.063,.313,.078,dark);
   }
   for(let i=1;i<14;i++){
     const y=deck+i*rung;
     box(sx,y,railZ,.818,.042,.056,0xe8ab36);
     box(sx,y+.015,railZ,.542,.024,.061,i%4?steel:pale);
   }
   for(const s of [-1,1]){
     box(sx+s*.61,deck+.006,sz+side*2.43,.05,.012,.89,gold);
     box(sx+s*.61,deck-.068,sz+side*3.013,.24,.055,.018,warm);
   }
 }
 for(const [y,r,h,col,r2] of [[-3.191,.96,.178,dark],[-3,.79,.24,brass,.905],[-2.7,.56,.37,0xad8d59,.78],
   [-2.04,.542,.97,0xb68c58],[-1.52,.622,.17,steel],[-1.338,.822,.205,brass,.624],[-1.015,1.11,.471,iron,.731]]){
   cyl(sx,y,sz,r,h,col,'y',16,r2);
 }
 for(const y of [-2.91,-2.54,-1.586])cyl(sx,y,sz,.58,.059,0xb3a886);
 for(let i=0;i<8;i++){
   const a=i*pi/4,x=Math.cos(a),z=Math.sin(a);
   rod([sx+x*.724,-3.143,sz+z*.724],[sx+x*.724,-2.964,sz+z*.724],.049,iron);
   box(sx+x*.541,-2.057,sz+z*.541,.036,.899,.039,0xb38a55);
 }
 // A multilayer blanket shader is baked into a small crinkled foil map.
 let seed=42;
 const rand=()=>(seed=Math.imul(seed,16807)>>>0)/4294967296;
 const foil=stamp((c,w,h)=>{
   const t=c.createLinearGradient(0,0,w,h);
   ['#bbb27e','#fff6c7','#626950','#3d503e','#d4d4af','#516354','#ebe3b8'].forEach((col,i)=>t.addColorStop(i/6,col));
   c.fillStyle=t;c.fillRect(0,0,w,h);
   for(let j=0;j<1830;j++){
     const x=rand()*w,y=rand()*h,k=rand()*91+13;
     c.fillStyle=j%2?'#fffbded1':'#1728297c';c.beginPath();c.moveTo(x,y);
     c.lineTo(x+k*(.38+Math.sin(y*.03)*.23)+rand()*18,y+k);c.lineTo(x+rand()*6,y+rand()*17);c.fill();
   }
 },512,512).map;
 const blanket=mat(0xcfdbce,{map:foil,side:T.DoubleSide,emissive:0x0d120d});
 const wrap=mat(0xa57235,{map:foil,emissive:0x160f00});
 const orb=(x,y,z)=>[sx+x*Math.cos(angle)+z*Math.sin(angle),y,sz+z*Math.cos(angle)-x*Math.sin(angle)];
 const mod=(x,y,z,w,h,d,col)=>box(...orb(x,y,z),w,h,d,col,angle);
 mod(0,.43,0,2.36,2.32,2.17,wrap);
 mod(0,.42,0,2.39,1.85,2.191,0x514b37);
 mod(0,-.615,0,2.431,.123,2.25,brass);
 mod(0,1.467,0,2.431,.23,2.26,wrap);
 for(const s of [-1,1]){
   mod(1.125*s,.45,0,.086,2.11,2.254,gold);
   mod(0,1.52,s*.926,2.494,.093,.136,silver);
   mod(0,.421,s*1.1,2.15,1.91,.129,wrap);
   mod(-.29,.048,s*1.249,1.19,.913,.243,blanket);
   for(const v of [-1,1]){
     mod(-.29,.048+v*.436,s*1.375,1.23,.047,.039,brass);
     mod(-.29+v*.587,.048,s*1.373,.041,.839,.045,iron);
   }
   mod(.598,.182,s*1.181,.26,1.608,.21,steel);
   for(const [x,r] of [[-.73,.286],[-.028,.244],[.678,.157]]){
     rod(orb(x,.973,s*1.119),orb(x,.973,s*1.427),r,dark);
     rod(orb(x,.973,s*1.391),orb(x,.973,s*1.437),r*1.05,steel);
     rod(orb(x,.973,s*1.433),orb(x,.973,s*1.511),r*.77,iron);
     rod(orb(x,.973,s*1.502),orb(x,.973,s*1.518),r*.68,0x08191d);
   }
   mod(.6,.196,s*1.324,.196,1.021,.105,iron);
   for(const y of [-.338,.274,.693])mod(.6,y,s*1.383,.228,.065,.028,silver);
   for(const z of [-.602,0,.602]){
     mod(s*1.197,.378,z,.095,1.77,.115,iron);
     rod(orb(s*1.207,.483,z),orb(s*1.292,.483,z),.223,silver);
     rod(orb(s*1.291,.483,z),orb(s*1.315,.483,z),.178,steel);
   }
   // Offset reflectors on triangulated spars.
   for(let j=0;j<2;j++){
     const px=s*(j?2.32:2.99),py=(j?2.51:.093)-s*.396,pz=j?-.43:.216;
     const center=orb(px,py,pz),yaw=angle+s*.26,tilt=j?-.185:.167;
     for(const d of [-1,1]){
       const root=orb(s*1.121,(j?1.24:.146)+d*.23,d*.54);
       rod(root,center,.043,brass);
       rod(root,root.map((v,i)=>v*.74+center[i]*.26),.083,steel);
     }
     // Pleated, shallow reflector blankets. UVs run across each sheet
     // so the crumpled highlights catch light without a polar seam.
     const radius=j?1.167:1.071;
     const dish=new T.CircleGeometry(radius,30);
     for(const k of [-1,1]){
       const g=dish.clone(),p=g.attributes.position;
       for(let i=1;i<p.count;i++)p.setZ(i,k*(.049+rand()*.051));
       p.setZ(0,k*.171);g.computeVertexNormals();
       mesh(g,blanket,...center,yaw,k<0?pi+.68:0,tilt);
     }
     mesh(new T.TorusGeometry(radius,.047,6,30),0x938469,...center,yaw,0,tilt);
     const origin=new T.Vector3(...center);
     const onDish=(u,h,v)=>new T.Vector3(u,h,v).applyEuler(new T.Euler(tilt,yaw,0,'YXZ')).add(origin).toArray();
     for(let i=0;i<8;i++){
       const t=i*pi/4+.28,du=radius*Math.cos(t),dh=radius*Math.sin(t);
       box(...onDish(du,dh,.004),.104,.119,.153,i%2?gold:silver,yaw,t,tilt);
       rod(onDish(0,0,-.195),onDish(du,dh,-.046),.017,brass);
     }
     rod(onDish(0,0,-.234),onDish(0,0,-.113),.194,steel);
   }
 }
 // Paired robotic manipulators, white yokes and cobalt rotary housings.
 for(const s of [-1,1]){
   const x=sx+2.811*s,z=sz+.563*s+1.192;
   patch(x,-3.28,z,1.69,1.67);
   cyl(x,-3.187,z,.47,.187,silver,'y',10,.567);
   cyl(x,-3.007,z,.345,.219,white);
   cyl(x,-2.835,z,.417,.114,blue);
   const nodes=[[x,-2.662,z],[x+s*.123,-1.447,z-.132],[sx+s*1.993,-.213,sz+s*1.05+.1],[sx+s*1.104,-.076,sz+s*.776]];
   nodes.forEach(([u,y,v],i)=>{
     const r=i<2?.262:.182;
     cyl(u,y,v,r,.343,i===0?blue:steel,'z',14);
     for(const d of [-1,1]){
       cyl(u,y,v+d*.198,r*.903,.069,i===0?blue:white,'z',14);
       cyl(u,y,v+d*.236,r*.527,.022,steel,'z',10);
     }
     if(!i)return;
     const last=nodes[i-1],here=nodes[i];
     beam(last,here,.237,iron,.271);
     rod([last[0]+s*.155,last[1],last[2]-.148],[u+s*.158,y,v-.154],.032,dark);
     for(const d of [-1,1])beam([last[0]+.03*d,last[1],last[2]+d*.121],[u+.03*d,y,v+d*.121],i===3?.146:.296,outer,.087);
   });
 }
}
