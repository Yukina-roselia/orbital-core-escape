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
function bindStaticIndex(T,g,indices,material){
 const p=g.attributes.position.array,n=indices.length;
 const Index=p.length/3>65535?Uint32Array:Uint16Array;
 g.computeBoundingBox();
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
 let group,lighting;
 function layer(id){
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
     bindStaticIndex(T,g,b.i,m);
     if(interior)addFarRange(T,g,b,m);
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
   if(interior&&h>=2.3&&Math.max(w,d)>=3&&Math.min(w,d)>.07&&
      !rx&&!ry&&!rz&&!m.transparent&&!m.alphaTest&&m.depthWrite!==false){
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
   const distant=(mobile?58:82)*Math.max(zoom,1);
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
         const far=g.userData.detail&&box.distanceToPoint(eye)>distant;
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
function campusSky(K,scene,horizonOnly=false){
 const {T,mesh,mat,box,rod}=K;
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
 if(horizonOnly)return sky;
 box(0,-.44,0,400,.86,400,'#d3b698');
 box(0,-.22,-3,150,.44,156,K.tile('#c3c2bd',82,86));
 for(let f of [-1,1])for(let i=-5;i<=5;i++){
   box(f*66,2.55,i*12,1,5.1,11.9,'#aeadab');box(f*65.6,2.5,i*12+5.8,1.1,5.6,.45,'#6c7377');
   if(i%3===0){
     box(f*79,5.8,i*12,18,11.6,12,'#b4aca1');
     for(let k=0;k<3;k++)box(f*79,4+k*3,i*12,18.3,.45,12.3,'#776f64');
     rod([f*79,11,i*12],[f*79,17,i*12],.08,'#32383e');
   }
 }
 return sky;
}

function buildExecutive(K,ad){
 const {T,mat,tile,box,rod,beam,sign}=K,pi=Math.PI,coal='#212b33',edge='#38434a',gold='#edba36',ash='#bebbb4';
 const window=mat('#253b42',{emissive:0x0b151d});
 const paint=tile('#989894',11,2);
 // The southern end projects over the stairs and rests on two chevrons.
 box(0,19.46,-6.05,25.6,7.04,12.1,paint);
 box(0,15.88,-6.03,25.65,.16,12.2,gold);
 box(0,15.59,-6.2,25.52,.43,12.4,edge);
 box(0,15.28,-6.16,23,.22,12.2,coal);
 box(0,22.92,-6,25.78,.27,12.2,'#565d63');
 for(let i=-11;i<=11;i+=2)box(i,15.15,-6.14,.2,.22,11.95,'#34414a');
 for(let f of [-1,1]){
   for(let z of [-3,-11]){
     beam([f*1.1,3,z],[f*8.4,15.37,z],1.54,edge,1.85);
     beam([f*1.3,3,z+.925],[f*8.56,15.28,z+.925],.87,'#677078',.08);
   }
   box(f*12.47,19.61,.05,.24,6.57,.29,ash);
   box(f*8.51,20.45,1.03,1.04,6.38,1.86,gold);
   beam([f*9,17.35,.41],[f*12.7,21.47,.41],.125,edge);
   for(let y of [17.65,18.48,19.31])box(f*9.5,y,.42,.85,.4,.62,'#2d363c');
   box(f*8.26,16.97,.59,.29,.4,1.44,edge);
 }
 box(0,20.43,1.04,16.2,6.32,1.67,coal);
 box(0,23.62,1.19,17.97,.18,2.12,'#3d494b');
 for(let j=0;j<10;j++){
   const x=-7.2+j*1.6;
   box(x,20.21,1.93,1.56,5.49,.18,j%3?'#c1c1c1':'#b6b7ba');
   box(x-.776,20.21,2.03,.04,5.42,.022,'#e8e5dd');
   for(let k=0;k<2;k++)box(x+(k-.5)*1.31,22.68,2.045,.08,.1,.045,edge);
 }
 box(0,17.42,1.65,17.9,.25,.93,gold);box(0,17.11,1.17,18,.32,2.2,edge);
 box(0,10,-7,3.85,14.8,11,edge);
 // The suspended office narrows at the north end behind its video wall.
 box(0,15.1,-21,16.65,5.2,18,'#495861');box(0,12.39,-21,16.81,.23,18,coal);
 box(0,8.1,-24,3.4,9.38,6.5,edge);box(0,8.1,-27.3,1.9,9.38,.32,'#252e35');
 for(let f of [-1,1]){
   beam([f*1.2,5.75,-23.6],[f*6.86,12.6,-23.6],.72,edge,1.25);
   box(f*5.44,12.19,-20.96,.21,.34,18,coal);
   // Enclosed upper passages to the surrounding halls.
   for(let [x,y,z,w,h,d] of [[15.3,17.84,-5.62,6.8,5.3,7.35],[14,15.43,-23.3,12.35,5.47,6.4]]){
     if(f<0)K.layer('fuli');
     box(f*x,y,z,w,h,d,'#48525b');
     box(f*x,y-h/2,z,w+.2,.25,d+.25,coal);
     box(f*x,y+.35,z,w+.07,h-.98,d+.1,'#666970');
     box(f*x,y-.58,z,w+.1,1.98,d+.2,window);
     for(let u=-w/2;u<=w/2;u+=1.15)box(f*(x+u),y-.58,z,.07,2.3,d+.22,edge);
     box(f*x,y+h/2,z,w+.12,.15,d+.3,ash);
     K.layer('executive');
   }
 }
 box(15.17,18.69,8.22,2,6.7,22.33,edge);
 for(let i=0;i<13;i++)box(14.12,17.16,i*1.7-1.8,.18,2.95,1.65,window);
 box(14,18.72,8.28,.2,.085,22.24,ash);box(14,20.5,6.4,.24,3.66,.46,'#5eb44c');
 box(0,15.21,-30.14,17.05,4.94,.54,'#131e26');
 sign(0,15.21,-30.44,16.67,4.54,ad,pi);
 box(0,17.73,-30.16,17.21,.1,.58,'#161e23');
 for(let i=-8;i<=8;i+=2){
   box(i,12.7,-30,.23,.19,.96,edge);
   rod([i,12.47,-29.59],[i,12.7,-30.3],.053,edge);
 }
 box(0,4.24,-16,39,.45,8.35,'#646866');
 for(let f of [-1,1])for(let x of [7.8,16.1])box(f*x,3.48,-16,1.24,1.44,7.98,edge);
 for(let f of [-1,1]){
   const rail=f*4.08-16;
   box(0,5.44,rail,38,.06,.05,edge);
   for(let j=-18;j<=18;j+=1.8)rod([j,4.4,rail],[j,5.45,rail],.024,edge);
 }
}
function buildApproach(K,G){
 const {T,mat,box,tile,sign}=K,dark='#2f3942',gold='#f49830',concrete='#a2a5a7';
 box(0,4.99,-72.3,16,.72,7.3,tile('#838b8c',12,6));
 for(let f of [-1,1]){
   box(f*7.71,5.98,-72.3,.4,1.32,7.28,dark);
   box(f*7.71,6.56,-72.3,.43,.17,7.28,gold);
   box(f*6.3,2.35,-71,1.4,4.7,1.7,dark);
 }
 for(let i=0;i<5;i++){
   box(-51-i*2,4,-50,1.75,2.5,2.2,i%2?dark:'#708390');
   box(-51-i*2,4.46,-50,1.8,.28,2.24,'#b5bfc3');
 }
 G.palm(-54,2.8,-46.5,8.46);
 G.palm(-56,2.8,-53.1,7.52);
 box(0,1.39,-5.5,124,2.81,79,tile('#908e88',62,40));
 const gray=tile('#444c51',8,2);
 for(const [x,wide] of [[-38.88,46.24],[40.65,42.7]]){
   box(x,1.415,-49.9,wide,2.77,9.8,gray);
   box(x,1.24,-57.39,wide,.33,5.968,gray,0,0,-Math.atan(2.8/5.2));
   for(let dz of [-.15,.15])box(x,2.811,-52.6+dz,wide,.016,.031,'#edbf5c');
   box(x,2.816,-49.32,wide,.017,.11,'#c2c3ad');
   for(let i=-5;i<=5;i++){
     let p=x+i*3.9;
     if(p<-42||p>40||Math.abs(p)<22)continue;
     box(p,3.82,-54.18,3.78,2.05,.38,dark);
     box(p,4.65,-54.18,3.79,.34,.44,gold);
     box(p,4.88,-54.18,3.81,.11,.43,'#9d9e9a');
     for(let f of [-1,1])box(p+f*1.82,3.85,-54.18,.18,2.17,.53,'#535f65');
   }
 }
 const crate=(x,y,z,w,d,h,c)=>{
   box(x,y+h*.5,z,w,h,d,c);
   for(let f of [-1,1]){
     for(let i=0;i<=w-.22;i+=.31)box(x-w/2+.11+i,y+h*.5,z+f*d*.5,.073,h-.16,.06,'#666b6c');
     for(let dy of [.1,h-.1])box(x,y+dy,z+f*d*.5,w+.13,.2,.15,dark);
     for(let i of [-1,1])box(x+i*(w/2-.05),y+h*.5,z+f*(d/2-.04),.19,h+.022,.23,concrete);
     box(x+f*(w/2+.022),y+h*.5,z,.085,h-.16,d-.23,'#595e5e');
     for(let k of [-.32,-.09,.09,.32])box(x+f*(w/2+.08),y+h*.5,z+k*d,.052,h-.07,.074,dark);
   }
 };
 for(let y of [2.8,5.27])crate(-18.76,y,-47.17,4.9,2.41,2.45,'#737a7d');
 for(let y of [2.8,3.63])crate(-21.6,y,-46.8,1.29,1.34,.82,'#584f43');
 for(let x of [-40,-36.5,-33]){
   box(x,3.22,-50.03,3.46,.86,1.36,dark);
   G.hedge(x,3.64,-50.03,3.32,1.23,.53);
 }
 G.bush(-38.45,3.65,-50.1,1.9);
 box(-38.4,3.23,-48.98,1.18,.86,.71,'#a0a4a4');
 for(let f of [-1,1]){
   const x=f*10.35;
   box(x,1.44,-66.8,.84,2.84,7.15,dark);box(x,2.56,-66.8,.89,.4,7.19,gold);
   for(let z of [-70.3,-66.7,-63.24])box(x,1.49,z,1.07,2.98,.39,'#545e66');
   for(let i=0;i<7;i++)box(-24.1+f*3,2.82,-50.14-i*.37,.048,.023,.34,'#cca951',f*.49);
   for(let j=0;j<3;j++)G.palm(f*(48+j*4),2.8,-34+j*11,6+j*.65);
 }
 for(let i=0;i<6;i++){
   box(-24.12,2.821,-49.97-i*.32,5.8,.018,.029,'#b99b58');
   box(-26.6+i*.98,2.825,-50.74,.033,.02,1.87,'#b99b58',.51);
 }
}

// The approach and office share their projection and depth buffer. Only draw
// the plaza when a window can be seen, and keep its lighting out of the office.
function createWestLink(T,renderer,passage,facadeClip){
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
 K.flush();
 const groups=K.groups;
 groups.vestibule.position.y=groups.bridge.position.y=-13.4;
 let sky=null,basinClock;
 function surroundings(){
   K.layer('lab');basinClock=buildBuoyancy(K,G);
   K.layer('exterior');sky=campusSky(K,scene);
   buildNorthWings(K);buildNorthPlaza(K,G);buildApproach(K,G);
   for(const [x,z,h] of [[-10.9,-19.4,9.4],[-5.2,-20.55,8.7],[11.35,-17.7,8.2],[13.2,-14,8.7]]){
     K.box(x,3.34,z,2.85,1.12,2.76,'#414f53');
     G.hedge(x,3.9,z,2.76,2.65,.57);G.palm(x,3.9,z,h);
   }
   K.layer('executive');buildExecutive(K,createBillboard(K));K.flush();
   groups.fuli.visible=false;
   for(const group of [groups.lab,groups.labStairs,groups.tanks,groups.exterior])group.position.y=-13.4;
   groups.executive.position.set(-2.2,-12.2,16);
   // Clip the decorative facade to rays through the windows. Its panels
   // overlap the furnished office when seen looking back from the vestibule.
   if(facadeClip)groups.executive.traverse(o=>{
     if(!o.isMesh)return;
     o.material=o.material.clone();o.material.clippingPlanes=[facadeClip];
   });
 }
 surroundings();
 // Keep the spawn hall and vestibule on both sides of the doorway.
 // The office behind them only disappears after the bend blocks its view.
 const inGallery=p=>p.x< -14&&p.z< -13.25||p.x<=-23;
 const windowBox=new T.Box3(new T.Vector3(-14.88,0,-27),new T.Vector3(-14.72,4,-9.95));
 const turnWindow=new T.Box3(new T.Vector3(-19.36,-.18,-27.07),new T.Vector3(-18.59,3.43,-24.09));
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
 function render(camera,player,frustum,time=0){
   const {x,z}=player;
   // The window is the only view of the plaza. Never submit the campus
   // from the enclosed stairwell, lab, or the main body of the office.
   if(x> -11.9&&!frustum.intersectsBox(officeDoor))return;
   const outside=x< -14.76&&player.y> -2&&frustum.intersectsBox(windowBox)&&
     (x> -19.46||z> -12.45&&x> -23||z< -14.4&&z>=-32.4&&frustum.intersectsBox(turnWindow));
   sky.visible=groups.exterior.visible=groups.executive.visible=outside;
   sky.position.copy(camera.position);
   const north=z<=-45,atLab=x<=-23||x< -14&&z< -14.35||north;
   const turning=x>=-36.3&&x<=-29.7&&z<=-31.7&&!north;
   const lobby=north||x< -35.7&&z< -31&&player.y< -7||x< -45.8&&z<=-21;
   // The ground floor exhibits, stair core and pool are separated by
   // solid walls. Keep the landing and both reveals visible from either side.
   const sideView=x< -45.8&&z> -32&&frustum.intersectsBox(poolSide);
   groups.lab.visible=atLab&&(lobby||turning&&player.y< -3.5&&frustum.intersectsBox(foyerShell)||frustum.intersectsBox(poolSide)&&z>=-32.16);
   groups.labStairs.visible=atLab&&(turning||lobby&&z< -27.35&&frustum.intersectsBox(liftEnd)||(!lobby||sideView)&&frustum.intersectsBox(upperEnd));
   groups.tanks.visible=atLab&&(!lobby&&!turning||turning&&frustum.intersectsBox(upperEnd)||lobby&&!north&&frustum.intersectsBox(poolSide));
   if(groups.tanks.visible)basinClock.value=time;
   groups.bridge.visible=!north&&(player.y> -3||x< -23&&z>=-33&&(!lobby||sideView)&&frustum.intersectsBox(walkway));
   groups.vestibule.visible=x> -23&&z> -22;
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
