'use strict';
function furnishExecutive(K,props){
  const {T,PI,instance,label,texMat,paint,grit,halo,white,metal,wood,stone}=K;
  const sin=Math.sin,cos=Math.cos;
  let seed=190023;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const stock=new Map(),cube=new T.BoxGeometry(),sheet=new T.PlaneGeometry(),pin=new T.CylinderGeometry(1,1,1,K.mobile?8:14);
  // Indexed, uniformly rounded edges. Radius is expressed in scene units on every face.
  function rounded(w,h,d,r,n=2){
    // One bevel on small hard edges and two on upholstery. Extra loops
    // on the piping were smaller than a pixel, even from the seat edge.
    n=Math.min(n,K.mobile||r<=.036?1:2);
    const key=[w,h,d,r,n].join('/');
    if(stock.has(key))return stock.get(key);
    const seg=n*2+1,g=new T.BoxGeometry(w,h,d,seg,seg,seg);
    const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv;
    const size=[w,h,d],inner=size.map(m=>m/2-Math.min(r,Math.min(...size)*.485));
    const R=w/2-inner[0];
    for(let i=0;i<P.count;i++){
      const raw=[P.getX(i),P.getY(i),P.getZ(i)];
      const dv=raw.map((v,j)=>Math.sign(v)*Math.max(0,(Math.round(Math.abs(v)*seg/size[j]-.5))/n));
      const l=Math.hypot(...dv)||1,normal=dv.map(k=>k/l);
      const p=raw.map((v,j)=>Math.sign(v)*inner[j]+R*normal[j]);
      const a=N.getX(i),b=N.getY(i),c=N.getZ(i);
      U.setXY(i,.5+(a?-a*p[2]/d:(c||1)*p[0]/w),.5+(b?-b*p[2]/d:p[1]/h));
      P.setXYZ(i,...p);N.setXYZ(i,...normal);
    }
    stock.set(key,g);return g;
  }
  function wrapTexture(blue){
    return texMat(paint(512,512,(c,w,h)=>{
      c.fillStyle=blue?'#5d7893':'#dad5cc';c.fillRect(0,0,w,h);
      const lines=blue?[0,512]:[0,156,331,512];
      for(let j=0;j<lines.length-1;j++){
        const z=lines[j],H=lines[j+1]-z;
        const cols=blue?[0,512]:j===0?[0,228,512]:[0,158,344,512];
        for(let k=0;k<cols.length-1;k++){
          const x=cols[k],W=cols[k+1]-x;
          c.fillStyle=blue?'#436084':['#e1dcd8','#ebe6e2','#d9d6d2','#eae9e7'][(j+k)%4];
          c.fillRect(x,z,W,H);
          const g=c.createLinearGradient(x,z,x+W,z);
          for(const [p,a] of [[0,.36],[.013,.1],[.08,.02],[.27,.04],[.83,.01],[.98,.065],[1,.32]])g.addColorStop(p,'rgba(42,39,39,'+a+')');
          c.fillStyle=g;c.fillRect(x,z,W,H);
          if(!blue){
            c.fillStyle='#8d77662e'; c.fillRect(x+3,z+H-5,W-6,6);
            c.fillStyle='#87796c29';c.fillRect(x+W*.42,z,16,H);
            c.fillStyle='#fcf5e765';c.fillRect(x+W*.42,z,3,H);
            c.fillStyle='#f8f7f580';c.fillRect(x+3,z+3,W-6,3);
          }
        }
      }
      if(!blue){
        c.fillStyle='#4165a3ba';
        for(const [x,y,a,b] of [[10,34,107,9],[11,23,7,7],[80,19,6,11],[309,13,19,30],[365,11,8,58],[375,12,95,8],[285,413,10,99],[33,305,11,84],[286,376,10,26],[358,121,7,11],[399,324,76,7]])c.fillRect(x,y,a,b);
        c.fillStyle='#ffffff63';c.fillRect(66,234,71,47);
        c.fillStyle='#55556275';for(let j=0;j<24;j++)c.fillRect(72+2.4*j,243,rnd()*2.2,16);
        for(let j=0;j<3;j++)c.fillRect(73,264+j*4,31+14*rnd(),1);
      }else{
        for(let j=0;j<14;j++){c.fillStyle='#17283b6d';c.fillRect(10+j*37,6,3,505);c.fillStyle='#aec8e62e';c.fillRect(13+j*37,6,3,505)}
        c.strokeStyle='#0f17257c';c.lineWidth=7;c.strokeRect(11,11,490,490);
      }
      for(let i=0;i<410;i++){
        const h=rnd()*512,l=rnd()*420-180;
        c.lineWidth=.5+rnd()*2;c.strokeStyle=rnd()<.3?'#2826310e':'#fefcf618';
        c.beginPath();c.moveTo(l,h);c.lineTo(l+96+240*rnd(),h+(rnd()-.5)*25);c.stroke();
      }
      for(let j=0;j<5;j++){
        const g=c.createLinearGradient(0,102*j,0,102*j+100);
        g.addColorStop(0,'#16192612');g.addColorStop(.03,'#ffffff29');g.addColorStop(1,'#ffffff00');
        c.fillStyle=g;c.fillRect(0,102*j,w,101);
      }
      const g=c.createLinearGradient(0,0,0,512);
      for(let [p,a] of [[0,.24],[.04,.03],[.65,.01],[.96,.14],[1,.29]])g.addColorStop(p,'rgba(19,20,26,'+a+')');
      c.fillStyle=g;c.fillRect(0,0,w,h);grit(c,w,h,19);
    }));
  }
  const cling=wrapTexture(false),fabric=wrapTexture(true);
  const leather=new T.MeshPhongMaterial({color:0xfffcf6,specular:0x8f7464,shininess:18,vertexColors:true,map:paint(384,256,(c,w,h)=>{
    let g=c.createLinearGradient(0,0,0,h);
    for(let [p,col] of [[0,'#8d766b'],[.08,'#f4ebe2'],[.18,'#fffefa'],[.31,'#ead9c9'],[.81,'#cfbda9'],[1,'#755d58']])g.addColorStop(p,col);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<160;i++){
      let x=rnd()*w,y=rnd()>.5?0:h;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+(rnd()-.5)*17,y===0?rnd()*76:h-rnd()*93);c.strokeStyle=rnd()>.5?'#3c0e0212':'#fff3df2a';c.lineWidth=.44+1.22*rnd();c.stroke();
    }
    const glow=c.createRadialGradient(165,42,5,175,42,137);
    glow.addColorStop(0,'#fffffff1');glow.addColorStop(.64,'#f7cfa522');glow.addColorStop(1,'#f7cfa500');
    c.fillStyle=glow;c.fillRect(0,0,w,h);
    c.fillStyle='#3412042c';c.fillRect(0,0,2,h);c.fillRect(w-2,0,2,h);
    for(let x=0;x<w;x+=7){c.fillStyle='#fff5ce6b';c.fillRect(x,h-12,3,1.6)}
    grit(c,w,h,19);
  })});
  const ad=label('executive-citrus',(c,w,h)=>{
    const gradient=c.createLinearGradient(0,0,w,h);gradient.addColorStop(0,'#27c5cf');gradient.addColorStop(.38,'#91fff8');gradient.addColorStop(1,'#00abc5');
    c.fillStyle=gradient;c.fillRect(0,0,w,h);
    for(let j=0;j<114;j++){
      c.strokeStyle='rgba(255,255,255,'+(.12+rnd()*.55)+')';c.lineWidth=1+rnd()*2;c.beginPath();c.arc(w*rnd(),rnd()*h,rnd()*8+1,0,PI*2);c.stroke();
    }
    function orange(x,y,r){
      c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle='#ffb220';c.fill();
      c.beginPath();c.arc(x,y,r*.91,0,2*PI);c.fillStyle='#fff9cb';c.fill();
      for(let i=0;i<10;i++){
        c.beginPath();c.moveTo(x,y);c.arc(x,y,r*.82,i*PI/5+.03,(i+1)*PI/5-.03);c.closePath();c.fillStyle=i%2?'#ffe55c':'#ffc625';c.fill();
      }
    }
    orange(38,652,167);orange(w-14,312,124);orange(78,194,53);
    c.save();c.translate(w*.5,h*.54);c.rotate(.32);c.fillStyle='#ffffff6b';c.fillRect(-106,-211,220,439);
    const body=c.createLinearGradient(-120,0,120,0);
    for(let [p,v] of [[0,'#df9026'],[.14,'#ffbd1c'],[.34,'#fff697'],[.56,'#ffd62a'],[1,'#f69712']])body.addColorStop(p,v);
    c.fillStyle=body;c.beginPath();c.roundRect(-114,-200,228,412,32);c.fill();
    c.fillStyle='#fafafa';c.fillRect(-94,-204,188,13);c.fillRect(-92,204,184,10);
    c.fillStyle='#fffadf';c.beginPath();c.moveTo(-113,-73);c.lineTo(113,-119);c.lineTo(113,26);c.lineTo(-113,70);c.fill();
    c.rotate(-.19);c.fillStyle='#f9a020';c.textAlign='center';c.font='italic bold 78px Cond,Arial';c.fillText('SOL',2,1);
    orange(-12,115,48);c.restore();
    c.fillStyle='#fffffff0';c.font='italic 600 85px Cond,Arial';c.textAlign='center';c.fillText('S O L',w*.51,114);
    c.font='600 31px Cond,Arial';c.fillText('C I T R U S',w*.5,h-32);
    grit(c,w,h,8);
  },480,850);
  const kinds=new Set(['pallet','bluebox','case','couch','coffee','vend']);
  const iron='#202732',black='#10161b',silver='#89949e',brass='#cc9654',seam='#6b311d';
  for(const b of props){
    if(!kinds.has(b.kind))continue;
    const a=b.rot||0,flipped=Math.abs(sin(a))>.71;
    const W=flipped?b.d:b.w,D=flipped?b.w:b.d,Y=b.base||0,H=b.h-Y;
    const loc=(x,y,z)=>[b.x+x*cos(a)+z*sin(a),Y+y,b.z-x*sin(a)+z*cos(a)];
    function B(x,y,z,w,h,d,c,m=metal,r=0,ry=0,rz=0,rx=0,lit=true,n=2){
      if(r>0)instance(rounded(w,h,d,r,n),...loc(x,y,z),1,1,1,c,a+ry,rz,rx,m,lit);
      else instance(cube,...loc(x,y,z),w,h,d,c,a+ry,rz,rx,m,lit);
    }
    const L=(x,y,z,w,h,d,c)=>B(x,y,z,w,h,d,c,white,0,0,0,0,false);
    const C=(x,y,z,r,h,c,rx=0)=>instance(pin,...loc(x,y,z),r,h,r,c,a,0,rx);
    if(b.kind==='pallet'||b.kind==='bluebox'){
      const blue=b.kind==='bluebox',foot=blue?.043:.096,belt=blue?.031:.018;
      B(0,foot/2,0,W-.056,foot,D-.056,blue?'#973426':'#534638');
      if(!blue){
        B(0,foot*.76,0,W-.023,foot*.43,D-.02,'#9a8870',wood);
        for(let s of [-1,1])for(let i of [-1,1]){
          B(W*.216*s,foot*.3,D*.5*i-.026*i,W*.235,foot*.49,.01,black);
          B(W*.5*i-.026*i,foot*.3,D*.216*s,.01,foot*.49,D*.235,black);
        }
      }
      const h=H-foot-.008,col=blue?'#c0d2ea':'#fffbf8';
      B(0,foot+h/2,0,W-.012,h,D-.012,col,blue?fabric:cling,.024);
      for(let i of [-1,1]){
        const off=i*(blue?.34:.306);
        B(W*off,foot+h/2,0,belt,h+.004,D-.002,blue?'#2b394b':'#575860',white);
        B(0,foot+h/2,D*off,W-.002,h+.006,belt,blue?'#252d40':'#605e64',white);
        if(blue)B(0,H*.48,0,W,.032,D,'#273142');
        if(!blue)for(let s of [-1,1])B(W*off,H*.152,D*.5*s,belt*1.58,.059,.009,'#979597');
      }
    }else if(b.kind==='case'){
      B(0,H*.45,0,W*.976,H*.85,D*.975,'#373c42',metal,.038);
      B(0,H*.847,0,W*.99,H*.055,D*.99,black);
      B(0,H*.93,0,W,H*.14,D,'#48515c',metal,.023);
      B(0,H*.065,0,W*.98,H*.085,D*.99,'#a7422e');
      B(0,H+.001,0,W*.75,.01,D*.67,iron);
      for(let i of [-1,1]){
        B(0,H*.64,i*D*.484,W*.355,H*.125,.036,black);
        B(0,H*.645,i*D*.502,W*.255,H*.056,.029,silver);
        B(i*W*.489,H*.63,0,.034,H*.145,D*.4,black);
        for(let s of [-1,1]){
          B(s*W*.425,H*.49,i*D*.446,W*.106,H*.97,D*.115,iron);
          B(s*W*.323,H*.49,i*D*.49,W*.073,H*.7,D*.036,'#48515b');
          B(s*W*.32,H*.846,i*D*.506,W*.076,H*.182,.031,'#78808a');
          B(s*W*.32,H*.879,i*D*.527,W*.047,H*.09,.016,iron);
        }
      }
      for(let i=-2;i<=2;i++)B(W*.135*i,H+.009,0,.018,.015,D*.52,'#41484d');
    }else if(b.kind==='couch'){
      const arm=Math.min(W*.117,D*.218),n=Math.max(1,Math.round((W-2*arm)/.816)),seat=(W-2*arm)/n;
      const ox=W/2-arm*.5,upper=Y>.5;
      for(let f of [-1,1])for(let s of [-1,1]){
        C((W/2-arm*.62)*s,.064*H,D*.398*f,.032,.128*H,'#4c3f38');
        C((W/2-arm*.62)*s,.023*H,D*.398*f,.035,.028*H,brass);
      }
      B(0,H*.253,0,W-.048,H*.295,D*.95,upper?'#31444d':'#a4502c',leather,.058);
      B(0,H*.556,-D*.379,W-.058,H*.72,D*.238,upper?'#2c3d45':'#994622',leather,.091);
      for(let i=0;i<n;i++){
        const u=-W/2+arm+seat*(i+.5);
        B(u,H*.45,D*.087,seat-.011,H*.202,D*.764,upper?'#49616b':'#c16b43',leather,.076,0,0,0,true,3);
        B(u,H*.754,-D*.276,seat-.011,H*.468,D*.302,upper?'#4e646e':'#c56b42',leather,.109,0,0,-.145,true,3);
        B(u,H*.413,D*.468,seat-.102,.006,.006,upper?'#6b828c':'#e39164');
        B(u,H*.89,-D*.137,seat*.76,.009,.011,upper?'#738b96':'#d87545');
      }
      for(const s of [-1,1]){
        B(ox*s,H*.413,0,arm*.923,H*.527,D*.949,upper?'#394f59':'#b45730',leather,.069);
        B(ox*s,H*.682,D*.058,arm*1.14,H*.229,D*.862,upper?'#465b66':'#bd6742',leather,.101,0,0,0,true,3);
        B(ox*s,H*.592,D*.456,arm*.65,.009,.011,upper?'#20323c':seam);
      }
      if(Y===0&&b.x>0&&b.z> -9&&Math.cos(a)<-.7){
        const q=W*.21,v=.134;
        B(q,H*.553+.128,v,.38,.256,.36,'#dad1bf',metal,.009);
        B(q,H*.553+.132,v,.044,.265,.362,'#8d96aa',white);
      }
    }else if(b.kind==='coffee'){
      B(0,.051,0,W*.93,.056,D*.864,'#3b322e',metal,.019);
      for(let i of [-1,1])for(let j of [-1,1])B(W*.424*i,H*.47,D*.381*j,.041,H*.77,.041,brass);
      B(0,H-.085,0,W*.974,.069,D*.969,'#39332f',metal,.018);
      B(0,H-.031,0,W,.062,D,'#303b40',metal,.018);
      B(-W*.213,H+.028,.012,.359,.047,.222,'#333f48',metal,.012,.16);
      B(-W*.213,H+.054,.012,.309,.009,.184,'#aebdc6',white,0,.16);
      C(W*.216,H+.035,-D*.09,.05,.069,silver);
      C(W*.216,H+.121,-D*.09,.036,.10,'#a3b8c6');C(W*.216,H+.182,-D*.09,.027,.035,'#688ba2');
    }else if(b.kind==='vend'){
      B(0,H*.507,0,W,H*.986,D,iron,metal,.027);
      B(0,H*.047,0,W*.91,H*.094,D*.968,black);
      B(-W*.122,H*.592,D*.482,W*.744,H*.765,D*.136,'#46585e',metal,.013);
      instance(sheet,...loc(-W*.122,H*.608,D*.551),W*.679,H*.706,1,'#ffffff',a,0,0,ad,false);
      L(-W*.122,H*.966,D*.557,W*.694,H*.009,.023,'#ffc938');
      halo(...loc(-W*.125,H*.566,D*.577),W*1.231,H*1.07,'#92eeff',a);
      B(-W*.128,H*.148,D*.502,W*.61,H*.122,.04,black);
      B(-W*.128,H*.173,D*.529,W*.542,H*.055,.026,'#33424c');
      B(W*.365,H*.57,D*.506,W*.235,H*.78,.041,'#323d45');
      B(W*.365,H*.642,D*.532,W*.19,H*.201,.029,'#14191e');
      L(W*.365,H*.703,D*.552,W*.134,H*.036,.009,'#7dbebe');
      for(let i=0;i<4;i++)for(let j=-1;j<=1;j++)B(W*(.365+.043*j),H*(.654-i*.027),D*.555,W*.03,H*.018,.013,'#aeb2b1');
      B(W*.365,H*.439,D*.536,W*.154,H*.031,.026,black);
      for(let j of [-1,1])for(let i=0;i<7;i++)B(W*.502*j,H*(.081+i*.022),-D*.09,.012,H*.012,D*.5,black);
    }
  }
}
