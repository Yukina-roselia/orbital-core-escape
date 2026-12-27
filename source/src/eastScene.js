'use strict';
// The orange route runs east from the green hall. Its north-facing window
// looks into the actual lower test hall, including its walkable stair.
function buildBlackGallery(K,plan){
 const {T,box,sign,rod,beam,stamp,tile,mat}=K,pi=Math.PI;
 const frame=0x142028,rail=0x34444b,edge=0x80939b,silver=0xb5c3c2,amber=0xe6aa35;
 const plaster=tile(0x767474,8,3),panel=0x384144,walnut=0x72452d;
 const light=new T.MeshBasicMaterial({color:0xffefd6}),cold=new T.MeshBasicMaterial({color:0xb9efff});
 const path=mat(0xca6925,{emissive:0x3d1703}),glass=mat(0x7693a2,{transparent:true,opacity:.12,depthWrite:false});
 const banner=(a,b)=>stamp((c,w,h)=>{
   c.fillStyle='#10212a';c.fillRect(0,0,w,h);c.fillStyle='#ffa12e';c.fillRect(0,0,18,h);
   c.fillStyle='#e7f7ff';c.font='bold 68px "Microsoft YaHei"';c.fillText(a,40,82);
   c.fillStyle='#78beb6';c.font='bold 31px Arial';c.fillText(b,43,132);
 },640,160);
 sign(27.806,3.64,10,2.49,.61,banner('黑室   /   03','DARK LAB    •    TEST BAY'),-pi/2);
 sign(28.194,3.64,10,2.49,.61,banner('总裁室   /   03','EXECUTIVE    •    WEST'),pi/2);
 K.layer('approach');
 // Direction signs on both faces make the open doorway legible from the lobby.
 box(23.9,.608,-6.7,.041,.86,4.77,0x258846);
 sign(23.86,1.83,-6.6,2.3,.575,banner('黑室    →','DARK LAB    /    03'),-pi/2);
 sign(19.386,3.63,-6.53,2.23,.56,banner('黑室    ↑','DARK LAB    /    EAST LINK'),-pi/2);
 sign(20.007,3.63,-6.53,2.23,.56,banner('总裁室','EXECUTIVE    /    03'),pi/2);
 K.layer('gallery');
 box(37,-.115,10,18,.23,4,tile(0x84898e,14,3));
 box(44,-.115,13.5,4,.23,3,tile(0x84898e,3,2));
 box(36.55,.009,10,17.1,.018,2.18,path);box(44.01,.009,13,2.18,.018,3.82,path);
 box(30.35,.01,8.46,2.18,.02,.9,path);
 for(const x of [29.23,31.47])box(x,.019,8.45,.043,.013,.9,amber);
 for(const dz of [8.2,8.56]){
   for(const d of [-1,1])box(30.35+d*.16,.026,dz,.406,.012,.067,light,-d*.65);
 }
 box(37,5.62,10,18,.24,4,rail);box(44,5.62,13.5,4,.24,3,rail);
 for(let i=0;i<6;i++){
   const x=29.5+i*3;
   box(x,5.3,10,2.73,.33,3.84,plaster);
   box(x,5.09,10,2.42,.077,2.27,frame);
   for(const f of [-1,1])box(x,5.03,10+f*.99,2.29,.033,.13,light);
   box(x-1.5,4.91,10,.24,1.18,4,frame);
   box(x-1.5,4.324,10,.33,.048,4,rail);
 }
 box(28,4.8,10,.263,1.4,4.02,rail);
 // Lower panel and glass curtain along the north side.
 box(28.5,1.8,8,1,12,.19,rail);
 box(30.35,5.47,8,2.7,4.66,.19,rail);
 // Solid return beneath the open stairs. The apron can be culled
 // completely when seen through the last few risers on the gallery.
 box(30.35,-2.159,8,2.76,4.071,.173,rail);
 box(30.35,-3.15,7.892,2.748,2.1,.061,0x185735);
 box(30.35,-1.113,7.89,2.686,.113,.073,frame);
 box(39.85,-.913,8,16.3,2.054,.19,rail);
 for(const [l,r] of [[31.7,34],[42,48]]){
   box((l+r)/2,-3.07,8,r-l,2.26,.19,rail);
   box((l+r)/2,-3.07,7.878,r-l,2.26,.06,0x185735);
 }
 box(39.85,5.97,8,16.3,3.66,.19,rail);
 box(46.95,2.1,8,2.1,4.05,.19,rail);

 for(const y of [-1.848,-.26,4.22,6.76])box(39.85,y,7.835,16.29,.18,.15,frame);
 for(let i=0;i<5;i++){
   const x=33.13+i*2.86;
   box(x,2.12,8,2.86,4.03,.046,glass);
   for(const f of [-1,1]){
     box(x+f*1.415,2.125,8,.094,4.25,.225,frame);
     box(x+f*1.416,2.125,8.118,.021,4.25,.012,edge);
   }
   for(const y of [.16,.87,4.08])box(x,y,8,2.86,.085,.174,rail);
 }
 const film=stamp((c,w,h)=>{
   c.strokeStyle='#f4ffe620';c.lineWidth=2.6;
   for(let i=-4;i<8;i++)for(let j=-1;j<8;j++){
     const x=i*168+(j%2)*84,y=j*84;
     c.beginPath();c.moveTo(x-83,y);c.lineTo(x,y-83);c.lineTo(x+83,y);
     c.lineTo(x+25,y);c.lineTo(x-8,y-33);c.stroke();
   }
 },512,512);
 for(let i=0;i<5;i++)sign(33.13+i*2.86,2.1,8.03,2.7,3.74,film);
 const {x,width,start,end,base,count}=plan.stair;
 for(const s of [-1,1]){
   const u=x+s*width/2;
   box(u,1.62,8,.149,3.24,.32,frame);
   box(u,1.77,8.18,.038,2.67,.022,cold);
   for(const h of [.52,1.04])rod([u,h+base,start],[u,h,end],.04,amber);
   for(let j=0;j<=8;j++)box(u,.5+base*(1-j/8),start+(end-start)*j/8,.075,1.14,.075,amber);
   beam([u,base-.103,start],[u,-.103,end],.24,rail);
   beam([u-.069*s,base-.078,start],[u-.069*s,-.078,end],.063,edge);
   for(const t of [.314,.654,.952]){
     const h=-base*t,z=start+(end-start)*t;
     box(u,base+h*.5,z,.135,h,.154,rail);
     box(u,base+.077,z,.28,.154,.36,panel);
     if(t>.6)beam([u,base+h-1.24,z],[u,base+h-.722,z-1.157],.124,frame);
   }
   for(let i=0;i<4;i++)box(u,base+.693+.273*i,5.8,.073,.241,3.727,panel);
   box(u,base+.32,5.8,.09,.604,3.727,rail);
   // Continue the under-stair skirting up to the first tall support.
   box(u,base+.71,3.37,.087,1.42,1.136,panel);
   for(let k=0;k<3;k++)box(u+s*.048,base+.394+k*.233,3.37,.017,.061,.81,rail);
   box(u,base+1.446,3.37,.092,.045,1.136,amber);
 }
 for(let i=0;i<count;i++){
   const d=(end-start)/count,y=base*(1-(i+1)/count),z=start+d*(i+.5);
   box(x,y-.118,z+d*.39,width,.177,.056,rail);
   box(x,y-.032,z,width,.064,d,edge);
   box(x,y-.011,z-d/2+.016,width+.007,.034,.046,i%6===0?amber:silver);
 }
 box(x,3.23,8,2.95,.18,.38,frame);
 sign(x,3.71,8.113,2.49,.62,banner('↓  实验大厅','02    /    SATELLITE TEST HALL'));
 sign(x,3.71,7.883,2.49,.62,banner('↑  观景廊','03    /    EXECUTIVE'),pi);
 // Dark observation panels and bronze kick panels.
 box(35,2.75,12,14,5.5,.22,plaster);
 for(const [u,w] of [[30.55,4.94],[34.66,3.16],[40.3,3.28]]){
   box(u,.54,11.852,w,.99,.084,walnut);
   box(u,1.97,11.82,w,1.87,.119,frame);
   box(u,1.97,11.75,w-.18,1.71,.039,panel);
   box(u,1.047,11.712,w,.05,.13,rail);
   for(let j=0;j<5;j++)box(u+(j/5-.5)*w,.54,11.804,.018,.92,.015,frame);
 }
 box(35,.09,11.802,14,.18,.23,frame);box(35,3.81,11.87,14,.41,.21,frame);
 box(35,.044,11.679,14,.026,.024,mat(0xb92312,{emissive:0x8e1608}));
 function lift(x,z,w){
   box(x,1.53,z,w,3.06,.17,frame);
   for(const f of [-1,1]){
     box(x+f*w*.23,1.39,z-.105,w*.456,2.78,.069,edge);
     box(x+f*w*.461,1.43,z-.131,.06,2.86,.16,silver);
   }
   box(x,2.89,z-.106,.38,.04,.032,light);
   sign(x,3.4,z-.108,2.18,.54,banner('设备专用','SERVICE LIFT   /   LOCKED'),pi);
 }
 lift(37.44,11.79,2.27);
 box(46,2.75,8.56,.21,5.5,1.12,walnut);box(46,2.75,13.26,.21,5.5,3.48,walnut);
 box(46,4.31,10.32,.21,2.38,2.4,walnut);box(42,2.75,13.5,.2,5.5,3,plaster);
 box(44,2.75,14.98,4,5.5,.224,plaster);lift(44,14.84,2.24);
 for(let j=0;j<14;j++)if(j<2||j>=7)box(45.88,2.73,8.25+j*.5,.042,5.46,.014,frame);
 const display=stamp((c,w,h)=>{
   c.fillStyle='#041524';c.fillRect(0,0,w,h);
   c.fillStyle='#1386ac';c.fillRect(0,0,w,44);c.fillRect(0,h-37,w,37);
   c.fillStyle='#d2f6ff';c.font='bold 27px monospace';c.fillText('H-03   /   SATELLITE   •   THERMAL VACUUM TEST',22,32);
   for(let j=0;j<3;j++)for(let k=0;k<5;k++){
     const x=10+j*345,y=64+k*82;
     if(j===1)continue;
     c.strokeStyle='#167cab';c.strokeRect(x,y,314,73);
     c.beginPath();for(let i=0;i<310;i++)c.lineTo(x+i,y+37+17*Math.sin(.05*i+k)+7*Math.cos(.45*i+j));
     c.strokeStyle=k%2?'#8cfcff':'#41a9ee';c.stroke();
   }
   c.translate(512,256);c.strokeStyle='#54b7ec';c.lineWidth=3;
   for(const r of [60,101,141]){c.beginPath();c.arc(0,0,r,0,2*pi);c.stroke()}
   for(let j=0;j<12;j++){c.fillRect(0,149,3,19);c.rotate(pi/6)}
   c.font='bold 44px monospace';c.fillText('TVAC',-53,14);
 },1024,512);
 box(45.771,2.12,13.25,.17,1.67,3.08,frame);
 sign(45.669,2.12,13.25,2.93,1.5,display,-pi/2);
 sign(45.862,3.51,10.32,2.32,.57,banner('黑室东梯  ↓','01   /   SOUTH ENTRANCE'),-pi/2);
 const kiosk=stamp((c,w,h)=>{
   const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#49cfd8');g.addColorStop(.49,'#fcffde');g.addColorStop(.5,'#ffc030');g.addColorStop(1,'#ff921a');
   c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='bold italic 58px Arial';c.fillText('SOL',22,139);
   c.fillRect(26,166,100,4);
 },192,384);
 box(33.84,1.17,11.49,1.46,2.34,.94,frame);
 sign(33.71,1.35,11,1.07,1.87,kiosk,pi);box(34.36,1.5,11,.17,.28,.04,cold);
 for(const [cx,cz,w,d,h,n] of [[37.8,8.79,1.45,1.36,1.99,2],[42.54,14.19,.99,1.18,1.12,1]]){
   for(let j=0;j<n;j++){
     let v=(j+.5)*h/n;
     box(cx,v,cz,w-.05,h/n-.08,d-.05,0x26323a);
     for(const f of [-1,1]){
       box(cx,v+f*(h/n-.08)/2,cz,w,.08,d,frame);
       for(const k of [-1,1])box(cx+f*(w-.07)/2,v,cz+k*(d-.07)/2,.076,h/n,.078,rail);
       box(cx+f*w/2,v,cz,.024,.147,.44,frame);
       box(cx+f*w/2,v+.03,cz,.026,.024,.22,edge);
     }
   }
 }
}

