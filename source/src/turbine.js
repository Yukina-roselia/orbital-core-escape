// Shared flow field for the short exhaust jets and the much larger burner.
// Sample two scrolling octaves instead of animating many lights per weapon.
function turbineJet(T,field) {
  if(!field){
    const data=new Uint8Array(128*128*4);
    let n=18;
    for(let i=0;i<data.length;i+=4){
      n=(Math.imul(1664525,n)+1013904223)>>>0;
      data[i]=n>>>24;data[i+1]=n>>>16;data[i+2]=n>>>8;data[i+3]=255;
    }
    field=new T.DataTexture(data,128,128);
    field.wrapS=field.wrapT=T.RepeatWrapping;
    field.magFilter=field.minFilter=T.LinearFilter;field.needsUpdate=true;
  }
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{field:{value:field},clock:{value:0},cold:{value:0},energy:{value:1},flare:{value:0}},
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D field;
      uniform float clock, cold, energy, flare;
      void main(){
        vec2 p=vec2(2.*st.x-1.,st.y);
        vec2 q=vec2(p.x*4.8,p.y*7.-clock*6.);
        vec3 n=texture2D(field,q/128.).rgb-.5;
        vec3 m=texture2D(field,(q*2.85+vec2(clock,clock*4.5)+n.rg*2.7)/128.).rgb-.5;
        float detail=texture2D(field,(q*5.1+m.gb*2.)/128.).b-.5;
        float v=n.r*.76+n.g*.18+m.r*.63+m.b*.26+detail*.35;
        float y=clamp(p.y+v*.17,0.,1.);
        float off=p.x+(n.g*.43+m.g*.21)*y;
        float r=abs(off)/(.35+.18*sin(4.7*y)+flare*.36);
        float column=1.03-.53*r-.83*y+(.24+.64*y)*v;
        float burst=1.13-length(vec2(p.x*1.3,(y-.34)*1.85))+v*.51;
        float core=mix(column,burst,flare);
        float h=1.-smoothstep(.72,1.,p.y);
        float body=smoothstep(.20,.53,core)*h;
        float halo=exp(-p.x*p.x*5.2)*(1.-y)*h;
        vec3 base=mix(vec3(1.,.19,.008),vec3(.26,.12,1.),cold);
        vec3 hot=mix(vec3(1.,.75,.035),vec3(.76,.55,1.),cold);
        vec3 c=mix(base,hot,smoothstep(.35,.67,core));
        c=mix(c,vec3(1.,.99,.96),smoothstep(.64,.91,core));
        float a=(body+halo*.44)*energy*smoothstep(0.,.055,p.y)*(1.-smoothstep(.76,1.,abs(p.x)));
        gl_FragColor=vec4(c,min(a,1.));
      }`
  });
}

// A bounded, depth-tested world pass. Age advances with the simulation,
// including the last elimination when the score clock is stopped.
function createTurbineFX(T,mobile,audio) {
  const scene=new T.Scene(),tau=2*Math.PI,limit=mobile?4:6;
  const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>clamp(t)**2*(3-2*clamp(t));
  const jet=turbineJet(T),field=jet.uniforms.field.value;
  const quad=new T.PlaneGeometry(1,1),axis=new T.Vector3(0,0,1),normal=new T.Vector3();
  function texture(paint){
    const c=document.createElement('canvas');c.width=c.height=256;
    const ctx=c.getContext('2d');ctx.translate(128,128);paint(ctx);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
  }
  function radial(c,r,stops){
    const g=c.createRadialGradient(0,0,0,0,0,r);
    for(const [x,color] of stops)g.addColorStop(x,color);
    c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);
  }
  const seal=texture(c=>{
    radial(c,127,[[0,'#ff7d17ed'],[.38,'#ffac2880'],[.8,'#ffa8265a'],[1,'#ff9f1200']]);
    for(let i=0;i<6;i++){
      c.rotate(tau/6);
      c.fillStyle='#ffc44899';c.beginPath();
      c.moveTo(-48,91);c.lineTo(48,91);c.lineTo(34,75);c.lineTo(-34,75);c.fill();
      c.shadowBlur=9;c.shadowColor='#ff9c15';
      c.lineWidth=4;c.strokeStyle='#fffacd';
      c.beginPath();c.moveTo(-55,95);c.lineTo(55,95);c.stroke();
      c.lineWidth=2;c.beginPath();c.moveTo(-35,84);c.lineTo(35,84);c.stroke();
      for(let j=-2;j<=2;j++)c.fillRect(13*j-2,65,4,5);
    }
    c.shadowBlur=0;c.lineWidth=2;c.beginPath();c.arc(0,0,58,0,tau);c.stroke();
  });
  const light=texture(c=>radial(c,128,[[0,'#ffffef'],[.1,'#fffac3f7'],[.29,'#ffc7349e'],[.56,'#ff721935'],[1,'#ff360000']]));
  let seed=714;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const smoke=texture(c=>{
    for(let i=0;i<48;i++){
      const a=i*2.4,d=random()*79,k=Math.floor(110+random()*113);
      c.save();c.translate(Math.cos(a)*d,Math.sin(a)*d);
      radial(c,48-d*.1,[[0,'rgba('+k+','+k+','+k+',.56)'],[.54,'rgba('+k+','+k+','+k+',.22)'],[1,'#0000']]);
      c.restore();
    }
  });
  // Bake stacked lip, vanes, bevels and the hot inner throat into one mesh.
  function nozzle(){
    const pos=[],clr=[];
    const layers=[
      [.32,0,0x382633],[.38,.04,0x17182b],[.38,.08,0xffba58],
      [.354,.10,0x2d2630],[.295,.301,0x665b64],[.292,.328,0xcaa67a],
      [.275,.345,0x242034],[.226,.346,0x321832],[.21,.321,0xff2840],[0,.305,0x9724de]
    ];
    const pt=(k,i)=>{
      const [r,y]=layers[k],a=i*tau/16;
      return [r*Math.cos(a),y,r*Math.sin(a)];
    };
    for(let i=0;i<16;i++)for(let k=0;k<layers.length-1;k++){
      const shade=k>=7?1:.64+.4*Math.cos(i*.392)+(i%2)*.23;
      for(const [u,v] of [[k,i],[k+1,i],[k+1,i+1],[k,i],[k+1,i+1],[k,i+1]]){
        pos.push(...pt(u,v));
        const c=new T.Color(layers[u][2]).multiplyScalar(shade);
        clr.push(c.r,c.g,c.b);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(clr,3));return geo;
  }
  const hub=nozzle(),alloy=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const count=mobile?28:52,sparks=[];
  // Two separate waves, one firing upwards, the other out of the ruptured base.
  for(let i=0;i<count;i++){
    const a=i*2.4,d=random(),first=i%2===0,chip=i%6===1;
    const speed=first?1.2+d*3:2.1+3.3*d,vy=first?3.2+random()*5:1+random()*3.65;
    sparks.push({x:speed*Math.cos(a),z:speed*Math.sin(a),vy,chip,
      start:(first?0:.79)+random()*(first?.16:.065),life:.27+.29*random(),w:chip?.047+random()*.046:.011+random()*.012,
      hot:i%5!==0});
  }
  const sparkMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true});
  const pool=[];
  for(let j=0;j<limit;j++){
    const root=new T.Group();scene.add(root);root.visible=false;
    function attach(obj,order){root.add(obj);obj.renderOrder=order;return obj}
    const base=attach(new T.Mesh(hub,alloy),0);
    const ring=attach(new T.Mesh(quad,new T.MeshBasicMaterial({map:seal,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})),1);
    ring.position.y=.042;
    const glow=attach(new T.Sprite(new T.SpriteMaterial({map:light,transparent:true,blending:T.AdditiveBlending,depthWrite:false})),4);
    const fire=attach(new T.Mesh(quad,j?turbineJet(T,field):jet),3);
    const clouds=Array.from({length:mobile?3:5},()=>attach(new T.Sprite(new T.SpriteMaterial({map:smoke,transparent:true,depthWrite:false})),2));
    const geo=new T.BufferGeometry(),points=new Float32Array(count*18),colors=new Float32Array(count*18);
    geo.setAttribute('position',new T.BufferAttribute(points,3).setUsage(T.DynamicDrawUsage));
    geo.setAttribute('color',new T.BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage));
    geo.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),4.5);
    const shower=attach(new T.Mesh(geo,sparkMat),5);
    pool.push({root,base,ring,fire,glow,clouds,points,colors,shower,ground:new T.Quaternion(),age:0});
  }
  function spray(o,t,s,c){
    let offset=0;
    const {points,colors,shower}=o;
    for(const b of sparks){
      const u=t-b.start;
      if(u<=0||u>=b.life)continue;
      const y=.28+u*(b.vy-6.5*u);
      if(y<0)continue;
      const w=b.w*(1-(u/b.life)**2),x=b.x*u,z=b.z*u;
      const dx=b.chip?w*Math.sin(u*46):b.x*.04,dy=b.chip?w*1.45:(b.vy-13*u)*.031,dz=b.chip?w*Math.cos(u*23):b.z*.04;
      const rx=b.chip?w*c:dy*w*5*c,ry=b.chip?0:(s*b.z-c*b.x)*w*.82,rz=b.chip?-w*s:-dy*w*5*s;
      for(let i=0;i<6;i++){
        const sign=i===0||i===3||i===5?1:-1;
        const tail=i===0||i===1||i===3;
        points[offset]=x+rx*sign-(tail?dx:0);
        points[offset+1]=y+ry*sign-(tail?dy:0);
        points[offset+2]=z+rz*sign-(tail?dz:0);
        const hot=b.hot&&!b.chip;
        colors[offset++]=hot?1:b.hot?(tail?.2:.9):.11;
        colors[offset++]=hot?(tail?.21:.87):.065;
        colors[offset++]=hot&&!tail?.33:.014;
      }
    }
    shower.geometry.setDrawRange(0,offset/3);
    shower.geometry.attributes.position.needsUpdate=true;
    shower.geometry.attributes.color.needsUpdate=true;
    shower.visible=offset>0;
  }
  function pose(o,cam){
    const {age,base,ring,fire,glow,clouds,root}=o;
    // Hold the column through the recorded whine. Keep both explosive
    // transients at their original animation speed.
    const t=age<.22?age:age<detonation ? .22+(age-.22)*.57/(detonation-.22) : .79+(age-detonation);
    const theta=Math.atan2(cam.position.x-root.position.x,cam.position.z-root.position.z);
    const rise=smooth(t/.071),blow=t-.79;
    const h=1-smooth((t-.39)/.245),blast=blow>=0?(1-smooth((blow-.04)/.24)):0;
    base.visible=blow<0;base.scale.setScalar(.69+.31*rise);
    ring.visible=t<1.06;
    ring.scale.setScalar(1.63+rise*.27+.095*Math.sin(t*7)+.73*smooth(blow/.25));
    ring.quaternion.copy(o.ground);ring.rotateZ(.17+.3*t);
    ring.material.opacity=(.91+.09*Math.cos(t*21))*(1-smooth(blow/.25));
    const width=blow<0?1.15+.69*h:1.3+1.2*smooth(blow/.105);
    const height=blow<0?.31+h*(1.9+.78*rise+.1*Math.sin(t*39)):1.4+.38*smooth(blow/.095);
    fire.visible=h+blast>.01;
    if(fire.visible){
      fire.rotation.y=theta;
      fire.position.y=height*.5+(blow<0?.26:.015);
      fire.scale.set(width,height,1);
      const u=fire.material.uniforms;
      u.clock.value=t*1.85;u.energy.value=1.24*(h+blast);
      u.flare.value=blow>=0?1:.73*(1-smooth(t/.21));
    }
    glow.visible=blow<.36;
    glow.position.y=blow<0?.32+.67*h:.31;
    glow.material.opacity=blow<0?.18+h*(.68+.27*Math.cos(t*27)):1-smooth(blow/.32);
    glow.scale.setScalar(blow<0?.52+h*(1.98+1.3*(1-rise)):1.1+2.6*smooth(blow/.147));
    for(let i=0;i<clouds.length;i++){
      const q=clouds[i],low=i<2,u=low?blow:t-.053*(i-2),d=low?.58:1.07;
      q.visible=u>=0&&u<d;
      if(!q.visible)continue;
      const f=u/d,dist=(low?.6:.4)*(.19+Math.sin(f*1.9)),a=i*2.4;
      q.position.set(dist*Math.cos(a),low?.17+.89*f:.95+.16*i+1.5*f,dist*Math.sin(a));
      q.scale.setScalar((low?.49:.73)+1.33*f);
      q.material.opacity=.86*smooth(f/.18)*(1-smooth((f-.24)/.76));
      q.material.rotation=a+.74*f;q.material.color.setRGB(.148+.55*(1-f)**5,.132,.145);
    }
    spray(o,t,Math.sin(theta),Math.cos(theta));
  }
  let active=0;
  function start(b,layout){
    let o=pool.find(q=>!q.root.visible);
    if(o)active++;
    else o=pool.reduce((x,y)=>x.age>y.age?x:y);
    // Fit the seal to inclined floors without tilting the vertical burner.
    // Discontinuities at the edge of a crate are not a ramp.
    const x=b.drawX??b.x,z=b.drawZ??b.z,y=b.y;
    const surface=(u,v)=>layout.ground(u,v,.06,y);
    const h=surface(x,z),onFloor=Number.isFinite(h)&&Math.abs(h-y)<.24;
    const slope=(a,b)=>onFloor&&Math.abs(a-h)<.23&&Math.abs(b-h)<.23?(a-b)/.7:0;
    normal.set(slope(surface(x-.35,z),surface(x+.35,z)),1,slope(surface(x,z-.35),surface(x,z+.35))).normalize();
    o.ground.setFromUnitVectors(axis,normal);
    o.root.position.set(x,onFloor?h:y,z);
    o.root.visible=true;o.age=0;
  }
  const detonation=1.16;
  function advance(dt,p,ending=false){
    if(!active)return;
    // Only the nearest detonation in a simultaneous multi-kill is audible.
    let volume=0,pan=0,delay=0;
    for(const o of pool)if(o.root.visible){
      const prev=o.age;o.age+=dt;
      if(prev<detonation&&(ending||o.age>=detonation)){
        const q=o.root.position,x=q.x-p.x,z=q.z-p.z,d=Math.hypot(x,q.y-p.eye,z);
        const gain=Math.max(0,1-d/36);
        if(gain>volume){volume=gain;delay=Math.max(0,detonation-o.age);pan=(x*Math.cos(p.angle)+z*Math.sin(p.angle))/(d||1)}
      }
      if(o.age>=detonation+.59){o.root.visible=false;active--}
    }
    if(volume)audio.play('rupture',volume,pan,delay);
  }
  function render(renderer,cam){
    if(!active)return;
    for(const q of pool)if(q.root.visible){
      pose(q,cam);
      // Don't flash the whole screen when the camera is inside the column
      // (victim's respawn view or a point blank shot). Keep the floor seal.
      const d=Math.hypot(cam.position.x-q.root.position.x,cam.position.z-q.root.position.z);
      if(d<1.42&&Math.abs(cam.position.y-q.root.position.y)<3.25){
        const near=smooth((d-.38)/1.04);
        q.glow.material.opacity*=near;
        q.fire.material.uniforms.energy.value*=near;
        for(const puff of q.clouds)puff.material.opacity*=near;
      }
    }
    renderer.render(scene,cam);
  }
  function reset(){
    active=0;for(const q of pool)q.root.visible=false;
  }
  function warm(renderer,cam){
    if(active)return;
    const q=pool[0];q.root.visible=true;q.root.position.set(0,0,-4);q.age=.17;
    pose(q,cam);renderer.render(scene,cam);q.root.visible=false;
  }
  return {start,advance,render,reset,warm,finish:p=>advance(0,p,true),get count(){return active}};
}
