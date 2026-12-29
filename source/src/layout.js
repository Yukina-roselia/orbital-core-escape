'use strict';
// Static broad phase for repeated foot, clearance and wall queries. Keep input
// order within each cell, including overlapping decks in the same stairwell.
function indexFootprints(items,pad=.5,cellSize=3){
  const cells=new Map(),empty=[];
  const cell=v=>Math.floor(v/cellSize);
  for(const b of items){
    const r=cell((b.x2??b.r)+pad),s=cell((b.z2??b.s)+pad);
    for(let x=cell((b.x1??b.l)-pad);x<=r;x++)for(let z=cell((b.z1??b.n)-pad);z<=s;z++){
      const id=x*256+z;
      if(!cells.has(id))cells.set(id,[]);
      cells.get(id).push(b);
    }
  }
  return (x,z,r=0)=>r>pad?items:cells.get(cell(x)*256+cell(z))||empty;
}
// Store a tight oriented rectangle inside its broad-phase bounds. The
// trigonometry is precomputed once for the liner and inclined hatch.
function orientBox(b,yaw){
  const c=Math.cos(yaw),s=Math.sin(yaw),u=b.w*.5,v=b.d*.5;
  const w=Math.abs(c)*u+Math.abs(s)*v,d=Math.abs(s)*u+Math.abs(c)*v;
  b.orient={c,s,u,v};
  b.x1=b.x-w;b.x2=b.x+w;b.z1=b.z-d;b.z2=b.z+d;
  return b;
}
// Local x follows the short edge, local z the long edge. The same rigid
// transform is baked into the meshes and every surveyed surface at load.
function siteFrame(tx,tz,yaw=0,px=0,pz=0){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const ox=tx-px*c-pz*s,oz=tz+px*s-pz*c;
  const X=(x,z)=>ox+x*c+z*s,Z=(x,z)=>oz-x*s+z*c;
  const U=(x,z)=>(x-ox)*c-(z-oz)*s,V=(x,z)=>(x-ox)*s+(z-oz)*c;
  const point=(x,z,...tail)=>[X(x,z),Z(x,z),...tail];
  function move(b){
    const x=b.x,z=b.z;
    b.x=X(x,z);b.z=Z(x,z);
    if(b.l!==undefined){
      const w=(Math.abs(c)*b.w+Math.abs(s)*b.d)/2,d=(Math.abs(s)*b.w+Math.abs(c)*b.d)/2;
      b.l=b.x-w;b.r=b.x+w;b.n=b.z-d;b.s=b.z+d;
      if(yaw)b.orient={c,s,u:b.w*.5,v:b.d*.5};
      if(yaw&&b.rise){
        const useX=b.axis==='x';
        b.elevation=(a,h)=>b.h+b.rise*(.5+(useX?(U(a,h)-x)/b.w:(V(a,h)-z)/b.d));
      }
    }else if(b.x1!==undefined){
      if(yaw&&!(b.rounding&&Math.abs(2*b.rounding-b.w)<1e-6&&Math.abs(b.w-b.d)<1e-6)){
        orientBox(b,yaw+(b.orient?Math.atan2(b.orient.s,b.orient.c):0));
        if(b.bank){
          const [h,u,v]=b.bank;
          b.plane=[h+(u*b.w+v*b.d)/2,u*c+v*s,v*c-u*s];
          b.bank=null;
        }
      }else{
        b.x1+=b.x-x;b.x2+=b.x-x;b.z1+=b.z-z;b.z2+=b.z-z;
      }
    }
    return b;
  }
  return {X,Z,U,V,ox,oz,point,move,c,s,yaw};
}
// A quay can have a bevelled end. Each edge stores an inward unit
// normal, so both a shot and a moving foot test the same shoreline.
function inQuay(edges,x,z,pad=0){
  for(const e of edges)if(e.x*x+e.z*z<e.d-pad-1e-6)return false;
  return true;
}
function onSurface(f,x,z){
  if(x<f.l-1e-6||x>f.r+1e-6||z<f.n-1e-6||z>f.s+1e-6)return false;
  if(f.edges)return inQuay(f.edges,x,z);
  if(f.orient){
    const {c,s,u,v}=f.orient,a=x-f.x,b=z-f.z;
    return Math.abs(a*c-b*s)<=u+1e-6&&Math.abs(a*s+b*c)<=v+1e-6;
  }
  return true;
}
function localDistance(v,h){return v-Math.max(-h,Math.min(h,v))}
function orientedRange(b,x,z,dx,dz,pad,near,far,dist){
  const {c,s,u,v}=b.orient;
  const X=(x-b.x)*c-(z-b.z)*s,Z=(x-b.x)*s+(z-b.z)*c;
  // A 45° track is parallel to common compass shots. A tiny residual in
  // one component must not turn a grazing hit into a miss several metres on.
  const dx1=dx*c-dz*s,dz1=dx*s+dz*c;
  if(Math.abs(dx1)<1e-11){if(Math.abs(X)>u+pad+1e-8)return dist}
  else{
    const a=(-u-pad-X)/dx1,A=(u+pad-X)/dx1;
    near=Math.max(near,Math.min(a,A));far=Math.min(far,Math.max(a,A));
  }
  if(Math.abs(dz1)<1e-11){if(Math.abs(Z)>v+pad+1e-8)return dist}
  else{
    const h=(-v-pad-Z)/dz1,H=(v+pad-Z)/dz1;
    near=Math.max(near,Math.min(h,H));far=Math.min(far,Math.max(h,H));
  }
  // A corner projected onto both diagonal axes can give two distances
  // differing only by roundoff. Count the shared edge like an axial face.
  if(near>=dist||near>far+1e-8)return dist;
  return b.rounding?cornerRange(b,X,Z,dx1,dz1,pad,near,far,dist,0,0):near;
}
// Refine a broad-phase box entry only when it lies beyond a rounded
// corner. The first contact is then on that corner's circular arc.
function cornerRange(b,x,z,dx,dz,pad,near,far,dist,cx=b.x,cz=b.z){
  const r=b.rounding+pad,u=b.w*.5-b.rounding,v=b.d*.5-b.rounding;
  const px=localDistance(x+dx*near-cx,u),pz=localDistance(z+dz*near-cz,v);
  const gap=px*px+pz*pz-r*r;
  if(gap<=1e-11)return near;
  const speed=dx*dx+dz*dz,dot=px*dx+pz*dz;
  if(dot>=0||!speed)return dist;
  const d=dot*dot-speed*gap;if(d<0)return dist;
  const t=near+gap/(-dot+Math.sqrt(d));
  return t<=far&&t<dist?t:dist;
}
// Rounded contact for both head and feet. The earlier head check used
// a point (or a square in the east), leaving the edge of the body inside beams.
function touchesBody(b,x,z,r){
  if(x<b.x1-r||x>b.x2+r||z<b.z1-r||z>b.z2+r)return false;
  if(b.edges)return inQuay(b.edges,x,z,r);
  if(b.orient){
    const {c,s,u,v}=b.orient;
    const k=b.rounding||0;
    const dx=localDistance((x-b.x)*c-(z-b.z)*s,u-k),dz=localDistance((x-b.x)*s+(z-b.z)*c,v-k);
    return dx*dx+dz*dz<(r+k)**2||r===0&&!dx&&!dz;
  }
  if(b.rounding){
    const dx=localDistance(x-b.x,b.w*.5-b.rounding),dz=localDistance(z-b.z,b.d*.5-b.rounding);
    return dx*dx+dz*dz<(r+b.rounding)**2;
  }
  const dx=Math.max(0,b.x1-x,x-b.x2),dz=Math.max(0,b.z1-z,z-b.z2);
  return dx*dx+dz*dz<r*r||r===0;
}
// During growth the upper body can reach a landing's closed skirt
// before the feet reach its last tread. Use the normal walking footprint
// only for a low lip rooted below the current floor. The allowed extra
// rise is bounded by the same slope as onGrade; never shrink against rails.
function stairContact(b,x,z,r,h){
  if(r>.36&&!b.rail&&b.base<h-.01&&b.h<=h+.15+(r-.36)*.75)r=.36;
  return touchesBody(b,x,z,r);
}
// Shared by the blue-room mesh and the collision/top surfaces.
function stackCells(x,z,w,d,height,visit){
  const cols=Math.max(1,Math.round(w/1.21)),rows=Math.max(1,Math.round(d/1.13)),tiers=Math.ceil(height/.914);
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const count=tiers-((i+2*j)%3===2&&tiers>1?1:0);
    visit(x+(i+.5-cols/2)*w/cols,z+(j+.5-rows/2)*d/rows,w/cols,d/rows,height/tiers,count,i,j);
  }
}
function dockCells(x,z,visit){
  for(const side of [-1,1])for(const j of [-1,1]){
    visit(x+side*.656,z+j*.68,side===1&&j===-1?1:2);
  }
}
function planterInset(w,d){
  return [Math.min(.34,w*.044),d*.113];
}
function createLayout(full=typeof createCoast==='function'){
  // North is -Z. The two links are aligned to the supplied overhead plan.
  const zones=[{x:0,z:0,w:24,d:32,name:'总裁室',en:'EXECUTIVE',tone:'#ff8a39'}];
  const gates=[{x:-15.85,z:-6.55,w:7.7,d:5.1,to:'浮力室'},{x:15.85,z:-6.55,w:7.7,d:5.1,to:'黑室'}];
  const west=[{x:-20.92,z:-8.76,w:3.84,d:6.8},{x:-16.9,z:-17.97,w:4.2,d:18.06}];
  const passage={left:-18.56,right:-16.10,z:-9.1,top:3.04};
  const footprint=[...zones,...gates,...west],walls=[],solids=[],props=[],steps=[],decks=[];
  zones.push({name:'总裁室 · 西廊',en:'WEST LINK',tone:'#59bfe1'});
  const lab=createLabFloor();
  zones.push({name:'浮力 · 三楼',tone:'#ef934e'},{name:'浮力 · 观察室',tone:'#5dc8ff'},
    {name:'浮力 · 实验池',tone:'#5ce2de'},{name:'浮力 · 大厅',tone:'#6bacff'},{name:'浮力 · 楼梯',tone:'#eac476'});
  zones.push({name:'总裁室 · 东廊',tone:'#66daba'},{name:'黑室 · 观景廊',tone:'#ffa848'},
    {name:'黑室 · 实验厅',tone:'#85de79'});
  const extra=createExpansion(zones,full);
  const inLab=(x,z)=>z> -45&&(x<=-19&&z< -14.4||x<=-23&&z< -8);
  const ceiling=6.35,hall=4.86,landing=1.05,office=1.65,suite=1.35;
  function add(kind,x,z,w,d,h,base=0,rot=0){
    const b={x,z,w,d,h,base,kind,rot,x1:x-w/2,x2:x+w/2,z1:z-d/2,z2:z+d/2};
    if(kind==='couch'){
      // A foot lands on the cushion, not the top of the backrest.
      const s=Math.round(Math.sin(rot)),c=Math.round(Math.cos(rot));
      const W=s?d:w,D=s?w:d,H=h-base,arm=Math.min(W*.117,D*.218);
      function piece(u,v,l,t,lo,top){
        const cx=x+u*c+v*s,cz=z-u*s+v*c,w=s?t:l,d=s?l:t;
        solids.push({...b,x:cx,z:cz,w,d,x1:cx-w/2,x2:cx+w/2,z1:cz-d/2,z2:cz+d/2,
          base:base+lo*H,h:base+top*H,stand:true,stepOnly:l===arm});
      }
      piece(0,0,W,D*.95,0,.551);
      piece(0,-.31*D,W-.04,D*.38,.55,1);
      for(const side of [-1,1])piece(side*(W-arm)/2,.023*D,arm,D*.94,.55,.797);
    }else if(kind==='planter'){
      // The upper treads meet a tapered side. The full-width base of
      // the bed is already below a player's feet on the upper landing.
      const [cx,cz]=planterInset(w,d);
      for(let j=0;j<9;j++){
        const low=base+(h-base)*j/9,cut=Math.min(.881,Math.max(0,(low-base-.12)/(h-base-.212)));
        const sx=cx*cut,sz=cz*cut;
        solids.push({...b,x1:b.x1+sx,x2:b.x2-sx,z1:b.z1+sz,z2:b.z2-sz,
          w:w-2*sx,d:d-2*sz,base:low,h:base+(h-base)*(j+1)/9});
      }
    }else solids.push(b);
    if(kind==='wall')walls.push(b);
    else if(kind==='deck'||kind==='step')decks.push(b);
    else if(kind!=='beam'&&kind!=='link')props.push(b);
    return b;
  }
  const wall=(x,z,w,d,h=ceiling)=>add('wall',x,z,w,d,h);
  const beam=(x,z,w,d,base)=>add('beam',x,z,w,d,ceiling,base);
  for(let f of [-1,1]){
    wall(0,f*16,24.4,.4);
    wall(f*12,-12.55,.4,6.9);wall(f*12,6,.4,20);
    if(f<0){
      const {left,right,z,top}=passage;
      wall((left-19.9)/2,z,left+19.9,.62);
      wall((right-11.8)/2,z,-11.8-right,.62);
      beam((left+right)/2,z,right-left,.62,top);
    }else wall(f*15.85,-9.1,8.1,.62);
    wall(f*15.85,-4,8.1,.62);
    if(f>0){
      wall(19.7,-8.465,.54,1.27);wall(19.7,-4.615,.54,1.23);
      beam(19.7,-6.53,.54,2.6,3.1);
    }
    beam(f*12,-6.55,.42,5.1,3.16);
    beam(f*15.85,-6.55,7.7,5.1,4.1);
  }
  // The west passage and the third floor share the same elevation.
  const link=(x,z,w,d,h=4)=>add('link',x,z,w,d,h);
  link(-19.09,-8.25,.25,1.82);link(-19.09,-4.71,.25,1.58);
  link(-20.92,-12.16,3.86,.19);link(-22.84,-8.76,.18,6.8);link(-20.92,-5.36,3.86,.17);
  link(-16.9,-27,4.2,.16);link(-14.8,-17.97,.13,18.06);
  link(-19,-18,.2,12.8);link(-19,-26.9,.2,.22);
  beam(-19,-25.6,.38,2.4,3.0);
  for(let z of [-21.2,-16.73,-12.34])link(-18.53,z,1.13,.34);
  link(-18.39,-19.3,.88,1.39,2.42);link(-18,-15.33,1.45,2.21,2.54);
  link(-15.46,-10.01,1.16,1.17,1.82);link(-22.12,-8.92,1.22,1.14,2.01);
  beam(-19.1,-6.43,.25,2.15,3);beam(-19,-10.3,.35,2.71,3.02);
  for(const w of west)beam(w.x,w.z,w.w,w.d,3.98);
  const east=createEastPlan(extra.pieces.south.blocks.filter(b=>b.style==='jamb'));
  // The first door is partly open. The smaller room is west of the office.
  wall(-6.73,.22,10.54,.42);wall(6.73,.22,10.54,.42);
  wall(-.82,.26,1.22,.22,3.68);beam(0,.22,2.93,.42,3.68);
  wall(-6.54,1.04,.34,1.67);wall(-6.54,8.87,.34,9.38);
  beam(-6.54,3.03,.34,2.34,3.76);
  wall(-9.24,13.42,5.53,.32);wall(-9.23,14.76,5.59,2.55);
  wall(-5.96,1.91,1.13,.2,3.68);
  function stairs(x,w,start,end,y0,count){
    const d=(end-start)/count;
    const group={x,w,start,end,y0,count,d};
    steps.push(group);
    for(let i=0;i<count;i++)add('step',x,start+(i+.5)*d,w,d,y0+.15*(i+1));
  }
  stairs(0,6.12,-3.45,-.93,0,7);
  add('deck',0,-.24,6.12,1.38,landing);
  add('deck',0,8.16,24,15.84,landing);
  stairs(-4.32,4.4,4.98,6.58,landing,4);
  stairs(7.06,9.88,4.98,6.58,landing,4);
  add('deck',0,5.78,4.24,1.6,office);
  add('deck',2.74,11.29,18.52,9.42,office);
  stairs(-9.35,5.3,5.16,5.96,landing,2);
  add('deck',-9.35,9.69,5.3,7.46,suite);
  // Set dressing and collision dimensions share the same source.
  const obj=(kind,x,z,w,d,t,rot=0,base=0)=>add(kind,x,z,w,d,base+t,base,rot);
  const pi=Math.PI;
  obj('pallet',-12.67,-7.97,1.73,1.72,1.71);
  obj('vend',-15.95,-4.72,1.35,.9,2.13,pi);
  obj('case',-15.75,-5.36,.79,.43,.49);
  obj('case',14.76,-4.7,1.03,.88,.96);
  for(let f of [-1,1]){
    obj('planter',f*7.4,-1.08,8.72,2.17,1.56);
    obj('pot',f*10.88,-14.83,.96,.96,.62);
    obj('couch',f*7.92,-14.69,3.58,1.21,.92);
    obj('couch',f*10.72,-12.21,1.21,3.43,.92,-f*pi/2);
    obj('coffee',f*7.89,-12.72,2.44,1.03,.38);
    obj('pot',f*5.29,-15.02,.81,.81,.71);
    beam(f*7.73,-10.96,2.72,3.75,3.24);
  }
  obj('fin',0,-10.77,6.54,3.72,hall);
  obj('pallet',-1.48,-7.93,1.72,1.72,1.56);
  obj('pallet',.38,-7.81,1.79,1.74,1.61);
  obj('pallet',2.28,-7.4,1.78,1.74,1.54);
  obj('case',-3.24,-7.87,1.66,1.04,.94);
  obj('pallet',-6.42,-3.87,1.83,1.69,1.67);
  obj('pallet',-4.5,-3.89,1.76,1.74,1.61);
  obj('bluebox',-7.92,-4.06,1.09,1.26,1.18);
  obj('case',-9.27,-5.3,1.17,1.17,.86);
  obj('pallet',5.92,-3.76,1.84,1.65,1.59);
  obj('pallet',7.82,-3.76,1.84,1.65,1.55);
  obj('bluebox',4.42,-3.88,1.07,1.25,1.14);
  obj('couch',6.43,-6.14,3.16,1.01,.9,pi);
  obj('pallet',8.52,-8.51,1.8,1.7,1.59);
  obj('pallet',10.42,-8.52,1.81,1.7,1.63);
  obj('case',8.48,-9.84,1.29,.81,.82);
  // Upper foyer, double-height office, and the private suite.
  for(let f of [-1,1])obj('pillar',f*2.03,5.51,.8,1.32,ceiling-landing,0,landing);
  obj('case',.18,4.21,1.39,1.21,1.09,0,landing);
  obj('sill',0,5.39,3.51,.83,.82,0,landing);
  add('wall',0,5.51,3.2,.05,4.64,landing+.82);
  beam(0,5.39,3.51,1.08,4.64);
  obj('pillar',-6.02,6.38,.7,.76,ceiling-landing,0,landing);
  obj('pallet',-2.13,2.45,1.34,1.37,1.32,0,landing);
  obj('case',-2.13,1.03,1.33,1.26,1.03,0,landing);
  obj('pallet',-2.13,1.03,1.33,1.26,1.03,0,landing+1.03);
  obj('pot',10.91,1.35,1.05,1.05,.77,0,landing);
  obj('case',8.83,3.34,1.81,1.13,.86,0,landing);
  obj('pallet',7.21,3.06,1.37,1.54,1.49,0,landing);
  obj('statue',0,8.33,2.42,2.42,4.28,0,office).rounding=1.21;
  obj('bluebox',7.43,8.36,1.4,1.33,1.45,0,office);
  obj('desk',1.67,12.99,4.59,1.43,.94,0,office);
  obj('chair',1.76,14.31,1.04,1.04,1.38,0,office);
  for(let f of [-1,1]){
    obj('couch',1.33+f*4.48,10.24,1.09,4.03,.95,-f*pi/2,office);
    obj('coffee',1.33+f*3.18,10.66,.75,2.53,.36,f*pi/2,office);
    obj('lowback',1.33+f*5.16,10.41,.39,4.72,.89,0,office);
    obj('pot',1.33+f*4.68,12.93,.75,.78,.7,0,office);
  }
  obj('safe',-6.16,10.11,.69,1.58,2.19,0,office);
  obj('pot',-5.72,11.83,.78,.76,.61,0,office);
  obj('cabinet',-4.26,15.17,3.91,1,.89,0,office);
  obj('pot',-5.48,1.03,.85,.76,.4,0,landing);
  obj('pot',10.67,14.49,1.14,1.14,.86,0,office);
  obj('pot',10.96,8.4,1.48,1.38,.95,0,office);
  beam(1.72,12.92,5.71,2.72,4.98);
  beam(-3.12,10.44,1.93,3.79,5.23);beam(5.97,10.44,1.93,3.79,5.23);
  // Keep a full stride clear of both landings, even while enlarged.
  obj('fridge',-10.8,3.18,1.08,.89,1.31,0,landing);
  obj('wardrobe',-11.64,3.32,.31,3.56,3.18,0,landing);
  obj('bed',-9.215,9.06,1.94,3.57,.79,0,suite);
  obj('drawers',-7.04,9.69,.65,6.59,3.04,0,suite);
  obj('drawers',-11.48,9.69,.64,6.59,3.04,pi,suite);
  beam(-9.19,9.48,2.6,2.42,4.54);
  // Keep each squad's original post for the mission counter, even when
  // a guard moves around a stair or follows someone into a doorway.
  const sectors=[
    {name:'总裁室',posts:[[-3.85,-6.31,0],[7.4,-10.95,1],[2,-4.5,0],[3.15,10.16,2],[-8.26,2.1,1]]},
    {name:'浮力',posts:[[-21.4,-29.5,0,0],[-29.74,-30.35,1,0],[-38.4,-30.63,1,-5.6],
      [-36.54,-10.68,0,-7.34],[-42.67,-36.97,1,-10.6],[-38.3,-42.5,2,-10.6]]},
    {name:'黑室',posts:[[42,1,1,-4.2],[63.18,8.92,0,-5],[49.41,4,0,-2.1],[37.8,10.44,1,0]]},
    {name:'离心',posts:[[-50.62,8,0,-7.34],[-36.32,25.9,1,-6.14],[-20.83,16.5,0,-7.34],[-32.43,13.9,1,-3.34]]},
    {name:'蓝室',posts:[[35.61,-38,0,-5.4],[51.64,-30.06,1,-5.4],[39.88,-33.16,1,-1.4],[40.66,-15.3,0,.47]]}
  ];
  // Raised observation roofs outside the perimeter, overlooking the three
  // approaches. The front of each building is flush with the perimeter wall.
  const roofs=extra.roofs;
  sectors.push({name:'室外',posts:roofs.map(q=>[q.x,q.z,2,q.y])});
  if(extra.north)sectors.push({name:'外围',posts:[]});
  if(extra.coast)sectors.push({name:'南岸与西区',posts:[]});
  const spawns=sectors.flatMap(({posts},id)=>posts.map(([x,z,t,y])=>[x,z,t,y,id]));
  function sectorAt(x,z,y){
    const group=extra.section(x,z,y);
    if(group==='north')return 6;
    if(group==='coast')return 7;
    if(group==='blue')return 4;
    if(group==='spin')return 3;
    if(group==='fold'||group==='south'&&z<=15||!group&&x>=28)return 2;
    return group?5:inLab(x,z)?1:0;
  }
  const supply=[[-9.78,-2.88],[9.75,10.35],[-35.54,-30.92,0],[-37.45,-32.42,-10.6],
    [52.82,-6.74,-4.2],[-28.9,9.8,-7.34],[29,-30.757,-5.4]];
  const spawn={x:-18.72,z:-6.31,angle:pi/2,pitch:-.038};
  function zoneAt(x,z,y=0){
    const k=extra.section(x,z,y);if(k)return extra.zone(k,x,z,y);
    if(east.inside(x,z))return 9;
    if(x>=28)return 8;
    if(x>=19.7)return 7;
    if(!inLab(x,z))return x< -19||x< -14.2&&z< -9.1?1:0;
    if(x< -46&&z> -35.4&&z<=-24.96)return 6;
    if(z> -28&&x<=-23&&y< -3)return 4;
    if(z< -32&&x>=-36&&x<=-30)return 6;
    return y< -8?5:y< -3?3:2;
  }
  function levelAt(x,z,y){
    const k=extra.section(x,z,y);if(k)return extra.level(k,x,z,y);
    if(east.inside(x,z))return east.floor(x,z)<east.stair.base/2?2:3;
    if(x< -46&&z< -21)return z< -29.9?1:2;
    const zone=zoneAt(x,z,y);
    return zone===4?2:y< -8.1?1:y< -2.8?2:3;
  }
  // Continuous footing follows the nosings. The visible treads remain solid to rays.
  function floorY(x,z,y=0){
    const k=extra.section(x,z,y);if(k)return extra.support(k,x,z,y);
    if(inLab(x,z))return lab.floor(x,z,y);
    if(x>=19.7)return east.floor(x,z);
    if(z<-.93){
      // The two exposed sides of the first few treads are walkable too.
      // Let the foot radius engage the side gradually. The central slope
      // and the full-height landing behind the planters stay unchanged.
      const run=z+3.45,edge=3.06+.36-Math.abs(x);
      if(run<=0||edge<=0)return 0;
      const slope=landing/2.52;
      return Math.min(run*slope,edge*.59+Math.max(0,run-.93)*.535);
    }
    if(z<.23)return Math.abs(x)<=3.06?landing:0;
    if(x< -6.54)return landing+.3*Math.min(1,Math.max(0,(z-5.16)/.8));
    const ramp=landing+.6*Math.min(1,Math.max(0,(z-4.98)/1.6));
    // Across the exposed end of each pier the stair meets the raised
    // central floor. Join the last few centimetres continuously.
    if(z<4.98||Math.abs(x)>=2.43)return ramp;
    return ramp+(office-ramp)*Math.min(1,(2.43-Math.abs(x))/.8);
  }
  const devices=createMapDevices(lab,extra);
  return attachMovement({id:'core',devices,roofs,extra,east,zones,zoneAt,levelAt,inLab,lab,gates,passage,footprint,walls,solids,props,steps,decks,
    floorY,spawns,sectors,sectorAt,spawn,supply,ceiling,hall,landing,office,suite});
}

