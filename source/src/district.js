'use strict';
// The hard raid opens three cuts in the north parapet. All elevations are
// world heights, so the two side approaches meet the old grade exactly.
function createNorthDistrict(zones,{begin,solid,surface,flight,roadY}){
 const first=zones.length;
 for(const [name,tone] of [
   ['中控桥','#ffb65b'],['中控桥 · 桥下','#70d2df'],['中控 · 门厅','#ffcb71'],
   ['宿舍楼 · 庭院','#f2bc86'],['宿舍楼 · 一楼','#ffd3aa'],['宿舍楼 · 二楼','#ffbe8d'],
   ['宿舍沙地','#e4c589'],['东沙地','#e4c589'],['二员 · 员工通道','#88dedc'],
   ['二员 · 检查站','#8ce4d8'],['宿舍西廊','#f2bc86']
 ])zones.push({name,tone});
 const floor=-8,upper=-4.4,low=-10.6,high=-5.4;
 function level(x,z,y){
   if(z> -82||x< -52||x> -33.35||z< -112||z> -86)return 1;
   return y>=(x>=-36.2?-6.2:upper-.13)?2:1;
 }
 function zone(x,z,y){
   if(z> -82)return first+(x< -21?10:x>22?8:y< -8.6||Math.abs(x)>5.15?1:0);
   if(x< -23)return first+(level(x,z,y)===2?5:
     x<=-40&&x>=-52&&z>=-112&&z<=-86||x>=-31&&z>=-110&&z<=-102?4:3);
   if(x< -9)return first+6;
   if(x<=10)return first+(z< -99?2:0);
   return first+(x<34?7:z< -90?9:8);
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
 function item(x,z,w,d,b,h,c='crate'){
   const q=block('prop',x-w/2,x+w/2,z-d/2,z+d/2,b,b+h,c);
   if(['bed','bench','desk','bales','trunk','rock','rim','seat','cart','hub'].includes(c))q.caseTop=true;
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
 function steps(l,r,n,s,a,b,count){
   flight(l,r,n,s,a,b,count,'z','northStep',false);
   flights.push({part,l,r,n,s,a,b,count});
   // A solid skirt on each rise prevents movement into the closed stringer.
   // On top, the shared continuous floor takes priority over the risers.
   const dz=(s-n)/count;
   for(let i=0;i<count;i++){
     const h=a+(b-a)*(i+.5)/count;
     for(const x of [l,r]){
       const rail=solid('prop',x-.045,x+.045,n+i*dz,n+(i+1)*dz,Math.min(a,b),h+1.04,'banister',false);
       rail.rail=true;
     }
   }
 }
 // Maintenance trench with two escape stairways. The upper crossing is a
 // separate deck; a shot, player or patrol can pass below it in either direction.
 slab(-21,22,-76,-60,low,'trench');
 for(const [l,r] of [[-21,-14],[-10,10],[14,22]]){
   slab(l,r,-82,-76,low,'trench');
   X(-82,l,r,low,floor,'pier');
 }
 for(const l of [-14,10])steps(l,l+4,-82,-76,floor,low,16);
 for(const x of [-21,22])Z(x,-82,-60,low,floor+2.45,'perimeter');
 // Retaining wall follows the old plaza crossfall. The central bridge
 // joins flush and the east end closes the gap below the higher carriageway.
 X(-60,-21,-17,low-1,low,'pier');
 for(const l of [-17,7])for(let x=l;x<l+10;x+=2)X(-60,x,x+2,low-1,roadY(x+1)-.4,'pier');
 for(const x of [-7,5])X(-60,x,x+2,low-1,floor-.4,'pier');
 X(-60,-5,5,low-1,floor-.01,'pier');
 X(-60,17,22,low-1,high,'pier');
 for(const x of [-3.84,3.84])for(const z of [-65.4,-76.6])
   item(x,z,1.05,1.22,low,2.4,'pier');
 slab(-5,5,-82,-60,floor,'track');
 for(const x of [-5,5])rail(x-.09,x+.09,-82,-60,floor,'parapet');
 for(const [l,r] of [[-21,-14],[-10,-5],[5,10],[14,22]])rail(l,r,-82.08,-81.92,floor,'parapet');
 item(-2.72,-64.9,2.2,1.45,floor,1.08,'bales');
 item(1.85,-70.6,3.05,4.25,floor,.94,'cart');
 for(const x of [.48,3.22])item(x,-70.6,.31,1.22,floor+.94,2.45,'rig');
 lintel(.325,3.375,-71.21,-69.99,floor+3.39,floor+3.72,'rig');
 pack(-3.27,-77.75,2.3,1.89,1.54);
 pack(3.64,-79.52,1.65,1.32,.94);
 for(const [x,z] of [[-16,-67],[-6.65,-72.43],[7.8,-66.4],[17.6,-72.3]])
   pack(x,z,2.5,1.86,1.33,low);
 // West dorm access and the eastern staff causeway.
 for(const [l,r,h,id] of [[-33,-27,low,'westLink'],[46.5,52.5,high,'eastLink']]){
   part=id;
   slab(l,r,-74,-60,h,'pass');
   rise(l,r,-82,-74,floor,h);
   for(const x of [l,r]){
     Z(x,-74,-60,h,h+3.44,'linkGlass');
     Z(x,-82,-74,Math.min(h,floor)-.15,Math.max(h,floor)+2.18,'linkRamp');
   }
   if(id==='westLink')pack(l+1.1,-69.4,1.65,2,1.25,h);
   else item(r-1.21,-70.7,1.92,2.13,h,1.02,'bales');
 }
 // North bank. The two sandy approaches pass the control lobby on opposite sides.
 part='sand';
 for(const [l,r,style] of [[-55,-23,'pavers'],[-23,-9,'sand'],[-9,10,'apron'],[10,34,'sand'],[34,56,'industrial']]){
   if(l!==-55)slab(l,r,-117,-82,floor,style);
   else{
     // Cut out both external stair runs rather than leaving a walkable
     // floor under them. There is a real passage below the mid landing.
     slab(-55,-36.2,-117,-82,floor,style);
     for(const [n,s] of [[-117,-109],[-101,-97],[-89,-82]])slab(-36.2,-33.4,n,s,floor,style);
     slab(-33.4,-23,-117,-82,floor,style);
   }
 }
 X(-117,-55,56,floor,floor+4.9,'perimeter');
 for(const x of [-55,56])Z(x,-117,-82,floor,floor+4.2,'perimeter');
 for(const [l,r] of [[-55,-33],[-27,-21],[22,46.5],[52.5,56]])X(-82,l,r,floor,floor+2.85,'perimeter');
 // Sand breaks give a choice of high and low cover down both lanes.
 for(const [x,z,w,d,h] of [
   [-19.6,-88.1,3.7,2.5,1.55],[-13.2,-95.4,2.3,3.3,1.45],[-19,-105.1,3.5,2.55,1.85],[-12.7,-112.8,2.4,1.87,.91],
   [15.5,-86.25,3.5,2.45,1.62],[23.8,-91.7,3.5,3.1,1.35],[16.9,-102.4,2.94,3.43,1.48],
   [25.1,-110.4,4.78,3.22,2.18],[30.7,-99.25,2.77,2.62,1.1],[12.9,-114,2.42,2.46,1.33]
 ])item(x,z,w,d,floor,h,'rock');
 for(const [x,z,w,d] of [[-12.43,-85,4.93,1.05],[-21.32,-98.75,1.07,4.5],[-16.25,-110,3,1.08],
    [12.45,-96.2,1.04,5.6],[23.63,-100.3,4.42,1.05],[30.73,-85.73,4.21,1.07],[31.32,-113.41,1.1,3.82]])
   item(x,z,w,d,floor,.98,'bales');
 for(const [x,z] of [[-17.9,-94.5],[-11.15,-102.12],[-21.5,-113.72],[13.46,-90.45],[22.4,-103.53],[27.7,-96.65],[32.8,-108.4],[20.46,-113.4]])
   item(x,z,.48,.48,floor,5.36,'palmStem');
 pack(20.5,-89,2.34,1.63,1.33);
 pack(-16.94,-101.74,1.95,1.48,1.15);
 pack(27.34,-105.47,2.2,2.04,2.35);
 item(28.4,-91,1.32,4.4,floor,2.69,'break');
 item(17.48,-108.6,4.72,1.22,floor,2.72,'break');
 // Recessed control desk, sheltered verandah, two open flank doors.
 part='hub';
 for(const x of [-9,10]){
   Z(x,-117,-112,floor,-1.4,'hubWall');Z(x,-109,-106,floor,-1.4,'hubWall');
   lintel(x-.1,x+.1,-112,-109,floor+3.35,-1.4,'hubWall');
 }
 for(const [l,r] of [[-9,-3.3],[3.3,10]])X(-106,l,r,floor,-1.4,'glass');
 lintel(-3.3,3.3,-106.1,-105.9,floor+3.66,-1.4,'hubWall');
 block('deck',-9.5,10.5,-117.2,-104.8,-1.4,-1.05,'cap');
 for(const x of [-7.35,7.35])item(x,-103.23,.97,.97,floor,4.88,'stripe');
 block('deck',-9.54,10.5,-106,-102.25,floor+4.88,floor+5.18,'visor');
 item(.05,-111.98,6.31,1.26,floor,1.17,'desk');
 for(const x of [-6.54,7.4])item(x,-114.9,3.46,1.1,floor,.97,'seat');
 for(const x of [-6.9,6.9])for(const z of [-87.7,-99.1])
   item(x,z,2.82,5.4,floor,.88,'rim');
 pack(-3.58,-94.52,2.16,2.36,1.26);
 item(2.57,-90.8,2.79,1.21,floor,1.08,'bales');
 item(3.33,-97.57,1.35,3.01,floor,2.58,'kiosk');
 // East receiving yard. Both channels through the checkpoint are open.
 part='staff';
 for(const x of [35.8,45.3,54.3]){
   for(const z of [-101.45,-92.05])item(x,z,1.26,1.16,floor,5.12,'stripe');
 }
 block('deck',34.85,55.28,-102.55,-90.9,floor+5.12,floor+5.77,'visor');
 for(const x of [42.98,47.62]){
   Z(x,-99.94,-98.23,floor,floor+3.37,'booth');Z(x,-95.3,-93.54,floor,floor+3.37,'booth');
   lintel(x-.1,x+.1,-98.23,-95.3,floor+2.74,floor+3.37,'booth');
 }
 for(const z of [-93.54,-99.94])X(z,42.88,47.72,floor,floor+3.37,'boothGlass');
 block('deck',42.67,47.93,-100.19,-93.3,floor+3.37,floor+3.56,'cap');
 item(45.29,-94.31,3.37,1.04,floor,.98,'desk');
 for(const [x,z,w,d,h] of [[37.23,-86.9,3.98,2.18,2.52],[43.7,-88.54,2.17,1.84,1.28],
   [39.91,-96.84,1.96,1.56,1.15],[51.93,-99.53,2.3,2.53,1.41],
   [38.8,-110.74,2.64,2.3,1.41],[47,-112.21,2.2,1.89,1.23],[52,-106,2.44,1.63,2.42]])pack(x,z,w,d,h);
 for(const [x,z,w,d] of [[37.4,-105,5.95,2.58],[43.57,-110.5,2.58,5.8],[52.2,-113.41,5.78,2.58]])
   item(x,z,w,d,floor,2.74,'container');
 for(const x of [36,53.76])item(x,-116.33,.58,.67,floor,6,'pipeSupport');
 item(53.65,-86.1,2.81,4.34,floor,.88,'rim');
 item(34.89,-96.21,1.38,4.58,floor,1.06,'bales');
 // West residential block. Two independent stairways reach the gallery;
 // each room opens onto the internal hall, with through-doors at both ends.
 part='dorm';
 const ceiling=-.88;
 slab(-52,-36.2,-112,-86,upper,'gallery');
 slab(-36.2,-33.4,-101,-97,upper,'gallery');
 block('deck',-52.46,-35.82,-112.58,-85.47,ceiling,ceiling+.35,'cap');
 Z(-52,-112,-86,floor,ceiling,'plaster');
 for(const [b,t] of [[floor,upper-.2],[upper,ceiling]]){
   for(const z of [-112,-86]){
     X(z,-52,-43.32,b,t,'plaster');
     X(z,-40.8,-40,b,t,'plaster');
     if(b===floor)lintel(-43.32,-40.8,z-.1,z+.1,b+2.68,t,'plaster');
     else X(z,-43.32,-40.8,b,t,'roomGlass');
   }
   for(const z of [-104,-94])X(z,-52,-43,b,t,'plaster');
   for(const [n,s] of [[-112,-104],[-104,-94],[-94,-86]]){
     const z=(n+s)/2;
     Z(-43,n,z-1.06,b,t,'timber');Z(-43,z+1.06,s,b,t,'timber');
     lintel(-43.1,-42.9,z-1.06,z+1.06,b+2.61,t,'timber');
     Z(-40,n,z-1.36,b,t,'roomGlass');Z(-40,z+1.36,s,b,t,'plaster');
     lintel(-40.1,-39.9,z-1.36,z+1.36,b+2.69,t,'plaster');
     item(-49.84,n+1.17,3.11,1.63,b,.68,'bed');
     item(-49.84,s-1.17,3.11,1.63,b,.68,'bed');
     item(-44.23,n+.68,1.86,1.1,b,2.45,'locker');
     item(-45.36,s-.61,3.59,.89,b,.86,'desk');
   }
 }
 for(const z of [-111.7,-104.14,-93.86,-86.3])item(-36.73,z,.46,.46,floor,ceiling-floor,'pillar');
 for(const z of [-112,-86])rail(-40,-36.2,z-.046,z+.046,upper);
 for(const [n,s] of [[-112,-101],[-97,-86]])rail(-36.24,-36.16,n,s,upper);
 rail(-33.46,-33.36,-101,-97,upper);
 steps(-36.2,-33.4,-109,-101,floor,upper,20);
 steps(-36.2,-33.4,-97,-89,upper,floor,20);
 // A separate common room has two approaches and a shaded arcade.
 for(const x of [-31,-23]){
   Z(x,-110,-107.41,floor,-4.31,'plaster');Z(x,-104.59,-102,floor,-4.31,'plaster');
   lintel(x-.1,x+.1,-107.41,-104.59,-5.26,-4.31,'plaster');
 }
 X(-110,-31,-23,floor,-4.31,'plaster');
 X(-102,-31,-27.34,floor,-4.31,'roomGlass');
 X(-102,-24.66,-23,floor,-4.31,'plaster');
 lintel(-27.34,-24.66,-102.1,-101.9,-5.26,-4.31,'plaster');
 block('deck',-31.36,-22.61,-110.37,-100.61,-4.31,-4,'cap');
 item(-27.65,-109.15,4.1,1.12,floor,.97,'seat');
 item(-29.32,-103.9,1.82,1.14,floor,.9,'desk');
 for(const [x,z,w,d] of [[-28.53,-94,3.95,3.95],[-43.9,-114.9,5.12,1.75],[-48,-84.3,5,1.62]])
   item(x,z,w,d,floor,.76,'rim');
 item(-28.72,-90.46,3.58,.83,floor,.56,'bench');
 pack(-37.87,-84.17,2.04,1.47,1.33);
 pack(-26,-113.8,2.02,1.87,1.35);
 return {art,grades,flights,level,zone,top:-117};
}
