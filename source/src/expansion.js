'use strict';
// Bake broad light pools and contact shadows for the laboratory interiors. All samples
// become vertex colours at load time. Door voids, glass and stair mouths stay
// open to light, even when they sit between two visibility groups.
function labLighting(plan){
 const groups=new Set(['blue','chamber','dock','back','blueExterior','darkExterior','fold','spin']);
 const cells=new Map(),key=(x,z)=>Math.floor(x*.5)*128+Math.floor(z*.5);
 function index(x1,z1,x2,z2,f){
   for(let i=Math.floor(x1*.5);i<=Math.floor(x2*.5);i++)
     for(let j=Math.floor(z1*.5);j<=Math.floor(z2*.5);j++){
       let c=cells.get(i*128+j);
       if(!c)cells.set(i*128+j,c={shapes:[],lights:[]});
       f(c);
     }
 }
 for(const b of plan.solids){
   if(!groups.has(b.group)||b.kind==='step'||b.style==='glass'||b.style==='window'||
      b.kind==='prop'&&(b.d<.36||b.w<.36||b.h-b.base<.4))continue;
   index(b.x1-1.23,b.z1-1.23,b.x2+1.23,b.z2+1.23,c=>c.shapes.push(b));
 }
 // Diffuse footprints of the ceiling banks and the floor uplights.
 function light(x,y,z,r,g,b,reach,height=reach){
   const v={x,y,z,r,g,b,xz:1/(reach*reach),vy:1/(height*height)};
   index(x-reach,z-reach,x+reach,z+reach,c=>c.lights.push(v));
 }
 for(const z of [-41.11,-39.16,-37.12]){
   light(30.91,-2.34,z,.14,.56,.62,2.58);
   light(32.97,-4.21,z,.02,.19,.24,3.42,2.74);
 }
 for(const z of [-42.91,-34.04,-30.59,-26.59]){
   light(35.74,-2.47,z,.62,.58,.59,3.21,3.83);
   light(35.74,1.29,z,.74,.69,.61,3.64,4.57);
 }
 for(const x of [25.62,29,32.19])light(x,-2.54,-25.675,1.31,.019,.018,3.56,3.93);
 light(34.67,-3.69,-27.96,1.78,.035,.007,3.17,3.88);
 light(37.13,.57,-30.81,1.2,.75,.09,1.99,2.43);
 light(28.51,.37,-25.71,.36,.66,.86,5.17,3.48);
 light(25.62,.32,-23.46,.91,.93,.86,3.1,2.92);
 for(const z of [-16.71,-13.78])for(const x of [40.36,44.06,47.76,51.46])light(x,2.68,z,.12,.38,.52,3.25,3.66);
 for(const x of [39.62,52.41])for(const z of [-34.6,-30.67,-26.73]){
   light(x,-2.27,z,.058,.19,.59,3.57,4.68);
   light(x,2.87,z,.25,.37,.85,4.58,5.98);
 }
 for(const x of [41.79,49.91])for(const z of [-32.83,-29.12])light(x,-7.68,z,.87,.85,1.46,2.22,2.84);
 for(const x of [42,50])light(x,2.14,-22.41,1.74,.038,.059,2.71,3.3);
 for(const z of [-32.71,-29.34])light(46,-5.02,z,.62,.64,1.27,3.04,3.2);
 for(const z of [-38.2,-24.09])for(const x of [41,46,51])light(x,-2.65,z,.13,.27,.48,4.66,5.37);
 light(41.36,-3.33,-14.61,1.72,.93,.41,4.04,4.87);
 light(35.73,-3.02,-21.69,.78,.75,.67,4.26,3.83);
 for(const x of [-50.61,-28.54]){
   for(const z of [4.97,9.5,16.23])light(x,-4.47,z,.54,.65,.78,3.2,4.44);
   light(x,-4.85,20.963,1.16,.032,.022,3.93,3.45);
   light(x,-1.07,14.12,.68,.63,.51,3.53,4);
 }
 for(const x of [-45.1,-39,-32.87]){
   light(x,-3.09,14,.29,.53,.58,4.86,5.22);
   light(x,-3.81,25.9,.19,.48,.69,4.06,4.38);
 }
 light(-21.73,-4.22,15.81,.28,.55,.68,5.93,4.99);
 light(-21.51,-1.47,13.92,.62,.57,.46,5.76,3.22);
 for(const x of [50.21,54,57.77,61.54])light(x,-1.96,-1.56,.38,.62,.67,3.66,4.61);
 for(const x of [62.32,66.27])light(x,-1.43,7.43,.89,.84,.64,4.36,4.88);
 for(const z of [5.41,8.21]){
   light(52.53,-.74,z,.68,.34,.1,2.65,3.47);
   light(56.28,1.58,z,.8,.39,.11,2.74,3.61);
 }
 function paint(p,n,color,out){
   const {x,y,z}=p,c=cells.get(key(x,z));
   if(!c){out.push(color.r,color.g,color.b);return}
   let occlusion=0;
   for(const b of c.shapes){
     // Skip the surface itself, including backing panels behind the face.
     if(n.x>.7&&b.x2<=x+.085||n.x<-.7&&b.x1>=x-.085||
        n.z>.7&&b.z2<=z+.085||n.z<-.7&&b.z1>=z-.085||
        n.y>.7&&b.h<=y+.085||n.y<-.7&&b.base>=y-.085)continue;
     const dx=Math.max(x-b.x2,b.x1-x,0),dy=Math.max(y-b.h,b.base-y,0),dz=Math.max(z-b.z2,b.z1-z,0);
     const r=dx*dx+dy*dy+dz*dz;
     if(r<1.5)occlusion=Math.max(occlusion,(1-r/1.5)**3*(b.kind==='prop'?.45:.49));
   }
   const inside=x>38&&x<54&&z> -39&&z< -23;
   const reception=x>24&&x<40&&y< -1.46&&z< -36;
   let r=inside?.42:reception?.38:.54,g=inside?.54:reception?.61:.57,b=inside?1:reception?.69:.61;
   if(z> -23&&z< -12&&y< -1.62&&x>29){r=.55;g=.52;b=.48}
   if(y> -1.39&&z> -23&&x<30){r=.94;g=.94;b=.92}
   for(const l of c.lights){
     const dx=l.x-x,dy=l.y-y,dz=l.z-z,d=(dx*dx+dz*dz)*l.xz+dy*dy*l.vy;
     if(d>=1)continue;
     const a=Math.min(1,Math.max(.16,.45+(dx*n.x+dy*n.y+dz*n.z)*.56))*(1-d)**2;
     r+=a*l.r;g+=a*l.g;b+=a*l.b;
   }
   const ao=1-occlusion;
   out.push(color.r*ao*r,color.g*ao*g,color.b*ao*b);
 }
 return {paint,groups};
}

