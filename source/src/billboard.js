'use strict';
// A single emissive texture for the north-facing screen.
function createBillboard(K){
 return K.stamp((c,w,h)=>{
   let seed=756833;
   const rand=()=>(seed=Math.imul(seed,16807)>>>0)/4294967296;
   const field=Float32Array.from({length:65536},rand);
   function noise(x,y){
     const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
     const u=a*a*(3-2*a),v=b*b*(3-2*b),row=(j&255)*256,next=((j+1)&255)*256;
     return (1-v)*((1-u)*field[row+(i&255)]+u*field[row+((i+1)&255)])+
       v*((1-u)*field[next+(i&255)]+u*field[next+((i+1)&255)]);
   }
   const sky=c.createImageData(w/2,h/2),p=sky.data;
   // Atmosphere follows the limb of the planet, cut by turbulent cloud bands.
   for(let x=0;x<w;x+=2){
     const horizon=265-.37*x+.00017*x*x;
     for(let y=0;y<h;y+=2){
       const i=2*x+y*w,d=y-horizon,u=x*.011,v=(y+.31*x)*.017;
       const f=noise(u*.42,v*.36)*.52+noise(u,v)*.26+noise(u*2.8,v*2.4)*.13+
         noise(u*7.3,v*7.3)*.065+noise(u*16,v*16)*.04;
       const cloud=Math.max(0,Math.min(1,(f-.395)*2.95))*Math.min(1,Math.max(.07,d*.018));
       const rim=Math.exp(-Math.abs(d)/29),glow=Math.exp(-Math.abs(d)/150);
       const light=cloud*146+rim*67+glow*21+f*9+rand()*8;
       p[i]=3+light*.77;p[i+1]=21+light+glow*20;p[i+2]=45+light*1.075+glow*24;p[i+3]=255;
     }
   }
   c.putImageData(sky,0,0);
   c.drawImage(c.canvas,0,0,w/2,h/2,0,0,w,h);
   const grad=(x,y,X,Y,...colors)=>{
     const g=c.createLinearGradient(x,y,X,Y);
     colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
   };
   function poly(color,...pts){
     c.fillStyle=color;c.beginPath();c.moveTo(pts[0],pts[1]);
     for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
     c.closePath();c.fill();
   }
   function line(col,size,...pts){
     c.beginPath();c.moveTo(pts[0],pts[1]);
     for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
     c.lineWidth=size;c.strokeStyle=col;c.stroke();
   }
   function oval(col,x,y,rx,ry,angle=0){
     c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.fill();
   }
   function glow(x,y,size,col){
     const g=c.createRadialGradient(x,y,0,x,y,size);
     g.addColorStop(0,col);g.addColorStop(1,'#c9f8ff00');oval(g,x,y,size,size);
   }
   for(let i=0;i<790;i++)oval('#c7eaff99',rand()*w,rand()*265,.3+rand(),.3+rand());
   glow(837,72,240,'#b6edff88');
   poly('#eefaff',0,0,428,0,0,222);
   poly('#164168',0,212,432,0,449,0,0,222);
   poly('#41e1df',0,0,145,0,0,72);
   poly('#11324c',0,0,108,0,0,54);
   poly('#09274092',712,500,1385,0,1900,0,1900,500);
   poly('#1b7193',1018,500,1630,0,1900,0,1900,500);
   poly(grad(1500,20,1600,500,'#53efef','#18cbd3','#26e1e6'),1094,500,1666,0,1900,0,1900,500);
   poly('#073e63',1054,500,1195,386,1900,386,1900,429,1231,427,1146,500);
   poly('#073e63',1340,500,1397,449,1900,449,1900,500);
   poly('#167e9a',1382,500,1417,466,1900,466,1900,500);
   for(let i=0;i<5;i++)line('#67efea9c',1,1390+44*i,379,1778+44*i,9);
   line('#9bfeff',3,974,493,1577,0);
   // Orbital shuttle. Exterior panels are drawn from the far wing forwards.
   const shade='#082233',ink='#061b2a',edge='#8ed2dc';
   c.save();c.translate(-25,18);
   const skin=grad(854,100,923,350,'#bfe9ed','#43859d','#246682','#113b55','#071928');
   poly(skin,755,247,1118,19,1194,27,1060,200,1135,239);
   poly('#8abecb',791,231,1118,19,1142,22,915,188);
   poly('#153c50',942,189,1139,48,1162,54,1094,163);
   line('#62c4d2',3,983,167,1159,31);
   poly('#143b54',582,233,647,109,807,87,849,103,838,167);
   poly('#acd9e2',621,158,646,108,808,86,773,105);
   poly('#234c61',527,288,539,174,705,137,790,204,695,302);
   poly(skin,424,191,587,138,779,156,1129,132,1338,160,1572,127,1740,118,1776,143,1742,161,1431,193,1245,240,1190,352,913,398,681,377,519,340);
   // Flight deck, stepped dorsal spine and small sensor pods.
   poly('#9ecfdd',790,157,1116,131,1337,159,1572,127,1740,118,1712,129,1298,179,1105,159);
   poly(ink,1108,146,1200,142,1228,159,1193,161);
   poly('#376681',1090,137,1153,112,1191,115,1204,140);
   poly('#bbdfe9',1090,137,1153,112,1191,115,1148,120);
   poly('#11344c',1157,120,1189,123,1199,137,1133,137);
   for(let i=0;i<4;i++){
     const x=1340+i*80,y=160-i*10;
     poly('#153046',x,y,x+17,y-19,x+42,y-18,x+62,y-2);
     line('#92cdcf',3,x+1,y,x+17,y-20,x+40,y-19);
   }
   // Tapered wing and dark underside.
   poly('#071a2a',880,271,1273,212,1350,207,1734,143,1776,143,1749,167,1387,237,1168,375,1114,457,965,502,856,439);
   poly(grad(1312,118,1380,257,'#91cdd8','#2c8298','#215670','#0e344e'),954,256,1145,163,1272,196,1739,126,1745,149,1383,231,1174,357);
   poly('#538fa4',1192,218,1514,160,1669,142,1360,215);
   poly('#0b293b',1240,201,1331,193,1396,188,1339,206);
   for(let i=0;i<10;i++)line('#061b29ba',4,1402+i*28,168-i*4,1416+i*28,206-i*6);
   for(let i=0;i<7;i++)line('#9de6f0',2,1236+i*13,250-i*2,1274+i*13,244-i*2);
   poly('#10354b',1138,212,1246,254,1200,331,1122,359,1003,332);
   poly('#41869b',950,248,1116,189,1222,233,1110,242,1040,291);
   poly('#84bdcc',1069,232,1085,212,1137,213,1169,227,1110,234);
   poly('#0e2a3b',904,280,1054,264,1134,354,1114,457,965,502,888,435);
   poly('#255068',906,317,1053,297,1087,365,990,416,922,408);
   for(let i=0;i<12;i++)line('#081c2e',4,952+i*10,313-i,979+i*10,386-i*2);
   poly('#091828',906,307,943,352,959,404,936,421,803,351);
   poly('#0d3145',480,265,670,288,909,255,906,362,779,392,596,366,436,330);
   for(let i=0;i<14;i++){
     const x=502+i*23,y=327+i*2;
     line(ink,11,x,y,x+7,y+35);line('#468494',3,x,y,x+7,y+35);
   }
   poly('#32586a',670,370,795,373,903,478,851,490);
   poly('#12293c',636,370,718,367,852,489,790,478);
   // Cylindrical body and layered armour.
   const barrel=grad(496,138,520,326,'#80b7cb','#548ba4','#265d78','#113349','#041321');
   poly(barrel,371,174,568,131,811,136,930,176,949,242,851,304,603,336,390,328,307,285,306,217);
   poly('#a0cfdc',319,210,375,172,550,138,622,134,468,159);
   poly('#458ca7',381,179,504,155,580,163,557,181,409,193);
   poly('#0c273d',316,265,428,285,535,295,568,327,389,328,311,287);
   poly(grad(297,158,406,319,'#356c88','#0e354a','#061825'),297,230,320,204,368,207,400,239,414,317,380,333,313,313,296,281);
   line('#628e9e',4,312,225,362,224,390,245);
   line('#223e50',4,401,182,431,213,448,299,437,323);
   line('#1e3546',3,522,150,560,196,585,300,572,331);
   line('#98c9db',2,532,150,567,194,591,303);
   for(let i=0;i<9;i++){
     const x=435+i*10;
     line('#122f45',4,x,207-i,x+5,236-i);
   }
   poly('#1d4055',586,174,742,154,792,184,801,274,622,307);
   poly('#3f778b',591,180,741,160,769,184,754,254,621,268);
   for(let i=0;i<7;i++)line('#0f3549',6,620+i*14,284-i*2,626+i*14,299-i*2);
   c.save();c.translate(637,240);c.rotate(-.1);
   c.fillStyle='#112e41';c.font='900 67px Arial';c.fillText('09',0,0);c.restore();
   for(let i=0;i<12;i++)oval('#aad9e4',593+i*13,169-i*1.4,1.6,1.6);
   // Circular engine assembly, recesses and cooling ribs.
   function engine(x,y,s){
     c.save();c.translate(x,y);c.scale(s,s);c.rotate(-.18);
     const ring=grad(-73,-65,66,77,'#d2efed','#668fa0','#17435d','#0b293b','#49748a');
     poly(grad(0,-87,0,87,'#aad8de','#31536c','#071b29'),0,-88,112,-68,165,-28,155,28,110,59,0,88);
     for(let i=0;i<6;i++)oval('#102837',69-i*11,0,66,75+i*2);
     oval(ring,0,0,77,91);
     oval('#0c2438',-4,0,70,83);
     oval(ring,-5,0,63,77);
     for(let j=0;j<32;j++){
       const a=j*Math.PI/16;
       line(j%3===0?'#bbebee':'#274051',3,63*Math.cos(a)-4,78*Math.sin(a),70*Math.cos(a)-4,84*Math.sin(a));
     }
     for(let j=0;j<7;j++){
       const a=j*Math.PI/3,px=j===6?-6:36*Math.cos(a)-6,py=j===6?0:44*Math.sin(a);
       oval('#97b5c1',px-2,py,19,23);oval('#061722',px+1,py,18,22);
       oval('#214159',px+4,py+3,12,15);oval('#061423',px+2,py+1,11,13);
     }
     c.restore();
   }
   engine(874,210,1.19);engine(908,350,.58);engine(1721,122,.27);
   for(let i=0;i<7;i++)line('#aecbd7',2,1005+i*11,157,1018+i*11,169);
   glow(803,128,77,'#ddfbfe86');glow(1175,129,60,'#d3efff73');
   line('#d0f7ffb0',1,582,157,959,110);
   c.restore();
   // Wordmarks stay legible when viewed from the stairs.
   c.save();c.translate(341,101);c.transform(1.39,0,-.12,1,0,0);
   c.shadowColor='#08273e';c.shadowBlur=12;c.fillStyle='#f0fcff';
   c.font='900 63px Arial';c.fillText('HΛWK',0,0);c.restore();
   c.save();c.translate(1354,65);c.fillStyle='#eafcff';c.font='900 30px Arial';
   for(const [i,ch] of [...'COSMODROME'].entries()){
     if(i===5)c.fillStyle='#10465c';
     c.fillText(ch,i*49,0);
   }
   c.restore();
   for(let i=0;i<18000;i++){
     c.fillStyle=i%2?'#edffff14':'#01162914';
     c.fillRect(rand()*w,rand()*h,1+rand()*2,1);
   }
 },1900,500);
}
