// Reusable game audio buffers. Web builds fetch recordings after game code.
function createSound() {
  const rate = 32000, tau = 2 * Math.PI, cache = new Map();
  let ctx, master, bus, effects, shots, air, airSource, lastHead, level = .8, running = false, foot = 0, iceIndex = 0;
  const strikes = ['iceFire','iceFire2','iceFire3'];
  const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
  const coefficient = hz => 1 - Math.exp(-tau * hz / rate);

  // The offline bundle embeds these Mandarin lines. Only the three fixed
  // identifiers can select audio, never a URL or text from a room packet.
  const voiceFiles = {
    reveal: 'assets/voice/reveal.mp3',
    evade: 'assets/voice/evade.mp3',
    spin: 'assets/voice/spin.mp3'
  };
  // Split the supplied KRM take into the report, elimination spin-up and
  // positional burst. A miss must never play the last two. While decoding or
  // if an audio codec is missing, the procedural cues below are a fallback.
  const turbineFiles = {
    scatter:'assets/turbine/scatter.mp3',
    medal:'assets/turbine/medal.mp3',
    rupture:'assets/turbine/rupture.mp3'
  };
  const recordings=globalThis.location?.protocol==='file:'?globalThis.localGameSounds:null;
  const loadClip=(id,url)=>fetch(recordings?.[id]||url,{cache:'force-cache',priority:'low'});
  async function prepareTurbine(id,url,context){
    try{
      const response=await loadClip(id,url);
      const clip=await context.decodeAudioData(await response.arrayBuffer());
      if(ctx===context&&clip.duration>0)cache.set(id,clip);
    }catch(_){}
  }
  const lines = new Map(), waiting = [];
  let speaker = null;
  async function prepareLine(id, url, context) {
    let buffer = null;
    try {
      const response=await loadClip(id,url);
      buffer = await context.decodeAudioData(await response.arrayBuffer());
    } catch (_) {
      // One unavailable clip must not stall the others or prevent a match.
    }
    if (ctx !== context) return;
    lines.set(id, buffer);
    nextLine();
  }
  // Give speech more room over gunfire without further reducing footsteps.
  function speechMix(active, time) {
    const now = ctx.currentTime;
    effects.gain.setTargetAtTime(active ? .54 : 1, now, time);
    shots.gain.setTargetAtTime(active ? .32 : 1, now, time);
  }
  function nextLine() {
    if (speaker || !ctx || !level || ctx.state === 'closed') return;
    while (waiting.length) {
      if (!lines.has(waiting[0])) return;
      const buffer = lines.get(waiting.shift());
      if (!buffer) continue;
      const source = ctx.createBufferSource();
      speaker = source;
      source.buffer = buffer;
      source.connect(bus);
      // Keep the voice centred and dip the background under it.
      speechMix(true, .018);
      source.onended = () => {
        if (source !== speaker) return;
        speaker = null;
        nextLine();
        if (!speaker) speechMix(false, .09);
      };
      source.start();
      return;
    }
  }
  function announce(id) {
    if (!Object.hasOwn(voiceFiles,id) || !level || waiting.length >= 24) return;
    if (ctx?.state !== 'running') unlock();
    if (!ctx) return;
    waiting.push(id);
    nextLine();
  }
  function clearVoices() {
    waiting.length = 0;
    if (!speaker) return;
    speaker.onended = null;
    speaker.stop();
    speaker = null;
    speechMix(false, .025);
  }

  // A seamless stereo bed: distant ventilation and two slow motor harmonics.
  function makeAir() {
    const n = rate * 4, fade = rate / 4;
    const buffer = ctx.createBuffer(2, n, rate);
    for (let c = 0; c < 2; c++) {
      const out = buffer.getChannelData(c);
      let low = 0, mid = 0, high = 0;
      const a = coefficient(48), b = coefficient(320), d = coefficient(2400);
      for (let i = 0; i < n + fade; i++) {
        const noise = Math.random() * 2 - 1, phase = i * tau / rate;
        low += a * (noise - low);
        mid += b * (noise - mid);
        high += d * (noise - high);
        const sample = (mid - low) * .071 + (high - mid) * .013
          + Math.sin(phase * 67 + c * .2) * (.008 + .002 * Math.sin(phase * .25))
          + Math.sin(phase * 134.25 + c * .7) * .003;
        if (i < n) out[i] = sample;
        else {
          const k = i - n;
          out[k] += (sample - out[k]) * (1 - k / fade);
        }
      }
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    air = ctx.createGain();
    air.gain.value = 0;
    source.connect(air).connect(effects);
    airSource = source;
  }

  // Prepare the mixer and first movement cues during loading. The ambient
  // loop starts only after a user gesture, with the saved volume applied.
  function prepare(silent = true) {
    try {
      if (!ctx || ctx.state === 'closed') {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        ctx = new Audio({latencyHint: 'interactive'});
        if (silent && ctx.state === 'running') ctx.suspend().catch(() => {});
        master = ctx.createGain();
        master.gain.value = level;
        bus = ctx.createDynamicsCompressor();
        bus.threshold.value = -8;
        bus.knee.value = 8;
        bus.ratio.value = 10;
        bus.attack.value = .002;
        bus.release.value = .115;
        bus.connect(master).connect(ctx.destination);
        effects = ctx.createGain();
        effects.connect(bus);
        shots = ctx.createGain();
        shots.connect(bus);
        lines.clear();
        for (const [id,url] of Object.entries(voiceFiles)) prepareLine(id,url,ctx);
        for (const [id,url] of Object.entries(turbineFiles)) prepareTurbine(id,url,ctx);
        prepareCues();makeAir();
        for (const id of ['start','step','step2','land']) if (!cache.has(id)) cache.set(id,render(id));
        ambient(running);
      }
    } catch (_) {
      ctx = air = airSource = null;
    }
  }
  function unlock() {
    try {
      prepare(false);
      if (!ctx) return;
      if (airSource) { airSource.start(); airSource = null; }
      if (ctx.state !== 'running') return ctx.resume().catch(() => {});
    } catch (_) {
      // Browsers without permission to play audio can still run the game.
      ctx = null;
    }
  }
  function volume(n) {
    if (Number.isFinite(n)) level = clamp(n, 0, 1);
    if (!level) clearVoices();
    if (ctx) master.gain.setTargetAtTime(level, ctx.currentTime, .012);
  }
  function ambient(on) {
    running = !!on;
    if (air && ctx) air.gain.setTargetAtTime(running ? 1 : 0, ctx.currentTime, running ? .19 : .046);
  }

  // Synthesize short cues between scene setup tasks. Each buffer can also
  // be created on demand when audio unlocks after the initial load.
  const pending=['enemy','hurt','fire','impact','glass','hit','kill','head','side','swap','magout','magin','ready','pickup','click','empty','slide','deep',...strikes,'iceKill','shatter','iceRing','icePass','iceRelease','iceLock','arcFire','scatter','pump','arcBolt','arcAim','arcDraw','arcCharge','arcKill','arcLift','breath','medal','rupture','insert','cloth','whirl','draw','swish','cycle','ward','wave','deflect','visor','crack','wind','rapid','heat','flare','char','pat','clear','scan','tagged'];
  // Sound synthesis is CPU work. Transfer PCM, never an AudioContext, and
  // keep the same synchronous path for a blocked worker or an early shot.
  let worker;
  function buildCues({data:{ids,rate}}){
    for(const id of ids){
      const channels=renderSamples(id,rate);
      if(channels)self.postMessage({id,channels},channels.map(c=>c.buffer));
    }
    self.postMessage(null);
  }
  function prepareCues(){
    if(!pending.length||worker||typeof Worker==='undefined')return;
    let url;
    try{
      const js=[renderSamples.toString(),'\nself.onmessage=',buildCues.toString()];
      url=URL.createObjectURL(new Blob(js,{type:'text/javascript'}));
      worker=new Worker(url);
      worker.onmessage=({data})=>{
        if(!data){pending.length=0;worker.terminate();worker=null;return}
        // Decoded recordings always take precedence over procedural clips.
        if(ctx&&!cache.has(data.id))cache.set(data.id,asBuffer(data.channels));
      };
      worker.onerror=event=>{event.preventDefault();worker?.terminate();worker=null};
      worker.postMessage({ids:pending,rate});
    }catch{worker?.terminate();worker=null}
    finally{if(url)URL.revokeObjectURL(url)}
  }
  function primeNext(){
    if(worker||!pending.length||!ctx||ctx.state==='closed')return;
    const id=pending.shift();
    if(!cache.has(id))cache.set(id,render(id));
  }
  function asBuffer(channels){
    if(!channels)return null;
    const buffer=ctx.createBuffer(channels.length,channels[0].length,rate);
    for(let i=0;i<channels.length;i++)buffer.getChannelData(i).set(channels[i]);
    return buffer;
  }
  function render(id){return asBuffer(renderSamples(id,rate))}
  // Decay times are in seconds to 1/e. Also runs in the standalone worker.
  function renderSamples(id,rate) {
    const tau=2*Math.PI,coefficient=hz=>1-Math.exp(-tau*hz/rate);
    const dry = new Float32Array(rate * 2);
    let end = 0, room = 0, gain = 1;
    function layer(delay, decay, amplitude, attack, sample) {
      const offset = Math.floor(delay * rate);
      const len = Math.min(dry.length - offset, Math.ceil((decay * 6.4 + attack) * rate));
      const fall = Math.exp(-1 / (rate * decay)), onset = Math.max(1, rate * attack);
      end = Math.max(end, offset + len);
      let env = amplitude;
      for (let i = 0; i < len; i++) {
        if (i > onset) env *= fall;
        dry[offset + i] += sample() * env * Math.min(i / onset, 1, (len - i) / 80);
      }
    }
    function tone(delay, start, finish, decay, amplitude, attack = .001) {
      const bend = Math.exp(-3.7 / (rate * decay));
      let phase = 0, freq = start;
      layer(delay, decay, amplitude, attack, () => {
        phase += tau * freq / rate;
        freq = finish + (freq - finish) * bend;
        return Math.sin(phase);
      });
    }
    function noise(delay, lo, hi, decay, amplitude, attack = .00045) {
      let slow = 0, fast = 0;
      const a = coefficient(lo), b = coefficient(hi);
      layer(delay, decay, amplitude, attack, () => {
        const x = Math.random() * 2 - 1;
        slow += a * (x - slow);
        fast += b * (x - fast);
        return fast - slow;
      });
    }
    function tick(t, pitch, amp) {
      noise(t, 1300, 9200, .009, amp);
      tone(t, pitch * 1.29, pitch, .014, amp * .29);
      tone(t + .001, pitch * 2.21, pitch * 2.16, .021, amp * .105);
    }
    function chime(t, hz, amp, decay = .12) {
      tone(t, hz * 1.012, hz, decay, amp, .004);
      tone(t, hz * 2, hz * 2.002, decay * .55, amp * .26, .002);
      tone(t, hz * 3.02, hz * 3.02, decay * .26, amp * .11, .002);
    }
    // Uneven vocal folds through three resonant bands. One deep call
    // opens upward and falls away as the jaw closes.
    function growl(t, duration, gain, pitch) {
      let phase=0,flutter=0,low=0,mid=0,n=0;
      const a=coefficient(165),b=coefficient(1790);
      const throat=[[340,104,1.37],[802,148,.91],[1390,216,.51]].map(([freq,bw,vol])=>{
        const r=Math.exp(-Math.PI*bw/rate);
        return {freq,vol,r,d:r*r,a:0,b:0,c:0};
      });
      layer(t,duration*.388,gain,duration*.124,()=>{
        const u=n++/(rate*duration),wind=2*Math.random()-1;
        low+=a*(wind-low);mid+=b*(wind-mid);
        flutter+=.028*(wind-flutter);
        const lift=Math.sin(Math.PI*Math.min(1,u*1.32));
        if((n&31)===1)for(const v of throat)v.c=2*v.r*Math.cos(tau*v.freq*(.82+.38*lift)/rate);
        phase+=tau*pitch/rate*(.72+.53*lift+.089*Math.sin(u*31)+.76*flutter);
        const pulse=Math.cos(phase),folds=pulse**8*(1+.73*pulse);
        const excitation=folds+.84*(mid-low)*(1+folds);
        let voice=.42*Math.sin(phase)+.27*Math.sin(phase*1.49)+.31*Math.sin(phase*2.015);
        for(const v of throat){
          const y=excitation*(1-v.r)+v.c*v.a-v.d*v.b;
          voice+=v.vol*(y-v.b);
          v.b=v.a;v.a=y;
        }
        const rasp=Math.sin(phase*3.97+2.8*Math.sin(phase*.433)+1.4*flutter);
        return (voice*1.12+.23*rasp+.68*(mid-low))*(.76+.26*Math.sin(phase*.31)+.124*Math.cos(phase*.49));
      });
    }
    function splinters(t, amount, strength) {
      for(let i=0;i<amount;i++){
        const d=t+i*.009+i*i*.00092+(i%3)*.0041, f=1910+(i*1747)%3580;
        const v=strength*(1-.7*i/amount);
        noise(d,1560,12400,.005+i*.00062,v*.8);
        tone(d,f*1.046,f,.022+i*.0018,.154*v,.00042);
        tone(d+.001,f*1.584,f*1.558,.011,.061*v,.0006);
      }
    }
    switch (id) {
      case 'fire': case 'side': case 'enemy': {
        const distant = id === 'enemy', short = id === 'side';
        const scale = short ? 1.45 : distant ? 1.16 : 1;
        room = distant ? .95 : short ? .47 : .74;
        gain = distant ? .41 : short ? .71 : .91;
        noise(0, 950, distant ? 3600 : 11500, .012 / scale, 1.42);
        noise(.002, 220, distant ? 1700 : 4800, .037 / scale, 1.1);
        noise(.004, 65, 620, .089 / scale, 1.43);
        noise(.035, 160, 1800, .102 / scale, .32, .019);
        tone(0, 340 * scale, 73 * scale, .037 / scale, .58);
        tone(.004, 106 * scale, 46 * scale, .071 / scale, .36, .005);
        tone(.008, 850 * scale, 260 * scale, .028, .115);
        if (!distant) {
          tick(.059 / scale, 1370, .28);
          tick(.094 / scale, 840, .22);
        }
        break;
      }
      // A sharp impulse against a slower sub-bass pulse, followed by
      // the two induction rails ringing down at slightly different speeds.
      case 'arcFire':
        room=.82;gain=.85;
        noise(0,1150,13300,.012,1.75);noise(.002,280,6400,.039,1.55);
        noise(.008,70,1100,.092,1.61);noise(.024,160,3700,.074,.71,.012);
        tone(.001,435,74,.045,.65);tone(.006,161,44,.121,.83,.003);
        tone(.012,86,40,.133,.32,.008);
        for(const n of [1,1.038]){
          tone(.007,2350*n,389*n,.058,.122,.001);
          tone(.036,652*n,146*n,.124,.094,.012);
        }
        noise(.069,120,1580,.235,.61,.039);noise(.195,440,5900,.13,.24,.038);
        noise(.208,68,500,.119,.68,.028);tone(.038,201,54,.088,.24,.006);
        tick(.117,438,.26);tick(.129,862,.18);
        break;
      case 'arcAim':
        room=.19;
        noise(0,340,7100,.03,.33,.009);
        tone(0,210,107,.033,.122);tone(.016,608,934,.03,.036);
        tick(.04,960,.35);tick(.064,2060,.17);
        break;
      case 'arcDraw': case 'arcBolt': {
        const bolt=id==='arcBolt',t=bolt?.212:.12;
        room=.36;
        tick(0,520,.49);noise(.008,450,6200,.058,.59,.009);
        tick(.043,1210,.32);tone(.032,399,136,.04,.19);
        noise(.062,640,4510,.043,.34,.026);
        tone(.075,259,524,.071,.062,.013);
        if(bolt){tick(.125,2690,.19);tick(.134,3280,.13)}
        noise(t,400,6400,.055,.68,.01);tick(t+.052,634,.68);
        if(bolt){tick(.016,2700,.32);noise(t+.063,120,2800,.04,.52)}
        tick(t+.066,905,.46);tone(t+.057,193,98,.046,.25);
        tone(t+.063,1830,1280,.065,.066);
        break;
      }
      case 'arcCharge':
        room=.56;
        noise(0,330,5400,.162,.4,.07);tick(.12,612,.49);
        for(const n of [1,1.045,1.5]){
          tone(.023,72*n,330*n,.257,.095,.15);
          tone(.25,545*n,1175*n,.14,.05,.052);
        }
        tick(.496,1074,.48);tone(.497,350,94,.11,.26);
        break;
      case 'arcKill':
        room=.28;
        tick(0,1340,.46);tone(.015,450,110,.076,.31);
        chime(.052,659.25,.18,.081);chime(.144,987.77,.146,.145);
        break;
      case 'arcLift':
        room=.73;
        noise(0,80,1150,.139,1.32);noise(.028,1600,11200,.1,.43,.021);
        tone(0,139,46,.126,.53);
        for(const n of [1,1.024])tone(.019,102*n,957*n,.159,.073,.059);
        for(let i=0;i<6;i++)noise(.023+i*i*.009,2100,12700,.009,.63);
        break;
      case 'iceFire': case 'iceFire2': case 'iceFire3': {
        // Keep a single sharp report per round, including all three burst
        // variations. The longer shower of ice (iceRing) plays on release.
        const k=id==='iceFire'?0:id==='iceFire2'?1:2, f=[1,.967,1.034][k];
        room=.38;gain=.93;
        // Firing pin, expanding gas, then a short compression wave. Move
        // the weight into the low mids so the crack survives small speakers.
        noise(0,1690,13600,.0035,1.57,.00009);
        noise(.00035,475,7550,.010,1.28,.00017);
        noise(.0016,107,2380,.026,1.37,.0004);
        tone(.0002,877*f,215,.0075,.36,.00016);
        tone(.0007,254*f,88,.023,.745,.0009);
        tone(.002,158,65+2*k,.029,.58,.0027);
        tone(.0026,392,156*f,.015,.213,.0005);
        // Closely spaced fractures strike the same pane. Short inharmonic
        // partials give a glass edge without borrowing the headshot chime.
        const split=.004+k*.00045;
        noise(split,2400,12700,.0065,.65,.00013);
        tone(split,3260*f,2170*f,.010,.145,.00023);
        tone(split+.001,4394*f,4221*f,.015,.084,.00021);
        tone(.009,2592*f,2520*f,.024,.124,.00029);
        tone(.0094,6250*f,6060*f,.011,.055,.00024);
        noise(.013,840,6600,.009,.52,.00032);
        tick(.016+k*.0012,1030*f,.40);
        noise(.024,190,2300,.016,.37,.0011);
        tick(.033+k*.0017,1920*f,.219);
        noise(.043,2700,11600,.009,.21,.00035);
        const fleck=[3188,3986,3471][k];
        tone(.022,1819*f,1782*f,.018,.107,.0005);
        tone(.029,fleck*1.021,fleck,.019,.086,.00031);
        tone(.030,fleck*1.59,fleck*1.58,.009,.046,.00039);
        tone(.043,3690*f,3570*f,.017,.059,.00023);
        break;
      }
      case 'iceRing':
        // A brittle snap followed by individual falling crystal fragments.
        room=.54;
        noise(0,2170,13000,.018,.51,.0004);
        noise(.009,4100,12600,.072,.204,.012);
        tone(.002,4680,2970,.022,.127);
        splinters(.004,7,.284);
        for(const [at,hz,level] of [[.016,2661,.079],[.037,3970,.074],[.064,3354,.061],
          [.095,4730,.037],[.123,2740,.029],[.158,4130,.022],[.238,3330,.016],[.28,2650,.009]]){
          tone(at,hz*1.018,hz,.038,level,.001);
          tone(at,hz*1.81,hz*1.773,.028,level*.58);
          noise(at,1810,10900,.006,level*1.68);
        }
        break;
      case 'iceRelease':
        room=.31;
        tick(0,1460,.181);tick(.059,1710,.24);
        noise(.026,500,3980,.028,.37,.026);
        tick(.143,696,.33);tone(.137,411,246,.032,.16);
        noise(.135,490,6900,.066,.53,.038);
        noise(.177,430,3120,.102,.516,.058);
        noise(.224,2130,9600,.078,.23,.063);
        splinters(.132,11,.29);
        splinters(.225,17,.231);
        for(let j=0;j<12;j++)tick(.275+j*.017+j*j*.0024,893+j*339,.229-j*.014);
        break;
      case 'iceLock':
        room=.22;
        noise(0,490,4600,.035,.68,.032);
        tick(.022,2080,.26);tick(.054,814,.37);
        tone(.021,377,121,.028,.32);
        noise(.045,462,3160,.022,1.38);
        noise(.067,1840,9100,.014,.47);
        tick(.093,680,.57);tone(.092,410,170,.016,.29);
        splinters(.092,5,.21);
        break;
      case 'iceKill':
        room=.34;
        tick(.002,2710,.36);tone(.008,246,67,.079,.27);
        chime(.029,1308,.106,.078);chime(.096,1962,.073,.116);
        splinters(.037,5,.24);
        break;
      case 'icePass':
        room=.57;
        // Wing downstroke, open jaws, breath striking the target.
        noise(0,101,1530,.107,1.19,.049);
        noise(.024,1120,8600,.082,.36,.053);
        tone(.014,162,54,.094,.35,.044);
        growl(.083,.49,.7,79);
        noise(.27,130,2340,.12,.7,.071);
        noise(.296,1930,11300,.103,.31,.084);
        tone(.375,279,72,.057,.47);
        splinters(.397,14,.32);
        for(let j=0;j<4;j++)tick(.537+j*.069,1951+j*442,.118+j*.027);
        break;
      case 'shatter':
        room=.54;
        noise(0,140,3600,.065,1.3);tone(.002,232,54,.081,.6);
        noise(.003,1400,13000,.083,.76);
        splinters(.002,16,.48);
        for(let i=0;i<11;i++){
          const t=.016+i*i*.0042,hz=1136+(i*2351)%3400;
          tick(t,hz,.32-i*.023);tone(t,hz*1.012,hz,.065,.092-i*.006);
          if(i%3===2)noise(t+.012,1000,6800,.02,.4-i*.026);
        }
        break;
      case 'breath':
        room=.64;
        noise(0,110,1390,.22,.55,.077);noise(.063,1670,6460,.172,.17,.159);
        growl(.026,.67,.94,78);growl(.332,.63,.84,61);
        noise(.41,540,5160,.122,.29,.065);
        splinters(.514,12,.31);
        break;
      case 'deep':
        room=.95;gain=.85;
        noise(0,630,13300,.016,1.1);noise(.004,180,4900,.063,1.23);
        noise(.008,60,560,.117,1.46);tone(.004,188,47,.112,.72,.003);
        noise(.094,80,1400,.21,.32,.018);noise(.214,190,2000,.179,.17,.025);
        break;
      case 'scatter':
        // Metallic snap, short pressure wave, then a bright exhaust tail
        // which winds down as the side jets change from violet to amber.
        room=.61;gain=.87;
        noise(0,920,14500,.014,1.46);noise(.003,175,6100,.046,1.65);
        noise(.006,59,620,.116,1.94);tone(.002,263,54,.087,.91,.0018);
        tone(.011,126,46,.089,.47,.007);tone(.012,507,124,.033,.3);
        noise(.022,155,1130,.086,1.16,.012);
        tone(.018,344,147,.061,.25,.006);
        tick(.024,820,.48);tone(.006,3120,1400,.031,.118);
        noise(.039,520,8400,.08,.46,.016);noise(.054,100,1770,.159,.47,.027);
        for(const m of [1,1.024,1.51]){
          tone(.029,1058*m,287*m,.196,.046,.024);
          tone(.086,1905*m,531*m,.115,.021,.041);
        }
        noise(.153,270,3800,.112,.24,.044);tick(.139,442,.19);
        break;
      case 'pump':
        room=.22;
        noise(0,440,4800,.06,.59,.023);tick(.086,780,.47);
        tick(.13,434,.45);tone(.116,212,154,.043,.21);
        tick(.152,2040,.26);tone(.158,3410,3234,.043,.053);
        noise(.202,570,6200,.066,.49,.023);tick(.346,650,.47);
        tick(.361,1040,.35);tone(.35,150,76,.056,.28);
        break;
      case 'medal':
        // The award is a single rising pair, clear of the head-hit triplet.
        room=.29;
        noise(.046,320,2760,.088,.37,.041);
        tone(.042,129,402,.135,.09,.047);
        tick(.087,2170,.32);chime(.093,1244.51,.141,.079);
        chime(.205,1864.66,.148,.102);chime(.211,2793.83,.036,.072);
        break;
      case 'rupture':
        // The second, smaller burst is anchored to the victim in world space.
        room=.25;gain=.67;
        noise(0,370,2560,.051,.68,.012);noise(.009,70,1120,.081,.75,.022);
        tone(.005,122,63,.051,.24,.025);
        noise(.038,2100,8700,.086,.21,.041);
        for(const [at,hz] of [[.012,726],[.031,1580],[.044,2870],[.078,435],[.104,1730],[.175,2531],[.228,954]]){
          tick(at,hz,.29-at*.64);
          tone(at,1.61*hz,1.55*hz,.029,.053);
        }
        break;
      case 'insert':
        tick(.001,1220,.27);noise(.002,440,3750,.034,.28);
        tick(.032,510,.35);tone(.026,190,105,.039,.16);
        break;
      case 'cloth':
        noise(.002,135,1030,.063,.24,.032);noise(.07,970,4700,.051,.09,.03);
        tick(.152,845,.083);
        break;
      case 'whirl':
        noise(.001,270,4800,.264,.18,.26);noise(.20,620,8600,.131,.11,.13);
        tone(0,117,465,.25,.063,.25);tone(.011,244,930,.22,.029,.33);
        tone(.35,459,160,.22,.042,.065);tick(.681,810,.098);
        break;
      case 'cycle':
        tick(.002,760,.29);noise(.034,750,4300,.047,.45,.02);
        tick(.159,480,.32);tick(.218,1300,.23);tone(.16,260,104,.049,.23);
        break;
      case 'ward':
        tone(0,288,765,.208,.35,.067);tone(.116,441,1176,.116,.21,.025);
        chime(.286,884,.12,.071);room=.28;break;
      case 'deflect':
        // Short, low steel plate with two inharmonic resonances.
        noise(0,520,5300,.011,.54);
        tone(.001,380,172,.045,.36);tone(.003,618,493,.052,.22);
        tone(.006,1056,941,.034,.13);room=.17;break;
      case 'visor':
        // One bright glass ping, separate from the three-note headshot cue.
        noise(0,2800,9300,.007,.39);
        tone(.001,2380,2340,.065,.21,.00055);tone(.001,3760,3640,.032,.10,.0005);
        tone(.009,1260,1170,.046,.14);room=.23;break;
      case 'crack':
        noise(0,1200,8700,.087,.65);tone(.012,1656,104,.119,.48);
        for(let i=0;i<6;i++)chime(.013+i*.025,2469-i*275,.09,.082);
        room=.51;break;
      case 'wave':
        tone(0,462,44,.135,.74);noise(.011,54,1020,.11,.51,.012);
        noise(.021,871,4500,.068,.36);room=.28;break;
      case 'wind':
        tone(0,76,730,.43,.28,.39);tone(.028,156,1470,.391,.18,.352);
        for(let j=0;j<7;j++)tick(.037+j*.122-j*j*.0042,393+j*52,.086);
        room=.19;break;
      case 'rapid':
        noise(.001,432,5000,.026,.73);tone(0,388,75,.057,.83);
        tone(.023,1706,768,.028,.16);room=.24;break;
      case 'heat':
        noise(0,1300,8100,.218,.34,.212);
        tone(.021,138,422,.33,.36,.21);
        tick(.039,809,.18);tick(.249,995,.16);
        room=.25;break;
      case 'flare':
        noise(0,60,710,.303,.71,.051);noise(0,426,5100,.328,.6,.035);
        for(let j=0;j<5;j++)noise(.12+j*.16,81,1360,.079,.37,.068);
        tone(.016,207,64,.236,.33);room=.12;break;
      case 'char':
        noise(0,60,1130,.17,.4,.011);noise(.033,1650,5850,.094,.24);break;
      case 'pat':
        noise(0,268,2480,.082,.49,.051);tone(.079,208,71,.043,.59);
        noise(.072,1050,6170,.096,.29);break;
      case 'clear':
        noise(0,1200,5820,.22,.41,.04);tone(.109,443,660,.108,.104);break;
      case 'scan':
        tone(0,288,1160,.38,.31,.04);chime(.18,1536,.17,.15);chime(.32,2304,.19,.08);
        noise(.032,370,1820,.15,.21,.09);room=.22;break;
      case 'tagged':
        tone(0,1066,587,.096,.28);tone(.149,1066,587,.117,.22);break;
      case 'swish':
        noise(.008,320,3500,.074,.64,.092);noise(.071,2000,8200,.049,.49,.051);
        tone(.045,710,230,.057,.073,.074);room=.31;break;
      case 'draw':
        noise(0,800,7100,.095,.43,.023);tick(.093,1770,.18);
        tone(.061,2480,2290,.14,.059,.012);tone(.063,3830,3620,.084,.038,.012);
        break;
      case 'click':
        tick(0, 1175, .13);
        tone(0, 835, 790, .022, .058);
        break;
      case 'start':
        noise(0, 210, 3500, .086, .22, .13);
        [294, 440, 587].forEach((f, i) => chime(i * .075, f, .105, .17));
        tone(.146, 135, 63, .16, .18);
        room = .46;
        break;
      case 'empty':
        tick(0, 1150, .31);
        tone(.018, 370, 215, .026, .081);
        break;
      case 'magout': case 'magin': case 'ready': case 'swap': {
        const k = id === 'magout' ? 0 : id === 'magin' ? 1 : id === 'ready' ? 2 : 3;
        const wait = [.083, .041, .112, .149][k];
        const pitch = [1030, 535, 1430, 790][k];
        noise(0, 240, 2350, .052, .21, wait * .82);
        tick(.002, pitch, .23);
        tick(wait, pitch * .82, k === 3 ? .19 : .39);
        tone(wait, 320, k === 1 ? 104 : 163, .038, .115);
        if (k < 3) tick(wait + .024, pitch * 1.5, .125);
        room = .24;
        break;
      }
      case 'slide':
        noise(0,86,550,.046,.66,.008);
        noise(.016,190,1900,.175,.51,.054);
        noise(.043,1500,4900,.124,.19,.071);
        noise(.164,280,1180,.105,.23,.092);
        room=.12;break;
      case 'step': case 'step2': case 'land': {
        const heavy = id === 'land';
        gain = heavy ? .86 : .46;
        noise(0, 90, 690, .036, .76);
        tone(0, id === 'step2' ? 146 : 168, heavy ? 49 : 69, .041, .185, .003);
        noise(.021, 530, 4600, .027, .184, .007);
        noise(.04, 130, 1380, .046, .27, .016);
        if (heavy) {
          tone(.062, 145, 60, .062, .11);
          noise(.058, 110, 2800, .064, .31);
        }
        room = .37;
        break;
      }
      case 'head':
        // Three short, glassy attacks. Keep the third decay above the
        // impact and the overall level below the compressor threshold.
        for (const [t,hz,amp] of [[0,1567.98,.21],[.086,1760,.154],[.175,2093,.142]]) {
          tone(t,hz*1.006,hz,t ? .054 : .039,amp,.0008);
          tone(t,hz*2.38,hz*2.37,.016,amp*.32,.0005);
          tone(t,hz*3.16,hz*3.16,.008,amp*.12,.0004);
          noise(t,2700,8400,.0038,.125);
        }
        tone(0,490,310,.026,.077);room=.12;
        break;
      case 'hit': case 'kill':
        tick(0, 1970, .49);
        tick(.022, 1620, .26);
        tone(0, 1150, 710, .039, .125);
        if (id === 'kill') {
          chime(.032, 988, .132, .068);
          chime(.095, 1480, .1, .12);
          tone(.05, 163, 92, .1, .14);
        }
        break;
      case 'hurt':
        noise(0, 65, 1230, .092, .72);
        tone(0, 193, 47, .105, .23);
        tone(.021, 246, 98, .098, .078);
        break;
      case 'pickup':
        chime(0, 740, .112);
        chime(.084, 1109, .101);
        break;
      case 'victory': case 'defeat': {
        const win = id === 'victory';
        const notes = win ? [294, 440, 587, 740, 880] : [294, 277, 220, 165];
        notes.forEach((hz, i) => {
          const t = i * (win ? .106 : .154);
          chime(t, hz, .106, .216);
          tone(t, hz / 4, hz / 4, .194, .1, .023);
        });
        noise(0, 200, 3100, .19, .21, .38);
        tone(.43, 112, win ? 73.5 : 41, .224, .148);
        room = .63;
        break;
      }
      case 'glass': {
        // A brittle snap, a shower of small pieces and the last few
        // glints landing on the sill. Shared for a whole volley.
        noise(0, 720, 10820, .028, .91);
        noise(.019, 2600, 12100, .079, .56);
        tone(0, 1490, 620, .019, .18);
        for (let i=0;i<26;i++) {
          const t=.006+.43*(i/26)**1.6, pitch=2090+Math.random()*4300;
          const level=(1-i*.026)*(.06+.075*Math.random());
          tick(t,pitch,level*1.32);
          tone(t,pitch,pitch*.984,.019+.028*Math.random(),level);
          tone(t,pitch*1.57,pitch*1.56,.023,level*.43);
        }
        room=.44;
        break;
      }
      case 'impact':
        noise(0, 670, 8000, .019, .37);
        tone(.002, 1450, 940, .031, .072);
        tone(.006, 2520, 2481, .064, .031);
        room = .52;
        break;
      default: return null;
    }
    const channels = Array.from({length:room ? 2 : 1},()=>new Float32Array(end + Math.ceil(room ? .196 * rate : 0)));
    for (let i = 0; i < end; i++) dry[i] = gain * Math.tanh(dry[i]);
    // Uneven left and right reflections give short transients a sense of space.
    for (let c = 0; c < channels.length; c++) {
      const channel = channels[c];
      channel.set(dry.subarray(0, end));
      if (!room) continue;
      const delays = c ? [17, 31, 57, 76, 121, 178] : [11, 39, 49, 84, 135, 192];
      delays.forEach((delay, i) => {
        let low = 0;
        const offset = Math.floor(delay * rate / 1000);
        const amplitude = room * [ .225, -.142, .109, .08, -.051, .028 ][i];
        for (let j = 0; j < end; j++) {
          low += .52 * (dry[j] - low);
          channel[j + offset] += low * amplitude;
        }
      });
    }
    return channels;
  }

  function play(id, v = 1, pan = 0, delay = 0) {
    if (!ctx || ctx.state === 'closed' || !(v > 0) || !level) return;
    if (id === 'step' && ++foot % 2 === 0) id = 'step2';
    const ice = id === 'iceFire';
    if (ice) { id = strikes[iceIndex]; iceIndex = (iceIndex+1)%strikes.length; }
    if (!cache.has(id)) {
      const buffer = render(id);
      if (!buffer) return;
      cache.set(id, buffer);
    }
    const src = ctx.createBufferSource(), amp = ctx.createGain();
    src.buffer = cache.get(id);
    if (/^(step2?|impact|glass|fire|side|enemy|land|hurt|rupture)$/.test(id)) {
      src.playbackRate.value = .955 + Math.random() * .09;
    }
    if(id==='scatter'||id==='arcFire'||ice)src.playbackRate.value=.988+Math.random()*.024;
    amp.gain.value = clamp(v, 0, 1.5);
    if (id === 'head') {
      // Replace the previous tail on quick repeats. A short fade avoids
      // both a click and multiple bells accumulating on a burst of replies.
      if (lastHead && lastHead.context === ctx)
        lastHead.gain.setTargetAtTime(0, ctx.currentTime, .003);
      lastHead = amp;
      src.onended = () => { if (lastHead === amp) lastHead = null; };
    }
    src.connect(amp);
    const output = ice || /^(fire|side|deep|arcFire|iceRing|scatter|enemy|rapid|flare)$/.test(id) ? shots : effects;
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = clamp(pan, -1, 1);
      amp.connect(p).connect(output);
    } else amp.connect(output);
    if (delay>0) src.start(ctx.currentTime+delay);
    else src.start();
  }

  return { prepare, primeNext, unlock, volume, ambient, play, announce, clearVoices };
}
