'use strict';
// Keep distinct graph nodes for coincident floors. Only neighbouring surfaces
// that a character can actually step between get connected.
async function createNavigation(L,progress,collect){
 // A 30 cm stride also fits the steepest service stairs (18 cm rise).
 const step=.30,arena=L.arena;
 // Preserve the old 30 cm grid and the phase of its 90 cm patrol samples.
 const extraRows=L.extra.north?Math.ceil((-60-L.extra.north.top)/(.9))*3:0;
 const extraCols=L.extra.north?Math.ceil((L.extra.north.right-68)/step)+1:0;
 const shore=L.extra.coast,westPad=shore?3*Math.ceil((-59.1-shore.bounds.left+.3)/.9):0;
 const southPad=shore?3*Math.ceil((shore.bounds.bottom-31+.3)/.9):0;
 const W=arena?Math.ceil(arena.w/step):424+extraCols+westPad,H=arena?Math.ceil(arena.d/step):305+extraRows+southPad;
 const left=arena?-arena.w/2:-59.1-westPad*step,top=arena?-arena.d/2:-60.3-extraRows*step;
 const seeds=[0,-2.8,-5.6,-7.34,-8.1,-10.6],normal=[0],none=[];
 const outside=[-6],overlap=[0,-6];
 const bands={coast:[-8,-3.7],north:[-10.6,-8,-4.4],road:outside,court:outside,dock:outside,blue:[-7.92,-5.4,-3.4,-1.4,.47],spin:[-7.34,-5.34,-3.34],fold:[-5,-2.1,0],south:[-5,0]};
 function floors(x,z){
   const k=L.extra.section(x,z);
   if(k==='north'&&(z<=-82||x>=55)&&!L.extra.north.multilevel(x,z))return outside;
   if(!k&&!arena&&(z< -60||x>68||x< -59||z>31))return none;
   if(k==='road'&&L.extra.north&&z<=-56.3&&Math.abs(x)<=11.5)return bands.north;
   if(k)return bands[k]||none;
   // Two walkable layers share the bridge footprint. Keep the outdoor
   // court below its ceiling and the executive rooms on the upper layer.
   if(!arena&&L.extra.section(x,z,-6)==='court')return overlap;
   if(L.inLab(x,z))return seeds;
   if(x>=28&&z>=8&&z<=15)return bands.south;
   return normal;
 }
 // The build tool probes the static base once. Small arenas and builds without
 // Node use the identical survey at runtime. A cell may have several floors.
 // Graph dimensions and blocked doors differ even though both layouts use "core".
 let baked=null;
 if(!collect&&L.id==='core'){
   if(shore&&typeof coreNavigationData==='function')baked=coreNavigationData();
   if(!L.extra.north&&typeof compactNavigationData==='function')baked=compactNavigationData();
 }
 const first=new Uint32Array(W*H+1);
 const table=()=>baked?new Uint32Array(baked.count+1):null;
 let island=table(),local=table(),lane=table();
 const coord=()=>baked?new Float64Array(baked.count+1):[0];
 const X=coord(),Y=coord(),Z=coord(),sampleBits=baked?.samples;
 let floorInfo=baked?new Uint32Array(baked.count+1):[0];
 let count=0;
 // Each word records sector, heavy clearance, index into floors(), and two
 // eight-bit masks of links to the preceding cells (west first, then north).
 const WIDE=1<<3,LEVEL=4,WEST=8,NORTH=16;
 function add(x,y,z,word){
   count++;X[count]=x;Y[count]=y;Z[count]=z;floorInfo[count]=word;
 }
 function links(cell,x,y,z){
   let bits=0;
   for(let q=first[cell];q<first[cell+1];q++){
     // A 15 cm half-step can graze a rotated corner between clear nodes.
     // Keep a 36 cm player clear even at the closest point of that arc.
     if(Math.abs(y-Y[q])<=.185&&L.can((x+X[q])*.5,(z+Z[q])*.5,Math.min(y,Y[q]),.37))
       bits|=1<<(q-first[cell]);
   }
   return bits;
 }
 function survey(cell,x,z,levels){
   if(shore&&z>98&&z<134&&shore.tornEdge(x,z))return;
   next:for(let k=0;k<levels.length;k++){
     const y=L.floorY(x,z,levels[k]);
     if(!Number.isFinite(y)||Math.abs(L.floorY(x,z,y)-y)>.01)continue;
     for(let q=first[cell];q<=count;q++)if(Math.abs(Y[q]-y)<.17)continue next;
     if(!L.can(x,z,y,.375))continue;
     const sector=L.sectorAt(x,z,y);
     if(sector<0)continue;
     if(sector>7||k>7)throw new RangeError('Navigation cell exceeds packed sectors or floors');
     if(sector===4&&Math.abs(z-L.extra.rope.z)<.25&&x>49.6&&x<50.42&&y> -4.39)continue;
     const west=cell%W?links(cell-1,x,y,z):0,north=cell>=W?links(cell-W,x,y,z):0;
     add(x,y,z,sector|(k<<LEVEL)|(west<<WEST)|(north<<NORTH));
   }
 }
 const rowsPerSlice=baked?Math.ceil(H/5):15;
 let run=0,remaining=0,column;
 for(let iz=0;iz<H;iz++){
   if(progress&&iz&&iz%rowsPerSlice===0)await progress(iz/H);
   const z=top+(iz+.5)*step;
   for(let ix=0;ix<W;ix++){
     const x=left+(ix+.5)*step,cell=iz*W+ix;
     first[cell]=count+1;
     if(!baked){survey(cell,x,z,floors(x,z));continue}
     if(!remaining){
       column=baked.columns[baked.runs[run++]];
       remaining=baked.runs[run++];
     }
     remaining--;
     if(!column.length)continue;
     // Flat decks share their exact height. Recompute uncommon ramp and
     // stair heights from the layout instead of downloading thousands.
     let levels;
     for(let i=0;i<column.length;i+=5){
       const word=column[i],y=column[i+4]??L.floorY(x,z,(levels??=floors(x,z))[(word>>LEVEL)&7]);
       add(x,y,z,word);
       island[count]=column[i+1];local[count]=column[i+2];lane[count]=column[i+3];
     }
   }
 }
 first[W*H]=count+1;
 if(progress&&baked)await progress(.95);
 // Store neighbours consecutively by node ID. Node zero is a sentinel.
 // A two-pass fill also handles split stairs with more than four neighbours.
 const sector=new Uint8Array(count+1),wide=new Int8Array(count+1);
 for(let n=1;n<=count;n++){
   sector[n]=floorInfo[n]&7;
   if(baked)wide[n]=floorInfo[n]&WIDE?1:-1;
 }
 function pairs(append){
   for(let cell=0;cell<W*H;cell++)for(let n=first[cell];n<first[cell+1];n++){
     let bits=floorInfo[n]>>WEST;
     while(bits){
       const bit=31-Math.clz32(bits&-bits);
       append(n,first[cell-(bit<8?1:W)]+(bit&7));
       bits&=bits-1;
     }
   }
 }
 const offset=new Uint32Array(count+2);
 pairs((a,b)=>{offset[a+1]++;offset[b+1]++});
 for(let i=1;i<offset.length;i++)offset[i]+=offset[i-1];
 const adjacent=new Uint32Array(offset[count+1]),cursor=offset.slice();
 pairs((a,b)=>{adjacent[cursor[a]++]=b;adjacent[cursor[b]++]=a});
 if(!collect)floorInfo=null;
 function fitsHeavy(n){
   if(!wide[n])wide[n]=L.can(X[n],Z[n],Y[n],.5)&&L.overhead(X[n],Z[n],.5,Y[n])-Y[n]>=2.19?1:-1;
   return wide[n]>0;
 }
 function closest(x,y,z,area,local=false,heavy=false){
   const i=Math.floor((x-left)/step),j=Math.floor((z-top)/step);
   let nearest=0,distance=Infinity;
   for(let xx=Math.max(i-3,0);xx<=Math.min(W-1,i+3);xx++)for(let zz=Math.max(0,j-3);zz<=Math.min(j+3,H-1);zz++){
     const c=zz*W+xx;
     for(let n=first[c];n<first[c+1];n++){
       if((local||area>=2)&&sector[n]!==area||heavy&&!fitsHeavy(n))continue;
       const d=(X[n]-x)**2+(Z[n]-z)**2+2*(y-Y[n])**2;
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
 const ids=()=>new Uint32Array(count+1);
 const queue=ids(),parent=ids(),seen=ids();
 // Keep the original inter-building paths. Only the newer squads have a
 // patrol boundary. Component IDs retain the survey's row-major order.
 function label(local,heavy=false){
   const component=ids();
   let group=0;
   for(let n=1;n<=count;n++)if(!component[n]&&(!heavy||fitsHeavy(n))){
     queue[0]=n;component[n]=++group;
     let tail=1;
     for(let i=0;i<tail;i++){
       const at=queue[i];
       for(let k=offset[at];k<offset[at+1];k++){
         const q=adjacent[k];
         if(component[q]||local&&sector[q]!==sector[n]||heavy&&!fitsHeavy(q))continue;
         component[q]=group;queue[tail++]=q;
       }
     }
   }
   return component;
 }
 if(!baked){island=label(false);local=label(true)}
 // In the wide exterior, search part of the way back from the goal first.
 // Half the Manhattan distance is a lower bound on half the route length.
 // The reverse pass stores distances, not parents, to preserve route ties.
 function fromGoal(src,dst,heavy,mark){
   const depth=Math.floor((Math.abs(X[src]-X[dst])+Math.abs(Z[src]-Z[dst]))/(step*2));
   queue[0]=dst;
   let head=0,tail=1;
   for(let d=1;d<=depth&&head<tail;d++){
     const end=tail;
     for(;head<end;head++){
       const at=queue[head];
       for(let k=offset[at];k<offset[at+1];k++){
         const q=adjacent[k];
         if(seen[q]===mark||sector[q]!==sector[src]||heavy&&!fitsHeavy(q))continue;
         parent[q]=d;seen[q]=mark;queue[tail++]=q;
       }
     }
   }
 }
 // Walk downhill in the original neighbour order (west, north, east, south).
 function join(prev,n,dst,mark){
   while(n!==dst){
     const distance=parent[n]-1;
     parent[n]=prev;seen[n]=visit;prev=n;
     for(let k=offset[n];k<offset[n+1];k++){
       const q=adjacent[k];
       if(seen[q]===mark&&parent[q]===distance){n=q;break}
     }
     if(n===prev)return false;
   }
   parent[dst]=prev;
   return true;
 }
 let visit=0;
 function search(src,dst,restricted,heavy){
   if((visit+=2)>0xffffffff){seen.fill(0);visit=2}
   const reverse=visit-1,area=sector[src];
   seen[dst]=reverse;parent[dst]=0;
   if(restricted&&area>=5)fromGoal(src,dst,heavy,reverse);
   queue[0]=src;seen[src]=visit;parent[src]=0;
   let head=0,tail=1;
   while(head<tail){
     const at=queue[head++];
     for(let k=offset[at];k<offset[at+1];k++){
       const q=adjacent[k],tag=seen[q];
       if(tag===visit)continue;
       if(tag===reverse)return join(at,q,dst,reverse);
       if(restricted&&sector[q]!==area||heavy&&!fitsHeavy(q))continue;
       parent[q]=at;seen[q]=visit;queue[tail++]=q;
     }
   }
   return false;
 }
 function point(n){return {x:X[n],y:Y[n],z:Z[n]}}
 function route(b,x,z,y){
   const restricted=b.sector>=2,group=restricted?local:island;
   const src=closest(b.x,b.y,b.z,b.sector);
   if(!src)return {x:b.homeX,y:b.homeY,z:b.homeZ};
   let dst=closest(x,y,z,b.sector);
   if(!dst||group[src]!==group[dst]||Math.abs(Y[dst]-y)>1.3||restricted&&L.sectorAt(x,z,y)!==b.sector){
     dst=closest(b.homeX,b.homeY,b.homeZ,b.sector);
     if(!dst||group[dst]!==group[src]||dst===src)return point(src);
   }
   if(src===dst)return {x,y,z};
   if(!search(src,dst,restricted,false))return point(src);
   let j=dst;
   while(parent[j]!==src){
     if(Math.hypot(X[j]-b.x,Z[j]-b.z)<1.4&&clearPath(b,X[j],Z[j],Y[j]))break;
     j=parent[j];
   }
   return point(j);
 }
 // Patrol sample bits: accepted, cover corner, and heavy spawn clearance.
 function sample(n,sizes,lanes,lane){
   const x=X[n],y=Y[n],z=Z[n];
   // Patrols and spawns must be reachable before anyone uses the staff card.
   if(L.extra.north?.staffGate?.contains(x,y,z))return 0;
   if(sizes[local[n]]<165||!L.can(x,z,y,.48)||L.overhead(x,z,.44,y)<y+1.95)return 0;
   if(!arena&&(L.extra.stairs.some(f=>x>f.l-.56&&x<f.r+.56&&z>f.n-.56&&z<f.s+.56&&
      y>=Math.min(f.h,f.h+f.rise)-.18&&y<=Math.max(f.h,f.h+f.rise)+.18)||
      sector[n]===4&&Math.hypot(x-L.extra.rope.x,z-L.extra.rope.z)<1.45))return 0;
   if(L.supply.some(([u,w])=>(u-x)**2+(w-z)**2<2.25))return 0;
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
   const large=lanes[lane[n]]>240&&L.can(x,z,y,.57)&&L.overhead(x,z,.52,y)>y+2.86;
   return 1|(corner?2:0)|(large?4:0);
 }
 let points;
 function patrolMap(){
   if(points)return points;
   points=L.sectors.map(()=>[]);
   // A door that a rifleman can clear can split a heavy patrol's circuit.
   lane??=label(true,true);
   const sizes=[],lanes=[],samples=collect?[]:null;
   if(!sampleBits)for(let n=1;n<=count;n++){
     sizes[local[n]]=(sizes[local[n]]||0)+1;
     if(lane[n])lanes[lane[n]]=(lanes[lane[n]]||0)+1;
   }
   let sampleIndex=0;
   for(let j=0;j<H;j+=3)for(let i=0;i<W;i+=3){
     const c=j*W+i;
     for(let n=first[c];n<first[c+1];n++){
       const flags=sampleBits?sampleBits.charCodeAt(sampleIndex++)-48:sample(n,sizes,lanes,lane);
       if(samples)samples.push(flags);
       if(flags)points[sector[n]].push({x:X[n],y:Y[n],z:Z[n],local:local[n],island:island[n],
         corner:!!(flags&2),large:flags&4?lane[n]:0});
     }
   }
   if(collect){
     for(let n=1;n<=count;n++)if(wide[n]>0)floorInfo[n]|=WIDE;
     collect({W,H,count,first,floorInfo,samples,Y,island,local,lane});
   }
   return points;
 }
 // Calculate one route per patrol destination, not a new flood per step.
 // Return the turns as plain coordinates, never mutate a live actor.
 function path(b,target){
   const heavy=b.size>1;
   const src=closest(b.x,b.y,b.z,b.sector,true,heavy),dst=closest(target.x,target.y,target.z,b.sector,true,heavy);
   if(!src||!dst||local[src]!==local[dst]||heavy&&lane&&lane[src]!==lane[dst])return null;
   if(src===dst)return [target];
   if(!search(src,dst,true,heavy))return null;
   const result=[target];
   for(let n=dst;parent[n];n=parent[n]){
     const a=parent[n],c=parent[a];if(!c)break;
     if(Math.abs(X[n]+X[c]-2*X[a])+Math.abs(Z[n]+Z[c]-2*Z[a])>.05||Math.abs(Y[n]+Y[c]-2*Y[a])>.05)
       result.push(point(a));
   }
   result.reverse();return result;
 }
 return {clearPath,route,patrolMap,path};
}
