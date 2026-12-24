'use strict';
// South glazing looks out onto the launch campus. World +Z is south.
function buildVista(K) {
  const {T,PI,instance,paint,texMat,white}=K;
  const {sin,cos,abs,sqrt,pow,exp,max,min}=Math;
  const turn=2*PI, V=(...args)=>new T.Vector3(...args);
  const cube=new T.BoxGeometry(),upright=new T.CylinderGeometry(1,1,1,28);
  const q=new T.Quaternion(),rot=new T.Euler(0,0,0,'YXZ'),up=V(0,1,0);
  const flat=new T.MeshBasicMaterial({vertexColors:true,fog:false});
  const piece=(g,x,y,z,w,h,d,c,ry=0,rz=0,rx=0,m=flat)=>instance(g,x,y,z,w,h,d,c,ry,rz,rx,m,false);
  const block=(x,y,z,w,h,d,c,ry=0)=>piece(cube,x,y,z,w,h,d,c,ry);
  const pipe=(x,y,z,r,h,c)=>piece(upright,x,y,z,r,h,r,c);
  function brace(a,b,w,c) {
    const dv=V(...b).sub(V(...a)),len=dv.length();
    q.setFromUnitVectors(up,dv.normalize());rot.setFromQuaternion(q,'YXZ');
    piece(cube,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,len,w,c,rot.y,rot.z,rot.x);
  }
  const geometry=(p,u,idx)=>{
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(u,2));geo.setIndex(idx);geo.computeVertexNormals();
    return geo;
  };
  let seed=20261213;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const grid=Float32Array.from({length:65536},()=>noise()-.5);
  const fb=(x,z)=>{
    const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j,s=a*a*(3-2*a),t=b*b*(3-2*b),r=(j&255)<<8,n=((j+1)&255)<<8;
    return (1-t)*((1-s)*grid[r+(i&255)]+s*grid[r+((i+1)&255)])+
       t*((1-s)*grid[n+(i&255)]+s*grid[n+((i+1)&255)]);
  };

  // A complete sky dome keeps the view continuous even against the glass.
  const sky=texMat(paint(768,384,(ctx,w,h)=>{
    const grad=ctx.createLinearGradient(0,0,0,h);
    for(const [k,c] of [[0,'#88a9c0'],[.295,'#d4e4f0'],[.395,'#eaf2fa'],[.475,'#fffaf5'],[.52,'#fff4dc'],[.72,'#dbbf99'],[1,'#9f9085']])grad.addColorStop(k,c);
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
    const im=ctx.getImageData(0,0,w,h);
    for(let v=70;v<192;v++)for(let u=0;u<w;u++){
      const x=u/w*turn, z=v/8;
      const value=fb(cos(x)*6+z,sin(x)*6+z)+.5*fb(u/23,z*2)+.25*fb(u/12,z*4);
      const alpha=min(.55,max(0,value+.06)),p=4*(v*w+u);
      for(let j=0;j<3;j++)im.data[p+j]+=(255-im.data[p+j])*alpha;
    }
    ctx.putImageData(im,0,0);
  }),{side:T.BackSide,fog:false});
  piece(new T.SphereGeometry(1,40,24),0,2,15,58,58,58,'#ffffff',0,0,0,sky);

  // The three ridges use actual folded terrain; the baked relief uses the
  // same height function as the silhouette, sampled at a higher resolution.
  function terrain(layer,radius,extent,tint,height,relief) {
    const arc=PI*1.05,N=120,M=14,p=[],uv=[],cells=[];
    function surface(a,b) {
      const x=cos(a)*9+layer*8,z=sin(a)*9+layer*17;
      const u=x+b*1.55,v=z+b*2.91;
      const crest=.59+.077*fb(2*x,2*z)+.061*cos(a*8);
      const n=fb(u,v)*3.5+1.65*fb(u*2,v*2)+.92*fb(u*4,v*4)+.44*fb(8*u,v*8)+.24*fb(16*u,v*16);
      const basin=exp(-a*a*2.7);
      const peak=height+relief*(.72*sin(a*3+.7+layer)+.27*cos(a*7-.29)+.58*fb(x,z)+.137*n)-basin*(layer===2?3.3:1.85);
      const foot=pow(max(0,1-abs(b-crest)*1.58),.93);
      return -5.9+(5.85+peak)*foot+n*.88*sin(PI*b);
    }
    for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
      const a=arc*(i/N-.5),b=j/M,r=radius+extent*b;
      p.push(sin(a)*r,surface(a,b),15+cos(a)*r);uv.push(i/N,1-b);
      if(i<N&&j<M){const k=j*(N+1)+i;cells.push(k,k+N+1,k+1,k+1,k+N+1,k+N+2)}
    }
    const texture=paint(1536,128,(ctx,W,H)=>{
      const pixels=ctx.createImageData(W,H),arr=pixels.data,field=new Float32Array(W*H);
      for(let j=0;j<H;j++)for(let i=0;i<W;i++)field[j*W+i]=surface(arc*(i/W-.5),j/H);
      for(let j=0;j<H;j++)for(let i=0;i<W;i++){
        const k=j*W+i,v=field[k];
        const dx=(field[j*W+(i+1)%W]-v)*W/(arc*(radius+j/H*extent));
        const dz=(field[min(j+1,H-1)*W+i]-v)*H/extent;
        const l=(.69*dx+.66+.33*dz)/sqrt(1+dx*dx+dz*dz);
        const rocks=fb(i*.047,v*1.32)*18+fb(i*.27,v*3.32+j*.62)*8;
        const contrast=(12+layer*5)*(l-.39)+noise()*11-5.5+fb(i*.1,j*.81)*12+fb(i*.83,j*2.62)*8+rocks;
        for(let channel=0;channel<3;channel++)arr[4*k+channel]=tint[channel]+contrast+v*.8;
        arr[4*k+3]=255;
      }
      ctx.putImageData(pixels,0,0);
    });
    piece(geometry(p,uv,cells),0,0,0,1,1,1,'#ffffff',0,0,0,texMat(texture,{side:T.DoubleSide,fog:false}));
  }
  terrain(0,35.2,18,[225,212,199],7.7,3.72);
  terrain(1,29.1,13,[206,185,159],4.7,3.33);
  terrain(2,24.2,12.5,[221,196,165],.58,1.44);

  // Roofline, aprons and adjoining campus buildings. All are behind the glazing.
  block(0,-5.78,17,98,.9,98,'#c1b6a4');
  block(0,-5.21,27,49,.25,8,'#aaa59d');
  for(let f of [-1,1])block(0,-5.075,27+f*3.6,48,.03,.084,'#ede8cb');
  for(let j=-24;j<25;j+=2.6)block(j,-5.07,27,1.24,.03,.127,'#ede8cb');
  block(0,-.96,16.48,33,3.83,1.52,'#858583');
  block(0,1,16.46,33,.16,1.59,'#d0c9bc');
  for(let i=-15;i<16;i+=1.5)block(i,1.09,16.44,.038,.028,1.58,'#8d8b87');
  function lab(x,z,w,d,top,tone){
    const H=top+5.6;
    block(x,top-H/2,z,w,H,d,tone);
    block(x,top-.89,z,w+.1,1.08,d+.1,'#73828b');
    for(let j=1;j*2.32<H-1.82;j++) {
      const row=top-.89-j*2.32;
      block(x,row,z,w+.11,.82,d+.115,'#899393');
      block(x,row-.53,z,w+.166,.145,d+.161,'#aba79f');
    }
    for(let i=0;i<=w;i+=2.41)block(x-w/2+i,top-H*.55,z-d/2-.044,.069,H*.83,.13,'#b0ada4');
    for(let f of [-1,1])for(let i=0;i<=d;i+=2.31)block(x+f*(w/2+.066),top-H*.53,z-d/2+i,.152,H*.84,.074,'#999f9e');
    block(x,top+.04,z,w+.42,.27,d+.44,'#e0d9ca');
    block(x,top+.225,z,w+.18,.14,d+.24,'#888e8b');
    for(let i=0;i<w;i+=1.58)block(x-w/2+i,top-1.08,z-d/2-.12,.107,2.02,.14,'#c7c4be');
    for(let f of [-1,1])for(let i=0;i<d;i+=1.58)block(x+f*(w/2+.11),top-1.08,z-d/2+i,.15,2.02,.13,'#c7c4be');
    for(let i=0;i<3;i++){
      const ax=x+(i-1)*w*.23,az=z+sin(i)*d*.18;
      block(ax,top+.57,az,w*.15,.76,d*.34,'#999d9b');block(ax,top+.99,az,w*.155,.106,d*.35,'#d2d0c8');
      for(let j=0;j<5;j++)block(ax,top+.4+j*.093,az-d*.171,w*.138,.04,.064,'#707879');
    }
    for(let j=0;j<2;j++)block(x,top+.545+j*.357,z-d/2+.09,w,.04,.042,'#798086');
    for(let j=0;j<=8;j++)block(x+w*(j/8-.5),top+.55,z-d/2+.09,.04,.75,.04,'#7e8284');
  }
  lab(-18.72,32,12.4,9.6,3.47,'#9ca4a8');
  lab(18.8,33.3,13.6,7.9,-.84,'#d9d2c5');
  lab(4.6,37.21,9.7,4.81,-1.6,'#bcbab3');
  lab(-23.9,20.42,11.42,12,-.91,'#bcb4a3');
  lab(25.31,22.61,10.62,11.61,2.45,'#c4bdb2');
  const hangarMark=K.label('southLabWing',(c,w,h)=>{
    c.fillStyle='#606e78';c.fillRect(0,0,w,h);
    c.fillStyle='#e1e0da';c.font='bold 207px Cond,Arial';c.textAlign='center';c.fillText('H  0 3',w/2,231);
    c.fillStyle='#efb65d';c.fillRect(0,0,17,h);c.fillStyle='#b1bbbb';c.fillRect(82,284,w-164,5);
  },620,380);
  K.face(-16.88,-.79,27.15,5.6,3.42,hangarMark,PI);

  // Tapered tower on an open braced base. Backlit surfaces catch the desert haze.
  const tx=-4,tz=39,light='#cdcac3',grey='#999d9b',dark='#828788';
  block(tx,-4.06,tz,6.61,3.21,5.96,'#bcb9b1');
  block(tx,-3.02,tz-.02,6.67,.71,6.02,dark);
  block(tx,-2.47,tz,6.82,.18,6.13,light);
  pipe(tx,2.75,tz,.713,10.95,grey);
  for(let k=0;k<8;k++){
    const a=k*turn/8,xx=cos(a),zz=sin(a);
    const point=(r,y)=>[tx+xx*r,y,tz+zz*r];
    brace(point(3.01,-2.55),point(.65,3.12),.19,dark);
    brace(point(1.55,.62),point(.69,-1.69),.097,grey);
    brace(point(.743,1.7),point(.743,8.32),.139,xx>0?light:'#b8b9b6');
    if(k%2===0){
      brace(point(2.21,-.66),[tx+cos(a+turn/8)*.78,1.7,tz+sin(a+turn/8)*.78],.079,grey);
      brace(point(.76,5.3),point(2.51,7.79),.122,dark);
    }
  }
  for(let j=0;j<5;j++)pipe(tx,2.19+j*1.12,tz,.818,.1,grey);
  pipe(tx,7.85,tz,2.94,.229,dark);pipe(tx,8.13,tz,2.81,.441,'#b5b7b4');
  pipe(tx,8.6,tz,1.79,.52,grey);pipe(tx,8.94,tz,2.22,.23,light);
  pipe(tx,9.42,tz,1.51,.81,dark);pipe(tx,10.03,tz,2.26,.48,light);
  pipe(tx,10.37,tz,1.89,.23,grey);
  for(let j=0;j<24;j++){
    const a=turn*j/24,b=turn*(j+1)/24;
    const rim=(aa,y)=>[tx+2.8*cos(aa),y,tz+2.8*sin(aa)];
    brace(rim(a,8.2),rim(a,8.83),.045,grey);brace(rim(a,8.8),rim(b,8.8),.043,dark);
    brace([tx+1.53*cos(a),8.93,tz+1.53*sin(a)],[tx+2.02*cos(a),9.93,tz+2.02*sin(a)],.089,light);
  }
  for(let i=0;i<4;i++){
    const x=tx+cos(i*1.57)*1.5,z=tz+sin(i*1.57)*1.5;
    pipe(x,11.04,z,.052,1.68,grey);pipe(x,11.86,z,.084,.14,'#c58457');
  }
  pipe(tx,11.73,tz,.19,2.57,light);pipe(tx,13.94,tz,.078,2.32,dark);
  pipe(tx,15.1,tz,.096,.21,'#de9268');

  K.indoors?.();
  if(K.statue)buildSculpture(K.statue);
  function buildSculpture({x,z,base=0,h,w,d}){
    const H=h-base,R=.5*min(w,d),yaw=PI*.744;
    // A small procedural reflection probe gives the polished ribbons a moving highlight.
    const probe=new T.CubeTexture();
    probe.images=Array.from({length:6},(_,side)=>paint(128,128,(c,W,H)=>{
      const g=c.createLinearGradient(0,0,0,H);
      const levels=[[0,'#5e6469'],[.13,'#a8a69d'],[.24,'#dfdfd6'],[.34,'#f0f3fc'],[.374,'#8fa7b0'],[.453,'#1b3548'],[.51,'#182d37'],[.53,'#b2a27d'],[.59,'#d5d0bd'],[.62,'#766d65'],[1,'#40464c']];
      for(const [v,k] of levels)g.addColorStop(v,k);
      c.fillStyle=side===2?'#fcfaf4':side===3?'#9d9990':g;c.fillRect(0,0,W,H);
      if(side!==2&&side!==3){
        c.fillStyle=side===5?'#e7ecf3':'#fffefa';c.fillRect(side===1?6:31,9,side===5?78:24,59);
        c.fillRect(86,6,5,64);c.fillStyle='#343638';c.fillRect(41,9,3,74);
        c.fillStyle='#e4c99c';c.fillRect(107,10,2,85);
      }
    }).image);
    probe.colorSpace=T.SRGBColorSpace;probe.needsUpdate=true;
    const glossy=new T.MeshBasicMaterial({vertexColors:true,envMap:probe,reflectivity:.81,combine:T.MixOperation,side:T.DoubleSide});
    const bronze=new T.MeshBasicMaterial({vertexColors:true,envMap:probe,reflectivity:.64,combine:T.MultiplyOperation,side:T.DoubleSide});
    const silver='#e0eef5',gold='#ffe1a0';
    const put=(g,c,m)=>piece(g,x,base,z,1,1,1,c,yaw,0,0,m);
    const step=(bottom,top,r,col,m)=>piece(upright,x,base+H*(bottom+top)*.5,z,R*r,H*(top-bottom),R*r,col,0,0,0,m);
    step(0,.032,.926,'#22292a',white);step(.032,.041,.962,'#c0af8f',bronze);
    step(.041,.063,.893,'#646b6e',glossy);step(.063,.071,.869,'#f2e4c8',white);
    step(.071,.084,.791,'#444f55',glossy);
    function facets(points,c,m){
      const p=[],uv=[],idx=[];
      for(const corners of points){
        const k=p.length/3;
        for(let i=0;i<corners.length;i++){
          const [u,y,v]=corners[i];p.push(u*R,y*H,v*R);uv.push(i===0||i===3?0:1,i<2?0:1);
        }
        idx.push(k,k+1,k+2);if(corners.length===4)idx.push(k,k+2,k+3);
      }
      put(geometry(p,uv,idx),c,m);
    }
    function spire(cx,cz,breadth,depth,high,slant,tilt){
      const A=[cx-breadth,.077,cz],B=[cx,.079,cz+depth],C=[cx+breadth,.079,cz],D=[cx,.077,cz-depth];
      const a=[cx-breadth+tilt,high,cz],b=[cx+tilt,high-slant*.5,cz+depth],c=[cx+breadth+tilt,high-slant,cz],d=[cx+tilt,high-slant*.5,cz-depth];
      facets([[A,B,b,a],[C,D,d,c],[a,b,c,d]],silver,glossy);
      facets([[B,C,c,b],[D,A,a,d]],gold,bronze);
      const E=[cx-breadth+.018,.077,cz+depth*.134],e=[cx-breadth+tilt+.018,high-.006,cz+depth*.134];
      facets([[A,E,e,a]],'#fff2cb',white);
    }
    spire(-.34,-.21,.129,.149,.971,.059,.004);
    spire(.035,-.22,.169,.177,.909,-.091,.04);
    spire(.293,-.069,.111,.157,.858,.049,-.026);
    spire(.451,.096,.07,.128,.677,.085,-.015);
    // Angular folded planes lift off from a low triangular base.
    facets([[[.126,.088,.433],[-.531,.234,.376],[-.169,.389,.192]],
            [[.126,.088,.433],[-.169,.389,.192],[.159,.481,.134]],
            [[-.169,.389,.192],[-.367,.471,.253],[.108,.56,.107]]],silver,glossy);
    facets([[[.126,.088,.433],[.159,.481,.134],[.229,.154,.066]],
            [[-.531,.234,.376],[-.413,.127,.226],[.126,.088,.433]],
            [[.108,.56,.107],[.159,.481,.134],[-.169,.389,.192]]],gold,bronze);
    // A twisted, chamfered metal band links the verticals in a continuous curve.
    const p=[],uv=[],idx=[],segments=100,cross=[[1,.68],[.85,1],[-.85,1],[-1,.68],[-1,-.68],[-.85,-1],[.85,-1],[1,-.68]];
    for(let j=0;j<=segments;j++){
      const t=j*turn/segments,ct=cos(t),st=sin(t),twist=t+.17*sin(t*2);
      const cx=R*.918*ct,cz=R*.729*st,cy=H*(.31+.153*ct+.029*st+.013*sin(2*t));
      const tangent=V(-R*.918*st,H*(-.153*st+.029*ct+.026*cos(2*t)),R*.729*ct).normalize();
      const normal=V(ct,0,st).applyAxisAngle(tangent,twist).normalize();
      const binormal=V().crossVectors(tangent,normal).normalize();
      for(let k=0;k<cross.length;k++){
        const [dx,dy]=cross[k];
        const a=V(cx,cy,cz).addScaledVector(normal,R*.067*dx).addScaledVector(binormal,H*.012*dy);
        p.push(a.x,a.y,a.z);uv.push(j/segments,k/8);
        if(j<segments){
          const n=j*8+k,m=j*8+(k+1)%8;idx.push(n,m,m+8,n,m+8,n+8);
        }
      }
    }
    put(geometry(p,uv,idx),silver,glossy);
  }
}

