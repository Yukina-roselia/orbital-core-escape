'use strict';
// South-west quay. The two gangways meet the barge flush at deck level.
// All coordinates, including the three road entrances, are in station metres.
function createPortSector(S){
 const {slab,wall,beam,prop,crate,rail,steps}=S;
 const y=-7.34,upper=-3.74,navy=0x1b3c54,petrol=0x126879,teal=0x23919c,ink=0x1e303b,
    ivory=0xdce2db,slate=0x48606e,alloy=0x9caeb6,sun=0xefa625,ochre=0xb96317,
    rust=0xb04b2a,deck=0x687780,concrete=0x9ca7ab,ice=0xb7c9cb;
 const gates=[[41,46],[57,62]],legs=[-77.1,-71.5],tracks=[48,54.7];
 const apron=[[-78,-38,30,76],[-82,-78,30,39]];
 for(const rect of apron)slab(...rect,y,concrete);
 for(const [n,s] of gates)slab(-86,-78,n,s,y,deck);
 slab(-96,-86,35,68,y,0x516771);
 const seawalls=[[-72,-38,30,30.22],[-38.22,-38,30,37],[-38.22,-38,45,76]];
 for(const a of seawalls)wall(...a,y,y+2.58,0x84949b);
 const edges=[[-82,30,-82,39],[-82,39,-78,39],[-78,39,-78,41],[-78,46,-78,57],[-78,62,-78,76],[-78,76,-46,76]];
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
 // The west mezzanine is continuous from the seaward balcony round to
 // the north wall. Its two outdoor staircases and indoor return stair all
 // start on the same apron as the dock.
 slab(-70,-62,45,63,upper,0x607780,2);
 slab(-62,-49,45,49.5,upper,0x607780,2);
 steps(-65,-62.4,38.2,45,y,upper,20);
 steps(-65,-62.4,63,69.8,upper,y,20);
 steps(-52.6,-50,49.5,56.3,upper,y,20);
 const upperRails=[[-69.92,45,-69.92,63],[-69.92,45,-65,45],[-69.92,63,-65,63],
  [-62.4,63,-62,63],[-62.4,45,-49.1,45],[-62,49.5,-62,63],
  [-62,49.5,-52.6,49.5],[-50,49.5,-49.1,49.5],[-49.1,45,-49.1,49.5]];
 for(const e of upperRails)rail(...e,upper,sun);
 // Cargo hall. Keep all four loading doors, the clearance under the
 // balcony and the views out of the raised gallery physically open.
 const wings=[[-67.1,-60.5,45.09,45.34],[-55.5,-48.9,45,45.25],
  [-67.1,-60.5,62.66,62.91],[-55.5,-48.9,62.75,63],
  [-67.1,-66.85,45.25,51],[-67.1,-66.85,57,62.75],
  [-49.15,-48.9,45.25,55.45],[-49.15,-48.9,60.35,62.75]];
 for(const a of wings)wall(...a,y,y+3.4,ice);
 const heads=[[-60.5,-55.5,45,45.25],[-60.5,-55.5,62.75,63],
    [-67.1,-66.85,51,57],[-49.15,-48.9,55.45,60.35]];
 for(const a of heads)beam(...a,y+3,y+3.4,navy);
 const columns=[];
 for(const z of [45.24,50.78,57.22,62.76]){
   for(const x of [-69.72,-62.24])columns.push([x,z]);
 }
 columns.push([-49.34,45.24],[-49.34,55.14],[-49.34,60.65],[-49.34,62.76]);
 for(const [x,z] of columns)prop(x,z,.36,.36,y,8.18,slate);
 const frame=[[-70.12,-48.72,44.8,45.18],[-70.12,-48.72,62.82,63.2],
              [-70.12,-69.74,45.18,62.82],[-49.1,-48.72,45.18,62.82]];
 for(const a of frame)beam(...a,y+6.58,y+8.2,petrol);
 beam(-70.54,-48.22,44.43,63.57,y+8.2,y+8.48,slate);
 // A real passage runs through the wheelhouse to the aft deck.
 const cabin=[[-95,-93.15,58,58.18],[-90.85,-89,58,58.18],
  [-95,-93.15,64.82,65],[-90.85,-89,64.82,65],
  [-95,-94.82,58.18,64.82],[-89.18,-89,58.18,64.82]];
 for(const a of cabin)wall(...a,y,y+3.18,a[2]===58.18?false:ivory);
 for(const z of [58,64.82])beam(-93.15,-90.85,z,z+.18,y+2.52,y+3.18,petrol);
 beam(-95.24,-88.76,57.76,65.24,y+3.18,y+3.4,navy);
 // Keep sight lines across both aprons, and split longer firing lanes
 // with low loads, tall containers and a cargo scanner.
 const cans=[
   [-55.5,34.3,1,petrol],[-66,72.85,1,rust],[-47,48.4,0,navy],
   [-47,65.9,0,teal],[-93,42.8,0,rust],[-89.3,38.3,1,petrol],
   [-88.55,53.25,0,navy]
 ];
 for(const [x,z,wide] of cans)prop(x,z,wide?6:2.46,wide?2.46:6,y,2.55,false);
 const loads=[
   [-69.15,35,1.95,1.45,1.28,ivory],[-68.93,36.6,1.58,1.38,.87,slate],
   [-46.9,33.15,2.75,1.68,1.19,ochre],[-40,46.12,1.83,1.68,1.31,petrol],
   [-54.85,41.84,2.24,1.34,1.16,slate],[-75.6,54.65,1.57,1.32,1.57,teal],
   [-73.3,67.9,2.42,1.71,1.38,petrol],[-55.54,71.88,2.38,1.84,1.49,ice],
   [-55.28,70.2,1.78,1.32,.98,ochre],[-44.34,58.67,1.86,2.55,1.38,ice],
   [-64.24,48.06,1.7,2.2,1.4,petrol],[-60.6,57.9,2.43,1.53,1.28,ice],
   [-53,60.45,1.87,1.92,1.51,teal],[-93.7,54.97,2,1.6,1.12,ice],
   [-94.09,49.16,1.72,2.21,1.53,sun],[-88.26,47.99,1.88,1.97,.97,teal],
   [-66.78,57.94,1.73,1.5,1.26,slate,upper],[-56.59,46.68,1.65,1.54,1.23,ice,upper]
 ];
 for(const [x,z,w,d,h,c,b=y] of loads)crate(x,z,w,d,b,h,c);
 // Freight scanner and ship controls. Tops of the low benches are valid
 // handholds, so no false collision box extends to the overhead signs.
 for(const [x,z,w,d,h] of [[-55.42,52.15,3.88,1.4,1.04],[-65,60.84,2.6,1.08,.93],
                            [-94.3,61.5,.98,3.94,.91],[-89.7,61.5,.98,3.94,.91]])
    prop(x,z,w,d,y,h,slate).caseTop=true;
 for(const x of [-94.3,-89.7])for(const z of [60.23,62.77])
    prop(x,z,.15,1.09,y+.91,.64,false);
 function level(x,z,h){
    const stairs=x>=-65&&x<=-62.4&&(z>=38.2&&z<45||z>63&&z<=69.8)||
       x>=-52.6&&x<=-50&&z>=49.5&&z<=56.3;
    const gallery=x>=-70&&x<=-49&&z>=45&&z<=63&&(x<=-62||z<=49.5);
    return (stairs||gallery)&&h>=(stairs?(y+upper)*.5:upper-.12)?2:1;
 }
 function zone(x,z,h){
   if(x<=-86)return x>=-95&&x<=-89&&z>=58&&z<=65?'码头 · 驾驶舱':'码头 · 驳船';
   if(x< -78&&z>=40)return '码头 · 登船桥';
   if(level(x,z,h)===2)return '码头 · 观景廊';
   if(x>=-67&&x<=-49&&z>=45&&z<=63)return '码头 · 转运厅';
   return z>63?'码头 · 南岸':x< -69&&z>=39?'码头 · 起重机':'码头 · 货场';
 }
 const names=['驾驶舱','驳船','登船桥','观景廊','转运厅','南岸','起重机','货场'].map(v=>'码头 · '+v);
 const points=[['码头门廊',-76,36,y],['码头驳船',-91,50,y],['码头转运厅',-58,54,y],['码头观景廊',-65,50,upper],['码头南引桥',-42,74,y]];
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
   for(const [x,z,u,v] of [[-82,30,-82,39],[-82,39,-78,39],[-78,39,-78,76],[-78,76,-46,76]]){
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
   // Painted traffic routes, crane rails and loading bays. All road
   // markings are batched flat strips rather than separate decals.
   for(const x of [-45.65,-39.42])line(x,37.4,x,75.97,.123,ivory);
   for(const z of [37.34,44.59])line(-48,z,-38,z,.126,ivory);
   for(let i=0;i<9;i++)line(-42.42,43+i*3.73,-42.42,44.64+i*3.73,.104,sun);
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
   for(const z of [48.78,59.05]){
     for(let j=0;j<7;j++)line(-61.9+j*1.35,z,-61.1+j*1.35,z,.09,ivory);
   }
   for(const x of [-60.2,-55.8])line(x,44,x,64,.09,petrol);
   for(const z of [46,61])for(const a of [-1,1])line(-58,z,-58+a*.7,z+(z<54?.6:-.6),.17,petrol);
   shade(-57.71,54,28,24);shade(-66.6,54,13.36,26);
   shade(-74,51,12.1,14.8);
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
   // The high canopy keeps the berth in sight along the west gallery.
   for(const [l,r,n,s] of wings){
     const across=r-l>s-n,len=across?r-l:s-n;
     function panel(u,h,w,t,d,c){B((l+r)/2+(across?u:0),h,(n+s)/2+(across?0:u),across?w:d,t,across?d:w,c)}
     panel(0,.36,len,.72,.268,petrol);panel(0,.85,len,.082,.272,teal);
     panel(0,3.19,len,.42,.29,navy);
     for(const j of [-1,1])panel(j*(len*.5-.086),1.6,.158,3.2,.33,slate);
     for(let i=2.2;i<len-.26;i+=2.22)panel(i-len*.5,1.92,.028,2.09,.27,alloy);
   }
   for(const [l,r,n,s] of heads){
     const across=r-l>s-n,w=across?r-l:s-n;
     B((l+r)/2,2.986,(n+s)/2,across?w-.69:.28,.046,across?.28:w-.69,white);
   }
   for(const [x,z] of columns){
     B(x,.43,z,.438,.86,.438,ink);B(x,.83,z,.457,.135,.457,sun);
     B(x,3.32,z,.49,.16,.49,navy);B(x,6.58,z,.51,.28,.51,slate);
   }
   for(const z of [45.24,50.78,57.22,62.76]){
     B(-59.27,6.94,z,20.85,.3,.26,slate);
     B(-59.27,8.04,z,20.85,.28,.24,alloy);
     for(let k=0;k<10;k++){
       const X=-69.62+2.066*k;
       A([X,7.03+k%2*.92,z],[X+2.066,7.95-k%2*.92,z],.125,alloy);
     }
     for(const x of [-66,-56])B(x,6.76,z,4.37,.097,.16,white);
     B(-66.06,3.28,z,7.72,.23,.212,navy);
   }
   for(const x of [-69.72,-62.24,-49.34])B(x,7.98,54,.26,.32,18.53,slate);
   for(const z of [44.72,63.28]){
     B(-59.4,6.65,z,21.48,.17,.19,ink);
     B(-59.4,8.12,z,21.73,.18,.26,ivory);
     for(let i=0;i<6;i++)B(-69.17+i*.55,7.38,z,.2,1.21,.117,ice,0,-.35);
   }
   for(const x of [-70.2,-48.64]){
     B(x,6.65,54,.191,.17,18.33,ink);B(x,8.12,54,.25,.18,18.65,ivory);
     for(const z of [46.28,60.8])for(let i=0;i<3;i++)B(x,7.38,z+i*.54,.135,1.19,.21,ice,0,0,-.35);
   }
   B(-66.03,3.39,54,.264,.11,16.6,white);
   B(-56.71,3.34,47.6,10.35,.108,.17,white);
   for(const [x,z,w,d] of [[-66,48.1,4.03,2.9],[-66,59.8,4.1,1.9],[-55.32,47.04,4.6,1.76]]){
     B(x,8.85,z,w,.77,d,alloy);
     B(x,9.26,z,w+.13,.11,d+.13,ink);
     for(let i=-1;i<=1;i++)B(x,8.78+i*.13,z,w-.26,.07,d+.032,slate);
   }
   for(const z of [44.6,63.4])signpost(-58,y+7.39,z,5.16,'西港码头','P09   /   MARINE TERMINAL',z<54?pi:0,'#75edf8');
   signpost(-48.52,y+7.39,54,5.16,'西港码头','P09   /   MARINE TERMINAL',half,'#75edf8');
   signpost(-70.31,y+7.39,54,5.16,'西港码头','P09   /   MARINE TERMINAL',-half,'#75edf8');
   signpost(-38.29,y+1.7,49.25,3.65,'发射区 →','LAUNCH   /   S',-half,'#ffc75b');
   signpost(-68.65,y+1.7,30.293,3.65,'← 西大门','WEST GATE   /   N',0,'#79eeff');
   signpost(-43.05,y+1.7,30.293,3.65,'核心区 →','CORE   /   E',0,'#79eeff');
   // Sorter rollers, power inlets and manifest screens are flush to their
   // collision shapes. The narrow scanner stays below the main sight line.
   B(-55.42,.98,52.15,3.92,.14,1.44,ink);
   for(let j=0;j<12;j++)B(-57.055+j*.296,1.054,52.15,.24,.045,1.26,alloy);
   for(const z of [51.44,52.86])B(-55.41,.79,z,3.77,.094,.049,sun);
   for(const [x,z,a] of [[-52.42,45.45,0],[-64.65,62.55,pi],[-49.36,48.38,-half]]){
     B(x,1.94,z,2.68,1.5,.12,ink,a);
     sign(x+.071*Math.sin(a),y+1.94,z+.071*Math.cos(a),2.52,1.32,screen,a);
   }
   // Rail-mounted ship-to-shore crane. Placing the spreader over the
   // water gap leaves both gangways unobstructed at all times.
   for(const x of legs)for(const z of tracks){
      B(x,.64,z,1.42,1.04,2.12,ink);
      for(const p of [-1,1]){
        const X=x+p*.722;
        sign(X,y+.84,z,1.84,.32,hazard,p*half);
        for(const q of [-1,1])cyl(X,y+.345,z+.56*q,.293,.092,slate,8,half);
      }
      B(x,1.24,z,1.37,.18,2.01,sun);B(x,5.44,z,.83,8.43,.93,sun);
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
