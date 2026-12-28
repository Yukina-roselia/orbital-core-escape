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
