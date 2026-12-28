'use strict';
// South and north plazas share the same date palms and sunlit border plants.
function createGardens(K){
  const {T,mesh}=K,{sin,cos,PI,pow}=Math;
  let seed=63737;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=list=>list[Math.floor(rnd()*list.length)];
  const gray=n=>'rgb('+n+','+n+','+n+')';
  function material(w,h,paint,cutout){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    paint(c.getContext('2d'),w,h);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;
    return new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:cutout?.32:0,side:T.DoubleSide});
  }
  const bark=material(384,1024,(c,w,h)=>{
    c.fillStyle='#83705b';c.fillRect(0,0,w,h);
    for(let i=-1;i<51;i++){
      const y=i*21;
      for(let j=-1;j<=12;j++){
        const x=j*32+(i%2)*16;
        c.fillStyle=pick(['#736457','#928370','#aca393','#a1957f','#867462']);
        c.beginPath();c.moveTo(x-16,y);c.lineTo(x-13,y-9);
        c.lineTo(x,y-14);c.lineTo(x+15,y-7);c.lineTo(x+16,y);
        c.lineTo(x,y+9);c.fill();
        c.strokeStyle='#432c2166';c.lineWidth=3;c.stroke();
        c.strokeStyle='#fff7cd70';c.lineWidth=1.5;c.beginPath();
        c.moveTo(x-12,y-7);c.lineTo(x,y-12);c.lineTo(x+9,y-9);c.stroke();
      }
    }
    for(let k=0;k<4500;k++){
      c.fillStyle=k%2?'#0000002b':'#ffffff32';
      c.fillRect(rnd()*w,rnd()*h,1.5,1+6*rnd());
    }
  });
  const feather=material(512,1024,(c,w,h)=>{
    c.translate(w/2,h-2);c.scale(1,-1);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      for(let i=0;i<67;i++){
        const y=85+i*13.6+5*rnd(),t=i/67;
        const x=(.7+.3*rnd())*(40+191*pow(sin(PI*t),.56))*(1-.45*t);
        const above=9+(1.04-t)*(.42+rnd()*.42)*x;
        const width=6+rnd()*9;
        c.fillStyle=gray(174+Math.floor(rnd()*81));
        c.beginPath();c.moveTo(-1,y-width);
        c.quadraticCurveTo(x*.55,y+above*.22,x,y+above);
        c.quadraticCurveTo(x*.55,y+above*.5+width,-1,y+width);
        c.fill();
        c.strokeStyle='#151a1259';c.lineWidth=1.9;
        c.beginPath();c.moveTo(0,y);c.quadraticCurveTo(x*.52,y+above*.34,x,y+above);c.stroke();
      }
      c.restore();
    }
    c.fillStyle='#fffddd';c.beginPath();c.moveTo(-9,0);c.lineTo(0,1019);c.lineTo(10,0);c.fill();
  },true);
  const cluster=material(384,384,(c,w,h)=>{
    for(let i=0;i<23;i++){
      const xx=(rnd()-.5)*1.66,xx2=xx*(.75+rnd()*.32);
      const a=w/2+xx*160,b=55+Math.abs(xx)*92+rnd()*58;
      c.strokeStyle='#acac99';c.lineWidth=4;
      c.beginPath();c.moveTo(w/2+xx2*128,h);c.lineTo(a,b);c.stroke();
      for(let j=0;j<9;j++){
        const t=j/8,side=j%2?-1:1;
        const x=(w/2+xx2*128)*(1-t)+a*t,y=h*(1-t)+b*t;
        const len=24+rnd()*33;
        c.save();c.translate(x,y);c.rotate(side*(.14+rnd()*1.22));
        c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-16,-len*.45,-12,-len*.85,0,-len);
        c.bezierCurveTo(14,-len*.86,16,-len*.43,0,0);c.fillStyle=gray(157+Math.floor(98*rnd()));c.fill();
        c.fillStyle='#ffffff54';c.fillRect(-.85,-len*.84,1.7,len*.84);c.restore();
      }
    }
  },true);
  const lance=material(128,512,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,0);
    ['#ebebeb','#acacac','#e6e6e6','#fff','#bfbfbf','#f8f8f8'].forEach((shade,i)=>g.addColorStop([0,.37,.49,.5,.54,1][i],shade));
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<55;i++){
      c.fillStyle=i%2?'#ffffff25':'#20202022';c.fillRect(w*rnd(),h*rnd(),1,128);
    }
  });
  // Reuse the same coloured vertices and UVs at distance. Every blade keeps
  // its root, centre fold and tip. Trunks keep the flared base and crown.
  function farGrid(width,height,columns,rows,range){
    const indices=[];
    for(let j=1;j<rows.length;j++)for(let i=1;i<columns.length;i++){
      const a=width*rows[j-1],b=width*rows[j],l=columns[i-1],r=columns[i];
      indices.push(a+l,a+r,b+r,a+l,b+r,b+l);
    }
    return {stride:width*height,indices,range};
  }
  const frondSteps=K.mobile?5:9,bladeSteps=K.mobile?3:6;
  const fronds=farGrid(3,frondSteps+1,[0,1,2],K.mobile?[0,2,3,5]:[0,3,6,9],K.mobile?46:62);
  const blades=farGrid(3,bladeSteps+1,[0,1,2],K.mobile?[0,1,3]:[0,2,4,6],K.mobile?32:44);
  const trunks=farGrid(13,12,[0,2,4,6,8,10,12],[0,1,3,6,8,9,11],K.mobile?48:68);
  function patch(){
    const p=[],rgb=[],uv=[],idx=[];
    function v(x,y,z,u,t,clr,k){
      p.push(x,y,z);uv.push(u,t);rgb.push(clr.r*k,clr.g*k,clr.b*k);
      return p.length/3-1;
    }
    function quad(i,row){idx.push(i-row-1,i-row,i,i-row-1,i,i-1)}
    function send(mat,x,y,z,grid){
      const g=new T.BufferGeometry();
      if(grid)g.userData.foliage=grid;
      for(const [key,a,n] of [['position',p,3],['uv',uv,2],['color',rgb,3]])g.setAttribute(key,new T.Float32BufferAttribute(a,n));
      g.setIndex(idx);g.computeVertexNormals();mesh(g,mat,x,y,z);
    }
    return {v,quad,send};
  }
  function palm(x,y,z,h){
    const angle=rnd()*6.283,dx=.058*cos(angle),dz=.058*sin(angle);
    const trunk=patch(),crown=patch(),brown=new T.Color(0xb29e88);
    const ring=[0,.035,.12,.24,.36,.48,.56,.6,.65,.69,.74,.78];
    for(let j=0;j<ring.length;j++){
      const t=ring[j],f=sin(t*1.9),r=[.043,.037,.03,.026,.024,.023,.022,.026,.032,.039,.032,.009][j];
      for(let i=0;i<=12;i++){
        const a=PI*i/6,rad=r*(1+.032*sin(5*a+j));
        const id=trunk.v(h*(dx*f+cos(a)*rad),t*h,h*(dz*f+sin(a)*rad),i/12,t/.78,brown,
          (.7+(.16*rnd()))*(1-.48*pow(t/.78,5)));
        if(i&&j)trunk.quad(id,13);
      }
    }
    trunk.send(bark,x,y,z,trunks);
    const shift=h*sin(.71*1.9);
    // Curve the fronds in three dimensions and fold each side over its own midrib.
    for(let j=0;j<33;j++){
      const a=angle+j*2.39996+.23*rnd(),t=j/32;
      const dead=j<6,bend=dead?.27:.39-.18*t;
      const spread=(dead?.08+.06*rnd():.195+.15*sin(t*PI)+.06*rnd())*h;
      const rise=dead?.05:.17+.343*t;
      const hue=new T.Color(dead?pick([0xaf7734,0x996731,0x75512a]):
        t<.43?pick([0x778324,0x7d8116,0x59711c,0x697c17]):
        pick([0x869a1f,0xa8af1d,0x8eac1b,0x7e9617]));
      const width=h*(dead?.04:.058+.025*rnd()),curl=(rnd()-.5)*.11;
      const segments=frondSteps;
      for(let k=0;k<=segments;k++){
        const f=k/segments,dist=f*spread;
        const yy=h*(.66+.08*t+rise*f-bend*f*f);
        for(let q=-1;q<=1;q++){
          const waist=(.55+.45*sin(f*PI))*width;
          const side=waist*q+h*curl*f*f;
          const Y=yy-Math.abs(q)*waist*(.14+.68*f)+q*waist*sin(a+f*3)*.28;
          const id=crown.v(shift*dx+cos(a)*dist-sin(a)*side,Y,shift*dz+sin(a)*dist+cos(a)*side,
            (q+1)*.5,f,hue,(.47+1.48*Math.min(1,f*1.7))*(q===0?1.13:.88));
          if(k&&q>-1)crown.quad(id,3);
        }
      }
    }
    crown.send(feather,x,y,z,fronds);
  }
  function bush(x,y,z,h,red=false){
    const clump=patch(),start=rnd()*PI;
    for(let j=0;j<26;j++){
      const a=start+j*2.39996+.28*rnd(),t=j/25;
      const d=(1-t*.83)*(.7+.33*rnd()),rise=.16+.75*t+.14*rnd(),arc=.35*(1-t);
      const base=new T.Color(red?pick([0x9f2c0b,0xc03d0e,0xc95519,0x9c5b16]):
        pick([0x959b18,0x677e18,0x789219,0x819127,0x9ca622]));
      const radius=(.06+.045*rnd())*h;
      const segments=bladeSteps;
      for(let k=0;k<=segments;k++){
        const f=k/segments,dist=h*d*f,high=h*(rise*f+4*arc*f*(1-f));
        const wid=radius*(k===segments?.016:.42+.58*sin(f*PI));
        for(let q=-1;q<=1;q++){
          const id=clump.v(cos(a)*dist-sin(a)*wid*q,high+Math.abs(q)*wid*.42+q*wid*sin(a)*.25,
            sin(a)*dist+cos(a)*wid*q,(q+1)*.5,f,base,(.19+1.1*f+.33*t)*(q===1?.78:1.04));
          if(k&&q>-1)clump.quad(id,3);
        }
      }
    }
    clump.send(lance,x,y,z,blades);
  }
  function hedge(x,y,z,w,d,h){
    const clip=patch();
    const nx=Math.max(1,Math.ceil(w/(.68*h))),nz=Math.max(1,Math.ceil(d/(.68*h)));
    for(let j=0;j<nx;j++)for(let k=0;k<nz;k++){
      if(j&&k&&j!==nx-1&&k!==nz-1&&nx*nz>140&&(j+k)%2)continue;
      const X=w*((j+.39+.22*rnd())/nx-.5),Z=d*((k+.39+.22*rnd())/nz-.5);
      const start=rnd()*PI,clr=new T.Color(pick([0xc7ce1a,0xabb719,0xbac625,0xa3ae12,0xc9c331]));
      const high=h*(1+.17*rnd());
      for(let i=0;i<3;i++){
        const a=start+i*PI/3,b=high*(.49+.19*rnd());
        for(let v=0;v<2;v++)for(let u=0;u<2;u++){
          const along=(2*u-1)*b,across=(v-.5)*h*(i-1)*.47;
          const id=clip.v(X+cos(a)*along+sin(a)*across,v*high,Z+sin(a)*along-cos(a)*across,
            u,v,clr,v?1.57:.19);
          if(u&&v)clip.quad(id,2);
        }
      }
    }
    clip.send(cluster,x,y,z);
  }
  return {palm,hedge,bush,feather};
}

