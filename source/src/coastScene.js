'use strict';
// Static marine architecture. All traversable faces, stair flights and
// rail ends share their dimensions with the collision survey in coast.js.
async function buildCoastScene(K,G,coast,D,checkpoint){
 const {T,box,beam,mesh,layer,groups,tile,mobile}=K;
 const {sea}=coast,ink=0x213541,rim=0x455c67,alloy=0xb6c8cd,warning=0xe9aa37;
 function fence(x,y,z,u,h,v,c){
   const len=Math.hypot(u-x,v-z),n=Math.max(1,Math.ceil(len/2.38));
   for(let j=0;j<=n;j++){
     const f=j/n,a=x+(u-x)*f,b=z+(v-z)*f,base=y+(h-y)*f;
     box(a,base+.501,b,.078,1.093,.078,rim);
     if(!mobile||!j||j===n)box(a,base+.067,b,.136,.162,.136,ink);
   }
   beam([x,y+1.017,z],[u,h+1.017,v],.085,c);
   beam([x,y+.538,z],[u,h+.538,v],.045,alloy);
   if(len>3.3)beam([x,y+.081,z],[u,h+.081,v],.053,rim);
 }
 function incline(f,c){
   const along=f.axis==='z',dx=along?0:f.w,dz=along?f.d:0;
   const low=Math.min(f.h,f.h+f.rise),length=dx+dz;
   if(f.count){
     const w=along?f.w:dx/f.count,d=along?dz/f.count:f.d;
     for(let i=0;i<f.count;i++){
       const j=f.rise>0?i:f.count-1-i,t=low+Math.abs(f.rise)*(j+1)/f.count;
       const base=j<f.closed?low:t-.27,x=f.l+w/2+i*dx/f.count,z=f.n+d/2+i*dz/f.count;
       box(x,(base+t)*.5,z,w,t-base,d,c);
       const mark=j===0||j===f.count-1||j%5===4;
       if(mark||!mobile){
         const lip=(d*(along?1:0)+w*(along?0:1))*.4*Math.sign(f.rise);
         box(x-(along?0:lip),t+.005,z-(along?lip:0),along?w-.1:.057,.01,along?.057:d-.1,mark?warning:alloy);
       }
     }
   }else{
     const hyp=Math.hypot(length,f.rise),a=Math.atan2(f.rise,length);
     const band=(y,w,h,c,offset=0)=>box(f.x+(along?offset:0),f.h+f.rise*.5+y,f.z+(along?0:offset),
       along?w:hyp,h,along?hyp:w,c,0,along?0:a,along?-a:0);
     band(-.12/Math.cos(a),along?f.w:f.d,.24,c);
     for(const k of [-1,1])band(.012,.095,.013,warning,k*((along?f.w:f.d)*.5-.42));
   }
   if(f.sides)for(const k of [-1,1]){
     const x=along?f.x+k*f.w*.5:f.l,z=along?f.n:f.z+k*f.d*.5;
     fence(x,f.h,z,x+dx,f.h+f.rise,z+dz,warning);
     beam([x,f.h-.12,z],[x+dx,f.h+f.rise-.12,z+dz],.21,ink);
   }
 }
 function cargo(q,c){
   const {x,z,w,d,h,base}=q,y=(h+base)*.5,t=h-base;
   box(x,y,z,w-.02,t,d-.02,c);
   for(const m of [base+.084,h-.084])box(x,m,z,w+.012,.129,d+.012,ink);
   for(const k of [-1,1]){
     box(x+k*w*.365,y,z,.093,t+.014,d+.023,rim);
     box(x,y,z+k*d*.365,w+.021,t+.013,.091,rim);
     for(const j of [-1,1]){
       box(x+k*(w/2-.07),y,z+j*(d/2-.07),.16,t+.023,.16,rim);
       box(x+k*(w/2-.07),h-.177,z+j*(d/2-.07),.167,.129,.167,warning);
     }
     if(!mobile){
       box(x+k*w*.118,h-.34,z+k*d*.5,.39,.15,.018,0xc7d6d4);
       box(x+k*w*.5,h-.34,z+k*d*.118,.018,.15,.39,0xc7d6d4);
     }
   }
   D.patch(x,base,z,w*1.58,d*1.62);
 }
 function structure({form,b,color:c}){
   const {x,z,w,d,h,base}=b;
   if(form==='incline')return incline(b,c);
   if(form==='slab')return box(x,h-.1,z,w,.2,d,tile(c,1,1,b.story===2?2.05:3.3));
   if(form==='crate')return cargo(b,c);
   if(form==='rail'){
     if(w>d)fence(b.x1+.043,base,z,b.x2-.043,base,z,c);
     else fence(x,base,b.z1+.043,x,base,b.z2-.043,c);
     return;
   }
   const t=h-base,l=Math.max(w,d);
   const panel=form==='wall'&&t>2.3&&l>3.21;
   box(x,base+t*.5,z,w,t,d,panel?tile(c,1,1,3):c);
   if(panel){
     box(x,base+.175,z,w+.024,.34,d+.024,rim);
     box(x,h-.11,z,w+.031,.195,d+.031,ink);
   }else if(form==='prop'&&t>2.7&&l<1.7){
     box(x,base+.19,z,w+.043,.378,d+.043,ink);
     box(x,base+.88,z,w+.032,.169,d+.032,warning);
   }
 }
 // Recessed piles under bridges; solid quay walls under the islands.
 // Neither is exposed above the road plane.
 function foundation(a,f){
   if(f.story!==1||f.rise||a.id==='pier'&&f.l<=-86)return;
   const {x,z,w,d,h}=f,t=h-.2-sea;
   const bridge=a.id==='waterfront'&&(w<=14&&d>21||f.r<=-23||f.l>=7)||a.id==='westShore'&&w>d&&f.r>=-65||a.id==='eastShore';
   if(bridge){
     const along=d>w,len=Math.max(w,d),n=Math.max(1,Math.ceil(len/12));
     for(let j=0;j<n;j++){
       const offset=((j+.5)/n-.5)*len;
       for(const s of [-1,1]){
         const u=x+(along?s*w*.35:offset),v=z+(along?offset:s*d*.35);
         box(u,sea+t*.5-.03,v,1.05,t+.1,1.05,rim);
         box(u,h-.62,v,1.35,.24,1.35,ink);
       }
     }
     for(const s of [-1,1])box(x+(along?s*(w/2-.26):0),h-.41,z+(along?0:s*(d/2-.26)),along?.34:w,.44,along?d:.34,ink);
   }else{
     box(x,sea+t/2-.065,z,w-.128,t+.13,d-.128,0x536571);
     box(x,h-.433,z,w-.04,.33,d-.04,ink);
     box(x,h-2.74,z,w-.09,.135,d-.09,0xb7b49a);
   }
 }
 layer('southBank');
 paintTide(K,sea);
 layer('westFacade');
 paintOuterBays(K,D,sea);
 const sectors=[];
 for(let i=0;i<coast.regions.length;i++){
   const a=coast.regions[i],key='coast-'+a.id;
   layer(key);
   for(const f of a.floors)foundation(a,f);
   a.shapes.forEach(structure);
   a.draw(K,G,D);
   sectors.push({g:groups[key],bounds:new T.Box3(),id:a.id});
   await checkpoint(.395+(i+1)*.01);
 }
 // Resolve the exact mesh bounds lazily after K.flush. Includes hanging
 // loads, deck edges and the entire rocket when just its top is in view.
 let active=false;
 function prepare(f,p,show){
   groups.southBank.visible=show;
   groups.westFacade.visible=show;
   active=false;
   for(const a of sectors){
     if(a.bounds.isEmpty())for(const obj of a.g.children)a.bounds.union(obj.geometry.boundingBox);
     a.g.visible=show&&f.intersectsBox(a.bounds);
     if(a.g.visible)active=true;
   }
 }
 return {prepare,get active(){return active}};
}

