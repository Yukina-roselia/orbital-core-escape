'use strict';
// At grade, looking south: H2 is on the right and H1 on the left. The
// executive floor is above the service court, with an open view under it.
function buildCourt(K,G,plan,A){
 const {T,box,beam,mesh,rod,stamp,sign,layer,tile}=K;
 const {patch,pool,cyl,signpost,hazard,white,blue,acid,amber,deck}=A;
 const pi=Math.PI,half=pi*.5,steel=0x394655,gunmetal=0x28333e,shadow=0x15222e,
   alloy=0x93a4b2,porcelain=0xe1e4de,orange=0xf6ab26,lemon=0xd3a62f,
   jade=0x4a9d2e,navy=0x175783,glass=0x204761,trim=0xbac1c1;
 const B=-5.4,C=-7.34;
 const sides=[-1,1];
 // Tall directional graphics are drawn locally and remain legible offline.
 const emblem=(background,letter)=>stamp((c,w,h)=>{
   c.fillStyle=background;c.fillRect(0,0,w,h);
   c.fillStyle='#fff';c.fillRect(4,0,7,h);
   for(let i=0;i<4;i++){
     c.beginPath();c.moveTo(12,h-130-i*45);c.lineTo(w,h-230-i*45);
     c.lineTo(w,h-207-i*45);c.lineTo(12,h-107-i*45);c.fill();
   }
   c.font='bold 90px Arial';c.fillText(letter,22,103,w-40);
   c.save();c.translate(111,125);c.rotate(half);c.font='bold 29px Arial';
   c.fillText('O R B I T A L    /    R E S E A R C H',0,0,424);c.restore();
 },160,1024);
 const flags=[emblem('#1f77b1','H3'),emblem('#399535','H4')],
   labFlags=[emblem('#247cc3','H2'),emblem('#4a9c32','H1')];
 const steelPanel=tile(0xb7c0c2,4,3);
 function crown(x,y,z,w,d,h,m,azimuth=false){
   box(x,y,z,w,h,d,m);box(x,y+h*.5+.117,z,w+.26,.234,d+.23,trim);
   box(x,y-h*.5-.085,z,w+.3,.17,d+.31,shadow);
   const span=azimuth?d:w,n=Math.ceil(span/.414);
   for(let i=0;i<n;i++){
     const u=span*((i+.5)/n-.5);
     box(azimuth?x:x+u,y,azimuth?z+u:z,azimuth?w+.14:.074,h-.08,azimuth?.074:d+.14,gunmetal);
   }
   for(const j of sides){
     box(x+j*(w/2-.25),y+h*.5+.68,z,.052,.052,d-.5,steel);
     box(x,y+h*.5+.68,z+j*(d/2-.25),w-.5,.052,.052,steel);
     for(let k=0;k<5;k++)box(x+j*(w/2-.25),y+h*.5+.45,z+(k-2)*(d-.5)/4,.052,.53,.052,steel);
   }
 }
 function palmBed(b){
   const {x,z,w,d,base:y}=b,top=b.h;
   box(x,(y+top)*.5,z,w,b.h-y,d,steel);
   box(x,top-.094,z,w+.044,.19,d+.044,alloy);
   box(x,top,z,w-.22,.081,d-.24,0x4b571c);
   G.palm(x,top,z+.05,x>12?4.25:z>0?6.7:z< -30?7.3:8.2);
   G.hedge(x,top+.03,z,w-.47,d-.46,.43);
   for(const j of sides)G.bush(x,top+.08,z+j*(d/2-.91),1.03);
   patch(x,y,z,w*1.8,d*1.67);
 }
 function fork(x,z,h){
   const y=B;
   box(x,y+.26,z,1.93,.52,1.94,gunmetal);
   box(x,y+.535,z,1.81,.076,1.86,orange);
   box(x,y+1.16,z,1.63,1.21,1.75,steel);
   for(const j of sides){
     beam([x+j*.31,y+1.58,z],[x+j*2.61,h,z],.68,steel,1.25);
     beam([x+j*.31,y+1.58,z-.635],[x+j*2.61,h,z-.635],.44,alloy,.06);
     beam([x+j*.31,y+1.58,z+.635],[x+j*2.61,h,z+.635],.44,alloy,.06);
     box(x,y+.988,z+j*.898,.685,.458,.043,shadow);
     for(let k=-1;k<2;k++)box(x+k*.192,y+.977,z+j*.926,.069,.302,.03,lemon,0,-.37);
   }
   patch(x,y,z,5.6,4.45);
 }
 function cart(x,y,z){
   box(x,y+.32,z,1.58,.38,2.63,trim);
   box(x,y+.44,z+.89,1.54,.64,.677,porcelain);
   box(x,y+.315,z+1.25,1.63,.21,.12,gunmetal);
   box(x,y+.55,z-.87,1.53,.474,.83,porcelain);
   box(x,y+.79,z-.292,1.3,.123,.46,steel);
   box(x,y+1,z-.52,1.38,.48,.14,gunmetal,0,0,-.094);
   for(const j of sides){
     for(const k of sides){
       cyl(x+j*.704,y+.313,z+k*.808,.309,.28,shadow,12,half);
       cyl(x+j*.858,y+.313,z+k*.808,.15,.039,alloy,10,half);
       beam([x+j*.67,y+.6,z+k*.72],[x+j*.65,y+1.91,z+k*.64],.06,gunmetal);
     }
     box(x+j*.557,y+.598,z+1.24,.238,.145,.045,white);
   }
   box(x,y+1.906,z,1.66,.111,1.85,porcelain);
   box(x,y+1.997,z,.46,.09,.18,amber);
   patch(x,y,z,3.92,5.21);
 }
 for(const b of plan.art){
   if(b.group!=='court'||b.kind!=='prop')continue;
   const {x,z,base:y,style}=b;
   layer(z< -16?'garden':z>16?'avenue':'court');
   if(style==='grove')palmBed(b);
   if(style==='buggy')cart(x,y,z);
   if(style==='strut')fork(x,z,z< -16?-.96:-.42);
   if(style==='pilaster'){
     box(x,y+2.48,z,.96,5.04,2.37,steel);
     for(const j of sides)box(x-Math.sign(x)*.494,y+2.45,z+j*.964,.06,4.33,.086,amber);
   }
 }
 layer('garden');
 // North viewing terrace, staggered facade fins and the suspended display.
 for(const j of sides){
   // The deep end of each bay is recessed behind the terrace wall. Nothing
   // between x=7 and x=16 may cross the terrace below the canopy.
   const tone=j<0?0x1b66a2:0x498a2d;
   box(j*20.03,-1.07,-43.14,7.8,11.2,3.34,steelPanel);
   if(j<0)box(-18.14,.1,-30.58,11.92,12.56,6.88,steelPanel);
   else box(18.14,.1,-28.16,11.92,12.56,11.72,steelPanel);
   box(j*20.03,-.08,-37.97,7.75,11.64,7.88,steelPanel);
   box(j*14.06,1.18,-39.31,4.23,7.22,10.76,steelPanel);
   crown(j*17.87,6.82,-30.39,11.74,28.92,3.44,steel,true);
   for(let i=j<0?4:0;i<6;i++){
     box(j*12.04,.13,-18.01-2.94*i,.28,8.64,.11,alloy);
     box(j*11.931,-2.76,-17.73-2.94*i,.101,.17,2.88,tone);
   }
   box(j*12.174,.907,j<0?-30.13:-24.9,.55,2.96,j<0?5.96:16.42,gunmetal);
   for(let i=j<0?7:0;i<11;i++)box(j*11.881,.9,-17.54-1.466*i,.061,2.59,1.34,glass);
   if(j<0){
     // The north return stops flush with the last window mullion.
     box(-13.37,2.53,-27.137,2.88,5.16,.22,steelPanel);
     box(-13.373,1.77,-27.016,2.83,.23,.04,navy);
     signpost(-13.36,2.84,-26.983,2.23,'H2   /   浮力','BUOYANCY LAB',0,'#76caff');
   }else{
     signpost(11.819,3.37,-21.8,5.94,'H1   /   蓝室','COMPACT RANGE',-half,'#b1f36c');
     for(const z of [-16.42,-25.6])box(11.85,.21,z,.195,9.24,.285,jade);
   }
   // Contrasting ribbed towers terminate the laboratory fronts. Their
   // striped flags face north, just clear of the triangular braces.
   crown(j*17.86,6.76,-44.74,11.77,1.16,3.56,steel);
   signpost(j*17.89,6.67,-45.428,6.85,j<0?'H2     浮力实验室':'H1     蓝室',
     j<0?'BUOYANCY    LABORATORY':'COMPACT    RANGE',pi,j<0?'#67caff':'#b1f36c');
   box(j*19.28,.36,-44.884,8.17,9.13,.18,0x536673);
   for(let i=0;i<9;i++){
     const x=j*(16.44+.783*i);
     box(x,.53,-45.03,.72,8.87,.187,glass);
     box(x+j*.36,.53,-45.151,.094,8.88,.319,trim);
   }
   box(j*14.53,1.58,-44.933,2.81,6.91,.361,porcelain);
   box(j*14.555,1.46,-45.096,1.87,7.04,.201,gunmetal);
   sign(j*14.555,1.46,-45.207,1.63,6.84,labFlags[(j+1)/2],pi);
   beam([j*16.37,-2.39,-44.94],[j*13.12,4.616,-44.94],.24,steel,.22);
   for(const h of [-2.32,4.67]){
     box(j*17.88,h,-44.868,11.76,.21,.59,shadow);
     box(j*17.88,h-.14,-45.132,11.64,.093,.22,tone);
   }
   // Shadowed service recesses below the towers. Slim posts follow
   // the retaining wall instead of occupying the open parking bays.
   for(let i=0;i<5;i++)box(j*15.94,-1.36,-35.2-1.24*i,.24,9.84,.13,steel);
   for(const h of [-5.63,-3.69,-2.12])box(j*15.87,h,-37.76,.15,.12,7.37,tone);
   box(j*13.2,-1.91,-37.51,5.99,1.84,10.58,steel);
   box(j*13.2,-2.848,-37.51,6.08,.093,10.64,gunmetal);
   for(let i=0;i<5;i++)box(j*13.2,-2.925,-34.21-i*1.75,3.15,.05,.095,white);
   for(let i=0;i<4;i++){
     const z=-34.4-1.85*i;
     beam([j*15.9,-4.21,z],[j*14.38,-2.71,z],.164,alloy,.162);
   }
   for(const x of [2.44,6.66])box(x*j,-6.588,-37.7,.085,.024,6.05,porcelain);
   box(j*4.17,-6.58,-40.81,3.43,.026,.081,porcelain);
 }
 // Keep every canopy clear of the circulation lane.
 // The main spar runs into the two tower walls. Its forward edge and
 // both faces of the display align with the clear opening between them.
 box(4.59,1.42,-28.84,38.46,4.98,3.03,gunmetal);
 box(0,1.42,-30.87,24.48,4.98,1.03,gunmetal);
 box(0,1.42,-26.94,24.48,4.98,.771,gunmetal);
 box(0,-.95,-28.97,24.16,.23,4.96,steel);
 box(0,-1.085,-31.33,24,.064,.088,lemon);
 box(0,4.02,-28.97,24.11,.21,4.98,alloy);
 const screen=createBillboard(K);
 sign(0,1.393,-31.406,23.52,4.46,screen,pi);
 sign(0,1.393,-26.533,23.52,4.46,screen);
 box(0,-1.085,-26.577,24,.064,.088,lemon);
 for(let i=-5;i<=5;i++)box(i*1.932,-1.096,-28.97,1.14,.072,.13,white);
 patch(0,B,-28.49,30.3,10.7);
 for(const j of sides){
   const x=6.887*j;
   box(x,-7.138,-43.25,.244,1.92,3.5,steel);
   box(x,-6.157,-43.25,.27,.086,3.51,alloy);
   for(const z of [-43.9,-42.6])box(x-j*.133,-6.62,z,.043,.128,.47,white);
 }


 layer('court');
 // Thin exterior returns leave the two office doorways open. The lit
 // colonnade below and the links above share the same structural edges.
 for(const j of sides){
   for(const [n,s] of [[-16,-9.1],[-4,16]]){
     const x=11.96*j,d=s-n,z=(n+s)/2;
     box(x,2.91,z,.18,6.05,d,steelPanel);
     box(j*12.092,.49,z,.103,1.14,d,gunmetal);
     box(j*12.146,.98,z,.046,.091,d,lemon);
   }
   box(j*11.96,5.058,-6.55,.18,1.94,5.13,gunmetal);
   const west=j<0,x=west?-14.8:20,n=west?-27:-4,s=west?-10:14;
   box(x,-.163,(n+s)/2,.39,.34,s-n,steel);
   box(x,-.201,(n+s)/2,.432,.073,s-n,west?blue:acid);
   box(x,4.26,(n+s)/2,.48,.338,s-n+.15,gunmetal);
   box(x,4.447,(n+s)/2,.52,.057,s-n+.16,alloy);
   for(let i=0;i<=(west?7:8);i++){
     const u=n+(s-n)*i/(west?7:8);
     box(x+j*.015,-2.71,u,.282,5.23,.157,steel);
     box(x-j*.146,-.725,u,.03,.65,.08,white);
   }
   const v=west?-9.77:-3.6,span=Math.abs(x)-12;
   box(j*(12+span/2),2.13,v,span+.11,4.55,.172,gunmetal);
   for(let i=0;i<Math.floor(span*3);i++)
     box(j*(12.218+i/3),2.14,v+j*.104,.114,4.371,.08,steel);
 }
 // An inset blue ribbon follows the executive side of the open court.
 box(12.131,3.46,5.94,.184,3.39,19.42,gunmetal);
 for(let i=0;i<12;i++){
   const z=-2.86+i*1.598;
   box(12.237,3.47,z,.049,3.03,1.525,i%3?glass:0x2a5972);
   box(12.301,3.45,z-.789,.24,3.57,.072,alloy);
   box(12.286,4.78,z,.041,.065,1.53,0x5b8596);
 }
 for(const z of [-3.42,4.6,14.125]){
   box(12.36,2.95,z,.228,6.01,.264,gunmetal);
   box(12.486,3.01,z,.045,5.8,.114,lemon);
 }
 box(12.46,2.937,9.67,.165,1.466,5.28,shadow);
 signpost(12.56,2.95,9.67,5.11,'总裁室    /    03','EXECUTIVE    •    EAST',half,'#ffce61');
 box(-12.11,2.11,-13.07,.104,.93,2.96,steel);
 signpost(-12.18,2.11,-13.07,2.79,'总裁室    /    03','EXECUTIVE    •    WEST',-half,'#ffce61');
 for(const end of [-15.53,-10.61]){
   box(-12.159,2.95,end,.18,5.86,.16,gunmetal);
   box(-12.26,2.95,end,.044,5.63,.079,lemon);
 }
 for(const side of [-1,1]){
   const wx=side<0?-14.8:20,limit=side<0?-18.5:6;
   box(wx-side*.217,-4.24,limit,.14,.087,side<0?16.97:19.88,side<0?blue:acid);
   for(const z of side<0?[-23.35,-16.41]:[11.9])
     signpost(wx-side*.178,-2.39,z,3.27,side<0?'浮力   /   03':'黑室   /   03',side<0?'WEST LINK':'EAST LINK',-side*half,side<0?'#88cfff':'#adf682');
 }
 box(0,6.08,0,24.55,.41,32.48,gunmetal);
 for(const j of sides){
   box(0,2.86,j*15.86,23.94,6.06,.143,steelPanel);
   box(0,1.61,j*16.08,23.61,3.2,.41,0x949ea2);
   box(0,2.71,j*16.43,15.74,4.63,.67,steel);
   box(0,2.87,j*16.86,14.32,3.72,.24,0xbcc4c6);
   for(let i=-22;i<=22;i++)box(i*.312,2.87,j*17.018,.086,3.73,.116,0x899699);
   for(const f of sides){
     box(f*7.6,2.8,j*16.966,.72,4.55,.66,lemon);
     box(f*7.938,2.8,j*16.91,.094,4.01,.663,shadow);
     for(let k=0;k<4;k++)box(f*(8.58+k),2.98,j*16.33,.061,5.91,.298,steel);
   }
   box(0,.439,j*17.18,15.8,.125,.17,lemon);
   box(0,-.248,j*16.03,24.8,.49,1.062,gunmetal);
   const a=j<0?pi:0;
   signpost(0,2.82,j*17.201,6.2,'核心中庭    /    01','ORBITAL    •    CENTRAL   COURT',a,'#ffd16d');
   for(let i=-3;i<=3;i++)box(i*2.83,-.502,j*16.34,1.82,.044,.11,white);
 }
 // Underpass. A sunlit gap either side of a three-ring scale model.
 for(let i=-5;i<=5;i++){
   const z=i*2.84;
   box(0,-.338,z,24,.16,.22,gunmetal);
   for(const j of sides){
     box(j*7.8,-.456,z,3.47,.083,.084,white);
     if(i%2===0)patch(j*7.76,B,z,7,4.64,pool);
     if(j<0&&z< -9.25||j>0&&z> -5.4)continue;
     box(j*11.79,-3.35,z,.25,3.94,.12,gunmetal);
     box(j*11.807,-4.32,z,.24,.171,2.845,lemon);
     box(j*11.84,-5.246,z,.26,.29,2.84,shadow);
   }
 }
 for(const j of sides){
   box(j*5.434,B+.014,0,.109,.023,31.88,orange);
   for(let i=0;i<11;i++)box(j*5.7,B+.014,i*2.87-14.35,.069,.024,1.16,porcelain);
   box(j*10.84,-.632,0,.49,.68,31.92,steel);
   for(let k=0;k<3;k++)rod([j*(9.98-k*.369),-.62,-15.94],[j*(9.98-k*.369),-.62,15.94],.153,k===1?orange:alloy);
   for(const f of sides)signpost(j<0?-11.6:19.7,-2.78,j<0?f*2.67:.69+f*2.48,3.73,f<0?'北广场    /    01':'南广场    /    02',
     f<0?'BUOYANCY    /    BLUE LAB':'CENTRIFUGE    /    DARK LAB',-j*half);
 }
 box(0,B+.47,-.83,5.7,.94,5.7,steel);box(0,B+1.044,-.83,5.78,.218,5.78,alloy);
 box(0,B+1.16,-.83,5.51,.11,5.51,shadow);patch(0,B,-.83,10,10);
 for(const j of sides)for(const f of sides){
   box(f*2.132,B+.74,-.83+j*2.882,.84,.109,.064,amber);
   box(j*2.881,B+.74,-.83+f*2.132,.064,.109,.84,amber);
 }
 cyl(0,-3.947,-.83,1.46,.521,gunmetal,32);
 cyl(0,-3.692,-.83,1.4,.06,amber,32);
 cyl(0,-3.32,-.83,.29,.7,alloy);
 mesh(new T.IcosahedronGeometry(.7,1),0xffb228,0,-2.294,-.83);
 for(let i=0;i<3;i++){
   mesh(new T.TorusGeometry(.901+i*.257,.064,6,48),i===1?porcelain:alloy,0,-2.309,-.83,i*1.11,.58,i*.47-.35);
   mesh(new T.SphereGeometry(.13,8,6),white,Math.cos(i*1.11)*(.901+i*.257),-2.309,-.83-Math.sin(i*1.11)*(.901+i*.257));
 }
 layer('avenue');
 const rise=-5-C,a=Math.atan2(rise,12),w=Math.hypot(12,rise);
 box(18+.102*Math.sin(a),C+rise/2-.102*Math.cos(a),26,w,.204,10,deck.pave,0,a);
 for(const z of [22.77,28.29]){
   box(18,C+rise/2+.012,z,w,.021,.106,porcelain,0,a);
   box(-6,C+.012,z,36,.021,.106,porcelain);
   box(25.5,-4.988,z,3,.021,.106,porcelain);
 }
 for(let i=0;i<7;i++){
   const x=i*1.5+13;
   box(x,C+rise*(x-12)/12+.012,25.55,.776,.025,.123,porcelain,0,a);
 }
 // Raked garden beds either side of the south approach.
 for(const j of sides){
   const x=j*9.88,t=Math.atan2(B-C,4.5),d=Math.hypot(4.5,B-C);
   for(let i=0;i<9;i++){
     const z=16.75+i*.5,h=(B-C)*(21.001-z+.25)/4.5+.2;
     box(x,C+h*.5,z,3.454,h,.506,steel);
   }
   for(const v of sides)box(x+v*1.71,(B+C)/2+.34,18.75,.11,.28,d,trim,0,0,t);
   G.palm(x,B+.016,17.46,j<0?6.19:5.67);
   box(x,(B+C)/2+.264,18.75,3.5,.27,d,trim,0,0,t);
   box(x,(B+C)/2+.42,18.75,3.16,.07,d-.28,0x718123,0,0,t);
   for(let i=0;i<4;i++){
     const z=17.13+i*1.04,y=B+.453-(z-16.5)*(B-C)/4.5;
     G.bush(x+j*(i%2?-.53:.54),y,z-.065,1.04+(i%2)*.16);
     G.bush(x+j*(i%2?.73:-.72),y,z,.655,i%3===0);
   }
   // Set back the crown behind the planted slope.
   const u=j<0?-18.02:23.51,m=j<0?navy:jade,span=j<0?11.86:6.9;
   // Keep the outer silhouette, leaving the east foyer and its stairwell clear.
   if(j<0){
     box(u,4.143,15.62,span,6.552,10.66,steelPanel);
     box(u,.224,20.865,span,14.39,.17,steelPanel);
     box(-13.544,.224,15.62,2.91,14.39,10.66,steelPanel);
   }else{
     // The end return stops just south of the eastern bridge at z=14.
     box(u,.224,17.57,span,14.39,6.76,steelPanel);
     box(20.08,2.13,14.09,.27,4.31,.315,gunmetal);
     box(16,-3.145,18.51,8.06,.211,5.092,gunmetal);
     box(16,-2.999,18.51,7.62,.126,4.64,0x496529);
     for(let i=0;i<6;i++){
       const v=12.88+i*1.273;
       G.bush(v,-2.96,17.17+i%2*.39,1.14);G.bush(v,-2.96,19.78-i%2*.49,.88);
       box(v,-4.47,21.154,1.13,1.72,.114,steel);
       box(v,-3.532,21.167,.854,.07,.161,white);
     }
     for(const a of [12.44,19.53])box(a,-3.011,18.48,.11,.156,4.85,trim);
     box(16,-3.054,21.125,8.06,.1,.138,lemon);
   }
   crown(u,7.25,15.99,span+.22,10.44,3.74,steel);
   const x0=u-j*(span*.5-1.373);
   box(x0,.64,21.131,2.38,9.58,.147,gunmetal);
   box(x0,.6,21.229,1.956,9.41,.092,porcelain);
   sign(x0,.6,21.286,1.59,9.38,flags[(j+1)/2]);
   const col=u+j*1.5,size=span-3.24;
   box(col,.34,21.093,size,10.02,.128,j<0?0xb6c2c8:shadow);
   for(let i=0;i<8;i++){
     const w=size/8,a=col+(i-3.5)*w;
     box(a,.46,21.169,j<0?.05:.14,9.93,.123,j<0?alloy:porcelain);
     if(j>0)box(a+w*.37,.63,21.178,.285,9.68,.098,glass);
   }
   for(const f of sides){
     const t=col+f*(size/2-.55);
     beam([t,-4.31,21.208],[t-f*1.12,5.26,21.208],.212,steel,.106);
   }
   box(u,-3.36,21.214,span,.207,.202,m);
   box(u,-3.071,21.21,span,.163,.212,alloy);
   box(u,-2.905,21.614,span,.254,1.84,gunmetal);
   for(let i=-2;i<=2;i++)box(u+span*.18*i,-3.056,21.898,1.21,.057,.105,white);
   signpost(u,7.21,21.38,5.64,j<0?'H3   /   离心':'H4   /   黑室',
     j<0?'CENTRIFUGE      LAB':'DARK      LAB',0,j<0?'#8ad1ff':'#aff792');
   // The flags turn the corner into the sight line from the foot of the stairs.
   const edge=j<0?0:8.19;
   box(edge+j*12.31,.4,18.24,.497,10.37,5.3,gunmetal);
   box(edge+j*11.853,.45,18.59,.143,9.41,3.78,0x697681);
   sign(edge+j*11.767,.37,19.04,1.99,9.2,flags[(j+1)/2],-j*half);
   for(let i=0;i<3;i++)box(edge+j*11.765,.414,16.86+i*.353,.184,9.48,.128,trim);
   box(edge+j*11.91,-4.37,18.42,.39,.314,4.74,m);
   box(edge+j*11.91,5.23,18.42,.421,.369,4.95,gunmetal);
 }
 // Large open gates replace both former dead ends.
 for(const j of sides){
   const {n,s}=plan.spinGate;
   const u=j<0?-24:27,y=j<0?C:-5,z=j<0?(n+s)/2:24.4,w=j<0?s-n:6.8;
   for(const f of sides){
     box(u,y+1.73,z+f*(w/2+.081),.41,3.46,.202,gunmetal);
     box(u-j*.224,y+1.7,z+f*(w/2+.081),.067,2.9,.058,j<0?blue:acid);
   }
   box(u,y+3.36,z,.62,.302,w+.34,gunmetal);
   signpost(u-j*.338,y+3.931,z,3.58,j<0?'离心实验厅':'黑室南门',
      j<0?'H3     /     01':'H4     /     01',-j*half,j<0?'#97d8ff':'#afff9a');
   box(u,y+3.181,z,.361,.041,w-.212,white);
   layer(j<0?'spinEdge':'apronEdge');patch(u,y,z,5.9,7.9);layer('avenue');
 }
 for(let x=-22;x<28;x+=6){
   if(plan.coast&&(x===-16||x===-4))continue;
   const y=C+Math.min(1,Math.max(0,(x-12)/12))*rise;
   box(x,y+2.84,31,.143,1,.14,steel);
   box(x,y+3.4,31,.822,.23,.42,shadow);
   box(x,y+3.41,30.781,.68,.153,.026,white);
 }
}

