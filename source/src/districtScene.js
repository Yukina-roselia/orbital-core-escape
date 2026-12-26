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
   for(const x of [-4.62,4.62,36.66,43.32,47.21,53.68]){
     fill(x,-102,.092,20,'#e1dcbb');
     fill(x+.2,-102,.042,20,'#303e48');
   }
   for(let z=-103;z<-82;z+=2){
     fill(-.075,z,.15,.94,'#e6c46e');
     fill(50.38,z,.12,1.16,'#dee8e6');
   }
   for(const x of [-2,1.45,37.3,47.85]){
     for(let j=0;j<6;j++)fill(x+j*.62,-89, .32,1.44,'#dde0cb');
   }
   for(const [l,r] of [[-23,-9],[10,34]]){
     const width=r-l;
     fill(l,-117,width,35,'#caa576');
     c.save();c.beginPath();c.rect(l,-117,width,35);c.clip();
     for(let j=0;j<400;j++){
       const u=l+rand()*width,v=-117+35*rand();
       const w=.6+rand()*4.7;
       oval(u,v,w,w*.3,rand()<.55?'#ffe1a91a':'#8a592712',-.4);
       oval(u,v,w,.038,'#ffdc9b27',-.4);
     }
     for(const z of [-107,-92]){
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
   cast(34.85,-102.55,20.43,11.65,5.45);cast(-9,-117,19,14.77,5.01);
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
 const panels=[],atlas=stamp(()=>{},mobile?1024:2048,mobile?1024:2048);
 atlas.transparent=false;atlas.depthWrite=true;atlas.side=T.FrontSide;
 const palette={gold:'#ffb538',aqua:'#64e9df',sand:'#ffba82',white:'#c3eaff'};
 function label(x,y,z,w,title,caption,angle=0,tint='gold',h=w/4){
   const id=panels.length;
   panels.push({title,caption,color:palette[tint]});
   const g=new T.PlaneGeometry(w,h),uv=g.getAttribute('uv');
   for(let i=0;i<4;i++){
     uv.setXY(i,(id%2+.009+.982*uv.getX(i))/2,1-(Math.floor(id/2)+.022+.956*(1-uv.getY(i)))/8);
   }
   mesh(g,atlas,x,y,z,angle);
 }
 function finishLabels(){
   const c=atlas.map.image.getContext('2d');
   c.scale(atlas.map.image.width/2048,atlas.map.image.height/2048);
   for(const [i,{title,caption,color}] of panels.entries()){
     c.save();c.translate(i%2*1024,Math.floor(i/2)*256);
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
   const geo=new T.PlaneGeometry(w,d);
   const uv=geo.getAttribute('uv');
   for(let i=0;i<4;i++)uv.setXY(i,(x+w*(uv.getX(i)-.5)+55)/111,1-(z+d*(.5-uv.getY(i))+117)/35);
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
   if(b.rail)return wall(b);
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
     G.palm(x,y+t,z,6.8+rand()*1.35);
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
   if(c!=='rig')patch(x,y,z,Math.max(2,w*1.84),Math.max(2,d*1.84));
 }
 for(const b of plan.art){
   const {x,z,w,d,h,base:y,kind,style:c}=b;
   part(b.part);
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
   const len=Math.hypot(s-n,rise),a=-Math.atan2(rise,s-n);
   box((l+r)/2,h+rise/2-.11,(s+n)/2,r-l,.21,len,concrete,0,0,a);
   for(const x of [l+.33,r-.33])box(x,h+rise/2+.009,(s+n)/2,.098,.012,len,yellow,0,0,a);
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
 // The three entries have signs that face the existing north plaza.
 function portal(id,x,z,h,w,title,sub,color,steelwork){
   part(id);
   for(const f of [-1,1]){
     const u=x+f*(w*.5-.021);
     box(u,h+2.23,z,.24,4.46,.47,iron);
     box(u,h+1.5,z+.253,.15,1.46,.057,steelwork);
     box(u,h+3.55,z+.26,.13,.26,.03,white);
     beam([u,h+2.93,z],[u-f*.69,h+4.04,z],.164,alum,.366);
   }
   box(x,h+3.98,z,w+.29,.35,.58,metal);
   box(x,h+4.27,z,w+.3,.25,.56,steelwork);
   box(x,h+4.08,z+.334,4.82,1.31,.131,black);
   box(x,h+4.08,z-.335,4.82,1.31,.123,iron);
   label(x,h+4.08,z+.405,4.77,title,sub,0,color);
   label(x,h+4.08,z-.404,4.77,'核心区   ↑','CORE    /    SOUTH',pi,'white');
   stepLight(x,h+3.401,z+.313,2.89);
 }
 portal('span',0,-61.28,-8,9.86,'中控桥   ↑','CONTROL     /     BRIDGE','gold',orange);
 portal('westLink',-30,-61.53,-10.6,5.96,'宿舍楼   ↑','RESIDENCE     /     WEST','sand',clay);
 portal('eastLink',49.5,-62.1,-5.4,5.96,'二员   ↑','STAFF ACCESS     /     02','aqua',teal);
 for(const [x,y,id,col] of [[-30,-10.6,'westLink',clay],[49.5,-5.4,'eastLink',yellow]]){
   part(id);
   for(const k of [-1,1]){
     box(x+2.42*k,y+.008,-67,.12,.012,13.99,col);
     for(let j=0;j<3;j++){
       const z=-65-j*4.1;
       box(x+2.91*k,y+1.91,z,.186,3.82,.248,iron);
       box(x+2.815*k,y+1.12,z,.022,.184,.186,white);
       if(k>0){
         box(x,y+3.77,z,5.87,.22,.21,metal);
         box(x+2.68,y+2.39,z,.56,.07,.21,metal);
       }
     }
   }
   for(const k of [1,2])rod([x+2.6,y+3.04*k/2+.85,-73.98],[x+2.6,y+3.04*k/2+.85,-61],.095,col);
   for(const k of [-1,1])box(x+k*.62,y+3.696,-67.66,.071,.18,10.94,iron);
   for(let j=0;j<4;j++)stepLight(x,y+3.57,-63-j*3.29,1.42);
 }
 part('span');
 // Continuous guide rails and joint plates on the load-bearing track.
 for(const f of [-1,1]){
   for(const x of [.74,3.13]){
     box(x*f,-7.975,-71,.166,.05,21.95,iron);
     box(x*f,-7.942,-71,.069,.023,21.97,alum);
   }
   box(4.56*f,-7.99,-71,.12,.015,22,yellow);
   for(let i=0;i<28;i++){
     const z=-60.4-i*.78;
     box(f*1.93,-7.988,z,2.79,.022,.12,black);
     if(i%4===0)box(f*4.35,-7.969,z,.095,.047,.66,white);
   }
   for(const z of [-81,-75,-69,-63])box(f*4.89,-7.48,z,.041,.148,.71,white);
   for(const x of [6.12,17.9]){
     box(f*x,-10.59,-71,.09,.016,21.96,yellow);
     for(let i=0;i<8;i++)box(f*(x+.23),-10.589,-61.3-2.6*i,.108,.016,1.26,alum);
   }
   for(const z of [-80,-76,-72,-68,-64]){
     stepLight(f*2.62,-8.31,z,1.62,0,blue);
     patch(f*2.62,-10.6,z,5,4,pool);
   }
   for(const x of [4.46,1.07])box(x*f,-8.294,-71,.2,.174,22,metal);
   for(const z of [-76.6,-65.4])box(f*3.84,-9.85,z,1.09,.23,1.29,yellow);
   // The service trench terminates against visible buttresses.
   for(let j=0;j<3;j++){
     const y=-9.89+.39*j;
     rod([f>0?21.71:-20.71,y,-81.91],[f>0?21.71:-20.71,y,-60.12],.14,j===1?orange:steel);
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
 // Space between the elevated links lies outside the play volume.
 for(const [l,r] of [[-61,-33],[-27,-21],[22,46.5],[52.5,61]]){
   box((l+r)/2,-12.98,-71,r-l,.32,23,0x2b6f7d);
   box((l+r)/2,-10.42,-82.18,r-l,5.36,.39,iron);
   const top=l>0?-5.42:-10.62;
   box((l+r)/2,(top-13)/2,-59.94,r-l,top+13,.22,iron);
   box((l+r)/2,top-.28,-60.087,r-l,.19,.12,yellow);
 }
 for(const z of [-77.5,-69.8,-64.5]){
   box(0,-8.285,z,10.08,.168,.25,steel);
 }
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
 // West wing: dark timber shutters, a continuous gallery and a lit stair core.
 part('dorm');
 for(const b of [-8,-4.4]){
   for(const z of [-108,-99,-90]){
     stepLight(-47.46,b+3.2,z,3.82);
     stepLight(-41.6,b+3.22,z,2.02,half);
     lamps.push([-48,b+2.73,z,0xffcb8d,12]);
     patch(-47.65,b,z,7,5.4,pool);
     box(-51.824,b+1.84,z,.065,1.27,2.47,iron);
     sign(-51.78,b+1.84,z,2.34,1.17,print,half);
     for(const f of [-1,1]){
       const v=z+f*1.43,bed=z+f*(z===-99?3.83:2.83);
       box(-39.89,b+1.37,v,.202,2.79,.121,wood);
       box(-42.9,b+1.29,z+f*1.088,.057,2.59,.084,iron);
       box(-51.812,b+1.21,bed,.18,2.39,2.19,wood);
       box(-51.716,b+1.44,bed,.062,1.57,2.04,0x623e32);
       for(let i=-4;i<=4;i++)box(-51.663,b+1.45,bed+i*.22,.054,1.56,.175,wood);
       box(-51.617,b+2.13,bed,.11,.046,2.08,amber);
       box(-51.535,b+1.33,bed-f*.49,.26,.26,.31,iron);
       box(-51.38,b+1.32,bed-f*.49,.072,.145,.196,white);
     }
     // The room number is legible from both directions along the landing.
     box(-39.882,b+1.63,z+1.98,.06,.54,.83,darkTeal);
     for(let i=0;i<1+(z===-108?0:z===-99?1:2);i++)
       box(-39.842,b+1.64,z+1.81+.18*i,.026,.27,.068,cream);
     box(-38.04,b+3.23,z,1.32,.101,.31,iron);
     box(-38.04,b+3.17,z,1.15,.026,.19,white);
     box(-40.03,b+3,z,.2,.236,2.8,wood);
   }
   box(-36.21,b+3.43,-99,.26,.27,26.35,wood);
   box(-36.04,b+3.43,-99,.092,.098,26.35,amber);
   for(let i=0;i<12;i++)box(-47.6+i*.395,b+1.89,-85.85,.184,2.93,.164,wood);
 }
 for(let i=0;i<6;i++)box(-50.97+i*1.89,-.33,-99,.13,1.1,26.44,metal);
 for(const z of [-112,-86]){
   box(-44.1,-.33,z,15.7,.74,.29,iron);
   box(-44.1,.08,z,15.9,.115,.32,cream);
 }
 box(-47.48,-3.33,-85.78,7.46,2.08,.236,clay);
 label(-47.48,-3.34,-85.64,6.74,'宿舍楼    R1','RESIDENCE   /   01',0,'sand',1.75);
 box(-36.1,-1.37,-99,.24,1.2,5.14,iron);
 label(-35.959,-1.36,-99,4.82,'宿舍楼   2F','CREW QUARTERS',half,'sand',1.12);
 for(const z of [-112.9,-85.1])patch(-42,-8,z,4.3,2.17,shade);
 // Open lounge with canopy, direction markers and courtyard palms.
 for(let i=0;i<14;i++)box(-30.8+i*.59,-4.37,-101.28,.175,.2,1.98,wood);
 stepLight(-27,-4.53,-106,3.1);
 lamps.push([-26.8,-5.26,-106,0xffbf85,18]);
 box(-27.1,-3.91,-100.62,4.77,1.16,.125,clay);
 label(-27.1,-3.91,-100.53,4.65,'休息室   01','COMMON ROOM',0,'sand',1.094);
 sign(-26.86,-6.02,-109.87,3.26,1.39,screen);
 for(const z of [-109.4,-95.25,-84.4])G.bush(-54.17,-8,z,1.36);
 // White control tower, cantilevered observation windows and communications mast.
 part('hub');
 for(const [x,w] of [[-5.98,5.23],[6.69,6.01]]){
   box(x,-2.3,-105.75,w,1.55,.44,iron);
   box(x,-2.99,-105.51,w,.137,.046,orange);
   for(let j=0;j<8;j++)box(x+(j-3.5)*.59,-2.15,-105.48,.086,1.18,.19,metal);
 }
 for(const f of [-1,1]){
   for(const x of [3.37,8.59])box(x*f,-5,-105.76,.276,6.17,.51,iron);
   box(7.35*f,-5.57,-102.72,.51,4.8,.1,ivory);
   stepLight(f*4.69,-3.28,-104,2.75);
 }
 box(.31,-2.56,-102.29,9.76,2.05,.31,iron);
 label(.31,-2.56,-102.122,9.53,'中控   /   北门','CONTROL CENTER     •     NORTH',0,'gold',1.942);
 box(.47,-4.5,-116.76,14.52,5.83,.3,black);
 sign(.45,-4.72,-116.586,9.31,4.49,screen);
 for(const x of [-5.82,6.76])for(let j=0;j<18;j++){
   box(x,-6.49+j*.217,-116.581,2.07,.12,.1,j%3?steel:teal);
 }
 for(const x of [-6,0,6]){
   lamps.push([x,-3.04,-111,0xa3ddff,22]);
   stepLight(x,-1.67,-111,7.99,half);
   patch(x,-8,-111,6,8,pool);
 }
 box(0,1.66,-111,16.38,5.48,10.9,ivory);
 box(0,1.19,-105.21,17.07,3.46,1.1,blueGrey);
 box(0,3.233,-105.72,17.78,.47,3.71,iron);
 box(0,-.65,-105.56,17.46,.47,2.31,metal);
 for(let i=-6;i<=6;i++){
   const x=i*1.295;
   box(x,1.16,-104.61,1.222,2.77,.1,i%2?0x27455c:0x305167);
   box(x,1.16,-104.53,.063,3.45,.174,iron);
   box(x,2.25,-104.44,1.219,.061,.02,i%3?0x6790a6:blue);
 }
 for(let j=0;j<4;j++){
   box(0,3.72+j*.28,-105.52,17.1,.119,.56,j===0?orange:steel);
 }
 box(.18,5.46,-111.7,8.2,2.68,6.91,black);
 for(let i=-3;i<=3;i++)box(.18+i,5.58,-108.15,.81,1.47,.22,metal);
 box(.18,6.98,-111.7,8.86,.32,7.4,ivory);
 for(const x of [-6,5.6]){
   rod([x,4.29,-110],[x,9.97,-110],.083,metal);
   box(x,9.997,-110,.18,.22,.18,amber);
   for(const y of [6.45,8.13])box(x,y,-110,1.25,.09,.122,iron);
 }
 const target=new T.SphereGeometry(2.42,22,9,0,tau,0,1.13);
 mesh(target,mat(0xe4e8ea,{side:T.DoubleSide}),-.36,9.2,-111,0,.41,1.92);
 box(-.36,7.91,-111,.63,1.83,.61,metal);
 for(const x of [-.87,.87])beam([x,7.12,-111],[0,9.21,-111],.165,ivory);
 rod([-.28,9.21,-111],[-1.11,8.8,-108.06],.059,iron);
 box(-1.11,8.8,-108.06,.31,.32,.41,orange);
 // Yellow utility gantry above staff checkpoint 02.
 part('staff');
 box(45,-2.42,-90.83,20.26,.67,.27,iron);
 box(45,-2.94,-90.79,20.15,.164,.35,yellow);
 box(45.46,-2.78,-90.59,6.7,1.53,.29,teal);
 label(45.46,-2.78,-90.427,6.47,'二员   /   02','STAFF CHECKPOINT',0,'aqua',1.42);
 for(const x of [40.45,50.13]){
   for(const z of [-100.11,-96.77,-93.43]){
     stepLight(x,-3.18,z,3.6);lamps.push([x,-4.2,z,0xd9f8ff,6]);
   }
   for(let n=0;n<12;n++)box(x+(n-5.5)*.381,-7.982,-92.37,.214,.024,1.44,yellow);
 }
 for(const z of [-101.44,-92.01]){
   box(45.17,-3.27,z,18.97,.41,.84,metal);
   for(let j=0;j<10;j++)beam([35.8+j*1.86,-3.53,z+.49],[37.63+j*1.86,-3.08,z+.49],.095,iron);
 }
 for(let i=0;i<3;i++){
   const z=-95-i*1.82;
   rod([32.5,-1.34,z],[58.86,-1.34,z],.405,i===1?alum:yellow);
   for(const x of [33.6,37.2,43.2,49.2,55.2])rod([x,-1.34,z],[x+.17,-1.34,z],.463,iron);
 }
 box(50.44,-.77,-96.74,6.1,3.06,7.67,ivory);
 for(let i=0;i<6;i++)box(50.42+(i-2.5)*.93,-.42,-92.865,.79,1.41,.081,darkTeal);
 box(50.44,.91,-96.74,6.36,.36,8.21,iron);
 for(let i=0;i<2;i++){
   const y=-2.91+.72*i;
   rod([35.78,y,-116.11],[56.98,y,-116.11],.3,i?yellow:steel);
 }
 for(const x of [36.36,45,54.11]){
   box(x,-1.2,-118.94,6.78,9.3,4.36,alum);
   box(x,3.62,-118.94,7.32,.49,4.81,iron);
   box(x,1.02,-116.71,6.91,1.52,.32,darkTeal);
   for(let j=0;j<5;j++)box(x+(j-2)*1.28,1.02,-116.49,.07,1.64,.164,metal);
 }
 // Dry vegetation and utility markers guide players between hard cover.
 part('sand');
 for(const [x,z] of [[-20.94,-90.44],[-16.91,-108.92],[13.75,-100.5],[27.65,-88.1],[22.63,-109.1],
     [-13.66,-97.34],[-22,-103],[31.15,-101.74],[18.19,-86.91],[14.58,-114.2]]){
   const h=1.2+rand()*.77;
   cyl(x,-8+h*.49,z,.103,h,0x4b7952,7);
   for(const k of [-1,1]){
     const p=[x+k*.315,-8+h*(.44+.066*k),z+.036*k];
     rod([x,p[1]-.144,z],p,.078,0x557e48);
     rod(p,[p[0],p[1]+.398,p[2]],.079,0x557e48);
   }
   G.bush(x-.28,-8,z+.54,.65);
   patch(x,-8,z,1.52,1.42);
 }
 for(const [x,z,t,a] of [[-17.23,-81.83,'宿舍楼  →',pi],[28.72,-81.81,'←  二员',pi]]){
   label(x,-6.16,z,4.32,t,x<0?'RESIDENCE':'STAFF  02',a,'white');
 }
 // Backdrop service modules sit beyond the perimeter walls.
 for(const x of [-49,-30,-19,18,29]){
   const h=5+rand()*5.78;
   box(x,h*.5-8,-123.46,9.66,h,11.4,alum);
   box(x,h-8,-123.46,9.94,.44,11.62,iron);
   for(let i=0;i<4;i++)box(x,h-9.2-i*.24,-117.67,8.97,.13,.22,metal);
 }
 finishLabels();
 const bounds={
   span:[-61,61,-82,-59,-14,1],westLink:[-34,-26,-82,-59,-11,1],eastLink:[45,54,-82,-59,-11,1],
   dorm:[-56,-22,-118,-81,-10,6],hub:[-11,12,-119,-81,-9,14],staff:[33,61,-123,-81,-10,10],
   sand:[-58,58,-133,-81,-11,8]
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
