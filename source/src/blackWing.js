'use strict';
// H4 lower transfer corridor, visitor hall and east stairs. All props of
// player height use the corresponding footprints in the shared floor plan.
function detailBlackWing(K,G,plan,A){
 const {T,layer,box,beam,rod,mesh,sign,tile,stamp,mat}=K;
 const {patch,pool,shade,cyl,frame,iron,steel,silver,ice,white,blue,acid,amber,red,gold,screen,planet,
   plate,fixture,hazard,fade,cool,redSpill,monitor}=A;
 const H=-4.2,B=H-.8,M=H+.5*4.2,pi=Math.PI,half=pi/2,both=[-1,1],{cos,sin}=Math;
 const green=0x218442,leaf=0x559624,cream=0xc8cfc9,dark=0x162228,mint=0x2e7364,ash=0x717b7c,
   bronze=0x8e4c24,chrome=0x8b9eaa,black=0x08131b,honey=0xd19841;
 const fog=fade('#eafeffb3','#96e8fc31'),warm=fade('#fff7d9db','#ff9f264d'),shadow=fade('#020714e1','#000d1674');
 const cone=stamp((c,w,h)=>{
   const g=c.createRadialGradient(w/2,17,6,w/2,0,h*.97);
   g.addColorStop(0,'#fff8e3df');g.addColorStop(.58,'#ffdaa333');g.addColorStop(1,'#ffad4500');
   c.fillStyle=g;c.beginPath();c.moveTo(w*.45,0);c.lineTo(w*.55,0);c.lineTo(w,h);c.lineTo(0,h);c.fill();
 },296,308);
 const whitepaint=stamp((c,w,h)=>{
   c.strokeStyle='#edf1e6de';c.lineWidth=5;c.strokeRect(8,8,w-16,h-16);
   c.fillStyle='#edf1e6da';c.font='bold 94px Arial';c.fillText('OPEN',121,108);
   for(const f of both){
     c.save();c.translate(256,72);c.scale(f,1);c.beginPath();c.moveTo(162,-36);c.lineTo(214,0);
     c.lineTo(162,36);c.closePath();c.fill();c.restore();
   }
 },512,144);
 const markings=stamp((c,w,h)=>{
   c.fillStyle='#d5e0d5';c.fillRect(0,0,w,h);c.fillStyle='#2c4142';c.fillRect(0,0,91,h);
   c.fillStyle='#f4c242';c.font='bold 45px Arial';c.fillText('H4',16,55);
   c.fillStyle='#172c2e';c.font='bold 14px monospace';c.fillText('ORBITAL / 0247',101,22);
   for(let i=0;i<45;i++)if(i%5!==1)c.fillRect(102+i*3,30,i%4===0?3:1,25);
   c.font='bold 12px monospace';c.fillText('CONTROLLED LOAD',101,71);
 },248,80);
 const fast=mat(0xc0e7ff,{transparent:true,opacity:.26,side:T.DoubleSide,depthWrite:false,forceSinglePass:true});
 const film=stamp((c,w,h)=>{
   c.strokeStyle='#eeffff52';c.lineWidth=3;
   for(let j=0;j<6;j++)for(let i=-1;i<7;i++){
     c.beginPath();c.moveTo(i*82-41,j*64);c.lineTo(i*82+42,j*64);c.lineTo(i*82-20,j*64-63);c.stroke();
   }
   c.fillStyle='#f0fff699';c.font='bold 41px Arial';c.fillText('H4',41,177);
 },492,256);
 function cases(x,y,z,w,d,h,m,pale=false){
   const edge=pale?0x7d929b:dark;
   box(x,y+h*.5,z,w-.052,h-.063,d-.052,m);
   for(const f of both){
     box(x,y+h*.49+f*(h*.5-.061),z,w,.108,d,edge);
     for(const j of both){
       box(x+j*(w*.5-.047),y+h*.5,z+f*(d*.5-.064),.11,h,.106,edge);
       box(x+j*w*.356,y+h*.5,z+f*(d*.5-.021),.057,h-.13,.082,edge);
       box(x+j*w*.357,y+h*.19,z+f*(d*.5+.02),.088,.124,.026,pale?0x4487ad:0xdf6a2a);
       box(x+j*w*.499,y+h*.5,z+f*d*.306,.061,h-.08,.081,edge);
     }
     box(x,y+h*.623,z+f*d*.499,w*.274,.127,.035,inkMetal);
     box(x,y+h*.648,z+f*d*.515,w*.186,.041,.044,silver);
     sign(x+f*w*.247,y+h*.338,z+f*(d*.5+.007),.283,.089,markings,f>0?0:pi);
   }
 }
 const inkMetal=0x26323a;
 function rack(x,y,z,w,d,h,a){
   const W=Math.abs(a)===half?d:w,D=Math.abs(a)===half?w:d;
   const unit=(u,b,v,i,j,k,m)=>box(x+u*cos(a)+v*sin(a),y+b,z-u*sin(a)+v*cos(a),i,j,k,m,a);
   unit(0,h*.5,0,W,h,D,iron);
   for(const f of both){
     const t=f*W*.244;
     unit(t,h*.497,D*.494,W*.437,h*.94,.043,black);
     unit(t+W*.18,h*.516,D*.539,.015,h*.799,.029,steel);
     for(let i=0;i<9;i++){
       const b=h*(.124+.094*i);
       unit(t-W*.03,b,D*.52,W*.314,h*.071,.023,i%2?0x344043:0x252e35);
       unit(t+W*.072,b,D*.547,.059,.017,.021,i%4===0?amber:i%3?acid:blue);
     }
     unit(t,h*.919,D*.532,W*.333,.035,.043,ash);
   }
   patch(x,y,z,w+1,d+.99);
 }
 for(const b of plan.art){
   if(b.group!=='south'&&b.group!=='fold')continue;
   const {group,style:s,x,z,w,d,base:y}=b,h=b.h-y;
   layer(group);
   if(s==='bank')rack(x,y,z,w,d,h,x>56?-half:0);
   if(s==='cart'||s==='tow'){
     box(x,y+.269,z,w,.19,d,steel);
     for(const j of both)for(const k of both)cyl(x+j*w*.424,y+.137,z+k*d*.367,.136,.123,black,10,half);
     if(s==='cart'){
       cases(x,y+.36,z,w*.95,d*.977,h-.4,0x626d6b);
       for(const j of both)rod([x-w*.471,y+.247,z+j*d*.433],[x-w*.471,y+h+.044,z+j*d*.433],.031,silver);
       rod([x-w*.471,y+h+.044,z-d*.433],[x-w*.471,y+h+.044,z+d*.433],.031,steel);
     }else{
       box(x,y+.477,z,w-.09,.28,d-.08,0xc4922c);
       box(x,y+.792,z-.47,1.353,.566,.626,0x353f41);
       box(x,y+.762,z+.27,1.257,.354,.75,0x536261);
       for(const j of both)box(x+j*.426,y+.562,z+.817,.293,.133,.049,white);
     }
     patch(x,y,z,w+.99,d+.81);
   }
   if(s==='cleanCase'){
     for(const f of both)cases(x+f*w*.25,y,z,w*.48,d,h,0xd6d8ce,true);
     patch(x,y,z,w+.93,d+1.1);
   }
   if(s==='bulk'){
     for(let i=0;i<2;i++)cases(x,y+i*h/2,z,w,d,h*.492,i?0x74786a:0x404e46);
     patch(x,y,z,3.257,3.66);
   }
   if(s==='labBench'){
     box(x,y+.41,z,w-.12,.793,d-.05,0x516962);box(x,y+.864,z,w,.103,d,0xdadad2);
     for(let i=-1;i<=1;i++){
       box(x+i*1.077,y+.435,z+d*.477,1.024,.706,.041,0xb9c4be);
       box(x+i*1.077,y+.652,z+d*.52,.396,.046,.056,iron);
       if(i!==0)monitor(x+i*1.097,y+.914,z-.115,.012,.719);
       box(x+i*1.057,y+.948,z+.194,.541,.042,.205,frame);
     }
     patch(x,y,z,w+.87,d+.98);
   }
   if(s==='sunKiosk'){
     box(x,y+1.07,z,w,h,d,iron);
     sign(x-w*.5-.009,y+1.254,z,1.228,1.605,A.drinks,-half);
     box(x-w*.5,y+.221,z,.073,.236,.78,black);
     patch(x-.65,y,z,2.266,2.457,cool);
   }
 }

 layer('south');
 // A single sheet rolls up across both marked cargo lanes. Horizontal
 // grooves and crossed bracing align on the two sides of the entrance.
 box(38,-1.078,8.17,7.972,1.681,.153,0x485040);
 for(let i=0;i<11;i++)box(38,-.379-i*.135,8.263,7.947,.032,.037,0x333d39);
 for(let i=-1;i<=1;i++)for(const f of both)
   beam([38+i*2.642-1.236,-1.06+f*.699,8.33],[38+i*2.642+1.236,-1.06-f*.699,8.33],.066,0x606960);
 box(38,-1.858,8.27,8.008,.153,.279,0xd69219);
 for(const f of both){
   box(38+f*3.992,H+1.821,8.254,.303,3.64,.383,frame);
   box(38+f*3.817,H+.871,8.254,.135,1.76,.195,iron);
   for(const z of [9.16,13.815]){
     const x=38+f*4.818;
     box(x,H+2.538,z,.179,.563,.273,black);
     box(x-f*.11,H+2.49,z,.061,.408,.177,amber);
     sign(x-f*.159,H+2.48,z,2.38,2.76,warm,-f*half);
   }
   box(38+f*4.875,H+2.814,11.472,.115,1.679,6.639,0x2e6236);
   box(38+f*4.801,H+3.604,11.472,.211,.267,6.756,frame);
   for(const z of [8.82,14.399]){
     box(38+f*3.03,H+.019,z,1.705,.014,.108,silver);
     box(38+f*3.03,H+.019,z+.101,1.705,.014,.051,black);
   }
 }
 for(const z of [8.851,14.277])box(38,H+.024,z,9.433,.021,.049,silver);
 for(const z of [9.09,14.52])box(38,H+.037,z,9.276,.019,.153,iron);
 for(const x of [34.877,41.144]){
   patch(x,H+.026,11.495,5.87,7.31,shadow);patch(x,H+.037,8.796,2.77,2.514,warm);
   box(x,H+3.45,11.61,.205,.238,6.583,dark);
   for(let i=0;i<3;i++)box(x,H+3.354,9.15+i*2.241,.429,.432,.107,steel);
 }
 patch(38,H+.026,8.635,9.61,2.72,shade);
 box(38,-.734,14.871,9.929,1.436,.077,0x7d8780);
 for(let i=0;i<7;i++)box(38,-.363-i*.169,14.826,9.91,.042,.066,ash);
 for(let i=0;i<35;i++)box(38,H-.8*(i+.5)/35+.013,15+4*(i+.5)/35,9.49,.017,.042,0x596266,0,0,Math.atan(.2));
 mesh(new T.PlaneGeometry(2.072,.646),whitepaint,38,H-.401+.034,17,0,0,-half+Math.atan(.2));
 mesh(new T.PlaneGeometry(2.323,.711),whitepaint,38,H+.044,10.68,0,0,-half);
 // Exterior forecourt and sunlit glass entrance, visible from the stair.
 for(const x of [61.333,64.917]){
   box(x,B+.011,plan.coast?16.49:20.39,.089,.018,plan.coast?8.598:16.398,ice);
   box(x,B+.012,13.269,.268,.027,2.466,steel);
   for(const z of [14.55,17.23]){
     cyl(x,B+.328,z,.089,.653,dark,12);cyl(x,B+.573,z,.091,.071,silver,12);
     cyl(x,B+.13,z,.119,.259,iron,12);patch(x,B,z,.77,.77);
   }
 }
 for(let j=0;j<11;j++)box(62.985,B+.013,13.161+.295*j,3.173,.019,.068,j%4?0x576373:ice);
 box(54.5,B+.588,12.438,7,1.179,.84,iron);
 box(54.5,B+1.08,12.445,7.026,.144,.845,green);
 box(54.51,1.689,12.236,6.978,11.66,.243,steel);
 for(let i=0;i<8;i++)box(51.789+i*.745,1.489,12.512,.472,10.672,.617,0x818d92,-.128);
 const top=plan.coast?6.52:8.149,lip=3.289;
 box(62.945,(top+lip)/2,12.113,10.092,top-lip,.638,0x56636d);
 for(let i=0;i<27;i++)box(58.166+i*.365,(top+lip)/2,12.475,.083,top-lip-.154,.148,iron);
 box(63.08,1.439,12.925,10.113,.287,2.172,iron);
 for(const x of [59.09,63.061,66.84])fixture(x,1.329,13.31,2.177);
 box(63.05,1.455,14.027,9.993,.096,.078,green);
 box(63.08,2.533,12.352,7.926,1.63,.368,frame);
 plate(63.08,2.54,12.56,5.692,'H4   /   参观入口','VISITOR   ENTRANCE',0,'#9be782');
 // Keep the H4 exterior pilaster on the solid return beside the new bridge.
 for(const [x,z] of [[67.91,17.39],plan.coast?[60.91,28.12]:[67.91,25.66]]){
   box(x,-1.773,z,.271,5.458,1.33,iron);
   box(x-.149,-.293,z,.096,1.44,.698,green);
 }
 for(let j=0;j<7;j++)box(51+.743*j,B+.019,22.075,.399,.016,3.399,ice);
 // Seams are drawn once from a common group for both maps.
 layer('visitorFront');
 for(const x of [58,61.41,64.87,68]){
   box(x,-.795,12,.167,8.441,.298,frame);
   box(x,B+2.269,12,.185,.069,.347,silver);
 }
 for(const y of [B+3.45,B+5.37])box(63,y,12,9.971,.107,.201,frame);
 for(const x of [59.699,66.386]){
   box(x,B+1.23,12,3.1,.085,.176,0x617274);
   box(x,B+.166,12,3.1,.314,.168,iron);
 }
 box(63.13,B+3.458,12,3.452,.213,.377,frame);
 box(63.13,B+3.368,11.831,1.061,.021,.057,acid);
 plate(63.13,B+4.128,11.842,2.757,'南广场    ↑','SOUTH   PLAZA',pi,'#9af090');

 layer('fold');
 // Clean corridor. A shoulder-height green line continues past the
 // monitor room, broken only at the functioning openings.
 for(const [lo,hi,z] of [[48.17,51.42,-5],[58.06,67.9,-5],[58.06,60.42,1.26],[64.18,67.91,1.26],[51.611,57.9,2]]){
   const u=(lo+hi)/2,d=hi-lo,s=z<0?1:-1;
   box(u,H+1.687,z+s*.116,d,3.161,.04,tile(0xc9d2d0,1,1,3.3));
   box(u,H+.98,z+s*.148,d,.221,.046,0x349d44);
   box(u,H+.09,z+s*.143,d,.174,.061,iron);
   box(u,H+3.18,z+s*.15,d,.26,.086,inkMetal);
 }
 box(53.214,H+1.82,-3.294,3.2,1.806,.039,fast);
 sign(53.229,H+1.959,-3.26,3.349,1.758,film);
 plate(56.042,H+3.017,-3.168,1.911,'机房','H4  /  LAB',0,'#8ce8a8');
 plate(62.301,H+3.249,1.144,2.67,'展厅   ↑','VISITOR    HALL',pi,'#8ce8a8');
 sign(53.756,H+2.235,-8.747,3.241,1.539,screen);
 fixture(54.848,H+3.453,-6.276,3.394);
 for(const x of [54.31,62.5])patch(x,H+.016,-1.712,6.524,4.161,fog);
 for(const x of [55.109,60.285,64.245]){
   box(x,H+1.338,x>59?1.05:-3.112,.152,.273,.086,frame);
   box(x,H+1.39,x>59?.997:-3.06,.091,.085,.031,acid);
 }
 for(const z of [-3.085,-1.021]){
   box(48.203,H+1.398,z,.187,2.817,.127,dark);
   box(48.327,H+1.633,z,.082,2.26,.071,green);
 }
 box(62.295,H+.011,.541,3.588,.021,1.43,0xb67417);
 for(const x of [60.421,64.179]){
   box(x,H+.188,2.316,.234,.748,2.077,0xa86017,0,0,.35);
   box(x,H+.604,2.316,.246,.097,2.167,honey,0,0,.35);
 }
 for(let j=0;j<5;j++)box(62.3,H-j*.16+.009,1.636+j*.418,3.39,.017,.056,j?steel:amber);
 // Exhibition floor. The cutaway nozzle sits on an illuminated waist-
 // high island with its own bolted collar and a separate visitor counter.
 const px=59.9,pz=7.63;
 patch(px,B,pz,4.641,4.692);patch(px,B,pz,3.39,3.291);
 box(px,B+.169,pz,2.23,.346,2.16,iron);box(px,B+.516,pz,2.316,.562,2.234,0xabb8b5);
 box(px,B+.792,pz,2.33,.122,2.271,white);box(px,B+.846,pz,2.221,.036,2.163,ice);
 const conePart=(h,r,k,d,m)=>mesh(new T.CylinderGeometry(k,r,d,28),m,px,B+h,pz);
 for(const [a,r,t,h,m] of [[.917,.878,.902,.109,steel],[1.005,.794,.805,.079,inkMetal],[1.351,.782,.389,.656,chrome],
   [1.747,.392,.307,.149,iron],[1.971,.303,.418,.322,silver],[2.226,.473,.508,.216,steel],
   [2.536,.441,.46,.462,chrome],[2.815,.535,.561,.113,iron],[3.02,.474,.448,.316,0x94744c],
   [3.219,.567,.571,.098,dark],[3.363,.401,.37,.224,steel],[3.517,.428,.428,.078,silver]])conePart(a,r,t,h,m);
 for(let i=0;i<18;i++){
   const a=i*pi/9;
   const p=(r,h)=>[px+r*sin(a),B+h,pz+r*cos(a)];
   rod(p(.812,1.047),p(.394,1.691),.018,i%2?steel:0x495352);
   if(i%3===0){
     rod(p(.53,2.186),p(.64,2.314),.046,honey);rod(p(.64,2.314),p(.64,3.123),.049,steel);
     rod(p(.64,3.123),p(.439,3.352),.048,honey);box(...p(.668,2.629),.129,.312,.117,dark,a);
   }
   cyl(...p(.75,.974),.035,.047,iron,6);
 }
 for(const z of [6.7,8.75])sign(px+1.186,B+.554,z-.23,.493,.147,markings,half);
 plate(px+1.189,B+.473,7.63,1.34,'真空试验件','TVAC    /   04',half,'#a7ffbb');
 const warmWhite=0xdfe2db;
 box(66.24,B+.51,6.79,2.04,1.029,2.681,0x744123);
 box(66.24,B+1.041,6.79,2.087,.105,2.774,warmWhite);
 box(65.248,B+1.173,6.79,.14,.203,2.73,dark);
 box(65.198,B+.96,6.79,.041,.064,2.669,amber);
 for(let i=0;i<14;i++)box(65.214,B+.577,5.562+.19*i,.042,.738,.029,0x431e11);
 monitor(66.012,B+1.092,6.337,half,.823);
 patch(66.041,B,6.647,4.592,5.218);
 box(66.21,B+.216,10.18,1.646,.39,.901,iron);
 for(const f of both)box(66.21+f*.417,B+.441,10.18,.786,.148,.872,0x777966);
 box(66.21,B+.601,10.521,1.634,.371,.184,0x727d6a);
 for(const x of [60.41,63.12,65.836]){
   for(const z of [5.178,9.392])fixture(x,3.301,z,1.937);
   patch(x,B+.005,10.391,3.82,4.74,fog);
 }
 for(const z of [3.539,8.398]){
   box(67.781,B+3.51,z,.359,.328,.46,frame);box(67.715,B+3.339,z,.241,.031,.381,white);
   sign(67.824,B+2.012,z,3.75,2.727,cone,-half);
 }
 box(67.821,B+2.613,6.665,.091,1.684,3.894,dark);
 sign(67.754,B+2.618,6.665,3.797,1.591,planet,-half);
 for(const x of [60.636,63.119,65.286]){
   box(x,B+5.811,6.385,.068,.146,10.39,frame);
   box(x,B+5.731,6.385,.054,.024,10.36,white);
 }
 // Skylight shadows cast across the tiles opposite the open doors.
 for(const x of [58.336,59.912,61.433,64.839,66.24,67.831]){
   box(x,B+.009,9.571,.114,.015,4.76,0x607275,-.176);
 }
 // Lower aisle passes below the observation deck. Frame its underside,
 // leaving the full central head clearance and straight walking lane.
 for(const x of [48.146,50.839]){
   const s=x>49?-1:1;
   box(x,H+.941,4.415,.06,1.813,6.74,0x336d6c);
   box(x,H+.253,4.415,.086,.424,6.74,iron);
   box(x,H+1.626,4.415,.075,.051,6.74,0xacc6ca);
   for(const z of [1.226,4.884,7.679])box(x+s*.027,H+.899,z,.142,1.845,.167,steel);
 }
 for(const z of [1.074,2.934,4.823,7.224]){
   box(49.51,H+1.909,z,2.21,.022,.147,frame);
   box(49.51,H+1.892,z,1.847,.011,.078,white);
   patch(49.509,H+.016,z,2.978,2.474,fog);
 }
 box(50.459,H+.563,6.45,.86,1.153,1.596,0x38484e);
 box(50.439,H+1.144,6.45,.921,.069,1.637,silver);
 box(50.069,H+1.46,6.386,.16,.509,.876,frame);
 sign(49.979,H+1.46,6.386,.805,.444,screen,-half);
 plate(48.129,H+1.6,6.442,1.928,'东梯   ↑','OBSERVATION  /  02',half,'#b5f7c4');
 // The amber stairwell contrasts with the cool room and the red return.
 // Pane vertices use the flight slope, avoiding gaps between rail and tread.
 const glassRail=mat(0x29474c,{transparent:true,opacity:.4,side:T.DoubleSide,depthWrite:false,forceSinglePass:true});
 for(const f of plan.stairs)if(f.group==='fold'&&f.style==='stair'){
   const up=f.rise>0,q=up?1:-1,edge=up?f.r:f.l;
   const wall=edge-.15*q;
   const start=f.h;
   const pt=(x,t,h)=>[x,start+t*f.rise+h,f.n+t*f.d];
   const hc=tile(0x756b61,1,1,2.06);
   if(f.n===5)box(wall,M+2.061,7,.103,7.781,3.977,hc);
   // Vertically cut dado and panels, leaving the face of each tread clear.
   const panel=(x,lo,hi,a,b,m)=>{
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute([...pt(x,a,lo),...pt(x,b,lo),...pt(x,b,hi),...pt(x,a,hi)],3));
     g.setIndex(q>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]);mesh(g,m);
   };
   panel(wall-.067*q,-.13,.9,0,1,mat(0x9b5624,{side:T.DoubleSide}));
   rod(pt(wall-.147*q,0,1.021),pt(wall-.147*q,1,1.021),.037,0xd4c4ab);
   const u=54.5+q*.042;
   for(let k=0;k<=2;k++){
     const t=k*.5;beam(pt(u,t,-.027),pt(u,t,1.014),.061,dark);
     if(k)panel(u,.073,.948,t-.489,t-.012,glassRail);
   }
   rod(pt(u,0,1.038),pt(u,1,1.038),.044,cream);
   beam(pt(u,0,-.028),pt(u,1,-.028),.112,iron);
   box(f.x,start+f.rise*.5-.308,f.z,f.w-.1,.327,Math.hypot(f.d,f.rise),iron,0,0,-Math.atan2(f.rise,f.d));
   for(let j=0;j<6;j++){
     const h=start+f.rise*(j+(up?1:0))/6,z=f.n+(j+.5)*f.d/6;
     box(f.x,h+.012,z,f.w-.122,.008,f.d/6-.012,0x545255);
     box(f.x,h+.018,z-q*.115,f.w-.106,.01,.034,0xc29b5f);
     if(j===1||j===4){
       box(wall-q*.121,h+.232,z,.095,.126,.201,frame);
       box(wall-q*.177,h+.232,z,.038,.069,.154,amber);
       for(let n=-1;n<=1;n++){
         const y=h+n*f.rise/6+.03;
         patch(wall-q*.418,y-.016,z+n*f.d/6,2.582,f.d/6,warm);
       }
     }
   }
   if(f.n!==5)continue;
   const rest=start+f.rise;
   // Carry the handrails and glass across the level break in each run.
   box(wall-.067*q,rest+.384,7,.034,1.029,.4,0x9b5624);
   box(u,rest+.511,7,.023,.874,.376,glassRail);
   box(u,rest-.028,7,.112,.112,.4,iron);
   for(const x of [u,wall-.147*q])rod([x,rest+1.029,6.8],[x,rest+1.029,7.2],.043,cream);
   box(f.x,rest+.011,7,f.w-.121,.01,.369,up?0x866242:0x494a46);
   for(const z of [6.84,7.16])box(f.x,rest+.019,z,f.w-.12,.009,.025,honey);
   sign(wall-q*.115,rest+1.58,7,1.861,2.999,up?warm:cone,-q*half);
   sign(wall-q*.099,M+2.32,5.43,3.93,5.71,redSpill,-q*half);
   if(up)sign(wall-q*.114,rest+1.946,8.647,3.764,5.34,warm,-q*half);
   sign(wall-q*.104,M+2.012,7.92,2.958,3.415,cone,-q*half);
   box(wall-q*.116,M+3.77,7.92,.176,.172,.457,frame);
   box(wall-q*.178,M+3.676,7.92,.087,.048,.279,white);
   box(f.x,.978,5.045,3.331,.339,.188,dark);
   box(f.x,.768,5.007,.276,.109,.161,red);
   sign(f.x,.767,4.915,3.768,2.425,redSpill,pi);
   patch(f.x,M+.038,4.288,4.145,3.526,redSpill);
 }
 // Long observation room. The clear strip at eye level looks through
 // to the same hangar as the one at the foot of the stairs.
 for(const z of [1.127,7.713]){
   box(48.45,M+1.144,z,4.732,2.173,.073,green);
   box(48.45,M+.122,z,4.75,.237,.082,frame);
   box(48.45,M+2.212,z,4.746,.113,.087,leaf);
   box(48.45,M+2.702,z,4.75,.871,.084,cream);
   box(51.003,M+1.337,z<3?2.098:4.851,.238,2.679,.112,dark);
 }
 // Backlit privacy panes at the far end of the aisle.
 box(48.985,M+1.398,7.628,2.282,2.612,.115,iron);
 for(const f of both){
   const x=48.985+f*.524;
   box(x,M+1.538,7.552,.994,2.158,.044,0xa2babc);
   for(let j=0;j<8;j++)box(x,M+.711+j*.208,7.523,.978,.023,.024,0xb7d4dc);
 }
 sign(48.973,M+1.522,7.482,3.973,4.212,fog,pi);
 patch(48.936,M+.027,6.92,3.43,3.622,fog);
 box(50.858,M+1.188,6.294,.109,2.161,2.768,green);
 box(50.852,M+2.664,6.294,.117,.762,2.764,cream);
 box(51.113,M+2.68,3.47,.219,.146,2.889,frame);
 box(51.124,M+2.595,3.47,.153,.046,.862,red);
 box(51.167,M+2.881,3.47,.132,.512,2.989,0x215635);
 sign(51.297,M+2.829,3.457,3.996,2.537,redSpill,half);
 sign(50.762,M+2.591,4.411,2.995,2.473,redSpill,-half);
 for(const z of [2.652,5.259,6.871])fixture(48.45,1.084,z,1.469);
 box(48.33,M+.013,4.359,2.328,.021,6.489,tile(0x878c86,2,3,1.4));
 box(46.562,M+.804,4.166,.811,.073,5.612,inkMetal);
 box(46.969,M+.796,4.166,.037,.055,5.597,0xa82f24);
 for(const z of [1.49,3.36,5.632,6.835]){
   box(46.487,M+.392,z,.605,.794,.055,steel);
   box(46.539,M+.112,z,.717,.043,.199,dark);
 }
 for(const z of [2.389,4.618,6.22]){
   box(46.226,M+2.8,z,.103,.593,1.147,frame);
   sign(46.282,M+2.801,z,1.058,.543,z<4||z>6?screen:planet,half);
   box(46.539,M+.857,z,.183,.025,.471,iron);
   patch(46.721,M+.014,z,1.991,2.553,shadow);
 }
 box(46.519,M+.878,2.169,.157,.042,1.316,red);
 patch(46.853,M+.906,2.495,2.498,2.836,redSpill);
 box(50.481,M+.763,6.184,.74,.076,2.314,chrome);
 box(50.478,M+.386,6.925,.666,.768,.599,iron);
 for(const z of [5.174,6.541])box(50.491,M+.389,z,.623,.753,.048,steel);
 for(const z of [5.619,6.652]){
   monitor(50.636,M+.804,z,-half,.649);
   box(50.274,M+.824,z,.146,.028,.389,frame);
 }
 sign(48.151,M+1.726,1.198,1.729,1.065,screen);
 patch(48.59,M+.008,3.39,4.228,2.416,pool);
 // Vertical plaster seams around the turn and a recessed light at the exit.
 for(const h of [H,0]){
   const x=h===H?52.733:56.268;
   box(x,h+1.794,11.833,3.397,3.51,.056,tile(0x74645a,1,1,1.73));
   box(x,h+.591,11.759,3.412,.982,.084,0x90542c);
   box(x,h+.093,11.753,3.41,.164,.11,iron);
   box(x,h+3.46,11.635,.581,.153,.321,dark);
   box(x,h+3.36,11.618,.387,.066,.198,white);
   sign(x,h+1.817,11.692,3.314,3.378,cone,pi);
   patch(x,h+.028,10.077,3.122,3.44,warm);
 }
 for(const x of [50.456,53.399])fixture(x,-.253,10.651,1.451);
 sign(53.41,1.811,9.153,2.534,1.238,screen);
 plate(46.181,3.537,10.324,2.255,'总裁室  ↑','EXECUTIVE  /  03',half,'#fedca1');
}
