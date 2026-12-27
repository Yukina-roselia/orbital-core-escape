'use strict';
// South island. The three bridge mouths and both vehicle aisles share the
// same datum. A second loop runs across the workshop, pad and control cabin.
function createLaunchSector(S){
 const {slab,wall,beam,prop,crate,rail,steps}=S;
 const F=-7.34,U=-3.74,pi=Math.PI,half=pi/2;
 const steel=0x445768,navy=0x213543,dark=0x152632,metal=0x8696a3,light=0xc4cfd0,
   pearl=0xe5e6df,orange=0xe65d23,gold=0xf6ae37,teal=0x157d85,azure=0x18597a;
 const names=['发射区 · 前场','发射区 · 整备库','发射区 · 塔下','发射区 · 发射台','发射区 · 指挥舱','发射区 · 燃料场'];
 const decks=[
   [-47,-36,109,125],[-36,-31,114,118],[-31,-9,108,126],
   [-20,-16,126,132],[-25,-11,132,141]
 ];
 const runs=[
   [-46,-42,101,109,F,U,'z'],[-19.5,-15.5,100,108,F,U,'z'],
   [-9,-1,115,119,U,F,'x'],[-33,-25,134.5,138.5,F,U,'x']
 ];
 const spans=decks.concat(runs);
 function level(x,z,y){
   if(y<F+1.8)return 1;
   for(const span of spans)if(x>=span[0]&&x<=span[1]&&z>=span[2]&&z<=span[3])return span.length===4&&y<U-.16?1:2;
   return 1;
 }
 function zone(x,z,y){
   if(z<100)return names[0];
   if(x>=1)return names[5];
   if(x<=-35.9)return names[1];
   if(z>=131&&x>=-34&&x<=-8)return names[4];
   return names[level(x,z,y)===2?3:2];
 }
 const points=[
   ['发射台',-17.5,110,U],['整备库',-44,111,U],['指挥舱',-18,135,U],
   ['塔下',-13,112,F],['燃料场',3,117,F]
 ];
 slab(-52,14,88,146,F,false);
 for(const [l,r] of [[-52,-46],[-38,-7],[7,14]])rail(l,88.08,r,88.08,F);
 for(const [n,s] of [[88,92],[99,146]])rail(13.92,n,13.92,s,F);
 rail(-51.92,88,-51.92,146,F);rail(-52,145.92,14,145.92,F);
 // Walkable overhead structure. Landing gaps match the full stair widths.
 for(const [l,r,n,s] of decks){
   slab(l,r,n,s,U,steel,2);
   beam(l+.038,r-.038,n+.036,s-.036,U-.545,U-.2,false).stand=true;
 }
 for(const [l,r,n,s,a,b,axis] of runs)steps(l,r,n,s,a,b,22,axis);
 for(const row of [
   [-47,109,-46,109],[-42,109,-36,109],[-47,109,-47,125],[-47,125,-36,125],
   [-36,109,-36,114],[-36,118,-36,125],[-36,114,-31,114],[-36,118,-31,118],
   [-31,108,-19.5,108],[-15.5,108,-9,108],[-31,108,-31,114],[-31,118,-31,126],
   [-9,108,-9,115],[-9,119,-9,126],[-31,126,-20,126],[-16,126,-9,126],
   [-20,126,-20,132],[-16,126,-16,132]
 ])rail(...row,U);
 // The workshop below the west observation roof has three open shutters.
 const xwall=(l,r,z,a,b,c)=>wall(l,r,z-.11,z+.11,a,b,c);
 const zwall=(x,n,s,a,b,c)=>wall(x-.11,x+.11,n,s,a,b,c);
 zwall(-46.88,109,125,F,U-.2,light).stand=true;
 for(const z of [109.12,124.88]){
   xwall(-46.77,-44.3,z,F,U-.2,light).stand=true;xwall(-39.7,-36.2,z,F,U-.2,light).stand=true;
   beam(-44.3,-39.7,z-.13,z+.13,F+2.93,U-.2,navy).stand=true;
 }
 for(const [n,s] of [[109,113.5],[118.5,125]])zwall(-36.12,n,s,F,U-.2,light).stand=true;
 beam(-36.25,-35.99,113.5,118.5,F+2.93,U-.2,navy).stand=true;
 prop(-46,116,1.45,5.88,F,2.54,steel);
 prop(-39.51,120.71,3.25,1.26,F,.97,navy).caseTop=true;
 // An open observation cabin with a covered ground-level drive-through.
 // The north windows are open above their sills, so shooting through works.
 for(const [l,r] of [[-25,-20],[-16,-11]]){
   xwall(l,r,132.13,U,U+.97,teal).rail=true;
   beam(l,r,132,132.26,U+2.96,U+3.6,navy);
 }
 zwall(-24.88,132.24,134.5,U,U+3.6,light);zwall(-24.88,138.5,140.76,U,U+3.6,light);
 beam(-25,-24.76,134.5,138.5,U+2.91,U+3.6,teal);
 xwall(-25,-11,140.88,U,U+3.6,light);
 zwall(-11.13,132.24,140.76,U,U+.97,teal).rail=true;
 beam(-11.26,-11,132.24,140.76,U+2.96,U+3.6,navy);
 beam(-25.25,-10.75,131.75,141.25,U+3.6,U+3.9,steel);
 for(const [x,z] of [[-11.13,132.13],[-11.13,136.5],[-11.13,140.87],[-20.13,132.13],[-15.87,132.13]]){
   prop(x,z,.25,.25,U,3.6,metal);
 }
 beam(-20,-16,132,132.26,U+2.96,U+3.6,navy);
 for(const x of [-21.98,-14.07])prop(x,139.69,4.8,1.22,U,.96,steel).caseTop=true;
 prop(-14.36,133.1,2.3,1.1,U,.83,navy).caseTop=true;
 // Columns and exhaust throat underneath. Two east-west cuts and two
 // north-south aisles stay open below, independent of the catwalks.
 const pillars=[];
 for(const [x1,x2,z1,z2] of [[-30.42,-9.58,108.58,125.42],[-24.43,-11.57,132.57,140.43]]){
   for(const x of [x1,x2])for(const z of [z1,z2]){
     prop(x,z,.66,.66,F,U-F-.2,steel).stand=true;pillars.push([x,z]);
   }
 }
 const tower=-26.52,rx=-18,rz=117;
 prop(tower,rz,5,5,F,U-F-.2,navy);
 prop(tower,rz,5,5,U,4.16,steel);
 const barrel=(x,z,r,y,h)=>{const b=prop(x,z,2*r,2*r,y,h,false);b.rounding=r};
 barrel(rx,rz,3.08,F,U-F-.2);
 barrel(rx,rz,3.55,U,1.67);
 for(const [r,b,t] of [[2.05,1.67,24.88],[2.32,24.88,30.73],[1.96,30.73,32.27],[1.29,32.27,33.72],[.57,33.72,34.5]])barrel(rx,rz,r,U+b,t-b);
 for(const side of [-1,1])barrel(rx+side*2.77,rz,.8,U+1.67,15.33);
 // Two upright storage vessels and a horizontal tank cradled on skids.
 const tanks=[[6.7,107.5,8.24],[6.7,113.5,6.73]];
 for(const [x,z,h] of tanks)barrel(x,z,1.96,F,h);
 prop(6.85,131,3.54,14.5,F,3.97,false).rounding=1.77;
 for(const z of [104,117,123,139])prop(11.23,z,.77,.77,F,5.31,steel);
 beam(10.69,11.77,102,141,F+5.13,F+5.94,false);
 // Flight gate, fuel cabinets and the striped turnaround.
 for(const x of [-6.33,6.33])prop(x,89.3,.71,.76,F,6.23,navy);
 beam(-6.7,6.7,88.87,89.73,F+4.88,F+6.23,steel);
 // Continue the south abutment at z=85.43 as one roof over the lane.
 beam(-6.6,6.6,85.99,88.87,F+5.61,F+5.86,metal);
 const cargo=[
   [-48.23,91.18,3.7,2.12,1.64,teal],[-36.94,90.35,1.5,1.58,1.06,metal],
   [-33.4,91.07,4.46,2.12,2.04,azure],[-18.8,90.68,3.8,1.71,1.07,metal],
   [-12.7,99.46,2.52,1.49,1.2,orange],[-26.1,99.63,3.14,1.87,1.33,steel],
   [-34.7,102.04,2.03,4.2,2.15,teal],[-39.08,104.86,2.61,1.2,1.08,metal],
   [-45.92,130.35,3.94,2.06,1.26,teal],[-37.31,135.41,2.2,3.5,2.1,azure],
   [-30.5,142.42,2.68,1.45,.91,metal],[-27.23,141.94,3.4,1.84,1.61,orange],
   [-22.1,128.06,2.27,1.42,1.08,teal],[-13.07,138.45,1.82,1.52,1.22,steel],
   [-6.86,133.13,3.28,1.51,1.32,steel],[-5.69,104.06,2.45,3.79,1.96,azure],
   [5.34,101.17,2.2,1.38,1.08,metal],[8.27,119.89,2.5,1.6,.98,teal],
   [8,141.68,2.27,1.53,1.24,teal]
 ];
 for(const [x,z,w,d,h,c] of cargo)crate(x,z,w,d,F,h,c);
 for(const [x,z,w,d,h] of [[-38.41,111.54,2.13,1.74,1.13],[-44,122.26,2.94,1.41,.89],[-27.31,111.75,2.19,1.42,1.02],[-10.95,122.62,2.22,1.62,1.23]])crate(x,z,w,d,U,h,metal);
 // One page of UVs for the painted apron and all of the bilingual signs.
 // The shadows are a static projection of the actual decks and cargo; no
 // per-frame shadow caster or material per sign is needed.
 function markings(K){
   const {mobile,T,stamp,mat,mesh}=K;
   const panels=[
     ['发射区','L 07   /   LAUNCH COMPLEX','#ff963f'],['整备库','01   /   ASSEMBLY','#62d9e5'],
     ['发射台','02   /   LAUNCH PAD','#ffab3f'],['指挥舱','03   /   TELEMETRY','#61e2db'],
     ['燃料场','04   /   STORAGE','#f6ba48'],['飞升桥','N   /   CORE DISTRICT','#62d9e5'],
     ['水平试车场','E   /   TEST STAND','#ffd45b'],['码头','NW   /   QUAY','#76e0e8']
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
     paint(-52,88,66,58,'#a7afb0');paint(-52,92,66,7,road);
     paint(-46,88,8,7,road);paint(-3.52,88,7.04,58,road);paint(-50,124.8,49,7,road);
     paint(-49.75,98,2.5,31,road);paint(-35.77,98.93,4.6,28,road);
     paint(-31,108,22,18,'#7c8a90');paint(-47,109,11,16,'#647682');
     paint(-25,132,14,9,'#717f86');paint(3.82,103.7,6.66,36,'#768a94');
     let seed=1720;const rnd=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
     for(let x=-52;x<14;x+=2.75)for(let z=88;z<146;z+=2.9){
       paint(x,z,2.75,2.9,rnd()<.5?'#e9e5e011':'#1e344410');
       paint(x,z,.048,2.9,'#283c465c');paint(x,z,2.75,.047,'#253a495a');
     }
     for(const z of [92.24,98.76])line([[-51.7,z],[14,z]],.12,white);
     for(const x of [-3.18,3.18]){
       line([[x,88],[x,91.9]],.115,white);line([[x,99],[x,145.8]],.115,white);
     }
     line([[-42,88],[-42,93],[-39.5,95.5],[14,95.5]],.13,gold,[1.9,1.32]);
     line([[0,89],[0,145]],.14,gold,[1.99,1.38]);
     line([[-48.46,100],[-48.46,126],[-46,128.3],[-1.3,128.3]],.122,white,[1.2,1.18]);
     for(const [x,z] of [[-17.5,99],[-44,100]])for(const d of [0,-.65])
       line([[x-1,z+d-.34],[x,z+d+.05],[x+1,z+d-.34]],.26,gold);
     for(let i=0;i<12;i++)paint(-2.55+i*.46,100.13,.22,1.45,white);
     for(let i=0;i<8;i++)paint(-21.19+i*.99,93.38,.52,4.27,'#e6dbc7a4');
     line([[-32,107.3],[-8.22,107.3],[-8.22,126.67],[-32,126.67],[-32,107.3]],.19,gold,[.82,.32]);
     for(const [x,z,r] of [[rx,rz,4.25],[6.7,107.5,2.4],[6.7,113.5,2.4]]){
       c.beginPath();c.arc(x,z,r,0,2*pi);c.strokeStyle=gold;c.lineWidth=.13;c.stroke();
     }
     for(const [x,z,tag] of [[-28.2,104.82,'L 07'],[-17.5,135.58,'03'],[-39.4,102,'01']])
       write(x,z,tag,4.02);
     write(-11.46,102.2,'PAD',4.1);write(-12,90.05,'NORTH',6,0);
     write(5.49,122,'04',3.1,half);write(-33.53,117.08,'WEST',4.5,half,white);
     for(const [x,z,w,d] of cargo){
       c.strokeStyle='#f0d19b';c.lineWidth=.088;c.strokeRect(x-w*.5-.24,z-d*.5-.24,w+.48,d+.48);
     }
     for(let i=0;i<2100;i++)paint(rnd()*66-52,rnd()*58+88,.05+rnd()*.15,.06,rnd()>.5?'#212e3540':'#e7eced39');
     // Combine the projected silhouettes as a single fill to avoid seams.
     c.beginPath();
     function cast(l,r,n,s,t){
       const x=t*.54,z=-t*.4;
       c.moveTo(l,n);c.lineTo(l+x,n+z);c.lineTo(r+x,n+z);c.lineTo(r+x,s+z);
       c.lineTo(r,s);c.lineTo(l,s);c.closePath();
     }
     for(const d of decks)cast(...d,3.6);for(const d of runs)cast(...d.slice(0,4),2.2);
     for(const [x,z,w,d,h] of cargo)cast(x-w/2,x+w/2,z-d/2,z+d/2,h);
     for(const [x,z,h] of tanks)cast(x-1.83,x+1.83,z-1.55,z+1.55,h);
     cast(5.13,8.57,124.2,137.8,4);cast(-25,-11,132,141,7.45);
     cast(-29,-24,114.5,119.5,30);cast(-20,-16,115.1,118.9,36);
     cast(-6.5,6.5,89,89.63,5.76);c.fillStyle='#0d273d4d';c.fill();
     for(const [l,r,n,s] of decks)paint(l,n,r-l,s-n,'#081d3340');
     c.restore();
     panels.forEach(([title,en,tint],i)=>{
       c.save();c.translate(1024,128*i);
       paint(0,0,512,128,'#122632');paint(10,10,9,108,tint);paint(414,108,82,5,tint);
       c.fillStyle='#f5fafa';c.font='bold 51px "Microsoft YaHei",sans-serif';c.fillText(title,37,68,425);
       c.fillStyle=tint;c.font='bold 21px Arial,sans-serif';c.fillText(en,39,103,445);c.restore();
     });
   },mobile?1152:1536,mobile?768:1024);
   const atlas=mat(0xffffff,{map:tex.map});
   function panel(x,y,z,w,a,i){
     const ground=i<0,g=new T.PlaneGeometry(w,ground?58:w/4),uv=g.getAttribute('uv');
     for(let j=0;j<4;j++){
       const u=uv.getX(j),v=uv.getY(j);
       uv.setXY(j,ground?(1+u*1022)/1536:(1026+u*508)/1536,ground?v:1-(128*i+2+124*(1-v))/1024);
     }
     mesh(g,atlas,x,y,z,a,0,ground?-half:0);
   }
   panel(-19,F,117,66,0,-1);
   return panel;
 }
 // The steel service tower has a solid lift core and open braced bays.
 // Only the columns, platforms and umbilical arms interrupt high shots.
 const bays=8,bay=3.56;
 const umbilicals=[1,4,6];
 for(const i of [-1,1])for(const j of [-1,1])prop(tower+i*2.23,rz+j*2.23,.39,.39,U+4.16,bays*bay,false);
 prop(tower,rz,1.85,1.96,U+4.16,bays*bay,false);
 for(let i=1;i<=bays;i++){
   const h=U+4.16+i*bay;
   beam(tower-2.62,tower+2.62,rz-2.62,rz+2.62,h-.16,h+.16,false);
   if(umbilicals.includes(i))beam(tower+2.5,rx-1.98,rz-.57,rz+.57,h,h+.74,false);
 }
 function vehicle(K,D){
   const {T,mobile,mesh,box,beam}=K,{cyl,white,red,patch,hazard}=D;
   const n=mobile?16:24,p=mobile?10:14;
   function shell(x,z,spec,col,count=n){
     const path=spec.map(([r,h])=>new T.Vector2(r,h));
     mesh(new T.LatheGeometry(path,count),col,x,U,z);
   }
   function band(x,y,z,r,h,c,count=n){
     mesh(new T.CylinderGeometry(r,r,h,count,1,true),c,x,U+y,z);
   }
   function stripe(x,y,z,r,h,c,a,arc){
     mesh(new T.CylinderGeometry(r,r,h,4,1,true,a-arc/2,arc),c,x,U+y,z);
   }
   const ring=(r,width,h,c)=>mesh(new T.RingGeometry(r-width,r,40),c,rx,U+h,rz,0,0,-half);
   cyl(rx,(F+U-.2)/2,rz,3.08,U-F-.2,navy,n);
   for(const y of [.14,1.12,2.66,3.15])band(rx,F-U+y,rz,3.115,.12,y===1.12?orange:metal);
   for(let i=0;i<12;i++){
     const a=2*pi*i/12;
     box(rx+Math.sin(a)*3.09,F+1.66,rz+Math.cos(a)*3.09,.24,3.31,.2,steel,a);
   }
   patch(rx,F,rz,9.11,9.11);patch(rx,U,rz,10.39,10.39);
   ring(4.94,.11,.024,gold);ring(4.5,.056,.026,pearl);ring(3.96,.26,.027,orange);
   for(let i=0;i<12;i++){
     const a=2*pi*i/12,dx=Math.sin(a),dz=Math.cos(a);
     box(rx+4.67*dx,U+.031,rz+4.67*dz,.087,.019,.47,gold,a);
     box(rx+3.4*dx,U+.71,rz+3.4*dz,.62,1.34,.36,i%3?steel:orange,a);
     box(rx+3.49*dx,U+1.27,rz+3.49*dz,.37,.11,.19,i%3?white:red,a);
   }
   cyl(rx,U+.82,rz,3.48,1.64,dark,n);
   for(const [r,y,h,c] of [[3.58,.17,.22,steel],[3.55,1.49,.17,orange],[3.55,1.62,.1,metal]])cyl(rx,U+y,rz,r,h,c,n);
   // A slightly flared first stage and a rounded fairing distinguish the
   // central vehicle from the two shorter solid boosters in silhouette.
   shell(rx,rz,[[2.04,1.67],[2.09,2.2],[2.09,3.1],[2.03,3.78],[2.03,24.58],[2.33,25.31],
     [2.33,29.4],[2.29,30.2],[2.12,31.1],[1.78,32.15],[1.31,33.1],[.75,33.95],[.27,34.46],[0,34.66]],pearl);
   for(const [y,r,h,c] of [[2.62,2.106,.9,steel],[4.2,2.043,.17,orange],[7.04,2.041,.1,metal],
     [13.78,2.046,.28,metal],[17.68,2.043,1.15,navy],[18.4,2.046,.24,gold],
     [23.56,2.044,1.27,orange],[24.41,2.041,.2,navy],[25.47,2.345,.18,metal],
     [29.57,2.343,.13,navy]])band(rx,y,rz,r,h,c);
   for(let i=0;i<8;i++){
     const a=pi*i/4;
     stripe(rx,17.68,rz,2.064,1.14,pearl,a,.388);
     stripe(rx,4.03,rz,2.068,1.51,navy,a,.128);
   }
   for(const a of [0,pi]){
     stripe(rx,10.52,rz,2.055,8.43,azure,a,.48);
     stripe(rx,10.58,rz,2.069,8.43,orange,a+.30,.055);
     stripe(rx,27.45,rz,2.373,2.15,azure,a,.25);
     stripe(rx,27.23,rz,2.372,1.62,orange,a+.21,.11);
   }
   for(const side of [-1,1]){
     const x=rx+side*2.77;
     shell(x,rz,[[.81,1.67],[.81,2.92],[.78,3.62],[.78,15.3],[.74,15.84],[.55,16.52],[.17,17.27],[0,17.45]],light,p);
     for(const [r,y,h,c] of [[.834,2.5,1.33,steel],[.802,4.03,.29,orange],[.8,7.91,.13,metal],
       [.8,11.67,.14,metal],[.8,14.13,1.34,orange],[.803,15,.28,navy]])band(x,y,rz,r,h,c,p);
     for(const z of [-.778,.778])box(x,U+9.27,rz+z,.108,11.99,.07,pearl);
     for(const y of [4.35,12.44])box(rx+side*2.02,U+y,rz,1.26,.65,1.17,steel);
   }
   // Four structural shoes remain inside the circular thrust platform.
   for(const i of [-1,1])for(const j of [-1,1]){
     beam([rx+i*1.64,U+1.73,rz+j*2.19],[rx+i*1.23,U+3.06,rz+j*1.55],.31,orange);
   }
 }
 function serviceTower(K,D){
   const {box,beam,rod,sign,mobile}=K,{white,red,amber,hazard,patch}=D;
   const y0=U+4.16,roof=y0+bays*bay;
   patch(tower,F,rz,7,7);patch(tower,U,rz,7,7);
   for(const side of [-1,1]){
     for(const t of [-2.26,0,2.26]){
       box(tower+t,U+2.04,rz+side*2.527,.25,4.08,.11,metal);
       box(tower+side*2.535,U+2.04,rz+t,.12,4.08,.23,metal);
     }
     if(side<0)for(const y of [F+.7,U+.22,U+3.77])box(tower,y,rz,5.076,.24,5.11,y===F+.7?teal:orange);
     sign(tower,U+1.17,rz+side*2.565,3.76,.27,hazard,side>0?0:pi);
     for(let i=0;i<5;i++)box(tower+side*2.515,U+1.25+i*.37,rz,.094,.152,3.67,navy);
   }
   box(tower,y0+bay*bays/2,rz,1.85,bay*bays,1.96,metal);
   for(const side of [-1,1]){
     box(tower+side*.54,y0+bay*bays/2,rz-.997,.16,bay*bays,.12,orange);
     for(const s of [-1,1])box(tower+2.23*side,y0+bay*bays/2,rz+2.23*s,.39,bay*bays,.39,steel);
   }
   for(let i=0;i<=bays;i++){
     const y=y0+i*bay;
     box(tower,y,rz,5.24,.32,5.24,i===bays||i<2?orange:steel);
     box(tower,y+.18,rz,5.11,.064,5.11,light);
     if(i<bays)for(const side of [-1,1]){
       const s=i%2?1:-1;
       beam([tower+s*2.18,y,rz+side*2.23],[tower-s*2.18,y+bay,rz+side*2.23],.23,i%3===0?orange:light);
       beam([tower+side*2.23,y,rz+s*2.18],[tower+side*2.23,y+bay,rz-s*2.18],.23,metal);
       if(!mobile||side<0)box(tower,y+.98,rz+side*2.262,4.58,.078,.104,gold);
     }
     if(umbilicals.includes(i)){
       const x=tower+4.49;
       box(x,y+.37,rz,4.04,.74,1.14,orange);
       box(x,y+.81,rz,4.08,.16,1.24,steel);
       for(const s of [-1,1]){
         beam([tower+2.19,y+2.95,rz+s*.69],[tower+5.47,y+.83,rz+s*.49],.154,light);
         box(x,y+.34,rz+s*.582,3.59,.081,.052,white);
       }
     }
   }
   box(tower,roof+1.12,rz,4.18,1.86,3.81,pearl);
   box(tower,roof+1.23,rz,4.21,.57,3.86,navy);
   box(tower,roof+2.1,rz,4.75,.24,4.36,orange);
   for(const side of [-1,1]){
     const x=tower+side*1.78;
     rod([x,roof+2.1,rz],[x,roof+5.32,rz],.065,navy);
     box(x,roof+5.41,rz,.22,.27,.22,red);
     box(tower,roof-.213,rz+side*2.18,2.64,.12,.46,amber);
   }
 }
 function storage(K,D,panel){
   const {T,mobile,box,mesh,rod,sign}=K,{cyl,white,hazard,patch}=D;
   const n=mobile?12:20;
   for(const [x,z,h] of tanks){
     patch(x,F,z,6,6);
     const shape=[[1.95,0],[1.95,.56],[1.76,.7],[1.76,h-1.06],[1.6,h-.62],[1.17,h-.23],[.55,h],[0,h]];
     mesh(new T.LatheGeometry(shape.map(p=>new T.Vector2(...p)),n),light,x,F,z);
     for(const [dy,r,t,c] of [[.32,1.98,.58,steel],[1.3,1.78,.26,orange],[h-.98,1.78,.15,steel],[h-2.06,1.78,.84,azure]])cyl(x,F+dy,z,r,t,c,n);
     cyl(x,F+h+.137,z,.45,.31,steel,10);
     rod([x,F+h+.29,z],[x+4.53,F+h+.29,z],.14,metal);
     rod([x+4.53,F+h+.29,z],[x+4.53,F+5.4,z],.14,metal);
     for(const t of [-.33,.33])box(x-1.8,F+(h-.55)/2,z+t,.105,h-.55,.119,steel);
     for(let i=0;i<(h-1.1)/.39;i++)box(x-1.78,F+.41+i*.39,z,.088,.06,.74,gold);
   }
   for(const s of [-1,1]){
     cyl(11.23+.274*s,F+5.53,121.5,.26,39,s===1?orange:metal,10,0,half);
   }
   for(const z of [104,117,123,139])box(11.23,F+5.16,z,1.34,.29,.85,steel);
   // Tangent end caps share the rounded ground footprint of the vessel.
   const tankX=6.85,y=F+2.22;
   const profile=[[0,-7.25],[.91,-7],[1.48,-6.49],[1.74,-5.81],[1.74,5.81],[1.48,6.49],[.91,7],[0,7.25]];
   mesh(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n),pearl,tankX,y,131,0,0,half);
   for(const z of [126,128.5,131,133.5,136]){
     cyl(tankX,y,z,1.765,.33,z===131?orange:steel,n,0,half);
     box(tankX,F+.48,z,3.14,.96,.42,steel);box(tankX,F+.22,z,3.28,.14,.47,orange);
   }
   patch(tankX,F,131,6.53,19.5);panel(5.03,F+2.28,131,3,-half,4);
   box(5.11,F+2.28,131,.1,.91,3.17,navy);
   sign(5.02,F+1.75,130.99,3.1,.17,hazard,-half);
   for(const z of [125.5,136.5])box(5.14,F+2.2,z,.13,.15,.54,white);
 }
 function draw(K,G,D){
   const {box,sign,beam}=K,{patch,white,amber,hazard,screen}=D;
   box(-19,F-.117,117,66,.208,58,steel);
   const panel=markings(K);
   for(const [l,r,n,s] of decks){
     const w=r-l,d=s-n,x=(l+r)/2,z=(n+s)/2;
     box(x,U-.37,z,w-.075,.35,d-.072,navy);
     for(const a of [-1,1]){
       box(x,U-.22,z+a*(d/2-.05),w,.156,.128,metal);
       box(x+a*(w/2-.05),U-.22,z,.13,.156,d,metal);
       box(x,U+.011,z+a*(d/2-.34),w-.58,.018,.09,gold);
       box(x+a*(w/2-.34),U+.011,z,.094,.018,d-.6,gold);
     }
     for(let i=0;i<Math.floor(w/3.2);i++)box(l+1.6+i*3.2,U-.56,z,.115,.05,d-.3,steel);
   }
   for(const [x,z] of pillars){
     box(x,F+.25,z,.76,.49,.76,navy);box(x,F+1.02,z,.697,.17,.697,gold);
     box(x,U-.7,z,.75,.31,.75,metal);
   }
   for(const [x,z,w,d] of cargo)patch(x,F,z,w+1.44,d+1.28);
   vehicle(K,D);serviceTower(K,D);storage(K,D,panel);
   // Approach signage has a destination on each face. From the northern
   // bridge the rocket remains visible through the opening below the fascia.
   panel(0,F+5.56,88.85,5.24,pi,0);panel(0,F+5.56,89.75,5.24,0,5);
   for(const t of [-1,1]){
     box(t*6.33,F+2.33,89.3,.735,4.66,.786,metal);
     box(t*6.33,F+1.03,89.3,.752,.38,.794,orange);
     box(t*6.33,F+4.65,89.3,.759,.35,.806,gold);
     beam([t*6.33,F+3.56,89.3],[t*4.87,F+4.88,89.3],.18,steel);
     box(t*4.57,F+5.57,89.3,3.1,.22,.92,orange);
     box(t*6.56,F+5.88,87.43,.15,.61,2.95,orange);
     box(t*5.91,F+5.39,87.43,.29,.49,2.95,steel);
     box(t*3.36,F+5.56,87.43,.19,.11,2.29,white);
     box(t*5.35,F+4.83,89.3,1.41,.11,.62,white);
   }
   for(const [x,z,angle,id] of [[-36.1,90.35,0,7],[6.33,89.76,0,6]]){
     box(x,F+2.72,z,3.21,.856,.11,navy);panel(x,F+2.72,z+.071,3.1,angle,id);
     if(id===7)box(x,F+1.32,z,.159,2.64,.158,steel);
   }
   // Workshop shutter surrounds, rack, skylights and control surfaces.
   for(const [x,z,w,angle,id] of [[-42,109,4.6,pi,1],[-42,125,4.6,0,1],[-36,116,5,half,1],[-18,132,4,pi,3],[-25,136.5,4,-half,3]]){
     const y=id===1?F:U,c=Math.cos(angle),s=Math.sin(angle);
     for(const t of [-1,1])box(x+c*t*w*.5,y+1.59,z-s*t*w*.5,.175,3.18,.326,navy,angle);
     box(x,y+2.91,z,w,.122,.405,orange,angle);
     box(x,y+2.832,z,w-.7,.043,.19,white,angle);
     panel(x+.215*s,y+3.185,z+.215*c,2.03,angle,id);
   }
   panel(-26.52,U+2.88,114.435,3.85,pi,2);
   panel(-26.52,U+2.88,119.565,3.85,0,2);
   for(const z of [110.05,121.81])for(const x of [-46.2,-36.94])box(x,U-.626,z,.32,.081,1.63,white);
   for(let i=0;i<5;i++){
     const z=113.75+i*1.09;
     box(-45.26,F+1.36,z,.062,2.16,1,navy);
     for(const y of [1,1.44,1.88])box(-45.217,F+y,z,.029,.16,.66,metal);
     box(-45.231,F+2.19,z,.027,.078,.19,i===3?amber:white);
   }
   box(-39.51,F+1.007,120.71,3.31,.091,1.29,metal);
   sign(-45.176,F+1.49,116,1.68,.84,screen,half);
   for(const x of [-21.98,-14.07]){
     box(x,U+1.011,139.69,4.86,.093,1.25,metal);
     box(x,U+2.12,140.7,3.04,.93,.13,navy);sign(x,U+2.12,140.625,2.92,.8,screen,pi);
     for(const side of [-1,1]){
       box(x+side*1.17,U+1.105,139.43,1.1,.083,.54,dark);
       box(x+side*1.17,U+3.523,136.22,.26,.096,4.71,white);
     }
   }
   for(const z of [134.1,137.73])box(-11.13,U+.98,z,.36,.109,3.9,pearl);
   for(const x of [-22.5,-13.5])box(x,U+.98,132.13,5,.109,.36,pearl);
   box(-18,U+3.91,136.5,14.71,.087,9.2,metal);
   for(const x of [-24,-12])box(x,U+4.31,139,1.31,.79,2.96,navy);
   for(const [x,z] of [[-17.5,108.17],[-44,109.15]])box(x,U+.033,z,3.93,.021,.148,amber);
   for(const x of [-9.15,-24.82])box(x,U+.033,x===-9.15?117:136.5,.153,.021,3.93,amber);
   for(const x of [-26.22,-11.8])sign(x,U-.323,107.974,3.56,.29,hazard,pi);
 }
 return {names,level,zone,draw,points};
}