// Card access is per crossing. A room sends four persistent gate flags
// and one bit per pane, independent of shot receipts and movement packets.
function cardGate(name,card,doors,inRange,duration=810,animate){
  for(const d of doors)d.sill=d.base;
  let started=null,progress=0;
  function set(t){
    progress=t*t*(3-2*t);
    if(animate)animate(progress);
    else for(const d of doors)d.base=d.sill+progress*(d.h-d.sill);
  }
  function reset(){started=null;set(0)}
  function swipe(){
    if(started!==null)return false;
    started=performance.now();
    return true;
  }
  function update(){
    if(started!==null&&progress<1)set(Math.min(1,Math.max(0,(performance.now()-started)/duration)));
  }
  return {name,card,doors,reset,swipe,update,near:(x,y,z)=>started===null&&inRange(x,y,z),
    get unlocked(){return started!==null},get progress(){return progress}};
}
function createMapDevices(lab,extra){
  const gates=extra.north?[extra.north.staffGate,extra.north.staffOne]:[];
  if(extra.coast)gates.push(extra.coast.westGate,extra.coast.drawbridge);
  gates.forEach((d,i)=>d.id=i);
  const panes=lab.solids.filter(b=>b.glazing).concat(extra.solids.filter(b=>b.glazing));
  if(panes.length>27)throw Error('Too many panels for one room state');
  panes.forEach((b,i)=>{b.sill=b.base;b.bit=1<<(i+4)});
  const glassAt=indexFootprints(panes,.01);
  const doors=gates.flatMap(g=>g.doors);
  let broken=0,pending=0;
  function near(x,y,z){return gates.find(g=>g.near(x,y,z))}
  function update(){for(const g of gates)g.update()}
  function reset(){
    for(const g of gates)g.reset();
    for(const b of panes){b.base=b.sill;b.point=null}
    broken=pending=0;
  }
  function bits(){
    let state=broken;
    for(const g of gates)if(g.unlocked)state|=1<<g.id;
    return state;
  }
  // Score a hit only at the first actual stop. Laser range checks,
  // line of sight and bullets stopped by a person cannot break a pane.
  function strike(x,y,z){
    for(const b of glassAt(x,z)){
      if(y<b.base-1e-6||y>b.h+1e-6||x<b.x1-1e-6||x>b.x2+1e-6||z<b.z1-1e-6||z>b.z2+1e-6)continue;
      b.point??={x,y,z};pending|=b.bit;
      return true;
    }
    return false;
  }
  function commit(){
    // Every pellet of a shell sees the same pane. Invalidate the solid
    // in place only after the entire fan has been resolved.
    if(!pending)return;
    for(const b of panes)if(pending&b.bit)b.base=Infinity;
    broken|=pending;pending=0;
  }
  function apply(state){
    if(!Number.isSafeInteger(state)||state<0||state>=2**(panes.length+4))return;
    for(const g of gates)if(state&(1<<g.id))g.swipe();
    pending|=state&~broken&~15;
    commit();
  }
  // A burst of missing remote poses cannot hop from one side of a
  // locked opening to the other. Test the crossing at the actor's torso.
  function crosses(x0,y0,z0,x,y,z){
    function cuts(b){
      if(b.base>=b.h)return false;
      const across=b.w>b.d,c=b.orient?.c??1,s=b.orient?.s??0;
      const a=(x0-b.x)*(across?s:c)+(z0-b.z)*(across?c:-s);
      const v=(x-b.x)*(across?s:c)+(z-b.z)*(across?c:-s);
      if(a*v>=0)return false;
      const t=a/(a-v),h=y0+(y-y0)*t;
      if(h+1.14<b.base||h>=b.h)return false;
      const dx=x0+(x-x0)*t-b.x,dz=z0+(z-z0)*t-b.z;
      return Math.abs(across?dx*c-dz*s:dx*s+dz*c)<Math.max(b.w,b.d)/2;
    }
    return doors.some(cuts)||panes.some(cuts);
  }
  return {gates,panes,near,reset,update,bits,strike,commit,apply,crosses,get broken(){return broken}};
}

