'use strict';
// Pier 07 is generated locally. Hierarchies are flattened into static batches
// by material, with no per-container draw loop or external texture requests.
function* yardSections(T,scene,L,mobile=false){
  return yield* outdoorSections(T,scene,L,pierGeometry,mobile);
}
function* outdoorSections(T,scene,L,build,mobile=false){
  const pi=Math.PI,half=pi/2,both=[-1,1];
  let seed=71349;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const sky=L.duel?0xc2dcf4:0xc9dbe0;
  scene.background=new T.Color(sky);
  scene.fog=new T.FogExp2(sky,L.duel?.016:.0092);
  scene.add(L.duel?new T.HemisphereLight(0xc0d7ff,0xb68c89,1.87):new T.HemisphereLight(0xc9e4ff,0xb8a494,1.74));
  const sun=new T.DirectionalLight(0xffe6c0,L.duel?2.33:2.53);
  sun.position.set(-23,33,L.duel?14:18);sun.castShadow=true;scene.add(sun);
  // Only architecture casts. One depth pass also serves every subsequent
  // frame and both solo and team rounds, including all the movable players.
  const sh=sun.shadow;
  Object.assign(sh.camera,{left:-27,right:27,top:28,bottom:-26,near:.5,far:85});
  if(L.duel)Object.assign(sh.camera,{left:-20,right:20,top:21,bottom:-19});
  const shadowSize=mobile?1024:2048;
  sh.camera.updateProjectionMatrix();sh.mapSize.set(shadowSize,shadowSize);
  sh.bias=-.00022;sh.normalBias=.022;sh.radius=1.5;sh.autoUpdate=false;sh.needsUpdate=true;

  function paint(w,h,draw,repeat=false){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    draw(c.getContext('2d'),w,h);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=mobile?2:4;
    if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
    return t;
  }
  const lit=(map,opt={})=>new T.MeshLambertMaterial({map,vertexColors:true,...opt});
  const unlit=(map,opt={})=>new T.MeshBasicMaterial({map,vertexColors:true,...opt});
  const plain=lit(null),glow=unlit(null),batch=new Map();
  const cube=new T.BoxGeometry(),panel=new T.PlaneGeometry(),tube=new T.CylinderGeometry(1,1,1,14);
  const pin=mobile?new T.CylinderGeometry(1,1,1,6):tube;
  const up=new T.Vector3(0,1,0),point=new T.Vector3(),normal=new T.Vector3(),dir=new T.Vector3();
  const tint=new T.Color(),rot=new T.Quaternion(),euler=new T.Euler(0,0,0,'YXZ');
  let origin={x:0,y:0,z:0,yaw:0,c:1,s:0};
  function at(x,y,z,yaw,build){
    const o=origin,a=o.yaw+yaw;
    origin={x:o.x+x*o.c+z*o.s,y:o.y+y,z:o.z+z*o.c-x*o.s,yaw:a,c:Math.cos(a),s:Math.sin(a)};
    build();origin=o;
  }
  function emit(g,x,y,z,w,h,d,col,material=plain,u=1,v=1){
    let out=batch.get(material);
    if(!out){out={p:[],n:[],uv:[],c:[],indices:[]};batch.set(material,out)}
    const {position:P,normal:N,uv:U}=g.attributes,base=out.p.length/3,o=origin;
    const X=o.x+x*o.c+z*o.s,Y=o.y+y,Z=o.z+z*o.c-x*o.s;
    tint.set(col);
    for(let i=0;i<P.count;i++){
      point.set(P.getX(i)*w,P.getY(i)*h,P.getZ(i)*d).applyQuaternion(rot);
      normal.set(N.getX(i),N.getY(i),N.getZ(i)).applyQuaternion(rot);
      out.p.push(X+point.x,Y+point.y,Z+point.z);out.n.push(normal.x,normal.y,normal.z);
      out.c.push(tint.r,tint.g,tint.b);out.uv.push(U.getX(i)*u,U.getY(i)*v);
    }
    if(g.index)for(let i=0;i<g.index.count;i++)out.indices.push(base+g.index.getX(i));
    else for(let i=0;i<P.count;i++)out.indices.push(base+i);
  }
  function setRot(ry=0,rx=0,rz=0){rot.setFromEuler(euler.set(rx,origin.yaw+ry,rz,'YXZ'))}
  function box(x,y,z,w,h,d,c,m=plain,ry=0,rx=0,rz=0){setRot(ry,rx,rz);emit(cube,x,y,z,w,h,d,c,m)}
  function cyl(x,y,z,r,h,c,m=plain,rx=0,rz=0){setRot(0,rx,rz);emit(r<.12?pin:tube,x,y,z,r,h,r,c,m)}
  function face(x,y,z,w,h,m,ry=0,rx=0,c=0xffffff,u=1,v=1){
    setRot(ry,rx);emit(panel,x,y,z,w,h,1,c,m,u,v);
  }
  function bar(ax,ay,az,bx,by,bz,width,c,m=plain,depth=width){
    const dx=bx-ax,dz=bz-az,o=origin;
    dir.set(dx*o.c+dz*o.s,by-ay,dz*o.c-dx*o.s);
    const len=dir.length();if(len<.0001)return;
    rot.setFromUnitVectors(up,dir.normalize());
    emit(cube,(ax+bx)/2,(ay+by)/2,(az+bz)/2,width,len,depth,c,m);
  }
  function seal(name,cast=true,receive=true){
    for(const [material,b] of batch){
      const geo=new T.BufferGeometry();
      for(const [key,list,count] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.uv,2]])
        geo.setAttribute(key,new T.Float32BufferAttribute(list,count));
      geo.setIndex(b.indices);geo.computeBoundingSphere();
      const node=new T.Mesh(geo,material);
      node.name=name;node.castShadow=cast&&!material.isMeshBasicMaterial;node.receiveShadow=receive;
      node.matrixAutoUpdate=false;scene.add(node);
    }
    batch.clear();
  }
  function fill(c,x,y,w,h,t){c.fillStyle=t;c.fillRect(x,y,w,h)}
  function line(c,x,y,u,v,w,t){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=t;c.stroke()}
  function lettering(c,text,x,y,size,col,align='left',font='Arial'){
    c.font='900 '+size+'px '+font+',sans-serif';c.textAlign=align;c.fillStyle=col;c.fillText(text,x,y);
  }
  function poly(c,pts,color){
    c.fillStyle=color;c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);c.closePath();c.fill();
  }
  function grain(c,w,h,strength){
    const pixels=c.getImageData(0,0,w,h),a=pixels.data;
    for(let i=0;i<a.length;i+=4){
      const t=(rand()+rand()-1)*strength;
      a[i]+=t;a[i+1]+=t;a[i+2]+=t;
    }
    c.putImageData(pixels,0,0);
  }
  function fade(c,x,y,w,h,from,to,across=false){
    const grad=c.createLinearGradient(x,y,x+(across?w:0),y+(across?0:h));
    grad.addColorStop(0,from);grad.addColorStop(1,to);fill(c,x,y,w,h,grad);
  }
  function spot(c,x,y,w,h,color){
    c.save();c.translate(x,y);c.scale(w,h);const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(1,'rgba(18,26,29,0)');fill(c,-1,-1,2,2,g);c.restore();
  }
  function weather(c,w,h,n){
    for(let i=0;i<n;i++){
      const x=rand()*w,y=(rand()>.6?rand():1-rand()**4)*h,s=rand()**3*9+.6;
      fill(c,x,y,s,.8+rand()*1.3,pick(['#ffffff86','#53261cc0','#32170863','#37251f47']));
      if(s>8)fade(c,x,y,.8+rand()*2,rand()*47,'#4b2a2488','#73432a00');
    }
    for(let i=0;i<28;i++)spot(c,rand()*w,rand()*h,w*rand()*.19,h*rand()*.27,'#26181117');
  }
  // Split the long work into event-loop turns so the boot menu stays live.
  yield 9;
  yield* build({T,L,mobile,pi,half,both,rand,pick,paint,lit,unlit,plain,glow,cube,panel,tube,at,
    emit,setRot,box,cyl,face,bar,seal,fill,line,lettering,poly,grain,fade,spot,weather});
  // A wrapped, seeded panoramic sky. Clouds are sampled once, not in the
  // frame shader. A single dome fills the horizon from every viewing angle.
  const skyMap=paint(1536,512,(c,w,h)=>{
    const data=c.createImageData(w,h),pixels=data.data,noise=Float32Array.from({length:65536},rand);
    const val=(u,v)=>noise[(u&255)+((v&255)<<8)];
    function field(x,y,n){
      x*=n;y*=n;
      const a=Math.floor(x),b=Math.floor(y),e=x-a,f=y-b,U=e*e*(3-2*e),V=f*f*(3-2*f);
      return (val(a,b)*(1-U)+val((a+1)%n,b)*U)*(1-V)+(val(a,b+1)*(1-U)+val((a+1)%n,b+1)*U)*V;
    }
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const u=i/w,v=j/h,idx=(i+j*w)*4;
      const alt=Math.max(0,Math.cos(v*pi)),t=alt**.57;
      const wv=1/(alt+.18)*.26;
      let q=0;
      if(v<.5){
        q=.55*field(u,wv,16)+.28*field(u,wv,32)+.12*field(u,wv,64)+.067*field(u,wv,128)+.03*field(u,wv,256);
        q=Math.max(0,Math.min(1,(q-.48)*4.8))*.83*Math.min(1,alt*7)*(1-alt*.64);
      }
      const l=Math.pow(Math.max(0,(.575*Math.cos(2*pi*u)+.446*Math.sin(2*pi*u))*Math.sin(pi*v)+.69*alt),14);
      pixels[idx]=(212-174*t)*(1-q)+q*255+l*168;
      pixels[idx+1]=(224-112*t)*(1-q)+q*253+l*105;
      pixels[idx+2]=(228-57*t)*(1-q)+q*246+l*49;
      pixels[idx+3]=255;
    }
    c.putImageData(data,0,0);
  });
  const dome=new T.Mesh(new T.SphereGeometry(165,mobile?32:48,mobile?18:28),new T.MeshBasicMaterial({map:skyMap,side:T.BackSide,fog:false,depthWrite:false}));
  dome.renderOrder=-5;scene.add(dome);
  yield 73;
  const supplies=createSupplyCases(T,scene,L,mobile);
  return {supplies,cull(){},refreshLight(){sh.needsUpdate=true},animate(t){
    for(const b of supplies)if(b.mesh.visible){b.mesh.position.y=.32+.048*Math.sin(t*2.6+b.z);b.mesh.rotation.y=t*.49}
  }};
}
function* pierGeometry({T,L,mobile,pi,half,both,rand,pick,paint,lit,unlit,plain,glow,cube,panel,tube,at,
  emit,setRot,box,cyl,face,bar,seal,fill,line,lettering,poly,grain,fade,spot,weather}){
  const Y=L.yard,r=Y.size/2;
  const colors={red:0xc04429,ocean:0x2268a0,lagoon:0x148380,ink:0x29405a,gold:0xf9a72b,ivory:0xd9d7c9};
  const steel=0x52606a,dark=0x24323d,zinc=0xbac4c8,gold=0xf6af30,black=0x151e25,white=0xf2eedc,orange=0xeb6527;
  const asphalt=lit(paint(2048,2048,(c,w,h)=>{
    const k=w/Y.size,X=x=>(x+r)*k;
    fill(c,0,0,w,h,'#818889');
    // Poured slabs with hairline cracks, patch repairs and tyre scuffs.
    for(let i=0;i<9;i++)for(let j=0;j<9;j++){
      const x=i*w/9,y=j*h/9,n=w/9;
      fill(c,x,y,n,n,pick(['#2e394213','#f5ebda0d','#ffffff09','#41403d17']));
      fill(c,x,y,1.6,n,'#29303b9c');fill(c,x,y,n,1.4,'#323d4080');
      fill(c,x+1.7,y+1.7,n,.95,'#f2f2f270');fill(c,x+1.7,y+1.7,.93,n,'#fff4');
      if(rand()<.52){
        let a=x,b=y+n*rand();
        for(let t=0;t<15;t++){
          const u=a+rand()*10,v=b+rand()*17-8;
          line(c,a,b,u,v,.45+rand()*1.2,'#22251d83');a=u;b=v;
        }
      }
    }
    for(let i=0;i<670;i++){
      const x=rand()*w,y=rand()*h,s=rand()**2*118+4;
      spot(c,x,y,s,s*(.45+rand()),pick(['#241b1826','#37404428','#2b1a091c','#ebe2c020']));
    }
    for(let i=0;i<78;i++){
      c.save();c.translate(rand()*w,rand()*h);c.rotate(pi/2*Math.floor(rand()*4)+rand()*.4);
      c.beginPath();c.moveTo(0,0);c.bezierCurveTo(0,150,0,250,rand()*240-120,340);
      c.lineWidth=15;c.strokeStyle='#1720211a';c.stroke();
      c.lineWidth=7;c.setLineDash([4,1.8]);c.strokeStyle='#20252a27';c.stroke();c.restore();
    }
    const yellow='#ffc443',cream='#ece4cc';
    for(const a of [0,pi]){
      c.save();c.translate(w/2,h/2);c.rotate(a);c.scale(k,k);
      for(const d of [-1,1]){
        fill(c,14.96*d,-9,.105,18,yellow);
        fill(c,15.22*d,-9,.052,18,yellow);
      }
      fill(c,-15.28,14.14,13.41,.13,cream);
      fill(c,-2,10.64,.13,3.51,cream);
      fill(c,4.82,12.25,9.31,.12,cream);
      fill(c,4.82,12.25,.12,3.68,cream);
      for(let i=0;i<9;i++)fill(c,-7.1+i*1.73,2.58,.89,.12,yellow);
      for(let i=0;i<9;i++)fill(c,1.14,i*.9+3.77,.11,.46,cream);
      for(let i=0;i<13;i++){
        const x=-1.16+i*.41;
        poly(c,[[x,11.36],[x+.18,11.36],[x+.55,11.98],[x+.37,11.98]],yellow);
      }
      for(const [x,z] of [[.06,9.14],[10.54,8.94],[-15.99,14.85]]){
        poly(c,[[x-.49,z],[x,z-.67],[x+.49,z],[x+.165,z-.14],[x+.165,z+.71],[x-.165,z+.71],[x-.165,z-.14]],cream);
      }
      c.restore();
    }
    for(const [x,z,num,a] of [[-5,15.79,'S  07',0],[5,-15.79,'N  07',pi],[10.24,1.03,'B2',half],[-10.24,-1.03,'B1',-half]]){
      c.save();c.translate(X(x),X(z));c.rotate(a);c.scale(.79,1);lettering(c,num,0,33,84,'#fff3d7b4','center');c.restore();
    }
    for(let i=0;i<55000;i++)fill(c,rand()*w,rand()*h,rand()*3.3+.3,rand()*2.1+.2,pick(['#585c606b','#25272761','#dddad55b','#585e6980']));
    // Contact shadow falloff is baked independently of the cast shadow pass.
    for(const b of [...Y.containers.filter(u=>!u.base),...Y.cargo,...Y.trucks.map(t=>({...t,w:3.2,d:1.62}))]){
      for(const [dist,alpha] of [[.12,.74],[.41,.50],[.92,.25]]){
        const x=X(b.x-b.w/2),y=X(b.z-b.d/2),a=k*b.w,d=k*b.d;
        c.save();c.shadowColor='rgba(9,13,23,'+alpha+')';c.shadowBlur=k*dist;
        if(b.open){
          if(!b.axis)for(let z of [y,y+d-7])fill(c,x,z,a,7,'#242c34');
          else for(let u of [x,x+a-7])fill(c,u,y,7,d,'#242c34');
        }else fill(c,x+1,y+1,a-2,d-2,'#31343a');
        c.restore();
      }
    }
    for(const a of [0,half,pi,3*half]){
      c.save();c.translate(w/2,h/2);c.rotate(a);c.translate(-w/2,-h/2);
      fade(c,0,0,w,k*.9,'#17212999','#19232e00');
      for(const q of [.27,.73]){
        const x=w*q-68;
        fill(c,x,29,136,23,'#33383e');fill(c,x+2,31,132,18,'#686b69');
        for(let i=0;i<32;i++)fill(c,x+5+i*4,33,2,14,'#1a2427');
      }
      c.restore();
    }
    grain(c,w,h,42);
  }));
  face(0,0,0,Y.size,Y.size,asphalt,0,-half);
  seal('Apron',false);
  yield 27;
  const warning=lit(paint(512,64,(c,w,h)=>{
    fill(c,0,0,w,h,'#ffc040');
    for(let x=-64;x<=w;x+=64)poly(c,[[x,0],[x+33,0],[x+1,h],[x-32,h]],'#1d2427');
    weather(c,w,h,148);grain(c,w,h,21);
  },true));
  const rust=lit(paint(384,384,(c,w,h)=>{
    fill(c,0,0,w,h,'#ededeb');weather(c,w,h,540);grain(c,w,h,32);
  },true));
  const floorBoards=lit(paint(1024,256,(c,w,h)=>{
    fill(c,0,0,w,h,'#685746');
    for(let i=0;i<10;i++){
      const x=w*i/10;
      fill(c,x,0,w/10,h,pick(['#24262a24','#f8e3bd16','#35211422']));
      fill(c,x,0,2,h,'#21242c');fill(c,x+2,0,1,h,'#eadfb859');
      for(let j=0;j<40;j++)fill(c,x+rand()*96,rand()*h,1+rand(),rand()*230,pick(['#cfb49b32','#140c0233']));
    }
    for(let z of [16,h-22]){
      fill(c,0,z,w,6,'#d9ad65');
      for(let x=0;x<w;x+=62)fill(c,x,z,22,6,'#302e2a');
    }
    fade(c,0,0,w,86,'#1b1922d9','#14151a00');fade(c,0,h-86,w,86,'#10151900','#1b1922d9');
    grain(c,w,h,32);
  }));
  function emblem(c,x,y,d,col){
    c.save();c.translate(x,y);c.scale(d/100,d/100);
    for(let i=0;i<3;i++){
      const t=i*24;poly(c,[[t,74],[t+21,26],[t+41,26],[t+20,74]],col);
    }c.restore();
  }
  // The atlas is applied across real steel folds, including the lettering.
  const skins={};
  for(const [key,col] of Object.entries(colors)){
    const i={red:1,ocean:0,lagoon:2,ink:0,gold:3,ivory:2}[key];
    const name=['TIDELINE','VECTOR','NORTHSTAR','PIER 07'][i];
    skins[key]=lit(paint(1024,320,(c,w,h)=>{
    fill(c,0,0,w,h,'#'+col.toString(16));
    const ink=i===2&&key==='ivory'?'#122941':'#fffff6';
    if(i===2){
      fill(c,0,122,w,10,ink);fill(c,0,140,w,3,ink);
      poly(c,[[198,184],[226,60],[255,185],[281,118],[365,218],[175,218]],ink);
      lettering(c,name,378,220,68,ink);
    }else{

      // Bright paint against a slightly darker field keeps the type legible.
      if(i===3){
        fill(c,235,76,523,174,'#162b3b');lettering(c,name,498,211,124,ink,'center');
      }else{
        emblem(c,123,69,144,ink);
        lettering(c,name,277,169,i===1?94:83,ink);
        lettering(c,i===0?'PACIFIC  /  INTERMODAL':'F R E I G H T    S Y S T E M S',277,200,17,'#dce4e7');
      }
    }
    lettering(c,'O C U   208  557  7',967,56,15,ink,'right','monospace');
    lettering(c,'22 G1',967,74,14,ink,'right','monospace');
    fill(c,880,212,75,55,'#ffcf57');lettering(c,'CAUTION',917,230,12,'#1f2428','center');
    lettering(c,'HIGH CUBE',917,249,10,'#1f2428','center');
    fade(c,0,0,w,56,'#26282b82','#2b282200');fade(c,0,h-85,w,85,'#342c2200','#3e2519a8');
    weather(c,w,h,2130);grain(c,w,h,25);
  }));
  }
  yield 39;
  const doorCard=lit(paint(256,384,(c,w,h)=>{
    fill(c,0,0,w,h,'#1d3346');
    for(const [i,v] of ['OCN  27','604 128','42 G1'].entries())lettering(c,v,32,53+i*44,40,'#faf7ea','left','monospace');
    fill(c,30,170,196,3,'#b2ced3');
    for(const [i,v] of ['GROSS  30 480','TARE    2 220','CU.M.   33.2'].entries())
      lettering(c,v,31,210+i*27,24,'#e9edf1','left','monospace');
    fill(c,33,294,188,61,'#ffd155');lettering(c,'H E A V Y',128,334,26,'#141e22','center');
    weather(c,w,h,158);
  }));
  const diamond=lit(paint(128,128,(c,w,h)=>{
    fill(c,0,0,w,h,'#fffdf1');fill(c,6,6,116,116,'#13232b');fill(c,10,10,108,108,'#ef8e29');
    c.translate(64,64);c.rotate(pi/4);lettering(c,'!',0,24,74,'#253440','center');
  }));
  const corrugated=new Map();
  function sheet(len){
    if(corrugated.has(len))return corrugated.get(len);
    const g=new T.BufferGeometry(),pos=[],uv=[],turns=Math.round(len/.305);
    for(let i=0;i<turns;i++){
      const path=[[0,0],[.32,0],[.46,.045],[.86,.045],[1,0]];
      for(let j=1;j<path.length;j++){
        const a=path[j-1],b=path[j];
        for(const [k,y] of [[a,0],[b,0],[b,1],[a,0],[b,1],[a,1]]){
          const t=(i+k[0])/turns;
          pos.push((t-.5)*len,y-.5,k[1]);uv.push(t,y);
        }
      }
    }
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.computeVertexNormals();corrugated.set(len,g);return g;
  }
  const tips=lit(paint(128,64,(c,w,h)=>{
    fill(c,0,0,w,h,'#ebad29');fill(c,8,10,112,44,'#152c3c');
    line(c,32,32,96,32,5,'#d6f5f1');
    for(const k of both)poly(c,[[64+19*k,17],[64+46*k,32],[64+19*k,47]],'#d6f5f1');
  }));
  const dim=new T.Color(),under=new T.Color();
  for(const u of Y.containers)at(u.x,u.base,u.z,u.axis?half:0,()=>{
    const {len,open,tone}=u,W=Y.width/2,H=Y.height,A=len/2,c=colors[tone];
    const edge=dim.set(c).multiplyScalar(.69),inside=under.set(c).multiplyScalar(.51);
    if(!open)box(0,H/2,0,len-.23,H-.22,2*W-.18,c);
    else face(0,.009,0,len,2*W-.22,floorBoards,0,-half);
    for(const side of both)at(0,0,0,side<0?pi:0,()=>{
      setRot();emit(sheet(len-.24),0,H/2,W-.083,1,H-.2,1,0xffffff,skins[tone]);
      if(open){
        setRot(pi);emit(sheet(len-.21),0,H/2,W-.112,1,H-.23,1,inside,rust);
        for(let i=1;i<len/3;i++)box(-A+3*i,1.22,W-.138,.075,2.44,.057,edge);
        for(let y of [.084,H-.15])box(0,y,W-.13,len,.11,.086,dark);
        for(const k of both)face((A-.54)*k,1.57,W-.175,.7,.35,tips,pi,0);
      }
      for(let y of [.078,H-.079]){
        box(0,y,W-.065,len-.16,.155,.13,edge,rust);
        box(0,y+.044,W+.003,len-.18,.02,.012,c);
      }
      for(const k of both){
        const x=k*(A-.074);
        box(x,H/2,W-.077,.147,H-.22,.15,c,rust);
        box(x-k*.084,H/2,W-.043,.034,H-.22,.039,edge);
        for(let y of [.082,H-.082]){
          box(x,y,W-.089,.173,.164,.178,edge);
          box(x,y,W+.002,.075,.057,.009,black);
          box(k*(A+.013),y,W-.086,.008,.057,.083,black);
        }
        box(k*(A-.27),.08,W+.004,.22,.052,.009,k<0?white:orange,glow);
        face(k*(A-.38),H-.079,W+.003,.38,.114,warning);
      }
      at(A,0,0,half,()=>{
        for(const y of [.076,H-.076])if(!open||y>1)box(0,y,-.058,2*W-.29,.15,.125,edge,rust);
        if(open){
          box(0,H-.105,.01,2.15,.117,.033,black);
          face(0,H-.105,.029,2.14,.107,warning,0,0,0xffffff,2);
          for(let k of both){
            box(k*(W-.078),H/2,.003,.062,1.41,.02,dark);
            box(k*(W-.078),1.38,.016,.036,1.22,.01,0xffdf8d,glow);
          }
          return;
        }
        box(0,H/2,-.077,W*2-.27,H-.29,.05,black);
        for(const k of both){
          const x=k*.556;
          box(x,H/2,-.058,1.085,H-.35,.05,c,rust);
          for(let n=0;n<5;n++)box(x,.39+n*.45,-.025,.99,.29,.045,c,rust);
          for(let p of both){
            const sx=x+p*.34;
            cyl(sx,1.3,.031,.023,2.33,zinc);
            for(let y of [.32,1.28,2.28]){
              box(sx,y,.021,.087,.077,.07,steel);
              if(!mobile)box(sx,y+.018,.061,.093,.022,.016,zinc);
            }
            box(sx-p*.114,.88,.068,.278,.041,.044,zinc);
            box(sx-p*.184,.88,.096,.095,.067,.027,black);
          }
          for(let y of [.43,1.14,1.82,2.25]){
            box(k*1.095,y,.015,.202,.069,.045,steel);
            cyl(k*1.139,y,.039,.041,.144,zinc);
          }
        }
        face(.546,1.824,.008,.535,.78,doorCard);
        at(-.547,1.83,.024,0,()=>{setRot(0,0,pi/4);emit(panel,0,0,0,.32,.32,1,0xffffff,diamond)});
      });
    });
    box(0,H-.092,0,len-.19,.121,2*W-.18,inside,rust);
    setRot(0,-half);emit(sheet(len-.23),0,H-.052,0,1,2*W-.21,1,c,rust);
    if(open){
      for(let k of [-1,0,1]){
        box((A-.7)*k,H-.165,0,.15,.053,1.45,dark);
        box((A-.7)*k,H-.191,0,.091,.01,1.29,0xfff1ce,glow);
      }
    }
  });
  seal('Freight');
  yield 48;
  const boards=lit(paint(512,256,(c,w,h)=>{
    fill(c,0,0,w,h,'#c89d71');
    for(let z=0;z<h;z+=32){
      fill(c,0,z,w,32,pick(['#7943224b','#f6c88a42','#512f223c']));
      for(let j=0;j<64;j++)fill(c,rand()*w,z+rand()*32,rand()*135,rand()*1.1,pick(['#51240361','#efd8ae71']));
      fill(c,0,z,w,2,'#392b1d');fill(c,0,z+2,w,1,'#e7c48c');
      for(let x of [13,w-15])fill(c,x,z+14,3,3,'#58412e');
    }
    fade(c,0,0,w,26,'#462815b5','#54311a00');fade(c,0,203,w,53,'#43281700','#341d10ca');
    grain(c,w,h,29);
  }));
  const tarp=lit(paint(384,320,(c,w,h)=>{
    fill(c,0,0,w,h,'#adc1bd');
    for(let i=0;i<64;i++){
      const x=rand()*w,y=rand()<.5?0:h;
      poly(c,[[x,y],[x-22+rand()*44,rand()*h],[x+rand()*12,y]],pick(['#f6eee13b','#33434b37','#28424d19']));
    }
    fade(c,0,0,w,25,'#ffffff5a','#fdf2df00');fade(c,0,223,w,97,'#10243200','#1b25289c');
    fade(c,0,0,45,h,'#14323880','#27454400',true);fade(c,w-40,0,40,h,'#19334100','#11232c80',true);
    grain(c,w,h,41);
  }));
  const frag=lit(paint(224,128,(c,w,h)=>{
    fill(c,0,0,w,h,'#e7dfc8');
    for(let x=6;x<134;x+=6)fill(c,x,56,1+rand()*4,53,'#232626');
    lettering(c,'CARGO  07',10,39,28,'#1f2f3a');
    for(let x of [167,199]){
      poly(c,[[x-11,46],[x,22],[x+11,46]],'#171f26');fill(c,x-4,44,8,46,'#171f26');
    }
    fill(c,147,95,69,9,'#171f26');weather(c,w,h,120);
  }));
  for(const [i,b] of Y.cargo.entries())at(b.x,0,b.z,0,()=>{
    const {h,w,d,style}=b,y=h-.18;
    const wood=style==='timber',timber=0xae8151;
    for(const s of [-1,0,1])box(s*(w/2-.106),.074,0,.158,.135,d,timber,rust);
    for(let j=0;j<5;j++)box(0,.149,(j-2)*d/5,w,.056,d/5-.024,0xd0aa70,rust);
    if(style==='drums'){
      for(const a of both)for(const f of both){
        const x=a*w*.237,z=f*d*.237,radius=Math.min(d,w)*.223;
        cyl(x,.18+y/2,z,radius,y-.03,a*f<0?0xa94326:0x2c5766,rust);
        for(let t of [.015,.318,.64,.976])cyl(x,.18+y*t,z,radius+.015,.028,steel);
        cyl(x,.18+y*.494,z,radius+.005,.109,white);
        cyl(x+radius*.53,h-.01,z,.056,.019,black);
      }
      return;
    }
    const col=wood?0xffffff:i%3===0?0x608598:0x8e9f73;
    box(0,.18+y/2,0,w-.048,y-.035,d-.048,col,wood?boards:tarp);
    for(const a of both){
      if(wood){
        for(const p of both)box((w/2-.07)*p,.18+y/2,(d/2-.07)*a,.127,y-.01,.125,timber,rust);
        for(const yy of [.25,h-.082])box(0,yy,(d/2-.05)*a,w-.04,.128,.102,timber,rust);
        bar(-w/2+.09,.29,(d/2-.027)*a,w/2-.09,h-.146,(d/2-.027)*a,.108,0xd8b27d,rust,.063);
      }
      for(const yaw of [0,half])at(0,0,0,yaw,()=>{
        const len=yaw?d:w,side=(yaw?w:d)/2;
        box(a*len*.314,h/2,0,.061,h-.009,side*2+.01,wood?dark:0x24322c);
        box(a*len*.314,h/2+.06,side+.012,.077,.12,.026,zinc);
        face(0,h*.62,a*(side+.012),Math.min(.43,len*.28),Math.min(.255,y*.32),frag,a<0?pi:0);
      });
    }
  });
  const tire=0x202328;
  for(const t of Y.trucks)at(t.x,0,t.z,t.sign<0?pi:0,()=>{
    // A counterweight, steps, overhead cage, instrument panel and twin
    // lifting rails. Forks terminate underneath the strapped timber load.
    box(0,.41,0,2.91,.44,1.39,dark);
    box(-.96,.82,0,1.064,.72,1.53,gold,rust);
    box(-1.45,.72,0,.17,.57,1.44,dark);
    box(.917,.785,0,.99,.58,1.48,gold,rust);
    box(0,.625,0,1.7,.16,1.55,black);
    box(.23,2.292,0,1.7,.116,1.51,gold,rust);
    box(-.299,2.4,.445,.2,.104,.195,black);
    cyl(-.299,2.51,.445,.071,.14,orange,glow);
    box(-.146,.878,0,.59,.166,.64,tire);box(-.38,1.133,0,.13,.57,.627,tire,plain,0,0,.13);
    bar(.83,.87,0,.52,1.34,0,.061,black);cyl(.52,1.34,0,.202,.046,black,plain,0,.71);
    for(let j=0;j<6;j++)box(-1.545,.554+j*.064,0,.023,.035,.92,steel);
    for(let a of both){
      for(let k of both){
        const x=.23+k*.75,z=a*.68;
        box(x,1.643,z,.092,1.316,.095,dark);
        box(.23,2.18,z,1.55,.074,.082,black);
        box(1.03,2.252,a*.58,.12,.15,.237,white,glow);
        const X=k*1.019,Z=a*.653,R=k>0?.418:.36;
        cyl(X,R,Z,R,.332,tire,plain,half);
        cyl(X,R,Z+a*.165,R*.668,.03,steel,plain,half);
        cyl(X,R,Z+a*.19,R*.492,.056,gold,plain,half);
        cyl(X,R,Z+a*.223,R*.232,.033,dark,plain,half);
        for(let j=0;j<6;j++){
          const t=j*pi/3;
          cyl(X+Math.cos(t)*.133,R+Math.sin(t)*.133,Z+a*.221,.016,.03,black,plain,half);
        }
        box(X,R*2+.04,a*.67,.88,.106,.35,gold,rust);
      }
      box(1.59,1.44,a*.575,.18,2.56,.158,black);
      cyl(1.7,1.37,a*.48,.052,2.334,zinc);
      box(2.42,.105,a*.472,1.48,.07,.153,steel);
      face(-.926,1.014,a*.776,.78,.126,warning,a<0?pi:0);
      box(-1.53,1.048,a*.557,.083,.113,.226,0xff3c19,glow);
    }
    for(let y of [.26,1.343,2.618])box(1.62,y,0,.17,.126,1.34,dark);
  });
  seal('Cargo and equipment');
  yield 55;
  const chain=lit(paint(256,256,(c,w,h)=>{
    for(let i=-10;i<20;i++)for(const s of both){
      const x=i*w/10;
      line(c,x,0,x+s*w,h,3.54,'#202f36');line(c,x+1,0,x+1+s*w,h,1.01,'#a6adb0');
    }
  },true),{alphaTest:.36,side:T.DoubleSide});
  const shutter=lit(paint(512,256,(c,w,h)=>{
    for(let j=0;j<16;j++){
      fill(c,0,j*16,w,16,'#405364');fade(c,0,j*16,w,16,'#131e29','#798890');
      fill(c,0,j*16,w,1,'#141e29');
    }
    fade(c,0,0,w,h,'#10181d53','#313e4479');weather(c,w,h,760);grain(c,w,h,14);
  }));
  const signs=['南闸','北闸','东栈道','西栈道'].map((name,i)=>lit(paint(768,224,(c,w,h)=>{
    const col=['#df5d23','#1977a2','#137577','#137577'][i];
    fill(c,0,0,w,h,'#14242f');fill(c,7,7,w-14,h-14,col);
    fill(c,212,7,w-219,h-14,'#13283a');
    lettering(c,['S','N','E','W'][i],107,178,178,'white','center');
    lettering(c,name,255,122,98,'#fff6df','left','Microsoft YaHei');
    lettering(c,['SOUTH   /   GATE 01','NORTH   /   GATE 02','EAST   /   QUAY 03','WEST   /   QUAY 04'][i],259,182,32,'#c6dbe4');
    for(let j=0;j<3;j++)poly(c,[[620+j*34,70],[645+j*34,70],[602+j*34,128],[577+j*34,128]],col);
    weather(c,w,h,348);
  })));
  const danger=lit(paint(384,224,(c,w,h)=>{
    fill(c,0,0,w,h,'#1e252a');fill(c,7,7,370,210,'#ffd14f');
    poly(c,[[47,128],[93,37],[139,128]],'#171c23');
    lettering(c,'!',93,116,64,'#ffd14f','center');
    lettering(c,'RESTRICTED',159,74,30,'#192129');lettering(c,'AREA   /  07',161,111,29,'#192129');
    fill(c,25,147,334,49,'#132636');lettering(c,'NO   ENTRY',192,183,32,'#e7e3cf','center');
    weather(c,w,h,345);
  }));
  for(const [i,a] of [pi,0,-half,half].entries())at(-Math.sin(a)*r,0,-Math.cos(a)*r,a,()=>{
    const gx=i===0?-8.5:i===1?8.5:0;
    box(0,.41,-.12,36.08,.82,.24,0x828a86,rust);
    box(0,.87,-.116,36.04,.096,.26,0xadb0aa,rust);
    face(0,2.253,-.092,36,2.72,chain,0,0,0xffffff,18,1.36);
    for(let x=-18;x<=18;x+=3){
      box(x,2,-.08,.089,3.92,.115,steel);
      box(x,.88,-.054,.145,.21,.132,zinc);
      bar(x,3.62,-.08,x,4.53,-.5,.059,dark);
    }
    for(const y of [1,3.61])box(0,y,-.08,36,.077,.081,zinc);
    for(let j=1;j<=3;j++)box(0,3.62+j*.293,-.08-j*.131,36,.02,.022,dark);
    for(const k of both){
      face(k*11,.58,.01,12,.157,warning,0,0,0xffffff,6);
      face(k*5.14,2,.021,1.33,.78,danger);
      box(k*5.14,.43,.019,.07,.81,.044,white);
    }
    box(gx,2.125,-.167,6,4.25,.21,dark);
    face(gx,2.11,.012,5.7,4.12,shutter);
    for(let k of both){
      box(gx+k*2.93,2.154,-.072,.224,4.308,.294,steel);
      face(gx+k*2.93,1.32,.081,.194,2.2,warning);
      box(gx+k*1.89,2.3,.031,.16,4.38,.16,dark);
    }
    box(gx,4.289,.025,6.21,.208,.266,steel);
    box(gx,3.514,.1,4.44,1.315,.118,dark);
    face(gx,3.51,.164,4.38,1.285,signs[i]);
    box(gx,4.193,.142,4.57,.07,.27,black);
    box(gx,4.154,.245,4.14,.026,.036,0xffefbf,glow);
  });
  // The orange travelling bridge spans the complete pier. The hoist is
  // outside the movement envelope, connected to the single suspended unit.
  function truss(ax,ay,az,bx,by,bz,h,n,width,tone){
    for(let j of [0,1])bar(ax,ay+j*h,az,bx,by+j*h,bz,width,tone);
    const p=i=>[ax+(bx-ax)*i/n,ay+(by-ay)*i/n,bz*i/n+az*(1-i/n)];
    for(let i=0;i<n;i++){
      const [x,y,z]=p(i),[u,v,w]=p(i+1);
      bar(x,y+(i%2)*h,z,u,v+((i+1)%2)*h,w,width*.55,tone);
      if(i%2===0)bar(x,y,z,x,y+h,z,width*.4,tone);
    }
  }
  const bridgeSign=lit(paint(768,160,(c,w,h)=>{
    fill(c,0,0,w,h,'#152737');emblem(c,21,2,158,'#ffab35');
    lettering(c,'P I E R    0 7',170,112,78,'white');
    fill(c,567,13,183,134,'#f4ad38');lettering(c,'32 T',658,108,73,'#12232a','center');weather(c,w,h,240);
  }));
  for(const a of [0,pi])at(0,0,0,a,()=>{
    for(let k of both){
      const z=k*4.81;
      box(20.7,1.07,z,2.33,2.14,2.86,dark);
      bar(20.7,1.9,z,20.7,14.86,k*1.37,1.15,orange,rust);
      bar(20.05,1.9,z,20.05,14.86,k*1.37,.127,white);
      box(20.71,1.44,z,2.48,.92,3.02,gold);
    }
    box(20.7,7.2,0,1.02,.72,6.82,orange);
    box(20.7,14.5,0,2.38,1.53,5.77,orange);
    box(0,14.9,1.58,46.2,1.38,.69,orange,rust);
    for(const y of [14.21,15.57])box(0,y,1.58,46.41,.116,.86,0x9c3723);
    truss(-23,15.72,1.66,23,15.72,1.66,.88,32,.084,orange);
    face(0,14.88,1.944,5.88,1.226,bridgeSign);
    for(let j=-11;j<=11;j++)if(Math.abs(j)>1)box(j*2,14.93,1.95,.06,1.29,.095,0xb6451f);
    for(let k of both){
      const x=k*2.81;
      bar(x,10.71,1.04,x,14.22,1.13,.037,black);
      bar(x,10.71,1.04,k*1.52,14.22,1.13,.034,black);
      box(x,10.656,1.088,.35,.3,.38,black);
      box(x,10.753,1.088,.31,.124,.32,orange);
    }
    box(0,10.63,1.017,5.73,.218,.18,dark);
    face(0,10.635,1.112,4.62,.171,warning,0,0,0xffffff,3);
  });
  for(let j=-11;j<=11;j++)box(j*2,14.44,0,.165,.23,3.26,steel);
  box(0,14.039,0,7.16,.61,3.94,0xe3a32c,rust);
  box(-8,13.25,.48,2.14,2.17,2.46,gold);
  box(-8,13.51,.48,2.19,1.275,2.5,0x264150);
  box(-8,13.54,.48,.113,1.34,2.58,steel);
  seal('Quay and lifting bridge');
  yield 62;
  // Beyond the safety fence, the water, vessels, luffing cranes and
  // customs warehouses give each compass direction its own silhouette.
  box(0,-.39,0,41,.69,44,0x6a726e);
  const bay=lit(paint(512,512,(c,w,h)=>{
    fill(c,0,0,w,h,'#367487');
    for(let i=0;i<8000;i++){
      const x=rand()*w,y=rand()*h;
      fill(c,x,y,rand()*45,rand()*1.62,pick(['#30465687','#bcdeda5f','#e5faf56d']));
    }
  },true),{side:T.DoubleSide});
  face(0,-1.82,0,270,270,bay,0,-half,0xffffff,22,22);
  // The far ship's cargo uses one shared corrugation sheet. Flat normals
  // would otherwise turn these stacks into featureless blocks against the sky.
  const distant=lit(paint(512,208,(c,w,h)=>{
    fill(c,0,0,w,h,'#e5e5e5');
    for(let j=0;j<21;j++){
      const x=j*23+13;
      fill(c,x,10,11,h-20,'#c8c8c8');fill(c,x,10,4,h-20,'#939393');
      fill(c,x+11,10,4,h-20,'#fff');
    }
    for(const y of [5,h-8])fill(c,2,y,w-4,3,'#606060');
    for(const x of [2,w-9])fill(c,x,0,7,h,'#888');
    fill(c,436,24,49,27,'#636363');
    for(let i=0;i<3;i++)fill(c,440,28+i*6,38-i*6,3,'#fbfbfb');
    fade(c,0,h-73,w,73,'#22232600','#22232684');
  }));
  for(const a of [0,pi])at(0,0,0,a,()=>{
    box(0,-.54,-35,133,.92,33,0x6f7474);
    for(let i=0;i<14;i++){
      const x=(i-6.5)*8.92;
      box(x,2.02,-39,7.87,4.06,10,0x78898a);
      if(i<4||i>9){
        box(x,6,-37,7.85,4.6,14,0xa8aba3);
        box(x,8.5,-37,8.94,.41,14.3,0x3a4c5a);
        box(x,6.13,-29.9,7.83,1.44,.23,0x42596b);
        for(let j=-3;j<=3;j++)box(x+j,6.13,-29.72,.08,1.52,.13,white);
      }
    }
    for(let i=-5;i<=5;i++)for(let k=0,n=Math.floor(rand()*3)+1;k<n;k++){
      const x=i*6.24,z=-25.2;
      const tint=pick(Object.values(colors));
      box(x,1.27+k*2.55,z,6.12,2.5,2.43,tint,rust);
      if(mobile)face(x,1.27+k*2.55,z+1.23,6.12,2.5,distant,0,0,tint);
      else for(let j=0;j<11;j++)box(x+(j-5)*.55,1.27+k*2.55,z+1.237,.099,2.19,.065,steel);
    }
    for(let X of [-23,-13,14,23])at(X,0,-20.86,0,()=>{
      const h=13+rand()*4;
      cyl(0,h*.5,0,.129,h,steel);
      box(0,h,0,2.56,1.41,.29,dark);
      for(let x of [-.89,0,.89])for(let y of [h-.331,h+.331]){
        box(x,y,.23,.81,.57,.29,steel);
        box(x,y,.389,.67,.415,.055,0xfff6db,glow);
      }
      box(0,h+.77,0,2.67,.08,.44,dark);
    });
    // Across the quay, rows of freight on a ship with a stepped deckhouse.
    at(-39,-1.76,3,half,()=>{
      box(0,2.92,0,58,5.84,12.91,0x243f53);
      box(0,1.3,0,58.12,2.3,13.01,0xa83120);
      box(0,5.8,0,58.33,.36,13.3,0xe9e4d0);
      for(let i=-4;i<=2;i++)for(let j=0,n=1+Math.floor(rand()*3);j<n;j++){
        const tone=pick(Object.values(colors)),x=i*6.19,y=7.32+j*2.57;
        box(x,y,.8,6.09,2.52,2.39,tone,rust);
        face(x,y,2.013,6.09,2.52,distant,0,0,tone);
        if((i+j)%3===0)box(x-2.61,y+.75,2.04,.41,.2,.05,white);
      }
      for(let y of [6.44,6.94])box(0,y,6.32,57.8,.061,.07,white);
      for(let j=-14;j<=14;j++)box(j*2,6.46,6.33,.082,1.02,.097,white);
      for(let j=-5;j<=5;j++)cyl(j*5,5.23,6.46,.38,.17,dark,plain,half);
      for(let j=0;j<2;j++){
        box(-25+j*1.77,7.36,4.4,1.25,2.92,1.27,steel);
        box(-25+j*1.77,8.86,4.4,1.68,.31,1.62,orange);
      }
      box(21,10.25,0,8.3,8.6,8.89,0xe6dcd3);
      for(let y of [8.93,11.5,14.04]){
        box(21,y,0,8.79,.19,9.59,white);
        for(let j=-3;j<=3;j++){
          box(21+j,y-1,4.47,.61,.75,.15,0x1a3c51);
          box(16.84,y-1,j,.12,.75,.61,0x1a3c51);
          box(25.16,y-1,j,.12,.75,.61,0x1a3c51);
        }
        box(21,y+.66,4.71,8.64,.043,.07,steel);
        for(let j=-4;j<=4;j++)box(21+j,y+.33,4.71,.048,.66,.058,steel);
      }
      box(21,15.5,0,9.89,1.77,10.29,white);
      box(21,15.82,0,10.1,1.16,10.52,0x304f5e);
      box(21,16.5,0,10.39,.24,10.85,white);
      for(let j=-5;j<=5;j++)box(21+j,15.82,5.28,.11,1.2,.09,white);
      box(20.9,17,.1,3.22,.75,1.04,dark);
      cyl(21,19.6,0,.18,6.1,white);
      for(let y of [19.21,21.6])box(21,y,0,3.89,.146,.38,white);
      cyl(25,15,-3,1.01,6.1,0xc24332);cyl(25,18.32,-3,1.08,1.13,dark);
    });
    for(const [x,z,angle] of [[-31,-29,.31],[35,-47,-.8],[4,-63,.46]])at(x,0,z,angle,()=>{
      const col=rand()>.4?0xd5532c:0x4e727f;
      for(let a of both)for(let b of both){
        bar(a*6,.1,b*5.38,a*3,19,b*3,.91,col);
        bar(a*6,.1,b*5.38,-a*3,19,b*3,.41,col);
        bar(a*3,19,b*3,0,33,b*.92,.61,col);
        bar(.05,32.53,b*.92,20,20.07,b*1.13,.105,black);
        bar(0,32.53,b*.92,-10,20.07,b*1.13,.088,black);
      }
      box(0,18.8,0,16,1.32,7.22,col);
      box(0,32.32,0,1.24,1.3,3.17,white);
      box(-8,20,0,6.1,3.74,4.87,0xefefdf);
      box(4,17,0,3.59,2.42,3.1,0x244051);
      for(let k of both)truss(-11,19.08,k*1.23,24,19.08,k*1.23,1.76,25,.26,col);
      for(let k of both)box(15+k*.62,15,.1,.048,8,.051,black);
      box(15,10.91,.1,2.59,.56,1.59,gold);
    });
    for(let j=0;j<40;j++){
      const h=4+rand()**2*39;
      const x=(j-20)*6,z=-95-rand()*15,w=5+rand()*6;
      box(x,h/2,z,w,h,9.25,pick([0x7d9094,0x677979,0xa3a59d]));
      if(h>14){
        for(let floor=h-2;floor>8;floor-=3.1)box(x,floor,z+4.65,w-.8,1.54,.12,0x425764);
        box(x,h+.53,z,w*.61,1.09,6.8,0x6f7b7c);
        if(j%2===0)box(x,h+2,z,.13,4.4,.13,steel);
      }
    }
  });
  seal('Outer harbour',false,false);
}