function paintTide(K,sea){
 const {T,mesh,stamp}=K;
 // Seamless, anisotropic wavelets. A single shaded sheet, no extra
 // reflection render pass or extra network texture.
 const water=stamp((c,w,h)=>{
   c.fillStyle='#347b87';c.fillRect(0,0,w,h);
   let seed=3813;
   const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   for(let j=0;j<3300;j++){
     const x=rand()*w,y=rand()*h,len=4+rand()*35;
     c.strokeStyle=j%6===0?'#abe5db59':j%3===0?'#23657a85':'#619ca533';
     c.lineWidth=rand()*1.6+.4;
     for(const dx of x+len>w?[0,-w]:[0]){
       c.beginPath();c.moveTo(x+dx,y);c.quadraticCurveTo(x+dx+len*.56,y-1.39,x+dx+len,y+.7);c.stroke();
     }
   }
 },512,512);
 water.map.wrapS=water.map.wrapT=T.RepeatWrapping;
 water.map.repeat.set(27,44);
 water.transparent=false;water.depthWrite=true;water.side=T.FrontSide;
 mesh(new T.PlaneGeometry(486,528),water,0,sea,5,0,0,-Math.PI/2);
}

// From the new west road the former rear faces are now prominent. Keep
// trim on the outside of the original playable rooms, leaving the service
// openings and the H3 external stair untouched.
function paintOuterBays(K,D,sea){
 const {box,tile}=K,half=Math.PI/2,ivory=tile(0xaabcc0,1,1,3.26);
 const deep=0x223743,steel=0x455868,pearl=0xc6d2d2,graphite=0x344550;
 function base(x,z,w,d,top){
   box(x,(top+sea)/2-.12,z,w,top-sea+.22,d,steel);
   box(x,top-.52,z,w+.09,.31,d+.09,deep);
   box(x,top-.991,z,w+.08,.09,d+.08,0x889aa1);
 }
 base(-39,10.5,29.96,36.98,-7.51);
 base(-56.4,16,4.76,9.99,-7.51);
 base(-38.4,-26.5,29,36.97,-10.74);
 base(-7.44,26,33.07,9.99,-7.51);
 base(17.91,25,18.15,11.96,-7.51);
 base(47.5,21,40.96,15.98,-5.193);
 base(57.96,3.43,20,19.21,-5.71);
 for(const [x,z,w,d,base,roof,trim,title,en,tint] of [
    [-54,-26.5,30,36.85,-10.6,6.88,0x0d7fa7,'H2  /  浮力','BUOYANCY    •    WEST','#79cbff'],
    [-54.11,10.49,30,36.98,-7.34,6.21,0x039798,'H3  /  离心','CENTRIFUGE    •    WEST','#74f1dd']]){
   const lab=z<0;
   if(lab)box(x,(base+roof)/2,z,.17,roof-base,d,ivory);
   else{
     box(x,3.15,z,.19,5.86,d,ivory);
     box(x,-.955,-3,.2,2.4,10,ivory);
     for(const [a,b] of [[2,11],[21,28.98]])box(x,-3.82,(a+b)/2,.19,7.64,b-a,ivory);
     for(const [a,b] of [[-8,-3.71],[-.29,2]])box(x,-4.83,(a+b)/2,.19,5.14,b-a,ivory);
     box(-58.921,-1.324,16,.154,12.07,10.04,ivory);
     for(const q of [10.934,21.066])box(-56.49,-1.324,q,4.91,12.07,.13,ivory);
     box(-56.49,4.656,16,5.13,.45,10.27,graphite);
     box(-59.05,1.35,16,.24,3.21,7.42,graphite);
     for(let i=0;i<13;i++)box(-59.22,1.35,12.59+.565*i,.25,3.21,.16,steel,-.23);
     box(-59.35,-.65,16,.16,.36,7.46,trim);
     box(x-.23,-3.74,-2,.61,.223,3.61,deep);
     box(x-.54,-3.755,-2,.038,.074,2.8,D.white);
     D.signpost(x-.22,-2.91,-2,3.64,'离心 · 货运廊','CARGO   /   H3',-half,tint);
     for(const v of [-3.81,-.19])box(x-.22,-5.52,v,.3,3.61,.169,deep);
   }
   box(x-.19,roof-1.271,z,.42,2.51,d+.19,deep);
   box(x-.36,roof-.15,z,.38,.286,d+.48,pearl);
   box(x-.33,roof-2.48,z,.24,.18,d+.29,trim);
   for(let i=0;i<48;i++)box(x-.43,roof-1.31,z+d*((i+.5)/48-.5),.132,1.99,.079,steel);
   for(const v of lab?[-43.97,-37.5,-26.51,-14.31,-9.18]:[-6.88,3.58,9.74,22.07,27.84]){
     box(x-.132,.03,v,.223,6.45,.52,steel);
     box(x-.269,.08,v,.079,5.38,.167,trim);
   }
   if(lab){
     box(x-.19,-.664,z,.25,3.19,21.06,graphite);
     for(let j=0;j<11;j++){
       box(x-.333,-.67,z+1.91*(j-5),.087,2.68,1.75,j%2?0x376277:0x37566d);
       box(x-.422,.21,z+1.91*(j-5),.102,.087,1.72,pearl);
     }
     box(x-.138,-8.63,z,.135,2.01,d,trim);
     box(x+w*.5,roof-.338,-8.087,w,.627,.261,graphite);
     box(x+w*.5,1.54,-8.237,w,8.62,.156,ivory);
   }
   D.signpost(x-.57,roof-1.28,lab?z:z-7.9,7.74,title,en,-half,tint);
 }
 // H3 south face overlooks the harbour. The laboratory is set back
 // above its freight dock, with shades catching the sun from the west.
 box(-39,-.334,29.18,30.14,13.122,.17,ivory);
 box(-39,4.963,29.34,30.62,2.617,.41,deep);
 box(-39,6.249,29.38,30.79,.21,.53,pearl);
 box(-39,3.678,29.46,30.56,.134,.32,0x0ca5a1);
 box(-39,-6.521,29.27,30.1,1.72,.28,steel);
 for(let j=0;j<7;j++){
   const u=-51.61+4.211*j;
   box(u,1.2,29.31,3.42,2.764,.118,graphite);
   box(u,1.2,29.414,3.112,2.443,.122,0x2a5163);
   box(u,2.557,29.624,3.48,.119,.83,steel);
   box(u-1.918,-.81,29.374,.248,9.21,.18,pearl);
 }
 D.signpost(-38.99,4.91,29.68,7.79,'H3  /  离心','CENTRIFUGE    •    SOUTH',0,'#7de9e0');
}

