'use strict';
// Buoyancy lab. World Y is elevation above the plaza, -Z is north.
function buildBuoyancy(K,G){
 const {T,box,beam,rod,mesh,sign,mat,stamp,tile}=K;
 const pi=Math.PI, graphite=0x1d2832,steel=0x42515c,iron=0x34404d,silver=0xa5b1b9,
       yellow=0xe9af3d,orange=0xb15a24,blue=0x11436c,navy=0x0a274b;
 const white=mat(0xc2deed,{emissive:0xc4e7ff}),warm=mat(0xffdd99,{emissive:0xffbe65}),
       cyan=mat(0x159def,{emissive:0x0078be}),red=mat(0xd82211,{emissive:0xff2909});
 const shadow=stamp((c,w,h)=>{
   c.translate(w/2,h/2);c.scale(w/2,h/2);
   const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#070a0ddf');g.addColorStop(.7,'#06081075');g.addColorStop(1,'#06081000');
   c.fillStyle=g;c.fillRect(-1,-1,2,2);
 },128,128);
 const shade=(x,y,z,w,d)=>mesh(new T.PlaneGeometry(w,d),shadow,x,y+.006,z,0,0,-pi/2);
 function pot(x,y,z,h){
   shade(x,y,z,.92,.92);
   mesh(new T.CylinderGeometry(.27,.19,.48,10),iron,x,y+.24,z);
   mesh(new T.CylinderGeometry(.29,.29,.04,10),graphite,x,y+.46,z);
   G.bush(x,y+.46,z,h);
 }
 const screen=stamp((c,w,h)=>{
   c.fillStyle='#071422';c.fillRect(0,0,w,h);
   c.fillStyle='#256996';c.fillRect(0,0,w,19);c.fillRect(0,h-12,w,12);
   c.fillStyle='#ffffff';c.font='bold 12px monospace';c.fillText('H2  /  BUOYANCY     TELEMETRY',9,14);
   for(let x=8;x<w;x+=124){
     c.strokeStyle='#183548';c.lineWidth=1;
     for(let k=0;k<7;k++)c.strokeRect(x,32+k*27,114,27);
     for(let j=0;j<3;j++){
       c.strokeStyle=['#88cdf3','#00f9e6','#6889bf'][j];c.beginPath();
       for(let i=0;i<114;i++)c.lineTo(x+i,65+j*38+13*Math.sin(i*.037+x+j)+8*Math.sin(i*.15+x*.5)+4*Math.cos(i*3));
       c.stroke();c.fillStyle=c.strokeStyle;c.fillRect(x,165+15*j,12+79*Math.abs(Math.sin(x+j)),7);
     }
   }
 },512,230);
 function monitor(x,y,z,angle=pi,s=.64){
   box(x,y+.016,z,s*.47,.032,.23,graphite,angle);box(x,y+.16,z,.054,.32,.044,steel,angle);
   box(x,y+s*.46,z,s,s*.51,.05,graphite,angle);
   sign(x+.027*Math.sin(angle),y+s*.46,z+.027*Math.cos(angle),s*.945,s*.45,screen,angle);
 }
 const lamp=(x,y,z,w=2.1,m=white)=>{
   box(x,y,z,w+.12,.095,.3,graphite);box(x,y-.055,z,w,.026,.17,m);
 };
 const glass=mat(0x5b9bb9,{transparent:true,opacity:.19,depthWrite:false});
 const placard=(title,code,warning=false)=>stamp((c,w,h)=>{
   c.fillStyle=warning?'#efa82d':'#084375';c.fillRect(0,0,w,h);
   c.fillStyle=warning?'#2f251d':'#e5f4ff';
   c.font='bold 65px "Microsoft YaHei",sans-serif';c.fillText(title,27,79);
   c.font='bold 25px Arial';c.fillText(code,30,122);
   if(warning)for(let i=-2;i<6;i++){
     c.beginPath();c.moveTo(411,i*49);c.lineTo(480,i*49+37);
     c.lineTo(480,i*49+62);c.lineTo(411,i*49+25);c.fill();
   }
   else{c.fillStyle='#54c8ff';c.fillRect(w-17,0,17,h)}
 },480,150);
 // Foyer, illuminated exhibit, geometric wall inlays and reception desk.
 box(-43,2.69,-38,14,.22,14,tile(0x828f99,11,11));
 box(-43,7.49,-38,14,.22,14,tile(0x3d4a55,8,8));
 box(-50.08,5.12,-38,.16,4.76,14,steel);
 box(-41.47,5.12,-30.92,10.94,4.76,.16,navy);
 // Warm opening right of reception. The treads and handrails use the same
 // flight endpoints and elevations as the player's walking surface.
 box(-48.35,9.555,-30.92,2.82,4.49,.16,iron);
 box(-49.88,7.3,-30.92,.24,9,.16,steel);
 box(-46.41,9.59,-30.92,1.06,4.42,.16,steel);
 box(-50.08,7.3,-26.225,.16,9,9.55,tile(0x9caab3,7,8));
 box(-48,7.3,-21.35,4,9,.2,steel);
 box(-46.88,7.3,-29.42,.12,9,2.84,iron);
 box(-48,11.9,-26.225,4,.2,9.55,iron);
 // Seal the narrow recesses under both rails, including the reveal
 // below the pool window, so a downward view never exposes the sky.
 box(-48.47,2.64,-30.18,3.06,.24,10.44,graphite);
 box(-46.47,4.29,-26.48,.94,3.46,3.04,steel);
 box(-48.35,4.42,-29.9,2.82,.22,2.8,tile(0x879399,3,3));
 box(-48,5.95,-23.205,4,.22,3.51,tile(0x879399,4,4));
 box(-48.35,6.072,-23.43,1.1,.018,3.05,orange);
 box(-46.9,6.072,-22.895,1.8,.018,1.1,orange);
 box(-46.47,6.51,-24.96,.95,.9,.1,yellow);
 for(const z of [-30,-26,-22.4])lamp(-48.35,11.52,z,2.4,warm);
 lamp(-48.35,7.24,-31.17,2.63,warm);
 sign(-48.35,7.03,-31.25,2.35,.51,placard('二楼  ↑','02  /  TEST POOL',true),pi);
 sign(-48,7.9,-21.471,2.52,.76,placard('←  观察室','02   /   CONTROL ROOM'),pi);
 for(const [n,s,a,b,count] of labWestFlights()){
   const d=(s-n)/count;
   for(let j=1;j<=count;j++){
     const y=a+(b-a)*j/count;
     box(-48.35,(y+2.72)*.5,n+(j-.5)*d,2.82,y-2.72,d,iron);
     box(-48.35,y-.027,n+(j-.5)*d,2.81,.055,d-.008,0x98a5aa);
     box(-48.35,y-.012,n+(j-1)*d+.027,2.8,.027,.045,yellow);
   }
   for(const x of [-49.76,-46.94]){
     for(const h of [.47,1])rod([x,a+h,n],[x,b+h,s],.046,yellow);
     for(let j=0;j<=4;j++)box(x,a+.43+(b-a)*j/4,n+(s-n)*j/4,.082,1.2,.082,yellow);
     beam([x,a-.06,n],[x,b-.06,s],.13,graphite);
   }
 }
 for(const x of [-49.76,-46.94]){
   box(x,4.96,-29.9,.095,.94,2.8,orange);
   box(x,5.53,-29.9,.11,.075,2.8,yellow);
   for(const z of [-31.3,-28.5])box(x,5.02,z,.11,1.08,.12,yellow);
 }
 box(-35.94,5.12,-40.08,.12,4.76,9.84,navy);
 box(-35.94,5.12,-31.51,.12,4.76,1.02,navy);
 box(-35.94,6.92,-33.58,.12,.94,3.16,iron);
 // The exterior canopy and the inside trim share the same 4.6 m portal.
 box(-47.15,5.13,-44.91,5.7,4.66,.18,steel);
 box(-37.85,5.13,-44.91,3.7,4.66,.18,steel);
 box(-42,7.01,-44.91,4.6,.82,.18,steel);
 box(-42,6.37,-44.88,4.6,.53,.18,graphite);
 box(-42,6.12,-44.78,4.45,.033,.055,white);
 box(-42,2.818,-44.84,4.6,.036,.31,silver);
 sign(-42,6.41,-44.776,2.18,.47,placard('北广场   /   蓝室','H2    /    NORTH EXIT'));
 for(const d of [-1,1]){
   box(-42+d*2.295,4.46,-44.88,.115,3.32,.25,graphite);
   box(-42+d*2.28,4.46,-44.738,.039,3.04,.03,cyan);
 }
 box(-39.31,4.24,-44.75,.23,.37,.13,graphite);
 box(-39.31,4.33,-44.679,.14,.035,.02,red);
 for(const z of [-43,-38.28,-35.5,-32.2]){
   box(-43,7.33,z,13.95,.14,.15,graphite);
   for(const x of [-47.98,-43.7,-38.8])lamp(x,7.22,z);
 }
 const slash=stamp((c,w,h)=>{
   c.fillStyle='#072247';c.fillRect(0,0,w,h);
   c.fillStyle='#ebfaff';
   for(const x of [-320,34,652]){
     c.beginPath();c.moveTo(x,0);c.lineTo(x+236,0);c.lineTo(x+736,h);c.lineTo(x+500,h);c.fill();
   }
   c.fillStyle='#061c33';for(let i=1;i<5;i++)c.fillRect(i*w/5,0,4,h);c.fillRect(0,h/2,w,4);
 },1024,512);
 sign(-36.015,5.08,-40.15,9.42,4.45,slash,-pi/2);
 buildLabExhibits(K);
 shade(-41.95,2.8,-32.5,6.3,2.1);
 box(-41.95,3.25,-32.42,4.62,.9,.81,steel);
 box(-41.95,3.33,-32.86,4.51,.72,.08,0x7b8c98);
 box(-41.95,3.76,-32.42,4.7,.095,.96,graphite);
 box(-41.95,2.89,-32.85,4.45,.024,.04,warm);
 monitor(-42.54,3.81,-32.4,0);pot(-43.86,2.8,-31.67,.6);
 box(-49.56,3.31,-39.65,.85,1.02,6.45,iron);
 box(-49.55,3.86,-39.65,.9,.08,6.55,silver);
 for(let j=0;j<3;j++){
   box(-49.88,4.88,-41.65+j*2,.16,1.25,1.94,graphite);
   sign(-49.78,4.88,-41.65+j*2,1.84,1.1,screen,pi/2);
 }
 pot(-36.54,2.8,-35.69,.93);pot(-45.72,2.8,-32,1.22);
 shade(-39.75,2.8,-38.28,3.84,3.75);
 box(-39.75,2.89,-38.28,2.32,.18,2.22,graphite);
 box(-39.75,3.33,-38.28,2.14,.78,2.04,tile(0xc4c3bb,3,1));
 box(-39.75,3.76,-38.28,2.22,.101,2.12,white);
 // Suspended cutaway nozzle on the lit plinth.
 const bell=new T.LatheGeometry([[.74,0],[.78,.07],[.67,.28],[.52,.51],[.37,.86],[.31,1.16],[.34,1.32],[.41,1.42]].map(v=>new T.Vector2(...v)),28);
 mesh(bell,mat(0xc3c3bf,{side:T.DoubleSide}),-39.75,3.82,-38.28);
 for(const [y,r,h,c] of [[3.86,.8,.08,steel],[4.43,.52,.065,silver],[5.12,.42,.09,iron],[5.4,.43,.35,silver],[5.67,.57,.16,orange],[5.83,.61,.13,steel],[5.94,.63,.09,silver]]){
   mesh(new T.CylinderGeometry(r,r,h,28),c,-39.75,y,-38.28);
 }
 for(let k=0;k<8;k++){
   const a=k*pi/4,X=d=>-39.75+Math.sin(a)*d,Z=d=>-38.28+Math.cos(a)*d;
   rod([X(.46),5.64,Z(.46)],[X(.71),5.39,Z(.71)],.057,k%2?yellow:iron);
   rod([X(.71),5.39,Z(.71)],[X(.71),4.95,Z(.71)],.085,silver);
   rod([X(.71),4.95,Z(.71)],[X(.4),4.79,Z(.4)],.052,graphite);
 }
 K.layer('labStairs');
 // U-shaped stairs, concrete walls and half landings.
 const concrete=tile(0xb4aca4,4,5);
 const pool=stamp((c,w,h)=>{
   const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,"#ffd48bd0");g.addColorStop(.6,"#f18f143a");g.addColorStop(1,"#f57a0600");
   c.fillStyle=g;c.fillRect(0,0,w,h);
 },256,256);
 mesh(new T.PlaneGeometry(6.75,4.5),pool,-33.1,2.816,-33.77,0,0,-pi/2);
 sign(-32.94,5.5,-32.24,6.3,5.1,pool,pi);
 sign(-31.43,5.74,-34.72,3,5.8,pool);
 const landing=tile(0x888580,5,3);
 const railGlass=mat(0x203849,{transparent:true,opacity:.58,depthWrite:false});
 // Solid backing below both flights, plus sealed reveals on the lobby side.
 box(-33,2.67,-39.5,6,.22,9,landing);
 box(-35.948,5.15,-35.102,.13,4.7,.21,steel);
 box(-35.948,5.15,-32.018,.13,4.7,.096,steel);
 box(-35.92,6.41,-33.56,.22,.1,3.02,steel);
 box(-35.868,5.1,-39.59,.04,4.6,8.8,concrete);
 box(-33,10.01,-44.09,6,14.42,.18,concrete);
 box(-29.91,10.01,-38,.18,14.42,12,concrete);
 box(-36.09,12.32,-38,.18,9.85,12,concrete);
 box(-33,17.29,-37.97,6,.18,12.12,iron);
 box(-33,17.31,-31.969,6,.28,.16,steel);
 box(-36.207,15.39,-31.974,.435,4.02,.162,concrete);
 for(const x of [-35.976,-30.024])box(x,10.04,-31.992,.09,14.45,.145,steel);
 box(-33,5.23,-31.91,6,4.93,.18,concrete);
 for(const x of [-35.75,-30.25])box(x,12.43,-31.91,.5,9.6,.18,concrete);
 for(const [y,h] of [[12.03,2.55],[16.82,.78]])box(-33,y,-31.91,5,h,.18,iron);
 for(const y of [2.8,7.8,13.4]){
   box(-33,y-.11,-33.5,6,.22,3,landing);
   lamp(-33.04,y+(y===13.4?3.65:4.58),-33.47,2.4,y===2.8?warm:white);
   if(y>3){
     for(const x of [-35.48,-30.52])box(x,y+1.51,-32,.105,3.02,.25,steel);
     box(-33,y+2.99,-32,5.02,.13,.26,steel);
   }
 }
 for(const [level,title,code] of [[2.8,'01  接待大厅','RECEPTION'],[7.8,'02  观察室','CONTROL ROOM'],[13.4,'03  总裁室','EXECUTIVE OFFICE']]){
   sign(-33,level+3.41,-32.027,1.99,.62,placard(title,code),pi);
 }
 // End the open return on the upper floor at the stairwell edge.
 box(-34.54,13.91,-34.97,2.74,.89,.048,railGlass);
 for(const x of [-35.88,-34.56,-33.15])box(x,13.91,-34.97,.062,1.03,.066,steel);
 rod([-35.91,14.415,-34.97],[-33.10,14.415,-34.97],.047,silver);
 box(-31.44,3.89,-37.98,2.76,2.18,5.9,concrete);box(-31.44,5.69,-36.42,2.76,1.53,2.78,concrete);
 box(-31.43,4.31,-34.94,2.28,3.04,.17,iron);
 box(-31.43,4.19,-34.84,2.04,2.69,.06,0xcabb9c);
 box(-31.43,4.19,-34.8,.022,2.69,.025,steel);
 box(-31.43,5.64,-34.81,.4,.065,.03,warm);
 box(-30.018,3.28,-33.52,.04,.96,2.99,orange);
 box(-32.94,4.3,-32.046,2.32,3.04,.07,iron);
 box(-32.94,4.23,-32.099,2.08,2.84,.07,0xb8a274);
 box(-32.94,4.3,-32.14,.026,2.67,.02,steel);
 box(-32.94,5.7,-32.14,.42,.052,.04,warm);
 for(const x of [-33.84,-32.04])box(x,4.15,-32.17,.055,.46,.04,silver);
 pot(-30.56,2.8,-32.7,.73);
 for(const [y,dy] of [[2.8,2.5],[7.8,2.8]]){
   const mid=y+dy;
   box(-33,mid-.12,-42.5,6,.24,3,landing);
   box(-33,mid+.46,-43.982,6,.92,.044,orange);
   for(const x of [-35.968,-30.032])box(x,mid+.46,-42.5,.05,.92,3,orange);
   lamp(-33,y===2.8?10.18:17.11,-42.42);
   for(let j=0;j<2;j++){
     const x=j?-31.54:-34.46,start=j?-41:-35,dir=j?1:-1,
           base=y+j*dy,slope=-dir*Math.atan(dy/6),steps=17;
     const stairZ=t=>start+dir*t*6;
     box(x,base+dy/2-.145,-38,2.84,.23,Math.hypot(6,dy),iron,0,0,slope);
     for(let i=0;i<steps;i++){
       const h=base+dy*(i+1)/steps,z=stairZ((i+.5)/steps);
       box(x,h-.092,z,2.81,.184,6/steps,0x666c72);
       box(x,h-.007,z-dir*.16,2.79,.028,.051,0x9da4a7);
     }
     const inner=x+(j?-1.34:1.34),outer=x+(j?1.32:-1.32);
     box(inner,base+dy*.5+.52,-38,.038,.85,Math.hypot(6,dy),railGlass,0,0,slope);
     box(x+(j?1.42:-1.42),base+dy*.5+.43,-38,.046,.91,Math.hypot(6,dy),0x995028,0,0,slope);
     for(const xx of [inner,outer]){
       rod([xx,base+1,start],[xx,base+1+dy,stairZ(1)],.05,silver);
       for(let i=0;i<=4;i++){
         const h=base+dy*i/4;
         rod([xx,h+.03,stairZ(i/4)],[xx,h+1,stairZ(i/4)],.034,iron);
       }
     }
   }
 }
 for(const x of [-35.42,-30.54])pot(x,5.3,-43.42,.76);
 for(const x of [-35.28,-34.07]){
   box(x,11.31,-43.31,1.14,1.4,1.04,x<-35?0xb4b1a0:steel);
   for(const dx of [-.36,.36])box(x+dx,11.31,-43.31,.036,1.415,1.066,iron);
   box(x,11.72,-42.776,.27,.13,.015,silver);
 }
 for(let i=0;i<2;i++){
   let y=14.3+i*.43;
   const run=[[-30.25,16.33+i*.42,-33],[-30.25,16.33+i*.42,-39],[-30.25,y,-43.59],[-34.6,y,-43.59],[-35.63,y-.84,-43.59]];
   for(let j=1;j<run.length;j++)rod(run[j-1],run[j],.156,iron);
   for(const z of [-34,-36,-38])rod([-30.25,16.33+i*.42,z],[-30.25,16.33+i*.42,z+.11],.179,steel);
 }

 K.layer('tanks');
 // Control room and instrumentation overlooking the deep tank.
 box(-37.95,7.67,-30,15.9,.26,4,tile(0x606f83,14,4));
 box(-40.95,13.24,-30,9.9,.28,4,steel);
 box(-37.95,11.91,-30,15.9,.22,4,tile(0x505f71,8,3));
 box(-40.95,9.86,-32.08,9.9,4.14,.16,navy);
 box(-45.98,9.85,-30,.16,4.1,4,blue);
 box(-29.91,9.85,-30,.18,4.1,4,blue);
 // The viewing wall stops at the clear 2 m doorway to the west stair.
 box(-45.815,9.82,-28.06,.37,4.04,.16,blue);
 box(-44.63,11.34,-28.06,2,1,.19,steel);
 for(const x of [-45.69,-43.57])box(x,9.32,-28.06,.12,3.05,.29,graphite);
 box(-44.63,10.82,-28.06,2.24,.12,.3,graphite);
 box(-44.63,10.74,-28.06,1.72,.035,.115,white);
 const inspection=placard('实验池步道','H2    /    INSPECTION DECK');
 sign(-44.63,11.28,-28.165,1.84,.575,inspection,pi);
 sign(-44.63,11.28,-27.955,1.84,.575,placard('返回观察室','H2    /    CONTROL ROOM'));
 box(-36.815,8.2,-28.06,13.63,.8,.16,blue);
 box(-36.815,11.53,-28.06,13.63,.59,.16,steel);
 box(-36.815,9.93,-28.06,13.57,2.65,.036,glass);
 for(const x of [-43.44,-40.55,-37.69,-34.88,-32.55,-30.1]){
   box(x,9.95,-28.06,.145,2.64,.24,graphite);
   box(x+.045,9.95,-28.2,.046,2.64,.04,steel);
 }
 for(const y of [8.6,11.26])box(-36.815,y,-28.06,13.63,.12,.32,graphite);
 for(const x of [-44,-40,-36,-32]){
   lamp(x,11.72,-29.42,2.87);
   if(x>-43)box(x,11.53,-28.22,.78,.08,.04,white);
 }
 box(-36.99,8.56,-28.55,12.78,.09,.83,0xd1d8dc);
 box(-36.99,8.16,-28.3,12.78,.72,.23,iron);
 for(const x of [-42.25,-39.74,-37.8,-34.56,-31.6]){
   monitor(x,8.61,-28.48,pi,.83);
   box(x,8.631,-28.83,.53,.037,.15,iron);
   box(x-.4,8.62,-28.79,.25,.024,.31,0xe6e1d7,.13);
   box(x+.67,8.16,-28.54,.38,.72,.66,steel);
   if(x<-38||x>-34){
     const z=-29.65;
     shade(x,7.8,z,1.16,1.16);
     box(x,8.25,z,.5,.12,.5,navy);box(x,8.56,z-.27,.49,.56,.105,0x16449f,0,0,-.1);
     rod([x,7.87,z],[x,8.23,z],.047,silver);
     for(let j=0;j<5;j++)rod([x,7.91,z],[x+.32*Math.sin(j*1.257),7.83,z+.32*Math.cos(j*1.257)],.029,iron);
   }
 }
 box(-45.86,9.25,-30.54,.068,1.31,2.32,graphite);
 sign(-45.82,9.25,-30.54,2.25,1.14,screen,pi/2);
 // Recessed wayfinding is flush to the wall to keep the aisle clear.
 const route=stamp(c=>{
   c.fillStyle='#123964';c.fillRect(0,0,1024,256);
   c.fillStyle='#e3f7ff';c.font='900 141px Arial';c.fillText('02',43,168);
   c.fillStyle='#5cd1ff';c.fillRect(232,45,4,164);
   c.font='bold 25px Arial';c.fillText('H2    /    BUOYANCY LAB',284,89);
   c.fillStyle='#e3f7ff';c.font='bold 57px "Microsoft YaHei",sans-serif';
   c.fillText('实验池步道',280,174);c.fillText('总裁室',740,174);
   c.strokeStyle='#67d5fa';c.lineWidth=12;
   c.beginPath();c.moveTo(608,117);c.lineTo(576,149);c.lineTo(608,181);
   c.moveTo(671,117);c.lineTo(703,149);c.lineTo(671,181);c.stroke();
 });
 sign(-40.95,9.63,-31.99,5.3,1.325,route);
 for(const x of [-44.55,-37.35]){
   box(x,9.63,-31.982,1.69,.99,.042,graphite);
   sign(x,9.63,-31.957,1.61,.89,screen);
 }
 box(-40.95,7.959,-31.969,9.86,.31,.066,graphite);
 box(-40.95,8.126,-31.943,9.86,.026,.045,cyan);
 sign(-33,11.23,-31.804,1.98,.62,placard('楼梯间','01   RECEPTION     /     03   OFFICE'));
 // Test chamber: pool rim, blue gallery, two suspended tanks and inspection deck.
 const deck=tile(0x8c96a5,6,11),chamber=tile(0xa3aebf,9,6);
 box(-34.5,2.68,-18,23,.24,20,tile(0x35404a,12,12));
 box(-34.5,21.12,-18,23,.24,20,steel);
 box(-43.775,11.9,-8.065,4.394,18.2,.2,chamber);box(-30.585,11.9,-8.065,15.114,18.2,.2,chamber);
 box(-39.86,14.555,-8.065,3.38,12.89,.2,chamber);
 box(-46.1,11.9,-14.725,.2,18.2,13.45,steel);
 box(-46.1,16.4,-24.725,.2,9.2,6.55,steel);
 box(-46.1,4.41,-24.725,.2,3.22,6.55,steel);
 box(-46.1,8.93,-26.175,.08,5.74,3.65,glass);
 for(const z of [-27.93,-26.2,-24.41,-21.52])box(-46.1,8.93,z,.21,5.74,.12,iron);
 box(-46.1,9.63,-24.725,.24,.19,6.55,graphite);
 sign(-45.965,10.18,-22.92,2.45,.7,placard('一楼大厅','01   /   RECEPTION'),pi/2);
 box(-22.9,11.9,-11.25,.2,18.2,6.5,chamber);
 box(-22.9,7.99,-17.25,.2,10.38,5.5,chamber);
 box(-22.9,19.17,-17.25,.2,3.66,5.5,chamber);
 box(-22.9,7.99,-24,.2,10.38,8,chamber);
 box(-22.9,19.17,-24,.2,3.66,8,chamber);
 box(-34.5,19.17,-28.1,23,3.66,.2,steel);
 box(-41.25,14.59,-28.1,9.5,5.59,.2,steel);
 box(-29.75,12.5,-28.1,13.5,1.41,.2,steel);
 box(-34.5,5.18,-28.1,23,4.76,.2,iron);
 box(-26.5,9.68,-28.1,7.01,4.36,.2,steel);
 box(-45.95,7.67,-28.1,.1,.26,.2,iron);
 box(-34.5,11.89,-27.98,23,.2,.18,graphite);
 box(-29.75,13.29,-28.02,13.5,.25,.2,steel);
 box(-22.99,13.29,-24,.17,.25,8,steel);
 for(const z of [-25,-20,-15,-10]){
   box(-34.5,20.37,z,23,1.28,.29,graphite);
   for(const x of [-41,-34,-27])lamp(x,19.67,z,4.6);
 }
 // Deck lies above the basin floor. Gold perimeter bands run along the drop.
 for(const [x,z,w,d] of [[-44.68,-18,2.64,20],[-27.16,-18,8.32,20],[-37.34,-10.21,12.04,4.42],[-37.34,-27.24,12.04,1.52],[-42.43,-24.74,1.86,3.48]]){
   box(x,4.35,z,w,3.1,d,iron);
   box(x,5.98,z,w,.16,d,deck);
   box(x,5.58,z,w+.025,.12,d+.025,orange);
 }
 for(const [x,z,w,d] of [[-43.54,-17.61,.057,10.72],[-31.14,-19.46,.057,14.4],[-37.34,-12.26,12.04,.057],[-36.41,-26.64,10.49,.057],[-41.66,-24.91,.057,3.47],[-42.6,-23.16,1.87,.057]]){
   box(x,6.069,z,w,.013,d,yellow);
 }
 for(const z of [-23.14,-13.06,-8.15])box(-23.16,13.51,z,.34,14.97,.24,steel);
 box(-23.16,9.6,-18.1,.34,7.16,.24,steel);
 box(-23.12,10.37,-14.6,.31,.31,13,graphite);
 box(-23.2,17.61,-14.6,.52,.42,13.04,steel);
 // Far side pressure-control gallery.
 box(-36.32,10.03,-9.61,17.72,3.1,3.14,0x138cc2);
 box(-36.32,11.69,-9.61,17.9,.34,3.38,silver);
 box(-36.32,8.33,-9.61,17.92,.38,3.39,steel);
 for(let i=0;i<5;i++){
   const x=-43.36+i*3.52;
   box(x,10.13,-11.21,3.07,1.44,.16,graphite);
   box(x,10.13,-11.31,2.91,1.25,.07,0x98aebf);
   box(x,10.13,-11.36,.07,1.3,.045,steel);
   box(x,10.8,-11.39,3.02,.039,.05,white);
   box(x,8.082,-9.63,1.41,.033,.15,white);
   if(i===1){
     sign(x,9.16,-11.43,2.86,.62,placard('离心室   ↑','H3   /   CENTRIFUGE'),pi);
     for(const u of [x-1.67,x+1.67])box(u,7.08,-8.1,.078,2.03,.21,yellow);
     box(x,6.07,-9.73,2.28,.018,3.43,orange);
     continue;
   }
   box(x,7.09,-8.04,3.47,1.98,.08,iron);
   box(x,6.39,-8.098,3.47,.4,.04,blue);
 }
 box(-36.31,8.65,-11.25,17.6,.05,.1,cyan);
 for(const z of [-25.8,-20.2,-14.6,-9.06]){
   box(-45.79,13.5,z,.42,15,.49,graphite);
   box(-45.55,8.19,z+.26,.14,.085,.4,z< -20?red:white);
 }
 const back=placard('返回西梯','H2    /    WEST STAIR');
 for(const x of [-41,-34,-27]){
   sign(x,7.23,-27.976,1.69,.528,back);
   for(const dx of [-1.13,-.99]){
     for(const d of [-1,1])beam([x+dx+.09,7.23+d*.127,-27.953],[x+dx-.04,7.23,-27.953],.038,cyan);
   }
   box(x,6.29,-27.977,6.96,.038,.042,blue);
 }
 function vessel(x,y,z,r,len){
   const profile=[[.01,-len/2-.25],[r*.55,-len/2-.19],[r*.91,-len/2-.1],[r,-len/2],[r,len/2],[r*.88,len/2+.08],[r*.5,len/2+.16],[.01,len/2+.2]];
   mesh(new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),28),0x939ea8,x,y,z,0,0,pi/2);
   for(let i=0;i<=4;i++){
     const Z=z-len*.49+len*.245*i;
     mesh(new T.CylinderGeometry(r+.043,r+.043,.107,28),i%2?iron:steel,x,y,Z,0,0,pi/2);
   }
   for(const [s,d,m] of [[.69,.2,steel],[.33,.25,graphite],[.24,.28,iron]]){
     mesh(new T.CylinderGeometry(r*s,r*s,.14,24),m,x,y,z-len/2-d,0,0,pi/2);
   }
   for(const d of [-1,1])rod([x+d*r*.72,y+r*.72,z-len*.41],[x+d*r*.72,y+r*.72,z+len*.41],.047,iron);
 }
 for(const x of [-41.22,-36.49]){
   vessel(x,5.79,-17.58,1.66,9.67);
   for(const z of [-20.93,-14.22]){
     box(x,7.53,z,3.84,.28,1.28,iron);
     box(x,7.7,z,3.22,.077,1.06,silver);
     for(const d of [-1,1]){
       rod([x+1.58*d,7.72,z],[x+1.58*d,19.71,z],.037,graphite);
       box(x+1.58*d,7.86,z,.27,.25,.23,steel);
     }
   }
   for(const d of [-.88,.88])box(x+d,7.87,-17.56,.11,.26,6.84,steel);
 }
 vessel(-32.55,3.96,-20.34,.996,10.33);
 vessel(-27.85,7.64,-19.63,1.46,5.63);
 for(const x of [-29.21,-26.49])box(x,6.34,-19.63,.38,.56,6.7,steel);
 for(const z of [-23.16,-15.54]){
   box(-30.15,7.33,z,.45,2.52,.58,iron);
   box(-30.15,8.82,z,.83,.61,.9,steel);
   box(-30.15,9.18,z,.89,.12,1.04,silver);
 }
 // Guardrails for the open loop and both service staircases.
 const rail=(a,b,h=.86)=>{
   const count=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/1.6));
   for(let i=0;i<=count;i++){
     const [x,y,z]=a.map((p,k)=>p+(b[k]-p)*i/count);
     rod([x,y,z],[x,y+h,z],.028,iron);
   }
   for(const t of [.47,1])rod([a[0],a[1]+t*h,a[2]],[b[0],b[1]+t*h,b[2]],.035,t===1?yellow:steel);
 };
 // West inspection stair. Each tread matches the height in labFloor.js.
 const west=-44.63,drop=1.74;
 box(west,7.69,-27.925,2,.22,.15,steel);
 box(west,7.806,-27.924,1.97,.012,.082,yellow);
 for(let i=0;i<10;i++){
   const top=7.8-i*drop/10,z=-27.85+i*.35;
   box(west,top-.112,z+.175,2,.196,.35,steel);
   box(west,top-.036,z+.175,1.94,.072,.346,0x8896a2);
   box(west,top-.008,z+.338,1.95,.029,.043,i===0||i===9?yellow:silver);
 }
 for(const d of [-1,1]){
   const x=west+d;
   beam([x,7.65,-27.95],[x,5.96,-24.35],.15,iron);
   for(let j=0;j<=5;j++){
     const z=-27.85+.7*j,top=7.8-drop*j/5;
     box(x,(top+7.06)/2,z,.071,top-5.06,.074,iron);
     box(x,top+.98,z,.094,.041,.099,steel);
   }
   for(const h of [1,.5])rod([x,7.8+h,-27.85],[x,6.06+h,-24.35],h===1?.046:.029,h===1?yellow:silver);
 }
 // The north return bends around the bottom of the stair, leaving a
 // clear turn south and an uninterrupted perimeter around the test tank.
 const corners=[[-43.5,-23.08],[-43.5,-12.3],[-31.25,-12.3],[-31.25,-26.42],[-41.58,-26.42],[-41.58,-23.08]];
 for(let i=0;i<corners.length;i++){
   const [x,z]=corners[i],[u,v]=corners[(i+1)%corners.length];
   rail([x,6.06,z],[u,6.06,v]);
 }
 // A double approach behind the horizontal vessel. Sloped stringers,
 // tread noses and the continuous walking surface share both endpoints.
 const L=labPoolAccess(),brass=mat(0xffbc2f,{emissive:0x503100});
 const stairLabel=placard('黄梯上楼 ↑','H2   /   GALLERY ACCESS',true);
 for(const [n,s,b,t,count] of L.flights){
   const run=(s-n)/count,dh=(t-b)/count,dir=Math.sign(dh);
   for(let i=0;i<count;i++){
     const h=b+dh*(i+(dh>0?1:0)),z=n+run*(i+.5);
     box(L.x,h-.085,z,L.width,.17,run,steel);
     box(L.x,h-.026,z-dir*(run*.5-.017),L.width-.1,.055,.04,i%4===0?brass:silver);
   }
   for(const u of [-25.28,-23.4]){
     beam([u,b-.08,n],[u,t-.08,s],.13,iron,.23);
     rail([u,b,n],[u,t,s],.95);
   }
   // Ventilated side covers end at the open bay, under the stringers.
   const cut=dir>0?L.bay.n:L.bay.s;
   for(let i=0;i<count;i++){
     const lo=Math.max(n+i*run,dir>0?n:cut),hi=Math.min(n+(i+1)*run,dir>0?cut:s);
     const height=Math.min(b+dh*i,b+dh*(i+1))-6.06-.13;
     if(hi<=lo||height<.04)continue;
     const z=(lo+hi)/2;
     box(-25.28,6.06+height*.5,z,.069,height,hi-lo,steel);
     if(height>.53)box(-25.317,6.06+height*.5,z,.015,height*.63,(hi-lo)*.64,graphite);
   }
   const foot=dir>0?n:s;
   // The route marker hangs off the pool side, leaving both entrances open.
   box(-25.31,6.91,foot+dir*.32,.067,1.7,.084,graphite);
   box(-25.31,7.78,foot+dir*.32,.105,.075,.11,cyan);
   box(-25.92,7.32,foot+dir*.32,1.43,.49,.074,graphite);
   sign(-25.92,7.32,foot+dir*.27,1.34,.42,stairLabel,dir>0?pi:0);
   for(let i=0;i<2;i++)for(const f of [-1,1])
     box(L.x+.16*f,6.073,foot-dir*(.41+i*.38),.38,.02,.065,brass,dir*f*.53);
 }
 // Frame the open space under the landing. The lower deck is continuous.
 const bay=L.bay;
 for(const v of [bay.n,bay.s]){
   const s=v===bay.n?1:-1,u=(bay.l+bay.r)*.5,h=bay.cap-bay.b;
   box(u,bay.b+h*.5,v,bay.r-bay.l,h,.116,steel);
   box(u,bay.b+.9,v+s*.064,1.94,1.47,.018,graphite);
   for(let j=0;j<6;j++)box(u,bay.b+.58+j*.153,v+s*.082,1.67,.046,.044,iron);
   box(bay.l-.014,bay.b+h*.5,v,.065,h,.121,graphite);
   for(let j=0;j<3;j++)box(bay.l-.049,bay.b+.33+j*.575,v,.012,.236,.124,brass);
 }
 box(L.x,L.base-.11,L.z,L.width,.22,3.35,steel);
 box(L.x,L.base-.249,L.z,1.06,.058,.144,graphite);
 box(L.x,L.base-.282,L.z,.95,.011,.094,cyan);
 for(const u of [-25.28,-23.4]){
   box(u,L.base-.09,L.z,.13,.24,3.35,graphite);
   for(const v of [-18.05,-14.7]){
     box(u,7.35,v,.13,2.58,.13,iron);
     box(u,6.14,v,.21,.16,.21,steel);
   }
 }
 rail([-25.28,L.base,-18.05],[-25.28,L.base,-14.7],.95);
 for(const d of [-1,1]){
   rail([-23.4,L.base,L.z+d*1.675],[-23.4,L.base,L.z+d*.61],.95);
   box(-23.96,L.base+.009,L.z+d*.58,.92,.015,.056,brass);
 }
 // The two yellow stiles protrude above the deck as handholds. The lip is
 // cut out in buildSkywalk, so the view through every rung remains open.
 for(const d of [-1,1]){
   const v=L.z+d*.434;
   box(L.railX,(L.base+L.top+.81)/2,v,.081,L.top+.81-L.base,.068,brass);
   box(L.railX,L.top+.82,v,.092,.06,.077,graphite);
   for(const h of [L.base+.22,L.base+1.55,L.base+3.04,L.top-.135]){
     box(-23.285,h,v,.53,.071,.063,steel);
     box(-23.05,h,v,.07,.23,.14,iron);
     box(L.railX,h,v,.103,.148,.087,graphite);
   }
   box(L.railX,L.top+.49,v,.094,.29,.076,graphite);
   box(L.railX,L.top+.679,v,.093,.043,.075,warm);
 }
 for(let i=1;i<=14;i++){
   const h=L.base+L.rung*i;
   box(L.railX,h,L.z,.094,.057,.862,brass);
   box(L.railX-.052,h,L.z,.014,.031,.56,iron);
 }
 box(-23.038,10.53,L.z,.051,3.35,1.32,iron);
 for(const h of [9.62,10.88,12.14]){
   for(const d of [-1,1])box(-23.07,h,L.z+d*.147,.021,.063,.37,brass,0,0,d*.56);
 }
 for(const v of [L.z-.675,L.z+.675])box(-23.08,10.92,v,.055,3.87,.035,cyan);
 // The basin is entirely below the existing inspection deck. The water
 // never crosses a walkable surface. Its waves use the simulation clock.
 const clock={value:0};
 const water=new T.ShaderMaterial({
   uniforms:{clock},
   vertexShader:`
     uniform float clock;
     varying vec3 world;
     void main(){
       vec3 p=position;
       p.y+=.11*sin(clock*.31)+.018*sin(2.02*p.x+1.6*p.z+clock*1.7)+.012*cos(p.x*4.6-p.z*1.9-clock);
       vec4 at=modelMatrix*vec4(p,1.);
       world=at.xyz; gl_Position=projectionMatrix*viewMatrix*at;
     }`,
   fragmentShader:`
     uniform float clock;
     varying vec3 world;
     void main(){
       vec2 q=world.xz+vec2(37.34,19.45);
       vec3 eye=normalize(cameraPosition-world);
       float a=cos(q.x*2.02+q.y*1.6+clock*1.7);
       float b=sin(q.x*4.6-q.y*1.9-clock);
       float c=cos(q.y*13.2+sin(q.x*5.9+clock*.8)-clock*2.13);
       float d=sin(q.x*11.7+q.y*7.3-clock*1.36);
       vec3 normal=normalize(vec3(-.036*a+.055*b+.012*d,1.,-.029*a-.023*b+.029*c));
       float facing=max(0.,dot(normal,eye));
       vec3 ray=reflect(-eye,normal);
       vec2 floorUV=q+normal.xz*.74+eye.xz*.26;
       vec2 gap=abs(fract(floorUV*.867)-.5);
       float joint=1.-smoothstep(.009,.026,min(gap.x,gap.y));
       float shade=min(abs(q.x+3.88),abs(q.x-.85));
       float contact=1.-smoothstep(1.25,2.53,shade);
       contact*=1.-smoothstep(4.51,5.83,abs(q.y-1.87));
       float ripple=sin(floorUV.x*8.1+sin(floorUV.y*4.9+clock)+clock*.9)
                   +cos(floorUV.y*7.24+cos(floorUV.x*5.3-clock)-clock*.72);
       float edge=min(6.02-abs(q.x),7.03-abs(q.y));
       vec3 col=mix(vec3(.008,.099,.148),vec3(.018,.308,.396),.5+.26*ripple);
       col*=1.-.28*joint;
       col+=vec3(.038,.175,.183)*smoothstep(1.78,1.99,ripple);
       col+=vec3(.014,.199,.269)*(1.-smoothstep(.0,.86,edge));
       col*=1.-contact*.66;
       // Reflect a blurred pattern of the overhead glazing and strip lights.
       vec2 r=q+ray.xz*12.86/max(.23,ray.y);
       vec2 u=abs(fract((r+vec2(1.17,.56))/vec2(7.,5.))-.5);
       float lighting=(1.-smoothstep(.047,.106,u.y))*(1.-smoothstep(.27,.37,u.x));
       vec3 roof=mix(vec3(.035,.103,.184),vec3(.44,.81,1.),lighting);
       float fresnel=.13+.73*pow(1.-min(facing,1.),3.);
       col=mix(col,roof,fresnel);
       gl_FragColor=vec4(col,1.);
       #include <colorspace_fragment>
     }`
 });
 mesh(new T.PlaneGeometry(12.16,14.18,26,30),water,-37.34,5.346,-19.45,0,0,-pi/2);
 // Recessed lighting and depth markings run above the waterline.
 for(const [x,z,w,d] of [[-43.32,-17.72,.051,10.54],[-31.357,-19.45,.051,14.01],[-37.34,-12.455,12,.043],[-36.41,-26.44,10.14,.043],[-41.45,-24.77,.052,3.37],[-42.42,-22.96,1.89,.042]]){
   box(x,5.726,z,w,.071,d,cyan);
 }
 for(const x of [-39.85,-35.47,-32.28])for(const z of [-26.408,-12.503]){
   box(x,5.461,z,.36,1.05,.08,navy);
   for(let i=0;i<7;i++)box(x,5.161+i*.122,z,.107+(i%3===0?.151:0),.03,.093,white);
 }
 // Paired trusses hold the suspension lines above the pool.
 for(const z of [-25,-20,-15,-10]){
   box(-34.5,19.13,z,22.82,.138,.204,iron);
   for(let i=0;i<18;i++){
     const x=-45.84+i*1.26;
     beam([x,i%2===0?19.13:19.96,z],[x+1.26,i%2===0?19.96:19.13,z],.09,steel);
   }
   for(let i=-1;i<2;i++)box(-34.5+7.29*i,19.023,z,3.56,.069,.144,white);
 }
 return clock;
}
