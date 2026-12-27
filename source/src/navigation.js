'use strict';
// Keep distinct graph nodes for coincident floors. Only neighbouring surfaces
// that a character can actually step between get connected.
async function createNavigation(L,progress){
 // A 30 cm stride also fits the steepest service stairs (18 cm rise).
 const step=.30,arena=L.arena;
 // Preserve the old 30 cm grid and the phase of its 90 cm patrol samples.
 const extraRows=L.extra.north?Math.ceil((-60-L.extra.north.top)/(.9))*3:0;
 const extraCols=L.extra.north?Math.ceil((L.extra.north.right-68)/step)+1:0;
 const W=arena?Math.ceil(arena.w/step):424+extraCols,H=arena?Math.ceil(arena.d/step):305+extraRows;
 const left=arena?-arena.w/2:-59.1,top=arena?-arena.d/2:-60.3-extraRows*step;
 const cells=new Array(W*H);
 let count=0;
 const seeds=[0,-2.8,-5.6,-7.34,-8.1,-10.6],normal=[0],none=[];
 const outside=[-6],overlap=[0,-6];
 const bands={north:[-10.6,-8,-4.4],road:outside,dock:outside,blue:[-7.92,-5.4,-3.4,-1.4,.47],spin:[-7.34,-5.34,-3.34],fold:[-5,-2.1,0],south:[-5,0]};
 function floors(x,z){
   const k=L.extra.section(x,z);
   if(k==='north'&&(z<=-82||x>=55)&&!L.extra.north.multilevel(x,z))return outside;
   if(!k&&!arena&&(z< -60||x>68))return none;
   if(k==='road'&&L.extra.north&&z<=-56.3&&Math.abs(x)<=11.5)return bands.north;
   if(k)return bands[k]||none;
   // Two walkable layers share the bridge footprint. Keep the outdoor
   // court below its ceiling and the executive rooms on the upper layer.
   if(!arena&&L.extra.section(x,z,-6)==='court')return overlap;
   if(L.inLab(x,z))return seeds;
   if(x>=28&&z>=8&&z<=15)return bands.south;
   return normal;
 }
 function connect(a,b){
   if(Math.abs(a.y-b.y)>.185)return;
   const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5;
   if(!L.can(x,z,Math.min(a.y,b.y),.35))return;
   a.neighbors.push(b);b.neighbors.push(a);
 }
 // Keep the UI responsive while joining floors. An empty cell needs no array.
 for(let iz=0;iz<H;iz++){
   if(progress&&iz&&iz%15===0)await progress(iz/H);
   for(let ix=0;ix<W;ix++){
     const x=left+(ix+.5)*step,z=top+(iz+.5)*step,idx=iz*W+ix;
     const levels=floors(x,z);
     for(const level of levels){
       const y=L.floorY(x,z,level);
       if(!Number.isFinite(y)||Math.abs(L.floorY(x,z,y)-y)>.01||cells[idx]?.some(n=>Math.abs(n.y-y)<.17)||!L.can(x,z,y,.375))continue;
       const sector=L.sectorAt(x,z,y);
       if(sector<0)continue;
       // The lift line is only valid during an automatic player ascent.
       if(sector===4&&Math.abs(z-L.extra.rope.z)<.25&&x>49.6&&x<50.42&&y> -4.39)continue;
       const n={x,y,z,sector,neighbors:[],parent:null,visit:0,island:0,local:0};
       (cells[idx]??=[]).push(n);count++;
       if(ix&&cells[idx-1])for(const other of cells[idx-1])connect(n,other);
       if(iz&&cells[idx-W])for(const other of cells[idx-W])connect(n,other);
     }
   }
 }
 function fitsHeavy(n){
   return n.wide??=L.can(n.x,n.z,n.y,.5)&&L.overhead(n.x,n.z,.5,n.y)-n.y>=2.19;
 }
 function closest(x,y,z,sector,local=false,heavy=false){
   const i=Math.floor((x-left)/step),j=Math.floor((z-top)/step);
   let nearest=null,distance=Infinity;
   for(let xx=i-3;xx<=i+3;xx++)for(let zz=j-3;zz<=j+3;zz++){
     if(xx<0||xx>=W||zz<0||zz>=H||!cells[zz*W+xx])continue;
     for(const n of cells[zz*W+xx]){
       if((local||sector>=2)&&n.sector!==sector||heavy&&!fitsHeavy(n))continue;
       const d=(n.x-x)**2+(n.z-z)**2+2*(y-n.y)**2;
       if(d<distance){nearest=n;distance=d}
     }
   }
   return nearest;
 }
 function clearPath(b,x,z,targetY){
   const dx=x-b.x,dz=z-b.z,n=Math.ceil(Math.hypot(dx,dz)*6);
   let y=b.y;
   for(let i=1;i<=n;i++){
     const u=b.x+dx*i/n,v=b.z+dz*i/n;
     if(!L.can(u,v,y,Math.max(.34,.33*(b.size||1)))||b.sector>=2&&L.sectorAt(u,v,y)!==b.sector)return false;
     const next=L.floorY(u,v,y);
     if(!Number.isFinite(next)||Math.abs(next-y)>.19||b.size>1&&L.overhead(u,v,.5,next)-next<2.19)return false;
     y=next;
   }
   return targetY===undefined||Math.abs(targetY-y)<.4;
 }
 let visit=0;
 const queue=new Array(count);
 // Keep the original inter-building paths. Only the three new squads
 // have a patrol boundary. Cache both sets of reachable floor components.
 function label(key,local,wide=false){
   let component=0;
   for(const bin of cells)if(bin)for(const node of bin)if(!node[key]&&(!wide||fitsHeavy(node))){
     queue[0]=node;node[key]=++component;
     let tail=1;
     for(let i=0;i<tail;i++)for(const n of queue[i].neighbors){
       if(n[key]||local&&n.sector!==node.sector||wide&&!fitsHeavy(n))continue;
       n[key]=component;queue[tail++]=n;
     }
   }
 }
 label('island',false);label('local',true);
 function route(b,x,z,y){
   const local=b.sector>=2,key=local?'local':'island';
   const src=closest(b.x,b.y,b.z,b.sector);
   let dst=closest(x,y,z,b.sector);
   if(!src)return {x:b.homeX,y:b.homeY,z:b.homeZ};
   if(!dst||src[key]!==dst[key]||Math.abs(dst.y-y)>1.3||local&&L.sectorAt(x,z,y)!==b.sector){
     dst=closest(b.homeX,b.homeY,b.homeZ,b.sector);
     if(!dst||dst[key]!==src[key])return src;
     if(dst===src)return dst;
   }
   if(src===dst)return {x,y,z};
   let head=0,tail=1;
   queue[0]=src;src.visit=++visit;src.parent=src;
   while(head<tail&&dst.visit!==visit){
     const i=queue[head++];
     for(const n of i.neighbors){
       if(n.visit===visit||local&&n.sector!==b.sector)continue;
       queue[tail++]=n;n.parent=i;n.visit=visit;
     }
   }
   if(dst.visit!==visit)return src;
   let j=dst;
   while(j.parent!==src){
     if(Math.hypot(j.x-b.x,j.z-b.z)<1.4&&clearPath(b,j.x,j.z,j.y))break;
     j=j.parent;
   }
   return {x:j.x,y:j.y,z:j.z};
 }
 // Sample the same connected components used by pathfinding, including
 // both floors of the bridge. Keep only roomy, reachable, level starts.
 let points;
 function patrolMap(){
   if(points)return points;
   points=L.sectors.map(()=>[]);
   // A door that a rifleman can clear can split a heavy patrol's circuit.
   label('lane',true,true);
   const sizes=[],lanes=[];
   for(const bin of cells)if(bin)for(const n of bin){
     sizes[n.local]=(sizes[n.local]||0)+1;
     if(n.lane)lanes[n.lane]=(lanes[n.lane]||0)+1;
   }
   for(let j=0;j<H;j+=3)for(let i=0;i<W;i+=3){
     const list=cells[j*W+i];if(!list)continue;
     for(const n of list){
       const {x,y,z,sector}=n;
       if(sizes[n.local]<165||!L.can(x,z,y,.48)||L.overhead(x,z,.44,y)<y+1.95)continue;
       if(!arena&&(L.extra.stairs.some(f=>x>f.l-.56&&x<f.r+.56&&z>f.n-.56&&z<f.s+.56&&
          y>=Math.min(f.h,f.h+f.rise)-.18&&y<=Math.max(f.h,f.h+f.rise)+.18)||
          sector===4&&Math.hypot(x-L.extra.rope.x,z-L.extra.rope.z)<1.45))continue;
       if(L.supply.some(([u,w])=>(u-x)**2+(w-z)**2<2.25))continue;
       let walls=0,corners=0;
       for(let k=0;k<4;k++){
         const u=[1,0,-1,0][k]*1.35,v=[0,1,0,-1][k]*1.35;
         if(!L.can(x+u,z+v,y,.25))walls|=1<<k;
       }
       for(let k=0;k<4;k++){
         const u=(k>1?-1:1)*1.03,v=(k===1||k===2?-1:1)*1.03;
         if(!L.can(x+u,z+v,y,.19)&&L.can(x+u,z,y,.26)&&L.can(x,z+v,y,.26))corners++;
       }
       const corner=corners>0||!!((walls&5)&&(walls&10));
       points[sector].push({x,y,z,local:n.local,island:n.island,corner,
         large:lanes[n.lane]>240&&L.can(x,z,y,.57)&&L.overhead(x,z,.52,y)>y+2.86?n.lane:0});
     }
   }
   return points;
 }
 // Calculate one route per patrol destination, not a new flood per step.
 // Return the turns as plain coordinates, never mutate a live actor.
 function path(b,target){
   const heavy=b.size>1;
   const src=closest(b.x,b.y,b.z,b.sector,true,heavy),dst=closest(target.x,target.y,target.z,b.sector,true,heavy);
   if(!src||!dst||src.local!==dst.local)return null;
   if(src===dst)return [target];
   let head=0,tail=1;
   queue[0]=src;src.visit=++visit;src.parent=null;
   while(head<tail&&dst.visit!==visit){
     const i=queue[head++];
     for(const n of i.neighbors){
       if(n.visit===visit||n.sector!==b.sector||heavy&&!fitsHeavy(n))continue;
       n.visit=visit;n.parent=i;queue[tail++]=n;
     }
   }
   if(dst.visit!==visit)return null;
   const result=[target];
   for(let n=dst;n.parent;n=n.parent){
     const a=n.parent,c=a.parent;
     if(!c)break;
     if(Math.abs(n.x+c.x-2*a.x)+Math.abs(n.z+c.z-2*a.z)>.05||Math.abs(n.y+c.y-2*a.y)>.05)
       result.push({x:a.x,y:a.y,z:a.z});
   }
   result.reverse();return result;
 }
 return {clearPath,route,patrolMap,path};
}
