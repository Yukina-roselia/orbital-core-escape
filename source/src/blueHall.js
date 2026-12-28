'use strict';
// Compact range. All coordinates are the same ones used by createExpansion.
// The gallery, lower service well and control suite share one static batch
// per material. No new render pass or animation loop is needed for H1.
function detailBlueHall(K,G,plan,A){
 const {T,box,mesh,layer,beam,rod,stamp,mat,sign,tile}=K;
 const {cyl,plate,signpost,screen,fixture,pool,shade,patch,hot,fade,white,red,amber,blue,acid,
   frame,steel,iron,silver,navy,ice,gold,planet,cool,redSpill,orangeFloor,glass,etched}=A;
 const {sin,cos,PI:pi}=Math,half=pi/2,tau=pi*2,both=[-1,1];
 const H=-4.2,B=plan.rope.bottom,U=B+4,P=B-2.52,F=U+1.87,top=F+3.76;
 const light=0xcddbed,shell=0xd6dfed,lapis=0x183d85,ultra=0x19316c,cloud=0x728ba5,green=0x237344,
   dark=0x112033,rim=0x283751,wood=0x8f6944,ink=0x091520,deep=0x0d2847,brass=0xb38c48;
 const egress=fade('#fbda866b','#fab9692f'),fill=fade('#e2f1ffb3','#abc5ff48');
 const tones=[0x26373f,0x414f58,0x263444,0x62707c];
 // Dense wall readouts, distinct from the small computers at desk height.
 const telemetry=stamp((c,w,h)=>{
   c.fillStyle='#06111e';c.fillRect(0,0,w,h);
   c.fillStyle='#102e44';c.fillRect(0,2,w,27);c.fillRect(12,145,276,91);
   c.font='bold 16px monospace';c.fillStyle='#bcf5ff';c.fillText('OBS   /   NEAR FIELD   08',13,21);
   c.fillStyle='#34e2ff';c.fillRect(355,6,14,14);
   c.textAlign='right';c.fillText('ONLINE',495,21);
   c.font='bold 12px monospace';
   for(let i=0;i<8;i++){
     const y=45+11*i;
     c.fillStyle='#729fac';c.fillRect(104,y,168,2);
     c.fillStyle=i===3?'#ffd87a':i%2?'#94f8ff':'#21b7e0';
     c.fillRect(104,y-3,86+73*sin(1.246*i),6);
     c.fillText((20+i*3.8).toFixed(1)+' dB',92,y+4);
   }
   const grad=c.createRadialGradient(413,68,4,390,98,63);
   grad.addColorStop(0,'#dcffff');grad.addColorStop(.22,'#35bdff');grad.addColorStop(1,'#081846');
   c.fillStyle=grad;c.beginPath();c.arc(390,98,59,0,tau);c.fill();
   for(const i of both){
     c.strokeStyle=i>0?'#ebfaff':'#51deff';c.lineWidth=1.59;
     c.beginPath();c.ellipse(390,98,92,23,i*.454,0,tau);c.stroke();
   }
   for(let i=0;i<3;i++){
     c.beginPath();c.strokeStyle=['#cef7ff','#14aaff','#4ef7be'][i];c.lineWidth=1.8;
     for(let x=8;x<276;x++)c.lineTo(12+x,172+18*i+sin(.082*x+i*2)*10+sin(.497*x)*3+cos(.267*x)*4);
     c.stroke();
   }
   for(let i=0;i<27;i++){
     const k=8+44*Math.pow(Math.abs(sin(i*.41)),2);
     c.fillStyle=i%4?'#48c1d7':'#d9ffff';c.fillRect(306+i*7,232-k,4,k);
   }
   c.fillStyle='#7695a3';c.fillRect(12,245,487,2);
 },512,256);
 // Static panels with fine graticules and a polar trace. Reuse at all scales.
 const scan=stamp((c,w,h)=>{
   c.fillStyle='#081426';c.fillRect(0,0,w,h);
   c.fillStyle='#105e77';c.fillRect(0,0,w,15);c.fillRect(0,h-12,w,12);
   c.font='bold 10px monospace';c.fillStyle='#acfbff';c.fillText('RANGE    /    NEAR FIELD       01',8,11);
   c.strokeStyle='#257197';c.lineWidth=.8;
   c.beginPath();for(let i=0;i<16;i++){c.moveTo(9+i*10,24);c.lineTo(9+i*10,h-20)}
   for(let i=0;i<11;i++){c.moveTo(9,25+i*10);c.lineTo(159,25+i*10)}c.stroke();
   c.save();c.translate(85,76);
   for(let i=1;i<=4;i++){c.beginPath();c.arc(0,0,12*i,0,tau);c.stroke()}
   for(const j of both){
     c.lineWidth=1.65;c.strokeStyle=j>0?'#82f4ff':'#edbe77';c.beginPath();
     for(let i=0;i<=180;i++){
       const a=tau*i/180,r=10+2*j+29*Math.pow(cos(a+j*.125),18)+3*cos(a*13);
       c.lineTo(cos(a)*r*1.4,sin(a)*r);
     }
     c.stroke();
   }
   c.restore();c.fillStyle='#82e4ff';
   for(let i=0;i<10;i++){c.fillRect(177,26+i*10,26+cos(4*i)*16,3);c.fillRect(228,26+i*10,17,3)}
   c.fillStyle='#fed45d';c.fillRect(176,25,49,4);
 },256,148);
 const locator=stamp((c,w,h)=>{
   c.fillStyle='#192a36';c.fillRect(0,0,w,h);c.fillStyle='#33c9ff';c.fillRect(16,22,5,93);
   c.font='bold 49px Arial';c.fillStyle='#edf9fc';c.fillText('H1',32,67);
   c.font='bold 15px Arial';c.fillText('COMPACT RANGE',34,91);
   c.fillStyle='#8cddff';c.font='bold 12px monospace';c.fillText('RF   /   TEST   01',34,113);
   for(let i=0;i<6;i++){c.strokeStyle='#6bcaff9c';c.lineWidth=1.5;c.beginPath();c.arc(228,67,i*10+11,-2.1,2.1);c.stroke()}
 },304,136);
 function cabinet(x,y,z,w,h,d,m=iron){
   box(x,y+h/2,z,w,h,d,m);
   for(const q of both){
     box(x+q*(w/2-.05),y+h/2,z,.055,h+.008,d+.018,frame);
     box(x,y+h/2+q*(h/2-.059),z,w+.012,.064,d+.023,frame);
     box(x,y+h*.57,z+q*(d/2+.014),Math.min(.24,w*.46),.083,.015,steel);
     box(x,y+h*.57,z+q*(d/2+.024),Math.min(.2,w*.35),.04,.012,ink);
   }
 }
 function display(x,y,z,a=0,w=.654,m=scan){
   const h=w*.581,s=sin(a),c=cos(a);
   box(x,y+.024,z,w*.505,.04,.268,frame,a);
   box(x,y+.166,z-.026*c,.071,.308,.067,steel,a);
   box(x,y+h/2+.146,z,w+.038,h+.038,.063,dark,a);
   sign(x+s*.034,y+h/2+.146,z+c*.034,w,h,m,a);
   box(x+s*.294,y+.018,z+c*.294,w*.737,.027,.166,iron,a);
   box(x+s*.306,y+.034,z+c*.306,w*.664,.007,.121,steel,a);
 }
 function flushDoor(x,y,z,a,w=2.3,h=2.72,greenTop=true){
   const put=(u,v,t,W,H,D,m)=>box(x+u*cos(a)+t*sin(a),y+v,z-u*sin(a)+t*cos(a),W,H,D,m,a);
   put(0,h/2,0,w+.264,h+.13,.098,frame);
   for(const k of both){
     put(k*w/4,h*.495,.047,w*.5-.029,h-.05,.039,0x8393a0);
     put(k*.095,1.1,.073,.036,.37,.029,steel);
     put(k*w/4,.207,.074,w*.5-.086,.28,.018,steel);
   }
   if(greenTop)put(0,h+.43,.018,w+.286,.731,.047,green);
   put(0,h-.079,.073,w+.14,.144,.077,dark);
   put(0,h-.103,.127,.64,.016,.015,white);
   put(w*.5+.294,1.365,.04,.158,.29,.089,iron);
   put(w*.5+.294,1.408,.096,.113,.045,.012,amber);
 }
 function treads(f){
   const lower=f.style==='pit',n=lower?14:11;
   for(let i=0;i<n;i++){
     const t=(i+.5)/n,h=f.h+f.rise*(i+(f.rise>0?1:0))/n;
     const x=lower?f.l+f.w*t:f.x,z=lower?f.z:f.n+f.d*t;
     const w=lower?f.w/n:f.w,d=lower?f.d:f.d/n;
     const base=lower?P-.08:h-.318,face=h-.052;
     box(x,(base+face)*.5,z,w,face-base,d,0x253447);
     box(x,h-.026,z,w+.003,.052,d+.003,lower?0x54647d:0x485f7a);
     if(lower){
       box(x-Math.sign(f.rise)*.13,h-.011,z,.027,.03,d-.075,silver);
     }else box(x,h-.014,z-.127,w-.079,.032,.037,i===n-1?amber:cloud);
   }
   for(const q of both){
     const v=t=>[f.l+f.w*(lower?t:q>0?1:0),f.h+f.rise*t,f.n+f.d*(lower?q>0?1:0:t)];
     const pt=(i,k)=>{const p=v(i);p[1]+=k;return p};
     const start=lower?0:.07;
     for(const u of [.525,1.028])beam(pt(start,u),pt(1,u),.046,gold);
     beam(pt(0,-.079),pt(1,-.079),.117,iron);
     for(let j=0;j<=4;j++)beam(pt(j?j/4:start,0),pt(j?j/4:start,1.035),.046,gold);
     if(!lower)for(let j=0;j<11;j++)box(v(0)[0],U+.085*(j+1),f.n+.3*(j+.5),.103,.17*(j+1),.301,ultra);
   }
 }
 layer('chamber');
 // The retaining walls and the structural opening are visible down to
 // the slab. All four uprights and the overhead plate have collision.
 for(const f of plan.stairs)if(f.style==='pit'||f.style==='h1red'){
   // The western flight belongs to the office corridor, including its
   // exposed risers as seen through the meeting-room glazing.
   layer(f.x<38?'blue':'chamber');treads(f);
 }
 layer('chamber');
 for(const b of plan.solids){
   const {style:s,x,w,z,d}=b;
   if(b.group!=='blue'||s!=='h1well'&&s!=='h1post')continue;
   if(s==='h1well'){
     const long=w>d;
     box(x,P+1.26,z,w,2.52,d,tile(0xb8c6d8,2,2,4.26));
     for(const [u,t,m] of [[.064,.114,steel],[.98,.058,0x5474a3],[2.34,.056,white],[2.47,.093,rim]]){
       box(x,P+u,z,long?w:w+.05,t,long?d+.048:d,m);
     }
     const N=Math.round((long?w:d)/2);
     for(let i=0;i<N;i++){
       const j=(i+.5)/N-.5;
       box(x+(long?w*j:0),P+1.25,z+(long?0:d*j),long?.022:w+.024,2.45,long?d+.024:.022,cloud);
     }
   }else{
     box(x,P+1.141,z,.458,2.28,.458,steel);
     for(const q of both)box(x,P+1.15,z+q*.197,.494,2.3,.076,rim);
     for(const h of [.125,2.13])box(x,P+h,z,.55,.22,.55,iron);
     for(let i=-1;i<=1;i++)box(x+.217,P+1.21,z+i*.087,.044,1.61,.046,iron);
   }
 }
 for(const x of [41.54,50.46])for(const z of [-32.91,-29.18]){
   // Recessed uplights wash the well walls and fade before adjacent stairs.
   sign(x+(x<46?-.056:.056),P+.624,z,2.413,2.026,fill,x<46?half:-half);
   box(x,P+.056,z,.23,.119,.82,frame);box(x,P+.123,z,.136,.025,.642,white);
   patch(x+(x<46?.7:-.7),P,z,3.62,3.42,fill);
 }
 for(const z of [-35.18,-26.82])for(const x of [43.61,48.39]){
   box(x,P+.054,z,.74,.1,.213,frame);box(x,P+.113,z,.657,.026,.153,white);
   patch(x,P,z+(z< -31?.4:-.4),3.5,3.4,fill);
   sign(x,P+.552,z+(z< -31?-.072:.072),2.216,1.828,fill,z< -31?0:pi);
 }
 patch(46,P,-31,5.83,5.125,shade);
 // A low, ribbed square rig. This leaves more than two metres of clear
 // headroom under the deck and space on either side of both stairways.
 box(46,B-.086,-31,4.18,.31,4.04,rim);
 box(46,B+.118,-31,4.14,.149,3.99,tile(cloud,4,4));
 for(const q of both){
   for(let i=-1;i<=1;i++){
     box(46+i*1.45,B-.212,-31, .091,.12,4.09,steel);
     box(46,B-.169,-31+i*1.4,4.14,.125,.149,steel);
   }
   box(46+q*2.023,B-.024,-31,.163,.325,4.01,frame);
   for(let i=-4;i<=4;i++)box(46+i*.451,B-.08,-31+q*1.996,.071,.296,.088,iron);
   box(46+q*2.011,B+.412,-31,.106,.46,3.97,shell);
   for(const f of both){
     const z=-31+f*1.604,x=46+q*2.011;
     box(x,B+.812,z,.105,.448,.795,shell);
     box(x,B+.789,z-f*.545,.105,.533,.46,shell,0,0,f*.76);
     box(46+q*1.395,B+.198,z,.779,.018,.066,white);
     patch(46+q*1.364,B+.195,z,1.811,1.43,fill);
     sign(46+q*1.949,B+.5,z-.17*f,1.399,1.046,fill,-q*half);
   }
 }
 // Elevation pedestal, saddles, tapered yoke and four separately braced
 // reflectors. Backs face north, with quadrants and crossed spars visible
 // from the landing. The concave face is visible from the control room.
 for(const [w,d,b,h,c] of [[2.25,2.11,.195,.159,steel],[1.99,1.94,.354,.13,light],[1.65,1.71,.484,.117,iron]])
   box(46,B+b+h/2,-31,w,h,d,c);
 const taper=(a,b,r1,r2,m,n=12)=>mesh(new T.CylinderGeometry(r2,r1,b-a,n),m,46,B+(a+b)/2,-31);
 for(const [a,b,r1,r2,m] of [[.595,.832,.91,.666,light],[.83,1,.68,.65,silver],[1,1.931,.638,.557,shell],
     [1.931,2.052,.598,.6,cloud],[2.049,2.24,.61,.61,light],[2.24,2.87,.62,1.062,shell],[2.87,2.985,1.062,1.05,silver],
     [2.985,3.092,.886,.886,rim],[3.09,3.182,.813,.813,brass]])taper(a,b,r1,r2,m);
 for(const q of both){
   box(46+q*.844,B+.667,-31,.25,.242,1.25,silver);
   for(const f of both){
     box(46+q*.865,B+.753,-31+f*.533,.184,.19,.19,steel);
     beam([46+q*.326,B+2.295,-31+f*.331],[46+q*.692,B+2.87,-31+f*.686],.067,ice);
   }
 }
 const cy=B+4.355;
 box(46,cy-.046,-31,1.46,2.26,1.57,iron);
 // A service panel set behind two broad latch bars; the cable
 // channels and cross-bracing remain visible from the gallery.
 box(46,cy-.109,-31.812,1.31,1.979,.182,cloud);
 box(46,cy+.13,-31.91,1.13,1.447,.066,steel);
 box(46,cy+.164,-31.949,.985,1.19,.046,tile(0x8293a7,1,1));
 for(const q of both){
   box(46+q*.574,cy+.034,-31.93,.082,1.897,.127,light);
   box(46,cy+q*.909,-31.91,1.217,.128,.144,rim);
   box(46+q*.377,cy-.799,-31.994,.224,.218,.131,iron);
   rod([46+q*.378,cy-.788,-31.991],[46+q*.378,cy-.789,-32.096],.069,brass);
   for(const j of both){
     box(46+q*.546,cy+j*.717,-32.011,.148,.127,.066,silver);
     rod([46+q*.553,cy+j*.718,-32.043],[46+q*.553,cy+j*.718,-32.065],.026,frame);
   }
 }
 for(let j=0;j<5;j++)box(46,cy+.579-.071*j,-31.984,.786,.034,.041,rim);
 for(const q of both)box(46+q*.169,cy-.104,-31.984,.292,.314,.045,q>0?steel:silver);
 box(46+.169,cy-.104,-32.017,.196,.197,.04,frame);
 box(46+.169,cy-.104,-32.042,.107,.027,.013,blue);
 box(46,cy-.339,-31.99,.683,.06,.047,brass);
 box(46,cy,-30.204,1.414,2.279,.182,brass);
 box(46,cy+.04,-30.083,1.181,1.746,.152,dark);
 sign(46,cy-.065,-29.999,.816,.526,scan);
 for(const q of both){
   box(46,cy+q*1.145,-31,1.564,.091,1.707,0xcaa04d);
   box(46+q*.712,cy,-31,.054,2.31,1.679,brass);
   for(let i=0;i<7;i++)box(46+q*.76,cy-.72+i*.17,-31,.044,.081,1.45,steel);
 }
 const aluminum=(front)=>{
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
   const c=canvas.getContext('2d');
   const g=c.createLinearGradient(0,0,512,0);
   for(const [u,m] of [[0,'#a4b8d8'],[.18,'#d4e1f1'],[.26,'#8294ae'],[.38,'#b8cfe7'],[.55,'#ebf0ff'],[.719,'#90abc9'],[.936,'#b1bdd6'],[1,'#a4b8d8']])g.addColorStop(u,m);
   c.fillStyle=g;c.fillRect(0,0,512,128);
   for(let i=0;i<126;i++){c.fillStyle=i%3?'#e9f2ff25':'#16244929';c.fillRect(0,i,512,.65)}
   for(let i=0;i<32;i++){c.fillStyle='#19266036';c.fillRect(16*i,0,.96,128)}
   const burn=c.createLinearGradient(0,0,0,128);burn.addColorStop(0,front?'#1627493d':'#202f62a1');
   burn.addColorStop(.1,'#1524551f');burn.addColorStop(.66,'#0b184f0a');burn.addColorStop(1,'#1020508f');
   c.fillStyle=burn;c.fillRect(0,0,512,128);
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   return mat(front?0xe1eefb:0xafc4df,{map,side:T.DoubleSide});
 };
 const shellMat=aluminum(true),backMat=aluminum(false);
 const profile=[[.006,.002],[.23,.014],[.51,.05],[.83,.142],[1.042,.22],[1.19,.307]];
 const face=new T.LatheGeometry(profile.map(v=>new T.Vector2(v[0],v[1])),32);
 const flange=new T.TorusGeometry(1.19,.045,6,32),inner=new T.TorusGeometry(.837,.019,5,32);
 for(const q of both)for(const j of both){
   const x=46+q*1.737,y=cy+j*1.367,z=-31+.079*j;
   const vec=(r,angle,t)=>[x+r*cos(angle),y+r*sin(angle),z+t];
   mesh(face,shellMat,x,y,z,0,0,half);
   mesh(face,backMat,x,y,z-.047,0,0,half);
   mesh(flange,cloud,x,y,z+.274);
   mesh(inner,steel,x,y,z+.089);
   for(const a of [pi/4,3*pi/4,5*pi/4,7*pi/4]){
     rod(vec(.054,a,-.122),vec(.785,a,.021),.041,steel);
     rod(vec(.785,a,.021),vec(1.188,a,.25),.042,steel);
     rod(vec(1.17,a,.33),vec(0,0,.895),.013,light);
   }
   for(let i=0;i<12;i++){
     const a=tau*i/12;
     rod(vec(.71,a,.126),vec(1.175,a,.314),.011,light);
     rod(vec(.12,a,.011),vec(.71,a,.126),.01,light);
   }
   rod([x,y,z-.18],[x,y,z+.067],.194,cloud);
   rod([x,y,z+.81],[x,y,z+1.025],.104,iron);
   rod([x,y,z+.925],[x,y,z+1.012],.114,brass);
   for(const t of both)beam([46+q*.57,cy+j*(.44+t*.48),-31.4],[x,y,z-.179],.101,brass);
 }
 // Inclined blue ribs end at the upper deck. The far wall uses a recessed
 // lift shaft and the south wall has the raised, glazed observation window.
 for(const [x,a,segments] of [[38.161,half,[[-39,-35.4],[-32.4,-27.4],[-24.7,-23]]],
                             [53.846,-half,[[-39,-23]]]]){
   for(const [l,r] of segments){
     box(x,B+1.874,(l+r)/2,.109,3.748,r-l,ultra);
     for(let i=0;i<18;i++){
       const h=B+.328+i*.191;
       box(x+.075*sin(a),h,(l+r)/2,.147,.165,r-l-.015,i%3?0x194487:0x184180,0,-.46*sin(a));
     }
   }
   box(x,U+1.91,-30.01,.131,3.825,x>50?17.85:1.74,tile(0x97aeca,1,1,3.46));
 }
 for(const [z,f,sections] of [[-38.844,1,[[38,44.46],[47.87,54]]],[-23.159,-1,[[38,54]]]]){
   for(const [l,r] of sections){
     box((l+r)/2,B+1.883,z,r-l,3.77,.123,ultra);
     for(let i=0;i<18;i++)box((l+r)/2,B+.328+i*.191,z+f*.068,r-l-.02,.165,.149,i%3?0x194992:0x193f84,0,0,f*.5);
   }
   for(const x of [38.354,44.431,47.882,53.677]){
     box(x,B+1.91,z+f*.077,.178,3.82,.17,deep);
     box(x,B+1.85,z+f*.162,.064,3.638,.027,cloud);
   }
   for(const k of both){
     box(46+k*5.38,B+.02,z+f*.479,2.731,.023,.038,0x8896a5);
     box(46+k*6.748,B+.019,-31,.038,.023,14.61,0x8896a5);
   }
 }
 for(const f of both){
   box(46.17+f*.819,B+1.838,-38.781,1.606,3.676,.121,0x586e90);
   box(46.17+f*.093,B+1.26,-38.711,.068,.441,.042,0x384d6c);
   for(const x of [38.312,53.688])for(const z of [-35.946,-31.411,-27.923])box(x,B+1.874,z,.116,3.748,.091,navy);
 }
 // Fixed deck lines and the white upper panels above the blue dado.
 for(const x of [41,51]){
   const q=x>46?1:-1;
   box(x,U-.174,-30.83,.18,.35,8.76,rim);
   box(x,U-.293,-30.83,.208,.053,8.76,cloud);
   box(x+q*.593,B+.017,-31,.04,.02,9.636,0xbfbfae);
   box(x+q*.67,B+.017,-31,.018,.02,9.637,0xbfbfae);
   for(const z of [-35.11,-26.55]){
     box(46,U-.196,z,10.16,.383,.177,iron);
     box(46,U-.335,z,10.23,.053,.208,0x6e8dad);
     box(46,B+.017,z+(z< -31?-.82:.482),11.38,.022,.047,0xbfbfae);
   }
 }
 for(const z of [-38.825,-23.132]){
   if(z< -30){
     box(46,U+2.28,z,15.74,4.55,.118,tile(0xa1b4c6,2,2,4.88));
     box(46,U+.526,z+.072,15.68,1.062,.078,0x2c4873);
     for(let i=-2;i<=2;i++)box(46+i*3.06,U+2.67,z+.065,.024,3.188,.035,0x71839c);
   }else{
     box(46,U+.92,z,5.638,1.84,.096,ultra);
     for(let i=0;i<8;i++)box(46,U+.15+i*.212,z-.071,5.61,.175,.146,lapis,0,0,-.4);
     for(const u of [-1,1])box(46+u*2.82,U+1.195,z,.13,2.39,.18,frame);
     for(const u of [-2,-1,0,1,2])box(46+u*1.387,F+.791,z,.073,1.583,.088,steel);
     box(46,F+.819,z,5.598,.075,.123,ice);
   }
 }
 for(const x of [38.14,53.84]){
   if(x>46)box(x-.036,U+.524,-30.94,.116,1.043,15.79,0x334f79);
   else for(const [n,s] of [[-39,-35.4],[-32.4,-27.4],[-24.7,-23]]){
     box(x,U+2.105,(n+s)/2,.117,4.224,s-n,tile(0xa7b8c9,2,2,4.88));
     box(x+.062,U+.519,(n+s)/2,.094,1.05,s-n,0x334f79);
   }
 }
 for(let i=0;i<5;i++){
   const x=39.76+i*3.083;
   box(x,top-.114,-31,.249,.23,15.79,iron);
   box(x,top-.684,-31,.096,.127,15.79,steel);
   for(let j=0;j<16;j++)beam([x,top-(j%2?.66:.197),-38.855+j*.98],[x,top-(j%2?.197:.66),-37.875+j*.98],.047,steel);
   for(const z of [-34.98,-27.32])fixture(x,top-.735,z,3.98,half);
 }
 for(const x of [39.659,52.48]){
   for(const z of [-34.4,-30.7,-26.91])fixture(x,U-.253,z,1.82,half);
   patch(x,B,-30.92,4.77,10.48,pool);
 }
 for(const x of [41.26,46.12,50.57])fixture(x,U-.251,-37.28,x===50.57?.661:2.165);
 for(const x of [42.112,49.89]){
   patch(x,F,-20.93,3.977,3.867,redSpill);
   box(x,F+2.87,-21.796,2.07,.151,.624,iron);
   box(x,F+2.78,-21.787,1.732,.043,.142,red);
   for(const k of both){
     const side=x+k*1.065;
     box(side,U+2.013,-22.25,.096,4.033,1.566,steel);
     box(side,F+1.035,-23.044,.087,2.248,.072,frame);
     box(side,F+.951,-23.085,.051,1.853,.033,red);
     sign(side-k*.055,F+.98,-22.269,1.49,2.06,redSpill,-k*half);
   }
 }
 // Ascender, console and two safe thresholds. The thin cable goes all
 // the way up to a steel brace and anchors in a recessed yellow shoe.
 const {x:rx,z:rz}=plan.rope;
 for(const [w,h,m] of [[1.73,.031,frame],[1.61,.048,gold],[1.289,.061,iron]]){
   box(rx,B+h/2,rz,w,h,w,m);
 }
 for(const j of [-1,0,1])for(const q of both)box(rx+.23*j,B+.068,rz+q*.147,.091,.012,.389,amber,-q*.71);
 cyl(rx,(B+top)/2-.385,rz,.031,top-B-.78,0x9a9ea7,8);
 for(const h of [B+.15,B+.34,B+1.11,U+.22,U+1.04,top-1.48])cyl(rx,h,rz,.054,.174,steel,8);
 beam([rx-1.65,top-.55,rz],[rx+1.65,top-.55,rz],.203,steel);
 box(rx,top-.815,rz,.572,.592,.608,rim);cyl(rx,top-1.159,rz,.174,.172,gold,10);
 for(const q of both){
   rod([rx+q*.971,U+.016,rz+q*.682],[rx+q*1.184,U+.894,rz+q*.743],.034,gold);
   box(50.71,U+.012,rz+q*.759,.614,.023,.096,gold);
   box(49.05,U+.012,rz+q*.759,.5,.023,.096,gold);
 }
 for(const side of both){
   const lip=rx+side*.752;
   box(lip,U+.013,rz,.354,.019,1.39,gold);
   for(let j=-2;j<=2;j++)box(lip,U+.024,rz+.264*j,.345,.012,.106,frame,.43*side);
 }
 signpost(rx-.32,B+2.513,-38.58,2.08,'滑索   ↑   2F','H1   /   ASCENDER',0,'#ffc34d');
 signpost(52.27,U+2.324,-38.595,2.297,'蓝室   /   环廊','H1   /   UPPER DECK',0,'#74d2ff');
 signpost(rx-.32,U+2.05,-38.58,2.08,'滑索   ↓   1F','H1   /   DESCEND',0,'#ffc34d');
 patch(rx,B+.067,rz,3.74,3.56,pool);
 // Recessed terminals and a low gantry on the north lip of the ring.
 for(const q of both){
   const x=rx+q*.758;
   box(x,U-.55,rz,.116,1.064,.168,steel);
   beam([x,U-.352,rz+.21],[x,U-1.07,rz-.984],.126,steel);
 }
 // Break the long upper walk into a pale aisle, an outer kick panel
 // and the narrow unpainted clearance strip at the rail.
 for(const side of both){
   const x=46+side*5.37;
   box(x,U+.008,-30.845,.058,.012,8.49,0xd1d5e1);
   for(const z of [-34.409,-32.931,-31.451,-29.97,-28.49,-27.011]){
     box(x+side*.124,U+.009,z,.145,.014,.029,0x90a8c3);
   }
 }
 for(const x of [42.12,49.89]){
   const z=-23.344;
   box(x,F+2.545,z,2.323,.481,.269,iron);
   box(x,F+2.352,z-.137,2.22,.091,.041,red);
   for(const k of both){
     const s=x+k*1.164;
     box(s,F+1.112,-23.213,.167,2.967,.145,0x772639);
     box(s,F+1.052,-23.298,.033,2.526,.032,red);
     sign(s,F+1.529,-23.327,1.755,2.751,redSpill,pi);
   }
   sign(x,F+2.015,-23.518,3.019,1.82,redSpill,pi);
 }
 // Split signs stay on their own side of each doorway.
 for(const y of [B,U])for(const z of [-33.9,-26.05]){
   const low=y===B;
   layer('chamber');
   box(38.159,y+3.348,z,.103,.941,z< -30?3:2.692,low?navy:0x218052);
   plate(38.29,y+3.187,z,2.29,z< -30?'前厅   /   楼梯':low?'黑室   /   后门':'数据中心','H1    /    EXIT',half,'#96ded6');
   for(const k of both)box(38.201,y+1.394,z+k*(z< -30?1.47:1.325),.16,2.784,.103,frame);
   layer('blue');
   plate(37.827,y+3.164,z,2.19,low?'蓝室   /   滑索':'蓝室   /   环廊','H1    /    COMPACT RANGE',-half,'#80defc');
   box(37.83,y+1.358,z+1.654,.09,.307,.166,frame);
   box(37.77,y+1.405,z+1.654,.044,.061,.126,acid);
   patch(37.28,y+.017,z,3.23,3.496,low&&z> -30?redSpill:pool);
 }

 // Furnishings are positioned from their own collision records.
 function chair(x,y,z,a,color=iron){
   const s=sin(a),c=cos(a);
   box(x,y+.446,z,.568,.13,.487,color,a);
   box(x-.212*s,y+.714,z-.212*c,.571,.535,.082,color,a,0,-.081);
   box(x,y+.222,z,.069,.403,.067,steel);
   for(const j of both)box(x,y+.067,z,.58,.051,.064,frame,a+j*.756);
 }
 function meeting(x,y,z,w,d){
   box(x,y+.389,z,w-.99,.736,.665,frame);
   box(x,y+.785,z,w-.165,.115,1.083,wood);
   box(x,y+.759,z,w-.19,.041,1.118,brass);
   box(x,y+.851,z,w-.41,.022,.126,steel);
   for(let i=-2;i<=2;i++){
     for(const k of both)chair(x+i*.881,y,z+k*.785,k>0?pi:0,0x2a363d);
     if(i!==0)box(x+i*.891,y+.866,z-.24,.296,.015,.187,i===1?navy:light,.13*i);
   }
   for(const q of both)box(x+q*1.29,y+.876,z,.34,.029,.091,frame);
   patch(x,y,z,w+1.612,d+1.418);
 }
 function cases(x,y,z,w,h,d){
   stackCells(x,z,w,d,h,(px,pz,width,depth,rise,count,i,j)=>{
     for(let l=0;l<count;l++){
       const m=y===U&&z< -34?0xbdc5ca:tones[(i*2+j+l)%4];
       cabinet(px,y+rise*l,pz,width-.022,rise-.012,depth-.026,m);
       if(y===U||x<37){
         for(const k of both)box(px+k*(width*.5-.124),y+rise*(l+.5),pz,.062,rise-.015,depth+.027,steel);
       }
     }
   });
   patch(x,y,z,w+1.29,d+1.22);
 }
 function consoleDesk(x,y,z,w,d,a,kind){
   const wall=kind==='bank',bench=kind==='bench',deskHeight=bench?.81:.77,f=a? -1:1;
   const open=wall&&f===1;
   box(x,y+deskHeight-.046,z,w,.094,d,wall?open?0xbba384:0x919a93:light);
   box(x,y+.49,z-f*d*.346,w-.021,.454,.123,wall?0x223b37:steel);
   const count=wall?7:bench?3:4;
   for(let i=0;i<=count;i++){
     const px=x+(i/count-.5)*(w-.125);
     box(px,y+deskHeight*.5,z,.097,deskHeight,d*.86,steel);
     if(i===count)continue;
     const u=px+(w-.125)/(2*count);
     if(wall){
       if(!open||i===1||i===4)chair(u+(i%2?.106:-.117),y,z+f*.174,a+pi+i*.035,0x1c2a2d);
       if(open){
         if(i===1||i===6){
           box(u,y+deskHeight+.024,z+.032,.493,.036,.354,frame);
           box(u,y+deskHeight+.178,z-.169,.487,.322,.021,iron,0,0,-.174);
           sign(u,y+deskHeight+.179,z-.118,.423,.253,scan);
         }else if(i===4)box(u,y+deskHeight+.019,z-.113,.46,.029,.295,light,.247);
       }else if(i!==2&&i!==5)display(u,y+deskHeight,z-f*.248,a,.693,i%3?screen:scan);
     }else if(kind!=='island'||i%2===0)display(u,y+deskHeight,z-f*.058,a,bench?.74:.681,i%2?scan:screen);
     else box(u,y+deskHeight+.015,z,.31,.023,.217,light,.14);
   }
   if(bench){
     cabinet(x-1.563,y,z,.71,.721,d-.029,silver);
     cabinet(x+1.452,y,z,.954,.718,d-.032,cloud);
   }
   patch(x,y,z,w+1.43,d+1.267);
 }
 function shelf(x,y,z,w,d){
   for(const q of both)for(let i=-2;i<=2;i++){
     box(x+q*(w/2-.041),y+1.25,z+i*(d-.05)/4,.075,2.5,.092,i%2?iron:0x822323);
   }
   for(let i=0;i<4;i++){
     box(x,y+.108+i*.717,z,w,.074,d,steel);
     box(x+w/2,y+.106+i*.717,z,.028,.09,d,0x9e312c);
     if(i===3)break;
     for(let j=0;j<8;j++){
       const h=.31+((i*7+j*5)%6)*.052;
       if((j*2+i)%7===0)continue;
       box(x+.041,y+.157+i*.717+h/2,z+(j-3.5)*.711,1.109,h,.619,(i+j)%3?0xa38c6c:0x636974);
       box(x+.604,y+.157+i*.717+h/2,z+(j-3.5)*.711,.02,h*.27,.257,light);
     }
   }
   patch(x,y,z,2.86,6.26);
 }
 function server(x,y,z,w,d){
   box(x,y+1.267,z,w,2.534,d,0x131621);
   for(const k of both){
     box(x+k*(w*.5-.052),y+1.214,z-d/2,.083,2.404,.07,steel);
     box(x+k*(w*.5-.096),y+1.244,z-d/2-.021,.021,2.19,.058,red);
   }
   for(let i=0;i<13;i++){
     const h=y+.195+i*.166;
     box(x,h,z-d/2,w-.24,.144,.043,0x232735);
     box(x-.267,h,z-d/2-.026,.13,.026,.014,i%3===0?blue:red);
     box(x+.161,h,z-d/2-.026,.335,.039,.015,ink);
   }
   box(x,y+2.36,z-d/2-.087,w-.24,.03,.041,blue);
 }
 const juice=stamp((c,w,h)=>{
   const sun=c.createLinearGradient(0,0,w,h);
   sun.addColorStop(0,'#fffac8');sun.addColorStop(.55,'#ffcb1e');sun.addColorStop(1,'#ea6417');
   c.fillStyle=sun;c.fillRect(0,0,w,h);
   for(const r of [74,84,106,133]){
     c.beginPath();c.arc(w*.46,h*.44,r,0,tau);
     c.lineWidth=4;c.strokeStyle='#fff5a2';c.stroke();
   }
   c.save();c.translate(124,234);c.rotate(.27);
   c.fillStyle='#ec6b17';c.fillRect(-46,-95,92,190);
   for(const f of both){c.fillStyle='#fff3c6';c.fillRect(-43,89*f,86,6)}
   c.rotate(-half);c.fillStyle='#fffed3';c.font='900 italic 55px Arial';c.textAlign='center';c.fillText('SOL',0,14);
   c.restore();c.fillStyle='#381f14';c.font='bold 23px Arial';c.fillText('CITRUS    /    01',36,398);
   c.fillRect(37,414,169,3);
 },256,448);
 for(const b of plan.art){
   const {style:s,base:y,x,z,w,d,h}=b;
   if(b.group!=='blue'||!s.startsWith('h1')||s==='h1post')continue;
   layer(x>38&&z> -39&&z< -23?'chamber':'blue');
   switch(s){
     case 'h1seat':
       for(const q of [-1,0,1]){
         const v=z+q*.794;
         box(x+.026,y+.428,v,.678,.072,.74,0x2b465e);
         box(x-.306,y+.695,v,.084,.592,.734,0x294157,0,.144);
         box(x-.26,y+.952,v,.047,.028,.614,steel);
         for(const k of both){
           box(x-.137,y+.225,v+k*.286,.08,.431,.076,iron);
           box(x-.062,y+.058,v+k*.286,.542,.075,.071,silver);
         }
       }
       patch(x,y,z,w+.842,d+.627);break;
     case 'h1spool':
       // Two spools on raised steel cradles flank the outside landing.
       for(const f of both){
         const v=z+f*.684;
         box(x,y+.139,v,w,.275,1.305,steel);
         rod([x-.556,y+.897,v],[x+.558,y+.897,v],.442,iron);
         for(const k of both){
           const u=x+k*.486;
           rod([u,y+.897,v],[u+k*.088,y+.897,v],.643,silver);
           rod([u+k*.092,y+.897,v],[u+k*.118,y+.897,v],.559,cloud);
           rod([u+k*.112,y+.897,v],[u+k*.187,y+.897,v],.251,brass);
           rod([u+k*.183,y+.897,v],[u+k*.213,y+.897,v],.124,dark);
           for(const j of both){
             beam([u-.12*k,y+.21,v+.541*j],[u-.12*k,y+.705,v+.263*j],.119,frame);
             box(u,y+.185,v+j*.53,.216,.081,.15,orangeFloor);
           }
         }
         for(let j=0;j<14;j++){
           const u=x-.464+j*.065;
           rod([u,y+.897,v],[u+.047,y+.897,v],.475,j%2?0x3f576c:0x2c475c);
         }
       }
       patch(x,y,z,w+2,d+1.573);break;
     case 'h1dispenser':{
       const face=x-w/2;
       box(x,y+1.11,z,w,2.223,d,frame);
       box(face-.019,y+1.423,z,.048,1.462,1.154,iron);
       sign(face-.048,y+1.44,z-.047,.916,1.409,juice,-half);
       box(face-.027,y+.409,z,.083,.379,.803,dark);
       box(face-.071,y+.513,z,.035,.043,.632,amber);
       box(face-.061,y+1.213,z+.502,.028,.031,.102,acid);
       patch(face-.45,y,z,3.423,3.51,egress);
       break;
     }
     case 'h1bank':consoleDesk(x,y,z,w,d,z> -15?pi:0,'bank');break;
     case 'h1bench':consoleDesk(x,y,z,w,d,pi,'bench');break;
     case 'h1panel':consoleDesk(x,y,z,w,d,0,'panel');break;
     case 'h1console':consoleDesk(x,y,z,w,d,0,'island');break;
     case 'h1meet':meeting(x,y,z,w,d);break;
     case 'h1cases':cases(x,y,z,w,h-y,d);break;
     case 'h1rack':server(x,y,z,w,d);break;
     case 'h1server':consoleDesk(x,y,z,w,d,pi,'desk');break;
     case 'h1shelving':shelf(x,y,z,w,d);break;
     case 'h1reception':
       box(x,y+.59,z,w-.059,.962,d-.057,0x253b44);
       box(x,y+.116,z,w,.17,d,frame);
       box(x,y+1.093,z,w,.083,d,light);box(x+.54,y+1.044,z,.025,.026,d-.193,white);
       for(const k of both){
         display(x-.196,y+1.131,z+k*1.03,-half,.661,k>0?scan:screen);
         cyl(x+.296,y+1.242,z+k*1.982,.132,.219,silver,10);
         G.bush(x+.296,y+1.342,z+k*1.982,.346);
       }
       patch(x,y,z,w+1.73,d+1.53);
       break;
   }
 }
 layer('blue');
 // Arrivals, west stair and office corridors.
 const mural=stamp((c,w,h)=>{
   c.fillStyle='#092531';c.fillRect(0,0,w,h);
   for(let i=-1;i<14;i++)for(let j=0;j<5;j++){
     const u=i*84,v=j*84;c.fillStyle=['#0f4655','#103849','#124354','#0c2d3f'][(i+3*j+4)%4];
     c.beginPath();c.moveTo(u,v);c.lineTo(u+84,v);c.lineTo(u+84,v+84);c.fill();
   }
   c.fillStyle='#d5f6ff';c.font='bold 119px Arial';c.fillText('H1',77,231);
   c.fillRect(271,137,4,108);c.font='bold 63px Arial';c.fillText('COMPACT RANGE',315,201);
   c.fillStyle='#89e8f7';c.font='23px monospace';c.fillText('RADIO   /   TEST   SYSTEMS',318,246);
 },1024,384);
 sign(46,B+2.206,-44.761,9.714,3.159,mural);

 for(const q of both){
   box(46+q*4.904,B+1.99,-44.74,.07,3.574,.114,blue);
   for(let j=0;j<4;j++)box(46+q*(5.022+j*.127),B+1.99,-44.788,.062,3.55,.156,steel);
 }
 patch(46,B,-42.929,8.762,4.996,cool);
 // Entry door hardware and the full-height dark-blue reception wall.
 for(const k of both){
   const x=37.3+k*2.031;
   box(x,B+1.556,-44.836,.153,3.112,.217,iron);
   box(x-k*.064,B+1.557,-44.711,.037,3.012,.043,cloud);
   box(x,B+1.527,-44.798,.164,2.904,.163,frame);
 }
 plate(37.3,B+3.534,-44.841,2.944,'北广场   /   浮力','H2     /     NORTH PLAZA');
 for(const z of [-41.003,-39.087,-37.15]){
   box(30.136,B+1.798,z,.086,3.556,1.91,0x244852);
   box(30.186,B+3.35,z,.066,.169,1.911,0x0e2e3e);
   box(30.245,B+3.286,z,.076,.052,1.25,white);
 }
 sign(30.221,B+1.943,-39.071,2.923,1.305,locator,half);
 box(30.197,B+.085,-39,.151,.16,5.93,frame);
 for(const z of [-41.92,-36.1])box(30.201,B+2.062,z,.116,4.123,.15,iron);
 for(const x of [30.148,34.29])box(x,U-.073,-39,.151,.275,6.02,steel);
 box(32.18,U-.074,-41.879,4.314,.241,.174,frame);
 for(let j=0;j<4;j++){
   const x=30.641+j*.968;
   box(x,U+.507,-42,.906,.933,.055,glass);
 }
 for(let j=0;j<5;j++)box(34.344,U+.522,-41.357+j*1.152,.047,.948,1.112,glass);
 for(const y of [B,U]){
   for(const x of [28.4,33.82,39.45,44.3,49.91])fixture(x,y+3.721,-43.391);
   for(const z of [-38.897,-34.079,-30.769,-26.384]){
     fixture(36.04,y+3.758,z,2.115,half);
     patch(36.04,y+.01,z,4.82,5.173,pool);
   }
   for(const x of [26.67,31.43])fixture(x,y+3.77,-32.197,2.47);
   const north=y===B;
   signpost(north?28.55:25.5,y+3.193,-42.243,2.39,north?'二楼   ↑':'一楼   ↓','H1   /   STAIR',pi,'#83ddff');
   plate(35.925,y+3.184,-36.144,2.681,north?'蓝室   /   黑室':'蓝室   /   数据中心',north?'01   /   REAR EXIT':'02   /   DATA CENTER',pi,'#88e8c6');
   plate(35.925,y+3.184,-35.867,2.62,north?'接待厅   /   正门':'前厅   /   楼梯','H1    /    STAIRS',0,'#9eedce');
   plate(34.135,y+3.213,-30.243,2.19,north?'机房   /   仓库':'会议室   /   办公区','H1   /   WEST',half,'#96ded6');
   // A single orange turn through the white-and-green transfer lobby.
   const y0=y+.009;
   box(35.954,y0,north?-29.653:-30.077,1.804,.016,north?13.273:10.534,orangeFloor);
   box(37.431,y0,-33.922,1.125,.016,1.82,orangeFloor);
   box(32.34,y0,-30.294,5.422,.016,1.671,orangeFloor);
   box(29.611,y0,-29.549,1.591,.016,3.103,orangeFloor);
   for(const q of both)for(const z of [-34.331,-25.89])box(35.956+q*.209,y+.028,z,.537,.016,.086,0xffefd4,q*.574);
   patch(36.34,y+.02,-29.7,4.662,3.857,egress);
   for(const z of [-30.36,-32.27])box(24.139,y+1.42,z,.092,.91,.352,silver);
 }
 fixture(27,U+2.335,-37.221,4.489);
 box(26.999,U+.91,-36.152,5.891,.059,.048,steel);
 for(let j=0;j<5;j++){
   box(25.007+j*.998,B+3.767,-36.146,.042,6.663,.044,0x314f59);
 }
 plate(26.986,U+.328,-36.176,3.314,'01     /     02','WEST    /    STAIR',pi,'#a9dded');
 flushDoor(24.149,B,-43.055,half,1.218,2.628,false);
 flushDoor(39.229,U,-39.15,pi,1.111,2.536,false);
 for(const [l,r] of [[30.18,34.32],[37.54,37.97]]){
   box((l+r)/2,B+1.895,-36.136,r-l,3.797,.082,0x193442);
   box((l+r)/2,B+3.289,-36.187,r-l,.348,.038,0x0c2231);
 }
 for(const x of [34.261,37.596]){
   box(x,B+1.526,-36.174,.137,3.052,.142,0x132737);
   box(x,B+.515,-36.25,.053,.677,.027,0xf0b736);
 }
 for(const [x,w] of [[29.624,1.821],[36.523,1.657],[38.672,.322]]){
   box(x,B+.012,-42.613,w,.012,.074,0x7d8d8f);
 }
 for(const x of [38.161,39.773])box(x,B+1.741,-39.161,.11,3.485,.102,iron);
 for(let i=0;i<7;i++)box(38.972,B+.221+i*.492,-39.131,1.649,.445,.064,0x233c4a);
 // Red machine room, clean store and two glazed briefing rooms.
 for(const x of [25.621,28.96,32.199]){
   box(x,B+3.628,-25.603,2.44,.171,.48,iron);
   box(x,B+3.511,-25.603,2.297,.074,.18,red);
   patch(x,B,-26.417,5.762,4.782,redSpill);
 }
 for(const z of [-27.258,-25.939,-24.632]){
   box(24.137,B+1.998,z,.066,1.345,1.278,frame);sign(24.177,B+1.99,z,1.174,1.247,screen,half);
 }
 for(const [x,w] of [[26.433,4.652],[32.575,2.666]]){
   box(x,B+2.927,-28.129,w,.089,.06,frame);
   box(x,B+2.868,-28.165,w,.046,.044,red);
 }
 for(const z of [-27.741,-23.258])box(33.808,B+1.933,z,.061,3.746,.068,red);
 for(const [x,l,k] of [[29.949,-23.141,.89],[46.13,-39.16,1]]){
   for(const q of both){
     box(x+q*1.868*k,U+1.887,l,3.713*k,1.871,.089,frame);
     sign(x+q*1.868*k,U+1.887,l-.052,3.571*k,1.761,planet,pi);
     patch(x+q*1.559*k,U,l-1.407,4.762*k,4.616,cool);
   }
   for(let i=-9;i<=9;i++)box(x+i*.428*k,U+3.67,l-2.183,.171,.314,4.181,0x232d37);
   for(const u of both)box(x+u*3.317*k,U+3.427,l-2.156,.079,.069,3.531,white);
 }
 // Frosted leaves parked against their frames leave a continuous 1.87 m
 // threshold. The service court has its own backdrop beyond the low walls.
 signpost(25.454,U+3.149,-23.206,1.819,'露台   /   02','H1    /    TERRACE',pi,'#aadada');
 for(const q of both){
   box(25.447+q*1.137,U+1.354,-23.171,.38,2.668,.079,0x876e78);
   box(25.447+q*.98,U+1.357,-23.221,.057,2.744,.065,frame);
   box(25.447+q*1.056,U+1.309,-23.231,.051,.448,.067,iron);
 }
 box(25.475,U+.015,-23.739,1.79,.018,1.49,orangeFloor);
 for(const [x,z,w,d] of [[24,-20.561,.266,5.09],[26.91,-18.12,6.02,.26]]){
   box(x,U+.969,z,w,.187,d,steel);
   box(x,U+1.074,z,w+.019,.044,d+.014,brass);
   box(x,U+.33,z,w-.025,.668,d-.025,0x435568);
 }
 for(const x of [24.02,26.734,29.754])box(x,U+.513,-18.12,.131,1.052,.284,steel);
 const wellLight=new T.MeshBasicMaterial({color:0xdceff6});
 box(23.04,8.29,-17.64,14.039,.15,11.47,wellLight);
 box(17.176,.36,-17.638,.39,16.11,11.486,tile(0xb5c5cc,5,4));
 box(23.324,.89,-12.443,13.23,14.51,.416,tile(0x9ba5aa,5,5));
 box(29.821,.79,-15.231,.163,15.14,6.65,steel);
 box(20.65,-.167,-23.061,7.038,16.975,.214,0x859597);
 box(23.31,-5.38,-17.316,13,.227,11.403,0x455568);
 for(const x of [17.875,21.579,25.126,28.939]){
   box(x,.4,-12.711,.34,14.109,.24,steel);
   for(const y of [-1.38,2.402,6.27])box(x+1.527,y,-12.73,2.89,.141,.129,0x546572);
 }
 box(23.369,1.066,-12.927,9.709,2.285,.287,frame);
 sign(23.369,1.066,-13.083,9.527,2.099,planet,pi);
 for(let i=0;i<4;i++){
   const z=-21.833+i*2.611;
   box(17.485,.67,z,.416,13.426,.212,iron);
   box(17.751,1.584,z,.163,5.37,.268,steel);
   for(let j=0;j<6;j++)box(17.48,-.6+j*.4,z+1.186,.144,.268,1.917,0x536374);
 }
 for(const x of [19.714,23.485,27.054]){
   box(x,-2.908,-15.176,3.56,4.441,3.026,0x95a5b1);
   for(const y of [-1.214,-2.791,-4.12]){
     box(x,y,-16.713,3.552,.101,.095,steel);
     for(const q of both)box(x+q*1.584,y+.176,-16.706,.187,.154,.081,brass);
   }
 }
 patch(25.865,U,-21.616,3.272,3.122,fill);
 patch(25.526,U,-23.485,3.773,2.74,egress);
 for(let j=0;j<3;j++)sign(25.963+j*1.486,U+2.045,-35.848,1.35,.883,j===1?scan:screen);
 flushDoor(26.815,B,-35.833,0,2.677);
 flushDoor(53.825,U,-42.021,-half,2.147);
 // The recessed case faces the junction, perpendicular to the dispenser.
 sign(37.462,U+1.277,-30.809,.686,1.361,juice,pi);
 box(37.462,U+.421,-30.817,.556,.256,.035,dark);
 box(37.462,U+.524,-30.844,.497,.023,.027,amber);
 patch(37.11,U+.016,-31.318,3.113,3.422,egress);
 // A green top rail continues around the offset above the glass office wall.
 for(const y of [B,U]){
   for(const [x,n,s] of [[34,-35.93,-31.487],[38,-32.4,-27.4],[34,-28.99,y===U?-28:-24.82]]){
     const k=x<36?1:-1;
     box(x+k*.119,y+3.517,(n+s)/2,.047,.377,s-n,0x267343);
     box(x+k*.128,y+3.338,(n+s)/2,.051,.038,s-n,0x6e9f88);
   }
   for(let j=0;j<6;j++)box(35.958,y+.024,-35.547+j*.067,2.793,.014,.024,steel);
 }
 for(let j=0;j<3;j++){
   const z=-27.55+j*1.866;
   sign(33.937,B+2.126,z,1.655,.952,j===1?telemetry:screen,half);
 }
 sign(34.078,B+1.991,-26.024,5.577,3.93,redSpill,half);
 patch(34.873,B+.023,-26.792,3.6,4.277,redSpill);
 layer('back');
 signpost(36,B+3.254,-23.181,2.637,'黑室    ↑','TO  DARK LAB    /    CARGO',pi);
 signpost(36,B+3.254,-22.821,2.637,'蓝室    ↑','H1    /    COMPACT RANGE',0);

 layer('blue');
 // Upper suite. Both short runs meet the viewing table. A through-door
 // at each end keeps the banks reachable from the ring or the west stairs.
 for(const [z,a] of [[-17.845,0],[-12.726,pi]]){
   const left=38.115,right=a===0?50.34:53.872;
   box((left+right)/2,F+1.723,z,right-left,3.379,.109,a===0?0x3f771f:0x236334);
   box((left+right)/2,F+3.132,z,right-left,.603,.131,tile(0xa9bab9,1,1,4.3));
   for(let j=-3;j<=3;j++){
     const x=45.18+j*1.446;
     box(x,F+2.203,z+cos(a)*.131,1.438,1.158,.142,ink);
     sign(x,F+2.203,z+cos(a)*.211,1.401,1.096,(j+3)%3===1?screen:telemetry,a);
     box(x+.637,F+1.826,z+cos(a)*.222,.079,.021,.021,blue);
   }
   patch(45.18,F,z+.86*cos(a),11.8,2.57,cool);
 }
 box(45.687,F+.003,-15.269,8.973,.006,3.849,0x22313b);
 box(53.796,F+1.257,-15.317,.143,1.421,3.166,0x9aa6a6);
 box(53.72,F+1.263,-15.317,.021,1.343,3.096,0xc8d4cd);
 box(53.637,F+.553,-15.317,.162,.048,3.192,iron);
 for(let j=0;j<4;j++){
   const x=39.864+j*4.008;
   box(x,top-.086,-15.281,.121,.171,5.23,frame);
   fixture(x+.46,top-.214,-15.281,2.424,half);
   fixture(x+.337,top-.191,-19.759,2.249);
 }
 for(const q of both){
   const x=46+q*2.181;
   sign(x,F+2.209,-18.143,3.928,1.416,q>0?planet:screen,pi);
 }
 for(const z of [-19.753,-15.367]){
   fixture(35.633,top-.239,z,2.714);
   patch(35.77,F,z,4.861,4.78,pool);
   plate(37.839,F+3.145,z,1.94,z< -18?'观察台':'数据中心',z< -18?'H1    /    CONTROL':'H1    /    DATA',-half,'#80e6bf');
   box(37.865,F+1.247,z+1.449,.112,.237,.147,iron);
   box(37.787,F+1.305,z+1.449,.035,.022,.098,acid);
 }
 box(35.693,F+.008,-18.29,1.821,.016,6.82,orangeFloor);
 box(37.301,F+.008,-15.421,1.391,.016,1.814,orangeFloor);
 for(const q of both)box(35.693+q*.199,F+.023,-20.35,.538,.012,.097,ice,-q*.697);
 flushDoor(35.956,F,-12.722,pi,2.101);
 // Recessed header covers the joint between the north roof and the upper stairwell.
 box(35.75,U+3.968,-23.012,4.473,.147,.326,frame);
 box(35.874,F+2.826,-22.898,2.925,.691,.067,frame);
 plate(35.874,F+2.826,-22.852,2.843,'前厅   /   一楼楼梯','H1   /   RECEPTION',0,'#92e8bf');
 layer('dock');
 // The loading bay's low white electric tug fits the same envelope as its
 // floor-plan marker. The mast rises behind the driver and stays below 1.83 m.
 function cargoTug(x,y,z){
   const paint=0xb8bfbb,tyre=0x141d25;
   patch(x,y,z,3.241,3.579);
   box(x,y+.247,z,1.653,.291,1.818,tyre);
   box(x,y+.515,z,1.783,.414,1.935,paint);
   box(x,y+.682,z-.316,1.671,.233,1.249,0x525d62);
   box(x,y+.763,z-.68,1.736,.168,.529,paint);
   box(x,y+.46,z-.969,1.585,.163,.042,ink);
   box(x,y+.36,z-.989,.631,.117,.024,silver);
   for(const k of both){
     box(x+k*.557,y+.681,z-.978,.263,.121,.028,white);
     box(x+k*.76,y+.653,z-.981,.099,.102,.031,amber);
     box(x+k*.82,y+.884,z+.391,.127,.421,1.03,paint);
     box(x+k*.82,y+1.075,z+.391,.129,.057,1.03,steel);
     box(x+k*.688,y+1.269,z+.836,.121,1.047,.145,steel);
     box(x+k*.688,y+1.433,z+.748,.06,.744,.057,silver);
     for(const j of both){
       const t=z+j*.632;
       rod([x+k*.723,y+.279,t],[x+k*.906,y+.279,t],.273,tyre);
       rod([x+k*.907,y+.279,t],[x+k*.922,y+.279,t],.148,steel);
       box(x+k*.887,y+.655,t,.042,.128,.317,0x899494);
       box(x+k*.892,y+.53,z+j*.123,.039,.287,.122,0xdd8626,0,0,.528);
     }
   }
   chair(x,y+.323,z+.354,pi,ink);
   box(x,y+1.755,z+.836,1.485,.119,.151,silver);
   box(x,y+1.746,z+.75,.479,.048,.059,amber);
   rod([x,y+.61,z-.628],[x,y+1.016,z-.257],.047,steel);
   mesh(new T.TorusGeometry(.203,.022,5,12),ink,x,y+1.016,z-.254,0,0,.877);
   for(const h of [1.174,1.484])box(x,y+h,z+.835,1.349,.053,.086,frame);
 }
 layer('dock');
 for(const b of plan.art)if(b.group==='dock'){
   if(b.style==='h1tug')cargoTug(b.x,b.base,b.z);
   if(b.style==='h1cargo'){
     dockCells(b.x,b.z,(x,z,high)=>{
       for(let i=0;i<high;i++){
         const v=B+i*1.096;
         cabinet(x,v,z,1.286,1.085,1.322,0x8f8069);
         for(const q of both){
           box(x+q*.383,v+.547,z,.041,1.09,1.357,0x393f3e);
           box(x+q*.652,v+.73,z,.014,.19,.318,0xe4e7dd);
           box(x+q*.653,v+.681,z+.427,.016,.086,.152,0x9e3319);
         }
       }
       patch(x,B,z,2.57,2.56);
     });
   }
 }
 // The front of the loading bay fits below the higher rear offices.
 fixture(36,U-.287,-22.144,2.38);
 for(const x of [32,39.5,46])box(x,U-.34,-22.255,.165,.194,1.456,frame);
 for(const x of [40.298,42.387]){
   const k=x<41.34?-1:1;
   box(x+k*.615,H+1.291,-12.158,1.177,2.578,.09,0xa76a24);
   box(x+k*.056,H+1.291,-12.241,.078,2.592,.093,steel);
   box(x+k*.183,H+1.172,-12.237,.051,.861,.096,brass);
   for(const h of [.286,2.377])box(x+k*.611,H+h,-12.221,1.091,.077,.051,0xc6a169);
 }
 box(43.822,H+1.413,-12.164,.212,.379,.156,frame);
 box(43.822,H+1.524,-12.252,.149,.047,.029,acid);
 for(const q of both)for(let j=0;j<9;j++){
   const z=-18.81+j*.335;
   box(41.38+1.723*q,B+(z+19)*.4+.035,z,.204,.016,.258,0x27313a,0,0,-.381);
   box(41.38+1.723*q,B+(z+19)*.4+.047,z,.176,.019,.117,gold,0,0,-.381);
 }
 // Set the bay doors into a grey wall and paint the fire cabinet at the return.
 flushDoor(33.683,B,-16.176,pi,2.54,2.659,false);
 for(const q of both){
   box(31.287+q*.504,B+.859,-16.27,.98,1.66,.379,0x812029);
   box(31.287+q*.094,B+.831,-16.475,.047,.341,.053,steel);
   box(31.287+q*.747,B+1.385,-16.471,.15,.061,.043,white);
   for(let i=0;i<3;i++)box(31.287+q*.521,B+.211+i*.076,-16.474,.563,.035,.046,0x45161f);
 }
 for(const x of [47.891]){
   box(x,B+2.224,-16.181,1.626,4.468,.221,0x5e6970);
   box(x,B+1.49,-16.334,1.701,2.871,.256,x>45?0xac3234:0x737e86);
   for(const q of both){
     box(x+q*.84,B+1.519,-16.48,.041,2.995,.072,frame);
     box(x+q*.124,B+1.331,-16.511,.077,.312,.093,steel);
   }
   box(x,B+3.114,-16.336,1.686,.196,.167,iron);
   box(x,B+3.064,-16.432,1.387,.04,.022,white);
 }
 for(const x of [35.248,45.798]){
   for(const j of [-1,0,1])box(x+j*.653,B+3.93,-16.186,.548,.152,.036,iron);
 }
 for(const q of both){
   box(41.38+q*1.954,H+.074,-15.942,.093,.17,.312,gold);
   box(41.38+q*1.956,H+1.364,-15.907,.132,2.718,.089,iron);
   box(41.38+q*1.951,H+1.51,-15.959,.046,2.322,.029,amber);
 }
 box(41.38,H+2.735,-16.019,4.003,.183,.21,frame);
 for(const x of [39.19,43.57])box(x,B+1.966,-16.108,.217,3.935,.151,steel);
 box(41.38,H+2.661,-16.143,3.422,.044,.102,white);
 patch(41.38,H,-14.096,5.923,4.295,egress);
}