// Keep movement, mantling, player bounds and the ray grid identical in both
// modes. Map descriptions supply solids and the shape of the walking surface.
function attachMovement(layout){
  const {extra,east,inLab,lab,footprint,solids,props,floorY,ceiling,arena}=layout;
  const overlap=touchesBody;
  const blocks=solids.filter(b=>b.kind!=='deck'&&b.kind!=='step'&&b.kind!=='planter');
  for(const b of props)if(b.kind==='planter'){
    [b.cutX,b.cutZ]=planterInset(b.w,b.d);
    blocks.push(b);
  }
  const blocksAt=indexFootprints(blocks,.91),propsAt=indexFootprints(blocks.filter(b=>b.kind!=='wall'&&b.kind!=='beam'&&b.kind!=='link'&&b.kind!=='planter'));
  // Only exposed tops are walkable. Keep glass, guardrails, tall plants
  // and the solid sides of machines out of the automatic step probe.
  const tops=[],stepHeight=.55;
  // Only Space Base uses the taller pallet range. Compare a ledge to
  // the take-off floor, including when the jump reaches the face late.
  const pullHeight=layout.id==='core'?1.75:1.57;
  function markTop(b){
    // A tall pallet may be only a few centimetres above the next one.
    // The reach limit belongs to the approach, not to the whole stack.
    const rise=b.h-b.base;
    if(b.w<.4||b.d<.4||rise<(b.caseTop?.21:.29)-1e-6)return;
    // One stacked cell can contain two strongboxes. Its upper tier
    // is reachable from a neighbour, never directly from the floor.
    if(rise>1.75+1e-6&&!['h1cases','h1cargo','crate','container','elbows'].includes(b.style))return;
    b.stand=true;tops.push(b);
  }
  for(const b of props)if(['case','bluebox','pallet','coffee','cabinet','bed','fridge'].includes(b.kind))markTop(b);
  for(const b of blocks)if(b.kind==='couch'&&b.stand)tops.push(b);
  // Short trim and furniture can catch a foot between neighbouring tops
  // but are too narrow or cluttered for a handhold from floor level.
  for(const b of props)if(b.kind==='lowback'||b.kind==='chair'||b.kind==='desk'||b.kind==='pot'&&b.h-b.base<=stepHeight)
    b.stepOnly=b.stand=true;
  // Truck roofs also catch a player who jumps across from a container.
  // Even the narrow uprights must support the feet until the body is clear.
  if(arena)for(const b of solids)if(b.roof||b.kind==='truck'){b.stand=true;tops.push(b)}
  const arenaTop=arena?Math.max(...tops.map(b=>b.h)):0;
  for(const b of lab.solids)if(b.caseTop)markTop(b);
  for(const b of east.solids)if(b.caseTop)markTop(b);
  for(const b of extra.solids)if(b.caseTop||['crate','container','h1cases','h1cargo','cases','cleanCase','cart','worktop'].includes(b.style))markTop(b);
  // Low guards have finite tops. Keep ordinary walking, bullets and
  // lean tests on their original shapes, including curved and raked runs.
  const rails=lab.solids.concat(east.solids).filter(b=>b.rail);
  for(const b of extra.solids)if(b.rail||b.style==='rail'||b.style==='banister'||b.style==='h1side'||
    b.style==='arc'&&b.kind==='prop'||b.style==='balcony'&&b.h-b.base<1.4){
    b.rail=true;rails.push(b);
  }
  for(const b of rails)b.stand=true;
  function canStepOn(b){
    return b.stepOnly||b.stand&&!b.rail&&!b.noPull&&b.kind!=='wall'&&Math.min(b.w,b.d)>=.4;
  }
  const railsAt=indexFootprints(rails,2.6,2.6),dropAt=indexFootprints(rails,6.6,4);
  // The narrow circular machine feet can support a jump, but leave
  // no space for a two-handed pull past the central column.
  const ledgesAt=indexFootprints([...new Set([...tops,...props,...lab.solids,...east.solids,...extra.solids].filter(b=>b.stand))],1.4,2.4);
  // Derive the bottom of a load-bearing pair from its actual footprint.
  // An isolated shelf or a box suspended in the air gets no such allowance.
  for(const b of tops)if(b.style==='crate'){
    for(const lower of ledgesAt(b.x,b.z)){
      if(lower.style!=='crate'||lower.group!==b.group||Math.abs(lower.h-b.base)>.002)continue;
      if(lower.x1<=b.x1&&lower.x2>=b.x2&&lower.z1<=b.z1&&lower.z2>=b.z2){
        // On a raised service lane the actual landing can be the road
        // below the slab. A connected downhill ramp can end lower still.
        const deck=floorY(b.x,b.z,lower.base-.2);
        b.stackBase=Math.min(lower.base,Number.isFinite(deck)?deck:lower.base,b.rampFloor??Infinity);
        break;
      }
    }
  }
  // A bank's .h is the maximum at one end, never a horizontal landing.
  // Rotated banks store the same incline as a world-space plane.
  const lipsAt=indexFootprints(extra.solids.concat(lab.solids).filter(b=>
    (b.kind==='deck'||b.kind==='step')&&!b.bank&&!b.plane));
  // Jump height is proportional to the square of take-off speed. Keep the
  // same gravity and share the arc with the room's ledge checks.
  const jump={speed:5.65,gravity:17.5,giantHeight:2.5};
  const ratio=Math.sqrt(jump.giantHeight);
  jump.giantSpeed=jump.speed*ratio;
  jump.stepBias=(ratio-1)/2;
  const addedRise=(jump.giantSpeed**2-jump.speed**2)/(2*jump.gravity);
  // A sprint off a container can outlast a speed buff. Index the
  // boosted flight radius too; a normal jump still uses normal reach.
  const takeoffAt=indexFootprints(tops,18.6,8);
  const banksAt=indexFootprints((extra.floors||[]).filter(f=>f.style==='grade'&&Math.abs(f.rise)>1.8),8,8);
  const launchPad=extra.coast?.areas.get('launchPad');
  // Maximum clearance above a slope is the jump arc plus the elevation
  // lost running downhill. At the foot, subtract any flat run-out first.
  function downhillJump(x,z,y,h,v,speed){
    for(const f of banksAt(x,z)){
      const dx=x-f.x,dz=z-f.z,c=f.orient?.c??1,s=f.orient?.s??0;
      const u=dx*c-dz*s,w=dx*s+dz*c,along=f.axis==='x';
      if(Math.abs(along?w:u)>(along?f.d:f.w)*.5+.01)continue;
      const length=along?f.w:f.d,grade=Math.abs(f.rise)/length;
      const run=length*.5-Math.sign(f.rise)*(along?u:w);
      const top=Math.max(f.h,f.h+f.rise),drop=grade*Math.min(length,run);
      if(run<0||y>top+v*v/(2*jump.gravity)+.01||Math.abs(h-top+drop)>.04)continue;
      const flat=Math.max(0,run-length);
      const t=Math.max(v/jump.gravity,Math.min(run/speed,(v+speed*grade)/jump.gravity));
      const gain=Math.min(drop,(speed*t-flat)*grade);
      if(gain>=0&&y-h<=(v-jump.gravity*t*.5)*t+gain+.08)return true;
    }
    return false;
  }
  // A sprinting jump from a crate beside descending stairs may be higher
  // than a jump from the local tread. Keep the normal limit everywhere else.
  function giantAirOK(x,z,y,h){return airOK(x,z,y,h,true)}
  function airOK(x,z,y,h,high=false,boost=1){
    // Both arenas have a single floor. A pallet passing underneath a
    // jumper must not invalidate the higher container they launched from.
    if(arena)h=0;
    if(y<=h+2.75)return true;
    const rise=high?addedRise:0,v=high?jump.giantSpeed:jump.speed;
    if(boost>1&&!arena&&downhillJump(x,z,y,h,v,7.48*boost))return true;
    // A jump down a bank gains ground clearance while the character is
    // still rising. Count only the height available on the current bank.
    if(high&&y<=h+2.75+rise&&!arena){
      const lane=extra.pieces[extra.section(x,z,h)];
      if(lane)for(const f of lane.floorsAt(x,z))if((f.rise||f.elevation)&&onSurface(f,x,z)){
        const base=f.elevation?f.elevation(x,z):f.h+f.rise*(f.axis==='x'?(x-f.l)/f.w:(z-f.n)/f.d);
        if(Math.abs(h-base)>.04)continue;
        if(f.rise&&y<=Math.max(f.h,f.h+f.rise)+2.75)return true;
        if(f.style==='sand'){
          // Sand heights live on metre vertices. Probe a take-off radius
          // only for the short interval when a downhill jump needs it.
          const reach=7.48*v/jump.gravity+.85;
          for(let u=Math.ceil(x-reach);u<=x+reach;u++)for(let w=Math.ceil(z-reach);w<=z+reach;w++)
            if((x-u)**2+(z-w)**2<=reach**2&&onSurface(f,u,w)&&y<=f.elevation(u,w)+2.75)return true;
        }
      }
    }
    // At the return above the passage in the black hall the last
    // tiles project beyond the wall. Allow the complete descent arc.
    if(arena&&y>arenaTop+.93+rise)return false;
    if(x>48&&x<51&&z>=5&&z<9&&y<=.92+rise&&floorY(x,z,y)===-4.2)return true;
    // Include the horizontal reach of a jump from the raised instrument,
    // its two top treads and the descent along either ladder.
    const rig=east.machine;
    if(rig&&east.inside(x,z)&&y<=rig.top+.92+rise){
      const reach=.365+7.48*boost*(v+Math.sqrt(Math.max(0,v*v-2*jump.gravity*(y-rig.top))))/jump.gravity;
      if(rig.caps.some(b=>overlap(b,x,z,reach)))return true;
    }
    for(const slab of lipsAt(x,z))if(slab.h>h+.94&&slab.h<=y+.002&&y<=slab.h+.92+rise&&overlap(slab,x,z,.358))return true;
    if(h===extra.rope.bottom&&extra.overShaft(x,z,y)&&y<=extra.rope.top+.92+rise)return true;
    // The open side of the launch rail has no guard to supply a take-off
    // point. Bound a fall by the distance from its actual edge, including
    // the first unsupported stride before vertical integration.
    const edge=launchPad?.dropEdge;
    if(edge&&h>=extra.coast.base-.01&&h<edge.top-1.8&&y<=edge.top+.92+rise){
      const across=launchPad.frame.U(x,z)-edge.x,t=launchPad.frame.V(x,z);
      const dt=(v+Math.sqrt(Math.max(0,v*v-2*jump.gravity*(y-edge.top))))/jump.gravity;
      if(across>=-.001&&Math.hypot(across,Math.max(edge.from-t,t-edge.to,0))<=.365+7.48*boost*dt)return true;
    }
    // On the low side of a guard the next real floor can be one or
    // two flights below us. Bound the fall by a nearby take-off lip and
    // the same horizontal and vertical speeds used for the local player.
    if(y-h<=8.6+rise)for(const b of dropAt(x,z)){
      const fall=b.h+.14+rise-y;
      if(fall<-.79||b.h<=h+.31||b.h>h+7.84)continue;
      const reach=Math.min(6.58,2.85+7.48*Math.sqrt(Math.max(0,fall+.79)*2/jump.gravity));
      if(overlap(b,x,z,reach))return true;
    }
    for(const b of takeoffAt(x,z)){
      const dy=y-b.h;
      if(dy>.918+rise)continue;
      // A supported stack is a valid take-off even after a size change.
      // When jumping beyond its base onto a ramp, use the usual slope bounds.
      const onStack=b.stackBase!==undefined&&h>=b.stackBase-.01;
      if(b.style==='container'){
        // On the low side of the dune the ground is still 2.75 m away
        // 1.492 m below the container top.
        if(dy< -1.51||y>h+5.3+rise)continue;
      }else if(!onStack&&(dy< -1.19||y>h+3.85+rise||b.base<h-.01||b.base>h+2.55))continue;
      const reach=.365+7.48*boost*(v+Math.sqrt(Math.max(0,v*v-2*jump.gravity*dy)))/jump.gravity;
      if(overlap(b,x,z,reach))return true;
    }
    return false;
  }
  function supportedTop(x,z,r,y,h){
    const deck=h;
    for(const b of ledgesAt(x,z,r)){
      if(b.h>h&&b.h<=y+.001&&overlap(b,x,z,r))h=b.h;
    }
    // A foot that still overlaps a slab at an open edge cannot drop
    // through its underside. Normal staircase interpolation uses the centre.
    if(y-deck>.94)for(const b of lipsAt(x,z,r)){
      if(b.h>h&&b.h>deck+(b.kind==='step'?1.54:.94)&&b.h<=y+.001&&overlap(b,x,z,r))h=b.h;
    }
    return h;
  }
  const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
  // A planted hand, a vertical pull and then the step in. Feet only cross
  // the front face once they are high enough to clear the entire lip.
  function mantlePose(m,t,out){
    const approach=smooth(t/.37),rise=smooth((t-.086)/.48),cross=smooth((t-.565)/.435);
    out.x=m.x+(m.waitX-m.x)*approach+(m.endX-m.waitX)*cross;
    out.z=m.z+(m.waitZ-m.z)*approach+(m.endZ-m.waitZ)*cross;
    out.y=m.y+(m.top-m.y)*rise+.062*Math.sin(Math.PI*smooth((t-.35)/.65));
    if(m.grade)out.y+=m.grade*approach*(1-rise);
    out.low=m.vault?Math.max(0,Math.min(1,(out.y+1.86-overhead(out.x,out.z,.36,out.y))/.56)):0;
  }
  function freePose(q,bots,r=.36){
    if(!can(q.x,q.z,q.y,r,null,q.low)||q.y+1.818-.56*q.low>overhead(q.x,q.z,r,q.y))return false;
    for(const b of bots)if(b.hp>0&&q.y-b.y<1.76*(b.size||1)&&b.y-q.y<1.76&&
      (b.x-q.x)**2+(b.z-q.z)**2<(.36+.28*(b.size||1))**2)return false;
    return true;
  }
  // Try the apex, far edge and foot clearance first. Still check all 33
  // poses and end at 32 so the descent starts at the exact far lip.
  const vaultTests=[24,30,22,25,9,23,1];
  for(let i=0;i<=32;i++)if(!vaultTests.includes(i))vaultTests.push(i);
  function vaultPlan(p,bots=[],angle=p.angle,jumping=false){
    if(!p.onGround&&!jumping||p.climb||p.ride||p.mantle||p.prone||p.low>.64||p.flat>.18)return null;
    const near=railsAt(p.x,p.z),dx=Math.sin(angle),dz=-Math.cos(angle);
    let best=null,cost=Infinity;
    // Try the intended line first. Beside a post or the seam of a
    // curved rail, a short sideways foot placement can give both feet
    // clear space without crossing the post or skipping any collisions.
    if(!near.length)return null;
    for(const bias of [0,.19,-.19,.327,-.327]){
      for(const b of near){
        if(b.h<p.y+.022||b.h>p.y+1.91)continue;
        // Stair rails may run along either axis. The very short caps
        // of the blue stairs are wider than long but continue the Z run.
        const alongZ=b.w<b.d||b.group==='blue'&&b.style==='banister';
        const nx=alongZ?(b.orient?.c??1):(b.orient?.s??0),nz=alongZ?-(b.orient?.s??0):(b.orient?.c??1);
        const dist=(b.x-p.x)*nx+(b.z-p.z)*nz,sgn=dist>0?1:-1;
        const fx=nx*sgn,fz=nz*sgn,facing=dx*fx+dz*fz;
        const thick=alongZ?b.w:b.d,span=(alongZ?b.d:b.w)/2,gap=Math.abs(dist)-thick*.5;
        if(facing<(bias ? .8 : .32)||gap<.3599||gap>(jumping ? .69 : 1.23))continue;
        const lateral=(p.z-b.z)*fx-(p.x-b.x)*fz;
        const aim=lateral+(bias||gap*(dz*fx-dx*fz)/facing);
        if(Math.abs(aim)>span+.105&&Math.abs(lateral)>span+.028)continue;
        const offset=Math.max(-span,Math.min(span,lateral+(bias||Math.max(-.31,Math.min(.31,(aim-lateral)*.69)))))-lateral;
        const value=gap/facing+Math.abs(offset)*.29;
        if(value>=cost||Math.abs(offset)>.365||bias&&Math.abs(offset-bias)>.095)continue;
        // Take a short step to the rail, vault *past* its far face and
        // return control in the air. Preflight the entire descent as well:
        // no teleport, no push through glazing and no landing inside a case.
        const lipX=p.x+fx*gap-fz*offset,lipZ=p.z+fz*gap+fx*offset;
        // A guard may be set back from the face of a raised platform.
        // Clear the projecting deck with the feet before crossing the bar.
        const hold=p.y<b.base&&b.inset ? Math.max(.45,.371+b.inset) : .45;
        const m={vault:true,x:p.x,y:p.y,z:p.z,fx,fz,lipX,lipZ,time:0,t:0,
          waitX:lipX-fx*Math.min(gap,hold),waitZ:lipZ-fz*Math.min(gap,hold)};
        // The foot closest to an uphill post rises with the tread
        // before the hands lift the body. Keep the original step limit.
        const gain=floorY(m.waitX,m.waitZ,p.y)-p.y;
        if(gain>0&&gain<=.18&&onGrade(gain,Math.hypot(m.waitX-p.x,m.waitZ-p.z)))m.grade=gain;
        const q={};
        for(const reach of [.73,1.03,.505,1.36]){
          m.endX=lipX+fx*(reach+thick);m.endZ=lipZ+fz*(reach+thick);
          m.top=b.h;
          // The footprint may cover multiple treads or both rails of a
          // return staircase. Clear their highest point before advancing.
          for(const bar of near){
            if(bar.h<=m.top||bar.h>p.y+1.91)continue;
            const s=Math.max(-.36,Math.min(reach+thick,(bar.x-lipX)*fx+(bar.z-lipZ)*fz));
            if(overlap(bar,lipX+fx*s,lipZ+fz*s,.373))m.top=bar.h;
          }
          m.landing=ground(m.endX,m.endZ,.36,m.top);
          if(!Number.isFinite(m.landing)||m.landing>m.top+.001||m.top-m.landing>7.81||
             near.some(bar=>Math.abs(bar.h-m.landing)<.002&&overlap(bar,m.endX,m.endZ,.372)))continue;
          m.duration=Math.max(.47+(m.top-p.y)*.111+(gap-.36)*.178,(reach+thick+hold)*.476);
          let ok=true;
          for(const i of vaultTests){
            mantlePose(m,i/32,q);
            if(!freePose(q,bots)||ground(q.x,q.z,.36,q.y)>q.y+.002){ok=false;break}
          }
          if(!ok)continue;
          const count=Math.ceil((m.top-m.landing)/.131);
          for(let i=1;i<=count;i++){
            q.y=m.top+(m.landing-m.top)*i/count;
            if(!freePose(q,bots)||ground(q.x,q.z,.36,q.y)>q.y+.003){ok=false;break}
          }
          if(ok){cost=value;best=m;break}
        }
      }
      if(best)break;
    }
    return best;
  }
  function mantlePlan(p,bots=[],air=false,manual=false){
    const falling=air==='fall',rising=air&&!falling;
    if((air?p.onGround:!p.onGround)||rising&&(p.vy<=0||p.highJump||!Number.isFinite(p.jumpY))||
       falling&&p.vy>0||p.climb||p.ride||p.mantle||p.release||p.slide||p.prone||p.low>.64||p.flat>.18||p.pitch>.65)return null;
    // Keep a shrunken player's hand checks on the same side of the face
    // as the feet. Large characters tuck in to normal width during a pull.
    const radius=Math.min(.36,p.radius||.36);
    const reach=falling?Math.max(.69,(p.radius||.36)+.16):rising?.56:1.04;
    const nearby=ledgesAt(p.x,p.z);
    if(!nearby.length)return null;
    const dx=Math.sin(p.angle),dz=-Math.cos(p.angle);
    let best=null,cost=Infinity;
    for(const b of nearby){
      // A rounded bumper still has a broad, flat bonnet. Keep the
      // handhold on its straight edge and exclude posts and cylinders.
      const round=b.rounding||0;
      if(b.noPull||b.stepOnly||b.kind==='truck'&&Math.min(b.w,b.d)<.6||
         round&&Math.min(b.w,b.d)-2*round<.63)continue;
      // Rising grabs respect the original take-off height. After the
      // apex (or walking off a ledge), the hands reach from the current
      // position. Never restart a jump or pull onto a rail from the air.
      const step=b.h-p.y,rise=rising?b.h-p.jumpY:step;
      if(rise>(falling?(manual?1.85:1.6):pullHeight)+1e-6)continue;
      if(air){
        if(rising&&rise<=.92||step<.002||b.rail||!canStepOn(b))continue;
        // Let the next stride clear a low doorstep without a hand animation.
        // Across a gap the floor is lower, even if the miss is only a few cm.
        if(falling&&!manual&&step<=stepHeight+.001&&b.h-ground(p.x,p.z,radius,p.y)<=stepHeight+.001)continue;
      }else if(step<.29||step<=stepHeight+.001&&canStepOn(b))continue;
      const c=b.orient?.c??1,s=b.orient?.s??0,ax=b.x-p.x,az=b.z-p.z;
      const u=ax*c-az*s,v=ax*s+az*c,gapX=Math.abs(u)-b.w/2,gapZ=Math.abs(v)-b.d/2;
      const useX=gapX>gapZ,sign=Math.sign(useX?u:v);
      const fx=sign*(useX?c:s),fz=sign*(useX?-s:c);
      const depth=useX?gapX:gapZ,facing=dx*fx+dz*fz;
      if(depth<radius-.0001||depth>reach||facing<(air?.72:.58))continue;
      const span=useX?b.d:b.w,edgeX=p.x+depth*dx/facing,edgeZ=p.z+depth*dz/facing;
      const off=(edgeX-b.x)*-fz+(edgeZ-b.z)*fx;
      if(Math.abs(off)>span*.5+.047)continue;
      const value=depth/facing+Math.abs(off)*.055+step*.04;
      if(value>=cost)continue;
      const sideSpace=Math.max(0,span*.5-Math.max(arena?.315:radius+.01,round)),side=Math.max(-sideSpace,Math.min(sideSpace,off));
      const half=(useX?b.w:b.d)*.5,lipX=b.x-fx*half-fz*side,lipZ=b.z-fz*half+fx*side;
      // A forward pull must not carry the body sideways around a corner.
      if(Math.abs((p.x-lipX)*fz-(p.z-lipZ)*fx)>.64)continue;
      // A lower box may project up to 15 cm past the tier being caught.
      // Lift the feet clear before crossing it, without moving backwards.
      const wait=Math.min(depth,falling?.53:.371);
      const m={x:p.x,y:p.y,z:p.z,top:b.h,fx,fz,lipX,lipZ,falling,
        waitX:lipX-fx*wait,waitZ:lipZ-fz*wait,
        time:0,t:0,duration:(falling?.344:.442)+.19*step+.086*(depth-radius)};
      // Try the deeper landing first. A thin shelf in front of a motor
      // or a second tier may fit a planted foot closer to the front edge.
      const q={};
      for(let attempt=0;attempt<2;attempt++){
        if(attempt&&(half<.2||b.rail||arena))break;
        const inset=attempt?.16:Math.min(.465,half);
        m.endX=lipX+fx*inset;m.endZ=lipZ+fz*inset;
        if(!overlap(b,m.endX,m.endZ,0))continue;
        let safe=true;
        for(let i=0;i<=28;i++){
          mantlePose(m,i/28,q);
          if(!freePose(q,bots,radius)||ground(q.x,q.z,radius,q.y)>q.y+.003){safe=false;break}
        }
        if(!safe||Math.abs(ground(q.x,q.z,radius,q.y)-b.h)>.002)continue;
        best=m;cost=value;break;
      }
    }
    return best;
  }
  function mantleStep(p,dt,bots){
    const m=p.mantle;
    m.time+=dt;m.t=Math.min(1,m.time/m.duration);
    mantlePose(m,m.t,m.next||(m.next={}));
    const q=m.next;
    p.vx=p.vy=p.vz=0;
    // A moving occupant can interrupt the pull. Drop from the last clear
    // point under normal gravity, never rewind to the take-off position.
    const radius=Math.min(.36,p.radius||.36);
    if(!freePose(q,bots,radius)||ground(q.x,q.z,radius,q.y)>q.y+.003){
      p.mantle=null;p.onGround=false;return false;
    }
    p.x=q.x;p.y=q.y;p.z=q.z;
    if(m.vault)p.low=Math.max(p.low||0,q.low);
    if(m.t===1){
      p.x=m.endX;p.y=m.top;p.z=m.endZ;p.mantle=null;
      p.onGround=!m.vault||m.landing>=m.top-.002;
      if(!p.onGround)p.vy=-.48;
    }
    return true;
  }
  function can(x,z,y,r=.36,hit,low=0,high=false,boost=1){
    const checkAir=boost>1?(u,v,t,h)=>airOK(u,v,t,h,high,boost):high?giantAirOK:airOK;
    const k=extra.section(x,z,y);if(k)return extra.can(k,x,z,y,r,hit,checkAir);
    if(inLab(x,z))return lab.can(x,z,y,r,hit,checkAir,low);
    if(!arena&&x>=19.34&&!east.can(x,z,y,r,hit,checkAir))return false;
    // Keep touching footprints connected at the shared edge of the west passage.
    if((arena||x<19.7)&&!footprint.some(b=>Math.abs(x-b.x)<=b.w/2+1e-6&&Math.abs(z-b.z)<=b.d/2+1e-6))return false;
    const foot=floorY(x,z);
    if(foot>y+.185||!checkAir(x,z,y,foot))return false;
    for(const b of blocksAt(x,z,r)){
      // Preserve the perimeter normal for sliding even at the top of a
      // giant jump. Otherwise the player can descend inside the fence.
      if(b.base>y+1.81||b.h<=y+.001&&b.kind!=='planter'&&!(arena&&b.kind==='wall'))continue;
      if(x<b.x1-r||x>b.x2+r||z<b.z1-r||z>b.z2+r)continue;
      if(b.kind==='planter'){
        // Continuous contact avoids a sideways step when a millimetre-
        // rounded room update lies across the edge of a rendered tier.
        const q=Math.max(0,Math.min(.881,(foot-b.base-.12)/(b.h-b.base-.212)));
        const cx=b.cutX*q,cz=b.cutZ*q;
        const x1=b.x1+cx,x2=b.x2-cx,z1=b.z1+cz,z2=b.z2-cz;
        const u=Math.max(0,x1-x,x-x2),v=Math.max(0,z1-z,z-z2);
        if(r?u*u+v*v>=r*r:u||v)continue;
        if(hit){
          const side=hit.taper||(hit.taper={});
          side.x1=x1;side.x2=x2;side.z1=z1;side.z2=z2;hit.block=side;
        }
        return false;
      }
      if(overlap(b,x,z,r)){if(hit)hit.block=b;return false}
    }
    return true;
  }
  // Each physics step is shorter than a quarter of the body radius.
  // Resolve the attempted motion as one vector, so a grazing hit on a
  // rounded corner retains its tangent even with only W held down.
  const hit={block:null,guard:null};
  // Probe only a rejected grounded move. At a seam the first contact may
  // be the lower of several touching tops. Test the whole capsule against
  // the highest reachable one before changing either feet or camera.
  function stepUp(p,x,z,block){
    if(!(p.onGround??p.ground??true)||p.vy>0||p.climb||p.ride||p.mantle)return;
    if(block&&!canStepOn(block))return;
    // A giant contacts a low lip before the centre foot reaches it.
    // Test the same footprint that actually stopped this grounded move.
    const radius=p.radius||.36;
    const limit=p.y+(p.prone||p.slide ? .18 : stepHeight)+.001;
    let y=block?block.h:floorY(x,z,p.y);
    if(!(y>p.y+.001&&y<=limit))return;
    for(const b of ledgesAt(x,z,radius)){
      if(b.h>y&&b.h<=limit&&canStepOn(b)&&overlap(b,x,z,radius))y=b.h;
    }
    // At a shared corner a single toe may brush two tiers within one
    // frame. Finish the first stride before taking a second large rise.
    if(p.stepLift>0&&p.stepLift+y-p.y>stepHeight+.10)return;
    const head=y+1.82-.56*(p.low||0);
    if(head>overhead(p.x,p.z,radius,p.y)||head>overhead(x,z,radius,p.y)||
       !can(x,z,y,radius,null,p.low)||Math.abs(ground(x,z,radius,y)-y)>.003)return;
    return y;
  }
  function travel(p,dx,dz,bots){
    if(!dx&&!dz)return;
    const ox=p.x,oz=p.z,limit=dx*dx+dz*dz;
    const radius=p.radius||.36;
    function clear(x,z){
      hit.block=null;hit.guard=null;
      // A deliberate jump clears the gap. Walking to the lip keeps F
      // available even while the player holds the forward key.
      if((p.onGround??p.ground??true)&&extra.overShaft(x,z,p.y))return false;
      let y=p.y;
      if(!can(x,z,y,radius,hit,p.low,p.highJump,p.airBoost)){
        y=stepUp(p,x,z,hit.block);
        if(y===undefined)return false;
      }
      for(const b of bots){
        if(b.hp<=0||p.y-b.y>=1.75*(b.size||1)||b.y-y>=1.75*(p.size||1))continue;
        const d=(x-b.x)**2+(z-b.z)**2;
        if(d<=(radius+.28*(b.size||1))**2&&(y>p.y||d<=(ox-b.x)**2+(oz-b.z)**2)){
          // A grazing approach can slide round a guard. Leave network
          // players to the existing authoritative movement rules.
          if(b.sector>=0)hit.guard=b;
          return false;
        }
      }
      if(y>p.y){
        p.stepLift=(p.stepLift||0)+(y-p.y);
        if(radius>.36)p.rimHeight=y;
        p.y=y;
      }
      return true;
    }
    let x=ox+dx,z=oz+dz;
    for(let i=0;i<3;i++){
      if(clear(x,z)){p.x=x;p.z=z;return}
      const b=hit.block,g=hit.guard;
      if(!b&&!g)break;
      let nx=x-(g?g.x:Math.max(b.x1,Math.min(b.x2,x))),nz=z-(g?g.z:Math.max(b.z1,Math.min(b.z2,z)));
      if(b?.rounding&&!b.orient){
        nx=localDistance(x-b.x,b.w*.5-b.rounding);
        nz=localDistance(z-b.z,b.d*.5-b.rounding);
      }else if(b?.orient){
        const {c,s,u,v}=b.orient,k=b.rounding||0;
        const du=localDistance((x-b.x)*c-(z-b.z)*s,u-k),dv=localDistance((x-b.x)*s+(z-b.z)*c,v-k);
        nx=du*c+dv*s;nz=dv*c-du*s;
      }
      const dist=Math.sqrt(nx*nx+nz*nz);
      if(dist<.00001)break;
      const push=(radius+.00001+(g ? .28*(g.size||1) : b?.rounding||0)-dist)/dist;
      x+=nx*push;z+=nz*push;
      // A second contact must never push us backwards or add speed.
      if((x-ox)*dx+(z-oz)*dz<=0)break;
      const length2=(x-ox)**2+(z-oz)**2;
      if(length2>limit){
        const ratio=Math.sqrt(limit/length2);
        x=ox+(x-ox)*ratio;z=oz+(z-oz)*ratio;
      }
    }
    // No surface normal at a missing floor, another player or a height
    // limit. Allow the unobstructed axis only, still checking the full body.
    if(dx&&clear(ox+dx,oz)){p.x=ox+dx;return}
    if(dz&&clear(ox,oz+dz))p.z=oz+dz;
  }
  // Follow slopes at walking speed. A sudden drop, even a short one
  // between two rail segments, should start a fall instead of a snap.
  function onGrade(difference,distance){return difference>-.16&&difference<=distance*.75+.005}
  function walkable(x,z,r=.36,y=0){return can(x,z,floorY(x,z,y),r)}
  function ground(x,z,r=.36,y=0){
    if(arena)return supportedTop(x,z,r,y,0);
    const k=extra.section(x,z,y);
    if(k)return supportedTop(x,z,r,y,extra.support(k,x,z,y));
    if(inLab(x,z))return supportedTop(x,z,r,y,lab.floor(x,z,y));
    if(x>=19.7)return supportedTop(x,z,r,y,east.floor(x,z));
    let h=floorY(x,z);
    for(const b of propsAt(x,z,r))if(b.base<=y+1.81&&b.h>h&&overlap(b,x,z,r))h=b.h;
    return h;
  }
  function overhead(x,z,r=.36,y=0){
    const k=extra.section(x,z,y);if(k)return extra.overhead(k,x,z,y,r);
    if(inLab(x,z))return lab.overhead(x,z,y,r);
    if(arena){
      let limit=ceiling;
      for(const b of blocksAt(x,z,r))if(b.base>y+.001&&b.base<limit&&overlap(b,x,z,r))limit=b.base;
      return limit;
    }
    if(x>19.97+r)return east.overhead(x,z,r,y);
    let h=x>=19.7?4.1:ceiling;
    const foot=floorY(x,z,y);
    for(const b of blocksAt(x,z,r))if(b.base>=foot+1.79&&b.base<h&&overlap(b,x,z,r))h=b.base;
    return h;
  }
  // Two compact lookup grids serve the different query sizes. Reusing the
  // same solids keeps narrow-phase results identical to a full scene sweep.
  const barriers=solids.concat(lab.solids,east.solids,extra.solids);
  const leanAt=indexFootprints(barriers,1.55),cellSize=4;
  const rayAt=indexFootprints(barriers,.00001,cellSize);
  // A lean offsets the eyes only. Sweep against the same walls, window
  // panes, rails and props on both clients, leaving room for the near plane.
  function leanView(x,y,z,angle,low,flat,lean,viewHeight,scale=1){
    // Head bob is visual only and must not change clearance along an edge.
    const eye=y+(1.65-.56*low-.64*flat)*scale,side=Math.sign(lean);
    const reach=(.46-.06*low-.16*flat)*scale,dx=side*Math.cos(angle),dz=side*Math.sin(angle);
    let dist=Math.abs(lean)*reach;
    const pad=.155*scale,ix=1/(dx||1e-9),iz=1/(dz||1e-9);
    for(const b of leanAt(x,z)){
      if(b.base>eye+.11*scale||b.h<eye-.20*scale||x<b.x1-dist-pad||x>b.x2+dist+pad||
         z<b.z1-dist-pad||z>b.z2+dist+pad)continue;
      const near=Math.max(0,((dx>=0?b.x1-pad:b.x2+pad)-x)*ix,((dz>=0?b.z1-pad:b.z2+pad)-z)*iz);
      if(near>=dist)continue;
      const far=Math.min(((dx>=0?b.x2+pad:b.x1-pad)-x)*ix,((dz>=0?b.z2+pad:b.z1-pad)-z)*iz);
      if(near<=far)dist=b.orient?orientedRange(b,x,z,dx,dz,pad,near,far,dist):b.rounding?cornerRange(b,x,z,dx,dz,pad,near,far,dist):near;
    }
    lean=side*dist/reach;
    return {x:x+dist*dx,y,z:z+dist*dz,angle,lean,eye:(viewHeight??eye)-.42*dist*dist/scale};
  }
  // Feet stay put. Follow the torso and head instead of leaving an invisible
  // target in the upright position. Preserve the original bounds when upright.
  function playerParts(x,y,z,height,radius,view,visit){
    if(!view?.lean){visit(x,z,y,height,radius);return}
    const dx=view.x-x,dz=view.z-z;
    visit(x,z,y,height*.42,radius);
    visit(x+dx*.48,z+dz*.48,y+height*.42,height*.33,radius);
    visit(view.x,view.z,y+height*.75,height*.25,radius);
  }
  function trace(x,y,z,dx,dy,dz,range){
    let dist=range;
    if(dy<0){
      const t=-y/dy;
      if(t>=0&&!inLab(x+dx*t,z+dz*t)&&!east.inside(x+dx*t,z+dz*t)&&!extra.section(x+dx*t,z+dz*t,0))dist=Math.min(dist,t);
      else dist=Math.min(dist,(-10.7-y)/dy);
    }
    if(dy>0&&!extra.section(x,z,y))dist=Math.min(dist,((east.inside(x,z)?7.8:ceiling)-y)/dy);
    const ix=dx?1/dx:0,iy=dy?1/dy:0,iz=dz?1/dz:0;
    // Visit occupied cells in ray order. Stop as soon as a nearer hit
    // precedes the next boundary. Overlap padding covers exact corner ties.
    let u=Math.floor(x/cellSize),w=Math.floor(z/cellSize);
    const sx=dx>0?1:-1,sz=dz>0?1:-1;
    const stepX=dx?Math.abs(cellSize*ix):Infinity,stepZ=dz?Math.abs(cellSize*iz):Infinity;
    let nextX=dx?((u+(dx>0?1:0))*cellSize-x)*ix:Infinity;
    let nextZ=dz?((w+(dz>0?1:0))*cellSize-z)*iz:Infinity;
    // One step per crossed grid line, plus the origin and possible end ties.
    for(let remaining=2+Math.ceil(range*(Math.abs(dx)+Math.abs(dz))/cellSize);remaining>0;remaining--){
      for(const b of rayAt((u+.5)*cellSize,(w+.5)*cellSize)){
       if(b.base>=b.h)continue;
      // A parallel ray lying on a face stays in that slab. Faking a
      // direction makes a shot grazing the lip of a crate skip its far face.
      if(!dx&&(x<b.x1||x>b.x2)||!dy&&(y<b.base||y>b.h)||!dz&&(z<b.z1||z>b.z2))continue;
      let near=Math.max(0,((dx>=0?b.x1:b.x2)-x)*ix,((dy>=0?b.base:b.h)-y)*iy,((dz>=0?b.z1:b.z2)-z)*iz);
      if(near>dist)continue;
      let far=Math.min(dx?((dx>0?b.x2:b.x1)-x)*ix:Infinity,dy?((dy>0?b.h:b.base)-y)*iy:Infinity,dz?((dz>0?b.z2:b.z1)-z)*iz:Infinity);
      if(b.edges&&near<=far){
        for(const e of b.edges){
          const v=e.x*dx+e.z*dz,g=e.d-e.x*x-e.z*z;
          if(v>1e-10)near=Math.max(near,g/v);
          else if(v< -1e-10)far=Math.min(far,g/v);
          else if(g>1e-6){near=Infinity;break}
        }
      }
      if(b.plane&&near<=far){
        const [h,px,pz]=b.plane,den=dy-dx*px-dz*pz;
        if(Math.abs(den)>1e-10){
          const t=(h+px*(x-b.x)+pz*(z-b.z)-y)/den;
          if(t>=near-1e-6&&t<=far+1e-6&&touchesBody(b,x+dx*t,z+dz*t,0))dist=Math.min(dist,Math.max(0,t));
        }
        continue;
      }
      if(b.bank&&near<=far){
        // Clip the shot against the two triangles of this sand cell. A
        // coarse box alone would catch rounds above the downslope.
        const q=b.bank,u=x-b.x1,v=z-b.z1;
        for(let j=0;j<6;j+=3){
          const den=dy-dx*q[j+1]-dz*q[j+2];
          if(Math.abs(den)<1e-10)continue;
          const t=(q[j]+q[j+1]*u+q[j+2]*v-y)/den;
          const side=u+v+(dx+dz)*t;
          if(t>=near-1e-6&&t<=far+1e-6&&(j?side>=1-1e-6:side<=1+1e-6))dist=Math.min(dist,Math.max(0,t));
        }
        continue;
      }
      if(b.kind==='fin'){
        const slope=1.89/b.h,A=dz+dy*slope,B=b.z2-z-y*slope;
        if(A>0)far=Math.min(far,B/A);else if(A<0)near=Math.max(near,B/A);else if(B<0)continue;
      }
      // Preserve contact along the exact shared corner of two flat
      // boxes, even if the reciprocal products round in opposite directions.
      if(near<=far)dist=b.orient?orientedRange(b,x,z,dx,dz,0,near,far,dist):b.rounding?cornerRange(b,x,z,dx,dz,0,near,far,dist):near;
      else if(!b.orient&&!b.rounding&&!b.plane&&!b.edges&&!b.bank&&near-far<1e-9)dist=near;
      }
      if(Math.min(nextX,nextZ)>=dist)break;
      if(nextX<nextZ){u+=sx;nextX+=stepX}else{w+=sz;nextZ+=stepZ}
    }
    return dist;
  }
  return Object.assign(layout,{jump,can,travel,walkable,ground,overhead,airOK,onGrade,tops,rails,vaultPlan,mantlePlan,mantleStep,leanView,playerParts,trace});
}

