'use strict';
// A collision box often sits a few cm ahead of the visible panel or behind
// its trim. Only after a map hit, find the painted surface on that same ray.
// Index the static batches once (12 triangles per leaf, 12 leaves per group).
// No raycasts over actors, moving props, distant scenery or the whole map.
function createImpactSurfaces(T,levels,omit){
 const leaf=36,branch=12,meshes=[];
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),q=new T.Vector3();
 const local=new T.Vector3(),ray=new T.Ray(),winner=new T.Vector3();
 function include(o){
   if(omit.has(o)||o.userData.retractable)return;
   if(o.isMesh&&!o.isInstancedMesh&&o.material.depthWrite!==false&&o.material.side!==T.BackSide){
     const g=o.geometry,pos=g.attributes.position,index=g.index?.array;
     if(pos?.itemSize===3&&!pos.isInterleavedBufferAttribute){
       const xyz=pos.array,n=index?Math.min(index.length,g.drawRange.count):pos.count;
       const leaves=Math.ceil(n/leaf),groups=Math.ceil(leaves/branch);
       const boxes=new Float32Array(6*(groups+leaves));
       for(let k=0;k<boxes.length;k+=6){
         boxes[k]=boxes[k+1]=boxes[k+2]=Infinity;
         boxes[k+3]=boxes[k+4]=boxes[k+5]=-Infinity;
       }
       for(let i=0;i<leaves;i++){
         const end=Math.min(n,(i+1)*leaf),off=6*(groups+i),parent=6*Math.floor(i/branch);
         for(let j=i*leaf;j<end;j++){
           const k=3*(index?index[j]:j);
           for(let u=0;u<3;u++){
             const v=xyz[k+u];
             if(v<boxes[off+u])boxes[off+u]=v;
             if(v>boxes[off+3+u])boxes[off+3+u]=v;
           }
         }
         for(let u=0;u<3;u++){
           boxes[parent+u]=Math.min(boxes[parent+u],boxes[off+u]);
           boxes[parent+3+u]=Math.max(boxes[parent+3+u],boxes[off+3+u]);
         }
       }
       const world=o.matrixWorld.clone(),inverse=world.clone().invert();
       meshes.push({xyz,index,boxes,n,groups,world,inverse,scale:inverse.getMaxScaleOnAxis(),double:o.material.side===T.DoubleSide});
     }
   }
   for(const child of o.children)include(child);
 }
 for(const level of levels){level.updateMatrixWorld(true);include(level)}
 function outside(box,i,x,y,z,r){
   return box[i]>x+r||box[i+3]<x-r||box[i+1]>y+r||box[i+4]<y-r||box[i+2]>z+r||box[i+5]<z-r;
 }
 return function locate(x,y,z,d,dist,point,normal){
   const front=Math.min(dist-.005,.22);
   if(front<=0)return false;
   ray.direction.copy(d);
   ray.origin.set(x,y,z).addScaledVector(d,dist-front);
   point.set(x,y,z).addScaledVector(d,dist);
   let best=(front+.23)**2,found=false;
   for(const m of meshes){
     local.copy(point).applyMatrix4(m.inverse);
     const {xyz,index,boxes,n,groups,world}=m,r=.231*m.scale;
     const X=local.x,Y=local.y,Z=local.z;
     for(let j=0;j<groups;j++){
       if(outside(boxes,6*j,X,Y,Z,r))continue;
       const stop=Math.min(n,(j+1)*branch*leaf);
       for(let k=j*branch;k*leaf<stop;k++){
         if(outside(boxes,6*(groups+k),X,Y,Z,r))continue;
         const limit=Math.min(stop,(k+1)*leaf);
         for(let i=k*leaf;i<limit;i+=3){
           a.fromArray(xyz,3*(index?index[i]:i)).applyMatrix4(world);
           b.fromArray(xyz,3*(index?index[i+1]:i+1)).applyMatrix4(world);
           c.fromArray(xyz,3*(index?index[i+2]:i+2)).applyMatrix4(world);
           if(!ray.intersectTriangle(a,b,c,!m.double,q))continue;
           const sq=q.distanceToSquared(ray.origin);
           if(sq>=best)continue;
           T.Triangle.getNormal(a,b,c,normal);
           if(normal.dot(d)>0)normal.negate();
           winner.copy(q);best=sq;found=true;
         }
       }
     }
   }
   if(found)point.copy(winner);
   return found;
 };
}

