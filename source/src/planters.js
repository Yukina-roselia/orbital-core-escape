'use strict';
// All of the planting is static. The leaves share one atlas and one double-sided material.
function growExecutive(K,props){
  const {T,box,neon,instance,texMat,paint,grit,face,white}=K;
  const {sin,cos,PI,pow}=Math, tau=PI*2;
  let seed=658931;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(rnd()*a.length)];
  const rgb=(c,f)=>new T.Color(c).multiplyScalar(f);
  const graphite=texMat(paint(512,384,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w*.28,h);
    g.addColorStop(0,'#ebe9df');g.addColorStop(.64,'#c3c6c7');g.addColorStop(1,'#8a9096');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<32;i++){
      let x=w*rnd(),y=h*rnd();
      for(let j=0;j<80;j++){
        x+=rnd()*8-4;y+=rnd()*5-2.5;
        c.fillStyle=rnd()>.21?'#43332b0b':'#ffd48636';c.fillRect(x,y,rnd()*4,rnd()*3);
      }
    }
    grit(c,w,h,20);
  }));
  const aggregate=texMat(paint(512,192,(c,w,h)=>{
    c.fillStyle='#c4b297';c.fillRect(0,0,w,h);
    for(let i=0;i<10000;i++){
      c.fillStyle=pick(['#211b1458','#fff9eb85','#886d5a33','#37251075']);c.fillRect(w*rnd(),h*rnd(),.6+rnd()*2.8,1.4+rnd());
    }
    for(let i=0;i<9;i++){
      const g=c.createRadialGradient(32+i*57,h*.5,0,32+i*57,h*.5,90);g.addColorStop(0,'#181e10df');g.addColorStop(1,'#181e1000');
      c.fillStyle=g;c.fillRect(i*57-79,0,212,h);
    }
    grit(c,w,h,30);
  }));
  // Grayscale leaf surfaces. Longitudinal UV follows the curved rib, with veins across the folded sides.
  const leafAtlas=paint(1024,1024,(c,w,h)=>{
    for(let i=0;i<4;i++){
      c.save();c.translate(256+512*(i%2),500+512*(i>>1));c.scale(1,-1);
      const g=c.createLinearGradient(0,0,0,488);
      g.addColorStop(0,'#666');g.addColorStop(.3,'#b9b9b9');g.addColorStop(.65,'#f9f9f9');g.addColorStop(1,'#c6c6c6');
      c.fillStyle=g;c.fillRect(-252,-7,504,502);
      const cross=c.createLinearGradient(-245,0,245,0);
      cross.addColorStop(0,'#17171747');cross.addColorStop(.39,'#eee3');cross.addColorStop(.494,'#08080850');cross.addColorStop(.5,'#fff8');cross.addColorStop(.514,'#12121233');cross.addColorStop(.78,'#eeeeee14');cross.addColorStop(1,'#2226');
      c.fillStyle=cross;c.fillRect(-252,-7,504,502);
      for(let s of [-1,1]){
        const N=i===0?13:31;
        for(let t=0;t<N;t++){
          let y=(t+.22)*460/N;
          c.beginPath();c.moveTo(0,y);c.quadraticCurveTo(s*(65+rnd()*34),y+4,s*245,y+45+rnd()*21);
          c.lineWidth=i===0?3.3:1.6;c.strokeStyle='#eeeeee65';c.stroke();
          c.lineWidth=1.1;c.strokeStyle='#00000033';c.stroke();
        }
      }
      c.strokeStyle='#fffff3b3';c.lineWidth=i===0?6:3;c.beginPath();c.moveTo(0,0);c.lineTo(0,482);c.stroke();
      if(i===0){
        c.globalCompositeOperation='destination-out';c.fillStyle='white';
        for(let side of [-1,1])for(let k=0;k<5;k++){
          let y=64+67*k+rnd()*21,x=side*(41+rnd()*48);
          c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(side*110,y+22,side*253,y+31+k*8);
          c.lineTo(side*253,y+7+k*9);c.quadraticCurveTo(side*160,y+2,x,y);c.fill();
          if(k>0&&k<4){c.beginPath();c.ellipse(side*(32+rnd()*35),y-23,5+rnd()*5,9+rnd()*9,side*.51,0,tau);c.fill()}
        }
      }
      c.restore();
    }
    grit(c,w,h,16);
  });
  const leafMat=texMat(leafAtlas,{side:T.DoubleSide,alphaTest:.46});
  const stalk=new T.CylinderGeometry(.72,1,1,4,1,true);
  function stem(x,y,z,u,v,w,a,c){
    const h=Math.hypot(u,v,w);
    if(h<.001)return;
    instance(stalk,x+u/2,y+v/2,z+w/2,a,h,a,c,Math.atan2(u,w),0,Math.acos(v/h),white,false);
  }
  // Pen for bent leaf meshes. Each small mesh is submitted to the station batch, never a separate draw call.
  function leaves(atlasId){
    const p=[],uv=[],idx=[];
    return {
      vertex(X,Y,Z,s,t){
        p.push(X,Y,Z);
        uv.push((256+(atlasId%2)*512+s*238)/1024,1-(500+(atlasId>>1)*512-t*488)/1024);
        return p.length/3-1;
      },
      tri(a,b,c){idx.push(a,b,c)},
      quad(a,b,c,d){idx.push(a,b,c,b,c,d)},
      emit(color){
        const m=new T.BufferGeometry();
        m.setAttribute('position',new T.Float32BufferAttribute(p,3));
        m.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        m.setIndex(idx);m.computeVertexNormals();
        instance(m,0,0,0,1,1,1,color,0,0,0,leafMat,false);
      }
    };
  }
  function frond(x,y,z,az,len,elev,bend,color){
    const mesh=leaves(2),X=sin(az),Z=cos(az),N=K.mobile?(len>.9?10:7):len>.9?15:11,spread=.144+rnd()*.051,tilt=rnd()*.23;
    const rib=t=>{
      const q=elev-bend*t,h=len/bend*(cos(q)-cos(elev)),r=len/bend*(sin(elev)-sin(q));
      return [x+X*r,y+h,z+Z*r];
    };
    // The central stalk and paired pinnae lie along a continuous curved axis.
    for(let j=0;j<=N;j++){
      const t=j/N,[cx,cy,cz]=rib(t),r=len*(.006-.0046*t);
      const k=mesh.vertex(cx+Z*r,cy,cz-X*r,-.12,t);mesh.vertex(cx-Z*r,cy,cz+X*r,.12,t);
      if(j)mesh.quad(k-2,k-1,k,k+1);
    }
    for(let side of [-1,1])for(let j=0;j<N;j++){
      const t=.06+.867*(j+.36*rnd())/N;
      
      const span=len*spread*(.72+.5*rnd())*pow(sin(PI*t),.51);
      const width=len*(.018+.01*rnd())*(1-.38*t)*(K.mobile?1.35:1);
      const lean=.056+t*.106,twist=(rnd()-.52)*.022;
      for(let k=0;k<3;k++){
        const f=k*.5,[rx,ry,rz]=rib(t+lean*f),reach=f*span*side;
        const u=rx+Z*reach,v=ry+span*(.41*f-(.65+tilt)*f*f),w=rz-X*reach;
        const m=k===2?0:width*(k===1?1:.62),angle=elev-t*bend;
        const a=mesh.vertex(u+X*cos(angle)*m,v+sin(angle)*m+twist,w+Z*cos(angle)*m,-.73,f);
        mesh.vertex(u-X*cos(angle)*m,v-sin(angle)*m-twist,w-Z*cos(angle)*m,.76,f);
        if(k===1)mesh.quad(a-2,a-1,a,a+1);
        if(k===2)mesh.tri(a-2,a-1,a);
      }
    }
    mesh.emit(color);
  }
  function palm(x,y,z,h){
    const start=rnd()*tau,compact=h<1.6;
    for(let n=0;n<(compact?1:2);n++){
      const a=start+n*2.4,ht=h*(n===0?.42:.24+rnd()*.16),dx=cos(a)*.093*h,dz=sin(a)*.057*h;
      stem(x,y-.04,z,dx,ht+.04,dz,h*.013,'#524b22');
      for(let j=0;j<7;j++){
        const f=j/6,az=a+2.4*j+.23*rnd();
        frond(x+dx,y+ht-.16*h*f,z+dz,az,h*(.77-.26*f+.06*rnd()),1.53-.82*f+.07*rnd(),.72+.78*f,
          rgb(pick(['#4c8d25','#307415','#337222','#639d2b','#30621a']),(1.22-.67*f)*(n===0?1:.78)));
      }
    }
  }
  function rosette(x,y,z,h,red=false){
    const phase=rnd()*tau,count=red?10:9;
    for(let j=0;j<count;j++){
      const f=j/(count-1),a=phase+2.4*j,X=sin(a),Z=cos(a),n=h*(.72+.37*rnd());
      let stemH=n*(.48-.27*f),reach=n*(.079+.29*f),div=K.mobile?4:red?6:7;
      const dx=reach*X,dz=reach*Z;
      stem(x,y-.04,z,dx,stemH+.04,dz,.008*n,red?'#873517':'#416622');
      const w=n*(red?.11:.181)*(.8+.36*rnd()),l=n*(.5+.18*rnd());
      const pitch=1.03-1.46*f+.38*(rnd()-.5),bend=1.08+rnd()*.58,roll=(rnd()-.5)*1.27;
      const mesh=leaves(red?1:(j%3===0?3:0));
      for(let k=0;k<=div;k++){
        const t=k/div,angle=pitch-bend*(t-.5),r=l/bend*(sin(pitch+bend/2)-sin(angle));
        const ry=l/bend*(cos(angle)-cos(pitch+bend/2));
        const width=w*pow(Math.max(.001,sin(PI*t)),red?.83:.62)*(red?.75+t*.5:1.27-.62*t);
        const twist=roll+.19*sin(t*tau);
        for(let side of [-1,0,1]){
          let edge=width*side;
          const p=mesh.vertex(x+dx+X*r+Z*edge*cos(twist),y+stemH+ry+edge*sin(twist)-Math.abs(edge)*.16,z+dz+Z*r-X*edge*cos(twist),side,t);
          if(k&&side!==-1)mesh.quad(p-4,p-3,p-1,p);
        }
      }
      const color=red?pick(['#bd4116','#df5b1c','#c78423','#a72817','#db8224']):pick(['#577e22','#679427','#3b7421','#438628','#578636']);
      mesh.emit(rgb(color,(1.23-.65*f)*(.82+rnd()*.38)));
    }
  }
  function shell(x,y,z,w,h,d,cutX,cutZ,color,material){
    const shape=new T.BoxGeometry(w,h,d),a=shape.attributes.position;
    for(let i=0;i<a.count;i++){
      if(a.getY(i)>0)a.setXYZ(i,a.getX(i)*(1-2*cutX/w),a.getY(i),a.getZ(i)*(1-2*cutZ/d));
    }
    shape.computeVertexNormals();instance(shape,x,y+h/2,z,1,1,1,color,0,0,0,material,true);
  }
  for(const b of props){
    if(b.kind!=='pot'&&b.kind!=='planter')continue;
    const {x,z,w,d,h}=b,base=b.base||0,H=h-base,pot=b.kind==='pot';
    const [sx,sz]=pot?[.048,.046]:planterInset(w,d),W=w-2*sx,D=d-2*sz;
    box(x,base+.053,z,w-.056,.105,d-.05,'#0b1116');
    box(x,base+.104,z,w,.039,d,'#393732');
    shell(x,base+.12,z,w,H-.212,d,sx,sz,pot?'#393939':'#373e42',graphite);
    box(x,h-.106,z,W+.042,.057,D+.048,'#181e20');
    neon(x,h-.071,z,W+.062,pot?.019:.039,D+.065,pot?'#b58b4b':'#dba242');
    box(x,h-.027,z,W+.076,.058,D+.077,'#41413b');
    face(x,h+.004,z,W-.09,D-.09,aggregate,0,-PI/2);
    if(!pot){
      const sections=Math.max(2,Math.round(w/1.75));
      for(let j=1;j<sections;j++){
        const u=x+W*(j/sections-.5);
        for(let f of [-1,1]){
          const angle=f*Math.atan2(-sz,H-.212);
          box(u,base+.12+(H-.212)/2,z+f*(d/2-sz/2),.012,Math.hypot(H-.212,sz),.006,'#1a2020',0,0,angle);
          neon(u,h-.109,z+f*(D/2+.033),.034,.088,.012,'#af823b');
        }
      }
      let clusters=Math.max(1,Math.round(W/2.85));
      const phase=rnd()-.5;
      for(let j=0;j<clusters;j++){
        const u=(j+.43+.42*phase+.18*(rnd()-.5))/clusters;
        palm(x+(u-.5)*(W-.49),h+.012,z+D*(.04+.07*rnd()),1.69+.54*rnd());
      }
      const lower=Math.max(3,Math.ceil(W/.58));
      for(let j=0;j<lower;j++){
        const u=(j+.5+.55*(rnd()-.5))/lower,red=j%3===1||rnd()<.24;
        rosette(x+(u-.5)*(W-.2),h+.02,z-D*(.125+rnd()*.145),red?.43+.26*rnd():.64+.44*rnd(),red);
      }
    }else{
      rosette(x,h+.012,z,.98+.19*rnd());
      if(w>.9)palm(x,h+.012,z+.084,1.31);
    }
  }
}
