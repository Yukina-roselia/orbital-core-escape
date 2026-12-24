// Short, depth-tested effects for confirmed eliminations. Each live slot has
// shared shard and light geometry. The M14 adds an articulated ice dragon.
// Nothing in this scene participates in collision, AI or score calculation.
function createFinishFX(T,mobile,audio){
  const scene=new T.Scene(),pool=[],tau=Math.PI*2,{sin,cos,PI:pi}=Math;
  const flights=makeIceFlight(T,mobile);
  const count=mobile?25:39,steps=mobile?17:26,lines=8;
  const sat=x=>Math.max(0,Math.min(1,x)),smooth=x=>sat(x)*sat(x)*(3-2*sat(x));
  const tmp=new T.Object3D(),normal=new T.Vector3(),up=new T.Vector3(0,1,0);
  const unit=new T.PlaneGeometry(3.54,3.36);
  const spark=new T.OctahedronGeometry(1);
  const cut=new T.Color(),p=spark.attributes.position,faces=[];
  for(let j=0;j<p.count;j++){
    cut.setHex([0xdfffff,0x2c9ed3,0x70edff,0x21779d,0xa0efff,0x4e9edb,0xc4fff9,0x6291e2][Math.floor(j/3)]);
    if(p.getY(j)>0)cut.setHex(0xf5ffff);
    if(p.getY(j)<0)cut.multiplyScalar(.46);
    faces.push(cut.r,cut.g,cut.b);
  }
  spark.setAttribute('color',new T.Float32BufferAttribute(faces,3));
  const crystal=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const sheetVertex=`varying vec2 v;
    void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  const sheetFragment=`varying vec2 v;uniform float age,cold,power;
    void main(){
      vec2 q=(v-vec2(.5,.08))*vec2(3.54,3.36);
      float t=age,x=abs(q.x),y=q.y;
      float rise=smoothstep(.0,.22,t),close=smoothstep(.22,.78,t);
      float top=mix(.78+1.42*rise,.65+.55*rise,cold);
      float dist=abs(y-top),edge=.33+.1*sin(y*4.-t*8.);
      float slit=exp(-11.*dist-2.5*x);
      float flare=exp(-61.*dist-1.9*x);
      float fill=exp(-x*x/(edge*edge+.028)-.4*dist);
      float gate=smoothstep(.0,.10,y)*(1.-smoothstep(top-.12,top+.07,y));
      float beam=(.87*fill+exp(-x*14.))*(1.-close)*gate;
      float flash=exp(-3.1*length(vec2(q.x,(y-.97)*.64)))*(1.-smoothstep(.048,.29,t));
      float floorGlow=exp(-3.7*length(vec2(x,y*2.8)))*(1.-smoothstep(.23,.87,t));
      vec3 base=mix(vec3(.055,.32,1.),vec3(.13,.8,1.),cold);
      vec3 col=base*(beam*.91+1.25*floorGlow+flash*2.2);
      col+=mix(base,vec3(1.),.61)*flash;
      float lift=1.-smoothstep(.30,.94,t);
      col+=(base*(slit+.9*exp(-3.5*length(vec2(x,dist))))+vec3(.41,.95,1.)*flare)*rise*lift*(1.-cold);
      // A broken column of illuminated scan lines describes the last
      // vest and helmet silhouette, then lifts and disperses into the arc.
      if(cold<.5&&t<.67){
        float st=smoothstep(.035,.57,t);
        float band=floor(y*37.-st*29.);
        float b=fract(sin(band*93.919)*8443.4);
        float h=(y-st*(.69+b*.42))/(1.-st*.31);
        float w=abs(q.x+(b-.5)*(.011+st*.83));
        float head=length(vec2(w,(h-1.66)*.92))-.162;
        float vest=max(w-.245-.055*smoothstep(.91,1.42,h),abs(h-1.175)-.337);
        float arms=max(abs(w-.36+.103*(1.41-h))-.072,abs(h-1.12)-.348);
        float boots=max(abs(w-.12-.071*(.78-h))-.097,abs(h-.445)-.401);
        float dist2=min(min(head,vest),min(arms,boots));
        float line=smoothstep(.18,.43,fract(y*37.-st*29.));
        float energy=(.25+.73*line)*(.64+.36*b)*(1.-smoothstep(.08,.82,st+b*.24));
        col+=(vec3(.07,.5,1.)*(1.-smoothstep(-.08,.04,dist2))
             +vec3(.46,.96,1.)*exp(-39.*abs(dist2)))*energy;
      }
      if(cold>.5&&t>.234&&t<.695){
        // Fold the six arms of an expanding frost rosette into one sector.
        vec2 z=q-vec2(0.,.98);
        float len=length(z);
        float a=mod(atan(z.x,z.y)+.524,1.0472)-.524;
        float r=.17+1.64*(t-.235);
        vec2 uv=vec2(abs(sin(a)),cos(a))*len;
        float twig=abs(uv.x-(uv.y-r*.42)*.93)+max(0.,uv.y-r*.72);
        float spokes=exp(-58.*min(uv.x,twig))*(1.-smoothstep(.72*r,r,uv.y));
        col+=vec3(.33,.88,1.)*(spokes+.69*exp(-49.*abs(len-r)))
             *smoothstep(.24,.34,t)*(1.-smoothstep(.37,.66,t));
      }
      float shock=exp(-3.8*length(vec2(x,(y-.82)*.85)));
      col+=cold*(base*.76*shock+.41*exp(-8.*abs(.88-y)-2.*x))*exp(-13.*abs(t-.34));
      gl_FragColor=vec4(col,power*smoothstep(0.,.08,v.y)*(1.-smoothstep(.79,1.,v.y)));
    }`;
  const streakVertex=`attribute float wing;attribute float heat;varying float fade,light;
    void main(){
      fade=wing;light=heat;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`;
  const streakFragment=`varying float fade,light;uniform float power,cold;
    void main(){
      float d=abs(fade);
      vec3 emission=mix(vec3(.03,.34,1.),vec3(.12,.87,1.),cold);
      vec3 color=emission*(1.-d)*.88+vec3(.68,.94,1.)*(1.-smoothstep(.04,.36,d));
      gl_FragColor=vec4(color,power*light*(1.-d*d));
    }`;
  const indices=[],wings=[];
  for(let j=0;j<lines;j++)for(let i=0;i<=steps;i++){
    const n=wings.length;wings.push(-1,1);
    if(i!==steps)indices.push(n,n+1,n+2,n+1,n+3,n+2);
  }
  const common={transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide};
  for(let j=0;j<(mobile?4:7);j++){
    const root=new T.Group();scene.add(root);root.visible=false;
    const uniforms={age:{value:0},power:{value:1},cold:{value:0}};
    const glow=new T.Mesh(unit,new T.ShaderMaterial({...common,uniforms,vertexShader:sheetVertex,fragmentShader:sheetFragment}));
    glow.material.forceSinglePass=true;glow.position.y=3.36*.42;glow.renderOrder=2;
    const geo=new T.BufferGeometry(),points=new T.BufferAttribute(new Float32Array(wings.length*3),3),heat=new T.BufferAttribute(new Float32Array(wings.length),1);
    geo.setIndex(indices);geo.setAttribute('position',points);geo.setAttribute('heat',heat);
    points.setUsage(T.DynamicDrawUsage);heat.setUsage(T.DynamicDrawUsage);
    geo.setAttribute('wing',new T.Float32BufferAttribute(wings,1));
    const filaments=new T.Mesh(geo,new T.ShaderMaterial({...common,uniforms,vertexShader:streakVertex,fragmentShader:streakFragment}));
    filaments.material.forceSinglePass=true;filaments.frustumCulled=false;filaments.renderOrder=3;
    const shards=new T.InstancedMesh(spark,crystal,count);
    shards.instanceMatrix.setUsage(T.DynamicDrawUsage);shards.frustumCulled=false;
    root.add(glow,filaments,shards);
    pool.push({root,flight:flights.attach(root),glow,points,heat,uniforms,filaments,shards,age:0,cold:false,slope:new T.Quaternion()});
  }
  let active=0;
  function start(victim,layout,finish,origin){
    let e=pool.find(o=>!o.root.visible);
    if(e)active++;else e=pool.reduce((a,b)=>a.age>b.age?a:b);
    const x=victim.drawX??victim.x,z=victim.drawZ??victim.z,y=victim.y;
    const floor=(u,v)=>layout.ground(u,v,.06,y);
    const h=floor(x,z),landed=Number.isFinite(h)&&Math.abs(h-y)<.22;
    const slope=(a,b)=>landed&&Math.abs(a-h)<.24&&Math.abs(b-h)<.24?(a-b)/.72:0;
    normal.set(slope(floor(x-.36,z),floor(x+.36,z)),1,slope(floor(x,z-.36),floor(x,z+.36))).normalize();
    e.slope.setFromUnitVectors(up,normal);
    e.root.position.set(x,landed?h:y,z);e.root.scale.setScalar(Math.min(1.34,victim.size||1));
    e.age=0;e.cold=finish==='frost';e.uniforms.cold.value=+e.cold;e.root.visible=true;
    flights.hide(e.flight);
    if(e.cold)flights.launch(e,victim,origin);
  }
  function pose(e,camera){
    const {root,glow,filaments,points,heat,shards,uniforms,cold,age}=e;
    if(cold)flights.pose(e,camera);
    const t=cold?Math.max(0,(age-.468)*.63):age;
    const dx=camera.position.x-root.position.x,dz=camera.position.z-root.position.z;
    const d=Math.hypot(dx,dz),turn=Math.atan2(dx,dz),rightX=cos(turn),rightZ=-sin(turn);
    // Suppress full-screen flashes in a victim's view and at high zoom.
    const near=smooth((d-.29)/1.09);
    const gain=(cold?smooth((age-.44)*9)*.66:1)*near*(.56+.44*smooth((d/camera.projectionMatrix.elements[5]-.44)/1.45));
    uniforms.power.value=gain;uniforms.age.value=t;
    glow.rotation.y=turn;glow.visible=gain>.005;
    const burst=cold?sat((age-1.01)/.61):sat((t-.32)/.61),rise=smooth(t/.164),lift=smooth((t-.04)/.7),fade=1-smooth((t-.47)/.52);
    const stop=cold?5:8;
    let k=0;
    for(let j=0;j<stop;j++){
      const floor=j===0,apex=j===1&&!cold;
      const base=j*2.4+t*2,clock=Math.floor(t*26);
      for(let i=0;i<=steps;i++){
        const u=i/steps;
        let x,y,z,w,alpha;
        if(floor||apex){
          const rad=apex?(.32+.31*rise)*(1-smooth((t-.4)/.42)):(.29+.47*rise+burst*.31);
          const theta=u*tau+t*(apex?3:-1);
          x=sin(theta)*rad;z=cos(theta)*rad;y=apex?.8+rise*1.39:.095;
          w=apex?.036:.045;alpha=apex?fade*rise:(1-smooth((t-.2)/.61))*.75;
          if(cold&&!apex)alpha*=.65+.35*sin(theta*6);
          if(floor){
            // Rotate the contact ring only, leaving the discharging column upright.
            normal.set(x,y,z).applyQuaternion(e.slope);
            x=normal.x;y=normal.y;z=normal.z;
          }
          points.setXYZ(k,x-sin(theta)*w,y-w*.4,z-cos(theta)*w);
          points.setXYZ(k+1,x+sin(theta)*w,y+w*.4,z+cos(theta)*w);
        }else{
          const fray=sin(u*pi),twist=base+u*(j%2?5:-6);
          const jag=(sin(i*15.31+j*7.58+clock*6.78)+sin(i*17.783+j*19.71+clock*2.4))*.069*fray;
          const radial=cold?.31+u*.32:(.13+.28*fray+.12*sin(base+u*8))*(1-lift*.8);
          const a=cold?base+u*2:twist;
          x=cos(a)*radial+jag;z=sin(a)*radial+jag*.72;
          y=cold?.02+u*(1.28+burst*.46):.05+(u+(1-u)*lift)*(.76+rise*1.38);
          alpha=(cold?.55:1)*(.72+.24*cos(base+u*6))*fade*(cold?1-smooth((t-.21)/.28):1-smooth((t-.31)/.42));
          w=(cold?.022:.054)*(.83+.17*sin(i+base));
          points.setXYZ(k,x-w*rightX,y,z-w*rightZ);points.setXYZ(k+1,x+w*rightX,y,z+w*rightZ);
        }
        heat.setX(k,alpha);heat.setX(k+1,alpha);k+=2;
      }
    }
    filaments.geometry.setDrawRange(0,stop*steps*6);
    points.needsUpdate=heat.needsUpdate=true;
    filaments.visible=gain>.005;
    const frostSize=near*(1-smooth((age-1.30)/.34));
    // Jagged blades rise together, then break apart at the sound of the
    // crack. The arc variant lifts little faceted chips into the top ring.
    for(let i=0;i<count;i++){
      const angle=i*2.39996,weight=.5+.5*sin(i*63.34),rand=.5+.5*sin(i*13.85);
      const a=angle+t*1.25;
      if(cold){
        const shell=i<10,flight=e.flight;
        const progress=smooth((age-.495-.094*rand)/.265);
        const base=shell?.36+.11*rand:.12+.28*weight;
        const radius=base+burst*(.83+rand*1.73);
        const scale=flight.height;
        const py=shell?(.16+.25*weight)*scale:(.16+1.58*weight)*scale;
        const height=shell?.16+.32*weight:.055+.17*rand;
        const size=frostSize*(shell?progress*(1-.52*smooth(burst*6)):smooth(burst*20));
        const fall=Math.max(.015,(shell?py*progress:py)+burst*(.83+3.17*rand)-4.97*burst*burst);
        tmp.position.set(cos(angle)*radius,fall,sin(angle)*radius);
        tmp.rotation.set(.39*sin(angle)+burst*(rand-.5)*15+burst,burst*3.3,-.41*cos(angle)+burst*(weight-.51)*16);
        tmp.scale.set((.051+.067*rand)*size,height*size,(.053+.05*weight)*size);
      }else{
        const u=sat(t*(1.13+.74*rand)-weight*.17);
        const radius=(.1+.66*sin(u*pi))*(.5+.77*weight);
        const size=(.011+.021*rand)*sin(u*pi)*near;
        tmp.position.set(cos(a)*radius,.04+2.13*(1-(1-u)*(1-u)),sin(a)*radius);
        tmp.rotation.set(sin(a)*.7,u*5,cos(a)*.57);
        tmp.scale.set(size,size*(2.1+weight*3),size);
      }
      tmp.updateMatrix();shards.setMatrixAt(i,tmp.matrix);
    }
    shards.visible=near>.01&&(!cold||(age>.49&&age<1.64));shards.instanceMatrix.needsUpdate=true;
  }
  function advance(dt,player){
    if(!active)return;
    let volume=0,pan=0,cue='',pass=0,side=0;
    for(const e of pool)if(e.root.visible){
      const before=e.age;e.age+=dt;
      if(e.cold&&before<.048&&e.age>=.048){
        // Sound comes from the flight path, even on a distant elimination.
        const f=e.flight,o=e.root.position,turn=f.group.rotation.y;
        const back=f.reach*e.root.scale.x*.64;
        const x=o.x+sin(turn)*back-player.x,z=o.z+cos(turn)*back-player.z;
        const d=Math.hypot(x,o.y+1.7-player.eye,z),strength=.61*sat(1-d/36);
        if(strength>pass){
          pass=strength;
          side=.76*(x*cos(player.angle)+z*sin(player.angle))/(d||1)-.148;
        }
      }
      const key=e.cold?1.01:.225;
      if(before<key&&e.age>=key){
        const o=e.root.position,x=o.x-player.x,z=o.z-player.z,d=Math.hypot(x,o.y+1-player.eye,z);
        const strength=.7*sat(1-d/(e.cold?28:48));
        if(strength>volume){
          volume=strength;cue=e.cold?'shatter':'arcLift';
          pan=(x*cos(player.angle)+z*sin(player.angle))/(d||1);
        }
      }
      if(e.age>=(e.cold?1.65:.98)){e.root.visible=false;flights.hide(e.flight);active--}
    }
    if(pass)audio.play('icePass',pass,side);
    if(volume)audio.play(cue,volume,pan);
  }
  function render(renderer,camera){
    if(!active)return;
    for(const e of pool)if(e.root.visible)pose(e,camera);
    renderer.render(scene,camera);
  }
  function warm(renderer,camera){
    if(active)return;
    const e=pool[0];e.root.visible=true;e.root.position.set(0,0,-4);e.age=.146;
    pose(e,camera);renderer.render(scene,camera);
    e.cold=true;e.age=.601;flights.launch(e,{},{x:0,eye:1.65,z:0});
    e.flight.present=true;pose(e,camera);renderer.render(scene,camera);
    flights.hide(e.flight);e.cold=false;e.root.visible=false;
  }
  function reset(){active=0;for(const e of pool){e.root.visible=false;flights.hide(e.flight)}}
  return {start,advance,render,warm,reset,get count(){return active}};
}
