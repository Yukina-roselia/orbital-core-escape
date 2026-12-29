'use strict';
// World axes are east, up, south. Merge the static scenery once per material
// and per visibility group, including the foliage's per-vertex tint.
// A single seamless concrete atlas is shared by the three static scenes.
// Tint and texture repeat are baked per vertex instead of making a new
// canvas, material and draw call for every slab size.
let concreteAtlas;
function pavingAtlas(T){
 if(concreteAtlas)return concreteAtlas;
 const size=512,canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d'),image=ctx.createImageData(size,size),p=image.data;
 let seed=570824;const rand=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
 const fields=[4,16,64].map(s=>{
   const a=Float32Array.from({length:s*s},()=>rand()-.5);
   return (x,y)=>{
     const u=x*s/size,v=y*s/size,l=u|0,r=(l+1)%s,n=(v|0)*s,t=(n+s)%(s*s);
     return (a[n+l]*(1-u+l)+a[n+r]*(u-l))*(1-v+(v|0))+(a[t+l]*(1-u+l)+a[t+r]*(u-l))*(v-(v|0));
   };
 });
 for(let i=0;i<size*size;i++){
   const x=i%size,y=i>>9;
   const z=238+fields[0](x,y)*14+fields[1](x,y)*14+fields[2](x,y)*19+24*(rand()-.5)-((x>>8)^(y>>8))*3;
   const v=z-((x%256===0||y%256===0)?76:(x%256===1||y%256===1)?-23:0);
   p[i*4]=v;p[i*4+1]=v;p[i*4+2]=v;p[i*4+3]=255;
 }
 ctx.putImageData(image,0,0);
 for(let i=0;i<1107;i++){
   ctx.fillStyle=i%3?'#1e100720':'#fff9d94b';ctx.fillRect(rand()*size,rand()*size,rand()*2+.65,rand()*1.2+.56);
 }
 const tex=concreteAtlas=new T.CanvasTexture(canvas);
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
 return tex;
}
// Group coplanar, axis-facing triangles in compass order once. The repeated
// prefix lets a camera outside a batch skip its far faces with one contiguous
// draw, no buffer edits, extra draw calls or per-frame allocations. Sloped,
// double-sided and transparent faces always retain their original coverage.
function bindStaticIndex(T,g,indices,material,foliage){
 const p=g.attributes.position.array,n=indices.length;
 const Index=p.length/3>65535?Uint32Array:Uint16Array;
 g.computeBoundingBox();
 // Double-sided leaves cannot use the compass bins. Append a coarse grid
 // to their shared index so switching distance never uploads new geometry.
 if(foliage&&p.length/3%foliage.stride===0){
   const {stride,indices:pattern,range}=foliage,kept=p.length/3/stride*pattern.length;
   const index=new Index(n+kept);
   index.set(indices);
   for(let v=0,j=n;v<p.length/3;v+=stride){
     for(let k=0;k<pattern.length;k++)index[j++]=v+pattern[k];
   }
   g.setIndex(new T.BufferAttribute(index,1));g.setDrawRange(0,n);
   g.userData.detail={start:n,count:n,kept,range};
   return;
 }
 if(n<1250||material.transparent||material.side!==T.FrontSide){
   g.setIndex(new T.BufferAttribute(new Index(indices),1));return;
 }
 const axis=new Uint8Array(n/3),counts=[0,0,0,0,0];
 for(let i=0;i<n;i+=3){
   const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
   let d=4;
   if(p[a]===p[b]&&p[a]===p[c]){
     const f=(p[b+1]-p[a+1])*(p[c+2]-p[a+2])-(p[b+2]-p[a+2])*(p[c+1]-p[a+1]);
     d=f>0?0:2;
   }else if(p[a+2]===p[b+2]&&p[a+2]===p[c+2]){
     const f=(p[b]-p[a])*(p[c+1]-p[a+1])-(p[b+1]-p[a+1])*(p[c]-p[a]);
     d=f>0?1:3;
   }
   axis[i/3]=d;counts[d]+=3;
 }
 if(n-counts[4]<480){
   g.setIndex(new T.BufferAttribute(new Index(indices),1));return;
 }
 const starts=[0];for(const len of counts)starts.push(starts.at(-1)+len);
 const cursor=starts.slice(),index=new Index(n+starts[3]);
 for(let i=0;i<n;i+=3){
   const d=axis[i/3],j=cursor[d];cursor[d]+=3;
   index[j]=indices[i];index[j+1]=indices[i+1];index[j+2]=indices[i+2];
 }
 index.set(index.subarray(0,starts[3]),n);
 g.setIndex(new T.BufferAttribute(index,1));g.setDrawRange(0,n);
 g.userData.faces=starts;
}
// The second range shares the original vertices and keeps only the broad
// surfaces and long edges. Never replace a facade, window or physical wall.
function addFarRange(T,g,b,m){
 const count=b.i.length;
 if(count<1800||!b.keep.length||b.kept>count*.79)return;
 const indices=new g.index.array.constructor(b.kept);
 for(let i=0,j=0;i<b.keep.length;i+=2){
   for(let k=b.keep[i];k<b.keep[i+1];k++)indices[j++]=b.i[k];
 }
 const far=new T.BufferGeometry();
 far.setAttribute('position',g.attributes.position);
 bindStaticIndex(T,far,indices,m);
 const start=g.index.count,all=new indices.constructor(start+far.index.count);
 all.set(g.index.array);all.set(far.index.array,start);
 g.setIndex(new T.BufferAttribute(all,1));g.setDrawRange(0,count);
 g.userData.detail={start,count,kept:b.kept,faces:far.userData.faces};
}
function faceCamera(g,{x,z},far){
 const detail=g.userData.detail;
 const offsets=far?detail.faces:g.userData.faces,start=far?detail.start:0;
 if(!offsets){if(detail)g.setDrawRange(start,far?detail.kept:detail.count);return}
 const {min,max}=g.boundingBox;
 const u=x<min.x-.08?0:x>max.x+.08?2:-1,v=z<min.z-.08?1:z>max.z+.08?3:-1;
 if(u<0&&v<0){g.setDrawRange(start,offsets[5]);return}
 let first=u<0?v:v<0?u:Math.min(u,v),last=Math.max(u,v);
 // The non-axis triangles separate north and east. Retain the smaller bin.
 if(last-first===3){
   if(offsets[1]>offsets[4]-offsets[3])last=0;else first=3;
 }
 g.setDrawRange(start+offsets[last+1],offsets[5]-offsets[last+1]+offsets[first]);
}
function campusBuilder(T,scene,interior=null){
 const mobile=typeof document!=='undefined'&&document.documentElement?.dataset?.edition==='mobile';
 const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry(),tube=new T.CylinderGeometry(1,1,1,mobile?7:10);
 const mat=(color,opts={})=>new T.MeshLambertMaterial({color,...opts});
 const basic=mat(0xffffff,{vertexColors:true}),tiles=new Map(),groups={},batches=new Map();
 const flat=new T.MeshBasicMaterial({vertexColors:true});
 const paving=mat(0xffffff,{vertexColors:true,map:pavingAtlas(T)});
 const v=new T.Vector3(),n=new T.Vector3(),color=new T.Color(),q=new T.Quaternion(),eu=new T.Euler();
 const model=new T.Matrix4(),normal=new T.Matrix3(),unit=new T.Vector3(1,1,1);
 const pos=new T.Vector3(),size=new T.Vector3();
 const panels=new Map();
 let group,lighting,frame;
 const site=new T.Matrix4();
 function layer(id,placement){
   frame=placement;
   if(frame)site.makeRotationY(frame.yaw).setPosition(frame.ox,0,frame.oz);
   if(!groups[id]){let g=new T.Group();scene.add(g);groups[id]=g;batches.set(g,new Map())}
   group=groups[id];lighting=interior&&interior.groups.has(id)?interior.paint:null;
 }
 layer('exterior');
 function add(g,m,p,rotation,scale=unit){
   const solid=!m.isMaterial;
   const grid=solid?null:m.userData.grid;
   if(solid){color.set(m);m=basic}
   else if(grid&&!m.emissive.r&&!m.emissive.g&&!m.emissive.b){color.copy(m.color);m=paving}
   else if(!m.map&&!m.transparent&&!m.vertexColors&&m.side===T.FrontSide&&m.depthTest&&m.depthWrite&&m.opacity===1&&m.fog&&!m.alphaMap&&!m.envMap&&!m.polygonOffset){
     // A differently coloured strip of light need not cost another draw.
     if(m.isMeshBasicMaterial){color.copy(m.color);m=flat}
     else if(m.isMeshLambertMaterial&&!m.emissive.r&&!m.emissive.g&&!m.emissive.b){color.copy(m.color);m=basic}
   }
   // Only large architectural faces need intermediate samples. Their
   // shaded vertices are included in the existing static material batches.
   let shade=false;
   if(lighting&&g===cube&&(solid||m===paving)){
     const {x,y,z}=scale;
     if(Math.max(x*y,y*z,z*x)>2.5&&Math.min(x,y,z)>0){
       shade=true;
       const segments=(m===paving?.809:.583)*(mobile?.8:1);
       const u=Math.max(1,Math.round(x*segments)),v=Math.max(1,Math.round(y*segments)),w=Math.max(1,Math.round(z*segments)),key=(u*128+v)*128+w;
       if(!panels.has(key))panels.set(key,new T.BoxGeometry(1,1,1,u,v,w));
       g=panels.get(key);
     }
   }
   const batch=batches.get(group);
   if(!batch.has(m))batch.set(m,{p:[],uv:[],n:[],c:[],i:[],keep:[],kept:0});
   const b=batch.get(m),off=b.p.length/3;
   const lit=!m.isMeshBasicMaterial||m.envMap,texture=m.map||m.isShaderMaterial;
   model.compose(p,rotation,scale);
   if(frame)model.premultiply(site);
   if(lit){
     normal.getNormalMatrix(model);
     if(!g.attributes.normal)g.computeVertexNormals();
   }
   const {position,uv,normal:norm,color:tint}=g.attributes,idx=g.index;
   for(let i=0;i<position.count;i++){
     v.fromBufferAttribute(position,i).applyMatrix4(model);
     b.p.push(v.x,v.y,v.z);
     if(lit){
       n.fromBufferAttribute(norm,i).applyMatrix3(normal).normalize();
       b.n.push(n.x,n.y,n.z);
     }
     if(texture){
       if(grid&&grid.space){
         const y=Math.abs(n.y)>.6;
         b.uv.push((y||Math.abs(n.z)>.6?v.x:v.z)/grid.space,(y?-v.z:v.y)/grid.space);
       }else if(uv)b.uv.push(uv.getX(i)*(grid?grid.u*.5:1),uv.getY(i)*(grid?grid.v*.5:1));
       else b.uv.push(0,0);
     }
     if(m.vertexColors){
       if(tint)b.c.push(tint.getX(i),tint.getY(i),tint.getZ(i));
       else if(shade)lighting(v,n,color,b.c);
       else b.c.push(color.r,color.g,color.b);
     }
   }
   const start=b.i.length;
   for(let i=0;i<(idx?idx.count:position.count);i++)b.i.push(off+(idx?idx.getX(i):i));
   // The same feather texture is also used on non-grid backdrop geometry.
   if(!start)b.foliage=g.userData.foliage;
   else if(b.foliage!==g.userData.foliage)b.foliage=null;
   if(interior&&!m.transparent&&m.side===T.FrontSide){
     let x=scale.x,y=scale.y,z=scale.z;
     if(g!==cube){
       if(!g.boundingBox)g.computeBoundingBox();
       const bb=g.boundingBox;
       x*=bb.max.x-bb.min.x;y*=bb.max.y-bb.min.y;z*=bb.max.z-bb.min.z;
     }
     if(Math.max(x,y,z)>3.2||Math.max(x*y,y*z,x*z)>=.38){
       const k=b.keep.length;
       if(k&&b.keep[k-1]===start)b.keep[k-1]=b.i.length;
       else b.keep.push(start,b.i.length);
       b.kept+=b.i.length-start;
     }
   }
 }
 function flush(){
   for(const [parent,batch] of batches)for(const [m,b] of batch){
     const g=new T.BufferGeometry();
     for(const [key,a,dim] of [['position',b.p,3],['normal',b.n,3],['uv',b.uv,2],['color',b.c,3]])if(a.length)g.setAttribute(key,new T.Float32BufferAttribute(a,dim));
     bindStaticIndex(T,g,b.i,m,interior&&b.foliage);
     if(interior&&!b.foliage)addFarRange(T,g,b,m);
     g.computeBoundingSphere();const obj=new T.Mesh(g,m);
     obj.castShadow=!m.transparent&&!m.isMeshBasicMaterial;
     obj.receiveShadow=!m.isMeshBasicMaterial;
     obj.matrixAutoUpdate=false;parent.add(obj);
   }
   for(const batch of batches.values())batch.clear();
   panels.clear();lighting=null;interior=null;
 }
 function geom(g,m,x,y,z,ry,rz,rx,w,h,d){
   add(g,m,pos.set(x,y,z),q.setFromEuler(eu.set(rx,ry,rz,'YXZ')),size.set(w,h,d));
 }
 function mesh(g,m,x=0,y=0,z=0,ry=0,rz=0,rx=0){geom(g,m,x,y,z,ry,rz,rx,1,1,1)}
 // Only full, opaque, axis-aligned slabs may mask scenery. Record the
 // drawn dimensions, never collision boxes for railings, doors or glass.
 const walls=[],nearby=[];
 function box(x,y,z,w,h,d,m,ry=0,rz=0,rx=0){
   geom(cube,m,x,y,z,ry,rz,rx,w,h,d);
   if(interior&&!frame?.yaw&&h>=2.3&&Math.max(w,d)>=3&&Math.min(w,d)>.07&&
      !rx&&!ry&&!rz&&!m.transparent&&!m.alphaTest&&m.depthWrite!==false){
     if(frame){x+=frame.ox;z+=frame.oz}
     const across=w>d;
     walls.push({group,across,pos:across?z:x,depth:Math.min(w,d)*.5,
       mid:across?x:z,half:Math.max(w,d)*.5-.08,base:y-h*.5+.08,top:y+h*.5-.08,
       range:0,sign:0,left:0,right:0,low:0,high:0});
   }
 }
 function sign(x,y,z,w,h,m,ry=0){geom(plane,m,x,y,z,ry,0,0,w,h,1)}
 const up=new T.Vector3(0,1,0);
 function beam(a,b,w,m,d=w,shape=cube){
   const s=new T.Vector3(...a),e=new T.Vector3(...b),dir=e.clone().sub(s);
   add(shape,m,s.lerp(e,.5),q.setFromUnitVectors(up,dir.clone().normalize()),new T.Vector3(w,dir.length(),d));
 }
 function rod(a,b,r,m){beam(a,b,r,m,r,tube)}
 function stamp(f,w=1024,h=256,readPixels=false){
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
   f(canvas.getContext('2d',{willReadFrequently:readPixels}),w,h);
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=mobile?2:4;
   // Flat signs and floor decals have no back layer to composite.
   return new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true});
 }
 function tile(c,u=1,v=1,space=0){
   const id=[c,u,v,space].join(':');
   if(!tiles.has(id)){
     const m=mat(c,{map:pavingAtlas(T)});m.userData.grid={u,v,space};tiles.set(id,m);
   }
   return tiles.get(id);
 }
 const local=new T.Vector3(),translated=new T.Box3(),projected=[];
 // Project each solid's edges once for the current eye. Scenery checks the
 // nearby subset. Actor bounds can also be covered by more distant walls.
 function projectWalls({x,z,eye}){
   nearby.length=projected.length=0;
   if(!Number.isFinite(eye))return;
   for(const w of walls){
     if(!w.group.visible||w.group===groups.horizon)continue;
     const d=w.pos-(w.across?z:x),r=Math.abs(d),u=w.mid-(w.across?x:z);
     if(r<w.depth+.12)continue;
     w.sign=d>0?1:-1;w.range=r;
     w.left=(u-w.half)/r;w.right=(u+w.half)/r;
     w.low=(w.base-eye)/r;w.high=(w.top-eye)/r;
     projected.push(w);
     if(r<=12&&Math.abs(u)<=w.half+6||r<=60&&w.half>=4&&Math.abs(u)<=w.half+r)nearby.push(w);
   }
 }
 function covered({min,max},{x,z,eye},list=projected){
   for(const w of list){
     const front=w.across?min.z-z:min.x-x,back=w.across?max.z-z:max.x-x;
     const near=w.sign>0?front:-back;
     if(near<=w.range+.05)continue;
     const far=w.sign>0?back:-front;
     if((w.across?min.x-x:min.z-z)<w.left*(w.left>0?far:near)||
        (w.across?max.x-x:max.z-z)>w.right*(w.right<0?far:near))continue;
     if(min.y-eye>w.low*(w.low>0?far:near)&&max.y-eye<w.high*(w.high<0?far:near))return true;
   }
   return false;
 }
 function cull(f,eye,blocked,zoom=1){
   const magnification=Math.max(zoom,1),distant=(mobile?58:82)*magnification;
   // Keep full leaf detail in both sniper scopes. At lower magnification
   // use two metres of hysteresis to avoid flicker near the transition.
   const plantZoom=magnification>=3.5?Infinity:magnification;
   if(walls.length)projectWalls(eye);
   for(const parent of batches.keys()){
     if(!parent.visible||parent===groups.horizon)continue;
     const delta=parent.position,offset=delta.x||delta.y||delta.z;
     local.copy(eye).sub(delta);
     for(const mesh of parent.children){
       const g=mesh.geometry;
       const box=offset?translated.copy(g.boundingBox).translate(delta):g.boundingBox;
       mesh.visible=f.intersectsBox(box)&&(!blocked||!blocked(box))&&(!nearby.length||!covered(box,eye,nearby));
       if(mesh.visible){
         const detail=g.userData.detail;
         const far=detail&&box.distanceToPoint(eye)>(detail.range?
           detail.range*plantZoom+(g.drawRange.start===0?2:0):distant);
         faceCamera(g,local,far);
       }
     }
   }
 }
 return {T,mobile,mat,layer,groups,flush,cull,covered,box,sign,beam,rod,mesh,stamp,tile};
}

// Printed ceramic dot band on the inner face of observation glass.
function privacyBand(K){
 const m=K.stamp((c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);
   g.addColorStop(0,'#d7f7ff00');g.addColorStop(.48,'#b8e4f220');g.addColorStop(1,'#d7f7ff00');
   c.fillStyle=g;c.fillRect(0,0,w,h);c.strokeStyle='#c1ecff4a';c.lineWidth=1.7;
   for(let y=0;y<5;y++)for(let x=0;x<=7;x++){
     const a=x*84-(y%2)*42,b=y*42+2;
     c.beginPath();c.moveTo(a,b);c.lineTo(a-42,b+42);c.lineTo(a,b+84);
     c.lineTo(a+42,b+42);c.closePath();c.stroke();
     c.fillStyle='#e2f9ff56';c.fillRect(a-2,b-2,4,4);
   }
   for(const y of [10,h-10]){c.fillStyle='#b4d8df4a';c.fillRect(0,y,w,2)}
 },504,170);
 return m;
}
function campusSky(K,scene){
 const {T,mesh,mat}=K;
 const sky=new T.Mesh(new T.SphereGeometry(305,35,24),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 dir;
   float hash(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
   float noise(vec2 p){vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);return mix(mix(hash(i),hash(i+vec2(1.,0.)),a.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),a.x),a.y);}
   void main(){
     vec3 d=normalize(dir);float t=max(d.y,0.);
     vec3 col=mix(vec3(1.,.918,.83),vec3(.255,.519,.84),smoothstep(-.16,.57,t));col=mix(col,vec3(.108,.276,.595),smoothstep(.25,1.,t));
     vec2 uv=d.xz/(.16+t)*vec2(3.7,6.2);float cloud=noise(uv)*.59+noise(uv*2.04)*.26+noise(uv*5.)*.15;
     col=mix(col,vec3(.999,.97,.95),.64*smoothstep(.54,.87,cloud)*smoothstep(.0,.23,t));
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
   }`
 }));sky.renderOrder=100;scene.add(sky);
 scene.fog=new T.FogExp2('#f7ece3',.006);
 let seed=31,random=()=>(seed=Math.imul(seed,48271)>>>0)/4294967296;
 for(let j=0;j<2;j++){
   const g=new T.BufferGeometry(),p=[],idx=[],N=240;
   for(let i=0;i<=N;i++){
     const a=i*2*Math.PI/N;
     const height=18+7*j+6*Math.sin(9*a+j)+4*Math.cos(15*a)+Math.sin(36*a)*2+random()*3;
     for(let k=0;k<6;k++){
       const r=92+38*j+k*10+random()*5;
       p.push(r*Math.sin(a),(height+random()*3)*k*.2-2,r*Math.cos(a));
       if(i&&k){const n=i*6+k;idx.push(n-7,n-1,n,n-7,n,n-6)}
     }
   }
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);
   mesh(g,mat(j?'#c4a789':'#cca779',{side:T.DoubleSide,flatShading:true}));
 }
 return sky;
}

// The bridge contains the glass and the furnished rooms. The courtyard,
// skyline and the executive exterior live only in the walkable world.
function createWestLink(T,renderer,passage){
 const scene=new T.Scene(),K=campusBuilder(T,scene),G=createGardens(K);
 const hemi=new T.HemisphereLight(0xfffaff,0xc9caca,1.14);
 const sun=new T.DirectionalLight(0xffeed7,.86);
 sun.position.set(-51,68,38);
 const entry=new T.PointLight(0xcceeff,6,6,1.83);
 const wallLamp=new T.PointLight(0x68ff90,1.25,2.1,1.6);
 const orange=new T.PointLight(0xffd582,12,9,1.6);
 const ambient=new T.PointLight(0xbedfff,15,11,1.65);
 const lab=new T.PointLight(0xffdb98,21,11,1.75);
 entry.position.set(-21,2.84,-8.51);wallLamp.position.set(-20.1,.27,-5.9);
 orange.position.set(-17.55,2.01,-19.39);lab.position.set(-21.6,2.9,-28.3);
 scene.add(sun,hemi,entry,wallLamp,orange,ambient,lab);
 K.layer('bridge');buildSkywalk(K,passage);
 K.box(-19.13,15.4,-4.7,.18,4,1.5,'#abb3b5');
 K.box(-19.14,16.99,-6.57,.21,.79,4.84,'#a5acae');
 K.layer('lab');
 const basinClock=buildBuoyancy(K,G);
 K.flush();
 const groups=K.groups;
 for(const group of [groups.bridge,groups.vestibule,groups.lab,groups.labStairs,groups.tanks])
   group.position.y=-13.4;
 // Keep the spawn hall and vestibule on both sides of the doorway.
 // The office behind them only disappears after the bend blocks its view.
 const inGallery=p=>p.x< -14&&p.z< -13.25||p.x<=-23;
 const officeDoor=new T.Box3(new T.Vector3(-12.6,-.1,-9.2),new T.Vector3(-11.3,3.5,-3.9));
 function visibleLayers(frustum,p){
   if(p.x<=-23||p.y< -3)return 1;
   if(inGallery(p))return 5;
   if(p.x< -12.6&&!frustum.intersectsBox(officeDoor))return 5;
   return 7;
 }
 const smooth=(x,l,r)=>T.MathUtils.smoothstep(x,l,r);
 const liftEnd=new T.Box3(new T.Vector3(-36.5,-10.8,-35.6),new T.Vector3(-35.45,-6.15,-31.55));
 const foyerShell=new T.Box3(new T.Vector3(-50.4,-10.8,-45),new T.Vector3(-35.43,-1.3,-21.08));
 const upperEnd=new T.Box3(new T.Vector3(-36.6,-6,-32.6),new T.Vector3(-29.4,4,-31.4));
 const poolSide=new T.Box3(new T.Vector3(-47.13,-11,-28.44),new T.Vector3(-45.36,-1,-20.87));
 const walkway=new T.Box3(new T.Vector3(-36.6,-.45,-32.3),new T.Vector3(-18.85,4.35,-14.3));
 function render(camera,player,frustum,time=0,fromCourt=false){
   const {x,z}=player;
   if(!fromCourt&&x> -11.9&&!frustum.intersectsBox(officeDoor))return;
   const north=z<=-45,atLab=x<=-23||!fromCourt&&x< -14&&z< -14.35||north;
   const turning=x>=-36.3&&x<=-29.7&&z<=-31.7&&!north;
   const lobby=north||x< -35.7&&z< -31&&player.y< -7||x< -45.8&&z<=-21;
   // The ground floor exhibits, stair core and pool are separated by
   // solid walls. Keep the landing and both reveals visible from either side.
   const sideView=x< -45.8&&z> -32&&frustum.intersectsBox(poolSide);
   groups.lab.visible=atLab&&(lobby||turning&&player.y< -3.5&&frustum.intersectsBox(foyerShell)||frustum.intersectsBox(poolSide)&&z>=-32.16);
   groups.labStairs.visible=atLab&&(turning||lobby&&z< -27.35&&frustum.intersectsBox(liftEnd)||(!lobby||sideView)&&frustum.intersectsBox(upperEnd));
   groups.tanks.visible=atLab&&(!lobby&&!turning||turning&&frustum.intersectsBox(upperEnd)||lobby&&!north&&frustum.intersectsBox(poolSide));
   if(groups.tanks.visible)basinClock.value=time;
   groups.bridge.visible=fromCourt||!north&&(player.y> -3||x< -23&&z>=-33&&(!lobby||sideView)&&frustum.intersectsBox(walkway));
   groups.vestibule.visible=!fromCourt&&x> -23&&z> -22;
   const open=smooth(-z,6.6,12.7),inside=smooth(-x,18.1,21.1)*smooth(-z,16,19);
   const underground=Math.max(0,Math.min(1,-player.y/5.6));
   sun.intensity=(.86+.77*open)*(1-inside)+.52*inside;
   hemi.intensity=(1.14+.22*open)*(1-inside)+.98*inside;
   // Two sets of lamps share four slots. Fade the far side out before
   // moving a slot. A small overlap keeps the viewing gallery evenly lit.
   const deep=Math.max(smooth(-x,20,28),smooth(-player.y,0,3.4));
   const nearLamp=deep<.45;
   const gain=nearLamp?1-smooth(deep,.03,.45):smooth(deep,.45,.96);
   entry.position.set(nearLamp?-21:-35.6,nearLamp?2.84:-.32,nearLamp?-8.51:-19.2);
   entry.intensity=(nearLamp?6:185)*gain;entry.distance=nearLamp?6:23;
   wallLamp.color.set(nearLamp?0x68ff90:0xffd29b);
   wallLamp.position.set(nearLamp?-20.1:-34.68,nearLamp?.27:-7.56,nearLamp?-5.9:-33.6);
   wallLamp.intensity=(nearLamp?1.25:34)*gain;wallLamp.distance=nearLamp?2.1:9;
   orange.position.set(nearLamp?-17.55:-32,nearLamp?2.01:player.y+2.65,nearLamp?-19.39:-40.7);
   orange.intensity=(nearLamp?12:11)*gain;
   const link=deep<.8;
   lab.position.set(link?-21.6:-48.3,link?2.9:-6.8,link?-28.3:-30.12);
   lab.intensity=link?(21+inside*3)*(1-smooth(deep,.35,.8)):36*smooth(deep,.8,1);
   ambient.intensity=15+inside*(6*underground-3);
   ambient.position.set(-16.2+inside*(x+16.2),3.15+inside*(player.y-.28),T.MathUtils.lerp(Math.max(-25,Math.min(-13,z)),z,inside));
   K.cull(frustum,camera.position);
   renderer.render(scene,camera);
 }
 return {scene,render,visibleLayers};
}

;
'use strict';
// South and north plazas share the same date palms and sunlit border plants.
function createGardens(K){
  const {T,mesh}=K,{sin,cos,PI,pow}=Math;
  let seed=63737;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=list=>list[Math.floor(rnd()*list.length)];
  const gray=n=>'rgb('+n+','+n+','+n+')';
  function material(w,h,paint,cutout){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    paint(c.getContext('2d'),w,h);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;
    return new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:cutout?.32:0,side:T.DoubleSide});
  }
  const bark=material(384,1024,(c,w,h)=>{
    c.fillStyle='#83705b';c.fillRect(0,0,w,h);
    for(let i=-1;i<51;i++){
      const y=i*21;
      for(let j=-1;j<=12;j++){
        const x=j*32+(i%2)*16;
        c.fillStyle=pick(['#736457','#928370','#aca393','#a1957f','#867462']);
        c.beginPath();c.moveTo(x-16,y);c.lineTo(x-13,y-9);
        c.lineTo(x,y-14);c.lineTo(x+15,y-7);c.lineTo(x+16,y);
        c.lineTo(x,y+9);c.fill();
        c.strokeStyle='#432c2166';c.lineWidth=3;c.stroke();
        c.strokeStyle='#fff7cd70';c.lineWidth=1.5;c.beginPath();
        c.moveTo(x-12,y-7);c.lineTo(x,y-12);c.lineTo(x+9,y-9);c.stroke();
      }
    }
    for(let k=0;k<4500;k++){
      c.fillStyle=k%2?'#0000002b':'#ffffff32';
      c.fillRect(rnd()*w,rnd()*h,1.5,1+6*rnd());
    }
  });
  const feather=material(512,1024,(c,w,h)=>{
    c.translate(w/2,h-2);c.scale(1,-1);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      for(let i=0;i<67;i++){
        const y=85+i*13.6+5*rnd(),t=i/67;
        const x=(.7+.3*rnd())*(40+191*pow(sin(PI*t),.56))*(1-.45*t);
        const above=9+(1.04-t)*(.42+rnd()*.42)*x;
        const width=6+rnd()*9;
        c.fillStyle=gray(174+Math.floor(rnd()*81));
        c.beginPath();c.moveTo(-1,y-width);
        c.quadraticCurveTo(x*.55,y+above*.22,x,y+above);
        c.quadraticCurveTo(x*.55,y+above*.5+width,-1,y+width);
        c.fill();
        c.strokeStyle='#151a1259';c.lineWidth=1.9;
        c.beginPath();c.moveTo(0,y);c.quadraticCurveTo(x*.52,y+above*.34,x,y+above);c.stroke();
      }
      c.restore();
    }
    c.fillStyle='#fffddd';c.beginPath();c.moveTo(-9,0);c.lineTo(0,1019);c.lineTo(10,0);c.fill();
  },true);
  const cluster=material(384,384,(c,w,h)=>{
    for(let i=0;i<23;i++){
      const xx=(rnd()-.5)*1.66,xx2=xx*(.75+rnd()*.32);
      const a=w/2+xx*160,b=55+Math.abs(xx)*92+rnd()*58;
      c.strokeStyle='#acac99';c.lineWidth=4;
      c.beginPath();c.moveTo(w/2+xx2*128,h);c.lineTo(a,b);c.stroke();
      for(let j=0;j<9;j++){
        const t=j/8,side=j%2?-1:1;
        const x=(w/2+xx2*128)*(1-t)+a*t,y=h*(1-t)+b*t;
        const len=24+rnd()*33;
        c.save();c.translate(x,y);c.rotate(side*(.14+rnd()*1.22));
        c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-16,-len*.45,-12,-len*.85,0,-len);
        c.bezierCurveTo(14,-len*.86,16,-len*.43,0,0);c.fillStyle=gray(157+Math.floor(98*rnd()));c.fill();
        c.fillStyle='#ffffff54';c.fillRect(-.85,-len*.84,1.7,len*.84);c.restore();
      }
    }
  },true);
  const lance=material(128,512,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,0);
    ['#ebebeb','#acacac','#e6e6e6','#fff','#bfbfbf','#f8f8f8'].forEach((shade,i)=>g.addColorStop([0,.37,.49,.5,.54,1][i],shade));
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<55;i++){
      c.fillStyle=i%2?'#ffffff25':'#20202022';c.fillRect(w*rnd(),h*rnd(),1,128);
    }
  });
  // Reuse the same coloured vertices and UVs at distance. Every blade keeps
  // its root, centre fold and tip. Trunks keep the flared base and crown.
  function farGrid(width,height,columns,rows,range){
    const indices=[];
    for(let j=1;j<rows.length;j++)for(let i=1;i<columns.length;i++){
      const a=width*rows[j-1],b=width*rows[j],l=columns[i-1],r=columns[i];
      indices.push(a+l,a+r,b+r,a+l,b+r,b+l);
    }
    return {stride:width*height,indices,range};
  }
  const frondSteps=K.mobile?5:9,bladeSteps=K.mobile?3:6;
  const fronds=farGrid(3,frondSteps+1,[0,1,2],K.mobile?[0,2,3,5]:[0,3,6,9],K.mobile?46:62);
  const blades=farGrid(3,bladeSteps+1,[0,1,2],K.mobile?[0,1,3]:[0,2,4,6],K.mobile?32:44);
  const trunks=farGrid(13,12,[0,2,4,6,8,10,12],[0,1,3,6,8,9,11],K.mobile?48:68);
  function patch(){
    const p=[],rgb=[],uv=[],idx=[];
    function v(x,y,z,u,t,clr,k){
      p.push(x,y,z);uv.push(u,t);rgb.push(clr.r*k,clr.g*k,clr.b*k);
      return p.length/3-1;
    }
    function quad(i,row){idx.push(i-row-1,i-row,i,i-row-1,i,i-1)}
    function send(mat,x,y,z,grid){
      const g=new T.BufferGeometry();
      if(grid)g.userData.foliage=grid;
      for(const [key,a,n] of [['position',p,3],['uv',uv,2],['color',rgb,3]])g.setAttribute(key,new T.Float32BufferAttribute(a,n));
      g.setIndex(idx);g.computeVertexNormals();mesh(g,mat,x,y,z);
    }
    return {v,quad,send};
  }
  function palm(x,y,z,h){
    const angle=rnd()*6.283,dx=.058*cos(angle),dz=.058*sin(angle);
    const trunk=patch(),crown=patch(),brown=new T.Color(0xb29e88);
    const ring=[0,.035,.12,.24,.36,.48,.56,.6,.65,.69,.74,.78];
    for(let j=0;j<ring.length;j++){
      const t=ring[j],f=sin(t*1.9),r=[.043,.037,.03,.026,.024,.023,.022,.026,.032,.039,.032,.009][j];
      for(let i=0;i<=12;i++){
        const a=PI*i/6,rad=r*(1+.032*sin(5*a+j));
        const id=trunk.v(h*(dx*f+cos(a)*rad),t*h,h*(dz*f+sin(a)*rad),i/12,t/.78,brown,
          (.7+(.16*rnd()))*(1-.48*pow(t/.78,5)));
        if(i&&j)trunk.quad(id,13);
      }
    }
    trunk.send(bark,x,y,z,trunks);
    const shift=h*sin(.71*1.9);
    // Curve the fronds in three dimensions and fold each side over its own midrib.
    for(let j=0;j<33;j++){
      const a=angle+j*2.39996+.23*rnd(),t=j/32;
      const dead=j<6,bend=dead?.27:.39-.18*t;
      const spread=(dead?.08+.06*rnd():.195+.15*sin(t*PI)+.06*rnd())*h;
      const rise=dead?.05:.17+.343*t;
      const hue=new T.Color(dead?pick([0xaf7734,0x996731,0x75512a]):
        t<.43?pick([0x778324,0x7d8116,0x59711c,0x697c17]):
        pick([0x869a1f,0xa8af1d,0x8eac1b,0x7e9617]));
      const width=h*(dead?.04:.058+.025*rnd()),curl=(rnd()-.5)*.11;
      const segments=frondSteps;
      for(let k=0;k<=segments;k++){
        const f=k/segments,dist=f*spread;
        const yy=h*(.66+.08*t+rise*f-bend*f*f);
        for(let q=-1;q<=1;q++){
          const waist=(.55+.45*sin(f*PI))*width;
          const side=waist*q+h*curl*f*f;
          const Y=yy-Math.abs(q)*waist*(.14+.68*f)+q*waist*sin(a+f*3)*.28;
          const id=crown.v(shift*dx+cos(a)*dist-sin(a)*side,Y,shift*dz+sin(a)*dist+cos(a)*side,
            (q+1)*.5,f,hue,(.47+1.48*Math.min(1,f*1.7))*(q===0?1.13:.88));
          if(k&&q>-1)crown.quad(id,3);
        }
      }
    }
    crown.send(feather,x,y,z,fronds);
  }
  function bush(x,y,z,h,red=false){
    const clump=patch(),start=rnd()*PI;
    for(let j=0;j<26;j++){
      const a=start+j*2.39996+.28*rnd(),t=j/25;
      const d=(1-t*.83)*(.7+.33*rnd()),rise=.16+.75*t+.14*rnd(),arc=.35*(1-t);
      const base=new T.Color(red?pick([0x9f2c0b,0xc03d0e,0xc95519,0x9c5b16]):
        pick([0x959b18,0x677e18,0x789219,0x819127,0x9ca622]));
      const radius=(.06+.045*rnd())*h;
      const segments=bladeSteps;
      for(let k=0;k<=segments;k++){
        const f=k/segments,dist=h*d*f,high=h*(rise*f+4*arc*f*(1-f));
        const wid=radius*(k===segments?.016:.42+.58*sin(f*PI));
        for(let q=-1;q<=1;q++){
          const id=clump.v(cos(a)*dist-sin(a)*wid*q,high+Math.abs(q)*wid*.42+q*wid*sin(a)*.25,
            sin(a)*dist+cos(a)*wid*q,(q+1)*.5,f,base,(.19+1.1*f+.33*t)*(q===1?.78:1.04));
          if(k&&q>-1)clump.quad(id,3);
        }
      }
    }
    clump.send(lance,x,y,z,blades);
  }
  function hedge(x,y,z,w,d,h){
    const clip=patch();
    const nx=Math.max(1,Math.ceil(w/(.68*h))),nz=Math.max(1,Math.ceil(d/(.68*h)));
    for(let j=0;j<nx;j++)for(let k=0;k<nz;k++){
      if(j&&k&&j!==nx-1&&k!==nz-1&&nx*nz>140&&(j+k)%2)continue;
      const X=w*((j+.39+.22*rnd())/nx-.5),Z=d*((k+.39+.22*rnd())/nz-.5);
      const start=rnd()*PI,clr=new T.Color(pick([0xc7ce1a,0xabb719,0xbac625,0xa3ae12,0xc9c331]));
      const high=h*(1+.17*rnd());
      for(let i=0;i<3;i++){
        const a=start+i*PI/3,b=high*(.49+.19*rnd());
        for(let v=0;v<2;v++)for(let u=0;u<2;u++){
          const along=(2*u-1)*b,across=(v-.5)*h*(i-1)*.47;
          const id=clip.v(X+cos(a)*along+sin(a)*across,v*high,Z+sin(a)*along-cos(a)*across,
            u,v,clr,v?1.57:.19);
          if(u&&v)clip.quad(id,2);
        }
      }
    }
    clip.send(cluster,x,y,z);
  }
  return {palm,hedge,bush,feather};
}


;
'use strict';
// A single emissive texture for the north-facing screen.
function createBillboard(K){
 return K.stamp((c,w,h)=>{
   let seed=756833;
   const rand=()=>(seed=Math.imul(seed,16807)>>>0)/4294967296;
   const field=Float32Array.from({length:65536},rand);
   function noise(x,y){
     const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
     const u=a*a*(3-2*a),v=b*b*(3-2*b),row=(j&255)*256,next=((j+1)&255)*256;
     return (1-v)*((1-u)*field[row+(i&255)]+u*field[row+((i+1)&255)])+
       v*((1-u)*field[next+(i&255)]+u*field[next+((i+1)&255)]);
   }
   const sky=c.createImageData(w/2,h/2),p=sky.data;
   // Atmosphere follows the limb of the planet, cut by turbulent cloud bands.
   for(let x=0;x<w;x+=2){
     const horizon=265-.37*x+.00017*x*x;
     for(let y=0;y<h;y+=2){
       const i=2*x+y*w,d=y-horizon,u=x*.011,v=(y+.31*x)*.017;
       const f=noise(u*.42,v*.36)*.52+noise(u,v)*.26+noise(u*2.8,v*2.4)*.13+
         noise(u*7.3,v*7.3)*.065+noise(u*16,v*16)*.04;
       const cloud=Math.max(0,Math.min(1,(f-.395)*2.95))*Math.min(1,Math.max(.07,d*.018));
       const rim=Math.exp(-Math.abs(d)/29),glow=Math.exp(-Math.abs(d)/150);
       const light=cloud*146+rim*67+glow*21+f*9+rand()*8;
       p[i]=3+light*.77;p[i+1]=21+light+glow*20;p[i+2]=45+light*1.075+glow*24;p[i+3]=255;
     }
   }
   c.putImageData(sky,0,0);
   c.drawImage(c.canvas,0,0,w/2,h/2,0,0,w,h);
   const grad=(x,y,X,Y,...colors)=>{
     const g=c.createLinearGradient(x,y,X,Y);
     colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
   };
   function poly(color,...pts){
     c.fillStyle=color;c.beginPath();c.moveTo(pts[0],pts[1]);
     for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
     c.closePath();c.fill();
   }
   function line(col,size,...pts){
     c.beginPath();c.moveTo(pts[0],pts[1]);
     for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
     c.lineWidth=size;c.strokeStyle=col;c.stroke();
   }
   function oval(col,x,y,rx,ry,angle=0){
     c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.fill();
   }
   function glow(x,y,size,col){
     const g=c.createRadialGradient(x,y,0,x,y,size);
     g.addColorStop(0,col);g.addColorStop(1,'#c9f8ff00');oval(g,x,y,size,size);
   }
   for(let i=0;i<790;i++)oval('#c7eaff99',rand()*w,rand()*265,.3+rand(),.3+rand());
   glow(837,72,240,'#b6edff88');
   poly('#eefaff',0,0,428,0,0,222);
   poly('#164168',0,212,432,0,449,0,0,222);
   poly('#41e1df',0,0,145,0,0,72);
   poly('#11324c',0,0,108,0,0,54);
   poly('#09274092',712,500,1385,0,1900,0,1900,500);
   poly('#1b7193',1018,500,1630,0,1900,0,1900,500);
   poly(grad(1500,20,1600,500,'#53efef','#18cbd3','#26e1e6'),1094,500,1666,0,1900,0,1900,500);
   poly('#073e63',1054,500,1195,386,1900,386,1900,429,1231,427,1146,500);
   poly('#073e63',1340,500,1397,449,1900,449,1900,500);
   poly('#167e9a',1382,500,1417,466,1900,466,1900,500);
   for(let i=0;i<5;i++)line('#67efea9c',1,1390+44*i,379,1778+44*i,9);
   line('#9bfeff',3,974,493,1577,0);
   // Orbital shuttle. Exterior panels are drawn from the far wing forwards.
   const shade='#082233',ink='#061b2a',edge='#8ed2dc';
   c.save();c.translate(-25,18);
   const skin=grad(854,100,923,350,'#bfe9ed','#43859d','#246682','#113b55','#071928');
   poly(skin,755,247,1118,19,1194,27,1060,200,1135,239);
   poly('#8abecb',791,231,1118,19,1142,22,915,188);
   poly('#153c50',942,189,1139,48,1162,54,1094,163);
   line('#62c4d2',3,983,167,1159,31);
   poly('#143b54',582,233,647,109,807,87,849,103,838,167);
   poly('#acd9e2',621,158,646,108,808,86,773,105);
   poly('#234c61',527,288,539,174,705,137,790,204,695,302);
   poly(skin,424,191,587,138,779,156,1129,132,1338,160,1572,127,1740,118,1776,143,1742,161,1431,193,1245,240,1190,352,913,398,681,377,519,340);
   // Flight deck, stepped dorsal spine and small sensor pods.
   poly('#9ecfdd',790,157,1116,131,1337,159,1572,127,1740,118,1712,129,1298,179,1105,159);
   poly(ink,1108,146,1200,142,1228,159,1193,161);
   poly('#376681',1090,137,1153,112,1191,115,1204,140);
   poly('#bbdfe9',1090,137,1153,112,1191,115,1148,120);
   poly('#11344c',1157,120,1189,123,1199,137,1133,137);
   for(let i=0;i<4;i++){
     const x=1340+i*80,y=160-i*10;
     poly('#153046',x,y,x+17,y-19,x+42,y-18,x+62,y-2);
     line('#92cdcf',3,x+1,y,x+17,y-20,x+40,y-19);
   }
   // Tapered wing and dark underside.
   poly('#071a2a',880,271,1273,212,1350,207,1734,143,1776,143,1749,167,1387,237,1168,375,1114,457,965,502,856,439);
   poly(grad(1312,118,1380,257,'#91cdd8','#2c8298','#215670','#0e344e'),954,256,1145,163,1272,196,1739,126,1745,149,1383,231,1174,357);
   poly('#538fa4',1192,218,1514,160,1669,142,1360,215);
   poly('#0b293b',1240,201,1331,193,1396,188,1339,206);
   for(let i=0;i<10;i++)line('#061b29ba',4,1402+i*28,168-i*4,1416+i*28,206-i*6);
   for(let i=0;i<7;i++)line('#9de6f0',2,1236+i*13,250-i*2,1274+i*13,244-i*2);
   poly('#10354b',1138,212,1246,254,1200,331,1122,359,1003,332);
   poly('#41869b',950,248,1116,189,1222,233,1110,242,1040,291);
   poly('#84bdcc',1069,232,1085,212,1137,213,1169,227,1110,234);
   poly('#0e2a3b',904,280,1054,264,1134,354,1114,457,965,502,888,435);
   poly('#255068',906,317,1053,297,1087,365,990,416,922,408);
   for(let i=0;i<12;i++)line('#081c2e',4,952+i*10,313-i,979+i*10,386-i*2);
   poly('#091828',906,307,943,352,959,404,936,421,803,351);
   poly('#0d3145',480,265,670,288,909,255,906,362,779,392,596,366,436,330);
   for(let i=0;i<14;i++){
     const x=502+i*23,y=327+i*2;
     line(ink,11,x,y,x+7,y+35);line('#468494',3,x,y,x+7,y+35);
   }
   poly('#32586a',670,370,795,373,903,478,851,490);
   poly('#12293c',636,370,718,367,852,489,790,478);
   // Cylindrical body and layered armour.
   const barrel=grad(496,138,520,326,'#80b7cb','#548ba4','#265d78','#113349','#041321');
   poly(barrel,371,174,568,131,811,136,930,176,949,242,851,304,603,336,390,328,307,285,306,217);
   poly('#a0cfdc',319,210,375,172,550,138,622,134,468,159);
   poly('#458ca7',381,179,504,155,580,163,557,181,409,193);
   poly('#0c273d',316,265,428,285,535,295,568,327,389,328,311,287);
   poly(grad(297,158,406,319,'#356c88','#0e354a','#061825'),297,230,320,204,368,207,400,239,414,317,380,333,313,313,296,281);
   line('#628e9e',4,312,225,362,224,390,245);
   line('#223e50',4,401,182,431,213,448,299,437,323);
   line('#1e3546',3,522,150,560,196,585,300,572,331);
   line('#98c9db',2,532,150,567,194,591,303);
   for(let i=0;i<9;i++){
     const x=435+i*10;
     line('#122f45',4,x,207-i,x+5,236-i);
   }
   poly('#1d4055',586,174,742,154,792,184,801,274,622,307);
   poly('#3f778b',591,180,741,160,769,184,754,254,621,268);
   for(let i=0;i<7;i++)line('#0f3549',6,620+i*14,284-i*2,626+i*14,299-i*2);
   c.save();c.translate(637,240);c.rotate(-.1);
   c.fillStyle='#112e41';c.font='900 67px Arial';c.fillText('09',0,0);c.restore();
   for(let i=0;i<12;i++)oval('#aad9e4',593+i*13,169-i*1.4,1.6,1.6);
   // Circular engine assembly, recesses and cooling ribs.
   function engine(x,y,s){
     c.save();c.translate(x,y);c.scale(s,s);c.rotate(-.18);
     const ring=grad(-73,-65,66,77,'#d2efed','#668fa0','#17435d','#0b293b','#49748a');
     poly(grad(0,-87,0,87,'#aad8de','#31536c','#071b29'),0,-88,112,-68,165,-28,155,28,110,59,0,88);
     for(let i=0;i<6;i++)oval('#102837',69-i*11,0,66,75+i*2);
     oval(ring,0,0,77,91);
     oval('#0c2438',-4,0,70,83);
     oval(ring,-5,0,63,77);
     for(let j=0;j<32;j++){
       const a=j*Math.PI/16;
       line(j%3===0?'#bbebee':'#274051',3,63*Math.cos(a)-4,78*Math.sin(a),70*Math.cos(a)-4,84*Math.sin(a));
     }
     for(let j=0;j<7;j++){
       const a=j*Math.PI/3,px=j===6?-6:36*Math.cos(a)-6,py=j===6?0:44*Math.sin(a);
       oval('#97b5c1',px-2,py,19,23);oval('#061722',px+1,py,18,22);
       oval('#214159',px+4,py+3,12,15);oval('#061423',px+2,py+1,11,13);
     }
     c.restore();
   }
   engine(874,210,1.19);engine(908,350,.58);engine(1721,122,.27);
   for(let i=0;i<7;i++)line('#aecbd7',2,1005+i*11,157,1018+i*11,169);
   glow(803,128,77,'#ddfbfe86');glow(1175,129,60,'#d3efff73');
   line('#d0f7ffb0',1,582,157,959,110);
   c.restore();
   // Wordmarks stay legible when viewed from the stairs.
   c.save();c.translate(341,101);c.transform(1.39,0,-.12,1,0,0);
   c.shadowColor='#08273e';c.shadowBlur=12;c.fillStyle='#f0fcff';
   c.font='900 63px Arial';c.fillText('HΛWK',0,0);c.restore();
   c.save();c.translate(1354,65);c.fillStyle='#eafcff';c.font='900 30px Arial';
   for(const [i,ch] of [...'COSMODROME'].entries()){
     if(i===5)c.fillStyle='#10465c';
     c.fillText(ch,i*49,0);
   }
   c.restore();
   for(let i=0;i<18000;i++){
     c.fillStyle=i%2?'#edffff14':'#01162914';
     c.fillRect(rand()*w,rand()*h,1+rand()*2,1);
   }
 },1900,500);
}

;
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

;
'use strict';
// Buoyancy lab. World Y is elevation above the plaza, -Z is north.
function buildBuoyancy(K,G){
 const {T,box,beam,rod,mesh,sign,mat,stamp,tile}=K;
 const pi=Math.PI, graphite=0x1d2832,steel=0x42515c,iron=0x34404d,silver=0xa5b1b9,
       yellow=0xe9af3d,orange=0xb15a24,blue=0x11436c,navy=0x0a274b;
 const white=mat(0xc2deed,{emissive:0xc4e7ff}),warm=mat(0xffdd99,{emissive:0xffbe65}),
       cyan=mat(0x159def,{emissive:0x0078be}),red=mat(0xd82211,{emissive:0xff2909});
 const shadow=stamp((c,w,h)=>{
   c.translate(w/2,h/2);c.scale(w/2,h/2);
   const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#070a0ddf');g.addColorStop(.7,'#06081075');g.addColorStop(1,'#06081000');
   c.fillStyle=g;c.fillRect(-1,-1,2,2);
 },128,128);
 const shade=(x,y,z,w,d)=>mesh(new T.PlaneGeometry(w,d),shadow,x,y+.006,z,0,0,-pi/2);
 function pot(x,y,z,h){
   shade(x,y,z,.92,.92);
   mesh(new T.CylinderGeometry(.27,.19,.48,10),iron,x,y+.24,z);
   mesh(new T.CylinderGeometry(.29,.29,.04,10),graphite,x,y+.46,z);
   G.bush(x,y+.46,z,h);
 }
 const screen=stamp((c,w,h)=>{
   c.fillStyle='#071422';c.fillRect(0,0,w,h);
   c.fillStyle='#256996';c.fillRect(0,0,w,19);c.fillRect(0,h-12,w,12);
   c.fillStyle='#ffffff';c.font='bold 12px monospace';c.fillText('H2  /  BUOYANCY     TELEMETRY',9,14);
   for(let x=8;x<w;x+=124){
     c.strokeStyle='#183548';c.lineWidth=1;
     for(let k=0;k<7;k++)c.strokeRect(x,32+k*27,114,27);
     for(let j=0;j<3;j++){
       c.strokeStyle=['#88cdf3','#00f9e6','#6889bf'][j];c.beginPath();
       for(let i=0;i<114;i++)c.lineTo(x+i,65+j*38+13*Math.sin(i*.037+x+j)+8*Math.sin(i*.15+x*.5)+4*Math.cos(i*3));
       c.stroke();c.fillStyle=c.strokeStyle;c.fillRect(x,165+15*j,12+79*Math.abs(Math.sin(x+j)),7);
     }
   }
 },512,230);
 function monitor(x,y,z,angle=pi,s=.64){
   box(x,y+.016,z,s*.47,.032,.23,graphite,angle);box(x,y+.16,z,.054,.32,.044,steel,angle);
   box(x,y+s*.46,z,s,s*.51,.05,graphite,angle);
   sign(x+.027*Math.sin(angle),y+s*.46,z+.027*Math.cos(angle),s*.945,s*.45,screen,angle);
 }
 const lamp=(x,y,z,w=2.1,m=white)=>{
   box(x,y,z,w+.12,.095,.3,graphite);box(x,y-.055,z,w,.026,.17,m);
 };
 const placard=(title,code,warning=false)=>stamp((c,w,h)=>{
   c.fillStyle=warning?'#efa82d':'#084375';c.fillRect(0,0,w,h);
   c.fillStyle=warning?'#2f251d':'#e5f4ff';
   c.font='bold 65px "Microsoft YaHei",sans-serif';c.fillText(title,27,79);
   c.font='bold 25px Arial';c.fillText(code,30,122);
   if(warning)for(let i=-2;i<6;i++){
     c.beginPath();c.moveTo(411,i*49);c.lineTo(480,i*49+37);
     c.lineTo(480,i*49+62);c.lineTo(411,i*49+25);c.fill();
   }
   else{c.fillStyle='#54c8ff';c.fillRect(w-17,0,17,h)}
 },480,150);
 // Foyer, illuminated exhibit, geometric wall inlays and reception desk.
 box(-43,2.69,-38,14,.22,14,tile(0x828f99,11,11));
 box(-43,7.49,-38,14,.22,14,tile(0x3d4a55,8,8));
 box(-50.08,5.12,-38,.16,4.76,14,steel);
 box(-41.47,5.12,-30.92,10.94,4.76,.16,navy);
 // Warm opening right of reception. The treads and handrails use the same
 // flight endpoints and elevations as the player's walking surface.
 box(-48.35,9.555,-30.92,2.82,4.49,.16,iron);
 box(-49.88,7.3,-30.92,.24,9,.16,steel);
 box(-46.41,9.59,-30.92,1.06,4.42,.16,steel);
 box(-50.08,7.3,-26.225,.16,9,9.55,tile(0x9caab3,7,8));
 box(-48,7.3,-21.35,4,9,.2,steel);
 box(-46.88,7.3,-29.42,.12,9,2.84,iron);
 box(-48,11.9,-26.225,4,.2,9.55,iron);
 // Seal the narrow recesses under both rails, including the reveal
 // below the pool window, so a downward view never exposes the sky.
 box(-48.47,2.64,-30.18,3.06,.24,10.44,graphite);
 box(-46.47,4.31,-26.48,.94,3.5,3.04,steel);
 box(-48.35,4.42,-29.9,2.82,.22,2.8,tile(0x879399,3,3));
 box(-48,5.95,-23.205,4,.22,3.51,tile(0x879399,4,4));
 box(-48.35,6.072,-23.43,1.1,.018,3.05,orange);
 box(-46.9,6.072,-22.895,1.8,.018,1.1,orange);
 box(-46.47,6.51,-24.96,.95,.9,.1,yellow);
 for(const z of [-30,-26,-22.4])lamp(-48.35,11.52,z,2.4,warm);
 lamp(-48.35,7.24,-31.17,2.63,warm);
 sign(-48.35,7.03,-31.25,2.35,.51,placard('二楼  ↑','02  /  TEST POOL',true),pi);
 sign(-48,7.9,-21.471,2.52,.76,placard('←  观察室','02   /   CONTROL ROOM'),pi);
 for(const [n,s,a,b,count] of labWestFlights()){
   const d=(s-n)/count;
   for(let j=1;j<=count;j++){
     const y=a+(b-a)*j/count;
     box(-48.35,(y+2.72)*.5,n+(j-.5)*d,2.82,y-2.72,d,iron);
     box(-48.35,y-.027,n+(j-.5)*d,2.81,.055,d-.008,0x98a5aa);
     box(-48.35,y-.012,n+(j-1)*d+.027,2.8,.027,.045,yellow);
   }
   for(const x of [-49.76,-46.94]){
     for(const h of [.47,1])rod([x,a+h,n],[x,b+h,s],.046,yellow);
     for(let j=0;j<=4;j++)box(x,a+.43+(b-a)*j/4,n+(s-n)*j/4,.082,1.2,.082,yellow);
     beam([x,a-.06,n],[x,b-.06,s],.13,graphite);
   }
 }
 for(const x of [-49.76,-46.94]){
   box(x,4.96,-29.9,.095,.94,2.8,orange);
   box(x,5.53,-29.9,.11,.075,2.8,yellow);
   for(const z of [-31.3,-28.5])box(x,5.02,z,.11,1.08,.12,yellow);
 }
 box(-35.94,5.12,-40.08,.12,4.76,9.84,navy);
 box(-35.94,5.12,-31.51,.12,4.76,1.02,navy);
 box(-35.94,6.92,-33.58,.12,.94,3.16,iron);
 // The exterior canopy and the inside trim share the same 4.6 m portal.
 box(-47.15,5.13,-44.91,5.7,4.66,.18,steel);
 box(-37.85,5.13,-44.91,3.7,4.66,.18,steel);
 box(-42,7.01,-44.91,4.6,.82,.18,steel);
 box(-42,6.37,-44.88,4.6,.53,.18,graphite);
 box(-42,6.12,-44.78,4.45,.033,.055,white);
 box(-42,2.818,-44.84,4.6,.036,.31,silver);
 sign(-42,6.41,-44.776,2.18,.47,placard('北广场   /   蓝室','H2    /    NORTH EXIT'));
 for(const d of [-1,1]){
   box(-42+d*2.295,4.46,-44.88,.115,3.32,.25,graphite);
   box(-42+d*2.28,4.46,-44.738,.039,3.04,.03,cyan);
 }
 box(-39.31,4.24,-44.75,.23,.37,.13,graphite);
 box(-39.31,4.33,-44.679,.14,.035,.02,red);
 for(const z of [-43,-38.28,-35.5,-32.2]){
   box(-43,7.33,z,13.95,.14,.15,graphite);
   for(const x of [-47.98,-43.7,-38.8])lamp(x,7.22,z);
 }
 const slash=stamp((c,w,h)=>{
   c.fillStyle='#072247';c.fillRect(0,0,w,h);
   c.fillStyle='#ebfaff';
   for(const x of [-320,34,652]){
     c.beginPath();c.moveTo(x,0);c.lineTo(x+236,0);c.lineTo(x+736,h);c.lineTo(x+500,h);c.fill();
   }
   c.fillStyle='#061c33';for(let i=1;i<5;i++)c.fillRect(i*w/5,0,4,h);c.fillRect(0,h/2,w,4);
 },1024,512);
 sign(-36.015,5.08,-40.15,9.42,4.45,slash,-pi/2);
 buildLabExhibits(K);
 shade(-41.95,2.8,-32.5,6.3,2.1);
 box(-41.95,3.25,-32.42,4.62,.9,.81,steel);
 box(-41.95,3.33,-32.86,4.51,.72,.08,0x7b8c98);
 box(-41.95,3.76,-32.42,4.7,.095,.96,graphite);
 box(-41.95,2.89,-32.85,4.45,.024,.04,warm);
 monitor(-42.54,3.81,-32.4,0);pot(-43.86,2.8,-31.67,.6);
 box(-49.56,3.31,-39.65,.85,1.02,6.45,iron);
 box(-49.55,3.86,-39.65,.9,.08,6.55,silver);
 for(let j=0;j<3;j++){
   box(-49.88,4.88,-41.65+j*2,.16,1.25,1.94,graphite);
   sign(-49.78,4.88,-41.65+j*2,1.84,1.1,screen,pi/2);
 }
 pot(-36.54,2.8,-35.69,.93);pot(-45.72,2.8,-32,1.22);
 shade(-39.75,2.8,-38.28,3.84,3.75);
 box(-39.75,2.89,-38.28,2.32,.18,2.22,graphite);
 box(-39.75,3.33,-38.28,2.14,.78,2.04,tile(0xc4c3bb,3,1));
 box(-39.75,3.76,-38.28,2.22,.101,2.12,white);
 // Suspended cutaway nozzle on the lit plinth.
 const bell=new T.LatheGeometry([[.74,0],[.78,.07],[.67,.28],[.52,.51],[.37,.86],[.31,1.16],[.34,1.32],[.41,1.42]].map(v=>new T.Vector2(...v)),28);
 mesh(bell,mat(0xc3c3bf,{side:T.DoubleSide}),-39.75,3.82,-38.28);
 for(const [y,r,h,c] of [[3.86,.8,.08,steel],[4.43,.52,.065,silver],[5.12,.42,.09,iron],[5.4,.43,.35,silver],[5.67,.57,.16,orange],[5.83,.61,.13,steel],[5.94,.63,.09,silver]]){
   mesh(new T.CylinderGeometry(r,r,h,28),c,-39.75,y,-38.28);
 }
 for(let k=0;k<8;k++){
   const a=k*pi/4,X=d=>-39.75+Math.sin(a)*d,Z=d=>-38.28+Math.cos(a)*d;
   rod([X(.46),5.64,Z(.46)],[X(.71),5.39,Z(.71)],.057,k%2?yellow:iron);
   rod([X(.71),5.39,Z(.71)],[X(.71),4.95,Z(.71)],.085,silver);
   rod([X(.71),4.95,Z(.71)],[X(.4),4.79,Z(.4)],.052,graphite);
 }
 K.layer('labStairs');
 // U-shaped stairs, concrete walls and half landings.
 const concrete=tile(0xb4aca4,4,5);
 const pool=stamp((c,w,h)=>{
   const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,"#ffd48bd0");g.addColorStop(.6,"#f18f143a");g.addColorStop(1,"#f57a0600");
   c.fillStyle=g;c.fillRect(0,0,w,h);
 },256,256);
 mesh(new T.PlaneGeometry(6.75,4.5),pool,-33.1,2.816,-33.77,0,0,-pi/2);
 sign(-32.94,5.5,-32.24,6.3,5.1,pool,pi);
 sign(-31.43,5.74,-34.72,3,5.8,pool);
 const landing=tile(0x888580,5,3);
 const railGlass=mat(0x203849,{transparent:true,opacity:.58,depthWrite:false});
 // Solid backing below both flights, plus sealed reveals on the lobby side.
 box(-33,2.67,-39.5,6,.22,9,landing);
 box(-35.948,5.15,-35.102,.13,4.7,.21,steel);
 box(-35.948,5.15,-32.018,.13,4.7,.096,steel);
 box(-35.92,6.41,-33.56,.22,.1,3.02,steel);
 box(-35.868,5.1,-39.59,.04,4.6,8.8,concrete);
 box(-33,10.01,-44.09,6,14.42,.18,concrete);
 box(-29.91,10.01,-38,.18,14.42,12,concrete);
 box(-36.09,12.32,-38,.18,9.85,12,concrete);
 box(-33,17.29,-37.97,6,.18,12.12,iron);
 box(-33,17.31,-31.969,6,.28,.16,steel);
 box(-36.207,15.39,-31.974,.435,4.02,.162,concrete);
 for(const x of [-35.976,-30.024])box(x,10.04,-31.992,.09,14.45,.145,steel);
 box(-33,5.23,-31.91,6,4.93,.18,concrete);
 for(const x of [-35.75,-30.25])box(x,12.43,-31.91,.5,9.6,.18,concrete);
 for(const [y,h] of [[12.03,2.55],[16.82,.78]])box(-33,y,-31.91,5,h,.18,iron);
 for(const y of [2.8,7.8,13.4]){
   box(-33,y-.11,-33.5,6,.22,3,landing);
   lamp(-33.04,y+(y===13.4?3.65:4.58),-33.47,2.4,y===2.8?warm:white);
   if(y>3){
     for(const x of [-35.48,-30.52])box(x,y+1.51,-32,.105,3.02,.25,steel);
     box(-33,y+2.99,-32,5.02,.13,.26,steel);
   }
 }
 for(const [level,title,code] of [[2.8,'01  接待大厅','RECEPTION'],[7.8,'02  观察室','CONTROL ROOM'],[13.4,'03  总裁室','EXECUTIVE OFFICE']]){
   sign(-33,level+3.41,-32.027,1.99,.62,placard(title,code),pi);
 }
 // End the open return on the upper floor at the stairwell edge.
 box(-34.54,13.91,-34.97,2.74,.89,.048,railGlass);
 for(const x of [-35.88,-34.56,-33.15])box(x,13.91,-34.97,.062,1.03,.066,steel);
 rod([-35.91,14.415,-34.97],[-33.10,14.415,-34.97],.047,silver);
 box(-31.44,3.89,-37.98,2.76,2.18,5.9,concrete);box(-31.44,5.69,-36.42,2.76,1.53,2.78,concrete);
 box(-31.43,4.31,-34.94,2.28,3.04,.17,iron);
 box(-31.43,4.19,-34.84,2.04,2.69,.06,0xcabb9c);
 box(-31.43,4.19,-34.8,.022,2.69,.025,steel);
 box(-31.43,5.64,-34.81,.4,.065,.03,warm);
 box(-30.018,3.28,-33.52,.04,.96,2.99,orange);
 box(-32.94,4.3,-32.046,2.32,3.04,.07,iron);
 box(-32.94,4.23,-32.099,2.08,2.84,.07,0xb8a274);
 box(-32.94,4.3,-32.14,.026,2.67,.02,steel);
 box(-32.94,5.7,-32.14,.42,.052,.04,warm);
 for(const x of [-33.84,-32.04])box(x,4.15,-32.17,.055,.46,.04,silver);
 pot(-30.56,2.8,-32.7,.73);
 for(const [y,dy] of [[2.8,2.5],[7.8,2.8]]){
   const mid=y+dy;
   box(-33,mid-.12,-42.5,6,.24,3,landing);
   box(-33,mid+.46,-43.982,6,.92,.044,orange);
   for(const x of [-35.968,-30.032])box(x,mid+.46,-42.5,.05,.92,3,orange);
   lamp(-33,y===2.8?10.18:17.11,-42.42);
   for(let j=0;j<2;j++){
     const x=j?-31.54:-34.46,start=j?-41:-35,dir=j?1:-1,
           base=y+j*dy,slope=-dir*Math.atan(dy/6),steps=17;
     const stairZ=t=>start+dir*t*6;
     box(x,base+dy/2-.145,-38,2.84,.23,Math.hypot(6,dy),iron,0,0,slope);
     for(let i=0;i<steps;i++){
       const h=base+dy*(i+1)/steps,z=stairZ((i+.5)/steps);
       box(x,h-.092,z,2.81,.184,6/steps,0x666c72);
       box(x,h-.007,z-dir*.16,2.79,.028,.051,0x9da4a7);
     }
     const inner=x+(j?-1.34:1.34),outer=x+(j?1.32:-1.32);
     box(inner,base+dy*.5+.52,-38,.038,.85,Math.hypot(6,dy),railGlass,0,0,slope);
     box(x+(j?1.42:-1.42),base+dy*.5+.43,-38,.046,.91,Math.hypot(6,dy),0x995028,0,0,slope);
     for(const xx of [inner,outer]){
       rod([xx,base+1,start],[xx,base+1+dy,stairZ(1)],.05,silver);
       for(let i=0;i<=4;i++){
         const h=base+dy*i/4;
         rod([xx,h+.03,stairZ(i/4)],[xx,h+1,stairZ(i/4)],.034,iron);
       }
     }
   }
 }
 for(const x of [-35.42,-30.54])pot(x,5.3,-43.42,.76);
 for(const x of [-35.28,-34.07]){
   box(x,11.31,-43.31,1.14,1.4,1.04,x<-35?0xb4b1a0:steel);
   for(const dx of [-.36,.36])box(x+dx,11.31,-43.31,.036,1.415,1.066,iron);
   box(x,11.72,-42.776,.27,.13,.015,silver);
 }
 for(let i=0;i<2;i++){
   let y=14.3+i*.43;
   const run=[[-30.25,16.33+i*.42,-33],[-30.25,16.33+i*.42,-39],[-30.25,y,-43.59],[-34.6,y,-43.59],[-35.63,y-.84,-43.59]];
   for(let j=1;j<run.length;j++)rod(run[j-1],run[j],.156,iron);
   for(const z of [-34,-36,-38])rod([-30.25,16.33+i*.42,z],[-30.25,16.33+i*.42,z+.11],.179,steel);
 }

 K.layer('tanks');
 // Control room and instrumentation overlooking the deep tank.
 box(-37.95,7.67,-30,15.9,.26,4,tile(0x606f83,14,4));
 box(-40.95,13.24,-30,9.9,.28,4,steel);
 box(-37.95,11.91,-30,15.9,.22,4,tile(0x505f71,8,3));
 box(-40.95,9.86,-32.08,9.9,4.14,.16,navy);
 box(-45.98,9.85,-30,.16,4.1,4,blue);
 box(-29.91,9.85,-30,.18,4.1,4,blue);
 // The viewing wall stops at the clear 2 m doorway to the west stair.
 box(-45.815,9.82,-28.06,.37,4.04,.16,blue);
 box(-44.63,11.34,-28.06,2,1,.19,steel);
 for(const x of [-45.69,-43.57])box(x,9.32,-28.06,.12,3.05,.29,graphite);
 box(-44.63,10.82,-28.06,2.24,.12,.3,graphite);
 box(-44.63,10.74,-28.06,1.72,.035,.115,white);
 const inspection=placard('实验池步道','H2    /    INSPECTION DECK');
 sign(-44.63,11.28,-28.165,1.84,.575,inspection,pi);
 sign(-44.63,11.28,-27.955,1.84,.575,placard('返回观察室','H2    /    CONTROL ROOM'));
 box(-36.815,8.2,-28.06,13.63,.8,.16,blue);
 box(-36.815,11.53,-28.06,13.63,.59,.16,steel);
 for(const x of [-43.44,-40.55,-37.69,-34.88,-32.55,-30.1]){
   box(x,9.95,-28.06,.145,2.64,.24,graphite);
   box(x+.045,9.95,-28.2,.046,2.64,.04,steel);
 }
 for(const y of [8.6,11.26])box(-36.815,y,-28.06,13.63,.12,.32,graphite);
 for(const x of [-44,-40,-36,-32]){
   lamp(x,11.72,-29.42,2.87);
   if(x>-43)box(x,11.53,-28.22,.78,.08,.04,white);
 }
 box(-36.99,8.56,-28.55,12.78,.09,.83,0xd1d8dc);
 box(-36.99,8.16,-28.3,12.78,.72,.23,iron);
 for(const x of [-42.25,-39.74,-37.8,-34.56,-31.6]){
   monitor(x,8.61,-28.48,pi,.83);
   box(x,8.631,-28.83,.53,.037,.15,iron);
   box(x-.4,8.62,-28.79,.25,.024,.31,0xe6e1d7,.13);
   box(x+.67,8.16,-28.54,.38,.72,.66,steel);
   if(x<-38||x>-34){
     const z=-29.65;
     shade(x,7.8,z,1.16,1.16);
     box(x,8.25,z,.5,.12,.5,navy);box(x,8.56,z-.27,.49,.56,.105,0x16449f,0,0,-.1);
     rod([x,7.87,z],[x,8.23,z],.047,silver);
     for(let j=0;j<5;j++)rod([x,7.91,z],[x+.32*Math.sin(j*1.257),7.83,z+.32*Math.cos(j*1.257)],.029,iron);
   }
 }
 box(-45.86,9.25,-30.54,.068,1.31,2.32,graphite);
 sign(-45.82,9.25,-30.54,2.25,1.14,screen,pi/2);
 // Recessed wayfinding is flush to the wall to keep the aisle clear.
 const route=stamp(c=>{
   c.fillStyle='#123964';c.fillRect(0,0,1024,256);
   c.fillStyle='#e3f7ff';c.font='900 141px Arial';c.fillText('02',43,168);
   c.fillStyle='#5cd1ff';c.fillRect(232,45,4,164);
   c.font='bold 25px Arial';c.fillText('H2    /    BUOYANCY LAB',284,89);
   c.fillStyle='#e3f7ff';c.font='bold 57px "Microsoft YaHei",sans-serif';
   c.fillText('实验池步道',280,174);c.fillText('总裁室',740,174);
   c.strokeStyle='#67d5fa';c.lineWidth=12;
   c.beginPath();c.moveTo(608,117);c.lineTo(576,149);c.lineTo(608,181);
   c.moveTo(671,117);c.lineTo(703,149);c.lineTo(671,181);c.stroke();
 });
 sign(-40.95,9.63,-31.99,5.3,1.325,route);
 for(const x of [-44.55,-37.35]){
   box(x,9.63,-31.982,1.69,.99,.042,graphite);
   sign(x,9.63,-31.957,1.61,.89,screen);
 }
 box(-40.95,7.959,-31.969,9.86,.31,.066,graphite);
 box(-40.95,8.126,-31.943,9.86,.026,.045,cyan);
 sign(-33,11.23,-31.804,1.98,.62,placard('楼梯间','01   RECEPTION     /     03   OFFICE'));
 // Test chamber: pool rim, blue gallery, two suspended tanks and inspection deck.
 const deck=tile(0x8c96a5,6,11),chamber=tile(0xa3aebf,9,6);
 box(-34.5,2.68,-18,23,.24,20,tile(0x35404a,12,12));
 box(-34.5,21.12,-18,23,.24,20,steel);
 box(-43.775,11.9,-8.065,4.394,18.2,.2,chamber);box(-30.585,11.9,-8.065,15.114,18.2,.2,chamber);
 box(-39.86,14.555,-8.065,3.38,12.89,.2,chamber);
 box(-46.1,11.9,-14.725,.2,18.2,13.45,steel);
 box(-46.1,16.4,-24.725,.2,9.2,6.55,steel);
 box(-46.1,4.41,-24.725,.2,3.22,6.55,steel);
 for(const z of [-27.93,-26.2,-24.41,-21.52])box(-46.1,8.93,z,.21,5.74,.12,iron);
 box(-46.1,9.63,-24.725,.24,.19,6.55,graphite);
 sign(-45.965,10.18,-22.92,2.45,.7,placard('一楼大厅','01   /   RECEPTION'),pi/2);
 box(-22.9,11.9,-11.25,.2,18.2,6.5,chamber);
 box(-22.9,7.99,-17.25,.2,10.38,5.5,chamber);
 box(-22.9,19.17,-17.25,.2,3.66,5.5,chamber);
 box(-22.9,7.99,-24,.2,10.38,8,chamber);
 box(-22.9,19.17,-24,.2,3.66,8,chamber);
 box(-34.5,19.17,-28.1,23,3.66,.2,steel);
 box(-41.25,14.59,-28.1,9.5,5.59,.2,steel);
 box(-29.75,12.5,-28.1,13.5,1.41,.2,steel);
 box(-34.5,5.18,-28.1,23,4.76,.2,iron);
 box(-26.5,9.68,-28.1,7.01,4.36,.2,steel);
 box(-45.95,7.67,-28.1,.1,.26,.2,iron);
 box(-34.5,11.89,-27.98,23,.2,.18,graphite);
 box(-29.75,13.29,-28.02,13.5,.25,.2,steel);
 box(-22.99,13.29,-24,.17,.25,8,steel);
 for(const z of [-25,-20,-15,-10]){
   box(-34.5,20.37,z,23,1.28,.29,graphite);
   for(const x of [-41,-34,-27])lamp(x,19.67,z,4.6);
 }
 // Deck lies above the basin floor. Gold perimeter bands run along the drop.
 for(const [x,z,w,d] of [[-44.68,-18,2.64,20],[-27.16,-18,8.32,20],[-37.34,-10.21,12.04,4.42],[-37.34,-27.24,12.04,1.52],[-42.43,-24.74,1.86,3.48]]){
   box(x,4.35,z,w,3.1,d,iron);
   box(x,5.98,z,w,.16,d,deck);
   box(x,5.58,z,w+.025,.12,d+.025,orange);
 }
 for(const [x,z,w,d] of [[-43.54,-17.61,.057,10.72],[-31.14,-19.46,.057,14.4],[-37.34,-12.26,12.04,.057],[-36.41,-26.64,10.49,.057],[-41.66,-24.91,.057,3.47],[-42.6,-23.16,1.87,.057]]){
   box(x,6.069,z,w,.013,d,yellow);
 }
 for(const z of [-23.14,-13.06,-8.15])box(-23.16,13.51,z,.34,14.97,.24,steel);
 box(-23.16,9.6,-18.1,.34,7.16,.24,steel);
 box(-23.12,10.37,-14.6,.31,.31,13,graphite);
 box(-23.2,17.61,-14.6,.52,.42,13.04,steel);
 // Far side pressure-control gallery.
 box(-36.32,10.03,-9.61,17.72,3.1,3.14,0x138cc2);
 box(-36.32,11.69,-9.61,17.9,.34,3.38,silver);
 box(-36.32,8.33,-9.61,17.92,.38,3.39,steel);
 for(let i=0;i<5;i++){
   const x=-43.36+i*3.52;
   box(x,10.13,-11.21,3.07,1.44,.16,graphite);
   box(x,10.13,-11.31,2.91,1.25,.07,0x98aebf);
   box(x,10.13,-11.36,.07,1.3,.045,steel);
   box(x,10.8,-11.39,3.02,.039,.05,white);
   box(x,8.082,-9.63,1.41,.033,.15,white);
   if(i===1){
     sign(x,9.16,-11.43,2.86,.62,placard('离心室   ↑','H3   /   CENTRIFUGE'),pi);
     for(const u of [x-1.67,x+1.67])box(u,7.08,-8.1,.078,2.03,.21,yellow);
     box(x,6.07,-9.73,2.28,.018,3.43,orange);
     continue;
   }
   box(x,7.09,-8.04,3.47,1.98,.08,iron);
   box(x,6.39,-8.098,3.47,.4,.04,blue);
 }
 box(-36.31,8.65,-11.25,17.6,.05,.1,cyan);
 for(const z of [-25.8,-20.2,-14.6,-9.06]){
   box(-45.79,13.5,z,.42,15,.49,graphite);
   box(-45.55,8.19,z+.26,.14,.085,.4,z< -20?red:white);
 }
 const back=placard('返回西梯','H2    /    WEST STAIR');
 for(const x of [-41,-34,-27]){
   sign(x,7.23,-27.976,1.69,.528,back);
   for(const dx of [-1.13,-.99]){
     for(const d of [-1,1])beam([x+dx+.09,7.23+d*.127,-27.953],[x+dx-.04,7.23,-27.953],.038,cyan);
   }
   box(x,6.29,-27.977,6.96,.038,.042,blue);
 }
 function vessel(x,y,z,r,len){
   const profile=[[.01,-len/2-.25],[r*.55,-len/2-.19],[r*.91,-len/2-.1],[r,-len/2],[r,len/2],[r*.88,len/2+.08],[r*.5,len/2+.16],[.01,len/2+.2]];
   mesh(new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),28),0x939ea8,x,y,z,0,0,pi/2);
   for(let i=0;i<=4;i++){
     const Z=z-len*.49+len*.245*i;
     mesh(new T.CylinderGeometry(r+.043,r+.043,.107,28),i%2?iron:steel,x,y,Z,0,0,pi/2);
   }
   for(const [s,d,m] of [[.69,.2,steel],[.33,.25,graphite],[.24,.28,iron]]){
     mesh(new T.CylinderGeometry(r*s,r*s,.14,24),m,x,y,z-len/2-d,0,0,pi/2);
   }
   for(const d of [-1,1])rod([x+d*r*.72,y+r*.72,z-len*.41],[x+d*r*.72,y+r*.72,z+len*.41],.047,iron);
 }
 for(const x of [-41.22,-36.49]){
   vessel(x,5.79,-17.58,1.66,9.67);
   for(const z of [-20.93,-14.22]){
     box(x,7.53,z,3.84,.28,1.28,iron);
     box(x,7.7,z,3.22,.077,1.06,silver);
     for(const d of [-1,1]){
       rod([x+1.58*d,7.72,z],[x+1.58*d,19.71,z],.037,graphite);
       box(x+1.58*d,7.86,z,.27,.25,.23,steel);
     }
   }
   for(const d of [-.88,.88])box(x+d,7.87,-17.56,.11,.26,6.84,steel);
 }
 vessel(-32.55,3.96,-20.34,.996,10.33);
 vessel(-27.85,7.64,-19.63,1.46,5.63);
 for(const x of [-29.21,-26.49])box(x,6.34,-19.63,.38,.56,6.7,steel);
 for(const z of [-23.16,-15.54]){
   box(-30.15,7.33,z,.45,2.52,.58,iron);
   box(-30.15,8.82,z,.83,.61,.9,steel);
   box(-30.15,9.18,z,.89,.12,1.04,silver);
 }
 // Guardrails for the open loop and both service staircases.
 const rail=(a,b,h=.86)=>{
   const count=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/1.6));
   for(let i=0;i<=count;i++){
     const [x,y,z]=a.map((p,k)=>p+(b[k]-p)*i/count);
     rod([x,y,z],[x,y+h,z],.028,iron);
   }
   for(const t of [.47,1])rod([a[0],a[1]+t*h,a[2]],[b[0],b[1]+t*h,b[2]],.035,t===1?yellow:steel);
 };
 // West inspection stair. Each tread matches the height in labFloor.js.
 const west=-44.63,drop=1.74;
 box(west,7.69,-27.925,2,.22,.15,steel);
 box(west,7.806,-27.924,1.97,.012,.082,yellow);
 for(let i=0;i<10;i++){
   const top=7.8-i*drop/10,z=-27.85+i*.35;
   box(west,top-.112,z+.175,2,.196,.35,steel);
   box(west,top-.036,z+.175,1.94,.072,.346,0x8896a2);
   box(west,top-.008,z+.338,1.95,.029,.043,i===0||i===9?yellow:silver);
 }
 for(const d of [-1,1]){
   const x=west+d;
   beam([x,7.65,-27.95],[x,5.96,-24.35],.15,iron);
   for(let j=0;j<=5;j++){
     const z=-27.85+.7*j,top=7.8-drop*j/5;
     box(x,(top+7.06)/2,z,.071,top-5.06,.074,iron);
     box(x,top+.98,z,.094,.041,.099,steel);
   }
   for(const h of [1,.5])rod([x,7.8+h,-27.85],[x,6.06+h,-24.35],h===1?.046:.029,h===1?yellow:silver);
 }
 // The north return bends around the bottom of the stair, leaving a
 // clear turn south and an uninterrupted perimeter around the test tank.
 const corners=[[-43.5,-23.08],[-43.5,-12.3],[-31.25,-12.3],[-31.25,-26.42],[-41.58,-26.42],[-41.58,-23.08]];
 for(let i=0;i<corners.length;i++){
   const [x,z]=corners[i],[u,v]=corners[(i+1)%corners.length];
   rail([x,6.06,z],[u,6.06,v]);
 }
 // A double approach behind the horizontal vessel. Sloped stringers,
 // tread noses and the continuous walking surface share both endpoints.
 const L=labPoolAccess(),brass=mat(0xffbc2f,{emissive:0x503100});
 const stairLabel=placard('黄梯上楼 ↑','H2   /   GALLERY ACCESS',true);
 for(const [n,s,b,t,count] of L.flights){
   const run=(s-n)/count,dh=(t-b)/count,dir=Math.sign(dh);
   for(let i=0;i<count;i++){
     const h=b+dh*(i+(dh>0?1:0)),z=n+run*(i+.5);
     box(L.x,h-.085,z,L.width,.17,run,steel);
     box(L.x,h-.026,z-dir*(run*.5-.017),L.width-.1,.055,.04,i%4===0?brass:silver);
   }
   for(const u of [-25.28,-23.4]){
     beam([u,b-.08,n],[u,t-.08,s],.13,iron,.23);
     rail([u,b,n],[u,t,s],.95);
   }
   // Ventilated side covers end at the open bay, under the stringers.
   const cut=dir>0?L.bay.n:L.bay.s;
   for(let i=0;i<count;i++){
     const lo=Math.max(n+i*run,dir>0?n:cut),hi=Math.min(n+(i+1)*run,dir>0?cut:s);
     const height=Math.min(b+dh*i,b+dh*(i+1))-6.06-.13;
     if(hi<=lo||height<.04)continue;
     const z=(lo+hi)/2;
     box(-25.28,6.06+height*.5,z,.069,height,hi-lo,steel);
     if(height>.53)box(-25.317,6.06+height*.5,z,.015,height*.63,(hi-lo)*.64,graphite);
   }
   const foot=dir>0?n:s;
   // The route marker hangs off the pool side, leaving both entrances open.
   box(-25.31,6.91,foot+dir*.32,.067,1.7,.084,graphite);
   box(-25.31,7.78,foot+dir*.32,.105,.075,.11,cyan);
   box(-25.92,7.32,foot+dir*.32,1.43,.49,.074,graphite);
   sign(-25.92,7.32,foot+dir*.27,1.34,.42,stairLabel,dir>0?pi:0);
   for(let i=0;i<2;i++)for(const f of [-1,1])
     box(L.x+.16*f,6.073,foot-dir*(.41+i*.38),.38,.02,.065,brass,dir*f*.53);
 }
 // Frame the open space under the landing. The lower deck is continuous.
 const bay=L.bay;
 for(const v of [bay.n,bay.s]){
   const s=v===bay.n?1:-1,u=(bay.l+bay.r)*.5,h=bay.cap-bay.b;
   box(u,bay.b+h*.5,v,bay.r-bay.l,h,.116,steel);
   box(u,bay.b+.9,v+s*.064,1.94,1.47,.018,graphite);
   for(let j=0;j<6;j++)box(u,bay.b+.58+j*.153,v+s*.082,1.67,.046,.044,iron);
   box(bay.l-.014,bay.b+h*.5,v,.065,h,.121,graphite);
   for(let j=0;j<3;j++)box(bay.l-.049,bay.b+.33+j*.575,v,.012,.236,.124,brass);
 }
 box(L.x,L.base-.11,L.z,L.width,.22,3.35,steel);
 box(L.x,L.base-.249,L.z,1.06,.058,.144,graphite);
 box(L.x,L.base-.282,L.z,.95,.011,.094,cyan);
 for(const u of [-25.28,-23.4]){
   box(u,L.base-.09,L.z,.13,.24,3.35,graphite);
   for(const v of [-18.05,-14.7]){
     box(u,7.35,v,.13,2.58,.13,iron);
     box(u,6.14,v,.21,.16,.21,steel);
   }
 }
 rail([-25.28,L.base,-18.05],[-25.28,L.base,-14.7],.95);
 for(const d of [-1,1]){
   rail([-23.4,L.base,L.z+d*1.675],[-23.4,L.base,L.z+d*.61],.95);
   box(-23.96,L.base+.009,L.z+d*.58,.92,.015,.056,brass);
 }
 // The two yellow stiles protrude above the deck as handholds. The lip is
 // cut out in buildSkywalk, so the view through every rung remains open.
 for(const d of [-1,1]){
   const v=L.z+d*.434;
   box(L.railX,(L.base+L.top+.81)/2,v,.081,L.top+.81-L.base,.068,brass);
   box(L.railX,L.top+.82,v,.092,.06,.077,graphite);
   for(const h of [L.base+.22,L.base+1.55,L.base+3.04,L.top-.135]){
     box(-23.285,h,v,.53,.071,.063,steel);
     box(-23.05,h,v,.07,.23,.14,iron);
     box(L.railX,h,v,.103,.148,.087,graphite);
   }
   box(L.railX,L.top+.49,v,.094,.29,.076,graphite);
   box(L.railX,L.top+.679,v,.093,.043,.075,warm);
 }
 for(let i=1;i<=14;i++){
   const h=L.base+L.rung*i;
   box(L.railX,h,L.z,.094,.057,.862,brass);
   box(L.railX-.052,h,L.z,.014,.031,.56,iron);
 }
 box(-23.038,10.53,L.z,.051,3.35,1.32,iron);
 for(const h of [9.62,10.88,12.14]){
   for(const d of [-1,1])box(-23.07,h,L.z+d*.147,.021,.063,.37,brass,0,0,d*.56);
 }
 for(const v of [L.z-.675,L.z+.675])box(-23.08,10.92,v,.055,3.87,.035,cyan);
 // The basin is entirely below the existing inspection deck. The water
 // never crosses a walkable surface. Its waves use the simulation clock.
 const clock={value:0};
 const water=new T.ShaderMaterial({
   uniforms:{clock},
   vertexShader:`
     uniform float clock;
     varying vec3 world;
     void main(){
       vec3 p=position;
       p.y+=.11*sin(clock*.31)+.018*sin(2.02*p.x+1.6*p.z+clock*1.7)+.012*cos(p.x*4.6-p.z*1.9-clock);
       vec4 at=modelMatrix*vec4(p,1.);
       world=at.xyz; gl_Position=projectionMatrix*viewMatrix*at;
     }`,
   fragmentShader:`
     uniform float clock;
     varying vec3 world;
     void main(){
       vec2 q=world.xz+vec2(37.34,19.45);
       vec3 eye=normalize(cameraPosition-world);
       float a=cos(q.x*2.02+q.y*1.6+clock*1.7);
       float b=sin(q.x*4.6-q.y*1.9-clock);
       float c=cos(q.y*13.2+sin(q.x*5.9+clock*.8)-clock*2.13);
       float d=sin(q.x*11.7+q.y*7.3-clock*1.36);
       vec3 normal=normalize(vec3(-.036*a+.055*b+.012*d,1.,-.029*a-.023*b+.029*c));
       float facing=max(0.,dot(normal,eye));
       vec3 ray=reflect(-eye,normal);
       vec2 floorUV=q+normal.xz*.74+eye.xz*.26;
       vec2 gap=abs(fract(floorUV*.867)-.5);
       float joint=1.-smoothstep(.009,.026,min(gap.x,gap.y));
       float shade=min(abs(q.x+3.88),abs(q.x-.85));
       float contact=1.-smoothstep(1.25,2.53,shade);
       contact*=1.-smoothstep(4.51,5.83,abs(q.y-1.87));
       float ripple=sin(floorUV.x*8.1+sin(floorUV.y*4.9+clock)+clock*.9)
                   +cos(floorUV.y*7.24+cos(floorUV.x*5.3-clock)-clock*.72);
       float edge=min(6.02-abs(q.x),7.03-abs(q.y));
       vec3 col=mix(vec3(.008,.099,.148),vec3(.018,.308,.396),.5+.26*ripple);
       col*=1.-.28*joint;
       col+=vec3(.038,.175,.183)*smoothstep(1.78,1.99,ripple);
       col+=vec3(.014,.199,.269)*(1.-smoothstep(.0,.86,edge));
       col*=1.-contact*.66;
       // Reflect a blurred pattern of the overhead glazing and strip lights.
       vec2 r=q+ray.xz*12.86/max(.23,ray.y);
       vec2 u=abs(fract((r+vec2(1.17,.56))/vec2(7.,5.))-.5);
       float lighting=(1.-smoothstep(.047,.106,u.y))*(1.-smoothstep(.27,.37,u.x));
       vec3 roof=mix(vec3(.035,.103,.184),vec3(.44,.81,1.),lighting);
       float fresnel=.13+.73*pow(1.-min(facing,1.),3.);
       col=mix(col,roof,fresnel);
       gl_FragColor=vec4(col,1.);
       #include <colorspace_fragment>
     }`
 });
 mesh(new T.PlaneGeometry(12.16,14.18,26,30),water,-37.34,5.346,-19.45,0,0,-pi/2);
 // Recessed lighting and depth markings run above the waterline.
 for(const [x,z,w,d] of [[-43.32,-17.72,.051,10.54],[-31.357,-19.45,.051,14.01],[-37.34,-12.455,12,.043],[-36.41,-26.44,10.14,.043],[-41.45,-24.77,.052,3.37],[-42.42,-22.96,1.89,.042]]){
   box(x,5.726,z,w,.071,d,cyan);
 }
 for(const x of [-39.85,-35.47,-32.28])for(const z of [-26.408,-12.503]){
   box(x,5.461,z,.36,1.05,.08,navy);
   for(let i=0;i<7;i++)box(x,5.161+i*.122,z,.107+(i%3===0?.151:0),.03,.093,white);
 }
 // Paired trusses hold the suspension lines above the pool.
 for(const z of [-25,-20,-15,-10]){
   box(-34.5,19.13,z,22.82,.138,.204,iron);
   for(let i=0;i<18;i++){
     const x=-45.84+i*1.26;
     beam([x,i%2===0?19.13:19.96,z],[x+1.26,i%2===0?19.96:19.13,z],.09,steel);
   }
   for(let i=-1;i<2;i++)box(-34.5+7.29*i,19.023,z,3.56,.069,.144,white);
 }
 return clock;
}

;
'use strict';
function buildSkywalk(K,passage){
 const {T,mat,tile,stamp,box,sign,beam,rod}=K,pi=Math.PI,y=13.4;
 const steel='#303943',trim='#181e23',stone=tile('#797671',4,2),mid='#737b83',amber='#ad541d',white='#c6c6bf';
 const ice=mat('#d1dae1',{emissive:0x303030}),strip=new T.MeshBasicMaterial({color:0xfff9e2});
 const glass=mat('#578391',{transparent:true,opacity:.12,depthWrite:false,side:T.DoubleSide});
 const lit=stamp((ctx,w,h)=>{
   let g=ctx.createLinearGradient(0,0,w,h);
   g.addColorStop(0,'#ffeb6a');g.addColorStop(.35,'#ffcc00');g.addColorStop(1,'#ef6724');
   ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
   ctx.fillStyle='#fffbd8';ctx.font='italic 900 78px Arial';ctx.fillText('SOL',22,125);ctx.fillRect(24,143,55,7);
   ctx.strokeStyle='#fff5bc';ctx.lineWidth=15;ctx.beginPath();ctx.arc(156,337,130,0,pi*2);ctx.stroke();ctx.lineWidth=4;
   for(let i=0;i<12;i++){
     let a=i*pi/6;ctx.beginPath();ctx.moveTo(156+Math.cos(a)*32,337+Math.sin(a)*32);ctx.lineTo(156+Math.cos(a)*120,337+Math.sin(a)*120);ctx.stroke();
   }
   ctx.font='bold 20px Arial';ctx.fillText('O R A N G E',22,490);
 },256,512);
 function vending(x,z,side){
   box(x,y+1.21,z,.76,2.42,1.39,trim);
   box(x,y+1.24,z,.78,2.35,1.36,'#525657');
   box(x+side*.405,y+1.22,z,.056,2.32,1.29,trim);
   sign(x+side*.44,y+1.29,z+.146*side,.92,2.1,lit,side*pi/2);
   box(x+side*.446,y+1.38,z-.47*side,.043,.33,.22,steel);
   box(x+side*.477,y+1.46,z-.47*side,.017,.08,.18,ice);
 }
 function floor(x,z,w,d,paving,ceiling){
   box(x,y-.11,z,w,.22,d,paving);box(x,y+4.08,z,w,.2,d,ceiling);
 }
 function wall(x,z,w,d,c,band=0){
   box(x,y+1.99,z,w,4,d,c);box(x,y+.087,z,w+.02,.174,d+.02,steel);
   if(band)box(x,y+.58,z,w+.016,.86,d+.016,band);
 }
 const etched=privacyBand(K);
 function windowWall(x1,z1,x2,z2,n){
   const dx=(x2-x1)/n,dz=(z2-z1)/n;
   for(let i=0;i<=n;i++){
     const x=x1+i*dx,z=z1+i*dz;
     box(x,y+2,z,.128,4,.128,steel);
     if(i===n)break;
     box(x+dx/2,y+2,z+dz/2,dx||.027,3.78,dz||.027,glass);
     // Fixed glass has a subtle printed band at eye level and a low rail.
     sign(x+dx/2-(dz?.022:0),y+1.31,z+dz/2-(dx?.022:0),dx||dz,.775,etched,dz?-pi/2:pi);
     box(x+dx/2,y+.897,z+dz/2,dx||.1,.071,dz||.1,steel);
     box(x+dx/2,y+.85,z+dz/2,dx||.061,.026,dz||.061,x1===-14.8?'#347797':'#b68145');
     for(let h of [.11,3.89])box(x+dx/2,y+h,z+dz/2,dx||.15,.22,dz||.15,steel);
   }
 }
 function bin(x,z,w,h,d){
   box(x,y+h/2,z,w,h,d,'#454d51');
   for(let k=0;k<=5;k++)box(x,y+h*(k+.25)/6,z,w+.026,.047,d+.026,'#222b31');
   for(let f of [-1,1])for(let s of [-1,1])box(x+f*w*.49,y+h/2,z+s*d*.49,.09,h+.018,.09,trim);
 }
 // Orange gallery above the observation bay.
 floor(-27.75,-30,17.5,4,tile('#706e69',15,3),stone);
 wall(-36.5,-30,.2,4,stone,amber);wall(-24.5,-32,11,.19,stone,amber);
 box(-27.75,y+.009,-30,17.4,.015,2.6,'#ca6728');
 for(let i=0;i<3;i++){
   const x=-28.35+i*2.39;
   box(x,y+2.03,-31.85,2.38,2.3,.14,trim);
   box(x,y+2.03,-31.75,2.25,2.14,.079,i===1?'#5c4032':'#403737');
   box(x,y+.9,-31.7,2.36,.1,.13,mid);
 }
 windowWall(-36.45,-28,-23,-28,5);
 floor(-21,-24,4,8,tile('#706e69',3,7),stone);
 windowWall(-23,-28,-23,-20,3);
 box(-21,y+.008,-24,2.5,.014,8,amber);
 // Window-side bay at the end of the orange gallery. The four floor
 // panels leave the exact same void as the walk surface and collision.
 const access=labPoolAccess(),well=access.well;
 const landingTile=tile('#68635b',3,2),warning=mat(0xf7b73d,{emissive:0x542e08});
 for(const [l,r,n,s] of access.slabs)
   box((l+r)/2,y-.11,(n+s)/2,r-l,.22,s-n,landingTile);
 box(-22.3,y+4.08,-17.25,6.6,.2,5.5,stone);
 windowWall(-25.6,-20,-25.6,-14.5,2);
 windowWall(-25.6,-20,-23,-20,1);
 wall(-22.3,-14.5,6.6,.16,stone,amber);
 // Share the back of the white passage wall instead of drawing a second wall.
 box(-19.103,y+2,-17.26,.022,3.98,5.44,stone);
 box(-19.121,y+.59,-17.26,.018,.89,5.44,amber);
 box(-19.13,y+.087,-17.26,.027,.174,5.44,steel);
 box(-21,y+.008,-17.28,2.5,.014,5.44,amber);
 box(-22.771,y+.008,access.z,1.04,.014,1.68,amber);
 // Black edge trim, hazard paint and a recessed light at the head of the ladder.
 for(const u of [well.x1,well.x2]){
   const x=u+(u===well.x1?-.065:.065);
   box(x,y-.085,access.z,.13,.258,2.42,trim);
   for(let j=0;j<10;j++)box(x,y+.049,well.z1+.112+j*.221,.117,.012,.121,warning,-.48);
 }
 for(const v of [well.z1,well.z2]){
   const z=v+(v===well.z1?-.066:.066);
   box(access.x,y-.085,z,1.8,.258,.13,trim);
   for(let j=0;j<8;j++)box(well.x1+.112+j*.225,y+.049,z,.108,.012,.123,warning,-.48);
   box(access.x,y-.23,z,1.96,.065,.13,steel);
   box(access.x,y-.27,z,1.23,.027,.081,strip);
 }
 box(-25.572,y-.23,-17.25,.182,.42,5.51,steel);
 box(-25.669,y-.27,-17.25,.027,.066,5.32,warning);
 box(-25.692,y-.19,access.z,.063,.52,1.77,trim);
 for(const x of [-24.2,-20.18]){
   box(x,y+.35,-14.64,1.04,.44,.084,trim);
   box(x,y+.37,-14.699,.94,.27,.056,strip);
 }
 for(const v of [-16.4,-20.27,-24.04]){
   box(-21,y+3.915,v,1.56,.125,.36,steel);
   box(-21,y+3.84,v,1.34,.031,.238,strip);
 }
 for(let j=0;j<3;j++)for(const f of [-1,1])
   box(-21+f*.176,y+.021,-18.68-j*.412,.438,.009,.067,warning,-f*.57);
 wall(-19,-29.4,.2,5.2,stone,amber);wall(-19,-22.2,.2,4.4,stone,amber);
 box(-19,y+3.61,-25.6,.24,.78,2.4,stone);
 for(let f of [-1,1])box(-19,y+1.55,-25.6+1.21*f,.38,3.1,.14,steel);
 box(-19,y+3.11,-25.6,.38,.22,2.59,trim);
 // Glass leaves retract into the wall pockets on both sides.
 for(let f of [-1,1]){
   box(-18.96,y+1.54,-25.6+f*1.125,.075,3.07,.075,mid);
   box(-18.86,y+1.73,-25.6+f*1.208,.105,1.56,.046,strip);
 }
 box(-19,y+.012,-25.6,.27,.022,2.32,trim);
 box(-19,y+.027,-25.6,.08,.01,2.21,amber);
 function plaque(caption,code){
   return stamp((c,w,h)=>{
     c.fillStyle='#1e2b34';c.fillRect(0,0,w,h);
     c.fillStyle='#ffad4e';c.fillRect(0,0,16,h);
     c.fillStyle='#f6f4ee';c.font='bold 86px "Microsoft YaHei",sans-serif';c.fillText(caption,48,110);
     c.fillStyle='#95d9f7';c.font='bold 34px Arial';c.fillText(code,52,167);
   },640,208);
 }
 sign(-25.729,y-.19,access.z,1.57,.46,plaque('爬梯上楼','H2    /    LADDER'),-pi/2);
 sign(-19.13,y+1.91,access.z,2.55,.79,plaque('← 总裁室','EXECUTIVE    /    LINK'),-pi/2);
 sign(-23.58,y+1.535,-14.598,2.75,.87,plaque('↓ 实验池','H2    /    LADDER DOWN'),pi);
 sign(-18.85,y+3.56,-25.6,1.89,.61,plaque('浮力室','H2   /   BUOYANCY    03'),pi/2);
 sign(-19.15,y+3.56,-25.6,1.89,.61,plaque('总裁室','EXECUTIVE   /   LINK'),-pi/2);
 sign(-33,y+3.53,-31.79,2.38,.73,plaque('观察室  ↓','02   /   CONTROL ROOM'));
 sign(-19.16,y+3.49,-10.3,1.81,.59,plaque('浮力室  ←','H2   /   BUOYANCY'),-pi/2);
 sign(-18.84,y+3.49,-10.3,1.81,.59,plaque('总裁室','EXECUTIVE   /   03'),pi/2);
 vending(-22.64,-31.42,-1);
 bin(-27.6,-31.12,1.08,.57,.69);bin(-19.8,-23.85,.92,1.95,.78);
 for(let x of [-34,-29,-24,-20]){
   box(x,y+3.91,-30,.72,.09,.41,trim);box(x,y+3.85,-30,.58,.03,.28,strip);
 }
 // The white connection runs south, with the north plaza to the left.
 floor(-16.9,-17.97,4.2,18.06,tile('#c4c4c4',4,18),'#5b626a');
 wall(-16.9,-27,4.2,.16,ice);windowWall(-14.8,-27,-14.8,-10,7);
 wall(-14.8,-9.47,.13,1.06,ice);
 // The corridor bends to the left toward H2. The sign is visible on approach.
 box(-16.9,y+.48,-26.907,4.17,.619,.045,'#245775');
 box(-16.9,y+.846,-26.89,4.16,.048,.05,'#458caf');
 for(let i=0;i<4;i++)box(-18.71+i*1.2,y+2.35,-26.91,.022,3.04,.034,mid);
 box(-16.91,y+2.25,-26.869,3.11,1.044,.104,trim);
 sign(-16.91,y+2.25,-26.809,3, .98,plaque('←  浮力室','H2   /   BUOYANCY    03'));
 box(-16.91,y+3.74,-26.73,3.76,.188,.44,steel);
 box(-16.91,y+3.64,-26.63,2.64,.041,.132,strip);
 // Lead-in strip follows the bend and ends on the recessed door track.
 box(-16.56,y+.012,-18.41,.081,.018,13.96,'#397c9f');
 box(-17.7,y+.012,-25.42,2.35,.018,.081,'#397c9f');
 for(let j=0;j<3;j++)for(const q of [-1,1]){
   const z=-24.98+j*.41;
   box(-16.56+q*.18,y+.017,z,.44,.017,.061,'#397c9f',-q*.55);
 }
 // This opening goes directly into the white spawn hall. Keep the blue
 // vestibule around the corner open as a second way through.
 const {left,right,z:doorZ,top}=passage,center=(left+right)/2,width=right-left;
 for(const [l,r] of [[-19,left],[right,-14.8]])wall((l+r)/2,doorZ-.34,r-l,.09,white);
 box(center,y+(top+4)*.5,doorZ,width,4-top,.85,white);
 for(const x of [left-.055,right+.055]){
   box(x,y+top/2,doorZ,.134,top,.93,steel);
   for(const f of [-1,1])box(x,y+1.62,doorZ+f*.474,.036,2.28,.016,strip);
 }
 box(center,y+top+.052,doorZ,width+.24,.131,.94,trim);
 box(center,y+.008,doorZ,width,.015,.9,steel);
 for(const f of [-1,1])box(center,y+.018,doorZ+f*.385,width,.005,.05,'#ffad4e');
 sign(center,y+3.56,doorZ-.436,1.91,.62,plaque('总裁室  ←','EXECUTIVE   /   03'),pi);
 sign(center,y+3.56,doorZ+.436,1.91,.62,plaque('浮力室','BUOYANCY   /   03'));
 wall(-19,-15.8,.18,8.4,white);
 box(-19,y+3.55,-10.3,.18,.9,2.6,white);
 for(let f of [-1,1])box(-19,y+1.58,-10.3+f*1.3,.29,3.16,.16,steel);
 box(-19,y+3.09,-10.3,.35,.19,2.71,steel);
 for(let z=-25.85;z<-7;z+=2.9){
   box(-16.45,y+3.95,z,.16,.065,2.89,steel);
   box(-16.45,y+3.896,z,.055,.027,1.5,strip);
   if(z>-24.3&&z<-11.7)box(-18.9,y+1.98,z,.018,3.96,.021,mid);
 }
 vending(-18.39,-19.3,1);
 for(let z of [-21.2,-16.73,-12.34]){
   box(-18.59,y+1.97,z,.98,3.94,.27,ice);
   box(-18.53,y+.09,z,1.13,.18,.34,steel);
 }
 for(let f of [-1,1])for(let j of [-1,1])box(-18+f*.68,y+1.27,-15.33+j*1.06,.081,2.54,.081,trim);
 for(let k=0;k<3;k++){
   box(-18,y+.04+k*.83,-15.33,1.42,.09,2.18,steel);
   for(let j=0;j<3;j++){
     const z=-16.016+j*.689;
     box(-18,y+.48+k*.83,z,1.29,.765,.65,k===1?'#868d93':'#a7a5a1');
     box(-18,y+.48+k*.83,z,1.32,.777,.038,'#3c5065');
   }
 }
 beam([-18.64,y+.18,-16.4],[-18.64,y+2.42,-14.26],.039,trim);
 bin(-15.46,-10.01,1.13,1.82,1.14);
 // Recessed blue-striped vestibule, before the playable west passage.
 K.layer('vestibule');
 floor(-20.92,-8.76,3.84,6.8,tile('#a8b1b0',3,6),'#808586');
 const blue='#05465e';
 wall(-20.92,-12.16,3.86,.19,white,blue);wall(-22.84,-8.74,.18,6.82,white,blue);
 wall(-20.92,-5.36,3.86,.17,white,blue);wall(-19,-8.24,.19,1.58,white,blue);
 for(const z of [-7.46,-5.4])box(-19.11,y+1.5,z,.26,3,.15,steel);
 box(-19.09,y+3.48,-6.43,.25,1,2.15,steel);
 box(-19.1,y+.012,-6.43,.27,.024,2.15,steel);
 bin(-22.12,-8.92,1.19,2.01,1.11);
 for(let z of [-10.27,-6.61])box(-20.6,y+3.91,z,.78,.08,.42,strip);
 box(-20.12,y+.04,-5.55,.54,.07,.07,mat('#158940',{emissive:0x18d24a}));
}

;
'use strict';
// The executive doorway leads into two parallel southbound corridors.
// Geometry is already in game coordinates, on the caller's active layer.
function buildEastGallery(K){
 const {T,box,mat,stamp,tile,mesh,sign}=K,pi=Math.PI;
 const ink='#142029',steel='#32414b',edge='#536069',joint='#859196',pale='#bdc7ca';
 const wall=mat('#c6cfd0',{emissive:0x121b20}),white=mat('#eeeae6',{emissive:0x302927});
 const green=mat('#258846',{emissive:0x062504}),ice=new T.MeshBasicMaterial({color:0xccf1ff});
 const sun=new T.MeshBasicMaterial({color:0xffefd6}),lime=new T.MeshBasicMaterial({color:0x74ff78});
 const etched=privacyBand(K);
 const glass=mat('#789faa',{transparent:true,opacity:.115,depthWrite:false});
 const floor=tile('#9eacb1',3,18),inner=tile('#cbc7c5',3,15);
 floor.emissive.setHex(0x0e1319);inner.emissive.setHex(0x1c1918);
 function slab(x,z,w,d,paving){
   box(x,-.105,z,w,.21,d,paving);
   box(x,4.2,z,w,.2,d,paving===inner?'#b1b5b6':'#626e75');
 }
 slab(21.85,-6.55,4.3,5.1,tile('#829499',3,4));
 slab(22,5,4,18,floor);slab(26,4,4,20,inner);
 function end(x,w,z,band=false){
   box(x,2.05,z,w,4.1,.16,band?white:wall);
   box(x,.092,z,w,.184,.24,steel);
   box(x,3.985,z,w,.23,.23,steel);
   if(band)box(x,.609,z,w,.86,.176,green);
   for(let i=1;i<=2;i++)box(x+(i/3-.5)*w,2.5,z,.019,2.94,.175,joint);
 }
 end(21.85,4.3,-9.1);end(19.85,.3,-4);end(22,4,14);end(26,4,14,true);end(26,4,-6,true);
 // The stripe is confined to the interior faces. Keep door thresholds open.
 function run(x,a,b,innerSide=0){
   const z=(a+b)/2,d=b-a,n=Math.ceil(d/1.82);
   box(x,2.05,z,.16,4.1,d,x===28?white:wall);
   box(x,.1,z,.245,.2,d,steel);box(x,4,z,.24,.2,d,steel);
   if(innerSide){
     box(x+innerSide*.087,.61,z,.022,.86,d,green);
     box(x+innerSide*.084,2.57,z,.012,3.05,d,white);
     box(x+innerSide*.097,1.039,z,.008,.012,d,'#5ca064');
   }
   for(let i=1;i<n;i++){
     const q=a+i*d/n;
     box(x,2.57,q,.186,3.05,.012,joint);
     box(x,.615,q,.2,.84,.011,innerSide?'#466756':joint);
   }
 }
 run(24,-9.1,-6);run(24,-6,-4.3,1);run(24,-1.7,9,1);run(24,11.6,14,1);
 run(28,-6,8.55,-1);run(28,11.45,14,-1);
 function portal(x,z,w,outlet=false){
   box(x,3.6,z,.16,1,w,white);
   for(const f of [-1,1]){
     const q=z+f*(w/2+.067);
     box(x,1.61,q,.338,3.22,.149,ink);
     box(x,1.55,z+f*(w/2-.007),.252,3.1,.028,edge);
     box(x-.172,.23,q,.019,.46,.114,steel);
     box(x-.172,2.72,q,.018,.33,.042,edge);
     box(x+f*.115,3.63,z,.076,.29,w-.04,ink);
     for(let j=-2;j<=2;j++)box(x+f*.156,3.63+j*.046,z,.009,.014,w-.155,steel);
     box(x+f*.176,3.206,z,.041,.037,.55,outlet?sun:ice);
     box(x+f*.145,.017,z,.036,.012,w-.01,edge);
   }
   box(x,3.208,z,.357,.216,w+.27,ink);
   box(x,3.113,z,.366,.046,w+.02,steel);
   box(x,.007,z,.35,.014,w,steel);
   for(let i=-2;i<=2;i++)box(x+.039*i,.017,z,.014,.008,w-.06,ink);
 }
 portal(24,-3,2.6);portal(24,10.3,2.6);portal(28,10,2.9,true);
 // Floor-to-ceiling western glass, backlit sill and recessed ceiling joints.
 const pane=new T.PlaneGeometry();
 for(let i=0;i<8;i++){
   const z=-4+i*2.25;
   box(20.015,2.05,z,.143,4.1,.099,ink);
   box(20.09,2.05,z,.012,3.89,.043,edge);
   sign(20.005,2.05,z+1.125,2.25,3.94,glass,pi/2);
   sign(20.009,1.22,z+1.125,2.25,.74,etched,pi/2);
   box(20.226,.009,z+1.125,.151,.018,2.125,sun);
   box(20.336,.009,z+1.125,.045,.018,2.15,'#d36239');
   box(22,4.075,z,4,.05,.039,steel);
 }
 for(const y of [.069,4.031])box(20.015,y,5,.212,.138,18,ink);
 for(const x of [20.35,23.67,24.3,27.7])box(x,4.06,5,.134,.08,18,steel);
 for(let i=0;i<6;i++){
   const z=-4.42+i*3.26;
   box(26,4.052,z,3.95,.094,.08,joint);
   box(26,3.977,z,1.36,.105,.39,steel);
   box(26,3.914,z,1.19,.028,.28,sun);
   box(22.23,4.025,z-1.63,.23,.14,2.97,steel);
   box(22.23,3.944,z-1.63,.057,.024,1.85,ice);
 }
 for(const x of [20.43,23.44])box(x,4.036,-6.55,.163,.128,5.08,steel);
 // Reflected window highlights and small pools of light on the floor.
 function glow(color){
   const m=stamp((c,w,h)=>{
     const g=c.createRadialGradient(w/2,h/2,1,w/2,h/2,w/2);
     g.addColorStop(0,color);g.addColorStop(1,'#00000000');c.fillStyle=g;c.fillRect(0,0,w,h);
   },128,128);
   m.blending=T.AdditiveBlending;return m;
 }
 function reflection(x,z,w,d,m){
   const g=pane.clone();g.scale(w,d,1);mesh(g,m,x,.013,z,0,0,-pi/2);
 }
 const shine=glow('#f6eee74c');
 for(let i=0;i<8;i++)reflection(20.75,-2.88+i*2.25,2.15,2.32,shine);
 reflection(20.96,-5.29,1.35,.74,glow('#12ff0dc9'));
 reflection(22.76,3.45,1.43,2.29,glow('#ffc42a6b'));

 // Narrow yellow drink dispenser facing the windows.
 const advert=stamp((c,w,h)=>{
   const g=c.createLinearGradient(0,0,w,h);
   g.addColorStop(0,'#fff193');g.addColorStop(.5,'#ffbe00');g.addColorStop(1,'#ff8b0c');
   c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#fff8d8';
   c.font='italic 900 104px Arial';c.fillText('SOL',19,133);
   c.font='bold 22px Arial';c.fillText('C  I  T  R  U  S',25,175);
   for(const [x,y,r] of [[146,365,117],[39,517,87]]){
     c.beginPath();c.arc(x,y,r,0,2*pi);c.fillStyle='#fff8df';c.fill();
     c.fillStyle='#ffaf0a';
     for(let i=0;i<10;i++){
       c.beginPath();c.moveTo(x,y);c.arc(x,y,r*.9,i*pi/5+.027,(i+1)*pi/5-.027);c.fill();
     }
   }
   c.fillStyle='#ffffff';c.font='bold 16px Arial';c.fillText('ORBITAL    /    330 ML',65,558);
 },256,576);
 box(23.49,1.215,3.45,.8,2.43,1.46,ink);
 box(23.058,1.407,3.45,.064,1.93,1.405,steel);
 sign(23.018,1.419,3.258,1.011,1.86,advert,-pi/2);
 box(23.021,1.47,3.951,.042,.77,.243,ink);
 box(22.997,1.674,3.951,.017,.128,.182,ice);
 for(let i=0;i<4;i++)for(let j=-1;j<=1;j++)box(22.997,1.494-i*.073,3.951+j*.064,.028,.049,.045,edge);
 box(23.015,.401,3.45,.134,.141,1.401,edge);
 box(23.062,.227,3.36,.061,.192,.798,'#080f12');
 box(23.013,.455,3.45,.091,.027,1.393,sun);
 // Keep high stacks behind the two crossover doors.
 function caseBox(x,z,w,d,h,y,c){
   box(x,y+h/2,z,w-.052,h-.061,d-.052,c);
   for(const f of [-1,1]){
     box(x,y+(f<0?.047:h-.047),z,w,.094,d,steel);
     for(const j of [-1,1]){
       box(x+f*(w/2-.047),y+h/2,z+j*(d/2-.047),.094,h,.094,ink);
       box(x+j*w*.28,y+h*.72,z+f*(d/2-.019),w*.21,h*.154,.038,ink);
       box(x+j*w*.28,y+h*.74,z+f*(d/2-.019),w*.154,h*.048,.04,edge);
     }
     for(let k=-2;k<=2;k++)box(x+f*(w/2-.019),y+h/2,z+d*.146*k,.038,h-.15,.041,steel);
   }
 }
 caseBox(20.55,-4.82,.82,.98,.68,0,'#667577');
 box(20.83,.179,-5.317,.166,.058,.023,lime);
 for(let j=0;j<2;j++){
   caseBox(23.29,6.84,1.18,1.59,.98,j*.98,'#284358');
   caseBox(26.52,13.13,1.91,1.41,1.045,j*1.045,'#2b4559');
 }
 box(21.02,1.26,13.79,1.61,2.52,.31,steel);
 box(21.11,.072,12.92,1.79,.144,1.31,ink);
 for(let j=0;j<3;j++){
   const x=20.52+j*.59;
   for(let k=0;k<2;k++)box(x,.482+k*.67,12.92,.581,.663,1.293,pale);
   box(x,.81,12.92,.045,1.355,1.31,'#446184');
 }
 // The sill projects into the open, walkable east side of the court.
 box(19.53,-.21,4.96,.92,.18,18.19,edge);
 for(let j=0;j<7;j++)box(19.51,-.084,-3.83+j*2.92,.92,.075,.091,steel);
}

;
'use strict';
// Ground floor assembly hall. The south wall and its stair belong to the link.
function buildBlackHall(K,machine){
 const {T,box,rod,beam,mesh,sign,mat,stamp,tile}=K;
 const pi=Math.PI,f=-4.2,iron=0x39464d,steel=0x596c75,silver=0x9ba8a8,dark=0x17262c,black=0x0a161a,
   white=0xd6dfe2,pale=0xacb7b5,green=0x0c6732,gold=0xc18427,brass=0x9e702e,blue=0x253995;
 const light=mat(0xaffaff,{emissive:0xb4ecff}),ice=mat(0x71a3f4,{emissive:0x6197df}),
   red=mat(0x891713,{emissive:0x890d05}),warm=mat(0xf8b35c,{emissive:0xffbd70});
 function cyl(x,y,z,r,h,c,axis='y',n=20,base=r){
   mesh(new T.CylinderGeometry(r,base,h,n),c,x,y,z,0,axis==='x'?pi/2:0,axis==='z'?pi/2:0);
 }
 const torus=(x,y,z,r,d,c,ry=0,n=24)=>mesh(new T.TorusGeometry(r,d,6,n),c,x,y,z,ry);
 const pool=(inner,mid)=>stamp((c,w,h)=>{
   const g=c.createRadialGradient(w/2,h/2,1,w/2,h/2,w*.5);
   g.addColorStop(0,inner);g.addColorStop(.48,mid);g.addColorStop(1,inner.slice(0,7)+'00');
   c.fillStyle=g;c.fillRect(0,0,w,h);
 },128,128);
 const shadow=pool('#04111aff','#020708a3'),wash=pool('#ffffe2de','#ffcb8840'),flare=pool('#ff7c1ac2','#ff3b002e');
 const patch=(x,y,z,w,d,m=shadow)=>mesh(new T.PlaneGeometry(w,d),m,x,y+.009,z,0,0,-pi/2);
 const wall=tile(0xbac1bf,5,3),slab=tile(0x647274,14,14);
 box(38,f-.11,-2,20,.22,20,slab);
 box(38,7.91,-2,20,.22,20,tile(0x535f68,6,5));
 box(28.06,1.8,-2,.2,12,20,wall);
 box(47.949,1.8,-7.56,.2,12,8.88,wall);
 box(47.949,3.21,-2.04,.2,9.18,2.16,wall);
 box(47.949,1.8,.02,.2,12,1.96,wall);box(47.949,4.485,6.5,.2,6.63,3,wall);
 box(47.949,5.89,3,.2,3.82,4,wall);
 box(34.12,1.8,-11.947,12.24,12,.2,wall);box(45.22,1.8,-11.947,5.56,12,.2,wall);
 box(41.34,3.09,-11.947,2.2,9.42,.2,wall);
 for(const side of [-1,1]){
   const x=38+9.92*side;
   if(side<0)for(let z=-9.5;z<8;z+=5)box(x,1.36,z,.17,9.95,4.96,green);
   else{
     for(const [z,d] of [[-7.56,8.88],[.02,1.96]])box(x,1.36,z,.17,9.95,d,green);
     box(x,2.47,-2.04,.17,7.7,2.16,green);
     box(x,5.17,3,.17,2.31,4,green);
   }
   for(let z=-11.8;z<=8;z+=4.9)if(side<0||z< -3.2||z>7.9)box(38+side*9.82,1.8,z,.3,12,.36,dark);
   for(const y of [-3.9,1.15,5.94,7.47]){
     if(side<0||y>4)box(x-side*.09,y,-2,.22,.19,20,iron);
     else for(const [z,d] of [[-7.56,8.88],[.02,1.96]])box(x-.09,y,z,.22,.19,d,iron);
   }
   for(let z=-11;z<=7;z+=3)beam([x,5.94,z],[x,7.47,z+1.5],.105,steel);
 }
 // Suspended catwalk trusses, perforated overhead light panels and conduit.
 for(const z of [-10.8,-6.2,-1.6,3,7.58]){
   for(const y of [6.62,7.3])box(38,y,z,19.72,.102,.13,steel);
   for(let i=0;i<20;i++){
     const x=28.2+i*.98;
     beam([x,i%2?7.32:6.62,z],[x+.98,i%2?6.62:7.32,z],.069,silver);
     if(i%2===0)box(x,6.98,z,.085,.72,.084,silver);
   }
   if(z>7)continue;
   for(const x of [31.4,37.95,44.65]){
     if(x===37.95&&z<2||x!==37.95&&z===3)continue;
     box(x,7.61,z+1.31,4.99,.24,1.61,dark);
     box(x,7.468,z+1.31,4.73,.05,1.39,silver);
     for(let i=-1;i<=1;i++)box(x,7.431,z+1.31+i*.395,4.54,.036,.216,i===0?light:0x89999e);
   }
 }
 for(const x of [29,35.7,37.92,45.86]){
   box(x,6.52,-2,.12,.13,20,iron);
   rod([x+.2,6.86,-11.81],[x+.2,6.86,7.86],.067,dark);
 }
 // The blue ribbed high bay is closed at the back. Its curved canopy
 // continues towards the room without posts obstructing the floor.
 const blueSkin=stamp((c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);
   g.addColorStop(0,'#85a2bc');g.addColorStop(.6,'#6290ba');g.addColorStop(1,'#213960');
   c.fillStyle=g;c.fillRect(0,0,w,h);
   for(let i=0;i<w;i+=16){
     c.fillStyle='#01204b56';c.fillRect(i,0,4,h);c.fillStyle='#aad9ff6e';c.fillRect(i+5,0,2,h);
   }
 },1024,512).map;
 const ribs=mat(0xccedff,{map:blueSkin,emissive:0x0a2854,side:T.DoubleSide});
 const bay=34.54;
 box(bay,.75,-11.85,10.8,9.9,.13,ribs);
 for(const x of [28.24,29.09,40.01,42.68,47.69])box(x,1.8,-11.76,.36,12,.31,dark);
 for(const y of [-1.46,.25,5.8])box(38,y,-11.7,19.94,.16,.18,steel);
 for(const x of [31.4,36.88])box(x,-1.95,-11.7,.126,4.45,.17,iron);
 const emblem=stamp(c=>{
   c.font='900 101px Arial';c.fillStyle='#e1edeb';c.fillText('HΛWK',145,109);
   c.save();c.translate(67,70);c.rotate(pi*.25);c.strokeStyle='#e1edeb';c.lineWidth=16;c.strokeRect(-37,-37,74,74);c.restore();
 },512,144);
 sign(33.81,-.64,-11.76,2.81,.79,emblem);
 mesh(new T.CylinderGeometry(5.31,5.31,3.19,32,1,true,-pi/2,pi),ribs,bay,.31,-10.23,0,0,-pi/2);
 const arc=(r,i,z)=>[bay+r*Math.cos(i*pi/25),.31+r*Math.sin(i*pi/25),z];
 for(let i=0;i<25;i++){
   for(const z of [-11.64,-10.32,-8.69])beam(arc(5.24,i,z),arc(5.24,i+1,z),z===-8.69?.24:.104,steel);
   beam(arc(5.21,i,-8.551),arc(5.21,i+1,-8.551),.082,i%5===0?silver:ice);
   if(i%4===0)beam(arc(5.22,i,-11.67),arc(5.22,i,-8.69),.097,silver);
 }
 for(const s of [-1,1]){
   const x=bay+s*5.25;
   box(x,-1.93,-11.67,.2,4.51,.18,steel);
   box(x,-1.93,-11.564,.076,4.5,.041,ice);
   beam([x,.31,-8.69],[x,-1.24,-11.71],.182,steel);
   beam([x,.31,-8.69],[x,.31,-11.71],.15,silver);
 }
 // Tilt the end plate into the arrival sightline. All rings, gussets,
 // access rails and hinge blocks live in the same local reference frame.
 const doorYaw=-.978,dc=Math.cos(doorYaw),ds=Math.sin(doorYaw);
 const local=(u,h,v)=>[44.927+u*dc+v*ds,h-.003,-7.535-u*ds+v*dc];
 const face=(u,h,v,w,a,b,m)=>box(...local(u,h,v),w,a,b,m,doorYaw);
 const disk=(u,h,v,r,len,m,n=32,r0=r)=>{
   mesh(new T.CylinderGeometry(r,r0,len,n),m,...local(u,h,v),doorYaw,0,pi/2);
 };
 const radial=(r,t,v)=>local(r*Math.sin(t),r*Math.cos(t),v);
 const front=mat(0x102931,{emissive:0x030809}),outer=mat(0xd7e3e1,{emissive:0x3b4542});
 for(const [v,r,d,c,n,b] of [[-.364,4.22,.677,steel,16,4.28],[-.245,4.311,.092,iron,16],
   [-.068,4.35,.228,outer,16],[.07,4.186,.18,outer,16,4.347],[.144,4.012,.133,dark,16],
   [.22,3.934,.088,front,16],[.305,2.73,.248,0xb5c9c7,16,2.556],[.405,2.505,.165,black,16],
   [.522,1.526,.292,steel,28],[.687,1.418,.17,iron,28,1.496],[.792,1.299,.114,0x677e7b,28,1.422]])
   disk(0,0,v,r,d,c,n,b);
 for(const [r,v,m] of [[1.3,.844,dark],[1.433,.713,silver],[2.51,.471,iron]])
   torus(...local(0,0,v),r,.043,m,doorYaw,36);
 for(let i=0;i<16;i++){
   const a=(i+.5)*pi/8;
   disk(3.85*Math.sin(a),3.85*Math.cos(a),.268,.061,.06,steel,6);
   disk(2.581*Math.sin(a),2.581*Math.cos(a),.468,.051,.083,dark,6);
   beam(radial(4.21,a,-.172),radial(4.21,a,-.676),.082,dark);
 }
 for(let i=0;i<10;i++){
   const t=i*pi/5;
   beam(radial(1.438,t,.567),radial(2.512,t,.493),.196,0x9caba9,.142);
   beam(radial(1.433,t,.675),radial(2.481,t,.53),.072,0xc5d1cd);
   for(const j of [-1,1])beam(radial(1.484,t+j*.104,.533),radial(2.45,t+j*.013,.491),.052,steel);
 }
 // Small service door cut into the hub, and the top maintenance catwalk.
 for(const s of [-1,1]){
   face(.897*s,-.07,.871,.032,1.429,.043,iron);
   for(const y of [-.649,.684])face(.867*s,y,.911,.156,.063,.091,steel);
 }
 beam(local(-.888,-.578,.873),local(.899,.623,.873),.051,steel);
 face(.168,2.805,.496,3.14,.123,.756,steel);
 for(const h of [3.208,3.638])face(.168,h,.832,3.172,.056,.058,dark);
 for(const u of [-1.386,-.34,.749,1.724])face(u,3.211,.836,.067,.832,.069,dark);
 for(const u of [1.726,2.287]){
   rod(local(u,2.826,.82),local(u,2.107,.82),.036,dark);
   rod(local(u,2.107,.82),local(u+.96,1.146,.82),.036,dark);
   rod(local(u+.96,1.146,.82),local(u+.96,-2.941,.82),.039,dark);
 }
 for(let i=0;i<15;i++){
   const y=2.688-i*.39,u=1.726+Math.max(0,Math.min(.96,2.107-y));
   rod(local(u,y,.822),local(u+.561,y,.822),.025,silver);
 }
 for(const s of [-1,1]){
   const u=2.953*s;
   face(u,-2.736,-.18,2.254,2.912,.637,steel);
   face(u,-3.934,.128,2.394,.536,.649,dark);
   face(u,-4.022,.525,1.14,.132,.189,warm);
   beam(local(s*1.848,-3.838,.422),local(s*4.023,-.474,.196),.212,outer);
   beam(local(s*3.984,-2.991,.203),local(s*3.984,.235,.136),.183,outer);
   const [x,,z]=local(u,-3.996,.897);
   patch(x,f+.014,z,3.691,3.603,flare);
   sign(...local(u,-3.732,.651),3.35,2.728,flare,doorYaw);
 }
 for(const q of [-1,1]){
   const z=-7.204+q*2.11;
   box(47.72,1.58,z,.25,9.62,3.96,wall);
   for(const y of [-1.155,4.637])box(47.49,y,z,.179,.234,4.03,dark);
   for(let i=0;i<6;i++)box(47.633,5.552,z-1.557+i*.59,.13,1.514,.265,white);
 }
 // Green service room and concrete upper story beside the east aisle.
 for(const [z,d] of [[.05,1.9]]){
   box(47,-.44,z,2,7.52,d,wall);box(46.99,-2.81,z,2.031,2.78,d+.027,green);
   for(const y of [-4.065,-1.393,2.97])box(46.937,y,z,2.23,.208,d+.047,iron);
   box(45.87,2.52,z,.3,.18,.64,dark);
   box(45.762,2.414,z,.196,.041,.46,warm);
   sign(45.969,1.29,z,d,2.87,wash,-pi/2);patch(44.5,f,z,4.91,5.6,wash);
 }
 // Continuous concrete ribbon above the long observation window.
 box(47,-3.235,4.499,2,1.93,6.998,green);
 box(47,2.656,4.499,2,2.846,6.998,wall);
 for(const y of [1.312,3.998])box(47,y,4.499,2.204,.147,7.014,iron);
 for(const z of [2.193,4.462,6.824]){
   box(45.965,3.72,z,.254,.145,.516,dark);
   box(45.855,3.64,z,.103,.044,.362,warm);
   sign(45.971,2.679,z,2.266,2.561,wash,-pi/2);
   box(45.958,-1.207,z,.137,.069,2.269,iron);
 }
 function crate(x,y,z,w,h,d,c){
   box(x,y,z,w,h,d,c);
   for(const q of [-1,1]){
     box(x,y,z+q*d*.44,w+.035,h+.034,.078,dark);
     box(x,y+q*h*.46,z,w+.058,.069,d+.031,steel);
     box(x-w/2-.03,y-.36*h,z+q*d*.44,.064,.106,.057,brass);
     box(x+q*w*.46,y,z,.071,h+.01,d+.078,dark);
   }
   box(x-w/2-.015,y,z,.061,.15,d*.173,iron);
 }
 patch(45.08,f,4.9,3.78,6.8);
 patch(44.72,f,5.4,2.44,4.24);
 for(const z of [3.93,5.71])crate(45.208,-3.488,z,1.512,1.386,1.702,z>5?dark:0x74776e);
 crate(45.23,-2.086,4.88,1.496,1.386,1.91,0x727770);

 // Narrow wall-mounted inspection deck. Suspension rods and cantilevers
 // leave the space between the two stacks unobstructed at head height.
 const ledge=-.934,tx=29.984,tz=-5.294;
 box(tx,ledge-.121,tz,3.517,.242,6.125,dark);
 box(tx,ledge+.012,tz,3.49,.039,6.08,steel);
 for(let i=0;i<6;i++){
   const z=-8.216+i*1.17;
   box(tx,ledge-.263,z,3.493,.196,.12,iron);
   box(31.682,ledge+.481,z,.055,.969,.073,black);
   if(i%2===0){
     box(28.344,.724,z,.164,9.92,.154,steel);
     beam([31.616,-1.176,z],[28.54,1.648,z],.085,0x47555a);
     box(31.611,1.617,z,.05,5.377,.055,dark);
   }
 }
 for(const h of [.454,.959]){
   box(31.68,ledge+h,tz,.059,.055,6.123,h>.76?gold:iron);
   for(const z of [-8.244,-2.336])box(tx,ledge+h,z,3.446,.063,.052,iron);
 }
 for(const x of [28.596,29.687,30.728])for(const z of [-8.243,-2.336])
   box(x,ledge+.457,z,.047,.981,.058,iron);
 box(31.753,ledge-.094,tz,.044,.085,6.12,0xc79836);
 box(tx,ledge-.123,-2.212,3.508,.115,.044,0xc79836);
 for(const z of [-7.57,-3.36]){
   box(30.229,-1.284,z,1.643,.076,.319,iron);
   box(30.229,-1.332,z,1.399,.047,.163,warm);
   box(30.232,f+.027,z+.71,.836,.058,.318,black);
   box(30.232,f+.061,z+.71,.703,.035,.173,warm);
   patch(30.284,f+.015,z+.781,3.365,2.599,wash);
   sign(29.77,f+.251,z+.98,2.244,2.439,wash);
   patch(29.529,f,z,3.386,4.085);
 }
 crate(29.082,f+.583,-7.332,1.291,1.123,1.588,0x605742);
 crate(29.085,f+1.789,-7.332,1.263,1.232,1.599,0x5b6152);
 crate(29.091,f+.474,-3.75,1.31,.888,1.823,0x4b5645);
 crate(29.091,f+1.333,-3.75,1.268,.825,1.813,0x7f7260);
 for(const z of [-6.424,-2.796]){
   box(29.645,f+.938,z,.139,1.856,.095,dark);
   for(let j=0;j<6;j++)box(29.642,f+.216+j*.244,z+.053,.144,.077,.039,brass);
 }
 // The upper cladding catches daylight above the dark service shelf.
 for(let i=0;i<3;i++){
   const z=-7.32+i*2.384;
   box(28.385,3.456,z,.104,5.137,2.294,wall);
   box(28.493,3.328,z-1.184,.195,6.353,.085,iron);
 }
 box(28.568,3.519,-7.311,.192,5.096,1.479,brass);
 box(28.678,3.532,-7.314,.037,5.034,1.285,light);
 sign(28.707,3.083,-7.27,5.332,7.014,wash,pi*.5);
 // Recessed shuttle tracks turn into the recessed platform, continuing
 // across the rear of the hall to the loading door.
 const tealSteel=0x46565c;
 for(const z of [-5.37,1.54]){
   box(37.03,f+.009,z,8.847,.012,.208,dark);
   for(const v of [-1,1])box(37.03,f+.016,z+v*.078,8.85,.014,.024,silver);
 }
 for(const x of [32.994,41.066]){
   box(x,f+.012,-1.946,.287,.016,14.336,black);
   for(const j of [-1,1])box(x+j*.107,f+.022,-1.946,.042,.013,14.334,silver);
   for(let j=0;j<21;j++)box(x,f+.024,-8.98+j*.686,.182,.017,.037,steel);
   for(const z of [-9.096,5.244]){
     box(x,f+.02,z,.48,.023,.276,iron);
     box(x,f+.035,z,.304,.008,.055,brass);
   }
 }
 for(const x of [32.522,41.535]){
   for(const z of [-7.12,-.36,4.176])box(x,f+.015,z,.041,.016,2.051,white);
   for(const z of [-5.67,1.981])box(x,f+.015,z,.642,.023,.051,white);
 }
 for(let i=0;i<6;i++){
   const x=34.13+i*1.158;
   box(x,f+.012,1.392,.626,.015,.081,0xcb914a);
   patch(x,f+.016,1.323,1.621,.952,flare);
 }
 for(const x of [33.242,40.76])patch(x,f+.018,-1.84,.81,6.072,flare);
 for(let j=0;j<2;j++){
   const z=.731+j*1.096,x=44.783;
   box(x,-2.855,z,1.891,2.579,1.037,dark);
   box(x-.953,-2.815,z,.041,2.318,.953,black);
   for(let k=0;k<9;k++){
     const y=f+.258+k*.254;
     box(x-.997,y,z,.056,.217,.878,0x233037);
     box(x-1.028,y,z-.119,.031,.079,.464,black);
     box(x-1.033,y,z+.278,.034,.063,.095,k%3?ice:warm);
   }
   for(const e of [-1,1])box(x-.994,-2.914,z+e*.492,.061,2.543,.058,steel);
   patch(x,f,z,3.653,2.911);
 }
 crate(44.413,-3.567,-4.149,1.836,1.232,1.472,0x4f5b5b);
 patch(44.402,f,-4.171,3.423,3.071);
 for(const z of [-4.73,-3.63]){
   box(43.479,-3.143,z,.053,.181,.085,0xb6541f);
   box(43.477,-3.853,z,.053,.133,.095,brass);
 }
 // Beam brackets, service valves and warm inspection lights above the
 // right-hand aisle. The gantry clears the console banks below it.
 for(const x of [42.732,45.682]){
   for(const y of [-1.238,-.883])box(x,y,1.892,.155,.143,8.413,dark);
   for(let i=0;i<10;i++){
     const z=-2.286+.829*i;
     beam([x,-1.236,z],[x,-.882,z+.438],.055,tealSteel);
     beam([x,-.882,z+.438],[x,-1.236,z+.829],.055,tealSteel);
   }
   for(const z of [.12,3.517,5.871])box(x,3.006,z,.049,7.791,.042,iron);
 }
 for(const z of [-2.21,.127,2.401,4.722,6.018]){
   box(44.19,-.985,z,3.147,.192,.327,steel);
   if(z<5)box(44.112,-1.121,z,1.558,.036,.106,light);
 }
 for(let i=0;i<4;i++)rod([43.08+i*.31,-.742,-2.184],[43.08+i*.31,-.742,6.029],.087,i===3?brass:tealSteel);
 box(46.927,-1.121,-2.042,2.17,.401,2.618,iron);
 for(const z of [-3.121,-.964]){
   box(47.721,-2.849,z,.209,2.727,.183,green);
   box(47.599,-1.851,z,.093,.446,.058,light);
 }
 box(47.638,-2.816,-.573,.227,.479,.218,black);
 box(47.511,-2.715,-.573,.029,.108,.122,0x86ff77);
 for(const z of [-9.387,-4.75,.097,5.33]){
   for(const v of [-1,1]){
     const x=v<0?28.365:47.639;
     box(x,5.909,z,.32,.221,.537,dark);
     box(x-v*.097,5.768,z,.188,.079,.219,light);
     sign(x-v*.192,4.48,z,3.781,2.994,wash,-v*pi*.5);
   }
 }
 // Under-stair cage and a maintenance trolley against the blind west wall.
 for(const x of [29.18,31.52])for(const z of [3.273,6.727]){
   box(x,f+1.091,z,.097,2.145,.097,dark);
   box(x,f+.191,z,.136,.382,.153,steel);
 }
 for(const z of [4.146,5.87]){
   crate(30.299,f+.523,z,2.033,.93,1.534,0x536464);
   crate(30.299,f+1.313,z,1.997,.581,1.417,0x475358);
 }

 // Isolated platform with a red recessed chassis and a lit instrument mast.
 const {x:sx,z:sz,deck,top,angle}=machine;
 patch(sx,f,sz,12.91,10.21);
 for(const dx of [-2.6,0,2.6])patch(sx+dx,f,sz,4.98,8.88);
 box(sx,-4.104,sz,7.4,.191,6,iron);
 box(sx,-3.902,sz,7.11,.257,5.74,black);
 for(const s of [-1,1]){
   box(sx,-3.948,sz+s*2.89,6.71,.093,.055,red);
   box(sx+s*3.566,-3.95,sz,.061,.088,5.37,red);
   for(const dx of [-2.94,-1.05,1.05,2.94])
     beam([sx+dx,-4.06,sz+s*2.936],[sx+dx+s*.143,-3.74,sz+s*2.956],.123,steel);
 }
 box(sx,-3.573,sz,7.4,.395,6,iron);
 box(sx,-3.428,sz,7.387,.082,6.028,dark);
 box(sx,-3.335,sz,7.411,.11,6.01,tile(0x667478,7,5));
 for(const s of [-1,1]){
   const x=sx+s*3.59;
   for(const dz of [-2.79,-1.37,0,1.37,2.79])
     box(x,-2.902,sz+dz,.049,.78,.049,brass);
   for(const y of [-2.54,-2.91])box(x,y,sz,.053,.047,5.69,gold);
   for(const d of [-1,1]){
     const z=sz+d*2.791;
     box(sx+s*2.74,-2.54,z,1.76,.042,.049,gold);
     box(sx+s*1.91,-2.904,z,.046,.78,.045,brass);
     box(sx+s*3.13,-3.196,z,.234,.156,.125,warm);
   }
 }
 patch(sx,-3.28,sz,4.65,3.81);
 // Service access is centred in the two existing gaps in the guardrails.
 // The tread over the lip meets the angled instrument roof at foot level.
 for(const {side,railZ,rung} of machine.ladders){
   const tread=sz+side*1.44;
   box(sx,top-.048,tread,.9,.074,.91,iron);
   for(let i=-4;i<=4;i++)box(sx,top-.006,tread+i*.098*side,.83,.012,.047,steel);
   box(sx,top-.034,railZ+side*.043,.9,.068,.031,gold);
   for(const s of [-1,1]){
     const x=sx+s*.417;
     box(x,(deck+top)/2,railZ,.056,top-deck,.065,gold);
     box(x,deck+.107,railZ,.086,.214,.089,dark);
     box(x,deck+.06,railZ+side*.046,.047,.042,.008,warm);
     for(const y of [deck+.298,-1.134,.512]){
       const length=y<-.8?1.24:.896;
       box(x,y,railZ-side*length*.5,.044,.06,length,steel);
       box(x,y,railZ,.076,.115,.08,brass);
     }
     box(x,top-.255,railZ,.063,.313,.078,dark);
   }
   for(let i=1;i<14;i++){
     const y=deck+i*rung;
     box(sx,y,railZ,.818,.042,.056,0xe8ab36);
     box(sx,y+.015,railZ,.542,.024,.061,i%4?steel:pale);
   }
   for(const s of [-1,1]){
     box(sx+s*.61,deck+.006,sz+side*2.43,.05,.012,.89,gold);
     box(sx+s*.61,deck-.068,sz+side*3.013,.24,.055,.018,warm);
   }
 }
 for(const [y,r,h,col,r2] of [[-3.191,.96,.178,dark],[-3,.79,.24,brass,.905],[-2.7,.56,.37,0xad8d59,.78],
   [-2.04,.542,.97,0xb68c58],[-1.52,.622,.17,steel],[-1.338,.822,.205,brass,.624],[-1.015,1.11,.471,iron,.731]]){
   cyl(sx,y,sz,r,h,col,'y',16,r2);
 }
 for(const y of [-2.91,-2.54,-1.586])cyl(sx,y,sz,.58,.059,0xb3a886);
 for(let i=0;i<8;i++){
   const a=i*pi/4,x=Math.cos(a),z=Math.sin(a);
   rod([sx+x*.724,-3.143,sz+z*.724],[sx+x*.724,-2.964,sz+z*.724],.049,iron);
   box(sx+x*.541,-2.057,sz+z*.541,.036,.899,.039,0xb38a55);
 }
 // A multilayer blanket shader is baked into a small crinkled foil map.
 let seed=42;
 const rand=()=>(seed=Math.imul(seed,16807)>>>0)/4294967296;
 const foil=stamp((c,w,h)=>{
   const t=c.createLinearGradient(0,0,w,h);
   ['#bbb27e','#fff6c7','#626950','#3d503e','#d4d4af','#516354','#ebe3b8'].forEach((col,i)=>t.addColorStop(i/6,col));
   c.fillStyle=t;c.fillRect(0,0,w,h);
   for(let j=0;j<1830;j++){
     const x=rand()*w,y=rand()*h,k=rand()*91+13;
     c.fillStyle=j%2?'#fffbded1':'#1728297c';c.beginPath();c.moveTo(x,y);
     c.lineTo(x+k*(.38+Math.sin(y*.03)*.23)+rand()*18,y+k);c.lineTo(x+rand()*6,y+rand()*17);c.fill();
   }
 },512,512).map;
 const blanket=mat(0xcfdbce,{map:foil,side:T.DoubleSide,emissive:0x0d120d});
 const wrap=mat(0xa57235,{map:foil,emissive:0x160f00});
 const orb=(x,y,z)=>[sx+x*Math.cos(angle)+z*Math.sin(angle),y,sz+z*Math.cos(angle)-x*Math.sin(angle)];
 const mod=(x,y,z,w,h,d,col)=>box(...orb(x,y,z),w,h,d,col,angle);
 mod(0,.43,0,2.36,2.32,2.17,wrap);
 mod(0,.42,0,2.39,1.85,2.191,0x514b37);
 mod(0,-.615,0,2.431,.123,2.25,brass);
 mod(0,1.467,0,2.431,.23,2.26,wrap);
 for(const s of [-1,1]){
   mod(1.125*s,.45,0,.086,2.11,2.254,gold);
   mod(0,1.52,s*.926,2.494,.093,.136,silver);
   mod(0,.421,s*1.1,2.15,1.91,.129,wrap);
   mod(-.29,.048,s*1.249,1.19,.913,.243,blanket);
   for(const v of [-1,1]){
     mod(-.29,.048+v*.436,s*1.375,1.23,.047,.039,brass);
     mod(-.29+v*.587,.048,s*1.373,.041,.839,.045,iron);
   }
   mod(.598,.182,s*1.181,.26,1.608,.21,steel);
   for(const [x,r] of [[-.73,.286],[-.028,.244],[.678,.157]]){
     rod(orb(x,.973,s*1.119),orb(x,.973,s*1.427),r,dark);
     rod(orb(x,.973,s*1.391),orb(x,.973,s*1.437),r*1.05,steel);
     rod(orb(x,.973,s*1.433),orb(x,.973,s*1.511),r*.77,iron);
     rod(orb(x,.973,s*1.502),orb(x,.973,s*1.518),r*.68,0x08191d);
   }
   mod(.6,.196,s*1.324,.196,1.021,.105,iron);
   for(const y of [-.338,.274,.693])mod(.6,y,s*1.383,.228,.065,.028,silver);
   for(const z of [-.602,0,.602]){
     mod(s*1.197,.378,z,.095,1.77,.115,iron);
     rod(orb(s*1.207,.483,z),orb(s*1.292,.483,z),.223,silver);
     rod(orb(s*1.291,.483,z),orb(s*1.315,.483,z),.178,steel);
   }
   // Offset reflectors on triangulated spars.
   for(let j=0;j<2;j++){
     const px=s*(j?2.32:2.99),py=(j?2.51:.093)-s*.396,pz=j?-.43:.216;
     const center=orb(px,py,pz),yaw=angle+s*.26,tilt=j?-.185:.167;
     for(const d of [-1,1]){
       const root=orb(s*1.121,(j?1.24:.146)+d*.23,d*.54);
       rod(root,center,.043,brass);
       rod(root,root.map((v,i)=>v*.74+center[i]*.26),.083,steel);
     }
     // Pleated, shallow reflector blankets. UVs run across each sheet
     // so the crumpled highlights catch light without a polar seam.
     const radius=j?1.167:1.071;
     const dish=new T.CircleGeometry(radius,30);
     for(const k of [-1,1]){
       const g=dish.clone(),p=g.attributes.position;
       for(let i=1;i<p.count;i++)p.setZ(i,k*(.049+rand()*.051));
       p.setZ(0,k*.171);g.computeVertexNormals();
       mesh(g,blanket,...center,yaw,k<0?pi+.68:0,tilt);
     }
     mesh(new T.TorusGeometry(radius,.047,6,30),0x938469,...center,yaw,0,tilt);
     const origin=new T.Vector3(...center);
     const onDish=(u,h,v)=>new T.Vector3(u,h,v).applyEuler(new T.Euler(tilt,yaw,0,'YXZ')).add(origin).toArray();
     for(let i=0;i<8;i++){
       const t=i*pi/4+.28,du=radius*Math.cos(t),dh=radius*Math.sin(t);
       box(...onDish(du,dh,.004),.104,.119,.153,i%2?gold:silver,yaw,t,tilt);
       rod(onDish(0,0,-.195),onDish(du,dh,-.046),.017,brass);
     }
     rod(onDish(0,0,-.234),onDish(0,0,-.113),.194,steel);
   }
 }
 // Paired robotic manipulators, white yokes and cobalt rotary housings.
 for(const s of [-1,1]){
   const x=sx+2.811*s,z=sz+.563*s+1.192;
   patch(x,-3.28,z,1.69,1.67);
   cyl(x,-3.187,z,.47,.187,silver,'y',10,.567);
   cyl(x,-3.007,z,.345,.219,white);
   cyl(x,-2.835,z,.417,.114,blue);
   const nodes=[[x,-2.662,z],[x+s*.123,-1.447,z-.132],[sx+s*1.993,-.213,sz+s*1.05+.1],[sx+s*1.104,-.076,sz+s*.776]];
   nodes.forEach(([u,y,v],i)=>{
     const r=i<2?.262:.182;
     cyl(u,y,v,r,.343,i===0?blue:steel,'z',14);
     for(const d of [-1,1]){
       cyl(u,y,v+d*.198,r*.903,.069,i===0?blue:white,'z',14);
       cyl(u,y,v+d*.236,r*.527,.022,steel,'z',10);
     }
     if(!i)return;
     const last=nodes[i-1],here=nodes[i];
     beam(last,here,.237,iron,.271);
     rod([last[0]+s*.155,last[1],last[2]-.148],[u+s*.158,y,v-.154],.032,dark);
     for(const d of [-1,1])beam([last[0]+.03*d,last[1],last[2]+d*.121],[u+.03*d,y,v+d*.121],i===3?.146:.296,outer,.087);
   });
 }
}

;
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

;
'use strict';
// H3. The raised instrument room, switchback glass and both bridge ends
// share the same survey coordinates as the walk surfaces and balustrades.
function detailCentrifuge(K,G,plan,A){
 const {T,box,mesh,beam,rod,sign,stamp,mat,tile}=K;
 const {patch,shade,pool,cyl,frame,iron,silver,ice,navy,steel,white,blue,acid,amber,red,gold,
   plate,fixture,hazard,screen,planet,monitor,glass,fade,cool,redSpill,orangeFloor}=A;
 const C=-7.34,V=C+4,D=C+1.2,both=[-1,1],pi=Math.PI,half=pi/2,{sin,cos}=Math;
 const lamp=fade('#f9ffffac','#91e5ff33'),warm=fade('#ffde9bb9','#ffbf5c35'),
   dim=fade('#040914ac','#0b102a60'),gray=0x8d9ba5,ink=0x121e2a,cyan=0x087389;
 const banner=stamp((c,w,h)=>{
   c.fillStyle='#0b687b';c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(w,h);c.lineTo(h*.94,h);c.fill();
   c.fillStyle='#d6f8fa';c.font='bold 68px Arial';c.fillText('CENTRIFUGE',h*1.1,103);
   c.font='bold 22px monospace';c.fillText('H3   /   ROTATION LAB',h*1.12,48);
   c.fillRect(w-138,63,80,6);c.fillRect(w-138,78,45,6);
 },832,134);
 const energy=stamp((c,w,h)=>{
   const g=c.createLinearGradient(0,0,w,h);
   g.addColorStop(0,'#fff789');g.addColorStop(.46,'#ffcb09');g.addColorStop(1,'#ea8604');
   c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#fff6bd';
   c.beginPath();for(const [x,y] of [[230,20],[53,271],[97,271],[48,412],[195,208],[147,208]])c.lineTo(x,y);c.fill();
   c.fillStyle='#21221b';c.font='900 italic 52px Arial';c.fillText('VOLT',14,389);
   c.fillRect(15,31,46,9);c.font='bold 15px Arial';c.fillText('E N E R G Y',18,412);
 },224,448);
 const data=stamp((c,w,h)=>{
   c.fillStyle='#051527';c.fillRect(0,0,w,h);c.fillStyle='#0d3d57';c.fillRect(0,0,w,30);
   c.fillStyle='#ddf5ff';c.font='bold 15px monospace';c.fillText('03   /   R O T A T I O N         CHANNEL  02',16,20);
   for(let j=0;j<3;j++){
     const x=20+j*137;c.fillStyle='#83d9f6';c.font='bold 21px monospace';c.fillText(['17.5','1.03','24.8'][j],x,58);
     for(let i=0;i<22;i++){
       const z=(2+cos(i*.42+j)*1.5+sin(i*28+j*.83)) * 11;
       c.fillStyle=i%6?'#299ec6':'#98ead6';c.fillRect(x+i*5,127-z,3,z);
     }
     c.strokeStyle='#608091';c.strokeRect(x-3,66,115,65);
   }
   for(let i=0;i<7;i++)for(let j=0;j<5;j++){
     c.fillStyle=j===0?'#329cf4':'#a8d7cd';c.fillRect(j*83+17,i*11+152,25+28*(.5+sin(i*8+j)*.5),i%3===1?4:2);
   }
   c.strokeStyle='#37bfea';c.lineWidth=5;for(const r of [45,64,75]){c.beginPath();c.arc(508,134,r,.5,r*.19);c.stroke()}
   c.fillStyle='white';c.font='bold 24px Arial';c.fillText('98%',483,144);
 },612,248);
 const decal=stamp((c,w,h)=>{
   c.fillStyle='#f9ffff';c.font='bold 56px Arial';c.fillText('H3',12,64);c.fillRect(96,13,3,58);
   c.font='bold 26px Arial';c.fillText('CENTRIFUGE',116,39);c.font='16px monospace';c.fillText('RESEARCH   LAB',116,63);
 },312,84);
 function wheel(x,y,z){
   cyl(x,y+.215,z,.044,.286,iron,8);
   for(const f of both){
     box(x,y+.099,z,.69,.055,.054,iron,f*.68);
     for(const j of both)cyl(x+f*.269,y+.056,z+j*.211,.056,.05,ink,8,half);
   }
   box(x,y+.46,z,.58,.133,.51,0x374956);
   box(x,y+.722,z-.222,.523,.482,.083,ink,0,0,-.12);
   box(x,y+.739,z-.267,.411,.287,.03,0x39454b,0,0,-.12);
   for(const f of both)box(x+.31*f,y+.608,z,.045,.22,.26,iron);
   patch(x,y,z,1.43,1.23);
 }
 for(const b of plan.art)if(b.group==='spin'){
   const {x,z,w,d,base:y,style:s}=b;
   if(s==='h3chair')wheel(x,y,z);
   if(s==='h3locker'){
     box(x,y+.904,z,w-.03,1.8,d,iron);
     for(const f of both){
       const t=z+f*d*.243;
       box(x-w*.49,y+.936,t,.045,1.65,d*.472,0x697981);
       for(let i=0;i<4;i++)box(x-w*.53,y+1.46+i*.055,t,.046,.028,.52,ink);
       box(x-w*.54,y+.949,t+.289,.063,.208,.062,frame);
       box(x-w*.55,y+1.253,t,.028,.083,.255,ice);
     }
   }
   if(s==='sunKiosk'){
     box(x,y+1.092,z,w,2.184,d,ink);box(x-w*.5,y+1.2,z,.044,1.828,1.128,steel);
     sign(x-w*.5-.029,y+1.2,z,1.064,1.77,energy,-half);
     box(x-w*.5-.014,y+.192,z,.063,.146,.72,0x080e15);
     box(x-w*.5-.03,y+1.04,z+.56,.076,.51,.16,steel);
     box(x-w*.5-.07,y+1.14,z+.56,.024,.053,.11,acid);
     patch(x-.65,y+.01,z,2.22,2.87,warm);
   }
   if(s==='h3seat'){
     box(x,y+.409,z,w,.137,d,steel);
     box(x,y+.681,z+.333,w,.574,.093,iron,0,0,.15);
     for(const f of both)box(x+f*w*.396,y+.204,z,.107,.408,.62,iron);
     for(let i=-2;i<=2;i++)box(x+i*.675,y+.49,z,.649,.117,.59,0x283541);
     patch(x,y,z,w+.7,1.98);
   }
   if(s==='eastDesk'){
     box(x,y+.44,z,w-.18,.88,d-.12,0xc6cfd0); box(x,y+.907,z,w,.106,d,0xe4e6e4);
     box(x-.72,y+.56,z,.134,.74,d-.19,0xe2e3d9);
     box(x-.786,y+.23,z,.037,.044,d-.18,white);
     box(x-.692,y+.964,z,.128,.229,d-.31,silver);
     box(x-.794,y+.714,z,.027,.105,d-.17,cyan);
     for(const j of both){
       monitor(x-.035,y+.957,z+j*1.29,half,.82);
       box(x-.081,y+1.43,z+j*1.29,.03,.31,.58,iron);
       box(x-.127,y+.987,z+j*.7,.34,.053,.28,frame);
     }
     for(let i=0;i<4;i++)box(x-.22,y+.976+.028*i,z-.06,.38,.022,.295,i===2?navy:ice,i*.05);
     patch(x,y,z,w+1.8,d+1.2);
   }
   if(s==='redDrum'){
     for(const j of [0,1]){
       cyl(x,y+.462+j*.913,z,.358,.902,0xbfc4bf,14);
       for(const k of [.136,.732])cyl(x,y+k+j*.913,z,.367,.122,0xb7232f,14);
       cyl(x,y+.9+j*.913,z,.352,.041,iron,14);
     }
     patch(x,y,z,1.61,1.62);
   }
 }
 // Cargo entry, looking south. The left sliding leaf is parked behind
 // the fixed door return. Match the blue stripe to the curved room beyond.
 for(const x of [-52.215,-49.031]){
   box(x,C+1.493,2,.142,2.98,.348,ink);
   box(x,C+1.51,1.809,.047,2.966,.033,silver);
 }
 box(-47.481,C+1.464,1.881,2.962,2.85,.076,0x999f9e);
 for(const x of [-48.831,-46.172]){
   box(x,C+1.418,1.772,.055,2.719,.041,steel);
   box(x,C+1.269,1.729,.095,.51,.045,frame);
 }
 box(-48.982,C+3.03,1.839,6.462,.175,.228,ink);
 box(-50.592,C+2.985,1.705,2.265,.035,.11,white);
 box(-50.618,C+.021,1.936,3.111,.028,.139,iron);
 for(const z of [-5.018,-1.342])fixture(-49.327,C+5.118,z,3.165);
 for(const z of [4.116,10.0,13.111])fixture(-50.688,V-.23,z,2.969);
 for(const y of [C,V]){
   fixture(-56.381,y+3.843,12.966,2.785);
   box(-55.633,y+.016,12.993,3.231,.028,1.893,orangeFloor);
   for(const f of both)box(-54.767,y+.034,13.005+f*.243,.123,.014,.675,ice,.741*f);
 }
 box(-50.628,C+.016,1.921,1.888,.028,5.833,orangeFloor);
 box(-45.331,C+.014,-3.258,11.363,.027,1.716,orangeFloor);
 box(-50.647,C+.012,-1.623,1.903,.021,4.89,orangeFloor);
 for(const x of [-48.32,-45.77,-43.07])for(const f of both)
   box(x,C+.041,-3.273+f*.198,.075,.013,.544,ice,-f*.693);
 for(const z of [16.533,19.244])for(const f of both)
   box(-50.626+f*.214,C+.032,z,.609,.012,.073,ice,-f*.752);
 for(const x of [-55.243,-57.562]){
   fixture(x,V+3.891,18,1.934,half);
   patch(x,C+2,19.99,3.036,1.774,lamp);
 }
 // Glazed horizontal strip above the rounded corner of the chamber.
 const shell=tile(0xa8b6bc,1,1,3.9);
 for(const f of both){
   const X=-39+f*7.74;
   for(let i=0;i<12;i++){
     const a=(i+.5)*pi/24;
     function arc(y,h,r,d,m){
       box(X+f*r*sin(a),C+y,6.26-r*cos(a),r*.133,h,d,m,-f*a);
     }
     arc(3.996,7.993,1.229,.227,shell);
     for(const y of [.106,3.93,4.108,7.91])arc(y,.156,1.358,.077,iron);
     arc(.93,.146,1.346,.054,navy);arc(4.93,.146,1.346,.054,cyan);
     arc(2.998,.991,1.35,.064,ink);
     arc(3,.868,1.381,.035,i%3?0x274251:0x445560);
     arc(3.186,.03,1.404,.025,steel);
     if(i%4===1)arc(3.05,1.02,1.396,.048,frame);
   }
   const x=-39+9.122*f;
   box(x,C+2.991,8.22,.076,1.023,3.992,ink);
   for(let i=0;i<3;i++){
     const z=6.908+i*1.32;
     box(x+f*.049,C+3,z,.032,.854,1.219,0x325160);
     box(x+f*.068,C+3.181,z,.027,.041,1.22,steel);
   }
 }
 // The red rises step onto a carpeted control gallery. Its window sill
 // stays below the observer's eye, no computer screens in the glass.
 const top=D+.005;
 box(-39,top,26,11.939,.01,5.71,tile(0x3c515f,3,3,1.02));
 box(-39,D+.24,23.964,7.9,.465,1.4,frame);
 for(let j=0;j<3;j++){
   box(-39,D+.472+j*.112,24.46-.227*j,7.88,.11,.387,j?steel:iron);
   box(-39,D+.522+j*.112,24.65-.227*j,7.86,.015,.017,silver);
 }
 box(-39,D+.63,23.546,7.9,.365,.71,navy);
 box(-39,D+.055,24.739,7.91,.056,.074,white);
 box(-39,D+1.88,23.13,7.83,.035,.047,steel);
 for(const j of both)box(-39+j*3.867,D+.43,23.94,.137,.831,1.379,iron);
 for(const x of [-42,-39,-36]){
   box(x,D+.419,28.494,2.68,.787,.677,0x0e1a25);
   box(x,D+.81,28.407,2.817,.067,.923,ice);
   for(const f of both){
     box(x+f*1.199,D+.402,28.262,.062,.784,.419,silver);
     box(x+f*.656,D+.859,28.125,.65,.036,.242,ink);
     for(let i=0;i<3;i++)box(x+f*.656,D+.881,28.055+i*.063,.542,.007,.014,steel);
   }
   box(x,D+.314,28.139,2.258,.345,.041,0x163447);
   for(let i=0;i<5;i++)box(x-.85+.42*i,D+.42,28.111,.29,.018,.016,i===3?acid:blue);
   const panel=(X,Y,W,H,M,n=0)=>{
     const a=-.085+.047*n;
     box(X,Y,28.58,W+.085,H+.08,.133,ink,pi,0,a);
     mesh(new T.PlaneGeometry(W,H),M,X,Y+.073*sin(a),28.58-.073*cos(a),pi,0,a);
     box(X+W*.44,Y-H*.5-.012,28.463,.044,.012,.018,acid);
   };
   if(x===-39){
     panel(x,D+1.98,2.82,.872,data);
     for(const f of both)panel(x+f*.717,D+1.165,1.318,.601,screen,2);
   }else{
     panel(x,D+1.792,2.812,1.239,planet);
     box(x,D+1,28.61,.104,.36,.103,steel);
   }
   patch(x,D+.021,27.812,4.24,2.96,cool);
 }
 box(-39,D+2.474,28.78,9.72,.104,.238,cyan);
 for(const f of both){
   for(const x of [-43.56,-33.638]){
     box(x+f*.3,D+1.327,28.074,.026,1.966,.019,blue);
     for(let i=0;i<20;i++)box(x+f*.219,D+.42+i*.091,28.061,.047,.055,.026,i%4===2?acid:blue);
   }
   const x=f<0?-50.109:-30.872;
   box(x,D+1.326,28.762,4.597,2.501,.126,navy);
   box(x,D+1.744,28.612,3.821,1.537,.186,ink);
   sign(x,D+1.806,28.509,3.621,1.278,f<0?data:planet,pi);
   patch(x,D+.011,27.997,4.877,3.704,cool);
   // Twin bays flank the instrument wall, with inset green status lights.
   for(const j of both){
     const X=x+j*2.062;
     box(X,D+1.278,28.432,.425,2.53,.764,0x223240);
     for(let i=0;i<17;i++){
       const y=D+.253+i*.12;
       box(X,y,28.04,.349,.094,.034,i%2?ink:steel);
       box(X-.11,y,28.016,.036,.026,.023,i%5?blue:acid);
       box(X+.052,y,28.016,.122,.012,.016,gray);
     }
   }
 }
 // Panels of glass follow the slope, with vertical end cuts. Use the
 // same line for every pane, its handrail and the collision boundary.
 const smoky=mat(0x386677,{transparent:true,opacity:.43,side:T.DoubleSide,depthWrite:false,forceSinglePass:true});
 function balustrade(x,y,z,u,h,v,clear,accent=iron){
   const n=Math.ceil(Math.hypot(u-x,v-z)/1.64);
   const at=(p,r)=>[x+p*(u-x),y+p*(h-y)+r,z+p*(v-z)];
   for(const r of clear?[.071,1.024]:[.082,.538,1.032])beam(at(0,r),at(1,r),r===1.024?.077:.05,r<1?iron:accent);
   for(let i=0;i<=n;i++){
     const p=i/n;
     beam(at(p,0),at(p,1.044),.056,iron);beam(at(p,0),at(p,.133),.119,steel);
     if(clear&&i){
       const a=(i-.987)/n,b=(i-.014)/n;
       const geom=new T.BufferGeometry();
       geom.setAttribute('position',new T.Float32BufferAttribute([...at(a,.09),...at(b,.09),...at(b,.974),...at(a,.974)],3));
       geom.setIndex([0,1,2,0,2,3]);mesh(geom,smoky);
     }
   }
 }
 for(const f of plan.stairs)if(f.style==='foyer'){
   for(const x of [f.l,f.r]){
     if(x===-24||x===-15){
       const u=x+(x===-24?.122:-.122);
       rod([u,f.h+.94,f.n],[u,f.h+f.rise+.94,f.s],.036,silver);
       continue;
     }
     balustrade(x,f.h,f.n,x,f.h+f.rise,f.s,true);
     beam([x,f.h-.12,f.n],[x,f.h+f.rise-.12,f.s],.216,iron);
   }
   const y=f.h+.5*f.rise;
   box(f.x,y-.255,f.z,f.w,.253,Math.hypot(f.d,f.rise),steel,0,0,-Math.atan2(f.rise,f.d));
   for(let i=0;i<12;i++){
     const z=f.n+(i+.5)*f.d/12,top=f.h+f.rise*(i+(f.rise>0?1:0))/12;
     box(f.x,top+.012,z-Math.sign(f.rise)*.152,f.w-.06,.008,.03,iron);
   }
 }
 balustrade(-23.94,V,15.97,-15.1,V,15.97,true);
 balustrade(-21.01,C+2,6.45,-17.99,C+2,6.45,true);
 for(const z of [11.75,16.25])balustrade(-44.39,V,z,-33.61,V,z,false,gold);
 for(const x of [-16.55,-22.46]){
   for(const z of [4,9,14,18.55])fixture(x,V+3.91,z,1.91,half);
   for(const z of [12.2,14.75])fixture(x,V-.22,z,1.76);
   patch(x,C,13.3,4.91,7.88,lamp);
 }
 box(-19.46,V-.13,15.98,8.87,.19,.141,iron);
 box(-19.46,V-.183,15.991,7.95,.036,.143,white);
 for(const x of [-23.848,-15.148]){
   const r=x< -20?half:-half;
   sign(x,C+3.33,8.03,5.77,7.44,lamp,r);
   for(const z of [6.9,9.61]){
     box(x,C+4.346,z,.153,.17,.413,iron);
     box(x,C+4.226,z,.161,.055,.376,white);
   }
 }
 sign(-19.5,C+4.54,2.125,7.84,5.64,lamp);
 box(-19.53,C+1.008,6.556,2.868,1.94,.061,steel);
 for(const f of both)box(-19.53+f*.667,C+.937,6.591,1.311,1.836,.042,iron);
 plate(-19.53,C+1.5,6.62,1.46,'设备间','H3   /   UTILITY',0,'#d4b66e');
 box(-19.526,C+.094,6.608,2.181,.044,.064,amber);
 box(-16.477,C+1.811,11.058,2.939,3.57,.103,0x163f5b);
 sign(-16.477,C+2.326,11.125,2.789,1.276,data);
 sign(-15.117,C+2.157,15.544,4.314,1.853,planet,-half);
 box(-19.9,C+2.169,20.53,4.969,1.954,.07,navy);
 sign(-19.9,C+2.169,20.48,4.887,1.839,screen,pi);
 patch(-19.67,C,18.89,7.39,4.227,cool);patch(-19.44,C+2,4.07,8.412,4.332,pool);

 sign(-20.67,V+2.74,11.092,6.28,1.09,banner);
 box(-21.6,V+.018,14.029,4.755,.033,2.33,orangeFloor);
 box(-18.49,V+.019,13.371,2.28,.031,4.864,orangeFloor);
 plate(-23.811,V+3.55,14.02,2.94,'离心环廊   ↑','H3   /   BRIDGE',half,'#8cd9ef');
 plate(-24.213,V+3.55,14.02,2.94,'东梯   ↓','H3   /   RECEPTION',-half,'#8cd9ef');
 // Retracted pressure doors have separate inner seals. The parked
 // leaves remain behind the jambs on the corridor side of each cut.
 const seal=tile(0xcfd4d0,3,3,3.2);
 for(const f of both){
   const x=-39+f*9;
   for(const y of [C,V]){
     for(const j of both){
       const z=14+j*2.96;
       box(x+f*.122,y+1.47,z,.112,2.919,1.87,ink);
       box(x+f*.185,y+1.459,z,.091,2.781,1.732,seal);
       for(const u of [.177,.938,2.459])box(x+f*.24,y+u,z,.026,.043,1.654,u<.3?steel:cyan);
       box(x+f*.251,y+1.456,z-j*.788,.065,2.816,.05,iron);
       box(x+f*.288,y+1.443,z-j*.584,.036,.428,.038,iron);
       box(x+f*.289,y+1.54,z-j*.472,.033,.157,.12,red);
       box(x+f*.136,y+.016,14+j*1.223,.066,.025,1.42,iron);
       box(x+f*.07,y+.021,14+j*1.223,.024,.018,1.42,white);
     }
     box(x+f*.05,y+3.41,14,.396,1.141,5.97,steel);
     box(x+f*.099,y+2.872,14,.432,.078,6.224,ink);
     box(x+f*.276,y+2.966,14,.065,.109,3.191,red);
     sign(x+f*.263,y+3.398,14,2.367,.654,decal,f*half);
     sign(x+f*.334,y+3.12,14,6.95,2.62,redSpill,f*half);
     patch(x+f*.578,y+.028,14,3.175,4.72,redSpill);
     for(const k of both)box(x+f*.09,y+2.379,14+k*1.994,.17,.91,.093,0x354650);
   }
   // Light from the lower bays reaches up the inner lip; the roof
   // rail is dark and segmented, not a second luminous ring.
   if(f>0)box(-39,C+3.406,14+f*8.83,4.152,.81,.372,steel);
   for(const y of [C,V]){
     if(f>0&&y===C)continue;
     box(-39,y+3.482,14+f*8.9,4.121,1.039,.307,0x33444f);
     box(-39,y+2.991,14+f*8.9,4.146,.088,.401,ink);
     box(-39,y+2.933,14+f*8.9,2.796,.061,.17,white);
     for(const g of both)box(-39+g*1.957,y+1.501,14+f*8.966,.134,3.01,.246,frame);
   }
   if(f>0)for(const y of [V+.453,V+1.359,V+2.785]){
     cyl(-39,y,14,.635,.034,steel,32);
   }
   for(const j of both){
     for(const s of [3.58,6.91,11.14]){
       const t=-39+f*s;
       for(const d of [0,.319])box(t+d*f,V+.042,14+j*.293,.076,.013,.674,ice,j*f*-.774);
     }
     for(const y of [C,V]){
       box(x+f*.078,y+1.397,14+j*2.009,.192,2.826,.195,iron);
       patch(x-f*3.73,y-.006,14+j*4.84,4.741,3.36,y===C?lamp:dim);
     }
   }
   for(const j of both){
     const t=-39+j*2.932;
     for(const i of [0,.245])box(t+f*.287+i*j,V+.033,14+f*1.457,.088,.016,.422,gray,-f*j*.534);
   }
 }
 for(let i=0;i<16;i++){
   const t=i*pi/8,s=sin(t),c=cos(t);
   if(Math.abs(c)>.462){
     box(-39+s*6.54,V-.326,14+c*6.54,1.864,.108,.362,white,t);
     box(-39+s*6.54,V-.29,14+c*6.54,2.049,.108,.543,frame,t);
     for(const f of both)box(-39+s*5.84+c*.805*f,V+.182,14+c*5.84-s*.805*f,.049,.191,.069,steel,t);
   }
   box(-39+s*5.832,V+3.391,14+c*5.832,.168,.106,.496,ink,t);
   if(i%2===1)box(-39+s*7.962,V+3.873,14+c*7.962,1.849,.082,.101,ice,t);
   if(i%4===2){
     box(-39+s*8.651,V+3.127,14+c*8.651,.526,.149,.154,frame,t);
     box(-39+s*8.551,V+3.098,14+c*8.551,.369,.066,.093,red,t);
     sign(-39+s*8.487,V+3.087,14+c*8.487,3.859,2.676,redSpill,pi+t);
   }
   if(i%4!==0)patch(-39+s*7.364,C,14+c*7.364,4.37,4.87,lamp);
 }
 // Flush arrow paint, split panels and corner floor markings.
 for(const f of both){
   const z=14+f*.24;
   for(const x of [-27.66,-27.3])box(x,C+.021,z,.095,.023,.672,ice,-.76*f);
   for(const z0 of [9.72,18.84,23.34])for(const d of [0,.28])box(-27.6+f*.254,C+.036,z0+d,.681,.02,.091,ice,-.62*f);
   for(const z0 of [10.16,17.647,19.1])box(-27.6+f*1.088,C+.013,z0,.045,.015,2.279,silver);
 }
 for(const x of [-27.6,-50.68]){
   box(x,C+.009,18.634,.048,.012,12.866,0xd89636);
   for(const z of [5.02,12.67,15.33,22.68])for(const f of both){
     box(x+f*.974,C+.027,z,.49,.009,.059,ice);
     box(x+f*1.189,C+.027,z+.139,.061,.009,.312,ice);
   }
 }
 box(-24.893,V+.014,14.029,1.792,.02,2.329,orangeFloor);
 box(-26.902,V+.014,18.49,1.14,.018,7.22,orangeFloor);
 for(const f of both)for(const x of [-25.948,-25.584,-20.81,-20.441])
   box(x,V+.052,14.03+f*.274,.074,.012,.726,ice,.729*f);
 // Data station and numbered pneumatic sliding doors in the upper aisle.
 slideDoor(-15.139,V,13.358,-half);
 slideDoor(-29.858,V,20.216,half);
 slideDoor(-26.811,V,28.84,pi);
 for(const [x,z,a] of [[-50.91,2.12,0],[-26.81,28.87,pi],[-29.89,20.218,half]]){
   box(x,V+3.261,z,2.734,.762,.046,0x0a7188,a);
 }
 for(const f of both)box(-24.119,V+1.841,18.288+f*2.221,.09,3.44,.094,frame);
 box(-24.155,V+.442,18.29,.083,.055,4.406,steel);
 box(-53.85,V+1.573,8.373,.057,.83,1.787,frame);
 sign(-53.807,V+1.583,8.375,1.651,.75,data,half);
 box(-53.847,V+.549,6.728,.07,.299,.864,ink);
 for(let i=0;i<5;i++)box(-53.797,V+.447+i*.051,6.728,.033,.025,.816,steel);
 slideDoor(-50.91,V,2.144,0);
 slideDoor(-46.071,C,2.149,0);
 slideDoor(-35.33,V,2.141,0);
 slideDoor(-24.14,C,11.42,-half);
 slideDoor(-53.859,C,21.71,half);
 function slideDoor(x,y,z,a){
   const part=(u,h,v,w,b,d,m)=>box(x+u*cos(a)+v*sin(a),y+h,z+v*cos(a)-u*sin(a),w,b,d,m,a);
   part(0,1.416,0,2.666,2.859,.104,ink);
   for(const j of both){
     part(j*.598,1.293,.056,1.175,2.549,.052,0xc8cbc6);
     part(j*.598,.124,.09,1.175,.142,.023,gray);
     part(j*.094,1.329,.116,.053,.451,.047,steel);
     part(j*.641,1.873,.098,.729,.106,.023,0x778890);
   }
   part(0,2.695,.077,1.017,.061,.062,white);
   part(-1.493,1.352,0,.224,.364,.109,ink);
   part(-1.493,1.424,.071,.132,.051,.037,red);
 }
 box(-34.588,C+2.18,-1.76,4.003,1.62,.076,ink);
 sign(-34.588,C+2.18,-1.71,3.902,1.545,data);
 fixture(-34.16,V-.33,.25,3.773);patch(-34.827,C,.476,6.865,3.65,cool);
 plate(-31.553,C+3.141,2.124,2.432,'数据室','H3  /  DATA',0,'#78dcf2');
 sign(-24.141,V+2.646,7.48,8.01,1.273,banner,-half);
 sign(-53.863,V+2.673,8.525,7.13,1.143,banner,half);
 for(const x of [-47.76,-45.76,-42.92,-35.42,-32.42,-30.77]){
   fixture(x,V-.234,3.95,1.693);fixture(x,V+3.923,3.54,1.757);
 }
}


;
'use strict';
// H4 lower transfer corridor, visitor hall and east stairs. All props of
// player height use the corresponding footprints in the shared floor plan.
function detailBlackWing(K,G,plan,A){
 const {T,layer,box,beam,rod,mesh,sign,tile,stamp,mat}=K;
 const {patch,pool,shade,cyl,frame,iron,steel,silver,ice,white,blue,acid,amber,red,gold,screen,planet,
   plate,fixture,hazard,fade,cool,redSpill,monitor}=A;
 const H=-4.2,B=H-.8,M=H+.5*4.2,pi=Math.PI,half=pi/2,both=[-1,1],{cos,sin}=Math;
 const green=0x218442,leaf=0x559624,cream=0xc8cfc9,dark=0x162228,mint=0x2e7364,ash=0x717b7c,
   bronze=0x8e4c24,chrome=0x8b9eaa,black=0x08131b,honey=0xd19841;
 const fog=fade('#eafeffb3','#96e8fc31'),warm=fade('#fff7d9db','#ff9f264d'),shadow=fade('#020714e1','#000d1674');
 const cone=stamp((c,w,h)=>{
   const g=c.createRadialGradient(w/2,17,6,w/2,0,h*.97);
   g.addColorStop(0,'#fff8e3df');g.addColorStop(.58,'#ffdaa333');g.addColorStop(1,'#ffad4500');
   c.fillStyle=g;c.beginPath();c.moveTo(w*.45,0);c.lineTo(w*.55,0);c.lineTo(w,h);c.lineTo(0,h);c.fill();
 },296,308);
 const whitepaint=stamp((c,w,h)=>{
   c.strokeStyle='#edf1e6de';c.lineWidth=5;c.strokeRect(8,8,w-16,h-16);
   c.fillStyle='#edf1e6da';c.font='bold 94px Arial';c.fillText('OPEN',121,108);
   for(const f of both){
     c.save();c.translate(256,72);c.scale(f,1);c.beginPath();c.moveTo(162,-36);c.lineTo(214,0);
     c.lineTo(162,36);c.closePath();c.fill();c.restore();
   }
 },512,144);
 const markings=stamp((c,w,h)=>{
   c.fillStyle='#d5e0d5';c.fillRect(0,0,w,h);c.fillStyle='#2c4142';c.fillRect(0,0,91,h);
   c.fillStyle='#f4c242';c.font='bold 45px Arial';c.fillText('H4',16,55);
   c.fillStyle='#172c2e';c.font='bold 14px monospace';c.fillText('ORBITAL / 0247',101,22);
   for(let i=0;i<45;i++)if(i%5!==1)c.fillRect(102+i*3,30,i%4===0?3:1,25);
   c.font='bold 12px monospace';c.fillText('CONTROLLED LOAD',101,71);
 },248,80);
 const fast=mat(0xc0e7ff,{transparent:true,opacity:.26,side:T.DoubleSide,depthWrite:false,forceSinglePass:true});
 const film=stamp((c,w,h)=>{
   c.strokeStyle='#eeffff52';c.lineWidth=3;
   for(let j=0;j<6;j++)for(let i=-1;i<7;i++){
     c.beginPath();c.moveTo(i*82-41,j*64);c.lineTo(i*82+42,j*64);c.lineTo(i*82-20,j*64-63);c.stroke();
   }
   c.fillStyle='#f0fff699';c.font='bold 41px Arial';c.fillText('H4',41,177);
 },492,256);
 function cases(x,y,z,w,d,h,m,pale=false){
   const edge=pale?0x7d929b:dark;
   box(x,y+h*.5,z,w-.052,h-.063,d-.052,m);
   for(const f of both){
     box(x,y+h*.49+f*(h*.5-.061),z,w,.108,d,edge);
     for(const j of both){
       box(x+j*(w*.5-.047),y+h*.5,z+f*(d*.5-.064),.11,h,.106,edge);
       box(x+j*w*.356,y+h*.5,z+f*(d*.5-.021),.057,h-.13,.082,edge);
       box(x+j*w*.357,y+h*.19,z+f*(d*.5+.02),.088,.124,.026,pale?0x4487ad:0xdf6a2a);
       box(x+j*w*.499,y+h*.5,z+f*d*.306,.061,h-.08,.081,edge);
     }
     box(x,y+h*.623,z+f*d*.499,w*.274,.127,.035,inkMetal);
     box(x,y+h*.648,z+f*d*.515,w*.186,.041,.044,silver);
     sign(x+f*w*.247,y+h*.338,z+f*(d*.5+.007),.283,.089,markings,f>0?0:pi);
   }
 }
 const inkMetal=0x26323a;
 function rack(x,y,z,w,d,h,a){
   const W=Math.abs(a)===half?d:w,D=Math.abs(a)===half?w:d;
   const unit=(u,b,v,i,j,k,m)=>box(x+u*cos(a)+v*sin(a),y+b,z-u*sin(a)+v*cos(a),i,j,k,m,a);
   unit(0,h*.5,0,W,h,D,iron);
   for(const f of both){
     const t=f*W*.244;
     unit(t,h*.497,D*.494,W*.437,h*.94,.043,black);
     unit(t+W*.18,h*.516,D*.539,.015,h*.799,.029,steel);
     for(let i=0;i<9;i++){
       const b=h*(.124+.094*i);
       unit(t-W*.03,b,D*.52,W*.314,h*.071,.023,i%2?0x344043:0x252e35);
       unit(t+W*.072,b,D*.547,.059,.017,.021,i%4===0?amber:i%3?acid:blue);
     }
     unit(t,h*.919,D*.532,W*.333,.035,.043,ash);
   }
   patch(x,y,z,w+1,d+.99);
 }
 for(const b of plan.art){
   if(b.group!=='south'&&b.group!=='fold')continue;
   const {group,style:s,x,z,w,d,base:y}=b,h=b.h-y;
   layer(group);
   if(s==='bank')rack(x,y,z,w,d,h,x>56?-half:0);
   if(s==='cart'||s==='tow'){
     box(x,y+.269,z,w,.19,d,steel);
     for(const j of both)for(const k of both)cyl(x+j*w*.424,y+.137,z+k*d*.367,.136,.123,black,10,half);
     if(s==='cart'){
       cases(x,y+.36,z,w*.95,d*.977,h-.4,0x626d6b);
       for(const j of both)rod([x-w*.471,y+.247,z+j*d*.433],[x-w*.471,y+h+.044,z+j*d*.433],.031,silver);
       rod([x-w*.471,y+h+.044,z-d*.433],[x-w*.471,y+h+.044,z+d*.433],.031,steel);
     }else{
       box(x,y+.477,z,w-.09,.28,d-.08,0xc4922c);
       box(x,y+.792,z-.47,1.353,.566,.626,0x353f41);
       box(x,y+.762,z+.27,1.257,.354,.75,0x536261);
       for(const j of both)box(x+j*.426,y+.562,z+.817,.293,.133,.049,white);
     }
     patch(x,y,z,w+.99,d+.81);
   }
   if(s==='cleanCase'){
     for(const f of both)cases(x+f*w*.25,y,z,w*.48,d,h,0xd6d8ce,true);
     patch(x,y,z,w+.93,d+1.1);
   }
   if(s==='bulk'){
     for(let i=0;i<2;i++)cases(x,y+i*h/2,z,w,d,h*.492,i?0x74786a:0x404e46);
     patch(x,y,z,3.257,3.66);
   }
   if(s==='labBench'){
     box(x,y+.41,z,w-.12,.793,d-.05,0x516962);box(x,y+.864,z,w,.103,d,0xdadad2);
     for(let i=-1;i<=1;i++){
       box(x+i*1.077,y+.435,z+d*.477,1.024,.706,.041,0xb9c4be);
       box(x+i*1.077,y+.652,z+d*.52,.396,.046,.056,iron);
       if(i!==0)monitor(x+i*1.097,y+.914,z-.115,.012,.719);
       box(x+i*1.057,y+.948,z+.194,.541,.042,.205,frame);
     }
     patch(x,y,z,w+.87,d+.98);
   }
   if(s==='sunKiosk'){
     box(x,y+1.07,z,w,h,d,iron);
     sign(x-w*.5-.009,y+1.254,z,1.228,1.605,A.drinks,-half);
     box(x-w*.5,y+.221,z,.073,.236,.78,black);
     patch(x-.65,y,z,2.266,2.457,cool);
   }
 }

 layer('south');
 // A single sheet rolls up across both marked cargo lanes. Horizontal
 // grooves and crossed bracing align on the two sides of the entrance.
 box(38,-1.078,8.17,7.972,1.681,.153,0x485040);
 for(let i=0;i<11;i++)box(38,-.379-i*.135,8.263,7.947,.032,.037,0x333d39);
 for(let i=-1;i<=1;i++)for(const f of both)
   beam([38+i*2.642-1.236,-1.06+f*.699,8.33],[38+i*2.642+1.236,-1.06-f*.699,8.33],.066,0x606960);
 box(38,-1.858,8.27,8.008,.153,.279,0xd69219);
 for(const f of both){
   box(38+f*3.992,H+1.821,8.254,.303,3.64,.383,frame);
   box(38+f*3.817,H+.871,8.254,.135,1.76,.195,iron);
   for(const z of [9.16,13.815]){
     const x=38+f*4.818;
     box(x,H+2.538,z,.179,.563,.273,black);
     box(x-f*.11,H+2.49,z,.061,.408,.177,amber);
     sign(x-f*.159,H+2.48,z,2.38,2.76,warm,-f*half);
   }
   box(38+f*4.875,H+2.814,11.472,.115,1.679,6.639,0x2e6236);
   box(38+f*4.801,H+3.604,11.472,.211,.267,6.756,frame);
   for(const z of [8.82,14.399]){
     box(38+f*3.03,H+.019,z,1.705,.014,.108,silver);
     box(38+f*3.03,H+.019,z+.101,1.705,.014,.051,black);
   }
 }
 for(const z of [8.851,14.277])box(38,H+.024,z,9.433,.021,.049,silver);
 for(const z of [9.09,14.52])box(38,H+.037,z,9.276,.019,.153,iron);
 for(const x of [34.877,41.144]){
   patch(x,H+.026,11.495,5.87,7.31,shadow);patch(x,H+.037,8.796,2.77,2.514,warm);
   box(x,H+3.45,11.61,.205,.238,6.583,dark);
   for(let i=0;i<3;i++)box(x,H+3.354,9.15+i*2.241,.429,.432,.107,steel);
 }
 patch(38,H+.026,8.635,9.61,2.72,shade);
 box(38,-.734,14.871,9.929,1.436,.077,0x7d8780);
 for(let i=0;i<7;i++)box(38,-.363-i*.169,14.826,9.91,.042,.066,ash);
 for(let i=0;i<35;i++)box(38,H-.8*(i+.5)/35+.013,15+4*(i+.5)/35,9.49,.017,.042,0x596266,0,0,Math.atan(.2));
 mesh(new T.PlaneGeometry(2.072,.646),whitepaint,38,H-.401+.034,17,0,0,-half+Math.atan(.2));
 mesh(new T.PlaneGeometry(2.323,.711),whitepaint,38,H+.044,10.68,0,0,-half);
 // Exterior forecourt and sunlit glass entrance, visible from the stair.
 for(const x of [61.333,64.917]){
   box(x,B+.011,plan.coast?16.49:20.39,.089,.018,plan.coast?8.598:16.398,ice);
   box(x,B+.012,13.269,.268,.027,2.466,steel);
   for(const z of [14.55,17.23]){
     cyl(x,B+.328,z,.089,.653,dark,12);cyl(x,B+.573,z,.091,.071,silver,12);
     cyl(x,B+.13,z,.119,.259,iron,12);patch(x,B,z,.77,.77);
   }
 }
 for(let j=0;j<11;j++)box(62.985,B+.013,13.161+.295*j,3.173,.019,.068,j%4?0x576373:ice);
 box(54.5,B+.588,12.438,7,1.179,.84,iron);
 box(54.5,B+1.08,12.445,7.026,.144,.845,green);
 box(54.51,1.689,12.236,6.978,11.66,.243,steel);
 for(let i=0;i<8;i++)box(51.789+i*.745,1.489,12.512,.472,10.672,.617,0x818d92,-.128);
 const top=plan.coast?6.52:8.149,lip=3.289;
 box(62.945,(top+lip)/2,12.113,10.092,top-lip,.638,0x56636d);
 for(let i=0;i<27;i++)box(58.166+i*.365,(top+lip)/2,12.475,.083,top-lip-.154,.148,iron);
 box(63.08,1.439,12.925,10.113,.287,2.172,iron);
 for(const x of [59.09,63.061,66.84])fixture(x,1.329,13.31,2.177);
 box(63.05,1.455,14.027,9.993,.096,.078,green);
 box(63.08,2.533,12.352,7.926,1.63,.368,frame);
 plate(63.08,2.54,12.56,5.692,'H4   /   参观入口','VISITOR   ENTRANCE',0,'#9be782');
 // Keep the H4 exterior pilaster on the solid return beside the new bridge.
 for(const [x,z] of [[67.91,17.39],plan.coast?[60.91,28.12]:[67.91,25.66]]){
   box(x,-1.773,z,.271,5.458,1.33,iron);
   box(x-.149,-.293,z,.096,1.44,.698,green);
 }
 for(let j=0;j<7;j++)box(51+.743*j,B+.019,22.075,.399,.016,3.399,ice);
 // Seams are drawn once from a common group for both maps.
 layer('visitorFront');
 for(const x of [58,61.41,64.87,68]){
   box(x,-.795,12,.167,8.441,.298,frame);
   box(x,B+2.269,12,.185,.069,.347,silver);
 }
 for(const y of [B+3.45,B+5.37])box(63,y,12,9.971,.107,.201,frame);
 for(const x of [59.699,66.386]){
   box(x,B+1.23,12,3.1,.085,.176,0x617274);
   box(x,B+.166,12,3.1,.314,.168,iron);
 }
 box(63.13,B+3.458,12,3.452,.213,.377,frame);
 box(63.13,B+3.368,11.831,1.061,.021,.057,acid);
 plate(63.13,B+4.128,11.842,2.757,'南广场    ↑','SOUTH   PLAZA',pi,'#9af090');

 layer('fold');
 // Clean corridor. A shoulder-height green line continues past the
 // monitor room, broken only at the functioning openings.
 for(const [lo,hi,z] of [[48.17,51.42,-5],[58.06,67.9,-5],[58.06,60.42,1.26],[64.18,67.91,1.26],[51.611,57.9,2]]){
   const u=(lo+hi)/2,d=hi-lo,s=z<0?1:-1;
   box(u,H+1.687,z+s*.116,d,3.161,.04,tile(0xc9d2d0,1,1,3.3));
   box(u,H+.98,z+s*.148,d,.221,.046,0x349d44);
   box(u,H+.09,z+s*.143,d,.174,.061,iron);
   box(u,H+3.18,z+s*.15,d,.26,.086,inkMetal);
 }
 box(53.214,H+1.82,-3.294,3.2,1.806,.039,fast);
 sign(53.229,H+1.959,-3.26,3.349,1.758,film);
 plate(56.042,H+3.017,-3.168,1.911,'机房','H4  /  LAB',0,'#8ce8a8');
 plate(62.301,H+3.249,1.144,2.67,'展厅   ↑','VISITOR    HALL',pi,'#8ce8a8');
 sign(53.756,H+2.235,-8.747,3.241,1.539,screen);
 fixture(54.848,H+3.453,-6.276,3.394);
 for(const x of [54.31,62.5])patch(x,H+.016,-1.712,6.524,4.161,fog);
 for(const x of [55.109,60.285,64.245]){
   box(x,H+1.338,x>59?1.05:-3.112,.152,.273,.086,frame);
   box(x,H+1.39,x>59?.997:-3.06,.091,.085,.031,acid);
 }
 for(const z of [-3.085,-1.021]){
   box(48.203,H+1.398,z,.187,2.817,.127,dark);
   box(48.327,H+1.633,z,.082,2.26,.071,green);
 }
 box(62.295,H+.011,.541,3.588,.021,1.43,0xb67417);
 for(const x of [60.421,64.179]){
   box(x,H+.188,2.316,.234,.748,2.077,0xa86017,0,0,.35);
   box(x,H+.604,2.316,.246,.097,2.167,honey,0,0,.35);
 }
 for(let j=0;j<5;j++)box(62.3,H-j*.16+.009,1.636+j*.418,3.39,.017,.056,j?steel:amber);
 // Exhibition floor. The cutaway nozzle sits on an illuminated waist-
 // high island with its own bolted collar and a separate visitor counter.
 const px=59.9,pz=7.63;
 patch(px,B,pz,4.641,4.692);patch(px,B,pz,3.39,3.291);
 box(px,B+.169,pz,2.23,.346,2.16,iron);box(px,B+.516,pz,2.316,.562,2.234,0xabb8b5);
 box(px,B+.792,pz,2.33,.122,2.271,white);box(px,B+.846,pz,2.221,.036,2.163,ice);
 const conePart=(h,r,k,d,m)=>mesh(new T.CylinderGeometry(k,r,d,28),m,px,B+h,pz);
 for(const [a,r,t,h,m] of [[.917,.878,.902,.109,steel],[1.005,.794,.805,.079,inkMetal],[1.351,.782,.389,.656,chrome],
   [1.747,.392,.307,.149,iron],[1.971,.303,.418,.322,silver],[2.226,.473,.508,.216,steel],
   [2.536,.441,.46,.462,chrome],[2.815,.535,.561,.113,iron],[3.02,.474,.448,.316,0x94744c],
   [3.219,.567,.571,.098,dark],[3.363,.401,.37,.224,steel],[3.517,.428,.428,.078,silver]])conePart(a,r,t,h,m);
 for(let i=0;i<18;i++){
   const a=i*pi/9;
   const p=(r,h)=>[px+r*sin(a),B+h,pz+r*cos(a)];
   rod(p(.812,1.047),p(.394,1.691),.018,i%2?steel:0x495352);
   if(i%3===0){
     rod(p(.53,2.186),p(.64,2.314),.046,honey);rod(p(.64,2.314),p(.64,3.123),.049,steel);
     rod(p(.64,3.123),p(.439,3.352),.048,honey);box(...p(.668,2.629),.129,.312,.117,dark,a);
   }
   cyl(...p(.75,.974),.035,.047,iron,6);
 }
 for(const z of [6.7,8.75])sign(px+1.186,B+.554,z-.23,.493,.147,markings,half);
 plate(px+1.189,B+.473,7.63,1.34,'真空试验件','TVAC    /   04',half,'#a7ffbb');
 const warmWhite=0xdfe2db;
 box(66.24,B+.51,6.79,2.04,1.029,2.681,0x744123);
 box(66.24,B+1.041,6.79,2.087,.105,2.774,warmWhite);
 box(65.248,B+1.173,6.79,.14,.203,2.73,dark);
 box(65.198,B+.96,6.79,.041,.064,2.669,amber);
 for(let i=0;i<14;i++)box(65.214,B+.577,5.562+.19*i,.042,.738,.029,0x431e11);
 monitor(66.012,B+1.092,6.337,half,.823);
 patch(66.041,B,6.647,4.592,5.218);
 box(66.21,B+.216,10.18,1.646,.39,.901,iron);
 for(const f of both)box(66.21+f*.417,B+.441,10.18,.786,.148,.872,0x777966);
 box(66.21,B+.601,10.521,1.634,.371,.184,0x727d6a);
 for(const x of [60.41,63.12,65.836]){
   for(const z of [5.178,9.392])fixture(x,3.301,z,1.937);
   patch(x,B+.005,10.391,3.82,4.74,fog);
 }
 for(const z of [3.539,8.398]){
   box(67.781,B+3.51,z,.359,.328,.46,frame);box(67.715,B+3.339,z,.241,.031,.381,white);
   sign(67.824,B+2.012,z,3.75,2.727,cone,-half);
 }
 box(67.821,B+2.613,6.665,.091,1.684,3.894,dark);
 sign(67.754,B+2.618,6.665,3.797,1.591,planet,-half);
 for(const x of [60.636,63.119,65.286]){
   box(x,B+5.811,6.385,.068,.146,10.39,frame);
   box(x,B+5.731,6.385,.054,.024,10.36,white);
 }
 // Skylight shadows cast across the tiles opposite the open doors.
 for(const x of [58.336,59.912,61.433,64.839,66.24,67.831]){
   box(x,B+.009,9.571,.114,.015,4.76,0x607275,-.176);
 }
 // Lower aisle passes below the observation deck. Frame its underside,
 // leaving the full central head clearance and straight walking lane.
 for(const x of [48.146,50.839]){
   const s=x>49?-1:1;
   box(x,H+.941,4.415,.06,1.813,6.74,0x336d6c);
   box(x,H+.253,4.415,.086,.424,6.74,iron);
   box(x,H+1.626,4.415,.075,.051,6.74,0xacc6ca);
   for(const z of [1.226,4.884,7.679])box(x+s*.027,H+.899,z,.142,1.845,.167,steel);
 }
 for(const z of [1.074,2.934,4.823,7.224]){
   box(49.51,H+1.909,z,2.21,.022,.147,frame);
   box(49.51,H+1.892,z,1.847,.011,.078,white);
   patch(49.509,H+.016,z,2.978,2.474,fog);
 }
 box(50.459,H+.563,6.45,.86,1.153,1.596,0x38484e);
 box(50.439,H+1.144,6.45,.921,.069,1.637,silver);
 box(50.069,H+1.46,6.386,.16,.509,.876,frame);
 sign(49.979,H+1.46,6.386,.805,.444,screen,-half);
 plate(48.129,H+1.6,6.442,1.928,'东梯   ↑','OBSERVATION  /  02',half,'#b5f7c4');
 // The amber stairwell contrasts with the cool room and the red return.
 // Pane vertices use the flight slope, avoiding gaps between rail and tread.
 const glassRail=mat(0x29474c,{transparent:true,opacity:.4,side:T.DoubleSide,depthWrite:false,forceSinglePass:true});
 for(const f of plan.stairs)if(f.group==='fold'&&f.style==='stair'){
   const up=f.rise>0,q=up?1:-1,edge=up?f.r:f.l;
   const wall=edge-.15*q;
   const start=f.h;
   const pt=(x,t,h)=>[x,start+t*f.rise+h,f.n+t*f.d];
   const hc=tile(0x756b61,1,1,2.06);
   if(f.n===5)box(wall,M+2.061,7,.103,7.781,3.977,hc);
   // Vertically cut dado and panels, leaving the face of each tread clear.
   const panel=(x,lo,hi,a,b,m)=>{
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute([...pt(x,a,lo),...pt(x,b,lo),...pt(x,b,hi),...pt(x,a,hi)],3));
     g.setIndex(q>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]);mesh(g,m);
   };
   panel(wall-.067*q,-.13,.9,0,1,mat(0x9b5624,{side:T.DoubleSide}));
   rod(pt(wall-.147*q,0,1.021),pt(wall-.147*q,1,1.021),.037,0xd4c4ab);
   const u=54.5+q*.042;
   for(let k=0;k<=2;k++){
     const t=k*.5;beam(pt(u,t,-.027),pt(u,t,1.014),.061,dark);
     if(k)panel(u,.073,.948,t-.489,t-.012,glassRail);
   }
   rod(pt(u,0,1.038),pt(u,1,1.038),.044,cream);
   beam(pt(u,0,-.028),pt(u,1,-.028),.112,iron);
   box(f.x,start+f.rise*.5-.308,f.z,f.w-.1,.327,Math.hypot(f.d,f.rise),iron,0,0,-Math.atan2(f.rise,f.d));
   for(let j=0;j<6;j++){
     const h=start+f.rise*(j+(up?1:0))/6,z=f.n+(j+.5)*f.d/6;
     box(f.x,h+.012,z,f.w-.122,.008,f.d/6-.012,0x545255);
     box(f.x,h+.018,z-q*.115,f.w-.106,.01,.034,0xc29b5f);
     if(j===1||j===4){
       box(wall-q*.121,h+.232,z,.095,.126,.201,frame);
       box(wall-q*.177,h+.232,z,.038,.069,.154,amber);
       for(let n=-1;n<=1;n++){
         const y=h+n*f.rise/6+.03;
         patch(wall-q*.418,y-.016,z+n*f.d/6,2.582,f.d/6,warm);
       }
     }
   }
   if(f.n!==5)continue;
   const rest=start+f.rise;
   // Carry the handrails and glass across the level break in each run.
   box(wall-.067*q,rest+.384,7,.034,1.029,.4,0x9b5624);
   box(u,rest+.511,7,.023,.874,.376,glassRail);
   box(u,rest-.028,7,.112,.112,.4,iron);
   for(const x of [u,wall-.147*q])rod([x,rest+1.029,6.8],[x,rest+1.029,7.2],.043,cream);
   box(f.x,rest+.011,7,f.w-.121,.01,.369,up?0x866242:0x494a46);
   for(const z of [6.84,7.16])box(f.x,rest+.019,z,f.w-.12,.009,.025,honey);
   sign(wall-q*.115,rest+1.58,7,1.861,2.999,up?warm:cone,-q*half);
   sign(wall-q*.099,M+2.32,5.43,3.93,5.71,redSpill,-q*half);
   if(up)sign(wall-q*.114,rest+1.946,8.647,3.764,5.34,warm,-q*half);
   sign(wall-q*.104,M+2.012,7.92,2.958,3.415,cone,-q*half);
   box(wall-q*.116,M+3.77,7.92,.176,.172,.457,frame);
   box(wall-q*.178,M+3.676,7.92,.087,.048,.279,white);
   box(f.x,.978,5.045,3.331,.339,.188,dark);
   box(f.x,.768,5.007,.276,.109,.161,red);
   sign(f.x,.767,4.915,3.768,2.425,redSpill,pi);
   patch(f.x,M+.038,4.288,4.145,3.526,redSpill);
 }
 // Long observation room. The clear strip at eye level looks through
 // to the same hangar as the one at the foot of the stairs.
 for(const z of [1.127,7.713]){
   box(48.45,M+1.144,z,4.732,2.173,.073,green);
   box(48.45,M+.122,z,4.75,.237,.082,frame);
   box(48.45,M+2.212,z,4.746,.113,.087,leaf);
   box(48.45,M+2.702,z,4.75,.871,.084,cream);
   box(51.003,M+1.337,z<3?2.098:4.851,.238,2.679,.112,dark);
 }
 // Backlit privacy panes at the far end of the aisle.
 box(48.985,M+1.398,7.628,2.282,2.612,.115,iron);
 for(const f of both){
   const x=48.985+f*.524;
   box(x,M+1.538,7.552,.994,2.158,.044,0xa2babc);
   for(let j=0;j<8;j++)box(x,M+.711+j*.208,7.523,.978,.023,.024,0xb7d4dc);
 }
 sign(48.973,M+1.522,7.482,3.973,4.212,fog,pi);
 patch(48.936,M+.027,6.92,3.43,3.622,fog);
 box(50.858,M+1.188,6.294,.109,2.161,2.768,green);
 box(50.852,M+2.664,6.294,.117,.762,2.764,cream);
 box(51.113,M+2.68,3.47,.219,.146,2.889,frame);
 box(51.124,M+2.595,3.47,.153,.046,.862,red);
 box(51.167,M+2.881,3.47,.132,.512,2.989,0x215635);
 sign(51.297,M+2.829,3.457,3.996,2.537,redSpill,half);
 sign(50.762,M+2.591,4.411,2.995,2.473,redSpill,-half);
 for(const z of [2.652,5.259,6.871])fixture(48.45,1.084,z,1.469);
 box(48.33,M+.013,4.359,2.328,.021,6.489,tile(0x878c86,2,3,1.4));
 box(46.562,M+.804,4.166,.811,.073,5.612,inkMetal);
 box(46.969,M+.796,4.166,.037,.055,5.597,0xa82f24);
 for(const z of [1.49,3.36,5.632,6.835]){
   box(46.487,M+.392,z,.605,.794,.055,steel);
   box(46.539,M+.112,z,.717,.043,.199,dark);
 }
 for(const z of [2.389,4.618,6.22]){
   box(46.226,M+2.8,z,.103,.593,1.147,frame);
   sign(46.282,M+2.801,z,1.058,.543,z<4||z>6?screen:planet,half);
   box(46.539,M+.857,z,.183,.025,.471,iron);
   patch(46.721,M+.014,z,1.991,2.553,shadow);
 }
 box(46.519,M+.878,2.169,.157,.042,1.316,red);
 patch(46.853,M+.906,2.495,2.498,2.836,redSpill);
 box(50.481,M+.763,6.184,.74,.076,2.314,chrome);
 box(50.478,M+.386,6.925,.666,.768,.599,iron);
 for(const z of [5.174,6.541])box(50.491,M+.389,z,.623,.753,.048,steel);
 for(const z of [5.619,6.652]){
   monitor(50.636,M+.804,z,-half,.649);
   box(50.274,M+.824,z,.146,.028,.389,frame);
 }
 sign(48.151,M+1.726,1.198,1.729,1.065,screen);
 patch(48.59,M+.008,3.39,4.228,2.416,pool);
 // Vertical plaster seams around the turn and a recessed light at the exit.
 for(const h of [H,0]){
   const x=h===H?52.733:56.268;
   box(x,h+1.794,11.833,3.397,3.51,.056,tile(0x74645a,1,1,1.73));
   box(x,h+.591,11.759,3.412,.982,.084,0x90542c);
   box(x,h+.093,11.753,3.41,.164,.11,iron);
   box(x,h+3.46,11.635,.581,.153,.321,dark);
   box(x,h+3.36,11.618,.387,.066,.198,white);
   sign(x,h+1.817,11.692,3.314,3.378,cone,pi);
   patch(x,h+.028,10.077,3.122,3.44,warm);
 }
 for(const x of [50.456,53.399])fixture(x,-.253,10.651,1.451);
 sign(53.41,1.811,9.153,2.534,1.238,screen);
 plate(46.181,3.537,10.324,2.255,'总裁室  ↑','EXECUTIVE  /  03',half,'#fedca1');
}

;
'use strict';
// Compact range. All coordinates are the same ones used by createExpansion.
// The gallery, lower service well and control suite share one static batch
// per material. No new render pass or animation loop is needed for H1.
function detailBlueHall(K,G,plan,A){
 const {T,box,mesh,layer,beam,rod,stamp,mat,sign,tile}=K;
 const {cyl,plate,signpost,screen,fixture,pool,shade,patch,hot,fade,white,red,amber,blue,acid,
   frame,steel,iron,silver,navy,ice,gold,planet,cool,redSpill,orangeFloor,glass,etched}=A;
 const {sin,cos,PI:pi}=Math,half=pi/2,tau=pi*2,both=[-1,1];
 const H=-4.2,B=plan.rope.bottom,U=B+4,P=B-2.52,F=U+1.87,top=F+3.76;
 const light=0xcddbed,shell=0xd6dfed,lapis=0x183d85,ultra=0x19316c,cloud=0x728ba5,green=0x237344,
   dark=0x112033,rim=0x283751,wood=0x8f6944,ink=0x091520,deep=0x0d2847,brass=0xb38c48;
 const egress=fade('#fbda866b','#fab9692f'),fill=fade('#e2f1ffb3','#abc5ff48');
 const tones=[0x26373f,0x414f58,0x263444,0x62707c];
 // Dense wall readouts, distinct from the small computers at desk height.
 const telemetry=stamp((c,w,h)=>{
   c.fillStyle='#06111e';c.fillRect(0,0,w,h);
   c.fillStyle='#102e44';c.fillRect(0,2,w,27);c.fillRect(12,145,276,91);
   c.font='bold 16px monospace';c.fillStyle='#bcf5ff';c.fillText('OBS   /   NEAR FIELD   08',13,21);
   c.fillStyle='#34e2ff';c.fillRect(355,6,14,14);
   c.textAlign='right';c.fillText('ONLINE',495,21);
   c.font='bold 12px monospace';
   for(let i=0;i<8;i++){
     const y=45+11*i;
     c.fillStyle='#729fac';c.fillRect(104,y,168,2);
     c.fillStyle=i===3?'#ffd87a':i%2?'#94f8ff':'#21b7e0';
     c.fillRect(104,y-3,86+73*sin(1.246*i),6);
     c.fillText((20+i*3.8).toFixed(1)+' dB',92,y+4);
   }
   const grad=c.createRadialGradient(413,68,4,390,98,63);
   grad.addColorStop(0,'#dcffff');grad.addColorStop(.22,'#35bdff');grad.addColorStop(1,'#081846');
   c.fillStyle=grad;c.beginPath();c.arc(390,98,59,0,tau);c.fill();
   for(const i of both){
     c.strokeStyle=i>0?'#ebfaff':'#51deff';c.lineWidth=1.59;
     c.beginPath();c.ellipse(390,98,92,23,i*.454,0,tau);c.stroke();
   }
   for(let i=0;i<3;i++){
     c.beginPath();c.strokeStyle=['#cef7ff','#14aaff','#4ef7be'][i];c.lineWidth=1.8;
     for(let x=8;x<276;x++)c.lineTo(12+x,172+18*i+sin(.082*x+i*2)*10+sin(.497*x)*3+cos(.267*x)*4);
     c.stroke();
   }
   for(let i=0;i<27;i++){
     const k=8+44*Math.pow(Math.abs(sin(i*.41)),2);
     c.fillStyle=i%4?'#48c1d7':'#d9ffff';c.fillRect(306+i*7,232-k,4,k);
   }
   c.fillStyle='#7695a3';c.fillRect(12,245,487,2);
 },512,256);
 // Static panels with fine graticules and a polar trace. Reuse at all scales.
 const scan=stamp((c,w,h)=>{
   c.fillStyle='#081426';c.fillRect(0,0,w,h);
   c.fillStyle='#105e77';c.fillRect(0,0,w,15);c.fillRect(0,h-12,w,12);
   c.font='bold 10px monospace';c.fillStyle='#acfbff';c.fillText('RANGE    /    NEAR FIELD       01',8,11);
   c.strokeStyle='#257197';c.lineWidth=.8;
   c.beginPath();for(let i=0;i<16;i++){c.moveTo(9+i*10,24);c.lineTo(9+i*10,h-20)}
   for(let i=0;i<11;i++){c.moveTo(9,25+i*10);c.lineTo(159,25+i*10)}c.stroke();
   c.save();c.translate(85,76);
   for(let i=1;i<=4;i++){c.beginPath();c.arc(0,0,12*i,0,tau);c.stroke()}
   for(const j of both){
     c.lineWidth=1.65;c.strokeStyle=j>0?'#82f4ff':'#edbe77';c.beginPath();
     for(let i=0;i<=180;i++){
       const a=tau*i/180,r=10+2*j+29*Math.pow(cos(a+j*.125),18)+3*cos(a*13);
       c.lineTo(cos(a)*r*1.4,sin(a)*r);
     }
     c.stroke();
   }
   c.restore();c.fillStyle='#82e4ff';
   for(let i=0;i<10;i++){c.fillRect(177,26+i*10,26+cos(4*i)*16,3);c.fillRect(228,26+i*10,17,3)}
   c.fillStyle='#fed45d';c.fillRect(176,25,49,4);
 },256,148);
 const locator=stamp((c,w,h)=>{
   c.fillStyle='#192a36';c.fillRect(0,0,w,h);c.fillStyle='#33c9ff';c.fillRect(16,22,5,93);
   c.font='bold 49px Arial';c.fillStyle='#edf9fc';c.fillText('H1',32,67);
   c.font='bold 15px Arial';c.fillText('COMPACT RANGE',34,91);
   c.fillStyle='#8cddff';c.font='bold 12px monospace';c.fillText('RF   /   TEST   01',34,113);
   for(let i=0;i<6;i++){c.strokeStyle='#6bcaff9c';c.lineWidth=1.5;c.beginPath();c.arc(228,67,i*10+11,-2.1,2.1);c.stroke()}
 },304,136);
 function cabinet(x,y,z,w,h,d,m=iron){
   box(x,y+h/2,z,w,h,d,m);
   for(const q of both){
     box(x+q*(w/2-.05),y+h/2,z,.055,h+.008,d+.018,frame);
     box(x,y+h/2+q*(h/2-.059),z,w+.012,.064,d+.023,frame);
     box(x,y+h*.57,z+q*(d/2+.014),Math.min(.24,w*.46),.083,.015,steel);
     box(x,y+h*.57,z+q*(d/2+.024),Math.min(.2,w*.35),.04,.012,ink);
   }
 }
 function display(x,y,z,a=0,w=.654,m=scan){
   const h=w*.581,s=sin(a),c=cos(a);
   box(x,y+.024,z,w*.505,.04,.268,frame,a);
   box(x,y+.166,z-.026*c,.071,.308,.067,steel,a);
   box(x,y+h/2+.146,z,w+.038,h+.038,.063,dark,a);
   sign(x+s*.034,y+h/2+.146,z+c*.034,w,h,m,a);
   box(x+s*.294,y+.018,z+c*.294,w*.737,.027,.166,iron,a);
   box(x+s*.306,y+.034,z+c*.306,w*.664,.007,.121,steel,a);
 }
 function flushDoor(x,y,z,a,w=2.3,h=2.72,greenTop=true){
   const put=(u,v,t,W,H,D,m)=>box(x+u*cos(a)+t*sin(a),y+v,z-u*sin(a)+t*cos(a),W,H,D,m,a);
   put(0,h/2,0,w+.264,h+.13,.098,frame);
   for(const k of both){
     put(k*w/4,h*.495,.047,w*.5-.029,h-.05,.039,0x8393a0);
     put(k*.095,1.1,.073,.036,.37,.029,steel);
     put(k*w/4,.207,.074,w*.5-.086,.28,.018,steel);
   }
   if(greenTop)put(0,h+.43,.018,w+.286,.731,.047,green);
   put(0,h-.079,.073,w+.14,.144,.077,dark);
   put(0,h-.103,.127,.64,.016,.015,white);
   put(w*.5+.294,1.365,.04,.158,.29,.089,iron);
   put(w*.5+.294,1.408,.096,.113,.045,.012,amber);
 }
 function treads(f){
   const lower=f.style==='pit',n=lower?14:11;
   for(let i=0;i<n;i++){
     const t=(i+.5)/n,h=f.h+f.rise*(i+(f.rise>0?1:0))/n;
     const x=lower?f.l+f.w*t:f.x,z=lower?f.z:f.n+f.d*t;
     const w=lower?f.w/n:f.w,d=lower?f.d:f.d/n;
     const base=lower?P-.08:h-.318,face=h-.052;
     box(x,(base+face)*.5,z,w,face-base,d,0x253447);
     box(x,h-.026,z,w+.003,.052,d+.003,lower?0x54647d:0x485f7a);
     if(lower){
       box(x-Math.sign(f.rise)*.13,h-.011,z,.027,.03,d-.075,silver);
     }else box(x,h-.014,z-.127,w-.079,.032,.037,i===n-1?amber:cloud);
   }
   for(const q of both){
     const v=t=>[f.l+f.w*(lower?t:q>0?1:0),f.h+f.rise*t,f.n+f.d*(lower?q>0?1:0:t)];
     const pt=(i,k)=>{const p=v(i);p[1]+=k;return p};
     const start=lower?0:.07;
     for(const u of [.525,1.028])beam(pt(start,u),pt(1,u),.046,gold);
     beam(pt(0,-.079),pt(1,-.079),.117,iron);
     for(let j=0;j<=4;j++)beam(pt(j?j/4:start,0),pt(j?j/4:start,1.035),.046,gold);
     if(!lower)for(let j=0;j<11;j++)box(v(0)[0],U+.085*(j+1),f.n+.3*(j+.5),.103,.17*(j+1),.301,ultra);
   }
 }
 layer('chamber');
 // The retaining walls and the structural opening are visible down to
 // the slab. All four uprights and the overhead plate have collision.
 for(const f of plan.stairs)if(f.style==='pit'||f.style==='h1red'){
   // The western flight belongs to the office corridor, including its
   // exposed risers as seen through the meeting-room glazing.
   layer(f.x<38?'blue':'chamber');treads(f);
 }
 layer('chamber');
 for(const b of plan.solids){
   const {style:s,x,w,z,d}=b;
   if(b.group!=='blue'||s!=='h1well'&&s!=='h1post')continue;
   if(s==='h1well'){
     const long=w>d;
     box(x,P+1.26,z,w,2.52,d,tile(0xb8c6d8,2,2,4.26));
     for(const [u,t,m] of [[.064,.114,steel],[.98,.058,0x5474a3],[2.34,.056,white],[2.47,.093,rim]]){
       box(x,P+u,z,long?w:w+.05,t,long?d+.048:d,m);
     }
     const N=Math.round((long?w:d)/2);
     for(let i=0;i<N;i++){
       const j=(i+.5)/N-.5;
       box(x+(long?w*j:0),P+1.25,z+(long?0:d*j),long?.022:w+.024,2.45,long?d+.024:.022,cloud);
     }
   }else{
     box(x,P+1.141,z,.458,2.28,.458,steel);
     for(const q of both)box(x,P+1.15,z+q*.197,.494,2.3,.076,rim);
     for(const h of [.125,2.13])box(x,P+h,z,.55,.22,.55,iron);
     for(let i=-1;i<=1;i++)box(x+.217,P+1.21,z+i*.087,.044,1.61,.046,iron);
   }
 }
 for(const x of [41.54,50.46])for(const z of [-32.91,-29.18]){
   // Recessed uplights wash the well walls and fade before adjacent stairs.
   sign(x+(x<46?-.056:.056),P+.624,z,2.413,2.026,fill,x<46?half:-half);
   box(x,P+.056,z,.23,.119,.82,frame);box(x,P+.123,z,.136,.025,.642,white);
   patch(x+(x<46?.7:-.7),P,z,3.62,3.42,fill);
 }
 for(const z of [-35.18,-26.82])for(const x of [43.61,48.39]){
   box(x,P+.054,z,.74,.1,.213,frame);box(x,P+.113,z,.657,.026,.153,white);
   patch(x,P,z+(z< -31?.4:-.4),3.5,3.4,fill);
   sign(x,P+.552,z+(z< -31?-.072:.072),2.216,1.828,fill,z< -31?0:pi);
 }
 patch(46,P,-31,5.83,5.125,shade);
 // A low, ribbed square rig. This leaves more than two metres of clear
 // headroom under the deck and space on either side of both stairways.
 box(46,B-.086,-31,4.18,.31,4.04,rim);
 box(46,B+.118,-31,4.14,.149,3.99,tile(cloud,4,4));
 for(const q of both){
   for(let i=-1;i<=1;i++){
     box(46+i*1.45,B-.212,-31, .091,.12,4.09,steel);
     box(46,B-.169,-31+i*1.4,4.14,.125,.149,steel);
   }
   box(46+q*2.023,B-.024,-31,.163,.325,4.01,frame);
   for(let i=-4;i<=4;i++)box(46+i*.451,B-.08,-31+q*1.996,.071,.296,.088,iron);
   box(46+q*2.011,B+.412,-31,.106,.46,3.97,shell);
   for(const f of both){
     const z=-31+f*1.604,x=46+q*2.011;
     box(x,B+.812,z,.105,.448,.795,shell);
     box(x,B+.789,z-f*.545,.105,.533,.46,shell,0,0,f*.76);
     box(46+q*1.395,B+.198,z,.779,.018,.066,white);
     patch(46+q*1.364,B+.195,z,1.811,1.43,fill);
     sign(46+q*1.949,B+.5,z-.17*f,1.399,1.046,fill,-q*half);
   }
 }
 // Elevation pedestal, saddles, tapered yoke and four separately braced
 // reflectors. Backs face north, with quadrants and crossed spars visible
 // from the landing. The concave face is visible from the control room.
 for(const [w,d,b,h,c] of [[2.25,2.11,.195,.159,steel],[1.99,1.94,.354,.13,light],[1.65,1.71,.484,.117,iron]])
   box(46,B+b+h/2,-31,w,h,d,c);
 const taper=(a,b,r1,r2,m,n=12)=>mesh(new T.CylinderGeometry(r2,r1,b-a,n),m,46,B+(a+b)/2,-31);
 for(const [a,b,r1,r2,m] of [[.595,.832,.91,.666,light],[.83,1,.68,.65,silver],[1,1.931,.638,.557,shell],
     [1.931,2.052,.598,.6,cloud],[2.049,2.24,.61,.61,light],[2.24,2.87,.62,1.062,shell],[2.87,2.985,1.062,1.05,silver],
     [2.985,3.092,.886,.886,rim],[3.09,3.182,.813,.813,brass]])taper(a,b,r1,r2,m);
 for(const q of both){
   box(46+q*.844,B+.667,-31,.25,.242,1.25,silver);
   for(const f of both){
     box(46+q*.865,B+.753,-31+f*.533,.184,.19,.19,steel);
     beam([46+q*.326,B+2.295,-31+f*.331],[46+q*.692,B+2.87,-31+f*.686],.067,ice);
   }
 }
 const cy=B+4.355;
 box(46,cy-.046,-31,1.46,2.26,1.57,iron);
 // A service panel set behind two broad latch bars; the cable
 // channels and cross-bracing remain visible from the gallery.
 box(46,cy-.109,-31.812,1.31,1.979,.182,cloud);
 box(46,cy+.13,-31.91,1.13,1.447,.066,steel);
 box(46,cy+.164,-31.949,.985,1.19,.046,tile(0x8293a7,1,1));
 for(const q of both){
   box(46+q*.574,cy+.034,-31.93,.082,1.897,.127,light);
   box(46,cy+q*.909,-31.91,1.217,.128,.144,rim);
   box(46+q*.377,cy-.799,-31.994,.224,.218,.131,iron);
   rod([46+q*.378,cy-.788,-31.991],[46+q*.378,cy-.789,-32.096],.069,brass);
   for(const j of both){
     box(46+q*.546,cy+j*.717,-32.011,.148,.127,.066,silver);
     rod([46+q*.553,cy+j*.718,-32.043],[46+q*.553,cy+j*.718,-32.065],.026,frame);
   }
 }
 for(let j=0;j<5;j++)box(46,cy+.579-.071*j,-31.984,.786,.034,.041,rim);
 for(const q of both)box(46+q*.169,cy-.104,-31.984,.292,.314,.045,q>0?steel:silver);
 box(46+.169,cy-.104,-32.017,.196,.197,.04,frame);
 box(46+.169,cy-.104,-32.042,.107,.027,.013,blue);
 box(46,cy-.339,-31.99,.683,.06,.047,brass);
 box(46,cy,-30.204,1.414,2.279,.182,brass);
 box(46,cy+.04,-30.083,1.181,1.746,.152,dark);
 sign(46,cy-.065,-29.999,.816,.526,scan);
 for(const q of both){
   box(46,cy+q*1.145,-31,1.564,.091,1.707,0xcaa04d);
   box(46+q*.712,cy,-31,.054,2.31,1.679,brass);
   for(let i=0;i<7;i++)box(46+q*.76,cy-.72+i*.17,-31,.044,.081,1.45,steel);
 }
 const aluminum=(front)=>{
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
   const c=canvas.getContext('2d');
   const g=c.createLinearGradient(0,0,512,0);
   for(const [u,m] of [[0,'#a4b8d8'],[.18,'#d4e1f1'],[.26,'#8294ae'],[.38,'#b8cfe7'],[.55,'#ebf0ff'],[.719,'#90abc9'],[.936,'#b1bdd6'],[1,'#a4b8d8']])g.addColorStop(u,m);
   c.fillStyle=g;c.fillRect(0,0,512,128);
   for(let i=0;i<126;i++){c.fillStyle=i%3?'#e9f2ff25':'#16244929';c.fillRect(0,i,512,.65)}
   for(let i=0;i<32;i++){c.fillStyle='#19266036';c.fillRect(16*i,0,.96,128)}
   const burn=c.createLinearGradient(0,0,0,128);burn.addColorStop(0,front?'#1627493d':'#202f62a1');
   burn.addColorStop(.1,'#1524551f');burn.addColorStop(.66,'#0b184f0a');burn.addColorStop(1,'#1020508f');
   c.fillStyle=burn;c.fillRect(0,0,512,128);
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   return mat(front?0xe1eefb:0xafc4df,{map,side:T.DoubleSide});
 };
 const shellMat=aluminum(true),backMat=aluminum(false);
 const profile=[[.006,.002],[.23,.014],[.51,.05],[.83,.142],[1.042,.22],[1.19,.307]];
 const face=new T.LatheGeometry(profile.map(v=>new T.Vector2(v[0],v[1])),32);
 const flange=new T.TorusGeometry(1.19,.045,6,32),inner=new T.TorusGeometry(.837,.019,5,32);
 for(const q of both)for(const j of both){
   const x=46+q*1.737,y=cy+j*1.367,z=-31+.079*j;
   const vec=(r,angle,t)=>[x+r*cos(angle),y+r*sin(angle),z+t];
   mesh(face,shellMat,x,y,z,0,0,half);
   mesh(face,backMat,x,y,z-.047,0,0,half);
   mesh(flange,cloud,x,y,z+.274);
   mesh(inner,steel,x,y,z+.089);
   for(const a of [pi/4,3*pi/4,5*pi/4,7*pi/4]){
     rod(vec(.054,a,-.122),vec(.785,a,.021),.041,steel);
     rod(vec(.785,a,.021),vec(1.188,a,.25),.042,steel);
     rod(vec(1.17,a,.33),vec(0,0,.895),.013,light);
   }
   for(let i=0;i<12;i++){
     const a=tau*i/12;
     rod(vec(.71,a,.126),vec(1.175,a,.314),.011,light);
     rod(vec(.12,a,.011),vec(.71,a,.126),.01,light);
   }
   rod([x,y,z-.18],[x,y,z+.067],.194,cloud);
   rod([x,y,z+.81],[x,y,z+1.025],.104,iron);
   rod([x,y,z+.925],[x,y,z+1.012],.114,brass);
   for(const t of both)beam([46+q*.57,cy+j*(.44+t*.48),-31.4],[x,y,z-.179],.101,brass);
 }
 // Inclined blue ribs end at the upper deck. The far wall uses a recessed
 // lift shaft and the south wall has the raised, glazed observation window.
 for(const [x,a,segments] of [[38.161,half,[[-39,-35.4],[-32.4,-27.4],[-24.7,-23]]],
                             [53.846,-half,[[-39,-23]]]]){
   for(const [l,r] of segments){
     box(x,B+1.874,(l+r)/2,.109,3.748,r-l,ultra);
     for(let i=0;i<18;i++){
       const h=B+.328+i*.191;
       box(x+.075*sin(a),h,(l+r)/2,.147,.165,r-l-.015,i%3?0x194487:0x184180,0,-.46*sin(a));
     }
   }
   box(x,U+1.91,-30.01,.131,3.825,x>50?17.85:1.74,tile(0x97aeca,1,1,3.46));
 }
 for(const [z,f,sections] of [[-38.844,1,[[38,44.46],[47.87,54]]],[-23.159,-1,[[38,54]]]]){
   for(const [l,r] of sections){
     box((l+r)/2,B+1.883,z,r-l,3.77,.123,ultra);
     for(let i=0;i<18;i++)box((l+r)/2,B+.328+i*.191,z+f*.068,r-l-.02,.165,.149,i%3?0x194992:0x193f84,0,0,f*.5);
   }
   for(const x of [38.354,44.431,47.882,53.677]){
     box(x,B+1.91,z+f*.077,.178,3.82,.17,deep);
     box(x,B+1.85,z+f*.162,.064,3.638,.027,cloud);
   }
   for(const k of both){
     box(46+k*5.38,B+.02,z+f*.479,2.731,.023,.038,0x8896a5);
     box(46+k*6.748,B+.019,-31,.038,.023,14.61,0x8896a5);
   }
 }
 for(const f of both){
   box(46.17+f*.819,B+1.838,-38.781,1.606,3.676,.121,0x586e90);
   box(46.17+f*.093,B+1.26,-38.711,.068,.441,.042,0x384d6c);
   for(const x of [38.312,53.688])for(const z of [-35.946,-31.411,-27.923])box(x,B+1.874,z,.116,3.748,.091,navy);
 }
 // Fixed deck lines and the white upper panels above the blue dado.
 for(const x of [41,51]){
   const q=x>46?1:-1;
   box(x,U-.174,-30.83,.18,.35,8.76,rim);
   box(x,U-.293,-30.83,.208,.053,8.76,cloud);
   box(x+q*.593,B+.017,-31,.04,.02,9.636,0xbfbfae);
   box(x+q*.67,B+.017,-31,.018,.02,9.637,0xbfbfae);
   for(const z of [-35.11,-26.55]){
     box(46,U-.196,z,10.16,.383,.177,iron);
     box(46,U-.335,z,10.23,.053,.208,0x6e8dad);
     box(46,B+.017,z+(z< -31?-.82:.482),11.38,.022,.047,0xbfbfae);
   }
 }
 for(const z of [-38.825,-23.132]){
   if(z< -30){
     box(46,U+2.28,z,15.74,4.55,.118,tile(0xa1b4c6,2,2,4.88));
     box(46,U+.526,z+.072,15.68,1.062,.078,0x2c4873);
     for(let i=-2;i<=2;i++)box(46+i*3.06,U+2.67,z+.065,.024,3.188,.035,0x71839c);
   }else{
     box(46,U+.92,z,5.638,1.84,.096,ultra);
     for(let i=0;i<8;i++)box(46,U+.15+i*.212,z-.071,5.61,.175,.146,lapis,0,0,-.4);
     for(const u of [-1,1])box(46+u*2.82,U+1.195,z,.13,2.39,.18,frame);
     for(const u of [-2,-1,0,1,2])box(46+u*1.387,F+.791,z,.073,1.583,.088,steel);
     box(46,F+.819,z,5.598,.075,.123,ice);
   }
 }
 for(const x of [38.14,53.84]){
   if(x>46)box(x-.036,U+.524,-30.94,.116,1.043,15.79,0x334f79);
   else for(const [n,s] of [[-39,-35.4],[-32.4,-27.4],[-24.7,-23]]){
     box(x,U+2.105,(n+s)/2,.117,4.224,s-n,tile(0xa7b8c9,2,2,4.88));
     box(x+.062,U+.519,(n+s)/2,.094,1.05,s-n,0x334f79);
   }
 }
 for(let i=0;i<5;i++){
   const x=39.76+i*3.083;
   box(x,top-.114,-31,.249,.23,15.79,iron);
   box(x,top-.684,-31,.096,.127,15.79,steel);
   for(let j=0;j<16;j++)beam([x,top-(j%2?.66:.197),-38.855+j*.98],[x,top-(j%2?.197:.66),-37.875+j*.98],.047,steel);
   for(const z of [-34.98,-27.32])fixture(x,top-.735,z,3.98,half);
 }
 for(const x of [39.659,52.48]){
   for(const z of [-34.4,-30.7,-26.91])fixture(x,U-.253,z,1.82,half);
   patch(x,B,-30.92,4.77,10.48,pool);
 }
 for(const x of [41.26,46.12,50.57])fixture(x,U-.251,-37.28,x===50.57?.661:2.165);
 for(const x of [42.112,49.89]){
   patch(x,F,-20.93,3.977,3.867,redSpill);
   box(x,F+2.87,-21.796,2.07,.151,.624,iron);
   box(x,F+2.78,-21.787,1.732,.043,.142,red);
   for(const k of both){
     const side=x+k*1.065;
     box(side,U+2.013,-22.25,.096,4.033,1.566,steel);
     box(side,F+1.035,-23.044,.087,2.248,.072,frame);
     box(side,F+.951,-23.085,.051,1.853,.033,red);
     sign(side-k*.055,F+.98,-22.269,1.49,2.06,redSpill,-k*half);
   }
 }
 // Ascender, console and two safe thresholds. The thin cable goes all
 // the way up to a steel brace and anchors in a recessed yellow shoe.
 const {x:rx,z:rz}=plan.rope;
 for(const [w,h,m] of [[1.73,.031,frame],[1.61,.048,gold],[1.289,.061,iron]]){
   box(rx,B+h/2,rz,w,h,w,m);
 }
 for(const j of [-1,0,1])for(const q of both)box(rx+.23*j,B+.068,rz+q*.147,.091,.012,.389,amber,-q*.71);
 cyl(rx,(B+top)/2-.385,rz,.031,top-B-.78,0x9a9ea7,8);
 for(const h of [B+.15,B+.34,B+1.11,U+.22,U+1.04,top-1.48])cyl(rx,h,rz,.054,.174,steel,8);
 beam([rx-1.65,top-.55,rz],[rx+1.65,top-.55,rz],.203,steel);
 box(rx,top-.815,rz,.572,.592,.608,rim);cyl(rx,top-1.159,rz,.174,.172,gold,10);
 for(const q of both){
   rod([rx+q*.971,U+.016,rz+q*.682],[rx+q*1.184,U+.894,rz+q*.743],.034,gold);
   box(50.71,U+.012,rz+q*.759,.614,.023,.096,gold);
   box(49.05,U+.012,rz+q*.759,.5,.023,.096,gold);
 }
 for(const side of both){
   const lip=rx+side*.752;
   box(lip,U+.013,rz,.354,.019,1.39,gold);
   for(let j=-2;j<=2;j++)box(lip,U+.024,rz+.264*j,.345,.012,.106,frame,.43*side);
 }
 signpost(rx-.32,B+2.513,-38.58,2.08,'滑索   ↑   2F','H1   /   ASCENDER',0,'#ffc34d');
 signpost(52.27,U+2.324,-38.595,2.297,'蓝室   /   环廊','H1   /   UPPER DECK',0,'#74d2ff');
 signpost(rx-.32,U+2.05,-38.58,2.08,'滑索   ↓   1F','H1   /   DESCEND',0,'#ffc34d');
 patch(rx,B+.067,rz,3.74,3.56,pool);
 // Recessed terminals and a low gantry on the north lip of the ring.
 for(const q of both){
   const x=rx+q*.758;
   box(x,U-.55,rz,.116,1.064,.168,steel);
   beam([x,U-.352,rz+.21],[x,U-1.07,rz-.984],.126,steel);
 }
 // Break the long upper walk into a pale aisle, an outer kick panel
 // and the narrow unpainted clearance strip at the rail.
 for(const side of both){
   const x=46+side*5.37;
   box(x,U+.008,-30.845,.058,.012,8.49,0xd1d5e1);
   for(const z of [-34.409,-32.931,-31.451,-29.97,-28.49,-27.011]){
     box(x+side*.124,U+.009,z,.145,.014,.029,0x90a8c3);
   }
 }
 for(const x of [42.12,49.89]){
   const z=-23.344;
   box(x,F+2.545,z,2.323,.481,.269,iron);
   box(x,F+2.352,z-.137,2.22,.091,.041,red);
   for(const k of both){
     const s=x+k*1.164;
     box(s,F+1.112,-23.213,.167,2.967,.145,0x772639);
     box(s,F+1.052,-23.298,.033,2.526,.032,red);
     sign(s,F+1.529,-23.327,1.755,2.751,redSpill,pi);
   }
   sign(x,F+2.015,-23.518,3.019,1.82,redSpill,pi);
 }
 // Split signs stay on their own side of each doorway.
 for(const y of [B,U])for(const z of [-33.9,-26.05]){
   const low=y===B;
   layer('chamber');
   box(38.159,y+3.348,z,.103,.941,z< -30?3:2.692,low?navy:0x218052);
   plate(38.29,y+3.187,z,2.29,z< -30?'前厅   /   楼梯':low?'黑室   /   后门':'数据中心','H1    /    EXIT',half,'#96ded6');
   for(const k of both)box(38.201,y+1.394,z+k*(z< -30?1.47:1.325),.16,2.784,.103,frame);
   layer('blue');
   plate(37.827,y+3.164,z,2.19,low?'蓝室   /   滑索':'蓝室   /   环廊','H1    /    COMPACT RANGE',-half,'#80defc');
   box(37.83,y+1.358,z+1.654,.09,.307,.166,frame);
   box(37.77,y+1.405,z+1.654,.044,.061,.126,acid);
   patch(37.28,y+.017,z,3.23,3.496,low&&z> -30?redSpill:pool);
 }

 // Furnishings are positioned from their own collision records.
 function chair(x,y,z,a,color=iron){
   const s=sin(a),c=cos(a);
   box(x,y+.446,z,.568,.13,.487,color,a);
   box(x-.212*s,y+.714,z-.212*c,.571,.535,.082,color,a,0,-.081);
   box(x,y+.222,z,.069,.403,.067,steel);
   for(const j of both)box(x,y+.067,z,.58,.051,.064,frame,a+j*.756);
 }
 function meeting(x,y,z,w,d){
   box(x,y+.389,z,w-.99,.736,.665,frame);
   box(x,y+.785,z,w-.165,.115,1.083,wood);
   box(x,y+.759,z,w-.19,.041,1.118,brass);
   box(x,y+.851,z,w-.41,.022,.126,steel);
   for(let i=-2;i<=2;i++){
     for(const k of both)chair(x+i*.881,y,z+k*.785,k>0?pi:0,0x2a363d);
     if(i!==0)box(x+i*.891,y+.866,z-.24,.296,.015,.187,i===1?navy:light,.13*i);
   }
   for(const q of both)box(x+q*1.29,y+.876,z,.34,.029,.091,frame);
   patch(x,y,z,w+1.612,d+1.418);
 }
 function cases(x,y,z,w,h,d){
   stackCells(x,z,w,d,h,(px,pz,width,depth,rise,count,i,j)=>{
     for(let l=0;l<count;l++){
       const m=y===U&&z< -34?0xbdc5ca:tones[(i*2+j+l)%4];
       cabinet(px,y+rise*l,pz,width-.022,rise-.012,depth-.026,m);
       if(y===U||x<37){
         for(const k of both)box(px+k*(width*.5-.124),y+rise*(l+.5),pz,.062,rise-.015,depth+.027,steel);
       }
     }
   });
   patch(x,y,z,w+1.29,d+1.22);
 }
 function consoleDesk(x,y,z,w,d,a,kind){
   const wall=kind==='bank',bench=kind==='bench',deskHeight=bench?.81:.77,f=a? -1:1;
   const open=wall&&f===1;
   box(x,y+deskHeight-.046,z,w,.094,d,wall?open?0xbba384:0x919a93:light);
   box(x,y+.49,z-f*d*.346,w-.021,.454,.123,wall?0x223b37:steel);
   const count=wall?7:bench?3:4;
   for(let i=0;i<=count;i++){
     const px=x+(i/count-.5)*(w-.125);
     box(px,y+deskHeight*.5,z,.097,deskHeight,d*.86,steel);
     if(i===count)continue;
     const u=px+(w-.125)/(2*count);
     if(wall){
       if(!open||i===1||i===4)chair(u+(i%2?.106:-.117),y,z+f*.174,a+pi+i*.035,0x1c2a2d);
       if(open){
         if(i===1||i===6){
           box(u,y+deskHeight+.024,z+.032,.493,.036,.354,frame);
           box(u,y+deskHeight+.178,z-.169,.487,.322,.021,iron,0,0,-.174);
           sign(u,y+deskHeight+.179,z-.118,.423,.253,scan);
         }else if(i===4)box(u,y+deskHeight+.019,z-.113,.46,.029,.295,light,.247);
       }else if(i!==2&&i!==5)display(u,y+deskHeight,z-f*.248,a,.693,i%3?screen:scan);
     }else if(kind!=='island'||i%2===0)display(u,y+deskHeight,z-f*.058,a,bench?.74:.681,i%2?scan:screen);
     else box(u,y+deskHeight+.015,z,.31,.023,.217,light,.14);
   }
   if(bench){
     cabinet(x-1.563,y,z,.71,.721,d-.029,silver);
     cabinet(x+1.452,y,z,.954,.718,d-.032,cloud);
   }
   patch(x,y,z,w+1.43,d+1.267);
 }
 function shelf(x,y,z,w,d){
   for(const q of both)for(let i=-2;i<=2;i++){
     box(x+q*(w/2-.041),y+1.25,z+i*(d-.05)/4,.075,2.5,.092,i%2?iron:0x822323);
   }
   for(let i=0;i<4;i++){
     box(x,y+.108+i*.717,z,w,.074,d,steel);
     box(x+w/2,y+.106+i*.717,z,.028,.09,d,0x9e312c);
     if(i===3)break;
     for(let j=0;j<8;j++){
       const h=.31+((i*7+j*5)%6)*.052;
       if((j*2+i)%7===0)continue;
       box(x+.041,y+.157+i*.717+h/2,z+(j-3.5)*.711,1.109,h,.619,(i+j)%3?0xa38c6c:0x636974);
       box(x+.604,y+.157+i*.717+h/2,z+(j-3.5)*.711,.02,h*.27,.257,light);
     }
   }
   patch(x,y,z,2.86,6.26);
 }
 function server(x,y,z,w,d){
   box(x,y+1.267,z,w,2.534,d,0x131621);
   for(const k of both){
     box(x+k*(w*.5-.052),y+1.214,z-d/2,.083,2.404,.07,steel);
     box(x+k*(w*.5-.096),y+1.244,z-d/2-.021,.021,2.19,.058,red);
   }
   for(let i=0;i<13;i++){
     const h=y+.195+i*.166;
     box(x,h,z-d/2,w-.24,.144,.043,0x232735);
     box(x-.267,h,z-d/2-.026,.13,.026,.014,i%3===0?blue:red);
     box(x+.161,h,z-d/2-.026,.335,.039,.015,ink);
   }
   box(x,y+2.36,z-d/2-.087,w-.24,.03,.041,blue);
 }
 const juice=stamp((c,w,h)=>{
   const sun=c.createLinearGradient(0,0,w,h);
   sun.addColorStop(0,'#fffac8');sun.addColorStop(.55,'#ffcb1e');sun.addColorStop(1,'#ea6417');
   c.fillStyle=sun;c.fillRect(0,0,w,h);
   for(const r of [74,84,106,133]){
     c.beginPath();c.arc(w*.46,h*.44,r,0,tau);
     c.lineWidth=4;c.strokeStyle='#fff5a2';c.stroke();
   }
   c.save();c.translate(124,234);c.rotate(.27);
   c.fillStyle='#ec6b17';c.fillRect(-46,-95,92,190);
   for(const f of both){c.fillStyle='#fff3c6';c.fillRect(-43,89*f,86,6)}
   c.rotate(-half);c.fillStyle='#fffed3';c.font='900 italic 55px Arial';c.textAlign='center';c.fillText('SOL',0,14);
   c.restore();c.fillStyle='#381f14';c.font='bold 23px Arial';c.fillText('CITRUS    /    01',36,398);
   c.fillRect(37,414,169,3);
 },256,448);
 for(const b of plan.art){
   const {style:s,base:y,x,z,w,d,h}=b;
   if(b.group!=='blue'||!s.startsWith('h1')||s==='h1post')continue;
   layer(x>38&&z> -39&&z< -23?'chamber':'blue');
   switch(s){
     case 'h1seat':
       for(const q of [-1,0,1]){
         const v=z+q*.794;
         box(x+.026,y+.428,v,.678,.072,.74,0x2b465e);
         box(x-.306,y+.695,v,.084,.592,.734,0x294157,0,.144);
         box(x-.26,y+.952,v,.047,.028,.614,steel);
         for(const k of both){
           box(x-.137,y+.225,v+k*.286,.08,.431,.076,iron);
           box(x-.062,y+.058,v+k*.286,.542,.075,.071,silver);
         }
       }
       patch(x,y,z,w+.842,d+.627);break;
     case 'h1spool':
       // Two spools on raised steel cradles flank the outside landing.
       for(const f of both){
         const v=z+f*.684;
         box(x,y+.139,v,w,.275,1.305,steel);
         rod([x-.556,y+.897,v],[x+.558,y+.897,v],.442,iron);
         for(const k of both){
           const u=x+k*.486;
           rod([u,y+.897,v],[u+k*.088,y+.897,v],.643,silver);
           rod([u+k*.092,y+.897,v],[u+k*.118,y+.897,v],.559,cloud);
           rod([u+k*.112,y+.897,v],[u+k*.187,y+.897,v],.251,brass);
           rod([u+k*.183,y+.897,v],[u+k*.213,y+.897,v],.124,dark);
           for(const j of both){
             beam([u-.12*k,y+.21,v+.541*j],[u-.12*k,y+.705,v+.263*j],.119,frame);
             box(u,y+.185,v+j*.53,.216,.081,.15,orangeFloor);
           }
         }
         for(let j=0;j<14;j++){
           const u=x-.464+j*.065;
           rod([u,y+.897,v],[u+.047,y+.897,v],.475,j%2?0x3f576c:0x2c475c);
         }
       }
       patch(x,y,z,w+2,d+1.573);break;
     case 'h1dispenser':{
       const face=x-w/2;
       box(x,y+1.11,z,w,2.223,d,frame);
       box(face-.019,y+1.423,z,.048,1.462,1.154,iron);
       sign(face-.048,y+1.44,z-.047,.916,1.409,juice,-half);
       box(face-.027,y+.409,z,.083,.379,.803,dark);
       box(face-.071,y+.513,z,.035,.043,.632,amber);
       box(face-.061,y+1.213,z+.502,.028,.031,.102,acid);
       patch(face-.45,y,z,3.423,3.51,egress);
       break;
     }
     case 'h1bank':consoleDesk(x,y,z,w,d,z> -15?pi:0,'bank');break;
     case 'h1bench':consoleDesk(x,y,z,w,d,pi,'bench');break;
     case 'h1panel':consoleDesk(x,y,z,w,d,0,'panel');break;
     case 'h1console':consoleDesk(x,y,z,w,d,0,'island');break;
     case 'h1meet':meeting(x,y,z,w,d);break;
     case 'h1cases':cases(x,y,z,w,h-y,d);break;
     case 'h1rack':server(x,y,z,w,d);break;
     case 'h1server':consoleDesk(x,y,z,w,d,pi,'desk');break;
     case 'h1shelving':shelf(x,y,z,w,d);break;
     case 'h1reception':
       box(x,y+.59,z,w-.059,.962,d-.057,0x253b44);
       box(x,y+.116,z,w,.17,d,frame);
       box(x,y+1.093,z,w,.083,d,light);box(x+.54,y+1.044,z,.025,.026,d-.193,white);
       for(const k of both){
         display(x-.196,y+1.131,z+k*1.03,-half,.661,k>0?scan:screen);
         cyl(x+.296,y+1.242,z+k*1.982,.132,.219,silver,10);
         G.bush(x+.296,y+1.342,z+k*1.982,.346);
       }
       patch(x,y,z,w+1.73,d+1.53);
       break;
   }
 }
 layer('blue');
 // Arrivals, west stair and office corridors.
 const mural=stamp((c,w,h)=>{
   c.fillStyle='#092531';c.fillRect(0,0,w,h);
   for(let i=-1;i<14;i++)for(let j=0;j<5;j++){
     const u=i*84,v=j*84;c.fillStyle=['#0f4655','#103849','#124354','#0c2d3f'][(i+3*j+4)%4];
     c.beginPath();c.moveTo(u,v);c.lineTo(u+84,v);c.lineTo(u+84,v+84);c.fill();
   }
   c.fillStyle='#d5f6ff';c.font='bold 119px Arial';c.fillText('H1',77,231);
   c.fillRect(271,137,4,108);c.font='bold 63px Arial';c.fillText('COMPACT RANGE',315,201);
   c.fillStyle='#89e8f7';c.font='23px monospace';c.fillText('RADIO   /   TEST   SYSTEMS',318,246);
 },1024,384);
 sign(46,B+2.206,-44.761,9.714,3.159,mural);

 for(const q of both){
   box(46+q*4.904,B+1.99,-44.74,.07,3.574,.114,blue);
   for(let j=0;j<4;j++)box(46+q*(5.022+j*.127),B+1.99,-44.788,.062,3.55,.156,steel);
 }
 patch(46,B,-42.929,8.762,4.996,cool);
 // Entry door hardware and the full-height dark-blue reception wall.
 for(const k of both){
   const x=37.3+k*2.031;
   box(x,B+1.556,-44.836,.153,3.112,.217,iron);
   box(x-k*.064,B+1.557,-44.711,.037,3.012,.043,cloud);
   box(x,B+1.527,-44.798,.164,2.904,.163,frame);
 }
 plate(37.3,B+3.534,-44.841,2.944,'北广场   /   浮力','H2     /     NORTH PLAZA');
 for(const z of [-41.003,-39.087,-37.15]){
   box(30.136,B+1.798,z,.086,3.556,1.91,0x244852);
   box(30.186,B+3.35,z,.066,.169,1.911,0x0e2e3e);
   box(30.245,B+3.286,z,.076,.052,1.25,white);
 }
 sign(30.221,B+1.943,-39.071,2.923,1.305,locator,half);
 box(30.197,B+.085,-39,.151,.16,5.93,frame);
 for(const z of [-41.92,-36.1])box(30.201,B+2.062,z,.116,4.123,.15,iron);
 for(const x of [30.148,34.29])box(x,U-.073,-39,.151,.275,6.02,steel);
 box(32.18,U-.074,-41.879,4.314,.241,.174,frame);
 for(let j=0;j<4;j++){
   const x=30.641+j*.968;
   box(x,U+.507,-42,.906,.933,.055,glass);
 }
 for(let j=0;j<5;j++)box(34.344,U+.522,-41.357+j*1.152,.047,.948,1.112,glass);
 for(const y of [B,U]){
   for(const x of [28.4,33.82,39.45,44.3,49.91])fixture(x,y+3.721,-43.391);
   for(const z of [-38.897,-34.079,-30.769,-26.384]){
     fixture(36.04,y+3.758,z,2.115,half);
     patch(36.04,y+.01,z,4.82,5.173,pool);
   }
   for(const x of [26.67,31.43])fixture(x,y+3.77,-32.197,2.47);
   const north=y===B;
   signpost(north?28.55:25.5,y+3.193,-42.243,2.39,north?'二楼   ↑':'一楼   ↓','H1   /   STAIR',pi,'#83ddff');
   plate(35.925,y+3.184,-36.144,2.681,north?'蓝室   /   黑室':'蓝室   /   数据中心',north?'01   /   REAR EXIT':'02   /   DATA CENTER',pi,'#88e8c6');
   plate(35.925,y+3.184,-35.867,2.62,north?'接待厅   /   正门':'前厅   /   楼梯','H1    /    STAIRS',0,'#9eedce');
   plate(34.135,y+3.213,-30.243,2.19,north?'机房   /   仓库':'会议室   /   办公区','H1   /   WEST',half,'#96ded6');
   // A single orange turn through the white-and-green transfer lobby.
   const y0=y+.009;
   box(35.954,y0,north?-29.653:-30.077,1.804,.016,north?13.273:10.534,orangeFloor);
   box(37.431,y0,-33.922,1.125,.016,1.82,orangeFloor);
   box(32.34,y0,-30.294,5.422,.016,1.671,orangeFloor);
   box(29.611,y0,-29.549,1.591,.016,3.103,orangeFloor);
   for(const q of both)for(const z of [-34.331,-25.89])box(35.956+q*.209,y+.028,z,.537,.016,.086,0xffefd4,q*.574);
   patch(36.34,y+.02,-29.7,4.662,3.857,egress);
   for(const z of [-30.36,-32.27])box(24.139,y+1.42,z,.092,.91,.352,silver);
 }
 fixture(27,U+2.335,-37.221,4.489);
 box(26.999,U+.91,-36.152,5.891,.059,.048,steel);
 for(let j=0;j<5;j++){
   box(25.007+j*.998,B+3.767,-36.146,.042,6.663,.044,0x314f59);
 }
 plate(26.986,U+.328,-36.176,3.314,'01     /     02','WEST    /    STAIR',pi,'#a9dded');
 flushDoor(24.149,B,-43.055,half,1.218,2.628,false);
 flushDoor(39.229,U,-39.15,pi,1.111,2.536,false);
 for(const [l,r] of [[30.18,34.32],[37.54,37.97]]){
   box((l+r)/2,B+1.895,-36.136,r-l,3.797,.082,0x193442);
   box((l+r)/2,B+3.289,-36.187,r-l,.348,.038,0x0c2231);
 }
 for(const x of [34.261,37.596]){
   box(x,B+1.526,-36.174,.137,3.052,.142,0x132737);
   box(x,B+.515,-36.25,.053,.677,.027,0xf0b736);
 }
 for(const [x,w] of [[29.624,1.821],[36.523,1.657],[38.672,.322]]){
   box(x,B+.012,-42.613,w,.012,.074,0x7d8d8f);
 }
 for(const x of [38.161,39.773])box(x,B+1.741,-39.161,.11,3.485,.102,iron);
 for(let i=0;i<7;i++)box(38.972,B+.221+i*.492,-39.131,1.649,.445,.064,0x233c4a);
 // Red machine room, clean store and two glazed briefing rooms.
 for(const x of [25.621,28.96,32.199]){
   box(x,B+3.628,-25.603,2.44,.171,.48,iron);
   box(x,B+3.511,-25.603,2.297,.074,.18,red);
   patch(x,B,-26.417,5.762,4.782,redSpill);
 }
 for(const z of [-27.258,-25.939,-24.632]){
   box(24.137,B+1.998,z,.066,1.345,1.278,frame);sign(24.177,B+1.99,z,1.174,1.247,screen,half);
 }
 for(const [x,w] of [[26.433,4.652],[32.575,2.666]]){
   box(x,B+2.927,-28.129,w,.089,.06,frame);
   box(x,B+2.868,-28.165,w,.046,.044,red);
 }
 for(const z of [-27.741,-23.258])box(33.808,B+1.933,z,.061,3.746,.068,red);
 for(const [x,l,k] of [[29.949,-23.141,.89],[46.13,-39.16,1]]){
   for(const q of both){
     box(x+q*1.868*k,U+1.887,l,3.713*k,1.871,.089,frame);
     sign(x+q*1.868*k,U+1.887,l-.052,3.571*k,1.761,planet,pi);
     patch(x+q*1.559*k,U,l-1.407,4.762*k,4.616,cool);
   }
   for(let i=-9;i<=9;i++)box(x+i*.428*k,U+3.67,l-2.183,.171,.314,4.181,0x232d37);
   for(const u of both)box(x+u*3.317*k,U+3.427,l-2.156,.079,.069,3.531,white);
 }
 // Frosted leaves parked against their frames leave a continuous 1.87 m
 // threshold. The service court has its own backdrop beyond the low walls.
 signpost(25.454,U+3.149,-23.206,1.819,'露台   /   02','H1    /    TERRACE',pi,'#aadada');
 for(const q of both){
   box(25.447+q*1.137,U+1.354,-23.171,.38,2.668,.079,0x876e78);
   box(25.447+q*.98,U+1.357,-23.221,.057,2.744,.065,frame);
   box(25.447+q*1.056,U+1.309,-23.231,.051,.448,.067,iron);
 }
 box(25.475,U+.015,-23.739,1.79,.018,1.49,orangeFloor);
 for(const [x,z,w,d] of [[24,-20.561,.266,5.09],[26.91,-18.12,6.02,.26]]){
   box(x,U+.969,z,w,.187,d,steel);
   box(x,U+1.074,z,w+.019,.044,d+.014,brass);
   box(x,U+.33,z,w-.025,.668,d-.025,0x435568);
 }
 for(const x of [24.02,26.734,29.754])box(x,U+.513,-18.12,.131,1.052,.284,steel);
 const wellLight=new T.MeshBasicMaterial({color:0xdceff6});
 box(23.04,8.29,-17.64,14.039,.15,11.47,wellLight);
 box(17.176,.36,-17.638,.39,16.11,11.486,tile(0xb5c5cc,5,4));
 box(23.324,.89,-12.443,13.23,14.51,.416,tile(0x9ba5aa,5,5));
 box(29.821,.79,-15.231,.163,15.14,6.65,steel);
 box(20.65,-.167,-23.061,7.038,16.975,.214,0x859597);
 box(23.31,-5.38,-17.316,13,.227,11.403,0x455568);
 for(const x of [17.875,21.579,25.126,28.939]){
   box(x,.4,-12.711,.34,14.109,.24,steel);
   for(const y of [-1.38,2.402,6.27])box(x+1.527,y,-12.73,2.89,.141,.129,0x546572);
 }
 box(23.369,1.066,-12.927,9.709,2.285,.287,frame);
 sign(23.369,1.066,-13.083,9.527,2.099,planet,pi);
 for(let i=0;i<4;i++){
   const z=-21.833+i*2.611;
   box(17.485,.67,z,.416,13.426,.212,iron);
   box(17.751,1.584,z,.163,5.37,.268,steel);
   for(let j=0;j<6;j++)box(17.48,-.6+j*.4,z+1.186,.144,.268,1.917,0x536374);
 }
 for(const x of [19.714,23.485,27.054]){
   box(x,-2.908,-15.176,3.56,4.441,3.026,0x95a5b1);
   for(const y of [-1.214,-2.791,-4.12]){
     box(x,y,-16.713,3.552,.101,.095,steel);
     for(const q of both)box(x+q*1.584,y+.176,-16.706,.187,.154,.081,brass);
   }
 }
 patch(25.865,U,-21.616,3.272,3.122,fill);
 patch(25.526,U,-23.485,3.773,2.74,egress);
 for(let j=0;j<3;j++)sign(25.963+j*1.486,U+2.045,-35.848,1.35,.883,j===1?scan:screen);
 flushDoor(26.815,B,-35.833,0,2.677);
 flushDoor(53.825,U,-42.021,-half,2.147);
 // The recessed case faces the junction, perpendicular to the dispenser.
 sign(37.462,U+1.277,-30.809,.686,1.361,juice,pi);
 box(37.462,U+.421,-30.817,.556,.256,.035,dark);
 box(37.462,U+.524,-30.844,.497,.023,.027,amber);
 patch(37.11,U+.016,-31.318,3.113,3.422,egress);
 // A green top rail continues around the offset above the glass office wall.
 for(const y of [B,U]){
   for(const [x,n,s] of [[34,-35.93,-31.487],[38,-32.4,-27.4],[34,-28.99,y===U?-28:-24.82]]){
     const k=x<36?1:-1;
     box(x+k*.119,y+3.517,(n+s)/2,.047,.377,s-n,0x267343);
     box(x+k*.128,y+3.338,(n+s)/2,.051,.038,s-n,0x6e9f88);
   }
   for(let j=0;j<6;j++)box(35.958,y+.024,-35.547+j*.067,2.793,.014,.024,steel);
 }
 for(let j=0;j<3;j++){
   const z=-27.55+j*1.866;
   sign(33.937,B+2.126,z,1.655,.952,j===1?telemetry:screen,half);
 }
 sign(34.078,B+1.991,-26.024,5.577,3.93,redSpill,half);
 patch(34.873,B+.023,-26.792,3.6,4.277,redSpill);
 layer('back');
 signpost(36,B+3.254,-23.181,2.637,'黑室    ↑','TO  DARK LAB    /    CARGO',pi);
 signpost(36,B+3.254,-22.821,2.637,'蓝室    ↑','H1    /    COMPACT RANGE',0);

 layer('blue');
 // Upper suite. Both short runs meet the viewing table. A through-door
 // at each end keeps the banks reachable from the ring or the west stairs.
 for(const [z,a] of [[-17.845,0],[-12.726,pi]]){
   const left=38.115,right=a===0?50.34:53.872;
   box((left+right)/2,F+1.723,z,right-left,3.379,.109,a===0?0x3f771f:0x236334);
   box((left+right)/2,F+3.132,z,right-left,.603,.131,tile(0xa9bab9,1,1,4.3));
   for(let j=-3;j<=3;j++){
     const x=45.18+j*1.446;
     box(x,F+2.203,z+cos(a)*.131,1.438,1.158,.142,ink);
     sign(x,F+2.203,z+cos(a)*.211,1.401,1.096,(j+3)%3===1?screen:telemetry,a);
     box(x+.637,F+1.826,z+cos(a)*.222,.079,.021,.021,blue);
   }
   patch(45.18,F,z+.86*cos(a),11.8,2.57,cool);
 }
 box(45.687,F+.003,-15.269,8.973,.006,3.849,0x22313b);
 box(53.796,F+1.257,-15.317,.143,1.421,3.166,0x9aa6a6);
 box(53.72,F+1.263,-15.317,.021,1.343,3.096,0xc8d4cd);
 box(53.637,F+.553,-15.317,.162,.048,3.192,iron);
 for(let j=0;j<4;j++){
   const x=39.864+j*4.008;
   box(x,top-.086,-15.281,.121,.171,5.23,frame);
   fixture(x+.46,top-.214,-15.281,2.424,half);
   fixture(x+.337,top-.191,-19.759,2.249);
 }
 for(const q of both){
   const x=46+q*2.181;
   sign(x,F+2.209,-18.143,3.928,1.416,q>0?planet:screen,pi);
 }
 for(const z of [-19.753,-15.367]){
   fixture(35.633,top-.239,z,2.714);
   patch(35.77,F,z,4.861,4.78,pool);
   plate(37.839,F+3.145,z,1.94,z< -18?'观察台':'数据中心',z< -18?'H1    /    CONTROL':'H1    /    DATA',-half,'#80e6bf');
   box(37.865,F+1.247,z+1.449,.112,.237,.147,iron);
   box(37.787,F+1.305,z+1.449,.035,.022,.098,acid);
 }
 box(35.693,F+.008,-18.29,1.821,.016,6.82,orangeFloor);
 box(37.301,F+.008,-15.421,1.391,.016,1.814,orangeFloor);
 for(const q of both)box(35.693+q*.199,F+.023,-20.35,.538,.012,.097,ice,-q*.697);
 flushDoor(35.956,F,-12.722,pi,2.101);
 // Recessed header covers the joint between the north roof and the upper stairwell.
 box(35.75,U+3.968,-23.012,4.473,.147,.326,frame);
 box(35.874,F+2.826,-22.898,2.925,.691,.067,frame);
 plate(35.874,F+2.826,-22.852,2.843,'前厅   /   一楼楼梯','H1   /   RECEPTION',0,'#92e8bf');
 layer('dock');
 // The loading bay's low white electric tug fits the same envelope as its
 // floor-plan marker. The mast rises behind the driver and stays below 1.83 m.
 function cargoTug(x,y,z){
   const paint=0xb8bfbb,tyre=0x141d25;
   patch(x,y,z,3.241,3.579);
   box(x,y+.247,z,1.653,.291,1.818,tyre);
   box(x,y+.515,z,1.783,.414,1.935,paint);
   box(x,y+.682,z-.316,1.671,.233,1.249,0x525d62);
   box(x,y+.763,z-.68,1.736,.168,.529,paint);
   box(x,y+.46,z-.969,1.585,.163,.042,ink);
   box(x,y+.36,z-.989,.631,.117,.024,silver);
   for(const k of both){
     box(x+k*.557,y+.681,z-.978,.263,.121,.028,white);
     box(x+k*.76,y+.653,z-.981,.099,.102,.031,amber);
     box(x+k*.82,y+.884,z+.391,.127,.421,1.03,paint);
     box(x+k*.82,y+1.075,z+.391,.129,.057,1.03,steel);
     box(x+k*.688,y+1.269,z+.836,.121,1.047,.145,steel);
     box(x+k*.688,y+1.433,z+.748,.06,.744,.057,silver);
     for(const j of both){
       const t=z+j*.632;
       rod([x+k*.723,y+.279,t],[x+k*.906,y+.279,t],.273,tyre);
       rod([x+k*.907,y+.279,t],[x+k*.922,y+.279,t],.148,steel);
       box(x+k*.887,y+.655,t,.042,.128,.317,0x899494);
       box(x+k*.892,y+.53,z+j*.123,.039,.287,.122,0xdd8626,0,0,.528);
     }
   }
   chair(x,y+.323,z+.354,pi,ink);
   box(x,y+1.755,z+.836,1.485,.119,.151,silver);
   box(x,y+1.746,z+.75,.479,.048,.059,amber);
   rod([x,y+.61,z-.628],[x,y+1.016,z-.257],.047,steel);
   mesh(new T.TorusGeometry(.203,.022,5,12),ink,x,y+1.016,z-.254,0,0,.877);
   for(const h of [1.174,1.484])box(x,y+h,z+.835,1.349,.053,.086,frame);
 }
 layer('dock');
 for(const b of plan.art)if(b.group==='dock'){
   if(b.style==='h1tug')cargoTug(b.x,b.base,b.z);
   if(b.style==='h1cargo'){
     dockCells(b.x,b.z,(x,z,high)=>{
       for(let i=0;i<high;i++){
         const v=B+i*1.096;
         cabinet(x,v,z,1.286,1.085,1.322,0x8f8069);
         for(const q of both){
           box(x+q*.383,v+.547,z,.041,1.09,1.357,0x393f3e);
           box(x+q*.652,v+.73,z,.014,.19,.318,0xe4e7dd);
           box(x+q*.653,v+.681,z+.427,.016,.086,.152,0x9e3319);
         }
       }
       patch(x,B,z,2.57,2.56);
     });
   }
 }
 // The front of the loading bay fits below the higher rear offices.
 fixture(36,U-.287,-22.144,2.38);
 for(const x of [32,39.5,46])box(x,U-.34,-22.255,.165,.194,1.456,frame);
 for(const x of [40.298,42.387]){
   const k=x<41.34?-1:1;
   box(x+k*.615,H+1.291,-12.158,1.177,2.578,.09,0xa76a24);
   box(x+k*.056,H+1.291,-12.241,.078,2.592,.093,steel);
   box(x+k*.183,H+1.172,-12.237,.051,.861,.096,brass);
   for(const h of [.286,2.377])box(x+k*.611,H+h,-12.221,1.091,.077,.051,0xc6a169);
 }
 box(43.822,H+1.413,-12.164,.212,.379,.156,frame);
 box(43.822,H+1.524,-12.252,.149,.047,.029,acid);
 for(const q of both)for(let j=0;j<9;j++){
   const z=-18.81+j*.335;
   box(41.38+1.723*q,B+(z+19)*.4+.035,z,.204,.016,.258,0x27313a,0,0,-.381);
   box(41.38+1.723*q,B+(z+19)*.4+.047,z,.176,.019,.117,gold,0,0,-.381);
 }
 // Set the bay doors into a grey wall and paint the fire cabinet at the return.
 flushDoor(33.683,B,-16.176,pi,2.54,2.659,false);
 for(const q of both){
   box(31.287+q*.504,B+.859,-16.27,.98,1.66,.379,0x812029);
   box(31.287+q*.094,B+.831,-16.475,.047,.341,.053,steel);
   box(31.287+q*.747,B+1.385,-16.471,.15,.061,.043,white);
   for(let i=0;i<3;i++)box(31.287+q*.521,B+.211+i*.076,-16.474,.563,.035,.046,0x45161f);
 }
 for(const x of [47.891]){
   box(x,B+2.224,-16.181,1.626,4.468,.221,0x5e6970);
   box(x,B+1.49,-16.334,1.701,2.871,.256,x>45?0xac3234:0x737e86);
   for(const q of both){
     box(x+q*.84,B+1.519,-16.48,.041,2.995,.072,frame);
     box(x+q*.124,B+1.331,-16.511,.077,.312,.093,steel);
   }
   box(x,B+3.114,-16.336,1.686,.196,.167,iron);
   box(x,B+3.064,-16.432,1.387,.04,.022,white);
 }
 for(const x of [35.248,45.798]){
   for(const j of [-1,0,1])box(x+j*.653,B+3.93,-16.186,.548,.152,.036,iron);
 }
 for(const q of both){
   box(41.38+q*1.954,H+.074,-15.942,.093,.17,.312,gold);
   box(41.38+q*1.956,H+1.364,-15.907,.132,2.718,.089,iron);
   box(41.38+q*1.951,H+1.51,-15.959,.046,2.322,.029,amber);
 }
 box(41.38,H+2.735,-16.019,4.003,.183,.21,frame);
 for(const x of [39.19,43.57])box(x,B+1.966,-16.108,.217,3.935,.151,steel);
 box(41.38,H+2.661,-16.143,3.422,.044,.102,white);
 patch(41.38,H,-14.096,5.923,4.295,egress);
}

;
'use strict';
// Details are stored with the hall they belong to. No per-frame object
// creation or continuous scene rebuilds when crossing a doorway.
function detailLaboratories(K,G,plan,A){
 const {T,layer,box,rod,mesh,beam,sign,stamp,mat}=K;
 const {patch,pool,shade,hot,frame,steel,silver,ice,iron,navy,gold,white,blue,acid,red,amber,screen,
   plate,signpost,fixture,cyl,hazard,drinks,glass,etched,fade}=A;
 const C=-7.34,V=C+4,B=-5.4,U=B+4,pi=Math.PI,half=pi/2,both=[-1,1];
 const cerulean=0x0e96b6,teal=0x145e79,steelblue=0x4f6e87,dark=0x14212c,chalk=0xe1e7e8;
 const redSpill=fade('#ff1112bf','#f2162960'),cool=fade('#87faff7f','#39c4ff31');
 const orangeFloor=mat(0xdc791b,{emissive:0x391800});
 const statusFace=stamp((c,w,h)=>{
   c.fillStyle='#071914';c.fillRect(0,0,w,h);
   c.fillStyle='#c4f46b';c.font='700 13px monospace';c.fillText('H3   DRIVE',12,19);
   c.fillStyle='#cbe599';c.fillRect(12,24,w-24,1);
   c.lineWidth=5;
   for(const [r,col] of [[31,'#2a613d'],[25,'#75f262'],[15,'#96d738']]){
     c.beginPath();c.strokeStyle=col;c.arc(69,68,r,-.5,5.22);c.stroke();
   }
   c.fillStyle='#d1ffac';c.beginPath();c.arc(69,68,7,0,Math.PI*2);c.fill();
   for(let j=0;j<6;j++)c.fillRect(128,37+j*11,19+(j%3)*5,6);
 },176,116);
 // The planetary telemetry and aerial trace use static procedural canvases.
 const planet=stamp((c,w,h)=>{
   const bg=c.createLinearGradient(0,0,0,h);
   bg.addColorStop(0,'#061424');bg.addColorStop(1,'#0b4b88');c.fillStyle=bg;c.fillRect(0,0,w,h);
   c.fillStyle='#8aabdc';
   for(let i=0;i<160;i++)c.fillRect(i*757%w,(i*i*13+63*i)%h,i%2+1,1);
   c.translate(w*.63,h*1.38);
   const g=c.createRadialGradient(0,0,75,0,0,239);
   g.addColorStop(0,'#000a1e');g.addColorStop(.75,'#21659c');g.addColorStop(.9,'#74ccff');
   g.addColorStop(.94,'#deffff');g.addColorStop(1,'#3e8cff00');
   c.fillStyle=g;c.fillRect(-250,-250,500,500);
   for(let j=0;j<3;j++){
     c.strokeStyle=['#fcb064','#a5e3ff','#82d6ff80'][j];c.lineWidth=1.9;
     c.beginPath();c.ellipse(-27,-87,278,38+j*20,-.32,0,pi*2);c.stroke();
   }
   c.resetTransform();c.font='bold 27px Arial';c.fillStyle='white';c.fillText('ORBITAL',19,42);
   c.fillRect(19,86,85,4);c.font='16px monospace';c.fillText('TELEMETRY  /  02',19,68);
   for(let j=0;j<12;j++)c.fillRect(18,111+6*j,60+20*Math.sin(j*5),1);
   c.fillStyle='#6ffccc';c.fillRect(w-36,25,10,10);
 },512,224);
 function server(b){
   const {x,z,w,d,base:y}=b;
   box(x,y+1.153,z,w,2.306,d,frame);
   box(x,y+1.21,z-d*.5,w*.86,1.958,.038,0x0e1d26);
   for(let i=0;i<11;i++){
     const h=y+.323+i*.174;
     box(x,h,z-d*.5-.023,w*.78,.149,.036,steel);
     box(x-w*.182,h,z-d*.5-.046,.046,.042,.016,i%3?blue:acid);
     box(x+w*.19,h,z-d*.5-.046,w*.27,.031,.015,iron);
   }
   for(const f of both)box(x+f*w*.437,y+1.16,z-d*.5-.062,.025,1.91,.016,blue);
   patch(x,y,z-.57,2.86,2.13,cool);
 }
 for(const b of plan.art){
   const {style:s,base:y,x,z,w,d}=b;
   if(s==='server'){layer(b.group);server(b)}
   if(s==='cases'){
     layer('spin');
     for(let i=0;i<2;i++)for(const j of both){
       box(x+j*.295,y+.208+i*.4,z,.56,.384,d-.05,0xdbd8c9);
       for(const f of both)box(x+j*.295,y+.208+i*.4+f*.13,z,.57,.063,d,0xb12124);
       box(x+j*.295,y+.208+i*.4,z+d*.5,.193,.09,.024,frame);
     }
     patch(x,y,z,2.32,1.85);
   }
   if(s==='bench'){
     layer('spin');
     box(x,y+.25,z,w-.44,.49,d*.65,iron);box(x,y+.527,z,w,.123,d-.1,teal);
     box(x,y+.798,z-.55,w,.646,.236,teal,0,0,-.16);
     for(let i=0;i<3;i++)box(x+(i-1),y+.622,z+.091,.955,.127,d-.56,steelblue);
     patch(x,y,z,5,2.72);
   }
 }
 layer('spin');
 // Twin test pods on the ground-floor machine, with tapered fairings,
 // viewing ports, removable side plates and a low slewing rail.
 const cx=-39,cz=14;
 for(const f of both){
   const x=cx+f*3.65,cy=C+1.19;
   box(cx+f*2.025,C+1.18,cz,2.49,.494,.918,0x216182);
   box(cx+f*1.94,C+1.485,cz,2.41,.145,.817,0xbdd0d6);
   for(const j of both){
     beam([cx+f*.82,C+1.971,cz+j*.35],[cx+f*2.81,C+1.04,cz+j*.35],.128,silver);
     box(cx+f*1.69,C+1.23,cz+j*.47,1.61,.142,.065,cerulean);
     rod([cx+f*.91,C+.34,cz+j*.321],[cx+f*2.87,C+1.02,cz+j*.355],.057,iron);
     rod([cx+f*.91,C+.34,cz+j*.321],[cx+f*2.048,C+.74,cz+j*.344],.112,0x90a7b1);
   }
   cyl(x,C+.217,cz,.595,.41,iron,20);cyl(x,C+.43,cz,.68,.082,steel,20);
   cyl(x,C+.33,cz,.63,.048,blue,20);
   // The lower half of the pod sits in two coaxial bearing hoops.
   const lathe=(profile,col)=>{
     const g=new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),28);
     g.scale(1,1,.875);mesh(g,col,x,cy,cz,0,-f*half);
   };
   lathe([[0,-1.34],[.43,-1.34],[.69,-1.07],[.79,-.74],[.825,-.36],[.82,.25],[.793,.482],
     [.704,.739],[.51,.94],[.26,1.08],[0,1.13]],chalk);
   lathe([[.46,-1.34],[.592,-1.3],[.73,-1.02],[.812,-.716],[.74,-.677]],0x137297);
   lathe([[.812,.406],[.784,.59],[.696,.789],[.502,.986],[.328,1.072],[0,1.141]],0x136989);
   lathe([[.41,1.039],[.36,1.104],[0,1.17]],0x11344b);
   for(const u of [-.668,.371]){
     const a=u<0?.82:.84;
     lathe([[.78,u-.05],[a,u-.049],[a+.028,u-.02],[a+.028,u+.009],[a,u+.033],[.77,u+.05]],0x415363);
   }
   for(const j of both){
     box(x-f*.113,cy-.134,cz+j*.697,1.16,.339,.065,cerulean);
     box(x-f*.119,cy+.204,cz+j*.683,.923,.343,.086,iron,0,0,-j*.24);
     box(x-f*.122,cy+.203,cz+j*.727,.844,.267,.023,0x154056,0,0,-j*.24);
     box(x-f*.122,cy+.276,cz+j*.719,.778,.029,.023,0x6695a8,0,0,-j*.24);
     box(x-f*.115,cy-.148,cz+j*.741,.587,.043,.025,white);
     cyl(x-f*.729,cy-.13,cz+j*.662,.198,.129,steel,12,0,half);
     cyl(x-f*.729,cy-.13,cz+j*.751,.124,.066,ice,12,0,half);
     beam([x-f*.747,cy-.12,cz+j*.717],[x-f*.311,C+.267,cz+j*.495],.126,0x90a7b1);
   }
   patch(x,C,cz,3.86,3.32);
   sign(cx+f*1.079,V+.821,cz,.47,.328,statusFace,f*half);
   for(const j of both){
     box(cx+f*1.088,V+.49,cz+j*.235,.047,.186,.069,silver);
     box(cx+f*1.079,V+.343,cz+j*.235,.023,.038,.044,blue);
   }
 }
 for(const r of [2.76,5.19,5.68])mesh(new T.RingGeometry(r-.069,r,72),iron,cx,C+.009,cz,0,0,-half);
 for(let i=0;i<48;i++){
   const t=i*pi/24,c=Math.cos(t),s=Math.sin(t);
   box(cx+5.08*s,C+.013,cz+5.08*c,.056,.022,i%3?.175:.325,i%3?ice:gold,t);
   if(i%4===0){
     box(cx+s*6.29,V-.26,cz+c*6.29,.24,.182,1.02,iron,t);
     box(cx+s*5.61,V-.202,cz+c*5.61,.36,.21,.41,steel,t);
   }
 }
 for(const f of both){
   box(cx,V+.05,cz+f*2.216,10.92,.08,.043,steel);
   patch(cx+f*6.935,V+.018,cz,4.79,4.53,redSpill);
 }


 // The red flights are visible along both side aisles. Keep the south
 // plaza connected on its original axis through a third, shorter stair.
 for(const f of plan.stairs)if(f.style==='red'){
   const cross=f.axis==='x',run=cross?f.w:f.d,span=cross?f.d:f.w;
   const at=(t,u,h)=>[cross?f.l+t*run:f.x+u,f.h+t*f.rise+h,cross?f.z+u:f.n+t*run];
   const lamp=(t,u,h,w,d,b,m)=>box(...at(t,u,h),cross?d:w,b,cross?w:d,m);
   for(const s of both){
     const lane=s*(span*.5-.242);
     for(const h of [.069,.605,1.006])beam(at(0,lane,h),at(1,lane,h),h===1.006?.068:.045,h===1.006?red:iron);
     for(let i=0;i<=4;i++)lamp(i/4,lane,.51,.064,.064,1.023,frame);
     const lit=at(.5,s*(span*.5-.149),1.345);
     sign(...lit,3.746,3.65,redSpill,cross?(s<0?0:pi):-s*half);
   }
   box(f.x,V-.28,f.z,cross?.44:span-.032,.18,cross?span-.047:.47,frame);
   box(f.x,V-.389,f.z,cross?.056:span-.631,.053,cross?span-.641:.076,red);
   if(cross)layer('spinEdge');
   patch(cross?f.r+.13:f.x,C+.014,cross?f.z:f.n-.553,4.72,4.26,redSpill);
   if(cross)layer('spin');
   patch(cross?f.l-.57:f.x,C+1.221,cross?f.z:f.s+.65,3.887,4.48,redSpill);
   if(cross)continue;
   for(const s of both){
     const x=f.x+s*(span*.5-.172);
     box(x,C+1.89,20.072,.152,3.76,.147,frame);
     box(x,C+2.063,19.984,.065,1.791,.021,red);
   }
   box(f.x,C+3.732,20.054,span,.43,.235,iron);
   box(f.x,C+3.512,19.944,span*.838,.073,.072,red);
   sign(f.x,C+3.55,19.879,span*1.26,3.355,redSpill,pi);
 }
 patch(cx,C+1.2,26.1,11.72,6.22,pool);
 // Reveal the stairs from the aisle with a continuous stripe, not an overlay.
 for(const x of [-27.42,-50.67]){
   box(x,C+.012,7.35,1.89,.019,8.58,orangeFloor);
   for(const s of both)for(let i=0;i<2;i++){
     box(x+s*.225,C+.029,8.23+i*.33,.56,.009,.055,white,-s*.586);
   }
   for(const z of [7.5,12,18.3])patch(x,C+.019,z,5.73,6.13,pool);
 }
 box(-39,C+.012,3.93,25.16,.019,1.62,orangeFloor);
 sign(-53.845,C+2.175,7.1,4.69,2.04,planet,half);
 sign(-53.856,C+2.42,3.8,1.66,1.01,screen,half);
 signpost(-24.228,C+3.45,17.645,3.11,'离心接待厅  ↑','LOBBY    /    EAST STAIR',-half,'#89d7f7');
 signpost(-29.8,C+2.84,20.11,2.72,'控制室   →','H3   /   TELEMETRY',half,'#fe7759');
 detailCentrifuge(K,G,plan,{...A,planet,cool,redSpill,orangeFloor});
 detailBlackWing(K,G,plan,{...A,planet,cool,redSpill,orangeFloor});
 detailBlueHall(K,G,plan,{...A,planet,cool,redSpill,orangeFloor});
}


;
'use strict';
// At grade, looking south: H2 is on the right and H1 on the left. The
// executive floor is above the service court, with an open view under it.
function buildCourt(K,G,plan,A){
 const {T,box,beam,mesh,rod,stamp,sign,layer,tile}=K;
 const {patch,pool,cyl,signpost,hazard,white,blue,acid,amber,deck}=A;
 const pi=Math.PI,half=pi*.5,steel=0x394655,gunmetal=0x28333e,shadow=0x15222e,
   alloy=0x93a4b2,porcelain=0xe1e4de,orange=0xf6ab26,lemon=0xd3a62f,
   jade=0x4a9d2e,navy=0x175783,glass=0x204761,trim=0xbac1c1;
 const B=-5.4,C=-7.34;
 const sides=[-1,1];
 // Tall directional graphics are drawn locally and remain legible offline.
 const emblem=(background,letter)=>stamp((c,w,h)=>{
   c.fillStyle=background;c.fillRect(0,0,w,h);
   c.fillStyle='#fff';c.fillRect(4,0,7,h);
   for(let i=0;i<4;i++){
     c.beginPath();c.moveTo(12,h-130-i*45);c.lineTo(w,h-230-i*45);
     c.lineTo(w,h-207-i*45);c.lineTo(12,h-107-i*45);c.fill();
   }
   c.font='bold 90px Arial';c.fillText(letter,22,103,w-40);
   c.save();c.translate(111,125);c.rotate(half);c.font='bold 29px Arial';
   c.fillText('O R B I T A L    /    R E S E A R C H',0,0,424);c.restore();
 },160,1024);
 const flags=[emblem('#1f77b1','H3'),emblem('#399535','H4')],
   labFlags=[emblem('#247cc3','H2'),emblem('#4a9c32','H1')];
 const steelPanel=tile(0xb7c0c2,4,3);
 function crown(x,y,z,w,d,h,m,azimuth=false){
   box(x,y,z,w,h,d,m);box(x,y+h*.5+.117,z,w+.26,.234,d+.23,trim);
   box(x,y-h*.5-.085,z,w+.3,.17,d+.31,shadow);
   const span=azimuth?d:w,n=Math.ceil(span/.414);
   for(let i=0;i<n;i++){
     const u=span*((i+.5)/n-.5);
     box(azimuth?x:x+u,y,azimuth?z+u:z,azimuth?w+.14:.074,h-.08,azimuth?.074:d+.14,gunmetal);
   }
   for(const j of sides){
     box(x+j*(w/2-.25),y+h*.5+.68,z,.052,.052,d-.5,steel);
     box(x,y+h*.5+.68,z+j*(d/2-.25),w-.5,.052,.052,steel);
     for(let k=0;k<5;k++)box(x+j*(w/2-.25),y+h*.5+.45,z+(k-2)*(d-.5)/4,.052,.53,.052,steel);
   }
 }
 function palmBed(b){
   const {x,z,w,d,base:y}=b,top=b.h;
   box(x,(y+top)*.5,z,w,b.h-y,d,steel);
   box(x,top-.094,z,w+.044,.19,d+.044,alloy);
   box(x,top,z,w-.22,.081,d-.24,0x4b571c);
   G.palm(x,top,z+.05,x>12?4.25:z>0?6.7:z< -30?7.3:8.2);
   G.hedge(x,top+.03,z,w-.47,d-.46,.43);
   for(const j of sides)G.bush(x,top+.08,z+j*(d/2-.91),1.03);
   patch(x,y,z,w*1.8,d*1.67);
 }
 function fork(x,z,h){
   const y=B;
   box(x,y+.26,z,1.93,.52,1.94,gunmetal);
   box(x,y+.535,z,1.81,.076,1.86,orange);
   box(x,y+1.16,z,1.63,1.21,1.75,steel);
   for(const j of sides){
     beam([x+j*.31,y+1.58,z],[x+j*2.61,h,z],.68,steel,1.25);
     beam([x+j*.31,y+1.58,z-.635],[x+j*2.61,h,z-.635],.44,alloy,.06);
     beam([x+j*.31,y+1.58,z+.635],[x+j*2.61,h,z+.635],.44,alloy,.06);
     box(x,y+.988,z+j*.898,.685,.458,.043,shadow);
     for(let k=-1;k<2;k++)box(x+k*.192,y+.977,z+j*.926,.069,.302,.03,lemon,0,-.37);
   }
   patch(x,y,z,5.6,4.45);
 }
 function cart(x,y,z){
   box(x,y+.32,z,1.58,.38,2.63,trim);
   box(x,y+.44,z+.89,1.54,.64,.677,porcelain);
   box(x,y+.315,z+1.25,1.63,.21,.12,gunmetal);
   box(x,y+.55,z-.87,1.53,.474,.83,porcelain);
   box(x,y+.79,z-.292,1.3,.123,.46,steel);
   box(x,y+1,z-.52,1.38,.48,.14,gunmetal,0,0,-.094);
   for(const j of sides){
     for(const k of sides){
       cyl(x+j*.704,y+.313,z+k*.808,.309,.28,shadow,12,half);
       cyl(x+j*.858,y+.313,z+k*.808,.15,.039,alloy,10,half);
       beam([x+j*.67,y+.6,z+k*.72],[x+j*.65,y+1.91,z+k*.64],.06,gunmetal);
     }
     box(x+j*.557,y+.598,z+1.24,.238,.145,.045,white);
   }
   box(x,y+1.906,z,1.66,.111,1.85,porcelain);
   box(x,y+1.997,z,.46,.09,.18,amber);
   patch(x,y,z,3.92,5.21);
 }
 for(const b of plan.art){
   if(b.group!=='court'||b.kind!=='prop')continue;
   const {x,z,base:y,style}=b;
   layer(z< -16?'garden':z>16?'avenue':'court');
   if(style==='grove')palmBed(b);
   if(style==='buggy')cart(x,y,z);
   if(style==='strut')fork(x,z,z< -16?-.96:-.42);
   if(style==='pilaster'){
     box(x,y+2.48,z,.96,5.04,2.37,steel);
     for(const j of sides)box(x-Math.sign(x)*.494,y+2.45,z+j*.964,.06,4.33,.086,amber);
   }
 }
 layer('garden');
 // North viewing terrace, staggered facade fins and the suspended display.
 for(const j of sides){
   // The deep end of each bay is recessed behind the terrace wall. Nothing
   // between x=7 and x=16 may cross the terrace below the canopy.
   const tone=j<0?0x1b66a2:0x498a2d;
   box(j*20.03,-1.07,-43.14,7.8,11.2,3.34,steelPanel);
   if(j<0)box(-18.14,.1,-30.58,11.92,12.56,6.88,steelPanel);
   else box(18.14,.1,-28.16,11.92,12.56,11.72,steelPanel);
   box(j*20.03,-.08,-37.97,7.75,11.64,7.88,steelPanel);
   box(j*14.06,1.18,-39.31,4.23,7.22,10.76,steelPanel);
   crown(j*17.87,6.82,-30.39,11.74,28.92,3.44,steel,true);
   for(let i=j<0?4:0;i<6;i++){
     box(j*12.04,.13,-18.01-2.94*i,.28,8.64,.11,alloy);
     box(j*11.931,-2.76,-17.73-2.94*i,.101,.17,2.88,tone);
   }
   box(j*12.174,.907,j<0?-30.13:-24.9,.55,2.96,j<0?5.96:16.42,gunmetal);
   for(let i=j<0?7:0;i<11;i++)box(j*11.881,.9,-17.54-1.466*i,.061,2.59,1.34,glass);
   if(j<0){
     // The north return stops flush with the last window mullion.
     box(-13.37,2.53,-27.137,2.88,5.16,.22,steelPanel);
     box(-13.373,1.77,-27.016,2.83,.23,.04,navy);
     signpost(-13.36,2.84,-26.983,2.23,'H2   /   浮力','BUOYANCY LAB',0,'#76caff');
   }else{
     signpost(11.819,3.37,-21.8,5.94,'H1   /   蓝室','COMPACT RANGE',-half,'#b1f36c');
     for(const z of [-16.42,-25.6])box(11.85,.21,z,.195,9.24,.285,jade);
   }
   // Contrasting ribbed towers terminate the laboratory fronts. Their
   // striped flags face north, just clear of the triangular braces.
   crown(j*17.86,6.76,-44.74,11.77,1.16,3.56,steel);
   signpost(j*17.89,6.67,-45.428,6.85,j<0?'H2     浮力实验室':'H1     蓝室',
     j<0?'BUOYANCY    LABORATORY':'COMPACT    RANGE',pi,j<0?'#67caff':'#b1f36c');
   box(j*19.28,.36,-44.884,8.17,9.13,.18,0x536673);
   for(let i=0;i<9;i++){
     const x=j*(16.44+.783*i);
     box(x,.53,-45.03,.72,8.87,.187,glass);
     box(x+j*.36,.53,-45.151,.094,8.88,.319,trim);
   }
   box(j*14.53,1.58,-44.933,2.81,6.91,.361,porcelain);
   box(j*14.555,1.46,-45.096,1.87,7.04,.201,gunmetal);
   sign(j*14.555,1.46,-45.207,1.63,6.84,labFlags[(j+1)/2],pi);
   beam([j*16.37,-2.39,-44.94],[j*13.12,4.616,-44.94],.24,steel,.22);
   for(const h of [-2.32,4.67]){
     box(j*17.88,h,-44.868,11.76,.21,.59,shadow);
     box(j*17.88,h-.14,-45.132,11.64,.093,.22,tone);
   }
   // Shadowed service recesses below the towers. Slim posts follow
   // the retaining wall instead of occupying the open parking bays.
   for(let i=0;i<5;i++)box(j*15.94,-1.36,-35.2-1.24*i,.24,9.84,.13,steel);
   for(const h of [-5.63,-3.69,-2.12])box(j*15.87,h,-37.76,.15,.12,7.37,tone);
   box(j*13.2,-1.91,-37.51,5.99,1.84,10.58,steel);
   box(j*13.2,-2.848,-37.51,6.08,.093,10.64,gunmetal);
   for(let i=0;i<5;i++)box(j*13.2,-2.925,-34.21-i*1.75,3.15,.05,.095,white);
   for(let i=0;i<4;i++){
     const z=-34.4-1.85*i;
     beam([j*15.9,-4.21,z],[j*14.38,-2.71,z],.164,alloy,.162);
   }
   for(const x of [2.44,6.66])box(x*j,-6.588,-37.7,.085,.024,6.05,porcelain);
   box(j*4.17,-6.58,-40.81,3.43,.026,.081,porcelain);
 }
 // Keep every canopy clear of the circulation lane.
 // The main spar runs into the two tower walls. Its forward edge and
 // both faces of the display align with the clear opening between them.
 box(4.59,1.42,-28.84,38.46,4.98,3.03,gunmetal);
 box(0,1.42,-30.87,24.48,4.98,1.03,gunmetal);
 box(0,1.42,-26.94,24.48,4.98,.771,gunmetal);
 box(0,-.95,-28.97,24.16,.23,4.96,steel);
 box(0,-1.085,-31.33,24,.064,.088,lemon);
 box(0,4.02,-28.97,24.11,.21,4.98,alloy);
 const screen=createBillboard(K);
 sign(0,1.393,-31.406,23.52,4.46,screen,pi);
 sign(0,1.393,-26.533,23.52,4.46,screen);
 box(0,-1.085,-26.577,24,.064,.088,lemon);
 for(let i=-5;i<=5;i++)box(i*1.932,-1.096,-28.97,1.14,.072,.13,white);
 patch(0,B,-28.49,30.3,10.7);
 for(const j of sides){
   const x=6.887*j;
   box(x,-7.138,-43.25,.244,1.92,3.5,steel);
   box(x,-6.157,-43.25,.27,.086,3.51,alloy);
   for(const z of [-43.9,-42.6])box(x-j*.133,-6.62,z,.043,.128,.47,white);
 }


 layer('court');
 // Thin exterior returns leave the two office doorways open. The lit
 // colonnade below and the links above share the same structural edges.
 for(const j of sides){
   for(const [n,s] of [[-16,-9.1],[-4,16]]){
     const x=11.96*j,d=s-n,z=(n+s)/2;
     box(x,2.91,z,.18,6.05,d,steelPanel);
     box(j*12.092,.49,z,.103,1.14,d,gunmetal);
     box(j*12.146,.98,z,.046,.091,d,lemon);
   }
   box(j*11.96,5.058,-6.55,.18,1.94,5.13,gunmetal);
   const west=j<0,x=west?-14.8:20,n=west?-27:-4,s=west?-10:14;
   box(x,-.163,(n+s)/2,.39,.34,s-n,steel);
   box(x,-.201,(n+s)/2,.432,.073,s-n,west?blue:acid);
   box(x,4.26,(n+s)/2,.48,.338,s-n+.15,gunmetal);
   box(x,4.447,(n+s)/2,.52,.057,s-n+.16,alloy);
   for(let i=0;i<=(west?7:8);i++){
     const u=n+(s-n)*i/(west?7:8);
     box(x+j*.015,-2.71,u,.282,5.23,.157,steel);
     box(x-j*.146,-.725,u,.03,.65,.08,white);
   }
   const v=west?-9.77:-3.6,span=Math.abs(x)-12;
   box(j*(12+span/2),2.13,v,span+.11,4.55,.172,gunmetal);
   for(let i=0;i<Math.floor(span*3);i++)
     box(j*(12.218+i/3),2.14,v+j*.104,.114,4.371,.08,steel);
 }
 // An inset blue ribbon follows the executive side of the open court.
 box(12.131,3.46,5.94,.184,3.39,19.42,gunmetal);
 for(let i=0;i<12;i++){
   const z=-2.86+i*1.598;
   box(12.237,3.47,z,.049,3.03,1.525,i%3?glass:0x2a5972);
   box(12.301,3.45,z-.789,.24,3.57,.072,alloy);
   box(12.286,4.78,z,.041,.065,1.53,0x5b8596);
 }
 for(const z of [-3.42,4.6,14.125]){
   box(12.36,2.95,z,.228,6.01,.264,gunmetal);
   box(12.486,3.01,z,.045,5.8,.114,lemon);
 }
 box(12.46,2.937,9.67,.165,1.466,5.28,shadow);
 signpost(12.56,2.95,9.67,5.11,'总裁室    /    03','EXECUTIVE    •    EAST',half,'#ffce61');
 box(-12.11,2.11,-13.07,.104,.93,2.96,steel);
 signpost(-12.18,2.11,-13.07,2.79,'总裁室    /    03','EXECUTIVE    •    WEST',-half,'#ffce61');
 for(const end of [-15.53,-10.61]){
   box(-12.159,2.95,end,.18,5.86,.16,gunmetal);
   box(-12.26,2.95,end,.044,5.63,.079,lemon);
 }
 for(const side of [-1,1]){
   const wx=side<0?-14.8:20,limit=side<0?-18.5:6;
   box(wx-side*.217,-4.24,limit,.14,.087,side<0?16.97:19.88,side<0?blue:acid);
   for(const z of side<0?[-23.35,-16.41]:[11.9])
     signpost(wx-side*.178,-2.39,z,3.27,side<0?'浮力   /   03':'黑室   /   03',side<0?'WEST LINK':'EAST LINK',-side*half,side<0?'#88cfff':'#adf682');
 }
 box(0,6.08,0,24.55,.41,32.48,gunmetal);
 for(const j of sides){
   box(0,2.86,j*15.86,23.94,6.06,.143,steelPanel);
   box(0,1.61,j*16.08,23.61,3.2,.41,0x949ea2);
   box(0,2.71,j*16.43,15.74,4.63,.67,steel);
   box(0,2.87,j*16.86,14.32,3.72,.24,0xbcc4c6);
   for(let i=-22;i<=22;i++)box(i*.312,2.87,j*17.018,.086,3.73,.116,0x899699);
   for(const f of sides){
     box(f*7.6,2.8,j*16.966,.72,4.55,.66,lemon);
     box(f*7.938,2.8,j*16.91,.094,4.01,.663,shadow);
     for(let k=0;k<4;k++)box(f*(8.58+k),2.98,j*16.33,.061,5.91,.298,steel);
   }
   box(0,.439,j*17.18,15.8,.125,.17,lemon);
   box(0,-.248,j*16.03,24.8,.49,1.062,gunmetal);
   const a=j<0?pi:0;
   signpost(0,2.82,j*17.201,6.2,'核心中庭    /    01','ORBITAL    •    CENTRAL   COURT',a,'#ffd16d');
   for(let i=-3;i<=3;i++)box(i*2.83,-.502,j*16.34,1.82,.044,.11,white);
 }
 // Underpass. A sunlit gap either side of a three-ring scale model.
 for(let i=-5;i<=5;i++){
   const z=i*2.84;
   box(0,-.338,z,24,.16,.22,gunmetal);
   for(const j of sides){
     box(j*7.8,-.456,z,3.47,.083,.084,white);
     if(i%2===0)patch(j*7.76,B,z,7,4.64,pool);
     if(j<0&&z< -9.25||j>0&&z> -5.4)continue;
     box(j*11.79,-3.35,z,.25,3.94,.12,gunmetal);
     box(j*11.807,-4.32,z,.24,.171,2.845,lemon);
     box(j*11.84,-5.246,z,.26,.29,2.84,shadow);
   }
 }
 for(const j of sides){
   box(j*5.434,B+.014,0,.109,.023,31.88,orange);
   for(let i=0;i<11;i++)box(j*5.7,B+.014,i*2.87-14.35,.069,.024,1.16,porcelain);
   box(j*10.84,-.632,0,.49,.68,31.92,steel);
   for(let k=0;k<3;k++)rod([j*(9.98-k*.369),-.62,-15.94],[j*(9.98-k*.369),-.62,15.94],.153,k===1?orange:alloy);
   for(const f of sides)signpost(j<0?-11.6:19.7,-2.78,j<0?f*2.67:.69+f*2.48,3.73,f<0?'北广场    /    01':'南广场    /    02',
     f<0?'BUOYANCY    /    BLUE LAB':'CENTRIFUGE    /    DARK LAB',-j*half);
 }
 box(0,B+.47,-.83,5.7,.94,5.7,steel);box(0,B+1.044,-.83,5.78,.218,5.78,alloy);
 box(0,B+1.16,-.83,5.51,.11,5.51,shadow);patch(0,B,-.83,10,10);
 for(const j of sides)for(const f of sides){
   box(f*2.132,B+.74,-.83+j*2.882,.84,.109,.064,amber);
   box(j*2.881,B+.74,-.83+f*2.132,.064,.109,.84,amber);
 }
 cyl(0,-3.947,-.83,1.46,.521,gunmetal,32);
 cyl(0,-3.692,-.83,1.4,.06,amber,32);
 cyl(0,-3.32,-.83,.29,.7,alloy);
 mesh(new T.IcosahedronGeometry(.7,1),0xffb228,0,-2.294,-.83);
 for(let i=0;i<3;i++){
   mesh(new T.TorusGeometry(.901+i*.257,.064,6,48),i===1?porcelain:alloy,0,-2.309,-.83,i*1.11,.58,i*.47-.35);
   mesh(new T.SphereGeometry(.13,8,6),white,Math.cos(i*1.11)*(.901+i*.257),-2.309,-.83-Math.sin(i*1.11)*(.901+i*.257));
 }
 layer('avenue');
 const rise=-5-C,a=Math.atan2(rise,12),w=Math.hypot(12,rise);
 box(18+.102*Math.sin(a),C+rise/2-.102*Math.cos(a),26,w,.204,10,deck.pave,0,a);
 for(const z of [22.77,28.29]){
   box(18,C+rise/2+.012,z,w,.021,.106,porcelain,0,a);
   box(-6,C+.012,z,36,.021,.106,porcelain);
   box(25.5,-4.988,z,3,.021,.106,porcelain);
 }
 for(let i=0;i<7;i++){
   const x=i*1.5+13;
   box(x,C+rise*(x-12)/12+.012,25.55,.776,.025,.123,porcelain,0,a);
 }
 // Raked garden beds either side of the south approach.
 for(const j of sides){
   const x=j*9.88,t=Math.atan2(B-C,4.5),d=Math.hypot(4.5,B-C);
   for(let i=0;i<9;i++){
     const z=16.75+i*.5,h=(B-C)*(21.001-z+.25)/4.5+.2;
     box(x,C+h*.5,z,3.454,h,.506,steel);
   }
   for(const v of sides)box(x+v*1.71,(B+C)/2+.34,18.75,.11,.28,d,trim,0,0,t);
   G.palm(x,B+.016,17.46,j<0?6.19:5.67);
   box(x,(B+C)/2+.264,18.75,3.5,.27,d,trim,0,0,t);
   box(x,(B+C)/2+.42,18.75,3.16,.07,d-.28,0x718123,0,0,t);
   for(let i=0;i<4;i++){
     const z=17.13+i*1.04,y=B+.453-(z-16.5)*(B-C)/4.5;
     G.bush(x+j*(i%2?-.53:.54),y,z-.065,1.04+(i%2)*.16);
     G.bush(x+j*(i%2?.73:-.72),y,z,.655,i%3===0);
   }
   // Set back the crown behind the planted slope.
   const u=j<0?-18.02:23.51,m=j<0?navy:jade,span=j<0?11.86:6.9;
   // Keep the outer silhouette, leaving the east foyer and its stairwell clear.
   if(j<0){
     box(u,4.143,15.62,span,6.552,10.66,steelPanel);
     box(u,.224,20.865,span,14.39,.17,steelPanel);
     box(-13.544,.224,15.62,2.91,14.39,10.66,steelPanel);
   }else{
     // The end return stops just south of the eastern bridge at z=14.
     box(u,.224,17.57,span,14.39,6.76,steelPanel);
     box(20.08,2.13,14.09,.27,4.31,.315,gunmetal);
     box(16,-3.145,18.51,8.06,.211,5.092,gunmetal);
     box(16,-2.999,18.51,7.62,.126,4.64,0x496529);
     for(let i=0;i<6;i++){
       const v=12.88+i*1.273;
       G.bush(v,-2.96,17.17+i%2*.39,1.14);G.bush(v,-2.96,19.78-i%2*.49,.88);
       box(v,-4.47,21.154,1.13,1.72,.114,steel);
       box(v,-3.532,21.167,.854,.07,.161,white);
     }
     for(const a of [12.44,19.53])box(a,-3.011,18.48,.11,.156,4.85,trim);
     box(16,-3.054,21.125,8.06,.1,.138,lemon);
   }
   crown(u,7.25,15.99,span+.22,10.44,3.74,steel);
   const x0=u-j*(span*.5-1.373);
   box(x0,.64,21.131,2.38,9.58,.147,gunmetal);
   box(x0,.6,21.229,1.956,9.41,.092,porcelain);
   sign(x0,.6,21.286,1.59,9.38,flags[(j+1)/2]);
   const col=u+j*1.5,size=span-3.24;
   box(col,.34,21.093,size,10.02,.128,j<0?0xb6c2c8:shadow);
   for(let i=0;i<8;i++){
     const w=size/8,a=col+(i-3.5)*w;
     box(a,.46,21.169,j<0?.05:.14,9.93,.123,j<0?alloy:porcelain);
     if(j>0)box(a+w*.37,.63,21.178,.285,9.68,.098,glass);
   }
   for(const f of sides){
     const t=col+f*(size/2-.55);
     beam([t,-4.31,21.208],[t-f*1.12,5.26,21.208],.212,steel,.106);
   }
   box(u,-3.36,21.214,span,.207,.202,m);
   box(u,-3.071,21.21,span,.163,.212,alloy);
   box(u,-2.905,21.614,span,.254,1.84,gunmetal);
   for(let i=-2;i<=2;i++)box(u+span*.18*i,-3.056,21.898,1.21,.057,.105,white);
   signpost(u,7.21,21.38,5.64,j<0?'H3   /   离心':'H4   /   黑室',
     j<0?'CENTRIFUGE      LAB':'DARK      LAB',0,j<0?'#8ad1ff':'#aff792');
   // The flags turn the corner into the sight line from the foot of the stairs.
   const edge=j<0?0:8.19;
   box(edge+j*12.31,.4,18.24,.497,10.37,5.3,gunmetal);
   box(edge+j*11.853,.45,18.59,.143,9.41,3.78,0x697681);
   sign(edge+j*11.767,.37,19.04,1.99,9.2,flags[(j+1)/2],-j*half);
   for(let i=0;i<3;i++)box(edge+j*11.765,.414,16.86+i*.353,.184,9.48,.128,trim);
   box(edge+j*11.91,-4.37,18.42,.39,.314,4.74,m);
   box(edge+j*11.91,5.23,18.42,.421,.369,4.95,gunmetal);
 }
 // Large open gates replace both former dead ends.
 for(const j of sides){
   const {n,s}=plan.spinGate;
   const u=j<0?-24:27,y=j<0?C:-5,z=j<0?(n+s)/2:24.4,w=j<0?s-n:6.8;
   for(const f of sides){
     box(u,y+1.73,z+f*(w/2+.081),.41,3.46,.202,gunmetal);
     box(u-j*.224,y+1.7,z+f*(w/2+.081),.067,2.9,.058,j<0?blue:acid);
   }
   box(u,y+3.36,z,.62,.302,w+.34,gunmetal);
   signpost(u-j*.338,y+3.931,z,3.58,j<0?'离心实验厅':'黑室南门',
      j<0?'H3     /     01':'H4     /     01',-j*half,j<0?'#97d8ff':'#afff9a');
   box(u,y+3.181,z,.361,.041,w-.212,white);
   layer(j<0?'spinEdge':'apronEdge');patch(u,y,z,5.9,7.9);layer('avenue');
 }
 for(let x=-22;x<28;x+=6){
   if(plan.coast&&(x===-16||x===-4))continue;
   const y=C+Math.min(1,Math.max(0,(x-12)/12))*rise;
   box(x,y+2.84,31,.143,1,.14,steel);
   box(x,y+3.4,31,.822,.23,.42,shadow);
   box(x,y+3.41,30.781,.68,.153,.026,white);
 }
}


;
'use strict';
// The windbreak is a loose fan of fabric triangles. Use the mast
// locations for the fabric, suspension stays and shadows alike.
function westSails(plan){
 const posts=plan.art.filter(b=>b.part==='sand'&&b.style==='rig').map(b=>[b.x,b.h,b.z]);
 const pieces=[[5,6,0],[5,7,2],[7,8,2],[8,3,2],[8,9,3],[3,10,4],
   [0,2,1],[1,2,3],[3,4,1],[4,11,1],[6,12,0]];
 return pieces.map(indices=>{
   const anchors=indices.map(i=>posts[i]);
   const points=anchors.map((p,i)=>p.map((a,j)=>.895*a+.0525*(anchors[(i+1)%3][j]+anchors[(i+2)%3][j])));
   return {points,anchors};
 });
}

// One ground atlas for the north bank. Fine sand, seams, tyre marks and
// soft contact shadows share the same UVs across adjoining surfaces.
function districtGround(K,plan){
 const {T,mobile,stamp}=K;
 let seed=746;
 const rand=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
 const texture=stamp((c,W,H)=>{
   const xscale=W/207,zscale=H/86;
   c.scale(xscale,zscale);c.translate(125,132);
   const fill=(x,z,w,d,color)=>{c.fillStyle=color;c.fillRect(x,z,w,d)};
   function oval(x,z,w,d,color,a=0){
     c.fillStyle=color;c.beginPath();c.ellipse(x,z,w,d,a,0,Math.PI*2);c.fill();
   }
   // The two roads meet under the cable. Their curbs, paint and shadows
   // are continuous even where a building cut divides the floor into strips.
   fill(-125,-132,207,86,'#8a9296');
   function field(l,n,r,s,color,size){
     c.save();c.beginPath();c.rect(l,n,r-l,s-n);c.clip();
     fill(l,n,r-l,s-n,color);
     for(let u=l;u<r;u+=size)for(let v=n;v<s;v+=size){
       fill(u,v,size,size,'rgba('+(rand()<.5?'255,247,211':'22,28,35')+','+(.016+rand()*.058)+')');
       fill(u,v,.056,size,'#182f444f');fill(u,v,size,.055,'#23313955');
     }
     c.restore();
   }
   field(-125,-97,-83,-62,'#aca99d',1.82);
   field(-103,-62,-90,-46,'#aca99d',1.82);
   field(-125,-106,-83,-97,'#616d72',4.2);
   for(let x=-124.3;x<-84;x+=3.51)fill(x,-101.56,1.84,.116,'#ece1b7');
   for(const x of [-116.96,-113.98,-110.89,-100.96,-97.76,-94.56])fill(x,-99.98,.077,4.91,'#e9dfb8');
   for(let i=0;i<5;i++)fill(-89.24,-101.1+i*.54,4.89,.33,'#dfdbc0');
   // The east lane aligns with the open southern cut at the checkpoint.
   fill(-89.32,-98.76,5.04,36.76,'#767d7e');
   for(const x of [-89.25,-84.46])fill(x,-98.65,.11,36.63,'#f5d47e');
   for(let z=-97.65;z< -64;z+=3.78)fill(-86.862,z,.123,1.76,'#ede6ca');
   field(-83,-129,82,-74,'#899297',3);
   field(-24,-132,24,-102,'#869194',1.16);
   field(-10.18,-132,10.18,-116,'#41515e',1.42);
   field(58,-117,73.91,-108.43,'#49545e',1.35);
   fill(-122,-92,12,26,'#988575');
   for(let z=-92;z<-66;z+=.35)fill(-122,z,12,.053,'#53382769');
   for(const x of [-113,-110])fill(x,-92,.1,26,'#433e35');
   for(const [n,len] of [[-90,8],[-76,10],[-60,10]]){
     fill(-101,n,8,len,'#a19480');
     for(let x=-101;x< -93;x+=.38)fill(x,n,.046,len,'#59493459');
   }
   // West and east sand fields curve away from the parking lane. Draw
   // their footprints before the traffic markings and tyre tracks.
   for(const [l,r,n,s] of [[-83,-24,-129,-91],[24,53,-132,-97]]){
     const width=r-l;
     const sand=c.createLinearGradient(l,-122,r,-98);
     for(const [pos,col] of [[0,'#cda169'],[.24,'#e8c38b'],[.58,'#f4daa1'],[1,'#d6ab70']])sand.addColorStop(pos,col);
     fill(l,n,width,s-n,sand);
     c.save();c.beginPath();c.rect(l,n,width,s-n);c.clip();
     for(let j=0;j<360;j++){
       const u=l+rand()*width,v=n+(s-n)*rand(),w=.6+rand()*4.7;
       oval(u,v,w,w*.3,rand()<.55?'#ffe1a91a':'#8a592712',-.4);
       oval(u,v,w,.038,'#ffdc9b27',-.4);
     }
     for(let i=0;i<600;i++){
       const x=l+rand()*width,z=n+rand()*(s-n);
       for(let k=0;k<3;k++)oval(x+.17*k,z+.124*k,.18+rand()*.62,.015,rand()<.5?'#ffd6994f':'#94693f25',-.34);
     }
     // The road softens into a low shoulder, then a sandy track.
     const fade=c.createLinearGradient(l,s-7,l,s);
     fade.addColorStop(0,'#85868300');fade.addColorStop(.48,'#87827a54');fade.addColorStop(1,'#848b8fff');
     fill(l,s-7,width,7,fade);
     for(const z of [-113,-101]){
       c.save();c.translate(l,z);c.rotate(z===-107?.092:-.24);
       for(const v of [-.88,.88]){
         fill(-1,v,width+2,.36,'#80583240');
         for(let u=-1;u<width+2;u+=.18)fill(u,v,.087,.32,'#72442336');
       }
       c.restore();
     }
     for(let i=0;i<1450;i++)oval(l+rand()*width,n+rand()*(s-n),.03+rand()**3*.12,.032+rand()*.048,
       rand()<.6?'#4c36244d':'#ffedc36b',-.44);
     c.restore();
     for(const x of [l,r])for(let k=0;k<120;k++){
       const z=n+rand()*(s-n);
       oval(x,z,.04+rand()*.92,.03+rand()*.32,'#c9a4746a',-.48);
     }
   }
   fill(-83,-98.7,165,9.87,'#5c6469');
   for(const [l,r] of [[-83,-70.55],[-65.4,-48.4],[-42.1,-22.2],[-20.55,23.28],[25.71,56.52],[72.24,82]]){
     for(const z of [-98.56,-89.33]){
       fill(l,z,r-l,.32,'#c6c1ae');fill(l,z+.33,r-l,.12,'#2d383fab');
     }
     for(let x=l+.22;x<r-1.5;x+=3.32)fill(x,-93.85,1.54,.14,'#d8d7b8');
   }
   for(const x of [-4.62,4.62,54.66]){
     fill(x,-102,.122,20,'#e1dcbb');fill(x+.2,-102,.083,20,'#303e48');
   }
   for(let z=-102;z<-82;z+=2)fill(-.075,z,.15,.94,'#e6c46e');
   for(const x of [-2,1.45,37.3,49.85])for(let j=0;j<6;j++)fill(x+j*.62,-89,.33,1.44,'#dddcca');
   // Staff 01 has an open east approach, with the bend leading to the stairs.
   fill(-60.91,-74.59,19.43,.12,'#f7d06e');
   fill(-41.55,-82,.12,7.52,'#f7d06e');
   for(let u=-60.5;u< -42;u+=1.66)fill(u,-74.99,.85,.085,'#f2e7cc');
   for(let i=0;i<6;i++)fill(-48.55+i*.68,-82.87,.38,1.64,'#dfdfcf');
   for(const u of [-60.06,-53.16,-46.26]){
     c.beginPath();c.moveTo(u,-77.12);c.lineTo(u-.54,-76.51);c.lineTo(u,-75.9);
     c.lineWidth=.146;c.strokeStyle='#f7d06e';c.stroke();
   }
   // The pale parking bays break into cracked, windblown tarmac
   // approaching the short drop from the upper eastern doorway.
   field(41.9,-114.4,53.04,-98.69,'#70787c',4);
   for(let j=0;j<9;j++){
     const x=41.67+rand()*4.7,z=-113.62+j*1.83;
     oval(x,z,.39+rand()*1.93,.44+rand()*.81,'#e1bf87bd',-.56);
   }
   for(const x of [43.26,46.09,47.76,50.44,52.84])fill(x,-110.27,.081,5.83,'#e2dbb8');
   fill(43.26,-110.27,9.64,.092,'#e2dbb8');
   for(let i=0;i<26;i++){
     const x=43.24+rand()*5.57,z=-101.76+rand()*3.45,dx=.6+rand()*1.09,dz=.26+rand()*1.12;
     c.save();c.translate(x,z);c.rotate(rand()*3);
     c.fillStyle=i%2?'#373f43':'#42484c';
     c.beginPath();c.moveTo(0,0);c.lineTo(dx,dz*.24);c.lineTo(dx*.73,dz);c.lineTo(-dx*.32,dz*.56);c.fill();
     c.strokeStyle='#30383d';c.lineWidth=.093;c.closePath();c.stroke();
     c.restore();
   }
   // Repaint interiors and paths that cut across the asphalt.
   field(31.55,-94.04,45.06,-83.56,'#48555e',1.45);
   field(45.12,-91.79,55.7,-82,'#aeaca0',1.42);
   field(-70.55,-94.33,-65.42,-87.75,'#414d57',1.1);
   for(let x=76.45;x<80.5;x+=.37)for(const z of [-113.9,-107.51,-92.26]){
     oval(x,z,.54,1.41,rand()>.5?'#628148b0':'#617842c0',.02);
   }
   // Project a single sun direction onto the paving outside the rooms.
   const shadows=document.createElement('canvas');
   shadows.width=W;shadows.height=H;
   const g=shadows.getContext('2d',{willReadFrequently:true});
   g.scale(xscale,zscale);g.translate(125,132);g.fillStyle='#102034';
   function cast(x,z,w,d,h){
     const dx=h*.54,dz=-h*.4;
     g.beginPath();g.moveTo(x,z);g.lineTo(x+dx,z+dz);g.lineTo(x+w+dx,z+dz);
     g.lineTo(x+w+dx,z+d+dz);g.lineTo(x+w,z+d);g.lineTo(x,z+d);g.fill();
   }
   for(const b of plan.art){
     if(b.x>=82||b.z> -74&&b.part!=='dorm'||b.base< -8.11||b.kind==='deck'||b.part==='dorm'&&b.x< -110&&b.z< -66&&b.z> -92)continue;
     if(!['span','westLink','eastLink','sand','staff','hub','dorm'].includes(b.part))continue;
     if(b.part==='hub'&&b.z< -102||b.part==='staff'&&b.x>31.5&&b.x<45.1&&b.z<=-83.65&&b.z>=-94)continue;
     cast(b.x-b.w/2,b.z-b.d/2,b.w,b.d,Math.max(0,b.h+8));
   }
   cast(-122,-92,15.84,26,7.46);
   for(const [n,len] of [[-90,8],[-76,10],[-60,10]])cast(-101,n,8,len,7.46);
   cast(31.35,-94.42,13.95,11.1,4.45);cast(57.65,-117,16.32,9,5.4);
   cast(-24,-132,48,30,7.5);cast(-8.65,-102,17.3,3.25,3.6);
   cast(-2.75,-89.75,5.5,7.75,3.6);
   for(const x of [-11,2.75])cast(x,-87,8.25,3.2,2.33);
   for(const {points} of westSails(plan)){
     g.beginPath();
     for(const [i,[x,y,z]] of points.entries()){
       const dx=(y+8)*.54,dz=-(y+8)*.4;
       if(!i)g.moveTo(x+dx,z+dz);else g.lineTo(x+dx,z+dz);
     }
     g.closePath();g.fill();
   }
   for(const b of plan.art)if((b.part==='sand'||b.part==='dorm'||b.part==='staff')&&(b.style==='palmStem'||b.style==='rim')){
     g.save();g.translate(b.x+2.7,b.z-1.9);
     for(let j=0;j<12;j++){
       g.rotate(.52);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(.84,-.48,1.91+rand(),.05);
       g.quadraticCurveTo(.73,.39,0,0);g.fill();
     }
     g.restore();
   }
   c.save();c.resetTransform();c.globalAlpha=.26;c.drawImage(shadows,0,0);c.restore();
   // Deterministic surface grain, independent of the match seed.
   surfaceGrain(c,W,H,16,seed);
 },mobile?1536:2048,mobile?512:768,true);
 return K.mat(0xffffff,{map:texture.map});
}

// The freight apron, hall bays and service roads share metre coordinates.
// Keep the compound markings and baked short shadows in a single texture.
function worksPavement(K,plan){
 const {T,stamp,mobile}=K;
 const pavementParts=new Set(['works','printing','eastBridge','assembly','tanks']);
 const offset=plan.tanks.oz-plan.factory.oz,south=9+offset;
 let seed=3723;
 const rnd=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
 const paint=stamp((c,W,H)=>{
   const ink='#344854',light='#e2dfc9',gold='#ecb43a',edge='#35404b';
   const rect=(x,z,w,d,k)=>{c.fillStyle=k;c.fillRect(x,z,w,d)};
   function path(x,z,p,w,k,dashes=[]){
     c.beginPath();c.moveTo(x,z);
     for(const [a,b] of p)c.lineTo(a,b);
     c.setLineDash(dashes);c.strokeStyle=k;c.lineWidth=w;c.stroke();c.setLineDash([]);
   }
   const line=(x,z,u,v,w,k,dashes)=>path(x,z,[[u,v]],w,k,dashes);
   function ring(x,z,r,w,k){
     c.strokeStyle=k;c.lineWidth=w;c.beginPath();c.arc(x,z,r,0,Math.PI*2);c.stroke();
   }
   function stampID(x,z,s,w,a=0,k=light){
     c.save();c.translate(x,z);c.rotate(a);c.scale(.01,.01);
     c.font='900 150px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';
     c.fillStyle=k;c.fillText(s,0,0,w*100);c.restore();
   }
   function chevron(x,z,a,k=gold){
     c.save();c.translate(x,z);c.rotate(a);
     for(const t of [0,.51])path(-.71,t+.38,[[0,t],[.71,t+.38]],.215,k);
     c.restore();
   }
   function bay(x,z,w,d,field,k=gold){
     rect(x,z,w,d,field);
     c.strokeStyle=k;c.lineWidth=.081;c.strokeRect(x,z,w,d);
     for(const a of [x,x+w])for(const b of [z,z+d]){
       path(a+(a===x?.71:-.71),b,[[a,b],[a,b+(b===z?.71:-.71)]],.187,k);
     }
   }
   const width=81,depth=south+161;
   c.scale(W/width,H/depth);c.translate(-45,161);
   rect(45,-161,width,depth,'#81898e');
   // The track spur ends in a sheltered shunting yard. Continuous lines
   // wrap around the print bay to a second truck bay on the eastern side.
   rect(56,-161,25,33,'#737d80');
   rect(57.44,-152.38,11.23,10.39,'#596773');
   rect(58,-151.48,9.5,8.63,'#636e75');
   bay(57.83,-152.11,3.02,9.58,'#4c5e6a');bay(63.8,-151.25,3.41,7.83,'#56646d');
   bay(68.07,-159.42,2.96,5.11,'#546670');
   for(let i=0;i<6;i++)line(58.46+i*1.41,-141.54,59.02+i*1.41,-140.63,.143,gold);
   const sideLane=[[112.55,-140.36],[115.73,-137.18],[115.73,-51.91],[119.53,-48.11],[119.53,-37.72]];
   path(77,-140.36,sideLane,6.14,'#54646c');
   path(77,-140.36,sideLane,.115,light,[1.25,1.05]);
   for(const dir of [-1,1]){
     line(78,-140.36+dir*2.8,111.7,-140.36+dir*2.8,.125,gold);
     line(115.73+dir*2.82,-136.33,115.73+dir*2.82,-52.37,.125,light);
   }
   for(let i=0;i<4;i++)bay(82.84+i*7.88,-148.11,7.46,4.32,'#6a747c');
   for(let i=0;i<3;i++)bay(95.94+i*5.94,-138.8,5.36,7.1,'#6e7a82');
   for(const z of [-126.11,-101.68,-78.55,-53.11])chevron(114.34,z,Math.PI,light);
   for(const x of [88.8,103.44])chevron(x,-140.36,Math.PI/2,gold);
   stampID(104,-127.37,'N',2.72);
   stampID(123.73,-43.27,'03',2.63,-Math.PI/2);
   bay(115.03,-48.8,9.43,3.46,'#465c69');bay(114.83,-41.84,3.46,6.01,'#50626a');
   for(let i=0;i<9;i++)line(118.94+i*.71,-35.85,119.29+i*.71,-35.44,.153,gold);
   // West lift shed and the two pass-through hatches into the old hall.
   rect(55,-80,10.5,24.5,'#52636f');rect(55.67,-79.4,9.21,23.28,'#76838b');
   for(const x of [58.23,61.74])line(x,-80.07,x,-55.41,.15,gold);
   for(const z of [-74,-60]){
     rect(60,z-1.76,9.33,3.52,'#697586');
     for(const f of [-1,1])line(60,z+f*1.77,69.24,z+f*1.77,.13,light,[.77,.29]);
     chevron(63.18,z,Math.PI/2,gold);
   }
   for(const z of [-77.96,-57.74])chevron(59.98,z,Math.PI,light);
   bay(62.4,-72.91,2.85,7.39,'#425868');
   rect(57.29,-70.06,5.71,1.27,'#2336404a');
   // A dog-leg transfer court uses the same drawing as the new gates.
   // Road borders and centres continue up to the two outer thresholds.
   for(const [entry,exit,x,width] of [[-108.5,-97.5,50,5.32],[-97.76,-86.76,49,3.55]]){
     const road=[[x-1,entry],[x,entry+1],[x,exit-1],[x+1,exit],[56,exit]];
     path(45,entry,road,width,'#54656d');
     path(45,entry,road,.143,gold,[.69,.37]);
     for(const side of [-1,1]){
       const k=(width/2-.16)*side;
       line(45,entry+k,x-1,entry+k,.111,light);
       line(x+k,entry+2.7,x+k,exit-2.7,.111,light);
       line(x+1,exit+k,56,exit+k,.111,light);
     }
     chevron(x,(entry+exit)/2,Math.PI,light);
     chevron(53.42,exit,Math.PI/2,light);
   }
   bay(45.48,-127,3.18,8.22,'#4c5c64');
   bay(53,-118,2.75,5.8,'#4c5c64');
   for(const u of [46.16,54.5])for(let i=0;i<5;i++)
     rect(u,(u<50?-110.42:-99.42)+i*.916,.62,.36,light);
   stampID(50.37,-115.22,'02',2.21);
   rect(64,-115,14.8,33,'#8a9092');
   rect(56,-100.6,23,6.2,'#53656d');
   rect(60.93,-89.84,8.63,7.84,'#759540');
   rect(56,-88.64,4.93,3.76,'#48545d');
   rect(60.93,-87.99,8.63,2.49,'#aeb3b2');
   for(const z of [-87.99,-85.5])line(60.93,z,69.56,z,.115,light);
   for(const z of [-89.36,-84.72])for(let i=0;i<250;i++)
     rect(61+rnd()*8.28,z+rnd()*.94-.37,.032+rnd()*.16,.029+rnd()*.14,i%2?'#37531f76':'#dde78d79');
   // Sand drifting in from the north wall stops at the loading apron.
   for(let i=0;i<140;i++){
     const x=78.9+33.4*rnd(),z=-149+Math.max(0,Math.abs(x-90)-2)*.24+rnd()*4.4;
     c.fillStyle=i%2?'#d9bc8f87':'#c0a97c64';
     c.beginPath();c.ellipse(x,z,2.19+rnd()*2.7,.74+rnd()*1.8,-.26,0,Math.PI*2);c.fill();
   }
   for(const f of [-1,1]){
     line(56,-97.5+f*2.55,71.55,-97.5+f*2.55,.134,light);
     line(78,-106.6+f*1.16,78,-114.7,.072,light,[1.12,.28]);
   }
   for(let i=0;i<5;i++)rect(67.02,-99.61+i*.89,.56,.39,light);
   rect(78,-111,33,26.7,'#aeb3b2');
   rect(64,-80,48,26,'#859096');
   rect(70,-46,42,offset,'#889398');
   for(const x of [74.9,82.99,103.71]){
     const width=x<76?9.8:6.79;
     rect(x-width/2,-46,width,offset,x<76?'#4a5962':'#59656c');
     for(const dir of [-1,1])line(x+dir*(width/2-.34),-46,x+dir*(width/2-.34),-46+offset,.106,light);
     line(x,-46,x,-46+offset,.113,gold,[1.88,1.31]);
     chevron(x+1.37,-40.9,Math.PI,light);
   }
   bay(88.53,-44.37,4.47,3.1,'#667680');
   bay(108.66,-45.81,3.15,5.63,'#536470');
   for(let i=0;i<8;i++)rect(85.89+i*.559,-37.93,.285,1.41,light);
   c.save();c.translate(0,offset);
   rect(70,-46,42,55,'#828b8e');
   rect(78,-39,23.6,42.2,'#b3b5b0');
   for(let i=0;i<2;i++){
     const x=i?103.71:82.99;
     const pts=[[x,-34],[x,-13],[x,9]];
     path(x,-46,pts,6.79,'#59656c');
     for(const a of [-3.16,3.16])path(x+a,-46,pts.map(([u,v])=>[u+a,v]),.104,light);
     path(x,-46,pts,.106,'#d9c590',[1.88,1.31]);
     for(const z of [-27,-10])chevron(x,z,i?Math.PI:0,light);
   }
   for(const z of [-41.8,5.84]){
     rect(73,z-2.55,33,5.1,'#59656c');
     for(const f of [-1,1])line(78.4,z+2.33*f,100.61,z+2.33*f,.09,light);
   }
   for(const [x,z] of [[92.6,-31.5],[91,-18.4],[89,-5.3]]){
     ring(x,z,4.68,.76,'#4f6269');ring(x,z,5.12,.119,gold);
     for(const f of [-1,1])line(x-3.03,z+5.53*f,x+3.03,z+5.53*f,.19,light,[.47,.32]);
   }
   rect(70,-46,9.8,3.05,'#4a5962');
   for(const f of [-1,1]){
     line(74.9+f*4.47,-46,74.9+f*4.47,-43,.105,light);
     line(74.9+f*.125,-46,74.9+f*.125,-43,.073,gold);
   }
   chevron(77.1,-44.7,Math.PI,light);
   bay(104.43,-36.9,7.49,7.9,'#596974');bay(105.44,-15.7,3.54,6.72,'#414c54');
   bay(80.61,-3.54,2.98,8.04,ink);bay(97.79,-42.7,2.99,8.02,ink);
   for(const z of [-24.97,-11.84])line(78,z,101.5,z,.12,'#f4edd6',[.38,.33]);
   stampID(92,-41.86,'03',4.1);
   c.restore();
   // Linework inside the three halls, white traffic arrows and safety bays.
   for(const [x,z,w,d] of [[79,-110,30.5,25],[65.5,-80,18.5,26],[84,-80,25.5,26]]){
     rect(x,z,w,d,'#89959d');rect(x+.64,z+.7,w-1.28,d-1.4,'#687682');
     for(const a of [-1,1])line(x+1.15,z+d/2+a*(d/2-1.3),x+w-1.15,z+d/2+a*(d/2-1.3),.067,light,[.75,.31]);
   }
   for(const [z,d] of [[-110,25],[-80,26]]){
     rect(98.3,z,11.2,d,'#9aa2a6');
     for(const a of [-1,1]){
       line(104+a*1.23,z,104+a*1.23,z+d,.076,edge);
       line(90+a*.95,z,90+a*.95,z+d,.111,light,[1.32,.4]);
     }
     for(const j of [0,1])chevron(90,z+(j?d-3.89:2.64),j?Math.PI:0,light);
   }
   bay(81,-106.97,6.71,5.06,'#495b67');bay(81.21,-93.22,6.6,4.7,'#485b63');
   bay(95.7,-119.16,8.1,9,'#707b82');
   // Continuous yellow guide line through both hulls and the open-air gap.
   rect(88.72,-106.2,2.56,50.5,'#d6a234');
   rect(89.04,-106.2,1.92,50.5,'#977029');
   for(let j=0;j<102;j++)rect(89.13,-106.17+j*.493,1.74,.418,j%2?'#eab03d':'#dba132');
   for(const f of [-1,1]){
     line(90+f*1.43,-106.2,90+f*1.43,-55.7,.17,light);
     line(90+f*1.63,-106.2,90+f*1.63,-55.7,.1,edge);
     line(90+f*1.87,-106.2,90+f*1.87,-55.7,.115,gold,[.72,.24]);
   }
   for(const z of [-102,-95,-85,-80,-75,-59])chevron(90,z,Math.PI,ink);
   bay(66.8,-78.5,4.04,21.1,'#4a5b66');bay(77.8,-78.5,4.67,21.1,'#4a5b66');
   bay(61.78,-110.27,4.6,8.81,'#59656d');
   bay(59.81,-94.19,4.15,4.83,'#67757c');
   rect(64,-53.58,48,4.02,'#66737b');
   for(const z of [-49.77,-53.38])line(64,z,111,z,.096,light,[2.94,.42]);
   // A dual-rail bed set flush into the concrete. No raised collision lips.
   rect(71.73,-160.53,4.54,112.6,'#414f5a');rect(72.05,-160.53,3.9,112.5,'#79848a');
   for(const x of [71.5,76.5])line(x,-160.53,x,-47.7,.14,gold);
   for(const z of [-100,-87,-82,-52,-110])for(let i=0;i<10;i++)rect(71.88+i*.442,z,.204,.84,'#eeeacf9c');
   for(const v of [-107,-90,-73,-60,-55])chevron(74,v,Math.PI,light);
   for(const z of [-98.84,-96.15,-88,-85.4])line(56,z,70.53,z,.119,gold,[1.1,.27]);
   for(const x of [58.92,65.66])chevron(x,-97.5,Math.PI/2,light);
   for(const x of [70,80,89,108])chevron(x,-51.41,-Math.PI/2,light);
   stampID(68.51,-113.35,'01',3.18,Math.PI/2);stampID(86.3,-81.93,'02',3.21);
   stampID(62,-97.51,'E',1.41,Math.PI/2);
   stampID(61,-87,'02',1.89,-Math.PI/2);
   for(let x=45;x<=126;x+=3.5)line(x,-161,x,south,.052,'#17202a42');
   for(let z=-159.5;z<=south;z+=3.5)line(45,z,126,z,.052,'#17202a42');
   for(let i=0;i<2332;i++)rect(45+rnd()*width,rnd()*depth-161,.036+rnd()*.22,.052+rnd()*.31,i%2?'#2b313d17':'#e9e7d612');
   // Draw fake contact shading only on the lower slab. Overhead bridges
   // get wider, softer shadows without a second mobile shadow pass.
   for(const b of plan.art){
     if(!pavementParts.has(b.part)||b.base> -7.88||b.kind==='deck'||b.kind==='beam'||b.factoryGrade||b.factoryHull)continue;
     const t=Math.max(0,b.h+8),dx=Math.min(3,t*.43),dz=Math.min(2.45,t*.29),
       z=b.z+(b.part==='tanks'?offset:0),l=b.x-b.w/2,r=b.x+b.w/2,n=z-b.d/2,s=z+b.d/2;
     if(b.detail==='reservoir'){
       c.fillStyle='#15243169';c.beginPath();c.arc(b.x+2.11,z-1.45,4.53,0,Math.PI*2);c.fill();
       ring(b.x,z,4.52,.211,'#17243454');
     }else{
       c.fillStyle=b.kind==='wall'?'#15233732':'#12213658';c.beginPath();
       c.moveTo(l,s);c.lineTo(l,n);c.lineTo(l+dx,n-dz);c.lineTo(r+dx,n-dz);
       c.lineTo(r+dx,s-dz);c.lineTo(r,s);c.fill();
       rect(l-.083,n-.083,b.w+.166,b.d+.166,'#09162360');
     }
   }
   for(const b of plan.art)if(pavementParts.has(b.part)&&(b.style==='tankWalk'||b.style==='gallery'&&b.kind==='deck')){
     const z=b.z-b.d/2+(b.part==='tanks'?offset:0);
     rect(b.x-b.w/2+1.91,z-1.3,b.w,b.d,'#132c4141');
     rect(b.x-b.w/2,z,b.w,b.d,'#132c4119');
   }
   for(const [x,z,w,d] of [[79,-110,30.5,25],[65.5,-80,44,26]]){
     for(let i=0;i<5;i++){
       c.strokeStyle='#0a182411';c.lineWidth=.35;c.strokeRect(x+.17+i*.35,z+.17+i*.35,w-.34-i*.7,d-.34-i*.7);
     }
   }
   surfaceGrain(c,W,H,22,seed);
 },mobile?768:1408,mobile?1856:3456,true);
 const material=K.mat(0xffffff,{map:paint.map});
 return (l,r,n,s,tanks=false)=>{
   const w=r-l,d=s-n,geo=new T.PlaneGeometry(w,d),uv=geo.getAttribute('uv');
   for(let j=0;j<4;j++)uv.setXY(j,(l+uv.getX(j)*w-45)/81,(south-s-(tanks?offset:0)+uv.getY(j)*d)/(south+161));
   K.mesh(geo,material,(l+r)/2,-8,(s+n)/2,0,0,-Math.PI/2);
   K.box((l+r)/2,-8.16,(s+n)/2,w,.31,d,0x283943);
 };
}

// The two high bays have solid roofs and exterior walls. Their actual
// lintels define every outside opening. Restrict distant scenery only
// when the eye is well inside one of the bays, never on a threshold.
function factoryViews(T,plan){
 const rooms=[],eye=new T.Vector3(),visible=[];
 for(const cap of plan.worldArt){
   if(cap.style!=='cap'||cap.kind!=='deck'||!['printing','assembly'].includes(cap.part)||cap.w<20||cap.d<20)continue;
   // The canopy extends out over the yard. Only the original enclosed
   // hall hides the surroundings or clips the view to its door openings.
   const east=cap.x2-(cap.eaves?.east||0),north=cap.z1+(cap.eaves?.north||0);
   const bounds=new T.Box3(new T.Vector3(cap.x1,-8,north),new T.Vector3(east,cap.base,cap.z2));
   const room={inside:bounds.clone().expandByScalar(-.7),shell:bounds.expandByScalar(.4),doors:[]};
   for(const b of plan.worldArt){
     if(b.part!==cap.part||b.kind!=='beam')continue;
     const xWall=b.w<b.d;
     if((xWall?Math.min(Math.abs(b.x-cap.x1),Math.abs(b.x-east)):
       Math.min(Math.abs(b.z-north),Math.abs(b.z-cap.z2)))>.36)continue;
     const side=xWall?Math.sign(b.x-cap.x):Math.sign(b.z-cap.z);
     const point=(u,y)=>new T.Vector3(xWall?b.x:u,y,xWall?u:b.z);
     const left=(xWall?b.z1:b.x1)-.31,right=(xWall?b.z2:b.x2)+.31;
     const corners=[point(left,-8.3),point(right,-8.3),point(right,b.base+.31),point(left,b.base+.31)];
     const box=new T.Box3().setFromPoints(corners).expandByScalar(.08);
     const center=box.getCenter(new T.Vector3()),cone=new T.Frustum();
     cone.planes[4].setFromNormalAndCoplanarPoint(new T.Vector3(xWall?side:0,0,xWall?0:side),center);
     cone.planes[5].setComponents(0,0,0,1);
     room.doors.push({box,center,corners,cone});
   }
   if(room.doors.length)rooms.push(room);
 }
 let active;
 function outside(box){
   if(active.shell.intersectsBox(box))return false;
   for(const cone of visible)if(cone.intersectsBox(box))return false;
   return true;
 }
 return (frustum,p)=>{
   eye.set(p.x,p.eye,p.z);
   active=null;
   for(const room of rooms)if(room.inside.containsPoint(eye)){active=room;break}
   if(!active)return null;
   visible.length=0;
   for(const {box,center,corners,cone} of active.doors){
     if(!frustum.intersectsBox(box))continue;
     for(let i=0;i<4;i++){
       const plane=cone.planes[i].setFromCoplanarPoints(eye,corners[i],corners[(i+1)%4]);
       if(plane.distanceToPoint(center)<0)plane.negate();
     }
     visible.push(cone);
   }
   return outside;
 };
}

async function buildNorthDistrict(K,G,plan,A,checkpoint){
 const {T,box,rod,beam,mesh,layer,groups,stamp,sign,tile,mobile,mat}=K;
 const {crate,patch,pool,shade,cyl,white,amber,blue,screen,hazard}=A;
 const pi=Math.PI,half=pi/2,tau=2*pi;
 const metal=0x637585,iron=0x374654,black=0x17242d,ivory=0xe0dddd,alum=0xb1bec4,
   orange=0xe47723,yellow=0xffb431,teal=0x087c82,darkTeal=0x20535d,blueGrey=0x315268,
   clay=0xbb683d,stone=0xbaab91,wood=0x985637,cream=0xf0dfc2,steel=0x8795a0;
 const panes=mat(0x567e92,{transparent:true,opacity:.32,depthWrite:false});
 const powder=tile(ivory,1,1,2.1),concrete=tile(0xa4a6a3,1,1,2.6);
 const ground=districtGround(K,plan);
 await checkpoint(.53);
 let seed=361;
 const rand=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
 const lamps=[],layers=new Map();
 // One opaque atlas, indexed by UV, for bilingual directional signage.
 const panels=[],panelIDs=new Map(),atlas=stamp(()=>{},1,1);
 atlas.transparent=false;atlas.depthWrite=true;atlas.side=T.FrontSide;
 const palette={gold:'#ffb538',aqua:'#64e9df',sand:'#ffba82',white:'#c3eaff'};
 function label(x,y,z,w,title,caption,angle=0,tint='gold',h=w/4){
   const key=title+'|'+caption+'|'+tint;
   if(!panelIDs.has(key)){
     panelIDs.set(key,panels.length);panels.push({title,caption,color:palette[tint]});
   }
   const id=panelIDs.get(key);
   const g=new T.PlaneGeometry(w,h),uv=g.getAttribute('uv');
   for(let i=0;i<4;i++){
     uv.setXY(i,(id%4+.009+.982*uv.getX(i))/4,1-(Math.floor(id/4)+.022+.956*(1-uv.getY(i)))/20);
   }
   mesh(g,atlas,x,y,z,angle);
 }
 function finishLabels(){
   // Pack exactly the rows that were used, keeping full texel density.
   const rows=Math.ceil(panels.length/4),tileHeight=mobile?96:160;
   atlas.map.image.width=16*tileHeight;atlas.map.image.height=rows*tileHeight;
   atlas.map.repeat.y=20/rows;atlas.map.offset.y=1-20/rows;
   const c=atlas.map.image.getContext('2d');
   c.scale(tileHeight/256,tileHeight/256);
   for(const [i,{title,caption,color}] of panels.entries()){
     c.save();c.translate(i%4*1024,Math.floor(i/4)*256);
     c.fillStyle='#10202d';c.fillRect(0,0,1024,256);
     c.fillStyle=color;c.fillRect(17,16,14,224);c.fillRect(892,224,108,8);
     c.font='bold 106px "Microsoft YaHei", sans-serif';c.fillStyle='#f6fbf6';c.fillText(title,76,139,890);
     c.font='bold 46px Arial, sans-serif';c.fillStyle=color;c.fillText(caption,80,213,903);c.restore();
   }
   atlas.map.needsUpdate=true;
 }
 const factoryParts=new Set(['works','eastBridge','printing','assembly','railBack']);
 const districtFrame=name=>name==='tanks'||name==='farQuay'?plan.tanks:factoryParts.has(name)?plan.factory:null;
 function part(name,placement=null){
   const id='district_'+name;
   layer(id,districtFrame(name)||placement);
   if(!layers.has(name))layers.set(name,groups[id]);
 }
 function groundPiece(q){
   const {x,z,w,d,h}=q;
   box(x,h-.11,z,w,.2,d,iron);
   const geo=new T.PlaneGeometry(w,d,q.H?w:1,q.H?d:1);
   const uv=geo.getAttribute('uv'),v=geo.getAttribute('position');
   for(let i=0;i<uv.count;i++){
     if(q.H)v.setZ(i,q.H[i]);
     uv.setXY(i,(x+w*(uv.getX(i)-.5)+125)/207,1-(z+d*(.5-uv.getY(i))+132)/86);
   }
   if(q.H)geo.computeVertexNormals();
   mesh(geo,ground,x,h,z,0,0,-half);
 }
 function stepLight(x,y,z,w,a=0,m=white){
   box(x,y,z,w+.12,.11,.21,black,a);box(x,y-.064,z,w,.02,.13,m,a);
 }
 // Shallow raised glazing and folded flashing batched with the parent
 // roof. Opaque blue insets read from the air without an extra glass pass.
 function roofLight(x,y,z,w,d,panes,rows=1){
   box(x,y+.085,z,w+.32,.17,d+.32,metal);
   box(x,y+.19,z,w+.13,.087,d+.13,ivory);
   box(x,y+.232,z,w,.071,d,blueGrey);
   for(let i=1;i<panes;i++)box(x+w*(i/panes-.5),y+.295,z,.142,.078,d+.16,alum);
   for(let j=1;j<rows;j++)box(x,y+.302,z+d*(j/rows-.5),w+.12,.08,.113,ivory);
   if(!mobile)for(let j=0;j<rows;j++)
     box(x,y+.269,z+d*((j+.17)/rows-.5),w-.04,.013,.176,0x688a9b);
 }
 function ventTop(x,y,z,w,d){
   box(x,y+.046,z,w-.22,.143,d-.22,iron);
   const n=mobile?3:5;
   for(let i=1;i<=n;i++)box(x,y+.136,z+d*(i/(n+1)-.5),w-.44,.086,.152,steel);
 }
 function wall(b){
   const {x,z,w,d,h,base:y,style:c}=b,t=h-y;
   const horiz=w>=d,l=Math.max(w,d),depth=Math.min(w,d),mid=y+t/2;
   const bar=(u,v,o,W,H,D,m)=>horiz?box(x+u,y+v,z+o,W,H,D,m):box(x+o,y+v,z+u,D,H,W,m);
   if(c==='rig'){
     box(x,mid,z,w,t,d,iron);
     box(x,mid,z,w+.02,Math.min(.14,t*.5),d+.012,yellow);return;
   }
   if(c==='balcony'){
     bar(0,.55,0,l,.86,.043,panes);
     bar(0,.096,0,l,.192,.112,iron);
     bar(0,1.02,0,l,.105,.142,black);
     bar(0,1.077,0,l,.025,.116,alum);
     const n=Math.ceil(l/1.68);
     for(let i=0;i<=n;i++)bar(l*(i/n-.5),.552,0,.057,.954,.07,metal);
     return;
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
   if(c==='meshFence'){
     for(const f of [-1,1]){
       bar(f*(l/2-.046),t/2,0,.087,t,.111,metal);
       bar(0,f<0?.082:t-.032,0,l,.066,.076,steel);
       for(let u=-t;u<l;u+=.31){
         const a=Math.max(0,-u),k=Math.min(t,l-u);
         if(k>a)beam([x+u+a-l/2,y+(f<0?t-a:a),z],[x+u+k-l/2,y+(f<0?t-k:k),z],.015,alum);
       }
     }
     return;
   }
   const exterior=c==='perimeter'||c==='pier'||c==='linkRamp';
   const m=c==='timber'?wood:c==='plaster'?powder:c==='hubWall'?metal:c==='booth'?teal:exterior?concrete:iron;
   bar(0,t*.5,0,l,t,depth,m);
   if(b.rail&&b.part==='dorm'&&c==='perimeter'){
     bar(0,t-.032,0,l,.064,depth+.023,yellow);
     for(let i=1;i<8;i++)bar((i/8-.5)*l,t-.097,0,.24,.067,depth+.013,ivory);
   }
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
   const col=b.part==='sand'&&x>24&&z< -111?0x226180:along?darkTeal:x<44?0xb06434:0x3b6475;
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
     B(0,.443,0,w,.175,d,c==='seat'?(b.part==='hub'?0x284050:0x98503b):wood);
     if(c==='seat')B(0,t-.271,(b.side??-1)*d*.39,w,.54,d*.21,b.part==='hub'?0x243546:0x8e5033);
     for(const k of [-1,1])B(k*w*.47,t*.4,0,w*.056,t*.75,d,metal);
   }else{
     B(0,(t-.24)/2,0,w-.28,t-.24,d-.15,iron);
     B(0,t-.15,0,w,.29,d,x< -20?stone:ivory);
     B(0,t-.28,0,w-.34,.036,d-.094,white);
     B(-w*.23,t+.032,d*.114,.4,.066,.31,blueGrey);
     B(w*.273,t+.036,-.09,.5,.072,.34,cream,.165);
     if(x> -20&&w>3){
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
   if(c==='parked'){
     const tint=x>40?0xd49d36:x< -45?0x216488:0xd4dadc;
     const hood=b.cabin?b.cabin.base-y:.94,roof=b.cabin?t:1.527;
     const cabZ=b.cabin?b.cabin.z-z:-.23,cabDepth=b.cabin?.d??2.67;
     B(0,(.32+hood)*.5,0,1.98,hood-.32,4.56,tint);
     B(0,b.cabin?(hood+roof-.1)*.5:1.15,cabZ,1.89,b.cabin?roof-.1-hood:.57,cabDepth,0x233d4a);
     B(0,roof-.061,b.cabin?cabZ:-.26,1.83,.122,b.cabin?cabDepth:2.7,tint);
     box(x,y+1.15,z+1.313,1.84,.7,.092,black,0,0,.72);
     for(const f of [-1,1]){
       for(const k of [-1,1]){
         cyl(x+.896*f,y+.387,z+1.382*k,.376,.25,black,10,half);
         cyl(x+1.031*f,y+.387,z+1.382*k,.217,.031,steel,10,half);
       }
       B(f*.679,.74,2.291,.51,.165,.037,white);
       B(f*.736,.76,-2.288,.404,.179,.047,0x9c2941);
       const flank=f*.993;
       B(f*.934,1.166,-.07,.089,.579,.112,metal);
       B(flank,.612,-.073,.034,.543,.017,black);
       B(flank,.356,-.046,.038,.085,2.14,iron);
       for(const z0 of [-.908,.24])B(flank,.799,z0,.045,.039,.216,alum);
       B(f*1.036,1.012,.876,.233,.116,.162,iron);
       B(f*1.066,1.029,.967,.182,.072,.044,alum);
     }
     B(0,.56,2.293,.938,.273,.043,black);
     patch(x,y,z,3.91,6.13);
     return;
   }
   if(c==='planter'){
     B(0,t*.5,0,w,t,d,0xd2d1c4);
     B(0,t-.055,0,w+.035,.11,d+.035,ivory);
     B(0,t+.004,0,w-.125,.03,d-.126,wood);
     if(w>2)G.hedge(x,h,z,w-.18,d-.16,.52);
     else G.bush(x,h,z,.826);
     return;
   }
   if(c==='counter'||c==='dispatch'){
     B(0,.097,0,w-.24,.194,d-.19,black);
     B(0,(t+.09)/2,0,w-.092,t-.149,d-.122,c==='counter'?0xd9d8c9:0x647584);
     B(0,t-.069,0,w,.138,d,c==='counter'?ivory:blueGrey);
     B(0,.209,d*.5-.051,w-.132,.032,.047,c==='counter'?white:blue);
     for(const f of [-1,1]){
       B(w*.27*f,t+.013,.229,.551,.023,.22,iron);
       B(w*.27*f,.482,d*.5-.058,.052,.476,.029,metal);
     }
     patch(x,y,z,w*1.42,d*2.31);
     return;
   }
   if(c==='monitor'){
     B(0,.269,0,.062,.518,.057,black);
     B(0,.037,0,.64,.067,.37,iron);
     for(const f of [-1,1]){
       B(f*.527,.328,0,1.014,.513,.073,black);
       sign(x+f*.527,y+.331,z+.04,.964,.456,screen);
     }
     return;
   }
   if(c==='vending'){
     const f=x>0?-1:1,face=f*w*.5;
     B(0,t/2,0,w,t,d,black);
     B(face,t/2,.15*f,.059,t-.25,1.04,0xffb622);
     B(face+f*.027,.161,.15*f,.027,.172,.92,amber);
     for(const side of [-1,1])B(face+f*.023,1.335+side*.116,-.529*f,.044,.105,.182,side<0?metal:white);
     sign(x+face+f*.035,y+1.16,z+.14*f,.89,.515,hazard,f*half);
     B(0,1.962,-d*.5,.985,.071,.044,amber);
     B(0,.214,-d*.5,.985,.108,.044,orange);
     label(x,y+1.611,z-d*.5-.023,.973,'饮品','DRINKS',pi,'gold',.446);
     return;
   }
   if(c==='bollard'){
     cyl(x,y+.071,z,.371,.142,iron,14);
     cyl(x,y+.129,z,.317,.067,alum,14);
     mesh(new T.SphereGeometry(.352,mobile?10:16,mobile?7:10),0x3e4b59,x,y+.452,z);
     cyl(x,y+.477,z,.356,.032,steel,16);
     patch(x,y,z,1.8,1.41);
     return;
   }
   if(b.staffStep){
     // A low blue wrapped pallet beside a dark, taller service case.
     const blue=t<1.5,face=blue?0x3562ad:0x394652;
     B(0,t/2,0,w-.05,t-.04,d-.05,face);
     for(const f of [-1,1]){
       B(0,f<0?.07:t-.055,0,w,.11,d,blue?(f<0?0xa65c32:0x6088cd):steel);
       B(f*(w*.5-.035),t/2,0,.07,t,d-.036,face);
       for(const i of [-1,1])B(f*(w*.5-.018),t/2,i*(d*.5-.054),.042,t,.092,metal);
       B(f*(w*.5+.002),t*.71,0,.017,.185,.31,ivory);
       B(f*(w*.5+.014),t*.74,0,.011,.041,.242,blue?0x294781:black);
       if(blue)for(let j=1;j<6;j++)B(f*(w*.5+.001),.075+j*.112,0,.012,.017,d-.12,0x658fce);
       for(let i=-1;i<=1;i++)B(i*w*.365,t/2,f*(d*.5-.027),.061,t,.065,blue?alum:metal);
       B(f*w*.365,t-.009,0,.061,.027,d,blue?0xe1dacc:metal);
       B(0,t*.66,f*(d*.5-.017),.486,.156,.057,black);
       B(0,t*.69,f*(d*.5+.013),.352,.05,.05,alum);
     }
     for(const k of [-1,1]){
       B(k*w*.25,t-.16,-d/2,.39,.091,.025,yellow);
       B(k*w*.25,t+.004,0,.095,.018,d-.19,yellow);
     }
     patch(x,y,z,w*1.35,d*1.421);
     return;
   }
   if(c==='crate'){crate(x,y,z,w,d,t,true);return}
   if(c==='container'){cargo(b);return}
   if(c==='bed'||c==='desk'||c==='locker'||c==='seat'||c==='bench'){furniture(b);return}
   if(c==='rock')dune(b);
   else if(c==='bales'){
     const n=Math.max(2,Math.round(Math.max(w,d))),horizontal=w>d;
     // Sand banks bury the pallet by different amounts. Keep the last
     // row level with the actual cover rather than a fixed metre high.
     const scale=b.part==='sand'||b.part==='staff'?t/.976:1;
     B(0,.18*scale,0,w,.36*scale,d,0x846b4b);
     for(let i=0;i<3;i++)for(let j=0;j<n;j++){
       const a=(j+.5)/n-.5;
       B(horizontal?w*a:0,(.33+.25*i)*scale,horizontal?0:d*a,
        horizontal?w/n-.01:w,.292*scale,horizontal?d:d/n-.01,rand()>.42?0xbda47a:0xb0986c,.063*(rand()-.5));
     }
   }else if(c==='palmStem'){
     G.palm(x,y,z,6.5+rand()*1.5);G.bush(x+.19,y,z+.26,.76);
   }else if(c==='rim'){
     B(0,t/2,0,w,t,d,metal);B(0,t-.068,0,w+.039,.145,d+.039,alum);
     B(0,t+.009,0,w-.22,.05,d-.22,0x655637);
     if(b.part==='span'||b.part==='westLink'&&x< -35&&z< -65)G.bush(x,y+t+.16,z,1.1);
     // The tank service walk runs 3.6 m above the planting bed. Lift
     // the crown above the catwalk on both mesh detail levels.
     else G.palm(x,y+t,z,(b.part==='tanks'?11.6:6.8)+rand()*1.35);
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
     const m=c==='cap'?iron:c==='track'?0x58636b:c==='boarding'?0xb18967:c==='visor'?alum:
       c==='gallery'?(b.part==='hub'?0x526274:0xafa28a):steel;
     box(x,(h+y)*.5,z,w,h-y,d,tile(m,1,1,c==='boarding'?2.4:1.85));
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
   for(const x of [l+.33,r-.33])box(x,h+rise/2+.009,(s+n)/2,.075,.012,len,cream,0,0,a);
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
 await checkpoint(0.6);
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
 // The lower crossing is a cable above the water, not a second road.
 // Keep the bank walls and underside visible from a moving rider's eye.
 const R=plan.river;
 for(const {bank,edge,step,half:w,dir,stop} of plan.docks){
   const y=R.y,depth=Math.abs(edge-bank),mid=(edge+bank)*.5;
   const face=edge+dir*.031;
   box(0,y-1.01,mid,2*w-.04,1.64,depth-.05,0x374955);
   box(0,y-.173,face,2*w,.31,.127,iron);
   box(0,y-.283,face+dir*.067,2*w,.048,.023,alum);
   box(0,y-1.423,face,2*w,.186,.123,0x203740);
   // Deck board seams, rubber fenders, and safety marks on the wet edge.
   for(let i=1;i<16;i++){
     const z=bank+dir*depth*i/16;
     if(i<=8){
       for(const f of [-1,1])box(f*(w+2.13)/2,y+.004,z,w-2.13,.007,.022,0x735244);
     }else box(0,y+.004,z,2*w,.007,.022,0x735244);
   }
   for(const f of [-1,1]){
     box(f*(w+.09)/2,y+.01,edge-dir*.293,w-.21,.012,.078,yellow);
     for(let j=0;j<3;j++){
       const x=f*(1.55+(w-1.97)*j/2);
       box(x,y-.814,face+dir*.094,.373,1.37,.174,black);
       box(x,y-.509,face+dir*.187,.32,.107,.019,amber);
     }
     // Deep tapered outriggers carry the upper shell on the two banks.
     const pz=bank+dir*1.62;
     beam([f*2.57,-5.88,pz],[f*2.57,-4.73,pz+dir*2.69],.26,metal,.33);
     box(f*2.58,-6.98,pz,.656,.84,.97,0x942d45);
     box(f*2.58,-6.52,pz,.677,.082,1.01,ivory);
     const x=f*1.36;
     box(x,y+1.445,stop,.16,2.89,.21,yellow);
     box(x,y+.39,stop,.204,.78,.25,iron);
     box(x,y+.8,stop,.213,.093,.264,amber);
     box(x,y+1.41,stop,.208,.47,.263,black);
     box(x,y+1.51,stop,.218,.091,.272,blue);
     beam([x,y+2.13,stop],[f*.77,y+2.82,stop],.106,iron,.166);
     box(f*.958,y+.014,stop-dir*.46,.074,.016,1.71,ivory);
     for(const z of [stop-dir*.74,stop-dir*.25])
       beam([0,y+.015,z+.21*dir],[f*.345,y+.015,z],.06,yellow,.035);
   }
   box(0,y+2.9,stop,2.92,.24,.28,iron);
   box(0,y+2.789,stop,2.54,.052,.269,amber);
   box(0,y+2.549,stop,.42,.46,.31,metal);
   for(const f of [-1,1])cyl(f*.162,y+2.375,stop,.188,.106,yellow,12,0,half);
   const a=dir===-1?0:pi;
   box(0,y+2.659,stop-dir*.202,2.31,.605,.092,black);
   label(0,y+2.66,stop-dir*.255,2.24,dir<0?'跨河滑索   ↑   中控':'跨河滑索   ↑   核心区',
     dir<0?'NORTH   /   CONTROL':'SOUTH   /   CORE',a,'gold',.55);
 }
 for(const f of [-1,1]){
   const at=t=>[f*.088,R.y+2.24+R.lift(t),R.s+(R.n-R.s)*t];
   for(let i=0;i<12;i++)rod(at(i/12),at((i+1)/12),.032,f<0?iron:yellow);
   for(let j=0;j<5;j++)stepLight(f*1.67,-4.82,-63.83-j*4.7,1.56);
   for(const z of [-65.9,-71,-76.1])box(f*2.478,-4.68,z,.28,.173,4.91,metal);
 }
 // Claret and pale ceramic face the stairs and both long parapets.
 // The folded smoked canopy opens toward the bridge landing.
 const {spanStart,spanEnd}=plan;
 const laneLength=spanEnd-spanStart,laneMid=(spanStart+spanEnd)/2;
 // Separate landing colour and transverse markings distinguish the two
 // stair returns and cable boarding area from the through lane.
 for(const z of [spanStart-.12,spanStart-3.42]){
   box(0,-4.383,z,5.22,.018,.094,ivory);
   for(const f of [-1,1])box(f*2.01,-4.374,z,1.03,.011,.103,yellow);
 }
 for(const f of [-1,1]){
   const x=f*1.653;
   box(x,-4.383,-85.4,1.06,.018,.112,0x752438);
   for(const d of [-1,1])beam([x,-4.377,-85.4+d*.374],[f*2.17,-4.377,-85.4],.099,0x752438,.026);
 }
 for(const f of [-1,1]){
   const x=f*2.718;
   box(x,-4.575,-74.925,.25,.373,29.62,ivory);
   box(x,-4.789,-74.925,.28,.108,29.64,iron);
   box(x,-4.683,-74.925,.297,.06,29.61,metal);
   for(const [n,s] of [[-89.75,-87],[spanStart,-60.1],[-56.5,spanEnd]]){
     const z=(n+s)/2,d=s-n;
     box(x,-4.109,z,.128,.545,d,ivory);
     box(x,-3.769,z,.135,.187,d,0x8c2940);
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
   box(2.372*f,-4.388,laneMid,.063,.021,laneLength-.07,ivory);
   box(1.797*f,-4.388,laneMid,1.067,.018,laneLength-.07,0x384149);
   box(1.24*f,-4.38,laneMid,.042,.019,laneLength-.07,alum);
   // Folded canopy sides and the central skylight.
   box(2.135*f,-.424,-72.38,2.5,.226,17.6,0x192d37);
   box(3.279*f,-.312,-72.38,.293,.426,17.6,0xb6c2c2);
   box(2.266*f,-.558,-72.38,1.075,.123,17.6,0x142330);
   box(.971*f,-.565,-72.38,.099,.092,17.6,ivory);
   box(1.079*f,-.626,-72.38,.089,.047,17.31,white);
   for(let j=0;j<5;j++){
     const z=-80.85+j*4.24;
     const a=[f*2.756,-3.619,z],b=[2.99*f,-1.78,z],c=[f*3.27,-.69,z];
     beam(a,b,.21,iron,.292);
     beam(b,c,.246,iron,.327);
     beam(c,[f*2.41,-.424,z],.24,iron,.345);
     beam([f*2.801,-3.65,z+.176],[2.985*f,-1.82,z+.176],.081,steel,.036);
     box(f*2.813,-3.655,z,.246,.234,.544,alum);
     if(j<4){
       beam([3.279*f,-.43,z],[2.957*f,-1.781,z+2.08],.135,metal,.155);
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
 // Hang each plate below the soffit, keeping clear headroom on both banks.
 for(const [z,a] of [[-60.17,0],[-89.68,pi]]){
   box(0,-5.193,z,3.46,.74,.184,iron);
   label(0,-5.19,z+(a?-.101:.101),3.38,'跨河滑索   ↓','RIVER   /   ZIPLINE',a,'white',.698);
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
 // The cantilever extends the existing landing over a clear passage.
 // Hold all stiffeners above the roadway, with no extra columns.
 const noseMid=(spanEnd-56.5)*.5,noseLen=spanEnd+56.5;
 box(0,-4.64,spanEnd-.045,5.56,.31,.18,ivory);
 box(0,-4.73,-58.43,5.54,.21,3.71,metal);
 box(0,-4.68,noseMid,5.53,.164,noseLen,iron);
 for(const f of [-1,1]){
   box(f*2.689,-4.564,noseMid,.237,.34,noseLen,ivory);
   box(f*2.697,-4.735,noseMid,.253,.11,noseLen,0x8c3342);
   beam([f*2.48,-5.132,-56.55],[f*2.48,-4.787,spanEnd-.1],.178,steel,.196);
   // Road-level crossing paint follows the opening beneath the new lip.
   box(f*1.661,-7.972,noseMid,.088,.016,noseLen-.06,ivory);
   for(let j=0;j<5;j++)box(f*2.089,-7.967,spanEnd-.47-j*.94,.514,.015,.137,yellow,.32*f);
   for(const z of [-55.62,-54.83])beam([f*.449,-7.97,z+.351],[0,-7.97,z],.092,ivory,.02);
 }
 for(const z of [-57.92,-57.06,-55.47,-53.87,-52.27])stepLight(0,-4.89,z,2.73);
 label(0,-3.86,spanEnd+.056,4.08,'中控桥   2F','UPPER WALK   /   CONTROL',0,'white',.91);
 // The cable trolley travels on the same arc as the player. Both docks
 // have a low-profile approach light facing the incoming rider.
 const C=plan.cable;
 for(const [z,side] of [[-98.79,1],[-89.71,-1]]){
   for(const f of [-1,1]){
     // Folded legs anchor a canary winch; its two sloping braces
     // sit outside the legal mount cylinder and leave the centre clear.
     box(f*1.018,-3.04,z,.157,2.82,.18,yellow);
     box(f*1.018,-2.934,z,.174,.63,.22,iron);
     box(f*1.018,-1.955,z,.205,.24,.241,amber);
     beam([f*1.014,-1.91,z],[f*.64,-1.55,z],.136,yellow);
     for(const k of [-1,1])beam([f*1.019,-3.29,z],[f*(1.38+k*.36),-4.358,z-side*.42],.093,yellow);
     box(f*1.427,-4.351,z-side*.412,.942,.094,.13,steel);
   }
   box(0,-1.626,z,.86,.343,.538,0xf6b714);
   box(0,-1.634,z-side*.266,.56,.198,.078,iron);
   cyl(0,-1.721,z-side*.264,.132,.401,black,12,half);
   for(const k of [-1,1])cyl(k*.197,-1.721,z-side*.264,.145,.064,steel,12,half);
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
 part('westLink');
 // Staff 01 descends onto the blank service face of the west post.
 // Mark both exits on the visible wall, clear of the footpath.
 box(-44.589,-8.87,-62.355,.077,1.005,4.21,iron);
 for(const h of [-8.305,-9.439])box(-44.614,h,-62.355,.071,.088,4.212,yellow);
 label(-44.647,-8.841,-62.366,3.661,'核心区   →','CORE   /   WEST GATE',-half,'gold',.854);
 label(-40,-8.57,-64.657,4.99,'←  核心区     /     一员  →','WEST GATE      /      STAFF   01',pi,'white',.887);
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


 // Both branches of the river and the passage under the span share
 // one waterline. The upper bridge casts its shadow onto the ripples.
 part('eastLink');
 const canal=stamp((c,w,h)=>{
   const sky=c.createLinearGradient(0,0,0,h);
   for(const [k,v] of [[0,'#16383f'],[.16,'#2b5959'],[.43,'#486d63'],[.72,'#356668'],[1,'#16383f']])sky.addColorStop(k,v);
   c.fillStyle=sky;c.fillRect(0,0,w,h);
   for(let i=0;i<3500;i++){
     const x=rand()*w,z=rand()*h,sz=rand()*16+.6;
     c.strokeStyle=i%13?'#91bfad27':'#ccebf994';
     c.beginPath();c.moveTo(x,z);c.lineTo(x+sz*.31,z+.57);c.lineTo(x+sz,z-.54);c.stroke();
   }
 },768,512);
 canal.transparent=false;canal.depthWrite=true;
 // Keep the channel just above the open sea and below the lowest jetty.
 const riverY=-10.83;
 function poolPiece(x,z,w,d,y=-10.98){
   mesh(new T.PlaneGeometry(w,d),canal,x,y,z,0,0,-half);
 }
 poolPiece(61.5,-71,77,22,riverY);
 part('span');
 {
   const sheen=stamp((c,w,h)=>{
     c.drawImage(canal.map.image,0,0,w,h);
     // Offset for the center of the span (x=0) on an asymmetric plane.
     const cx=w*21/44;
     const shade=c.createLinearGradient(cx-w*.115,0,cx+w*.115,0);
     for(const [t,a] of [[0,0],[.18,.43],[.34,.57],[.69,.55],[.85,.45],[1,0]])
       shade.addColorStop(t,'rgba(8,27,37,'+a+')');
     c.fillStyle=shade;c.fillRect(0,0,w,h);
     for(let j=1;j<240;j++){
       const x=w*(.5+.46*Math.sin(j*13.439)),z=h*(.5+.48*Math.sin(j*47.11));
       c.fillStyle=j%6?'#a9d6c54a':'#cff7ffbd';
       c.fillRect(x,z,1+Math.abs(Math.cos(j)*6),j%3?.7:1.22);
     }
   },768,384);
   sheen.transparent=false;sheen.depthWrite=true;
   mesh(new T.PlaneGeometry(44,22),sheen,1,riverY,-71,0,0,-half);
 }
 part('eastLink');
 for(const x of [23.1,29,35.8,42.64,54.4,80.45]){
   box(x,-9.5,-81.8,.38,3.13,.49,metal);
   box(x,-9.93,-81.53,.39,.24,.038,yellow);
 }
 // The four risers turn out of the service yard on a level run. Bands
 // and bracing sit below the crowns, with no walkway up from the sand.
 const paintPipe=0xffb308,axisY=-6.12;
 const bend=new T.TorusGeometry(.88,.72,mobile?10:14,9,half);
 const jacket=new T.CylinderGeometry(.72,.72,22.52,18,1,true);
 const collar=new T.CylinderGeometry(.755,.755,.28,12);
 for(const x of [47.25,48.75,50.25,51.75]){
   mesh(jacket,paintPipe,x,axisY,-71.26,0,0,half);
   mesh(bend,paintPipe,x,-7,-82.52,half);
   cyl(x,-7.5,-83.4,.72,1,paintPipe,18);
   cyl(x,-7.82,-83.4,.748,.22,iron,14);
   cyl(x,-7.77,-83.4,.762,.102,alum,14);
   cyl(x,-7.09,-83.4,.762,.128,steel,14);
   for(const z of [-82.22,-77.5,-72.3,-67.1,-61.9]){
     mesh(collar,iron,x,axisY,z,0,0,half);
     mesh(new T.CylinderGeometry(.762,.762,.186,12),alum,x,axisY,z,0,0,half);
     for(const f of [-1,1]){
       box(x+.522*f,axisY+.536,z,.184,.076,.29,metal,0,-f*.741);
       if(!mobile)box(x+.552*f,axisY+.573,z,.067,.054,.077,black,0,-f*.741);
     }
   }
 }
 for(const z of [-81.33,-75.33,-68.4,-61.6]){
   box(49.5,-6.975,z,6.26,.25,.51,metal);
   box(49.5,-7.159,z,6.42,.16,.63,iron);
   for(const f of [-1,1]){
     for(const a of [-1,1])box(49.5+f*2.52,-9.06,z+a*.427,.184,4.23,.16,steel);
     beam([49.5+f*2.55,-7.15,z],[49.5-f*2.55,-10.89,z],.128,alum);
     beam([49.5+f*2.52,-7.27,z+.424],[49.5+f*2.52,-10.92,z-.424],.104,iron);
   }
 }
 // Pipe-side service markings and the gate at the opening in the core wall.
 for(const f of [-1,1]){
   const x=49.5+3.108*f;
   box(x,-3.33,-60,.34,4.2,.405,black);
   box(x,-4.66,-59.775,.133,.96,.05,yellow);
   box(x,-4.66,-60.225,.133,.96,.05,yellow);
 }
 box(49.5,-1.63,-60,6.68,1.09,.43,iron);
 label(49.5,-1.6,-59.768,4.04,'二员   /   黄管','STAFF 02    /    PIPE ACCESS',0,'gold',.874);
 label(49.5,-1.6,-60.232,3.56,'核心区   ↑','NORTH PLAZA',pi,'aqua',.874);
 label(50.09,-6.28,-91.688,3.15,'←  二员小屋','STAFF 02    /    EXIT',0,'gold',.743);
 for(const x of [46.18,55.3])box(x,-7.986,-86.61,.071,.019,8.86,yellow);
 for(let i=0;i<3;i++)for(const f of [-1,1])
   box(51.48+i*.72,-7.981,-87.61+f*.168,.469,.018,.101,cream,f*.79);
 for(const f of [-1,1])box(53.73+f*.168,-7.981,-86.69,.101,.018,.469,cream,-f*.79);
 for(const z of [-90.66,-87.01])box(50.2,-7.99,z,8.1,.014,.048,ivory);
 patch(49.47,-8,-83.59,9.35,4.4);
 lamps.push([46.13,-5.63,-86.76,0xffebc9,5]);
 // The narrow diagonal quay lets the two ground-level plaza doors
 // reach the residential shortcut and the west entrance to control.
 await checkpoint(0.64);
 part('westLink');
 poolPiece(-52,-71,62,22,riverY);
 box(-42,-10.967,-68,30,.678,.22,iron);
 for(const x of [-67,-61]){
   beam([x,-6.96,-74],[x,-9.56,-68],.081,yellow);
   beam([x,-7.52,-74],[x,-10.12,-68],.052,alum);
   beam([x,-8.13,-74],[x,-10.73,-68],.188,iron);
   for(let i=0;i<=5;i++)box(x,-7.513-.52*i,-74+1.2*i,.085,1.18,.088,metal);
 }
 for(const x of [-57,-49.26])for(const z of [-61.12,-67.68]){
   box(x,-10.28,z,.51,.64,.51,ivory);
   box(x,-9.96,z,.48,.127,.48,iron);
 }
 box(-32.23,-8.7,-61.7,.2,3.8,.29,iron);
 box(-32.23,-7.05,-61.7,2.39,.88,.25,darkTeal);
 label(-32.23,-7.05,-61.554,2.27,'←   一号通道','STAFF  /  01',0,'sand',.797);
 box(-64.9,-2.444,-81.41,11.23,.367,.564,ivory);
 box(-64.9,-2.986,-81.41,7.09,.926,.373,darkTeal);
 label(-64.9,-2.992,-81.211,6.87,'←  宿舍楼      中控楼  →','RESIDENCE                  CONTROL',0,'sand',.837);
 label(-64.9,-2.997,-81.607,6.77,'一号员工通道','STAFF ACCESS   /   01',pi,'gold',.821);
 for(let i=0;i<12;i++)box(-62.98+1.22*i,-10.585,-65.16,.74,.012,.09,cream);
 if(plan.shore){
   box(-63.5,-6.87,-60.39,5.93,.936,.248,darkTeal);
   box(-63.5,-7.363,-60.39,5.95,.052,.28,amber);
   label(-63.5,-6.87,-60.521,5.31,'西大门   /   核心区','WEST GATE      /      CORE',pi,'gold',.88);
   label(-63.5,-6.87,-60.259,5.31,'一号员工通道','STAFF ACCESS   /   01',0,'aqua',.88);
   for(const x of [-66.33,-60.67]){
     box(x,-9.98,-60.39,.32,1.24,.32,iron);
     for(let j=0;j<3;j++)box(x,-10.36+.335*j,-60.39,.327,.111,.327,yellow);
     box(x,-8.9,-60.39,.254,.47,.254,white);
   }
   for(const f of [-1,1]){
     box(-63.5+f*2.316,-10.585,-63.85,.106,.011,7.44,yellow);
     for(const z of [-66.88,-64.51,-62.14])
       box(-64.72+f*.339,-10.582,z,.848,.012,.128,cream,-.618*f);
   }
 }
 // Only hand-placed details and lights are local. The surveyed doors,
 // stairs, furniture and props from plan.art already use world coordinates.
 function fixtures(name){
   const p=plan.parcels[name];
   part(name,p);
   return (x,y,z,color,power)=>lamps.push([p.X(x,z),y,p.Z(x,z),color,power]);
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
 // Five residences around a raised arcade. The western passage crosses
 // the motor court, the eastern passage steps down into the gate district.
 {
   const lamp=fixtures('dorm');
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
       lamp(-48,b+2.811,mid,up?0xffd29d:0xffb46e,15);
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
     lamp(-27,b+2.755,-106,0xffd8a8,16);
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
     const x=-20.4,y=-8,z=-110.25,navy=0x225b91;
     const car=(u,v,o,w,h,d,m,rx=0)=>box(x+u,y+v,z+o,w,h,d,m,0,0,rx);
     car(0,.436,0,1.786,.32,4.265,black);
     car(0,.728,0,1.996,.574,4.482,snow);
     car(0,1.123,-.08,1.916,.695,2.56,navy);
     car(0,1.501,-.08,1.924,.118,2.56,snow);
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
   // Palms and the shaded garden remain clear of the arcades.
   for(const [x,z,w] of [[-21.27,-87.88,1.7],[-43.9,-114,5.12],[-48,-84.3,5],[-33,-124.49,4.45]]){
     const d=w===1.7?1.14:.576;
     for(const f of [-1,1])blossom(x,-6.784,z+d*f,w-.58,.25,13);
   }
   for(const z of [-109.4,-95.25,-84.4])G.bush(-54.17,-8,z,1.22);
   // The pedestrian bridge joins West Court at its upper doorway.
   for(const z of [-100.59,-97.41]){
     box(-53.5,-4.586,z,3,.271,.14,walnut);
     box(-53.5,-4.531,z,3,.043,.154,amber);
   }
   stepLight(-53.5,-4.764,-99,1.74,half);
   patch(-53.5,-8,-99,3,4.14,pool);
   // Contrasting copper and teal facades distinguish each of the two
   // new buildings at the south end of the garden. The dormitory spine
   // stays clear across both floors, with pools of light at each door.
   for(const [z,num,accent] of [[-91,'04',lagoon],[-75,'05',sienna]]){
     box(-27,-.325,z,8.53,.497,10.61,snow);
     box(-27,.043,z,8.66,.246,10.75,slate);
     box(-26.42,.503,z+.54,5.15,.715,6.43,stucco);
     box(-26.42,.899,z+.54,5.36,.127,6.61,walnut);
     box(-29.63,.56,z-2.08,1.42,.798,2.84,iron);
     for(let i=0;i<6;i++)box(-29.63,.983,z-3.15+.43*i,1.38,.052,.157,metal);
     for(const f of [-1,1]){
       const x=-27+f*4.135;
       for(const j of [-1,1]){
         box(x,-4.316,z+j*4.856,.173,7.29,.268,slate);
         box(x+f*.111,-4.183,z+j*4.856,.086,6.76,.083,brass);
         box(x,-6.684,z+j*1.272,.139,2.61,.141,walnut);
       }
       box(x,-4.46,z,.19,.298,10.36,walnut);
       box(x+f*.097,-4.435,z,.024,.041,9.43,amber);
       box(x,-4.851,z,.303,.594,3.52,accent);
       label(x+f*.167,-4.85,z,3.15,'宿舍楼   '+num,'RESIDENCE    /    '+num,f*half,'sand',.548);
       box(x+f*.419,-5.235,z,.86,.115,3.6,slate);
       stepLight(x+f*.584,-5.326,z,1.509,half,amber);
       reader(x+f*.054,-6.73,z+f*1.53,f*half);
       patch(x+f*.694,-8,z,1.73,3.1,pool);
       for(const j of [1,2,3])box(x+f*.045,-2.589,z-f*(1.669+j*.466),.315,3.169,.118,accent,.12*f);
     }
     for(const b of [-8,-4.4]){
       stepLight(-27,b+3.18,z,3.52,half);
       lamp(-27,b+2.781,z,b< -5?0xffdcad:0xffc493,17);
       patch(-27,b,z,6.081,7.345,pool);
       frame(-29.588,b+1.78,z-4.845,1.96,.989,0);
       deskSet(-29.71,b+.88,z-3.32,-1);
       for(const f of [-1,1]){
         const edge=z+5*f;
         if(b> -5&&edge===-70)continue;
         box(-27,b+2.764,edge,2.961,.094,.297,walnut);
         box(-27,b+2.7,edge+f*.128,2.64,.03,.051,amber);
       }
       if(b> -5)roomSet(-26.4,b,z+.266,2.812,4.255);
       else sign(-29.495,b+1.88,z+4.868,1.77,.942,screen,pi);
     }
   }
   for(const z of [-96.5,-83]){
     stepLight(-27,-4.824,z,1.71);
     patch(-27,-8,z,3.69,3.36,pool);
   }
   box(-27,-4.833,-85.97,3.154,.644,.229,slate);
   label(-27,-4.831,-85.844,3.03,'员工宿舍    ↑','RESIDENTIAL GARDENS',0,'sand',.54);
   for(const z of [-86.062,-79.938])for(const x of [-28.743,-25.257])
     box(x,-4.336,z,.146,7.252,.14,slate);
   // Guide stripes lead into the garden without adding physical curbs.
   for(const x of [-32.217,-18.985])for(let j=0;j<5;j++){
     const z=-83.479-j*1.443;
     box(x,-7.984,z,.121,.017,1.367,slate);
     box(x,-7.972,z,.061,.015,.465,white);
   }
   for(const x of [-53.2,-37.4,-22.2]){
     box(x,-5.531,-125.812,2.975,.229,.19,iron);
     stepLight(x,-5.629,-125.621,2.42,0,amber);
     patch(x,-8,-124.951,5.08,2.98,pool);
   }
 }
 // Control vestibule, dispatch wing and cantilevered launch apron.
 await checkpoint(0.68);
 part('hub');
 {
   const garnet=0x8d2942,cherry=0xb33b4f,porcelain=0xdddedd,
     graphite=0x2b343e,gloss=0x233945,silver=0x929b9f,clayWhite=0xeee7d4;
   // One static atlas keeps the globe, orbital track, signal receiver and
   // launch schematics legible at their different screen aspect ratios.
   const telemetry=stamp((c,w,h)=>{
     c.scale(w/1024,h/512);
     const arc=(x,y,a,b,r,color,width=2)=>{
       c.lineWidth=width;c.strokeStyle=color;c.beginPath();
       c.ellipse(x,y,a,b,r,0,tau);c.stroke();
     };
     for(let i=0;i<4;i++){
       c.save();c.translate((i%2)*512,(i>>1)*256);
       c.beginPath();c.rect(0,0,512,256);c.clip();
       const wash=c.createLinearGradient(0,0,394,238);
       wash.addColorStop(0,'#0b1833');wash.addColorStop(1,i===3?'#392340':'#10415a');
       c.fillStyle=wash;c.fillRect(0,0,512,256);
       c.fillStyle='#a4eaeb17';
       for(let x=0;x<512;x+=24)c.fillRect(x,0,1,256);
       for(let y=0;y<256;y+=24)c.fillRect(0,y,512,1);
       const blue='#74deff',ice='#f4fbff',gold='#ffb94f';
       c.fillStyle=blue;c.font='bold 15px Arial';
       c.fillText(['ORBITAL    /    CONTROL','GROUND TRACK    +    094.7','RECEIVER  06','LAUNCH SYSTEMS'][i],22,31);
       c.fillStyle=gold;c.fillRect(456,19,33,9);
       if(!i){
         // A limb of the planet against a launching satellite.
         const horizon=c.createRadialGradient(423,340,112,423,340,247);
         horizon.addColorStop(0,'#0b1e44');horizon.addColorStop(.91,'#1474b6');horizon.addColorStop(1,'#9aecff');
         c.fillStyle=horizon;c.beginPath();c.arc(423,340,247,0,tau);c.fill();
         arc(423,340,253,253,0,'#51c7fe88');
         arc(404,174,232,39,-.64,'#ecfbffcc',3);
         c.fillStyle=gold;c.beginPath();c.arc(415,121,7,0,tau);c.fill();
         c.fillStyle=ice;c.font='bold 42px Arial';c.fillText('ORBITAL',23,128);
         c.font='bold 15px Arial';c.fillStyle=blue;c.fillText('FLIGHT   OPERATIONS',25,151);
         for(let k=0;k<4;k++)c.fillRect(25+17*k,185,12,5);
       }else if(i===1){
         for(let k=0;k<5;k++)arc(254,138,171,18+16*k,0,'#78ccff69',1);
         for(let k=0;k<6;k++)arc(254,138,21+29*k,83,0,'#78ccff69',1);
         for(const t of [-.6,.2]){
           c.beginPath();
           for(let x=0;x<=512;x++)c.lineTo(x,138+68*Math.sin(x/67+t));
           c.strokeStyle=t<0?gold:blue;c.lineWidth=3;c.stroke();
         }
         for(const x of [110,229,385])arc(x,138+68*Math.sin(x/67-.6),6,8,0,ice,4);
       }else if(i===2){
         for(let k=0;k<5;k++)arc(135,140,17+16*k,17+16*k,0,'#53d3f7a0');
         for(let k=0;k<16;k++){
           c.save();c.translate(135,140);c.rotate(tau*k/16);
           c.fillStyle=blue;c.fillRect(72,-1,14,2);c.restore();
         }
         c.fillStyle='#48eeff4c';c.beginPath();c.moveTo(135,140);c.arc(135,140,82,-1.3,-.69);c.fill();
         arc(178,96,5,5,0,gold,4);
         for(let k=0;k<18;k++){
           c.fillStyle=k%6===0?gold:blue;
           c.fillRect(254+12*k,179-43*Math.cos(k*.78),7,47+43*Math.cos(k*.78));
         }
         c.fillStyle=ice;c.font='bold 31px monospace';c.fillText('010.58 MHz',252,89);
       }else{
         c.save();c.translate(240,130);c.rotate(-.23);
         c.fillStyle='#538793';c.fillRect(-52,-8,104,16);
         for(const f of [-1,1]){
           c.fillStyle='#18477e';c.fillRect(56*f,-46,129*f,92);
           c.strokeStyle=blue;c.lineWidth=2;
           for(let a=0;a<6;a++)for(let b=0;b<4;b++)c.strokeRect((56+21.5*a)*f,-46+23*b,21.5*f,23);
         }
         c.fillStyle=ice;c.fillRect(-34,-54,68,108);c.fillStyle='#ae6c34';c.fillRect(-32,-42,64,84);
         arc(0,0,21,21,0,ice,5);
         c.restore();
         c.fillStyle=blue;c.font='bold 16px Arial';c.fillText('PAYLOAD   /   SYS-02',24,231);
       }
       c.restore();
     }
   },mobile?512:1024,mobile?256:512);
   telemetry.transparent=false;telemetry.depthWrite=true;telemetry.side=T.FrontSide;
   function display(panel,x,y,z,w,h,angle=0){
     const g=new T.PlaneGeometry(w,h),uv=g.getAttribute('uv');
     for(let i=0;i<uv.count;i++)uv.setXY(i,((panel%2)+.01+.98*uv.getX(i))/2,
       1-((panel>>1)+.018+.964*(1-uv.getY(i)))/2);
     mesh(g,telemetry,x,y,z,angle);
   }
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
   shuttle([[.82,.91,1.022,.803,.046],[1.57,.971,1.447,.745,.107],[2.22,.962,1.501,.737,.059],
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
     beam([.829,-7.012,carZ+f*.821],[1.569,-6.592,carZ+f*.751],.083,amberBody,.102);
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
   // Low equipment housings on the rear return frame the skylight.
   // The sand exit remains open below the projecting eaves on both sides.
   for(const f of [-1,1]){
     const wing=f<0?-26.17:26.37;
     box(wing,-.594,-125.85,f<0?3.67:4.07,.314,9.43,graphite);
     box(wing,-.561,-121.09,f<0?3.67:4.07,.174,.106,garnet);
     for(const z of [-129.31,-122.37])stepLight(wing,-.763,z,2.461);
     box(f*15.98,.154,-133.63,12.98,.527,2.532,silver);
     for(const k of [11.75,15.98,20.21])ventTop(f*k,.418,-133.63,3.84,2.37);
     box(f*23.85,-.011,-128.78,.2,.166,14.54,graphite);
   }
   // A pedestrian route reaches the doors along the clear side of the taxi.
   for(const z of [-99.42,-96.43,-93.57,-90.16,-88.126]){
     for(const f of [-1,1])beam([-1.11+f*.56,-7.966,z+.392],[-1.11,-7.966,z],.092,ivory,.018);
   }
   for(const x of [-1.834,-.386])box(x,-7.979,-94.331,.058,.016,13.58,amber);
   // The bridge sees two projecting, dark-glass control booths. Sloped
   // glazing and the clipped corners leave the landing visible between them.
   for(const f of [-1,1]){
     const x=f*13.71;
     box(x,1.871,-106.18,19.44,4.03,13.75,graphite);
     box(x,1.864,-99.18,19.71,3.739,.61,0x253845,0,0,.175);
     for(let i=0;i<9;i++){
       const u=x+(i-4)*2.093;
       box(u,1.952,-98.821,1.973,2.986,.14,i%3?0x263d4a:0x304956,0,0,.175);
       box(u,2.97,-98.565,1.966,.159,.061,i%3?0x536a73:0x65808a,0,0,.175);
       box(u+1.046,1.966,-98.742,.112,3.131,.196,iron,0,0,.175);
     }
     box(x,3.821,-106.12,20.11,.459,15.781,porcelain);
     box(x,4.102,-106.12,20.194,.143,15.83,alum);
     roofLight(12.65*f,-.095,-121.4,13.11,4.68,5,3);
     for(const a of [6.45,13.87,21.29]){
       box(a*f,-.064,-122.68,.123,.102,16.85,alum);
       box(a*f,4.194,-106.06,.113,.085,15.29,steel);
     }
     box(x,4.238,-106.81,19.83,.097,.177,metal);
     box(x,4.24,-98.55,20,.12,.32,steel);
     box(21.64*f,4.439,-105.41,2.65,.63,5.91,steel);
     ventTop(21.64*f,4.754,-105.41,2.65,5.91);
     for(const u of [6.81,16.03])box(u*f,-.058,-128.8,8.64,.114,.32,steel);
     box(x,.117,-106.26,19.784,.592,14.889,porcelain);
     box(x,-.174,-98.829,19.79,.235,.181,silver);
     box(x,-.451,-100.212,19.37,.343,3.238,graphite);
     box(x,-.53,-98.571,19.401,.141,.151,white);
     box(x,-.822,-101.861,19.728,.424,.277,garnet);
     box(x,-4.409,-101.824,19.741,.361,.271,garnet);
     box(x,-4.192,-101.792,19.747,.067,.316,porcelain);
     for(const u of [9.08,15.81,23.08]){
       const k=f*u;
       beam([k,-4.126,-101.756],[k+f*.172,-.554,-99.046],.408,porcelain,.537);
       beam([k,-4.126,-101.756],[k,-.536,-101.381],.442,iron,.437);
       box(k,-6.299,-101.828,.348,3.37,.388,porcelain);
     }
     // Chamfered front trim, two panels at the base of each concrete leg.
     box(f*5.34,-6.776,-100.04,.607,1.894,.907,garnet);
     box(f*5.34,-5.792,-100.04,.614,.084,.918,ivory);
     box(f*5.34,-5.304,-100.04,.617,.871,.92,alum);
     box(f*5.536,-4.615,-98.779,6.211,.379,.22,ivory);
     box(f*5.536,-4.486,-98.659,6.231,.151,.033,garnet);
     box(f*8.693,-4.631,-100.242,.225,.473,3.274,alum);
     box(f*8.819,-4.514,-100.242,.038,.163,3.274,garnet);
     stepLight(f*3.55,-4.733,-100.227,2.396);
     label(f*5.426,-4.782,-98.611,4.72,f<0?'中控楼   01':'二楼   ↑',
       f<0?'CONTROL   /   ARRIVALS':'STAIRS   /   DISPATCH',0,'white',.734);
     // Twin rooftop communications masts with amber position lights.
     const mast=f*10.38;
     rod([mast,4.147,-111.2],[mast,8.54,-111.2],.096,iron);
     box(mast,4.81,-111.2,.378,1.731,.354,silver);
     box(mast,8.56,-111.2,.175,.269,.174,amber);
     for(const y of [6.31,7.38])box(mast,y,-111.2,1.42,.083,.113,steel);
     for(const h of [1.25,2.87]){
       box(23.604*f,h,-106.458,.218,1.32,12.52,alum);
       for(let j=0;j<8;j++)box(23.754*f,h,-112.1+1.57*j,.093,1.21,1.374,blueGrey);
     }
   }
   box(0,1.153,-112.701,10.247,2.62,20.88,iron);
   box(0,2.59,-112.601,10.503,.288,21.211,alum);
   roofLight(0,2.734,-120.65,9.23,3.41,4,2);
   for(const k of [-1,1])box(k*4.91,2.784,-111.91,.188,.156,18.92,metal);
   box(0,1.182,-102.162,8.298,1.641,.295,black);
   for(let j=-3;j<=3;j++)box(j*1.126,1.157,-101.961,1.014,1.49,.18,j%2?0x375164:blueGrey);
   box(0,-.489,-101.845,7.711,.936,.58,garnet);
   label(0,-.426,-101.521,5.489,'中控楼   /   02','CENTRAL DISPATCH',0,'white',.841);
   // Distinct floor bands make the ground and upper arrivals readable
   // when looking up from the roadway or down across the two galleries.
   for(const [base,top] of [[-8,-4.6],[-4.4,-.44]]){
     const up=base> -5;
     for(const signX of [-1,1]){
       const t=2.695*signX;
       box(t,base+1.429,-102,.187,2.859,.354,graphite);
       box(t,base+2.487,-101.814,.087,.596,.028,white);
       box(t+.25*signX,base+1.452,-101.818,.242,.372,.037,black);
       box(t+.25*signX,base+1.485,-101.794,.172,.146,.026,blue);
       box(signX*1.693,base+.012,-105.153,.068,.019,6.035,silver);
       box(signX*1.694,base+.018,-103.452,.042,.018,2.751,white);
     }
     box(0,base+2.889,-102.018,5.663,.181,.361,graphite);
     stepLight(0,base+2.791,-102.018,3.011);
     for(const f of [-1,1]){
       const U=v=>v*f;
       for(const x of [3.84,8.716,15.02,20.083]){
         stepLight(U(x),top-.164,-105.57,3.629,half,up?blue:white);
         patch(U(x),base,-105.57,4.687,5.104,pool);
       }
       for(const z of [-111.77,-118.88,-125.82,-129.07]){
         stepLight(U(20.447),top-.207,z,3.635);
       }
       for(const z of [-118.889,-122.932,-126.872,-130.454]){
         stepLight(U(5.663),top-.137,z,4.16,0,up?blue:white);
       }
       box(U(10.052),base+2.446,-118.882,.104,.165,5.509,up?0xffc321:cherry);
       box(U(10.052),base+.227,-118.882,.103,.392,5.514,graphite);
       box(U(11.128),base+1.295,-103.721,.63,.298,.073,garnet);
       box(U(11.127),base+1.511,-103.724,.619,.081,.061,ivory);
       box(U(6.154),base+.014,-125.38,.092,.022,11.642,up?0x35758c:alum);
       box(U(6.197),base+.012,-129.676,5.912,.02,.082,up?blue:amber);
       const flank=U(12.201);
       box(flank,base+1.755,-116.124,.081,3.153,.066,white);
       for(const h of [.48,1.219])box(U(16.32),base+h,-131.873,14.289,.114,.071,h<1?iron:wood);
       box(U(16.32),base+2.36,-131.874,14.289,.283,.078,blueGrey);
       for(let k=0;k<13;k++)box(U(19.896+k*.269),base+1.637,-131.818,.152,3.245,.116,wood);
       // White stone walls give way to the dark flight-control display.
       box(U(7.59),base+1.668,-131.853,4.8,3.324,.118,up?0x304862:graphite);
       display(2,U(7.59),base+1.762,-131.784,4.426,2.375);
       for(const delta of [-2.918,2.918])box(U(6.99)+delta,base+1.684,-131.843,.059,3.126,.099,white);
       box(U(22.50),top-.073,-124.204,2.83,.109,.092,silver);
       lamps.push([U(5.81),top-.701,-122.98,up?0x8ecbf8:0xf5e9d8,13],
         [U(18.08),top-.633,-124.387,0xe1ebf8,13],
         [U(12.52),top-.663,-105.84,up?0xbcd7ff:0xfef0cf,11]);
     }
     const panelZ=up?-110.32:-114.39,deskZ=up?-108.21:-112.32;
     box(0,base+1.666,panelZ+.128,4.612,3.228,.084,up?0x324361:graphite);
     display(0,0,base+1.892,panelZ+.176,3.898,1.877);
     for(const f of [-1,1])box(f*2.191,base+1.564,panelZ+.187,.065,2.916,.032,white);
     box(0,base+.016,deskZ,5.227,.019,1.439,up?blue:amber);
     box(0,base+.041,deskZ,5.093,.039,1.306,black);
     box(0,base+1.729,-131.836,9.72,3.391,.102,up?0x183953:0x193342);
     display(1,0,base+1.849,-131.767,8.92,2.629);
     stepLight(0,top-.149,up?-108.003:-111.084,4.635);
     lamps.push([0,top-.771,up?-107.57:-111.204,up?0x9fc6ff:0xf8e9d3,15]);
     const axis=up?3.111:3.09;
     for(const f of [-1,1])box(f*axis,base+1.362,-116,.157,2.724,.264,graphite);
     box(0,base+2.8,-116,6.407,.174,.328,graphite);
     label(0,base+3.064,-115.85,4.411,up?'调度室   02':'控制大厅','FLIGHT OPERATIONS',0,'white',.447);
   }
   // East and west overlooks share a clear, double-height lobby. The
   // west stair bay is warm and the east one is lit in cold daylight.
   for(const f of [-1,1]){
     const x=f*8.75,warm=f<0,light=warm?amber:blue;
     box(x,-.554,-112.5,6.34,.218,6.414,metal);
     for(let j=0;j<3;j++)box(x,-.682,-114.585+2.075*j,5.879,.074,1.961,white);
     const glassY=-4.548;
     for(const z of [-109,-116]){
       box(x,glassY,z,6.78,.272,.117,iron);
       box(x,glassY-.086,z+.062,6.48,.054,.059,white);
     }
     box(x,-6.396,-115.849,5.887,2.592,.126,graphite);
     display(3,x,-6.422,-115.776,5.465,2.298);
     box(f*23.844,-2.511,-120.33,.075,2.277,3.681,graphite);
     display(warm?2:3,f*23.796,-2.501,-120.326,3.456,1.859,-f*half);
     for(const z of [-118.401,-122.227])box(f*23.844,-2.519,z,.093,2.727,.061,light);
     box(f*14.69,-4.007,-115.819,4.851,6.973,.113,warm?0x602e2d:0x394351);
     for(const h of [-4.904,-4.663,-4.413])box(f*14.698,h,-115.729,4.813,.137,.094,warm?cherry:silver);
     label(f*14.689,-4.538,-115.652,3.359,warm?'西梯   01 / 02':'东梯   01 / 02',
       warm?'WEST RETURN':'EAST RETURN',0,'white',.805);
     stepLight(f*14.7,-2.251,-115.635,3.273,0,light);
     for(const h of [-7.978,-4.378])for(const u of [13.47,15.91]){
       box(u*f,h,-108.563,2.043,.016,.077,light);
     }
     for(const a of [12.2,14.7,17.2]){
       beam([f*a,-5.191,-113.4],[f*a,a<14?-6.973:-3.373,-109],.08,ivory);
     }
     lamps.push([x,-2.146,-112.381,0xcae1f5,15],[14.67*f,-2.61,-114.14,warm?0xffa361:0xb2d1ff,11]);
     for(const side of [-1,1]){
       const z=-110.81+side*1.83;
       box(f*23.974,-6.588,z,.356,2.833,.173,graphite);
     }
     box(f*23.991,-5.183,-110.805,.422,.197,3.827,graphite);
     label(f*24.221,-4.847,-110.805,3.17,f>0?'中控东门':'中控西门','CONTROL  /  01',f*half,'white',.5);
     label(f*23.754,-4.847,-110.805,3.226,f>0?'二员    ↑':'宿舍楼    ↑',
       f>0?'STAFF ACCESS  02':'RESIDENTIAL BLOCK',-f*half,'gold',.5);
   }
   // Upstairs lounge and the east opening cut directly into the sand.
   for(const z of [-126.03,-122.37]){
     box(23.992,-2.983,z,.46,2.824,.192,graphite);
     box(23.764,-2.898,z,.059,1.872,.085,white);
   }
   box(24.016,-1.59,-124.2,.44,.173,3.921,black);
   box(24.017,-4.385,-124.2,.459,.029,3.572,alum);
   label(23.77,-1.17,-124.2,3.357,'沙地   ↑','SAND EXIT',-half,'sand',.643);
   label(24.26,-1.174,-124.2,3.357,'中控楼   02','CONTROL ROOM',half,'white',.643);
   for(let x=17.9;x<23.4;x+=.713)box(x,-4.379,-123.333,.409,.021,.083,white);
   box(21.43,-2.738,-131.64,4.201,2.477,.111,graphite);
   label(21.43,-2.267,-131.576,3.883,'中控 / 东翼','EAST LOUNGE',0,'white',.832);
   for(const h of [-3.325,-3.185,-3.045])box(21.42,h,-131.569,3.412,.037,.039,silver);
 }
 part('hub');
 for(const z of [-91.77,-90.82]){
   box(0,-7.993,z,11.71,.012,.082,ivory);
 }
 for(const x of [-5.78,-3.93,-1.8,1.8,3.93,5.78]){
   box(x,-7.99,-91.28,.052,.011,.88,cream);
 }
 // The lower canal path runs through a sheltered service level below
 // warehouse 02. Daylight reaches it from the quay and from the rear stair.
 part('staff');
 {
   const ink=0x253745,sea=0x287679,drab=0x889c95;
   box(67.5,-8.226,-89.25,16.93,.034,14.43,ink);
   for(const x of [59.361,75.611]){
     box(x,-8.383,-89.21,.165,.199,14.356,metal);
     box(x,-8.497,-89.21,.103,.042,14.288,orange);
   }
   for(const x of [59.132,75.868]){
     box(x,-9.861,-89.226,.124,1.298,14.437,sea);
     box(x,-9.159,-89.226,.132,.095,14.389,cream);
     box(x,-10.492,-89.226,.147,.215,14.383,ink);
   }
   for(const [l,r] of [[59,61.41],[64.68,70.62],[73.77,76]]){
     const x=(l+r)/2;
     box(x,-9.898,-89.525,r-l,1.243,.236,sea);
     box(x,-9.217,-89.525,r-l,.104,.248,yellow);
   }
   for(const z of [-84.56,-88.17,-91.76,-95.33]){
     box(67.5,-8.313,z,16.96,.128,.133,metal);
     for(const x of [63.01,72.34]){
       stepLight(x,-8.425,z,1.892);
       patch(x,-10.599,z,5.53,3.411,pool);
     }
   }
   for(const [x,z] of [[62.1,-91.87],[73.33,-93.3],[65.52,-85.47],[73,-85.51]])
     lamps.push([x,-8.615,z,0xc3ecfc,7]);
   for(const x of [63.61,69.29]){
     box(x,-9.397,-81.931,.214,2.365,.463,ink);
     box(x,-9.384,-81.693,.191,.566,.05,yellow);
   }
   label(72.53,-8.986,-81.87,4.34,'二员   /   下层','SERVICE PASSAGE',0,'white',.829);
   label(68.031,-8.763,-89.381,3.842,'工业区   →','REAR STEPS',0,'aqua',.693);
   label(67.41,-8.81,-89.654,3.78,'临水通道   ↑','CANAL WALK',pi,'gold',.695);
   for(const x of [57.28,77.49]){
     for(let j=0;j<4;j++)box(x,-10.579,-73.761-.36*j,1.706,.018,.066,cream);
   }
   for(const z of [-74.97,-72.52])box(67,-10.588,z,25.56,.019,.099,drab);
   for(let i=0;i<13;i++)box(55.01+1.997*i,-10.582,-73.839,.072,.012,2.643,ink);
   for(let i=0;i<6;i++)box(74.5,-8.027,-103.33-i*.25,2.796,.083,.076,steel);
   for(const x of [73,76]){
     box(x,-9.403,-99.75,.207,2.42,6.5,ink);
     beam([x,-6.959,-103],[x,-9.559,-96.5],.057,white);
   }
   // A dark concrete curb and amber service rail bound the new industrial lane.
   for(const x of [77.31,80.08])box(x,-7.964,-110.617,.147,.114,11.03,alum);
   for(let j=0;j<5;j++)box(75.791,-7.983,-95.33-1.141*j,.132,.008,.725,ivory);
 }
 // The yellow staff hut is immediately west of the secure pipe yard.
 // The lower lanes and freight depot stay in their original world frame.
 {
   const origin=plan.parcels.staff;
   let lamp=fixtures('staff');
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
   for(const prop of plan.art){
     if(prop.part!=='staff'||prop.style!=='rig')continue;
     const b={...prop,x:origin.U(prop.x,prop.z),z:origin.V(prop.x,prop.z)};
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
       lamp(x,-6.56,z-.48,0xffe3ac,4.8);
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
   const hut=plan.parcels.hut;
   part('staff',hut);
   lamp=(x,y,z,color,power)=>lamps.push([hut.X(x,z),y,hut.Z(x,z),color,power]);
   // Grey kick panels with a thin mustard sight line inside. The exterior
   // shell faces the sand and the water in ochre and pale ceramic panels.
   const floorTile=tile(0x48545d,1,1,1.52);
   B(47.3,-.026,-88.82,13.2,.063,10.12,floorTile);
   for(const [z,f] of [[-94,-1],[-83.65,1]]){
     for(const [l,r] of f===1?[[40.5,54.1]]:[[40.5,48.15],[50.85,54.1]]){
       const x=(l+r)/2,w=r-l;
       B(x,2.03,z+.117*f,w,3.87,.045,gold);
       B(x,3.56,z+.146*f,w,.85,.037,powder);
       B(x,2.42,z-.113*f,w,2.98,.04,powder);
       B(x,.77,z-.111*f,w,1.05,.035,slate);
       B(x,1.31,z-.142*f,w,.106,.034,gold);
       B(x,.163,z+.158*f,w,.309,.095,lead);
       for(let u=l+.08;u<r;u+=1.84)B(u,2.08,z+.146*f,.022,3.67,.019,lead);
     }
     if(f===1)continue;
     B(49.5,3.457,z,2.7,1.144,.29,gold);
     for(const k of [-1,1])B(49.5+k*1.365,1.426,z,.16,2.852,.39,ink);
     B(49.5,2.808,z,2.91,.213,.4,black);
     B(49.5,2.696,z,.97,.041,.18,white);
     B(49.5,.014,z,2.64,.025,.257,steel);
     label(49.5,-4.618,z-.214,3.46,'二员   /   02','STAFF ACCESS    /    02',pi,'gold',.841);
     label(49.5,-4.621,z+.216,3.11,'沙地   ↑','NORTH EXIT',0,'gold',.794);
   }
   for(const [x,k,n,s] of [[40.6,-1,-94,-89.9],[40.6,-1,-87,-83.65],[54,1,-94,-88.15],[54,1,-85.25,-83.65]]){
     const z=(n+s)*.5,d=s-n;
     B(x+.119*k,2.018,z,.046,3.72,d,gold);
     B(x+.146*k,3.56,z,.037,.85,d,powder);
     B(x-.112*k,2.42,z,.04,2.98,d,powder);
     B(x-.116*k,.77,z,.04,1.05,d,slate);
     B(x-.141*k,1.31,z,.02,.106,d,gold);
     B(x+.134*k,.16,z,.093,.315,d,iron);
   }
   for(const z of [-88.17,-85.23])B(54,1.43,z,.42,2.86,.16,ink);
   B(54,2.867,-86.7,.42,.224,3.09,ink);
   B(54,2.742,-86.7,.16,.023,1.29,white);
   B(54,3.437,-86.7,.284,.941,3.09,gold);
   label(53.778,-4.55,-86.7,3.08,'黄管  /  刷卡通行','PIPE ACCESS    /    STAFF 02',-half,'gold',.798);
   label(54.23,-4.55,-86.7,2.77,'二员小屋','STAFF 02',half,'aqua',.798);
   // Black proximity reader on the left jamb, at the height of the yellow stripe.
   B(53.831,1.46,-88.5,.133,.759,.347,ink);
   B(53.761,1.46,-88.5,.018,.663,.296,black);
   const nfc=stamp((c,w,h)=>{
     c.fillStyle='#0a151c';c.fillRect(0,0,w,h);
     c.strokeStyle='#fce798';c.lineWidth=6;c.lineCap='round';
     for(let r=21;r<=70;r+=16){c.beginPath();c.arc(26,81,r,-.72,.72);c.stroke()}
     c.strokeStyle='#d4e1e8';c.lineWidth=4;
     c.strokeRect(27,149,74,47);c.fillStyle='#d4e1e8';c.fillRect(28,159,70,8);
   },128,224);
   sign(53.748,-6.52,-88.5,.251,.462,nfc,-half);
   stepLight(53.31,-4.38,-86.7,2.174,half);
   lamp(53.05,-5.91,-87.36,0x9fe6ff,6);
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
     lamp(x,-5.06,z,0xc8e9fc,9);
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
     B(53.708,1.934,-89.554+j*.476,.239,.762,.785,slate);
     B(53.565,2.09,-89.554+j*.476,.058,.205,.537,black);
     B(53.53,2.09,-89.554+j*.476,.031,.088,.129,j<0?signal:amber);
     tube([53.778,2.27,-89.554+j*.476],[53.778,3.746,-89.554+j*.476],.045,metal);
   }
   for(const x of [48.18,50.82])B(x,.011,-90.46,.058,.009,6.72,0xb6ad71);
   for(const x of [49.04,50.29,51.54,52.79])for(const k of [-1,1])
     B(x,.018,-86.7+k*.182,.527,.015,.095,ivory,.78*k);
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
   lamp=fixtures('staff');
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
       lamp(x,-4.46,-112.41,0xcdeafa,14);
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
   for(const [x,z,r] of [[39.4,-84.37,.93],[45.3,-88.69,.86],[35.5,-94.13,.67],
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
   const n=mobile?3:5,points=[],uv=[],idx=[];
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
       beam(prev,next,.052,cream);prev=next;
     }
   }
 }
 const linen=mat(0xfff7e0,{side:T.DoubleSide,emissive:0x44433d}),canvasGold=mat(0xe7a82a,{side:T.DoubleSide,emissive:0x382300});
 part('westLink');
 for(const [x,u] of [[-57,-49.26]]){
   const a=[x,-4.75,-67.68],b=[u,-4.87,-67.68],c=[x,-6.18,-61.12],d=[u,-6.26,-61.12];
   shadeSail(a,b,c,canvasGold);
   shadeSail(b,d,c,linen);
   for(const x0 of [x,u])beam([x0,-5.16,-67.68],[x0,-6.51,-61.12],.118,ivory);
   patch((x+u)/2+1,-10.6,-64.65,10.44,8,shade);
 }
 await checkpoint(0.72);
 part('sand');
 const piers=plan.art.filter(b=>b.part==='sand'&&b.style==='rig').map(b=>[b.x,b.h,b.z]);
 for(const [i,{points,anchors}] of westSails(plan).entries()){
   shadeSail(...points,i%4===1?canvasGold:linen);
   for(let k=0;k<3;k++)beam(anchors[k],points[k],.052,iron);
 }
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
     if((z>=-99&&z<=-88)||(x>=42&&z>=-115&&z< -99))continue;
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
 for(const x of [-76,-57,-39,33,45]){
   const h=4.7+rand()*6.07;
   box(x,h*.5-8.5,-141.26,9.66,h+1,11.4,alum);
   box(x,h-8,-141.26,9.94,.44,11.62,iron);
   for(let i=0;i<4;i++)box(x,h-9.2-i*.24,-135.48,8.97,.13,.22,metal);
 }
 for(const [x,z] of [[-112,-119],[-98,-117],[-90,-120]]){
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
 // Freight line and its two approaches. The rail bed crosses the yard
 // without a step, continuing through the open load doors of hall 02.
 {
   const paving=worksPavement(K,plan),slate=0x273c4a,stainless=0xc5cecf,blacktop=0x41515a,
     safety=0xf3af1d,red=0xce4935,marine=0x146f9d,navy=0x304f68,sea=0x248c8a;
 await checkpoint(0.78);
   part('crosswalk');
   const grated=tile(0x65737c,1,1,3);
   for(const [l,r,n,s] of plan.bridgeDeck)box((l+r)/2,-5.55,(n+s)/2,r-l,.3,s-n,grated);
   // All six edges stop at the turns; no barrier across either elbow.
   for(const b of plan.art)if(b.part==='crosswalk'&&b.rail){
     const along=b.w>b.d,off=along?(Math.abs(b.z+55.44)<.01||Math.abs(b.z+44.44)<.01 ? .25:-.25):b.x>86?-.25:.25;
     const x=b.x+(along?0:off),z=b.z+(along?off:0);
     box(x,-5.386,z,b.w,.02,b.d,safety);
     box(x,-5.87,z,along?b.w:.42,.68,along ? .42:b.d,iron);
   }
   for(const x of [58.25,64.75,71.25,77.75,85.25])for(const z of [-55.2,-49.8]){
     box(x,-8.49,z,.75,5.25,.85,steel);
     box(x,-6.22,z,1.32,.34,1.14,iron);
   }
   for(const x of [83.25,88.75]){
     box(x,-8.49,-41.51,.75,5.25,.85,steel);
     box(x,-6.22,-41.51,1.32,.34,1.14,iron);
   }
   for(let i=0;i<10;i++)box(56.52+i*2.87,-5.385,-52.5,1.47,.015,.073,ivory);
   for(let i=0;i<3;i++)box(86,-5.385,-50.31+i*3.06,.073,.015,1.47,ivory);
   for(const [x,z,dir] of [[85.76,-52.46,-1],[86.04,-41.51,1]])for(const k of [-1,1])
     box(x+(dir>0?.28:k*.49),-5.384,z+(dir>0?k*.49:.28),1.4,.019,.18,ivory,k*dir*pi/4);
   for(const [x,z,face,title,caption] of [[88.85,-52.5,-half,'工业区   →','EAST TRANSFER'],[83.16,-41.5,half,'蓝室   →','H1  /  LABS']]){
     box(x,-4.36,z,.111,.87,2.91,black);
     label(x+Math.sin(face)*.061,-4.36,z,2.85,title,caption,face,'gold',.81);
   }
   part('works');
   paving(45,120,-128,-82);
   paving(56,81,-161,-128);paving(81,120,-149,-128);
   part('eastBridge');
   paving(55,64,-82,-55.5);
   paving(64,120,-82,-49);paving(64,126,-49,-46);
   paving(70,126,-46,-34);
   // The western lifting shed opens north and south onto the freight lane.
   // Recess the portals to keep both transfer doors into hall 01 clear.
   {
     const cx=59.985;
     for(const [z,f] of [[-79.9,-1],[-55.64,1]]){
       const v=z+f*.124;
       box(60.3,.492,v,10.42,.933,.268,slate);
       box(60.3,-.022,v,10.41,.113,.286,orange);
       for(let j=0;j<12;j++)box(55.44+j*.867,.483,v+f*.137,.122,.872,.107,metal);
       for(const p of [-1,1]){
         const x=cx+p*2.25;
         box(x,-5.66,z,.221,4.68,.333,slate);
         box(x,-6.739,z,.255,2.494,.349,safety);
         for(let j=0;j<4;j++)box(x,-7.57+j*.5,z,.27,.223,.356,black,0,.149*p);
       }
       box(cx,-3.049,z,4.92,.32,.421,safety);
       stepLight(cx,-3.204,z+f*.261,3.3);
       box(cx,-2.012,z+f*.127,4.9,1.229,.127,black);
       label(cx,-2.012,z+f*.194,4.81,'吊装室  01','01   /   TRANSFER BAY',f<0?pi:0,'gold',1.17);
       for(const i of [0,1,2])box(56.73,-1.766-.21*i,z+f*.128,1.772,.148,.109,steel);
     }
     box(55.082,-.15,-67.75,.287,2.12,24.38,slate);
     box(55.044,-1.235,-67.75,.244,.154,24.39,yellow);
     for(const z of [-74,-60]){
       box(55.092,-3.152,z,.281,1.41,8.04,blueGrey);
       for(let j=-2;j<=2;j++)box(55.05,-3.154,z+1.414*j,.32,1.372,.173,steel);
       label(54.867,-.251,z,5.44,'工业区   01','HOIST   /   WEST',-half,'white',1.38);
       for(const f of [-1,1]){
         box(65.6,-6.124,z+f*2.025,.322,3.746,.235,iron);
         box(65.6,-7.337,z+f*2.025,.347,1.326,.254,yellow);
       }
       box(65.6,-4.178,z,.367,.166,4.316,slate);
       stepLight(65.38,-4.114,z,2.63,half);
     }
     for(const x of [57.7,62.27]){
       box(x,.406,-67.75,.39,.529,23.83,iron);
       for(const z of [-77.18,-73.12,-65.15,-58.37])stepLight(x,.122,z,2.39,half);
     }
     for(const z of [-77.44,-72.99,-69.42,-65.27,-60.1,-56.88]){
       box(60.37,.632,z,9.94,.38,.255,metal);
       box(60.37,.442,z,9.96,.067,.393,slate);
     }
     for(const z of [-69.87,-68.96]){
       box(cx,-.112,z,9.11,.754,.346,yellow);
       box(cx,-.52,z,9.19,.129,.456,iron);
       box(cx,-.114,z,4.47,.773,.391,slate);
       for(const k of [-1,1]){
         rod([cx+k*2.31,-.435,z],[cx+k*2,-2.14,z],.064,steel);
         cyl(cx+k*2,-2.11,z,.252,.254,iron,10,0,half);
       }
     }
     box(60.115,-2.426,-69.42,5.71,.749,1.28,yellow);
     box(60.115,-2.81,-69.42,5.71,.097,1.288,slate);
     for(const f of [-1,1])sign(60.115,-2.407,-69.42+f*.651,4.54,.451,hazard,f<0?pi:0);
     for(const z of [-73.52,-60.52]){
       box(60.202,1.31,z,6.22,.385,4.57,metal);
       box(60.202,1.512,z,6.28,.105,4.63,ivory);
       for(let i=0;i<5;i++)box(60.202,1.582,z+.81*(i-2),5.86,.094,.543,iron);
     }
   }
   for(const [x,z,r,k] of [[79.99,-38.68,.115,steel],[80.33,-38.94,.085,marine]]){
     const y=-2.7+r;
     rod([x,y,z],[109.7,y,z],r,k);
     for(const u of [81.5,85.7,89.9,94.1,98.3,102.5,106.7])rod([u-.088,y,z],[u+.088,y,z],r+.034,black);
   }
   for(const x of [87.6,102.4]){
     stepLight(x,-3.351,-38.8,3.84);
     for(const side of [-1,1])beam([x+side*7.13,-4.55,-38.8],[x+side*5.54,-3.22,-38.8],.132,steel);
   }
   part('tanks');
   paving(70,112,-46,9,true);
   // The loading ramp, return ramp and drawbridge approach share the
   // collision endpoints. The upper road leaves the service lane open.
   const upperRoad=-4.4,traffic=tile(0x627078,1,1,4.97),lane=0xffdc80;
   const deckStart=-19,deckZ=(9+deckStart)/2,span=9-deckStart;
   box(74.9,upperRoad-.16,deckZ,9.8,.32,span,traffic);
   for(const f of [-1,1]){
     box(74.9+4.56*f,upperRoad-.43,deckZ,.44,.32,span,slate);
     const end=f<0&&plan.shore?-13:9;
     box(74.9+4.47*f,upperRoad+.006,(deckStart+end)/2,.107,.012,end-deckStart,ivory);
     if(f<0&&plan.shore)box(70.43,upperRoad+.006,4,.107,.012,10,ivory);
     // The centre lines peel away towards the toll canopy at the crest.
     const stop=plan.shore?-16.25:9;
     box(74.9+.125*f,upperRoad+.01,(deckStart+stop)/2,.079,.012,stop-deckStart,lane);
     for(const z of [-18.35,-13.55,4.5,8.25])box(74.9+4.74*f,upperRoad+.66,z,.11,.18,.38,amber);
   }
   for(const z of [-8.15,3.46])box(74.9,upperRoad-.53,z,9.69,.48,1.11,concrete);
   // Clip each stretch of the quay to its actual four survey points,
   // including the two oblique seams at the suspension bridge landing.
   if(plan.approach.length){
     part('approach');
     const elevation=(f,z)=>f.h+f.rise*(z-f.n)/f.d;
     for(const f of plan.approach){
       const verts=f.outline.map(([x,z])=>new T.Vector3(x,elevation(f,z),z));
       const geo=new T.BufferGeometry().setFromPoints(verts);
       geo.setIndex([0,2,1,0,3,2]);geo.computeVertexNormals();
       mesh(geo,traffic);
       const back=geo.clone();back.setIndex([0,1,2,0,2,3]);back.computeVertexNormals();
       mesh(back,slate,0,-.22,0);
     }
     const facing=mat(0x596b77,{side:T.DoubleSide});
     for(const [a,b] of plan.shoulders){
       const offset=(p,h)=>[p[0],p[1]+h,p[2]];
       const dist=Math.hypot(...a.map((v,i)=>v-b[i])),cuts=Math.ceil(dist/2.43);
       const g=new T.BufferGeometry();
       g.setFromPoints([new T.Vector3(...a),new T.Vector3(...b),new T.Vector3(b[0],-11.93,b[2]),new T.Vector3(a[0],-11.93,a[2])]);
       g.setIndex([0,2,1,0,3,2]);
       g.computeVertexNormals();
       mesh(g,facing);
       for(const [dh,width,color] of [[-.25,.28,slate],[.061,.156,concrete],[.53,.079,steel],[1.014,.109,ivory]])
         beam(offset(a,dh),offset(b,dh),width,color);
       for(let i=0;i<=cuts;i++){
         const [x,y,z]=a.map((v,j)=>v+(b[j]-v)*i/cuts);
         box(x,y+.543,z,.117,1.094,.122,iron);
         if(!(i%2))box(x,y+.957,z,.136,.116,.141,amber);
         box(x,(y-11.93)*.5,z,.351,y+11.93,.376,slate);
       }
     }
     const curve=[[96.5,-38.5],[96.5,-35],[99.36,-28],[99.5,-23],[99.11,-18],
       [98.18,-13],[96.66,-8],[95.98,-3],[95.91,2.29],[95.8,4.97]];
     const deck=(x,z,k)=>[x+k,-7.976+3.6*Math.min(1,Math.max(0,(z+23)/20)),z];
     for(let i=1;i<curve.length;i++){
       const [x,z]=curve[i-1],[u,v]=curve[i];
       for(const k of [-3.52,-.156,.156,3.52]){
         if(i>=8&&k>3)continue;
         beam(deck(x,z,k),deck(u,v,k),.043,Math.abs(k)>1?ivory:lane,.083);
       }
     }
     // A recessed rail bed picks up the industrial line at the canal.
     // The road with the paired yellow lines approaches from the tanks.
     const [lipX,lipZ]=plan.approach.at(-2).outline[3];
     const mouth=q=>[lipX+(q+4.9)*Math.SQRT1_2,upperRoad+.024,lipZ+(q+4.9)*Math.SQRT1_2];
     beam(deck(95.8,4.97,-3.52),mouth(-4.31),.043,ivory,.083);
     for(const z of [-32.73,-27.3]){
       for(const side of [-1,1])box(96.57+side*.52,-7.963,z,.222,.014,1.48,ivory,-side*.76);
     }
     box(100.47,-1.155,2.09,.258,6.49,.251,steel);
     box(100.47,-3.86,2.09,.298,1.07,.293,safety);
     beam([100.47,1.68,2.09],[98.01,2.22,2.09],.166,steel);
     box(98.33,2.12,2.09,1.26,.22,.49,iron);
     box(98.31,2.002,2.09,1.04,.087,.452,white);
     box(98.52,1.25,2.09,3.812,.98,.144,slate);
     label(98.52,1.26,2.014,3.73,'东区吊桥','E03   /   DRAWBRIDGE',pi,'gold',.92);
     label(98.52,1.26,2.166,3.73,'罐装区','E02   /   FILLING',0,'aqua',.92);
   }
   for(const b of plan.art)if(b.factoryGrade){
     part(b.part);
     const {x,z,w,d,h,rise,l,r,n,s}=b,theta=-Math.atan2(rise,d),length=Math.hypot(d,rise),highway=b.part==='tanks';
     const strip=(u,y,a,c,k)=>box(u,h+.5*rise+y,z,a,c,length,k,0,0,theta);
     strip(x,-.125,w,.25*Math.cos(theta),highway?traffic:iron);
     for(const f of [-1,1]){
       const edge=f>0?r:l;
       strip(edge-f*(highway?.43:.18),.009,.105,.015,highway?ivory:safety);
       if(highway)strip(x+f*.125,.009,.079,.015,lane);
       // Closed stringer: surface-level bullets cannot pass under the incline.
       if(b.guarded||f>0){
         const g=new T.BufferGeometry(),a=new T.Vector3(edge,h,n),c=new T.Vector3(edge,h+rise,s);
         const low=new T.Vector3(edge,-8,rise>0?s:n);
         g.setFromPoints(f*rise>0?[a,c,low]:[a,low,c]);g.computeVertexNormals();
         mesh(g,slate,0,0,0);
       }
       if(!b.guarded)continue;
       strip(edge,.12,.146,.246,highway?concrete:slate);
       strip(edge,.57,.067,.072,highway?alum:metal);
       strip(edge,1.006,.111,.092,highway?ivory:safety);
       const count=Math.ceil(d/1.8);
       for(let i=0;i<=count;i++){
         const top=h+rise*i/count;
         box(edge,(top-8)/2+.51,n+d*i/count,.124,top+9.02,.129,highway?steel:iron);
       }
     }
     if(!highway)for(let i=0;i<10;i++){
       const t=(i+.5)/10;
       box(x,h+rise*t+.015,n+d*t,w-.58,.016,.077,metal,0,0,theta);
     }
   }
   part('works');
   // The shared truck apron has two chained turns. Each sign faces
   // arriving players, with the raised loading bays visible beyond it.
   for(const [x,z,face,title,caption] of [
     [55.792,-108.14,-half,'工业区  →','FREIGHT  /  01'],
     [55.792,-91.72,-half,'南通道  →','FREIGHT  /  02'],
     [45.208,-102.62,half,'←  二号员工通道','STAFF 02']
   ]){
     box(x-Math.sin(face)*.052,-5.61,z,.099,1.01,3.59,black);
     label(x,-5.61,z,3.51,title,caption,face,'gold',.922);
   }
   // Staff 02 emerges onto a landscaped verge beside the truck checkpoint.
   for(const f of [-1,1]){
     const z=-86.76+f*1.76;
     box(58.42,-6.98,z,4.81,.46,.055,black);
     box(58.42,-6.72,z,4.81,.116,.059,safety);
     box(58.42,-7.82,z,4.81,.346,.06,iron);
     box(58.42,-5.21,z-f*.14,4.81,.144,.27,slate);
     box(58.42,-5.294,z-f*.14,3.73,.033,.135,white);
     box(60.84,-6.57,z,.17,2.86,.169,black);
     box(69.55,-2.83,-97.5+f*2.38,2.36,.24,.17,iron);
     box(69.55,-2.965,-97.5+f*2.38,2.17,.035,.105,white);
     box(69.55+f*1.27,-2.42,-97.5,.146,.071,6.36,safety);
     for(const v of [-100.35,-94.65]){
       box(69.55+f*.345,-4.48,v,.057,.434,.209,slate);
       box(69.55+f*.379,-4.48,v,.02,.29,.146,blue);
     }
   }
   box(60.86,-5.04,-86.76,.28,.55,3.86,iron);
   patch(60.39,-8,-86.76,3.87,3.71,pool);
   label(68.171,-2.5,-97.5,3.48,'工业区','01  /  FREIGHT',-half,'gold',.78);
   label(70.929,-2.5,-97.5,3.48,'二号员工通道','STAFF 02',half,'aqua',.78);
   for(const b of plan.art)if(b.barrier||b.hedge||b.marker||b.workbench){
     part(b.part);
     const {x,z,w,d,base:y,h}=b,t=h-y;
     if(b.hedge){
       box(x,y+t*.5,z,w,t,d,ivory);
       box(x,y+.083,z,w+.013,.079,d+.013,steel);
       G.hedge(x,h-.09,z,w-.14,d-.14,.26);
     }else if(b.marker){
       box(x,y+t*.5,z,w,t,d,slate);
       box(x,h-.252,z,w+.011,.329,d+.011,white);
     }else if(b.workbench){
       box(x,y+t*.46,z,w-.14,t*.92,d-.13,slate);
       box(x,h-.08,z,w,.16,d,stainless);
       for(const f of [-1,1]){
         box(x+f*w*.24,y+.43,z,w*.44,.64,d-.08,metal);
         box(x+f*w*.24,y+.67,z,.43,.054,d-.025,black);
       }
       box(x,h-.138,z,w+.012,.054,d+.012,safety);
     }else{
       box(x,y+t*.5,z,w,t,d,safety);
       box(x,h-.093,z,w+.013,.247,d+.013,black);
       box(x,h+.029,z,.26,.117,.128,blue);
       // A raised boom leaves a full-width running lane under the gantry.
       for(let i=0;i<12;i++)beam([x,h-.18+i*.301,z+.21+i*.083],
         [x,h-.18+(i+1)*.301,z+.21+(i+1)*.083],.135,i%2?slate:safety);
     }
   }
   part('works');
   for(const [x,z,w,h] of [[45,-97.76,3.76,2.88],[45,-108.5,5.5,3.75],[56,-97.5,5.5,3.75],[56,-86.76,3.76,2.88]]){
     for(const side of [-1,1]){
       const u=z+side*w/2;
       box(x,-8+h*.5,u,.41,h,.19,slate);
       box(x,-7.25,u,.43,1.5,.212,safety);
       for(let i=0;i<4;i++)box(x,-7.83+i*.34,u,.445,.15,.219,black,0,0,.2);
       box(x,-8+h-.48,u,.44,.54,.16,blue);
     }
     box(x,-7.915+h,z,.54,.17,w+.4,black);
     for(const f of [-1,1])box(x+.28*f,-7.9+h,z,.036,.068,w*.66,white);
     patch(x,-8,z,2.93,w*1.18,pool);
   }
   label(44.756,-4.52,-97.76,3.25,'工业区   ↑','EAST  /  LOADING',-half,'aqua',.808);
   label(45.241,-4.52,-97.76,3.31,'二号员工通道','STAFF 02',half,'aqua',.81);
   label(44.757,-3.55,-108.5,4.65,'工业区','01   /   PRODUCTION',-half,'gold',1.14);
   label(45.243,-3.55,-108.5,4.65,'二员   ·   中控桥','STAFF 02   /   CONTROL',half,'aqua',1.14);
   label(56.24,-4.52,-86.76,3.54,'二号员工通道','STAFF 02',half,'aqua',.879);
   label(55.75,-3.55,-97.5,4.65,'工业区','01   /   PRODUCTION',-half,'gold',1.14);
   label(56.25,-3.55,-97.5,4.65,'二员   ·   中控桥','STAFF 02   /   CONTROL',half,'aqua',1.14);
   for(const [id,n,s] of [['works',-160.05,-82],['eastBridge',-82,-48.24]]){
     part(id);
     for(const f of [-1,1]){
       const x=74+f*1.29;
       box(x,-7.991,(s+n)/2,.352,.015,s-n,slate);
       box(x,-7.979,(s+n)/2,.127,.022,s-n,stainless);
       for(let i=n+.37;i<s;i+=1.52)box(x,-7.977,i,.428,.026,.114,metal);
     }
   }
   // The blue plaza is 2.6 m above the loading apron.
   part('eastBridge');
   for(let i=1;i<plan.transfer.length;i++){
     const [a,h]=plan.transfer[i-1],[b,k]=plan.transfer[i],x=(a+b)/2,y=(h+k)/2;
     const ang=Math.atan2(k-h,b-a),run=Math.hypot(b-a,k-h);
     box(x,y-.16/Math.cos(ang),-52.5,run+.145,.32,6.02,tile(0x8f9a9d,1,1,2),0,ang);
     const count=Math.ceil((b-a)/1.5);
     for(const f of [-1,1]){
       const z=-52.5+2.94*f;
       if(h!==k||f>0){
         for(const [dh,w,m] of [[-.33,.5,slate],[.07,.19,iron],[.55,.052,stainless],[1.021,.093,safety]])
           box(x,y+dh,z,run,w,.134,m,0,ang);
         for(let j=0;j<=count;j++){
           if(j===0&&i>1&&f>0)continue;
           const u=a+(b-a)*j/count,v=h+(k-h)*j/count;
           box(u,v+.44,z,.104,1.15,.118,slate);
           box(u,v+.97,z,.14,.157,.14,amber);
         }
       }
       box(x,y+.02,z-f*.31,run,.018,.085,ivory,0,ang);
       box(x,y+.029,z-f*.69,run,.02,.11,safety,0,ang);
       for(let j=0;j<4;j++)box(a+(j+.5)*(b-a)/4,h+(j+.5)*(k-h)/4+.023,z-f*.997,.38,.018,.099,cream,0,ang);
     }
   }
   for(const z of [-55.44,-49.56]){
     box(55.02,-3.21,z,.29,4.61,.34,black);
     box(55.02,-3.09,z,.31,2.09,.36,marine);
   }
   box(55.02,-.83,-52.5,.29,1.25,6.46,slate);
   label(54.85,-.85,-52.5,5.01,'工业区   ·   罐装区','EAST  /  TRANSFER BRIDGE',-half,'gold',1.13);
   label(55.19,-.85,-52.5,5.01,'北广场   ·   蓝室','H1  /  NORTH PLAZA',half,'aqua',1.13);
   box(55.12,-1.496,-52.5,.34,.044,3.18,white);
   for(const i of [1,3]){
     const [x,h]=plan.transfer[i-1],[u,k]=plan.transfer[i];
     const y=(h+k)/2-.69;
     box((x+u)/2,(-11.7+y)*.5,-52.5,1.17,11.7+y,5.15,metal);
   }
   part('estuary');
   poolPiece(77.93,-47.5,46.14,25);
   poolPiece(80.93,-1.5,52.14,67);
   // Continue the canal behind the laboratories; the western bulkhead
   // closes the unmodelled side of the water from the loading yard.
   box(54.72,-7.74,-24.94,.59,8.01,39.88,concrete);
   box(54.72,-3.77,-24.94,.75,.33,39.88,iron);
   box(61.55,-7.41,-4.9,13.8,7.6,.48,metal);
   box(67.98,-7.41,2.55,.85,7.6,15.17,iron);
   part('farQuay');
   box(69,-9.7,9,2.36,3.71,.8,slate);
    box(69,-5.567,9.071,2.35,4.788,.334,concrete);
    box(69,-3.182,9.071,2.49,.16,.416,safety);
   for(let i=0;i<10;i++){
     const z=-44+i*5.38;
     box(69.77,-9.41,z,.42,2.76,.48,iron);
     box(69.56,-8.32,z,.082,.45,.49,safety);
   }
   part('works');
   // The blue yard shuttles use the same collision dimensions on the
   // loading apron, the service lane and the high road.
   function shuttle({x,z,w,d,base,slope=0}){
     const side=w>d,width=Math.min(w,d),length=Math.max(w,d),front=length/2;
     const tilt=-Math.atan(slope),rise=-Math.sin(tilt),run=Math.cos(tilt);
     const Y=(y,v)=>base+y*run+v*rise,Z=(y,v)=>z+v*run-y*rise;
     const panel=(u,y,v,a,c,e,m)=>side?box(x-v,base+y,z+u,e,c,a,m):box(x+u,Y(y,v),Z(y,v),a,c,e,m,0,0,tilt);
     const axle=(u,y,v,r,h,m)=>side?cyl(x-v,base+y,z+u,r,h,m,10,0,half):cyl(x+u,Y(y,v),Z(y,v),r,h,m,10,half);
     const at=(u,y,v)=>new T.Vector3(side?x-v:x+u,side?base+y:Y(y,v),side?z+u:Z(y,v));
     function hull(path,m){
       const tris=[];let last;
       for(const [v,r,y,h] of path){
         const ring=[[-r*.72,y],[r*.72,y],[r,y+.13],[r,h-.12],[r*.78,h],[-r*.78,h],[-r,h-.12],[-r,y+.13]]
           .map(([u,k])=>at(u,k,v-front));
         if(last)for(let i=0;i<8;i++){
           const j=(i+1)%8;tris.push(last[i],last[j],ring[i],last[j],ring[j],ring[i]);
         }else for(let i=1;i<7;i++)tris.push(ring[0],ring[i+1],ring[i]);
         last=ring;
       }
       for(let i=1;i<7;i++)tris.push(last[0],last[i],last[i+1]);
       const g=new T.BufferGeometry().setFromPoints(tris);g.computeVertexNormals();mesh(g,m,0,0,0);
     }
     if(!slope)patch(x,base,z,1.41*w,1.41*d);
     panel(0,.52,.34,width-.53,.423,length-.82,black);
     panel(0,.82,1.13,width-.11,.38,length-2.28,iron);
     panel(0,1.98,1.13,width-.12,2.14,length-2.44,0x224269);
     panel(0,3.2,1.13,width-.052,.32,length-2.42,powder);
     // The cargo module rides behind a low, autonomous tow pod. Keep
     // its nose at the top of the smaller of the two physical volumes.
     hull([[.024,width*.41,.22,.69],[.63,width*.492,.165,1.031],
           [1.31,width*.49,.17,1.19],[2.44,width*.423,.27,1.15]],ivory);
     hull([[0,width*.287,.24,.642],[.53,width*.328,.65,.99],
           [1.19,width*.344,.9,1.192],[2.42,width*.32,.91,1.166]],0x132632);
     panel(0,.427,-front-.01,width*.493,.162,.047,black);
     panel(0,2.29,-front+2.33,width-.343,1.704,.083,0x172c3e);
     panel(0,3.065,-front+2.273,width-.46,.047,.041,steel);
     panel(0,1.5,-front+2.273,width-.8,.061,.041,slate);
     for(const f of [-1,1]){
       const u=f*width*.5;
       panel(u*.642,.523,-front+.011,.32,.084,.058,white);
       panel(u*.82,.77,front,.33,.147,.087,red);
       panel(u*.8,3.19,-front+2.32,.21,.069,.076,amber);
       panel(u-f*.046,2.94,1.13,.035,.11,length-2.57,steel);
       panel(u-f*.047,1.117,1.13,.038,.047,length-2.57,blue);
       const arrows=[];
       for(let i=0;i<3;i++){
         const v=1.69-i*.624;
         for(const k of [-1,1]){
           const p=(t,l)=>at(u-f*.05,2+k*.805*t,v+l+.54*t);
           const a=p(0,0),b=p(0,.48),c=p(1,.48),d=p(1,0);
           if(f*k<0)arrows.push(a,b,c,a,c,d);else arrows.push(a,d,c,a,c,b);
         }
       }
       const g=new T.BufferGeometry().setFromPoints(arrows);g.computeVertexNormals();mesh(g,powder,0,0,0);
       for(const v of [-front+.99,front-2.05,front-.91]){
         axle(u-f*.182,.465,v,.464,.358,black);
         axle(u,.465,v,.379,.037,steel);
         axle(u+f*.022,.465,v,.318,.044,slate);
       }
       for(const v of [2.41-front,front-.171])panel(u-f*.03,2.08,v,.103,2.17,.107,alum);
       panel(f*.53,2.11,front-.066,.083,2.06,.104,alum);
       panel(f*.53,2.09,front+.003,.22,.072,.078,steel);
     }
     panel(0,2.06,front-.064,.054,2.13,.09,slate);
   }
   // A shunting truck, battery tug and transport cradle on the main line.
   const taper=(x,y,z,r,t,k)=>cyl(x,y,z,r,t,k,mobile?12:20,0,half);
   for(const b of plan.art)if(b.vehicle){
     part(b.part);
     if(b.vehicle==='shuttle'){shuttle(b);continue}
     const {x,z,w,d,vehicle}=b,rail=vehicle==='tanker',tug=vehicle==='tow';
     const B=(u,h,v,a,c,e,k,r=0)=>box(x+u,h-8,z+v,a,c,e,k,0,0,r);
     const tire=rail?.402:tug?.35:.508;
     B(0,tire+.098,0,w*.91,.59,d-.125,black);
     B(0,tire+.41,0,w,.21,d,rail?navy:iron);
     patch(x,-8,z,1.6*w,1.3*d);
     for(const side of [-1,1]){
       B(0,.55,side*(d/2-.087),w-.17,.32,.21,slate);
       for(const f of [-1,1]){
         B(f*w*.38,.61,side*(d/2+.027),.368,.098,.056,side<0?red:amber);
         for(const extra of (tug?[0]:[0,rail?1.074:1.206])){
           const u=x+f*(w/2-.23),v=z+side*(d/2-tire-.335-extra);
           cyl(u,-8+tire,v,tire,.382,black,12,half);
           cyl(u+f*.196,-8+tire,v,tire*.633,.06,metal,12,half);
           cyl(u+f*.237,-8+tire,v,tire*.313,.041,tug?safety:alum,10,half);
         }
       }
     }
     if(rail){
       const head=-5.37;
       taper(x,head,z,1.508,18.62,ivory);
       taper(x,head,z-4.81,1.518,2.33,navy);
       for(const v of [-6.21,-3.4,2.07,4.39,7.3])taper(x,head,z+v,1.53,.118,steel);
       for(const f of [-1,1]){
         mesh(new T.SphereGeometry(1,mobile?12:18,8).scale(1.49,1.49,.56),stainless,x,head,z+9.31*f);
         taper(x,head,z+9.77*f,.886,.209,blacktop);
         taper(x,head,z+9.92*f,.614,.187,alum);
         taper(x,head,z+10.04*f,.486,.121,slate);
         taper(x,head,z+10.12*f,.37,.056,safety);
         for(const v of [1.49,8.79]){
           const p=z+v*f;
           B(0,1.09,v*f,3.24,.453,1.08,iron);
           taper(x,head,p,1.571,.694,slate);
           for(const t of [-1,1]){
             mesh(new T.RingGeometry(1.474,1.892,8,1,pi/8),black,x,head,p+t*.347,t<0?pi:0);
             B(t*1.51,1.36,v*f,.387,.92,.9,slate);
             B(t*1.706,1.42,v*f,.043,.239,.64,safety);
           }
           mesh(new T.CylinderGeometry(1.887,1.887,.687,8,1,true,pi/8),iron,x,head,p,0,0,half);
           for(let i=0;i<8;i++){
             const a=pi/4*i+pi/8;
             B(Math.sin(a)*1.76,2.63+Math.cos(a)*1.76,v*f,.116,.12,.816,steel);
           }
         }
         B(f*1.63,.996,0,.097,.114,20.64,safety);
         B(f*1.53,2.59,4.69,.059,.227,4.25,marine);
         label(x+f*1.533,head,z-4.83,2.22,'R – 04','ORBITAL STAGE',half*f,'white',.642);
       }
     }else if(tug){
       B(0,1.003,0,2.73,.599,4.117,safety);
       B(0,1.622,-.63,2.38,.778,2.18,slate);
       B(0,1.855,-.69,2.45,.641,2.23,0x466679);
       B(0,2.243,-.63,2.612,.157,2.53,orange);
       for(const f of [-1,1])for(const j of [-1,1])B(f*1.16,1.83,j*1.104-.69,.096,.77,.098,black);
       for(let i=0;i<8;i++)B(0,1.351,.681+i*.161,2.12,.031,.097,iron);
       B(0,1.34,1.995,.89,.136,.14,safety);
     }else{
       B(0,1.92,-1.119,w-.3,2.08,4.76,navy);
       for(const f of [-1,1]){
         B(f*(w/2-.14),2.33,-1.119,.08,.98,4.61,marine);
         for(let j=0;j<8;j++)B(f*(w/2-.12),1.89,-3.24+j*.621,.098,1.81,.062,stainless);
         B(f*1.355,1.578,2.43,.177,.966,2.32,ivory);
         B(f*1.34,2.302,2.55,.154,.58,1.84,0x315366);
         B(f*1.28,1.35,3.648,.233,.154,.07,white);
       }
       B(0,1.728,2.42,w-.32,1.264,2.31,marine);
       B(0,2.369,2.47,w-.43,.86,2.24,0x203b52);
       B(0,2.938,2.31,w-.13,.303,2.65,ivory);
       B(0,2.009,3.559,w-.474,.096,.18,slate);
       B(0,1.462,3.602,1.81,.705,.11,iron);
       for(let i=0;i<10;i++)B((i-4.5)*.157,1.464,3.68,.057,.54,.063,slate);
       B(0,1.038,3.708,1.618,.08,.066,amber);
     }
   }
   part('works');
   for(const b of plan.art)if(b.worksLight){
     part(b.part);
     const {x,z}=b;
     box(x,-4.77,z,.25,6.46,.25,slate);
     box(x,-7.534,z,.328,.92,.32,metal);
     for(const f of [-1,1]){
       beam([x,-1.85,z],[x+f*1.26,-1.23,z],.088,slate);
       box(x+1.11*f,-1.35,z,.72,.096,.24,black,0,f*.44);
       box(x+1.11*f,-1.405,z,.61,.022,.202,white,0,f*.44);
     }
   }
   part('works');
   for(const [x,k] of [[75.94,steel],[76.49,safety]]){
     rod([x,-2.42,-112],[x,-2.42,-101.69],.18,k);
     for(const z of [-110.7,-106.44,-102.19]){
       box(76.38,-2.707,z,1.417,.173,.273,iron);
       rod([x,-2.42,z-.081],[x,-2.42,z+.081],.23,blacktop);
     }
   }
   // Loading lights and catch rails close out the service end of the line.
   for(const x of [72.71,75.29]){
     box(x,-7.24,-160.15,.45,1.52,.481,red);
     box(x,-6.75,-159.86,.478,.39,.112,black);
   }
   box(74,-6.9,-160.07,3.63,.331,.19,red);
   label(74,-4.66,-160.841,4.8,'北装卸场','01  /  RAIL SIDING',0,'gold',1.18);
   box(63.01,-2.68,-141.917,11.29,.414,.282,slate);
   for(const x of [58.4,67.7]){
     box(x,-2.86,-147.22,.402,.61,9.84,safety);
     stepLight(x,-3.142,-147.22,5.03,half);
   }
   label(63.01,-3.095,-141.769,4.69,'北装卸场','01  /  RAIL SIDING',0,'gold',1.08);
   box(63.01,-3.095,-141.876,4.782,1.181,.127,iron);
   for(const x of [60.48,65.05])for(const z of [-151.68,-142.61]){
     box(x,-2.79,z,4.6,.349,.227,metal);
   }
   for(const x of [64.84,75.41])box(x,-4.772,-160.85,5.22,.214,.146,amber);
   label(119.87,-5.311,-96,4.06,'打印室  →','01  /  PRINT',-half,'white');
   part('eastBridge');
   label(125.846,-5.046,-40.25,4.73,'装卸场  03','EAST LOADING',-half,'gold');
   // The canal skirting continues below the actual H1 and H4 walls.
   part('estuary');
   for(const [x,z,l,h,accent] of [[54.6,-35.5,18,11.4,0x40b481],[54.36,-16,20,8.45,0x2a8fbf],[68.4,2.5,14.98,6.96,0x4cad77]]){
     const roof=h-8;
     box(x,-8+h*.5,z,.48,h,l,powder);
     box(x+.206,roof-1.01,z,.472,2.056,l+.069,slate);
     box(x+.255,roof-.139,z,.81,.31,l+.24,alum);
     box(x+.349,roof-2.024,z,.457,.129,l+.32,accent);
     box(x+.391,roof-2.95,z,.317,.93,l-.53,0x2c495c);
     const n=Math.ceil(l/1.33);
     for(let i=0;i<n;i++)box(x+.58,roof-2.95,z-l/2+(i+.5)*l/n,.22,.97,.084,black);
     for(const f of [-1,1]){
       box(x+.384,roof-h*.44,z+f*(l/2-.44),.66,h*.8,.39,steel);
       box(x+.4,roof-3.27,z+f*(l/2-1.06),.4,3.28,.341,accent);
     }
     if(x<60){
       for(let i=0;i<4;i++){
         const v=z-l/2+(i+.5)*l/4;
         box(x+.57,-6.39,v,.246,7.46,.398,slate);
         box(x+.746,-4.172,v,.69,.17,.49,metal);
         box(x+1.015,-4.271,v,.156,.059,.447,white);
       }
     }
   }
   // Seal the end around the corner at the laboratory waterline.
   box(68.415,-4.454,-4.97,.623,6.973,.23,steel);
   box(68.39,-1.218,-4.956,.85,.347,.365,metal);
   box(64.23,-2.6,-5.045,8.452,2.071,.172,iron);
   for(let j=0;j<7;j++)box(60.589+1.181*j,-2.57,-5.183,1.036,1.661,.096,metal);
   box(64.211,-1.49,-5.228,8.537,.129,.356,0x4cad77);
   label(55.131,2.298,-35.5,6.2,'蓝室    /    H1','CORE LABORATORY',half,'aqua',1.423);
   // The new H1 service road now runs underneath the utility pipe rack.
   // Anchor its braces at the wall and keep the full playable width free.
   const lift=plan.shore?2.7:0;
   for(const z of [-41,-34,-27,-20,-13,-6]){
     box(55.84,-5.263+lift,z,1.488,.242,.34,iron);
     beam([55.113,-6.686+lift,z],[56.337,-5.22+lift,z],.131,iron);
     box(56.21,-5.106+lift,z,.94,.167,.365,steel);
   }
   for(const [x,r,k] of [[55.854,.316,alum],[56.523,.266,safety]]){
     rod([x,-4.695+lift,-43.6],[x,-4.695+lift,-5.2],r,k);
     for(const z of [-42,-34,-26,-18,-10,-5.43])rod([x,-4.695+lift,z-.085],[x,-4.695+lift,z+.085],r+.053,blacktop);
   }
   for(const [z,span] of [[-57.75,4.5],[-47.25,4.5]])box(54.72,-9.53,z,.56,8.18,span,concrete);
   box(54.72,-8.76,-52.5,.56,6.57,6.05,steel);
   // High sign above the loading spur, visible on either approach.
   part('eastBridge');
   box(67.56,-5.028,-53.946,3.49,1.24,.17,slate);
   label(67.56,-5.028,-53.84,3.31,'←  北广场','BRIDGE  /  H1',0,'aqua',.85);
   for(const z of [-61,-71,-77.36]){
     box(65.248,-5.69,z,.274,4.52,.352,steel);
     for(const h of [-6.3,-4.87])box(65.076,h,z,.148,.41,.36,safety);
   }
   part('railBack');
   // Silhouette of the off-site loading cranes and warehouses.
   // All scenery remains beyond the solid perimeter.
   for(const [x,z,spin] of [[49.1,-146,1],[127.6,-88,-1]]){
     for(const s of [-1,1])for(const t of [-1,1])box(x+s*.91,1.3,z+t*.91,.26,20.78,.26,orange);
     for(let i=0;i<6;i++)for(const s of [-1,1]){
       const y=-6.83+3.02*i;
       beam([x+s*.92,y,z-.89],[x+s*.92,y+3.05,z+.89],.171,orange);
       beam([x-.89,y,z+s*.92],[x+.89,y+3.05,z+s*.92],.171,orange);
       box(x,y,z+s*.92,2.12,.116,.13,orange);
     }
     box(x,11.622,z,3.18,1.33,3.69,slate);
     box(x,12.461,z,3.64,.46,3.96,safety);
     for(const f of [-1,1])box(x,12.92+f*.55,z+spin*4.45,1.19,.155,24,safety);
     for(let j=0;j<22;j++)beam([x,12.37,z+spin*(j-7.48)],[x,13.47,z+spin*(j-6.44)],.17,orange);
     box(x,12.91,z-spin*6.47,2.76,1.79,3.23,steel);
     for(const f of [-1,1])beam([x+.77*f,12.25,z+spin*11.4],[x+.77*f,5.55,z+spin*11.4],.072,slate);
     box(x,5.46,z+spin*11.4,1.96,.54,.78,safety);
     beam([x,13.55,z-spin*6.94],[x,16.82,z],.076,iron);
     beam([x,16.82,z],[x,13.55,z+spin*15.22],.076,iron);
     box(x,15.14,z,.32,3.36,.32,orange);box(x,16.88,z,.21,.3,.21,amber);
   }
   for(const [x,z,w,d,h] of [[100,-161,32,13,13],[135,-117,19,21,10],[136,-72,17,23,10]]){
     box(x,h*.5-8.5,z,w,h+1,d,alum);
     box(x,h-8.97,z,w+.457,2.4,d+.315,iron);
     box(x,h-10.21,z,w+.48,.222,d+.34,orange);
     box(x,h-7.59,z,w+.58,.3,d+.66,ivory);
     for(let j=0;j<5;j++)box(x-w/2-.04,h-13.49,z+(j-2)*3.13,.287,3.61,2.33,steel);
   }
   part('farQuay');
   // Four low service units follow the shore outside the tank fence.
   // Preserve the three main, accessible pressure tanks as landmarks.
   for(const [x,z,w,d,h] of [[117.4,-33,5.6,5.87,5.75],[119.12,-22,6.82,9.57,3.92],
                            [117.75,-11,4.96,5.2,4.26],[97,16,4.13,3.96,3.42]]){
     const top=h-8;
     box(x,(top-9)*.5,z,w,top+9,d,steel);
     box(x,top-.65,z,w+.13,.86,d+.12,navy);
     box(x,top-.129,z,w+.18,.22,d+.16,safety);
     box(x,top+.083,z,w+.33,.21,d+.34,slate);
     box(x-w/2,top-2.2,z,.16,1.82,d*.53,iron);
     for(const f of [-1,1])box(x-w/2,top-2.48,z+d*.414*f,.29,2.72,.16,ivory);
     ventTop(x,top+.188,z,w*.78,d*.79);
   }
   for(const z of [-31.65,-24.25,-16.85,-9.45,-2.05,5.35]){
     box(113.5,-2.9,z,.42,10.2,.35,slate);
     box(113.5,2.06,z,2.81,.26,.47,alum);
     beam([113.5,.78,z],[112.4,2.12,z],.18,slate);
   }
   for(const [x,r,k] of [[112.83,.313,safety],[114.05,.57,iron]])rod([x,2.21+r,-41],[x,2.21+r,10],r,k);
 }
 // The print bay and its two transverse pressure-shell sections. The white
 // hulls are open at both ends and sit over a steel mounting bed.
 await checkpoint(0.8);
 part('printing');
 {
   const floor=-8,upper=-4.4,ochre=0xf1a61f,ink=0x222f3d,slate=0x455562,slip=0x0c6383,
     fog=0xc4d0d4,light=0xe5eceb,resin=0x1a91b6,deep=0x143b53,signal=0xcf5137;
   const b=(x,y,z,w,h,d,m,r=0,a=0,t=0)=>box(x,y+floor,z,w,h,d,m,r,a,t);
   const brace=(x,y,z,u,v,p,g,m,d=g)=>beam([x,y+floor,z],[u,v+floor,p],g,m,d);
   // Loading door numbers, painted directly onto both faces of the bays.
   function bayNumber(x,z,k,face){
     for(const [v,bars] of [[-.413,'012345'],[.413,['','12','01643','01236'][k]]]){
       for(const a of bars){
         const [u,h,w,d]=[[0,.52,.59,.111],[.31,.26,.116,.44],[.31,-.26,.116,.44],
           [0,-.52,.59,.111],[-.31,-.26,.116,.44],[-.31,.26,.116,.44],[0,0,.59,.11]][a];
         b(x,4.64+h,z-face*(v+u),.019,d,w,light);
       }
     }
   }
   for(const f of [-1,1]){
     const x=79.3+f*.119;
     b(x,6.48,-97.5,.05,1.36,24.94,slate);
     b(x,7.14,-97.5,.055,.095,24.94,ochre);
     b(x,8.18,-97.5,.05,1.72,24.94,ink);
     for(let j=0;j<10;j++){
       const z=-108.73+2.495*j;
       b(x+f*.039,8.18,z,.04,1.52,2.365,j%3===1?0x5e8394:0x507080);
       b(x+f*.067,8.9,z,.06,.065,2.355,steel);
     }
     for(let j=0;j<3;j++){
       const z=-97.5+(j-1)*7.91;
       for(const s of [-1,1]){
         b(x+f*.009,2.88,z+3.205*s,.057,5.76,.89,ochre);
         b(x+f*.05,2.86,z+2.83*s,.052,5.72,.15,black);
         b(x+f*.059,.74,z+3.126*s,.052,1.48,.31,ink);
         if(!mobile)for(let n=0;n<5;n++)b(x+f*.092,.21+n*.253,z+3.126*s,.026,.117,.332,yellow,0,0,.42*s);
       }
       if(j!==1){
         b(x,2.9,z,.052,5.78,5.5,alum);
         for(const s of [-1,1]){
           b(x+f*.031,2.87,z+s*1.372,.027,5.56,2.7,powder);
           b(x+f*.056,3.95,z+s*1.307,.023,4.37,.39,ochre,0,0,.581*s);
           b(x+f*.04,1.07,z+s*1.37,.048,.1,2.677,steel);
         }
         b(x+f*.075,2.14,z,.035,.245,5.5,slate);
         b(x+f*.076,.178,z,.035,.355,5.5,slate);
         b(x+f*.084,2.85,z,.019,5.7,.047,ink);
         b(x+f*.098,4.65,z,.035,1.53,1.943,slate);
         bayNumber(x+f*.124,z,j+1,f);
       }else{
         b(x+f*.089,5.899,z,.139,.401,5.74,slate);
         b(x+f*.123,5.72,z,.14,.083,5.54,white);
         b(x+f*.082,6.47,z,.091,1.21,5.49,ink);
         label(x+f*.144,-1.54,z,5.16,f<0?'打印室    /    02':'二员通道   ↑',f<0?'PRINT HALL    •    LINE 02':'STAFF ACCESS    /    WEST',f<0?-half:half,'gold',1.1);
         b(x+f*.1,1.21,z-3.4,.11,.45,.29,ink);
         b(x+f*.163,1.315,z-3.4,.02,.074,.211,blue);
       }
     }
   }
   // Two long lintels bookend the work lane. The eastern door stays
   // open at ground level underneath the glazed control room.
   for(const f of [-1,1]){
     const z=-97.5+f*12.5;
     for(const j of [-1,1]){
       const p=z+j*.136;
       b(94.28,8.56,p,29.95,1.97,.093,slate);
       b(94.28,7.54,p,29.95,.127,.095,ochre);
       for(let n=0;n<12;n++){
         const u=80.56+2.494*n;
         b(u,8.58,p+j*.062,2.319,1.471,.069,j===f?0x567488:0x8faebb);
       }
       for(const x of [79.71,84.09,96.59,101.28,108.86])b(x,3.69,p,.235,7.32,.128,steel);
       for(const s of [-1,1]){
         b(90+s*2.61,2.41,p,.41,4.82,.166,ochre);
         b(90+s*2.53,.78,p+j*.097,.229,1.56,.062,slate);
         b(104+s*1.523,1.445,p,.19,2.89,.116,iron);
       }
       b(90,5.434,p,5.64,1.39,.15,ink);
       b(90,4.758,p+j*.104,4.61,.074,.08,white);
       b(104,3.06,p,3.17,.352,.15,ink);
       b(104,3.03,p+j*.089,.768,.081,.032,blue);
       if(j===f||j===-1)label(90,-2.53,p+j*.091,4.93,j===f?'北厂    /    打印室':'组装室   ↑',
         j!==f?'ASSEMBLY    /    SOUTH':f<0?'PRINT LAB    /    CARGO':'PRINT LAB    /    NORTH',j>0?0:pi,'gold',1.09);
     }
     b(94.28,9.76,z+f*.244,30.07,.312,.36,iron);
   }
   for(const j of [-1,1]){
     const x=109.27+j*.132;
     b(x,8.41,-97.5,.071,2.39,25,slate);
     b(x,7.17,-97.5,.086,.155,25,resin);
     for(let n=0;n<6;n++)b(x+j*.052,8.46,-107.93+n*4.163,.082,1.86,3.928,0x52788e);
     b(x,3.089,-97.5,.139,.383,3.33,ink);
     b(x+j*.088,3,-97.5,.057,.076,2.42,blue);
     for(const s of [-1,1])b(x,1.455,-97.5+s*1.584,.126,2.91,.17,ink);
   }
   // The cargo canopy is part of the same solid roof. Suspended edge
   // lighting leaves the loading slope and the full lane below clear.
   const cap=plan.art.find(q=>q.part==='printing'&&q.eaves);
   const north=cap.z1,east=cap.x2;
   b(cap.x,9.86,north+.12,cap.w,.32,.22,slate);
   b(east-.12,9.86,cap.z,.22,.32,cap.d,slate);
   b(cap.x,9.78,north,cap.w,.076,.042,resin);
   b(east,9.78,cap.z,.042,.076,cap.d,resin);
   for(const x of [79.72,84.09,87.24,92.76,101.28,108.86]){
     b(x,9.76,north+2.16,.16,.29,4.32,steel);
     brace(x,8.85,-110.08,x,9.64,north+.39,.115,slate);
   }
   for(const z of [-109.59,-104.67,-99.47,-95.53,-90.26,-85.54]){
     b(east-1.66,9.76,z,3.32,.29,.16,steel);
     brace(109.38,8.85,z,east-.39,9.64,z,.115,slate);
   }
   for(const x of [81.85,90,97,105.34])b(x,9.85,north+.97,2.81,.116,.25,white);
   for(const z of [-107.13,-97.5,-87.83])b(east-.86,9.85,z,.25,.116,2.81,white);
   // Exposed sawtooth trusses and parallel roof lights above the high bay.
   b(94.278,9.91,-97.5,29.98,.072,24.93,tile(0x899ba2,1,1,4.1));
   for(const x of [79.68,86.87,94.22,101.58,108.82])b(x,10.378,-97.5,.151,.122,24.58,steel);
   for(const z of [-109.59,-100.37,-85.54])b(94.28,10.403,z,29.71,.151,.192,steel);
   for(const x of [82.65,89.73,96.87,104.65])roofLight(x,2.335,-93.02,2.46,11.77,2,4);
   for(const z of [-107.79,-102.65,-97.5,-92.35,-87.21]){
     for(const y of [8.43,9.52])b(94.28,y,z,29.56,.174,.25,steel);
     for(let i=0;i<14;i++)brace(79.53+i*2.11,i%2?8.49:9.45,z,81.64+i*2.11,i%2?9.45:8.49,z,.091,fog,.131);
     for(const x of [84.19,92.05,99.93,105.5]){
       b(x,8.22,z,3.13,.197,.478,slate);
       b(x,8.113,z,2.91,.039,.322,white);
     }
   }
   for(const x of [82.65,89.73,96.87,104.65]){
     b(x,9.81,-97.5,2.96,.087,24.61,light);
     for(let i=0;i<6;i++)b(x,9.735,-107.68+i*4.08,2.42,.082,3.62,white);
   }
   for(const x of [80.62,93.8,100.39,108.4]){
     b(x,7.99,-97.5,.244,.421,24.78,iron);
     b(x,7.766,-97.5,.35,.081,24.77,fog);
   }
   for(const x of [84.27,104.17]){
     b(x,10.63,-104.42,5.58,.73,3.64,metal);
     b(x,11.038,-104.42,5.75,.124,3.74,alum);
     ventTop(x,3.1,-104.42,5.75,3.74);
     for(let i=0;i<4;i++)b(x,10.427+i*.153,-102.59,4.94,.072,.092,ink);
   }
   // High-visibility bridge flanges and two solid-ended stair stringers.
   for(const s of [-1,1]){
     const z=-97.5+2.5*s;
     b(89.08,3.241,z,13.5,.642,.171,light);
     b(89.08,3.063,z+s*.099,13.5,.121,.049,ochre);
     b(89.08,2.905,z,13.5,.065,.18,ink);
     for(const x of [82.7,87.41,93.24]){
       for(const j of [-1,1]){
         if(x===82.7&&j<0)continue;
         brace(x+j*.119,1.94,z-s*.306,x+j*1.16,3.01,z-s*.306,.151,slate,.141);
       }
     }
     b(97,1.69,z+s*.164,2.17,3.327,.054,0xbd8218);
     b(97,1.131,z+s*.129,2.17,.167,.056,slate);
     for(const x of [95.8,98.2]){
       brace(x,3.42,z,x,.064,z+s*7.175,.137,ochre,.091);
     }
   }
   b(82.367,3.26,-97.5,.159,.666,5.03,light);
   b(82.275,3.106,-97.5,.049,.106,5.03,ochre);
   for(const u of [84.7,90.11,95.99,103.4,107.63]){
     stepLight(u,-4.805,-97.5,2.007,half);
     patch(u,floor,-97.5,4.57,4.24,pool);
   }
   // A segment of a cylinder with a horizontal chord at the walkable
   // height. Open bores make genuine alternate lines of sight.
   function hull(x0,x1,y,z,alongZ){
     const box=alongZ?(a,b,c,w,h,d,m)=>K.box(c,b,a,d,h,w,m):K.box;
     const mesh=alongZ?(g,m,a,b,c,ry=0,rz=0)=>K.mesh(g,m,c,b,a,ry-half,rz):K.mesh;
     const cyl=alongZ?(a,b,c,r,h,m,s)=>A.cyl(c,b,a,r,h,m,s,0,half):A.cyl;
     const patch=alongZ?(a,b,c,w,d,m)=>A.patch(c,b,a,d,w,m):A.patch;
     const l=x1-x0,mid=x0+l*.5,cy=y+1.22,n=mobile?24:36;
     const skin=(r,x,s,m,inside=false)=>{
       const a=Math.asin(1.22/r);
       const g=new T.CylinderGeometry(r,r,s,n,1,true,-a,pi+2*a);
       if(inside){
         const index=g.index.array;
         for(let i=0;i<index.length;i+=3){const u=index[i+1];index[i+1]=index[i];index[i]=u}
         const normal=g.attributes.normal.array;
         for(let i=0;i<normal.length;i++)normal[i]*=-1;
       }
       mesh(g,m,x,cy,z,0,half);
     };
     skin(1.904,mid,l,0xd9e2e4);
     skin(1.811,mid,l,slate,true);
     for(let i=1;i<5;i++){
       const x=x0+l*i/5;
       skin(1.948,x,.107,i===3?ochre:steel);
       skin(1.794,x,.172,ink,true);
       if(i%2)skin(1.788,x,.029,blue,true);
     }
     for(const f of [-1,1]){
       const x=mid+f*l/2;
       skin(1.96,x-f*.103,.206,ink);
       skin(1.976,x-f*.068,.074,f>0?ochre:resin);
       skin(1.785,x-f*.095,.19,metal,true);
       const a=Math.asin(1.22/1.976);
       mesh(new T.RingGeometry(1.784,1.973,n,1,-a,pi+2*a),light,x+f*.008,cy,z,f*half);
       for(let i=0;i<12;i++){
         const t=-.48+i*(pi+.96)/11;
         cyl(x+f*.021,cy+1.88*Math.sin(t),z+1.88*Math.cos(t),.052,.035,iron,6,half);
       }
       box(mid,y+.16,z+f*1.484,l,.32,.257,iron);
       box(mid,y+.33,z+f*1.408,l,.037,.15,ochre);
       box(mid,y+.126,z+f*1.639,l,.252,.155,alum);
       box(mid,y+.711,z+f*1.69,l,.062,.051,white);
       box(mid,y+.033,z+f*1.233,l,.023,.1,amber);
       for(let i=0;i<4;i++){
         const k=x0+.18+i*(l-.36)/3;
         box(k,y+.21,z+f*1.788,.303,.408,.22,slate);
         box(k,y+.395,z+f*1.824,.245,.118,.216,orange);
       }
     }
     if(!alongZ)box(mid,y+.021,z,l+.117,.014,2.57,tile(0x6e8895,1,1,1.88));
     box(mid,y+2.986,z,l,.052,.151,white);
     for(const f of [-1,1]){
       box(mid+f*(l*.5+.136),y+.021,z,.224,.015,2.63,slate);
       patch(mid+f*(l*.5-.85),y+.012,z,4.14,2.71,pool);
     }
   }
   for(const b of plan.art)if(b.factoryHull){
     part(b.part);
     hull(b.l,b.r,b.base,b.center,b.alongZ);
   }
   part('printing');
   // Print carriage, cyan workpiece and captive tool head.
   {
     const x=84.48,z=-90.85;
     patch(x,floor,z,8.82,5.36);
     b(x,.463,z,5.48,.913,3.341,ink);
     b(x,.97,z,5.61,.18,3.44,alum);
     b(x,1.064,z,4.63,.047,3.22,slate);
     for(const f of [-1,1]){
       b(x,.522,z+f*1.677,5.16,.528,.092,ochre);
       b(x,.148,z+f*1.667,5.16,.076,.088,steel);
       for(let i=-2;i<=2;i++)b(x+i*.998,.539,z+f*1.73,.044,.556,.041,ink);
       const u=x+f*2.44;
       b(u,2.212,z,.529,2.298,3.41,slate);
       b(u+f*.271,2.332,z,.038,1.727,2.92,light);
       b(u+f*.313,2.748,z,.065,.24,2.95,resin);
       b(u+f*.341,2.02,z,.035,.68,1.939,deep);
       if(f===1)sign(u+.366,-5.98,z,1.679,.628,screen,half);
       for(const s of [-1,1]){
         b(u,2.161,z+s*1.677,.548,2.21,.12,ochre);
         b(u,3.177,z+s*1.677,.564,.32,.158,ink);
         b(u,3.213,z+s*1.766,.335,.084,.032,blue);
       }
       b(x,1.093,z+f*1.452,4.37,.083,.128,fog);
       b(x,2.748,z+f*.577,4.41,.106,.118,white);
     }
     b(x,3.072,z,4.49,.592,1.18,light);
     b(x,3.399,z,5.63,.109,1.246,ink);
     b(x+.32,3.106,z,1.253,.713,1.258,slip);
     b(x+.32,2.721,z,.641,.145,.77,ink);
     cyl(x+.32,-5.469,z,.185,.279,metal,12);
     cyl(x+.32,-5.637,z,.112,.085,blue,10);
     for(let i=0;i<9;i++){
       const r=.545-.017*i;
       cyl(x+.32,-6.86+i*.076,z,r,.075,i===8?blue:i%2?slip:resin,14);
     }
     patch(x+.32,-6.932,z,2.86,2.62,pool);
   }
   // Control room trim and an open service lane between both stairheads.
   b(105.18,6.82,-97.5,8.02,.242,24.71,slate);
   b(101.246,6.553,-97.5,.2,.398,24.71,light);
   b(101.136,6.501,-97.5,.052,.133,24.71,resin);
   b(98.284,3.363,-97.5,.192,.416,24.65,iron);
   for(const z of [-104.9,-97.5,-90.1]){
     b(101.27,6.43,z,.252,.541,3.12,ink);
     b(101.29,6.14,z,.283,.043,2.21,white);
     stepLight(104,-1.489,z,3.68,half);
     stepLight(104,-4.851,z,3.68,half);
     patch(104,upper,z,5.64,5.31,pool);
     if(z!==-97.5){
       b(98.184,3.305,z,.096,.171,7.6,yellow);
       b(100.53,.585,z+.2,2.004,1.17,1.152,slip);
       b(100.53,1.16,z+.2,2.01,.119,1.17,alum);
       for(let i=0;i<3;i++){
         b(100.53,.289+.317*i,z+.2,2.026,.046,1.214,ink);
         b(100.53,.385+.317*i,z+.2,2.038,.053,.551,steel);
       }
     }
   }
   label(101.074,-1.577,-97.5,2.882,'打印控制    2F','CONTROL    /    02',-half,'aqua',.439);
   for(const [z,f] of [[-102.07,1],[-92.93,-1]]){
     b(104,6.458,z,2.693,.448,.198,slate);
     b(104,6.276,z,2.039,.045,.248,blue);
     b(107.261,5.363,z+f*.127,2.912,1.477,.082,ink);
     sign(107.261,-2.637,z+f*.18,2.777,1.377,screen,f>0?0:pi);
   }
   for(const z of [-100.77,-94.24]){
     b(108.97,1.918,z,.155,1.236,2.77,ink);
     sign(108.877,-6.087,z,2.63,1.11,screen,-half);
   }
   b(108.72,.769,-94.86,.853,1.536,1.328,slate);
   for(let i=0;i<6;i++)b(108.28,.264+i*.196,-94.86,.037,.088,1.154,black);
   // Blue anti-static flooring, kick rails and a diagnostic wall seen
   // through the bore of the upper cylinder. All use the shared batches.
   b(103.731,3.608,-97.5,11.061,.014,24.766,tile(0x6b899c,1,1,2.44));
   b(90.269,3.608,-97.5,15.858,.014,4.997,tile(0x697888,1,1,2.39));
   b(103.731,3.39,-97.5,11.045,.032,24.764,tile(0x88969d,1,1,2.44));
   b(90.269,3.389,-97.5,15.821,.031,4.984,slate);
   for(const f of [-1,1]){
     const z=-97.5+1.865*f;
     b(90.154,3.624,z,15.04,.01,.087,ivory);
     b(90.154,3.626,z+.155*f,15.04,.009,.092,ochre);
     b(99.613+f*1.055,3.625,-97.5, .077,.015,24.172,light);
     b(104+f*1.071,3.625,-97.5,.061,.013,24.174,alum);
     for(const k of [-1,1]){
       const a=-97.5+f*4.57;
       b(104,6.41,a+k*.147,2.666,.394,.152,ink);
       b(104,6.364,a+k*.233,1.341,.073,.034,blue);
       b(104+k*1.36,5.038,a,.153,2.836,.262,slate);
       b(104+k*1.36,4.71,a,.157,.164,.27,resin);
     }
     for(const a of [-101.26,-93.74]){
       b(104,3.176,a,3.21,.373,.22,slate);
       b(104,3.123,a+.126*f,.923,.059,.038,blue);
       b(104+1.54*f,1.551,a,.132,3.102,.239,iron);
       b(104+1.54*f,.741,a,.14,1.448,.26,ochre);
     }
     const w=-97.5+f*8.347;
     b(109.138,5.132,w,.059,2.894,7.827,0x708897);
     b(109.091,4.363,w,.078,.917,7.816,slate);
     b(109.046,4.847,w,.018,.069,7.817,blue);
     b(109.084,5.748,w,.087,.579,3.131,ink);
     for(let i=0;i<4;i++)b(109.025,5.548+.131*i,w,.053,.052,2.99,alum);
     b(109.112,1.333,w,.128,.253,7.828,resin);
     b(109.101,1.552,w,.124,.055,7.817,slate);
     b(109.113,2.665,w,.116,.59,2.88,slate);
     for(let i=0;i<4;i++)b(109.045,2.473+.121*i,w,.031,.052,2.6,metal);
     for(const x of [102.8,105.2]){
       b(x,3.246,w,.149,.264,7.733,steel);
       b(x,6.578,w,.116,.187,7.727,steel);
     }
   }
   b(109.087,5.104,-97.5,.152,2.941,8.949,slate);
   b(108.986,5.222,-97.5,.081,2.25,7.814,ink);
   b(108.932,5.224,-97.5,.047,2.029,7.593,0x082032);
   b(108.96,4.012,-97.5,.117,.062,7.774,resin);
   b(108.925,6.403,-97.5,.133,.067,7.671,white);
   for(const f of [-1,1]){
     sign(108.887,-2.81,-97.5+2.464*f,2.44,1.385,screen,-half);
     for(let i=0;i<6;i++)b(108.891,4.371,-97.5+f*(1.45+.426*i),.021,.064,.341,i===4?amber:blue);
     b(108.893,5.238,-97.5+1.158*f,.022,1.709,.021,metal);
   }
   for(const [r,w,m] of [[.74,.028,blue],[.66,.031,slip],[.511,.096,resin],[.372,.032,light],[.243,.016,blue]])
     mesh(new T.RingGeometry(r-w,r,36),m,108.898,-2.81,-97.5,-half);
   for(let i=0;i<12;i++){
     const t=i*pi/6;
     b(108.871,5.19+.545*Math.cos(t),-97.5+.545*Math.sin(t),.047,.199,.06,i%3===0?amber:light,0,0,t);
   }
   b(108.866,5.19,-97.5,.037,.088,.25,blue);
   b(108.866,5.19,-97.5,.036,.25,.088,blue);
   // Overhead transfer gantry parked in the northern loading court.
   {
     const x=98.15,z=-119.85;
     for(const f of [-1,1]){
       const u=x+3.34*f;
       patch(u,floor,z,2.76,3.14);
       b(u,.211,z,.686,.422,1.334,slate);
       b(u,3.022,z,.566,5.411,1.11,ochre);
       for(const s of [-1,1]){
         b(u,3.024,z+s*.557,.627,5.413,.131,yellow);
         b(u,1.14,z+s*.617,.643,1.412,.061,slate);
         for(let i=0;i<4;i++)b(u,.621+i*.331,z+s*.649,.536,.109,.029,yellow,0,.294*s);
         brace(u,4.092,z+s*.476,u-1.33*f,5.474,z+s*.476,.212,ochre,.194);
       }
       b(u,5.786,z,.782,.29,1.39,ink);
       b(u,6.008,z,.109,.224,.171,amber);
     }
     b(x,5.461,z,7.59,.73,1.018,yellow);
     for(const f of [-1,1]){
       b(x,5.388,z+f*.515,7.33,.209,.052,ink);
       b(x,5.071,z+f*.513,7.72,.099,.127,slate);
     }
     b(x,4.9,z,2.62,.343,1.149,metal);
     b(x,4.684,z,2.2,.176,.692,ink);
     for(const f of [-1,1]){
       rod([x+f*.807,-3.376,z],[x+f*.807,-4.674,z],.027,black);
       brace(x+f*.807,3.342,z,x+f*1.481,2.152,z,.09,slate);
     }
     b(x,3.27,z,2.051,.178,.298,orange);
     patch(x,floor,z,6.82,4.12);
     const u=x+.03;
     b(u,.351,z,4.31,.37,2.198,slate);
     b(u,.556,z,4.42,.11,2.231,ochre);
     cyl(u,-6.465,z,.91,3.931,alum,20,half);
     for(const f of [-1,1]){
       cyl(u+f*1.83,-6.465,z,.943,.26,iron,20,half);
       cyl(u+f*1.961,-6.465,z,.713,.072,steel,20,half);
       cyl(u+f*2.003,-6.465,z,.466,.062,ink,20,half);
       cyl(u+f*2.041,-6.465,z,.194,.026,orange,14,half);
       cyl(u+f*1.451,-6.465,z,.94,.147,ochre,20,half);
       for(const s of [-1,1]){
         cyl(u+f*1.532,-7.77,z+s*1.036,.226,.181,black,12,0,half);
         b(u+f*1.464,.794,z+s*.814,.365,.409,.279,metal);
       }
     }
   }
   // Edge lights and paint for the short freight approaches.
   for(const f of [-1,1]){
     const z=-97.5+12.5*f;
     for(const x of [90,104]){
       const y=x===90?4.69:2.874,w=x===90?4.58:2.78;
       stepLight(x,floor+y,z+f*.437,w);
       b(x,y+.178,z+f*.474,w+.611,.167,.933,slate);
       patch(x,floor,z+f*.738,w*1.32,3.94,pool);
     }
   }
   for(const z of [-104.38,-90.83]){
     for(const x of [80.39,88.12]){
       b(x,.012,z,.087,.019,5.292,light);
       for(const f of [-1,1])b(x+(x<84?.516:-.516),.012,z+f*2.646,1.11,.021,.086,light);
     }
     b(80.08,.014,z,.201,.023,4.31,ochre);
   }
 }
 // Southern works. A two-ended monorail lift hall shares a firewall
 // with a compressor assembly line and a glazed calibration gallery.
 await checkpoint(0.84);
 part('assembly');
 {
   const F=-8,U=-4.4,gold=0xf8ae18,slate=0x304651,navy=0x164265,azure=0x1972a2,
     zinc=0xc3cdd2,gun=0x263541,red=0xb33923,ribs=mobile?14:22;
   const line=(x,z,w,d,m=yellow,h=F)=>box(x,h+.022,z,w,.012,d,m);
   const tag=(x,y,z,w,title,caption,a=0,tint='gold')=>{
     box(x,y,z,w+.096,w/4+.084,.09,black,a);
     label(x+.049*Math.sin(a),y,z+.049*Math.cos(a),w,title,caption,a,tint);
   };
   // Wrapped metal fascia. The two working bays are readable from both
   // the print-yard service lane and the south tank road.
   for(const side of [-1,1]){
     const z=-67+side*12.9,a=side<0?pi:0;
     box(87.5,.625,z,44,1.604,.274,slate);
     box(87.5,1.412,z,44,.135,.413,alum);
     box(87.5,-.215,z,44,.143,.316,gold);
     for(let i=0;i<22;i++){
       box(66.48+i*2,.627,z+side*.176,.117,1.42,.157,metal);
       if(!mobile)box(66.75+i*2,.627,z+side*.15,.081,1.42,.095,iron);
     }
     const cut=(x,w,h)=>{
       for(const f of [-1,1]){
         const u=x+f*(w/2+.136);
         box(u,F+h*.5,z,.272,h,.42,slate);
         box(u-f*.095,F+h*.5,z,.087,h,.449,gold);
         box(u,F+.45,z,.293,.904,.452,black);
         for(const t of [.28,.63])box(u,F+t,z,.31,.118,.47,yellow);
       }
       box(x,F+h+.224,z,w+.712,.448,.455,slate);
       box(x,F+h+.055,z,w+.34,.099,.525,gold);
       for(const f of [-1,1]){
         stepLight(x,F+h+.046,z+f*.264,w*.71);
         if(w>5)sign(x,F+h+.278,z+f*.237,2.46,.189,hazard);
       }
       patch(x,F,z-side*.7,w*1.49,4.42,pool);
     };
     cut(74,6.9,5.82);cut(104,3.28,3.08);
     if(side<0)cut(90,5.32,4.56);
     else {
       cut(79.75,3.42,5.82);cut(87.15,2.8,2.95);
       tag(87.15,-4.387,z+.23,2.74,'组装室','02   /   ASSEMBLY',0,'white');
       tag(87.15,-4.387,z-.23,2.74,'东区吊桥','DRAWBRIDGE',pi,'aqua');
     }
     tag(74,-1.011,z+side*.182,4.88,'吊装室','01   /   HEAVY LIFT',a);
     tag(104,-4.13,z+side*.145,2.876,'组装室','02   /   CONTROL',a,'white');
     if(side<0)tag(90,-2.16,z-.149,4.19,'组装室','02   /   ASSEMBLY',pi);
     const skirt=side<0?[[77.69,87.1],[92.9,102.12]]:[[81.7,85.56],[88.73,102.12]];
     for(const [l,r] of [[65.7,70.31],[105.86,109.3],...skirt]){
       const x=(l+r)*.5;
       box(x,F+.598,z,r-l,1.2,.247,metal);
       box(x,F+1.2,z,r-l,.141,.27,gold);
       for(let u=l+1.49;u<r-.25;u+=3.86)box(u,-3.473,z,.117,6.48,.247,alum);
     }
     // Recessed intake grilles are on matching service axes outside both
     // halls. Their shallow reveals stay within the existing jamb depth.
     for(const u of [68.1,80.11,84.6,95.41,99.84,107.61]){
       if(side>0&&(u===80.11||u===84.6))continue;
       box(u,-1.042,z+side*.154,2.992,.944,.092,slate);
       box(u,-.547,z+side*.172,3.17,.126,.178,zinc);
       for(const k of [-1,0,1])box(u,-.986+.209*k,z+side*.218,2.811,.077,.145,metal);
       if(!mobile){
         for(const f of [-1,1]){
           box(u+f*1.426,-3.772,z+side*.147,.103,4.514,.102,zinc);
           box(u+f*1.426,-5.563,z+side*.147,.124,.436,.111,slate);
         }
         box(u,-5.969,z+side*.148,2.942,.082,.069,zinc);
       }
     }
     // Continuous edge beams carry a run of ribbed roof ventilators.
     const x=side<0?65.6:109.4;
     box(x,.65,-67,.32,1.61,25.8,slate);
     box(x,-.215,-67,.347,.143,25.8,gold);
     for(const [n,s] of (side<0?[[-79.8,-75.9],[-72.1,-61.9],[-58.1,-54.2]]:[[-79.85,-54.15]])){
       box(x,F+.526,(n+s)/2,.233,1.08,s-n,metal);
       box(x,F+1.12,(n+s)/2,.252,.134,s-n,gold);
     }
     for(let i=0;i<6;i++){
       const v=-77.2+4.06*i;
       if(side>0||Math.min(Math.abs(v+74),Math.abs(v+60))>2)
         box(x,-3.721,v,.26,7.11,.191,zinc);
       box(x,-1.66,v+1.62,.242,.9,2.33,slate);
       if(!mobile)for(let j=-2;j<=2;j++)box(x,-1.66+j*.151,v+1.62,.286,.046,2.31,steel);
     }
     for(const u of [78.2,95.4]){
       box(u,2.35,-67+side*8.7,6.62,.651,2.76,metal);
       box(u,2.715,-67+side*8.7,6.67,.098,2.95,ivory);
       ventTop(u,2.764,-67+side*8.7,6.67,2.95);
       for(let j=-1;j<=1;j++)box(u,2.35+j*.148,-67+side*10.1,6.12,.06,.096,black);
     }
   }
   // Truss, skylight and overhead cable trunking.
   for(const [l,r] of [[65.7,83.9],[84.1,109.3]]){
     const mid=(l+r)/2,len=r-l;
     for(const x of [mid,mid-len*.373,mid+len*.373])box(x,2.075,-67,.147,.114,25.24,steel);
     for(const v of [-79.56,-73.18,-60.82,-54.44])box(mid,2.102,v,len,.126,.179,steel);
     for(const f of [-1,1])roofLight(mid+f*len*.237,2.035,-67,3.51,8.78,2,3);
     for(const z of [-77,-71,-63,-57]){
       for(const h of [.76,1.584])box(mid,h,z,len,.14,.226,metal);
       if(!mobile)for(let i=0;i<12;i++){
         const x=l+i*len/12;
         beam([x,i%2?.76:1.584,z],[x+len/12,i%2?1.584:.76,z],.085,steel);
       }
     }
     for(const f of [-1,1]){
       const x=mid+f*len*.261;
       box(x,1.685,-67,2.4,.079,23.6,zinc);
       for(let j=0;j<6;j++)box(x,1.621,-77.01+j*4,2.03,.06,3.71,white);
       box(x,.583,-67,.146,.204,25.68,iron);
       for(const z of [-75.18,-67,-58.82])stepLight(x,.42,z,4.43,half,white);
     }
   }
   // Louvered extractors sit over the firewall, with solid kick plates
   // following each bay rather than crossing the real door openings.
   for(const [l,r] of [[-79.8,-76],[-72,-68.9],[-65.1,-62],[-58,-54.2]]){
     box(84,F+.707,(l+r)*.5,.231,1.392,r-l,slate);
     box(84,F+1.438,(l+r)*.5,.246,.094,r-l,gold);
   }
   box(84,-1.35,-67,.274,.172,25.58,steel);
   box(84,-1.634,-67,.255,.088,25.58,gold);
   for(const z of [-74,-67,-60]){
     const span=z===-67?3.6:3.8;
     box(84,-2.496,z,.27,.932,3.08,iron);
     for(const k of [-1,0,1])box(84,-2.496+.202*k,z,.353,.069,2.97,zinc);
     for(const s of [-1,1]){
       const v=z+s*(span/2+.09);
       box(84,F+1.91,v,.361,3.82,.18,gun);
       box(84,F+1.77,v,.397,1.23,.132,gold);
       box(84+s*.18,F+2.98,v,.067,.732,.158,white);
     }
     box(84,F+3.865,z,.386,.23,span+.36,slate);
     stepLight(84,F+3.79,z,span*.8,half);
     patch(84,F,z,5.86,4.19,pool);
   }
   tag(83.855,-3.453,-67,3.14,'组装室','ASSEMBLY   /   02',-half,'aqua');
   // Long rails, crane and spreader, all above the walkable rail cut.
   for(const x of [67.18,81.92]){
     for(const h of [-.542,.185])box(x,h,-67,.978,.118,25.62,slate);
     box(x,-.142,-67,.211,.64,25.52,iron);
     for(const f of [-1,1])box(x+f*.761,.249,-67,.171,.23,5.12,gold);
   }
   for(const f of [-1,1]){
     const z=-67+f*1.911;
     box(74.55,.532,z,15.84,.638,.64,gold);
     box(74.55,.863,z,15.92,.112,.72,yellow);
     box(74.55,.188,z,15.92,.115,.76,slate);
     box(74.55,.405,z,15.84,.079,.672,orange);
     for(const x of [68.62,80.67]){
       sign(x,.593,z+f*.326,2.147,.244,hazard);
       box(x,.046,z,.47,.178,.46,amber);
     }
     box(74,.163,z,4.17,.755,1.23,gun);
     box(74,-.205,z,4.186,.202,1.38,gold);
     for(const s of [-1,1]){
       const x=74+s*1.347;
       for(const u of [-1,1])rod([x+u*.232,-.197,z],[x+u*.076,-3.32,z],.037,iron);
       cyl(x,-3.28,z,.199,.225,gold,10,0,half);
       box(x,-3.892,z,.16,1.316,.227,gold);
     }
     box(74,-4.542,z,2.972,.16,.275,gold);
     sign(74,-4.536,z+f*.144,2.46,.113,hazard);
   }
   // Silver compressor barrel on a yellow lifting cradle. Split fairing
   // bands and exposed radial vanes keep both approach directions distinct.
   const centerY=-3.256,barrel=(s,r,d,m)=>cyl(74,centerY,-67+s,r,d,m,ribs,0,half);
   barrel(0,1.229,5.92,zinc);
   for(const f of [-1,1]){
     barrel(f*2.914,1.291,.431,gun);
     barrel(f*3.062,1.316,.15,steel);
     barrel(f*3.149,1.061,.075,slate);
     barrel(f*3.191,.984,.067,black);
     barrel(f*2.192,1.25,.051,metal);
     barrel(f*1.83,1.251,.32,gold);
     barrel(f*1.31,1.254,.078,navy);
     for(let i=0;i<(mobile?9:14);i++){
       const t=i*tau/(mobile?9:14);
       box(74+.615*Math.cos(t),centerY+.615*Math.sin(t),-67+3.235*f,.638,.107,.048,metal,0,t+.273*f);
     }
     barrel(f*3.201,.398,.233,iron);
     barrel(f*3.342,.325,.164,alum);
     barrel(f*3.438,.278,.062,gun);
     barrel(f*3.481,.203,.041,blue);
     for(const k of [-1,1]){
       box(74+f*1.165,centerY+k*.432,-67,.211,.224,2.907,metal);
       box(74+f*1.25,centerY+k*.432,-67,.067,.095,2.461,white);
     }
   }
   patch(74,F,-67,7.94,12.81);
   for(const f of [-1,1]){
     const v=-67+f*9.18;
     // A light marks each entry to the crane's travel envelope.
     patch(74,F,v,8.981,5.64,pool);
     for(const u of [73.59,74.41])box(u,F+.029,v,.981,.01,.107,ivory,(u-74)*f*1.34);
     const span=f<0?2.68:7.7;
     const right=f<0?95.63:91.63;
     box(right,F+5.27,-67+f*12.739,span,.148,.164,slate);
     box(right,F+5.112,-67+f*12.712,span,.078,.187,gold);
   }
   // Pair the custom machinery with the collision plan. Generic reels,
   // controllers and benches are reusable at either end of the building.
   for(const b of plan.art){
     if(!b.factory)continue;
     const {x,z,w,d,base:y}=b,t=b.h-y;
     const B=(u,a,v,W,H,D,m,ry=0,rz=0,rx=0)=>box(x+u,y+a,z+v,W,H,D,m,ry,rz,rx);
     if(b.factory==='girder'){
       B(0,t/2,0,w-.133,t,.162,steel);
       for(const f of [-1,1])B(f*(w*.5-.063),t/2,0,.126,t,d,slate);
       B(0,.695,0,w+.025,1.39,d+.026,gold);
       for(const a of [.234,1.038])B(0,a,0,w+.045,.164,d+.051,black);
       B(0,t-.697,0,w,.717,d,gun);
       beam([x,t+y-1.436,z],[x+(x<74?1.06:-1.06),t+y-.498,z],.185,iron);
     }else if(b.factory==='drum'){
       const R=t*.408;
       B(0,.174,0,w,.348,d,iron);
       for(const f of [-1,1]){
         B(f*w*.377,.394,0,.28,.35,d,gold);
         B(f*w*.438,.457,0,.108,.264,d*.77,orange);
         cyl(x,y+t-R,z+f*(d/2-.066),R,.132,navy,ribs,0,half);
         cyl(x,y+t-R,z+f*(d/2-.013),R*.766,.037,zinc,ribs,0,half);
         cyl(x,y+t-R,z+f*d/2,R*.382,.081,gun,ribs,0,half);
         cyl(x,y+t-R,z+f*(d/2+.037),R*.226,.04,orange,ribs,0,half);
       }
       cyl(x,y+t-R,z,R*.933,d-.185,metal,ribs,0,half);
       for(const f of [-1,1])cyl(x,y+t-R,z+f*d*.245,R*.988,.125,yellow,ribs,0,half);
     }else if(b.factory==='controls'){
       B(0,.553,0,w*.81,1.107,d*.927,navy);
       B(0,1.106,0,w,.235,d,slate);
       for(const f of [-1,1]){
         B(0,1.274,f*.551,.54,.071,.877,blueGrey,0,-.242);
         B(0,1.306,f*.551,.443,.026,.802,blue,0,-.242);
         B(f*w*.405,.532,0,.034,.105,d*.927,gold);
       }
       for(let i=0;i<5;i++)B(-.411,1.249,(i-2)*.34,.079,.059,.171,i===0?red:amber);
     }else if(b.factory==='belt'){
       B(0,.487,0,w-.104,.953,d-.117,slate);
       B(0,.118,0,w,.152,d,black);
       for(const f of [-1,1]){
         B(f*(w/2-.079),.91,0,.163,.303,d,yellow);
         B(f*(w/2-.044),.491,0,.052,.389,d-.493,metal);
         B(f*(w/2-.011),.629,0,.019,.046,d-.76,blue);
         for(const g of [-1,1])B(f*(w/2-.052),.564,g*(d/2-.113),.123,.857,.154,zinc);
       }
       for(let i=0;i<10;i++)cyl(x,y+.989,z+(i-4.5)*.323,.084,w-.32,i%2?steel:zinc,8,half);
     }else if(b.factory==='motor'){
       cyl(x,y+.628,z,.61,d-.067,gun,ribs,0,half);
       for(const f of [-1,1]){
         cyl(x,y+.628,z+f*1.04,.64,.223,steel,ribs,0,half);
         cyl(x,y+.628,z+f*1.16,.386,.048,zinc,ribs,0,half);
         B(f*.684,.267,0,.241,.516,d-.22,blueGrey);
         B(f*.625,.691,0,.121,.148,d*.729,yellow);
       }
       for(let i=-2;i<=2;i++)cyl(x,y+.628,z+i*.302,.627,.09,metal,ribs,0,half);
     }else if(b.factory==='robot'){
       const f=x>92?-1:1;
       B(0,.136,0,w,.271,d,metal);
       cyl(x,y+.342,z,.416,.192,gun,12);
       const base=[x,y+.58,z],elbow=[x+.225*f,y+1.634,z-.291*f],
         wrist=[x+1.381*f,y+1.286,z+.212*f],tool=[x+1.381*f,y+.761,z+.212*f];
       beam(base,elbow,.374,gold,.31);beam(elbow,wrist,.273,orange,.334);
       rod(elbow,[wrist[0],wrist[1]+.18,wrist[2]],.053,gun);
       for(const [u,a,v] of [base,elbow,wrist]){
         cyl(u,a,v,.228,.446,slate,12,0,half);
         for(const g of [-1,1])cyl(u,a,v+g*.229,.123,.048,alum,10,0,half);
       }
       rod(wrist,tool,.131,zinc);
       B(f*1.381,.736,.212*f,.365,.144,.347,black);
       for(const g of [-1,1])B(f*1.381,.565,.212*f+g*.128,.123,.322,.071,steel);
     }else if(b.factory==='power'){
       B(0,t/2,0,w,t,d,navy);
       for(const f of [-1,1]){
         B(f*w*.493,t*.55,0,.047,1.83,d-.194,metal);
         B(0,.269,f*d*.498,w-.152,.151,.04,blue);
         for(let i=-1;i<=1;i++)B(f*w*.505,.673+i*.115,0,.046,.074,d-.593,black);
         B(f*w*.505,1.655,0,.086,.8,d-.322,gun);
         sign(x+f*(w*.505+.048),y+1.653,z,d-.469,.688,screen,f*half);
       }
       B(0,2.241,0,w+.021,.084,d+.018,gold);
     }else if(b.factory==='stool'){
       B(-.256,.717,0,.123,.53,.631,navy);
       B(-.257,.87,0,.142,.055,.567,azure);
       B(.018,.438,0,.625,.128,.651,azure);
       B(0,.255,0,.097,.317,.094,iron);
       for(const f of [-1,1])B(0,.067,0,.786,.061,.082,gun,f*.785);
     }else if(b.factory==='bench'){
       B(.118,.414,0,w-.317,.79,d-.171,slate);
       B(0,.789,0,w,.187,d,ivory);
       B(-w*.502,.758,0,.025,.084,d-.081,azure);
       for(const f of [-1,1]){
         B(-.413,.393,f*1.636,.059,.671,.735,metal);
         for(const a of [.262,.519])B(-.448,a,f*1.636,.04,.048,.33,black);
         B(.178,1.173,f*.98,.101,.528,.1,black);
         B(.133,1.399,f*.98,.115,.556,1.057,gun);
         sign(x+.071,y+1.399,z+f*.98,.982,.473,screen,-half);
         B(-.293,.899,f*.98,.285,.046,.646,iron);
         B(-.295,.929,f*.98,.221,.018,.507,steel);
       }
     }
     if(y===F||y===U)patch(x,y,z,w*1.77,d*1.58);
   }
   // Wearing strips on the gallery, guide rails and projected machine cells.
   for(const f of [-1,1]){
     line(93.77,-67+f*6.47,2.7,.077);
     line(93.77+f*1.34,-67,.084,12.94);
     line(96.9,-67+f*10.17,2.81,.149);
     line(96.9,-67+f*3.365,2.78,.103,gold,U);
     for(let i=-2;i<=2;i++)line(96.9+i*.546,-67+f*10.508,.357,.136,ivory);
     const z=-67+f*6.75;
     for(const x of [95.5,98.3]){
       beam([x,U+.834,-67+f*3.5],[x,F+.834,-67+f*10],.045,gold);
       beam([x,U-.023,-67+f*3.5],[x,F-.023,-67+f*10],.101,gold);
     }
     box(98.314,U-.167,z,.134,.34,5.51,slate);
     box(98.3,U-.092,z,.156,.122,5.52,gold);
     patch(96.9,F,-67+f*10.677,4.33,3.99,pool);
     patch(96.9,U,-67+f*2.87,4.01,3.44,pool);
     const conduitX=f<0?84.75:95.17;
     rod([conduitX,.136,-79.73],[conduitX,.136,-54.27],.086,orange);
     for(const y of [F,U]){
       const back=109.238;
       box(back,y+1.02,z,.108,.227,5.29,azure);
       for(const x of [102.75,106.9])stepLight(x,y+3.163,z,3.51,half,white);
       patch(104.98,y,z,6.44,5.129,pool);
        lamps.push([106.22+plan.factory.ox,y+2.688,z+plan.factory.oz,0x9fd9ff,9]);
     }
     const stop=-67+f*9.45;
     box(104,F+2.787,stop,2.932,.117,.323,black);
     box(104,F+2.719,stop,1.987,.044,.325,white);
     for(const x of [102.49,105.51])box(x,F+1.376,stop,.129,2.754,.297,gold);
     for(const v of [-1,1])box(101.25,U+1.394,-67+f*5.4+v*1.501,.289,2.766,.101,gold);
     box(101.25,U+2.789,-67+f*5.4,.298,.145,3.117,slate);
   }
   // The mezzanine is cooler and darker than the production floor. Blue
   // wall panels, task lamps and matching furniture identify the two labs.
   box(105.285,U+.006,-67,7.859,.012,18.656,tile(0x567794,1,1,1.8));
   for(const y of [F,U]){
     for(const f of [-1,1]){
       const z=-67+f*6.276;
       box(109.191,y+1.731,z,.089,2.89,6.089,y===U?navy:blueGrey);
       box(109.119,y+2.604,z,.123,.074,5.871,azure);
       box(109.054,y+2.581,z,.062,.031,5.722,blue);
       for(const g of [-1,1])box(109.104,y+1.685,z+g*2.924,.106,2.92,.148,gold);
     }
     box(109.201,y+1.823,-67,.127,2.053,4.428,gun);
     sign(109.132,y+1.823,-67,4.27,1.916,screen,-half);
     box(101.25,y+2.977,-67,.243,.387,18.912,navy);
     box(101.25,y+2.812,-67,.26,.041,18.922,blue);
     stepLight(104,y+3.173,-67,4.39,half);
   }
   for(const x of [98.72,100.77])line(x,-67,.055,18.89,gold,U);
   box(95.524,U-.134,-67,.179,.29,7.019,slate);
   box(95.51,U-.125,-67,.205,.111,7.028,gold);
   for(const z of [-69.6,-64.4]){
     stepLight(97.861,U-.289,z,4.3);
     patch(98,F,z,5.7,4.108,pool);
   }
   tag(101.072,U+2.88,-67,3.245,'调试中心','CONTROL   /   02F',-half,'aqua');
   for(const [x,z,h,color,power] of [[74,-74,-2.46,0xfff0bc,19],[74,-60,-2.4,0xffedbd,18],
     [85.5,-67,-4.789,0xe7f2ff,11],[91,-67,-2.664,0xedfcff,17],[98.6,-67,-2.358,0xf7e9ba,12],
      [97.6,-67,-5.614,0xceeaff,8]])lamps.push([x+plan.factory.ox,h,z+plan.factory.oz,color,power]);
 }
 // Liquid-transfer yard. One shared curved atlas keeps the stamped
 // markings flush to each vessel from the road and both catwalks.
 await checkpoint(0.87);
 part('tanks');
 {
   const base=-8,walk=-4.4,navy=0x25465c,petrol=0x247a9a,
     enamel=0xe3e8e5,saffron=0xf6a523,stopRed=0xb73221;
   const jackets=stamp((c,W,H)=>{
     c.scale(W/1536,H/704);
     for(let i=0;i<3;i++){
       const accent=['#068daa','#e89a23','#3870ac'][i];
       c.save();c.translate(i*512,0);
       const rect=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(x,y,w,h)};
       const wash=c.createLinearGradient(0,0,0,704);
       for(const [f,color] of [[0,'#829398'],[.047,'#e1e5df'],[.24,'#f5f5ee'],[.68,'#dde3e0'],[1,'#afbdc0']])wash.addColorStop(f,color);
       rect(0,0,512,704,wash);
       rect(0,34,512,35,accent);rect(0,74,512,6,'#25465c');
       rect(0,546,512,8,accent);rect(0,558,512,146,'#24465b');
       for(let j=0;j<=4;j++){
         const a=j*128;
         rect(a,0,1.4,704,'#38476048');rect(a+2,0,1.1,704,'#ffffffa5');
         for(let k=0;k<4;k++){
           const v=135*k+102;
           rect(a,v,128,1.5,'#2e414d46');rect(a,v+2,128,1,'#ffffffae');
           if(j!==4)for(const x of [a+4,a+122])rect(x,v+5,1.8,2.2,'#20323a80');
         }
       }
       // Large figures remain legible from the far loading apron.
       c.fillStyle='#24445b';c.font='bold 190px Arial';c.fillText('0'+(i+1),98,286);
       rect(101,305,216,7,accent);
       c.fillStyle='#2a4757';c.font='bold 21px Arial';c.fillText('ORBITAL   /   FILL',101,344);
       c.font='bold 12px Arial';c.fillText('TANK   SERIES    2'+(i+1)+'     •     M³',102,368);
       rect(363,138,8,382,'#234455');rect(365,159+42*i,4,356-42*i,accent);
       for(let j=0;j<=42;j++)rect(375,139+j*9,j%7===0?25:11,2,'#28465e');
       for(let j=0;j<7;j++)rect(108+j*28,587,17,5,accent);
       c.fillStyle='#c9dfe1';c.font='bold 15px monospace';c.fillText('T-0'+(i+1)+'  /  04 BAR',108,623);
       for(let j=0;j<760;j++)rect(rand()*508,rand()*704,.42+rand(),rand()*24,'#2a44360b');
       c.restore();
     }
   },mobile?768:1536,mobile?352:704);
   const shell=mat(0xffffff,{map:jackets.map});
   function reservoir(b){
     const {x,z,drum:id,base:y,h}=b,r=b.rounding,N=mobile?32:48;
     const jacket=new T.CylinderGeometry(r,r,9.12,N/4,1,true,-pi/4,half);
     const uv=jacket.getAttribute('uv');
     for(let i=0;i<uv.count;i++)uv.setX(i,(id+.003+.994*uv.getX(i))/3);
     for(let j=0;j<4;j++)mesh(jacket,shell,x,y+4.88,z,j*half);
     patch(x,y,z,13,13);
     cyl(x,y+.18,z,r+.04,.36,iron,N);
     cyl(x,h-.158,z,r+.073,.325,navy,N);
     mesh(new T.CylinderGeometry(3.49,r,.58,N),enamel,x,h+.29,z);
     cyl(x,h+.63,z,3.5,.113,steel,N);
     for(const [a,m] of [[.44,alum],[2.27,ivory],[6.39,steel],[8.97,navy]]){
       mesh(new T.CylinderGeometry(r+.035,r+.035,.066,N,1,true),m,x,y+a,z);
     }
     // Breather, roof inspection hatch, and a low safety cage.
     cyl(x,h+.86,z,1.18,.4,metal,16);
     cyl(x,h+1.14,z,.88,.21,alum,16);
     cyl(x,h+1.53,z,.31,.81,navy,12);
     cyl(x,h+1.89,z,.47,.12,amber,12);
     const pieces=mobile?12:16;
     for(let i=0;i<pieces;i++){
       const a=tau*i/pieces,point=t=>[x+3.34*Math.sin(t),h+1.55,z+3.34*Math.cos(t)];
       const p=point(a);
       box(p[0],h+1.1,p[2],.071,.91,.071,iron);
       beam(p,point(a+tau/pieces),.081,saffron);
     }
     // A service gauge and paired downpipes follow the cylindrical wall.
     for(const f of [-1,1]){
       const a=f*1.02,px=x+Math.sin(a)*4.51,pz=z+Math.cos(a)*4.51;
       rod([px,y+.39,pz],[px,h+.23,pz],.073,f<0?iron:alum);
       for(const t of [1,3.48,7.35,9.39])cyl(px,y+t,pz,.127,.15,f<0?saffron:navy,10);
     }
   }
   function pump(b){
     const {x,z,w,d,base:y}=b,f=z< -33?1:-1;
     patch(x,y,z,w+1,d+1);
     box(x,y+.187,z,w,.374,d,navy);
     box(x,y+.42,z,w-.08,.12,d-.07,saffron);
     box(x,y+.605,z,w-.21,.32,d-.14,iron);
     for(const side of [-1,1]){
       const px=x+side*1.13;
       box(px,y+.98,z,1.92,.54,1.22,metal);
       cyl(px,y+1.24,z,.478,1.12,petrol,14,0,half);
       cyl(px,y+1.24,z+.568*f,.443,.118,steel,14,0,half);
       cyl(px,y+1.24,z+.64*f,.284,.064,black,12,0,half);
       const a=[px,y+1.24,z+.739*f];
       mesh(new T.TorusGeometry(.299,.041,5,14),stopRed,...a);
       for(const angle of [pi/4,-pi/4])box(...a,.59,.048,.052,stopRed,0,angle);
       cyl(px,y+1.24,z+.705*f,.083,.16,saffron,10,0,half);
       for(const k of [-1,1])box(px+k*.62,y+1.16,z,.15,.85,1.07,alum);
     }
     box(x,y+1.274,z,.57,1.07,1.02,ivory);
     sign(x,y+1.41,z+.515*f,.475,.251,screen,f<0?pi:0);
     box(x,y+1.12,z+.519*f,.32,.061,.023,amber);
   }
   function trailer(b){
     const {x,z,base:y}=b;
     patch(x,y,z,4.64,7.8);
     box(x,y+.53,z,2.23,.54,5.24,black);
     for(const k of [-1,1]){
       for(const v of [-1.73,.89,1.79]){
         cyl(x+k*1.15,y+.488,z+v,.488,.445,black,14,half);
         cyl(x+k*1.381,y+.488,z+v,.301,.035,metal,12,half);
         cyl(x+k*1.405,y+.488,z+v,.133,.029,alum,8,half);
       }
       box(x+k*1.231,y+.61,z-.345,.22,.425,1.41,steel);
       box(x+k*.94,y+.723,z+2.716,.41,.11,.055,stopRed);
     }
     box(x,y+.96,z,2.77,.31,5.52,iron);
     box(x,y+1.119,z,2.75,.059,5.48,saffron);
     // One sealed transfer pack, banded for transport.
     box(x,y+1.68,z,2.61,1.071,5.3,ivory);
     for(const f of [-1,1]){
       box(x+f*1.311,y+1.754,z,.026,.176,5.24,petrol);
       box(x,y+1.754,z+f*2.663,2.612,.176,.03,petrol);
       sign(x,y+.94,z+f*2.766,1.66,.161,hazard,f<0?pi:0);
     }
     for(const v of [-2.37,-.78,.78,2.37])box(x,y+1.684,z+v,2.681,1.122,.092,metal);
     for(let j=0;j<3;j++){
       const a=j*.79;
       box(x-1.72,y+.036,z+2.56-a,.304,.071,.304,black,a);
       mesh(new T.CylinderGeometry(.046,.129,.485,8),saffron,x-1.72,y+.315,z+2.56-a);
       cyl(x-1.72,y+.357,z+2.56-a,.085,.093,enamel,8);
     }
   }
   for(const b of plan.art){
     if(b.part!=='tanks')continue;
     const {x,z,w,d,base:y,h}=b,H=h-y;
     if(b.style==='tankWalk'){
       const along=d>w;
       for(const f of [-1,1]){
         const px=along?x+f*(w/2-.09):x,pz=along?z:z+f*(d/2-.09);
         box(px,h-.086,pz,along?.21:w,.222,along?d:.21,navy);
         box(px,h+.028,pz,along?.092:w,.012,along?d:.092,saffron);
       }
       const n=Math.ceil(Math.max(w,d)/1.53);
       for(let i=1;i<n;i++){
         const a=i/n-.5;
         box(x+(along?0:a*w),h+.005,z+(along?a*d:0),along?w-.34:.045,.009,along?.045:d-.34,iron);
       }
       continue;
     }
     if(b.style!=='rig'||!b.detail)continue;
     if(b.detail==='reservoir')reservoir(b);
     else if(b.detail==='pump')pump(b);
     else if(b.detail==='flatbed')trailer(b);
     else if(b.detail==='panel'){
       box(x,y+1.05,z,w,2.1,d,alum);
       box(x+w/2,y+1.32,z,.073,1.05,1.68,navy);
       sign(x+w/2+.04,y+1.33,z,1.45,.72,screen,half);
     }else if(b.detail==='riser'){
       box(x,y+H/2,z,w,H,d,iron);
       for(let i=0;i<3;i++)box(x+i-1,y+H/2,z,.066,H,.099,steel);
     }else if(b.detail==='light'){
       const f=x<90?1:-1;
       box(x,y+H/2,z,w,H,d,iron);
       box(x,y+.44,z,w+.12,.88,d+.12,metal);
       box(x,y+.843,z,w+.14,.143,d+.14,saffron);
       beam([x,h-.67,z],[x+1.76*f,h,z],.15,metal,.23);
       box(x+1.8*f,h,z,1.27,.19,.43,black);
       box(x+1.8*f,h-.101,z,1.07,.026,.356,white);
     }else{
       box(x,y+H/2,z,w,H,d,metal);
       box(x,y+.14,z,w+.14,.28,d+.14,iron);
       box(x,y+.68,z,w+.022,.72,d+.022,saffron);
       box(x,y+1.128,z,w+.022,.05,d+.022,saffron);
       box(x,h-.091,z,w+.16,.182,d+.15,navy);
       if(b.detail==='rack'){
         box(x-.27,h,z,1.74,.18,d+.08,iron);
         beam([x,h-.94,z],[x-.92,h,z],.084,metal,.19);
       }
     }
   }
   // Insulated supply and return lines stay high over the two approaches.
   const feed=(x,z,u,v,y,r,m)=>{
     rod([x,y,z],[u,y,v],r,m);
     const d=Math.hypot(u-x,v-z),a=(u-x)/d,b=(v-z)/d;
     for(const t of [.4,d-.45]){
       const p=x+t*a,q=z+t*b;
       rod([p-.104*a,y,q-.104*b],[p+.104*a,y,q+.104*b],r+.056,iron);
       rod([p-.052*a,y,q-.052*b],[p+.052*a,y,q+.052*b],r+.084,steel);
     }
   };
   for(const [x,r,m] of [[100.92,.269,saffron],[101.73,.19,alum]]){
     const y=base+7.03+r;
     feed(x,-37.56,x,2.16,y,r,m);
     for(const z of [-36.9,-29,-18.4,-7,1.5])rod([x,y,z-.096],[x,y,z+.096],r+.051,metal);
     for(const z of [-31.5,-18.4,-5.3]){
       const far=z< -30?96.6:z< -10?95:93;
       if(m===saffron)feed(far,z,x,z,y,r,m);
       else feed(far,z-.83,x,z-.83,y,r,m);
     }
   }
   for(const z of [-32.11,-31.16]){
     const x=z< -32?100.92:101.73;
     feed(104.77,z,x,z,base+4.92,.203,z< -32?saffron:alum);
     cyl(104.77,base+4.723,z,.211,.6,metal,12);
     cyl(x,base+6.06,z,.203,2.28,z< -32?saffron:alum,12);
   }
   // The entry beam is visible from the hangar in either direction.
   box(87.55,base+4.813,-39,14.48,.78,.25,navy);
   for(const k of [-1,1]){
     box(87.55,base+4.813+k*.437,-39,14.59,.112,.46,k<0?saffron:steel);
     beam([87.55+7.05*k,base+3.17,-39],[87.55+5.58*k,base+4.51,-39],.175,iron,.28);
     stepLight(87.55+4.25*k,base+4.273,-39,1.65);
     sign(87.55+5.53*k,base+4.84,-39.129,1.58,.254,hazard,pi);
   }
   label(87.55,base+4.82,-39.238,5.32,'03   /   罐装区','FILLING YARD',pi,'aqua',1.19);
   label(87.55,base+4.82,-38.762,5.32,'↑   工业区','INDUSTRIAL HALLS',0,'gold',1.19);
   for(const x of [104.7,111.49])box(x,base+4.05,-33,.18,.58,7.59,navy);
   for(const z of [-36.75,-29.25])box(108.09,base+4.05,z,7.28,.58,.24,navy);
   label(108.09,base+4.045,-36.902,3.36,'阀组泵站','PUMP STATION',pi,'gold',.73);
   label(108.09,base+4.045,-29.098,3.36,'阀组泵站','PUMP STATION',0,'gold',.73);
   for(const z of [-34.4,-31.6])stepLight(108.09,base+4.215,z,3.65);
   lamps.push([108.09+plan.tanks.ox,base+3.61,-33+plan.tanks.oz,0xfff2d6,7]);
   for(const [x,z,w,dir] of [[99.275,-34.8,2.95,1],[82.1,-3.5,3,-1]]){
     const n=z-7.8*dir;
     stepLight(x,walk-.28,z+.19*dir,1.78);
     for(const side of [-1,1]){
       const edge=x+w/2*side;
       beam([edge,base+.1,n],[edge,walk+.08,z],.107,navy,.15);
       beam([edge,base+.148,n],[edge,walk+.128,z],.11,saffron,.043);
       box(edge,base+.125,z-3.9*dir,.072,.19,7.8,metal);
       for(let i=1;i<5;i++){
         const h=3.6*i/5;
         box(edge,base+h*.49,n+1.56*dir*i,.052,h*.97,.095,metal);
       }
       if(side===dir){
         const face=z-1.7*dir;
         box(edge+.039*side,base+1.42,face,.08,.91,2.86,black);
         label(edge+.084*side,base+1.42,face,2.77,'↑   检修道','SERVICE WALK    /    02',side*half,'aqua',.78);
       }
     }
   }
   for(const z of [-26.4,-23.5,-13.35,-10.35]){
     box(90.7,walk-.221,z,14.21,.264,.157,navy);
     box(90.7,walk-.281,z,14.21,.064,.165,saffron);
   }
   for(const z of [-24.95,-11.85])for(const x of [86.4,94.7])stepLight(x,walk-.276,z,1.85);
   for(const [x,z] of [[82.1,-5.42],[82.1,-19.04],[99.275,-30.57],[99.275,-8.44]]){
     box(x,walk-.254,z,2.96,.22,.225,navy);
     stepLight(x,walk-.41,z,1.25);
   }
 }
 finishLabels();
 const bounds={
   span:[-49,43,-102,spanEnd,-14,3],westLink:[-83,-20,-82,-59,-12,3],eastLink:[22,101,-93,-58,-14,4],
   dorm:[-126,-82,-107,-45,-10,6],hub:[-28,28.4,-137,-81,-9,14],staff:[27,82,-123,-71,-12,10],
   skyline:[-50,46,-46,-38,3,17],westPlants:[-83,-9,-130,-82,-9,4],eastPlants:[10,53,-132,-82,-9,4],
   sand:[-119,82,-149,-70,-12,14],
   works:[44,121,-162,-80,-13,15],eastBridge:[54,127,-83,-33,-14,10],approach:[87,108,-39,6,-13,5],
   printing:[78,114,-128,-84,-9,9],assembly:[65,110,-81,-53,-9,7],tanks:[69,114,-47,10,-10,12],
   crosswalk:[54,93,-56,-38,-12,2],farQuay:[66,127,-62,27,-12,12],estuary:[51,108,-61,33,-14,13],railBack:[49,149,-182,-55,-14,22]
 };
 const batches=[];
 for(const [name,g] of layers){
   const [l,r,n,s,a,b]=bounds[name];
   const region=new T.Box3(new T.Vector3(l,a,n),new T.Vector3(r,b,s)).expandByScalar(3);
   const frame=districtFrame(name);
   if(frame)region.translate(new T.Vector3(frame.ox,0,frame.oz));
   batches.push([g,region,name]);
 }
 // Unlike static walls these panels roll up. Their dimensions follow
 // the simulation directly, and the static bullet-mark pass omits them.
 const access=plan.staffGate,shutters=new T.Group();
 shutters.userData.retractable=true;
 groups.district_staff.parent.add(shutters);
 const skin=stamp((c,w,h)=>{
   const shade=c.createLinearGradient(0,0,w,0);
   for(const [u,k] of [[0,'#45535d'],[.09,'#92a7b0'],[.32,'#b8cbd1'],[.86,'#8497a1'],[1,'#556674']])shade.addColorStop(u,k);
   c.fillStyle=shade;c.fillRect(0,0,w,h);
   for(let j=0;j<16;j++){
     c.fillStyle='#192b3f65';c.fillRect(0,j*32,w,3);
     c.fillStyle='#fff7';c.fillRect(0,j*32+3,w,2);
   }
   c.fillStyle='#1a303e';c.fillRect(0,h-55,w,55);
   c.fillStyle='#fdb625';c.fillRect(0,h-54,w,3);
   for(let i=-55;i<w;i+=64){
     c.beginPath();c.moveTo(i,h-42);c.lineTo(i+26,h-42);c.lineTo(i+2,h-12);c.lineTo(i-24,h-12);c.fill();
   }
 },512,512);
 const sheet=mat(0xc3d4de,{map:skin.map});
 const signal=new T.MeshBasicMaterial({color:0xffbf39});
 const cube=new T.BoxGeometry();
 function moving(x,y,z,w,h,d,material){
   const m=new T.Mesh(cube,material);
   m.position.set(x,y,z);m.scale.set(w,h,d);
   shutters.add(m);return m;
 }
 const blades=access.doors.map(d=>moving(d.x,(d.h+d.sill)/2,d.z,d.w,d.h-d.sill,d.d,sheet));
 const reader=access.reader;
 moving(reader.x-.045,reader.y+.309,reader.z,.026,.029,.228,signal);
 moving(reader.x-.045,reader.y-.269,reader.z,.026,.042,.116,signal);
 moving(44.78,-5.27,-86.7,.036,.05,1.57,signal);
 moving(49.5,-2.09,-59.768,5.74,.077,.026,signal);
 moving(49.5,-2.09,-60.232,5.74,.077,.026,signal);
 let lastLift=-1,lastSignal;
 function showAccess(show){
   shutters.visible=show;
   if(!show||lastLift===access.progress&&lastSignal===access.unlocked)return;
   lastLift=access.progress;lastSignal=access.unlocked;
   signal.color.set(lastSignal?0x52ffc0:0xffbf39);
   for(const [i,d] of access.doors.entries()){
     const m=blades[i];
     m.visible=d.h-d.base>.002;
     m.position.y=(d.h+d.base)/2;m.scale.y=Math.max(.001,d.h-d.base);
   }
   shutters.updateMatrixWorld(true);
 }
 const factoryMask=factoryViews(T,plan);
 let active=false;
 return {lamps,factoryMask,get active(){return active},prepare(f,p,show){
   active=show;showAccess(show);
   for(const [g,b] of batches)g.visible=show&&f.intersectsBox(b);
 }};
}

;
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
   for(const k of f.sides){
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
   signpost(-100.5,b+5.568,v,4.47,'西区大门','W1   /   WEST GATE',d<0?pi:0,'#6de7ec');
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

function paintWaterfront(K,G,D,lawns,vans,cars,garden){
 const {T,box,beam,rod,mesh,mobile}=K,{cyl,white,signpost,patch}=D;
 const pi=Math.PI,y=-7.34,marine=0x196573,ink=0x243c49,ivory=0xd8e2db,
   yellow=0xf2b23d,stone=0xbcc6bc;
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
 // Fans use the same convex outlines as the survey, including the
 // rounded corners. One batch covers the dark lip and the grass facets.
 function fan(vertices,material){
   const poly=new T.BufferGeometry(),indices=[];
   poly.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));
   for(let i=2;i<vertices.length;i++)indices.push(0,i,i-1);
   poly.setIndex(indices);poly.computeVertexNormals();mesh(poly,material);
 }
 function gardenBed(q,water=false){
   const {outline,h,base}=q;
   const points=outline.map(([x,z])=>[x,h,z]),rim=water?0x385059:0xd9dbcb;
   const apron=water&&base===y;
   fan(points,water?K.tile(apron?0x547477:0x76928b,1,1,3.6):K.tile(0x7f993f,1,1,2.6));
   // A fine apron follows the filleted outside corners. The inside
   // rim is left unobstructed so the water and nozzles remain legible.
   if(apron){
     const ring=outline.map(([x,z],i)=>{
       const a=q.edges[(i+outline.length-1)%outline.length],b=q.edges[i];
       const m=.4/(1+a.x*b.x+a.z*b.z);
       return [x-(a.x+b.x)*m,base+.018,z-(a.z+b.z)*m];
     });
     fan(ring,K.tile(0xbcc1b6,1,1,1.5));
     for(let i=0;i<ring.length;i++){
       const [x,h,z]=ring[i],[u,,v]=ring[(i+1)%ring.length];
       box((x+u)/2,h,(v+z)/2,.058,.026,Math.hypot(u-x,v-z)+.019,ivory,Math.atan2(u-x,v-z));
     }
   }
   for(let i=0;i<points.length;i++){
     const [x,,z]=points[i],[u,,v]=points[(i+1)%points.length];
     const len=Math.hypot(u-x,v-z),ang=Math.atan2(u-x,v-z);
     box((x+u)*.5,(h+base)/2,(z+v)*.5,.047,h-base,len+.011,water?0x24383f:0x637076,ang);
     box((x+u)*.5,h-.034,(z+v)*.5,water?.119:.14,.092,len+.038,rim,ang);
     if(water){
       box((x+u)*.5,base+.081,(z+v)*.5,.052,.034,len+.018,0x72b7c2,ang);
       if(len>4.1)for(let j=1,n=Math.ceil(len/4.1);j<n;j++){
         const a=x+(u-x)*j/n,c=z+(v-z)*j/n;
         box(a,base+.213,c,.086,.119,.31,ink,ang);
         box(a,base+.218,c,.09,.061,.27,white,ang);
       }
     }
   }
 }
 for(const bed of garden.beds)gardenBed(bed);
 for(const bowl of garden.rims)gardenBed(bowl,true);
 // A row of jets arcs into the narrow spillway.
 const water=garden.rims[1].h;
 for(let i=-4;i<=4;i++){
   const x=4.27+i*1.44,v=1-Math.abs(i)/5,d=.47+1.39*v;
   const from=t=>[x-.29*t,water+.024+4*t*(1-t)*(.42+.67*v),54.41+d*t];
   const samples=mobile?5:8;
   for(let j=0;j<samples;j++)rod(from(j/samples),from((j+1)/samples),.031,j%3?0xb4e4e5:0xe1fcfb);
   cyl(x,water+.017,54.41,.087,.042,ink,8);
   cyl(x-.29,water+.01,54.41+d,.193,.019,0x70aeb7,10);
   cyl(x-.29,water+.023,54.41+d,.104,.014,0xd4eef2,9);
 }
 // A broad crest links the two planted banks. The retaining edges
 // touch the sloping planes exactly. Do not lay a flat grass decal over
 // these paths, which can be crossed at any angle or used for a jump.
 const {l,r,n,ridge,front,s,high}=garden;
 const kerb=0xe3e1cb;
 for(const [i,f] of garden.landings.entries()){
   const a=f.l,b=f.r,c=f.n,d=f.s,ground=z=>f.h+f.rise*(z-c)/(d-c);
   const point=(x,z)=>[x,ground(z),z];
   const A=point(a,c),B=point(b,c),C=point(b,d),E=point(a,d);
   // Keep the inlaid trims flush, even on a diagonal across a slope.
   function stripe([x,,z],[u,,v],w,color=kerb){
     const dx=u-x,dz=v-z,k=w*.5/Math.hypot(dx,dz);
     const corner=(x,z,sign)=>[x-sign*k*dz,ground(z+sign*k*dx)+.014,z+sign*k*dx];
     fan([corner(x,z,1),corner(x,z,-1),corner(u,v,-1),corner(u,v,1)],color);
   }
   if(i===0){
     fan([A,B,C,E],K.tile(0x8e9694,1,1,3));
     for(let j=0;j<9;j++){
       const x=-5.7+j*1.44;
       stripe(point(x,c+.22),point(x,d-.18),.093,ivory);
     }
   }else{
     const count=i===1?1:3;
     for(let j=0;j<count;j++){
       const u=a+(b-a)*j/count,v=a+(b-a)*(j+1)/count;
       const p=point(u,c),q=point(v,c),m=point(v,d),o=point(u,d);
       const near=j%2?p:q,far=j%2?m:o;
       fan([p,q,far],K.tile(0x829e31,1,1,3.1));
       fan([o,near,m],K.tile(0x98b738,1,1,3.1));
       stripe(near,far,.118);stripe(p,o,.103);
       const z=c+(d-c)*(j%2?.68:.37),x=u+(v-u)*.43;
       G.bush(x,ground(z),z,1.26);
       G.bush(x+1.38,ground(z),z,.73,true);
       G.bush(v-.96,ground(c+.82),c+.82,.92);
     }
     for(const [u,v] of [[A,B],[B,C],[C,E]])stripe(u,v,.115);
   }
   // Side faces close the small open triangles beside the edge beds.
   for(const x of [a,b]){
     const z=f.rise>0?c:d,t=f.rise>0?d:c;
     const side=[[x,y,z],[x,high,t],[x,y,t]];
     if((x===a)!==(f.rise>0))side.reverse();
     fan(side,0x697981);
   }
 }
 for(const b of garden.tiers){
   box(b.x,b.h-.208,b.z,b.w,.384,b.d,0x596a6b);
   box(b.x,b.h-.036,b.z,b.w+.012,.072,b.d+.012,kerb);
   if(b.base>y){
     box(b.x,b.h+.003,b.z,b.w-.117,.013,b.d-.122,0x536626);
     G.hedge(b.x,b.h,b.z,b.w-.184,b.d-.21,.486);
   }
 }
 for(const [x,z,h,red] of [[-17.8,50,.94],[-9.3,64.71,.83],[-4.75,65.06,1.23],[-7.8,70,.85,true],
    [-3.7,72.3,1.3],[-.45,70.04,.94,true],[.38,71.88,.92],[-2.81,80.54,1.24],[-6.55,77.68,.94,true]])
   G.bush(x,y+.31,z,h,red);
 for(const [x,z,top,h] of garden.trunks){
   if(!top)box(x,y+.028,z,1.26,.071,1.26,0x787f76);
   patch(x,y+top,z,2.6,2.18);
   G.palm(x,y+top,z,h);
 }
 for(const [x,z,w,d] of lawns){
   patch(x,y,z,w*1.35,d*1.64);
   box(x,y+.463,z,w+.018,.094,d+.018,stone);
   box(x,y+.511,z,w-.178,.023,d-.179,0x465a33);
   G.hedge(x,y+.53,z,w-.233,d-.22,.55);
 }
 for(const [x,z,w,d] of vans)drawTransport(K,D,x,y,z,w,d);
 for(const [x,z] of cars)drawTransport(K,D,x,y,z,4.42,1.94,true);
 // The lane from H3 skirts the planted rise and reaches the open mouth
 // of the tunnel under the track. White pavers mark the crossing.
 for(const [x,z,u,v,c] of [[-46,42.5,-16.8,42.5,yellow],[-16.8,42.5,-8.1,37.48,marine],
       [-8.1,37.48,-7.52,31,marine],[-18.2,31,-18.2,35.8,marine],
       [-23.1,42.5,-23.1,54.2,marine],[-23.1,54.2,-25.1,54.2,marine],[28.08,40.47,28.08,47.97,yellow],
       [28.08,47.97,31.12,49.51,yellow],[32.1,47.41,37,40.12,yellow],
       [23.84,51.79,18,51.79,marine],[-11,51.8,-20.9,51.8,marine]]){
   const dx=u-x,dz=v-z,angle=Math.atan2(dx,dz);
   box((x+u)*.5,y+.017,(z+v)*.5,.127,.018,Math.hypot(dx,dz),c,angle);
   for(const t of [.42,.8])for(const s of [-1,1]){
     const a=angle+s*.774;
     box(x+t*dx-Math.sin(a)*.302,y+.026,z+t*dz-Math.cos(a)*.302,.12,.014,.69,c,a);
   }
 }
 for(const a of [-1,1]){
   box((l+r)*.5,high+.014,(front+ridge)/2+a*.091,r-l,.018,.067,yellow);
   box((l+r)*.5,high+.012,(front+ridge)/2+a*1.051,r-l,.018,.091,ivory);
 }
 for(let i=0;i<8;i++)box(27.41+i*.59,y+.014,48.47-i*.59,.365,.019,2.038,ivory,-pi*.25);
 for(let j=0;j<9;j++)box(-23.9+j*2.27,y+.022,42.66,1.06,.016,.105,ivory);
 for(const [x,z,top] of garden.lamps){
   const h=y+top+5.42;
   box(x,h-2.71,z,.135,5.42,.135,0x5b6265);
   box(x,y+top+.21,z,.185,.42,.185,ink);
   for(const d of [-1,1]){
     beam([x,h-.068,z],[x+d*1.03,h+.277,z],.106,0x596063,.115);
     box(x+d*1.08,h+.266,z,.67,.091,.19,ink);
     box(x+d*1.08,h+.216,z,.584,.022,.153,white);
   }
 }
 for(const [x,z,name,sub,yaw] of garden.signs){
   box(x,y+1.27,z,.139,2.54,.139,ink);
   box(x,y+2.72,z,3.46,.844,.1,ink,yaw);
   for(const a of [yaw,yaw+pi]){
     signpost(x+.068*Math.sin(a),y+2.72,z+.068*Math.cos(a),3.32,a===yaw?name:name.replace(/[←→]/g,c=>c==='←'?'→':'←'),sub,a,'#ffcb5b');
   }
 }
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
 // Both centre lines turn into the toll lane. The separate blue rail bed
 // comes from the quay, aligning with the rolling stock all the way south.
 const turn=[[111.9,6.75],[111.59,9.29],[110.67,11.27],[109.1,12.61],
   [107,13.06],[104.18,12.54],[102.53,12.24],[101.11,12.6],T.point(7.26,-61)];
 const bed=[[95.8,4.97],[95.78,5.85],[95.58,6.95],[95.2,7.84],T.point(0,-61)];
 function stripe(points,offset,width,height,color){
   const verts=[],idx=[],end=points.length-1;
   for(let j=0;j<=end;j++){
     const [x,z]=points[j],[u,v]=points[j-1]||[x,z-1];
     const [a,b]=points[j+1]||[x-1,z+1];
     const dx=j===end?-1:a-u,dz=j===end?1:b-v,scale=1/Math.hypot(dx,dz);
     for(const side of [-1,1]){
       const amount=offset+side*width*.5;
       verts.push(x+dz*scale*amount,-4.4+height,z-dx*scale*amount);
     }
     if(j){const i=j*2;idx.push(i-2,i,i-1,i,i+1,i-1)}
   }
   const g=new K.T.BufferGeometry();
   g.setAttribute('position',new K.T.Float32BufferAttribute(verts,3));
   g.setIndex(idx);g.computeVertexNormals();K.mesh(g,color,0,0,0);
 }
 stripe(bed,0,3.4,.011,0x35414e);
 stripe(bed,0,.45,.021,0x28477a);
 for(const i of [-1,1]){
   stripe(turn,i*.094,.061,.017,0xe6c973);
   for(const [q,w,c] of [[.36,.14,0xe3edec],[.54,.08,0xa8b7bf],[1.57,.11,0x171e24]])
     stripe(bed,i*q,w,.022,c);
   box(111.98+i*3.31,-4.384,35.73,.11,.016,7.4,0xf0bd63);
 }
 for(const q of [-4.21,4.21,10.12]){
   const [x,z]=T.point(q,-61);
   box(x,-7.67,z,.86,6.21,.92,0x596778,pi/4);
   box(x,-5.71,z,1.2,.46,1.4,0x364558,pi/4);
 }
 // Contrasting give-way marks on the service spur, below the lane split.
 for(let i=0;i<5;i++)box(107.97+i*.708,-4.384,17.67,.36,.019,.68,0xdbcda9);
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
   B(0,.793,0,l,.564,side*2,0x364452);
   B(-.155,1.296,0,2.42,.47,1.9,glass);
   B(-.155,1.562,0,2.42,.086,1.94,steel);
   B(1.002,1.287,0,.21,.54,1.86,glass,.39);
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

// These light pools are vertex colours on the same concrete atlas as the
// bridge. The dogleg can be seen from both ends without extra scene lights.
function paintBridgeGallery(K,D,cases){
 const {T,mesh,box,beam}=K,{white,amber,red}=D;
 const F=-7.34,U=-3.74,H=F+2.34,angle=Math.atan2(H-U,6.14),half=Math.PI/2;
 const frame=0x182933,rim=0x5c7175;
 const lamps=[
  // centre, elevation above pavement, falloff and linear RGB
  [.43,21.72,1.54,2.9,.38,.59,.54],[.86,28.79,1.69,2.78,.55,.044,.023],
  [3.83,37.69,1.86,2.96,.14,.31,.27],[.45,42.36,1.5,3.08,.32,.54,.51],
  [7.28,34.27,1.74,2.89,.52,.263,.079],[11.47,32.72,1.39,2.78,.15,.31,.29],
  [11.55,26.34,1.57,2.87,.23,.44,.42],[10.31,21.32,2.68,3.31,.87,.39,.117]
 ];
 // Use the local frame of the real gallery faces, rather than billboards.
 const concrete=K.tile(0xffffff,1,1,1.83);
 function wash(q,t,w,d,turn=0,floor=false){
   const rows=Math.ceil(d*(K.mobile?.8:1.18)),cols=Math.ceil(w*(K.mobile?.8:1.18));
   const g=new T.PlaneGeometry(w,d,cols,rows),v=g.attributes.position,tint=[];
   const mid=floor?.024:.816+d/2,cos=Math.cos(turn),sin=Math.sin(turn);
   for(let i=0;i<v.count;i++){
     const a=v.getX(i),b=v.getY(i),x=q+cos*a,z=floor?t-b:t-sin*a,y=floor?mid:mid+b;
     const edge=Math.max(Math.abs(a*2/w),Math.abs(b*2/d));
     const shade=(floor?.097:.071)*(1-edge**4*.53);
     let r=shade*.61,h=shade*1.06,k=shade;
     for(const [u,s,e,rad,R,G,B] of lamps){
       const d2=((x-u)**2+(z-s)**2+(y-e)**2*.49)/(rad*rad);
       if(d2>1.48)continue;
       const light=(1-d2/1.48)**2*(floor?.89:1.49);
       r+=light*R;h+=light*G;k+=light*B;
     }
     tint.push(r,h,k);
   }
   g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
   mesh(g,concrete,q,F+mid,t,turn,0,floor?-half:0);
 }
 for(const [l,r,n,s] of [[-1.24,2.26,18.31,26.69],[-1.24,5.56,26.69,30.08],
  [2.06,5.56,30.08,36.72],[-1.24,5.56,36.72,40.11],[-1.24,2.26,40.11,45.9],
  [5.56,8.96,32.61,36.25],[8.96,13,20.37,36.25]]){
   wash((l+r)*.5,(n+s)*.5,r-l,s-n,0,true);
 }
 for(const [q,n,s,side,h=3.35] of [[-1.24,18.3,30.08,1],[2.26,18.3,26.69,-1],
   [2.06,30.08,36.72,1],[5.56,26.69,32.61,-1],[5.56,36.25,40.11,-1],
   [-1.24,36.72,45.9,1],[2.26,40.11,45.9,-1],[8.96,20.37,24.73,1,4.8],
   [8.96,24.73,32.61,1,2.88],[13,24.73,36.25,-1,2.1]]){
   wash(q+side*.019,(n+s)*.5,s-n,h-.816,side*half);
 }
 for(const [t,l,r,side,h=3.35] of [[26.69,2.26,5.56,1],[30.08,-1.24,2.06,-1],
   [36.72,-1.24,2.06,1],[40.11,2.26,5.56,-1],[32.61,5.56,8.96,1,2.89],
   [36.25,5.56,8.96,-1,2.89],[36.25,8.96,13,-1,2.1],[20.37,8.96,13,1,4.8]]){
   wash((l+r)*.5,t+side*.019,r-l,h-.816,side>0?0:Math.PI);
 }
 // The apron slopes above this corridor. Enclose the stair stringers
 // and planted face with a thin steel liner parallel to the deck.
 const roof=q=>U+(H-U)*(q-7.21)/6.14;
 const sheet=(l,r,t,d,b,h,c)=>box((l+r)/2,roof((l+r)/2)-b,t,(r-l)/Math.cos(angle),h,d,c,0,angle);
 sheet(7.19,13.08,30.49,11.55,.299,.046,frame);
 sheet(7.21,13.03,36.34,.16,.774,1.11,frame);
 box(6.59,U-.264,34.43,1.31,.117,3.64,frame);
 for(const z of [25.01,29.32,32.78,36.05]){
   sheet(z===32.78?7.21:8.91,13.01,z,.123,.349,.055,rim);
 }
 for(const q of [9.27,11.32,12.82])box(q,roof(q)-.339,30.5,.104,.037,11.32,0x2e4347);
 // Keep the low branch lights attached to the soffit and outside headroom.
 for(const [q,t,base,material] of [[.5,21.72,U-.3,white],[1.1,28.81,U-.3,red],
    [3.83,37.69,U-.3,white],[.5,42.36,U-.3,white],[7.01,34.27,U-.3,amber],
    [11.26,32.72,roof(11.26)-.355,white],[11.26,26.34,roof(11.26)-.355,white],
    [10.76,21.32,U+1.21,amber]]){
   const low=q>8&&t>24;
   box(q,base-.049,t,low?.28:1.48,.136,low?1.2:.28,frame);
   box(q,base-.128,t,low?.163:1.24,.035,low?1:.164,material);
   D.patch(q,F+.017,t,low?2.64:3.28,4.66,D.pool);
 }
 // Underfloor conduit, paired steel ties and recessed floor markers.
 for(const [q,n,s] of [[.51,18.36,29.89],[3.81,26.81,39.89],[.51,36.84,45.75]]){
   for(const side of [-1,1]){
     box(q+side*.94,U-.415,(n+s)/2,.082,.09,s-n,rim);
     for(const z of [n+1.06,s-1.04]){
       box(q+side*1.475,F+.032,z,.165,.021,.38,frame);
       box(q+side*1.475,F+.047,z,.08,.014,.297,amber);
       if(!K.mobile)D.patch(q+side*1.475,F+.024,z,.73,.91,D.pool);
     }
   }
   for(const t of [n+.41,s-.51])box(q,U-.394,t,3.58,.216,.19,frame);
 }
 // Metal transport cases with recessed pulls, clasps and red reflectors.
 for(const [x,z,w,d,h] of cases){
   for(const side of [-1,1]){
     const t=z+side*(d*.5+.013);
     box(x,F+h*.49,t,w-.29,.045,.046,frame);
     box(x,F+h*.69,t,.255,.11,.039,frame);
     box(x,F+h*.69+.025,t+side*.023,.181,.035,.033,rim);
     box(x,F+.113,t,w*.464,.039,.041,0xc63a2c);
     if(d>2){
       box(x+side*w*.5,F+h*.51,z,.064,.07,d,frame);
       for(const a of [-.24,0,.24])box(x+side*w*.5,F+h*.5,z+a*d,.067,h,.059,frame);
     }
   }
 }
}

function paintRailway(K,G,D,edges,fractures,{profile,booth,vehicles,saddles,screens,beds,sides,entries,sill,house,cases}){
 const {T,box,beam,rod,mesh,mobile}=K;
 const {white,amber,red,signpost}=D,F=-7.34,U=-3.74;
 const steel=0x677986,pale=0xe9ebe9,ink=0x263541,metal=0xa8b7bf,navy=0x28477a,
   blue=0x155988,gold=0xe8b22b,rust=0x9d5527,black=0x171e24,pi=Math.PI;
 const span=brokenTrackHalfWidth,Y=profile[0][2],fork=profile[0][1],foot=profile[1][1];
 // The concrete aprons line up with the approach from the tank yard.
 // Blue guide strips stay on the lower steel bed between the two roads.
 const {A,B}=liftSpan;
 for(const t of [-55,-36.8,-25]){
   for(const x of [-4.17,4.17]){
     box(x,Y-3.65,t,1.28,6.59,1.76,steel);
     box(x,Y-.79,t,2.23,.85,2.74,ink);
   }
   box(0,Y-.81,t,10.03,.53,1.03,ink);
 }
 for(const [a,b,u,v] of [[-61,A,Y,Y],[B,fork,Y,Y],[fork,foot,Y,F]]){
   const theta=Math.atan2(u-v,b-a),len=Math.hypot(b-a,u-v);
   for(const x of [7.166,7.354])box(x,(u+v)*.5+.019,(a+b)*.5,.061,.021,len,0xe6c973,0,0,theta);
   for(const x of [10.72,6.17])box(x,(u+v)*.5-.263,(a+b)*.5,.235,.397,len,ink,0,0,theta);
 }
 for(const [x,t,k] of [[5.91,-35,1],[9.03,-35,-1],[8.24,-31,-1]]){
   box(x,Y+.016,t,.15,.018,1.96,pale);
   for(const d of [-1,1])box(x+d*.206,Y+.018,t+.61*k,.14,.019,.76,pale,-k*d*.61);
 }
 // The long, low road edge breaks for a small yellow access platform.
 function davit(q,h,t,sign){
   for(const d of [-1,1]){
     const v=t+d*.98;
     beam([q-sign*1.42,h+.055,v],[q,h+2.04,t],.114,gold);
     beam([q,h+.032,v],[q,h+2.04,t],.079,metal);
     box(q-sign*.74,h+.024,v,1.52,.049,.138,gold);
     box(q-sign*1.44,h+.041,v,.17,.067,.238,ink);
   }
   box(q,h+2.05,t,.38,.31,.25,gold);
   box(q+sign*.18,h+2.04,t,.043,.159,.18,black);
 }
 davit(13.03,Y,-51.05,1);
 davit(-9.93,U,23.325,-1);
 // Cantilevered checkpoint, sloping gold end panels and dark blue
 // plinth. No cable tower or crossbeam over the player's line of sight.
 box(3.755,Y+3.094,booth,2.13,.513,3.52,steel);
 box(3.81,Y+3.517,booth,4.46,.075,5.81,ink);
 box(3.81,Y+3.56,booth,4.15,.06,5.62,metal);
 for(const i of [-1,1]){
   const x=3.755+i*1.119,t=booth+i*1.81;
   box(x,Y+1.873,booth,.038,1.661,3.36,0x324d5c);
   box(x,Y+2.34,booth,.046,.27,3.36,0x4c6776);
   box(x,Y+1.077,booth,.138,.15,3.66,steel);
   box(x,Y+2.782,booth,.102,.144,3.65,ink);
   for(const j of [-1,1])box(x,Y+1.931,booth+j*.835,.066,1.704,.061,ink);
   box(3.755,Y+1.89,t,2.1,1.645,.063,0x345669);
   box(3.755,Y+1.093,t,2.18,.169,.096,steel);
   box(3.77,Y+2.928,t+i*.59,3.46,.064,.14,white);
   box(3.755,Y+.145,t+i*.28,2.4,.28,.922,steel);
   beam([3.58,Y+.204,t+i*.36],[2.376,Y+3.25,t+i*.36],.823,gold,.621);
   beam([3.37,Y+.215,t+i*.665],[2.18,Y+3.25,t+i*.665],.095,ink);
 }
 signpost(4.893,Y+.631,booth,2.66,'东区吊桥','EAST    /    BRIDGE',pi/2,'#afe7ff');
 for(const v of vehicles)drawTransport(K,D,...v);
 const [carX,,carZ]=vehicles[0];
 box(carX,Y+1.562,carZ+.155,1.962,.107,2.46,gold);
 for(const i of [-1,1]){
   box(carX+i*.971,Y+.811,carZ,.058,.526,4.362,0xe7a02a);
   box(carX,Y+.9,carZ+i*2.22,1.914,.348,.063,gold);
 }
 // The continuous gauge rolls down onto the slumped slab. Only the
 // outer sheeting buckles. The walking and ballistics planes coincide.
 for(const [n,s,a,b,w] of [[-61,A,Y,Y,4.9],[B,fork,Y,Y,4.9],...profile.slice(1)]){
   const theta=Math.atan2(a-b,s-n),length=Math.hypot(b-a,s-n);
   const broken=w===span;
   const strip=(x,y,d,high,c,offset=.5,span=length)=>
     box(x,a+(b-a)*offset+y,n+(s-n)*offset,d,high,span,c,0,0,theta);
   if(n!==foot)strip(0,-.38,w*2-.11,.36,0x5c6870);
   strip(0,.005,3.4,.016,broken?0x555456:0x35414e);
   strip(0,.016,broken?.52:.45,.013,broken?0x344872:navy);
   const m=Math.ceil(length/3.24);
   for(const i of [-1,1]){
     for(const [x,r,col] of [[.36,.14,pale],[.54,.08,metal],[1.57,.11,black],[w-.59,.095,gold]]){
       if(!broken||x===1.57)strip(i*x,.026,r,.022,col);
       else for(let j=0;j<m;j++){
         const shift=(j%2-.5)*.039*i,offset=(j+.5)/m;
         strip(i*x+shift,.026,r,.025,x>2?0x888580:col,offset,length/m-.171);
       }
     }
     if(!broken)strip(i*(w-.12),-.215,.26,.57,ink);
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
 // Give each sheared plate a different exposed aggregate face. Its top
 // edge follows the exact clipped floor; the serrations hang below it.
 const brokenFaces=[],tones=[],stone=new T.Color();
 function chip(a,b,c,dir,col){
   brokenFaces.push(...a,...(dir>0?b:c),...(dir>0?c:b));
   stone.set(col);
   for(let i=0;i<3;i++)tones.push(stone.r,stone.g,stone.b);
 }
 for(const [j,f] of fractures.entries()){
   const {n,s,x,u,v,y,rise,dir,left,right}=f;
   const h=z=>y+rise*(z-n)/(s-n);
   const a=[u,h(n+left)-.12,n+left],b=[v,h(s-right)-.12,s-right];
   const cuts=mobile?3:5;
   let pre,base;
   for(let k=0;k<=cuts;k++){
     const f=k/cuts,z=a[2]+f*(b[2]-a[2]),q=u+f*(v-u);
     const upper=[q+dir*.02,h(z)-.016,z];
     const lower=[q+dir*(.054+.13*((j+k*2)%3)),h(z)-.37-.121*((7*k+j)%5),z];
     if(k){
       chip(pre,base,upper,-dir,(k+j)%2?0x777871:0xa09b91);
       chip(upper,base,lower,-dir,(k+j)%3?0x4a4945:0x626867);
     }
     pre=upper;base=lower;
   }
   // Rolled reinforcement curls outward over water, never onto the deck.
   if(j%3===0){
     const p=.47,q=u+p*(v-u),z=a[2]+p*(b[2]-a[2]);
     const p1=[q,h(z)-.17,z],p2=[q+dir*.49,h(z)+.045,z+.09],
       p3=[q+dir*.84,h(z)+.53,z+.28],p4=[q+dir*1.12,h(z)+.565,z+.47];
     beam(p1,p2,.063,rust);beam(p2,p3,.06,ink);beam(p3,p4,.052,rust);
   }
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
 if(brokenFaces.length){
   const rubble=new T.BufferGeometry();
   rubble.setAttribute('position',new T.Float32BufferAttribute(brokenFaces,3));
   rubble.setAttribute('color',new T.Float32BufferAttribute(tones,3));
   mesh(rubble,steel);
 }
 {
   const r=.27,low=U-railBreak.sag;
   const drum=(dist,rad,len,m)=>mesh(new T.CylinderGeometry(rad,rad,len,mobile?12:22),m,
     -4.12+dist*Math.sin(r),low+.715,railBreak.center-.05+dist*Math.cos(r),r,0,pi/2);
   drum(0,.719,2.52,0xd5dddd);
   for(const i of [-1,1]){
     drum(i*.84,.733,.137,blue);drum(i*1.237,.756,.122,steel);
     drum(i*1.31,.593,.063,pale);drum(i*1.35,.245,.053,ink);drum(i*1.383,.172,.028,metal);
   }
 }
 // The first pair of saddles encloses a low carrying sled. A second
 // pair straddles the descent to the broken deck. The spine is runnable.
 for(const [j,z] of saddles.entries()){
   const closed=j%2===1;
   for(const d of [-1,1]){
     const x=2.04*d;
     box(x,U+.445,z,.898,.89,1.47,ink);
     box(x,U+1.278,z,.827,1.148,1.341,black);
     box(x,U+.47,z,.932,.18,1.52,steel);
     for(const a of [-1,1]){
       const line=closed?[[1.93,1.19],[2.56,1.66],[2.56,4.76],[1.88,5.47],[0,5.47]]:
         [[1.96,1.24],[2.63,2.07],[2.64,3.48],[2.13,4.6],[.84,5.35]];
       const v=z+a*.379;
       for(let k=1;k<line.length;k++){
         const [l,b]=line[k-1],[r,t]=line[k];
         beam([d*l,U+b,v],[d*r,U+t,v],.437,black,.429);
       }
       beam([d*2.63,U+2.36,v],[d*1.54,U+1.94,v],.37,ink);
       beam([d*2.63,U+3.88,v],[d*1.56,U+4.36,v],.383,ink);
       if(!mobile){
         box(d*2.6,U+2.5,v,.64,.54,.512,0x343f46);
         rod([d*2.45,U+1.26,v],[d*2.9,U+2.04,v],.078,steel);
         rod([d*2.35,U+3.81,v],[d*1.61,U+4.87,v],.083,steel);
       }
     }
     box(d*2.61,U+3.2,z,.369,1.13,1.16,ink);
     box(d*2.34,U+1.08,z,.29,.118,1.31,0xe39c26);
     for(const a of [-1,1])box(d*2.05,U+.26,z+a*.582,.9,.44,.289,black);
   }
 }
 for(const [a,b] of [[6.65,15.75],[16.84,21.81],[45.73,52.42],[53.7,58.54]]){
   for(const d of [-1,1]){
     const x=d*1.79;
     box(x,U+.687,(a+b)/2,.553,.173,b-a,ink);
     for(let t=a+.32;t<b;t+=2.03)box(x+d*.265,U+.393,t,.074,.794,.087,black);
   }
 }
 for(const [n,s] of screens){
   box(-5.869,U+2.413,(n+s)/2,.269,.126,s-n,0xe67f17);
   const count=Math.ceil((s-n)/6.7);
   for(let i=0;i<=count;i++){
     const t=n+(s-n)*i/count;
     box(-5.868,U+1.2,t,.348,2.726,.263,steel);
     box(-5.865,U+2.584,t,.39,.067,.312,ink);
   }
 }
 // Outside stair structure, with an open view into the road tunnels.
 // The columns and treads are the load-bearing shapes in createRailway.
 for(const z of [22.19,30.39]){
   const h=z<26?U:(F+U)/2;
   box(-8.1,h-.256,z,4.22,.173,.183,ink);
   if(z<26)for(const d of [-1,1])
     beam([-8.1+d*1.971,h-1.06,z],[-8.1+d*1.24,h-.28,z],.093,steel);
 }
 for(const q of [-6.9,-9.16]){
   box(q,U-.181,23.4,1.98,.122,2.24,ink);
   for(let j=0;j<5;j++)box(q-.747+j*.363,U+.012,22.237,.128,.019,.31,gold,-.47);
 }
 for(const [x,z,w,d] of beds)G.hedge(x,F+.51,z,w-.09,d-.09,.39);
 // Painted guide lanes and skylight pools lead through both road arches.
 for(const [n,s,t] of [[5.16,18.3,12.82],[45.9,57.8,51.1]]){
   box(0,F+.013,(n+s)*.5,11.93,.019,s-n,0x3c474c);
   for(const x of [-4.7,-2.26,.17,2.6,5.03]){
     box(x,U-.324,(n+s)*.5,.23,.302,s-n,ink);
     for(const k of [-1,1]){
       box(x,U-.489,t+k*3.12,.431,.076,1.49,black);
       box(x,U-.537,t+k*3.12,.293,.037,1.31,white);
     }
   }
   for(const v of [-3.02,-.112,.112,3.02])
     box(0,F+.03,t+v,31.94,.014,.074,v>1||v< -1?pale:0xeab64f);
   for(const q of [-6,6]){
     box(q,U-.318,(n+s)*.5,.173,.447,s-n,0x283d4c);
     box(q,U-.535,(n+s)*.5,.253,.046,s-n,steel);
     for(const z of [t-3.38,t+3.38]){
       box(q*.497,U-.301,z,5.89,.186,.133,black);
       box(q*.497,U-.417,z,5.89,.047,.253,steel);
       box(q,U-.462,z,.279,.397,.363,ink);
       box(q,U-.648,z,.287,.041,.326,gold);
     }
   }
   // The braced concrete cheeks read from the garden through the van
   // opening. The narrow strips sit against solid walls, not the lane.
   const side=t<20?1:-1,at=t<20?s:n;
   for(const q of t<20?[-5.96]:[-5.96,5.96]){
     const p=at+side*.1,r=at+side*3.48;
     for(const z of [p,r])box(q,F+1.72,z,.097,3.42,.184,steel);
     beam([q,F+.15,p],[q,U-.307,r],.083,metal,.153);
     if(q<0){
       box(q-.031,F+1.82,p,.089,.23,.207,gold);
       box(q-.031,F+.25,r,.089,.23,.207,gold);
     }
   }
   for(const q of [-5,0,5])D.patch(q,F+.036,t,4.83,5.8,D.pool);
 }
 // Deep blue base, ochre stripe, steel lintels and pools of light
 // distinguish the walkable service spine from the vehicle carriageways.
 for(const [l,r,n,s] of sides){
   for(const [y,h,col] of [[.36,.72,0x273f48],[.768,.096,0xc99327]]){
     box((l+r)/2,F+y,(n+s)/2,r-l+.032,h,s-n+.032,col);
   }
 }
 for(const z of entries){
   for(const x of [-1.243,2.263]){
     box(x,F+1.34,z,.172,2.68,.336,ink);
     box(x,F+.728,z,.173,.176,.363,gold);
   }
   box(.51,F+2.58,z,3.622,.159,.328,black);
   box(.51,F+2.445,z,1.27,.063,.21,white);
   signpost(.51,F+2.968,z+(z<30?-.165:.165),3.16,'桥下通道','SERVICE   /   02',z<30?pi:0,'#ffe3a6');
 }
 paintBridgeGallery(K,D,cases);
 // A red mesh service shutter closes only the blind recess. The
 // illuminated back wall points to the open turn along the left side.
 box(1.019,F+1.418,30.024,2.01,2.832,.107,black);
 for(const a of [-1,1]){
   box(1.03+a*.986,F+1.44,29.947,.1,2.88,.117,red);
   for(let j=-4;j<=4;j++){
     const x=j*.207,z=1-Math.abs(x);
     beam([1.03+x-z*a,F+1.438-z,29.916],[1.03+x+z*a,F+1.438+z,29.916],.041,0xa72827);
   }
 }
 box(1.03,F+2.85,29.94,2.11,.105,.18,red);
 D.patch(.97,F+.021,29.07,2.04,1.94,D.shade);
 signpost(5.534,F+2.33,31.06,2.63,'出口  →','EAST    /    LEDGE',-pi/2,'#ffe3a6');
 // The walkway above the branch has its own light-blue fascia and
 // a short second stair. Slim strips divide the sloped planting beds.
 for(const z of [20.525,23.733]){
   box(13.347,sill+1.09,z,.195,2.3,.125,ink);
   box(13.396,sill+.55,z,.147,.304,.12,gold);
 }
 box(13.245,sill+2.167,22.13,.29,.118,3.254,ink);
 box(13.087,sill+2.125,22.13,.087,.047,2.78,red);
 box(13.41,sill+.027,22.13,.103,.039,2.991,0xf5a134);
 box(11.045,house+.294,21.52,4.85,.12,6.68,ink);
 box(11.045,house-.465,24.743,4.598,.793,.072,0x21687c);
 box(11.045,house-.053,24.79,4.64,.106,.091,blue);
 signpost(11.08,house-.512,24.8,2.72,'试车场','TEST   /   RAMP',0,'#97e1f4');
 const slope=Math.atan2(sill-U,6.14);
 for(const [z,d,c] of [[29.39,.152,steel],[31.11,1.32,0xa6acaa],[35.93,1.86,0xafb6aa],[37.195,.182,steel]]){
   box(10.28,(U+sill)/2+.026,z,Math.hypot(6.14,U-sill),.03,d,c,0,slope);
 }
 for(const [q,z] of [[8.45,33.31],[10.63,33.19],[12.8,33.45],[12.1,29.95]]){
   G.bush(q,U+(sill-U)*(q-7.21)/6.14,z,.83);
 }
 for(const [q,z] of [[-13.43,33.1],[-10.45,48.26],[8.1,39.17],[19,-10.83],[41.75,-7.5]]){
   box(q,F+.014,z,3.61,.02,3.17,0x658551);
   G.bush(q,F,z,1.6,true);
 }
 for(let t=8;t<58;t+=3.33)box(14.32,F+.022,t,.13,.022,1.82,pale);
 for(let t=4;t<48;t+=3.38)box(-12.87,F+.02,t,.082,.02,1.67,0xffc652);
 for(let t=13.4;t<71.4;t+=3)box(t,F+.02,-3,1.34,.02,.092,pale);
 for(let i=1;i<edges.length;i++){
   const [a,x]=edges[i-1],[b,u]=edges[i];
   for(const q of [-2.95,0,2.95])beam([x+q,F+.019,a],[u+q,F+.019,b],.041,q===0?pale:gold);
   for(const q of [-2.24,2.24])box(x+q,-9.31,a,1.15,3.48,1.15,ink);
 }
}

// Keep moving pieces out of static shadow, occlusion and bullet-hole
// batches. Each leaf is built once in local coordinates around its hinge.
function buildCardCrossings(T,scene,plan,groups){
 const holder=new T.Group(),K=campusBuilder(T,holder);
 const {box,beam,sign,stamp,layer}=K;
 holder.userData.retractable=true;scene.add(holder);
 const pending=[],pi=Math.PI,ink=0x243441,metal=0x526876,light=0xb7c9cf,gold=0xf2b331;
 const cube=new T.BoxGeometry();
 const badge=stamp((c,w,h)=>{
   c.fillStyle='#101f29';c.fillRect(0,0,w,h);
   c.lineWidth=8;c.strokeStyle='#d2faff';c.strokeRect(30,76,75,48);
   c.fillStyle='#d2faff';c.fillRect(32,85,72,9);
   for(let i=0;i<3;i++){
     c.beginPath();c.arc(100,99,30+i*20,-.69,.69);c.stroke();
   }
   c.textAlign='center';c.font='bold 38px sans-serif';c.fillText('刷卡',96,205);
 },192,256);
 function title(gate,sub){
   return stamp((c,w,h)=>{
     c.fillStyle='#142635';c.fillRect(0,0,w,h);
     c.fillStyle='#edac3a';c.fillRect(0,0,12,h);
     c.fillStyle='#eaf9ff';c.font='bold 62px sans-serif';c.fillText(gate.name,35,78);
     c.fillStyle='#93dddd';c.font='bold 32px sans-serif';c.fillText(sub,37,128);
     c.textAlign='right';c.fillStyle='#ffc861';c.font='bold 41px sans-serif';c.fillText(gate.card,w-30,91);
   },768,160);
 }
 function base(id,x,y,z,angle=0){
   layer(id);
   const g=K.groups[id];g.position.set(x,y,z);g.rotation.set(0,angle,0,'YXZ');
   return g;
 }
 function signal(g,m,x,y,z,w,h,d){
   const s=new T.Mesh(cube,m);s.position.set(x,y,z);s.scale.set(w,h,d);g.add(s);
 }
 function reader(g,m,x,z,side){
   box(x,1.28,z,.369,.56,.125,ink);
   box(x,1.279,z+side*.063,.337,.509,.026,metal);
   sign(x,1.295,z+side*.079,.311,.421,badge,side<0?pi:0);
   signal(g,m,x,1.08,z+side*.082,.218,.029,.025);
 }
 function shutter(gate,id,visible){
   const d=gate.doors[0],h=d.h-d.sill,r=d.w*.5;
   const g=base(id,d.x,d.sill,d.z);
   const m=new T.MeshBasicMaterial({color:gold});
   const west=gate===plan.coast.westGate,depth=west?.61:.26;
   const label=title(gate,west?'W1   /   WEST GATE':'01   /   STAFF ACCESS');
   if(!west)box(0,h+.43,0,d.w+.94,.86,.68,ink);
   for(const side of [-1,1]){
     box(side*(r+.141),h*.5,0,.296,h,.412,metal);
     for(const j of [-1,1]){
       const x=j*(r+(west?.429:.266));
       box(x,h/2,side*depth,.44,h,.079,ink);
       for(let i=0;i<4;i++)box(x,.16+.19*i,side*(depth+.048),.349,.074,.036,gold,0,side*j*.25);
       reader(g,m,x,side*(depth+.104),side);
       signal(g,m,x,h-.48,side*(depth+.071),.187,.55,.045);
     }
     if(!west)sign(0,h+.43,side*.35,3.53,.736,label,side<0?pi:0);
     signal(g,m,0,h-.038,side*.174,d.w-.23,.073,.073);
     box(0,h+.055,side*.158,d.w+.16,.127,.151,ink);
     box(0,.015,side*.91,d.w,.022,.105,gold);
     for(let i=1;i<d.w/.49;i++)box(i*.49-r,.014,side*.655,.13,.024,.364,light,.51);
   }
   const panel=base(id+'-roll',d.x,d.sill,d.z);
   box(0,h*.5,0,d.w,h,.153,0x839ba7);
   for(let i=1;i<h/.235;i++){
     box(0,i*.235,0,d.w,.026,.17,0x425667);
     box(0,i*.235+.02,0,d.w,.019,.173,light);
   }
   box(0,.246,0,d.w,.492,.181,ink);
   for(let i=.31;i<d.w-.13;i+=.59)box(i-r,.239,0,.255,.46,.191,gold,0,-.51);
   for(const x of [-r+.16,r-.16,0])box(x,h/2,0,.109,h,.19,metal);
   for(const side of [-1,1])sign(0,1.725,side*.101,3.32,.69,label,side<0?pi:0);
   pending.push({gate,g,m,visible,move(t){
     panel.visible=g.visible&&t<.999;
     panel.position.y=d.base;panel.scale.y=Math.max(.001,1-t);panel.updateMatrixWorld(true);
   }});
 }
 shutter(plan.north.staffOne,'staff',()=>groups.district_westLink.visible);
 shutter(plan.coast.westGate,'west',()=>groups['coast-westShore'].visible);
 const {A,B,left,right,Y}=liftSpan,track=plan.coast.track;
 const length=(B-A)*.5,width=right-left,mid=(left+right)/2;
 const bridge=plan.coast.drawbridge,plate=title(bridge,'E2   /   LIFT BRIDGE');
 for(const side of [-1,1]){
   const [x,z]=track.point(0,side<0?A:B),id='lift'+side;
   const g=base(id,x,Y,z,track.yaw);
   const m=new T.MeshBasicMaterial({color:gold});
   for(const u of [left+.1,right-.1]){
     box(u,.947,.71*side,.368,1.889,.401,ink);
     box(u,.481,.71*side,.389,.3,.413,gold);
     box(u,.089,.71*side,.452,.178,.433,metal);
     reader(g,m,u,.96*side,side);
     signal(g,m,u,1.92,.71*side,.278,.176,.31);
   }
   box(mid,.018,.246*side,width,.027,.176,gold);
   const panel=base(id+'-ramp',x,Y,z,track.yaw);
   const t=-side*length*.5;
   box(mid,-.111,t,width,.222,length,ink);
   box(0,-.011,t,9.8,.024,length,0x35414e);
   box(7.875,-.009,t,5.95,.02,length,0x606a70);
   for(const u of [7.166,7.354])box(u,.019,t,.061,.021,length,0xe6c973);
   box(0,.016,t,.45,.013,length,0x28477a);
   for(const dir of [-1,1]){
     for(const [q,r,col] of [[.36,.14,light],[.54,.08,metal],[1.57,.11,ink],[4.31,.095,gold]])
       box(dir*q,.026,t,r,.022,length,col);
     for(let i=0;i<2;i++)box(dir*3.3,.009,t*(.5+i),3.16,.021,length/2-.046,0xdce3df);
   }
   for(const u of [left+.06,right-.06]){
     for(const j of [.09,.5,.91])box(u,.53,t*j*2,.086,1.06,.086,metal);
     for(const h of [.53,1.037])box(u,h,t,.094,.071,length,gold);
   }
   for(let i=0;i<8;i++){
     const u=left+width*(i+.5)/8;
     box(u,-.299,t,.107,.178,length,metal);
     beam([u-.82,-.28,-side*.19],[u+.82,-.28,-side*(length-.19)],.115,metal);
     box(u,.05,t*1.94,1.619,.025,.148,gold);
   }
   // Top face points toward the approach while the span is vertical.
   for(const u of [0,7.7]){
     const board=new T.Mesh(new T.PlaneGeometry(3.1,.646),plate);
     board.rotation.order='YXZ';board.rotation.set(-pi/2,side<0?pi:0,0);
     board.position.set(u,.067,-side*1.84);panel.add(board);
   }
   pending.push({gate:bridge,g,m,visible:()=>groups['coast-railway'].visible,move(t){
     panel.visible=g.visible;
     panel.rotation.x=side*(1-t)*pi/2;panel.updateMatrixWorld(true);
   }});
 }
 K.flush();
 holder.traverse(o=>{o.castShadow=false});
 holder.updateMatrixWorld(true);
 return ()=>{
   for(const item of pending){
     const {gate,g,m}=item;
     const active=item.visible(),t=gate.progress;
     if(item.last===t&&item.active===active)continue;
     g.visible=item.active=active;item.last=t;
     m.color.set(t===1?0x55ffbd:0xffb12b);
     item.move(t);
   }
 };
}

;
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

