'use strict';
// +X east. The two inner facades face each other across the north approach.
function buildNorthWings(K){
 const {box,beam,sign,mat,stamp}=K;
 const pi=Math.PI,steel='#394653',sill='#293039',black='#172027',rim='#9da6aa';
 const lit=mat('#f6f4df',{emissive:0xd7e1eb});
 const flare=stamp((c,w,h)=>{
   let g=c.createRadialGradient(w/2,h*.13,0,w/2,h*.13,w*.5);
   g.addColorStop(0,'#ffffefef');g.addColorStop(.15,'#ffddab6c');g.addColorStop(.52,'#ffddab28');g.addColorStop(1,'#ffd89900');
   c.fillStyle=g;c.fillRect(0,0,w,h);
 },128,128);
 const nameplate=(a,b)=>stamp((c,w,h)=>{
   c.fillStyle='#f6f8fa';
   c.font='bold 174px Arial'; c.fillText(a,24,159);
   c.font='bold 48px Arial';c.fillText(b,29,231);
 });
 const north=[nameplate('H2','B U O Y A N C Y   L A B'),nameplate('H1','C O M P A C T   R A N G E')];
 const logo=stamp((c,w,h)=>{
   c.fillStyle='#e7e8e7';c.font='bold 158px Arial';c.fillText('HΛWK',301,190);
   c.save();c.translate(163,127);c.rotate(pi/4);c.strokeStyle='#e7e8e7';c.lineWidth=22;c.strokeRect(-62,-62,124,124);
   c.fillRect(-29,-63,25,90);c.fillRect(14,-8,25,75);c.restore();
 });
 // Fine ribbed cladding and mottled concrete share one tiled grain.
 function cladding(cold){
   const tex=stamp((ctx,w,h)=>{
     let seed=121,rr=()=>(seed=Math.imul(seed,16807)>>>0)/4294967296;
     ctx.fillStyle='#efefef';ctx.fillRect(0,0,w,h);
     for(let i=0;i<48000;i++){
       ctx.fillStyle=rr()<.5?'#00000007':'#ffffff10';
       ctx.fillRect(rr()*w,rr()*h,rr()*7,rr()*10);
     }
     if(cold)for(let i=0;i<w;i+=32){
       ctx.fillStyle='#00000058';ctx.fillRect(i,0,5,h);
       ctx.fillStyle='#ffffff';ctx.fillRect(i+6,0,4,h);
       ctx.fillStyle='#00000014';ctx.fillRect(i+13,0,8,h);
     }
   },512,512).map;
   return mat(cold?'#444b54':'#cccacb',{map:tex});
 }
 const shell=cladding(true),concrete=cladding(false);
 for(const f of [-1,1]){
   K.layer(f===-1?'fuli':'exterior');
   const blue=f===1,X=blue?19.6:-19,D=blue?35:37,W=blue?26.4:27;
   const accent=blue?'#58a736':'#2f73b4',deep=blue?'#1f6127':'#194378';
   const x=u=>X+f*u, z=v=>v-45;
   const B=(u,y,v,w,h,d,c,rx=0,rz=0)=>box(x(u),y,z(v),w,h,d,c,0,f*rz,rx);
   const A=(a,b,w,c,d=w)=>beam([x(a[0]),a[1],z(a[2])],[x(b[0]),b[1],z(b[2])],w,c,d);
   const S=(u,y,v,w,h,m)=>sign(x(u),y,z(v),w,h,m,-f*pi/2);
   const F=(u,y,v,w,h,m)=>sign(x(u),y,z(v),w,h,m,pi);
   const lamp=(u,y,v)=>{B(u,y,v,.47,.1,.18,lit);F(u,y-.66,v-.13,1.9,1.78,flare)};
   // Narrow enamel lightbox with diagonal graphic and the wing code.
   const banner=stamp((c,w,h)=>{
     c.fillStyle=blue?'#8dce45':'#3296e5';c.fillRect(0,0,w,h);
     c.fillStyle='#f6faf9';c.fillRect(12,0,97,h*.76);
     c.beginPath();c.moveTo(8,h*.79);c.lineTo(104,h*.79);c.lineTo(104,h);c.closePath();c.fill();
     c.save(); c.translate(44,h*.18);c.rotate(pi*.5);
     c.fillStyle=blue?'#77ba40':'#2473c9';c.font='bold 40px Arial';c.fillText(blue?'H1   /   RANGE':'H2   /   LAB',0,0);
     c.restore();c.fillStyle='#fff';c.fillRect(8,h*.75,w-16,9);
   },128,1024);
   function ribbon(u,b,t,v){
     B(u,(b+t)/2,v,1.94,t-b,.28,black);
     B(u,(b+t)/2,v-.14,1.52,t-b,.13,accent);
     F(u,(b+t)/2,v-.23,1.34,t-b-.1,banner);
   }
   // Podium, inset north entrance, tall prefabricated piers.
   const entry=blue?5.45:23;
   B(-.02,3.75,D/2,.16,2,D-.45,deep);
   if(blue){
     B(W/2,4.86,D/2+.28,W,4.22,D-.56,'#666a6d');
     B(W/2,3.75,.24,W+.04,2,.17,deep);
     B(entry,4.83,.04,6.1,4.14,.52,sill);
     for(let j of [-1,1]){
       B(entry+j*1.13,4.7,-.25,2.19,3.65,.19,'#4b555b');
       B(entry+j*1.13,5.34,-.36,1.64,1.12,.09,'#284651');
       for(let k=0;k<4;k++)B(entry+j*1.13,5+k*.21,-.42,1.5,.043,.05,'#5d92ac');
       B(entry+j*2.42,4.69,-.38,.24,3.82,.32,steel);
       lamp(entry+j*2.67,6.36,-.41);
     }
   }else{
     // Shell only. The open sliding entrance spans world x -44.3 to -39.7.
     K.layer('exterior');
     const base='#666a6d';
     box(-40.95,7.15,-45.12,9.9,.55,.22,base);
     for(const u of [.12,W-.12])B(u,4.85,D/2,.24,4.1,D,base);
     B(W/2,4.85,D-.12,W,4.1,.24,base);
     for(const [a,b] of [[0,entry-2.3],[entry+2.3,W]]){
       B((a+b)/2,4.85,-.12,b-a,4.1,.24,base);
       B((a+b)/2,3.75,-.245,b-a,2,.065,deep);
     }
     B(entry,6.75,-.335,7.56,.3,.67,sill);
     B(entry,6.61,-.58,4.36,.02,.16,lit);
     // Retracted leaves stay entirely outside the walking volume.
     for(const j of [-1,1]){
       const leaf=entry+j*2.98;
       B(leaf,4.7,-.36,1.36,3.8,.16,sill);
       B(leaf,4.72,-.47,1.16,3.47,.07,'#234653');
       B(leaf,5.85,-.511,1.11,.87,.02,'#385e69');
       B(leaf,4.37,-.523,1.15,.12,.025,'#75b3d4');
       B(entry+j*2.38,4.7,-.47,.16,3.8,.34,steel);
       B(entry+j*2.38,4.7,-.646,.034,3.52,.02,rim);
       B(entry+j*3.71,4.7,-.45,.19,3.8,.43,sill);
       lamp(leaf,6.37,-.58);
     }
   }
   B(entry,6.81,blue?-.74:-.955,8.6,.28,blue?2.33:1.91,steel);
   B(entry,6.92,-1.89,8.63,.072,.1,rim);
   for(let j of [-1,1])A([entry+3.35*j,6.79,-1.8],[entry+3.35*j,7.91,-.05],.04,sill);
   const top=blue?17.1:21.45;
   if(!blue)K.layer('fuli');
   const under=blue?6.89:7.61;
   B(W/2,(top+under)/2,D/2,W-.4,top-under,D-.34,'#777d80');
   for(let i=0;i<7;i++){
     const w=W/7,u=(i+.5)*w;
     B(u,(top+7)/2,.03,w-.04,top-7,.35,concrete);
     B(u,7,-.02,w-.054,.21,.42,rim);
   }
   for(let i=0;i<8;i++){
     const v=(i+.5)*D/8,d=D/8-.044;
     for(let j=0;j<3;j++){
       const h=(top-7)/3;
       B(0,7+h*(j+.5),v,.44,h-.04,d,concrete);
     }
     B(-.19,6.94,v,.22,.22,d,accent);
     B(-.28,6.72,v,.66,.2,d,steel);
     A([-.32,6.7,v],[0,6.19,v],.1,steel);
     B(W,top/2+3.4,v,.25,top-7,d,concrete);
   }
   B(0,(top+7)/2,0,.39,top-7,.39,sill);
   for(let i=7.52;i<top;i+=1.76)B(-.18,i,-.18,.19,.075,.19,rim);
   // Profiled overhanging parapet, steel soffit and rim guards.
   function cap(a,b,v0,v1,y0,y1){
     const h=y1-y0,y=y1-h/2,u=(a+b)/2,v=(v0+v1)/2,w=b-a,d=v1-v0;
     B(u,y,v,w,h,d,shell);
     B(u,y0-.04,v,w+.07,.24,d+.09,sill);
     B(u,y1-.09,v,w+.1,.32,d+.1,rim);
     B(u,y1-.37,v,w+.06,.1,d+.07,black);
     for(let k=0;k<Math.ceil(d/5);k++){
       const l=d/Math.ceil(d/5);
       B(a-.018,y,v0+(k+.5)*l,.14,h-.74,l-.048,shell);
     }
     for(let k=0;k<Math.ceil(w/5);k++){
       const l=w/Math.ceil(w/5);
       B(a+(k+.5)*l,y,v0-.04,l-.048,h-.82,.15,shell);
     }
     for(let i=a+.62;i<b;i+=2.45){
       A([i,y0-.14,v0+.17],[i,y0-1.09,.03],.12,steel);
       B(i,y1+.28,v0+.34,.049,.68,.049,steel);
     }
     B(u,y1+.61,v0+.34,w-.34,.052,.055,steel);
     for(let i=v0+.62;i<v1;i+=2.64){
       A([a+.19,y0-.12,i],[.02,y0-1.02,i],.11,steel);
       B(a+.35,y1+.28,i,.049,.68,.049,steel);
     }
     B(a+.35,y1+.61,v,.05,.052,d-.33,steel);
   }
   if(blue){
     // White H1 lab, lime corner mullion, angled courtyard stiffeners.
     B(17.67,17.16,D/2,17.62,.42,D+.12,'#636c72');
     cap(-.76,8.47,-.72,18.58,17.17,22.55);
     cap(-.59,8.47,18.62,34.88,16.92,19.56);
     S(-.86,19.77,5.1,9.86,3.28,north[1]);
     ribbon(2.8,7.08,17.22,-.34);
     B(8.53,6.92,-.54,14.48,.22,1.49,steel);
     for(let u of [4.51,6.5,8.49,10.48,12.47,14.46,16.45])
       A([u,7.86,-.17],[u,7.02,-1.22],.043,sill);
     for(let u of [16.92,22.82,25.81]){
       B(u,11.75,-.22,1.62,11.09,1.28,'#565e62');
       B(u,11.96,-.91,.97,9.11,.17,steel);
       B(u,11.91,-1.018,.81,8.72,.062,'#64696d');
       B(u,17.37,-.28,1.84,.47,1.31,'#696e70');
       A([u,6.6,-.61],[u+.8,2.83,.35],1.02,steel);
     }
     B(19.98,13.1,-.24,4.79,6.71,.33,'#464d50');
     B(19.98,14.91,-.49,4.31,4.62,.21,accent);
     B(19.98,16.98,-.65,4.49,.19,.19,rim);
     for(let u of [10.61,13.82,19.77])lamp(u,16.51,-.55);
     B(-.43,5.53,8.7,.92,.15,17.36,'#6f7776');
     for(let v=1.15;v<19.3;v+=2.25)A([-.66,5.47,v],[-.12,4.59,v],.127,steel);
     B(-.28,15.19,6.12,.2,.37,10.4,steel);
     B(-.37,15.14,6.12,.12,.17,10.42,sill);
     for(let v of [11.27,15.24]){
       A([-.28,7.05,v-3.6],[-.28,17.1,v+.35],.86,'#424b50',.55);
       A([-.63,7.08,v-3.62],[-.63,17.1,v+.33],.12,steel);
     }
     for(let v of [12.4,16.96,29.78]){
       const h=v>20?11.7:14.73;
       B(-.66,7.4+h/2,v,.41,h,.78,black);
       B(-.91,7.4+h/2,v,.18,h-.04,.53,deep);
     }
     for(let v=16.95;v<34;v+=4.3){
       B(-.44,8.15,v,.18,1.68,4.19,'#646b70');
       A([-.24,3.05,v],[-.24,6.64,v+1.87],.23,deep);
       A([-.24,6.64,v+1.87],[-.24,3.05,v+3.76],.23,deep);
     }
   }else{
     // Buoyancy hall, high two-tier cornice and deeply recessed vertical blades.
     cap(-.7,10.23,-.48,30.88,22.14,27.29);
     cap(-.51,10.23,30.9,36.96,19.45,23.68);
     cap(10.27,26.97,-1.22,36.96,19.99,26.28);
     S(-.81,24.12,6.27,11.26,3.5,north[0]);
     F(18.94,23.05,-1.42,10.22,2.71,logo);
     B(5,21.54,1,10,1.65,2.54,concrete);
     B(5.03,20.53,-.28,5.58,3.76,1.13,concrete,-.25);
     // Half-raised service shutter. Its dark back wall closes the loading dock.
     B(5.03,10.21,-.38,5.65,13.71,.37,sill);
     B(5.03,6.48,-.58,5.18,6.12,.06,'#192634');
     for(let k=0;k<4;k++)B(5.03,4.06+k*.31,-.625,4.26,.042,.03,'#405267');
     for(let k=0;k<2;k++)B(5.03,3.75+k*.74,-.675,4.51,.045,.025,'#548da0');
     for(const j of [-1,1]){
       B(5.03+j*2.72,10.22,-.68,.22,13.69,.42,black);
       B(5.03+j*2.55,6.48,-.654,.11,6.12,.19,steel);
       B(5.03+j*1.81,5.7,-.62,.18,4.54,.016,'#182028');
     }
     B(5.03,10.82,-.69,5.19,11.28,.18,'#888d92');
     for(let k=0;k<21;k++)B(5.03,5.32+k*.37,-.817,5.13,.354,.068,'#a1a3a5');
     B(5.03,5.15,-.83,5.23,.15,.23,sill);
     const pitch=-Math.atan2(.65,3.9),length=Math.hypot(.65,3.9);
     B(5.03,3.125-.36*Math.cos(pitch),-2.55-.36*Math.sin(pitch),5.34,.72,length,'#e7e6df',pitch);
     for(let k=1;k<10;k++)B(5.03,2.803+k*.065,-4.5+k*.39,5.22,.01,.018,'#b2b6b7',pitch);
     B(5.03,13.77,-.68,5.17,1.75,.29,'#c29315');
     F(5.03,13.77,-.85,4.87,.74,stamp((c,w,h)=>{
       c.fillStyle='#e4ce96';c.font='bold 64px Arial';c.fillText('BUOYANCY LAB',46,89);
     },620,128));
     lamp(5.08,16.49,-.52);
     B(18.41,13.31,-.43,17.41,13.38,.63,black);
     // Service alcove and canopy below the ventilation screen.
     B(16.43,4.61,-.4,5.46,3.61,.35,steel);
     B(16.43,4.51,-.71,5.01,3.25,.34,black);
     B(16.43,4.34,-.98,4.18,3,.24,'#5d6670');
     B(16.43,5.04,-1.13,3.5,.9,.11,'#49657a');
     for(let j of [-1,0,1])B(16.43+j*1.33,4.31,-1.24,.12,3,.17,'#343d46');
     for(let j of [-1,1])lamp(16.43+j*2.37,6.23,-.94);
     B(16.43,6.56,-1.01,5.52,.2,2.02,steel);
     ribbon(12.25,2.86,19.99,-1.5);
     for(let u of [9.93,11.2,13.23,26.83])B(u,13.36,-1.13,.22,13.29,.93,sill);
     for(let i=0;i<7;i++){
       const y=6.85+i*1.86;
       A([10.1,y,-1.1],[11.13,y+1.74,-1.1],.127,steel);
       A([10.1,y+1.74,-1.1],[11.13,y,-1.1],.127,steel);
     }
     for(let i=0;i<=12;i++){
       const u=13.46+i*1.073;
       B(u,13.42,-1.125,.29,13.04,1.22,'#515965');
       B(u-.01,13.49,-1.77,.15,12.92,.083,'#afb5c0');
       for(let y of [7.41,18.89])B(u,y,-1.83,.075,.55,.04,lit);
     }
     B(19.97,6.82,-1.09,14.18,.42,1.66,'#83898b');
     for(let v of [12.11,22.84,30.81]){
       const top=v>30?23:26.64;
       B(-.42,3.55+top/2,v,.55,top-7.03,.4,steel);
       B(-.77,(15.4+top)/2,v,.16,top-15.5,.16,deep);
     }
     B(-.37,5.04,17.67,.41,.31,35.08,deep);
     for(let v=2.2;v<36;v+=4.6)B(-.16,4.79,v,.35,3.9,.13,steel);
     B(-.78,21.33,6.39,.59,.23,12.74,'#535963');
     B(-.68,21.01,7.48,.73,.074,10.99,'#262d33');
     B(-.52,17.27,23.6,.81,3.03,21.59,'#38464f');
     for(let v=13.45;v<34.26;v+=1.88){
       B(-1.03,17.42,v,.43,3.36,.16,steel);
       B(-.98,17.3,v+.93,.14,2.67,1.7,'#475767');
     }
     B(-.72,19.04,23.74,1.04,.22,21.79,rim);
     B(-.74,15.63,23.74,1.09,.35,21.79,black);
     for(let v of [3.45,6.55,9.65])A([-.22,19.56,v],[-.66,22.31,v],.42,steel);
   }
 }
}

