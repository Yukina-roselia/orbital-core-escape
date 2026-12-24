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
