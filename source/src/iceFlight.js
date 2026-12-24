// A short, world-space flight. Geometry is shared by all simultaneous
// kills. Only the per-shot transforms, uniforms and captured rig differ.
function makeIceFlight(T,mobile){
  const {PI:pi,sin,cos}=Math,clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>(x=clamp(x),x*x*(3-2*x));
  const [skull,jaw]=iceSkull(T,true),V=T.Vector3;
  const spine=iceForge(T,true);
  const {ink,slate,deep,river,steel,edge,core,white,floe}=spine;
  // Raised neck, deep breast, narrow waist and a long counterbalancing tail.
  spine.loft([[0,61,-206,56,63],[0,76,-168,64,61],[0,77,-128,53,58],
    [0,39,-74,62,75],[0,3,0,95,94],[0,-5,78,101,99],[0,-13,161,78,84],
    [0,-16,238,65,70],[0,-19,309,79,80],[0,-11,367,66,73],
    [0,12,462,44,47],[0,12,550,36,38],[0,-12,660,31,32],
    [0,-70,755,23,25],[0,-88,829,19,21],[0,-67,936,9,13],[0,-40,1006,2,2]],
    [deep,steel,deep,river,slate,deep,slate,river,deep],16);
  for(const side of [-1,1]){
    const S=(x,y,z)=>[x*side,y,z];
    const spar=(color,path,em=0)=>spine.sweep(color,path.map(([x,y,z,r])=>[x*side,y,z,r]),.98,em,2,7);
    spar([core,river,core,floe],[[51,66,-166,6],[60,53,-86,6],[79,26,-21,9],[94,-22,79,9],[67,-47,190,6],[73,-24,283,6],[57,-26,379,6],[44,0,459,5],[21,2,628,3]],.89);
    for(let i=0;i<8;i++){
      const z=-32+i*52,w=83-21*sin((i-2)*.75);
      spine.plate([deep,edge,slate],[S(9,67,z-10),S(w*.65,61,z-14),S(w,23,z+5),S(w,-7,z+69),S(w*.55,58,z+37)],S(w*.63,71,z+22));
    }
    // Rear legs are pulled up in flight. The front claws reach forward.
    spar([deep,slate,steel,deep],[[46,12,7,46],[97,-34,-6,38],[131,-67,57,26],[114,-127,-11,18],[98,-147,-71,17]]);
    spar([deep,slate,deep,steel],[[35,-14,279,52],[84,-53,270,46],[119,-80,217,34],[113,-124,316,19],[91,-144,358,12]]);
    for(let j=-1;j<=1;j++){
      spar([steel,white,core],[[98,-147,-71+j*9,9],[91+j*15,-158,-96,7],[82+j*21,-187,-116,.5]],.3);
      spar([steel,white],[[90,-143,350,9],[86+j*13,-155,374,7],[83+j*17,-160,424,.3]]);
    }
    for(let i=0;i<3;i++)spar([slate,edge,floe],[[48,87-i*23,-130,13],[66,113-i*22,-93,9],[73,128-i*14,-46,1]],.3);
    // The tail terminates in a forked ice blade.
    spine.plate([river,core,edge],[S(0,-55,916),S(16,-77,893),S(44,-77,952),S(51,-45,1033),S(3,-47,991)],S(24,-49,964),.52);
  }
  for(const [z,y,h] of [[-149,103,88],[-105,94,78],[-62,62,85],[3,66,96],[64,78,91],[126,61,83],[203,38,74],[266,32,66],[333,42,59],[410,39,51],[492,34,44],[578,24,37],[650,4,32],[730,-39,22],[805,-74,25]]){
    spine.sweep([deep,floe,white],[[0,y,z,19],[0,y+h*.59,z+14,13],[0,y+h,z+50,.32]],1.24,.21,2,7);
  }
  // One joint at each shoulder. The wrist, fingers and web are one draw.
  const wing=iceForge(T,!!mobile);
  const fingers=[[641,197,1],[670,119,227],[601,65,409],[429,12,506],[241,-29,461],[43,-22,312]];
  const palm=[301,240,-64];
  const strut=(color,path,k=0,w=1)=>wing.sweep(color,path,w,k,3,8);
  for(let i=0;i<fingers.length-1;i++){
    const a=fingers[i],b=fingers[i+1],x=(a[0]+b[0])/2-51,y=(a[1]+b[1])/2+16,z=(a[2]+b[2])/2-56;
    const low=i===4?[0,5,55]:[116,91,92];
    const peak=[(palm[0]+x)*.5,(palm[1]+y)*.5+56,(palm[2]+z)*.5];
    wing.plate([0x10335a,0x488fc1,0x184690],[palm,a,[x,y,z],b,low],peak,.09);
    strut([river,core,white],[[...a,2.6],[x,y,z,3.3],[...b,.2]],.8);
    // Fine branching ribs within each sail.
    for(let j=0;j<(mobile?1:2);j++){
      const t=j?.34:.65;
      strut([river,core],[[...peak,3],[x+(a[0]-x)*t,y+(a[1]-y)*t,z+(a[2]-z)*t,.3]],.8);
    }
  }
  wing.plate([deep,slate,river],[[5,7,18],[113,132,24],palm,[279,78,233],[29,0,322]],[133,117,111],.38);
  strut([deep,slate,edge,slate,floe],[[0,0,0,45],[157,107,57,38],[...palm,29],[489,243,-45,18],[...fingers[0],.34]],.08);
  strut([deep,floe,white],[[281,236,-60,24],[325,289,-102,16],[351,304,-150,.36]],.26);
  strut([river,core,white],[[4,28,-10,8],[152,132,40,9],[301,258,-75,5],[487,252,-52,3],[...fingers[0],.28]],1.06);
  for(let i=1;i<fingers.length;i++){
    const tip=fingers[i],x=tip[0]*.54+palm[0]*.46;
    strut([deep,steel,edge],[[...palm,16],[x,tip[1]*.49+137,tip[2]*.44-35,9],[...tip,.14]],.24);
  }
  const torso=spine.geometry(),sail=wing.geometry();
  // Capture the target's actual joint transforms. A frozen image has no
  // hitboxes, collision, weapon logic or references to a moving skeleton.
  const frozenVertex=`attribute vec4 skinIndex;
    uniform mat4 pose[16];
    varying vec3 pointOnBody,shade,normalView;
    void main(){
      mat4 bone=pose[int(skinIndex.x+.5)];
      vec4 p=bone*vec4(position,1.);
      pointOnBody=p.xyz;shade=color;
      normalView=normalize(normalMatrix*mat3(bone)*normal);
      gl_Position=projectionMatrix*modelViewMatrix*p;
    }`;
  const frozenFragment=`varying vec3 pointOnBody,shade,normalView;
    uniform float age,center,visibility;
    void main(){
      vec3 p=pointOnBody,n=normalize(normalView);
      float ridged=sin(34.*p.x-14.*p.y)*cos(29.*p.z+15.*p.x+11.*p.y);
      float reach=length(vec3(p.x,(p.y-center)*.9,p.z))+.055*ridged;
      float wave=(age-.425)*4.69-reach;
      float rim=1.-abs(n.z);
      float freeze=smoothstep(-.13,.11,wave);
      float lamp=.58+.59*max(0.,dot(n,normalize(vec3(-.52,.62,.58))));
      vec3 c=mix(shade,vec3(.32,.73,1.)*dot(shade,vec3(.48,.40,.12)),.76)*lamp;
      c=mix(c*.45+vec3(.035,.07,.115),vec3(.04,.46,.76)*(.62+.52*n.y)
          +vec3(.32,.51,.56)*rim*rim+vec3(.06,.17,.22)*sin(p.y*5.5+ridged)+.53*c,freeze);
      float fissure=abs(sin(p.y*15.+sin(12.*p.x)+2.*cos(p.z*13.))*.6+.51*sin(19.*p.x-17.*p.z+7.*p.y));
      float crack=(1.-smoothstep(0.,.09,fissure))*smoothstep(.76,1.,age);
      c+=vec3(.4,.92,1.)*(exp(-abs(wave)*7.)+.76*crack+.16*smoothstep(.94,1.,age));
      // Cold blue edge from frame one marks the pose as eliminated.
      c+=vec3(.05,.48,.94)*rim*.46;
      gl_FragColor=vec4(c,visibility);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  // A transparent faceted shell encases the captured body; a moving
  // frost line seals upward and the fractures light just before release.
  const block=iceForge(T,false);
  block.loft([[0,.012,0,.35,.33],[-.04,.27,.01,.51,.44],[.025,1.21,.01,.60,.48],
    [-.025,1.70,-.02,.52,.42],[.012,1.94,-.04,.29,.32],[.093,2.095,-.11,.053,.05]],[floe],9);
  const shellGeometry=block.geometry();
  const blockVertex=`varying vec3 vPos,vView;
    void main(){
      vPos=position;vec4 q=modelViewMatrix*vec4(position,1.);
      vView=-q.xyz;gl_Position=projectionMatrix*q;
    }`;
  const blockFragment=`uniform float age,visibility;varying vec3 vPos,vView;
    void main(){
      vec3 p=vPos;
      float f=2.45*smoothstep(.47,.854,age)-p.y+.12*sin(p.z*13.+p.x*11.);
      if(f<0.)discard;
      vec3 n=normalize(cross(dFdx(vView),dFdy(vView)));
      float rim=pow(1.-abs(dot(n,normalize(vView))),2.);
      float face=abs(dot(n,vec3(-.56,.74,.38)));
      float flash=smoothstep(.91,1.03,age);
      float crack=abs(sin(8.*p.x+4.*p.z-7.*p.y+.36*sin(21.*p.y))+
        sin(p.x*8.+p.y*12.-4.*p.z+.4*sin(p.x*38.))*.58);
      float lines=(1.-smoothstep(.018,.084,crack))*smoothstep(.69,.98,age);
      float frost=exp(-10.*abs(f))+.42*rim+.38*flash;
      vec3 c=vec3(.05,.49,.83)+vec3(.64,.48,.28)*(face*face+.72*frost+lines);
      gl_FragColor=vec4(c,visibility*clamp(.13+.18*face+rim*.6+frost+.50*lines,0.,1.));
    }`;
  const placeholder=new T.BoxGeometry(.34,1.61,.33).translate(0,.84,0);
  placeholder.setAttribute('skinIndex',new T.Float32BufferAttribute(new Float32Array(placeholder.attributes.position.count*4),4));
  placeholder.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(placeholder.attributes.position.count*3).fill(.42),3));
  const inv=new T.Matrix4(),aim=new V(),mouth=new V(),target=new V(),tmp=new V();
  const beamShape=new T.PlaneGeometry(1,1).translate(0,.5,0);
  const beamVertex=`varying vec2 v;
    void main(){
      v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`;
  const beamFragment=`varying vec2 v;uniform float age,strength;
    void main(){
      float t=age*26.,y=v.y;
      float d=(v.x-.5)*2.;
      float r=.05+.68*pow(y,1.3);
      float q=sin(19.*y-t+sin(32.*y+t*1.7)*.25)+sin(25.*y-t*.61);
      float x=abs(d+.046*q*y)/(r+.03);
      float f=.4+.34*cos(x*16.+7.*q-t*1.6)+.28*cos(8.*q+t);
      float vapor=exp(-x*x*1.63)*(.74+.46*f);
      float streak=exp(-24.*abs(x-.58-.2*q));
      float jet=exp(-x*x*29.)+.42*streak;
      vec3 color=vec3(.08,.64,1.)*vapor+vec3(.55,.93,1.)*jet;
      gl_FragColor=vec4(color,strength*(1.-smoothstep(.74,1.,y))*smoothstep(0.,.06,y));
    }`;
  // A short forked wake links the gun, the flying body and the cone of
  // breath. Re-evaluate the arc at earlier times; fast camera turns never
  // detach the wake and low FPS cannot leave gaps between frames.
  const pathSteps=mobile?17:25,strip=[],uvs=[];
  for(let j=0;j<3;j++)for(let i=0;i<=pathSteps;i++){
    const v=uvs.length/2;
    uvs.push(-1,i/pathSteps,1,i/pathSteps);
    if(i<pathSteps)strip.push(v,v+1,v+2,v+1,v+3,v+2);
  }
  const wakeVS=`attribute float shine;varying vec2 st;varying float intensity;
    void main(){ st=uv;intensity=shine;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
  const wakeFS=`varying vec2 st;varying float intensity;
    void main(){
      float d=abs(st.x);
      float core=exp(-d*d*93.);
      gl_FragColor=vec4(vec3(.014,.47,.86)+vec3(.67,.49,.24)*core,
          intensity*(exp(-d*d*4.)*.63+core*.46)*(1.-smoothstep(.77,1.,st.y)));
    }`;
  function addWake(group){
    const geometry=new T.BufferGeometry();
    const positions=new T.BufferAttribute(new Float32Array(uvs.length*1.5),3).setUsage(T.DynamicDrawUsage);
    const shine=new T.BufferAttribute(new Float32Array(uvs.length/2),1).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('position',positions);
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    geometry.setAttribute('shine',shine);geometry.setIndex(strip);
    const mat=new T.ShaderMaterial({vertexShader:wakeVS,fragmentShader:wakeFS,
      transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false});
    mat.forceSinglePass=true;
    const wake=new T.Mesh(geometry,mat);wake.renderOrder=5;wake.frustumCulled=false;group.add(wake);
    return wake;
  }
  function path(f,t,k,out){
    const base=f.height*1.06,a=clamp(t/.5),q=ease(a),d=f.reach;
    const launch=Math.min(d*.44,1.08),from=d-launch;
    const origin=base+(f.eye-base)*(from/d)-.155;
    const bank=sin(pi*a)*ease(t/.25),leave=ease((t-.74)/.54);
    out.x=.126*(1-q)+(-1.52*q-.59*bank+3.18*leave)*k;
    out.y=origin*(1-q)+base*q+k*(.94*q+.48*bank+.077*sin(t*16)*q-.17*ease((t-.26)/.2)+.2*leave+1.26*leave*leave);
    out.z=from*(1-q)+.49*k*q-k*leave*2.65;
    return out;
  }
  const thread=new V();
  function animateWake(f,t,k,near){
    const wake=f.wake,attrs=wake.geometry.attributes;
    const spray=t>.425,force=spray?f.uniforms.strength.value:near*ease(t/.08)*(1-ease((t-.32)/.105));
    wake.visible=force>.005;
    if(!wake.visible)return;
    let slot=0;
    for(let j=0;j<3;j++)for(let i=0;i<=pathSteps;i++){
      const u=i/pathSteps;
      const phase=j*2.094+u*(spray?10:6.8)-t*(spray?29:14);
      let r,w,o;
      if(spray){
        thread.lerpVectors(mouth,target,u);
        r=.018+(.21*k+.052)*u*u;
        w=.018+.031*u;o=force*(.69+.31*cos(phase*2));
      }else{
        const time=t-.206*u;
        path(f,Math.max(0,time),k,thread);
        r=(.02+.112*k*ease(time/.31))*(1-u*.77);
        w=(.045+.079*k*u)*(1-.61*u);o=force*ease(time/.042)*(.68-.37*u);
      }
      const x=thread.x+r*cos(phase),y=thread.y+r*sin(phase),z=thread.z+r*.43*cos(phase);
      const a=spray?2.34:j*1.37+u*1.34;
      const vx=w*cos(a),vy=w*sin(a);
      attrs.position.setXYZ(slot,x-vx,y-vy,z);
      attrs.position.setXYZ(slot+1,x+vx,y+vy,z);
      attrs.shine.setX(slot,o);attrs.shine.setX(slot+1,o);slot+=2;
    }
    attrs.shine.needsUpdate=attrs.position.needsUpdate=true;
  }
  function attach(root){
    const material=iceAlloy(T,true),group=new T.Group(),beast=new T.Group(),wings=[];
    root.add(group);group.add(beast);
    const body=new T.Mesh(torso,material),face=new T.Mesh(skull,material),lower=new T.Mesh(jaw,material);
    face.position.set(0,45,-206);
    face.scale.setScalar(1.15);face.add(lower);beast.add(body,face);
    for(const s of [-1,1]){
      const mesh=new T.Mesh(sail,material);
      mesh.position.set(s*49,49,9);mesh.scale.x=s;beast.add(mesh);wings.push(mesh);
    }
    const uniforms={age:{value:0},strength:{value:0},center:{value:1},visibility:{value:1},
      pose:{value:Array.from({length:16},()=>new T.Matrix4())}};
    const beam=new T.Mesh(beamShape,new T.ShaderMaterial({uniforms,vertexShader:beamVertex,fragmentShader:beamFragment,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));
    beam.material.forceSinglePass=true;beam.renderOrder=6;group.add(beam);
    const statue=new T.Mesh(placeholder,new T.ShaderMaterial({uniforms,vertexShader:frozenVertex,fragmentShader:frozenFragment,transparent:true,vertexColors:true}));
    statue.frustumCulled=false;statue.renderOrder=1;root.add(statue);
    const shell=new T.Mesh(shellGeometry,new T.ShaderMaterial({uniforms,vertexShader:blockVertex,fragmentShader:blockFragment,transparent:true,depthWrite:false}));
    shell.renderOrder=4;root.add(shell);
    const flight={wake:addWake(group),shell,group,beast,wings,face,lower,material,beam,statue,uniforms,reach:0,eye:0,present:false};
    hide(flight);
    return flight;
  }
  function hide(f){
    f.shell.visible=f.group.visible=f.statue.visible=f.present=false;
    f.statue.geometry=placeholder;
  }
  function launch(e,victim,origin){
    const f=e.flight,r=e.root.position,scale=e.root.scale.x;
    const x=(origin?.x??r.x)-r.x,z=(origin?.z??r.z+5)-r.z;
    const d=Math.hypot(x,z);
    f.reach=Math.max(.5,d/scale);
    f.eye=((origin?.eye??(r.y+1.65))-r.y)/scale;
    f.group.rotation.y=Math.atan2(x,z);
    f.group.visible=true;
    const actor=victim.actor?.root;
    const suit=actor?.children.find(m=>m.isSkinnedMesh);
    const u=f.uniforms;
    f.flat=clamp(victim.flat||0);
    f.height=1-.69*f.flat-.23*clamp(victim.low||0)*(1-f.flat);
    u.center.value=f.height*1.04;
    f.present=!!suit;
    if(suit){
      // All actors share the rigid joint convention used by guards.js.
      actor.updateWorldMatrix(true,true);
      inv.copy(actor.matrixWorld).invert();
      const {bones,boneInverses}=suit.skeleton;
      for(let i=0;i<bones.length;i++){
        const m=u.pose.value[i];
        m.multiplyMatrices(inv,bones[i].matrixWorld).multiply(boneInverses[i]);
      }
      f.statue.geometry=suit.geometry;
      f.statue.rotation.y=(victim.angle??actor.rotation.y)-(victim.turn||0);
    }else f.statue.geometry=placeholder;
    f.shell.scale.set(1,f.height,1+.96*f.flat);f.shell.rotation.y=f.statue.rotation.y;
    f.statue.visible=f.present;
  }
  const forward=new V(),lateral=new V(),facing=new V(),basis=new T.Matrix4();
  function pose(e,camera){
    const f=e.flight,t=e.age,{group,beast,face,lower,beam,uniforms:u}=f;
    u.age.value=t;
    const pos=e.root.position,dist=f.reach;
    const near=clamp((camera.position.distanceTo(pos)-.86)*1.55);
    // Let the player move through a shattered target's space. Start fading
    // sooner through the sight, leaving the next target visible behind it.
    const horizontal=Math.hypot(camera.position.x-pos.x,camera.position.z-pos.z);
    const extent=Math.min(3.8,Math.max(1.45,1.22*camera.projectionMatrix.elements[5]));
    u.visibility.value=ease((horizontal/e.root.scale.x-.65)/extent);
    const safe=u.visibility.value>.01;
    f.statue.visible=f.present&&t<1.01&&safe;
    f.shell.visible=t>=.47&&t<1.01&&safe;
    group.visible=t<1.215&&near>.01&&safe;
    if(!group.visible)return;
    // The launch point belongs to the attacker, not the viewing camera.
    // Scale the initial flight with distance so the wings clear the reticle
    // at point blank and still read at the far end of a lane.
    const leave=ease((t-.74)/.54),flare=ease((t-.265)/.2);
    const k=Math.max(.15,Math.min(1.88,dist*.237,Math.sqrt(dist/5.6)));
    const base=1.06*f.height;
    const span=(.09+1.00*ease(t/.415))*k*(1-.59*leave);
    path(f,t,k,beast.position);
    const dive=ease((t-.14)/.39),bank=sin(t*13.5+.46),stroke=sin(17.6*t-.85);
    const yaw=.58*(1-dive)-1.18*dive+.58*leave;
    const pitch=.17-.31*dive+.65*leave;
    beast.rotation.set(pitch,yaw,.23*bank+.38*dive-.47*leave,'YXZ');
    beast.scale.setScalar(.00154*span);
    face.rotation.set(.08-.41*flare+.65*leave,.05-.04*flare,-.13*flare);
    lower.rotation.x=-.05-.50*ease((t-.279)/.15)*(1-ease((t-.70)/.16));
    for(let i=0;i<2;i++){
      const s=i?1:-1;
      f.wings[i].rotation.set(-.09-.23*bank,s*(-.17+.14*bank),s*(.28+.66*stroke+.24*leave),'ZXY');
    }
    const wave=f.material.uniforms.wave.value;
    wave.set(t*10.8,-420+t*1740,.25+.63*flare,(1-ease((t-.874)/.337))*near*ease(t/.061));
    u.strength.value=near*ease((t-.39)/.088)*(1-ease((t-.735)/.117));
    beam.visible=u.strength.value>.01;
    if(!beam.visible){animateWake(f,t,k,near);return}
    // This ribbon connects the moving jaw to the actual target in 3D.
    // Its axis stays fixed for spectators looking from another direction.
    mouth.set(0,-21,-163).multiplyScalar(face.scale.x).applyQuaternion(face.quaternion).add(face.position)
      .multiplyScalar(beast.scale.x).applyQuaternion(beast.quaternion).add(beast.position);
    target.set(.05,base+.12*sin(25*t),.03);
    animateWake(f,t,k,near);
    aim.subVectors(target,mouth);
    const length=aim.length();
    if(length<.001){beam.visible=false;return}
    aim.multiplyScalar(1/length);
    tmp.subVectors(camera.position,pos).multiplyScalar(1/e.root.scale.x);
    const yaw0=group.rotation.y;
    forward.set(tmp.x*cos(yaw0)-tmp.z*sin(yaw0),tmp.y,tmp.x*sin(yaw0)+tmp.z*cos(yaw0)).sub(mouth);
    lateral.crossVectors(aim,forward).normalize();
    if(lateral.lengthSq()<.001)lateral.set(0,0,1);
    facing.crossVectors(lateral,aim).normalize();
    beam.quaternion.setFromRotationMatrix(basis.makeBasis(lateral,aim,facing));
    beam.position.copy(mouth);
    beam.scale.set(.87*k+.31,1.17*length,1);
  }
  return {attach,launch,pose,hide};
}
