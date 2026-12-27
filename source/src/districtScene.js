'use strict';
// One ground atlas for the north bank. Fine sand, seams, tyre marks and
// soft contact shadows share the same UVs across the five adjoining surfaces.
function districtGround(K,plan){
 const {T,mobile,stamp}=K;
 let seed=746;
 const rand=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
 const texture=stamp((c,W,H)=>{
   const xscale=W/111,zscale=H/35;
   c.scale(xscale,zscale);c.translate(55,117);
   const fill=(x,z,w,d,color)=>{c.fillStyle=color;c.fillRect(x,z,w,d)};
   function oval(x,z,w,d,color,a=0){
     c.fillStyle=color;c.beginPath();c.ellipse(x,z,w,d,a,0,Math.PI*2);c.fill();
   }
   for(const [l,r,color] of [[-55,-23,'#a7a49a'],[-9,10,'#87939b'],[34,56,'#77838b']]){
     fill(l,-117,r-l,35,color);
     const size=l===-55?1.8:3;
     for(let u=l;u<r;u+=size)for(let v=-117;v<-82;v+=size){
       fill(u,v,size,size,'rgba('+(rand()<.5?'255,247,211':'22,28,35')+','+(.018+rand()*.065)+')');
       fill(u,v,.035,size,'#182f444f');fill(u,v,size,.04,'#23313955');
     }
   }
   fill(-52,-112,12,26,'#988575');
   for(let z=-112;z<-86;z+=.35)fill(-52,z,12,.023,'#53382769');
   for(const x of [-43,-40])fill(x,-112,.1,26,'#433e35');
   fill(-31,-110,8,8,'#a19480');
   fill(-9,-117,19,11,'#41515e');
   for(let x=-9;x<10;x+=2)fill(x,-117,.044,11,'#1c2937');
   for(let z=-117;z<-106;z+=2)fill(-9,z,19,.04,'#1c2937');
   // The control entrance faces a two-lane pickup road. The quay stairs
   // connect to the unobstructed sidewalk below the short-range cable.
   fill(40.55,-94.04,13.51,10.48,'#48555e');
   fill(40,-117,15.91,8.57,'#49545e');
   for(let i=0;i<12;i++)fill(40.8+i*1.17,-94,.045,10.45,'#7e8a92');
   fill(-9,-98.7,19,10.1,'#525b60');
   for(const z of [-98.56,-89.33]){
     fill(-9,z,19,.47,'#c6c1ae');fill(-9,z+.48,19,.08,'#2d383fab');
   }
   for(let i=0;i<6;i++)fill(-8.8+i*3.32,-93.85,1.54,.10,'#d8d7b8');
   for(const x of [-4.62,4.62,36.66,43.32,47.21,53.68]){
     if(x>=40)continue;
     fill(x,-102,.092,20,'#e1dcbb');
     fill(x+.2,-102,.042,20,'#303e48');
   }
   for(let z=-103;z<-82;z+=2){
     fill(-.075,z,.15,.94,'#e6c46e');
     if(z< -95)fill(50.38,z,.12,1.16,'#dee8e6');
   }
   for(const x of [-2,1.45,37.3,47.85]){
     for(let j=0;j<6;j++)fill(x+j*.62,-89, .32,1.44,'#dde0cb');
   }
   for(const [l,r] of [[-23,-9],[10,34]]){
     const width=r-l;
     fill(l,-117,width,35,'#d2ad7c');
     const sand=c.createLinearGradient(l,-106,r,-91);
     for(const [pos,color] of [[0,'#af865f'],[.24,'#c7a676'],[.58,'#e4c695'],[1,'#c89f68']])sand.addColorStop(pos,color);
     fill(l,-117,width,35,sand);
     c.save();c.beginPath();c.rect(l,-117,width,35);c.clip();
     for(let j=0;j<400;j++){
       const u=l+rand()*width,v=-117+35*rand();
       const w=.6+rand()*4.7;
       oval(u,v,w,w*.3,rand()<.55?'#ffe1a91a':'#8a592712',-.4);
       oval(u,v,w,.038,'#ffdc9b27',-.4);
     }
     for(let i=0;i<600;i++){
       const x=l+rand()*width,z=-117+rand()*35;
       for(let k=0;k<3;k++)oval(x+.17*k,z+.124*k,.18+rand()*.62,.015,rand()<.5?'#ffd6994f':'#94693f25',-.34);
     }
     // The road softens into a low shoulder, then a sandy track.
     const fade=c.createLinearGradient(l,-98.7,l,-88.6);
     fade.addColorStop(0,'#676e6e09');fade.addColorStop(.38,'#58606166');fade.addColorStop(1,'#98806f00');
     fill(l,-98.7,width,10.1,fade);
     for(const z of [-107,-93]){
       c.save();c.translate(l,z);c.rotate(z===-107?.092:-.24);
       for(const v of [-.88,.88]){
         fill(-1,v,width+2,.36,'#80583240');
         for(let u=-1;u<width+2;u+=.18)fill(u,v,.087,.32,'#72442336');
       }
       c.restore();
     }
     for(let i=0;i<1450;i++)oval(l+rand()*width,-117+rand()*35,.03+rand()**3*.12,.032+rand()*.048,
       rand()<.6?'#4c36244d':'#ffedc36b',-.44);
     c.restore();
     for(const x of [l,r])for(let k=0;k<120;k++){
       const z=-117+rand()*35;
       oval(x,z,.04+rand()*.92,.03+rand()*.32,'#c9a4746a',-.48);
     }
   }
   // Project a single sun direction onto the apron, not inside the rooms.
   const shadows=document.createElement('canvas');
   shadows.width=W;shadows.height=H;
   const g=shadows.getContext('2d');
   g.scale(xscale,zscale);g.translate(55,117);g.fillStyle='#102034';
   function cast(x,z,w,d,h){
     const dx=h*.54,dz=-h*.4;
     g.beginPath();g.moveTo(x,z);g.lineTo(x+dx,z+dz);g.lineTo(x+w+dx,z+dz);
     g.lineTo(x+w+dx,z+d+dz);g.lineTo(x+w,z+d);g.lineTo(x,z+d);g.fill();
   }
   for(const b of plan.art){
     if(b.z> -82||b.base< -8.1||b.kind==='deck'||b.part==='dorm'&&b.x< -40&&b.z< -86&&b.z> -112)continue;
     cast(b.x-b.w/2,b.z-b.d/2,b.w,b.d,Math.max(0,b.h+8));
   }
   cast(-52,-112,15.84,26,7.46);cast(-31,-110,8,9.4,4.12);
   cast(40.35,-94.42,13.95,11.1,4.45);cast(39.65,-117,16.32,9,5.4);
   cast(-9,-117,19,15.59,7.5);cast(-8.65,-102,17.3,3.25,3.6);
   cast(-2.75,-89.75,5.5,7.75,3.6);
   for(const x of [-11,2.75])cast(x,-87,8.25,3.2,2.33);
   for(const b of plan.art)if(b.style==='palmStem'||b.style==='rim'){
     g.save();g.translate(b.x+2.7,b.z-1.9);
     for(let j=0;j<12;j++){
       g.rotate(.52);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(.84,-.48,1.91+rand(),.05);
       g.quadraticCurveTo(.73,.39,0,0);g.fill();
     }
     g.restore();
   }
   c.save();c.resetTransform();c.globalAlpha=.26;c.drawImage(shadows,0,0);c.restore();
   // Deterministic surface grain, independent of the match seed.
   const data=c.getImageData(0,0,W,H),p=data.data;
   for(let i=0;i<p.length;i+=4){
     const v=(rand()-.5)*16;
     p[i]+=v;p[i+1]+=v;p[i+2]+=v;
   }
   c.putImageData(data,0,0);
 },mobile?1536:2048,mobile?512:768);
 return K.mat(0xffffff,{map:texture.map});
}

