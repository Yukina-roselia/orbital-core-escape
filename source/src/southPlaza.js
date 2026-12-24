'use strict';

// Southern forecourt. The highest tread meets the cargo terrace at y=2.8.
function buildSouthPlaza(K,G){
  const {T,mesh,box,rod,beam,sign,mat,stamp}=K;
  const {palm,hedge,bush}=G;
  const pi=Math.PI, steel=0x414951, soot=0x242e36, rim=0xded9cd, lead=0x676e70;
  let seed=701;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const grain=stamp((c,w,h)=>{
    c.fillStyle='#f8f8f8';c.fillRect(0,0,w,h);
    for(let s=32;s>=1;s/=2){
      c.fillStyle=s>4?'#241a0907':'#251b0437';
      for(let i=0;i<.65*w*h/(s*s);i++)c.fillRect(rnd()*w,rnd()*h,rnd()*s*1.4,rnd()*s);
    }
  },512,256).map;
  const stone=mat(0xb5b1aa,{map:grain,side:T.DoubleSide});
  const curb=mat(0x898781,{map:grain,side:T.DoubleSide});
  const grass=mat(0x939c16,{map:grain,side:T.DoubleSide});
  const white=mat(rim,{side:T.DoubleSide});
  const pavement=mat(0xa8a39c,{map:grain});

  function quad(a,b,c,d,m){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...d],3));
    g.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,1,0,0,0],2));
    g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();
    mesh(g,m);
  }
  // The risers are interrupted by two landings. The lower stair narrows at the planting bed.
  function stairs(x1,x2){
    const steps=18,rise=2.8/steps,run=10.4/steps;
    let z=46;
    for(let i=0;i<steps;i++){
      const depth=run+((i===4||i===11)?.8:0),top=rise*(i+1);
      const x=(x1+x2)*.5,w=x2-x1;
      box(x,top/2,z-depth/2,w,top,depth,i%4===0?pavement:stone);
      box(x,top-.013,z+.007,w,.025,.027,0xcac7bd);
      box(x,top-rise+.014,z+.004,w,.026,.011,0x817e78);
      for(let j=1;j<Math.floor(w/3);j++){
        const joint=x1+(j+.12*(i%2))*w/Math.floor(w/3);
        box(joint,top-.077,z+.008,.018,.117,.015,0x8e8a85);
      }
      z-=depth;
    }
  }
  stairs(-27.12,1.83);
  stairs(9.55,42.64);

  // Raised sloping planters with pale coping, split by diagonal joints.
  function bank(left,right,footL,footR){
    const edges=[[left,34],[right,34],[footR,46],[footL,46]];
    const bedY=z=>.78+(46-z)*2.21/12;
    const top=edges.map(([x,z])=>[x,bedY(z),z]);
    quad(...top,grass);
    for(let j=0;j<4;j++){
      const a=top[j],b=top[(j+1)%4];
      quad(a,b,[b[0],-.03,b[2]],[a[0],-.03,a[2]],curb);
      const lift=p=>[p[0],p[1]+.042,p[2]];
      beam(lift(a),lift(b),.18,white,.2);
    }
    box((footR+footL)/2,.075,46.03,footR-footL,.15,.083,0x70695e);
    for(let j=1;j<4;j++)box(footL+(footR-footL)*j/4,.38,46.005,.025,.72,.012,0x787773);
    function at(u,t,y=0){
      const x=(1-t)*(left+u*(right-left))+t*(footL+u*(footR-footL)),z=34+12*t;
      return [x,bedY(z)+y,z];
    }
    function seam(a,b){
      beam(at(...a,.012),at(...b,.012),.128,steel);
      beam(at(...a,.078),at(...b,.078),.061,white);
    }
    seam([.23,0],[.58,1]);seam([.29,.18],[1,.82]);
    function plant(u,t,h,r=false){bush(...at(u,t,-.05),h,r)}
    if(left<0){
      plant(.83,.78,1.12);plant(.89,.64,.55,true);plant(.75,.48,1.42);
      plant(.79,.28,1.73);plant(.57,.17,2.12);plant(.92,.93,.58,true);
      plant(.59,.71,.95);plant(.8,.89,.62);plant(.565,.025,1.98);
      plant(.67,.63,1.19);plant(.785,.725,1.17);plant(.62,.3,1.67);
    }else{
      plant(.11,.28,1.57);plant(.21,.21,1.06);plant(.33,.47,1.24);
      plant(.51,.79,1.16);plant(.75,.49,.54);plant(.91,.25,1.31);
      plant(.59,.1,.86);plant(.39,.06,1.03);
    }
  }
  bank(-42,-26.7,-33.1,-20.73);
  bank(-1,10.6,1.47,10.59);

  // Low circular retaining rings in front of the entrance.
  const ringMap=grain.clone();
  ringMap.wrapS=ringMap.wrapT=T.RepeatWrapping;ringMap.needsUpdate=true;
  const concrete=mat(0xaaa79e,{map:ringMap});
  const water=mat(0x47595d),footing=mat(0x555450);
  function basin(x,z,r){
    const shape=new T.Shape(),hole=new T.Path();
    shape.absarc(0,0,r,0,pi*2,false);hole.absarc(0,0,r-.53,0,pi*2,true);
    shape.holes.push(hole);
    const ring=new T.ExtrudeGeometry(shape,{depth:.773,bevelSize:.023,bevelThickness:.02,bevelSegments:1,steps:1,curveSegments:52});
    // Unwrap the vertical sides separately from the horizontal coping.
    const {position,normal,uv}=ring.attributes;
    for(let j=0;j<position.count;j++){
      const a=position.getX(j),b=position.getY(j);
      if(Math.abs(normal.getZ(j))>.8)uv.setXY(j,a*.24,b*.48);
      else uv.setXY(j,(Math.abs(normal.getX(j))>.707?b:a)*.26,position.getZ(j)*.52);
    }
    mesh(ring,concrete,x,.009,z,0,0,-pi/2);
    mesh(new T.CylinderGeometry(r-.51,r-.51,.32,100),water,x,.161,z);
    mesh(new T.TorusGeometry(r+.004,.035,6,102),footing,x,.086,z,0,0,-pi/2);
    for(let k=0;k<16;k++){
      const a=k*pi/8;
      box(x+(r-.266)*Math.sin(a),.803,z+(r-.266)*Math.cos(a),.012,.006,.49,0x595752,a);
    }
  }
  basin(-13,51.64,6.55);basin(-27.37,51.64,6.55);basin(1.37,51.64,6.55);

  // Small cargo stacks on the terrace.
  function container(x,y,z,w){
    const h=1.86,d=2.05;
    box(x,y+h*.5,z,w,h,d,0xaba9a4);
    const n=Math.floor(w/.31);
    for(let j=0;j<n;j++)box(x-w/2+(j+.5)*w/n,y+.92,z+1.031,.145,1.77,.067,0xbcbab4);
    for(let s of [-1,1]){
      box(x+s*(w/2-.064),y+.93,z,.13,h,d+.18,0x888782);
      box(x,y+.93+s*.86,z,w,.125,d+.16,0xbdbbb4);
      for(let t of [-1,1])box(x+s*(w/2+.04),y+.93,z+t*.51,.055,1.76,.04,lead);
    }
  }
  container(-17.03,2.8,30.07,5.1);
  container(-11.84,2.8,30.07,5.23);
  container(-14.56,4.66,30.07,5.1);
  container(-2.37,2.8,25.94,4.36);
  for(let i=0;i<3;i++){
    const x=-15.63+i*.71,y=3.25+i*.28;
    box(x,y,31.61,.68,(y-2.8)*2,.83,stone);
    for(let t of [.45,.75])box(x,2.8+(y-2.8)*2*t,31.61,.691,.048,.861,0x625c53);
  }
  const chevron=stamp((c,w,h)=>{
    c.fillStyle='#f0f1f1';c.fillRect(0,0,w,h);
    function poly(color,points){
      c.fillStyle=color;c.beginPath();points.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fill();
    }
    poly('#1667bd',[[0,121],[122,0],[122,234],[0,234]]);
    poly('#105bb0',[[153,0],[279,118],[153,234]]);
    poly('#596478',[[232,0],[w,0],[w,145],[396,145]]);
    poly('#17316a',[[308,0],[w,0],[w,113],[429,113]]);
    poly('#007ac8',[[308,0],[516,0],[417,101]]);
    poly('#0e4c99',[[0,217],[108,217],[197,149],[w,149],[w,160],[197,160],[121,233],[0,233]]);
  },768,256);
  function barrier(x,z,w){
    box(x,3.68,z,w,1.57,.64,0xa0a6aa);
    sign(x,3.7,z+.325,w-.07,1.48,chevron);
    for(const s of [-1,1]){
      box(x+s*w*.49,3.64,z,.11,1.64,.73,steel);
      box(x+s*w*.43,2.87,z,.45,.17,.97,soot);
    }
    box(x,2.99,z,w,.1,.74,lead);
  }
  barrier(-5.71,32.34,6.25);barrier(14.17,33.05,6.23);barrier(28.85,33,5.64);
  function lamp(x,z,h){
    const y=2.8+h;
    rod([x,2.8,z],[x,y,z],.069,0xa3aaab);
    rod([x,2.8,z],[x,3.39,z],.123,steel);
    for(const s of [-1,1]){
      beam([x,y-.4,z],[x+.59*s,y+.03,z-.37*s],.085,steel);
      box(x+.66*s,y+.05,z-.41*s,.57,.11,.2,steel,.56);
      box(x+.66*s,y-.016,z-.41*s,.53,.023,.174,0xfff9df,.56);
    }
  }
  lamp(-9.12,32.1,6.37);lamp(-25.57,32.94,6.15);lamp(9.41,32.76,6.29);
  palm(-16.5,2.8,20.08,10.46);palm(6.8,2.8,25,9.51);
  palm(2.55,2.8,22.32,6.25);
  hedge(-15.27,2.8,24.72,5.55,.78,1.02);
  hedge(6.6,2.8,29.52,4.13,1.02,1.17);
  bush(-33.13,2.85,32.62,3.31);bush(-30.66,2.84,32.59,2.11);
}
