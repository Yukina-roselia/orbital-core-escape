'use strict';
// Only the sculpture belongs to the suite. South-facing panes use the
// same sunlit court and sight lines as the exterior camera.
function buildExecutiveSculpture(K) {
  if(!K.statue)return;
  const {T,PI,instance,paint,white}=K;
  const {sin,cos,min}=Math;
  const turn=2*PI, V=(...args)=>new T.Vector3(...args);
  const upright=new T.CylinderGeometry(1,1,1,28);
  const piece=(g,x,y,z,w,h,d,c,ry,rz,rx,m)=>instance(g,x,y,z,w,h,d,c,ry,rz,rx,m,false);
  const geometry=(p,u,idx)=>{
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(u,2));geo.setIndex(idx);geo.computeVertexNormals();
    return geo;
  };
  buildSculpture(K.statue);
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

// Shared backdrop beyond the south parapet. The stairs, road, H3/H4
// gates, sniper roof and palm beds in front of it are the playable court.
// Nothing here overlaps a floor, supplies, cover or a navigable surface.
function buildSouthBank(K,{cyl,white,amber,deck,feather}){
 const {T,layer,mesh,box,beam,rod,tile}=K;
 layer('southBank');
 const steel=0x425467,trim=0xaebbc2,pale=0xdee4dc,rail=0xeea02e,
   asphalt=0x677584,glass=0x1d455d,turf=0x708640,sand=0xc4a679,water=0x397b89;
 const {sin,cos,PI}=Math,base=-7.32;
 const line=(x,z,u,v,y,w,h,c)=>box((x+u)*.5,y,(z+v)*.5,Math.hypot(u-x,v-z),h,w,c,-Math.atan2(v-z,u-x));
 // One unbroken bank curves into the water. Keep the ridge lower than
 // the mountain ring in both the short and extended versions of the map.
 box(0,-10.97,164,560,.5,266,sand);
 {
   const g=new T.BufferGeometry(),p=[],rgb=[],idx=[],c=new T.Color();
   const rows=[[68,-11.2,.1,0x998366],[76,-9.68,.43,0xb79b72],[80,-9.18,.82,0xceaf81],
     [90,-7.17,1.6,0xc8a478],[101,-3.19,3.28,0xdcc094],[114,-4.5,2.06,0xc5a37e],
     [138,-.98,4.4,0xd4b992],[167,-1.96,3.9,0xceb28f],[218,-3.84,3.18,0xddc39e],[274,-5.93,.9,0xe8cda8]];
   const N=K.mobile?57:81;
   for(let j=0;j<rows.length;j++){
     const [z,y,h,col]=rows[j];
     for(let i=0;i<N;i++){
       const x=480*(i/(N-1)-.5)+1.35*cos(5*i+3.27*j);
       const wave=.68*sin(.084*x+.91*j)+.57*cos(.147*x-.57*j)+.25*sin(.39*x+2.35*j);
       p.push(x,y+h*wave,z+2.51*sin(.105*x)+1.07*sin(x*.45+j));
       c.set(col).multiplyScalar(1+.05*wave);
       rgb.push(c.r,c.g,c.b);
       const k=i+j*N;
       if(i&&j)idx.push(k-N-1,k-1,k,k-N-1,k,k-N);
     }
   }
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);
   mesh(g,sand);
 }
 box(0,-10.47,54.1,164,.32,46,water);
 for(let i=0;i<65;i++){
   const x=sin(i*5.91)*64,z=54+cos(i*2.18)*20;
   box(x,-10.296,z,.8+1.93*cos(i)**2,.008,.09,0x64949c,.04);
 }
 // The garden island tapers toward the launch causeway.
 function triangle(half,n,s,y,c){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute([-half,y,n,0,y,s,half,y,n],3));
   g.computeVertexNormals();mesh(g,c);
 }
 triangle(31,31,60,base,0x9ba4a2);
 triangle(19.1,34.8,54.3,base+.04,0xd6d7ca);
 triangle(15.6,35.7,51.7,base+.07,turf);
 for(const j of [-1,1]){
   line(31*j,31,0,60,base-1.66,1.3,3.5,steel);
   line(31*j,31,0,60,base+.17,1.36,.3,trim);
   line(31*j,31,0,60,base+.36,.4,.1,rail);
   line(22*j,33.6,0,56,base+.046,2.54,.08,asphalt);
   line(19*j,34.84,0,54.36,base+.14,.36,.24,pale);
   for(let i=0;i<10;i++)line((21-2.033*i)*j,34.6+i*2.07,(20-2.033*i)*j,35.62+i*2.07,base+.1,.1,.014,pale);
   for(let i=0;i<7;i++){
     const d=15-i*2.15,z=35.6+i*2.16;
     box(j*(d-.63),base+.42,z,2.48,.78,1.26,0x506934,j*.79);
     box(j*(d-.67),base+.86,z,2.39,.12,1.16,0x879d41,j*.79);
   }
 }
 for(const [r,y,h,c] of [[4.62,.17,.18,pale],[4.15,.34,.28,steel],[3.84,.51,.12,0x4c9ba7],[1.33,.67,.41,trim]]){
   cyl(0,base+y,41.5,r,h,c,28);
 }
 for(let i=0;i<3;i++){
   const t=2*PI*i/3;
   beam([cos(t),base+.86,41.5+sin(t)],[.43*cos(t+1.3),base+3.63,41.5+.43*sin(t+1.3)],.34,trim);
 }
 mesh(new T.IcosahedronGeometry(.66,1),rail,0,base+3.57,41.5);
 // Shorter strips share the near palms’ frond texture and cutout material.
 for(const j of [-1,1])for(const [u,z,h] of [[19.75,34.5,5.72],[12.48,35.82,4.63],[5.83,44.84,4.2],[2.66,48.11,3.55]]){
   const x=u*j;
   cyl(x,base+h*.5,z,.136,h,0x745236,6);
   const g=new T.BufferGeometry(),p=[],idx=[],uv=[],rgb=[],color=new T.Color();
   const leaves=K.mobile?12:18,segments=K.mobile?3:4;
   for(let i=0;i<leaves;i++){
     const t=i/(leaves-1),a=i*2.4+u*j,r=h*(.25+.21*sin(t*PI));
     for(let k=0;k<=segments;k++){
       const f=k/segments,w=h*(.078+.012*sin(f*PI));
       const b=h*((.22+.48*t)*f-(.54-.23*t)*f*f);
       color.set(t<.18?0xa47b41:t<.55?0x86a124:0xa8bc20).multiplyScalar(.64+Math.min(1,f*1.8)*1.21);
       const v=p.length/3;
       for(const side of [-w,w]){
         p.push(r*f*cos(a)-side*sin(a),b+side*.33*cos(a),r*f*sin(a)+side*cos(a));
         uv.push(side>0?1:0,f);
         rgb.push(color.r,color.g,color.b);
       }
       if(k)idx.push(v-2,v-1,v,v,v-1,v+1);
     }
   }
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   mesh(g,feather,x,base+h,z);
 }
 // Service bridge and launch pad southwest of the main gate.
 line(-1,56,-36,77,base-.6,8.7,1.26,steel);
 line(-1,56,-36,77,base+.06,8.56,.09,asphalt);
 for(const j of [-1,1])line(-1+2*j,56+3.42*j,-36+2*j,77+3.42*j,base+.31,.32,.6,trim);
 const rx=-31,rz=72;
 box(rx,base-1.64,rz,29,3.3,21,asphalt,.1);
 for(const [r,h,y,c] of [[4,.6,.3,steel],[1.32,3,2,0x415364],[1.18,12.4,9.7,pale],[1.19,1.1,13.7,rail],[1.2,.68,6.3,steel]]){
    cyl(rx,base+y,rz,r,h,c,16);
 }
 mesh(new T.ConeGeometry(1.18,3.5,16),pale,rx,base+17.65,rz);
 for(const j of [-1,1]){
   cyl(rx+1.61*j,base+5.4,rz,.47,8.43,pale,10);
   mesh(new T.ConeGeometry(.47,1.28,10),rail,rx+1.61*j,base+10.24,rz);
 }
 const ux=rx-4.68;
 for(const i of [-1,1])for(const k of [-1,1])box(ux+i*1.75,base+9.6,rz+k*1.44,.34,19.2,.34,steel);
 for(let i=0;i<6;i++){
   const y=base+3.2*i;
   box(ux,y,rz,4.53,.39,3.63,i%2?rail:steel);
   for(const j of [-1,1])beam([ux+j*1.75,y,rz-1.44],[ux-j*1.75,y+3.15,rz-1.44],.144,trim);
   if(i===2||i===4)box(ux+2.73,y+.54,rz,2.92,.61,1.54,steel);
 }
 box(ux,base+19.63,rz,4.9,1.67,3.62,trim);
 rod([ux,base+19.9,rz],[ux,base+24,rz],.069,steel);
 box(ux,base+24,rz,.21,.35,.21,amber);
 // Test bays on the southeast bank, with the cylinder and gantry visible
 // over the seawall from both the office and the road.
 box(38,base-1.83,62,44,3.61,34,steel);
 box(38,base+.01,62,43.92,.16,33.92,deck.pave);
 for(const [x,z,w,d,h] of [[42,62,23,13,9.7],[26,73,15,8,6.44],[-48,61,19,16,7.8]]){
   box(x,base+h*.5,z,w,h,d,tile(0xb1babc,8,4));
   box(x,base+h-.86,z,w+.38,1.8,d+.38,steel);
   box(x,base+h+.16,z,w+.51,.31,d+.51,pale);
   box(x,base+h-2.96,z-d*.5-.045,w,.93,.12,glass);
   for(let u=-w/2;u<=w/2+.01;u+=w/7)box(x+u,base+h*.5,z-d*.5-.13,.18,h,.31,trim);
   for(let k=-1;k<2;k++)box(x+k*w*.28,base+h+.66,z,2.84,.76,4.6,asphalt);
 }
 cyl(34,base+2.31,51,2.12,16,trim,20,PI/2);
 for(let k=-2;k<=2;k++){
   cyl(34+3.54*k,base+2.31,51,2.17,.3,steel,20,PI/2);
   box(34+3.54*k,base+.62,51,.68,1.13,4.3,steel);
 }
 for(const x of [22,48]){
   box(x,base+4.76,48,.55,9.48,.81,rail);
   box(x,base+4.76,53,.55,9.48,.81,rail);
   box(x,base+9.42,50.5,1.13,.76,7.25,steel);
 }
 box(35,base+9.23,50,28,.82,1,rail);
 box(35,base+8.72,49.56,28,.17,.19,steel);
 for(let i=0;i<5;i++)box(24+i*5.5,base+9.22,49.48,1.3,.16,.056,white);
}

