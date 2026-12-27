'use strict';
// DeviceMotion rotationRate is X/Y/Z in degrees/s. DeviceOrientation instead
// uses Z/X/Y Euler angles. Only use the latter when rate data is unavailable.
function listenTouchGyro(onRate,onState){
  const rad=Math.PI/180;
  let last=0,kind='',fallback=false,havePose=false,pose,prev,delta,angles;
  const change=value=>{
    if(value!==kind){kind=value;onState(kind)}
  };
  function motion(e){
    const r=e.rotationRate;
    if(!r||!Number.isFinite(r.alpha)||!Number.isFinite(r.beta))return;
    if(fallback)endFallback();
    last=performance.now();change('motion');
    const hasZ=Number.isFinite(r.gamma);
    onRate(e.timeStamp,r.alpha,r.beta,hasZ?r.gamma:0,hasZ?e.accelerationIncludingGravity:null);
  }
  function orientation(e){
    if(!Number.isFinite(e.alpha)||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
    const t=e.timeStamp,dt=(t-previousTime)*.001;
    if(!Number.isFinite(t)||havePose&&dt<=0)return;
    pose.setFromEuler(angles.set(e.beta*rad,e.gamma*rad,e.alpha*rad,'ZXY'));
    if(havePose&&dt>0&&dt<.1){
      // A local quaternion delta also handles the compass crossing 0/360°.
      delta.copy(prev).conjugate().multiply(pose);
      const s=Math.hypot(delta.x,delta.y,delta.z);
      const k=s<1e-9?0:2*Math.atan2(s,Math.abs(delta.w))*(delta.w<0?-1:1)/(s*dt*rad);
      last=performance.now();change('orientation');
      onRate(t,delta.x*k,delta.y*k,delta.z*k,null);
    }
    prev.copy(pose);havePose=true;previousTime=t;
  }
  let previousTime=0;
  function startFallback(){
    if(fallback||!window.DeviceOrientationEvent)return;
    pose=new THREE.Quaternion();prev=new THREE.Quaternion();
    delta=new THREE.Quaternion();angles=new THREE.Euler();
    fallback=true;havePose=false;
    window.addEventListener('deviceorientation',orientation);
  }
  function endFallback(){
    window.removeEventListener('deviceorientation',orientation);fallback=false;
  }
  if(window.DeviceMotionEvent)window.addEventListener('devicemotion',motion);
  else startFallback();
  const start=performance.now();
  const monitor=setInterval(()=>{
    const gap=performance.now()-(last||start);
    if(gap>600)startFallback();
    if(gap>2200)change('missing');
  },300);
  return ()=>{
    clearInterval(monitor);endFallback();
    window.removeEventListener('devicemotion',motion);
  };
}

function createTouchGyro($,panel,pref,meta,save){
  const modes=[...$('gyroModes').children],flips=['gyroFlipX','gyroFlipY'];
  const state=$('gyroState'),retry=$('gyroRetry'),zero=$('gyroZero'),preview=$('gyroPreview'),dot=$('gyroDot');
  const note=$('gyroNotice');
  let game=null,testing=false,stop=null,request=0,asking=false,source='',warning;
  let trial='gyroHip',tx=0,ty=0,prevTime=-1,prevTurn=-1,cal=null;
  let bx=0,by=0,bz=0,tilt=0,gravitySign=0;
  function buttons(){
    for(const b of modes)b.setAttribute('aria-pressed',+b.dataset.gyro===pref.gyroMode);
    for(const id of flips)$(id).setAttribute('aria-pressed',!!pref[id]);
  }
  function center(){
    tx=ty=0;dot.style.transform='';
  }
  function scope(id,label){
    if(trial!==id)center();
    trial=id;$('gyroScope').textContent='试瞄 · '+label;
  }
  function defaultScope(){
    if(pref.gyroMode===1)scope('gyroDot','红点');
    else scope('gyroHip','不开镜');
  }
  function status(text,kind='off'){
    state.textContent=text;state.dataset.kind=kind;
    retry.hidden=kind!=='error';
    zero.hidden=kind!=='ok'||source!=='motion';
    preview.classList.toggle('online',kind==='ok');
  }
  function problem(text){
    status(text,'error');
    if(game){
      note.hidden=false;
      clearTimeout(warning);warning=setTimeout(()=>note.hidden=true,4200);
    }
  }
  function signal(kind){
    source=kind;cal=null;prevTime=prevTurn=-1;
    if(kind==='missing'){problem('没有感应数据，请检查运动权限。');return}
    note.hidden=true;
    status(kind==='motion'?'已连接，转动手机试瞄。':'方向感应兼容模式，转动手机试瞄。','ok');
  }
  // Apply a soft dead zone to resting noise, with no filter delay during a turn.
  function quiet(v){
    const a=Math.abs(v);
    return a<=.2?0:a>=1?v:v*(a-.2)/.8;
  }
  function sample(t,x,y,z,g){
    if(document.hidden||(!game&&!testing)||!pref.gyroMode)return;
    if(!Number.isFinite(t)||t<=prevTime)return;
    if(cal){
      if(Math.hypot(x,y,z)>3){
        cal=null;status('手机有移动，请放稳后再校准。','ok');return;
      }
      cal.start??=t;
      cal.x+=x;cal.y+=y;cal.z+=z;cal.n++;
      if(t-cal.start>=900){
        if(cal.n>=8){
          bx=cal.x/cal.n;by=cal.y/cal.n;bz=cal.z/cal.n;
          status('校准完成，转动手机试瞄。','ok');
        }else status('数据不足，请重新校准。','ok');
        cal=null;center();prevTime=-1;
      }
      return;
    }
    const a=game?.state();
    const scoped=a&&game.aim()&&a.reload<0&&!a.swapT&&!a.douse&&!a.p.climb&&!a.p.ride&&!a.p.mantle;
    if(game&&(!a||a.hp<=0||a.complete||a.bigMap||panel.open||pref.gyroMode===1&&!scoped)){
      prevTime=-1;return;
    }
    // The HUD itself is turned 90° when the browser is locked in portrait.
    // The settings dialog stays upright, so its test target uses screen axes.
    // WebKit may expose a landscape-primary screen frame while reporting
    // motion relative to portrait. Its window angle follows the handset.
    const angle=window.orientation??screen.orientation?.angle??(innerWidth>innerHeight?90:0);
    const turn=(Math.round(angle/90)+(game&&meta.rotated?1:0)+4)%4;
    const dt=(t-prevTime)*.001,first=prevTime<0||turn!==prevTurn;
    if(turn!==prevTurn){gravitySign=0;tilt=0}
    prevTime=t;prevTurn=turn;
    // Ignore a sensor reset or a large rotation integrated over a stall.
    // A duplicate or delayed timestamp must not rewind the integrator.
    const rate=Math.max(Math.abs(x),Math.abs(y),Math.abs(z));
    if(first||dt>=.1||rate>1000||rate*dt>22)return;
    if(source==='motion'){x-=bx;y-=by;z-=bz}
    const pitch=turn===0?x:turn===1?-y:turn===2?-x:y;
    let yaw=turn===0?y:turn===1?x:turn===2?-y:-x;
    // Follow a horizontal pan even with the phone tilted down towards a desk.
    // The sign of acceleration including gravity varies across platforms.
    if(g&&Number.isFinite(g.x)&&Number.isFinite(g.y)&&Number.isFinite(g.z)){
      const up=turn===0?g.y:turn===1?g.x:turn===2?-g.y:-g.x;
      const n=Math.hypot(up,g.z);
      if(n>7&&n<12){
        const cold=!gravitySign;
        if(Math.abs(up)>1.5||cold)gravitySign=Math.sign(Math.abs(up)>1.5?up:g.z);
        tilt+=(g.z*gravitySign/n-tilt)*(cold?1:Math.min(1,dt*6));
      }
    }
    if(tilt&&source==='motion')yaw=yaw*Math.sqrt(Math.max(0,1-tilt*tilt))+z*tilt;
    const id=testing?trial:!scoped?'gyroHip':a.slot!==3?'gyroDot':a.zoom===1.25?'gyroScope125':a.zoom===7.25?'gyroScope725':'gyroScope35';
    const gain=dt*pref[id]*Math.PI/18000;
    const dx=quiet(yaw)*gain*(pref.gyroFlipX?1:-1);
    const dy=quiet(pitch)*gain*(pref.gyroFlipY?1:-1)*pref.gyroVertical/100;
    if(testing){
      const decay=Math.exp(-dt*5);
      tx=Math.max(-.42,Math.min(.42,tx*decay+dx*1.85));
      ty=Math.max(-.32,Math.min(.32,ty*decay+dy*4.7));
      dot.style.transform='translate3d('+tx*100+'%,'+ty*100+'%,0)';
    }else if(dx||dy)game.look(dx,dy);
  }
  function disconnect(){
    stop?.();stop=null;source='';cal=null;prevTime=prevTurn=-1;
    clearTimeout(warning);note.hidden=true;center();
  }
  function sync(){
    disconnect();buttons();
    if(!pref.gyroMode){status('选择开启方式，转动手机辅助瞄准。');return}
    if(asking||document.hidden||(!testing&&!game))return;
    if(!window.isSecureContext){problem('请在 HTTPS 游戏链接中使用陀螺仪。');return}
    if(!window.DeviceMotionEvent&&!window.DeviceOrientationEvent){
      problem('浏览器不支持运动感应，请用 Safari 或 Chrome 打开。');return;
    }
    status('正在检测感应数据…');
    stop=listenTouchGyro(sample,signal);
  }
  function denied(text){
    asking=false;pref.gyroMode=0;buttons();save();problem(text);
  }
  async function choose(mode){
    const token=++request;
    asking=false;disconnect();
    if(mode){
      const device=window.DeviceMotionEvent||window.DeviceOrientationEvent;
      if(!window.isSecureContext)return denied('请在 HTTPS 游戏链接中使用陀螺仪。');
      if(!device)return denied('当前浏览器不支持，请用 Safari 或 Chrome 打开。');
      // Request from the button's click itself. Never ask on load or in a timer.
      if(device?.requestPermission){
        asking=true;status('请允许访问运动与方向。');
        try{
          const result=await device.requestPermission();
          if(token!==request)return;
          if(result!=='granted')throw new Error('denied');
        }catch{
          if(token!==request)return;
          return denied('未获得运动权限，请允许后重试。');
        }
      }
    }
    asking=false;pref.gyroMode=mode;save();defaultScope();sync();
  }
  let requested=1;
  for(const b of modes)b.onclick=()=>{
    const n=+b.dataset.gyro;if(n)requested=n;choose(n);
  };
  for(const id of flips)$(id).onclick=()=>{pref[id]=1-pref[id];buttons();center();save()};
  retry.onclick=()=>choose(pref.gyroMode||requested);
  zero.onclick=()=>{
    if(source!=='motion')return;
    cal={x:0,y:0,z:0,n:0};center();status('请将手机静置 1 秒…');
  };
  panel.addEventListener('close',()=>{if(testing){testing=false;sync()}});
  document.addEventListener('visibilitychange',()=>{if(testing||game)sync()});
  return {
    scope,
    reset(){pref.gyroFlipX=pref.gyroFlipY=0;bx=by=bz=0;defaultScope();sync()},
    preview(on){testing=on;if(on)defaultScope();sync()},
    play(api){game=api;testing=false;sync()}
  };
}