// Tracers and marks have fixed budgets, independent of shots fired. All
// randomness below is cosmetic and must never affect spread or perk rolls.
function createBallisticFX(T,mobile){
 const marks=new T.Scene(),strokes=new T.Scene(),screen=new T.Camera();
 let selected,seed=24947;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const tau=Math.PI*2;
 function impactTexture(){
   const canvas=document.createElement('canvas');
   canvas.width=canvas.height=256;
   const g=canvas.getContext('2d');g.translate(128,128);
   const smoke=g.createRadialGradient(0,0,27,0,0,123);
   smoke.addColorStop(0,'rgba(15,12,14,.92)');smoke.addColorStop(.47,'rgba(46,36,34,.36)');smoke.addColorStop(1,'rgba(45,37,32,0)');
   g.fillStyle=smoke;g.fillRect(-128,-128,256,256);
   for(let i=0;i<78;i++){
     g.rotate(tau*rnd());g.fillStyle=i%4?'rgba(12,8,10,.52)':'rgba(242,217,185,.68)';
     g.fillRect(46+54*rnd(),0,4+12*rnd(),1+4*rnd());
   }
   function ring(count,r,variety,ink){
     g.beginPath();
     for(let i=0;i<count;i++){
       const size=r+variety*rnd(),a=tau*i/count;
       g.lineTo(size*Math.cos(a),size*Math.sin(a));
     }
     g.closePath();g.fillStyle=ink;g.fill();
   }
   ring(43,52,35,'rgba(17,14,14,.67)');
   const lip=g.createLinearGradient(-18,-70,18,65);
   lip.addColorStop(0,'#faffef');lip.addColorStop(.4,'#958679');
   lip.addColorStop(.61,'#393338');lip.addColorStop(1,'#d4bc96');
   ring(36,43,29,lip);ring(27,36,16,'#382c29');
   ring(20,31,12,'#0b080a');ring(17,21,11,'#030307');
   const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
   return tex;
 }
 const capacity=mobile?320:640,stamp=new T.Object3D(),up=new T.Vector3(0,0,1);
 const point=new T.Vector3(),normal=new T.Vector3();
 const holes=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
   map:impactTexture(),transparent:true,depthWrite:false,polygonOffset:true,
   polygonOffsetFactor:-.7,polygonOffsetUnits:-2
 }),capacity);
 holes.frustumCulled=false;holes.count=0;holes.instanceMatrix.setUsage(T.DynamicDrawUsage);
 marks.add(holes);
 let cursor=0;
 function impact(x,y,z,d,dist,gun){
   if(!selected||!selected(x,y,z,d,dist,point,normal))return;
   const width=(gun?.pump?.10:gun?.optic?.216:gun?.name==='P9'?.126:.16)*(.89+.22*rnd());
   stamp.position.copy(point).addScaledVector(normal,.0012);
   stamp.quaternion.setFromUnitVectors(up,normal);
   stamp.rotateZ(rnd()*tau);stamp.scale.setScalar(width);stamp.updateMatrix();
   holes.setMatrixAt(cursor,stamp.matrix);holes.instanceMatrix.needsUpdate=true;
   holes.count=Math.min(capacity,holes.count+1);cursor=(cursor+1)%capacity;
 }
 // Screen-width ribbons retain the depth of both endpoints, so a foreground
 // wall hides the obstructed portion. A moving nose and short afterglow make
 // close shots visible even if they arrived in one simulation substep.
 const limit=mobile?96:160,geo=new T.BufferGeometry(),indices=[];
 const xyz=new T.BufferAttribute(new Float32Array(limit*12),3).setUsage(T.DynamicDrawUsage);
 const ink=new T.BufferAttribute(new Float32Array(limit*16),4).setUsage(T.DynamicDrawUsage);
 const uv=new T.BufferAttribute(new Float32Array(limit*8),2);
 const tracks=Array.from({length:limit},(_,i)=>{
   const j=i*4;
   indices.push(j,j+1,j+2,j+2,j+1,j+3);
   uv.setXY(j,0,-1);uv.setXY(j+1,0,1);uv.setXY(j+2,1,-1);uv.setXY(j+3,1,1);
   return {start:new T.Vector3(),shot:null};
 });
 geo.setAttribute('position',xyz);geo.setAttribute('uv',uv);geo.setAttribute('ink',ink);
 geo.setIndex(indices);geo.setDrawRange(0,0);
 const streaks=new T.Mesh(geo,new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:`attribute vec4 ink;
     varying vec4 tint;
     varying vec2 at;
     void main(){tint=ink;at=uv;gl_Position=vec4(position,1.0);}`,
   fragmentShader:`varying vec4 tint;
     varying vec2 at;
     void main(){
       float side=at.y*at.y,body=exp(-side*5.0),core=exp(-side*60.0);
       float head=exp(-(1.0-at.x)*(1.0-at.x)*165.0);
       float fade=smoothstep(0.0,.25,at.x)*(.56+.44*at.x);
       float alpha=fade*min(1.0,.94*core+body*(.32+head*.64));
       vec3 hot=mix(tint.rgb,vec3(1.0,.996,.943),min(1.0,core*.91+head*.45));
       gl_FragColor=vec4(hot,tint.a*alpha);
     }`
 }));
 streaks.frustumCulled=false;strokes.add(streaks);
 const colors={warm:[1,.51,.087],frost:[.11,.83,1],arc:[.075,.52,1],turbo:[.78,.32,1],hostile:[1,.26,.036]};
 const start=new T.Vector3(),from=new T.Vector3(),to=new T.Vector3();
 let next=0,active=0;
 function muzzle(vm,camera){
   // Map the actual flash socket through the viewmodel and world lenses.
   vm.camera.updateMatrixWorld();
   vm.muzzle.getWorldPosition(start).project(vm.camera);
   const proj=camera.projectionMatrix.elements;
   start.set(start.x/proj[0],start.y/proj[5],-1).applyQuaternion(camera.quaternion);
   return start.multiplyScalar(.58);
 }
 function track(shot,gun,source){
   const t=tracks[next];next=(next+1)%limit;
   if(!t.shot)active++;
   t.shot=shot;t.fade=0;t.pellet=!!gun?.pump;
   t.color=colors[shot.kind]||(t.pellet?colors.turbo:!gun?colors.hostile:colors.warm);
   t.width=t.pellet?.007:gun?.optic?.011:.0093;
   t.power=t.pellet?.78:1;
   t.start.set(shot.x,shot.y,shot.z);
   t.source=source;t.local=!!source?.camera;
   t.start.addScaledVector(shot.dir,Math.min(.49,shot.dist*.25));
 }
 function ribbon(t,camera,j){
   const f=t.shot,d=f.dir;
   const travel=f.traveled;
   if(travel<.025)return false;
   // Sample the actual flash socket once, after the current firing pose is
   // applied. At sprint speed the eye can pass the muzzle in 45 ms. Keep
   // the near end of the local afterglow ahead of the eye throughout.
   if(t.source){
     if(t.local)t.start.copy(muzzle(t.source,camera)).multiplyScalar(Math.min(1,f.dist*.82));
     else{
       t.source.getWorldPosition(start);
       if(start.distanceToSquared(t.start)<2.25)t.start.lerp(start,Math.min(1,f.dist*.78));
     }
     t.source=null;
   }
   from.copy(t.start);
   if(t.local)from.add(camera.position);
   from.applyMatrix4(camera.matrixWorldInverse);
   to.set(f.x+d.x*travel,f.y+d.y*travel,f.z+d.z*travel).applyMatrix4(camera.matrixWorldInverse);
   const near=-camera.near-.001;
   if(from.z>near&&to.z>near)return false;
   if(from.z>near)from.lerp(to,(near-from.z)/(to.z-from.z));
   if(to.z>near)to.lerp(from,(near-to.z)/(from.z-to.z));
   from.applyMatrix4(camera.projectionMatrix);to.applyMatrix4(camera.projectionMatrix);
   if(Math.min(from.x,to.x)>1.02||Math.max(from.x,to.x)<-1.02||
      Math.min(from.y,to.y)>1.02||Math.max(from.y,to.y)<-1.02)return false;
   const fade=t.fade/(t.pellet?.139:.156),extent=Math.max(0,1-19/travel);
   const tail=extent+(1-extent)*fade*fade;
   from.lerp(to,tail);
   const aspect=camera.aspect,vx=(to.x-from.x)*aspect,vy=to.y-from.y;
   const length=Math.hypot(vx,vy);
   if(length<.0005)return false;
   const w=t.width*(1-.44*fade)/length;
   const dx=-vy*w/aspect,dy=vx*w;
   xyz.setXYZ(j,from.x-.52*dx,from.y-.52*dy,from.z);
   xyz.setXYZ(j+1,from.x+.52*dx,from.y+.52*dy,from.z);
   xyz.setXYZ(j+2,to.x-dx,to.y-dy,to.z);xyz.setXYZ(j+3,to.x+dx,to.y+dy,to.z);
   const [r,g,b]=t.color,alpha=t.power*(1-fade*fade);
   for(let k=0;k<4;k++)ink.setXYZW(j+k,r,g,b,alpha);
   return true;
 }
 function render(renderer,camera,dt){
   if(holes.count)renderer.render(marks,camera);
   if(!active){geo.setDrawRange(0,0);return}
   let count=0;
   for(const t of tracks){
     if(!t.shot)continue;
     if(ribbon(t,camera,4*count))count++;
     if(t.shot.done){
       t.fade+=dt;
       if(t.fade>=(t.pellet?.139:.156)){t.shot=null;active--}
     }
   }
   geo.setDrawRange(0,count*6);
   if(count){xyz.needsUpdate=ink.needsUpdate=true;renderer.render(strokes,screen)}
 }
 function reset(surfaces){
   selected=surfaces;cursor=holes.count=next=active=0;
   for(const t of tracks)t.shot=null;
   geo.setDrawRange(0,0);
 }
 function warm(renderer,camera){
   holes.count=1;geo.setDrawRange(0,6);
   renderer.render(marks,camera);renderer.render(strokes,screen);
   holes.count=0;geo.setDrawRange(0,0);
 }
 return {track,muzzle,impact,reset,warm,render};
}

