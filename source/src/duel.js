'use strict';
// Sun Court · an open plaza. Only the two short screens and two stepped
// plinths enter the court. All the architecture stays along its perimeter.
function* duelSections(T,scene,L,mobile=false){
  return yield* outdoorSections(T,scene,L,sunCourt,mobile);
}
function* sunCourt({T,L,mobile,pi,half,both,rand,pick,paint,lit,unlit,plain,glow,at,emit,setRot,
  box,cyl,face,bar,seal,fill,line,lettering,poly,grain,fade,spot}){
  const sin=Math.sin,cos=Math.cos,tau=2*pi;
  const bone=0xf4dfb7,stone=0xd5ad86,clay=0xcc5e38,cream=0xfff2d1,brass=0xffb849,ink=0x263456,
    jade=0x187d83,indigo=0x285586,teal=0x36d3be,plum=0x56384b,wood=0x674342;
  const {screens,blocks}=L.duel,{w:W,d:D}=L.arena;
  function disk(c,r,color,x=0,y=0){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
  }
  function ring(c,r,color,thick){
    c.beginPath();c.arc(0,0,r,0,tau);c.lineWidth=thick;c.strokeStyle=color;c.stroke();
  }
  function star(c,count,r,k,color){
    const pts=[];
    for(let i=0;i<count*2;i++){
      const a=pi*i/count,h=i%2?k:r;
      pts.push([cos(a)*h,sin(a)*h]);
    }
    poly(c,pts,color);
  }
  function sunMark(c,r,core,bright,back){
    c.save();c.scale(r,r);
    for(let i=0;i<16;i++){
      c.rotate(pi/8);
      poly(c,[[-.085,.43],[0,i%2?1:.74],[.085,.43]],bright);
    }
    disk(c,.39,bright);disk(c,.33,back);disk(c,.25,core);
    c.restore();
  }
  const ground=lit(paint(1792,2048,(c,w,h)=>{
    const u=w/W,v=h/D;
    c.scale(u,v);c.translate(W/2,D/2);
    fill(c,-12,-14,24,28,'#8d7770');
    for(let j=-14;j<14;j++)for(let i=-12;i<12;i++){
      const band=(Math.abs(i+.5)>10||Math.abs(j+.5)>12);
      const color=band?pick(['#b78f7d','#c89981','#bc9889']):pick(['#ddc7ae','#d7c2ad','#e5cbb1','#d1b9a2','#d9c2aa']);
      fill(c,i+.009,j+.009,.982,.982,color);
      fill(c,i+.012,j+.016,.94,.013,'#fff1d6bb');fill(c,i+.016,j+.02,.014,.94,'#fff1d678');
      if(rand()<.18){
        const x=i+.13+rand()*.7,z=j+rand()*.5;
        line(c,x,j,x+.054,z,.012,'#71574766');line(c,x+.054,z,x+.17,z+.17,.009,'#82584255');
      }
    }
    // Flush ceramic and brass strips. The lanes retain the same stone
    // paving through the centre so the compass reads as an inlay.
    for(const sign of both){
      c.save();if(sign===1)c.rotate(pi);
      const t=sign>0?'#338e9e':'#c6673e';
      for(let x=-11;x<11;x+=.5){
        fill(c,x+.005,11.56,.49,.43,t);
        poly(c,[[x,11.77],[x+.25,11.6],[x+.5,11.77],[x+.25,11.95]],'#f7d598');
      }
      for(let z=-12;z<12;z+=.5){
        fill(c,10.55,z+.006,.42,.488,'#39777d');
        poly(c,[[10.76,z+.02],[10.91,z+.25],[10.76,z+.48],[10.61,z+.25]],'#edbf76');
      }
      for(const x of [-4,4]){
        line(c,x,11.49,x,7,.067,t);line(c,x,7,x*1.46,5.16,.067,t);
        line(c,x*1.46,5.16,x*2.62,5.16,.068,t);
        for(let i=0;i<3;i++){
          const a=i*.44+8;
          poly(c,[[x*1.34,a-.2],[x*1.34-.38,a+.04],[x*1.34-.38,a+.24],[x*1.34,a],[x*1.34+.38,a+.24],[x*1.34+.38,a+.04]],t);
        }
      }
      c.restore();
    }
    for(const f of [0,half,pi,3*half]){
      c.save();c.rotate(f);
      line(c,3.3,0,4.32,0,.025,'#c1783e');
      poly(c,[[4.6,0],[4.3,.12],[4,0],[4.3,-.12]],'#436e74');
      c.restore();
    }
    disk(c,3.37,'#96735a');disk(c,3.32,'#ecd4a5');disk(c,3.23,'#257280');
    for(let i=0;i<64;i++){
      c.rotate(pi/32);
      poly(c,[[2.91,-.139],[3.18,0],[2.91,.139]],i%2?'#fdcc79':'#fff2c9');
    }
    disk(c,2.86,'#f3c772');disk(c,2.8,'#e2cfb1');
    ring(c,2.68,'#b48656',.03);star(c,8,2.57,1.67,'#c99a5a');star(c,8,2.49,1.63,'#fff0c8');
    disk(c,1.86,'#398080');disk(c,1.77,'#1d455e');
    sunMark(c,1.67,'#ffb347','#ffda85','#1d455e');
    for(let n=0;n<40;n++){
      c.rotate(pi/20);line(c,.2,0,3.34,0,.012,'#5047416b');
    }
    for(let n=0;n<16;n++)ring(c,.35+n*.188,'#5a4c4c48',.009);
    for(let n=0;n<8400;n++)fill(c,rand()*24-12,rand()*28-14,rand()*.067,.008+rand()*.02,pick(['#73453916','#fffff043','#a0644418']));
    for(let n=0;n<740;n++)spot(c,rand()*24-12,rand()*28-14,.1+rand()*.74,.12+rand()*.7,'#8254470c');
    for(const side of both){
      c.save();c.scale(side,side);
      fade(c,10.9,-14,1.1,28,'#542f4200','#422533aa',true);
      fade(c,-12,13.12,24,.88,'#542f4200','#42253396');
      c.restore();
    }
    for(const b of [...screens,...blocks]){
      spot(c,b.x,b.z,b.w*.93,b.d*.98,'#32213ccc');
      for(const k of [.45,.25,.13,.06])fill(c,b.x1-k,b.z1-k,b.w+2*k,b.d+2*k,'#351d341b');
    }
    grain(c,w,h,14);
  }));
  face(0,0,0,W,D,ground,0,-half);seal('Sun Court · paving',false);
  yield 25;
  const plaster=lit(paint(512,512,(c,w,h)=>{
    fill(c,0,0,w,h,'#f8f5f5');
    for(let i=0;i<340;i++)spot(c,w*rand(),h*rand(),12+rand()*63,6+rand()*46,'#8147360b');
    for(let i=0;i<3800;i++)fill(c,w*rand(),h*rand(),rand()*3.6,rand()*2.2,pick(['#fcf5daab','#82483621']));
    grain(c,w,h,13);
  },true));
  const tiles=lit(paint(512,256,(c,w,h)=>{
    fill(c,0,0,w,h,'#93463a');
    for(let x=0;x<w;x+=32)for(let y=0;y<h;y+=64){
      const t=pick(['#d97449','#e98455','#e47640','#d16d4a']);
      fade(c,x,y,21,62,t,'#a64936',true);fade(c,x+21,y,11,62,'#ad4936',t,true);
      fill(c,x+1,y,5,61,'#ffb87570');fill(c,x,y+57,32,5,'#741f2757');
    }
    grain(c,w,h,10);
  },true));
  const frieze=lit(paint(256,64,(c,w,h)=>{
    fill(c,0,0,w,h,'#134058');fill(c,0,5,w,h-10,'#298586');
    for(let x=-32;x<w;x+=64){
      poly(c,[[x,32],[x+32,5],[x+64,32],[x+32,59]],'#ffda85');
      poly(c,[[x+10,32],[x+32,13],[x+54,32],[x+32,51]],'#20647b');
      disk(c,6,'#ffedbc',x+32,32);
    }
  },true));
  const insignia=lit(paint(512,512,(c,w,h)=>{
    c.translate(256,256);disk(c,252,'#74463c');disk(c,240,'#ffd48d');disk(c,222,'#193952');
    ring(c,206,'#efbc65',6);sunMark(c,196,'#fff8ba','#ffd572','#215265');
    grain(c,w,h,6);
  }),{alphaTest:.45});
  const panel=lit(paint(512,512,(c,w,h)=>{
    fill(c,0,0,w,h,'#edf2e1');
    for(let i=0;i<20;i++){
      line(c,i*55-550,0,i*55-38,512,2,'#72869532');line(c,i*55-38,0,i*55-550,512,2,'#72869532');
    }
    fade(c,0,0,w,85,'#1723456e','#34475800');
    fade(c,0,428,w,84,'#17234500','#17234542');
    grain(c,w,h,10);
  }));
  const sides=[0x2196b2,0xe87642];
  const chevron=new T.Shape();
  chevron.moveTo(0,-1);chevron.lineTo(1,0);chevron.lineTo(0,1);
  chevron.lineTo(.30,1);chevron.lineTo(1.30,0);chevron.lineTo(.30,-1);chevron.closePath();
  const mark=new T.ShapeGeometry(chevron);
  function screenFace(w,h,d,t,low){
    const z=d*.5,R=w*.5;
    face(0,h*.5,z-.064,w-.18,h-.18,panel,0,0,t);
    for(const a of both){
      box(a*(R-.084),h*.5,z-.069,.16,h-.48,.122,ink);
      box(a*(R-.22),h*.5,z-.059,.046,h-.47,.066,brass);
      for(let i=0;i<2;i++){
        const reach=low?.19:.46,x=a*(R-(low?.42:1)-i*(low?.24:.44));
        setRot(0,0,a<0?pi:0);emit(mark,x-a*.08,h*.5,z-.035,reach,h*.295,1,cream);
      }
      box(a*(R-.135),.14,z-.114,.25,.28,.22,ink);
      for(const y of [.22,h-.21])cyl(a*(R-.09),y,z-.015,.035,.027,brass,plain,half);
    }
    if(!low){
      face(0,h*.5,z-.016,1.43,1.43,insignia);
      for(const a of both)box(a*1.046,h*.5,z-.049,.65,.05,.047,brass);
    }
  }
  for(const b of [...screens,...blocks])at(b.x,0,b.z,0,()=>{
    const {w,h,d}=b,low=b.kind==='pallet',t=sides[+(b.z>0)];
    box(0,h*.49,0,w-.16,h*.94,d-.16,ink);
    box(0,.115,0,w,.23,d,ink);
    box(0,h-.113,0,w,.15,d,bone);
    box(0,h-.027,0,w-.08,.054,d-.08,t);
    for(const y of [.22,h-.205])box(0,y,0,w-.008,.045,d-.008,brass);
    for(const a of [0,pi,half,-half])at(0,0,0,a,()=>{
      const side=Math.abs(a)===half;
      if(side&&!low){
        box(0,h*.5,w*.5-.069,d-.1,h-.45,.10,t);
        box(0,h*.5,w*.5-.013,.056,h-.58,.022,cream);
      }else screenFace(side?d:w,h,side?w:d,t,low);
    });
    if(low)for(const s of both)box(s*.73,h-.009,0,.08,.024,d-.11,brass);
  });
  seal('Sun Court · four obstacles');
  yield 35;
  // A masonry arch is a real cut-out with a soffit, surrounded by a
  // course of wedge-shaped stones. Recesses are sealed by visible doors.
  const arches=new Map();
  function arch(r,spring,h,colour,z=-.13){
    const key=[r,spring,h].join('/');
    if(!arches.has(key)){
      const f=new T.Shape();
      f.moveTo(-r,spring);f.lineTo(-r,h);f.lineTo(r,h);f.lineTo(r,spring);
      f.absarc(0,spring,r,0,pi,false);f.closePath();
      arches.set(key,new T.ExtrudeGeometry(f,{depth:.32,bevelEnabled:false,curveSegments:12}));
    }
    setRot();emit(arches.get(key),0,0,z-.32,1,1,1,colour);
    for(let i=0;i<15;i++){
      const a=pi*(i+.5)/15,rim=i===7?.34:.218,k=r+rim*.48;
      box(cos(a)*k,spring+sin(a)*k,z+.034,k*.207,rim,.13,i===7?brass:i%2?bone:cream,plain,0,0,a-half);
    }
    for(const s of both){
      box(s*(r+.12),spring/2,z-.013,.24,spring,.222,bone);
      box(s*(r+.12),spring,z+.024,.42,.135,.235,cream);
      box(s*(r+.12),.29,z-.004,.39,.58,.272,stone);
    }
  }
  const board=lit(paint(256,512,(c,w,h)=>{
    for(let x=0;x<w;x+=32){
      fill(c,x,0,32,h,pick(['#d6dbc8','#f2e9d8','#e1ebe6']));
      fill(c,x,0,2,h,'#2a2d3eb0');fill(c,x+2,0,2,h,'#fff9de');
      for(let n=0;n<14;n++)fill(c,x+rand()*32,rand()*490,1,30+rand()*180,'#633d3a22');
    }
    fade(c,0,0,w,178,'#272240b3','#15253d00');fade(c,0,387,w,125,'#41344d00','#1e244ea8');
    grain(c,w,h,11);
  },true));
  function lamp(x,y,z){
    box(x,y+.23,z-.11,.16,.28,.31,plum);
    box(x,y,z,.24,.37,.18,0xffda88,glow);
    for(const s of both){
      box(x,y+s*.2,z,.32,.07,.27,ink);
      box(x+s*.124,y,z+.088,.021,.37,.021,wood);
    }
    box(x,y-.298,z,.105,.14,.105,brass);
  }
  function door(r,h,t){
    box(0,h/2,-.61,r*2,h,.2,ink);
    face(0,h/2,-.488,r*2,h,board,0,0,t,r/1.1,1);
    box(0,h*.5,-.445,.091,h,.076,ink);
    for(const s of both){
      for(const y of [.53,2.5]){
        box(s*r*.5,y,-.418,r-.07,.115,.082,ink);
        for(let j=0;j<4;j++)cyl(s*r*(.12+j*.24),y,-.368,.028,.04,brass,plain,half);
      }
      box(s*r*.52,1.5,-.441,r*.785,1.43,.07,ink);
      box(s*r*.52,1.5,-.397,r*.717,1.3,.04,t);
      cyl(s*.185,1.48,-.35,.064,.13,brass,plain,half);
    }
    face(0,3.26,-.375,1.05,1.05,insignia);
  }
  // Cypresses and cascades of flowers are low-poly silhouettes gathered
  // into the same batches as the villa. They never add invisible colliders.
  const leaf=mobile?new T.IcosahedronGeometry(1,0):new T.DodecahedronGeometry(1,0);
  const bud=mobile?new T.OctahedronGeometry(1,0):leaf;
  function crown(x,y,z,w,h,d,t){
    setRot(rand()*pi,rand()*.44,rand()*.4-.2);emit(w<.25?bud:leaf,x,y,z,w,h,d,t);
  }
  function cypress(x,y,z,h){
    cyl(x,y+h*.23,z,.098,h*.46,wood);
    for(let i=0;i<4;i++){
      const size=h*(.113-i*.016);
      crown(x,y+h*(.32+i*.178),z,size,h*.276,size,[0x185155,0x217162,0x468146,0x71a24a][i]);
    }
  }
  function flowers(x,y,z,w,amount=1){
    for(let i=0;i<Math.ceil(w*2);i++){
      const f=x+(i/(w*2)-.47)*w,h=(.16+.26*rand()+.69*rand()**4)*amount;
      crown(f,y-h*.25,z,.41,h*.77,.33,pick([0x2d654c,0x4d7636,0x659341,0x286458]));
      for(let j=0;j<4;j++){
        const k=.082+.146*rand();
        crown(f+rand()*.45-.23,y+.16-rand()*h,z+.18+rand()*.16,k,k*.88,k*.85,pick([0xfd5e95,0xc22d71,0xffb5ae,0xeb518b,0xa32465]));
      }
    }
  }
  function roof(w,d,y,z,tilt=.34){
    const slope=d/Math.cos(tilt),rise=d*Math.tan(tilt);
    box(0,y+rise*.5,z,w,.18,slope,0xad5742,plain,0,tilt);
    face(0,y+rise*.5+.096,z+.031,w,slope,tiles,0,tilt-half,0xffffff,w/2.9,d/1.4);
    box(0,y-.095,z+d/2,w,.13,.12,wood);
    box(0,y-.017,z+d/2+.03,w,.088,.11,clay);
    for(let i=-w/2+.36;i<w/2;i+=.72)box(i,y-.235,z+d/2-.21,.118,.23,.39,wood);
  }
  function shutter(x,y,z,w,h,t){
    box(x,y,z,w+.21,h+.25,.16,bone);box(x,y,z+.077,w,h,.09,ink);
    box(x,y-h*.5-.12,z+.06,w+.38,.13,.33,cream);
    box(x,y,z+.14,.074,h,.09,wood);
    box(x,y+.09,z+.135,w,.061,.072,wood);
    for(const s of both){
      box(x+s*w*.732,y,z+.09,w*.446,h,.12,t);
      for(const k of both)box(x+s*w*.73,y+k*h*.33,z+.157,w*.478,.088,.04,ink);
      box(x+s*w*.235,y+h*.245,z+.131,w*.38,h*.324,.014,0x57818d);
    }
  }
  // Distant façades, never part of the floor.
  const houses=[0xffb174,0xd56854,0xffddaa,0x7bc6bf,0xe49265,0xffebce];
  function villa(x,z,w,y,h,t,shutters,balcony){
    at(x,y,z,0,()=>{
      box(0,h*.5,-1.84,w,h,3.68,t,plaster);
      box(0,h-.14,.04,w+.19,.27,.29,bone);
      roof(w+.62,2.43,h+.24,-.69,.31);
      const n=Math.max(1,Math.floor(w/3));
      for(let i=0;i<n;i++)shutter(w*((i+.5)/n-.5),h-1.78,0,1.06,1.71,shutters);
      if(balcony){
        box(0,h-2.91,.37,w-.48,.22,.95,stone);
        box(0,h-2.75,.37,w-.24,.12,1.01,bone);
        box(0,h-2.11,.82,w-.33,.086,.086,ink);
        for(let j=-w/2+.25;j<w/2-.22;j+=.33)box(j,h-2.43,.82,.036,.64,.036,ink);
        flowers(0,h-2.1,.85,Math.min(w-.42,3.21),1.18);
      }
      box(w*.27,h+.86,-2.1,.67,2,.67,bone);
      box(w*.27,h+1.79,-2.1,.81,.19,.83,clay);
    });
  }
  const flags=sides.map((colour,i)=>lit(paint(384,768,(c,w,h)=>{
    fill(c,0,0,w,h,i?'#cd4b33':'#17629d');
    fade(c,0,0,w,h,i?'#ff9d43':'#37d9d0','#20205904');
    for(let x=0;x<w;x+=32)fade(c,x,0,32,h,'#220c4612','#fff4e00c',true);
    for(const x of [21,358])fill(c,x,0,5,h,'#ffdfa8');
    c.save();c.translate(192,238);sunMark(c,151,'#ffcf6d','#fff4c7',i?'#a13438':'#10446b');c.restore();
    lettering(c,i?'S':'N',192,548,144,'#fff5d7','center');
    for(let j=0;j<3;j++){
      const y=610+j*37;
      poly(c,[[71,y],[192,y+42],[313,y],[313,y+14],[192,y+56],[71,y+14]],'#fadb98');
    }
    grain(c,w,h,8);
  })));
  function pennant(x,y,z,i){
    bar(x-.921,y+.075,z,x+.921,y+.075,z,.07,brass);
    for(const s of both)bar(x+s*.75,y+.075,z-.15,x+s*.75,y+.075,z,.091,plum);
    face(x,y-1.46,z,1.48,3,flags[i]);
  }
  for(const [i,yaw] of [0,pi].entries())at(0,0,i?14:-14,yaw,()=>{
    const accent=sides[i],colour=i?0xe57b58:0x47abab;
    box(0,3.23,-1.19,24.6,6.53,1,stone,plaster);
    arch(2.04,2.63,6.38,bone,-.15);door(2.04,4.75,i?0xa74b32:0x236887);
    box(0,5.57,-.384,4.13,1.46,.39,colour,plaster);
    face(0,5.59,-.159,1.12,1.12,insignia);
    for(const s of both){
      box(s*3.551,3.175,-.515,3.025,6.41,.73,colour,plaster);
      box(s*3.55,.425,-.367,3.03,.85,.56,stone);
      box(s*3.55,.872,-.298,3.03,.1,.47,cream);
      pennant(s*3.6,5.11,-.021,i);
      box(s*4.91,3.24,-.45,.47,6.48,.9,bone);
      for(const y of [.3,5.95])box(s*4.91,y,-.43,.64,.43,.87,stone);
      box(s*8.575,2.52,-.667,6.91,5.04,.91,bone,plaster);
      box(s*8.575,.426,-.373,6.91,.89,.68,stone);
      face(s*8.57,.95,-.023,6.89,.237,frieze,0,0,0xffffff,5,1);
      box(s*8.57,4.88,-.351,7.05,.23,.69,cream);
      for(let n=0;n<2;n++){
        const x=s*(6.6+n*3.42);
        shutter(x,2.99,-.223,1.14,1.61,i?clay:jade);
        if(n===i)flowers(x,2.14,-.21,1.36,.69);
      }
      lamp(s*4.92,2.88,.058);
      at(s*8.58,0,0,0,()=>roof(7.04,1.54,5.12,-.74));
      cypress(s*5.91,3.1,-2.37,4.82+rand()*1.59);
    }
    for(const [y,w,h,c] of [[5.91,10.03,.088,cream],[6.25,10.44,.32,stone],[6.48,10.68,.17,cream]]){
      box(0,y,-.47,w,h,1,c);
    }
    face(0,6.26,.039,10.44,.24,frieze,0,0,0xffffff,8,1);
    roof(11.04,2.39,6.89,-.94);
    villa(i?-7.48:8.98,-3.54,7.9,3.7,i?5.27:6.24,i?0xffc387:0xf8ad70,indigo,true);
    villa(i?7.5:-8.5,-5.4,7.19,2.66,i?5.85:4.8,0xffe3c6,accent,false);
  });
  seal('Sun Court · team gates');
  yield 49;
  // Side loggias. The shutters, sill and plinth occupy the full length at
  // the boundary. The upper arches are shallow galleries above the wall.
  for(const [i,yaw] of [half,-half].entries())at(i?12:-12,0,0,yaw,()=>{
    const hue=i?0xe99661:0xffd79a,shades=i?jade:indigo;
    box(0,2.42,-1.37,28.48,4.91,1.51,hue,plaster);
    box(0,.43,-.343,28.35,.86,.676,stone,plaster);
    box(0,.91,-.337,28.32,.138,.67,bone);
    face(0,.646,.003,28,.236,frieze,0,0,0xffffff,22,1);
    for(let j=-3;j<=3;j++)at(4*j,0,0,0,()=>{
      const t=Math.abs(j)===3?shades:i?0xc57449:0xe5a466;
      arch(1.48,2.67,4.8,hue,-.171);
      box(0,.458,-.135,3.66,.91,.247,stone);
      box(0,2.575,-.591,3.17,3.43,.12,t,plaster);
      for(const k of both){
        box(k*1.748,2.39,-.415,.55,4.81,.5,hue,plaster);
        box(k*1.95,2.39,-.345,.23,4.83,.69,bone);
        box(k*1.95,.352,-.34,.23,.71,.686,stone);
      }
      if(j%2===0){
        shutter(0,2.41,-.53,1.27,1.95,shades);
        box(0,1.24,-.39,2.53,.23,.534,stone);
        if(j!==0||i)flowers(0,1.52,-.355,2.24,.53);
      }else{
        face(0,2.38,-.52,2.92,2.96,board,0,0,Math.abs(j)===3?0x92503d:shades,1.62,1);
        for(const y of [1.33,2.96])box(0,y,-.473,2.96,.09,.11,ink);
        for(let k=-1;k<=1;k++)box(k*1.41,2.41,-.495,.095,2.93,.108,ink);
        face(0,2.23,-.42,.84,.84,insignia);
      }
      if(j%2)lamp(1.953,3.69,.055);
    });
    box(0,4.67,-.429,28.58,.21,.89,stone);box(0,4.84,-.39,28.42,.12,.81,cream);
    roof(28.32,1.83,5.09,-.679,.306);
    for(const s of both)flowers(s*(i?7:4),5.11,.208,3.79,1.32);
    villa(-7.52,-3.04,6.4,3.2,5.47,houses[i],shades,true);
    villa(-1.54,-6.11,5.97,2.9,i?4.34:7.18,0xf7c997,shades,false);
    villa(8.84,-4.64,7.22,3.1,i?6.64:5.33,houses[5-i],shades,true);
    for(let j=0;j<7;j++)cypress(-12+rand()*25,3.41,-1.4-rand()*3.05,3.79+rand()*3.62);
  });
  seal('Sun Court · twin loggias');
  yield 60;
  const dial=lit(paint(512,512,(c,w,h)=>{
    c.translate(256,256);
    for(const [r,t] of [[254,'#743b31'],[245,'#ffd879'],[230,'#225674'],[172,'#ffbf65'],[165,'#16344d']])disk(c,r,t);
    for(let n=0;n<60;n++){
      c.rotate(pi/30);
      if(n%5===0){
        poly(c,[[0,224],[-10,198],[0,179],[10,198]],'#ffea97');
      }else line(c,0,224,0,213,4,'#fff2ad');
    }
    sunMark(c,143,'#ffc558','#dd9551','#112c4b');
    for(const a of [1.02,5.2]){
      c.save();c.rotate(a);poly(c,[[-14,0],[0,-187],[14,0],[0,44]],'#fff4cf');c.restore();
    }
    disk(c,19,'#f1b954');grain(c,w,h,10);
  }),{alphaTest:.5});
  const cap=new T.SphereGeometry(1,mobile?14:20,mobile?5:8,0,tau,0,half);
  function dome(x,y,z,r,h,t){
    setRot();emit(cap,x,y,z,r,h,r,t);
    cyl(x,y,z,r*1.021,.154,brass);cyl(x,y+h+.34,z,.06,1.2,brass);
    crown(x,y+h+.5,z,.195,.233,.195,brass);
  }
  function tower(x,z,h,t){
    at(x,h,z,0,()=>{
      box(0,-3.39,0,4.41,15.54,4.41,t,plaster);
      for(const a of [0,half,pi,-half])at(2.21*sin(a),0,2.21*cos(a),a,()=>{
        for(const s of both)box(s*2.01,.31,.01,.311,7.53,.25,bone);
        box(0,1.76,.048,3.35,3.42,.162,cream);
        face(0,1.79,.143,3.16,3.16,dial);
        for(let j=-5;j<=5;j++)box(j*.401,3.67,.215,.14,.32,.36,wood);
      });
      for(const y of [-.19,3.87,4.11])box(0,y,0,4.98,.17,4.98,cream);
      for(const a of both)for(const s of both){
        cyl(a*1.462,5.6,s*1.462,.22,2.87,bone);
        box(a*1.462,6.82,s*1.462,.61,.29,.61,brass);
      }
      cyl(0,5.88,0,.686,1.15,0x9e5731);
      cyl(0,5.35,0,.86,.21,brass);cyl(0,5.94,0,.174,2.2,brass);
      box(0,7,0,4.05,.39,4.05,cream);box(0,7.25,0,4.29,.15,4.29,wood);
      dome(0,7.36,0,1.93,1.86,jade);
    });
  }
  tower(-5.44,-19.97,8.44,0xf59453);
  at(4.67,8.52,20.23,pi,()=>{
    cyl(0,-1,0,3.12,8.3,0xe48e66);
    for(let i=0;i<16;i++)at(0,0,0,i*pi/8,()=>{
      box(0,.91,3.12,.684,2.19,.105,indigo);
      box(.587,.91,3.09,.217,2.98,.23,bone);
    });
    cyl(0,-.45,0,3.31,.32,bone);cyl(0,2.43,0,3.36,.42,bone);
    dome(0,2.68,0,3.23,2.92,indigo);
  });
  seal('Sun Court · observatory');
  // A light festival garland crosses only the high corners of the sky.
  const flap=new T.BufferGeometry();
  flap.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.16,-1,.26],3));
  flap.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.66,1],2));flap.computeVertexNormals();
  const silk=lit(null,{side:T.DoubleSide});
  function garland(x,z,y,a){
    at(x,y,z,a,()=>{
      const sag=i=>.009*i*i;
      for(let j=-10;j<10;j++){
        bar(j,sag(j),0,j+1,sag(j+1),0,.023,wood);
        setRot(0,rand()*.415);
        emit(flap,j+.5,sag(j+.5),0,.683,.74+rand()*.2,1,pick([teal,clay,cream,brass,indigo]),silk);
      }
    });
  }
  for(const s of both){
    garland(s*8,-s*10,6.64,-.73);
    garland(s*8,s*10,7.01,.73);
  }
  seal('Sun Court · ribbons',false,true);
  for(let i=0;i<45;i++)at(0,0,0,i*tau/45,()=>{
    const h=5+rand()*7,z=-35-rand()*12;
    box(0,h*.5,z,7.55,h,6.49,pick(houses));
    box(0,h,z,7.84,.27,6.97,clay);
    box(0,h-.44,z,7.72,.42,6.88,bone);
    for(let j=-2;j<=2;j++){
      box(j*1.42,h-2.07,z+3.26,.81,1.57,.076,0x51546b);
      box(j*1.42,h-1.12,z+3.36,1.14,.17,.28,bone);
    }
    if(i%4===0)dome(0,h+.42,z,2.43,2.31,pick([jade,indigo,clay]));
    if(i%2===0)crown(0,-6,z-16,17,14+rand()*13,20,pick([0x907b86,0x847286,0x686d87]));
  });
  seal('Sun Court · distant hills',false,false);
  yield 67;
}
