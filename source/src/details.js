'use strict';
// Details are stored with the hall they belong to. No per-frame object
// creation or continuous scene rebuilds when crossing a doorway.
function detailLaboratories(K,G,plan,A){
 const {T,layer,box,rod,mesh,beam,sign,stamp,mat}=K;
 const {patch,pool,shade,hot,frame,steel,silver,ice,iron,navy,gold,white,blue,acid,red,amber,screen,
   plate,signpost,fixture,cyl,hazard,drinks,glass,etched,fade}=A;
 const C=-7.34,V=C+4,B=-5.4,U=B+4,pi=Math.PI,half=pi/2,both=[-1,1];
 const cerulean=0x0e96b6,teal=0x145e79,steelblue=0x4f6e87,dark=0x14212c,chalk=0xe1e7e8;
 const redSpill=fade('#ff1112bf','#f2162960'),cool=fade('#87faff7f','#39c4ff31');
 const orangeFloor=mat(0xdc791b,{emissive:0x391800});
 const statusFace=stamp((c,w,h)=>{
   c.fillStyle='#071914';c.fillRect(0,0,w,h);
   c.fillStyle='#c4f46b';c.font='700 13px monospace';c.fillText('H3   DRIVE',12,19);
   c.fillStyle='#cbe599';c.fillRect(12,24,w-24,1);
   c.lineWidth=5;
   for(const [r,col] of [[31,'#2a613d'],[25,'#75f262'],[15,'#96d738']]){
     c.beginPath();c.strokeStyle=col;c.arc(69,68,r,-.5,5.22);c.stroke();
   }
   c.fillStyle='#d1ffac';c.beginPath();c.arc(69,68,7,0,Math.PI*2);c.fill();
   for(let j=0;j<6;j++)c.fillRect(128,37+j*11,19+(j%3)*5,6);
 },176,116);
 // The planetary telemetry and aerial trace use static procedural canvases.
 const planet=stamp((c,w,h)=>{
   const bg=c.createLinearGradient(0,0,0,h);
   bg.addColorStop(0,'#061424');bg.addColorStop(1,'#0b4b88');c.fillStyle=bg;c.fillRect(0,0,w,h);
   c.fillStyle='#8aabdc';
   for(let i=0;i<160;i++)c.fillRect(i*757%w,(i*i*13+63*i)%h,i%2+1,1);
   c.translate(w*.63,h*1.38);
   const g=c.createRadialGradient(0,0,75,0,0,239);
   g.addColorStop(0,'#000a1e');g.addColorStop(.75,'#21659c');g.addColorStop(.9,'#74ccff');
   g.addColorStop(.94,'#deffff');g.addColorStop(1,'#3e8cff00');
   c.fillStyle=g;c.fillRect(-250,-250,500,500);
   for(let j=0;j<3;j++){
     c.strokeStyle=['#fcb064','#a5e3ff','#82d6ff80'][j];c.lineWidth=1.9;
     c.beginPath();c.ellipse(-27,-87,278,38+j*20,-.32,0,pi*2);c.stroke();
   }
   c.resetTransform();c.font='bold 27px Arial';c.fillStyle='white';c.fillText('ORBITAL',19,42);
   c.fillRect(19,86,85,4);c.font='16px monospace';c.fillText('TELEMETRY  /  02',19,68);
   for(let j=0;j<12;j++)c.fillRect(18,111+6*j,60+20*Math.sin(j*5),1);
   c.fillStyle='#6ffccc';c.fillRect(w-36,25,10,10);
 },512,224);
 function server(b){
   const {x,z,w,d,base:y}=b;
   box(x,y+1.153,z,w,2.306,d,frame);
   box(x,y+1.21,z-d*.5,w*.86,1.958,.038,0x0e1d26);
   for(let i=0;i<11;i++){
     const h=y+.323+i*.174;
     box(x,h,z-d*.5-.023,w*.78,.149,.036,steel);
     box(x-w*.182,h,z-d*.5-.046,.046,.042,.016,i%3?blue:acid);
     box(x+w*.19,h,z-d*.5-.046,w*.27,.031,.015,iron);
   }
   for(const f of both)box(x+f*w*.437,y+1.16,z-d*.5-.062,.025,1.91,.016,blue);
   patch(x,y,z-.57,2.86,2.13,cool);
 }
 for(const b of plan.art){
   const {style:s,base:y,x,z,w,d}=b;
   if(s==='server'){layer(b.group);server(b)}
   if(s==='cases'){
     layer('spin');
     for(let i=0;i<2;i++)for(const j of both){
       box(x+j*.295,y+.208+i*.4,z,.56,.384,d-.05,0xdbd8c9);
       for(const f of both)box(x+j*.295,y+.208+i*.4+f*.13,z,.57,.063,d,0xb12124);
       box(x+j*.295,y+.208+i*.4,z+d*.5,.193,.09,.024,frame);
     }
     patch(x,y,z,2.32,1.85);
   }
   if(s==='bench'){
     layer('spin');
     box(x,y+.25,z,w-.44,.49,d*.65,iron);box(x,y+.527,z,w,.123,d-.1,teal);
     box(x,y+.798,z-.55,w,.646,.236,teal,0,0,-.16);
     for(let i=0;i<3;i++)box(x+(i-1),y+.622,z+.091,.955,.127,d-.56,steelblue);
     patch(x,y,z,5,2.72);
   }
 }
 layer('spin');
 // Twin test pods on the ground-floor machine, with tapered fairings,
 // viewing ports, removable side plates and a low slewing rail.
 const cx=-39,cz=14;
 for(const f of both){
   const x=cx+f*3.65,cy=C+1.19;
   box(cx+f*2.025,C+1.18,cz,2.49,.494,.918,0x216182);
   box(cx+f*1.94,C+1.485,cz,2.41,.145,.817,0xbdd0d6);
   for(const j of both){
     beam([cx+f*.82,C+1.971,cz+j*.35],[cx+f*2.81,C+1.04,cz+j*.35],.128,silver);
     box(cx+f*1.69,C+1.23,cz+j*.47,1.61,.142,.065,cerulean);
     rod([cx+f*.91,C+.34,cz+j*.321],[cx+f*2.87,C+1.02,cz+j*.355],.057,iron);
     rod([cx+f*.91,C+.34,cz+j*.321],[cx+f*2.048,C+.74,cz+j*.344],.112,0x90a7b1);
   }
   cyl(x,C+.217,cz,.595,.41,iron,20);cyl(x,C+.43,cz,.68,.082,steel,20);
   cyl(x,C+.33,cz,.63,.048,blue,20);
   // The lower half of the pod sits in two coaxial bearing hoops.
   const lathe=(profile,col)=>{
     const g=new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),28);
     g.scale(1,1,.875);mesh(g,col,x,cy,cz,0,-f*half);
   };
   lathe([[0,-1.34],[.43,-1.34],[.69,-1.07],[.79,-.74],[.825,-.36],[.82,.25],[.793,.482],
     [.704,.739],[.51,.94],[.26,1.08],[0,1.13]],chalk);
   lathe([[.46,-1.34],[.592,-1.3],[.73,-1.02],[.812,-.716],[.74,-.677]],0x137297);
   lathe([[.812,.406],[.784,.59],[.696,.789],[.502,.986],[.328,1.072],[0,1.141]],0x136989);
   lathe([[.41,1.039],[.36,1.104],[0,1.17]],0x11344b);
   for(const u of [-.668,.371]){
     const a=u<0?.82:.84;
     lathe([[.78,u-.05],[a,u-.049],[a+.028,u-.02],[a+.028,u+.009],[a,u+.033],[.77,u+.05]],0x415363);
   }
   for(const j of both){
     box(x-f*.113,cy-.134,cz+j*.697,1.16,.339,.065,cerulean);
     box(x-f*.119,cy+.204,cz+j*.683,.923,.343,.086,iron,0,0,-j*.24);
     box(x-f*.122,cy+.203,cz+j*.727,.844,.267,.023,0x154056,0,0,-j*.24);
     box(x-f*.122,cy+.276,cz+j*.719,.778,.029,.023,0x6695a8,0,0,-j*.24);
     box(x-f*.115,cy-.148,cz+j*.741,.587,.043,.025,white);
     cyl(x-f*.729,cy-.13,cz+j*.662,.198,.129,steel,12,0,half);
     cyl(x-f*.729,cy-.13,cz+j*.751,.124,.066,ice,12,0,half);
     beam([x-f*.747,cy-.12,cz+j*.717],[x-f*.311,C+.267,cz+j*.495],.126,0x90a7b1);
   }
   patch(x,C,cz,3.86,3.32);
   sign(cx+f*1.079,V+.821,cz,.47,.328,statusFace,f*half);
   for(const j of both){
     box(cx+f*1.088,V+.49,cz+j*.235,.047,.186,.069,silver);
     box(cx+f*1.079,V+.343,cz+j*.235,.023,.038,.044,blue);
   }
 }
 for(const r of [2.76,5.19,5.68])mesh(new T.RingGeometry(r-.069,r,72),iron,cx,C+.009,cz,0,0,-half);
 for(let i=0;i<48;i++){
   const t=i*pi/24,c=Math.cos(t),s=Math.sin(t);
   box(cx+5.08*s,C+.013,cz+5.08*c,.056,.022,i%3?.175:.325,i%3?ice:gold,t);
   if(i%4===0){
     box(cx+s*6.29,V-.26,cz+c*6.29,.24,.182,1.02,iron,t);
     box(cx+s*5.61,V-.202,cz+c*5.61,.36,.21,.41,steel,t);
   }
 }
 for(const f of both){
   box(cx,V+.05,cz+f*2.216,10.92,.08,.043,steel);
   patch(cx+f*6.935,V+.018,cz,4.79,4.53,redSpill);
 }


 // The red flights are visible along both side aisles. Keep the south
 // plaza connected on its original axis through a third, shorter stair.
 for(const f of plan.stairs)if(f.style==='red'){
   const cross=f.axis==='x',run=cross?f.w:f.d,span=cross?f.d:f.w;
   const at=(t,u,h)=>[cross?f.l+t*run:f.x+u,f.h+t*f.rise+h,cross?f.z+u:f.n+t*run];
   const lamp=(t,u,h,w,d,b,m)=>box(...at(t,u,h),cross?d:w,b,cross?w:d,m);
   for(const s of both){
     const lane=s*(span*.5-.242);
     for(const h of [.069,.605,1.006])beam(at(0,lane,h),at(1,lane,h),h===1.006?.068:.045,h===1.006?red:iron);
     for(let i=0;i<=4;i++)lamp(i/4,lane,.51,.064,.064,1.023,frame);
     const lit=at(.5,s*(span*.5-.149),1.345);
     sign(...lit,3.746,3.65,redSpill,cross?(s<0?0:pi):-s*half);
   }
   box(f.x,V-.28,f.z,cross?.44:span-.032,.18,cross?span-.047:.47,frame);
   box(f.x,V-.389,f.z,cross?.056:span-.631,.053,cross?span-.641:.076,red);
   if(cross)layer('spinEdge');
   patch(cross?f.r+.13:f.x,C+.014,cross?f.z:f.n-.553,4.72,4.26,redSpill);
   if(cross)layer('spin');
   patch(cross?f.l-.57:f.x,C+1.221,cross?f.z:f.s+.65,3.887,4.48,redSpill);
   if(cross)continue;
   for(const s of both){
     const x=f.x+s*(span*.5-.172);
     box(x,C+1.89,20.072,.152,3.76,.147,frame);
     box(x,C+2.063,19.984,.065,1.791,.021,red);
   }
   box(f.x,C+3.732,20.054,span,.43,.235,iron);
   box(f.x,C+3.512,19.944,span*.838,.073,.072,red);
   sign(f.x,C+3.55,19.879,span*1.26,3.355,redSpill,pi);
 }
 patch(cx,C+1.2,26.1,11.72,6.22,pool);
 // Reveal the stairs from the aisle with a continuous stripe, not an overlay.
 for(const x of [-27.42,-50.67]){
   box(x,C+.012,7.35,1.89,.019,8.58,orangeFloor);
   for(const s of both)for(let i=0;i<2;i++){
     box(x+s*.225,C+.029,8.23+i*.33,.56,.009,.055,white,-s*.586);
   }
   for(const z of [7.5,12,18.3])patch(x,C+.019,z,5.73,6.13,pool);
 }
 box(-39,C+.012,3.93,25.16,.019,1.62,orangeFloor);
 sign(-53.845,C+2.175,7.1,4.69,2.04,planet,half);
 sign(-53.856,C+2.42,3.8,1.66,1.01,screen,half);
 signpost(-24.228,C+3.45,17.645,3.11,'离心接待厅  ↑','LOBBY    /    EAST STAIR',-half,'#89d7f7');
 signpost(-29.8,C+2.84,20.11,2.72,'控制室   →','H3   /   TELEMETRY',half,'#fe7759');
 detailCentrifuge(K,G,plan,{...A,planet,cool,redSpill,orangeFloor});
 detailBlackWing(K,G,plan,{...A,planet,cool,redSpill,orangeFloor});
 detailBlueHall(K,G,plan,{...A,planet,cool,redSpill,orangeFloor});
}

