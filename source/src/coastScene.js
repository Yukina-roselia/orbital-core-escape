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
     // Move the slab along its normal so its top corners, including the
     // uphill joint, land exactly on the endpoints of the walking plane.
     function band(y,w,h,color,offset=0){
       const alongRun=-Math.sin(a)*y;
       box(f.x+(along?offset:alongRun),f.h+f.rise*.5+Math.cos(a)*y,f.z+(along?alongRun:offset),
         along?w:hyp,h,along?hyp:w,color,0,along?0:a,along?-a:0);
     }
     band(-.12,along?f.w:f.d,.24,c);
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
 function quay(f,c){
   const {outline,h}=f,d=h-(f.story===2?h-.23:sea-.06),v=[],idx=[];
   const top=z=>h+f.rise*(z-f.n)/f.d;
   for(const [x,z] of outline)v.push(x,top(z),z);
   const [[x,z],[u,a],[w,b]]=outline;
   const flip=(u-x)*(b-z)>(a-z)*(w-x);
   for(let i=2;i<outline.length;i++)idx.push(0,flip?i:i-1,flip?i-1:i);
   const geom=new T.BufferGeometry();
   geom.setAttribute('position',new T.Float32BufferAttribute(v,3));
   geom.setIndex(idx);geom.computeVertexNormals();
   mesh(geom,tile(c,1,1,3.3));
   if(f.story===2){
     const ceiling=geom.clone();
     ceiling.setIndex(idx.slice().reverse());ceiling.computeVertexNormals();
     mesh(ceiling,ink,0,-d,0);
   }
   for(let i=0;i<outline.length;i++){
     const [l,n]=outline[i],[r,s]=outline[(i+1)%outline.length];
     if(f.rise){
       beam([l,top(n)-d/2,n],[r,top(s)-d/2,s],.052,rim,d);
       continue;
     }
     const angle=Math.atan2(l===r?0:r-l,s-n),span=Math.hypot(r-l,s-n);
     box((l+r)/2,h-d/2-.002,(n+s)/2,.058,d,span,rim,angle);
     if(d>1.15)box((l+r)/2,h-.38,(n+s)/2,.107,.23,span,ink,angle);
   }
 }
 function structure({form,b,color:c}){
   const {x,z,w,d,h,base}=b;
   if(form==='incline')return incline(b,c);
   if(form==='plaza')return quay(b,c);
   if(form==='slab')return box(x,h-.1,z,w,.2,d,tile(c,1,1,b.story===2?2.05:3.3));
   if(form==='crate')return cargo(b,c);
   if(form==='rail'){
     if(b.ends){const [a,n,u,s]=b.ends;fence(a,base,n,u,base,s,c);return}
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
   if(f.outline||f.story!==1||f.rise||a.id==='pier'&&f.l<=-86)return;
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
 paintMainland(K,sea);
 paintHarbourLine(K,D,coast.cable);
 layer('westFacade');
 paintOuterBays(K,D,sea);
 const sectors=[];
 for(let i=0;i<coast.regions.length;i++){
   const a=coast.regions[i],key='coast-'+a.id;
   layer(key,a.frame);
   for(const f of a.localFloors)foundation(a,f);
   a.shapes.forEach(structure);
   a.draw(K,G,D);
   sectors.push({g:groups[key],bounds:new T.Box3(),id:a.id});
   await checkpoint(.395+(i+1)*.009);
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

// The service sheds are on the mainland above the canal. Keep the
// coastline beyond the yard railings, below the playable ground datum.
function paintMainland(K,sea){
 const {box,T,mesh}=K;
 const apron=-8.62,edge=0x48575b;
 const pad=(x,u,z,v,c,top=apron)=>{
   box((x+u)/2,(top+sea)/2-.08,(z+v)/2,u-x,top-sea+.16,v-z,c);
 };
 // Follow each set-back in the north wall. The apron extends under the
 // factories so there is no skyline gap between the base and a slab.
 const segments=[[-180,-149,-51],[-149,-83,-105.9],[-83,-24,-128.8],
   [-24,53,-131.8],[53,93,-116.8],[93,118,-149.8],[118,157,-137.8],[157,196,-37.9]];
 for(const [l,r,t] of segments)pad(l,r,-206,t,0x887d69);
 pad(-195,-180,-206,-59,0x968267);
 pad(163,196,-38,-23.4,0x817760,apron-.04);
 // The three off-site pressure vessels stand on the same sea wall.
 pad(148.96,163,-23.02,15.5,0x677173);
 pad(148.96,159,15.5,19,0x808579);
 pad(148.96,153.15,19,29,0x707977);
 pad(129.3,139.7,31.95,43,0x627071);
 for(const [x,z,n] of [[163,-3.8,38.6],[159,17.25,3.5],[153.15,24,10],[139.7,37.5,11],[129.3,37.5,11]]){
   box(x,apron-.48,z,.31,.47,n,edge);
   box(x,apron-.237,z,.33,.104,n,0xb0b5aa);
 }
 for(const [l,r,n] of [[163,185,-96],[163,185,-67],[121,151,-140],[-121,-88,-110]])for(let j=0;j<2;j++){
   const z=n+j*1.84;
   box((l+r)/2,apron+.019,z,r-l,.027,.111,0xb1a480);
 }
 // Eroded rock belts, generated once and merged into one material.
 const vertices=[],colors=[],col=new T.Color();
 let seed=41252;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function face(a,b,c,tone){
   const v=(b[2]-a[2])*(c[0]-a[0])-(c[2]-a[2])*(b[0]-a[0]);
   vertices.push(...a,...(v>=0?b:c),...(v>=0?c:b));
   col.set(tone).multiplyScalar(.77+rand()*.37);
   for(let k=0;k<3;k++)colors.push(col.r,col.g,col.b);
 }
 function ridge(l,r,z0,z1,amp,width){
   const n=Math.ceil(Math.hypot(r-l,z1-z0)/6);
   const dx=r-l,dz=z1-z0,len=Math.hypot(dx,dz);
   let prev;
   for(let i=0;i<=n;i++){
     const p=i/n,x=l+dx*p,z=z0+dz*p,h=Math.min(1,4*p,4*(1-p))*(.47+rand()*.67)*amp;
     const cross=(d,y)=>[x+dz*d/len,apron+y,z-dx*d/len];
     const row=[cross(-rand()*1.28,-2.88),cross(width*(.17+.14*rand()),h*(.22+rand()*.21)),
       cross(width*(.3+.11*rand()),.59*h),cross(width*(.44+.16*rand()),h),
       cross(width*(.72+.12*rand()),h*(.54+.27*rand())),cross(width,-2.88)];
     if(prev)for(let j=0;j<row.length-1;j++){
       const tone=[0x877763,0x927c62,0xa98f6f,0xc1a580,0xa1937a][j];
       face(prev[j],prev[j+1],row[j],tone);
       face(prev[j+1],row[j+1],row[j],tone);
     }
     prev=row;
   }
 }
 ridge(-153,-74,-138,-131,15,33);ridge(-165,-121,-108,-109,9.7,22);
 ridge(-90,64,-150,-150,13.4,26);ridge(51,81,-125,-122,16.7,24);
 ridge(70,125,-158,-155,14.4,27);ridge(115,191,-161,-161,19,37);
 ridge(-158,-151,-61,-121,13.8,21);ridge(181.6,182,-156,-40,17,24);
 ridge(168,192,-26.6,-25,7.8,21.2);
 // Let the bare rock descend into the water beyond the inspection gate.
 // The inner toe stays off the playable apron, even at its angled edge.
 ridge(-158.2,-150.94,-24,-61,5.79,18.44);
 ridge(-182,-150.2,-49.02,-43.1,4.43,12.84);
 ridge(-169.81,-152.67,-31.38,-28.33,3.64,22.68);
 ridge(-161.24,-151.04,-10.91,-42.2,4.29,18.51);
 // A crumbled edge along the seaward end of the industrial quay.
 pad(163,189,-23.45,10.85,0x82735d,apron-.125);
 ridge(166.8,166.8,-29,11,8.6,22);
 ridge(163.24,191,17.84,12.98,5.83,14.63);
 ridge(157.9,166.5,24.6,14.3,3.84,7.51);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 mesh(g,0xffffff);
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
 water.map.repeat.set(40,56);
 water.transparent=false;water.depthWrite=true;water.side=T.FrontSide;
 mesh(new T.PlaneGeometry(720,680),water,0,sea,31,0,0,-Math.PI/2);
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
 base(43.98,21,33.96,15.98,-5.193);
 base(64.51,16.98,7,7.99,-5.193);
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
 for(const [l,r] of [[-54.07,-48],[-44,-23.93]]){
   box((l+r)/2,-.334,29.18,r-l,13.122,.17,ivory);
   box((l+r)/2,-6.521,29.27,r-l,1.72,.28,steel);
 }
 box(-46,1.366,29.18,4,9.724,.17,ivory);
 for(const d of [-1,1])box(-46+d*2.131,-4.97,29.376,.262,2.891,.231,deep);
 box(-46,-3.28,29.435,4.68,.391,.344,graphite);
 box(-46,-3.394,29.61,3.78,.083,.102,D.white);
 D.signpost(-46,-2.564,29.398,3.527,'离心室入口','H3    /    DOCK ACCESS',0,'#7de9e0');
 box(-39,4.963,29.34,30.62,2.617,.41,deep);
 box(-39,6.249,29.38,30.79,.21,.53,pearl);
 box(-39,3.678,29.46,30.56,.134,.32,0x0ca5a1);
 for(let j=0;j<7;j++){
   const u=-51.61+4.211*j;
   box(u,1.2,29.31,3.42,2.764,.118,graphite);
   box(u,1.2,29.414,3.112,2.443,.122,0x2a5163);
   box(u,2.557,29.624,3.48,.119,.83,steel);
   if(u-1.918< -48||u-1.918> -44)box(u-1.918,-.81,29.374,.248,9.21,.18,pearl);
 }
 D.signpost(-38.99,4.91,29.68,7.79,'H3  /  离心','CENTRIFUGE    •    SOUTH',0,'#7de9e0');
}

// Companion sheds on the two service lanes. Reuse the actual wall
// extents for portals, gantries and markings, including the side doors.
function paintServiceRoad(K,D,east,l,r,n,s,b,H,trim){
 const {box,beam,mobile}=K,{white,amber,patch,signpost}=D;
 const steel=0x3a5060,dark=0x243846,alloy=0xa8bdc1,ivory=0xdfe2d7,gold=0xecad36;
 const x=(l+r)/2,z=(n+s)/2,w=r-l,d=s-n,pi=Math.PI;
 const title=east?'东岸转运仓':'西岸转运仓',code=east?'EAST   /   E04':'WEST   /   W03',ink=east?'#a5f5af':'#89e2ff';
 const top=b+4.95;
 // Service-monitor skylight and the two edge gutters.
 box(x,H+.399,z,w-.43,.085,d-.42,0x83949b);
 box(x,H+.534,z,w*.32,.257,d-.79,dark);
 for(let j=0;j<6;j++)box(x,H+.672,n+.48+(j+.5)*(d-.96)/6,w*.29,.044,(d-.96)/6-.124,j%2?0x698799:0x759aa8);
 for(const f of [-1,1]){
   const a=f<0?l:r,h=f<0?n:s;
   box(a,H+.44,z,.25,.25,d+.51,alloy);
   box(x,H+.08,h+.243*f,w+.5,.56,.16,alloy);
   box(a+.034*f,top,z,.116,.84,d,trim);
   box(x,b+4.204,h+.446*f,5.61,.22,.944,dark);
   box(x,b+4.08,h+.364*f,3.26,.058,.162,white);
   box(x,top,h+.056*f,w,.924,.119,trim);
   signpost(x,top,h+.13*f,3.78,title,code,f>0?0:pi,ink);
   for(const k of [-1,1]){
     const u=x+k*2.533;
     box(u,b+1.976,h+.044*f,.248,3.952,.23,dark);
     box(u,b+.627,h+.128*f,.235,1.203,.117,gold);
     box(x+k*(w/2-.21),top,h+.117*f,.281,.97,.08,ivory);
     box(x+k*1.842,b+.016,z,.105,.01,d+2.7,gold);
     const v=z+k*2.949;
     if(f<0){
       box(l-.034,b+1.97,v,.204,3.937,.203,steel);
       box(l-.144,b+.76,v,.038,1.501,.187,gold);
     }
   }
   // Ribbed interior and daylight strips along the upper walls.
   const inner=a-.252*f;
   if(f>0)box(inner,b+.69,z,.063,1.29,d-.37,trim);
   if(f<0){
     // Clear both the loading doorway and the approach from the street.
     for(const g of [-1,1]){
       const len=d*.5-3.03,mid=z+g*(2.944+len*.5);
       box(inner,b+3.69,mid,.07,.68,len,0x436278);
       box(l-.045,b+3.67,mid,.09,.76,len,0x354e5c);
       for(let i=0;i<5;i++){
         const t=mid+len*((i+.5)/5-.5);
         box(l-.096,b+3.67,t,.036,.59,len/5-.13,i%2?0x6993a4:0x567b8b);
       }
     }
   }
   if(f>0)for(let i=0;i<5;i++){
     const v=n+(i+.5)*d/5;
     box(inner-.07,b+3.89,v,.154,1.098,d/5-.14,0x3f667a);
     box(inner-.165,b+4.315,v,.044,.092,d/5-.19,alloy);
   }
 }
 for(const v of [n+1.46,z-3.74,z+3.74,s-1.46]){
   box(x,H-.19,v,w,.38,.182,steel);
   box(x,H-.396,v,3.28,.048,.143,white);
   for(const a of [l+.26,r-.26]){
     box(a,b+2.72,v,.134,5.442,.177,steel);
     if(!mobile)beam([a,H-1.21,v],[a+(a<x?1.12:-1.12),H-.18,v],.114,steel);
   }
   patch(x,b,v,w*.76,5.4);
 }
 box(l-.272,b+3.986,z,.912,.22,6.308,dark);
 box(l-.265,b+3.849,z,.154,.052,3.453,white);
 signpost(l-.149,top,z,3.77,title,code,-pi/2,ink);
 for(let i=0;i<8;i++)box(l-.982,b+.016,z+(i-3.5)*.603,1.684,.018,.26,ivory);
 for(const f of [-1,1])for(const g of [-1,1]){
   const a=x+f*(w*.5-.424),v=(g<0?n:s)+g*.161;
   box(a,b+3.7,v,.278,.483,.182,steel);
   box(a,b+3.773,v+.112*g,.198,.159,.052,amber);
 }
 const lane=(u,a,c)=>{
   const count=Math.ceil((c-a)/4.2);
   for(let i=0;i<count;i++)box(u,b+.015,a+(i+.5)*(c-a)/count,.108,.012,1.945,ivory);
 };
 if(east){
   lane(60.48,-33.9,-9.4);lane(72.52,-7.45,21.6);
   for(const x of [69.53,75.49])box(x,b+.017,8.318,.094,.014,26.82,gold);
   for(let i=0;i<10;i++)box(59.17+i*1.555,-5.38,-46.52,.601,.014,2.751,ivory);
 }else{
   drawTransport(K,D,-57.3,b,4.15,3.06,5.85);
   lane(-61.21,-34.7,-4.33);
   for(const x of [-55.55,-71.54])box(x,b+.017,-19.49,.11,.015,30.87,gold);
   for(let i=0;i<9;i++)box(-62.87+i*.673,b+.016,31.86,.323,.015,2.51,ivory);
 }
}

function paintWestShore(K,G,D,cars,units){
 const {T,box,beam,mesh}=K,{signpost,patch,cyl,white,amber}=D;
 const y=-8,b=-7.34,black=0x1b2a33,iron=0x2e454e,silver=0x98b4be,ivory=0xcbcdbd;
 const glass=0x254356,el=0xf2b32e,teal=0x148092,pi=Math.PI,half=pi*.5;
 // The service road crosses the grade between the dorms and the gate.
 // The white edges and broken amber centreline follow the actual incline.
 const angle=-Math.atan2(.66,8),elev=z=>y+.66*(z+43)/8;
 for(const z of [-42.45,-35.55]){
   for(const [l,r] of [[-148.95,-132.1],[-125,-117],[-106,-99],[-91.1,-76.2],[-68,-55.2]])
     box((l+r)/2,elev(z)+.023,z,r-l,.017,.123,ivory,0,0,angle);
 }
 for(let i=0;i<20;i++){
   const x=-146+4.63*i;
   box(x,elev(-39)+.024,-39,2.26,.013,.133,el,0,0,angle);
 }
 for(const u of [-129,-112,-95,-72])for(let j=0;j<6;j++){
   const z=-41.86+1.144*j;
   box(u,elev(z)+.027,z,3.91,.011,.416,ivory,0,0,angle);
 }
 // Twin inspection bays on the diagonal approach to the western gate.
 signpost(-134.17,b+3.441,-26.644,2.682,'西区检查场','W02   /   CHECKPOINT',0,'#99eef6');
 for(let j=0;j<3;j++)box(-136.695+j*2.39,b+2.082,-26.887,.104,2.05,.061,iron);
 for(const v of [-31.962,-17.348]){
   box(-137.375,b+4.581,v,21.54,.47,.159,teal);
   for(const u of [-142.33,-132.28])box(u,b+4.354,v,3.368,.072,.217,white);
 }
 for(const u of [-147.45,-137.21,-127.25]){
   for(const z of [-31.2,-24.4,-18.1]){
     box(u,b+1.664,z,.431,.336,.431,el);
     box(u,b+4.26,z,.555,.755,.553,iron);
   }
   box(u,b+5.034,-24.666,.209,.19,14.69,silver);
 }
 for(const u of [-142.33,-132.28]){
   patch(u,b,-24,12.38,22.6);
   for(const s of [-1,1]){
     box(u+s*3.62,b+.016,-23.185,.086,.011,16.45,el);
     for(let j=0;j<5;j++)box(u+s*2.81,b+.018,-29.4+2.939*j,1.62,.011,.096,ivory);
   }
   for(const v of [-27.1,-19.46]){
     box(u,b+4.405,v,9.617,.447,.176,iron);
     box(u,b+4.162,v,3.035,.057,.168,white);
   }
   for(let i=0;i<7;i++)box(u,b+4.995,-30.58+i*1.996,5.966,.078,1.8,glass);
 }
 // The interrupted centre stripe follows the turn towards the checkpoint.
 for(const f of [-1,1]){
   const a=[-146,b+.023,-5.03+f*3.94],c=[-131,b+.023,-5.03+f*3.94],t=[-103,b+.023,-20.5+f*3.94];
   beam(a,c,.088,el,.019);beam(c,t,.088,el,.019);
 }
 for(let i=0;i<8;i++)box(-129+3.472*i,b+.015,-6.14-1.918*i,2.515,.016,.112,ivory,.504);
 for(let i=0;i<8;i++)box(-106.46+i*.791,b+.016,-15.6,.369,.012,2.15,ivory);
 // Motor pool and short wheelbase service vans.
 for(const [x,z,c,g=y] of cars){
   patch(x,g,z,7.14,3.89);
   const B=(a,h,t,w,v,d,m,ry=0,rz=0)=>box(x+a,g+h,z+t,w,v,d,m,ry,rz);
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
       cyl(x+a,g+.42,z+j*.986,.416,.263,0x131e25,12,0,half);
       cyl(x+a,g+.42,z+j*1.124,.239,.048,silver,10,0,half);
       cyl(x+a,g+.42,z+j*1.154,.12,.024,iron,8,0,half);
     }
   }
 }
 // Raised housing blocks share a continuous walking level with the
 // courtyard. Only the solid service cores reach the pavement below.
 const up=-4.4;
 for(const [x,z,w,d] of [[-135,-78,12,24],[-131,-58.5,10,11]]){
   patch(x,y,z,w*1.24,d*1.19);
   box(x,up-.122,z,w+.08,.108,d+.08,teal);
   box(x,-.921,z,w+.44,.135,d+.44,iron);
   for(const sign of [-1,1]){
     box(x+sign*(w/2+.13),-.727,z,.178,.231,d+.38,silver);
     box(x,-.727,z+sign*(d/2+.13),w+.14,.231,.178,silver);
   }
   for(let i=0;i<3;i++){
     box(x-1.712+i*1.71,-.458,z,1.235,.87,2.12,iron);
     box(x-1.712+i*1.71,-.075,z,1.296,.182,2.19,silver);
   }
 }
 for(const [x,n,s] of [[-141.05,-90,-66],[-136.05,-64,-53]]){
   const count=Math.round((s-n)/3.45);
   for(let j=0;j<count;j++){
     const z=n+(j+.5)*(s-n)/count;
     box(x,up+1.73,z,.112,1.602,2.732,black);
     box(x-.061,up+1.73,z,.03,1.467,2.585,glass);
     box(x-.087,up+1.73,z,.048,1.57,.076,silver);
     box(x-.15,up+2.605,z,.612,.089,2.884,teal);
   }
 }
 for(const [x,n,s] of [[-129,-90,-80.65],[-129,-77.35,-66],[-126,-64,-58.8],[-126,-55.8,-53]]){
   box(x,up+.853,(n+s)/2,.244,.23,s-n,teal);
   const count=Math.ceil((s-n)/3.3);
   for(let j=0;j<=count;j++)
     box(x-.092,up+1.846,n+.046+(s-n-.092)*j/count,.133,1.72,.098,iron);
   box(x+.123,up+2.846,(n+s)/2,.632,.144,s-n,iron);
 }
 for(const z of [-86.27,-71.71,-57.3]){
   const x=z===-57.3?-134.62:-139.68;
   box(x,up+.684,z-1.036,1.078,.2,.639,ivory);
   box(x,up+.627,z+.652,1.567,.126,2.162,teal);
   box(x-.743,up+1.625,z,.054,.612,1.236,black);
 }
 for(const z of [-86.8,-79,-70.41,-58.3]){
   const x=z>-66?-130.21:-133.59;
   for(const h of [up-.242,-1.17]){
     box(x,h,z,2.263,.099,.267,iron);
     box(x,h-.057,z,2.128,.026,.178,white);
   }
 }
 for(const z of [-80.65,-77.35])box(-127,up-.11,z,4,.214,.135,teal);
 for(const [x,z,w,a,title,sub] of [[-128.88,-84.25,3.67,half,'宿舍西翼','06    /    WEST'],
     [-126.79,-52.96,1.39,0,'07','SOUTH'],[-132.15,-90.036,3.13,pi,'宿舍楼','06    /    NORTH']]){
   box(x,up+(a===half?.519:1.41),z,w+.104,.957,.08,iron,a);
   signpost(x+.052*Math.sin(a),up+(a===half?.519:1.41),z+.052*Math.cos(a),w,title,sub,a,'#ffe5a5');
 }
 for(const z of [-100.12,-96.39,-92.65])box(-131.88,y+.022,z,6.13,.012,.113,ivory);
 for(const v of [-55.99,-49.98])box(-82.65,y+3.326,v,5.29,.114,.12,teal);
 box(-80.375,y+1.82,-52.15,.05,1.56,.094,iron);
 box(-84.37,y+1.366,-52.61,.124,1.07,2.28,black);
 K.sign(-84.288,y+1.441,-52.61,2.03,.847,D.screen,half);
 signpost(-80.324,y+2.81,-52.85,2.08,'西区值班室','MOTOR POOL',half,'#84e7fe');
 for(const [x,z,l,h,horizontal] of [[-136,-79,20,y,true],[-135.8,-101.51,21,y,true],[-113.8,-53,17,y,true],
   [-80.5,-48.4,13,y,true],[-111,-56.7,10,y,false],
   [-100.5,-26,23,b,false],[-77,9,40,b,false]]){
   const n=Math.ceil(l/4.5);
   for(let i=0;i<n;i++){
     const q=((i+.5)/n-.5)*l;
     box(x+(horizontal?q:0),h+.013,z+(horizontal?0:q),horizontal?2.2:.124,.014,horizontal?.12:2.21,ivory);
   }
 }
 for(const x of [-81.56,-72.44])for(const [l,r] of [[-13,-4.5],[.5,30]])
   box(x,b+.016,(l+r)*.5,.121,.009,r-l,el);
 for(const [x,z,w,d] of units){
   const g=z<-40?y:b;
   box(x,g+2.88,z,w+.047,.37,d+.047,teal);
   const right=x+w*.5;
   box(right+.04,g+1.302,z,.09,2.65,Math.min(4,d-.65),iron);
   box(right+.12,g+2.52,z,.35,.069,1.76,white);
   for(let j=0;j<6;j++)box(right+.095,g+.21+j*.38,z,.04,.049,Math.min(4,d-.65),silver);
   for(const f of [-1,1])box(right+.13,g+.686,z+f*1.42,.17,1.38,.18,el);
 }
 for(const [x,z] of [[-126.2,-90.76],[-115.7,-60.21],[-122,-48],[-136,-48],[-109,-31],[-90,-15]]){
   const g=z<-40?y:b;
   G.palm(x,g,z,6.37);patch(x,g,z,5.12,5.5);
 }
 for(const [x,z,top,yaw] of [[-125.32,-78.96,y,-half],[-111,-62.12,y,0]]){
   if(!yaw)for(const x0 of [x-3.753,x+3.753])box(x0,top+1.907,z,.174,3.81,.172,iron);
   if(!yaw)box(x,top+3.68,z,7.548,.39,.172,iron);
   box(x,top+(yaw?3.09:3.67),z,yaw?.19:4,yaw?.68:.94,yaw?3.28:.19,iron);
   signpost(x+(yaw?-.14:0),top+(yaw?3.087:3.68),z+(yaw?0:.14),yaw?2.91:3.71,'宿舍楼',yaw?'RESIDENCE   /   WEST':'RESIDENCE   /   SOUTH',yaw,'#98e3ff');
 }
 for(const s of [-1,1])beam([-77+s*4.5,b+.045,30],[-64+s*4.5,b+.045,44],.09,el);
 for(const v of [-17.8,16.7]){
   beam([-81.36,b+5.81,v],[-79.11,b+6.47,v],.166,silver);
   box(-79.16,b+6.42,v,.821,.161,.43,black);
   box(-79.16,b+6.31,v,.683,.067,.311,white);
 }
 for(const d of [-1,1]){
   const v=-22+d*.874;
   signpost(-100.5,b+5.568,v,4.47,'西大门','W1   /   WEST GATE',d<0?pi:0,'#6de7ec');
   for(const j of [-1,1]){
     box(-100.5+j*4.42,b+5.595,v,1.439,.101,.027,white);
     box(-100.5+j*5.6,b+2.82,v-d*.274,.233,1.882,.051,amber);
   }
   box(-63,b+.015,-2+d*1.396,17.846,.014,.083,el);
 }
 signpost(-53.221,y-1.19,-48.123,3.16,'浮力 →','H2   /   ENTRANCE',-half,'#7ee5ff');
 for(let j=0;j<6;j++)box(-63.52,-10.583,-55.031+j*.798,3.38,.015,.317,ivory);
 for(const z of [-55.53,-50.47])box(-57.19,-10.582,z,7.91,.012,.106,el);
 for(const x of [-65.5,-61.5])box(x,-10.581,-57.932,.139,.013,3.936,el);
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

function paintWaterfront(K,G,D,lawns,vans,cars){
 const {T,box,beam,rod,mesh,mobile}=K,{cyl,white,blue,signpost,patch}=D;
 const pi=Math.PI,half=pi/2,y=-7.34,marine=0x196573,ink=0x243c49,ivory=0xd8e2db,
   yellow=0xf2b23d,glass=0x45b4be,stone=0xbcc6bc;
 // Recessed shutters under the loading lip. Leave the east and south
 // approaches open and keep the glazed H3 entrance on the existing grade.
 for(const [i,x] of [-37.65,-30.24].entries()){
   box(x,y+1.938,29.51,6.039,3.889,.177,ink);
   box(x,y+1.749,29.636,5.595,3.478,.092,0x647682);
   for(let j=1;j<=12;j++)box(x,y+.262*j,29.703,5.518,.023,.038,0x44535b);
   for(const d of [-1,1]){
     box(x+d*2.65,y+1.92,29.737,.093,3.751,.103,0x9aadb6);
     box(x+d*2.18,y+3.96,30.979,.092,.193,3.133,ink);
     beam([x+d*2.18,y+4.465,32.56],[x+d*2.18,y+5.667,29.37],.052,ink);
   }
   box(x,y+4.061,31.579,2.977,.115,.28,ink);
   box(x,y+3.99,31.579,2.68,.04,.173,white);
   box(x,y+1.737,29.76,5.584,.556,.079,marine);
   signpost(x,y+1.764,29.821,2.044,'H3  /  0'+(i+1),'CARGO   •   SOUTH',0,'#8afafa');
   for(const d of [-1,1])box(x+d*2.61,y+.021,32.46,.112,.013,5.69,yellow);
   for(let j=0;j<8;j++)box(x-2.368+.677*j,y+.024,35.274,.291,.022,.622,yellow,-.58);
 }
 box(-33.978,y+4.018,32.71,15.857,.218,.196,marine);
 box(-33.978,y+4.142,32.723,15.887,.07,.226,ivory);
 for(let j=0;j<6;j++)box(-40.153+j*2.58,y+.024,37.6,1.603,.019,.099,ivory);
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
 for(const [x,z,w,d] of lawns){
   patch(x,y,z,w*1.7,d*2);
   box(x,y+.62,z,w+.037,.096,d+.037,stone);
   box(x,y+.68,z,w-.238,.074,d-.265,0x435b37);
   G.palm(x,y+.656,z,5.14+(x<0?1.19:0));G.hedge(x,y+.677,z,w-.189,d-.24,.411);
   for(const a of [-1,1])G.bush(x+(w>d?a*w*.32:0),y+.75,z+(w>d?0:a*d*.3),.965,a<0);
 }
 for(const p of vans)drawTransport(K,D,p[0],y,p[1],p[2],p[3]);
 for(const [x,z] of cars)drawTransport(K,D,x,y,z,4.42,1.98,true);
 const grass=K.tile(0x708855,1,1,2);
 for(const [x,z,w,d] of [[-16,48.5,10.7,3.4],[-10,62.6,11.47,7.45],[6.3,69.9,7,4],[23,45,13.2,3.91],
     [11,51,5.62,7.96],[13.58,58.87,13.65,3.2],[27.32,49.3,4,6.1]]){
   box(x,y+.007,z,w,.025,d,grass);
   for(const a of [-1,1])box(x,y+.035,z+d*.5*a,w,.066,.123,stone);
 }
 // Broken lanes leave the fountain, one towards the port and one
 // towards the garden stairs on the near side of the viaduct.
 for(const [x,z,u,v,c] of [[-46,42.5,-24,42.5,yellow],[-23.6,42.5,-13,42.5,yellow],[-12.9,42.5,-7.5,35.2,marine],
       [-18.2,31,-18.2,35.8,marine],[-7.52,35.19,3.41,43.93,marine],[3.41,43.9,3.41,54.85,marine],
       [3.41,54.85,22.7,54.85,marine],[22.7,54.85,24.68,55.79,yellow],[32.1,47.41,37,40.12,yellow],
       [-21.97,42.5,-21.97,54.2,marine],[-21.97,54.21,-25.1,54.21,marine]]){
   const dx=u-x,dz=v-z,angle=Math.atan2(dx,dz);
   box((x+u)*.5,y+.017,(z+v)*.5,.142,.019,Math.hypot(dx,dz),c,angle);
   for(const t of [.42,.8])for(const s of [-1,1]){
     const a=angle+s*.774;
     box(x+t*dx-Math.sin(a)*.339,y+.026,z+t*dz-Math.cos(a)*.339,.135,.014,.746,c,a);
   }
 }
 for(const [x,z,name,sub,yaw] of [[-24,46.92,'←  码头','PIER   /   03',half],[8.6,46.86,'←  上桥','EAST LIFT BRIDGE',pi],
       [21.1,44.77,'←  黑室','H4    /    NE',pi],[-25.7,41.23,'离心   →','H3   /   WEST',half]]){
   box(x,y+1.27,z,.139,2.54,.139,ink);
   for(const a of [yaw,yaw+pi]){
     box(x,y+2.72,z,3.46,.844,.1,ink,a);
     signpost(x+.068*Math.sin(a),y+2.72,z+.068*Math.cos(a),3.32,a===yaw?name:name.replace(/[←→]/g,c=>c==='←'?'→':'←'),sub,a,'#ffcb5b');
   }
 }
 for(let j=0;j<9;j++)box(-23.9+j*2.27,y+.022,42.66,1.06,.016,.105,ivory);
 // Kerbed asphalt ramp into the south face of the centrifuge.
 for(const i of [-1,1]){
   const th=Math.atan(.1);
   box(-46+i*.114,-6.71,35,.068,.014,12.02,yellow,0,0,th);
   box(-46+i*1.84,-6.689,35,.185,.101,12.05,stone,0,0,th);
   box(-46+i*2.8,-7.13,35,1.63,.958,11.88,0x5a7180,0,0,th);
   if(i===1)box(-43.164,y+.411,34.65,1.64,.82,10.62,0x516171,0,0,th);
   box(-46+i*2.84,-6.634,35,1.66,.102,11.91,stone,0,0,th);
   for(let j=0;j<5;j++){
     const z=30.69+j*2.16;
     G.hedge(-46+i*2.84,-6.2-(z-30)*.1,z,1.31,2.08,.75);
     if(j===1||j===4)G.palm(-46+i*3.03,-6.38-(z-30)*.1,z,4.33+j*.461);
   }
 }
 for(const z of [32.36,37.96])for(const d of [-1,1]){
   const x=-46+d*.976;
   for(const i of [-1,1])beam([x+i*.4,-6.14-(z-29)*.1+.043,z],[x,-6.14-(z-29.72)*.1+.043,z-.72],.083,ivory,.027);
 }
}

function paintEastShore(K,G,D,T){
 const {box}=K,{signpost,white}=D,b=-7.34,pi=Math.PI;
 for(const s of [-1,1])box(37+s*3.32,b+.013,39.956,.139,.016,.763,0xf4b232);
 for(const x of [33.55,40.45])box(x,-4.977,30.99,.137,.019,3.96,0xf1af2f);
 for(const i of [-1,1]){
   // Match the centre marks on the turn to both straight approaches.
   const lane=[T.point(i*.35,-61),[96.46,7.41+i*.436],[98.59,7.87+i*.45],
     [101.51,9.81+i*.46],[104.62,13.29+i*.469],[107,15.67+i*.48]];
   for(let j=1;j<lane.length;j++){
     const [x,z]=lane[j-1],[u,v]=lane[j];
     K.beam([x,-4.374,z],[u,-4.374,v],.087,0xeec361,.078);
   }
   box(111.98+i*3.31,-4.384,35.73,.11,.016,7.4,0xf0bd63);
   const [x,z]=T.point(i*4.21,-61);
   box(x,-7.67,z,.86,6.21,.92,0x596778,pi/4);
   box(x,-5.71,z,1.2,.46,1.4,0x364558,pi/4);
 }
 for(let i=0;i<4;i++)box(102.42+i*.731,-4.374,9.53+i*.822,2.21,.023,.24,0xeddba4,pi/4);
 box(108.07,-3.12,40.88,.113,2.64,.113,0x405567);
 signpost(108.07,-1.73,40.88,2.95,'上层栈台','SOUTH BERTH   /   02',pi,'#ffc657');
 // Complete the concrete return above the garden-side door.
 box(61,2.27,24.5,.193,3.53,5.21,0x9babad);
 box(61.114,2.79,24.5,.072,.312,5.21,0x1d6538);
 box(61.079,.67,24.5,.477,.183,5.42,0x51606a);
 signpost(61.226,.034,24.51,3.96,'↑   黑室','H4    /    WEST',pi/2,'#9dfa91');
 signpost(60.774,.034,24.51,4.065,'← 东区吊桥    花园 →','EAST BRIDGE   /   GARDEN',-pi/2,'#9ee2ed');
 signpost(37,.039,33.233,4.29,'黑室 · 正门','H4    /    ENTRY',0,'#9dfa91');
 signpost(37,.039,32.777,4.29,'花园   ↑','GARDEN    /    SOUTH',pi,'#9feaaf');
 for(const s of [-1,1]){
   const x=37+s*4.27,z=24.5+s*2.67;
   for(const [a,v,w,d] of [[x,33,.285,.36],[61,z,.44,.363]]){
     box(a,-4.92,v,w+.193,.83,d+.16,0x21343c);
     box(a,-4.6,v,w+.22,.146,d+.19,0xf8b24e);
     box(a,-2.53,v,w+.023,3.87,d+.037,0x2c815e);
     box(a,-2.04,v,w+.035,1.7,d+.047,0x96ebae);
   }
   box(37+s*3.206,.07,32.806,1.612,.109,.033,white);
   box(37+s*3.206,.07,33.204,1.612,.109,.033,0x7ddd7a);
 }
 for(const x of [37])for(let i=0;i<7;i++)
   box(x-2.26+i*.753,b+.016,41.01,.465,.015,2.131,0xbbcbcb);
}

// Shared trailer profile for the service lane and the garden.
function drawTransport(K,D,x,y,z,w,d,car=false){
 const {box,mesh,T}=K;
 const l=Math.max(w,d),along=w>d,r=along?0:Math.PI*.5,side=Math.min(w,d)*.5;
 const dark=0x1f2a33,steel=0x536774,glass=0x233d4b,white=0xd7dfe0,blue=0x23508d;
 const B=(a,h,t,width,high,deep,col,roll=0)=>
   box(x+(along?a:t),y+h,z+(along?t:-a),width,high,deep,col,r,roll);
 D.patch(x,y,z,w*1.29,d*1.42);
 B(0,.43,0,l-.16,.46,side*1.73,dark);
 if(car){
   B(0,.782,0,l,.541,side*2,0x364452);
   B(-.25,1.281,0,2.64,.542,1.81,glass);
   B(-.25,1.598,0,2.61,.086,1.87,steel);
   B(1.135,1.264,0,.34,.62,1.78,glass,.39);
   B(-.27,1.31,0,.087,.596,1.88,dark);
 }else{
   B(0,1.938,0,l,2.59,side*2,white);
   B(0,.858,0,l+.06,.36,side*2+.067,steel);
   B(0,3.205,0,l+.026,.127,side*2+.058,steel);
   for(const i of [-1,1]){
     B(0,1.248,i*(side+.009),l,.33,.024,blue);
     for(const j of [-1,1]){
       B(j*(l/2-.071),2.05,i*(side+.021),.14,2.16,.062,steel);
       B(j*.49,2.096,i*(side+.038),.932,.932,.031,blue,Math.PI/4);
       B(j*.49,2.096,i*(side+.062),.423,.423,.031,white,Math.PI/4);
       B(j*(l/2+.016),2.03,i*side*.526,.042,2.071,.047,steel);
     }
     B(i*(l/2+.016),1.993,0,.039,2.25,.036,dark);
     B(i*(l/2+.039),2.97,0,.034,.088,side*1.698,blue);
   }
 }
 for(const s of [-1,1]){
   B(-l/2,.795,s*side*.75,.129,.13,.238,D.red);
   B(l/2,.795,s*side*.75,.129,.13,.238,D.white);
   for(const a of car?[-1.36,1.36]:[-l*.36,-l*.23,l*.312]){
     const rim=s*side*.918;
     for(const [rad,dep,delta,col] of [[.415,.271,0,0x1a2529],[.217,.293,.029,steel]])
       mesh(new T.CylinderGeometry(rad,rad,dep,12),col,x+(along?a:rim+s*delta),y+.409,z+(along?rim+s*delta:-a),r,0,Math.PI/2);
   }
 }
}

function paintHarbourLine(K,D,cable){
 const {box,beam,rod}=K,{x,z,u,v,y,height}=cable;
 const a=Math.atan2(u-x,v-z),c=Math.cos(a),s=Math.sin(a),gold=0xf8ae26,black=0x202e39;
 for(const [px,pz,dir] of [[x,z,1],[u,v,-1]]){
   for(const side of [-1,1]){
     const foot=[px+1.05*side*c,y+.11,pz-1.05*side*s];
     beam(foot,[px+side*.25*c,y+2.96,pz-side*.25*s],.152,gold);
     box(foot[0],y+.087,foot[2],.35,.19,.55,black,a);
   }
   box(px,y+2.94,pz,1.34,.21,.33,gold,a);
   box(px,y+2.76,pz,.39,.24,.46,black,a);
   box(px,y+2.53,pz,.33,.19,.36,D.amber,a);
   for(let i=0;i<3;i++)for(const side of [-1,1]){
     const q=.48+i*.43;
     box(px-dir*q*s+side*.255*c,y+.015,pz-dir*q*c-side*.255*s,.64,.016,.088,
       i===0?D.white:gold,a+side*dir*.49);
   }
   D.signpost(px-dir*.197*s,y+3.136,pz-dir*.197*c,2.43,dir>0?'码头  ↑':'发射区  ↑',
     dir>0?'PIER   /   ZIP LINE':'LAUNCH   /   ZIP LINE',dir>0?a+Math.PI:a,'#ffcb53');
 }
 const point=t=>[x+(u-x)*t,height(t)+2.52,z+(v-z)*t];
 for(let i=0;i<14;i++)rod(point(i/14),point((i+1)/14),.043,0xd38a17);
}

function paintRailway(K,G,D,edges,fractures,{profile,towers,landing,booth}){
 const {T,box,beam,rod,mesh,mobile}=K;
 const {white,amber,red,signpost}=D,F=-7.34,U=-3.74;
 const steel=0x677986,pale=0xe9ebe9,ink=0x263541,metal=0xa8b7bf,navy=0x28477a,
   blue=0x155988,gold=0xe8b22b,rust=0x9d5527,black=0x171e24,pi=Math.PI;
 const span=brokenTrackHalfWidth;
 // Carry the road's flared landing out over the two concrete bearings.
 // These lips follow the very same bevels as the walkable floor and rails.
 const deckY=profile[0][2];
 for(const i of [-1,1]){
   for(let j=1;j<landing.length;j++){
     const [q,t]=landing[j-1],[u,v]=landing[j];
     beam([i*(q-.09),deckY-.214,t],[i*(u-.09),deckY-.214,v],.214,ink,.54);
   }
   box(i*5.17,deckY-3.68,-56.5,1.16,6.38,1.73,steel);
   box(i*5.17,deckY-.647,-56.5,2.18,.58,2.54,ink);
   for(let j=0;j<5;j++)box(i*5.55,deckY+.018,-57.91+j*.69,.948,.019,.166,j%2?black:gold,i*.491);
 }
 // The continuous gauge rolls down onto the slumped slab. Only the
 // outer sheeting buckles. The walking and ballistics planes coincide.
 for(const [n,s,a,b,w] of profile){
   const theta=Math.atan2(a-b,s-n),length=Math.hypot(b-a,s-n);
   const broken=w===span;
   const strip=(x,y,d,high,c,offset=.5,span=length)=>
     box(x,a+(b-a)*offset+y,n+(s-n)*offset,d,high,span,c,0,0,theta);
   strip(0,-.38,w*2-.11,.36,0x5c6870);
   strip(0,.005,3.4,.016,0x35414e);
   strip(0,.016,.45,.013,navy);
   const m=Math.ceil(length/3.24);
   for(const i of [-1,1]){
     for(const [x,r,col] of [[.36,.14,pale],[.54,.08,metal],[1.57,.11,black],[w-.59,.095,gold]]){
       strip(i*x,.026,r,.022,col);
     }
     if(n!==-61&&!broken)strip(i*(w-.12),-.215,.26,.57,ink);
     for(let j=0;j<m;j++){
       const t=(j+.5)/m;
       strip(i*(1.7+w)*.5,.009,w-1.734,.021,!broken?(j%6?pale:0xd6deda):[0x939fa5,0xacaca9,0x8495a1][(j+(i>0?1:0))%3],t,length/m-.041);
       if(!mobile||j%2===0)strip(i*1.45,.018,.569,.021,steel,t,.284);
        if(broken){
          const p=n+t*(s-n),y=a+(b-a)*t;
          const crack=[[i*1.706,y+.027,p],[i*2.27,y+.055,p-.17],[i*2.54,y+.026,p+.17],[i*span,y+.02,p+.37]];
          for(const pt of crack)pt[1]=y+.032+(pt[2]-p)*(b-a)/(s-n);
          for(let k=1;k<crack.length;k++)beam(crack[k-1],crack[k],.032,ink,.019);
        }
     }
   }
 }
 // Steel expansion joints cover the four changes of grade without
 // raising the collision plane or obstructing the running surface.
 for(const [n,s,a,b,w] of profile)if(w===span){
   for(const i of [-1,1])box(i*(span+.64)/2,a+.012,n,span-.64,.026,.103,ink);
   if(s===railBreak.end)for(const i of [-1,1])box(i*(span+.64)/2,b+.012,s,span-.64,.026,.103,ink);
 }
 // Fractured ribs, loose reinforcing bars and pieces of the collapsed
 // deck. Supporting polygons are generated alongside the walkable track.
 for(const [j,f] of fractures.entries()){
   const {n,s,x,u,v,y,rise,dir,left,right}=f;
   const h=z=>y+rise*(z-n)/(s-n);
   const a=[u,h(n+left)-.12,n+left],b=[v,h(s-right)-.12,s-right];
   beam(a,b,.184,j%4?steel:metal,.239);
   beam([x,h(n)+.012,n],[u,h(n+left)+.012,n+left],.041,black);
   if(j%3!==2){
     const q=(u+v)/2,z=(n+s)/2;
     box(q+dir*.36,h(z)-.87,z,1.68,.585,(s-n)*.84,steel,.13*dir,-dir*(.61+.21*(j%4)),j%2?.27:-.235);
     beam(a,[q+dir*.941,h(z)-2.59,s+.39],.184,ink);
     if(!mobile)beam([x,h(n)-.24,n+.24],[q,h(z)-1.19,s-.29],.165,0x755543);
   }
   for(let r=0;r<(mobile?2:4);r++){
     const t=(r+.31)/4,z=a[2]+t*(b[2]-a[2]),q=u+t*(v-u),z2=z+.194*r-.258;
     const mid=[q+dir*(.25+.058*j%1),h(z)-.241-.067*r,z2];
     beam([q,h(z)-.129,z],mid,.047,r%2?ink:rust);
     beam(mid,[mid[0]+dir*(.19+.051*r),mid[1]-.42-(r+j)%3*.37,z2+.16],.047,rust);
   }
   if(j%2===1)for(let m=0;m<3;m++){
     const z=n+.336+m*.192;
     box(x-dir*(.13+m*.176),h(z)+.065,z,.228,.129,.321,m?steel:ink,m*.6,m*.15,.17);
   }
 }
 {
   const r=.27,low=U-1.68;
   const drum=(dist,rad,len,m)=>mesh(new T.CylinderGeometry(rad,rad,len,mobile?12:22),m,
     -4.12+dist*Math.sin(r),low+.715,railBreak.center-.05+dist*Math.cos(r),r,0,pi/2);
   drum(0,.719,2.52,0xd5dddd);
   for(const i of [-1,1]){
     drum(i*.84,.733,.137,blue);drum(i*1.237,.756,.122,steel);
     drum(i*1.31,.593,.063,pale);drum(i*1.35,.245,.053,ink);drum(i*1.383,.172,.028,metal);
   }
 }
 // Dark stripe under the broken rail and the yellow access gate.
 for(const k of [7,11]){
   box(-5.934,U+.58,k,.164,1.29,.159,gold);
   box(-5.934,U+1.249,k,.193,.109,.194,white);
   box(-5.934,U+.795,k,.176,.192,.176,black);
 }
 for(let i=0;i<6;i++)box(-5.691,U+.041,7.46+i*.625,.464,.018,.18,gold,.51);
 // Cable-stayed lift bridge. The tilted frames are visible on the
 // approach from the assembly plant as well as from the launch pad.
 for(const [z,h,dir] of towers){
   for(const i of [-1,1]){
     const x=i*4.5,cap=[i*5.48,h+12.92,z+3.84*dir];
     beam([x,h+.09,z],cap,.648,gold,.91);
     beam([i*5.03,h+1.39,z-dir*.06],[i*5.72,h+12.92,z+dir*3.93],.195,pale);
     box(i*4.98,h-2.14,z,1.35,5.13,2.42,ink);
     box(i*5.29,h-5.57,z,1.66,4.13,3.14,steel);
     box(i*5.16,h+.15,z,1.01,2.6,1.17,gold);
     for(let j=1;j<=5;j++){
       const dz=j*1.86,ground=-4.4+Math.min(1,Math.max(0,(z+dir*dz+47)/16))*.66;
       rod([cap[0],cap[1]-j*.42,cap[2]-j*dir*.14],[i*4.98,ground,z+dir*dz],.056,ink);
     }
     rod(cap,[i*4.88,h+.17,z-dir*4.23],.093,steel);
     box(cap[0],cap[1],cap[2],.72,.194,.7,red);
   }
   box(0,h+12.31,z+dir*3.62,11,.87,1.04,gold);
   box(0,h+11.78,z+dir*3.62,7.9,.16,.56,ink);
   box(0,h+11.66,z+dir*3.62,6.76,.115,.27,white);
 }
 for(const i of [-1,1]){
   box(4.43,U+1.957,booth+i*1.975,2.244,1.29,.048,0x203e53);
   box(4.443,U+2.677,booth+i*1.997,2.33,.073,.103,white);
 }
 box(3.126,U+1.96,booth,.086,1.286,3.34,0x1d394a);
 box(3.101,U+1.96,booth,.139,1.34,.082,metal);
 signpost(3.12,U+.968,booth,2.711,'东区吊桥','EAST   /   06',-pi/2,'#9edfff');
 for(const z of [-13.1,14.24,33.67,61.97]){
   box(0,U-.568,z,12.47,.31,.45,ink);
   for(const i of [-1,1]){
     const a=i*5.83;
     box(a,U+2.93,z,.156,6.08,.21,steel);
     beam([a,U+5.62,z],[a*.644,U+6.22,z],.15,ink);
     box(a*.709,U+6.01,z,1.446,.147,.394,ink);
     box(a*.709,U+5.927,z,1.22,.057,.31,white);
   }
 }
 drawTransport(K,D,-4.31,U,24.63,2.37,7.13);
 // Segmented steel crawler saddles with an open crown.
 for(const z of [17.5,45,61.08]){
   for(const d of [-1,1]){
     const x=4.57*d;
     box(x,U+1.13,z,1.08,2.26,1.68,ink);
     box(x,U+.45,z,1.193,.72,1.81,black);
     for(const s of [-1,1]){
       const p=t=>[d*4.37*Math.cos(t),U+2.32+4.37*Math.sin(t),z+s*.55];
       for(let j=0;j<6;j++)beam(p(j*.182),p((j+1)*.182),.423,black);
       beam(p(1.09),p(1.15),.451,gold);
     }
     for(let j=0;j<=6;j++)box(d*4.37*Math.cos(j*.18),U+2.32+4.37*Math.sin(j*.18),z,.382,.38,1.26,steel,0,j*.18*d);
     for(let j=0;j<3;j++)box(x,U+.73+j*.36,z-.854,.712,.124,.062,j?steel:gold);
   }
 }
 // Gantry shadows, lamps, recessed grilles and the red service gate.
 // Shadow under the continuous steel deck follows the real open portals.
 box(0,F+.013,20,11.99,.02,78.91,0x3a4e58);
 for(const i of [-1,1]){
   for(const x of [1.16,1.42]){
     const a=i*x;
     rod([a,U-.685,-17.8],[a,U-.685,43.67],.081,x<1.4?steel:0xd0963b);
   }
   for(let j=0;j<12;j++){
     const z=-17.3+5.4*j;
     box(i*3.08,F+.03,z,3.31,.014,.044,0x182a33);
     if(j%2===0)box(i*1.26,U-.79,z,.62,.095,.111,0x26343c);
   }
   for(const z of [5,19.73,31.64,37.48]){
     box(i*4.36,U-.814,z,1.04,.183,.196,0x934b21);
     box(i*4.36,U-.919,z,.813,.061,.156,amber);
   }
 }
 for(let j=0;j<14;j++){
   const z=-18+5.8*j;
   box(0,U-.67,z,11.96,.24,.418,0x394959);
   for(const i of [-1,1]){
     box(i*2.87,U-.83,z,2.44,.096,.338,ink);
     box(i*2.87,U-.901,z,2.24,.05,.236,z>32?amber:white);
     if(j%2===0)D.patch(i*2.87,F,z,4,4.5,D.pool);
   }
 }
 box(0,F+1.54,43.9,5.71,3.08,.126,black);
 for(let n=0;n<19;n++)box(-2.62+.29*n,F+1.53,43.76,.056,2.73,.074,steel);
 for(const h of [.27,1.28,2.88])box(0,F+h,43.71,5.55,.063,.093,steel);
 for(const d of [-1,1]){
   box(2.83*d,F+1.44,43.66,.107,2.81,.11,red);
   box(4.8*d,F+.036,21,.19,.046,39.6,0xedbb56);
 }
 signpost(0,F+2.53,43.561,2.83,'检修封闭','SERVICE    /    09',pi,'#ff7566');
 for(const [x,z,a,name,sub] of [[-5.7,16.56,-pi/2,'桥下通道  →','TUNNEL   /   01'],[-5.7,26.78,-pi/2,'←  水平试车间','TEST HALL   /   02'],
   [5.72,23.43,pi/2,'←  花园','GARDEN   /   01'],[-.88,30,-pi/2,'↑  发射区','LAUNCH   /   04']])
   signpost(x,F+2.11,z,2.44,name,sub,a,'#ffd278');
 for(const [x,z] of [[-13.43,34.1],[-10.45,49.92],[11.69,30.7],[9.82,35.41],[19,-10.83],[41.75,-7.5]]){
   box(x,F+.014,z,4.44,.02,4.94,0x658551);
   G.bush(x,F,z,1.8,true);
 }
 // Planted separator between the maintenance lane and the test stand.
 for(const z of [14,23.7,35.75,49.6,56.9]){
   const x=14;
   box(x,F+.013,z,3.36,.029,4.515,0x698054);
   G.hedge(x,F+.03,z,2.67,3.95,.61);
   if(z<15||z>51)G.bush(x-.19,F+.235,z+.77,1.18);
 }
 for(let z=8;z<58;z+=3.33)box(11.95,F+.021,z,.132,.014,1.82,pale);
 for(const [x,n,s] of [[-10,12,48],[9,9,39]])for(let z=n;z<s;z+=3.38)
   box(x,F+.02,z,.104,.02,1.67,0xffc652);
 for(const [x,z,line] of [[7.33,6,8],[13.4,-3,58]])for(let j=0;j<line;j+=3)
   box(x+j,F+.02,z,1.34,.02,.092,pale);
 for(let i=1;i<edges.length;i++){
   const [a,x]=edges[i-1],[b,u]=edges[i];
   for(const q of [-2.95,0,2.95])beam([x+q,F+.019,a],[u+q,F+.019,b],.041,q===0?pale:gold);
   for(const q of [-2.24,2.24])box(x+q,-9.31,a,1.15,3.48,1.15,ink);
 }
}
