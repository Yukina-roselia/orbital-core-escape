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
