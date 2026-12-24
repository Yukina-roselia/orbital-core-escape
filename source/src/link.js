'use strict';
function buildSkywalk(K,passage){
 const {T,mat,tile,stamp,box,sign,beam,rod}=K,pi=Math.PI,y=13.4;
 const steel='#303943',trim='#181e23',stone=tile('#797671',4,2),mid='#737b83',amber='#ad541d',white='#c6c6bf';
 const ice=mat('#d1dae1',{emissive:0x303030}),strip=new T.MeshBasicMaterial({color:0xfff9e2});
 const glass=mat('#578391',{transparent:true,opacity:.12,depthWrite:false,side:T.DoubleSide});
 const lit=stamp((ctx,w,h)=>{
   let g=ctx.createLinearGradient(0,0,w,h);
   g.addColorStop(0,'#ffeb6a');g.addColorStop(.35,'#ffcc00');g.addColorStop(1,'#ef6724');
   ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
   ctx.fillStyle='#fffbd8';ctx.font='italic 900 78px Arial';ctx.fillText('SOL',22,125);ctx.fillRect(24,143,55,7);
   ctx.strokeStyle='#fff5bc';ctx.lineWidth=15;ctx.beginPath();ctx.arc(156,337,130,0,pi*2);ctx.stroke();ctx.lineWidth=4;
   for(let i=0;i<12;i++){
     let a=i*pi/6;ctx.beginPath();ctx.moveTo(156+Math.cos(a)*32,337+Math.sin(a)*32);ctx.lineTo(156+Math.cos(a)*120,337+Math.sin(a)*120);ctx.stroke();
   }
   ctx.font='bold 20px Arial';ctx.fillText('O R A N G E',22,490);
 },256,512);
 function vending(x,z,side){
   box(x,y+1.21,z,.76,2.42,1.39,trim);
   box(x,y+1.24,z,.78,2.35,1.36,'#525657');
   box(x+side*.405,y+1.22,z,.056,2.32,1.29,trim);
   sign(x+side*.44,y+1.29,z+.146*side,.92,2.1,lit,side*pi/2);
   box(x+side*.446,y+1.38,z-.47*side,.043,.33,.22,steel);
   box(x+side*.477,y+1.46,z-.47*side,.017,.08,.18,ice);
 }
 function floor(x,z,w,d,paving,ceiling){
   box(x,y-.11,z,w,.22,d,paving);box(x,y+4.08,z,w,.2,d,ceiling);
 }
 function wall(x,z,w,d,c,band=0){
   box(x,y+1.99,z,w,4,d,c);box(x,y+.087,z,w+.02,.174,d+.02,steel);
   if(band)box(x,y+.58,z,w+.016,.86,d+.016,band);
 }
 const etched=privacyBand(K);
 function windowWall(x1,z1,x2,z2,n){
   const dx=(x2-x1)/n,dz=(z2-z1)/n;
   for(let i=0;i<=n;i++){
     const x=x1+i*dx,z=z1+i*dz;
     box(x,y+2,z,.128,4,.128,steel);
     if(i===n)break;
     box(x+dx/2,y+2,z+dz/2,dx||.027,3.78,dz||.027,glass);
     // Fixed glass has a subtle printed band at eye level and a low rail.
     sign(x+dx/2-(dz?.022:0),y+1.31,z+dz/2-(dx?.022:0),dx||dz,.775,etched,dz?-pi/2:pi);
     box(x+dx/2,y+.897,z+dz/2,dx||.1,.071,dz||.1,steel);
     box(x+dx/2,y+.85,z+dz/2,dx||.061,.026,dz||.061,x1===-14.8?'#347797':'#b68145');
     for(let h of [.11,3.89])box(x+dx/2,y+h,z+dz/2,dx||.15,.22,dz||.15,steel);
   }
 }
 function bin(x,z,w,h,d){
   box(x,y+h/2,z,w,h,d,'#454d51');
   for(let k=0;k<=5;k++)box(x,y+h*(k+.25)/6,z,w+.026,.047,d+.026,'#222b31');
   for(let f of [-1,1])for(let s of [-1,1])box(x+f*w*.49,y+h/2,z+s*d*.49,.09,h+.018,.09,trim);
 }
 // Orange gallery above the observation bay.
 floor(-27.75,-30,17.5,4,tile('#706e69',15,3),stone);
 wall(-36.5,-30,.2,4,stone,amber);wall(-24.5,-32,11,.19,stone,amber);
 box(-27.75,y+.009,-30,17.4,.015,2.6,'#ca6728');
 for(let i=0;i<3;i++){
   const x=-28.35+i*2.39;
   box(x,y+2.03,-31.85,2.38,2.3,.14,trim);
   box(x,y+2.03,-31.75,2.25,2.14,.079,i===1?'#5c4032':'#403737');
   box(x,y+.9,-31.7,2.36,.1,.13,mid);
 }
 windowWall(-36.45,-28,-23,-28,5);
 floor(-21,-24,4,8,tile('#706e69',3,7),stone);
 windowWall(-23,-28,-23,-20,3);
 box(-21,y+.008,-24,2.5,.014,8,amber);
 // Window-side bay at the end of the orange gallery. The four floor
 // panels leave the exact same void as the walk surface and collision.
 const access=labPoolAccess(),well=access.well;
 const landingTile=tile('#68635b',3,2),warning=mat(0xf7b73d,{emissive:0x542e08});
 for(const [l,r,n,s] of access.slabs)
   box((l+r)/2,y-.11,(n+s)/2,r-l,.22,s-n,landingTile);
 box(-22.3,y+4.08,-17.25,6.6,.2,5.5,stone);
 windowWall(-25.6,-20,-25.6,-14.5,2);
 windowWall(-25.6,-20,-23,-20,1);
 wall(-22.3,-14.5,6.6,.16,stone,amber);
 // Share the back of the white passage wall instead of drawing a second wall.
 box(-19.103,y+2,-17.26,.022,3.98,5.44,stone);
 box(-19.121,y+.59,-17.26,.018,.89,5.44,amber);
 box(-19.13,y+.087,-17.26,.027,.174,5.44,steel);
 box(-21,y+.008,-17.28,2.5,.014,5.44,amber);
 box(-22.771,y+.008,access.z,1.04,.014,1.68,amber);
 // Black edge trim, hazard paint and a recessed light at the head of the ladder.
 for(const u of [well.x1,well.x2]){
   const x=u+(u===well.x1?-.065:.065);
   box(x,y-.085,access.z,.13,.258,2.42,trim);
   for(let j=0;j<10;j++)box(x,y+.049,well.z1+.112+j*.221,.117,.012,.121,warning,-.48);
 }
 for(const v of [well.z1,well.z2]){
   const z=v+(v===well.z1?-.066:.066);
   box(access.x,y-.085,z,1.8,.258,.13,trim);
   for(let j=0;j<8;j++)box(well.x1+.112+j*.225,y+.049,z,.108,.012,.123,warning,-.48);
   box(access.x,y-.23,z,1.96,.065,.13,steel);
   box(access.x,y-.27,z,1.23,.027,.081,strip);
 }
 box(-25.572,y-.23,-17.25,.182,.42,5.51,steel);
 box(-25.669,y-.27,-17.25,.027,.066,5.32,warning);
 box(-25.692,y-.19,access.z,.063,.52,1.77,trim);
 for(const x of [-24.2,-20.18]){
   box(x,y+.35,-14.64,1.04,.44,.084,trim);
   box(x,y+.37,-14.699,.94,.27,.056,strip);
 }
 for(const v of [-16.4,-20.27,-24.04]){
   box(-21,y+3.915,v,1.56,.125,.36,steel);
   box(-21,y+3.84,v,1.34,.031,.238,strip);
 }
 for(let j=0;j<3;j++)for(const f of [-1,1])
   box(-21+f*.176,y+.021,-18.68-j*.412,.438,.009,.067,warning,-f*.57);
 wall(-19,-29.4,.2,5.2,stone,amber);wall(-19,-22.2,.2,4.4,stone,amber);
 box(-19,y+3.61,-25.6,.24,.78,2.4,stone);
 for(let f of [-1,1])box(-19,y+1.55,-25.6+1.21*f,.38,3.1,.14,steel);
 box(-19,y+3.11,-25.6,.38,.22,2.59,trim);
 // Glass leaves retract into the wall pockets on both sides.
 for(let f of [-1,1]){
   box(-18.96,y+1.54,-25.6+f*1.125,.075,3.07,.075,mid);
   box(-18.86,y+1.73,-25.6+f*1.208,.105,1.56,.046,strip);
 }
 box(-19,y+.012,-25.6,.27,.022,2.32,trim);
 box(-19,y+.027,-25.6,.08,.01,2.21,amber);
 function plaque(caption,code){
   return stamp((c,w,h)=>{
     c.fillStyle='#1e2b34';c.fillRect(0,0,w,h);
     c.fillStyle='#ffad4e';c.fillRect(0,0,16,h);
     c.fillStyle='#f6f4ee';c.font='bold 86px "Microsoft YaHei",sans-serif';c.fillText(caption,48,110);
     c.fillStyle='#95d9f7';c.font='bold 34px Arial';c.fillText(code,52,167);
   },640,208);
 }
 sign(-25.729,y-.19,access.z,1.57,.46,plaque('爬梯上楼','H2    /    LADDER'),-pi/2);
 sign(-19.13,y+1.91,access.z,2.55,.79,plaque('← 总裁室','EXECUTIVE    /    LINK'),-pi/2);
 sign(-23.58,y+1.535,-14.598,2.75,.87,plaque('↓ 实验池','H2    /    LADDER DOWN'),pi);
 sign(-18.85,y+3.56,-25.6,1.89,.61,plaque('浮力室','H2   /   BUOYANCY    03'),pi/2);
 sign(-19.15,y+3.56,-25.6,1.89,.61,plaque('总裁室','EXECUTIVE   /   LINK'),-pi/2);
 sign(-33,y+3.53,-31.79,2.38,.73,plaque('观察室  ↓','02   /   CONTROL ROOM'));
 sign(-19.16,y+3.49,-10.3,1.81,.59,plaque('浮力室  ←','H2   /   BUOYANCY'),-pi/2);
 sign(-18.84,y+3.49,-10.3,1.81,.59,plaque('总裁室','EXECUTIVE   /   03'),pi/2);
 vending(-22.64,-31.42,-1);
 bin(-27.6,-31.12,1.08,.57,.69);bin(-19.8,-23.85,.92,1.95,.78);
 for(let x of [-34,-29,-24,-20]){
   box(x,y+3.91,-30,.72,.09,.41,trim);box(x,y+3.85,-30,.58,.03,.28,strip);
 }
 // The white connection runs south, with the north plaza to the left.
 floor(-16.9,-17.97,4.2,18.06,tile('#c4c4c4',4,18),'#5b626a');
 wall(-16.9,-27,4.2,.16,ice);windowWall(-14.8,-27,-14.8,-10,7);
 wall(-14.8,-9.47,.13,1.06,ice);
 // The corridor bends to the left toward H2. The sign is visible on approach.
 box(-16.9,y+.48,-26.907,4.17,.619,.045,'#245775');
 box(-16.9,y+.846,-26.89,4.16,.048,.05,'#458caf');
 for(let i=0;i<4;i++)box(-18.71+i*1.2,y+2.35,-26.91,.022,3.04,.034,mid);
 box(-16.91,y+2.25,-26.869,3.11,1.044,.104,trim);
 sign(-16.91,y+2.25,-26.809,3, .98,plaque('←  浮力室','H2   /   BUOYANCY    03'));
 box(-16.91,y+3.74,-26.73,3.76,.188,.44,steel);
 box(-16.91,y+3.64,-26.63,2.64,.041,.132,strip);
 // Lead-in strip follows the bend and ends on the recessed door track.
 box(-16.56,y+.012,-18.41,.081,.018,13.96,'#397c9f');
 box(-17.7,y+.012,-25.42,2.35,.018,.081,'#397c9f');
 for(let j=0;j<3;j++)for(const q of [-1,1]){
   const z=-24.98+j*.41;
   box(-16.56+q*.18,y+.017,z,.44,.017,.061,'#397c9f',-q*.55);
 }
 // This opening goes directly into the white spawn hall. Keep the blue
 // vestibule around the corner open as a second way through.
 const {left,right,z:doorZ,top}=passage,center=(left+right)/2,width=right-left;
 for(const [l,r] of [[-19,left],[right,-14.8]])wall((l+r)/2,doorZ-.34,r-l,.09,white);
 box(center,y+(top+4)*.5,doorZ,width,4-top,.85,white);
 for(const x of [left-.055,right+.055]){
   box(x,y+top/2,doorZ,.134,top,.93,steel);
   for(const f of [-1,1])box(x,y+1.62,doorZ+f*.474,.036,2.28,.016,strip);
 }
 box(center,y+top+.052,doorZ,width+.24,.131,.94,trim);
 box(center,y+.008,doorZ,width,.015,.9,steel);
 for(const f of [-1,1])box(center,y+.018,doorZ+f*.385,width,.005,.05,'#ffad4e');
 sign(center,y+3.56,doorZ-.436,1.91,.62,plaque('总裁室  ←','EXECUTIVE   /   03'),pi);
 sign(center,y+3.56,doorZ+.436,1.91,.62,plaque('浮力室','BUOYANCY   /   03'));
 wall(-19,-15.8,.18,8.4,white);
 box(-19,y+3.55,-10.3,.18,.9,2.6,white);
 for(let f of [-1,1])box(-19,y+1.58,-10.3+f*1.3,.29,3.16,.16,steel);
 box(-19,y+3.09,-10.3,.35,.19,2.71,steel);
 for(let z=-25.85;z<-7;z+=2.9){
   box(-16.45,y+3.95,z,.16,.065,2.89,steel);
   box(-16.45,y+3.896,z,.055,.027,1.5,strip);
   if(z>-24.3&&z<-11.7)box(-18.9,y+1.98,z,.018,3.96,.021,mid);
 }
 vending(-18.39,-19.3,1);
 for(let z of [-21.2,-16.73,-12.34]){
   box(-18.59,y+1.97,z,.98,3.94,.27,ice);
   box(-18.53,y+.09,z,1.13,.18,.34,steel);
 }
 for(let f of [-1,1])for(let j of [-1,1])box(-18+f*.68,y+1.27,-15.33+j*1.06,.081,2.54,.081,trim);
 for(let k=0;k<3;k++){
   box(-18,y+.04+k*.83,-15.33,1.42,.09,2.18,steel);
   for(let j=0;j<3;j++){
     const z=-16.016+j*.689;
     box(-18,y+.48+k*.83,z,1.29,.765,.65,k===1?'#868d93':'#a7a5a1');
     box(-18,y+.48+k*.83,z,1.32,.777,.038,'#3c5065');
   }
 }
 beam([-18.64,y+.18,-16.4],[-18.64,y+2.42,-14.26],.039,trim);
 bin(-15.46,-10.01,1.13,1.82,1.14);
 // Recessed blue-striped vestibule, before the playable west passage.
 K.layer('vestibule');
 floor(-20.92,-8.76,3.84,6.8,tile('#a8b1b0',3,6),'#808586');
 const blue='#05465e';
 wall(-20.92,-12.16,3.86,.19,white,blue);wall(-22.84,-8.74,.18,6.82,white,blue);
 wall(-20.92,-5.36,3.86,.17,white,blue);wall(-19,-8.24,.19,1.58,white,blue);
 for(const z of [-7.46,-5.4])box(-19.11,y+1.5,z,.26,3,.15,steel);
 box(-19.09,y+3.48,-6.43,.25,1,2.15,steel);
 box(-19.1,y+.012,-6.43,.27,.024,2.15,steel);
 bin(-22.12,-8.92,1.19,2.01,1.11);
 for(let z of [-10.27,-6.61])box(-20.6,y+3.91,z,.78,.08,.42,strip);
 box(-20.12,y+.04,-5.55,.54,.07,.07,mat('#158940',{emissive:0x18d24a}));
}