function paintWestShore(K,G,D,cars){
 const {T,box,beam,mesh}=K,{signpost,patch,cyl,white,amber}=D;
 const y=-8,b=-7.34,black=0x1b2a33,iron=0x2e454e,silver=0x98b4be,ivory=0xcbcdbd;
 const glass=0x254356,el=0xf2b32e,teal=0x148092,pi=Math.PI,half=pi*.5;
 // Motor pool and short wheelbase service vans.
 for(const [x,z,c] of cars){
   patch(x,y,z,7.14,3.89);
   const B=(a,h,t,w,v,d,m,ry=0,rz=0)=>box(x+a,y+h,z+t,w,v,d,m,ry,rz);
   B(0,.427,0,4.7,.381,2,black);
   B(0,.87,0,4.74,.779,2.059,c);
   B(-.301,1.47,0,3.441,1.081,1.97,c);
   B(-.347,2.041,0,3.432,.099,2.038,silver);
   B(1.515,1.634,0,.133,.843,1.91,glass,0,.29);
   B(1.932,1.149,0,.948,.173,2.048,c);
   B(2.382,.841,0,.054,.362,.99,iron);
   B(-2.371,.807,0,.049,.378,1.072,ivory);
   for(const j of [-1,1]){
     B(-.53,1.656,j*.99,2.61,.591,.025,glass);
     B(.948,1.656,j*.99,.806,.591,.023,glass);
     B(-.49,1.648,j*1.012,.081,.624,.057,c);
     B(-.13,.81,j*1.034,4.38,.11,.011,ivory);
     B(2.37,.97,j*.759,.044,.22,.389,white);
     B(-2.372,.832,j*.83,.041,.36,.14,D.red);
     B(2.127*j,.559,0,.61,.148,2.13,iron);
     for(const a of [-1.498,1.51]){
       cyl(x+a,y+.42,z+j*.986,.416,.263,0x131e25,12,0,half);
       cyl(x+a,y+.42,z+j*1.124,.239,.048,silver,10,0,half);
       cyl(x+a,y+.42,z+j*1.154,.12,.024,iron,8,0,half);
     }
   }
 }
 for(let i=0;i<7;i++)box(-89.97,y+.014,-80.46+i*3.817,11.46,.012,.107,ivory);
 for(const x of [-95.65,-84.16]){
   box(x,y+3.721,-70,.083,.24,24.73,teal);
   for(let j=0;j<7;j++)box(x,y+3.496,-80.52+3.5*j,.136,.071,1.5,white);
 }
 for(let j=0;j<7;j++)box(-89.91,y+3.386,-80.52+3.5*j,11.9,.317,.16,iron);
 for(const v of [-55.99,-49.98])box(-82.65,y+3.326,v,5.29,.114,.12,teal);
 box(-80.375,y+1.82,-52.15,.05,1.56,.094,iron);
 box(-84.37,y+1.366,-52.61,.124,1.07,2.28,black);
 K.sign(-84.288,y+1.441,-52.61,2.03,.847,D.screen,half);
 signpost(-80.324,y+2.81,-52.85,2.08,'西区值班室','MOTOR POOL',half,'#84e7fe');
 for(const [z,l,h,f] of [[-99,22,y,-1],[-90,5,y,0],[-70,46,y,0],[-3,56,b,0]]){
   const horizontal=f<0,n=Math.ceil(l/4.5);
   for(let i=0;i<n;i++){
     const q=((i+.5)/n-.5)*l;
     box(horizontal?-66+q:-77,h+.013,horizontal?z:z+q,horizontal?2.2:.124,.014,horizontal?.12:2.21,ivory);
   }
 }
 for(const [n,s,h] of [[-94,-44,y],[-35,30,b]])for(const x of [-81.56,-72.44]){
   for(const [l,r] of h===b?[[n,-4.5],[.5,s]]:[[n,-56.56],[-49.43,s]])
     box(x,h+.016,(l+r)*.5,.121,.009,r-l,el);
 }
 for(const v of [-17.8,16.7]){
   beam([-81.36,b+5.81,v],[-79.11,b+6.47,v],.166,silver);
   box(-79.16,b+6.42,v,.821,.161,.43,black);
   box(-79.16,b+6.31,v,.683,.067,.311,white);
 }
 for(const d of [-1,1]){
   const v=-30.6+d*.874;
   signpost(-77,b+4.768,v,4.47,'西大门','W1   /   WEST GATE',d<0?pi:0,'#6de7ec');
   for(const j of [-1,1]){
     box(-77+j*3.38,b+4.795,v,1.439,.101,.027,white);
     box(-77+j*4.398,b+2.82,v-d*.274,.233,1.882,.051,amber);
   }
   box(-63,b+.015,-2+d*1.396,17.846,.014,.083,el);
 }
 signpost(-53.221,y-1.19,-48.123,3.16,'浮力 →','H2   /   ENTRANCE',-half,'#7ee5ff');
 for(let j=0;j<6;j++)box(-67.58,y+.016,-55.031+j*.798,3.38,.015,.317,ivory);
 // H marking, rings and inset lamps on the landing apron.
 for(const [r,w,c] of [[8.95,.106,ivory],[7.6,.253,el],[4.65,.097,ivory]])
   mesh(new T.RingGeometry(r-w,r,56),c,-93,b+.034,-1,0,0,-half);
 for(const j of [-1,1])box(-93+j*1.83,b+.022,-1,.78,.018,6.32,ivory);
 box(-93,b+.023,-1,3.08,.018,.719,ivory);
 for(let i=0;i<16;i++){
   const a=i*pi/8;
   box(-93+Math.sin(a)*8.291,b+.043,-1+Math.cos(a)*8.291,.51,.064,.181,i%4?amber:white,a);
 }
}

