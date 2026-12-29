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


;
'use strict';
// World layout follows the north bank, from the dorms to the factory gates.
// Each support and collision plane shares coordinates with its visible mesh.
function createNorthDistrict(zones,{begin,solid,surface,flight,roadY,shore,solids,floors}){
 const first=zones.length;
 for(const [name,tone] of [
   ['中控桥','#ffb65b'],['中控桥 · 跨河滑索','#70d2df'],['中控 · 门厅','#ffcb71'],
   ['宿舍楼 · 庭院','#f2bc86'],['宿舍楼 · 一楼','#ffd3aa'],['宿舍楼 · 二楼','#ffbe8d'],
   ['宿舍沙地','#e4c589'],['牢区沙地','#e4c589'],['二员 · 员工通道','#88dedc'],
   ['二员 · 检查站','#8ce4d8'],['宿舍滨岸','#f2bc86'],['中控 · 二楼','#e69e80'],['二员 · 黄管','#fbd167'],['中控桥 · 上层','#ffc877'],['中控 · 滑索','#ffda78'],
   ['工业区 · 货运道','#ffd384'],['工业区 · 打印室','#ffd384'],['打印室 · 二楼','#ffe398'],
   ['工业区 · 吊装室','#ffbe6b'],['工业区 · 组装室','#ffbe6b'],['组装室 · 二楼','#ffda89'],
   ['工业区 · 装卸场','#ecbc77'],['罐装区 · 南场','#95dedf'],['罐装区 · 检修桥','#7aeeec'],
   ['工业区 · 东桥','#9adce4'],['东区吊桥 · 北引桥','#f5c45a'],['工业区 · 进场闸','#9fcd80']
 ])zones.push({name,tone});
 const firstStaff=zones.push({name:'一员 · 员工通道',tone:'#e4c589'})-1;
 const underStaff=zones.push({name:'二员 · 临水通道',tone:'#88dedc'})-1;
 const floor=-8,upper=-4.4,low=-10.6,high=-5.4;
 const staffEast=-41;
 // Upper bridge, two compact boarding terraces and open water between.
 const spanEnd=-51.8,spanHalf=2.75,spanStart=-83.8;
 const landing=-9.25,bankWidth=2.1;
 const docks=[
   {bank:-60,step:-62.8,edge:-65.6,half:9,dir:-1},
   {bank:-82,step:-79.2,edge:-76.4,half:6.5,dir:1}
 ];
 for(const d of docks)d.stop=(d.step+d.edge)/2;
 const onForedeck=(x,z)=>Math.abs(x)<=spanHalf&&z>=-56.5&&z<=spanEnd;
 // Bound the district by the actual waterfront. In particular the new
 // western car park and the industrial approach can own the adjacent cells.
 function inNorth(x,z){
   if(x< -125||x>=82||z< -132)return false;
   if(x< -83)return z>=-106&&z<=-62||x>=-103&&x<=-90&&z> -62&&z<=-46;
   if(z>=-60)return onForedeck(x,z)||!!shore&&z===-60&&x>=-66&&x<=-61;
   if(z<=-82)return z>=(x< -24?-129:x<53?-132:-117);
   if(x< -21)return z<=-74&&x<=staffEast||x>=-67&&x<=-61&&z<=-68||
       z>=-68&&x>=-67&&x<=-27;
   if(x<=22)return true;
   return x>=46.5&&x<=52.5||x>=54&&x<=80&&z<=-72;
 }
 function southSpan(x,z){return onForedeck(x,z)||z>=-60&&z<=-56.42&&Math.abs(x)<11.32}
 // The two gatehouses now open onto a transfer court. The filling yard
 // sits one road-width farther south than the three production halls.
 const factory=siteFrame(37,11),tanks=siteFrame(37,23);
 const bridgeDeck=[[55,89,-55.5,-49.5],[83,89,-49.5,-44.5],[83,92,-44.5,-38.5]];
 const approach=[],shoulders=[],northLimit=-150,eastLimit=163;
 // Flatten a common landing at the west hoist stairs. The verge rails,
 // support planes and deck drawing all use this same longitudinal section.
 const transfer=[[55,roadY(55)],[58.45,-6.7],[61.4,-6.7],[64,floor]];
 function onApproach(x,z){
   return x>=88&&x<107&&z>=-38.5&&z<=5.4&&approach.some(f=>onSurface(f,x,z));
 }
 function inWorks(x,z){
   if(x<=55||x>eastLimit||z<northLimit||z>32)return false;
   if(z< -117)return x>=93&&(x<=118||x<=157&&z>=-138);
   if(z<=-71)return x>=82&&x<=157;
   if(z<=-44.5&&x>=92&&x<=157)return true;
   if(x<92){
     for(const [l,r,n,s] of bridgeDeck)if(x>=l&&x<=r&&z>=n&&z<=s)return true;
   }
   if(z>=-44.5&&z<=-38.5&&x>=92&&x<=157)return true;
   if(onApproach(x,z))return true;
   if(z< -38.5)return false;
   if(z<=-38)return x>=101&&x<=157;
   if(z<=-23)return x>=101&&(x>=107||z<=-35);
   return x>=107&&x<=149;
 }
 function multilevel(x,z){
   if(x>=82){
     if(onApproach(x,z))return z>=-23;
     x-=factory.ox;
     if(z>=-23){
       z-=tanks.oz;
       return x>=80.5&&x<=100.9&&z>=-42.6&&z<=4.3||
              x>=70&&x<=80.6&&z>=-43&&z<=9;
     }
     z-=factory.oz;
     return x>=79&&x<=109.5&&z>=-110&&z<=-85||
            x>=95.5&&x<=109.5&&z>=-77&&z<=-57;
   }
   return x>=-122.1&&x<=-92.9&&z>=-92.1&&z<=-65.9||
          x>=-125&&x<=-122&&z>=-80.65&&z<=-77.35||
          x>=-101.1&&x<=-90&&z>=-66&&z<=-49.9||
          x>=54&&x<=80&&z>=-102&&z<=-72||
          Math.abs(x)<=24.11&&z>=-132&&z<=-98.7||
          onForedeck(x,z)||Math.abs(x)<=11.33&&z> -98.7&&z< -56.4;
 }
 function level(x,z,y){
   if(!multilevel(x,z))return 1;
   if(x>=82){
     if(onApproach(x,z))return y>=-6.2?2:1;
     x-=factory.ox;z-=z>=-23?tanks.oz:factory.oz;
     const incline=z< -82?x>=95.8&&x<=98.2:z< -46?x<=98.3:x<=79.8||z<=-34.8||z>=-3.5;
     return y>=(incline?-6.2:upper-.13)?2:1;
   }
   if(x< -83){
     const stair=x>=-106.2&&x< -103.4||x>=-92.65&&x<=-90.35&&z>=-62.6&&z<=-56.25;
     return y>=(stair?-6.2:upper-.13)?2:1;
   }
   if(x>=54)return 1;
   const u=Math.abs(x);
   if(z<=-98.7)return y>=-6.21?2:1;
   if(u<=2.81&&z>=-100.25)return y>=upper-.16?2:1;
   if(u<=11.3&&(z>=-87&&z<=-83.8||southSpan(x,z)))return y>=(upper+(z< -60?floor:roadY(x)))*.5?2:1;
   return 1;
 }
 function zone(x,z,y){
   if(inWorks(x,z)){
     const story=level(x,z,y);
     if(onApproach(x,z))return first+25;
     if(x>=92&&x<=102.5&&z>=-69&&z<=-44.5)return first+18;
     if(x<=92)return first+(z<=-71?26:24);
     if(x>149)return first+(z>=-38?21:15);
     x-=factory.ox;z-=z>=-23?tanks.oz:factory.oz;
     if(x<64&&z> -82)return first+24;
     if(x<=79.8&&z>=-34&&(z< -14||y>=upper-.18))return first+25;
     if(x<69.55&&z>=-100.25&&z<=-82)return first+26;
     if(z>=-46)return first+(story===2?23:22);
     if(z>=-80&&z<=-54&&x>=65.5&&x<=109.5)return first+(x<84?18:story===2?20:19);
     if(z>=-110&&z<=-85&&x>=79&&x<=109.5)return first+(story===2?17:16);
     return first+(z< -110||z> -54?21:15);
   }
   if(x< -83){
     const central=x>=-122&&x<=-110&&(z>=-92&&z<=-82||z>=-76&&z<=-66);
     const east=x>=-101&&x<=-93&&(z>=-90&&z<=-82||z>=-76&&z<=-66||z>=-60&&z<=-50);
     return first+(level(x,z,y)===2?5:central||east?4:3);
   }
   if(x< -21&&z> -82)return z>=-68?first+10:firstStaff;
   if(x>=54&&y<floor-.3)return underStaff;
   if(x>=46.5&&x<=52.5&&z>=-84.14)return first+12;
   if(x>=31.45&&x<=55.85&&z>=-94.1)return first+8;
   if(z> -82&&x>53)return first+8;
   if(level(x,z,y)===2)return first+(z< -98.7?11:z< -89.8?14:13);
   if(z> -82)return first+(y< -8.6||Math.abs(x)>3.68?1:0);
   if(z< -99&&Math.abs(x)<=24)return first+2;
   if(x< -24)return z> -96?firstStaff:first+6;
   if(x< -11)return first+6;
   if(x<=11)return first;
   return first+(x<53?7:z< -94?9:8);
 }
 begin('north');
 const art=[],grades=[],flights=[];
 let part='span';
 function block(kind,l,r,n,s,b,h,style){
   const q=solid(kind,l,r,n,s,b,h,style,false);
   q.part=part;art.push(q);return q;
 }
 function slab(l,r,n,s,y,style,visible=true){
   const f=surface(l,r,n,s,y,style,0,'z',false);
   if(visible)art.push({part,kind:'deck',style,x:f.x,z:f.z,w:f.w,d:f.d,base:y-.2,h:y});
   return f;
 }
 const wall=(l,r,n,s,b,h,c='wall')=>block('wall',l,r,n,s,b,h,c);
 const X=(z,l,r,b,h,c)=>wall(l,r,z-.1,z+.1,b,h,c);
 const Z=(x,n,s,b,h,c)=>wall(x-.1,x+.1,n,s,b,h,c);
 const lintel=(l,r,n,s,b,h,c)=>block('beam',l,r,n,s,b,h,c);
 // Use the cushion for the first step. The narrow back still supports
 // a foot and blocks gunfire at the full height of the sofa.
 function sofa(x,z,w,d,b,h,side=-1,draw=true){
   const seat=solid('prop',x-w/2,x+w/2,z-d/2,z+d/2,b,b+.53,'seat',false);
   seat.caseTop=true;
   const edge=z+side*d*.39;
   const back=solid('prop',seat.x1,seat.x2,edge-.105,edge+.105,seat.h,b+h,'seatBack',false);
   back.stand=back.stepOnly=true;
   if(draw)art.push({...seat,h:back.h,part,side});
   return seat;
 }
 // Both ends of a parked vehicle are low enough for a pull-up. Match
 // the real hood and cabin separately, retaining a clear step to the roof.
 function parking(x,z,shuttle=false){
   const w=shuttle?2.06:2.02,d=shuttle?4.52:4.66,style=shuttle?'shuttle':'parked';
   const hood=shuttle?1.02:.98,top=shuttle?1.56:1.52;
   const body=solid('prop',x-w/2,x+w/2,z-d/2,z+d/2,floor,floor+hood,style,false);
   const roof=solid('prop',body.x1,body.x2,body.z1+.9,z+1.2,body.h,floor+top,'carRoof',false);
   body.caseTop=roof.caseTop=true;
   if(!shuttle)art.push({...body,part,h:roof.h,cabin:roof});
 }
 function item(x,z,w,d,b,h,c='crate'){
   if(c==='seat'&&(part==='dorm'||part==='hub'))return sofa(x,z,w,d,b,h);
   const q=block('prop',x-w/2,x+w/2,z-d/2,z+d/2,b,b+h,c);
   if(['bed','bench','desk','bales','trunk','rock','rim','seat','cart','hub'].includes(c))q.caseTop=true;
   if(part==='hub'&&['dispatch','counter','planter'].includes(c))q.caseTop=true;
   if(c==='rim'&&part!=='dorm'&&part!=='span'&&!(part==='westLink'&&x< -35&&z< -65)){
     const stem=solid('prop',x-.18,x+.18,z-.18,z+.18,q.h,q.h+4.3,'tree',false);
     stem.rounding=.18;
   }
   return q;
 }
 const rail=(l,r,n,s,b,c='guard')=>Object.assign(block('prop',l,r,n,s,b,b+1.07,c),{rail:true});
 const pack=(x,z,w,d,h=1.13,b=floor)=>item(x,z,w,d,b,h);
 function rise(l,r,n,s,a,b){
   const f=surface(l,r,n,s,a,'grade',b-a,'z',false);
   grades.push({...f,part});
   // Match the ray mesh of the existing forecourt slope.
   const dz=(s-n)/24;
   for(let i=0;i<24;i++){
     const y=a+(b-a)*(i+.5)/24;
     solid('deck',l,r,n+dz*i,n+dz*(i+1),y-.24,y,'grade',false);
   }
 }
 function steps(l,r,n,s,a,b,count,railHalf=.045){
   flight(l,r,n,s,a,b,count,'z','northStep',false);
   flights.push({part,l,r,n,s,a,b,count});
   // A solid skirt on each rise prevents movement into the closed stringer.
   // On top, the shared continuous floor takes priority over the risers.
   const dz=(s-n)/count;
   for(let i=0;i<count;i++){
     const h=a+(b-a)*(i+.5)/count;
     for(const x of [l,r]){
       const rail=solid('prop',x-railHalf,x+railHalf,n+i*dz,n+(i+1)*dz,Math.min(a,b),h+1.04,'banister',false);
       rail.rail=true;
     }
   }
 }
 // Local room plans include hand-placed fixtures. Translate every operation
 // once, before objects enter the shared ray, floor and collision indices.
 const parcels={hut:siteFrame(-9,0),staff:siteFrame(18,0),dorm:siteFrame(-70,20)};
 function parcel({ox:dx,oz:dz}){
   const rect=(fn,k=0)=>(...a)=>{
     a[k]+=dx;a[k+1]+=dx;a[k+2]+=dz;a[k+3]+=dz;
     return fn(...a);
   };
   const anchor=fn=>(x,z,...a)=>fn(x+dx,z+dz,...a);
   return {solid:rect(solid,1),block:rect(block,1),slab:rect(slab),steps:rect(steps),
     wall:rect(wall),rail:rect(rail),lintel:rect(lintel),item:anchor(item),pack:anchor(pack),
     sofa:anchor(sofa),parking:anchor(parking),
     X:(z,l,r,...a)=>X(z+dz,l+dx,r+dx,...a),Z:(x,n,s,...a)=>Z(x+dx,n+dz,s+dz,...a)};
 }
 // The upper passenger bridge has transverse stairs at both landings.
 // Real sloping support and solid riser skirts share the same dimensions.
 function northBridgeFlight(sign,edgeX,z1,z2,lowEnd,count,paint){
   const a=2.75*sign,b=edgeX*sign,t=(b-a)/count;
   const stairs=flight(Math.min(a,b),Math.max(a,b),z1,z2,sign<0?lowEnd:upper,sign<0?upper:lowEnd,count,'x','northStep',false);
   // On the plaza the continuous road also runs below the solid risers.
   // Only the treads are playable inside the footprint.
   if(z1> -60){stairs.closed=true;stairs.closedTo=upper}
   const floorAt=x=>z1> -60?roadY(x):floor;
   for(let i=0;i<count;i++){
     const x=a+t*(i+.5),h=upper+(lowEnd-upper)*(i+.5)/count;
     for(const z of [z1,z2]){
       const q=solid('prop',x-Math.abs(t)/2,x+Math.abs(t)/2,z-.047,z+.047,floorAt(x)-.18,h+1.03,'banister',false);
       q.rail=true;
     }
   }
   solid('wall',a-.03,a+.03,z1,z2,floorAt(a)-.07,upper-.37,'pier',false);
 }
 // No ground-level crossing. Each stair stops on its own bank, with a
 // clear boarding lane below the bridge. The water is never a floor.
 for(const {bank,step,edge,half,dir,stop} of docks){
   const south=dir<0,n=Math.min(bank,step),s=Math.max(bank,step);
   steps(-bankWidth,bankWidth,n,s,south?landing:floor,south?floor:landing,8);
   slab(-half,half,Math.min(step,edge),Math.max(step,edge),landing,'boarding');
   for(const f of [-1,1]){
     const side=(a,b)=>f<0?[-b,-a]:[a,b];
     slab(...side(bankWidth,half),n,s,landing,'boarding');
     rail(...side(half-.105,half),Math.min(bank,edge),Math.max(bank,edge),landing);
     rail(...side(1.34,half-.1),edge-dir*.13-.05,edge-dir*.13+.05,landing);
     // The bridge rests on shore piers, leaving the entire channel open.
     item(2.58*f,bank+dir*1.62,.62,.92,landing,upper-landing-.2,'pier');
     solid('prop',...side(1.28,1.44),stop-.105,stop+.105,landing,landing+2.98,'rig',false);
     if(!south){
       rail(...side(bankWidth,f<0?21:22),-82.135,-82.035,floor);
       X(-82,...side(bankWidth,f<0?21:22),-12.2,floor-.035,'pier');
       item(2.19*f,-85.37,.58,1.1,floor,3.4,'pier');
     }
   }
   solid('beam',-1.46,1.46,stop-.14,stop+.14,landing+2.78,landing+3.02,'rig',false);
 }
 // Match the sloping plaza retaining wall, leaving the stairs open.
 X(-60,-21,-17,-12.2,low,'pier');
 for(const l of [-17,7])for(let x=l;x<l+10;x+=2)X(-60,x,x+2,-12.2,roadY(x+1)-.4,'pier');
 for(const [l,r] of [[-7,-bankWidth],[bankWidth,7]])X(-60,l,r,-12.2,floor-.04,'pier');
 X(-60,17,22,-12.2,high,'pier');
 for(const f of [-1,1])item(f*5.55,-61.11,4.43,1.29,landing,.84,'rim');
 pack(7.63,-64.02,1.42,1.2,1.03,landing);
 pack(-5.32,-78.46,1.2,1.23,.95,landing);
 // The copper-coloured cable terminal has an open stairhead across
 // both sides. The through deck starts at the south edge of that landing.
 slab(-spanHalf,spanHalf,-89.75,spanStart,upper,'gallery');
 slab(-spanHalf,spanHalf,spanStart,-60.1,upper,'track');
 for(const f of [-1,1]){
   const x=f*2.719;
   for(const [n,s] of [[-89.75,-87],[spanStart,-60.1],[-56.5,spanEnd]]){
     const b=solid('prop',x-.049,x+.049,n,s,upper,upper+1.04,'guard',false);
     b.rail=true;
   }
   northBridgeFlight(f,11,-87,-83.8,floor,21,0x89283e);
 }
 // Alternating freight creates angled cover without sealing either level.
 pack(1.75,-80.43,1.61,1.67,1.69,upper);
 pack(1.95,-82.015,1.15,1.31,.85,upper);
 pack(-1.79,-66.64,1.68,2.12,1.36,upper);
 pack(-2.06,-66.73,1.16,1.41,1.11,upper+1.36);
 pack(-1.53,-68.41,1.11,1.24,.85,upper);
 solid('deck',-3.38,3.38,-81.18,-63.58,upper+3.86,upper+4.11,'cap',false);
 // Both lines have the same bidirectional control. Heights, graphics and
 // network validation are derived from their own end stops and curvature.
 function spanCable(n,s,y,duration,bow,river=false){
   return {
     x:0,n,s,y,duration,river,
     near(p){
       if(Math.abs(p.y-y)>(river?.04:.11)||Math.abs(p.x)>.99)return 0;
       if(Math.hypot(p.x,p.z-this.n)<1.91)return -1;
       return Math.hypot(p.x,p.z-this.s)<1.91?1:0;
     },
     mount(p,dir){
       const target=dir<0?this.n:this.s;
       p.ride={crossing:true,river,dir,time:dir<0?this.duration:0,
         anchor:target,dx:p.x,dz:p.z-target,join:Math.hypot(p.x,p.z-target)/4.6};
       p.ride.span=p.ride.join;
       p.prone=p.onGround=false;p.peek=null;p.vx=p.vy=p.vz=0;
     },
     lift(t){return bow*(4*t*(1-t))},
     contains(x,h,z){
       if(Math.abs(x)>.025||z<this.n-.01||z>this.s+.01)return false;
       return Math.abs(h-y-this.lift((this.s-z)/(this.s-this.n)))<.034;
     },
     advance(p,dt){
       const r=p.ride;
       p.vx=p.vy=p.vz=0;p.onGround=false;
       if(r.join>0){
         const part=Math.min(dt,r.join);
         r.join-=part;dt-=part;
         const u=r.join/r.span;
         p.x=r.dx*u;p.z=r.anchor+r.dz*u;
         if(!dt)return;
       }
       r.time=Math.min(this.duration,Math.max(0,r.time+dt*r.dir));
       const t=r.time/this.duration;
       p.x=this.x;p.z=this.s+(this.n-this.s)*t;p.y=y+this.lift(t);
       if(r.time===0||r.time===this.duration){p.ride=null;p.onGround=true}
     }
   };
 }
 const cable=spanCable(-100.2,-88,upper,2.15,1.04);
 const river=spanCable(docks[1].stop,docks[0].stop,landing,2.55,-.32,true);
 const lineAt=z=>z< -82?cable:river;
 part='span';
 slab(-spanHalf,spanHalf,-60.1,spanEnd,upper,'track');
 // Flush pedestrian paving carries the original lower route right
 // through the bridge's two-level spatial cell on the plaza.
 slab(-spanHalf,spanHalf,-56.5,spanEnd,floor,'apron',false);
 rail(-spanHalf,spanHalf,spanEnd-.1,spanEnd,upper,'parapet');
 for(const dir of [-1,1]){
   northBridgeFlight(dir,11.25,-59.85,-56.5,roadY(dir*11.25),22,0x8c3342);
   solid('prop',dir*2.37-.19,dir*2.37+.19,-58.57,-58.03,floor,-5.82,'pier',false);
   const x=dir*4.29;
   X(-60,x-.65,x+.65,floor-.11,floor+1.06,'pier');
   for(const [z,ext] of [[-89.71,2.75],[-98.79,8.65]]){
     const [l,r]=dir>0?[1.05,ext]:[-ext,-1.05];
     rail(l,r,z-.04,z+.04,upper);
     item(1.025*dir,z,.13,.16,upper,2.84,'rig');
   }
 }
 // The footbridge at Staff 01 meets a low quay behind the two lookout
 // buildings. A second gate to the plaza avoids a long detour around them.
 part='westLink';
 // Continue the waterside deck east to the end of the staff parcel.
 // The former edge at x=-56 is level with the road, with no rail across it.
 slab(-83,staffEast,-82,-74,floor,'apron');
 for(const [l,r] of [[-83,-67],[-61,staffEast]])X(-74.1,l,r,-12.2,floor-.035,'pier');
 Z(staffEast-.1,-82,-74.2,-12.2,floor-.035,'pier');
 for(const [l,r] of [[-83,-67],[-61,-55.97],[-51.35,staffEast]])rail(l,r,-74.12,-74.01,floor);
 X(-74.1,-55.97,-51.35,floor,floor+1.86,'perimeter');
 // Staff 01 opens across the head of the ramp. The reader on the return
 // side follows the ramp down to the low quay.
 const firstDoor=solid('wall',-67,-61,-74.75,-74.55,floor,floor+3.34,'shutter',false);
 const staffOne=cardGate('一号员工通道','员工通道卡',[firstDoor],(x,y,z)=>{
   const h=floor-Math.max(0,z+74)*2.6/6;
   return x>=-67&&x<=-61&&Math.abs(z+74.65)<=2.35&&y>=h-.09&&y<=h+1.09;
 });
 for(const [l,r] of [[-70.25,-67],[-61,-57.75]])X(-74.65,l,r,floor,floor+3.78,'perimeter');
 solid('beam',-67,-61,-74.99,-74.31,floor+3.34,floor+4.2,'rig',false);
 rail(staffEast-.1,staffEast,-82,-74,floor);
 rise(-67,-61,-74,-68,floor,low);
 slab(-67,-27,-68,-60,low,'quay');
 for(const x of [-67,-61]){
   for(let j=0;j<12;j++){
     const z=-74+j*.5,h=floor-(j+.5)*2.6/12;
     solid('prop',x-.055,x+.055,z,z+.5,h-.36,h+1.04,'banister',false).rail=true;
   }
 }
 rail(-61,-27,-68,-67.88,low);
 rail(-67,-66.88,-68,-60,low);
 rail(-27.12,-27,-68,-60,low);
 if(shore){
   // The southern crossing shares its full 5 m mouth with the low quay.
   // Keep both signposts outside that mouth, clear of the walking plane.
   for(const [l,r] of [[-67,-66],[-61,-53]])X(-60,l,r,low-.16,low+1.28,'perimeter');
   for(const x of [-66.33,-60.67])item(x,-60.39,.242,.242,low,4.198,'rig');
   solid('beam',-66.465,-60.535,-60.514,-60.266,-7.338,-6.402,'rig',false);
 }else X(-60,-67,-53,low-.16,low+1.28,'perimeter');
 solid('prop',-32.33,-32.13,-61.845,-61.555,low,-6.71,'rig',false);
 item(-76.4,-78.2,5.63,2.28,floor,.82,'rim');
 item(-58.32,-78.83,2.7,3.1,floor,.84,'rim');
 for(const x of [-70.37,-59.43])item(x,-81.41,.32,.32,floor,5.68,'rig');
 for(const x of [-57,-49.26]){
   item(x,-67.68,.32,.32,low,5.92,'rig');
   item(x,-61.12,.31,.31,low,4.51,'rig');
 }
 item(-58.87,-63.02,3.5,.86,low,.56,'bench');
 item(-46.86,-66.37,2.06,1.96,low,.74,'rim');
 pack(-31.91,-63.8,1.71,2.25,1.19,low);
 pack(-36.11,-66.9,1.65,1.34,1.17,low);
 pack(-68.54,-75.86,1.77,1.52,1.21);
 // Staff 02. Only the inside face of the east door has a reader.
 // Both shutters wind into the header. Raising the same boxes in place
 // preserves the spatial indices for walking, leaning and line of fire.
 function createStaffGate(){
   const hut=parcels.hut,x=hut.X(54,-86.7),z=-86.7;
   const reader={x:x-.2,y:floor+1.46,z:z-1.8};
   const doors=[
     solid('wall',x-.079,x+.079,z-1.45,z+1.45,floor,floor+2.84,'shutter',false),
     solid('wall',46.5,52.5,-60.089,-59.911,high,high+3.24,'shutter',false)
   ];
   function near(xp,y,zp){
     return y>=floor-.05&&y<floor+1.1&&xp<=x-.1&&xp>=x-2.24&&
       zp>=reader.z-.44&&zp<=z+1.31;
   }
   function contains(u,y,v){
     return y>=floor-.09&&(v>=-91.8&&v<=-82&&u>x&&u<55.75||v> -82&&v< -60&&u>=46.5&&u<=52.5);
   }
   return Object.assign(cardGate('二员黄管通道','员工通道卡',doors,near,530),{reader,contains});
 }
 const staffGate=createStaffGate();
 // The vertical elbows start inside a fenced service court, not on the
 // public quay. A blue pallet and a taller case give two real handholds.
 part='eastLink';
 const wallTop=floor+4.45;
 X(-91.8,45,55.75,floor,wallTop,'perimeter');
 Z(55.75,-91.8,-82,floor,wallTop,'perimeter');
 Z(45,-83.65,-82,floor,wallTop,'perimeter');
 for(const [l,r] of [[45,46.5],[52.5,55.75]])X(-82,l,r,floor,floor+1.82,'meshFence');
 X(-82,46.5,52.5,-12.2,floor-.035,'pier');
 pack(53.74,-85.52,1.94,1.4,1.14).staffStep=true;
 pack(53.72,-83.53,2.36,2.57,2.15).staffStep=true;
 // A single crown on all four cylinders avoids catching feet on the collars.
 const bend=solid('prop',46.5,52.5,-84.14,-82,floor,high,'elbows',false);
 bend.caseTop=true;
 slab(46.5,52.5,-82,-60,high,'pipes',false);
 lintel(46.4,52.6,-60.19,-59.81,high+3.24,high+4.36,'hubWall');
 for(const x of [46.4,52.6])Z(x,-60.18,-59.82,high,high+4.36,'hubWall');
 // Sand, hit traces and footsteps all sample the same two triangles per cell.
 // The upper eastern exit is flush with a drift falling to the freight lot.
 const banks=[];
 function sand(l,r,n,s,hills){
   const v=surface(l,r,n,s,floor,'sand',0,'z',false);
   const rows=s-n,cols=r-l,W=cols+1,H=new Float32Array(W*(rows+1));
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
     const x=l+i,z=n+j;
     if(x>=24)H[j*W+i]=Math.max(0,Math.min(1,(42-x)/16,(-114-z)/8))*(upper-floor);
     for(const [u,m,w,d,h] of hills){
       const px=x-u,pz=z-m;
       const v=Math.max(0,1-((px+pz*.19)/w)**2-(pz/d)**2);
       H[j*W+i]=Math.max(H[j*W+i],v*v*h);
     }
   }
   // Shared base deck catches straight downward shots through flat cells.
   // Each raised cell bounds just two planes in the existing ray index.
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
     const at=j*W+i,A=H[at],B=H[at+1],C=H[at+W],D=H[at+W+1],peak=Math.max(A,B,C,D);
     if(!peak)continue;
     const q=solid('deck',l+i,l+i+1,n+j,n+j+1,floor,floor+peak,'dune',false);
     q.bank=[floor+A,B-A,C-A,floor+B+C-D,D-C,D-B];
   }
   v.elevation=(x,z)=>{
     const i=Math.min(cols-1,Math.max(0,Math.floor(x-l))),j=Math.min(rows-1,Math.max(0,Math.floor(z-n)));
     const at=j*W+i,dx=x-l-i,dz=z-n-j;
     return floor+(dx+dz<=1?H[at]*(1-dx-dz)+H[at+1]*dx+H[at+W]*dz:
       H[at+W+1]*(dx+dz-1)+H[at+1]*(1-dz)+H[at+W]*(1-dx));
   };
   art.push({part,kind:'deck',style:'sand',x:v.x,z:v.z,w:r-l,d:s-n,base:floor-.2,h:floor,H});
   banks.push(v);
 }
 function sandY(x,z){
   const v=banks.find(q=>x>=q.l&&x<=q.r&&z>=q.n&&z<=q.s);
   return v?v.elevation(x,z):floor;
 }
 part='sand';
 sand(-83,-24,-129,-82,[
   [-74.5,-118,8.2,8.8,2.17],[-63.55,-106.25,8.13,7.6,1.82],[-54.4,-122,6.5,6.8,1.84],
   [-38.75,-111.25,10.13,6.49,1.43],[-29.88,-122.5,5.4,5.4,1.27],[-30.4,-86.43,5.82,3.46,.73]
 ]);
 sand(24,53,-132,-82,[
   [30.45,-110.26,5.94,5.32,1.42],[44.38,-121.9,6.2,8.35,2.11],
   [27.6,-86.26,3.57,3.78,.82]
 ]);
 slab(-24,24,-102,-82,floor,'apron');
 X(-129,-83,-24,floor,floor+5.25,'perimeter');
 Z(-83,-129,-106,floor,floor+4.96,'perimeter');
 Z(-24,-132,-129,floor,floor+5.52,'perimeter');
 X(-132,24,53,floor,floor+7.06,'perimeter');
 Z(53,-132,-117,floor,floor+5.59,'perimeter');
 X(-117,53,82,floor,floor+5.32,'perimeter');
 // The two banks part at the central crossing. Low barriers at the
 // approaches keep the stairs, zipline and shore paths in sight.
 for(const [l,r] of [[staffEast,-21],[22,45],[55.75,56],[58.5,76],[79,82]]){
   rail(l,r,-82.135,-82.035,floor,'guard');
   if(r<=56||l>=79)X(-82,l,r,-12.2,floor-.035,'pier');
 }
 for(const [l,r] of [[-39.1,-35.4],[-26.98,-24.25],[22,25.5],[30.6,34.84],[40.2,44.89]])
   X(-81.93,l,r,floor,floor+1.86,'perimeter');
 // Containers, palms and shuttered checkpoints alternate with forked
 // approaches to the western dwellings and eastern security building.
 for(const [x,z,w,d,t,c] of [
   [-79.04,-90.5,2.46,5.32,2.55,'container'],[-72.24,-86.15,3.4,1.87,1.06,'bales'],
   [-65.29,-96.01,5.18,1.66,.75,'rim'],[-58.32,-86.11,2.68,1.82,1.11,'crate'],
   [-47.17,-87.63,4.61,1.27,1.15,'bales'],[-43.18,-98.77,2.36,6.03,2.5,'container'],
   [-32.82,-85.75,1.84,2.05,1.52,'crate'],[-32.04,-101.07,3.9,1.84,1.42,'rock'],
   [-78.95,-111.5,4.54,5.73,2.16,'rock'],[-67.62,-115.37,4.51,4.89,1.88,'rock'],
   [-58.53,-125.8,3.57,2.63,1.28,'rock'],[-52.36,-108,3.65,4.78,1.79,'rock'],
   [-40.54,-120.47,6.74,2.73,1.75,'rock'],[-29.68,-115.34,2.73,1.39,1.11,'bales'],
   [-19.6,-88.6,3.7,2.12,.84,'rim'],[-12.53,-96.56,2.2,3.6,1.34,'crate'],
   [15.46,-86,3.25,1.64,.72,'rim'],[17.67,-94.62,4.14,1.49,1.29,'bales'],
   [20.5,-89.1,2.28,1.74,1.56,'crate'],[12.58,-94.33,1.1,4.32,1.53,'break'],
   [36.53,-128.03,7.08,2.61,2.42,'container'],[31.37,-120.57,2.34,5.29,1.85,'container'],
   [42.12,-116.05,5.9,2.41,2.32,'container'],[46.96,-125.62,3.76,2.53,1.28,'rock'],
   [50.94,-119.71,2.9,4.69,2.19,'rock'],[35.08,-111.05,3.98,2.41,1.01,'rock'],
   [27.57,-103.39,2.85,2.34,1.12,'crate'],[43.62,-103.29,2.17,4.25,.74,'rim'],
   [27.57,-103.39,2.85,2.34,1.12,'crate'],[61.7,-91.65,5.76,2.47,2.6,'container'],[30.24,-85.63,2.12,1.74,1.3,'crate'],
   [70.81,-85.8,4.21,1.27,.93,'bales'],[50.17,-98.71,2.57,1.88,1.55,'crate']
 ]){
   const peak=sandY(x,z)+t;
   // Planters sit on the level apron. Their buried trim used to put the
   // take-off surface below the floor used by the room's jump check.
   const base=c==='container'||c==='rock'?floor-.08:Math.max(c==='rim'?floor:floor-.09,peak-t-.49);
   if(c==='container'||c==='rim'){item(x,z,w,d,base,peak-base,c);continue}
   // Keep the exposed top eligible as a take-off surface on both sides
   // of the dune. A foundation buried below the sand is never a handhold.
   // The rock ring starts half a segment away from the axes. Use its
   // physical radius before the small per-vertex variations in dune().
   const radius=c==='rock'?.491*Math.cos(Math.PI/16)**.46:.5;
   const lip=peak-.74,u=w*radius,v=d*radius;
   const foot=solid('prop',x-u,x+u,z-v,z+v,base,lip,'sandFoot',false);
   const cap=solid('prop',foot.x1,foot.x2,foot.z1,foot.z2,lip,peak,c,false);
   foot.stand=foot.noPull=true;cap.caseTop=true;
   if(c==='rock')foot.rounding=cap.rounding=.14*Math.min(w,d);
   art.push({...cap,part,base,w,d,x1:x-w/2,x2:x+w/2,z1:z-d/2,z2:z+d/2});
 }
 for(const [x,z] of [[-74,-101.1],[-74.43,-120.1],[-51.3,-116.77],[-49.4,-103.6],
   [-39.81,-101.8],[-29.56,-109.01],[-17.1,-100.62],
   [47.3,-114.8],[29.47,-112.39],[39.03,-109.09],[29,-87.05]])
   item(x,z,.48,.48,sandY(x,z)-.04,5.36,'palmStem');
 // Triangular shade spans and a staggered row of park-and-ride vehicles.
 for(const [x,z] of [[-69.04,-101.06],[-51.9,-101.62],[-68.54,-111.2],[-58.93,-119.07],[-49.44,-110.1],
   [-82.24,-106.6],[-77.28,-99.1],[-75.63,-113.61],[-67.83,-124.8],[-53.22,-125.1],
   [-47.29,-120.36],[-47.11,-100.03],[-72.75,-97.52]])
   item(x,z,.24,.24,sandY(x,z),5.03,'rig');
 for(const [x,z] of [[-58.1,-96.8],[-32.78,-96.8],[43.12,-96.8],[49.1,-107.66]]){
   parking(x,z);
 }
 // A glazed guard post faces the turn out of the west dorms.
 for(const z of [-94.33,-87.75])X(z,-70.5,-65.5,floor,-4.89,'boothGlass');
 for(const x of [-70.5,-65.5]){
   for(const [a,b] of [[-94.33,-92.17],[-89.91,-87.75]])Z(x,a,b,floor,-4.89,'booth');
   lintel(x-.1,x+.1,-92.17,-89.91,-5.41,-4.89,'booth');
 }
 block('deck',-70.92,-65.08,-94.64,-87.46,-4.89,-4.57,'visor');
 item(-68,-88.52,3.1,1.02,floor,.92,'desk');
 // Both transverse stairs share the front atrium. Exterior steps end
 // at the taxi level and the zipline lands directly on the upper porch.
 part='hub';
 const hubRoof=-.44;
 const middle=(floor+upper)/2;
 {
   const cap='cap',porch='gallery';
   // The side galleries overlook two open wells, with pairs of returning
   // stair flights and a walk-through centre aisle below the bridge desk.
   slab(-24,24,-132,-116,floor,'apron');
   slab(-24,24,-109,-102,floor,'apron');
   for(const [a,b] of [[-24,-17.2],[-12.2,12.2],[17.2,24]])slab(a,b,-116,-109,floor,'apron');
   slab(-24,24,-132,-116,upper,porch);
   slab(-24,24,-109,-102,upper,porch);
   for(const [a,b] of [[-24,-17.2],[-5.35,5.35],[17.2,24]])slab(a,b,-116,-109,upper,porch);
   slab(-8.65,8.65,-102,-98.75,upper,porch);
   X(-132,-24,24,floor,hubRoof,'plaster');
   for(const f of [-1,1]){
     const pair=(l,r)=>f>0?[l,r]:[-r,-l];
     const col=(x,n,s,b,h,c)=>Z(x*f,n,s,b,h,c);
     const span=(z,l,r,b,h,c)=>X(z,...pair(l,r),b,h,c);
     steps(...pair(12.2,14.7),-113.4,-109,middle,floor,11);
     steps(...pair(14.7,17.2),-113.4,-109,middle,upper,11);
     slab(...pair(12.2,17.2),-116,-113.4,middle,porch);
     span(-116,12.2,17.2,floor,hubRoof,'plaster');
     // Keep both landing faces flush with the 45 mm banister line.
     // The old wall ends projected 55 mm into the two outer treads.
     wall(...pair(12.1,12.245),-116,-113.4,floor,middle+.94,'pier').rail=true;
     wall(...pair(17.155,17.3),-116,-109,floor,upper-.16,'plaster');
     span(-109,14.7,17.2,floor,upper-.19,'plaster');
     rail(...pair(5.35,12.2),-116.078,-115.99,upper,'balcony');
     rail(...pair(5.35,14.7),-109.014,-108.926,upper,'balcony');
     rail(...pair(5.32,5.41),-116,-109,upper,'balcony');
     rail(...pair(17.16,17.25),-116,-109,upper,'balcony');
     // The front facing is interrupted at each storey by an independent gate.
     for(const [a,b] of [[floor,upper-.2],[upper,hubRoof]]){
       span(-102,2.72,10.1,a,b,'glass');
       span(-102,10.1,12.1,a,b,'plaster');
       span(-102,12.1,21.2,a,b,'glass');
       span(-102,21.2,24,a,b,'plaster');
       col(24,-109,-102,a,b,'plaster');
       col(24,-120,-112.61,a,b,'plaster');
       if(a===floor){
         col(24,-132,-120,a,b,'plaster');
         lintel(f*24-.1,f*24+.1,-112.61,-109,a+2.83,b,'hubWall');
       }else{
         col(24,-112.61,-109,a,b,'glass');
         col(24,-122.4,-120,a,b,'plaster');
         col(24,-132,-126,a,b,'plaster');
         if(f>0)lintel(23.9,24.1,-126,-122.4,a+2.78,b,'hubWall');
         else col(24,-126,-122.4,a,b,'glass');
       }
     }
     rail(...pair(8.57,8.66),-102,-98.8,upper);
     item(f*5.34,-100.04,.59,.88,floor,3.4,'pier');
     // The rear wall of the dispatch desk doubles as an observation wall.
     col(10.2,-132,-126.02,upper,hubRoof,'glass');
     col(10.2,-122.98,-116,upper,hubRoof,'timber');
     lintel(f*10.2-.1,f*10.2+.1,-126.02,-122.98,upper+2.79,hubRoof,'hubWall');
     span(-116,3.06,10.2,upper,hubRoof,'glass');
     span(-116,10.2,12.2,upper,hubRoof,'plaster');
     col(10.2,-132,-124.3,floor,upper-.2,'plaster');
     col(10.2,-121.15,-116,floor,upper-.2,'glass');
     span(-116,3.06,10.2,floor,upper-.2,'timber');
     span(-116,10.2,12.2,floor,upper-.2,'plaster');
     // Round terminal benches below and workstations above the open atrium.
     for(const z of [-119.65,-127.48]){
       item(f*5.74,z,5.67,1.33,upper,.86,'dispatch');
       item(f*5.62,z,5.22,1.25,floor,.88,'desk');
     }
     item(f*19.71,-129.84,4.43,1.12,upper,.93,'seat');
     item(f*19.71,-127.9,2.85,1.01,upper,.48,'desk');
     item(f*19.88,-120.01,4.39,1.1,upper,.91,'seat');
     item(f*23.24,-117.52,1.08,1.43,upper,2.23,'vending');
     item(f*20.04,-118.98,4.93,1.21,floor,.85,'desk');
     item(f*14.27,-129.34,4.29,1.08,floor,.95,'seat');
     for(const b of [floor,upper]){
       item(f*6.65,-106.16,2.97,1.06,b,.9,'seat');
       item(f*22.39,-104.06,1.46,1.36,b,.75,'planter');
       item(f*22.73,-129.47,1.12,1.06,b,.71,'planter');
       item(f*11.11,-104.08,.58,.69,b,3.4,'pillar');
     }
     item(f*7.74,-114.44,4.71,.92,floor,.68,'planter');
     item(f*10.59,-110.96,1.36,1.41,floor,.83,'planter');
     item(f*4.02,-119.72,2.08,.48,upper+.86,.58,'monitor');
     item(f*4.02,-127.49,2.08,.48,upper+.86,.58,'monitor');
   }
   lintel(-2.72,2.72,-102.1,-101.9,floor+2.85,upper-.2,'hubWall');
   lintel(-2.72,2.72,-102.1,-101.9,upper+2.94,hubRoof,'hubWall');
   lintel(-3.06,3.06,-116.1,-115.9,floor+2.77,upper-.2,'hubWall');
   lintel(-3.06,3.06,-116.1,-115.9,upper+2.77,hubRoof,'hubWall');
   item(0,-108.21,4.79,1.05,upper,1.04,'counter');
   X(-110.32,-2.44,2.44,upper,hubRoof,'plaster');
   item(0,-112.32,4.6,1.08,floor,1.02,'counter');
   X(-114.39,-2.41,2.41,floor,upper-.2,'plaster');
   // The rear plant block backs onto the cliff, beyond the dispatch
   // wall. Cantilevered roof returns shelter both side arrivals, leaving
   // the sand paths and the upper east doorway clear beneath them.
   block('deck',-24.34,24.34,-136.2,-101.69,hubRoof,hubRoof+.33,cap);
   wall(-23.96,23.96,-136,-132.1,floor-.94,hubRoof,'hubWall');
   for(const f of [-1,1]){
     const [a,b]=f<0?[-28,-24.34]:[24.34,28.4];
     block('deck',a,b,-130.6,-121.1,hubRoof,hubRoof+.33,cap);
   }
 }
 for(const x of [-7.24,7.24])item(x,-90.8,2.25,3.74,floor,.78,'rim');
 pack(-4.18,-89.71,2.19,1.67,1.08);
 pack(-4.53,-89.67,1.43,1.59,1.02,floor+1.08);
 pack(6.23,-97.73,2.04,1.66,1.13);
 // Vehicle's collision volume follows the lower bonnet and the cabin;
 // no full-height box covers the hood or the foot clearance at the back.
 // Both exposed ends must take a 36 cm foot after the 46.5 cm pull.
 // Two short steps follow the windscreen without shrinking the body.
 for(const [l,r,y,h] of [[.37,4.94,0,.97],[1.24,4.04,.97,1.27],[1.53,3.43,1.27,1.52]]){
   const b=solid('prop',l,r,-97.07,-95.16,floor+y,floor+h,'taxi',false);
   b.caseTop=true;
 }
 // Keep the axis of the lower path clear between the two upper landings.
 for(const x of [-5.29,-2.46,2.46,5.29]){
   const q=item(x,-91.28,.714,.714,floor,.805,'bollard');
   q.rounding=.357;q.caseTop=true;
 }
 // Staff 02 has an open waterside undercroft. Stairs reach it from
 // either end of the quay and from the far lawn behind the loading bays.
 part='staff';
 slab(53,73,-117,-82,floor,'industrial');
 slab(76,82,-117,-82,floor,'industrial');
 slab(73,76,-117,-103,floor,'industrial');
 slab(73,76,-96.5,-82,floor,'industrial');
 // Match the .207 m cheeks from the first tread. Otherwise a player
 // grazing the rail walks inside the pier as the floor drops below it.
 steps(73,76,-103,-96.5,floor,low,16,.102);
 rail(73,76,-96.51,-96.39,floor);
 for(const x of [73,76])Z(x,-103,-96.5,low,floor-.2,'pier');
 X(-103,73,76,low,floor-.2,'pier');
 slab(59,73,-96.5,-82,low,'quay');
 slab(73,76,-96.5,-82,low,'quay');
 X(-96.5,59,73,low,floor,'pier');
 Z(59,-96.5,-82,low,floor,'pier');
 Z(76,-96.5,-82,low,floor,'pier');
 for(const [a,b] of [[59,63.5],[69.4,76]])X(-82,a,b,low,floor,'pier');
 for(const [a,b] of [[59,61.41],[64.68,70.62],[73.77,76]])X(-89.52,a,b,low,floor,'hubWall');
 for(const [x,z,w,d,h] of [[61.54,-86.96,1.44,2.06,.98],[71.95,-85.37,2.23,1.59,1.12],
      [69.44,-94.51,3.08,.97,1.36],[60.93,-94.1,1.54,2.48,1.12]])pack(x,z,w,d,h,low);
 slab(54,80,-75.5,-72,low,'quay');
 for(const [l,r] of [[54,56],[58.5,76],[79,80]])slab(l,r,-82,-75.5,low,'quay');
 for(const [l,r] of [[56,58.5],[76,79]])steps(l,r,-82,-75.5,floor,low,16);
 for(const [a,b] of [[54,56],[58.5,59],[79,80]])X(-82,a,b,low,floor,'pier');
 for(const x of [54,80])rail(x-.045,x+.045,-82,-72,low);
 rail(54,80,-72.12,-72,low);
 pack(60.64,-76.71,2.88,1.87,1.17,low);
 pack(70.13,-73.11,2.44,1.67,.91,low);
 item(71.18,-80.05,1.61,3.59,low,1.22,'bales');
 // A planted verge between the loading yard and the industrial gate.
 for(const [z,d] of [[-110.63,10.91],[-92.12,3.45]]){
   item(78.37,z,2.47,d,floor,.59,'rim');
 }
 pack(76.05,-84.34,1.27,1.38,1.18);
 pack(76.05,-84.34,.8,1.14,.61,floor+1.18).rampFloor=low;
 {
   const {block,X,Z,item,wall,lintel,pack}=parcel(parcels.hut);
   const top=floor+4.05;
   const rack=(x,z,w,d)=>Object.assign(item(x,z,w,d,floor,2.45,'rig'),{staffRack:true});
   const cabinet=(x,z,w,d,h)=>Object.assign(item(x,z,w,d,floor,h,'rig'),{staffBox:true,caseTop:true});
   const storeWall=(l,r,n,s)=>wall(l,r,n,s,floor,top,'hubWall');
   const z=-94;
   for(const [l,r] of [[40.5,48.15],[50.85,54.1]])storeWall(l,r,z-.1,z+.1);
   lintel(48.15,50.85,z-.1,z+.1,floor+2.84,top,'hubWall');
   storeWall(40.5,54.1,-83.75,-83.55);
   for(const [n,s] of [[-94,-89.9],[-87,-83.65]])storeWall(40.5,40.7,n,s);
   lintel(40.5,40.7,-89.9,-87,floor+2.84,top,'hubWall');
   for(const [n,s] of [[-94,-88.15],[-85.25,-83.65]])storeWall(53.9,54.1,n,s);
   lintel(53.9,54.1,-88.15,-85.25,floor+2.84,top,'hubWall');
   item(40.252,-91.41,.487,.886,floor,4.04,'rig');
   block('deck',40.35,54.3,-94.42,-83.32,top,top+.38,'cap');
   rack(45.81,-85.87,1.39,3.65);
   rack(51.39,-91.87,1.39,3.45);
   item(43.4,-93.19,3.88,1.17,floor,1.02,'desk');
   cabinet(46.46,-91.77,1.37,1.36,1.07);
   cabinet(42.21,-85.97,1.85,1.31,.97);
   item(52.15,-84.36,.65,.59,floor,1.36,'rig').staffLamp=true;
 }
 {
   const {block,X,Z,item,lintel,pack}=parcel(parcels.staff);
   const rack=(x,z,w,d)=>Object.assign(item(x,z,w,d,floor,2.45,'rig'),{staffRack:true});
   const cabinet=(x,z,w,d,h)=>Object.assign(item(x,z,w,d,floor,h,'rig'),{staffBox:true,caseTop:true});
   // The freight yard now overlooks the lower waterside exit.
   for(const [x,z,w,d,h] of [[43.77,-98.57,3.65,.84,1.07],[52.97,-98.57,3.67,.84,1.07],
     [39.56,-95.3,2.84,.79,.91]])cabinet(x,z,w,d,h);
   item(44.64,-85.53,4.14,2.87,floor,.69,'rim');
   item(41.42,-91.27,1.07,4.16,floor,.98,'bales');
   item(37.49,-100.8,3.42,1.72,floor,.75,'rim');
   // A tucked-in loading bay with one closed shutter, two open bays
   // and a west service door facing the sand.
   const eave=floor+5.13;
   for(const [n,s] of [[-116.97,-114.19],[-111.53,-108.6]])Z(40.2,n,s,floor,eave,'hubWall');
   lintel(40.1,40.3,-114.19,-111.53,floor+2.84,eave,'hubWall');
   for(const x of [40.44,45.54,50.64,55.38])item(x,-108.62,.78,.86,floor,5.13,'stripe');
   X(-108.62,50.97,55.03,floor,eave,'hubWall');
   lintel(40.67,55.64,-108.98,-108.31,floor+3.66,eave,'hubWall');
   block('deck',39.65,55.97,-117,-108,eave,eave+.35,'visor');
   rack(54.94,-113.38,1.39,4.72);
   cabinet(50.96,-112.77,2.98,1.55,1.46);
   pack(43.18,-114.96,3.37,1.98,2.26);
   pack(45.56,-111.6,1.82,1.55,.93);
   // Service truck, pallet and cargo box break the line of sight to the north.
   item(43.64,-103.52,6.52,2.72,floor,2.43,'rig').staffTruck=true;
   cabinet(39.71,-103.52,1.12,1.48,.83);
   pack(53.26,-103.97,2.62,2.14,1.69);
   item(36.99,-111.65,2.62,5.87,floor,2.72,'container');
   cabinet(37.17,-107.83,1.81,1.29,1.05);
   item(53.39,-100.88,.34,.34,floor,5.46,'rig').staffPost=true;
 }
 // West residential block. The garden level runs underneath the elevated
 // terrace. Three distinct residences meet on a common, open-air balcony.
 part='dorm';
 {
   const {solid,block,X,Z,slab,steps,rail,lintel,item,pack,sofa,parking}=parcel(parcels.dorm);
   // Ground-level footways run under the elevated terrace. Leave holes
   // at the stair runs so the ground mesh cannot capture descending feet.
   slab(-55,-36.2,-117,-82,floor,'pavers');
   for(const [n,s] of [[-117,-109],[-101,-97],[-89,-82]])slab(-36.2,-33.4,n,s,floor,'pavers');
   // The east lane remains open to the sand field, Staff 01 and the
   // north motor road. The west apartment arcade crosses above the gate.
   slab(-33.4,-13,-117,-82.6,floor,'pavers');
   for(const [l,r] of [[-33.4,-22.65],[-20.35,-13]])slab(l,r,-82.6,-82,floor,'pavers');
   slab(-55,-13,-126,-117,floor,'apron');
   X(-126,-55,-13,floor,floor+4.65,'perimeter');
   for(const [l,r] of [[-55,-47],[-39,-31]])X(-117,l,r,floor,floor+1.1,'perimeter').rail=true;
   for(const [n,s] of [[-126,-125],[-118,-102],[-96,-82]])Z(-55,n,s,floor,floor+4.2,'perimeter');
   for(const [l,r] of [[-55,-45],[-37,-33],[-20,-19.3],[-14.3,-13]])X(-82,l,r,floor,floor+2.76,'perimeter');
   Z(-13,-94,-82,floor,floor+2.73,'perimeter');
   if(!shore){
     Z(-55,-125,-118,floor,floor+3.5,'perimeter');
     Z(-55,-102,-96,floor,floor+3.5,'perimeter');
     X(-82,-45,-37,floor,floor+2.76,'perimeter');
     X(-82,-19.3,-14.3,floor,floor+2.76,'perimeter');
     for(const x of [-33,-20])Z(x,-82,-66,floor,floor+2.76,'perimeter');
     X(-66,-33,-20,floor,floor+2.76,'perimeter');
   }
   const ceiling=-.88,lintHeight=2.72;
   const throughX=(z,l,r,b,t)=>lintel(l,r,z-.1,z+.1,b+lintHeight,t,'plaster');
   const throughZ=(x,n,s,b,t)=>lintel(x-.1,x+.1,n,s,b+lintHeight,t,'plaster');
   const inset=(x,z,w,d,b,h,style)=>{
     const q=solid('prop',x-w/2,x+w/2,z-d/2,z+d/2,b,b+h,style,false);
     if(h<=1.35)q.caseTop=true;
   };
   // The passage between the west buildings stays open on the lower floor.
   // The upper-level terrace runs to house 01 above, not through, that passage.
   slab(-52,-36.2,-112,-86,upper,'gallery');
   slab(-36.2,-31,-101,-97,upper,'gallery');
   slab(-31,-23,-110,-97,upper,'gallery');
   steps(-36.2,-33.4,-109,-101,floor,upper,20);
   steps(-36.2,-33.4,-97,-89,upper,floor,20);
   for(const z of [-112,-86])rail(-40,-36.2,z-.046,z+.046,upper);
   for(const [n,s] of [[-112,-101],[-97,-86]])rail(-36.24,-36.16,n,s,upper);
   rail(-33.42,-31,-101.045,-100.955,upper);
   for(const [l,r] of [[-33.42,-28.6],[-25.4,-23]])rail(l,r,-97.045,-96.955,upper);
   rail(-23.045,-22.955,-102,-97,upper);
   rail(-31.045,-30.955,-102,-101,upper);
   if(shore){
     slab(-55,-52,-100.65,-97.35,upper,'gallery');
     for(const z of [-100.65,-97.35])rail(-55,-52,z-.045,z+.045,upper,'balcony');
     for(const [n,s] of [[-102,-100.65],[-97.35,-96]])rail(-52.045,-51.955,n,s,upper);
   }else rail(-52.045,-51.955,-102,-96,upper);
   for(const side of [-1,1]){
     const near=-99+side*3,far=-99+side*13,mid=-99+side*8;
     const n=Math.min(near,far),s=Math.max(near,far);
     const z=(d)=>mid+d*side;
     const strip=(x,a,v,b,t,style)=>Z(x,Math.min(z(a),z(v)),Math.max(z(a),z(v)),b,t,style);
     block('deck',-52.39,-35.88,n-.41,s+.41,ceiling,ceiling+.32,'cap');
     for(const k of [-1,1])item(-36.67,mid+k*4.7,.48,.5,floor,ceiling-floor,'pillar');
     for(const [b,t] of [[floor,upper-.2],[upper,ceiling]]){
       const up=b===upper;
       // Each ground-floor living room opens to the central court. The
       // bedrooms upstairs face the street through corner windows.
       strip(-52,-5,2.1,b,t,'plaster');
       solid('wall',-52.1,-51.9,Math.min(z(2.1),far),Math.max(z(2.1),far),b,t,'roomGlass',false);
       solid('wall',-52,-47.05,far-.1,far+.1,b,t,'roomGlass',false);
       X(far,-47.05,-43.42,b,t,'plaster');
       if(up)X(far,-43.42,-40.74,b,t,'roomGlass');
       else throughX(far,-43.42,-40.74,b,t);
       X(far,-40.74,-40,b,t,'plaster');
       X(near,-52,-48.12,b,t,'plaster');
       X(near,-45.62,-43.42,b,t,'timber');
       X(near,-40.74,-40,b,t,'plaster');
       throughX(near,-43.42,-40.74,b,t);
       throughX(near,-48.12,-45.62,b,t);
       strip(-43.42,-5,-1.16,b,t,'timber');
       strip(-43.42,1.16,5,b,t,'timber');
       throughZ(-43.42,mid-1.16,mid+1.16,b,t);
       strip(-40,-5,-1.61,b,t,'plaster');
       strip(-40,1.14,5,b,t,'roomGlass');
       const e0=z(-1.61),e1=z(1.14);
       throughZ(-40,Math.min(e0,e1),Math.max(e0,e1),b,t);
       if(up){
         item(-50.04,z(1.05),3.21,side>0?2.36:1.7,b,.69,'bed');
         if(side<0)item(-50.04,z(-1.28),3.21,1.7,b,.69,'bed');
         else item(-50.1,z(-1.84),2.98,1.1,b,.96,'seat');
         item(-44.64,z(-4.28),1.89,1.11,b,2.45,'locker');
         item(-45.86,z(4.29),3.45,.92,b,.85,'desk');
       }else{
         sofa(-49.54,z(3.87),3.92,1.2,b,.95,side,false);
         item(-49.57,z(1.9),2.16,.98,b,.52,'desk');
         item(-44.66,z(-3.31),1.93,1.21,b,1.15,'desk');
         inset(-51.44,z(-1.57),.89,4.95,b,2.58,'library');
         item(-44.76,z(4.05),2.18,1.25,b,.84,'desk');
       }
     }
   }
   // The detached, east-facing block keeps both street-level shortcuts
   // and a second-floor route all the way from the enclosed gallery.
   for(const [b,t] of [[floor,upper-.2],[upper,ceiling]]){
     for(const x of [-31,-23]){
       Z(x,-110,-107.41,b,t,x===-23?'roomGlass':'plaster');
       Z(x,-104.59,-102,b,t,'plaster');
       if(b===floor)throughZ(x,-107.41,-104.59,b,t);
       else Z(x,-107.41,-104.59,b,t,x===-23?'roomGlass':'plaster');
     }
     X(-110,-31,-26.4,b,t,'plaster');
     X(-110,-26.4,-23,b,t,'roomGlass');
     X(-102,-31,-27.34,b,t,'roomGlass');
     X(-102,-24.66,-23,b,t,'plaster');
     throughX(-102,-27.34,-24.66,b,t);
   }
   block('deck',-31.42,-22.6,-110.38,-101.21,ceiling,ceiling+.36,'cap');
   sofa(-27.65,-109.15,4.1,1.12,floor,.97,-1,false);
   item(-29.32,-103.9,1.82,1.14,floor,.9,'desk');
   item(-29.02,-108.04,3.15,2.31,upper,.69,'bed');
   item(-29.62,-102.88,2.13,1.2,upper,.87,'desk');
   item(-24.1,-108.99,1.72,1.24,upper,2.5,'locker');
   item(-29.59,-97.8,2.06,.84,upper,.54,'bench');
   for(const [x,z,w,d] of [[-21.27,-87.88,1.7,2.85],[-43.9,-114,5.12,1.39],[-48,-84.3,5,1.62]]){
     item(x,z,w,d,floor,.76,'rim');
     inset(x,z,.37,.37,floor+.76,4.3,'tree');
   }
   item(-21.27,-86.02,1.7,.75,floor,.56,'bench');
   pack(-35.82,-84.17,2.04,1.47,1.33);
   pack(-26,-113.8,2.02,1.87,1.35);
   parking(-20.4,-110.25,true);
   inset(-50.05,-96.48,2.94,.62,upper,.89,'flowers');
   inset(-24.33,-97.38,2.01,.62,upper,.89,'flowers');
   inset(-38.04,-103.42,1.78,1.04,floor,2.27,'dispenser');
   // Houses 04 and 05 have an east-west passage at grade and an open
   // continuous residential gallery above. The stair at the south end
   // rejoins the street without crossing either front door.
   slab(-33,-22.65,-82,-66,floor,'pavers');
   slab(-20.35,-20,-82,-66,floor,'pavers');
   slab(-22.65,-20.35,-76.25,-66,floor,'pavers');
   steps(-22.65,-20.35,-82.6,-76.25,upper,floor,20);
   slab(-28.6,-25.4,-97,-96,upper,'gallery');
   for(const x of [-28.6,-25.4])rail(x-.045,x+.045,-97,-96,upper,'balcony');
   slab(-28.6,-25.4,-86,-80,upper,'gallery');
   slab(-25.4,-20.15,-85.6,-82.6,upper,'gallery');
   rail(-28.645,-28.555,-86,-80,upper,'balcony');
   for(const [n,s] of [[-86,-85.6],[-82.6,-80]])rail(-25.445,-25.355,n,s,upper,'balcony');
   rail(-25.4,-20.15,-85.645,-85.555,upper,'balcony');
   rail(-20.195,-20.105,-85.6,-82.6,upper,'balcony');
   rail(-25.4,-22.65,-82.645,-82.555,upper,'balcony');
   for(const z of [-91,-75]){
     const n=z-5,s=z+5;
     slab(-31,-23,n,s,upper,'gallery');
     block('deck',-31.29,-22.71,n-.29,s+.29,ceiling,ceiling+.32,'cap');
     for(const [b,t] of [[floor,upper-.2],[upper,ceiling]]){
       for(const x of [-31,-23]){
         Z(x,n,z-1.25,b,t,x===-31?'timber':'roomGlass');
         Z(x,z+1.25,s,b,t,x===-31?'roomGlass':'plaster');
         if(b===floor)throughZ(x,z-1.25,z+1.25,b,t);
         else Z(x,z-1.25,z+1.25,b,t,'roomGlass');
       }
       for(const a of [n,s]){
         X(a,-31,-28.4,b,t,'plaster');
         X(a,-25.6,-23,b,t,'timber');
         if(b===upper&&a===-70)X(a,-28.4,-25.6,b,t,'roomGlass');
         else throughX(a,-28.4,-25.6,b,t);
       }
       item(-29.751,z-3.2,2.12,1.11,b,.88,'desk');
       item(-24.238,z+3.68,1.63,1.11,b,2.44,'locker');
       if(b===upper)item(-29.65,z+2.76,2.32,1.74,b,.69,'bed');
       else sofa(-29.65,z+3.66,2.32,1.01,b,.85,1);
     }
   }
   // Keep the through lane at z=-101.5 clear of the north parking bays.
   for(const x of [-45.41,-42.45,-29.31])parking(x,-118.24);
   item(-52.07,-124.41,3.49,1.21,floor,.93,'bench');
   item(-33,-124.49,4.45,1.7,floor,.76,'rim');
   inset(-33,-124.49,.37,.37,floor+.76,4.3,'tree');
 }
 // EAST WORKS. Keep the incline, side protection and ballistic plane in
 // one record so the two approaches line up at either frame rate.
 function factoryGrade(l,r,n,s,a,b,rails=true){
   const f=surface(l,r,n,s,a,'grade',b-a,'z',false);
   const q=solid('deck',l,r,n,s,Math.min(a,b)-.24,Math.max(a,b),'grade',false);
   const slope=(b-a)/(s-n);
   q.bank=[a,0,slope,a,0,slope];
   art.push({...f,part,kind:'prop',style:'rig',base:Math.min(a,b),factoryGrade:true,guarded:rails});
   if(!rails)return;
   const count=Math.ceil((s-n)/.52);
   for(const x of [l,r])for(let i=0;i<count;i++){
     const z=n+(s-n)*i/count,h=a+(b-a)*(i+.5)/count;
     solid('prop',x-.062,x+.062,z,z+(s-n)/count,floor,h+1.04,'banister',false).rail=true;
   }
 }
 // Keep the low autonomous tug separate from its taller freight body.
 // Its rounded nose is cover at knee height and may be climbed.
 function freight(x,z,w,d,base,slope=0){
   const side=w>d,l=x-w/2,r=x+w/2,n=z-d/2,s=z+d/2;
   if(slope){
     // The tow pod is a landing. Keep its surface level across the two
     // wheels, and fit the taller body to the rising road in short spans.
     const split=n+2.34,top=base+(split-z)*slope+1.19;
     const pod=solid('prop',l,r,n,split,base-slope*d/2,top,'rig',false);
     pod.rounding=.28;pod.caseTop=true;
     for(let i=0;i<5;i++){
       const a=split+(s-split)*i/5,b=split+(s-split)*(i+1)/5;
       solid('prop',l,r,a,b,base+(a-z)*slope,base+((a+b)*.5-z)*slope+3.36,'rig',false);
     }
   }else{
     const cargo=solid('prop',l,side?r-2.34:r,side?n:n+2.34,s,base,base+3.36,'rig',false);
     cargo.rounding=.15;
     const pod=solid('prop',side?r-2.34:l,r,n,side?s:n+2.34,base,base+1.19,'rig',false);
     pod.rounding=.36;pod.caseTop=true;
   }
   art.push({part,kind:'prop',style:'rig',vehicle:'shuttle',x,z,w,d,base,h:base+3.36,slope});
 }
 // The pressure shells have an open bore, including the two that face
 // down the southbound paint line. A ray can pass through either end.
 function worksHull(l,r,z,b,alongZ=false){
   const shape=(kind,u,v,a,c)=>alongZ?
     solid(kind,u,v,l,r,b+a,b+c,'printHull',false):solid(kind,l,r,u,v,b+a,b+c,'printHull',false);
   for(const f of [-1,1])for(const [a,c,u,v] of [[0,.39,1.4,1.74],[.39,2.07,1.65,1.947],[2.07,2.52,1.36,1.706],[2.52,2.8,.93,1.39]]){
     shape('wall',z+(f>0?u:-v),z+(f>0?v:-u),a,c);
   }
   shape('beam',z-1.05,z+1.05,2.8,3.175);
   art.push({part,kind:'prop',style:'rig',factoryHull:true,alongZ,l,r,center:z,base:b,h:b+3.175,
     x:alongZ?z:(l+r)/2,z:alongZ?(l+r)/2:z,w:alongZ?3.9:r-l,d:alongZ?r-l:3.9});
 }
 // Keep the blue-room landing fixed. Two turns on a single level put
 // the last section on the axis of the shifted factory ramp.
 part='crosswalk';
 for(const [l,r,n,s] of bridgeDeck)slab(l,r,n,s,high,'crosswalk',false);
 for(const [z,l,r] of [[-55.44,55,89],[-49.56,55,56],[-49.56,shore?76:56,83],[-44.44,89,92],[-38.56,83,92]])
   rail(l,r,z-.06,z+.06,high);
 rail(88.88,89,-55.5,-44.5,high);
 rail(83,83.12,-49.5,-38.5,high);
 // The industrial canal road falls into the loading apron. Its western
 // edge bows out over the water, leaving a separate passage to the east
 // of the labs. Clip both the walking plane and bullet deck to each bend.
 if(shore){
   part='approach';
   const [x0,z0]=siteFrame(51.6,51.6,-Math.PI/4).point(-4.9,-61);
   const height=z=>floor+(upper-floor)*Math.min(1,Math.max(0,(z+23)/20));
   const strip=(pts)=>{
     const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);
     const l=Math.min(...xs),r=Math.max(...xs),n=Math.min(...zs),s=Math.max(...zs);
     const y=height(n),h=height(s),slope=(h-y)/(s-n);
     const f=surface(l,r,n,s,y,'canalRoad',h-y,'z',false);
     const q=h===y?solids.at(-1):solid('deck',l,r,n,s,y-.24,h,'canalRoad',false);
     f.outline=pts;
     q.edges=f.edges=quayEdges(pts);
     if(h!==y)q.bank=[y,0,slope,y,0,slope];
     approach.push(f);
   };
   function edge(x,z,u,v){
     const a=height(z),b=height(v),len=Math.hypot(u-x,v-z);
     const count=Math.max(1,Math.ceil(Math.abs(b-a)/.093));
     for(let i=0;i<count;i++){
       const t=(i+.5)/count,cx=x+(u-x)*t,cz=z+(v-z)*t;
       const half=len*.5/count+.022,y=a+(b-a)*t;
       const curb=solid('prop',cx-half,cx+half,cz-.071,cz+.071,y-.12,y+1.04,'banister',false);
       curb.rail=true;orientBox(curb,Math.atan2(z-v,u-x));
       orientBox(solid('wall',cx-half,cx+half,cz-.06,cz+.06,-11.92,y-.09,'pier',false),Math.atan2(z-v,u-x));
     }
     shoulders.push([[x,a,z],[u,b,v]]);
   }
   strip([[92,-38.5],[101,-38.5],[101,-35],[92,-35]]);
   edge(92,-38.5,92,-35);
   const runs=[[92,107,-35],[92,107,-23],[91.74,106.49,-18],[90.96,105.4,-13],
     [89.71,103.61,-8],[88,101.2,-3]];
   for(let i=1;i<runs.length;i++){
     const [l,r,n]=runs[i-1],[u,v,s]=runs[i];
     strip([[l,n],[r,n],[v,s],[u,s]]);
     edge(l,n,u,s);
     if(n>=-23)edge(r,n,v,s);
   }
   strip([[88,-3],[x0,-3],[x0,z0],[88,2.12]]);
   strip([[x0,-3],[97,-3],[97,3.25],[x0,z0]]);
   strip([[97,-3],[101.2,-3],[101.2,5.4],[97,3.25]]);
   edge(88,-3,88,2.12);edge(88,2.12,x0,z0);edge(101.2,-3,101.2,5.4);
   item(93.68,-29.74,2.02,4.66,floor,1.52,'parked').caseTop=true;
   pack(104.56,-24.25,1.68,1.31,.96);
   item(92.64,-32.87,.26,.26,floor,6.5,'rig').worksLight=true;
   item(100.47,2.09,.26,.26,upper,6.5,'rig').bridgeMast=true;
 }
 const startBlock=solids.length,startFloor=floors.length,startArt=art.length;
 // Only the planter lips and bare benches have a usable top. The
 // production equipment also uses 'rig', but has moving parts above it.
 const workSurface=(tag,x,z,w,d,h)=>Object.assign(item(x,z,w,d,floor,h,'rig'),{[tag]:true,caseTop:true});
 part='works';
 {
   const pad=(l,r,n,s)=>slab(l,r,n,s,floor,'works',false);
   pad(45,56,-128,-82);
   // The two doors on the Staff 02 side stay at their surveyed centres.
   // Wide apron turns serve the higher truck door and the shorter exit.
   Z(45,-128,-111.25,floor,-3.8,'perimeter');
   Z(45,-105.75,-99.64,floor,-3.8,'perimeter');
   Z(45,-95.88,-93,floor,-3.8,'perimeter');
   lintel(44.86,45.14,-111.25,-105.75,-4.25,-2.93,'rig');
   lintel(44.86,45.14,-99.64,-95.88,-5.12,-3.8,'rig');
   Z(45,-93,-82,-12.24,floor,'pier');
   rail(45,45.13,-93,-82,floor,'parapet');
   X(-82,45,55,-12.24,floor,'pier');
   rail(45,55,-82.15,-82.02,floor,'parapet');
   item(47.06,-122.89,2.71,7.55,floor,2.63,'container');
   item(54.41,-115.14,2.31,5.14,floor,2.46,'container');
   workSurface('hedge',54.28,-104.7,2.43,4.13,.55);
   pack(52.34,-123.33,2.13,2.87,1.12);
   pack(52.4,-123.44,1.67,1.25,.88,floor+1.12);
   pack(46.07,-91.41,1.61,2.22,1.17);
   pack(48.52,-83.13,2.82,1.38,1.24);
   item(53.77,-91.62,1.28,2.56,floor,.65,'rim');
   for(const z of [-112.98,-94.75])item(45.74,z,.26,.26,floor,6.5,'rig').worksLight=true;
   pad(56,112,-128,-114.6);
   pad(56,87.6,-114.6,-110);pad(92.4,112,-114.6,-110);
   pad(56,79,-110,-85);pad(109.5,112,-110,-85);
   pad(56,112,-85,-82);pad(64,112,-82,-80);
   Z(56,-128,-100.25,floor,-3.8,'perimeter');
   Z(56,-94.75,-88.64,floor,-3.8,'perimeter');
   Z(56,-84.88,-82,floor,-3.8,'perimeter');
   lintel(55.86,56.14,-100.25,-94.75,-4.25,-2.93,'rig');
   lintel(55.86,56.14,-88.64,-84.88,-5.12,-3.8,'rig');
   // The north-facing rail spur reaches beyond the roof of the print
   // hall, beside a smaller truck yard that steps back at its east edge.
   pad(56,81,-161,-128);pad(81,120,-149,-128);pad(112,120,-128,-82);
   X(-128,45,56,floor,-2.9,'perimeter');
   X(-161,56,81,floor,-2.9,'perimeter');
   Z(56,-161,-128,floor,-3.8,'perimeter');
   Z(81,-161,-149,floor,-3.1,'perimeter');
   X(-149,81,120,floor,-3.1,'perimeter');
   Z(120,-149,-82,floor,-3.1,'perimeter');
   for(const x of [58.4,67.7])for(const z of [-151.47,-142.97]){
     item(x,z,.48,.48,floor,5.38,'stripe');
   }
   block('deck',57.44,68.67,-152.38,-141.99,-2.62,-2.37,'visor');
   item(60.31,-147.42,2.37,8.92,floor,2.68,'container');
   pack(66.01,-146.43,1.51,3.51,1.1);
   for(const [x,z,w,d,h] of [[60.88,-156.17,2.16,2.59,1.29],[63.32,-156.17,2.28,2.25,1.1],
     [78.56,-155.64,2.32,5.71,2.48],[83.4,-133.61,1.6,2.12,.77],[107.46,-135.77,1.72,2.37,1.06],
     [105.56,-135.77,1.93,2.14,1.24],[110.07,-144.81,2.48,2.35,1.34],[117.64,-103.55,2.33,2.16,1.37],
     [113.76,-91.44,2.57,2.11,1.31]])pack(x,z,w,d,h);
   freight(65.17,-134.09,8.39,2.72,floor);
   freight(98.42,-143.91,9.26,2.74,floor);
   freight(114.85,-132.67,2.75,8.86,floor);
   item(87.57,-147.21,9.36,2.53,floor,2.59,'container');
   item(92.53,-131.95,7.85,2.68,floor,2.57,'container');
   item(113.68,-116.17,2.21,7.17,floor,2.61,'container');
   item(103.22,-137.58,2.02,4.66,floor,1.52,'parked').caseTop=true;
   item(69.47,-156.87,2.02,4.66,floor,1.52,'parked').caseTop=true;
   for(const [x,z] of [[56.7,-156.64],[80.19,-149.72],[109.4,-148.37],[119.37,-125.46],[119.37,-98.5]])
     item(x,z,.26,.26,floor,6.5,'rig').worksLight=true;
   for(const x of [72.71,75.29])item(x,-160.15,.45,.481,floor,1.52,'rig');
   solid('beam',72.2,75.83,-160.19,-159.97,-7.07,-6.73,'buffer',false);
   // Open apron follows the two loading lanes into the west lift bay.
   // The low exit from Staff 02 opens south of the road. Leave the grass
   // walkable and the inspection arm raised, with room around the truck.
   for(const z of [-88.64,-84.88])X(z,56.03,60.85,floor,-4.77,'hubWall');
   block('deck',56,60.92,-88.76,-84.76,-5.12,-4.77,'cap');
   for(const z of [-100.35,-94.65])item(69.55,z,.67,.59,floor,5.72,'stripe');
   block('deck',68.27,70.83,-100.7,-94.3,-2.7,-2.29,'visor');
   item(68.55,-99.35,.44,.44,floor,1.12,'rig').barrier=true;
   for(const [x,z] of [[61.9,-84.55],[65.52,-85.52],[68.7,-83.7],[77.85,-113.47],[77.87,-120.2]])
     item(x,z,.31,.31,floor,4.25,'palmStem').rounding=.155;
   for(const [x,z] of [[61.64,-89.6],[67.73,-89.6],[69.41,-85.4]])
     item(x,z,.15,.15,floor,.82,'rig').marker=true;
   workSurface('hedge',64.62,-89.75,4.04,.82,.55);
   workSurface('hedge',77.62,-105.92,1.08,5.56,.54);
   // Rail transporter and the electric shuttles sit off their crossing axes.
   const car=(x,z,w,d,h,style)=>Object.assign(item(x,z,w,d,floor,h,'rig'),{vehicle:style});
   car(74,-112.8,3.52,21.4,4.43,'tanker').rounding=.37;
   freight(62.55,-99.52,7.78,2.64,floor);
   car(64,-106,2.95,7.37,3.09,'cargo').rounding=.26;
   car(61.8,-93.12,2.76,4.41,2.32,'tow').rounding=.25;
   for(const z of [-110.7,-106.44,-102.19]){
     item(76.38,z,.24,.24,floor,5.65,'stripe');
   }
   for(const [x,z,w,d,h] of [[58.8,-112.8,2.65,2.44,1.37],[61.49,-112.93,2.4,1.95,1.21],
     [62.2,-119.6,1.9,2.32,1.14],[69.39,-104,2.35,1.65,.88],[77.42,-90,1.33,2.71,1.06],
     [65.12,-84,1.57,1.38,.91],[81.2,-82.26,2.21,1.43,1.31],[107.3,-81.17,2.72,1.75,.87]]){
     pack(x,z,w,d,h);
   }
   item(67.45,-122.79,2.82,6.48,floor,2.6,'container');
   item(68.43,-92.24,3.97,1.52,floor,.72,'rim');
   item(58.08,-104.38,1.83,3.37,floor,.79,'rim');
   for(const [x,z] of [[60,-124],[70.76,-114.1],[69.81,-88.3],[65.46,-100.94]]){
     item(x,z,.26,.26,floor,6.5,'rig').worksLight=true;
   }
   part='eastBridge';
   pad(64,65.5,-80,-54);pad(109.5,112,-80,-54);pad(64,112,-54,-46);
   pad(112,120,-82,-49);
   pad(112,126,-49,-34);
   Z(120,-82,-49,floor,-3.1,'perimeter');
   X(-49,120,126,floor,-3.1,'perimeter');
   Z(126,-49,-34,floor,-3.1,'perimeter');
   X(-34,112,126,floor,-3.1,'perimeter');
   for(const [x,z] of [[113.87,-71.52],[117.71,-54.09],[122.51,-36.14]])pack(x,z,2.36,2.58,1.28);
   item(117.83,-62.92,2.33,7.33,floor,2.58,'container');
   freight(119.76,-46.95,8.24,2.73,floor);
   item(125.39,-41.67,.26,.26,floor,6.5,'rig').worksLight=true;
   item(113.44,-39.21,2.02,4.66,floor,1.52,'parked').caseTop=true;
   // A west annex behind the bank-side gate. The two lateral doorways
   // open onto the lift tracks, not a sealed decorative shell.
   const [, [west,landing], [east]]=transfer;
   pad(55,64,-82,-58.43);
   pad(55,west,-58.43,-55.5);pad(east,64,-58.43,-55.5);
   steps(west,east,-58.43,-55.5,floor,landing,8);
   Z(55,-82,-55.5,-12.12,floor,'pier');rail(55,55.14,-82,-55.5,floor,'parapet');
   Z(55.24,-79.9,-55.63,floor,.86,'plaster');
   for(const [z,b] of [[-79.9,63.32],[-55.64,65.51]]){
     X(z,55.19,57.86,floor,.86,'plaster');
     X(z,62.11,b,floor,.86,'plaster');
     lintel(57.86,62.11,z-.1,z+.1,-3.21,.86,'hubWall');
   }
   block('deck',55.1,65.5,-80,-55.5,.86,1.12,'cap');
   for(const z of [-78.07,-69.47,-61.87,-57.52])
     item(55.92,z,.62,.68,floor,8.31,'stripe');
   for(const z of [-74.76,-60.25])pack(57.17,z,2.16,2.93,1.17);
   pack(57.17,-60.25,1.92,1.56,1.14,floor+1.17);
   item(63.77,-69.17,2.21,6.52,floor,2.56,'container');
   solid('beam',57.26,62.97,-70.06,-68.78,-2.81,-1.63,'hook',false);
   if(!shore){
     X(-46,64,70,-12.12,floor,'pier');rail(64,70,-46.14,-46,floor,'parapet');
   }
   // The footpath from the blue hall drops to the hoist entrance, then
   // down again to the loading apron. Keep the stair mouth free of rail.
   solid('beam',54.875,55.165,-55.73,-49.27,-1.455,-.205,'linkFrame',false);
   for(const z of [-55.44,-49.56])solid('prop',54.875,55.165,z-.17,z+.17,-5.515,-.905,'linkPost',false);
   for(let i=1;i<transfer.length;i++){
     const [a,h]=transfer[i-1],[b,k]=transfer[i],count=Math.ceil(Math.abs(k-h)/.085)||1;
     surface(a,b,-55.5,-49.5,h,'eastSlope',k-h,'x',false);
     if(h!==k){
       const q=solid('deck',a,b,-55.5,-49.5,Math.min(h,k)-.3,Math.max(h,k),'grade',false);
       q.bank=[h,(k-h)/(b-a),0,h,(k-h)/(b-a),0];
     }
     for(let j=0;j<count;j++){
       const x=a+(b-a)*j/count,y=h+(k-h)*(j+.5)/count;
       for(const z of h===k?[-49.56]:[-55.44,-49.56])
         solid('prop',x,x+(b-a)/count,z-.06,z+.06,y-.12,y+1.04,'banister',false).rail=true;
     }
   }
   pack(79.64,-48,2.77,2.03,1.18);
   pack(82.15,-47.8,1.86,1.75,1.25);
   pack(102.1,-48.12,1.29,1.53,1.1);
   freight(93.28,-47.91,8.6,2.72,floor);
   freight(73.8,-47.83,7.86,2.73,floor);
   for(const x of [68,82.8,99.96])workSurface('hedge',x,-53.54,2.26,.78,.49);
   item(67.25,-47.59,2.56,1.52,floor,.69,'rim');
   // Between the loading street and the tanks a low pipe gantry spans
   // the service lanes. Keep the west road and both tank entrances clear.
   pad(70,112,-46,-34);
   Z(70,-46,-34,-12.12,floor,'pier');
   if(!shore)rail(70,70.14,-46,-34,floor,'parapet');
   for(const x of [79.94,95.21,109.74])item(x,-38.8,.41,.49,floor,5.24,'stripe');
   lintel(79.72,109.92,-39.05,-38.55,-3.33,-2.76,'rig');
   item(110.23,-42.97,2.65,4.91,floor,2.55,'container');
   workSurface('hedge',94.57,-38.84,3.11,1.62,.54);
   for(const [x,z,w,d,h] of [[89.66,-42.84,1.69,2.46,1.1],[91.67,-42.82,1.94,2.44,.87],
       [97.28,-36.7,1.74,2.12,1.07]])pack(x,z,w,d,h);
   pack(89.66,-42.92,1.42,1.68,.84,floor+1.1);
   item(70.44,-39.85,.26,.26,floor,6.5,'rig').worksLight=true;
 }
 // North fabrication hall. Two open pressure hulls on different levels
 // let a raid pass beneath the print line or through the shell itself.
 part='printing';
 {
   const roof=1.94;
   // North door loading apron: pallet ramp on the left of the steps,
   // with a short downhill run on the inside. No competing floor at the lip.
   const landing=floor+1.08;
   slab(79,87.6,-110,-106.2,floor,'works',false);
   slab(92.4,95.8,-110,-106.2,floor,'works',false);
   slab(79,95.8,-106.2,-85,floor,'works',false);
   factoryGrade(89.59,92.4,-114.6,-111.1,floor,landing,false);
   steps(87.6,89.59,-114.6,-111.1,floor,landing,6);
   slab(87.6,92.4,-111.1,-109.6,landing,'gallery');
   factoryGrade(87.6,92.4,-109.6,-106.2,landing,floor);
   for(const x of [87.6,92.4]){
     Z(x,-111.1,-109.6,floor,landing,'hubWall');
     rail(x-.052,x+.052,-111.1,-110.12,landing);
   }
   // Keep the stringer outside the ramp. The higher adjacent chord
   // must not catch a foot travelling just inside the painted edge.
   for(let i=0;i<8;i++)solid('wall',92.4,92.424,-114.6+i*.4375,-114.6+(i+1)*.4375,floor,floor+1.08*(i+.5)/8,'gradeLip',false);
   for(const [n,s] of [[-110,-107.2],[-100,-95],[-87.8,-85]])slab(95.8,98.2,n,s,floor,'works',false);
   slab(98.2,109.5,-110,-85,floor,'works',false);
   // Two landings, with nominally 18 cm treads. Keep the lower cross aisle
   // between the two risers open even when the upper walkway is occupied.
   steps(95.8,98.2,-107.2,-100,floor,upper,20);
   steps(95.8,98.2,-95,-87.8,upper,floor,20);
   for(const z of [-99.85,-95.15])X(z,95.8,98.2,floor,upper-.22,'hubWall');
   slab(98.2,109.27,-109.89,-85.11,upper,'gallery');
   slab(82.35,98.2,-100,-95,upper,'gallery');
   for(const [n,s] of [[-109.86,-100],[-95,-85.14]])rail(98.23,98.31,n,s,upper);
   for(const z of [-99.94,-95.06])rail(82.36,95.8,z-.04,z+.04,upper);
   rail(82.37,82.45,-99.96,-95.04,upper);
   for(const x of [82.7,87.41,93.24,98.48])for(const z of [-99.68,-95.32])item(x,z,.38,.42,floor,3.4,'stripe');
   for(const z of [-108.87,-103.6,-91.4,-86.13])item(98.48,z,.38,.42,floor,3.4,'stripe');
   // Three loading bays on the rail side, with the middle leaf held up.
   for(const [x,n,s,h] of [[79.3,-100.25,-94.75,5.68],[109.27,-99,-96,2.89]]){
     Z(x,-110,n,floor,roof,'plaster');
     Z(x,s,-85,floor,roof,'plaster');
     lintel(x-.1,x+.1,n,s,floor+h,roof,'plaster');
   }
   for(const z of [-110,-85]){
     for(const [l,r] of [[79.3,87.6],[92.4,102.55],[105.45,109.27]])X(z,l,r,floor,roof,'plaster');
     lintel(87.6,92.4,z-.1,z+.1,floor+4.73,roof,'plaster');
     lintel(102.55,105.45,z-.1,z+.1,floor+2.88,roof,'hubWall');
   }
   // The cantilever shelters the north freight stairs and ends before
   // the painted east traffic lane. Preserve the actual door planes.
   const eaves={east:3.32,north:4.32};
   block('deck',79.06,109.48+eaves.east,-110.18-eaves.north,-84.82,roof,roof+.38,'cap').eaves=eaves;
   // Open-ended shells. Follow the bore with stepped chords so a shot
   // down the axis clears the end rings and a cross shot hits the skin.
   worksHull(-93.73,-87.69,90,floor,true);
   worksHull(84.75,92.4,-97.5,upper);
   workSurface('workbench',83.89,-106.85,4.21,1.07,1.03);
   workSurface('workbench',83.89,-102.46,3.83,1.04,.99);
   for(const x of [87.65,92.35])rail(x-.06,x+.06,-84.68,-81.86,floor);
   // Long inspection table and a compact gantry printer to its south.
   item(84.48,-90.85,5.61,3.44,floor,1.06,'rig').caseTop=true;
   for(const x of [82.04,86.92])item(x,-90.85,.55,3.449,floor+1.06,2.36,'rig');
   solid('beam',82.24,86.72,-91.47,-90.23,floor+2.69,floor+3.45,'press',false);
   item(84.8,-90.85,1.17,1.05,floor+1.06,.72,'rig');
   for(const [x,z,w,d,h,dy=0] of [[81.64,-94.16,2.24,1.16,1.14],[85.87,-94.17,1.22,1.14,.83],
     [94.16,-105.54,1.83,1.87,1.03],[94.19,-105.49,1.26,1.05,.84,1.03],[94.21,-89.24,1.92,1.32,1.34],
     [85.31,-108.83,2.63,1.44,1.59],[94.31,-102.61,1.43,1.52,.97],[93.65,-92.51,1.38,1.24,1.08]])
     pack(x,z,w,d,h,floor+dy);
   // Manufacture downstairs and a glazed control room facing the elevated line.
   for(const z of [-101.26,-93.74]){
     X(z,98.3,102.5,floor,upper-.2,'roomGlass');
     X(z,105.5,109.27,floor,upper-.2,'hubWall');
   }
   for(const [n,s] of [[-109.87,-106.3],[-103.9,-99.12],[-95.88,-91.1],[-88.7,-85.13]])
     Z(101.29,n,s,upper,upper+3.11,'roomGlass');
   for(const z of [-102.07,-92.93]){
     X(z,101.3,102.72,upper,upper+3.11,'hubWall');
     X(z,105.28,109.27,upper,upper+3.11,'hubWall');
   }
   for(const z of [-104.7,-90.3]){
     item(106.95,z,2.82,1.18,floor,1.04,'desk');
     item(100.53,z,2.01,1.17,floor,1.22,'rig').caseTop=true;
     item(107.31,z,2.62,1.2,upper,.86,'desk');
   }
   for(const [x,z] of [[106.88,-109.18],[106.97,-93.43]])item(x,z,2.72,.97,upper,2.02,'locker');
   item(107.09,-100.72,2.92,1.2,upper,.87,'desk');
   item(108.72,-94.86,.86,1.35,floor,1.54,'rig');
   item(100.12,-99.97,2.2,1.42,floor,1.08,'crate');
   item(100.14,-94.87,1.98,1.22,floor,1.37,'crate');
   // North freight yard. Both staff and production doors have a clear
   // straight approach, while the transfer trolley breaks the sight line.
   item(83.28,-123.72,6.55,2.72,floor,2.68,'container');
   item(101.92,-114.37,2.95,7.37,floor,3.09,'rig').vehicle='cargo';
   item(107.56,-115.1,2.81,6.08,floor,2.81,'container');
   item(82.14,-114.51,2.71,5.81,floor,2.64,'container');
   for(const [x,z,w,d,h] of [[86.22,-113.47,2.41,1.43,1.08],[85.81,-119.26,2.87,1.71,.94],
     [94.56,-113.7,3.1,1.47,1.36],[107.46,-121.94,2.77,2.11,1.14],
     [99.67,-124.71,2.47,1.63,1.17],[92.67,-123.12,1.55,2.09,1.13]])pack(x,z,w,d,h);
   for(const x of [94.81,101.49])item(x,-119.85,.64,1.3,floor,5.79,'rig');
   item(98.18,-119.85,4.42,2.23,floor,.61,'rig').caseTop=true;
   item(98.18,-119.85,3.98,1.92,floor+.61,1.85,'rig');
 }
 // The through rail bay under the crane shares three passages with the
 // assembly floor. The second storey is a loop, reached from both ends.
 part='assembly';
 {
   const roof=1.76,mezz=-1.04;
   const gate=(z,l,r,h)=>lintel(l,r,z-.1,z+.1,floor+h,roof,'hubWall');
   const machine=(tag,x,z,w,d,t,b=floor)=>{
     const q=item(x,z,w,d,b,t,'rig');
     q.factory=tag;if(t<=1.44)q.caseTop=true;
     return q;
   };
   // There is no competing lower support under either stair.
   for(const [l,r] of [[65.5,95.5],[98.3,109.5]])slab(l,r,-80,-54,floor,'works',false);
   for(const [n,s] of [[-80,-77],[-70.5,-63.5],[-57,-54]])slab(95.5,98.3,n,s,floor,'works',false);
   for(const z of [-79.9,-54.1]){
     const northBay=z< -67;
     for(const [l,r] of [[65.5,70.55],[77.45,northBay?87.34:78.04],[105.64,109.5]])X(z,l,r,floor,roof,'plaster');
     gate(z,70.55,77.45,5.82);
     gate(z,102.36,105.64,3.08);
     if(northBay){
       X(z,92.66,102.36,floor,roof,'plaster');
       gate(z,87.34,92.66,4.56);
     }else{
       X(z,81.46,85.75,floor,roof,'plaster');
       X(z,88.55,102.36,floor,roof,'plaster');
       gate(z,78.04,81.46,5.82);
       gate(z,85.75,88.55,2.95);
     }
   }
   Z(109.4,-79.8,-54.2,floor,roof,'plaster');
   for(const [n,s] of [[-79.8,-75.9],[-72.1,-61.9],[-58.1,-54.2]])Z(65.6,n,s,floor,roof,'plaster');
   for(const z of [-74,-60])lintel(65.5,65.7,z-1.9,z+1.9,floor+3.75,roof,'hubWall');
   for(const [n,s] of [[-79.8,-75.9],[-72.1,-68.8],[-65.2,-61.9],[-58.1,-54.2]])
     Z(84,n,s,floor,roof,'plaster');
   for(const z of [-74,-67,-60]){
     const t=z===-67?1.8:1.9;
     lintel(83.9,84.1,z-t,z+t,floor+3.75,roof,'hubWall');
   }
   block('deck',65.5,109.5,-80,-54,roof,roof+.26,'cap');
   // Crane legs sit outside the track. The under-slung compressor leaves
   // over three metres of clearance and has its own overhead shot volume.
   for(const x of [67.18,81.92])for(const z of [-76.95,-70.98,-63.02,-57.05])
     machine('girder',x,z,.56,.68,8.03);
   solid('deck',72.62,75.38,-70.55,-63.45,-4.65,-1.9,'hoist',false);
   for(const z of [-77.62,-56.37])machine('drum',69.36,z,2.14,2.66,1.99);
   machine('controls',78.92,-68,1.01,2.65,1.38);
   machine('drum',79.82,-77.95,2.04,2.41,1.90);
   for(const [x,z,w,d,h] of [[67.57,-67.15,2.49,2.69,1.31],[69.83,-67.22,1.92,1.55,.93],
     [79.48,-63.54,2.64,2.16,1.16],[83.13,-55.6,1.26,1.39,1.55],
     [85.19,-70.25,1.22,1.75,1.04],[85.17,-63.6,1.19,1.67,1.26],
     [90.91,-55.76,3.04,1.76,1.04],[99.7,-78.69,2.16,1.34,1.54],
     [100.37,-55.76,1.66,1.39,.96]])pack(x,z,w,d,h);
   pack(67.42,-67.5,1.61,1.45,.87,floor+1.31);
   pack(85.19,-70.25,1.11,1.53,1.03,floor+1.04);
   // The line from the print shop continues through an open pressure
   // shell. The arms work from the side, keeping the west aisle clear.
   worksHull(-72.38,-61.62,90,floor,true);
   for(const z of [-71.47,-67,-62.53])machine('belt',93.77,z,2.32,3.46,1.07);
   for(const [x,z] of [[94.28,-70.3],[94.27,-63.7]]){
     machine('robot',x,z,1.04,1.03,1.73,floor+1.07);
   }
   machine('motor',93.77,-67,1.77,2.33,1.28,floor+1.07);
   machine('power',85.45,-77.73,1.86,2.18,2.36);
   for(const z of [-69.76,-64.24])for(const x of [96.05,100.68])
     item(x,z,.4,.4,floor,3.4,'stripe');
   // Two opposed stairs reach a single lookout and the blue control suite.
   steps(95.5,98.3,-77,-70.5,floor,upper,22);
   steps(95.5,98.3,-63.5,-57,upper,floor,22);
   slab(95.5,98.3,-70.5,-63.5,upper,'gallery');
   slab(98.3,109.3,-76.5,-57.5,upper,'gallery');
   rail(95.46,95.54,-70.5,-63.5,upper);
   for(const [n,s] of [[-76.5,-70.5],[-63.5,-57.5]])rail(98.31,98.39,n,s,upper);
   for(const z of [-76.45,-57.55]){
     rail(98.3,101.25,z-.04,z+.04,upper);
     X(z,101.25,109.3,upper,mezz,'roomGlass');
     for(const [l,r] of [[101.25,102.55],[105.45,109.3]])X(z,l,r,floor,upper-.2,'plaster');
     lintel(102.55,105.45,z-.1,z+.1,floor+2.75,upper-.2,'hubWall');
   }
   for(const [n,s] of [[-76.45,-68.55],[-65.45,-57.55]])Z(101.25,n,s,floor,upper-.2,'boothGlass');
   lintel(101.15,101.35,-68.55,-65.45,floor+2.76,upper-.2,'hubWall');
   for(const [n,s] of [[-76.45,-73.85],[-70.95,-63.05],[-60.15,-57.55]])
     Z(101.25,n,s,upper,mezz,'roomGlass');
   for(const z of [-72.4,-61.6])lintel(101.15,101.35,z-1.45,z+1.45,upper+2.72,mezz,'hubWall');
   block('deck',101.06,109.3,-76.59,-57.41,mezz,mezz+.22,'visor');
   for(const y of [floor,upper]){
     for(const z of [-73.12,-60.88]){
       machine('bench',108.58,z,1.33,4.19,.88,y);
       machine('stool',107.56,z-Math.sign(z+67)*.98,.66,.67,.982,y);
     }
     item(106.51,-75.95,1.65,.68,y,2.1,'locker');
   }
   machine('power',107.83,-67,1.51,3.14,2.36);
   item(105.86,-67,3.62,1.56,upper,.84,'desk');
   pack(102.05,-69.72,.91,1.42,1.26,upper);
   pack(102.16,-63.5,1.08,1.48,1.02);
 }
 // Filling yard. The two stairsteps have no coincident pavement below
 // them. Both crossovers, including the path under each, stay traversable.
 const tankBlock=solids.length,tankFloor=floors.length,tankArt=art.length;
 part='tanks';
 {
   Z(112,-46,9,floor,-3.1,'perimeter');
   if(shore){
     X(9,70,76,floor,upper-.32,'perimeter');
     X(9,86,112,floor,-3.1,'perimeter');
   }else X(9,70,112,floor,-3.1,'perimeter');
   Z(70,-46,9,-12.12,floor,'pier');
   rail(70,70.14,-46,-43,floor,'parapet');
   rail(70,70.14,-19,9,floor,'parapet');
   const pad=(l,r,n,s)=>slab(l,r,n,s,floor,'tankPad',false);
   // The loaded road climbs to the east drawbridge, above the service
   // road. The lower lane goes under the level span, never into the fill.
   const riseStart=-43,crest=-19,slope=(upper-floor)/(crest-riseStart);
   pad(70,80.6,-46,riseStart);pad(79.8,80.6,riseStart,crest);
   pad(70,80.6,crest,9);
   factoryGrade(70,79.8,riseStart,crest,floor,upper);
   X(crest,70,79.8,floor,upper-.21,'pier');
   slab(70,79.8,crest,9,upper,'tankRoad',false);
   // Blue transporter on the inbound ramp. Leave the kerbside line and
   // the opposing lane clear at the start of the drawbridge approach.
   freight(72.56,-31.4,2.61,8.4,floor+(-31.4-riseStart)*slope,slope);
   // Westbound drawbridge branch z=10..22. The lower service lane
   // remains fenced against the water underneath the open upper turn.
   if(shore){
     rail(70,70.14,crest,-13,upper,'parapet');
     rail(70,70.14,-1,9,upper,'parapet');
   }else rail(70,70.14,crest,9,upper,'parapet');
   for(const [n,s] of [[crest,-13.35],[-10.35,9]])rail(79.66,79.8,n,s,upper,'parapet');
   slab(79.8,80.6,-13.35,-10.35,upper,'tankWalk');
   for(const z of [-13.35,-10.35])rail(79.74,80.6,z-.043,z+.043,upper);
   for(const z of [-8.15,3.46])for(const x of [70.74,79.14])
     Object.assign(item(x,z,.73,.95,floor,3.35,'rig'),{detail:'post',stand:true,noPull:true});
   freight(72.4,4.35,2.73,7.72,upper);
   pack(78.39,3.09,1.61,1.86,1.18,upper);
   pack(78.34,3.09,1.3,1.46,1.02,upper+1.18);
   item(71.62,-44.53,1.86,2.39,floor,.56,'rim');
   item(80.71,-35.64,1.42,3.43,floor,.56,'rim');
   // A planted verge sits down in the gap between the approach slope
   // and the pipe walk. Keep the upper crossover and service lane clear.
   item(80.62,-30.54,1.38,5.63,floor,.47,'rim');
   item(80.20,-20.43,.69,11.76,floor,.47,'rim');
   freight(85.51,-19.14,2.74,7.73,floor);
   pad(80.6,83.6,-46,-3.5);
   pad(80.6,83.6,4.3,9);
   pad(83.6,97.8,-46,9);
   pad(97.8,100.75,-46,-42.6);
   pad(97.8,100.75,-34.8,9);
   pad(100.75,112,-46,9);
   // Cylinder radii are shared by the player, the ray grid and the shell.
   const rig=(x,z,w,d,h,detail)=>Object.assign(item(x,z,w,d,floor,h,'rig'),{detail});
   for(const [i,[x,z]] of [[92.6,-31.5],[91,-18.4],[89,-5.3]].entries()){
     Object.assign(rig(x,z,8.9,8.9,9.6,'reservoir'),{rounding:4.45,drum:i});
   }
   steps(97.8,100.75,-42.6,-34.8,floor,upper,22);
   steps(80.6,83.6,-3.5,4.3,upper,floor,22);
   for(const [x,z] of [[99.275,-34.77],[82.1,-3.53]])rig(x,z,2.94,.063,3.39,'riser');
   const deck=(l,r,n,s)=>slab(l,r,n,s,upper,'tankWalk');
   deck(97.8,100.75,-34.8,-3.5);
   deck(80.6,83.6,-27,-3.5);
   for(const [n,s] of [[-26.4,-23.5],[-13.35,-10.35]]){
     deck(83.6,97.8,n,s);
     for(const z of [n,s])rail(83.6,97.8,z-.044,z+.044,upper);
   }
   for(const [x,n] of [[97.8,-34.8],[83.6,-27]]){
     for(const [a,b] of [[n,-26.4],[-23.5,-13.35],[-10.35,-3.5]])rail(x-.044,x+.044,a,b,upper);
   }
   for(const [n,s] of [[-27,-13.35],[-10.35,-3.5]])rail(80.56,80.64,n,s,upper);
   rail(100.71,100.79,-34.8,-3.5,upper);
   rail(80.6,83.6,-27.04,-26.96,upper);
   rail(97.8,100.75,-3.54,-3.46,upper);
   for(const x of [80.85,100.5]){
     for(const z of [-26.16,-23.74,-18.4,-13.11,-10.59,-4.24])rig(x,z,.28,.32,3.4,'post');
   }
   for(const [x,z] of [[90.8,-26.16],[89.3,-13.11]])rig(x,z,.32,.32,3.4,'post');
   for(const x of [98.05,100.5])rig(x,-34.42,.28,.32,3.4,'post');
   pack(81.11,-18.78,.78,2.04,1.16,upper);
   pack(98.29,-29.56,.72,1.72,1.03,upper);
   pack(100.27,-7.1,.74,1.74,.98,upper);

   // The pump shed occupies the east shoulder, clear of the bridge mouth.
   for(const x of [104.78,111.4])for(const z of [-36.43,-29.55])rig(x,z,.32,.32,4.36,'post');
   block('deck',104.3,111.88,-36.92,-29.06,floor+4.36,floor+4.6,'visor');
   for(const z of [-35.53,-30.43])rig(108.09,z,4.88,1.52,1.81,'pump');
   rig(111.36,-30.75,.54,1.84,2.1,'panel');
   for(const z of [-36.9,-29,-18.4,-7,1.5])rig(101.6,z,.32,.37,6.95,'rack');
   rig(71.48,-38,.24,.24,6.2,'light');
   for(const z of [-13.98,1.22])item(70.39,z,.24,.24,upper,6.2,'rig').detail='light';
   for(const z of [-33.2,-14.8,2.48])rig(110.87,z,.24,.24,6.2,'light');
   // The portal is a real overhead obstruction when firing from a high deck.
   solid('beam',80.3,94.8,-39.23,-38.77,floor+4.32,floor+5.3,'portal',false);
   for(const x of [80.5,94.6])rig(x,-39,.4,.4,5.24,'post');
   rig(106.86,-12.32,2.77,5.52,2.22,'flatbed');
   for(const [x,z,w,d,h] of [[83.9,-32.62,1.65,2.4,1.18],[83.92,-30.58,1.65,1.58,.94],
      [76.84,1.91,1.47,1.54,1.44],[77.39,3.82,2.28,1.47,1.65],
      [88.5,1.16,2.43,1.31,1.21],[90.52,1.15,1.38,1.32,.88],
      [106.75,-27.1,2.1,2.41,1.57],[109.1,-27.1,2.24,2.4,2.26],
      [106.79,-17.9,2.26,1.61,1.22],[108.65,-2,2.03,1.86,1.36],
      [96.45,-21.52,1.32,1.53,1.32]])pack(x,z,w,d,h);
   item(108.63,-6.38,2.67,6.34,floor,2.68,'container');
   for(const [x,z,w,d] of [[109.3,-20.1,2.36,4.59],[109.31,4.64,2.36,5.44]])
     item(x,z,w,d,floor,.64,'rim');
 }
 // Keep the draw lists in local metres. Move every wall, rail, stair
 // and deck together, including the invisible ray-only supports.
 const worldArt=art.slice();
 for(let j=startArt;j<art.length;j++){
   const local={...art[j]};
   if(art[j].x1==null)worldArt[j]=(j<tankArt?factory:tanks).move({...local});
   art[j]=local;
 }
 for(let j=startBlock;j<solids.length;j++)(j<tankBlock?factory:tanks).move(solids[j]);
 for(let j=startFloor;j<floors.length;j++)(j<tankFloor?factory:tanks).move(floors[j]);
 return {staffGate,staffOne,art,worldArt,factory,tanks,bridgeDeck,transfer,approach,shoulders,parcels,grades,flights,level,zone,spanEnd,spanStart,cable,river,lineAt,docks,southSpan,multilevel,inNorth,inWorks,shore,top:northLimit,right:eastLimit};
}

;
'use strict';
// Local quay coordinates. From the zip landing the glass stairs and the
// yellow service stair return to the lobby. The west wing has its own
// enclosed flight into the meeting room facing the north road.
function createPortSector(S){
 const {slab,plaza,wall,beam,prop,crate,rail,steps}=S;
 const y=-7.34,upper=-3.74,navy=0x1b3c54,petrol=0x126879,teal=0x23919c,ink=0x1e303b,
    ivory=0xdce2db,slate=0x48606e,alloy=0x9caeb6,sun=0xefa625,ochre=0xb96317,
    rust=0xb04b2a,deck=0x687780,concrete=0x9ca7ab,ice=0xb7c9cb,
    gold=0xda9834,brass=0xb98542,wood=0x946543,amberWall=0xd99839,cream=0xe3d6c5,
    black=0x262929,coffee=0x4a382d,smoke=0x39444a,brown=0x7f4024;
 const gates=[[41,46],[57,62]],legs=[-77.1,-71.5],tracks=[48,54.7];
 const apron=[[-78,-38,30,71.5],[-82,-78,30,39],[-78,-42.5,71.5,76]];
 // The diagonal nosing is a real clipping edge on both floors; leave
 // the southern half of the upper lip clear for the cable landing.
 const corner=[[-42.5,71.5],[-38,71.5],[-42.5,76]];
 for(const rect of apron)slab(...rect,y,concrete);
 plaza(corner,y,concrete);
 for(const [n,s] of gates)slab(-86,-78,n,s,y,deck);
 slab(-96,-86,35,68,y,0x516771);
 const seawalls=[[-72,-61,30,30.22],[-53,-38,30,30.22],[-38.22,-38,30,37],[-38.22,-38,45,52.9]];
 for(const a of seawalls)wall(...a,y,y+2.58,0x84949b);
 const edges=[[-82,30,-82,39],[-82,39,-78,39],[-78,39,-78,41],[-78,46,-78,57],[-78,62,-78,76],
   [-78,76,-42.5,76]];
 const turn=Math.PI/4;
 rail(-38,71.5,-42.5,76,y,sun);
 for(const [n,s] of gates)edges.push([-86,n,-78,n],[-86,s,-78,s]);
 for(const e of edges)rail(...e,y,sun);
 for(const e of [[-96,35,-86,35],[-96,68,-86,68],[-96,35,-96,68],[-86,35,-86,41],[-86,46,-86,57],[-86,62,-86,68]])rail(...e,y,ice);
 // Portal crane. The four rail wheels, the girders and the slung box
 // participate in collision, including rays fired from the balcony.
 for(const x of legs)for(const z of tracks){
   prop(x,z,1.42,2.12,y,1.21,false);
   prop(x,z,.83,.93,y+1.21,8.47,false);
 }
 for(const z of tracks)beam(-98,-67,z-.31,z+.31,y+9.58,y+10.52,false);
 beam(-84,-81.5,48.34,54.36,y+4.53,y+7.08,false);

 const decks=[
   [-69,-63,44,54,0x776e60],[-63,-60,44,46.5,0x776e60],[-60,-58,44,54,0x776e60],
   [-69,-58,54,58,0x776e60],[-69,-58,58,64,wood],
   [-58,-41.5,53,59,cream],[-41.5,-38.5,53,55,cream],[-38.5,-38,53,66,cream],
   [-58,-47.5,59,66,cream],[-44.5,-41.5,59,66,cream],[-41.5,-38.5,62,66,cream],
   [-58,-38,66,71.5,concrete],[-58,-42.5,71.5,76,concrete]
 ];
 plaza(corner,upper,concrete,2);
 for(const [l,r,n,s,c] of decks)slab(l,r,n,s,upper,c,2);
 // The west overlook is cantilevered over the loading lane. Its angled
 // nose fits between the two gantry frames, without covering either gangway.
 const overlook=[[-69,47.8],[-75.6,50.4],[-75.6,56],[-69,62.52]];
 const {edges:westOutline}=plaza(overlook,upper,wood,2);
 for(let i=1;i<overlook.length;i++)rail(...overlook[i-1],...overlook[i],upper,brass);
 for(const z of [51.51,55.27])beam(-75.46,-69,z-.128,z+.128,upper-.51,upper-.2,ink);
 beam(-73.27,-69,58.03,58.26,upper-.51,upper-.2,ink);
 const flights=[[-63,-60,46.5,54,y,upper,slate],[-47.5,-44.5,59,66,y,upper,cream],[-41.5,-38.5,55,62,upper,y,slate]];
 for(const [l,r,n,s,a,b,c] of flights)steps(l,r,n,s,a,b,22,'z',true,c);
 for(const e of [[-69,62.52,-69,64],[-69,64,-58,64],[-58,64,-58,76],[-58,76,-42.5,76]])
   rail(...e,upper,slate);
 rail(-38,71.5,-39.3,72.8,upper,slate);
 for(const [x,z] of [[-68.81,63.78],[-58.08,63.78],[-57.74,75.58],[-50.47,75.58],[-43.64,75.58],[-38.46,70.34]])
   prop(x,z,.39,.39,y,3.46,smoke);
 // Full-height glazing, limestone panels, warm cladding and the black
 // frames of the four walk-through doors each have exact collision.
 const glassPanels=[],doors=[];
 const roof=upper+3.52;
 function panel(x,z,a,b,c,f=y){
   const l=Math.min(x,a),r=Math.max(x,a),n=Math.min(z,b),s=Math.max(z,b);
   const g=c==='glass',p=wall(l-(x===a?.1:0),r+(x===a?.1:0),n-(z===b?.1:0),s+(z===b?.1:0),f,f===y?upper-.2:roof,g?false:c);
   if(g)glassPanels.push([x,z,a,b,f-y]);
   return p;
 }
 function door(x,z,a,b,f=y){
   const across=z===b;
   beam(x-(across?0:.14),a+(across?0:.14),z-(across?.14:0),b+(across?.14:0),f+2.65,f===y?upper-.2:roof,black);
   doors.push([x,z,a,b,f-y]);
 }
 // The departure hall follows the channel towards the diagonal launch
 // track. Leave the inlet by the garden open, and keep the zip landing
 // on its original bevel. Both levels have a west door onto the quay.
 const wing=[[-38,53],[-20.5,70.5],[-27,77],[-38,71.5]];
 const lower=plaza(wing,y,concrete);
 beam(-38,-20.5,53,77,roof,roof+.33,false).edges=lower.edges;
 // Split the upper floor at the actual stairwell. All four sloped
 // edges meet the same window line on both storeys.
 for(const face of [
   [wing[0],[-33,58],[-33,74],wing[3]],
   [[-33,58],[-30,61],[-30,63.75],[-33,63.75]],
   [[-33,70.75],[-30,70.75],[-30,75.5],[-33,74]],
   [[-30,61],wing[1],wing[2],[-30,75.5]]
 ])plaza(face,upper,cream,2);
 flights.push([-33,-30,63.75,70.75,y,upper,slate]);
 steps(-33,-30,63.75,70.75,y,upper,22,'z',true,slate);
 rail(-33,63.75,-30,63.75,upper,brass);
 for(const x of [-33,-30])rail(x,63.75,x,70.63,upper,brass);
 for(const f of [y,upper]){
   panel(-38,66,-38,66.29,black,f);
   door(-38,66.29,-38,70.91,f);
   panel(-38,70.91,-38,71.5,black,f);
 }
 // Each side uses the same local tangent and inward normal for the
 // glass collision, upholstered seats, mullions and fascia.
 const glazing=wing.slice(0,3).map(([x,z],i)=>{
   const [u,v]=wing[i+1],w=Math.hypot(u-x,v-z),a=Math.atan2(z-v,u-x);
   const side=siteFrame(x,z,a),[mx,mz]=side.point(w/2,0);
   orientBox(wall(mx-w/2,mx+w/2,mz-.1,mz+.1,y,roof,false),a);
   return {side,w};
 });
 // Allow a heavy guard to walk between the window ends and the seats.
 const benchRows=[[0,5.7,3.48],[0,19.19,4.18],[2,4.51,3.27]];
 // Use the padded seat as a normal step. The raised back and two armrests
 // only support the foot where the upholstery actually rises above it.
 const cushion=.54;
 function seatTrim(x,z,w,d,f,top){
   const trim=prop(x,z,w,d,f+cushion,top-cushion,false);
   trim.stand=trim.stepOnly=true;
   return trim;
 }
 for(const [i,u,w] of benchRows)for(const f of [y,upper]){
   const side=glazing[i].side;
   orientBox(prop(...side.point(u,.91),w,.91,f,cushion,false),side.yaw);
   orientBox(seatTrim(...side.point(u,.593),w,.268,f,.982),side.yaw);
   for(const s of [-1,1])orientBox(seatTrim(...side.point(u+s*(w-.117)/2,.921),.117,.901,f,.725),side.yaw);
 }
 for(const f of [y,upper]){
   const up=f===upper;
   panel(-68.9,44.1,-65.6,44.1,'glass',f);
   if(up)panel(-65.6,44.1,-62,44.1,'glass',f);else door(-65.6,44.1,-62,44.1);
   panel(-62,44.1,-58.1,44.1,up?'glass':cream,f);
   if(up){
     panel(-68.9,44.1,-68.9,48.9,'glass',upper);
     door(-68.9,48.9,-68.9,51.72,upper);
     panel(-68.9,51.72,-68.9,52,black,upper);
   }else panel(-68.9,44.1,-68.9,52,black);
   if(up)panel(-68.9,52,-68.9,57.9,amberWall,f);
   else{door(-68.9,52,-68.9,55);panel(-68.9,55,-68.9,57.9,cream)}
   panel(-58.1,44.1,-58.1,53,up?amberWall:'glass',f);
   panel(-68.9,57.9,-65.8,57.9,amberWall,f);
   door(-65.8,57.9,-62.5,57.9,f);
   panel(-62.5,57.9,-58,57.9,'glass',f);
   panel(-58,53.1,-54.7,53.1,up?'glass':cream,f);
   if(up)panel(-54.7,53.1,-51.4,53.1,'glass',f);
   else beam(-54.7,-51.4,53,53.2,y+2.8,upper-.2,cream);
   panel(-51.4,53.1,-43.9,53.1,up?black:cream,f);
   panel(-43.9,53.1,-38.1,53.1,'glass',f);
   panel(-38.1,53.1,-38.1,61,black,f);
   panel(-38.1,61,-38.1,65.9,'glass',f);
   panel(-57.9,57.9,-57.9,60.2,black,f);
   door(-57.9,60.2,-57.9,63.4,f);
   panel(-57.9,63.4,-57.9,65.9,amberWall,f);
   panel(-57.9,65.9,-54.3,65.9,'glass',f);
   door(-54.3,65.9,-51.1,65.9,f);
   panel(-51.1,65.9,-47.5,65.9,coffee,f);
   if(!up){
     wall(-47.5,-44.5,65.83,66,y,y+2.74,smoke);
     door(-44.5,65.9,-41.5,65.9);
     panel(-41.5,65.9,-38.1,65.9,'glass');
   }
 }
 // Both opened leaves and their brass rails point out to the landing.
 // Their narrow-phase rectangles are as oblique as the drawn panels.
 const leaves=[];
 for(const s of [-1,1]){
   const x=-52.7+s*1.849,z=66.636,a=-s*1.205;
   leaves.push([x,z,a,s]);
   orientBox(prop(x,z,1.53,.132,upper,2.57,false),a);
 }
 // Washlight niche above a glass stair. The landing stays clear including
 // at the low end of the sloping skylight.
 panel(-47.85,58.1,-47.85,65.9,'glass',upper);
 panel(-47.85,57.88,-47.85,58.1,coffee,upper);
 panel(-47.85,53.1,-47.85,54,coffee,upper);
 door(-47.85,54,-47.85,57.88,upper);
 panel(-44.26,59.1,-44.26,65.9,'glass',upper);
 panel(-41.7,55,-41.7,62,'glass',upper);
 panel(-68.9,52,-65.65,52,'glass',upper);
 door(-65.65,52,-63.22,52,upper);
 beam(-69.3,-57.7,43.76,58.36,roof,roof+.33,smoke);
 beam(-58.09,-47.82,52.62,66.29,roof,roof+.33,smoke);
 beam(-47.82,-37.84,52.62,59.08,roof,roof+.33,smoke);
 beam(-44.27,-37.84,59.08,66.29,roof,roof+.33,smoke);
 // A ray through the skylight should meet the tilted glass, not the
 // entire bounding cuboid above the stair.
 const skylight=beam(-47.82,-44.26,59,66,roof-.94,roof+.11,false);
 skylight.bank=[roof,0,-.12,roof,0,-.12];
 beam(-55,-47.82,66.29,69.47,roof-.09,roof+.23,smoke);
 // A real passage runs through the wheelhouse to the aft deck.
 const cabin=[[-95,-93.15,58,58.18],[-90.85,-89,58,58.18],
  [-95,-93.15,64.82,65],[-90.85,-89,64.82,65],
  [-95,-94.82,58.18,64.82],[-89.18,-89,58.18,64.82]];
 for(const a of cabin)wall(...a,y,y+3.18,a[2]===58.18?false:ivory);
 for(const z of [58,64.82])beam(-93.15,-90.85,z,z+.18,y+2.52,y+3.18,petrol);
 beam(-95.24,-88.76,57.76,65.24,y+3.18,y+3.4,navy);

 const cans=[[-47.63,34.06,1,navy],[-68,72.85,1,rust],[-93,42.8,0,rust],
   [-89.3,38.3,1,petrol],[-88.55,53.25,0,navy]];
 // Only the five grounded containers have a reachable, load-bearing lid.
 // Keep the crane's slung load as an overhead beam.
 for(const [x,z,wide] of cans)prop(x,z,wide?6:2.46,wide?2.46:6,y,2.55,false).style='container';
 const loads=[
   [-70.7,35.9,1.95,1.45,1.28,ivory],[-70.2,37.4,1.58,1.38,.87,slate],
   [-51.93,34.47,2.27,1.93,1.31,slate],[-40,46.12,1.83,1.68,1.31,petrol],
   [-46.21,49.9,2.24,1.34,1.16,slate],[-74.9,54.65,1.57,1.32,1.44,teal],
   [-73.3,67.9,2.42,1.71,1.38,petrol],[-55.54,71.88,2.38,1.84,1.49,ice],
   [-55.28,70.2,1.78,1.32,.98,ochre],[-42.34,69.94,1.86,2.55,1.38,ice],
   // Fit the case between the east stringer at -60 and the glass at -58.2.
   // A wider case protruded 49 cm through the rail and caught the last steps.
   [-59.1,48.06,1.52,2.2,1.4,petrol],[-62.6,62.9,2.43,1.53,1.28,ice],
   [-60.81,67.45,1.87,1.92,1.51,teal],[-93.7,54.97,2,1.6,1.12,ice],
   [-94.09,49.16,1.72,2.21,1.53,sun],[-88.26,47.99,1.88,1.97,.97,teal],
   [-67.41,59.03,1.92,1.5,1.26,black,upper],[-60.3,58.7,2.62,1.35,1.56,ice,upper],
   [-56.73,71.2,1.62,3.54,1.32,smoke,upper],[-54.98,71.58,1.68,1.52,.94,brown,upper],
   // Turn the same case lengthwise so the zip exit has a straight approach.
   [-39.25,67.68,1.69,2.38,1.18,ink,upper],[-51,55.32,1.8,1.46,1.5,slate,upper]
 ];
 for(const [x,z,w,d,h,c,b=y] of loads)crate(x,z,w,d,b,h,c);
 for(const x of [-94.3,-89.7])for(const z of [60.23,62.77])prop(x,z,.15,1.09,y+.91,.64,false);
 // Truck, island table, check-in desk and the long upholstered seats.
 prop(-65.65,36.1,7.17,2.78,y,2.65,false).rounding=.4;
 const counters=[
   [-94.3,61.5,.98,3.94,.91,slate],[-89.7,61.5,.98,3.94,.91,slate],
   [-66.85,48.66,1.88,4.31,.93,black],[-48.61,55.86,5.18,1.07,1.12,cream],
   [-66.81,45.29,3.54,1.21,.96,smoke,upper],
   [-48.22,60.89,.52,3.42,.94,brown,upper]
 ];
 for(const [x,z,w,d,h,c,f=y] of counters)prop(x,z,w,d,f,h,c);
 const seats=[[-56.72,58.12,2.63,1,y],[-56.72,64.45,1.75,1,y],[-50.26,63.51,2.74,1,y],
   [-56.86,58.12,3.73,1,upper],[-56.86,64.61,1.93,1,upper],[-50.39,61.56,5.28,-1,upper],[-67.98,55.01,3.84,1,upper]];
 for(const [x,z,d,q,f] of seats){
   prop(x,z,1.06,d,f,cushion,false).rounding=.114;
   seatTrim(x-q*.39,z,.273,d,f,1.018);
   for(const s of [-1,1])seatTrim(x,z+s*(d/2-.102),1.03,.19,f,.795);
 }
 const planters=[[-55.85,54.11,y],[-48.58,60.26,y],[-40.35,64.91,y],[-68.275,57.36,y],
   [-67.86,46.9,upper],[-59.08,56.89,upper],[-56.8,54.1,upper],[-48.42,65.33,upper],[-49.12,68.41,upper],
   [-21.61,70.49,y],[-27.13,76.09,upper]];
 for(const [x,z,f] of planters)prop(x,z,.82,.82,f,.75,false).rounding=.41;
 function level(x,z,h){
   if(h<(y+upper)*.5)return 1;
   for(const [l,r,n,s] of flights)if(x>=l&&x<=r&&z>=n&&z<=s)return 2;
   if(h>=upper-.12&&(x>=-38&&z>=53||x>=-42.5&&z>=71.5&&x+z<=33.5))return 2;
   if(h>=upper-.12&&x< -69&&inQuay(westOutline,x,z))return 2;
   if(h>=upper-.12)for(const [l,r,n,s] of decks)if(x>=l&&x<=r&&z>=n&&z<=s)return 2;
   return 1;
 }
 const names=['驾驶舱','驳船','登船桥','观景廊','转运厅','南岸','起重机','货场','控制室','会议室','待客厅','滑索平台','玻璃梯','候船廊'].map(v=>'码头 · '+v);
 function zone(x,z,h){
   if(x>=-38&&z>=53)return names[13];
   if(x<=-86)return names[x>=-95&&x<=-89&&z>=58&&z<=65?0:1];
   if(x< -78&&z>=40)return names[2];
   const up=level(x,z,h)===2;
   if(up&&x< -69)return names[3];
   if(x>=-69&&x<=-58&&z>=44&&z<58)return names[up?(z<52?8:3):9];
   if(x>=-58&&z>=53&&z<66){
     if(x>=-47.85&&x<=-44.26&&z>=59)return names[12];
     return names[up?10:4];
   }
   if(up)return names[z>=66?11:3];
   return names[z>=64?5:x< -69&&z>=39?6:7];
 }
 const points=[['码头门廊',-76,36,y],['码头驳船',-91,50,y],['码头转运厅',-53,58,y],
   ['码头观景廊',-65,55.5,upper],['码头滑索',-41,71.5,upper],['码头待客厅',-53,61,upper],
   ['码头候船廊一层',-26,70,y],['码头候船廊二层',-26,70,upper]];
 function draw(K,G,D){
   const {T,box,beam,mesh,sign,mobile}=K;
   const {white,amber,red,blue,patch,hazard,screen,signpost,cyl}=D;
   const pi=Math.PI,half=pi/2,seal=0x132632,glass=0x23566c;
   // Local metres above the quay, shared by the two pier approaches.
   const B=(x,h,z,w,t,d,c,a=0,b=0,r=0)=>box(x,y+h,z,w,t,d,c,a,b,r);
   const A=([x,h,z],[u,v,q],w,c,d=w)=>beam([x,y+h,z],[u,y+v,q],w,c,d);
   const line=(x,z,u,v,w,c,h=.011)=>B((x+u)/2,h,(z+v)/2,Math.hypot(u-x,v-z),.012,w,c,-Math.atan2(v-z,u-x));
   const shade=(x,z,w,d)=>patch(x,y,z,w,d);
   // Quay wall, expansion seams, rubbing strips and marine reflectors.
   for(const [l,r,n,s] of seawalls){
     const east=r-l<s-n,len=east?s-n:r-l,x=(l+r)/2,z=(n+s)/2;
     function rib(u,h,w,t,d,c){B(x+(east?0:u),h,z+(east?u:0),east?d:w,t,east?w:d,c)}
     rib(0,2.49,len,.2,.33,slate);rib(0,.42,len,.83,.26,slate);rib(0,.89,len,.09,.27,sun);
     const k=Math.ceil(len/4.4);
     for(let i=0;i<=k;i++)rib((i/k-.5)*(len-.2),1.24,.13,2.5,.31,alloy);
   }
   for(const [x,z,u,v] of [[-82,30,-82,39],[-82,39,-78,39],[-78,39,-78,76],[-78,76,-42.5,76]]){
     const across=z===v,L=across?u-x:v-z;
     function edge(h,t,d,m){B((x+u)*.5,h,(z+v)*.5,across?L:d,t,across?d:L,m)}
     edge(-2.12,4,.61,slate);edge(-.29,.33,.82,alloy);edge(-2.97,.19,.7,ochre);
     const n=Math.ceil(L/3.8);
     for(let j=0;j<n;j++){
       const a=(j+.5)*L/n,X=x+(across?a:0),Z=z+(across?0:a);
       B(X,-1.71,Z,across?.45:.93,3.2,across?.93:.45,ink);
       B(X,-.46,Z,across?.47:.95,.14,across?.95:.47,sun);
     }
   }
   for(const [x,z,u,v] of edges)line(x,z,u,v,.25,ink,.036);
   for(const [n,s] of gates){
     const z=(n+s)*.5;
     B(-82,-.43,z,8.1,.47,4.7,slate);
     for(const q of [n+.21,s-.21]){
       B(-82,-.28,q,8.11,.32,.53,sun);
       line(-85.98,q,-78,q,.17,sun);
       for(const x of [-85.23,-78.77])B(x,-2,q,.35,3.41,.35,ink);
     }
     for(let j=0;j<=10;j++)line(-85.92+.78*j,n+.42,-85.92+.78*j,s-.42,.042,ink);
     for(const x of [-85.2,-83.9,-82.6])for(const j of [-1,1])line(x,z,x+.51,z+j*.62,.138,ivory,.025);
     for(const x of [-85.6,-78.4])for(const q of [n,s])B(x,1.13,q,.1,.12,.11,blue);
   }

   // Chamfered sea wall and fascia. Both the floor and the cable aim at
   // the actual corner, so the water below is visible from the landing.
   B(-40.25,-1.85,73.75,6.38,3.6,.79,slate,turn);
   for(const h of [-2.95,-.19,3.41]){
     B(-40.25,h,73.75,6.38,.31,.82,black,turn);
     B(-40.25,h+.129,73.75,6.4,.081,.85,h>0?gold:ice,turn);
   }
   // The zip now approaches over the diagonal edge, clear of the long
   // south guard. Mark both posts and the exact usable gap in the curb.
   for(const x of [-42.5,-39.3]){
     B(x,4.182,33.5-x,.117,1.164,.117,sun,turn);
     B(x,4.779,33.5-x,.129,.083,.129,white,turn);
   }
   for(let i=0;i<10;i++){
     const x=-42.38+.311*i;
     B(x-.21,3.626,33.5-x-.21,.17,.019,.5,sun,turn+.3);
   }
   for(const z of [37.34,44.64])line(-49.8,z,-38,z,.126,ivory);
   for(const x of [-61,-53])line(x,30,x,38,.107,ivory);
   for(const z of [32.1,37.47])line(-81.93,z,-61,z,.14,ivory);
   for(const x of [-77.4,-70.4,-61.2,-52.6,-43.35]){
     for(const j of [-1,1])line(x+.78,40.5,x,40.5+j*.65,.18,ivory);
   }
   for(const x of legs)for(const u of [x-.18,x+.18]){
     line(u,39.3,u,73.8,.16,ink);line(u,39.3,u,73.8,.075,alloy,.024);
   }
   for(const z of [43.5,59.5]){
     for(const k of [-1,1])line(-78,z+k*1.69,-68,z+k*1.69,.1,sun,.021);
     for(let j=0;j<6;j++)line(-77.58+j*.43,z-1.36,-77.58+j*.43,z+1.36,.19,ivory,.032);
   }
   shade(-58,55,35,26);shade(-47.9,66,21.4,18.4);shade(-74,51,12.1,14.8);
   function container(x,z,wide,c,b=0){
     function panel(u,h,v,l,t,d,m){B(x+(wide?u:v),b+h,z+(wide?v:u),wide?l:d,t,wide?d:l,m)}
     panel(0,1.275,0,5.94,2.41,2.34,c);
     for(const h of [.08,2.47])panel(0,h,0,6,.16,2.46,ink);
     for(const j of [-1,1]){
       panel(j*2.9,1.27,0,.19,2.48,2.44,slate);
       for(const f of [-1,1])panel(j*2.99,1.28,f*.52,.04,2.17,.082,ice);
       panel(j*2.99,1.28,0,.04,.125,.86,sun);
       panel(j*2.996,1.28,0,.043,2.13,.08,ink);
       panel(j*2.38,1.88,0,.61,.38,2.434,ivory);
       panel(j*2.38,1.9,0,.43,.079,2.45,c);
       panel(j*2.38,1.784,0,.43,.023,2.45,ink);
       panel(j*2.9,.153,0,.21,.21,2.478,ice);
       panel(j*2.9,2.4,0,.21,.21,2.478,ice);
     }
     const k=mobile?8:12,rib=new T.Color(c).multiplyScalar(.72);
     for(let i=0;i<k;i++)panel((i/(k-1)-.5)*3.86,1.26,0,.112,2.24,2.416,rib);
     if(!b)shade(x,z,wide?9:4,wide?4:9);
   }
   for(const [x,z,w,c] of cans)container(x,z,w,c);

   // Service vehicle at the north exit. The dark wraparound windshield
   // faces the broken section of the terminal wall from across the apron.
   const truck=(u,h,v,w,t,d,c,a=0)=>B(-65.65+u,h,36.1+v,w,t,d,c,0,a);
   shade(-65.65,36.1,9.57,4.52);
   truck(0,.63,0,7.17,.59,2.75,black);
   truck(-.86,1.76,0,5.43,1.8,2.65,ivory);
   truck(-.86,1.19,0,5.44,.54,2.69,0x05679c);
   truck(-.86,2.6,0,5.48,.13,2.74,ice);
   truck(2.47,1.77,0,1.32,1.98,2.53,0x0476ad);
   truck(2.57,1.96,0,1.39,.99,2.58,navy);
   truck(3.17,1.91,0,.17,1.14,2.6,glass,.31);
   truck(3.34,1.11,0,.45,.48,2.66,ice);
   truck(2.53,2.55,0,1.52,.2,2.75,ivory);
   truck(3.59,1.17,0,.063,.29,1.56,black);
   for(const s of [-1,1]){
     for(const u of [-2.39,-1.16,2.61]){
       cyl(-65.65+u,y+.449,36.1+s*1.23,.456,.34,black,10,0,half);
       cyl(-65.65+u,y+.449,36.1+s*1.42,.22,.061,alloy,8,0,half);
     }
     truck(3.58,1.24,s*1.027,.044,.135,.495,white);
     truck(-3.59,.86,s*1.21,.05,.23,.185,red);
     for(let k=0;k<3;k++)truck(-.89+k*.36,1.93,s*1.333,.168,.64,.041,petrol,-.34);
   }
   // High-contrast limestone and brass edging at each through door,
   // glass mullions shared between the upper lounge and arrival hall.
   function frontage(x,z,a,b,f){
     const across=z===b,w=across?a-x:b-z;
     return [w,(u,h,l,t,d,c)=>B((x+a)/2+(across?u:0),f+h,(z+b)/2+(across?0:u),across?l:d,t,across?d:l,c)];
   }
   for(const g of glassPanels){
     const [w,rib]=frontage(...g),h=g[4]?3.52:3.4;
     rib(0,h/2,w,h,.064,D.glass);
     rib(0,.155,w,.31,.202,smoke);
     rib(0,h-.149,w,.298,.206,black);
     rib(0,.336,w,.057,.218,brass);
     const n=Math.ceil(w/2.69);
     for(let i=0;i<=n;i++)rib((i/n-.5)*(w-.092),h/2,.09,h,.186,black);
   }
   for(const g of doors){
     const [w,rib]=frontage(...g);
     for(const s of [-1,1]){
       rib(s*(w/2-.053),1.36,.17,2.72,.34,black);
       rib(s*(w/2+.018),1.36,.035,2.72,.39,gold);
     }
     rib(0,2.67,w,.113,.395,brass);
     rib(0,2.609,w*.71,.056,.303,white);
     rib(0,.016,w,.032,.497,smoke);
   }
   // A narrow strip of water separates the angled departure hall from
   // the garden. Its roof and soffit stop on the same cut as the glass.
   const canopy=new T.BufferGeometry();
   canopy.setAttribute('position',new T.Float32BufferAttribute(
     [roof,roof+.33].flatMap(f=>wing.flatMap(([x,z])=>[x,f,z])),3));
   canopy.setIndex([0,1,2,0,2,3,4,6,5,4,7,6]);canopy.computeVertexNormals();
   mesh(canopy,smoke);
   // Mitered courses follow the three glazed edges, including the bevel
   // at the zip end. Only the roof skin rises; the old soffit stays put.
   const normals=wing.map(([x,z],i)=>{
     const [u,v]=wing[(i+1)%4],w=Math.hypot(u-x,v-z);
     return [(v-z)/w,(x-u)/w];
   });
   const miters=normals.map(([a,b],i)=>{
     const [c,d]=normals[(i+3)%4],scale=1/(1+a*c+b*d);
     return [(a+c)*scale,(b+d)*scale];
   });
   const course=(offset,h,rise=0)=>wing.map(([x,z],i)=>{
     // Stop the lower cladding at the quay instead of extending onto it.
     if(h<1&&(i===0||i===3))return [x,y+h,z+offset/normals[i?2:0][1]];
     return [x+offset*miters[i][0],y+h+(i===1||i===2?rise:0),z+offset*miters[i][1]];
   });
   function skin(a,b,c,count=4){
     const g=new T.BufferGeometry(),points=[];
     for(let i=0;i<count;i++){
       const j=(i+1)%4;
       points.push(...a[i],...b[i],...b[j],...a[i],...b[j],...a[j]);
     }
     g.setAttribute('position',new T.Float32BufferAttribute(points,3));
     g.computeVertexNormals();mesh(g,c);
   }
   const rise=2.14,crown=course(.48,7.85,rise),lip=course(.48,7.67,rise);
   skin(course(.205,7.26),course(.205,7.67,rise),0x30353a);
   skin(course(.205,7.67,rise),lip,0x12171d);
   skin(lip,crown,0x171e25);
   skin(course(.317,6.89),course(.317,7.366),0x171e25);
   skin(course(.317,7.366),course(.205,7.366),0x42474c);
   skin(course(.329,6.984),course(.329,7.059),white);
   skin([crown[0],crown[1]],[crown[3],crown[2]],0x47505a,1);
   // Raked graphite apron below the sill with a small silver return.
   skin(course(.095,-1.79),course(.35,-1.63),0x6e787d,3);
   skin(course(.35,-1.63),course(.61,.56),0x343b43,3);
   skin(course(.61,.56),course(.61,.665),ice,3);
   skin(course(.61,.665),course(0,.665),0x515960,3);
   B(-38,7.274,68.75,.25,.338,5.5,black);
   B(-38,3.5,68.75,.34,.2,5.5,slate);
   for(const [i,{side,w}] of glazing.entries()){
     const strip=(u,v,h,l,d,t,c)=>B(side.X(u,v),h,side.Z(u,v),l,t,d,c,side.yaw);
     const band=(h,d,t,c)=>strip(w/2,0,h,w+.045,d,t,c);
     band(3.53,.538,.468,0x404950);band(3.657,.573,.086,ice);
     band(7.162,.605,.63,black);
     band(3.286,.35,.051,white);
     for(const t of [.33,.67]){
       const extent=.21+rise*(i===0?t:i===1?1:1-t);
       strip(w*t,-.21,7.38+extent/2,.054,.036,extent,0x181f25);
     }
     const n=Math.ceil(w/2.87);
     for(const h of [0,3.6]){
       band(h+1.881,.048,2.59,D.glass);
       band(h+.34,.215,.68,0x2d343b);band(h+.658,.248,.073,h?alloy:ice);
       band(h+3.16,.227,.33,0x353c42);
       const lamps=i===2?2:3;
       const a=i===0?5:1;
       for(let j=0;j<lamps;j++){
         const len=(w-a-.96)/lamps,u=a+(j+.5)*len;
         strip(u,1.41,h+3.36,len-.2,.49,.341,black);
         strip(u,1.41,h+3.179,len-.45,.176,.035,white);
       }
       if(!mobile)strip(w/2,.19,h+.081,w-.45,.115,.162,wood);
     }
     for(let j=0;j<=n;j++){
       const u=w*j/n,edge=!j||j===n;
       if(!edge&&j===Math.ceil(n*.5)){
         // The leaning white frame replaces a mullion in each lower
         // curtain wall. Its foot is on the projecting marine sill.
         const dx=i===2?1.18:-1.18,dy=2.99,dz=.328;
         B(side.X(u,-.296),1.986,side.Z(u,-.296),.69,Math.hypot(dx,dy,dz),.21,
           ivory,side.yaw,-Math.atan2(dx,dy),Math.atan2(dz,Math.hypot(dx,dy)));
         strip(u,0,5.335,.146,.223,3.59,black);
       }else strip(u,0,3.574,edge?.32:.146,edge?.36:.223,7.19,edge?ivory:black);
       if(!edge&&!mobile)strip(u,.125,5.335,.058,.048,3.57,brass);
     }
   }
   // Two rows of warm leather cushions share the window bearings. The
   // low seats leave an open view over the zipline and the broken track.
   for(const [i,u,w] of benchRows)for(const h of [0,3.6]){
     const {side}=glazing[i];
     const seat=(v,r,l,d,t,c,k=0)=>B(side.X(u+k,v),h+r,side.Z(u+k,v),l,t,d,c,side.yaw);
     seat(.91,.228,w,.786,.367,coffee);
     seat(.593,.672,w,.268,.62,brown);
     seat(1.302,.228,w,.046,.051,brass);
     seat(1.596,.009,w+.14,.048,.016,brass);
     const n=Math.floor(w/1.01);
     for(let j=0;j<n;j++)seat(1.021,cushion-.075,w/n-.048,.688,.15,0xba6736,(j+.5-n/2)*w/n);
     for(const d of [-1,1])seat(.921,.553,.117,.901,.344,wood,d*(w-.117)/2);
   }
   // The stair void remains daylighted, with a luminous strip over each
   // stringer and a return band across the top landing.
   for(const x of [-33,-30]){
     B(x,6.986,67.25,.426,.28,7.72,black);
     B(x,6.83,67.25,.167,.044,7.61,white);
     B(x,3.46,67.25,.153,.263,7,wood);
   }
   for(const h of [0,3.6]){
     B(-37.829,h+1.713,59.54,.138,1.974,3.98,ink);
     sign(-37.751,y+h+1.713,59.54,3.733,1.741,screen,half);
     for(const j of [-1,1])B(-37.754,h+1.713,59.54+j*2.191,.133,2.578,.073,brass);
     B(-31.5,h+.017,71.88,3,.023,.12,brass);
     for(const x of [-31.98,-31.5,-31.02])B(x,h+.017,72.245,.208,.022,.201,ink,turn);
   }
   signpost(-38.19,y+6.635,68.6,2.673,'候船廊','P09   /   DEPARTURES',-half,'#ffc75b');
   signpost(-37.81,y+3.025,68.6,2.542,'码头大厅','P09   /   CHECK IN',half,'#79eeff');
   const floors=[[ -63.5,51,11.3,14.2 ],[-52.8,59.48,10.12,13.1],[-42.88,56.07,9.81,6.1]];
   for(const [x,z,w,d] of floors){
     B(x,7.41,z,w+.57,.24,d+.57,black);
     B(x,7.29,z,w+.59,.077,d+.59,brass);
     B(x,7.21,z,w+.42,.059,d+.405,ivory);
   }
   for(const [x,z,a,s] of leaves){
     B(x,4.885,z,1.53,2.57,.132,0x352826,a);
     for(const h of [3.681,6.08])B(x,h,z,1.504,.045,.149,0x634235,a);
     B(x+s*.214,4.91,z+.538,.043,1.83,.233,gold,a);
     if(!mobile)for(let j=1;j<7;j++)B(x,3.696+.34*j,z,1.48,.013,.139,coffee,a);
   }
   // A timber walk around the west tip shares both end cuts with the
   // railing and floor. Its floor lights continue into the upper doorway.
   for(let i=1;i<overlook.length;i++){
     const [x,z]=overlook[i-1],[u,v]=overlook[i];
     const a=Math.atan2(z-v,u-x),w=Math.hypot(x-u,z-v);
     const trim=(h,t,d,c)=>B((x+u)/2,h,(z+v)/2,w,t,d,c,a);
     trim(3.37,.43,.136,smoke);trim(3.483,.067,.169,brass);
     trim(3.192,.047,.159,white);
     const n=Math.ceil(w/2.38);
     for(let j=0;j<=n;j++){
       const q=j/n;
       B(x+(u-x)*q,4.601,z+(v-z)*q,.118,.049,.121,white,a);
     }
   }
   for(let j=0,n=mobile?12:22;j<n;j++){
     const t=(j+.5)/n,w=6.6/n;
     const north=47.8+t*2.6,south=62.52-t*6.52;
     B(-69-6.6*t,3.608,(north+south)*.5,w-.012,.015,south-north-4.64/n,j%5===1?0x946543:0xab805d);
   }
   B(-69.036,3.633,50.31,.167,.021,2.73,brass);
   B(-71.5,3.739,54.7,.988,.242,1.041,ink);
   B(-71.5,4.436,54.7,.869,.174,.994,black);
   for(const x of [-69.52,-70.23,-70.94]){
     for(const d of [-1,1])line(x+.216,50.33,x-.216,50.33+d*.39,.09,ivory,3.635);
   }
   signpost(-69.118,y+6.618,50.31,2.19,'控制室','PORT CONTROL',-half,'#78f1ff');
   signpost(-68.706,y+6.618,50.31,2.19,'观景廊','WEST DECK',half,'#ffc75b');
   // Light-grey terrace with a warm timber edge leading to the west wing.
   for(const [x,z,w,d] of [[-63.5,61,10.99,5.98],[-56.58,70.1,2.74,8.2],[-50.27,75.09,15.42,1.79]]){
     const n=Math.floor(d/(mobile?.48:.28));
     for(let j=0;j<n;j++){
       const v=z+(j+.5-n/2)*d/n;
       B(x,3.606,v,w,.014,d/n-.014,j%5===1?0x9f734e:0xac805c);
     }
   }
   B(-47.96,3.617,69.38,14.44,.022,.094,gold);
   B(-48.09,3.625,69.49,14.72,.019,.034,black);
   // The fascia stops at the sloped glass on each side of the stair.
   B(-51.4,7.07,69.39,7.31,.41,.218,smoke);
   B(-51.4,6.898,69.459,7.29,.087,.127,white);
   for(const [x,w] of [[-52.94,10.19],[-41.11,6.45]]){
     B(x,7.07,66.31,w,.41,.225,smoke);
     B(x,6.915,66.39,w-.07,.072,.102,white);
   }
   for(const [x,z,w,d] of [[-69,61,.21,6],[-63.5,64,11,.21],[-58,70,.21,12],[-50.25,76,15.5,.21]]){
     B(x,3.29,z,w,.38,d,black);B(x,3.456,z,w+.01,.092,d+.01,gold);
   }
   for(const [x,z,w,d] of [[-65.36,50,1.89,11.7],[-52.6,60.37,4.6,10.75],[-43.1,59.6,.31,12.61]]){
     B(x,3.616,z,w,.026,d,w>.5?0xb84d24:gold);
     for(const s of [-1,1])B(x+s*(w/2-.07),3.635,z,.033,.011,d,0xe4ac67);
   }
   // Sloping glass roof and two exposed return flights. The yellow cage
   // sits on the other side of the narrow aisle to the zipline station.
   const tilt=Math.atan2(.84,7),run=Math.hypot(.84,7);
   B(-46.04,6.7,62.5,3.57,.065,run,D.glass,0,0,tilt);
   for(const x of [-47.82,-46.04,-44.26])B(x,6.731,62.5,.114,.136,run,black,0,0,tilt);
   for(const x of [-47.755,-44.32]){
     B(x,6.683,62.5,.231,.274,run,ivory,0,0,tilt);
     B(x,6.517,62.5,.144,.051,run,white,0,0,tilt);
   }
   for(let j=0;j<=5;j++)B(-46.04,7.12-.84*j/5,59+7*j/5,3.72,.142,.123,black,0,0,tilt);
   for(const x of [-47.5,-44.5]){
     A([x,1.096,59],[x,4.696,66],.059,coffee);
     B(x,2.31,62.5,.054,.79,Math.hypot(7,3.6),D.glass,0,0,-Math.atan2(3.6,7));
     B(x,4.14,66,.165,1.01,.16,brass);
   }
   for(const z of [55,61.95]){
     for(const x of [-41.59,-38.4])B(x,5.35,z,.15,3.61,.15,gold);
     B(-40,6.95,z,3.37,.292,.185,gold);
     sign(-40,y+6.94,z+.098,2.04,.216,hazard,0);
   }
   for(let i=1;i<5;i++)B(-41.589,5.36,55+1.4*i,.164,3.31,.089,gold);
   for(const h of [3.68,6.78])B(-41.59,h,58.5,.168,.16,7.15,gold);
   // Polished check-in island. An angular illuminated mark and two
   // downlights behind it are visible from the top of the glass stair.
   B(-48.61,1.077,55.86,5.28,.116,1.14,coffee);
   B(-48.61,.23,56.407,5.09,.191,.036,brass);
   B(-48.61,.358,56.428,5.08,.033,.031,amber);
   B(-48.61,1.88,53.215,5.09,2.92,.119,0x8d694c);
   for(const s of [-1,1]){
     B(-48.61+s*.391,2.04,53.298,.64,.64,.096,ivory,0,turn);
     B(-48.61+s*.391,2.04,53.356,.38,.38,.036,wood,0,turn);
     B(-48.61+s*1.55,3.28,53.62,.318,.083,.24,white);
     patch(-48.61+s*1.55,y,54.4,3.56,2.55,D.pool);
     B(-48.61+s*1.66,1.367,55.79,.86,.482,.127,black);
     sign(-48.61+s*1.66,y+1.367,55.717,.763,.397,screen,pi);
   }
   // Broken masonry frames the passage onto the truck apron. Fragments
   // cling to the jambs, away from the opening's walking line.
   for(const s of [-1,1]){
     for(let j=0;j<6;j++)B(-53.05+s*(1.68+.05*Math.cos(j*5)),.255+.46*j,53.11,.25+.08*(j%3),.57,.38,j%2?smoke:alloy,0,.17*s*(j%3));
     for(let j=0;j<5;j++){
       const h=.36+j*.51;
       A([-53.05+s*1.76,h,53.228],[-53.05+s*(1.91+.099*(j%3)),h+.19*(j%2?1:-1),53.228],.037,coffee);
     }
     for(let i=0;i<3;i++)B(-53.05+s*(.25+i*.54),2.84+.057*(i%2),53.088,.689,.273,.349,smoke,0,-.21*s);
   }
   for(const [x,z,f] of planters){
     cyl(x,f+.37,z,.399,.74,ivory,10);
     cyl(x,f+.734,z,.422,.095,brass,10);
     if(!mobile&&x===-48.58)G.bush(x,f+.762,z,.87);
     else G.hedge(x,f+.762,z,.45,.45,.91);
   }
   for(const [x,z,d,q,f] of seats){
     box(x,f+.153,z,.88,.306,d-.145,coffee);
     box(x,f+.369,z,1.044,.172,d,brown);
     box(x-q*.39,f+.689,z,.273,.637,d,0xa5582e);
     const n=Math.ceil(d/1.58);
     for(let i=0;i<n;i++)box(x+q*.084,f+cushion-.0635,z+(i+.5-n/2)*d/n,.83,.127,d/n-.038,0xb76536);
     for(const s of [-1,1])box(x,f+.56,z+s*(d/2-.102),1.03,.47,.19,0x99562c);
     if(!mobile)cyl(x-q*.388,f+.91,z,.112,d-.12,0xb76b40,6,0,half);
   }
   for(const [x,z,w,d,h,c,f=y] of counters.slice(2)){
     box(x,f+.119,z,w+.035,.2,d+.035,black);
     if(x!==-48.61)box(x,f+h,z,w+.078,.092,d+.079,x===-66.85?0x902b1e:coffee);
   }
   // North wing. From the gantry look through the top windows onto the
   // departure lane, then descend beside the table to the ground exit.
   for(const [x,z,f,a] of [[-66.85,48.63,y,half],[-66.85,45.29,upper,0]]){
     for(const s of [-1,1]){
       const u=x+s*Math.cos(a)*.86,v=z-s*Math.sin(a)*.86;
       box(u,f+1.27,v,1.53,.83,.14,black,a);
       sign(u+.076*Math.sin(a),f+1.27,v+.076*Math.cos(a),1.4,.713,screen,a);
     }
   }
   B(-68.72,1.98,48.56,.132,1.99,3.56,black);sign(-68.648,y+1.98,48.56,3.35,1.8,screen,half);
   for(const h of [.65,2.9])B(-68.76,h,48.57,.09,.118,7.1,teal);
   // The luminous ceiling cassette is the first thing visible through
   // the two open doors, framed in warm bronze like the lounge carpet.
   B(-52.78,7.018,60.4,4.31,.145,9.41,black);
   for(const x of [-53.81,-51.75])for(let i=0;i<3;i++)
     B(x,6.935,57.38+3.02*i,1.987,.031,2.934,white);
   for(const s of [-1,1]){
     B(-52.78+s*2.18,6.968,60.4,.069,.201,9.51,brass);
     B(-66.85+s*1.115,3.31,48.64,.087,.091,5.9,red);
     B(-66.85+s*1.115,6.99,48.64,.087,.091,5.9,white);
     for(const z of [54.14,58.24,62.31])B(-52.9+s*2.29,3.315,z,3.37,.107,.125,white);
   }
   for(const [x,z,w,a] of [[-58.23,49.03,7.55,-half],[-50.78,53.27,4.5,0],[-49.41,65.78,3.31,pi]]){
     B(x,5.36,z,w,2.62,.065,coffee,a);
     for(const h of [4.16,6.55])B(x+.048*Math.sin(a),h,z+.048*Math.cos(a),w,.043,.056,brass,a);
   }
   signpost(-63.9,y+3.004,43.874,2.53,'码头','P09   /   PORT',pi,'#ffc75b');
   signpost(-64.1,y+6.53,58.128,2.63,'控制室','PORT CONTROL',0,'#ffc75b');
   signpost(-52.66,y+6.54,66.127,2.62,'贵宾厅','VIP LOUNGE',0,'#ffc75b');
   signpost(-52.65,y+3.055,66.089,2.61,'码头大厅','CHECK IN',0,'#ffc75b');
   signpost(-68.4,y+1.69,30.293,3.8,'← 西大门','WEST GATE   /   N',0,'#79eeff');
   signpost(-47.13,y+1.7,30.293,3.8,'← 离心室','CENTRIFUGE   /   N',0,'#79eeff');
   signpost(-38.29,y+1.7,49.27,3.58,'← 花园','GARDEN   /   E',-half,'#79eeff');
   // Rail-mounted ship-to-shore crane. Placing the spreader over the
   // water gap leaves both gangways unobstructed at all times.
   for(const x of legs)for(const z of tracks){
      B(x,.64,z,1.42,1.04,2.12,ink);
      for(const p of [-1,1]){
        const X=x+p*.722;
        sign(X,y+.84,z,1.84,.32,hazard,p*half);
        for(const q of [-1,1])cyl(X,y+.345,z+.56*q,.293,.092,slate,8,half);
      }
      B(x,1.12,z,1.42,.18,2.12,sun);B(x,5.445,z,.83,8.47,.93,sun);
      B(x,5.48,z,.53,8.25,.96,ochre);
      B(x,2.1,z,.86,.23,.97,ink);
      B(x,8.97,z,.92,.33,1.02,ivory);
      shade(x,z,3.47,4.14);
   }
   for(const z of tracks){
     B(-82.5,10.05,z,31,.94,.62,sun);
     B(-82.5,10.52,z,31.24,.17,.79,slate);
     B(-82.5,9.58,z,31.15,.17,.73,ochre);
     for(const x of [-97.4,-92.3,-87.2,-82.1,-77,-71.9,-67.6])B(x,10.04,z,.125,.89,.69,ochre);
     B(-71.5,13.22,z,.52,5.77,.49,sun);
     A([-77.1,10.33,z],[-71.5,16.15,z],.45,sun);
     for(const x of [-96.8,-86,-67.2])A([x,10.57,z],[-71.5,16.09,z],.081,ink);
     for(const x of legs)A([x,6.61,z],[x+(x< -73?-2.87:2.87),9.72,z],.39,sun);
     for(const x of [-97.87,-71.5])B(x,x< -73?10.81:16.34,z,.205,.44,.208,red);
     B(-83,10.08,z,.52,.62,.77,ivory);
     B(-82.75,10.27,z,3.82,.68,.95,slate);
     for(const x of [-83.83,-81.67])A([x,10.17,z],[x,7.25,z+(z<51?.6:-.6)],.045,ink);
   }
   for(const x of [-97.88,...legs,-67.12])B(x,10.14,51.35,.45,.69,6.69,sun);
   for(const x of legs){
      B(x,8.8,51.35,.52,.56,6.61,ochre);
      for(const j of [-1,1])A([x,6.54,51.35+j*3.35],[x,8.86,51.35+j*.92],.36,sun);
   }
   B(-71.5,15.94,51.35,.66,.47,7,sun);
   for(const x of [-78.22,-71.5]){
      for(const j of [-1,1])A([x,10.51,51.35+j*3.35],[-71.5,16.03,51.35-j*3.35],.144,ivory);
   }
   // Cab and ventilated counterweight on the inland side.
   B(-74.34,8.67,47.53,2.47,1.86,2.01,glass);
   for(const h of [7.8,9.49])B(-74.34,h,47.53,2.64,.27,2.22,ivory);
   for(const x of [-75.56,-74.34,-73.12])B(x,8.68,47.55,.11,1.68,2.18,slate);
   B(-74.34,7.61,46.51,2.22,.1,.12,white);
   B(-68.12,11.61,51.35,2.39,2.06,5.56,ivory);
   for(let i=0;i<5;i++)B(-66.89,11.09+i*.28,51.35,.13,.131,4.44,slate);
   for(const z of [48.6,54.1])B(-82.75,7.26,z,2.65,.31,.39,sun);
   B(-82.75,7.24,51.35,.69,.26,5.5,slate);
   container(-82.75,51.35,false,rust,4.53);
   // The barge has a flat deck to match the walking surface and a
   // tapered, chine-built hull below it. One indexed mesh carries the
   // painted boot stripe, rubbing band and red oxide waterline.
   {
     const points=[],colors=[],idx=[],colour=new T.Color();
     const rows=[[-.17,0,ink],[-.49,.03,ice],[-.65,.05,navy],[-2.03,.14,rust],
       [-2.19,.19,ink],[-2.94,.42,rust],[-3.53,.64,seal],[-4.3,1.32,ink]];
     function ring(h,u){
       return [[-96+u,y+h,35+u*1.6],[-86-u,y+h,35+u*1.6],
              [-86-u,y+h,68-u],[-96+u,y+h,68-u]];
     }
     for(let j=0;j<rows.length-1;j++){
       const a=ring(...rows[j]),b=ring(...rows[j+1]);colour.set(rows[j][2]);
       for(let k=0;k<4;k++){
          const m=(k+1)%4,o=points.length/3;
          for(const p of [a[k],a[m],b[m],b[k]]){points.push(...p);colors.push(colour.r,colour.g,colour.b)}
          idx.push(o,o+1,o+2,o,o+2,o+3);
       }
     }
     const hull=new T.BufferGeometry();
     hull.setAttribute('position',new T.Float32BufferAttribute(points,3));
     hull.setAttribute('color',new T.Float32BufferAttribute(colors,3));
     hull.setIndex(idx);hull.computeVertexNormals();mesh(hull,ink);
   }
   for(const x of [-96,-86]){
      for(const z of [36.41,40.26,46.87,51.42,56.01,63.12,66.86]){
         const X=x+(x===-96?-.08:.08);
         B(X,-1.27,z,.38,2.15,.57,ink);
         B(X,-.48,z,.43,.18,.6,sun);
      }
      for(const z of [39.66,51,64.68]){
         const u=x+(x===-96?.078:-.078);
         mesh(new T.TorusGeometry(.303,.086,5,14),0xf27533,u,y+.622,z,half);
         for(const s of [-1,1])B(u,.622+s*.302,z,.184,.155,.12,ivory);
      }
   }
   for(const z of [35,68]){
      B(-91,-.45,z,9.68,.25,.27,sun);
      for(const x of [-94.82,-87.18]){
         B(x,.13,z,.54,.27,.53,navy);
         cyl(x,y+.452,z,.151,.49,ink,8);
         cyl(x,y+.711,z,.233,.119,sun,8);
      }
   }
   for(const x of [-95.62,-86.38])line(x,35.3,x,67.68,.133,ivory);
   for(const z of [35.36,67.64])line(-95.68,z,-86.32,z,.128,ivory);
   for(const z of [43.5,59.5])for(const k of [-1,1])line(-88,z+1.78*k,-86.19,z+1.78*k,.108,sun);
   // Glazed wheelhouse, a navigation mast, two signal lamps and paired
   // exhausts give the ship a distinct profile from the mainland.
   for(const x of [-94.91,-89.09]){
      B(x,.54,61.5,.18,1.08,6.64,ivory);
      B(x,2.78,61.5,.18,.8,6.64,ivory);
      B(x,1.73,61.5,.064,1.3,6.64,D.glass);
      B(x,.58,61.5,.22,.27,6.64,petrol);
      for(const z of [58.22,59.86,61.5,63.14,64.78])B(x,1.74,z,.24,1.39,.112,ink);
      for(const h of [1.08,2.39])B(x,h,61.5,.227,.109,6.64,slate);
      for(const z of [60.23,62.77]){
         const a=x< -92?half:-half,u=x+(x< -92?.61:-.61);
         B(u,1.23,z,.136,.644,1.09,seal);sign(u+Math.sin(a)*.077,y+1.23,z,1,.55,screen,a);
      }
   }
   for(const z of [57.94,65.06]){
      for(const x of [-94.11,-89.89]){
         B(x,1.85,z,1.43,.97,.14,navy);
         B(x,1.85,z,1.26,.81,.15,glass);
      }
      B(-92,2.83,z,6.04,.41,.14,petrol);B(-92,2.62,z,1.76,.086,.18,white);
   }
   B(-92,3.59,61.49,4.11,.39,3.33,alloy);
   for(const x of [-93.98,-90.02]){
      cyl(x,y+4.53,64,.36,2.27,slate,10);cyl(x,y+5.4,64,.37,.42,rust,10);
      cyl(x,y+5.69,64,.42,.176,seal,10);
      B(x,3.61,58.19,.21,.39,.202,x< -92?red:blue);
   }
   const mast=[-92,7.88,60.81];
   A([-92,3.75,60.81],mast,.174,ivory);
   for(const x of [-93.38,-90.62])A([x,3.4,63],mast,.044,slate);
   B(-92,6.26,60.81,3.65,.152,.14,ink);
   B(-92,7.45,60.81,2.21,.24,.41,ivory);
   B(-92,8.01,60.81,.202,.3,.19,amber);
   // Reflect the quay edge rhythm onto the water, clear of the gangways.
   for(let j=0;j<(mobile?15:32);j++){
      const z=31.3+(.5+.5*Math.sin(9.69*j))*43;
      const x=-100.3+2.1*Math.cos(1.43*j);
      box(x,-10.932,z,.67+Math.sin(j*.5)**2,.009,.06,0x72afb9,.09);
   }
 }
 return {names,level,zone,draw,points};
}

;
'use strict';
// T-07: an east-facing hot-fire stand. All four approach lanes are at the
// same grade. The sheltered transfer pad and the hall are separate routes.
function createTestSector(S){
 const {slab,wall,beam,prop,crate,rail,steps}=S;
 const F=-7.34,U=-3.74,R=F+10.15;
 const zinc=0xbac8ce,ivory=0xd7e3e2,slate=0x405365,navy=0x1f3544,
   dark=0x142330,ink=0x0b1823,steel=0x778d9a,teal=0x087b83,
   ice=0x56b9b6,yellow=0xffb12c,rust=0xca5422,copper=0xb4764b;
 const names=['试车场 · 前场','丢包点','水平试车间','试车场 · 排焰道','试车场 · 南道','试车场 · 检修层','试车控制室'];
 function level(x,z,y){
   if(z<82.5||z>88.87)return 1;
   if(x>=57.2&&x<=86.8)return y>=U-.15?2:1;
   return x>=50&&x<=94&&z>=84.2&&z<=87.8&&y>=(F+U)*.5?2:1;
 }
 function zone(x,z,y){
   if(level(x,z,y)===2)return names[x>=62&&x<=77?6:5];
   if(z>89)return names[4];
   if(x>=35&&x<49&&z>=71&&z<83)return names[1];
   if(x>=50&&x<=94&&z>=65)return names[x>=83.6&&z>=71&&z<=82.5?3:2];
   return names[0];
 }
 const points=[['丢包点',42,77,F],['水平试车间',58,77,F],['试车控制室',69,86,U],
   ['排焰道',85,77,F],['试车前场',81,59,F]];

 // Walkable slabs do not continue underneath the stair flights. This keeps
 // the lower pavement from catching the descending capsule at the last step.
 slab(30,100,50,65,F,0x899699);
 slab(30,50,65,89,F,0x899699);
 slab(94,100,65,89,F,0x899699);
 slab(30,100,89,103,F,0x899699);
 // The launch causeway stays on its original line. This offset apron
 // mates the 7 m south portal to rail coordinates (50.1..57.1,60).
 slab(58.5,72.1,103,111.7,F,0x899699);
 rail(58.5,103,58.5,111.7,F);rail(72.1,103,72.1,111.7,F);
 rail(58.5,111.7,64,111.7,F);rail(71,111.7,72.1,111.7,F);
 for(const [l,r,n,s] of [[50,94,65,84.2],[50,94,87.8,89],[57.2,86.8,84.2,87.8]])
   slab(l,r,n,s,F,0x515f69);
 // Leave the entire width of the eastern portal clear of the last
 // oxidizer tank. Derive rail breaks, markings and lintels from it.
 const eastGate=82.5,eastHalf=3.5;
 for(const [l,r] of [[30,38],[46,eastGate-eastHalf],[eastGate+eastHalf,100]])rail(l,50.09,r,50.09,F);
 for(const [n,s] of [[50,55],[63,92],[99,103]])rail(30.09,n,30.09,s,F);
 // The outer service apron follows the angled sea wall. Preserve the
 // two perimeter lanes and a direct crossing from the test bay.
 const apron=[[100,54],[115,63],[114,95],[100,103]];
 S.plaza(apron,F,0x7d8a8f);
 for(let i=1;i<apron.length;i++)rail(...apron[i-1],...apron[i],F);
 for(const [n,s] of [[50,55],[63,71.2],[82,92],[99,103]])rail(99.91,n,99.91,s,F);
 rail(30,102.91,58.5,102.91,F);rail(65.5,102.91,100,102.91,F);

 // Raised wayfinding portals. The posts are outboard of the bridge rails.
 const gates=[[42,50.61,8,0],[eastGate,50.61,2*eastHalf,1],[30.61,59,8,2],[30.61,95.5,7,3],[62,102.44,7,4]];
 for(const [x,z,w,id] of gates){
   const along=id<2||id===4;
   for(const k of [-1,1]){
     const u=k*(w*.5+.19);
     prop(x+(along?u:0),z+(along?0:u),.38,.38,F,4.62,navy);
   }
   beam(x-(along?w*.5+.38:.19),x+(along?w*.5+.38:.19),z-(along?.19:w*.5+.38),z+(along?.19:w*.5+.38),F+4.4,F+4.92,slate);
 }
 // Transfer pad. Open down the centre (42,50 -> 42,103) and on both sides.
 const padPosts=[[37.1,73.5],[37.1,80.5],[46.9,73.5],[46.9,80.5]];
 for(const [x,z] of padPosts)prop(x,z,.28,.28,F,4.3,navy);
 beam(36.55,47.45,72.95,81.05,F+4.3,F+4.62,teal);
 prop(36.27,77,1.5,4.8,F,2.56,slate);
 prop(34.2,76.1,1.64,2.81,F,1.21,false);
 // North yard oxidizer skid and its movable yellow bridge crane.
 const cranePosts=[[52.6,52.4],[52.6,57.3],[70.4,52.4],[70.4,57.3]];
 for(const [x,z] of cranePosts)prop(x,z,.44,.56,F,6.58,yellow);
 beam(52.14,70.86,54.35,55.35,F+6.58,F+7.36,yellow);
 const skid=57.8;
 prop(skid,54.85,7.2,4.26,F,.67,navy);
 prop(skid,54.85,6.9,3.88,F+.67,3.03,false);
 prop(skid,54.85,6.64,2.34,F+3.7,.4,false).caseTop=false;

 // Each portal has a real opening up to its lintel. The west and east bays
 // have a cargo opening beside the independent stairs to the control deck.
 for(const x of [50,94]){
   for(const [n,s] of [[65,71.2],[82,84.2],[87.8,89]])wall(x-.14,x+.14,n,s,F,R,zinc);
   for(const [n,s,h] of [[71.2,82,6.65],[84.2,87.8,4.21]])beam(x-.14,x+.14,n,s,F+h,R,zinc);
 }
 const northDoors=[[54,62,5.7],[66,74,5.7],[78,87,5.7]];
 const southDoors=[[57.28,61.6,3.05],[71.3,75.5,3.05],[82.4,86.5,3.05]];
 for(const [z,doors] of [[65,northDoors],[89,southDoors]]){
   let prev=50;
   for(const [l,r,h] of doors){
     wall(prev,l,z-.13,z+.13,F,R,zinc);
     beam(l,r,z-.13,z+.13,F+h,R,zinc);
     prev=r;
   }
   wall(prev,94,z-.13,z+.13,F,R,zinc);
 }
 beam(49.55,94.45,64.55,89.45,R,R+.36,slate);
 // Keep the lower cargo wings and stairs intact under the central cap.
 const roofTop=R+1.26;
 beam(57.3,86.7,61.7,92.3,R+.36,roofTop,slate);
 // Overhead travelling rails and the load block. Keep the high flight path
 // and the long view from the observation desk free of stray collision.
 for(const z of [68.5,81.6])beam(50,94,z-.17,z+.17,F+8.03,F+8.47,navy);
 beam(67.7,69.7,68.16,81.94,F+7.48,F+8.04,yellow);
 slab(57.2,86.8,82.5,88.87,U,0x7f92a1,2);
 steps(50,57.2,84.2,87.8,F,U,22,'x');
 steps(86.8,94,84.2,87.8,U,F,22,'x');
 for(const x of [57.2,86.8]){
   wall(x-.05,x+.05,84.2,87.8,F,U-.2,slate);
   rail(x,82.55,x,84.2,U);rail(x,87.8,x,88.82,U);
 }
 for(const [l,r] of [[57.2,62],[77,86.8]])rail(l,82.55,r,82.55,U);
 for(const x of [57.2,62.4,70.7,77,86.8])prop(x,82.74,.36,.38,F,3.4,navy);
 for(const x of [62,77]){
   wall(x-.1,x+.1,82.5,84.55,U,U+3.56,ivory);
   wall(x-.1,x+.1,87.45,88.87,U,U+3.56,ivory);
   beam(x-.1,x+.1,84.55,87.45,U+2.65,U+3.56,teal);
 }
 wall(62,77,82.5,82.69,U,U+.91,teal);
 wall(62,77,82.5,82.69,U+.91,U+2.97,false);
 beam(62,77,82.5,82.69,U+2.97,U+3.56,teal);
 beam(61.76,77.24,82.17,88.9,U+3.56,U+3.8,navy);
 const desks=[64.46,69.5,74.54];
 for(const x of desks){
   prop(x,83.61,3.7,1.17,U,.89,slate);
   prop(x,83.42,1.77,.17,U+.89,.9,false);
 }
 for(const x of [64.3,74.7])prop(x,88.32,2.08,.88,U,2.42,slate);
 // The thrust rig has a continuous bed, but the narrowed neck and the two
 // visible shoulders follow the barrel. The exhaust cone widens eastward.
 prop(71.55,77,22.5,5.48,F,.66,navy);
 const stages=[[60.71,62.55,2.31],[62.55,68.4,2.4],[68.4,72.55,1.91],
   [72.55,75.45,1.67],[75.45,78.15,1.39],[78.15,79.65,1.68],
   [79.65,81.32,2.04],[81.32,82.96,2.4],[82.96,83.6,2.62]];
 prop(60.47,77,.42,1.24,F+2.94,1.24,false).caseTop=false;
 for(const [l,r,radius] of stages){
   const x=(l+r)*.5,h=3.56,r0=radius*.69;
   if(l<78){
     prop(x,77,r-l,radius*2,F+h-r0,r0*2,false);
     for(const k of [-1,1])prop(x,77,r-l,radius*1.48,F+h+(k<0?-radius:r0),radius-r0,false).caseTop=false;
   }else{
     // Four pairs of chords leave the mouth open. A shot along the
     // centreline stops at the throat instead of in the air at the rim.
     for(const k of [-1,1]){
       const chord=(z,w,b,t)=>{prop(x,77+k*z*radius,r-l,w*radius,F+h+b*radius,(t-b)*radius,false).caseTop=false};
       chord(.89,.22,-.51,.51);
       chord(0,1.08,k>0?.78:-1,k>0?1:-.78);
       for(const s of [-1,1])chord(.665,.39,s>0?.47:-.86,s>0?.86:-.47);
     }
   }
 }
 for(const x of [62.6,67.35,72.4,76.7,81.6])prop(x,77,.67,4.9,F+.66,1.7,false);
 // Slotted flame deflector opposite the bell. The service path between
 // nozzle and deflector is wide enough to cross the firing axis on foot.
 for(let i=0;i<4;i++)prop(87.38+i,77,1,8,F,1.21+i*1.68,i%2?slate:navy);
 // Tank centre lines also drive the pipework and equipment markings.
 const fuelRacks=[
   {y:roofTop,r:1.55,rows:[[74.7,60.8,65],[79.2,60.8,65],[84.2,60.8,65],[88.95,60.8,65]]},
   {y:F,r:1.355,rows:[[51.9,63.7,73.3],[56.3,63.7,73.3],[52.1,77.35]]},
   {y:F,r:1.355,rows:[[109.5,62.4,69.9]]}
 ];
 for(const {y,r,rows} of fuelRacks)for(const [z,...xs] of rows)for(const x of xs)
   prop(x,z,2*r,2*r,y,4.85,false).rounding=r;
 // Flatbed service truck. The cab, engine pallet and lower bed are
 // separate colliders so the empty tail and the gap above it stay usable.
 const truckX=110.65,truckZ=79.5;
 prop(truckX,truckZ,2.68,8.24,F,1.13,false);
 prop(truckX,truckZ-2.93,2.58,2.38,F+1.13,1.72,false);
 prop(truckX,truckZ+1.11,2.19,3.92,F+1.13,1.04,false);
 const cases=[
   [34.63,53.06,2.88,1.74,1.57],[49.63,55.29,2.6,2.42,1.68],[69,53.82,2.2,3.1,1.27],
   [89.38,54.2,3.9,2.13,1.61],[90.2,60.28,2.45,2.32,1.08],[93,60.28,2.41,2.32,2.13],
   [38,65.73,2.5,3.25,1.75],[50.22,62.88,3.79,1.67,1.17],[34.5,85.55,3.44,2.33,1.75],
   [45.9,89.23,2.67,1.55,1.08],[47.87,89.23,1.17,1.55,1.73],[38.82,100.3,2.3,1.41,1.04],
   [51.82,68.27,2.5,2.18,1.28],[63.93,69.71,3.5,1.95,1.01],[75.91,66.51,2.04,1.74,1.8],
   [90.6,68.35,3.41,2.62,1.47],[53.64,81.81,3.51,1.82,1.23],[66.41,85.55,4.03,1.95,1.46],
   [79.61,87.32,2.22,2.25,1.04],[95.8,82.25,1.41,2.73,1.25],
   [53.34,92.08,4.44,2.47,1.58],[67.95,91.1,2.41,1.7,1.04],[73.64,99.65,2.74,2,1.74],
   [90.56,93.04,4.39,2.09,1.89],[95.87,100.09,3.09,2.19,1.15],
   [108.55,66.26,2.95,1.89,1.41],[110.45,90.62,2.67,2.11,1.19],[108.47,90.55,1.24,1.94,1.85]
 ];
 for(const [i,[x,z,w,d,h]] of cases.entries())crate(x,z,w,d,F,h,[0x768791,0xa89c87,0x527488,0x8faba9][i%4]);

 function draw(K,G,D){
   const {T,box,mesh,sign,mobile,rod}=K;
   const {cyl,white,amber,blue,red,patch,hazard,screen,glass}=D;
   const {PI,sin,cos}=Math,half=PI/2,tau=2*PI,N=mobile?16:24;
   const B=(x,y,z,w,h,d,m,ry=0,rz=0,rx=0)=>box(x,F+y,z,w,h,d,m,ry,rz,rx);
   const cylinder=(x,y,z,r,h,m,n=N,rz=0,rx=0)=>cyl(x,F+y,z,r,h,m,n,rz,rx);
   const line=(x,z,w,d,m=yellow,y=0)=>B(x,y+.021,z,w,.012,d,m);
   const brace=(x,y,z,a,b,c,w,m)=>K.beam([x,F+y,z],[a,F+b,c],w,m);
   const tube=(x,y,z,a,b,c,r,m)=>rod([x,F+y,z],[a,F+b,c],r,m);

   // Eight signs and the stencil share a single cutout atlas. Reusing its
   // UV windows keeps the sign set at one draw on both editions.
   const labels=[
     ['黑室','CORE  /  H4'],['东区吊桥','EAST BRIDGE'],['中心花园','GARDEN'],['发射区','LAUNCH PAD'],
     ['水平试车间','T-07    HOT FIRE TEST'],['丢包点','D-1   BAG DROP'],['试车控制室','02   TEST CONTROL'],['排焰区','JET DEFLECTOR']
   ];
   const atlas=K.stamp((c,w,h)=>{
     c.scale(w/1024,h/768);
     for(const [i,[cn,en]] of labels.entries()){
       const x=i<6?0:512,y=(i%6)*128,a=i===5?'#ffc74d':i===7?'#ff8859':'#65e6df';
       c.fillStyle='#132837';c.fillRect(x,y,512,128);c.fillStyle=a;c.fillRect(x+7,y+7,9,114);
       c.font='bold 59px "Microsoft YaHei",sans-serif';c.fillStyle='#f2ffff';c.fillText(cn,x+37,y+69,350);
       c.font='bold 25px Arial';c.fillStyle=a;c.fillText(en,x+38,y+108,354);
       c.strokeStyle=a;c.lineWidth=8;
       for(let k=0;k<3;k++){
         const u=x+401+27*k;
         c.beginPath();c.moveTo(u,y+74);c.lineTo(u+13,y+48);c.lineTo(u+26,y+74);c.stroke();
       }
     }
     c.translate(768,512);
     for(const r of [234,219]){
       c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=r===234?'#ffb22b':'#f1ffff';
       c.lineWidth=r===234?13:4;c.setLineDash(r===234?[78,14]:[]);c.stroke();
     }
     c.fillStyle='#172d3ceb';c.beginPath();c.arc(0,0,206,0,tau);c.fill();
     c.fillStyle='#ffbf38';
     for(let i=0;i<4;i++){
       c.rotate(half);c.beginPath();c.moveTo(-23,-193);c.lineTo(23,-193);c.lineTo(0,-166);c.fill();
     }
     c.lineJoin='round';c.lineWidth=13;c.strokeStyle='#f3fcff';
     c.beginPath();c.moveTo(-30,-95);c.lineTo(-30,-120);c.lineTo(30,-120);c.lineTo(30,-95);c.stroke();
     c.beginPath();c.moveTo(-79,48);c.lineTo(-79,-55);c.quadraticCurveTo(-79,-95,-38,-95);
     c.lineTo(38,-95);c.quadraticCurveTo(79,-95,79,-55);c.lineTo(79,48);c.closePath();c.stroke();
     c.strokeRect(-52,-20,104,66);c.fillRect(-47,-61,94,11);
     c.font='bold 42px Arial';c.textAlign='center';c.fillText('DROP',0,119);
   },mobile?768:1024,mobile?576:768);
   atlas.transparent=false;atlas.alphaTest=.4;atlas.depthWrite=true;atlas.side=T.FrontSide;
   function panel(x,y,z,w,h,id,a=0){
     const badge=id===8,u=id<6?0:512,v=(id%6)*128,hh=badge?512:128;
     const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
     for(let i=0;i<4;i++)uv.setXY(i,(u+3+uv.getX(i)*506)/1024,1-(v+3+(1-uv.getY(i))*(hh-6))/768);
     mesh(g,atlas,x,F+y,z,a,0,badge?-half:0);
   }
   function tag(id,x,y,z,w,a=0){
     B(x,y,z,w+.08,w*.25+.08,.11,ink,a);
     panel(x+.066*sin(a),y,z+.066*cos(a),w,w*.25,id,a);
   }
   // Quay edge, guiding paint and direction boards.
   B(65,-1.86,76.5,69.97,3.32,52.97,slate);
   // Cover every rotated T-joint with a shallow steel expansion plate.
   // The end of the pier meets a much longer slab at each threshold.
   for(const [x,z,w,d] of [[42,50,8,.16],[eastGate,50,eastHalf*2,.16],
       [30,59,.16,8],[30,95.5,.16,7],[100,78.5,.16,49],[62,103,7,.16],[67.5,111.7,7,.16]])
     B(x,.005,z,w,.014,d,slate);
   for(const [x,z,w,id] of gates){
     const a=id<2||id===4?0:half;
     for(const k of [-1,1]){
       const u=k*(w*.5+.19),px=x+u*cos(a),pz=z-u*sin(a);
       B(px,.66,pz,.4,1.32,.4,yellow);
       for(const t of [.31,.92])B(px,t,pz,.41,.19,.41,ink);
       B(px,4.65,pz,.41,.16,.41,blue);
     }
     tag(id,x+.23*sin(a),4.66,z+.23*cos(a),4.4,a);
     tag(id===4?3:id===0||id===2?5:4,x-.23*sin(a),4.66,z-.23*cos(a),4.4,a+PI);
     B(x,4.34,z,w*.72,.095,.15,white,a);
   }
   for(const k of [-1,1]){
     line(42+k*2.96,61, .11,22,ivory);line(42+k*2.96,88.4,.11,14,ivory);
     line(eastGate+(eastHalf-.72)*k,57.5,.13,15,ivory);
     if(k<0)line(65,92.68,69.4,.14,ivory);
     else {
       line(44.72,98.32,28.84,.14,ivory);
       line(82.28,98.32,34.84,.14,ivory);
     }
     line(62+k*2.86,100.66,.14,4.69,ivory);
     line(55.43,k<0?58.12:61.13,50.72,.13,yellow);
     line(50.66,77+k*3.19,19.11,.11,yellow);
     line(71.55,77+k*3.47,22.7,.12,yellow);
     line(58+2.27*k,77,.12,23.5,ivory);
     line(85+1.13*k,77,.11,11.73,rust);
   }
   for(const z of [63.45,90.55])for(let i=0;i<6;i++)line(56.02+i*.79,z,.39,1.15,ivory);
   for(let i=0;i<11;i++)line(32+i*6.3,95.5,2.73,.12,yellow);
   for(const [x,z,w,d] of cases)patch(x+.24,F,z-.14,w*1.86,d*1.94);
   // Service apron. Only paint marks the vehicle bay. Walkers can cut
   // through the central opening or continue beside the retaining wall.
   for(let i=1;i<apron.length;i++){
     const [x,z]=apron[i-1],[u,v]=apron[i],d=Math.hypot(u-x,v-z);
     B((x+u)*.5,.022,(z+v)*.5,d,.014,.14,yellow,Math.atan2(z-v,u-x));
   }
   for(const k of [-1,1]){
     line(truckX+k*2.04,truckZ,.19,12.08,teal);
     line(truckX,truckZ+k*6.04,4.27,.19,teal);
     for(let i=-2;i<=2;i++)line(truckX+i*.8,truckZ+7*k,.39,.78,ivory);
   }
   for(let i=0;i<7;i++)line(103.6,62+i*5,.13,2.43,yellow);
   for(const z of [59,77,95.5])line(100,z,3.5,.12,yellow);
   // A cab-over utility carrier with a strapped generator on the flatbed.
   const truck=(dx,y,dz,w,h,d,m)=>B(truckX+dx,y,truckZ+dz,w,h,d,m);
   patch(truckX,F,truckZ,4.37,10.6);
   truck(0,.647,0,2.06,.68,8.09,dark);
   truck(0,1.017,0,2.68,.224,8.24,slate);
   truck(0,1.59,-2.93,2.58,.94,2.38,yellow);
   truck(0,2.39,-2.93,2.49,.75,2.31,navy);
   truck(0,2.78,-2.93,2.58,.14,2.38,yellow);
   truck(0,2.91,-2.41,.68,.12,.29,amber);
   truck(0,1.56,-4.123,1.48,.61,.069,ink);
   for(const y of [1.41,1.56,1.71])truck(0,y,-4.163,1.39,.042,.025,slate);
   truck(0,2.38,-4.086,.071,.68,.05,dark);
   truck(0,2.699,-4.124,2.59,.086,.16,slate);
   truck(0,.68,4.055,2.54,.16,.093,steel);
   sign(truckX,F+.688,truckZ+4.106,1.66,.124,hazard);
   truck(0,1.65,1.11,2.19,1.04,3.92,teal);
   truck(0,2.13,1.11,2.22,.1,3.94,zinc);
   truck(0,1.631,3.074,1.51,.64,.051,navy);
   for(let i=-2;i<=2;i++)truck(i*.261,1.631,3.106,.036,.59,.031,steel);
   truck(0,2.218,1.11,1.39,.09,1.41,slate);
   for(let i=-2;i<=2;i++)truck(0,2.262,i*.22+1.11,1.18,.038,.096,navy);
   const tire=new T.CylinderGeometry(.46,.46,.41,mobile?8:12);
   const hub=new T.CylinderGeometry(.225,.225,.065,8);
   for(const k of [-1,1]){
     truck(k*1.212,2.39,-4.016,.14,.72,.14,yellow);
     truck(k*1.23,2.39,-2.01,.11,.72,.47,yellow);
     truck(k*1.212,1.12,1.19,.14,.18,5.86,yellow);
     truck(k*1.298,1.39,-2.931,.043,.154,2.35,rust);
     truck(k*1.295,1.835,-2.36,.061,.074,.343,slate);
     truck(k*1.296,2.435,-3.748,.381,.065,.073,dark);
     truck(k*1.482,2.32,-3.782,.157,.34,.089,slate);
     truck(k*1.216,.601,.42,.18,.37,1.61,steel);
     truck(k*1.348,.99,1.114,.038,.079,4.65,ivory);
     truck(k*.989,1.398,-4.128,.42,.21,.056,white);
     truck(k*.988,.89,4.119,.43,.19,.063,red);
     truck(k*1.098,1.67,1.11,.054,.65,2.03,ink);
     for(let i=-2;i<=2;i++)truck(k*1.13,1.67,1.11+i*.32,.063,.65,.089,slate);
     truck(0,1.68,1.11+k*1.43,2.249,1.094,.137,rust);
     for(const dz of [-3,1.96,3.17]){
       mesh(tire,ink,truckX+k*1.13,F+.46,truckZ+dz,0,half);
       mesh(hub,steel,truckX+k*1.334,F+.46,truckZ+dz,0,half);
     }
   }
   // Bag-transfer awning with illuminated perimeter blades, a handling
   // rack and a large physical marker that's visible from either bridge.
   patch(42,F,77,18,15);
   panel(42,.042,77,5.66,5.66,8,PI);
   for(const k of [-1,1]){
     const z=77+k*4.09,x=42+k*5.48;
     B(42,4.44,z,11,.18,.14,yellow);B(x,4.44,77,.14,.18,8.23,yellow);
     const a=k<0?PI:0;
     tag(5,42,4.33,z+k*.104,5.5,a);
     tag(5,x+k*.104,4.33,77,4.8,k*half);
     B(42,4.26,77+k*2.18,7.93,.085,.16,white);
     for(let i=0;i<6;i++)line(42-2.6+i*1.04,77+k*3.65,.57,.168,yellow);
   }
   for(const [x,z] of padPosts){
     B(x,1.01,z,.31,2.02,.31,yellow);
     for(const h of [.38,.98,1.58])B(x,h,z,.342,.215,.342,ink);
     B(x,3.11,z,.3,.94,.3,amber);
   }
   for(let i=0;i<5;i++){
     const z=75.08+i*.96;
     B(37.04,1.27,z,.088,2.32,.87,i===2?teal:dark);
     for(let j=0;j<3;j++)B(37.095,1.94+j*.09,z,.046,.043,.6,steel);
     B(37.096,1.32,z+.28,.053,.34,.064,i===2?blue:zinc);
   }
   for(const y of [.22,1.01])B(34.2,y,76.1,1.64,.4,2.81,navy);
   for(const k of [-1,1]){
     B(34.2,.62,76.1+1.11*k,1.18,1.14,.38,yellow);
     cylinder(34.17,.43,76.1+k*1.02,.43,1.7,ink,12,half);
   }
   // Portals and ribbed fascia. Keep all trim just inside the built posts.
   for(const k of [-1,1]){
     const x=72+22*k,z=77+12*k,a=k<0?PI:0;
     const run=(u,y,v,w,h,d,m)=>B(x+k*v,y,77+u,d,h,w,m);
     B(72,9.23,z+k*.22,44.54,1.82,.24,navy);
     B(72,8.28,z+k*.27,44.55,.16,.27,teal);
     run(0,9.23,.22,24.49,1.81,.25,navy);
     run(0,8.28,.27,24.54,.17,.27,yellow);
     for(let i=0;i<24;i++)B(50.44+1.88*i,9.23,z+k*.39,.1,1.77,.15,slate);
     for(let i=0;i<14;i++)run(-11.62+i*1.79,9.23,.37,.109,1.79,.16,slate);
     B(72,10.52,z+k*.32,44.99,.18,.42,ivory);
     run(0,10.52,.32,24.99,.18,.42,ivory);
     B(72,8.1,z+k*.144,44,.12,.12,ice);
     for(const [l,r,h] of k<0?northDoors:southDoors){
       for(const i of [-1,1]){
         const u=(i<0?l:r)+i*.15;
         B(u,h*.5,z,.3,h,.47,navy);
         B(u-i*.09,h*.5,z,.097,h,.503,yellow);
         B(u,.37,z,.303,.74,.51,dark);
         B(u,.52,z,.324,.13,.54,yellow);
       }
       const m=(l+r)*.5,w=r-l;
       B(m,h+.15,z,w+.61,.3,.49,navy);
       B(m,h+.07,z,w,.14,.52,teal);
       B(m,h+.14,z+k*.28,w*.59,.08,.1,white);
       if(k<0)sign(m,F+h+.18,z+.259,w*.35,.24,hazard);
     }
     for(const [n,s,h] of [[71.2,82,6.65],[84.2,87.8,4.21]]){
       for(const i of [-1,1]){
         const v=(i<0?n:s)+i*.15;
         B(x,h*.5,v,.46,h,.3,navy);
         B(x,h*.5,v-i*.1,.49,h,.08,yellow);
         B(x,.63,v,.52,1.26,.3,teal);
       }
       B(x,h+.17,(n+s)*.5,.54,.34,s-n+.59,navy);
       B(x,h+.06,(n+s)*.5,.56,.09,(s-n)*.71,white);
     }
     tag(4,x+k*.26,7.52,76.6,5.4,k*half);
     tag(6,x+k*.24,4.99,86,3.29,k*half);
     tag(4,70,k<0?6.97:5.4,z+k*.26,6.39,a);
     for(const v of [67.8,83.2]){
       B(x+k*.17,1.37,v,.13,2.74,Math.min(3.45,(v-65)*1.6,v>80?1.44:3.45),teal);
       B(x+k*.18,5.47,v,.225,3.59,1.08,navy);
       for(let i=0;i<6;i++)B(x+k*.31,4.19+.5*i,v,.05,.21,.93,slate);
     }
   }
   // Cooling intakes for the turbine hall. Use the same solid wall spans
   // as the three south openings, leaving the full doorway width clear.
   for(const [l,r] of [[50,57.28],[61.6,71.3],[75.5,82.4],[86.5,94]]){
     const x=l+2.37,m=(l+r)*.5;
     B(m,.67,89.162,r-l-.58,1.34,.056,teal);
     B(m,1.425,89.162,r-l-.58,.083,.056,slate);
     B(x,4.71,89.17,2.74,1.29,.12,slate);
     B(x,4.71,89.24,2.56,1.13,.047,dark);
     for(let i=0;i<5;i++)B(x,4.32+i*.2,89.277,2.52,.078,.081,steel,0,0,-.21);
     B(x-1.543,4.07,89.207,.161,8.14,.158,navy);
     B(x-1.543,1.29,89.222,.178,.48,.18,yellow);
     B(x+.989,4.004,89.211,.524,.089,.099,yellow);
   }
   // Truss lines over the traverse. The upper galleries face the rig.
   for(const x of [51,59,67,75,83,91]){
     B(x,9.65,77,.22,1.01,24,slate);
     B(x,9.14,77,.46,.19,24,navy);
     for(let i=0;i<8;i++)brace(x+.145,9.15,65+i*3,x+.145,10.13,68+i*3,.104,steel);
     for(const z of [67.2,75.14,80.1]){
       B(x,9.016,z,4.85,.19,.44,dark);
       B(x,8.91,z,4.58,.06,.3,white);
     }
   }
   const cap=roofTop-F;
   for(const k of [-1,1]){
     B(72,cap-.29,77+k*15.31,29.47,.23,.13,teal);
     B(72+k*14.71,cap-.29,77,.13,.23,30.63,teal);
     B(72,cap,77+k*15.28,29.55,.13,.22,ivory);
     B(72+k*14.69,cap,77,.22,.13,30.64,ivory);
     for(const x of [58.9,65.5,72.1,78.7,85.3])
       brace(x,9.24,77+k*12.38,x,cap-.98,77+k*15.11,.145,steel);
   }
   for(const z of [67.2,73,79.2,85.28]){
     B(77.1,cap+.13,z,17.48,.35,2.14,steel);
     B(77.1,cap+.37,z,17.14,.15,1.93,navy);
     for(let i=0;i<5;i++)B(70.25+i*3.43,cap+.5,z,3.31,.27,1.85,0x48788c,0,0,.11);
   }

   for(const k of [-1,1]){
     B(68.7+k*1.02,7.76,75,.07,.24,13.64,navy);
     B(68.7+k*.81,7.44,75,.07,.12,13.74,steel);
     for(const z of [68.5,81.6])B(68.7+k*.54,8.36,z,1.12,.62,.97,dark);
     for(const z of [75,79])tube(68.7+k*.4,7.48,z,68.7+k*.4,6.82,z,.031,ink);
   }
   B(68.7,6.74,77,1.3,.3,4.34,navy);
   for(const k of [-1,1]){
     B(68.7,6.68,77+k*2.12,1.28,.42,.3,yellow);
     cylinder(68.7,6.78,77+k*2.28,.14,.12,red,8,0,half);
     tube(68.7,6.68,77+k*2.11,68.7,4.88,77+k*1.3,.032,ink);
   }

   // Azimuth cut of the horizontal nozzle. Two shells give the inside
   // surface its own normals and a hot copper liner without a black cap.
   function cone(x1,x2,r1,r2,y,z,col,inside=false){
     const g=new T.CylinderGeometry(r2,r1,x2-x1,N,1,true);
     if(inside){
       g.index.array.reverse();
       for(let i=0;i<g.attributes.normal.array.length;i++)g.attributes.normal.array[i]*=-1;
     }
     mesh(g,col,(x1+x2)*.5,F+y,z,0,-half);
   }
   const axle=3.56;
   const ring=(x,r,t,m)=>cylinder(x,axle,77,r,t,m,N,half);
   for(const k of [-1,1]){
     B(71.55,.51,77+k*2.72,22.54,.15,.13,yellow);
     B(71.55,.16,77+k*2.74,22.5,.18,.16,dark);
     for(let i=0;i<4;i++)sign(62.45+i*5.65,F+.34,77+k*2.756,2.4,.19,hazard,k<0?PI:0);
     tube(61.12,1.03,77+k*2.48,82.08,1.03,77+k*2.48,.13,teal);
     tube(61.12,1.27,77+k*2.48,82.08,1.27,77+k*2.48,.065,copper);
   }
   for(const x of [62.6,67.35,72.4,76.7,81.6]){
     B(x,1.26,77,.67,1.21,3.25,slate);
     for(const k of [-1,1]){
       B(x,1.03,77+k*2.18,.67,.74,.54,yellow);
       brace(x,1.17,77+k*2.18,x,2.34,77+k*1.2,.39,steel);
       B(x,.79,77+k*2.24,.84,.21,.79,dark);
     }
   }
   ring(64.94,2.29,6.73,ivory);
   for(const [x,r,t,c] of [[60.95,1.77,.45,navy],[61.37,2.24,.47,steel],[61.73,2.41,.43,teal],
    [62.11,2.31,.25,navy],[62.6,2.37,.31,steel],[63,2.32,.26,yellow],[67.35,2.4,.39,slate],
    [67.94,2.38,.75,teal],[68.48,2.07,.32,dark],[70.53,1.71,4.06,navy],[71.13,1.77,.45,ivory],
    [72.42,1.96,.33,steel],[74.14,1.36,3.18,copper],[73.12,1.54,.39,yellow],
    [75.4,1.55,.59,slate],[76.66,1.11,2.16,navy],[77.73,1.28,.59,steel]])ring(x,r,t,c);
   const count=mobile?12:18;
   for(let i=0;i<count;i++){
     const t=tau*i/count,c=cos(t),s=sin(t);
     B(60.621,axle+1.03*c,77+1.03*s,.17,.92,.16,i%2?zinc:steel,0,0,t+.36);
     B(65,axle+2.301*c,77+2.301*s,3.69,.084,.16,i%3?zinc:teal,0,0,t);
     B(67.85,axle+2.39*c,77+2.39*s,.28,.074,.136,ivory,0,0,t);
     B(70.27,axle+1.75*c,77+1.75*s,3.65,.18,.17,i%3===0?copper:slate,0,0,t);
     tube(72.73,axle+1.6*c,77+1.6*s,75.37,axle+1.46*c,77+1.46*s,.064,i%2?copper:steel);
     brace(77.84,axle+1.3*c,77+1.3*s,83.36,axle+2.58*c,77+2.58*s,.082,steel);
     if(!mobile)brace(78.18,axle+1.17*c,77+1.17*s,83.43,axle+2.38*c,77+2.38*s,.051,0xb85b30);
   }
   ring(60.59,.68,.31,slate);ring(60.45,.51,.22,teal);ring(60.32,.27,.12,blue);
   for(const k of [-1,1]){
     tube(68.24,4.54,77+k*2.03,71.28,4.54,77+k*2.03,.15,teal);
     tube(71.28,4.54,77+k*2.03,72.64,3.89,77+k*1.77,.15,teal);
     tube(72.64,3.89,77+k*1.77,75.53,3.89,77+k*1.77,.15,copper);
     cylinder(73.84,4.69,77+k*1.21,.44,2.27,rust,12,half);
     for(const x of [72.83,74.85])cylinder(x,4.69,77+k*1.21,.475,.13,zinc,12,half);
     B(64.97,axle,77+k*2.342,2.43,.53,.126,navy);
     B(64.97,axle,77+k*2.419,1.93,.097,.06,blue);
   }
   cone(77.83,83.46,1.29,2.57,axle,77,0x354859);
   cone(77.89,83.55,1.14,2.42,axle,77,0x522f24,true);
   ring(77.94,1.1,.13,rust);ring(78.04,.82,.1,amber);ring(78.13,.54,.12,ink);
   for(const x of [78.41,79.5,81.31,82.92,83.41]){
     const r=1.29+(x-77.83)*1.28/5.63;
     cone(x-.086,x+.086,r+.06,r+.095,axle,77,x===83.41?zinc:steel);
   }
   // The bell lip is an annulus; the centre remains open to the throat.
   mesh(new T.RingGeometry(2.39,2.68,N),zinc,83.51,F+axle,77,half);
   for(let i=0;i<4;i++){
     const x=87.38+i,h=1.21+i*1.68;
     B(x,h+.024,77,1,.05,7.98,ink);
     for(let j=0;j<9;j++)B(x,h+.057,73.42+j*.89,.98,.093,.094,copper);
     for(const k of [-1,1])B(x,h*.51,77+k*4,1,h,.09,steel);
   }
   for(const k of [-1,1])tag(7,89.87,4.48,77+k*4.17,2.43,k<0?PI:0);
   patch(71.3,F,77,31.7,10.3);
   // Raised control room and the passage under its floor. No structural
   // post intersects the two south portals or the interior return stairs.
   B(72,3.46,82.49,29.68,.32,.14,navy);
   B(72,3.37,82.4,29.64,.08,.066,yellow);
   for(const x of [57.2,62.4,70.7,77,86.8]){
     B(x,.54,82.74,.38,1.08,.4,yellow);
     B(x,.64,82.74,.4,.26,.42,navy);
     brace(x,2.71,82.89,x,3.37,83.54,.17,steel);
   }
   B(69.5,5.54,82.6,14.82,2.06,.066,glass);
   for(let i=0;i<=6;i++)B(62.08+i*2.47,5.54,82.6,.138,2.06,.225,navy);
   B(69.5,4.5,82.58,15.14,.13,.35,navy);
   B(69.5,6.55,82.58,15.14,.15,.39,navy);
   B(69.5,7.22,82.15,15.46,.069,.087,blue);
   tag(6,69.5,6.98,82.02,3.34,PI);
   for(const x of desks){
     B(x,4.48,83.61,3.74,.11,1.23,ivory);
     B(x,4.96,83.42,1.77,.89,.17,navy);
     sign(x,F+4.96,83.513,1.68,.813,screen);
     B(x,4.55,83.97,.97,.062,.31,dark);
     for(let i=0;i<5;i++)B(x+.83+i*.127,4.55,83.97,.08,.048,.09,i<3?blue:amber);
     B(x,7.05,86,2.9,.123,.24,white);
   }
   for(const x of [64.3,74.7]){
     for(let i=0;i<8;i++)B(x,3.97+i*.255,87.86,1.84,.147,.057,dark);
     for(let i=0;i<4;i++)B(x-.52+i*.21,5.79,87.813,.068,.048,.04,i===3?amber:blue);
   }
   B(69.5,5.41,88.79,4.73,2.34,.143,navy);sign(69.5,F+5.41,88.702,4.4,2.17,screen,PI);
   for(const x of [59.5,73.4,84.5]){
     B(x,3.299,85.59,2.46,.13,.32,white);
     line(x,87.77,2.47,.129,yellow);
   }
   for(const x of [62,77]){
     B(x,6.32,86,.3,.17,3.17,navy);
     B(x,6.32,86,.318,.045,1.57,white);
     for(const z of [84.46,87.54])B(x,4.92,z,.27,2.64,.18,navy);
   }

   // The transfer vessel echoes the trial hardware without a second nozzle.
   const tank=(x,r,w,c)=>cylinder(x,2.32,54.85,r,w,c,N,half);
   tank(skid,1.79,6.54,ivory);
   for(const dx of [-3.19,-2.49,-1.52,1.52,2.49,3.19]){
     tank(skid+dx,1.89,.16,slate);
     if(Math.abs(dx)===2.49)tank(skid+dx+.19,1.84,.21,teal);
   }
   for(const k of [-1,1]){
     tank(skid+3.28*k,1.69,.23,steel);
     tank(skid+3.44*k,.84,.19,navy);
     tank(skid+3.55*k,.57,.09,yellow);
     B(skid,2.32,54.85+k*1.8,2.57,.87,.132,teal);
     for(let i=0;i<3;i++)B(skid-.54+i*.54,2.32,54.85+k*1.89,.27,.53,.056,ivory,0,-.28);
     tube(skid-3.11,1.12,54.85+k*1.86,skid+3.11,1.12,54.85+k*1.86,.086,steel);
   }
   for(const [x,z] of cranePosts){
     B(x,.67,z,.49,1.34,.605,dark);B(x,.86,z,.51,.16,.612,yellow);
     brace(x,5.02,z,x,6.49,z+(54.85-z)*.61,.24,navy);
   }
   for(const x of [52.6,70.4]){
     B(x,6.45,54.85,.57,.45,5.83,slate);
     B(x,7.47,54.85,.32,.24,.3,red);
   }
   B(61.5,7.42,54.85,18.76,.144,1.14,navy);
   B(61.5,6.56,54.85,18.76,.15,1.17,slate);
   B(skid,6.32,54.85,2.45,.47,1.57,navy);
   sign(skid,F+6.32,55.65,2.06,.28,hazard);
   for(const k of [-1,1])tube(skid+k*.83,6.21,54.85,skid+k*.6,4.02,54.85,.038,slate);
   for(const {y,r,rows} of fuelRacks){
     const h=y-F,top=h+5.51,n=mobile?10:16;
     // Reuse open rings. Joining at the collision radius avoids a gap
     // behind the bands, and hidden caps don't accumulate in the batch.
     const rings=[];
     let low=0;
     for(const [high,color] of [[.24,navy],[.74,zinc],[.98,yellow],[3.92,zinc],[4.16,teal],[4.57,zinc],[4.81,navy]]){
       rings.push([new T.CylinderGeometry(r,r,high-low,n,1,true),color,(high+low)*.5]);
       low=high;
     }
     const lid=new T.CircleGeometry(r,n);
     let previous=new Map();
     for(const [z,...xs] of rows){
       for(const x of xs){
         for(const [part,color,Y] of rings)mesh(part,color,x,y+Y,z);
         mesh(lid,zinc,x,y+4.81,z,0,0,-half);
         cylinder(x,h+4.83,z,.54,.09,teal,n);
         tube(x,h+4.82,z,x,top,z,.116,steel);
         patch(x,y,z,3.72,3.72);
         for(const k of [-1,1]){
           const a=r+.32;
           line(x,z+k*a,2*a,.097,yellow,h);
           line(x+k*a,z,.097,2*a,yellow,h);
         }
         if(previous.has(x))tube(x,top,previous.get(x),x,top,z,.116,steel);
       }
       if(xs.length>1)tube(xs[0],top,z,xs.at(-1),top,z,.116,steel);
       else tube(rows[0].at(-1),top,rows[0][0],xs[0],top,z,.116,steel);
       previous=new Map(xs.map(x=>[x,z]));
     }
   }
   // Mark the dogleg between the tanks rather than directing traffic
   // straight at the first vessel outside the gate.
   for(let i=0;i<6;i++)line(60.04+i*.784,99.58,.39,1.12,ivory);
   for(const k of [-1,1]){
     const a=62+k*2.86,b=66.15+k*1.94,c=67.5+k*2.95;
     for(const [x,z,u,v] of [[a,103,a,104.65],[a,104.65,b,108],[b,108,b,110.25],[b,110.25,c,111.7]])
       brace(x,.021,z,u,.021,v,.062,yellow);
   }
   for(const [x,z,a] of [[62,103.45,0],[63.92,106.26,.89],[66.15,109.48,0]])
     B(x,.027,z,.12,.014,1.37,ivory,a);
 }
 return {names,points,zone,level,draw};
}

;
'use strict';
// Work in the launch island's survey frame. +z follows the raised rail line
// from the broken bridge to the pad. The flight stands to the left of it.
function createLaunchSector(S){
 const {slab,plaza,wall,beam,prop,crate,rail,steps}=S;
 const F=-7.34,U=-3.74,pi=Math.PI,half=pi/2;
 const steel=0x445768,navy=0x213543,dark=0x152632,metal=0x8696a3,light=0xc4cfd0,
   pearl=0xe9ebe9,orange=0xe65d23,gold=0xf6ae37,teal=0x157d85,azure=0x18597a;
 const names=['发射区 · 前场','发射区 · 整备库','发射区 · 塔下','发射区 · 发射台','发射区 · 指挥舱',
   '发射区 · 燃料场','发射区 · 运载轨道','发射区 · 输送管廊'];
 // Track stations use v = z + 40.5. The first level section after the
 // broken bridge carries the cable. From there the run to the two pipes
 // is 58.2 m, followed by the blue apron and the mast at station 175.13.
 const start=49.5,zip=51.3,quay=68.5,end=148,run=end-start,mid=(start+end)*.5;
 const track=-42,car=71.5,span=19.9,saddle=9.04;
 // The pair of exposed feed lines is on the pad side of the service
 // walk. The web over the tubes finishes flush with the handrail.
 const feeds=[111.69,112.95],riser=[-35.15,-13.36],bend=.9,pipeR=.43;
 const inlet=riser[0]+bend,outlet=riser[1]-bend,pipeTop=U+1.06;
 const pipeY=pipeTop-pipeR,bendY=pipeY-bend,pipeMid=(inlet+outlet)*.5;
 const decks=[
   [-48,-36,start,end],[-52,-48,117,146],[-36,-27,114,124],[-36,-9,124,143],
   [-36,-8,108,111],[-8,13,108,111],[9.5,13,111,123],[-8,13,123,126]
 ];
 const runs=[
   [-36,-33,100,108,F,U,'z'],[-7.6,-4.6,100,108,F,U,'z'],[9.5,12.5,126,134,U,F,'z'],
   [-22,-18,116,124,F,U,'z'],[-9,-1,128.5,132,U,F,'x']
 ];
 function level(x,z,y){
   if(y<F+1.8)return 1;
   if(y>=U&&x>=riser[0]-.48&&x<=riser[1]+.48&&z>111&&z<113.57)return 2;
   for(const [l,r,n,s] of runs)if(x>=l&&x<=r&&z>=n&&z<=s)return 2;
   if(y>=U-.16)for(const [l,r,n,s] of decks)if(x>=l&&x<=r&&z>=n&&z<=s)return 2;
   return 1;
 }
 function zone(x,z,y){
   const up=level(x,z,y)===2;
   if(x<=-36&&up)return names[6];
   if(x>=-8&&z>=98)return names[5];
   if(up&&z>=108&&z<=113.57)return names[7];
   if(z<114)return names[0];
   if(x>=-36&&x<=-27&&z<=124)return names[1];
   if(z>=132&&x>=-21&&x<=-9&&up)return names[4];
   return names[up?3:2];
 }
 const points=[
   ['发射台',-19.5,126,U],['整备库',-31,118,U],['指挥舱',-18,135,U],
   ['塔下',-24,126,F],['燃料场',3,117,F],['轨道',-44,111,U],['输送管廊',-13,109.5,U],
   ['发射前场',-24,70,F],['装卸场',-27,144,F]
 ];
 // The diagonal starts behind the last crate, six metres beyond the
 // return stairs. Clip the atlas, sea wall, map and feet to this outline.
 const apron=[[-52,88],[14,88],[14,140],[2.65,146],[-52,146]];
 plaza(apron,F,false);
 // The point at the channel splits into two banks. The western one
 // passes below the last level span, clear of the broken plates. Leave
 // the water between the eastern corner and the service bridge open.
 const point=[[-36.4,56.7],[-27.15,50.08],[-21.65,50.08],[-15.31,56.7]];
 slab(-49.6,-3.4,56.7,quay,F,0x879599);
 plaza(point,F,0xb8baba);
 slab(-52,14,quay,88,F,0x879599);
 slab(-52,2.65,146,end,F,0x788991);
 for(const e of [
   [-52,quay,-49.6,quay],[-49.6,quay,-49.6,56.7],[-49.6,56.7,...point[0]],
   [...point[0],...point[1]],[...point[1],...point[2]],[...point[2],...point[3]],
   [...point[3],-3.4,56.7],[-3.4,56.7,-3.4,quay],[-3.4,quay,.5,quay],[7.5,quay,14,quay],
   [13.92,quay,13.92,139.95],[13.92,139.95,2.65,145.91],[2.65,145.91,2.65,end],
   [2.65,end,-51.92,end],[-51.92,end,-51.92,quay]
 ])rail(...e,F);
 for(const [i,[l,r,n,s]] of decks.entries()){
   slab(l,r,n,s,U,[false,0x65798e,0x65798e,0x576875,false,light,light,light][i],2);
   if(i<4)beam(l+.02,r-.02,n+.02,s-.02,U-.55,U-.2,steel).stand=true;
 }
 for(const [l,r,n,s,a,b,axis] of runs)steps(l,r,n,s,a,b,22,axis);
 for(const e of [
   [-36.06,start,-36.06,56.7],[-47.94,54,-47.94,56.7],
   [-52,117,-48,117],[-52,145.9,-48,145.9],
   [-47.93,145.9,-47.93,end-.08],[-36.07,143,-36.07,end-.08],[-47.93,end-.08,-36.07,end-.08],
   [-36,114,-27,114],[-27,114,-27,124],[-27,124,-22,124],[-18,124,-9,124],
   [-9,124,-9,128.5],[-36,143,-9,143],
   [-33,108,-7.6,108],[-4.6,108,13,108],[-36,111,9.5,111],[13,108,13,126],
   [9.5,111,9.5,123],[-8,123,9.5,123],[-8,123,-8,126],[-8,126,9.5,126],[12.5,126,13,126]
 ])rail(...e,U);
 // A screen on the outboard edge shields the dock. The opposite side is
 // open over the road, with the stair landing beside the two silver pipes.
 const screens=[[-47.92,56.7,117],[-51.9,117,146]];
 for(const [x,n,s] of screens)wall(x-.06,x+.06,n,s,U,U+2.32,false);
 const legs=[];
 for(const x of [-47.38,-36.64])for(const z of [89.7,97.8,107.3,115.6,125.8,134.6,142.4])legs.push([x,z]);
 for(const x of [-33.5,-25.3,-9.5])for(const z of [125,141.97])legs.push([x,z]);
 legs.push([-51.1,118.5],[-51.1,140.3]);
 for(const [x,z] of legs)prop(x,z,.6,.6,F,U-F-.55,steel).stand=true;
 // Keep both ends open under the viaduct. The columns have the same
 // footprints at the terminal and at the north approach to the pad.
 const bents=[59.26,68.77,78.2,145.65];
 for(const z of bents){
   for(const x of [-46.55,-37.45])prop(x,z,.91,1.18,F,2.73,steel).stand=true;
   beam(-47.32,-36.68,z-.67,z+.67,U-.87,U-.55,navy).stand=true;
 }
 // The yellow transfer building sits below the inbound end of the train.
 // Keep the service road and the covered lane separate from the track.
 const plant=[-16,63.96,13.21,11.24,8.09];
 prop(plant[0],plant[1],plant[2],plant[3],F,plant[4],false);
 prop(-12.33,62.59,4.23,5.34,F+plant[4],5.12,false);
 // Drive-through canopy just behind the angled quay. Two protection
 // walls flank a second walking line from the front yard to the tip.
 beam(-33.26,-15.12,76.42,81.74,F+3.08,F+3.45,steel);
 for(const x of [-32.82,-15.56])for(const z of [76.91,81.25])
   prop(x,z,.36,.36,F,3.08,navy);
 // Leave space for the vault arc under both canopy openings. Use the
 // sill's finished height, including the steel cap, for the handhold.
 const canopySill=1.04,canopyHead=2.98;
 for(const [l,r] of [[-31.92,-26.23],[-21.57,-16.4]]){
   wall(l,r,76.75,77.08,F,F+canopySill,light).rail=true;
   beam(l,r,76.75,77.08,F+canopyHead,F+3.08,azure);
   for(const x of [l+.046,r-.046])prop(x,76.916,.093,.141,F+canopySill,canopyHead-canopySill,metal);
 }
 // Power cabinets and pipe manifolds on the stepped end of the island;
 // the lane along the southern edge stays open on the seaward side.
 const banks=[[-29.78,145.66,9.88,1.62,2.27],[-5.85,141.17,4.35,1.71,1.51]];
 for(const [x,z,w,d,h] of banks)prop(x,z,w,d,F,h,navy);
 const drums=[-11.53,-7.79,-4.05];
 const drumLine=145.49,jib=144.96;
 for(const x of drums)prop(x,drumLine,2.45,2.45,F,3.64,false).rounding=1.225;
 // The small loading jib faces outboard so that the two shoulders stay clear.
 prop(-36.74,jib,.47,.49,U,5.76,metal);
 beam(-37.13,-32.32,jib-.21,jib+.21,U+5.38,U+5.77,steel);
 prop(track,end-1.02,3.72,.41,U,.74,navy);
 crate(-46.56,143.28,1.65,2.04,U,1.23,steel);
 // Separate the collars, tube and walkable edges of the transporter.
 // A solid block across a collar would stop shots through the open
 // space on either side of the tube. The curved shell has no handholds.
 prop(track,car,4.31,span,U,1.62,false);
 for(const dir of [-1,1]){
   const z=car+saddle*dir;
   beam(track-2.255,track+2.255,z-.395,z+.395,U+4.28,U+4.7,false);
   prop(track,z,4.63,.91,U+1.245,.57,false).caseTop=false;
   prop(track,z+dir*.934,1.57,dir>0?.28:.154,U+2.12,1.58,false);
   for(const s of [-1,1]){
     const x=track+s*2.29;
     prop(x,z,.47,.82,U+1.475,3.15,false);
     prop(x,z,.61,1.13,U,.69,false);
     for(const h of [1.815,3.65])prop(track+s*1.655,z,.8,.53,U+h,.57,false).caseTop=false;
   }
 }
 for(const [w,h] of [[.68,2.58],[1.68,2.24],[2.25,1.75],[2.59,.92]])
   prop(track,car,w,span-.18,U+2.91-h/2,h,false).caseTop=false;
 // The cross-deck clears a supply truck below it. Its surface is a thin
 // metal grid over the two actual conduits, flush with the rail shoulder.
 beam(-36,-8,108,111,U-1.03,U-.2,false).stand=true;
 for(const x of [-32.54,-8.43])for(const z of [108.17,110.83])prop(x,z,.32,.32,F,2.58,steel).stand=true;
 // Split the elbow at equal intervals of *squared* height. This keeps
 // the radial error below 4 cm even at the crown and leaves the curved
 // undercut open. The tighter inner bend gets three short intervals.
 const rack=[];
 const outer2=(bend+pipeR)**2,inner2=(bend-pipeR)**2;
 const cut=i=>i<=3?inner2*i/3:inner2+(outer2-inner2)*(i-3)/10;
 for(const z of feeds)for(const s of [-1,1]){
   const x=s<0?inlet:outlet,p=x+s*bend;
   Object.assign(prop(p,z,2*pipeR,2*pipeR,F,bendY-F,false),{rounding:pipeR,stand:true,noPull:true});
   for(let i=0;i<13;i++){
     const h=cut(i),t=cut(i+1),a=(h+t)*.5;
     const outer=Math.sqrt(outer2-a),inner=Math.sqrt(Math.max(0,inner2-a));
     const b=beam(x+(s<0?-outer:inner),x+(s<0?-inner:outer),z-pipeR,z+pipeR,
        bendY+Math.sqrt(h),bendY+Math.sqrt(t),false);
     b.stand=b.noPull=true;
   }
 }
 for(const z of feeds){
   const b=prop(pipeMid,z,outlet-inlet,pipeR*2,pipeY-pipeR,pipeTop-pipeY+pipeR,false);
   b.stand=true;
 }
 // Maintenance tread between the pipes and the two cap strips. These
 // support a vault across the yellow rail, leaving the road open below.
 for(const [z,d] of [[111.16,.22],[112.32,.46],[113.48,.22]]){
   const b=beam(inlet,outlet,z-d/2,z+d/2,pipeTop-.13,pipeTop,false);
   b.stand=true;rack.push([z,d]);
 }
 const palms=[[-26.45,103.35],[-9.34,101.65]];
 for(const [x,z] of palms){
   prop(x,z,1.56,1.56,F,.37,0x87988e);
   prop(x,z,.31,.31,F+.37,4.07,false).rounding=.155;
 }
 prop(-21.8,100.98,3.12,10.93,F,3.04,false).rounding=.28;
 for(const [x,z] of [[-31,98],[-10.1,116.2],[-22.63,122]])prop(x,z,.19,.19,F,5.5,false);
 // The roof of the west workshop forms the blue apron alongside the pad.
 for(const z of [114.1,123.9])for(const [l,r] of [[-36,-33.5],[-29.5,-27]])
   wall(l,r,z-.1,z+.1,F,U-.55,light);
 for(const x of [-35.9,-27.1])for(const [n,s] of [[114.2,117],[120.8,123.8]])
   wall(x-.1,x+.1,n,s,F,U-.55,light);
 for(const z of [114,124])beam(-33.5,-29.5,z-.12,z+.12,F+2.72,U-.55,navy);
 for(const x of [-36,-27])beam(x-.12,x+.12,117,120.8,F+2.72,U-.55,navy);
 prop(-34.01,121.91,2.5,1.33,F,1.06,steel);
 // The east sill replaces the deck fence. A second rail through the
 // opening would still catch the body during a drop to the yard.
 const boothHead=U+2.92;
 for(const [l,r] of [[-21,-19.55],[-16.45,-9]]){
   wall(l,r,132,132.24,U,U+.94,teal).rail=true;
   beam(l,r,132,132.24,boothHead,U+3.44,navy);
 }
 beam(-19.55,-16.45,132,132.24,boothHead,U+3.44,navy);
 wall(-21,-20.75,132.24,142.75,U,U+3.44,light);
 wall(-21,-9,142.75,143,U,U+3.44,light);
 wall(-9.24,-9,132.24,142.75,U,U+.94,teal).rail=true;
 beam(-9.24,-9,132.24,142.75,boothHead,U+3.44,navy);
 beam(-21.32,-8.8,131.6,143.21,U+3.44,U+3.7,steel);
 for(const [x,z] of [[-19.6,132.12],[-16.39,132.12],[-9.13,132.13],[-9.13,137.72],[-9.13,142.67]])
   prop(x,z,.24,.24,U,3.44,metal);
 for(const x of [-17.91,-11.99])prop(x,141.8,4.31,1.25,U,.97,steel);
 prop(-12.98,133.01,4,1.17,U,.88,navy);
 // A broad dark base and a tapering three-leg mast are the long-distance
 // silhouette. Foot traffic can pass between the four perimeter legs.
 const tx=-28.22,tz=134.63;
 for(const x of [tx-4.42,tx+4.42])for(const z of [tz-4.38,tz+4.38])
   prop(x,z,1.08,1.08,U,3.78,navy);
 prop(tx,tz,4.53,4.53,F,U-F-.55,dark);
 prop(tx,tz,4.53,4.53,U,4.42,navy);
 beam(tx-5.65,tx+5.65,tz-5.65,tz+5.65,U+3.78,U+6.84,false);
 for(const [w,b,t] of [[3.33,6.84,17],[2.22,17,27],[1.23,27,35],[.48,35,40]])
   prop(tx,tz,w,w,U+b,t-b,false);
 for(const x of [-7.63,9.97,12.95])for(const z of [108.31,110.67,123.35,125.67])
   if((x>0||z>=120)&&!(x===9.97&&z>125))prop(x,z,.213,.214,F,3.36,navy);
 // Three upright cryogenic tanks, a horizontal vessel and a return walk.
 const tanks=[[-5.04,116.4,9.95],[.42,116.4,9.95],[5.88,116.4,9.95]];
 for(const [x,z,h] of tanks)prop(x,z,4.09,4.09,F,h,false).rounding=2.045;
 prop(5.17,104.55,12.61,3.7,F,4.04,false).rounding=1.85;
 prop(1.35,120.79,6.38,1.27,F,1.31,metal);
 const walls=[[-8.18,-7.92,98,107.8],[-8.18,-7.92,111,117],[-8.18,-7.92,121,126],
   [-4.53,1.1,98,98.25],[6.9,14,98,98.25],[-8,-1.3,125.75,126],[2.7,8.13,125.75,126],[13.58,13.86,98,126]];
 for(const row of walls)wall(...row,F,F+2.87,navy);
 // The white and amber launch control stack borders the east service spur.
 prop(11.13,92.84,4.94,8.08,F,10.62,light);
 const cargo=[
   [-25.72,53.04,2.31,1.73,1.25,navy],[-6.73,60.79,3.63,1.58,1.39,metal],
   [-18.31,83.62,2.79,1.63,1.69,teal],[-31.02,85.72,3.23,1.47,1.15,azure],
   [-21.93,145.31,4.08,2.14,1.47,teal],[-16.96,145.29,2.32,2.31,1.34,light],
   [-32.72,69.61,3.39,2.03,1.63,azure],[-50.12,143.29,1.94,2.64,1.11,steel],
   [-49.53,93.81,2.68,1.97,1.35,teal],[-30.92,91.42,4,1.74,1.22,light],[-27.58,96.68,2.52,2.07,1.32,metal],
   [-10.27,89.94,4.14,1.55,1.57,light],[-3.32,97.14,2.61,1.62,1.23,metal],
   [-28.67,105.36,2.07,2.85,1.26,steel],[-31.84,112.47,2.38,1.41,1.07,light],
   // Keep the western climb start out from under the ascending flight.
   [-10.14,112.76,2.17,1.44,1.09,light],[-15.69,121.51,1.96,1.52,1.75,teal],
   // The deck girders leave 3.05 m here. Keep 1.94 m above each lid.
   [-38.95,132.13,2.6,1.71,1.11,teal],[-33.5,138.61,2.26,2.23,1.11,steel],
   [-11.43,134.45,2.61,1.4,1.11,metal],[-22.05,141.56,1.97,2.71,1.14,light],
   [-1.27,141.65,1.67,3.41,1.48,teal],[8.83,138.15,3.93,1.77,1.57,light],
   [-38.12,52.6,2.32,2.17,1.64,0x596471,U],
   [-38.27,111.42,1.93,1.45,1.21,navy,U],[-46.74,114.08,1.9,2.42,1.42,light,U],
   [-37.48,120.63,2.15,1.79,1.39,light,U],[-51.03,126.6,1.34,4.3,2.18,steel,U],
   [-49.02,126.6,2.1,4.3,1.71,metal,U],[-50.31,134.71,2.12,3.05,1.26,azure,U],
   [-30.11,120.55,2.31,2.53,1.17,azure,U],[-34.11,124.87,2.44,1.85,1.29,metal,U],
   [-23.42,129.12,2.44,2.15,1.32,steel,U],[-12.36,127.44,2.36,1.8,1.28,metal,U]
 ];
 for(const [x,z,w,d,h,c,y=F] of cargo)crate(x,z,w,d,y,h,c);
 // One page of UVs for the painted apron and all of the bilingual signs.
 // The shadows are a static projection of the actual decks and cargo; no
 // per-frame shadow caster or material per sign is needed.
 function markings(K){
   const {mobile,T,stamp,mat,mesh}=K;
   const panels=[
     ['发射区','L 07   /   LAUNCH COMPLEX','#ff963f'],['整备库','01   /   ASSEMBLY','#62d9e5'],
     ['发射台','02   /   LAUNCH PAD','#ffab3f'],['指挥舱','03   /   TELEMETRY','#61e2db'],
     ['燃料场','04   /   STORAGE','#f6ba48'],['运载轨道','01   /   TRANSFER LINE','#62d9e5'],
     ['水平试车间','NE   /   TEST STAND','#ffd45b'],['码头','02   /   QUAY','#76e0e8']
   ];
   const tex=stamp((c,w,h)=>{
     c.scale(w/1536,h/1024);
     c.save();c.beginPath();c.rect(0,0,1024,1024);c.clip();
     c.scale(1024/66,1024/58);c.translate(52,-88);
     const paint=(x,z,a,b,col)=>{c.fillStyle=col;c.fillRect(x,z,a,b)};
     const line=(pts,w,col,dashes=[])=>{
       c.strokeStyle=col;c.lineWidth=w;c.setLineDash(dashes);
       c.beginPath();for(const [x,z] of pts)c.lineTo(x,z);c.stroke();c.setLineDash([]);
     };
     const write=(x,z,txt,w,rot=pi,col='#e5dfbe')=>{
       c.save();c.translate(x,z);c.rotate(rot);c.scale(.01,.01);c.textAlign='center';
       c.textBaseline='middle';c.font='900 149px Arial,sans-serif';c.fillStyle=col;c.fillText(txt,0,0,w*100);c.restore();
     };
     const road='#55626a',gold='#f6c153',white='#e8e3cf';
     paint(-52,88,66,58,'#949fa2');paint(-52,92,66,6,road);
     paint(-33,91,24.32,39,road);paint(-49.53,98,14.17,48,'#51616c');
     paint(-36,124,28,19,'#617583');paint(-8,98,22,28,'#465d74');
     paint(-8,126,22,20,road);paint(.49,88,7.02,10,road);
     let seed=1720;const rnd=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
     for(let x=-52;x<14;x+=2.75)for(let z=88;z<146;z+=2.9){
       paint(x,z,2.75,2.9,rnd()<.5?'#e9e5e011':'#1e344410');
       paint(x,z,.048,2.9,'#283c465c');paint(x,z,2.75,.047,'#253a495a');
     }
     for(const z of [92.24,97.8])line([[-51.7,z],[-36,z]],.12,white);
     line([[.77,88],[.77,92],[-11,92]],.13,white);line([[7.24,88],[7.24,92],[8.67,92]],.13,white);
     line([[4,88],[4,95],[-14.15,95],[-14.15,128.3],[13.9,128.3]],.1,gold,[1.68,1.02]);
     line([[-11,97.4],[-11,125.4],[13.94,125.4]],.12,white);
     line([[-17.3,97.4],[-17.3,123.5]],.12,white);
     line([[-42,90],[-42,145.8]],.11,white,[1.8,1.21]);
     for(const [x,z] of [[-19.96,116],[-6.1,100],[-34.5,100]])for(const d of [0,-.65])
       line([[x-.76,z+d-.54],[x,z+d-.1],[x+.76,z+d-.54]],.18,gold);
     for(let i=0;i<10;i++)paint(1.28+i*.55,90.2,.33,1.31,white);
     for(const [x,z] of tanks){
       c.beginPath();c.arc(x,z,2.42,0,2*pi);c.strokeStyle=gold;c.lineWidth=.13;c.stroke();
     }
     write(-20,113,'L 07',4.02);write(-31.5,126.2,'01',3.1,0);write(4,136.8,'04',3.1,half);
     for(const [x,z,w,d,,,level] of cargo)if(!level){
       c.strokeStyle='#f0d19b';c.lineWidth=.088;c.strokeRect(x-w*.5-.24,z-d*.5-.24,w+.48,d+.48);
     }
     for(let i=0;i<2100;i++)paint(rnd()*66-52,rnd()*58+88,.05+rnd()*.15,.06,rnd()>.5?'#212e3540':'#e7eced39');
     c.beginPath();
     function cast(l,r,n,s,t){
       const x=t*.54,z=-t*.4;
       c.moveTo(l,n);c.lineTo(l+x,n+z);c.lineTo(r+x,n+z);c.lineTo(r+x,s+z);
       c.lineTo(r,s);c.lineTo(l,s);c.closePath();
     }
     for(const d of decks)cast(...d,3.6);for(const d of runs)cast(...d.slice(0,4),2.2);
     for(const [x,z,w,d,h,,level] of cargo)if(!level)cast(x-w/2,x+w/2,z-d/2,z+d/2,h);
     for(const [x,z,h] of tanks)cast(x-1.83,x+1.83,z-1.55,z+1.55,h);
     cast(-1.13,11.47,102.7,106.4,4);cast(-21,-9,132,143,7.3);
     cast(tx-1.19,tx+1.19,tz-1.19,tz+1.19,36);cast(-23.36,-20.24,95.52,106.44,3.04);
     for(const d of walls)cast(...d,2.87);
     c.fillStyle='#0d273d4d';c.fill();
     for(const [l,r,n,s] of decks)paint(l,n,r-l,s-n,'#081d3334');
     line([[13.52,136],[13.52,139.71],[2.54,145.51]],.13,gold);
     c.restore();
     panels.forEach(([title,en,tint],i)=>{
       c.save();c.translate(1024,128*i);
       paint(0,0,512,128,'#122632');paint(10,10,9,108,tint);paint(414,108,82,5,tint);
       c.fillStyle='#f5fafa';c.font='bold 51px "Microsoft YaHei",sans-serif';c.fillText(title,37,68,425);
       c.fillStyle=tint;c.font='bold 21px Arial,sans-serif';c.fillText(en,39,103,445);c.restore();
     });
   },mobile?1152:1536,mobile?768:1024);
   const atlas=mat(0xffffff,{map:tex.map});
   const paving=new T.BufferGeometry();
   paving.setAttribute('position',new T.Float32BufferAttribute(apron.flatMap(([x,z])=>[x,F,z]),3));
   paving.setAttribute('uv',new T.Float32BufferAttribute(apron.flatMap(([x,z])=>[
     (1+(x+52)*1022/66)/1536,(146-z)/58
   ]),2));
   paving.setIndex([0,2,1,0,3,2,0,4,3]);
   mesh(paving,atlas);
   function panel(x,y,z,w,a,i){
     const g=new T.PlaneGeometry(w,w/4),uv=g.getAttribute('uv');
     for(let j=0;j<4;j++){
       const u=uv.getX(j),v=uv.getY(j);
       uv.setXY(j,(1026+u*508)/1536,1-(128*i+2+124*(1-v))/1024);
     }
     mesh(g,atlas,x,y,z,a);
   }
   return panel;
 }
 function draw(K,G,D){
   const {box,beam,mesh,sign,rod,mobile,T}=K,{white,red,hazard,patch,cyl,glass,screen}=D;
   const panel=markings(K);
   const n=mobile?12:18;
   const hoop=(x,y,z,r,len,c,a=0,b=0)=>mesh(new T.CylinderGeometry(r,r,len,n,1,true),c,x,y,z,0,a,b);
   const sheet=(x,y,z,w,d,c)=>mesh(new T.PlaneGeometry(w,d),c,x,y,z,0,0,-half);
   // The custom painted polygon has no rectangular foundation. Close
   // every face below the waterline without extending a slab over the sea.
   for(let j=0;j<apron.length;j++){
     const [x,z]=apron[j],[u,v]=apron[(j+1)%apron.length];
     const width=Math.hypot(u-x,v-z),yaw=Math.atan2(z-v,u-x);
     for(const [depth,h,d,c] of [[1.86,3.716,.058,0x536571],[.423,.326,.105,navy],[2.74,.135,.094,0xb7b49a]])
       box((x+u)/2,F-depth,(z+v)/2,width,h,d,c,yaw);
   }
   for(const [x,z] of legs){
     box(x,F+.25,z,.75,.49,.75,navy);box(x,U-.67,z,.94,.25,.94,metal);
   }
   // One continuous pair of rails runs onto the island. The white kerbs
   // are shallow enough to cross sideways at walking speed.
   box(track,U-.1,mid,12,.2,run,0x35414e);
   // A steel expansion joint spans the last sloping and first level
   // triangles so neither bank exposes an open sub-pixel edge at 45°.
   box(track,U-.012,start,11.99,.088,.163,metal);
   box(4,F-.027,quay,6.96,.093,.144,metal);
   sheet(track,U+.022,mid,.45,run,0x28477a);
   for(const s of [-1,1]){
     const X=track+s*3.85;
     box(X,U-.014,mid,4.3,.068,run,pearl);
     box(track+5.94*s,U-.284,mid,.16,.53,run,0x5c6870);
     for(const [off,w,c] of [[.36,.14,pearl],[.54,.08,metal],[5.41,.095,0xe8b22b]])
       box(track+off*s,U+.026,mid,w,.022,run,c);
     // A dark rebate, steel channel and a thin bevel shade the inside
     // edge of each shoulder. The raised illusion is all in the paint:
     // running, sliding and landing still use the one continuous slab.
     for(const [off,w,c] of [[1.095,.19,0x2c3741],[1.26,.14,0x1f2931],
        [1.5,.34,0x10171c],[1.688,.036,0x77818a],[1.749,.086,0xc1c6c7],[1.82,.056,0xd9dada]])
       sheet(track+s*off,U+.025,mid,w,run,c);
     for(let z=start+1.6;z<end;z+=mobile?6.4:3.2){
       sheet(track+1.391*s,U+.03,z,.622,.184,0x485460);
       sheet(track+1.391*s,U+.031,z-.099,.622,.036,metal);
     }
     for(let z=start+4;z<end;z+=4)sheet(X,U+.024,z,4.3,.03,metal);
     // Baked contact strip below the carriage and each outrigger.
     sheet(track+2.192*s,U+.028,car,.688,span+.17,0x7b8690);
     sheet(track+2.6075*s,U+.028,car,.143,span+.17,0xa8b1b7);
     for(const dir of [-1,1]){
       const pos=car+dir*saddle;
       patch(track+2.36*s,U+.022,pos,3.18,3.68);
     }
     for(const z of [65,80,96,112,128,143])box(X,U-.623,z,2.38,.129,.38,white);
     const tx=track+s*1.28;
     box(tx,U+.46,end-1.276,.54,.38,.13,dark);
     box(tx,U+.53,end-1.351,.37,.122,.03,red);
     for(const z of bents){
       const x=track+4.55*s;
       box(x,F+.65,z,.947,.16,1.205,gold);
       box(x,F+.842,z,.947,.193,1.205,navy);
       for(const i of [-1,1])beam([x,F+2.31,z],[x,F+2.93,z+i*1.55],.21,metal);
     }
   }
   sign(track,U+.462,end-1.229,1.79,.28,hazard,pi);
   for(const z of [end-4.4,end-3.7,end-3])sheet(track,U+.037,z,3.52,.155,gold);
   beam([-36.74,U+3.74,jib],[-34.49,U+5.45,jib],.151,steel);
   for(const a of [-.08,.08])rod([-32.7+a,U+5.38,jib],[-32.7+a,U+3.54,jib],.027,dark);
   box(-32.7,U+3.48,jib,.35,.26,.29,gold);
   if(!mobile)mesh(new T.TorusGeometry(.152,.032,5,9,pi*1.53),steel,-32.7,U+3.24,jib,0,pi);
   // The tripod and cable are drawn by paintHarbourLine. Keep the landing
   // flat at both ends of the ride and carry the load into the viaduct.
   box(-46.09,U-.371,zip+.43,3.82,.563,4.44,steel);
   for(const off of [-1.37,.3,1.97])
     beam([-47.78,U-.566,zip+off],[-45.24,U-1.34,zip+off],.219,navy);
   for(const z of [start+.08,54]){
     box(-47.935,U+.59,z,.129,1.18,.132,orange);
     box(-47.935,U+1.17,z,.139,.109,.139,white);
   }
   for(let j=0;j<11;j++)box(-47.69,U+.047,start+.4+j*.349,.5,.016,.166,gold,pi/7);
   panel(-47.8,U+1.39,58.87,2.86,half,7);
   box(-47.939,U+1.39,58.87,.17,.84,2.98,navy);
   for(const [x,a,b] of screens){
     const z=(a+b)*.5,h=b-a;
     box(x,U+.29,z,.142,.58,h,navy);
     box(x,U+1.41,z,.029,1.67,h,glass);
     box(x,U+2.27,z,.16,.12,h,steel);box(x,U+2.21,z,.163,.043,h,orange);
     const cuts=Math.ceil(h/4.7);
     for(let i=0;i<=cuts;i++)box(x,U+1.17,a+i*h/cuts,.199,2.4,.15,steel);
   }
   for(const [x,z,w,d,,,y=F] of cargo)patch(x,y+.017,z,w+1.44,d+1.28);
   // Continue the apron below the original rail gauge. Short inlaid
   // strips cross the seams, leaving the three outside railings legible.
   const stripe=(x,z,w,d,c)=>box(x,F+.015,z,w,.023,d,c);
   for(const [a,b,z] of [[-36.4,-15.31,56.7],[-49.6,-3.4,quay],[-52,14,88],[-52,2.65,146]]){
     box((a+b)/2,F-.027,z,b-a,.083,.156,metal);
     stripe((a+b)/2,z,b-a,.037,navy);
   }
   for(const [a,b] of [[56.7,88],[146,end]]){
     box(track,F+.004,(a+b)/2,12,.006,b-a,steel);
     for(const s of [-1,1])stripe(track+s*3.83,(a+b)/2,.091,b-a,pearl);
     for(let j=a+1.17;j<b-.76;j+=2.29)stripe(track,j,.136,1.34,gold);
   }
   // A yellow launch services stack marks the bend between the low
   // causeway and the railway. The bulk of both volumes is collidable.
   {
     const [x,z,w,d,h]=plant;
     const cap=0xf7ad21;
     box(x,F+h*.5,z,w,h,d,light);
     box(x,F+2.39,z,w+.048,4.72,d+.046,cap);
     for(const y of [.17,4.84,h-.1])box(x,F+y,z,w+.21,.273,d+.22,navy);
     box(x,F+6.48,z,w+.056,.923,d+.058,steel);
     box(-12.33,F+h+2.56,62.59,4.23,5.12,5.34,pearl);
     for(const [a,b,c] of [[.21,.42,navy],[3.91,.41,cap],[4.66,.81,dark]])
       box(-12.33,F+h+a,62.59,4.36,b,5.48,c);
     for(const s of [-1,1]){
       const p=x+s*(w/2+.04);
       box(p,F+1.61,z,.112,3.18,2.67,navy);
       box(p+s*.041,F+1.44,z,.073,2.84,2.38,metal);
       for(const offset of [-3.94,3.94])box(p,F+1.54,z+offset,.068,1.11,1.98,steel);
       for(let j=-2;j<=2;j++)box(p,F+6.52,z+2*j,.108,1.17,.112,metal);
     }
     panel(x,F+5.94,z+d/2+.081,5,0,0);
     patch(x,F+.009,z,w+2,d+2);
     box(4,F+.005,78.25,7,.009,19.5,0x55626a);
     for(const p of [.77,7.24])stripe(p,78.25,.133,19.5,pearl);
     for(let j=0;j<6;j++)stripe(4,70+j*3.06,.13,1.91,gold);
     for(let j=0;j<6;j++)stripe(-25.5+j*.51,72,.23,1.13,pearl);
   }
   stripe(-24,84.6,.092,6.51,gold);
   stripe(-24,66.7,.092,21.72,gold);
   for(const x of [-25.77,-22.23]){
     stripe(x,79.24,.125,6.47,pearl);
     box(x,F+3.028,79.08,.266,.14,4.67,dark);
     box(x,F+2.947,79.08,.112,.038,4.54,white);
   }
   for(const x of [-32.82,-15.56])for(const z of [76.91,81.25]){
     box(x,F+.621,z,.401,.158,.401,gold);
     box(x,F+2.821,z,.433,.518,.437,metal);
     for(const s of [-1,1])beam([x,F+2.39,z],[x+s*.39,F+3.08,z],.102,steel);
   }
   for(const z of [76.439,81.729]){
     const s=z<80?-1:1;
     box(-24.19,F+3.288,z,18.22,.284,.147,navy);
     box(-24.19,F+3.189,z+.062*s,18.21,.071,.062,orange);
     for(const x of [-29.89,-18.48])box(x,F+3.269,z+.081*s,3.11,.074,.065,white);
   }
   for(const [x,w] of [[-29.075,5.69],[-18.985,5.17]]){
     box(x,F+canopySill-.026,76.915,w,.062,.369,steel);
     box(x,F+.249,76.914,w,.36,.354,azure);
   }
   // Paint the forward loading bay and the service strip behind the mast.
   for(const s of [-1,1]){
     stripe(-32.72,69.61+s*1.57,4.41,.081,gold);
     stripe(-32.72+s*2.17,69.61,.081,3.14,gold);
   }
   stripe(-22,143.68,29,.103,pearl);
   for(let j=0;j<7;j++)stripe(-35.18+4.18*j,147.18,2.38,.094,gold);
   for(const [x,z,w,d,h] of banks){
     box(x,F+h+.022,z,w+.056,.072,d+.046,metal);
     for(const s of [-1,1]){
       const p=z+d*.5*s;
       box(x,F+.16,p,w,.228,.046,orange);
       box(x,F+h*.615,p,w-.24,h*.566,.067,steel);
       for(const k of [-1,0,1]){
         const u=x+k*w/3;
         box(u,F+h*.61,p+s*.038,w/3-.237,h*.453,.066,dark);
         for(let j=1;j<=3;j++)box(u,F+h*(.399+j*.103),p+s*.077,w/3-.36,.046,.041,metal);
       }
     }
     patch(x,F,z,w+.88,d+.96);
   }
   for(const x of drums){
     cyl(x,F+1.83,drumLine,1.202,3.53,light,n);
     for(const [h,t,c] of [[.16,.31,navy],[1.14,.186,orange],[3.43,.31,steel]])
       hoop(x,F+h,drumLine,1.238,t,c);
     cyl(x,F+3.613,drumLine,.736,.083,navy,n);
     for(const s of [-1,1])box(x+s*.834,F+2.31,drumLine-.859,.097,1.94,.097,metal);
     patch(x,F,drumLine,3.73,3.77);
   }
   patch(-24.24,F,79.11,20.64,7.33);
   patch(-42,F,144.58,14.48,6.58);
   // Rail transporter with an octagonal end frame, shock mounts and a
   // long launch tube. The approach and return present different ends.
   box(track,U+.48,car,3.47,.88,span-.17,dark);
   box(track,U+1.22,car,4.29,.66,span,navy);
   box(track,U+1.585,car,4.31,.07,span,steel);
   cyl(track,U+2.91,car,1.286,span-.18,pearl,n,0,half);
   patch(track,U+.023,car,7.4,span+3.7);
   for(const [off,w,c] of [[-9.68,.41,dark],[-7.28,.36,gold],[-6.8,.14,steel],[0,.11,metal],
      [5.91,.41,azure],[6.43,.23,orange],[9.63,.5,navy]])hoop(track,U+2.91,car+off,1.31,w,c,0,half);
   for(const s of [-1,1]){
     const z=car+saddle*s,frame=s<0?dark:0x77848b;
     cyl(track,U+2.91,z+s*.751,1.08,.342,steel,n,0,half);
     cyl(track,U+2.91,z+s*.931,.925,.05,dark,n,0,half);
     if(s<0){
       cyl(track,U+2.91,z-.978,.736,.064,0x465f71,n,0,half);
       hoop(track,U+2.91,z-.969,.783,.087,metal,0,half);
     }else{
       // The nozzle sits inside the rear collar. Three concentric lips
       // give it depth without filling the hole in the outer frame.
       for(const [k,r,col] of [[.973,.81,metal],[1.014,.69,navy],[1.056,.48,dark]])
         cyl(track,U+2.91,z+k,r,.04,col,n,0,half);
     }
     box(track,U+4.49,z,4.51,.42,.79,frame);
     box(track,U+1.53,z,4.63,.57,.91,frame);
     for(const t of [-1,1]){
       const x=track+t*2.29;
       box(x,U+3.05,z,.47,3.15,.82,frame);
       box(x,U+.517,z,.61,.346,1.13,metal);
       box(track+t*2.56,U+.57,z,.095,.126,.69,gold);
       beam([track+t*1.45,U+1.48,z],[x,U+.63,z],.29,steel);
       for(const j of [-1,1]){
         beam([track+t*.86,U+2.91+j*.85,z],[x,U+3.04+j*1.36,z],.36,dark);
         beam([track+t*1.39,U+3.04+j*1.46,z],[x,U+3.04+j*.62,z],.319,frame,.817);
         cyl(track+t*2.28,U+3.05+j*1.3,z+s*.428,.112,.072,light,8,0,half);
       }
       box(track+t*1.76,U+.436,z-s*1.32,.53,.62,2.33,steel);
       if(!mobile)for(const off of [.64,1.41,2.15])
         cyl(track+t*1.956,U+.387,z-s*off,.373,.195,dark,10,half);
     }
     for(const j of [-1,1])box(track+s*2.139,U+1.2+j*.195,car,.067,.046,span-3.5,metal);
     box(track+s*1.29,U+2.91,car,.041,.23,4.69,azure);
     for(const k of [-6.31,-.47,6.27])box(track+s*2.14,U+1.184,car+k,.073,.12,.51,gold);
   }
   // The blue staging apron meets the unbroken shoulder just before the
   // mast. Mark the edge, lane and tie-downs without adding another step.
   sheet(-31.5,U+.014,119,8.82,9.82,0x3e6188);
   sheet(-31.5,U+.014,126.8,8.82,5.78,0x3e6188);
   for(const x of [-35.68,-27.32])sheet(x,U+.021,121.99,.105,15.86,pearl);
   for(const z of [114.27,119.42,124.62,129.52])sheet(-31.5,U+.021,z,8.23,.064,metal);
   for(const x of [-31.66,-28.56])for(const z of [119.04,122.07]){
     sheet(x,U+.029,z,.52,.071,gold);sheet(x,U+.029,z,.072,.52,gold);
   }
   // Sources and service lines are usable cover. The exposed silver
   // tubes sit inside their walkable steel web across the road.
   for(const s of [-1,1]){
     const z=109.5+s*.75;
     cyl(-21.95,U-.473,z,.457,28.1,light,n,half);
     for(const x of [-35.21,-30.37,-25.5,-20.64,-15.8,-8.58])hoop(x,U-.473,z,.488,.24,steel,half);
     for(const h of [-.058,-.95])box(-22,U+h,109.5+s*1.412,28,.134,.17,steel);
     for(let i=0;i<17;i++){
       const x=-36+i*28/17;
       beam([x,U-.91,109.5+s*1.395],[x+28/17,U-.111,109.5+s*1.395],.129,metal);
     }
   }
   // The continuous centre tread closes the gap between rounded pipes.
   // Toe strips leave the sides of both pipes visible from the roadway.
   box(-22,U-.054,109.5,28,.11,.68,steel);
   for(const s of [-1,1]){
     box(-22,U-.032,109.5+s*1.24,28,.086,.36,steel);
     box(-22,U+.016,109.5+s*.309,28,.02,.051,gold);
   }
   for(let i=0;i<=14;i++)box(-35.94+i*1.99,U-.016,109.5,.12,.075,2.96,metal);
   for(const x of [-23,-14])patch(x,F,109.5,12,5.8);
   // The silver feed returns rise out of the yard and curl onto the
   // elevated rack. Each bend has a true circular section at both ends.
   const len=outlet-inlet,pipeTint=0xacbac5;
   const elbow=new T.TorusGeometry(bend,pipeR,mobile?8:12,mobile?6:8,half);
   for(const z of feeds){
     hoop(pipeMid,pipeY,z,pipeR,len,pipeTint,half);
     for(const s of [-1,1]){
       const x=s<0?inlet:outlet,p=x+s*bend;
       mesh(elbow,pipeTint,x,bendY,z,0,s<0?half:0);
       hoop(p,(F+bendY)*.5,z,pipeR,bendY-F,steel);
       for(const [h,r,t,c] of [[F+.16,.479,.32,navy],[F+.45,.452,.16,gold],
          [bendY-.21,.456,.22,navy],[bendY-.062,.491,.102,metal]])
         cyl(p,h,z,r,t,c,mobile?8:12);
       patch(p,F,z,1.98,1.98);
     }
     for(let j=0;j<=4;j++)hoop(inlet+.15+(len-.3)*j/4,pipeY,z,.449,.182,steel,half);
   }
   for(const [z,d] of rack)box(pipeMid,pipeTop-.065,z,len,.13,d,navy);
   for(const s of [-1,1]){
     const z=112.32+s*1.197;
     box(pipeMid,pipeY-pipeR+.016,z,len,.137,.128,dark);
     for(let j=0;j<14;j++){
       const x=inlet+len*j/14;
       beam([x,pipeY-pipeR,z],[x+len/14,pipeTop-.061,z],.108,steel);
     }
   }
   for(let j=0;j<=14;j++){
     const x=inlet+.055+(len-.11)*j/14;
     box(x,pipeTop-.019,112.32,.11,.07,2.53,steel);
     if(j%2===0)for(const z of [111.123,113.517])box(x,pipeY,z,.112,.78,.128,navy);
   }
   for(const [x,z] of palms)G.palm(x,F+.37,z,5.89);
   // Long electric tractor with a blue chevron, wheel wells and side skirts.
   {
     const x=-21.8,z=100.98;
     patch(x,F,z,6,14);
     box(x,F+.64,z,2.78,.65,10.81,steel);box(x,F+1.97,z-.19,3.06,2.1,10.55,light);
     box(x,F+1.874,z-.19,3.083,1.75,10.29,0x153c74);
     box(x,F+1.27,z+5.15,2.77,1.11,.48,navy);
     box(x,F+1.27,z+5.417,2.48,.065,.07,white);
     for(const s of [-1,1]){
       for(const dz of [-4.33,-3.03,3.42,4.71]){
         const zz=z+dz;
         cyl(x+s*1.39,F+.5,zz,.5,.39,dark,10,half);
         cyl(x+s*1.594,F+.51,zz,.365,.065,metal,10,half);
       }
       for(const j of [-1,1])box(x+s*1.553,F+1.88+j*.37,z+.85,.062,.88,2.13,pearl,0,0,j*.383);
       box(x+s*1.559,F+1.88,z-.859,.059,1.79,.28,azure);
     }
   }
   for(const [x,z] of [[-31,98],[-10.1,116.2],[-22.63,122]]){
     box(x,F+2.66,z,.18,5.32,.18,metal);
     beam([x,F+5.22,z],[x+.45,F+5.65,z],.189,steel);
     box(x+.877,F+5.62,z,.948,.173,.329,steel);box(x+.877,F+5.52,z,.848,.051,.3,white);
   }
   for(const [l,r,a,b] of walls){
     const x=(l+r)/2,z=(a+b)/2,w=r-l,d=b-a;
     box(x,F+2.89,z,w+.047,.127,d+.047,orange);
     box(x,F+.129,z,w+.087,.238,d+.087,metal);
   }
   for(const [x,z,h] of tanks){
     cyl(x,F+h*.5,z,2,h,steel,n);
     for(const [b,len,r,c] of [[.3,.6,2.06,navy],[3.51,.118,2.02,light],[6.17,.1,2.02,metal],[h-.18,.22,2.067,metal]])hoop(x,F+b,z,r,len,c);
     mesh(new T.CylinderGeometry(2.014,2.014,h-.29,4,1,true,-2.33,.53),0x0f4c91,x,F+h*.49,z);
     cyl(x,F+h+.158,z,.56,.313,navy,10);
     cyl(x,F+h+.3,z,.727,.079,metal,10);
     for(const dx of [-.39,.39])box(x+dx,F+h-.21,z-2.043,.113,.168,.22,steel);
     patch(x,F,z,7.5,7.5);
   }
   {
     const x=5.17,z=104.55,w=12.1;
     cyl(x,F+2.2,z,1.81,w,pearl,n,half);
     for(const s of [-1,1]){
       const end=x+s*5.9;
       cyl(end,F+2.2,z,1.78,.48,metal,n,half);
       cyl(end+s*.28,F+2.2,z,.717,.32,navy,n,half);
       hoop(x+s*3.78,F+2.2,z,1.846,.31,navy,half);
       box(x+s*3.78,F+.38,z,.438,.76,3.31,steel);
     }
     patch(x,F,z,14.1,5.9);
   }

   for(const [x,z,yaw] of [[-7.85,102.46,half],[-8.24,114.23,-half]])panel(x,F+1.86,z,3.57,yaw,4);
   box(11.13,F+2.53,92.84,4.97,5.1,8.1,0xe4a01c);
   for(const h of [5.19,9.91])box(11.13,F+h,92.84,5.05,.37,8.18,navy);
   box(11.13,F+10.74,92.84,5.44,.253,8.71,steel);
   box(8.58,F+7.47,92.84,.079,4.34,7.65,0x637d95);
   for(const z of [89.23,91,92.84,94.62,96.47])box(8.53,F+7.47,z,.117,4.5,.099,metal);
   panel(8.582,F+2.97,92.84,5.76,-half,0);panel(11.13,F+3.16,88.73,4.21,pi,6);
   // The mast's form shows the launch direction clearly from offshore.
   const M=(x,h,z,w,t,d,c)=>box(tx+x,U+h,tz+z,w,t,d,c);
   const spar=(x,h,z,a,b,c,d,col)=>beam([tx+x,U+h,tz+z],[tx+a,U+b,tz+c],d,col);
   patch(tx,U,tz,14.21,14.21);
   for(const [h,t,w,c] of [[3.94,.32,11.26,dark],[5.19,2.22,10.88,navy],[6.43,.31,11.47,dark],[6.75,.18,10.26,steel]])M(0,h,0,w,t,w,c);
   for(const s of [-1,1]){
     for(const x of [-4.79,-2.4,0,2.4,4.79]){
       M(x,5.23,s*5.486,.145,2.08,.098,steel);
       M(s*5.486,5.23,x,.098,2.08,.145,steel);
     }
     for(const z of [-4.38,4.38]){
       M(s*4.42,.445,z,1.368,.89,1.36,steel);
       M(s*4.42,2.76,z,1.138,.238,1.12,gold);
     }
     for(const h of [4.78,5.77]){
       M(0,h,s*5.52,10.88,.08,.102,steel);
       M(s*5.52,h,0,.102,.08,10.88,steel);
     }
     M(0,6.38,s*5.77,11.41,.078,.108,metal);
     M(s*5.77,6.38,0,.108,.078,11.41,metal);
     M(0,3.716,s*4.94,4.62,.129,.229,white);
     M(s*4.91,3.716,0,.229,.129,4.62,white);
     panel(tx,U+5.208,tz+s*5.605,3.79,s>0?0:pi,2);
     sign(tx+s*2.307,U+1.08,tz,3.27,.31,hazard,s*half);
   }
   const mast=[[6.84,1.65],[16.81,1.65],[17.15,1.106],[26.78,1.106],[27.14,.605],[34.9,.605],[35.2,.23],[40,.23]];
   for(let i=1;i<mast.length;i++){
     const [a,u]=mast[i-1],[b,v]=mast[i];
     mesh(new T.CylinderGeometry(v*1.12,u*1.12,b-a,8,1,false,pi/8),i%2?navy:metal,tx,U+(a+b)*.5,tz);
   }
   for(const s of [-1,1]){
     for(const j of [-1,1]){
       const d=s*4.61,v=j*4.61;
       spar(d,6.78,v,1.1*s,16.74,1.1*j,.368,steel);
       spar(d,6.78,v,1.15*s,9.28,j*1.23,.26,dark);
       spar(3.14*s,10.81,3.14*j,1.15*s,10.81,1.23*j,.18,steel);
       spar(3.14*s,10.81,3.14*j,1.12*s,13.47,1.13*j,.15,steel);
       rod([tx+d,U+6.78,tz+v],[tx+s*.47,U+27.29,tz+j*.47],.032,steel);
       M(s*.75,29.1,j*.75,.073,6.37,.078,metal);
     }
     M(s*2.71,23.11,0,4.12,.49,1.21,metal);
     spar(s*4.48,23.13,0,s,21.17,0,.23,navy);
     M(0,12.11,s*1.723,.186,10.22,.127,metal);
     M(s*.986,21.91,.46,.221,10.12,.086,light);
     M(s*4.66,23.4,0,.26,.19,.23,red);
   }
   M(0,27.43,0,2.44,.59,2.44,light);M(0,35.1,0,1.35,.34,1.36,metal);M(0,40.1,0,.47,.33,.47,red);
   for(const [x,z,w,a] of [[-31.5,114,4,pi],[-31.5,124,4,0],[-36,118.9,3.8,-half],[-27,118.9,3.8,half]]){
     const c=Math.cos(a),s=Math.sin(a);
     for(const t of [-1,1])box(x+c*t*w*.5,F+1.417,z-s*t*w*.5,.145,2.834,.253,navy,a);
     box(x,F+2.697,z,w-.31,.041,.223,white,a);
     panel(x+.143*s,F+2.93,z+.143*c,1.27,a,1);
   }
   for(const x of [-17.91,-11.99]){
     box(x,U+1.023,141.8,4.39,.108,1.28,metal);
     box(x,U+2.076,142.646,3.24,1.27,.186,dark);
     sign(x,U+2.076,142.549,3.11,1.128,screen,pi);
     box(x,U+3.383,137.87,.41,.095,6.67,white);
   }
   panel(-18,U+3.061,131.975,2.56,pi,3);
   panel(-41.98,U-.266,87.966,1.98,pi,5);
   for(const [x,z,w,a,c] of [[-18,123.95,3.7,0,1],[-34.5,108.06,2.77,0,0],[-6.1,108.06,2.77,0,0],
      [11,125.95,2.79,0,0],[-9.05,130.25,3.23,half,0]])box(x,U+.025,z+(c?.16:0),w,.026,.089,gold,a);
 }
 // Only the inboard edge beyond the end of the short guard is open.
 const dropEdge={x:decks[0][1],from:screens[0][1],to:runs[0][2],top:U};
 return {names,level,zone,draw,points,dropEdge};
}

;
'use strict';
// All distances are in metres. The world renderer, tactical map, ray casts,
// patrol survey and multiplayer validator consume the same floor records.
function createCoast(zones,{begin,solid,surface,stairs,solids}){
 begin('coast');
 const regions=[],areas=new Map(),floorIndex=[],ids=new Map();
 const sea=-10.95,base=-7.34;
 function add(id,tone,make,frame){
   const start=solids.length,worldEdges=new Map();
   const shapes=[],floors=[],paths=[];
   const owner={id,tone,shapes,floors,paths};
   function save(form,b,color){
     b.area=id;
     if(color!==false)shapes.push({form,b,color});
     return b;
   }
   function slab(l,r,n,s,y,color=0x87939b,level=1){
     const f=surface(l,r,n,s,y,'quay',0,'z',false);
     f.story=level;floorIndex.push(f);floors.push(f);
     return save('slab',f,color);
   }
   const wall=(l,r,n,s,b,t,c=0xa8b5bc)=>save('wall',solid('wall',l,r,n,s,b,t,'bulkhead',false),c);
   const beam=(l,r,n,s,b,t,c=0x405369)=>save('beam',solid('beam',l,r,n,s,b,t,'header',false),c);
   function block(form,x,z,w,d,b,h,c){
     const q=solid('prop',x-w/2,x+w/2,z-d/2,z+d/2,b,b+h,form,false);
     if(h<=1.65&&Math.min(w,d)>.39)q.caseTop=true;
     return save(form,q,c);
   }
   const prop=(x,z,w,d,b,h,c=0x657889)=>block('prop',x,z,w,d,b,h,c);
   const crate=(x,z,w,d,b,h,c=0x72879a)=>block('crate',x,z,w,d,b,h,c);
   function rail(x,z,u,v,b,c=0xf4ae33){
     if(Math.abs(u-x)>.0001&&Math.abs(v-z)>.0001){
       const m=(x+u)/2,n=(z+v)/2,d=Math.hypot(u-x,v-z)/2+.043;
       const r=solid('prop',m-d,m+d,n-.043,n+.043,b,b+1.06,'rail',false);
       orientBox(r,Math.atan2(z-v,u-x));r.rail=true;r.ends=[x,z,u,v];
       return save('rail',r,c);
     }
     const r=solid('prop',Math.min(x,u)-.043,Math.max(x,u)+.043,Math.min(z,v)-.043,Math.max(z,v)+.043,b,b+1.06,'rail',false);
     r.rail=true;
     return save('rail',r,c);
   }
   function incline(l,r,n,s,a,b,count,axis,sides,c){
     const step=count>0,along=axis==='z',dx=along?0:r-l,dz=along?s-n:0;
     const f=surface(l,r,n,s,a,step?'coastStep':'grade',b-a,axis,false);
     f.count=count;f.sides=sides===true?[-1,1]:sides||[];
     floorIndex.push(f);floors.push(f);
     if(step){
       // Close the shallow end of each flight to the floor. Keep the
       // high end open only where the first open tread clears a head.
       f.closed=Math.min(count,Math.ceil(2.13*count/Math.abs(b-a)));
       f.closedTo=Math.min(a,b)+Math.abs(b-a)*f.closed/count;
       stairs.push(f);
       paths.push([f.x,f.z]);
     }else{
       // A single exact inclined ray surface. Don't add the bounding box
       // as a wall or the player would hit its high end on the way up.
       const slope=(b-a)/(dx+dz);
       const q=solid('deck',l,r,n,s,Math.min(a,b)-.24,Math.max(a,b),'slope',false);
       const t=[a,along?0:slope,along?slope:0];
       q.bank=t.concat(t);q.area=id;
     }
     const cuts=count||Math.ceil((dx+dz)/.5);
     for(let i=0;i<cuts;i++){
       const x=l+dx*i/cuts,z=n+dz*i/cuts,x2=along?r:l+dx*(i+1)/cuts,z2=along?n+dz*(i+1)/cuts:s;
       const j=b>a?i:cuts-1-i,skirt=step&&j<f.closed;
       if(step){
         const top=a+(b-a)*(i+(b>a?1:0))/cuts;
         solid('step',x,x2,z,z2,skirt?Math.min(a,b):top-.27,top,'coastStep',false).area=id;
         if(j===f.closed-1){
           const lip=top-Math.abs(b-a)*(.6/(dx+dz)+1/cuts)-.03;
           // The riser closes the undercroft, but ends below the tread.
           // An airborne foot above the lip can cross the adjacent rail.
           Object.assign(solid('wall',x,x2,z,z2,Math.min(a,b),lip,'stairFoot',false),
             {area:id,stand:true,noPull:true});
         }
       }
       for(const sign of f.sides){
         const u=sign<0?l:r,v=sign<0?n:s,y=a+(b-a)*(i+.5)/cuts;
         const q=solid('prop',along?u-.042:x,along?u+.042:x2,along?z:v-.042,along?z2:v+.042,
           skirt?Math.min(a,b):y-.19,y+1.06,'banister',false);
         q.rail=true;q.area=id;
       }
     }
     return save('incline',f,c);
   }
   const steps=(l,r,n,s,a,b,count,axis='z',sides=true,c=0x647485)=>incline(l,r,n,s,a,b,count,axis,sides,c);
   const grade=(l,r,n,s,a,b,axis='z',c=0x677987,sides=true)=>incline(l,r,n,s,a,b,0,axis,sides,c);
   function plaza(points,y,color=0x72828c,level=1,rise=0){
     const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
     const l=Math.min(...xs),r=Math.max(...xs),n=Math.min(...zs),s=Math.max(...zs);
     // Each slumped shoulder has the same clipped plane for feet and rays.
     // Keep the broken silhouette on the map, including the missing pieces.
     const f=rise?grade(l,r,n,s,y,y+rise,'z',false,false):slab(l,r,n,s,y,false,level);
     f.story=level;
     f.outline=points;solids.at(-1).edges=f.edges=quayEdges(points);
     return save('plaza',f,color);
   }
   function liftDeck(l,r,n,s,y){
     const surface=slab(l,r,n,s,y,false,2);
     return {surface,deck:solids.at(-1)};
   }
   Object.assign(owner,make({slab,plaza,wall,beam,prop,crate,rail,steps,grade,liftDeck}));
   owner.localFloors=floors;
   if(frame){
     owner.frame=frame;
     // Drawing callbacks and custom surface details stay in local metres.
     // The physics records, zone queries, routes and map are in world space.
     owner.localFloors=floors.map(b=>({...b}));
     for(const s of shapes)s.b={...s.b};
     for(const f of floors){
       frame.move(f);
       if(f.outline){
         const corners=f.outline.map(p=>frame.point(...p));
         const edges=quayEdges(corners);
         worldEdges.set(f.edges,edges);f.edges=edges;f.outline=corners;
       }
     }
     for(let i=start;i<solids.length;i++){
       const b=frame.move(solids[i]);
       if(b.edges)b.edges=worldEdges.get(b.edges);
     }
     owner.points=owner.points.map(([key,...p])=>[key,...frame.point(...p)]);
     owner.paths=paths.map(p=>frame.point(...p));
     for(const key of ['zone','level']){
       const resolve=owner[key];
       if(resolve)owner[key]=(x,z,y)=>resolve(frame.U(x,z),frame.V(x,z),y);
     }
   }
   for(let i=start;i<solids.length;i++)solids[i].area=id;
   for(const name of owner.names){
     if(ids.has(name))continue;
     ids.set(name,zones.length);zones.push({name,tone});
   }
   regions.push(owner);areas.set(id,owner);
 }
 const diagonal=-Math.PI/4,track=siteFrame(51.6,51.6,diagonal);
 const pier=siteFrame(13,14);
 const testing=siteFrame(...track.point(16.1,-1.7),diagonal,30,50);
 const launch=siteFrame(...track.point(0,128.5),diagonal,-42,88);
 add('westShore','#82d3ed',createWestShore);
 add('westService','#82d3ed',S=>createServiceRoad(S,false));
 add('eastService','#69ddec',S=>createServiceRoad(S,true));
 add('waterfront','#72f0cd',S=>createWaterfront(S,track));
 add('eastShore','#69ddec',S=>createEastShore(S,track));
 add('railway','#ecba5b',createRailway,track);
 add('pier','#5ed7fc',createPortSector,pier);
 add('testStand','#a5e5a8',createTestSector,testing);
 add('launchPad','#ffb850',createLaunchSector,launch);
 const westDoor=solid('wall',-105.66,-95.34,-22.1,-21.9,base,base+4.8,'shutter',false);
 westDoor.area='westShore';
 const westGate=cardGate('西区大门','西区大门卡',[westDoor],(x,y,z)=>
   Math.abs(x+100.5)<=5.3&&Math.abs(z+22)<=2.55&&y>=base-.08&&y<=base+1.08,1100);
 const {A,B,Y,left,right}=liftSpan;
 const doors=[A,B].map(t=>{
   const b=solid('wall',left,right,t-.1,t+.1,Y,Y+(B-A)/2,'shutter',false);
   b.area='railway';return track.move(b);
 });
 const {leaves}=areas.get('railway');
 const drawbridge=cardGate('东区吊桥','东区吊桥卡',doors,(x,y,z)=>{
   const u=track.U(x,z),v=track.V(x,z);
   return u>=left&&u<=right&&y>=Y-.1&&y<=Y+1.08&&(v<=A&&v>=A-2.8||v>=B&&v<=B+2.8);
 },1700,t=>{
   const angle=(1-t)*Math.PI/2,height=(B-A)/2*Math.sin(angle);
   for(const [i,{deck,surface,edge,guard}] of leaves.entries()){
     // The raised leaves seal the approaches. During the lowering animation
     // ray casts use their actual inclination, with no floor in midair.
     doors[i].h=t===0?Y+height:Y;
     surface.raised=t<1;
     edge.base=guard.base=t===1?Y:Infinity;
     deck.base=t===0?Infinity:Y-.2;
     deck.h=Y+height;
     const slope=(i?-1:1)*Math.tan(angle);
     deck.plane=t>0&&t<1?[Y+Math.abs(slope)*(B-A)/4,slope*track.s,slope*track.c]:null;
   }
 });
 drawbridge.reset();
 const at=indexFootprints(floorIndex,.0001);
 function region(x,z,y){
   let best,delta=Infinity;
   for(const f of at(x,z))if(onSurface(f,x,z)){
     if(y==null)return areas.get(f.area);
     const h=f.elevation?f.elevation(x,z):f.h+f.rise*(f.axis==='x'?(x-f.l)/f.w:(z-f.n)/f.d);
     const d=Math.abs(y-h)+(h>y+.21?5:0);
     if(d<delta){best=f.area;delta=d}
   }
   return areas.get(best);
 }
 const level=(x,z,y)=>region(x,z,y)?.level?.(x,z,y)||(cable.contains(x,y,z)?2:1);
 function zone(x,z,y){
   const a=region(x,z,y);
   if(!a&&cable.contains(x,y,z))return ids.get('码头 · 滑索平台');
   return a?ids.get(a.zone(x,z,y))??ids.get(a.names[0]):ids.get('中心花园');
 }
 const cable=harbourLine(launch.point(-46.8,51.3),pier.point(-41,71.5));
 return {westGate,drawbridge,sea,base,regions,areas,region,level,zone,cable,track,breakAt:railBreak.center,
   // The 30 cm patrol grid cannot resolve the hairline gaps between the
   // torn shoulders. Keep the AI on the continuous centre deck here.
   tornEdge(x,z){
     const t=track.V(x,z),q=Math.abs(track.U(x,z));
     return t>railBreak.start-.2&&t<railBreak.end+.2&&q>brokenTrackHalfWidth-.18&&q<6.1;
   },
   points:regions.flatMap(a=>a.points),paths:regions.flatMap(a=>a.paths),
   bounds:{left:-149,right:163,top:-150,bottom:221}};
}

function quayEdges(points){
 const center=points.reduce(([a,b],[x,z])=>[a+x/points.length,b+z/points.length],[0,0]);
 return points.map(([a,b],i)=>{
   const [u,v]=points[(i+1)%points.length];
   const p=b-v,q=u-a,sign=p*(center[0]-a)+q*(center[1]-b)>0?1:-1;
   const x=p*sign/Math.hypot(p,q),z=q*sign/Math.hypot(p,q);
   return {x,z,d:x*a+z*b};
 });
}

// The harbour zip connects two raised landings above the water. It has
// no invisible road. A peer can only occupy the actual straight corridor.
function harbourLine([x,z],[u,v]){
 const dx=u-x,dz=v-z,dist=Math.hypot(dx,dz),speed=10.35,duration=dist/speed,y=-3.74;
 const height=t=>{
   const q=Math.max(0,Math.min(1,(t-.075)/.81));
   return y-.56*4*q*(1-q);
 };
 return {x,z,u,v,y,dist,speed,duration,height,
   near(p){
     if(Math.abs(p.y-y)>.14)return 0;
     return Math.hypot(p.x-x,p.z-z)<1.84?1:Math.hypot(p.x-u,p.z-v)<1.84?-1:0;
   },
   contains(a,h,b){
     const t=((a-x)*dx+(b-z)*dz)/(dist*dist);
     return t>=0&&t<=1&&Math.abs(h-height(t))<.04&&Math.hypot(x+dx*t-a,z+dz*t-b)<.04;
   },
   mount(p,dir){
     const ax=dir>0?x:u,az=dir>0?z:v,span=Math.hypot(p.x-ax,p.z-az)/5;
     p.ride={harbor:true,dir,span,join:span,ax,az,m:p.x-ax,n:p.z-az,time:dir>0?0:duration};
     p.onGround=false;p.prone=false;p.peek=null;p.vx=p.vy=p.vz=0;
   },
   advance(p,dt){
     const r=p.ride;
     p.vx=p.vy=p.vz=0;p.onGround=false;
     if(r.join>0){
       const step=Math.min(r.join,dt);dt-=step;r.join-=step;
       const f=r.join/r.span;
       p.x=r.ax+r.m*f;p.z=r.az+r.n*f;
       if(!dt)return;
     }
     r.time=Math.min(duration,Math.max(0,r.time+dt*r.dir));
     const t=r.time/duration;
     p.x=x+dx*t;p.z=z+dz*t;p.y=height(t);
     if(t===0||t===1){p.ride=null;p.onGround=true}
   }
 };
}

// Long loading sheds flank the core. The open portals are aligned on
// both ends so each lane is usable in both directions, even by heavy AI.
function createServiceRoad(S,east){
 const {slab,wall,beam,rail,prop,grade,crate}=S;
 const b=-7.34,deck=0x68777e,rim=0x2c434e,pearl=0xb6c5c8,trim=east?0x1a7951:0x167999;
 const [l,r,n,s]=east?[63.5,76,-31.3,-9.8]:[-69,-60,2.1,26.5];
 const cx=(l+r)*.5,cz=(n+s)*.5,opening=2.4,H=b+5.64;
 if(east){
   // Short downhill straight from the industrial bridge to H4.
   slab(56,76,-49.5,-42,-5.4,deck);
   grade(56,76,-42,-34,-5.4,b);
   slab(56,76,-34,-9,b,deck);
   slab(59.5,76,-9,-5.5,b,deck);
   slab(69,76,-5.5,22,b,deck);
   for(const x of [56,76])rail(x,-49.5,x,-42,-5.4,trim);
   rail(56,-34,56,-9,b,trim);rail(56,-9,59.5,-9,b);
   rail(59.5,-9,59.5,-5.5,b);rail(59.5,-5.5,69,-5.5,b);
   rail(69,-5.5,69,22,b,trim);
   rail(76,-34,76,n,b);rail(76,s,76,22,b);
 }else{
   // A second exit from the sunken Staff 01 crossing to the ring road.
   slab(-72,-66,-50,-44,-8,deck);
   grade(-66,-55,-50,-44,-10.6,-8);
   // The quay edge must not form a foothold outside the handrail.
   // Its old 37 mm lip held runners at quay height over the falling ramp.
   const edge=rail(-72,-50,-66,-50,-8,trim);
   Object.assign(wall(-72,-66,edge.z1,edge.z2,-10.6,-8,rim),{stand:true,noPull:true});
   slab(-72,-55,-35,-3.7,b,deck);
   rail(-55,-35,-55,-3.7,b,trim);
   slab(-72,-60,-.3,30,b,deck);
   for(const [a,c] of [[-.3,10.55],[21.45,29]]){
     slab(-60,-54.64,a,c,b,deck);
     rail(-54.64,a,-54.64,c,b,trim);
     for(const z of [a,c])if(z!==-.3)rail(-60,z,-54.64,z,b);
   }
   rail(-60,29,-60,30,b);rail(-55,-3.7,-54,-3.7,b);rail(-54.64,-.3,-54,-.3,b);
   rail(-60,30,-48,30,b,trim);
   slab(-60,-48,30,44,b,deck);
 }
 for(const z of [n+.12,s-.12]){
   wall(l,cx-opening,z-.12,z+.12,b,H,pearl);
   wall(cx+opening,r,z-.12,z+.12,b,H,pearl);
   beam(cx-opening,cx+opening,z-.12,z+.12,b+3.93,H,rim);
 }
 // Loading doors on the street side. The east wall backs onto the canal
 // or the H3 stair core. Only the solid clerestory runs uninterrupted.
 wall(r-.21,r,n,s,b,H,pearl);
 for(const [a,c] of [[n,cz-2.84],[cz+2.84,s]])wall(l,l+.23,a,c,b,H,pearl);
 beam(l,l+.23,cz-2.84,cz+2.84,b+3.83,H,rim);
 beam(l-.21,r+.21,n-.22,s+.22,H,H+.36,rim);
 for(const k of [-1,1]){
   crate(r-1.28,cz+k*6.94,2.13,3.57,b,2.3,trim);
   crate(l+1.38,cz+k*6.42,1.88,2.33,b,1.16,0xb0996d);
 }
 crate(r-1.7,cz,2.62,2.4,b,1.31,rim);
 if(east){
   crate(57.86,-24.15,2.27,4.03,b,2.51,0x266982);
   crate(70.23,5.21,1.89,3.8,b,1.68,rim);
   crate(74.48,14.04,2.24,3.63,b,1.31,0x237e72);
 }else{
   crate(-69.3,-29.33,2.44,4.2,b,2.45,0x386991);
   crate(-66.86,-29.22,1.99,2.01,b,1.15,rim);
   crate(-57.35,-14.8,2.37,3.83,b,1.55,0x227981);
   crate(-55.74,34.45,3.04,2.63,b,1.07,0x347b88);
   prop(-57.3,4.15,3.06,5.85,b,3.26,false).rounding=.25;
   crate(-57.29,26.7,2.6,2.76,b,1.16,rim);
 }
 const names=east?['核心区 · 东环路','东岸 · 转运仓']:['核心区 · 西环路','西岸 · 转运仓'];
 return {names,zone(x,z){return names[+(x>=l&&x<=r&&z>=n&&z<=s)]},
   points:[east?['东环路',72.4,.5,b]:['西环路',-61,-23,b],[east?'东转运仓':'西转运仓',cx,cz,b]],
   draw:(K,G,D)=>paintServiceRoad(K,D,east,l,r,n,s,b,H,trim)};
}

// The west checkpoint runs from the dormitory to the harbour. The H2
// entrance is lower than both ends of this road, so its spur slopes east.
function createWestShore(S){
 const {slab,wall,beam,prop,crate,rail,grade}=S;
 const y=-8,b=-7.34,grey=0x657680,ink=0x364754,teal=0x087d8e,pale=0xb9c6c7;
 slab(-149,-125,-106,-44,y,grey);
 slab(-125,-103,-62,-44,y,grey);
 slab(-103,-90,-46,-44,y,grey);
 slab(-90,-72,-62,-44,y,grey);
 // A level T-junction at Staff 01. Keep the grade on the west bank so
 // that a player running down the north bridge needn't cross its railing.
 // The south side meets a retaining wall with its own level handrail.
 // Only the exposed north edge needs a sloping guard.
 grade(-72,-66,-56,-50,y,-10.6,'x',0x677987,[-1]);
 slab(-66,-53,-56,-50,-10.6,grey);
 slab(-66,-61,-60,-56,-10.6,grey);
 for(const x of [-66,-61])rail(x,-60,x,-56,-10.6,teal);
 rail(-55,-50,-53,-50,-10.6,teal);rail(-61,-56,-53,-56,-10.6,teal);
 // The long grade joins both the old parking court and the western apron.
 slab(-149,-55,-44,-43,y,grey);
 rail(-149,-44,-149,-43,y,teal);rail(-55,-44,-55,-43,y,teal);
 grade(-149,-55,-43,-35,y,b);
 slab(-149,-72,-35,-13,b,grey);
 slab(-104,-72,-13,11,b,grey);
 slab(-82,-72,11,30,b,grey);
 slab(-72,-54,-3.7,-.3,b,grey);
 const quay=[[-149,-13],[-104,-13],[-104,-8],[-121,0],[-138,5],[-149,5]];
 S.plaza(quay,b,grey);
 for(let i=2;i<quay.length;i++)rail(...quay[i],...quay[(i+1)%quay.length],b,teal);
 S.plaza([[-82,30],[-60,30],[-60,44],[-69,44]],b,grey);
 rail(-82,30,-69,44,b,teal);
 for(const [x,n,s] of [[-149,-106,-44],[-125,-106,-105],[-125,-98,-82],[-125,-76,-62],[-149,-35,-13],[-104,-8,11],[-82,11,30],
     [-72,-62,-56]])rail(x,n,x,s,n<=-44?y:b,teal);
 for(const [z,l,r] of [[-106,-149,-125],[-62,-125,-115],[-62,-107,-103],[-62,-90,-89.3],[-62,-84.3,-72],[11,-104,-82]])
   rail(l,z,r,z,z<=-44?y:b,teal);
 // A vehicle inspection shed with an open, double-width south exit.
 for(const x of [-147.45,-137.21,-127.25])for(const z of [-31.2,-24.4,-18.1])
   prop(x,z,.42,.42,b,4.63,ink);
 beam(-148.14,-126.61,-31.93,-17.4,b+4.63,b+4.97,ink);
 wall(-147.64,-147.31,-31.2,-18.1,b,b+4.63,pale);
 wall(-136.95,-131.65,-31.2,-27.11,b,b+3.77,0x415561);
 wall(-136.95,-131.65,-27.11,-26.94,b,b+1.02,pale);
 wall(-136.95,-131.65,-27.11,-26.94,b+1.02,b+3.09,0x284457);
 beam(-137.26,-131.34,-31.51,-26.69,b+3.09,b+3.77,ink);
 for(const x of [-121.84,-142.52])crate(x,-12.8,2.54,3.47,b,1.66,teal);
 crate(-124.81,-31.4,2.33,3.48,b,1.27,ink);
 crate(-146.59,.82,2.17,3.7,b,2.44,teal);
 // The two raised residential wings straddle a pedestrian passage. Their
 // upper-level bridge shares the west door datum with the dorm courtyard.
 const up=-4.4,roof=-1.1,clay=0xbc6b47;
 slab(-141,-129,-90,-66,up,0xbfc3bd,2);
 slab(-129,-125,-80.65,-77.35,up,grey,2);
 slab(-134,-130,-66,-64,up,grey,2);
 slab(-136,-126,-64,-53,up,pale,2);
 for(const z of [-80.65,-77.35])rail(-129,z,-125,z,up,teal);
 for(const x of [-134,-130])rail(x,-66,x,-64,up,teal);
 S.steps(-138,-135,-98,-90,y,up,20);
 S.steps(-126,-118,-58.8,-55.8,up,y,20,'x');
 const wing=(l,r,n,s)=>{
   for(const x of [l+.26,r-.26])for(const z of [n+.26,s-.26])
     prop(x,z,.48,.48,y,up-y-.2,ink);
   const cap=beam(l-.19,r+.19,n-.19,s+.19,roof,roof+.24,pale);
   cap.part='dormWest';
 };
 wing(-141,-129,-90,-66);wing(-136,-126,-64,-53);
 // Open undercroft, enclosed service core, lobby and the upper gallery.
 for(const z of [-81.82,-76.18])for(const x of [-140.74,-129.26])prop(x,z,.48,.48,y,3.4,ink);
 wall(-140.86,-136.94,-89.81,-83.43,y,up-.2,0xc1c8c8);
 wall(-140.82,-137.02,-73.81,-66.13,y,up-.2,0xc1c8c8);
 wall(-135.89,-131.84,-63.82,-58.51,y,up-.2,clay);
 wall(-141,-140.8,-90,-66,up,roof,pale);
 wall(-136,-135.8,-64,-53,up,roof,pale);
 wall(-136,-126,-53.2,-53,up,roof,pale);
 for(const [x,n,s] of [[-129,-90,-80.65],[-129,-77.35,-66],[-126,-64,-58.8],[-126,-55.8,-53]]){
   wall(x-.2,x,n,s,up,up+1.02,pale);
   beam(x-.21,x,n,s,up+2.72,roof,ink);
 }
 for(const [l,r,z] of [[-141,-138,-89.9],[-135,-129,-89.9],[-141,-134,-66.1],
     [-130,-129,-66.1],[-136,-134,-63.9],[-130,-126,-63.9]])
   wall(l,r,z-.1,z+.1,up,roof,pale);
 for(const z of [-81.85,-76.15]){
   wall(-141,-135,z-.09,z+.09,up,roof,clay);
   wall(-132.35,-129,z-.09,z+.09,up,roof,pale);
   beam(-135,-132.35,z-.09,z+.09,up+2.54,roof,ink);
 }
 for(const [x,z,w,d] of [[-139.68,-86.27,1.56,3.46],[-139.62,-71.71,1.56,3.46],[-134.62,-57.3,1.56,3.46]]){
   prop(x,z,w,d,up,.58,0x849eac);
   wall(x-w*.5,x+w*.5,z-d*.5,z-d*.5+.15,up+.58,up+1.01,ink);
 }
 prop(-138.9,-79,1.21,3.87,up,1.08,teal);
 prop(-127.73,-62.15,1.25,2.88,y,1.03,ink);
 // Park the vehicles along the northern service street, clear of the
 // stair foot and the through path to Staff 01.
 const cars=[[-132,-94.56,0xda812e],[-132,-98.23,0x427793],[-141.42,-102.88,0xc2c9c3],
   [-132.52,-86.52,0x197875],[-131.93,-69.52,0x587ba0],[-129,-55.07,0xa9b1a0],[-111,-17.3,0x487687,b],
   [-86.04,-47.1,0xd7dcdf],[-77.32,-16.6,0x39414d,b],[-114.6,-28.53,0xc4b698,b],
   [-141.86,-29.28,0xbcc9c8,b],[-132.16,-21.35,0x098099,b],[-136.31,-12.78,0x57738b,b],
   [-108.07,-10.07,0x2a515d,b],[-137.1,1.66,0x2a3b47,b]];
 for(const [x,z,,g=y] of cars){
   prop(x,z,4.78,2.08,g,1.06,false).rounding=.24;
   prop(x-.19,z,3.35,1.99,g+1.06,1.04,false).rounding=.17;
 }
 const units=[[-146.84,-98,4.32,12],[-146.12,-74,5.75,18],[-144,-51,9.3,8.8],[-111.7,-48.4,8,4.2],
   [-115.8,-23.4,8,5],[-87,-31,9,8],[-80,-23,8,6]];
 for(const [x,z,w,d] of units){
   const g=z<-40?y:b;
   wall(x-w/2,x+w/2,z-d/2,z+d/2,g,g+3.61,0x8f9c9e);
   beam(x-w/2-.14,x+w/2+.14,z-d/2-.14,z+d/2+.14,g+3.61,g+3.97,ink);
 }
 for(const x of [-106.1,-94.9])prop(x,-22,.93,1.18,b,6.06,ink);
 beam(-106.64,-94.36,-22.84,-21.16,b+4.8,b+6.28,teal);
 // Seal the immediate gaps against the flanking buildings. Leave
 // the separate loading yard and the west ring road open for detours.
 for(const [l,r,n,s] of [[-94.9,-84,-22.14,-21.86],[-111.8,-106.1,-22.14,-21.86]]){
   wall(l,r,n,s,b,b+4.1,ink);
   beam(l-.04,r+.04,n-.04,s+.04,b+3.68,b+3.87,teal);
 }
 // Walk-through guard post. The window is solid, the doors are open.
 wall(-85,-84.76,-55.6,-50.38,y,y+3.12,pale);
 wall(-80.68,-80.44,-55.6,-53.81,y,y+3.12,pale);
 wall(-80.68,-80.44,-53.81,-50.38,y,y+1.03,pale);
 wall(-80.68,-80.44,-53.81,-50.38,y+1.03,y+2.51,0x305a6d);
 beam(-80.68,-80.44,-53.81,-50.38,y+2.51,y+3.12,ink);
 for(const z of [-55.6,-50.38]){
   wall(-85,-83.65,z-.1,z+.1,y,y+3.12,pale);
   wall(-81.55,-80.44,z-.1,z+.1,y,y+3.12,pale);
 }
 beam(-85.32,-79.98,-56.03,-49.95,y+3.12,y+3.49,ink);
 prop(-84.27,-52.75,.8,2.8,y,.82,0x657e83);
 for(const [x,z,w,d,h] of [[-127,-94,2,2,1.26],[-143.2,-87,2.26,2.27,1.1],[-143.6,-60.23,2.37,2.35,1.74],
     [-74.37,-59.91,2.69,2,1.28],[-82.4,-58.83,2.77,2.48,1.07],[-74.13,-47,2.17,2.16,1.86],[-108.05,-27.77,2.27,3.15,1.09],
     [-74.23,-9.2,2.42,2.36,1.64],[-86.2,-10.53,2.7,2.16,1.3],[-100.83,8.08,3.72,2.88,1.11],
     [-129,-49.5,2.26,2.77,1.7],[-119,-48,2.5,2.14,1.33],[-119,-50.21,2.5,2.14,2.66],[-98.07,-31,2.4,2.3,1.2],
     [-79.94,7.95,2.17,2.8,1.39],[-74.63,18.4,2.49,3.8,1.19],[-79.57,25.82,2.32,2,1.17]])crate(x,z,w,d,z<=-44?y:b,h,z< -40?0x58798e:0x2d7f89);
 for(const z of [-17.8,16.7])prop(-81.36,z,.23,.23,b,6,ink);
 const names=['西区 · 停车场','西大门','一号员工通道','西区 · 停机坪','离心 · 西栈桥','码头 · 北路','宿舍 · 西门','宿舍 · 西翼','西区 · 检查场'];
 return {names,level:(x,z,h)=>h> -6.2?2:1,
   zone(x,z,h){return names[x< -120&&z>=-35?8:h> -6.2||x<=-126&&x>=-141&&z>=-90&&z<=-53?7:x< -125&&z< -62?x> -129&&z> -82&&z< -76?6:0:
     x> -72&&z< -35?2:x> -72&&z<11?4:z< -44?0:z>=-13&&x< -82?3:z>11?5:1]},
   points:[['西区检查场',-141,-20,b],['宿舍西门',-127,-79,y],['宿舍西翼',-134,-79,up],['西翼南楼',-131.5,-57.3,up],['西区停车场',-130,-101.5,y],['一号员工通道',-63.5,-53,-10.6],['西大门',-100.5,-24.5,b],
     ['停机坪',-93,-1,b],['离心西栈桥',-63,-2,b],['码头北路',-77,24,b]],
   draw(K,G,D){paintWestShore(K,G,D,cars,units)}};
}

// The garden and the waterfront face the two openings in the core.
function createWaterfront(S,T){
 const {slab,plaza,rail,prop,crate,grade}=S;
 const b=-7.34,stone=0xa2a79f,trim=0x3a5460,mint=0x46ab9a;
 // Both ends meet the same western edge of the diagonal viaduct.
 const end=T.ox+T.oz-16*Math.SQRT2,landing=end-41;
 slab(-25,24,31,landing,b,stone);
 slab(24,27,31,33,-5,stone);
 rail(24,31,24,33,-5,mint);
 grade(24,28,33,landing,-5,b);
 slab(28,33,33,landing,b,stone);
 // The road climbs onto the long promenade. Both planted wings and the
 // broad central steps meet its level lip. Cut away the old flat ground
 // underneath so walking, flying shots and the nav grid see one surface.
 const garden={l:-13.65,r:25.02,n:42.8,ridge:44.68,front:47.14,s:50.8,high:b+.8,
   landings:[],beds:[],tiers:[],trunks:[],rims:[]};
 const {l,r,n,ridge,front,s,high}=garden;
 const [cx,cz]=T.point(-16,53),cut=T.point(-9,53),toe=T.point(-9,60),west=[-6,84];
 plaza([[-25,landing],[41,landing],[end-n,n],[-25,n]],b,stone);
 slab(-25,l,n,s,b,stone);
 plaza([[r,n],[end-n,n],[end-s,s],[r,s]],b,stone);
 plaza([[-25,s],[end-s,s],[cx,cz],west,[-25,65]],b,0xafa99d);
 // The bevel is concave at the bridge foot. Keep it as two convex quays.
 plaza([[cx,cz],cut,toe,west],b,0xafa99d);
 const turf=(left,right,top,bottom,a,c)=>{
   const f=grade(left,right,top,bottom,a,c,'z',false,false);
   garden.landings.push(f);
 };
 turf(l,r,n,ridge,b,high);
 slab(l,r,ridge,front,high,0x757e81);
 // The two grassy banks taper at slightly different angles.
 slab(l,-7.55,front,front+.24,high,0x757e81);
 turf(l,-7.55,front+.24,s,high,b);
 S.steps(-7.55,8.14,front,s,high,b,5,'z',false,0xc9c5b8);
 turf(8.14,r,front,s,high,b);
 for(const [edge,dir] of [[l,-1],[r,1]]){
   const start=dir===1?n+1.18:n-.29;
   // Keep x=26 clear all the way down from the H4 ramp. A single
   // narrow ledge here gives access to the crest from the side road.
   const shelves=dir===1?[[.5,start,s+.12,b]]:
     [[1.35,start,s+.16,b],[.58,Math.max(start+.96,n+1.01),s-1.67,b+.4]];
   for(const [w,z1,z2,base] of shelves){
     const bed=prop(edge+dir*w/2,(z1+z2)/2,w,z2-z1,base,.4,false);
     garden.tiers.push(bed);
   }
 }
 grade(-48,-44,29,41,-6.14,b);
 slab(-48,-25,41,44,b,0x626e74);
 // The loading court shares its entire east edge with the garden.
 // The lip of the old dock is now an open lane, not a seaward railing.
 slab(-44,-24,29,31,b,0x6f787c);
 slab(-44,-25,31,41,b,0x6f787c);
 S.wall(-44,-24,29.086,29.426,b-.2,-3.46,0x687782);
 S.beam(-41.66,-25.94,29.27,32.67,-3.214,-2.888,trim);
 for(let j=0;j<12;j++)prop(-43.164,29.5+j,1.652,1,b,Math.max(.23,1.296-.1*j),false);
 for(const z of [32.85,39.32])prop(-42.97,z,.256,.25,b,4.31,false);
 for(const [x,z,w,d,h] of [[-39.43,31.46,2.61,2.41,1.77],[-38.6,34.18,1.42,1.82,.97],
    [-28.38,31.24,2.37,2.48,1.28],[-30.55,31.68,1.89,1.78,.91],[-31,39.15,2.28,1.74,1.63]])
   crate(x,z,w,d,b,h,0x637b87);
 rail(-48,41,-48,44,b,mint);
 rail(-40,44,-25,44,b,mint);
 rail(-25,44,-25,51,b,mint);rail(-25,59,-25,65,b,mint);
 rail(-25,65,...west,b,mint);rail(...west,...toe,b,mint);
 // Share the actual curved perimeter between the shallow pool, its inner
 // spillway and the collision survey. Each ledge is a normal walking step.
 function island(points,base,height){
   const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
   const l=Math.min(...xs),r=Math.max(...xs),n=Math.min(...zs),s=Math.max(...zs);
   const q=prop((l+r)/2,(n+s)/2,r-l,s-n,base,height,false);
   // Keep the exact extrema for vertical shots on a straight edge.
   // Centre ± half-width may round inward by one floating-point unit.
   q.x1=l;q.x2=r;q.z1=n;q.z2=s;
   q.outline=points;q.edges=quayEdges(points);
   return q;
 }
 for(const scale of [1,.54]){
   const corners=[[-14.26,52.62],[21.12,52.62],[5.85,60.76]].map(([x,z])=>
     [4.5+(x-4.5)*scale,55.5+(z-55.5)*scale]);
   const ring=[];
   for(let i=0;i<3;i++){
     const [x,z]=corners[i],[u,v]=corners[(i+2)%3],[a,c]=corners[(i+1)%3];
     for(let j=0;j<=6;j++){
       const t=j/6,h=.2*(1-t)**2,k=.2*t*t;
       ring.push([x+h*(u-x)+k*(a-x),z+h*(v-z)+k*(c-z)]);
     }
   }
   garden.rims.push(island(ring,scale===1?b:b+.43,scale===1?.43:.39));
 }
 // Low angular turf beds framing the diagonal road to the pier. Leave
 // wide crosscuts at both tunnel mouths and at the return to the steps.
 for(const corners of [
   [[-21.8,48.17],[-16.29,43.04],[-16.29,50.86],[-21.8,50.86]],
   [[-10.6,63.96],[.69,63.96],[.69,65.06],[-7.72,71.25],[-10.6,68.84]],
   [[-5.4,72.23],[1.86,66.97],[1.86,71.86],[-3.59,76.4],[-5.4,75.3]],
   [[-7.46,75.53],[-1.16,80.39],[-1.16,83.33],[-7.46,80.76]]
 ])garden.beds.push(island(corners,b,.31));
 const lawns=[[-13,33.62,3.14,1.36],[-20.86,60.02,5.42,1.52],[-19.37,64.39,4.73,1.42],
    [21.72,54.37,3.91,1.29],[15.92,60.48,3.88,1.25],[4.54,71.73,2.73,1.34],[-.58,77.91,2.94,1.29]];
 for(const [x,z,w,d] of lawns)prop(x,z,w,d,b,.51,0x8e968e);
 // Place the branching lights in the planted verges. Keep the stairs,
 // H4 approach and lanes through both bridge openings unobstructed.
 garden.lamps=[[-13.94,46.4,.8],[25.27,46.4,.4],[17.31,60.48,.51],[-18.59,60.02,.51],[.4,77.91,.51]];
 for(const [x,z,top] of garden.lamps)prop(x,z,.135,.135,b+top,5.42,false);
 garden.signs=[[-24.57,46.92,'←  码头','PIER   /   03',Math.PI/2],
   [21.67,54.37,'←  上桥','EAST LIFT BRIDGE',Math.PI],[-25.7,40.14,'离心   →','H3   /   WEST',Math.PI/2]];
 for(const [x,z,,,yaw] of garden.signs){
   const w=yaw===Math.PI?1.73:.05,d=yaw===Math.PI?.05:1.73;
   prop(x,z,.139,.139,b,2.54,false);
   S.beam(x-w,x+w,z-d,z+d,b+2.298,b+3.142,false);
 }
 for(const [x,z,top,h] of [[-17.82,48.43,.31,6.83],[-9.3,66.05,.31,6.36],[-2.28,72.76,.31,7.41],
    [-4.87,79.66,.31,6.85],[-20.85,60.02,.51,6.77],[12.96,61.32,0,7.42],[5.55,70,0,7.43],
    [24.53,52.53,0,7.1],[29.58,43.28,0,6.88],[-16.19,39.94,0,6.58]]){
   const trunk=prop(x,z,.39,.39,b+top,h*.73,false);trunk.rounding=.195;
   garden.trunks.push([x,z,top,h]);
 }
 // The H4 truck stops just short of the ramp. The central lane between
 // the fountain and the loading yard is no longer walled by trailers.
 const vans=[[-15.6,37.81,8.6,2.78],[19.42,32.56,8.86,2.55],[-13.82,68.91,2.79,9.86]];
 for(const [x,z,w,d] of vans)prop(x,z,w,d,b,3.26,false).rounding=.22;
 const cars=[[-16.6,55.2],[17.22,36.1],[9,63.28]];
 for(const [x,z] of cars){
   // Both ends fit a planted foot. The doors meet the roof sides, so the
   // body doesn't need to move through the lower sill to grab the roof.
   prop(x,z,4.42,1.94,b,1.075,false).rounding=.21;
   prop(x-.155,z,2.42,1.94,b+1.075,.53,false).rounding=.13;
 }
 for(const [x,z,w,d,h] of [[-12,57.32,2.1,2.24,1.14],[-7.1,61.21,3.3,2.78,1.42],[10.9,39.9,2.1,2.7,1.31],
    [10.4,32.63,2.7,2.2,1.28],[3.8,67.7,1.86,1.92,1.74],[18.94,58.14,2.16,2.7,1.44],[42.95,35.21,1.58,1.6,1.32]])
   crate(x,z,w,d,b,h,0x607280);
 const names=['中心花园','码头 · 东桥','离心 · 南坡','黑室 · 花园路','离心 · 装卸坪'];
 return {names,zone(x,z){return names[x<=-24&&z<=41?(x< -44?2:4):x< -25?1:x>25?3:0]},
   points:[['中心花园',1,42,b],['离心南坡',-46,35,-6.74],['离心装卸坪',-35,36.6,b],['码头东桥',-28,42,b],['花园东路',28,45.1,b],
     ['花园台阶',1,46.16,high],['喷泉东路',21,51.95,b],['花园南岸',.13,82.11,b]],
   garden,draw:(K,G,D)=>paintWaterfront(K,G,D,lawns,vans,cars,garden)};
}

function createEastShore(S,T){
 const {slab,grade,rail,plaza,beam,steps,crate}=S;
 const b=-7.34,y=-8,deck=0x707f86,trim=0x42525c,U=-4.4;
 const [a,k]=T.point(-16,-15.5),[l0,n0]=T.point(-11.5,-20),[c,h]=T.point(-6,-20);
 const landing=a+k-41;
 grade(61,68,22,27,-5,b,'x');
 // Centre the entrance on the H4 loading lane. Its new forecourt
 // steps down into the garden before reaching the railway embankment.
 slab(27,46,29,33,-5,deck);
 for(const [l,r] of [[28,33],[41,46]]){
   Object.assign(S.wall(l,r,32.91,33.09,b-.21,-5,trim),{stand:true,noPull:true});
   rail(l,33,r,33,-5,trim);
 }
 Object.assign(S.wall(45.91,46.09,29,33,b-.21,-5,trim),{stand:true,noPull:true});
 rail(46,29,46,33,-5,trim);
 grade(33,41,33,landing,-5,b);
 plaza([[41,33],[46,33],[46,landing-5],[41,landing]],b,deck);
 plaza([[46,landing-5],[46,k],[a,k]],b,deck);
 plaza([[l0,n0],[65,29.2],[c,h]],b,deck);
 plaza([[65,29.2],[68,27],[75,27],[c,h]],b,deck);
 slab(68,79,22,27,b,deck);
 plaza([[75,27],[79,27],[c,h]],b,deck);
 rail(46,k,a,k,b);rail(l0,n0,65,29.2,b);rail(65,29.2,68,27,b);rail(68,22,69,22,b);rail(76,22,79,22,b);rail(79,22,79,27,b);rail(79,27,c,h,b);
 beam(32.57,41.43,32.83,33.18,-.61,.69,trim);
 for(const x of [32.73,41.27])beam(x-.12,x+.12,32.88,33.13,-5.38,-.61,trim);
 beam(60.83,61.17,21.87,27.13,-.56,.66,trim);
 beam(60.9,61.1,21.9,27.1,.66,4,false);
 for(const z of [21.83,27.17])beam(60.8,61.2,z-.156,z+.156,-5.38,-.56,trim);
 crate(47.91,30.46,1.52,1.28,b,1.32,0x48728b);
 // The canal freight track meets the two traffic lanes at the booth.
 // Partition the deck at the actual material seam, not down the roadway.
 const [l,n]=T.point(-4.9,-61),edge=T.point(4.9,-61),[r,s]=T.point(10.85,-61);
 plaza([[l,n],[97,3.25],[101.2,5.4],edge],U,0x455564,2);
 plaza([edge,[101.2,5.4],[107,10],[107,19.75],[r,s]],U,0x606a70,2);
 plaza([[r,s],[107,19.75],[107,22]],U,0x606a70,2);
 rail(101.2,5.4,107,10,U,0x9caab0);
 rail(r,s,107,22,U,0x9caab0);
 slab(107,116.8,32,41.5,U,deck,2);
 slab(113,125,32,44,y,deck);
 rail(107,32,107,41.5,U);rail(107,41.5,116.8,41.5,U);
 rail(116.8,32,116.8,34,U);rail(116.8,38,116.8,41.5,U);
 rail(113,32,113,44,y);rail(113,44,125,44,y);rail(125,32,125,44,y);
 steps(116.8,123,34,38,U,y,20,'x');
 crate(110.02,39.23,2.24,1.98,U,1.49,0x778691);
 crate(117.36,41.58,2.32,1.43,y,1.32,trim);
 const names=['罐装区 · 南岸','黑室 · 东桥','黑室 · 花园坡','东区吊桥 · 北岸'];
 return {names,zone(x,z,y){return names[x<59?2:x<90?1:y>-6.2?3:0]},
   level(x,z,y){return x>90&&y>-6.2?2:1},
   points:[['罐装区南岸',118,34,y],['黑室东桥',64.5,24.5,-6.17],['黑室花园坡',37,(landing+33)/2,-6.17],['吊桥北岸',101.5,10.7,U]],
   draw:(K,G,D)=>paintEastShore(K,G,D,T)};
}

// Across the diagonal quay x runs across the track, z towards the pad.
// The approach, viaduct, slumped span and launch cradle share one gauge.
const brokenTrackHalfWidth=3.24;
 // Measured along the 225° track from its origin. Share the four joints
 // between the ramp, the torn perimeter, the stranded pod and the HUD.
const railBreak={start:64,down:73,center:75,up:77,end:90,sag:3.6};
const liftSpan={A:-46.95,B:-38.15,Y:-4.4,left:-4.9,right:10.85};
function createRailway(S){
 const {slab,plaza,wall,crate,prop,beam,rail,steps,grade}=S;
 const F=-7.34,U=-3.74,Y=-4.4,metal=0x455564,ash=0x6c7e86,steel=0x9caab0,orange=0xefaa32;
 const cap=(a,b,n,s,y,c=metal)=>slab(a,b,n,s,y,c,2);
 const span=brokenTrackHalfWidth,low=U-railBreak.sag,booth=-50.45;
 const {start,down,center,up,end}=railBreak;
 // The north checkpoint stands BETWEEN the guideway and the road. At
 // the fork only the guideway climbs. The road drops to the test yard.
 const fork=-27.6,foot=-14;
 const profile=[[-61,fork,Y,Y,4.9],[fork,foot,Y,U,6],[foot,start,U,U,6],
   [start,down,U,low,span],[down,up,low,low,span],[up,end,low,U,span]];
 const {A,B,left,right}=liftSpan;
 const leaves=[A,B].map((v,i)=>{
   const n=i?(A+B)/2:A,s=i?B:(A+B)/2;
   const {surface,deck}=S.liftDeck(left,right,n,s,Y);
   const edge=rail(10.79,n,10.79,s,Y,false);
   const guard=rail(-4.84,n,-4.84,s,Y,false);
   return {surface,deck,edge,guard};
 });
 for(const [n,s,a,b,w] of [[-61,A,Y,Y,4.9],[B,fork,Y,Y,4.9],...profile.slice(1)]){
   if(a===b)cap(-w,w,n,s,a);
   else grade(-w,w,n,s,a,b,'z',0x566877,w!==span).story=2;
 }
 cap(4.9,10.85,-61,A,Y,0x606a70);
 cap(4.9,10.85,B,fork,Y,0x606a70);
 cap(-6,-4.9,fork-2.5,fork,Y);
 const road=grade(6,10.85,fork,foot,Y,F,'z',0x606a70);
 road.closed=true;road.closedTo=Y;road.story=2;
 // A small lookout outside the parapet over the circular tank gallery.
 cap(10.85,13.33,-52.5,-49.6,Y,0x858b86);
 rail(10.79,-61,10.79,-52.5,Y,steel);
 rail(10.79,-49.6,10.79,A,Y,steel);
 rail(10.79,B,10.79,fork,Y,steel);
 rail(10.85,-52.5,13.33,-52.5,Y);rail(10.85,-49.6,13.33,-49.6,Y);
 rail(13.33,-52.5,13.33,-49.6,Y);
 rail(-4.84,-61,-4.84,A,Y,steel);
 rail(-4.84,B,-4.84,fork-2.5,Y,steel);
 rail(-5.94,fork-2.5,-4.84,fork-2.5,Y,steel);
 rail(-5.94,fork-2.5,-5.94,fork,Y,steel);
 const fractures=[];
 // Retain one continuous running surface between the snapped outer plates.
 // Each piece has a ragged outside edge and a flush join at the track.
 for(const dir of [-1,1]){
   for(const [a,b,h,t,profile] of [
     [start,down,U,low,dir<0?[6,5.12,4.57,3.76,5.14]:[5.95,5.68,3.89,4.87,4.45]],
     [down,up,low,low,dir<0?[5.68,5.85,5.1]:[4.63,3.44,3.86]],
     [up,end,low,U,dir<0?[4.03,3.72,5.27,5.49,6]:[4.94,5.84,5.33,4.22,5.92]]
   ]){
     const count=profile.length-1;
     for(let j=0;j<count;j++){
       const n=a+(b-a)*j/count,s=a+(b-a)*(j+1)/count,y=h+(t-h)*j/count,rise=(t-h)/count;
       const x=dir*span,u=dir*profile[j],v=dir*profile[j+1];
       const left=j===0?0:.17+(j%2)*.43,right=j===count-1?0:.23+(j%3)*.19;
       const corners=[[x,n],[u,n+left],[v,s-right],[x,s]];
       const color=[0x89949d,0xa7b0b2,0x75818c,0xadada3][(j+(a>down?2:0)+(dir>0?1:0))%4];
       plaza(corners,y,color,2,rise);
       fractures.push({dir,n,s,x,u,v,y,rise,left,right});
     }
   }
 }
 // A spent white transfer pod is stranded on the lowest broken plate.
 const pod=prop(-4.12,center-.05,1.58,2.55,low,1.44,false);
 orientBox(pod,.27);
 // The pod straddles a crack. Keep its roof in the coast footprint even
 // after network rounding, without filling either exposed end of the gap.
 const {c,s,u,v}=pod.orient;
 plaza([[-u,-v],[u,-v],[u,v],[-u,v]].map(([a,b])=>
   [pod.x+a*c+b*s,pod.z-a*s+b*c]),low,false,2);
 // A glazed checkpoint and the single broad yellow cantilever seen
 // from the north ramp. Leave the road and both shoulders independent.
 wall(2.65,4.86,booth-1.79,booth+1.79,Y,Y+2.85,0x273957);
 beam(1.66,5.96,booth-2.83,booth+2.83,Y+3.22,Y+3.51,steel);
 prop(3.42,booth+2.17,1.02,.64,Y,1.23,orange);
 const vehicles=[
   [6.33,Y,-54.39,1.94,4.42,true],
   [-10.86,F,10.49,8.52,2.79,false],
   [-11.85,F,26.5,1.94,4.42,true]
 ];
 for(const [x,h,t,w,d,car] of vehicles){
   if(!car){prop(x,t,w,d,h,3.26,false).rounding=.22;continue}
   prop(x,t,w,d,h,1.075,false).rounding=.21;
   prop(x,t+.155,1.94,2.42,h+1.075,.53,false).rounding=.13;
 }
 const stacks=[
   [10,-53.76,1.26,1.99,Y,1.26,2],[-3.82,-54.4,1.51,2.03,Y,1.1,1],
   [-4.84,-8.9,1.68,2.03,U,1.2,2],[-4.99,-4,1.26,2.59,U,1.08,1],
   [-4.8,3.1,1.67,2.34,U,1.11,1],[-4.97,19.87,1.42,2.05,U,1.13,2],
   [-4.97,26.46,1.35,2.08,U,1.06,2],[5.18,41.53,1.37,2.11,U,1.09,1],
   [-4.82,36.4,1.61,2.27,U,1.16,1],[-4.92,53.85,1.42,1.89,U,1.13,1],
   [4.87,56.25,1.63,1.48,U,1.16,1],
   [-3.91,6.93,2.43,1.78,F,1.18,2],[3.63,6.92,1.88,1.79,F,1.16,1],
   [-2.2,56.06,2.41,1.94,F,1.11,2],[2.28,56.17,2.44,1.88,F,1.11,1]
 ];
 for(const [x,t,w,d,b,h,count] of stacks)for(let j=0;j<count;j++)
   crate(x,t,w,d,b+j*h,h,j?0xa6a398:0x485762);
 const saddles=[4.68,26.43,43.67,60.55];
 for(const t of saddles)for(const i of [-1,1])prop(i*2.04,t,.85,1.41,U,1.91,false);
 for(const [a,b] of [[6.65,15.75],[16.84,21.81],[45.73,52.42],[53.7,58.54]]){
   for(const i of [-1,1])prop(i*1.79,(a+b)/2,.52,b-a,U,.83,0xafb4b4);
 }
 const screens=[[-6.93,22.05],[24.6,61.7]];
 for(const [n,s] of screens)wall(-5.99,-5.76,n,s,U,U+2.42,0x46525a);
 rail(-5.94,foot,-5.94,screens[0][0],U,steel);
 rail(5.94,foot,5.94,-12,U,steel);
 rail(5.94,-8,5.94,18.3,U,steel);
 rail(5.94,37.35,5.94,start,U,steel);
 rail(-5.94,61.7,-5.94,start,U,steel);
 // Lower pavement. Two full-width road underpasses continue to the
 // west garden and the test-stand gates. Do not fence the southern fill.
 slab(-16,14,-15.5,53,F,ash);
 plaza([[-16,-15.5],[-11.5,-20],[14,-20],[14,-15.5]],F,ash);
 slab(-9,14,53,60,F,ash);
 slab(14,72.1,-7,-1.7,F,ash);
 slab(14,16.1,-1.7,60,F,ash);
 plaza([[14,-20],[25,-20],[50,-7],[14,-7]],F,ash);
 rail(-6,-20,6,-20,F);rail(10.85,-20,25,-20,F);
 rail(25,-20,50,-7,F);rail(50,-7,72.1,-7,F);rail(72.1,-7,72.1,-1.7,F);
 rail(-9,60,16.1,60,F);rail(16.1,51.3,16.1,60,F);
 for(const [x,n] of [[-4.92,-16.84],[-4.92,-4.12],[4.92,-4.12],[-4.92,58.64],[4.92,58.64]])
   prop(x,n,1.02,1.14,F,U-F-.39,steel);
 steps(6,13,-12,-8,U,F,20,'x');
 for(const [x,z,w,d,h] of [[-9.1,1.73,3.48,1.86,1.36],[-12.1,36.1,2.1,2.65,1.25],
      [-12.18,41.4,2.24,2.23,1.46],[18,-6.8,3.06,2.43,1.62],[24,-6,2.27,2.54,2.23],
      [34,-5.31,3.06,2.9,1.3],[57,-5.56,2.67,2.23,1.73]])crate(x,z,w,d,F,h,0x465865);
 const beds=[[-2.56,16.19,3.63,1.11],[4.63,16.19,2.15,1.11],
   [-3.38,46.86,3.79,1.15],[4.44,46.86,2.28,1.15],[4.34,56.91,2.22,1.24],
   [-6.69,20.36,1.33,2.72],[-6.77,34.2,1.31,4.64]];
 for(const [x,t,w,d] of beds)prop(x,t,w,d,F,.51,0x617177);
 // The landing above the car is reached by two parallel flights, not
 // one transverse stair. The outer run starts just under the platform.
 const mid=(F+U)/2;
 cap(-10.2,-6,22.05,24.6,U,steel);
 cap(-10.2,-6,28.2,30.5,mid,steel);
 // There is less than a standing height below the half-landing and
 // upper run. Close the plinth while leaving the approach arch open.
 wall(-10.2,-6,28.2,30.5,F,mid-.2,0x414f59);
 wall(-8.1,-6,24.6,28.2,F,mid,0x414f59);
 steps(-10.2,-8.1,24.6,28.2,F,mid,10);
 steps(-8.1,-6,24.6,28.2,U,mid,10);
 for(const [a,b,h] of [[22.05,24.6,U],[28.2,30.5,mid]]){
   rail(-10.2,a,-10.2,b,h);
   const z=a===22.05?a:b;rail(-10.2,z,-6,z,h);
 }
 rail(-10.2,24.6,-8.1,24.6,U);rail(-6,28.2,-6,30.5,mid);
 for(const z of [22.16,30.39])for(const x of [-10.09,-6.13])
   prop(x,z,.169,.169,F,(z<26?U:mid)-F-.18,metal);
 // A solid abutment surrounds the narrow dogleg, so both entrances
 // really break line of sight. Yellow waist stripes follow these faces.
 const sides=[];
 const bank=(l,r,n,s,h=U-.2)=>{
   wall(l,r,n,s,F,h,0x485860);
   sides.push([l,r,n,s]);
 };
 bank(-5.94,5.94,4.26,5.16);
 bank(-5.94,-1.24,18.3,30.08);
 bank(-5.94,2.06,30.08,36.72);
 bank(-5.94,-1.24,36.72,45.9);
 // The retaining wall steps down with the apron. A full-height box
 // here intersects both return routes at the corridor's east wall.
 bank(2.26,8.96,18.3,24.73);
 bank(2.26,7.21,24.73,26.69);
 bank(5.56,7.21,26.69,32.61);
 bank(5.56,7.21,36.25,37.35);
 bank(5.56,5.94,37.35,40.11);
 bank(7.21,8.96,24.73,32.61,U-.6);
 bank(7.21,8.96,36.25,37.35,U-.6);
 bank(2.26,5.94,40.11,45.9);
 const entries=[18.3,45.9];
 for(const t of entries)beam(-1.24,2.26,t-.13,t+.13,F+2.55,U-.2,0x18202b);
 const cases=[
   [1.57,22,1.19,1.54,1.22],[-.62,29.18,.97,1.38,1.13],
   [4.88,31.22,1.05,1.32,1.07],[4.78,39.39,1.03,1.17,1.22],[9.91,27.38,1.48,3.26,1.49],
   [10.22,21.43,1.36,2.12,.78,0x616d6a],[11.58,21.43,1.36,2.12,1.56,0x55625c]
 ];
 for(const [x,t,w,d,h,c=0x314456] of cases)crate(x,t,w,d,F,h,c);
 // The offset spur climbs through a window onto an intermediate apron.
 // The low service lane at q=14.42 continues below it without a trace lip.
 const sill=F+2.34;
 const house=U+1.33;
 bank(8.96,13.35,18.3,20.37,house);
 bank(13,13.35,20.37,20.57,house);bank(13,13.35,23.68,24.73,house);
 bank(13,13.35,24.73,36.25,sill-.2);
 bank(8.96,13,36.25,37.35,sill-.2);
 wall(8.71,8.96,18.3,24.73,U-.2,house,0x176788);
 beam(8.71,13.35,18.3,24.73,house,house+.26,steel);
 beam(8.96,13.35,24.51,24.73,F+3.58,house,0x175d77);
 beam(13,13.35,20.57,23.68,sill+2.15,house,0x213840);
 // The box lids end far enough before the lintel to allow a reverse drop.
 crate(12.805,22.13,1.09,3.11,F,2.34,0x3f5657);
 cap(13.35,16,20.35,37.35,sill,0xbec4bf);
 cap(6,8.71,18.3,24.73,U,0x929c98);
 cap(6,7.21,24.73,37.35,U,0xaab1ab);
 rail(6,18.3,8.71,18.3,U);rail(13.35,20.35,16,20.35,sill);
 rail(16,20.35,16,37.35,sill);rail(13.35,37.35,16,37.35,sill);
 // These risers start above an occupied floor. Their first tread must
 // never replace the passage floor for someone running underneath.
 const returnFlight=steps(7.21,13.35,24.73,29.31,U,sill,9,'x',false,0xa6aaa7);
 returnFlight.closed=0;returnFlight.story=2;
 const grass=grade(7.21,13.35,29.31,37.35,U,sill,'x',0x719948,[1]);
 grass.story=2;
 rail(6,37.35,7.21,37.35,U);
 // Two bends in the low maintenance causeway between the islands.
 const edges=[[60,53.6],[67,53.6],[78,39.5],[84,39.5],[91,46],[109,46]];
 for(let j=1;j<edges.length;j++){
   const [n,x]=edges[j-1],[s,v]=edges[j];
   plaza([[x-3.5,n],[x+3.5,n],[v+3.5,s],[v-3.5,s]],F,ash);
   for(const i of [-3.5,3.5])rail(x+i,n,v+i,s,F);
 }
 const names=['东区吊桥','发射轨道','桥下通道','中心花园','水平试车 · 北路','发射区 · 断桥','发射区 · 辅桥','吊桥 · 东阶','花园 · 折梯','桥洞 · 检修道'];
 const level=(x,z,y)=>z>=start&&x<7||y> -5.56?2:1;
 function zone(x,z,y){
   if(z>=60&&x>20)return names[6];
   if(z>=22.05&&z<=30.5&&x<=-6&&x>=-10.2)return names[8];
   if(z>=18.3&&z<=45.9&&x>=-1.24&&x<=13.35&&y<sill-.02)return names[9];
   if(level(x,z,y)===2)return names[z< -14?0:z>=start?5:z>=20&&x>6?7:1];
   return names[x< -6?3:x>6?z< -7?7:4:2];
 }
 return {leaves,names,zone,level,points:[['东区吊桥',0,-37,Y],['花园西梯',-9,23.31,F],['发射轨道',0,15,U],
   ['桥下通道',0,15,F],['检修道',.45,25,F],['试车北路',39,-3.24,F],['断桥',0,center,low],['发射辅桥',39.5,82,F]],
   draw:(K,G,D)=>paintRailway(K,G,D,edges,fractures,{profile,booth,vehicles,saddles,screens,beds,sides,entries,sill,house,cases})};
}

;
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

;
'use strict';
// Ground-level outdoor maps share the same collision and navigation API.
function arenaFloor(arena){
  const solids=[],props=[],walls=[];
  function add(kind,x,z,w,d,h,base=0){
    const b={x,z,w,d,h,base,kind,x1:x-w/2,x2:x+w/2,z1:z-d/2,z2:z+d/2};
    solids.push(b);
    if(kind==='wall')walls.push(b);
    else if(kind==='pallet')props.push(b);
    return b;
  }
  function finish(data){
    const {posts}=data;
    const spawns=posts.map(([x,z,type])=>[x,z,type,0,0]);
    const no=()=>false;
    return attachMovement({...data,arena,solids,walls,props,ceiling:45,
      sectorAt:()=>0,levelAt:()=>1,floorY:()=>0,inLab:no,footprint:[{x:0,z:0,w:arena.w,d:arena.d}],
      lab:{solids:[],ladder:{near:no,contains:no}},east:{solids:[],inside:no},
      extra:{section:()=>null,solids:[],stairs:[],overShaft:no,nearRope:no,rope:{}},
      sectors:[{name:arena.name,posts}],spawns,roles:{}});
  }
  return {add,finish};
}
// Pier 07. One scene unit is one metre. X east, -Z north. The fence's
// inner face is the playable boundary. Each apron is a half-turn of the other.
function createYardLayout(){
  const size=36,r=size/2,height=2.60,width=2.52;
  const {add,finish}=arenaFloor({w:size,d:size,name:'装卸货场',bases:['南闸','北闸']});
  const containers=[],cargo=[],trucks=[];
  const yard={size,height,width,containers,cargo,trucks};
  function unit(x,z,len,axis,tone,open=0,base=0){
    const w=axis?width:len,d=axis?len:width,h=height+base;
    const u={x,z,w,d,len,axis,tone,open,base,h,id:containers.length};
    containers.push(u);
    // Cut the tunnel out of the same envelope that the renderer uses.
    // A flush, painted threshold removes the small step at either mouth.
    if(open){
      for(const sign of [-1,1]){
        const off=sign*(width-.14)/2;
        add('shell',x+(axis?off:0),z+(axis?0:off),axis?.14:w,axis?d:.14,h,base);
      }
      add('beam',x,z,w,d,h,h-.15).roof=true;
    }else add('cargo',x,z,w,d,h,base).roof=base===0;
  }
  function pallet(x,z,w,d,h,style){
    const b=add('pallet',x,z,w,d,h);b.style=style;cargo.push(b);
  }
  // A staggered pair of galleries passes under the gantry. A separate
  // service lane behind each reach truck leads around the long reefers.
  for(const sign of [-1,1]){
    const blue=sign<0;
    add('wall',sign*(r+.07),0,.14,size+.28,4.6);
    add('wall',0,sign*(r+.07),size,.14,4.6);
    unit(-8.5*sign,12.55*sign,12,0,blue?'ocean':'red');
    unit(-10.9*sign,12.55*sign,6,0,blue?'ivory':'ink',0,height);
    unit(8.4*sign,14.05*sign,6,0,blue?'gold':'ocean');
    unit(13.05*sign,2.5*sign,12,1,blue?'lagoon':'red',1);
    unit(13.05*sign,4.9*sign,6,1,blue?'red':'ivory',0,height);
    unit(8.1*sign,2.2*sign,6,1,blue?'ink':'gold');
    unit(-2.3*sign,4.6*sign,9,0,blue?'red':'ocean',1);
    // Boxes reaching the side wall give two consecutive, legal climbs to
    // each inner roof. Leave a landing strip free at both ends.
    pallet(-3.25*sign,6.76*sign,2.06,1.8,1.26,'timber');
    pallet(-5.12*sign,6.63*sign,1.68,1.54,.84,'canvas');
    pallet(8.1*sign,6.1*sign,1.94,1.8,1.32,'canvas');
    pallet(4.34*sign,10.1*sign,2.28,1.55,1.48,'timber');
    pallet(12.58*sign,14.02*sign,2.28,2.32,1.16,'drums');
    pallet(-6.64*sign,10.18*sign,2.12,2.22,1.36,'canvas');
    pallet(16.82*sign,-.65*sign,1.7,2.1,1.21,'timber');
    pallet(1.71*sign,15.99*sign,2.18,1.65,1.42,'canvas');
    pallet(-16.52*sign,10.76*sign,1.85,1.64,1.07,'drums');
    // Static fork truck, ordered along local +X. The mast and outer
    // wheel arches have narrower footprints than the overhead guard.
    const x=-12.4*sign,z=7.53*sign;
    trucks.push({x,z,sign});
    add('truck',x,z,3.02,1.64,1.16);
    add('truck',x+.23*sign,z,1.66,1.52,2.38,2.22);
    for(const a of [-1,1])for(const b of [-1,1])
      add('truck',x+(.23+a*.75)*sign,z+b*.68,.14,.14,2.24,1.16);
    add('truck',x+1.63*sign,z,.26,1.35,2.7);
    pallet(x+2.64*sign,z,1.76,1.73,1.38,'timber');
  }
  pallet(0,0,2.75,1.9,1.44,'canvas');
  unit(0,0,6,0,'gold',0,7.9);
  const zones=[
    {name:'货场 · 中央吊区',tone:'#ffc067'},{name:'货场 · 南闸',tone:'#ff8947'},
    {name:'货场 · 北闸',tone:'#53caff'},{name:'货场 · 西栈道',tone:'#53e1be'},
    {name:'货场 · 东栈道',tone:'#53e1be'},{name:'货场 · 箱顶',tone:'#ffe499'}
  ];
  function zoneAt(x,z,y=0){return y>height-.04?5:z>10.9?1:z< -10.9?2:x< -10?3:x>10?4:0}
  const spawn={x:-7.15,z:16.21,angle:1.205,pitch:-.038};
  const pads=[[-7.15,16.21,0,1.205],[-9.55,15.38,0,1.43],[-12,16.53,0,-.978],[-14.68,15.47,0,-.572]];
  const teamPads=[pads,pads.map(([x,z,y,angle])=>[-x,-z,y,angle-Math.PI])];
  const posts=[[.12,8.6,0],[-8.6,1.2,0],[12.95,1.35,1],[4.05,.38,0],
    [-13.05,-5.5,1],[.52,-7.12,1],[8.18,-8.65,0],[-10.26,-11,2],[5.7,-15.39,1]];
  const supply=[[-16.45,3.45,0],[16.45,-3.45,0],[0,-15.5,0]];
  return finish({id:'yard',yard,posts,zones,zoneAt,spawn,teamPads,supply});
}

;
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

;
'use strict';
// Sun Court. All dimensions are in metres, +X east, -Z north.
// The two halves are related by a 180° rotation, including the supplies.
function createDuelLayout(){
  const w=24,d=28,arena={w,d,name:'斗牛场',bases:['南庭','北庭']};
  const {add,finish}=arenaFloor(arena),screens=[],blocks=[];
  for(const side of [-1,1]){
    add('wall',side*(w/2+.12),0,.24,d+.48,5.6);
    add('wall',0,side*(d/2+.12),w,.24,6.4);
    // A short screen at each start removes all direct pad-to-pad sightlines.
    const screen=add('screen',0,9.3*side,6.6,1.16,2.34);
    screen.roof=true;screens.push(screen);
    blocks.push(add('pallet',6.55*side,1.85*side,2.35,2.45,1.38));
  }
  const zones=[{name:'斗牛 · 日晷',tone:'#ffcb71'},{name:'斗牛 · 南庭',tone:'#ff945f'},
    {name:'斗牛 · 北庭',tone:'#60ccff'},{name:'斗牛 · 西廊',tone:'#72e7c8'},
    {name:'斗牛 · 东廊',tone:'#72e7c8'}];
  const zoneAt=(x,z)=>z>8.7?1:z< -8.7?2:x< -5?3:x>5?4:0;
  const pads=[[-2.58,12.4,0,-.524],[2.58,12.4,0,.524],[-.86,12.4,0,-.95],[.86,12.4,0,.95]];
  const teamPads=[pads,pads.map(([x,z,y,angle])=>[-x,-z,y,angle-Math.PI])];
  const spawn={x:pads[0][0],z:pads[0][1],angle:pads[0][3],pitch:-.018};
  const posts=[[-4.65,-1.4,0],[7.23,-4.89,0],[-8.65,-8.06,1],[1.22,-7.64,1]];
  return finish({id:'duel',duel:{screens,blocks},posts,zones,zoneAt,spawn,teamPads,
    supply:[[-10.95,4.3,0],[10.95,-4.3,0]]});
}

;
'use strict';
// Sun Court · an open plaza. Only the two short screens and two stepped
// plinths enter the court. All the architecture stays along its perimeter.
function* duelSections(T,scene,L,mobile=false){
  return yield* outdoorSections(T,scene,L,sunCourt,mobile);
}
function* sunCourt({T,L,mobile,pi,half,both,rand,pick,paint,lit,unlit,plain,glow,at,emit,setRot,
  box,cyl,face,bar,seal,fill,line,lettering,poly,grain,fade,spot}){
  const sin=Math.sin,cos=Math.cos,tau=2*pi;
  const bone=0xf4dfb7,stone=0xd5ad86,clay=0xcc5e38,cream=0xfff2d1,brass=0xffb849,ink=0x263456,
    jade=0x187d83,indigo=0x285586,teal=0x36d3be,plum=0x56384b,wood=0x674342;
  const {screens,blocks}=L.duel,{w:W,d:D}=L.arena;
  function disk(c,r,color,x=0,y=0){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
  }
  function ring(c,r,color,thick){
    c.beginPath();c.arc(0,0,r,0,tau);c.lineWidth=thick;c.strokeStyle=color;c.stroke();
  }
  function star(c,count,r,k,color){
    const pts=[];
    for(let i=0;i<count*2;i++){
      const a=pi*i/count,h=i%2?k:r;
      pts.push([cos(a)*h,sin(a)*h]);
    }
    poly(c,pts,color);
  }
  function sunMark(c,r,core,bright,back){
    c.save();c.scale(r,r);
    for(let i=0;i<16;i++){
      c.rotate(pi/8);
      poly(c,[[-.085,.43],[0,i%2?1:.74],[.085,.43]],bright);
    }
    disk(c,.39,bright);disk(c,.33,back);disk(c,.25,core);
    c.restore();
  }
  const ground=lit(paint(1792,2048,(c,w,h)=>{
    const u=w/W,v=h/D;
    c.scale(u,v);c.translate(W/2,D/2);
    fill(c,-12,-14,24,28,'#8d7770');
    for(let j=-14;j<14;j++)for(let i=-12;i<12;i++){
      const band=(Math.abs(i+.5)>10||Math.abs(j+.5)>12);
      const color=band?pick(['#b78f7d','#c89981','#bc9889']):pick(['#ddc7ae','#d7c2ad','#e5cbb1','#d1b9a2','#d9c2aa']);
      fill(c,i+.009,j+.009,.982,.982,color);
      fill(c,i+.012,j+.016,.94,.013,'#fff1d6bb');fill(c,i+.016,j+.02,.014,.94,'#fff1d678');
      if(rand()<.18){
        const x=i+.13+rand()*.7,z=j+rand()*.5;
        line(c,x,j,x+.054,z,.012,'#71574766');line(c,x+.054,z,x+.17,z+.17,.009,'#82584255');
      }
    }
    // Flush ceramic and brass strips. The lanes retain the same stone
    // paving through the centre so the compass reads as an inlay.
    for(const sign of both){
      c.save();if(sign===1)c.rotate(pi);
      const t=sign>0?'#338e9e':'#c6673e';
      for(let x=-11;x<11;x+=.5){
        fill(c,x+.005,11.56,.49,.43,t);
        poly(c,[[x,11.77],[x+.25,11.6],[x+.5,11.77],[x+.25,11.95]],'#f7d598');
      }
      for(let z=-12;z<12;z+=.5){
        fill(c,10.55,z+.006,.42,.488,'#39777d');
        poly(c,[[10.76,z+.02],[10.91,z+.25],[10.76,z+.48],[10.61,z+.25]],'#edbf76');
      }
      for(const x of [-4,4]){
        line(c,x,11.49,x,7,.067,t);line(c,x,7,x*1.46,5.16,.067,t);
        line(c,x*1.46,5.16,x*2.62,5.16,.068,t);
        for(let i=0;i<3;i++){
          const a=i*.44+8;
          poly(c,[[x*1.34,a-.2],[x*1.34-.38,a+.04],[x*1.34-.38,a+.24],[x*1.34,a],[x*1.34+.38,a+.24],[x*1.34+.38,a+.04]],t);
        }
      }
      c.restore();
    }
    for(const f of [0,half,pi,3*half]){
      c.save();c.rotate(f);
      line(c,3.3,0,4.32,0,.025,'#c1783e');
      poly(c,[[4.6,0],[4.3,.12],[4,0],[4.3,-.12]],'#436e74');
      c.restore();
    }
    disk(c,3.37,'#96735a');disk(c,3.32,'#ecd4a5');disk(c,3.23,'#257280');
    for(let i=0;i<64;i++){
      c.rotate(pi/32);
      poly(c,[[2.91,-.139],[3.18,0],[2.91,.139]],i%2?'#fdcc79':'#fff2c9');
    }
    disk(c,2.86,'#f3c772');disk(c,2.8,'#e2cfb1');
    ring(c,2.68,'#b48656',.03);star(c,8,2.57,1.67,'#c99a5a');star(c,8,2.49,1.63,'#fff0c8');
    disk(c,1.86,'#398080');disk(c,1.77,'#1d455e');
    sunMark(c,1.67,'#ffb347','#ffda85','#1d455e');
    for(let n=0;n<40;n++){
      c.rotate(pi/20);line(c,.2,0,3.34,0,.012,'#5047416b');
    }
    for(let n=0;n<16;n++)ring(c,.35+n*.188,'#5a4c4c48',.009);
    for(let n=0;n<8400;n++)fill(c,rand()*24-12,rand()*28-14,rand()*.067,.008+rand()*.02,pick(['#73453916','#fffff043','#a0644418']));
    for(let n=0;n<740;n++)spot(c,rand()*24-12,rand()*28-14,.1+rand()*.74,.12+rand()*.7,'#8254470c');
    for(const side of both){
      c.save();c.scale(side,side);
      fade(c,10.9,-14,1.1,28,'#542f4200','#422533aa',true);
      fade(c,-12,13.12,24,.88,'#542f4200','#42253396');
      c.restore();
    }
    for(const b of [...screens,...blocks]){
      spot(c,b.x,b.z,b.w*.93,b.d*.98,'#32213ccc');
      for(const k of [.45,.25,.13,.06])fill(c,b.x1-k,b.z1-k,b.w+2*k,b.d+2*k,'#351d341b');
    }
    grain(c,w,h,14);
  }));
  face(0,0,0,W,D,ground,0,-half);seal('Sun Court · paving',false);
  yield 25;
  const plaster=lit(paint(512,512,(c,w,h)=>{
    fill(c,0,0,w,h,'#f8f5f5');
    for(let i=0;i<340;i++)spot(c,w*rand(),h*rand(),12+rand()*63,6+rand()*46,'#8147360b');
    for(let i=0;i<3800;i++)fill(c,w*rand(),h*rand(),rand()*3.6,rand()*2.2,pick(['#fcf5daab','#82483621']));
    grain(c,w,h,13);
  },true));
  const tiles=lit(paint(512,256,(c,w,h)=>{
    fill(c,0,0,w,h,'#93463a');
    for(let x=0;x<w;x+=32)for(let y=0;y<h;y+=64){
      const t=pick(['#d97449','#e98455','#e47640','#d16d4a']);
      fade(c,x,y,21,62,t,'#a64936',true);fade(c,x+21,y,11,62,'#ad4936',t,true);
      fill(c,x+1,y,5,61,'#ffb87570');fill(c,x,y+57,32,5,'#741f2757');
    }
    grain(c,w,h,10);
  },true));
  const frieze=lit(paint(256,64,(c,w,h)=>{
    fill(c,0,0,w,h,'#134058');fill(c,0,5,w,h-10,'#298586');
    for(let x=-32;x<w;x+=64){
      poly(c,[[x,32],[x+32,5],[x+64,32],[x+32,59]],'#ffda85');
      poly(c,[[x+10,32],[x+32,13],[x+54,32],[x+32,51]],'#20647b');
      disk(c,6,'#ffedbc',x+32,32);
    }
  },true));
  const insignia=lit(paint(512,512,(c,w,h)=>{
    c.translate(256,256);disk(c,252,'#74463c');disk(c,240,'#ffd48d');disk(c,222,'#193952');
    ring(c,206,'#efbc65',6);sunMark(c,196,'#fff8ba','#ffd572','#215265');
    grain(c,w,h,6);
  }),{alphaTest:.45});
  const panel=lit(paint(512,512,(c,w,h)=>{
    fill(c,0,0,w,h,'#edf2e1');
    for(let i=0;i<20;i++){
      line(c,i*55-550,0,i*55-38,512,2,'#72869532');line(c,i*55-38,0,i*55-550,512,2,'#72869532');
    }
    fade(c,0,0,w,85,'#1723456e','#34475800');
    fade(c,0,428,w,84,'#17234500','#17234542');
    grain(c,w,h,10);
  }));
  const sides=[0x2196b2,0xe87642];
  const chevron=new T.Shape();
  chevron.moveTo(0,-1);chevron.lineTo(1,0);chevron.lineTo(0,1);
  chevron.lineTo(.30,1);chevron.lineTo(1.30,0);chevron.lineTo(.30,-1);chevron.closePath();
  const mark=new T.ShapeGeometry(chevron);
  function screenFace(w,h,d,t,low){
    const z=d*.5,R=w*.5;
    face(0,h*.5,z-.064,w-.18,h-.18,panel,0,0,t);
    for(const a of both){
      box(a*(R-.084),h*.5,z-.069,.16,h-.48,.122,ink);
      box(a*(R-.22),h*.5,z-.059,.046,h-.47,.066,brass);
      for(let i=0;i<2;i++){
        const reach=low?.19:.46,x=a*(R-(low?.42:1)-i*(low?.24:.44));
        setRot(0,0,a<0?pi:0);emit(mark,x-a*.08,h*.5,z-.035,reach,h*.295,1,cream);
      }
      box(a*(R-.135),.14,z-.114,.25,.28,.22,ink);
      for(const y of [.22,h-.21])cyl(a*(R-.09),y,z-.015,.035,.027,brass,plain,half);
    }
    if(!low){
      face(0,h*.5,z-.016,1.43,1.43,insignia);
      for(const a of both)box(a*1.046,h*.5,z-.049,.65,.05,.047,brass);
    }
  }
  for(const b of [...screens,...blocks])at(b.x,0,b.z,0,()=>{
    const {w,h,d}=b,low=b.kind==='pallet',t=sides[+(b.z>0)];
    box(0,h*.49,0,w-.16,h*.94,d-.16,ink);
    box(0,.115,0,w,.23,d,ink);
    box(0,h-.113,0,w,.15,d,bone);
    box(0,h-.027,0,w-.08,.054,d-.08,t);
    for(const y of [.22,h-.205])box(0,y,0,w-.008,.045,d-.008,brass);
    for(const a of [0,pi,half,-half])at(0,0,0,a,()=>{
      const side=Math.abs(a)===half;
      if(side&&!low){
        box(0,h*.5,w*.5-.069,d-.1,h-.45,.10,t);
        box(0,h*.5,w*.5-.013,.056,h-.58,.022,cream);
      }else screenFace(side?d:w,h,side?w:d,t,low);
    });
    if(low)for(const s of both)box(s*.73,h-.009,0,.08,.024,d-.11,brass);
  });
  seal('Sun Court · four obstacles');
  yield 35;
  // A masonry arch is a real cut-out with a soffit, surrounded by a
  // course of wedge-shaped stones. Recesses are sealed by visible doors.
  const arches=new Map();
  function arch(r,spring,h,colour,z=-.13){
    const key=[r,spring,h].join('/');
    if(!arches.has(key)){
      const f=new T.Shape();
      f.moveTo(-r,spring);f.lineTo(-r,h);f.lineTo(r,h);f.lineTo(r,spring);
      f.absarc(0,spring,r,0,pi,false);f.closePath();
      arches.set(key,new T.ExtrudeGeometry(f,{depth:.32,bevelEnabled:false,curveSegments:12}));
    }
    setRot();emit(arches.get(key),0,0,z-.32,1,1,1,colour);
    for(let i=0;i<15;i++){
      const a=pi*(i+.5)/15,rim=i===7?.34:.218,k=r+rim*.48;
      box(cos(a)*k,spring+sin(a)*k,z+.034,k*.207,rim,.13,i===7?brass:i%2?bone:cream,plain,0,0,a-half);
    }
    for(const s of both){
      box(s*(r+.12),spring/2,z-.013,.24,spring,.222,bone);
      box(s*(r+.12),spring,z+.024,.42,.135,.235,cream);
      box(s*(r+.12),.29,z-.004,.39,.58,.272,stone);
    }
  }
  const board=lit(paint(256,512,(c,w,h)=>{
    for(let x=0;x<w;x+=32){
      fill(c,x,0,32,h,pick(['#d6dbc8','#f2e9d8','#e1ebe6']));
      fill(c,x,0,2,h,'#2a2d3eb0');fill(c,x+2,0,2,h,'#fff9de');
      for(let n=0;n<14;n++)fill(c,x+rand()*32,rand()*490,1,30+rand()*180,'#633d3a22');
    }
    fade(c,0,0,w,178,'#272240b3','#15253d00');fade(c,0,387,w,125,'#41344d00','#1e244ea8');
    grain(c,w,h,11);
  },true));
  function lamp(x,y,z){
    box(x,y+.23,z-.11,.16,.28,.31,plum);
    box(x,y,z,.24,.37,.18,0xffda88,glow);
    for(const s of both){
      box(x,y+s*.2,z,.32,.07,.27,ink);
      box(x+s*.124,y,z+.088,.021,.37,.021,wood);
    }
    box(x,y-.298,z,.105,.14,.105,brass);
  }
  function door(r,h,t){
    box(0,h/2,-.61,r*2,h,.2,ink);
    face(0,h/2,-.488,r*2,h,board,0,0,t,r/1.1,1);
    box(0,h*.5,-.445,.091,h,.076,ink);
    for(const s of both){
      for(const y of [.53,2.5]){
        box(s*r*.5,y,-.418,r-.07,.115,.082,ink);
        for(let j=0;j<4;j++)cyl(s*r*(.12+j*.24),y,-.368,.028,.04,brass,plain,half);
      }
      box(s*r*.52,1.5,-.441,r*.785,1.43,.07,ink);
      box(s*r*.52,1.5,-.397,r*.717,1.3,.04,t);
      cyl(s*.185,1.48,-.35,.064,.13,brass,plain,half);
    }
    face(0,3.26,-.375,1.05,1.05,insignia);
  }
  // Cypresses and cascades of flowers are low-poly silhouettes gathered
  // into the same batches as the villa. They never add invisible colliders.
  const leaf=mobile?new T.IcosahedronGeometry(1,0):new T.DodecahedronGeometry(1,0);
  const bud=mobile?new T.OctahedronGeometry(1,0):leaf;
  function crown(x,y,z,w,h,d,t){
    setRot(rand()*pi,rand()*.44,rand()*.4-.2);emit(w<.25?bud:leaf,x,y,z,w,h,d,t);
  }
  function cypress(x,y,z,h){
    cyl(x,y+h*.23,z,.098,h*.46,wood);
    for(let i=0;i<4;i++){
      const size=h*(.113-i*.016);
      crown(x,y+h*(.32+i*.178),z,size,h*.276,size,[0x185155,0x217162,0x468146,0x71a24a][i]);
    }
  }
  function flowers(x,y,z,w,amount=1){
    for(let i=0;i<Math.ceil(w*2);i++){
      const f=x+(i/(w*2)-.47)*w,h=(.16+.26*rand()+.69*rand()**4)*amount;
      crown(f,y-h*.25,z,.41,h*.77,.33,pick([0x2d654c,0x4d7636,0x659341,0x286458]));
      for(let j=0;j<4;j++){
        const k=.082+.146*rand();
        crown(f+rand()*.45-.23,y+.16-rand()*h,z+.18+rand()*.16,k,k*.88,k*.85,pick([0xfd5e95,0xc22d71,0xffb5ae,0xeb518b,0xa32465]));
      }
    }
  }
  function roof(w,d,y,z,tilt=.34){
    const slope=d/Math.cos(tilt),rise=d*Math.tan(tilt);
    box(0,y+rise*.5,z,w,.18,slope,0xad5742,plain,0,tilt);
    face(0,y+rise*.5+.096,z+.031,w,slope,tiles,0,tilt-half,0xffffff,w/2.9,d/1.4);
    box(0,y-.095,z+d/2,w,.13,.12,wood);
    box(0,y-.017,z+d/2+.03,w,.088,.11,clay);
    for(let i=-w/2+.36;i<w/2;i+=.72)box(i,y-.235,z+d/2-.21,.118,.23,.39,wood);
  }
  function shutter(x,y,z,w,h,t){
    box(x,y,z,w+.21,h+.25,.16,bone);box(x,y,z+.077,w,h,.09,ink);
    box(x,y-h*.5-.12,z+.06,w+.38,.13,.33,cream);
    box(x,y,z+.14,.074,h,.09,wood);
    box(x,y+.09,z+.135,w,.061,.072,wood);
    for(const s of both){
      box(x+s*w*.732,y,z+.09,w*.446,h,.12,t);
      for(const k of both)box(x+s*w*.73,y+k*h*.33,z+.157,w*.478,.088,.04,ink);
      box(x+s*w*.235,y+h*.245,z+.131,w*.38,h*.324,.014,0x57818d);
    }
  }
  // Distant façades, never part of the floor.
  const houses=[0xffb174,0xd56854,0xffddaa,0x7bc6bf,0xe49265,0xffebce];
  function villa(x,z,w,y,h,t,shutters,balcony){
    at(x,y,z,0,()=>{
      box(0,h*.5,-1.84,w,h,3.68,t,plaster);
      box(0,h-.14,.04,w+.19,.27,.29,bone);
      roof(w+.62,2.43,h+.24,-.69,.31);
      const n=Math.max(1,Math.floor(w/3));
      for(let i=0;i<n;i++)shutter(w*((i+.5)/n-.5),h-1.78,0,1.06,1.71,shutters);
      if(balcony){
        box(0,h-2.91,.37,w-.48,.22,.95,stone);
        box(0,h-2.75,.37,w-.24,.12,1.01,bone);
        box(0,h-2.11,.82,w-.33,.086,.086,ink);
        for(let j=-w/2+.25;j<w/2-.22;j+=.33)box(j,h-2.43,.82,.036,.64,.036,ink);
        flowers(0,h-2.1,.85,Math.min(w-.42,3.21),1.18);
      }
      box(w*.27,h+.86,-2.1,.67,2,.67,bone);
      box(w*.27,h+1.79,-2.1,.81,.19,.83,clay);
    });
  }
  const flags=sides.map((colour,i)=>lit(paint(384,768,(c,w,h)=>{
    fill(c,0,0,w,h,i?'#cd4b33':'#17629d');
    fade(c,0,0,w,h,i?'#ff9d43':'#37d9d0','#20205904');
    for(let x=0;x<w;x+=32)fade(c,x,0,32,h,'#220c4612','#fff4e00c',true);
    for(const x of [21,358])fill(c,x,0,5,h,'#ffdfa8');
    c.save();c.translate(192,238);sunMark(c,151,'#ffcf6d','#fff4c7',i?'#a13438':'#10446b');c.restore();
    lettering(c,i?'S':'N',192,548,144,'#fff5d7','center');
    for(let j=0;j<3;j++){
      const y=610+j*37;
      poly(c,[[71,y],[192,y+42],[313,y],[313,y+14],[192,y+56],[71,y+14]],'#fadb98');
    }
    grain(c,w,h,8);
  })));
  function pennant(x,y,z,i){
    bar(x-.921,y+.075,z,x+.921,y+.075,z,.07,brass);
    for(const s of both)bar(x+s*.75,y+.075,z-.15,x+s*.75,y+.075,z,.091,plum);
    face(x,y-1.46,z,1.48,3,flags[i]);
  }
  for(const [i,yaw] of [0,pi].entries())at(0,0,i?14:-14,yaw,()=>{
    const accent=sides[i],colour=i?0xe57b58:0x47abab;
    box(0,3.23,-1.19,24.6,6.53,1,stone,plaster);
    arch(2.04,2.63,6.38,bone,-.15);door(2.04,4.75,i?0xa74b32:0x236887);
    box(0,5.57,-.384,4.13,1.46,.39,colour,plaster);
    face(0,5.59,-.159,1.12,1.12,insignia);
    for(const s of both){
      box(s*3.551,3.175,-.515,3.025,6.41,.73,colour,plaster);
      box(s*3.55,.425,-.367,3.03,.85,.56,stone);
      box(s*3.55,.872,-.298,3.03,.1,.47,cream);
      pennant(s*3.6,5.11,-.021,i);
      box(s*4.91,3.24,-.45,.47,6.48,.9,bone);
      for(const y of [.3,5.95])box(s*4.91,y,-.43,.64,.43,.87,stone);
      box(s*8.575,2.52,-.667,6.91,5.04,.91,bone,plaster);
      box(s*8.575,.426,-.373,6.91,.89,.68,stone);
      face(s*8.57,.95,-.023,6.89,.237,frieze,0,0,0xffffff,5,1);
      box(s*8.57,4.88,-.351,7.05,.23,.69,cream);
      for(let n=0;n<2;n++){
        const x=s*(6.6+n*3.42);
        shutter(x,2.99,-.223,1.14,1.61,i?clay:jade);
        if(n===i)flowers(x,2.14,-.21,1.36,.69);
      }
      lamp(s*4.92,2.88,.058);
      at(s*8.58,0,0,0,()=>roof(7.04,1.54,5.12,-.74));
      cypress(s*5.91,3.1,-2.37,4.82+rand()*1.59);
    }
    for(const [y,w,h,c] of [[5.91,10.03,.088,cream],[6.25,10.44,.32,stone],[6.48,10.68,.17,cream]]){
      box(0,y,-.47,w,h,1,c);
    }
    face(0,6.26,.039,10.44,.24,frieze,0,0,0xffffff,8,1);
    roof(11.04,2.39,6.89,-.94);
    villa(i?-7.48:8.98,-3.54,7.9,3.7,i?5.27:6.24,i?0xffc387:0xf8ad70,indigo,true);
    villa(i?7.5:-8.5,-5.4,7.19,2.66,i?5.85:4.8,0xffe3c6,accent,false);
  });
  seal('Sun Court · team gates');
  yield 49;
  // Side loggias. The shutters, sill and plinth occupy the full length at
  // the boundary. The upper arches are shallow galleries above the wall.
  for(const [i,yaw] of [half,-half].entries())at(i?12:-12,0,0,yaw,()=>{
    const hue=i?0xe99661:0xffd79a,shades=i?jade:indigo;
    box(0,2.42,-1.37,28.48,4.91,1.51,hue,plaster);
    box(0,.43,-.343,28.35,.86,.676,stone,plaster);
    box(0,.91,-.337,28.32,.138,.67,bone);
    face(0,.646,.003,28,.236,frieze,0,0,0xffffff,22,1);
    for(let j=-3;j<=3;j++)at(4*j,0,0,0,()=>{
      const t=Math.abs(j)===3?shades:i?0xc57449:0xe5a466;
      arch(1.48,2.67,4.8,hue,-.171);
      box(0,.458,-.135,3.66,.91,.247,stone);
      box(0,2.575,-.591,3.17,3.43,.12,t,plaster);
      for(const k of both){
        box(k*1.748,2.39,-.415,.55,4.81,.5,hue,plaster);
        box(k*1.95,2.39,-.345,.23,4.83,.69,bone);
        box(k*1.95,.352,-.34,.23,.71,.686,stone);
      }
      if(j%2===0){
        shutter(0,2.41,-.53,1.27,1.95,shades);
        box(0,1.24,-.39,2.53,.23,.534,stone);
        if(j!==0||i)flowers(0,1.52,-.355,2.24,.53);
      }else{
        face(0,2.38,-.52,2.92,2.96,board,0,0,Math.abs(j)===3?0x92503d:shades,1.62,1);
        for(const y of [1.33,2.96])box(0,y,-.473,2.96,.09,.11,ink);
        for(let k=-1;k<=1;k++)box(k*1.41,2.41,-.495,.095,2.93,.108,ink);
        face(0,2.23,-.42,.84,.84,insignia);
      }
      if(j%2)lamp(1.953,3.69,.055);
    });
    box(0,4.67,-.429,28.58,.21,.89,stone);box(0,4.84,-.39,28.42,.12,.81,cream);
    roof(28.32,1.83,5.09,-.679,.306);
    for(const s of both)flowers(s*(i?7:4),5.11,.208,3.79,1.32);
    villa(-7.52,-3.04,6.4,3.2,5.47,houses[i],shades,true);
    villa(-1.54,-6.11,5.97,2.9,i?4.34:7.18,0xf7c997,shades,false);
    villa(8.84,-4.64,7.22,3.1,i?6.64:5.33,houses[5-i],shades,true);
    for(let j=0;j<7;j++)cypress(-12+rand()*25,3.41,-1.4-rand()*3.05,3.79+rand()*3.62);
  });
  seal('Sun Court · twin loggias');
  yield 60;
  const dial=lit(paint(512,512,(c,w,h)=>{
    c.translate(256,256);
    for(const [r,t] of [[254,'#743b31'],[245,'#ffd879'],[230,'#225674'],[172,'#ffbf65'],[165,'#16344d']])disk(c,r,t);
    for(let n=0;n<60;n++){
      c.rotate(pi/30);
      if(n%5===0){
        poly(c,[[0,224],[-10,198],[0,179],[10,198]],'#ffea97');
      }else line(c,0,224,0,213,4,'#fff2ad');
    }
    sunMark(c,143,'#ffc558','#dd9551','#112c4b');
    for(const a of [1.02,5.2]){
      c.save();c.rotate(a);poly(c,[[-14,0],[0,-187],[14,0],[0,44]],'#fff4cf');c.restore();
    }
    disk(c,19,'#f1b954');grain(c,w,h,10);
  }),{alphaTest:.5});
  const cap=new T.SphereGeometry(1,mobile?14:20,mobile?5:8,0,tau,0,half);
  function dome(x,y,z,r,h,t){
    setRot();emit(cap,x,y,z,r,h,r,t);
    cyl(x,y,z,r*1.021,.154,brass);cyl(x,y+h+.34,z,.06,1.2,brass);
    crown(x,y+h+.5,z,.195,.233,.195,brass);
  }
  function tower(x,z,h,t){
    at(x,h,z,0,()=>{
      box(0,-3.39,0,4.41,15.54,4.41,t,plaster);
      for(const a of [0,half,pi,-half])at(2.21*sin(a),0,2.21*cos(a),a,()=>{
        for(const s of both)box(s*2.01,.31,.01,.311,7.53,.25,bone);
        box(0,1.76,.048,3.35,3.42,.162,cream);
        face(0,1.79,.143,3.16,3.16,dial);
        for(let j=-5;j<=5;j++)box(j*.401,3.67,.215,.14,.32,.36,wood);
      });
      for(const y of [-.19,3.87,4.11])box(0,y,0,4.98,.17,4.98,cream);
      for(const a of both)for(const s of both){
        cyl(a*1.462,5.6,s*1.462,.22,2.87,bone);
        box(a*1.462,6.82,s*1.462,.61,.29,.61,brass);
      }
      cyl(0,5.88,0,.686,1.15,0x9e5731);
      cyl(0,5.35,0,.86,.21,brass);cyl(0,5.94,0,.174,2.2,brass);
      box(0,7,0,4.05,.39,4.05,cream);box(0,7.25,0,4.29,.15,4.29,wood);
      dome(0,7.36,0,1.93,1.86,jade);
    });
  }
  tower(-5.44,-19.97,8.44,0xf59453);
  at(4.67,8.52,20.23,pi,()=>{
    cyl(0,-1,0,3.12,8.3,0xe48e66);
    for(let i=0;i<16;i++)at(0,0,0,i*pi/8,()=>{
      box(0,.91,3.12,.684,2.19,.105,indigo);
      box(.587,.91,3.09,.217,2.98,.23,bone);
    });
    cyl(0,-.45,0,3.31,.32,bone);cyl(0,2.43,0,3.36,.42,bone);
    dome(0,2.68,0,3.23,2.92,indigo);
  });
  seal('Sun Court · observatory');
  // A light festival garland crosses only the high corners of the sky.
  const flap=new T.BufferGeometry();
  flap.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.16,-1,.26],3));
  flap.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.66,1],2));flap.computeVertexNormals();
  const silk=lit(null,{side:T.DoubleSide});
  function garland(x,z,y,a){
    at(x,y,z,a,()=>{
      const sag=i=>.009*i*i;
      for(let j=-10;j<10;j++){
        bar(j,sag(j),0,j+1,sag(j+1),0,.023,wood);
        setRot(0,rand()*.415);
        emit(flap,j+.5,sag(j+.5),0,.683,.74+rand()*.2,1,pick([teal,clay,cream,brass,indigo]),silk);
      }
    });
  }
  for(const s of both){
    garland(s*8,-s*10,6.64,-.73);
    garland(s*8,s*10,7.01,.73);
  }
  seal('Sun Court · ribbons',false,true);
  for(let i=0;i<45;i++)at(0,0,0,i*tau/45,()=>{
    const h=5+rand()*7,z=-35-rand()*12;
    box(0,h*.5,z,7.55,h,6.49,pick(houses));
    box(0,h,z,7.84,.27,6.97,clay);
    box(0,h-.44,z,7.72,.42,6.88,bone);
    for(let j=-2;j<=2;j++){
      box(j*1.42,h-2.07,z+3.26,.81,1.57,.076,0x51546b);
      box(j*1.42,h-1.12,z+3.36,1.14,.17,.28,bone);
    }
    if(i%4===0)dome(0,h+.42,z,2.43,2.31,pick([jade,indigo,clay]));
    if(i%2===0)crown(0,-6,z-16,17,14+rand()*13,20,pick([0x907b86,0x847286,0x686d87]));
  });
  seal('Sun Court · distant hills',false,false);
  yield 67;
}

;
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

function compactNavigationData(){return JSON.parse("{\"count\":84207,\"columns\":[[],[13,1,1,1,-10.6],[269,1,1,1,-10.6],[261,1,1,0,-10.6],[13,2,2,2,-10.6],[269,2,2,2,-10.6],[269,1,1,1,null],[269,1,1,1,-8],[269,1,1,1,-5.4],[13,1,1,1,-5.4],[261,1,1,0,-5.4],[5,1,1,0,-5.4],[65549,1,1,1,-10.6],[65805,1,1,1,-10.6],[65797,1,1,0,-10.6],[65541,1,1,0,-10.6],[65549,2,2,2,-10.6],[65805,2,2,2,-10.6],[65805,1,1,1,null],[65805,1,1,1,-8],[65805,1,1,1,-5.4],[65549,1,1,1,-5.4],[65797,1,1,0,-5.4],[65541,1,1,0,-5.4],[5,1,1,0,-10.6],[65541,1,1,0,-8],[65797,1,1,0,-8],[1,1,3,0,-10.6],[65801,1,3,3,-10.6],[257,1,3,0,-10.6],[65557,1,1,0,null],[65821,1,1,1,null],[65813,1,1,0,null],[65548,1,4,4,-5.4],[65804,1,4,4,-5.4],[65796,1,4,0,-5.4],[4,1,4,0,-5.4],[260,1,4,0,-5.4],[65545,1,3,3,-10.6],[65793,1,3,0,-10.6],[60,1,4,4,-1.4000000000000004],[316,1,4,4,-1.4000000000000004],[12,1,4,4,-5.4,316,1,4,4,-1.4000000000000004],[268,1,4,4,-5.4,572,1,4,4,-1.4000000000000004],[65804,1,4,4,-5.4,572,1,4,4,-1.4000000000000004],[260,1,4,0,-5.4,564,1,4,0,-1.4000000000000004],[12,1,4,4,-5.4],[268,1,4,4,-5.4],[268,1,4,4,-5.4,52,1,4,0,-1.4000000000000004],[572,1,4,4,-1.4000000000000004],[65596,1,4,4,-1.4000000000000004],[65852,1,4,4,-1.4000000000000004],[65548,1,4,4,-5.4,131388,1,4,4,-1.4000000000000004],[65804,1,4,4,-5.4,131644,1,4,4,-1.4000000000000004],[65796,1,4,0,-5.4,131636,1,4,0,-1.4000000000000004],[65804,1,4,4,-5.4,131124,1,4,0,-1.4000000000000004],[66108,1,4,4,-1.4000000000000004],[4,1,4,0,-5.4,65852,1,4,4,-1.4000000000000004],[65804,1,4,4,-5.4,131132,1,4,4,-1.4000000000000004],[65537,1,3,0,-10.6],[33,1,3,0,null],[297,1,3,3,null],[9,1,3,3,null,297,1,3,3,null],[265,1,3,3,null,553,1,3,3,null],[265,1,3,3,null],[257,1,3,0,null],[12,1,4,4,-5.4,65596,1,4,4,-1.4000000000000004],[268,1,4,4,-5.4,66108,1,4,4,-1.4000000000000004],[65548,1,4,4,-5.4,60,1,4,4,-1.4000000000000004],[65844,1,4,0,-1.4000000000000004],[65577,1,3,3,null],[65833,1,3,3,null],[65545,1,3,3,null,131369,1,3,3,null],[65801,1,3,3,null,131625,1,3,3,null],[65801,1,3,3,null],[65793,1,3,0,null],[65548,1,4,4,-5.4,131132,1,4,4,-1.4000000000000004],[65801,1,3,3,null,553,1,3,3,null],[65801,1,3,3,null,545,1,3,0,null],[65793,1,3,0,null,545,1,3,0,null],[268,1,4,4,-5.4,66100,1,4,0,-1.4000000000000004],[1,1,3,0,null,65833,1,3,3,null],[65793,1,3,0,null,131617,1,3,0,null],[131132,1,4,4,-1.4000000000000004],[131388,1,4,4,-1.4000000000000004],[131380,1,4,0,-1.4000000000000004],[65540,1,4,0,-5.4],[65796,1,4,0,-5.4,131124,1,4,0,-1.4000000000000004],[65804,1,4,4,-5.4,131636,1,4,0,-1.4000000000000004],[260,1,4,0,-5.4,65596,1,4,4,-1.4000000000000004],[260,1,4,0,-5.4,66108,1,4,4,-1.4000000000000004],[1,1,3,0,null],[265,1,3,3,null,65577,1,3,3,null],[265,1,3,3,null,66089,1,3,3,null],[65537,1,3,0,null],[65801,1,3,3,null,131113,1,3,3,null],[65548,1,4,4,null],[65804,1,4,4,null],[65796,1,4,0,null],[65540,1,4,0,null],[65537,1,3,0,null,131105,1,3,0,null],[65565,1,1,1,-6.6],[65821,1,1,1,-6.6],[65804,1,4,4,-5.4,564,1,4,0,-1.4000000000000004],[65540,1,4,0,-5.4,131388,1,4,4,-1.4000000000000004],[65545,1,3,3,null,131113,1,3,3,null],[21,1,1,0,-6.6],[277,1,1,0,-6.6],[65557,1,1,0,-6.6],[65813,1,1,0,-6.6],[65796,1,4,0,-5.4,131644,1,4,4,-1.4000000000000004],[65540,1,4,0,-5.4,131124,1,4,0,-1.4000000000000004],[65804,1,4,4,-5.4,52,1,4,0,-1.4000000000000004],[131644,1,4,4,-1.4000000000000004],[65545,1,3,3,null,131097,1,3,3,null],[65801,1,3,3,null,131609,1,3,3,null],[65793,1,3,0,null,131601,1,3,0,null],[268,1,4,4,-5.4,60,1,4,4,-1.4000000000000004],[268,1,4,4,null],[65540,1,4,0,-5.4,52,1,4,0,-1.4000000000000004],[285,1,1,1,-6.6],[265,1,3,3,-10.6],[9,1,3,3,-10.6],[65796,1,4,0,-5.4,564,1,4,0,-1.4000000000000004],[65796,1,4,0,-5.4,131132,1,4,4,-1.4000000000000004],[4,1,4,0,-5.4,52,1,4,0,-1.4000000000000004],[131124,1,4,0,-1.4000000000000004],[65545,1,3,3,null],[65801,1,3,3,null,131129,1,3,3,null],[65801,1,3,3,null,131641,1,3,3,null],[65553,1,3,0,-5.6],[65817,1,3,3,-5.6,131129,1,3,3,-10.6],[65817,1,3,3,-5.6,131641,1,3,3,-10.6],[65545,1,3,3,0,131097,1,3,3,-5.6],[65801,1,3,3,0,131609,1,3,3,-5.6],[65793,1,3,0,0,131601,1,3,0,-5.6],[65548,1,4,4,-5.4,131124,1,4,0,-1.4000000000000004],[313,1,3,3,-10.6],[65553,1,3,0,-5.6,313,1,3,3,-10.6],[273,1,3,0,-5.6,561,1,3,0,-10.6],[1,1,3,0,0,17,1,3,0,-5.6],[4,1,4,0,-7.92],[268,1,4,4,-7.92],[65849,1,3,3,-10.6],[1,1,3,0,0,65553,1,3,0,-5.6,131385,1,3,3,-10.6],[265,1,3,3,0,66073,1,3,3,-5.6,132153,1,3,3,-10.6],[265,1,3,3,0,537,1,3,3,-5.6,1081,1,3,3,-10.6],[65801,1,3,3,0,131609,1,3,3,-5.6,1073,1,3,0,-10.6],[65793,1,3,0,0,131601,1,3,0,-5.6,1073,1,3,0,-10.6],[52,1,4,0,-1.4000000000000004],[65540,1,4,0,-7.92],[65804,1,4,4,-7.92],[65537,1,3,0,0,131089,1,3,0,-5.6,262457,1,3,3,-10.6],[65801,1,3,3,0,131609,1,3,3,-5.6,263225,1,3,3,-10.6],[65793,1,3,0,0,131601,1,3,0,-5.6,263217,1,3,0,-10.6],[65548,1,4,4,-5.4,316,1,4,4,-1.4000000000000004],[65796,1,4,0,-5.4,572,1,4,4,-1.4000000000000004],[65796,1,4,0,-7.92],[65565,1,1,1,null],[65801,1,3,3,0,131609,1,3,3,-5.6,263217,1,3,0,-10.6],[260,1,4,0,-7.92],[65548,1,4,4,-7.92],[66100,1,4,0,-1.4000000000000004],[65801,1,3,3,0,131609,1,3,3,-5.6,262193,1,3,0,-10.6],[65548,1,4,4,-5.4,131380,1,4,0,-1.4000000000000004],[65593,1,3,3,-10.6],[65585,1,3,0,-10.6],[65841,1,3,0,-10.6],[1,3,5,0,-10.6],[49,1,3,0,-10.6],[305,1,3,0,-10.6],[65548,1,4,4,-5.4,52,1,4,0,-1.4000000000000004],[1,1,3,0,-5.6],[265,1,3,3,-5.6],[281,1,3,3,-5.6],[273,1,3,0,-5.6],[1,1,3,0,0,273,1,3,0,-5.6],[257,1,3,0,0,529,1,3,0,-5.6],[257,1,3,0,0],[1,1,3,0,0],[265,1,3,3,0],[65588,1,4,0,-1.4000000000000004],[65537,1,3,0,-5.6],[65801,1,3,3,-5.6],[65817,1,3,3,-5.6],[65545,1,3,3,0,131353,1,3,3,-5.6],[65801,1,3,3,0,131601,1,3,0,-5.6],[65801,1,3,3,0],[65537,1,3,0,0],[268,1,4,4,-5.4,564,1,4,0,-1.4000000000000004],[65545,1,3,3,0],[65793,1,3,0,0],[65565,1,1,1,-5.4],[65821,1,1,1,-5.4],[65793,1,3,0,-5.6],[65813,1,1,0,-5.4],[65801,1,3,3,0,131097,1,3,3,-5.6],[65557,1,1,0,-5.4],[65545,1,3,3,-5.6],[4,1,4,0,-5.4,65596,1,4,4,-1.4000000000000004],[308,1,4,0,-1.4000000000000004],[65540,1,4,0,-5.4,131132,1,4,4,-1.4000000000000004],[21,1,1,0,-5.4],[277,1,1,0,-5.4],[4,1,4,0,-5.4,65588,1,4,0,-1.4000000000000004],[285,1,1,1,-5.4],[9,4,6,5,-7.34],[1,1,3,0,-7.34],[257,1,3,0,-7.34],[265,1,3,3,-7.34],[65545,1,3,3,-7.34],[65801,1,3,3,-7.34],[65548,1,4,6,-5.4,131132,1,4,7,-1.4000000000000004],[65796,1,4,0,-5.4,131644,1,4,7,-1.4000000000000004],[65804,1,4,8,-5.4,131644,1,4,7,-1.4000000000000004],[65804,1,4,8,-5.4],[65793,1,3,0,-7.34],[131132,1,4,7,-1.4000000000000004],[131388,1,4,7,-1.4000000000000004],[65537,1,3,0,-7.34],[65596,1,4,7,-1.4000000000000004],[65852,1,4,7,-1.4000000000000004],[264,1,7,9,0],[1,5,8,0,-8.22],[257,5,8,0,-8.22],[65800,1,7,9,0],[65545,5,8,10,-8.22],[65801,5,8,10,-8.22],[4,1,4,0,-5.4,65596,1,4,7,-1.4000000000000004],[66108,1,4,7,-1.4000000000000004],[65548,1,4,4,-5.4,131132,1,4,7,-1.4000000000000004],[268,1,4,4,-5.4,66108,1,4,7,-1.4000000000000004],[268,1,4,4,-5.4,65588,1,4,0,-1.4000000000000004],[65536,1,7,0,0],[65540,1,4,0,-5.4,131132,1,4,7,-1.4000000000000004],[65796,1,4,0,-5.4,131132,1,4,7,-1.4000000000000004],[65588,1,4,0,null],[65852,1,4,4,null],[65548,1,4,4,-5.4,131388,1,4,4,null],[65804,1,4,4,-5.4,131644,1,4,4,null],[65804,1,4,4,-5.4,131124,1,4,0,null],[65804,1,4,4,-5.4,131636,1,4,0,null],[65804,1,4,4,-5.4,131132,1,4,4,null],[65604,1,4,0,null],[65868,1,4,4,null],[65548,1,4,4,-5.4,131404,1,4,4,null],[65804,1,4,4,-5.4,131660,1,4,4,null],[65804,1,4,4,-5.4,131140,1,4,0,null],[65804,1,4,4,-5.4,131652,1,4,0,null],[316,1,4,7,-1.4000000000000004],[65540,1,4,0,-5.4,131404,1,4,4,null],[65796,1,4,0,-5.4,131660,1,4,4,null],[65796,1,4,0,-5.4,131140,1,4,0,null],[65796,1,4,0,-5.4,131652,1,4,0,null],[65540,1,4,0,-5.4,131380,1,4,0,-1.4000000000000004],[131404,1,4,4,null],[131660,1,4,4,null],[131140,1,4,0,null],[131396,1,4,0,null],[65537,5,8,0,-8.22],[65541,1,9,0,-5.4,131388,1,4,4,null],[65805,1,9,11,-5.4,131644,1,4,4,null],[131644,1,4,4,null],[65844,1,4,0,null],[65793,5,8,0,-8.22],[131388,1,4,4,null],[65549,1,9,11,-5.4,131388,1,4,4,null],[261,1,9,0,-5.4,66108,1,4,4,null],[66108,1,4,4,null],[265,1,3,12,-7.34],[60,1,4,7,-1.4000000000000004],[13,1,9,11,-5.4],[269,1,9,11,-5.4],[269,1,9,11,-5.4,66108,1,4,4,null],[269,1,9,11,-5.4,52,1,4,0,0.46999999999999975],[269,1,9,11,-5.4,572,1,4,4,0.46999999999999975],[269,1,9,11,-5.4,65588,1,4,0,null],[66100,1,4,0,null],[13,1,9,13,-5.4],[269,1,9,13,-5.4],[261,1,9,0,-5.4],[52,1,4,0,0.46999999999999975],[316,1,4,4,0.46999999999999975],[65801,1,3,12,-7.34],[65549,1,9,11,-5.4],[65805,1,9,11,-5.4],[65805,1,9,11,-5.4,131124,1,4,0,0.46999999999999975],[65805,1,9,11,-5.4,131644,1,4,4,0.46999999999999975],[65805,1,9,11,-5.4,131124,1,4,0,null],[65549,1,9,13,-5.4],[65805,1,9,13,-5.4],[65797,1,9,0,-5.4],[65588,1,4,0,0.46999999999999975],[65852,1,4,4,0.46999999999999975],[65792,1,7,0,0],[65541,1,9,0,-5.4,131388,1,4,4,0.46999999999999975],[66100,1,4,0,0.46999999999999975],[65805,1,9,11,-5.4,564,1,4,0,0.46999999999999975],[65805,1,9,11,-5.4,52,1,4,0,0.46999999999999975],[66108,1,4,4,0.46999999999999975],[308,1,4,0,0.46999999999999975],[65549,1,9,13,-5.4,308,1,4,0,0.46999999999999975],[65805,1,9,13,-5.4,564,1,4,0,0.46999999999999975],[65797,1,9,0,-5.4,564,1,4,0,0.46999999999999975],[65805,1,9,11,-5.4,572,1,4,4,0.46999999999999975],[65549,1,9,13,-5.4,131388,1,4,4,0.46999999999999975],[65805,1,9,13,-5.4,131644,1,4,4,0.46999999999999975],[65797,1,9,0,-5.4,131644,1,4,4,0.46999999999999975],[572,1,4,4,0.46999999999999975],[0,1,7,0,0],[256,1,7,0,0],[65805,1,9,11,-5.4,131132,1,4,4,0.46999999999999975],[65553,1,3,0,null],[65817,1,3,3,null],[65809,1,3,0,null],[261,1,9,0,-5.4,66108,1,4,4,0.46999999999999975],[131644,1,4,4,0.46999999999999975],[131388,1,4,4,0.46999999999999975],[9,1,3,3,-7.34],[265,1,3,3,0,65553,1,3,0,null],[265,1,3,3,0,66073,1,3,3,null],[265,1,3,3,0,66065,1,3,0,null],[65541,1,9,0,-5.4],[65801,1,3,3,0,131089,1,3,0,null],[65801,1,3,3,0,131609,1,3,3,null],[65801,1,3,3,0,131601,1,3,0,null],[269,1,9,11,-5.4,65588,1,4,0,0.46999999999999975],[269,1,9,11,-5.4,66108,1,4,4,0.46999999999999975],[65805,1,9,11,-5.4,131636,1,4,0,0.46999999999999975],[65549,1,9,11,-5.4,131388,1,4,4,0.46999999999999975],[65596,1,4,4,0.46999999999999975],[1,6,10,0,-7.34],[65549,1,9,11,null,131388,1,4,4,0.46999999999999975],[65805,1,9,11,null,131644,1,4,4,0.46999999999999975],[65805,1,9,11,null,131636,1,4,0,0.46999999999999975],[65537,6,10,0,-7.34],[65801,1,3,3,0,131089,1,3,0,null,41,1,3,14,-7.34],[65801,1,3,3,0,131609,1,3,3,null,1065,1,3,14,-7.34],[65801,1,3,3,0,131601,1,3,0,null,1057,1,3,0,-7.34],[131132,1,4,4,0.46999999999999975],[65549,1,9,11,null],[65805,1,9,11,null],[65844,1,4,0,0.46999999999999975],[65801,1,3,3,0,131089,1,3,0,null,262177,1,3,0,-7.34],[65801,1,3,3,0,131609,1,3,3,null,263209,1,3,14,-7.34],[131089,1,3,0,null,262177,1,3,0,-7.34],[131353,1,3,3,null,262697,1,3,14,-7.34],[131345,1,3,0,null],[273,1,3,0,-7.34],[289,1,3,0,-7.34],[65553,1,3,0,null,131369,1,3,14,-7.34],[65817,1,3,3,null,131625,1,3,14,-7.34],[65809,1,3,0,null,553,1,3,14,-7.34],[545,1,3,0,-7.34],[65545,1,3,14,-7.34],[65817,1,3,14,-7.34],[65833,1,3,14,-7.34],[65537,1,3,0,null,131369,1,3,14,-7.34],[65801,1,3,3,null,131625,1,3,14,-7.34],[65793,1,3,0,null,131625,1,3,14,-7.34],[66089,1,3,14,-7.34],[65544,1,7,9,0],[65549,1,9,11,null,316,1,4,4,0.46999999999999975],[65805,1,9,11,null,572,1,4,4,0.46999999999999975],[65801,1,3,14,-7.34],[9,1,3,14,-7.34],[265,1,3,14,-7.34],[65549,1,9,11,-4.2,131388,1,4,4,0.46999999999999975],[65805,1,9,11,-4.2,131644,1,4,4,0.46999999999999975],[65805,1,9,11,-4.2,131636,1,4,0,0.46999999999999975],[65805,1,9,11,-4.2],[5,1,9,0,-4.2],[261,1,9,0,-4.2],[261,1,9,0,-4.2,65588,1,4,0,0.46999999999999975],[261,1,9,0,-4.2,66108,1,4,4,0.46999999999999975],[269,1,9,11,-4.2,66108,1,4,4,0.46999999999999975],[269,1,9,11,-4.2],[65553,1,3,0,null,131113,1,3,14,-7.34],[65809,1,3,0,null,131617,1,3,0,-7.34],[8,1,7,9,0,65821,1,1,1,-5.4],[264,1,7,9,0,66077,1,1,1,-5.4],[66077,1,1,1,-5.4],[65549,1,9,11,-4.2],[65805,1,9,11,-4.2,131124,1,4,0,0.46999999999999975],[65797,1,9,0,-4.2],[65553,1,3,0,null,131105,1,3,0,-7.34],[65544,1,7,9,0,131357,1,1,1,-5.4],[65800,1,7,9,0,131613,1,1,1,-5.4],[65541,1,9,0,-4.2,131388,1,4,4,0.46999999999999975],[65800,1,7,9,0,131093,1,1,0,-5.4],[65800,1,7,9,0,131605,1,1,0,-5.4],[65537,1,3,0,null,131105,1,3,0,-7.34],[65801,1,3,3,null,131617,1,3,0,-7.34],[65793,1,3,0,null,545,1,3,0,-7.34],[65805,1,9,11,-4.2,572,1,4,4,0.46999999999999975],[65797,1,9,0,-4.2,572,1,4,4,0.46999999999999975],[264,1,7,9,0,65565,1,1,1,-5.4],[0,1,7,0,0,65821,1,1,1,-5.4],[256,1,7,0,0,66077,1,1,1,-5.4],[65800,1,7,9,0,131101,1,1,1,-5.4],[131613,1,1,1,-5.4],[131357,1,1,1,-5.4],[65536,1,7,0,0,131357,1,1,1,-5.4],[65792,1,7,0,0,131093,1,1,0,-5.4],[65792,1,7,0,0,131613,1,1,1,-5.4],[65792,1,7,0,0,131605,1,1,0,-5.4],[65541,1,9,0,-4.2,131380,1,4,0,0.46999999999999975],[131093,1,1,0,-5.4],[131349,1,1,0,-5.4],[65541,1,9,0,-4.2],[65800,1,7,9,0,533,1,1,0,-5.4],[65800,1,7,9,0,21,1,1,0,-5.4],[65538,1,11,0,-4.2],[65802,1,11,15,-4.2],[65800,1,7,9,0,541,1,1,1,-5.4],[65792,1,7,0,0,541,1,1,1,-5.4],[541,1,1,1,-5.4],[65536,1,7,0,0,285,1,1,1,-5.4],[2,1,11,0,-4.2],[266,1,11,15,-4.2],[258,1,11,0,-4.2],[2,7,12,0,-4.2],[266,7,12,16,-4.2],[65794,1,11,0,-4.2],[65538,7,12,0,-4.2],[65802,7,12,16,-4.2],[0,8,13,0,0,65821,1,1,1,-5.4],[65546,7,12,16,-4.2],[0,1,7,0,0,65565,1,1,1,-5.4],[65544,8,13,17,0,131357,1,1,1,-5.4],[256,8,13,0,0,66077,1,1,1,-5.4],[65544,1,7,9,0,131101,1,1,1,-5.4],[65536,8,13,0,0,131357,1,1,1,-5.4],[65792,8,13,0,0,131613,1,1,1,-5.4],[65546,1,11,15,-4.2],[8,1,7,9,0],[8,1,7,18,0],[264,1,7,18,0],[65544,1,7,18,0],[65800,1,7,18,0],[65547,1,14,19,-7.34],[65803,1,14,19,-7.34],[65795,1,14,0,-7.34],[3,1,14,0,-7.34],[267,1,14,19,-7.34],[11,1,14,19,-7.34],[11,9,15,20,-7.34],[267,9,15,20,-7.34],[65539,1,14,0,-7.34],[65547,9,15,20,-7.34],[65803,9,15,20,-7.34],[264,1,7,18,0,66077,1,1,1,-5.4],[264,1,7,18,0,66069,1,1,0,-5.4],[65544,1,7,18,0,131357,1,1,1,-5.4],[65800,1,7,18,0,131613,1,1,1,-5.4],[65800,1,7,18,0,131605,1,1,0,-5.4],[65795,9,15,0,-7.34],[65800,1,7,9,0,29,1,1,1,-5.4],[65800,1,7,18,0,541,1,1,1,-5.4],[131101,1,1,1,-5.4],[259,1,14,0,-7.34],[264,1,7,9,0,66069,1,1,0,-5.4],[65536,1,7,0,0,131349,1,1,0,-5.4],[65792,1,7,0,0,131101,1,1,1,-5.4],[533,1,1,0,-5.4],[65536,1,7,0,null],[65800,1,7,9,null],[10,1,11,15,-4.2],[65536,1,7,0,0,131101,1,1,1,-5.4],[256,1,7,0,0,65565,1,1,1,-5.4],[65792,1,7,0,null],[65544,1,7,9,null],[0,1,7,0,null],[256,1,7,0,null],[65536,1,7,0,1.05],[65800,1,7,9,1.05],[65792,1,7,0,1.05],[65546,1,11,15,null],[65802,1,11,15,null],[65544,1,7,9,1.05],[0,1,7,0,1.05],[256,1,7,0,1.05],[264,1,7,9,1.05],[8,1,7,9,1.05,65565,1,1,1,-5.4],[264,1,7,9,1.05,66077,1,1,1,-5.4],[0,1,7,0,1.05,65821,1,1,1,-5.4],[264,1,7,9,1.05,65565,1,1,1,-5.4],[264,1,7,9,1.05,66069,1,1,0,-5.4],[264,1,7,9,1.05,65557,1,1,0,-5.4],[65544,1,7,9,1.05,131357,1,1,1,-5.4],[65800,1,7,9,1.05,131613,1,1,1,-5.4],[65536,1,7,0,1.05,131357,1,1,1,-5.4],[65800,1,7,9,1.05,131101,1,1,1,-5.4],[65800,1,7,9,1.05,131605,1,1,0,-5.4],[65800,1,7,9,1.05,131093,1,1,0,-5.4],[10,1,11,21,-5],[266,1,11,21,-5],[258,1,11,0,-5],[10,1,11,15,-5],[266,1,11,15,-5],[65792,1,7,0,1.05,131613,1,1,1,-5.4],[65800,1,7,9,1.05,21,1,1,0,-5.4],[256,1,7,0,1.05,66077,1,1,1,-5.4],[18,1,11,0,null],[274,1,11,0,null],[65538,1,11,0,-4.2,282,1,11,15,null],[65546,1,11,21,-5],[65802,1,11,21,-5],[65794,1,11,0,-5],[65546,1,11,15,-5],[65802,1,11,15,-5],[35,1,14,0,-3.34],[291,1,14,0,-3.34],[3,1,14,0,-7.34,291,1,14,0,-3.34],[259,1,14,0,-7.34,547,1,14,0,-3.34],[65803,1,14,19,-7.34,547,1,14,0,-3.34],[259,1,14,0,-7.34,35,1,14,0,-3.34],[267,1,14,19,-7.34,547,1,14,0,-3.34],[547,1,14,0,-3.34],[3,1,14,0,null],[259,1,14,0,null],[65536,1,7,0,1.05,285,1,1,1,-5.4],[65800,1,7,9,1.05,541,1,1,1,-5.4],[65562,1,11,15,null],[65818,1,11,15,null],[65538,1,11,0,-4.2,131354,1,11,15,null],[65794,1,11,0,-4.2,538,1,11,15,null],[538,1,11,15,null],[2,1,11,0,null],[65538,1,11,0,-5],[65579,1,14,19,-3.34],[65835,1,14,19,-3.34],[65547,1,14,19,-7.34,131371,1,14,19,-3.34],[65803,1,14,19,-7.34,131627,1,14,19,-3.34],[65803,1,14,19,-7.34,131107,1,14,0,-3.34],[65571,1,14,0,-3.34],[65539,1,14,0,-7.34,131371,1,14,19,-3.34],[66091,1,14,19,-3.34],[65547,1,14,19,null],[65803,1,14,19,null],[65794,1,11,0,-4.2,131610,1,11,15,null],[66074,1,11,15,null],[65810,1,11,0,null],[65538,1,11,0,null],[259,1,14,0,-7.34,66091,1,14,19,-3.34],[65803,1,14,19,-7.34,131619,1,14,0,-3.34],[266,1,11,15,null],[258,1,11,0,null],[267,1,14,19,-7.34,66091,1,14,19,-3.34],[267,1,14,19,null],[65827,1,14,0,-3.34],[11,1,14,19,null],[65794,1,11,0,null],[65539,1,14,0,-7.34,131107,1,14,0,-3.34],[65803,1,14,19,-7.34,555,1,14,22,-3.34],[256,1,7,0,1.05,65557,1,1,0,-5.4],[65794,1,11,0,-4.2,131090,1,11,0,null],[65803,1,14,19,-7.34,555,1,14,19,-3.34],[65803,1,14,19,-7.34,131627,1,14,23,-3.34],[65795,1,14,0,-7.34,131619,1,14,0,-3.34],[65547,1,14,19,-7.34,131115,1,14,19,-3.34],[65794,1,11,0,-4.2,131602,1,11,0,null],[66066,1,11,0,null],[65795,1,14,0,-7.34,547,1,14,0,-3.34],[65795,1,14,0,-7.34,131627,1,14,19,-3.34],[131627,1,14,19,-3.34],[299,1,14,19,-3.34],[65800,1,7,9,null,131093,1,1,0,-5.4],[65800,1,7,9,null,131613,1,1,1,-5.4],[65544,1,7,9,null,131357,1,1,1,-5.4],[65800,1,7,9,null,131605,1,1,0,-5.4],[65792,1,7,0,null,131605,1,1,0,-5.4],[66069,1,1,0,-5.4],[65536,1,7,0,null,131357,1,1,1,-5.4],[65800,1,7,9,null,533,1,1,0,-5.4],[65800,1,7,9,null,21,1,1,0,-5.4],[3,10,16,0,-7.34,35,11,17,0,-3.34],[259,10,16,0,-7.34,547,11,17,0,-3.34],[3,12,18,0,-7.34,35,13,19,0,-3.34],[259,12,18,0,-7.34,547,13,19,0,-3.34],[8,1,7,9,null],[65536,1,7,0,null,131349,1,1,0,-5.4],[65800,1,7,9,null,29,1,1,1,-5.4],[65800,1,7,9,null,541,1,1,1,-5.4],[267,10,16,24,-7.34,555,11,17,25,-3.34],[65803,10,16,24,-7.34,131627,11,17,25,-3.34],[11,1,14,19,-7.34,43,1,14,19,-3.34],[267,1,14,19,-7.34,555,1,14,19,-3.34],[65547,12,18,26,-7.34,131115,13,19,27,-3.34],[65803,12,18,26,-7.34,131627,13,19,27,-3.34],[267,12,18,26,-7.34,555,13,19,27,-3.34],[65800,1,7,9,null,131101,1,1,1,-5.4],[65539,1,14,0,-7.34,131115,1,14,19,-3.34],[65547,10,16,24,-7.34,131115,11,17,25,-3.34],[65795,10,16,0,-7.34,131619,11,17,0,-3.34],[3,1,14,0,-7.34,35,1,14,0,-3.34],[65539,12,18,0,-7.34,131107,13,19,0,-3.34],[65795,1,14,0,null],[65539,1,14,0,null],[65544,1,7,9,null,131093,1,1,0,-5.4],[65792,1,7,0,null,131613,1,1,1,-5.4],[65794,1,11,0,-4.2,18,1,11,0,null],[0,1,7,0,1.65],[264,1,7,9,1.65,65557,1,1,0,-5.4],[264,1,7,9,1.65,66077,1,1,1,-5.4],[264,1,7,9,1.65],[256,1,7,0,1.65],[65554,1,11,0,null],[282,1,11,28,null],[65538,1,11,0,-4.2,282,1,11,28,null],[65794,1,11,0,-4.2,538,1,11,28,null],[65536,1,7,0,1.65],[65800,1,7,9,1.65],[65800,1,7,9,1.65,131093,1,1,0,-5.4],[65800,1,7,9,1.65,131613,1,1,1,-5.4],[65792,1,7,0,1.65,131613,1,1,1,-5.4],[65800,1,7,9,1.65,131101,1,1,1,-5.4],[65800,1,7,9,1.65,131605,1,1,0,-5.4],[65562,1,11,28,null],[65538,1,11,0,-4.2,131354,1,11,28,null],[65794,1,11,0,-4.2,131610,1,11,28,null],[65544,1,7,9,1.65],[65792,1,7,0,1.65,131093,1,1,0,-5.4],[131371,1,14,19,-3.34],[65536,1,7,0,null,131093,1,1,0,-5.4],[8,1,7,9,1.65,65813,1,1,0,-5.4],[65792,1,7,0,1.65],[65544,1,7,9,1.65,131357,1,1,1,-5.4],[18,14,20,0,null],[131346,1,11,0,null],[65538,1,11,0,-4.2,131346,1,11,0,null],[29,1,1,1,-5.4],[65544,1,7,9,1.65,131349,1,1,0,-5.4],[65536,1,7,0,1.65,131357,1,1,1,-5.4],[131115,1,14,19,-3.34],[65562,1,11,15,0],[65818,1,11,15,0],[274,1,11,0,0],[65800,1,7,9,1.65,541,1,1,1,-5.4],[65544,1,7,9,1.65,285,1,1,1,-5.4],[65792,1,7,0,1.65,541,1,1,1,-5.4],[18,1,11,0,0],[282,1,11,15,0],[65538,1,11,0,-4.2,274,1,11,0,0],[65802,1,11,15,-4.2,530,1,11,0,0],[65802,1,11,15,-4.2,18,1,11,0,0],[530,1,11,0,0],[2,1,11,0,-5],[65803,1,14,19,-7.34,131115,1,14,19,-3.34],[0,1,7,0,1.65,65821,1,1,1,-5.4],[65538,1,11,0,-4.2,131354,1,11,15,0],[65802,1,11,15,-4.2,131610,1,11,15,0],[65802,1,11,15,-4.2,131098,1,11,15,0],[258,1,11,0,-4.2,66074,1,11,15,0],[66074,1,11,15,0],[65810,1,11,0,0],[131354,1,11,15,0],[65546,1,11,15,-4.2,131354,1,11,15,0],[65794,1,11,0,-4.2,131610,1,11,15,0],[34,1,11,0,0],[10,1,11,15,-4.2,298,1,11,15,0],[266,1,11,15,-4.2,554,1,11,15,0],[65802,1,11,15,-4.2,554,1,11,15,0],[258,1,11,0,-4.2,546,1,11,0,0],[65578,1,11,15,0],[65834,1,11,15,0],[65826,1,11,0,0],[65539,10,16,0,-7.34,131107,11,17,0,-3.34],[8,1,7,9,1.65,65821,1,1,1,-5.4],[256,1,7,0,1.65,66077,1,1,1,-5.4],[131610,1,11,15,0],[65546,1,11,15,-4.2,131370,1,11,15,0],[65802,1,11,15,-4.2,131626,1,11,15,0],[266,1,11,15,0],[266,1,11,15,-4.2,66090,1,11,15,0],[258,1,11,0,-4.2,66082,1,11,0,0],[65802,1,11,15,-4.2,538,1,11,15,0],[65802,1,11,15,0],[65794,1,11,0,-4.2,131618,1,11,0,0],[11,1,14,19,-7.34,65579,1,14,19,-3.34],[65554,1,11,0,0],[65802,1,11,15,-4.2,131114,1,11,15,0],[65546,1,11,15,-4.2,131090,1,11,0,0],[259,1,14,0,-7.34,555,1,14,19,-3.34],[555,1,14,19,-3.34],[65544,1,7,29,null,131357,1,1,1,-5.4],[256,1,7,0,null,66077,1,1,1,-5.4],[256,1,7,0,null,66069,1,1,0,-5.4],[264,1,7,29,null],[65546,1,11,15,0],[65803,1,14,19,-7.34,35,1,14,0,-3.34],[65800,1,7,29,null,131613,1,1,1,-5.4],[65800,1,7,29,null,131605,1,1,0,-5.4],[65800,1,7,29,null],[65547,1,14,19,-7.34,299,1,14,19,-3.34],[65547,1,14,19,-7.34,291,1,14,0,-3.34],[0,1,7,0,1.65,65557,1,1,0,-5.4],[256,1,7,0,1.65,65565,1,1,1,-5.4],[8,1,7,9,1.65,65557,1,1,0,-5.4],[65544,1,7,9,1.65,131093,1,1,0,-5.4],[264,1,7,9,1.65,66069,1,1,0,-5.4],[66083,1,14,0,-3.34],[65536,1,7,0,1.65,131093,1,1,0,-5.4],[8,1,7,9,1.65],[131363,1,14,0,-3.34],[65795,1,14,0,-7.34,131107,1,14,0,-3.34],[65800,1,7,9,1.65,21,1,1,0,-5.4],[3,1,14,0,-7.34,65835,1,14,19,-3.34],[5,1,1,0,null],[65797,1,1,0,null],[65549,1,1,1,-5],[65805,1,1,1,-5],[269,1,1,1,-5],[261,1,1,0,-5],[65547,1,14,19,-7.34,131363,1,14,0,-3.34],[261,1,1,0,null],[267,1,14,19,-7.34,66083,1,14,0,-3.34],[259,1,14,0,-7.34,66083,1,14,0,-3.34],[13,1,1,1,null],[65549,1,1,1,null],[65547,1,14,19,-7.34,131107,1,14,0,-3.34],[65541,1,1,0,-5],[65797,1,1,0,-5],[65803,1,14,19,-7.34,43,1,14,19,-3.34],[11,15,21,30,-7.34,43,16,22,31,-3.34],[11,17,23,32,-7.34,43,18,24,33,-3.34],[65547,15,21,30,-7.34,131115,16,22,31,-3.34],[259,15,21,0,-7.34,547,16,22,0,-3.34],[3,17,23,0,-7.34,35,18,24,0,-3.34],[65803,17,23,32,-7.34,131627,18,24,33,-3.34],[65547,1,14,19,-7.34,43,1,14,19,-3.34],[65803,15,21,30,-7.34,131627,16,22,31,-3.34],[65547,17,23,32,-7.34,131115,18,24,33,-3.34],[13,1,1,1,-5],[65547,1,14,19,-3.34],[65547,1,14,19,null,131371,1,14,19,-3.34],[65803,1,14,19,null,131627,1,14,19,-3.34],[65803,1,14,19,-3.34],[3,19,25,0,-7.34,35,18,24,0,-3.34],[131627,18,24,33,-3.34],[131371,18,24,33,-3.34],[65547,1,14,19,null,131115,1,14,19,-3.34],[65795,1,14,0,null,131627,1,14,19,-3.34],[3,20,26,0,-7.34,35,18,24,0,-3.34],[65835,18,24,33,-3.34],[65803,20,26,34,-7.34,131627,18,24,33,-3.34],[66091,18,24,33,-3.34],[65549,1,1,1,-7.34],[65805,1,1,1,-7.34],[5,1,1,0,-5],[5,1,1,0,-7.34],[261,1,1,0,-7.34],[65803,1,14,19,null,131115,1,14,19,-3.34],[267,15,21,30,-7.34,555,16,22,31,-3.34],[11,20,26,34,-7.34,43,18,24,33,-3.34],[259,1,14,0,-3.34],[13,1,1,1,-7.34],[269,1,1,1,-7.34],[65803,1,14,19,null,131107,1,14,0,-3.34],[267,20,26,34,-7.34,555,18,24,33,-3.34],[267,20,26,34,-7.34,66091,18,24,33,-3.34],[259,20,26,0,-7.34,66091,18,24,33,-3.34],[65541,1,1,0,-7.34],[65547,1,14,19,-6.14],[65803,1,14,19,-6.14],[65803,1,14,19,-6.14,131115,1,14,19,-3.34],[259,1,14,0,-6.14,66091,1,14,19,-3.34],[3,1,14,0,-6.14,35,1,14,0,-3.34],[65803,1,14,19,-6.14,131627,1,14,19,-3.34],[3,1,14,0,-6.14],[259,1,14,0,-6.14],[267,1,14,19,-6.14],[259,1,14,0,-6.14,35,1,14,0,-3.34],[259,1,14,0,-6.14,547,1,14,0,-3.34],[3,1,14,0,-6.14,291,1,14,0,-3.34],[267,1,14,19,-6.14,66091,1,14,19,-3.34],[259,1,14,0,null,66091,1,14,19,-3.34],[65795,1,14,0,-6.14,131627,1,14,19,-3.34],[65539,1,14,0,-6.14,131371,1,14,19,-3.34],[65547,1,14,19,-6.14,35,1,14,0,-3.34],[65803,1,14,19,-6.14,547,1,14,0,-3.34],[65803,1,14,19,-6.14,555,1,14,19,-3.34],[65547,1,14,19,-6.14,131115,1,14,19,-3.34],[65539,1,14,0,-6.14,131115,1,14,19,-3.34],[65547,1,14,19,-6.14,131371,1,14,19,-3.34],[65539,1,14,0,-6.14],[65797,1,1,0,-7.34],[65795,1,14,0,-6.14],[65795,1,14,0,-6.14,131115,1,14,19,-3.34]],\"runs\":[0,1294,1,1,2,5,0,11,1,1,2,26,3,22,2,17,0,11,4,1,5,11,0,11,1,1,6,34,7,46,6,34,8,1,0,11,9,1,8,34,10,1,0,10,11,1,8,28,10,1,0,10,11,1,8,12,0,11,9,1,8,1,10,1,0,67,12,1,13,5,0,11,12,1,13,25,14,1,0,22,15,1,13,16,0,11,16,1,17,11,0,11,12,1,18,34,19,46,18,34,20,1,0,11,21,1,20,34,22,1,0,10,23,1,20,28,22,1,0,10,23,1,20,12,0,11,21,1,20,1,22,1,0,67,12,1,13,5,0,11,12,1,13,25,14,1,0,22,15,1,13,16,0,11,16,1,17,11,0,11,12,1,18,34,19,46,18,34,20,1,0,11,23,1,22,14,20,20,22,1,0,10,23,1,20,20,22,9,0,10,23,1,22,5,20,7,0,11,21,1,20,1,22,1,0,67,12,1,13,5,0,11,12,1,13,25,14,1,0,22,15,1,13,16,0,11,16,1,17,11,0,11,12,1,18,34,19,46,18,34,20,1,0,26,21,1,20,19,22,1,0,10,23,1,20,19,22,1,0,25,23,1,20,6,0,11,21,1,20,1,22,1,0,67,12,1,13,5,0,11,12,1,13,25,14,1,0,22,15,1,13,16,0,11,16,1,17,11,0,11,12,1,18,34,19,46,18,34,20,1,0,26,21,1,20,19,22,1,0,10,23,1,20,19,0,26,23,1,20,6,0,11,21,1,20,1,22,1,0,67,12,1,13,5,0,11,12,1,13,25,14,1,0,22,15,1,13,16,0,34,12,1,18,34,19,46,18,34,20,1,0,26,21,1,20,19,22,1,0,10,23,1,20,19,0,26,23,1,20,6,0,11,21,1,20,1,22,1,0,67,12,1,13,5,0,11,12,1,13,25,14,1,0,22,15,1,13,16,0,34,12,1,18,34,19,46,18,34,20,1,0,26,21,1,20,11,22,9,0,10,23,1,20,19,0,26,23,1,20,6,0,11,21,1,20,1,22,1,0,67,12,1,13,5,0,11,12,1,13,25,14,1,0,22,15,1,13,16,0,34,12,1,18,34,19,46,18,34,20,1,0,26,21,1,20,10,0,20,23,1,20,19,0,26,23,1,20,6,0,11,21,1,20,1,22,1,0,67,12,1,13,5,2,1,0,9,24,1,13,26,14,1,0,22,15,1,13,16,3,1,0,32,24,1,13,1,18,34,19,46,18,34,20,1,10,1,0,25,21,1,20,10,0,10,11,1,0,8,11,1,20,20,0,26,23,1,20,6,10,1,0,9,9,1,20,2,22,1,0,67,12,1,13,6,2,9,13,27,14,1,0,22,15,1,13,17,2,4,3,1,0,26,1,1,13,2,18,34,19,46,18,34,20,2,8,3,10,1,0,21,21,1,20,10,0,10,21,1,8,8,20,21,0,26,23,1,20,7,8,9,20,3,22,1,0,67,12,1,13,42,14,1,0,22,15,1,13,21,14,1,0,26,12,1,13,2,18,34,19,46,18,34,20,5,22,1,0,21,21,1,20,10,0,10,21,1,20,29,0,26,23,1,20,19,22,1,0,67,12,1,13,42,14,1,0,22,15,1,13,21,14,1,0,26,12,1,13,2,18,34,19,46,18,34,20,5,22,1,0,21,21,1,20,10,0,10,21,1,20,29,0,26,23,1,20,19,22,1,0,67,12,1,13,43,2,22,13,22,14,1,0,26,12,1,13,2,18,34,19,46,18,34,20,5,22,1,0,21,21,1,20,10,0,10,21,1,20,29,0,26,23,1,20,19,22,1,0,67,12,1,13,87,14,1,0,26,12,1,13,2,18,34,19,46,18,34,20,6,10,21,20,11,0,10,21,1,20,29,0,26,23,1,20,19,22,1,0,67,12,1,13,87,14,1,0,26,12,1,13,2,18,34,19,46,18,34,20,38,0,10,21,1,20,29,10,1,0,25,23,1,20,19,22,1,0,67,12,1,13,87,14,1,0,26,12,1,13,2,18,34,19,46,18,34,20,38,0,10,21,1,20,30,10,25,20,20,22,1,0,67,12,1,13,87,14,1,0,26,12,1,13,2,18,34,19,46,18,34,20,38,8,10,20,76,22,1,0,67,12,1,13,88,3,1,0,24,24,1,13,3,18,34,19,46,18,34,20,124,22,1,0,67,12,1,13,89,2,24,13,4,18,34,19,46,18,34,20,124,22,1,0,67,12,1,13,117,18,34,19,46,18,34,20,124,22,1,0,67,12,1,13,117,18,34,19,46,18,34,20,124,22,1,0,67,12,1,13,117,18,34,19,46,18,34,20,124,22,1,0,67,12,1,13,117,18,34,19,46,18,34,20,124,22,1,0,67,12,1,13,117,18,34,19,46,18,34,20,124,22,1,0,67,12,1,13,117,18,34,19,46,18,34,20,124,22,1,0,67,12,1,13,117,18,34,19,46,18,34,20,124,22,1,0,67,12,1,13,117,18,34,19,46,18,34,20,124,22,1,0,67,12,1,13,117,18,34,19,46,18,34,20,124,22,1,0,67,12,1,13,117,18,34,19,46,18,34,20,124,22,1,0,67,12,1,13,117,18,34,19,46,18,34,20,124,22,1,0,67,12,1,13,117,18,34,19,46,18,34,20,124,22,1,0,67,12,1,13,117,18,34,19,46,18,34,20,124,22,1,0,67,12,1,13,4,14,1,0,18,15,1,13,93,18,34,19,46,18,34,20,124,22,1,0,67,12,1,13,4,0,20,12,1,13,92,18,34,19,46,18,34,20,124,22,1,0,67,12,1,13,4,0,20,12,1,13,36,14,19,13,37,18,34,19,46,18,34,20,124,22,1,0,67,12,1,13,4,0,20,12,1,13,35,14,1,0,20,12,1,13,35,18,34,19,46,18,34,20,100,22,1,0,17,23,1,20,5,22,1,0,67,12,1,13,4,0,20,12,1,13,35,0,21,12,1,13,35,18,34,19,46,18,34,20,21,22,1,0,9,23,1,20,68,0,19,21,1,20,4,22,1,0,67,12,1,13,4,0,20,12,1,13,35,0,21,12,1,13,35,18,34,19,46,18,34,20,21,0,11,21,1,20,67,0,19,21,1,20,4,22,1,0,67,12,1,13,4,0,20,12,1,13,35,0,21,12,1,13,35,18,34,19,46,18,34,20,21,0,11,21,1,20,67,0,19,21,1,20,4,22,1,0,67,12,1,13,4,0,20,12,1,13,35,0,21,12,1,13,35,18,34,19,46,18,34,20,21,0,11,21,1,20,67,0,19,21,1,20,4,22,1,0,67,12,1,13,4,0,20,12,1,13,35,0,21,12,1,13,35,18,34,19,46,18,34,20,21,0,11,21,1,20,67,0,19,21,1,20,4,22,1,0,67,12,1,13,4,0,20,12,1,13,35,0,21,12,1,13,35,18,34,19,46,18,34,20,21,0,11,21,1,20,67,0,19,21,1,20,4,22,1,0,67,12,1,13,4,0,20,12,1,13,35,0,21,12,1,13,35,18,34,19,46,18,34,20,21,0,11,21,1,20,67,0,19,21,1,20,4,22,1,0,67,12,1,13,4,3,1,0,18,24,1,13,36,0,21,12,1,13,35,18,34,19,46,18,34,20,21,0,11,21,1,20,67,0,19,21,1,20,4,22,1,0,67,12,1,13,5,2,18,13,37,0,21,12,1,13,35,18,34,19,46,18,34,20,21,0,11,21,1,20,67,0,19,21,1,20,4,22,1,0,67,12,1,13,60,3,1,0,20,12,1,13,35,18,34,19,46,18,34,20,21,0,11,21,1,20,67,8,1,10,18,20,5,22,1,0,95,12,1,13,13,0,110,25,1,19,44,26,1,0,95,23,1,20,11,22,1,0,147,12,1,13,11,0,112,25,1,19,42,26,1,0,97,21,1,20,9,22,1,0,147,27,1,28,12,29,1,0,111,30,1,31,42,32,1,0,97,33,1,34,9,35,1,0,129,27,1,29,17,28,14,29,12,0,99,30,1,31,42,32,1,0,96,36,1,34,11,37,1,0,128,38,1,28,42,39,1,0,99,30,1,31,42,32,1,0,60,40,1,41,3,42,1,43,31,44,13,45,1,0,3,46,1,47,2,48,1,49,1,41,20,42,1,43,3,49,1,41,13,0,81,38,1,28,42,39,1,0,99,30,1,31,42,32,1,0,60,50,1,51,3,52,1,53,44,54,1,0,3,33,1,34,2,55,1,56,1,51,20,52,1,53,3,56,1,51,13,0,81,38,1,28,42,39,1,0,99,30,1,31,42,32,1,0,60,50,1,51,2,57,1,53,45,54,1,0,3,33,1,34,2,58,1,56,1,51,20,52,1,53,3,56,1,51,13,0,81,59,1,39,1,28,41,39,1,0,5,60,1,61,5,62,1,63,5,64,2,65,1,0,79,30,1,31,42,32,1,0,60,66,1,67,2,53,46,54,1,0,3,68,1,44,2,53,1,56,1,51,6,69,1,0,13,33,1,34,1,58,1,53,1,56,1,51,13,0,84,38,1,28,39,39,1,0,5,70,1,71,5,72,1,73,5,74,2,75,1,0,79,30,1,31,42,32,1,0,60,76,1,53,49,45,2,43,1,53,4,56,1,51,6,0,14,33,1,34,1,55,1,53,1,56,1,51,13,0,84,38,1,28,39,39,1,0,3,60,1,61,1,71,6,72,1,73,5,77,1,78,1,79,1,0,79,30,1,31,42,32,1,0,60,76,1,53,56,67,5,80,1,47,15,34,4,50,1,51,13,0,84,38,1,28,39,39,1,0,3,70,1,71,6,81,1,73,8,82,1,0,79,30,1,31,42,32,1,0,60,83,1,84,6,85,1,86,1,34,8,35,1,87,1,88,15,53,28,34,20,89,1,90,13,0,84,38,1,28,39,39,1,0,2,91,1,92,1,93,6,73,9,82,1,0,79,30,1,31,42,32,1,0,60,50,1,51,5,69,1,0,2,86,1,34,6,35,1,0,2,86,1,34,9,35,5,58,1,53,27,34,20,58,1,53,13,0,84,38,1,28,39,39,1,0,2,94,1,95,1,73,15,82,1,0,79,30,1,31,42,32,1,0,60,96,1,97,5,98,1,0,2,99,1,97,6,0,4,33,1,34,3,35,5,0,5,76,1,53,27,34,20,58,1,53,13,0,84,38,1,28,39,39,1,0,2,94,1,95,1,73,15,82,1,0,79,30,1,31,42,32,1,0,60,96,1,97,5,98,1,0,2,99,1,97,6,0,4,33,1,34,2,35,1,0,10,76,1,53,27,34,20,58,1,53,13,0,84,38,1,28,39,39,1,0,2,94,1,95,1,73,5,82,1,0,2,100,1,73,6,82,1,0,79,101,1,102,43,0,60,96,1,97,5,98,1,0,2,99,1,97,6,0,4,33,1,34,2,35,1,0,10,76,1,53,27,103,1,34,18,35,1,83,1,84,6,104,1,53,6,0,84,38,1,28,39,39,1,0,2,94,1,95,1,73,5,0,4,105,1,73,5,82,1,0,49,106,1,107,22,0,7,108,1,102,42,109,1,0,7,106,1,107,22,0,30,96,1,97,5,98,1,0,2,99,1,97,6,0,4,33,1,34,2,35,1,0,10,76,1,53,12,110,3,54,1,0,1,111,1,53,10,103,1,34,16,112,1,49,1,51,7,84,1,52,1,53,5,0,84,38,1,28,39,39,1,0,2,94,1,95,1,73,5,0,4,105,1,73,5,82,1,0,49,108,1,102,7,109,9,102,4,109,1,0,9,101,1,102,41,0,9,108,1,102,20,109,1,0,30,96,1,97,5,98,1,0,2,99,1,97,6,0,4,33,1,34,2,35,1,0,6,36,1,37,2,47,1,58,1,53,11,113,1,85,3,0,3,76,1,53,1,110,1,113,1,84,5,52,1,53,1,103,1,34,15,58,1,56,1,51,8,52,1,53,2,88,3,0,84,38,1,28,39,39,1,0,2,94,1,95,1,73,5,0,4,114,1,115,5,116,1,0,49,108,1,102,6,0,11,101,1,102,2,109,1,0,9,101,1,102,3,0,8,101,1,102,29,0,9,108,1,102,20,109,1,0,30,96,1,97,5,98,1,0,2,99,1,97,6,0,4,33,1,34,2,35,1,0,6,33,1,34,3,58,1,53,8,110,1,113,1,84,1,0,7,76,1,53,1,113,1,51,6,104,1,53,2,44,15,53,1,56,1,51,8,52,1,53,1,88,1,34,3,0,84,38,1,28,39,39,1,0,2,94,1,95,1,73,5,0,4,114,1,115,5,116,1,0,49,108,1,102,6,0,11,108,1,102,2,109,1,0,9,101,1,102,3,0,8,108,1,102,29,0,9,108,1,102,20,109,1,0,30,96,1,97,5,98,1,0,2,99,1,97,6,0,4,33,1,34,2,35,1,0,6,33,1,34,3,58,1,53,8,113,1,51,2,0,7,76,1,53,1,56,1,51,6,104,1,53,18,56,1,51,8,52,1,53,1,88,1,34,3,0,84,38,1,28,24,39,9,28,6,39,1,0,2,94,1,95,1,73,5,0,4,114,1,115,5,116,1,0,49,108,1,102,6,0,11,108,1,102,2,109,1,0,9,101,1,102,3,0,8,108,1,102,29,0,9,108,1,102,20,109,1,0,30,96,1,97,5,98,1,0,2,99,1,97,6,0,4,33,1,34,2,35,1,0,6,33,1,34,3,58,1,53,8,56,1,51,2,0,7,76,1,53,1,56,1,51,6,104,1,53,18,56,1,51,8,52,1,53,1,88,1,34,3,0,84,38,1,28,7,39,1,0,8,59,1,28,6,39,1,0,9,59,1,28,5,39,1,0,2,94,1,95,1,73,5,0,4,114,1,115,5,116,1,0,49,108,1,102,6,0,11,108,1,102,2,109,1,0,9,101,1,102,3,0,8,108,1,102,29,0,9,108,1,102,20,109,1,0,30,96,1,97,5,98,1,0,2,99,1,97,6,0,4,33,1,34,2,35,1,0,6,33,1,34,3,58,1,53,8,56,1,0,136,38,1,28,7,0,10,38,1,28,5,39,1,0,9,59,1,28,5,39,1,0,2,94,1,95,1,73,5,0,4,114,1,115,5,116,1,0,49,108,1,102,6,0,11,108,1,102,2,109,1,0,9,101,1,102,3,0,8,108,1,102,29,0,9,108,1,102,4,109,12,102,4,109,1,0,30,96,1,97,5,98,1,0,2,99,1,97,6,0,4,33,1,34,2,35,1,0,6,33,1,34,3,58,1,53,8,0,137,38,1,28,7,0,10,38,1,28,5,39,1,0,9,59,1,28,5,39,1,0,2,94,1,95,1,73,5,0,4,114,1,115,5,116,1,0,49,108,1,102,6,0,11,108,1,102,2,109,1,0,9,101,1,102,3,0,8,108,1,102,29,0,9,108,1,102,4,0,12,108,1,102,3,109,1,0,30,96,1,97,5,98,1,0,2,99,1,97,6,0,4,33,1,34,2,35,1,0,6,33,1,34,3,58,1,53,8,0,137,38,1,28,7,0,10,38,1,28,5,39,1,0,9,59,1,28,5,39,1,0,2,94,1,95,1,73,5,0,4,114,1,115,5,116,1,0,49,108,1,102,6,0,11,108,1,102,2,109,1,0,9,101,1,102,3,0,8,108,1,102,29,0,9,108,1,102,4,0,12,108,1,102,3,109,1,0,30,96,1,97,5,98,1,0,2,99,1,97,6,0,4,33,1,34,2,35,1,0,6,33,1,34,3,58,1,53,8,0,137,38,1,28,7,0,10,38,1,28,5,39,1,0,9,59,1,28,5,39,1,0,2,94,1,95,1,73,5,0,4,114,1,115,5,116,1,0,49,108,1,102,6,0,11,108,1,102,2,109,1,0,9,101,1,102,3,0,8,108,1,102,29,0,9,108,1,102,4,0,12,108,1,102,3,109,1,0,30,96,1,97,5,98,1,0,2,99,1,97,6,0,4,33,1,34,2,35,1,0,6,33,1,34,3,58,1,53,8,0,3,36,1,47,5,117,1,43,26,47,7,48,1,47,2,48,1,43,6,0,84,38,1,28,7,0,10,38,1,28,5,39,1,0,9,59,1,28,5,39,1,0,2,94,1,95,1,73,5,0,4,114,1,115,5,116,1,0,49,108,1,102,6,0,11,108,1,102,2,109,1,0,9,101,1,102,3,0,8,108,1,102,29,0,9,108,1,102,4,0,12,108,1,102,3,109,1,0,30,96,1,97,5,98,1,0,2,99,1,97,6,0,4,33,1,34,2,35,1,0,6,33,1,34,3,58,1,53,8,0,3,86,1,34,5,58,1,53,26,44,1,103,2,34,4,58,1,103,2,53,7,0,84,38,1,28,7,0,10,38,1,28,5,39,1,0,9,59,1,28,5,39,1,0,2,94,1,95,1,73,5,0,4,114,1,115,5,116,1,0,49,108,1,102,6,0,11,108,1,102,2,109,1,0,9,101,1,102,3,0,8,108,1,102,29,0,9,108,1,102,4,0,12,108,1,102,3,109,1,0,30,96,1,97,6,0,2,96,1,97,6,0,4,33,1,34,2,35,1,0,6,33,1,34,3,58,1,53,5,34,3,0,3,86,1,34,5,58,1,53,29,34,4,58,1,53,9,0,84,38,1,28,7,0,10,38,1,28,5,39,1,0,9,59,1,28,5,39,1,0,2,94,1,95,1,73,5,0,4,114,1,115,5,116,1,0,49,108,1,102,6,0,11,108,1,102,2,109,1,0,9,101,1,102,3,0,8,108,1,102,29,0,9,108,1,102,4,0,12,108,1,102,3,109,1,0,30,96,1,97,6,118,2,97,7,0,6,86,1,35,1,0,6,33,1,34,3,58,1,53,4,88,1,34,3,0,3,86,1,34,5,58,1,53,29,34,4,58,1,53,9,0,84,38,1,28,7,0,10,38,1,28,5,39,1,0,9,59,1,28,5,39,1,0,2,94,1,95,1,73,5,0,4,114,1,115,5,116,1,0,49,108,1,102,6,0,11,108,1,102,2,109,1,0,9,101,1,102,3,107,1,0,7,101,1,102,29,0,9,108,1,102,4,0,12,108,1,102,3,109,1,0,30,96,1,97,15,0,7,86,1,0,6,33,1,34,3,58,1,53,4,88,1,34,3,0,3,119,1,103,4,44,1,53,28,88,2,34,4,58,1,88,2,53,7,0,84,38,1,28,7,29,1,0,8,27,1,28,7,29,9,28,6,39,1,0,2,94,1,95,1,73,5,0,4,114,1,115,5,116,1,0,49,108,1,102,6,0,11,108,1,102,2,109,1,0,9,101,1,102,4,120,7,102,30,0,9,108,1,102,4,0,12,108,1,102,3,109,1,0,30,96,1,97,15,0,7,86,1,0,6,33,1,34,3,58,1,53,4,88,1,34,3,0,3,111,1,53,32,34,7,55,1,34,2,55,1,53,6,0,84,38,1,28,8,121,8,28,22,39,2,0,2,94,1,95,1,73,5,0,4,114,1,115,5,116,1,0,49,108,1,102,6,0,11,108,1,102,2,109,1,0,9,101,1,102,41,0,9,108,1,102,4,0,12,108,1,102,3,109,1,0,63,86,1,58,1,53,4,88,1,34,2,35,1,0,3,111,1,53,7,88,1,34,15,58,1,53,8,34,10,55,1,53,6,0,83,27,1,28,38,39,1,0,4,94,1,95,1,73,5,0,4,114,1,115,5,116,1,0,49,108,1,102,6,0,11,108,1,102,2,109,1,0,9,101,1,102,41,0,9,108,1,102,4,0,12,108,1,102,3,109,1,0,64,76,1,53,5,34,1,35,1,0,4,111,1,53,7,34,16,58,1,53,8,34,10,55,1,53,6,0,81,122,1,121,1,28,6,39,1,28,32,0,5,94,1,95,1,73,5,0,4,114,1,115,5,116,1,0,49,108,1,102,6,107,11,102,3,109,1,0,9,101,1,102,41,0,9,108,1,102,4,107,12,102,4,109,1,0,64,76,1,53,5,44,1,123,1,0,4,111,1,53,7,34,1,35,15,124,1,110,8,35,8,34,2,55,1,53,6,0,81,59,1,28,6,0,3,38,1,28,30,0,5,94,1,95,1,73,5,0,4,114,1,115,5,116,1,0,49,108,1,102,20,109,1,0,9,101,1,102,41,0,9,108,1,102,20,109,1,0,63,125,1,53,8,45,1,0,3,111,1,53,7,35,1,0,15,126,1,85,8,0,9,33,1,55,1,53,6,0,82,127,1,74,5,0,3,38,1,28,30,29,1,0,4,94,1,128,1,129,5,0,4,114,1,115,5,116,1,0,49,108,1,102,20,109,1,0,9,101,1,102,41,0,9,108,1,102,20,109,1,0,35,46,1,47,2,37,1,0,9,40,1,41,4,42,1,43,1,47,4,37,1,0,3,76,1,53,9,0,3,111,1,53,6,34,1,35,1,0,33,86,1,55,1,53,1,110,1,113,1,84,3,0,82,127,1,74,5,0,3,38,1,28,31,29,2,0,2,130,1,131,1,132,5,0,4,133,1,134,5,135,1,0,49,108,1,102,20,109,1,0,9,101,1,102,41,0,9,108,1,102,20,109,1,0,35,33,1,34,2,35,1,0,9,50,1,51,4,52,1,53,1,34,4,35,1,0,3,136,1,88,2,53,7,43,1,45,2,53,7,34,1,35,1,0,32,36,1,34,1,55,1,53,1,113,1,51,4,0,82,127,1,74,5,0,3,38,1,28,33,121,1,137,1,138,1,132,6,139,1,0,2,140,1,134,6,135,1,0,49,108,1,102,21,120,1,107,7,120,1,102,42,120,1,107,7,120,1,102,21,109,1,0,35,33,1,34,2,35,1,0,9,50,1,51,4,52,1,53,1,34,4,35,1,0,3,33,1,34,2,58,1,53,16,34,1,35,1,0,2,141,1,142,15,118,14,34,2,55,1,53,1,56,1,51,4,0,82,127,1,74,5,0,3,38,1,28,34,143,1,144,1,145,7,146,2,147,7,148,1,0,62,101,1,102,77,0,43,149,1,0,4,33,1,34,2,35,1,0,8,40,1,51,5,52,1,53,1,34,4,35,1,0,3,33,1,34,2,58,1,53,16,34,1,35,1,0,2,150,1,151,15,97,14,34,2,55,1,53,1,56,1,51,4,0,82,127,1,74,5,0,3,38,1,28,34,143,1,152,1,153,16,154,1,0,63,101,1,102,75,0,44,50,1,41,4,155,1,44,2,156,1,49,1,41,7,51,6,52,1,53,1,44,1,103,3,123,1,0,3,33,1,34,2,58,1,53,16,34,1,35,1,0,2,150,1,151,14,157,1,98,14,35,1,34,1,55,1,53,1,56,1,51,4,0,82,127,1,74,5,0,3,38,1,28,34,143,1,152,1,153,16,154,1,0,63,158,1,31,75,0,44,50,1,51,4,52,1,53,2,110,1,56,1,51,12,57,1,53,6,54,1,0,3,33,1,34,2,58,1,53,16,34,1,35,1,0,2,150,1,151,13,157,1,0,16,33,1,55,1,53,1,56,1,51,4,0,82,127,1,74,5,0,3,38,1,28,34,143,1,152,1,153,15,159,1,154,1,0,63,158,1,31,75,0,44,50,1,51,4,52,1,53,3,67,13,53,7,54,1,0,3,33,1,34,2,58,1,53,16,34,1,35,1,0,2,150,1,151,13,157,1,0,16,86,1,55,1,53,1,56,1,51,4,0,82,127,1,74,5,0,3,38,1,28,5,0,18,38,1,28,10,143,1,152,1,153,14,159,1,134,1,135,1,0,63,158,1,31,75,0,44,50,1,51,4,52,1,53,23,54,1,0,3,33,1,34,2,58,1,53,16,34,1,35,1,0,2,150,1,151,5,157,1,0,3,150,1,151,4,160,3,0,4,141,1,160,5,0,3,86,1,55,1,53,1,56,1,51,1,0,85,127,1,74,5,0,3,38,1,28,5,0,18,59,1,28,10,143,1,152,1,153,14,134,2,135,1,0,63,158,1,31,75,0,44,50,1,51,4,52,1,53,23,54,1,0,3,33,1,34,2,58,1,53,7,54,2,53,7,34,1,35,1,0,2,150,1,151,5,157,1,0,4,161,1,151,6,0,4,150,1,151,5,0,3,86,1,55,1,53,1,90,1,162,1,0,85,127,1,74,5,0,3,38,1,0,3,38,1,28,1,0,18,59,1,28,10,143,1,152,1,153,3,159,1,134,8,163,1,153,1,134,2,135,1,0,63,158,1,31,75,0,44,50,1,51,1,69,3,164,1,88,9,53,14,54,1,0,3,33,1,34,2,58,1,53,6,0,3,111,1,53,6,34,1,35,1,0,2,150,1,151,5,157,1,0,4,161,1,151,6,0,4,150,1,151,5,0,3,86,1,55,1,53,2,80,1,47,3,0,82,127,1,74,5,0,3,59,1,0,4,38,1,0,18,59,1,28,9,0,4,133,1,134,13,0,65,158,1,31,75,0,44,50,1,69,1,0,3,33,1,34,9,58,1,53,13,54,1,0,3,33,1,34,2,58,1,53,6,0,3,111,1,53,6,34,1,35,1,0,2,150,1,151,5,157,1,0,4,161,1,151,6,0,4,150,1,151,5,0,3,86,1,55,1,53,2,88,1,34,3,0,82,127,1,74,5,0,8,165,1,0,18,166,1,143,8,167,1,0,4,133,1,134,13,0,65,158,1,31,75,0,44,50,1,69,1,0,3,33,1,34,9,58,1,53,13,54,1,0,3,33,1,34,2,58,1,53,6,0,3,111,1,110,5,53,1,34,1,35,1,0,2,150,1,151,6,160,3,142,1,151,7,160,4,151,6,0,3,86,1,55,1,53,2,88,1,34,3,0,82,127,1,74,5,0,3,168,1,0,3,169,1,143,1,170,1,0,17,165,1,143,8,167,1,0,4,133,1,134,13,0,65,158,1,31,75,0,44,50,1,69,1,0,3,33,1,34,9,58,1,53,13,54,1,0,3,171,1,103,1,44,1,53,7,0,3,126,1,84,5,104,1,34,1,35,1,0,2,150,1,151,27,0,3,86,1,55,1,53,2,88,1,34,3,0,82,127,1,74,5,0,6,172,1,173,29,174,1,175,1,176,1,177,2,134,14,177,2,178,2,0,26,179,1,180,7,0,27,158,1,31,75,0,44,50,1,69,1,0,3,33,1,34,9,58,1,53,13,54,1,0,3,76,1,53,9,0,3,181,1,51,5,104,1,34,1,35,1,0,2,150,1,151,27,0,3,86,1,55,1,53,2,88,1,34,3,0,82,127,1,74,5,0,6,182,1,183,29,184,2,185,1,134,17,186,1,187,2,180,4,0,6,179,1,180,9,178,1,0,5,188,1,187,7,0,27,158,1,31,75,0,44,50,1,69,1,0,3,33,1,34,9,58,1,53,14,45,2,189,1,53,7,88,1,34,2,0,3,181,1,51,5,104,1,34,1,35,1,0,2,150,1,151,27,0,3,86,1,55,1,53,2,88,1,34,3,0,82,127,1,74,5,0,6,182,1,183,29,184,2,185,1,134,17,186,1,187,6,0,6,190,1,187,9,191,1,0,5,188,1,187,7,0,27,192,1,193,75,0,44,50,1,51,1,0,3,33,1,34,9,58,1,53,24,35,1,0,5,181,1,51,5,104,1,34,1,35,1,0,2,150,1,151,27,0,3,86,1,55,1,53,2,88,1,34,3,0,82,127,1,74,5,0,6,182,1,183,9,194,2,183,6,194,3,183,9,184,2,185,1,134,12,186,3,134,2,186,1,187,6,0,6,190,1,187,10,0,5,190,1,187,7,0,27,192,1,193,20,195,7,193,20,195,7,193,21,0,44,50,1,51,1,41,3,155,1,44,9,53,25,0,6,181,1,51,5,104,1,34,1,35,1,0,2,150,1,151,27,0,3,86,1,55,1,53,2,88,1,34,3,0,82,127,1,74,5,0,6,182,1,183,8,0,4,182,1,183,3,194,1,0,3,182,1,183,8,184,2,185,1,134,11,186,1,187,4,196,1,186,1,187,6,180,6,187,11,180,5,187,8,0,27,192,1,193,19,0,8,197,1,193,18,195,1,0,8,192,1,193,19,0,44,50,1,51,4,52,1,53,34,0,6,181,1,51,5,104,1,34,1,35,1,0,2,150,1,151,27,0,3,86,1,55,1,53,2,88,1,34,3,0,82,127,1,74,5,0,6,182,1,183,8,0,4,182,1,183,3,0,5,198,1,183,7,184,2,185,1,134,11,186,1,187,4,196,1,186,1,187,36,0,27,192,1,193,19,0,9,192,1,193,17,0,9,192,1,193,19,0,44,50,1,51,4,52,1,53,18,110,1,113,1,84,4,104,1,53,9,0,6,181,1,51,5,104,1,34,1,35,1,0,2,150,1,151,5,157,1,0,3,150,1,151,7,0,4,161,1,151,5,0,3,86,1,55,1,53,2,88,1,34,3,0,82,127,1,74,5,0,6,182,1,183,8,0,4,182,1,183,3,0,5,198,1,183,7,184,2,185,1,134,11,186,1,187,4,196,1,186,1,187,36,0,27,192,1,193,2,195,1,0,12,197,1,193,3,0,9,192,1,193,17,0,9,192,1,193,2,195,1,0,12,197,1,193,3,0,44,50,1,51,4,52,1,53,18,113,1,51,5,84,1,104,1,53,8,0,6,181,1,51,5,104,1,34,1,35,1,0,2,150,1,151,5,157,1,0,4,161,1,151,6,0,4,150,1,151,5,0,3,86,1,55,1,53,2,88,1,34,3,0,82,127,1,74,5,0,6,182,1,183,5,194,1,0,25,190,1,187,54,0,27,192,1,193,2,0,13,197,1,193,3,0,9,192,1,193,17,0,9,192,1,193,2,195,1,0,13,192,1,193,2,0,44,50,1,51,4,52,1,53,18,56,1,51,5,0,3,76,1,53,6,0,6,181,1,51,5,104,1,34,1,35,1,0,2,150,1,151,5,157,1,0,4,161,1,151,6,0,4,150,1,151,5,0,3,86,1,55,1,53,2,88,1,34,3,0,82,127,1,74,5,0,6,182,1,183,5,0,26,190,1,187,54,0,27,192,1,193,2,0,13,197,1,193,3,0,9,192,1,193,17,0,9,192,1,193,2,195,1,0,13,192,1,193,2,0,44,199,1,90,4,53,19,56,1,51,4,69,1,0,3,76,1,53,6,49,1,200,2,0,3,181,1,51,5,104,1,34,1,35,1,0,2,150,1,157,6,0,4,150,1,157,1,151,5,0,4,161,1,151,5,0,3,86,1,55,1,53,2,88,1,34,3,0,82,127,1,74,5,0,6,182,1,183,5,0,26,190,1,187,54,0,27,192,1,193,2,0,13,197,1,193,3,0,9,192,1,193,17,0,9,192,1,193,2,195,1,0,13,192,1,193,2,0,44,76,1,53,23,56,1,51,4,69,1,0,3,76,1,53,6,90,1,56,1,51,1,0,3,181,1,51,5,104,1,34,1,35,1,0,16,161,1,151,3,142,1,160,3,151,6,0,3,86,1,55,1,53,2,88,1,34,3,0,82,127,1,74,5,0,7,198,1,183,3,0,71,188,1,187,10,0,27,192,1,193,2,0,13,197,1,193,3,0,9,192,1,193,17,0,9,192,1,193,2,195,1,0,13,192,1,193,2,0,59,201,1,53,4,54,1,0,12,76,1,53,7,67,2,0,3,181,1,51,5,104,1,34,1,35,1,0,16,150,1,151,13,0,3,86,1,55,1,53,3,44,3,0,82,127,1,74,5,0,7,182,1,183,3,0,72,190,1,187,9,0,27,192,1,193,2,0,13,197,1,193,3,0,8,202,1,193,18,203,1,0,8,192,1,193,2,195,1,0,13,192,1,193,2,0,59,111,1,53,4,54,1,0,12,76,1,53,9,0,3,204,1,67,5,53,1,34,2,0,16,161,1,151,13,0,3,86,1,55,1,53,6,0,82,127,1,74,5,0,7,94,1,74,3,0,72,190,1,187,9,0,27,192,1,193,2,0,13,197,1,193,3,205,1,203,7,193,20,203,7,205,1,193,3,195,1,0,13,192,1,193,2,0,59,111,1,53,4,54,1,0,12,76,1,53,9,0,3,111,1,53,6,34,2,47,1,118,14,142,1,151,14,0,4,126,1,84,6,0,82,127,1,74,5,0,2,206,1,0,4,94,1,74,3,0,3,207,1,208,43,209,22,0,3,190,1,187,9,0,27,192,1,193,2,0,13,197,1,193,42,195,1,0,13,192,1,193,2,0,44,125,1,45,14,53,6,45,7,37,2,0,1,149,1,41,1,52,1,53,9,0,3,111,1,53,6,34,3,97,14,151,15,0,4,181,1,51,6,0,82,127,1,74,5,0,7,94,1,74,3,0,3,210,1,211,65,0,3,190,1,187,9,0,27,192,1,193,2,0,13,197,1,193,42,195,1,0,13,192,1,193,2,0,44,212,1,213,6,54,3,88,9,54,3,213,5,214,1,215,1,35,1,0,1,181,1,51,1,52,1,53,9,0,3,76,1,53,6,34,2,35,1,98,14,157,15,0,4,181,1,51,6,0,82,127,1,74,5,0,7,94,1,74,3,0,3,210,1,211,3,216,37,211,25,0,3,190,1,187,9,0,26,202,1,193,3,0,13,197,1,193,42,195,1,0,13,192,1,193,2,0,44,217,1,218,5,0,5,33,1,34,6,0,4,126,1,218,5,86,1,35,1,0,1,181,1,51,1,52,1,53,9,43,3,53,7,34,1,35,1,0,34,181,1,51,6,0,82,127,1,74,5,0,7,94,1,74,3,0,3,210,1,211,3,0,37,219,1,211,24,0,3,190,1,187,9,0,25,202,1,193,4,0,13,197,1,193,42,195,1,0,13,192,1,193,2,0,44,220,1,221,4,69,1,0,5,33,1,34,5,35,1,0,5,220,1,221,4,86,1,35,1,0,1,181,1,51,1,52,1,53,19,34,1,35,1,0,34,181,1,51,6,0,82,127,1,74,5,0,7,94,1,74,3,0,3,210,1,211,3,0,37,219,1,211,24,0,3,190,1,187,9,180,2,222,12,0,3,202,1,205,7,193,5,0,13,197,1,193,42,195,1,0,13,192,1,193,2,0,44,220,1,221,4,0,6,33,1,34,5,35,1,0,5,181,1,221,4,86,1,35,1,0,1,181,1,51,1,52,1,53,19,103,1,34,1,37,1,0,31,36,1,0,1,181,1,51,6,0,82,127,1,74,5,0,7,94,1,74,3,0,3,210,1,211,3,0,3,223,1,224,30,0,3,219,1,211,24,0,3,190,1,187,11,225,12,0,3,197,1,193,12,0,13,197,1,193,42,195,1,0,13,192,1,193,2,0,44,220,1,221,4,0,6,33,1,34,5,35,1,0,5,181,1,221,4,86,1,35,1,0,1,181,1,51,1,52,1,53,20,44,2,43,31,44,1,49,1,51,7,0,82,127,1,74,5,0,7,94,1,74,3,0,3,210,1,211,3,0,3,226,1,227,30,0,3,219,1,211,24,0,3,190,1,187,11,225,12,0,3,197,1,193,12,0,13,197,1,193,42,195,1,0,13,192,1,193,2,0,44,220,1,221,4,0,6,33,1,34,5,35,1,0,5,181,1,221,4,86,1,35,1,0,1,181,1,51,1,52,1,53,54,56,1,51,7,0,82,127,1,74,5,0,7,94,1,74,3,0,3,210,1,211,3,0,3,226,1,227,30,0,3,219,1,211,24,0,3,190,1,187,11,225,12,0,3,197,1,193,12,0,13,197,1,193,42,195,1,0,13,192,1,193,2,0,44,228,1,229,1,221,3,0,5,36,1,34,7,0,5,181,1,221,4,86,1,35,1,0,1,181,1,51,1,52,1,53,54,56,1,51,7,0,82,127,1,74,5,0,7,94,1,74,3,0,3,210,1,211,3,0,3,226,1,227,30,0,3,219,1,211,13,216,4,0,2,210,1,211,2,216,1,0,4,190,1,187,11,225,12,0,3,197,1,193,12,0,13,197,1,193,42,195,1,0,13,192,1,193,2,0,44,230,1,231,4,47,5,34,8,47,5,232,1,231,4,34,1,35,1,0,1,181,1,51,1,52,1,53,9,54,1,0,1,111,1,53,8,88,1,53,6,88,2,53,17,88,1,53,6,88,1,56,1,51,7,0,81,207,1,211,6,0,7,94,1,74,3,0,3,210,1,211,3,0,3,226,1,227,30,0,3,219,1,211,12,0,7,94,1,74,2,75,1,0,4,190,1,187,6,191,4,0,1,233,1,225,11,0,3,197,1,193,12,0,13,197,1,193,42,195,1,0,13,192,1,193,2,0,44,234,1,213,4,123,1,35,17,235,1,213,4,35,2,0,1,236,1,237,1,238,1,239,9,0,3,111,1,53,6,88,1,34,2,240,1,239,3,241,1,34,2,55,1,110,1,113,1,84,11,104,1,53,1,34,3,242,1,239,3,241,1,34,1,0,1,181,1,51,6,0,81,210,1,211,6,209,1,208,2,0,4,94,1,74,3,0,3,210,1,211,3,0,3,226,1,227,30,0,3,219,1,211,12,0,7,94,1,74,2,75,1,0,4,190,1,187,5,0,7,233,1,225,10,0,3,197,1,193,12,0,13,197,1,193,42,195,1,0,13,192,1,193,2,0,44,217,1,218,5,0,16,149,1,218,2,0,6,243,1,244,1,245,1,246,9,0,3,111,1,53,6,34,3,247,1,246,3,248,1,34,2,55,1,113,1,51,12,104,1,53,1,34,3,247,1,246,3,34,2,47,1,232,1,56,1,51,5,0,81,210,1,211,8,216,1,0,4,219,1,211,3,0,3,210,1,211,3,0,3,226,1,227,30,0,3,219,1,211,12,208,1,0,6,94,1,74,2,75,1,0,4,190,1,187,5,0,7,233,1,225,10,0,3,197,1,193,12,0,13,197,1,193,42,195,1,0,13,192,1,193,2,0,44,220,1,221,5,249,1,200,15,221,3,0,6,243,1,244,1,245,1,246,9,0,3,111,1,53,6,34,3,247,1,246,3,248,1,34,2,55,1,56,1,51,12,104,1,53,1,34,3,247,1,246,3,34,3,55,1,56,1,51,5,0,81,210,1,211,9,209,4,211,4,209,3,211,4,0,3,226,1,227,30,0,3,219,1,216,3,211,10,209,3,0,3,94,1,74,2,75,1,0,4,190,1,187,5,0,7,233,1,225,10,0,3,197,1,193,12,0,13,197,1,193,42,195,1,0,13,192,1,193,2,0,44,220,1,221,24,0,6,243,1,244,1,245,1,246,9,0,3,111,1,53,6,34,3,247,1,246,3,248,1,34,2,55,1,56,1,51,12,104,1,53,1,34,3,247,1,246,3,34,3,55,1,56,1,51,5,0,81,210,1,211,18,216,6,0,3,226,1,227,30,0,3,219,1,0,3,219,1,211,12,0,3,94,1,74,2,75,1,0,4,190,1,187,5,0,7,233,1,225,10,0,3,197,1,193,12,0,13,197,1,193,42,195,1,0,13,192,1,193,2,0,44,220,1,221,4,69,20,0,6,243,1,244,1,250,1,246,8,251,1,0,3,111,1,54,6,35,3,252,1,251,3,253,1,35,2,87,1,162,1,69,12,254,1,54,1,35,3,252,1,251,3,35,3,87,1,162,1,69,5,0,81,210,1,211,17,216,1,0,9,226,1,227,30,0,3,219,1,0,6,219,1,211,5,0,3,219,1,0,3,94,1,74,2,75,1,0,4,190,1,187,5,0,7,233,1,225,10,0,3,197,1,193,12,0,13,197,1,193,42,195,1,0,13,192,1,193,2,0,45,220,1,221,2,69,1,0,26,243,1,244,1,255,1,250,1,246,6,251,1,256,1,0,13,257,1,255,3,258,1,0,21,257,1,255,3,0,91,210,1,211,17,216,1,0,15,226,1,227,2,0,12,259,1,227,9,0,3,219,1,0,19,94,1,74,2,75,1,0,4,190,1,187,5,180,1,178,3,0,3,233,1,225,10,0,3,197,1,193,12,0,13,197,1,193,29,195,10,193,3,195,1,0,13,192,1,193,2,0,45,220,1,221,2,69,1,0,26,236,1,237,2,260,1,261,6,262,1,237,1,0,13,236,1,237,3,263,1,0,21,236,1,237,3,0,91,210,1,211,17,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,0,19,94,1,74,2,75,1,0,4,190,1,187,9,0,3,233,1,225,10,0,3,197,1,193,12,0,13,197,1,193,29,0,10,197,1,193,2,195,1,0,13,192,1,193,2,0,45,220,1,221,3,0,26,236,1,237,2,265,2,266,1,261,4,267,1,268,1,0,13,236,1,237,3,263,1,0,21,236,1,237,3,0,91,210,1,211,17,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,269,2,208,1,0,16,94,1,74,2,75,1,0,4,190,1,187,9,0,3,233,1,225,10,0,3,197,1,193,12,0,13,197,1,193,29,0,10,197,1,193,2,195,1,0,13,192,1,193,2,0,44,270,1,221,4,249,5,0,10,271,1,272,1,0,9,236,1,237,4,260,1,261,5,273,1,272,3,274,1,275,6,272,3,276,1,273,3,277,1,0,14,278,1,279,3,280,1,0,2,236,1,237,3,0,3,281,1,282,6,0,81,210,1,211,17,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,283,2,216,1,0,16,94,1,74,2,75,1,0,4,190,1,187,9,0,3,233,1,225,10,0,3,197,1,193,12,0,13,197,1,193,29,0,10,197,1,193,2,195,1,0,13,192,1,193,2,0,44,220,1,221,9,0,10,284,1,285,1,0,9,236,1,237,4,260,1,261,6,285,3,286,1,287,6,285,3,288,1,261,3,277,1,0,14,289,1,290,3,291,1,0,2,236,1,237,3,0,3,292,1,293,6,0,93,219,1,211,5,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,283,2,216,1,0,16,94,1,74,2,75,1,0,4,190,1,187,9,0,3,233,1,294,2,225,8,0,3,197,1,193,12,0,13,197,1,193,29,0,10,197,1,193,2,195,1,0,13,192,1,193,2,0,44,220,1,221,9,0,10,284,1,285,1,0,9,236,1,237,4,260,1,261,6,285,3,286,1,287,6,285,3,288,1,261,3,277,1,0,14,289,1,290,3,291,1,0,2,236,1,237,3,0,3,292,1,293,6,0,94,210,1,211,4,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,283,2,216,1,0,16,94,1,74,2,75,1,0,4,190,1,187,9,0,6,233,1,225,7,0,3,197,1,193,12,203,1,0,12,197,1,193,29,0,10,197,1,193,2,195,1,0,12,202,1,193,3,0,44,220,1,221,9,0,10,284,1,285,1,0,9,292,1,293,4,295,1,287,6,285,3,286,1,287,6,285,3,286,1,287,3,296,1,0,14,289,1,290,3,291,1,0,2,292,1,293,3,0,3,292,1,293,6,0,94,210,1,211,4,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,283,2,216,1,0,16,94,1,74,2,75,1,0,4,190,1,187,9,0,6,233,1,225,7,0,3,197,1,193,13,205,12,193,30,0,10,197,1,193,3,205,12,193,4,0,44,220,1,221,9,0,10,284,1,285,1,0,9,292,1,293,4,295,1,287,6,285,3,286,1,287,6,297,1,285,1,298,1,287,4,299,1,0,2,281,1,300,11,301,1,302,3,303,1,0,1,281,1,293,4,300,1,0,1,281,1,293,7,0,94,219,1,211,4,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,283,2,216,1,0,16,94,1,74,2,75,1,0,4,190,1,187,9,0,6,233,1,225,7,0,3,197,1,193,55,0,10,197,1,193,19,0,44,220,1,221,9,0,10,284,1,285,1,0,9,292,1,293,4,295,1,287,6,285,3,286,1,287,7,304,1,287,5,299,1,282,2,293,12,305,1,306,3,307,1,308,1,293,6,282,1,293,8,0,95,219,1,211,3,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,283,2,216,1,0,16,94,1,74,2,75,1,0,4,190,1,187,9,0,3,309,1,310,2,225,8,0,3,197,1,193,55,0,10,197,1,193,19,0,44,220,1,221,9,0,10,284,1,285,1,0,9,292,1,293,4,295,1,287,6,285,3,311,1,287,13,299,1,293,14,305,1,306,3,307,1,299,1,293,15,0,95,219,1,211,3,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,283,2,216,1,0,16,94,1,74,2,75,1,0,4,190,1,187,9,0,6,233,1,225,7,0,3,197,1,193,55,0,10,197,1,193,19,0,44,220,1,221,9,0,10,284,1,285,1,0,9,292,1,293,4,295,1,287,6,304,3,287,14,299,1,293,14,305,1,306,3,307,1,299,1,293,15,0,95,219,1,211,3,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,283,2,216,1,0,16,312,1,313,2,314,1,0,4,190,1,187,9,0,6,233,1,225,7,0,3,197,1,193,55,0,10,197,1,193,19,0,44,220,1,221,9,0,10,284,1,285,1,0,9,292,1,293,4,295,1,287,23,315,15,306,4,307,1,299,1,293,15,0,95,210,1,211,3,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,283,2,216,1,0,16,312,1,313,2,314,1,0,3,179,1,187,10,0,6,233,1,225,7,0,3,197,1,193,55,205,10,193,20,0,44,220,1,221,9,0,10,284,1,285,1,0,9,292,1,293,4,295,1,287,31,316,1,317,10,295,1,299,1,293,15,0,94,318,1,211,4,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,283,2,216,1,0,15,179,1,319,1,320,2,321,1,180,3,187,11,0,6,233,1,225,7,0,3,197,1,193,31,195,12,193,42,0,44,220,1,221,9,249,1,200,5,0,4,284,1,285,1,0,9,292,1,293,4,295,1,287,11,307,1,316,1,295,1,287,10,291,1,0,1,322,1,285,3,291,1,0,11,322,1,0,1,292,1,293,14,0,94,210,1,211,4,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,283,2,216,1,0,15,188,1,323,1,324,2,325,1,187,14,0,6,233,1,225,7,0,3,197,1,193,30,0,13,197,1,193,41,0,44,220,1,221,14,69,1,0,4,284,1,285,1,272,9,326,1,327,4,287,7,328,3,287,2,316,1,293,1,317,1,329,1,287,8,328,1,0,3,284,1,285,2,291,1,0,11,322,1,0,2,330,1,293,13,0,94,210,1,211,4,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,283,2,216,1,0,13,331,1,0,1,188,1,323,1,324,2,325,1,187,14,0,6,233,1,225,7,0,3,197,1,193,30,0,14,192,1,193,40,0,44,220,1,221,14,69,1,0,4,284,1,285,10,286,1,328,2,287,1,307,8,285,3,286,1,287,1,299,1,293,2,332,1,333,8,334,1,0,3,284,1,285,2,291,1,0,11,322,1,0,2,330,1,293,13,0,94,210,1,211,4,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,283,2,216,1,0,13,335,1,0,1,188,1,336,1,337,2,338,1,187,14,0,6,233,1,225,7,0,3,197,1,193,30,0,14,192,1,193,40,0,64,284,1,285,14,339,1,317,7,0,1,284,1,285,3,0,3,340,1,341,9,0,3,284,1,285,2,291,1,0,11,322,1,0,6,292,1,293,6,342,1,0,96,210,1,211,4,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,283,2,216,1,0,15,188,1,343,1,344,2,325,1,187,14,0,3,309,1,310,2,225,8,0,3,197,1,193,30,0,14,192,1,193,40,0,64,284,1,285,14,330,1,293,7,0,1,284,1,285,3,0,3,340,1,341,9,0,3,284,1,285,2,291,1,0,11,322,1,0,7,292,1,293,4,342,1,0,97,210,1,211,4,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,283,2,216,1,0,16,345,1,346,2,347,1,0,1,188,1,187,12,0,3,233,1,225,10,0,3,197,1,193,30,0,14,192,1,193,40,0,64,284,1,285,14,330,1,293,7,0,1,284,1,285,3,0,3,340,1,341,9,0,3,284,1,285,2,291,1,0,11,322,1,0,7,292,1,293,4,342,1,0,97,210,1,211,4,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,283,2,216,1,0,13,207,1,348,1,349,1,350,1,351,2,352,1,353,1,0,1,188,1,187,11,0,3,233,1,225,10,0,3,197,1,193,30,0,14,192,1,193,40,0,64,284,1,285,14,330,1,293,7,0,1,284,1,285,3,0,3,340,1,341,9,0,3,284,1,285,2,291,1,0,11,322,1,0,7,330,1,293,5,300,1,0,96,210,1,211,4,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,283,2,216,1,0,13,354,1,355,1,356,1,357,1,358,2,359,1,360,1,0,1,188,1,187,11,0,6,361,1,225,7,0,3,197,1,193,30,0,14,192,1,193,40,0,64,284,1,285,14,330,1,293,7,0,1,284,1,285,1,298,1,304,1,308,1,282,1,0,1,340,1,341,9,0,3,284,1,285,2,291,1,0,11,322,1,0,7,330,1,293,6,282,2,0,94,210,1,211,4,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,283,2,216,1,0,13,354,1,355,1,356,1,357,1,358,2,359,1,360,1,0,1,188,1,187,11,0,6,233,1,225,7,0,3,197,1,193,30,0,14,192,1,193,40,0,64,322,1,291,5,285,9,330,1,293,7,0,1,284,1,285,1,286,1,287,1,299,1,293,1,0,1,340,1,341,9,0,3,284,1,285,2,291,1,0,11,322,1,0,7,330,1,293,8,0,94,210,1,211,4,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,283,2,216,1,0,13,354,1,355,1,356,1,357,1,358,2,359,1,360,1,0,1,188,1,187,11,0,8,233,1,225,5,0,3,197,1,193,30,203,1,0,12,202,1,193,41,0,71,284,1,285,6,298,1,299,1,293,7,0,1,284,1,285,1,286,1,287,1,299,1,293,1,300,1,340,1,341,9,0,3,284,1,285,2,291,1,0,18,281,1,293,9,0,94,210,1,211,4,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,283,2,216,1,0,13,354,1,355,1,356,1,357,1,358,2,359,1,360,1,0,1,188,1,187,11,0,9,361,1,225,4,0,3,197,1,193,31,205,12,193,42,0,75,281,1,282,2,317,1,293,8,300,1,0,1,281,1,317,2,293,3,362,1,363,9,308,1,282,24,293,10,0,94,210,1,211,4,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,0,6,207,1,208,5,0,3,207,1,364,1,355,1,356,1,357,1,358,2,359,1,360,1,0,1,188,1,187,11,0,9,361,1,225,4,0,3,197,1,193,85,0,75,292,1,293,12,282,1,293,6,332,1,333,6,334,1,341,2,0,19,292,1,293,15,0,94,210,1,211,4,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,0,4,365,1,366,1,364,6,366,3,364,2,355,1,356,1,357,1,358,2,359,1,360,1,0,1,188,1,187,11,0,9,361,1,225,4,0,3,197,1,193,85,0,75,292,1,293,19,367,1,368,5,369,1,370,3,0,20,330,1,293,14,0,94,210,1,211,4,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,0,4,354,1,364,12,355,1,356,1,357,1,358,2,359,1,360,1,0,1,188,1,187,11,0,9,361,1,225,4,0,3,197,1,193,85,0,64,371,1,372,10,373,1,374,18,375,1,368,6,369,1,370,3,376,1,372,18,0,1,330,1,293,14,0,95,210,1,211,3,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,0,3,207,1,364,12,216,1,0,2,377,1,351,2,378,1,0,2,190,1,187,11,0,9,361,1,225,4,0,3,197,1,193,32,379,1,380,29,381,1,193,22,0,64,382,1,370,10,383,1,368,25,369,1,370,10,384,1,0,12,330,1,293,14,0,95,219,1,211,3,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,208,3,364,13,0,3,385,1,351,2,314,1,0,23,361,1,225,4,0,3,197,1,193,32,386,1,387,29,381,1,193,22,0,64,382,1,370,10,383,1,368,6,316,1,317,10,388,1,368,7,369,1,370,10,384,1,0,12,330,1,293,14,0,95,219,1,211,3,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,364,16,0,3,385,1,351,2,314,1,0,23,361,1,225,4,0,3,197,1,193,31,195,1,361,1,225,5,389,1,387,16,390,1,225,6,197,1,193,22,0,64,382,1,370,10,383,1,368,6,299,1,293,5,342,1,293,4,388,1,368,8,370,10,384,1,0,11,281,1,293,15,0,95,219,1,211,3,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,364,16,208,1,0,2,391,1,392,2,393,1,0,23,361,1,225,4,0,3,197,1,193,31,309,1,225,7,389,1,387,14,390,1,225,7,310,1,192,1,193,21,0,64,382,1,370,10,383,1,368,6,299,1,293,4,0,3,330,1,293,2,388,1,368,8,394,10,395,1,308,1,282,10,293,16,0,94,207,1,211,4,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,364,16,216,1,0,2,94,1,74,2,75,1,0,22,309,1,225,5,0,3,197,1,193,28,379,1,380,2,225,8,389,1,387,14,390,1,225,8,396,1,380,2,381,1,193,18,0,64,382,1,370,13,383,1,368,3,299,1,293,4,0,3,292,1,293,2,388,1,369,1,370,17,384,1,0,17,292,1,293,6,342,1,0,96,210,1,211,4,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,364,16,0,3,94,1,74,2,75,1,0,17,309,1,222,4,225,6,0,3,197,1,193,15,397,1,398,11,380,1,387,3,225,8,389,1,387,14,390,1,225,8,399,1,387,2,380,1,398,12,381,1,193,5,0,64,382,1,370,13,383,1,368,3,299,1,293,4,0,3,292,1,293,2,388,1,370,18,384,1,0,18,330,1,293,5,0,97,210,1,211,4,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,364,16,0,3,94,1,74,2,75,1,0,17,233,1,225,10,0,3,197,1,193,14,397,1,400,1,401,10,386,1,387,4,225,8,389,1,387,14,390,1,225,8,399,1,387,4,400,1,401,10,397,1,381,1,193,4,0,64,382,1,370,13,383,1,368,3,299,1,293,4,0,3,292,1,293,2,388,1,370,18,384,1,0,18,330,1,293,5,0,97,210,1,211,4,216,1,0,15,259,1,227,1,264,1,0,13,259,1,227,8,0,3,219,1,364,16,0,3,94,1,74,2,75,1,0,17,233,1,225,10,0,3,197,1,193,14,402,1,381,1,193,10,386,1,387,4,225,4,294,4,403,1,404,14,405,1,294,4,225,4,399,1,387,4,381,1,193,10,402,1,381,1,193,4,0,64,382,1,370,13,383,1,369,3,296,1,342,4,0,3,292,1,342,2,406,1,370,18,384,1,0,18,292,1,342,5,0,97,210,1,211,4,216,1,0,15,259,1,264,2,0,13,259,1,264,8,0,3,219,1,364,16,0,3,94,1,74,2,75,1,0,20,233,1,225,7,0,3,197,1,193,14,402,1,381,1,193,10,386,1,387,4,225,3,294,1,0,4,407,1,401,14,408,1,0,4,233,1,225,3,399,1,387,4,381,1,193,10,402,1,381,1,193,4,0,64,382,1,370,17,0,11,409,1,370,18,384,1,0,121,210,1,211,4,216,1,0,43,219,1,364,16,0,3,94,1,74,2,75,1,0,20,233,1,225,7,0,3,197,1,193,14,402,1,381,1,193,10,386,1,387,4,225,3,294,1,0,4,197,1,193,14,195,1,0,4,233,1,225,3,399,1,387,4,381,1,193,10,402,1,381,1,193,4,0,96,409,1,370,5,384,1,0,131,210,1,211,4,216,1,0,43,219,1,364,16,0,3,94,1,74,2,75,1,0,20,233,1,225,7,0,3,197,1,193,14,402,1,381,1,193,10,386,1,387,4,225,3,294,1,0,4,197,1,193,14,195,1,0,4,233,1,225,3,399,1,387,4,381,1,193,10,402,1,381,1,193,4,0,97,409,1,370,4,0,132,210,1,211,5,208,43,364,17,0,3,94,1,74,2,75,1,0,20,361,1,225,7,0,3,197,1,193,14,402,1,398,1,381,1,193,8,397,1,387,5,410,1,225,2,294,1,0,4,192,1,193,15,0,4,233,1,225,2,411,1,387,5,398,1,381,1,193,8,397,1,404,1,381,1,193,4,0,97,412,1,413,4,0,132,219,1,216,61,364,4,0,3,94,1,74,2,75,1,0,4,309,1,222,9,0,3,309,1,222,2,225,8,0,3,197,1,193,14,402,1,387,1,380,9,387,7,414,2,415,1,416,1,205,3,193,16,205,4,417,1,414,2,387,7,380,9,387,1,404,1,381,1,193,4,0,97,412,1,413,4,0,132,219,1,216,61,364,4,0,3,94,1,74,2,75,1,0,4,233,1,225,9,310,1,0,1,309,1,225,11,0,3,197,1,193,14,402,1,387,19,404,1,381,1,193,23,402,1,387,19,404,1,381,1,193,4,0,57,418,1,419,39,413,5,420,1,0,4,421,1,422,12,0,114,219,1,216,61,364,4,0,3,94,1,74,2,75,1,0,4,233,1,225,10,222,1,225,8,294,1,0,6,197,1,193,14,402,1,387,19,404,1,381,1,193,23,402,1,387,19,404,1,381,1,193,4,0,57,412,1,413,43,423,1,0,6,424,1,425,11,0,114,219,1,216,61,0,7,94,1,74,2,75,1,0,4,233,1,225,19,0,7,197,1,193,14,401,1,386,1,387,18,404,1,381,1,193,23,402,1,387,12,404,6,387,1,400,1,193,5,0,57,412,1,413,43,0,8,424,1,425,10,0,114,219,1,216,61,0,7,94,1,74,2,75,1,0,4,233,1,225,19,0,16,192,1,193,5,397,1,387,19,404,1,381,1,193,23,402,1,387,11,404,1,400,1,401,6,426,1,381,1,193,4,0,57,412,1,413,43,420,1,0,8,427,1,425,9,0,114,219,1,216,61,0,7,94,1,74,2,75,1,0,4,233,1,225,19,0,17,428,1,398,4,387,20,404,1,381,1,193,23,402,1,387,11,404,1,381,1,193,6,429,1,430,5,0,57,412,1,413,44,420,1,0,7,424,1,425,9,0,114,219,1,216,61,209,4,208,1,0,2,210,1,211,2,216,1,0,8,233,1,225,2,294,1,0,6,361,1,225,5,0,17,431,1,387,24,404,1,381,1,193,23,402,1,387,11,404,1,381,1,193,6,432,1,433,5,0,57,412,1,413,45,0,8,424,1,425,8,0,115,219,1,216,60,211,5,209,2,211,4,209,1,0,8,361,1,225,1,0,7,233,1,225,5,0,17,431,1,387,24,404,1,381,1,193,23,402,1,387,11,400,1,193,7,401,6,0,57,412,1,413,45,420,1,0,8,427,1,425,7,0,115,219,1,216,60,211,12,0,8,361,1,225,1,0,7,233,1,225,5,0,17,361,1,225,1,399,1,387,22,404,1,381,1,193,23,402,1,387,11,381,1,193,11,0,59,412,1,413,46,420,1,0,7,424,1,425,7,0,115,219,1,216,60,211,12,0,8,361,1,225,1,0,7,233,1,225,5,0,17,361,1,225,1,389,1,387,21,404,2,381,1,193,23,402,1,387,11,381,1,193,10,195,1,0,59,412,1,413,47,0,8,424,1,425,6,0,115,219,1,216,60,211,11,0,9,361,1,225,1,310,1,0,6,233,1,225,5,0,17,361,1,225,1,389,1,387,20,400,1,401,2,193,23,397,1,387,12,381,1,193,10,195,1,0,32,309,1,310,9,0,22,434,1,413,42,420,1,0,8,427,1,425,5,0,128,219,1,216,9,0,58,361,1,225,2,222,1,310,1,0,3,435,1,225,6,222,8,310,1,0,8,361,1,225,1,389,1,387,20,381,1,193,25,401,1,386,1,387,11,381,1,193,10,195,1,0,3,436,1,437,23,310,1,0,4,438,1,439,9,0,22,412,1,413,43,420,1,0,7,424,1,425,5,0,27,418,1,419,2,420,1,0,98,440,1,441,7,442,1,0,53,309,1,310,3,222,1,225,4,294,1,0,3,361,1,225,14,294,1,0,8,361,1,225,1,389,1,387,20,381,1,193,26,386,1,387,11,381,1,193,10,195,1,0,3,438,1,439,23,294,1,0,4,438,1,439,9,0,22,412,1,413,44,0,8,424,1,425,4,0,27,412,1,413,2,423,1,0,97,443,1,441,8,442,1,0,53,233,1,225,8,294,1,0,3,361,1,225,14,294,1,0,8,361,1,225,1,389,1,387,20,381,1,193,26,386,1,387,11,381,1,193,10,195,1,0,3,438,1,439,23,294,1,0,4,438,1,439,9,0,22,412,1,413,44,420,1,0,8,427,1,425,3,0,27,412,1,413,2,423,1,0,64,443,1,444,16,0,12,445,1,444,3,441,10,444,4,0,13,446,1,447,8,0,27,233,1,225,8,294,1,0,3,361,1,225,14,294,1,0,8,361,1,225,1,389,1,387,20,381,1,193,26,386,1,387,11,398,1,381,1,193,9,195,1,0,2,309,1,439,25,310,3,437,1,439,10,0,22,412,1,413,45,420,1,0,8,427,1,425,2,0,15,418,1,420,11,413,3,423,1,0,64,448,1,441,16,0,12,440,1,441,16,442,1,0,13,449,1,450,8,0,27,233,1,225,9,0,3,361,1,225,14,294,1,0,8,361,1,225,1,389,1,387,20,398,1,381,1,193,25,386,1,387,2,404,10,398,3,451,7,452,1,437,2,439,40,0,22,412,1,413,46,0,8,424,1,425,2,0,15,412,1,413,14,423,1,0,64,448,1,441,16,0,12,440,1,441,16,442,1,0,13,449,1,450,8,0,27,233,1,225,9,222,3,225,16,310,1,0,6,309,1,225,2,389,1,387,4,390,9,387,8,380,5,398,1,381,1,193,19,386,1,387,2,400,1,401,12,453,1,454,6,455,1,439,42,0,22,412,1,413,46,420,1,0,8,427,1,425,1,0,15,412,1,413,14,423,1,0,64,448,1,441,16,0,12,440,1,441,16,442,1,0,13,449,1,456,8,0,27,233,1,225,29,222,6,225,3,389,1,387,3,390,1,225,10,399,1,387,12,380,6,398,5,381,1,193,8,386,1,387,2,381,1,193,12,453,1,454,6,455,1,439,42,0,22,412,1,413,47,420,1,0,8,427,1,0,15,412,1,413,14,423,1,0,64,448,1,441,16,0,12,440,1,441,16,442,1,0,49,233,1,225,38,389,1,387,1,400,1,401,1,408,1,0,3,361,1,225,6,399,1,387,23,380,1,398,8,387,3,381,1,193,12,453,1,454,6,455,1,439,42,0,22,412,1,413,48,0,8,424,1,0,15,412,1,413,14,423,1,0,64,448,1,441,16,0,12,440,1,441,16,442,1,0,49,233,1,294,10,0,1,233,1,225,7,0,5,361,1,225,11,457,1,414,1,387,1,404,1,381,1,193,1,195,1,0,3,233,1,225,6,399,1,387,35,381,1,193,12,453,1,454,7,458,2,439,40,0,17,418,1,419,4,413,49,420,1,0,23,412,1,413,14,423,1,0,64,448,1,441,16,0,12,440,1,441,16,442,1,0,62,361,1,225,5,294,1,0,5,361,1,225,11,399,1,387,2,404,1,381,1,193,1,195,1,0,3,233,1,225,6,399,1,387,35,381,1,193,12,453,1,454,9,439,9,294,5,439,11,294,1,0,7,438,1,439,6,0,17,412,1,413,54,420,1,0,22,412,1,413,15,0,64,448,1,441,16,0,12,440,1,441,16,442,1,0,62,361,1,225,4,0,7,233,1,225,11,399,1,387,2,404,1,381,1,193,1,195,1,0,3,233,1,225,6,399,1,387,2,404,6,387,27,398,13,454,10,439,8,0,6,233,1,439,10,294,1,0,7,233,1,439,6,0,4,436,1,437,8,310,1,0,3,412,1,413,14,423,1,0,25,412,1,413,7,0,29,412,1,413,15,419,2,420,1,0,61,448,1,441,16,0,12,440,1,441,16,442,1,0,62,361,1,225,4,0,7,233,1,225,11,399,1,387,2,404,1,381,1,193,1,195,1,0,10,459,1,401,9,386,1,387,22,404,4,400,1,401,12,402,1,454,8,439,8,0,6,233,1,439,10,294,1,0,7,233,1,439,6,0,4,438,1,439,8,294,1,0,8,412,1,413,8,423,1,0,27,434,1,413,5,423,1,0,29,412,1,413,17,423,1,0,61,448,1,441,16,0,12,440,1,441,16,442,1,0,85,233,1,399,1,387,2,404,1,381,1,193,1,195,1,0,10,192,1,193,9,402,1,387,21,404,1,400,1,401,3,193,13,401,1,402,1,454,7,294,1,0,32,233,1,439,6,0,4,438,1,439,8,294,1,0,9,434,1,413,7,423,1,0,27,434,1,413,5,423,1,0,29,412,1,413,17,423,1,0,61,448,1,441,16,460,1,0,11,440,1,441,17,0,86,431,1,387,3,398,1,381,1,195,1,0,10,192,1,193,9,402,1,387,21,404,1,381,1,193,17,402,1,454,7,0,33,233,1,439,6,0,4,438,1,439,8,294,1,0,9,434,1,413,7,423,1,0,27,434,1,413,5,423,1,0,29,412,1,413,17,423,1,0,10,418,1,419,11,0,39,448,1,441,17,444,11,441,18,444,1,460,11,444,1,0,73,431,1,387,4,380,1,461,1,222,1,310,1,0,8,192,1,193,9,462,1,225,20,389,1,404,1,381,1,193,17,402,1,454,7,0,33,438,1,439,6,310,1,0,2,309,1,439,9,294,1,0,9,434,1,413,7,423,1,0,27,434,1,413,5,423,1,0,8,418,1,0,20,412,1,413,17,423,1,0,10,412,1,413,11,0,39,440,1,441,59,0,73,431,1,387,5,390,1,225,1,294,1,0,8,192,1,193,9,233,1,225,21,463,1,381,1,193,17,402,1,454,7,464,1,0,29,309,1,437,2,439,8,437,2,439,10,294,1,0,9,434,1,413,7,423,1,0,27,434,1,413,5,423,1,0,8,412,1,419,1,420,1,0,13,418,1,420,1,0,14,434,1,413,4,423,1,0,12,412,1,413,11,420,1,0,31,445,1,444,6,441,60,0,73,431,1,387,5,390,1,225,1,294,1,0,8,192,1,193,9,465,1,466,21,463,1,381,1,193,17,402,1,454,7,381,1,203,26,0,3,233,1,439,22,294,1,0,9,434,1,413,7,423,1,0,27,434,1,413,5,423,1,0,8,412,1,413,2,420,1,0,1,467,1,0,4,418,1,420,5,413,2,0,14,412,1,413,4,0,6,467,1,419,6,413,13,419,4,420,1,0,26,440,1,441,66,0,73,431,1,387,5,390,1,225,1,294,1,0,8,192,1,193,9,465,1,466,21,463,1,381,1,193,17,402,1,454,7,381,1,193,26,0,3,233,1,439,22,294,1,0,9,434,1,413,7,423,1,0,27,434,1,413,5,423,1,0,8,412,1,413,3,419,1,413,1,0,4,434,1,413,7,0,14,412,1,413,4,0,6,434,1,413,23,423,1,0,26,440,1,441,66,0,73,431,1,387,5,390,1,225,2,222,3,0,5,192,1,193,9,465,1,466,21,399,1,398,3,381,1,193,14,402,1,454,7,381,1,193,26,0,3,233,1,439,22,294,1,0,9,434,1,413,7,423,1,0,27,434,1,413,6,419,8,413,6,420,1,0,2,418,1,413,8,0,10,418,1,420,3,413,5,420,5,419,1,413,24,423,1,0,26,440,1,441,66,0,73,468,1,404,5,405,1,294,5,310,5,469,1,398,9,470,2,466,18,470,2,463,1,404,3,398,15,404,8,381,1,193,26,0,3,233,1,439,22,294,1,0,8,418,1,413,8,423,1,0,27,434,1,413,21,419,2,413,9,420,1,0,9,434,1,413,38,423,1,0,26,440,1,441,48,442,1,0,90,459,1,401,6,205,1,203,8,205,1,401,10,0,2,471,1,466,17,0,2,459,1,401,26,193,27,0,3,233,1,439,22,294,1,0,3,418,1,419,4,413,9,423,1,0,27,434,1,413,33,0,9,434,1,413,39,420,5,0,21,440,1,441,30,0,8,448,1,441,9,0,91,192,1,193,26,0,2,471,1,466,17,0,2,192,1,193,38,0,9,192,1,193,5,0,3,233,1,439,9,294,1,0,2,233,1,439,9,294,1,0,3,412,1,413,13,423,1,0,27,434,1,413,33,0,8,418,1,413,42,0,24,440,1,441,29,442,1,0,8,448,1,441,9,0,91,192,1,193,26,0,2,471,1,466,17,0,2,192,1,193,37,195,1,0,9,197,1,193,5,0,3,233,1,439,9,0,4,438,1,439,8,294,1,0,3,412,1,413,13,423,1,0,27,434,1,413,33,419,8,413,43,0,24,440,1,441,29,442,1,0,8,448,1,441,9,0,22,443,1,460,1,0,67,192,1,193,26,0,1,472,1,466,18,473,1,0,1,192,1,193,37,195,1,0,9,197,1,193,5,0,3,233,1,439,9,0,4,438,1,439,8,294,1,0,3,412,1,413,13,423,1,0,27,434,1,413,15,423,8,413,61,0,24,440,1,441,29,442,1,0,8,448,1,441,9,0,22,440,1,441,1,0,67,192,1,193,26,0,1,465,1,466,18,470,1,0,1,192,1,193,37,195,1,0,9,197,1,193,5,0,3,233,1,439,9,0,4,438,1,439,8,294,1,0,3,412,1,413,13,423,1,0,27,434,1,413,14,0,10,434,1,413,59,0,24,440,1,441,15,442,1,0,10,448,1,441,2,442,1,0,8,448,1,441,9,0,22,440,1,441,1,0,67,192,1,193,26,0,1,474,1,475,18,476,1,0,1,192,1,193,37,195,1,0,9,197,1,193,5,0,3,233,1,439,9,0,4,438,1,439,8,294,1,0,3,412,1,0,1,412,1,413,6,423,1,0,1,412,1,413,2,423,1,0,27,434,1,413,14,0,10,434,1,413,7,423,3,413,49,0,24,440,1,441,15,442,1,0,10,448,1,441,2,442,1,0,8,448,1,441,9,0,6,445,1,460,15,441,2,460,1,0,66,192,1,193,26,0,1,474,1,476,5,475,8,476,6,0,1,192,1,193,37,195,1,0,9,197,1,193,5,0,3,233,1,439,9,0,4,438,1,439,8,294,1,0,6,434,1,413,5,0,3,434,1,413,1,423,1,0,27,434,1,413,14,0,10,434,1,413,7,0,3,412,1,413,48,0,24,440,1,441,15,442,1,0,10,448,1,441,2,442,1,0,8,448,1,441,9,0,3,443,1,444,2,441,19,444,2,0,64,192,1,193,26,0,11,474,1,475,2,476,1,0,7,192,1,193,37,195,1,0,9,197,1,193,5,0,3,233,1,439,9,0,4,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,1,423,1,0,27,434,1,413,7,423,1,0,16,434,1,413,7,0,3,412,1,413,48,0,24,440,1,441,15,442,1,0,10,448,1,441,2,442,1,0,8,448,1,441,9,0,3,448,1,441,23,0,64,192,1,193,26,0,12,479,1,475,1,476,1,0,7,192,1,193,7,0,11,192,1,193,18,195,1,0,9,197,1,193,5,0,3,233,1,439,9,0,4,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,1,423,1,0,27,434,1,413,6,423,1,0,17,434,1,413,7,0,3,412,1,413,48,420,1,0,23,440,1,441,15,442,1,0,10,448,1,441,2,442,1,0,8,448,1,441,9,0,3,448,1,441,23,0,64,192,1,193,26,0,12,479,1,475,1,476,1,0,7,192,1,193,6,195,1,0,11,197,1,193,18,195,1,0,9,197,1,193,5,0,3,233,1,439,9,0,4,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,1,423,1,0,27,434,1,413,6,423,1,0,17,412,1,423,7,0,3,412,1,413,14,423,5,413,30,419,2,0,21,440,1,441,15,442,1,0,10,448,1,441,3,460,8,441,10,0,3,448,1,441,23,0,64,192,1,193,26,0,7,480,1,481,3,482,1,475,3,0,7,192,1,193,6,195,1,0,11,197,1,193,18,195,1,0,9,197,1,193,5,0,3,233,1,439,9,0,4,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,1,423,1,0,27,434,1,413,6,423,1,0,17,412,1,423,6,0,4,412,1,413,14,0,5,412,1,423,8,413,11,423,12,0,21,440,1,441,15,442,1,0,10,448,1,441,21,0,3,448,1,441,23,0,64,483,1,484,13,381,1,193,7,485,1,484,4,0,7,474,1,475,7,482,7,486,1,484,6,487,1,482,11,488,1,484,2,381,1,193,15,195,1,0,9,197,1,193,5,0,3,233,1,439,9,0,4,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,1,423,1,0,27,434,1,413,6,423,1,0,17,412,1,423,5,0,5,412,1,413,14,0,15,434,1,413,8,0,34,440,1,441,15,442,1,0,10,448,1,441,21,0,3,448,1,441,23,0,64,459,1,489,1,490,12,381,1,193,7,491,1,490,4,0,7,474,1,475,14,492,1,490,6,493,1,475,11,494,1,490,2,381,1,193,15,195,1,0,9,197,1,193,5,0,3,233,1,439,9,0,4,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,2,0,27,434,1,413,6,423,1,0,17,412,1,423,5,0,5,412,1,413,14,0,15,477,1,478,8,0,39,440,1,441,7,442,1,0,25,448,1,441,9,0,21,448,1,441,4,442,1,0,64,192,1,489,1,490,12,381,1,193,7,491,1,490,4,0,7,474,1,475,14,492,1,490,6,493,1,475,11,494,1,490,2,381,1,193,15,195,1,0,9,197,1,193,5,0,3,233,1,439,9,0,4,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,2,419,27,413,7,423,1,0,17,412,1,423,5,0,35,477,1,478,8,0,39,448,1,441,7,0,27,440,1,441,8,0,21,448,1,441,4,0,65,192,1,489,1,490,12,381,1,193,6,485,1,490,5,0,7,474,1,475,14,492,1,490,6,493,1,475,2,0,6,474,1,475,2,494,1,490,2,381,1,193,15,195,1,0,9,197,1,193,5,0,3,233,1,439,9,0,4,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,36,423,1,0,17,412,1,423,5,0,27,495,1,496,3,497,1,0,3,477,1,478,8,0,4,498,1,499,8,0,26,448,1,441,7,0,27,440,1,441,8,460,1,0,20,448,1,441,4,0,65,192,1,491,1,500,2,490,10,484,1,381,1,193,5,489,1,490,5,464,1,0,6,474,1,475,13,501,1,490,7,493,1,475,1,476,1,0,7,479,1,475,1,494,1,490,2,484,1,502,4,381,1,193,10,195,1,0,9,197,1,193,5,0,3,233,1,439,7,294,2,0,4,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,36,423,1,0,13,503,1,504,3,505,1,423,5,0,27,506,1,507,3,508,1,0,3,477,1,478,8,0,4,509,1,510,8,0,21,511,1,512,2,513,1,514,1,515,6,441,2,444,1,460,4,516,1,460,6,0,8,511,1,512,3,513,1,514,1,517,1,515,10,514,9,518,1,512,8,513,1,514,1,515,5,517,1,514,20,0,7,519,1,520,19,0,17,192,1,401,4,489,1,490,9,484,6,490,6,381,1,205,6,521,1,522,13,490,8,493,1,475,1,476,1,0,9,407,1,401,2,491,1,490,4,381,1,193,10,195,1,0,9,197,1,193,5,0,3,233,1,439,6,0,7,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,36,423,1,0,13,523,1,524,3,525,1,526,5,527,1,504,1,0,18,528,1,0,8,529,1,507,1,508,1,0,3,477,1,478,8,0,4,509,1,510,8,0,21,530,1,531,2,532,1,533,7,441,7,534,1,441,5,442,1,0,8,535,1,531,3,536,1,533,21,537,1,531,8,536,1,533,27,0,7,538,1,539,19,0,17,192,1,193,4,489,1,490,21,381,1,193,6,491,1,490,21,493,1,475,1,476,1,0,9,197,1,193,2,401,1,489,1,490,3,381,1,193,10,195,1,0,9,197,1,193,5,0,3,233,1,439,6,0,7,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,37,419,1,420,1,0,11,523,1,524,3,525,1,540,5,541,1,542,1,0,18,543,1,0,9,529,1,508,1,0,3,477,1,478,8,0,4,509,1,510,8,0,21,530,1,531,2,532,1,533,7,441,7,534,1,441,5,442,1,0,8,535,1,531,3,536,1,533,21,537,1,531,8,536,1,533,27,0,7,538,1,539,19,0,17,192,1,193,4,489,1,490,21,381,1,193,6,491,1,490,1,500,6,490,14,493,1,475,1,476,1,0,9,197,1,193,3,489,1,490,3,381,1,193,10,195,1,0,9,197,1,193,5,0,3,233,1,439,6,0,7,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,38,423,1,0,11,523,1,524,3,525,1,540,5,541,1,542,1,0,18,543,1,0,9,529,1,508,1,0,3,477,1,478,8,0,4,509,1,510,8,0,21,530,1,531,2,532,1,533,7,441,7,534,1,441,5,442,1,0,8,535,1,531,3,536,1,533,21,544,1,537,1,531,7,532,1,533,22,545,1,441,4,0,7,538,1,539,19,520,1,0,16,192,1,193,4,489,1,490,21,502,1,381,1,193,5,489,1,400,1,401,6,491,1,490,13,493,1,475,1,476,1,0,9,197,1,193,3,489,1,490,3,381,1,193,11,203,1,0,7,202,1,193,6,0,3,233,1,439,6,0,7,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,38,423,1,0,11,523,1,524,3,525,1,540,5,541,1,524,1,546,18,478,1,547,1,0,8,529,1,508,1,0,3,509,1,510,8,0,4,509,1,510,8,0,21,530,1,531,2,532,1,533,7,441,7,534,1,441,5,442,1,0,8,535,1,531,3,536,1,533,22,548,8,533,23,441,5,0,6,519,1,539,21,549,2,0,14,192,1,193,4,489,1,490,9,500,3,490,10,484,6,490,1,381,1,193,6,491,1,490,13,493,1,475,1,476,1,0,9,197,1,193,3,489,1,490,3,381,1,193,12,205,7,193,7,0,3,233,1,439,6,0,7,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,38,423,1,0,11,523,1,524,3,525,1,540,5,541,1,524,1,478,20,546,1,547,1,0,6,529,1,510,1,497,3,510,9,499,1,497,2,499,1,510,9,0,21,535,1,550,2,536,1,533,7,441,7,534,1,441,5,442,1,0,8,535,1,531,3,536,1,533,53,441,5,0,4,551,1,549,1,539,24,0,14,192,1,485,1,502,3,490,9,400,1,401,3,489,1,490,16,381,1,193,6,491,1,490,13,493,1,475,1,476,1,0,9,197,1,193,3,489,1,490,3,381,1,193,18,0,11,233,1,439,6,0,7,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,38,423,1,0,11,523,1,524,3,525,1,540,5,541,1,524,1,478,21,552,1,0,6,509,1,510,26,0,24,553,1,533,7,441,7,534,1,554,4,515,2,517,8,548,4,533,54,441,5,0,4,538,1,539,25,0,15,479,1,492,1,490,11,381,1,193,3,489,1,490,16,381,1,193,6,491,1,490,13,493,1,475,2,482,5,481,4,555,1,502,2,484,1,490,2,475,2,0,3,192,1,193,14,195,1,0,11,233,1,439,6,0,7,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,38,423,1,0,11,523,1,542,1,0,2,412,1,423,2,556,1,540,2,541,1,524,1,478,21,552,1,0,3,498,1,499,2,510,27,0,24,553,1,533,7,557,1,515,6,558,1,0,23,553,1,533,10,559,1,0,23,560,1,533,13,441,5,0,4,538,1,539,25,0,15,479,1,494,1,490,11,381,1,193,3,489,1,490,9,500,1,400,1,401,5,193,7,401,5,491,1,490,8,493,1,475,11,494,1,490,4,493,1,475,2,0,3,197,1,193,14,195,1,0,11,233,1,439,6,437,1,310,2,0,4,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,38,423,1,0,11,523,1,0,3,412,1,423,3,556,1,561,1,562,1,0,2,543,1,478,8,552,1,0,1,543,1,478,8,552,1,0,3,509,1,510,29,0,24,553,1,533,13,559,1,0,25,560,1,533,9,0,25,553,1,533,12,563,1,442,4,0,4,538,1,539,25,0,15,479,1,494,1,490,11,381,1,193,3,489,1,490,9,500,1,381,1,193,17,491,1,490,8,493,1,475,11,494,1,490,4,493,1,475,2,0,3,197,1,193,14,195,1,0,11,233,1,439,9,0,4,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,38,423,1,0,11,523,1,0,3,412,1,423,5,0,4,477,1,478,7,0,3,477,1,478,7,552,1,0,3,509,1,510,21,508,8,0,24,553,1,533,13,0,26,560,1,533,9,0,26,560,1,533,10,564,1,565,1,566,4,0,4,538,1,539,25,0,15,471,1,567,1,568,11,381,1,193,3,569,1,570,9,571,1,572,1,195,4,193,13,573,1,568,9,574,1,466,9,575,1,568,5,570,1,466,2,0,3,197,1,193,14,195,1,0,11,233,1,439,9,0,4,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,38,423,1,0,11,523,1,0,3,412,1,423,5,0,4,477,1,478,7,0,3,477,1,478,7,552,1,0,3,509,1,510,20,0,33,553,1,533,12,559,1,0,5,576,1,577,11,0,9,560,1,533,9,0,9,578,1,579,11,0,5,553,1,533,10,564,1,537,1,531,4,0,4,538,1,539,25,0,14,580,1,466,1,567,1,568,11,381,1,193,3,581,1,470,1,466,8,470,1,0,5,197,1,193,5,0,7,465,1,466,14,582,1,583,4,568,6,570,1,466,2,0,3,197,1,193,14,195,1,0,11,233,1,439,6,294,3,0,4,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,38,423,1,0,11,523,1,0,3,412,1,423,3,0,6,477,1,478,7,0,3,477,1,478,7,552,1,0,3,509,1,510,20,0,33,553,1,533,12,0,4,576,1,584,1,585,10,0,10,586,1,533,10,587,1,0,10,588,1,589,9,590,1,579,1,0,4,560,1,533,9,564,1,537,1,531,4,0,4,538,1,539,25,0,14,471,1,466,1,567,1,568,11,381,1,193,3,408,1,0,1,465,1,466,7,470,1,0,5,197,1,193,5,0,7,465,1,466,14,591,1,568,10,570,1,466,2,0,3,197,1,193,14,195,1,0,11,233,1,439,5,294,1,0,7,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,38,423,1,0,11,523,1,0,3,412,1,423,3,0,6,477,1,478,7,0,3,477,1,478,7,552,1,0,3,509,1,510,20,0,33,592,1,533,12,0,4,593,1,585,9,594,1,0,8,595,1,587,2,533,12,587,2,514,1,0,8,596,1,589,10,0,4,560,1,533,9,564,1,537,1,531,4,0,4,538,1,539,5,597,1,0,12,598,1,539,6,0,16,599,1,568,9,600,1,400,1,193,4,195,1,0,1,465,1,466,7,470,1,0,5,197,1,193,5,0,7,465,1,466,14,591,1,568,10,570,1,466,2,0,3,197,1,193,14,195,1,0,11,233,1,439,5,0,8,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,38,423,1,0,11,523,1,504,1,0,2,412,1,423,2,601,1,0,6,477,1,478,7,0,3,477,1,478,7,552,1,0,12,529,1,510,11,0,30,511,1,512,1,566,1,536,1,533,12,0,4,593,1,585,8,0,7,595,1,587,2,533,18,587,2,514,1,0,7,588,1,589,8,0,4,560,1,533,9,564,1,537,1,531,4,0,4,538,1,539,5,597,1,0,12,598,1,539,6,0,16,599,1,568,9,400,1,193,5,195,1,0,1,465,1,466,8,0,4,602,1,603,1,604,5,605,2,606,1,0,4,471,1,466,14,591,1,568,10,570,1,466,2,0,3,197,1,193,14,195,1,0,11,233,1,439,5,0,8,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,38,423,1,0,11,607,1,542,1,608,2,609,1,610,2,561,1,0,6,477,1,478,7,0,3,477,1,478,7,552,1,0,13,509,1,510,10,0,30,530,1,531,2,536,1,533,12,0,4,593,1,585,6,594,1,0,6,595,1,587,1,533,24,587,1,514,1,0,6,596,1,589,7,0,4,560,1,533,9,564,1,537,1,531,4,0,4,538,1,539,5,597,1,0,12,598,1,539,6,0,16,599,1,568,9,381,1,193,5,195,1,0,1,611,1,612,8,605,4,612,1,613,1,614,1,615,4,612,3,605,4,612,15,616,1,614,10,617,1,612,2,0,3,197,1,193,14,195,1,0,11,233,1,439,5,0,8,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,38,423,1,0,14,618,1,619,1,620,2,561,1,0,6,477,1,478,7,0,3,477,1,478,7,552,1,0,13,509,1,510,10,0,30,530,1,531,2,536,1,533,12,0,4,593,1,585,5,594,1,0,6,586,1,533,28,587,1,0,6,596,1,589,6,0,4,560,1,533,9,564,1,537,1,531,1,550,1,0,6,538,1,539,5,597,1,0,2,443,1,444,6,0,3,598,1,539,6,0,16,599,1,400,1,401,8,193,6,195,1,0,1,621,1,612,13,622,1,400,1,401,4,0,1,611,1,612,20,616,1,614,10,617,1,612,2,0,3,197,1,193,15,203,8,0,3,233,1,439,5,0,8,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,39,420,5,0,9,618,1,619,1,620,2,561,1,0,6,477,1,478,7,0,3,477,1,478,7,552,1,0,13,509,1,510,10,0,30,530,1,531,2,623,1,532,1,533,11,0,4,593,1,585,4,594,1,0,5,595,1,587,1,533,30,587,1,514,1,0,5,596,1,589,5,0,4,560,1,533,9,564,1,537,1,531,1,0,7,538,1,539,5,597,1,0,2,448,1,441,6,0,3,598,1,539,6,0,16,624,1,381,1,193,14,625,1,605,1,612,13,626,1,407,1,193,5,0,2,611,1,612,16,626,1,0,2,459,1,401,3,627,1,614,4,615,1,400,1,408,1,0,5,192,1,193,23,0,3,233,1,439,5,0,8,438,1,439,8,294,1,0,6,477,1,478,5,0,3,434,1,413,44,0,3,628,1,0,5,607,1,629,2,630,1,561,1,0,6,477,1,478,7,0,3,477,1,478,7,552,1,0,13,509,1,510,10,0,30,530,1,531,3,536,1,533,7,441,4,0,4,593,1,585,3,594,1,0,5,595,1,533,15,545,4,533,15,514,1,0,5,596,1,589,4,0,4,560,1,533,9,564,1,537,1,531,1,0,7,538,1,539,5,597,1,0,2,448,1,441,6,0,3,598,1,539,6,0,14,631,1,205,1,573,1,381,1,193,14,632,1,612,5,626,3,612,6,0,1,197,1,193,5,0,3,621,1,612,14,626,1,0,3,192,1,193,3,633,1,614,3,615,1,400,1,193,2,205,5,193,24,0,3,233,1,439,5,0,8,438,1,439,8,294,1,0,6,477,1,478,5,0,10,412,1,413,23,423,1,0,26,412,1,420,2,0,4,477,1,478,7,0,3,477,1,478,7,552,1,0,13,509,1,510,10,0,30,535,1,550,2,531,1,536,1,533,7,441,4,0,4,593,1,585,2,594,1,0,5,586,1,533,11,545,2,441,10,534,1,545,1,533,11,587,1,0,5,596,1,589,3,0,4,560,1,533,9,564,1,537,1,531,1,0,7,538,1,539,5,597,1,0,2,448,1,441,6,0,3,598,1,539,6,0,14,192,1,193,1,573,1,381,1,193,14,632,1,612,4,0,7,611,1,612,1,626,1,0,1,197,1,193,5,0,3,611,1,612,10,626,1,0,7,192,1,193,3,633,1,614,3,615,1,381,1,193,31,0,3,233,1,439,5,310,1,0,7,438,1,439,8,294,1,0,6,477,1,478,5,0,11,412,1,413,22,0,27,412,1,423,2,0,4,477,1,478,7,0,3,477,1,478,7,552,1,0,13,509,1,510,10,0,34,634,1,623,1,536,1,533,5,441,4,0,4,593,1,585,2,0,5,586,1,533,10,545,1,441,16,534,1,533,10,587,1,0,5,588,1,589,2,0,4,560,1,533,9,564,1,537,1,531,1,0,7,538,1,539,5,597,1,0,2,448,1,441,6,0,3,598,1,539,6,0,14,192,1,193,1,573,1,381,1,193,14,632,1,612,4,0,8,621,1,626,1,0,1,197,1,193,5,0,3,611,1,612,10,0,8,192,1,193,3,633,1,614,3,615,1,381,1,193,31,0,3,233,1,439,6,437,3,0,4,438,1,439,8,294,1,0,6,635,1,636,5,637,1,0,10,412,1,413,22,0,27,412,1,423,2,0,4,477,1,478,7,0,3,477,1,478,7,552,1,0,13,509,1,510,10,0,34,530,1,531,1,536,1,533,4,545,1,441,4,0,4,593,1,585,1,594,1,0,4,586,1,533,9,545,1,441,20,534,1,533,9,587,1,0,4,596,1,589,2,0,4,560,1,533,9,564,1,537,1,531,1,0,7,538,1,539,5,597,1,0,2,448,1,441,6,0,3,598,1,539,6,0,14,192,1,193,1,573,1,381,1,193,14,627,1,638,4,416,1,205,7,639,1,640,1,416,1,193,6,0,3,611,1,612,10,0,8,192,1,193,3,633,1,614,3,615,1,381,1,193,31,0,3,233,1,439,9,0,4,438,1,439,8,294,1,0,3,641,1,637,1,642,1,636,7,637,10,643,1,644,6,413,8,645,1,644,7,646,1,637,13,0,13,434,1,413,2,0,4,477,1,478,7,0,3,477,1,478,7,552,1,0,13,509,1,510,10,497,1,0,7,647,1,0,25,530,1,531,1,536,1,533,4,441,5,0,4,593,1,594,1,0,4,595,1,533,9,441,24,648,1,533,8,514,1,0,4,596,1,589,1,0,4,560,1,533,10,537,1,531,1,0,7,538,1,539,5,597,1,0,2,448,1,441,6,0,3,598,1,539,6,0,14,192,1,193,1,573,1,381,1,193,14,633,1,614,4,381,1,193,6,649,1,614,2,381,1,193,6,205,3,639,1,638,10,416,1,205,7,193,4,633,1,614,3,615,1,381,1,193,31,0,3,233,1,439,9,0,4,438,1,439,9,0,2,641,1,636,20,650,1,651,6,413,8,652,1,651,7,653,4,654,1,636,8,655,1,0,12,467,1,413,3,0,4,477,1,478,7,0,3,477,1,478,7,552,1,0,13,509,1,510,11,499,7,510,1,0,25,530,1,531,1,536,1,533,4,441,5,0,4,593,1,0,4,595,1,533,8,545,1,441,26,534,1,533,8,514,1,0,4,588,1,0,4,560,1,533,10,548,2,444,3,0,4,538,1,539,5,597,1,0,2,448,1,441,6,0,3,598,1,539,6,0,14,192,1,193,1,573,1,381,1,193,14,401,2,627,1,614,2,381,1,193,6,401,3,193,10,627,1,614,6,615,1,400,1,401,2,193,12,633,1,614,3,615,1,381,1,193,31,0,3,233,1,439,9,310,1,0,2,309,1,439,10,437,1,642,1,636,21,656,1,657,1,651,5,413,8,652,1,651,10,658,1,654,1,636,8,655,1,0,9,659,1,660,1,661,1,662,4,663,1,0,2,418,1,413,8,0,3,664,1,665,7,666,1,0,3,647,1,497,9,510,20,0,25,530,1,531,1,536,1,533,4,441,5,0,4,667,1,0,4,560,1,533,7,545,1,441,28,534,1,533,8,0,4,596,1,0,4,560,1,533,3,545,7,533,2,441,3,0,4,538,1,539,5,597,1,0,2,448,1,441,6,0,3,598,1,539,6,0,14,192,1,193,1,573,1,381,1,193,16,627,1,614,2,381,1,193,18,668,1,614,7,615,1,381,1,193,10,649,1,669,3,614,5,669,1,381,1,193,15,0,9,192,1,193,5,0,3,233,1,439,10,310,2,439,12,636,23,657,1,651,5,413,8,652,1,651,6,670,1,656,4,636,10,0,8,659,1,665,1,671,1,672,6,663,1,420,1,413,9,419,1,0,1,659,1,665,8,666,1,0,3,509,1,510,20,508,1,0,7,529,1,0,25,530,1,531,1,536,1,533,4,441,5,0,8,595,1,533,7,545,1,441,30,534,1,533,7,514,1,0,8,560,1,533,2,441,9,648,1,441,3,0,4,538,1,539,5,597,1,0,2,448,1,441,6,0,3,598,1,539,6,0,14,192,1,193,1,573,1,381,1,193,2,195,12,193,2,627,1,614,2,381,1,193,10,649,1,669,1,381,1,193,3,649,1,604,1,614,8,615,1,381,1,193,6,195,4,632,1,617,7,614,2,604,4,381,1,193,10,195,1,0,9,197,1,193,5,0,3,233,1,439,24,636,23,657,1,651,5,644,1,413,6,645,1,651,7,654,1,636,14,642,1,673,7,665,2,671,1,672,7,662,11,661,1,674,9,675,1,0,3,509,1,510,20,508,1,0,32,511,1,531,2,532,1,533,4,441,3,442,2,0,7,595,1,533,7,545,1,441,32,534,1,533,7,514,1,0,7,560,1,533,2,441,9,648,1,557,3,0,4,538,1,539,5,597,1,0,2,448,1,441,6,0,3,598,1,539,6,0,14,192,1,193,1,573,1,381,1,193,1,195,1,0,12,197,1,193,1,627,1,614,2,381,1,193,10,633,1,614,1,604,4,614,10,615,1,381,1,193,5,195,1,0,4,621,1,612,7,613,1,614,5,381,1,193,10,195,1,0,9,197,1,193,5,0,3,233,1,439,24,636,23,657,1,651,6,676,6,651,8,654,1,636,15,677,7,665,2,671,1,672,28,678,1,0,8,529,1,510,15,508,1,0,32,679,1,548,2,533,5,441,2,0,10,560,1,533,7,441,34,648,1,533,7,0,7,560,1,533,2,441,9,648,1,533,3,0,4,538,1,539,5,597,1,0,2,448,1,441,6,0,3,598,1,539,6,0,14,192,1,193,1,573,1,381,1,193,1,195,1,0,12,197,1,193,1,627,1,614,2,381,1,193,10,633,1,614,15,615,1,381,1,193,5,195,1,0,4,621,1,612,7,613,1,614,5,381,1,193,10,195,1,0,9,197,1,193,5,0,3,233,1,439,24,636,23,657,1,651,20,654,1,636,15,677,7,665,2,671,1,672,28,678,1,0,8,529,1,510,15,508,1,0,32,560,1,533,7,441,2,0,9,595,1,533,7,441,36,648,1,533,6,514,1,0,6,560,1,533,2,441,9,648,1,533,3,0,4,538,1,539,5,597,1,0,2,448,1,441,6,0,3,598,1,539,6,0,14,192,1,193,1,573,1,381,1,193,1,195,1,0,12,197,1,193,1,627,1,614,2,381,1,193,10,633,1,614,15,615,1,381,1,193,5,195,1,0,4,621,1,612,7,613,1,614,5,381,1,193,10,195,1,0,9,197,1,193,5,0,3,233,1,439,24,636,16,655,1,0,5,680,1,657,1,651,20,654,1,636,15,677,7,665,2,671,1,672,3,413,7,681,1,672,17,678,1,0,8,529,1,510,15,508,1,0,31,511,1,532,1,533,7,515,1,441,1,0,9,553,1,533,6,545,1,441,36,534,1,533,6,559,1,0,6,560,1,533,2,441,9,648,1,533,3,0,4,440,1,441,5,442,1,0,2,448,1,441,6,0,3,535,1,531,6,0,14,192,1,193,1,573,1,381,1,193,1,195,1,0,12,197,1,193,1,627,1,614,2,381,1,193,10,633,1,614,15,615,1,381,1,193,5,195,1,0,4,621,1,612,7,613,1,614,5,381,1,193,10,195,1,0,9,197,1,193,5,0,3,233,1,439,24,655,1,636,15,0,7,682,1,651,20,654,1,636,15,677,7,665,2,671,1,672,3,413,7,681,1,672,17,678,1,0,8,529,1,510,16,0,28,595,1,683,2,544,1,533,9,557,1,684,1,566,2,0,6,560,1,533,6,441,38,648,1,533,6,0,6,560,1,533,2,441,9,648,1,533,3,0,4,440,1,441,5,442,1,0,2,440,1,441,6,460,1,0,2,535,1,531,6,0,14,192,1,193,1,685,1,686,2,687,1,473,5,688,1,0,6,197,1,193,1,401,1,633,1,614,1,381,1,193,10,633,1,614,15,615,1,381,1,193,5,195,1,0,4,621,1,612,7,613,1,614,5,381,1,193,10,195,1,0,9,197,1,193,5,0,3,233,1,439,10,0,2,438,1,439,10,0,3,635,1,636,13,0,7,682,1,651,20,654,1,636,14,0,1,689,1,677,6,665,2,671,1,672,3,413,7,681,1,672,17,678,1,0,8,529,1,510,16,499,5,0,8,595,1,514,14,533,14,544,1,537,1,531,1,0,6,560,1,533,5,545,1,441,38,534,1,533,6,0,6,560,1,533,2,441,9,648,1,533,3,0,4,440,1,441,2,690,1,557,3,587,2,557,8,587,2,548,7,0,14,192,1,193,1,685,1,691,2,692,1,693,6,0,6,197,1,193,2,633,1,614,1,381,1,193,10,633,1,614,15,615,1,381,1,193,5,195,1,0,4,621,1,612,7,613,1,614,5,381,1,193,10,195,1,0,9,197,1,193,5,0,3,233,1,439,9,0,4,438,1,439,8,294,1,0,25,412,1,413,19,0,4,635,1,636,9,655,1,0,53,529,1,510,9,508,1,0,14,560,1,533,29,548,2,0,6,560,1,533,5,545,1,441,38,534,1,533,6,0,6,560,1,533,2,557,9,533,4,0,4,440,1,441,2,534,1,533,22,0,14,192,1,193,1,685,1,691,2,692,1,693,6,0,6,197,1,193,2,633,1,617,1,0,7,192,1,193,3,633,1,615,11,626,5,0,2,197,1,193,3,195,1,0,4,621,1,612,7,613,1,614,5,381,1,193,10,195,1,0,9,197,1,193,5,0,3,233,1,294,5,439,4,0,4,438,1,439,8,294,1,0,25,412,1,413,19,0,4,680,1,636,9,655,1,0,54,509,1,510,8,0,15,560,1,533,31,514,1,0,5,560,1,533,6,515,1,441,17,442,2,441,17,690,1,533,7,0,5,595,1,533,16,0,4,440,1,441,2,534,1,533,17,565,1,623,4,0,14,192,1,193,1,685,1,691,2,692,1,693,6,0,6,197,1,193,2,633,1,612,1,0,7,197,1,193,3,633,1,400,1,401,9,408,1,0,8,192,1,193,2,195,1,0,4,621,1,612,7,613,1,614,5,381,1,193,10,195,1,0,9,197,1,193,5,0,10,438,1,439,2,0,4,438,1,439,1,0,33,412,1,413,19,0,5,635,1,636,8,655,1,0,54,509,1,510,8,0,15,560,1,533,32,514,5,533,8,557,15,684,1,566,5,694,1,557,14,533,8,514,5,533,17,518,1,0,2,511,1,695,1,515,2,533,17,564,1,537,1,531,4,0,14,192,1,193,1,685,1,691,2,692,1,693,6,0,6,197,1,193,2,633,1,612,1,0,7,696,1,604,3,615,1,381,1,193,9,195,1,0,6,602,1,605,1,697,1,381,1,193,1,195,1,0,4,621,1,612,7,613,1,614,5,381,1,193,10,195,1,0,9,197,1,193,5,0,10,438,1,439,2,0,4,438,1,439,1,0,33,412,1,413,18,0,6,635,1,636,8,655,1,0,53,647,1,510,9,497,1,0,14,560,1,533,49,564,4,533,5,564,1,565,1,531,1,550,1,0,2,535,1,531,1,623,1,536,1,533,5,564,4,533,34,537,1,512,2,531,1,532,1,533,19,564,1,537,1,531,4,0,14,192,1,193,1,685,1,691,2,692,1,693,6,0,6,698,1,604,2,614,1,612,1,0,6,602,1,613,1,614,3,615,1,381,1,193,9,195,1,0,6,611,1,612,1,616,1,669,1,381,1,195,1,0,4,621,1,612,7,613,1,614,5,381,1,193,10,195,1,0,9,197,1,193,5,0,10,438,1,439,2,0,4,438,1,439,1,0,33,412,1,413,18,0,6,635,1,636,8,655,1,0,43,498,1,499,9,510,11,499,9,0,5,560,1,533,47,565,1,623,7,536,1,564,2,565,1,531,1,0,6,530,1,623,1,536,1,564,2,565,1,623,7,532,1,533,31,537,1,531,3,532,1,533,19,564,1,537,1,531,4,0,14,192,1,193,1,401,3,408,1,0,12,699,1,614,3,612,1,606,1,0,5,611,1,613,1,614,3,615,1,381,1,193,9,195,1,0,6,611,1,612,1,616,1,615,1,381,1,195,1,0,3,602,1,612,8,613,1,614,5,381,1,193,10,195,1,0,9,197,1,193,5,0,10,438,1,439,2,0,4,438,1,439,1,0,33,412,1,413,18,0,6,635,1,636,8,655,1,0,42,647,1,510,30,0,5,560,1,533,46,565,1,531,8,623,3,550,1,0,8,535,1,623,3,531,8,623,1,532,1,533,30,537,1,531,3,532,1,533,19,564,1,537,1,531,4,0,14,192,1,193,4,195,1,0,12,699,1,614,3,612,2,0,5,611,1,613,1,614,3,615,1,381,1,193,9,195,1,0,6,611,1,612,1,616,1,615,1,381,1,195,1,0,3,621,1,612,8,613,1,614,5,381,1,193,10,195,1,0,9,197,1,193,5,0,10,438,1,439,2,0,4,438,1,439,1,0,33,412,1,413,18,0,8,680,1,636,6,655,1,0,20,647,1,497,21,510,31,0,5,560,1,533,45,564,1,537,1,531,11,0,10,530,1,531,11,536,1,533,30,537,1,531,3,532,1,533,19,564,1,537,1,531,4,0,14,192,1,193,4,195,1,0,12,699,1,614,3,612,2,606,1,0,4,621,1,613,1,614,3,615,1,381,1,193,9,195,1,0,6,611,1,612,1,616,1,614,1,381,1,195,1,0,2,602,1,612,9,622,1,400,1,401,4,193,11,195,1,0,9,197,1,193,5,0,52,412,1,413,18,0,9,635,1,636,5,655,1,0,20,509,1,510,52,0,5,560,1,533,45,564,1,537,1,531,11,0,10,530,1,531,11,536,1,533,30,537,1,531,3,532,1,533,19,564,1,537,1,531,4,0,14,192,1,193,4,195,1,0,12,699,1,614,3,612,3,605,4,612,1,613,1,614,3,615,1,381,1,193,9,195,1,0,6,611,1,612,1,616,1,614,1,604,1,700,1,605,2,612,10,407,1,193,16,195,1,0,9,197,1,193,5,0,52,412,1,413,18,0,9,635,1,636,5,655,1,0,20,509,1,510,31,508,1,510,11,508,1,510,8,0,5,560,1,533,45,564,1,537,1,531,11,0,10,530,1,531,11,536,1,533,30,537,1,531,3,532,1,533,19,559,1,701,1,550,4,0,14,192,1,193,4,195,1,0,12,702,1,615,3,626,8,622,1,614,4,604,5,669,1,381,1,193,3,195,1,0,1,703,1,605,4,612,2,616,1,614,2,617,1,612,12,197,1,193,16,195,1,0,9,197,1,193,5,0,52,412,1,413,18,0,9,635,1,636,5,655,1,0,20,509,1,510,30,0,3,509,1,510,7,508,1,0,3,509,1,510,6,0,5,634,1,623,4,704,1,448,1,441,6,442,1,705,1,533,32,537,1,531,11,0,10,530,1,531,11,532,1,533,30,537,1,531,3,532,1,533,18,545,1,442,1,0,19,192,1,193,4,195,1,0,12,407,1,401,3,203,1,0,6,202,1,401,2,627,1,614,7,615,1,381,1,193,4,203,1,621,1,612,5,706,1,614,3,617,1,612,12,197,1,193,16,195,1,0,9,197,1,193,5,0,47,418,1,420,4,413,19,420,1,0,35,509,1,510,29,508,1,0,3,509,1,510,7,508,1,0,3,509,1,510,6,0,5,530,1,531,3,550,1,0,2,448,1,441,4,442,1,0,2,553,1,533,31,544,1,537,1,531,10,566,1,512,1,0,6,511,1,566,1,531,11,707,1,533,31,537,1,531,3,532,1,533,18,545,1,442,1,0,19,192,1,193,4,195,1,0,12,197,1,193,4,205,6,193,3,627,1,614,7,615,1,381,1,193,5,639,1,638,5,614,4,617,1,612,12,197,1,193,17,203,1,0,7,202,1,193,6,0,47,434,1,413,24,419,4,420,1,0,30,509,1,510,30,0,3,509,1,510,7,508,1,0,3,509,1,510,6,0,5,538,1,539,3,597,1,0,2,598,1,539,4,0,4,560,1,533,31,548,1,544,7,548,3,544,1,537,1,512,1,0,4,511,1,531,1,707,1,548,3,544,7,548,1,533,32,537,1,531,3,532,1,533,18,545,1,442,1,0,19,192,1,193,4,195,1,0,12,197,1,193,13,627,1,614,8,381,1,193,4,649,1,614,10,617,1,612,12,197,1,193,18,205,7,193,7,0,46,708,1,18,29,709,1,0,30,710,1,711,30,712,1,713,1,712,1,711,9,712,1,713,1,712,1,711,7,0,5,538,1,539,3,597,1,0,2,598,1,539,4,0,4,560,1,533,43,544,1,537,1,566,4,531,1,707,1,533,44,701,1,0,2,535,1,714,1,545,19,442,1,0,19,192,1,193,4,195,1,0,12,197,1,193,13,401,9,193,5,401,11,408,1,0,12,197,1,193,6,195,26,0,45,708,1,18,31,715,1,0,29,710,1,711,52,0,5,538,1,539,3,597,1,0,2,598,1,539,4,0,4,560,1,533,15,559,1,0,5,560,1,533,6,545,16,716,1,717,4,716,1,545,16,533,7,0,5,553,1,533,16,0,4,440,1,441,19,442,1,0,19,192,1,193,5,203,12,193,40,203,12,193,6,195,1,0,53,718,1,6,17,18,33,6,25,0,4,710,1,711,52,0,5,538,1,539,3,597,1,0,2,598,1,539,4,0,4,560,1,533,15,0,6,560,1,533,5,545,1,441,38,534,1,533,6,0,6,560,1,533,15,0,4,440,1,441,19,442,1,0,19,197,1,195,11,193,52,195,12,0,54,719,1,18,75,0,4,710,1,711,52,0,5,538,1,539,3,597,1,0,2,598,1,539,4,0,4,560,1,533,15,0,6,560,1,533,5,545,1,441,38,534,1,533,6,0,6,560,1,533,15,460,1,0,2,443,1,441,20,442,1,0,31,192,1,193,51,0,66,719,1,18,75,0,4,710,1,711,52,0,5,538,1,539,3,597,1,0,2,598,1,539,4,0,4,720,1,545,1,533,14,0,6,560,1,533,6,441,38,648,1,533,6,0,6,560,1,533,15,441,1,444,2,441,21,442,1,0,31,30,1,31,50,32,1,0,66,719,1,18,75,0,4,710,1,711,6,0,16,721,1,711,7,722,2,711,10,722,2,711,8,0,5,538,1,539,3,597,1,0,2,598,1,539,4,0,4,440,1,441,2,648,1,533,9,564,3,0,6,560,1,533,6,515,1,441,36,690,1,533,7,0,6,560,1,533,15,441,24,442,1,0,31,30,1,31,50,32,1,0,66,719,1,18,75,0,4,710,1,711,6,0,16,721,1,711,6,722,1,0,3,710,1,711,7,722,1,0,3,710,1,711,6,0,5,538,1,539,3,597,1,0,2,598,1,539,4,0,4,440,1,441,2,648,1,533,8,565,1,623,3,0,6,553,1,533,7,441,36,648,1,533,6,559,1,0,6,634,1,623,3,532,1,533,11,441,24,442,1,0,31,30,1,31,50,32,1,0,66,719,1,18,75,0,4,710,1,711,6,0,16,721,1,711,6,722,1,0,3,710,1,711,7,722,1,0,3,710,1,711,6,0,5,538,1,539,3,597,1,0,2,598,1,539,4,0,4,440,1,441,2,648,1,533,8,537,1,550,1,0,9,560,1,533,6,515,1,441,34,690,1,533,7,0,9,535,1,531,1,536,1,533,11,441,24,442,1,0,31,30,1,31,50,32,1,0,66,719,1,18,75,0,4,710,1,711,6,0,16,721,1,711,7,0,3,710,1,711,7,722,1,0,3,710,1,711,6,0,5,538,1,539,3,597,1,0,2,598,1,539,4,0,4,440,1,441,2,648,1,533,8,537,1,0,10,553,1,533,7,515,1,441,32,690,1,533,7,559,1,0,10,530,1,536,1,533,11,441,25,0,31,30,1,31,50,32,1,0,66,719,1,18,75,0,4,710,1,711,6,0,16,721,1,711,7,712,3,711,9,712,3,711,7,0,5,538,1,539,3,597,1,0,2,598,1,539,4,0,4,440,1,441,2,648,1,533,8,537,1,0,11,560,1,533,7,441,32,648,1,533,7,0,11,530,1,536,1,533,11,441,25,444,2,0,29,30,1,31,50,32,1,0,66,719,1,18,75,0,4,710,1,711,6,0,16,721,1,711,29,0,5,538,1,539,3,597,1,0,2,598,1,539,4,0,4,440,1,441,2,648,1,533,8,537,1,0,11,553,1,533,7,557,1,441,30,723,1,533,7,559,1,0,11,530,1,536,1,533,5,545,1,441,32,0,29,30,1,31,50,32,1,0,66,719,1,18,75,0,4,710,1,711,6,0,16,721,1,711,19,722,1,0,14,538,1,539,3,597,1,0,2,598,1,539,4,0,4,440,1,441,2,648,1,533,8,537,1,0,7,724,1,0,4,553,1,533,7,557,1,441,28,723,1,533,7,559,1,0,4,725,1,0,7,530,1,536,1,533,5,441,7,442,2,441,24,0,29,30,1,31,50,32,1,0,66,719,1,18,75,0,4,710,1,711,6,0,16,721,1,711,19,0,15,538,1,539,3,597,1,0,2,598,1,539,4,0,4,440,1,441,1,690,1,533,9,548,1,683,1,514,2,0,4,726,1,727,1,0,4,560,1,533,7,557,1,515,1,441,24,690,1,557,1,533,8,0,4,728,1,729,1,0,4,511,1,512,2,531,1,532,1,533,5,441,6,442,1,0,2,448,1,441,23,0,29,30,1,31,50,32,1,0,66,710,1,711,75,0,4,710,1,711,6,0,16,721,1,711,19,0,15,538,1,539,4,0,2,538,1,539,4,0,4,730,1,557,1,533,14,0,4,726,1,731,1,0,5,560,1,533,8,515,1,441,22,690,1,533,9,0,5,732,1,729,1,0,4,679,1,548,3,533,6,441,2,0,8,440,1,441,4,442,1,0,12,448,1,441,3,0,30,30,1,31,50,32,1,0,66,710,1,711,1,722,19,711,55,712,1,0,2,733,1,711,7,712,1,713,15,711,20,0,15,538,1,539,4,549,2,539,5,0,4,634,1,623,1,536,1,533,10,564,1,565,1,623,1,0,4,726,1,731,1,727,1,0,5,560,1,533,8,557,1,515,1,441,18,690,1,557,1,533,9,0,5,728,1,729,2,0,4,560,1,533,6,565,1,623,2,0,10,440,1,441,4,0,14,440,1,441,2,0,30,30,1,31,50,32,1,0,66,710,1,0,20,721,1,711,55,712,2,711,44,0,15,538,1,539,11,0,4,530,1,531,1,623,1,532,1,533,9,565,1,531,2,0,4,726,1,731,2,727,1,0,4,553,1,533,10,557,1,515,2,441,12,690,1,515,1,557,1,533,10,559,1,0,4,728,1,729,3,0,4,560,1,533,5,564,1,537,1,531,2,0,10,440,1,441,4,0,14,440,1,441,2,0,30,30,1,31,50,32,1,0,66,710,1,0,20,721,1,711,101,0,15,538,1,539,11,0,4,734,1,531,2,735,1,736,9,537,1,531,1,737,1,0,4,726,1,731,3,727,1,0,5,560,1,533,11,557,2,515,8,557,2,533,12,0,5,738,1,739,1,740,3,0,4,741,1,736,5,742,1,537,1,737,2,0,62,30,1,31,50,32,1,0,66,710,1,0,20,721,1,711,101,0,31,734,1,531,2,735,1,736,9,537,1,531,1,737,1,0,4,726,1,731,4,727,1,0,5,560,1,533,33,0,5,743,1,739,1,744,4,0,4,741,1,736,5,742,1,537,1,737,2,0,62,30,1,31,50,32,1,0,66,710,1,0,20,721,1,711,101,0,31,734,1,531,2,735,1,736,9,537,1,531,1,737,1,0,4,726,1,731,5,727,1,0,5,553,1,533,30,559,1,0,5,743,1,745,1,746,1,744,4,0,4,741,1,736,5,742,1,537,1,737,2,0,62,30,1,31,50,32,1,0,66,710,1,0,20,721,1,711,40,722,12,711,49,0,31,734,1,531,2,735,1,736,9,537,1,531,1,737,1,0,4,726,1,731,6,727,1,0,6,560,1,533,27,0,6,743,1,745,2,746,1,744,4,0,4,741,1,736,5,742,1,537,1,737,2,0,62,747,1,748,51,0,65,749,1,711,1,0,20,721,1,711,39,722,1,0,13,710,1,711,47,0,31,734,1,531,2,735,1,736,9,537,1,531,1,737,1,0,4,726,1,731,7,727,1,0,6,553,1,533,24,559,1,0,6,743,1,745,3,746,1,744,4,0,4,741,1,736,5,742,1,537,1,737,2,0,48,750,1,751,13,748,52,751,14,0,50,749,1,711,2,0,20,721,1,711,39,0,14,710,1,711,47,0,34,538,1,539,2,752,1,736,6,537,1,531,1,737,1,0,4,726,1,731,8,753,1,0,8,553,1,533,18,559,1,0,8,754,1,745,4,746,1,744,4,0,4,741,1,736,5,742,1,537,1,737,2,755,1,0,9,756,1,757,13,0,18,750,1,757,5,748,80,6,40,712,10,711,3,0,20,721,1,711,39,0,14,710,1,711,47,713,1,0,33,538,1,539,2,758,1,736,6,537,1,531,1,737,1,0,4,726,1,731,9,753,1,727,1,0,9,553,1,533,12,559,1,0,9,743,1,759,1,745,5,760,1,761,4,0,4,741,1,736,5,742,1,537,1,737,3,755,2,0,7,747,1,748,13,0,18,762,1,748,85,18,40,711,13,0,20,721,1,711,39,0,14,710,1,711,48,712,9,0,24,538,1,539,7,758,1,736,1,537,1,531,1,737,1,0,4,726,1,731,11,753,1,727,1,0,8,553,1,533,10,559,1,0,8,743,1,759,1,745,12,0,4,741,1,736,5,742,1,537,1,737,5,0,7,747,1,748,13,0,18,762,1,748,85,18,40,711,13,0,20,721,1,711,39,0,14,710,1,711,57,0,24,538,1,539,8,752,1,537,1,531,1,737,1,0,27,634,1,623,9,0,27,741,1,736,5,742,1,537,1,737,5,755,3,0,4,747,1,748,13,0,18,762,1,748,85,18,40,711,13,712,1,713,19,711,40,0,14,710,1,711,57,0,24,538,1,539,8,752,1,537,1,531,1,737,1,0,27,530,1,531,9,0,27,741,1,736,5,742,1,537,1,737,8,0,4,747,1,748,13,0,18,762,1,748,85,18,40,711,73,0,14,710,1,711,57,0,24,763,1,764,8,765,1,766,1,537,1,531,1,0,26,511,1,531,10,512,1,0,25,767,1,768,7,537,1,531,8,0,3,750,1,748,14,0,18,762,1,748,85,18,40,711,73,0,14,710,1,711,57,0,21,769,1,770,1,771,1,764,9,765,1,768,1,766,2,770,4,772,1,773,13,518,1,512,7,531,12,512,8,774,1,773,16,768,8,775,1,776,8,520,2,751,1,748,15,0,18,762,1,748,85,18,40,711,73,0,14,710,1,711,57,0,21,763,1,764,11,765,1,768,3,764,4,765,1,768,12,777,1,537,1,531,27,778,1,768,25,736,8,539,2,748,16,0,18,762,1,748,85,18,40,711,41,722,25,711,7,0,14,710,1,711,57,0,21,779,1,780,10,781,1,768,4,764,4,765,1,768,12,777,1,537,1,531,27,778,1,768,25,736,8,539,2,748,16,751,1,0,17,747,1,748,85,18,40,711,40,722,1,0,26,710,1,711,5,0,14,710,1,711,57,0,21,782,1,768,15,764,4,765,1,768,12,777,1,537,1,531,27,778,1,768,25,736,8,539,2,748,17,757,17,748,86,18,40,711,40,722,1,0,26,710,1,711,5,713,1,0,12,749,1,711,58,0,21,782,1,768,15,764,4,765,1,768,12,777,1,537,1,531,27,778,1,768,25,736,8,539,2,748,120,18,40,711,40,722,1,0,26,710,1,711,6,712,12,711,59,0,21,783,1,777,3,768,12,764,4,765,1,768,13,766,28,768,26,736,8,539,2,748,120,18,40,711,13,0,9,710,1,711,17,722,1,0,26,710,1,711,77,0,21,634,1,623,4,784,1,768,10,764,4,765,1,768,67,736,8,539,2,748,120,18,40,711,13,0,9,721,1,711,17,722,1,0,26,710,1,711,27,722,9,711,5,722,1,0,17,721,1,711,17,0,21,530,1,531,4,784,1,768,10,764,4,765,1,768,67,736,8,539,2,748,120,18,40,711,13,0,9,721,1,711,17,722,1,0,26,710,1,711,26,0,10,721,1,711,4,0,19,710,1,711,16,0,21,530,1,531,4,784,1,768,10,764,4,765,1,768,67,736,8,539,2,748,120,18,40,711,13,0,9,721,1,711,17,722,1,0,26,710,1,711,25,722,1,0,11,710,1,711,3,0,19,710,1,711,16,0,21,530,1,531,4,784,1,768,10,764,4,765,1,768,67,736,8,539,2,748,120,18,40,711,13,0,9,721,1,711,17,722,1,0,26,710,1,711,25,722,1,0,11,710,1,711,3,0,19,710,1,711,16,0,21,530,1,531,4,784,1,768,10,764,4,765,1,768,13,764,9,765,1,768,44,736,8,539,2,748,120,18,40,711,13,0,9,721,1,711,17,722,1,0,26,710,1,711,25,722,1,0,11,710,1,711,3,0,19,710,1,711,16,0,21,530,1,531,4,784,1,768,10,764,4,765,1,768,13,764,9,765,1,768,44,736,8,539,2,748,120,18,40,711,13,0,9,721,1,711,17,722,1,0,26,710,1,711,25,722,1,0,11,710,1,711,3,0,19,710,1,711,16,0,21,530,1,531,4,778,1,777,3,768,7,764,4,765,1,768,13,764,1,0,4,785,1,764,3,765,1,768,4,565,1,623,3,778,1,768,4,565,1,623,3,778,1,768,26,736,8,539,2,748,102,786,1,0,13,762,1,748,3,18,40,711,13,0,9,721,1,711,17,722,1,0,26,710,1,711,25,722,1,0,11,710,1,711,3,0,19,710,1,711,16,0,21,530,1,531,4,623,4,784,1,768,6,764,4,765,1,768,13,787,1,0,4,785,1,764,3,765,1,768,4,537,1,531,3,778,1,768,4,537,1,531,3,778,1,768,26,736,8,539,2,748,31,786,15,748,17,786,13,748,26,786,1,0,13,762,1,748,3,18,40,711,9,0,2,710,1,711,1,0,9,721,1,711,18,713,25,712,1,711,26,722,1,0,11,710,1,711,3,0,19,710,1,711,16,0,21,530,1,531,8,784,1,768,6,0,3,785,1,765,1,768,9,777,4,787,1,0,4,785,1,787,3,788,1,777,4,537,1,531,3,778,1,777,4,537,1,531,3,778,1,777,1,768,1,777,3,565,1,623,2,784,1,768,9,565,1,623,3,784,1,768,3,736,8,539,2,748,30,0,17,747,1,748,14,786,1,0,13,747,1,748,25,786,1,0,13,762,1,748,3,18,40,711,8,0,4,710,1,713,9,711,71,722,1,0,11,710,1,711,3,0,19,710,1,711,16,0,21,530,1,531,8,778,1,777,6,0,4,782,1,768,9,565,1,623,3,0,9,634,1,623,4,531,4,623,5,531,4,623,6,531,3,778,1,777,9,537,1,531,3,784,1,768,3,736,8,539,2,748,30,0,17,747,1,748,14,786,1,0,13,747,1,748,25,786,1,0,13,762,1,748,3,18,40,711,8,0,4,710,1,711,80,722,1,0,11,710,1,711,3,0,19,710,1,711,16,0,21,530,1,531,8,623,7,0,4,782,1,768,9,537,1,531,3,0,9,530,1,531,26,623,10,531,4,784,1,768,3,736,8,539,2,748,30,0,17,747,1,748,14,786,1,0,13,747,1,748,25,786,1,0,13,762,1,748,3,18,40,711,8,0,4,710,1,711,80,722,1,0,11,710,1,711,3,0,19,710,1,711,16,0,120,762,1,748,28,0,17,747,1,748,14,786,1,0,13,747,1,748,25,786,1,0,13,762,1,748,3,18,40,711,8,0,258,747,1,748,27,0,17,747,1,748,14,786,1,0,13,747,1,748,25,786,1,0,13,762,1,748,3,18,40,711,8,0,258,747,1,748,27,0,17,747,1,748,14,786,1,0,13,747,1,748,25,786,1,0,13,762,1,748,3,18,40,711,8,0,258,747,1,748,27,0,17,747,1,748,14,786,1,0,13,747,1,748,25,786,1,0,13,762,1,748,3,18,40,711,8,0,258,747,1,748,27,0,17,747,1,748,14,786,1,0,13,747,1,748,25,786,1,0,13,762,1,748,3,18,40,711,8,0,258,747,1,748,27,0,17,747,1,748,14,786,1,0,13,747,1,748,25,786,1,0,13,762,1,748,3,18,40,711,8,0,258,762,1,786,27,751,1,0,15,750,1,786,16,0,13,762,1,786,26,751,1,0,12,762,1,786,3,709,40,722,8,0,987],\"samples\":\"7777555555700000000755570000777777777755555555555555557777777777777555575555570755557557757707777555555775557000077777777775555555555555555777777777777755555707555577705555555555555555555555555555555555555555555555555555555557000055555555057555755555555555577757555555555555555555555555555555555555777555175575555555755570555555555555571111111175555575555555555555555555555555555555555555555755517555555555555555055555555555555555555555555555555555555555555555555555555555555555555575555555755555555555570000000007555550555555555555555555555555555575555555557555555555555555555555555555555555555555555555555557555755555555555555555555555505555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555055555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555550555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555505755555575555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555055555555555575555555755555555555555555555555555555555555555555555555555555555555555555555555555555555557555555705555555555555555555555555555555555555555555555555555555555555555555557055555555555555555555555055555555555555555555555555555555555555555555555555555555555555555555555555555555555555555555507755555555557755555555557777777777755555555555555555777777777755555557755555555555555555555770775755557555555557555555555555577777777777557555555555555777777777777555555575555555557555555555555300000170555500000000000000055577555575557557000000000000000777555555555555555555555755575557757555535375557555555555555503775777000000000000007575577555555575555555575755555577007577351375555555555555555007577757757000000000000000000007550375555555551175755555555775555757555555555555550075775577000000000000000000005555555575511775555755555055775755555557555750077777777777775555555557555557000000537755575777577551515151715753775577505007777557755555555555555575555700000053555551755555050077575577555555555555555150000007155557335555505007757557755555555555555515000000335555117557555555555555555500000557755777000770077775777555755575555555555157755553755511575557555555555557555500055553717555555555107757577757000075555555555555557000071111555550000005050500075757715555555557007757555575557555555555555555555755577777773077775500775500555771775555575550055755775557755570000000000000000000000000077555557557501515555115555007557000000757773710000057755555555575500000000000000000000000000077755555575555755715155551177550050100057770000055555555110000000000000000000000000055555155555555151553175750050137775711055555550000000555555750330000000000000000000000000055500000555555515777315500531331175555110771171755000005557515375555577000000000000000000000000007351510000007575771175555555005313311755555507777550055555755557575575575705555555507777555000055755715555555500703355555770755555555555555575555555555553131311111555511111355771550311757577755555711175555711175003315557511755500000075577777777000000000000075555557555555555555555555577777135555555117755055777500000000000555555555575555775575555555555555555555511555555511555751535151515151515151533155557577555555577755510305755755555555555555555555557535117711173310505050007757505050705555555577507010755757777555555555357730550555555555555555555555557100000330707010775755070707557777507775575577775555575531305505555555555555555755575101010000075557505551305770755555555555555515555113000501013111110033011370555330555055555705555555551507557730005050557555700330575055513055507555555755557555555551775557555551505555555757555775555353557575505551307550555555555555755557557111755555577771505755571575555757755755555775573705551073505755055555555555555555555555555331330755570070501750505070077755150555110075550755555555555555555555555555755555515000050115055531110115550755555555555555555555555553155755377000075773705551111101375755555555555575555755555555555557755170505030757555055537750110333135555555555557755557555555555755757555555575555575151511177557507577755550555775550310355555555555557550555555555057555555555555515775751515351515111113177737077755555300775555555555755575505555555550575175555555755557771775555777155555530055555555555555550555505515555555511131111111111111113113730333077775555757555557557555755557555577555557575551131111111111111111111130777555531175557555555555555555555555555575050535557555555555555700000311111111111111111111013037537777555555555557555555555555555555550707755555555555555000311131311111111111115557511555555555555750555555555555555555555775555555555557300055503517757015555555555555555555555555555575555575555557757055555555555555007755577575750000757555550175575575555775555555555750505050575555557555555755755055555555555557300057755555555555077757755775573507555755555555555550505057555553575555577575575557535555555555555573000555555555555550370755771703115151575555555555555757505050505757557775737575557703755707705557755555575555115750557077555555555555775555555551555577055055755777031375755557555775555755573500005550755555755555575753700000000077755550550557100301317557577555555557555757111113050000000050505055555500505050505050505055557555735575555005505755577175757755755555575555755557555500555755755557555555555555051555555077570555575517571117555555555557755555555535555555557557575755557555550515555550055005757355507555555555555555555555555555555775555555551555555550515555550750555715555755555757557575757555755555555753575555575555755755555555555755555505155555507505500755730000555551157575557555057575555555575755555505157755507575555555557500300007577555775577755755575555555555057575555555555777777555577555555751515755775575557555575755557535555073555550755555555555573705070000075775755557777757577555577557555557555557755555555557555557777555575053555557555755505757555555557155757575735555507555555555555577050735555557700000755555757737355555500117755557577755555557757555755177555755577557555577555557535555757055507555555555555550000000007755557557555555570000000055555500000000555555577557555577737555755550075757755555755577535555557355507555555555555550000000755755535755555700000077557755557777000000005555555575000007555755505570555107555557555575355555555550757555555555557303000000555577775575300007755775555555555577777000055555555100770007555530757705107757553575775557573555550753155555557513330000000555557751500777755515555550557777005555555510055000775555317515775055575575555551577555055031111110000000555555557007777575555555555777770000557773700550005755557555555775555555757050005555755571555555755775555575755575775355570777700000000075575135757000775555555555555557755000057777005500055055555535157555555507000035555051557555555555775557575555575515555575557777555557755557555575555077575077555055555555555555550005555570055000550575575755555577557050000155550517575555715557575555555555155755755577555575555555575757577777555555557775557577555555557555755555555575751515755775555575757775755351300735050505030705555515555051007777055555515550551555555555555555555557755557757755515157751775515157557775555775555555555055575555555555555351330757075555071055775355550517755555577505557557555757555555555555555555555555555555555155505555555555555555555555555555555555577755307507075555071017575555505155555577077555555755575557700000055555555555555555555555555555155555555555555555555555755555555575355077755575577577505577555570730000000005555555555055055000555555557711117757755555557705157755555575575577117755555555575351515151515077055555555555507500000000000000000000555555555555755575000555755757755555555575575555555577757555555575555550000000000000000000000000000000000000000000557111117555755575000555555777777515555555555555555775555575557555555000000000000000000000000000000000000000000055555055077000555551555555555555555557771115557575557555557300000000000000000000000000000000000000000005555555757577000707755773000117757505555555557777700077555115755557700000000000000000000000000000000000000000005555555555775750505057000077775555505555555577770005050557330000000000000000005555555555555555575557555557555555705070550000000077775755555555775555000505055000000000000000000555555555555711111755555555555555500507700000000005557555557330000050505575573755555755555555555555557555500000000000000555755555555555555555555555555557000555505050577075573755555555555555555555555555500000000000000555700000007555555555555555555555555555755700000500000000000000755700000000000000050505050507075551555555555555555555555555555500000000000000555555555555755555555575555555555555555555537351517171151715153555555555505351515151515150505050505555755555575555555555555555555555555550000000000000055575557555555707555557555555755555515151515115151515351515151515151515153515151515151515050505050555555555555555555555555555555555555555000000000000005555555555575555757111777555555353515151151515153711113117351535351535151515151515150505050505555555555555555555555555555555557555570000000000000055555555555555555555555555505053535135151535353351553515535151535153515150505050505555555557555557555755555755555550500000000000000555555555555555555555555557550507153735357755555555050505550505070707555555555555555555555050000000000000055755755557555555555755555557777555755555555555555555555550500000000000000557555555577555775555557070000000000000057\"}")}

;
'use strict';
function furnishExecutive(K,props){
  const {T,PI,instance,label,texMat,paint,grit,halo,white,metal,wood,stone}=K;
  const sin=Math.sin,cos=Math.cos;
  let seed=190023;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const stock=new Map(),cube=new T.BoxGeometry(),sheet=new T.PlaneGeometry(),pin=new T.CylinderGeometry(1,1,1,K.mobile?8:14);
  // Indexed, uniformly rounded edges. Radius is expressed in scene units on every face.
  function rounded(w,h,d,r,n=2){
    // One bevel on small hard edges and two on upholstery. Extra loops
    // on the piping were smaller than a pixel, even from the seat edge.
    n=Math.min(n,K.mobile||r<=.036?1:2);
    const key=[w,h,d,r,n].join('/');
    if(stock.has(key))return stock.get(key);
    const seg=n*2+1,g=new T.BoxGeometry(w,h,d,seg,seg,seg);
    const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv;
    const size=[w,h,d],inner=size.map(m=>m/2-Math.min(r,Math.min(...size)*.485));
    const R=w/2-inner[0];
    for(let i=0;i<P.count;i++){
      const raw=[P.getX(i),P.getY(i),P.getZ(i)];
      const dv=raw.map((v,j)=>Math.sign(v)*Math.max(0,(Math.round(Math.abs(v)*seg/size[j]-.5))/n));
      const l=Math.hypot(...dv)||1,normal=dv.map(k=>k/l);
      const p=raw.map((v,j)=>Math.sign(v)*inner[j]+R*normal[j]);
      const a=N.getX(i),b=N.getY(i),c=N.getZ(i);
      U.setXY(i,.5+(a?-a*p[2]/d:(c||1)*p[0]/w),.5+(b?-b*p[2]/d:p[1]/h));
      P.setXYZ(i,...p);N.setXYZ(i,...normal);
    }
    stock.set(key,g);return g;
  }
  function wrapTexture(blue){
    return texMat(paint(512,512,(c,w,h)=>{
      c.fillStyle=blue?'#5d7893':'#dad5cc';c.fillRect(0,0,w,h);
      const lines=blue?[0,512]:[0,156,331,512];
      for(let j=0;j<lines.length-1;j++){
        const z=lines[j],H=lines[j+1]-z;
        const cols=blue?[0,512]:j===0?[0,228,512]:[0,158,344,512];
        for(let k=0;k<cols.length-1;k++){
          const x=cols[k],W=cols[k+1]-x;
          c.fillStyle=blue?'#436084':['#e1dcd8','#ebe6e2','#d9d6d2','#eae9e7'][(j+k)%4];
          c.fillRect(x,z,W,H);
          const g=c.createLinearGradient(x,z,x+W,z);
          for(const [p,a] of [[0,.36],[.013,.1],[.08,.02],[.27,.04],[.83,.01],[.98,.065],[1,.32]])g.addColorStop(p,'rgba(42,39,39,'+a+')');
          c.fillStyle=g;c.fillRect(x,z,W,H);
          if(!blue){
            c.fillStyle='#8d77662e'; c.fillRect(x+3,z+H-5,W-6,6);
            c.fillStyle='#87796c29';c.fillRect(x+W*.42,z,16,H);
            c.fillStyle='#fcf5e765';c.fillRect(x+W*.42,z,3,H);
            c.fillStyle='#f8f7f580';c.fillRect(x+3,z+3,W-6,3);
          }
        }
      }
      if(!blue){
        c.fillStyle='#4165a3ba';
        for(const [x,y,a,b] of [[10,34,107,9],[11,23,7,7],[80,19,6,11],[309,13,19,30],[365,11,8,58],[375,12,95,8],[285,413,10,99],[33,305,11,84],[286,376,10,26],[358,121,7,11],[399,324,76,7]])c.fillRect(x,y,a,b);
        c.fillStyle='#ffffff63';c.fillRect(66,234,71,47);
        c.fillStyle='#55556275';for(let j=0;j<24;j++)c.fillRect(72+2.4*j,243,rnd()*2.2,16);
        for(let j=0;j<3;j++)c.fillRect(73,264+j*4,31+14*rnd(),1);
      }else{
        for(let j=0;j<14;j++){c.fillStyle='#17283b6d';c.fillRect(10+j*37,6,3,505);c.fillStyle='#aec8e62e';c.fillRect(13+j*37,6,3,505)}
        c.strokeStyle='#0f17257c';c.lineWidth=7;c.strokeRect(11,11,490,490);
      }
      for(let i=0;i<410;i++){
        const h=rnd()*512,l=rnd()*420-180;
        c.lineWidth=.5+rnd()*2;c.strokeStyle=rnd()<.3?'#2826310e':'#fefcf618';
        c.beginPath();c.moveTo(l,h);c.lineTo(l+96+240*rnd(),h+(rnd()-.5)*25);c.stroke();
      }
      for(let j=0;j<5;j++){
        const g=c.createLinearGradient(0,102*j,0,102*j+100);
        g.addColorStop(0,'#16192612');g.addColorStop(.03,'#ffffff29');g.addColorStop(1,'#ffffff00');
        c.fillStyle=g;c.fillRect(0,102*j,w,101);
      }
      const g=c.createLinearGradient(0,0,0,512);
      for(let [p,a] of [[0,.24],[.04,.03],[.65,.01],[.96,.14],[1,.29]])g.addColorStop(p,'rgba(19,20,26,'+a+')');
      c.fillStyle=g;c.fillRect(0,0,w,h);grit(c,w,h,19);
    }));
  }
  const cling=wrapTexture(false),fabric=wrapTexture(true);
  const leather=new T.MeshPhongMaterial({color:0xfffcf6,specular:0x8f7464,shininess:18,vertexColors:true,map:paint(384,256,(c,w,h)=>{
    let g=c.createLinearGradient(0,0,0,h);
    for(let [p,col] of [[0,'#8d766b'],[.08,'#f4ebe2'],[.18,'#fffefa'],[.31,'#ead9c9'],[.81,'#cfbda9'],[1,'#755d58']])g.addColorStop(p,col);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<160;i++){
      let x=rnd()*w,y=rnd()>.5?0:h;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+(rnd()-.5)*17,y===0?rnd()*76:h-rnd()*93);c.strokeStyle=rnd()>.5?'#3c0e0212':'#fff3df2a';c.lineWidth=.44+1.22*rnd();c.stroke();
    }
    const glow=c.createRadialGradient(165,42,5,175,42,137);
    glow.addColorStop(0,'#fffffff1');glow.addColorStop(.64,'#f7cfa522');glow.addColorStop(1,'#f7cfa500');
    c.fillStyle=glow;c.fillRect(0,0,w,h);
    c.fillStyle='#3412042c';c.fillRect(0,0,2,h);c.fillRect(w-2,0,2,h);
    for(let x=0;x<w;x+=7){c.fillStyle='#fff5ce6b';c.fillRect(x,h-12,3,1.6)}
    grit(c,w,h,19);
  })});
  const ad=label('executive-citrus',(c,w,h)=>{
    const gradient=c.createLinearGradient(0,0,w,h);gradient.addColorStop(0,'#27c5cf');gradient.addColorStop(.38,'#91fff8');gradient.addColorStop(1,'#00abc5');
    c.fillStyle=gradient;c.fillRect(0,0,w,h);
    for(let j=0;j<114;j++){
      c.strokeStyle='rgba(255,255,255,'+(.12+rnd()*.55)+')';c.lineWidth=1+rnd()*2;c.beginPath();c.arc(w*rnd(),rnd()*h,rnd()*8+1,0,PI*2);c.stroke();
    }
    function orange(x,y,r){
      c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle='#ffb220';c.fill();
      c.beginPath();c.arc(x,y,r*.91,0,2*PI);c.fillStyle='#fff9cb';c.fill();
      for(let i=0;i<10;i++){
        c.beginPath();c.moveTo(x,y);c.arc(x,y,r*.82,i*PI/5+.03,(i+1)*PI/5-.03);c.closePath();c.fillStyle=i%2?'#ffe55c':'#ffc625';c.fill();
      }
    }
    orange(38,652,167);orange(w-14,312,124);orange(78,194,53);
    c.save();c.translate(w*.5,h*.54);c.rotate(.32);c.fillStyle='#ffffff6b';c.fillRect(-106,-211,220,439);
    const body=c.createLinearGradient(-120,0,120,0);
    for(let [p,v] of [[0,'#df9026'],[.14,'#ffbd1c'],[.34,'#fff697'],[.56,'#ffd62a'],[1,'#f69712']])body.addColorStop(p,v);
    c.fillStyle=body;c.beginPath();c.roundRect(-114,-200,228,412,32);c.fill();
    c.fillStyle='#fafafa';c.fillRect(-94,-204,188,13);c.fillRect(-92,204,184,10);
    c.fillStyle='#fffadf';c.beginPath();c.moveTo(-113,-73);c.lineTo(113,-119);c.lineTo(113,26);c.lineTo(-113,70);c.fill();
    c.rotate(-.19);c.fillStyle='#f9a020';c.textAlign='center';c.font='italic bold 78px Cond,Arial';c.fillText('SOL',2,1);
    orange(-12,115,48);c.restore();
    c.fillStyle='#fffffff0';c.font='italic 600 85px Cond,Arial';c.textAlign='center';c.fillText('S O L',w*.51,114);
    c.font='600 31px Cond,Arial';c.fillText('C I T R U S',w*.5,h-32);
    grit(c,w,h,8);
  },480,850);
  const kinds=new Set(['pallet','bluebox','case','couch','coffee','vend']);
  const iron='#202732',black='#10161b',silver='#89949e',brass='#cc9654',seam='#6b311d';
  for(const b of props){
    if(!kinds.has(b.kind))continue;
    const a=b.rot||0,flipped=Math.abs(sin(a))>.71;
    const W=flipped?b.d:b.w,D=flipped?b.w:b.d,Y=b.base||0,H=b.h-Y;
    const loc=(x,y,z)=>[b.x+x*cos(a)+z*sin(a),Y+y,b.z-x*sin(a)+z*cos(a)];
    function B(x,y,z,w,h,d,c,m=metal,r=0,ry=0,rz=0,rx=0,lit=true,n=2){
      if(r>0)instance(rounded(w,h,d,r,n),...loc(x,y,z),1,1,1,c,a+ry,rz,rx,m,lit);
      else instance(cube,...loc(x,y,z),w,h,d,c,a+ry,rz,rx,m,lit);
    }
    const L=(x,y,z,w,h,d,c)=>B(x,y,z,w,h,d,c,white,0,0,0,0,false);
    const C=(x,y,z,r,h,c,rx=0)=>instance(pin,...loc(x,y,z),r,h,r,c,a,0,rx);
    if(b.kind==='pallet'||b.kind==='bluebox'){
      const blue=b.kind==='bluebox',foot=blue?.043:.096,belt=blue?.031:.018;
      B(0,foot/2,0,W-.056,foot,D-.056,blue?'#973426':'#534638');
      if(!blue){
        B(0,foot*.76,0,W-.023,foot*.43,D-.02,'#9a8870',wood);
        for(let s of [-1,1])for(let i of [-1,1]){
          B(W*.216*s,foot*.3,D*.5*i-.026*i,W*.235,foot*.49,.01,black);
          B(W*.5*i-.026*i,foot*.3,D*.216*s,.01,foot*.49,D*.235,black);
        }
      }
      const h=H-foot-.008,col=blue?'#c0d2ea':'#fffbf8';
      B(0,foot+h/2,0,W-.012,h,D-.012,col,blue?fabric:cling,.024);
      for(let i of [-1,1]){
        const off=i*(blue?.34:.306);
        B(W*off,foot+h/2,0,belt,h+.004,D-.002,blue?'#2b394b':'#575860',white);
        B(0,foot+h/2,D*off,W-.002,h+.006,belt,blue?'#252d40':'#605e64',white);
        if(blue)B(0,H*.48,0,W,.032,D,'#273142');
        if(!blue)for(let s of [-1,1])B(W*off,H*.152,D*.5*s,belt*1.58,.059,.009,'#979597');
      }
    }else if(b.kind==='case'){
      B(0,H*.45,0,W*.976,H*.85,D*.975,'#373c42',metal,.038);
      B(0,H*.847,0,W*.99,H*.055,D*.99,black);
      B(0,H*.93,0,W,H*.14,D,'#48515c',metal,.023);
      B(0,H*.065,0,W*.98,H*.085,D*.99,'#a7422e');
      B(0,H+.001,0,W*.75,.01,D*.67,iron);
      for(let i of [-1,1]){
        B(0,H*.64,i*D*.484,W*.355,H*.125,.036,black);
        B(0,H*.645,i*D*.502,W*.255,H*.056,.029,silver);
        B(i*W*.489,H*.63,0,.034,H*.145,D*.4,black);
        for(let s of [-1,1]){
          B(s*W*.425,H*.49,i*D*.446,W*.106,H*.97,D*.115,iron);
          B(s*W*.323,H*.49,i*D*.49,W*.073,H*.7,D*.036,'#48515b');
          B(s*W*.32,H*.846,i*D*.506,W*.076,H*.182,.031,'#78808a');
          B(s*W*.32,H*.879,i*D*.527,W*.047,H*.09,.016,iron);
        }
      }
      for(let i=-2;i<=2;i++)B(W*.135*i,H+.009,0,.018,.015,D*.52,'#41484d');
    }else if(b.kind==='couch'){
      const arm=Math.min(W*.117,D*.218),n=Math.max(1,Math.round((W-2*arm)/.816)),seat=(W-2*arm)/n;
      const ox=W/2-arm*.5,upper=Y>.5;
      for(let f of [-1,1])for(let s of [-1,1]){
        C((W/2-arm*.62)*s,.064*H,D*.398*f,.032,.128*H,'#4c3f38');
        C((W/2-arm*.62)*s,.023*H,D*.398*f,.035,.028*H,brass);
      }
      B(0,H*.253,0,W-.048,H*.295,D*.95,upper?'#31444d':'#a4502c',leather,.058);
      B(0,H*.556,-D*.379,W-.058,H*.72,D*.238,upper?'#2c3d45':'#994622',leather,.091);
      for(let i=0;i<n;i++){
        const u=-W/2+arm+seat*(i+.5);
        B(u,H*.45,D*.087,seat-.011,H*.202,D*.764,upper?'#49616b':'#c16b43',leather,.076,0,0,0,true,3);
        B(u,H*.754,-D*.276,seat-.011,H*.468,D*.302,upper?'#4e646e':'#c56b42',leather,.109,0,0,-.145,true,3);
        B(u,H*.413,D*.468,seat-.102,.006,.006,upper?'#6b828c':'#e39164');
        B(u,H*.89,-D*.137,seat*.76,.009,.011,upper?'#738b96':'#d87545');
      }
      for(const s of [-1,1]){
        B(ox*s,H*.413,0,arm*.923,H*.527,D*.949,upper?'#394f59':'#b45730',leather,.069);
        B(ox*s,H*.682,D*.058,arm*1.14,H*.229,D*.862,upper?'#465b66':'#bd6742',leather,.101,0,0,0,true,3);
        B(ox*s,H*.592,D*.456,arm*.65,.009,.011,upper?'#20323c':seam);
      }
      if(Y===0&&b.x>0&&b.z> -9&&Math.cos(a)<-.7){
        const q=W*.21,v=.134;
        B(q,H*.553+.128,v,.38,.256,.36,'#dad1bf',metal,.009);
        B(q,H*.553+.132,v,.044,.265,.362,'#8d96aa',white);
      }
    }else if(b.kind==='coffee'){
      B(0,.051,0,W*.93,.056,D*.864,'#3b322e',metal,.019);
      for(let i of [-1,1])for(let j of [-1,1])B(W*.424*i,H*.47,D*.381*j,.041,H*.77,.041,brass);
      B(0,H-.085,0,W*.974,.069,D*.969,'#39332f',metal,.018);
      B(0,H-.031,0,W,.062,D,'#303b40',metal,.018);
      B(-W*.213,H+.028,.012,.359,.047,.222,'#333f48',metal,.012,.16);
      B(-W*.213,H+.054,.012,.309,.009,.184,'#aebdc6',white,0,.16);
      C(W*.216,H+.035,-D*.09,.05,.069,silver);
      C(W*.216,H+.121,-D*.09,.036,.10,'#a3b8c6');C(W*.216,H+.182,-D*.09,.027,.035,'#688ba2');
    }else if(b.kind==='vend'){
      B(0,H*.507,0,W,H*.986,D,iron,metal,.027);
      B(0,H*.047,0,W*.91,H*.094,D*.968,black);
      B(-W*.122,H*.592,D*.482,W*.744,H*.765,D*.136,'#46585e',metal,.013);
      instance(sheet,...loc(-W*.122,H*.608,D*.551),W*.679,H*.706,1,'#ffffff',a,0,0,ad,false);
      L(-W*.122,H*.966,D*.557,W*.694,H*.009,.023,'#ffc938');
      halo(...loc(-W*.125,H*.566,D*.577),W*1.231,H*1.07,'#92eeff',a);
      B(-W*.128,H*.148,D*.502,W*.61,H*.122,.04,black);
      B(-W*.128,H*.173,D*.529,W*.542,H*.055,.026,'#33424c');
      B(W*.365,H*.57,D*.506,W*.235,H*.78,.041,'#323d45');
      B(W*.365,H*.642,D*.532,W*.19,H*.201,.029,'#14191e');
      L(W*.365,H*.703,D*.552,W*.134,H*.036,.009,'#7dbebe');
      for(let i=0;i<4;i++)for(let j=-1;j<=1;j++)B(W*(.365+.043*j),H*(.654-i*.027),D*.555,W*.03,H*.018,.013,'#aeb2b1');
      B(W*.365,H*.439,D*.536,W*.154,H*.031,.026,black);
      for(let j of [-1,1])for(let i=0;i<7;i++)B(W*.502*j,H*(.081+i*.022),-D*.09,.012,H*.012,D*.5,black);
    }
  }
}

;
'use strict';
// All of the planting is static. The leaves share one atlas and one double-sided material.
function growExecutive(K,props){
  const {T,box,neon,instance,texMat,paint,grit,face,white}=K;
  const {sin,cos,PI,pow}=Math, tau=PI*2;
  let seed=658931;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(rnd()*a.length)];
  const rgb=(c,f)=>new T.Color(c).multiplyScalar(f);
  const graphite=texMat(paint(512,384,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w*.28,h);
    g.addColorStop(0,'#ebe9df');g.addColorStop(.64,'#c3c6c7');g.addColorStop(1,'#8a9096');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<32;i++){
      let x=w*rnd(),y=h*rnd();
      for(let j=0;j<80;j++){
        x+=rnd()*8-4;y+=rnd()*5-2.5;
        c.fillStyle=rnd()>.21?'#43332b0b':'#ffd48636';c.fillRect(x,y,rnd()*4,rnd()*3);
      }
    }
    grit(c,w,h,20);
  }));
  const aggregate=texMat(paint(512,192,(c,w,h)=>{
    c.fillStyle='#c4b297';c.fillRect(0,0,w,h);
    for(let i=0;i<10000;i++){
      c.fillStyle=pick(['#211b1458','#fff9eb85','#886d5a33','#37251075']);c.fillRect(w*rnd(),h*rnd(),.6+rnd()*2.8,1.4+rnd());
    }
    for(let i=0;i<9;i++){
      const g=c.createRadialGradient(32+i*57,h*.5,0,32+i*57,h*.5,90);g.addColorStop(0,'#181e10df');g.addColorStop(1,'#181e1000');
      c.fillStyle=g;c.fillRect(i*57-79,0,212,h);
    }
    grit(c,w,h,30);
  }));
  // Grayscale leaf surfaces. Longitudinal UV follows the curved rib, with veins across the folded sides.
  const leafAtlas=paint(1024,1024,(c,w,h)=>{
    for(let i=0;i<4;i++){
      c.save();c.translate(256+512*(i%2),500+512*(i>>1));c.scale(1,-1);
      const g=c.createLinearGradient(0,0,0,488);
      g.addColorStop(0,'#666');g.addColorStop(.3,'#b9b9b9');g.addColorStop(.65,'#f9f9f9');g.addColorStop(1,'#c6c6c6');
      c.fillStyle=g;c.fillRect(-252,-7,504,502);
      const cross=c.createLinearGradient(-245,0,245,0);
      cross.addColorStop(0,'#17171747');cross.addColorStop(.39,'#eee3');cross.addColorStop(.494,'#08080850');cross.addColorStop(.5,'#fff8');cross.addColorStop(.514,'#12121233');cross.addColorStop(.78,'#eeeeee14');cross.addColorStop(1,'#2226');
      c.fillStyle=cross;c.fillRect(-252,-7,504,502);
      for(let s of [-1,1]){
        const N=i===0?13:31;
        for(let t=0;t<N;t++){
          let y=(t+.22)*460/N;
          c.beginPath();c.moveTo(0,y);c.quadraticCurveTo(s*(65+rnd()*34),y+4,s*245,y+45+rnd()*21);
          c.lineWidth=i===0?3.3:1.6;c.strokeStyle='#eeeeee65';c.stroke();
          c.lineWidth=1.1;c.strokeStyle='#00000033';c.stroke();
        }
      }
      c.strokeStyle='#fffff3b3';c.lineWidth=i===0?6:3;c.beginPath();c.moveTo(0,0);c.lineTo(0,482);c.stroke();
      if(i===0){
        c.globalCompositeOperation='destination-out';c.fillStyle='white';
        for(let side of [-1,1])for(let k=0;k<5;k++){
          let y=64+67*k+rnd()*21,x=side*(41+rnd()*48);
          c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(side*110,y+22,side*253,y+31+k*8);
          c.lineTo(side*253,y+7+k*9);c.quadraticCurveTo(side*160,y+2,x,y);c.fill();
          if(k>0&&k<4){c.beginPath();c.ellipse(side*(32+rnd()*35),y-23,5+rnd()*5,9+rnd()*9,side*.51,0,tau);c.fill()}
        }
      }
      c.restore();
    }
    grit(c,w,h,16);
  });
  const leafMat=texMat(leafAtlas,{side:T.DoubleSide,alphaTest:.46});
  const stalk=new T.CylinderGeometry(.72,1,1,4,1,true);
  function stem(x,y,z,u,v,w,a,c){
    const h=Math.hypot(u,v,w);
    if(h<.001)return;
    instance(stalk,x+u/2,y+v/2,z+w/2,a,h,a,c,Math.atan2(u,w),0,Math.acos(v/h),white,false);
  }
  // Pen for bent leaf meshes. Each small mesh is submitted to the station batch, never a separate draw call.
  function leaves(atlasId){
    const p=[],uv=[],idx=[];
    return {
      vertex(X,Y,Z,s,t){
        p.push(X,Y,Z);
        uv.push((256+(atlasId%2)*512+s*238)/1024,1-(500+(atlasId>>1)*512-t*488)/1024);
        return p.length/3-1;
      },
      tri(a,b,c){idx.push(a,b,c)},
      quad(a,b,c,d){idx.push(a,b,c,b,c,d)},
      emit(color){
        const m=new T.BufferGeometry();
        m.setAttribute('position',new T.Float32BufferAttribute(p,3));
        m.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        m.setIndex(idx);m.computeVertexNormals();
        instance(m,0,0,0,1,1,1,color,0,0,0,leafMat,false);
      }
    };
  }
  function frond(x,y,z,az,len,elev,bend,color){
    const mesh=leaves(2),X=sin(az),Z=cos(az),N=K.mobile?(len>.9?10:7):len>.9?15:11,spread=.144+rnd()*.051,tilt=rnd()*.23;
    const rib=t=>{
      const q=elev-bend*t,h=len/bend*(cos(q)-cos(elev)),r=len/bend*(sin(elev)-sin(q));
      return [x+X*r,y+h,z+Z*r];
    };
    // The central stalk and paired pinnae lie along a continuous curved axis.
    for(let j=0;j<=N;j++){
      const t=j/N,[cx,cy,cz]=rib(t),r=len*(.006-.0046*t);
      const k=mesh.vertex(cx+Z*r,cy,cz-X*r,-.12,t);mesh.vertex(cx-Z*r,cy,cz+X*r,.12,t);
      if(j)mesh.quad(k-2,k-1,k,k+1);
    }
    for(let side of [-1,1])for(let j=0;j<N;j++){
      const t=.06+.867*(j+.36*rnd())/N;
      
      const span=len*spread*(.72+.5*rnd())*pow(sin(PI*t),.51);
      const width=len*(.018+.01*rnd())*(1-.38*t)*(K.mobile?1.35:1);
      const lean=.056+t*.106,twist=(rnd()-.52)*.022;
      for(let k=0;k<3;k++){
        const f=k*.5,[rx,ry,rz]=rib(t+lean*f),reach=f*span*side;
        const u=rx+Z*reach,v=ry+span*(.41*f-(.65+tilt)*f*f),w=rz-X*reach;
        const m=k===2?0:width*(k===1?1:.62),angle=elev-t*bend;
        const a=mesh.vertex(u+X*cos(angle)*m,v+sin(angle)*m+twist,w+Z*cos(angle)*m,-.73,f);
        mesh.vertex(u-X*cos(angle)*m,v-sin(angle)*m-twist,w-Z*cos(angle)*m,.76,f);
        if(k===1)mesh.quad(a-2,a-1,a,a+1);
        if(k===2)mesh.tri(a-2,a-1,a);
      }
    }
    mesh.emit(color);
  }
  function palm(x,y,z,h){
    const start=rnd()*tau,compact=h<1.6;
    for(let n=0;n<(compact?1:2);n++){
      const a=start+n*2.4,ht=h*(n===0?.42:.24+rnd()*.16),dx=cos(a)*.093*h,dz=sin(a)*.057*h;
      stem(x,y-.04,z,dx,ht+.04,dz,h*.013,'#524b22');
      for(let j=0;j<7;j++){
        const f=j/6,az=a+2.4*j+.23*rnd();
        frond(x+dx,y+ht-.16*h*f,z+dz,az,h*(.77-.26*f+.06*rnd()),1.53-.82*f+.07*rnd(),.72+.78*f,
          rgb(pick(['#4c8d25','#307415','#337222','#639d2b','#30621a']),(1.22-.67*f)*(n===0?1:.78)));
      }
    }
  }
  function rosette(x,y,z,h,red=false){
    const phase=rnd()*tau,count=red?10:9;
    for(let j=0;j<count;j++){
      const f=j/(count-1),a=phase+2.4*j,X=sin(a),Z=cos(a),n=h*(.72+.37*rnd());
      let stemH=n*(.48-.27*f),reach=n*(.079+.29*f),div=K.mobile?4:red?6:7;
      const dx=reach*X,dz=reach*Z;
      stem(x,y-.04,z,dx,stemH+.04,dz,.008*n,red?'#873517':'#416622');
      const w=n*(red?.11:.181)*(.8+.36*rnd()),l=n*(.5+.18*rnd());
      const pitch=1.03-1.46*f+.38*(rnd()-.5),bend=1.08+rnd()*.58,roll=(rnd()-.5)*1.27;
      const mesh=leaves(red?1:(j%3===0?3:0));
      for(let k=0;k<=div;k++){
        const t=k/div,angle=pitch-bend*(t-.5),r=l/bend*(sin(pitch+bend/2)-sin(angle));
        const ry=l/bend*(cos(angle)-cos(pitch+bend/2));
        const width=w*pow(Math.max(.001,sin(PI*t)),red?.83:.62)*(red?.75+t*.5:1.27-.62*t);
        const twist=roll+.19*sin(t*tau);
        for(let side of [-1,0,1]){
          let edge=width*side;
          const p=mesh.vertex(x+dx+X*r+Z*edge*cos(twist),y+stemH+ry+edge*sin(twist)-Math.abs(edge)*.16,z+dz+Z*r-X*edge*cos(twist),side,t);
          if(k&&side!==-1)mesh.quad(p-4,p-3,p-1,p);
        }
      }
      const color=red?pick(['#bd4116','#df5b1c','#c78423','#a72817','#db8224']):pick(['#577e22','#679427','#3b7421','#438628','#578636']);
      mesh.emit(rgb(color,(1.23-.65*f)*(.82+rnd()*.38)));
    }
  }
  function shell(x,y,z,w,h,d,cutX,cutZ,color,material){
    const shape=new T.BoxGeometry(w,h,d),a=shape.attributes.position;
    for(let i=0;i<a.count;i++){
      if(a.getY(i)>0)a.setXYZ(i,a.getX(i)*(1-2*cutX/w),a.getY(i),a.getZ(i)*(1-2*cutZ/d));
    }
    shape.computeVertexNormals();instance(shape,x,y+h/2,z,1,1,1,color,0,0,0,material,true);
  }
  for(const b of props){
    if(b.kind!=='pot'&&b.kind!=='planter')continue;
    const {x,z,w,d,h}=b,base=b.base||0,H=h-base,pot=b.kind==='pot';
    const [sx,sz]=pot?[.048,.046]:planterInset(w,d),W=w-2*sx,D=d-2*sz;
    box(x,base+.053,z,w-.056,.105,d-.05,'#0b1116');
    box(x,base+.104,z,w,.039,d,'#393732');
    shell(x,base+.12,z,w,H-.212,d,sx,sz,pot?'#393939':'#373e42',graphite);
    box(x,h-.106,z,W+.042,.057,D+.048,'#181e20');
    neon(x,h-.071,z,W+.062,pot?.019:.039,D+.065,pot?'#b58b4b':'#dba242');
    box(x,h-.027,z,W+.076,.058,D+.077,'#41413b');
    face(x,h+.004,z,W-.09,D-.09,aggregate,0,-PI/2);
    if(!pot){
      const sections=Math.max(2,Math.round(w/1.75));
      for(let j=1;j<sections;j++){
        const u=x+W*(j/sections-.5);
        for(let f of [-1,1]){
          const angle=f*Math.atan2(-sz,H-.212);
          box(u,base+.12+(H-.212)/2,z+f*(d/2-sz/2),.012,Math.hypot(H-.212,sz),.006,'#1a2020',0,0,angle);
          neon(u,h-.109,z+f*(D/2+.033),.034,.088,.012,'#af823b');
        }
      }
      let clusters=Math.max(1,Math.round(W/2.85));
      const phase=rnd()-.5;
      for(let j=0;j<clusters;j++){
        const u=(j+.43+.42*phase+.18*(rnd()-.5))/clusters;
        palm(x+(u-.5)*(W-.49),h+.012,z+D*(.04+.07*rnd()),1.69+.54*rnd());
      }
      const lower=Math.max(3,Math.ceil(W/.58));
      for(let j=0;j<lower;j++){
        const u=(j+.5+.55*(rnd()-.5))/lower,red=j%3===1||rnd()<.24;
        rosette(x+(u-.5)*(W-.2),h+.02,z-D*(.125+rnd()*.145),red?.43+.26*rnd():.64+.44*rnd(),red);
      }
    }else{
      rosette(x,h+.012,z,.98+.19*rnd());
      if(w>.9)palm(x,h+.012,z+.084,1.31);
    }
  }
}

;
'use strict';
// Only the sculpture belongs to the suite. South-facing panes use the
// same sunlit court and sight lines as the exterior camera.
function buildExecutiveSculpture(K) {
  if(!K.statue)return;
  const {T,PI,instance,paint,white}=K;
  const {sin,cos,min}=Math;
  const turn=2*PI, V=(...args)=>new T.Vector3(...args);
  const upright=new T.CylinderGeometry(1,1,1,28);
  const piece=(g,x,y,z,w,h,d,c,ry,rz,rx,m)=>instance(g,x,y,z,w,h,d,c,ry,rz,rx,m,false);
  const geometry=(p,u,idx)=>{
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(u,2));geo.setIndex(idx);geo.computeVertexNormals();
    return geo;
  };
  buildSculpture(K.statue);
  function buildSculpture({x,z,base=0,h,w,d}){
    const H=h-base,R=.5*min(w,d),yaw=PI*.744;
    // A small procedural reflection probe gives the polished ribbons a moving highlight.
    const probe=new T.CubeTexture();
    probe.images=Array.from({length:6},(_,side)=>paint(128,128,(c,W,H)=>{
      const g=c.createLinearGradient(0,0,0,H);
      const levels=[[0,'#5e6469'],[.13,'#a8a69d'],[.24,'#dfdfd6'],[.34,'#f0f3fc'],[.374,'#8fa7b0'],[.453,'#1b3548'],[.51,'#182d37'],[.53,'#b2a27d'],[.59,'#d5d0bd'],[.62,'#766d65'],[1,'#40464c']];
      for(const [v,k] of levels)g.addColorStop(v,k);
      c.fillStyle=side===2?'#fcfaf4':side===3?'#9d9990':g;c.fillRect(0,0,W,H);
      if(side!==2&&side!==3){
        c.fillStyle=side===5?'#e7ecf3':'#fffefa';c.fillRect(side===1?6:31,9,side===5?78:24,59);
        c.fillRect(86,6,5,64);c.fillStyle='#343638';c.fillRect(41,9,3,74);
        c.fillStyle='#e4c99c';c.fillRect(107,10,2,85);
      }
    }).image);
    probe.colorSpace=T.SRGBColorSpace;probe.needsUpdate=true;
    const glossy=new T.MeshBasicMaterial({vertexColors:true,envMap:probe,reflectivity:.81,combine:T.MixOperation,side:T.DoubleSide});
    const bronze=new T.MeshBasicMaterial({vertexColors:true,envMap:probe,reflectivity:.64,combine:T.MultiplyOperation,side:T.DoubleSide});
    const silver='#e0eef5',gold='#ffe1a0';
    const put=(g,c,m)=>piece(g,x,base,z,1,1,1,c,yaw,0,0,m);
    const step=(bottom,top,r,col,m)=>piece(upright,x,base+H*(bottom+top)*.5,z,R*r,H*(top-bottom),R*r,col,0,0,0,m);
    step(0,.032,.926,'#22292a',white);step(.032,.041,.962,'#c0af8f',bronze);
    step(.041,.063,.893,'#646b6e',glossy);step(.063,.071,.869,'#f2e4c8',white);
    step(.071,.084,.791,'#444f55',glossy);
    function facets(points,c,m){
      const p=[],uv=[],idx=[];
      for(const corners of points){
        const k=p.length/3;
        for(let i=0;i<corners.length;i++){
          const [u,y,v]=corners[i];p.push(u*R,y*H,v*R);uv.push(i===0||i===3?0:1,i<2?0:1);
        }
        idx.push(k,k+1,k+2);if(corners.length===4)idx.push(k,k+2,k+3);
      }
      put(geometry(p,uv,idx),c,m);
    }
    function spire(cx,cz,breadth,depth,high,slant,tilt){
      const A=[cx-breadth,.077,cz],B=[cx,.079,cz+depth],C=[cx+breadth,.079,cz],D=[cx,.077,cz-depth];
      const a=[cx-breadth+tilt,high,cz],b=[cx+tilt,high-slant*.5,cz+depth],c=[cx+breadth+tilt,high-slant,cz],d=[cx+tilt,high-slant*.5,cz-depth];
      facets([[A,B,b,a],[C,D,d,c],[a,b,c,d]],silver,glossy);
      facets([[B,C,c,b],[D,A,a,d]],gold,bronze);
      const E=[cx-breadth+.018,.077,cz+depth*.134],e=[cx-breadth+tilt+.018,high-.006,cz+depth*.134];
      facets([[A,E,e,a]],'#fff2cb',white);
    }
    spire(-.34,-.21,.129,.149,.971,.059,.004);
    spire(.035,-.22,.169,.177,.909,-.091,.04);
    spire(.293,-.069,.111,.157,.858,.049,-.026);
    spire(.451,.096,.07,.128,.677,.085,-.015);
    // Angular folded planes lift off from a low triangular base.
    facets([[[.126,.088,.433],[-.531,.234,.376],[-.169,.389,.192]],
            [[.126,.088,.433],[-.169,.389,.192],[.159,.481,.134]],
            [[-.169,.389,.192],[-.367,.471,.253],[.108,.56,.107]]],silver,glossy);
    facets([[[.126,.088,.433],[.159,.481,.134],[.229,.154,.066]],
            [[-.531,.234,.376],[-.413,.127,.226],[.126,.088,.433]],
            [[.108,.56,.107],[.159,.481,.134],[-.169,.389,.192]]],gold,bronze);
    // A twisted, chamfered metal band links the verticals in a continuous curve.
    const p=[],uv=[],idx=[],segments=100,cross=[[1,.68],[.85,1],[-.85,1],[-1,.68],[-1,-.68],[-.85,-1],[.85,-1],[1,-.68]];
    for(let j=0;j<=segments;j++){
      const t=j*turn/segments,ct=cos(t),st=sin(t),twist=t+.17*sin(t*2);
      const cx=R*.918*ct,cz=R*.729*st,cy=H*(.31+.153*ct+.029*st+.013*sin(2*t));
      const tangent=V(-R*.918*st,H*(-.153*st+.029*ct+.026*cos(2*t)),R*.729*ct).normalize();
      const normal=V(ct,0,st).applyAxisAngle(tangent,twist).normalize();
      const binormal=V().crossVectors(tangent,normal).normalize();
      for(let k=0;k<cross.length;k++){
        const [dx,dy]=cross[k];
        const a=V(cx,cy,cz).addScaledVector(normal,R*.067*dx).addScaledVector(binormal,H*.012*dy);
        p.push(a.x,a.y,a.z);uv.push(j/segments,k/8);
        if(j<segments){
          const n=j*8+k,m=j*8+(k+1)%8;idx.push(n,m,m+8,n,m+8,n+8);
        }
      }
    }
    put(geometry(p,uv,idx),silver,glossy);
  }
}

// Shared backdrop beyond the south parapet. The stairs, road, H3/H4
// gates, sniper roof and palm beds in front of it are the playable court.
// Nothing here overlaps a floor, supplies, cover or a navigable surface.
function buildSouthBank(K,{cyl,white,amber,deck,feather}){
 const {T,layer,mesh,box,beam,rod,tile}=K;
 layer('southBank');
 const steel=0x425467,trim=0xaebbc2,pale=0xdee4dc,rail=0xeea02e,
   asphalt=0x677584,glass=0x1d455d,turf=0x708640,sand=0xc4a679,water=0x397b89;
 const {sin,cos,PI}=Math,base=-7.32;
 const line=(x,z,u,v,y,w,h,c)=>box((x+u)*.5,y,(z+v)*.5,Math.hypot(u-x,v-z),h,w,c,-Math.atan2(v-z,u-x));
 // One unbroken bank curves into the water. Keep the ridge lower than
 // the mountain ring in both the short and extended versions of the map.
 box(0,-10.97,164,560,.5,266,sand);
 {
   const g=new T.BufferGeometry(),p=[],rgb=[],idx=[],c=new T.Color();
   const rows=[[68,-11.2,.1,0x998366],[76,-9.68,.43,0xb79b72],[80,-9.18,.82,0xceaf81],
     [90,-7.17,1.6,0xc8a478],[101,-3.19,3.28,0xdcc094],[114,-4.5,2.06,0xc5a37e],
     [138,-.98,4.4,0xd4b992],[167,-1.96,3.9,0xceb28f],[218,-3.84,3.18,0xddc39e],[274,-5.93,.9,0xe8cda8]];
   const N=K.mobile?57:81;
   for(let j=0;j<rows.length;j++){
     const [z,y,h,col]=rows[j];
     for(let i=0;i<N;i++){
       const x=480*(i/(N-1)-.5)+1.35*cos(5*i+3.27*j);
       const wave=.68*sin(.084*x+.91*j)+.57*cos(.147*x-.57*j)+.25*sin(.39*x+2.35*j);
       p.push(x,y+h*wave,z+2.51*sin(.105*x)+1.07*sin(x*.45+j));
       c.set(col).multiplyScalar(1+.05*wave);
       rgb.push(c.r,c.g,c.b);
       const k=i+j*N;
       if(i&&j)idx.push(k-N-1,k-1,k,k-N-1,k,k-N);
     }
   }
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);
   mesh(g,sand);
 }
 box(0,-10.47,54.1,164,.32,46,water);
 for(let i=0;i<65;i++){
   const x=sin(i*5.91)*64,z=54+cos(i*2.18)*20;
   box(x,-10.296,z,.8+1.93*cos(i)**2,.008,.09,0x64949c,.04);
 }
 // The garden island tapers toward the launch causeway.
 function triangle(half,n,s,y,c){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute([-half,y,n,0,y,s,half,y,n],3));
   g.computeVertexNormals();mesh(g,c);
 }
 triangle(31,31,60,base,0x9ba4a2);
 triangle(19.1,34.8,54.3,base+.04,0xd6d7ca);
 triangle(15.6,35.7,51.7,base+.07,turf);
 for(const j of [-1,1]){
   line(31*j,31,0,60,base-1.66,1.3,3.5,steel);
   line(31*j,31,0,60,base+.17,1.36,.3,trim);
   line(31*j,31,0,60,base+.36,.4,.1,rail);
   line(22*j,33.6,0,56,base+.046,2.54,.08,asphalt);
   line(19*j,34.84,0,54.36,base+.14,.36,.24,pale);
   for(let i=0;i<10;i++)line((21-2.033*i)*j,34.6+i*2.07,(20-2.033*i)*j,35.62+i*2.07,base+.1,.1,.014,pale);
   for(let i=0;i<7;i++){
     const d=15-i*2.15,z=35.6+i*2.16;
     box(j*(d-.63),base+.42,z,2.48,.78,1.26,0x506934,j*.79);
     box(j*(d-.67),base+.86,z,2.39,.12,1.16,0x879d41,j*.79);
   }
 }
 for(const [r,y,h,c] of [[4.62,.17,.18,pale],[4.15,.34,.28,steel],[3.84,.51,.12,0x4c9ba7],[1.33,.67,.41,trim]]){
   cyl(0,base+y,41.5,r,h,c,28);
 }
 for(let i=0;i<3;i++){
   const t=2*PI*i/3;
   beam([cos(t),base+.86,41.5+sin(t)],[.43*cos(t+1.3),base+3.63,41.5+.43*sin(t+1.3)],.34,trim);
 }
 mesh(new T.IcosahedronGeometry(.66,1),rail,0,base+3.57,41.5);
 // Shorter strips share the near palms’ frond texture and cutout material.
 for(const j of [-1,1])for(const [u,z,h] of [[19.75,34.5,5.72],[12.48,35.82,4.63],[5.83,44.84,4.2],[2.66,48.11,3.55]]){
   const x=u*j;
   cyl(x,base+h*.5,z,.136,h,0x745236,6);
   const g=new T.BufferGeometry(),p=[],idx=[],uv=[],rgb=[],color=new T.Color();
   const leaves=K.mobile?12:18,segments=K.mobile?3:4;
   for(let i=0;i<leaves;i++){
     const t=i/(leaves-1),a=i*2.4+u*j,r=h*(.25+.21*sin(t*PI));
     for(let k=0;k<=segments;k++){
       const f=k/segments,w=h*(.078+.012*sin(f*PI));
       const b=h*((.22+.48*t)*f-(.54-.23*t)*f*f);
       color.set(t<.18?0xa47b41:t<.55?0x86a124:0xa8bc20).multiplyScalar(.64+Math.min(1,f*1.8)*1.21);
       const v=p.length/3;
       for(const side of [-w,w]){
         p.push(r*f*cos(a)-side*sin(a),b+side*.33*cos(a),r*f*sin(a)+side*cos(a));
         uv.push(side>0?1:0,f);
         rgb.push(color.r,color.g,color.b);
       }
       if(k)idx.push(v-2,v-1,v,v,v-1,v+1);
     }
   }
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   mesh(g,feather,x,base+h,z);
 }
 // Service bridge and launch pad southwest of the main gate.
 line(-1,56,-36,77,base-.6,8.7,1.26,steel);
 line(-1,56,-36,77,base+.06,8.56,.09,asphalt);
 for(const j of [-1,1])line(-1+2*j,56+3.42*j,-36+2*j,77+3.42*j,base+.31,.32,.6,trim);
 const rx=-31,rz=72;
 box(rx,base-1.64,rz,29,3.3,21,asphalt,.1);
 for(const [r,h,y,c] of [[4,.6,.3,steel],[1.32,3,2,0x415364],[1.18,12.4,9.7,pale],[1.19,1.1,13.7,rail],[1.2,.68,6.3,steel]]){
    cyl(rx,base+y,rz,r,h,c,16);
 }
 mesh(new T.ConeGeometry(1.18,3.5,16),pale,rx,base+17.65,rz);
 for(const j of [-1,1]){
   cyl(rx+1.61*j,base+5.4,rz,.47,8.43,pale,10);
   mesh(new T.ConeGeometry(.47,1.28,10),rail,rx+1.61*j,base+10.24,rz);
 }
 const ux=rx-4.68;
 for(const i of [-1,1])for(const k of [-1,1])box(ux+i*1.75,base+9.6,rz+k*1.44,.34,19.2,.34,steel);
 for(let i=0;i<6;i++){
   const y=base+3.2*i;
   box(ux,y,rz,4.53,.39,3.63,i%2?rail:steel);
   for(const j of [-1,1])beam([ux+j*1.75,y,rz-1.44],[ux-j*1.75,y+3.15,rz-1.44],.144,trim);
   if(i===2||i===4)box(ux+2.73,y+.54,rz,2.92,.61,1.54,steel);
 }
 box(ux,base+19.63,rz,4.9,1.67,3.62,trim);
 rod([ux,base+19.9,rz],[ux,base+24,rz],.069,steel);
 box(ux,base+24,rz,.21,.35,.21,amber);
 // Test bays on the southeast bank, with the cylinder and gantry visible
 // over the seawall from both the office and the road.
 box(38,base-1.83,62,44,3.61,34,steel);
 box(38,base+.01,62,43.92,.16,33.92,deck.pave);
 for(const [x,z,w,d,h] of [[42,62,23,13,9.7],[26,73,15,8,6.44],[-48,61,19,16,7.8]]){
   box(x,base+h*.5,z,w,h,d,tile(0xb1babc,8,4));
   box(x,base+h-.86,z,w+.38,1.8,d+.38,steel);
   box(x,base+h+.16,z,w+.51,.31,d+.51,pale);
   box(x,base+h-2.96,z-d*.5-.045,w,.93,.12,glass);
   for(let u=-w/2;u<=w/2+.01;u+=w/7)box(x+u,base+h*.5,z-d*.5-.13,.18,h,.31,trim);
   for(let k=-1;k<2;k++)box(x+k*w*.28,base+h+.66,z,2.84,.76,4.6,asphalt);
 }
 cyl(34,base+2.31,51,2.12,16,trim,20,PI/2);
 for(let k=-2;k<=2;k++){
   cyl(34+3.54*k,base+2.31,51,2.17,.3,steel,20,PI/2);
   box(34+3.54*k,base+.62,51,.68,1.13,4.3,steel);
 }
 for(const x of [22,48]){
   box(x,base+4.76,48,.55,9.48,.81,rail);
   box(x,base+4.76,53,.55,9.48,.81,rail);
   box(x,base+9.42,50.5,1.13,.76,7.25,steel);
 }
 box(35,base+9.23,50,28,.82,1,rail);
 box(35,base+8.72,49.56,28,.17,.19,steel);
 for(let i=0;i<5;i++)box(24+i*5.5,base+9.22,49.48,1.3,.16,.056,white);
}


;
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

;
/* Original orbital facility security suits. Each rigid panel is weighted to a
   single joint; every suit is one draw, with an extra contact shadow. */
(function (T) {
  'use strict';
  const V = T.Vector3, PI = Math.PI, sin = Math.sin, cos = Math.cos;
  const mobile=typeof document!=='undefined'&&document.documentElement?.dataset?.edition==='mobile';
  const mix = (a,b,k) => a+(b-a)*k, smooth = T.MathUtils.smoothstep;
  const upAxis=new V(0,1,0);
  const forms = [], skeletonNames = ['pelvis','chest','head','tool','rotor'];
  for (let i=0; i<2; i++) for (const key of ['upper','fore','thigh','shin','foot']) skeletonNames.push(key+i);
  const shadowPlane = new T.PlaneGeometry(1,1);
  let shadowMap, flashMap, shieldMap;
  const teamKits=[
    {shell:0xff9b42,plate:0xe65b1c,band:0xff7622,light:0xff591b,hot:0xffc578},
    {shell:0x53beff,plate:0x1474d4,band:0x2599ff,light:0x2caaff,hot:0xacf1ff}
  ];

  const variants={
    ninja:{shell:0x1c1c24,plate:0x272936,band:0x932736,light:0xbd9075,hot:0xebf7ff,signal:[.08,.11,.16]},
    sniper:{shell:0xa1a68d,plate:0x4c594e,band:0xc28234,light:0xe98437,hot:0xffeab7,signal:[1.15,.32,.046]},
    shield:{shell:0xcadce1,plate:0x355772,band:0x118fa2,light:0x24d8ff,hot:0xf1ffff,signal:[.014,.72,1.14]},
    heavy:{shell:0xffbd47,plate:0x534f47,band:0xea8721,light:0xffba17,hot:0xffffbf,signal:[1.24,.52,.019]},
    flame:{shell:0xd6341c,plate:0x672317,band:0xff6f27,light:0xff450b,hot:0xffdf79,signal:[1.31,.085,.012]}
  };

  function skin(type,team,item=0,role='',distant=false) {
    const kit=teamKits[team],paint=kit||variants[role];
    const dark=0x121923, black=0x070d13, rubber=0x242e38, cloth=0x303d48,
      iron=0x485764, steel=0x768798, bone=paint?.shell??[0xaebcc5,0xd2d9d6,0x89969e][type],
      plate=paint?.plate??[0x536470,0x96a7b1,0x2e3741][type],
      orange=paint?.band??[0xe95122,0xf44916,0xff6a16][type], light=paint?.light??0xff4416, hot=paint?.hot??0xffac54;
    const pos=[], nor=[], col=[], ix=[], bones=[], weights=[], signals=[];
    const a=new V(), b=new V(), normal=new V(), rgb=new T.Color();
    let joint=0;
    function face(points,c) {
      normal.crossVectors(a.subVectors(points[1],points[0]),b.subVectors(points[2],points[0])).normalize();
      const n=pos.length/3;
      rgb.setHex(c);
      for(const p of points) {
        pos.push(p.x,p.y,p.z); nor.push(normal.x,normal.y,normal.z);
        col.push(rgb.r,rgb.g,rgb.b);
        signals.push(c===hot ? 2 : c===light ? 1 : 0);
        bones.push(joint,0,0,0); weights.push(1,0,0,0);
      }
      for(let i=2;i<points.length;i++) ix.push(n,n+i-1,n+i);
    }
    function use(name){ joint=skeletonNames.indexOf(name); }
    // Cross sections are given bottom to top as [height,width,depth,x,z].
    function loft(c, rows, cut=.32, tr=null) {
      const u=1-cut;
      const outline=cut===0?[[-1,1],[1,1],[1,-1],[-1,-1]]:[[-u,1],[u,1],[1,u],[1,-u],[u,-1],[-u,-1],[-1,-u],[-1,u]];
      let prev;
      for(const [y,w,d,x=0,z=0] of rows) {
        const ring=outline.map(([i,j])=>{
          const v=new V(x+i*w*.5,y,z+j*d*.5);
          return tr ? v.applyMatrix4(tr) : v;
        });
        if(!prev) face(ring.slice().reverse(),c);
        else for (let i=0; i<ring.length; i++) {
          const k=(i+1)%ring.length;
          face([prev[i],prev[k],ring[k],ring[i]],c);
        }
        prev=ring;
      }
      face(prev,c);
    }
    function panel(c,x,y,z,w,h,d,rx=0,ry=0,rz=0,edge=0) {
      // At radar distance these bevels and fasteners are subpixel. Keep
      // the original armor silhouette, colored signals and joint weights.
      if(distant&&c!==hot&&c!==light&&Math.max(w,h,d)<.054)return;
      const tr=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z);
      const simple=distant||mobile&&(edge<.009||Math.min(w,h,d)<.056);
      const hh=h/2, e=simple?0:Math.min(edge,.4*hh,.25*w,.25*d);
      const rows=e ? [[-hh,w-2*e,d-2*e],[-hh+e,w,d],[hh-e,w,d],[hh,w-2*e,d-2*e]] :
        [[-hh,w,d],[hh,w,d]];
      loft(c,rows,simple?0:Math.min(.38,.014/Math.min(w,d)),tr);
    }
    if(role==='ninja'){
      // Wrapped hood, tied headband, overlapping gi and tucked hakama.
      // All folds, hand wraps, blade facets and tabs share the suit draw.
      const silk=0x161926,hem=0x303444,fold=0x252737,midnight=0x0a0c16,
        ties=0x571830,braid=0x8a2531,brass=0xbd8745,welt=0x40485e;
      use('pelvis');
      loft(midnight,[[-.23,.393,.292],[-.04,.354,.233],[.109,.269,.197]],.38);
      loft(ties,[[.016,.336,.239],[.052,.372,.26],[.123,.316,.241]],.42);
      panel(braid,0,.087,.128,.269,.024,.018,0,0,-.049);
      panel(brass,-.04,.08,.147,.054,.054,.012,0,0,.785);
      panel(midnight,-.04,.08,.157,.034,.034,.01,0,0,.785);
      for(const s of [-1,1]){
        panel(silk,s*.122,-.103,.113,.131,.316,.042,-.117,.19*s,.123*s,.011);
        panel(hem,s*.081,-.09,.143,.017,.294,.012,-.111,.18*s,.127*s);
        panel(ties,s*.071,-.152,-.137,.06,.351,.027,.19,0,s*.173);
      }
      use('chest');
      loft(silk,[[.04,.31,.202],[.18,.327,.208],[.32,.414,.257],[.434,.437,.231],[.51,.191,.182]],.46);
      for(const s of [-1,1]){
        panel(fold,.074*s,.32,.13,.075,.409,.03,0,.05*s,-.61*s,.011);
        panel(welt,.052*s,.313,.151,.009,.38,.008,0,.05*s,-.61*s);
      }
      for(let j=0;j<3;j++)panel(dark,.08,.238+.033*j,.146,.162,.017,.019,0,0,.58);
      loft(fold,[[.397,.36,.252],[.459,.392,.28],[.528,.253,.217],[.642,.195,.19,0,.01]],.46);
      loft(midnight,[[.48,.323,.256],[.508,.332,.257],[.558,.263,.212]],.44);
      panel(silk,.005,.252,-.151,.063,1.08,.057,0,0,-.76,.009);
      for(const t of [-.33,.29,.48])panel(brass,.005+t*.689,.252+t*.725,-.151,.075,.031,.065,0,0,-.76);
      use('head');
      loft(silk,[[-.198,.206,.208],[-.131,.246,.245],[-.01,.251,.26],[.078,.231,.26],[.143,.167,.197],[.17,.097,.12]],.53);
      loft(fold,[[.013,.267,.279],[.064,.265,.288],[.09,.24,.262]],.51);
      loft(midnight,[[.026,.269,.286],[.071,.268,.294]],.5);
      panel(hem,0,.044,.148,.166,.006,.008,0,0,-.027);
      panel(0xad7758,0,-.013,.135,.169,.058,.027,0,0,0,.009);
      for(const s of [-1,1]){
        panel(black,.045*s,-.012,.151,.068,.021,.008,0,0,.19*s);
        panel(0xfde4c2,.043*s,-.013,.156,.049,.008,.004,0,0,.167*s);
        panel(black,.043*s,-.013,.161,.011,.012,.004);
        panel(midnight,.062*s,.012,.152,.126,.023,.011,0,0,.21*s);
      }
      loft(midnight,[[-.16,.2,.22,0,.018],[-.084,.23,.261,0,.025],[-.047,.238,.269,0,.023],[-.022,.086,.197,0,.067]],.43);
      panel(fold,0,-.074,.157,.141,.009,.007,0,0,.12);
      panel(hem,0,-.098,.149,.111,.008,.008,0,0,-.1);
      panel(braid,.014,.044,-.148,.096,.072,.067,0,0,.55,.013);
      use('rotor');
      for(const s of [-1,1]){
        panel(s>0?ties:fold,.025*s,-.048,-.116,.045,.018,.258,-.42,-s*.19);
        panel(s>0?braid:silk,.067*s,-.084,-.334,.04,.015,.214,.126,-s*.19);
      }
      for(let i=0;i<2;i++){
        const s=i?1:-1;
        use('upper'+i);
        loft(silk,[[-.246,.128,.148],[-.18,.159,.164],[-.149,.181,.19],[-.05,.188,.182],[.041,.14,.143],[.068,.081,.09]],.49);
        panel(hem,.073*s,-.088,.005,.02,.046,.064,.12,0,.23*s);
        panel(brass,.084*s,-.091,.005,.016,.032,.032,.79,0,0);
        use('fore'+i);
        loft(midnight,[[-.25,.077,.086],[-.16,.09,.102],[-.036,.139,.137],[.032,.122,.133]],.47);
        for(let j=0;j<6;j++)panel(j%2?fold:hem,0,-.056-j*.031,0,.13-j*.008,.022,.136-j*.007,0,0,s*.15,.006);
        panel(silk,0,-.273,0,.09,.109,.109,0,0,.09*s,.017);
        for(let j=0;j<4;j++)panel(fold,-s*.024,-.305+j*.021,.03,.068,.018,.064,0,0,0,.006);
        use('thigh'+i);
        loft(silk,[[-.421,.125,.167],[-.33,.177,.19],[-.251,.197,.201],[-.075,.184,.189],[.031,.156,.176]],.44);
        panel(fold,.064*s,-.204,.069,.031,.278,.041,.055,0,s*.02);
        use('shin'+i);
        loft(midnight,[[-.418,.088,.114],[-.271,.125,.139],[-.125,.14,.144],[.028,.146,.174]],.51);
        panel(fold,0,-.052,.078,.134,.136,.061,-.1,0,0,.02);
        for(let j=0;j<5;j++)panel(j%2?hem:fold,0,-.144-j*.05,0,.145-j*.01,.031,.166-j*.01,.033,0,(j%2?.194:-.114)*s,.007);
        use('foot'+i);
        panel(midnight,0,-.029,.047,.134,.103,.224,.036,0,0,.013);
        for(const k of [-1,1])panel(fold,k*.035,-.034,.151,.063,.077,.089,.06,0,0,.012);
        panel(black,0,-.071,.054,.141,.029,.264);
      }
      use('tool');
      // Curved, single-edged katana with a wrapped two-handed grip.
      const collar=(c,z,l,r)=>loft(c,[[-l/2,r,r],[l/2,r,r]],.54,new T.Matrix4().makeRotationX(PI/2).setPosition(0,0,z));
      collar(midnight,-.015,.335,.041);
      for(let j=0;j<12;j++)collar(j%3?fold:braid,-.168+j*.027,.016,.046);
      collar(brass,-.187,.022,.052);collar(brass,.138,.026,.132);
      collar(ties,.155,.014,.106);collar(brass,.177,.037,.053);
      const edge=(z,h,x)=>new V(x,h+.073*(z-.19)**2,z);
      for(let j=0;j<11;j++){
        const z=.19+j*.081,w=z+.081;
        const blade=(u,side,k)=>edge(u,k===0?.023:k===1?.001:-.023,k===1?side*.009:0);
        for(const s of [-1,1])for(let k=0;k<2;k++){
          const tri=[blade(z,s,k),blade(z,s,k+1),blade(w,s,k+1),blade(w,s,k)];
          face(s===-1?tri:tri.reverse(),k?hot:0x93a6c8);
        }
      }
      for(const s of [-1,1]){
        const p1=edge(1.081,.023,0),pm=edge(1.081,.001,s*.009),p2=edge(1.081,-.023,0),tip=edge(1.184,.021,0);
        face(s<0?[p1,pm,tip]:[pm,p1,tip],0xbacbea);
        face(s<0?[pm,p2,tip]:[p2,pm,tip],hot);
      }
    }else{
    use('pelvis');
    loft(rubber,[[-.11,.24,.17],[-.04,.338,.237],[.092,.312,.216]],.44);
    panel(dark,0,.06,0,.36,.083,.25,0,0,0,.01);
    panel(steel,0,.057,.127,.087,.054,.021);
    panel(black,0,.057,.138,.054,.029,.012);
    for(const s of [-1,1]) {
      panel(iron,s*.116,.045,.113,.096,.107,.077,0,s*.27,0,.009);
      panel(rubber,s*.116,.067,.138,.091,.034,.034,0,s*.27);
      panel(dark,s*.184,.013,-.037,.067,.133,.122,0,0,s*.09,.009);
    }
    use('chest');
    loft(cloth,[[.025,.29,.18],[.14,.307,.207],[.333,.434,.246],[.425,.389,.198],[.486,.187,.162]],.5);
    // Torso shell, floating abdominal plates, harness and utility pack.
    loft(dark,[[.127,.30,.211],[.245,.395,.264],[.387,.428,.271],[.453,.32,.222]]);
    for(let i=0; i<3; i++) panel(i===2?iron:rubber,0,.111+i*.046,.116+i*.005,.236+i*.01,.048,.033,-.12,0,0,.006);
    loft(plate,[[.229,.237,.051,0,.132],[.3,.366,.075,0,.134],[.387,.346,.061,0,.13],[.43,.229,.05,0,.11]],.32);
    panel(black,0,.349,.17,.175,.064,.016,-.09,0,0,.004);
    panel(orange,0,.348,.179,.133,.031,.009,-.09);
    panel(light,0,.349,.185,.084,.009,.006);
    panel(dark,0,.306,-.158,.30,.348,.157,-.02,0,0,.027);
    panel(plate,0,.311,-.22,.237,.291,.069,0,0,0,.017);
    panel(black,0,.318,-.254,.179,.154,.024,0,0,0,.006);
    for(let i=0; i<4;i++) panel(iron,0,.275+i*.03,-.269,.135,.011,.009);
    panel(orange,0,.425,-.251,.173,.034,.026);
    panel(light,0,.427,-.265,.135,.017,.009);
    if(kit)for(let j=0;j<=team;j++) {
      const x=(j-team*.5)*.054;
      panel(light,x,.319,-.279,.032,.124,.012,0,0,-.24);
      panel(hot,x,.319,-.286,.013,.116,.006,0,0,-.24);
    }
    for(const s of [-1,1]) {
      panel(dark,s*.15,.438,.058,.071,.095,.187,-.26,s*.12,0,.011);
      panel(steel,s*.145,.415,.106,.045,.087,.073,-.24,s*.12,0,.009);
      panel(plate,s*.139,.494,-.024,.048,.138,.216,-.36,s*.116,s*.127,.012);
      panel(steel,s*.139,.546,-.053,.053,.023,.166,-.36,s*.116,s*.127,.005);
      panel(dark,s*.123,.237,.146,.078,.121,.072,0,s*.185,0,.009);
      panel(iron,s*.123,.272,.171,.08,.032,.042,0,s*.185);
      panel(rubber,s*.152,.302,-.179,.077,.239,.092,0,0,0,.014);
      panel(orange,s*.152,.375,-.181,.08,.042,.097);
      panel(light,s*.152,.375,-.231,.052,.018,.01);
      if(type===2) panel(orange,s*.094,.314,.169,.013,.065,.016,0,0,-s*.55);
    }
    loft(black,[[.439,.214,.198],[.552,.17,.165,0,.021],[.693,.138,.154,0,.043]],.55);
    for(let i=0;i<3;i++) panel(rubber,0,.524+i*.028,.014+i*.005,.174,.016,.166,-.14);
    loft(iron,[[.434,.24,.224],[.474,.276,.242],[.515,.252,.21]],.46);
    loft(dark,[[.49,.262,.23],[.503,.264,.233],[.513,.259,.22]],.46);
    use('head');
    // Full-face ceramic helmet with continuous amber visor and luminous brow.
    loft(dark,[[-.137,.149,.177,0,.025],[-.073,.216,.247],[.054,.232,.253],[.125,.182,.195]],.49);
    loft(type===2&&!kit ? iron : bone,[[.033,.267,.287,0,-.004],[.088,.255,.278,0,-.007],[.137,.202,.212,0,-.018],[.159,.136,.158,0,-.025]],.48);
    panel(type===2?orange:plate,0,.136,-.007,.065,.065,.205,-.021,0,0,.012);
    panel(iron,0,.108,.094,.075,.046,.034,-.38,0,0,.006);
    panel(black,0,.112,.112,.046,.022,.014,-.38);
    loft(black,[[-.054,.207,.171,0,.059],[.025,.261,.177,0,.061],[.057,.257,.182,0,.059]],.46);
    loft(orange,[[-.031,.203,.122,0,.087],[.019,.251,.136,0,.086],[.032,.235,.128,0,.087]],.43);
    loft(light,[[-.014,.201,.113,0,.095],[.018,.236,.127,0,.095]],.414);
    panel(hot,0,.01,.159,.118,.009,.004);
    panel(dark,0,.056,.119,.237,.029,.087,.13,0,0,.006);
    panel(plate,0,-.09,.122,.10,.103,.07,-.177,0,0,.015);
    for(let i=0;i<3;i++) panel(black,0,-.071-i*.018,.158-i*.003,.064-i*.007,.009,.007);
    for (const s of [-1,1]) {
      panel(iron,s*.082,-.076,.083,.055,.089,.081,.24,s*.26,-s*.3,.011);
      panel(black,s*.119,-.006,-.018,.046,.147,.115,-.12,0,0,.011);
      panel(plate,s*.139,.0,-.016,.028,.105,.091,-.12,0,0,.009);
      panel(orange,s*.155,.007,-.016,.011,.065,.028);
      if(type===2) panel(orange,s*.111,.096,-.018,.038,.066,.163,-.18,0,s*.42,.006);
      for(let j=0;j<3;j++) panel(dark,s*(.093+j*.005),.083,-.065+j*.024,.039,.018,.012,-.14,0,s*.45);
    }
    panel(light,0,.022,-.132,.119,.022,.012);
    for(let i=0;i<2;i++) {
      const s=i?1:-1;
      use('thigh'+i);
      loft(cloth,[[-.405,.135,.142],[-.315,.166,.18],[-.09,.184,.213],[-.023,.166,.18],[.043,.123,.144]],.51);
      panel(dark,0,-.249,0,.18,.041,.209,.025,0,0,.006);
      panel(plate,0,-.166,.08,.133,.179,.068,-.055,0,s*.06,.013);
      panel(rubber,0,-.131,.11,.122,.049,.024,-.052,0,s*.06,.006);
      panel(steel,s*.014,-.128,.122,.055,.011,.008,0,0,s*.06);
      panel(black,0,-.284,.003,.172,.021,.198,0,0,-s*.053);
      panel(dark,s*.08,-.165,.007,.065,.163,.155,0,0,s*.05,.011);
      panel(iron,s*.102,-.113,.004,.031,.047,.145,0,0,0,.006);
      use('shin'+i);
      loft(rubber,[[-.412,.11,.119],[-.282,.126,.152,0,-.014],[-.135,.16,.176,0,-.017],[-.038,.149,.152],[.053,.131,.134]],.52);
      panel(black,0,-.027,.04,.155,.167,.123,-.1,0,0,.02);
      panel(type===1?bone:plate,0,-.018,.082,.144,.134,.075,-.11,0,0,.023);
      panel(orange,0,-.018,.117,.074,.017,.008,-.11);
      for(let j=0;j<2;j++) panel(dark,0,-.045-j*.014,.116,.063-j*.015,.006,.006,-.11);
      loft(plate,[[-.31,.077,.034,0,.061],[-.144,.128,.047,0,.073],[-.108,.113,.051,0,.072]],.22);
      panel(dark,0,-.311,-.013,.131,.047,.148,.025,0,0,.006);
      panel(steel,s*.041,-.171,.088,.017,.072,.01,.133,0,-s*.06);
      panel(iron,s*.045,-.312,.061,.029,.036,.028,.025,0,0,.004);
      use('foot'+i);
      panel(black,0,-.067,.042,.147,.047,.265,0,0,0,.01);
      loft(dark,[[-.055,.143,.26,0,.042],[-.002,.14,.242,0,.04],[.042,.136,.149],[.102,.125,.144]],.26);
      panel(rubber,0,-.023,.125,.14,.055,.104,.108,0,0,.011);
      panel(iron,0,.035,.063,.105,.03,.044,.32,0,0,.005);
      use('upper'+i);
      loft(cloth,[[-.306,.094,.124],[-.212,.118,.145],[-.055,.145,.166],[.047,.114,.126]],.51);
      panel(dark,0,-.187,0,.138,.046,.16,.05,0,0,.006);
      loft(type===2&&!kit?dark:bone,[[-.155,.149,.169,s*.024],[-.089,.19,.218,s*.019],[.023,.181,.19,s*.015],[.069,.144,.152,s*.011]],.4);
      loft(orange,[[-.117,.184,.211,s*.023],[-.063,.197,.226,s*.018]],.4);
      panel(light,s*.026,-.086,.111,.097,.023,.012);
      panel(light,s*.116,-.084,0,.013,.03,.116);
      panel(black,s*.021,-.022,.095,.078,.053,.027,.08,0,0,.006);
      for(let k=0;k<=type;k++) panel(bone,s*.021+(k-type*.5)*.019,-.022,.11,.01,.028,.006,0,0,-.31);
      use('fore'+i);
      loft(rubber,[[-.245,.084,.097],[-.085,.119,.134],[.043,.105,.128]],.45);
      panel(plate,0,-.102,.04,.107,.163,.078,-.084,0,0,.014);
      panel(black,0,-.205,0,.106,.042,.116,0,0,0,.006);
      panel(dark,0,-.251,0,.099,.071,.091,0,0,0,.012);
      if(i) {
        panel(black,0,-.293,0,.098,.087,.106,0,0,0,.017);
        for(let j=0;j<4;j++) panel(rubber,-.037,-.294,-.032+j*.022,.038,.069,.021,0,0,-.23,.004);
      }
    }
    if(role==='sniper'){
      use('head');
      loft(0x465444,[[.037,.302,.326,0,-.014],[.124,.257,.294,0,-.026],[.172,.157,.211,0,-.023]],.46);
      panel(0x475645,0,.065,.173,.317,.037,.133,-.083,0,0,.009);
      use('chest');
      loft(plate,[[.258,.562,.431,0,-.075],[.421,.645,.39,0,-.047],[.532,.36,.23]],.45);
      for(let j=0;j<19;j++){
        const a=j*.22-.43;
        panel([0x738063,0x51593f,0x959375,0x343b36][j%4],.303*cos(a),.298+.027*sin(j*13.2),-.058-.196*sin(a),.078,.297+.101*cos(j*2.1),.063,.196,a,.29*cos(j),.01);
      }
    }
    // The patrol types share joints but read differently in silhouette.
    if(role==='heavy'){
      use('chest');
      panel(dark,0,.326,-.251,.465,.416,.203,0,0,0,.032);
      for(const s of [-1,1]){
        panel(plate,s*.209,.34,-.256,.131,.374,.186,0,0,s*.084,.025);
        panel(bone,s*.217,.461,-.26,.129,.136,.193,0,0,s*.084,.019);
        panel(black,s*.144,.324,-.354,.093,.277,.021);
        for(let j=0;j<4;j++)panel(j===3?light:steel,s*.144,.227+.056*j,-.368,.066,.024,.012);
        panel(plate,s*.102,.338,.163,.19,.133,.07,-.18,s*.24,0,.013);
        panel(bone,s*.107,.356,.196,.154,.079,.026,-.18,s*.234,0,.006);
        for(let j=-1;j<2;j++)panel(black,s*(.105+j*.032),.352,.213-j*.007,.013,.053,.009,-.18,s*.23,-s*.32);
        use('upper'+(s>0?1:0));
        loft(plate,[[-.168,.185,.253,.048*s],[-.073,.269,.297,.051*s],[.074,.24,.298,.039*s],[.125,.192,.231,.023*s]],.35);
        loft(bone,[[-.054,.268,.307,s*.051],[.075,.248,.307,.039*s],[.125,.18,.24,.031*s]],.33);
        panel(black,.05*s,.011,.154,.131,.071,.011);
        for(let j=0;j<3;j++)panel(light,s*(.015+j*.036),.012,.161,.016,.046,.007,0,0,-.29);
        use('head');
        panel(plate,.133*s,-.028,0,.066,.207,.237,.035,0,.152*s,.018);
        panel(orange,.151*s,-.011,.112,.038,.103,.03,0,0,.13*s,.005);
        use('chest');
      }
      use('head');
      panel(plate,0,.089,.087,.265,.085,.174,.06,0,0,.016);
      panel(bone,0,.064,.152,.283,.037,.098,.06,0,0,.009);
    }else if(role==='flame'){
      for(const s of [-1,1]){
        use('chest');
        const x=.226*s,z=-.246;
        loft(dark,[[.027,.096,.102,x,z],[.088,.176,.174,x,z],[.59,.177,.175,x,z],[.647,.112,.112,x,z]],.53);
        for(const y of [.146,.316,.486])loft(bone,[[y-.07,.183,.187,x,z],[y+.07,.184,.19,x,z]],.56);
        for(const y of [.091,.216,.413,.569])loft(y===.413?orange:steel,[[y,.197,.2,x,z],[y+.023,.197,.2,x,z]],.56);
        panel(black,x,.325,z-.097,.069,.321,.022,0,0,0,.006);
        for(let i=0;i<5;i++)panel(i===4?hot:light,x,.215+i*.055,z-.111,.044,.033,.008);
        panel(rubber,x,.637,z,.092,.082,.093,0,0,0,.014);
        panel(light,x,.676,z,.083,.027,.081,0,0,0,.006);
        panel(0xe4ded4,s*.137,.404,.126,.05,.12,.073,-.26,s*.102,-s*.29,.008);
        use('head');
        panel(dark,s*.089,-.072,.138,.081,.096,.105,.0,.31*s,-.23*s,.018);
        panel(steel,s*.104,-.068,.178,.078,.071,.034,0,.31*s,0,.009);
        panel(black,s*.11,-.068,.193,.061,.051,.019,0,.31*s);
        for(let j=-1;j<2;j++) panel(orange,s*.113,-.068+j*.014,.205,.041,.005,.007,0,.31*s);
        use('upper'+(s>0?1:0));
        panel(0xf7e8bf,.019*s,-.063,0,.204,.032,.23,0,0,0,.007);
      }
      use('head');
      loft(bone,[[.042,.293,.318],[.112,.276,.265],[.17,.19,.198],[.183,.12,.138]],.57);
      panel(0xffdfa8,0,.122,.019,.035,.133,.246,-.09,0,0,.006);
    }else if(role==='shield'){
      use('head');
      panel(plate,0,.083,.09,.267,.083,.173,.09,0,0,.012);
      panel(hot,0,.081,.181,.078,.013,.008);
      for(const s of [-1,1]){
        use('upper'+(s>0?1:0));
        panel(plate,s*.059,-.046,0,.154,.253,.257,0,0,-s*.24,.024);
        panel(bone,s*.058,-.03,.091,.162,.176,.087,0,0,-s*.24,.018);
      }
    }
    use('tool');
    // Share the articulated avatar across loadout variants.
    if(role==='shield'){
      // Independent right hand. The SMG stays up even with a broken field.
      use('rotor');
      panel(black,0,.069,.086,.093,.114,.285,0,0,0,.012);
      panel(iron,0,.121,.124,.088,.034,.28,0,0,0,.006);
      panel(plate,0,.073,.251,.099,.079,.119,0,0,0,.01);
      panel(dark,0,.08,.342,.069,.071,.098);
      panel(black,0,.081,.4,.055,.053,.064);
      panel(light,0,.081,.434,.026,.026,.009);
      panel(black,0,.166,.093,.058,.061,.037);
      panel(rubber,0,-.047,0,.09,.158,.113,.09,0,0,.01);
      panel(iron,0,-.066,.132,.06,.193,.087,-.24,0,0,.008);
      panel(dark,0,-.154,.155,.066,.029,.092,-.24);
      for(const s of [-1,1]){
        panel(orange,s*.047,.072,.115,.008,.019,.107);
        for(let i=0;i<4;i++)panel(black,s*.049,.077,.22+i*.021,.009,.037,.012,.19);
      }
      use('tool');
      // The open panel contains a separately animated luminous visor.
      loft(dark,[[-.701,.752,.103],[-.626,.953,.125],[.321,.954,.125],[.395,.877,.102]],.23);
      panel(plate,0,-.174,.059,.656,.964,.074,0,0,0,.019);
      panel(black,0,-.147,.09,.534,.644,.036,0,0,0,.011);
      panel(rubber,0,-.147,.105,.486,.602,.021);
      panel(iron,0,.358,.068,.686,.072,.047,0,0,0,.012);
      panel(black,0,.662,0,.821,.078,.112,0,0,0,.018);
      panel(light,0,.661,.058,.502,.017,.008);
      // Armoured brow and horizontal return above the sight window.
      const fit=mission.shieldFit;
      panel(black,0,(fit.top+.69)/2,0,fit.half*2,fit.top-.69,.145,0,0,0,.014);
      panel(plate,0,.785,.074,.692,.124,.038,0,0,0,.012);
      panel(steel,0,fit.top-.021,(fit.back+fit.front)/2-.406,fit.half*2,.042,fit.front-fit.back,0,0,0,.008);
      panel(light,0,.785,.096,.262,.016,.008);
      for(const s of [-1,1])panel(orange,s*.288,.785,.096,.042,.076,.009,0,0,-.3*s);
      for(const s of [-1,1]){
        panel(black,s*.408,.513,0,.119,.321,.109,0,0,s*.18,.015);
        panel(steel,s*.42,.517,.052,.049,.295,.031,0,0,s*.18,.007);
        panel(bone,s*.388,-.137,.073,.163,.931,.067,0,0,0,.015);
        panel(plate,s*.387,.215,.108,.168,.214,.025);
        panel(dark,s*.405,-.176,.104,.075,.608,.026);
        panel(light,s*.404,-.168,.123,.023,.542,.015);
        panel(orange,s*.305,-.112,.104,.022,.794,.013);
        panel(black,s*.293,-.578,.059,.263,.123,.071,0,0,0,.012);
        for(let j=0;j<3;j++)panel(orange,s*(.223+j*.063),-.578,.095,.031,.085,.009,0,0,-.38*s);
        panel(bone,s*.077,-.087,.125,.043,.217,.018,0,0,s*.766);
        panel(bone,s*.077,-.247,.125,.043,.217,.018,0,0,-s*.766);
        if(s===1)panel(light,0,-.166,.128,.031,.137,.018,0,0,-.246);
        panel(steel,s*.176,.095,-.105,.049,.289,.072,0,0,0,.01);
        for(const y of [-.5,.284])panel(black,s*.339,y,.117,.031,.031,.017,0,0,.785);
      }
      panel(dark,0,.238,.102,.442,.099,.023);
      for(let j=0;j<6;j++)panel(light,(j-2.5)*.061,.238,.118,.043,.031,.008,0,0,-.225);
    }else if(role==='heavy'||role==='flame'){
      const heavy=role==='heavy';
      panel(dark,0,.031,.078,.188,.201,.394,0,0,0,.024);
      panel(plate,0,.108,.118,.227,.135,.317,0,0,0,.022);
      panel(black,0,.081,.284,.243,.23,.094,0,0,0,.018);
      for(const s of [-1,1]){
        panel(bone,s*.107,.095,.119,.049,.133,.198,0,0,0,.011);
        panel(iron,s*.101,.056,.29,.061,.123,.152,0,0,0,.012);
        for(let i=0;i<3;i++)panel(dark,s*.134,.108,.072+.043*i,.014,.092,.019,.31);
        panel(light,s*.092,.162,.132,.023,.012,.217);
      }
      // Orbital plasma spool. The heavy suit spins the vanes as it charges.
      use('rotor');
      const rings=heavy?8:6;
      for(let j=0;j<rings;j++){
        const t=j*2*PI/rings,dx=sin(t),dy=cos(t);
        panel(heavy?plate:iron,dx*.105,dy*.105,.053,heavy?.085:.097,.062,.231,0,0,-t,.01);
        panel(heavy?bone:orange,dx*.106,dy*.106,.084,heavy?.087:.109,.079,.066,0,0,-t,.01);
        panel(dark,dx*.096,dy*.096,.163,heavy?.081:.111,.079,.066,0,0,-t,.012);
        panel(light,dx*.09,dy*.09,.193,.041,.027,.019,0,0,-t);
      }
      panel(black,0,0,.119,.151,.151,.117,0,0,.785,.027);
      panel(hot,0,0,.179,.073,.073,.017,0,0,.785,.006);
    }else if(item===2){
      panel(rubber,-.024,-.009,0,.105,.109,.118,-.2,0,0,.018);
      panel(0x303262,-.02,.008,.032,.038,.042,.237,-.28,0,0,.011);
      panel(0x1c87bb,-.02,.041,.147,.066,.078,.036,-.28,0,0,.01);
      panel(0x60e7ff,-.046,.041,.147,.021,.058,.049,-.28,0,0,.008);
      for(let j=0;j<7;j++){
        panel([0xd971ce,0xba63fc,0x963ef3,0x6657ed,0x455dff,0x198ffc,0x7ddfff][j],
          -.022,.051+j*.011,.177+.032*j,.021,.052-.006*j,.042,-.33,0,0,.005);
      }
      panel(0x8de8ff,-.021,.026+.046,.262,.024,.005,.201,-.41);
    }else if(item===4){
      // Keep the fan, receiver and twin tubes on the existing tool bone.
      const gold=0xedb951,white=0xe1e1ef,heat=0xff4a20;
      const axial=(c,z,y,len,r)=>loft(c,[[-len/2,r,r],[len/2,r,r]],.56,new T.Matrix4().makeRotationX(PI/2).setPosition(0,y,z));
      panel(iron,0,.035,-.144,.065,.066,.246,.13,0,0,.01);
      panel(white,0,.056,-.136,.069,.032,.204,.13,0,0,.008);
      panel(black,0,.069,.048,.089,.123,.292,0,0,0,.015);
      panel(gold,0,.087,.055,.096,.084,.288,0,0,0,.015);
      panel(white,0,.134,.086,.076,.032,.306);
      axial(dark,.389,.097,.456,.055);axial(steel,.344,.05,.378,.036);
      axial(black,.597,.097,.062,.067);axial(iron,.618,.097,.016,.069);
      axial(black,.628,.097,.006,.045);
      panel(white,0,.097,.345,.061,.041,.324,0,0,0,.008);
      panel(iron,0,.133,.519,.037,.075,.023);
      panel(black,0,.049,.295,.086,.075,.164,0,0,0,.013);
      for(const s of [-1,1]){
        panel(heat,s*.049,.092,-.051,.006,.016,.081,.39);
        panel(gold,s*.036,.15,-.061,.061,.016,.046,0,s*.42,s*.24);
        panel(white,s*.055,.102,-.027,.02,.068,.106,.13,s*.27);
        for(let j=0;j<3;j++)panel(heat,s*.066,.089+j*.014,-.044,.007,.005,.08,.16,s*.24);
        panel(black,s*.025,.15,-.043,.017,.051,.039);
        for(let j=0;j<7;j++)panel(dark,s*.031,.1,.226+.04*j,.008,.024,.017,-.32);
        const fan=(c,x,r)=>loft(c,[[-.004,r,r],[.004,r,r]],.56,new T.Matrix4().makeRotationZ(PI/2).setPosition(s*x,.079,.074));
        fan(black,.051,.093);fan(heat,.056,.073);fan(iron,.061,.05);fan(0xffbe52,.065,.029);
      }
      panel(rubber,-.019,-.009,0,.102,.126,.121,-.2,0,0,.021);
    }else if(item===6){
      // Pale dorsal scales and a long horned muzzle distinguish the ice rifle at range.
      const ice=0xc1f4ff,blue=0x29c6e8,snow=0xf3f6ff,ink=0x203151;
      panel(dark,0,.076,.12,.091,.112,.457,0,0,0,.012);
      panel(ink,0,.09,-.153,.092,.081,.197,0,0,0,.013);
      panel(blue,0,.087,.374,.071,.053,.261);
      panel(snow,0,.106,.439,.118,.072,.154,0,0,0,.018);
      panel(ice,0,.058,.441,.104,.022,.145);
      panel(ink,0,.172,.032,.124,.032,.086);
      panel(blue,0,-.025,.081,.076,.107,.11,.07,0,0,.011);
      for(const s of [-1,1]){
        panel(snow,s*.05,.204,.025,.011,.066,.029);
        panel(blue,s*.058,.112,.469,.009,.018,.038,.24);
        for(let j=0;j<7;j++)panel(j%2?ice:blue,s*.05,.093,-.123+j*.075,.033,.061,.047,-.64,0,.14*s,.01);
        loft(snow,[[.119,.037,.087,s*.046,.404],[.205,.003,.008,s*.085,.305]],.4);
      }
    }else if(item===5){
      // The arc finish uses the same skeleton, grip and barrel length as the AWM.
      const dusk=0x233355,frost=0xbbd5ee,core=0x29cfff,iris=0x456af1;
      panel(dusk,0,.085,.168,.093,.097,.664,0,0,0,.014);
      panel(black,0,.076,-.164,.09,.105,.155,0,0,0,.013);
      panel(frost,0,.106,.529,.066,.058,.375,0,0,0,.012);
      panel(dusk,0,.102,.733,.058,.063,.102,0,0,0,.008);
      panel(core,0,.104,.741,.061,.064,.015);
      panel(dusk,0,-.014,.106,.067,.142,.092,.11);
      panel(black,0,.172,.048,.053,.071,.126);
      panel(dusk,0,.209,.042,.136,.106,.216,0,0,0,.019);
      for(const s of [-1,1]){
        panel(iris,0,.209,.042+s*.108,.112,.081,.01,0,0,0,.009);
        panel(core,0,.209,.042+s*.113,.079,.062,.006,0,0,0,.01);
        panel(frost,s*.064,.229,.04,.016,.035,.195);
        panel(core,s*.051,.077,.229,.011,.027,.549);
        panel(frost,s*.05,.122,.211,.017,.041,.493,0,0,0,.006);
        panel(iris,s*.046,.074,.584,.013,.03,.281);
        for(let j=0;j<3;j++)panel(frost,s*.057,.068,.137+j*.07,.013,.077,.024,-.55);
        panel(core,s*.034,-.011,.105,.012,.056,.061,.11);
      }
    }else if(item===3||role==='sniper'){
      // Use the existing weapon bone for the AWM and both hands. Faceted
      // cross sections keep the scope readable without another draw pass.
      const marksman=role==='sniper';
      const gold=marksman?0x424a40:0xdca443,edge=marksman?0x9d915d:0xffdf86,
        bronze=marksman?0x171e1c:0x8c5721,enamel=marksman?0x869170:0xf2eee5;
      const shaft=(c,x,y,z,len,w,tip=w)=>loft(c,[[-len/2,w,w],[len/2,tip,tip]],.585,
        new T.Matrix4().makeRotationX(PI/2).setPosition(x,y,z));
      panel(gold,0,.078,.131,.088,.106,.707,0,0,0,.013);
      panel(enamel,0,.073,.175,.096,.076,.606,0,0,0,.011);
      panel(gold,0,.071,-.162,.087,.105,.129,0,0,0,.015);
      panel(enamel,0,.072,-.171,.094,.076,.118,0,0,0,.016);
      panel(bronze,0,-.019,.107,.064,.111,.091,.08,0,0,.007);
      panel(gold,0,-.023,.107,.068,.086,.074,.08,0,0,.004);
      for(const s of [-1,1]){
        panel(gold,s*.048,.08,.176,.005,.009,.57);
        panel(0x50318b,s*.05,.08,.112,.01,.019,.019,.785);
      }
      shaft(gold,0,.098,.554,.206,.036);
      shaft(enamel,0,.098,.59,.085,.039);
      shaft(gold,0,.098,.704,.151,.055);
      shaft(edge,0,.098,.761,.013,.059);
      shaft(black,0,.098,.78,.004,.038);
      shaft(bronze,-.05,.121,.406,.091,.026);
      shaft(0xd38aff,-.05,.121,.454,.006,.018);
      for(const z of [-.027,.12])panel(bronze,0,.156,z,.053,.064,.038);
      shaft(gold,0,.206,.051,.233,.058);
      shaft(gold,0,.206,.155,.072,.056,.096);
      for(const s of [-1,1]){
        const z=s<0?-.098:.211;
        shaft(gold,0,.206,z,.076,.092);
        shaft(edge,0,.206,z+s*.031,.009,.098);
        shaft(0x09162c,0,.206,z+s*.039,.004,.079);
      }
      panel(gold,-.055,.211,-.093,.014,.079,.073,0,0,-.2,.006);
      panel(gold,0,.252,.057,.051,.05,.045);
      panel(enamel,0,.282,.057,.13,.058,.071,0,0,0,.009);
      panel(0x7685ad,0,.284,.018,.099,.038,.009);
      panel(gold,-.074,.093,-.046,.103,.015,.012,0,0,.18);
      loft(edge,[[.066,.016,.016,-.126,-.046],[.077,.032,.032,-.126,-.046],[.094,.019,.019,-.126,-.046]],.54);
      panel(dark,-.019,-.009,0,.102,.126,.121,-.2,0,0,.021);
    }else{
      // Fictional energy projector and gloved hands move as one assembly.
      panel(dark,0,.074,.098,.093,.139,.435,0,0,0,.016);
      panel(iron,0,.144,.093,.076,.024,.364,0,0,0,.006);
      panel(plate,0,.089,.299,.112,.101,.231,0,0,0,.016);
      panel(black,0,.086,.413,.091,.082,.066,0,0,0,.008);
      panel(light,0,.087,.447,.053,.04,.008);
      panel(hot,0,.087,.452,.033,.023,.006);
      panel(iron,0,.078,-.15,.075,.091,.116,.074,0,0,.01);
      for(const s of [-1,1]) {
        panel(orange,s*.047,.088,.089,.012,.039,.132);
        for(let j=0;j<3;j++) panel(black,s*.055,.094,.313+j*.029,.015,.069,.014,.25);
      }
      panel(black,-.019,-.009,0,.102,.126,.121,-.2,0,0,.021);
      for(let i=0;i<4;i++){
        panel(rubber,-.022,-.052+i*.024,.043,.095,.021,.039,0,0,0,.006);
      }
    }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    g.setAttribute('signal',new T.Uint8BufferAttribute(signals,1));
    g.setAttribute('skinIndex',new T.Uint8BufferAttribute(bones,4));
    g.setAttribute('skinWeight',new T.Uint8BufferAttribute(weights,4));
    g.setIndex(ix);
    return g;
  }

  function spriteMap(flare) {
    const c=document.createElement('canvas'); c.width=c.height=128;
    const ctx=c.getContext('2d'), g=ctx.createRadialGradient(64,64,0,64,64,64);
    if (flare) {
      g.addColorStop(0,'#ffffed'); g.addColorStop(.12,'#fff3c0');
      g.addColorStop(.26,'#ffae51ad'); g.addColorStop(.48,'#ff852959');
      g.addColorStop(1,'#ff601200');
    } else {
      g.addColorStop(0,'#000000de'); g.addColorStop(.33,'#0000008f');
      g.addColorStop(.78,'#0000002b'); g.addColorStop(1,'#00000000');
    }
    ctx.fillStyle=g; ctx.fillRect(0,0,128,128);
    const tx=new T.CanvasTexture(c); tx.colorSpace=T.SRGBColorSpace;
    return tx;
  }
  const down=new V(0,-1,0);
  function protectionIcon(){
    const c=document.createElement('canvas');c.width=c.height=64;
    const g=c.getContext('2d');
    g.beginPath();g.moveTo(32,4);g.lineTo(55,13);g.lineTo(54,33);
    g.quadraticCurveTo(51,49,32,60);g.quadraticCurveTo(13,49,10,33);
    g.lineTo(9,13);g.closePath();
    g.fillStyle='#0c2339';g.fill();g.lineWidth=5;g.strokeStyle='#d4fbff';g.stroke();
    g.fillStyle='#bdfbff';g.fillRect(28,19,8,24);g.fillRect(20,27,24,8);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
  }
  let paneMap,ringShape,jetShape;
  function hexPane(){
    const c=document.createElement('canvas');c.width=256;c.height=128;
    const g=c.getContext('2d'),grad=g.createLinearGradient(0,0,12,128);
    grad.addColorStop(0,'#55eeff99');grad.addColorStop(.48,'#27b1dd22');
    grad.addColorStop(1,'#22eaffbb');g.fillStyle=grad;g.fillRect(0,0,256,128);
    g.strokeStyle='#bdfaff45';g.lineWidth=1.3;
    for(let i=-1;i<16;i++)for(let j=-1;j<9;j++){
      g.beginPath();
      for(let k=0;k<6;k++){
        const a=k*PI/3;
        g.lineTo(18*i+12*cos(a),(j+.5*(i&1))*20.785+12*sin(a));
      }
      g.closePath();g.stroke();
    }
    const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return tx;
  }
  function guardField(root,tool){
    paneMap||=hexPane();
    const pane=new T.Mesh(shadowPlane,new T.MeshBasicMaterial({map:paneMap,transparent:true,depthWrite:false,side:T.DoubleSide}));
    pane.position.set(0,.501,.018);pane.scale.set(.785,.247,1);tool.add(pane);
    const hit=new T.Mesh(shadowPlane,new T.MeshBasicMaterial({map:paneMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    hit.position.set(0,-.016,.144);hit.scale.set(.91,1.307,1);hit.userData.fxWarm=true;tool.add(hit);
    ringShape||=new T.RingGeometry(.87,1,36,1,-.83,1.66);
    const wave=new T.Mesh(ringShape,new T.MeshBasicMaterial({color:0x44f3ff,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));
    wave.rotation.set(PI/2,0,PI/2);wave.position.set(0,.093,0);wave.userData.fxWarm=true;root.add(wave);
    return {pane,hit,wave,dispose(){pane.material.dispose();hit.material.dispose();wave.material.dispose()}};
  }
  // Each jet is one strip of camera-facing lobes and rising sparks. Travel
  // is limited by the same scene trace that stops the attack at cover.
  function heatStream(root){
    if(!jetShape){
      const pos=[],idx=[];
      for(let j=0;j<68;j++){
        const i=j*4;
        for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]])pos.push(x,y,j);
        idx.push(i,i+1,i+2,i,i+2,i+3);
      }
      jetShape=new T.BufferGeometry();
      jetShape.setAttribute('position',new T.Float32BufferAttribute(pos,3));jetShape.setIndex(idx);
    }
    const stream=new T.Mesh(jetShape,new T.ShaderMaterial({
      uniforms:{flow:{value:new V(1,0,0)}},transparent:true,depthWrite:false,
      vertexShader:`
        uniform vec3 flow;
        varying vec2 off;
        varying vec3 tint;
        varying float weight;
        varying float seed;
        void main(){
          float k=position.z;
          float spark=step(43.5,k);
          float t=fract(k*(17./44.)+flow.z*(1.51+.49*spark));
          float a=flow.z*6.3+k*14.81+t*6.8;
          float endAt=max(.71,flow.x);
          float s=mix(.71,endAt,t);
          float r=(.106+.127*s)*(.98+.22*sin(k*3.4));
          r=min(r,.075+(endAt-s)*1.3);
          float f=sin(k*394.51);
          float drift=(.41+1.36*spark)*r*t;
          vec3 center=vec3(cos(a)*drift,1.30+sin(flow.y)*s+sin(a)*drift+.09*t*t+s*spark*t*.123,s*cos(flow.y));
          vec4 mv=modelViewMatrix*vec4(center,1.);
          off=position.xy;
          float farEnough=smoothstep(.21,1.33,-mv.z);
          r*=mix(.44,1.,farEnough);
          weight=farEnough*(1.-smoothstep(.73,1.,t))*smoothstep(.69,1.18,flow.x);
          seed=a;
          tint=mix(vec3(1.,.76,.115),vec3(.96,.038,.003),t*.88);
          if(spark>.5){
            mv.xy+=off*vec2(.016,.033)*(.81+.49*f);
            tint=vec3(1.,.585,.079);
          }else{
            vec2 axis=(modelViewMatrix*vec4(0.,sin(flow.y),cos(flow.y),0.)).xy;
            float mag=length(axis);
            axis=mag>.001?axis/mag:vec2(1.,0.);
            float w=min(r*(1.+mag*.63),.074+endAt-s);
            mv.xy+=axis*off.x*w+vec2(-axis.y,axis.x)*off.y*r;
            weight*=mix(.20,.74,mag);
          }
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        varying vec2 off;
        varying vec3 tint;
        varying float weight;
        varying float seed;
        void main(){
          float d=dot(off,off);
          d+=.22*sin(off.y*8.+off.x*3.+seed)*sin(7.*off.x-off.y*6.+seed)*d;
          d+=.08*sin(off.y*22.+off.x*13.-seed*2.)*d;
          float a=max(0.,1.-d);
          vec3 rgb=mix(vec3(.89,.029,.001),tint,a*a)+vec3(.86,.378,.096)*pow(a,5.);
          gl_FragColor=vec4(rgb,weight*a*a*(1.+.45*a));
          #include <colorspace_fragment>
        }`
    }));
    stream.frustumCulled=false;stream.userData.fxWarm=true;root.add(stream);return stream;
  }
  // One reusable strip mesh for the blade edge, its wake and the short
  // filaments that break off the edge. It lives in the attacker's +Z plane
  // and depth-tests against the world in the same pass as the shield.
  let slashGeometry;
  function katanaWake(root){
    if(!slashGeometry){
      const vertices=[],idx=[];
      for(let strip=0;strip<16;strip++){
        const steps=strip<4?(mobile?28:44):4;
        for(let i=0;i<=steps;i++){
          const j=vertices.length/3,t=i/steps;
          vertices.push(t,0,strip,t,1,strip);
          if(i<steps)idx.push(j,j+1,j+3,j,j+3,j+2);
        }
      }
      slashGeometry=new T.BufferGeometry();
      slashGeometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      slashGeometry.setIndex(idx);
    }
    const material=new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,
      uniforms:{age:{value:0},stroke:{value:0}},
      vertexShader:`
        uniform float age,stroke;
        varying vec2 uvBlade;
        varying float light;
        varying float under;
        void main(){
          float t=position.x,h=position.y,id=position.z;
          float seed=fract(id*0.618034);
          float fleck=step(3.5,id);
          float tip=clamp(stroke+.018-.057*min(id,2.),.001,1.);
          float tail=smoothstep(.27,1.,age)*.94;
          float pct=mix(min(tail,tip),tip,t);
          float bow=sin(3.14159265*t);
          float radius=1.17+.28*age;
          float band=.43;
          float offset=0.;
          light=1.;
          if(id>.5){
            band=.036;
            radius+=id<1.5?.079:-.225;
            offset=(id<1.5?.032:-.07)*bow;
            light=.68;
          }
          // The outer edge passes the camera in melee. Keep a faint
          // curved reflection on the inner third of the moving blade.
          if(id==3.){
            radius=.57+.076*age;
            band=.255;
            offset=.024;
            light=.64*(1.-smoothstep(1.4,2.85,-modelViewMatrix[3].z));
          }
          if(fleck>.5){
            float p=fract(.3587*id);
            pct=.045+.81*seed+t*(.024+.071*p);
            float dt=max(0.,age-pct*.52);
            radius=1.09+.058*sin(id*9.)+dt*(.37+.74*p);
            band=.008+.018*p;
            offset=(.26*sin(13.*id)-.23*dt)*dt;
            light=smoothstep(.0,.045,dt)*(1.-smoothstep(.07,.36,dt));
          }
          float angle=-1.14+2.28*pct;
          float width=pow(max(bow,0.),.74)*band;
          float x=sin(angle),r=radius-h*width;
          vec3 p=vec3(.835*x*r,-.55*x*r+offset+.063+.49*h*width,cos(angle)*r);
          vec4 mv=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*mv;
          uvBlade=vec2(t,h);
          light*=smoothstep(.10,.68,-mv.z)*(1.-smoothstep(.54,1.,age));
          under=id==3.?0.:step(.5,id);
        }`,
      fragmentShader:`
        varying vec2 uvBlade;
        varying float light;
        varying float under;
        void main(){
          float t=uvBlade.x,h=uvBlade.y;
          float line=1.-smoothstep(.02,.116,abs(h-.105));
          float shine=pow(max(0.,1.-h),2.4);
          vec3 col=mix(vec3(.18,.048,.62),vec3(.25,.72,1.),shine);
          col=mix(col,vec3(.94,1.,1.),line);
          col=mix(col,vec3(.7,.85,1.),under);
          float a=mix((.83*shine+.51*line)*smoothstep(0.,.08,h),1.,under);
          gl_FragColor=vec4(col,min(1.,a)*light*smoothstep(0.,.17,t)*(1.-smoothstep(.95,1.,t)));
          #include <colorspace_fragment>
        }`
    });
    material.forceSinglePass=true;
    const wake=new T.Mesh(slashGeometry,material);
    wake.name='Katana wake';wake.frustumCulled=false;wake.visible=false;
    root.add(wake);
    return wake;
  }
  function createGuard(type=0,team,role='') {
    const kit=teamKits[team],key=kit?3+team*3+type:role?role+type:type;
    if (!forms[key]){
      forms[key]=skin(type,team,0,role);
      if(!kit)forms[key].far=skin(type,team,0,role,true);
    }
    if (!shadowMap) {shadowMap=spriteMap(false);flashMap=spriteMap(true);}
    const options=kit?[forms[key],forms[key],...[2,3,4,5,6].map(slot=>{
      const code=key+slot*9;
      return forms[code]||(forms[code]=skin(type,team,slot));
    })]:null;
    const root=new T.Group(), rig={}, parts=[];
    const material=new T.MeshPhongMaterial({vertexColors:true,shininess:28,specular:0x262b2e});
    const power={value:1};
    material.onBeforeCompile = shader=>{
      shader.uniforms.signalPower=power;
      shader.uniforms.signalColor={value:role?new V(...variants[role].signal):team===1?new V(.011,.42,1.32):new V(1.05,.074,.006)};
      shader.vertexShader='attribute float signal; varying float vSignal;\n'+
        shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSignal = signal;');
      // Every vertex above has exactly one joint and weight 1. Fetch one
      // matrix per vertex instead of blending four on every device.
      shader.vertexShader=shader.vertexShader
        .replace('#include <skinbase_vertex>','mat4 rigidBone=bindMatrixInverse * getBoneMatrix(skinIndex.x) * bindMatrix;')
        .replace('#include <skinnormal_vertex>','objectNormal=mat3(rigidBone)*objectNormal;')
        .replace('#include <skinning_vertex>','transformed=(rigidBone*vec4(transformed,1.0)).xyz;');
      shader.fragmentShader='uniform float signalPower; uniform vec3 signalColor; varying float vSignal;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += signalPower * vSignal * signalColor;');
    };
    const suit=new T.SkinnedMesh(forms[key],material);
    suit.boundingSphere=new T.Sphere(new V(0,.82,0),1.72);
    root.add(suit);
    for (const name of skeletonNames) {
      const bone=rig[name]=new T.Bone(); bone.name=name; parts.push(bone);
      const parent=name==='rotor'?(role==='shield'?rig.chest:role==='ninja'?rig.head:rig.tool):name==='pelvis' ? suit : name==='chest'||/^(thigh|shin|foot)/.test(name) ? rig.pelvis : rig.chest;
      parent.add(bone);
    }
    // All geometry is authored in its joint's own local coordinates.
    suit.bind(new T.Skeleton(parts));
    const {pelvis,chest,head,tool}=rig;
    const wake=role==='ninja'?katanaWake(root):null;
    const bladePose=wake?new T.Quaternion():null;
    const field=role==='shield'?guardField(root,tool):null,stream=role==='flame'?heatStream(root):null;
    let shieldIcon;
    if(kit){
      if(!shieldMap)shieldMap=protectionIcon();
      shieldIcon=new T.Sprite(new T.SpriteMaterial({map:shieldMap,depthWrite:false}));
      shieldIcon.scale.setScalar(.21);shieldIcon.position.y=.34;head.add(shieldIcon);
    }
    const flare=new T.Sprite(new T.SpriteMaterial({map:flashMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
    flare.position.set(0,.088,.497); (field?rig.rotor:tool).add(flare);
    let scopeLight;
    if(role==='sniper'){
      scopeLight=new T.Sprite(new T.SpriteMaterial({map:flashMap,color:0xff9747,depthWrite:false,transparent:true,blending:T.AdditiveBlending}));
      scopeLight.position.set(0,.208,.282);tool.add(scopeLight);
    }
    const shade=new T.Mesh(shadowPlane,new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,opacity:.75}));
    shade.rotation.x=-PI/2; shade.position.y=.013; root.add(shade);
    const end=new V(), mid=new V(), dir=new V(), bend=new V();
    const parentRotation=new T.Quaternion(),barrelAngles=new T.Euler();
    const seed=Math.random()*PI*2;
    function reach(upper,lower,target,l1,l2) {
      dir.subVectors(target,upper.position);
      const length=Math.max(.001,Math.min(l1+l2-.0001,dir.length()));
      dir.normalize(); bend.addScaledVector(dir,-bend.dot(dir)).normalize();
      const along=(l1*l1-l2*l2+length*length)/(2*length);
      mid.copy(dir).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-along*along)));
      lower.position.copy(upper.position).add(mid);
      upper.quaternion.setFromUnitVectors(down,mid.normalize());
      lower.quaternion.setFromUnitVectors(down,dir.subVectors(target,lower.position).normalize());
    }
    function update(dt, state) {
      const {time=0,phase=0,move=0,alert=0,hit=0,dead=0,flash=0}=state;
      const slot=kit?(state.slot??0):0;
      if(kit)suit.geometry=options[state.themed&&slot===3?5:state.themed&&!slot?6:slot]||forms[key];
      else suit.geometry=state.distant?forms[key].far:forms[key];
      const falling=smooth(dead,0,.82), drop=smooth(dead,.14,.89);
      const live=1-falling, aim=alert*live;
      const slide=kit?Math.min(state.slide||0,state.low||0)*live:0;
      const m=move*live*(1-slide);
      const step=sin(phase)*m, bounce=Math.abs(cos(phase))*m;
      const breath=sin(time*2.54+seed)*live;
      const recoil=hit*live, nod=state.headHit?recoil*recoil:0, stagger=sin(dead*PI), jolt=flash*live;
      const flat=kit?T.MathUtils.clamp(state.flat||0,0,1)*live:0;
      const low=role==='shield'?.343*(state.unit?.screen??1)*live:kit||role==='heavy'||role==='ninja'?T.MathUtils.clamp(state.low||0,0,1)*live*(1-flat):0;
      // The avatar faces local +Z, so the player's right is local -X.
      const lean=(state.lean||0)*live,shift=lean*(.072-.05*flat);
      const bendAngle=lean*(.56-.09*low-.26*flat);
      const pitch=flat*1.32;
      const height=mix(.903+.006*breath-.039*aim-.034*m+.028*bounce-.043*recoil,.171,flat)-.381*low-.14*slide;
      pelvis.position.set(.026*step-shift,mix(height,.166,drop)-.13*stagger, -.48*falling-.182*low-.34*flat);
      pelvis.rotation.set(pitch-1.54*falling,.071*step+.12*falling,-.036*step+.058*falling);
      chest.rotation.set(mix(.035+.084*aim+.097*m+.008*breath-.26*recoil-.03*jolt-.22*stagger,-.19,flat)+.386*low-.52*slide,
        -.128*step+.1*recoil-.084*falling,.039*step-.14*recoil+.01*falling+bendAngle);
      head.position.set(-.032*aim,.718,.022+.035*aim+.012*m);
      head.rotation.set(-pitch-chest.rotation.x*.82-.033*aim+.046*breath-.138*recoil-.30*nod-.044*falling,
        -chest.rotation.y*.84+.21*sin(time*.87+seed)*(1-aim)*live+.46*falling,.093*aim+.046*recoil+.155*nod-.68*bendAngle);
      tool.position.set(-.115+.033*aim-.24*falling,.314+.075*aim+.009*breath-.235*falling,
        .225+.026*aim-.03*jolt-.209*falling);
      tool.rotation.set(.39-.521*aim-.11*jolt-.09*recoil+.035*step+1.01*falling,
        .15-.053*aim-.063*step-.19*falling,.032+.02*breath+.13*recoil+.81*falling);
      const unit=state.unit;
      const glow=unit?unit.hot*live:0;
      if(role==='shield'){
        const open=unit?unit.screen:1, pulse=unit?.pulse||0,fit=mission.shieldFit;
        tool.scale.set(Math.max(.01,open),.018+.982*open,Math.max(.02,open));
        parentRotation.multiplyQuaternions(pelvis.quaternion,chest.quaternion).invert();
        // Keep both the face and shield aligned through the run cycle.
        end.set(0,fit.headY-fit.duck*open,fit.headZ).sub(pelvis.position).applyQuaternion(parentRotation);
        head.position.lerp(end,live);
        tool.position.set(0,fit.center,.406).sub(pelvis.position).applyQuaternion(parentRotation);
        tool.quaternion.copy(parentRotation);
        rig.rotor.position.set(-.49+.22*(1-open),.332+.057*aim,.229-.046*jolt);
        rig.rotor.rotation.set(-chest.rotation.x-(unit?.aimPitch||0)-.068*jolt,-chest.rotation.y+.043,0);
        const {pane,hit,wave}=field;
        pane.visible=open>.08;
        pane.material.opacity=.66+glow*.34;
        hit.visible=(unit?.glint||0)>.02||glow>.24;
        if(hit.visible)hit.material.opacity=Math.min(1,unit.glint+.31*glow);
        wave.visible=false;
        if(wave.visible){
          wave.scale.setScalar(.54+2.38*(1-pulse));
          wave.material.opacity=.13+.74*pulse;
          wave.position.y=.093+.354*pulse;
        }
      }else if(role==='sniper'){
        const light=unit?.stage==='wind'?unit.progress:0;
        tool.rotation.set(-chest.rotation.x-(unit?.aimPitch||0)-.092*jolt,-chest.rotation.y-pelvis.rotation.y,0);
        tool.position.y-=.022;
        scopeLight.visible=light>0&&dead===0;
        scopeLight.material.opacity=.44+.56*light;
        scopeLight.scale.setScalar(.19+.65*light*light+.05*sin(time*20));
      }else if(role&&role!=='ninja'){
        const hold=glow*glow;
        rig.rotor.position.set(0,.091,.346);
        rig.rotor.rotation.z=unit?.barrel||0;
        tool.rotation.x=mix(tool.rotation.x,-chest.rotation.x-(unit?.jetPitch||0)-.056*jolt,hold);
        tool.rotation.y=mix(tool.rotation.y,-chest.rotation.y-pelvis.rotation.y,glow);
        tool.position.x+=.064*glow;
        tool.position.y-=.049*aim;
        tool.position.z-=.037*aim;
        if(stream){
          stream.visible=!!unit&&unit.jet>.725&&dead===0;
          if(stream.visible)stream.material.uniforms.flow.value.set(unit.jet/(unit.size||1),unit.jetPitch,time-unit.jetTime);
        }
      }
      if(slot===2){
        const sweep=sin(PI*(state.swing||0)/.34)*live;
        tool.rotation.x-=.38+.25*sweep;
        tool.rotation.y+=.33+1.23*sweep;
        tool.position.x+=.21*sweep;
        tool.position.z+=.083*sweep;
      }
      if(low||flat){
        tool.position.x-=.046*flat;
        tool.position.y=mix(tool.position.y+.072*low,.625,flat);
        tool.position.z=mix(tool.position.z,.182,flat);
        tool.rotation.x-=.386*low+.998*flat-.52*slide;
      }
      let tuck=0,lunge=0;
      if(role==='ninja'){
        const roll=unit?.stage==='roll'?unit.progress:0,wind=unit?.stage==='wind'?unit.progress*live:0;
        const age=1-(unit?.slash||0),stroke=smooth(age,0,.67),cut=age<1?1-smooth(age,.60,1):0;
        tuck=Math.pow(Math.max(0,sin(PI*roll)),.56)*live;
        lunge=cut*smooth(age,0,.28)*live;
        const leanIn=(.19*m+.14*aim)*(1-.85*Math.max(wind,cut))*live+.07*lunge;
        pelvis.rotation.x+=2*PI*roll*live;
        pelvis.position.y+=.136*tuck-.032*lunge;
        chest.rotation.x+=leanIn+.85*tuck;chest.rotation.y-=.31*(1-tuck)*live;
        head.rotation.x+=-.85*leanIn+1.05*tuck;
        tool.position.set(-.213+.166*lunge-.029*wind,.168+.13*wind+.266*lunge,.275-.164*wind+.174*lunge);
        tool.rotation.set(-.61+.29*wind+.13*step+.08*breath+.12*lunge-.55*tuck,
          .87-.44*wind-.54*lunge-1.87*tuck,.32+.42*wind);
        // Wind up over the right shoulder, then sweep diagonally in the
        // same arc as the luminous edge. Both wrists follow via the arm IK.
        wake.visible=age<1&&age>=0&&dead<=0;
        if(wind||cut){
          const k=live*(wind||cut),yaw=wind?-1.14:-1.14+2.28*stroke,x=sin(yaw);
          end.set(-.014+.142*x,.466-.122*x,.318+.075*cos(yaw));
          tool.position.lerp(end,k);
          parentRotation.multiplyQuaternions(pelvis.quaternion,chest.quaternion);
          barrelAngles.set(0,yaw,-.582,'ZYX');
          bladePose.setFromEuler(barrelAngles).premultiply(parentRotation.invert());
          tool.quaternion.slerp(bladePose,k);
          if(wake.visible){
            wake.position.copy(tool.position).applyQuaternion(chest.quaternion)
              .add(chest.position).applyQuaternion(pelvis.quaternion).add(pelvis.position);
            wake.material.uniforms.age.value=age;
            wake.material.uniforms.stroke.value=stroke;
          }
        }
        rig.rotor.position.set(.014,.046,-.142);
        rig.rotor.rotation.set(.21*sin(time*6)+.56*m+.24*tuck,.21*cos(time*5),.06*step);
      }
      // Alternate the reaching arm with the opposite knee on the pool ladder.
      const climb=kit?(state.climb||0)*live:0;
      const stride=climb?cos(PI*state.rung):0;
      const pull=kit?state.pull||0:0;
      const liftBody=smooth(pull,0,.22)*(1-smooth(pull,.71,1))*live;
      if(kit){
        tool.scale.setScalar(Math.max(.001,1-climb-liftBody));
        shade.material.opacity=.75*(1-climb);
        pelvis.position.z+=.148*climb;
        chest.rotation.x-=.094*climb;
        if(liftBody){
          chest.rotation.x+=.53*liftBody;
          head.rotation.x-=.29*liftBody;
          pelvis.position.y-=.204*liftBody;
          pelvis.position.z+=.078*liftBody;
          shade.material.opacity*=1-liftBody;
        }
        if(state.spinPitch!=null&&slot!==2&&!climb&&!pull&&!dead){
          // Cancel suit yaw and torso tilt for the barrel before solving
          // the arms. The local barrel axis is +Z.
          parentRotation.multiplyQuaternions(pelvis.quaternion,chest.quaternion).invert();
          barrelAngles.set(-state.spinPitch,state.turn||0,0,'YXZ');
          tool.quaternion.setFromEuler(barrelAngles).premultiply(parentRotation);
          tool.position.set(-.064,.43-.23*flat,.246+.15*flat-.024*jolt)
            .applyAxisAngle(upAxis,state.turn||0).applyQuaternion(parentRotation);
        }
      }
      if(kit&&state.inspect&&!climb&&!pull){
        const look=live*state.inspect;
        tool.rotateY(.86*look);tool.rotateZ((.33+.17*sin(time*3.1))*look);
        tool.rotation.x-=.28*look;tool.position.y+=.038*look;
        tool.position.z+=.097*look;
      }
      if(slot===3&&state.cant){
        const tilt=.75*live*state.cant;
        tool.rotateZ(-tilt);
        tool.position.y+=.043*tilt;
      }
      for(let i=0;i<2;i++){
        const s=i?1:-1, up=rig['upper'+i], fore=rig['fore'+i], thigh=rig['thigh'+i], shin=rig['shin'+i], foot=rig['foot'+i];
        up.position.set(.227*s,.428,0);
        if(i) end.set(.077,.016,.21-.105*flat);
        else end.set(-.045,-.031,-.029);
        if(i&&slot===4){
          const t=.69-(state.pumping||0);
          const stroke=smooth(t,.17,.354)-smooth(t,.384,.597);
          end.set(.046,.016,.305-.079*stroke-.092*flat);
        }
        if(role==='ninja')end.set(s*.014,-.016,i?-.086:.069);
        end.applyQuaternion(tool.quaternion).add(tool.position);
        if(field){
          if(i)end.set(.174,.125,.323);
          else end.copy(rig.rotor.position);
        }
        if(i&&slot===2)end.set(.215+.038*step,.315+.018*bounce,.373);
        if(i) end.lerp(mid.set(.444,.104,-.045),falling);
        bend.set(.48*s,-1+.78*flat,1.92*flat-.48).lerp(mid.set(.65*s,-.28,-.14),falling);
        if(climb)end.lerp(mid.set(s*.23,.62+s*stride*.158,.433-.055*Math.abs(stride)),climb);
        if(pull){
          const grab=smooth(pull,.02+.04*i,.23+.04*i)*(1-smooth(pull,.56+.04*i,.84+.04*i));
          end.lerp(mid.set(s*.21,.39-.431*smooth(pull,.14,.56),.42-.236*smooth(pull,.39,.69)),grab);
        }
        reach(up,fore,end,.278,.252);
        thigh.position.set(s*.103,-.013,0);
        const lift=Math.max(0,s*cos(phase))*m;
        foot.position.set(s*(.155+.052*aim+.148*falling)+shift,
          mix(.09-height,-.786,falling)+.115*lift,
          .032+s*(.07*live+.08*aim+.237*step)-.056*falling+(.144-s*.042)*low);
        if(role==='ninja'){
          if(lunge)foot.position.lerp(mid.set(s*.183,-height+.21,s*.491+.06),lunge);
          if(tuck)foot.position.lerp(mid.set(s*.139,-.232,-.24),tuck);
        }
        if(flat){
          // Feet stay near the floor as the pelvis tips forwards into prone.
          const dy=.09-height+.07*flat+.058*lift,dz=mix(foot.position.z,-.735+s*.045*step,flat);
          foot.position.set(foot.position.x+s*.081*flat,cos(pitch)*dy+sin(pitch)*dz,cos(pitch)*dz-sin(pitch)*dy);
        }
        bend.set(s*(.17+.34*aim+.53*falling+flat),0,1-.93*flat);
        if(slide){
          // Plant one heel out front and fold the other knee outwards.
          foot.position.lerp(mid.set(s*(i?.16:.29),.09-height,i?.746:.31),slide);
          bend.lerp(mid.set(s*(i?.12:.84),1,.3),slide);
        }
        if(climb)foot.position.lerp(mid.set(s*.134,-.586-s*stride*.139,.303-.075*s*stride),climb);
        if(pull){
          const plant=smooth(pull,.135+i*.143,.47+i*.143)*(1-smooth(pull,.623+i*.084,.92+i*.08));
          foot.position.lerp(mid.set(s*.16,-.31-i*.065,.49-.115*i),plant);
        }
        reach(thigh,shin,foot.position,.412,.414);
        foot.rotation.set(.24*lift-.11*s*step+.47*falling-.9*flat-(i?.94:.17)*slide,s*(.131+.2*aim+.36*falling),.09*s*falling);
      }
      if(kit){
        const k=state.headScale||1;
        head.scale.setScalar(k);
        suit.boundingSphere.radius=1.72+.34*(k-1);
        if(state.bigHead){
          const h=avatarHelmet(state.low||0,state.flat||0,state.lean||0,k);
          parentRotation.multiplyQuaternions(pelvis.quaternion,chest.quaternion).invert();
          end.set(h.x,h.y,h.z).sub(pelvis.position).applyQuaternion(parentRotation);
          head.position.lerp(end,live);
        }
      }
      shade.scale.set(1.12+aim*.22,.89+falling*1.61+flat*1.72,1);
      shade.position.z=-.47*falling-.32*flat;
      power.value=live*(1+.34*aim+glow*(1.68+.43*sin(31*time)));
      const intensity=Math.min(1,jolt+(role?.53:0)*glow);
      flare.visible=intensity>.02&&slot!==2&&role!=='ninja';
      flare.position.z=field?.45:role==='sniper'?.785:role?.576:slot===3?.785:slot===4?.639:.497;
      if(flare.visible){
        flare.material.color.setHex(slot===4?0x977bff:state.themed?(slot===3?0x55afff:0x85fff8):0xffffff);
        flare.scale.setScalar((role?.106:.19)+.55*intensity);
        flare.material.opacity=intensity;
      }
      material.emissive.setRGB(.63*recoil+.036*jolt,.075*recoil+.012*jolt,.028*recoil+.002*jolt);
      if(shieldIcon){
        shieldIcon.visible=state.shield>0&&dead===0;
        if(shieldIcon.visible){
          const glow=.36+.17*sin(time*6.5);
          material.emissive.r+=glow*(team===0?.59:.07);
          material.emissive.g+=glow*(team===0?.23:.33);
          material.emissive.b+=glow*(team===0?.06:.56);
        }
      }
    }
    update(0,{});
    return {root,wake,update,muzzle:flare,dispose(){
      field?.dispose();stream?.material.dispose();wake?.material.dispose();
      suit.skeleton.dispose(); material.dispose(); shade.material.dispose(); flare.material.dispose();shieldIcon?.material.dispose();scopeLight?.material.dispose();
    }};
  }
  window.createGuard=createGuard;
})(THREE);

;
// Shared flow field for the short exhaust jets and the much larger burner.
// Sample two scrolling octaves instead of animating many lights per weapon.
function turbineJet(T,field) {
  if(!field){
    const data=new Uint8Array(128*128*4);
    let n=18;
    for(let i=0;i<data.length;i+=4){
      n=(Math.imul(1664525,n)+1013904223)>>>0;
      data[i]=n>>>24;data[i+1]=n>>>16;data[i+2]=n>>>8;data[i+3]=255;
    }
    field=new T.DataTexture(data,128,128);
    field.wrapS=field.wrapT=T.RepeatWrapping;
    field.magFilter=field.minFilter=T.LinearFilter;field.needsUpdate=true;
  }
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{field:{value:field},clock:{value:0},cold:{value:0},energy:{value:1},flare:{value:0}},
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D field;
      uniform float clock, cold, energy, flare;
      void main(){
        vec2 p=vec2(2.*st.x-1.,st.y);
        vec2 q=vec2(p.x*4.8,p.y*7.-clock*6.);
        vec3 n=texture2D(field,q/128.).rgb-.5;
        vec3 m=texture2D(field,(q*2.85+vec2(clock,clock*4.5)+n.rg*2.7)/128.).rgb-.5;
        float detail=texture2D(field,(q*5.1+m.gb*2.)/128.).b-.5;
        float v=n.r*.76+n.g*.18+m.r*.63+m.b*.26+detail*.35;
        float y=clamp(p.y+v*.17,0.,1.);
        float off=p.x+(n.g*.43+m.g*.21)*y;
        float r=abs(off)/(.35+.18*sin(4.7*y)+flare*.36);
        float column=1.03-.53*r-.83*y+(.24+.64*y)*v;
        float burst=1.13-length(vec2(p.x*1.3,(y-.34)*1.85))+v*.51;
        float core=mix(column,burst,flare);
        float h=1.-smoothstep(.72,1.,p.y);
        float body=smoothstep(.20,.53,core)*h;
        float halo=exp(-p.x*p.x*5.2)*(1.-y)*h;
        vec3 base=mix(vec3(1.,.19,.008),vec3(.26,.12,1.),cold);
        vec3 hot=mix(vec3(1.,.75,.035),vec3(.76,.55,1.),cold);
        vec3 c=mix(base,hot,smoothstep(.35,.67,core));
        c=mix(c,vec3(1.,.99,.96),smoothstep(.64,.91,core));
        float a=(body+halo*.44)*energy*smoothstep(0.,.055,p.y)*(1.-smoothstep(.76,1.,abs(p.x)));
        gl_FragColor=vec4(c,min(a,1.));
      }`
  });
}

// A bounded, depth-tested world pass. Age advances with the simulation,
// including the last elimination when the score clock is stopped.
function createTurbineFX(T,mobile,audio) {
  const scene=new T.Scene(),tau=2*Math.PI,limit=mobile?4:6;
  const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>clamp(t)**2*(3-2*clamp(t));
  const jet=turbineJet(T),field=jet.uniforms.field.value;
  const quad=new T.PlaneGeometry(1,1),axis=new T.Vector3(0,0,1),normal=new T.Vector3();
  function texture(paint){
    const c=document.createElement('canvas');c.width=c.height=256;
    const ctx=c.getContext('2d');ctx.translate(128,128);paint(ctx);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
  }
  function radial(c,r,stops){
    const g=c.createRadialGradient(0,0,0,0,0,r);
    for(const [x,color] of stops)g.addColorStop(x,color);
    c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);
  }
  const seal=texture(c=>{
    radial(c,127,[[0,'#ff7d17ed'],[.38,'#ffac2880'],[.8,'#ffa8265a'],[1,'#ff9f1200']]);
    for(let i=0;i<6;i++){
      c.rotate(tau/6);
      c.fillStyle='#ffc44899';c.beginPath();
      c.moveTo(-48,91);c.lineTo(48,91);c.lineTo(34,75);c.lineTo(-34,75);c.fill();
      c.shadowBlur=9;c.shadowColor='#ff9c15';
      c.lineWidth=4;c.strokeStyle='#fffacd';
      c.beginPath();c.moveTo(-55,95);c.lineTo(55,95);c.stroke();
      c.lineWidth=2;c.beginPath();c.moveTo(-35,84);c.lineTo(35,84);c.stroke();
      for(let j=-2;j<=2;j++)c.fillRect(13*j-2,65,4,5);
    }
    c.shadowBlur=0;c.lineWidth=2;c.beginPath();c.arc(0,0,58,0,tau);c.stroke();
  });
  const light=texture(c=>radial(c,128,[[0,'#ffffef'],[.1,'#fffac3f7'],[.29,'#ffc7349e'],[.56,'#ff721935'],[1,'#ff360000']]));
  let seed=714;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const smoke=texture(c=>{
    for(let i=0;i<48;i++){
      const a=i*2.4,d=random()*79,k=Math.floor(110+random()*113);
      c.save();c.translate(Math.cos(a)*d,Math.sin(a)*d);
      radial(c,48-d*.1,[[0,'rgba('+k+','+k+','+k+',.56)'],[.54,'rgba('+k+','+k+','+k+',.22)'],[1,'#0000']]);
      c.restore();
    }
  });
  // Bake stacked lip, vanes, bevels and the hot inner throat into one mesh.
  function nozzle(){
    const pos=[],clr=[];
    const layers=[
      [.32,0,0x382633],[.38,.04,0x17182b],[.38,.08,0xffba58],
      [.354,.10,0x2d2630],[.295,.301,0x665b64],[.292,.328,0xcaa67a],
      [.275,.345,0x242034],[.226,.346,0x321832],[.21,.321,0xff2840],[0,.305,0x9724de]
    ];
    const pt=(k,i)=>{
      const [r,y]=layers[k],a=i*tau/16;
      return [r*Math.cos(a),y,r*Math.sin(a)];
    };
    for(let i=0;i<16;i++)for(let k=0;k<layers.length-1;k++){
      const shade=k>=7?1:.64+.4*Math.cos(i*.392)+(i%2)*.23;
      for(const [u,v] of [[k,i],[k+1,i],[k+1,i+1],[k,i],[k+1,i+1],[k,i+1]]){
        pos.push(...pt(u,v));
        const c=new T.Color(layers[u][2]).multiplyScalar(shade);
        clr.push(c.r,c.g,c.b);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(clr,3));return geo;
  }
  const hub=nozzle(),alloy=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const count=mobile?28:52,sparks=[];
  // Two separate waves, one firing upwards, the other out of the ruptured base.
  for(let i=0;i<count;i++){
    const a=i*2.4,d=random(),first=i%2===0,chip=i%6===1;
    const speed=first?1.2+d*3:2.1+3.3*d,vy=first?3.2+random()*5:1+random()*3.65;
    sparks.push({x:speed*Math.cos(a),z:speed*Math.sin(a),vy,chip,
      start:(first?0:.79)+random()*(first?.16:.065),life:.27+.29*random(),w:chip?.047+random()*.046:.011+random()*.012,
      hot:i%5!==0});
  }
  const sparkMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true});
  const pool=[];
  for(let j=0;j<limit;j++){
    const root=new T.Group();scene.add(root);root.visible=false;
    function attach(obj,order){root.add(obj);obj.renderOrder=order;return obj}
    const base=attach(new T.Mesh(hub,alloy),0);
    const ring=attach(new T.Mesh(quad,new T.MeshBasicMaterial({map:seal,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})),1);
    ring.position.y=.042;
    const glow=attach(new T.Sprite(new T.SpriteMaterial({map:light,transparent:true,blending:T.AdditiveBlending,depthWrite:false})),4);
    const fire=attach(new T.Mesh(quad,j?turbineJet(T,field):jet),3);
    const clouds=Array.from({length:mobile?3:5},()=>attach(new T.Sprite(new T.SpriteMaterial({map:smoke,transparent:true,depthWrite:false})),2));
    const geo=new T.BufferGeometry(),points=new Float32Array(count*18),colors=new Float32Array(count*18);
    geo.setAttribute('position',new T.BufferAttribute(points,3).setUsage(T.DynamicDrawUsage));
    geo.setAttribute('color',new T.BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage));
    geo.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),4.5);
    const shower=attach(new T.Mesh(geo,sparkMat),5);
    pool.push({root,base,ring,fire,glow,clouds,points,colors,shower,ground:new T.Quaternion(),age:0});
  }
  function spray(o,t,s,c){
    let offset=0;
    const {points,colors,shower}=o;
    for(const b of sparks){
      const u=t-b.start;
      if(u<=0||u>=b.life)continue;
      const y=.28+u*(b.vy-6.5*u);
      if(y<0)continue;
      const w=b.w*(1-(u/b.life)**2),x=b.x*u,z=b.z*u;
      const dx=b.chip?w*Math.sin(u*46):b.x*.04,dy=b.chip?w*1.45:(b.vy-13*u)*.031,dz=b.chip?w*Math.cos(u*23):b.z*.04;
      const rx=b.chip?w*c:dy*w*5*c,ry=b.chip?0:(s*b.z-c*b.x)*w*.82,rz=b.chip?-w*s:-dy*w*5*s;
      for(let i=0;i<6;i++){
        const sign=i===0||i===3||i===5?1:-1;
        const tail=i===0||i===1||i===3;
        points[offset]=x+rx*sign-(tail?dx:0);
        points[offset+1]=y+ry*sign-(tail?dy:0);
        points[offset+2]=z+rz*sign-(tail?dz:0);
        const hot=b.hot&&!b.chip;
        colors[offset++]=hot?1:b.hot?(tail?.2:.9):.11;
        colors[offset++]=hot?(tail?.21:.87):.065;
        colors[offset++]=hot&&!tail?.33:.014;
      }
    }
    shower.geometry.setDrawRange(0,offset/3);
    shower.geometry.attributes.position.needsUpdate=true;
    shower.geometry.attributes.color.needsUpdate=true;
    shower.visible=offset>0;
  }
  function pose(o,cam){
    const {age,base,ring,fire,glow,clouds,root}=o;
    // Hold the column through the recorded whine. Keep both explosive
    // transients at their original animation speed.
    const t=age<.22?age:age<detonation ? .22+(age-.22)*.57/(detonation-.22) : .79+(age-detonation);
    const theta=Math.atan2(cam.position.x-root.position.x,cam.position.z-root.position.z);
    const rise=smooth(t/.071),blow=t-.79;
    const h=1-smooth((t-.39)/.245),blast=blow>=0?(1-smooth((blow-.04)/.24)):0;
    base.visible=blow<0;base.scale.setScalar(.69+.31*rise);
    ring.visible=t<1.06;
    ring.scale.setScalar(1.63+rise*.27+.095*Math.sin(t*7)+.73*smooth(blow/.25));
    ring.quaternion.copy(o.ground);ring.rotateZ(.17+.3*t);
    ring.material.opacity=(.91+.09*Math.cos(t*21))*(1-smooth(blow/.25));
    const width=blow<0?1.15+.69*h:1.3+1.2*smooth(blow/.105);
    const height=blow<0?.31+h*(1.9+.78*rise+.1*Math.sin(t*39)):1.4+.38*smooth(blow/.095);
    fire.visible=h+blast>.01;
    if(fire.visible){
      fire.rotation.y=theta;
      fire.position.y=height*.5+(blow<0?.26:.015);
      fire.scale.set(width,height,1);
      const u=fire.material.uniforms;
      u.clock.value=t*1.85;u.energy.value=1.24*(h+blast);
      u.flare.value=blow>=0?1:.73*(1-smooth(t/.21));
    }
    glow.visible=blow<.36;
    glow.position.y=blow<0?.32+.67*h:.31;
    glow.material.opacity=blow<0?.18+h*(.68+.27*Math.cos(t*27)):1-smooth(blow/.32);
    glow.scale.setScalar(blow<0?.52+h*(1.98+1.3*(1-rise)):1.1+2.6*smooth(blow/.147));
    for(let i=0;i<clouds.length;i++){
      const q=clouds[i],low=i<2,u=low?blow:t-.053*(i-2),d=low?.58:1.07;
      q.visible=u>=0&&u<d;
      if(!q.visible)continue;
      const f=u/d,dist=(low?.6:.4)*(.19+Math.sin(f*1.9)),a=i*2.4;
      q.position.set(dist*Math.cos(a),low?.17+.89*f:.95+.16*i+1.5*f,dist*Math.sin(a));
      q.scale.setScalar((low?.49:.73)+1.33*f);
      q.material.opacity=.86*smooth(f/.18)*(1-smooth((f-.24)/.76));
      q.material.rotation=a+.74*f;q.material.color.setRGB(.148+.55*(1-f)**5,.132,.145);
    }
    spray(o,t,Math.sin(theta),Math.cos(theta));
  }
  let active=0;
  function start(b,layout){
    let o=pool.find(q=>!q.root.visible);
    if(o)active++;
    else o=pool.reduce((x,y)=>x.age>y.age?x:y);
    // Fit the seal to inclined floors without tilting the vertical burner.
    // Discontinuities at the edge of a crate are not a ramp.
    const x=b.drawX??b.x,z=b.drawZ??b.z,y=b.y;
    const surface=(u,v)=>layout.ground(u,v,.06,y);
    const h=surface(x,z),onFloor=Number.isFinite(h)&&Math.abs(h-y)<.24;
    const slope=(a,b)=>onFloor&&Math.abs(a-h)<.23&&Math.abs(b-h)<.23?(a-b)/.7:0;
    normal.set(slope(surface(x-.35,z),surface(x+.35,z)),1,slope(surface(x,z-.35),surface(x,z+.35))).normalize();
    o.ground.setFromUnitVectors(axis,normal);
    o.root.position.set(x,onFloor?h:y,z);
    o.root.visible=true;o.age=0;
  }
  const detonation=1.16;
  function advance(dt,p,ending=false){
    if(!active)return;
    // Only the nearest detonation in a simultaneous multi-kill is audible.
    let volume=0,pan=0,delay=0;
    for(const o of pool)if(o.root.visible){
      const prev=o.age;o.age+=dt;
      if(prev<detonation&&(ending||o.age>=detonation)){
        const q=o.root.position,x=q.x-p.x,z=q.z-p.z,d=Math.hypot(x,q.y-p.eye,z);
        const gain=Math.max(0,1-d/36);
        if(gain>volume){volume=gain;delay=Math.max(0,detonation-o.age);pan=(x*Math.cos(p.angle)+z*Math.sin(p.angle))/(d||1)}
      }
      if(o.age>=detonation+.59){o.root.visible=false;active--}
    }
    if(volume)audio.play('rupture',volume,pan,delay);
  }
  function render(renderer,cam){
    if(!active)return;
    for(const q of pool)if(q.root.visible){
      pose(q,cam);
      // Don't flash the whole screen when the camera is inside the column
      // (victim's respawn view or a point blank shot). Keep the floor seal.
      const d=Math.hypot(cam.position.x-q.root.position.x,cam.position.z-q.root.position.z);
      if(d<1.42&&Math.abs(cam.position.y-q.root.position.y)<3.25){
        const near=smooth((d-.38)/1.04);
        q.glow.material.opacity*=near;
        q.fire.material.uniforms.energy.value*=near;
        for(const puff of q.clouds)puff.material.opacity*=near;
      }
    }
    renderer.render(scene,cam);
  }
  function reset(){
    active=0;for(const q of pool)q.root.visible=false;
  }
  function warm(renderer,cam){
    if(active)return;
    const q=pool[0];q.root.visible=true;q.root.position.set(0,0,-4);q.age=.17;
    pose(q,cam);renderer.render(scene,cam);q.root.visible=false;
  }
  return {start,advance,render,reset,warm,finish:p=>advance(0,p,true),get count(){return active}};
}

;
// 动能弧光. The receiver, field coils and sight all use the same grip
// coordinates as the classic rifle. No second world camera or scope render.
function createInductionRifle({T,mobile,batch,add,box,tube,link,ball,texture,metal,ease}) {
  const root=new T.Group(),bolt=new T.Group(),cell=new T.Group(),coil=new T.Group();
  const {PI:pi,sin,cos}=Math;
  const carbon=0x101725,ink=0x19253c,mid=0x334660,steel=0x6984a5,white=0xe1eaf6,lip=0xa1bbd4;
  const blue=0x254bb1,indigo=0x393386,copper=0xe9a456,glow=0x32bdff,core=0xb8f7ff;
  const light=new T.MeshBasicMaterial({vertexColors:true});
  const satin=new T.MeshPhongMaterial({vertexColors:true,specular:0x889bb9,shininess:49});
  root.name='AWM · 动能弧光';root.add(bolt,cell,coil);
  // Interlocking armour plates in the longitudinal plane. Coordinates are
  // (distance down the barrel, height); the outside faces catch the light.
  function fin(c,x,w,points,b=1.25) {
    const s=new T.Shape(points.map(([z,y])=>new T.Vector2(-z,y)));
    const geo=new T.ExtrudeGeometry(s,{depth:w,bevelSize:b,bevelThickness:b,bevelSegments:1,curveSegments:1});
    add(geo,c,x-w*.5,0,0,0,pi/2);
  }
  function contour(w,h,k){
    return [[-w+k,-h],[w-k,-h],[w,-h+k],[w,h-k],[w-k,h],[-w+k,h],[-w,h-k],[-w,-h+k]].map(q=>new T.Vector2(...q));
  }
  function rim(c,z,d,w,h,k,t,b=.68){
    const s=new T.Shape(contour(w+t,h+t,k+t*.56));s.holes.push(new T.Path(contour(w,h,k).reverse()));
    const geo=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:1,curveSegments:1});
    add(geo,c,0,0,z-d/2);
  }
  batch(root,()=>{
    // Slim return rail, stepped muzzle and suspended fore-end.
    tube(ink,0,-117,-509,14,570);
    tube(carbon,0,-117,-771,21,101,0,12);
    for(const [z,r,d,c] of [[-816,20,12,steel],[-807,22,4,copper],[-721,24,10,steel],[-709,18,6,blue],[-570,20,32,carbon]])tube(c,0,-117,z,r,d,0,12);
    for(let i=0;i<8;i++){
      const a=(i+.5)*pi/4;
      box(i%2?mid:steel,-21*sin(a),-117+21*cos(a),-766,9,4,65,1,0,0,a);
    }
    box(carbon,0,-130,-279,57,51,515,7);
    box(ink,0,-126,2,73,73,432,10);
    box(carbon,0,-95,10,53,20,333,4);
    for(let j=0;j<19;j++)box(mid,0,-83,-197+j*15,43,7,9,1);
    // A split skeleton stock and arched lower brace.
    fin(ink,0,48,[[107,-98],[220,-82],[392,-93],[393,-127],[316,-131],[245,-115],[150,-142]],4);
    fin(mid,0,39,[[145,-134],[188,-149],[346,-143],[402,-122],[382,-160],[191,-177],[132,-160]],3);
    fin(ink,0,51,[[50,-150],[126,-150],[177,-271],[109,-272],[72,-192]],5);
    box(steel,0,-273,142,60,9,84,3);
    box(ink,0,-129,405,68,111,38,9);
    box(carbon,0,-134,431,72,134,22,6);
    box(steel,0,-196,38,17,11,91,2);
    box(mid,0,-178,5,16,41,13,3);
    link(copper,[0,-157,41],[0,-185,32],5,3);
    for(const sign of [-1,1]){
      box(mid,sign*25,-121,-593,12,37,280,4);
      box(carbon,sign*32,-121,-506,7,34,111,3);
      box(blue,sign*29,-140,-387,6,11,284,2);
      fin(mid,sign*31,13,[[-524,-131],[-487,-160],[-180,-166],[-150,-145],[-399,-150]]);
      fin(ink,sign*38,14,[[-213,-96],[-183,-86],[112,-94],[123,-155],[5,-167],[-161,-165],[-220,-151]],2);
      for(let i=0;i<4;i++){
        box(steel,sign*47,-116,-156+i*32,6,25,10,1,-.5);
        box(carbon,sign*48,-130,38+i*17,7,26,8,1,.42);
      }
      // Laminated coil enclosure with a window beneath the cheek rest.
      tube(carbon,sign*46,-119,-21,38,12,1,28);
      tube(steel,sign*52,-119,-21,30,3,1,32);
      tube(ink,sign*54,-119,-21,27,3,1,32);
      tube(copper,sign*57,-119,-21,13,3,1,12);
      box(ink,sign*34,-108,233,13,37,151,6,.03);
      box(blue,sign*26,-153,310,9,9,145,3,.04);
      for(let i=0;i<5;i++)box(mid,sign*27,-222+i*15,132-i*4,6,8,42,1,-.3);
      // Optical rail, laser diode and barrel clamps.
      for(const u of [-54,77]){
        box(ink,sign*19,-70,u,12,38,33,3);
        box(steel,sign*19,-51,u,16,8,37,2);
      }
    }
    box(mid,39,-89,-415,23,21,98,4);
    tube(ink,39,-89,-462,9,17);
    tube(glow,39,-89,-471,5.6,3);
    // Floating binocular bridge, aperture and a physical range display.
    rim(carbon,37,260,43,32,9,5,1);
    for(const z of [-91,-78,139,154])rim(mid,z,10,43,32,9,8,1);
    rim(ink,166,14,43,32,9,8.6,1.3);
    rim(carbon,174,3,43,32,9,5.1,.7);
    box(ink,0,-55,99,85,25,133,6);
    box(mid,0,-55,171,80,24,14,4);
    box(carbon,0,-55,179,70,18,4,3);
    box(mid,0,40,74,48,11,93,2);
    for(const s of [-1,1]){
      box(mid,s*49,0,46,9,54,162,3);
      box(ink,s*54,0,46,6,31,115,2);
      for(let j=0;j<5;j++)box(steel,s*58,-3,64+j*9,4,19,4,1,-.33);
      tube(carbon,s*57,1,1,25,12,1,24);
      tube(steel,s*63,1,1,20,4,1,18);
      tube(ink,s*65,1,1,17,4,1,16);
      tube(copper,s*67,1,1,9,4,1,10);
      for(const z of [115,135])box(steel,s*35,31,z,14,13,9,2,0,0,-s*pi/4);
    }
  });
  batch(root,()=>{
    for(const s of [-1,1]){
      // Ceramic blades leave the blue return path exposed between the skins.
      fin(lip,s*26,8,[[-711,-97],[-570,-88],[-523,-107],[-678,-111]],1.4);
      fin(white,s*33,9,[[-565,-88],[-503,-78],[-198,-80],[-171,-96],[-239,-102],[-482,-96]],1.8);
      fin(steel,s*31,9,[[-362,-135],[-230,-143],[-148,-166],[-238,-167],[-321,-156]]);
      fin(white,s*44,7,[[-219,-102],[-176,-86],[-70,-86],[-94,-97],[-169,-97],[-187,-111]]);
      fin(white,s*44,8,[[5,-96],[71,-84],[158,-98],[115,-111],[27,-106]]);
      fin(lip,s*41,8,[[1,-146],[97,-136],[160,-108],[126,-145],[92,-154],[32,-162]]);
      fin(white,s*35,9,[[144,-88],[198,-77],[337,-81],[370,-98],[242,-102],[193,-93]],2.1);
      fin(lip,s*51,6,[[-70,23],[35,39],[117,31],[107,22],[25,24],[-64,12]]);
      fin(steel,s*50,7,[[-74,-21],[-56,-32],[102,-35],[121,-24],[17,-24],[-28,-18]]);
      for(const z of [-502,-201,42,138,202,318]){
        const x=z< -260?39:z<155?49:40,y=z<-260?-92:z<155?-98:-90;
        tube(carbon,s*x,y,z,4,3,1,8);tube(lip,s*(x+1),y,z,2.4,2,1,6);
      }
      for(let i=0;i<8;i++)box(ink,s*38,-90,-493+13*i,4,10,6,1,.53);
      for(const z of [-718,-539,-252])box(copper,s*34,-123,z,4,16,5,1);
    }
    for(const z of [168,-91])rim(steel,z,3,51,40,13.5,2.7,.42);
    box(white,0,40,-21,47,6,84,2);
    box(copper,0,41,135,23,4,14,1);
    box(blue,0,-77,218,53,9,77,3);
    // Chamfered retaining screws, shock pads and ceramic spine.
    // Keep all fasteners outside the real 86 x 64 mm opening.
    for(const s of [-1,1]){
      for(const sign of [-1,1]){
        const x=42.05*s,y=31.6*sign;
        tube(ink,x,y,175.24,3.2,1.25,0,12);
        tube(steel,x,y,175.98,2.12,.55,0,10);
        tube(carbon,x,y,176.3,1.19,.25,0,6);
        box(mid,s*48,sign*15.1,175.3,3.7,8.6,1.2,.54);
        for(let j=0;j<3;j++)box(carbon,s*48,sign*(12.7+j*2.22),176,3,.83,.41,.1);
      }
      // Ribbed shields on the windage knobs.
      for(let j=0;j<24;j++){
        const w=j*pi/12;
        box(j%3?steel:carbon,s*64,1+17*cos(w),17*sin(w),7,3,1.9,.43,w);
      }
      for(let j=0;j<4;j++)box(ink,s*38,-98,193+j*15,8,11,8,1,.49);
      for(let j=0;j<3;j++){
        const z=237+j*24;
        fin(j===0?steel:mid,s*15,9,[[z-9,-80],[z+3,-76],[z+11,-76],[z+2,-85],[z-12,-85]],.5);
      }
      box(steel,s*22,-83,271,6,9,111,1,-.046);
      fin(s>0?steel:lip,s*39,4,[[336,-83],[360,-89],[339,-102],[276,-105],[298,-99],[329,-99]],1);
      // Load-indicator seals above the rifle grip.
      for(let i=0;i<3;i++)tube(i===2?copper:steel,s*48,-113,66+i*8,2.4,3,1,8);
    }
    box(ink,0,-78,284,26,12,72,3,.096);
    for(let j=0;j<5;j++)box(j===0?copper:steel,0,-70-j*1.1,254+j*12,24,3,5,.8,.095);
    box(carbon,0,36.2,175.3,39,4,1,.5);
    for(const s of [-1,1])box(mid,s*28,36.2,175.23,12,1.18,1,.3);
  },satin);
  batch(root,()=>{
    for(const s of [-1,1]){
      box(glow,s*30,-119,-612,3,7,176,1);
      box(core,s*38,-126,-370,2,3.7,303,.5);
      box(glow,s*46,-148,-126,3.1,3,92,.5);
      box(glow,s*41,-112,248,3,4,96,.8);
      box(core,s*58,1,68,3,2,66,.4);
      box(glow,s*40,-116,247,4,2.5,105,.7);
      box(core,s*28,36.2,175.84,8,.59,.48,.1);
      for(let j=0;j<5;j++)box(j===2?core:glow,s*(2+j*3.6),36.2,176,2,1.56,.55,.14,0,0,.44*s);
      for(let i=0;i<3;i++)box(i===2?core:glow,s*26,-77.4,247+14*i,3,2.5,8,.7);
      tube(core,s*70,1,1,5.7,2,1,12);
      for(let j=0;j<3;j++)box(s>0?core:glow,s*49,6-j*6,176,2.4,3,1,.3);
    }
    for(const z of [-800,-715,-700])tube(glow,0,-117,z,z===-800?22:18,3,0,12);
    rim(0x498aba,175.9,.7,43.24,32.24,9.1,.9,0);
    box(core,0,-75,219,16,6,52,2);
  },light);
  // Indexed rotating coil and two silver shutters open when inspected.
  coil.position.set(0,-119,-21);
  batch(coil,()=>{
    for(const s of [-1,1]){
      for(let i=0;i<12;i++){
        const a=i*pi/6;
        box(i%3===0?core:glow,s*57,22*cos(a),22*sin(a),4,7,5,1,a+.31);
      }
      tube(core,s*60,0,0,8,2,1,12);
    }
  },light);
  const doors=[];
  for(const s of [-1,1]){
    const door=new T.Group();root.add(door);doors.push(door);
    batch(door,()=>{
      fin(white,0,7,[[-82,-4],[-59,5],[20,7],[67,-10],[-23,-6],[-63,-16]]);
      fin(blue,0,8,[[-36,-4],[20,4],[43,-5],[-28,-8]],.8);
    },satin);
    door.position.set(s*53,-91,-21);
  }
  batch(cell,()=>{
    box(ink,0,-205,-66,63,105,93,7,.052);
    box(steel,0,-247,-64,69,15,98,5,.052);
    box(carbon,0,-257,-63,61,11,90,3,.052);
    for(const s of [-1,1]){
      fin(lip,s*33,5,[[-110,-180],[-102,-236],[-87,-242],[-81,-210],[-54,-176]],1.2);
      for(let i=0;i<4;i++)box(i===3?copper:glow,s*34,-191-i*12,-54+i*2,4,6,49-i*5,1,.09);
    }
  });
  batch(bolt,()=>{
    tube(steel,0,0,-53,16,105);
    tube(ink,0,0,3,19,13,0,12);
    tube(copper,0,0,10,13,4,0,12);
    link(ink,[0,0,-8],[51,0,0],12,8);
    link(lip,[48,0,0],[135,-25,4],8,5);
    ball(carbon,144,-25,4,18,16,16);
    tube(glow,144,-25,4,16,4,1,12);
  });
  // A depth mask in the true opening keeps the other end of the scope
  // from covering the world. Only the coating fades out as the eye moves in.
  const aperture=new T.ShapeGeometry(new T.Shape(contour(43.45,32.45,9.24)));
  const uv=aperture.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)/87,.5+uv.getY(i)/65);
  const mask=new T.Mesh(aperture,new T.MeshBasicMaterial({colorWrite:false}));
  mask.renderOrder=-4;mask.position.z=175.3;root.add(mask);
  const glass=texture(c=>{
    let g=c.createRadialGradient(92,101,2,119,123,159);
    [[0,'#3885bc'],[.33,'#14508b'],[.76,'#0d1838'],[1,'#060d23']].forEach(v=>g.addColorStop(...v));
    c.fillStyle=g;c.fillRect(0,0,256,256);
    g=c.createLinearGradient(76,22,189,137);
    [[0,'#eeffff86'],[.12,'#dceeff46'],[.125,'#1d6ffd18'],[.58,'#f0ffff04'],[.59,'#7ddaff34'],[1,'#11133300']].forEach(v=>g.addColorStop(...v));
    c.fillStyle=g;c.fillRect(0,0,256,256);
    c.strokeStyle='#71bcff93';c.lineWidth=2;
    c.beginPath();c.ellipse(125,110,106,96,-.7,2.83,4.52);c.stroke();
    c.beginPath();c.ellipse(138,116,97,121,-.3,-.23,1.32);c.stroke();
    for(const [x,y,r] of [[51,39,31],[64,51,9],[189,159,37]]){
      const a=c.createRadialGradient(x,y,1,x,y,r);
      a.addColorStop(0,'#e1ffffec');a.addColorStop(.25,'#7dd8ff92');a.addColorStop(1,'#5bd5ff00');
      c.fillStyle=a;c.fillRect(x-r,y-r,r*2,r*2);
    }
  });
  const mirror=new T.Mesh(aperture,new T.MeshBasicMaterial({map:glass,transparent:true,depthWrite:false}));
  mirror.position.z=175.6;root.add(mirror);
  const plate=document.createElement('canvas');plate.width=320;plate.height=76;
  const display=plate.getContext('2d'),map=new T.CanvasTexture(plate);
  map.colorSpace=T.SRGBColorSpace;map.minFilter=T.LinearFilter;map.generateMipmaps=false;
  const led=new T.Mesh(new T.PlaneGeometry(66,15.68),new T.MeshBasicMaterial({map}));
  led.position.set(0,-55,181.4);root.add(led);
  let value='',sample=-1;
  function meter(label){
    if(label===value)return;
    value=label;display.fillStyle='#041929';display.fillRect(0,0,320,76);
    display.fillStyle='#4cdfff';display.fillRect(5,16,4,46);
    for(let i=0;i<4;i++)display.fillRect(19+i*8,44-i*7,5,12+i*7);
    display.font='bold 44px Consolas,monospace';display.fillStyle='#c1f8ff';display.fillText(label,73,54,235);
    map.needsUpdate=true;
  }
  meter('----.- M');
  const word=texture(c=>{
    c.fillStyle='#17233a';c.fillRect(0,0,256,256);
    c.fillStyle='#e1efff';c.font='italic 900 94px Arial';c.fillText('ARC',15,114,219);
    c.fillStyle='#46caff';c.fillRect(16,135,220,8);
    c.font='bold 48px Consolas';c.fillText('INDUCTION  /  04',16,210,218);
  });
  const mark=new T.Mesh(new T.PlaneGeometry(54,18),new T.MeshBasicMaterial({map:word}));
  mark.position.set(-57.23,0,40);mark.rotation.y=-pi/2;root.add(mark);
  // A narrow strip follows both banks down the length of the weapon. This
  // shader runs only on its surface; there is no full-screen bloom pass.
  const field=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    uniforms:{time:{value:0},surge:{value:0},wave:{value:0}},
    vertexShader:`varying vec2 pass;
      void main(){pass=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 pass;uniform float time,surge,wave;
      float ridge(float x,float rate){
        float u=floor(x);float k=fract(x);
        vec2 h=sin((vec2(u,u+1.)*153.67+time*rate)+sin(vec2(u,u+1.)*.987+time*5.)*8.);
        return mix(h.x,h.y,k);
      }
      void main(){
        float x=pass.x,y=pass.y*2.-1.;
        float pulse=exp(-100.*pow(abs(x-wave),2.));
        float strength=.39+surge*.77+pulse*.55;
        float a=abs(y-strength*(.36*ridge(x*15.,13.)+.18*ridge(x*35.,23.)+.11*ridge(x*94.,18.)));
        float b=abs(y+.15*ridge(x*18.-8.,7.)+.08*ridge(x*31.,25.));
        vec3 c=vec3(.013,.21,1.)*exp(-4.*abs(y))*(1.+surge)+vec3(.08,.55,1.)*(exp(-10.*a)+.54*exp(-19.*b))
              +vec3(.82,.97,1.)*exp(-75.*a);
        gl_FragColor=vec4(c,smoothstep(.0,.06,x)*smoothstep(.0,.05,1.-x)*(.63+.43*pulse+.43*surge)*(1.-y*y));
      }`
  });
  field.forceSinglePass=true;
  const strips=[];
  for(const s of [-1,1]){
    const strip=new T.Mesh(new T.PlaneGeometry(716,53),field);
    strip.position.set(s*43,-117,-273);strip.rotation.y=s*pi/2;strip.renderOrder=4;
    // The waves run from the action to the muzzle on both sides.
    if(s<0){const u=strip.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,1-u.getX(i))}
    strips.push(strip);root.add(strip);
  }
  const bloom=texture(c=>{
    const g=c.createRadialGradient(128,128,1,128,128,126);
    [[0,'#b8fbfffb'],[.17,'#499fffce'],[.45,'#1459fc81'],[1,'#1322ff00']].forEach(p=>g.addColorStop(...p));
    c.fillStyle=g;c.fillRect(0,0,256,256);
  });
  const aura=new T.Sprite(new T.SpriteMaterial({map:bloom,blending:T.AdditiveBlending,depthWrite:false}));
  aura.position.set(-62,-119,-21);aura.renderOrder=4;root.add(aura);
  function animate(s,see,time,tick,unlocked,pulled,drop){
    const power=Math.exp(-tick*7.8),peek=sin(pi*(s.inspect||0))**4;
    const charge=.34+.16*sin(4*time)+power*.68+peek*.4;
    const vent=.83*peek+.57*unlocked+.26*power;
    bolt.position.set(0,-109,161+pulled*67);bolt.rotation.z=.33*unlocked;
    cell.position.set(-drop*28,-drop*162,drop*29);
    coil.rotation.x=time*1.28-2.2*power+peek*.72;
    for(let j=0;j<doors.length;j++){
      const flap=doors[j];
      flap.position.z=-21+vent*31;flap.position.y=-91+vent*10;flap.rotation.x=vent*.23;
    }
    const range=s.beam;
    if(see<.96&&(time-sample>.085||time<sample||sample<0)){
      meter(range?.hit?range.range.toFixed(1).padStart(5,'0')+' M':'----.- M');sample=time;
    }
    mirror.material.opacity=1-see;mirror.visible=see<.999;
    field.uniforms.time.value=time;
    field.uniforms.surge.value=power+.56*peek+.44*unlocked;
    field.uniforms.wave.value=tick<.205?tick/.205:time*1.5%1;
    for(const strip of strips)strip.visible=see<.995;
    aura.visible=see<.995;aura.material.opacity=.48+.44*charge;
    aura.scale.set(119+52*charge,100+65*charge,1);
  }
  return {root,bolt,animate};
}

;
// Frost metal parts are built once. Coordinates use the local view-model
// units, the muzzle points down -Z. A single mesh can contain all finishes.
function iceForge(T,small=false){
  const pos=[],col=[],idx=[],light=[],V=T.Vector3,C=new T.Color(),tint=new T.Color(),{cos,sin,PI:pi}=Math;
  const ink=0x101e36,deep=0x23395b,slate=0x526884,steel=0x7e98b5,
    edge=0xc9e1ed,white=0xf3ffff,river=0x1389ad,floe=0x68def7,core=0x72faff;
  function point(p,c,k=0){
    C.setHex(c);col.push(C.r,C.g,C.b);light.push(k);
    return pos.push(p[0],p[1],p[2])/3-1;
  }
  // Join successive closed rings, retaining shared normals on the bevels.
  function join(a,b,n){
    for(let i=0;i<n;i++){
      const j=(i+1)%n;idx.push(a+i,b+i,b+j,a+i,b+j,a+j);
    }
  }
  function cap(a,n,o){
    for(let i=0;i<n;i++)idx.push(a+i,o,a+(i+1)%n);
  }
  // Sweep a shaped cross section along a spline. The transported normal
  // keeps the narrow edge of a blade steady when the curve changes plane.
  function sweep(colors,path,aspect=1,k=0,detail=2,n=8){
    if(typeof colors==='number')colors=[colors];
    const axis=new V(),tangent=new V(),side=new V(),p=new V(),q=new V();
    const curve=new T.CatmullRomCurve3(path.map(a=>new V(...a)) ,false,'catmullrom',.48);
    const samples=(path.length-1)*Math.max(1,detail-(small&&detail>1?1:0));
    if(small)n=Math.max(4,n-2);
    let last=-1;
    for(let i=0;i<=samples;i++){
      const u=i/samples,x=u*(path.length-1),j=Math.min(path.length-2,Math.floor(x));
      const radius=Math.max(.025,path[j][3]+(path[j+1][3]-path[j][3])*(x-j));
      curve.getPoint(u,p);curve.getTangent(u,tangent);
      if(i===0)axis.set(0,0,1);
      if(Math.abs(tangent.dot(axis))>.997)axis.set(1,0,0);
      axis.addScaledVector(tangent,-axis.dot(tangent)).normalize();
      side.crossVectors(axis,tangent);
      const start=pos.length/3;
      C.setHex(colors[0]);
      if(colors.length>1){
        const y=u*(colors.length-1),v=Math.min(colors.length-2,Math.floor(y));
        C.setHex(colors[v]).lerp(tint.setHex(colors[v+1]),y-v);
      }
      for(let l=0;l<n;l++){
        const a=2*pi*l/n;
        q.copy(p).addScaledVector(axis,cos(a)*radius*aspect).addScaledVector(side,sin(a)*radius);
        pos.push(q.x,q.y,q.z);col.push(C.r,C.g,C.b);light.push(k);
      }
      if(i>0)join(last,start,n);
      else cap(start,n,point([p.x,p.y,p.z],colors[0],k));
      if(i===samples)cap(start,n,point([p.x,p.y,p.z],colors[colors.length-1],k));
      last=start;
    }
  }
  // A curved plate has a raised edge and a central rib. Each plate can be
  // drawn on the side, on the back or on top of a part without a UV seam.
  function plate(palette,border,peak,k=0){
    const [base,rim,top]=Array.isArray(palette)?palette:[palette,palette,palette];
    const n=border.length,first=pos.length/3;
    for(const p of border)point(p,base,k);
    for(const p of border)point(p.map((x,i)=>x+(peak[i]-x)*.17),rim,k);
    join(first,first+n,n);
    if(!small){
      for(const p of border)point(p.map((x,i)=>x+(peak[i]-x)*.79),top,k);
      join(first+n,first+2*n,n);
    }
    cap(first+(small?1:2)*n,n,point(peak,top,k));
  }
  function loft(rings,colors,n=18,k=0){
    n=small?Math.max(6,Math.floor(n*.7)):n;
    let prev=0;
    for(let i=0;i<rings.length;i++){
      const [x,y,z,w,h]=rings[i],first=pos.length/3;
      for(let j=0;j<n;j++){
        const a=2*pi*j/n;
        point([x+cos(a)*w,y+sin(a)*h,z],colors[i%colors.length],k);
      }
      if(i)join(prev,first,n);
      if(!i||i===rings.length-1)cap(first,n,point([x,y,z],colors[i%colors.length],k));
      prev=first;
    }
  }
  function gem(c,[x,y,z],[a,b,d],k=0){
    const rows=small?5:8,pts=[];
    for(let j=0;j<=rows;j++){
      const u=pi*(j/rows-.5),v=Math.max(.01,cos(u));
      pts.push([x,y,z+d*sin(u),a*v,b*v]);
    }
    loft(pts,[c],small?9:14,k);
  }
  function geometry(){
    const g=new T.BufferGeometry();
    for(const [name,data,n] of [['position',pos,3],['color',col,3],['frost',light,1]])g.setAttribute(name,new T.Float32BufferAttribute(data,n));
    g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
    return g;
  }
  return {sweep,loft,plate,gem,geometry,ink,deep,slate,steel,edge,white,river,floe,core};
}
// Brushed silver on one side of each bevel, blue light along the other.
// World apparitions and the gun share the same ice and metal response.
function iceAlloy(T,spirit=false){
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,
    uniforms:{wave:{value:new T.Vector4(0,0,0,1)}},
    vertexShader:`attribute float frost;uniform vec4 wave;
      varying vec3 pigment,N,P,V;varying float ice;
      void main(){
        pigment=color;ice=frost;P=position;N=normalMatrix*normal;
        vec3 moving=position;
        ${spirit?`
        float tail=smoothstep(376.,976.,position.z);
        moving.x+=sin(position.z*.007-wave.x)*tail*177.;
        moving.y+=cos(position.z*.013-wave.x)*tail*84.;
        float tip=smoothstep(212.,720.,abs(position.x));
        moving.y+=tip*94.*cos(wave.x*1.63-1.59);
        moving.z+=tip*63.*sin(wave.x*1.63-1.38);
        `:''}
        vec4 p=modelViewMatrix*vec4(moving,1.);V=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying vec3 pigment,N,P,V;varying float ice;
      uniform vec4 wave;
      void main(){
        ${spirit?'float d=clamp((P.z+247.+.41*abs(P.x)+35.*sin(P.y*.082-P.x*.029)+26.*sin(P.z*.072))/1300.,0.,1.);if(d>wave.w)discard;':''}
        vec3 n=normalize(N),v=normalize(V);
        n=faceforward(n,-v,n);vec3 r=reflect(-v,n);
        float f=pow(max(0.,1.-abs(dot(v,n))),3.);
        float g=r.y-.19*r.x;
        float studio=.17+.42*smoothstep(-.72,.63,g)+.27*smoothstep(.64,.85,g);
        float rim=exp(-abs(g-.54)*20.)+.45*exp(-abs(g+.58)*29.);
        float grain=fract(52.982*fract(dot(floor(P.xy*4.+P.z*.41),vec2(.06711,.00584))));
        float lamp=max(0.,dot(n,normalize(vec3(-.42,.89,.64))));
        float band=max(0.,1.-abs(P.z+P.y*.28+abs(P.x)*.43-wave.y)*.009);
        float frost=ice*(.98+.18*sin(P.z*.035+wave.x)+.8*wave.z+.68*band);
        vec3 c=pigment*(studio*.82+.67*lamp+.043+grain*.093);
        c+=(.044+sqrt(max(pigment,vec3(0.)))*.58)*rim*vec3(1.,1.02,1.08);
        c+=vec3(.14,.41,.65)*f*(.59+.49*ice)+vec3(.02,.49,.84)*band*band*.14;
        c+=frost*(pigment*.9+vec3(.015,.31,.54));
        ${spirit?'c+=vec3(.01,.043,.099)+vec3(.035,.44,.77)*f+vec3(.0,.047,.094)*wave.z+vec3(.51,1.2,1.5)*exp(-34.*abs(d-wave.w));':''}
        gl_FragColor=vec4(c,wave.w);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  material.forceSinglePass=true;
  return material;
}


// Dragon mask looking back along the receiver. The opening is empty all
// the way through, including at full recoil and when the player leans.
function iceDiopter(T,small,alloy){
  const g=iceForge(T,small),{sweep,loft,plate,gem,ink,deep,slate,steel,edge,white,river,floe,core}=g;
  const {PI:pi,sin,cos}=Math,blue=[ink,slate,deep];
  // The mount flares out into the cheeks. It sits behind the snout.
  loft([[0,-60,-132,25,30],[0,-55,-115,34,34],[0,-56,-91,39,34],[0,-57,-71,33,33],[0,-60,-62,28,26]], [ink,deep,deep,slate,deep],24);
  for(const s of [-1,1]){
    const mirror=a=>a.map(([x,y,z,r])=>[s*x,y,z,r]);
    const ridge=(c,nodes,k=0,f=1,d=3,n=10)=>sweep(c,mirror(nodes),f,k,d,n);
    const fold=(c,nodes,peak,k=0)=>plate(c,mirror(nodes),[s*peak[0],peak[1],peak[2]],k);
    // A fine, inward curling tip, a silver highlight and a fuller root.
    ridge([deep,steel,slate,deep,slate,ink],[[0,-28,-92,7.5],[17,-27.7,-93,8],[26,-22,-91,5],[31.7,-10,-90,2.2],[34.1,2,-90,1.36],[34.2,12,-90,1.01],[33,20,-91,.66],[30,28.5,-93,.035]],0,1.45,6,14);
    ridge([river,edge,steel,edge],[[0,-21,-84,.94],[16,-20.3,-86,.81],[25,-17.6,-87,.63],[30,-10,-87.4,.37],[33.1,2,-88.6,.26],[33.5,11,-89,.23],[32.9,19,-90,.1],[30,28.4,-93,.04]],.09);
    ridge([ink,steel,edge],[[6,-23,-84,1.4],[18,-24,-82,2.2],[26,-21,-84,1.7],[31,-12,-87,.17]],0,1,4);
    // Blade sockets under the crescent and two raised temple horns.
    ridge([ink,slate,steel,ink,edge],[[25,-43,-87,7],[29,-35,-80,4.1],[36,-28,-80,2.65],[41,-21,-79,1.2],[43,-14,-79,.04]],0,1.14,4);
    ridge([river,core,white],[[28,-42,-75,1],[33,-33,-78,1.2],[39,-26,-77,.1]],.65);
    fold([deep,steel,slate],[[19,-42,-77],[21,-26,-85],[29,-23,-80],[25,-28,-78],[24,-36,-71],[32,-45,-81]],[21,-33,-72]);
    fold([ink,slate,steel],[[30,-45,-79],[34,-33,-77],[39,-25,-77],[39,-36,-77],[47,-35,-80],[41,-49,-79]],[37,-37,-68]);
    for(let j=0;j<3;j++){
      const y=-33-j*9,x=39-j*.45;
      fold([ink,slate,deep],[[32,y-9,-79],[39,y+5,-73],[x+10,y+5,-79],[46,y-3,-75],[42,y-9,-77],[34,y-11,-71]],[44,y,-69]);
      ridge([ink,edge,slate],[[34,y+3,-71,.9],[41,y+5,-71,1.2],[x+10,y+5,-79,.12]],.03);
      ridge([deep,floe,steel],[[38,y-6,-69,2],[46,y-9,-73,1.65],[50-j*2,y-19,-78,.1]],.31);
    }
    // Dark, faceted eye cavity. The iris itself is a narrow slanted slit.
    fold([slate,ink,ink],[[5,-35,-65],[17,-38,-64],[33,-26,-77],[34,-43,-77],[24,-52,-71],[8,-50,-66]],[20,-41,-60]);
    fold([river,core,white],[[11,-44,-57],[21,-40,-59],[32,-32,-65],[28,-41,-62],[18,-45,-57]],[22,-42,-55],1.05);
    ridge([ink,deep,ink],[[22,-39,-54,.18],[21,-41.2,-53,1.08],[20.7,-44,-54,.16]],0,.58);
    ridge([white,core],[[23,-40,-52,.53],[24,-39,-53,.34]],1.3);
    ridge([deep,steel,edge,steel],[[4,-36,-61,4.4],[12,-39,-60,3.4],[20,-36,-62,2.9],[28,-30,-68,2],[31,-26,-74,.25]],0,1.26);
    ridge([river,core,white],[[14,-44,-54,.15],[23,-44,-55,.87],[30,-38,-61,.3]],.52);
    // Silver outline wraps the cheek and turns into the bottom tusk.
    ridge([deep,edge,slate,steel,slate,edge,deep],[[38,-37,-71,2.5],[33,-34,-67,3.15],[31,-43,-65,3.75],[29,-54,-61,3.15],[25,-59,-59,2.75],[15,-62,-54,2.6],[10,-68,-49,2.4],[0,-74,-47,2.1]],0,1.06,3,12);
    ridge([river,core,white],[[29,-42,-62,.33],[27,-53,-59,.8],[24,-57,-57,.92],[13,-61,-52,.72],[9,-67,-47,.68],[0,-72,-44,.25]],.67);
    ridge([steel,white,floe],[[23,-61,-62,3.6],[21,-67,-56,2.3],[17,-76,-52,.15]],.23,1.09);
    fold(blue,[[0,-37,-60],[14,-45,-60],[29,-43,-63],[26,-59,-58],[15,-65,-53],[0,-78,-48]],[12,-55,-52]);
    ridge([deep,steel,ink],[[34,-42,-69,4],[39,-53,-65,5.1],[36,-63,-62,3.7],[30,-70,-60,1]],0,1.4);
    for(let i=0;i<3;i++){
      const y=-42-i*7;
      ridge([steel,edge,deep],[[37,y,-62,1.1],[42,y-1,-65,.91],[45,y-5,-74,.09]]);
    }
    // Long diamond brow under the socket of the two horns.
    fold([deep,steel,slate],[[0,-19.5,-84],[9,-22.8,-83],[24,-22.4,-86],[19,-27,-74],[14,-37,-63],[7,-42,-57],[0,-38,-54]],[7,-29,-66]);
    ridge([slate,edge,steel],[[0,-20.5,-83,1.06],[8,-22,-82,1.25],[20,-21.7,-82,.4]],.09);
    ridge([ink,steel,slate],[[6,-39,-55,1.36],[13,-45,-54,1.7],[22,-48,-57,2],[26,-53,-59,.5]]);
    ridge([river,core,floe],[[7,-42,-54,.3],[16,-47,-53,1.09],[24,-51,-57,.36]],.86);
    // Frost lamellae fold from the snout down to the chin.
    for(let j=0;j<3;j++){
      const y=-40-j*10.8,w=[22,17,10][j],z=-52+4*j;
      fold([ink,steel,j===1?slate:steel],[[0,y+3,z-.3],[w*.47,y-1,z-2],[w,y-7,z-6],[w-.64,y-12,z-5],[w*.46,y-9,z],[0,y-6,z+1.8]],[w*.35,y-4,z+4.6]);
      ridge([river,floe,core],[[0,y-6,z+1,.92],[w*.46,y-9,z,.82],[w*.87,y-11.2,z-4,.21]],.68);
      ridge([steel,edge,slate],[[0,y+1.4,z+2,.54],[w*.39,y-4,z+4,.64],[w-.3,y-9,z-6,.3]]);
    }
    // Light catches the edges of the two nostrils.
    gem(ink,[s*9,-60,-45],[3.25,2.16,1.24]);
    ridge([deep,edge,slate],[[6,-60,-43,.33],[10,-58,-44,1.02],[13,-61,-45,.22]]);
    // Real side pivots become visible when the rifle is inspected.
    for(let i=0;i<3;i++){
      const x=37+i*4;
      ridge([deep,steel,ink][i],[[x,-57,-95,11-i*2],[x+4,-57,-95,11-i*2]],0,1,1,16);
    }
    for(let i=0;i<6;i++){
      const a=i*pi/3;
      ridge(white,[[49.3,-57+1.8*cos(a),-95+1.8*sin(a),.6],[49.3,-57+5.3*cos(a),-95+5.3*sin(a),.25]],.6);
    }
  }
  plate([slate,steel,edge],[[0,-19.8,-84],[-10,-36,-64],[0,-43,-54],[10,-36,-64]],[0,-33,-53]);
  sweep([edge,steel,white],[[0,-20,-83,.6],[0,-31,-54,1.11],[0,-40,-51,.37]],.6,.05);
  return new T.Mesh(g.geometry(),alloy);
}

// Six mirrored glyphs × four ammo states share one atlas. While firing
// only the tiny UV buffer changes, without painting or uploading textures.
function iceRunes(T){
  const pad=document.createElement('canvas');pad.width=512;pad.height=256;
  const ctx=pad.getContext('2d'),map=new T.CanvasTexture(pad);
  map.colorSpace=T.SRGBColorSpace;
  const sigils=[
    [[-4,-6,4,-6,-3,0,4,6,-4,6],[-1,-2,1,2]],
    [[-5,1,0,-6,5,1,0,6,-5,1],[0,-6,0,8]],
    [[-5,-4,0,0,5,-4],[0,-7,0,7],[-5,4,0,0,5,4]],
    [[-4,-6,-4,6,4,-1,-4,-6],[4,6,0,3]],
    [[-5,-4,5,4],[-5,4,5,-4],[0,-7,0,7]],
    [[4,-4,1,-6,-4,-4,-4,4,1,6,5,3,1,0,-1,1]]
  ];
  const colors=['#bdedff','#ffdc96','#ff7750','#7899a563'];
  for(let row=0;row<colors.length;row++)for(let i=0;i<sigils.length;i++){
    ctx.save();ctx.translate(i*64+32,row*64+32);ctx.scale(64/24,64/24);
    ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
    for(const stroke of sigils[i]){
      ctx.moveTo(stroke[0],stroke[1]);
      for(let k=2;k<stroke.length;k+=2)ctx.lineTo(stroke[k],stroke[k+1]);
    }
    ctx.strokeStyle=row===3?'#14203363':'#07162c';ctx.lineWidth=4.75;ctx.stroke();
    ctx.strokeStyle=colors[row];ctx.lineWidth=2.22;ctx.stroke();ctx.restore();
  }
  const g=new T.BufferGeometry(),points=[],indices=[],uv=new T.BufferAttribute(new Float32Array(12*8),2);
  for(let j=0;j<12;j++){
    const side=j%2?1:-1,i=j>>1,a=.204+i*.234,turn=-side*a*.75;
    const x=side*28.35*Math.sin(a),y=9.55-22.02*Math.cos(a),h=.235*11;
    for(let l=0;l<4;l++){
      const u=side*(l%2?h:-h),v=l<2?-h:h;
      points.push(x+u*Math.cos(turn)-v*Math.sin(turn),y-u*Math.sin(turn)-v*Math.cos(turn),0);
    }
    const k=j*4;indices.push(k,k+2,k+1,k+1,k+2,k+3);
  }
  g.setIndex(indices);g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('uv',uv);
  const pane=new T.Mesh(g,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide}));
  pane.position.set(0,-3,-84);pane.renderOrder=6;pane.material.forceSinglePass=true;
  let old=-1;
  function update(ammo,aim){
    const left=Math.ceil(Math.max(0,Math.min(ammo,1))*12);
    pane.visible=aim>.44&&left>0;
    pane.material.opacity=Math.min(1,Math.max(0,(aim-.44)*2.4));
    if(!pane.visible||left===old)return;
    old=left;
    for(let j=0;j<12;j++){
      const row=j>=left?3:left<=3?2:left<=6?1:0;
      for(let l=0;l<4;l++)uv.setXY(j*4+l,((j>>1)+(l%2?23:1)/24)/8,1-(row+(l<2?1:23)/24)/4);
    }
    uv.needsUpdate=true;
  }
  return {pane,update};
}

// The gun and the flying creature use the same skull. The bite pivots at
// the back of the lower jaw, leaving a clear bore through the parted teeth.
function iceSkull(T,small){
  const h=iceForge(T,small),jaw=iceForge(T,small);
  const {loft,plate,sweep,gem,ink,deep,slate,steel,edge,white,river,floe,core}=h;
  loft([[0,18,-165,32,18],[0,28,-152,43,29],[0,31,-133,44,30],
        [0,31,-87,37,26],[0,44,-56,47,39],[0,44,3,60,55],
        [0,31,45,53,54],[0,9,78,39,48]],[steel,slate,steel,deep,deep,slate,deep,ink]);
  loft([[0,-1,-158,27,7],[0,3,-84,31,11],[0,2,-14,41,19],[0,0,22,44,23]],[deep,ink,river,ink],12);
  // Central brow ridge and the overlapping bridge of the nose.
  for(let i=0;i<4;i++){
    const z=-141+i*38,y=[58,55,68,88][i],w=i<2?21:31;
    plate([deep,edge,steel],[[0,y-8,z-26],[-w,y-14,z],[-w*.55,y+6,z+24],[0,y+14,z+37],[w*.55,y+6,z+24],[w,y-14,z]],[0,y+12,z-3]);
    sweep([river,core,floe],[[0,y+5,z-16,1],[0,y+12,z-3,2],[0,y+14,z+25,.3]],1,.55);
  }
  for(const s of [-1,1]){
    const p=(x,y,z)=>[s*x,y,z],mirror=arr=>arr.map(([x,y,z,d])=>[s*x,y,z,d]);
    const curl=(color,nodes,k=0,f=1,d=3)=>sweep(color,mirror(nodes),f,k,d,10);
    const scale=(colors,border,peak,k=0)=>plate(colors,mirror(border),p(...peak),k);
    // Flared nostril and black lip with a polished, articulated edge.
    gem(ink,p(35,38,-150),[9,8,14]);
    curl([edge,white,steel],[[25,38,-164,1],[34,44,-154,4],[43,47,-138,6],[44,35,-121,1]]);
    curl(core,[[36,36,-161,.3],[42,38,-151,2.1],[43,40,-142,.3]],.82);
    curl([deep,slate,deep],[[28,7,-169,4],[41,8,-141,8],[35,16,-98,7],[46,20,-47,15],[53,22,6,11]]);
    curl([white,steel,edge],[[32,7,-167,.8],[43,6,-138,2.6],[38,12,-96,3],[53,13,-41,.45]]);
    // Deep eye cavity, icy iris, slit pupil and projecting orbital ridge.
    scale([deep,ink,ink],[[33,35,-99],[46,67,-56],[45,81,9],[60,55,27],[56,29,-23]],[58,53,-36]);
    scale([river,core,white],[[48,43,-80],[58,52,-51],[65,68,-1],[62,46,-25],[55,41,-51]],[65,52,-39],1.35);
    gem(core,p(61,53,-40),[6,8,10],.92);
    gem(ink,p(67,53,-40),[1.5,8,1.65]);
    gem(white,p(68,56,-44),[.9,2,2],2);
    curl([slate,edge,steel,deep,floe],[[36,49,-93,2],[51,57,-63,8],[60,72,-25,12],[67,83,13,13],[83,93,62,.18]],0,.74);
    curl([river,floe,white],[[42,46,-81,1],[65,61,-31,2.6],[76,81,22,.32]],.73);
    curl([deep,steel,edge],[[42,31,-87,2],[57,34,-44,6],[65,41,-8,7],[85,59,43,.25]]);
    for(let i=0;i<3;i++){
      const z=-28+i*21,y=21-i*14;
      scale([deep,steel,slate],[[48,y,z-19],[60,y+21,z+8],[94-i*6,y+31-i*11,z+97],[66,y-5,z+57],[51,y-16,z+20]],[76,y+9,z+33]);
      curl([river,floe,white],[[50,y+3,z-15,1],[72,y+3,z+27,2.8],[89-i*6,y+24-i*11,z+83,.3]],.63);
    }
    // A pair of antlers with an inset groove and an offshoot.
    curl([deep,slate,steel,edge,slate],[[31,77,-5,19],[49,103,24,17],[69,126,64,12],[77,126,100,7],[83,149,147,.13]],0,.9,5);
    curl([river,core,white],[[42,85,-8,1],[64,103,21,4],[79,118,61,3.4],[84,126,105,1.4],[83,147,142,.1]],.89);
    curl([deep,edge,white],[[64,113,48,10],[82,135,59,7],[94,168,71,.13]]);
    curl([deep,steel,edge],[[46,53,18,16],[71,57,64,14],[95,46,96,8],[102,65,136,.1]]);
    // Fangs have a forward hook. The two canine pairs are longer.
    for(let i=0;i<8;i++){
      const z=-146+i*14,y=i<3?6:11,r=i===1?7:i===5?5.6:4.1,l=i===1?39:i===5?29:17,x=i<3?35:34+i*.87;
      curl([edge,white,floe],[[x,y+3,z,r],[x+2,y-l*.53,z-1,r*.64],[x+1,y-l,z+4,.1]],.14,1,2);
    }
    jaw.sweep([deep,steel,edge],mirror([[44,-10,11,14],[47,-28,-26,9],[36,-29,-96,6],[32,-26,-149,3]]),1,.05);
    jaw.sweep([river,core,floe],mirror([[48,-11,8,1],[48,-28,-35,3],[41,-34,-88,2],[33,-31,-149,.1]]),1,.88);
    for(let i=0;i<7;i++){
      const z=-139+15*i;
      jaw.sweep([edge,white],mirror([[28,-29,z,3.9],[30,-15,z-2,2],[29,i===0?-3:-9,z-5,.1]]),1,.1,1,6);
    }
    jaw.sweep([deep,steel,floe],mirror([[23,-42,-98,9],[34,-57,-77,6],[39,-77,-37,.2]]));
    jaw.plate([ink,slate,steel],mirror([[45,-7,16],[49,-22,-38],[34,-43,-76],[58,-40,-21],[78,-43,37]]),p(59,-31,-8));
  }
  jaw.loft([[0,-34,-157,26,8],[0,-36,-126,35,13],[0,-36,-77,36,14],[0,-34,-24,38,18],[0,-15,18,45,24]],[steel,slate,deep,slate,ink],14);
  jaw.loft([[0,-23,-153,16,2],[0,-24,-100,29,4],[0,-17,-36,33,6],[0,-5,9,36,9]],[river,floe,core,river],10,.81);
  return [h.geometry(),jaw.geometry()];
}

;
// M14 / 冰霜巨龙. Faceted scales overlap a dark frame. The jaw, breath,
// magazine and chamber light can move without scaling the receiver.
function createFrostDragon({T,mobile,batch,box,add,link,tube,ball,texture}) {
  const root=new T.Group(),mag=new T.Group(),crown=new T.Group();
  const {sin,cos,PI:pi}=Math;
  root.name='M14 · 冰霜巨龙';root.add(crown);

  const ink=0x112037,deep=0x173a5c,sea=0x20729e,slate=0x516b93,steel=0x91bcdd,
    aqua=0x44dcfb,mint=0x76f8ff,ice=0x99dfff,snow=0xeafaff,pearl=0xd7e8f8;
  const prism=new T.MeshPhongMaterial({vertexColors:true,specular:0xa4f1ff,shininess:55,side:T.DoubleSide});
  // Light moves through the actual scales. Derive it in the existing
  // material pass so the receiver still occludes the far side of the gun.
  const iceState={value:new T.Vector3(0,0,0)};
  prism.onBeforeCompile=shader=>{
    shader.uniforms.iceState=iceState;
    shader.vertexShader='varying float icePath;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      icePath=position.z+position.y*.21+abs(position.x)*.28;
    `);
    shader.fragmentShader='uniform vec3 iceState;varying float icePath;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float breathGlow=.5+.5*cos(icePath*.019+iceState.x);
      float frostWave=max(0.,1.-abs(icePath-iceState.y)*.009);
      float emission=(.028+.108*iceState.z)*breathGlow*breathGlow+.52*frostWave*frostWave;
      outgoingLight+=vec3(.09,.89,1.3)*emission;
      #include <opaque_fragment>
    `);
  };
  const lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  // A single nonindexed fan for each fold gives coloured faces distinct
  // normals. The ridges remain visible even when the texture size is low.
  function fan(centre,border,palette){
    const count=border.length;
    for(let k=0;k<count;k++){
      const g=new T.BufferGeometry();
      const p=[...border[k],...border[(k+1)%count],...centre];
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();
      add(g,palette[k%palette.length],0,0,0);
    }
  }
  function scale(s,r,y,z,w,h,light){
    const points=[[-.56,-.26],[-.40,.21],[.08,.52],[.73,.31],[.25,-.28],[-.09,-.49]];
    const spine=[s*(r+w*.23),y+.07*h,z+w*.05];
    const palette=light?[sea,steel,snow,ice,sea,deep]:[deep,sea,ice,sea,slate,deep];
    const shell=points.map(([q,v])=>[s*(r+2+v*2),y+v*h,z+q*w]);
    fan(spine,shell,palette);
    if(light||!mobile)link(light?snow:aqua,spine,shell[3],1.12,.35,5);
  }
  // The crown of the muzzle is hinged. It folds into the fore-end as
  // the stock rises so the tips never cross the player's point of aim.
  const alloy=iceAlloy(T),[bones,mandible]=iceSkull(T,mobile);
  const skull=new T.Mesh(bones,alloy),jaw=new T.Mesh(mandible,alloy);
  const mask=iceDiopter(T,mobile,alloy),runes=iceRunes(T);
  root.add(skull,mask,runes.pane);skull.add(jaw);
  const dot=texture(c=>{
    const g=c.createRadialGradient(128,128,0,128,128,128);
    [[0,'#faffff'],[.092,'#d3ffff'],[.133,'#31ffff'],[.17,'#31faff'],
      [.205,'#056680ef'],[.235,'#052644dc'],[.275,'#00eaff83'],[.55,'#0cecff29'],[1,'#14caff00']].forEach(l=>g.addColorStop(...l));
    c.fillStyle=g;c.fillRect(0,0,256,256);
  });
  const fins=[];
  for(const s of [-1,1]){
    const g=iceForge(T,mobile);
    const p=(x,y,z)=>[s*x,y,z],ridge=(pal,pts,lit=0,aspect=1)=>g.sweep(pal,pts.map(([x,y,z,r])=>[x*s,y,z,r]),aspect,lit,3,9);
    // The spar arches from the stock up past the cheek rest. Flexible
    // translucent ridges follow the leading edge of each folded wing.
    ridge([deep,sea,steel,ice],[[0,0,0,11],[9,26,10,10],[23,44,27,8],[34,42,59,6],[49,27,128,.3]]);
    ridge([deep,steel,pearl],[[16,37,18,8],[22,56,16,4],[20,66,12,.1]]);
    ridge([aqua,mint,snow],[[9,20,21,1.3],[22,42,28,3.2],[31,44,53,2.4],[45,31,110,.5]],1.1);
    for(let i=0;i<4;i++){
      const y=31-i*10,z=121-i*7;
      g.plate([deep,sea,steel],[p(6,y-5,-3),p(21,y+13,25),p(54,y+8,z),p(34,y-6,z-27),p(40,y-15,z-31),p(15,y-16,26)],p(31,y+1,48));
      ridge([deep,steel,ice],[[2,y+6,-1,4.4],[24,y+10,36,4],[41,y+4,z-25,2.3],[54,y+8,z,.1]]);
      ridge([sea,aqua,ice],[[9,y+1,1,1.1],[35,y+5,z-48,1.26],[51,y+7,z-5,.14]],.64);
    }
    const fin=new T.Mesh(g.geometry(),alloy);fin.position.set(s*33,-113,14);root.add(fin);fins.push(fin);
  }
  // Raised vertebrae and two rows of individually bevelled scales.
  const armor=iceForge(T,mobile),{river,edge,floe}=armor;
  for(const s of [-1,1]){
    const side=(x,y,z)=>[x*s,y,z];
    for(let i=0;i<17;i++){
      const j=i%2,z=-381+i*23,y=-122-j*29,w=39;
      armor.plate([ink,j?slate:steel,j?deep:slate],
        [[-24,0],[-16,14],[2,17],[40,0],[4,-15],[-15,-14]].map(([a,b])=>side(w,y+b,z+a)),side(w+15,y+4,z+5));
      armor.sweep([river,aqua,ice],[[s*(w+3),y-10,z-13,1.5],[s*(w+13),y+1,z+5,.96],[s*(w+1),y,z+38,.28]],1,.71,2,6);
    }
    for(let j=0;j<7;j++){
      const z=-392+j*36;
      armor.plate([deep,steel,slate],[side(0,-85,z-25),side(34,-103,z-19),side(38,-105,z+23),side(6,-78,z+30)],side(18,-79,z));
      armor.sweep([ice,edge,sea],[[s*31,-97,z-9,3.7],[s*22,-80,z+8,3.9],[0,-74,z+26,.4]],.78,.23,2,7);
    }
  }
  // Raised cheek rest and a pair of curved spars continue beneath the
  // lower jaw. Their position is fixed to the weapon, even in inspection.
  armor.loft([[0,-94,-135,32,14],[0,-84,-114,37,24],[0,-100,-63,33,21],
    [0,-103,-23,30,18],[0,-102,28,28,11],[0,-108,98,32,19],
    [0,-99,158,40,32],[0,-108,218,36,18],[0,-134,326,29,16]],
    [deep,slate,deep,sea,slate,deep,slate,deep,ink]);
  for(const s of [-1,1]){
    const side=(x,y,z)=>[x*s,y,z];
    const vein=(c,points,l=0,r=1)=>armor.sweep(c,points.map(([x,y,z,w])=>[s*x,y,z,w]),r,l,3,9);
    vein([deep,slate,sea,steel],[[16,-95,-79,10],[21,-91,-48,10],[25,-92,-4,6],[26,-95,49,4]]);
    vein([sea,floe,mint],[[11,-86,-74,1.1],[13,-81,-51,1.7],[16,-84,-31,2],[18,-91,-1,.7]],.8);
    vein([ink,steel,deep,edge,slate],[[23,-91,-52,8],[43,-85,-38,11],[53,-69,-25,9],[58,-60,-17,5],[59,-51,-24,.19]]);
    vein([river,aqua,snow],[[36,-74,-29,1.5],[47,-67,-18,3.4],[54,-59,-13,1.8],[58,-55,-20,.1]],.76);
    vein([steel,deep,steel],[[37,-89,-38,6],[56,-76,-19,6],[79,-66,-5,.2]]);
    vein([ink,steel,deep],[[25,-101,88,16],[36,-78,112,16],[41,-64,135,9],[47,-35,117,.1]]);
    vein([sea,aqua,mint],[[22,-88,87,1],[28,-69,113,2.7],[35,-61,132,1.6],[43,-43,125,.1]],1.1);
    for(let j=0;j<7;j++){
      const z=96+28*j,y=-86+18*Math.sin(.78*j)-j*3;
      const wrap=[[1,y+10,z-12],[29,y+3,z-6],[42,y-17,z-30],[49,y-36,z+5],[31,y-23,z+20],[2,y+4,z+27]];
      armor.plate([ink,slate,j%2?steel:deep],wrap.map(v=>side(...v)),side(19,y+8,z+8));
      vein([deep,ice,slate],[[2,y+5,z+24,1],[22,y+1,z+15,1.6],[41,y-23,z+10,.9]],.29);
    }
    for(let j=0;j<5;j++){
      const z=115+j*32;
      vein([ink,slate,edge],[[32,-119,z,3],[42,-129,z+14,3.5],[43,-159,z+26,1.5]]);
    }
    for(let j=0;j<6;j++){
      const z=-60+j*21,y=-83-j*2;
      armor.plate([deep,ice,slate],[[0,y,z-18],[13,y-3,z-6],[19,y-13,z+9],[0,y-4,z+18]].map(p=>side(...p)),side(5,y+5,z+2));
    }
  }
  for(let i=0;i<5;i++){
    const z=98+i*28,y=-71+18*sin(.78*i)-i*3;
    armor.sweep([deep,slate,edge],[[0,y-3,z,9.5],[0,y+7,z+5,7],[0,y+15-i,z+20,.13]],1,.04,3,7);
  }
  armor.plate([ink,steel,edge],[[0,-80,-65],[-7,-85,-42],[0,-81,-18],[7,-85,-42]],[0,-71,-44]);
  root.add(new T.Mesh(armor.geometry(),alloy));
  batch(root,()=>{
    tube(ink,0,-149,-493,16,308,0,16);
    for(const [z,r,d,c] of [[-634,17,14,deep],[-620,19,4,ice],[-607,18,6,slate]])tube(c,0,-149,z,r,d,0,12);
    box(ink,0,-147,-139,75,77,557,10);
    box(deep,0,-155,-72,68,69,536,9);
    box(steel,0,-183,-186,68,7,471,2);
    box(ink,0,-119,-148,54,28,484,7);
    box(sea,0,-104,-149,32,19,467,4);
    for(let i=0;i<26;i++)box(i%4===2?ice:slate,0,-99,-374+i*16,39,10,6,1,.20);
    box(deep,0,-147,234,65,73,302,13,.12);
    box(steel,0,-111,233,53,13,213,5,.15);
    box(ink,0,-169,354,77,94,72,10,.18);
    box(deep,0,-228,116,50,132,68,10,-.30);
    box(ink,0,-214,45,21,9,121,3);
    for(let i=0;i<5;i++)box(steel,0,-222-12*i,109+i*4,52,4,32,1.3,-.30);
    box(sea,0,-197,1,16,44,14,4);
    link(steel,[0,-181,43],[0,-202,34],6,4);
    for(const s of [-1,1]){
      box(ink,s*40,-161,-237,8,28,295,4);
      box(aqua,s*40,-121,-212,3,9,363,1);
      box(slate,s*34,-106,186,13,17,194,4,.15);
      for(let i=0;i<7;i++)box(steel,s*37,-165,88+26*i,8,24,9,2,.67);
      for(const z of [-355,-170,114])tube(ice,s*39,-179,z,6,5,1,6);
      // A short arm physically ties each swept wing to the action.
      tube(deep,s*39,-129,26,27,12,1,16);
      tube(steel,s*44,-129,26,22,9,1,16);
      tube(ink,s*49,-129,26,17,5,1,12);
      tube(aqua,s*52,-129,26,9,4,1,8);
    }
  });
  batch(mag,()=>{
    box(deep,0,-170,-65,52,126,89,7,.09);
    box(steel,0,-230,-71,59,23,96,5,.09);
    box(ice,0,-216,-70,54,6,91,2,.09);
    for(let s of [-1,1])for(let j=0;j<3;j++)scale(s,24,-149-j*23,-59-j*3,58,34,j!==1);
  },prism);
  batch(crown,()=>{
    for(let s of [-1,1]){
      link(aqua,[s*30,-179,-381],[s*30,-179,-106],1.45);
      for(let j=0;j<3;j++)link(mint,[s*(23+6*j),-82,-467+9*j],[s*(30+6*j),-80,-440+12*j],1.5,.8);
      link(mint,[s*41,-147,-141],[s*44,-127,-108],1.5,.55);
    }
    for(const s of [-1,1]){
      for(let j=0;j<6;j++){
        const a=j*pi/3,point=(d,f=0)=>[s*54.7,-129+d*cos(a)+f*sin(a),26+d*sin(a)-f*cos(a)];
        link(ice,point(2),point(15),.89,.52,5);
        for(const k of [-1,1])link(mint,point(7),point(11,4*k),.7,.39,5);
      }
    }
    tube(mint,0,-149,-642,12,3,0,12);
  },lit);
  const glow=texture(c=>{
    const g=c.createRadialGradient(128,128,1,128,128,124);
    [[0,'#edffff'],[.12,'#81ffffe5'],[.4,'#1aeaff75'],[1,'#14cfff00']].forEach(v=>g.addColorStop(...v));
    c.fillStyle=g;c.fillRect(0,0,256,256);
  });
  const lights=[];
  function halo(x,y,z,w){
    const a=new T.Sprite(new T.SpriteMaterial({map:glow,depthWrite:false,blending:T.AdditiveBlending}));
    a.position.set(x,y,z);a.renderOrder=3;root.add(a);lights.push([a,w]);
  }
  halo(0,-65,171,36);halo(0,-51,-34,14);
  for(const s of [-1,1]){halo(s*65,-97,-521,70);halo(s*39,-150,-567,95)}
  for(const s of [-1,1])halo(s*23,-42,-52,19);
  // A small, view-facing plume anchored to the mouth. The wisps drift
  // towards its tip and disperse; at full ADS they disappear completely.
  const vapor=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    uniforms:{time:{value:0},strength:{value:0}},
    vertexShader:`varying vec2 p;
      void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
      uniform float time,strength;
      float mist(vec2 q){
        vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
        vec4 hash=fract(sin(dot(i,vec2(127.1,311.7))+vec4(0.,127.1,311.7,438.8))*5437.1159);
        return mix(mix(hash.x,hash.y,f.x),mix(hash.z,hash.w,f.x),f.y);
      }
      void main(){
        float x=p.x,y=2.*p.y-1.;
        vec2 a=vec2(x*4.-time*3.4,y*2.3);
        float n=.55*mist(a)+.28*mist(a*2.23-time*.47)+.17*mist(a*4.71+time*.22);
        float w=abs(y+.1*sin(x*8.-time*2.)-.21*x*x+(.44-n)*x*.83);
        float roll=exp(-w*w/(.026+.21*x))*smoothstep(.015,.23,x)*(1.-smoothstep(.4,1.,x));
        vec3 hue=mix(vec3(.02,.27,.56),vec3(.58,1.,1.),n);
        gl_FragColor=vec4(hue*roll*(.29+1.24*n),strength);
      }`
  });
  vapor.forceSinglePass=true;
  const cloud=new T.Mesh(new T.PlaneGeometry(1,1).translate(.5,0,0),vapor);
  cloud.position.set(0,-149,-591);cloud.rotation.y=pi/2;cloud.renderOrder=4;
  root.add(cloud);
  // Local frost on the breath. Geometry is reused, and the cloud is
  // suppressed as the player shoulders the rifle.
  const size=mobile?20:35,positions=new T.BufferAttribute(new Float32Array(3*size),3);
  const geom=new T.BufferGeometry();geom.setAttribute('position',positions);
  const motes=new T.Points(geom,new T.PointsMaterial({size:3.8,color:0x94fcff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  root.add(motes);motes.frustumCulled=false;
  function animate(t,tick,inspect,ads,ammo=1){
    const fire=Math.exp(-tick*11),show=sin(pi*inspect)**4,breath=.5+.5*sin(t*3.2+.3);
    iceState.value.set((t*5.3)%(pi*2),296-5600*Math.min(tick,.21),show);
    const fold=Math.min(1,ads*1.65),awaken=sin(pi*inspect)**2;
    skull.position.set(0,-148-64*fold,-482);
    skull.rotation.set(.18*fold-.11*show,.14*show,.035*show);
    jaw.rotation.x=-.015-.04*breath-.25*show-.178*fire;
    alloy.uniforms.wave.value.set(t*3.9,285-5280*Math.min(tick,.23),show+.8*fire,1);
    for(let i=0;i<2;i++){
      const s=i?1:-1;
      fins[i].rotation.z=-s*(.05+.06*breath+.15*fire+.62*awaken);
      fins[i].rotation.y=s*(.08+.14*fire+.54*awaken);
    }
    runes.update(ammo,ads);
    mask.rotation.x=-.022*fire;
    const power=.61+.22*breath+.65*fire+.2*show;
    lit.color.setRGB(.72*power,power,power);
    for(let i=0;i<lights.length;i++){
      const [h,w]=lights[i],k=(i<2?.42:.56)*power;
      h.scale.set(w*(1+fire*.19),w*(i===2||i===4?.66:1),1);
      h.material.opacity=i===1?Math.min(.93,k+fire*.45):k*(1-.7*ads);
    }
    cloud.visible=ads<.6&&(inspect>.025||fire>.23);
    if(cloud.visible){
      const puff=Math.min(1,show*1.59);
      vapor.uniforms.time.value=t;
      vapor.uniforms.strength.value=(1-ads)*(.88*puff+.61*fire);
      cloud.scale.set(153+puff*106+fire*64,65+80*puff,1);
    }
    for(let i=2;i<6;i++)lights[i][0].position.y=(i%2?-150:-97)-64*fold;
    motes.visible=ads<.65;
    if(!motes.visible)return;
    motes.material.opacity=(1-ads)*(.45+.46*fire+.35*show);
    for(let i=0;i<size;i++){
      const n=(t*1.28+i*.382)%1;
      positions.setXYZ(i,(i%2?1:-1)*(27+15*sin(i*7.293)+n*39),-156+12*sin(i*9+n*2.4)+29*n*n,-606-n*(118+98*show));
    }
    positions.needsUpdate=true;
  }
  return {root,mag,animate,dot};
}

;
// A short, world-space flight. Geometry is shared by all simultaneous
// kills. Only the per-shot transforms, uniforms and captured rig differ.
function makeIceFlight(T,mobile){
  const {PI:pi,sin,cos}=Math,clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>(x=clamp(x),x*x*(3-2*x));
  const [skull,jaw]=iceSkull(T,true),V=T.Vector3;
  const spine=iceForge(T,true);
  const {ink,slate,deep,river,steel,edge,core,white,floe}=spine;
  // Raised neck, deep breast, narrow waist and a long counterbalancing tail.
  spine.loft([[0,61,-206,56,63],[0,76,-168,64,61],[0,77,-128,53,58],
    [0,39,-74,62,75],[0,3,0,95,94],[0,-5,78,101,99],[0,-13,161,78,84],
    [0,-16,238,65,70],[0,-19,309,79,80],[0,-11,367,66,73],
    [0,12,462,44,47],[0,12,550,36,38],[0,-12,660,31,32],
    [0,-70,755,23,25],[0,-88,829,19,21],[0,-67,936,9,13],[0,-40,1006,2,2]],
    [deep,steel,deep,river,slate,deep,slate,river,deep],16);
  for(const side of [-1,1]){
    const S=(x,y,z)=>[x*side,y,z];
    const spar=(color,path,em=0)=>spine.sweep(color,path.map(([x,y,z,r])=>[x*side,y,z,r]),.98,em,2,7);
    spar([core,river,core,floe],[[51,66,-166,6],[60,53,-86,6],[79,26,-21,9],[94,-22,79,9],[67,-47,190,6],[73,-24,283,6],[57,-26,379,6],[44,0,459,5],[21,2,628,3]],.89);
    for(let i=0;i<8;i++){
      const z=-32+i*52,w=83-21*sin((i-2)*.75);
      spine.plate([deep,edge,slate],[S(9,67,z-10),S(w*.65,61,z-14),S(w,23,z+5),S(w,-7,z+69),S(w*.55,58,z+37)],S(w*.63,71,z+22));
    }
    // Rear legs are pulled up in flight. The front claws reach forward.
    spar([deep,slate,steel,deep],[[46,12,7,46],[97,-34,-6,38],[131,-67,57,26],[114,-127,-11,18],[98,-147,-71,17]]);
    spar([deep,slate,deep,steel],[[35,-14,279,52],[84,-53,270,46],[119,-80,217,34],[113,-124,316,19],[91,-144,358,12]]);
    for(let j=-1;j<=1;j++){
      spar([steel,white,core],[[98,-147,-71+j*9,9],[91+j*15,-158,-96,7],[82+j*21,-187,-116,.5]],.3);
      spar([steel,white],[[90,-143,350,9],[86+j*13,-155,374,7],[83+j*17,-160,424,.3]]);
    }
    for(let i=0;i<3;i++)spar([slate,edge,floe],[[48,87-i*23,-130,13],[66,113-i*22,-93,9],[73,128-i*14,-46,1]],.3);
    // The tail terminates in a forked ice blade.
    spine.plate([river,core,edge],[S(0,-55,916),S(16,-77,893),S(44,-77,952),S(51,-45,1033),S(3,-47,991)],S(24,-49,964),.52);
  }
  for(const [z,y,h] of [[-149,103,88],[-105,94,78],[-62,62,85],[3,66,96],[64,78,91],[126,61,83],[203,38,74],[266,32,66],[333,42,59],[410,39,51],[492,34,44],[578,24,37],[650,4,32],[730,-39,22],[805,-74,25]]){
    spine.sweep([deep,floe,white],[[0,y,z,19],[0,y+h*.59,z+14,13],[0,y+h,z+50,.32]],1.24,.21,2,7);
  }
  // One joint at each shoulder. The wrist, fingers and web are one draw.
  const wing=iceForge(T,!!mobile);
  const fingers=[[641,197,1],[670,119,227],[601,65,409],[429,12,506],[241,-29,461],[43,-22,312]];
  const palm=[301,240,-64];
  const strut=(color,path,k=0,w=1)=>wing.sweep(color,path,w,k,3,8);
  for(let i=0;i<fingers.length-1;i++){
    const a=fingers[i],b=fingers[i+1],x=(a[0]+b[0])/2-51,y=(a[1]+b[1])/2+16,z=(a[2]+b[2])/2-56;
    const low=i===4?[0,5,55]:[116,91,92];
    const peak=[(palm[0]+x)*.5,(palm[1]+y)*.5+56,(palm[2]+z)*.5];
    wing.plate([0x10335a,0x488fc1,0x184690],[palm,a,[x,y,z],b,low],peak,.09);
    strut([river,core,white],[[...a,2.6],[x,y,z,3.3],[...b,.2]],.8);
    // Fine branching ribs within each sail.
    for(let j=0;j<(mobile?1:2);j++){
      const t=j?.34:.65;
      strut([river,core],[[...peak,3],[x+(a[0]-x)*t,y+(a[1]-y)*t,z+(a[2]-z)*t,.3]],.8);
    }
  }
  wing.plate([deep,slate,river],[[5,7,18],[113,132,24],palm,[279,78,233],[29,0,322]],[133,117,111],.38);
  strut([deep,slate,edge,slate,floe],[[0,0,0,45],[157,107,57,38],[...palm,29],[489,243,-45,18],[...fingers[0],.34]],.08);
  strut([deep,floe,white],[[281,236,-60,24],[325,289,-102,16],[351,304,-150,.36]],.26);
  strut([river,core,white],[[4,28,-10,8],[152,132,40,9],[301,258,-75,5],[487,252,-52,3],[...fingers[0],.28]],1.06);
  for(let i=1;i<fingers.length;i++){
    const tip=fingers[i],x=tip[0]*.54+palm[0]*.46;
    strut([deep,steel,edge],[[...palm,16],[x,tip[1]*.49+137,tip[2]*.44-35,9],[...tip,.14]],.24);
  }
  const torso=spine.geometry(),sail=wing.geometry();
  // Capture the target's actual joint transforms. A frozen image has no
  // hitboxes, collision, weapon logic or references to a moving skeleton.
  const frozenVertex=`attribute vec4 skinIndex;
    uniform mat4 pose[16];
    varying vec3 pointOnBody,shade,normalView;
    void main(){
      mat4 bone=pose[int(skinIndex.x+.5)];
      vec4 p=bone*vec4(position,1.);
      pointOnBody=p.xyz;shade=color;
      normalView=normalize(normalMatrix*mat3(bone)*normal);
      gl_Position=projectionMatrix*modelViewMatrix*p;
    }`;
  const frozenFragment=`varying vec3 pointOnBody,shade,normalView;
    uniform float age,center,visibility;
    void main(){
      vec3 p=pointOnBody,n=normalize(normalView);
      float ridged=sin(34.*p.x-14.*p.y)*cos(29.*p.z+15.*p.x+11.*p.y);
      float reach=length(vec3(p.x,(p.y-center)*.9,p.z))+.055*ridged;
      float wave=(age-.425)*4.69-reach;
      float rim=1.-abs(n.z);
      float freeze=smoothstep(-.13,.11,wave);
      float lamp=.58+.59*max(0.,dot(n,normalize(vec3(-.52,.62,.58))));
      vec3 c=mix(shade,vec3(.32,.73,1.)*dot(shade,vec3(.48,.40,.12)),.76)*lamp;
      c=mix(c*.45+vec3(.035,.07,.115),vec3(.04,.46,.76)*(.62+.52*n.y)
          +vec3(.32,.51,.56)*rim*rim+vec3(.06,.17,.22)*sin(p.y*5.5+ridged)+.53*c,freeze);
      float fissure=abs(sin(p.y*15.+sin(12.*p.x)+2.*cos(p.z*13.))*.6+.51*sin(19.*p.x-17.*p.z+7.*p.y));
      float crack=(1.-smoothstep(0.,.09,fissure))*smoothstep(.76,1.,age);
      c+=vec3(.4,.92,1.)*(exp(-abs(wave)*7.)+.76*crack+.16*smoothstep(.94,1.,age));
      // Cold blue edge from frame one marks the pose as eliminated.
      c+=vec3(.05,.48,.94)*rim*.46;
      gl_FragColor=vec4(c,visibility);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  // A transparent faceted shell encases the captured body; a moving
  // frost line seals upward and the fractures light just before release.
  const block=iceForge(T,false);
  block.loft([[0,.012,0,.35,.33],[-.04,.27,.01,.51,.44],[.025,1.21,.01,.60,.48],
    [-.025,1.70,-.02,.52,.42],[.012,1.94,-.04,.29,.32],[.093,2.095,-.11,.053,.05]],[floe],9);
  const shellGeometry=block.geometry();
  const blockVertex=`varying vec3 vPos,vView;
    void main(){
      vPos=position;vec4 q=modelViewMatrix*vec4(position,1.);
      vView=-q.xyz;gl_Position=projectionMatrix*q;
    }`;
  const blockFragment=`uniform float age,visibility;varying vec3 vPos,vView;
    void main(){
      vec3 p=vPos;
      float f=2.45*smoothstep(.47,.854,age)-p.y+.12*sin(p.z*13.+p.x*11.);
      if(f<0.)discard;
      vec3 n=normalize(cross(dFdx(vView),dFdy(vView)));
      float rim=pow(1.-abs(dot(n,normalize(vView))),2.);
      float face=abs(dot(n,vec3(-.56,.74,.38)));
      float flash=smoothstep(.91,1.03,age);
      float crack=abs(sin(8.*p.x+4.*p.z-7.*p.y+.36*sin(21.*p.y))+
        sin(p.x*8.+p.y*12.-4.*p.z+.4*sin(p.x*38.))*.58);
      float lines=(1.-smoothstep(.018,.084,crack))*smoothstep(.69,.98,age);
      float frost=exp(-10.*abs(f))+.42*rim+.38*flash;
      vec3 c=vec3(.05,.49,.83)+vec3(.64,.48,.28)*(face*face+.72*frost+lines);
      gl_FragColor=vec4(c,visibility*clamp(.13+.18*face+rim*.6+frost+.50*lines,0.,1.));
    }`;
  const placeholder=new T.BoxGeometry(.34,1.61,.33).translate(0,.84,0);
  placeholder.setAttribute('skinIndex',new T.Float32BufferAttribute(new Float32Array(placeholder.attributes.position.count*4),4));
  placeholder.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(placeholder.attributes.position.count*3).fill(.42),3));
  const inv=new T.Matrix4(),aim=new V(),mouth=new V(),target=new V(),tmp=new V();
  const beamShape=new T.PlaneGeometry(1,1).translate(0,.5,0);
  const beamVertex=`varying vec2 v;
    void main(){
      v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`;
  const beamFragment=`varying vec2 v;uniform float age,strength;
    void main(){
      float t=age*26.,y=v.y;
      float d=(v.x-.5)*2.;
      float r=.05+.68*pow(y,1.3);
      float q=sin(19.*y-t+sin(32.*y+t*1.7)*.25)+sin(25.*y-t*.61);
      float x=abs(d+.046*q*y)/(r+.03);
      float f=.4+.34*cos(x*16.+7.*q-t*1.6)+.28*cos(8.*q+t);
      float vapor=exp(-x*x*1.63)*(.74+.46*f);
      float streak=exp(-24.*abs(x-.58-.2*q));
      float jet=exp(-x*x*29.)+.42*streak;
      vec3 color=vec3(.08,.64,1.)*vapor+vec3(.55,.93,1.)*jet;
      gl_FragColor=vec4(color,strength*(1.-smoothstep(.74,1.,y))*smoothstep(0.,.06,y));
    }`;
  // A short forked wake links the gun, the flying body and the cone of
  // breath. Re-evaluate the arc at earlier times; fast camera turns never
  // detach the wake and low FPS cannot leave gaps between frames.
  const pathSteps=mobile?17:25,strip=[],uvs=[];
  for(let j=0;j<3;j++)for(let i=0;i<=pathSteps;i++){
    const v=uvs.length/2;
    uvs.push(-1,i/pathSteps,1,i/pathSteps);
    if(i<pathSteps)strip.push(v,v+1,v+2,v+1,v+3,v+2);
  }
  const wakeVS=`attribute float shine;varying vec2 st;varying float intensity;
    void main(){ st=uv;intensity=shine;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
  const wakeFS=`varying vec2 st;varying float intensity;
    void main(){
      float d=abs(st.x);
      float core=exp(-d*d*93.);
      gl_FragColor=vec4(vec3(.014,.47,.86)+vec3(.67,.49,.24)*core,
          intensity*(exp(-d*d*4.)*.63+core*.46)*(1.-smoothstep(.77,1.,st.y)));
    }`;
  function addWake(group){
    const geometry=new T.BufferGeometry();
    const positions=new T.BufferAttribute(new Float32Array(uvs.length*1.5),3).setUsage(T.DynamicDrawUsage);
    const shine=new T.BufferAttribute(new Float32Array(uvs.length/2),1).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('position',positions);
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    geometry.setAttribute('shine',shine);geometry.setIndex(strip);
    const mat=new T.ShaderMaterial({vertexShader:wakeVS,fragmentShader:wakeFS,
      transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false});
    mat.forceSinglePass=true;
    const wake=new T.Mesh(geometry,mat);wake.renderOrder=5;wake.frustumCulled=false;group.add(wake);
    return wake;
  }
  function path(f,t,k,out){
    const base=f.height*1.06,a=clamp(t/.5),q=ease(a),d=f.reach;
    const launch=Math.min(d*.44,1.08),from=d-launch;
    const origin=base+(f.eye-base)*(from/d)-.155;
    const bank=sin(pi*a)*ease(t/.25),leave=ease((t-.74)/.54);
    out.x=.126*(1-q)+(-1.52*q-.59*bank+3.18*leave)*k;
    out.y=origin*(1-q)+base*q+k*(.94*q+.48*bank+.077*sin(t*16)*q-.17*ease((t-.26)/.2)+.2*leave+1.26*leave*leave);
    out.z=from*(1-q)+.49*k*q-k*leave*2.65;
    return out;
  }
  const thread=new V();
  function animateWake(f,t,k,near){
    const wake=f.wake,attrs=wake.geometry.attributes;
    const spray=t>.425,force=spray?f.uniforms.strength.value:near*ease(t/.08)*(1-ease((t-.32)/.105));
    wake.visible=force>.005;
    if(!wake.visible)return;
    let slot=0;
    for(let j=0;j<3;j++)for(let i=0;i<=pathSteps;i++){
      const u=i/pathSteps;
      const phase=j*2.094+u*(spray?10:6.8)-t*(spray?29:14);
      let r,w,o;
      if(spray){
        thread.lerpVectors(mouth,target,u);
        r=.018+(.21*k+.052)*u*u;
        w=.018+.031*u;o=force*(.69+.31*cos(phase*2));
      }else{
        const time=t-.206*u;
        path(f,Math.max(0,time),k,thread);
        r=(.02+.112*k*ease(time/.31))*(1-u*.77);
        w=(.045+.079*k*u)*(1-.61*u);o=force*ease(time/.042)*(.68-.37*u);
      }
      const x=thread.x+r*cos(phase),y=thread.y+r*sin(phase),z=thread.z+r*.43*cos(phase);
      const a=spray?2.34:j*1.37+u*1.34;
      const vx=w*cos(a),vy=w*sin(a);
      attrs.position.setXYZ(slot,x-vx,y-vy,z);
      attrs.position.setXYZ(slot+1,x+vx,y+vy,z);
      attrs.shine.setX(slot,o);attrs.shine.setX(slot+1,o);slot+=2;
    }
    attrs.shine.needsUpdate=attrs.position.needsUpdate=true;
  }
  function attach(root){
    const material=iceAlloy(T,true),group=new T.Group(),beast=new T.Group(),wings=[];
    root.add(group);group.add(beast);
    const body=new T.Mesh(torso,material),face=new T.Mesh(skull,material),lower=new T.Mesh(jaw,material);
    face.position.set(0,45,-206);
    face.scale.setScalar(1.15);face.add(lower);beast.add(body,face);
    for(const s of [-1,1]){
      const mesh=new T.Mesh(sail,material);
      mesh.position.set(s*49,49,9);mesh.scale.x=s;beast.add(mesh);wings.push(mesh);
    }
    const uniforms={age:{value:0},strength:{value:0},center:{value:1},visibility:{value:1},
      pose:{value:Array.from({length:16},()=>new T.Matrix4())}};
    const beam=new T.Mesh(beamShape,new T.ShaderMaterial({uniforms,vertexShader:beamVertex,fragmentShader:beamFragment,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));
    beam.material.forceSinglePass=true;beam.renderOrder=6;group.add(beam);
    const statue=new T.Mesh(placeholder,new T.ShaderMaterial({uniforms,vertexShader:frozenVertex,fragmentShader:frozenFragment,transparent:true,vertexColors:true}));
    statue.frustumCulled=false;statue.renderOrder=1;root.add(statue);
    const shell=new T.Mesh(shellGeometry,new T.ShaderMaterial({uniforms,vertexShader:blockVertex,fragmentShader:blockFragment,transparent:true,depthWrite:false}));
    shell.renderOrder=4;root.add(shell);
    const flight={wake:addWake(group),shell,group,beast,wings,face,lower,material,beam,statue,uniforms,reach:0,eye:0,present:false};
    hide(flight);
    return flight;
  }
  function hide(f){
    f.shell.visible=f.group.visible=f.statue.visible=f.present=false;
    f.statue.geometry=placeholder;
  }
  function launch(e,victim,origin){
    const f=e.flight,r=e.root.position,scale=e.root.scale.x;
    const x=(origin?.x??r.x)-r.x,z=(origin?.z??r.z+5)-r.z;
    const d=Math.hypot(x,z);
    f.reach=Math.max(.5,d/scale);
    f.eye=((origin?.eye??(r.y+1.65))-r.y)/scale;
    f.group.rotation.y=Math.atan2(x,z);
    f.group.visible=true;
    const actor=victim.actor?.root;
    const suit=actor?.children.find(m=>m.isSkinnedMesh);
    const u=f.uniforms;
    f.flat=clamp(victim.flat||0);
    f.height=1-.69*f.flat-.23*clamp(victim.low||0)*(1-f.flat);
    u.center.value=f.height*1.04;
    f.present=!!suit;
    if(suit){
      // All actors share the rigid joint convention used by guards.js.
      actor.updateWorldMatrix(true,true);
      inv.copy(actor.matrixWorld).invert();
      const {bones,boneInverses}=suit.skeleton;
      for(let i=0;i<bones.length;i++){
        const m=u.pose.value[i];
        m.multiplyMatrices(inv,bones[i].matrixWorld).multiply(boneInverses[i]);
      }
      f.statue.geometry=suit.geometry;
      f.statue.rotation.y=(victim.angle??actor.rotation.y)-(victim.turn||0);
    }else f.statue.geometry=placeholder;
    f.shell.scale.set(1,f.height,1+.96*f.flat);f.shell.rotation.y=f.statue.rotation.y;
    f.statue.visible=f.present;
  }
  const forward=new V(),lateral=new V(),facing=new V(),basis=new T.Matrix4();
  function pose(e,camera){
    const f=e.flight,t=e.age,{group,beast,face,lower,beam,uniforms:u}=f;
    u.age.value=t;
    const pos=e.root.position,dist=f.reach;
    const near=clamp((camera.position.distanceTo(pos)-.86)*1.55);
    // Let the player move through a shattered target's space. Start fading
    // sooner through the sight, leaving the next target visible behind it.
    const horizontal=Math.hypot(camera.position.x-pos.x,camera.position.z-pos.z);
    const extent=Math.min(3.8,Math.max(1.45,1.22*camera.projectionMatrix.elements[5]));
    u.visibility.value=ease((horizontal/e.root.scale.x-.65)/extent);
    const safe=u.visibility.value>.01;
    f.statue.visible=f.present&&t<1.01&&safe;
    f.shell.visible=t>=.47&&t<1.01&&safe;
    group.visible=t<1.215&&near>.01&&safe;
    if(!group.visible)return;
    // The launch point belongs to the attacker, not the viewing camera.
    // Scale the initial flight with distance so the wings clear the reticle
    // at point blank and still read at the far end of a lane.
    const leave=ease((t-.74)/.54),flare=ease((t-.265)/.2);
    const k=Math.max(.15,Math.min(1.88,dist*.237,Math.sqrt(dist/5.6)));
    const base=1.06*f.height;
    const span=(.09+1.00*ease(t/.415))*k*(1-.59*leave);
    path(f,t,k,beast.position);
    const dive=ease((t-.14)/.39),bank=sin(t*13.5+.46),stroke=sin(17.6*t-.85);
    const yaw=.58*(1-dive)-1.18*dive+.58*leave;
    const pitch=.17-.31*dive+.65*leave;
    beast.rotation.set(pitch,yaw,.23*bank+.38*dive-.47*leave,'YXZ');
    beast.scale.setScalar(.00154*span);
    face.rotation.set(.08-.41*flare+.65*leave,.05-.04*flare,-.13*flare);
    lower.rotation.x=-.05-.50*ease((t-.279)/.15)*(1-ease((t-.70)/.16));
    for(let i=0;i<2;i++){
      const s=i?1:-1;
      f.wings[i].rotation.set(-.09-.23*bank,s*(-.17+.14*bank),s*(.28+.66*stroke+.24*leave),'ZXY');
    }
    const wave=f.material.uniforms.wave.value;
    wave.set(t*10.8,-420+t*1740,.25+.63*flare,(1-ease((t-.874)/.337))*near*ease(t/.061));
    u.strength.value=near*ease((t-.39)/.088)*(1-ease((t-.735)/.117));
    beam.visible=u.strength.value>.01;
    if(!beam.visible){animateWake(f,t,k,near);return}
    // This ribbon connects the moving jaw to the actual target in 3D.
    // Its axis stays fixed for spectators looking from another direction.
    mouth.set(0,-21,-163).multiplyScalar(face.scale.x).applyQuaternion(face.quaternion).add(face.position)
      .multiplyScalar(beast.scale.x).applyQuaternion(beast.quaternion).add(beast.position);
    target.set(.05,base+.12*sin(25*t),.03);
    animateWake(f,t,k,near);
    aim.subVectors(target,mouth);
    const length=aim.length();
    if(length<.001){beam.visible=false;return}
    aim.multiplyScalar(1/length);
    tmp.subVectors(camera.position,pos).multiplyScalar(1/e.root.scale.x);
    const yaw0=group.rotation.y;
    forward.set(tmp.x*cos(yaw0)-tmp.z*sin(yaw0),tmp.y,tmp.x*sin(yaw0)+tmp.z*cos(yaw0)).sub(mouth);
    lateral.crossVectors(aim,forward).normalize();
    if(lateral.lengthSq()<.001)lateral.set(0,0,1);
    facing.crossVectors(lateral,aim).normalize();
    beam.quaternion.setFromRotationMatrix(basis.makeBasis(lateral,aim,facing));
    beam.position.copy(mouth);
    beam.scale.set(.87*k+.31,1.17*length,1);
  }
  return {attach,launch,pose,hide};
}

;
// Short, depth-tested effects for confirmed eliminations. Each live slot has
// shared shard and light geometry. The M14 adds an articulated ice dragon.
// Nothing in this scene participates in collision, AI or score calculation.
function createFinishFX(T,mobile,audio){
  const scene=new T.Scene(),pool=[],tau=Math.PI*2,{sin,cos,PI:pi}=Math;
  const flights=makeIceFlight(T,mobile);
  const count=mobile?25:39,steps=mobile?17:26,lines=8;
  const sat=x=>Math.max(0,Math.min(1,x)),smooth=x=>sat(x)*sat(x)*(3-2*sat(x));
  const tmp=new T.Object3D(),normal=new T.Vector3(),up=new T.Vector3(0,1,0);
  const unit=new T.PlaneGeometry(3.54,3.36);
  const spark=new T.OctahedronGeometry(1);
  const cut=new T.Color(),p=spark.attributes.position,faces=[];
  for(let j=0;j<p.count;j++){
    cut.setHex([0xdfffff,0x2c9ed3,0x70edff,0x21779d,0xa0efff,0x4e9edb,0xc4fff9,0x6291e2][Math.floor(j/3)]);
    if(p.getY(j)>0)cut.setHex(0xf5ffff);
    if(p.getY(j)<0)cut.multiplyScalar(.46);
    faces.push(cut.r,cut.g,cut.b);
  }
  spark.setAttribute('color',new T.Float32BufferAttribute(faces,3));
  const crystal=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const sheetVertex=`varying vec2 v;
    void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  const sheetFragment=`varying vec2 v;uniform float age,cold,power;
    void main(){
      vec2 q=(v-vec2(.5,.08))*vec2(3.54,3.36);
      float t=age,x=abs(q.x),y=q.y;
      float rise=smoothstep(.0,.22,t),close=smoothstep(.22,.78,t);
      float top=mix(.78+1.42*rise,.65+.55*rise,cold);
      float dist=abs(y-top),edge=.33+.1*sin(y*4.-t*8.);
      float slit=exp(-11.*dist-2.5*x);
      float flare=exp(-61.*dist-1.9*x);
      float fill=exp(-x*x/(edge*edge+.028)-.4*dist);
      float gate=smoothstep(.0,.10,y)*(1.-smoothstep(top-.12,top+.07,y));
      float beam=(.87*fill+exp(-x*14.))*(1.-close)*gate;
      float flash=exp(-3.1*length(vec2(q.x,(y-.97)*.64)))*(1.-smoothstep(.048,.29,t));
      float floorGlow=exp(-3.7*length(vec2(x,y*2.8)))*(1.-smoothstep(.23,.87,t));
      vec3 base=mix(vec3(.055,.32,1.),vec3(.13,.8,1.),cold);
      vec3 col=base*(beam*.91+1.25*floorGlow+flash*2.2);
      col+=mix(base,vec3(1.),.61)*flash;
      float lift=1.-smoothstep(.30,.94,t);
      col+=(base*(slit+.9*exp(-3.5*length(vec2(x,dist))))+vec3(.41,.95,1.)*flare)*rise*lift*(1.-cold);
      // A broken column of illuminated scan lines describes the last
      // vest and helmet silhouette, then lifts and disperses into the arc.
      if(cold<.5&&t<.67){
        float st=smoothstep(.035,.57,t);
        float band=floor(y*37.-st*29.);
        float b=fract(sin(band*93.919)*8443.4);
        float h=(y-st*(.69+b*.42))/(1.-st*.31);
        float w=abs(q.x+(b-.5)*(.011+st*.83));
        float head=length(vec2(w,(h-1.66)*.92))-.162;
        float vest=max(w-.245-.055*smoothstep(.91,1.42,h),abs(h-1.175)-.337);
        float arms=max(abs(w-.36+.103*(1.41-h))-.072,abs(h-1.12)-.348);
        float boots=max(abs(w-.12-.071*(.78-h))-.097,abs(h-.445)-.401);
        float dist2=min(min(head,vest),min(arms,boots));
        float line=smoothstep(.18,.43,fract(y*37.-st*29.));
        float energy=(.25+.73*line)*(.64+.36*b)*(1.-smoothstep(.08,.82,st+b*.24));
        col+=(vec3(.07,.5,1.)*(1.-smoothstep(-.08,.04,dist2))
             +vec3(.46,.96,1.)*exp(-39.*abs(dist2)))*energy;
      }
      if(cold>.5&&t>.234&&t<.695){
        // Fold the six arms of an expanding frost rosette into one sector.
        vec2 z=q-vec2(0.,.98);
        float len=length(z);
        float a=mod(atan(z.x,z.y)+.524,1.0472)-.524;
        float r=.17+1.64*(t-.235);
        vec2 uv=vec2(abs(sin(a)),cos(a))*len;
        float twig=abs(uv.x-(uv.y-r*.42)*.93)+max(0.,uv.y-r*.72);
        float spokes=exp(-58.*min(uv.x,twig))*(1.-smoothstep(.72*r,r,uv.y));
        col+=vec3(.33,.88,1.)*(spokes+.69*exp(-49.*abs(len-r)))
             *smoothstep(.24,.34,t)*(1.-smoothstep(.37,.66,t));
      }
      float shock=exp(-3.8*length(vec2(x,(y-.82)*.85)));
      col+=cold*(base*.76*shock+.41*exp(-8.*abs(.88-y)-2.*x))*exp(-13.*abs(t-.34));
      gl_FragColor=vec4(col,power*smoothstep(0.,.08,v.y)*(1.-smoothstep(.79,1.,v.y)));
    }`;
  const streakVertex=`attribute float wing;attribute float heat;varying float fade,light;
    void main(){
      fade=wing;light=heat;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`;
  const streakFragment=`varying float fade,light;uniform float power,cold;
    void main(){
      float d=abs(fade);
      vec3 emission=mix(vec3(.03,.34,1.),vec3(.12,.87,1.),cold);
      vec3 color=emission*(1.-d)*.88+vec3(.68,.94,1.)*(1.-smoothstep(.04,.36,d));
      gl_FragColor=vec4(color,power*light*(1.-d*d));
    }`;
  const indices=[],wings=[];
  for(let j=0;j<lines;j++)for(let i=0;i<=steps;i++){
    const n=wings.length;wings.push(-1,1);
    if(i!==steps)indices.push(n,n+1,n+2,n+1,n+3,n+2);
  }
  const common={transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide};
  for(let j=0;j<(mobile?4:7);j++){
    const root=new T.Group();scene.add(root);root.visible=false;
    const uniforms={age:{value:0},power:{value:1},cold:{value:0}};
    const glow=new T.Mesh(unit,new T.ShaderMaterial({...common,uniforms,vertexShader:sheetVertex,fragmentShader:sheetFragment}));
    glow.material.forceSinglePass=true;glow.position.y=3.36*.42;glow.renderOrder=2;
    const geo=new T.BufferGeometry(),points=new T.BufferAttribute(new Float32Array(wings.length*3),3),heat=new T.BufferAttribute(new Float32Array(wings.length),1);
    geo.setIndex(indices);geo.setAttribute('position',points);geo.setAttribute('heat',heat);
    points.setUsage(T.DynamicDrawUsage);heat.setUsage(T.DynamicDrawUsage);
    geo.setAttribute('wing',new T.Float32BufferAttribute(wings,1));
    const filaments=new T.Mesh(geo,new T.ShaderMaterial({...common,uniforms,vertexShader:streakVertex,fragmentShader:streakFragment}));
    filaments.material.forceSinglePass=true;filaments.frustumCulled=false;filaments.renderOrder=3;
    const shards=new T.InstancedMesh(spark,crystal,count);
    shards.instanceMatrix.setUsage(T.DynamicDrawUsage);shards.frustumCulled=false;
    root.add(glow,filaments,shards);
    pool.push({root,flight:flights.attach(root),glow,points,heat,uniforms,filaments,shards,age:0,cold:false,slope:new T.Quaternion()});
  }
  let active=0;
  function start(victim,layout,finish,origin){
    let e=pool.find(o=>!o.root.visible);
    if(e)active++;else e=pool.reduce((a,b)=>a.age>b.age?a:b);
    const x=victim.drawX??victim.x,z=victim.drawZ??victim.z,y=victim.y;
    const floor=(u,v)=>layout.ground(u,v,.06,y);
    const h=floor(x,z),landed=Number.isFinite(h)&&Math.abs(h-y)<.22;
    const slope=(a,b)=>landed&&Math.abs(a-h)<.24&&Math.abs(b-h)<.24?(a-b)/.72:0;
    normal.set(slope(floor(x-.36,z),floor(x+.36,z)),1,slope(floor(x,z-.36),floor(x,z+.36))).normalize();
    e.slope.setFromUnitVectors(up,normal);
    e.root.position.set(x,landed?h:y,z);e.root.scale.setScalar(Math.min(1.34,victim.size||1));
    e.age=0;e.cold=finish==='frost';e.uniforms.cold.value=+e.cold;e.root.visible=true;
    flights.hide(e.flight);
    if(e.cold)flights.launch(e,victim,origin);
  }
  function pose(e,camera){
    const {root,glow,filaments,points,heat,shards,uniforms,cold,age}=e;
    if(cold)flights.pose(e,camera);
    const t=cold?Math.max(0,(age-.468)*.63):age;
    const dx=camera.position.x-root.position.x,dz=camera.position.z-root.position.z;
    const d=Math.hypot(dx,dz),turn=Math.atan2(dx,dz),rightX=cos(turn),rightZ=-sin(turn);
    // Suppress full-screen flashes in a victim's view and at high zoom.
    const near=smooth((d-.29)/1.09);
    const gain=(cold?smooth((age-.44)*9)*.66:1)*near*(.56+.44*smooth((d/camera.projectionMatrix.elements[5]-.44)/1.45));
    uniforms.power.value=gain;uniforms.age.value=t;
    glow.rotation.y=turn;glow.visible=gain>.005;
    const burst=cold?sat((age-1.01)/.61):sat((t-.32)/.61),rise=smooth(t/.164),lift=smooth((t-.04)/.7),fade=1-smooth((t-.47)/.52);
    const stop=cold?5:8;
    let k=0;
    for(let j=0;j<stop;j++){
      const floor=j===0,apex=j===1&&!cold;
      const base=j*2.4+t*2,clock=Math.floor(t*26);
      for(let i=0;i<=steps;i++){
        const u=i/steps;
        let x,y,z,w,alpha;
        if(floor||apex){
          const rad=apex?(.32+.31*rise)*(1-smooth((t-.4)/.42)):(.29+.47*rise+burst*.31);
          const theta=u*tau+t*(apex?3:-1);
          x=sin(theta)*rad;z=cos(theta)*rad;y=apex?.8+rise*1.39:.095;
          w=apex?.036:.045;alpha=apex?fade*rise:(1-smooth((t-.2)/.61))*.75;
          if(cold&&!apex)alpha*=.65+.35*sin(theta*6);
          if(floor){
            // Rotate the contact ring only, leaving the discharging column upright.
            normal.set(x,y,z).applyQuaternion(e.slope);
            x=normal.x;y=normal.y;z=normal.z;
          }
          points.setXYZ(k,x-sin(theta)*w,y-w*.4,z-cos(theta)*w);
          points.setXYZ(k+1,x+sin(theta)*w,y+w*.4,z+cos(theta)*w);
        }else{
          const fray=sin(u*pi),twist=base+u*(j%2?5:-6);
          const jag=(sin(i*15.31+j*7.58+clock*6.78)+sin(i*17.783+j*19.71+clock*2.4))*.069*fray;
          const radial=cold?.31+u*.32:(.13+.28*fray+.12*sin(base+u*8))*(1-lift*.8);
          const a=cold?base+u*2:twist;
          x=cos(a)*radial+jag;z=sin(a)*radial+jag*.72;
          y=cold?.02+u*(1.28+burst*.46):.05+(u+(1-u)*lift)*(.76+rise*1.38);
          alpha=(cold?.55:1)*(.72+.24*cos(base+u*6))*fade*(cold?1-smooth((t-.21)/.28):1-smooth((t-.31)/.42));
          w=(cold?.022:.054)*(.83+.17*sin(i+base));
          points.setXYZ(k,x-w*rightX,y,z-w*rightZ);points.setXYZ(k+1,x+w*rightX,y,z+w*rightZ);
        }
        heat.setX(k,alpha);heat.setX(k+1,alpha);k+=2;
      }
    }
    filaments.geometry.setDrawRange(0,stop*steps*6);
    points.needsUpdate=heat.needsUpdate=true;
    filaments.visible=gain>.005;
    const frostSize=near*(1-smooth((age-1.30)/.34));
    // Jagged blades rise together, then break apart at the sound of the
    // crack. The arc variant lifts little faceted chips into the top ring.
    for(let i=0;i<count;i++){
      const angle=i*2.39996,weight=.5+.5*sin(i*63.34),rand=.5+.5*sin(i*13.85);
      const a=angle+t*1.25;
      if(cold){
        const shell=i<10,flight=e.flight;
        const progress=smooth((age-.495-.094*rand)/.265);
        const base=shell?.36+.11*rand:.12+.28*weight;
        const radius=base+burst*(.83+rand*1.73);
        const scale=flight.height;
        const py=shell?(.16+.25*weight)*scale:(.16+1.58*weight)*scale;
        const height=shell?.16+.32*weight:.055+.17*rand;
        const size=frostSize*(shell?progress*(1-.52*smooth(burst*6)):smooth(burst*20));
        const fall=Math.max(.015,(shell?py*progress:py)+burst*(.83+3.17*rand)-4.97*burst*burst);
        tmp.position.set(cos(angle)*radius,fall,sin(angle)*radius);
        tmp.rotation.set(.39*sin(angle)+burst*(rand-.5)*15+burst,burst*3.3,-.41*cos(angle)+burst*(weight-.51)*16);
        tmp.scale.set((.051+.067*rand)*size,height*size,(.053+.05*weight)*size);
      }else{
        const u=sat(t*(1.13+.74*rand)-weight*.17);
        const radius=(.1+.66*sin(u*pi))*(.5+.77*weight);
        const size=(.011+.021*rand)*sin(u*pi)*near;
        tmp.position.set(cos(a)*radius,.04+2.13*(1-(1-u)*(1-u)),sin(a)*radius);
        tmp.rotation.set(sin(a)*.7,u*5,cos(a)*.57);
        tmp.scale.set(size,size*(2.1+weight*3),size);
      }
      tmp.updateMatrix();shards.setMatrixAt(i,tmp.matrix);
    }
    shards.visible=near>.01&&(!cold||(age>.49&&age<1.64));shards.instanceMatrix.needsUpdate=true;
  }
  function advance(dt,player){
    if(!active)return;
    let volume=0,pan=0,cue='',pass=0,side=0;
    for(const e of pool)if(e.root.visible){
      const before=e.age;e.age+=dt;
      if(e.cold&&before<.048&&e.age>=.048){
        // Sound comes from the flight path, even on a distant elimination.
        const f=e.flight,o=e.root.position,turn=f.group.rotation.y;
        const back=f.reach*e.root.scale.x*.64;
        const x=o.x+sin(turn)*back-player.x,z=o.z+cos(turn)*back-player.z;
        const d=Math.hypot(x,o.y+1.7-player.eye,z),strength=.61*sat(1-d/36);
        if(strength>pass){
          pass=strength;
          side=.76*(x*cos(player.angle)+z*sin(player.angle))/(d||1)-.148;
        }
      }
      const key=e.cold?1.01:.225;
      if(before<key&&e.age>=key){
        const o=e.root.position,x=o.x-player.x,z=o.z-player.z,d=Math.hypot(x,o.y+1-player.eye,z);
        const strength=.7*sat(1-d/(e.cold?28:48));
        if(strength>volume){
          volume=strength;cue=e.cold?'shatter':'arcLift';
          pan=(x*cos(player.angle)+z*sin(player.angle))/(d||1);
        }
      }
      if(e.age>=(e.cold?1.65:.98)){e.root.visible=false;flights.hide(e.flight);active--}
    }
    if(pass)audio.play('icePass',pass,side);
    if(volume)audio.play(cue,volume,pan);
  }
  function render(renderer,camera){
    if(!active)return;
    for(const e of pool)if(e.root.visible)pose(e,camera);
    renderer.render(scene,camera);
  }
  function warm(renderer,camera){
    if(active)return;
    const e=pool[0];e.root.visible=true;e.root.position.set(0,0,-4);e.age=.146;
    pose(e,camera);renderer.render(scene,camera);
    e.cold=true;e.age=.601;flights.launch(e,{},{x:0,eye:1.65,z:0});
    e.flight.present=true;pose(e,camera);renderer.render(scene,camera);
    flights.hide(e.flight);e.cold=false;e.root.visible=false;
  }
  function reset(){active=0;for(const e of pool){e.root.visible=false;flights.hide(e.flight)}}
  return {start,advance,render,warm,reset,get count(){return active}};
}

;
// A self-lit first-person layer. All coordinates are local artwork units.
function createViewmodel(mobile=false){
 const T=THREE,scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,8,3600);
 const rig=new T.Group(), hand=new T.Group(), cell=new T.Group(), models=Array.from({length:5},()=>new T.Group());
 scene.add(rig,new T.HemisphereLight(0xe7f5ff,0x968374,1.52)); rig.add(hand,cell,...models);
 function light(c,n,x,y,z){ const l=new T.DirectionalLight(c,n); l.position.set(x,y,z); scene.add(l) }
 light(0xffe7c8,2.4,-4,7,1);light(0xb4dfff,3.1,3,2,-5);light(0xabc9ef,.55,-2,1,6);
 const flashLight=new T.PointLight(0xff982f,0,770,1); rig.add(flashLight);
 const sin=Math.sin,cos=Math.cos,pi=Math.PI,clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x));
 let seed=613; const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function texture(draw){
   let c=document.createElement('canvas'); c.width=c.height=256; draw(c.getContext('2d'));
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
 }
 const grain=texture(ctx=>{
   const d=ctx.createImageData(256,256);
   for(let i=0;i<d.data.length;i+=4){ const v=205+random()*50; d.data.set([v,v,v,255],i) }
   ctx.putImageData(d,0,0); ctx.lineWidth=.65;
   for(let i=0;i<520;i++){
     let x=random()*256,y=random()*256;
     ctx.strokeStyle=random()>.45?'#2225':'#fff8';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+random()*16,y+random()*5-2);ctx.stroke()
   }
 });
 grain.wrapS=grain.wrapT=T.RepeatWrapping;
 const metal=new T.MeshPhongMaterial({vertexColors:true,map:grain,bumpMap:grain,bumpScale:.09,specular:0x454c54,shininess:32});
 const weave=texture(ctx=>{
    ctx.drawImage(grain.image,0,0);
    for(let i=-256;i<=512;i+=6){
      ctx.strokeStyle='#17252b37';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i+256,256);ctx.stroke();
      ctx.strokeStyle='#040f181f';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i-256,256);ctx.stroke();
    }
 });
 weave.wrapS=weave.wrapT=T.RepeatWrapping;
 const cloth=new T.MeshPhongMaterial({vertexColors:true,map:weave,bumpMap:weave,bumpScale:.58,specular:0x141818,shininess:15});
 if(mobile)metal.bumpMap=cloth.bumpMap=null;
 const black=0x161c22,dark=0x272e36,graph=0x404954,steel=0x5d6a79,rim=0x83939f,amber=0xf4812b,leather=0x383e43;
 let pos,norm,col,uv,indices;
 // Merge all static pieces per animated group, preserving smooth normals.
 function batch(parent,fn,mat=metal){
   pos=[];norm=[];col=[];uv=[];indices=[];fn();
   const g=new T.BufferGeometry();
   for(const [k,data,size] of [['position',pos,3],['normal',norm,3],['color',col,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(data,size));
   g.setIndex(indices);
   parent.add(new T.Mesh(g,mat));pos=norm=col=uv=indices=null
 }
 const v=new T.Vector3(),n=new T.Vector3(),rot=new T.Euler(),q=new T.Quaternion();
 function add(g,c,x,y,z,rx=0,ry=0,rz=0){
   let clr=new T.Color(c),p=g.attributes.position,a=g.attributes.normal,idx=g.index;
   if(rx instanceof T.Quaternion)q.copy(rx);else q.setFromEuler(rot.set(rx,ry,rz));
   // Reuse shared vertices instead of transforming six copies per quad.
   const base=pos.length/3;
   for(let i=0;i<(idx?idx.count:p.count);i++)indices.push(base+(idx?idx.getX(i):i));
   for(let k=0;k<p.count;k++){
     v.fromBufferAttribute(p,k).applyQuaternion(q);n.fromBufferAttribute(a,k).applyQuaternion(q);
     pos.push(v.x+x,v.y+y,v.z+z);norm.push(n.x,n.y,n.z);
     const ao=.91+n.y*.09;
     col.push(clr.r*ao,clr.g*ao,clr.b*ao);
     uv.push((v.x*.93+v.z*.73)/110,(v.y+v.x*.33-v.z*.31)/110)
   }
   g.dispose()
 }
 // Corners generated by a segmented box repeat identical position, normal
 // and UV on adjacent faces. Weld those once, sharing a shape per detail
 // level. The batch copies each vertex before the next box is fitted.
 function cornerTemplate(compact){
   const source=new T.BoxGeometry(2,2,2,3,3,3);
   const p=source.attributes.position,keys=new Map(),lookup=[],sides=[],normals=[],index=[];
   for(let i=0;i<p.count;i++){
     const s=[p.getX(i),p.getY(i),p.getZ(i)],sign=s.map(Math.sign);
     const a=s.map(t=>Math.abs(t)>.8?Math.sign(t):0);
     if(compact){
       const axis=a.findIndex(t=>t!==0);
       for(let j=0;j<3;j++)if(j!==axis)a[j]=0;
     }
     const key=sign.concat(a).join(',');
     if(!keys.has(key)){
       keys.set(key,keys.size);sides.push(...sign);
       const norm=1/Math.hypot(...a);
       for(const t of a)normals.push(t*norm);
     }
     lookup.push(keys.get(key));
   }
   const idx=source.index.array;
   for(let i=0;i<idx.length;i+=3){
     const x=lookup[idx[i]],y=lookup[idx[i+1]],z=lookup[idx[i+2]];
     if(x!==y&&x!==z&&y!==z)index.push(x,y,z);
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.BufferAttribute(new Float32Array(sides.length),3));
   g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
   g.setIndex(index);source.dispose();
   return {g,sides,normals};
 }
 const rounded=cornerTemplate(false),beveled=cornerTemplate(true);
 const flat=mobile?new T.BoxGeometry():null;
 const corners=flat?.attributes.position.array.slice();
 function box(c,x,y,z,w,h,l,k=1,rx=0,ry=0,rz=0){
   k=Math.min(k,w*.48,h*.48,l*.48);
   // A bevel on every sub-pixel strip, tooth and screw costs more
   // triangles than the main body. Preserve the large contours.
   if(mobile&&(k<=1.4||Math.min(w,h,l)<4)){
     const p=flat.attributes.position.array;
     for(let i=0;i<p.length;i+=3){
       p[i]=corners[i]*w;p[i+1]=corners[i+1]*h;p[i+2]=corners[i+2]*l;
     }
     add(flat,c,x,y,z,rx,ry,rz);return;
   }
   const compact=k<=(mobile?3.5:1.68);
   const {g,sides,normals}=compact?beveled:rounded;
   if(compact)k*=.70;
   const p=g.attributes.position.array,dx=w/2-k,dy=h/2-k,dz=l/2-k;
   for(let i=0;i<p.length;i+=3){
     p[i]=sides[i]*dx+normals[i]*k;
     p[i+1]=sides[i+1]*dy+normals[i+1]*k;
     p[i+2]=sides[i+2]*dz+normals[i+2]*k;
   }
   add(g,c,x,y,z,rx,ry,rz)
 }
 function tube(c,x,y,z,r,h,axis=0,N=24){
   const slices=mobile?(r<3?6:r<6?8:r<10?12:r<19?16:24):(r<=2.2?9:r<5.2?12:r<9.1?16:N);
   add(new T.CylinderGeometry(r,r,h,Math.min(N,slices)),c,x,y,z,axis===0?pi/2:0,0,axis===1?pi/2:0)
 }
 function link(c,a,b,r,R=r,N=12){
   if(mobile)N=Math.min(N,Math.max(r,R)<5?7:10);
   let A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),P=A.lerp(B,.5),o=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());
   add(new T.CylinderGeometry(R,r,d.length(),N),c,P.x,P.y,P.z,o)
 }
 function ball(c,x,y,z,w,h,l,rx=0,ry=0,rz=0){
   const small=Math.max(w,h,l)<9;
   add(new T.SphereGeometry(1,mobile?(small?7:10):small?10:14,mobile?(small?5:7):small?7:10).scale(w,h,l),c,x,y,z,rx,ry,rz)
 }
 function ring(c,z,r,R,L,N=48){
   if(mobile)N=Math.min(N,R>26?36:24);
   const g=new T.LatheGeometry([[r,-L/2],[R-1,-L/2],[R,-L/2+1],[R,L/2-1],[R-1,L/2],[r,L/2],[r,-L/2]].map(a=>new T.Vector2(...a)),N);
   add(g,c,0,0,z,pi/2)
 }
 function bolt(x,y,z,r=4){
   tube(black,x,y,z,r+1,2,1,10); tube(steel,x-1,y,z,r,2,1,8);tube(black,x-2,y,z,r*.56,1,1,6)
 }
 const glassTex=texture(c=>{
   let g=c.createLinearGradient(0,0,130,240);
   [[0,'#47d8ffac'],[.31,'#29799544'],[.32,'#1d526b22'],[.74,'#29789122'],[1,'#eca96a99']].forEach(a=>g.addColorStop(...a));
   c.fillStyle=g;c.fillRect(0,0,256,256)
 });
 const dotTex=texture(c=>{
   let g=c.createRadialGradient(128,128,0,128,128,128);
   [[0,'#fffdd7'],[.115,'#ff604d'],[.15,'#ff1000'],[.21,'#ff0000a5'],[.42,'#ff000033'],[1,'#ff000000']].forEach(a=>g.addColorStop(...a));c.fillStyle=g;c.fillRect(0,0,256,256)
 });
 const reticle=new T.Sprite(new T.SpriteMaterial({map:dotTex,depthTest:false,depthWrite:false}));reticle.scale.set(11,11,1);reticle.renderOrder=10;scene.add(reticle);
 // Colourways of the illustrated first-person prop. The aperture is open at the top.
 function plaque(c,z,d,xy,b=.7){
   const s=new T.Shape();
   xy.forEach(([u,v],i)=>i?s.lineTo(u,v):s.moveTo(u,v));s.closePath();
   const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:mobile?1:2});
   add(g,c,0,0,z-d/2);
 }
 const enamel=texture(ctx=>{
   ctx.fillStyle='#fdfdfd';ctx.fillRect(0,0,256,256);
   for(let k=0;k<24;k++){
     const x=random()*265-22,y=random()*280;
     ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+19,y-25,x+21,y-27);
     ctx.lineTo(x+52,y-53);ctx.strokeStyle=k%2?'#41312613':'#51505f0b';ctx.lineWidth=.45+1.65*random();ctx.stroke();
   }
 });
 enamel.wrapS=enamel.wrapT=T.RepeatWrapping;
 const polished=new T.MeshPhongMaterial({map:enamel,vertexColors:true,specular:0x75624e,shininess:36});
 function rose(x,y,z,f,rad){
   // Layered petals with folded rims, turning towards the viewer.
   ball(0x59051a,x,y,z,rad*.8,rad*.74,rad*.7);
   for(let k=0;k<15;k++){
     const g=new T.PlaneGeometry(1,1,mobile?4:6,mobile?2:4),p=g.attributes.position;
     const t=k/14,r=rad*(.32+.75*t),a=k*2.39;
     for(let j=0;j<p.count;j++){
       const u=p.getX(j)*2,v=p.getY(j)+.5,angle=a+u*(1.34-.64*t);
       const rr=r*(.3+.5*v+.22*v*v*v);
       const h=rad*(.78+.35*v-.84*t+.12*sin(4*u+k)*v-.21*u*u-.14*v*v*v);
       const U=rr*cos(angle),V=rr*sin(angle);
       p.setXYZ(j,f*(h*.76+U*.65),V,h*.65-U*.76);
     }
     g.computeVertexNormals();add(g,[0x980023,0xc4082c,0x8a041c,0xe40c35][k%4],x,y,z);
   }
 }
 const petals=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x633538,shininess:16});
 function makeFinish(ivory){
   const group=new T.Group();models[0].add(group);
   const base=ivory?0xd5dbe1:0x38424b,edge=ivory?0xfff9f5:0x75828b,shadow=ivory?0x929ba1:0x222633;
   const gold=ivory?0xb48754:0xae8e42,glint=ivory?0xf0c891:0xe0c580,bronze=ivory?0x845022:0x504128;
   const red=ivory?0xa4031a:0xb7181f;
   const frame=new T.Group();group.add(frame);
   frame.scale.setScalar(.65);frame.position.set(0,9,-62);
   const crown=ivory?gold:0x38434d,lip=ivory?glint:0x8d969b,well=ivory?bronze:0x131b25;
   batch(group,()=>{
     // Long silhouette under the open glass, stepped satin panels, inset stripe.
     tube(base,0,-149,-453,14,287);tube(shadow,0,-149,-584,20,121);
     tube(ivory?base:0xb0aba6,0,-149,-596,21,96);tube(gold,0,-149,-543,22,18);tube(gold,0,-149,-634,22,8);
     for(let j=0;j<4;j++)tube(j%2?glint:bronze,0,-149,-536-j*4,22.5,1);
     for(let j of [-1,1])box(red,j*12,-143,-485,3,5,101);
     box(base,0,-154,-138,68,72,556,10);
     box(shadow,0,-170,-173,70,37,474,7);
     box(gold,0,-178,-162,72,4,478,1);box(bronze,0,-132,-128,56,25,537,6);
     box(base,0,-127,-211,65,31,388,6);box(edge,0,-115,-211,53,6,382,2);
     box(gold,0,-111,-207,39,4,378);
     tube(base,0,-98,-256,22,127);tube(shadow,0,-98,-256,23,18);
     tube(bronze,0,-98,-319,19,6);tube(edge,0,-98,-191,19,4);
     tube(shadow,0,-98,-188,17,5);tube(black,0,-98,-184,13,5);
     for(let j=0;j<31;j++)box(j%6===2?base:gold,0,-108,-403+j*11,44,7,6,1);
     for(let j=0;j<8;j++)box(gold,0,-107,-17+j*10,43,9,7,1,.12);
     for(let j=0;j<6;j++)box(gold,0,-78,-284+j*12,14,4,7,1);
     for(let f of [-1,1]){
       box(black,f*30,-123,-221,8,21,329,2);
       box(red,f*35,-125,-216,3,5,324,1);
       for(let j=0;j<6;j++)box(base,32*f,-124,-368+j*54,8,24,10,1,-.32);
       box(ivory?base:red,f*35,-149,-119,6,27,397,2);
       box(shadow,f*35,-135,-119,7,6,397,2);
       for(let j=0;j<5;j++){
         box(base,f*39,-118,-373+j*52,6,19,49,2);
         box(black,f*40,-117,-377+j*52,6,12,37,2);
         box(gold,f*41,-117,-372+j*52,4,14,5,1,.28);
       }
       box(gold,f*37,-157,-115,7,6,399,1);
       box(black,f*35,-174,-130,6,16,420,2);
       for(let j=0;j<5;j++){
         box(gold,f*39,-154,-103+j*35,5,33,4,1,j%2?.65:-.65);
         tube(glint,f*40,-154,-103+j*35,2.5,4,1,8);
       }
       for(let j=0;j<13;j++)box(shadow,f*34,-133,-389+j*19,5,7,11,1);
     }
     box(base,0,-158,95,83,86,171,14);
     box(bronze,0,-137,90,87,39,159,8);
     box(base,0,-133,95,78,36,156,8);
     box(gold,0,-117,91,55,10,135,4);
     box(bronze,0,-112,84,46,6,127,3);
     box(gold,0,-109,100,33,9,96,3);
     for(let j=0;j<5;j++)box(glint,0,-104,53+6*j,27,2,2,.5);
     // Paired fluted side medallions visible in the first-person silhouette.
     tube(bronze,0,-111,118,20,105,1);
     for(let f of [-1,1]){
       tube(ivory?gold:base,45*f,-111,118,26,21,1,36);
       tube(shadow,55*f,-111,118,23,9,1,36);
       tube(gold,58*f,-111,118,22,7,1,36);
       tube(base,62*f,-111,118,18,4,1,32);
       tube(bronze,64*f,-111,118,12,3,1,16);
       tube(glint,65*f,-111,118,7,3,1,12);
       for(let j=0;j<24;j++){
         const a=j*pi/12;
         box(ivory?gold:base,47*f,-111+26*cos(a),118+26*sin(a),10,1.2,2.8,.33,a);
       }
     }
     for(let f of [-1,1])for(let j=0;j<44;j++){
       const a=j*2*pi/44;
       box(glint,59*f,-111+22*cos(a),118+22*sin(a),9,1,1.6,.24,a)
     }
     box(gold,0,-109,118,63,35,46,8);
     box(bronze,0,-99,118,40,19,37,6);
     add(new T.TorusGeometry(10.5,3.6,mobile?6:8,mobile?24:36),base,0,-85,122);
     add(new T.TorusGeometry(10.3,1.5,mobile?6:8,mobile?24:36),bronze,0,-85,125);
     // Raised platform in front of the fluted detailing.
     box(shadow,0,-95,-82,81,41,95,6);
     box(base,0,-80,-76,79,19,93,4);
     box(edge,0,-71,-78,71,7,88,3);
     box(shadow,0,-70,-80,63,10,74,3);
     box(well,0,-69,-52,50,8,39,1.8);
     box(crown,0,-72,-34,54,8,11,2);
     box(lip,0,-76,-29,52,1,3);
     for(let f of [-1,1]){
       box(gold,31*f,-70,-67,2,10,91,1);
       box(bronze,31*f,-83,-40,13,9,49,3);
       box(glint,32*f,-80,-40,7,4,47,1);
       for(let j=0;j<5;j++)box(base,39*f,-89,-91+j*11,9,17,7,1);
     }
     box(crown,0,-73,-44,39,22,31,4);
     box(well,0,-79,-20,39,9,35,3);
     for(let j=0;j<8;j++)box(gold,0,-74,-36+j*5,36,4,3,.5);
     for(let f of [-1,1]){
       box(base,f*40,-109,-54,13,44,25,3);
       tube(gold,f*46,-102,-54,4,5,1,10);
       box(black,f*44,-125,-31,7,12,82,2);
     }
     box(black,0,-129,157,78,39,55,5,.22);
     box(ivory?gold:0xa4adb3,0,-114,160,66,15,43,5,.25);
     box(shadow,0,-106,156,25,5,15,2,.23);
     box(shadow,0,-184,196,76,56,158,10,.97);
     box(ivory?base:shadow,0,-170,198,74,36,121,6,1.02);
     box(base,0,-169,207,69,24,104,6,.99);
     box(bronze,0,-171,222,52,15,94,4,.99);
     box(ivory?gold:base,0,-171,226,43,14,94,5,.99);
     for(let j=0;j<4;j++)box(shadow,0,-139-7*j,204+j*4.5,35,3,2,.46,.99);
   },ivory?polished:metal);
   batch(frame,()=>{
     // Raised two-tone central arch and trim. Negative spaces are real geometry.
     plaque(well,-35,68,[[-44,-119],[-44,-102],[-34,-93],[34,-93],[44,-102],[44,-119],[30,-119],[22,-113],[-22,-113],[-30,-119]]);
     plaque(crown,-12,40,[[-42,-115],[-42,-99],[-34,-90],[34,-90],[42,-99],[42,-115],[32,-115],[25,-110],[-25,-110],[-32,-115]]);
     plaque(lip,9,1,[[-33,-109],[-25,-101],[25,-101],[33,-109],[27,-115],[-27,-115]],.35);
     plaque(well,10,1,[[-31,-109],[-24,-102],[24,-102],[31,-109],[25,-114],[-25,-114]],.35);
     box(crown,0,-87,-75,61,19,26,5);
     box(base,0,-83,-77,62,23,26,6);
     tube(well,0,-83,-63,7,4);tube(crown,0,-83,-60,5.9,3);tube(ivory?0xb5632b:0x323739,0,-83,-58,4.5,2);
     for(let f of [-1,1]){
       const toe=[[16,-91],[24,-62],[37,-62],[30,-85],[34,-95],[24,-96]];
       for(let d of [-69,-20])plaque(crown,d,23,toe.map(([X,Y])=>[f*X,Y]),1);
       link(lip,[16*f,-90,-7],[24*f,-63,-7],1.25);
       link(well,[20*f,-90,-6],[28*f,-64,-6],1.4);
       box(crown,f*41,-79,-53,11,10,44,2);
       tube(well,f*47,-79,-38,8,10,1);tube(crown,f*53,-79,-38,8,5,1);
       tube(lip,f*55,-79,-38,6,1,1);
       box(crown,f*38,-54,-45,11,9,57,2);
     }
     box(crown,0,-61,-45,87,12,71,4);box(lip,0,-56,-45,85,1,70,1);
     box(base,0,-46,-45,85,23,71,5);
     box(edge,0,-34,-45,76,3,63,1);
     box(well,0,-33,-25,31,4,17,1);
     box(lip,0,-31,-27,27,1.5,15,.4);
     for(let f of [-1,1]){
       box(lip,f*49,-77,-37,3,6,19,1);
       box(lip,f*49,-82,-37,3,2,17,.7);
     }
     // Slim bent frame and contrasting lip, matching the open silhouette.
     for(let f of [-1,1]){
       const contour=[[14,-33],[40,-33],[53,-18],[53,22],[50,25],[48,23],[48,-16],[35,-29],[14,-29]];
       plaque(base,-55,8,contour.map(([X,Y])=>[f*X,Y]),.8);
       link(edge,[48*f,-16,-50],[48*f,22,-50],.69);
       link(edge,[48*f,-16,-50],[35*f,-29,-50],.69);
       link(edge,[35*f,-29,-50],[15*f,-29,-50],.64);
     }
     if(!ivory){
       plaque(0x17202a,-55,9,[[-53,14],[-52,24],[-47,30],[-36,33],[36,33],[47,30],[52,24],[53,14],[48,14],[47,21],[43,26],[36,28],[-36,28],[-43,26],[-47,21],[-48,14]],.75);
     }
   },ivory?polished:metal);
   const tint=new T.Shape();tint.moveTo(-48,22);tint.lineTo(48,22);tint.lineTo(48,-16);tint.lineTo(35,-29);tint.lineTo(-35,-29);tint.lineTo(-48,-16);tint.closePath();
   const pane=new T.Mesh(new T.ShapeGeometry(tint),new T.MeshBasicMaterial({map:glassTex,transparent:true,depthWrite:false,opacity:.37}));
   const uvA=pane.geometry.attributes.uv;
   for(let i=0;i<uvA.count;i++)uvA.setXY(i,.5+uvA.getX(i)/96,(uvA.getY(i)+29)/51);
   pane.position.z=-55;frame.add(pane);
   if(!ivory){
     // A small fractured-glass butterfly in blue, coral and turquoise.
     batch(group,()=>{
       const cyan=0x38c8e1,ice=0xb2eaff,border=0x0d516a;
       link(gold,[-46,-128,-57],[-72,-139,-55],2);
       link(cyan,[-48,-126,-60],[-73,-134,-59],3);
       const gem=[-78,-139,-55];
       ball(border,...gem,7,10,6);
       ball(cyan,-83,-137,-52,5,6,6);
       for(let f of [-1,1]){
         const outline=[[5,-1],[12,15],[34,26],[26,15],[32,9],[24,7],[26,1],[18,0],[24,-10],[19,-15],[13,-14],[10,-24],[4,-12],[5,-1]];
         const wing=(x,y,d=0)=>[gem[0]+x*f*.78+d,gem[1]+1.15*y+x*f*.19,gem[2]+x*f*.94+x*.21-d];
         const hub=wing(9,0,4);
         for(let j=0;j<outline.length-1;j++){
           const start=wing(...outline[j]),end=wing(...outline[j+1]);
           const g=new T.BufferGeometry();
           g.setAttribute('position',new T.Float32BufferAttribute([...hub,...start,...end],3));
           g.computeVertexNormals();add(g,[border,ice,0xb97965,cyan,0x29aec5,ice][j%6],0,0,0);
           link(cyan,start,end,.65);
           link(j%3===0?ice:0x258aa7,hub,start,.47);
         }
       }
     },petals);
   }
   if(ivory){
     batch(group,()=>{
       for(let f of [-1,1]){
         const pos=[[42*f,-138,-173],[44*f,-124,-107],[45*f,-143,-62],[48*f,-126,-35],[45*f,-137,9],[43*f,-115,57],[46*f,-134,92],[44*f,-129,142]];
         for(let j=1;j<pos.length;j++)link(gold,pos[j-1],pos[j],1.9);
         for(let j=0;j<10;j++){
           const z=-152+j*29,y=-130+sin(j*2)*11;
           const bend=[f*46,y,z];
           link(glint,bend,[f*51,y-13,z+13],1.6,.14);
           ball(gold,f*45,y+4,z,2.5,4,12,.86,-.23,.21);
         }
         add(new T.TorusGeometry(17,2,7,36,pi*1.7),gold,f*48,-116,40,0,pi/2,-.4);
       }
       for(let j=0;j<7;j++){
         const c=[0x04999f,0x185d93,0x893d9e,0x812e76][j%4];
         ball(c,-62-j*1.6,-138+j*3,34-j*4,4,6,13,.29,.22,-.3);
         link(glint,[-62,-138,41],[-65-j*2,-143+j*4,22-j*4],.68,.28);
       }
       ball(0x167c9f,-60,-141,34,9,7,12);ball(0xc0ffff,-66,-137,39,3,2,4);
     },polished);
     batch(group,()=>{
       for(let f of [-1,1]){
         for(let [y,z,r] of [[-126,-121,12],[-144,-92,8],[-129,-43,14],[-118,13,10],[-141,59,13],[-137,132,10]])
           rose(f*49,y,z,f,r);
       }
     },petals);
   }
   return group;
 }
 const finishes=[makeFinish(false),makeFinish(true)];
 // Original iridescent "Refraction" prop. The two hands are independent
 // so the off hand stays balanced through turns, sprints and swipes.
 const knife=models[2],blade=new T.Group(),balance=new T.Group();
 knife.add(blade,balance);
 const ice=0xa6fcff,aqua=0x27e6fa,teal=0x146cb5,violet=0x6d41ee,
       ink=0x121937,navy=0x222959,bronze=0x9c603c,copper=0xe0a763;
 const crystal=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0xcac4ee,shininess:48,emissive:0x08081e});
 const luminous=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 // Each facet has a different spectral ramp running along its ridge.
 function facet(a,b,c,colors){
   const base=pos.length/3,normal=new T.Vector3().subVectors(b,a).cross(new T.Vector3().subVectors(c,a)).normalize();
   for(const [i,t] of [a,b,c].entries()){
     pos.push(t.x,t.y,t.z);norm.push(normal.x,normal.y,normal.z);
     col.push(...new T.Color(colors[i]).toArray());uv.push(t.x/66,t.y/66);
   }
   indices.push(base,base+1,base+2);
 }
 batch(blade,()=>{
   const ribs=[
     [-249,2.4,2.2,2,0,0x3ff7ff,0x174fff,0x349eff],
     [-209,12,1,-6,4,0x18afff,0x0e26b4,0x3524dc],
     [-158,15,1,-11,6,0x6653fe,0x101850,0xb935ee],
     [-114,14,2,-12,6,0xf093f2,0x21276f,0xe75596],
     [-91,10,0,-11,5,0xffb76e,0x263f95,0x70eeff],
     [-59,9,0,-8,5,0xf3ac68,0x086383,0x92ecfe]
   ];
   for(const side of [1,-1]){
     const row=([x,top,y,bottom,d,a,b,c])=>[
       [new T.Vector3(x,top,0),a],[new T.Vector3(x,y+(top-y)*.22,d*.94*side),b],
       [new T.Vector3(x,y,d*side),0x13284f],[new T.Vector3(x,bottom*.58+y*.42,d*.9*side),b],
       [new T.Vector3(x,bottom,0),c]
     ];
     for(let i=1;i<ribs.length;i++){
       const a=row(ribs[i-1]),b=row(ribs[i]);
       for(let j=0;j<4;j++){
         const [p,P]=a[j],[s,S]=a[j+1],[r,R]=b[j],[t,Tc]=b[j+1];
         facet(p,r,t,[P,R,Tc]);facet(p,t,s,[P,Tc,S]);
       }
     }
   }
   plaque(ink,0,15,[[-88,7],[-61,14],[-26,12],[-15,15],[83,12],[98,0],[88,-16],[-33,-16],[-71,-10],[-86,-7]],1.7);
   plaque(teal,8,2,[[-80,2],[-48,13],[-30,9],[57,10],[90,5],[82,-11],[-46,-13],[-71,-8]]);
   plaque(0x101e4a,9,2,[[-64,10],[-26,8],[80,6],[79,-9],[-63,-7]],.4);
   link(copper,[-105,13,3],[-61,27,7],2.4,1.6);
   link(ink,[-94,11,5],[-52,26,7],1.8,2.8);
   link(ice,[-101,13,5],[-63,25,8],.7);
   for(let i=0;i<10;i++)box(i%3?navy:teal,-33+12*i,-2,10,7,16,4,1.4,0,0,-.32);
   for(const [r,z,c] of [[28,4,ink],[26,7,teal],[24,9,bronze],[23,11,0xf6d5a6],[21,13,ink],[18,15,0x14558e]]){
     tube(c,-52,0,z,r,5,0,42);
   }
   for(let i=0;i<10;i++){
     const a=pi*i/5;
     tube(i%2?copper:ice,-52+cos(a)*24,sin(a)*24,13,1.4,2,0,7);
   }
   for(let i=0;i<4;i++)link(i%2?copper:ice,[-29+5*i,10,13],[-20+5*i,4,13],.8);
 },crystal);
 batch(blade,()=>{
   // Aurora pinstripe and the concentric light well in the hilt.
   const strokes=[[-243,2,1],[-206,-5,2],[-159,-10.8,2],[-115,-12,2],[-80,-10,2]];
   const edges=[[-247,2.5,0],[-209,12.2,.6],[-158,15.2,.6],[-114,14.2,.6],[-91,10.4,.6]];
   for(let i=1;i<strokes.length;i++){
     link(i<3?teal:0xcc86fa,strokes[i-1],strokes[i],.7);
     link(i<3?0x7ceeff:0xffb7ca,edges[i-1],edges[i],.58);
   }
   link(0xafdaff,[-208,-1,4.1],[-103,-4,6.3],.58);
   link(0x27e6fa,[-167,-2,6],[-128,-3,6.4],1.07);
   for(let i=0;i<13;i++)box(i%3?0x57bcff:ice,-158+3*i,1.2,6.4,1.3,i%4?1.3:3,.8,.25);
   link(ice,[-119,-4,6],[-85,-4.9,6],.72);
   for(let j=0;j<3;j++){
     add(new T.TorusGeometry(18-j*3.2,1.15,6,42,pi*1.73),[aqua,0x8da6ff,0xf597ff][j],-52,0,18,0,0,j*.86);
   }
   tube(0x2875ab,-52,0,18,10,2,0,24);
   plaque(ice,20,1,[[-52,9],[-46,-5],[-52,-2],[-58,-5]],.25);
   link(aqua,[-76,-12,6],[-24,-13,11],1.16);
   link(0x58baff,[-29,13,11],[30,13,11],1.28);
 },luminous);
 // Stretch the distant facets slightly to compensate for foreshortening.
 for(const mesh of blade.children){
   const attr=mesh.geometry.attributes.position;
   for(let i=0;i<attr.count;i++)if(attr.getX(i)<-114)attr.setX(i,attr.getX(i)*1.225+25.65);
   mesh.geometry.computeVertexNormals();
 }
 const glove=0xc7c8c0,hide=0x949893,patch=0xd5d8d7,edgeCloth=0x424a53,thread=0x9d253b;
 batch(blade,()=>{
   // Curved fingers in front of the grip, thumb resting against its top.
   link(edgeCloth,[249,-85,173],[115,-20,56],82,54);
   link(hide,[178,-47,113],[102,-18,56],74,56);
   link(black,[127,-26,73],[85,-17,43],58,51);
   link(0x44505f,[115,-23,66],[94,-19,49],60,57);
   link(0xf9974c,[99,-21,54],[96,-20,51],56,55);
   link(glove,[88,-17,44],[36,-15,7],52,46);
   ball(glove,41,-6,-4,61,43,38,-.1,.18,-.18);
   ball(edgeCloth,40,5,-10,57,32,28);
   for(let j=0;j<4;j++){
     const x=-6+j*23;
     ball(edgeCloth,x,-13,-4,14,19,23);
     ball(black,x,-12,16,12.1,17,15,.2,.2,-.14);
     ball(edgeCloth,x-1,1,15,11,11,10);
     box(0x596571,x-2,5,21,14,8,5,2);
   }
   ball(glove,51,9,23,43,28,28,.04,-.14,-.24);
   link(patch,[56,11,19],[18,28,23],26,20);
   ball(glove,17,26,20,23,21,20,.13,0,-.2);
   link(edgeCloth,[18,26,20],[-3,25,14],18,16);
   ball(black,-5,25,13,15,16,16);
   box(leather,7,37,24,25,6,14,2,-.15,.1,.01);
   // Ribbed reinforcement on the heel of the thumb.
   for(let j=0;j<3;j++)box(j===0?hide:patch,43+j*10,6-j*3,49+j*.28,8,20,4,1.4,.19,-.05,-.36);
   link(thread,[24,1,45],[54,-12,46],1.45);
   for(let j=0;j<6;j++)link(thread,[23+j*5,5-j*2,46+j*.32],[26+j*5,-4-j*2,46+j*.28],1.03);
 },cloth);
 batch(balance,()=>{
   link(edgeCloth,[-270,-174,175],[-41,-25,42],86,57);
   link(black,[-115,-55,88],[-58,-28,51],69,53);
   link(0x445163,[-87,-43,63],[-64,-32,53],67,62);
   link(amber,[-72,-35,56],[-68,-34,54],64,63);
   ball(glove,-12,2,0,68,39,48,.14,.2,.38);
   ball(hide,5,-13,-17,61,35,48,.2,.1,.5);
   ball(leather,29,-7,-12,43,22,39);
   // Four staggered knuckles and bent fabric fingertips. The shallow fan
   // makes the silhouette readable even against a very bright floor.
   for(let j=0;j<4;j++){
     const z=-38+j*22,x=[23,38,49,54][j],y=[19,29,38,44][j],r=[11,12.4,13,12][j];
     const k=[x,y,z],e=[x+19,y-[15,13,9,5][j],z-3],t=[x+26,y-29,z-10];
     link(glove,[x-54,y-22,z*.85],k,r+3,r);
     ball(glove,x,y,z,r+1,r+.2,r);
     link(hide,k,e,r-.2,r-1);
     ball(edgeCloth,...e,r-.5,r-.8,r);
     link(dark,e,t,r-.5,r-2);
     ball(black,...t,r-1.2,r-1,r-2);
     box(0x6e7879,x-13,y+5,z+2,20,7,19,2.9,.08,0,.36);
     box(patch,x-14,y+6.7,z+3,14,6,16,2.6,.08,0,.36);
   }
   link(glove,[12,-13,23],[57,-12,44],23,15);
   ball(glove,57,-12,44,16,15,15);link(leather,[58,-12,44],[74,-6,43],14,12);
   ball(black,77,-4,42,12,12,12);
   // Visible red overlock stitches follow the raised seam.
   const seam=[[-47,-8,49],[-33,-2,52],[-15,5,51],[0,13,50],[15,21,47],[27,26,44]];
   for(let i=1;i<seam.length;i++){
     const from=seam[i-1],to=seam[i];
     link(hide,from,to,2.16);
     link(thread,[from[0],from[1],from[2]+2],[to[0],to[1],to[2]+2],.84);
     for(let j=0;j<2;j++){
       const [x,y,z]=from.map((n,k)=>n+(to[k]-n)*(j*.5+.18));
       link(thread,[x-1,y+4,z+2],[x+2,y-4,z+3],1.04);
     }
   }
 },cloth);
 // AWM. The eyepiece is the origin for all three shoulder poses.
 // Curved metal uses a single small studio reflection map. Unlike a flat
 // baked highlight, the softboxes travel round the scope when it rolls.
 const longModel=new T.Group(),longCell=new T.Group(),pulse=new T.Group(),charm=new T.Group();
 models[3].add(longModel);longModel.add(longCell,pulse,charm);
 const art={T,mobile,batch,add,box,tube,link,ball,texture,metal,ease,glassTex,plaque};
 const induction=createInductionRifle(art);
 models[3].add(induction.root);
 const gild=0xfffbef,edgeGold=0xffffff,patina=0xbc9459,shadowGold=0x876d4a,ivory=0xe8e7e3;
 const studio=texture(ctx=>{
   const pixels=ctx.createImageData(256,256);
   for(let i=0;i<65536;i++){
     const x=(i%256-127.5)/127,y=(127.5-(i>>8))/127,z=Math.sqrt(Math.max(0,1-x*x-y*y));
     const h=2*y*z,k=2*x*z,d=2*z*z-1;
     const strip=(v,w)=>1-ease((Math.abs(v)-.66*w)/(.34*w));
     const broad=.225+.365*clamp(.65+h)+.148*Math.sin(4.4*k-2*d)+.062*Math.cos(9*h+3*d);
     const wall=.25*strip(h-.31+.06*k,.182)+.11*strip(h+.54,.125)-.185*strip(h+.05,.125);
     const shine=strip(h-.65-.12*k,.084)*(.84+.16*k)+.74*strip(k-.78,.061)*clamp(h+.55)+
       .73*strip(h+.41+k*.1,.028)+.73*strip(k+.68,.113)*clamp(1-h*h*3)+.44*strip(d-.42,.029);
     const l=Math.max(.115,broad+wall),grain=(random()-.5)*5;
     pixels.data.set([280*l+180*shine+grain,207*l+192*shine+grain,64*l+163*shine+20*l*l+grain,255],4*i);
   }
   ctx.putImageData(pixels,0,0);
 });
 const bullion=new T.MeshMatcapMaterial({matcap:studio,vertexColors:true});
 const orbit=mobile?24:40;
 const cyl=(c,az,thick,r1,r2)=>link(c,[0,0,az-thick*.5],[0,0,az+thick*.5],r1,r2,orbit);
 // Raised scrollwork, a jewel setting and the braided rail are separate
 // from the white lacquer so that the carving reads at grazing angles.
 function volute(c,x,y,z,span,mirror=1,top=false){
   const path=new T.CatmullRomCurve3([[-1,0],[-.65,.29],[-.08,.39],[.49,.32],[.74,-.04],[.49,-.32],[.17,-.26],[.12,-.09],[.28,-.05]].map(([i,j])=>
     top?new T.Vector3(x+mirror*j*span,y,z+i*span):new T.Vector3(x,y+mirror*j*span,z+i*span)));
   add(new T.TubeGeometry(path,mobile?10:17,span*.056,mobile?4:6,false),c,0,0,0);
 }
 batch(longModel,()=>{
   // Barrel, flared shoulder and octagonal action spine.
   tube(patina,0,-117,-558,12.6,417,0,28);
   for(const [z,r,len,c] of [[-770,19,104,gild],[-819,20.5,6,edgeGold],[-777,19.5,4,shadowGold],
     [-726,20.4,9,patina],[-714,16,11,gild],[-542,16,19,gild],[-515,18,10,gild]]){
     tube(c,0,-117,z,r,len);
   }
   box(gild,0,-116,-326,58,41,393,7);
   box(patina,0,-135,-278,61,31,482,6);
   box(gild,0,-124,24,68,65,440,10);
   box(gild,0,-107,236,71,60,212,12);
   box(patina,0,-117,378,73,76,135,12);
   box(gild,0,-99,-42,62,26,310,5);
   for(let i=0;i<24;i++){
     const z=-502+14*i;
     box(i%6?gild:edgeGold,0,-94,z,39,9,9.5,1.4);
   }
   for(const s of [-1,1]){
     box(patina,33*s,-105,-237,5,9,552,1.7);
     box(gild,36*s,-152,-297,6,5,431,1.1);
     box(gild,38*s,-176,28,5,6,347,1);
     box(gild,39*s,-110,20,5,10,320,2);
     for(let j=0;j<6;j++){
       const z=-475+53*j;
       volute(gild,s*38,-132,z,24,j%2?1:-1);
       ball(edgeGold,s*38,-130,z-3,2,3,7,.75);
     }
     for(const z of [-128,143]){
       volute(gild,s*42,-141,z,37);
       volute(gild,s*42,-143,z+4,30,-1);
       tube(gild,s*43,-142,z-27,7,4,1,8);
     }
     for(const z of [-73,58,195])tube(patina,s*40,-107,z,4.6,6,1,8);
     volute(gild,s*14,-74.6,221,28,s,true);
     volute(gild,s*13,-74.6,260,26,-s,true);
     volute(gild,s*17,-74.6,296,24,s,true);
     for(let i=0;i<4;i++){
       const a=i*.26;
       ball(gild,s*(15+7*sin(a)),-74.4,208+i*10,2.4,2.1,7,0,-s*.53);
     }
     box(patina,s*25,-79,256,2.6,5,128,.7);
   }
   box(gild,0,-74,210,19,2.6,19,1,0,pi*.25);
   for(let i=0;i<9;i++)box(i%3?patina:gild,0,-78,80+8*i,40,6,6,1);
   box(gild,0,-74,299,7,3,7,.9,0,pi*.25);
   // A dovetail and two open saddles beneath the cylindrical tube.
   for(const z of [-118,33]){
     box(shadowGold,0,-73,z,54,17,48,3);
     box(gild,0,-59,z,45,17,39,2);
     box(patina,0,-38,z,35,36,31,4);
     box(gild,0,-29,z,62,18,34,4);
     ring(gild,z,24,31,31);ring(edgeGold,z-12,25,32,4);
     for(const s of [-1,1]){
       box(gild,s*30,-1,z,12,13,30,3);
       tube(shadowGold,s*36,-1,z,5,4,1,8);
     }
   }
   cyl(patina,-214,40,42,41);cyl(gild,-166,60,41,25);
   cyl(gild,-39,209,25,25);cyl(gild,69,34,25,39);
   for(const [z,r,len,c] of [[-241,43,14,gild],[-231,44,5,edgeGold],[-196,42,4,patina],[-138,27,4,gild],
     [-87,27,8,gild],[-15,27,7,gild],[53,27,6,gild],[80,39,8,edgeGold],[87,39,5,shadowGold],
     [121,38.8,69,gild],[97,39.6,3,edgeGold],[145,39.3,4,patina],[155,39.4,9,gild],[162,40,4,edgeGold]]){
     ring(c,z,r-4,r,len,56);
   }
   ring(edgeGold,168,35,40.5,13,72);
   ring(patina,172,34.6,38.1,4,72);
   ring(edgeGold,174,34.8,36.9,2.4,72);
   // Graduated turrets and an open, hinged ocular cover, parked to the right.
   for(const s of [-1,1]){
     tube(gild,32*s,0,-52,20,25,1);
     tube(patina,48*s,0,-52,20.8,11,1);
     tube(edgeGold,54*s,0,-52,19.9,4,1);
     tube(gild,56*s,0,-52,16,3.5,1);
     for(let j=0;j<24;j++){
       const a=pi*j/12;
       box(gild,s*48,21*sin(a),-52+21*cos(a),7,2.4,2.4,.4,-a);
     }
   }
   tube(patina,0,32,-52,24,29,2);tube(gild,0,46,-52,25,14,2);
   box(gild,0,61,-52,54,18,62,4);
   for(let j=0;j<24;j++){
     const a=pi*j/12;
     box(j%4?edgeGold:patina,24*sin(a),45,-52+24*cos(a),3,9,3,.7,0,a);
   }
   link(gild,[14,21,114],[25,37,114],12,14,24);
   for(let j=0;j<16;j++){
     const a=j*pi/8;
     link(patina,[18+10*cos(a),27-7*cos(a),114+12*sin(a)],[25+11*cos(a),37-7*cos(a),114+13*sin(a)],1.25);
   }
   box(gild,42,7,156,15,29,18,3,0,0,.22);
   tube(patina,45,9,157,5,44,2);
   const capRot=new T.Quaternion().setFromEuler(new T.Euler(0,1.52,.257,'ZXY'));
   function capPart(g,c,x,y,z){
     const at=new T.Vector3(x,y,z).applyQuaternion(capRot);
     add(g,c,58+at.x,3+at.y,130+at.z,capRot);
   }
   for(const [r,h,z,c] of [[39.5,7,0,gild],[40,2.6,-3,edgeGold],[37,1.5,4.15,shadowGold],[32,1,5,patina],[22,1,5.6,shadowGold]]){
     capPart(new T.CylinderGeometry(r,r,h,orbit).rotateX(pi/2),c,0,0,z);
   }
   for(const s of [-1,1]){
     capPart(new T.TorusGeometry(36,1.85,6,orbit),edgeGold,0,0,4.8*s);
     capPart(new T.TorusGeometry(32,1,6,orbit),gild,0,0,5.4*s);
   }
   capPart(new T.TorusGeometry(21,1.15,6,orbit),gild,0,0,6);
   capPart(new T.TorusGeometry(15,.8,5,orbit,pi*1.35),edgeGold,0,0,6.4);
   for(let j=0;j<12;j++){
     const t=j*pi/6;
     capPart(new T.BoxGeometry(1.5,j%3?3:6,1.8).rotateZ(-t),gild,28*sin(t),28*cos(t),5.5);
   }
   for(let j=0;j<3;j++)box(j%2?patina:gild,44-j*3.3,2+j*13,166,12,11,11,1.6,0,0,.24);
   // White hood and gold bezel surrounding the rangefinder.
   box(gild,0,76,-52,96,23,64,4);
   box(patina,0,112,-29,126,58,14,9);
   box(gild,0,112,-21,120,52,5,8);
   for(let j=0;j<3;j++)tube(shadowGold,25+10*j,91,-17.8,3.5,2,0,16);
   for(const s of [-1,1])tube(gild,68*s,112,-48,16,7,1);
   // Sliding safety, laser socket and hanging chain.
   box(gild,3,-82,170,34,14,57,4);
   box(gild,0,-74,163,27,5,16,1.5);
   tube(gild,-45,-137,8,9,13,1);
   tube(gild,39,-89,-436,9.3,69,0,16);
   box(patina,28,-95,-439,24,13,52,2);
   for(const z of [-462,-413])tube(edgeGold,39,-89,z,10.1,7);
 },bullion);
 batch(longModel,()=>{
   box(ivory,0,-133,-306,73,36,426,6);
   box(ivory,0,-147,11,81,65,348,12);
   box(ivory,0,-100,274,53,49,151,12);
   box(ivory,0,-124,363,66,72,124,15);
   box(0xcac6b8,0,-216,92,51,124,53,13,-.24);
   for(const s of [-1,1]){
     box(ivory,40*s,-141,-24,3,40,169,1.1);
     box(0xf5f3eb,65*s,112,-39,12,68,69,6);
     box(ivory,s*38,114,-84,62,51,61,8);
   }
   box(ivory,0,112,-66,136,70,60,10);
   box(0xf8f6f3,0,144,-44,138,9,61,5);
   box(0xc8c6c4,0,80,-45,136,10,66,5);
   box(ivory,0,-117,-656,30,25,99,4);
   box(0xeceae5,0,-112,-494,65,31,42,4);
 },polished);
 batch(longModel,()=>{
   box(0x15171b,0,116,-17.5,111,39,4,3);
   box(0x0c101c,0,-88,-114,34,3,84,1);
   for(const s of [-1,1]){
     tube(0x182473,s*73,112,-49,15,10,1,16);tube(0x4033d8,s*79,112,-49,13,5,1,12);
     tube(0x1b176d,s*82,112,-49,8.8,3,1,12);
     for(const z of [-128,143])ball(0x2458d3,s*45,-142,z-27,4.8,5.3,5.3);
     for(const z of [-73,58,195])ball(0x3337bd,s*43,-107,z,3.4,3.3,3.3);
   }
   box(0xb50c2c,0,-71.8,210,14,3,14,1,0,pi*.25);
   box(0xff4e71,-2,-70.3,209,3,1,8,.45,0,pi*.25);
   tube(0x6a168e,-62,-137,8,3.5,24,1);tube(0x2c1c75,-75,-137,8,6,6,1);
   tube(0x201638,39,-89,-469,8.3,6);tube(0xb285fb,39,-89,-472,5.5,3);
 },crystal);
 batch(longCell,()=>{
   box(gild,0,-207,-64,56,98,89,6,.052);
   box(ivory,0,-213,-65,58,74,78,4,.052);
   box(patina,0,-253,-62,61,19,91,5,.052);
   for(const s of [-1,1])for(let i=0;i<4;i++)box(gild,s*29,-211,-91+i*18,3.5,62,4,1,.052);
 },bullion);
 // Local pivot follows the bolt race, keeping the hand, knob and bolt together.
 const handleX=144,handleY=-25;
 pulse.position.set(0,-109,161);
 batch(pulse,()=>{
   tube(gild,0,0,-55,18,111,0,32);
   tube(shadowGold,0,0,0,18.8,12);
   tube(gild,0,0,6,15,7);
   box(gild,20,-1,-11,33,19,26,5);
   link(gild,[23,0,-10],[48,-10,1],9,6);
   link(gild,[45,-10,1],[handleX-9,handleY,4],6,4,16);
   tube(patina,handleX-12,handleY,4,7.5,9,1);
   add(new T.SphereGeometry(14.6,mobile?14:28,mobile?10:18),edgeGold,handleX,handleY,4);
 },bullion);
 const actionHand=new T.Group();pulse.add(actionHand);actionHand.scale.setScalar(.86);
 batch(actionHand,()=>{
   link(0x5a5d65,[458,-188,58],[164,-16,22],73,47,18);
   link(0x32303b,[184,-23,25],[131,-9,20],54,49,18);
   link(0x742331,[143,-12,22],[131,-9,20],52,51,18);
   link(0xaaa9ae,[135,-12,21],[60,1,15],48,41,20);
   ball(0xbfc1c6,49,1,16,58,44,43,.1,-.18,.2);
   box(0x42424a,47,21,39,73,35,32,12,0,.09,.1);
   box(0xacaeb3,50,26,41,69,34,31,12,0,.09,.1);
   link(0x772e3c,[5,11,35],[37,1,49],15,18);
   link(0x4f2330,[19,9,45],[28,6,49],14,15);
   for(let i=0;i<4;i++){
     const z=18-i*18,j=4*Math.abs(i-1),x=-16+j;
     link(0xb6b8bd,[45,24,z],[x,25-j,z],14,12);
     ball(0xcbc9c8,x,25-j,z,13,13,12);
     link(0x37343c,[x,22-j,z],[x-4,-8,z-2],12,11);
     link(0x25222b,[x-4,-7,z-2],[5,-20,z-4],11,9);
     box(0x6c3235,x+10,34-j,z,9,3,12,1,0,0,.15);
   }
   link(0x8a8c92,[48,-19,32],[20,-24,16],20,16);
   ball(0x302633,19,-21,14,16,18,17);
   for(let j=0;j<6;j++)link(0x724e48,[59+10*j,27,56-j*.8],[66+10*j,26,54-j*.8],.95);
 },cloth);
 // Suspended enamel astrolabe and a small faceted centre.
 charm.position.set(-75,-137,8);
 batch(charm,()=>{
   for(let j=0;j<4;j++)add(new T.TorusGeometry(4.3,1.15,5,10),j%2?0x8154cf:0xd6b166,0,-j*7,0,0,(j%2)*1.4);
   add(new T.TorusGeometry(24,3,7,32),0x2d194a,0,-50,0);
   add(new T.TorusGeometry(21,1.45,6,32),0xa667f5,0,-50,2);
   add(new T.TorusGeometry(18,1.75,6,28),0x6356fa,0,-50,2,.21,.99,.93);
   add(new T.TorusGeometry(22,1.35,6,28),0xfccc61,0,-50,2,1.16,.28,-.5);
   add(new T.OctahedronGeometry(12),0x803bf5,0,-50,2,0,.24,.7);
   add(new T.OctahedronGeometry(6.3),0x71eafe,2,-50,10,.2,.36);
   link(0xeac879,[0,-73,0],[0,-88,0],3,1);
   ball(0xb86afd,0,-85,0,4,6,4);
 },crystal);
 // The depth-only disc keeps the far end of the tube out of the live view.
 const aperture=new T.Mesh(new T.CircleGeometry(35.45,80),new T.MeshBasicMaterial({colorWrite:false}));
 aperture.position.z=175;aperture.renderOrder=-4;longModel.add(aperture);
 const mirror=texture(ctx=>{
   const g=ctx.createRadialGradient(100,78,4,121,131,133);
   [[0,'#17202b'],[.23,'#0a0e16'],[.6,'#06070b'],[.85,'#06070b'],[1,'#292439']].forEach(c=>g.addColorStop(...c));
   ctx.fillStyle=g;ctx.fillRect(0,0,256,256);
   ctx.beginPath();ctx.arc(129,127,110,3.68,5.29);ctx.lineWidth=1.5;ctx.strokeStyle='#8eb8ec51';ctx.stroke();
   ctx.beginPath();ctx.ellipse(118,22,70,5,-.13,0,pi*2);ctx.fillStyle='#bcd9ff63';ctx.fill();
   const shine=ctx.createRadialGradient(166,38,1.5,166,38,17);
   shine.addColorStop(0,'#ffffff');shine.addColorStop(.26,'#e2f3ff');shine.addColorStop(.43,'#bbdeff64');shine.addColorStop(1,'#c7e2ff00');
   ctx.fillStyle=shine;ctx.fillRect(140,17,48,44);
 });
 const reflection=new T.Mesh(new T.CircleGeometry(35.55,80),new T.MeshBasicMaterial({map:mirror,transparent:true,depthWrite:false}));
 reflection.position.z=175.2;longModel.add(reflection);
 const lcd=document.createElement('canvas');lcd.width=320;lcd.height=100;
 const meter=lcd.getContext('2d'),meterMap=new T.CanvasTexture(lcd);
 meterMap.colorSpace=T.SRGBColorSpace;meterMap.generateMipmaps=false;meterMap.minFilter=T.LinearFilter;
 const display=new T.Mesh(new T.PlaneGeometry(105,34),new T.MeshBasicMaterial({map:meterMap}));
 display.position.set(0,116,-15);longModel.add(display);
 let lastReading='',lastSample=-1;
 function setRange(reading){
   if(lastReading===reading)return;
   lastReading=reading;
   const gradient=meter.createLinearGradient(0,0,90,100);
   gradient.addColorStop(0,'#697990');gradient.addColorStop(1,'#c6d5e7');
   meter.fillStyle=gradient;meter.fillRect(0,0,320,100);
   meter.fillStyle='#33435c';meter.fillRect(13,21,35,14);meter.fillRect(50,24,4,8);
   for(let j=0;j<3;j++)meter.fillRect(16+j*8,24,6,8);
   meter.font='bold 16px monospace';meter.fillText('RNG',13,78);
   meter.fillStyle='#17253b';meter.font='600 44px Consolas, monospace';meter.fillText(reading,75,67,232);
   meter.fillStyle='#f5faff21';meter.fillRect(0,4,320,7);
   meterMap.needsUpdate=true;
 }
 setRange('----.- M');
 const emitter=new T.Vector3(),bore=new T.Vector3(),aimAnchor=new T.Vector3();
 // A diagonal transition can pass the meter or the closed-looking
 // eyepiece across the centre. Do not draw a laser dot on the gun.
 const eyeLocal=new T.Vector3(),rayLocal=new T.Vector3(),inverse=new T.Quaternion();
 function beamVisibility(see){
   inverse.copy(rig.quaternion).invert();
   eyeLocal.copy(rig.position).negate().applyQuaternion(inverse);
   rayLocal.set(0,0,-1).applyQuaternion(inverse);
   const t=(-15-eyeLocal.z)/rayLocal.z,u=(175-eyeLocal.z)/rayLocal.z;
   const meter=Math.max(Math.abs(eyeLocal.x+t*rayLocal.x)-69,Math.abs(eyeLocal.y+t*rayLocal.y-112)-36);
   const glass=Math.hypot(eyeLocal.x+u*rayLocal.x,eyeLocal.y+u*rayLocal.y);
   return ease((meter+6)/12)*Math.max(see,ease((glass-36)/9));
 }

 {
   const obj=models[1],r=25;
   batch(obj,()=>{
     const len=200,z=-24;
     box(graph,0,-91,z,56,73,len,12);
     box(black,0,-60,z,55,24,len+5,6);
     box(steel,0,-55,z,52,10,len+6,3);
     box(dark,0,-50,z,40,5,len+7,1);
     box(dark,0,-121,z,60,26,len-15,7);
     box(black,0,-174,62,54,125,62,9,-.23);
     for(let j=0;j<9;j++)box(graph,0,-46,-49-j*13,45,6,8,1);
     for(let j=0;j<3;j++)box(graph,0,-46,49+j*14,44,6,8,1);
       box(black,0,-88,-124,55,65,36,9);box(amber,0,-85,-132,56,61,6,3);
       for(let j=0;j<6;j++)box(black,-28,-83,-90+j*12,6,35,6,1,.3);
       box(steel,0,-79,74,49,55,15,6);box(black,0,-78,81,39,40,7,3);box(amber,0,-73,85,21,4,2,.7)
     // Optic housing
     box(black,0,-43,-7,63,17,94,3);
     box(graph,0,-39,-6,60,15,75,4);
     box(dark,0,-35,-5,49,12,55,4);
     box(steel,0,-42,-6,65,4,46,1);
     ring(black,-8,r-2,r+5,52);
     ring(graph,-11,r+1,r+7,27);ring(dark,-30,r,r+8,10);
     ring(steel,4,r,r+6,4);ring(black,14,r-2,r+7,12);
     ring(graph,20,r-2,r+6,5);ring(black,22,r-2,r+2,3);ring(steel,23,r+1,r+2,2);
     ring(amber,-24,r+6,r+7,3);
     tube(dark,-r-5,1,-10,15,12,1);tube(black,-r-11,1,-10,17,7,1);
     tube(steel,-r-15,1,-10,14,3,1);tube(dark,-r-17,1,-10,13,4,1);
     bolt(-r-20,1,-10,6);
     tube(black,0,r+6,-9,13,8,2);tube(graph,0,r+10,-9,12,4,2);
     for(let j=0;j<24;j++)box(dark,12*sin(j*pi/12),r+10,-9+12*cos(j*pi/12),2,4,2,.4);
     for(let j=0;j<12;j++){let a=j*pi/6;box(j%3?steel:amber,(r+4)*sin(a),(r+4)*cos(a),22.6,j%3?1:2,3,1,.2,0,0,-a)}
     for(let a of [-1,1]){tube(black,25*a,-40,41,5,4);tube(steel,25*a,-40,43,3,1,0,6)}
   });
   const lens=new T.Mesh(new T.CircleGeometry(r-1,48),new T.MeshBasicMaterial({map:glassTex,transparent:true,depthWrite:false}));
   lens.position.z=7;obj.add(lens)
 }
 batch(cell,()=>{
   box(dark,0,-170,-65,51,126,88,8,.09);box(black,0,-230,-71,56,22,94,5,.09);
   box(amber,0,-218,-70,53,5,91,2,.09);
   for(let i=0;i<4;i++)box(black,-25,-169,-38-i*18,5,74,9,1,.09)
 });
 for(const winter of [false,true])batch(hand,()=>{
   const glove=winter?0xc5c5c4:dark,palm=winter?0x999da3:leather;
   link(0x434c50,[-605,-463,127],[-147,-178,-212],88,54);
   for(let j=0;j<5;j++)ball(j%2?0x3a4244:0x464f51,-250+j*17,-243+j*10,-137-j*12,58,68-j,72-j,.18,.59,-.31);
   link(black,[-179,-202,-189],[-130,-172,-226],66,58);
   link(0x474d4a,[-168,-196,-197],[-142,-179,-217],68,64);
   link(amber,[-134,-175,-223],[-130,-172,-226],60,58);
   link(palm,[-132,-172,-224],[-58,-131,-270],47,43);
   const wristX=new T.Vector3(.69,.44,-.58).normalize();
   const wristY=new T.Vector3().crossVectors(new T.Vector3(.21,.49,.8),wristX).normalize();
   const wristZ=new T.Vector3().crossVectors(wristX,wristY);
   const rotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(wristX,wristY,wristZ));
   function pad(c,x,y,z,w,h,l,k){
     let at=new T.Vector3(-154,-187,-207).addScaledVector(wristX,x).addScaledVector(wristY,y).addScaledVector(wristZ,z);
     box(c,at.x,at.y,at.z,w,h,l,k,rotation);
   }
   pad(black,0,0,62,56,68,18,8);
   pad(steel,0,0,69,48,61,6,3);
   pad(dark,0,0,72,46,59,5,2);
   pad(black,0,0,74,37,50,4,2);
   pad(0xff9a4b,0,18,76,28,4,1,.3);
   pad(0x7ee8f7,0,-19,76,28,2,1,.3);
   for(let j=0;j<4;j++)pad(j<3?0x96ecff:graph,-10+j*7,-2,76,4,7+j*4,1,.3);
   pad(black,88,0,42,80,62,12,5);
   pad(winter?0xb2b1b5:0x404a51,88,0,48,79,53,6,3);
   for(let j=0;j<4;j++)pad(glove,64+j*16,0,52,10,45-j*4,9,4);
   if(winter)for(let j=0;j<7;j++)pad(0x752932,59+j*9,-19+j*1.3,56,5,2,2,.45);
   pad(0xb3ac94,88,24,52,66,1.5,1,.45);
   pad(0xb3ac94,88,-24,52,66,1.5,1,.45);
   ball(glove,-58,-128,-273,46,44,65,.23,.35,.26);
   for(let j=0;j<4;j++){
     let z=-226-j*24;
     link(palm,[-61,-119,z],[-20,-157,z-6],18,15);
     ball(black,-25,-151,z,27,17,15,.12,0,-.45);
     link(dark,[-21,-154,z],[17,-149,z],15,13);
     ball(winter?0xb1b3b5:0x454d52,-64,-129,z,20,18,14,.2,0,.2);
     box(winter?0x8a8c92:black,-72,-122,z,17,14,19,5,.1,.1,.26)
   }
   link(palm,[-80,-126,-258],[-56,-86,-275],24,20);
   ball(glove,-56,-86,-275,19,22,24);
   link(palm,[-56,-86,-275],[-51,-65,-308],19,16);
   ball(dark,-51,-65,-308,17,17,21,.4,0,.2);
   box(black,-59,-66,-303,16,20,25,5,.46,0,.28);
   box(0x41494c,-61,-64,-301,14,19,16,4,.48,0,.28)
 },cloth);
 // These gloves live in the lab's depth buffer, not the HUD. Each grip
 // stays on its rung while the other hand reaches for the next one.
 const grips=new T.Group(),sleeves=[],palms=[],back=new T.Vector3(-1,0,0),armDir=new T.Vector3();
 grips.visible=false;
 for(const side of [-1,1]){
   const palm=new T.Group(),sleeve=new T.Group();
   palms.push(palm);sleeves.push(sleeve);grips.add(palm,sleeve);
   palm.scale.setScalar(.001);
   batch(palm,()=>{
     box(leather,-79,1,0,58,90,112,21,0,0,.18);
     box(black,-106,8,0,20,65,99,9,0,0,.18);
     for(let j=0;j<4;j++){
       const z=side*(j-1.5)*26,h=49-Math.abs(j-1)*3;
       box(dark,-35,h,z,98,32,25,10,0,0,.073);
       box(black,27,h-8,z,55,30,24,10,0,0,-.42);
       box(leather,59,9,z,25,54,23,10,0,0,-.15);
       box(graph,-94,38,z,31,34,23,9,0,0,.23);
       box(0x424c52,-117,13,z,10,42,18,4,0,0,.15);
     }
     link(dark,[-88,-26,-side*37],[-41,-46,-side*60],22,17);
     link(leather,[-41,-46,-side*60],[9,-41,-side*55],17,13);
     ball(dark,-108,-36,0,46,46,55);
   },cloth);
   batch(sleeve,()=>{
     link(0x434c50,[-565,0,0],[-100,0,0],93,53);
     ball(0x434c50,-565,0,0,74,93,93);
     for(let i=0;i<4;i++)link(i%2?0x41484c:0x353d43,[-210-i*31,0,0],[-243-i*31,0,0],66+i*4,72+i*4);
     link(leather,[-157,0,0],[0,0,0],58,41);
     link(black,[-161,0,0],[-79,0,0],68,57);
     link(amber,[-93,0,0],[-86,0,0],60,60);
     box(black,-127,51,0,74,27,86,9);
     box(steel,-127,66,0,62,7,72,3);
     box(dark,-127,71,0,54,6,63,2);
     for(let j=0;j<3;j++)box(side<0?0x87e2f2:graph,-141+j*14,75,0,6,3,23+j*6,1);
   },cloth);
 }
 function climb(p,ladder){
   const c=p.climb,reach=c?ease((c.t+.02)/.18)*ease(((ladder.endY??0)-p.y)/.68):0;
   grips.visible=reach>.01;
   if(!grips.visible)return;
   // Hand motion is local to the ladder face, including the two opposite
   // faces on the test rig. Reset the frame when returning to the pool.
   const face=ladder.side||0,height=(p.y-ladder.bottom)/ladder.rung;
   grips.rotation.y=face*pi/2;
   grips.position.set(face?ladder.feetX:0,0,face?ladder.railZ:0);
   for(let i=0;i<2;i++){
     const side=i?1:-1,hand=palms[i],arm=sleeves[i];
     const cycle=(height+i)*.5,index=Math.floor(cycle);
     const stretch=ease((cycle-index-.12)/.45),swing=sin(stretch*pi);
     const rung=5-i+2*(index+stretch),handle=ease((rung-14)*.6);
     const x=(face?0:ladder.railX)-.152*swing-.18*(1-reach);
     const y=ladder.bottom+Math.min(16,rung)*ladder.rung-.96*(1-reach);
     const z=(face?0:ladder.z)+side*(.25+.184*handle+.037*swing);
     hand.position.set(x,y,z);
     hand.rotation.set(-side*handle*pi*.5,0,-.17*swing);
     arm.position.set(x-.105,y-.036,z);
     // Anchor sleeves below the shoulders even when looking down and back.
     if(face)armDir.set((ladder.railZ-p.z)*face+.11,p.eye-.38,(p.x-ladder.feetX)*face+side*.32);
     else armDir.set(p.x+.11-.18*sin(p.angle),p.eye-.38,p.z+side*.32);
     armDir.sub(arm.position);
     arm.scale.set(armDir.length()/565,.001,.001);
     arm.quaternion.setFromUnitVectors(back,armDir.normalize());
   }
 }
 // Plant both gloves on the real edge. The sleeves share the climbing
 // material and geometry. Each hand has its own reach and release time.
 const brace=new T.Group(),pads=[],braces=[];
 brace.visible=false;brace.name='ledge-grip';
 for(let i=0;i<2;i++){
   const s=i?1:-1,glove=new T.Group(),sleeve=sleeves[i].clone();
   glove.scale.setScalar(.001);
   batch(glove,()=>{
     box(leather,6,25,0,101,43,102,17);
     box(dark,6,48,0,73,12,91,6);
     box(graph,7,54,0,57,4,71,2);
     for(let j=0;j<3;j++)box(black,3+j*13,57,0,4,3,42,1,0,.21);
     box(amber,-20,55,s*17,9,5,24,2);
     for(let j=0;j<4;j++){
       const z=(j-1.5)*24*s,l=[87,93,83,67][j],y=20-Math.abs(j-1)*1.5;
       link(leather,[37,y+6,z],[50+l*.39,y,z*1.08],14,12);
       link(dark,[47+l*.39,y,z*1.08],[41+l*.77,y-4,z*1.22],12.4,11.75);
       link(black,[38+l*.77,y-3,z*1.22],[45+l,y-7,z*1.27],11.6,10.6);
       ball(black,43,y+19,z,14,9,11);
       box(graph,57+l*.21,y+12,z*1.05,22,5,15,2,0,0,-.089);
       ball(black,43+l,y-7,z*1.27,10,10,10);
     }
     link(leather,[-16,25,-s*31],[8,24,-s*61],19,16);
     link(dark,[8,24,-s*61],[30,17,-s*79],16,13);
     link(black,[27,17,-s*77],[48,14,-s*85],13,10);
     ball(black,48,14,-s*85,10,10,10);
     link(black,[-63,14,0],[-29,24,0],38,36);
   },cloth);
   pads.push(glove);braces.push(sleeve);brace.add(glove,sleeve);
 }
 function mantle(p){
   const m=p.mantle||p.release;brace.visible=!!m;
   if(!m)return;
   const {fx,fz,t}=m,angle=Math.atan2(-fz,fx);
   for(let i=0;i<2;i++){
     const s=i?1:-1,glove=pads[i],arm=braces[i],reach=ease((t-.012-i*.049)/.265),release=Math.max(ease((t-.53+i*.043)/.254),1-(m.fade??1));
     const edge=.068-.026*i,side=s*(.224+.039*i),hold=reach*(1-release);
     const depth=(m.lipX-p.x)*fx+(m.lipZ-p.z)*fz+edge;
     const lateral=(m.lipZ-p.z)*fx-(m.lipX-p.x)*fz+side;
     const distance=depth*hold+(.184+.12*release)*(1-hold);
     const spread=lateral*hold+s*(.365+.116*release)*(1-hold);
     const x=p.x+distance*fx-spread*fz,z=p.z+distance*fz+spread*fx;
     const y=(p.eye-.91)*(1-hold)+m.top*hold+Math.sin(pi*reach)*.337+Math.sin(pi*release)*.118;
     glove.position.set(x,y,z);
     glove.rotation.set(-s*.29*(1-hold),angle+s*(.07+.29*(1-hold)),.28*(1-reach)-.69*release,'YXZ');
     arm.position.set(x-fx*.047,y+.022,z-fz*.047);
     armDir.set(p.x-fx*.145-fz*s*.275,p.eye-.39,p.z-fz*.145+fx*s*.275).sub(arm.position);
     arm.scale.set(armDir.length()/565,.001,.001);
     arm.quaternion.setFromUnitVectors(back,armDir.normalize());
     arm.visible=glove.visible=t>.018&&t<.81&&release<.999;
   }
 }
 // Pat the raised left sleeve four times. The hand geometry stays shared
 // with the climbing animation, but these transforms are camera-local.
 const rescue=new T.Group(),mitts=pads.map(node=>node.clone()),arms=braces.map(node=>node.clone());
 rescue.name='douse';rescue.visible=false;rescue.add(...mitts,...arms);scene.add(rescue);
 for(const hand of mitts)hand.scale.setScalar(1);
 function extinguish(left){
   rescue.visible=left>0;
   if(!rescue.visible)return 0;
   const t=2-left,blend=ease(t/.23)*ease(left/.21),lift=1-blend;
   const strike=cos(2*pi*(t-.29)),beat=(1-strike*strike)**.75;
   const x=52+15*sin(6*t),y=-209-240*lift-7*strike*strike,z=-506+25*lift;
   for(let i=0;i<2;i++){
     const arm=arms[i],palm=mitts[i],side=i?1:-1;
     const px=i?x+7+44*beat+125*lift:x-100*lift;
     const py=i?y+45+68*beat:y;
     const pz=i?z+88+23*sin(6*t):z;
     palm.position.set(px,py,pz);
     palm.rotation.set(i?-.18:.24,i?pi-.33:.44,i?.09+.15*beat:.2,'YXZ');
     arm.position.set(px+side*48,py+12,pz+19);
     armDir.set(side*329,-321-170*lift,-137).sub(arm.position);
     arm.scale.set(armDir.length()/565,1,1);
     arm.quaternion.setFromUnitVectors(back,armDir.normalize());
   }
   return blend;
 }
 const plainCell=cell.children[0];
 const giltCell=new T.Mesh(plainCell.geometry.clone(),polished);
 const tones=giltCell.geometry.attributes.color;
 for(let i=0;i<tones.count;i++){
   const v=tones.getX(i);
   const tone=new T.Color(v>.5?0xbf8b48:v>.012?0xdce0e5:0x9a9fa6);
   tones.setXYZ(i,tone.r,tone.g,tone.b);
 }
 const frost=createFrostDragon(art);
 models[0].add(frost.root);cell.add(giltCell,frost.mag);
 function setFinish(skin){
   const white=skin===1,dragon=skin===2;
   frost.mag.visible=frost.root.visible=dragon;
   plainCell.visible=finishes[0].visible=!white&&!dragon;
   giltCell.visible=finishes[1].visible=white;
 }
 setFinish(0);
 // KRM-262 · 巨擎涡轮. Keep the casing separate from the moving fore-end.
 const pumpModel=models[4],slideGrip=new T.Group(),carrier=new T.Group(),insert=new T.Group();
 pumpModel.name='KRM-262';slideGrip.name='Fore-end';carrier.name='Bolt';insert.name='Load';
 pumpModel.add(slideGrip,carrier,insert);
 const wheels=[],halos=[],ports=[],shutters=[],heatMetal=new T.MeshBasicMaterial({vertexColors:true});
 {
   const coal=0x16151d,iron=0x444051,cold=0x898ca5,bright=0xe4e4f3,hot=0xf85022;
   const bronze=0x92531b,gold=0xd29a34,orange=0xffc65b,porcelain=0xf1eadd;
   const root=pumpModel;
   // Side fairings with sculpted silhouettes and small chamfered edges.
   const cheek=(color,x,width,outline,b=1.2)=>{
     const shape=new T.Shape(outline.map(([z,y])=>new T.Vector2(-z,y)));
     shape.closePath();
     const g=new T.ExtrudeGeometry(shape,{depth:width,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:1});
     add(g,color,x-width/2,0,0,0,pi/2);
   };
   const edge=(x,y,z,w)=>{tube(black,x,y,z,w+1,3,1,10);tube(cold,x-1,y,z,w,4,1,8);tube(coal,x-1.6,y,z,w*.48,4,1,6)};
   const slices=mobile?24:40;
   const flare=texture(c=>{
     const g=c.createRadialGradient(128,128,0,128,128,128);
     for(const [at,value] of [[0,'#ffdb826a'],[.33,'#ff770038'],[.54,'#ff81000c'],[.59,'#ff411792'],[.68,'#ff591b44'],[1,'#ff380000']])g.addColorStop(at,value);
     c.fillStyle=g;c.fillRect(0,0,256,256);
   });
   function turbine(x,y,z,size,yaw){
     const base=new T.Group(),wheel=new T.Group();
     base.position.set(x,y,z);base.rotation.y=yaw;base.scale.setScalar(size);
     root.add(base);base.add(wheel);wheels.push(wheel);wheel.name='Impeller';
     batch(base,()=>{
       tube(coal,0,0,-10,44,14,0,slices);ring(iron,-3,34,47,17,slices);
       ring(black,4,34,41,10,slices);ring(cold,8,34.2,37,3,slices);
       for(let i=0;i<12;i++){
         const a=i*pi/6;
         box(i%3===0?gold:coal,43*cos(a),43*sin(a),3,8,18,10,2.1,0,0,a);
         if(i%2===0)tube(bright,42.1*cos(a),42.1*sin(a),8.4,1.9,2,0,6);
       }
       tube(iron,0,0,3,12,12);tube(black,0,0,10,8,3,0,8);
     });
     batch(base,()=>{
       ring(edgeGold,2,37,40,12,slices);
       ring(patina,-4,45,48,5,slices);
       tube(edgeGold,0,0,10,9.4,3,0,8);
       tube(shadowGold,0,0,12,6.5,2);
     },bullion);
     batch(base,()=>{
       tube(hot,0,0,-2,34.2,1,0,slices);
       ring(0xffcf6b,7,32.9,34.6,2.1,slices);
       tube(0xffcf6b,0,0,13.6,5,2,0,8);
       for(let i=0;i<6;i++){
         const a=(i+.5)*pi/3;
         box(0xffcf6b,42.6*cos(a),42.6*sin(a),8.6,2,9,1.3,.4,0,0,a)
       }
     },heatMetal);
     // Curved, twisted blades. The leading edge catches light as it passes
     // the top of the shroud, so the blades read in both static and moving views.
     batch(wheel,()=>{
       const point=(a,t,u)=>{
         const r=10+22.8*t,phi=a+.64*t-.31*t*t+.34*u;
         return new T.Vector3(r*cos(phi),r*sin(phi),1+6.8*(1-u)+1.25*sin(t*pi));
       };
       const steps=mobile?3:5;
       for(let i=0;i<13;i++)for(let j=0;j<steps;j++){
         const a=i*2*pi/13,b=j/steps,e=(j+1)/steps;
         const lo=point(a,b,0),hi=point(a,e,0),ro=point(a,b,1),ri=point(a,e,1);
         const face=i%3?cold:bright;
         facet(lo,hi,ro,[bright,face,coal]);facet(hi,ri,ro,[face,iron,coal]);
       }
     },metal);
     batch(wheel,()=>{
       for(let i=0;i<3;i++){
         const a=i*2*pi/3;
         add(new T.TorusGeometry(26.7,1.1,4,9,.52),0xffcf6b,0,0,8.4,0,0,a);
       }
     },heatMetal);
     const glow=new T.Sprite(new T.SpriteMaterial({map:flare,transparent:true,opacity:.25,blending:T.AdditiveBlending,depthWrite:false}));
     glow.position.z=11;glow.scale.setScalar(113);base.add(glow);halos.push(glow);
   }
   turbine(0,-92,266,.43,0);
   turbine(-42,-93,6,.74,-pi/2);
   // Faceted centre cowling and swept rudder. Keep the sight line open at
   // y=0. The left intake is visible from the side during inspection.
   const silverMap=texture(ctx=>{
     ctx.drawImage(studio.image,0,0);
     const sheet=ctx.getImageData(0,0,256,256),d=sheet.data;
     for(let i=0;i<d.length;i+=4){
       const l=d[i]*.38+d[i+1]*.55+d[i+2]*.14;
       d[i]=l+26;d[i+1]=l+26;d[i+2]=l+43;
     }
     ctx.putImageData(sheet,0,0);
   });
   const silver=new T.MeshMatcapMaterial({vertexColors:true,matcap:silverMap,side:T.DoubleSide});
   const goldSkin=bullion.clone();goldSkin.side=T.DoubleSide;
   function panel(a,b,c,d,color){
     const v=[a,b,c,d].map(p=>new T.Vector3(...p));
     facet(v[0],v[1],v[2],[color,color,color]);facet(v[0],v[2],v[3],[color,color,color]);
   }
   function armor(outline){
     for(let j=1;j<outline.length;j++){
       const section=([z,w,y,h],s)=>[[0,y+2,z],[w*.59*s,y,z],[w*s,y-h*.33,z],[w*s,y-h*.78,z],[w*.64*s,y-h,z],[0,y-h,z]];
       for(const s of [-1,1]){
         const q=section(outline[j-1],s),r=section(outline[j],s);
         for(let k=0;k<5;k++)panel(q[k],q[k+1],r[k+1],r[k],[0xffffff,0xcfcee3,0xacacbe,0xb2b7ce,0x606571][k]);
         if(j===outline.length-1||j===1){
           const a=j===1?q:r;
           panel(a[0],a[1],a[2],a[3],0x858994);
           panel(a[0],a[3],a[4],a[5],0x5b5964);
         }
       }
     }
   }
   batch(root,()=>{
     armor([[-586,15,-55,33],[-530,30,-44,49],[-442,41,-29,56],[-236,34,-38,47],[-198,28,-41,38]]);
     armor([[39,35,-39,78],[81,46,-30,84],[146,46,-29,88],[201,37,-34,78],[235,32,-42,77],[266,30,-59,62]]);
     box(0xdadbe9,0,-65,263,29,8,11,1.8,-.31);
     for(const s of [-1,1]){
       cheek(bright,s*26,6,[[-201,-40],[-173,-19],[-113,-13],[-122,-38]],.55);
       cheek(0xe2deee,s*39,6,[[-80,-46],[-33,-12],[1,-9],[-22,-46]],.66);
       link(0x75727f,[s*19,-27.6,93],[s*19,-27.6,143],1.2);
       link(0x75727f,[s*19,-27.6,143],[s*15,-33.3,201],1.2);
       link(0xa7a6b5,[s*15,-33.3,201],[s*6,-39.1,231],1.4);
       link(0xf3eef7,[s*35,-51,197],[s*30,-66,256],2);
       link(0x999aa4,[s*29,-106,268],[s*29,-78,268],1.86);
       for(let j=0;j<4;j++)box(0x5b5260,s*(42-j*1.05),-70,156+j*7,3,22,2,1,.35,-s*.16);
       link(0xe0e1ef,[s*3,-26.2,93],[s*3,-26.2,144],.88);
     }
     for(let i=0;i<9;i++)box(0x9a97a3,0,-29,-164+i*17,46,5,8,1.6,.22);
   },silver);
   batch(root,()=>{
     for(const s of [-1,1]){
       cheek(edgeGold,s*42,8,[[-228,-58],[-187,-42],[-123,-42],[-45,-28],[22,-43],[6,-61],[-67,-47],[-151,-66],[-204,-87]]);
       cheek(gild,s*37,7,[[-479,-55],[-457,-23],[-400,-58],[-421,-72]],.8);
       // Three folded planes rather than a solid block across the iron sight.
       const a=[s*6,-12,62],b=[s*24,-10,48],c=[s*64,2,98],d=[s*17,-13,93];
       const e=[s*54,-13,106],f=[s*15,-30,104];
       panel(a,b,c,d,edgeGold);panel(d,c,e,f,gild);panel(a,d,f,[0,-25,105],patina);
       panel([0,-12,92],d,[s*11,-20,129],[0,-23,165],edgeGold);
       panel(d,e,[s*11,-20,129],[s*5,-27,147],gild);
       panel([0,-23,165],[s*11,-20,129],[s*4,-27,156],[0,-27,170],patina);
       panel(f,e,[s*29,-30,96],[s*18,-39,114],shadowGold);
       box(gild,s*20,-14,80,13,18,34,2,.04,0,-s*.27);
       link(patina,[s*19,-26,97],[s*9,-29,145],1.57);
       link(gild,[s*36,-81,200],[s*31,-76,254],1.57);
     }
     box(gild,0,-12,102,37,8,17,1.5);
     link(edgeGold,[0,-39,230],[0,-57,262],2);
   },goldSkin);
   batch(root,()=>{
     for(const s of [-1,1]){
       link(0xff2c21,[s*23,-39,-534],[s*23,-29,-441],1.7);
       link(0xff4226,[s*23,-29,-441],[s*22,-35,-264],1.7);
       link(0xffbe52,[s*46,-83,-135],[s*47,-63,-54],1.5);
     }
   },luminous);
   // Independent shutters hinge about the receiver when loading. Each one
   // exposes three hot strips and a nozzle whose plume travels towards the butt.
   const jet=turbineJet(T),flareMap=texture(c=>{
     const r=c.createRadialGradient(128,128,0,128,128,128);
     for(const [a,v] of [[0,'#ffffffff'],[.18,'#ffffffac'],[.54,'#ffffff3b'],[1,'#ffffff00']])r.addColorStop(a,v);
     c.fillStyle=r;c.fillRect(0,0,256,256);
   });
   jet.blending=T.AdditiveBlending;
   const bloom=new T.SpriteMaterial({map:flareMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
   const flow=new T.PlaneGeometry(1,1);flow.translate(0,.5,0);
   function port(parent,x,y,z,direction,w,h){
     const tail=new T.Mesh(flow,jet),glint=new T.Sprite(bloom);
     const axis=new T.Vector3(...direction).normalize();
     tail.position.set(x,y,z);
     glint.position.set(x+direction[0]*10,y+direction[1]*10,z+direction[2]*10);
     parent.add(tail);
     if(!mobile||w>45)parent.add(glint);
     ports.push({tail,glint,axis,w,h});
   }
   for(const s of [-1,1]){
     const wing=new T.Group();wing.position.set(s*42,-41,34);root.add(wing);
     shutters.push({wing,s});
     batch(wing,()=>{
       panel([s*2,1,0],[s*17,5,36],[s*28,4,88],[s*7,8,66],0xfffeff);
       panel([s*7,8,66],[s*28,4,88],[s*22,-27,111],[s*4,-49,82],0xa9a9bf);
       panel([s*2,1,0],[s*7,8,66],[s*4,-49,82],[0,-55,22],0xb3b4c3);
       for(let j=0;j<3;j++)link(0x747782,[s*(24-j*2),-1-j*9,83+j*4],[s*(7-j*1.5),-15-j*9,98+j*4],3.6);
     },silver);
     batch(wing,()=>{
       for(let j=0;j<2;j++){
         const y=-4-j*14;
         panel([s*1,y+5,-21],[s*17,y+2,12],[s*(42-j*5),y-6,109-j*8],[s*12,y-9,62],gild);
         panel([s*12,y-9,62],[s*(42-j*5),y-6,109-j*8],[s*17,y-15,54],[s*3,y-8,6],shadowGold);
       }
     },goldSkin);
     batch(wing,()=>{
       for(let j=0;j<3;j++){
         link(0xff1233,[s*(27-j*2),1-j*9,88+j*4],[s*(7-j*1.5),-15-j*9,104+j*4],2.1);
         link(0xff4428,[s*(7-j*1.5),-15-j*9,104+j*4],[s*(5-j*1.5),-48,112+j*4],1.9);
       }
     },luminous);
     port(wing,s*10,-14,108,[s*.085,.063,1],63,85);
     port(root,s*48,-87,-151,[s*.82,-.31,1],42,76);
     port(root,s*30,-54,-497,[s*.39,.01,-1],28,57);
   }
   // Twin tubes, perforated heat shield and open front bead.
   batch(root,()=>{
     tube(iron,0,-76,-354,20,474,0,slices);
     tube(black,0,-118,-322,15.5,414);
     tube(cold,0,-118,-438,16,148);
     tube(iron,0,-118,-523,20,37);
     tube(black,0,-76,-563,26,73);
     for(const z of [-599,-589,-542,-516])tube(z===-589?gold:cold,0,-76,z,27,5,0,slices);
     for(let i=0;i<10;i++){
       const a=i*pi/5;
       box(iron,25*cos(a),-76+25*sin(a),-566,5,9,35,1.3,0,0,a);
     }
     box(black,0,-76,-508,51,78,19,6);
     box(iron,0,-45,-508,36,24,34,4);
     box(coal,0,-22,-508,7,41,13,1.1);
     box(cold,0,-33,-508,16,19,20,4);
     for(const s of [-1,1]){
       box(cold,s*24,-14,-508,4,47,13,1.5,0,0,.14*s);
       box(black,s*19,-35,-508,6,22,18,2,0,0,.42*s);
     }
     box(black,0,-74,-306,55,53,363,9);
     for(let i=0;i<17;i++){
       const z=-468+i*18;
       box(i%3?iron:cold,0,-47,z,37,8,10,1.6);
       if(!(i%2))box(black,0,-42.8,z,14,1.7,5,.3);
     }
     for(const s of [-1,1]){
       cheek(gold,s*28,5,[[-487,-57],[-218,-52],[-161,-68],[-193,-87],[-461,-84],[-487,-74]]);
       for(let j=0;j<12;j++)box(coal,s*31.6,-69,-458+19*j,2.5,14,10,1.3,.41);
       box(porcelain,s*32,-80,-366,2,3.6,203,.6);
       box(iron,s*28,-98,-294,6,7,343,1.5);
     }
     // Rear frame and loading gate.
     box(coal,0,-99,-18,77,102,302,14);
     box(iron,0,-50,-20,63,21,261,6);
     box(black,0,-144,-80,74,24,175,7);
     box(iron,0,-161,-86,33,6,126,2);
     box(coal,0,-164,-83,24,4,110,1);
     for(const s of [-1,1]){
       cheek(bronze,s*38,6,[[-186,-70],[-144,-43],[-38,-39],[1,-47],[-87,-91],[-178,-95]]);
       cheek(gold,s*39,10,[[24,-55],[74,-34],[135,-56],[135,-116],[66,-141],[20,-113]]);
       cheek(porcelain,s*45,2,[[54,-59],[77,-42],[123,-59],[121,-71],[73,-54],[55,-66]],.5);
       cheek(iron,s*39,4,[[-156,-118],[-43,-114],[-20,-136],[-128,-149],[-161,-141]]);
       for(let j=0;j<5;j++)box(black,s*45,-95,71+11*j,3,39,6,1,.41);
       for(const z of [-145,-70,36,119])edge(s*42,-123,z,3.1);
       box(black,s*30,-151,33,11,29,137,3,-.26);
     }
     // Ejector and one-piece butt with an open web.
     box(black,38,-92,-71,10,36,116,5);
     box(coal,0,-143,116,62,47,139,10);
     box(iron,0,-170,204,62,33,204,6,.24);
     box(black,0,-216,251,57,22,172,5,-.14);
     cheek(iron,0,45,[[121,-153],[157,-156],[201,-216],[164,-228],[136,-220]],3);
     for(const s of [-1,1])link(orange,[s*24,-169,149],[s*24,-213,179],3);
     cheek(coal,0,61,[[268,-170],[329,-157],[372,-175],[375,-248],[337,-248],[306,-227]],4);
     box(black,0,-207,375,69,98,24,6,-.09);
     box(steel,0,-165,259,54,15,145,4,.096);
     box(gold,0,-158,251,50,9,119,2,.096);
     box(black,0,-198,73,59,132,65,10,-.28);
     for(let i=0;i<6;i++)box(iron,0,-172-i*13,65+i*3.7,63,6,65,2,-.28);
     link(iron,[0,-158,-21],[0,-202,-7],5);link(iron,[0,-202,-7],[0,-201,60],5);
     link(orange,[0,-164,24],[0,-185,14],4);
     for(const s of [-1,1]){
       cheek(gold,s*32,4,[[145,-137],[176,-139],[297,-160],[320,-184],[176,-161]],.9);
       box(porcelain,s*36,-186,325,5,16,55,2,.28);
       for(let i=0;i<4;i++)box(coal,s*36,-213,324+i*10,4,26,5,1,.24);
     }
     // Truncated rear sight, with an open centre even while the pump moves.
     box(coal,0,-42,-60,53,11,187,3);
     for(let i=0;i<9;i++)box(iron,0,-34,-136+i*16,49,7,9,1.5);
     box(coal,0,-36,72,64,22,61,3);box(cold,0,-22,72,59,8,43,2);
     box(black,0,-17,82,53,10,32,2);
     for(const s of [-1,1]){
       box(iron,s*19,-10,78,11,13,29,2.5,0,0,-s*.12);
       box(iron,s*19,-8,95,10,11,5,1.2,0,0,-s*.12);
     }
   });
   batch(root,()=>{
     for(const z of [-532,-499,-190,-172])tube(gild,0,-76,z,26,7,0,slices);
     for(const s of [-1,1]){
       link(gild,[s*30,-53,-478],[s*30,-46,-184],1.9);
       link(gild,[s*37,-51,-165],[s*43,-45,-52],2.9);
       link(gild,[s*42,-141,-137],[s*44,-130,-33],2.4);
       link(gild,[s*43,-129,29],[s*43,-139,83],3.2);
       tube(patina,s*40,-90,-142,7,7,1,10);
       for(let i=0;i<3;i++)box(gild,s*43.3,-66,-149+i*13,2,24,6,1,.4);
     }
   },bullion);
   batch(root,()=>{
     ball(0xff7233,0,-1.7,-502,3.2,3.2,3.2);
     for(const s of [-1,1]){
       box(0xffcf6b,s*19,-6,99,4,4,1,.4);
       box(0xffcf6b,s*31.5,-88,-355,2,2.8,225,.4);
       for(let j=0;j<5;j++)box(0xffcf6b,s*46.6,-96,71+11*j,1.5,27,2.1,.4,.41);
     }
   },luminous);
   batch(slideGrip,()=>{
     tube(coal,0,-120,-312,28,149,0,16);
     box(black,0,-127,-312,68,55,154,10);
     for(let j=0;j<9;j++)box(j===0||j===8?orange:iron,0,-132,-378+j*16,72,51,9,3.2,.084);
     for(const s of [-1,1]){
       cheek(gold,s*35,5,[[-399,-101],[-361,-88],[-255,-88],[-227,-119],[-237,-133],[-365,-127]],1.8);
       box(coal,s*38,-105,-325,3,19,101,2);
       for(let j=0;j<7;j++)box(cold,s*40,-105,-367+14*j,3,15,5,1,.35);
     }
   });
   batch(carrier,()=>{
     box(cold,42,-91,-76,9,24,88,2);
     box(coal,49,-92,-44,17,15,27,3);
   });
   batch(insert,()=>{
     tube(0xc2331d,0,0,0,11,58);
     tube(0xd39637,0,0,25,11.4,16);
     tube(0xf9cb71,0,0,33,12.9,3);
     tube(black,0,0,35,5,2);tube(0xdec992,0,0,36,3.9,2);
     for(let i=0;i<3;i++)tube(orange,0,0,-24+i*3,11.3,1);
   });
   const plate=document.createElement('canvas');plate.width=512;plate.height=128;
   const c=plate.getContext('2d');c.fillStyle='#13222b';c.fillRect(0,0,512,128);
   c.fillStyle='#f25824';c.fillRect(0,0,12,128);c.fillRect(22,0,4,128);
   c.fillStyle='#ffe8c7';c.font='italic 900 70px Arial';c.fillText('KRM 262',44,77,295);
   c.fillStyle='#ffd489';c.font='bold 24px monospace';c.fillText('GT   /   TURBINE   05',50,111);
   for(let k=0;k<8;k++){c.fillStyle=k<6?'#507383':'#ff9337';c.fillRect(365+k*16,24,9,79)}
   const finish=new T.CanvasTexture(plate);finish.colorSpace=T.SRGBColorSpace;
   const label=new T.Mesh(new T.PlaneGeometry(102,25.5),new T.MeshBasicMaterial({map:finish}));
   label.position.set(-46.1,-103,-105);label.rotation.y=-pi/2;root.add(label);
 }
 // In the normal pose the firing hand is below the camera. Bring it
 // round with the grip instead of letting the stock float during inspection.
 const hold=new T.Group();hold.name='Grip hand';rig.add(hold);
 batch(hold,()=>{
   link(0x34414a,[152,-474,284],[74,-119,118],87,56,14);
   link(black,[79,-148,132],[65,-72,93],62,56,12);
   link(0x566167,[70,-109,113],[68,-87,102],59,59);
   link(amber,[68,-89,104],[67,-85,102],59.5,59);
   link(leather,[68,-86,99],[38,-8,40],57,49);
   ball(leather,31,-2,28,48,52,46,-.21,.22);
   ball(black,22,13,38,36,39,35);
   link(leather,[24,13,44],[-27,31,21],22,16);
   link(black,[-27,31,21],[-36,33,-24],16,14);
   for(let i=0;i<4;i++){
     const y=25-i*17,z=i===0?-26:-18;
     link(black,[47,y,12],[34,y,z],13,12);
     link(dark,[34,y,z],[-10,y,z-12],12,11);
     link(black,[-10,y,z-12],[-33,y,z+2],11,10);
     ball(0x414c52,-11,y,z-11,12,10,11);
     box(graph,-16,y,z-19,11,9,4,1.2,0,.46);
   }
 },cloth);
 const showcase=new T.Quaternion(),anchor=new T.Vector3(),destination=new T.Vector3();
 const gripAt=[[0,-235,186],[0,-183,72],null,[0,-204,113],[0,-201,74]];
 const pivotAt=[[0,-124,-108],[0,-95,-17],null,[0,-79,-119],[0,-94,-94]];
 function inspectPose(value,time,narrow,which,dragon=false){
   const up=ease(value/.185)*(1-ease((value-.806)/.194));
   const roll=ease((value-.32)/.32),arc=sin(pi*value),pulse=sin(2*pi*value);
   if(which===2){
     // Keep the wrist in the lower right. Sweep the edge across the light
     // before turning the polished face back toward the eye.
     blade.position.lerp(destination.set((84+37*roll)*narrow,-55-39*roll+22*pulse,61+28*arc),up);
     showcase.setFromEuler(rot.set(.14-1.17*roll,.02+.13*pulse,-.13-.71*roll+.07*pulse,'ZYX'));
     blade.quaternion.slerp(showcase,up);
     balance.position.y-=82*up;
     return;
   }
   const small=which===1,sniper=which===3,turbine=which===4;
   if(small){
     hand.position.y-=304*up;hand.position.x-=52*up;
     hand.position.z+=68*up;
   }
   const bank=(small?-.18:sniper?-.06:turbine?-.18:-.14)+roll*(turbine?.83:small?.81:.75)-.09*arc;
   const yaw=(small?1.08:sniper?.98:turbine?1.17:1.05)+.14*pulse-.46*roll+(dragon?.155*arc+.17*sin(roll*pi):0);
   const pitch=(small?.26:.17)+.085*pulse+.045*roll;
   showcase.setFromEuler(rot.set(pitch,yaw,bank,'YXZ'));
   anchor.fromArray(pivotAt[which]).applyQuaternion(showcase);
   const depth=(small?357:sniper?667:turbine?567:550)-(small?27:52)*arc;
   destination.set((-18+49*roll+(dragon?80*arc:0))*narrow,(sniper?-56:-24)+10*pulse+2*sin(4*time),-depth/Math.max(.74,narrow)).sub(anchor);
   rig.position.lerp(destination,up);
   rig.quaternion.slerp(showcase,up);
   if(sniper)charm.rotation.z-=bank*up;
 }
 const spent=new T.Group();scene.add(spent);spent.visible=false;
 for(const m of insert.children)spent.add(m.clone());
 spent.scale.setScalar(.72);
 spent.velocity=new T.Vector3();
 let wheelPhase=0;
 const facing=new T.Vector3(),across=new T.Vector3(),toward=new T.Vector3(),exhaustFrame=new T.Matrix4();
 // Swivel each ribbon around its fixed jet axis to keep it visible edge-on.
 function faceJets(){
   for(const {tail,axis} of ports){
     facing.copy(camera.position);tail.parent.worldToLocal(facing);facing.sub(tail.position);
     across.crossVectors(axis,facing).normalize();toward.crossVectors(across,axis);
     tail.quaternion.setFromRotationMatrix(exhaustFrame.makeBasis(across,axis,toward));
   }
 }
 function pumpPose(dt,s,kick,sw,low,narrow,bob,lift,swayX,swayY,spr,rl){
   const a=s.ads||0,h=1-a,t=.69-(s.cycle||0);
   const pulled=ease((t-.17)/.184)-ease((t-.384)/.213);
   const feed=rl>=0?sin(pi*rl)**2:0;
   const loading=ease(s.pumpLoad??(rl>=0?1:0));
   const liftShell=ease((rl-.23)/.36),tuck=ease((rl-.555)/.125);
   // Stroke, case ejection and support hand are driven by the same clock.
   slideGrip.position.z=pulled*76;carrier.position.z=pulled*60;
   // Tip the loading port toward the eye. The shell rests between the
   // fingertips until the last short push through the gate.
   insert.visible=rl>=.23&&rl<.68;
   insert.rotation.set(-.24*(1-liftShell),.41*(1-liftShell),0);
   const angle=.875+.20*loading;
   hand.rotation.z=angle;
   hand.position.set(58*cos(angle)-131*sin(angle)-21,
     131*cos(angle)+58*sin(angle)-164,-39+pulled*76);
   if(loading>0){
     const receive=liftShell*(1-ease((rl-.69)/.30)*loading);
     anchor.set(-11,-123,-228).applyQuaternion(hand.quaternion);
     destination.set(106-117*receive-85*sin(pi*receive),-514+317*receive,117-191*receive);
     insert.position.copy(destination);
     insert.position.x+=11;insert.position.y+=6+48*tuck;insert.position.z+=15-45*tuck;
     destination.sub(anchor);
     hand.position.lerp(destination,loading);
   }
   rig.position.set((188*narrow+bob-8*swayX-27*spr)*h-19*loading,
      (-46+lift-7*swayY-41*spr+5*low)*h-339*sw-17*pulled+11*loading+4*feed+4*kick,
      -562+99*a+46*kick+11*spr+13*pulled-88*loading);
   rig.rotation.set((.074-.07*spr+.014*swayY)*h-.24*sw+.128*kick-.031*pulled+.31*loading+.019*feed,
      (.109*narrow+.28*spr+.018*swayX)*h+.42*loading,
      (.004-.07*low-.092*spr+.0022*bob)*h-.027*kick+.049*pulled-1.16*loading-.027*feed,'YXZ');
   const show=s.inspect||0,rev=ease((show-.21)/.14)*(1-ease((show-.52)/.32));
   const clock=s.time||0,shot=s.cycle>0?1-ease((t-.29)/.23):0;
   const boost=Math.max(shot,.84*rev),pulse=.074*sin(clock*54)+.047*cos(clock*39);
   const open=loading*.77+rev*.53+pulled*.13+.11*shot;
   for(const {wing,s:sign} of shutters){
     wing.rotation.y=sign*(open+.025*sin(5*clock));
     wing.rotation.z=-sign*open*.29;
   }
   const u=ports[0].tail.material.uniforms;
   u.clock.value=clock*2.1;u.cold.value=shot;u.energy.value=.86+.44*boost+pulse;
   const glow=ports[0].glint.material;
   glow.color.setRGB(1-.66*shot,.25+.02*shot,.012+.988*shot);
   glow.opacity=.68+.24*boost+pulse;
   for(const {tail,glint,w,h:len} of ports){
     tail.scale.set(w*(1.09+.43*boost+pulse),len*(1.0+.93*boost+.16*loading+pulse),1);
     glint.scale.setScalar(w*(1.66+.85*boost+pulse));
   }
   wheelPhase=(wheelPhase+dt*(1.34+16*boost))%(2*pi);
   wheels[0].rotation.z=wheelPhase;wheels[1].rotation.z=-wheelPhase*2;
   heatMetal.color.setRGB(.72+.28*boost,.71+.29*boost,.78+.22*boost);
   for(const halo of halos)halo.material.opacity=.24+.57*boost+.084*sin(6*(s.time||0));
 }
 const flashMap=texture(c=>{
   const g=c.createRadialGradient(128,128,0,128,128,128);
   [[0,'#ffffff'],[.1,'#fffdd9'],[.25,'#ffd462ca'],[.47,'#ff782747'],[1,'#fa3e0000']].forEach(a=>g.addColorStop(...a));c.fillStyle=g;c.fillRect(0,0,256,256);
   for(let j=0;j<26;j++){
     c.save();c.translate(128,128);c.rotate(random()*6.28);c.fillStyle='#ffe89788';c.beginPath();c.moveTo(0,-7);c.lineTo(5,15+random()*108);c.lineTo(-10,9);c.fill();c.restore()
   }
 });
 const flash=new T.Sprite(new T.SpriteMaterial({map:flashMap,depthWrite:false,blending:T.AdditiveBlending}));rig.add(flash);
 const shards=Array.from({length:5},()=>{
   const m=new T.Mesh(new T.CylinderGeometry(4,5,19,9),new T.MeshPhongMaterial({color:0xc78e41,specular:0xffedab,shininess:16}));
   m.visible=false;scene.add(m);return m
 });
 let tick=3,index=0,aspect=1,slot=0;
 function fire(which=slot){
   if(which===2)return;
   slot=which;tick=0;
   if(which!==3&&which!==4)eject();
   flash.material.rotation=random()*6.28;
 }
 function eject(long=false,pump=false){
   if(pump){
     spent.position.set(48,-86,-61);rig.localToWorld(spent.position);
     spent.quaternion.copy(rig.quaternion);
     spent.velocity.set(659+random()*121,632+random()*102,135+random()*45);
     spent.visible=true;return;
   }
   const m=shards[index++%5];m.visible=true;
   if(long)m.position.set(39,-96,101);
   else m.position.set(42,slot===1?-76:-142,-58);
   rig.localToWorld(m.position);
   m.velocity=long?new T.Vector3(540+random()*126,1010+random()*144,55+random()*46)
     :new T.Vector3(620+random()*310,265+random()*130,90+random()*175);
 }
 function resize(a){aspect=a;camera.aspect=a;camera.updateProjectionMatrix()}
 function update(dt,s){
   setFinish(s.skin);
   slot=s.slot??0;
   const cut=slot===2,long=slot===3,pump=slot===4,arc=long&&s.awmSkin===1,dragon=slot===0&&s.skin===2;
   for(let i=0;i<models.length;i++)models[i].visible=i===slot;
   cell.visible=slot===0;hand.visible=!cut;
   hand.children[0].visible=!long&&!dragon;hand.children[1].visible=long||dragon;
   longModel.visible=!arc;induction.root.visible=arc;
   const lever=arc?induction.bolt:pulse;
   if(actionHand.parent!==lever)lever.add(actionHand);
   const kick=Math.exp(-14*tick)*(.36*cos(25*tick)+1.72*sin(25*tick));
   const time=s.time??s.t??0,p=s.phase||0,m=s.move||0,a=s.ads||0,h=1-a,putOut=extinguish(s.douse||0),sw=Math.max(s.swap||0,1.85*putOut),rl=s.reload??-1,low=(s.crouch||0)*h;
   let tilt=ease(rl/.26)-ease((rl-.74)/.26),grab=ease(rl/.23)-ease((rl-.75)/.25),drop=ease((rl-.22)/.22)-ease((rl-.49)/.22);
   // Keep the running gait underneath manual actions. Relax the low carry
   // as the hand reaches the bolt, magazine or loading port.
   const cycling=ease(tick/.155)*ease((s.cycle||0)/.18);
   const busy=Math.max(cycling,pump?ease(s.pumpLoad||0):tilt);
   const spr=(s.sprint||0)*h*(1-.87*busy);
   const swayX=(s.swayX||0)*h,swayY=(s.swayY||0)*h,bob=(sin(p)*m*7+sin(time*1.68)*1.5)*h,lift=(cos(p*2)*m*5+cos(time*1.84)*1.5)*h;
   // Move the sight picture back without changing the world camera, aim
   // sensitivity or damage ray. The reticle and housing use this same projection.
   const sightScale=1-.2*ease(dragon?a:arc?a*(1-(s.cant??+(s.zoom===1.25))):0);
   if(camera.zoom!==sightScale){camera.zoom=sightScale;camera.updateProjectionMatrix()}
   const narrow=Math.min(1,aspect/1.38);
   rig.visible=true;
   hold.visible=!cut&&(pump||s.inspect>0);
   if(hold.visible){
     hold.position.fromArray(gripAt[slot]);hold.scale.setScalar(slot===1?.83:1);
     hold.rotation.x=slot===1?-.24:pump?-.28:-.37;
     if(!pump)hold.scale.multiplyScalar(ease(s.inspect/.11)*(1-ease((s.inspect-.89)/.11)));
   }
   if(pump){
     pumpPose(dt,s,kick,sw,low,narrow,bob,lift,swayX,swayY,spr,rl);
   }else if(cut){
     const u=clamp(1-(s.swing||0)/.48),side=s.handed||1;
     const wind=ease(u/.17)-ease((u-.17)/.18);
     const swipe=ease((u-.16)/.31)-ease((u-.49)/.51);
     const sweep=sin(pi*clamp((u-.125)/.435));
     rig.position.set(bob-6*swayX,lift-6*swayY-316*sw+6*low,-409+12*spr);
     rig.rotation.set(-.135*sw,.013*swayX,-.045*low,'YXZ');
     // Two arcs with a little wind-up. No part of the pose moves the camera.
     blade.position.set((180+34*wind-228*swipe+25*spr)*narrow,-165+53*wind+57*sweep+side*26*swipe-21*spr+9*sin(p)*m,-84*sweep+18*wind+13*cos(p)*m);
     blade.rotation.set(.38+.07*spr+.19*side*swipe,-.37+.53*swipe-.17*wind,
       -.355-.22*wind+(.29+.49*side)*swipe+.15*spr+.036*sin(p)*m+.018*swayY,'ZYX');
     balance.position.set((-168-13*wind-55*swipe+27*spr)*narrow,-180-42*swipe+10*spr-13*sin(p)*m,-31+18*sin(p)*m);
     balance.rotation.set(.35+.17*wind,.06+.03*swayX,.07+.11*spr-.13*swipe-.06*cos(p)*m);
   }else{
     if(long){
       // Aim the ocular centre first. Both poses share one rigid gun,
       // including the lens, meter, laser, magazine and cycling bolt.
       const side=s.cant??+(s.zoom===1.25);
       // Front-load the lift, not the player's FOV or shot accuracy. The
       // scope stays centred as the spring catches the last few mm.
       const raise=arc?a+.39*a*(1-a):a,sight=raise*(1-side);
       const impulse=arc?Math.exp(-17*tick)*sin(38*tick):0;
       const aligned=ease((sight-.015)/.52),approach=ease((sight-.18)/.66);
       const turn=ease((raise-.025)/.944)*ease(side/.43)*(1-aligned),free=1-aligned-turn;
       const stow=sw*free,roll=tilt*free;
       // Bring the bolt handle inside the running view, clear of the ammo readout.
       const boltWork=cycling*(s.sprint||0)*free*(1-tilt);
       const barrelRise=(arc?.76*kick+.58*impulse:kick)*(1-aligned),run=spr*free;
       const travel=Math.sin(pi*turn);
       // Roll into the left of the image. Centre the front rail under the
       // point of aim and leave the horizon alone, including during a peek.
       // Keep the canted barrel parallel to the sight line when shouldered.
       // Move the gun at the cheek instead of steering its laser separately.
       const pitch=(.071-.063*spr+.014*swayY)*free+.084*barrelRise*(1-turn)-.21*stow+.66*roll;
       const yaw=(.095*narrow+.32*spr+.017*swayX)*free-.135*roll;
       const bank=(-.032-.041*low-.12*spr+.0019*bob)*free+.751*turn+.044*travel-.024*barrelRise-.59*roll+.135*boltWork;
       rig.rotation.set(pitch,yaw,bank,'YXZ');
       const ex=((arc?177:194)*narrow+bob-7*swayX-29*spr)*free-104*turn*narrow+20*roll-67*boltWork*narrow;
       const ey=((arc?-53:-67)+lift-7*swayY-43*spr+5*low)*free-73*turn-33*travel-370*stow+37*roll+7*barrelRise+18*boltWork;
       const depth=(arc?380-307*approach-163*turn-5*impulse:365-300*approach-162*turn)-24*barrelRise-11*run-65*roll+59*boltWork;
       aimAnchor.set(0,0,175).applyQuaternion(rig.quaternion);
       rig.position.set(ex,ey,-depth).sub(aimAnchor);
       const see=ease((sight-.32)/.33);
       reflection.material.opacity=1-see;reflection.visible=see<.999;
       // Project the actual emitter and lens into the HUD. Radius uses
       // the foreground camera, independent of player FOV and render scale.
       const screen=s.opticView;
       if(screen){
         screen.open=ease((sight-.50)/.31);
         screen.arc=arc;screen.roll=camera.rotation.z;
         screen.radius=(arc?32:35)*.5*camera.projectionMatrix.elements[5]/depth;
         screen.beamAlpha=arc?Math.max(see,ease((1-sight-.5)/.24)):beamVisibility(see);
         camera.updateMatrixWorld();
         rig.updateWorldMatrix(true,false);
         // Use the current frame's diode and barrel in the same rolled
         // foreground camera. The world and gun have different FOVs.
         emitter.set(39,-89,-472).applyMatrix4(rig.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
         screen.emitterDepth=Math.max(0,-emitter.z*.001)*free;
         emitter.applyMatrix4(camera.projectionMatrix);
         screen.u=emitter.x*.5;screen.v=-emitter.y*.5;
         bore.set(0,0,-1).transformDirection(rig.matrixWorld).transformDirection(camera.matrixWorldInverse);
         const proj=camera.projectionMatrix.elements,inv=.5/Math.max(.001,-bore.z);
         screen.boreU=bore.x*proj[0]*inv;screen.boreV=-bore.y*proj[5]*inv;
         if(s.traceLaser)s.beam=s.traceLaser(screen);
       }
       if(!arc&&s.beam&&sight<.78&&(time-lastSample>.081||time<lastSample||lastSample<0)){
         setRange(s.beam.hit?s.beam.range.toFixed(1).padStart(6,'0')+' M':'----.- M');
         lastSample=time;
       }
       const t=(arc&&!s.empty?1.10:.81)-(s.cycle||0);
       const unlocked=ease((t-.16)/.118)-ease((t-.57)/.12);
       const pulled=ease((t-.26)/.135)-ease((t-.45)/.149);
       pulse.position.z=161+pulled*67;pulse.rotation.z=.33*unlocked;
       const grip=ease((t-.036)/.155)-ease((t-.662)/.144);
       actionHand.visible=grip>.001&&sight<.79&&rl<0;
       actionHand.position.set(handleX+212*(1-grip),handleY-95*(1-grip),4-55*(1-grip));
       actionHand.rotation.set(-.19,-.02,(-bank-.74*pulse.rotation.z)*.9-.29*(1-grip));
       longCell.position.set(-drop*28,-drop*162,drop*29);
       if(arc)induction.animate(s,see,time,tick,unlocked,pulled,drop);
       charm.rotation.set(.08*sin(4*time)+.12*kick,-.99+.19*sin(time*2.82),-bank*.83+.18*sin(p)*m+.081*sin(time*3.5)-.225*kick);
     }else{
       const x=(slot?98:166)*h*narrow,y=slot?-89*h:2*h-9*a;
       const z=slot?-326+78*a:-498*h-128*a;
       rig.position.set(x+bob-8*swayX-28*spr-21*tilt,y+lift-7*swayY-45*spr-281*sw+(slot?37:0)*tilt+7*low,z+(slot?20:34*h+10*a)*kick+15*spr-32*tilt);
       rig.rotation.set((slot?.086:.071)*h+.074*kick*h-.28*sw+.29*tilt-.07*spr+.018*swayY,(slot?.155:.107)*h*narrow+.36*spr-.34*tilt+.019*swayX,(slot?-.058:.014)*h-.04*low-.12*spr-.69*tilt+.0023*bob-.015*kick,'YXZ');
     }
     // Pivot the forearm at the palm, leaving the hand in contact during the transition.
     const sidearm=slot===1,arm=sidearm?0:long?.55+.21*(s.cant||0)*a-.04*grab:1.06-.32*grab;
     const dx=58*(cos(arm)-1)-131*sin(arm)+42*(1-grab),dy=131*(cos(arm)-1)+58*sin(arm);
     hand.rotation.z=arm;
     hand.position.set((sidearm?14:dx)+grab*12-drop*33,(sidearm?-2:(long?-49:-68)+dy)-grab*64-drop*147,(sidearm?217:0)+grab*(sidearm?110:200)+drop*38);
     cell.position.set(-drop*33,-66-drop*147,drop*38);
   }
   if(dragon)rig.position.x+=9*h*narrow;
   if(s.inspect>0)inspectPose(s.inspect,time,narrow,slot,dragon);
   if(pump)faceJets();
   if(dragon)frost.animate(time,tick,s.inspect||0,a,s.fill);
   reticle.material.map=dragon?frost.dot:dotTex;
   reticle.scale.setScalar(dragon?8.85:11);
   if(s.hoist>.89||putOut>.88)rig.visible=false;
   const align=slot?.56:.82;
   reticle.visible=slot<2&&!s.inspect&&a>align&&tilt<.14&&sw<.15;reticle.position.set(0,0,-230);reticle.material.opacity=ease((a-align)/(.96-align));
   flash.position.set(0,pump?-76:long?-117:slot?-80:-149,pump?-612:long?-827:slot?-158:-650);flashLight.position.copy(flash.position);flash.visible=!cut&&tick<.067;
   flash.material.color.setHex(arc?0x5dbbff:dragon?0x62fdff:pump?0xb892ff:0xffffff);
   flashLight.color.setHex(arc?0x4885ff:dragon?0x54f9ff:pump?0xba8aff:0xff982f);
   flash.material.opacity=clamp(1-tick/.067);flash.scale.setScalar((pump?396:long?292:slot?122:225)*(1+tick*.6));flashLight.intensity=clamp(1-tick/.092)*600;
   tick+=dt;
   if(spent.visible){
     spent.velocity.y-=1900*dt;spent.position.addScaledVector(spent.velocity,dt);
     spent.rotateX(13*dt);spent.rotateZ(7*dt);
     if(spent.position.x>880||spent.position.y< -600||spent.position.z> -25)spent.visible=false;
   }
   for(let m of shards)if(m.visible){m.velocity.y-=1750*dt;m.position.addScaledVector(m.velocity,dt);m.rotation.x+=dt*17;m.rotation.z+=dt*24;if(m.position.x>720||m.position.z>-22)m.visible=false}
 }
 function reset(){
   tick=3;index=0;slot=0;lastSample=-1;rescue.visible=brace.visible=grips.visible=false;rig.visible=true;flash.visible=false;flashLight.intensity=0;
   spent.visible=hold.visible=false;wheelPhase=0;
   for(const m of shards)m.visible=false;
 }
 return {scene,camera,resize,update,fire,eject,reset,grips,climb,brace,mantle,muzzle:flash}
}



;
'use strict';
function createHUD(canvas,L,key=code=>code.replace(/^(Key|Digit)/,''),touch){
 const slots=n=>Array.from({length:n},(_,i)=>key('Digit'+(i+1))).join(' / ');
 const closeChart=(wheel=false)=>touch?'':(arena?'':slots(3)+(wheel?' 或滚轮':'')+'切层     ')+'松开 '+key('Tab')+' 关闭';
 let g=canvas.getContext('2d');
 const PI=Math.PI,TAU=2*PI;
 const white='#f5f8f8',accent='#ff924c',green='#75ffcf',red='#ff654f',soft='#c8d7df',shade='rgba(6,21,31,.79)';
 const {arena,yard,duel}=L;
 const teams=[
   {base:arena?.bases[0]??'黑室',name:'橙队',color:'#ffa253',fill:'#583420',progress:'#fc822d'},
   {base:arena?.bases[1]??'浮力',name:'蓝队',color:'#65c6ff',fill:'#123e65',progress:'#35acfa'}
 ];
 const clock=t=>[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':');
 const countdown=seconds=>(Math.ceil(seconds*10)/10).toFixed(1)+' s';
 let W,H,scale;
 // Rasterize the soft edge and the short direction arc at setup. First
 // damage should only composite two cached images, even on a cold driver.
 const tint=document.createElement('canvas'),arcMark=document.createElement('canvas');
 arcMark.width=288;arcMark.height=84;
 const stroke=arcMark.getContext('2d',{willReadFrequently:true});
 stroke.scale(3,3);stroke.translate(48,126);stroke.beginPath();
 stroke.arc(0,0,116,-1.94,-1.2);stroke.strokeStyle='#ff4829';stroke.lineWidth=7;stroke.stroke();
 function cacheTint(){
   const factor=640/Math.max(W,H);
   tint.width=Math.ceil(W*factor);tint.height=Math.ceil(H*factor);
   const ctx=tint.getContext('2d',{willReadFrequently:true});
   const x=tint.width/2,y=tint.height/2;
   const fade=ctx.createRadialGradient(x,y,y*.34,x,y,x*1.2);
   fade.addColorStop(0,'#e1280d00');fade.addColorStop(1,'#ea2502bb');
   ctx.fillStyle=fade;ctx.fillRect(0,0,tint.width,tint.height);
 }
 function resize(){
   const w=touch?.width??innerWidth,h=touch?.height??innerHeight;
   // Text and touch targets are native DOM on phones. Avoid clearing a
   // full high-DPI overlay just for the reticle and moving markers.
   const dpr=Math.min(devicePixelRatio,touch?touch.frames.overlayDpr:2,Math.max(1,Math.sqrt((touch?1000000:3600000)/w/h)));
   canvas.width=w*dpr;canvas.height=h*dpr;
   scale=touch?Math.min(1.1,Math.max(.55,Math.min(w/1075,h/562))):Math.max(.69,Math.min(w/1400,h/790,2));
   W=w/scale;H=h/scale;cacheTint();
   g.setTransform(dpr*scale,0,0,dpr*scale,0,0);
   // Let the compositor retain the edge shade instead of rasterizing
   // a full-screen gradient again on every HUD frame.
   canvas.style.backgroundImage='radial-gradient(circle '+Math.hypot(w,h)*.55+'px at center,transparent '+h*.29+'px,#00121f88)';
 }
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function outline(x,y,w,h,r){
   g.beginPath();
   if(g.roundRect)g.roundRect(x,y,w,h,r);
   else g.rect(x,y,w,h);
 }
 function plate(x,y,w,h,c=shade,r=6){
   outline(x,y,w,h,r);g.fillStyle=c;g.fill();
 }
 function text(t,x,y,size=16,c=white,align='left',cond=false,maxWidth){
   g.textAlign=align;g.textBaseline='middle';g.fillStyle=c;g.font=cond?'600 '+size+'px Cond,Arial':'bold '+size+'px "Microsoft YaHei",sans-serif';if(maxWidth)g.fillText(t,x,y,maxWidth);else g.fillText(t,x,y);
 }
 function path(pts,c,width=0){
   g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
   if(width){g.lineWidth=width;g.strokeStyle=c;g.stroke()}else{g.closePath();g.fillStyle=c;g.fill()}
 }
 function circle(x,y,r,c,width=0){
   g.beginPath();g.arc(x,y,r,0,TAU);if(!width){g.fillStyle=c;g.fill()}else{g.strokeStyle=c;g.lineWidth=width;g.stroke()}
 }
 const poolLabel='浮力·实验池';
 const plans=[null,
   {title:'广场与实验厅',mx:4.6,mz:-14,spanX:133,spanZ:99,
     labels:[['北广场',0,-53],['北阶花园',0,-37.4],['中庭',0,0],['南广场',0,25.4],
       ['浮力',-39.75,-38.3],['离心',-39,14],['蓝室',32.62,-42.593],['滑索',48.9,-36],['货运站',38,-17.5],
       ['黑室',38,-2],['南门',37,19],['东梯',52.6,8],['展厅',63.2,4.938],['接待厅',-19.4,11.993]],
     links:[[-33,-38],[-48.5,-33],[27,-39],[50,-37.5],[-56.4,17.2],[-22.5,8.52],[62.33,2.19],[30.4,2.6],[54,7]]},
   {title:'浮力与离心环廊',mx:0,mz:-8,spanX:125,spanZ:84,
     labels:[['浮力',-39,-31],[poolLabel,-34.8,-20.6],['爬梯',-24.3,-13.2],['货运廊',-31.85,-3.15],['离心',-40.745,14],
       ['西梯',-54.69,20.82],['东梯',-19.61,8],['蓝室',40,-29],['数据中心',47.35,-14.98],['楼梯',27,-39],['滑索',48.7,-37.4],['观察室',49.94,7.77]],
     links:[[-33,-38],[-48.5,-26],[27,-39],[50,-37.5],[-56.4,17.2],[-16.54,8.52],[54,7]]},
   {title:'总裁室与连廊',mx:10,mz:-14,spanX:102,spanZ:68,
     labels:[['总裁室',0,5],['西廊',-17,-16],['浮力',-26,-30],['爬梯',-26.5,-12.8],['楼梯',-33,-40],['东廊',22,1],['黑室',38.09,6.657],['东梯',54,6]],
     links:[[-33,-38],[30.4,6.5],[54,7]]}];
 const buildingIds={蓝室:'H1',浮力:'H2',离心:'H3',黑室:'H4'};
 const charts=new Map(),E=L.extra,coast=E.coast;
 const shoreFill={railway:'#786d52',westService:'#456e81',eastService:'#456e81',westShore:'#416477',eastShore:'#416477',waterfront:'#336b69',pier:'#2e6685',testStand:'#3c695c',launchPad:'#76583e'};
 if(E.north){
   Object.assign(plans[1],{title:'核心区与外围',mx:11.5,mz:-48.5,spanX:264,spanZ:178});
   plans[1].labels.push(['宿舍楼',-115,-71],['宿舍沙地',-51,-111],['中控楼',0,-117],
     ['跨河滑索',0,-71],['牢区沙地',37,-108],['二员',38,-89],['黄管',49.5,-70],
     ['东桥',70,-52.5],['工业区',115,-108],['打印室',131,-87],['吊装室',111,-58],['组装室',135,-55],['罐装区',128,4]);
   const links=E.stairs.filter(f=>f.group==='north').map(f=>[f.x,f.z]);
   plans[1].links.push(...links);
   Object.assign(plans[2],{title:'二层连廊与检修桥',mx:11.5,mz:-46,spanX:264,spanZ:172});
   plans[2].labels.push(['宿舍楼',-115,-71],['中控二楼',0,-116],['中控桥',0,-72],['滑索',8.73,-94],
     ['打印室',129,-86.5],['组装室',137,-56],['检修桥',128,-1.95]);
   plans[2].links.push(...links);
 }
 if(arena){
   plans.length=2;
   plans[1]={title:arena.name+'   /   '+arena.w+' × '+arena.d+' m',mx:0,mz:0,spanX:arena.w+4,spanZ:arena.d+4,links:[],rooms:L.footprint,
     edges:L.solids.filter(b=>!b.base),labels:duel?[['北庭',0,-10.12],['南庭',0,10.12],['日晷',0,0],['西廊',-8.25,1.04],['东廊',8.25,-1.04]]:[['北闸',8.5,-12.55],['南闸',-8.5,12.55],['吊区',0,0],['西栈道',-13.1,-10.2],['东栈道',13.1,10.2]]};
 }else{
 for(let level=1;level<=3;level++){
   const plan=plans[level],lo=[0,-10.59,-5.59,.01][level],hi=[0,-8.1,-2.8,1.9][level];
   plan.rooms=L.lab.footprint.filter(b=>b.level===level);
   plan.edges=L.lab.solids.filter(b=>{
     if(b.glazing)return false;
     const hatch=b.z>=-20&&b.z<=-14.5&&b.x>=-25.6&&b.x<=-19&&b.base>=-.23;
     if(level===3&&(b.x< -36.6||b.z> -28&&b.x< -23.2&&!hatch)||level===1&&b.z> -30.9&&!(b.x< -46&&b.z<=-29.9))return false;
     if(b.x< -46&&b.z>=-35.4&&b.kind==='step')return level===(b.z< -29.9?1:2);
     if(b.kind==='step')return b.h>[0,-11,-8.1,-2.8][level]&&b.h<=hi;
     const floor=level===2&&b.z> -28?-7.33:lo;
     return b.h>floor&&b.base<hi;
   });
   if(level===3){plan.rooms.push(...L.footprint);plan.edges.push(...L.solids)}
 }
 // H2 is one building. Carry its observation room, pool and stair outline
 // into the ground-floor overview without merging live floor markers.
 // H3 starts on the far side of the pool's south doorway.
 const first=plans[1],second=plans[2];
 const approach=first.rooms.filter(r=>r.x< -36);
 const stairEdges=first.edges.filter(b=>b.x< -36&&b.z< -32);
 first.rooms.push(...second.rooms.filter(r=>r.z> -32));
 first.edges.push(...second.edges.filter(b=>b.z> -28.2||(b.z> -29.9&&b.x< -46)||
   (b.kind==='wall'&&b.z> -31&&b.d>b.w)));
 second.rooms.unshift(...approach);
 second.edges.push(...stairEdges);
 first.labels.push([poolLabel,-34.8,-20.6],['货运廊',-31.85,-3.15]);
 second.labels.push(['大厅 1F',-41.28,-38.7]);
 if(coast){
   // Both charts use the same north-up projection, including when the
   // active floor changes halfway up a flight of stairs.
   const {left,right,top,bottom}=coast.bounds;
   const frame={mx:(right+left)*.5,mz:(bottom+top)*.5,spanX:right-left+12,spanZ:bottom-top+12};
   for(const plan of [first,second]){
     Object.assign(plan,frame);
     plan.links.push(...coast.paths);
   }
   // Draw the principal landmarks first. The last field sets the
   // minimum detail tier (preview, main map, large main map).
   const core=[['浮力',-37,-35],['离心',-35,16],['蓝室',32,-29],
     [poolLabel,-34.8,-21,1],['货运廊',-31.85,-3.15,1]];
   const at=(id,name,x,z,...tail)=>[name,...coast.areas.get(id).frame.point(x,z,...tail)];
   const pier=(...args)=>at('pier',...args),test=(...args)=>at('testStand',...args),
         pad=(...args)=>at('launchPad',...args),rail=(...args)=>at('railway',...args);
   Object.assign(first,{title:'全域总览',labels:[
     ['中控楼',0,-117],['宿舍楼',-115,-71],['二员',38,-89],['桥下滑索',0,-71],
     ['西大门',-100.5,-22],['工业区',112,-131],['罐装区',128,6],
     ...core,['黑室',34.3,9.1],['中心花园',8,54],rail('东区吊桥',0,-37),pier('码头',-63,54),
     pad('发射区',-25,127),test('水平试车间',72,77),test('丢包点',42,77),
     ['总裁室',0,0,1],['北广场',0,-52,1],['南广场',2,25,1],
     ['北货场',140,-123,1],['打印室',131,-86,1],['组装室',137,-54,1],['吊装室',108,-60,1],
     ['停车场',-134,-99,1],['停机坪',-93,-1,1],pier('驳船',-91,51,1),
     rail('桥下通道',.8,29,1),rail('断桥',0,coast.breakAt,1),pad('燃料场',5,120,1),
     ['一员',-64,-72,1],['黄管',49,-70,2],['货运站',38,-17.5,2],
     ['宿舍沙地',-51,-111,1],['牢区沙地',37,-108,1],
     ['东环路',65,-20,1],['西环路',-64,16,1],['检查场',-137,-24,1],['北阶花园',0,-37,2],['展厅',63,4,2],['接待厅',-19,12,2]
   ]});
   Object.assign(second,{title:'连廊与高架轨道',labels:[
     pad('发射台',-21,126),pier('码头·观景廊',-65,55.5),pier('候船廊',-26,70,1),test('试车控制室',70,86),
     ...core,['黑室·观察室',50,6],['中控桥',0,-72],['宿舍楼',-115,-71],
     ['中控二楼',0,-116],['打印室',129,-86.5],['组装室',137,-56],['检修桥',128,-2],
     rail('东区吊桥',0,-37),rail('发射轨道',0,23),rail('断桥',0,coast.breakAt,1),
     pad('指挥舱',-18,136,1),pad('整备库',-31,116,1),['数据中心',48,-15,1],
     ['滑索',E.north.cable.x,(E.north.cable.n+E.north.cable.s)/2,1],
     ['跨海滑索',(coast.cable.x+coast.cable.u)/2-8,(coast.cable.z+coast.cable.v)/2,1]
   ]});
 }
 // Ground-level entrances and outdoor links share a common north-up plan.
 for(const r of L.east.rooms)plans[r.level===2?1:3].rooms.push(r);
 plans[3].rooms.push({x:30.35,z:5.9,w:2.7,d:4.2});
 plans[3].edges.push(...L.east.solids.filter(b=>b.x<28||b.z>=8&&b.h>0||b.z>=3.8&&b.x<=31.8));
 plans[1].edges.push(...L.east.solids.filter(b=>b.x>=28&&b.z<=8&&b.base< -1.75));
 let westSpur;
 for(const r of E.floors){
   if(r.group==='coast'){
     const crossLevel=r.area==='railway'&&r.style==='grade'&&r.closed;
     if(r.style==='coastStep'||crossLevel){first.rooms.push(r);second.rooms.push(r)}
     else plans[r.story||1].rooms.push(r);
     // The west spur runs level into H3's freight hall, but its local
     // story changes at the door. Keep the same slab on both charts.
     if(r.area==='westShore'&&r.r===-54&&r.n< -2&&r.s> -2){westSpur=r;second.rooms.push(r)}
     continue;
   }
   // The curved approach rises from the tank apron onto the bridge.
   // Both maps need the entire road, including the high landing and bend.
   if(r.style==='canalRoad'){first.rooms.push(r);second.rooms.push(r);continue}
   const n=E.level(r.group,r.x,r.z,r.h+r.rise/2);
   plans[n].rooms.push(r);
   if(n===2&&r.group==='spin'&&r.style==='freight')first.rooms.push(r);
   if(r.rise&&(r.style==='stair'||r.style==='foyer'||r.style==='northStep')){
     const a=E.level(r.group,r.x,r.z,r.h),b=E.level(r.group,r.x,r.z,r.h+r.rise);
     if(a!==n)plans[a].rooms.push(r);
     if(b!==n&&b!==a)plans[b].rooms.push(r);
   }
 }
 for(const b of E.solids){
   if(b.glazing||b.kind==='deck'||b.kind==='beam'||b.style==='shutter')continue;
   if(b.group==='coast'){
     // Use the floor under a solid, not the level at its centre. A rail
     // can straddle two decks. The flight already includes its banisters.
     if(b.kind==='step'||b.style==='banister'||b.style==='stairFoot')continue;
     let low=false,high=false;
     for(const f of coast.areas.get(b.area).floors){
       if(f.rise||b.x2<f.l-.08||b.x1>f.r+.08||b.z2<f.n-.08||b.z1>f.s+.08||
          b.h<=f.h+.04||b.base>=f.h+2.1)continue;
       if(f.story===2)high=true;else low=true;
     }
     if(low)first.edges.push(b);
     const spurRail=westSpur&&b.area===westSpur.area&&b.rail&&b.x2>=westSpur.r&&b.x1<=westSpur.l&&b.z>=westSpur.n&&b.z<=westSpur.s;
     if(high||spurRail)second.edges.push(b);
     continue;
   }
   const n=E.level(b.group,b.x,b.z,b.base),top=E.level(b.group,b.x,b.z,b.h-.05);
   plans[n].edges.push(b);
   if(n===2&&b.group==='spin'&&b.z<2&&b.base< -5.44)first.edges.push(b);
   if(b.kind==='wall'&&n!==top&&!(b.group==='north'&&b.style==='perimeter'))for(let i=n+1;i<=top;i++)plans[i].edges.push(b);
 }
 }
 // Keep nine metres outside the radar on all devices. This lets the
 // terrain slide with the player; markers and supplies still update live.
 const margin=arena?0:9;
 for(const plan of plans.slice(1)){
   const boxes=plan.rooms.map(r=>({...r,x1:r.l??(r.x-r.w/2),x2:r.r??(r.x+r.w/2),z1:r.n??(r.z-r.d/2),z2:r.s??(r.z+r.d/2)}));
   plan.roomsAt=indexFootprints(boxes,18.5+margin,8);
   plan.edgesAt=indexFootprints(plan.edges,18.5+margin,8);
 }
 function onFloor(b){
   if(b.roof)return 1;
   const level=L.levelAt(b.x,b.z,b.y);
   return level===2&&L.east.inside(b.x,b.z)&&!E.section(b.x,b.z,b.y)?1:level;
 }
 function soloMapSize(){
   const tall=!arena&&H>W*.97,ratio=tall?.64:arena?1:1.53;
   const h=Math.min(tall?965:645,H-142,touch?(W-2*touch.mapEdge/scale-10)/ratio:tall?(W-42)/ratio:W*.6);
   return {w:ratio*h+10,h};
 }
 function matchMapSize(){
   const portrait=H>W*.97;
   return {portrait,w:portrait?696:848,h:portrait?(coast?936:456):554};
 }
 function prepareMap(a){
   const {w,h}=a.pvp?matchMapSize():soloMapSize();
   // Each floor can be the main chart or one of the two smaller panels.
   // Rasterize both sizes outside combat, never on the first wheel event.
   if(arena)floorPanels(a,0,0,w,h,true);
   else for(const mapFloor of [1,2,3])floorPanels({...a,mapFloor},0,0,w,h,true);
 }
 function floorPanels(a,x,y,w,h,preparing=false){
   if(arena){map(a,x,y,w,h,true,1,false,preparing);return}
   const main=a.mapFloor||onFloor(a.p),other=[1,2,3].filter(i=>i!==main);
   if(h>w){
     // Use the free vertical space on narrow phones. Keep the two
     // smaller panes below the main map, clear of the floor controls.
     const top=(h-9)*.70,preview=h-top-9,split=(w-9)/2;
     map(a,x,y,w,top,true,main,false,preparing);
     map(a,x,y+top+9,split,preview,true,other[0],true,preparing);
     map(a,x+split+9,y+top+9,split,preview,true,other[1],true,preparing);
     return;
   }
   const left=w*.63,right=w-left-9,half=(h-9)/2;
   map(a,x,y,left,h,true,main,false,preparing);
   map(a,x+left+9,y,right,half,true,other[0],true,preparing);
   map(a,x+left+9,y+half+9,right,half,true,other[1],true,preparing);
 }
 const labelInk={'码头':'#a0e7ff','候船廊':'#a0e7ff','驳船':'#a0e7ff','码头·观景廊':'#a0e7ff','发射区':'#ffce92','发射台':'#ffce92',
   '水平试车间':'#acffce','试车控制室':'#acffce','丢包点':'#ffe271','西大门':'#a9e8ff',
   '中心花园':'#99ffe0','东区吊桥':'#ffdb90','断桥':'#ffda87','发射轨道':'#ffda87','桥下通道':'#ffdc9c','跨海滑索':'#ffd16b',[poolLabel]:'#adf4ff','货运廊':'#b1ffed'};
 function shoreLabels(plan,X,Z,k,w,h,header,secondary,cache){
   const placed=[],tier=secondary?0:k>=1.8&&!touch?2:1,compact=!secondary&&k<1.85;
   // On a small phone the H2 pool and the lobby are closer than a
   // label's height. Use one name at the pool on 2F, keep H2 on 1F.
   const smallPool=!secondary&&k<1.32;
   const gates=secondary?[]:plan.links.map(([x,z])=>[X(x),Z(z)]);
   if(!secondary&&plan===plans[2])gates.push([X(L.lab.ladder.x),Z(L.lab.ladder.z)]);
   const atGate=(x,y,w,r)=>gates.some(([u,v])=>Math.abs(u-x)<w+3&&Math.abs(v-y)<r+3);
   // Keep the turquoise through-route visible alongside its labels.
   // Compact panels carry only district names, never the room list.
   for(const [label,u,v,detail=0] of plan.labels){
     if(detail>tier)continue;
     if(smallPool&&(plan===plans[2]?label==='浮力':label===poolLabel))continue;
     const name=secondary&&k<.9&&label==='水平试车间'?'试车间':label;
     const size=secondary?(touch?11:10):detail?(touch&&!smallPool?13:11):(touch&&!smallPool?15:13);
     const rightOf=name==='货运廊'?-39.86:name===poolLabel?-44.62:name==='浮力'?-48.35:null;
     g.font='bold '+size+'px "Microsoft YaHei",sans-serif';
     const pad=secondary||k<1.32?2:4,half=Math.ceil(g.measureText(name).width*.5)+pad,r=size*.5+(secondary?2:3);
     // Put narrow links beside their names. On small screens a three-
     // character plate is wider than the whole H2–H3 transfer corridor.
     let left=rightOf==null?3:X(rightOf)+2,right=w-3,ax=X(u),base=Z(v),minY=header+2+r,maxY=h-2-r;
     if(name==='桥下滑索'||name==='中控桥')right=X(-2.4)-1;
     if(!secondary){
       if(name==='滑索')left=X(8.55)+3;
       if(compact){
         if(name==='货运廊'){ax=X(-51.6);left=3;right=X(-51.6)-3;maxY=base=Z(-3.7)-r-2}
         if(name==='北广场')base=Z(-58.2)+r+4;
         if(name==='数据中心'||name==='货运站')left=X(54)+3;
         if(name==='检修桥'||name==='罐装区')base-=r;
         if(plan===plans[2]&&name==='浮力')base=Z(-43);
         if(plan===plans[2]&&name===poolLabel)base=Z(L.lab.ladder.z)-r-4;
         if(smallPool&&name===poolLabel){
           left=3;right=X(-50.3)-2;
           base=Z(v)-r*.8;
         }
         if(name==='黑室·观察室')base+=r;
       }
     }
     const x0=Math.max(half+left,Math.min(right-half,ax));
     if(x0+half>right+.01)continue;
     const gallery=!secondary&&(name==='试车控制室'||name==='码头·观景廊');
     const offsets=gallery?[-2.4,-1.8,0]:[0,-.42,.42,-.8,.8,-1.45,1.45,-2.36,2.36,-3.1,3.1];
     // The broad garden stairs sit on the old label anchor. On phones,
     // search the nearby water for a free plate before dropping a landmark.
     if(!detail&&compact)offsets.push(-3.75,3.75,-4.35,4.35,-5.1,5.1);
     // Keep labels near their anchors even when a small chart has to fit
     // a district, a ramp and the icon for a stairway within a few pixels.
     let home,weight=Infinity;
     for(const sx of (compact?[0,-1,1,-2,2,-3,3,-4,4,-5,5,-6,6]:[0,-.75,.75])){
       if(Math.abs(sx)>=weight)break;
       const x=x0+sx*r;
       if(x-half<left||x+half>right)continue;
       for(const offset of offsets){
         const y=base+offset*r;
         if(y<minY||y>maxY||placed.some(b=>Math.abs(b.x-x)<b.half+half+2&&Math.abs(b.y-y)<b.r+r+2))continue;
         if(atGate(x,y,half,r))continue;
         const score=Math.abs(sx)+(gallery?0:Math.abs(offset));
         if(score<weight){home={x,y};weight=score}
         if(weight<=Math.abs(sx))break;
       }
     }
     if(!home)continue;
     const color=labelInk[name]||(v< -60?(name.includes('沙地')?'#ffcf92':'#a4f4eb'):detail?'#dbecf4':white);
     placed.push({...home,half,r,left,right,minY,maxY,name,size,color,ax,ay:Z(v)});
     if(secondary){
       plate(home.x-half,home.y-r,2*half,2*r,'#061522eb',2);
       text(name,home.x,home.y+.35,size,color,'center');
     }
   }
   if(!secondary&&k>1){
     // The open water south of the test stand is clear on both floors.
     const end=X(123),start=end-20*k,y=Z(188);
     path([[start,y-4],[start,y],[end,y],[end,y-4]],soft,1.3);
     text('20 m',(end+start)/2,y-11,12,soft,'center');
     path([[start-20,y-14],[start-15,y-1],[start-20,y-4],[start-25,y-1]],white);
     text('N',start-20,y-21,13,white,'center',true);
   }
   if(secondary)return;
   // The primary map can move a label aside when an operator walks
   // through it. Cache the glyphs once, in a strip only as wide as
   // the longest caption. Alternate positions cannot cover other homes.
   const strip=document.createElement('canvas'),target=g;
   strip.width=Math.max(1,...placed.map(b=>4*b.half));
   strip.height=placed.reduce((n,b)=>n+4*b.r+4,0);
   g=strip.getContext('2d');g.scale(2,2);
   let row=0;
   for(const b of placed){
     const {x,y,half,r,left,right,name,size,color}=b;
     b.row=row;b.options=[];
     plate(0,row,2*half,2*r,'#061522eb',3);
     text(name,half,row+r+.35,size,color,'center');
     row+=2*r+2;
     for(const dy of [0,-.7*r,.7*r,-1.5*r,1.5*r,-1.85*r,1.85*r,-2.4*r,2.4*r])for(const dx of [0,-r,r,-2.4*r,2.4*r]){
       const u=x+dx,v=y+dy;
       if(Math.abs(dx)+Math.abs(dy)>r*3)continue;
       if(u-half<left-.01||u+half>right+.01||v<b.minY||v>b.maxY)continue;
       if(placed.some(t=>b!==t&&Math.abs(t.x-u)<t.half+half+2&&Math.abs(t.y-v)<t.r+r+2))continue;
       const cost=Math.abs(dx)+Math.abs(dy);
       if(atGate(u,v,half,r))continue;
       b.options.push({x:u,y:v,cost});
     }
     b.options.sort((a,b)=>a.cost-b.cost);
   }
   g=target;cache.signs={strip,placed,pins:[]};
 }
 function placeSigns({strip,placed,pins}){
   for(let i=0;i<placed.length;i++){
     const b=placed[i],{half,r}=b;
     let best=Infinity;
     for(const pt of b.options){
       const {x,y}=pt;
       let cost=pt.cost;
       if(cost>=best)break;
       for(let j=0;j<i;j++){
         const p=placed[j];
         if(Math.abs(p.u-x)<p.half+half+2&&Math.abs(p.v-y)<p.r+r+2){cost=Infinity;break}
       }
       if(cost>=best)continue;
       for(let j=0;j<pins.length;j+=3){
         const rad=pins[j+2];
         if(Math.abs(pins[j]-x)<half+rad&&Math.abs(pins[j+1]-y)<r+rad)cost+=rad*18;
       }
       if(cost<best){b.u=x;b.v=y;best=cost}
     }
     if(Math.abs(b.u-b.ax)>half+2||Math.abs(b.v-b.ay)>r+2){
       path([[b.ax,b.ay],[b.u,b.v]],'#051622ec',2.5);
       path([[b.ax,b.ay],[b.u,b.v]],b.color,1);
       if(b.name==='丢包点'){
         circle(b.ax,b.ay,4.5,'#19232b');
         circle(b.ax,b.ay,3,b.color,1.7);
       }
     }
   }
   for(const b of placed)g.drawImage(strip,0,2*b.row,4*b.half,4*b.r,b.u-b.half,b.v-b.r,2*b.half,2*b.r);
 }
 function map(a,x,y,w,h,expanded,level=onFloor(a.p),secondary=false,preparing=false){
   const {p,bots,st,pvp}=a,plan=plans[level],here=level===onFloor(p);
   const own=pvp?teams[pvp.team]:null,tone=own?.color??accent;
   const header=expanded?(w<200?24:31):0,k=expanded?Math.min(w/plan.spanX,(h-header)/plan.spanZ):w/(arena?Math.max(arena.d,arena.w)+3:37);
   const full=coast&&level<=2,icon=full&&expanded?Math.max(.42,Math.min(.88,k*.42)):1;
   const mx=expanded||arena?plan.mx:p.x,mz=expanded||arena?plan.mz:p.z;
   const X=x=>(x-mx)*k+w/2,Z=z=>(z-mz)*k+(h+header)/2;
   function footprint(r,color,min=.25,extra=.32){
     if(r.outline){
       g.beginPath();
       for(let i=0;i<r.outline.length;i++){
         const [x,z]=r.outline[i];
         if(i)g.lineTo(X(x),Z(z));else g.moveTo(X(x),Z(z));
       }
       g.closePath();g.fillStyle=color;g.fill();
       g.strokeStyle=color;g.lineWidth=.48;g.stroke();
       return;
     }
     const width=Math.max(min,r.w*k+extra),depth=Math.max(min,r.d*k+extra);
     if(!r.orient){rect(X(r.x)-width/2,Z(r.z)-depth/2,width,depth,color);return}
     g.save();g.translate(X(r.x),Z(r.z));
     const {c,s}=r.orient;g.transform(c,-s,s,c,0,0);
     rect(-width/2,-depth/2,width,depth,color);
     g.restore();
   }
   if(!preparing){
     g.save();g.translate(x,y);g.shadowBlur=0;
     rect(0,0,w,h,expanded?'#081623f7':shade);
     g.save();g.beginPath();g.rect(0,header,w,h-header);g.clip();
   }
   // Only the terrain and captions are cached. Player and teammate
   // markers, counts and supplies remain live while the map is open.
   // The arena always fits the radar. Cache that fixed terrain separately
   // from the expanded plan, even on a narrow screen.
   const border=expanded?0:margin*k;
   const liveContext=g,fixed=expanded||arena||border>0,chartKey=expanded?level*2+(secondary?1:0):-level;
   let cached=fixed&&charts.get(chartKey);
   if(!cached||cached.w!==w||cached.h!==h||border&&(Math.abs(mx-cached.x)>8||Math.abs(mz-cached.z)>8)){
     if(fixed){
       const sheet=cached?.sheet||document.createElement('canvas');
       const sw=w+2*border,sh=h+2*border;
       sheet.width=Math.ceil(sw*1.65);sheet.height=Math.ceil(sh*1.65);
       g=sheet.getContext('2d');g.scale(sheet.width/sw,sheet.height/sh);
       cached={sheet,w,h,x:mx,z:mz};charts.set(chartKey,cached);
     }
     terrain(w+2*border,h+2*border);
     g=liveContext;
   }
   if(preparing)return;
   if(fixed)g.drawImage(cached.sheet,(cached.x-mx)*k-border,(cached.z-mz)*k-border,w+2*border,h+2*border);
   function terrain(w,h){
   const X=x=>(x-mx)*k+w/2,Z=z=>(z-mz)*k+(h+header)/2;
   // Mark the channel before drawing the terraces and the upper walkway.
   if(E.north&&level<=2)rect(X(-83),Z(-82),137*k,22*k,'#103a48');
   if(full&&level===2&&(expanded||mz>12||mx< -44)){
     // Muted ground footprints locate the independent upper decks,
     // without putting ground obstacles or ground markers on this floor.
     for(const r of expanded?plans[1].rooms:plans[1].roomsAt(mx,mz)){
       if(expanded||r.group==='coast')footprint(r,'#152a38');
     }
   }
   for(let r of expanded?plan.rooms:plan.roomsAt(mx,mz)){
     const x1=X(r.x-r.w/2),z1=Z(r.z-r.d/2);
     if(!expanded&&(r.orient?X(r.l)>w||Z(r.n)>h||X(r.r)<0||Z(r.s)<0:x1>w||z1>h||x1+r.w*k<0||z1+r.d*k<0))continue;
     if(r.style==='canalRoad'){
       footprint(r,r.rise?'#886e41':r.h<-6?'#42676e':'#786d52');
       continue;
     }
     if(r.group==='coast'){
       const stairs=r.style==='coastStep';
       footprint(r,stairs?'#a57535':shoreFill[r.area]);
       if(stairs&&!expanded){
         const d=(r.axis==='z'?PI/2:0)-(r.orient?Math.atan2(r.orient.s,r.orient.c):0);
         g.save();g.translate(X(r.x),Z(r.z));g.rotate(d+(r.rise<0?PI:0));
         for(const j of [-4,2])path([[j-1,-3.6],[j+2,0],[j-1,3.6]],'#fff0b1',1.5);
         g.restore();
       }
       continue;
     }
     const outdoor=r.group==='road'||r.group==='court'||r.group==='south'&&r.z>15;
     const building=r.group==='lab'?(r.style==='water'?'#1b8199':'#365f89'):r.group==='north'?({pipes:'#ac8024',sand:'#947453',boarding:'#916f51',track:'#547d90',gallery:'#836450',pavers:'#685f58',industrial:'#396c70',works:'#626679',tankPad:'#39686f',tankWalk:'#369d9b'})[r.style]||'#526677':r.group==='spin'?'#3a6478':r.group==='blue'?'#335780':
       L.east.inside(r.x,r.z)||r.group==='fold'?'#346361':r.group==='court'&&Math.abs(r.z)<=16?'#546875':
       outdoor?'#42606b':'#455c70';
     rect(x1,z1,r.w*k+.32,r.d*k+.32,r.style==='ring'?'#546d7e':r.style==='pit'&&!r.rise?'#1b3656':
       r.rise&&r.style!=='grade'&&r.style!=='ramp'?'#987038':building);
   }
   if(full){
     // Draw the elevated line as a muted trace on 1F, keeping the
     // underpass and yard legible. The 2F plan shows the full deck.
     const tr=coast.track;
     const trackPoint=t=>[X(tr.X(0,t)),Z(tr.Z(0,t))];
     if(level===1){
       for(const r of plans[2].rooms)if(r.area==='eastShore'&&r.story===2)footprint(r,'#6c6452');
       // Keep the road beside the rails and the zig-zag service passage
       // distinct. Painting a single thick stroke here concealed both exits.
       for(const r of plans[2].rooms)if(r.area==='railway'&&r.story===2&&r.style!=='coastStep'&&
         (tr.V(r.x,r.z)<-20||tr.V(r.x,r.z)>60))footprint(r,'#6c6452');
       g.save();g.setLineDash([4*icon,3*icon]);path([trackPoint(-20),trackPoint(60)],'#ffda83bd',1.7*icon);g.restore();
     }else{
       path([[X(95.8),Z(4.97)],trackPoint(-61),trackPoint(150)],'#ffe195ab',1.68*icon);
       const fork=[[111.9,5],[111.4,9],[109.1,12.61],[104.18,12.54],tr.point(7.26,-61),tr.point(7.26,-27.6),tr.point(8.4,-14)];
       path(fork.map(([x,z])=>[X(x),Z(z)]),'#ffe195ab',1.25*icon);
     }
     const canal=[[99.5,-33],[99.5,-23],[98.2,-13],[94.6,-3],[94.6,5.8]];
     path(canal.map(([x,z])=>[X(x),Z(z)]),'#ffe195a6',1.25*icon);
     const cable=coast.cable;
     const ends=[[X(cable.x),Z(cable.z)],[X(cable.u),Z(cable.v)]];
     if(level===2||expanded){
       g.save();g.setLineDash([4*icon,2*icon]);
       path(ends,level===2?'#ffcf52':'#ffcf528f',1.85*icon);g.restore();
       for(const [x,z] of ends){circle(x,z,3.7*icon,'#142632');circle(x,z,2.6*icon,'#ffcc62')}
     }
   }
   const grid=full&&expanded?10:5;
   for(let j=full?-150:E.north&&level!==3?-135:-65;j<=(full?220:E.north&&level!==3?120:70);j+=grid){
     if(X(j)>=0&&X(j)<w)rect(X(j),0,1,h,'#ffffff0e');
     if(Z(j)>=0&&Z(j)<h)rect(0,Z(j),w,1,'#ffffff0e');
   }
   if(duel){
     for(const t of [-1,1])rect(X(-11.92),Z(t>0?9.8:-13.88),23.84*k,4.08*k,t>0?'#ff842940':'#27afff47');
     circle(X(0),Z(0),3.33*k,'#f8c785bb',expanded?2:1);circle(X(0),Z(0),1.87*k,'#9bcfc8ac',1);
   }
   if(yard)for(const b of yard.containers)if(!b.base&&b.open){
     rect(X(b.x-b.w/2),Z(b.z-b.d/2),b.w*k,b.d*k,'#1d404e');
     const x=X(b.x),z=Z(b.z);
     g.save();g.translate(x,z);if(b.axis)g.rotate(PI/2);
     const q=Math.min(5,k*.57);
     for(const t of [-1,1]){
       const tip=(b.len/2-.3)*k*t;
       path([[tip-t*q,-q],[tip,0],[tip-t*q,q]],'#80f1e1',expanded?2:1.1);
     }
     g.restore();
   }
   for(let b of expanded?plan.edges:plan.edgesAt(mx,mz)){
     if(b.kind==='beam'||b.kind==='deck'||b.group==='north'&&b.z===-60&&b.style==='pier'||b.kind==='planter'&&b.base>0||b.style==='h1array'||b.style==='h1dishes')continue;
     if(!expanded&&(X(b.x1)>w||Z(b.z1)>h||X(b.x2)<0||Z(b.z2)<0))continue;
     if(full&&expanded&&b.kind==='prop'&&Math.max(b.w,b.d)*k<1.5)continue;
     if(b.group==='coast'&&b.rail){
       const t=expanded?.65:1.15;
       footprint(b,'#b9ddeda0',t,0);continue;
     }
     if(b.kind==='step'){
       if(b.style==='ramp')continue;
       rect(X(b.x1),Z(b.z1),b.w<b.d?Math.max(.5,b.w*k*.47):b.w*k,b.w<b.d?b.d*k:Math.max(.5,b.d*k*.47),'#dfb870b0');continue;
     }
     const wall=b.kind==='wall'||b.kind==='link'&&b.h===4,c=wall?'#afbfca':!arena?'#92a3ac81':b.kind==='pallet'?'#d5974e':b.kind==='shell'?'#7ce3d5':b.kind==='truck'?'#efbc55':'#8ba2b5';
     if(b.kind==='pot'||b.kind==='statue'||b.detail==='reservoir'||b.group==='coast'&&b.rounding>=b.w*.49)circle(X(b.x),Z(b.z),b.w*k*.5,c);
     else if(b.orient||b.outline)footprint(b,c,(wall?1.5:1)*icon,0);
     else rect(X(b.x1),Z(b.z1),Math.max((wall?1.5:1)*icon,b.w*k),Math.max((wall?1.5:1)*icon,b.d*k),c);
   }
   // The same surveyed route is cached in both Tab and the moving radar.
   // Follow the west steps and the pool rim, then branch at the two doors.
   if(!arena&&level<=2&&X(-51)<w&&X(-39)>0&&Z(-42)<h&&Z(16)>0){
     const main=[[-48.35,-41.35],[-48.35,-23.34],[-44.62,-23.34],[-44.62,-10.51],
       [-39.86,-10.51],[-39.86,4.8]];
     const side=[[-39.86,-3.3],[-50.62,-3.3],[-50.62,4.8]];
     const width=Math.max(secondary&&full?1:1.5,Math.min(2.5,k*.55));
     g.save();g.lineCap='round';g.lineJoin='round';
     for(const [ink,weight] of [['#042634de',width+1.9*icon],['#6ff6dc',width]]){
       for(const leg of [main,side])path(leg.map(([u,v])=>[X(u),Z(v)]),ink,weight);
     }
     for(const [u,v] of [[-48.35,-29.9],[-39.86,-8],[-39.86,2],[-50.62,2]]){
       const r=Math.min(3.45,k*.87);
       rect(X(u)-r,Z(v)-.88,2*r,1.76,'#d5fff7');
     }
     g.restore();
     if(!expanded&&!full){
       const caption=(word,u,v,half=18)=>{
         const x=X(u),y=Z(v);
         plate(x-half,y-7,half*2,14,'#071824e0',2);
         text(word,x,y+.4,10.5,'#b5fff0','center',false,2*half-4);
       };
       caption('浮力',-39.75,-38.3);caption('离心',-39,14);
       // Keep the entire label visible from the west stair and east ladder.
       caption(poolLabel,-36.35,-19.5,6.1*k);
     }
   }
   if(level===1&&expanded&&!arena){
     // Mark the two walk-through portals below the executive floor.
     for(const [u,v,d] of [...(E.north?[[-48,-60,0],[-30,-60,0],[0,-60,0],[82,-97.5,1],[82,-86.7,1],[73,-52.5,1],[-46,29,0],[42,29,0],[68,24.5,1]]:[]),[0,-45,0],[0,18,0],[-24,25.9,1],[27,24.4,1]]){
       g.save();g.translate(X(u),Z(v));g.scale(icon,icon);g.rotate(d*PI*.5);
       for(const dir of [-1,1])path([[-3,dir*2],[0,dir*4],[3,dir*2]],'#8de1e7',1.55);
       g.restore();
     }
   }
   if(expanded)for(const [x,z] of plan.links){
     const u=X(x),v=Z(z);
     rect(u-4*icon,v-4*icon,8*icon,8*icon,'#ffb446');rect(u-2*icon,v-2*icon,4*icon,4*icon,'#1e2c36');
   }
   if(!arena&&level!==3){
     const u=X(E.rope.x),v=Z(E.rope.z);
     circle(u,v,expanded?3*icon:4,accent);
     if(!expanded){rect(u-1,v-3,2,6,shade);rect(u-3,v-1,6,2,shade)}
   }
   if(level<=2&&E.north){
     const cable=level===1?E.north.river:E.north.cable,u=X(cable.x),v=Z(cable.n),last=Z(cable.s);
     if(u>=-6&&u<w+6){
       if(cable.river){
         g.save();g.setLineDash([3.25*icon,1.7*icon]);
         path([[u,v],[u,last]],'#ffcf52',2*icon);g.restore();
       }else rect(u-icon,v,2*icon,last-v,'#ffcc62');
       for(const y of [v,last]){circle(u,y,3.55*icon,'#101e27');circle(u,y,2.4*icon,'#ffcc62')}
     }
   }
   if(level>=2){
     const u=X(L.lab.ladder.x),v=Z(L.lab.ladder.z);
     if(u>=-6&&u<=w+6&&v>=-7&&v<=h+7){
       const gold='#ffd470';
       g.save();g.translate(u,v);g.scale(icon,icon);g.translate(-u,-v);
       rect(u-5.5,v-7,11,14,'#17232b');
       for(const side of [-1,1])rect(u+side*3.3-.8,v-6,1.6,12,gold);
       for(let j=-1;j<=1;j++)rect(u-3.3,v+j*3.5-.64,6.6,1.28,gold);
       g.restore();
     }
   }
   if(expanded&&full)shoreLabels(plan,X,Z,k,w,h,header,secondary,cached);
   else if(expanded)for(let [name,u,v] of plan.labels){
     if(w<380&&['数据中心','楼梯','东梯','滑索','爬梯','西廊','东廊','北阶花园','南门'].includes(name))continue;
     const pool=name===poolLabel;
     if(secondary&&k<2.15&&['大厅 1F','货运廊',poolLabel].includes(name))continue;
     const font=pool?Math.min(12,Math.max(9,Math.floor(k*3.3))):k<3.35?10:14,id=k>=4.2&&buildingIds[name];
     const title=id?id+' '+name:pool&&level===1&&k>=3.9?name+' 2F':name;
     g.font='bold '+font+'px "Microsoft YaHei",sans-serif';
     const half=Math.ceil(g.measureText(title).width*.5)+4;
     const left=name==='货运廊'?X(-39.86)+3:pool?X(-44.62)+3:
       name==='大厅 1F'||name==='浮力'&&level!==3?X(-48.35)+2:3;
     const posX=Math.min(w-half-3,Math.max(half+left,X(u)));
     rect(posX-half,Z(v)-font*.77,2*half,font*1.54,'#081825ea');
     const color=pool?'#a4e7ff':v> -46&&u>=70?'#90ffe9':u>=70||name==='滑索'?'#ffc462':v< -60?(name.includes('沙地')?'#ffd190':'#98f6e9'):name==='南闸'||name==='南庭'?'#ffac68':name==='北闸'||name==='北庭'?'#79d3ff':name.endsWith('梯')?'#ffc462':name.includes('广场')||name==='中庭'||name==='北阶花园'?'#9fe2eb':white;
     text(title,posX,Z(v),font,color,'center');
   }
   }
   // The live layer tracks individual panes and gates across cached tiles.
   if(L.devices){
     if(!expanded)for(const b of L.devices.panes){
       if(!Number.isFinite(b.base)||Math.abs(mx-b.x)>22||Math.abs(mz-b.z)>22)continue;
       const story=b.group==='spin'?1:b.group==='blue'?b.sill< -2?1:2:2;
       if(level===story)footprint(b,'#91e6fb',1.5,0);
     }
     for(const gate of L.devices.gates){
       if(level!==(gate===coast?.drawbridge?2:1))continue;
       const ink=gate.unlocked?green:'#ffc34e';
       for(const d of gate.doors)footprint(d,ink,expanded?2:3,0);
       if(!expanded&&!gate.unlocked){
         const r=gate.reader||gate.doors[0],x=X(r.x)-(gate.reader?4:0),y=Z(r.z);
         rect(x-6,y-4.5,12,9,'#101f2b');rect(x-5,y-3.5,10,7,ink);rect(x-5,y-2,10,2,'#101f2b');
       }
     }
   }
   // Do not stamp a clipped waypoint on the edge of the moving radar,
   // or put a long sign underneath the player's direction arrow.
   if(full&&!expanded){
     // Text stays in the live viewport. Cached glyphs would scroll
     // behind the floor badge and north mark at the west crossing.
     const caption=(name,u,v,half=name.length*5.5+4,ink=labelInk[name]||white)=>{
       const x=X(u),y=Z(v);
       if(x<half+2||x>w-half-2||y<23||y>h-9||Math.abs(x-w/2)<half+9&&Math.abs(y-h/2)<17)return;
       plate(x-half,y-8,2*half,16,'#061522dd',2);
       text(name,x,y+.4,11,ink,'center',false,2*half-4);
     };
     if(p.x< -16&&p.x> -56&&p.z<32&&p.z> -57){
       caption('浮力',-39.75,-38.3,18,'#b5fff0');
       caption('离心',-39,14,18,'#b5fff0');
       caption(poolLabel,-36.35,-19.5,6.1*k);
     }
     if(p.z>12||p.x< -50)for(const [name,u,v] of plan.labels)if(v>=30||u<=-70)caption(name,u,v);
   }
   if(cached.signs){
     const pins=cached.signs.pins;pins.length=0;
     if(here&&!(pvp?.spawnIn>0))pins.push(X(p.x),Z(p.z),9);
     for(const b of st?.supplies??[])if(b.mesh.visible&&onFloor(b)===level)pins.push(X(b.x),Z(b.z),5*icon);
     for(const b of bots)if(b.hp>0&&onFloor(b)===level&&(!pvp||b.team===pvp.team||a.actions?.reveal&&a.hp))
       pins.push(X(b.x),Z(b.z),(b.roof?8:5)*icon);
     for(const b of a.allies||[])if(b.hp>0&&b!==a.follow&&onFloor(b)===level)pins.push(X(b.x),Z(b.z),6*icon);
     placeSigns(cached.signs);
   }
   if(here&&!(pvp?.spawnIn>0)){
     g.save();g.translate(X(p.x),Z(p.z));g.scale(icon,icon);g.rotate(p.angle);
     const grad=g.createRadialGradient(0,0,1,0,0,62),cone=pvp?tone:'#ffac4d';grad.addColorStop(0,cone+'88');grad.addColorStop(1,cone+'00');
     g.beginPath();g.moveTo(0,0);g.arc(0,0,62,-2.4,-.74);g.closePath();g.fillStyle=grad;g.fill();g.restore();
   }
   for(let b of st?.supplies??[])if(b.mesh.visible&&onFloor(b)===level){
     const x=X(b.x),y=Z(b.z),s=Math.max(icon,.6);
     rect(x-5*s,y-1.35*s,10*s,2.7*s,green);rect(x-1.35*s,y-5*s,2.7*s,10*s,green);
   }
   let live=0;
   for(let b of bots)if(b.hp>0&&onFloor(b)===level){
     const opponent=pvp&&b.team!==pvp.team;
     if(opponent&&(!a.actions?.reveal||!a.hp))continue;
     if(!opponent)++live;
     const x=X(b.x),y=Z(b.z);circle(x,y,expanded?6*icon:4,'#08131f');circle(x,y,expanded?4.7*icon:3.1,pvp&&!opponent?tone:red);
     if(b.roof){
       const u=expanded?8*icon:6;
       path([[x,y-u-2],[x+u,y+u-2],[x-u,y+u-2],[x,y-u-2]],'#ffbe76',Math.max(1,1.8*icon));
     }
     if(pvp&&b.shield>0)circle(x,y,expanded?7.2*icon:5.7,white,1.1);
     if(!pvp&&b.flash>.01)circle(x,y,11*icon,red,1.6);
   }
   for(const b of a.allies||[])if(b.hp>0&&b!==a.follow&&onFloor(b)===level){
     const x=X(b.x),y=Z(b.z);
     circle(x,y,6*icon,'#061322');circle(x,y,4.6*icon,'#53f4fc');
     if(expanded&&!(full&&secondary))text(b.name,x,y-13,12,'#90f6ff','center',false,78);
   }
   if(here&&!(pvp?.spawnIn>0)){
     g.save();g.translate(X(p.x),Z(p.z));g.scale(Math.max(.7,icon),Math.max(.7,icon));g.rotate(p.angle+(a.actions?.turn||0));
     path([[0,-10],[7,8],[0,5],[-7,8]],'#071116');path([[0,-8],[5.7,6.7],[0,4],[-5.7,6.7]],pvp?white:accent);g.restore();
   }
   g.restore();
   if(expanded){
     const title=plan.title,y=header*.52;
     rect(0,0,w,header,here?(own?.fill??'#413328'):'#162a39');rect(0,0,3,header,here?tone:soft);
     text(level+'F',w<200?7:13,y,w<200?14:18,here?tone:white,'left',true);
     text(title,w<200?30:44,y,w<200?11:14);
     if(here&&w>=270)text('当前位置',w-65,y,12,tone,'right');
     else if(full&&here&&w>=222)text('当前',w-59,y,12,tone,'right');
     if(w>=200){circle(w-38,y,3.8,pvp?tone:live?red:green);text(live,w-17,y,16,white,'center',true)}
   }else{
     rect(0,0,31,22,'#08131fbc');text(level+'F',16,11,15,tone,'center',true);
     rect(w-25,0,25,22,'#08131fbc');text('N',w-13,11,15,white,'center',true);
     const q=a.actions;
     if(a.hp&&q&&(q.spin||q.reveal||q.evade)){
       let x=w/2-10*(q.spin+q.reveal+q.evade);
       const badge=(letter,color)=>{rect(x,2,18,18,'#07131fe8');text(letter,x+9,11,14,color,'center',true);x+=20};
       if(q.spin)badge('M',q.lock?green:accent);
       if(q.reveal)badge('B','#ff697a');
       if(q.evade)badge('N','#7ceaff');
     }
   }
   if(expanded)for(let i of [0,w])for(let j of [0,h])path([[i+(i?-10:10),j],[i,j],[i,j+(j?-10:10)]],here?tone:white,1.6);
   g.restore();
 }
 function scoreStrip(v,cx,y,k=1){
   g.save();g.translate(cx,y);g.scale(k,k);g.shadowBlur=0;
   outline(-183,0,366,53,6);g.clip();
   rect(-51,0,102,53,'#07131ef2');
   text(clock(Math.max(0,Math.ceil(v.remaining))),0,18,25,v.remaining<=30?red:white,'center',true);
   text('目标 '+v.goal,0,40,13,soft,'center');
   for(let i=0;i<2;i++){
     const d=i?1:-1,team=teams[i],score=v.scores[i],own=v.team===i;
     rect(d*53,0,d*130,53,team.fill+'ec');
     rect(d*53,50,d*130,3,'#00000045');
     rect(d*53,50,d*130*Math.min(1,score/v.goal),3,team.progress);
     text(score,d*83,25,35,team.color,'center',true);
     text(team.base,d*143,25,18,white,'center');
     if(own)path([[d*143,6],[d*137,0],[d*149,0]],team.color);
   }
   g.restore();
 }
 // Match the 3D scan layer to the animated head, including when a
 // player is on a ladder or leaning. Off-screen arrows are bearing only.
 const scanLabels=[];
 function scanMarks(a,camera){
   const v=a.pvp,cx=W/2,cy=H/2;
   anchor||=camera.position.clone();
   scanLabels.length=0;
   g.save();g.shadowBlur=3;g.shadowColor='#170810';
   for(const b of a.bots){
     if(b.hp<=0||!b.actor.scanHead)continue;
     anchor.setFromMatrixPosition(b.actor.scanHead.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
     const range=anchor.length(),focal=cy*camera.projectionMatrix.elements[5],inFront=anchor.z<-.04;
     const ally=v&&v.team===b.team,ink=ally&&a.actions?.reveal?'#5dedff':'#ff3750';
     const point=(v?ally?'队友':'对手':b.pattern?.name||'守卫')+'  '+Math.round(range)+' m';
     const k=focal/Math.max(.04,-anchor.z);
     const px=anchor.x*k,py=-anchor.y*k;
     if(!inFront||Math.abs(px)>cx-8||Math.abs(py)>cy-8){
       const angle=inFront?Math.atan2(py,px):Math.atan2(-anchor.y,anchor.x||.001);
       const dx=Math.cos(angle),dy=Math.sin(angle),r=Math.min((cx-29)/Math.abs(dx),(cy-28)/Math.abs(dy));
       g.save();g.translate(cx+dx*r,cy+dy*r);g.rotate(angle);
       path([[9,0],[-4,-8],[-1,0],[-4,8]],ink);path([[-7,-6],[-4,0],[-7,6]],ally?'#92eeff':white,2);g.restore();
       continue;
     }
     const x=cx+px,y=cy+py,gap=Math.max(12,Math.min(.26*k,cy*.42));
     const left=Math.max(6,Math.min(W-92,x-43));
     let top=Math.max(6,Math.min(H-38,y-gap-30));
     for(let j=0;j<8&&scanLabels.some(q=>Math.abs(q.x-left)<88&&Math.abs(q.y-top)<23);j++)
       top=top>=30?top-24:Math.min(H-26,y+gap+15);
     if(!v&&(scanLabels.some(q=>Math.abs(q.x-left)<88&&Math.abs(q.y-top)<23)||b.role&&b.showRole&&b.actor.root.visible))continue;
     scanLabels.push({x:left,y:top});
     g.shadowBlur=2;
     g.beginPath();g.moveTo(left+43,top+18);g.lineTo(x,y-gap+1);g.strokeStyle='#ff969d';g.lineWidth=1.25;g.stroke();
     rect(left,top,86,20,ally&&a.actions?.reveal?'#082d3cea':'#4d0615ea');rect(left,top,3,20,ally?'#8ae7ff':ink);
     text(point,left+44,top+10,13,ally?'#baf3ff':white,'center',79);
     path([[x-5,y-gap],[x+5,y-gap],[x,y-gap+6]],ink);
     if(k<32){
       const sy=y+k*.55;
       for(const sign of [-1,1])path([[x+sign*6,sy-7],[x+sign*9,sy-7],[x+sign*9,sy+7],[x+sign*6,sy+7]],ink,1.8);
     }
   }
   g.restore();
 }
 function scanWarning(v,y){
   if(!(v.warning>0)||v.spawnIn>0)return;
   const x=W/2-116;
   g.save();g.shadowBlur=0;
   rect(x,y,232,34,'#520c1de8');rect(x,y,4,34,'#ff4155');
   for(let j=0;j<2;j++)circle(x+24,y+17,5+j*5,'#ff7e83',1.4);
   circle(x+24,y+17,2,white);
   text('你已被扫描',x+45,y+17,16,white);text(countdown(v.warning),x+216,y+16.5,20,'#ffb3b3','right',true);
   rect(x,y+32,232*Math.min(1,v.warning/4),2,'#ff5366');
   g.restore();
 }
 function formMeter(a){
   const y=H-156,active=formTime(a);
   plate(29,y,214,35);
   for(const [x,form,id,label] of [[35,-1,'KeyO','缩小'],[141,1,'KeyP','巨化']]){
     const cd=formWait(a,form),on=a.form===form&&active>0;
     const color=on?(form<0?'#72ecff':'#ffbd7f'):cd||a.form?soft:green;
     plate(x,y+7,26,21,on?color:'#9ad9ea2e',3);
     text(key(id),x+13,y+18,15,on?'#071b21':white,'center',true,24);
     text(label,x+32,y+18,14,cd&&!on?soft:white);
     if(cd>0){
       text((on?active.toFixed(1):Math.ceil(cd))+'s',x+97,y+17,16,color,'right',true,33);
       rect(x,y+33,97*(on?active/formSkill.duration:1-cd/formSkill.cooldown),2,color);
     }else if(!a.form)circle(x+89,y+18,2.5,color);
   }
   rect(135,y+9,1,17,'#aaccde42');
 }
 function scanMeter(v,narrow){
   const active=v.reveal>0,charged=v.scans>0;
   const color=active?'#ff5466':charged?'#72f6e2':'#a4cbe0';
   const y=narrow?95:97,x=W-215;
   g.save();g.shadowBlur=0;
   plate(x,y,186,41);
   plate(x+7,y+9,31,22,color,3);
   text(key('KeyG'),x+22.5,y+20.5,17,'#071b21','center',true,28);
   text(active?'扫描中':charged?'扫描  ×'+v.scans:'扫描充能',x+42,y+20,15,active||charged?white:soft);
   text(active?countdown(v.reveal):(charged?'+1  ':'')+Math.ceil(v.chargeIn)+' s',x+174,y+20,18,color,'right',true);
   rect(x+5,y+39,176*Math.max(0,Math.min(1,active?v.reveal/4:1-v.chargeIn/30)),2,color);
   g.restore();
 }
 function connection(v,yy=147){
   const net=v.network;if(!net||!net.total)return;
   const lost=performance.now()*.001-v.received>.85;
   const ms=net.ms,poor=lost||ms>=190,mid=ms>=95;
   const color=poor?'#ff8662':mid?'#ffd47c':'#7ee5ce';
   const x=W-215;
   const label=lost?'等待同步':({relay:'中继',mixed:'混合',checking:'测速中'})[net.mode]||'直连';
   const showMax=v.id===v.host&&net.total>1;
   g.save();g.shadowBlur=0;plate(x,yy,186,26);
   for(let j=0;j<3;j++){
     rect(x+11+j*5,yy+19-(5+4*j),3,5+4*j,j<(poor?1:mid?2:3)?color:'#576270');
   }
   text(label,x+32,yy+13,13,soft);
   if(!lost&&ms!=null){
     if(showMax)text('最高',x+87,yy+13,12,soft);
     text(Math.max(1,ms)+' ms',x+174,yy+12,16,color,'right',true);
   }else if(!lost)text('测速中',x+174,yy+13,12,soft,'right');
   g.restore();
 }
 function matchHUD(v,mw,headScale){
   const team=teams[v.team],narrow=W<865;
   const size=Math.min(1,Math.max(.65,(W-460)/380));
   scoreStrip(v,Math.max(W/2,mw+46+189*size),24,size);
   const x=narrow?29:W-215,y=narrow?mw+70:28,w=narrow?mw:186;
   plate(x,y,w,61);
   text('我方  ·  '+team.name,x+12,y+17,14,team.color);
   if(v.bigHead)text('大头 ×'+Number(headScale.toFixed(2)),x+w-10,y+17,13,green,'right',false,w-75);
   else if(!narrow)text(team.base,x+w-13,y+17,14,soft,'right');
   const n=narrow?13:15;
   text('击杀',x+12,y+42,n,soft);text(v.kills,x+w*.46,y+41,21,white,'right',true);
   text('阵亡',x+w*.55,y+42,n,soft);text(v.deaths,x+w-10,y+41,21,white,'right',true);
   if(v.spawnIn<=0){scanMeter(v,narrow);connection(v)}
   scanWarning(v,narrow?85:137);
   if(v.shield>0&&v.spawnIn<=0){
     const y=H-193;
     plate(29,y,214,30);
     path([[49,y+6],[57,y+9],[56,y+19],[49,y+24],[42,y+19],[41,y+9],[49,y+6]],green,1.8);
     text('复活保护',67,y+15,15,green);text(countdown(v.shield),228,y+15,18,white,'right',true);
   }
 }
 function standings(v,index,x,y,w,h){
   const team=teams[index],own=index===v.team;
   const rows=v.players.filter(p=>p.team===index).sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths);
   const nameX=x+18,kx=x+w-90,dx=x+w-34,hx=kx-64,stop=v.bigHead?hx-8:kx;
   rect(x,y,w,h,'#0b1b2af5');rect(x,y,w,50,team.fill);rect(x,y,4,50,team.color);
   text(team.name+'  ·  '+team.base,nameX,y+25,18,team.color);
   text(own?'我方':'对方',nameX+119,y+26,14,white);text(v.scores[index],x+w-21,y+25,29,white,'right',true);
   text('玩家   '+rows.length+'/4',nameX,y+70,14,soft);
   if(v.bigHead)text('头部倍率',hx,y+70,14,green,'center');
   text('击杀',kx,y+70,14,soft,'center');text('阵亡',dx,y+70,14,soft,'center');
   if(!rows.length)text('等待玩家加入',x+w/2,y+h*.61,15,soft,'center');
   const rh=(h-91)/4;
   rows.forEach((player,j)=>{
     const me=player.id===v.id,top=y+86+rh*j,mid=top+rh/2;
     if(me){rect(x+5,top,w-10,rh-2,team.fill);rect(x+5,top,3,rh-2,team.color)}
     else rect(x+5,top,w-10,rh-2,j%2?'#112739':'#152d40');
     const offset=me?30:0;
     if(me){rect(nameX-3,mid-11,23,22,team.color);text('我',nameX+8.5,mid,14,'#091625','center')}
     // Bound each name independently so long names never overlap the stats.
     g.save();g.beginPath();g.rect(nameX+offset,top,stop-nameX-offset-28,rh);g.clip();
     const chars=Array.from(player.name||'匿名玩家');
     g.font='bold 16px "Microsoft YaHei",sans-serif';
     const fit=stop-nameX-offset-29;
     let label=chars.join('');
     while(chars.length&&g.measureText(label).width>fit){chars.pop();label=chars.join('')+'…'}
     text(label,nameX+offset,mid,16,me?team.color:white);g.restore();
     if(v.bigHead)text('×'+Number(player.headScale.toFixed(2)),hx,mid,17,green,'center',true,60);
     text(player.kills,kx,mid,20,white,'center',true);text(player.deaths,dx,mid,20,soft,'center',true);
   });
 }
 function matchMap(a){
   const v=a.pvp,{portrait,w:mapWidth,h}=matchMapSize(),w=portrait?mapWidth:1220;
   const k=Math.min(1.12,(W-(touch?2*touch.mapEdge/scale:32))/w,(H-24)/(h+139+(portrait?256:0)));
   rect(0,0,W,H,'#030d14e8');
   g.save();g.translate(W/2-w*k/2,H/2-(h+(portrait?256:0))*k/2+14*k);g.scale(k,k);
   text(v.bigHead?'大头模式':'团队对抗',0,-41,22,white);scoreStrip(v,w/2,-68);
   text(closeChart(),w,-41,15,soft,'right');
   floorPanels(a,0,0,mapWidth,h);
   for(let i=0;i<2;i++){
     if(portrait)standings(v,i,i*(w/2+5),h+10,w/2-5,246);
     else standings(v,i,mapWidth+12,i*(h/2+5),w-mapWidth-12,h/2-5);
   }
   const y=h+(portrait?256:0)+27;
   path([[w/2-57,y-8],[w/2-51,y+6],[w/2-57,y+3],[w/2-63,y+6]],white);
   text('自己',w/2-42,y,16,white);
   circle(w/2+24,y,5,teams[v.team].color);text('队友',w/2+39,y,16,white);
   g.restore();
 }
 // Fixed vector art is rasterised once. The actual world is drawn only once
 // per frame and can change magnification without stretching the interface.
 // Only the reticle and optical falloff are drawn here. The gold rim,
 // hinge, dark glass and rangefinder are actual foreground geometry.
 const scope=document.createElement('canvas'),lensCtx=scope.getContext('2d');
 function prepareScope(){
   const q=lensCtx,R=620;
   scope.width=scope.height=2*R;q.translate(R,R);q.scale(R/460,R/460);
   const edge=q.createRadialGradient(0,0,0,0,0,460);
   for(const [t,c] of [[0,'#8297c000'],[.62,'#57608208'],[.8,'#10172b27'],[.89,'#06091062'],[.955,'#04060acc'],[1,'#020409ff']])edge.addColorStop(t,c);
   q.beginPath();q.arc(0,0,460,0,TAU);q.fillStyle=edge;q.fill();
   for(let k=0;k<4;k++){
     q.shadowColor='#e1faffcc';q.shadowBlur=2;q.fillStyle='#080b12';
     q.fillRect(-1,6,2,254);q.fillRect(-2.7,260,5.4,195);
     for(let j=1;j<=8;j++){
       const w=j%4?4:10;
       q.fillRect(-w,j*29-.8,w*2,1.6);
     }
     q.rotate(PI/2);
   }
 }
 prepareScope();
 function arcGlass(a,R,lens){
   const span=R*43/32,h=R,k=h*9/32;
   const stops=[[-span+k,-h],[span-k,-h],[span,-h+k],[span,h-k],[span-k,h],[-span+k,h],[-span,h-k],[-span,-h+k]];
   const shape=()=>{g.moveTo(...stops[0]);for(let j=1;j<stops.length;j++)g.lineTo(...stops[j]);g.closePath()};
   // The housing moves with the shoulder. Keep the point of impact at the
   // screen centre when leaning and keep the readouts level.
   g.save();g.globalAlpha=lens.open;g.rotate(lens.roll||0);
   g.beginPath();g.rect(-W,-H,W*2,H*2);shape();g.fillStyle='#030b1d66';g.fill('evenodd');
   g.beginPath();shape();g.clip();
   const edge=g.createRadialGradient(0,0,.59*h,0,0,1.48*h);
   edge.addColorStop(0,'#12346700');edge.addColorStop(.75,'#00518a17');edge.addColorStop(1,'#0c254567');
   rect(-span,-h,span*2,h*2,edge);
   const cool=Math.min(1,Math.max(0,(a.cooldown||0)/a.weapons[3].delay));
   // A pulse runs along the rails as the bolt cycles. Leave the
   // interior of the optic and the aim point clear throughout.
   const recoil=Math.max(0,1-(1-cool)*6.8);
   if(recoil){
     const pulse=g.createLinearGradient(-span,0,span,0);
     pulse.addColorStop(0,'#4aafff');
     pulse.addColorStop(.14,'#198eff00');
     pulse.addColorStop(.86,'#198eff00');
     pulse.addColorStop(1,'#4aafff');
     g.globalAlpha=lens.open*recoil*.7;
     rect(-span,-h,span*2,h*2,pulse);
     g.beginPath();shape();g.strokeStyle='#b5ffff';g.lineWidth=6;g.stroke();
     g.globalAlpha=lens.open;
   }
   for(let i=0;i<4;i++){
     g.save();g.scale(i%2?1:-1,i<2?1:-1);
     g.lineWidth=1.8;g.strokeStyle='#84efffa3';g.beginPath();
     g.moveTo(span-k*1.64,h-5);g.lineTo(span-k-3,h-5);g.lineTo(span-5,h-k-3);g.lineTo(span-5,h-k*1.49);g.stroke();
     g.restore();
   }
   g.restore();
   g.save();g.globalAlpha=lens.open;
   // A thin interrupted crosshair leaves a clear opening on both sides.
   for(const s of [-1,1]){
     g.save();g.scale(s,1);
     rect(h*.15,-1.58,h*.82,3.16,'#c2f8ff74');
     rect(h*.15,-.85,h*.76,1.7,'#041121ec');rect(h*.76,-1.7,h*.21,3.4,'#041121eb');
     rect(h*.77,-.4,h*.18,.8,'#9ee8ffb8');
     for(let j=1;j<6;j++){
       const y=j%2?4:7;
       rect(h*(.17+j*.096),-y/2,1.15,y,'#001021');
     }
     for(let j=0;j<6;j++)rect(h*1.16-12,-h*.16+8*j,11,3,j+.5<6*(1-cool)?'#8afaffcc':'#01142d78');
     g.restore();
   }
   rect(-1.5,h*.073,3,.51*h,'#d5f9ff6a');
   rect(-.73,h*.073,1.46,.51*h,'#061420f5');
   for(let j=1;j<=4;j++){const w=j%2?4:8;rect(-w,h*(.074+j*.096),2*w,1.35,'#0b1729')}
   if(lens.open>.85){
     const y=.76*h;
     plate(-81,y-13,162,26,'#061726d4',3);
     text(a.scopePower+'×',-43,y,16,'#b5fbff','center',true);
     rect(-7,y-6,1,12,'#4e93a7');
     text(a.beam?.hit?a.beam.range.toFixed(1)+' M':'— M',36,y,16,'#b5fbff','center',true,72);
   }
   g.restore();
 }
 function drawScope(a){
   const lens=a.opticView;
   if(!lens)return;
   const cx=W/2,cy=H/2,t=lens.open,R=lens.radius*H;
   g.save();g.translate(cx,cy);
   if(t>.001&&lens.arc)arcGlass(a,R,lens);
   else if(t>.001){
     g.globalAlpha=t;
     // Dim the periphery without covering the lens cap or side targets.
     g.fillStyle='#0307146e';g.beginPath();g.rect(-cx,-cy,W,H);g.moveTo(R*1.16,0);g.arc(0,0,R*1.16,0,TAU);g.fill('evenodd');
     g.drawImage(scope,-R,-R,2*R,2*R);
     if(t>.88){
       const y=-.735*R,w=Math.min(222,.80*R);
       plate(-w*.5,y-16,w,32,'#100e0def',4);
       text(a.scopePower+'×',-w*.23,y,18,'#ffcd7c','center',true);
       rect(0,y-7,1,14,'#846038');
       text(a.beam?.hit?a.beam.range.toFixed(1)+' M':'— M',w*.23,y,18,'#ffab75','center',true,w*.42);
     }
   }
   const beam=a.beam;
   if(beam){
     // The beam originates at the projected diode, or at the edge of
     // the visible glass when the gun is shouldered. No wall markers.
     const x=lens.u*W*(1-t)+R*.385*t,y=lens.v*H*(1-t)+R*.863*t;
     const u=beam.u*W,v=beam.v*H,spot=beam.hit||a.ads>.85;
     const strength=(.64+.36*a.ads)*lens.beamAlpha;
     g.globalAlpha=strength;
     if(Math.hypot(x-u,y-v)>2&&(!lens.arc||t<.99)){
       const line=g.createLinearGradient(x,y,u,v);
       if(lens.arc){
         line.addColorStop(0,'#62f9ff66');line.addColorStop(.37,'#339affae');line.addColorStop(1,spot?'#a4fdfff4':'#a4fdff00');
       }else{
         line.addColorStop(0,t>.80?'#a778f000':'#e8c5ffbc');
         line.addColorStop(.24,'#9c63f3aa');if(spot)line.addColorStop(.94,'#bf83ffdb');
         line.addColorStop(1,spot?'#efbdfffa':'#efbdff00');
       }
       if(lens.arc)g.globalAlpha*=1-t;
       g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
       if(spot){g.strokeStyle=lens.arc?'#1b96ef4d':t>.8?'#8635f42d':'#6f23e34f';g.lineWidth=3.8;g.stroke()}
       g.strokeStyle=line;g.lineWidth=1.75-.42*t;g.stroke();
     }
     g.save();g.translate(u,v);
     if(lens.arc&&spot){
       g.globalAlpha=Math.max(strength,t);
       const r=t>.65?2.18:2.4;
       circle(0,0,r*3.9,t>.65?'#ff40482d':'#46deff44');
       circle(0,0,r*1.53,'#041022cc');circle(0,0,r,t>.65?'#ff4453':'#40eaff');circle(0,0,r*.39,'#fff');
     }else if(beam.hit){
       const size=1.65+1.08*a.ads+.6*Math.max(0,1-beam.range/12);
       circle(0,0,size*4.5,'#9345ff18');circle(0,0,size*2.5,'#a23aff3b');
       circle(0,0,size*1.42,'#6726b6');circle(0,0,size,'#de82ff');
       circle(0,0,size*.49,'#fff8ff');
     }else if(spot)circle(0,0,1.45,'#f8eaff');
     g.restore();
   }
   if(a.zoomTip>0&&a.reload<0&&!a.swapT&&t<=.88){
     g.globalAlpha=Math.min(1,a.zoomTip*5);
     const label=a.zoom===1.25?'战术据枪  ·  1.25×':'瞄具倍率  ·  '+a.zoom+'×';
     const y=-H*.216;
     plate(-87,y-16,174,32,'#05101cda',5);
     text(label,0,y,15,white,'center');
   }
   g.restore();
 }
 // Small in-world tells are visible only in the current line of sight.
 let anchor;
 function squadMarks(a,camera){
   anchor||=camera.position.clone();
   const pos=camera.position,ink='#68f4ff';
   for(const b of a.allies){
     if(!b.hp||b===a.follow||!b.actor.root.visible||!b.actor.scanHead)continue;
     anchor.setFromMatrixPosition(b.actor.scanHead.matrixWorld);
     const dx=anchor.x-pos.x,dy=anchor.y-pos.y,dz=anchor.z-pos.z,d=Math.hypot(dx,dy,dz);
     anchor.y+=.32*(b.size||1);anchor.project(camera);
     if(d<.55||anchor.z>=1||anchor.z<0||Math.abs(anchor.x)>.95||Math.abs(anchor.y)>.92)continue;
     if(L.trace(pos.x,pos.y,pos.z,dx/d,dy/d,dz/d,d)<d-.04)continue;
     const x=Math.round((1+anchor.x)*W*.5),y=Math.round((1-anchor.y)*H*.5);
     const w=Math.min(112,Math.max(48,14*Array.from(b.name).length+14));
     if(Math.abs(x-W*.5)<w*.5+10&&Math.abs(y-H*.5)<37)continue;
     rect(x-w/2,y-29,w,20,'#05252fce');
     text(b.name,x,y-19,13,'#c3fbff','center',false,w-10);
     rect(x-w/2,y-9,w,2,'#081825');rect(x-w/2,y-9,w*b.hp/healthLimit(b,a.baseHp),2,ink);
     path([[x-5,y-6],[x+5,y-6],[x,y]],ink);
   }
 }
 function warnings(a,camera){
   anchor||=camera.position.clone();
   let count=0,lastX=-200,lastY=-200;
   const pos=camera.position;
   for(const b of a.bots){
     if(!b.showRole||b.hp<=0||!b.actor.root.visible)continue;
     const lift=.42*(b.low||0),size=b.size||1;
     anchor.set(b.x,b.y+(1.885-lift)*size,b.z).project(camera);
     if(anchor.z>=1||anchor.z<0||Math.abs(anchor.x)>.915||Math.abs(anchor.y)>.9)continue;
     const x=Math.round((1+anchor.x)*W*.5),y=Math.round((1-anchor.y)*H*.5)-22;
     if(y<56||y>H-112||Math.abs(x-lastX)<164&&Math.abs(y-lastY)<39)continue;
     const dx=b.x-pos.x,dy=b.y+(1.54-lift)*size-pos.y,dz=b.z-pos.z,d=Math.hypot(dx,dy,dz);
     if(L.trace(pos.x,pos.y,pos.z,dx/d,dy/d,dz/d,d)<d-.04)continue;
     const spec=b.pattern,wind=b.stage==='wind',active=b.stage==='act',rest=b.stage==='rest';
     const shield=b.role==='shield',down=shield&&b.reset>0;
     const title=b.stage==='roll'?'翻滚':wind?spec.cue:active?spec.act:down?'破盾':shield?spec.ready:rest?spec.recover:spec.ready;
     const color=wind||active?'#ff7143':down?'#ffd194':spec.color;
     const fraction=wind?b.progress:active?1-b.progress:down?1-b.reset/5.45:shield?b.field/spec.capacity:rest?b.progress:b.hp/b.maxHp;
     const w=shield?142:152;
     g.save();g.translate(x,y);g.globalAlpha=active||wind?1:.93;
     rect(-w/2,-13,w,26,'#09161ee0');
     rect(-w/2,-13,3,26,spec.color);
     if(active)rect(w/2-41,-13,41,26,'#a92e11');
     text(spec.name,-w/2+10,.25,14,white);
     const barrier=shield&&!down;
     if(barrier)path([[-17,-6],[-11,-8],[-5,-6],[-6,2],[-11,7],[-16,2],[-17,-6]],spec.color,1.3);
     else{rect(-21,-1,10,3,spec.color);rect(-17.5,-4.5,3,10,spec.color)}
     text(Math.ceil(barrier?b.field:b.hp),barrier?-1:-7,0,17,white,'left',true);
     text(title,w/2-8,.25,14,active?white:color,'right');
     rect(-w/2,12,w,2,'#0a151c');rect(-w/2,12,w*Math.max(0,fraction),2,color);
     path([[-4,17],[4,17],[0,21]],color);
     g.restore();
     lastX=x;lastY=y;
     if(++count===2)break;
   }
 }
 function drawShieldHit(a){
   const pane=a.visor,broken=a.brokeGuard,c=pane?'#ff9a42':'#64e0ff';
   const span=broken?.48:pane?.38:.30;
   const pulse=Math.max(0,1-(span-a.deflect)/.09);
   const r=13+4*pulse;
   g.save();g.globalAlpha=Math.min(1,a.deflect*10);
   g.lineCap='round';g.lineJoin='round';g.shadowBlur=0;
   // Keep the centre clear and reserve the X for a kill or a real head hit.
   if(!a.fatal&&a.headMark<=0){
     const edge=pane?[[-8,8-r-5],[0,-r-5],[8,8-r-5]]:[[r-8,-r],[r,-r],[r,8-r]];
     for(let i=0;i<4;i++){
       path(edge,'#06101be6',5);path(edge,c,2.65);
       g.rotate(PI/2);
     }
   }
   const label=(pane?'观察窗 ×'+(a.hard?mission.hardPatterns:mission.patterns).shield.visor:'盾面')+(broken?' · 破盾':'');
   const w=(pane?(a.hard?65:60):36)+(broken?24:0);
   g.translate(0,(a.headMark>0?-1:1)*(41+2*pulse));
   path([[-w+4,-12],[w+4,-12],[w-4,12],[-w-4,12]],'#07131dec');
   path([[-w+4,-12],[-w+7,-12],[-w-1,12],[-w-4,12]],c);
   g.save();g.translate(13-w,0);
   if(broken)path([[-6,-5],[0,-7],[-2,-1],[2,-1],[-1,6],[-5,3],[-6,-5],[0,-7],[6,-5],[5,3],[2,5]],c,1.65);
   else if(pane)path([[0,-6],[6,0],[0,6],[-6,0],[0,-6]],c,2);
   else path([[-6,-5],[0,-7],[6,-5],[5,3],[0,7],[-5,3],[-6,-5]],c,1.8);
   g.restore();
   text(label,10,0,15,pane?'#ffbe75':'#91edff','center',false,2*w-32);
   g.restore();
 }
 function burnEdges(t,remaining){
   const heat=1-(remaining>0?.83*(1-remaining/2):0);
   const y=H*(.79+.013*Math.sin(t*8));
   const fire=g.createLinearGradient(0,y,0,H);
   fire.addColorStop(0,'#ff541200');fire.addColorStop(.72,'#fa450539');fire.addColorStop(1,'#ff7b14b0');
   g.save();g.globalAlpha=heat;rect(0,y,W,H-y,fire);
   for(let j=0;j<48;j++){
     const age=(t*(.69+.21*Math.sin(j*37))+j*.619)%1;
     const x=(j*.3731%1)*W+25*age*Math.sin(3*t+j),h=(.13+.08*Math.sin(j*78))*H;
     g.globalAlpha=(1-age)*heat;
     rect(x,H-age*h,1.3+(j%3),3+(j%5),j%3?'#ffad3c':'#fff3b0');
   }
   g.restore();
 }
 // One ribbon per confirmed shell. Two targets get two world effects,
 // but the medals and the total always read as a single, short animation.
 function turbineMedal(a){
   const {age:t,bonus,chain,count}=a.award;
   const clamp=x=>Math.min(1,Math.max(0,x));
   const fade=clamp((1.65-t)*3.6);
   const left=W/2,warning=a.pvp?.warning>0;
   const small=touch?.83:Math.max(.68,Math.min(1.13,H/750));
   const top=touch?Math.max(touch.statusBottom(a.pvp,a.feed>0)/scale+(warning?48:6)+38*small,H*.18)
     :a.pvp?(W<865?128:172)+(warning?48:0):Math.max(109,H*.179);
   const title=bonus[0]||'消灭';
   function label(s,x,y,size,col,center=false){
     g.fillStyle=col;g.textAlign=center?'center':'left';g.textBaseline='middle';
     g.font='bold '+size+'px "Microsoft YaHei",sans-serif';
     g.lineJoin='round';g.lineWidth=2.8;g.strokeStyle='#211708b5';
     g.strokeText(s,x,y);g.fillText(s,x,y);
   }
   function glint(x,y,w,h,amount){
     g.save();g.globalAlpha*=amount;g.translate(x,y);g.scale(w,h);
     const r=g.createRadialGradient(0,0,0,0,0,1);
     r.addColorStop(0,'#fffff5');r.addColorStop(.23,'#ffdc72ac');r.addColorStop(1,'#ff8a0900');
     rect(-1,-1,2,2,r);g.restore();
   }
   function medal(x,k,name){
     g.save();g.translate(x,0);g.scale(k,k);
     const gold=g.createLinearGradient(-14,-34,8,34);
     for(const [at,c] of [[0,'#fff8c9'],[.29,'#e6b459'],[.48,'#fff5c8'],[.53,'#ab6924'],[.81,'#edbd6e'],[1,'#92551e']])gold.addColorStop(at,c);
     const shield=[[0,-32],[28,-28],[33,-17],[30,12],[21,22],[0,34],[-21,22],[-30,12],[-33,-17],[-28,-28]];
     for(let s=-1;s<=1;s+=2){
       g.save();g.scale(s,1);
       path([[22,-13],[51,-22],[47,-7],[42,-3],[41,4],[28,15],[20,10]],'#131316');
       path([[25,-10],[49,-19],[44,-9],[25,0]],gold);
       path([[25,3],[43,-5],[39,3],[25,11]],'#c98f43');
       g.restore();
     }
     g.save();g.scale(1.08,1.08);path(shield,'#110f13');g.restore();
     path(shield,gold);
     g.save();g.scale(.91,.9);path(shield,'#241d1d');g.restore();
     path([[-27,-22],[0,-26],[26,-22],[25,-7],[-25,8]],'#594538');
     path([[-21,12],[0,23],[21,12],[15,19],[0,27],[-15,19]],'#a46e37');
     if(name==='一枪秒了'){
       g.save();g.rotate(-.46);
       path([[-23,-4],[-3,-4],[-3,-8],[14,-8],[22,0],[14,8],[-3,8],[-3,4],[-23,4],[-12,0]],gold);
       rect(-7,-8,2.6,16,'#ffdb86');rect(10,-6,2,12,'#884d18');
       rect(-20,-8,9,1.5,'#ffe9a1');rect(-20,7,9,1.5,'#ffe9a1');g.restore();
     }else if(chain>1&&name===title){
       text('×'+chain,0,-2,31,'#ffe9a3','center',true,42);
     }else{
       circle(0,-1,16.5,'#ffe8a9',2.4);
       for(let j=0;j<4;j++){
         g.save();g.translate(0,-1);g.rotate(j*PI/2);rect(-1.15,12,2.3,11,'#fff7cd');g.restore();
       }
       circle(0,-6,4.6,'#ffe29d');path([[-8,8],[-6,0],[0,-2],[6,0],[8,8]],gold);
     }
     g.restore();
   }
   g.save();g.shadowBlur=0;g.globalAlpha=fade;
   g.translate(left,top);g.scale(small,small);
   const flash=clamp(1-t/.27),pop=1+.25*flash-.22*Math.sin(PI*clamp(t/.132));
   glint(0,0,103,57,.23+.61*flash);
   for(let j=1;j<bonus.length;j++){
     const f=clamp((t-.11*j)/.14);
     if(f>0)medal(f*(29+40*j),f*.54,bonus[j]);
   }
   medal(0,pop,title);
   glint(0,0,125,6,flash);glint(0,-1,31,31,flash);
   glint(-35+70*clamp(t/.49),-25,21,6,clamp(1-t/.67));
   label(title,0,51,17,'#fff2c5',true);g.restore();
   g.save();g.shadowBlur=0;g.globalAlpha=fade;
   g.translate(left+Math.min(W*.121,H*.177),H*.409);g.scale(small,small);
   g.translate(-18*flash,-9*t);
   glint(46,0,117,24,.09+.73*flash);
   label('+'+count,0,0,28,'#ffea82');
   label(a.pvp?'我方得分':'消灭',53,0,19,'#ffe985');
   for(let i=0;i<bonus.length;i++){
     const f=clamp((t-.052*(i+1))/.118);
     g.globalAlpha=f*fade;
     label(bonus[i],53+14*(1-f),23*(i+1),17,'#ffdb62');
   }
   g.restore();
 }
 function finishBadge(a){
   const {age:t,head,chain,kind}=a.skinMark,cold=kind==='frost',warning=a.pvp?.warning>0;
   const scope=a.skinMark.scoped;
   const top=touch?touch.statusBottom(a.pvp,false)/scale+(warning?45:0)+23:a.pvp?(W<865?106:143)+(warning?46:0):93;
   // While looking through the scope, keep the award outside its middle.
   const x=scope?W/2+Math.min(W*.30,H*.56):W/2;
   const y=scope?Math.max(top,H*.23):Math.max(top,H*.15);
   const c=cold?'#66fff2':'#82c3ff',glint=cold?'#e6ffff':'#e5f2ff',shadow=cold?'#155367':'#233b8c';
   const s=(touch?.88:1)*(1+.18*Math.sin(Math.min(1,t/.21)*PI));
   const label=(chain>1?chain+' 连杀':head?'精准消灭':'消灭')+'  +1';
   g.save();g.globalAlpha=Math.min(1,(1.32-t)*3.2);
   g.translate(x,y);g.scale(s,s);
   path([[-82,-15],[97,-15],[87,15],[-84,15]],'#061426e6');
   path([[-80,-15],[-75,-15],[-82,15],[-87,15]],c);
   rect(-75,13,157*(1-t/1.32),1.5,c);
   g.save();g.translate(-49,0);
   for(let i=0;i<6;i++){
     g.rotate(PI/3);
     path([[0,-25],[22,-12.5],[0,0]],i%2?c:glint);
     path([[0,-22],[19,-11],[0,0]],i%2?shadow:'#102844');
   }
   if(cold){
     for(let j=0;j<6;j++){
       g.rotate(PI/3);
       path([[0,0],[-2,-8],[0,-17],[2,-8]],glint);
       path([[0,-7],[-6,-11],[-2,-5],[0,-3],[2,-5],[6,-11]],c);
     }
   }else path([[1,-15],[11,-15],[2,-3],[9,-3],[-7,16],[-3,3],[-11,3]],glint);
   g.restore();text(label,30,-.2,17,glint,'center',false,98);
   g.restore();
 }
 function draw(a,camera){
   const {p,t,hp,kills,bots,zone,ads,reload,slot,weapons}=a;
   const gun=weapons[slot],z=L.zones[zone],cx=W/2,cy=H/2,clear=kills===bots.length,v=a.pvp;
   g.clearRect(0,0,W,H);
   const here=arena?z.name:p.climb?.rail?'黑室 · 检修梯':p.climb?'浮力 · 黄梯':zone===2&&p.z> -20?'浮力 · 连廊':z.name;
   if(touch)touch.update(a,zone===9?'黑室一楼':here,onFloor(p));
   if(v&&a.bigMap){matchMap(a);scanWarning(v,H-42);return}
   if(!arena&&a.bigMap){missionMap(a,here);return}
   g.save();
   if(camera&&a.party&&!a.bigMap)squadMarks(a,camera);
   if(camera&&!v&&hp>0&&!a.bigMap)warnings(a,camera);
   if(camera&&(v?.reveal>0||a.actions?.reveal)&&hp>0&&!a.bigMap)scanMarks(a,camera);
   if(gun.optic&&!a.bigMap&&a.hp>0)drawScope(a);
   if(hp>0&&a.burn)burnEdges(t,a.douse);
   g.shadowBlur=0;g.shadowColor='#08131ccc';
   const compact=W<915;
   const mw=compact?122:165;
   if(touch){
     if(!a.bigMap){
       // The radar is an editable touch target. Draw at its cached position
       // in HUD space without measuring the document on every animation frame.
       const b=touch.mapBox;
       if(b.alpha>0){
         g.save();g.globalAlpha=b.alpha;
         g.translate(b.left/scale,b.top/scale);g.scale(b.width/scale/146,b.width/scale/146);
         outline(0,0,146,146,9);g.clip();map(a,0,0,146,146,false);g.restore();
       }
       if(v)scanWarning(v,touch.statusBottom(v,a.feed>0)/scale+6);
     }
   }else{
   g.save();outline(29,28,mw,mw+36,6);g.clip();
   map(a,29,28,mw,mw,false);
   const zoneText=zone===9?'黑室一楼':!compact?here:!arena&&zone===4?poolLabel:here.split(' · ').pop();
   const chartKey=key('Tab').toUpperCase(),kw=chartKey.length<=3?33:compact?41:51;
   rect(29,28+mw,mw,36,'#071824e8');
   circle(40,46+mw,3,z.tone);
   text(zoneText,49,46+mw,compact?14:15,white,'left',false,mw-kw-33);
   plate(21+mw-kw,36+mw,kw,20,'#c5e4f621',3);
   text(chartKey,21+mw-kw*.5,46+mw,14,soft,'center',true,kw-5);
   g.restore();
   }
   if(v){
     if(!touch)matchHUD(v,mw,a.headScale);
     if(v.spawnIn>0){
       const team=teams[v.team];
       g.shadowBlur=0;rect(0,0,W,H,'#06112068');rect(cx-149,cy-52,298,104,'#04111deb');rect(cx-149,cy-52,298,3,team.color);
       text('复活倒计时',cx-119,cy-13,20,white);
       text(countdown(v.spawnIn),cx+119,cy-13,34,team.color,'right',true);
       text((arena?team.base:v.team?'浮力一楼':'黑室一楼')+'  ·  '+(v.bigHead?'大头 ×'+Number(a.headScale.toFixed(2)):team.name+'出生点'),cx,cy+24,15,soft,'center');
       g.restore();return;
     }
   }else if(!touch){
     const color=clear?green:accent;
     plate(W-242,28,214,74);
     text(clear?'守卫已清除':a.party?'困难合作':a.hard?'困难清剿':'清除守卫',W-227,50,15,clear?green:white);
     text(clock(a.missionTime??t),W-227,74,20,soft,'left',true);
     text(String(kills).padStart(2,'0'),W-88,60,36,color,'right',true);
     text('/ '+String(bots.length).padStart(2,'0'),W-43,64,20,soft,'right',true);
     rect(W-227,90,184,3,'#c9e0ec3d');
     if(kills)rect(W-227,90,184*kills/bots.length,3,color);
   }
   if(a.party&&!a.bigMap){
     if(!touch){
       for(const [i,b] of a.allies.entries()){
         const y=108+i*27;
         rect(W-242,y,214,25,'#06131ccb');
         rect(W-242,y,3,25,b.hp?'#66e9ed':soft);
         text(b.name,W-230,y+12,13,b.hp?'#acfbff':soft,'left',false,120);
         text(b.hp?b.hp+' HP':'观战',W-39,y+12,13,b.hp?white:soft,'right');
       }
       connection(a.party,108+a.allies.length*27);
     }
     if(!hp){
       rect(cx-132,H*.74,264,38,'#05151feb');
       text(a.follow?'已阵亡　·　观战 '+a.follow.name:'小队全员阵亡',cx,H*.74+19,16,'#9deefa','center',false,242);
       g.restore();return;
     }
   }
   if(!touch&&!compact&&!a.bigMap&&!(gun.optic&&ads>.5)){
     g.save();if(v)g.translate(0,64);
     const degrees=((p.angle*180/PI)%360+360)%360;
     let labels=['N','NE','E','SE','S','SW','W','NW'];
     const grad=g.createLinearGradient(cx-246,0,cx+246,0);grad.addColorStop(0,'#0a172100');grad.addColorStop(.5,'#0a1721ae');grad.addColorStop(1,'#0a172100');rect(cx-246,19,492,42,grad);
     for(let i=Math.ceil((degrees-60)/5)*5;i<=degrees+60;i+=5){
       let x=cx+(i-degrees)*3.68,n=(i+360)%360;
       g.globalAlpha=Math.min(1,Math.max(0,(60-Math.abs(i-degrees))/16));
       if(n%45===0)text(labels[n/45],x,33,18,white,'center',true);
       else if(n%15===0)text(n,x,33,13,soft,'center',true);
       rect(x-.68,53-(n%15?5:10),1.4,n%15?5:10,white);
     }
     g.globalAlpha=1;path([[cx,50],[cx-5,59],[cx+5,59]],accent);
     g.restore();
   }
   g.shadowBlur=0;
   if(!touch){
   formMeter(a);
   const maxHp=a.maxHp||100,health=Math.max(0,Math.min(1,hp/maxHp)),life=health<.35?red:white;
   plate(29,H-114,214,86);
   const cross=health<.35?red:green;
   rect(44,H-84,20,7,cross);rect(50.5,H-90.5,7,20,cross);
   text(Math.ceil(hp),76,H-81,hp>=10000?29:hp>=1000?37:43,life,'left',true,89);
   if(v||a.hard||a.form===1)text('/ '+maxHp,228,H-77,21,soft,'right',true,61);
   else text('HP',146,H-76,17,soft,'left',true);
   if(p.slide||p.prone||p.low>.6){
     const posture=p.slide?'滑铲':p.prone?'卧倒':'蹲伏';
     if(v||a.hard||a.form===1){
       const top=H-(v?.shield>0?229:191);
       plate(29,top,62,28);text(posture,60,top+14,14,soft,'center');
     }else text(posture,228,H-79,14,soft,'right');
   }
   rect(44,H-51,184,8,'#c8e1ee38');rect(44,H-51,184*health,8,life);
   for(let j=1;j<5;j++)rect(44+36.8*j,H-51,2,8,'#0a1820');
   g.save();g.translate(W-242,H-135);
   plate(0,0,214,107);
   if(gun.melee){
     text('折光刀',16,20,18,white);
     text('近战',199,20,14,soft,'right');
     g.save();g.translate(104,56);g.rotate(-.08);
     const strip=g.createLinearGradient(-88,0,78,0);
     strip.addColorStop(0,'#50edff');strip.addColorStop(.48,'#bf9cff');strip.addColorStop(.68,'#e9c3ec');strip.addColorStop(1,'#4bb9ef');
     path([[-84,0],[-55,-8],[-11,-7],[14,-4],[19,-3],[21,5],[-44,6]],strip);
     path([[-68,0],[-11,-4],[13,0],[-13,2]],'#212e56');
     path([[20,-6],[76,-6],[84,1],[78,7],[23,6]],'#4385ae');
     for(let i=0;i<5;i++)rect(34+i*8,-4,4,8,'#152641');
     circle(22,0,13,'#0c1e35');circle(22,0,12,'#e6c58a',2);circle(22,0,8,'#6aebfe',1.7);circle(22,0,4,'#bf9cff');
     g.restore();
     rect(15,90,184,5,'#29363ee8');rect(15,90,184*(1-a.cooldown/gun.delay),5,a.cooldown>0?accent:'#76e6f5');
   }else{
     text(gun.name,15,19,24,white,'left',true);
     if(gun.optic){
       text(a.zoom+'×',82,20,19,a.finish?'#8eefff':'#ffbf65','left',true);
       text(a.zoom===1.25?'战术据枪':a.finish?'动能弧光':'单点',199,20,15,white,'right');
       plate(0,-38,214,30);
       text(key('KeyV')+' 变倍   /   '+key('KeyC')+(a.zoom===1.25?' 返回 '+a.scopePower+'×':' 战术据枪'),107,-23,14,soft,'center',false,190);
     }else if(gun.pump){
       text(gun.finish,122,20,14,'#ffda83','center',false,58);
       text('泵动',199,20,15,white,'right');
     }else{
       text(slot?'备用':a.finish?'冰霜':'红点',70,20,14,a.finish?'#95fdff':soft);
       plate(109,9,34,21,'#bce0f51c',3);
       text(key('KeyC'),126,20,16,soft,'center',true,31);
       text(gun.auto?'全自动':'单点',199,20,15,gun.auto?accent:white,'right');
     }
     const warn=gun.mag<=(gun.optic||gun.pump?1:4)?accent:white;
     text(('0'+gun.mag).slice(-2),113,61,49,warn,'right',true);
     text('/  '+String(gun.stock).padStart(2,'0'),130,63,26,soft,'left',true);
     for(let i=0;i<gun.cap;i++)rect(15+i*184/gun.cap,90,184/gun.cap-2.2,6,i<gun.mag?warn:'#29363ee8');
     if((gun.optic||gun.pump)&&a.cooldown>0&&reload<0){
       rect(15,102,182,2,'#20303e');rect(15,102,182*(1-a.cooldown/gun.delay),2,accent);
     }
   }
   g.restore();
   }
   if(hp>0&&a.rushEnd>t&&!a.complete&&!a.bigMap){
     const left=a.rushEnd-t,back=a.rushShells;
     const w=back?208:148,amber='#ffcd68';
     const y=touch?cy+H*(a.burn||p.climb||p.ride||a.mantleHint ? .07 : .136):H-(gun.optic?198:158);
     g.save();g.translate(touch?cx:W-135,y);
     if(touch)g.scale(.86,.86);
     g.globalAlpha=Math.min(1,left*7);
     plate(-w/2,-15,w,30,'#081622ed',4);
     const x=12-w/2;
     for(let i=0;i<2;i++){
       const u=x+i*6;
       path([[u,-6],[u+3.7,-6],[u+8,0],[u+3.7,6],[u,6],[u+4.3,0]],amber);
     }
     text('游击 +'+rushPercent,x+21,0,14,amber);
     if(back)text('补弹 +'+back,x+99,0,14,'#a9ffe6');
     text((Math.ceil(left*10)/10).toFixed(1)+'s',w/2-10,0,17,white,'right',true);
     rect(-w/2,13,w*left/guerrilla.duration,2,amber);
     g.restore();
   }
   if(a.feed>0&&!touch){
     const y=v?197:126;
     g.globalAlpha=Math.min(1,a.feed*2);
     g.font='bold 15px "Microsoft YaHei",sans-serif';
     const w=Math.min(W-60,g.measureText(a.feedText).width+28);
     plate(W-28-w,y-16,w,32);
     text(a.feedText,W-42,y,15,white,'right',false,w-28);g.globalAlpha=1;
   }
   const ladder=p.climb?.rail||L.east.machine?.near(p)||L.lab.ladder,climb=p.climb||p.ride,ladderDir=p.climb?.dir||ladder.near(p),ropeDir=p.ride?.dir||E.nearRope(p);
   const gate=E.north?.staffGate,card=L.devices?.near(p.x,p.y,p.z),exit=gate&&!gate.unlocked&&gate.doors[1];
   if(hp>0&&a.burn){
     const y=cy+H*.148,k=a.douse,w=k?232:282,edge=cx-w/2;
     rect(edge,y-20,w,40,'#1e1010ed');rect(edge,y-20,3,40,'#ff6b30');
     text('灼烧 −'+mission.burnDamage(a.hard)+'/秒',edge+15,y,16,'#ffab69','left',false,89);
     if(k){
       text('扑火中',cx+3,y,15,white);text(countdown(k),cx+w/2-13,y,17,'#ffda95','right',true);
       rect(edge,y+18,w,3,'#754330');rect(edge,y+18,w*(1-k/2),3,'#ffbe6b');
     }else{
       rect(edge+109,y-11,34,22,white);text(key('KeyF'),edge+126,y+.3,17,'#171416','center',true,31);
       text('扑灭火焰  ·  2 秒',edge+149,y,15,white);
     }
   }else if(hp>0&&p.mantle){
     const y=cy+H*.25,t=p.mantle.t;
     rect(cx-47,y,94,3,'#091721aa');rect(cx-47,y,94*t,3,accent);
   }else if(hp>0&&(card||exit&&p.z>=exit.z&&p.z<exit.z+3.8&&Math.abs(p.x-exit.x)<3.4&&Math.abs(p.y-exit.sill)<1.1)){
     const y=cy+H*.2,w=card?Math.min(324,W-16):264,left=cx-w/2,ink='#ffd16b';
     const use=card&&(card===E.coast?.drawbridge?'放下吊桥':card===gate?'开启黄管通道':'开门');
     rect(left,y-20,w,40,'#061420eb');rect(left,y-20,3,40,ink);
     if(card&&!touch){
       rect(left+12,y-11,44,22,ink);text(key('KeyF'),left+34,y+.3,17,'#101d28','center',true,40);
       text(card.card+'  ·  刷卡'+use,left+70,y,16,white,'left',false,w-78);
     }else text(card?card.card+'  ·  点「刷卡」'+use:'黄管未开放，请在二员小屋内刷卡',cx,y,16,white,'center',false,w-16);
   }else if(hp>0&&(ladderDir||ropeDir)){
     const y=cy+H*.2,w=climb?246:218,left=cx-w/2,up=(ladderDir||ropeDir)>0;
     const crossing=ropeDir&&p.z< -60&&E.north?.lineAt(p.z);
     const harbor=p.ride?.harbor||ropeDir&&p.z>65;
     const destination=harbor?(up?'前往码头':'前往发射区'):crossing?.river?(up?'前往中控楼':'前往核心区'):
       crossing?(up?'前往中控二楼':'前往中控桥'):'';
     const gold='#ffd16b',caption=destination?'滑索   '+destination:ropeDir?(up?'滑索   上行至蓝室二楼':'滑索   下行至蓝室一楼'):
       ladder.side?(up?'检修梯   上行至机顶':'检修梯   下行至底座'):(up?'爬梯   上行至总裁室连廊':'爬梯   下行至浮力实验池');
     rect(left,y-20,w,40,'#061420eb');rect(left,y-20,3,40,gold);
     const keyX=climb?left+w-61:left+25;
     rect(keyX-16,y-11,32,22,gold);text(key('KeyF'),keyX,y+.3,17,'#101d28','center',true,29);
     if(climb){
       text(destination||(up?'↑  正在上行':'↓  正在下行'),left+22,y,16,white);
       text('换向',keyX+21,y,15,white);
     }else text(caption,left+46,y,15,white);
     if(climb){
       const t=p.ride?p.ride.time/(harbor?coast.cable.duration:(crossing||E.rope).duration):climb.t/ladder.duration;
       rect(left,y+18,w,2,'#4c6472');rect(left,y+18,w*(up?t:1-t),2,gold);
     }
   }else if(hp>0&&a.mantleHint){
     const y=cy+H*.178;
     rect(cx-78,y-18,156,36,'#061420dd');rect(cx-78,y-18,3,36,accent);
     rect(cx-67,y-11,58,22,white);text(key('Space').toUpperCase(),cx-38,y+.5,15,'#0b1a22','center',true,54);
     text(a.mantleHint.vault?'翻越':'攀上',cx+3,y,16,white);
     g.beginPath();
     for(let j=0;j<2;j++){g.moveTo(cx+44,y+4-j*5);g.lineTo(cx+50,y-1-j*5);g.lineTo(cx+56,y+4-j*5)}
     g.strokeStyle=accent;g.lineWidth=1.9;g.stroke();
   }else if(a.inspect){
     const u=cy+H*(touch?.268:.323),label=a.finish?(a.finish==='frost'?'M14   /   冰霜巨龙':'AWM   /   动能弧光'):gun.pump?'KRM-262   /   '+gun.finish:gun.melee?'折光刀':gun.name;
     const w=gun.pump?202:a.finish?182:98;
     g.save();g.globalAlpha=Math.min(1,a.inspect*9,(1-a.inspect)*9);
     plate(cx-w/2,u-15,w,30,'#07131ee6');
     rect(cx-w/2,u-15,2,30,accent);
     text(label,cx,u,15,white,'center');
     rect(cx-w/2,u+14,w*a.inspect,1.6,gun.pump?'#ffcb63':a.finish?'#7feeff':accent);g.restore();
   }else if(a.tip>0&&!(gun.optic&&ads>.25)){
     g.globalAlpha=Math.min(1,a.tip*2);const u=cy+H*(touch?.215:.29);
     g.font='bold 16px "Microsoft YaHei",sans-serif';
     const tw=Math.min(W-40,Math.max(180,Math.ceil(g.measureText(a.tipText).width)+40));
     plate(cx-tw/2,u-20,tw,40,'#071b29d6');
     text(a.tipText,cx,u,16,white,'center',false,tw-32);g.globalAlpha=1;
   }
   if(a.skinMark?.age<1.32&&a.hp>0&&!a.bigMap)finishBadge(a);
   if(a.award?.age<1.65&&!a.bigMap&&!(gun.optic&&ads>.5))turbineMedal(a);
   g.translate(cx,cy);
   const fade=slot?.65:.86;
   const reticle=!a.inspect&&!a.douse&&!p.climb&&!p.ride&&!p.mantle&&a.swap<.5;
   if(reticle&&gun.pump&&reload<0){
     g.save();
     const open=1-ads;
     if(open>.01){
       g.globalAlpha=open;
       const cone=gun.cone+a.spread;
       const r=Math.max(12,Math.min(H*.139,cone*(a.projectScale||.58)*H));
       g.shadowBlur=2;g.shadowColor='#010510';g.lineWidth=1.65;g.strokeStyle=white;
       for(let i=0;i<4;i++){
         g.beginPath();g.arc(0,0,r,-.50,.50);g.stroke();
         g.rotate(PI/2);
       }
     }
     g.globalAlpha=1;
     circle(0,0,2.26,'#121b22cf');circle(0,0,1.43,ads>.7?'#ff914e':white);
     g.restore();
   }else if(reticle&&gun.melee){
     circle(0,0,2.35,'#08111c');circle(0,0,1.4,white);
   }else if(reticle&&ads<fade&&reload<0){
     g.globalAlpha=1-ads/fade;
     let r=6+a.spread*H*.62;g.shadowBlur=2;g.shadowColor='#010510';
     for(let i=0;i<4;i++){g.rotate(PI/2);rect(-1,r,2,6,white)}
     if(!gun.optic||a.beam)circle(0,0,1.5,white);
     g.globalAlpha=1;
   }
   if(a.marker>0&&(!a.deflect||a.fatal||a.headMark>0)){
     g.save();g.rotate(PI/4);g.globalAlpha=Math.min(1,a.marker*9);
     const critical=a.headMark>0,expand=critical?Math.max(0,(a.marker-.15)*58):0;
     const tone=a.fatal?(a.skinMark?.age<.27?'#91ffff':a.award?.age<.27?'#ffdf77':red):critical?'#ffce62':white;
     for(let i=0;i<4;i++){
       g.rotate(PI/2);
       if(critical){
         rect(-2.6,7+expand,5.2,13,'#351b0cc9');
         rect(-1.65,8+expand,3.3,11,tone);
         rect(-1.35,22+expand,2.7,4,'#ffecad');
       }else rect(-1.4,8,2.8,9,tone);
     }
     g.restore();
   }
   if(a.headMark>0&&!(a.award?.age<.41&&a.award.head&&!a.heavyHead)){
     g.save();g.globalAlpha=Math.min(1,a.headMark*8);
     g.translate(0,40-Math.max(0,.32-a.headMark)*8);
     const gold='#ffdb80',label=a.heavyHead?'头部 ×'+a.headFactor:a.fatal?'爆头击倒':'头部命中';
     path([[-46,-12],[46,-12],[40,12],[-52,12]],'#1b1511dc');
     path([[-49,-12],[-46,-12],[-52,12],[-55,12]],gold);
     path([[46,-12],[49,-12],[43,12],[40,12]],gold);
     text(label,-2,0,15,gold,'center');g.restore();
   }
   if(a.headHurt>0){
     g.save();g.globalAlpha=Math.min(1,a.headHurt*7);
     rect(-42,-68,84,23,'#471709df');rect(-42,-68,84,2,red);
     text('头部受击',0,-55,14,'#ffcec0','center');g.restore();
   }
   if(a.deflect>0)drawShieldHit(a);
   if(reload>=0){rect(-58,64,116,4,shade);rect(-58,64,116*reload,4,accent);text(gun.pump?'装填中  '+gun.mag+' / '+gun.cap:'装填中',0,86,14,white,'center')}
   else if(!a.douse&&!gun.melee&&gun.mag===0)text(touch?(gun.stock?'请换弹':'请切换武器'):gun.stock?key('KeyR')+'   换弹':slots(a.weapons.length)+'   切换装备',0,74,15,accent,'center');
   if(a.hurt>0){
     g.save();g.shadowBlur=0;g.shadowColor='transparent';
     g.globalAlpha=Math.min(.88,a.hurt*2.4);g.drawImage(tint,-cx,-cy,W,H);
     g.rotate(a.from-p.angle);g.drawImage(arcMark,-48,-126,96,28);g.restore();
   }
   g.restore();
   if(a.bigMap)missionMap(a,here);
 }
 function missionMap(a,here){
     const {p,bots,kills}=a,cx=W/2,cy=H/2;
     rect(0,0,W,H,!arena?'#030d14e2':'#030d14cc');
     const {w,h}=soloMapSize(),left=cx-w/2,top=cy-h/2-11;
     floorPanels(a,left,top,w,h);
     text(duel?'日晷庭院   /   '+here:yard?'07 号泊位   /   '+here:'航天基地   /   '+here,left,top-25,19,white);
     text(closeChart(true),left+w,top-25,15,soft,'right');
     const bottom=top+h,row=w/L.sectors.length;
     const leftByZone=L.sectors.map(()=>0),totalByZone=leftByZone.slice();
     for(const b of bots){totalByZone[b.sector]++;if(b.hp>0)leftByZone[b.sector]++}
     for(let i=0;i<L.sectors.length;i++){
       const x=left+i*row,n=leftByZone[i],q=L.sectors[i],active=L.sectorAt(p.x,p.z,p.y)===i;
       rect(x,bottom+8,row-3,34,active?'#493623':'#0c1f2c');
       if(active)rect(x,bottom+8,3,34,accent);
       const stack=!arena&&row<114,size=stack||row<100?12:15;
       text(q.name,x+row*(stack?.5:!arena?.34:.38),bottom+(stack?17:25),size,n?white:green,'center',false,!arena?row*(stack?.88:.56):undefined);
       text(n?String(n)+' / '+totalByZone[i]:'已清',x+row*(stack?.5:!arena?.81:.76),bottom+(stack?33:25),size,n?accent:green,'center',!!n,!arena?row*(stack?.88:.28):undefined);
     }
     const y=bottom+64;
     circle(cx-187,y,4.8,red);text('剩余守卫  '+(bots.length-kills),cx-174,y,14,white);
     rect(cx-44,y-2,12,4,green);rect(cx-40,y-6,4,12,green);text('补给',cx-22,y,14,white);
     if(duel){
       rect(cx+59,y-4,17,8,'#8ba2b5');text('挡墙',cx+83,y,14,white);
       rect(cx+137,y-5,10,10,'#d5974e');text('可攀爬矮箱',cx+154,y,14,white);
     }else if(yard){
       path([[cx+60,y-5],[cx+65,y],[cx+60,y+5]],'#80f1e1',2);text('穿箱通道',cx+74,y,14,white);
       rect(cx+150,y-5,10,10,'#d5974e');text('矮货垛',cx+168,y,14,white);
     }else{
       rect(cx+61,y-5,10,10,'#ffb446');rect(cx+64,y-2,4,4,shade);text('楼梯 / 滑索',cx+82,y,14,white);
       path([[cx+174,y-7],[cx+181,y+6],[cx+167,y+6],[cx+174,y-7]],'#ffbe76',1.8);
       text('屋顶狙击兵',cx+188,y,14,white);
     }
 }
 resize();
 return {prepareMap,draw,resize,clock,onFloor,clear(){g.clearRect(0,0,W,H)}};
}