function createEastLink(T,renderer,plan){
 const scene=new T.Scene(),K=campusBuilder(T,scene);
 K.layer('approach');buildEastGallery(K);
 K.layer('gallery');buildBlackGallery(K,plan);
 K.layer('hall');buildBlackHall(K,plan.machine);
 K.flush();
 const sun=new T.DirectionalLight(0xfff4de,.84);
 sun.position.set(4,8,5);
 scene.add(sun,new T.HemisphereLight(0xd9effe,0x9fadb7,.85));
 for(const [x,y,z,c,intensity,r] of [
   [21,.28,-5.33,0x5dff82,2.35,2.35],[22.91,1.87,3.43,0xffbd71,9,5],
   [26,3,8,0xfff2d8,13,8],[44,3.07,10,0xffbc76,14,7],
   [36.5,3.75,-.8,0xffefd9,58,15],[34,.29,-9.55,0x72caff,32,11],
   [43.4,.155,2.96,0xfeedbf,18,10],[30.4,2.33,6,0xfbe1c1,19,8],[40.16,2.665,-4.807,0xcfffff,27,10],[36.97,-2.96,-.263,0xffb961,5.72,3.55]]){
   const p=new T.PointLight(c,intensity,r,1.65);p.position.set(x,y,z);scene.add(p);
 }
 // The reveal and the solid returns on both sides belong to the office.
 const door=new T.Box3(new T.Vector3(19.25,-.3,-9.32),new T.Vector3(20.24,4.54,-3.77));
 const courtyard=new T.Box3(new T.Vector3(19.65,-.3,-4.45),new T.Vector3(20.35,4.5,14.45));
 const galleryDoor=new T.Box3(new T.Vector3(27.55,-.3,8.15),new T.Vector3(28.45,4.1,11.85));
 // When viewing from the executive corridor, the jambs at x=19.7
 // hide most of the long side hall. Cull only complete batches whose
 // bounds miss the whole opening, leaving extra space at both edges.
 const behindDoor=K.groups.approach.children.filter(m=>m.geometry.boundingBox.min.x>19.9);
 const windows=new T.Box3(new T.Vector3(28.5,-4.6,7.62),new T.Vector3(46.5,4.5,8.38));
 function render(camera,p,frustum,throughApron=false,fromCourt=false){
   if(!fromCourt&&!throughApron&&p.x<19.34&&(p.x< -23||!frustum.intersectsBox(door)))return;
   const threshold=frustum.intersectsBox(galleryDoor);
   K.groups.approach.visible=fromCourt||!throughApron&&(p.x<28||threshold);
   // The lower hall's south wall and main staircase belong to the gallery.
   K.groups.gallery.visible=throughApron||p.x>=28||p.x>19.3&&p.z> -5&&threshold;
   K.groups.hall.visible=K.groups.gallery.visible&&(p.z<8||p.x>=46||frustum.intersectsBox(windows));
   K.cull(frustum,camera.position);
   if(behindDoor.length&&K.groups.approach.visible){
     const test=!fromCourt&&p.x<18.8&&p.z>=-9&&p.z<=-4;
     const a=(-8.07-p.z)/(19.7-p.x),b=(-5.01-p.z)/(19.7-p.x);
     for(const m of behindDoor){
       const {min,max}=m.geometry.boundingBox;
       m.visible=m.visible&&(!test||max.z>=p.z+a*((a<0?max.x:min.x)-p.x)&&min.z<=p.z+b*((b>0?max.x:min.x)-p.x));
     }
   }
   renderer.render(scene,camera);
 }
 return {scene,render,door,courtyard};
}
