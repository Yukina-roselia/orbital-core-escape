// 动能弧光. The receiver, field coils and sight all use the same grip
// coordinates as the classic rifle. No second world camera or scope render.
function createInductionRifle({T,mobile,batch,add,box,tube,link,ball,texture,metal,ease}) {
  const root=new T.Group(),bolt=new T.Group(),cell=new T.Group(),coil=new T.Group();
  const {PI:pi,sin,cos}=Math;
  const carbon=0x101725,ink=0x19253c,mid=0x334660,steel=0x6984a5,white=0xe1eaf6,lip=0xa1bbd4;
  const blue=0x254bb1,indigo=0x393386,copper=0xe9a456,glow=0x32bdff,core=0xb8f7ff;
  const light=new T.MeshBasicMaterial({vertexColors:true});
  const satin=new T.MeshPhongMaterial({vertexColors:true,specular:0x889bb9,shininess:49});
  root.name='AWM · 动能弧光';root.add(bolt,cell,coil);
  // Interlocking armour plates in the longitudinal plane. Coordinates are
  // (distance down the barrel, height); the outside faces catch the light.
  function fin(c,x,w,points,b=1.25) {
    const s=new T.Shape(points.map(([z,y])=>new T.Vector2(-z,y)));
    const geo=new T.ExtrudeGeometry(s,{depth:w,bevelSize:b,bevelThickness:b,bevelSegments:1,curveSegments:1});
    add(geo,c,x-w*.5,0,0,0,pi/2);
  }
  function contour(w,h,k){
    return [[-w+k,-h],[w-k,-h],[w,-h+k],[w,h-k],[w-k,h],[-w+k,h],[-w,h-k],[-w,-h+k]].map(q=>new T.Vector2(...q));
  }
  function rim(c,z,d,w,h,k,t,b=.68){
    const s=new T.Shape(contour(w+t,h+t,k+t*.56));s.holes.push(new T.Path(contour(w,h,k).reverse()));
    const geo=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:1,curveSegments:1});
    add(geo,c,0,0,z-d/2);
  }
  batch(root,()=>{
    // Slim return rail, stepped muzzle and suspended fore-end.
    tube(ink,0,-117,-509,14,570);
    tube(carbon,0,-117,-771,21,101,0,12);
    for(const [z,r,d,c] of [[-816,20,12,steel],[-807,22,4,copper],[-721,24,10,steel],[-709,18,6,blue],[-570,20,32,carbon]])tube(c,0,-117,z,r,d,0,12);
    for(let i=0;i<8;i++){
      const a=(i+.5)*pi/4;
      box(i%2?mid:steel,-21*sin(a),-117+21*cos(a),-766,9,4,65,1,0,0,a);
    }
    box(carbon,0,-130,-279,57,51,515,7);
    box(ink,0,-126,2,73,73,432,10);
    box(carbon,0,-95,10,53,20,333,4);
    for(let j=0;j<19;j++)box(mid,0,-83,-197+j*15,43,7,9,1);
    // A split skeleton stock and arched lower brace.
    fin(ink,0,48,[[107,-98],[220,-82],[392,-93],[393,-127],[316,-131],[245,-115],[150,-142]],4);
    fin(mid,0,39,[[145,-134],[188,-149],[346,-143],[402,-122],[382,-160],[191,-177],[132,-160]],3);
    fin(ink,0,51,[[50,-150],[126,-150],[177,-271],[109,-272],[72,-192]],5);
    box(steel,0,-273,142,60,9,84,3);
    box(ink,0,-129,405,68,111,38,9);
    box(carbon,0,-134,431,72,134,22,6);
    box(steel,0,-196,38,17,11,91,2);
    box(mid,0,-178,5,16,41,13,3);
    link(copper,[0,-157,41],[0,-185,32],5,3);
    for(const sign of [-1,1]){
      box(mid,sign*25,-121,-593,12,37,280,4);
      box(carbon,sign*32,-121,-506,7,34,111,3);
      box(blue,sign*29,-140,-387,6,11,284,2);
      fin(mid,sign*31,13,[[-524,-131],[-487,-160],[-180,-166],[-150,-145],[-399,-150]]);
      fin(ink,sign*38,14,[[-213,-96],[-183,-86],[112,-94],[123,-155],[5,-167],[-161,-165],[-220,-151]],2);
      for(let i=0;i<4;i++){
        box(steel,sign*47,-116,-156+i*32,6,25,10,1,-.5);
        box(carbon,sign*48,-130,38+i*17,7,26,8,1,.42);
      }
      // Laminated coil enclosure with a window beneath the cheek rest.
      tube(carbon,sign*46,-119,-21,38,12,1,28);
      tube(steel,sign*52,-119,-21,30,3,1,32);
      tube(ink,sign*54,-119,-21,27,3,1,32);
      tube(copper,sign*57,-119,-21,13,3,1,12);
      box(ink,sign*34,-108,233,13,37,151,6,.03);
      box(blue,sign*26,-153,310,9,9,145,3,.04);
      for(let i=0;i<5;i++)box(mid,sign*27,-222+i*15,132-i*4,6,8,42,1,-.3);
      // Optical rail, laser diode and barrel clamps.
      for(const u of [-54,77]){
        box(ink,sign*19,-70,u,12,38,33,3);
        box(steel,sign*19,-51,u,16,8,37,2);
      }
    }
    box(mid,39,-89,-415,23,21,98,4);
    tube(ink,39,-89,-462,9,17);
    tube(glow,39,-89,-471,5.6,3);
    // Floating binocular bridge, aperture and a physical range display.
    rim(carbon,37,260,43,32,9,5,1);
    for(const z of [-91,-78,139,154])rim(mid,z,10,43,32,9,8,1);
    rim(ink,166,14,43,32,9,8.6,1.3);
    rim(carbon,174,3,43,32,9,5.1,.7);
    box(ink,0,-55,99,85,25,133,6);
    box(mid,0,-55,171,80,24,14,4);
    box(carbon,0,-55,179,70,18,4,3);
    box(mid,0,40,74,48,11,93,2);
    for(const s of [-1,1]){
      box(mid,s*49,0,46,9,54,162,3);
      box(ink,s*54,0,46,6,31,115,2);
      for(let j=0;j<5;j++)box(steel,s*58,-3,64+j*9,4,19,4,1,-.33);
      tube(carbon,s*57,1,1,25,12,1,24);
      tube(steel,s*63,1,1,20,4,1,18);
      tube(ink,s*65,1,1,17,4,1,16);
      tube(copper,s*67,1,1,9,4,1,10);
      for(const z of [115,135])box(steel,s*35,31,z,14,13,9,2,0,0,-s*pi/4);
    }
  });
  batch(root,()=>{
    for(const s of [-1,1]){
      // Ceramic blades leave the blue return path exposed between the skins.
      fin(lip,s*26,8,[[-711,-97],[-570,-88],[-523,-107],[-678,-111]],1.4);
      fin(white,s*33,9,[[-565,-88],[-503,-78],[-198,-80],[-171,-96],[-239,-102],[-482,-96]],1.8);
      fin(steel,s*31,9,[[-362,-135],[-230,-143],[-148,-166],[-238,-167],[-321,-156]]);
      fin(white,s*44,7,[[-219,-102],[-176,-86],[-70,-86],[-94,-97],[-169,-97],[-187,-111]]);
      fin(white,s*44,8,[[5,-96],[71,-84],[158,-98],[115,-111],[27,-106]]);
      fin(lip,s*41,8,[[1,-146],[97,-136],[160,-108],[126,-145],[92,-154],[32,-162]]);
      fin(white,s*35,9,[[144,-88],[198,-77],[337,-81],[370,-98],[242,-102],[193,-93]],2.1);
      fin(lip,s*51,6,[[-70,23],[35,39],[117,31],[107,22],[25,24],[-64,12]]);
      fin(steel,s*50,7,[[-74,-21],[-56,-32],[102,-35],[121,-24],[17,-24],[-28,-18]]);
      for(const z of [-502,-201,42,138,202,318]){
        const x=z< -260?39:z<155?49:40,y=z<-260?-92:z<155?-98:-90;
        tube(carbon,s*x,y,z,4,3,1,8);tube(lip,s*(x+1),y,z,2.4,2,1,6);
      }
      for(let i=0;i<8;i++)box(ink,s*38,-90,-493+13*i,4,10,6,1,.53);
      for(const z of [-718,-539,-252])box(copper,s*34,-123,z,4,16,5,1);
    }
    for(const z of [168,-91])rim(steel,z,3,51,40,13.5,2.7,.42);
    box(white,0,40,-21,47,6,84,2);
    box(copper,0,41,135,23,4,14,1);
    box(blue,0,-77,218,53,9,77,3);
    // Chamfered retaining screws, shock pads and ceramic spine.
    // Keep all fasteners outside the real 86 x 64 mm opening.
    for(const s of [-1,1]){
      for(const sign of [-1,1]){
        const x=42.05*s,y=31.6*sign;
        tube(ink,x,y,175.24,3.2,1.25,0,12);
        tube(steel,x,y,175.98,2.12,.55,0,10);
        tube(carbon,x,y,176.3,1.19,.25,0,6);
        box(mid,s*48,sign*15.1,175.3,3.7,8.6,1.2,.54);
        for(let j=0;j<3;j++)box(carbon,s*48,sign*(12.7+j*2.22),176,3,.83,.41,.1);
      }
      // Ribbed shields on the windage knobs.
      for(let j=0;j<24;j++){
        const w=j*pi/12;
        box(j%3?steel:carbon,s*64,1+17*cos(w),17*sin(w),7,3,1.9,.43,w);
      }
      for(let j=0;j<4;j++)box(ink,s*38,-98,193+j*15,8,11,8,1,.49);
      for(let j=0;j<3;j++){
        const z=237+j*24;
        fin(j===0?steel:mid,s*15,9,[[z-9,-80],[z+3,-76],[z+11,-76],[z+2,-85],[z-12,-85]],.5);
      }
      box(steel,s*22,-83,271,6,9,111,1,-.046);
      fin(s>0?steel:lip,s*39,4,[[336,-83],[360,-89],[339,-102],[276,-105],[298,-99],[329,-99]],1);
      // Load-indicator seals above the rifle grip.
      for(let i=0;i<3;i++)tube(i===2?copper:steel,s*48,-113,66+i*8,2.4,3,1,8);
    }
    box(ink,0,-78,284,26,12,72,3,.096);
    for(let j=0;j<5;j++)box(j===0?copper:steel,0,-70-j*1.1,254+j*12,24,3,5,.8,.095);
    box(carbon,0,36.2,175.3,39,4,1,.5);
    for(const s of [-1,1])box(mid,s*28,36.2,175.23,12,1.18,1,.3);
  },satin);
  batch(root,()=>{
    for(const s of [-1,1]){
      box(glow,s*30,-119,-612,3,7,176,1);
      box(core,s*38,-126,-370,2,3.7,303,.5);
      box(glow,s*46,-148,-126,3.1,3,92,.5);
      box(glow,s*41,-112,248,3,4,96,.8);
      box(core,s*58,1,68,3,2,66,.4);
      box(glow,s*40,-116,247,4,2.5,105,.7);
      box(core,s*28,36.2,175.84,8,.59,.48,.1);
      for(let j=0;j<5;j++)box(j===2?core:glow,s*(2+j*3.6),36.2,176,2,1.56,.55,.14,0,0,.44*s);
      for(let i=0;i<3;i++)box(i===2?core:glow,s*26,-77.4,247+14*i,3,2.5,8,.7);
      tube(core,s*70,1,1,5.7,2,1,12);
      for(let j=0;j<3;j++)box(s>0?core:glow,s*49,6-j*6,176,2.4,3,1,.3);
    }
    for(const z of [-800,-715,-700])tube(glow,0,-117,z,z===-800?22:18,3,0,12);
    rim(0x498aba,175.9,.7,43.24,32.24,9.1,.9,0);
    box(core,0,-75,219,16,6,52,2);
  },light);
  // Indexed rotating coil and two silver shutters open when inspected.
  coil.position.set(0,-119,-21);
  batch(coil,()=>{
    for(const s of [-1,1]){
      for(let i=0;i<12;i++){
        const a=i*pi/6;
        box(i%3===0?core:glow,s*57,22*cos(a),22*sin(a),4,7,5,1,a+.31);
      }
      tube(core,s*60,0,0,8,2,1,12);
    }
  },light);
  const doors=[];
  for(const s of [-1,1]){
    const door=new T.Group();root.add(door);doors.push(door);
    batch(door,()=>{
      fin(white,0,7,[[-82,-4],[-59,5],[20,7],[67,-10],[-23,-6],[-63,-16]]);
      fin(blue,0,8,[[-36,-4],[20,4],[43,-5],[-28,-8]],.8);
    },satin);
    door.position.set(s*53,-91,-21);
  }
  batch(cell,()=>{
    box(ink,0,-205,-66,63,105,93,7,.052);
    box(steel,0,-247,-64,69,15,98,5,.052);
    box(carbon,0,-257,-63,61,11,90,3,.052);
    for(const s of [-1,1]){
      fin(lip,s*33,5,[[-110,-180],[-102,-236],[-87,-242],[-81,-210],[-54,-176]],1.2);
      for(let i=0;i<4;i++)box(i===3?copper:glow,s*34,-191-i*12,-54+i*2,4,6,49-i*5,1,.09);
    }
  });
  batch(bolt,()=>{
    tube(steel,0,0,-53,16,105);
    tube(ink,0,0,3,19,13,0,12);
    tube(copper,0,0,10,13,4,0,12);
    link(ink,[0,0,-8],[51,0,0],12,8);
    link(lip,[48,0,0],[135,-25,4],8,5);
    ball(carbon,144,-25,4,18,16,16);
    tube(glow,144,-25,4,16,4,1,12);
  });
  // A depth mask in the true opening keeps the other end of the scope
  // from covering the world. Only the coating fades out as the eye moves in.
  const aperture=new T.ShapeGeometry(new T.Shape(contour(43.45,32.45,9.24)));
  const uv=aperture.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)/87,.5+uv.getY(i)/65);
  const mask=new T.Mesh(aperture,new T.MeshBasicMaterial({colorWrite:false}));
  mask.renderOrder=-4;mask.position.z=175.3;root.add(mask);
  const glass=texture(c=>{
    let g=c.createRadialGradient(92,101,2,119,123,159);
    [[0,'#3885bc'],[.33,'#14508b'],[.76,'#0d1838'],[1,'#060d23']].forEach(v=>g.addColorStop(...v));
    c.fillStyle=g;c.fillRect(0,0,256,256);
    g=c.createLinearGradient(76,22,189,137);
    [[0,'#eeffff86'],[.12,'#dceeff46'],[.125,'#1d6ffd18'],[.58,'#f0ffff04'],[.59,'#7ddaff34'],[1,'#11133300']].forEach(v=>g.addColorStop(...v));
    c.fillStyle=g;c.fillRect(0,0,256,256);
    c.strokeStyle='#71bcff93';c.lineWidth=2;
    c.beginPath();c.ellipse(125,110,106,96,-.7,2.83,4.52);c.stroke();
    c.beginPath();c.ellipse(138,116,97,121,-.3,-.23,1.32);c.stroke();
    for(const [x,y,r] of [[51,39,31],[64,51,9],[189,159,37]]){
      const a=c.createRadialGradient(x,y,1,x,y,r);
      a.addColorStop(0,'#e1ffffec');a.addColorStop(.25,'#7dd8ff92');a.addColorStop(1,'#5bd5ff00');
      c.fillStyle=a;c.fillRect(x-r,y-r,r*2,r*2);
    }
  });
  const mirror=new T.Mesh(aperture,new T.MeshBasicMaterial({map:glass,transparent:true,depthWrite:false}));
  mirror.position.z=175.6;root.add(mirror);
  const plate=document.createElement('canvas');plate.width=320;plate.height=76;
  const display=plate.getContext('2d'),map=new T.CanvasTexture(plate);
  map.colorSpace=T.SRGBColorSpace;map.minFilter=T.LinearFilter;map.generateMipmaps=false;
  const led=new T.Mesh(new T.PlaneGeometry(66,15.68),new T.MeshBasicMaterial({map}));
  led.position.set(0,-55,181.4);root.add(led);
  let value='',sample=-1;
  function meter(label){
    if(label===value)return;
    value=label;display.fillStyle='#041929';display.fillRect(0,0,320,76);
    display.fillStyle='#4cdfff';display.fillRect(5,16,4,46);
    for(let i=0;i<4;i++)display.fillRect(19+i*8,44-i*7,5,12+i*7);
    display.font='bold 44px Consolas,monospace';display.fillStyle='#c1f8ff';display.fillText(label,73,54,235);
    map.needsUpdate=true;
  }
  meter('----.- M');
  const word=texture(c=>{
    c.fillStyle='#17233a';c.fillRect(0,0,256,256);
    c.fillStyle='#e1efff';c.font='italic 900 94px Arial';c.fillText('ARC',15,114,219);
    c.fillStyle='#46caff';c.fillRect(16,135,220,8);
    c.font='bold 48px Consolas';c.fillText('INDUCTION  /  04',16,210,218);
  });
  const mark=new T.Mesh(new T.PlaneGeometry(54,18),new T.MeshBasicMaterial({map:word}));
  mark.position.set(-57.23,0,40);mark.rotation.y=-pi/2;root.add(mark);
  // A narrow strip follows both banks down the length of the weapon. This
  // shader runs only on its surface; there is no full-screen bloom pass.
  const field=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    uniforms:{time:{value:0},surge:{value:0},wave:{value:0}},
    vertexShader:`varying vec2 pass;
      void main(){pass=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 pass;uniform float time,surge,wave;
      float ridge(float x,float rate){
        float u=floor(x);float k=fract(x);
        vec2 h=sin((vec2(u,u+1.)*153.67+time*rate)+sin(vec2(u,u+1.)*.987+time*5.)*8.);
        return mix(h.x,h.y,k);
      }
      void main(){
        float x=pass.x,y=pass.y*2.-1.;
        float pulse=exp(-100.*pow(abs(x-wave),2.));
        float strength=.39+surge*.77+pulse*.55;
        float a=abs(y-strength*(.36*ridge(x*15.,13.)+.18*ridge(x*35.,23.)+.11*ridge(x*94.,18.)));
        float b=abs(y+.15*ridge(x*18.-8.,7.)+.08*ridge(x*31.,25.));
        vec3 c=vec3(.013,.21,1.)*exp(-4.*abs(y))*(1.+surge)+vec3(.08,.55,1.)*(exp(-10.*a)+.54*exp(-19.*b))
              +vec3(.82,.97,1.)*exp(-75.*a);
        gl_FragColor=vec4(c,smoothstep(.0,.06,x)*smoothstep(.0,.05,1.-x)*(.63+.43*pulse+.43*surge)*(1.-y*y));
      }`
  });
  field.forceSinglePass=true;
  const strips=[];
  for(const s of [-1,1]){
    const strip=new T.Mesh(new T.PlaneGeometry(716,53),field);
    strip.position.set(s*43,-117,-273);strip.rotation.y=s*pi/2;strip.renderOrder=4;
    // The waves run from the action to the muzzle on both sides.
    if(s<0){const u=strip.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,1-u.getX(i))}
    strips.push(strip);root.add(strip);
  }
  const bloom=texture(c=>{
    const g=c.createRadialGradient(128,128,1,128,128,126);
    [[0,'#b8fbfffb'],[.17,'#499fffce'],[.45,'#1459fc81'],[1,'#1322ff00']].forEach(p=>g.addColorStop(...p));
    c.fillStyle=g;c.fillRect(0,0,256,256);
  });
  const aura=new T.Sprite(new T.SpriteMaterial({map:bloom,blending:T.AdditiveBlending,depthWrite:false}));
  aura.position.set(-62,-119,-21);aura.renderOrder=4;root.add(aura);
  function animate(s,see,time,tick,unlocked,pulled,drop){
    const power=Math.exp(-tick*7.8),peek=sin(pi*(s.inspect||0))**4;
    const charge=.34+.16*sin(4*time)+power*.68+peek*.4;
    const vent=.83*peek+.57*unlocked+.26*power;
    bolt.position.set(0,-109,161+pulled*67);bolt.rotation.z=.33*unlocked;
    cell.position.set(-drop*28,-drop*162,drop*29);
    coil.rotation.x=time*1.28-2.2*power+peek*.72;
    for(let j=0;j<doors.length;j++){
      const flap=doors[j];
      flap.position.z=-21+vent*31;flap.position.y=-91+vent*10;flap.rotation.x=vent*.23;
    }
    const range=s.beam;
    if(see<.96&&(time-sample>.085||time<sample||sample<0)){
      meter(range?.hit?range.range.toFixed(1).padStart(5,'0')+' M':'----.- M');sample=time;
    }
    mirror.material.opacity=1-see;mirror.visible=see<.999;
    field.uniforms.time.value=time;
    field.uniforms.surge.value=power+.56*peek+.44*unlocked;
    field.uniforms.wave.value=tick<.205?tick/.205:time*1.5%1;
    for(const strip of strips)strip.visible=see<.995;
    aura.visible=see<.995;aura.material.opacity=.48+.44*charge;
    aura.scale.set(119+52*charge,100+65*charge,1);
  }
  return {root,bolt,animate};
}
