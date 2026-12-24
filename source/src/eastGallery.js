'use strict';
// The executive doorway leads into two parallel southbound corridors.
// Geometry is already in game coordinates, on the caller's active layer.
function buildEastGallery(K){
 const {T,box,mat,stamp,tile,mesh,sign}=K,pi=Math.PI;
 const ink='#142029',steel='#32414b',edge='#536069',joint='#859196',pale='#bdc7ca';
 const wall=mat('#c6cfd0',{emissive:0x121b20}),white=mat('#eeeae6',{emissive:0x302927});
 const green=mat('#258846',{emissive:0x062504}),ice=new T.MeshBasicMaterial({color:0xccf1ff});
 const sun=new T.MeshBasicMaterial({color:0xffefd6}),lime=new T.MeshBasicMaterial({color:0x74ff78});
 const etched=privacyBand(K);
 const glass=mat('#789faa',{transparent:true,opacity:.115,depthWrite:false});
 const floor=tile('#9eacb1',3,18),inner=tile('#cbc7c5',3,15);
 floor.emissive.setHex(0x0e1319);inner.emissive.setHex(0x1c1918);
 function slab(x,z,w,d,paving){
   box(x,-.105,z,w,.21,d,paving);
   box(x,4.2,z,w,.2,d,paving===inner?'#b1b5b6':'#626e75');
 }
 slab(21.85,-6.55,4.3,5.1,tile('#829499',3,4));
 slab(22,5,4,18,floor);slab(26,4,4,20,inner);
 function end(x,w,z,band=false){
   box(x,2.05,z,w,4.1,.16,band?white:wall);
   box(x,.092,z,w,.184,.24,steel);
   box(x,3.985,z,w,.23,.23,steel);
   if(band)box(x,.609,z,w,.86,.176,green);
   for(let i=1;i<=2;i++)box(x+(i/3-.5)*w,2.5,z,.019,2.94,.175,joint);
 }
 end(21.85,4.3,-9.1);end(19.85,.3,-4);end(22,4,14);end(26,4,14,true);end(26,4,-6,true);
 // The stripe is confined to the interior faces. Keep door thresholds open.
 function run(x,a,b,innerSide=0){
   const z=(a+b)/2,d=b-a,n=Math.ceil(d/1.82);
   box(x,2.05,z,.16,4.1,d,x===28?white:wall);
   box(x,.1,z,.245,.2,d,steel);box(x,4,z,.24,.2,d,steel);
   if(innerSide){
     box(x+innerSide*.087,.61,z,.022,.86,d,green);
     box(x+innerSide*.084,2.57,z,.012,3.05,d,white);
     box(x+innerSide*.097,1.039,z,.008,.012,d,'#5ca064');
   }
   for(let i=1;i<n;i++){
     const q=a+i*d/n;
     box(x,2.57,q,.186,3.05,.012,joint);
     box(x,.615,q,.2,.84,.011,innerSide?'#466756':joint);
   }
 }
 run(24,-9.1,-6);run(24,-6,-4.3,1);run(24,-1.7,9,1);run(24,11.6,14,1);
 run(28,-6,8.55,-1);run(28,11.45,14,-1);
 function portal(x,z,w,outlet=false){
   box(x,3.6,z,.16,1,w,white);
   for(const f of [-1,1]){
     const q=z+f*(w/2+.067);
     box(x,1.61,q,.338,3.22,.149,ink);
     box(x,1.55,z+f*(w/2-.007),.252,3.1,.028,edge);
     box(x-.172,.23,q,.019,.46,.114,steel);
     box(x-.172,2.72,q,.018,.33,.042,edge);
     box(x+f*.115,3.63,z,.076,.29,w-.04,ink);
     for(let j=-2;j<=2;j++)box(x+f*.156,3.63+j*.046,z,.009,.014,w-.155,steel);
     box(x+f*.176,3.206,z,.041,.037,.55,outlet?sun:ice);
     box(x+f*.145,.017,z,.036,.012,w-.01,edge);
   }
   box(x,3.208,z,.357,.216,w+.27,ink);
   box(x,3.113,z,.366,.046,w+.02,steel);
   box(x,.007,z,.35,.014,w,steel);
   for(let i=-2;i<=2;i++)box(x+.039*i,.017,z,.014,.008,w-.06,ink);
 }
 portal(24,-3,2.6);portal(24,10.3,2.6);portal(28,10,2.9,true);
 // Floor-to-ceiling western glass, backlit sill and recessed ceiling joints.
 const pane=new T.PlaneGeometry();
 for(let i=0;i<8;i++){
   const z=-4+i*2.25;
   box(20.015,2.05,z,.143,4.1,.099,ink);
   box(20.09,2.05,z,.012,3.89,.043,edge);
   sign(20.005,2.05,z+1.125,2.25,3.94,glass,pi/2);
   sign(20.009,1.22,z+1.125,2.25,.74,etched,pi/2);
   box(20.226,.009,z+1.125,.151,.018,2.125,sun);
   box(20.336,.009,z+1.125,.045,.018,2.15,'#d36239');
   box(22,4.075,z,4,.05,.039,steel);
 }
 for(const y of [.069,4.031])box(20.015,y,5,.212,.138,18,ink);
 for(const x of [20.35,23.67,24.3,27.7])box(x,4.06,5,.134,.08,18,steel);
 for(let i=0;i<6;i++){
   const z=-4.42+i*3.26;
   box(26,4.052,z,3.95,.094,.08,joint);
   box(26,3.977,z,1.36,.105,.39,steel);
   box(26,3.914,z,1.19,.028,.28,sun);
   box(22.23,4.025,z-1.63,.23,.14,2.97,steel);
   box(22.23,3.944,z-1.63,.057,.024,1.85,ice);
 }
 for(const x of [20.43,23.44])box(x,4.036,-6.55,.163,.128,5.08,steel);
 // Reflected window highlights and small pools of light on the floor.
 function glow(color){
   const m=stamp((c,w,h)=>{
     const g=c.createRadialGradient(w/2,h/2,1,w/2,h/2,w/2);
     g.addColorStop(0,color);g.addColorStop(1,'#00000000');c.fillStyle=g;c.fillRect(0,0,w,h);
   },128,128);
   m.blending=T.AdditiveBlending;return m;
 }
 function reflection(x,z,w,d,m){
   const g=pane.clone();g.scale(w,d,1);mesh(g,m,x,.013,z,0,0,-pi/2);
 }
 const shine=glow('#f6eee74c');
 for(let i=0;i<8;i++)reflection(20.75,-2.88+i*2.25,2.15,2.32,shine);
 reflection(20.96,-5.29,1.35,.74,glow('#12ff0dc9'));
 reflection(22.76,3.45,1.43,2.29,glow('#ffc42a6b'));

 // Narrow yellow drink dispenser facing the windows.
 const advert=stamp((c,w,h)=>{
   const g=c.createLinearGradient(0,0,w,h);
   g.addColorStop(0,'#fff193');g.addColorStop(.5,'#ffbe00');g.addColorStop(1,'#ff8b0c');
   c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#fff8d8';
   c.font='italic 900 104px Arial';c.fillText('SOL',19,133);
   c.font='bold 22px Arial';c.fillText('C  I  T  R  U  S',25,175);
   for(const [x,y,r] of [[146,365,117],[39,517,87]]){
     c.beginPath();c.arc(x,y,r,0,2*pi);c.fillStyle='#fff8df';c.fill();
     c.fillStyle='#ffaf0a';
     for(let i=0;i<10;i++){
       c.beginPath();c.moveTo(x,y);c.arc(x,y,r*.9,i*pi/5+.027,(i+1)*pi/5-.027);c.fill();
     }
   }
   c.fillStyle='#ffffff';c.font='bold 16px Arial';c.fillText('ORBITAL    /    330 ML',65,558);
 },256,576);
 box(23.49,1.215,3.45,.8,2.43,1.46,ink);
 box(23.058,1.407,3.45,.064,1.93,1.405,steel);
 sign(23.018,1.419,3.258,1.011,1.86,advert,-pi/2);
 box(23.021,1.47,3.951,.042,.77,.243,ink);
 box(22.997,1.674,3.951,.017,.128,.182,ice);
 for(let i=0;i<4;i++)for(let j=-1;j<=1;j++)box(22.997,1.494-i*.073,3.951+j*.064,.028,.049,.045,edge);
 box(23.015,.401,3.45,.134,.141,1.401,edge);
 box(23.062,.227,3.36,.061,.192,.798,'#080f12');
 box(23.013,.455,3.45,.091,.027,1.393,sun);
 // Keep high stacks behind the two crossover doors.
 function caseBox(x,z,w,d,h,y,c){
   box(x,y+h/2,z,w-.052,h-.061,d-.052,c);
   for(const f of [-1,1]){
     box(x,y+(f<0?.047:h-.047),z,w,.094,d,steel);
     for(const j of [-1,1]){
       box(x+f*(w/2-.047),y+h/2,z+j*(d/2-.047),.094,h,.094,ink);
       box(x+j*w*.28,y+h*.72,z+f*(d/2-.019),w*.21,h*.154,.038,ink);
       box(x+j*w*.28,y+h*.74,z+f*(d/2-.019),w*.154,h*.048,.04,edge);
     }
     for(let k=-2;k<=2;k++)box(x+f*(w/2-.019),y+h/2,z+d*.146*k,.038,h-.15,.041,steel);
   }
 }
 caseBox(20.55,-4.82,.82,.98,.68,0,'#667577');
 box(20.83,.179,-5.317,.166,.058,.023,lime);
 for(let j=0;j<2;j++){
   caseBox(23.29,6.84,1.18,1.59,.98,j*.98,'#284358');
   caseBox(26.52,13.13,1.91,1.41,1.045,j*1.045,'#2b4559');
 }
 box(21.02,1.26,13.79,1.61,2.52,.31,steel);
 box(21.11,.072,12.92,1.79,.144,1.31,ink);
 for(let j=0;j<3;j++){
   const x=20.52+j*.59;
   for(let k=0;k<2;k++)box(x,.482+k*.67,12.92,.581,.663,1.293,pale);
   box(x,.81,12.92,.045,1.355,1.31,'#446184');
 }
 // A recessed service court sits one level below the windows.
 const sky=stamp((c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);
   g.addColorStop(0,'#658dac');g.addColorStop(.47,'#fff3d8');g.addColorStop(1,'#ba9272');
   c.fillStyle=g;c.fillRect(0,0,w,h);
   for(let i=0;i<3;i++){
     c.fillStyle=['#e1d0bc','#cebaa1','#ac957d'][i];c.beginPath();c.moveTo(0,h);
     for(let j=0;j<=w;j++)c.lineTo(j,h*(.474+i*.042+.038*Math.sin(j*.023+i*3)+.012*Math.sin(j*.056)+.004*Math.cos(j*.329)));
     c.lineTo(w,h);c.fill();
   }
 },1024,512);
 sky.depthWrite=true;sky.transparent=false;sky.side=T.FrontSide;
 sign(12.36,1.2,5.3,18.68,17.8,sky,pi/2);
 for(const f of [-1,1])sign(16.2,1.2,5.3+f*9.32,8.03,17.8,sky,f>0?pi:0);
 // A low or leaned view sees over the top of the distant skyline.
 // Cap just this court so the far sky is independent of the next hall.
 mesh(new T.PlaneGeometry(8.02,18.64),new T.MeshBasicMaterial({color:0x688fb0}),16.2,10.04,5.3,0,0,pi/2);
 box(16.23,-5.1,5.3,7.72,.33,20.74,edge);
 box(13.16,-2.06,5.3,1.38,5.71,18.6,'#a7aaac');
 box(13.16,.83,5.3,1.55,.21,18.6,steel);
 for(let j=0;j<10;j++){
   const z=-3.85+j*2.03;
   box(13.88,-2.021,z,.23,5.91,.093,edge);
   box(13.88,1.237,z,.064,.694,.064,steel);
 }
 box(13.88,1.58,5.3,.065,.075,20.55,steel);
 const plants=createGardens(K);
 plants.palm(16.16,-4.93,1.92,7.52);plants.palm(15.68,-4.93,10.55,7.04);
 box(19.53,-.21,4.96,.92,.18,18.19,edge);
 for(let j=0;j<7;j++)box(19.51,-.084,-3.83+j*2.92,.92,.075,.091,steel);
}