// Shared, batched material library. The doors in each building line up with
// the collision cuts in createExpansion, including the stacked stair landings.
async function createExpansionScene(T,renderer,plan,north=null,progress=()=>{}){
 // Allow layout, pointer and progress events between CPU-heavy scenery jobs.
 let lastYield=performance.now();
 async function checkpoint(t){
   if(performance.now()-lastYield<18)return;
   await progress(t);
   lastYield=performance.now();
 }
 const scene=new T.Scene(),K=campusBuilder(T,scene,labLighting(plan)),G=createGardens(K);
 const {box,beam,mesh,sign,rod,tile,stamp,mat,layer,groups}=K;
 const pi=Math.PI,tau=pi*2,half=pi/2,{sin,cos}=Math;
 const steel=0x40515e,frame=0x14222e,iron=0x263641,silver=0xb6c3cc,gold=0xf3b329,orange=0xcd6420,
   navy=0x103b69,ice=0xe8f7fa,green=0x157741,teal=0x098a9d;
 const emit=color=>new T.MeshBasicMaterial({color}),white=emit(0xf2faff),blue=emit(0x50ccff),
   acid=emit(0x95ff90),amber=emit(0xffcc51),red=emit(0xff5243);
 const glass=mat(0x54869e,{transparent:true,opacity:.21,depthWrite:false,side:T.DoubleSide});
 const base={stone:0x9aabb5,slate:0x485862,freight:0x53616c,rest:0x544e47,lobby:0x445761,pit:0xa8b6c8,acoustic:0x28446e,grate:0x516887,
   pave:0x79828a,roof:0x40505d,gold:0x9b8263};
 const deck={};for(const key in base)deck[key]=tile(base[key],6,5,key==='pave'?4.8:key==='roof'?5:2.76);
 const wallColors={blue:0xa7bcca,lounge:0x2a434f,azure:0x184688,green:0xb1bfc1,balcony:0x9c7051,panel:0x8d9fab,
   apron:0x99a6ac,underpass:0x354759,facade:0xc2c9c6,gold:0xdfad48,dock:0x6b7d82,fence:0x737d82,plaza:0x46535d};
 const drinks=stamp((c,w,h)=>{
   const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#2dd1db');g.addColorStop(.42,'#ccffff');g.addColorStop(.425,'#ffb023');g.addColorStop(1,'#ec6121');
   c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='900 italic 74px Arial';c.fillText('SOL',21,212);
   c.fillRect(21,230,117,6);c.font='bold 15px Arial';c.fillText('ORBITAL  ENERGY',22,259);
 },192,352);
 const darkFloor=mat(0x18324c,{emissive:0x04101f});
 const labels=new Map();
 function plate(x,y,z,w,name,en,angle=0,col='#ffb632',ratio=4){
   const key=name+en+col;
   if(!labels.has(key))labels.set(key,stamp((c,w,h)=>{
     c.fillStyle='#0a1b28';c.fillRect(0,0,w,h);
     c.fillStyle=col;c.fillRect(0,0,16,h);c.fillRect(w-68,h-15,68,15);
     c.fillStyle='#f2faff';c.font='bold 72px "Microsoft YaHei"';c.fillText(name,44,83,w-74);
     c.fillStyle=col;c.font='bold 31px Arial';c.fillText(en,46,132,w-115);
   },640,160));
   sign(x,y,z,w,w/ratio,labels.get(key),angle);
 }
 const screen=stamp((c,w,h)=>{
   c.fillStyle='#05151e';c.fillRect(0,0,w,h);c.fillStyle='#126479';c.fillRect(0,0,w,26);
   c.fillStyle='#b0eeff';c.font='bold 14px monospace';c.fillText('ORBITAL   /   SIGNAL DIAGNOSTICS      03    LIVE',14,19);
   for(let j=0;j<4;j++){
     const y=37+j*52;c.strokeStyle='#176281';c.strokeRect(13,y,254,43);
     c.beginPath();for(let i=0;i<240;i++)c.lineTo(20+i,y+21+sin(i*.082+j)*10+cos(i*.72)*4);
     c.strokeStyle=j%2?'#9dfccb':'#56d1ff';c.stroke();
   }
   c.translate(389,137);c.strokeStyle='#5796c0';
   for(const r of [21,45,71,85]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
   for(let i=0;i<30;i++){c.fillRect(0,85,1.5,7);c.rotate(tau/30)}
   c.fillStyle='#46dea6';c.fillRect(-32,14,7,7);c.fillRect(39,-12,6,6);
 },512,256);
 const hazard=stamp((c,w,h)=>{
   c.fillStyle='#ffc422';c.fillRect(0,0,w,h);c.fillStyle='#212526';c.transform(1,0,-.66,1,0,0);
   for(let i=0;i<w+65;i+=24)c.fillRect(i,0,12,h);
 },384,64);hazard.map.wrapS=T.RepeatWrapping;hazard.transparent=false;hazard.depthWrite=true;
 const fade=(color,mid)=>stamp((c,w,h)=>{
   const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
   g.addColorStop(0,color);g.addColorStop(.53,mid);g.addColorStop(1,'#00000000');c.fillStyle=g;c.fillRect(0,0,w,h);
 },96,96);
 const shade=fade('#02060ada','#030c1387'),pool=fade('#bdecff43','#66cbff1c'),hot=fade('#ff47238f','#ff261732');
 const patch=(x,y,z,w,d,m=shade)=>mesh(new T.PlaneGeometry(w,d),m,x,y+.018,z,0,0,-half);
 const cyl=(x,y,z,r,h,m,n=24,a=0,b=0)=>mesh(new T.CylinderGeometry(r,r,h,n),m,x,y,z,0,a,b);
 const signpost=(x,y,z,w,name,en,a,c)=>{box(x,y,z,w+.12,w*.25+.1,.105,frame,a);plate(x+sin(a)*.06,y,z+cos(a)*.06,w,name,en,a,c)};
 function fence(x,z,u,v,y){
   const n=Math.ceil(Math.hypot(x-u,z-v)/1.52);
   for(let i=0;i<=n;i++){
     const px=x+(u-x)*i/n,pz=z+(v-z)*i/n;
     box(px,y+.51,pz,.056,1.06,.056,gold);box(px,y+.085,pz,.12,.17,.12,iron);
   }
   for(const a of [.53,1.03])beam([x,y+a,z],[u,y+a,v],a===1.03?.066:.042,gold);
 }
 function fixture(x,y,z,d=2.8,a=0){
   box(x,y-.085,z,d+.3,.16,.42,frame,a);box(x,y-.17,z,d,.03,.23,white,a);
 }
 const etched=privacyBand(K);
 function panel(b){
   const {x,z,w,d,base:y,style:s,group}=b;
   // Wall tops sit inside the landing, below the finish layer.
   const h=b.h-(group==='fold'&&b.kind==='wall'&&b.h<=0?.045:
     group==='blue'&&Math.abs(b.h-plan.rope.top)<.001?.026:0),H=h-y,long=w>d,l=long?w:d;
   const slab=(v,Y,t,length,height,thick,col)=>box(x+(long?v:t),Y,z+(long?t:v),long?length:thick,height,long?thick:length,col);
   if(s==='lintel'){
     slab(0,y+H/2,0,l,H,.22,steel);slab(0,y+.044,0,l,.104,.33,frame);
     for(const q of [-1,1])slab(q*(l/2+.005),y-1.4,0,.097,2.82,.31,frame);
     slab(0,y+.076,0,l*.64,.039,.37,white);return;
   }
   if(s==='window'||s==='glass'){
     const sill=s==='glass'?.16:.86;
     slab(0,y+sill/2,0,l,sill,.2,iron);
     if(!b.breakable)slab(0,y+(H+sill)/2-.33,0,l,H-sill-.66,.05,glass);
     slab(0,h-.33,0,l,.66,.2,steel);
     const n=Math.ceil(l/2.7);
     for(let i=0;i<=n;i++)slab((i/n-.5)*l,y+H/2,0,.076,H,.218,frame);
     if(!b.breakable)for(let i=0;i<n;i++){
       const t=((i+.5)/n-.5)*l;
       sign(x+(long?t:.03),y+1.27,z+(long?.03:t),l/n,.78,etched,long?0:half);
     }
     for(const k of [y+sill,h-.66])slab(0,k,0,l,.087,.24,frame);
     if(!b.breakable)slab(0,y+sill+.16,0,l,.035,.072,group==='blue'&&y<-4?red:blue);
     return;
   }
   const spin=group==='spin',stair=spin&&x> -24;
   const c=tile(spin&&s==='blue'?(stair?0xc4ced1:0xb4bec8):group==='dock'&&s==='gold'?0x717d7c:wallColors[s]??silver,2,2,s==='apron'||s==='facade'?6:4.2);
   slab(0,y+H/2,0,l,H,.18,c);
   slab(0,y+.106,0,l-.014,.212,.237,iron);
   let n=Math.ceil(l/2.6);
   for(let i=0;i<n;i++)slab((i/n-.5)*l,y+H/2,0,.028,H,.202,steel);
   if(s==='fence'||s==='plaza'){
     slab(0,h-.081,0,l,.16,.28,gold);
     return;
   }
   const band={green,blue:navy,azure:navy,balcony:0x623b30,gold:0x654515,dock:steel,panel:steel,facade:group==='road'&&x<0?navy:green}[s];
   if(band)for(let a=y;a<h-1.3;a+=4){
     slab(0,a+.93,0,l-.012,s==='facade'||s==='balcony'?1.62:spin?.146:.25,.214,group==='dock'&&s==='gold'?0x326548:spin&&a> -4?0x137988:band);
     if(a+3.5<h)slab(0,a+3.34,0,l-.012,spin?.16:.37,.213,spin&&a> -4?0x0a8599:band);
     if(a+3.97<h)slab(0,a+3.935,0,l-.016,.117,.26,frame);
   }
 }
 function crate(x,y,z,w,d,h,light){
   const m=light?0xced3d2:0x505e60,bar=light?0x909ea5:iron;
   box(x,y+h/2,z,w-.05,h-.08,d-.05,m);
   for(const f of [-1,1]){
     box(x,y+h/2+f*(h/2-.06),z,w,.114,d,bar);
     for(const u of [-1,1])box(x+f*(w/2-.052),y+h/2,z+u*(d/2-.063),.11,h,.135,bar);
     box(x+f*w*.31,y+h/2,z,.082,h,d+.008,bar);
     box(x,y+h*.58,z+f*d*.5,w*.24,.225,.03,frame);
     box(x,y+h*.61,z+f*(d*.5+.02),w*.17,.067,.03,silver);
     box(x+w*.4,y+.21,z+f*d*.5,.25,.086,.03,orange);
   }
   if(w>3.5)for(let i=-w/2+.3;i<w/2-.12;i+=.245)box(x+i,y+h/2,z,.074,h-.25,d,light?0xb7bdbc:0x384952);
   if(light&&w>1.75&&d>1.35&&h>1.52){
     // Twin access doors, corner latches and identification strip on both ends.
     for(const side of [-1,1]){
       const X=x+side*(w/2-.009),Y=y+h*.5;
       box(X,Y,z,.026,h-.33,d-.31,0x98a6ac);
       for(const f of [-1,1]){
         const mid=z+f*(d-.312)*.25;
         box(X+side*.017,Y,mid,.016,h-.392,(d-.4)*.5,0xbfcacb);
         for(const k of [-1,1])box(X+side*.03,Y+k*h*.254,mid,.024,.079,(d-.541)*.5,0xa6b1b3);
         const k=z+f*d*.218;
         box(X+side*.047,Y,k,.046,h-.227,.045,steel);
         for(const s of [-1,1])box(X+side*.056,Y+s*(h*.5-.227),k,.07,.155,.121,iron);
         box(X+side*.058,y+.597,k-f*.11,.069,.066,.29,0x754e2d);
         box(X+side*.054,y+.142,z+f*(d/2-.212),.071,.07,.177,orange);
       }
       box(X+side*.056,y+h-.514,z+side*d*.297,.055,.232,.294,0x293b48);
       for(let i=0;i<2;i++)box(X+side*.088,y+h-.491-i*.056,z+side*d*.297,.018,.017,.191,0xd4e7f2);
     }
   }
   patch(x,y,z,w*1.69,d*1.85);
 }
 function monitor(x,y,z,a=0,s=1){
   box(x,y+.24*s,z,.09,.46*s,.09,steel);
   box(x,y+.57*s,z,.96*s,.58*s,.08,frame,a);
   sign(x+.046*sin(a),y+.57*s,z+.046*cos(a),.899*s,.502*s,screen,a);
 }
 function desk(b){
   const {x,z,w,d,base:y,style:s}=b,t=s==='reception',long=w>d;
   const a=long?(z>10?0:pi):(x>50||x<0?-half:half);
   box(x,y+.416,z,w-.12,.82,d-.12,t?0x183e53:steel);
   box(x,y+.79,z,w,.105,d,t?silver:0x1a252e);
   box(x,y+.21,z,w-.075,.035,d-.075,t?blue:iron);
   if(t)box(x,y+.947,z,w*.91,.24,d*.88,navy);
   const count=Math.floor(Math.max(w,d)/1.42);
   for(let j=0;j<count;j++){
     const offset=(j-(count-1)/2)*1.39;
     monitor(x+(long?offset:0),y+(t?1.06:.835),z+(long?0:offset),a,t?.65:.84);
   }
   patch(x,y,z,1.66*w,1.58*d);
 }
 // A shared enamel transfer keeps the lettering readable from both sides.
 const cargoPanel=stamp((c,w,h)=>{
   const grad=c.createLinearGradient(0,0,w,h);
   grad.addColorStop(0,'#25568b');grad.addColorStop(.66,'#1874b8');grad.addColorStop(1,'#48b3df');
   c.fillStyle=grad;c.fillRect(0,0,w,h);
   for(let i=0;i<7;i++){
     c.fillStyle='#101c3528';c.fillRect(22+i*76,0,3,h);
     c.fillStyle='#9adbff32';c.fillRect(25+i*76,0,1,h);
   }
   c.fillStyle='#ddeaf2';
   for(let i=0;i<3;i++){
     const u=i*46-53;
     c.beginPath();c.moveTo(u,h);c.lineTo(u+101,-1);c.lineTo(u+131,-1);c.lineTo(u+30,h);c.fill();
   }
   c.font='italic 900 58px Arial';c.fillText('ORBIT',175,103);
   c.fillRect(182,112,174,3);
   c.font='bold 13px Arial';c.fillText('L O G I S T I C S     /     0 7',183,134);
   c.fillStyle='#ffe581';c.fillRect(431,20,67,8);
   c.fillStyle='#f7fcff';c.font='bold 10px Arial';c.fillText('GROUND OPS',431,44);
   c.fillStyle='#d4f3ff';c.fillRect(0,h-9,w,3);
 },512,168);
 cargoPanel.transparent=false;cargoPanel.side=T.FrontSide;cargoPanel.depthWrite=true;
 const paintedSide=mat(0xffffff,{map:cargoPanel.map});
 const cabinGlass=mat(0x173443,{emissive:0x091625});
 function truck(x,y,z,w,d,h){
   const left=x-w/2,right=x+w/2,b=d/2,roof=y+h-.034,halfCab=w*.142;
   const trailer=left+halfCab*2+.108,span=right-trailer-.07,mid=trailer+span*.5;
   const rim=0x788794,paint=0xdce3df,seal=0x1b2833,tyre=0x121c21;
   box(x,y+.595,z,w-.12,.37,d-.29,seal);
   box(x+.03,y+.916,z,w-.12,.243,d-.053,rim);
   box(mid,y+(h+1.008)*.5,z,span,h-1.076,d-.12,paint);
   box(mid,roof,z,span+.035,.063,d-.07,silver);
   // Taper the glazed cab toward its roof, leaving a lip above the windshield.
   const cab=left+halfCab;
   box(cab,y+1.02,z,2*halfCab-.065,.77,d-.32,paint);
   const nose=new T.Shape();
   nose.moveTo(.046,1.385);nose.lineTo(halfCab*2-.046,1.385);
   nose.lineTo(halfCab*2-.046,h-.178);nose.lineTo(.381,h-.178);nose.closePath();
   mesh(new T.ExtrudeGeometry(nose,{depth:d-.436,bevelEnabled:false}),cabinGlass,left,y,z-b+.218);
   box(cab+.129,roof-.054,z,2*halfCab-.283,.196,d-.254,paint);
   box(cab+.043,roof-.117,z,2*halfCab-.162,.086,d-.211,steel);
   box(left+.034,y+1.1,z,.069,.429,d*.48,frame);
   for(let n=0;n<4;n++)box(left-.004,y+.94+n*.094,z,.026,.028,d*.438,rim);
   box(left+.022,y+.622,z,.136,.216,d-.084,steel);
   box(right-.052,y+.66,z,.131,.19,d-.058,iron);
   box(right-.029,y+(1.09+h)/2,z,.051,h-1.19,d-.19,steel);
   const r=Math.min(.506,w*.079);
   for(const f of [-1,1]){
     const sz=z+f*(b-.037),g=z+f*(b-.193);
     sign(mid,y+(h+1.139)*.5,sz,span-.054,h-1.389,paintedSide,f>0?0:pi);
     box(mid,y+1.103,sz,span,.117,.056,ice);
     for(const end of [trailer,right-.073])box(end,y+(h+1.064)/2,sz,.073,h-1.126,.065,rim);
     for(const mark of [.066,.51,.94])box(trailer+mark*span,y+.904,sz,.224,.068,.056,amber);
     box(cab,y+1.375,g,2*halfCab-.057,.084,.11,steel);
     beam([left+.057,y+1.35,g],[left+.388,roof-.157,g],.089,paint,.127);
     box(trailer-.192,y+(h+1.232)*.5,g,.164,h-1.45,.092,paint);
     box(cab+.166,y+(h+1.197)*.5,g,.057,h-1.403,.065,iron);
     box(cab+.39,y+1.267,z+f*(b-.151),.277,.061,.043,iron);
     box(left+.019,y+1.067,z+f*b*.686,.082,.163,d*.152,white);
     box(left+.02,y+.91,z+f*b*.726,.071,.052,.227,amber);
     box(left+.442,roof-.003,z+f*b*.69,.17,.112,.19,amber);
     box(right+.009,y+(h+1.06)/2,z+f*(b*.47),.043,h-1.272,b-.154,silver);
     box(right+.04,y+(h+1.06)/2,z+f*.228,.044,h-1.202,.057,iron);
     box(right+.054,y+1.296,z+f*.36,.049,.055,.329,frame);
     box(right+.022,y+.881,z+f*b*.747,.061,.154,.439,red);
     for(const u of [left+w*.158,right-w*.128-r*2.18,right-w*.128]){
       cyl(u,y+r,z+f*(b-.157),r,.327,tyre,16,0,half);
       cyl(u,y+r,z+f*(b+.014),r*.605,.021,rim,14,0,half);
       cyl(u,y+r,z+f*(b+.032),r*.441,.018,iron,12,0,half);
       cyl(u,y+r,z+f*(b+.044),r*.218,.018,silver,10,0,half);
     }
   }
   patch(x,y,z,w*1.62,d*1.89);
   patch(x,y+.005,z,w*1.235,d*1.33);
 }
 function mover(x,y,z){
   box(x,y+.47,z,1.77,.69,1.89,0xd39025);
   for(const f of [-1,1]){
     box(x+f*.68,y+1.27,z-.58,.11,2.49,.154,frame);
     for(const d of [-1,1])cyl(x+f*.86,y+.32,z+d*.66,.32,.16,iron,12,half);
   }
   box(x,y+2.5,z-.58,1.47,.13,.22,iron);
   box(x,y+1.1,z+.27,1.07,.35,1.28,frame);
   patch(x,y,z,3.3,3.6);
 }
 const courtyard=z=>z< -16?'garden':z>16?'avenue':'court';
 function makePart(b){
   const {x,z,w,d,h,base:y,kind,style:s,group}=b;
   // The two end walls also form part of the plaza and cargo hall.
   // Shared walls stay on both sides of a portal even when its opening
   // is off-screen. Keep these strips separate from the heavy interiors.
   if(group==='south'&&z===12&&x>=58)return;
   const edge=(kind==='wall'||kind==='beam')&&(
      // These are the same H1 and H4 walls seen from inside. The tank
      // walk faces their backs across the canal, far from either door.
      group==='blue'&&x===54?'blueExterior':
      group==='fold'&&(x===68||z===-5||z===-8.9||x===58&&z< -5)?'darkExterior':
     group==='fold'&&z===12&&x>=58?'visitorFront':
     group==='road'&&z===-45&&x<=-35.9?'foyerFront':
     group==='spin'&&x===-24?'spinEdge':
     group==='south'&&x===27?'apronEdge':'');
   layer(b.sealed?'closedGates':edge||(group==='court'?courtyard(z):group==='blue'&&z===-45?'front':group==='blue'&&z===-23?'back':group));
   if(kind==='wall'||kind==='beam'){panel(b);return}
   if(kind==='step'){
     if(s==='ramp'||s==='h1red'||s==='pit')return;
     const edge=group==='fold'?0x65615b:s==='foyer'?0x939da3:s==='red'?0x283342:steel;
     box(x,h-.187,z,w,.266,d,edge);
     box(x,h-.027,z,w,.054,d,s==='red'?0x3f4651:s==='foyer'?0xc9d4d9:group==='fold'?0x938779:silver);
     if(s==='red'){
       if(w>d)box(x,h-.021,z-.186,w-.22,.043,.026,red);
       else box(x+.181,h-.021,z,.026,.043,d-.22,red);
     }
     else box(x,h+.004,z,w-.08,.01,.036,group==='fold'?0xac947c:ice);
     return;
   }
   if(kind==='deck'){
     box(x,(h+y)/2,z,w,h-y,d,deck[s]||silver);
     return;
   }
   switch(s){
     case 'rail':if(group==='spin'&&(x> -24||z===11.75||z===16.25))break;fence(x-(w-.07)/2,z-(d-.07)/2,x+(w-.07)/2,z+(d-.07)/2,y);break;
     case 'crate':crate(x,y,z,w,d,h-y,group==='road'||group==='south'||group==='dock'||group==='court');break;
     case 'reception':case 'desk':desk(b);break;
     case 'palm':
       box(x,y+.39,z,w,.78,d,steel);box(x,y+.74,z,w+.05,.12,d+.05,silver);
       G.palm(x,y+.74,z,6.9+sin(x)*1.24);G.bush(x,y+.73,z,1.83);patch(x,y,z,5.4,4.89);break;
     case 'truck':truck(x,y,z,w,d,h-y);break;
     case 'mover':mover(x,y,z);break;
     case 'table':
       box(x,y+.4,z,w*.44,.76,d*.82,frame);box(x,y+.79,z,w,.12,d,0xa78561);
       for(const u of [-1,0,1])monitor(x+u*1.06,y+.85,z,0,.57);
       break;
     case 'rack':
       box(x,y+.96,z,w,1.92,d,frame);
       for(let i=-1.4;i<1.5;i+=.47)for(let j=.19;j<1.88;j+=.13)box(x+i,y+j,z,.32,.03,d+.018,j<1.57?blue:red);
       break;
     case 'pot':
       cyl(x,y+.32,z,w*.49,.64,silver,12);cyl(x,y+.665,z,w*.52,.09,frame,12);
       G.bush(x,y+.65,z,1.08);patch(x,y,z,1.61,1.77);break;
     case 'vending':{
       const a=group==='fold'?0:group==='blue'?-half:half,t=Math.min(d,w)*.5;
       box(x,y+1.09,z,w,2.18,d,frame);
       sign(x+sin(a)*(t+.018),y+1.24,z+cos(a)*(t+.018),1,1.71,drinks,a);
       box(x+sin(a)*t,y+.22,z+cos(a)*t,.92,.18,.031,steel,a);patch(x,y,z,2.48,2.48,pool);break;
     }
     case 'shaft':
       box(x,y+1.95,z,w,3.9,d,iron);box(x+w/2,y+1.73,z,.02,3.34,d-.31,0x7c1e22);
       for(const v of [-1,1])box(x+w/2+.04,y+1.72,z+v*(d/2-.115),.063,3.43,.071,red);
       patch(x+w/2,y,z,4.65,4.45,hot);break;
   }
 }
 await checkpoint(0.03);
 layer('horizon');const sky=campusSky(K,scene);
 // District steps (including the bridge returns) have their own closed
 // risers and texture pass. Render the shared northern plan just once.
 for(const b of plan.art)if(b.group!=='north')makePart(b);
 for(const f of plan.stairs){
   if(f.group==='coast'||f.group==='north'||f.axis==='x'||f.style==='h1red'||f.style==='foyer'||f.style==='exhibit'||f.style==='red')continue;
   layer(f.group==='court'?courtyard(f.z):f.group);
   if(f.style==='ramp'){
     const a=-Math.atan2(f.rise,f.d),len=Math.hypot(f.d,f.rise),y=f.h+f.rise*.5;
     box(f.x,y-.079,f.z,f.w,.146,len,tile(0x989da0,Math.ceil(f.w),3),0,0,a);
     const lines=f.group==='south'?[33.4,38,42.6]:[f.l+.1,f.r-.1];
     for(const x of lines)box(x,y+.021,f.z,.095,.017,len,gold,0,0,a);
     if(f.group==='dock'){
       for(const side of [-1,1]){
         box(f.x+side*f.w/2,y+.091,f.z,.111,.224,len,steel,0,0,a);
         box(f.x+side*f.w/2,y+.221,f.z,.121,.036,len,ice,0,0,a);
         for(let i=0;i<11;i++)box(f.x+side*(f.w/2-.103),f.h+f.rise*(i+.5)/11+.036,f.n+f.d*(i+.5)/11,.115,.014,.134,frame,.31*side,0,a);
       }
     }else for(let i=0;i<22;i++)box(f.x,f.h+f.rise*(i+.5)/22+.01,f.n+f.d*(i+.5)/22,
       f.group==='south'?8.9:f.w-.33,.02,.021,steel,0,0,a);
     if(f.group==='south'||f.group==='court')continue;
     // Fill the exposed wedge between the raised loading platform and road.
     box(f.x,f.h-.12,f.z,f.w,.23,f.d,steel);
     for(let i=0;i<20;i++){
       const rise=f.rise*(i+.5)/20;
       box(f.x,f.h+rise/2-.085,f.n+f.d*(i+.5)/20,f.w-.04,rise+.09,f.d/20+.004,iron);
     }
   }
   if(f.group==='court'||f.group==='fold'||f.group==='dock')continue;
   for(const x of [f.l,f.r]){
     for(const u of [.51,1.05])beam([x,f.h+u,f.n],[x,f.h+f.rise+u,f.s],.067,gold);
     for(let i=0;i<=4;i++)box(x,f.h+f.rise*i/4+.52,f.n+f.d*i/4,.06,1.06,.06,gold);
     beam([x,f.h-.1,f.n],[x,f.h+f.rise-.1,f.s],.146,steel);
   }
 }


 const C=-7.34,V=C+4,B=-5.4,U=B+4,H=-4.2;
 // One continuous backing under each switchback prevents scenery from
 // flashing through the gap between flights when outside batches turn off.
 for(const [id,x,z,w,d,y] of [['blue',27,-39,6,6,B],['spin',-56.4,18,4.8,6,C],['fold',54.5,7,7,4,H]]){
   layer(id);box(x,y-.13,z,w,.21,d,steel);
 }
 await checkpoint(0.13);
 layer('spin');
 // Full-height curved liner with paired radial exit bays on both floors.
 const cx=-39,cz=14;
 // Diffusers sit inside the pit. The rear and underside are opaque steel.
 const bath=stamp((ctx,w,h)=>{
   const g=ctx.createLinearGradient(0,0,0,h);
   for(const [v,c] of [[0,'#b4bbc2'],[.13,'#f9f7f0'],[.56,'#eeeef5'],[1,'#a3aeb6']])g.addColorStop(v,c);
   ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
   ctx.fillStyle='#ecf5ff5a';for(let i=0;i<h;i+=4)ctx.fillRect(0,i,w,1);
 },16,96);
 bath.transparent=false;bath.depthWrite=true;bath.side=T.FrontSide;
 for(let i=0;i<64;i++){
   const a=tau*(i+.5)/64,s=sin(a),c=cos(a);
   const arc=(r,y,h,d,m)=>box(cx+r*s,y,cz+r*c,r*.0994,h,d,m,a);
   const sector=Math.min(Math.abs(s),Math.abs(c));
   if(sector>.21){
     // Terminate the outer wall flush with the four straight openings.
     // The inner rails and lights still use uncut chords.
     const trim=sector<.25?.040:0,mid=a+Math.sign(sin(4*a))*trim*.5;
     const panel=(r,y,h,d,m)=>box(cx+r*sin(mid),y,cz+r*cos(mid),r*(.0994-trim),h,d,m,mid);
     for(const h of [C,V]){
       panel(8.9,h+.96,1.92,.21,h===C?0x177195:0x105073);
       panel(8.9,h+2.96,2.09,.22,h===C?0xd5dade:0xb8bcc8);
       for(const j of [.12,1.92,3.89])panel(8.77,h+j,.127,.13,frame);
       if(i%4===0)panel(8.765,h+3.55,.056,.064,h===C?white:silver);
     }
     if(i%4===1)box(cx+s*8.72,C+4,cz+c*8.72,.051,8,.12,steel,a);
   }
   if(Math.abs(c*5.84)>2.22){
     for(const j of [.52,1.03])arc(5.84,V+j,.049,.048,j>1?gold:iron);
     if(i%2===0)box(cx+5.84*s,V+.52,cz+5.84*c,.053,1.06,.053,iron);
   }
   arc(5.77,V-.13,.25,.2,steel);
   arc(5.82,V+3.68,.57,.42,iron);arc(5.62,V+3.4,.054,.36,0x44505b);
   if(i%4===1)arc(5.91,V+3.416,.037,.26,ice);
   if(Math.abs(c*5.84)>2.22){
     arc(5.695,V-.719,1.221,.099,iron);
     sign(cx+5.637*s,V-.713,cz+5.637*c,.559,1.183,bath,pi+a);
     arc(5.711,V-.067,.129,.169,frame);
     arc(5.707,V-1.364,.139,.168,iron);
     if(i%4===0)box(cx+5.631*s,V-.72,cz+5.631*c,.023,1.23,.021,0xb3c6ce,a);
   }
   arc(5.79,C+.045,.09,.19,steel);
   if(i%2===0)arc(5.44,C+.012,.025,.18,gold);
 }
 // Fill the square corners behind the ring, retaining the two open sectors.
 const surround=new T.Shape();
 surround.moveTo(-9,-9);surround.lineTo(9,-9);surround.lineTo(9,9);surround.lineTo(-9,9);surround.closePath();
 const hole=new T.Path();hole.absarc(0,0,5.74,0,tau,true);surround.holes.push(hole);
 mesh(new T.ExtrudeGeometry(surround,{depth:.2,bevelEnabled:false,curveSegments:48}),darkFloor,cx,V-.2,cz,0,0,-half);
 box(cx,V-.1,cz,11.6,.2,4.5,tile(0x263143,4,3,2.23));
 for(const s of [-1,1]){
   box(cx,V+.01,cz+s*2.1,11.4,.02,.045,steel);
   box(cx,V-.695,cz+s*2.228,10.62,1.184,.059,0x526478);
   sign(cx,V-.701,cz+s*2.264,10.62,1.136,bath,s===1?0:pi);
   for(let j=-3;j<=3;j++){
     const x=cx+j*1.477;
     box(x,V-.698,cz+s*2.189,1.428,.846,.031,0x425262);
     box(x,V-1.179,cz+s*2.175,1.444,.058,.023,steel);
     for(const dx of [-.661,.661])box(x+dx,V-.871,cz+s*2.17,.071,.141,.031,iron);
     if(j%2)box(x,V-.931,cz+s*2.161,.943,.047,.027,ice);
   }
   for(const d of [.098,1.326])box(cx,V-d,cz+s*2.246,10.768,.126,.108,iron);
   for(const x of [-6.8,-5.5,-3.85,3.85,5.5,6.8]){
     box(cx+x,V+.014,cz+s*.19,.09,.021,.48,silver,-s*Math.sign(x)*.55);
   }

 }
 for(const [y,r,h,m] of [[C+.24,1.36,.48,steel],[C+1.8,.97,3.48,0x526977],[V-.34,1.24,.56,iron],
   [V+.14,.91,.28,0x58636f],[V+1.98,.61,3.68,0x8496ab],[V+3.816,3.595,.342,iron],
   [V+3.573,3.21,.17,0x283341],[V+3.48,3.17,.038,silver],[V+3.449,3.027,.069,0x182233],
   [V+3.39,.825,.215,iron],[V+3.31,.842,.062,frame]])cyl(cx,y,cz,r,h,m,36);
 const sleeve=new T.CylinderGeometry(.641,.641,.622,48,1,true);
 const st=sleeve.attributes.uv;
 for(let j=0;j<st.count;j++)st.setX(j,st.getX(j)*3);
 mesh(sleeve,hazard,cx,V+.94,cz);
 for(let j=0;j<16;j++){
   const a=pi*j/8;
   cyl(cx+sin(a)*2.906,V+3.401,cz+cos(a)*2.906,.047,.038,steel,8);
 }
 for(const u of [.544,1.265,3.082,3.208])cyl(cx,V+u,cz,.64,.039,frame,36);
 for(const s of [-1,1]){
   box(cx+s*.827,V+.535,cz,.451,1.07,.613,frame);
   box(cx+s*.852,V+1.071,cz,.467,.083,.655,iron);
   box(cx+s*1.061,V+.815,cz,.031,.415,.538,0x090e11);
   for(let i=0;i<5;i++)box(cx+s*1.059,V+.123+i*.049,cz,.022,.029,.404,iron);
   for(const y of [C,V]){
     const x=cx+s*8.13;
     for(const z of [11.97,16.03])box(x,y+1.44,z,.28,2.88,.22,frame);
     box(x,y+3.4,14,.24,1.2,4.18,steel);
     box(x,y+2.84,14,.29,.084,2.96,red);patch(x,y,14,4.1,4.31,hot);
     plate(x-s*.14,y+3.4,14,2.98,s<0?'接待厅   /   楼梯':'东廊   /   控制室',s<0?'WEST   /   RECEPTION':'EAST   /   CONTROL',-s*half);
     plate(x+s*.14,y+3.4,14,2.96,y===V?'离心环廊':'离心实验厅','H3   /   CENTRIFUGE',s*half,'#81e6ff');
   }
 }
 // Short returns hide the ends of the curved liner inside each jamb.
 for(const s of [-1,1])for(const j of [-1,1]){
   box(cx+s*8.56,C+4,cz+j*2.077,.788,8,.177,frame);
   box(cx+j*2.077,C+4,cz+s*8.762,.177,8,.475,frame);
   for(const h of [C,V]){
     box(cx+j*2.078,h+1.55,cz+s*8.52,.041,2.66,.032,white);
     box(cx+s*8.523,h+.16,cz+j*1.989,.687,.093,.013,blue);
   }
 }
 for(const x of [-50.9,-27.16]){
   for(const z of [5,10,15,20,26]){
     fixture(x,V+3.96,z,2.71,half);patch(x,V,z,5.6,6.2,pool);
     if(z<20){fixture(x,V-.22,z,2.55,half);patch(x,C,z,5.6,6.2,pool)}
   }
 }
 for(const x of [-42,-39,-36])fixture(x,V-.26,26,2.6);
 for(const x of [-50.95,-28.49]){
   box(x,C+2.92,28.82,2.2,.084,.056,red);
 }
 for(const x of [-51.86,-27.34]){
   box(x,V+.01,10.66,2.07,.018,8.06,orange);
   box(x,V+.012,14,x< -30?5.8:5.24,.02,1.91,orange);
 }
 for(const [x,y,z,a] of [[-26.18,C,28.84,pi],[-24.17,V,26.4,-half]]){
   box(x,y+1.39,z,2.38,2.82,.2,frame,a);
   for(const s of [-1,1])box(x+cos(a)*s*.54+sin(a)*.097,y+1.32,z-sin(a)*s*.54+cos(a)*.097,1.06,2.64,.086,steel,a);
   plate(x+sin(a)*.118,y+3.09,z+cos(a)*.118,2.12,'设备专用','H3  /  SERVICE',a);
 }
 // A solid header belongs to this room even when the pool behind it is culled.
 for(const [a,b] of [[-46,-41.55],[-38.17,-30]]){
   box((a+b)/2,C+3.645,-7.995,b-a,3.21,.157,steel);
   box((a+b)/2,C+2.16,-7.882,b-a,.191,.116,navy);
 }
 box(-39.86,C+3.645,-7.993,3.38,3.21,.158,iron);
 box(-39.86,C+2.071,-7.883,3.39,.054,.098,white);
 box(-40,C+.011,-1.57,2.08,.02,12.71,orange);
 signpost(-40,C+3.36,1.85,3.22,'离心室   ↑','H3  /  CENTRIFUGE',pi);
 signpost(-40,C+3.36,2.15,3.22,'浮力室   ↑','H2  /  BUOYANCY',0);
 signpost(-39.86,C+2.71,-7.6,3.05,'浮力实验池','H2  /  POOL',0);
 signpost(-53.835,C+3.397,13,2.83,'西梯   /   环廊','02   /   GALLERY',half);
 signpost(-53.835,V+3.375,13,2.83,'西梯   /   一楼','01    /    LOBBY',half);
 signpost(-55.168,C+3.35,14.79,2.086,'二楼环廊   ↑','02   /   GALLERY',pi);
 signpost(-57.579,V+2.95,14.831,2.081,'一楼西廊   ↓','01    /    LOBBY',pi);
 plate(-39,V+2.88,2.135,4.04,'离心室    /    02','CENTRIFUGE     •    UPPER LEVEL',0,'#6cd9eb');


 await checkpoint(0.19);
 for(const [group,l,r,n,s,y,ceil] of [['spin',-54,-30,-8,2,C,C+5.25],['dock',30,49,-21.58,-12,B,H+4.25]]){
   layer(group);
   for(let x=l+1.6;x<r;x+=3.69){
     box(x,ceil-.27,(n+s)/2,.27,.54,s-n,iron);
     fixture(x,ceil-.55,(n+s)/2,s-n-3.5,half);
   }
   for(const x of [l+.25,r-.25]){
     const top=ceil-.39;
     for(let z=n+1;z<s-1;z+=3.16){
       if(plan.coast&&group==='spin'&&x< -53&&z+1.42> -3.7&&z-1.42<-.3)continue;
       box(x,top-1.08,z,.05,1.89,2.83,emit(0xbdd8e3));
       beam([x,y,z-1.23],[x,top,z+.94],.251,green);
       beam([x,y+1.2,z+1.21],[x,top,z+.94],.251,green);
     }
   }

   if(plan.coast&&group==='spin'){
     signpost(-53.759,C+4.01,-2,3.78,'西大门  /  码头','WEST GATE    /    PIER',half,'#66ddee');
     for(const v of [-3.8,-.2])box(-53.82,C+1.67,v,.18,3.34,.163,frame);
     box(-53.77,C+3.359,-2,.383,.131,3.506,iron);
     box(-53.677,C+3.294,-2,.165,.044,2.567,white);
   }
 }
 layer('dock');
 box(36,B+.012,-21.41,1.92,.023,3.19,orange);box(39.18,B+.011,-20.49,4.51,.022,1.86,orange);
 box(41.34,B+.011,-19.73,1.87,.02,1.46,orange);
 box(41.34,H+.011,-14,1.8,.019,4,orange);
 for(const a of [0,pi]){
   signpost(41.34,H+3.23,-12+cos(a)*.39,2.82,a?'黑室   /   后门':'蓝室   /   货运廊',a?'DARK LAB   /   NORTH':'H1   /   TRANSFER',a);
 }
 layer('fold');
 for(const a of [half,-half])signpost(48+sin(a)*.29,H+3.22,-2.04,2.36,a<0?'东梯   /   总裁室':'黑室   /   一楼','EAST   /   STAIRS',a,'#a3ffb3');
 box(49.74,H+.01,-1.932,3.58,.019,1.734,0xab6b12);
 box(59.664,H+.01,-1.087,16.275,.019,1.849,0xb67417);
 box(49.5,H+.01,4.79,1.854,.019,11.6,0xae6915);
 for(const y of [H,0])box(50.18,y+.012,10.46,4.23,.022,1.74,orange);
 for(const y of [-2.1,0])for(const x of [52.78,56.26])fixture(x,y+3.86,y===0?10.44:3.38);
 for(const x of [50,54.78,59.262,63.16,66.626])fixture(x,H+3.491,-1.44,2.021);
 // Green faceted feature wall and a lighted directory in the side lobby.
 const mural=stamp((c,w,h)=>{
   c.fillStyle='#064929';c.fillRect(0,0,w,h);
   for(let i=0;i<6;i++)for(let j=0;j<5;j++){
     c.fillStyle=['#105f40','#18925e','#f1fcf4','#09744c','#094a38'][(i*3+j*j)%5];
     c.beginPath();c.moveTo(i*100,j*100);c.lineTo(i*100+100,j*100);
     c.lineTo(i*100+(j%2?100:0),j*100+100);c.fill();
   }
 },600,500);
 sign(58.147,H+3.564,7.19,8.155,6.399,mural,half);
 plate(51.34,H+1.71,.6,1.56,'东梯   →','03  /  GALLERY',-half);
 signpost(49.46,H+1.42,11.8,1.91,'←   观景廊','03   /   GALLERY',pi);
 for(const y of [H,0]){
   const x=y===0?56.18:52.77;
   box(x,y+.016,10.44,3.28,.031,2.83,0x97452e);
   signpost(x,y+2.64,11.584,2.64,y===0?'总裁室   →':'东梯   /   03','EXECUTIVE   /   GALLERY',pi);
 }
 plate(53.175,H+3.052,-3.178,2.061,'黑室   /   01','DARK LAB',0,'#8cd777');
 for(const x of [52.8,56.1])box(x,-2.087,3.49,3.21,.019,2.63,0xa75039);
 plate(54.06,.677,2.124,3.22,'观察室    /    二楼','02   /   OBSERVATION',0,'#bcffc1');
 for(let z=3.98;z<8.71;z+=3.31)for(const j of [-1,1])box(49.5+j*.19,H+.034,z,.477,.012,.052,ice,j*.63);
 // A broad, partially raised loading shutter leaves a continuous gap.
 layer('south');
 for(const x of [35.7,40.3]){
   for(const z of [10.6,13.6])fixture(x,-.26,z,2.43);
   box(x,H+.01,11.54,2.19,.018,7,0x374345);
   for(const q of [-1,1])box(x+q*1.25,H+.023,11.54,.072,.024,7,0xcbab59);
 }
 signpost(38,-1.035,7.626,2.94,'南门   /   装卸区','EXIT    /   SOUTH',pi);
 for(const x of [31,45]){
   box(x,2.09,15.425,4.17,7.93,.82,0xa6b0af);
   box(x,-3.19,15.13,3.98,2.23,.105,green);
   for(const s of [-1,1]){
     box(x+s*1.86,2.04,15.85,.18,7.86,.19,iron);
     box(x+s*1.86,-3.081,15.214,.18,2.46,.19,iron);
   }
   box(x,-1.914,15.46,4.17,.142,1.13,iron);
   box(x,-2.016,15.68,2.26,.045,.095,white);
 }
 box(38,2.96,15.25,10,6.52,.65,steel);
 box(38,.12,15.68,10.06,.42,.55,green);
 for(let i=0;i<34;i++)box(33.18+i*.29,3.64,15.62,.083,4.92,.16,iron);
 signpost(38,1.91,15.87,6.32,'H4   /   黑室南门','DARK LAB      •      SOUTH GATE',0,'#81f491');
 // South loading gate. Keep the real clearance at 2.64 m all the way across.
 box(38,H+3.33,15.184,9.94,1.19,.117,0xe2e5df);
 for(let i=1;i<=8;i++)box(38,H+2.73+i*.15,15.248,9.94,.013,.017,0x738388);
 for(let i=0;i<5;i++){
   const x=34+i*2;
   box(x-.99,H+3.35,15.27,.048,1.16,.067,silver);
   for(const q of [-1,1])beam([x-.91,H+3.35+q*.52,15.277],[x+.91,H+3.35-q*.52,15.277],.04,silver);
 }
 box(38,H+2.708,15.218,10,.155,.22,gold);
 for(const x of [35.7,40.3]){
   box(x,H+2.635,15.259,2.47,.032,.151,white);
   for(const q of [-1,1])box(x+q*1.25,H-.38,17,.08,.015,4.08,gold,0,0,Math.atan(.2));
 }
 for(let i=0;i<10;i++)box(34.68+i*1.16,H-.784,20.78,.077,.016,3.19,gold,-.46);
 for(const z of [19.31,22.25])box(39.91,H-.782,z,12.16,.018,.078,gold);
 for(const q of [-1,1]){
   const x=38+q*5.17;
   box(x,H+1.79,15.2,.31,3.61,.218,frame);
   box(x,H+1.15,15.324,.072,1.94,.05,acid);
   box(x,H+.48,15.36,.29,.72,.075,iron);
   sign(x,H+.49,15.403,.22,.57,hazard);
 }
 // Vertical ventilation screen at the east corner, with a light inside each reveal.
 box(48.67,1.82,15.24,4.26,8.45,.32,frame);
 box(48.67,H+.9,15.15,4.26,1.87,.118,green);
 for(let j=0;j<7;j++){
   const x=47.34+j*.527;
   box(x,1.775,15.69,.182,8.25,.79,steel,-.24);
   box(x-.058,1.8,15.512,.072,7.92,.106,0x40bf77);
 }
 box(46.67,1.81,15.53,.59,8.33,.49,green);
 box(46.67,1.81,15.788,.28,8.18,.06,acid);
 box(48.64,-2.297,15.65,4.34,.233,1.1,steel);
 box(38,.09,16.13,12,.24,1.8,iron);
 for(const x of [34.5,38,41.5])fixture(x,-.041,16.13,2.16);
 // Shallow louvers mount on the loading hall, clear of the new bridge.
 for(const [x,w] of [[29,3.2],[47.9,3.3]])for(let j=0;j<6;j++){
   box(x,4.32+j*.27,15.664,w,.18,1.318,steel);
 }
 // Service buildings share their sill and roof positions with the sniper posts.
 for(const [i,q] of plan.roofs.entries()){
   const {x,y,z,side:s}=q,face=z-.38*s;
   layer(q.group==='court'?'avenue':'road');
   box(x,y-3.06,z-2.615*s,9.1,5.48,4.47,iron);
   box(x,y-.16,z-2.45*s,9.84,.32,5.6,frame);
   box(x,y-.081,z+.353*s,9.84,.13,.044,silver);
   box(x,y-.33,z+.29*s,8.55,.075,.06,gold);
   box(x,y-1.72,face,8.86,2.44,.12,0x899ba3);
   box(x,y-1.47,face+.07*s,8.22,1.48,.08,frame);
   for(let j=-3;j<=3;j++){
     box(x+j*1.14,y-1.48,face+.13*s,.99,1.18,.074,0x1c3e50);
     box(x+j*1.14,y-1.01,face+.17*s,.98,.025,.018,0x7697a3);
   }
   for(const k of [-1,1]){
     box(x+4.22*k,y-2.67,face+.12*s,.22,4.57,.26,steel);
     box(x+3.55*k,y-.5,face+.33*s,.91,.078,.123,white);
     box(x+4.22*k,y+.18,z-.36*s,.16,.36,.16,iron);
     box(x+4.22*k,y+.405,z-.36*s,.14,.1,.14,red);
   }
   plate(x,y-2.75,face+.153*s,2.9,'警戒哨  0'+(i+1),'ROOFTOP WATCH',s>0?0:pi);
   // The new garden exposes the back of the south watch post. Wrap the
   // clerestory around the existing solid. Keep all trim above the path.
   if(s<0&&plan.coast){
     const back=z+4.85,mid=z+2.615;
     box(x,y-.19,back+.412,9.85,.073,.046,silver);
     box(x,y-.31,back+.415,9.85,.081,.042,gold);
     box(x,y-2.68,back,9.1,4.58,.021,0xaab8bc);
     box(x,y-1.44,back+.024,8.67,1.81,.055,frame);
     for(let j=-3;j<=3;j++){
       box(x+j*1.2,y-1.44,back+.06,1.13,1.48,.025,0x204355);
       box(x+j*1.2,y-.84,back+.077,1.08,.056,.017,0x70919d);
     }
     box(x,y-2.43,back+.18,9.09,.115,.47,iron);
     box(x,y-2.49,back+.358,8.23,.044,.058,white);
     for(const k of [-1,1]){
       const end=x+k*4.55;
       box(end,y-2.67,mid,.02,4.63,4.46,0xa5b4b9);
       box(end+.018*k,y-1.43,mid,.037,1.81,4.46,frame);
       for(let j=-1;j<=1;j++)box(end+.044*k,y-1.43,mid+j*1.37,.023,1.48,1.28,0x204355);
       box(end+.058*k,y-2.43,mid,.19,.115,4.49,iron);
       box(end+.021*k,y-3.74,mid,.04,1.86,3.44,iron);
       for(let j=0;j<7;j++)box(end+.05*k,y-4.45+j*.226,mid,.032,.079,3.31,steel);
       box(x+3.55*k,y-3.7,back+.022,1.63,2.48,.05,0x788b93);
       box(x+3.55*k,y-3.03,back+.055,1.53,.29,.03,gold);
     }
     box(x,y-3.89,back+.03,5.13,2.8,.058,frame);
     for(const k of [-1,1])box(x+k*1.24,y-3.95,back+.07,2.41,2.62,.034,0x566b73);
     plate(x,y-3.13,back+.108,3.3,'中心花园','CENTRAL GARDEN    /    03');
   }
   const pole=x-3.9*s;
   box(pole,y+1.32,z-2.4*s,.085,2.64,.085,steel);
   box(pole,y+2.68,z-2.4*s,.1,.1,.1,red);
   for(const h of [1.7,2.17])box(pole,y+h,z-2.4*s,.78,.05,.05,silver);
 }
 await checkpoint(0.22);
 layer('road');
 const y0=-10.6,roadY=plan.roadY;
 // Single atlas projected across the two grades and three landings. Draw
 // in road coordinates so paint continues cleanly over each change in pitch.
 const roadPaint=stamp((c,w,h)=>{
   c.scale(w/108,h/15);c.translate(53,60);
   const yellow='#f7be49',chalk='#edf1ef';
   c.strokeStyle=yellow;c.lineWidth=.057;
   function path(pts,fill=false){
     c.beginPath();for(const [u,v] of pts)c.lineTo(u,v);if(fill)c.fill();else c.stroke();
   }
   function hatch(x,z,s,t,diagonal){
     c.save();c.translate(x,z);c.strokeRect(0,0,s,t);
     c.beginPath();c.rect(0,0,s,t);c.clip();
     for(let i=-t;i<s+.05;i+=diagonal?.97:2.82){
       path([[i,0],[i+t,t]]);
       if(!diagonal)path([[i,t],[i+t,0]]);
     }
     c.restore();
   }
   function arrow(x,z,k){
     c.save();c.translate(x,z);c.scale(k,1);c.fillStyle=chalk;
     path([[-1.38,-.112],[.32,-.112],[.32,-.51],[1.43,0],[.32,.51],[.32,.112],[-1.38,.112]],true);
     c.restore();
   }
   hatch(-44.86,-49,5.86,2.78,false);hatch(34.38,-49,5.86,2.78,false);
   for(const [x,z,s,d] of [[-52.4,-55.94,4.8,1.8],[-32.12,-59.6,3.38,3.17],[-27.36,-48.86,5.51,2.07],
     [17.49,-48.93,4.32,2.52],[46,-49.05,1.03,3.21],[49.06,-59.68,4.88,3.24],[-6.4,-58.56,12.8,1.55]])hatch(x,z,s,d,true);
   for(const x of [-44.86,34.38]){
     c.fillStyle=chalk;
     for(const u of [x-.51,x+6.3])for(let i=0;i<9;i++)c.fillRect(u,-55.91+i*.741,.165,.486);
     for(let j=0;j<3;j++){
       c.fillStyle=j%2?yellow:chalk;
       c.fillRect(x+2.33+j*.462,-45.93,.32,.45);
     }
   }
   for(const x of [-32,-13,0,12,27,43]){
     arrow(x,-51.037,-1);arrow(x+1.4,-54.446,1);
   }
   c.fillStyle=chalk;
   for(const x of [-16.58,7.3]){
     for(let j=0;j<13;j++){
       c.fillRect(x+j*.746,-55.94,.383,.083);
       c.fillRect(x+j*.746,-49.712,.383,.083);
     }
     for(let j=0;j<4;j++)for(const z of [-58.03,-47.95]){
       c.save();c.translate(x+1.1+j*2.27,z);
       c.strokeStyle=yellow;c.lineWidth=.105;path([[-.23,-.86],[.14,0],[-.23,.86]]);c.restore();
     }
   }
   c.fillStyle='#b3c1c4';
   for(const z of [-56.36,-49.21]){
     for(let i=-52.66;i<54.68;i+=5.16){
       c.fillRect(i,z,1.08,.049);c.fillRect(i,z-.132,.097,.291);
     }
   }
   // Recessed drains beside the carriageway, clear of the ramp thresholds.
   for(const x of [-50,-37,-26,-15,-9,9,15,32,43,52])for(const z of [-56.41,-49.14]){
     c.fillStyle='#354451';c.fillRect(x-.74,z-.142,1.48,.284);
     c.fillStyle='#15222b';for(let i=0;i<12;i++)c.fillRect(x-.68+.119*i,z-.109,.071,.218);
   }
   for(const [x,z,k,t] of [[-42,-57.72,1,'H2'],[37.2,-57.72,1,'H1'],[-19.84,-47.11,-1,'02'],[30,-47,-1,'01']]){
     c.save();c.translate(x,z);c.scale(k,k);c.font='900 1.11px Arial';c.textAlign='center';c.textBaseline='middle';
     c.fillStyle=chalk;c.fillText(t,0,0);c.fillRect(-1.16,-.516,.09,1.03);c.fillRect(1.07,-.516,.09,1.03);c.restore();
   }
 },3456,480);
 const enamel=mat(0xf4f6f6,{map:roadPaint.map,transparent:true,depthWrite:false});
 for(const [l,r] of [[-53,-17],[-17,-7],[-7,7],[7,17],[17,55]]){
   const x=(l+r)*.5,y=roadY(x),rise=roadY(r)-roadY(l),a=Math.atan2(rise,r-l);
   const w=Math.hypot(r-l,rise);
   const marked=new T.PlaneGeometry(w,15).rotateX(-half).rotateZ(a);
   const uv=marked.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setX(i,(l+53+uv.getX(i)*(r-l))/108);
   mesh(marked,enamel,x,y+.027,-52.5);
   if(rise)box(x+Math.sin(a)*.1,y-.1*Math.cos(a),-52.5,w,.2,15,deck.pave,0,a);
   for(const z of [-56.14,-49.39])box(x,y+.014,z,w,.021,.096,gold,0,a);
   const n=Math.round((r-l)/4);
   for(let i=0;i<n;i++){
     const u=l+(i+.5)*(r-l)/n;
     box(u,roadY(u)+.019,-52.76,2.3,.018,.076,ice,0,a);
   }
 }
 for(const [x,y,s,name,id,c] of [[-42,y0,-1,'浮力室','H2',0x1472ba],[37.3,B,1,'蓝室','H1',0x2b9b50]]){
   const width=s<0?19.82:31.25,u=s<0?-42.62:38.99;
   box(u,y+9.32,-45.042,width,10.43,.168,0xb3b9bb);
   box(u,y+14.31,-45.12,width+.51,3.48,.98,steel);
   box(u,y+16.15,-45.4,width+.84,.19,1.12,silver);
   for(let i=-width/2;i<width/2;i+=.291)box(u+i,y+14.32,-45.63,.07,3.45,.12,iron);
   for(let i=-width/2+.41;i<width/2;i+=3.45)box(u+i,y+8.61,-45.12,.063,7.92,.09,steel);
   for(const j of [-1,1]){
     box(x+j*5.63,y+7.355,-45.62,.91,9.95,1.23,steel);
     box(x+j*5.63,y+1.18,-45.137,.68,2.36,.213,steel);
     beam([x+j*5.63,y+2.14,-45.13],[x+j*5.63,y+2.79,-46.03],.273,silver);
     box(x+j*5.63,y+7.62,-46.27,.54,9.33,.076,c);
     box(x+j*2.63,y+1.89,-45.172,.575,3.78,.241,frame);
     box(x+j*2.63,y+1.73,-45.305,.064,3.24,.053,s<0?blue:acid);
     beam([x+j*5.36,y+4.08,-46],[x+j*8.34,y+12.58,-45.5],.38,steel);
   }
   box(x,y+4.28,-46.16,10.48,.51,2.34,iron);
   box(x,y+4.31,-47.37,10.58,.35,.18,c);
   box(x,y+3.62,-45.25,4.73,.69,.28,silver);
   box(x,y+3.3,-45.39,4.76,.121,.057,gold);
   signpost(x,y+6.54,-45.4,7.07,id+'    /    '+name,s<0?'BUOYANCY     LAB':'COMPACT     RANGE',pi,s<0?'#74d1ff':'#95fcaa');
   for(let i=-1;i<2;i++)fixture(x+i*2.8,y+4,-46.6,1.88);
   if(s<0){
     // Reflective sliding leaves are fully parked alongside the existing opening.
     const reflected=stamp((ctx,w,h)=>{
       const g=ctx.createLinearGradient(0,0,0,h);
       for(const [k,c] of [[0,'#35546a'],[.46,'#7392a4'],[.48,'#1b3447'],[1,'#0e1c28']])g.addColorStop(k,c);
       ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
       ctx.fillStyle='#d2ecff17';
       for(const u of [-100,-40,156]){
         ctx.beginPath();ctx.moveTo(u,h);ctx.lineTo(u+30,h);ctx.lineTo(u+200,0);ctx.lineTo(u+170,0);ctx.fill();
       }
     },192,256);
     for(const q of [-1,1]){
       const a=x+q*3.67;
       sign(a,y+1.63,-45.31,2.41,3.18,reflected,pi);
       sign(a,y+1.19,-45.33,2.4,.49,etched,pi);
       for(const k of [-1,1])box(a+k*1.21,y+1.66,-45.29,.067,3.3,.12,steel);
       box(a,y+.155,-45.32,2.39,.221,.072,silver);
       box(a,y+1.48,-45.322,2.39,.038,.063,blue);
       box(a-q*1.093,y+1.16,-45.37,.049,.76,.057,ice);
       box(a,y+3.36,-45.285,2.54,.21,.19,steel);
     }
     box(x,y+3.24,-45.313,4.69,.071,.19,blue);
     box(x,y+.012,-45.21,4.55,.026,.42,steel);
     box(x,y+.022,-45.387,4.56,.023,.062,silver);
     for(let i=0;i<4;i++)box(x,y+.016,-45.73-i*.095,4.49,.02,.051,iron);
   }else{
     // H1 has a deep, ribbed cantilever with triangular brackets, facing the road.
     box(x,y+4.224,-48.144,10.7,.412,1.54,frame);
     box(x,y+4.144,-48.938,10.88,.303,.142,steel);
     for(let i=-6;i<7;i++)box(x+i*.815,y+3.967,-48.075,.083,.116,1.671,steel);
     for(const q of [-1,1]){
       const a=x+q*4.26;
       beam([a,y+2.41,-45.31],[a,y+3.98,-48.677],.227,iron);
       box(a,y+3.23,-45.28,.32,1.56,.31,steel);
       box(a,y+3.847,-47.04,.32,.21,3.73,iron);
       box(a,y+2.234,-45.285,.289,.099,.183,acid);
       box(x+q*3.15,y+3.889,-48.367,1.44,.075,.167,white);
       for(const j of [-1,1]){
         const u=x+q*3.234+j*.288;
         box(u,y+1.409,-45.232,.488,2.83,.084,0x71838b);
         for(let i=0;i<8;i++)box(u,y+.27+i*.304,-45.284,.417,.05,.047,frame);
       }
     }
     box(x,y+3.888,-48.367,3.12,.066,.142,white);
     layer('front');
   }
   if(s<0)layer('foyerFront');
   patch(x,y,-45.43,14.1,8.45);
   layer('road');
 }
 for(const x of [-43,-33.52,-13,5.63,14,28,40]){
   const y=roadY(x);
   cyl(x,y+3.8,-59.862,.083,7.6,steel,9);
   for(const q of [-1,1]){
     beam([x,y+7.6,-59.862],[x+q*1.45,y+8.18,-59.862],.15,frame);
     box(x+q*1.46,y+8.15,-59.49,.35,.17,.87,steel);
     box(x+q*1.46,y+8.06,-59.49,.271,.061,.723,white);
   }
 }
 for(const [x,y,a,name] of [[-38.6,y0,0,'蓝室    →'],[31.2,B,0,'←    浮力室']]){
   signpost(x,y+1.92,-59.78,3.7,name,'NORTH   /   PLAZA',a);
 }
 await checkpoint(0.28);
 detailLaboratories(K,G,plan,{patch,pool,hot,shade,cyl,frame,iron,silver,ice,navy,steel,white,blue,acid,amber,red,gold,
   plate,signpost,fixture,hazard,screen,monitor,drinks,glass,etched,fade});
 await checkpoint(0.39);
 buildCourt(K,G,plan,{patch,pool,shade,cyl,signpost,fixture,hazard,white,blue,acid,amber,deck});
 const coast=plan.coast&&await buildCoastScene(K,G,plan.coast,
   {cyl,white,amber,blue,red,acid,deck,shade,patch,pool,hazard,screen,signpost,glass},checkpoint);
 if(!coast)buildSouthBank(K,{cyl,white,amber,deck,feather:G.feather});
 buildCanalFacades(K,{plate,steel,frame,iron,silver,white,acid,green},plan);
 if(coast)buildLabRoofs(K,plan,{plate,steel,frame,iron,silver,white,green,acid});
 await checkpoint(.46);
 const district=north&&await buildNorthDistrict(K,G,north,{crate,patch,pool,shade,cyl,white,amber,blue,screen,hazard},checkpoint);
 await checkpoint(.92);
 K.flush();
 const crossings=coast&&buildCardCrossings(T,scene,plan,groups);
 await checkpoint(.98);
 groups.horizon.position.y=-10;


 const sun=new T.DirectionalLight(0xffefe0,1.09),fill=new T.HemisphereLight(0xd8edff,0xabb0bb,1.36);
 // Project the fixed architecture and foliage just once, while the full
 // map is visible during warm-up. No shadow pass is repeated while walking.
 sun.position.set(-43,80,17);sun.target.position.set(0,0,-15);scene.add(sun,sun.target,fill);
 if(renderer.capabilities.maxTextureSize>=2048){
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
   sun.castShadow=true;
   const s=sun.shadow;
   const size=K.mobile?1024:2048;
   s.autoUpdate=false;s.needsUpdate=true;s.mapSize.set(size,size);
   Object.assign(s.camera,{left:-75,right:75,top:73,bottom:-72,near:2,far:194});
   s.camera.updateProjectionMatrix();s.bias=-.00022;s.normalBias=.036;
 }
 // A fixed light count avoids material recompilation at the thresholds.
 const lights=Array.from({length:5},()=>{const p=new T.PointLight(0xffffff,0,12,1.85);scene.add(p);return p});
 const rigs={
   district:district?.lamps||[],
   spin:[[-39,-1.35,14,0xc2eaff,14],[-39,-5.56,14,0x58baff,29],[-56.61,-3.25,17.03,0xffe6cf,17],[-50.58,-4.95,14.44,0x97cdff,8],[-50.87,-4.678,-2.44,0xa1b3e7,14],
     [-39,-4.3,25.45,0x72cfff,8],[-40,-4.7,-3,0xffeecc,20],[-50.94,-4.87,21.35,0xff100c,22],[-28.41,-4.87,21.35,0xff1011,16],[-51.1,-4.71,27.2,0x52ccff,8],
     [-22.35,-3.46,8,0xfff8d8,28],[-18.92,-.89,12.51,0xfff0ce,17],[-19,-4.5,16.39,0xb4deff,16],
     [-43.2,-4.78,11.14,0xfff4ef,41],[-34.8,-4.78,16.86,0xfff8ef,39],[-26.48,-1,13.78,0xffe4c7,16],[-31.17,-1.27,14.05,0xff3021,11],[-46.83,-1.27,14.05,0xff3021,11]],
   blue:[[46.41,1.49,-34.92,0xbedbff,43],[44.46,-3.37,-30.56,0xc6ddff,12],[49.86,-2.51,-37.4,0xadd9ff,8],
     [47.06,-6.58,-29,0xbacaff,10],[42.04,-6.42,-33,0x95c9ff,5],[40.72,-3.34,-34,0x719dfc,7],[52.6,-3.46,-28.7,0x4879ee,12],
     [32.01,-2.37,-26.32,0xfa141d,17],[34.51,-2.24,-29.01,0xff3714,11],[30.88,-2.95,-39.65,0x5edaff,21],[35.18,-2.63,-41,0x76baff,9],[38.54,-4.06,-40.49,0xffcc66,3.35],[26.64,-.17,-37.16,0xffcb84,9],
     [34.82,-2.35,-33.42,0xf3f6ed,13],[26.49,-2.77,-31.33,0xfff0ce,14],[46.4,-2.38,-42.66,0x90caff,23],
     [28.84,1.35,-25.98,0x8bceff,9],[25.57,1.334,-20.574,0xffebcc,19],[33,1,-32.86,0xfff6db,24],[46.1,.86,-42.18,0xaac9ff,14],[37.56,.78,-27.27,0xfff3dd,11],
     [42.11,1.39,-21.62,0xff190e,18],[49.88,1.39,-21.62,0xfd1813,17],[36.41,2.77,-18.12,0xfff6de,17],[40.68,2.57,-15.49,0x84dafb,17],[48.44,2.75,-15.41,0xc7eaff,22]],
   dock:[[36,-1.68,-20,0xffe6b9,28],[41,-1.68,-14,0xffea83,16],[39.35,-2,-14,0xff280b,5]],
   fold:[[49.6,-2.81,-1.4,0xceffec,8],[52.65,-.603,4.495,0xff280c,16],[56.694,1.64,9.241,0xffa742,12],[53,-2.14,10,0xffb557,9],[56.28,-.455,4.8,0xff1406,10],[48.43,-.582,3.401,0xe6ffdf,8],[53.6,-1.76,-5.4,0x92ddff,19],[62.88,-1.714,-.877,0xd7f8ff,21],[60.27,.564,7.51,0xc7ffdb,26],[64.451,-1.163,10.869,0xffecd7,54]],
   south:[[35.7,-1.22,12,0x80bc95,6],[40,-1.22,12,0xefa046,8]]
 };
 // Keep the same five light slots as before. Rank by distance, fading
 // a lamp before it is replaced so crossing a room boundary is invisible.
 const lamps=Object.values(rigs).flat().map(([x,y,z,c,power])=>({x,y,z,c,power,d:0}));
 const byDistance=(a,b)=>a.d-b.d,smooth=T.MathUtils.smoothstep;
 function illuminate({x,eye,z}){
   for(const b of lamps)b.d=Math.sqrt((x-b.x)**2+(eye-b.y)**2+(z-b.z)**2);
   lamps.sort(byDistance);
   const limit=Math.min(27,lamps[lights.length].d);
   for(let i=0;i<lights.length;i++){
     const l=lights[i],b=lamps[i];
     l.intensity=b.power*smooth(limit-b.d,0,3.4);
     l.position.set(b.x,b.y,b.z);l.color.setHex(b.c);
   }
   // The roof over the court and both aprons meet at different heights.
   // Fade over actual approaches instead of selecting an exposure per zone.
   const central=smooth(x,-28,-21)*(1-smooth(x,19,26));
   const north=1-smooth(z,-47+central*4,-42+central*3);
   const south=smooth(z,12,17)*smooth(x,-28,-23);
   const middle=central*(.16+.84*smooth(Math.abs(z),6,19));
   const eastWing=smooth(x,56,61)*smooth(z,6.5,14);
   // H3 reception overlaps the court's footprint but sits behind a full wall.
   const covered=(1-smooth(x,-15,-12.1))*smooth(z,-1,2)*(1-smooth(z,20.86,24.14));
   const terrace=(1-smooth(x,26.91,30.7))*smooth(x,22,24)*smooth(z,-24.48,-21.594)*(1-smooth(z,-18.42,-17.24))*smooth(eye,-1.63,-1.04);
   const works=smooth(x,64,70);
   const waterfront=Math.max(smooth(-x,52.7,61.2),smooth(z,28,32));
   const day=Math.max(view.throughGlass?1:0,waterfront,Math.max(north,south,middle,eastWing,terrace,works)*(1-covered),
     smooth(x,11.8,16)*(1-smooth(x,20,20.2))*smooth(z,-4.2,1)*(1-smooth(z,16,17)));
   const stair=smooth(x,49,51)*(1-smooth(x,57.9,58.1))*smooth(z,2,4.75)*(1-smooth(z,10.35,12.55));
   sun.intensity=.56+2.64*day;
   const radio=smooth(x,36.8,39)*(1-smooth(z,-24.5,-21.5))*smooth(z,-40.21,-38.69);
   const lobby=smooth(x,24,28)*(1-smooth(x,39.01,41.04))*smooth(z,-44.71,-41.83)*(1-smooth(z,-36.64,-35))*(1-smooth(eye,-2.13,.8));
   const reception=smooth(z,-45,-43)*(1-smooth(z,-36.8,-35.32))*smooth(x,29,32)*(1-smooth(x,38,41))*(1-smooth(eye,-3.29,-1.51));
   fill.intensity=1.39+.28*day-.629*stair-.516*radio-.66*lobby-.234*reception;
   fill.color.setRGB(.687-.151*radio,.847-.143*radio,1);
 }
 // Test the actual apertures, including their trim and the near plane.
 // Bounding volumes are allocated once. Both the scenery and the player
 // models use this frame's result, including when looking back through a door.
 const opening=(l,r,n,s,low,high)=>new T.Box3(new T.Vector3(l,low,n),new T.Vector3(r,high,s)).expandByScalar(.42);
 const foyerStair=opening(-49.76,-46.94,-31,-31,-8.9,-6),foyerFront=opening(-50.4,-35.6,-45,-41.1,-10.8,-5.66),labGate=opening(-44.3,-39.7,-45,-45,-10.6,-7.1),
   spinGate=opening(-41.85,-38.15,2,2,C,C+3.32),
   poolGate=opening(-41.55,-38.17,-8,-8,C,C+2.9),
   blueGate=opening(35.3,39.3,-45,-45,B,B+3.9),
   blueBack=opening(34.56,37.42,-23,-23,B,B+3.7),
   chamberDoors=opening(38,38,-35.4,-13.9,B,U+5.4),
   dockGate=opening(40.24,42.44,-12,-12,H,H+3.7),
   lobbyGate=opening(58,68,12,12,H-.8,3.33),southGate=opening(34,42,8,8,H,-.6),
   sideGate=opening(48,48,-3.12,-.96,H,H+3.7),
   observation=opening(46,48,1,7.84,-2.1,1.25),upperGate=opening(46,46,9,11.6,0,4),
   hallGate=opening(28,28,8.55,11.45,0,4);
 // Check both openings for a sightline along a corridor. A wide FOV can
 // contain both rectangles even if the wall between them fully blocks one.
 function through(x,z,near,far){
   const n=(near.min.z+near.max.z)*.5,s=(far.min.z+far.max.z)*.5;
   if((z-n)*(s-n)>0||Math.abs(n-z)<.55)return true;
   const t=(n-z)/(s-z);
   return x+(far.max.x-x)*t>=near.min.x&&x+(far.min.x-x)*t<=near.max.x;
 }
 function seePastSide(x,z,near,far){
   const side=(near.min.x+near.max.x)*.5;
   if(Math.abs(x-side)<.52)return true;
   for(const edge of [far.min.x,far.max.x]){
     const u=(side-x)/(edge-x);
     if(u>=0&&u<=1&&z+(far.max.z-z)*u>=near.min.z&&z+(far.min.z-z)*u<=near.max.z)return true;
   }
   return false;
 }
 const northEntry=opening(-24,24,-45.56,-32,-8,12),
   underNorth=opening(-14.8,12,-16,-16,-5.65,.2),underSouth=opening(-12,12,16,16,-5.65,.2),
   westEntry=opening(-24,-24,plan.spinGate.n,plan.spinGate.s,C,C+3.22),eastEntry=opening(27,27,20.55,28.25,-5,9),
   apronFront=opening(26.7,27,10.2,29.2,-7.35,8.08),galleryBase=opening(32.45,43.55,7.55,8.5,H,.2);
 // The north approach is much longer than the original plaza. Cull a
 // distant interior only if a solid face covers the entire projected entry.
 // Glass and the three removable wall sections never qualify.
 const plazaBounds=new T.Box3().setFromObject(groups.road).expandByScalar(4);
 const walls=north?[...north.worldArt,...plan.pieces.road.blocks].filter(b=>
   b.kind==='wall'&&!b.sealed&&!/glass|window|guard|parapet/i.test(b.style)):[];
 const blockers=walls.filter(b=>b.z< -45.3);
 // The same solid faces cull scenery and distant animated rigs. Test an
 // enclosing box, never just the centre, so a peek through a door survives.
 const actorBounds=new T.Box3();
 function hiddenBehindWall(p,{center:q,radius:r}){
   if(!view.active||!Number.isFinite(p.eye)||(q.x-p.x)**2+(q.z-p.z)**2<64)return false;
   actorBounds.min.copy(q).addScalar(-r);actorBounds.max.copy(q).addScalar(r);
   return K.covered(actorBounds,p);
 }
 const blueBend=opening(34.35,37.51,-36,-36,B,B+3);
 function openSight(p,gate,top){
   const {x,z,eye}=p;
   if(z>=-60||!Number.isFinite(eye))return true;
   const left=gate.min.x,right=gate.max.x,feet=gate.min.y;
   for(const b of blockers){
     let near,far;
     if(b.w>b.d){
       if(b.z<=z+.14)continue;
       near=far=(b.z-z)/(-45-z);
       if(x+(left-x)*near<b.x1+.02||x+(right-x)*near>b.x2-.02)continue;
     }else{
       if(!(x+.14<b.x&&b.x<left||x-.14>b.x&&b.x>right))continue;
       const u=(b.x-x)/(left-x),v=(b.x-x)/(right-x);
       near=Math.min(u,v);far=Math.max(u,v);
       if(!(near>0&&far<1)||z+(-45-z)*near<b.z1+.02||z+(-45-z)*far>b.z2-.02)continue;
     }
     const bottom=eye+(feet-eye)*(feet>eye?near:far);
     const high=eye+(top-eye)*(top>eye?far:near);
     if((bottom>=b.base+.02||b.style==='fence'&&b.z===-60)&&high<b.h-.035)return false;
   }
   return true;
 }
 const southSight=opening(-212,212,30.85,285,-13,20);
 const portGate=opening(-48,-44,29,29,C+1.2,C+3.84);
 const cargoGate=opening(-54,-54,-3.7,-.3,C,C+3.3),westRoad=opening(-53,-53,-56,-50,-10.6,-6.7),
   outerDock=opening(27,68,12,33,-7.35,10),frontBed=opening(-24,27,16,31,-7.6,9),
   testGate=opening(33,41,33,33,-5,-.61),
   tankGate=opening(61,61,22,27,-5,-.56),
   westSpan=opening(-153,-50,-111,58,-11,13),eastSpan=opening(30,164,-51,116,-11,16);
 // Match the real glass panels. Include the reveal to keep a leaned,
 // magnified or crouched camera continuous through the last pane.
 const westPane=opening(-14.85,-14.75,-27,-10,0,4),
   eastPane=opening(19.94,20.1,-4,14,0,4.1),
   westTurn=opening(-19,-19,-26.8,-24.4,0,3.14),
   exitEast=opening(12,20,15.65,16.45,-3.16,8);
 // Project the sight cone through the actual glass, in addition to the
 // camera frustum. Reject a batch only when its entire box misses the pane.
 const windowCone=new T.Frustum();
 function missesPane(box){return !windowCone.intersectsBox(box)}
 function framePane(p,pane,x,dir){
   const d=(x-p.x)*dir,y=p.eye,z=p.z,planes=windowCone.planes;
   if(d<=.05||!Number.isFinite(y))return null;
   // Side planes meet at the camera. Keep a reveal margin at all four edges.
   const a=dir*(z-pane.min.z),b=dir*(pane.max.z-z),
     c=dir*(y-pane.min.y),e=dir*(pane.max.y-y);
   planes[0].setComponents(a,0,d,-a*p.x-d*z);
   planes[1].setComponents(b,0,-d,-b*p.x+d*z);
   planes[2].setComponents(c,d,0,-c*p.x-d*y);
   planes[3].setComponents(e,-d,0,-e*p.x+d*y);
   planes[4].setComponents(dir,0,0,-dir*x+.4);
   planes[5].setComponents(-dir,0,0,dir*x+400);
   return missesPane;
 }
 const view={};
 function prepare(k,p,f,open=false,throughGlass=false,zoom=1){
   const {x,y,z}=p;
   const westGlass=!k&&y> -1.9&&x< -14.5&&z>=-32.1&&z< -3.5&&
     (x> -19.46||z> -12.5&&x> -23||z< -14.4&&f.intersectsBox(westTurn))&&f.intersectsBox(westPane);
   const eastGlass=!k&&y> -1.9&&x>19.28&&x<28.46&&z>=-9.3&&z<14.4&&f.intersectsBox(eastPane);
   view.throughGlass=throughGlass||westGlass||eastGlass;
   const onShore=k==='coast',westView=onShore&&x< -52&&z<12&&f.intersectsBox(westRoad);
   const fromSea=onShore&&z>17&&f.intersectsBox(frontBed);
   const districtView=k==='north',inCourt=k==='court',outside=k==='road'||westView||onShore&&x>=55&&z< -14&&f.intersectsBox(plazaBounds)||districtView&&f.intersectsBox(plazaBounds),inBlue=k==='blue',inDock=k==='dock',inHall=!k&&x>=28,
     inStair=k==='fold',inSouth=k==='south',inLab=!k&&x<=-19&&z< -18;
   const blueStair=inBlue&&x<27&&z> -39&&z< -36;
   // The canal is behind the north doors. The loading hall also has
   // a full-length west wall, so only its south bay can frame a door.
   const insideWorks=districtView&&x>102.6&&x<146.4&&z> -68.9&&z< -43.1;
   const apron=outside&&(!districtView&&!westView||z< -44.94);
   const acrossBay=gate=>!insideWorks||gate.max.z<=-43.1||z> -43.65||
     x+(gate.max.x-x)*(-43.1-z)/(gate.max.z-z)>=107.1;
   const blueFront=apron&&f.intersectsBox(blueGate)&&acrossBay(blueGate)&&openSight(p,blueGate,B+3.36);
   const labFront=apron&&f.intersectsBox(labGate)&&acrossBay(labGate)&&openSight(p,labGate,-7.14);
   const pool=k==='spin'&&y< -3.4&&f.intersectsBox(poolGate)&&(z<2.5||f.intersectsBox(spinGate)&&through(x,z,spinGate,poolGate));
   view.intoWest=(inCourt||outside&&z> -61)&&x> -15&&z<0&&f.intersectsBox(westPane);
   view.intoEast=(inCourt||onShore&&z>=29||inSouth)&&x<20.35&&z> -8&&f.intersectsBox(eastPane);
   view.west=!k&&x<24||labFront||pool||view.intoWest;
   const stairWindow=f.intersectsBox(sideGate)||f.intersectsBox(observation)||f.intersectsBox(upperGate);
   // Two perpendicular apertures connect the south apron to the east
   // laboratory. Check the far gate as well, before the camera crosses.
   const eastBound=inCourt&&z>=10&&f.intersectsBox(eastEntry);
   const westBound=inCourt&&z>=12&&f.intersectsBox(westEntry);
   const pastApron=eastBound&&f.intersectsBox(southGate)&&seePastSide(x,z,eastEntry,southGate);
   const pastDock=inBlue&&y< -1.6&&z>=-33&&f.intersectsBox(blueBack)&&f.intersectsBox(dockGate)&&through(x,z,blueBack,dockGate);
   // Looking uphill from the test range, the lower hall is visible through
   // the truck lane even before the eye crosses into the H4 forecourt.
   const pastBridge=onShore&&z>=28.85&&f.intersectsBox(testGate)&&
     f.intersectsBox(southGate)&&through(x,z,testGate,southGate);
   const hall=inHall||pastApron||pastBridge||pastDock||inDock&&f.intersectsBox(dockGate)||inSouth&&f.intersectsBox(galleryBase)||
     inStair&&stairWindow||!k&&x>=19.3&&z> -5&&f.intersectsBox(hallGate);
   view.east=view.intoEast||hall||!k&&(x>=-19||x> -23&&z> -12.35);
   view.lowerHall=pastApron||pastBridge||pastDock;
   // A player on the upper floor can still look down into the hall. Only
   // skip a building when the entry is out of view or a solid deck intervenes.
   const fromWest=k==='spin'&&y< -4.2&&(z>22.05||x> -30.94&&z>=13.5)&&f.intersectsBox(westEntry);
   const fromEast=inSouth&&f.intersectsBox(apronFront)||inHall&&z<8&&y< -1.3&&f.intersectsBox(southGate)&&through(x,z,southGate,eastEntry)&&f.intersectsBox(eastEntry);
   const toNorth=westGlass||inCourt&&(z<=-15.4||f.intersectsBox(underNorth)),
     toSouth=eastGlass||inCourt&&(z>=15.4||f.intersectsBox(underSouth)||f.intersectsBox(exitEast));
   const road=groups.road.visible=outside||toNorth&&f.intersectsBox(northEntry)||
     inLab&&x<=-29.75&&y< -5.38&&f.intersectsBox(labGate)&&(z< -30.3||x< -45.8&&f.intersectsBox(foyerStair)&&through(x,z,foyerStair,labGate))||
     !blueStair&&(inBlue||inDock&&f.intersectsBox(blueBack)&&through(x,z,blueBack,blueGate))&&y< -1.6&&f.intersectsBox(blueGate);
   const spin=groups.spin.visible=k==='spin'||onShore&&z>28.5&&f.intersectsBox(portGate)||onShore&&x< -53.38&&f.intersectsBox(cargoGate)||westBound||fromEast&&f.intersectsBox(westEntry)&&seePastSide(x,z,eastEntry,westEntry)||!k&&x<=-22.65&&z>=-32&&z<=-8&&(x> -46||z> -28.5)&&f.intersectsBox(poolGate);
   // The catwalk looks down through the southwest bay doorway into
   // cargo. Height alone cannot hide the space behind the threshold.
   const dock=groups.dock.visible=inDock||inBlue&&!blueStair&&f.intersectsBox(blueBack)||
     blueFront&&f.intersectsBox(blueBack)&&through(x,z,blueGate,blueBack)||
     hall&&f.intersectsBox(dockGate)&&(!inSouth||through(x,z,southGate,dockGate));
   const blue=groups.blue.visible=inBlue||blueFront||
     dock&&f.intersectsBox(blueBack)&&(inDock||through(x,z,dockGate,blueBack));
   // Neither north door has a direct view into the plaza behind its own
   // wall. Rendering its tower here would protrude into the pool ceiling.
   const seeGarden=apron&&f.intersectsBox(northEntry)&&acrossBay(northEntry)&&openSight(p,northEntry,1);
   const garden=groups.garden.visible=toNorth||seeGarden;
   // The south window and the avenue share the same meshes and depth
   // buffer. The exterior casing of the suite must not seal its own window.
   const street=fromSea||toSouth||fromWest||fromEast||seeGarden&&f.intersectsBox(underSouth)&&through(x,z,underNorth,underSouth);
   const avenue=groups.avenue.visible=street||throughGlass;
   groups.court.visible=inCourt||garden||street;
   if(groups.closedGates)groups.closedGates.visible=road&&!open;
   if(district)district.prepare(f,p,(road||districtView||onShore||throughGlass||inSouth&&x>46)&&open);
   // The new north bank sits beyond the old ring of distant mountains.
   const span=open?2.65:1;
   if(groups.horizon.scale.x!==span){
     groups.horizon.scale.set(span,1,span);groups.horizon.updateMatrix();
   }
   groups.front.visible=blue||road;
   groups.back.visible=blue||dock;
   groups.chamber.visible=blue&&!blueStair&&(!districtView&&!westView||through(x,z,blueGate,blueBend))&&(inBlue&&x>=37.65&&z>=-39.4||f.intersectsBox(chamberDoors));
   const visitor=inStair&&x>57.42&&f.intersectsBox(lobbyGate);
   const tankView=districtView&&x>68&&z> -35&&f.intersectsBox(outerDock);
   const south=groups.south.visible=inSouth||tankView||onShore&&f.intersectsBox(outerDock)||visitor||eastBound||fromWest&&f.intersectsBox(eastEntry)&&seePastSide(x,z,westEntry,eastEntry)||hall&&f.intersectsBox(southGate)&&
     (!inDock||through(x,z,dockGate,southGate));
   const pastEastRamp=onShore&&x>60.55&&z>11.6&&f.intersectsBox(tankGate)&&seePastSide(x,z,tankGate,lobbyGate);
   const fold=groups.fold.visible=inStair||hall&&stairWindow||(inSouth&&x>48||pastEastRamp)&&f.intersectsBox(lobbyGate);
   groups.visitorFront.visible=fold||south;
   // A view across the estuary can see the outside of both laboratories
   // even if the door, stair core and interiors are all behind solid walls.
   const canalView=onShore||districtView&&x>=54||k==='road'&&x>42;
   const shoreSight=onShore||avenue||south||districtView||road||spin&&z>21&&f.intersectsBox(portGate)||spin&&z<4&&f.intersectsBox(cargoGate);
   if(coast)coast.prepare(f,p,shoreSight&&(onShore||f.intersectsBox(southSight)||f.intersectsBox(westSpan)||f.intersectsBox(eastSpan)));
   else groups.southBank.visible=(avenue||canalView||inSouth)&&f.intersectsBox(southSight);
 if(crossings)crossings();
   groups.eastFacade.visible=canalView||south||avenue;
   if(coast)groups.labRoofs.visible=canalView||south||avenue||road||districtView||garden||inCourt||throughGlass;
   groups.darkExterior.visible=fold||groups.eastFacade.visible;
   groups.blueExterior.visible=blue||canalView;
   groups.spinEdge.visible=spin||avenue||canalView;
   groups.apronEdge.visible=south||avenue||canalView;
   const foyer=groups.foyerFront.visible=road||inLab&&x< -29.75&&(z< -30.3||x< -45.8&&f.intersectsBox(foyerStair))&&y< -5.38&&f.intersectsBox(foyerFront);
   view.active=onShore||view.throughGlass||districtView||foyer||spin||blue||dock||south||fold||inCourt;
   sky.visible=groups.horizon.visible=onShore||coast?.active||districtView||road||south||garden||avenue;
   if(view.active){
     const blocked=districtView?district?.factoryMask(f,p):
       westGlass&&x> -22.6?framePane(p,westPane,-14.8,1):
       eastGlass&&x<27.7?framePane(p,eastPane,20,-1):null;
     K.cull(f,p,blocked,zoom);
     if(view.intoEast&&!hall&&K.covered(eastPane,p))view.intoEast=view.east=false;
     if(view.intoWest&&!labFront&&!pool&&K.covered(westPane,p))view.intoWest=view.west=false;
   }
   return view;
 }
 function render(camera,p,k){
   if(!view.active)return;
   sky.position.copy(camera.position);
   illuminate(p);
   renderer.render(scene,camera);
 }
 return {scene,render,prepare,hiddenBehindWall,refreshLight(){sun.shadow.needsUpdate=true},shows:(k,z)=>k==='north'?district?.active:k==='coast'?coast?.active:groups[k==='court'?courtyard(z):k].visible};
}

// The same elevated volumes are used for the skyline from the perimeter,
// the loading apron below the canopy and the overhead survey. Lower decks
// step back around the executive windows so the planted courts stay open.
function buildLabRoofs(K,plan,{plate,steel,frame,iron,silver,white,green,acid}){
 const {box,beam,layer,mobile}=K;
 const ink=0x223746,glazing=0x345567,snow=0xcad3d3,half=Math.PI/2;
 const colors=[0,0x70ab45,0x2885ac,0x19968c,0x388853];
 const ribs=[-1,1];
 layer('labRoofs');
 for(const a of plan.pieces.court.roofs){
   if(a.style!=='labRoof')continue;
   const {x,z,w,d,x1,x2,z1,z2,h,base,lab,part}=a;
   const tint=colors[lab];
   if(part==='executive'){
     const gold=0xdca949;
     box(x,(h+base)*.5,z,w,h-base,d,steel);
     box(x,h,z,w-.084,.123,d-.052,0x768894);
     for(let k=-4;k<=4;k++)box(x+2.57*k,h+.076,z,.084,.052,d-.29,0x9dabb0);
     for(const dir of ribs){
       box(x+dir*(w/2-.14),h+.125,z,.209,.31,d,silver);
       box(x,h+.125,z+dir*(d/2-.14),w,.308,.212,silver);
       box(x+dir*(w/2-.11),base+.084,z,.294,.132,d-.032,gold);
       box(x,base+.081,z+dir*d/2,w,.128,.123,gold);
       const v=dir*10.55;
       box(0,h+.243,v,15.431,.347,5.019,iron);
       box(0,h+.429,v,15.064,.157,4.686,glazing);
       for(let j=-4;j<=4;j++)box(1.737*j,h+.548,v,.113,.132,4.847,snow);
       for(const k of ribs)box(0,h+.501,v+k*2.401,15.41,.163,.124,gold);
     }
     continue;
   }
   if(part==='canopy'){
     box(x,(base+h)/2,z,w,h-base,d,0x233546);
     box(x1-.037,h-.085,z,.123,.195,d,silver);
     if(w>20){
       box(x,h-.095,z2+.034,w+.15,.193,.171,silver);
       box(x,base+.13,z2+.041,w+.13,.21,.122,green);
       box(x,base+.035,z2+.104,w-.15,.033,.062,acid);
       box(x2+.021,h-.08,z,.137,.194,d,silver);
       for(let i=0;i<8;i++){
         const u=x1+.31+i*(w-.62)/7;
         box(u,base-.114,26.013,.17,.24,9.55,iron);
         // Paired outriggers start on the end wall of the laboratory.
         const wallZ=i<3?21.16:15.84;
         beam([u,h+.055,z2-.64],[i<3?Math.max(u,20.33):u,i<3?8.57:8.86,wallZ],.122,steel);
         box(u,h+.037,z2-.64,.378,.201,.42,silver);
         if(i<7){
           box(u+2.34,base-.047,28.87,2.57,.128,.271,frame);
           box(u+2.34,base-.129,28.87,2.37,.042,.163,white);
         }
       }
     }
     continue;
   }
   if(part==='riser'){
     box(x,(h+base)/2,z,w,h-base,d,0x71848c);
     // Short clerestory lights over the loading door, below the header.
     if(lab===4)for(let k=0;k<10;k++){
       const u=x1+1.012+k*(w-2.024)/9;
       box(u,h-1.356,z2+.035,1.917,1.76,.136,iron);
       box(u,h-1.329,z2+.119,1.712,1.505,.072,glazing);
       box(u,h-.821,z2+.16,1.66,.071,.072,0x87a8ad);
     }
     continue;
   }
   const main=part==='hall';
   const tone=main?0x2d434f:0x405260;
   box(x,(h+base)/2,z,w,h-base,d,tone);
   box(x,h-.05,z,w+.186,.118,d+.178,main?0x98a7aa:0x677984);
   for(const v of ribs){
     const b=x+v*(w*.5-.116),c=z+v*(d*.5-.116);
     box(b,h+.119,z,.185,.257,d,silver);
     box(x,h+.119,c,w,.257,.185,silver);
     if(main){
       box(x,base+.251,c+v*.164,w+.136,.134,.141,tint);
       box(b+v*.171,base+.251,z,.142,.134,d,tint);
       const count=Math.round(w/1.47);
       for(let j=0;j<count;j++){
         const u=x1+w*(j+.5)/count;
         box(u,(h+base)/2+.068,c+v*.147,.116,h-base-.484,.139,steel);
       }
       const n=Math.round(d/1.54);
       for(let j=0;j<n;j++)box(b+v*.159,(h+base)/2+.068,z1+d*(j+.5)/n,.144,h-base-.485,.122,steel);
     }
   }
   if(!main)continue;
   // Alternating sheets and paired glazed strips. Place the glazing
   // asymmetrically on each hall to give the roofline its own landmark.
   const bays=Math.round(w/4);
   for(let i=1;i<bays;i++)box(x1+i*w/bays,h+.058,z,.101,.077,d-.55,0x72878e);
   const north=lab<=2,offset=(lab===1||lab===4?1:-1)*(w/2-5.3);
   for(const v of ribs){
     const cx=x+offset+v*1.43,cz=z+(north?1:-1)*d*.17,depth=d*.43;
     box(cx,h+.129,cz,2.306,.207,depth,iron);
     box(cx,h+.233,cz,2.015,.097,depth-.3,0x527380);
     for(let i=0;i<7;i++)box(cx,h+.299,cz+(i-3)*(depth-.27)/6,2.114,.069,.131,snow);
   }
   const m=x-offset,v=z+(north?-1:1)*(d/2-4.7);
   box(m,h+.133,v,4.37,.212,6.11,steel);
   for(const j of ribs){
     const u=v+j*1.372;
     box(m,h+.591,u,3.687,.79,2.368,snow);
     box(m,h+1.007,u,3.411,.094,2.06,ink);
     for(let i=0;i<(mobile?4:8);i++)box(m-1.439+i*(mobile?.956:.41),h+1.09,u,.151,.113,2.03,0x70838c);
   }
 }
 // Triangular cantilevers support the end of the H3 roof above the
 // apron. They terminate on the solid wall, leaving the full lane clear.
 for(let j=0;j<4;j++){
   const u=-22.78+3.196*j;
   box(u,5.847,25.446,.244,.342,9.11,steel);
   beam([u,3.146,21.28],[u,5.761,29.075],.187,iron);
   for(let i=1;i<5;i++)beam([u,3.152+i*.516,21.28+i*1.558],[u,5.777,21.28+i*1.558],.099,steel);
   if(j===3)continue;
   for(const z of [23.26,27.73]){
     box(u+1.598,5.89,z,2.083,.239,.247,frame);
     box(u+1.598,5.74,z,1.81,.063,.137,white);
   }
 }
 box(-18.226,5.774,29.59,11.72,.409,.234,steel);
 box(-18.226,5.803,29.755,11.78,.126,.119,0x2eb5ab);
 // Emphasise H4 on the tall chamber. The separate visitor wing sits
 // below the sign, aligned with its own glass entrance at street level.
 box(48.123,10.35,-.78,2.311,2.217,8.71,steel);
 box(49.293,10.247,-.78,.41,2.44,9.245,frame);
 plate(49.524,10.247,-.78,8.871,'H4   /   黑室','DARK LAB   /   HIGH BAY',half,'#a9ff83');
}

// The visitor entrance and the H1 front sign used to end at the edge of
// their respective plazas. Close the returns along the water, outside the
// playable envelope. The original room walls are batched by makePart.
function buildCanalFacades(K,{plate,steel,frame,iron,silver,white,acid,green},plan){
 const {box,tile,beam,layer}=K,half=Math.PI/2;
 const concrete=tile(0xb9c4c1,1,1,3.5),metal=tile(0x899b9f,1,1,3.5);
 const shade=0x233546,glass=0x32596b,trim=0x77dc61;
 layer('eastFacade');
 function cornice(x,z,w,d,roof,accent){
   const east=x+w/2,north=z-d/2;
   box(x,roof-1.076,z,w,2.15,d,shade);
   box(x,roof-.067,z,w+.33,.17,d+.33,silver);
   box(x,roof-2.061,z,w+.25,.183,d+.25,frame);
   box(east+.085,roof-1.917,z,.117,.093,d,accent);
   box(x,roof-1.917,north-.085,w,.093,.117,accent);
   const count=Math.ceil(d/.55);
   for(let i=0;i<count;i++)box(east+.036,roof-.972,z+d*((i+.5)/count-.5),.113,1.624,.064,steel);
   const n=Math.ceil(w/.61);
   for(let i=0;i<n;i++)box(x+w*((i+.5)/n-.5),roof-.972,north-.038,.069,1.624,.093,steel);
 }
 // The high bay reaches the roof of the satellite chamber. The stepped
 // wing at its foot houses the east stair and the visitor gallery.
 box(48.36,6.13,-1.95,.61,3.98,20.18,concrete);
 box(38.33,6.13,-12.205,20.67,3.98,.292,concrete);
 cornice(38.48,-1.95,21.34,20.58,10.31,green);
 if(plan.coast){
   // The H4 gallery steps down to a suspended rain canopy. Both shells
   // use the same outer profiles for geometry, overhead and shot tests.
   const deck=plan.pieces.south.roofs,cover=deck.find(b=>b.style==='h4Awning');
   for(const b of deck)if(b.style==='h4Return'||b===cover){
     box(b.x,(b.h+b.base)/2,b.z,b.w,b.h-b.base,b.d,b===cover?shade:metal);
     box(b.x,b.h-.07,b.z2+.043,b.w+.13,.148,.143,silver);
     for(const x of [b.x1,b.x2])box(x,b.h-.1,b.z,.126,.184,b.d,silver);
   }
   const {x,z,w,d,h,base,x1,z2}=cover;
   box(x,base+.126,z2+.065,w+.12,.182,.091,green);
   box(x,base+.057,z2+.131,w-.022,.031,.042,trim);
   for(let i=0;i<=5;i++){
     const u=x1+.34+i*(w-.68)/5;
     box(u,base-.074,z,.13,.176,d-.13,iron);
     for(const s of [-1,1])beam([u+s*.052,h+.01,z2-.52],[u+s*.052,5.87,15.9],.063,frame);
     if(i===5)continue;
     const v=u+(w-.68)/10;
     box(v,base-.063,22.65,2.762,.099,.284,frame);
     box(v,base-.127,22.65,2.536,.03,.175,white);
     box(v,base-.051,17.31,2.117,.076,.275,iron);
     box(v,base-.1,17.31,1.876,.032,.14,white);
   }
 }
 // Close the machinery recess above the low service roof. The transfer
 // corridor runs below -0.52, so this return stays outside its ceiling.
 box(51.68,1.91,-8.865,6.99,4.78,7.78,metal);
 box(55.614,-1.742,-10.85,4.86,5.464,3.855,concrete);
 box(56.43,1.985,-8.874,3.26,4.064,7.817,concrete);
 box(56.41,4.178,-8.889,3.62,.396,8.042,iron);
 box(58.076,1.982,-8.952,.136,2.427,5.821,frame);
 for(let j=0;j<7;j++)box(58.179,1.02+j*.317,-8.952,.271,.11,5.661,steel,0,.31);
 for(const z of [-12.262,-5.697]){
   box(58.154,.022,z,.39,7.981,.395,iron);
   box(58.367,2.062,z,.062,3.427,.199,trim);
 }
 box(58.109,.415,-8.953,.172,.128,6.689,green);
 box(52.45,4.796,3.42,10.92,1.17,16.89,steel);
 cornice(52.45,3.42,11.19,17.12,6.85,green);
 // Lower the exhibition wing to the height of the visitor entrance.
 // Keep the mouth of the visitor entrance and its glass clear below it.
 box(62.979,plan.coast?4.244:4.92,3.45,10.09,plan.coast?.586:1.806,16.862,concrete);
 cornice(62.979,3.45,10.25,17.082,plan.coast?6.51:8.139,plan.coast?steel:trim);
 for(const z of [-4.86,6.68,11.51]){
   box(68.153,1.47,z,.326,8.83,.44,iron);
   box(68.33,2.81,z,.052,5.8,.204,trim);
   box(68.36,4.56,z,.043,2.15,.091,acid);
 }
 // A recessed strip with bronzed mullions and a sill on both returns.
 box(68.122,2.433,.914,.124,1.535,10.9,frame);
 for(let i=0;i<7;i++){
   const z=-3.765+1.558*i;
   box(68.194,2.45,z,.037,1.344,1.46,i%3===0?0x44697c:glass);
   box(68.23,2.93,z,.067,.07,1.52,silver);
 }
 box(68.252,1.617,.924,.51,.161,11.171,steel);
 box(68.207,3.308,.924,.47,.215,11.183,iron);
 box(68.144,2.584,9.064,.109,5.911,4.174,frame);
 for(let i=0;i<6;i++)box(68.324,2.58,7.319+.683*i,.443,5.975,.159,silver,-.67);
 const signY=plan.coast?4.223:4.728;
 box(68.258,signY,1.21,.324,plan.coast?1.77:2.18,plan.coast?6.59:7.7,frame);
 if(plan.coast)plate(68.438,signY,1.21,6.21,'黑室   /   东展厅','H4    /    EAST GALLERY',half,'#a9ff83');
 else plate(68.438,signY,1.21,7.47,'H4   /   黑室','DARK LAB    /    TEST BAY',half,'#a9ff83');
 // The north face is the first one visible from the loading spur.
 box(63.06,4.584,-5.101,9.943,2.77,.216,metal);
 for(let i=0;i<8;i++){
   const x=58.71+i*1.239;
   box(x,2.313,-5.128,1.195,1.77,.116,frame);
   box(x,2.313,-5.207,1.101,1.566,.043,glass);
   box(x,2.985,-5.24,1.126,.078,.082,silver);
 }
 for(const x of [58.23,67.74]){
   box(x,1.24,-5.279,.539,9.06,.42,iron);
   box(x,1.87,-5.507,.243,7.74,.056,trim);
 }
 box(62.985,signY,-5.233,7.69,1.99,.16,frame);
 plate(62.985,signY,-5.332,7.47,'H4   /   黑室','DARK LAB    /    TEST BAY',Math.PI,'#a9ff83');
 // H1's observation suite steps up twice to meet the existing plaza
 // elevation and support the two radomes and communications mast.
 box(39.01,5.97,-41.905,30.795,6.304,6.018,concrete);
 cornice(39.01,-41.856,30.934,6.108,10.622,green);
 box(46.03,5.246,-29.38,15.997,1.628,19.195,metal);
 cornice(46.03,-29.38,16.221,19.313,7.597,green);
 box(54.275,3.731,-16.27,.401,.18,7.31,steel);
 for(const z of [-36.13,-29.45,-22.77]){
   box(54.18,3.706,z,.34,3.51,.417,iron);
   beam([54.23,3.16,z],[54.951,5.295,z],.188,steel);
   box(54.54,5.223,z,1.023,.155,.25,frame);
 }
 box(54.54,5.298,-29.45,.933,.197,14.117,frame);
 box(54.238,4.47,-29.45,.271,1.48,9.26,frame);
 for(let i=0;i<7;i++)box(54.388,4.47,-33.372+1.309*i,.047,1.287,1.195,glass);
}