// All breakable panes share two instanced surfaces, including the jagged
// perimeter left in the frame. A bounded pool handles simultaneous hits.
function createWindowFX(T,mobile,audio){
 const scene=new T.Scene(),model=new T.Object3D(),plane=new T.PlaneGeometry();
 const limit=mobile?52:104;
 function sheet(broken){
   const canvas=document.createElement('canvas'),w=canvas.width=canvas.height=mobile?256:512;
   const c=canvas.getContext('2d');
   c.scale(w/512,w/512);
   if(!broken){
     const tint=c.createLinearGradient(0,0,115,512);
     for(const [v,k] of [[0,'#7bbacc66'],[.23,'#cdecf636'],[.68,'#7bc2da28'],[1,'#3e899f6b']])tint.addColorStop(v,k);
     c.fillStyle=tint;c.fillRect(0,0,512,512);
     c.strokeStyle='#c0f6ff80';c.lineWidth=3;c.strokeRect(2,2,508,508);
     c.save();c.transform(1,0,-.57,1,0,0);
     c.fillStyle='#defaff14';
     for(const [u,v] of [[248,27],[302,93],[627,22]])c.fillRect(u,0,v,512);
     c.restore();
     // A paired blue safety stripe distinguishes tempered panels in
     // silhouette, without obscuring a player's sight line.
     c.fillStyle='#71deefbf';c.fillRect(0,388,512,5);c.fillRect(0,400,512,2);
     c.fillStyle='#c6faff93';
     for(let i=0;i<16;i++)c.fillRect(8+i*32,382,7,2);
     c.translate(41,429);c.rotate(Math.PI*.25);c.lineWidth=3;
     c.strokeStyle='#c9fbffdb';c.strokeRect(-11,-11,22,22);
     c.fillStyle='#d0faffbb';c.fillRect(-4,-4,8,8);
   }else{
     for(let side=0;side<4;side++){
       for(let i=0;i<32;i++){
         const x=i*16,h=3+Math.random()*(Math.abs(i-16)>12?48:13);
         c.fillStyle=i%2?'#a0dae78a':'#70accb9f';c.strokeStyle='#dbfaffcf';c.lineWidth=1.65;
         c.beginPath();c.moveTo(x,0);c.lineTo(x+Math.random()*22,h);c.lineTo(x+18,0);c.fill();c.stroke();
       }
       c.translate(512,0);c.rotate(Math.PI/2);
     }
   }
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
   const material=new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true});
   const batch=new T.InstancedMesh(plane,material,27);
   batch.frustumCulled=false;batch.count=0;scene.add(batch);return batch;
 }
 const clear=sheet(false),rim=sheet(true);
 const shard=new T.BufferGeometry();
 shard.setAttribute('position',new T.Float32BufferAttribute([-.5,-.43,0,.49,-.29,0,.17,.64,0],3));
 const debris=new T.InstancedMesh(shard,new T.MeshBasicMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,opacity:.84
 }),limit);
 debris.instanceMatrix.setUsage(T.DynamicDrawUsage);debris.frustumCulled=false;debris.count=0;
 scene.add(debris);
 const chips=Array.from({length:limit},()=>({life:0}));
 const color=new T.Color();
 for(let i=0;i<limit;i++)debris.setColorAt(i,color.set([0xa4d8ed,0xfaffff,0x7bbdd6,0xd7f8ff][i%4]));
 let devices,last,contents,cursor=0,active=false;
 function reset(next){
   devices=next;contents=-1;last=next?.broken||0;active=false;
   for(const q of chips)q.life=0;
   debris.count=clear.count=rim.count=0;
 }
 function burst(b){
   const r=Math.random,mid=(b.h+b.sill)/2;
   const hit=b.point||{x:b.x,y:mid,z:b.z};
   for(let i=0;i<(mobile?26:48);i++){
     const q=chips[cursor];cursor=(cursor+1)%limit;
     const spread=i%3===0?.14:1;
     q.x=hit.x+(b.x+b.w*(r()-.5)-hit.x)*spread;
     q.z=hit.z+(b.z+b.d*(r()-.5)-hit.z)*spread;
     q.y=hit.y+(mid+(b.h-b.sill)*(r()-.5)-hit.y)*spread;
     q.vx=(r()-.5)*4.4;q.vz=(r()-.5)*4.4;q.vy=r()*3.3-1.85;
     q.life=.27+r()*.55;q.w=.036+r()*.135;q.h=q.w*(.44+r()*.9);q.spin=5+r()*21;
   }
   active=true;
 }
 function animate(dt){
   let n=0;
   for(const q of chips){
     if(q.life<=0||(q.life-=dt)<=0)continue;
     q.vy-=13*dt;q.x+=q.vx*dt;q.z+=q.vz*dt;q.y+=q.vy*dt;
     const k=Math.min(q.life*6,1),spin=q.spin*q.life;
     model.position.set(q.x,q.y,q.z);model.rotation.set(spin,spin*.68,q.spin+spin*.33);
     model.scale.set(q.w*k,q.h*k,1);model.updateMatrix();debris.setMatrixAt(n++,model.matrix);
   }
   debris.count=n;debris.instanceMatrix.needsUpdate=true;active=n>0;
 }
 function render(renderer,camera,dt,p,west,expansion){
   if(!devices)return;
   const broken=devices.broken,changed=broken&~last;
   const flags=+!!west+2*(+!!expansion.shows('blue'))+4*(+!!expansion.shows('spin'));
   const key=broken*8+flags;
   if(key!==contents){
     clear.count=rim.count=0;
     let near=32,pan=0;
     for(const b of devices.panes){
       const show=flags&(!b.group?1:b.group==='blue'?2:4);
       const mid=(b.h+b.sill)*.5;
       if(changed&b.bit){
         const dx=b.x-p.x,dz=b.z-p.z,range=Math.hypot(dx,mid-p.eye,dz);
         if(range<near){near=range;pan=(dx*Math.cos(p.angle)+dz*Math.sin(p.angle))/(range||1)}
         if(show&&range<45)burst(b);
       }
       if(!show)continue;
       const batch=broken&b.bit?rim:clear;
       model.position.set(b.x,mid,b.z);model.rotation.set(0,b.w>b.d?0:Math.PI/2,0);
       model.scale.set(Math.max(b.w,b.d),b.h-b.sill,1);model.updateMatrix();
       batch.setMatrixAt(batch.count++,model.matrix);
     }
     if(near<32)audio.play('glass',.88*(1-near/32),pan);
     clear.instanceMatrix.needsUpdate=rim.instanceMatrix.needsUpdate=true;
     last=broken;contents=key;
   }
   if(active)animate(dt);
   if(clear.count||rim.count||debris.count)renderer.render(scene,camera);
 }
 return {reset,render};
}
