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
