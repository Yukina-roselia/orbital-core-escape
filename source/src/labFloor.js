'use strict';
// Lab solids use the same AABBs as createLayout. The modelling datum is
// 13.4 m below the office. Only the construction helpers use model heights.
function labWestFlights(){return [[-35.4,-31.3,2.8,4.53,10],[-28.5,-24.96,4.53,6.06,9]]}
// One source of dimensions for the visible treads, walk surface and open
// hatch. Coordinates are in the pool model's frame, except for player Y.
function labPoolAccess(){
 const x=-24.34,z=-16.375,width=1.88,base=8.8,top=13.4;
 const flights=[[-24.84,-18.05,6.06,base,17],[-14.7,-10.03,base,6.06,16]];
 const bay={n:-19.15,s:-13.62,l:-25.28,r:-23.02,b:6.06,cap:8.01};
 const well={x1:-25.24,x2:-23.44,z1:z-1.105,z2:z+1.105};
 const slabs=[[-25.6,-19,-20,well.z1],[-25.6,well.x1,well.z1,well.z2],
              [well.x2,-19,well.z1,well.z2],[-25.6,-19,well.z2,-14.5]];
 const railX=-23.56,feetX=-24.18,exitX=-22.57,exitZ=-18.05,bottom=-4.6;
 const rung=(top-base-.055)/14;
 function near(p){
   if(!p.onGround||p.x< -25.28||p.x> -21.75)return 0;
   if(Math.abs(p.y-bottom)<.06&&p.x<=-23.4&&Math.abs(p.z-z)<=1.675)return 1;
   // The circular player footprint can hug both rounded corners of the
   // opening, even when neither cardinal clearance is a full radius.
   if(Math.abs(p.y)<.06&&p.z>=well.z1-1.52&&p.z<=well.z2+.56&&
      (p.x>well.x2||p.z<well.z1))return -1;
   return 0;
 }
 // Network poses are rounded to millimetres. Only the exact vertical
 // line and the short step over the lip are outside the normal walk mesh.
 function contains(x,y,w){
   return Math.abs(w-z)<.002&&((Math.abs(x-feetX)<.002&&y>=bottom-.002&&y<=.002)||
     (x>=feetX-.002&&x<=exitX+.002&&Math.abs(y)<.002))||
     (Math.abs(x-feetX)<.002&&w>=exitZ-.002&&w<=z+.002&&Math.abs(y)<.002);
 }
 const rise=1.93,duration=rise+.58;
 function mount(p,dir){
   const north=dir<0&&p.x<well.x2+.36&&well.z1-p.z>p.x-well.x2;
   const endX=north?feetX:exitX,endZ=north?exitZ:z;
   const startX=dir>0?feetX:endX,startZ=dir>0?z:endZ;
   const align=Math.max(.16,Math.hypot(p.x-startX,p.z-startZ)/3.25);
   const corner=dir<0&&p.x<well.x2+.36&&p.z>well.z1-.36;
   p.climb={x:p.x,z:p.z,startX,startZ,endX,endZ,align,corner,north,elapsed:0,t:dir>0?0:duration,dir};
   p.prone=false;p.onGround=false;p.peek=null;p.vx=p.vy=p.vz=0;
 }
 function advance(p,dt){advanceLadder(p,dt,feetX,z,bottom,0,rise,duration)}
 return {x,z,width,base,top,flights,bay,well,slabs,railX,rung,feetX,exitX,exitZ,bottom,near,contains,mount,advance,duration};
}
// Both the pool hatch and the inspection ladders follow the same reversible
// motion. The upper landing need not be at world height zero.
function advanceLadder(p,dt,feetX,z,bottom,endY,rise,duration){
   const c=p.climb;
   function smooth(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
   if(c.elapsed<c.align){
     const join=Math.min(c.align-c.elapsed,dt);
     c.elapsed+=join;dt-=join;
     const f=smooth(c.elapsed/c.align);
     // At a corner, step away from the rim before approaching the rail.
     // A curved approach keeps the whole footprint supported until then.
     const bend=c.corner?f*(1-f)*(c.north?-1:1):0;
     p.x=c.x+(c.startX-c.x)*(f+bend);p.z=c.z+(c.startZ-c.z)*(f-bend);
     if(!dt)return;
   }
   // Run the same path backwards on descent or when reversing mid-climb.
   // Clear the deck completely before moving sideways over the rim.
   c.t=Math.max(0,Math.min(duration,c.t+dt*c.dir));
   const u=Math.min(1,c.t/rise),ramp=.105;
   const f=(u<ramp?u*u/(2*ramp):u>1-ramp?1-ramp-(1-u)**2/(2*ramp):u-ramp/2)/(1-ramp);
   const step=smooth((c.t-rise)/(duration-rise));
   p.x=feetX+(c.endX-feetX)*step;
   p.y=bottom*(1-f)+endY*f;p.z=z+(c.endZ-z)*step;
   if(c.t===duration||c.t===0){
     p.climb=null;p.onGround=true;p.y=c.t===0?bottom:endY;
   }
}
// Clear panels are independent from the steel frame. Glass may disappear,
// but a mullion, transom or low sill remains real cover.
function windowLights(add,across,at,divisions,bottom,top,post,depth){
 const make=(a,b,lo,hi,d,clear=false)=>{
   const line=(a+b)/2;
   const part=add(across?line:at,across?at:line,across?b-a:d,across?d:b-a,lo,hi);
   if(clear)part.glazing=true;
   return part;
 };
 for(let i=0;i<divisions.length;i++){
   const v=divisions[i];
   make(v-post/2,v+post/2,bottom,top,depth);
   if(i)make(divisions[i-1]+post/2,v-post/2,bottom,top,.042,true);
 }
}
function createLabFloor(){
 const ladder=labPoolAccess();
 const solids=[],footprint=[],floors=[],blocks=[],roofs=[];
 const Y=h=>Math.round((h-13.4)*1e5)/1e5;
 function add(kind,x,z,w,d,b,t,blocking=true){
   const o={kind,x,z,w,d,x1:x-w/2,x2:x+w/2,z1:z-d/2,z2:z+d/2,base:Y(b),h:Y(t)};
   solids.push(o);
   if(blocking)blocks.push(o);
   if(kind==='deck'||kind==='step'||kind==='beam')roofs.push(o);
   return o;
 }
 function rect(level,l,r,n,s,style){
   footprint.push({group:'lab',level,style,x:(l+r)/2,z:(n+s)/2,w:r-l,d:s-n});
 }
 function deck(level,l,r,n,s,h,thick=.22,style){
   if(level)rect(level,l,r,n,s,style);
   floors.push({l,r,n,s,h:Y(h),slope:0});
   add('deck',(l+r)/2,(n+s)/2,r-l,s-n,h-thick,h,false);
 }
 const wall=(x,z,w,d,b,t)=>add('wall',x,z,w,d,b,t);
 const prop=(x,z,w,d,b,t)=>add('prop',x,z,w,d,b,t);
 const balustrade=(...args)=>{prop(...args).rail=true};
 const beam=(x,z,w,d,b,t)=>add('beam',x,z,w,d,b,t);
 const roof=(x,z,w,d,b)=>add('deck',x,z,w,d,b,b+.2,false);
 function stairs(x,w,n,s,hNorth,hSouth,count,thick=.39){
   const depth=(s-n)/count,rise=(hSouth-hNorth)/count;
   floors.push({l:x-w/2,r:x+w/2,n,s,h:Y(hNorth),slope:rise/depth});
   for(let i=0;i<count;i++){
     const top=hNorth+rise*(i+(rise>0?1:0));
     add('step',x,n+(i+.5)*depth,w,depth,top-thick,top,false);
   }
 }
 // Foyer, open north entry, exhibit and counters.
 deck(1,-50,-36,-45,-35.4,2.8);
 deck(1,-46.94,-36,-35.4,-31,2.8);
 roof(-43,-38,14,14,7.38);
 wall(-47.15,-45.06,5.7,.12,2.8,7.4);wall(-37.85,-45.06,3.7,.12,2.8,7.4);
 beam(-42,-45.06,4.6,.12,6.1,7.4);
 wall(-50.08,-38,.16,14,2.8,7.4);
 wall(-41.47,-30.92,10.94,.16,2.8,7.4);
 wall(-49.88,-30.92,.24,.16,2.8,7.4);
 beam(-48.35,-30.92,2.82,.16,7.31,11.8);
 // Right-hand stair and the pool landing share a continuous walking surface.
 rect(1,-49.76,-46.94,-35.4,-29.9);
 rect(2,-49.76,-46.94,-29.9,-24.96);
 for(const [n,s,a,b,count] of labWestFlights()){
   stairs(-48.35,2.82,n,s,a,b,count);
   for(const x of [-49.76,-46.94])for(let i=0;i<count;i++){
     const dz=(s-n)/count;
     balustrade(x,n+(i+.5)*dz,.08,dz,2.8,a+(b-a)*(i+.5)/count+1.035);
   }
 }
 deck(0,-49.76,-46.94,-31.3,-28.5,4.53);
 for(const x of [-49.76,-46.94])balustrade(x,-29.9,.095,2.8,2.8,5.53);
 deck(2,-50,-46,-24.96,-21.45,6.06);
 // A real landing on top of the steel reveal, reachable through a broken light.
 deck(0,-46.94,-46,-28,-24.96,6.06,.21);
 balustrade(-46.47,-24.96,.94,.1,6.06,7.08);
 roof(-48,-26.225,4,9.55,11.8);
 wall(-50.08,-26.225,.16,9.55,2.8,11.8);
 wall(-48,-21.35,4,.2,2.8,11.8);
 wall(-46.88,-29.5,.12,3,2.8,11.8);
 wall(-46.41,-30.92,1.06,.16,7.38,11.8);
 wall(-49.88,-30.92,.24,.16,7.38,11.8);
 wall(-35.94,-40.08,.16,9.84,2.8,7.4);
 wall(-35.94,-31.51,.12,1.02,2.8,7.4);
 beam(-35.94,-33.58,.12,3.16,6.45,7.4);
 prop(-41.95,-32.42,4.7,.96,2.8,3.81).caseTop=true;
 prop(-42.54,-32.4,.64,.09,3.81,4.27);
 prop(-49.55,-39.65,.9,6.55,2.8,3.9).caseTop=true;
 // Split the rear displays from the free front edge of the bench.
 for(const z of [-41.65,-39.65,-37.65])prop(-49.88,z,.16,1.94,4.255,5.505);
 prop(-39.75,-38.28,2.22,2.12,2.8,3.81);
 prop(-39.75,-38.28,1.45,1.45,3.81,4.5);
 prop(-39.75,-38.28,1.07,1.07,4.5,6);
 prop(-44.68,-38.1,2.08,2.04,2.8,3.73).caseTop=true;
 prop(-44.68,-38.1,1,.7,3.73,5.9);
 for(const [x,z] of [[-36.54,-35.69],[-45.72,-32],[-43.86,-31.67],[-30.56,-32.7]])
   Object.assign(prop(x,z,.58,.58,2.8,3.28),{rounding:.29,caseTop:true});

 // Three south landings, two half-landings and four separate flights.
 for(let level=1;level<=3;level++)rect(level,-36,-30,-44,-32);
 for(const h of [2.8,7.8,13.4])deck(0,-36,-30,-35,-32,h);
 wall(-33,-44.09,6,.18,2.8,17.2);
 wall(-29.91,-38,.18,12,2.8,17.2);
 wall(-36.09,-38,.18,12,7.4,17.2);
 roof(-33,-38,6,12,17.2);
 wall(-33,-31.91,6,.18,2.8,7.7);
 wall(-32.94,-32.1,2.32,.16,2.8,5.82);
 for(const x of [-35.75,-30.25])wall(x,-31.91,.6,.27,7.7,17.2);
 beam(-33,-32,5,.25,10.72,13.29);
 beam(-33,-32,5,.25,16.32,17.2);
 // The lift is below the east flight. Never extend its collision into the treads.
 wall(-31.44,-37.98,2.76,5.9,2.8,4.98).stand=true;
 wall(-31.44,-36.42,2.76,2.78,4.98,6.45).stand=true;
 wall(-31.43,-34.88,2.28,.19,2.8,5.84);
 for(const [base,rise] of [[2.8,2.5],[7.8,2.8]]){
   const mid=base+rise;
   deck(0,-36,-30,-44,-41,mid,.24);
   stairs(-34.46,2.82,-41,-35,mid,base,17);
   floors[floors.length-1].r=-33;
   stairs(-31.54,2.82,-41,-35,mid,base+2*rise,17);
   floors[floors.length-1].l=-33;
   for(const dir of [-1,1]){
     for(let i=0;i<8;i++){
       const h=mid+dir*rise*(i+.5)/8;
       balustrade(-33+dir*.12,-41+(i+.5)*.75,.08,.75,h-.1,h+1.02);
     }
   }
 }
 balustrade(-34.525,-34.97,2.75,.07,13.4,14.42);
 for(const x of [-35.42,-30.54])Object.assign(prop(x,-43.42,.58,.58,5.3,5.78),{rounding:.29,caseTop:true});
 for(const x of [-35.28,-34.07])prop(x,-43.31,1.14,1.07,10.6,12.02).caseTop=true;

 // Only the panes above the counter break. The aisle, monitor stands
 // and open western doorway are unchanged.
 deck(2,-45.9,-30,-32,-28,7.8,.26);
 roof(-37.95,-30,15.9,4,11.8);
 wall(-40.95,-32.08,9.9,.16,7.8,11.8);
 wall(-45.98,-30,.16,4,7.8,11.8);
 wall(-29.91,-30,.18,4,7.8,11.8);
 wall(-45.815,-28.06,.37,.18,7.8,11.8);
 const sill=wall(-36.815,-28.06,13.63,.26,7.8,8.66);
 sill.stand=true;
 beam(-36.815,-28.06,13.63,.26,11.2,11.8);
 windowLights(wall,true,-28.06,[-43.44,-40.55,-37.69,-34.88,-32.55,-30.1],8.66,11.2,.145,.24);
 beam(-44.63,-28.06,2,.18,10.8,11.8);
 prop(-36.99,-28.55,12.78,.83,7.8,8.66).caseTop=true;
 for(const x of [-42.25,-39.74,-37.8,-34.56,-31.6]){
   prop(x,-28.48,.83,.07,8.605,9.21);
   if(x<-38||x>-34)prop(x,-29.68,.52,.57,7.8,8.85);
 }
 // Third-floor gallery. The opening on x=-19 joins the white passage.
 deck(3,-36.5,-19,-32,-28,13.4);
 deck(3,-23,-19,-28,-20,13.4);
 roof(-27.75,-30,17.5,4,17.38);
 roof(-21,-24,4,8,17.38);
 wall(-36.5,-30,.2,4,13.4,17.38);
 wall(-24.5,-32,11,.19,13.4,17.38);
 wall(-29.725,-28,13.45,.14,13.4,17.38);
 wall(-23,-24,.14,8,13.4,17.38);
 // Extend the orange gallery to the window-side ladder bay. There is no
 // floor polygon across the well, even for overhead and line-of-sight tests.
 for(const [l,r,n,s] of ladder.slabs)deck(3,l,r,n,s,13.4);
 roof(-22.3,-17.25,6.6,5.5,17.38);
 wall(-25.6,-17.25,.14,5.5,13.4,17.38);
 wall(-24.3,-20,2.74,.14,13.4,17.38);
 wall(-22.3,-14.5,6.6,.16,13.4,17.38);
 wall(-19,-17.25,.18,5.5,13.4,17.38);
 wall(-19,-29.4,.2,5.2,13.4,17.38);
 wall(-19,-22.2,.2,4.4,13.4,17.38);
 beam(-19,-25.6,.38,2.4,16.4,17.38);
 prop(-25.96,-31.76,7.16,.25,14.25,16.6);
 prop(-22.64,-31.42,.91,1.39,13.4,15.82);
 prop(-27.6,-31.12,1.1,.72,13.4,13.97).caseTop=true;
 prop(-19.8,-23.85,.95,.81,13.4,15.35);
 // Access stair and continuous ring around the recessed test basin. The
 // small north-west projection lets players turn behind the stair rail.
 rect(2,-46,-43.36,-28,-8);
 deck(0,-46,-43.36,-28,-8,6.06,3.26);
 deck(2,-43.36,-31.32,-28,-26.48,6.06,3.26);
 deck(2,-43.36,-41.5,-26.48,-23,6.06,3.26);
 deck(2,-43.36,-31.32,-12.42,-8,6.06,3.26);
 deck(2,-31.32,-25.28,-28,-8,6.06,3.26);
 deck(2,-25.28,-23,-28,-24.84,6.06,3.26);
 deck(2,-25.28,-23,-10.03,-8,6.06,3.26);
 deck(0,-45.63,-43.63,-28,-27.85,7.8);
 stairs(-44.63,2,-27.85,-24.35,7.8,6.06,10);
 for(const x of [-45.63,-43.63]){
   for(let i=0;i<5;i++){
     const h=7.8-1.74*(i+.5)/5;
     balustrade(x,-27.85+(i+.5)*.7,.08,.7,6,h+1);
   }
 }
 wall(-46.1,-14.725,.2,13.45,2.8,21);
 wall(-46.1,-24.725,.2,6.55,11.8,21);
 wall(-46.1,-26.175,.2,3.65,2.8,6.06);
 beam(-46.1,-26.175,.24,3.65,9.535,9.725);
 for(const [b,h] of [[6.06,9.535],[9.725,11.8]])
   windowLights(wall,false,-46.1,[-27.93,-26.2,-24.41],b,h,.12,.21);
 wall(-46.1,-22.9,.2,2.9,2.8,6.06);
 wall(-22.9,-18,.2,20,2.8,13.18);
 wall(-22.9,-11.25,.2,6.5,13.18,21);
 wall(-22.9,-17.25,.2,5.5,17.38,21);
 wall(-22.9,-24,.2,8,17.38,21);
 wall(-43.775,-7.9,4.45,.2,2.8,21);wall(-30.585,-7.9,15.17,.2,2.8,21);
 beam(-39.86,-7.9,3.38,.2,8.1,21);
 // A player leaving the broken observation window is still over the
 // foundation as the queried floor switches to the lower pool deck.
 wall(-34.5,-28.1,23,.2,2.8,7.72).stand=true;
 wall(-26.52,-28.1,6.96,.2,7.72,13.18);
 wall(-41.25,-28.1,9.5,.2,11.8,21);
 wall(-33.25,-28.1,6.5,.2,11.8,13.18);
 wall(-29.75,-28.1,13.5,.2,17.38,21);
 roof(-34.5,-18,23,20,21);
 add('deck',-34.5,-18,23,20,2.56,2.8,false);
 for(const z of [-25.8,-20.2,-14.6,-9.06])prop(-45.79,z,.42,.49,6.01,21);
 for(const z of [-23.14,-18.1,-13.06,-8.15])prop(-23.16,z,.34,.24,6.01,z===-18.1?13.18:21);
 beam(-36.32,-9.61,17.92,3.39,8.10,11.86);
 // The shallow service shelf sits just under the animated water. Keep
 // the two occupied vessel footprints solid and let players climb back out.
 deck(2,-43.36,-31.32,-23,-12.42,5.18,.22,'water');
 deck(2,-41.5,-31.32,-26.48,-23,5.18,.22,'water');
 // Rails at the pool edge. Keep the gaps between the bars open to rays.
 function rail(l,r,n,s){
   for(const h of [.42,.85])balustrade((l+r)/2,(n+s)/2,r-l+.06,s-n+.06,6.06+h-.035,6.06+h+.035);
 }
 rail(-43.5,-43.5,-23,-12.3);
 rail(-43.5,-31.25,-12.3,-12.3);
 rail(-31.25,-31.25,-26.42,-12.3);
 rail(-41.58,-31.25,-26.42,-26.42);
 rail(-41.58,-41.58,-26.42,-23.08);
 rail(-43.5,-41.58,-23.08,-23.08);
 // Suspended cylinders and the ground-mounted eastern test vessel.
 for(const x of [-41.22,-36.49]){
   prop(x,-17.58,3.32,10.08,4.13,7.45);
   for(const z of [-20.93,-14.22])prop(x,z,3.84,1.28,7.39,7.75);
 }
 prop(-32.55,-20.34,2,10.33,2.96,4.96);
 prop(-27.85,-19.63,2.96,6.17,6.06,9.10);
 for(const x of [-29.21,-26.49])prop(x,-19.63,.38,6.7,6.06,6.62);
 for(const z of [-23.16,-15.54]){
   prop(-30.15,z,.45,.58,6.06,8.59);
   prop(-30.15,z,.89,1.04,8.51,9.23);
 }
 // Both ends of the maintenance walk meet the same flat landing.
 for(const [n,s,a,b,count] of ladder.flights){
   stairs(ladder.x,ladder.width,n,s,a,b,count,.17);
   rect(2,-25.28,-23.4,n,s);
   for(const x of [-25.28,-23.4])for(let i=0;i<8;i++){
     const h=a+(b-a)*(i+.5)/8;
     const start=n+(s-n)*i/8,end=n+(s-n)*(i+1)/8,bay=ladder.bay;
     const infill=(l,r,base)=>{if(r>l)balustrade(x,(l+r)*.5,.074,r-l,base,h+.95)};
     infill(start,Math.min(end,bay.n),6.06);
     infill(Math.max(start,bay.n),Math.min(end,bay.s),h-.206);
     infill(Math.max(start,bay.s),end,6.06);
   }
 }
 deck(2,-25.28,-23.4,-18.05,-14.7,ladder.base);
 // Beneath the landing the pool deck continues to the wall. Keep its
 // real steel legs, raising the side beams and rails to the upper walk.
 const bay=ladder.bay;
 deck(0,bay.l,bay.r,bay.n,bay.s,bay.b,3.26);
 for(const z of [bay.n,bay.s])prop((bay.l+bay.r)/2,z,bay.r-bay.l,.116,bay.b,bay.cap);
 for(const x of [-25.28,-23.4]){
   for(const z of [-18.05,-14.7]){
     prop(x,z,.13,.13,6.06,8.64);prop(x,z,.21,.21,6.06,6.22);
   }
   prop(x,ladder.z,.13,3.35,ladder.base-.22,ladder.base+.03).stand=true;
   balustrade(x,ladder.z,.074,3.35,ladder.base,ladder.base+.95);
 }
 for(const z of [-24.52,-10.35]){
   prop(-25.31,z,.067,.084,6.06,7.82);
   prop(-25.92,z,1.43,.074,7.075,7.565);
 }
 // Only the player's feet stop at the lip. The shaft stays open to sight.
 const lip=ladder.well;
 // The closest surface with a slight downward bias stays attached during
 // jumps. Upper and lower flights are separated by at least five metres.
 const floorsAt=indexFootprints(floors,0),blocksAt=indexFootprints(blocks),roofsAt=indexFootprints([...new Set([...roofs,...blocks])]);
 function surface(x,z,y){
   if(x>=-45.63&&x<=-43.63&&z>=-28&&z<=-24.35)
     return -5.6-Math.max(0,z+27.85)*1.74/3.5;
   let best,next=Infinity;
   for(const f of floorsAt(x,z)){
     if(x<f.l-.000001||x>f.r+.000001||z<f.n-.000001||z>f.s+.000001)continue;
     const h=f.h+f.slope*(z-f.n);
     if(h<=y+.185)best=Math.max(best??-Infinity,h);
     else next=Math.min(h,next);
   }
   return best??(next<Infinity?next:undefined);
 }
 function floor(x,z,y=0){return surface(x,z,y)??y}
 function can(x,z,y=0,r=.36,hit,airOK,low=0){
   const h=surface(x,z,y);
   if(h===undefined||h>y+.185||h<y-2.75&&!airOK?.(x,z,y,h))return false;
   // A descending jump can enter a stair's underside horizontally too.
   // Check headroom before accepting that position, also for remote poses.
   if(y>h+.002&&y+1.81-.56*low>overhead(x,z,y,r)+.003)return false;
   if((h===0||y>=-.22&&h<0)&&x>lip.x1-r&&x<lip.x2+r&&z>lip.z1-r&&z<lip.z2+r){
     const dx=Math.max(0,lip.x1-x,x-lip.x2),dz=Math.max(0,lip.z1-z,z-lip.z2);
     if(dx*dx+dz*dz<r*r){if(hit)hit.block=lip;return false}
   }
   for(const b of blocksAt(x,z,r)){
     if(b.h<=h+.12||b.stand&&b.h<=y+.001||b.base>=Math.max(h,y)+1.81-.56*low)continue;
     if(stairContact(b,x,z,r,h)){if(hit)hit.block=b;return false}
   }
   return true;
 }
 function overhead(x,z,y=0,r=.36){
   const h=floor(x,z,y);
   let top=7.6;
   for(const b of roofsAt(x,z,r)){
     // On a return stair the tread projects slightly past the central
     // railing. The shoulder can brush this lip without trapping the head
     // during descent. The wider feet still use the full support radius.
     const head=b.kind==='step'?Math.max(0,r-.048):r;
     if(b.h<=y+.002||b.base<h+1.79||b.base>=top||!touchesBody(b,x,z,head))continue;
     top=b.base;
   }
   return top;
 }
 return {floor,can,overhead,solids,footprint,ladder};
}