// Positions are shared by the steelwork, hand animation and movement.
function blackMachineAccess(){
  const x=37,z=-1.9,deck=-3.28,top=1.59,angle=-.451;
  const rise=2.06,duration=rise+.58,rung=(top-deck)/14;
  const ladders=[-1,1].map(side=>{
    const railZ=z+side*1.84,feetZ=z+side*2.43,exitZ=z+side*.62;
    function near(p){
      if(!p.onGround||Math.abs(p.x-x)>.89)return 0;
      const d=(p.z-z)*side;
      if(Math.abs(p.y-deck)<.025&&d>=2.21&&d<=3.35)return 1;
      if(Math.abs(p.y-top)<.025&&d>=.32&&d<=2.27)return -1;
      return 0;
    }
    function mount(p,dir){
      const startZ=dir>0?feetZ:exitZ,align=Math.max(.12,Math.hypot(p.x-x,p.z-startZ)/3.25);
      p.climb={rail,x:p.x,z:p.z,startX:x,startZ,endX:x,endZ:exitZ,align,elapsed:0,t:dir>0?0:duration,dir};
      p.onGround=false;p.prone=false;p.peek=null;p.vx=p.vy=p.vz=0;
    }
    function advance(p,dt){advanceLadder(p,dt,x,feetZ,deck,top,rise,duration)}
    const rail={side,railZ,feetX:x,z:feetZ,exitZ,bottom:deck,endY:top,rung,duration,near,mount,advance};
    return rail;
  });
  function near(p){return Math.abs(p.x-x)<1&&ladders.find(rail=>rail.near(p))}
  return {x,z,deck,top,angle,ladders,caps:[],near};
}

// East approach, orange gallery and the lower test hall. The passage
// below the gallery is resolved by createExpansion using the player's feet.
function createEastPlan(jambs=[]){
  const solids=[],rooms=[],blocks=[];
  const inside=(x,z)=>x>=28&&x<=48&&z>=-12&&z<8;
  const stair={x:30.35,width:2.7,start:-.4,end:8,base:-4.2,count:24};
  function floor(x,z){
    if(!inside(x,z))return 0;
    if(Math.abs(x-stair.x)<=stair.width/2&&z>stair.start)
      return stair.base*(stair.end-z)/(stair.end-stair.start);
    return stair.base;
  }
  function room(l,r,n,s,level){
    rooms.push({x:(l+r)/2,z:(n+s)/2,w:r-l,d:s-n,level});
  }
  function solid(kind,x,z,w,d,h,base=0){
    const b={kind,x,z,w,d,h,base,x1:x-w/2,x2:x+w/2,z1:z-d/2,z2:z+d/2};
    solids.push(b);
    if(kind!=='step'&&kind!=='deck')blocks.push(b);
    return b;
  }
  room(19.7,24,-9.1,-4,3);room(20,24,-4,14,3);room(24,28,-6,14,3);
  room(28,46,8,12,3);room(42,46,12,15,3);
  room(28,48,-12,8,2);
  const wall=(x,z,w,d,h=4.1,b=0)=>solid('wall',x,z,w,d,h,b);
  wall(21.85,-9.1,4.3,.18);wall(20,5,.18,18);wall(24,14,8,.18);
  wall(24,-6.7,.18,4.8);wall(24,3.65,.18,10.7);wall(24,12.8,.18,2.4);
  wall(26,-6,4,.18);wall(28,8.275,.18,.55);wall(28,12.725,.18,2.55);
  for(const [x,z,d] of [[24,-3,2.6],[24,10.3,2.6],[28,10,2.9]])
    solid('beam',x,z,.25,d,4.1,3.1);
  for(const b of [[20.55,-4.82,.82,.98,.68],[23.43,3.45,.92,1.46,2.43],
    [23.29,6.84,1.18,1.59,1.96],[21.11,12.92,1.79,1.31,1.49],
    [21.02,13.79,1.61,.31,2.52],[26.52,13.13,1.91,1.41,2.09],
    [33.84,11.49,1.46,.94,2.34],[37.8,8.79,1.45,1.36,1.99],
    [42.54,14.19,.99,1.18,1.12]])solid('prop',...b).caseTop=b[4]<=1.57;
  wall(35,12,14,.22,5.5);wall(42,13.5,.2,3,5.5);wall(44,15,4,.2,5.5);wall(46,8.56,.2,1.12,5.5);wall(46,13.26,.2,3.48,5.5);
  solid('beam',46,10.32,.2,2.4,5.5,3.12);
  solid('deck',37,10,18,4,0,-.24);solid('deck',44,13.5,4,3,0,-.24);
  // The high window wall spans the shutters and the west stairhead.
  wall(28,-2,.34,20,7.8,-4.2);wall(48,-7.56,.36,8.88,7.8,-4.2);wall(48,0.02,.36,1.96,7.8,-4.2);
  wall(48,6.5,.36,3,-2.1,-4.2);wall(48,6.5,.36,3,7.8,1.19);solid('beam',48,-2.04,.36,2.16,7.8,-1.38);
  wall(34.12,-12,12.24,.46,7.8,-4.2);wall(45.22,-12,5.56,.46,7.8,-4.2);
  solid('beam',41.34,-12,2.2,.46,7.8,-1.62);
  wall(28.5,8,1,.19,7.8,-4.2);wall(30.35,8,2.7,.17,-.125,-4.2);wall(39.85,8,16.3,.19,7.8,-1.94);
  for(const [l,r] of [[31.7,34],[42,48]])wall((l+r)/2,8,r-l,.19,-1.94,-4.2);
  solid('beam',30.35,8,2.7,.19,7.8,3.14);
  solid('deck',38,-2,20,20,-4.2,-4.44);
  const machine=blackMachineAccess();
  {
    const {x,z,deck,top,angle,ladders,caps}=machine;
    solid('prop',x,z,7.4,6,deck,-4.2).caseTop=true;
    const mast=solid('prop',x,z,2.12,2.12,-.73,deck);
    mast.rounding=1.06;mast.stand=mast.noPull=true;
    caps.push(orientBox(solid('prop',x,z,2.431,2.26,top,-.73),angle));
    for(const {side,railZ} of ladders){
      // A short top tread bridges the angled rim of the housing.
      caps.push(solid('prop',x,z+side*1.44,.9,.91,top,top-.085));
      const frame=solid('prop',x,railZ,.89,.09,top,deck);
      frame.stand=frame.noPull=true;
      solid('prop',x+side*3.59,z,.053,5.69,-2.515,deck).rail=true;
      for(const d of [-1,1]){
        const bar=solid('prop',x+side*2.74,z+d*2.791,1.76,.049,-2.515,deck);
        bar.rail=true;bar.inset=3-2.791-bar.d*.5;
      }
      const joint=solid('prop',x+side*2.811,z+.563*side+1.192,.96,.96,-1.2,deck);
      joint.rounding=.48;joint.stand=joint.noPull=true;
    }
    for(const cap of caps)cap.stand=cap.noPull=true;
  }
  for(const b of [[47,3.55,2,8.9,-2.1],[47,.05,2,1.9,3.1],[45.2,4.8,1.6,3.6,-1.4],
    [44.41,-4.16,1.87,1.52,-2.916],[44.761,.731,1.958,1.049,-1.54],[44.761,1.827,1.958,1.049,-1.54]])
    solid('prop',...b,-4.2).caseTop=b[0]===44.41;
  // The angled hatch leaves a passage between the lower rim and the
  // handling case. Its former bounding square also enclosed that case.
  const yaw=-.978;
  for(const [along,v,width,depth,low,high] of [
    // The cap projects furthest at its centre, above head height.
    // The outer shell, annular ribs and cap each get their own depth.
    [0,-.113,8.246,.77,-4.2,4.3],
    [0,-.6,6.82,.205,-4.2,4.22],[0,-.6,8.246,.205,-2.17,2.17],
    [0,.39,2.48,.239,-2.662,2.662],[0,.423,4.97,.271,-2.259,2.259],
    [0,.668,2.986,.389,-1.49,1.49],
    [-2.95,.31,2.44,.4,-4.2,-.8],[2.95,.31,2.44,.4,-4.2,-.8],
    [2.94,.8,.79,.115,-3.11,2.1]]){
    const x=44.927+along*Math.cos(yaw)+v*Math.sin(yaw),z=-7.535-along*Math.sin(yaw)+v*Math.cos(yaw);
    orientBox(solid('prop',x,z,width,depth,high,low),yaw);
  }
  // The south and west aisles continue underneath the inspection gantry.
  solid('beam',29.984,-5.294,3.517,6.125,-.929,-1.318);
  solid('prop',29.082,-7.332,1.367,1.767,-1.727,-4.2);
  solid('prop',29.091,-3.75,1.381,1.94,-2.371,-4.2);
  for(let i=1;i<=stair.count;i++){
    const dz=(stair.end-stair.start)/stair.count,z=stair.start+dz*(i-.5);
    const y=stair.base*(1-i/stair.count);
    solid('step',stair.x,z,stair.width,dz,y,y-.32);
    for(const x of [29,31.7])solid('prop',x,z,.092,dz,y+1.05,-4.2).rail=true;
  }
  blocks.push(...jambs);
  const blocksAt=indexFootprints(blocks);
  function can(x,z,y,r,hit,airOK){
    if(x>=19.7&&!rooms.some(b=>Math.abs(x-b.x)<=b.w/2+1e-6&&Math.abs(z-b.z)<=b.d/2+1e-6))return false;
    // Never let a jump fall through the exhibit or the stair guardrails.
    const foot=floor(x,z);
    if(foot>y+.185||foot<y-2.75&&!airOK?.(x,z,y,foot))return false;
    for(const b of blocksAt(x,z,r)){
      if(b.base>y+1.81||b.h<=foot+.15||b.stand&&b.h<=y+.001||x<b.x1-r||x>b.x2+r||z<b.z1-r||z>b.z2+r)continue;
      if(stairContact(b,x,z,r,foot)){if(hit)hit.block=b;return false}
    }
    return true;
  }
  function overhead(x,z,r,y=floor(x,z)){
    let h=inside(x,z)?7.8:x>=28?5.5:4.1;
    for(const b of blocksAt(x,z,r))if(b.h>y+.001&&b.base>=floor(x,z)+1.79&&touchesBody(b,x,z,r))h=Math.min(h,b.base);
    return h;
  }
  return {rooms,solids,inside,stair,can,floor,overhead,machine};
}