function paintWaterfront(K,G,D){
 const {T,box,beam,rod,mesh,mobile}=K,{cyl,white,blue,signpost,patch}=D;
 const pi=Math.PI,half=pi/2,y=-7.34,marine=0x196573,ink=0x243c49,ivory=0xd8e2db,
   yellow=0xf2b23d,glass=0x45b4be,stone=0xbcc6bc;
 const X=-5.2,Z=42.46;
 // A tilted orbital sculpture above a shallow, climbable fountain.
 patch(X,y,Z,10.18,10.18);
 cyl(X,y+.239,Z,3.54,.478,0x546d74,48);
 cyl(X,y+.46,Z,3.49,.093,stone,48);
 cyl(X,y+.514,Z,3.212,.031,0x278d97,48);
 cyl(X,y+.549,Z,2.22,.034,0x24727e,40);
 cyl(X,y+.69,Z,.949,.39,ink,24);
 cyl(X,y+.89,Z,.925,.13,ivory,24);
 cyl(X,y+1.594,Z,.315,1.49,marine,20);
 for(let j=0;j<3;j++){
   const a=j*pi*2/3;
   mesh(new T.TorusGeometry(1.394,.051,6,34),j?ivory:yellow,X,y+3.06,Z,a,.067,.88);
   const u=X+Math.sin(a)*.578,v=Z+Math.cos(a)*.578;
   beam([u,y+.93,v],[X,y+2.98,Z],.123,ivory);
 }
 mesh(new T.IcosahedronGeometry(.484,1),glass,X,y+3.06,Z);
 for(let i=0;i<(mobile?8:16);i++){
   const a=i*pi/(mobile?4:8),c=Math.cos(a),s=Math.sin(a);
   cyl(X+c*3.038,y+.547,Z+s*3.038,.078,.039,blue,6);
   if(!mobile)rod([X+c*2.59,y+.538,Z+s*2.59],[X+c*2.358,y+.777,Z+s*2.358],.024,glass);
 }
 for(const [x,z,w,d] of [[-20.6,46.56,3.94,1.46],[-13,33.75,3.14,1.36],[10.18,43.8,1.98,6.72],[-10.23,50,3.29,1.63],[8.75,50,3.73,1.67]]){
   patch(x,y,z,w*1.7,d*2);
   box(x,y+.62,z,w+.037,.096,d+.037,stone);
   box(x,y+.68,z,w-.238,.074,d-.265,0x435b37);
   G.palm(x,y+.656,z,5.14+(x<0?1.19:0));G.hedge(x,y+.677,z,w-.189,d-.24,.411);
   for(const a of [-1,1])G.bush(x+(w>d?a*w*.32:0),y+.75,z+(w>d?0:a*d*.3),.965,a<0);
 }
 // Distinct walkable directions leaving the south plaza. Arrows on
 // the deck remain legible even when looking down through an optic.
 for(const [x,z,w,d] of [[-18.3,35.04,2.42,8.08],[-7.51,33.26,1.91,4.52],
     [-23.96,41,28,2.48],[-.205,46.15,2.46,11.68]]){
   const along=d>w;
   for(const k of [-1,1])box(x+(along?k*w*.55:0),y+.015,z+(along?0:k*d*.55),along?.069:w,.016,along?d:.069,marine);
 }
 // Split the guide line before the fountain. One path arrives at the
 // port crossing, the other bends around the east side to the long bridge.
 for(const [x,z,u,v,c] of [[-7.52,35.47,-11.55,39.92,marine],[-7.52,35.47,-.21,39.92,yellow]]){
   const dx=u-x,dz=v-z,angle=Math.atan2(dx,dz);
   box((x+u)*.5,y+.017,(z+v)*.5,.124,.017,Math.hypot(dx,dz),c,angle);
   for(const t of [.48,.84])for(const s of [-1,1]){
     const a=angle+s*.774;
     box(x+t*dx-Math.sin(a)*.339,y+.026,z+t*dz-Math.cos(a)*.339,.126,.014,.764,c,a);
   }
 }
 for(const [x,z,u,v,width] of [[-38,41,-23,41,8],[0,52,0,88,14],[7,59,30,59,8],[-42,76,-42,88,8],[14,95.5,30,95.5,7]]){
   const along=x===u,L=along?v-z:u-x;
   for(const k of [-1,1]){
     const m=k*(width/2-.49);
     box((x+u)*.5+(along?m:0),y+.016,(z+v)*.5+(along?0:m),along?.127:L,.015,along?L:.127,yellow);
   }
   const n=Math.round(L/3.08);
   for(let j=0;j<n;j++){
     const a=(j+.5)*L/n;
     box(x+(along?0:a),y+.017,z+(along?a:0),along?.106:1.57,.016,along?1.57:.106,ivory);
   }
 }
 for(const z of [54.32,85.43]){
   for(const s of [-1,1]){
     const x=6.41*s;
     box(x,y+2.54,z,.662,2.74,1.308,marine);
     for(const k of [-1,1])box(x,y+3.49,z+k*.679,.194,3.91,.045,white);
     beam([x,y+4.13,z],[x-1.804*s,y+5.93,z],.416,ink,.51);
     box(x,y+6.452,z,.226,.181,.561,D.red);
     box(s*3.754,y+5.53,z,2.693,.116,.532,white);
   }
   box(0,y+6.32,z,13.42,.116,1.21,0x65c1be);
   box(0,y+.018,z,12.13,.024,.263,ink);
 }
 for(const s of [-1,1]){
   const x=s*6.49;
   let prev=[x,y+6.17,54.32];
   for(let j=1;j<=14;j++){
     const t=j/14,z=54.32+t*31.11,h=y+2.348+3.822*(2*t-1)**2;
     const next=[x,h,z];
     beam(prev,next,.112,ink);prev=next;
     if(j<14&&!(s===1&&z<63.45))beam([x,y+.69,z],next,.048,stone);
   }
   // Leave the entire entrance to the test station open to the sky.
   if(s<0)box(x-.16,y+.76,70.33,.081,.058,28.56,blue);
 }
 signpost(0,y+5.946,53.638,5.71,'发射区   ↑','L01    /    LAUNCH PAD',pi,'#ffc457');
 signpost(0,y+5.943,54.978,5.63,'↑   中心花园','CORE    /    SOUTH PLAZA',0,'#6de3ec');
 signpost(-23.038,y+1.178,46.001,2.5,'西港码头','PIER   /   W',half,'#83deff');
 signpost(-4.43,y+5.946,53.638,2.66,'← 丢包点','E    /    TEST HALL',pi,'#9fedc4');
 signpost(4.43,y+5.946,53.638,2.66,'码头 →','W    /    PIER',pi,'#83deff');
 signpost(-18.285,y+3.19,30.938,4.66,'中心花园   ↑','PIER    /    LAUNCH    /    TEST',pi,'#77e0d1');
 signpost(-3.41,y+1.881,30.818,3.52,'中心花园 →','GARDEN   /   LAUNCH',pi,'#8af4d0');
 signpost(-18.285,y+3.19,31.071,4.66,'南广场   ↑','CORE    /    CENTRAL COURT',0,'#77e0d1');
 for(const x of [-21.73,-14.876]){
   box(x,y+2.31,31,.189,2.97,.19,ink);
   box(x,y+3.86,31,.226,.161,.229,white);
 }
 box(-18.301,y+3.71,31,6.991,.18,.295,ink);
 for(const [x,z,a] of [[-22,41,half],[-33.25,41,half],[11.75,59,-half],[25.63,59,-half],[-42,84.56,pi],[0,66,pi],[0,81.83,pi]]){
   for(const d of [-1,1])for(const v of [-1,1]){
     const u=d*.62,w=v*.53;
     box(x+u*Math.sin(a)+w*Math.cos(a),y+.038,z+u*Math.cos(a)-w*Math.sin(a),1.279,.016,.144,ivory,a+v*.537);
   }
 }
}