function buildNorthDistrict(K,G,plan,A){
 const {T,box,rod,beam,mesh,layer,groups,stamp,sign,tile,mobile,mat}=K;
 const {crate,patch,pool,shade,cyl,white,amber,blue,screen,hazard}=A;
 const pi=Math.PI,half=pi/2,tau=2*pi;
 const metal=0x637585,iron=0x374654,black=0x17242d,ivory=0xe0dddd,alum=0xb1bec4,
   orange=0xe47723,yellow=0xffb431,teal=0x087c82,darkTeal=0x20535d,blueGrey=0x315268,
   clay=0xbb683d,stone=0xbaab91,wood=0x985637,cream=0xf0dfc2,steel=0x8795a0;
 const panes=mat(0x567e92,{transparent:true,opacity:.32,depthWrite:false});
 const powder=tile(ivory,1,1,2.1),concrete=tile(0xa4a6a3,1,1,2.6);
 const ground=districtGround(K,plan);
 let seed=361;
 const rand=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
 const lamps=[],layers=new Map();
 // One opaque atlas, indexed by UV, for bilingual directional signage.
 const panels=[],atlas=stamp(()=>{},mobile?1536:2560,mobile?1152:1920);
 atlas.transparent=false;atlas.depthWrite=true;atlas.side=T.FrontSide;
 const palette={gold:'#ffb538',aqua:'#64e9df',sand:'#ffba82',white:'#c3eaff'};
 function label(x,y,z,w,title,caption,angle=0,tint='gold',h=w/4){
   const id=panels.length;
   if(id>=48)throw new Error('North signage atlas is full');
   panels.push({title,caption,color:palette[tint]});
   const g=new T.PlaneGeometry(w,h),uv=g.getAttribute('uv');
   for(let i=0;i<4;i++){
     uv.setXY(i,(id%4+.009+.982*uv.getX(i))/4,1-(Math.floor(id/4)+.022+.956*(1-uv.getY(i)))/12);
   }
   mesh(g,atlas,x,y,z,angle);
 }
 function finishLabels(){
   const c=atlas.map.image.getContext('2d');
   c.scale(atlas.map.image.width/4096,atlas.map.image.height/3072);
   for(const [i,{title,caption,color}] of panels.entries()){
     c.save();c.translate(i%4*1024,Math.floor(i/4)*256);
     c.fillStyle='#10202d';c.fillRect(0,0,1024,256);
     c.fillStyle=color;c.fillRect(17,16,14,224);c.fillRect(892,224,108,8);
     c.font='bold 106px "Microsoft YaHei", sans-serif';c.fillStyle='#f6fbf6';c.fillText(title,76,139,890);
     c.font='bold 46px Arial, sans-serif';c.fillStyle=color;c.fillText(caption,80,213,903);c.restore();
   }
   atlas.map.needsUpdate=true;
 }
 function part(name){
   const id='district_'+name;
   layer(id);
   if(!layers.has(name))layers.set(name,groups[id]);
 }
 function groundPiece(q){
   const {x,z,w,d,h}=q;
   box(x,h-.11,z,w,.2,d,iron);
   const geo=new T.PlaneGeometry(w,d,q.H?w:1,q.H?d:1);
   const uv=geo.getAttribute('uv'),v=geo.getAttribute('position');
   for(let i=0;i<uv.count;i++){
     if(q.H)v.setZ(i,q.H[i]);
     uv.setXY(i,(x+w*(uv.getX(i)-.5)+55)/111,1-(z+d*(.5-uv.getY(i))+117)/35);
   }
   if(q.H)geo.computeVertexNormals();
   mesh(geo,ground,x,h,z,0,0,-half);
 }
 function stepLight(x,y,z,w,a=0,m=white){
   box(x,y,z,w+.12,.11,.21,black,a);box(x,y-.064,z,w,.02,.13,m,a);
 }
 function wall(b){
   const {x,z,w,d,h,base:y,style:c}=b,t=h-y;
   const horiz=w>=d,l=Math.max(w,d),depth=Math.min(w,d),mid=y+t/2;
   const bar=(u,v,o,W,H,D,m)=>horiz?box(x+u,y+v,z+o,W,H,D,m):box(x+o,y+v,z+u,D,H,W,m);
   if(c==='rig'){
     box(x,mid,z,w,t,d,iron);
     box(x,mid,z,w+.02,Math.min(.14,t*.5),d+.012,yellow);return;
   }
   if(c==='guard'||c==='parapet'){
     const panel=c==='parapet';
     if(panel){
       bar(0,.45,0,l,.9,.19,iron);bar(0,.15,0,l,.22,.29,metal);
       bar(0,.975,0,l,.15,.216,orange);
     }else{
       bar(0,.54,0,l,.062,.063,steel);
       bar(0,.09,0,l,.134,.11,iron);
     }
     bar(0,1.046,0,l,.066,.108,panel?ivory:yellow);
     const count=Math.ceil(l/(panel?2.9:1.8));
     for(let i=0;i<=count;i++)bar((i/count-.5)*l,.553,0,.09,1.106,panel?.248:.093,metal);
     return;
   }
   if(['glass','roomGlass','boothGlass','linkGlass'].includes(c)){
     const sill=c==='glass'?.54:1.03;
     bar(0,sill/2,0,l,sill,.212,c==='roomGlass'?stone:iron);
     bar(0,(sill+t)/2,0,l,t-sill,.049,panes);
     bar(0,t-.14,0,l,.28,.226,black);
     bar(0,sill,0,l,.12,.25,c==='linkGlass'?orange:metal);
     bar(0,sill+.54,0,l,.055,.065,ivory);
     const n=Math.ceil(l/2.4);
     for(let j=0;j<=n;j++)bar(l*(j/n-.5),(sill+t)/2,0,.092,t-sill,.211,iron);
     return;
   }
   const exterior=c==='perimeter'||c==='pier'||c==='linkRamp';
   const m=c==='timber'?wood:c==='plaster'?powder:c==='hubWall'?metal:c==='booth'?teal:exterior?concrete:iron;
   bar(0,t*.5,0,l,t,depth,m);
   if(t<1.21||b.kind==='beam')return;
   bar(0,.138,0,l,.277,depth+.045,iron);
   bar(0,t-.079,0,l+.012,.158,depth+.077,exterior?iron:metal);
   if(exterior){
     bar(0,t-.29,0,l,.175,depth+.038,c==='pier'?steel:orange);
     const n=Math.ceil(l/4.1);
     for(let j=0;j<n;j++)bar(l*((j+.5)/n-.5),t/2,0,.172,t,depth+.13,metal);
   }else if(c==='timber'||c==='plaster'){
     bar(0,t-.32,0,l,.082,depth+.025,clay);
   }
 }
 function cargo(b){
   const {x,z,w,d,base:y,h}=b,t=h-y,along=d>w,l=Math.max(w,d),s=Math.min(w,d);
   const B=(a,v,o,W,H,D,c)=>along?box(x+o,y+v,z+a,D,H,W,c):box(x+a,y+v,z+o,W,H,D,c);
   const col=along?darkTeal:x<44?0xb06434:0x3b6475;
   B(0,t/2,0,l-.08,t-.08,s-.09,col);
   for(let f of [-1,1]){
     for(let i=0;i<17;i++)B((i/17-.47)*l,t/2,f*(s/2-.042),.145,t-.2,.071,col);
     for(let a of [-1,1]){
       B(f*(l/2-.07),t/2,a*(s/2-.063),.145,t,.134,iron);
       B(0,t/2+f*(t/2-.063),a*(s/2-.068),l,.13,.144,iron);
       B(f*(l/2-.02),t/2,a*s*.23,.059,t-.3,.066,alum);
     }
     B(.33*l,t-.49,f*s/2,.83,.36,.045,ivory);
     B(.33*l,t-.37,f*(s/2+.028),.79,.066,.015,orange);
   }
 }
 function dune(b){
   const {x,z,w,d,base:y,h}=b,t=h-y;
   // Irregular, continuous sandstone strata with a flat standable crown.
   // The widest ring stays inside the rectangular movement/shot bounds.
   const points=[],colors=[],rings=[],n=16;
   const strata=[[0,1,.76],[.22,.986,.97],[.28,.935,.78],[.33,.974,1],
     [.57,.961,.91],[.66,.925,1.02],[.7,.964,.83],[.92,.939,1.07],[1,.84,1.21]];
   const phase=x*.74+z*1.46,ink=new T.Color(x>20?0xc18c5e:0xd7a571);
   const squash=a=>Math.sign(a)*Math.pow(Math.abs(a),.46);
   for(const [i,[k,r]] of strata.entries()){
     const ring=[];
     for(let j=0;j<n;j++){
       const a=tau*(j+.5)/n,grain=Math.sin(3*a+phase),v=Math.cos(5*a+phase);
       const R=.5*r*(.982+.011*grain+.007*Math.sin(i*2+j));
       const e=k===1||!k?0:.023*grain+.009*v+.043*Math.cos(a+phase*.62);
       ring.push([w*R*squash(Math.cos(a)),(k+e)*t,d*R*squash(Math.sin(a))]);
     }
     rings.push(ring);
   }
   function face(a,b,c,m){
     points.push(...a,...b,...c);
     for(let j=0;j<3;j++)colors.push(ink.r*m,ink.g*m,ink.b*m);
   }
   for(let j=0;j<n;j++){
     const u=(j+1)%n;
     for(let i=1;i<rings.length;i++){
       const prev=rings[i-1],next=rings[i],m=strata[i-1][2]*(.96+.06*Math.sin(i+j+phase));
       face(prev[j],next[j],prev[u],m);face(prev[u],next[j],next[u],m*.989);
     }
     const cap=rings.at(-1);
     face([0,t,0],cap[u],cap[j],1.17);
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(points,3));
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   mesh(g,stone,x,y,z);
   for(let i=0;i<5;i++){
     const a=rand()*tau,s=.08+.135*rand();
     box(x+Math.cos(a)*w*.53,y+.033,z+Math.sin(a)*d*.51,s,.115,s*1.7,stone,a,.18,.13);
   }
 }
 function furniture(b){
   const {x,z,w,d,base:y,h,style:c}=b,t=h-y;
   const B=(u,a,v,W,H,D,m,r=0)=>box(x+u,y+a,z+v,W,H,D,m,r);
   if(c==='bed'){
     B(0,.28,0,w,.41,d,wood);B(0,.55,0,w-.07,.23,d-.052,cream);
     B(-.72,.655,0,w*.51,.077,d-.012,darkTeal);B(-.08,.674,0,.154,.064,d,teal);
     B(w*.32,.703,0,.714,.164,d*.69,ivory,.036);
     B(-.34,.289,0,.85,.06,d+.013,black);
     B(-1.23,.708,0,.056,.044,d-.024,0x629694);
     for(const f of [-1,1]){
       B(-.73,.544,f*d*.5,w*.51,.3,.049,darkTeal);
       B(-.19,.533,f*(d*.5+.026),.074,.281,.021,0x6cb5ac);
       B(.955,.553,f*(d*.5-.022),.384,.071,.084,cream);
     }
     B(-w/2,.42,0,.12,.84,d,wood);
     for(const s of [-1,1])B(.94,.28,s*d*.5,.28,.041,.022,metal);
   }else if(c==='locker'){
     B(0,t/2,0,w,t,d,blueGrey);
     for(const k of [-1,1]){
       B(w*.25*k,t/2,d*.5,w*.478,t-.12,.052,steel);
       B(w*.083*k,t*.47,d*.5+.049,.09,.313,.045,black);
       for(let i=0;i<4;i++)B(w*.25*k,t-.23-i*.087,d*.5+.031,.46,.036,.016,iron);
     }
   }else if(c==='seat'||c==='bench'){
     B(0,.21,0,w-.1,.4,d-.086,iron);
     B(0,.443,0,w,.175,d,c==='seat'?0x98503b:wood);
     if(c==='seat')B(0,t-.271,-d*.39,w,.54,d*.21,0x8e5033);
     for(const k of [-1,1])B(k*w*.47,t*.4,0,w*.056,t*.75,d,metal);
   }else{
     B(0,(t-.24)/2,0,w-.28,t-.24,d-.15,iron);
     B(0,t-.15,0,w,.29,d,x< -20?stone:ivory);
     B(0,t-.28,0,w-.34,.036,d-.094,white);
     B(-w*.23,t+.032,d*.114,.4,.066,.31,blueGrey);
     B(w*.273,t+.036,-.09,.5,.072,.34,cream,.165);
     if(x> -20){
       for(let i=-1;i<=1;i++){
         B(i*w*.31,t+.15,0,.1,.31,.1,black);
         B(i*w*.31,t+.4,0,.84,.46,.093,black);
         sign(x+i*w*.31,h+.401,z+.05,.771,.39,screen);
       }
     }
   }
   patch(x,y,z,w*1.58,d*2.24);
 }
 function prop(b){
   const {x,z,w,d,base:y,h,style:c}=b,t=h-y;
   const B=(u,a,v,W,H,D,m,r=0)=>box(x+u,y+a,z+v,W,H,D,m,r);
   if(b.rail||c==='rig'&&(b.part==='westLink'||b.part==='sand'))return wall(b);
   if(c==='bollard'){
     cyl(x,y+.071,z,.371,.142,iron,14);
     cyl(x,y+.129,z,.317,.067,alum,14);
     mesh(new T.SphereGeometry(.352,mobile?10:16,mobile?7:10),0x3e4b59,x,y+.452,z);
     cyl(x,y+.477,z,.356,.032,steel,16);
     patch(x,y,z,1.8,1.41);
     return;
   }
   if(c==='crate'){crate(x,y,z,w,d,t,true);return}
   if(c==='container'){cargo(b);return}
   if(c==='bed'||c==='desk'||c==='locker'||c==='seat'||c==='bench'){furniture(b);return}
   if(c==='rock')dune(b);
   else if(c==='bales'){
     const n=Math.max(2,Math.round(Math.max(w,d))),horizontal=w>d;
     B(0,.18,0,w,.36,d,0x846b4b);
     for(let i=0;i<3;i++)for(let j=0;j<n;j++){
       const a=(j+.5)/n-.5;
       B(horizontal?w*a:0,.33+.25*i,horizontal?0:d*a,
        horizontal?w/n-.01:w,.292,horizontal?d:d/n-.01,rand()>.42?0xbda47a:0xb0986c,.063*(rand()-.5));
     }
   }else if(c==='palmStem'){
     G.palm(x,y,z,6.5+rand()*1.5);G.bush(x+.19,y,z+.26,.76);
   }else if(c==='rim'){
     B(0,t/2,0,w,t,d,metal);B(0,t-.068,0,w+.039,.145,d+.039,alum);
     B(0,t+.009,0,w-.22,.05,d-.22,0x655637);
     if(b.part==='westLink'&&x< -35&&z< -65)G.bush(x,y+t+.16,z,1.1);
     else G.palm(x,y+t,z,6.8+rand()*1.35);
     G.hedge(x,y+t,z,w-.34,d-.34,.48);
   }else if(c==='cart'){
     B(0,.38,0,w-.15,.48,d-.21,black);
     for(const f of [-1,1]){
       for(const k of [-1,1]){
         const u=x+k*(w/2-.18),v=z+f*d*.336;
         cyl(u,y+.35,v,.33,.29,black,12,half);
         cyl(u+.157*k,y+.35,v,.195,.04,steel,12,half);
         B(k*(w*.5-.34),.727,f*d*.5,.47,.113,.071,k<0?amber:white);
       }
       B(0,.5,f*(d*.5-.1),w,.25,.17,metal);
       sign(x,y+.48,z+f*(d*.5+.008),1.08,.21,hazard,f<0?pi:0);
     }
     B(0,t-.2,0,w,.4,d,alum);B(0,t-.086,0,w+.018,.089,d+.016,orange);
     for(let k=0;k<8;k++)B(0,t+.025,k*.413-1.41,w-.42,.05,.153,iron);
     // Braces follow the solid corners of the open transport rack.
     for(let f of [-1,1]){
       const u=x+1.37*f;
       for(let dir of [-1,1])beam([u,y+t+1.27+dir*.1,z],[u-.62*f,y+t+1.27+dir*1.27,z],.22,steel,1.21);
       B(f*1.37,t+1.27,0,.325,2.48,1.18,ivory);
       B(f*1.37,t+1.27,0,.346,.44,1.246,orange);
     }
   }else if(c==='kiosk'){
     B(0,t*.5,0,w,t,d,iron);B(0,t-.1,0,w+.03,.134,d+.03,orange);
     sign(x-w*.5-.012,y+1.48,z,2.51,1.25,screen,-half);
     B(0,.46,0,w+.031,.074,d+.031,metal);
   }else if(c==='break'){
     B(0,t/2,0,w,t,d,stone);
     for(const f of [-1,1])B(f*(w/2-.143),t/2,0,.28,t,d+.014,metal);
     B(0,t-.3,0,w+.05,.2,d+.05,orange);
   }else if(c!=='rig'){
     B(0,t/2,0,w,t,d,c==='pillar'?clay:iron);
     B(0,.24,0,w+.07,.48,d+.07,metal);
     B(0,t-.19,0,w+.04,.38,d+.04,steel);
     if(c==='stripe'){
       B(0,1.76,0,w+.048,.77,d+.042,yellow);
       B(0,2.3,0,w+.026,.075,d+.028,yellow);
     }
   }
   if(c!=='rig'&&b.part!=='sand')patch(x,y,z,Math.max(2,w*1.84),Math.max(2,d*1.84));
 }
 for(const b of plan.art){
   const {x,z,w,d,h,base:y,kind,style:c}=b;
   part(b.part==='sand'&&(c==='palmStem'||c==='rim'||c==='rig')?(x<0?'westPlants':'eastPlants'):b.part);
   if(kind==='prop')prop(b);
   else if(kind==='wall'||kind==='beam')wall(b);
   else if(['pavers','sand','industrial','apron'].includes(c))groundPiece(b);
   else{
     const m=c==='cap'?iron:c==='track'?0x58636b:c==='trench'?darkTeal:c==='visor'?alum:c==='gallery'?0xafa28a:steel;
     box(x,(h+y)*.5,z,w,h-y,d,tile(m,1,1,c==='trench'?2.4:1.85));
     if(c==='cap'||c==='visor'){
       box(x,h-.026,z,w+.067,.082,d+.067,c==='visor'?yellow:ivory);
       box(x,y+.004,z,w+.039,.046,d+.039,black);
     }
   }
 }
 for(const {l,r,n,s,h,rise,part:id} of plan.grades){
   part(id);
   if(id==='eastLink')continue;
   const len=Math.hypot(s-n,rise),a=-Math.atan2(rise,s-n);
   box((l+r)/2,h+rise/2-.11,(s+n)/2,r-l,.21,len,concrete,0,0,a);
   for(const x of [l+.33,r-.33,-32.81,-39.55,-47.28])box(x,h+rise/2+.009,(s+n)/2,.075,.012,len,cream,0,0,a);
   for(let i=1;i<9;i++){
     const t=i/9;
     box((l+r)/2,h+rise*t+.006,n+(s-n)*t,r-l,.009,.046,metal,0,0,a);
   }
 }
 for(const {l,r,n,s,a,b,count,part:id} of plan.flights){
   part(id);
   const w=r-l,dz=(s-n)/count,dh=(b-a)/count,lo=Math.min(a,b),dir=Math.sign(dh);
   const tread=id==='dorm'?0xb6aea0:0x899ba3;
   for(let i=0;i<count;i++){
     const h=a+dh*(i+(dir>0?1:0)),z=n+(i+.5)*dz;
     box((l+r)/2,(h+lo)/2-.08,z,w-.009,h-lo+.052,dz-.002,iron);
     box((l+r)/2,h-.04,z,w,.08,dz,tread);
     box((l+r)/2,h+.002,z-dir*dz*.395,w-.06,.008,.036,i%5===0?yellow:ivory);
   }
   for(const x of [l,r]){
     beam([x,a+1.04,n],[x,b+1.04,s],.077,yellow);
     beam([x,a+.49,n],[x,b+.49,s],.041,metal);
     for(let i=0;i<=5;i++)box(x,a+.48+(b-a)*i/5,n+(s-n)*i/5,.071,1.14,.073,metal);
   }
 }
 part('span');
 // The return stairways share the physical ramp's run and sign, including
 // the crossfall at the core end. All riser faces are closed below.
 function paintBridgeFlight(sign,edgeX,z1,z2,lowEnd,count,paint){
   const start=2.75*sign,end=edgeX*sign,z=(z1+z2)/2;
   const t=(end-start)/count,d=(lowEnd+4.4)/count,w=z2-z1;
   function baseAt(x){
     if(z1<=-60)return -8;
     return -8+Math.max(0,Math.abs(x)-7)*.26*sign;
   }
   for(let i=0;i<count;i++){
     const x=start+t*(i+.5),h=-4.4+d*i,b=baseAt(x)-.13;
     box(x,(h+b)/2-.035,z,Math.abs(t),h-b-.071,w-.11,0x596b77);
     box(x,h-.038,z,Math.abs(t)+.002,.075,w-.04,0xb8bdbe);
     box(x+t*.38,h+.003,z,.027,.008,w-.09,i%5?iron:ivory);
   }
   for(const f of [-1,1]){
     const m=z+f*w*.5;
     function strip(y,gauge,depth,colour,offset=0){
       beam([start,-4.4+y,m+f*offset],[end,lowEnd+y,m+f*offset],gauge,colour,depth);
     }
     strip(.14,.59,.15,ivory);
     strip(-.224,.17,.159,iron);
     strip(.512,.24,.136,paint);
     strip(.673,.066,.143,alum);
     strip(1.018,.057,.111,iron);
     strip(1.053,.018,.115,alum);
     strip(-.032,.057,.025,metal,.087);
     for(let i=0;i<=6;i++){
       const q=i/6;
       box(start+(end-start)*q,-4.4+(lowEnd+4.4)*q+.542,m,.077,1.06,.164,metal);
     }
   }
 }
 for(const f of [-1,1])paintBridgeFlight(f,11,-87,-83.8,-8,21,0x89283e);
 // The service deck is below the parapet. Thin streaks in the shallow
 // water and a wide non-slip pontoon mark the route between the stairs.
 {
   const mask=stamp((ctx,w,h)=>{
     let s=18381;const roll=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296;
     ctx.fillStyle='#1e5a61';ctx.fillRect(0,0,w,h);
     const wash=ctx.createLinearGradient(0,0,w,0);
     for(const [n,c] of [[0,'#217274'],[.21,'#1e636b'],[.38,'#196064'],[.44,'#103641'],[.54,'#0e303a'],[.64,'#1d5f63'],[.86,'#277980'],[1,'#22696b']])wash.addColorStop(n,c);
     ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
     for(let i=0;i<1400;i++){
       const x=roll()*w,y=roll()*h;
       ctx.fillStyle=roll()<.8?'rgba(205,244,251,.096)':'rgba(10,47,53,.125)';
       ctx.fillRect(x,y,roll()*16+1,roll()*1.5+.38);
     }
     for(let i=0;i<55;i++){
       const x=roll()*w,y=roll()*h;
       ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+17,y-1);ctx.lineTo(x+11,y+2);
       ctx.lineTo(x+26,y+2.5);ctx.strokeStyle='#a4e0e65c';ctx.lineWidth=.65;ctx.stroke();
     }
   },mobile?512:1024,mobile?256:512);
   mask.transparent=false;mask.depthWrite=true;
   mesh(new T.PlaneGeometry(43,16),mask,.5,-10.594,-68,0,0,-half);
   for(const [x,w] of [[-17.5,7],[0,20],[18,8]])box(x,-10.59,-79,w,.014,5.99,0x778988);
   box(.5,-10.594,-70,43,.016,2.48,0x81939b);
   for(const f of [-1,1])box(.5,-10.581,-70+f*1.16,43,.018,.096,0xeac55d);
   for(let i=0;i<40;i++)box(-20.99+i*1.08,-10.582,-70,.024,.014,2.19,iron);
   for(const f of [-1,1]){
     box(12*f,-10.583,-73.62,3.98,.023,4.77,steel);
     for(const k of [-1,1])box(12*f+1.86*k,-10.569,-73.61,.073,.019,4.76,ivory);
     for(let j=0;j<4;j++){
       const z=-71.76-j*1.18;
       box(12*f,-10.569,z,3.68,.014,.048,iron);
     }
     for(const z of [-76.6,-65.4]){
       const x=f*2.63;
       box(x,-9.81,z,.813,.49,1.22,0x127e89);
       box(x,-9.56,z,.818,.073,1.223,ivory);
       box(x,-10.54,z,1.2,.152,1.66,alum);
       box(2.19*f,-6.96,z===-76.6?-80.43:-62.32,.616,1.24,1.13,0x8c3342);
     }
     for(const z of [-79.1,-74.34,-69.36,-64.63]){
       stepLight(f*1.46,-8.246,z,1.34,0,blue);
       patch(f*1.46,-10.59,z,4.21,3.56,pool);
     }
     for(const x of [3.56,2.31])box(f*x,-8.265,-71,.12,.14,21.9,metal);
     box(f*3,-7.986,-71,.092,.017,21.91,yellow);
     for(const z of [-85.37,-80.43,-72.68,-62.32]){
       box(f*2.19,-7.47,z,.65,1.06,1.15,0x226781);
       box(f*2.19,-6.88,z,.66,.103,1.16,ivory);
       box(f*2.19,-5.041,z,.74,.41,1.22,metal);
     }
     for(let j=0;j<5;j++)stepLight(f*1.07,-4.82,-63.83-j*4.7,1.56);
   }
 }
 // Deck mouldings, cream lower panels, red/blue route stripes and glass
 // canopy. The ribs all grow outwards, clear of the player's travel path.
 for(const f of [-1,1]){
   const x=f*2.718;
   box(x,-4.575,-74.925,.25,.373,29.62,ivory);
   box(x,-4.789,-74.925,.28,.108,29.64,iron);
   box(x,-4.683,-74.925,.297,.06,29.61,metal);
   for(const [n,s] of [[-89.75,-87],[-83.8,-60.1]]){
     const z=(n+s)/2,d=s-n;
     box(x,-4.109,z,.128,.545,d,ivory);
     box(x,-3.769,z,.135,.187,d,n< -85?0x8c3342:0x28577b);
     box(x,-3.638,z,.136,.064,d,metal);
     box(x,-3.377,z,.117,.069,d,iron);
     box(x,-3.338,z,.121,.018,d,alum);
     const count=Math.ceil(d/2.18);
     for(let j=0;j<=count;j++){
       const v=n+j*d/count;
       box(x,-3.863,v,.18,1.11,.093,steel);
       box(x*.957,-4.311,v,.061,.079,.124,white);
     }
   }
   box(2.372*f,-4.388,-74.925,.063,.021,29.61,ivory);
   for(let i=0;i<19;i++)box(2.17*f,-4.386,-60.64-i*1.57,.038,.019,.828,0x97aaba);
   // Folded canopy sides and the central skylight.
   box(2.135*f,-.424,-72.38,2.5,.226,17.6,0x384654);
   box(3.279*f,-.312,-72.38,.293,.426,17.6,0x929fa8);
   box(2.266*f,-.558,-72.38,1.075,.123,17.6,0x243544);
   box(.971*f,-.565,-72.38,.099,.092,17.6,ivory);
   box(1.079*f,-.626,-72.38,.089,.047,17.31,white);
   for(let j=0;j<5;j++){
     const z=-80.85+j*4.24;
     const a=[f*2.822,-3.619,z],b=[3.54*f,-2.03,z],c=[f*3.13,-.69,z];
     beam(a,b,.263,iron,.346);
     beam(b,c,.263,iron,.346);
     beam(c,[f*2.41,-.424,z],.24,iron,.345);
     beam([f*2.815,-3.65,z+.176],[3.519*f,-2.08,z+.176],.111,steel,.036);
     box(f*2.813,-3.655,z,.246,.234,.544,alum);
     if(j<4){
       beam([3.279*f,-.43,z],[2.85*f,-3.371,z+4.21],.157,metal,.179);
       box(f*1.82,-.654,z+2.13,.169,.062,2.97,blue);
     }
   }
   for(const z of [-81.04,-63.73]){
     beam([f*2.954,-1.35,z],[f*2.06,-.543,z],.261,ivory,.273);
     box(f*1.881,-.543,z,1.31,.231,.321,alum);
   }
 }
 box(0,-.365,-72.38,1.83,.068,17.59,panes);
 for(let j=0;j<=8;j++)box(0,-.432,-81.05+j*2.164,1.936,.143,.119,steel);
 for(const z of [-82.68,-62.29]){
   box(0,-4.392,z,5.18,.012,.147,ivory);
   for(const f of [-1,1])box(f*.431,-4.389,z-.47,1.016,.021,.087,0xcad3d4,-Math.sign(z+72)*.431*f);
 }
 // Signs clear of the lower pedestrian openings.
 for(const [z,a] of [[-60.17,0],[-89.68,pi]]){
   box(0,-4.869,z,4.94,.909,.184,iron);
   label(0,-4.859,z+(a?-.101:.101),4.81,a?'核心区   ↑':'中控桥   ↑',a?'CORE  /  PROMENADE':'CONTROL   /   BRIDGE',a,'white',.89);
 }
 for(const [z,a] of [[-63.54,0],[-81.22,pi]]){
   box(0,-.747,z,3.221,.666,.155,iron);
   label(0,-.743,z+(a?-.089:.089),3.14,a?'核心区   ↑':'中控楼   ↑',a?'CORE     02':'CONTROL     02',a,'white',.64);
 }
 // Radomes identify the blue wing from the far landing. Keep all details
 // above the northern roofline, clear of the player and rooftop sentries.
 part('skyline');
 for(const [x,z,r,h] of [[29.48,-41.7,2.56,10.73],[42.36,-41.5,1.81,10.73],[-46.4,-41.25,1.6,5.55]]){
   box(x,h-.72,z,2.22*r,1.49,2.19*r,iron);
   cyl(x,h+.019,z,r*1.04,.31,metal,20);
   cyl(x,h+.219,z,r,.18,ivory,20);
   mesh(new T.SphereGeometry(r,mobile?12:20,mobile?6:9,0,tau,0,pi*.5),0xe2e7e4,x,h+.276,z);
   cyl(x,h+.551,z,Math.sqrt(r*r-.275*.275)+.011,.029,alum,20);
 }
 for(const [x,h] of [[34.6,10.72],[-38.2,5.57]]){
   box(x,h-.234,-42,2.1,1.38,2.19,metal);
   cyl(x,h+2.61,-42,.076,4.7,iron,8);
   for(let j=0;j<4;j++)box(x,h+1.57+j*.74,-42,2.21-.29*j,.083,.107,alum);
   box(x,h+4.99,-42,.167,.21,.167,0xfd5236);
 }
 // South upper concourse, above the old north plaza. It belongs to the
 // same switchable batch as the bridge, not to the permanent road.
 part('span');
 for(const f of [-1,1]){
   paintBridgeFlight(f,11.25,-59.85,-56.5,-8+f*4.25*.26,22,0x8c3342);
   box(f*2.58,-4.79,-58.27,.26,.53,3.48,ivory);
   beam([f*.87,-4.7,-58.3],[f*2.37,-5.91,-58.3],.28,ivory,.46);
   box(f*2.37,-6.9,-58.3,.38,2.19,.54,metal);
   box(f*2.37,-7.43,-58.3,.42,.29,.57,orange);
   box(f*4.294,-7,-60,1.33,.105,.26,orange);
   // Inset utility panels against the closed stair skirts.
   const front=-56.537;
   box(f*4.024,-6.71,front,2.032,2.33,.067,iron);
   box(f*4.024,-6.73,front+.04,1.93,2.21,.034,metal);
   box(f*4.024,-5.74,front+.064,1.93,.084,.023,0x8c3342);
   box(f*4.024,-7.423,front+.059,1.54,.543,.03,black);
   for(let i=0;i<7;i++)box(f*4.024,-7.649+i*.076,front+.079,1.48,.042,.035,steel);
   box(f*4.024,-6.697,front+.074,.036,1.816,.028,iron);
   for(const s of [-1,1])box(f*4.024+s*.106,-6.72,front+.09,.052,.231,.04,alum);
   for(const x of [5.26,6.69]){
     const t=(x-2.75)/8.5,h=-4.4+(-3.6+f*1.105)*t-.368;
     box(f*x,(-8+h)/2,front,.06,h+8,.039,iron);
   }
   box(f*5.977,-7.73,front,.989,.118,.032,yellow);
   box(f*5.977,-7.18,front,.989,.084,.032,steel);
   for(const i of [-1,0,1])box(f*(5.977+i*.257),-7.453,front+.032,.102,.261,.022,ivory,0,-.58*f);
 }
 box(0,-4.64,-56.45,5.56,.31,.18,ivory);
 box(0,-4.73,-58.43,5.54,.21,3.71,metal);
 for(const z of [-59.64,-58.78,-57.92,-57.06])stepLight(0,-4.89,z,2.73);
 label(0,-3.86,-56.337,4.08,'中控桥   2F','UPPER WALK   /   CONTROL',0,'white',.91);
 // The cable trolley travels on the same arc as the player. Both docks
 // have a low-profile approach light facing the incoming rider.
 const C=plan.cable;
 for(const [z,side] of [[-98.79,1],[-89.71,-1]]){
   for(const f of [-1,1]){
     box(f*1.018,-3.04,z,.18,2.82,.227,iron);
     box(f*1.018,-2.934,z,.184,.87,.24,yellow);
     box(f*1.018,-1.955,z,.205,.27,.241,white);
     beam([f*1.014,-1.9,z],[f*.64,-1.55,z],.11,metal);
   }
   box(0,-1.519,z,2.29,.18,.224,yellow);
   const dock=side>0?C.n:C.s,signX=side*1.953;
   // Suspend each cable stop from the gate beyond the boarding point.
   for(const f of [-1,1]){
     beam([f*.111,-1.56,z],[f*.111,-1.99,dock],.081,metal);
     box(f*.111,-2.032,dock,.103,.195,.136,iron);
   }
   box(signX,-2.425,z,1.614,.609,.156,iron);
   box(signX,-2.785,z,1.614,.066,.104,yellow);
   label(signX,-2.425,z-side*.095,1.55,side>0?'至中控桥':'至中控楼','TRANSFER  /  02',side>0?pi:0,'gold',.54);
   for(const v of [-.114,0,.114])box(signX,-2.425+v,z+side*.086,1.23,.047,.042,metal);
   for(let i=0;i<2;i++)for(const f of [-1,1]){
     const a=z-side*(1.13+i*.43);
     beam([0,-4.38,a+.22*side],[f*.39,-4.38,a],.049,yellow,.131);
   }
   for(const x of [-.86,.86])box(x,-4.388,z-side*.91,.074,.019,1.79,yellow);
 }
 for(const f of [-1,1]){
   function cablePoint(t){return [f*.111,-2.14+C.lift(t),C.s+(C.n-C.s)*t]}
   for(let i=0;i<16;i++)rod(cablePoint(i/16),cablePoint((i+1)/16),.026,f<0?iron:yellow);
   for(const z of [C.n,C.s]){
     box(f*.11,-2.13,z,.128,.161,.26,black);
     box(f*.11,-2.13,z,.132,.1,.17,yellow);
   }
 }
 // Seal the underside of the two watch posts on the water side.
 for(const [x,h] of [[-40,-10.6],[37.3,-5.4]]){
   box(x,(h-13)/2,-62.33,9.07,h+13,4.39,metal);
   for(const f of [-1,1]){
     box(x+f*3.82,(h-9.04)/2,-64.6,.57,h+16.39,.44,iron);
     box(x+f*3.82,h+3.01,-64.87,.41,.48,.125,yellow);
   }
 }
 part('eastLink');
 // Continue the retaining walls right up to the flood channel. These
 // skirts stay below both the playable quay and the watch post windows.
 box(39.515,-8.706,-59.938,35.14,6.54,.22,metal);
 box(39.515,-8.021,-60.068,35.14,.305,.088,iron);
 for(let x=22.64;x<57;x+=2.91){
   box(x,-8.47,-60.156,.306,5.81,.224,iron);
   box(x,-9.73,-60.292,.311,.39,.086,yellow);
 }
 box(39.572,-9.708,-82.012,35.05,3.39,.244,metal);
 // A service quay across the water. Geometry lives entirely behind the
 // riverside parapets and uses the existing static material batches.
 {
   part('eastLink');
   const safety=0xe99126,navy=0x243d4c,cladding=0xc9ccca;
   // Sheet-pile quay, return walls and fenders down to the waterline.
   box(81.96,-10.67,-80,36,6.8,80,metal);
   for(const [n,s] of [[-120,-82],[-60,-40]]){
     box(60.58,-10.85,(n+s)*.5,7.16,6.22,s-n,steel);
     const z=n===-60?n:s;
     box(60.58,-7.671,z,7.16,.2,.24,iron);
     for(const x of [58.44,62.22])box(x,-9.29,z,.52,3.42,.47,iron);
   }
   box(64.11,-8.96,-71,.58,3.6,22.64,iron);
   box(63.88,-7.26,-71,.72,.28,22.69,alum);
   box(63.56,-7.411,-71,.14,.125,22.71,orange);
   for(let i=0;i<10;i++){
     const z=-81.35+i*2.3;
     box(63.668,-9.144,z,.48,3.39,.36,black);
     box(63.36,-8.017,z,.167,.557,.44,i%2?alum:yellow);
     if(i%3===0){
       box(64.36,-6.98,z,.43,.45,.46,iron);
       box(64.36,-6.72,z,.58,.123,.71,black);
     }
   }
   // A continuous section of fuel line stands above the quay on A-frames.
   for(const z of [-86,-79,-72,-65,-58]){
     box(65.64,-5.84,z,.29,3.24,.36,iron);
     beam([65.63,-6.74,z],[64.28,-5.21,z],.193,metal,.258);
     box(65.33,-5.181,z,2.59,.29,.44,iron);
     box(65.33,-5.053,z,2.6,.073,.49,safety);
   }
   for(const [x,r,m] of [[64.56,.415,safety],[65.77,.519,alum]]){
     const y=-5+r;
     rod([x,y,-87.22],[x,y,-56.31],r,m);
     for(const z of [-87.02,-56.78]){
       rod([x,y,z-.27],[x,y,z+.27],r+.123,black);
       rod([x,y,z-.097],[x,y,z+.097],r+.151,steel);
     }
     for(const z of [-86,-79,-72,-65,-58])rod([x,y,z-.16],[x,y,z+.16],r+.067,iron);
   }
   // Two independent hangars frame the canal. Their dark observation
   // windows and deep vertical fins contrast with the low concrete bank.
   for(const [x,z,w,d,h,f] of [[77.6,-102.1,29,30,9.65,1],[78.4,-48.5,32,16,6.95,-1]]){
     const l=x-w/2,face=z+f*d*.5;
     box(x,(h-7.4)/2,z,w,h+7.4,d,cladding);
     box(x,h-1.82,z,w+.49,3.81,d+.52,iron);
     box(x,h+.24,z,w+.91,.43,d+.91,alum);
     box(x,h-3.74,z,w+.62,.24,d+.63,safety);
     box(l-.11,-1.61,z,.32,8.48,d-.9,navy);
     for(let i=0;i<9;i++)box(l-.337,-1.72,z+(i-4)*(d-.61)/9,.55,8.64,.274,alum);
     box(x-.52,-.784,face+f*.123,w-.86,8.88,.298,steel);
     box(x-5.5,-1.9,face+f*.304,9.17,9.62,.33,0x587082);
     box(x-5.5,-1.81,face+f*.48,.087,9.14,.065,iron);
     for(let i=0;i<7;i++)box(x-5.5,-6.32+i*1.27,face+f*.475,8.99,.056,.044,metal);
     for(const k of [-1,1]){
       box(x-5.5+4.68*k,-1.96,face+f*.402,.56,10.47,.838,iron);
       beam([x-5.5,-3.176,face+f*.533],[x-5.5+k*4.12,1.988,face+f*.533],.46,safety,.098);
     }
     box(x-5.5,2.78,face+f*.366,10.12,.644,1.742,alum);
     box(x-5.5,2.43,face+f*.711,8.36,.09,.3,white);
     box(x+2.78,1.06,face+f*.218,5.89,2.78,.472,navy);
     for(let j=0;j<8;j++)box(x-12.6+3.54*j,h-1.75,face+f*.327,.115,3.411,.179,metal);
     box(x+4,h+1.032,z,9,1.53,9.52,metal);
     box(x+4,h+1.831,z,9.33,.18,9.85,cladding);
     for(const k of [0,1]){
       const u=x-5+k*2;
       box(u,h+2.11,z,.095,3.911,.094,iron);
       box(u,h+4.14,z,.158,.248,.159,amber);
     }
   }
   // Storage tanks and a dark boundary close the gaps under the boom.
   box(92.38,-3.08,-71.534,6.3,9.02,35,steel);
   box(92.32,1.44,-71.534,6.4,.43,35.11,iron);
   for(const [x,z,h] of [[81.32,-80.2,3.8],[83.22,-63.19,6.77]]){
     cyl(x,(h-7.29)*.5,z,4.16,h+7.29,cladding,14);
     cyl(x,h-2.64,z,4.183,1.13,blueGrey,14);
     cyl(x,h-.09,z,4.289,.37,iron,14);
     cyl(x,h+.39,z,1.92,.63,metal,12);
     box(x-4.21,h-5.42,z,.21,11.06,.22,steel);
   }
   // An oblique lattice crane reads from either end of the pipe crossing.
   const cx=71.3,cz=-70.42,boom=(t,y)=>[cx+.52*t,y,cz+.854*t];
   box(cx,-6.354,cz,4.6,1.92,4.65,iron);
   for(const sx of [-1,1])for(const sz of [-1,1]){
     const x=cx+sx*1.245,z=cz+sz*1.245;
     box(x,1.41,z,.32,13.76,.327,safety);
     if(sx===-1||sz===1)for(let i=0;i<5;i++){
       const u=-5.41+i*2.71;
       if(sx===-1)beam([x,u,z],[x,u+2.71,cz-sz*1.245],.152,yellow);
       if(sz===1)beam([x,u,z],[cx-sx*1.245,u+2.71,z],.114,safety);
     }
   }
   box(cx,8.26,cz,4.83,.67,4.69,iron);
   box(cx-1.27,9.36,cz,2.71,2.419,2.97,safety);
   box(cx-1.27,9.584,cz,2.84,1.33,3.06,navy);
   box(cx-1.27,10.591,cz,3.14,.257,3.34,alum);
   for(const y of [8.49,9.94])beam(boom(-18.35,y),boom(7.21,y),.34,safety,1.21);
   for(let j=0;j<15;j++)beam(boom(-18.28+j*1.69,j%2?9.92:8.49),boom(-16.59+j*1.69,j%2?8.49:9.92),.168,yellow);
   box(cx,12.286,cz,.31,4.73,.349,safety);
   for(const t of [-17.71,-10.62,6.57])beam(boom(0,14.54),boom(t,9.976),.087,iron);
   box(cx,14.71,cz,.25,.368,.26,amber);
   box(...boom(5.21,7.51),3.16,1.67,3.49,metal);
   box(...boom(-11.2,8.136),1.81,.61,1.8,iron);
   for(const x of [-.46,.46]){
     const [u,,z]=boom(-11.2,0);
     box(u+x,4.32,z,.052,7.18,.052,black);
     beam([u+x,.77,z],[u+2.22*x,-.58,z],.072,iron);
   }
   box(...boom(-11.2,-1.41),3.59,1.76,2.24,0x985a39);
   const [ux,,uz]=boom(-11.2,0);
   for(const y of [-2.256,-.556])box(ux,y,uz,3.641,.107,2.289,iron);
   for(const s of [-1,1]){
     for(let j=0;j<9;j++)box(ux-1.541+j*.387,-1.393,uz+s*1.122,.091,1.633,.063,0xb16e40);
     box(ux+.485,-.963,uz+s*1.18,.555,.223,.039,ivory);
     box(ux+s*1.795,-1.39,uz,.07,1.636,.059,iron);
   }
   for(const x of [-1,1]){
     const [u,,z]=boom(-11.2,0);
     box(u+x,-1.408,z,.15,1.8,2.32,black);
   }
 }
 // Open water below the east pipe crossing. Keep a continuous horizon
 // through the side railings and across the flooded service catwalk.
 part('eastLink');
 const canal=stamp((c,w,h)=>{
   const sky=c.createLinearGradient(0,0,0,h);
   for(const [k,v] of [[0,'#123542'],[.33,'#227380'],[.7,'#246672'],[1,'#153444']])sky.addColorStop(k,v);
   c.fillStyle=sky;c.fillRect(0,0,w,h);
   for(let i=0;i<3500;i++){
     const x=rand()*w,z=rand()*h,sz=rand()*24;
     c.strokeStyle=i%9?'#7ab6b532':'#baedff76';
     c.beginPath();c.moveTo(x,z);c.lineTo(x+sz*.31,z+.66);c.lineTo(x+sz,z-.74);c.stroke();
   }
 },768,512);
 canal.transparent=false;canal.depthWrite=true;
 function poolPiece(x,z,w,d){
   mesh(new T.PlaneGeometry(w,d),canal,x,-10.61,z,0,0,-half);
 }
 poolPiece(43.1,-71,42.2,22);
 for(const x of [23.1,29,35.8,42.64,54.4,60]){
   box(x,-9.5,-81.66,.57,3.23,.73,metal);
   box(x,-9.93,-81.28,.56,.24,.038,yellow);
 }
 // Three large pipe jackets with alternating silver seal bands, saddle
 // plates, a serrated service lip, and a narrow seam between cylinders.
 const paintPipe=0xf4a213;
 function conduit(x,za,zb,ha,hb,r,m,sides=18){
   const dz=zb-za,dy=hb-ha;
   mesh(new T.CylinderGeometry(r,r,Math.hypot(dy,dz),sides),m,x,(ha+hb)*.5,(za+zb)*.5,0,0,Math.atan2(dz,dy));
 }
 for(const x of [47.54,49.5,51.46]){
   for(const [n,s,h,k] of [[-82,-74,-8,-5.4],[-74,-60,-5.4,-5.4]]){
     const dz=s-n,dh=k-h,m=Math.atan2(dz,dh);
     const bias=.974*Math.sqrt(1+(dh/dz)**2);
     const center=z=>h+dh*(z-n)/dz-bias;
     conduit(x,n-.106,s+.115,center(n-.106),center(s+.115),.974,paintPipe,24);
     for(const f of [-1,1]){
       const y=t=>h+dh*t-.156;
       beam([x+f*.51,y(0),n],[x+f*.51,y(1),s],.035,0xb87819,.025);
     }
     for(const z of (s===-74?[-81.39,-78.3,-74.51]:[-73.87,-69.38,-65.6,-60.75])){
       conduit(x,z-.21,z+.21,center(z-.21),center(z+.21),.999,iron);
       conduit(x,z-.151,z+.151,center(z-.151),center(z+.151),1.033,alum,24);
       for(const a of [-1.06,-.53,0,.53,1.06]){
         const u=Math.sin(a),v=Math.cos(a);
         box(x+1.04*u,center(z)+1.033*v*Math.sin(m),z-1.033*v*Math.cos(m),.108,.087,.107,metal,0,-a,m-half);
       }
     }
   }
 }
 for(const x of [46.57,48.52,50.48,52.43]){
   for(const [z,y,d,h] of [[-78,-7.041,8,2.6],[-67,-5.741,14,0]]){
     box(x,y,z,.679,.09,Math.hypot(d,h),iron,0,0,-Math.atan2(h,d));
     for(let i=0;i<d*2;i++){
       const f=(i+.5)/(d*2)-.5;
       box(x,y+.052+h*f,z+d*f,.647,.036,.125,metal,0,0,-Math.atan2(h,d));
     }
   }
 }
 for(const x of [46.52,52.48]){
   for(const [n,s,y,t] of [[-82,-74,-8,-5.4],[-74,-60,-5.4,-5.4]]){
     beam([x,y+.47,n],[x,t+.47,s],.068,iron);
     beam([x,y+.18,n],[x,t+.18,s],.079,metal);
     for(let j=0;j<(s-n)/2;j++)box(x,y+.041+2*j*(t-y)/(s-n),n+2*j,.116,.942,.116,iron);
   }
 }
 for(const z of [-79.4,-74,-65.6,-60.35]){
   const y=-5.4+Math.min(0,z+74)*.325;
   box(49.5,y-1.96,z,6.65,.42,.53,metal);
   box(49.5,y-2.11,z,6.77,.22,.62,iron);
   for(const f of [-1,1]){
     box(49.5+f*2.33,y/2-6.88,z,.38,9.8+y,.37,iron);
     beam([49.5+f*2.33,y-2.1,z],[49.5+f*.16,-10.69,z],.21,alum);
   }
 }
 box(52.22,-4.58,-60.2,.32,1.63,.27,metal);
 box(52.22,-3.41,-60.2,2.32,.79,.21,iron);
 label(52.22,-3.39,-60.07,2.25,'二员   ↑','STAFF  /  02',0,'gold',.73);
 box(52.22,-4.76,-60.2,.36,.34,.3,yellow);
 // A sloping promenade and a sheltered loop under the bay windows of the
 // residence turn the west link into a courtyard with two flanking paths.
 part('westLink');
 poolPiece(-24,-71,6,22);
 box(-27.15,-10.96,-71,.35,1.07,22,iron);
 for(const [z,y,a,b] of [[-78,-9.3,2.6,8],[-67,-10.6,0,14]]){
   const h=Math.hypot(a,b),ang=Math.atan2(a,b);
   for(const x of [-46.59,-46.33,-31.1,-29]){
     box(x,y+.012,z,.056,.011,h,cream,0,0,ang);
   }
   beam([-27,y+.5*a+1.035,z-b/2],[-27,y-.5*a+1.035,z+b/2],.083,yellow);
   if(a){
     box(-27,y-.111,z,.14,.26,h,iron,0,0,ang);
     box(-27,y-.853,z,.107,1.7,h,metal,0,0,ang);
     for(let i=0;i<6;i++)box(-27,-7.6-2.6*i/6,-82+i*8/6,.088,1.35,.09,metal);
     beam([-27,-7.5,-82],[-27,-10.1,-74],.045,alum);
   }
 }
 box(-41,-10.578,-74,28,.025,.26,iron);
 for(let i=0;i<86;i++)box(-54.89+i*.326,-10.56,-74,.059,.021,.25,metal);
 for(let i=0;i<10;i++){
   const z=-73.5+i*1.36;
   box(-41,-10.593,z,27.7,.009,.021,metal);
   box(-29.95,-10.582,z,.084,.013,.67,cream);
 }
 for(const x of [-52.11,-44.2,-35.72]){
   for(const z of [-66.68,-73.33]){
     box(x,-10.28,z,.51,.64,.51,ivory);
     box(x,-9.96,z,.48,.127,.48,iron);
   }
 }
 box(-32.23,-8.7,-61.7,.2,3.8,.29,iron);
 box(-32.23,-7.05,-61.7,2.39,.88,.25,darkTeal);
 label(-32.23,-7.05,-61.554,2.27,'宿舍楼   ↑','QUARTERS  /  W',0,'sand',.797);
 // An original orbital sunset print, shared across the sleeping quarters.
 const print=stamp((c,w,h)=>{
   const sky=c.createLinearGradient(0,0,0,h);
   sky.addColorStop(0,'#133446');sky.addColorStop(.64,'#49888b');sky.addColorStop(1,'#e2b27f');
   c.fillStyle=sky;c.fillRect(0,0,w,h);
   c.fillStyle='#fff1bc';
   for(let i=0;i<30;i++)c.fillRect((i*251)%w,14+(i*319)%128,3,3);
   c.beginPath();c.arc(w*.67,h*.56,86,0,tau);c.fill();
   c.lineWidth=3;c.strokeStyle='#f3e4bc';
   c.beginPath();c.ellipse(w*.61,h*.52,274,36,-.25,0,tau);c.stroke();
   for(const [i,color] of ['#c69169','#915935','#203c47'].entries()){
     c.fillStyle=color;c.beginPath();c.moveTo(0,h);
     for(let j=0;j<=20;j++){
       const rolling=Math.sin(.43*j+2*i)+.29*Math.sin(1.41*j+i);
       c.lineTo(j*w/20,h*(.61+.138*i)+rolling*36);
     }
     c.lineTo(w,h);c.fill();
   }
   c.fillStyle='#ffead4';c.font='bold 21px monospace';c.fillText('ORBITAL    /    01',42,55);
 },768,384);
 print.transparent=false;print.depthWrite=true;print.side=T.FrontSide;
 // West wing: a shared garden walk joins two recessed gallery blocks to
 // a third house with an east-facing corner window and a raised terrace.
 part('dorm');
 {
   const snow=0xe7e0d3,stucco=0xd1c8b5,walnut=0x623c2b,sienna=0xad603b,
     slate=0x34424a,glass=0x314852,brass=0xd59745,lagoon=0x247d80;
   const cluster=new T.IcosahedronGeometry(.1,0);
   // Flower sprays share the opaque architectural batch on both renderers.
   function blossom(x,y,z,w,d=.4,count=11){
     for(let i=0;i<count;i++){
       const X=x+w*((i+.5)/count-.5),Z=z+d*(rand()-.5),Y=y+.155*(rand()-.5);
       const c=[0xcc2b56,0x992655,0xf15778,0xe88b9c];
       mesh(cluster,0x3e703a,X,Y-.08,Z,rand()*pi,0,rand()*pi);
       for(let k=0;k<(mobile?1:2);k++)mesh(cluster,c[Math.floor(rand()*4)],
         X+(rand()-.5)*.18,Y+.04+k*.07,Z+rand()*.08,rand()*pi,rand(),rand());
     }
   }
   function flowerBox(x,y,z,w){
     box(x,y+.41,z,w,.81,.62,slate);
     box(x,y+.83,z,w+.04,.11,.65,stucco);
     box(x,y+.88,z,w-.07,.055,.56,walnut);
     box(x,y+.23,z,w+.015,.055,.64,amber);
     G.hedge(x,y+.87,z,w-.065,.5,.32);
     blossom(x,y+1.17,z,w-.09,.48,Math.ceil(w*6));
     patch(x,y,z,w*1.72,1.45);
   }
   function frame(x,y,z,w,h,a){
     box(x,y,z,w+.095,h+.095,.066,slate,a);
     sign(x+.039*Math.sin(a),y,z+.039*Math.cos(a),w,h,print,a);
   }
   function reader(x,y,z,a){
     const B=(u,v,o,w,h,d,c)=>box(x+u*Math.cos(a)+o*Math.sin(a),y+v,z-u*Math.sin(a)+o*Math.cos(a),w,h,d,c,a);
     B(0,0,0,.207,.36,.079,black);B(0,.064,.044,.15,.126,.014,blue);
     B(0,-.069,.043,.105,.036,.019,alum);B(0,-.136,.043,.131,.012,.019,amber);
   }
   function deskSet(x,y,z,f){
     const q=f===1?pi:0;
     box(x,y+.07,z,1.02,.14,.32,steel);
     box(x,y+.29,z,.061,.45,.058,iron);
     box(x,y+.535,z,1.16,.64,.063,black);
     sign(x,y+.536,z-.034*f,1.09,.574,screen,q);
     box(x,y+.028,z-.31*f,.81,.047,.262,iron,.07);
     for(let i=0;i<3;i++)box(x+.77,y+.036+i*.056,z,.26,.055,.325,[sienna,cream,slate][i],i*.09);
   }
   function roomSet(x,y,z,w,d){
     box(x,y+.005,z,w,.009,d,0x756154);
     box(x,y+.011,z,w-.14,.008,d-.14,0xb09574);
     box(x,y+.016,z,w-.23,.008,d-.23,0x5c615c);
     for(const f of [-1,1])box(x+f*(w*.5-.27),y+.021,z,.025,.005,d-.44,0x988875);
   }
   function cabinet(x,y,z){
     // A single collision box covers the back, shelves and display stock.
     box(x-.32,y+1.32,z,.176,2.52,4.92,walnut);
     for(const k of [-1,0,1])box(x,y+1.31,z+k*2.43,.87,2.55,.081,wood);
     for(let j=0;j<5;j++){
       const Y=y+.143+.6*j;
       box(x,Y,z,.89,.072,4.94,j?wood:slate);
       if(j===0)continue;
       box(x+.23,Y-.048,z,.094,.021,4.79,amber);
       // Alternate books, a carry case and a small archival box.
       const sign=j%2?-1:1;
       box(x+.025,Y-.399,z+sign*.86,.568,.38,.82,j%2?stucco:blueGrey);
       box(x+.319,Y-.372,z+sign*.86,.031,.064,.26,iron);
       if(j===2||j===4)for(let i=0;i<9;i++){
         const H=.229+.23*rand();
         box(x+.083,Y-.559+H*.5,z-sign*(.42+.125*i),.423,H,.107,
           [clay,cream,blueGrey,steel,walnut][(i+j)%5]);
       }
       else{
         box(x,Y-.438,z-sign*1.74,.52,.244,.81,0x445052);
         box(x+.269,Y-.415,z-sign*1.74,.037,.071,.208,cream);
       }
     }
     patch(x,y,z,2.34,5.67);
   }
   function livingWindow(x,z,b,w,a){
     const h=b===-8?3.4:3.52;
     const B=(u,v,o,W,H,D,m)=>box(x+u*Math.cos(a)+o*Math.sin(a),b+v,z-u*Math.sin(a)+o*Math.cos(a),W,H,D,m,a);
     B(0,.112,0,w,.225,.217,slate);
     B(0,h-.141,0,w,.282,.217,slate);
     B(0,h*.5,0,w,h-.45,.047,panes);
     B(0,.948,0,w,.04,.087,alum);
     B(0,.858,0,w,.019,.07,cream);
     const n=Math.ceil(w/2.3);
     for(let j=0;j<=n;j++)B(w*(j/n-.5),h*.5,0,.095,h,.211,slate);
     for(let j=0;j<n;j++)B(w*((j+.5)/n-.5),h-.432,.03,w/n-.116,.032,.035,steel);
   }
   function sofa(x,z,w,d,f){
     const B=(u,v,o,W,H,D,m,rx=0)=>box(x+u,-8+v,z+o*f,W,H,D,m,0,0,f*rx);
     B(0,.145,0,w-.21,.286,d-.13,black);
     B(0,.273,0,w,.217,d,walnut);
     B(0,.562,d*.39,w-.119,.754,.212,0x7a3b26);
     for(const k of [-1,0,1]){
       const u=k*(w-.35)/3;
       B(u,.438,-.091,(w-.39)/3,.206,d-.25,0xb86545);
       B(u,.692,.302,(w-.387)/3,.49,.237,0xa85635,.104);
       B(u,.534,-d*.487,(w-.394)/3,.017,.017,0xd8936f);
       if(k)B(u+k*.2,.697,.105,.468,.424,.234,k<0?lagoon:cream,.21);
     }
     for(const k of [-1,1])B(k*(w*.5-.091),.47,0,.186,.39,d,0x945236);
     patch(x,-7.979,z,w*1.52,d*2.31,shade);
   }
   function bedTrim(x,y,z,d){
     box(x+1.972,y+.063,z,3.072,.117,d-.085,slate);
     patch(x+1.977,y+.025,z,4.912,d*1.788,shade);
     box(x+.172,y+1.24,z,.132,2.45,d+.17,walnut);
     box(x+.259,y+1.14,z,.065,1.84,d+.07,wood);
     for(let i=-2;i<=2;i++)box(x+.297,y+1.15,z+i*d*.19,.033,1.83,.052,sienna);
     box(x+.32,y+2.19,z,.061,.035,d+.18,amber);
     for(const f of [-1,1]){
       box(x+.481,y+1.57,z+f*d*.38,.32,.052,.065,brass);
       box(x+.637,y+1.47,z+f*d*.38,.169,.198,.16,black);
       box(x+.637,y+1.362,z+f*d*.38,.143,.021,.147,white);
       box(x+.547,y+.78,z+f*d*.213,.61,.19,d*.414,cream,.021*f,0,-.028);
     }
   }
   function curtains(z,side){
     box(-49.52,-1.156,z-.26*side,4.86,.076,.075,metal);
     for(const f of [-1,1])for(let j=0;j<4;j++)
       box(-49.52+f*(2.27-j*.13),-2.711,z-side*(.25+.035*(j%2)),.145,3.025,.15,j%2?stucco:snow,f*.31);
   }
   for(const f of [-1,1]){
     const mid=-99+f*8,far=-99+f*13,near=-99+f*3,a=f>0?0:pi;
     const accent=f>0?sienna:lagoon,num=f>0?'03':'02';
     // Different brickwork, core stripe and skyline profiles identify
     // the two entrances at a glance from the plaza or the open stairs.
     box(-44.12,-.281,mid,16.33,.54,10.64,snow);
     box(-44.12,.019,mid,16.63,.134,10.92,iron);
     box(-44.12,.156,mid,16.22,.158,10.57,stucco);
     box(-45.32,.51,mid,11.61,.74,8.71,stucco);
     box(-45.32,.921,mid,12.03,.134,9.07,iron);
     box(-39.76,.6,mid,.608,.685,8.75,accent);
     for(const k of [-1,1]){
       const z=mid+3.15*k;
       box(-42,.57,z,2.2,1.13,1.48,steel);
       for(let j=0;j<6;j++)box(-40.884,.277+j*.131,z,.037,.066,1.35,black);
       rod([-42,1.12,z],[-42,1.55,z],.117,alum);
       cyl(-42,1.575,z,.23,.096,iron,8);
     }
     // Continuous balcony soffits around the two gallery houses.
     for(const b of [-8,-4.4]){
       const up=b> -5;
       const Y=b+3.26;
       livingWindow(-49.525,far,b,4.95,0);
       livingWindow(-52,mid+f*3.55,b,2.9,half);
       stepLight(-47.64,Y,mid,3.27);
       stepLight(-41.75,Y,mid,4.31,half);
       stepLight(-38.03,Y,mid,4.31,half);
       patch(-47.75,b,mid,7.7,6.41,pool);
       lamps.push([-48,b+2.811,mid,up?0xffd29d:0xffb46e,15]);
       for(const k of [-1,1]){
         box(-43.337,b+1.31,mid+k*1.172,.125,2.63,.121,walnut);
         box(-39.877,b+1.36,mid-.235*f+k*1.4,.101,2.72,.106,iron);
         box(-46.87+1.28*k,b+1.34,near,.082,2.69,.24,slate);
       }
       box(-40,Y,mid-.235*f,.27,.37,2.92,wood);
       box(-39.858,b+2.733,mid-.235*f,.045,.043,2.78,amber);
       box(-36.28,b+3.43,mid,.26,.266,10.02,slate);
       box(-36.14,b+3.43,mid,.034,.048,9.67,white);
       box(-39.853,b+1.55,mid-2.86*f,.103,2.94,3.02,accent);
       box(-39.785,b+1.51,mid-2.86*f,.039,2.75,2.61,slate);
       for(let i=-4;i<=4;i++)box(-39.741,b+1.52,mid-2.86*f+i*.239,.063,2.67,.065,wood,.16);
       reader(-39.686,b+1.32,mid-1.893*f,half);
       frame(-43.266,b+1.68,mid+3*f,1.89,1.037,half);
       for(const k of [-1,1]){
         box(-41.702+k*1.13,b+.019,mid,.04,.009,9.82,stucco);
         box(-41.702+k*1.045,b+.022,mid,.024,.009,9.82,walnut);
       }
       if(!up){
         roomSet(-49.415,b,mid+2.388*f,4.34,3.23);
         cabinet(-51.44,b,mid-1.57*f);
         sofa(-49.54,mid+3.87*f,3.92,1.2,f);
         patch(-49.57,b+.025,mid+1.9*f,3.14,2.05,shade);
         deskSet(-44.85,b+.84,mid+4.05*f,f);
         for(let k=0;k<5;k++)
           box(-41.67+(rand()-.5)*1.11,b+.023+k*.003,mid+rand()*1.7,.235,.004,.297,k===2?stucco:snow,k*.77);
       }else{
         roomSet(-47.154,b,mid-.51*f,4.23,4.96);
         bedTrim(-52,b,mid+1.05*f,f>0?2.36:1.7);
         if(f<0)bedTrim(-52,b,mid-1.28*f,1.7);
         else frame(-51.85,b+1.936,mid-1.84,2.39,1.16,half);
         curtains(far,f);
         deskSet(-45.87,b+.85,mid+4.29*f,f);
       }
     }
     // Recessed window reveals, tall corner fins and angled copper edges.
     for(const x of [-51.86,-47.02,-43.57,-40.04]){
       box(x,-4.42,far+.133*f,.24,7.1,.137,slate);
       box(x,-4.436,far+.207*f,.191,6.86,.039,snow);
     }
     for(const x of [-51.83,-43.78,-40.15]){
       box(x,-4.5,near-.126*f,.23,6.96,.166,iron);
       box(x,-4.214,near-.222*f,.065,5.78,.042,brass);
     }
     box(-46.01,-4.411,far+.116*f,12.28,.296,.224,slate);
     box(-45.247,-4.29,far+.156*f,3.456,7.5,.157,snow);
     for(const k of [-1,1])box(-45.27+k*.777,-4.24,far+.244*f,.146,5.43,.036,slate);
     box(-45.269,-3.178,far+.276*f,3.41,1.238,.065,accent);
     label(-45.269,-3.18,far+.317*f,3.335,'宿舍楼   '+num,'RESIDENCE    /    '+num,a,'sand',1.094);
     // The two east-facing numerals are visible from the courtyard stairs.
     box(-36.103,-1.321,mid,.248,1.226,4.18,accent);
     label(-35.968,-1.31,mid,4.063,'宿舍楼   '+num,'RESIDENCE    /    '+num,half,'sand',1.067);
     for(const x of [-50.2,-45.4,-38.23])stepLight(x,-4.788,near-f*.614,1.56,0,amber);
     patch(-42.04,-8,far+.552*f,3.58,1.95,shade);
   }
   // Upper garden and the covered transverse pedestrian lane.
   for(let i=0;i<12;i++)box(-51+i*2.47,-4.693,-99,.108,.155,3.89,wood);
   for(const x of [-49,-43,-37,-31,-25]){
     stepLight(x,-4.832,-99,2.19,half);
     patch(x,-8,-99,4.42,4.66,pool);
   }
   for(let i=0;i<20;i++)box(-37.5,-4.389,-100.936+i*.202,28.73,.018,.016,0x916848);
   for(const f of [-1,1])box(-37.5,-4.367,-99+f*1.372,28.73,.013,.061,cream);
   flowerBox(-50.05,-4.4,-96.48,2.94);
   flowerBox(-24.33,-4.4,-97.38,2.01);
   // Detached residence. Panoramic street and corner glazing cue the
   // alternate way through house 01 toward the sand passage.
   for(const b of [-8,-4.4]){
     stepLight(-27,b+3.173,-106,3.84);
     patch(-27,b,-106,6.45,6.04,pool);
     lamps.push([-27,b+2.755,-106,0xffd8a8,16]);
     box(-27,b+3.418,-101.879,8.37,.256,.337,walnut);
     box(-27,b+3.385,-101.693,8.21,.06,.045,amber);
     box(-22.878,b+3.4,-106,.34,.232,8.17,snow);
     box(-31.097,b+3.418,-106,.37,.245,8.24,slate);
     reader(-24.323,b+1.354,-101.844,0);
     if(b===-8){
       sofa(-27.65,-109.15,4.1,1.12,-1);
       sign(-28.34,b+2.059,-109.874,3.68,1.72,screen);
       deskSet(-29.44,b+.89,-103.869,1);
     }else{
       bedTrim(-31,b,-108.04,2.31);
       roomSet(-27.56,b,-106.95,3.834,4.28);
       frame(-30.847,b+1.77,-104.562,2.203,1.104,half);
       deskSet(-29.61,b+.88,-102.876,1);
     }
   }
   for(const x of [-30.933,-23.142]){
     box(x,-4.401,-101.831,.327,7.008,.387,slate);
     box(x,-4.465,-101.624,.141,6.88,.038,brass);
   }
   box(-22.846,-4.359,-102.91,.151,7.21,1.83,snow);
   box(-22.746,-4.362,-103.219,.041,5.691,.206,iron);
   box(-22.744,-4.343,-106.249,.26,.31,8.706,slate);
   box(-27,-.219,-106,8.61,.69,8.708,snow);
   box(-27,.196,-106,8.88,.193,9.09,iron);
   box(-26.14,.643,-106,5.4,.911,5.45,stucco);
   box(-26.14,1.161,-106,5.83,.158,5.73,slate);
   box(-27.53,-1.42,-101.291,5.287,1.405,.26,brass);
   label(-27.53,-1.424,-101.14,5.174,'宿舍楼   01','RESIDENCE    /    01',0,'sand',1.248);
   box(-22.649,-4.229,-106,.213,1.267,4.6,iron);
   label(-22.522,-4.21,-106,4.52,'宿舍区   01','RESIDENCE    /    EAST',half,'sand',1.127);
   // Suspended shades above the benches. Their stays end on the rail
   // or the roof, leaving full player clearance at the terrace entrance.
   function sail(a,b,c,m){
     const g=new T.BufferGeometry(),sides=[...a,...b,...c,...c,...b,...a];
     g.setAttribute('position',new T.Float32BufferAttribute(sides,3));
     g.computeVertexNormals();mesh(g,m);
     for(const [u,v] of [[a,b],[b,c],[c,a]])beam(u,v,.039,cream);
   }
   const a0=[-30.963,-.77,-101.53],a1=[-28.8,-.426,-97.076],
     a2=[-25.94,-.813,-101.54],a3=[-23.179,-.568,-97.126];
   sail(a0,a1,a2,0xf0ba48);sail(a1,a2,a3,cream);
   for(const a of [a1,a3])rod([a[0],-4.405,a[2]],a,.062,steel);
   for(const x of [-27.7,-25.6])stepLight(x,-4.9,-100.97,1.341,0,amber);
   // A vending alcove at the foot of the stairs and a parked service car
   // give the open court two different heights of cover.
   {
     const x=-38.04,y=-8,z=-103.42;
     box(x,y+1.14,z,1.78,2.27,1.04,blueGrey);
     box(x,y+1.299,z+.533,1.578,1.654,.059,black);
     box(x,y+2.002,z+.565,1.443,.111,.054,white);
     for(let j=0;j<3;j++){
       box(x-.132,y+.585+.463*j,z+.579,1.128,.056,.072,steel);
       for(let k=0;k<6;k++)box(x-.609+k*.19,y+.78+.463*j,z+.572,.135,.313,.059,
         [orange,cream,teal,amber,clay,ivory][(j+k)%6]);
     }
     box(x,y+.253,z+.525,.842,.199,.052,black);
     reader(x+.597,y+1.402,z+.583,0);
     patch(x,y,z,3.92,2.24,shade);
   }
   {
     const x=-24.64,y=-8,z=-89.89,navy=0x225b91;
     const car=(u,v,o,w,h,d,m,rx=0)=>box(x+u,y+v,z+o,w,h,d,m,0,0,rx);
     car(0,.436,0,1.786,.32,4.265,black);
     car(0,.697,0,1.996,.513,4.482,snow);
     car(0,1.137,-.216,1.916,.755,2.902,navy);
     car(0,1.565,-.238,1.924,.118,2.842,snow);
     car(0,1.213,1.43,1.871,.757,.125,glass,-.682);
     car(0,.921,1.921,1.959,.141,.618,alum,.09);
     for(const f of [-1,1]){
       car(f*.698,.743,2.244,.44,.147,.049,white);
       car(f*.809,.722,-2.255,.21,.252,.048,0xe14129);
       car(f*.982,1.183,.457,.062,.588,1.158,glass);
       car(f*.992,1.179,-.664,.063,.57,.91,glass);
       car(f*1.014,.692,.011,.04,.142,4.14,navy);
       car(f*1.007,1.194,-.146,.062,.706,.091,alum);
       car(f*1.013,1.243,1.08,.198,.144,.195,iron);
       car(f*.956,1.172,1.424,.119,.839,.153,snow,-.665);
       for(const k of [-1,1]){
         cyl(x+f*.877,y+.37,z+1.318*k,.361,.315,black,14,half);
         cyl(x+f*1.045,y+.37,z+1.318*k,.222,.046,steel,10,half);
         cyl(x+f*1.076,y+.37,z+1.318*k,.089,.025,iron,8,half);
       }
     }
     for(const u of [-.346,-.173,0,.173,.346])car(u,.728,2.261,.121,.214,.032,iron);
     patch(x,y,z,3.69,6.38,shade);
   }
   // The walled garden has two exits, one on either side of the planter.
   for(const [x,z,w] of [[-28.53,-94,3.95],[-43.9,-114.9,5.12],[-48,-84.3,5]]){
     const d=w===3.95?1.66:.576;
     for(const f of [-1,1])blossom(x,-6.784,z+d*f,w-.58,.25,13);
   }
   for(const z of [-109.4,-95.25,-84.4])G.bush(-54.17,-8,z,1.22);
   box(-26.164,-4.796,-96.95,4.56,.685,.144,iron);
   label(-26.164,-4.796,-96.866,4.46,'员工宿舍    ↑','RESIDENTIAL GARDENS',0,'sand',.656);
   // Flush linear guides, with no small collider lips on the approach.
   for(const x of [-32.217,-26.125])for(let j=0;j<5;j++){
     const z=-83.479-j*1.443;
     box(x,-7.984,z,.121,.017,1.367,slate);
     box(x,-7.972,z,.061,.015,.465,white);
   }
 }
 // Control vestibule, dispatch wing and cantilevered launch apron.
 part('hub');
 {
   const garnet=0x8d2942,cherry=0xb33b4f,porcelain=0xdddedd,
     graphite=0x2b343e,gloss=0x233945,silver=0x929b9f,clayWhite=0xeee7d4;
   // A compact battery shuttle, with an eight-sided cross section, inset
   // cabin glass, visible lamps, wheel rims and split sill plates.
   const carZ=-96.115;
   function shuttle(stations,color){
     const points=[];
     const rings=stations.map(([x,y,t,w,cut])=>[
       [x,y,-w+cut],[x,y+cut,-w],[x,t-cut,-w],[x,t,-w+cut],
       [x,t,w-cut],[x,t-cut,w],[x,y+cut,w],[x,y,w-cut]
     ]);
     for(let i=1;i<rings.length;i++){
       const p=rings[i-1],q=rings[i];
       for(let j=0;j<p.length;j++){
         const k=(j+1)%p.length;
         points.push(...p[j],...p[k],...q[j],...q[j],...p[k],...q[k]);
       }
     }
     const a=rings[0],b=rings.at(-1);
     for(let j=1;j<a.length-1;j++)points.push(...a[0],...a[j+1],...a[j],...b[0],...b[j],...b[j+1]);
     const hull=new T.BufferGeometry();
     hull.setAttribute('position',new T.Float32BufferAttribute(points,3));
     mesh(hull,color,0,-8,carZ);
   }
   const amberBody=0xffa419;
   shuttle([[.37,.29,.886,.81,.099],[.7,.235,1.027,.928,.114],[1.57,.239,1.023,.933,.086],
     [3.83,.232,.949,.919,.098],[4.57,.251,.839,.886,.127],[4.94,.293,.708,.777,.099]],amberBody);
   shuttle([[.57,.91,1.022,.803,.046],[1.39,.971,1.447,.745,.107],[2.22,.962,1.501,.737,.059],
     [3.02,.943,1.471,.758,.075],[4.17,.906,.981,.812,.03]],0x162f42);
   shuttle([[1.12,1.306,1.363,.733,.023],[1.65,1.394,1.508,.717,.03],[2.31,1.455,1.542,.706,.022],[3.22,1.321,1.455,.724,.04]],0x364855);
   box(2.49,-7.73,carZ,4.014,.182,1.62,graphite);
   box(4.937,-7.588,carZ,.048,.173,1.121,black);
   box(4.962,-7.569,carZ,.017,.089,.493,ivory);
   box(.361,-7.315,carZ,.044,.104,1.476,0x912838);
   box(.342,-7.642,carZ,.036,.095,1.356,black);
   for(const f of [-1,1]){
     const z=carZ+f*.929;
     box(2.63,-7.654,z,1.976,.133,.056,graphite);
     box(2.63,-7.563,z,1.834,.027,.031,silver);
     box(4.918,-7.422,carZ+f*.538,.097,.064,.447,white);
     box(.374,-7.311,carZ+f*.645,.091,.087,.293,cherry);
     beam([.653,-7.012,carZ+f*.821],[1.418,-6.592,carZ+f*.751],.083,amberBody,.102);
     beam([2.164,-7.028,carZ+f*.816],[2.213,-6.501,carZ+f*.747],.082,black,.083);
     beam([3.04,-6.574,carZ+f*.744],[4.07,-7.043,carZ+f*.823],.051,silver,.051);
     for(const x of [1.13,4.072]){
       const y=-7.633;
       cyl(x,y,carZ+.869*f,.376,.25,black,18,0,half);
       cyl(x,y,carZ+1.004*f,.29,.033,silver,18,0,half);
       cyl(x,y,carZ+1.026*f,.249,.019,graphite,16,0,half);
       for(let j=0;j<4;j++)box(x,y,carZ+f*1.037,.479,.043,.016,steel,0,j*pi/4);
       cyl(x,y,carZ+1.047*f,.078,.02,alum,8,0,half);
     }
     for(const x of [1.51,2.68])box(x,-7.149,z,.187,.046,.029,graphite);
     box(3.436,-6.972,z,.219,.126,.211,iron);
     box(3.462,-6.944,z,.242,.065,.238,amberBody);
   }
   patch(2.622,-8,carZ,6.67,3.69);
   for(let i=0;i<6;i++)box(-4.67+i*1.955,-7.985,-98.04,.071,.019,1.051,0xdbcfa9,pi*.34);
   for(const z of [-94.938,-97.433])box(2.739,-7.987,z,5.07,.021,.077,0xe3e0ca);
   // Clipped bands on both sides of the entrance lead from the illuminated
   // white vestibule to the darker, recessed rear work bay.
   for(const f of [-1,1]){
     const x=f*4.426;
     box(x,-6.231,-106.335,.066,.704,4.494,garnet);
     box(x,-6.601,-106.335,.058,.046,4.494,clayWhite);
     box(x,-5.875,-105.285,.067,.372,2.387,garnet,0,0,.155);
     box(x,-7.361,-106.395,.062,1.441,4.432,0x9ea6a9);
     box(4.092*f,-6.861,-104.984,.628,.206,.602,cherry,0,0,.173);
     box(4.092*f,-6.769,-105.006,.424,.052,.373,white,0,0,.173);
     box(3.068*f,-6.309,-104.02,.129,3.379,.28,graphite);
     box(3.08*f,-5.097,-103.952,.062,1.037,.158,white);
     box(f*1.388,-7.987,-106.913,.075,.018,5.34,0x172630);
     box(f*3.62,-7.986,-107.272,.046,.024,5.44,0x9c8b56);
     box(f*4.876,-7.383,-103.18,.458,1.22,.738,graphite);
     box(f*4.876,-6.751,-103.18,.478,.052,.757,steel);
     G.bush(f*4.86,-6.703,-103.2,.657);
     stepLight(f*1.721,-4.749,-106.71,3.85,half);
     stepLight(f*4.6,-4.757,-111.36,2.65);
     stepLight(f*4.978,-4.775,-114.94,2.916);
     stepLight(f*3.6,-4.724,-100.165,2.22);
     for(let i=0;i<8;i++)box(5.217*f,-6.475,-104.18+i*.35,.072,3.019,.136,porcelain);
     for(const h of [-4.4,-8]){
       patch(f*3.217,h,-106.871,5.46,6.44,pool);
       patch(f*4.951,h,-112.776,6.17,7.23,pool);
     }
   }
   // The operating bay has a wide transit lane between the two flank doors.
   box(.1,-7.976,-112.51,5.866,.04,1.713,amber);
   box(.1,-7.942,-112.51,5.656,.068,1.534,black);
   box(.411,-6.338,-116.736,17.871,3.296,.235,0x182733);
   sign(.21,-6.324,-116.593,5.97,2.57,screen);
   for(const x of [-5.24,5.98]){
     for(let j=0;j<13;j++)box(x,-7.42+j*.173,-116.597,3.622,.084,.087,j%4?silver:darkTeal);
   }
   for(const x of [-3.651,3.653]){
     box(x,-6.409,-116.586,.092,2.34,.122,white);
     box(x,-5.339,-116.58,.257,.057,.128,garnet);
   }
   for(const [x,z,y,r] of [[-2,-106.93,-5.26,8],[2,-106.93,-5.26,8],[0,-111.8,-5.282,20],[0,-104.36,-1.408,9],[0,-111.5,-1.423,17]])lamps.push([x,y,z,0xe1f0fa,r]);
   // Framed upper lobby glazing on both sides of the dispatch path.
   for(const f of [-1,1]){
     const x=f*5.84;
     box(x,-2.654,-103.57,.139,3.603,3.409,0x40505c);
     box(x-f*.09,-2.742,-103.57,.078,.693,3.41,garnet);
     box(x-f*.09,-3.102,-103.57,.078,.041,3.41,porcelain);
     box(f*2.457,-2.501,-101.779,.146,3.798,.273,graphite);
     box(f*2.338,-2.666,-101.828,.062,2.902,.089,alum);
     box(f*2.099,-4.382,-104.088,.044,.014,7.463,0xa79566);
     box(f*2.168,-4.382,-104.088,.031,.014,7.457,graphite);
     stepLight(f*1.866,-.737,-105.127,5.25,half);
     stepLight(f*4.317,-.721,-111.512,5.12,half);
     // West and east control-room consoles look back over the bridge.
     for(const x of [4.3,6.93]){
       box(f*x,-2.468,-116.682,2.37,2.43,.22,iron);
       sign(f*x,-2.277,-116.551,2.118,1.46,screen);
       box(f*x,-3.352,-116.539,2.106,.09,.05,f<0?amber:blue);
     }
     box(f*2.465,-.976,-112.141,.111,.731,2.671,panes);
     // The open portion of each meeting room has real access. Vertical
     // frame strips sit flush with both sides of its jambs.
     for(const z of [-113.45,-110.782])box(f*2.5,-2.501,z,.26,3.767,.123,graphite);
     for(const u of [-1,1])for(const h of [-2.704,-5.89]){
       const x=f<0?-9.12:10.12;
       box(x,h,-110.623+u*1.756,.221,2.983,.212,silver);
     }
     for(const z of [-111.31,-114.69]){
       const x=f<0?-9.12:10.12;
       box(x,-2.735,z,.13,1.234,2.91,0x283e4a);
       box(x+f*.084,-2.745,z,.067,.974,2.74,0x456372);
     }
   }
   // Recessed bulkheads and a low, broad roof define the middle skyline.
   box(0,-1.136,-101.719,5.174,.582,.322,graphite);
   label(0,-1.166,-101.513,4.8,'中控楼    02','DISPATCH   /   FLIGHT DECK',0,'white',.666);
   box(0,-1.069,-101.88,4.962,.645,.212,garnet);
   label(0,-1.097,-102.028,4.761,'中控桥   ↑','BRIDGE   /   CABLE',pi,'gold',.608);
   box(0,-4.735,-104.143,6.788,.506,.388,graphite);
   label(0,-4.742,-103.914,4.19,'中控门厅','CONTROL   /   01',0,'aqua',.507);
   label(0,-4.742,-104.357,4.19,'中控桥    ↑','BRIDGE   /   CORE',pi,'aqua',.507);
   // Keep the two-storey bridge visible from the ground-floor entrance.
   // Route names are over the shoulders, outside the principal sightline.
   box(0,-4.542,-98.794,4.843,.271,.157,alum);
   box(0,-4.591,-98.692,4.853,.087,.074,garnet);
   box(0,-4.641,-98.884,4.764,.046,.049,white);
   for(const f of [-1,1]){
     const u=5.33*f;
     box(u,-4.757,-98.789,4.781,.749,.222,graphite);
     label(u,-4.756,-98.664,4.626,f<0?'中控楼   01':'二楼   ↑',f<0?'CONTROL    /    ARRIVALS':'STAIRS   /   DISPATCH',0,'white',.731);
     box(u,-4.751,-98.921,4.646,.084,.058,f>0?blue:amber);
   }
   box(.227,-2.431,-116.566,4.012,3.363,.184,graphite);
   sign(.227,-2.257,-116.448,3.71,2.612,screen);
   for(const f of [-1,1]){
     const x=8.887*f;
     box(x,1.264,-113.407,7.662,3.082,9.484,porcelain);
     box(x,2.924,-113.407,7.936,.347,9.814,graphite);
     box(x,3.124,-113.407,7.945,.083,9.833,alum);
     box(x,1.505,-108.584,7.437,1.572,.219,0x243540);
     box(x,.818,-108.458,7.437,.098,.044,cherry);
     for(let j=0;j<6;j++){
       const u=x+(j-2.5)*1.168;
       box(u,1.598,-108.454,1.038,1.208,.073,j%2?0x30506a:0x45697b);
       box(u,1.984,-108.406,1.035,.052,.044,j%2?0x8bb0bb:0x678588);
     }
     box(x,-.64,-108.545,7.874,.68,.563,alum);
     box(x,-.576,-108.232,7.867,.377,.094,garnet);
     // Substantial inclined frame around each outside stair.
     const u=f*9.029;
     beam([u,-4.498,-101.559],[u,-.487,-106.04],.28,graphite,.388);
     beam([u,-.487,-106.04],[u,1.452,-108.74],.294,graphite,.434);
     beam([u,-.52,-106.04],[f*6.04,-.52,-106.04],.327,silver);
     beam([u,-4.523,-101.543],[8.326*f,-4.523,-101.411],.247,metal);
     box(f*5.337,-6.786,-100.042,.622,1.884,.911,garnet);
     box(f*5.337,-5.802,-100.042,.623,.082,.917,ivory);
     box(f*5.337,-5.312,-100.042,.624,.871,.917,alum);
     box(f*5.536,-4.615,-98.779,6.211,.379,.22,ivory);
     box(f*5.536,-4.486,-98.659,6.231,.151,.033,garnet);
     box(f*8.693,-4.631,-100.242,.225,.473,3.274,alum);
     box(f*8.819,-4.514,-100.242,.038,.163,3.274,garnet);
     // Functional louvres separate the inset central clerestory from
     // the pale, ribbed wall panels of the two projecting shoulders.
     for(let j=0;j<9;j++){
       const z=-117.422+j*1.04;
       box(f*12.758,1.274,z,.185,2.911,.041,metal);
     }
     box(f*5.925,.115,-102.626,.397,.928,3.293,silver);
     box(f*5.925,.508,-102.626,.447,.143,3.368,graphite);
     box(f*4.412,1.468,-111.38,.151,3.414,8.092,iron);
     box(f*3.92,.443,-105.188,3.59,1.484,7.314,porcelain);
     box(f*3.92,1.249,-105.188,3.706,.18,7.47,graphite);
     box(f*3.92,.628,-101.46,3.59,.771,.182,0x313b45);
     for(let i=0;i<9;i++)box(f*3.92+(i-4)*.397,.58,-101.337,.107,1.012,.132,metal);
     // Radio aerials and paired obstruction lights.
     const mastX=f*9.397;
     rod([mastX,3.154,-114.85],[mastX,7.89,-114.85],.092,iron);
     box(mastX,4.339,-114.85,.462,2.382,.383,silver);
     box(mastX,7.914,-114.85,.116,.209,.146,amber);
     for(const y of [5.81,6.764])box(mastX,y,-114.85,1.314,.074,.11,steel);
     box(f*7.411,3.842,-116.133,2.937,1.436,2.373,steel);
     for(let j=0;j<5;j++)box(f*7.413,3.299+j*.243,-114.886,2.736,.108,.124,graphite);
   }
   box(0,1.431,-113.356,10.112,3.331,9.755,metal);
   box(0,3.311,-113.318,10.201,.431,9.845,alum);
   box(0,1.626,-108.357,9.341,2.326,.361,black);
   for(let j=-3;j<=3;j++){
     box(j*1.226,1.621,-108.138,1.158,1.951,.154,j%2?0x375164:blueGrey);
     for(const y of [1.246,1.878])box(j*1.226,y,-108.034,1.171,.067,.084,steel);
   }
   box(0,.424,-108.046,9.19,.17,.471,ivory);
   box(0,2.93,-108.046,9.19,.24,.471,ivory);
   for(const f of [-1,1])beam([f*3.584,.36,-107.996],[f*2.841,2.914,-107.996],.218,porcelain,.338);
   box(0,.017,-105.117,4.23,.53,7.953,graphite);
   box(0,.301,-105.117,3.694,.091,7.934,0x5a899c);
   for(let i=0;i<9;i++)box(0,.379,-108.78+i*.923,3.73,.099,.087,iron);
   box(0,1.197,-118.658,19.14,2.75,3.2,steel);
 }
 part('hub');
 for(const z of [-91.77,-90.82]){
   box(0,-7.993,z,11.71,.012,.082,ivory);
 }
 for(const x of [-5.78,-3.93,-1.8,1.8,3.93,5.78]){
   box(x,-7.99,-91.28,.052,.011,.88,cream);
 }
 // Warehouse 02. The warehouse's open doors line up with all three approach
 // lanes. Keep the prop bodies and their rendered bounds on the same plan.
 part('staff');
 {
   const gold=0xe3a327,signal=0x61ffad,ink=0x263442,lead=0x495969,slate=0x74828b;
   const B=(x,v,z,w,h,d,m,ry=0,rz=0,rx=0)=>box(x,v-8,z,w,h,d,m,ry,rz,rx);
   const line=(a,b,w,m,d=w)=>beam([a[0],a[1]-8,a[2]],[b[0],b[1]-8,b[2]],w,m,d);
   const tube=(a,b,r,m)=>rod([a[0],a[1]-8,a[2]],[b[0],b[1]-8,b[2]],r,m);
   function store(b){
     const {x,z,w,d}=b;
     // Steel shelf with stacked reusable cases. The closed middle backs the
     // collider so there is never a false line of fire through the shelving.
     B(x,1.225,z,.17,2.45,d,ink);
     for(const k of [-1,1])for(const j of [-1,1]){
       const u=x+k*(w*.5-.043),v=z+j*(d*.5-.057);
       B(u,1.225,v,.086,2.45,.114,iron);
       B(u,.21,v,.09,.4,.124,gold);
       line([x,1.26,v],[u,1.26+j*.96,v],.056,steel);
     }
     const n=d>4?4:3,dz=(d-.22)/n;
     for(const y of [.1,1.29,2.4]){
       B(x,y,z,w,.098,d,lead);
       for(const k of [-1,1])B(x+k*w*.5,y,z,.025,.087,d,0xcc7825);
     }
     for(let row=0;row<2;row++)for(let i=0;i<n;i++){
       const v=z-d*.5+.11+dz*(i+.5),u=.66+row*1.14;
       const c=[0x536273,0x837f6f,0x485550,0x656d74][(row+i)%4];
       B(x,u,v,w-.17,.96,dz-.06,c);
       B(x,u+.418,v,w-.125,.13,dz-.026,slate);
       for(const k of [-1,1]){
         B(x+k*(w*.5-.078),u+.147,v,.027,.134,dz*.36,ink);
         if(!mobile)B(x+k*(w*.5-.081),u-.252,v+.18,.022,.102,.187,ivory);
       }
     }
     patch(x,-8,z,w*1.66,d*1.17);
   }
   function casework(b){
     const {x,z,w,d,h,base}=b,t=h-base;
     if(d<1){
       B(x,(t-.062)*.5,z,w,t-.062,d,lead);
       B(x,t-.055,z,w+.012,.11,d+.022,orange);
       for(const k of [-1,1]){
         B(x+k*(w*.5-.084),t*.47,z,.16,t*.94,d+.042,slate);
         for(const j of [-1,1])B(x+k*w*.34,t-.22,z+j*d*.5,.4,.052,.023,ivory);
       }
     }else{
       B(x,t*.5,z,w-.035,t,d-.035,0xa3a6a2);
       for(const y of [.057,t-.076])B(x,y,z,w,.118,d,lead);
       for(const k of [-1,1]){
         B(x+w*.337*k,t*.5,z,.061,t+.021,d+.016,metal);
         B(x,t-.277,z+k*d*.5,Math.min(.46,.32*w),.154,.04,ink);
         B(x,t-.283,z+k*(d*.5+.02),.23,.072,.021,alum);
       }
     }
     patch(x,-8,z,w*1.3,d*1.7);
   }
   function truck(b){
     // A low service carrier with a two-part load and inset wheel wells.
     const {x,z,w,d}=b;
     B(x,.68,z,w-.09,.58,d-.26,black);
     B(x,.77,z,w,.24,d,slate);
     B(x-.92,1.69,z,4.52,1.48,d-.09,0xc6c7c3);
     B(x-.92,1.37,z,4.55,.52,d-.066,blueGrey);
     B(x-.92,1.63,z,4.56,.087,d-.04,teal);
     B(x+2.32,1.28,z,1.8,.9,d-.09,ivory);
     B(x+2.09,1.95,z,1.41,.78,d-.22,0x1c3646);
     B(x+2.045,2.377,z,1.53,.106,d-.13,steel);
     B(x+3.067,1.52,z,.32,.633,d-.23,0x274659,0,.33);
     B(x+3.211,1.11,z,.105,.531,d-.48,ink);
     for(const k of [-1,1]){
       for(const u of [-2.19,-1.12,2.32]){
         const X=x+u,Z=z+k*(d*.5-.17);
         cyl(X,-7.55,Z,.45,.342,0x1d2931,12,0,half);
         cyl(X,-7.55,Z+k*.164,.243,.072,metal,10,0,half);
         cyl(X,-7.55,Z+k*.21,.125,.03,iron,8,0,half);
       }
       for(const u of [-3,-1.68,-.33,1.12])B(x+u,1.69,z+k*(d*.5-.032),.077,1.46,.083,steel);
       B(x+1.532,1.98,z+k*1.271,.14,.77,.106,alum);
       B(x+2.11,1.42,z+k*1.326,.324,.061,.051,metal);
       B(x+3.257,1.23,z+k*.98,.047,.17,.41,white);
       B(x+.29,1.973,z+k*1.327,.94,.166,.023,0x45616d);
       B(x+.468,2.12,z+k*1.327,.571,.071,.023,gold);
       B(x-3.207,.914,z+k*.985,.068,.139,.35,orange);
     }
     sign(x-3.191,-6.79,z,1.88,.25,hazard,-half);
     patch(x,-8,z,8.1,4.51);
   }
   for(const b of plan.art){
     if(b.part!=='staff'||b.style!=='rig')continue;
     const {x,z}=b;
     if(b.staffRack)store(b);
     if(b.staffBox)casework(b);
     if(b.staffTruck)truck(b);
     if(b.staffLamp){
       for(const k of [-1,1]){
         line([x+.269*k,.02,z+.19],[x,.79,z],.048,yellow);
         B(x+k*.156,1.226,z,.278,.269,.16,black);
         B(x+k*.156,1.226,z-.089,.233,.193,.039,white);
       }
       line([x,.02,z-.24],[x,.79,z],.048,yellow);
       B(x,.98,z,.063,.57,.064,iron);
       patch(x,-8,z-.62,2.38,2.19,pool);
       lamps.push([x,-6.56,z-.48,0xffe3ac,4.8]);
     }
     if(b.staffPost){
       B(x,2.73,z,.212,5.46,.212,steel);
       B(x,.53,z,.34,1.06,.34,iron);
       for(const k of [-1,1]){
         line([x,5.16,z],[x+k*.817,5.66,z],.115,iron,.2);
         stepLight(x+k*1.18,-2.335,z,.87);
       }
     }
   }
   // Grey kick panels with a thin mustard sight line inside. The exterior
   // shell faces the sand and the water in ochre and pale ceramic panels.
   const floorTile=tile(0x48545d,1,1,1.52);
   B(47.3,-.026,-88.82,13.2,.063,10.12,floorTile);
   for(const [z,f] of [[-94,-1],[-83.65,1]]){
     for(const [l,r] of [[40.5,48.15],[50.85,54.1]]){
       const x=(l+r)/2,w=r-l;
       B(x,2.03,z+.117*f,w,3.87,.045,gold);
       B(x,3.56,z+.146*f,w,.85,.037,powder);
       B(x,2.42,z-.113*f,w,2.98,.04,powder);
       B(x,.77,z-.111*f,w,1.05,.035,slate);
       B(x,1.31,z-.142*f,w,.106,.034,gold);
       B(x,.163,z+.158*f,w,.309,.095,lead);
       for(let u=l+.08;u<r;u+=1.84)B(u,2.08,z+.146*f,.022,3.67,.019,lead);
     }
     B(49.5,3.457,z,2.7,1.144,.29,gold);
     for(const k of [-1,1])B(49.5+k*1.365,1.426,z,.16,2.852,.39,ink);
     B(49.5,2.808,z,2.91,.213,.4,black);
     B(49.5,2.696,z,.97,.041,.18,white);
     B(49.5,.014,z,2.64,.025,.257,steel);
     for(const t of [-1,1]){
       const v=z+.199*t;
       B(51.204,1.432,v,.23,.462,.132,ink);
       B(51.204,1.454,v+.078*t,.146,.184,.03,signal);
       B(51.204,1.583,v+.078*t,.174,.038,.032,white);
       B(47.48,.38,v,.427,.163,.053,0x148368);
       B(47.48,.38,v+t*.031,.289,.059,.011,white);
     }
     label(49.5,-4.618,z+.214*f,3.31,'二员   /   02','STAFF ACCESS',f===1?0:pi,'gold',.841);
     label(49.5,-4.621,z-.216*f,3.11,f===1?'核心区   ↑':'装卸区   ↑',f===1?'PIPE CROSSING':'CARGO YARD',f===1?pi:0,'gold',.794);
   }
   for(const [x,k,n,s] of [[40.6,-1,-94,-89.9],[40.6,-1,-87,-83.65],[54,1,-94,-83.65]]){
     const z=(n+s)*.5,d=s-n;
     B(x+.119*k,2.018,z,.046,3.72,d,gold);
     B(x+.146*k,3.56,z,.037,.85,d,powder);
     B(x-.112*k,2.42,z,.04,2.98,d,powder);
     B(x-.116*k,.77,z,.04,1.05,d,slate);
     B(x-.141*k,1.31,z,.02,.106,d,gold);
     B(x+.134*k,.16,z,.093,.315,d,iron);
   }
   for(const z of [-89.92,-86.98])B(40.6,1.43,z,.42,2.86,.17,ink);
   B(40.6,2.868,-88.45,.42,.226,3.07,black);
   B(40.6,2.744,-88.45,.16,.022,1.37,white);
   B(40.6,3.437,-88.45,.28,.922,3.09,gold);
   label(40.39,-4.55,-88.45,3.39,'二号员工通道','STAFF ACCESS  /  02',-half,'gold',.833);
   label(40.814,-4.546,-88.45,3.08,'沙地   ↑','WEST EXIT',half,'sand',.814);
   for(const x of [40.52,54.081])for(const z of [-94.04,-83.61]){
     B(x,2.03,z,.244,4.02,.28,lead);
     B(x,1.023,z,.252,.164,.292,alum);
   }
   B(40.402,2.04,-91.41,.155,4.08,.98,lead);
   for(const z of [-91.18,-91.64]){
     tube([40.206,.08,z],[40.206,4.24,z],.173,metal);
     for(const y of [.56,2.23,3.77]){
       tube([40.206,y,z],[40.206,y+.088,z],.196,alum);
       B(40.411,y+.046,z,.212,.08,.037,steel);
     }
   }
   for(const z of [-92.13,-88.63,-85.41]){
     B(47.32,3.841,z,13.32,.23,.16,ink);
     for(const x of [43.34,49.5]){
       stepLight(x,-4.365,z,2.46);
       patch(x,-8,z,5.32,4.27,pool);
     }
   }
   for(const x of [43.44,49.47])for(const z of [-91.23,-86.48])
     lamps.push([x,-5.06,z,0xc8e9fc,9]);
   for(const z of [-92.4,-86.75])for(const j of [-1,1])
     tube([40.86,3.653,z+j*.086],[53.82,3.653,z+j*.086],.05,j<0?clay:steel);
   // Power conduits, seam guards and wall terminals.
   for(const z of [-93.81,-83.84]){
     for(const x of [41.4,47.34,51.78,53.23]){
       B(x,2.71,z,.052,2.78,.109,steel);
       B(x,1.327,z,.093,.081,.131,alum);
     }
   }
   for(const x of [42.13,43.28,44.42]){
     B(x,2.16,-93.787,.931,.548,.118,ink);
     sign(x,-5.843,-93.719,.854,.478,screen);
   }
   for(const j of [-1,1]){
     B(53.708,1.934,-86.098+j*.476,.239,.762,.785,slate);
     B(53.565,2.09,-86.098+j*.476,.058,.205,.537,black);
     B(53.53,2.09,-86.098+j*.476,.031,.088,.129,j<0?signal:amber);
     tube([53.778,2.27,-86.098+j*.476],[53.778,3.746,-86.098+j*.476],.045,metal);
   }
   for(const x of [48.18,50.82]){
     B(x,.011,-88.824,.058,.009,9.84,0xb6ad71);
     for(const z of [-93.46,-84.23])B(x,.016,z,.12,.011,.399,yellow);
   }
   for(const k of [-1,1])B(49.5+k*.236,.016,-85.66,.597,.015,.092,ivory,.594*k);
   B(49.5,.016,-86.027,.12,.015,.627,ivory);
   // An elevated ventilation plenum makes the warehouse readable over the wall.
   B(46.2,4.94,-90.6,8.72,1.02,4.94,iron);
   B(46.2,5.45,-90.6,8.93,.165,5.14,alum);
   for(const k of [-1,1]){
     B(46.2,4.922,-90.6+k*2.48,8.36,.573,.048,black);
     for(let j=0;j<3;j++)B(46.2,4.727+j*.198,-90.6+k*2.54,8.36,.071,.119,metal);
   }
   for(let j=0;j<9;j++)B(41.74,4.94,-92.62+j*.509,.21,.933,.116,slate);
   B(52.29,4.83,-85.59,2.29,.78,2.88,steel);
   for(let j=0;j<2;j++){
     const z=-85.59+j*1.28-.64;
     cyl(52.29,-2.704,z,.551,.154,ink,12);
     cyl(52.29,-2.606,z,.159,.083,metal,8);
   }
   // The last bay is closed. Its split loading shutter and chevrons are
   // deliberately different from the green lights over usable passages.
   for(const x of [40.44,45.54,50.64,55.38]){
     B(x,2.44,-108.16,.688,4.88,.115,powder);
     B(x,1.25,-108.063,.694,.61,.096,gold);
     B(x,2.887,-108.072,.057,1.99,.072,metal);
     sign(x,-7.49,-108.09,.587,.235,hazard);
   }
   B(47.81,4.406,-108.082,15.12,1.401,.41,powder);
   B(47.81,4.311,-107.849,15.17,.083,.077,alum);
   B(47.81,3.783,-107.828,15.26,.194,.171,lead);
   for(const x of [43,48.09,53]){
     stepLight(x,-4.317,-108.013,2.17);
     B(x,3.888,-107.721,.519,.126,.097,x>51?orange:signal);
     if(x<51){
       stepLight(x,-3.148,-112.75,3.03,half);
       patch(x,-8,-112.84,5.17,7.28,pool);
       lamps.push([x,-4.46,-112.41,0xcdeafa,14]);
     }
   }
   B(53,1.815,-108.486,3.96,3.63,.108,powder);
   for(let j=0;j<13;j++)B(53,.219+.273*j,-108.417,3.96,.031,.022,steel);
   for(const k of [-1,1])line([53,1.15,-108.388],[53+k*1.86,3.417,-108.388],.216,gold,.035);
   B(53,1.71,-108.33,3.99,.114,.044,lead);
   B(53,.138,-108.32,4.04,.253,.15,iron);
   label(46.531,-3.458,-107.773,4.87,'装卸区    /    B','SERVICE DEPOT',0,'gold',.962);
   label(53,-5.749,-108.306,1.97,'03   ×','CLOSED',0,'sand',.568);
   // Ribs, paired metal tracks and flush embedded approach lights.
   for(const x of [42.98,48.09]){
     for(const k of [-1,1]){
       B(x+k*1.24,.009,-109.146,.104,.014,14.2,iron);
       B(x+k*1.24,.019,-109.146,.052,.012,14.2,steel);
       for(let i=0;i<3;i++)B(x+k*1.46,.016,-106.13-i*3.91,.104,.022,.397,white);
     }
   }
   for(let j=0;j<14;j++){
     const u=40.42+j*.975;
     B(u,4.311,-116.77,.23,1.396,.245,lead);
   }
   for(const y of [3.15,3.61])tube([40.42,y,-116.575],[55.62,y,-116.575],.124,y<3.3?metal:orange);
   for(const v of [-114.35,-111.37])B(40.177,1.407,v,.371,2.813,.156,ink);
   B(40.17,2.866,-112.855,.37,.225,3.177,ink);
   stepLight(40.033,-5.264,-112.855,1.38,half);
   B(47.22,7.647,-115.139,16.321,4.387,7.974,powder);
   B(47.22,8.09,-111.072,16.387,2.144,.25,ink);
   B(47.22,9.85,-115.129,16.681,.28,8.272,iron);
   B(47.22,6.18,-111.014,16.419,.31,.188,gold);
   for(let j=0;j<11;j++)B(39.945+j*1.454,8.02,-110.919,1.32,1.792,.093,j%3===0?0x314d5f:0x375368);
   for(const x of [40.31,54.18]){
     B(x,10.942,-115.3,.136,2.04,.138,metal);
     B(x,11.978,-115.3,.142,.23,.141,orange);
   }
   // Staggered verge, checkpoint beacons and crosswalk out to the sand.
   for(const [x,z,r] of [[39.4,-84.37,.93],[35.3,-88.69,.86],[35.5,-94.13,.67],
     [39.7,-101.15,.47],[35.25,-114.83,.89],[37.53,-115.07,.81]])G.bush(x,-8,z,r);
   for(let i=0;i<8;i++)B(37.46+i*.633,.008,-96.853,.279,.011,1.753,0xd9d7c7);
   for(const x of [42.06,52.92]){
     B(x,.011,-98.983,3.98,.014,.071,yellow);
     for(let i=0;i<9;i++)B(x-1.67+i*.417,.015,-99.55,.124,.021,1.063,gold,-.46);
   }
 }
 // Thin, tensioned cloth panels over the windward side. Each corner
 // attaches to a real mast. The fabric bows slightly between the stays.
 function shadeSail(a,b,c,color){
   const n=mobile?4:7,points=[],uv=[],idx=[];
   for(let j=0;j<=n;j++){
     for(let i=0;i<=n-j;i++){
       const u=i/n,v=j/n,t=1-u-v;
       const k=points.length/3;
       points.push(t*a[0]+u*b[0]+v*c[0],t*a[1]+u*b[1]+v*c[1]-.87*(u*v+t*v+t*u),t*a[2]+u*b[2]+v*c[2]);
       uv.push(u,v);
       if(i+j<n)idx.push(k,k+1,k+n+1-j);
       if(i+j<n-1)idx.push(k+1,k+n+2-j,k+n+1-j);
     }
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   geo.setIndex(idx);geo.computeVertexNormals();
   mesh(geo,color);
   for(const [p,q] of [[a,b],[b,c],[c,a]]){
     let prev=p;
     for(let i=1;i<=n;i++){
       const s=i/n,next=[p[0]+(q[0]-p[0])*s,p[1]+(q[1]-p[1])*s-.87*s*(1-s),p[2]+(q[2]-p[2])*s];
       rod(prev,next,.029,cream);prev=next;
     }
   }
 }
 const linen=mat(0xfff7e0,{side:T.DoubleSide,emissive:0x44433d}),canvasGold=mat(0xe7a82a,{side:T.DoubleSide,emissive:0x382300});
 part('westLink');
 for(const [x,u] of [[-52.1,-44.2],[-44.2,-35.72]]){
   const a=[x,-4.75,-73.33],b=[u,-4.87,-73.33],c=[x,-6.18,-66.68],d=[u,-6.26,-66.68];
   shadeSail(a,b,c,x===-52.1?canvasGold:linen);
   shadeSail(b,d,c,x===-52.1?linen:canvasGold);
   for(const x0 of [x,u])beam([x0,-5.16,-73.33],[x0,-6.51,-66.68],.118,ivory);
   patch((x+u)/2+1,-10.6,-70.74,10.44,8,shade);
 }
 part('sand');
 const piers=plan.art.filter(b=>b.part==='sand'&&b.style==='rig').map(b=>[b.x,b.h,b.z]);
 for(const [a,b,c,m] of [[0,1,2,linen],[1,2,3,canvasGold],[3,4,1,linen]])shadeSail(piers[a],piers[b],piers[c],m);
 for(const [x,y,z] of piers){
   box(x,y-.04,z,.38,.17,.38,cream);
   box(x,y-4.77,z,.43,.61,.42,concrete);
 }
 // Tufts, dry gravel and thin wind lines are on the actual sand mesh.
 for(const q of plan.art.filter(b=>b.H)){
   const W=q.w+1;
   for(let i=0;i<(mobile?42:93);i++){
     const u=1+Math.floor(rand()*(q.w-1)),v=1+Math.floor(rand()*(q.d-1)),
       y=q.h+q.H[u+W*v],x=q.x+u-q.w/2,z=q.z+v-q.d/2;
     if(i%4===0){
       for(let j=0;j<5;j++){
         const a=rand()*tau,r=.15+rand()*.21;
         beam([x,y-.06,z],[x+r*Math.sin(a),y+.085+rand()*.26,z+r*Math.cos(a)],.054,j%2?0x9c963d:0x818349,.081);
       }
     }else{
       const r=.047+rand()*.118;
       box(x,y+.022,z,.06+r,.056+r*.23,r*1.32,i%2?0xa78e70:0xc19664,rand()*pi,.24,.15);
     }
   }
 }
 for(const [x,z,name,sub] of [[-20.17,-82.26,'宿舍楼','RESIDENCE'],[27.85,-82.33,'二员','STAFF 02']]){
   const u=x<0?-25.53:32.5;
   box(u,-6.97,-82.121,2.56,.79,.075,iron);
   label(u,-6.97,-82.168,2.47,x<0?name+'  →':'←  '+name,sub,pi,'white',.714);
 }
 // Distant service blocks set a scale above the compound's outer wall.
 for(const x of [-49,-30,-19,18,29]){
   const h=4.7+rand()*6.07;
   box(x,h*.5-8,-125.26,9.66,h,11.4,alum);
   box(x,h-8,-125.26,9.94,.44,11.62,iron);
   for(let i=0;i<4;i++)box(x,h-9.2-i*.24,-119.48,8.97,.13,.22,metal);
 }
 for(const [x,z] of [[-61,-82],[-67,-97],[-70,-114]]){
   const h=11+rand()*8;
   box(x,-9+h/2,z,10.2,h,11.4,stone);
   for(let j=0;j<Math.floor((h-2.6)/3);j++){
     const y=-6.33+j*3;
     box(x+5.12,y,z,.19,2.5,11.25,blueGrey);
     box(x,y,z+5.65,10.12,2.5,.14,darkTeal);
     for(const k of [-4,-1.9,0,1.93,4])box(x+5.22,y,z+k,.18,2.56,.095,iron);
     box(x,y+1.29,z,10.91,.21,11.95,cream);
   }
   box(x,h-8.99,z,11.35,.46,12.44,ivory);
 }
 finishLabels();
 const bounds={
   span:[-49,43,-102,-56,-14,3],westLink:[-56,-20,-82,-59,-12,2],eastLink:[22,100,-120,-40,-14,18],
   dorm:[-56,-22,-118,-81,-10,6],hub:[-15,15,-130,-81,-9,14],staff:[33,61,-123,-81,-10,10],
   skyline:[-50,46,-46,-38,3,17],westPlants:[-26,-9,-117,-84,-9,4],eastPlants:[10,34,-117,-82,-9,4],
   sand:[-78,58,-133,-70,-11,13]
 };
 const batches=[];
 for(const [name,g] of layers){
   const [l,r,n,s,a,b]=bounds[name];
   const region=new T.Box3(new T.Vector3(l,a,n),new T.Vector3(r,b,s)).expandByScalar(3);
   batches.push([g,region]);
 }
 let active=false;
 return {lamps,get active(){return active},prepare(f,p,show){
   active=show;
   for(const [g,b] of batches)g.visible=show&&f.intersectsBox(b);
 }};
}