// Survey coordinates use real world height. Render meshes, footsteps, ray tests
// and both clients' map overlays are generated from this one set of surfaces.
function createExpansion(zones,hard=false){
 const shore=hard&&typeof createCoast==='function';
 const first=zones.length;
 for(const [name,tone] of [
   ['北广场','#f6c568'],['离心 · 货运廊','#ffad53'],['离心 · 实验厅','#63cbff'],
   ['离心 · 控制室','#ff806a'],['离心 · 环廊','#75efff'],['蓝室 · 前厅','#6cc3ff'],
   ['蓝室 · 测试厅','#5eb3ff'],['蓝室 · 连廊','#f3b268'],['蓝室 · 二楼','#67d9ff'],
   ['东货运站','#f5b940'],['黑室 · 侧厅','#91e078'],['黑室 · 观察室','#91e078'],
   ['黑室 · 东梯','#e3c381'],['黑室 · 正门','#a4e478'],['北阶花园','#a4e478'],
   ['中庭 · 总裁室下方','#ffbb66'],['南广场','#f6c568'],
   ['离心 · 接待厅','#70d4e9'],['离心 · 数据室','#81c9ed'],['离心 · 东梯','#ffba53'],
   ['黑室 · 展厅','#92e6a2'],['黑室 · 机房','#53dcb2'],['蓝室 · 下沉区','#7ac6fa'],['蓝室 · 观察台','#82d6fa'],
   ['蓝室 · 数据中心','#71e6ae'],['蓝室 · 机房','#ff846f'],['蓝室 · 会议室','#67d9ff'],['蓝室 · 环廊','#7ac6fa'],['蓝室 · 露台','#8fe1ef']])zones.push({name,tone});
 const rope={x:49.86,z:-37.5,end:52,bottom:-5.4,top:-1.4,duration:1.72};

 function section(x,z,y=0){
   if(coast&&(x<=-53||z>=29||x>=55&&z>=-49.5)&&(coast.region(x,z)||z>65&&coast.cable.contains(x,y,z)))return 'coast';
   if(north&&(north.inNorth(x,z)||north.inWorks(x,z)))return 'north';
   if(z<=-45&&z>=-60&&x>=-53&&x<=55)return 'road';
   if(z>=30.35&&z<=31&&x>=-1.35&&x<=8.55)return 'court';
   if(x>=-58.8&&x< -54&&z>=11&&z<=21||x<=-24&&x>=-54&&z>=-8&&z<=29||x> -24&&x<=-15&&z>=2&&z<=20.65)return 'spin';
   // The open parapet can be leaned over. Include a small margin for
   // the camera only; support is still limited to the actual balcony.
   if(y> -2.95&&x>=23.74&&x<30&&z>=-23.19&&z<=-17.86)return 'blue';
   // The loading bay roof steps up under the observation suite. Keep even
   // a giant jump below it in the bay until the upper slab is reached.
   if(x>=24&&x<=54&&z>=-45&&(z<=-23||x>=33.5&&z<=-12.58&&y>(z> -21.34?U:-2.95)))return 'blue';
   if(x>=30&&x<=49&&z>=-23&&z<=-12)return 'dock';
   if(x>=51.5&&x<=58&&z>=-8.9&&z< -5||x>58&&x<=68&&z>=-5&&z<=12)return 'fold';
   if(x>=51&&x<=68&&z>12&&z<=29&&(!shore||x<=61||z<=21))return 'south';
   if(z>=-5&&z<=12&&x<=58&&(x>=48||x>=46&&(z>=8||z>=1&&z<=7.84&&y> -2.55)))return 'fold';
   if(x>=27&&x<=51&&z>=8&&z<=29&&(y< -1.8||z>15))return 'south';
   // The lowest accessible floor of the executive suite is at 0.
   // Do not switch to it during a jump off the boxes in the court.
   // The southern passage and its descending ramp are open to the sky.
   if((y<-.2||z>=21)&&z> -45&&z<=31&&(
      z<=-41.5&&Math.abs(x)<=7||z>=-41.5&&z<=-34&&Math.abs(x)<=16||
      z>=-34&&z<=21&&Math.abs(x)<=12||z>=21&&x>=-24&&x<=27||
      x>=-14.8&&x<=-12&&z>=-27&&z<=-10||x>=12&&x<=20&&z>=-4&&z<=16))return 'court';
   return '';
 }
 function level(group,x,z,y){
   if(group==='coast')return coast.level(x,z,y);
   if(group==='north'||north&&group==='road'&&north.southSpan(x,z))return north.level(x,z,y);
   if(group==='blue')return y>=-2.96?2:1;
   if(group==='spin')return z<2&&!(x> -38.15&&z> -1.9)?2:y>=-5.28?2:1;
   if(group==='fold')return y>=-1.03?3:y>=-3.24?2:1;
   return 1;
 }
 function zone(group,x,z,y){
   if(group==='coast')return coast.zone(x,z,y);
   if(group==='north'||north&&group==='road'&&north.southSpan(x,z)&&north.level(x,z,y)===2)return north.zone(x,z,y);
   if(group==='court')return first+(z< -16?14:z>16?16:15);
   if(group==='blue'){
     if(y< -6.02)return first+22;
     if(x<30&&z> -23)return first+28;
     if(level(group,x,z,y)===2)return first+(z> -18&&x>38?24:z> -23?23:x>=38&&z> -39?27:(x<34&&z> -28||x>=40&&z< -39)?26:8);
     return first+(z< -36&&x<=38||z< -39?5:x>38?6:x<34&&z> -28?25:7);
   }
   if(group==='spin'){
     if(x> -24)return first+(z<11?19:y>=-5.28?4:17);
     if(z<2)return first+(x> -38.15&&z> -1.9?18:1);
     return first+(y>=-5.28?4:z>=20&&x<=-26.92?3:2);
   }
   if(group==='fold')return first+(x>58&&z>1.26?20:z< -3.33&&x>51.5&&x<58?21:y< -3.24?10:y< -1.03&&(x<51||z<5)?11:12);
   return first+(group==='dock'?9:group==='south'?13:0);
 }
 const floors=[],solids=[],art=[],pieces={},stairs=[];
 let group;
 function begin(id){group=id;pieces[id]={blocks:[],floors:[],roofs:[]}}
 function solid(kind,l,r,n,s,base,h,style,draw=true){
   const b={group,kind,x:(l+r)/2,z:(n+s)/2,x1:l,x2:r,z1:n,z2:s,w:r-l,d:s-n,base,h,style};
   solids.push(b);if(draw)art.push(b);
   const g=pieces[group];
   if(kind!=='deck'&&kind!=='step')g.blocks.push(b);
   if(kind==='deck'||kind==='step'||kind==='beam')g.roofs.push(b);
   return b;
 }
 function surface(l,r,n,s,h,style='stone',rise=0,axis='z',visible=true){
   const f={group,l,r,n,s,h,style,rise,axis,x:(l+r)/2,z:(n+s)/2,w:r-l,d:s-n};
   floors.push(f);pieces[group].floors.push(f);
   if(!rise)solid('deck',l,r,n,s,h-.2,h,style,visible);
   return f;
 }
 const roof=(l,r,n,s,y,style='roof')=>solid('deck',l,r,n,s,y,y+.2,style);
 const wx=(z,l,r,b,h,c='panel')=>solid('wall',l,r,z-.09,z+.09,b,h,c);
 const wz=(x,n,s,b,h,c='panel')=>solid('wall',x-.09,x+.09,n,s,b,h,c);
 // Only designated interior partitions are tempered. Exterior and
 // secure glazing still use the solid window path above.
 function partition(across,at,l,r,y,h,style){
   const length=r-l,count=Math.ceil(length/2.7),sill=style==='glass'?.16:.86;
   const add=(x,z,w,d,b,t)=>solid('wall',x-w/2,x+w/2,z-d/2,z+d/2,b,t,'windowFrame',false);
   function strip(b,t){
     const u=(l+r)/2;
     return add(across?u:at,across?at:u,across?length:.24,across?.24:length,b,t);
   }
   const lower=strip(y,y+sill+.0435);
   // The bottom channel is only ankle high on the glazed doors.
   if(sill<.2)lower.stand=lower.stepOnly=true;
   else lower.rail=true;
   strip(h-.7035,h);
   windowLights(add,across,at,Array.from({length:count+1},(_,i)=>l+length*i/count),y+sill+.0435,h-.7035,.076,.218);
   art.push({group,kind:'wall',style,breakable:true,x:across?(l+r)/2:at,z:across?at:(l+r)/2,
     w:across?length:.2,d:across?.2:length,base:y,h});
 }
 const head=(z,l,r,b,h)=>solid('beam',l,r,z-.1,z+.1,b,h,'lintel');
 const sideHead=(x,n,s,b,h)=>solid('beam',x-.1,x+.1,n,s,b,h,'lintel');
 function prop(x,z,w,d,b,height,style='crate'){
   // Draw each furnishing once. Keep separate, tightly fitted supports
   // where the top outline is stepped or has exposed corners.
   if(style==='h1seat'||style==='h3seat'||style==='lounge'){
     art.push({group,kind:'prop',style,x,z,w,d,base:b,h:b+height,x1:x-w/2,x2:x+w/2,z1:z-d/2,z2:z+d/2});
     const west=style==='h1seat',seat=west?.464:style==='h3seat'?.549:.515;
     solid('prop',x-w/2,x+w/2,z-d/2,z+d/2,b,b+seat,'seat',false).caseTop=true;
     const back=west?solid('prop',x-.391,x-.221,z-d/2,z+d/2,b+seat,b+.991,'seatBack',false):
       solid('prop',x-w/2,x+w/2,z+.24,z+.433,b+seat,b+(style==='lounge'?.787:.969),'seatBack',false);
     back.stand=back.stepOnly=true;
     return;
   }
   if(style==='labBench'){
     const counter=solid('prop',x-w/2,x+w/2,z-d/2,z+d/2,b,b+.915,style);
     counter.caseTop=true;
     for(const u of [x-1.097,x+1.097])solid('prop',u-.346,u+.346,z-.16,z-.07,b+.915,b+1.533,'display',false);
     return counter;
   }
   if(style==='h1bank'&&z< -15){
     // The open bench beside the blue cases has two laptops and two
     // chairs, not a continuous 1.47 m screen across its entire width.
     art.push({group,kind:'prop',style,x,z,w,d,base:b,h:b+height,x1:x-w/2,x2:x+w/2,z1:z-d/2,z2:z+d/2});
     solid('prop',x-w/2,x+w/2,z-d/2,z+d/2,b,b+.77,'worktop',false);
     for(const i of [1,4,6]){
       const u=x+((i+.5)/7-.5)*(w-.125),chair=u+(i%2?.106:-.117);
       if(i!==4)Object.assign(solid('prop',u-.247,u+.247,z-.214,z+.203,b+.77,b+1.109,'laptop',false),{stand:true,stepOnly:true});
       if(i!==6)Object.assign(solid('prop',chair-.286,chair+.286,z+.32,z+.443,b,b+.982,'seatBack',false),{stand:true,stepOnly:true});
     }
     return;
   }
   if(style==='h1cases'||style==='h1meet'||style==='h1cargo'){
     art.push({group,kind:'prop',style,x,z,w,d,base:b,h:b+height,x1:x-w/2,x2:x+w/2,z1:z-d/2,z2:z+d/2});
     const part=(u,v,width,depth,h)=>solid('prop',u-width/2,u+width/2,v-depth/2,v+depth/2,b,b+h,style,false);
     if(style==='h1cargo')dockCells(x,z,(u,v,n)=>part(u,v,1.303,1.35,1.096*n-.011));
     else if(style==='h1cases')stackCells(x,z,w,d,height,(u,v,width,depth,t,n)=>part(u,v,width-.015,depth-.012,t*n-.01));
     else{
       part(x,z,w-.165,1.103,.862).caseTop=true;
       for(const s of [-1,1])for(let i=-2;i<=2;i++){
         const u=x+i*.881,v=z+s*.997;
         part(u,z+s*.785,.568,.487,.511).caseTop=true;
         const back=solid('prop',u-.286,u+.286,v-.062,v+.062,b+.51,b+.982,'seatBack',false);
         back.stand=back.stepOnly=true;
       }
     }
     return;
   }
   if(style==='cases'){w=1.16;height=.8}
   return solid('prop',x-w/2,x+w/2,z-d/2,z+d/2,b,b+height,style);
 }
 function rail(x,z,u,v,h){
   prop((x+u)/2,(z+v)/2,Math.abs(u-x)+.07,Math.abs(v-z)+.07,h,1.05,'rail');
 }
 function flight(l,r,n,s,a,b,count,axis='z',style='stair',sides=true){
   const f=surface(l,r,n,s,a,style,b-a,axis),dx=axis==='x'?(r-l)/count:0,dz=axis==='z'?(s-n)/count:0;
   stairs.push(f);
   for(let i=0;i<count;i++){
     const top=a+(b-a)*(i+(b>a?1:0))/count;
     solid('step',l+i*dx,dx?l+(i+1)*dx:r,n+i*dz,dz?n+(i+1)*dz:s,top-.32,top,style);
   }
   if(sides&&axis==='z')for(const x of [l,r])for(let i=0;i<count;i++){
     const top=a+(b-a)*(i+.5)/count;
     prop(x,n+dz*(i+.5),style==='exhibit'?.24:.08,dz,Math.min(a,b),top-Math.min(a,b)+1.065,'banister');
   }
   return f;
 }
 // Continuous north approach. The broad central grade absorbs the difference
 // in height between the original buildings without a move or camera cut.
 const lo=-10.6,B=-5.4,U=B+4,C=-7.34,V=C+4,H=-4.2;
 const roofs=[
   {x:-40,z:-59.73,y:lo+5.65,side:1,group:'road'},
   {x:37.3,z:-59.73,y:B+5.65,side:1,group:'road'},
   {x:3.6,z:30.73,y:C+5.65,side:-1,group:'court'}
 ];
 function observationRoof(q){
   const {x,y,z,side}=q;
   const edge=z+side*.35,back=edge-5.6*side;
   solid('deck',x-4.92,x+4.92,Math.min(edge,back),Math.max(edge,back),y-.32,y,'observation',false);
   const front=z-side*.38,far=back+.4*side;
   solid('wall',x-4.55,x+4.55,Math.min(front,far),Math.max(front,far),y-5.8,y-.32,'observation',false);
 }
 begin('road');
 roofs.slice(0,2).forEach(observationRoof);
 surface(-53,-17,-60,-45,lo,'pave');
 const roadY=x=>-8+Math.sign(x)*Math.max(0,Math.min(10,Math.abs(x)-7))*.26;
 surface(-7,7,-60,-45,-8,'pave');
 for(const l of [-17,7]){
   surface(l,l+10,-60,-45,roadY(l),'grade',2.6,'x');
   for(let j=0;j<20;j++){
     const u=l+j*.5,y=roadY(u+.25);
     solid('deck',u,u+.5,-60,-45,y-.25,y,'grade',false);
   }
 }
 surface(17,55,-60,-45,B,'pave');
 wx(-45,-53,-50,lo,1,'facade');
 wx(-45,-50,-44.3,lo,lo+4.62,'blue');wx(-45,-39.7,-36,lo,lo+4.62,'blue');
 head(-45,-44.3,-39.7,lo+3.3,lo+4.62);wx(-45,-36,-17,lo,3,'facade');
 for(const l of [-17,7])for(let i=0;i<5;i++){
   const y=roadY(l+i*2+1);
   wx(-45,l+i*2,l+i*2+2,y-.38,Math.max(y+1.02,-6.07),'plaza');
 }
 wx(-45,17,24,B,3,'facade');wx(-45,54,55,B,3,'facade');
 if(shore){
   wz(-53,-60,-56,lo,lo+3,'fence');wz(-53,-50,-45,lo,lo+3,'fence');
 }else wz(-53,-60,-45,lo,lo+3,'fence');
 wz(55,-60,-55.5,B,B+3,'fence');wz(55,-49.5,-45,B,B+3,'fence');
 if(!hard)wz(55,-55.5,-49.5,B,B+3,'fence').sealed=true;
 // The four passages share one switchable render batch, including the
 // return bridge on the east side of the plaza.
 function barrier(l,r,b,h,gate=false){
   if(!gate||!hard)wx(-60,l,r,b,h,'fence').sealed=gate;
 }
 for(const [l,r,y] of [[-53,-51,lo],[-45,-33,lo],[-27,-17,lo],[17,46.5,B],[52.5,55,B]])barrier(l,r,y,y+2.45);
 barrier(-51,-45,lo,lo+2.45,true);barrier(-33,-27,lo,lo+2.45,true);barrier(46.5,52.5,B,B+2.45,true);
 for(let i=0;i<17;i++){
   const x=-16+i*2,y=roadY(x);
   barrier(x-1,x+1,y-.4,y+2.38,Math.abs(x)<5);
 }
 for(const [x,z,w,d,h,y,c] of [
   [-48,-48,5,2.65,2.55,lo],[-36,-57.5,6,2.7,2.7,lo],[-31,-47.3,5.4,2.6,2.6,lo],
   [-29.1,-47.44,1.4,1.25,1.3,lo+2.6],[-22,-56,7,3,2.65,lo,'truck'],
   [22,-57,5.6,2.5,2.42,B],[25,-47,2.45,2.21,2.2,B],[30,-56,2.2,1.98,1.98,B],
   [hard?42.5:44.5,-56.7,7,3,2.65,B,'truck'],[50,-47.3,4.8,2.26,2.56,B]
 ])prop(x,z,w,d,y,h,c);
 for(const x of [...(shore?[-51.55]:[-49]),-26,-19,19,33,...(hard?[43.1,53.75]:[45,52])]){
   const y=x<0?lo:B;
   // Keep a path behind the parked truck along the northern barricade.
   prop(x,shore&&x===-19?-48.38:-58.38,2.36,2.38,y,.79,'palm');
 }
 // South doorway below the suspended blue cabin leads to a cargo transfer.
 begin('spin');
 surface(-54,-30,-8,2,C,'freight');roof(-54,-30,-8,2,C+5.25);
 if(shore){
   wz(-54,-8,-3.7,C,C+5.25,'dock');wz(-54,-.3,2,C,C+5.25,'dock');
   sideHead(-54,-3.7,-.3,C+3.3,C+5.25);
 }else wz(-54,-8,2,C,C+5.25,'dock');
 wz(-30,-8,2,C,C+5.25,'dock');
 wx(-8,-54,-46,C,C+5.25,'dock');
 prop(-52.64,-5.58,2.15,3.1,C,2.8);prop(-46.82,.491,2.51,1.987,C,1.96);
 prop(-46.253,.487,1.27,1.77,C+1.96,1.31);
 wx(-8,-46,-41.55,C,C+2.04,'dock');wx(-8,-38.17,-30,C,C+2.04,'dock');
 prop(-44.365,-6.029,2.7,2.9,C,2.45);
 prop(-35.3,-5.84,3.15,2.62,C,2.12);prop(-31.87,-4.3,2,3.4,C,2.37);
 prop(-42.88,-.66,1.89,1.96,C,1.29,'mover');
 solid('prop',-43.615,-42.145,-1.317,-1.163,C,C+2.565,'moverPost',false);
 // North data office. The glazing looks back into the blue transfer lane.
 wz(-38.15,-1.9,2,C,V-.2,'blue');wx(-1.9,-38.15,-30,C,V-.2,'blue');
 roof(-38.15,-30,-1.9,2,V-.2);
 prop(-34.4,-1.26,3.86,.82,C,.86,'table');
 prop(-37.48,-1.19,.74,.74,C,.72,'pot');prop(-30.65,-1.18,.86,.78,C,2.26,'server');
 wx(2,-54,-52.21,C,V+4,'blue');wx(2,-49.03,-41.85,C,V+4,'blue');
 head(2,-52.21,-49.03,C+3.02,V+4);wx(2,-38.15,-30,V-.2,V+4,'blue');
 partition(true,2,-38.15,-32.67,C,V-.2,'glass');head(2,-32.67,-30.45,C+2.73,V-.2);
 wx(2,-30.45,-30,C,V-.2,'blue');wx(2,-30,-24,C,V+4,'blue');
 head(2,-41.85,-38.15,C+3,V+4);
 // A straight view down the west lane puts the test pod on the left,
 // the red steps ahead and the return stair behind the right-hand door.
 surface(-54,-24,2,15,C);surface(-48,-30,15,23,C);
 surface(-54,-48,15,20,C);surface(-30,-24,15,20,C);
 flight(-52.96,-48.94,20,23,C,C+1.2,7,'z','red',false);
 flight(-30,-26.92,20,23,C,C+1.2,7,'z','red',false);
 surface(-54,-26.92,23,29,C+1.2,'slate');
 // Connect the raised gallery back to the existing plaza entrance.
 flight(-26.92,-24,23,29,C+1.2,C,7,'x','red',false);
 for(const [l,r] of [[-54,-52.96],[-48.94,-48],[-26.92,-24]])
   solid('wall',l,r,20,23,C,V,'blue',false);
 for(const x of [-52.96,-48.94,-26.92])wz(x,20,23,C,V,'blue');
 for(const [l,r] of [[-54,-52.96],[-48.94,-48],[-26.92,-24]]){
   wx(20,l,r,C,V,'blue');wx(23,l,r,C,V,'blue');
 }
 for(const [l,r] of [[-48,-43],[-43,-35],[-35,-30]]){
   if(l===-43)partition(true,23,l,r,C,V,'window');else wx(23,l,r,C,V,'blue');
 }
 prop(-39,23.96,7.88,1.4,C+1.2,.71,'controlBench');
 for(const x of [-42.29,-38.36,-35.65])prop(x,27.66,.58,.62,C+1.2,.88,'h3chair');
 for(const x of [-42,-39,-36])prop(x,28.49,2.56,.654,C+1.2,.826,'keypad');
 wz(-54,2,11,C,V+4,'blue');wz(-54,15,29,C,V+4,'blue');
 sideHead(-54,11,15,C+3.01,V);sideHead(-54,11,15,V+3.02,V+4);
 // Two openings on this wall are not vertically aligned. One leads into
 // the tall lobby and the other faces the axial upper bridge.
 // Keep both jambs flush with the width of the lower red stairs.
 const spinGate={n:23.09,s:28.91};
 wz(-24,2,16.05,C,V,'blue');wz(-24,19.24,spinGate.n,C,V,'blue');
 sideHead(-24,16.05,19.24,C+2.99,V);
 wz(-24,2,12.31,V,V+4,'blue');wz(-24,15.72,16.06,V,V+4,'blue');
 wz(-24,16.06,20.53,V,V+4,'glass');wz(-24,20.53,spinGate.n,V,V+4,'blue');
 sideHead(-24,12.31,15.72,V+3.11,V+4);
 wz(-24,spinGate.s,29,C,V+4,'blue');
 sideHead(-24,spinGate.n,spinGate.s,C+3.22,V+4);
 if(shore){
   wx(29,-54,-48,C,V+4,'panel');wx(29,-44,-24,C,V+4,'panel');
   head(29,-48,-44,C+3.84,V+4);
 }else wx(29,-54,-24,C,V+4,'panel');
 roof(-54,-24,2,29,V+4);
 surface(-54,-48,2,29,V);surface(-48,-24,2,5,V);
 surface(-30,-24,5,29,V);surface(-48,-30,23,29,V);
 // Keep the whole west aisle open on both floors. Both flights sit
 // beyond the wall, with level portals to the same coordinates on 1F/2F.
 surface(-58.8,-54,11,15,C);surface(-58.8,-54,11,15,V);
 roof(-58.8,-54,11,21,V+4);
 wz(-58.8,11,21,C,V+4,'blue');wx(11,-58.8,-54,C,V+4,'blue');
 wx(15,-58.8,-56.4,C,C+2.95,'balcony');wx(15,-56.4,-54,V,V+3,'balcony');
 flight(-56.4,-54,15,19,C,C+2,12);
 flight(-58.8,-56.4,15,19,V,C+2,12);
 surface(-58.8,-54,19,21,C+2,'stone');wx(21,-58.8,-54,C,V+4,'balcony');
 wz(-48,23,29,V,V+4,'window');
 prop(-53.26,5.656,.962,2.92,C,1.12,'reception');
 for(const z of [3.13,10.43])prop(-53.33,z,.82,.82,C,.75,'pot');
 prop(-53.27,5.2,.89,1.52,V,2.24,'vending');
 prop(-48.931,3.408,1.41,1.52,V,1.525);prop(-25.19,6.94,1.34,3.1,C,1.24,'desk');
 prop(-25.14,20.21,1.48,2.89,V,2.12);
 prop(-34.25,2.65,1.96,.9,C,1.47);prop(-44.9,3.29,2.32,1.32,V,1.44);
 // Circular double-height chamber, two entry axes and the bridge across the hub.
 // Segmented floor chords preserve the void when looking down from the ring.
 const cx=-39,cz=14;
 for(let i=0;i<72;i++){
   const n=5+i*.25,t=n+.125-cz,cut=Math.abs(t)<2.25?0:Math.sqrt(Math.max(0,5.74**2-t*t));
   if(!cut)surface(-48,-30,n,n+.25,V,'ring',0,'z',false);
   else for(const [l,r] of [[-48,cx-cut],[cx+cut,-30]])surface(l,r,n,n+.25,V,'ring',0,'z',false);
 }
 // Same 64 chords and trimmed portal ends as the rendered inner and
 // outer rings. This also lets the slide solver work in the tangent plane.
 for(let i=0;i<64;i++){
   const a=(i+.5)*Math.PI/32,sector=Math.min(Math.abs(Math.sin(a)),Math.abs(Math.cos(a)));
   function segment(yaw,r,w,d,b,h,kind){
     const x=cx+Math.sin(yaw)*r,z=cz+Math.cos(yaw)*r;
     orientBox(solid(kind,x-w/2,x+w/2,z-d/2,z+d/2,b,h,'arc',false),yaw);
   }
   if(sector>.21){
     const trim=sector<.25?.04:0,mid=a+Math.sign(Math.sin(4*a))*trim*.5;
     segment(mid,8.87,8.9*(.0994-trim),.29,C,V+4,'wall');
   }
   if(Math.abs(Math.cos(a)*5.84)>2.22)segment(a,5.84,5.84*.0994,.06,V,V+1.06,'prop');
 }
 for(const s of [-1,1])for(const j of [-1,1]){
   solid('wall',cx+s*8.56-.39,cx+s*8.56+.39,cz+j*2.077-.084,cz+j*2.077+.084,C,V+4,'arc',false);
   solid('wall',cx+j*2.077-.084,cx+j*2.077+.084,cz+s*8.762-.23,cz+s*8.762+.23,C,V+4,'arc',false);
 }
 for(const z of [11.75,16.25])rail(-44.39,z,-33.61,z,V);
 for(const [bottom,rise,r] of [[C,.48,1.36],[V,.28,.91]]){
   const foot=solid('prop',cx-r,cx+r,cz-r,cz+r,bottom,bottom+rise,'hub',false);
   foot.rounding=r;foot.stand=true;
 }
 prop(cx,cz,1.94,1.94,C,V-C,'hub').rounding=0.97;
 prop(cx,cz,1.45,1.39,V,3.68,'hub').rounding=0.677;
 for(const f of [-1,1]){
   prop(cx+f*.89,cz,.401,.656,V,1.132,'hub');
   prop(cx+f*1.987,cz,2.42,.993,C,1.83,'rotor');
   prop(cx+f*3.566,cz,2.49,1.524,C,2.01,'rotor').rounding=0.721;
 }
 for(const x of [-48,-30]){
   wz(x,6.26,11.99,C,V+4,'blue');wz(x,16,23,C,V+4,'blue');
   const f=x===-48?-1:1;
   for(let i=0;i<8;i++){
     const a=(i+.5)*Math.PI/16,u=x+f*1.26*(Math.sin(a)-1),t=6.26-1.26*Math.cos(a);
     solid('wall',u-.144,u+.144,t-.144,t+.144,C,V+4,'curve',false);
   }
 }
 wx(5,-46.74,-41,C,V+4,'blue');wx(5,-37,-31.26,C,V+4,'blue');
 wx(23,-48,-41,V,V+4,'blue');wx(23,-37,-30,V,V+4,'blue');
 prop(-53.184,8.61,1.303,2.147,C,1.754);
 prop(-53.16,8.716,1.19,1.48,C+1.754,.964);
 prop(-52.197,9.124,.686,1.17,C,1.002);
 prop(-48.805,17.976,1.186,1.149,C,.822,'cases');
 prop(-29.17,18.14,1.29,1.36,C,1.35);
 prop(-52.92,26.934,1.23,2.856,C+1.2,2.34,'server');
 for(const x of [-50.109,-30.872]){
   solid('prop',x-1.91,x+1.91,28.498,28.888,C+1.2,C+3.766,'terminal',false);
   for(const dx of [-2.062,2.062])solid('prop',x+dx-.214,x+dx+.214,28.025,28.888,C+1.2,C+3.766,'terminal',false);
 }
 prop(-51.651,27.962,1.094,.86,C+1.2,1.14,'cases');
 prop(-27.15,10.61,1.82,1.45,V,1.54);
 prop(-41.83,27.72,1.93,1.87,V,1.42);
 prop(-31.06,21.11,1.24,1.03,C,.9,'cases');
 prop(-44.11,3.082,3.12,1.44,C,1.18,'bench');
 prop(-33.64,28.5,.78,.71,C+1.2,2.31,'server');
 prop(-43.56,28.5,.78,.71,C+1.2,2.31,'server');
 prop(-25.24,4.18,.81,.81,V,.77,'pot');
 prop(-45.34,3.02,1.18,1.68,V,2.51);
 prop(-46.8,3.02,1.29,1.65,V,1.28);
 // East double-return stair. Leave the atrium open above the reception.
 // A partition at the first landing separates the undercroft, so a low
 // position can't get snapped onto the half-level on a turn.
 surface(-24,-15,10.94,20.65,C,'stone');
 surface(-21.03,-17.97,6.45,10.94,C,'slate');
 surface(-24,-15,2,6.45,C+2,'stone');
 flight(-24,-21.03,6.45,10.94,C+2,C,12,'z','foyer');
 flight(-17.97,-15,6.45,10.94,C+2,V,12,'z','foyer');
 surface(-24,-15,10.94,15.98,V,'stone');
 roof(-24,-15,2,20.65,V+4);
 wx(2,-24,-15,C,V+4,'blue');wz(-15,2,20.65,C,V+4,'blue');
 wx(20.65,-24,-15,C,V+4,'blue');
 // Treat both concrete caps as part of the guard. The side cap sits
 // above the lowest treads, and the return is too narrow to land on.
 wx(6.45,-21.03,-17.97,C,C+1.98,'slate').rail=true;
 // Keep the east face flush with the tread boundary, so a shoe at
 // the inside edge follows the slope instead of catching the wall cap.
 wz(-18.06,6.45,10.94,C,V-.2,'slate').rail=true;
 wx(10.94,-17.97,-15,C,V-.2,'slate');
 wx(10.94,-24,-17.97,V,V+4,'blue');
 rail(-23.94,15.97,-15.1,15.97,V);rail(-21.01,6.45,-17.99,6.45,C+2);
 prop(-15.99,15.03,1.54,5.17,C,1.08,'eastDesk');
 prop(-15.59,18.69,.85,1.38,C,2.23,'sunKiosk');
 prop(-16.02,19.96,.74,.74,C,.69,'pot');
 prop(-15.65,2.77,.76,.76,C+2,.75,'pot');
 prop(-23.27,3.06,.72,.72,C+2,.75,'pot');
 prop(-23.12,11.64,.72,.72,V,.75,'pot');
 prop(-16.31,15.12,1.54,.86,V,.89);
 prop(-19.82,20.08,3.45,.79,C,.91,'h3seat');
 prop(-24.65,8.41,.93,2.1,V,1.84,'h3locker');
 prop(-24.68,21.625,.92,1.28,V,2.11,'sunKiosk');
 prop(-53.269,9.046,1.18,1.41,V,.842,'cases');
 prop(-53.4,10.351,.76,.742,V,.74,'pot');
 prop(-48.65,10.87,.73,.82,C,1.98,'redDrum');
 prop(-48.942,9.743,1.506,1.748,V,1.771);
 prop(-48.78,8.366,1.26,.928,V,.986);
 prop(-53.4,17.94,.88,1.72,V,2.21,'vending');
 prop(-52.85,22.9,1.98,1.667,V,1.35);
 prop(-50.991,23.177,1.535,1.08,V,.939);
 prop(-48.658,18.229,.72,.72,V,.74,'pot');
 prop(-29.281,18.286,.79,.774,V,.723,'pot');
 prop(-24.87,20.08,1.24,1.03,C,.84,'cases');


 begin('blue');
 // H1. Heights are shared by the floor solver, line tests, minimap and
 // meshes. The sunken test bed and south control suite are not portals.
 const P=B-2.52,F=U+1.87,top=F+3.76;
 wx(-45,24,35.3,B,U+4,'facade');wx(-45,39.3,54,B,U+4,'facade');
 head(-45,35.3,39.3,B+3.19,U+4);
 wz(24,-45,-23,B,U+4,'green');wz(54,-45,-39,B,U+4,'green');
 wz(54,-39,-23,B,top,'blue');
 wx(-23,24,34.56,B,U,'green');wx(-23,37.42,54,B,U,'green');
 head(-23,34.56,37.42,B+2.8,U);
 wx(-23,24,24.51,U,U+4,'green');wx(-23,26.38,33.5,U,U+4,'lounge');
 head(-23,24.51,26.38,U+2.79,U+4);
 // Daylit service balcony behind the west meeting room.
 surface(24,29.79,-23,-18.12,U,'stone');
 wz(29.79,-23,-18.12,U,U+6.87,'facade');
 wx(-18.12,24,29.79,U,U+1.05,'balcony');wz(24,-23,-18.12,U,U+1.05,'balcony');
 art.push({group,kind:'prop',style:'h1spool',x:28.778,z:-21.167,w:1.448,d:2.771,base:U,h:U+1.582});
 for(const side of [-1,1]){
   const z=-21.167+side*.684;
   solid('prop',28.054,29.502,z-.6525,z+.6525,U,U+1.54,'h1spool',false);
 }
 // Dark, double-height arrivals with the return stair to the west. The
 // open void on the upper floor exposes the desk below the balustrade.
 surface(24,30,-45,-42,B,'lobby');surface(30,38,-45,-36,B,'lobby');
 surface(24,38,-45,-42,U);surface(34.35,38,-42,-36,U);
 rail(30,-42,34.35,-42,U);rail(34.35,-42,34.35,-36,U);
 wx(-36,30,34.35,U,U+4,'window');
 surface(38,54,-45,-39,B,'slate');surface(38,54,-45,-39,U,'stone');
 surface(24,38,-36,-23,B);
 surface(24,33.5,-36,-23,U);surface(33.5,38,-36,-24.8,U);
 roof(24,38,-45,-23,U+4);roof(38,54,-45,-39,U+4);roof(38,54,-39,-23,top);
 wx(-39,38,54,B,top,'blue');wz(30,-42,-36,B,U+4,'window');
 wx(-36,24,30,B,U+4,'lounge');wx(-36,30,34.35,B,U,'lounge');
 wx(-36,37.51,38,B,U+4,'green');
 for(const y of [B,U]){
   head(-36,34.35,37.51,y+2.8,y+4);
   // The glazed briefings and receiving rooms have separate doors.
   wz(39.96,-45,-43.48,y,y+4,'lounge');wz(39.96,-40.58,-39,y,y+4,'lounge');
   sideHead(39.96,-43.48,-40.58,y+2.81,y+4);
   if(y===U)partition(false,34,-36,-31.5,y,y+4,'window');else wz(34,-36,-31.5,y,y+4,'green');
   wz(34,-29,y===B?-23:-28,y,y+4,y===U?'lounge':'window');
   sideHead(34,-31.5,-29,y+2.82,y+4);
   if(y===B)partition(true,-28,24,28.8,y,y+4,'window');else wx(-28,24,28.8,y,y+4,'green');
   partition(true,-28,31.2,34,y,y+4,'glass');
   head(-28,28.8,31.2,y+2.79,y+4);
   for(const [n,s] of [[-39,-35.4],[-32.4,-27.4],[-24.7,-23]])wz(38,n,s,y,y+4,'green');
   for(const [n,s] of [[-35.4,-32.4],[-27.4,-24.7]])sideHead(38,n,s,y+2.8,y+4);
 }
 wz(38,-39,-23,U+4,top,'blue');
 wx(-42,24,27,B,B+2.95,'lounge');wx(-42,27,30,U,U+3,'blue');
 flight(27,30,-42,-38,B,B+2,12);flight(24,27,-42,-38,U,B+2,12);
 surface(24,30,-38,-36,B+2,'rest');
 prop(32.62,-39.15,1.16,4.55,B,1.12,'h1reception');
 prop(30.65,-36.7,.8,.8,B,.75,'pot');prop(33.97,-41.41,.73,.73,B,.74,'pot');
 prop(39.341,-39.93,.92,1.27,B,2.25,'h1dispenser');
 prop(38.304,-39.592,.77,.77,B,.68,'pot');
 prop(24.88,-44.31,.8,.8,B,.76,'pot');prop(39.27,-39.87,.76,.76,U,.74,'pot');
 prop(44.86,-43.94,5.52,1.34,B,1.25,'reception');
 prop(51.29,-43.76,3.45,1.76,B,1.67,'h1cases');
 prop(50.29,-40.17,1.8,1.58,B,2);prop(42.24,-39.85,1.25,1.02,B,.86);
 prop(46.27,-41.97,5.32,2.24,U,1.06,'h1meet');
 prop(40.69,-44.23,.74,.74,U,.74,'pot');prop(53.15,-39.86,.74,.74,U,.74,'pot');
 // West clean store, red machine room and the upstairs project office.
 prop(24.99,-32.26,1.39,5.85,B,2.52,'h1shelving');
 prop(29.31,-34.72,3.48,1.47,B,1.48,'h1cases');
 prop(32.9,-28.95,1.31,1.15,B,1.96);
 for(const x of [25.4,26.59,27.78,29.01,30.2,31.39,32.58])prop(x,-23.78,1.16,1.12,B,2.55,'h1rack');
 prop(26.26,-26.12,2.38,1.07,B,1.08,'h1server');
 prop(31.52,-26.12,2.41,1.07,B,1.08,'h1server');
 prop(37.44,-29.66,.78,1.48,B,2.24,'vending');
 prop(27.27,-35.23,4.43,1.05,U,1.29,'desk');
 prop(32.99,-34.84,.78,.78,U,.72,'pot');
 prop(27.12,-31.56,3.18,1.18,U,.92,'desk');
 prop(28.86,-25.66,4.96,2.14,U,1.06,'h1meet');
 prop(32.89,-23.79,.83,.83,U,.75,'pot');
 prop(37.46,-30.11,.76,1.37,U,2.22,'vending');
 prop(34.59,-33.357,.84,2.43,U,1.05,'h1seat');
 prop(37.37,-36.88,.87,1.1,U,1.59,'h1cases');

 // Four continuous aisles surround a recessed bay. Its two runs approach
 // from opposite ends, leaving clear passage between the four plinth legs.
 surface(38,54,-39,-35.35,B,'acoustic');surface(38,54,-26.65,-23,B,'acoustic');
 for(const [l,r] of [[38,41.38],[50.62,54]])surface(l,r,-35.35,-26.65,B,'acoustic');
 surface(41.38,50.62,-33.59,-28.41,P,'pit');
 surface(41.38,46.42,-35.35,-33.59,P,'pit');
 surface(45.58,50.62,-28.41,-26.65,P,'pit');
 flight(46.42,50.62,-35.35,-33.59,P,B,14,'x','pit');
 flight(41.38,45.58,-28.41,-26.65,B,P,14,'x','pit');
 for(const [x,n,s] of [[41.38,-35.35,-28.41],[50.62,-33.59,-26.65]]){
   solid('wall',x-.035,x+.035,n,s,P,B,'h1well',false).stand=true;
   rail(x,n,x,s,B);
 }
 for(const z of [-35.35,-26.65]){
   solid('wall',41.38,50.62,z-.035,z+.035,P,B,'h1well',false).stand=true;
   rail(41.38,z,50.62,z,B);
 }
 // Keep the backing and the rail at the local tread height. From the
 // bottom of the well, the empty air above the slope stays clear.
 for(const f of stairs)if(f.style==='pit'){
   const z=f.rise>0?f.s:f.n;
   for(let j=0;j<14;j++){
     const h=f.h+f.rise*(j+(f.rise>0?1:0))/14;
     solid('prop',f.l+f.w*j/14,f.l+f.w*(j+1)/14,z-.042,z+.042,P,h+.976,'h1side',false);
   }
 }
 for(const x of [44.28,47.72])for(const z of [-32.64,-29.36])prop(x,z,.5,.5,P,2.53,'h1post');
 solid('beam',43.91,48.09,-33.02,-28.98,B-.241,B+.194,'h1base',false);
 solid('prop',44.81,47.19,-32.19,-29.81,B+.194,U+2.69,'h1dishes',false);
 solid('prop',43.03,48.97,-31.98,-30.02,B+2.61,U+3.82,'h1array',false);
 // Both lips meet the yellow cable. Keep the gap and the grab posts
 // aligned with the walkable surfaces on the two sides of the shaft.
 surface(50.42,51,-38.33,-36.67,U,'grate');
 surface(48.8,49.3,-38.33,-36.67,U,'grate');
 rail(51,-39,51,-38.38,U);rail(51,-36.62,51,-35.11,U);
 surface(38,48.8,-39,-35.11,U,'grate');surface(51,54,-39,-35.11,U,'grate');
 surface(38,41,-35.11,-26.55,U,'grate');surface(51,54,-35.11,-26.55,U,'grate');
 surface(38,54,-26.55,-24.8,U,'grate');
 rail(41,-35.11,48.8,-35.11,U);rail(48.8,-39,48.8,-38.38,U);rail(48.8,-36.62,48.8,-35.11,U);
 for(const x of [41,51])rail(x,-35.11,x,-26.55,U);
 rail(41,-26.55,51,-26.55,U);
 prop(53.28,-30.84,1.05,3.92,U,1.22,'h1cases');
 prop(43.265,-35.68,3.96,.93,U,1.33,'h1bench');
 prop(39.061,-38.16,1.51,1.338,U,2.508,'h1cases');
 prop(52.85,-23.99,1.57,1.35,B,2.22);
 prop(52.38,-26.27,2.05,2.48,B,2.38);
 prop(53,-34.03,1.29,1.76,B,1.35,'h1cases');
 prop(39.14,-30.03,1.53,2.97,B,1.26,'h1cases');
 prop(45.88,-23.88,3.19,1.21,B,1.06,'h1cases');
 // Three short flights reach the elevated observation suite. The third
 // enters from the office corridor, above the separate truck route.
 const suites=[[33.5,38],[41.05,43.18],[48.82,50.95]];
 for(const [l,r] of suites){
   flight(l,r,-24.8,-21.5,U,F,11,'z','h1red',false);
   for(const x of [l,r])for(let i=0;i<11;i++){
     const h=U+(F-U)*(i+1)/11;
     const guard=l>38&&i>=6?F+2.167:h+.989;
     prop(x,i===0?-24.536:-24.65+i*.3,.09,i===0?.074:.302,U,guard-U,'banister');
   }
 }
 // Recess the meeting-room return to the line of the guard. Previously
 // the wall continued half a metre into the first stair lane.
 wz(33.5,-28,-23,U,U+4,'lounge');
 for(const [l,r] of [[38,41.05],[43.18,48.82],[50.95,54]]){
   surface(l,r,-24.8,-23,U,'grate');
   wx(-23,l,r,U,F,'azure');wx(-23,l,r,F,top,l===43.18?'window':'blue');
   surface(l,r,-23,-21.5,F,'slate');
 }
 surface(33.5,54,-21.5,-12.58,F,'slate');
 for(const x of [33.5,54]){
   wz(x,-23,-21.5,U+.556,top,'green');
   wz(x,-21.5,-12.58,F,top,'green');
 }
 wx(-12.58,33.5,54,F,top,'green');roof(33.5,54,-23,-12.58,top);
 wx(-23,33.5,38,U+4,top,'blue');
 wz(38,-23,-21.5,U+.556,top,'green');wz(38,-21.5,-20.82,F,top,'green');wz(38,-18.67,-16.72,F,top,'green');
 wz(38,-14.05,-12.58,F,top,'green');
 sideHead(38,-20.82,-18.67,F+2.79,top);sideHead(38,-16.72,-14.05,F+2.79,top);
 wx(-18,38,50.42,F,top,'lounge');wx(-18,52.78,54,F,top,'green');
 head(-18,50.42,52.78,F+2.76,top);
 prop(46,-22.16,4.9,1.06,F,1.2,'h1panel');
 prop(46,-18.66,5.56,.82,F,1.46,'h1cases');
 prop(34.16,-13.32,.76,.76,F,.7,'pot');
 prop(34.2,-17.61,.91,1.35,F,1.44,'h1cases');
 for(const z of [-17.365,-13.215])prop(45.18,z,10.13,.968,F,1.47,'h1bank');
 prop(45.38,-15.29,6.19,.786,F,1.22,'h1console');
 prop(53.31,-13.29,.75,.75,F,.74,'pot');
 // Loading station and inclined link into the rear of the thermal chamber.
 begin('dock');
 surface(30,49,-23,-19,B,'freight');surface(30,39.42,-19,-16,B,'freight');
 surface(43.34,49,-19,-16,B,'freight');
 flight(39.42,43.34,-19,-16,B,H,10,'z','ramp',false);
 for(const x of [39.42,43.34])for(let j=0;j<20;j++)
   prop(x,-18.925+j*.15,.116,.15,B,.06*(j+1)+.218,'banister');
 surface(30,49,-16,-12,H,'gold');
 wx(-16,30,39.42,B,H+3.24,'gold');wx(-16,43.34,49,B,H+3.24,'gold');
 // Two shallow wall cabinets protrude into the loading bay.
 for(const side of [-1,1]){
   const x=31.287+side*.504;
   solid('prop',x-.49,x+.49,-16.46,-16.09,B,B+1.689,'cabinet',false);
 }
 solid('prop',47.03,48.752,-16.479,-16.09,B,B+3.211,'cabinet',false);
 wz(30,-23,-12,B,H+4.25,'dock');wz(49,-23,-12,B,H+4.25,'dock');
 roof(30,49,-23,-21.34,U-.25);roof(30,49,-21.34,-12,H+4.25);
 wx(-21.34,30,49,U-.25,H+4.25,'dock');
 wx(-12,30,40.24,H,H+4.25,'panel');wx(-12,42.44,49,H,H+4.25,'panel');
 head(-12,40.24,42.44,H+2.58,H+4.25);
 prop(33.36,-20.98,3.61,2.64,B,3.16);prop(36.42,-17.35,1.83,1.99,B,1.83,'h1tug');
 prop(44.86,-21.43,3.61,2.18,B,2.43);prop(46.62,-18.07,2.64,2.76,B,2.2,'h1cargo');
 prop(37.72,-13.4,2.71,2.4,H,3.9,'shaft');prop(46.96,-13.94,2.87,1.89,H,2.17);
 // The new stair returns to the *east* end of the existing gallery. Its
 // lower passage runs under the landing and opens onto the satellite bay.
 begin('fold');
 surface(48,58,-5,2,H);surface(48,51,2,9,H);surface(48,58,9,12,H);
 surface(46,58,9,12,0,'slate');surface(46,51,1,7.84,-2.1,'slate');
 surface(51,58,2,5,-2.1);
 // Each side has two six-step runs split by a level rest. This keeps
 // the arrival heights and the working clearances of the connecting rooms.
 for(const [l,r,a,b] of [[51,54.5,-2.1,H],[54.5,58,-2.1,0]]){
   const y=(a+b)*.5;
   // At the survey stride of .30 m each rise stays below the .185 m limit.
   flight(l,r,5,6.8,a,y,6,'z','stair',false);
   surface(l,r,6.8,7.2,y,'rest');
   flight(l,r,7.2,9,y,b,6,'z','stair',false);
 }
 // Follow the two actual flights, including their level rest. In
 // particular, the rail at 51 no longer extends to the third floor.
 for(const x of [51,54.5,58])for(let i=0;i<13;i++){
   const dz=i===6?.4:.3,z=i===6?7:5+(i+.5)*dz+(i>6?.1:0);
   const rise=Math.min(1,(i+.5-(i>6?1:i===6?.5:0))/12);
   const top=-2.1+(x===51?-2.1:2.1)*rise;
   prop(x,z,.092,dz,H,top-H+1.055,'banister');
 }
 wx(-5,48,51.5,H,4,'green');wx(-5,51.5,58,H+3.48,4,'green');
 wz(58,-5,-3.33,H,4,'green');wz(58,1.26,12,H-.8,4,'green');sideHead(58,-3.33,1.26,H+3.21,4);
 wx(12,46,58,H,4,'green');roof(48,58,-5,12,4);
 roof(46,48,9,12,4);
 wz(48,-5,-3.12,H,4,'green');wz(48,-.96,9,H,-2.12,'green');
 sideHead(48,-3.12,-.96,H+2.82,4);
 wz(48,-.96,1,-2.12,4,'green');wz(48,7.84,9,-2.12,4,'green');
 wx(1,46,51,-2.1,4,'green');wx(7.84,46,51,-2.1,4,'green');
 // Close the one-metre return beside the mezzanine. The ground floor
 // passage continues unobstructed underneath the observation deck.
 wz(51,1,2.09,-2.1,4,'green');sideHead(51,2.09,4.856,.568,4);
 wz(51,4.856,5,-2.1,4,'green');roof(46,51,1,7.84,1.12,'slate');
 wz(46,1,7.84,-2.1,1.12,'window');wz(46,9,9.12,0,4,'green');
 wx(9,46,48,0,4,'green');wz(48,9,12,H,0,'green');
 wx(2,51,58,H,4,'balcony');wz(51,1,9,H,-2.1,'green');
 wz(51,5,9,-2.1,4,'balcony');wx(9,51,54.5,0,4,'balcony');
 wx(9,54.5,58,H,-1,'balcony');
 // Shared observation wall, lower clean room and the green transfer passage.
 wz(51.5,-8.9,-3.33,H,H+3.48,'green');wx(-8.9,51.5,58,H,H+3.48,'green');
 wz(58,-8.9,-5,H,H+3.48,'green');
 wx(-3.33,51.5,54.96,H,H+3.48,'window');head(-3.33,54.96,57.13,H+2.62,H+3.48);
 wx(-3.33,57.13,58,H,H+3.48,'green');
 surface(51.5,58,-8.9,-5,H);roof(51.5,58,-8.9,-3.33,H+3.48);roof(48,58,-5,1,H+3.5);
 wz(51.5,-.35,2,H,4,'green');wz(51.5,-3.33,-2.92,H,H+3.48,'green');
 prop(46.562,4.166,.811,5.612,-2.1,.86,'windowShelf');
 prop(48.749,5.23,1.097,1.229,-2.1,.943,'cart');
 prop(50.481,6.184,.74,2.314,-2.1,1.379,'observationDesk');
 prop(47.522,7.28,.728,.716,-2.1,.74,'pot');
 prop(53.5,-8.25,3.54,.92,H,.91,'labBench');prop(57.36,-7.13,.83,2.54,H,2.34,'bank');
 prop(52.6,-2.67,1.85,.97,H,1.17,'cleanCase');
 prop(49.34,-4.37,1.43,.96,H,2.03,'bank');
 prop(50.82,-4.5,1.23,.72,H,2.17,'vending');
 prop(57.22,1.27,.89,.88,H,.76,'pot');
 prop(51.69,2.59,.79,.7,-2.1,.74,'pot');
 prop(54.38,2.49,3.51,.71,-2.1,.89,'labBench');
 prop(57.38,2.68,.77,.8,-2.1,.76,'pot');
 prop(50.02,1.56,1.61,.77,-2.1,2.18,'bank');
 prop(48.092,1.48,.735,.718,-2.1,.72,'pot');
 prop(50.86,11.32,1.26,.93,0,1.55,'cleanCase');
 prop(48.63,8.1,.72,.79,H,1.58,'cart');
 prop(50.458,6.45,.842,1.61,H,1.71,'compactDesk');
 // The exhibition lobby sits five steps below the lab, level with the
 // south plaza outside its glass doors. Both exits are open in a match.
 surface(58,68,-5,1.26,H);roof(58,68,-5,1.26,H+3.5);
 wx(-5,58,68,H,4,'green');wz(68,-5,12,H-.8,4,'green');
 wx(1.26,58,60.42,H-.8,4,'green');wx(1.26,64.18,68,H-.8,4,'green');
 head(1.26,60.42,64.18,H+2.94,4);
 flight(60.42,64.18,1.26,3.35,H,H-.8,5,'z','exhibit');
 for(const x of [60.42,64.18])wz(x,1.26,3.35,H-.8,H+.49,'balcony');
 surface(58,60.42,1.26,3.35,H-.8);surface(64.18,68,1.26,3.35,H-.8);
 surface(58,68,3.35,12,H-.8);roof(58,68,1.26,12,3.32);
 wx(12,58,61.41,H-.8,3.32,'glass');wx(12,64.87,68,H-.8,3.32,'glass');
 head(12,61.41,64.87,H+2.62,3.32);
 prop(66.96,-3.43,1.46,1.48,H,2.13);prop(67.41,-.96,.84,1.54,H,2.18,'sunKiosk');
 prop(65.16,-4.44,1.13,.79,H,.77,'pot');prop(59.38,-4.41,1.93,.8,H,1.13,'cart');
 prop(59.9,7.63,2.36,2.28,H-.8,3.63,'engine');
 prop(66.24,6.79,2.079,2.78,H-.8,1.28,'museumDesk');
 prop(58.64,3.34,.84,.84,H-.8,.76,'pot');prop(67.46,10.72,.76,.76,H-.8,.76,'pot');
 prop(66.21,10.18,1.69,.93,H-.8,.77,'lounge');
 prop(59.12,10.69,1.24,.75,H-.8,.91,'cart');
 // Wide roll-up shutter below the occupied gallery.
 begin('south');
 surface(33,43,8,15,H,'freight');roof(33,43,8,15,-.24);
 wz(33,8,15,H,-.24,'green');wz(43,8,15,H,-.24,'green');
 for(const [l,r] of [[33,34],[42,43]])wx(8,l,r,H,-.24,'green');
 for(const x of [34.045,41.955])solid('wall',x-.205,x+.205,8.059,8.447,H,-.56,'jamb',false);
 head(8,34,42,H+2.26,-.24);
 head(15,33,43,H+2.64,-.24);
 flight(27,51,15,19,H,H-.8,12,'z','ramp',false);surface(27,51,19,29,H-.8,'pave');
 wx(15,27,33,H-1,6,'facade');wx(15,43,51,H-1,6,'facade');
 wz(27,15,21,H-1,2,'facade');wz(27,27.8,29,H-1,2,'facade');wz(51,12,19,H-1,4,'facade');
 // Recess the quay around H4. Its eastern ramp descends before the
 // sloping railway crosses overhead, preserving clearance on both decks.
 if(shore){
   surface(51,61,12,29,H-.8,'pave');surface(61,68,12,21,H-.8,'pave');
   wz(68,12,21,H-1,4,'facade');wx(21,61,68,H-1,4,'facade');
   wz(61,21,22,H-1,4,'facade');wz(61,27,29,H-1,4,'facade');
   wx(29,51,61,H-1,H+1.89,'fence');
 }else{
   surface(51,68,12,29,H-.8,'pave');wz(68,12,29,H-1,4,'facade');
   wx(29,51,68,H-1,H+1.89,'fence');
 }
 solid('wall',51,58,11.94,12.86,H-.8,4,'facade',false);
 for(const x of [61.333,64.917])for(const z of [14.55,17.23])
   solid('prop',x-.117,x+.117,z-.117,z+.117,H-.8,H-.145,'bollard',false);
 for(const [l,r] of [[58,61.41],[64.87,68]])wx(12,l,r,H-.8,3.32,'glass');
 head(12,61.41,64.87,H+2.62,3.32);
 prop(56.2,17.88,4.09,2.04,H-.8,.77,'palm');prop(66.25,shore?19.32:20.1,2.59,2.71,H-.8,.79,'palm');
 prop(53.76,27.15,2.49,2.61,H-.8,.79,'palm');
 prop(shore?57.18:59.56,26.96,shore?3.16:4.69,2.68,H-.8,1.96);
 if(shore){
   wx(29,46,51,H-1,H+1.89,'fence');
   // Load-bearing roof and suspended awning over the south loading lane.
   // Keep the full width below it open to the courtyard and cargo ramp.
   solid('deck',27.1,49.2,8.21,15.86,5.81,6.37,'h4Return',false);
   solid('deck',26.97,48.6,15.8,23.86,3.57,4.13,'h4Awning',false);
 }else wx(29,27,51,H-1,H+1.89,'fence');
 prop(31,21,5.2,2.55,H-.8,2.54);
 prop(30.12,21.1,2.31,2.24,H-.8+2.54,1.98).rampFloor=C;
 prop(48.05,22.75,3.3,2.82,H-.8,2.66);
 prop(shore?45.22:40.1,shore?26.65:25.67,7,2.8,H-.8,2.72,'truck');prop(29.26,26.36,2,2,H-.8,.8,'palm');
 prop(34.05,12.95,1.63,2.28,H,2.27,'bulk');prop(42.16,10.81,1.37,2.18,H,2.43,'bulk');
 prop(33.78,10.23,1.12,2.33,H,1.34,'cart');prop(42.03,13.385,1.49,1.702,H,1.17,'tow');


 // The north and south forecourts share a continuous ground plane under
 // the executive bridge. Upstairs and downstairs have independent footprints.
 begin('court');
 observationRoof(roofs[2]);
 for(const [l,r] of [[-7,-2],[-2,2],[2,7]])
   flight(l,r,-45,-41.5,-8,-6.6,10,'z',l===-2?'ramp':'stair',false);
 surface(-16,16,-41.5,-34,-6.6,'pave');
 for(const [l,r] of [[-12,-2],[-2,2],[2,12]])
   flight(l,r,-34,-31,-6.6,B,9,'z',l===-2?'ramp':'stair',false);
 surface(-12,12,-31,-16,B,'pave');
 // Daylit recesses directly underneath the two 3F windows. Neither
 // sill has an extra wall at the old +/-12 m underpass boundary.
 surface(-14.8,-12,-27,-16,B,'pave');surface(-14.8,-12,-16,-10,B,'slate');
 surface(12,20,-4,16,B,'pave');
 wz(-14.8,-27,-10,B,0,'underpass');wx(-27,-14.8,-12,B,0,'underpass');
 wx(-10,-14.8,-12,B,0,'underpass');
 wz(20,-4,16,B,0,'underpass');wx(-4,12,20,B,0,'underpass');
 wx(16,12,20,B,-3.05,'underpass');
 prop(16.32,.72,2.11,4.72,B,.72,'grove');
 prop(16.32,12.12,2.11,4.72,B,.72,'grove');
 prop(18.36,5.46,1.93,2.26,B,1.34);
 surface(-12,12,-16,16,B,'slate');roof(-12,12,-16,16,-.26);
 surface(-12,12,16,16.5,B,'pave');
 flight(-12,12,16.5,21,B,C,13,'z','stair',false);
 surface(-24,12,21,31,C,'pave');
 flight(12,24,21,31,C,H-.8,24,'x','ramp',false);
 surface(24,27,21,31,H-.8,'pave');
 for(const dir of [-1,1]){
   const [l,r]=dir===1?[7,16]:[-16,-7];
   wz(dir*7,-45,-41.5,-8,-5.96,'plaza');
   wx(-41.5,l,r,-8,-5.92,'plaza');
   wz(dir*16,-41.5,-34,-7,3.8,'apron');
   wx(-34,dir===1?12:-16,dir===1?16:-12,-7,3.8,'apron');
   wz(dir*12,-34,dir<0?-27:-16,-7.1,4.6,'apron');
   wz(dir*12,dir<0?-10:-16,dir<0?16:-4,B,0,'underpass');
   wz(dir*12,16,21,C-.1,dir<0?4.6:-3.05,'apron');
   prop(dir*7.72,-37.86,1.97,5.45,-6.6,.76,'grove');
   prop(dir*8.45,-25.5,3.18,7.6,B,.8,'grove');
   prop(dir*7.8,12.73,3.09,5.2,B,.8,'grove');
   prop(dir*4.1,-29.1,1.84,1.72,B,4.1,'strut');
   for(const z of [-13.15,13.15])prop(dir*3.55,z,1.66,2.06,B,4.9,'strut');
   for(const z of [-7.6,5.86])prop(dir*11.52,z,.96,2.39,B,5.23,'pilaster');
   prop(dir*9.88,18.75,3.5,4.48,C,2.34,'bank');
 }
 prop(-3.87,-38.72,1.72,2.69,-6.6,1.95,'buggy');
 prop(12.36,-37.5,3,2.51,-6.6,2.48);
 prop(-11.8,-38.2,2.53,3.94,-6.6,1.95);
 prop(3.96,-21.34,2.42,2.37,B,1.32);
 prop(-3.02,-17.91,3.22,1.96,B,2.4);
 prop(0,-.83,5.7,5.7,B,1.215,'plinth').caseTop=true;
 prop(0,-.83,2.92,2.92,B+1.215,3.94,'core').rounding=1.46;
 prop(-7.89,-4.54,2.27,3.59,B,1.62);
 prop(7.37,2.64,2.65,4.52,B,2.44);
 prop(-3.43,6.85,3.98,2.36,B,2.17);
 prop(3.91,7.07,5.86,2.52,B,2.5,'truck');
  wx(21,-24,-12,C,6,'apron');wx(21,12,20,C,-3.05,'apron');wx(21,20,27,C,6,'apron');
 if(shore){
   for(const [l,r] of [[-24,-21.6],[-15,-9.4],[-5.6,12]])wx(31,l,r,C,C+2.48,'fence');
 }else wx(31,-24,12,C,C+2.48,'fence');
 for(let i=0;i<6;i++){
   const y=C+(H-.8-C)*(i+.5)/6;
   wx(31,12+i*2,14+i*2,y-.29,y+2.48,'fence');
 }
 if(!shore)wx(31,24,27,H-1,H+1.68,'fence');
 wz(-24,29,31,C,C+2.48,'fence');if(!shore)wz(27,29,31,H-1,H+1.68,'fence');
 prop(-16.46,22.73,4.7,2.22,C,2.38);
 prop(-12.41,29,4.19,2.23,C,1.87);
 prop(-3.18,29.32,3.21,2.87,C,.82,'palm');
 prop(8.86,28.73,3.41,2.71,C,.78,'palm');
 // The four labs have a tall process hall and low service wings. These
 // are solid overhead volumes, never extra walkable floors on the radar.
 // Their inner corners step back at the open glass galleries.
 if(shore){
   for(const [lab,l,r,n,s,base,h,part] of [
     [0,-12.2,12.2,-16.13,16.13,6.29,7.14,'executive'],
     [1,14.62,43.68,-38.36,-13.38,7.49,10.04,'hall'],
     [1,23.88,37.99,-38.94,-23.06,2.81,7.57,'riser'],
     [2,-47.53,-14.38,-41.39,-8.12,7.65,9.73,'hall'],
     [2,-45.06,-17.74,-8.12,-2.16,6.13,7.34,'return'],
     [2,-54.13,-32.42,-44.73,-8.08,6.32,6.81,'service'],
     [3,-43.35,-12.18,7.23,30.05,5.99,7.82,'hall'],
     [3,-54.07,-24.06,-7.92,29.07,5.79,6.19,'service'],
     [4,19.94,47.12,-7.91,15.69,9.06,11.64,'hall'],
     [4,27.11,47.12,8.29,15.71,6.25,9.09,'riser'],
     [4,14.32,26.97,21.27,23.86,3.57,4.13,'canopy'],
     [4,14.32,47.73,23.86,30.84,3.57,4.13,'canopy']
   ]){
     const panel=solid('deck',l,r,n,s,base,h,'labRoof',false);
     panel.lab=lab;panel.part=part;
   }
 }
 const north=hard?createNorthDistrict(zones,{begin,solid,surface,flight,roadY,shore,solids,floors}):null;
 const coast=shore?createCoast(zones,{begin,solid,surface,stairs,solids}):null;
 if(coast){
   // Mirror only the solids at the lips of a crossing. A body and a
   // crouched camera can overlap both sides of a join for several frames.
   for(const [id,axis,edge,l,r] of [['north','x',-125,-106,-62],['north','z',-62,-125,-72],['north','z',-60,-66,-61],
       ['north','x',-103,-62,-46],['north','x',-90,-62,-46],['north','z',-46,-103,-90],
       ['north','z',32,107,125],['north','x',107,10,22],['north','z',-49.5,56,76],
       ['road','x',-53,-56,-50],['spin','z',29,-48,-24],['spin','x',-54,-3.7,-.3],['south','x',61,22,27],
       ['south','z',29,27,46],['court','z',31,-25,27]]){
     const side=axis==='z'?'x':'z';
     const near=b=>b[axis+'1']<edge+1&&b[axis+'2']>edge-1&&b[side+'1']<r+1&&b[side+'2']>l-1;
     for(const list of ['blocks','roofs']){
       const before=pieces[id][list].filter(b=>b.group===id&&near(b));
       pieces[id][list].push(...pieces.coast[list].filter(b=>b.group==='coast'&&near(b)));
       pieces.coast[list].push(...before);
     }
   }
 }
 if(north){
   // The stair landings and the two ends of the sloping east bridge
   // must see the same door jambs from either side of each join.
   const seam=b=>b.z2>=-61&&b.z1<=-59||
     // The plaza route to Staff 02 goes around both flights. Include the
     // south-facing rail so the pathfinder cannot cut across the last tread.
     b.group==='north'&&b.style==='banister'&&b.z>=-60||
     b.x2>=54&&b.x1<=56&&b.z1< -48&&b.z2> -57;
   const ends=pieces.road.blocks.filter(seam);
   pieces.road.blocks.push(...pieces.north.blocks.filter(b=>b.x1<56&&seam(b)));
   pieces.road.roofs.push(...pieces.north.roofs.filter(b=>b.x1<56&&seam(b)));
   pieces.road.floors.push(...pieces.north.floors.filter(f=>f.s>=-60&&f.l<=55));
   pieces.north.blocks.push(...ends);
 }
 // Door jambs are shared on both sides, even if the aperture is oblique.
 for(const [id,axis,edge] of [['road','z',-45],['south','x',27],['spin','x',-24]]){
   const near=b=>b.kind==='wall'&&b[axis+'1']<=edge+.1&&b[axis+'2']>=edge-.1;
   const end=pieces[id].blocks.filter(near);
   pieces[id].blocks.push(...pieces.court.blocks.filter(near));
   pieces.court.blocks.push(...end);
 }

 // These two door frames are modelled on the blue room side. Start
 // testing them within a body's radius from *either* side of the seam.
 for(const b of pieces.blue.blocks)if(b.kind==='wall'){
   if(b.z===-45)pieces.road.blocks.push(b);
   if(b.z===-23&&b.base<U)pieces.dock.blocks.push(b);
 }
 for(const g of Object.values(pieces)){
   g.floorsAt=indexFootprints(g.floors,.00001);
   // A heavy patrol tests a radius up to 0.57. Keep those checks in
   // the local cell instead of scanning every obstacle in the shipyard.
   g.roofsAt=indexFootprints([...new Set([...g.roofs,...g.blocks])],.64);
   g.blocksAt=indexFootprints(g.blocks,.64);
 }
 function overShaft(x,z,y){
   return x<50.42&&x>49.3&&Math.abs(z-rope.z)<.84&&y>B+1;
 }
 function support(k,x,z,y){
   let best=-Infinity,next=Infinity;
   for(const f of pieces[k].floorsAt(x,z)){
     if(f.raised||!onSurface(f,x,z))continue;
     const h=f.elevation?f.elevation(x,z):f.h+f.rise*(f.axis==='x'?(x-f.l)/f.w:(z-f.n)/f.d);
     if(f.closed&&h<=f.closedTo+.00001)return h;
     if(h<=y+.185)best=Math.max(best,h);else next=Math.min(next,h);
   }
   // A cable is not a floating floor. Movement in the shaft has its own
   // bounded height check and ends on the same decks used for walking.
   return best!==-Infinity?best:next;
 }
 function overhead(k,x,z,y,r=.36){
   const h=support(k,x,z,y);
   let top=80;
   for(const b of pieces[k].roofsAt(x,z,r)){
     if(b.h<=y+.002||b.base>=top)continue;
     let underside=b.base;
     // The bridge forks over a descending vehicle lane. At its edge a
     // player's shoulder can reach the deck, far from its lowest corner.
     if(b.style==='slope'&&b.plane){
       const [mid,dx,dz]=b.plane,slope=Math.hypot(dx,dz);
       underside=Math.max(b.base,mid+dx*(x-b.x)+dz*(z-b.z)-slope*r-.24*Math.hypot(1,slope));
     }
     if(underside<h+1.79||underside>=top||!touchesBody(b,x,z,r))continue;
     top=underside;
   }
   return top;
 }
 function can(k,x,z,y,r,hit,airOK){
   const h=support(k,x,z,y);
   if(!Number.isFinite(h)||h>y+.185||h<y-2.75&&!airOK?.(x,z,y,h))return false;
   if(y-h>.1&&y+1.81>overhead(k,x,z,y,r)+.01)return false;
   for(const b of pieces[k].blocksAt(x,z,r)){
     if(b.base>Math.max(y,h)+1.81||b.h<=h+.1||b.stand&&b.h<=y+.001||x<b.x1-r||x>b.x2+r||z<b.z1-r||z>b.z2+r)continue;
     if(stairContact(b,x,z,r,h)){if(hit)hit.block=b;return false}
   }
   return true;
 }
 function nearRope(p){
   if(!p.onGround)return 0;
   if(coast&&p.z>65)return coast.cable.near(p);
   if(north&&p.z< -60)return north.lineAt(p.z).near(p);
   if(Math.abs(p.y-B)<.12&&Math.hypot(p.x-rope.x,p.z-rope.z)<1.49)return 1;
   const edge=p.x<rope.x?49.3-p.x:p.x-50.42;
   if(Math.abs(p.y-U)<.08&&edge>=-.001&&edge<2.03&&Math.abs(p.z-rope.z)<1.45)return -1;
   return 0;
 }
 function mountRope(p,dir){
   if(coast&&p.z>65)return coast.cable.mount(p,dir);
   if(north&&p.z< -60)return north.lineAt(p.z).mount(p,dir);
   const down=dir<0;
   p.ride={dir,time:down?rope.duration:0,x:down?rope.x:p.x,z:down?rope.z:p.z,
     end:down?p.x:rope.end,join:down?Math.abs(p.z-rope.z)/3.7:0,offset:p.z-rope.z};
   p.prone=false;p.onGround=false;p.peek=null;p.vx=p.vy=p.vz=0;
 }
 function ascend(p,dt){
   if(p.ride.harbor)return coast.cable.advance(p,dt);
   if(p.ride.crossing)return (p.ride.river?north.river:north.cable).advance(p,dt);
   const r=p.ride,ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
   p.vx=p.vy=p.vz=0;p.onGround=false;
   if(r.join>0){
     // Centre along the landing first. A diagonal approach would clip
     // the corner post when the player arrives from the outer walkway.
     const span=Math.abs(r.offset)/3.7;
     if(r.dir>0){p.ride=null;p.onGround=true;return}
     const part=Math.min(r.join,dt);
     r.join-=part;dt-=part;
     p.z=rope.z+r.offset*ease(r.join/span);
     if(!dt)return;
   }
   const dir=r.dir||1,t=r.time=Math.max(0,Math.min(rope.duration,r.time+dt*dir));
   const dock=ease((t-1.2)/.52),align=ease(t/.34);
   p.x=r.x+(rope.x-r.x)*align+((r.end??rope.end)-rope.x)*dock;
   p.z=r.z+(rope.z-r.z)*align;
   p.y=B+(U-B)*ease((t-.34)/.86);
   if(t===rope.duration||t===0){p.ride=null;p.onGround=true}
 }
 return {spinGate,north,coast,roadY,roofs,section,zone,level,can,support,overhead,overShaft,nearRope,mountRope,ascend,rope,art,solids,floors,stairs,pieces};
}
