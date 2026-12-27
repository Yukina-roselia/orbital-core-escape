'use strict';
// The concrete and room textures share the same LCG. Keep its state local
// through the pixel loop and return it so later props retain their positions.
function surfaceGrain(ctx,w,h,strength,seed){
  const image=ctx.getImageData(0,0,w,h),data=image.data;
  const scale=strength/4294967296,mid=strength*.5;
  for(let i=0;i<data.length;i+=4){
    seed=Math.imul(seed,1664525)+1013904223|0;
    const s=(seed>>>0)*scale-mid;
    data[i]+=s;data[i+1]+=s;data[i+2]+=s;
  }
  ctx.putImageData(image,0,0);
  return seed>>>0;
}
function buildStation(scene,L){
  const job=stationSections(scene,L);
  let step=job.next();
  while(!step.done)step=job.next();
  return step.value;
}
function* stationSections(scene,L,mobile=false){
  const T=THREE,PI=Math.PI,sin=Math.sin,cos=Math.cos;
  let seed=109172;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const {zones,zoneAt}=L, tau=PI*2;
  const light=new T.HemisphereLight(0xe4f3ff,0x939494,1.86);
  scene.add(light);
  const sun=new T.DirectionalLight(0xffdec0,2.14);sun.position.set(-3,10,8);scene.add(sun);
  scene.background=new T.Color(0xf5f4ee);scene.fog=new T.FogExp2(0x9ba7ae,.007);
  function paint(w,h,fn){
    const cvs=document.createElement('canvas');cvs.width=w;cvs.height=h;
    fn(cvs.getContext('2d',{willReadFrequently:true}),w,h);
    const tex=new T.CanvasTexture(cvs);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=mobile?2:4;
    return tex;
  }
  function grit(c,w,h,n){seed=surfaceGrain(c,w,h,n,seed)}
  const steel=paint(256,256,(c,w,h)=>{
    let g=c.createLinearGradient(0,0,0,h);
    for(const [p,col] of [[0,'#acacac'],[.07,'#ededed'],[.36,'#fafafa'],[.9,'#dadada'],[1,'#888888']])g.addColorStop(p,col);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let k=0;k<300;k++){
      c.fillStyle='rgba(0,0,0,'+(rand()*.063)+')';c.fillRect(rand()*w,rand()*h,1+rand()*21,1);
    }
    grit(c,w,h,19);
  });
  const white=new T.MeshBasicMaterial({vertexColors:true});
  const metal=new T.MeshBasicMaterial({vertexColors:true,map:steel});
  const bloom=paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    for(const [x,v] of [[0,1],[.1,.69],[.3,.28],[.55,.11],[1,0]])g.addColorStop(x,'rgba(255,255,255,'+v+')');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  // Batch architecture by room and material. Bake skylight, edge occlusion and key light into vertex colors.
  const batches=new Map(),geom=new T.BoxGeometry(),planeGeom=new T.PlaneGeometry(),tube=new T.CylinderGeometry(1,1,1,mobile?18:40),pool=new Map();
  const mat4=new T.Matrix4(),v=new T.Vector3(),n=new T.Vector3(),q=new T.Quaternion(),euler=new T.Euler(),pos=new T.Vector3(),size=new T.Vector3(),col=new T.Color();
  const base='#28343d',rail='#54626a',trim='#131c24',frost='#cfdae0',orange='#ef7129',led='#fff4d7',blue='#98f1ff';
  const cuts=new Map();
  const lamps=[
    [-8.4,3.9,-13.56,3.6,.93,.52],[8.12,4,-13.57,3.82,1,.6],
    [0,3.65,-13.35,3.01,1.61,.18],[-1.55,3.65,-8.6,3.42,.76,-.45],
    [-9.74,3.37,-5.64,3.15,.39,-.85],[9.88,3.37,-6.1,3.14,.38,-.9],
    [0,4.24,-2.28,4.06,1.53,.69],[6.15,3.8,-2.35,3.05,.89,.91],[-6.15,3.8,-2.35,3,.9,.87],
    [-15.51,3.42,-6.43,4.25,1.08,.18],[14.62,3.62,-6.55,2.7,.45,-.89],
    [1.6,4.44,1.75,3.3,1.23,.57],[-5.54,4,3.11,3.14,1.39,.81],
    [-8.75,4.51,8.29,3.65,1.93,-.72],[-9.38,4.1,2.13,3.39,1.19,.6],
    [-.46,5.66,8.96,3.1,1.05,.22],[9.42,5.07,3.33,3.61,.74,.74],
    [-4.61,5.24,11.9,3.14,.73,.73],[4.75,4.51,11.08,4.15,.66,-.31]
  ];
  // A conservative x/z light list avoids testing every bulb at each
  // vertex of a handle or a leaf. Mesh vertices in local units can span
  // more than the scale, so restrict the shortcut to unit primitives.
  const lampCache=new Map();
  function localLights(x,z){
    const u=Math.floor(x*.5),v=Math.floor(z*.5),id=u*256+v;
    if(!lampCache.has(id))lampCache.set(id,lamps.filter(l=>
      (l[0]-u*2-1)**2+(l[2]-v*2-1)**2<=(l[3]*1.3+3.5)**2));
    return lampCache.get(id);
  }
  function instance(g,x,y,z,w,h,d,color,ry=0,rz=0,rx=0,m=metal,lit=true){
    const lights=lit&&(g===geom||g===planeGeom||g===tube)&&w*w+h*h+d*d<=4?localLights(x,z):lamps;
    if(g===geom&&lit&&Math.max(w,h,d)>1.8){
      const span=(Math.min(w,h,d)<.055?1.48:1.04)*(mobile?1.38:1);
      const grid=[w,h,d].map(k=>Math.max(1,Math.ceil(k/span))),key=grid.join('_');
      if(!cuts.has(key))cuts.set(key,new T.BoxGeometry(1,1,1,...grid));
      g=cuts.get(key);
    }
    const entry=x< -11.85&&z> -9.6&&z< -3.45;
    // Keep the large seating and foliage meshes in separate halves of
    // each room. Plant vertices are already in world space.
    const foliage=!lit&&g.type==='BufferGeometry'&&m.alphaTest>0;
    const px=foliage?g.attributes.position.getX(0):x,pz=foliage?g.attributes.position.getZ(0):z;
    const split=m===metal||m.isMeshPhongMaterial||foliage;
    const cell=entry?'entry':split?
      (m===metal&&Math.abs(pz-.22)<.66?'partition':(pz<.22?'n':'s')+(px<0?'w':'e')):zoneAt(x,z);
    const chunk=cell+'_'+m.id;
    if(!batches.has(chunk))batches.set(chunk,{p:[],n:[],c:[],uv:[],idx:[],m,entry});
    const out=batches.get(chunk);
    const {position:P,normal:N,uv:U}=g.attributes;
    q.setFromEuler(euler.set(rx,ry,rz,'YXZ'));
    mat4.compose(pos.set(x,y,z),q,size.set(w,h,d));
    col.set(color);
    let off=out.p.length/3;
    for(let i=0;i<P.count;i++){
      v.fromBufferAttribute(P,i).applyMatrix4(mat4);n.fromBufferAttribute(N,i).applyQuaternion(q);
      out.p.push(v.x,v.y,v.z);
      if(!m.isMeshBasicMaterial||m.envMap)out.n.push(n.x,n.y,n.z);
      if(m.map)out.uv.push(U.getX(i),U.getY(i));
      if(lit){
        const localY=v.y-L.floorY(v.x,v.z);
        const baseLight=(.435+.084*n.x+.28*n.y+.032*n.z)*(v.z<0?.84:.62);
        const contact=.49+.51*Math.min(1,Math.max(0,localY*1.41));
        let R=baseLight*.86,G=baseLight*.93,B=baseLight*1.08;
        for(const light of lights){
          const X=light[0]-v.x,Y=light[1]-v.y,Z=light[2]-v.z,rad=light[3];
          const factor=1-(X*X+Z*Z+.22*Y*Y)/(rad*rad*1.68);
          if(factor<=0)continue;
          const dot=Math.max(0,(X*n.x+Y*n.y+Z*n.z)/Math.sqrt(.1+X*X+Y*Y+Z*Z));
          const k=light[4]*factor*factor*(.27+.78*dot);
          R+=k*(1+.38*light[5]);G+=k;B+=k*(1-.48*light[5]);
        }
        if(v.z>3&&v.x> -6.74){
          const k=Math.min(1,(v.z-3)/12)*(.35+Math.max(0,n.z*.92+n.y*.57));
          R+=k*1.17;G+=k*1.15;B+=k*1.06;
        }
        out.c.push(col.r*R*contact,col.g*G*contact,col.b*B*contact);
      }else out.c.push(col.r,col.g,col.b);
    }
    for(let i of g.index.array)out.idx.push(i+off);
  }
  function box(x,y,z,w,h,d,c,ry=0,rz=0,rx=0){instance(geom,x,y,z,w,h,d,c,ry,rz,rx)}
  function neon(x,y,z,w,h,d,c,ry=0,rz=0,rx=0){instance(geom,x,y,z,w,h,d,c,ry,rz,rx,white,false)}
  function cyl(x,y,z,r,h,c,glow=false){instance(tube,x,y,z,r,h,r,c,0,0,0,glow?white:metal,!glow)}
  function face(x,y,z,w,h,m,ry=0,rx=0,c='#ffffff',lit=false){instance(planeGeom,x,y,z,w,h,1,c,ry,0,rx,m,lit)}
  function texMat(tex,opt={}){return new T.MeshBasicMaterial({map:tex,vertexColors:true,...opt})}
  const shine=texMat(bloom,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.39});
  const halo=(x,y,z,w,h,c,ang=0,rx=0)=>face(x,y,z,w,h,shine,ang,rx,c);
  function label(key,draw,w=768,h=192){
    if(!pool.has(key))pool.set(key,texMat(paint(w,h,draw)));
    return pool.get(key);
  }
  const wood=texMat(paint(512,512,(c,w,h)=>{
    c.fillStyle='#efe7db';c.fillRect(0,0,w,h);
    for(let j=0;j<670;j++){
      let x=rand()*w,y=rand()*h;c.strokeStyle='rgba(65,28,18,'+rand()*.21+')';c.lineWidth=.7+rand()*2;
      c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x-6*rand(),y*.4,x+13*rand(),y,x+rand()*4,h);c.stroke();
    }
    grit(c,w,h,15);
  }));
  const stone=texMat(paint(512,512,(c,w,h)=>{
    c.fillStyle='#e0e1dc';c.fillRect(0,0,w,h);
    for(let i=0;i<40;i++){
      let y=rand()*980-540;
      c.lineWidth=rand()*2;c.strokeStyle=i%2?'rgba(255,255,255,.29)':'rgba(55,60,65,.078)';
      c.beginPath();for(let k=0;k<=512;k+=8){y+=rand()*13-2.3;c.lineTo(k,y)}c.stroke();
    }
    grit(c,w,h,28);
  }));
  function slab(x,y,z,w,h,d,color,mat=wood,angle=0){instance(geom,x,y,z,w,h,d,color,angle,0,0,mat)}
  const gold='#d8a549',edgeGold='#af8236',warm='#ffe5b4',char='#171c21',slate='#3c4249',woodHue='#624733',off='#dae1e1';
  const shallow=texMat(paint(512,512,(c,w,h)=>{
    c.fillStyle='#e9e9ee';c.fillRect(0,0,w,h);
    for(let i=0;i<900;i++){
      let x=rand()*w,y=rand()*h;
      c.fillStyle='rgba(0,0,0,'+rand()*.038+')';c.fillRect(x,y,1+rand()*15,rand()*5);
    }
    for(let i=0;i<36;i++){
      let x=rand()*w,y=rand()*h;
      for(let k=0;k<16;k++){
        c.fillStyle=rand()>.47?'#65493511':'#ffdc9a16';
        c.fillRect(x,y,rand()*6,rand()*4);x+=rand()*9-4;y+=rand()*9-3.2;
      }
    }
    grit(c,w,h,26);
  }));
  const K={T,mobile,PI,rand,box,slab,neon,cyl,face,instance,label,texMat,paint,grit,halo,white,metal,wood,stone,scene,statue:L.props.find(b=>b.kind==='statue')};
  function floor(x,z,y,w,d,style){
    const px=67,mat=texMat(paint(Math.round(px*w),Math.round(px*d),(c,W,H)=>{
      c.scale(W/w,H/d);c.translate(w/2-x,d/2-z);
      const left=x-w/2,top=z-d/2;
      function fill(x,z,w,h,col){c.fillStyle=col;c.fillRect(x,z,w,h)}
      function line(pts,size,col){
        c.strokeStyle=col;c.lineWidth=size;c.beginPath();
        for(let p of pts)c.lineTo(...p);c.stroke();
      }
      function glow(x,z,w,d,color){
        c.save();c.translate(x,z);c.scale(w,d);
        const grad=c.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,color);
        grad.addColorStop(1,color.slice(0,7)+'00');fill(-1,-1,2,2,grad);c.restore();
      }
      const base={lobby:'#494c57',entry:'#a4a1a3',link:'#405560',foyer:'#76777a',landing:'#a39885',study:'#5c6469',suite:'#c8c9c8'};
      fill(left,top,w,d,base[style]);
      if(style==='lobby'){
        fill(-11.85,-15.88,23.7,4.64,'#797b84');
        fill(-11.92,-5.67,23.84,5.7,'#31353a');
        fill(-3.48,-5.67,6.96,5.55,'#91877a');
        for(let f of [-1,1]){
          const route=[[12*f,-8.79],[7.04*f,-8.79],[5.57*f,-7.14],[3.81*f,-7.14],[3.81*f,-12.98],[3.49*f,-13.41],[3.49*f,-15.9]];
          line(route,.28,'#b99853');line(route.map(([a,b])=>[a+.24*f,b+.2]),.029,'#d0b77c');
          const gutter=[[11.89*f,-5.32],[10.91*f,-5.32],[10.17*f,-4.68],[10.17*f,-2.87],[4.12*f,-2.87],[3.32*f,-3.58]];
          line(gutter,.095,'#d4af61');line(gutter.map(([a,b])=>[a+.1*f,b+.1]),.05,'#1a2025');
          fill(f===1?4.04:-11.59,-15.4,7.55,4.58,'#424249');
          for(let i=0;i<32;i++)fill(f===1?4.04:-11.59,-15.4+.143*i,7.55,.014,'#aca2972c');
          line([[f*11.57,-10.79],[f*4.01,-10.79],[f*4.01,-15.44]],.042,'#b08c51');
        }
        for(let i=0;i<33;i++)fill(-11.94,-10.56+i*.087,23.88,.011,'#11141b54');
        fill(-3.05,-3.8,6.1,.33,'#f4c453');
        glow(0,-3.65,5.51,2.88,'#fff7dd69');glow(2.91,-6.12,3.55,3.01,'#ffc08255');
      }
      if(style==='study'){
        fill(-5,6.59,11.94,8.63,'#808687');
        fill(-2.65,6.67,5.31,3.48,'#292d30');fill(-2.48,6.8,4.97,3.18,'#b4b8b6');
        fill(-1.71,9.96,6.12,5.21,'#a3a5a3');
        for(let f of [-1,1]){
          fill(1.34+f*3.04,6.68,.052,8.7,'#ebba5c');
          fill(1.46+f*3.04,6.68,.025,8.7,'#303a41');
        }
        glow(0,8.38,4.7,4.1,'#fff9da91');
        c.save();c.transform(1,0,-.32,1,4.8,0);
        for(let j=-4;j<6;j++){
          const g=c.createLinearGradient(0,8.7,0,16);g.addColorStop(0,'#fff2d900');g.addColorStop(1,'#fff3da94');
          fill(j*2.4,8.7,2.28,8,g);
        }
        c.restore();
      }
      if(style==='foyer'){
        fill(-11.9,.23,5.31,5.33,'#a9a19a');
        for(let f of [-1,1])line([[f*1.58,0],[f*1.58,3.02],[f*2.67,4.1],[f*11.89,4.1]],.092,'#d5b259');
        glow(-6.52,3.19,3.77,2.38,'#ffd799ab');
      }
      if(style==='suite'){fill(-10.65,7.01,2.87,4.31,'#958977');glow(-9,8.2,4.2,4.58,'#f9fcffc9')}
      let size=style==='entry'?1.32:1.55,depth=style==='suite'?.49:size;
      for(let j=top;j<z+d/2;j+=depth)for(let i=left;i<x+w/2;i+=size){
        fill(i,j,size,depth,rand()<.5?'#0608150e':'#fffdf209');
        fill(i,j,size,.018,'#10172299');fill(i,j,.018,depth,'#10172282');
        fill(i,j+.02,size,.012,'#ffffff30');fill(i+.02,j,.013,depth,'#ffffff21');
        for(let q=0;q<15;q++)fill(i+rand()*size,j+rand()*depth,rand()*.32,.012,'#1e202811');
      }
      for(let [u,Y,v,r,intensity,temperature] of lamps){
        if((v<0)!==(z<0))continue;
        glow(u,v,r*1.29,r*1.03,(temperature<0?'#b9d7ff':'#ffdfa3')+Math.min(118,Math.floor(55*intensity)).toString(16).padStart(2,'0'));
      }
      for(let i=0;i<2;i++){
        for(let f of [-1,1]){
          let X=x+f*w/2,Z=z+f*d/2;
          let strength=style==='lobby'?.72:.45;
          let g=c.createLinearGradient(i?x:X,i?Z:z,i?x:X-f*strength,i?Z-f*strength:z);
          g.addColorStop(0,'#00091285');g.addColorStop(1,'#040c1a00');
          if(style==='entry'||style==='link'){if(i)fill(left,top,w,d,g)}
          else if(style==='lobby'||style==='suite'||(!i&&style==='study'))fill(left,top,w,d,g);
        }
      }
      for(let b of L.props){
        if(Math.abs(b.base-y)>.17||b.x2<left-1||b.x1>left+w+1||b.z2<top-1||b.z1>top+d+1)continue;
        const h=b.h-b.base;
        glow(b.x,b.z,b.w*.86+.4,b.d*.8+.38,'#040811d8');
        c.save();c.translate(b.x,b.z);c.transform(1,0,-.2,1,0,0);
        fill(-b.w*.47,-b.d*.47-Math.min(.53,h*.23),b.w*.944,b.d*.89+Math.min(.53,h*.23),'#060b153f');c.restore();
        for(let j=0;j<9;j++){let r=j*.029;fill(b.x1-r,b.z1-r,b.w+2*r,b.d+2*r,'#01091119')}
      }
      if(style==='entry'){glow(-13.68,-7.98,1.5,1.13,'#14fe59cb');glow(-16.03,-5.56,1.33,1.2,'#4effff7a')}
      if(style==='link')glow(14.1,-4.79,1.87,1.72,'#05ed499d');
      grit(c,W,H,style==='suite'?13:19);
    }));
    face(x,y,z,w,d,mat,0,-PI/2);
  }
  yield 9;
  floor(0,-7.95,0,24,16.1,'lobby');
  yield 11;
  floor(-15.85,-6.55,0,7.7,5.1,'entry');floor(15.85,-6.55,0,7.7,5.1,'link');
  floor(0,-.29,1.05,6.12,1.28,'landing');floor(0,2.93,1.05,24,5.42,'foyer');
  yield 13;
  floor(-9.35,9.66,1.35,5.31,7.4,'suite');floor(2.735,11.29,1.65,18.53,9.42,'study');
  yield 15;
  // Treads use the same start, end and level data as the navigation mesh.
  for(let b of L.decks){
    if(b.kind!=='step')continue;
    const lower=b.z<0;
    box(b.x,b.h/2-.0215,b.z,b.w,b.h-.043,b.d,char);
    slab(b.x,b.h-.022,b.z,b.w,.043,b.d+.006,lower?'#c8bfae':'#929b9f',stone);
    neon(b.x,b.h-.018,b.z1-.009,b.w,.028,.022,lower?'#dac9a7':'#a5a7a7');
    box(b.x,b.h-.113,b.z1-.005,b.w,.055,.014,'#0b1118');
  }
  box(0,.524,-.26,6.12,1.04,1.34,base);
  box(0,.492,2.74,24,1.1,5.16,base);
  box(2.74,.78,11.29,18.52,1.71,9.42,trim);box(0,.785,5.78,4.24,1.71,1.6,trim);
  box(-9.35,.662,10.92,5.31,1.344,9.92,base);
  // Solid shell. The south window has an invisible collision plane.
  for(const b of L.walls){
    if(b.z===16||b.h===3.68||b.base>0)continue;
    let mat=b.z===-16||b.x===-6.54||b.z===13.42?wood:shallow;
    let c=mat===wood?woodHue:'#363b40';
    if(b.x===-12&&b.z===6)c=woodHue;
    if(b.x===12&&b.z===6){c=woodHue;mat=wood}
    if(Math.abs(b.x)>12)c=b.x<0?'#bfc4cb':'#43727c';
    slab(b.x,b.h/2,b.z,b.w,b.h,b.d,c,mat);
  }
  box(0,5.015,-8,24,.31,16.41,base);
  box(0,6.52,8,24,.34,16.41,base);
  // Cool oak ceiling, black recessed channels and ventilation slots.
  function ceilingPanel(x,z,w,d,h,c){
    const n=Math.ceil(w/2);
    for(let i=0;i<n;i++){
      const X=x-w/2+(i+.5)*w/n;
      slab(X,h-.054,z,w/n-.018,.098,d-.019,c);
      for(let j=0;j<5;j++)box(X+w/n*(j/5-.4),h-.109,z,.009,.009,d-.04,'#625953');
      if(i%2===0){
        box(X,h-.131,z,.16,.052,d*.93,trim);
        box(X,h-.161,z,.083,.015,d*.93,'#080d13');
      }
    }
    for(let f of [-1,1])box(x,h-.143,z+f*(d/2-.12),w,.149,.22,trim);
  }
  ceilingPanel(0,-8,23.92,16.01,L.hall,'#9d9991');
  ceilingPanel(0,8.13,23.92,15.76,L.ceiling,'#888986');
  for(let b of L.solids.filter(b=>b.kind==='beam'&&b.base>=3.2&&Math.abs(b.x)<11&&b.z!==3.03&&b.z!==.22)){
    const {x,z,w,d,base:y}=b,top=z<0?4.86:6.35;
    slab(x,(y+top)/2,z,w,top-y,d,'#232929',shallow);
    neon(x,y+.31,z,w+.014,.029,d+.011,'#86672b');
    box(x,y-.028,z,w-.16,.056,d-.16,'#10171a');
    box(x,y-.07,z,w-.36,.047,d-.36,'#a4abad');
    for(let f of [-1,1])neon(x+f*(w/2-.12),y-.062,z,.023,.023,d-.21,'#bbb39f');
  }
  function vent(x,y,z,w,ang=0){
    let dx=cos(ang),dz=-sin(ang);
    box(x,y,z,w,.338,.116,'#22262a',ang);
    for(let i=0;i<6;i++)box(x+sin(ang)*.067,y-.143+i*.057,z+cos(ang)*.067,w-.035,.033,.052,'#969791',ang);
    for(let f of [-1,1])box(x+dx*w*.32+sin(ang)*.111,y,z+dz*w*.32+cos(ang)*.111,.25,.346,.09,trim,ang);
  }
  for(let f of [-1,1]){
    vent(7.05*f,3.99,-.09,6.16,PI);
    vent(7.7*f,4.22,-15.66,3.23);
    for(let j=-3;j<=3;j++){
      let x=f*6.9+j*1.35;
      box(x,2.42,-.012,.019,4.85,.017,'#1b1f22');
      box(x,2.38,-15.776,.024,4.72,.037,'#362416');
    }
    box(f*1.96,2.42,-.167,.76,4.84,.39,'#202629');
    neon(f*1.5,2.37,-.165,.022,4.73,.03,'#85612e');
    box(f*11.66,2.32,-12.51,.31,4.65,.27,trim);
    box(f*11.65,2.39,-.46,.33,4.78,.63,trim);
    box(f*11.78,2.59,-2.05,.059,.042,3.82,rail);
    for(let v of [-1,1])box(f*11.46,2.38,-6.55+2.62*v,.98,4.76,.32,'#202328');
  }
  // Both links have recessed, lit jambs. Offset their returns from the wall.
  for(let f of [-1,1]){
    const ink=f<0?'#aeb0b5':'#30616a',wall=f<0?'#bebec2':'#39616b';
    slab(15.85*f,4.29,-6.55,7.7,.39,5.1,ink,stone);
    box(11.98*f,4.05,-6.55,.69,1.79,5.13,slate);
    for(let side of [-1,1]){
      const doorway=f<0&&side<0;
      const spans=doorway?[[-19.75,L.passage.left],[L.passage.right,-11.97]]:[[15.86*f-3.89,15.86*f+3.89]];
      for(const [left,right] of spans){
        slab((left+right)/2,2.045,-6.55+side*2.32,right-left,4.09,.065,wall,stone);
        box((left+right)/2,.128,-6.55+side*2.229,right-left,.256,.15,base);
      }
      for(let i of [12.41,14.29,16.23,18.17,19.31]){
        if(doorway&&-i>L.passage.left&&-i<L.passage.right)continue;
        box(i*f,2.04,-6.55+side*2.261,.098,4.08,.119,base);
        box(i*f,3.96,-6.55+side*2.04,.098,.57,.107,base,0,0,side*.77);
      }
      box(11.97*f,1.595,-6.55+side*2.272,.82,3.19,.149,gold);
      box(11.47*f,1.17,-6.55+side*2.56,.098,2.34,.073,ink);
      box(11.47*f,2.51,-6.55+side*2.443,.098,.43,.073,ink,0,0,-side*.68);
      box(15.82*f,3.98,-6.55+side*1.8,7.56,.13,.16,base);
    }
    box(11.99*f,3.27,-6.55,.97,.318,4.83,'#cb8e2f');
    box(11.82*f,3.116,-6.55,.94,.061,4.44,'#402c13');
    neon(11.75*f,.018,-6.55,.069,.035,4.41,'#aa8740');
    if(f<0)continue;
    // Open east portal. Both faces keep a lit transom and recessed jambs.
    slab(19.7,3.61,-6.53,.54,1.02,2.6,'#526c71',stone);
    for(const j of [-1,1]){
      box(19.68,1.55,-6.53+j*1.36,.68,3.1,.145,trim);
      neon(19.68+j*.351,3.19,-6.53,.032,.042,.56,'#84ffb3');
    }
    box(19.68,3.18,-6.53,.68,.192,2.84,trim);
    box(19.7,.01,-6.53,.59,.02,2.59,trim);
  }
  halo(-13.559,.24,-7.98,1.41,1.5,'#0bfc34',-PI/2);
  halo(-15.977,1.19,-5.243,2.4,2.98,'#44f0ff',PI);
  // Axis of the lobby: solid tapered black stone, with polished inlays on its exposed sides.
  {
    const b=L.props.find(b=>b.kind==='fin'),h=b.h,a=Math.atan(1.89/h),len=Math.hypot(h,1.89);
    const g=new T.BoxGeometry(b.w,h,b.d,mobile?9:14,mobile?7:12,mobile?4:6);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const yy=p.getY(i)/h+.5,zz=p.getZ(i)/b.d+.5;
      p.setZ(i,p.getZ(i)-yy*zz*1.89);
    }
    g.computeVertexNormals();
    instance(g,b.x,h/2,b.z,1,1,1,'#41444c',0,0,0,shallow);
    const Z=b.z2-.945;
    for(let f of [-1,1]){
      const X=f*(b.w/2+.015);
      box(X,h/2,b.z1+.067,.072,h,.071,edgeGold);
      neon(X,h-.119,b.z1+.878,.047,.05,1.69,'#bb9744');
      box(X,.08,b.z,.046,.12,b.d,edgeGold);
      box(X,h/2,Z-.169,.056,len-.2,.068,edgeGold,0,0,-a);
      box(f*3.04,h/2,Z+.025,.452,len,.16,'#1b222a',0,0,-a);
      box(f*2.71,h/2,Z+.051,.113,len,.109,'#252c32',0,0,-a);
      neon(f*1.79,h/2,Z+.016,.063,len,.031,'#ad842b',0,0,-a);
    }
    for(let j=1;j<=2;j++){
      const y=h*j/3;
      box(0,y,b.z2-1.89*j/3+.009,5.4,.016,.021,'#676a71',0,0,-a);
    }
    box(0,.087,b.z2-.017,b.w,.164,.143,edgeGold);
    halo(-.69,h*.63,Z-.138,5.71,3.47,'#969db4',0,-a);
    slab(0,2.42,b.z1-.018,6.18,4.66,.08,'#30353b',shallow);
    neon(0,2.41,b.z1-.07,.037,4.44,.019,'#aa8142');
    for(let f of [-1,1])neon(f*2.67,2.41,b.z1-.07,.035,4.44,.019,'#aa8142');
  }
  function poster(side){
    return label('exhibit'+side,(c,w,h)=>{
      c.fillStyle='#dee3e6';c.fillRect(0,0,w,h);
      c.fillStyle='#242831';c.beginPath();c.moveTo(0,0);c.lineTo(676,0);c.lineTo(875,233);c.lineTo(615,h);c.lineTo(0,h);c.fill();
      c.strokeStyle='#5b626b';c.lineWidth=2;
      for(let j=0;j<9;j++){c.beginPath();c.moveTo(0,266+j*5);c.lineTo(674-j*3,342+j*4);c.stroke()}
      c.fillStyle='#eeeef0';c.font='900 140px Arial Black, Arial';c.fillText('HΛWK',60,199);
      c.font='600 28px Cond,Arial';c.fillStyle='#a6b0be';c.fillText('A E R O S P A C E    /   T E C H N O L O G I E S',66,246);
      c.save();c.translate(1121,213);c.rotate(-.281);
      c.fillStyle='#df9726';c.fillRect(-249,-159,545,323);c.fillStyle='#f1f1ef';c.fillRect(-229,-142,499,289);
      if(side<0){
        for(let [x,len,r] of [[-310,52,74],[-260,378,107],[120,89,117],[207,126,80]]){
          const g=c.createLinearGradient(0,-r,0,r);
          for(let [j,k] of [[0,'#21232c'],[.13,'#7f8892'],[.31,'#c9e0e8'],[.54,'#576370'],[.91,'#252d37'],[1,'#4e4e4f']])g.addColorStop(j,k);
          c.fillStyle=g;c.fillRect(x,-r,len,r*2);
          for(let i=0;i<len;i+=18){c.fillStyle='#191f2369';c.fillRect(x+i,-r,3,2*r)}
        }
        for(let i=0;i<5;i++){c.fillStyle=i%2?'#647178':'#142833';c.beginPath();c.ellipse(-295,0,49-i*8,79-i*13,0,0,tau);c.fill()}
        c.fillStyle='#168eaa';c.fillRect(-89,-76,176,29);
      }else{
        for(let i=0;i<21;i++){
          const r=165-i*3; c.fillStyle=i===20?'#272e34':(i%2?'#40495a':'#798891');
          c.beginPath();c.ellipse(215-i*10,0,96,r,.1,0,tau);c.fill();
        }
        for(let i=0;i<5;i++){c.fillStyle=i%2?'#1e232a':'#899399';c.fillRect(-212+i*21,-125+i*7,30,257-i*10)}
        c.strokeStyle='#bd291b';c.lineWidth=38;c.beginPath();c.moveTo(-253,108);c.lineTo(34,-98);c.lineTo(83,-42);c.stroke();
      }
      c.restore();grit(c,w,h,17);
    },1536,428);
  }
  for(let f of [-1,1]){
    box(f*6.07,1.92,-15.713,9.56,2.39,.11,trim);
    face(f*6.07,1.92,-15.64,9.46,2.31,poster(f));
    box(f*6.07,.62,-15.621,9.73,.24,.15,woodHue);
    halo(f*6.07,1.77,-15.56,9,3,'#a0a9ad');
  }
  // Sliding door at the top of the planters. The opening is on the east side.
  box(0,5.02,.21,3.16,2.68,.53,'#232428');
  box(0,3.91,-.055,3.07,.508,.33,'#5d441e');
  box(0,3.87,-.226,1.29,.051,.025,trim);
  for(let f of [-1,1]){
    box(1.48*f,2.35,.197,.16,2.72,.62,edgeGold);
    box(1.384*f,2.34,.197,.047,2.66,.57,slate);
  }
  box(-.82,2.335,.26,1.22,2.66,.18,'#757473');
  box(-1.19,2.343,.155,.129,1.94,.044,'#bcbaab');
  box(-.25,2.349,.23,.066,2.64,.225,rail);
  box(1.69,2.16,-.231,.14,.31,.063,trim);
  neon(1.69,2.241,-.269,.083,.039,.018,'#9efaae');
  box(0,1.046,.224,2.94,.061,.64,rail);
  // Wood-panelled foyer and lifting glass partition around the centrepiece.
  for(let f of [-1,1]){
    slab(f*6.83,3.64,.473,10.48,5.26,.127,'#765338',wood);
    for(let k=0;k<8;k++)box(f*(1.66+1.4*k),3.65,.558,.024,5.24,.019,'#976e38');
    vent(f*7,5.39,.576,6.1);
    box(f*1.93,3.72,.69,.58,5.2,.38,'#182129');
    box(f*1.604,3.64,5.02,.059,5.28,.061,edgeGold);
  }
  box(0,5.49,5.39,3.51,1.7,1.08,'#222b33');
  slab(0,5.45,4.82,3.37,1.67,.096,'#825b21',shallow);
  box(0,4.608,5.39,3.45,.067,1.12,gold);
  const glass=new T.MeshBasicMaterial({color:0x7dcadd,opacity:.065,transparent:true,side:T.DoubleSide,depthWrite:false});
  const pane=new T.Mesh(new T.PlaneGeometry(3.13,2.74),glass);pane.position.set(0,3.25,5.51);scene.add(pane);
  // Tall south window with narrow graphite mullions and internal reflection.
  for(let i=0;i<=12;i++){
    const x=-11.82+i*1.97,t=i%4===0?.34:.107;
    box(x,3.94,15.799,t,4.88,.233,'#161e24');
    box(x-.037,3.94,15.669,.025,4.88,.028,'#697984');
  }
  for(let y of [1.74,5.57,6.16])box(0,y,15.82,24,y===5.57?.084:.24,.273,trim);
  slab(-9.25,3.96,15.89,5.51,4.86,.14,woodHue,wood);
  box(-6.45,3.83,14.62,.23,4.98,2.64,base);
  for(let f of [-1,1]){
    const x=f<0?-6.28:11.59;
    for(let j=0;j<6;j++)slab(x,3.92,5.42+j*1.463,.134,4.796,1.445,woodHue,wood);
    for(let z of [7.56,11.93]){
      neon(x-f*.128,5.47,z,.152,.064,.374,'#ffb666');
      halo(x-f*.146,5.04,z,2.26,2.11,'#ff9c32',-f*PI/2);
      halo(x-f*.151,2.13,z,1.5,2.62,'#e49140',-f*PI/2);
    }
    box(x-f*.111,1.71,10.17,.16,.11,10.43,trim);
  }
  box(-6.55,5.046,3.03,.373,2.572,2.34,woodHue);
  box(-6.55,3.808,3.03,.526,.205,2.53,edgeGold);
  for(let j of [-1,1]){
    box(-6.52,2.4,3.03+1.176*j,.42,2.692,.092,rail);
    box(-6.273,2.4,3.03+1.2*j,.06,2.731,.091,edgeGold);
  }
  // Recessed open leaf beside the suite entrance.
  slab(-5.96,2.396,1.91,1.13,2.62,.111,'#858a8e',metal,-.085);
  box(-5.53,2.31,2.034,.31,.065,.115,rail);
  slab(-9.25,3.57,.536,5.27,5.13,.175,'#464441',shallow);
  for(let x of [-10.73,-9.29,-7.85])box(x,3.39,.645,.031,4.7,.037,edgeGold);
  for(let y of [2.01,3.39,4.77])box(-9.25,y,.645,5.17,.026,.037,edgeGold);
  // Wall ladder ending at a closed roof hatch.
  for(let f of [-1,1]){
    cyl(-9.55+f*.403,3.74,.886,.037,5.03,'#ffbd24');
    for(let j=0;j<4;j++)box(-9.55+f*.403,1.49+j*1.31,.77,.056,.068,.28,rail);
  }
  for(let j=0;j<14;j++)box(-9.55,1.37+j*.347,.886,.824,.048,.071,'#ffbe2e');
  box(-9.55,6.134,1.12,1.31,.144,1.127,trim);
  box(-9.55,6.056,1.12,1.107,.035,.97,rail);
  halo(-8.61,3.87,.712,2.87,3.62,'#ffe199');
  const suit=label('coat',(c,w,h)=>{
    const draw=(pts,color)=>{
      c.fillStyle=color;c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);c.closePath();c.fill();
    };
    c.strokeStyle='#d9d2bb';c.lineWidth=6;c.beginPath();c.arc(211,46,22,0,Math.PI*1.56);c.lineTo(211,80);c.lineTo(87,130);c.lineTo(335,130);c.lineTo(211,80);c.stroke();
    draw([[192,89],[221,89],[370,138],[401,493],[347,498],[307,221],[326,641],[84,641],[110,221],[58,498],[11,493],[41,138]],'#b6b5a8');
    draw([[126,144],[183,92],[212,141],[248,95],[298,149],[285,394],[302,635],[98,629],[128,392]],'#d4d1c2');
    draw([[181,90],[246,90],[215,289]],'#504e49');draw([[173,90],[214,302],[137,175],[159,158],[137,137]],'#f0e9d7');
    draw([[246,90],[214,302],[292,175],[268,158],[288,136]],'#dbd6c8');
    c.fillStyle='#8b897d';c.fillRect(210,299,4,325);c.fillRect(251,265,43,4);c.fillStyle='#c2ad72';c.fillRect(111,404,179,9);
    for(let i=0;i<4;i++){c.fillStyle='#625f59';c.beginPath();c.arc(201,320+i*76,5,0,tau);c.fill()}
  },416,680);
  suit.alphaTest=.5;
  yield 21;
  for(let b of L.props){
    const {x,z,w,d,h,kind,base:y}=b,H=h-y;
    function B(u,k,v,W,H,D,c,mat=null,ry=0,rz=0,rx=0){instance(geom,x+u,k+y,z+v,W,H,D,c,ry,rz,rx,mat||metal)}
    function E(u,k,v,W,H,D,c=led){neon(x+u,k+y,z+v,W,H,D,c)}
    if(kind==='pillar'){
      B(0,H/2,0,w,H,d,'#172025',shallow);
      for(let j of [-1,1])E(j*(w/2-.054),H/2,0,.027,H,d+.02,'#907136');
    }else if(kind==='sill'){
      B(0,H/2,0,w,H,d,char);B(0,H-.04,0,w+.025,.102,d+.023,edgeGold);
    }else if(kind==='lowback'){
      B(0,(H-.06)/2,0,w,H-.06,d,woodHue,wood);B(0,H-.039,0,w+.028,.078,d+.024,'#a7a5a4',stone);
      for(let j of [-1,1])B(0,H*.49,j*d/2,w+.015,H-.04,.055,'#dadad4',stone);
    }else if(kind==='cabinet'){
      B(0,H/2,0,w,H,d,'#cec8c2',stone);
      for(let j=0;j<4;j++){
        const u=(j-1.5)*w/4;
        B(u,.47,-d/2,w/4-.04,.746,.075,'#d6d2ce',stone);
        B(u,.719,-d/2-.044,.32,.044,.071,rail);
      }
    }else if(kind==='desk'){
      B(0,.4,0,2.18,.793,d-.17,'#704b31',wood);B(0,H-.065,0,w,.13,d,off,stone);
      for(let j of [-1,1]){
        B(j*2,.41,0,.079,.876,d-.123,'#a08f6f');
        B(j*.43,1.047,0,.39,.085,.275,base);
        B(j*.43,1.183,0,.058,.45,.086,rail);
        B(j*.43,1.349,.031,.814,.544,.082,trim,null,j*.143);
        E(j*.43,1.32,-.021,.113,.044,.019,'#bfcbcf');
        for(let i=0;i<3;i++)B(j*1.54,H+.025+i*.049,-.21,.515,.052,.349,i===2?base:'#c0c4c0',null,.084*i);
      }
      B(.11,H+.024,.4,1.037,.036,.279,base);
    }else if(kind==='chair'){
      cyl(x,y+.21,z,.053,.411,rail);cyl(x,y+.097,z,.382,.079,base);
      B(0,.501,0,.821,.177,.765,char);B(0,.962,.327,.801,.875,.161,'#313938');
      for(let j of [-1,1])B(j*.4,.672,0,.077,.278,.49,base);
    }else if(kind==='safe'){
      B(0,H/2,0,w,H,d,'#16403b');B(w*.5,H/2,0,.083,H-.23,d-.23,'#245449');
      B(w*.55,1.24,-.496,.083,.29,.137,'#b9ac8a');
      const ringGeo=new T.TorusGeometry(.202,.013,7,25);
      instance(ringGeo,x+w*.593,y+1.18,z+.12,1,1,1,'#dbbd76',PI/2);
      for(let i=0;i<3;i++)B(w*.593,1.18,.12,.071,.039,.571,'#c1ab71',null,0,0,PI*i/3);
    }else if(kind==='wardrobe'){
      B(0,H*.5,0,w,H,d,'#875630',wood);
      for(let j of [-1,1])B(.16,H*.5,j*.91,.039,H,.021,'#7b5427');
      face(x+.181,3.03,z,1.115,1.777,suit,PI/2,0,'#d6d4ce');
    }else if(kind==='fridge'){
      B(0,H*.5,0,w,H,d,trim);B(0,H-.029,0,w+.064,.078,d+.071,rail);
      for(let j=0;j<2;j++){
        let yy=.36+j*.464;
        B(0,yy,-.446,w*.88,.424,.048,'#0f1e2d');
        for(let i=0;i<7;i++){
          let u=(i-3)*.121;
          cyl(x+u,y+yy,z-.472,.042,.262,i%2?'#3b559e':'#425980');
          E(u,yy,-.515,.064,.142,.013,i%2?'#4580ea':'#46c6d2');
          B(u,yy+.165,-.47,.049,.08,.047,'#668a90');
        }
      }
      B(0,.268,.489,.851,.055,.084,rail);B(0,.906,.48,.843,.052,.076,rail);
      E(.204,1.113,-.456,.192,.062,.011,'#6adcff');
    }else if(kind==='bed'){
      B(0,.313,0,w,.572,d,trim);B(0,.668,0,w-.04,.269,d-.018,'#e8eced',stone);
      B(0,.823,-.287,w+.014,.068,d*.704,'#a1aeb3',shallow);
      for(let i=0;i<11;i++)B(0,.861,-1.49+i*.222,w-.019,.011,.01,'#758086');
      for(let f of [-1,1]){
        B(f*.445,.903,1.217,.83,.221,.594,'#f1f3f1',shallow,0,0,-.238);
        E(f*(w*.5+.006),.496,.59,.013,.027,.942,'#c8f6f8');
      }
      B(0,.59,d/2,.98,.785,.13,base);
    }else if(kind==='drawers'){
      const f=x< -9?1:-1;
      B(0,H/2,0,w,H,d,'#746043',wood);
      for(let row=0;row<3;row++)for(let j=0;j<8;j++){
        const u=f*w/2,k=.56+row*.756,v=(j-3.5)*.806;
        B(u,k,v,.038,.702,.761,'#635f4b',shallow);
        B(u+f*.035,k,v,.045,.46,.575,base);
        B(u+f*.06,k,v,.018,.374,.491,'#535f62');
        B(u+f*.083,k,v-.053,.024,.127,.184,'#7b8989');
        E(u+f*.094,k+.122,v+.165,.011,.021,.064,j%3===0?'#8cedcc':'#d2d7cc');
      }
      for(let i of [-1,0,1]){
        E(f*(w*.5+.009),2.872,i*2.24,.11,.077,1.48,'#fbf2d7');
        halo(x+f*(w*.5+.106),y+2.728,z+i*2.24,2.08,1.62,'#ffe8b1',f*PI/2);
      }
    }
  }
  furnishExecutive(K,L.props);
  growExecutive(K,L.props);
  yield 29;
  buildExecutiveSculpture(K);
  yield 33;
  const opaque=[];
  for(const b of batches.values()){
    const g=new T.BufferGeometry();
    for(const [name,data,count] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.uv,2]])if(data.length)g.setAttribute(name,new T.Float32BufferAttribute(data,count));
    bindStaticIndex(T,g,b.idx,b.m);g.computeBoundingSphere();const mesh=new T.Mesh(g,b.m);
    mesh.userData.entry=b.entry;mesh.matrixAutoUpdate=false;scene.add(mesh);
    if(!b.entry){
      opaque.push({mesh,box:g.boundingBox,side:g.boundingBox.min.z>.24?1:g.boundingBox.max.z<.2?-1:0});
    }
  }
  batches.clear();
  const supplies=createSupplyCases(T,scene,L,mobile);

  // The lobby and study are separated by one solid dividing wall.
  // Project a conservative cone through the opening. Test entire bounds,
  // including skewed geometry, so nothing vanishes while passing the jamb.
  const aperture=new T.Box3(new T.Vector3(-1.59,.78,-.09),new T.Vector3(1.59,3.94,.539));
  const glazing=new T.Box3(new T.Vector3(-6.75,1.43,15.54),new T.Vector3(12.02,6.45,16.14));
  function cull(camera,frustum){
    if((camera.layers.mask&2)===0)return false;
    const {x,z}=camera.position,side=z<-.08?-1:z>.53?1:0;
    const doorway=!side||frustum.intersectsBox(aperture);
    const left=side?(-1.59-x)/(.22-z):0,right=side?(1.59-x)/(.22-z):0;
    function visibleBeyond(box){
      if(!doorway)return false;
      const near=box.min.z-z,far=box.max.z-z;
      return x+Math.min(left*near,left*far)<box.max.x&&x+Math.max(right*near,right*far)>box.min.x;
    }
    for(const b of opaque){
      b.mesh.visible=(!side||b.side!==-side||visibleBeyond(b.box))&&frustum.intersectsBox(b.box);
      if(b.mesh.visible)faceCamera(b.mesh.geometry,camera.position);
    }
    return frustum.intersectsBox(glazing)&&(side!==-1||visibleBeyond(glazing));
  }
  return {supplies,cull,animate(t){
    for(let b of supplies){b.mesh.position.y=b.y+.323+.048*Math.sin(t*2.6+b.z);b.mesh.rotation.y=t*.49}
  }};
}