function paintEastShore(K,G,D){
 const {box}=K,{signpost,white}=D,b=-7.34,pi=Math.PI;
 for(const s of [-1,1]){
   box(81,-3.517,11.33+s*.399,9.48,.087,.013,0x86cd83);
   box(81+s*4.571,-5.68,11.35,.542,2.77,.558,0x238468);
   box(81+s*4.57,-5.37,11.33-s*.322,.116,2.06,.13,white);
   box(81+s*4.5,b+.013,35.5,.139,.016,29,0xf4b232);
   box(42+s*3.5,b+.013,45.5,.139,.016,9,0xf4b232);
 }
 for(let j=0;j<7;j++)box(81,b+.011,23.4+j*4.051,.19,.018,2.33,0xd0dfd8);
 signpost(81,-3.49,10.862,3.821,'试车场   ↑','ENGINE    /    SOUTH',pi,'#a3f9a3');
 signpost(81,-3.49,11.798,3.821,'罐装区   ↑','TANKS    /    NORTH',0,'#77deeb');
 signpost(68.226,.034,24.51,3.96,'↑   黑室','H4    /    WEST',pi/2,'#9dfa91');
 signpost(67.774,.034,24.51,4.065,'← 罐装区    试车场 →','TANKS    /    TEST HALL',-pi/2,'#9ee2ed');
 signpost(42,.039,29.233,4.29,'黑室 · 正门','H4    /    ENTRY',0,'#9dfa91');
 signpost(42,.039,28.777,4.29,'丢包点   ↑','TEST HALL    /    SOUTH',pi,'#9feaaf');
 for(const s of [-1,1]){
   box(42+s*3.206,.07,28.806,1.612,.109,.033,white);
   box(42+s*3.206,.07,29.204,1.612,.109,.033,0x7ddd7a);
 }
 for(const x of [81,42])for(let i=0;i<7;i++)
   box(x-2.26+i*.753,b+.016,48.27,.465,.015,2.131,0xbbcbcb);
}
