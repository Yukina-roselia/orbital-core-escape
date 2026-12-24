// M14 / 冰霜巨龙. Faceted scales overlap a dark frame. The jaw, breath,
// magazine and chamber light can move without scaling the receiver.
function createFrostDragon({T,mobile,batch,box,add,link,tube,ball,texture}) {
  const root=new T.Group(),mag=new T.Group(),crown=new T.Group();
  const {sin,cos,PI:pi}=Math;
  root.name='M14 · 冰霜巨龙';root.add(crown);

  const ink=0x112037,deep=0x173a5c,sea=0x20729e,slate=0x516b93,steel=0x91bcdd,
    aqua=0x44dcfb,mint=0x76f8ff,ice=0x99dfff,snow=0xeafaff,pearl=0xd7e8f8;
  const prism=new T.MeshPhongMaterial({vertexColors:true,specular:0xa4f1ff,shininess:55,side:T.DoubleSide});
  // Light moves through the actual scales. Derive it in the existing
  // material pass so the receiver still occludes the far side of the gun.
  const iceState={value:new T.Vector3(0,0,0)};
  prism.onBeforeCompile=shader=>{
    shader.uniforms.iceState=iceState;
    shader.vertexShader='varying float icePath;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      icePath=position.z+position.y*.21+abs(position.x)*.28;
    `);
    shader.fragmentShader='uniform vec3 iceState;varying float icePath;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float breathGlow=.5+.5*cos(icePath*.019+iceState.x);
      float frostWave=max(0.,1.-abs(icePath-iceState.y)*.009);
      float emission=(.028+.108*iceState.z)*breathGlow*breathGlow+.52*frostWave*frostWave;
      outgoingLight+=vec3(.09,.89,1.3)*emission;
      #include <opaque_fragment>
    `);
  };
  const lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  // A single nonindexed fan for each fold gives coloured faces distinct
  // normals. The ridges remain visible even when the texture size is low.
  function fan(centre,border,palette){
    const count=border.length;
    for(let k=0;k<count;k++){
      const g=new T.BufferGeometry();
      const p=[...border[k],...border[(k+1)%count],...centre];
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();
      add(g,palette[k%palette.length],0,0,0);
    }
  }
  function scale(s,r,y,z,w,h,light){
    const points=[[-.56,-.26],[-.40,.21],[.08,.52],[.73,.31],[.25,-.28],[-.09,-.49]];
    const spine=[s*(r+w*.23),y+.07*h,z+w*.05];
    const palette=light?[sea,steel,snow,ice,sea,deep]:[deep,sea,ice,sea,slate,deep];
    const shell=points.map(([q,v])=>[s*(r+2+v*2),y+v*h,z+q*w]);
    fan(spine,shell,palette);
    if(light||!mobile)link(light?snow:aqua,spine,shell[3],1.12,.35,5);
  }
  // The crown of the muzzle is hinged. It folds into the fore-end as
  // the stock rises so the tips never cross the player's point of aim.
  const alloy=iceAlloy(T),[bones,mandible]=iceSkull(T,mobile);
  const skull=new T.Mesh(bones,alloy),jaw=new T.Mesh(mandible,alloy);
  const mask=iceDiopter(T,mobile,alloy),runes=iceRunes(T);
  root.add(skull,mask,runes.pane);skull.add(jaw);
  const dot=texture(c=>{
    const g=c.createRadialGradient(128,128,0,128,128,128);
    [[0,'#faffff'],[.092,'#d3ffff'],[.133,'#31ffff'],[.17,'#31faff'],
      [.205,'#056680ef'],[.235,'#052644dc'],[.275,'#00eaff83'],[.55,'#0cecff29'],[1,'#14caff00']].forEach(l=>g.addColorStop(...l));
    c.fillStyle=g;c.fillRect(0,0,256,256);
  });
  const fins=[];
  for(const s of [-1,1]){
    const g=iceForge(T,mobile);
    const p=(x,y,z)=>[s*x,y,z],ridge=(pal,pts,lit=0,aspect=1)=>g.sweep(pal,pts.map(([x,y,z,r])=>[x*s,y,z,r]),aspect,lit,3,9);
    // The spar arches from the stock up past the cheek rest. Flexible
    // translucent ridges follow the leading edge of each folded wing.
    ridge([deep,sea,steel,ice],[[0,0,0,11],[9,26,10,10],[23,44,27,8],[34,42,59,6],[49,27,128,.3]]);
    ridge([deep,steel,pearl],[[16,37,18,8],[22,56,16,4],[20,66,12,.1]]);
    ridge([aqua,mint,snow],[[9,20,21,1.3],[22,42,28,3.2],[31,44,53,2.4],[45,31,110,.5]],1.1);
    for(let i=0;i<4;i++){
      const y=31-i*10,z=121-i*7;
      g.plate([deep,sea,steel],[p(6,y-5,-3),p(21,y+13,25),p(54,y+8,z),p(34,y-6,z-27),p(40,y-15,z-31),p(15,y-16,26)],p(31,y+1,48));
      ridge([deep,steel,ice],[[2,y+6,-1,4.4],[24,y+10,36,4],[41,y+4,z-25,2.3],[54,y+8,z,.1]]);
      ridge([sea,aqua,ice],[[9,y+1,1,1.1],[35,y+5,z-48,1.26],[51,y+7,z-5,.14]],.64);
    }
    const fin=new T.Mesh(g.geometry(),alloy);fin.position.set(s*33,-113,14);root.add(fin);fins.push(fin);
  }
  // Raised vertebrae and two rows of individually bevelled scales.
  const armor=iceForge(T,mobile),{river,edge,floe}=armor;
  for(const s of [-1,1]){
    const side=(x,y,z)=>[x*s,y,z];
    for(let i=0;i<17;i++){
      const j=i%2,z=-381+i*23,y=-122-j*29,w=39;
      armor.plate([ink,j?slate:steel,j?deep:slate],
        [[-24,0],[-16,14],[2,17],[40,0],[4,-15],[-15,-14]].map(([a,b])=>side(w,y+b,z+a)),side(w+15,y+4,z+5));
      armor.sweep([river,aqua,ice],[[s*(w+3),y-10,z-13,1.5],[s*(w+13),y+1,z+5,.96],[s*(w+1),y,z+38,.28]],1,.71,2,6);
    }
    for(let j=0;j<7;j++){
      const z=-392+j*36;
      armor.plate([deep,steel,slate],[side(0,-85,z-25),side(34,-103,z-19),side(38,-105,z+23),side(6,-78,z+30)],side(18,-79,z));
      armor.sweep([ice,edge,sea],[[s*31,-97,z-9,3.7],[s*22,-80,z+8,3.9],[0,-74,z+26,.4]],.78,.23,2,7);
    }
  }
  // Raised cheek rest and a pair of curved spars continue beneath the
  // lower jaw. Their position is fixed to the weapon, even in inspection.
  armor.loft([[0,-94,-135,32,14],[0,-84,-114,37,24],[0,-100,-63,33,21],
    [0,-103,-23,30,18],[0,-102,28,28,11],[0,-108,98,32,19],
    [0,-99,158,40,32],[0,-108,218,36,18],[0,-134,326,29,16]],
    [deep,slate,deep,sea,slate,deep,slate,deep,ink]);
  for(const s of [-1,1]){
    const side=(x,y,z)=>[x*s,y,z];
    const vein=(c,points,l=0,r=1)=>armor.sweep(c,points.map(([x,y,z,w])=>[s*x,y,z,w]),r,l,3,9);
    vein([deep,slate,sea,steel],[[16,-95,-79,10],[21,-91,-48,10],[25,-92,-4,6],[26,-95,49,4]]);
    vein([sea,floe,mint],[[11,-86,-74,1.1],[13,-81,-51,1.7],[16,-84,-31,2],[18,-91,-1,.7]],.8);
    vein([ink,steel,deep,edge,slate],[[23,-91,-52,8],[43,-85,-38,11],[53,-69,-25,9],[58,-60,-17,5],[59,-51,-24,.19]]);
    vein([river,aqua,snow],[[36,-74,-29,1.5],[47,-67,-18,3.4],[54,-59,-13,1.8],[58,-55,-20,.1]],.76);
    vein([steel,deep,steel],[[37,-89,-38,6],[56,-76,-19,6],[79,-66,-5,.2]]);
    vein([ink,steel,deep],[[25,-101,88,16],[36,-78,112,16],[41,-64,135,9],[47,-35,117,.1]]);
    vein([sea,aqua,mint],[[22,-88,87,1],[28,-69,113,2.7],[35,-61,132,1.6],[43,-43,125,.1]],1.1);
    for(let j=0;j<7;j++){
      const z=96+28*j,y=-86+18*Math.sin(.78*j)-j*3;
      const wrap=[[1,y+10,z-12],[29,y+3,z-6],[42,y-17,z-30],[49,y-36,z+5],[31,y-23,z+20],[2,y+4,z+27]];
      armor.plate([ink,slate,j%2?steel:deep],wrap.map(v=>side(...v)),side(19,y+8,z+8));
      vein([deep,ice,slate],[[2,y+5,z+24,1],[22,y+1,z+15,1.6],[41,y-23,z+10,.9]],.29);
    }
    for(let j=0;j<5;j++){
      const z=115+j*32;
      vein([ink,slate,edge],[[32,-119,z,3],[42,-129,z+14,3.5],[43,-159,z+26,1.5]]);
    }
    for(let j=0;j<6;j++){
      const z=-60+j*21,y=-83-j*2;
      armor.plate([deep,ice,slate],[[0,y,z-18],[13,y-3,z-6],[19,y-13,z+9],[0,y-4,z+18]].map(p=>side(...p)),side(5,y+5,z+2));
    }
  }
  for(let i=0;i<5;i++){
    const z=98+i*28,y=-71+18*sin(.78*i)-i*3;
    armor.sweep([deep,slate,edge],[[0,y-3,z,9.5],[0,y+7,z+5,7],[0,y+15-i,z+20,.13]],1,.04,3,7);
  }
  armor.plate([ink,steel,edge],[[0,-80,-65],[-7,-85,-42],[0,-81,-18],[7,-85,-42]],[0,-71,-44]);
  root.add(new T.Mesh(armor.geometry(),alloy));
  batch(root,()=>{
    tube(ink,0,-149,-493,16,308,0,16);
    for(const [z,r,d,c] of [[-634,17,14,deep],[-620,19,4,ice],[-607,18,6,slate]])tube(c,0,-149,z,r,d,0,12);
    box(ink,0,-147,-139,75,77,557,10);
    box(deep,0,-155,-72,68,69,536,9);
    box(steel,0,-183,-186,68,7,471,2);
    box(ink,0,-119,-148,54,28,484,7);
    box(sea,0,-104,-149,32,19,467,4);
    for(let i=0;i<26;i++)box(i%4===2?ice:slate,0,-99,-374+i*16,39,10,6,1,.20);
    box(deep,0,-147,234,65,73,302,13,.12);
    box(steel,0,-111,233,53,13,213,5,.15);
    box(ink,0,-169,354,77,94,72,10,.18);
    box(deep,0,-228,116,50,132,68,10,-.30);
    box(ink,0,-214,45,21,9,121,3);
    for(let i=0;i<5;i++)box(steel,0,-222-12*i,109+i*4,52,4,32,1.3,-.30);
    box(sea,0,-197,1,16,44,14,4);
    link(steel,[0,-181,43],[0,-202,34],6,4);
    for(const s of [-1,1]){
      box(ink,s*40,-161,-237,8,28,295,4);
      box(aqua,s*40,-121,-212,3,9,363,1);
      box(slate,s*34,-106,186,13,17,194,4,.15);
      for(let i=0;i<7;i++)box(steel,s*37,-165,88+26*i,8,24,9,2,.67);
      for(const z of [-355,-170,114])tube(ice,s*39,-179,z,6,5,1,6);
      // A short arm physically ties each swept wing to the action.
      tube(deep,s*39,-129,26,27,12,1,16);
      tube(steel,s*44,-129,26,22,9,1,16);
      tube(ink,s*49,-129,26,17,5,1,12);
      tube(aqua,s*52,-129,26,9,4,1,8);
    }
  });
  batch(mag,()=>{
    box(deep,0,-170,-65,52,126,89,7,.09);
    box(steel,0,-230,-71,59,23,96,5,.09);
    box(ice,0,-216,-70,54,6,91,2,.09);
    for(let s of [-1,1])for(let j=0;j<3;j++)scale(s,24,-149-j*23,-59-j*3,58,34,j!==1);
  },prism);
  batch(crown,()=>{
    for(let s of [-1,1]){
      link(aqua,[s*30,-179,-381],[s*30,-179,-106],1.45);
      for(let j=0;j<3;j++)link(mint,[s*(23+6*j),-82,-467+9*j],[s*(30+6*j),-80,-440+12*j],1.5,.8);
      link(mint,[s*41,-147,-141],[s*44,-127,-108],1.5,.55);
    }
    for(const s of [-1,1]){
      for(let j=0;j<6;j++){
        const a=j*pi/3,point=(d,f=0)=>[s*54.7,-129+d*cos(a)+f*sin(a),26+d*sin(a)-f*cos(a)];
        link(ice,point(2),point(15),.89,.52,5);
        for(const k of [-1,1])link(mint,point(7),point(11,4*k),.7,.39,5);
      }
    }
    tube(mint,0,-149,-642,12,3,0,12);
  },lit);
  const glow=texture(c=>{
    const g=c.createRadialGradient(128,128,1,128,128,124);
    [[0,'#edffff'],[.12,'#81ffffe5'],[.4,'#1aeaff75'],[1,'#14cfff00']].forEach(v=>g.addColorStop(...v));
    c.fillStyle=g;c.fillRect(0,0,256,256);
  });
  const lights=[];
  function halo(x,y,z,w){
    const a=new T.Sprite(new T.SpriteMaterial({map:glow,depthWrite:false,blending:T.AdditiveBlending}));
    a.position.set(x,y,z);a.renderOrder=3;root.add(a);lights.push([a,w]);
  }
  halo(0,-65,171,36);halo(0,-51,-34,14);
  for(const s of [-1,1]){halo(s*65,-97,-521,70);halo(s*39,-150,-567,95)}
  for(const s of [-1,1])halo(s*23,-42,-52,19);
  // A small, view-facing plume anchored to the mouth. The wisps drift
  // towards its tip and disperse; at full ADS they disappear completely.
  const vapor=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    uniforms:{time:{value:0},strength:{value:0}},
    vertexShader:`varying vec2 p;
      void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
      uniform float time,strength;
      float mist(vec2 q){
        vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
        vec4 hash=fract(sin(dot(i,vec2(127.1,311.7))+vec4(0.,127.1,311.7,438.8))*5437.1159);
        return mix(mix(hash.x,hash.y,f.x),mix(hash.z,hash.w,f.x),f.y);
      }
      void main(){
        float x=p.x,y=2.*p.y-1.;
        vec2 a=vec2(x*4.-time*3.4,y*2.3);
        float n=.55*mist(a)+.28*mist(a*2.23-time*.47)+.17*mist(a*4.71+time*.22);
        float w=abs(y+.1*sin(x*8.-time*2.)-.21*x*x+(.44-n)*x*.83);
        float roll=exp(-w*w/(.026+.21*x))*smoothstep(.015,.23,x)*(1.-smoothstep(.4,1.,x));
        vec3 hue=mix(vec3(.02,.27,.56),vec3(.58,1.,1.),n);
        gl_FragColor=vec4(hue*roll*(.29+1.24*n),strength);
      }`
  });
  vapor.forceSinglePass=true;
  const cloud=new T.Mesh(new T.PlaneGeometry(1,1).translate(.5,0,0),vapor);
  cloud.position.set(0,-149,-591);cloud.rotation.y=pi/2;cloud.renderOrder=4;
  root.add(cloud);
  // Local frost on the breath. Geometry is reused, and the cloud is
  // suppressed as the player shoulders the rifle.
  const size=mobile?20:35,positions=new T.BufferAttribute(new Float32Array(3*size),3);
  const geom=new T.BufferGeometry();geom.setAttribute('position',positions);
  const motes=new T.Points(geom,new T.PointsMaterial({size:3.8,color:0x94fcff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  root.add(motes);motes.frustumCulled=false;
  function animate(t,tick,inspect,ads,ammo=1){
    const fire=Math.exp(-tick*11),show=sin(pi*inspect)**4,breath=.5+.5*sin(t*3.2+.3);
    iceState.value.set((t*5.3)%(pi*2),296-5600*Math.min(tick,.21),show);
    const fold=Math.min(1,ads*1.65),awaken=sin(pi*inspect)**2;
    skull.position.set(0,-148-64*fold,-482);
    skull.rotation.set(.18*fold-.11*show,.14*show,.035*show);
    jaw.rotation.x=-.015-.04*breath-.25*show-.178*fire;
    alloy.uniforms.wave.value.set(t*3.9,285-5280*Math.min(tick,.23),show+.8*fire,1);
    for(let i=0;i<2;i++){
      const s=i?1:-1;
      fins[i].rotation.z=-s*(.05+.06*breath+.15*fire+.62*awaken);
      fins[i].rotation.y=s*(.08+.14*fire+.54*awaken);
    }
    runes.update(ammo,ads);
    mask.rotation.x=-.022*fire;
    const power=.61+.22*breath+.65*fire+.2*show;
    lit.color.setRGB(.72*power,power,power);
    for(let i=0;i<lights.length;i++){
      const [h,w]=lights[i],k=(i<2?.42:.56)*power;
      h.scale.set(w*(1+fire*.19),w*(i===2||i===4?.66:1),1);
      h.material.opacity=i===1?Math.min(.93,k+fire*.45):k*(1-.7*ads);
    }
    cloud.visible=ads<.6&&(inspect>.025||fire>.23);
    if(cloud.visible){
      const puff=Math.min(1,show*1.59);
      vapor.uniforms.time.value=t;
      vapor.uniforms.strength.value=(1-ads)*(.88*puff+.61*fire);
      cloud.scale.set(153+puff*106+fire*64,65+80*puff,1);
    }
    for(let i=2;i<6;i++)lights[i][0].position.y=(i%2?-150:-97)-64*fold;
    motes.visible=ads<.65;
    if(!motes.visible)return;
    motes.material.opacity=(1-ads)*(.45+.46*fire+.35*show);
    for(let i=0;i<size;i++){
      const n=(t*1.28+i*.382)%1;
      positions.setXYZ(i,(i%2?1:-1)*(27+15*sin(i*7.293)+n*39),-156+12*sin(i*9+n*2.4)+29*n*n,-606-n*(118+98*show));
    }
    positions.needsUpdate=true;
  }
  return {root,mag,animate,dot};
}