function createSupplyCases(T,scene,L,mobile=false){
  if(mobile){
    // The two crosses and luminous bands move with the box. Bake their
    // colours and share a single draw per case instead of seven.
    const positions=[],colors=[],unit=new T.BoxGeometry().toNonIndexed();
    const {position,normal}=unit.attributes;
    function part(x,z,w,h,d,tint){
      const color=new T.Color(tint||0x64ffe1);
      for(let i=0;i<position.count;i++){
        positions.push(x+position.getX(i)*w,position.getY(i)*h,z+position.getZ(i)*d);
        const l=tint?1.02+.42*normal.getY(i)-.12*normal.getX(i):1;
        colors.push(l*color.r,l*color.g,l*color.b);
      }
    }
    part(0,0,.77,.39,.56,0x294143);
    for(const j of [-1,1]){
      part(0,.28*j,.23,.069,.018);
      part(0,.28*j,.069,.23,.018);
      part(j*.295,0,.041,.42,.59);
    }
    unit.dispose();
    const shape=new T.BufferGeometry(),ink=new T.MeshBasicMaterial({vertexColors:true});
    shape.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    shape.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    return L.supply.map(([x,z,y])=>{
      const mesh=new T.Mesh(shape,ink);mesh.position.set(x,.28,z);scene.add(mesh);
      return {mesh,x,z,y:L.floorY(x,z,y)};
    });
  }
  const packGeo=new T.BoxGeometry(.77,.39,.56),packMat=new T.MeshLambertMaterial({color:0x294143});
  const crossMat=new T.MeshBasicMaterial({color:0x64ffe1});
  const supplies=L.supply.map(([x,z,y])=>{
    const mesh=new T.Mesh(packGeo,packMat);mesh.position.set(x,.28,z);scene.add(mesh);
    for(let j of [-1,1])for(let i=0;i<2;i++){
      const line=new T.Mesh(new T.BoxGeometry(i?.23:.069,i?.069:.23,.018),crossMat);line.position.z=.28*j;mesh.add(line);
      const lamp=new T.Mesh(new T.BoxGeometry(.041,.42,.59),crossMat);lamp.position.x=j*.295;if(!i)mesh.add(lamp);
    }
    return {mesh,x,z,y:L.floorY(x,z,y)};
  });
  return supplies;
}
