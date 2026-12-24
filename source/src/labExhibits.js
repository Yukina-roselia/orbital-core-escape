'use strict';
// Fixed exhibition model. Local Y=0 is the illuminated plinth surface.
function buildLabExhibits(K){
 const {T,box,rod,mesh,sign,stamp}=K;
 const X=-44.68,Y=3.73,Z=-38.1,pi=Math.PI;
 const ivory=0xd7d9d8,ash=0x9da9b4,seam=0x626f80,steel=0x344252,coal=0x152334,blue=0x15428b,amber=0xb56a1e;
 const lit=new T.MeshBasicMaterial({color:0xfffaf2});
 const b=(x,y,z,w,h,d,m,ry=0,rz=0,rx=0)=>box(X+x,Y+y,Z+z,w,h,d,m,ry,rz,rx);
 const v=(x,y,z)=>[X+x,Y+y,Z+z];
 const ell=(x,y,z,w,h,d,c,rz=0,rx=0,n=10)=>{
   mesh(new T.SphereGeometry(1,n,Math.round(n*.65)).scale(w,h,d),c,X+x,Y+y,Z+z,0,rz,rx);
 };
 const ring=(x,y,z,rad,h,c,ratio=1)=>{
   mesh(new T.CylinderGeometry(rad,rad,h,14).scale(1,1,ratio),c,X+x,Y+y,Z+z);
 };
 const shadow=stamp(c=>{
   const g=c.createRadialGradient(64,64,3,64,64,64);
   g.addColorStop(0,'#050b14fa');g.addColorStop(.44,'#0d1721aa');g.addColorStop(1,'#1b232d00');
   c.fillStyle=g;c.fillRect(0,0,128,128);
 },128,128);
 const shade=(x,y,z,w,d)=>mesh(new T.PlaneGeometry(w,d),shadow,X+x,Y+y,Z+z,0,0,-pi/2);
 shade(0,-.922,0,3.68,3.61);
 b(0,-.862,0,2.08,.136,2.04,coal);
 b(0,-.805,0,2.032,.067,2.013,steel);
 b(0,-.44,0,2,.71,1.96,0x84919e);
 b(0,-.098,0,2.024,.046,1.99,steel);
 b(0,-.059,0,2.045,.036,2.01,ash);
 b(0,-.023,0,2,.046,1.96,lit);
 for(const s of [-1,1]){
   b(s*.941,-.437,0,.026,.684,1.964,seam);
   b(0,-.437,s*.921,2.004,.684,.026,seam);
   b(s*.986,-.433,0,.037,.674,.081,blue);
 }
 const plate=stamp(c=>{
   c.fillStyle='#1b344b';c.fillRect(0,0,512,96);
   c.fillStyle='#a9daef';c.font='bold 51px Arial';c.fillText('02',15,67);
   c.fillRect(95,16,2,64);c.font='bold 31px Arial';c.fillText('EVA   /   H2',118,44);
   c.font='17px Arial';c.fillText('EXTRAVEHICULAR MOBILITY UNIT',118,73);
   c.fillStyle='#e6b352';c.fillRect(469,18,21,16);
 },512,96);
 sign(X,Y-.226,Z-.985,.849,.16,plate,pi);
 shade(0,.002,.03,1.56,1.2);
 // Offset, slightly irregular elliptical cross-sections define the cloth
 // silhouette and the raised stitching above each compressed joint.
 const textile=K.mat(0xffffff,{vertexColors:true,emissive:0x161821});
 function suit(rows,color,side=1,n=12){
   const shape=new T.BufferGeometry(),p=[],colors=[],indices=[],tint=new T.Color(color);
   for(let j=0;j<rows.length;j++){
     const [y,rx,rz,x=0,z=0,fold=0,light=1]=rows[j];
     for(let k=0;k<n;k++){
       const a=k*pi*2/n,lobe=Math.sin(3*a+y*19)*.45+Math.cos(2*a-y*12)*.55;
       const dy=lobe*fold,r=1+dy*1.43;
       p.push(x*side+Math.sin(a)*r*rx,y+dy,z+Math.cos(a)*r*rz);
       const tone=light*(1+fold*7*lobe+.12*Math.cos(2*a));
       colors.push(tint.r*tone,tint.g*tone,tint.b*tone);
       if(j){
         const i=(j-1)*n+k,q=(j-1)*n+(k+1)%n;
         indices.push(i,q,i+n,q,q+n,i+n);
       }
     }
   }
   const last=(rows.length-1)*n;
   for(let i=1;i<n-1;i++)indices.push(0,i+1,i,last,last+i,last+i+1);
   shape.setAttribute('position',new T.Float32BufferAttribute(p,3));
   shape.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   shape.setIndex(indices);shape.computeVertexNormals();
   mesh(shape,textile,X,Y,Z);
 }
 // Backpack, padded harness and pressure suit.
 b(0,1.436,.233,.595,.793,.26,steel);
 b(0,1.434,.278,.574,.748,.229,ash);
 b(0,1.545,.395,.53,.409,.035,ivory);
 b(0,1.207,.397,.526,.211,.042,seam);
 for(let j=0;j<5;j++)b(0,1.141+j*.031,.42,.435,.013,.015,coal);
 b(0,1.798,.38,.512,.044,.04,blue);
 suit([[.923,.133,.128],[.962,.205,.173],[1.06,.244,.191],[1.12,.218,.177,0,0,.013],[1.15,.232,.179],[1.21,.225,.179,0,0,.011],[1.267,.237,.19],[1.44,.273,.207],[1.585,.298,.208],[1.664,.25,.18],[1.715,.159,.145]],ivory,1,18);
 ring(0,1.16,0,.239,.055,steel,.814);
 ring(0,1.199,0,.236,.018,ash,.817);
 b(0,1.16,-.201,.126,.079,.024,seam);
 b(0,1.162,-.219,.083,.038,.018,ash);
 b(0,1.471,-.19,.346,.231,.092,steel);
 b(0,1.47,-.24,.322,.197,.027,ash);
 b(0,1.484,-.261,.288,.133,.02,ivory);
 b(0,1.504,-.273,.231,.033,.013,coal);
 for(let j=0;j<4;j++)b((j-1.5)*.059,1.448,-.276,.041,.022,.012,[blue,seam,steel,amber][j]);
 ring(0,1.696,0,.227,.067,steel,.986);
 ring(0,1.737,0,.226,.034,ash);
 ring(0,1.765,0,.212,.029,coal);
 // A static reflection map wrapped by the view normal gives the visor
 // moving highlights when the player walks around the exhibit.
 const gold=stamp((c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);
   ['#170e09','#8c4921','#fac375','#954914','#482109','#130f0d','#50321d','#1b130e','#c67e30','#f6da8a'].forEach((s,i)=>g.addColorStop(i/9,s));
   c.fillStyle=g;c.fillRect(0,0,w,h);
   c.fillStyle='#211710b0';c.fillRect(72,85,24,102);c.fillRect(153,76,75,99);
   c.fillStyle='#130c0988';c.fillRect(110,96,42,74);
   for(let i=0;i<3;i++){
     c.fillStyle='#ffbc4d';c.fillRect(35+11*i,104,7,53);
     c.fillStyle='#fff1b3';c.fillRect(35+11*i,104,2,44);
     c.fillStyle='#eba557';c.fillRect(181+i*9,128,5,19);
   }
   c.strokeStyle='#fff5bd';c.lineWidth=4;c.beginPath();c.moveTo(53,95);c.lineTo(94,72);c.lineTo(153,72);c.stroke();
   c.fillStyle='#ffe5ad';c.fillRect(201,89,15,6);c.fillRect(87,152,9,2);
 },256,256).map;
 const visor=new T.MeshMatcapMaterial({matcap:gold});
 ell(0,1.943,.003,.229,.232,.221,ivory,0,0,20);
 ell(0,1.939,-.082,.227,.204,.188,steel,0,0,18);
 ell(0,1.935,-.106,.213,.188,.18,coal,0,0,18);
 ell(0,1.935,-.118,.205,.178,.175,visor,0,0,24);
 for(const s of [-1,1]){
   // Articulated arms, cuff locks and individually curled fingers.
   ell(s*.306,1.603,0,.133,.136,.168,steel,-s*.24);
   suit([[1.305,.089,.102,.426,-.026],[1.351,.105,.114,.42,-.018,.014],[1.41,.112,.125,.405,0,.01,.81],[1.455,.121,.13,.393],[1.53,.134,.136,.379],[1.604,.103,.126,.342]],0x8795a4,s);
   ring(s*.398,1.454,0,.126,.068,blue,1.071);
   ring(s*.402,1.41,0,.124,.017,ash);
   ring(s*.425,1.298,-.025,.108,.093,coal);
   for(let j=0;j<3;j++)ring(s*.425,1.263+j*.035,-.025,.11,.014,seam);
   suit([[1.065,.076,.08,.428,-.113],[1.115,.094,.097,.432,-.092,.012],[1.156,.09,.093,.436,-.078,.013,.75],[1.203,.104,.109,.436,-.063,.014],[1.261,.099,.102,.427,-.03]],ivory,s);
   ring(s*.428,1.064,-.111,.094,.078,steel);
   ring(s*.428,1.084,-.111,.096,.018,ash);
   ell(s*.425,.978,-.137,.077,.09,.088,seam,s*-.08,.1);
   ell(s*.377,.964,-.189,.038,.071,.039,steel,-s*.24,-.31,8);
   for(let j=0;j<4;j++)ell(s*.435,.911+Math.abs(j-1)*.008,-.193+.037*j,.038,.063,.026,coal,-s*.29,.07,7);
   // Pleated leggings, knee seals and boots with dark tread.
   suit([[.6,.112,.115,.181],[.668,.129,.136,.173,.003,.016],[.727,.117,.128,.168,.012,.017,.8],[.773,.141,.14,.163,.014,.012],[.825,.133,.143,.154,.014,.014,.87],[.895,.145,.156,.143,.013,.018],[.99,.146,.156,.125],[1.07,.126,.137,.111]],ivory,s);
   ring(s*.186,.564,0,.113,.127,steel,1.09);
   ell(s*.186,.551,-.095,.108,.109,.061,ash);
   ell(s*.186,.55,-.119,.091,.089,.043,0x65788c);
   suit([[.17,.094,.108,.211],[.238,.115,.113,.207,.006,.009],[.29,.111,.116,.207,.005,.015,.78],[.321,.118,.122,.204,0,.014],[.359,.113,.116,.204,0,.016,.85],[.424,.126,.13,.199,0,.012],[.468,.11,.107,.193,0,.013,.79],[.512,.121,.119,.187]],ivory,s);
   ring(s*.205,.236,0,.117,.051,seam);
   ring(s*.207,.198,0,.116,.032,steel);
   b(s*.218,.037,-.052,.232,.071,.36,coal,s*.086);
   for(let j=0;j<5;j++)b(s*.218,.016,-.201+j*.071,.244,.032,.036,seam,s*.086);
   ell(s*.216,.122,-.048,.123,.118,.17,ash);
   ell(s*.224,.099,-.151,.118,.073,.116,0xb2bec6);
   shade(s*.219,.004,-.061,.58,.79);
   // Helmet comms, oxygen bottles, ribbed quick connects and twin hoses.
   rod(v(.201*s,1.923,0),v(.237*s,1.923,0),.075,steel);
   rod(v(.234*s,1.923,0),v(.247*s,1.923,0),.059,ash);
   ring(s*.292,1.53,.235,.067,.604,ivory);
   for(const y of [1.257,1.732,1.829])ring(s*.292,y,.235,.071,.036,seam);
   ell(s*.292,1.84,.235,.067,.057,.067,ash);
   b(s*.21,1.523,-.138,.053,.361,.048,seam,0,-s*.278,.09);
   const hose=new T.CatmullRomCurve3([[.295,1.251,.231],[.32,1.073,.042],[.305,1.093,-.165],[.241,1.212,-.219],[.16,1.273,-.233]].map(([x,y,z])=>new T.Vector3(s*x,y,z)));
   mesh(new T.TubeGeometry(hose,16,.032,7,false),steel,X,Y,Z);
   for(let i=2;i<16;i+=2){
     const p=hose.getPointAt(i/16),d=hose.getTangentAt(i/16).multiplyScalar(.008);
     rod(v(p.x-d.x,p.y-d.y,p.z-d.z),v(p.x+d.x,p.y+d.y,p.z+d.z),.034,seam);
   }
   for(const [z,r,m] of [[-.181,.059,steel],[-.213,.046,ash],[-.235,.039,s>0?blue:amber]]){
     rod(v(.157*s,1.278,z+.034),v(.157*s,1.278,z),r,m);
   }
 }

 // Layered wall relief. A single atlas supplies the indirect wash, cuts
 // and lettering behind the three-dimensional brushed fins.
 const cx=-41.95,cy=5.65;
 const panels=[
   [[-.91,-.05],[-.31,.53],[-.31,-.476],[-.374,-.544]],
   [[-.202,1.055],[.162,.734],[.162,.051],[-.202,-.32]],
   [[.268,.534],[.9,-.05],[.268,-.667]],
   [[-.195,-.479],[.16,-.118],[.16,-.768],[-.016,-1.058],[-.195,-.835]],
 ];
 const mural=stamp((c,w,h)=>{
   c.scale(w/10.53,h/3.91);
   c.translate(5.83,1.45);
   const halo=c.createRadialGradient(0,-.91,.01,0,-.72,2.55);
   halo.addColorStop(0,'#9cdeffb0');halo.addColorStop(.32,'#42bdf07a');halo.addColorStop(.7,'#1288da28');halo.addColorStop(1,'#07559300');
   c.fillStyle=halo;c.fillRect(-3,-1.44,6,3.9);
   c.fillStyle='#010e224d';
   for(const x of [-4.15,-2.9,-1.04,1.04,2.89])c.fillRect(x,-1.44,.017,3.9);
   c.save();c.scale(1,-1);c.shadowColor='#010716de';c.shadowBlur=14;c.shadowOffsetX=9;c.shadowOffsetY=15;
   c.fillStyle='#11293e';
   for(const face of panels){
     c.beginPath();for(const [x,y] of face)c.lineTo(x,y);c.closePath();c.fill();
   }
   c.restore();
   c.save();c.scale(.005,.005);
   c.font='bold 64px Arial';c.textAlign='center';
   const g=c.createLinearGradient(0,235,0,320);
   g.addColorStop(0,'#9bcee2');g.addColorStop(.52,'#76a9bd');g.addColorStop(1,'#47778d');
   c.fillStyle=g;c.shadowColor='#051321ed';c.shadowBlur=4;c.shadowOffsetY=6;c.shadowOffsetX=3;
   [...'BUOYANCY LAB'].forEach((ch,i)=>c.fillText(ch,(i-5.5)*64,302));
   c.restore();
   for(const s of [-1,1]){
     c.save();c.scale(s,1);
     c.fillStyle='#f3fbff';c.shadowColor='#9ad7ff99';c.shadowBlur=5;
     for(const [x,y,l] of [[2.12,-.63,.41],[2.95,-.2,.57],[3.53,1.56,.89],[2.56,.49,.71],[4.14,.42,.46]]){
       c.beginPath();c.moveTo(x,y);c.lineTo(x+l,y+l);c.lineTo(x+l,y+l+.39);c.lineTo(x,y+.39);c.closePath();c.fill();
     }
     for(const [x,y,l] of [[2.74,.61,.31],[4.1,-.56,.37],[3.36,1.8,.35]]){
       c.beginPath();c.moveTo(x,y);c.lineTo(x+l,y);c.lineTo(x+l,y-l);c.closePath();c.fill();
     }
     c.restore();
   }
 },2048,760);
 sign(-41.385,5.145,-31.017,10.53,3.91,mural,pi);
 const alloy=new T.MeshBasicMaterial({vertexColors:true});
 for(const face of panels){
   const cut=new T.Shape(face.map(([x,y])=>new T.Vector2(x,y)));
   const model=new T.ExtrudeGeometry(cut,{depth:.074,bevelSegments:1,bevelThickness:.015,bevelSize:.009});
   const p=model.getAttribute('position'),colors=[];
   for(let i=0;i<p.count;i++){
     const t=T.MathUtils.clamp(.51+p.getY(i)*.42-p.getX(i)*.17,0,1);
     const tint=new T.Color(0x23475c).lerp(new T.Color(0xb9efff),t*t);
     if(p.getZ(i)<.075)tint.multiplyScalar(.26);
     colors.push(tint.r,tint.g,tint.b);
   }
   model.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   mesh(model,alloy,cx,cy,-31.04,pi);
 }
 const strip=stamp((c,w,h)=>{
   c.fillStyle='#baf3ff';c.shadowColor='#66d0ff';c.shadowBlur=7;
   for(let y=8;y<h;y+=26)c.fillRect(w/2-4,y,8,11);
 },32,1024);
 for(const x of [-46.42,-45.57,-44.73,-37.88,-37.14,-36.43]){
   box(x,5.145,-31.073,.218,3.89,.124,0x12283c);
   box(x,5.145,-31.148,.077,3.87,.048,steel);
   sign(x,5.07,-31.177,.111,3.12,strip,pi);
 }
 box(cx,7.028,-31.119,1.65,.089,.228,steel);
 box(cx,6.979,-31.198,1.52,.017,.059,lit);
}
