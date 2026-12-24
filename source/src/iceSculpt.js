// Frost metal parts are built once. Coordinates use the local view-model
// units, the muzzle points down -Z. A single mesh can contain all finishes.
function iceForge(T,small=false){
  const pos=[],col=[],idx=[],light=[],V=T.Vector3,C=new T.Color(),tint=new T.Color(),{cos,sin,PI:pi}=Math;
  const ink=0x101e36,deep=0x23395b,slate=0x526884,steel=0x7e98b5,
    edge=0xc9e1ed,white=0xf3ffff,river=0x1389ad,floe=0x68def7,core=0x72faff;
  function point(p,c,k=0){
    C.setHex(c);col.push(C.r,C.g,C.b);light.push(k);
    return pos.push(p[0],p[1],p[2])/3-1;
  }
  // Join successive closed rings, retaining shared normals on the bevels.
  function join(a,b,n){
    for(let i=0;i<n;i++){
      const j=(i+1)%n;idx.push(a+i,b+i,b+j,a+i,b+j,a+j);
    }
  }
  function cap(a,n,o){
    for(let i=0;i<n;i++)idx.push(a+i,o,a+(i+1)%n);
  }
  // Sweep a shaped cross section along a spline. The transported normal
  // keeps the narrow edge of a blade steady when the curve changes plane.
  function sweep(colors,path,aspect=1,k=0,detail=2,n=8){
    if(typeof colors==='number')colors=[colors];
    const axis=new V(),tangent=new V(),side=new V(),p=new V(),q=new V();
    const curve=new T.CatmullRomCurve3(path.map(a=>new V(...a)) ,false,'catmullrom',.48);
    const samples=(path.length-1)*Math.max(1,detail-(small&&detail>1?1:0));
    if(small)n=Math.max(4,n-2);
    let last=-1;
    for(let i=0;i<=samples;i++){
      const u=i/samples,x=u*(path.length-1),j=Math.min(path.length-2,Math.floor(x));
      const radius=Math.max(.025,path[j][3]+(path[j+1][3]-path[j][3])*(x-j));
      curve.getPoint(u,p);curve.getTangent(u,tangent);
      if(i===0)axis.set(0,0,1);
      if(Math.abs(tangent.dot(axis))>.997)axis.set(1,0,0);
      axis.addScaledVector(tangent,-axis.dot(tangent)).normalize();
      side.crossVectors(axis,tangent);
      const start=pos.length/3;
      C.setHex(colors[0]);
      if(colors.length>1){
        const y=u*(colors.length-1),v=Math.min(colors.length-2,Math.floor(y));
        C.setHex(colors[v]).lerp(tint.setHex(colors[v+1]),y-v);
      }
      for(let l=0;l<n;l++){
        const a=2*pi*l/n;
        q.copy(p).addScaledVector(axis,cos(a)*radius*aspect).addScaledVector(side,sin(a)*radius);
        pos.push(q.x,q.y,q.z);col.push(C.r,C.g,C.b);light.push(k);
      }
      if(i>0)join(last,start,n);
      else cap(start,n,point([p.x,p.y,p.z],colors[0],k));
      if(i===samples)cap(start,n,point([p.x,p.y,p.z],colors[colors.length-1],k));
      last=start;
    }
  }
  // A curved plate has a raised edge and a central rib. Each plate can be
  // drawn on the side, on the back or on top of a part without a UV seam.
  function plate(palette,border,peak,k=0){
    const [base,rim,top]=Array.isArray(palette)?palette:[palette,palette,palette];
    const n=border.length,first=pos.length/3;
    for(const p of border)point(p,base,k);
    for(const p of border)point(p.map((x,i)=>x+(peak[i]-x)*.17),rim,k);
    join(first,first+n,n);
    if(!small){
      for(const p of border)point(p.map((x,i)=>x+(peak[i]-x)*.79),top,k);
      join(first+n,first+2*n,n);
    }
    cap(first+(small?1:2)*n,n,point(peak,top,k));
  }
  function loft(rings,colors,n=18,k=0){
    n=small?Math.max(6,Math.floor(n*.7)):n;
    let prev=0;
    for(let i=0;i<rings.length;i++){
      const [x,y,z,w,h]=rings[i],first=pos.length/3;
      for(let j=0;j<n;j++){
        const a=2*pi*j/n;
        point([x+cos(a)*w,y+sin(a)*h,z],colors[i%colors.length],k);
      }
      if(i)join(prev,first,n);
      if(!i||i===rings.length-1)cap(first,n,point([x,y,z],colors[i%colors.length],k));
      prev=first;
    }
  }
  function gem(c,[x,y,z],[a,b,d],k=0){
    const rows=small?5:8,pts=[];
    for(let j=0;j<=rows;j++){
      const u=pi*(j/rows-.5),v=Math.max(.01,cos(u));
      pts.push([x,y,z+d*sin(u),a*v,b*v]);
    }
    loft(pts,[c],small?9:14,k);
  }
  function geometry(){
    const g=new T.BufferGeometry();
    for(const [name,data,n] of [['position',pos,3],['color',col,3],['frost',light,1]])g.setAttribute(name,new T.Float32BufferAttribute(data,n));
    g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
    return g;
  }
  return {sweep,loft,plate,gem,geometry,ink,deep,slate,steel,edge,white,river,floe,core};
}
// Brushed silver on one side of each bevel, blue light along the other.
// World apparitions and the gun share the same ice and metal response.
function iceAlloy(T,spirit=false){
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,
    uniforms:{wave:{value:new T.Vector4(0,0,0,1)}},
    vertexShader:`attribute float frost;uniform vec4 wave;
      varying vec3 pigment,N,P,V;varying float ice;
      void main(){
        pigment=color;ice=frost;P=position;N=normalMatrix*normal;
        vec3 moving=position;
        ${spirit?`
        float tail=smoothstep(376.,976.,position.z);
        moving.x+=sin(position.z*.007-wave.x)*tail*177.;
        moving.y+=cos(position.z*.013-wave.x)*tail*84.;
        float tip=smoothstep(212.,720.,abs(position.x));
        moving.y+=tip*94.*cos(wave.x*1.63-1.59);
        moving.z+=tip*63.*sin(wave.x*1.63-1.38);
        `:''}
        vec4 p=modelViewMatrix*vec4(moving,1.);V=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying vec3 pigment,N,P,V;varying float ice;
      uniform vec4 wave;
      void main(){
        ${spirit?'float d=clamp((P.z+247.+.41*abs(P.x)+35.*sin(P.y*.082-P.x*.029)+26.*sin(P.z*.072))/1300.,0.,1.);if(d>wave.w)discard;':''}
        vec3 n=normalize(N),v=normalize(V);
        n=faceforward(n,-v,n);vec3 r=reflect(-v,n);
        float f=pow(max(0.,1.-abs(dot(v,n))),3.);
        float g=r.y-.19*r.x;
        float studio=.17+.42*smoothstep(-.72,.63,g)+.27*smoothstep(.64,.85,g);
        float rim=exp(-abs(g-.54)*20.)+.45*exp(-abs(g+.58)*29.);
        float grain=fract(52.982*fract(dot(floor(P.xy*4.+P.z*.41),vec2(.06711,.00584))));
        float lamp=max(0.,dot(n,normalize(vec3(-.42,.89,.64))));
        float band=max(0.,1.-abs(P.z+P.y*.28+abs(P.x)*.43-wave.y)*.009);
        float frost=ice*(.98+.18*sin(P.z*.035+wave.x)+.8*wave.z+.68*band);
        vec3 c=pigment*(studio*.82+.67*lamp+.043+grain*.093);
        c+=(.044+sqrt(max(pigment,vec3(0.)))*.58)*rim*vec3(1.,1.02,1.08);
        c+=vec3(.14,.41,.65)*f*(.59+.49*ice)+vec3(.02,.49,.84)*band*band*.14;
        c+=frost*(pigment*.9+vec3(.015,.31,.54));
        ${spirit?'c+=vec3(.01,.043,.099)+vec3(.035,.44,.77)*f+vec3(.0,.047,.094)*wave.z+vec3(.51,1.2,1.5)*exp(-34.*abs(d-wave.w));':''}
        gl_FragColor=vec4(c,wave.w);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  material.forceSinglePass=true;
  return material;
}


// Dragon mask looking back along the receiver. The opening is empty all
// the way through, including at full recoil and when the player leans.
function iceDiopter(T,small,alloy){
  const g=iceForge(T,small),{sweep,loft,plate,gem,ink,deep,slate,steel,edge,white,river,floe,core}=g;
  const {PI:pi,sin,cos}=Math,blue=[ink,slate,deep];
  // The mount flares out into the cheeks. It sits behind the snout.
  loft([[0,-60,-132,25,30],[0,-55,-115,34,34],[0,-56,-91,39,34],[0,-57,-71,33,33],[0,-60,-62,28,26]], [ink,deep,deep,slate,deep],24);
  for(const s of [-1,1]){
    const mirror=a=>a.map(([x,y,z,r])=>[s*x,y,z,r]);
    const ridge=(c,nodes,k=0,f=1,d=3,n=10)=>sweep(c,mirror(nodes),f,k,d,n);
    const fold=(c,nodes,peak,k=0)=>plate(c,mirror(nodes),[s*peak[0],peak[1],peak[2]],k);
    // A fine, inward curling tip, a silver highlight and a fuller root.
    ridge([deep,steel,slate,deep,slate,ink],[[0,-28,-92,7.5],[17,-27.7,-93,8],[26,-22,-91,5],[31.7,-10,-90,2.2],[34.1,2,-90,1.36],[34.2,12,-90,1.01],[33,20,-91,.66],[30,28.5,-93,.035]],0,1.45,6,14);
    ridge([river,edge,steel,edge],[[0,-21,-84,.94],[16,-20.3,-86,.81],[25,-17.6,-87,.63],[30,-10,-87.4,.37],[33.1,2,-88.6,.26],[33.5,11,-89,.23],[32.9,19,-90,.1],[30,28.4,-93,.04]],.09);
    ridge([ink,steel,edge],[[6,-23,-84,1.4],[18,-24,-82,2.2],[26,-21,-84,1.7],[31,-12,-87,.17]],0,1,4);
    // Blade sockets under the crescent and two raised temple horns.
    ridge([ink,slate,steel,ink,edge],[[25,-43,-87,7],[29,-35,-80,4.1],[36,-28,-80,2.65],[41,-21,-79,1.2],[43,-14,-79,.04]],0,1.14,4);
    ridge([river,core,white],[[28,-42,-75,1],[33,-33,-78,1.2],[39,-26,-77,.1]],.65);
    fold([deep,steel,slate],[[19,-42,-77],[21,-26,-85],[29,-23,-80],[25,-28,-78],[24,-36,-71],[32,-45,-81]],[21,-33,-72]);
    fold([ink,slate,steel],[[30,-45,-79],[34,-33,-77],[39,-25,-77],[39,-36,-77],[47,-35,-80],[41,-49,-79]],[37,-37,-68]);
    for(let j=0;j<3;j++){
      const y=-33-j*9,x=39-j*.45;
      fold([ink,slate,deep],[[32,y-9,-79],[39,y+5,-73],[x+10,y+5,-79],[46,y-3,-75],[42,y-9,-77],[34,y-11,-71]],[44,y,-69]);
      ridge([ink,edge,slate],[[34,y+3,-71,.9],[41,y+5,-71,1.2],[x+10,y+5,-79,.12]],.03);
      ridge([deep,floe,steel],[[38,y-6,-69,2],[46,y-9,-73,1.65],[50-j*2,y-19,-78,.1]],.31);
    }
    // Dark, faceted eye cavity. The iris itself is a narrow slanted slit.
    fold([slate,ink,ink],[[5,-35,-65],[17,-38,-64],[33,-26,-77],[34,-43,-77],[24,-52,-71],[8,-50,-66]],[20,-41,-60]);
    fold([river,core,white],[[11,-44,-57],[21,-40,-59],[32,-32,-65],[28,-41,-62],[18,-45,-57]],[22,-42,-55],1.05);
    ridge([ink,deep,ink],[[22,-39,-54,.18],[21,-41.2,-53,1.08],[20.7,-44,-54,.16]],0,.58);
    ridge([white,core],[[23,-40,-52,.53],[24,-39,-53,.34]],1.3);
    ridge([deep,steel,edge,steel],[[4,-36,-61,4.4],[12,-39,-60,3.4],[20,-36,-62,2.9],[28,-30,-68,2],[31,-26,-74,.25]],0,1.26);
    ridge([river,core,white],[[14,-44,-54,.15],[23,-44,-55,.87],[30,-38,-61,.3]],.52);
    // Silver outline wraps the cheek and turns into the bottom tusk.
    ridge([deep,edge,slate,steel,slate,edge,deep],[[38,-37,-71,2.5],[33,-34,-67,3.15],[31,-43,-65,3.75],[29,-54,-61,3.15],[25,-59,-59,2.75],[15,-62,-54,2.6],[10,-68,-49,2.4],[0,-74,-47,2.1]],0,1.06,3,12);
    ridge([river,core,white],[[29,-42,-62,.33],[27,-53,-59,.8],[24,-57,-57,.92],[13,-61,-52,.72],[9,-67,-47,.68],[0,-72,-44,.25]],.67);
    ridge([steel,white,floe],[[23,-61,-62,3.6],[21,-67,-56,2.3],[17,-76,-52,.15]],.23,1.09);
    fold(blue,[[0,-37,-60],[14,-45,-60],[29,-43,-63],[26,-59,-58],[15,-65,-53],[0,-78,-48]],[12,-55,-52]);
    ridge([deep,steel,ink],[[34,-42,-69,4],[39,-53,-65,5.1],[36,-63,-62,3.7],[30,-70,-60,1]],0,1.4);
    for(let i=0;i<3;i++){
      const y=-42-i*7;
      ridge([steel,edge,deep],[[37,y,-62,1.1],[42,y-1,-65,.91],[45,y-5,-74,.09]]);
    }
    // Long diamond brow under the socket of the two horns.
    fold([deep,steel,slate],[[0,-19.5,-84],[9,-22.8,-83],[24,-22.4,-86],[19,-27,-74],[14,-37,-63],[7,-42,-57],[0,-38,-54]],[7,-29,-66]);
    ridge([slate,edge,steel],[[0,-20.5,-83,1.06],[8,-22,-82,1.25],[20,-21.7,-82,.4]],.09);
    ridge([ink,steel,slate],[[6,-39,-55,1.36],[13,-45,-54,1.7],[22,-48,-57,2],[26,-53,-59,.5]]);
    ridge([river,core,floe],[[7,-42,-54,.3],[16,-47,-53,1.09],[24,-51,-57,.36]],.86);
    // Frost lamellae fold from the snout down to the chin.
    for(let j=0;j<3;j++){
      const y=-40-j*10.8,w=[22,17,10][j],z=-52+4*j;
      fold([ink,steel,j===1?slate:steel],[[0,y+3,z-.3],[w*.47,y-1,z-2],[w,y-7,z-6],[w-.64,y-12,z-5],[w*.46,y-9,z],[0,y-6,z+1.8]],[w*.35,y-4,z+4.6]);
      ridge([river,floe,core],[[0,y-6,z+1,.92],[w*.46,y-9,z,.82],[w*.87,y-11.2,z-4,.21]],.68);
      ridge([steel,edge,slate],[[0,y+1.4,z+2,.54],[w*.39,y-4,z+4,.64],[w-.3,y-9,z-6,.3]]);
    }
    // Light catches the edges of the two nostrils.
    gem(ink,[s*9,-60,-45],[3.25,2.16,1.24]);
    ridge([deep,edge,slate],[[6,-60,-43,.33],[10,-58,-44,1.02],[13,-61,-45,.22]]);
    // Real side pivots become visible when the rifle is inspected.
    for(let i=0;i<3;i++){
      const x=37+i*4;
      ridge([deep,steel,ink][i],[[x,-57,-95,11-i*2],[x+4,-57,-95,11-i*2]],0,1,1,16);
    }
    for(let i=0;i<6;i++){
      const a=i*pi/3;
      ridge(white,[[49.3,-57+1.8*cos(a),-95+1.8*sin(a),.6],[49.3,-57+5.3*cos(a),-95+5.3*sin(a),.25]],.6);
    }
  }
  plate([slate,steel,edge],[[0,-19.8,-84],[-10,-36,-64],[0,-43,-54],[10,-36,-64]],[0,-33,-53]);
  sweep([edge,steel,white],[[0,-20,-83,.6],[0,-31,-54,1.11],[0,-40,-51,.37]],.6,.05);
  return new T.Mesh(g.geometry(),alloy);
}

// Six mirrored glyphs × four ammo states share one atlas. While firing
// only the tiny UV buffer changes, without painting or uploading textures.
function iceRunes(T){
  const pad=document.createElement('canvas');pad.width=512;pad.height=256;
  const ctx=pad.getContext('2d'),map=new T.CanvasTexture(pad);
  map.colorSpace=T.SRGBColorSpace;
  const sigils=[
    [[-4,-6,4,-6,-3,0,4,6,-4,6],[-1,-2,1,2]],
    [[-5,1,0,-6,5,1,0,6,-5,1],[0,-6,0,8]],
    [[-5,-4,0,0,5,-4],[0,-7,0,7],[-5,4,0,0,5,4]],
    [[-4,-6,-4,6,4,-1,-4,-6],[4,6,0,3]],
    [[-5,-4,5,4],[-5,4,5,-4],[0,-7,0,7]],
    [[4,-4,1,-6,-4,-4,-4,4,1,6,5,3,1,0,-1,1]]
  ];
  const colors=['#bdedff','#ffdc96','#ff7750','#7899a563'];
  for(let row=0;row<colors.length;row++)for(let i=0;i<sigils.length;i++){
    ctx.save();ctx.translate(i*64+32,row*64+32);ctx.scale(64/24,64/24);
    ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
    for(const stroke of sigils[i]){
      ctx.moveTo(stroke[0],stroke[1]);
      for(let k=2;k<stroke.length;k+=2)ctx.lineTo(stroke[k],stroke[k+1]);
    }
    ctx.strokeStyle=row===3?'#14203363':'#07162c';ctx.lineWidth=4.75;ctx.stroke();
    ctx.strokeStyle=colors[row];ctx.lineWidth=2.22;ctx.stroke();ctx.restore();
  }
  const g=new T.BufferGeometry(),points=[],indices=[],uv=new T.BufferAttribute(new Float32Array(12*8),2);
  for(let j=0;j<12;j++){
    const side=j%2?1:-1,i=j>>1,a=.204+i*.234,turn=-side*a*.75;
    const x=side*28.35*Math.sin(a),y=9.55-22.02*Math.cos(a),h=.235*11;
    for(let l=0;l<4;l++){
      const u=side*(l%2?h:-h),v=l<2?-h:h;
      points.push(x+u*Math.cos(turn)-v*Math.sin(turn),y-u*Math.sin(turn)-v*Math.cos(turn),0);
    }
    const k=j*4;indices.push(k,k+2,k+1,k+1,k+2,k+3);
  }
  g.setIndex(indices);g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('uv',uv);
  const pane=new T.Mesh(g,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide}));
  pane.position.set(0,-3,-84);pane.renderOrder=6;pane.material.forceSinglePass=true;
  let old=-1;
  function update(ammo,aim){
    const left=Math.ceil(Math.max(0,Math.min(ammo,1))*12);
    pane.visible=aim>.44&&left>0;
    pane.material.opacity=Math.min(1,Math.max(0,(aim-.44)*2.4));
    if(!pane.visible||left===old)return;
    old=left;
    for(let j=0;j<12;j++){
      const row=j>=left?3:left<=3?2:left<=6?1:0;
      for(let l=0;l<4;l++)uv.setXY(j*4+l,((j>>1)+(l%2?23:1)/24)/8,1-(row+(l<2?1:23)/24)/4);
    }
    uv.needsUpdate=true;
  }
  return {pane,update};
}

// The gun and the flying creature use the same skull. The bite pivots at
// the back of the lower jaw, leaving a clear bore through the parted teeth.
function iceSkull(T,small){
  const h=iceForge(T,small),jaw=iceForge(T,small);
  const {loft,plate,sweep,gem,ink,deep,slate,steel,edge,white,river,floe,core}=h;
  loft([[0,18,-165,32,18],[0,28,-152,43,29],[0,31,-133,44,30],
        [0,31,-87,37,26],[0,44,-56,47,39],[0,44,3,60,55],
        [0,31,45,53,54],[0,9,78,39,48]],[steel,slate,steel,deep,deep,slate,deep,ink]);
  loft([[0,-1,-158,27,7],[0,3,-84,31,11],[0,2,-14,41,19],[0,0,22,44,23]],[deep,ink,river,ink],12);
  // Central brow ridge and the overlapping bridge of the nose.
  for(let i=0;i<4;i++){
    const z=-141+i*38,y=[58,55,68,88][i],w=i<2?21:31;
    plate([deep,edge,steel],[[0,y-8,z-26],[-w,y-14,z],[-w*.55,y+6,z+24],[0,y+14,z+37],[w*.55,y+6,z+24],[w,y-14,z]],[0,y+12,z-3]);
    sweep([river,core,floe],[[0,y+5,z-16,1],[0,y+12,z-3,2],[0,y+14,z+25,.3]],1,.55);
  }
  for(const s of [-1,1]){
    const p=(x,y,z)=>[s*x,y,z],mirror=arr=>arr.map(([x,y,z,d])=>[s*x,y,z,d]);
    const curl=(color,nodes,k=0,f=1,d=3)=>sweep(color,mirror(nodes),f,k,d,10);
    const scale=(colors,border,peak,k=0)=>plate(colors,mirror(border),p(...peak),k);
    // Flared nostril and black lip with a polished, articulated edge.
    gem(ink,p(35,38,-150),[9,8,14]);
    curl([edge,white,steel],[[25,38,-164,1],[34,44,-154,4],[43,47,-138,6],[44,35,-121,1]]);
    curl(core,[[36,36,-161,.3],[42,38,-151,2.1],[43,40,-142,.3]],.82);
    curl([deep,slate,deep],[[28,7,-169,4],[41,8,-141,8],[35,16,-98,7],[46,20,-47,15],[53,22,6,11]]);
    curl([white,steel,edge],[[32,7,-167,.8],[43,6,-138,2.6],[38,12,-96,3],[53,13,-41,.45]]);
    // Deep eye cavity, icy iris, slit pupil and projecting orbital ridge.
    scale([deep,ink,ink],[[33,35,-99],[46,67,-56],[45,81,9],[60,55,27],[56,29,-23]],[58,53,-36]);
    scale([river,core,white],[[48,43,-80],[58,52,-51],[65,68,-1],[62,46,-25],[55,41,-51]],[65,52,-39],1.35);
    gem(core,p(61,53,-40),[6,8,10],.92);
    gem(ink,p(67,53,-40),[1.5,8,1.65]);
    gem(white,p(68,56,-44),[.9,2,2],2);
    curl([slate,edge,steel,deep,floe],[[36,49,-93,2],[51,57,-63,8],[60,72,-25,12],[67,83,13,13],[83,93,62,.18]],0,.74);
    curl([river,floe,white],[[42,46,-81,1],[65,61,-31,2.6],[76,81,22,.32]],.73);
    curl([deep,steel,edge],[[42,31,-87,2],[57,34,-44,6],[65,41,-8,7],[85,59,43,.25]]);
    for(let i=0;i<3;i++){
      const z=-28+i*21,y=21-i*14;
      scale([deep,steel,slate],[[48,y,z-19],[60,y+21,z+8],[94-i*6,y+31-i*11,z+97],[66,y-5,z+57],[51,y-16,z+20]],[76,y+9,z+33]);
      curl([river,floe,white],[[50,y+3,z-15,1],[72,y+3,z+27,2.8],[89-i*6,y+24-i*11,z+83,.3]],.63);
    }
    // A pair of antlers with an inset groove and an offshoot.
    curl([deep,slate,steel,edge,slate],[[31,77,-5,19],[49,103,24,17],[69,126,64,12],[77,126,100,7],[83,149,147,.13]],0,.9,5);
    curl([river,core,white],[[42,85,-8,1],[64,103,21,4],[79,118,61,3.4],[84,126,105,1.4],[83,147,142,.1]],.89);
    curl([deep,edge,white],[[64,113,48,10],[82,135,59,7],[94,168,71,.13]]);
    curl([deep,steel,edge],[[46,53,18,16],[71,57,64,14],[95,46,96,8],[102,65,136,.1]]);
    // Fangs have a forward hook. The two canine pairs are longer.
    for(let i=0;i<8;i++){
      const z=-146+i*14,y=i<3?6:11,r=i===1?7:i===5?5.6:4.1,l=i===1?39:i===5?29:17,x=i<3?35:34+i*.87;
      curl([edge,white,floe],[[x,y+3,z,r],[x+2,y-l*.53,z-1,r*.64],[x+1,y-l,z+4,.1]],.14,1,2);
    }
    jaw.sweep([deep,steel,edge],mirror([[44,-10,11,14],[47,-28,-26,9],[36,-29,-96,6],[32,-26,-149,3]]),1,.05);
    jaw.sweep([river,core,floe],mirror([[48,-11,8,1],[48,-28,-35,3],[41,-34,-88,2],[33,-31,-149,.1]]),1,.88);
    for(let i=0;i<7;i++){
      const z=-139+15*i;
      jaw.sweep([edge,white],mirror([[28,-29,z,3.9],[30,-15,z-2,2],[29,i===0?-3:-9,z-5,.1]]),1,.1,1,6);
    }
    jaw.sweep([deep,steel,floe],mirror([[23,-42,-98,9],[34,-57,-77,6],[39,-77,-37,.2]]));
    jaw.plate([ink,slate,steel],mirror([[45,-7,16],[49,-22,-38],[34,-43,-76],[58,-40,-21],[78,-43,37]]),p(59,-31,-8));
  }
  jaw.loft([[0,-34,-157,26,8],[0,-36,-126,35,13],[0,-36,-77,36,14],[0,-34,-24,38,18],[0,-15,18,45,24]],[steel,slate,deep,slate,ink],14);
  jaw.loft([[0,-23,-153,16,2],[0,-24,-100,29,4],[0,-17,-36,33,6],[0,-5,9,36,9]],[river,floe,core,river],10,.81);
  return [h.geometry(),jaw.geometry()];
}
