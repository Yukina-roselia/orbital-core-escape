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
    reveal: '../source/assets/voice/reveal.mp3?v=023d39b083611ceb',
    evade: '../source/assets/voice/evade.mp3?v=51a3a45f4dbf704a',
    spin: '../source/assets/voice/spin.mp3?v=c55066513c175b56'
  };
  // Split the supplied KRM take into the report, elimination spin-up and
  // positional burst. A miss must never play the last two. While decoding or
  // if an audio codec is missing, the procedural cues below are a fallback.
  const turbineFiles = {
    scatter:'../source/assets/turbine/scatter.mp3?v=d2740b19f0fb82ce',
    medal:'../source/assets/turbine/medal.mp3?v=17d7f9aebbb8a97b',
    rupture:'../source/assets/turbine/rupture.mp3?v=5968e65fde004e15'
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

;
'use strict';
// Coordinates are percentages of the playable rectangle, outside notches and
// home indicators. Layouts survive address bar changes, rotation and tablets.
function createTouchLayout($,saveStatus){
  const grid=$('padGrid'),surface=$('touchSurface'),editor=$('padEditor'),tools=$('padTools');
  const choice=$('padChoice'),size=$('padSize'),opacity=$('padAlpha'),hide=$('padHide'),help=$('padHelp');
  const profiles=Array.from($('padProfiles').children);
  const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
  const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
  // name, symbol, centre X/Y, width/height, opacity. A second fire button
  // stays independent from the right-thumb aim gesture.
  const specs={
    map:['小地图','mapIcon',6.9,14.2,82,95,97],
    menu:['设置','gear',97,6.9,39,39,100],
    health:['生命值','',10,93.8,139,31,94],
    stick:['移动摇杆','',15.6,68.2,107,107,75],
    run:['疾跑','padRun',15.6,43,42,42,78],
    leftFire:['左开火','padFire',7.2,39.5,54,54,68],
    left:['左探头','padLean',72.1,16.8,44,44,73],
    right:['右探头','padLean',79.2,16.8,44,44,73],
    aim:['开镜','padSight',92.9,29,54,54,89],
    fire:['右开火','padFire',85.6,55.5,72,72,89],
    jump:['跳跃 / 攀爬','padJump',95.1,56,49,49,86],
    crouch:['蹲下 / 滑铲','padCrouch',90.7,77.5,52,52,87],
    prone:['趴下','padProne',82.2,84.7,46,46,76],
    reload:['换弹','padLoad',74.9,84.7,46,46,88],
    mode:['射击模式 / 倍率','',67.8,92,58,37,87],
    use:['爬梯 / 滑索 / 扑火','padHand',70.4,62,48,48,90],
    shrink:['缩小','padShrink',26.8,57.8,43,43,82],
    grow:['巨化','padGrow',33.6,57.8,43,43,82],
    scan:['联机扫描','radarIcon',27,75.8,48,48,90],
    slot1:['M14','padM14',26.4,92,75,45,94],
    slot2:['P9','padP9',35.4,92,64,45,89],
    slot3:['折光刀','padBlade',43.2,92,51,45,89],
    slot4:['AWM','padAWM',50.7,92,64,45,89],
    slot5:['KRM','padKRM',59.4,92,72,45,89]
  };
  const ids=Object.keys(specs),nodes={},boxes={},key='orbital.mobile.layouts.v1';
  const slots=ids.filter(id=>id.startsWith('slot')),loadout=createGameLoadout();
  function defaults(i){
    const out={};
    for(const [id,[,,x,y,,,alpha]] of Object.entries(specs))out[id]={x,y,size:100,alpha,hidden:false};
    if(i>=1){
      out.map.x=27;out.map.y=14.4;
      Object.assign(out.leftFire,{x:9.3,y:18.4,size:132,alpha:89});
      Object.assign(out.fire,{x:87.7,y:52,size:83,alpha:62});
    }
    if(i===2){
      Object.assign(out.aim,{x:86.5,y:15.5,size:122});
      Object.assign(out.left,{x:76.2,y:36});
      Object.assign(out.right,{x:83,y:36});
      Object.assign(out.fire,{x:84.7,y:56,size:74});
      Object.assign(out.jump,{x:94,y:43});
      Object.assign(out.crouch,{x:93,y:65});
      Object.assign(out.prone,{x:88,y:84});
    }
    return out;
  }
  function restore(){
    let data;
    try{data=JSON.parse(localStorage.getItem(key))}catch{}
    const active=[0,1,2].includes(data?.active)?data.active:0;
    const layouts=[0,1,2].map(i=>{
      const layout=defaults(i);
      const old=data?.layouts?.[i],upgrade=old?.slot4&&!old.slot5;
      const stock=upgrade&&[35.4,44.4,52.2,59.7].every((x,k)=>{
        const b=old[slots[k]];return b?.x===x&&b.y===92&&b.size===100;
      });
      for(const id of ids){
        const prop=data?.layouts?.[i]?.[id];
        if(!prop)continue;
        for(const [field,lo,hi] of [['x',0,100],['y',0,100],['size',+size.min,+size.max],['alpha',+opacity.min,+opacity.max]]){
          if(Number.isFinite(prop[field]))layout[id][field]=clamp(prop[field],lo,hi);
        }
        layout[id].hidden=id!=='menu'&&prop.hidden===true;
        if(stock&&slots.includes(id))layout[id].x=specs[id][2];
        if(stock&&id==='scan'&&prop.x===27&&prop.y===82.5)layout.scan.y=specs.scan[3];
      }
      if(upgrade&&!stock){
        // A customized fourth slot or reload button can occupy the new slot.
        // Fit only the new key, in the same design units used by resize().
        const [, , , ,w,h]=specs.slot5;
        const free=(x,y)=>ids.every(id=>{
          const b=layout[id],s=b.size/100;
          return id==='slot5'||b.hidden||
            Math.abs(x-b.x)*8.2>=(w+specs[id][4]*s)/2+2||
            Math.abs(y-b.y)*3.7>=(h+specs[id][5]*s)/2+2;
        });
        search:for(const y of [92,76,60,44,28,12])for(const x of [59.4,49.4,39.4,29.4,69.4,79.4,89.4,19.4,9.4]){
          if(free(x,y)){Object.assign(layout.slot5,{x,y});break search}
        }
      }
      // Do not obscure a button in an existing custom layout.
      for(const id of ['shrink','grow'])if(old&&!old[id]){
        search:for(const y of [57.8,43,72,28,14])for(const x of [specs[id][2],40.4,47.2,60.8,67.6,26.8,33.6]){
          if(ids.every(k=>k===id||layout[k].hidden||
              Math.abs(x-layout[k].x)*8.2>=(47+specs[k][4]*layout[k].size/100)/2||
              Math.abs(y-layout[k].y)*3.7>=(47+specs[k][5]*layout[k].size/100)/2)){
            Object.assign(layout[id],{x,y});break search;
          }
        }
      }
      return layout;
    });
    return {active,layouts};
  }
  let saved=restore(),draft=null,selected='fire',drag=null,resetTimer=null;
  const active=()=>draft??saved;
  const props=id=>active().layouts[active().active][id];
  const meta={width:0,height:0,u:1,left:0,right:0,top:0,bottom:0,rotated:false};
  for(const id of ids){
    const [title,symbol]=specs[id],el=nodes[id]=document.createElement('button');
    el.className='pad-button';el.type='button';el.dataset.pad=id;
    if(id==='menu')el.id='padMenu';
    el.setAttribute('aria-label',title);
    el.innerHTML=symbol?icon(symbol):'';
    if(id==='stick')el.innerHTML='<i></i><b></b>';
    else if(id==='health')el.innerHTML='<span>✚</span><b>100</b><small>HP</small><i></i>';
    else if(id==='map')el.innerHTML+='<span>小地图</span>';
    else if(id==='mode')el.innerHTML='<span>全自动</span>';
    else if(slots.includes(id)){
      const gun=loadout[slots.indexOf(id)],label=gun.melee?'':gun.mag+'/'+gun.stock;
      el.classList.add('pad-slot');el.innerHTML+='<span>'+title+'</span><b>'+label+'</b>';
    }else if(['use','scan','shrink','grow'].includes(id))el.innerHTML+='<span>'+({use:'交互',scan:'扫描'}[id]||title)+'</span>';
    grid.append(el);choice.add(new Option(title,id));
  }
  function place(id){
    const {x,y,size,alpha,hidden}=props(id),el=nodes[id],m=meta;
    const [, , , ,w,h]=specs[id],scale=id==='menu'?clamp(m.u,37/39,54/39):m.u;
    const u=Math.min(scale*size/100,m.w/w,m.h/h);
    const width=Math.max(31,w*u),height=Math.max(id==='health'?23:31,h*u);
    const left=m.left+clamp(m.w*x/100-width/2,0,m.w-width);
    const top=m.top+clamp(m.h*y/100-height/2,0,m.h-height);
    const style=el.style;
    style.width=width+'px';style.height=height+'px';style.left=left+'px';style.top=top+'px';
    style.fontSize=clamp(12*u,9,22)+'px';
    style.setProperty('--opacity',alpha/100);
    el.classList.toggle('pad-hidden',hidden);
    boxes[id]={left,top,width,height,alpha:hidden?0:alpha/100};
  }
  function placeAll(){for(const id of ids)place(id)}
  function resize(){
    const m=meta,s=getComputedStyle($('padInsets'));
    const edge=['Top','Right','Bottom','Left'].map(side=>parseFloat(s['padding'+side])||0);
    m.rotated=innerHeight>innerWidth;
    m.width=Math.max(innerWidth,innerHeight);m.height=Math.min(innerWidth,innerHeight);
    if(m.rotated)edge.push(edge.shift());
    [m.top,m.right,m.bottom,m.left]=edge.map(n=>Math.max(4,n));
    m.w=m.width-m.left-m.right;m.h=m.height-m.top-m.bottom;
    m.u=clamp(Math.min(m.w/820,m.h/370),.68,1.48);
    document.documentElement.classList.toggle('pad-rotated',m.rotated);
    const css=document.documentElement.style;
    for(const k of ['width','height','left','right','top','bottom'])css.setProperty('--pad-'+k,m[k]+'px');
    css.setProperty('--pad-unit',m.u+'px');
    placeAll();
  }
  function point(e){
    return meta.rotated?{x:e.clientY,y:meta.height-e.clientX}:{x:e.clientX,y:e.clientY};
  }
  function resetQuestion(){
    clearTimeout(resetTimer);resetTimer=null;$('padReset').textContent='重置布局';
  }
  function mark(id){
    resetQuestion();
    selected=id;choice.value=id;
    for(const code of ids)nodes[code].classList.toggle('pad-picked',id===code);
    const p=props(id);hide.checked=p.hidden;hide.disabled=id==='menu';
    for(const slider of [size,opacity]){
      slider.value=slider===size?p.size:p.alpha;
      slider.nextElementSibling.value=slider.value+'%';
      slider.style.setProperty('--fill',100*(slider.value-slider.min)/(slider.max-slider.min)+'%');
    }
    help.textContent=id==='menu'?'拖动齿轮调整位置。设置键不能隐藏。':
      p.hidden?'已隐藏，取消勾选即可恢复。':'拖动按键调整位置，收起面板可编辑中央区域。';
  }
  // Make a control dropped under the top bar reachable on the next edit.
  // Use landscape coordinates here even when the editor is rotated.
  function uncover(id){
    const b=boxes[id],x=b.left+b.width/2;
    const overlap=Math.abs(x-meta.width/2)<(tools.offsetWidth+b.width)/2+4&&b.top<meta.top+tools.offsetHeight+36;
    tools.classList.toggle('aside',overlap);
    tools.classList.toggle('end',overlap&&x<meta.width/2);
  }
  function profile(i){
    draft.active=i;
    profiles.forEach((el,j)=>el.setAttribute('aria-pressed',i===j));
    placeAll();mark(selected);uncover('menu');
  }
  function change(){
    Object.assign(props(selected),{size:+size.value,alpha:+opacity.value,hidden:selected!=='menu'&&hide.checked});
    place(selected);mark(selected);
  }
  size.oninput=opacity.oninput=hide.onchange=change;
  choice.onchange=()=>{mark(choice.value);uncover(selected)};
  for(const el of profiles)el.onclick=()=>profile(+el.dataset.profile);
  $('padReset').onclick=()=>{
    if(!resetTimer){
      $('padReset').textContent='确认重置';
      help.textContent='再次点按恢复当前预设，其他布局不变。';
      resetTimer=setTimeout(()=>mark(selected),3000);return;
    }
    draft.layouts[draft.active]=defaults(draft.active);profile(draft.active);
  };
  function fold(value){
    tools.classList.toggle('folded',value);
    $('padFold').setAttribute('aria-expanded',!value);
    $('padFold').setAttribute('aria-label',value?'展开工具栏':'收起工具栏');
  }
  $('padFold').onclick=()=>fold(!tools.classList.contains('folded'));
  function grab(e){
    if(!draft||drag||e.button!==0)return;
    const el=e.target.closest('[data-pad]');if(!el)return;
    e.preventDefault();mark(el.dataset.pad);
    const {x,y}=point(e),box=boxes[selected];
    drag={x,y,id:e.pointerId,box};
    el.setPointerCapture(e.pointerId);
  }
  function move(e){
    if(!drag||e.pointerId!==drag.id)return;
    const p=point(e),{x,y,box}=drag,m=meta;
    const at=props(selected);
    at.x=100*clamp(box.left+box.width/2+p.x-x-m.left,box.width/2,m.w-box.width/2)/m.w;
    at.y=100*clamp(box.top+box.height/2+p.y-y-m.top,box.height/2,m.h-box.height/2)/m.h;
    tools.classList.add('dragging');place(selected);
  }
  function drop(e){
    if(!drag||(e&&e.pointerId!==drag.id))return;
    drag=null;tools.classList.remove('dragging');
    if(selected==='menu')uncover(selected);
  }
  const preview=$('padPreview');
  // A fast drag is entirely ours. Suppress the browser's inertial scroll
  // gesture so the next tap on the edit bar isn't consumed as a stop.
  preview.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
  preview.addEventListener('pointerdown',grab);
  preview.addEventListener('pointermove',move);
  for(const event of ['pointerup','pointercancel','lostpointercapture'])preview.addEventListener(event,drop);
  function edit(){
    if(editor.open)return;
    const name={core:'art',yard:'yardArt',duel:'duelArt'}[$('home').dataset.map];
    $('padBackdrop').src=$(name).src||$('still').src;
    draft=JSON.parse(JSON.stringify(saved));
    preview.append(grid);fold(false);
    grid.className='';
    for(const id of ids){
      const el=nodes[id];el.hidden=false;el.classList.remove('lit','pressed','running');
    }
    nodes.map.querySelector('span').textContent='小地图';
    nodes.use.querySelector('span').textContent='交互';
    nodes.scan.querySelector('span').textContent='扫描';
    for(const id of ['shrink','grow'])nodes[id].querySelector('span').textContent=specs[id][0];
    nodes.mode.querySelector('span').textContent='全自动';
    editor.showModal();resize();profile(draft.active);
  }
  function finish(commit){
    if(!draft)return;
    resetQuestion();drop();
    if(commit){
      saved=draft;
      try{localStorage.setItem(key,JSON.stringify(saved));saveStatus('已保存到本机')}
      catch{saveStatus('当前浏览器无法保存，仅本次有效')}
    }
    draft=null;
    surface.prepend(grid);placeAll();nodes[selected].classList.remove('pad-picked');
    editor.close();$('padBackdrop').removeAttribute('src');
  }
  $('padCancel').onclick=()=>finish(false);
  $('padSave').onclick=()=>finish(true);
  editor.oncancel=e=>{e.preventDefault();finish(false)};
  $('panel').addEventListener('close',()=>finish(false));
  return {nodes,boxes,meta,point,edit,resize,profile:()=>profiles[saved.active].textContent};
}

;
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

;
'use strict';
// Gate only real animation callbacks. A skipped callback must not advance
// the game clock or contribute to the count of completed world draws.
function createTouchFrames(meter){
  let target=120,enabled=false,next=0,lastTick=null,peak=60;
  let spanStart=0,intervals=0,seen90=0,seen120=0;
  let sampleStart=null,count=0;
  function reset(){
    next=intervals=count=0;
    lastTick=sampleStart=null;
    meter.hidden=true;
  }
  function configure(hz,show){
    if(target===hz&&enabled===!!show)return;
    target=hz;enabled=!!show;reset();
  }
  function due(now){
    if(lastTick!==null&&now<=lastTick)return false;
    // Average four *browser* intervals before limiting. A 60 Hz browser
    // should not lose detail chasing a 120 Hz tick it cannot deliver.
    if(lastTick===null)spanStart=now;
    else if(++intervals===4){
      const ms=(now-spanStart)/intervals;
      if(ms<12.5)seen90=now;
      if(ms<9.6)seen120=now;
      peak=seen120&&now-seen120<4000?120:seen90&&now-seen90<4000?90:60;
      spanStart=now;intervals=0;
    }
    lastTick=now;
    // Carry the fractional deadline across frames (e.g. 90 on 120 Hz).
    // Absorb one late callback without changing phase on every other
    // frame. Rebase after a stall instead of bursting on resume.
    const period=1000/target;
    if(now+1<next)return false;
    next=!next||now-next>2*period?now+period:Math.max(now,next+period);
    return true;
  }
  function drawn(now){
    if(!enabled)return;
    if(sampleStart===null){sampleStart=now;return}
    const elapsed=now-sampleStart;
    count++;
    if(elapsed<950)return;
    const text=Math.round(1000*count/elapsed)+' FPS';
    if(text!==meter.textContent)meter.textContent=text;
    meter.hidden=false;sampleStart=now;count=0;
  }
  return {configure,reset,due,drawn,
    get budget(){return 1/Math.min(peak,target)},
    get pixels(){return target===120?900000:target===90?1125000:1350000},
    get overlayDpr(){return target===120?1.25:target===90?1.375:1.5}
  };
}

;
'use strict';
function createTouchSettings($,panel){
  const key='orbital.mobile.input.v1';
  const basics={floating:0,autoRun:1,lean:1,dragFire:1,dragAim:1};
  const sensitivity={hip:100,dot:63,scope125:80,scope35:28,scope725:14,vertical:88,
    fireHip:100,fireDot:63,fireScope125:80,fireScope35:28,fireScope725:14,fireVertical:105};
  const gyroSensitivity={gyroHip:150,gyroDot:120,gyroScope125:120,gyroScope35:42,gyroScope725:20,gyroVertical:100};
  const values={...basics,sprint:50,...sensitivity,...gyroSensitivity,gyroMode:0,gyroFlipX:0,gyroFlipY:0};
  const minimum=k=>k==='sprint'?0:5;
  const limit=k=>k==='sprint'?100:Object.hasOwn(gyroSensitivity,k)&&k!=='gyroVertical'?400:240;
  const rows=[
    ['hip','不开镜'],['dot','红点 / 机瞄'],['scope125','1.25 倍据枪'],['scope35','3.5 倍镜'],['scope725','7.25 倍镜'],['vertical','垂直系数']
  ];
  const toggles=[
    ['floating','移动方式','固定摇杆','跟手摇杆','左半屏移动'],['autoRun','前推摇杆','保持走路','自动疾跑'],
    ['lean','探头方式','按住探头','点击探头'],['dragFire','右开火键转向','关闭','开启'],
    ['dragAim','开镜与探头键转向','关闭','开启']
  ];
  let stored=false;
  try{
    const data=JSON.parse(localStorage.getItem(key)||'{}');
    for(const k of Object.keys(values)){
      const n=data?.[k];if(!Number.isInteger(n))continue;
      const toggle=Object.hasOwn(basics,k)||k.startsWith('gyroFlip')||k==='gyroMode';
      const max=k==='gyroMode'||k==='floating'?2:1;
      if(toggle?n>=0&&n<=max:n>=minimum(k)&&n<=limit(k))values[k]=n;
    }
    stored=true;
  }catch{}
  const prefs=$('options'),nav=prefs.querySelector('.prefs-nav');
  $('keyPrefs').remove();
  $('sens').closest('label').hidden=true;
  $('settingsTitle').textContent='设置';
  $('generalPrefs').insertAdjacentHTML('afterbegin',
    '<label>目标帧率<select id="frameRate" aria-describedby="frameNote">'+
    '<option value="60">60 帧</option><option value="90">90 帧</option><option value="120">120 帧</option></select></label>'+
    '<label>显示实时帧率<select id="showFps"><option value="0">关闭</option><option value="1">开启</option></select></label>'+
    '<small id="frameNote">实际帧率取决于屏幕、浏览器和设备性能。帧率不稳时，可把渲染精度调为「流畅」。</small>');
  nav.innerHTML='<button id="touchTab" aria-controls="touchPrefs">操作</button>'+
    '<button id="sensTab" aria-controls="touchSens">灵敏度</button>'+
    '<button id="gyroTab" aria-controls="touchGyro">陀螺仪</button>'+
    '<button id="generalTab" aria-controls="generalPrefs">画面与声音</button>';
  prefs.insertAdjacentHTML('afterbegin','<span id="saveState" role="status"></span>');
  nav.insertAdjacentHTML('afterend',
    '<div id="touchPrefs"><button id="keysTab" aria-haspopup="dialog" aria-controls="padEditor">'+
    '<svg><use href="#target"/></svg><strong>自定义键位</strong><span id="padProfile"></span><svg><use href="#arrow"/></svg></button>'+
    '<div id="touchModes"></div></div>'+
    '<div id="touchSens" hidden><div class="sens-blocks"></div>'+
    '<div class="sens-tail"><span>拖动滑杆或点数字输入 5%–240%。垂直系数只影响上下视角。</span>'+
    '<button class="quiet" id="resetSens">重置灵敏度</button></div></div>'+
    '<div id="touchGyro" class="sens-blocks" hidden>'+
      '<section class="gyro-control">'+
        '<div id="gyroModes" role="group" aria-label="陀螺仪模式">'+
          '<button data-gyro="0">关闭</button><button data-gyro="1">仅开镜</button><button data-gyro="2">始终开启</button>'+
        '</div>'+
        '<div id="gyroPreview"><span id="gyroScope"></span><button id="gyroZero" hidden>静置校准</button>'+
          '<i id="gyroDot" aria-hidden="true"><svg><use href="#padSight"/></svg></i></div>'+
        '<div class="gyro-info"><span id="gyroState" role="status"></span><button id="gyroRetry" hidden>重新检测</button></div>'+
        '<div class="gyro-flips"><button id="gyroFlipX">水平反转</button><button id="gyroFlipY">垂直反转</button></div>'+
      '</section>'+
      '<section id="gyroRanges"><h3><svg><use href="#padSight"/></svg>陀螺仪灵敏度<button id="resetGyro">恢复默认</button></h3></section>'+
      '<div class="gyro-help">点选一档倍率试瞄，拖动滑杆或点数字调整。垂直系数只影响上下瞄准。</div>'+
    '</div>');
  const output=$('saveState');
  const layout=createTouchLayout($,status);
  function status(message){
    output.textContent=message;
    $('padProfile').textContent=layout.profile()+'布局';
  }
  function save(){
    try{localStorage.setItem(key,JSON.stringify(values));stored=true;status('已自动保存')}
    catch{stored=false;status('仅本次有效')}
  }
  const modes=$('touchModes'),sprintPrefs=document.createElement('div');
  sprintPrefs.id='sprintPrefs';
  sprintPrefs.innerHTML='<small id="sprintHint"></small>';
  function hint(){
    $('sprintHint').textContent=values.autoRun?'数值越高，触发冲刺所需的前推距离越短。':'选择「自动疾跑」后生效，手动疾跑键不受影响。';
  }
  for(const [id,title,...options] of toggles){
    const el=document.createElement('label');
    const pick=document.createElement('select');
    pick.id='touch-'+id;el.append(title,pick);
    options.forEach((text,i)=>pick.add(new Option(text,i)));
    pick.value=values[id];pick.onchange=()=>{values[id]=+pick.value;hint();save()};
    modes.append(el);
    if(id==='autoRun')modes.append(sprintPrefs,$('aimMode').closest('label'));
  }
  const gyro=createTouchGyro($,panel,values,layout.meta,save);
  function syncRange(k,input,typing=false){
    input.value=values[k];
    const field=input.nextElementSibling.firstElementChild;
    if(!typing)field.value=values[k];
    input.style.setProperty('--fill',(values[k]-input.min)*100/(input.max-input.min)+'%');
  }
  function range(id,label,title){
    const row=document.createElement('div'),min=minimum(id),max=limit(id);
    row.className='sens-line';
    row.innerHTML='<label for="padSens-'+id+'">'+label+'</label><input type="range" id="padSens-'+id+'" min="'+min+'" max="'+max+'" step="1" aria-label="'+title+'">'+
      '<span class="sens-value"><input id="padNum-'+id+'" type="text" inputmode="numeric" maxlength="3" autocomplete="off" enterkeyhint="done" aria-label="'+title+'百分比">%</span>';
    const input=row.querySelector('input'),field=row.querySelector('[inputmode]');
    syncRange(id,input);
    input.oninput=()=>{values[id]=+input.value;syncRange(id,input);save()};
    field.onfocus=()=>field.select();
    field.oninput=()=>{
      field.value=field.value.normalize('NFKC').replace(/\D/g,'');
      const n=+field.value;
      if(field.value!==''&&n>=min&&n<=max){values[id]=n;syncRange(id,input,true);save()}
    };
    field.onblur=()=>{
      if(field.value!=='')values[id]=Math.max(min,Math.min(max,+field.value));
      field.value=values[id];syncRange(id,input);save();
    };
    field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();field.blur()}};
    return row;
  }
  sprintPrefs.prepend(range('sprint','冲刺灵敏度','冲刺灵敏度'));hint();
  $('padSens-sprint').setAttribute('aria-describedby','sprintHint');
  for(const kind of ['','fire','gyro']){
    const motion=kind==='gyro',fire=kind==='fire';
    const section=motion?$('gyroRanges'):document.createElement('section');
    if(!motion)section.innerHTML='<h3><svg><use href="#'+(fire?'padFire':'padSight')+'"/></svg>'+(fire?'开火灵敏度':'镜头灵敏度')+'</h3>';
    for(const [key,label] of rows){
      const id=kind?kind+key[0].toUpperCase()+key.slice(1):key;
      const row=range(id,label,(motion?'陀螺仪':fire?'开火':'镜头')+label);
      if(motion&&key!=='vertical'){
        row.onpointerdown=row.onfocusin=row.oninput=()=>gyro.scope(id,label);
      }
      section.append(row);
    }
    if(!motion)$('touchSens').firstElementChild.append(section);
  }
  $('resetGyro').onclick=()=>{
    Object.assign(values,gyroSensitivity);
    for(const k of Object.keys(gyroSensitivity))syncRange(k,$('padSens-'+k));
    gyro.reset();save();
  };
  $('resetSens').onclick=()=>{
    Object.assign(values,sensitivity);
    for(const k of Object.keys(sensitivity))syncRange(k,$('padSens-'+k));
    save();
  };
  // The general settings share the game renderer and mixer. Their reset
  // does not erase touch preferences or change the current aiming mode.
  $('reset').textContent='恢复画面与声音';
  const tabs=[...nav.children];
  function select(active){
    for(const button of tabs){
      button.setAttribute('aria-pressed',active===button);
      $(button.getAttribute('aria-controls')).hidden=button!==active;
    }
    gyro.preview(active===$('gyroTab'));
    panel.scrollTop=0;prefs.scrollTop=0;
    status(stored?'自动保存到本机':'仅本次有效');
  }
  for(const button of tabs)button.onclick=()=>select(button);
  $('keysTab').onclick=layout.edit;
  function show(edit){
    select(tabs[0]);if(edit)layout.edit();
  }
  function guide(room,map,hard){
    const list=[
      ['移动与疾跑',['拖动移动摇杆','在摇杆附近滑动','在左半屏空白处滑动'][values.floating]],
      ['对局设置','点齿轮打开菜单，可在自定义键位中移动齿轮'],
      ['瞄准与压枪','在右侧空白处滑动'],
      ['陀螺仪瞄准','在设置中开启，转动手机微调准星'],
      ['开火 / 挥刀','点按或按住子弹键'],
      ['开镜与收镜',+$('aimMode').value?'点击准镜键切换':'按住准镜键，松开收镜'],
      ['左右探头',values.lean?'点按切换，再点收回':'按住探头键，松开收回'],
      ['蹲下 / 滑铲','点蹲下，疾跑时滑铲'],
      ['跳跃 / 翻越','靠近障碍点跳跃'],
      ['切换装备 / 检视','点底部武器键切换，再点当前武器检视'],
      ['KRM-262 霰弹枪','近距离散射，逐发装填，有弹时可开火打断换弹'],
      ['切换射击模式 / 倍率','点武器栏旁的模式键'],
      ['AWM 战术据枪','点倍率键选 1.25×，再点开镜键用镭射瞄准'],
      ['整张地图','点小地图展开，点 × 关闭']
    ];
    if(!map.arena)list.push(['黄梯 / 滑索 / 扑火','用出现的手掌键，途中再点换向']);
    if(room)list.push(['扫描','点雷达键显示其他玩家 4 秒']);
    $('guide').querySelector('p').textContent='横放手机操作，'+(values.autoRun?'前推摇杆自动疾跑，冲刺灵敏度越高，所需距离越短。':'移动时点跑步键疾跑。')+
      '设置中的「操作」可切换左半屏移动、调整冲刺灵敏度和按键布局。';
    $('guide').querySelector('.tip').textContent=room?'打开菜单时对局继续。轻点“联机说明”查看规则。':hard?'困难模式有 '+mission.count(map)+' 名守卫，随机刷新 '+mission.supplyCount(map)+' 个补给箱。每个最多回复 '+mission.supplyHp+' 血并补满弹药。阵亡后可观战，联机时打开菜单对局继续。':'绿色补给箱能恢复生命和备用弹药。轻点“人机说明”查看目标和兵种。';
    $('bindings').replaceChildren();
    for(const [name,desc] of list){
      const row=document.createElement('div'),text=document.createElement('span');
      row.textContent=name;text.textContent=desc;row.append(text);$('bindings').append(row);
    }
  }
  show(false);
  return {values,layout,show,guide,gyro};
}

;
'use strict';
function createControls($,panel){
  const {layout,values:pref,guide,show,gyro}=createTouchSettings($,panel);
  const frames=createTouchFrames($('padFPS'));
  const {nodes,boxes,meta:m,point}=layout,surface=$('touchSurface'),grid=$('padGrid');
  const fingers=new Map(),held=new Set();
  const titles={KeyO:'缩小',KeyP:'巨化',KeyF:'交互',KeyG:'扫描',Space:'跳跃',Tab:'小地图',KeyR:'换弹键',KeyV:'倍率键',KeyC:'模式键',KeyQ:'左探头',KeyE:'右探头'};
  const label=id=>titles[id]||id;
  const action=raw=>raw==='ShiftRight'?'ShiftLeft':raw==='ControlRight'?'ControlLeft':raw;
  function press(raw){
    const id=action(raw);
    if(held.has(id))return;
    held.add(id);return id;
  }
  function release(raw){const id=action(raw);if(held.delete(id))return id}
  const knob=nodes.stick.querySelector('b'),buttons=Object.keys(nodes).filter(id=>id.startsWith('slot'));
  const captions={},numbers={};
  for(const [key,el] of Object.entries(nodes)){
    captions[key]=el.querySelector('span');
    numbers[key]=el.querySelector('b');
  }
  const updateText=(el,value)=>{const s=String(value);if(el.textContent!==s)el.textContent=s};
  const visible=(el,on)=>{if(el.hidden===!!on)el.hidden=!on};
  const lights={};
  function lit(key,on){
    if(lights[key]!==!!on)nodes[key].classList.toggle('lit',lights[key]=!!on);
  }
  const nav=$('padMapNav'),floors=[...nav.querySelectorAll('[data-level]')];
  const score=$('padScore'),net=$('padMeta'),feed=$('padFeed'),status=$('padStatus');
  let api,active=false,x=0,z=0,run=false,cruise=false,stick=null,fireCount=0,scoreStyle='';
  let swipe=null,lean=null;
  const hpTitle=nodes.health.querySelector('small');
  function stopStick(){
    x=z=0;run=cruise=false;stick=null;
    knob.style.transform=nodes.stick.style.transform='';
    nodes.stick.classList.remove('running','pressed');
  }
  function clear(){
    held.clear();fingers.clear();stopStick();fireCount=0;lean=swipe=null;
    for(const el of Object.values(nodes))el.classList.remove('pressed');
  }
  function axis(id){
    if(id==='KeyW')return Math.max(0,cruise?1:z);
    if(id==='KeyS')return Math.max(0,-z);
    if(id==='KeyA')return Math.max(0,-x);
    if(id==='KeyD')return Math.max(0,x);
    if(id==='ShiftLeft')return run||cruise?1:0;
    return 0;
  }
  function resize(){
    const w=Math.max(innerWidth,innerHeight),h=Math.min(innerWidth,innerHeight);
    if(active&&(w!==m.width||h!==m.height||m.rotated!==(innerHeight>innerWidth)))api.reset();
    layout.resize();
  }
  function setActive(value){
    active=value;surface.hidden=!value;
    frames.reset();
    surface.classList.toggle('half-move',pref.floating===2);
    if(value){resize();grid.classList.remove('dead')}
    gyro.play(value?api:null);
  }
  function joystick(pt){
    const dx=pt.x-stick.cx,dy=pt.y-stick.cy,dist=Math.hypot(dx,dy);
    // Enlarging the hit target should not lengthen a thumb stroke.
    const rim=boxes.stick.width*.37,radius=Math.min(rim,34*m.u);
    const k=Math.min(dist,rim)/(dist||1),forward=-dy/(dist||1);
    const force=Math.max(0,Math.min(1,(dist/radius-.05)/.95));
    // At 50% keep the original start/release distances. Move both
    // thresholds together, with a gap to avoid flicker when holding still.
    const threshold=radius*(1.17+(50-pref.sprint)*.0114);
    const auto=pref.autoRun&&forward>.73&&dist>threshold*(run ? .97/1.17 : 1);
    if(forward*force<.35)stick.manualRun=false;
    run=!!(stick.manualRun||auto);
    const strength=auto&&threshold<radius?1:force;
    x=dx/(dist||1)*strength;z=forward*strength;
    stick.dx=dx*k;stick.dy=dy*k;stick.moved=true;
  }
  function beginStick(e,pt){
    if(stick)return;
    cruise=false;
    const b=boxes.stick,cx=b.left+b.width/2,cy=b.top+b.height/2;
    stick={id:e.pointerId,cx,cy};
    if(pref.floating){
      // The initial contact is neutral even if the thumb starts at an edge.
      stick.cx=pref.floating===2?pt.x:Math.max(m.left+b.width*.34,Math.min(m.width-m.right-b.width*.34,pt.x));
      stick.cy=pref.floating===2?pt.y:Math.max(m.top+b.height*.34,Math.min(m.height-m.bottom-b.height*.34,pt.y));
      nodes.stick.style.transform='translate('+(stick.cx-cx)+'px,'+(stick.cy-cy)+'px)';
    }
    nodes.stick.classList.add('pressed');joystick(pt);
  }
  function look(dx,dy){
    const a=api.state(),scoped=api.aim()||a.ads>.62;
    const scope=!scoped?'hip':a.slot!==3?'dot':a.zoom===1.25?'scope125':a.zoom===7.25?'scope725':'scope35';
    const fire=fireCount>0;
    const value=pref[fire?'fire'+scope[0].toUpperCase()+scope.slice(1):scope];
    const k=Math.PI*2*value/(100*m.width);
    api.look(dx*k,dy*k*pref[fire?'fireVertical':'vertical']/100);
  }
  function tap(code){api.press(code);api.release(code)}
  function switchLean(code){
    if(lean)api.release(lean);
    if(code===lean){lean=null;return}
    lean=code;api.press(code);
  }
  function stopCrouch(){if(held.has('ControlLeft'))api.release('ControlLeft')}
  function command(f,a){
    switch(f.key){
      case 'fire':case 'leftFire':
        if(!a.weapons[a.slot].pump&&!a.weapons[a.slot].optic)cruise=false;
        if(++fireCount===1)api.press('Mouse0');
        f.turn=f.key==='fire'&&pref.dragFire;
        break;
      case 'aim':
        cruise=false;api.press('Mouse2');f.turn=pref.dragAim;break;
      case 'left':case 'right': {
        const code=f.key==='left'?'KeyQ':'KeyE';
        if(pref.lean)switchLean(code);
        else{f.release=code;api.press(code)}
        f.turn=pref.dragAim;break;
      }
      case 'run':
        if(cruise){cruise=false;return}
        if(a.p.prone)tap('KeyZ');stopCrouch();
        if(api.aim()&&api.options().aimMode)tap('Mouse2');
        if(stick){
          run=stick.manualRun=!stick.manualRun;
          nodes.stick.classList.toggle('running',run);
        }else cruise=true;
        break;
      case 'crouch':
        if(held.has('ControlLeft'))stopCrouch();
        else{
          api.press('ControlLeft');
          if(a.p.slide)stopCrouch();
        }
        cruise=false;
        break;
      case 'prone':stopCrouch();cruise=false;tap('KeyZ');break;
      case 'jump':
        if(a.p.prone){tap('KeyZ');break}
        if(held.has('ControlLeft')){stopCrouch();break}
        tap('Space');break;
      case 'use':cruise=false;tap('KeyF');break;
      case 'scan':tap('KeyG');break;
      case 'shrink':tap('KeyO');break;
      case 'grow':tap('KeyP');break;
      case 'reload':tap('KeyR');break;
      case 'mode':tap((a.swapT?a.newSlot:a.slot)===3?'KeyV':'KeyC');break;
      case 'look':f.turn=true;break;
      default:if(buttons.includes(f.key)){
        const slot=buttons.indexOf(f.key);
        tap(slot===(a.swapT?a.newSlot:a.slot)?'KeyY':'Digit'+(slot+1));
      }
    }
  }
  function start(e){
    if(!active||e.button!==0||fingers.has(e.pointerId))return;
    e.preventDefault();
    const a=api.state(),target=e.target.closest('button');
    if(target===nodes.menu){api.pause();return}
    if(a.bigMap){
      if(target?.dataset.level)tap('Digit'+target.dataset.level);
      else if(target===$('padCloseMap'))api.release('Tab');
      return;
    }
    let key=target?.dataset.pad;
    if(key==='map'){api.reset();api.press('Tab');return}
    if(a.hp<=0||a.complete)return;
    const pt=point(e);
    // Only choose a role on contact. Crossing the centre with either thumb
    // must not switch roles, and action buttons always win over free space.
    if(pref.floating===2&&(!key||key==='health'||key==='stick')){
      key=pt.x<m.width/2?'stick':'look';
    }else if(!key||key==='health'){
      const home=boxes.stick;
      const side=home.left+home.width/2<m.width/2?pt.x<m.width*.41:pt.x>m.width*.59;
      key=pref.floating&&side&&pt.y>m.height*.28&&!stick&&!nodes.stick.classList.contains('pad-hidden')?'stick':'look';
    }
    if(key==='look'&&swipe!==null||key==='stick'&&stick)return;
    for(const active of fingers.values())if(active.key===key)return;
    const f={key,x:pt.x,y:pt.y,time:e.timeStamp};
    fingers.set(e.pointerId,f);
    try{surface.setPointerCapture(e.pointerId)}catch{}
    if(key==='stick'){beginStick(e,pt);return}
    if(key==='look')swipe=e.pointerId;
    else nodes[key].classList.add('pressed');
    command(f,a);
  }
  function sample(f,e,now){
    const dt=e.timeStamp-f.time;
    if(!(dt>=0)||dt===0&&f.raw&&e.type==='pointermove')return;
    const pt=point(e);
    if(!Number.isFinite(pt.x+pt.y))return;
    f.time=e.timeStamp;f.raw=e.type==='pointerrawupdate';
    if(pt.x===f.x&&pt.y===f.y)return;
    if(stick?.id===e.pointerId)joystick(pt);
    else if(f.turn){
      // A cancelled contact can report the screen origin on lift. A
      // discontinuity or a backlog must rebase the finger, not spin aim.
      const dx=pt.x-f.x,dy=pt.y-f.y;
      if(now-f.time<150&&Math.max(Math.abs(dx),Math.abs(dy))<m.width*(dt<12 ? .21 : .36)&&
         !(e.type==='pointerup'&&e.clientX===0&&e.clientY===0))look(dx,dy);
    }
    f.x=pt.x;f.y=pt.y;
  }
  function move(e){
    const f=fingers.get(e.pointerId);if(!active||!f||e.timeStamp<f.time)return;
    // Retain fast swipes during slow frames. A second frame-aligned event
    // must never replay the raw samples that have already been integrated.
    const now=performance.now(),batch=f.turn&&e.type!=='pointerup'&&e.getCoalescedEvents?.();
    if(batch?.length>1){
      for(const part of batch)sample(f,part,now);
    }else sample(f,e,now);
  }
  function end(e){
    if(e.type==='lostpointercapture'&&e.target!==surface)return;
    const f=fingers.get(e.pointerId);if(!f)return;
    if(e.type==='pointerup'&&f.turn)move(e);
    fingers.delete(e.pointerId);
    nodes[f.key]?.classList.remove('pressed');
    if(stick?.id===e.pointerId)stopStick();
    if(swipe===e.pointerId)swipe=null;
    if((f.key==='fire'||f.key==='leftFire')&&--fireCount===0)api.release('Mouse0');
    if(f.key==='aim')api.release('Mouse2');
    if(f.release)api.release(f.release);
  }
  surface.addEventListener('pointerdown',start);
  if('onpointerrawupdate' in window)surface.addEventListener('pointerrawupdate',move,{passive:true});
  surface.addEventListener('pointermove',move,{passive:true});
  for(const kind of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(kind,end);
  // Gesture capture is scoped to gameplay. Dialog scrolling and range inputs
  // keep native behaviour, even if the user has disabled fullscreen.
  for(const el of [surface,$('padEditor')])el.addEventListener('contextmenu',e=>e.preventDefault());
  surface.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
  const clock=s=>Math.floor(s/60).toString().padStart(2,'0')+':'+Math.floor(s%60).toString().padStart(2,'0');
  function scoreboard(a,v){
    const style=v?'team':'solo';
    if(scoreStyle!==style){
      scoreStyle=style;score.className=style;
      score.innerHTML=v?'<b></b><span></span><b></b>':'<span>清除守卫</span><b></b><small></small>';
    }
    const [left,mid,right]=score.children;
    const link=(v||a.party)?.network;
    const path=link?.mode==='relay'?'中继':link?.mode==='mixed'?'混合':link?.mode==='direct'?'直连':'测速';
    const timing=link?.ms!=null?' · '+path+' '+Math.round(link.ms)+' ms':'';
    if(v){
      updateText(left,v.scores[0]);updateText(right,v.scores[1]);updateText(mid,clock(Math.ceil(v.remaining)));
      updateText(net,(v.team?'蓝队':'橙队')+(v.bigHead?' · 大头 ×'+Number(a.headScale.toFixed(2)):' · '+v.kills+' 击败')+timing);
      net.classList.toggle('blue',!!v.team);
    }else{
      updateText(left,a.party?'困难合作':a.hard?'困难清剿':'清除守卫');
      updateText(mid,a.kills+' / '+a.bots.length);updateText(right,clock(a.missionTime??a.t));
      if(a.party){
        updateText(net,'小队 '+a.party.players.filter(q=>q.hp).length+' / '+a.party.players.length+' 存活 · '+a.party.kills+' 击败'+timing);
        net.classList.add('blue');
      }
    }
    visible(net,v||a.party);visible(feed,a.feed>0);
    if(a.feed>0)updateText(feed,a.feedText);
  }
  function update(a,here,floor){
    if(!active)return;
    const {p,pvp:v}=a;
    if(stick?.moved){
      knob.style.transform='translate3d('+stick.dx+'px,'+stick.dy+'px,0)';
      nodes.stick.classList.toggle('running',run);
      stick.moved=false;
    }
    visible(grid,!a.bigMap);visible(status,!a.bigMap);visible(nav,a.bigMap);
    if(a.bigMap){
      for(const b of floors){
        visible(b,!api.level().arena);
        b.classList.toggle('lit',+b.dataset.level===(a.mapFloor||floor));
      }
      return;
    }
    scoreboard(a,v);
    grid.classList.toggle('dead',a.hp<=0);
    updateText(captions.map,here);
    const fraction=Math.max(0,a.hp/(a.maxHp||100));
    if(numbers.health.textContent!==String(Math.ceil(a.hp))||nodes.health.dataset.max!==String(a.maxHp||100)){
      nodes.health.style.setProperty('--hp',100*fraction+'%');
      nodes.health.dataset.max=a.maxHp||100;
      nodes.health.classList.toggle('low',fraction<.35);updateText(numbers.health,Math.ceil(a.hp));
    }
    updateText(hpTitle,v?.shield>0?'保护 '+Math.ceil(v.shield)+'s':p.slide?'滑铲':p.prone?'卧倒':p.low>.6?'蹲伏':v?.bigHead?'/ '+a.maxHp:'HP');
    lit('aim',api.aim());lit('run',a.sprint>.5||cruise);
    lit('left',held.has('KeyQ'));lit('right',held.has('KeyE'));
    lit('crouch',held.has('ControlLeft')||!!p.slide);lit('prone',p.prone);lit('jump',a.mantleHint);
    const gun=a.weapons[a.slot];
    visible(nodes.aim,!gun.melee);visible(nodes.mode,!gun.melee&&!gun.pump);visible(nodes.reload,!gun.melee);
    lit('reload',a.reload>=0||!gun.mag&&gun.stock>0);
    updateText(captions.mode,gun.optic?a.zoom+'×':gun.auto?'全自动':'单点');
    lit('mode',gun.optic&&a.zoom===1.25);
    for(let i=0;i<buttons.length;i++){
      const k=buttons[i],g=a.weapons[i];
      lit(k,i===(a.swapT?a.newSlot:a.slot));
      if(!g.melee)updateText(numbers[k],g.mag+'/'+g.stock);
    }
    const remaining=Math.ceil(formTime(a));
    for(const id of ['shrink','grow']){
      const form=id==='shrink'?-1:1,on=a.form===form,cd=Math.ceil(formWait(a,form));
      lit(id,on);
      updateText(captions[id],on?Math.max(1,remaining)+'s':cd>0?cd+'s':id==='shrink'?'缩小':'巨化');
    }
    visible(nodes.scan,!!v);
    if(v){
      lit('scan',v.scans>0||v.reveal>0);
      updateText(captions.scan,v.reveal>0?'扫描中':v.scans?'×'+v.scans:Math.ceil(v.chargeIn)+'s');
    }
    const level=api.level(),riding=p.climb||p.ride;
    let use='';
    if(a.burn)use=a.douse?'扑火中':'扑火';
    else if(riding)use='换向';
    else if(!level.arena){
      if(level.lab.ladder.near(p)||level.east.machine?.near(p))use='爬梯';
      else if(level.extra.nearRope(p))use='滑索';
      else if(level.devices?.near(p.x,p.y,p.z))use='刷卡';
    }
    visible(nodes.use,!!use);
    if(use){updateText(captions.use,use);lit('use',true)}
  }
  const touch={
    attach(game){api=game;resize();if(!document.documentElement.requestFullscreen)$('full').hidden=true},
    get width(){return m.width},get height(){return m.height},get mapBox(){return boxes.map},
    get mapEdge(){return Math.max(m.left,m.right)+56},get top(){return m.top},
    // CSS score strip + optional team and kill rows, without reading layout
    // from the DOM while the canvas is being painted.
    statusBottom(team,showFeed){
      const em=Math.min(17,Math.max(11,12*m.u));
      return m.top+5+2.36*em+(Number(!!team)+Number(!!showFeed))*(3+1.84*.94*em);
    },
    guide,resize,setActive,axis,update,frames
  };
  resize();
  return {touch,show,label,slots:n=>buttons.slice(0,n).join(' / '),press,release,clear};
}

;
'use strict';
(()=>{
const $=id=>document.getElementById(id),view=$('view'),panel=$('panel'),audio=createSound();
const controls=createControls($,panel),key=controls.label;
const touch=controls.touch;
const width=()=>touch?.width??innerWidth,height=()=>touch?.height??innerHeight;
const prefsKey=touch?'orbital.mobile.game.v1':'orbital.executive.v2';
const actionPopups=createActionPopups($('actionPopups'));
let L=createLayout(false),hud=createHUD($('hud'),L,key,touch);
const worlds={
 core:{L,hud},
 yard:{L:createYardLayout(),build:yardSections},
 duel:{L:createDuelLayout(),build:duelSections}
};
const records={core:0,yard:0,duel:0};
let selected=lobbyScreen.selected,hardPicked=false,roomMode=false;
let fullCore,coreInterior,activeWorld;
// A room uses the full layout even if the guest last played a normal solo round.
function worldFor(id=selected,full=hardPicked||roomMode){
 if(id==='core'&&full)return fullCore??={L:createLayout(true)};
 return worlds[id];
}
const T=THREE,TAU=Math.PI*2,sin=Math.sin,cos=Math.cos,hypot=Math.hypot,rand=Math.random;
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(n,b)),ease=(v,to,k,dt)=>v+(to-v)*(1-Math.exp(-dt*k));
const defaults={volume:68,sens:95,fov:touch?62:71,quality:1,aimMode:touch?1:0,skin:2,awmSkin:1};
if(touch)Object.assign(defaults,{frameRate:120,showFps:1});
const ids=Object.keys(defaults);
let settings={...defaults},best=0,coreBest=0,officeBest=0,unmute=68,notifyTimer;
try{
 const data=JSON.parse(localStorage.getItem(prefsKey)||'{}');
 for(let id of ids){
   const el=$(id),v=data[id];
   if(!Number.isFinite(v))continue;
   if(el.options&&!Array.from(el.options).some(opt=>+opt.value===v))continue;
   settings[id]=el.options?v:clamp(v,+el.min,+el.max);
 }
 officeBest=Number(data.best)||0;
 coreBest=Number(data.coreBest)||0;
 records.core=Number(data.sectorBest)||0;records.yard=Number(data.yardBest)||0;records.duel=Number(data.duelBest)||0;
}catch{}
function persist(){try{localStorage.setItem(prefsKey,JSON.stringify({...settings,best:officeBest,coreBest,sectorBest:records.core,yardBest:records.yard,duelBest:records.duel}))}catch{}}
function message(s){$('notice').textContent=s;$('notice').hidden=false;clearTimeout(notifyTimer);notifyTimer=setTimeout(()=>$('notice').hidden=true,3400)}
function icon(id,href,label){
 let el=$(id);el.title=label;el.setAttribute('aria-label',label);el.querySelector('use').setAttribute('href','#'+href);
}
// Preserve old saves (vertical degrees). Apply the extra 10% in horizontal
// angle space and convert back for Three.js without stretching the image.
function horizontalFov(vertical,aspect){
 const h=2*Math.atan(Math.tan(vertical*Math.PI/360)*aspect);
 return Math.min(h*1.1,(h+Math.PI)/2);
}
function syncFov(){
 const value=Math.round(horizontalFov(settings.fov,width()/height())*180/Math.PI)+'°';
 $('fov').nextElementSibling.textContent=value;
 $('fov').setAttribute('aria-valuetext',value);
}
function sync(){
 touch?.frames.configure(settings.frameRate,settings.showFps);
 for(let id of ids){
   const input=$(id);input.value=settings[id];
   if(input.type==='range')input.style.setProperty('--fill',((settings[id]-input.min)/(input.max-input.min))*100+'%');
   if(input.type==='range'&&id!=='fov')input.nextElementSibling.textContent=settings[id]+'%';
 }
 syncFov();
 audio.volume(settings.volume/100);icon('mute',settings.volume?'soundOn':'soundOff',settings.volume?'静音':'打开声音');
 $('record').hidden=!best||hardPicked;
 $('best').textContent=best?hud.clock(best):'--:--';
}
function previewMap(id,update=true){
 const w=worlds[id];
 selected=id;best=records[id];
 lobbyScreen.map(id,update);
 $('soloCount').textContent=hardPicked?mission.count(w.L)+' 人 · 可组队':w.L.spawns.length+' 名守卫';
 if(id==='core')$('mapSpec').textContent=hardPicked?'全图 · 核心区与外围':'核心区 · 总裁室、浮力、离心、蓝室、黑室';
 sync();
}
previewMap(selected,false);
for(let id of ids)$(id).oninput=()=>{settings[id]=+$(id).value;sync();persist();if(id==='quality'||id==='frameRate')resize()};
$('mute').onclick=()=>{if(settings.volume){unmute=settings.volume;settings.volume=0}else settings.volume=unmute;sync();persist()};
$('reset').onclick=()=>{const aimMode=touch?settings.aimMode:defaults.aimMode;settings={...defaults,aimMode};sync();persist();resize()};
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{message(touch?'浏览器未允许全屏，横放手机也能游玩':'浏览器未允许全屏，可按 F11 切换')}
};
document.addEventListener('fullscreenchange',()=>icon('full',document.fullscreenElement?'shrink':'expand',document.fullscreenElement?'退出全屏':'全屏'));
for(const el of document.querySelectorAll('[data-open]'))el.onclick=()=>{
 $('guide').hidden=el.dataset.open!=='guide';$('options').hidden=el.dataset.open!=='options';
 panel.setAttribute('aria-labelledby',$('guide').hidden?'settingsTitle':'guideTitle');
 controls.show(false);
 if(!$('guide').hidden)bindings();
 panel.showModal();panel.scrollTop=0;
};
$('guideKeys').onclick=()=>{
 $('guide').hidden=true;$('options').hidden=false;
 panel.setAttribute('aria-labelledby','settingsTitle');
 controls.show(true);panel.scrollTop=0;
 if(!touch)$('keysTab').focus({preventScroll:true});
};
panel.querySelector('.close').onclick=()=>panel.close();
panel.addEventListener('click',ev=>{
 const r=panel.getBoundingClientRect();
 if(ev.target===panel&&(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom))panel.close();
});
const guideParts=[$('guide').querySelector('p'),$('guide').querySelector('.tip')],soloGuide=guideParts[0].textContent;
function bindings(){
 const hard=mode==='home'?hardPicked:a?.hard;
 $('guide').querySelector('[data-mode-help]').dataset.modeHelp=hard?'hard':'solo';
 if(touch){touch.guide(a?.pvp,worlds[selected].L,hard);return}
 const v=a?.pvp,{arena,duel,yard}=worlds[selected].L;
 const jump=key('Space'),use=key('KeyF'),chart=key('Tab'),floors=controls.slots(3,'、');
 const yardGuide=['在 07 号泊位清除 '+worlds.yard.L.spawns.length+' 名守卫。南北闸之间有四条可穿行的集装箱通道。绿色补给箱可以恢复生命和弹药。',
   '靠近矮货垛按 '+jump+' 攀爬，站上货垛后再按一次可攀到旁边的单层箱顶。按住 '+chart+' 查看全图，青色箭头标出穿箱通道。'];
 const duelGuide=['在日晷庭院清除 '+worlds.duel.L.spawns.length+' 名守卫。中庭开阔，南北两道挡墙遮挡出生点，东西两侧各有一个矮箱。',
   '靠近矮箱按 '+jump+' 攀上箱顶。'+(hard?'补给位置每局随机，':'两侧拱廊旁有补给，')+'按住 '+chart+' 查看全图和剩余守卫。'];
 const campusGuide=[soloGuide,'按 '+jump+' 攀上矮物或翻过低栏。黄梯和滑索两端按 '+use+' 上下楼，途中再按 '+use+' 换向。着火后每秒损失 '+mission.burnDamage(hard)+' 点生命，按一次 '+use+'，2 秒扑灭。按住 '+chart+' 查看地图，用 '+floors+' 或滚轮切层。'];
 const teamGuide=v?[
   (arena?'橙队从'+arena.bases[0]+'出发，蓝队从'+arena.bases[1]+'出发。':'黑室一楼对浮力一楼。')+'每人 '+v.maxHp+' 血，击败对方玩家得 1 分。先得 '+v.goal+' 分获胜，'+v.duration/60+' 分钟到时按比分结算，同分平局。阵亡 3 秒后满血复活，保护 2 秒，开火提前解除。',
   '每 30 秒获得 1 次扫描，可累积。按 '+key('KeyG')+' 将其他玩家（含队友）隔墙标红 4 秒，被扫描时会收到提示。按住 '+chart+' 查看地图和战绩'+(arena?'':'，用 '+floors+' 或滚轮切层')+'。打开菜单时对局继续。'
 ]:null;
 const guide=v?teamGuide:duel?duelGuide:yard?yardGuide:campusGuide;
 if(hard&&!v)guide[0]='困难模式有 '+mission.count(worlds[selected].L)+' 名守卫，每局随机巡逻。小心在拐角埋伏的忍者，横移躲开太刀突刺。随机刷新 '+mission.supplyCount(worlds[selected].L)+' 个补给箱，每个最多回复 '+mission.supplyHp+' 血，补满弹匣和备弹。组队时全员阵亡即失败。';
 if(v?.bigHead)guide[0]+=' 大头超过 2.5 倍后，每长大 0.5 倍生命 +3%，最多 +30%。阵亡或久未击杀会缩小。';
 guideParts.forEach((el,i)=>el.textContent=guide[i]);
 $('bindings').replaceChildren();
 const rows=[
   ['移动','KeyW','KeyA','KeyS','KeyD'],['转动视角','鼠标'],['开火 / 挥刀','Mouse0'],[settings.aimMode?'点击切换开镜':'按住开镜','Mouse2'],
   ['上一把 / 下一把','滚轮↑ / ↓'],['M14','Digit1'],['P9','Digit2'],['折光刀','Digit3'],['AWM','Digit4'],['KRM-262 霰弹枪','Digit5'],['检视武器','KeyY'],
   ['AWM 变倍','开镜时滚轮','KeyV'],['战术据枪 / 返回上次倍率','KeyC'],['换弹','KeyR'],['M14 / P9 开火模式','KeyC'],['键盘视角','ArrowLeft','ArrowUp','ArrowDown','ArrowRight'],
   ['疾跑','ShiftLeft'],['按住蹲下 / 疾跑时滑铲','ControlLeft'],['趴下 / 起身','KeyZ'],['跳跃 / 攀爬 / 翻栏','Space'],
   ['左探头 / 右探头','KeyQ','KeyE'],[v?'地图与战绩':'平面图','Tab'],['缩小 / 巨化','KeyO','KeyP'],[v?'对战菜单':'暂停','Esc','KeyL']
 ];
 if(!arena)rows.push([v?'爬梯 / 滑索 / 换向 / 刷卡':'爬梯 / 滑索 / 扑火 / 刷卡','KeyF']);
 if(v)rows.push(['扫描全部玩家','KeyG']);
 for(const [action,...combo] of rows){
   const el=document.createElement('div');el.textContent=action;const k=document.createElement('span');
   for(const input of combo){let tag=document.createElement('kbd');tag.textContent=key(input);k.append(tag)}
   el.append(k);$('bindings').append(el);
 }
}
document.addEventListener('click',ev=>{
 if(ev.target.closest('button')&&!['start','resume','retry'].includes(ev.target.closest('button').id)){audio.unlock();audio.play('click',.56)}
});
let mode='home',ready=false,broken=false,last=0,renderer,camera,scene,vm,turbines,finishFX,finishColors,ballistics,windowsFX,station,actors=[],framePending=false,west,east,expansion;
let a,p,lockSeen=false,mouseAim=false,fireHeld=false,queued=0,autoLoad=0,flashPool=[],fx=[],keys=new Set(),pauseAt=0;
// Keep the HUD independent of the 3D buffer. Reduce only that buffer when
// several frames in a row miss budget, then restore it gradually.
let renderScale=1,frameSeconds=0,frameCount=0,fastSeconds=0,slowFrames=0;
function sizeWorld(){
 const w=width(),h=height();
 const maximum=Math.min(settings.quality,Math.sqrt((touch?touch.frames.pixels:3800000)/w/h));
 const scale=Math.min(maximum,Math.max(.55,maximum*renderScale));
 if(view.width!==Math.floor(w*scale)||view.height!==Math.floor(h*scale)||renderer.getPixelRatio()!==scale)
   renderer.setDrawingBufferSize(w,h,scale);
}
function adaptScale(seconds){
 // Track consecutive missed frame deadlines. A pause or a single tab
 // hitch must not make the image softer for the next five seconds.
 if(seconds<=0||seconds>.5){frameSeconds=frameCount=slowFrames=fastSeconds=0;return}
 const budget=touch?touch.frames.budget:1/60;
 slowFrames=seconds>1.75*budget?slowFrames+1:0;
 frameSeconds+=Math.min(seconds,3*budget);frameCount++;
 if(slowFrames<4&&(frameSeconds<.34||frameCount<7))return;
 const mean=frameSeconds/frameCount,previous=renderScale;
 if(mean>1.16*budget){
   const factor=mean>2.2*budget?.76:mean>1.45*budget?.86:.93;
   renderScale=Math.max(.56,renderScale*factor);fastSeconds=0;
 }else{
   fastSeconds=mean<1.055*budget?fastSeconds+frameSeconds:0;
   if(fastSeconds>5){renderScale=Math.min(1,renderScale+.06);fastSeconds=0}
 }
 frameSeconds=frameCount=slowFrames=0;
 if(previous!==renderScale)sizeWorld();
}
function resize(){
 touch?.resize();syncFov();hud.resize();if(!renderer||!vm)return;
 let aspect=width()/height();
 renderScale=1;frameSeconds=frameCount=fastSeconds=slowFrames=0;sizeWorld();
 camera.aspect=aspect;camera.updateProjectionMatrix();vm.resize(aspect);
 if(ready&&a&&mode!=='home')render(0);
}
window.addEventListener('resize',resize);
let building=false,downloaded=$('lobby').hasAttribute('data-meter'),lastProgress=-1;
function bootProgress(value){
 if(value>=39)audio.primeNext();
 if(textureQueue.size)uploadSlice();
 const percent=Math.floor(downloaded?40+.6*value:value);
 if(percent!==lastProgress){
   const label=(value<5?'启动引擎':value<65?'加载地图':value<78?'布置场景':'准备画面')+' '+percent+'%';
   $('bootLabel').textContent=label;$('roomPrep').textContent=label;
   $('boot').style.setProperty('--done',percent/100);
   lastProgress=percent;
 }
 // Yield between jobs without chained timer throttling on Chromium.
 return globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0));
}
// Render translucent character effects once, after every wing has written
// its opaque depth. Otherwise the next building pass paints over a jet,
// shadow or shield pulse in front of its walls. The main scene owns both
// the joint transforms and the warm-up draw (layer 3 is warm-up only).
const overlayScene=new T.Scene(),overlays=[];
overlayScene.matrixWorldAutoUpdate=false;
// Hidden rigs and inactive particles are children of the active scene.
// Still honor explicit updates such as scans through a wall.
function updateVisibleWorld(force){
 if(this.visible||force)T.Object3D.prototype.updateMatrixWorld.call(this,force);
}
function addActor(actor,parent=scene){
 const root=actor.root;
 root.updateMatrixWorld=updateVisibleWorld;
 parent.add(root);
 root.traverse(node=>{
   if(!node.material?.transparent)return;
   const image=node.isSprite?new T.Sprite(node.material):new T.Mesh(node.geometry,node.material);
   image.matrixWorld=node.matrixWorld;
   image.frustumCulled=node.frustumCulled;
   node.layers.set(3);
   overlayScene.add(image);overlays.push({root,node,image});
 });
 return actor;
}
function drawActorEffects(){
 let active=false;
 for(const {root,node,image} of overlays){
   image.visible=root.visible&&node.visible&&root.parent===scene;
   if(image.visible)active=true;
 }
 if(active)renderer.render(overlayScene,camera);
}
// The inactive scene isn't rendered. Only the avatar and effect pools
// migrate between maps. A room can change maps without losing its transport.
function chooseMap(id){
 if(!Object.hasOwn(worlds,id))return;
 if(id!==selected)previewMap(id);
 const w=worldFor(id);
 if(!building&&w.loaded)activateMap(w);
 else makeScene();
 return w.L;
}
function activateMap(w){
 if(activeWorld===w)return;
 activeWorld=w;
 ({L,scene,station,actors,route,clearPath,expansion}=w);
 hud=w.hud??=createHUD($('hud'),L,key,touch);
 renderer.shadowMap.enabled=!!L.arena;
 overlayScene.fog=scene.fog;
 resize();initRound();
 for(const m of flashPool)scene.add(m);
 for(const team of avatars)for(const b of team){scene.add(b.root);b.scanShape.visible=false}
}
lobbyScreen.bindMaps(chooseMap);

async function buildArena(w){
 const job=w.build(T,w.scene,w.L,!!touch);
 for(let result=job.next();;result=job.next()){
   if(result.done){w.station=result.value;break}
   await bootProgress(result.value);
 }
 w.surfaces=createImpactSurfaces(T,[w.scene],new Set(w.station.supplies.map(s=>s.mesh)));
 Object.assign(w,await createNavigation(w.L));
 w.actors=w.L.spawns.map(([,,type],i)=>addActor(createGuard(type,undefined,w.L.roles[i]),w.scene));
 await bootProgress(78);
}
// Share the office, both connecting wings and character pool. Keep the
// gates, scenery, bullet surfaces, HUD and patrol routes local to each plan.
async function buildInterior(L){
   const scene=new T.Scene();
   scene.matrixAutoUpdate=false;
   let station;
   const job=stationSections(scene,L,!!touch);
   for(let result=job.next();;result=job.next()){
     if(result.done){station=result.value;break}
     await bootProgress(result.value);
   }
   await bootProgress(37);
   await bootProgress(39);
   scene.traverse(obj=>{
     if(!obj.isMesh)return;
     obj.layers.set(obj.userData.entry?2:1);
   });
   for(const s of station.supplies){
     if(L.sectorAt(s.x,s.z,s.y)>0)s.mesh.traverse(obj=>{obj.layers.set(0)});
   }
   await bootProgress(44);
   west=createWestLink(T,renderer,L.passage);
   scene.add(vm.grips,vm.brace);
   preparePrograms(west.scene);
   await bootProgress(52);
   east=createEastLink(T,renderer,L.east);
   preparePrograms(east.scene);
   return {scene,station,staticParts:[...scene.children,west.scene,east.scene],
     actors:L.spawns.map((s,i)=>addActor(createGuard(s[2],undefined,posts[i]),scene))};
}
async function buildCore(w){
   const {L}=w;
   const first=!coreInterior;
   const patrol=L.extra.coast&&globalThis.loadFullPatrol?.();
   coreInterior??=await buildInterior(L);
   Object.assign(w,coreInterior);
   await bootProgress(first?57:8);
   const wingSet=w.expansion=await createExpansionScene(T,renderer,L.extra,L.extra.north,
     t=>bootProgress(first?57+8*t:8+57*t));
   for(const {scene:wing} of first?[west,east,wingSet]:[wingSet]){
     // Static groups have their final local transforms after construction.
     // The sky, lights and climbing hands continue to follow the player.
     wing.matrixAutoUpdate=false;
     for(const group of wing.children)if(group.isGroup){
       group.updateMatrix();group.matrixAutoUpdate=false;
     }
     wing.updateMatrixWorld(true);
   }
   // Match activateMap's core lighting before compiling the wing shaders.
   renderer.shadowMap.enabled=false;
   preparePrograms(wingSet.scene);
   await bootProgress(65);
   w.surfaces=createImpactSurfaces(T,[...w.staticParts,wingSet.scene],
     new Set([vm.grips,vm.brace,...w.station.supplies.map(s=>s.mesh)]));
   if(patrol)await patrol;
   Object.assign(w,await createNavigation(L,t=>bootProgress(65+Math.floor(t*6))));
}
async function initGraphics(){
   const ctx=lobbyScreen.context();
   if(!ctx)throw new Error('无法启用 WebGL，请开启浏览器的硬件加速后重试');
   renderer=new T.WebGLRenderer({canvas:view,context:ctx});renderer.autoClear=false;
   camera=new T.PerspectiveCamera(71,1,.045,360);
   renderer.shadowMap.type=T.PCFSoftShadowMap;
   // Resizing after the first uploads synchronizes the entire WebGL queue.
   sizeWorld();
   await bootProgress(4);
   audio.prepare();await bootProgress(5);
   vm=createViewmodel(!!touch);
   preparePrograms(vm.scene,vm.camera);await bootProgress(7);
   turbines=createTurbineFX(T,!!touch,audio);
   finishFX=createFinishFX(T,!!touch,audio);
   ballistics=createBallisticFX(T,!!touch);
   windowsFX=createWindowFX(T,!!touch,audio);
   finishColors={arc:new T.MeshBasicMaterial({color:0x69b6ff}),frost:new T.MeshBasicMaterial({color:0x8cfff6})};
   const particle=new T.BoxGeometry(1,1,1),glow=new T.MeshBasicMaterial({color:0xffc377}),ice=new T.MeshBasicMaterial({color:0xfff8d2});
   for(let i=0;i<72;i++){
     let m=new T.Mesh(particle,i%3===0?ice:glow);m.userData.base=m.material;m.visible=false;flashPool.push(m);
     m.updateMatrixWorld=updateVisibleWorld;
   }
}
function levelsForMap(){
 return L.arena?[scene]:[west.scene,east.scene,expansion.scene,scene];
}
// Start each program as soon as its lights and materials are known. The
// driver can finish it while JS builds the next room or its navigation.
const compiling=[],textureQueue=new Set();
function uploadSlice(){
 // Bound the amount of texture data sent between browser paints. Otherwise
 // the first draw synchronizes hundreds of canvas uploads with the driver.
 let pixels=0;
 for(const t of textureQueue){
   textureQueue.delete(t);
   renderer.initTexture(t);
   pixels+=t.image.width*t.image.height;
   if(pixels>=1800000)break;
 }
}
function preparePrograms(level,sourceCamera=camera){
 level.traverse(o=>{
   const t=o.material?.map;
   if(t?.isTexture&&t.image?.width)textureQueue.add(t);
 });
 if(!renderer.compileAsync||!renderer.extensions.has('KHR_parallel_shader_compile'))return;
 const cam=sourceCamera.clone();cam.layers.enableAll();
 compiling.push(renderer.compileAsync(level,cam));
}
async function warmCurrent(){
   // Prime overlays behind the opaque menu. Use a copy so no map, damage
   // or input state leaks into the round or an incoming invitation.
   hud.draw({...a,bigMap:true,mapFloor:0,hurt:.52,from:p.angle+.39});
   preparePrograms(scene);
   await bootProgress(79);
   // Let parallel compilation finish without blocking the main thread on
   // a large texture upload. Otherwise the driver waits inside texSubImage2D.
   await Promise.all(compiling.splice(0));
   const remaining=textureQueue.size;
   while(textureQueue.size)await bootProgress(81+2*(1-textureQueue.size/remaining));
   await bootProgress(83);
   await warmLink(true);
   await bootProgress(94);
   render(0);
   await bootProgress(98);
   // Let the warm-up's graphics commands finish before accepting movement.
   const gl=renderer.getContext();
   if(gl.fenceSync&&!gl.isContextLost()){
     const sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
     if(sync){
       const end=performance.now()+1500;
       while(gl.clientWaitSync(sync,0,0)===gl.TIMEOUT_EXPIRED&&performance.now()<end)
         await new Promise(resolve=>setTimeout(resolve,8));
       gl.deleteSync(sync);
     }
   }
}
// Build only what is selected. Switching while a load is in progress keeps
// the last selection. A loaded map stays warm for the rest of the session.
async function makeScene(){
 if(broken||building||ready&&activeWorld===worldFor())return;
 building=true;ready=false;lastProgress=-1;
 $('boot').setAttribute('aria-busy','true');$('roomPrep').hidden=false;
 $('roomCreate').disabled=$('roomJoin').disabled=$('start').disabled=true;
 try{
   if(!renderer)await initGraphics();
   do{
     const w=worldFor();
     if(!w.loaded){
       renderer.shadowMap.enabled=!!w.L.arena;
       if(w.L.arena){
         w.scene=new T.Scene();
         w.scene.matrixAutoUpdate=false;
         await buildArena(w);
       }else await buildCore(w);
       activateMap(w);await warmCurrent();w.loaded=true;
     }else activateMap(w);
   }while(activeWorld!==worldFor());
   if(hardPicked)prepareHard(activeWorld);
   downloaded=false;$('boot').style.setProperty('--done',1);
   building=false;ready=true;$('bootLabel').textContent='系统就绪';$('boot').setAttribute('aria-busy','false');
   $('roomPrep').hidden=true;$('roomCreate').disabled=$('roomJoin').disabled=$('start').disabled=false;
   match?.prepared?.();roomUI.onReady();
 }catch(e){
   broken=true;console.error(e);$('start').disabled=false;
   $('roomPrep').textContent=$('bootLabel').textContent='地图加载失败，请刷新重试';$('start').querySelector('strong').textContent='重试加载';
   message(e.message.includes('WebGL')?e.message:'场景加载出错，请重新打开游戏');
 }
}
view.addEventListener('webglcontextlost',ev=>{ev.preventDefault();pause();message('画面已暂停，正在等待显卡恢复')});
view.addEventListener('webglcontextrestored',()=>{if(a){for(const w of [...Object.values(worlds),fullCore]){
  w?.expansion?.refreshLight();if(w?.L.arena)w.station?.refreshLight();
 }warmLink();render(0)}});
async function warmLink(loading=false){
 // Submit each static batch once before play. A few sample viewpoints
 // leave signs, stair landings and rear-facing surfaces cold on the first turn.
 const cam=camera.clone(),viewport=renderer.getViewport(new T.Vector4());
 const restore=[],hidden=[];
 cam.layers.enableAll();cam.position.set(0,1.65,0);
 renderer.setViewport(0,0,8,8);
 try{
   let progress=86;
   // First contact uses the shared guard sprite and both particle
   // materials. Upload them here, never on a stairway during play.
   if(loading)for(const o of flashPool.slice(0,2)){
     if(!o.visible){hidden.push(o);o.visible=true}
   }
   // Upload the first-person variants to the small warm-up viewport.
   // Keep every live transform and the selected slot unchanged.
   if(loading){
     vm.scene.traverse(o=>{
       if(!o.visible){hidden.push(o);o.visible=true}
       if((o.isMesh||o.isSprite)&&o.frustumCulled){restore.push(o);o.frustumCulled=false}
     });
     renderer.render(vm.scene,vm.camera);
     await bootProgress(84);
     turbines.warm(renderer,cam);await bootProgress(85);
     finishFX.warm(renderer,cam);ballistics.warm(renderer,cam);await bootProgress(86);
   }
   for(const level of levelsForMap()){
     level.traverse(o=>{
       if(!o.visible&&(o.isGroup&&level!==scene||loading&&level===scene&&(o.isSprite||o===vm.brace||o===vm.grips||o.userData.fxWarm))){hidden.push(o);o.visible=true}
       if((o.isMesh||o.isSprite)&&o.frustumCulled){restore.push(o);o.frustumCulled=false}
     });
     renderer.render(level,cam);
     if(loading)await bootProgress(progress+=2);
   }
 }finally{
   for(const o of restore)o.frustumCulled=true;
   for(const o of hidden)o.visible=false;
   renderer.setViewport(viewport);
 }
}
// Distinct jobs in the same patrol roster. Team matches create only player avatars.
const {posts,patterns}=mission;
function placeSupplies(locations){
 for(const [i,s] of station.supplies.entries()){
   s.mesh.visible=i<locations.length;
   if(!s.mesh.visible)continue;
   const [x,z,h]=locations[i];
   s.x=x;s.z=z;s.y=L.floorY(x,z,h??0);
   s.mesh.position.set(x,s.y+.32,z);
   if(!L.arena){
     const layer=L.sectorAt(x,z,s.y)>0?0:1;
     s.mesh.traverse(part=>part.layers.set(layer));
   }
 }
}
// The additional guards and sword effect are exclusive to hard rounds.
// Prepare them once at difficulty selection, with a join-in-progress fallback.
function prepareHard(w){
 if(w.hardReady)return;
 const roster=mission.lineup(w.L,true);
 for(let i=w.actors.length;i<roster.length;i++){
   const {type,role}=roster[i];
   const actor=addActor(createGuard(type,undefined,role),w.scene);
   actor.root.visible=false;w.actors.push(actor);
 }
 w.patrolMap();
 const wake=w.actors.find(actor=>actor.wake)?.wake;
 if(wake){
   const saved=renderer.getViewport(new T.Vector4());
   const preview=new T.Scene(),blade=new T.Mesh(wake.geometry,wake.material);
   blade.frustumCulled=false;preview.add(blade);preview.fog=w.scene.fog;
   try{renderer.setViewport(0,0,8,8);renderer.render(preview,camera)}
   finally{renderer.setViewport(saved)}
 }
 w.hardReady=true;
}
function initRound(options=null,joining=false){
 const w=activeWorld;
 if(options)prepareHard(w);
 const hard=!!options,maxHp=hard?(options.maxHp??mission.defaultHp):100;
 audio.clearVoices();vm.reset();turbines.reset();finishFX.reset();ballistics.reset(w.surfaces);autoLoad=0;
 p={...L.spawn,size:1,radius:.36,grip:0,climb:null,mantle:null,release:null,slide:null,slideReadyAt:0,slidePose:0,y:0,vx:0,vy:0,vz:0,low:0,prone:false,flat:0,onGround:true,eye:1.65,step:0,walk:0};
 const randomStart=!!options?.randomStart,solo=hard&&!options.coop;
 if(!joining)L.devices?.reset();
 windowsFX.reset(L.devices);
 const seed=solo?mission.newSeed(L,randomStart):0;
 const starts=solo?mission.pads(L,seed,randomStart):null;
 if(solo){
   const [x,z,y,angle]=starts[0];
   Object.assign(p,{x,z,y,angle,eye:y+1.65});
 }
 const operator=solo?{id:'solo',pos:playerPose(),hp:maxHp,kills:0,deaths:0}:null;
 const wave=solo?createRaid(L,w,new Map([[operator.id,operator]]),maxHp,seed,starts):null;
 const bots=wave?.bots||mission.lineup(L,hard).map(({x=0,y=0,z=0,type,sector,role,roof},idx)=>({
   idx,sector,...mission.body(role,type,hard,sector),think:(idx%9)/90,roof,
   x,z,y,homeX:x,homeZ:z,homeY:y,type,angle:roof?(roof.side>0?0:Math.PI):idx?rand()*TAU:-Math.PI/2,side:.55,
   wait:idx?rand()*1.5:1.9,next:0,seen:0,cool:0,mx:0,mz:0,dead:0,hit:0,flash:0,phase:rand()*TAU,move:0,alert:0,blocked:0
 }));
 for(const actor of actors)actor.root.visible=false;
 for(const b of bots){
   b.actor=actors[b.idx]??(actors[b.idx]=addActor(createGuard(b.type,undefined,b.role)));
   b.actor.root.visible=true;b.actor.root.scale.setScalar(b.size);
 }
 placeSupplies(hard?wave?.cases||[]:L.supply);
 for(const list of avatars)for(const actor of list)actor.root.visible=false;
 for(const f of fx)if(f.m)flashPool.push(f.m);
 for(let m of flashPool)m.visible=false;fx=[];
 a={p,bots,hard,randomStart,operator,wave,baseHp:maxHp,maxHp,hp:maxHp,form:0,formCd:0,shrinkCd:0,growCd:0,headScale:1,allies:[],raidSeen:new Set(),serial:0,st:station,t:0,rushEnd:0,rushShells:0,burn:null,douse:0,kills:0,zone:L.zoneAt(p.x,p.z,p.y),ads:0,sprint:0,running:false,move:0,phase:0,slot:0,swap:0,swapT:0,reload:-1,
   weapons:createGameLoadout(),actions:createRoundActions(L),zoom:3.5,lens:3.5,scopePower:3.5,cant:0,focus:null,zoomTip:0,beam:null,
   opticView:{open:0,radius:0,u:0,v:0},swing:0,contact:0,cycle:0,handed:1,inspect:0,inspectQueued:false,
   recoil:{pitch:{value:0,speed:0},yaw:{value:0,speed:0},lift:0,drift:0,idle:1},
   cooldown:0,spread:.01,shock:0,swayX:0,swayY:0,hurt:0,from:0,lastHurt:-10,
   tip:0,tipText:'',complete:0,marker:0,headMark:0,headHurt:0,fatal:false,feed:0,shots:0,hits:0,bigMap:false};
 if(randomStart)tip(L.zones[a.zone].name+'出发  ·  清除 '+bots.length+' 名守卫',3);
 else if(touch)tip('清除 '+bots.length+' 名守卫  ·  轻点小地图查看位置',3);
 else tip(L.arena?'清除'+(L.duel?'庭院':'货场')+'的 '+bots.length+' 名守卫  ·  {Space} 攀爬  ·  {Tab} 地图':'清除'+(hard?'各区':'核心区')+'的 '+bots.length+' 名守卫  ·  按住 {Tab} 查看各区剩余人数',4);
 resetInput();
}
function stopFire(){fireHeld=false;queued=0}
function resetInput(){
 controls.clear();keys.clear();stopFire();mouseAim=false;
 actionPopups.clear();
 if(p){p.grabUntil=0;p.peek=null;cancelSlide(p);p.slidePose=0}
 if(a){endInspect();a.actions.clear();a.bigMap=false;a.contact=0;a.swing=0}
}
// Temporary prompts can outlive a trip to the key preferences.
function refreshTip(){a.tipText=(touch?a.prompt.replace('按住 {Tab}','点小地图'):a.prompt).replace(/\{(\w+)\}/g,(_,id)=>key(id))}
function tip(s,t=2){a.prompt=s;a.tip=t;refreshTip()}
panel.addEventListener('close',()=>{if(a?.tip>0)refreshTip()});
function ui(state){
 mode=state;document.body.classList.toggle('playing',state==='playing');
 touch?.setActive(state==='playing');
 $('home').hidden=$('head').hidden=state!=='home';
 $('layer').hidden=state==='playing'||state==='home';
 $('result').hidden=state!=='result';$('pause').hidden=state!=='paused';
 if(state!=='playing'){
   if(state==='result'||state==='home')audio.clearVoices();
   resetInput();audio.ambient(false);if(document.pointerLockElement)document.exitPointerLock();
   if(state==='home')hud.clear();
 }
}
function lock(){
 if(touch)return;
 const fallback=()=>{if(mode==='playing'&&!document.pointerLockElement)tip('点击画面重试锁定鼠标，也可用 {ArrowLeft} {ArrowUp} {ArrowDown} {ArrowRight} 转动视角',4)};
 if(!view.requestPointerLock){fallback();return}
 try{const result=view.requestPointerLock();if(result?.catch)result.catch(fallback)}catch{fallback()}
}
function start(resume=false,options=null){
 audio.unlock();
 if(broken){location.reload();return}
 if(!ready){makeScene();return}
 if(!resume){initRound(options);hud.prepareMap(a);render(0)}
 lockSeen=false;ui('playing');document.activeElement?.blur();lock();
 audio.play(resume?'click':'start');audio.ambient(true);last=performance.now();schedule();
}
function pause(){
 if(mode!=='playing')return;
 pauseAt=performance.now();
 if(a.pvp||a.party){
   if(a.hp>0){const pose=playerPose();pose[6]=0;match.input(pose,undefined,a.slot,0,0,true,undefined,false,false,false,false,false,!!selection(a.slot))}
   roomLabels(true);
   $('objective').textContent=a.party?'困难合作　·　对局仍在进行　·　已清除 '+a.kills+' / '+a.bots.length:'对局仍在进行　·　'+(a.pvp.team?'蓝队':'橙队')+'　·　'+a.pvp.scores.join(' : ');
 }else $('objective').textContent=L.zones[a.zone].name+'　·　'+hud.clock(a.t)+'　·　'+('已清除 '+a.kills+' / '+a.bots.length+' 名守卫');
 ui('paused');
}
function finish(won){
 a.burn=null;a.douse=0;
 if(mode!=='playing')return;
 ui('result');audio.play(won?'victory':'defeat');
 const record=won&&!a.hard&&(!best||a.t<best);
 if(record){records[L.id]=best=a.t;persist();sync()}
 $('resultEn').textContent=record?'刷新最佳用时':$('lobby').querySelector('h1').textContent+(a.hard?' · 困难单人':' · 人机对战');
 $('resultTitle').textContent=won?'行动成功':'行动失败';
 $('stats').innerHTML='<span>清除守卫<b>'+a.kills+' / '+a.bots.length+'</b></span><span>行动用时<b>'+hud.clock(a.t)+'</b></span><span>命中率<b>'+Math.round(100*a.hits/Math.max(a.shots,1))+'%</b></span>';
}
let match=null,localLife=-1;
const avatars=[[],[]];
// A separate depth pass draws the marked suits. Reuse their
// animated skeletons so leaning, climbing and prone poses line up precisely.
// Keep the ordinary room culling and scene materials untouched.
const scanScene=new T.Scene(),scanInk=new T.MeshBasicMaterial({color:0xff183b,fog:false,toneMapped:false});
const allyInk=new T.MeshBasicMaterial({color:0x5dedff,fog:false,toneMapped:false});
scanScene.matrixWorldAutoUpdate=false;
function addScanShape(actor){
 const suit=actor.root.children.find(n=>n.isSkinnedMesh);
 const shape=new T.SkinnedMesh(suit.geometry,scanInk);
 shape.frustumCulled=false;shape.visible=false;
 shape.skeleton=suit.skeleton;shape.bindMatrix=suit.bindMatrix;
 shape.bindMatrixInverse=suit.bindMatrixInverse;shape.matrixWorld=suit.matrixWorld;
 actor.scanShape=shape;actor.scanSuit=suit;actor.scanHead=suit.skeleton.getBoneByName('head');
 scanScene.add(shape);
 return actor;
}
function addPeer(team){
 return addScanShape(addActor(createGuard(0,team)));
}
// Prepare each team skin and compile the additional scan pass once behind
// the lobby. Keep solo startup unaffected and restore the game viewport.
function warmRoom(){
 if(avatars[0].length&&avatars[1].length)return;
 const viewport=renderer.getViewport(new T.Vector4());
 try{
   for(const team of [0,1]){
     const actor=avatars[team][0]??=addPeer(team);
     actor.root.visible=false;
     actor.root.updateMatrixWorld(true);
     actor.scanShape.visible=true;
   }
   renderer.setViewport(0,0,8,8);
   renderer.render(scanScene,camera);
 }finally{
   for(const shape of scanScene.children)shape.visible=false;
   renderer.setViewport(viewport);
 }
}
function updateScan(v){
 const age=Math.max(0,performance.now()*.001-v.received);
 v.reveal=Math.max(0,v.scanLeft-age);
 v.warning=Math.max(0,v.tagged-age);
 v.chargeIn=Math.max(0,v.nextScan-age);
}
function useScan(){
 const v=a.pvp;
 if(!v||a.hp<=0||a.complete)return;
 updateScan(v);
 if(v.reveal>0)return;
 if(v.scans<1){tip('扫描充能中  ·  '+Math.ceil(v.chargeIn)+' 秒',1);return}
 match.scan(v.used);
}
const modeGuide=createModeGuide($,key,()=>worldFor().L,patterns,()=>settings.aimMode);
const roomUI=createRoomUI({
 setRoomMode(enabled){
   if(roomMode===enabled)return;
   roomMode=enabled;
   // An invitation can open the room before the game has finished booting.
   if(renderer)chooseMap(selected);
 },
 explain:(next,coop)=>modeGuide.open(coop?'hard':'team',next,next?'entry':'joined'),dismiss:modeGuide.dismiss,
 create:(n,hp,randomStart)=>connectRoom(n,null,hp?{maxHp:hp,randomStart}:null),join:connectRoom,
 team:t=>match?.team(t),configure:rules=>match?.configure(rules),start:()=>match?.start(),leave:leaveRoom
});
function roomLabels(active){
 $('pause').querySelector('h2').textContent=active?'对战菜单':'行动暂停';
 $('resume').querySelector('strong').textContent=active?'继续对战':'继续行动';
 $('retry').querySelector('strong').textContent=active?'返回房间':'再次行动';
 for(const el of document.querySelectorAll('[data-home]'))el.textContent=active?'离开房间':'返回大厅';
}
function leaveRoom(){
 const past=match;match=null;past?.leave();
 if(panel.open)panel.close();
 if(a)a.pvp=a.party=null;
 roomLabels(false);ui('home');roomUI.clear();
}
function connectRoom(name,code,operation=null){
 if(match)return;
 if(!ready)makeScene();
 if(!ready){roomUI.error('无法启动游戏，请检查浏览器硬件加速');return}
 warmRoom();
 match=createMatch(L,name,code,{
   coopLayout:id=>worldFor(id,true).L,
   selectMap:chooseMap,prepared:id=>ready&&activeWorld===worldFor(id,true),
   lobby(state){
     if(mode!=='home'){
       if(panel.open)panel.close();
       ui('home');roomLabels(false);a.pvp=a.party=null;
     }
     // Create any additional suits before the round starts. Reuse the
     // high-water count for subsequent teams and rounds.
     const active=[0,0];
     for(const q of state.players)if(q.id!==state.id){
       const index=active[q.team]++;
       if(!avatars[q.team][index]){
         const actor=addPeer(q.team);actor.root.visible=false;
         avatars[q.team].push(actor);
       }
     }
     roomUI.show(state);modeGuide.refresh();
   },
   createRaid:(level,roster,hp,seed,starts)=>createRaid(level,worldFor(level.id,true),roster,hp,seed,starts),
   raidEvents:applyRaidEvents,frame:syncRoom,finish:roomResult,effect:roomEffect,announce:audio.announce,reach:roomUI.reach,notice:roomUI.notice,quality:roomUI.quality,
   error(s){
     const inRound=!!(a.pvp||a.party);
     leaveRoom();
     if(inRound)message(s);else roomUI.error(s,code);
   },
   wait(){message('等待房主返回房间后可再次开局')}
 },operation);
}
window.addEventListener('pagehide',()=>{if(match)leaveRoom()});
function playerPose(){
 return [p.x,p.y,p.z,p.angle,p.poseLow??p.low,p.poseFlat??p.flat,a?.move||0].map(v=>Math.round(v*1000)/1000);
}
function sendPose(dir,slot=a.slot,reliable=false){
 const pitch=a.actions.rotating?Math.round(p.pitch*1000)/1000:undefined;
 const canted=slot===3&&a.ads>.6&&a.cant>.66&&!a.swapT&&a.reload<0;
 match.input(playerPose(),dir,slot,p.peek?.lean,p.mantle?.t,reliable,pitch,a.actions.evade,!!p.slide,canted,!!a.inspect,a.ads>.7,!!selection(slot));
}
function setPosition([x,y,z]){
 Object.assign(p,{x,y,z,highJump:false,airBoost:1,vaultUntil:0,grabUntil:0,ride:null,climb:null,mantle:null,release:null,slide:null,slidePose:0,slideReadyAt:0,grip:0,stepLift:0,eye:y+1.65,vx:0,vy:0,vz:0,onGround:true});
 a.zone=L.zoneAt(x,z,y);
}
function teamOrigin(team){
 return (team?'蓝队':'橙队')+'  ·  '+(L.arena?.bases[team]??(team?'浮力一楼':'黑室一楼'));
}
function spawnPlayer(me){
 localLife=me.life;resetInput();autoLoad=0;vm.reset();a.award=a.skinMark=null;a.rushEnd=a.rushShells=0;
 setPosition(me.pos);
 Object.assign(p,{angle:me.pos[3],pitch:0,size:1,radius:.36,poseLow:0,poseFlat:0,autoDuck:0,low:0,prone:false,flat:0,step:0,walk:0});
 Object.assign(a,{swap:0,swapT:0,ads:0,lens:a.zoom,cant:+(a.zoom===1.25),focus:null,zoomTip:0,beam:null,swing:0,contact:0,cycle:0,move:0,phase:0,sprint:0,reload:-1,cooldown:0,shock:0,hurt:0,marker:0,headMark:0,headHurt:0,
   recoil:{pitch:{value:0,speed:0},yaw:{value:0,speed:0},lift:0,drift:0,idle:1}});
 for(const g of a.weapons){g.mag=g.cap;g.stock=g.reserve;g.readyAt=0}
 tip(a.hard?L.zones[a.zone].name+'出发  ·  全队清除 '+a.bots.length+' 名守卫  ·  阵亡后观战':teamOrigin(me.team)+'  ·  开火解除保护',3);
}
// Time differences are measured on one clock at a time. Packet arrival
// intervals include network jitter, while successive sender timestamps tell
// us how long this segment of the walk actually took.
function trackPeer(b,q,now){
 const [x,y,z,,,flat,move]=q.pos,old=b.goal;
 const change=old[0]!==x||old[1]!==y||old[2]!==z;
 if(!change&&q.hp&&q.at===b.sample)return;
 const gap=now-b.stamp;
 const dt=Number.isSafeInteger(q.at)&&Number.isSafeInteger(b.sample)?(q.at-b.sample)*.001:gap;
 b.sample=q.at;b.stamp=now;
 if(!change&&q.hp&&b.move===move)return;
 const dx=x-old[0],dz=z-old[2],dist=hypot(dx,dz);
 const valid=dt>=.008&&dt<.19&&gap<.32;
 if(valid&&change){
   b.interval=clamp(b.interval*.56+dt*.44,.017,.073);
   b.noise=b.noise*.68+Math.min(.105,Math.abs(gap-dt))*.32;
 }
 // Give a fast peer the same smoothing time as a normal runner.
 const speed=valid?dist/dt:0;
 const catchup=hypot(x-b.x,z-b.z)/Math.max(17,2*speed);
 b.blend=b.span=clamp(Math.max(catchup,.92*b.interval+.42*b.noise),.019,.106);
 b.offsetX=b.drawX-b.x;b.offsetZ=b.drawZ-b.z;
 b.extra=0;b.foreX=b.foreZ=0;
 // Only extend a stable, level run, and only on the display model. The
 // collision body stays on the confirmed segment. Check the upcoming
 // floor and wall before allowing at most 32 cm of visual continuation.
 if(speed>1.4&&speed<8.4*guerrilla.speed&&q.hp&&move>.46&&b.move>.46&&!flat&&!q.pull&&
    Math.abs(y-old[1])<.01&&dx*b.dx+dz*b.dz>dist*b.travel*.93&&
    hypot(x-p.x,z-p.z)>2.1){
   const t=Math.min(.054,.32/speed),fx=dx*t/dt,fz=dz*t/dt;
   if(L.can(x+fx,z+fz,y,.36)&&Math.abs(L.ground(x+fx,z+fz,.36,y)-y)<.045){
     b.foreX=fx;b.foreZ=fz;b.tail=t;
   }
 }
 b.dx=dx;b.dz=dz;b.travel=dist;
}
// An older countdown sample can arrive after a long gap. Keep the visual
// transition moving forward within a life and cast. New activations reset it.
function syncForm(unit,wire,spawn=false){
 const form=wire.form||0,cd=wire.formCd||0;
 const same=!spawn&&form&&form===unit.form&&cd<=unit.formWire;
 unit.formCd=same?Math.min(unit.formCd,cd):cd;
 unit.form=form;unit.formWire=cd;
}
function syncRoom(state,me){
 const first=(state.coop?a.party:a.pvp)?.round!==state.round;
 if(first){
   roomUI.hide();initRound(state.coop?{coop:true,maxHp:state.maxHp}:null,true);localLife=-1;
   if(!state.coop){
     for(const b of a.bots)b.actor.root.visible=false;
     for(const s of station.supplies)s.mesh.visible=false;
     a.bots=[];
   }
   roomLabels(true);
 }
 const respawn=localLife!==me.life;
 if(respawn)spawnPlayer(me);
 if(a.hp>0&&!me.hp){resetInput();a.rushEnd=a.rushShells=0;a.ads=0;a.hurt=.52;a.tip=0;p.mantle=p.release=a.mantleHint=null}
 state.received=performance.now()*.001;
 if(!state.coop)updateScan(state);
 if(!state.coop&&mode==='playing'&&me.hp){
   if(state.scanLeft>0&&state.used!==a.pvp?.used)audio.play('scan',.8);
   if(state.tagged>0&&(!a.pvp?.tagged||state.tagged>a.pvp.tagged+.08||!a.hp))audio.play('tagged',.83);
 }
 if(state.coop)a.party=state;
 else {a.pvp=state;a.kills=me.kills}
 a.baseHp=state.maxHp;a.maxHp=healthLimit(me,state.maxHp);
 if(me.form&&me.form!==a.form&&me.hp)showForm(me.form);
 syncForm(a,me,respawn);a.headScale=me.headScale||1;
 a.shrinkCd=formWait(me,-1);a.growCd=formWait(me,1);
 p.size=bodyScaleAt(a.form,a.formCd);
 a.hp=me.hp;
 const next=[],used=[0,0];
 for(const q of state.players){
   if(q.id===me.id)continue;
   const [x,y,z,yaw,low,flat,move]=q.pos;
   const cache=avatars[q.team],index=used[q.team]++;
   if(!cache[index])cache[index]=addPeer(q.team);
   let b=(state.coop?a.allies:a.bots).find(b=>b.id===q.id);
   const now=state.received;
   if(!b||b.life!==q.life){
     b={id:q.id,name:q.name,team:q.team,life:q.life,x,y,z,angle:Math.PI-yaw,
       dead:0,alert:1,phase:0,flash:0,hit:0,lean:0,pull:q.pull||0,stamp:now,interval:.035,blend:0,noise:0,
       drawX:x,drawZ:z,offsetX:0,offsetZ:0,foreX:0,foreZ:0,extra:0,tail:.05,span:1,
       dx:0,dz:0,travel:0,sample:q.at};
   }else{
     trackPeer(b,q,now);
   }
   syncForm(b,q);b.size=bodyScaleAt(b.form,b.formCd);
   b.headGoal=q.headScale||1;b.headScale??=b.headGoal;
   Object.assign(b,{actor:cache[index],goal:q.pos,slot:q.slot,themed:!!q.themed,hp:q.hp,low,flat,move,leanGoal:q.lean||0,pullGoal:q.pull||0,slideGoal:!!q.sliding,cantGoal:q.slot===3&&!!q.canted,inspectGoal:!!q.inspecting,shield:q.shield,spinPitch:q.spinPitch});
   next.push(b);
 }
 for(let i=0;i<2;i++)for(let j=used[i];j<avatars[i].length;j++)avatars[i][j].root.visible=false;
 if(state.coop){a.allies=next;syncRaid(state,me,first)}
 else a.bots=next;
 if(!first)return;
 hud.prepareMap(a);render(0);
 if(state.id===state.host)start(true);
 else{
   $('pause').querySelector('h2').textContent=state.coop?'小队就绪':'对战就绪';
   $('resume').querySelector('strong').textContent=state.coop?'加入行动':'进入对战';
   $('objective').textContent=state.coop?'困难合作　·　血量上限 '+a.maxHp+'　·　清除全部守卫':teamOrigin(me.team)+'　·　对局已开始';
   pauseAt=performance.now();ui('paused');
 }
}
function animateTrack(b,dt){
   const [x,y,z,yaw]=b.goal,turn=Math.PI-yaw-b.angle;
   const u=b.blend>dt?dt/b.blend:1;
   b.x+=(x-b.x)*u;b.y+=(y-b.y)*u;b.z+=(z-b.z)*u;
   b.extra+=Math.max(0,dt-b.blend);
   b.blend=Math.max(0,b.blend-dt);
   const remain=b.blend/b.span;
   const tail=b.extra&&b.hp?1-Math.exp(-b.extra/b.tail):0;
   b.drawX=b.x+b.offsetX*remain+b.foreX*tail;
   b.drawZ=b.z+b.offsetZ*remain+b.foreZ*tail;
   b.angle=b.spinPitch!=null?Math.PI-yaw:b.angle+ease(0,Math.atan2(sin(turn),cos(turn)),24,dt);
   return u;
}
function animatePeers(dt,peers=a.bots){
 for(const b of peers){
   const facing=b.angle-(b.turn||0),u=animateTrack(b,dt);
   b.formCd=Math.max(0,b.formCd-dt);b.size=bodyScaleAt(b.form,b.formCd);
   b.headScale=Math.abs(b.headScale-b.headGoal)<.001?b.headGoal:ease(b.headScale,b.headGoal,19,dt);
   // Keep body rotation continuous even across a 180° target switch.
   b.turn=b.hp&&b.spinPitch!=null?(b.angle-facing+dt*suitTurnRate+TAU)%TAU:0;
   b.lean=ease(b.lean,b.hp?b.leanGoal:0,25,dt);
   b.slidePose=ease(b.slidePose||0,b.hp&&b.slideGoal?1:0,20,dt);
   b.cant=ease(b.cant||0,b.hp&&b.cantGoal?1:0,17,dt);
   // Complete the last reaching pose on release instead of replaying
   // the whole pull backwards if the final network sample was dropped.
   if(!b.hp)b.pull=0;
   else if(b.pullGoal)b.pull+=(b.pullGoal-b.pull)*u;
   else if(b.pull)b.pull=b.pull+dt*4.6>=1?0:b.pull+dt*4.6;
   b.phase+=dt*b.move*10;
   b.hit=Math.max(0,b.hit-5*dt);b.flash=Math.max(0,b.flash-11*dt);
   if(b.ringDelay>0&&(b.ringDelay-=dt)<=0)audio.play('iceRing',b.ringVolume,b.ringPan);
   b.swing=Math.max(0,(b.swing||0)-dt);
   b.inspect=ease(b.inspect||0,b.hp&&b.inspectGoal?1:0,9,dt);
   b.pumping=Math.max(0,(b.pumping||0)-dt);
   if(!b.hp)b.dead=Math.min(1,b.dead+dt*1.27);
 }
}
// Both modes confirm hits through one cue. In a room only the host can
// award a head hit. The shooter hears one chime, even for a finishing hit.
function confirmedHit(head,kill,heavy=false,factor=1,pump=false,shield=null){
 // Confirm once per trigger pull. A mixed pellet group keeps the window cue.
 a.visor=!!shield?.pane;a.brokeGuard=!!shield?.broke;
 a.deflect=shield?(shield.broke?.48:shield.pane?.38:.30):0;
 if(shield){
   audio.play(shield.pane?'visor':'deflect',.86);
   if(shield.broke)audio.play('crack',.58,0,.055);
 }
 a.hits++;a.fatal=kill;a.marker=head?.255:.19;a.heavyHead=head&&heavy;a.headFactor=factor;
 if(head){
   a.headMark=.39;
   audio.play('head');
 }else{
   // A finish has a dedicated cue. Keep its impact, skip the generic bell.
   a.headMark=0;
   if(kill&&!pump)audio.play('kill');
   else if(!shield)audio.play('hit');
 }
}
function selection(slot){
 return slot===3&&settings.awmSkin===1?'arc':slot===0&&settings.skin===2?'frost':null;
}
function finishSound(kind,fallback){return kind==='arc'?'arcFire':kind==='frost'?'iceFire':fallback}
function finishGuard(b,kind,origin=p.peek||p){
 if(!b||b.vaporized)return;
 b.vaporized=true;finishFX.start(b,L,kind,origin);
}
function finishMedal(kind,head){
 a.award=null;a.feed=0;
 const previous=a.skinMark;
 const chain=previous?.kind===kind&&previous.age<3.5?previous.chain+1:1;
 a.skinMark={kind,head,chain,age:0,scoped:a.slot===3&&a.opticView?.open>.6};
 audio.play(kind==='arc'?'arcKill':'iceKill',head?.59:.83);
}
function igniteTurbine(b){
 if(!b||b.vaporized)return;
 b.vaporized=true;turbines.start(b,L);
}
function turbineAward(count,head,fresh,refills){
 // Room effects can arrive after a switch or after the last shell queued a reload.
 // Refresh the timer without stacking speed, and always credit the actual KRM.
 if(a.hp>0){
   const pump=a.weapons[4];
   a.rushEnd=a.t+guerrilla.duration;
   a.rushShells=Math.min(pump.cap-pump.mag,refills);
   pump.mag+=a.rushShells;
   if(a.rushShells&&a.slot===4)autoLoad=0;
 }
 const prev=a.award,chain=(prev&&prev.age<3.5?prev.chain:0)+count;
 const bonus=[];
 if(chain>1)bonus.push(chain===2?'双杀':chain===3?'三连杀':chain===4?'四连杀':chain+' 连杀');
 if(fresh)bonus.push('一枪秒了');
 if(head)bonus.push('精准消灭');
 // Use actual eliminations, never an extra bonus in the team score.
 a.skinMark=null;a.award={age:0,count,chain,head,fresh,bonus};
 a.feed=0;
 audio.play('medal',head?.62:.88);
}
// Damage and interception come from the host. Predict only the shooter's
// brief streak locally; a single receipt supplies all clients' surface marks.
function roomBallistics(e,gun,kind){
 const [x,y,z]=e.origin,own=e.source===(a.party?.id||a.pvp?.id||'solo');
 const rays=gun.pump?scatterRays(gun,e.dir,e.tight):[e.dir];
 const socket=!own&&(a.party?a.allies:a.bots).find(q=>q.id===e.source)?.actor.muzzle;
 let impacts=0;
 for(let i=0;i<rays.length;i++){
   const stopped=!!(e.intercepted&(1<<i))||!gun.pump&&!!e.target;
   if(stopped&&own)continue;
   const d=new T.Vector3(...rays[i]).normalize();
   const dist=stopped?e.dist:L.trace(x,y,z,d.x,d.y,d.z,gun.reach);
   if(!own)instantTrace(x,y,z,d,dist,gun,kind,socket);
   if(!stopped&&dist<gun.reach){
     ballistics.impact(x,y,z,d,dist,gun);
     if(impacts++<(gun.pump?6:1))dust(x+d.x*(dist-.04),y+d.y*(dist-.04),z+d.z*(dist-.04),gun.pump?2:5,kind);
   }
 }
 if(impacts&&own)audio.play('impact',gun.pump?.25:.32);
}
// Hard PvE uses the same authoritative combat for offline and hosted rounds.
// Only recoil and streaks are predicted here. The combat receipt applies once.
function positionOperator(){
 const q=a.operator;
 q.pos[0]=p.x;q.pos[1]=p.y;q.pos[2]=p.z;q.pos[3]=p.angle;
 q.pos[4]=p.poseLow??p.low;q.pos[5]=p.poseFlat??p.flat;q.pos[6]=a.move;q.peek=p.peek;
}
function hardShoot(axis,gun){
 if(!gun.melee){
   const {x,eye:y,z}=p.peek||p;
   const rays=gun.pump?scatterRays(gun,axis,a.ads>.7):[axis];
   for(const ray of rays){
     const d=new T.Vector3(...ray),wall=L.trace(x,y,z,d.x,d.y,d.z,gun.reach);
     const {end}=ballisticContact({x,y,z,dir:d},0,wall,a.bots,null,L);
     instantTrace(x,y,z,d,end,gun,selection(a.slot),vm);
   }
 }
 if(a.party){sendPose(axis,a.slot);return}
 positionOperator();
 a.wave.fire(a.operator,axis,a.slot,a.ads>.7,!!selection(a.slot),a.t);
 copyOperator();
}
function hardInteract(action,index){
 if(a.party){match.interact(action,index);return}
 positionOperator();
 if(action==='pickup')a.wave.pickup(a.operator,index);
 else a.wave.douse(a.operator);
 copyOperator();
}
function fireState(burning,wet){
 if(burning&&!a.burn){a.burn={started:a.t};audio.play('flare',.45)}
 if(!burning)a.burn=null;
 if(wet&&a.douse&&Math.ceil(a.douse*2)>Math.ceil(wet*2))audio.play('pat',.57);
 a.douse=wet;
}
function copyOperator(){
 const q=a.operator;
 a.hp=q.hp;a.kills=a.wave.kills;
 fireState(q.burning,Math.max(0,(q.wet||0)-a.wave.time));
 if(a.wave.pending)applyRaidEvents(a.wave.drain());
}
function guardCue(b,name){
 const dx=b.x-p.x,dz=b.z-p.z,d=hypot(dx,dz,b.y-p.y)||1;
 const reach=name==='deep'||name==='lock'?72:name==='roll'||name==='knife'?14:30;
 if(d>reach)return;
 const clip=({lock:'arcAim',roll:'step2',knife:'swap'})[name]||name;
 audio.play(clip,clamp(1.04-d/reach,.09,.76),(dx*cos(p.angle)+dz*sin(p.angle))/d);
}
function normalBurst(b,aim,spread,damage,reach,sound){
 const jitter=()=>(rand()*2-1)*spread;
 const d=new T.Vector3(aim.dx+jitter(),aim.dy+jitter(),aim.dz+jitter()).normalize();
 trail(b.x,b.y+1.37*b.size,b.z,d,reach,false,damage,null,null,b.actor.muzzle);
 guardCue(b,sound);
}
function raidShot(e,own){
 const [,,id,slot,origin,dir,tight,themed,intercepted,dist,rows,refills]=e;
 const gun=a.weapons[slot],kind=themed?(slot===3?'arc':slot===0?'frost':null):null;
 const [x,y,z]=origin,speaker=a.allies.find(b=>b.id===id);
 if(!gun.melee)roomBallistics({origin,source:id,dir,tight,target:!!intercepted,intercepted,dist},gun,kind);
 if(!own&&speaker){
   speaker.flash=gun.melee?0:1;speaker.slot=slot;speaker.themed=!!kind;
   if(gun.melee)speaker.swing=.34;
   if(gun.pump)speaker.pumping=.69;
   guardCue(speaker,finishSound(kind,gun.melee?'swish':gun.pump?'scatter':gun.optic?'deep':'enemy'));
 }
 if(!rows.length)return;
 let wins=0,critical=null,shield=false,broke=false,pane=false,fresh=false,last=null;
 for(const [index,flags] of rows){
   const b=a.bots[index];
   if(flags&1)critical=b;
   if(flags&4){shield=true;b.glint=1;pane||=!!(flags&8);broke||=!!(flags&32)}
   if(flags&64){b.hit=1;b.headHit=!!(flags&1)}
   if(flags&2){
     last=b;wins++;fresh||=!!(flags&16);
     if(gun.pump)igniteTurbine(b);
     if(kind)finishGuard(b,kind,{x,eye:y,z});
   }
 }
 if(!own)return;
 confirmedHit(!!critical,!!wins,critical?.role==='heavy',critical?headFactor(critical.pattern?.head,gun.headBonus):1,gun.pump||!!kind,shield?{pane,broke}:null);
 if(wins&&gun.pump)turbineAward(wins,!!critical,fresh,refills);
 else if(wins&&kind)finishMedal(kind,!!critical);
 else if(wins){
   a.skinMark=null;a.feed=2.3;
   a.feedText=(critical?'精准命中   ·   ':'已清除   ·   ')+(last.pattern?.name||['巡逻守卫','警戒守卫','精英守卫'][last.type]);
 }
}
function applyRaidEvents(list){
 if(!a.hard||!list.length)return;
 const self=a.party?.id||'solo';
 for(const e of list){
   const [seq,type,id,key,origin,dir,dist,wall]=e;
   if(a.raidSeen.has(seq)||seq<=a.serial-128)continue;
   a.raidSeen.add(seq);a.serial=Math.max(seq,a.serial);
   if(type==='s'){
     if(station.supplies[key])station.supplies[key].mesh.visible=false;
     if(id===self){
       for(const g of a.weapons){g.mag=g.cap;g.stock=g.reserve}
       a.reload=-1;autoLoad=a.pumpLoad=0;
       audio.play('pickup');tip((origin?'生命 +'+origin+'  ·  ':'')+'弹匣和备弹已补满');
     }
     continue;
   }
   if(mode!=='playing')continue;
   if(type==='p'){raidShot(e,id===self);continue}
   if(type==='c'){guardCue(a.bots[id],key);continue}
   if(type==='e'){
     const shooter=a.bots[id],[x,y,z]=origin,d=new T.Vector3(...dir);
     guardCue(shooter,key);shooter.flash=1;
     instantTrace(x,y,z,d,dist,null,null,shooter.actor.muzzle);
     if(wall&&hypot(x-p.x+d.x*dist,z-p.z+d.z*dist)<24){
       ballistics.impact(x,y,z,d,dist,null);
       dust(x+d.x*(dist-.04),y+d.y*(dist-.04),z+d.z*(dist-.04),2);
     }
   }else if(type==='h'){
     if(id===self){
       const b=a.bots[key];
       if(b)a.from=Math.atan2(b.x-p.x,p.z-b.z);
       a.hurt=.52;if(origin)a.headHurt=.42;
       if(a.t-a.lastHurt>.11)audio.play('hurt');
       a.lastHurt=a.t;
     }else{
       const target=a.allies.find(b=>b.id===id);
       if(target)target.hit=1;
     }
   }else if(type==='w'&&id===self){audio.play('clear',.65);tip('火已扑灭',1.15)}
 }
 if(a.raidSeen.size>160)for(const n of a.raidSeen)if(n<=a.serial-128)a.raidSeen.delete(n);
}
function syncRaid(state,me,first){
 const [seed,ms,kills,boxes,status,rows,events]=state.raid;
 if(a.seed!==seed)placeSupplies(mission.drops(L,seed));
 a.seed=seed;a.kills=kills;a.missionTime=ms/1000;
 const [burn,wet]=status[state.players.indexOf(me)];
 fireState(burn,wet/100);
 for(const [i,s] of station.supplies.entries())s.mesh.visible=i<mission.supplyCount(L)&&!(boxes&(1<<i));
 if(rows){
   const duration=clamp((ms-(a.aiStamp||0))*.001,.035,.115);
   a.aiStamp=ms;
   for(const b of a.bots){
     const row=rows[b.idx];
     if(!row){
       b.hp=b.jet=b.charge=b.hot=b.flash=b.field=b.screen=0;
       b.showRole=false;b.dead=Math.max(.001,b.dead);continue;
     }
     const [x,y,z,angle,hp,flags,progress,low,u,v,w]=row;
     b.tx=x*.01;b.ty=y*.01;b.tz=z*.01;b.yaw=angle*.001;b.remaining=duration;
     if(first){b.x=b.tx;b.y=b.ty;b.z=b.tz;b.angle=b.yaw}
     b.hp=hp;b.stage=raidStages[flags&7];b.showRole=!!(flags&8);b.alert=+(!!(flags&16));
     if(flags&32)b.flash=1;
     if(flags&64)b.hit=1;
     b.move=+(!!(flags&128));b.progress=progress*.01;b.low=low*.01;
     b.charge=b.stage==='wind'?b.progress:b.stage==='act'?1:0;
     if(b.role==='shield'){b.field=u;b.reset=v/50;b.aimPitch=w/100;b.pulse=b.flash*.68}
     if(b.role==='flame'){if(u&&!b.jet)b.jetTime=a.t;b.jet=u/100;b.jetPitch=v/100}
     if(b.roof)b.aimPitch=u/100;
     if(b.role==='ninja'){
       b.slash=clamp((u||0)/100);
       b.rollSpan=clamp((v||0)/100,.26,.38);
       b.restSpan=w?clamp(w/100,.4,.6):b.pattern.rest;
     }
   }
 }
 applyRaidEvents(events);
}
function animateRaid(dt){
 for(const b of a.bots){
   b.hit=Math.max(0,b.hit-dt*4.65);b.flash=Math.max(0,b.flash-dt*11);
   if(!b.hp){b.dead=Math.min(1,b.dead+dt*1.27);continue}
   if(b.remaining>0){
     const t=Math.min(dt/b.remaining,1),dx=(b.tx-b.x)*t,dz=(b.tz-b.z)*t;
     b.x+=dx;b.z+=dz;b.y+=(b.ty-b.y)*t;
     b.angle+=Math.atan2(sin(b.yaw-b.angle),cos(b.yaw-b.angle))*t;
     b.phase+=hypot(dx,dz)*(b.role==='ninja'?2.87:5.05);b.remaining-=dt;
   }
   if(b.role==='shield'){
     b.glint=Math.max(0,b.glint-dt*4.6);b.screen=ease(b.screen,b.field>0?1:0,13,dt);
   }else if(b.role==='heavy'){b.hot=b.charge;b.barrel=(b.barrel+dt*(b.hot*27+.29))%TAU}
   else if(b.role==='ninja'){
     // Interpolate short poses between the host's guard snapshots. Damage stays on the host.
     const s=b.pattern,duration=b.stage==='roll'?b.rollSpan:b.stage==='wind'?s.wind:b.stage==='act'?s.live:b.stage==='rest'?(b.restSpan??s.rest):0;
     if(duration)b.progress=clamp(b.progress+dt/duration);
     b.slash=Math.max(0,(b.slash||0)-dt/s.slash);
   }
 }
}
function followSquad(){
 a.follow=a.allies.find(b=>b.hp>0);
 if(!a.follow)return;
 const b=a.follow;
 p.x=b.drawX;p.z=b.drawZ;p.y=b.y;p.eye=b.y+(1.65-.56*b.low-.64*b.flat)*(b.size||1);
 p.angle=Math.PI-b.angle;p.pitch=0;p.peek=null;
 p.ride=p.climb=null;p.grip=0;
 a.zone=L.zoneAt(p.x,p.z,p.y);
}
function roomEffect(e){
 if(!a.pvp||mode!=='playing')return;
 const [x,y,z]=e.origin;
 const pump=a.weapons[e.slot].pump;
 const kind=e.themed===true?(e.slot===3?'arc':e.slot===0?'frost':null):null;
 if(!a.weapons[e.slot].melee)roomBallistics(e,a.weapons[e.slot],kind);
 if(e.source===a.pvp.id){
   if(e.target){
     const wins=Number(e.kill)+(e.also||[]).filter(([,flags])=>flags&2).length;
     confirmedHit(e.head===true||!!e.also?.some(([,flags])=>flags&1),wins>0,false,1,pump||!!kind);
     if(wins&&pump)turbineAward(wins,!!(e.head&&e.kill||e.also?.some(([,flags])=>flags===3)),e.fresh===true,e.refills||0);
     else if(wins&&kind)finishMedal(kind,e.head===true);
     else if(wins){a.skinMark=null;a.feedText='我方得分  +'+wins;a.feed=1.6}
   }
 }else{
   const b=a.bots.find(q=>q.id===e.source);if(!b)return;
   const item=a.weapons[e.slot],close=item.melee;
   b.flash=close?0:1;b.slot=e.slot;b.themed=!!kind;
   if(close)b.swing=.34;
   if(item.pump)b.pumping=.69;
   const d=hypot(x-p.x,y-p.eye,z-p.z),reach=close?6:item.optic?56:35;
   if(d<reach||e.target===a.pvp.id||e.also?.some(([id])=>id===a.pvp.id)){
     const volume=clamp(1-d/reach,.04,.85),pan=((x-p.x)*cos(p.angle)+(z-p.z)*sin(p.angle))/(d||1);
     audio.play(finishSound(kind,close?'swish':item.pump?'scatter':item.optic?'deep':'enemy'),volume,pan);
     // Coalesce successive reports per shooter. No extra network messages.
     if(kind==='frost'){b.ringDelay=.166;b.ringVolume=volume*.47;b.ringPan=pan}
   }
 }
 function feedback(id,head,kill){
   if(id===a.pvp.id){
     a.from=Math.atan2(x-p.x,p.z-z);a.hurt=.52;audio.play('hurt');
     if(head)a.headHurt=.42;
     if(kill&&pump)turbines.start(p,L);
     if(kill&&kind)finishFX.start(p,L,kind,{x,eye:y,z});
   }else{
     const target=a.bots.find(b=>b.id===id);
     if(target){target.hit=1;target.headHit=!!head}
     if(kill&&pump)igniteTurbine(target);
     if(kill&&kind)finishGuard(target,kind,{x,eye:y,z});
   }
 }
 if(e.target)feedback(e.target,e.head,e.kill);
 if(e.also)for(const [id,flags] of e.also)feedback(id,flags&1,flags&2);
}
function roomResult(state){
 if(mode==='result')return;
 if(panel.open)panel.close();
 roomUI.hide();
 if(state.coop){
   a.party=state;const won=state.winner===0;
   ui('result');audio.play(won?'victory':'defeat');
   $('resultEn').textContent='困难合作 · '+(won?'守卫已全部清除':'小队全员阵亡');
   $('resultTitle').textContent=won?'行动成功':'行动失败';
   $('retry').querySelector('strong').textContent=state.id===state.host?'返回房间':'等待房主返回房间';
   $('stats').innerHTML='<span>全队清除<b>'+Number(state.raid?.[2]??a.kills)+' / '+a.bots.length+'</b></span><span>个人清除<b>'+Number(state.kills)+'</b></span><span>行动用时<b>'+hud.clock(Number(state.raid?.[1]??0)/1000)+'</b></span>';
   return;
 }
 a.pvp=state;
 // The results screen stops simulation, including the winning KRM burst.
 turbines.finish(p);
 const draw=state.winner===-1,won=state.winner===state.team;
 ui('result');audio.play(draw?'click':won?'victory':'defeat');
 $('resultEn').textContent=state.reason;
 $('resultTitle').textContent=draw?'平局':won?'对战胜利':'对战失利';
 $('retry').querySelector('strong').textContent=state.id===state.host?'返回房间':'等待房主返回房间';
 $('stats').innerHTML='<span>橙队 / 蓝队<b>'+Number(state.scores[0])+' : '+Number(state.scores[1])+'</b></span><span>个人击败<b>'+Number(state.kills)+'</b></span><span>个人阵亡<b>'+Number(state.deaths)+'</b></span>';
}
for(const id of ['normal','hard'])$(id).onclick=()=>{
 hardPicked=id==='hard';
 $('normal').setAttribute('aria-pressed',String(!hardPicked));
 $('hard').setAttribute('aria-pressed',String(hardPicked));
 previewMap(selected,false);
 chooseMap(selected);
 if(ready&&hardPicked)prepareHard(activeWorld);
};
$('start').onclick=()=>{
 if(broken){start();return}
 if(hardPicked)modeGuide.open('hard',(maxHp,online,randomStart)=>online?roomUI.open(maxHp,randomStart):start(false,{maxHp,randomStart}));
 else modeGuide.open('solo',()=>start());
};
$('retry').onclick=()=>match?match.returnToRoom():start(false,a.hard?{maxHp:a.baseHp,randomStart:a.randomStart}:null);
$('resume').onclick=()=>start(true);
for(const el of document.querySelectorAll('[data-home]'))el.onclick=()=>match?leaveRoom():ui('home');
document.addEventListener('pointerlockchange',()=>{
 if(document.pointerLockElement===view){lockSeen=true;if(mode!=='playing')document.exitPointerLock()}
 else if(lockSeen&&mode==='playing')pause();
});
window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
document.addEventListener('contextmenu',e=>{if(mode==='playing')e.preventDefault()});
if(!touch)controls.listenMouse(view,()=>lockSeen&&mode==='playing'&&!a.bigMap&&a.hp>0,(dx,dy)=>{
 const k=.0021*settings.sens/100*(a.slot===3?1/opticalScale():1-a.ads*.37);
 p.angle+=dx*k;p.pitch=clamp(p.pitch-dy*k,-1.46,1.46);
 a.swayX=clamp(a.swayX+dx*.014,-1,1);a.swayY=clamp(a.swayY+dy*.018,-1,1);
});
view.addEventListener('mousedown',e=>{
 if(touch||mode!=='playing'||panel.open||$('roomPanel').open)return;
 e.preventDefault();
 if(!document.pointerLockElement&&a.hp>0&&!a.bigMap)lock();
 pressCommand('Mouse'+e.button);
});
window.addEventListener('mouseup',e=>{
 if(touch)return;
 if(mode==='playing')e.preventDefault();
 releaseCommand('Mouse'+e.button);
});
window.addEventListener('auxclick',e=>{if(mode==='playing')e.preventDefault()});
function railAhead(jumping=false){
 const right=down('KeyD')-down('KeyA'),forward=down('KeyW')-down('KeyS');
 if(jumping&&!right&&!forward)return null;
 const angle=p.angle+Math.atan2(right,forward);
 return L.vaultPlan(p,a.bots,angle,jumping);
}
function beginPull(plan){
 plan.eye0=p.y+(p.eye-p.y)/p.size;p.mantle=plan;p.release=null;p.vx=p.vy=p.vz=0;a.mantleHint=null;
 p.onGround=false;p.vaultUntil=p.grabUntil=0;
 endInspect();stopFire();mouseAim=false;autoLoad=0;a.reload=-1;a.contact=a.swing=0;
 audio.play('step',.39);
}
window.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||(mode==='home'&&!$('brief').hidden))return;
 if(mode!=='playing'){
   if(mode==='paused'&&e.code==='Escape'&&performance.now()-pauseAt>380&&!e.repeat)start(true);
   if(e.code==='Enter'&&!e.repeat&&!e.target.closest('button')){e.preventDefault();if(mode==='result')$('retry').click();else if(mode==='home')$('start').click();else start(mode==='paused')}
   return;
 }
 if(['F11','F12','PrintScreen'].includes(e.code))return;
 e.preventDefault();if(e.repeat)return;
 if(e.code==='Escape'){pause();return}
 if(a.hp>0&&!a.complete&&!a.bigMap){
   const id=a.actions.press(e,p);
   if(id){
     actionPopups.update(id,a.actions[id],!!(a.pvp||a.party));
     if(a.actions[id]){
       audio.announce(id);
       if(a.pvp||a.party)match.announce(id);
     }
   }
 }
 pressCommand(e.code);
});
function releaseCommand(raw){
 a?.actions.release(raw);
 const code=controls.release(raw);if(!code)return;
 keys.delete(code);
 if(code==='Mouse2'&&!settings.aimMode)mouseAim=false;
 if(code==='Mouse0')fireHeld=false;
 if(a&&code==='Tab')a.bigMap=false;
}
function showForm(form){
 audio.play('click',.7);
 tip(form<0?'缩小  ·  体型 ⅓  /  移速 ×'+formSkill.shrinkSpeed:'巨化  ·  生命 ×5  /  跳高 ×'+L.jump.giantHeight+'  /  移速 ×0.7',1.8);
}
function useForm(form){
 if(a.complete||!a.hp)return;
 const cd=formWait(a,form);
 if(cd>0){
   tip((form<0?'缩小':'巨化')+'冷却中  ·  '+Math.ceil(cd)+' 秒后可用',1.2);return;
 }
 if(a.form&&formTime(a)>0){
   tip('当前变身结束后可用  ·  剩余 '+Math.ceil(formTime(a))+' 秒',1.2);return;
 }
 if(a.pvp||a.party){match?.morph(form);return}
 const owner=a.operator||a;
 if(!beginForm(owner,form,a.t))return;
 updateForm(0);showForm(form);
}
function updateForm(dt){
 if(a.pvp||a.party){
   // Interpolate only visual time. The host owns health, duration and cooldown.
   a.formCd=Math.max(0,a.formCd-dt);
   a.shrinkCd=Math.max(0,formWait(a,-1)-dt);
   a.growCd=Math.max(0,formWait(a,1)-dt);
   p.size=bodyScaleAt(a.form,a.formCd);
 }else{
   const owner=a.operator||a;
   advanceForm(owner,a.t);
   a.form=owner.form||0;a.formCd=owner.formCd;p.size=owner.size;
   a.shrinkCd=owner.shrinkCd;a.growCd=owner.growCd;
   if(a.operator)a.hp=owner.hp;
   a.maxHp=healthLimit(owner,a.baseHp);
 }
 // Expand the movement radius only when clear. Never push the player out of
 // a corner as the skill ends. Air grabs use the normal reach even while enlarged.
 const want=.36*p.size;
 if(want<=p.radius||L.can(p.x,p.z,p.y,want,null,p.low,p.highJump,p.airBoost))p.radius=want;
 // A player may finish a climb close to a wall while enlarged.
 if(p.radius>.36&&(p.climb||p.ride||p.mantle||p.release||!L.can(p.x,p.z,p.y,p.radius,null,p.low,p.highJump,p.airBoost)))p.radius=.36;
}
function fitFormView(dt){
 const s=p.size;
 p.poseLow=p.low;p.poseFlat=p.flat;
 if(s===1){p.autoDuck=0;return}
 let ceiling=Infinity;
 if(s>1){
   ceiling=L.overhead(p.x,p.z,.36,p.y)-p.y-.06;
   const need=Math.max(0,1.86-ceiling/s);
   p.autoDuck=Math.max(need,(p.autoDuck||0)-dt*3.8);
   p.poseLow=Math.max(p.low,clamp(p.autoDuck/.56));
   p.poseFlat=Math.max(p.flat,clamp((p.autoDuck-.56)/.64));
 }
 const offset=p.eye-p.y-.56*(p.poseLow-p.low)-.64*(p.poseFlat-p.flat);
 p.eye=p.y+Math.max(.1,Math.min(ceiling,s*offset));
}
function pressCommand(raw){
 const code=controls.press(raw);if(!code)return;
 keys.add(code);
 if(code==='KeyL'){pause();return}
 if(code==='Tab'){endInspect();cancelSlide(p);a.actions.clear();actionPopups.clear();a.bigMap=true;a.mapFloor=0;stopFire();mouseAim=false;a.contact=a.swing=0}
 if(a.bigMap){
   if(!L.arena&&/^Digit[123]$/.test(code))a.mapFloor=+code.slice(-1);
   return;
 }
 if(a.hp<=0)return;
 if(code==='KeyO'||code==='KeyP'){useForm(code==='KeyO'?-1:1);return}
 if(code==='KeyG'&&a.pvp){useScan();return}
 // One press commits the action. Repeated F cannot reset the timer or
 // trigger a nearby traversal while the hands are occupied.
 if(code==='KeyF'&&a.burn&&!a.complete){
   if(!a.douse){
     endInspect();stopFire();mouseAim=false;autoLoad=0;a.reload=-1;a.contact=a.swing=0;
     cancelSlide(p);a.douse=2;audio.play('pat',.72);
     if(a.hard)hardInteract('douse');
   }
   return;
 }
 if(p.mantle||p.release||a.douse)return;
 if(p.climb||p.ride){
   if(code==='KeyF'&&!a.bigMap&&!a.complete){
     (p.climb||p.ride).dir*=-1;audio.play('click',.55);
   }
   return;
 }
 if(code==='KeyY'){requestInspect();return}
 if(code==='Mouse0'||code==='Mouse2')endInspect();
 if(code==='Mouse0'&&a.reload>=0&&a.weapons[a.slot].pump&&a.weapons[a.slot].mag){
   // Each completed insert is usable immediately. No partial shell credit.
   a.reload=-1;autoLoad=0;a.pumpLoad=0;
 }
 if(code==='Mouse2'&&!a.weapons[a.swapT?a.newSlot:a.slot].melee&&!a.complete)mouseAim=settings.aimMode?!mouseAim:true;
 if(code==='Mouse0'&&!a.complete&&a.reload<0&&!a.swapT){
   fireHeld=a.weapons[a.slot].auto;
   queued=fireHeld?0:.135;
   if(a.cooldown<=0)shoot();
 }
 if(code==='KeyV')setZoom(a.zoom===3.5?7.25:a.zoom===7.25?1.25:3.5);
 if(code==='KeyC'&&(a.swapT?a.newSlot:a.slot)===3)setZoom(a.zoom===1.25?a.scopePower:1.25);
 if(code==='KeyC'&&a.weapons[a.slot].autoDelay&&!a.swapT&&!a.complete){
   const gun=a.weapons[a.slot];
   stopFire();gun.auto=!gun.auto;
   tip('开火模式  /  '+(gun.auto?'全自动':'单点'),1.1);
   audio.play('click',.65);
 }
 if(!a.bigMap&&!a.complete){
   if(code==='KeyF'||code==='Space'){
     const gate=code==='KeyF'&&L.devices?.near(p.x,p.y,p.z);
     if(gate){
       endInspect();
       if(a.pvp||a.party){
         sendPose(undefined,a.slot,true);
         match.interact('staff',gate.id);
       }else gate.swipe();
       return;
     }
     const rig=L.east.machine?.near(p),ladder=rig||L.lab.ladder;
     const dir=ladder.near(p),line=L.extra.nearRope(p);
     // Space continues an upward approach from the deck. Only interact
     // deliberately to descend, so jumps from the roof stay available.
     const stepOntoRig=rig&&dir>0&&rig.side*cos(p.angle)>.5&&!p.prone&&!p.slide;
     if((code==='KeyF'&&(dir||line))||stepOntoRig){
       cancelSlide(p);
       endInspect();stopFire();mouseAim=false;a.contact=a.swing=0;
       if(dir)ladder.mount(p,dir);else L.extra.mountRope(p,line);
       audio.play('click',.69);
       return;
     }
   }
   if(code==='KeyZ'&&p.onGround){cancelSlide(p);p.prone=!p.prone}
   if(code==='ControlLeft'){
     if(!mouseAim&&down('ShiftLeft')&&down('KeyW')&&!down('KeyS')&&startSlide(a))audio.play('slide',.68);
     p.prone=false;
   }
   if(code==='Space'&&p.onGround&&!p.slide&&!p.prone&&!down('ControlLeft')&&p.low<.65&&p.flat<.18){
     const plan=railAhead()||!a.swapT&&L.mantlePlan(p,a.bots);
     if(plan)beginPull(plan);
     else{
       p.highJump=a.form===1;
       p.vy=p.highJump?L.jump.giantSpeed:L.jump.speed;
       p.onGround=false;p.vaultUntil=a.t+.34;p.jumpY=p.y;p.grabUntil=0;
     }
   }else if(code==='Space'&&!p.onGround&&!p.slide&&!p.prone&&!down('ControlLeft')){
     // Only a new jump press in the air arms a grab. Allow a slightly early tap.
     p.grabUntil=a.t+.24;
   }
 }
 if(code==='KeyR')reload();
 if(/^Digit[1-5]$/.test(code))switchTo(+code.slice(-1)-1);
}
// Keep the chosen optic separate from the trigger. Swapping sights while
// aiming never synthesises a right click or releases a held button.
function setZoom(n){
 if((a.swapT?a.newSlot:a.slot)!==3||a.douse||p.climb||p.ride||p.mantle||a.hp<=0||a.bigMap||a.complete||a.zoom===n)return;
 const side=+(n===1.25);
 if(!side)a.scopePower=n;
 a.focus=!a.swapT&&a.ads>.001?{from:a.lens,roll:a.cant,time:0,duration:Math.abs(a.cant-side)>.01?.245:.145}:null;
 if(!a.focus){a.lens=n;a.cant=side}
 a.zoom=n;a.zoomTip=1.16;audio.play(settings.awmSkin?'arcAim':'click',.7);
}
function opticalScale(){
 return a.slot===3?Math.exp(Math.log(a.lens)*a.ads*a.ads*(3-2*a.ads)):1;
}
let mapScrollAt=-Infinity,zoomScrollAt=-Infinity,zoomScrollDir=0;
window.addEventListener('wheel',e=>{
 if(mode!=='playing'||!e.deltaY||e.defaultPrevented||document.querySelector('dialog[open]'))return;
 e.preventDefault();
 if(Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
 const dir=Math.sign(e.deltaY),now=performance.now();
 if(a.bigMap){
   if(L.arena||now-mapScrollAt<110)return;
   mapScrollAt=now;
   const current=a.mapFloor||hud.onFloor(p);
   a.mapFloor=(current+2-dir)%3+1;
   return;
 }
 if(a.hp<=0||a.complete||a.douse||p.climb||p.ride||p.mantle||p.release)return;
 const slot=a.swapT?a.newSlot:a.slot;
 if(slot===3&&mouseAim){
   if(dir===zoomScrollDir&&now-zoomScrollAt<105)return;
   zoomScrollDir=dir;zoomScrollAt=now;
   setZoom(dir<0?(a.zoom===1.25?3.5:7.25):(a.zoom===7.25?3.5:1.25));
   return;
 }
 // Debounce small trackpad tails while counting individual wheel notches
 // even during a swap. An older host may only offer the first four slots.
 const tail=e.deltaMode===0&&Math.abs(e.deltaY)<40&&a.wheelDir===dir&&now-a.wheelAt<95;
 a.wheelAt=now;a.wheelDir=dir;
 if(tail)return;
 const count=a.pvp?.armory===4?4:a.weapons.length;
 switchTo((slot+dir+count)%count);
},{passive:false});
window.addEventListener('keyup',e=>releaseCommand(e.code));
const down=(key)=>keys.has(key)?1:touch?.axis(key)||0;
const inspectSeconds=[3.12,2.72,2.9,3.38,3.64];
function endInspect(){a.inspect=0;a.inspectQueued=false}
function requestInspect(){
 if(a.inspect||a.inspectQueued){endInspect();return}
 if(a.complete||a.reload>=0||a.douse||a.bigMap||p.slide||p.ride||p.mantle||p.climb||p.release||
    fireHeld||queued>0||a.hp<=0||down('Mouse0')||down('Mouse2'))return;
 // Fast 5 → Y input and the end of a pump cycle should not lose the key.
 if(a.swapT||a.cycle||a.swing){a.inspectQueued=true;return}
 a.inspectQueued=false;mouseAim=false;a.zoomTip=0;
 a.inspect=.00001;audio.play('cloth',.69);
}
function advanceInspect(dt,gun){
 if(!a.inspect&&!a.inspectQueued)return;
 if(a.hp<=0||a.complete||a.reload>=0||a.douse||a.bigMap||p.slide||p.climb||p.ride||p.mantle||p.release){endInspect();return}
 if(a.inspectQueued){
   if(!a.swapT&&!a.cycle&&!a.swing){a.inspectQueued=false;requestInspect()}
   return;
 }
 const prev=a.inspect;
 a.inspect+=dt/inspectSeconds[a.slot];
 if(prev<.26&&a.inspect>=.26)audio.play(gun.pump?'whirl':gun.melee?'draw':selection(a.slot)==='arc'?'arcCharge':selection(a.slot)==='frost'?'breath':'click',gun.pump?.52:.45);
 if(prev<.83&&a.inspect>=.83)audio.play('cloth',.54);
 if(a.inspect>=1)endInspect();
}
function reload(){
 const g=a.weapons[a.slot];if(a.douse||g.melee||a.swapT||a.reload>=0||g.mag===g.cap)return;
 if(!g.stock){tip(a.pvp?'备用弹药耗尽，复活后补满':'备用弹药耗尽，寻找绿色补给箱',1.7);return}
 endInspect();stopFire();
 if(g.pump&&a.cycle>0){autoLoad=a.cycle;return}
 a.reload=0;autoLoad=0;audio.play(g.pump?'cloth':selection(a.slot)==='frost'?'iceRelease':'magout');
}
function switchTo(slot){
 if(a.complete||a.bigMap||a.douse||p.climb||p.ride||p.mantle||!a.weapons[slot]||slot===(a.swapT?a.newSlot:a.slot))return;
 if(slot===4&&a.pvp?.armory===4){tip('房主仍在使用旧版，请房主刷新后再开房');return}
 endInspect();
 // A second key during the switch redirects the same hand motion.
 if(!a.swapT)a.swapT=.46;
 else if(a.swapT<.23)a.swapT=.46-a.swapT;
 a.newSlot=slot;a.reload=-1;stopFire();autoLoad=0;mouseAim=false;
 a.contact=a.swing=a.cycle=0;audio.play(slot===2?'draw':selection(slot)==='arc'?'arcDraw':'swap');
}
// The camera and the centre of the game reticle follow the same curve.
function lookPitch(){return a.actions.lock?p.pitch:clamp(p.pitch+a.recoil.pitch.value,-1.51,1.51)}
function lookYaw(){return a.actions.lock?p.angle:p.angle+a.recoil.yaw.value}
function direction(){
 const yaw=lookYaw(),pt=lookPitch();
 return new T.Vector3(sin(yaw)*cos(pt),sin(pt),-cos(yaw)*cos(pt));
}
function impulse(){
 const r=a.recoil,side=rand()*2-1;
 const amplitude=(a.slot===4?1.44:a.slot===3?1.28:a.slot?.69:1)*(1-.16*a.ads)*(1-.13*p.low)*(1+.12*a.move);
 r.idle=0;
 r.lift=Math.min(.14,r.lift+.014*amplitude);
 r.drift=clamp(.86*r.drift+.007*side*amplitude,-.03,.03);
 r.pitch.speed+=2.32*amplitude;
 r.yaw.speed+=.48*side*amplitude;
}
// Closed form of a critically damped spring. Frame rate does not set return speed.
function settle(axis,target,rate,dt){
 const x=axis.value-target,v=axis.speed+rate*x,decay=Math.exp(-rate*dt);
 axis.value=target+(x+v*dt)*decay;
 axis.speed=(axis.speed-rate*v*dt)*decay;
}
function updateRecoil(dt){
 const r=a.recoil;
 r.idle+=dt;
 if(r.idle>.155){
   const decay=Math.exp(-8*dt);
   r.lift*=decay;r.drift*=decay;
 }
 settle(r.pitch,r.lift,22,dt);
 settle(r.yaw,r.drift,19,dt);
}
function dust(x,y,z,n,kind=null){
 for(let j=0;j<n&&flashPool.length;j++){
   const m=flashPool.pop();m.material=finishColors[kind]||m.userData.base;m.visible=true;m.position.set(x,y,z);m.scale.set(.018,.018,.082);
   m.rotation.set(rand()*6,rand()*6,rand()*6);
   fx.push({m,vx:rand()*3-1.5,vy:rand()*2.25,vz:rand()*3-1.5,life:.07+rand()*.19});
 }
}
function instantTrace(x,y,z,dir,dist,gun,kind,source){
 ballistics.track({x,y,z,dir,dist,traveled:dist,done:true,kind},gun,source);
}
function trail(x,y,z,dir,reach,own,damage,gun,kind=null,socket=null){
 const dist=L.trace(x,y,z,dir.x,dir.y,dir.z,reach);
 const f={x,y,z,dir,dist,own,damage,gun,kind,traveled:0,ttl:1.5,wall:dist<reach};
 const source=own?vm:socket;
 if(a.pvp){
   const {end}=firstContact(f,0,dist,true);
   instantTrace(x,y,z,dir,end,gun,kind,source);
   return;
 }
 ballistics.track(f,gun,source);fx.push(f);
}
function shoot(){
 const gun=a.weapons[a.slot];
 if(a.hp<=0||a.complete||a.douse||p.climb||p.ride||p.mantle||a.bigMap||a.reload>=0||a.swapT||a.cooldown>0||mode!=='playing')return;
 endInspect();queued=0;
 if(gun.melee){
   a.cooldown=gun.delay;gun.readyAt=a.t+gun.delay;
   a.handed=-a.handed;a.swing=.48;a.contact=.14;a.sprint=0;
   audio.play(gun.sound);return;
 }
 if(!gun.mag){stopFire();audio.play('empty');reload();return}
 a.cooldown=gun.auto?gun.autoDelay:gun.delay;gun.readyAt=a.t+a.cooldown;gun.mag--;a.shots++;
 // Let the AWM settle before reaching for the bolt. The empty magazine
 // needs the shorter cycle to clear the existing automatic reload.
 if(gun.optic)a.cycle=gun.mag?1.21:.81;
 if(gun.pump)a.cycle=.69;
 if(!gun.mag){stopFire();if(gun.stock)autoLoad=gun.pump?.72:gun.optic?.88:.44}
 if(a.actions.spin)alignSight();
 const u=rand()*TAU,r=a.actions.lock?0:Math.sqrt(rand())*a.spread;
 const dir=direction();dir.x+=r*cos(u)*cos(p.angle);dir.z+=r*cos(u)*sin(p.angle);dir.y+=r*sin(u);dir.normalize();
 const {x,eye:y,z}=p.peek||p;
 if(a.hard)hardShoot(dir.toArray(),gun);
 else if(gun.pump)scatterShot(gun,x,y,z,dir);
 else trail(x,y,z,dir,gun.reach,true,gun.hit,gun,selection(a.slot));
 impulse();
 a.shock=Math.min(.016,a.shock+.008);
 if(!gun.optic&&!gun.pump)a.sprint=0;
 const finish=selection(a.slot);
 vm.fire(a.slot);audio.play(finishSound(finish,gun.sound));
 if(finish==='frost')a.iceTail=0;
 if(a.pvp)sendPose(dir.toArray(),a.slot);
}
// Resolve a whole shell before mutating guards. In particular, a shield
// broken by this shot still blocks every pellet it stopped at trigger time.
function scatterShot(gun,x,y,z,axis){
 const groups=new Map(),rays=scatterRays(gun,axis.toArray(),a.ads>.7);
 let dusted=0;
 for(let i=0;i<rays.length;i++){
   const d=new T.Vector3(...rays[i]);
   const wall=L.trace(x,y,z,d.x,d.y,d.z,gun.reach);
   const {end,victim,head,absorbed}=firstContact({x,y,z,dir:d,own:true,gun},0,wall,a.pvp!=null);
   instantTrace(x,y,z,d,end,gun,null,vm);
   if(a.pvp)continue;
   if(victim){
     const row=groups.get(victim)||{shield:0,body:0,pane:false,head:false};
     const impact=pelletDamage(gun.hit,end);
     if(absorbed){
       row.pane||=absorbed==='pane';
       row.shield+=impact*(absorbed==='pane'?victim.pattern.visor:1);
     }else{
       row.body+=impact*(head?headFactor(victim.pattern?.head):1);
       row.head||=head;
     }
     groups.set(victim,row);
   }else if(wall<gun.reach){
     if(L.devices?.strike(x+d.x*wall,y+d.y*wall,z+d.z*wall))continue;
     ballistics.impact(x,y,z,d,wall,gun);
     if(dusted++>=6)continue;
     const gap=Math.max(.01,wall-.04);
     dust(x+d.x*gap,y+d.y*gap,z+d.z*gap,2);
   }
 }
 if(!a.pvp)L.devices?.commit();
 if(dusted)audio.play('impact',.25);
 if(!groups.size)return;
 let critical=false,heavy=false,factor=1,kills=0,headKill=false,fresh=false,shield=null;
 for(const [b,row] of groups){
   const untouched=b.hp===b.maxHp;
   if(row.shield){
     hitGuard(b,row.shield,false,row.pane?'pane':true,gun,true);
     shield??={pane:false,broke:false};
     shield.pane||=row.pane;shield.broke||=!b.field;
   }
   if(row.body){
     const k=row.head?headFactor(b.pattern?.head):1;
     hitGuard(b,row.body,row.head,false,gun,true);
     critical||=row.head;heavy||=row.head&&b.role==='heavy';factor=Math.max(factor,k);
   }
   if(b.hp<=0){
     kills++;headKill||=row.head;fresh||=untouched;igniteTurbine(b);
   }
 }
 // Accuracy is counted per trigger pull, including multi-target hits.
 confirmedHit(critical,kills>0,heavy,factor,true,shield);
 if(kills)turbineAward(kills,headKill,fresh,guerrillaShells(kills));
}
function bladeHit(gun){
 if(!gun.melee||a.douse||p.climb||p.ride||p.mantle||a.bigMap||a.complete||a.swapT)return;
 const source=p.peek||p,dir=direction().toArray();
 a.shots++;
 if(a.hard){hardShoot(dir,gun);return}
 if(a.pvp){sendPose(dir,a.slot);return}
 const {victim,dist}=bladeContact(L,gun,a.bots,b=>b.hp>0,source,dir);
 if(victim)hitGuard(victim,gun.hit,false,victim.role==='shield'&&
   (source.x-victim.x)*sin(victim.angle)+(source.z-victim.z)*cos(victim.angle)>.1,gun);
 else if(dist<gun.reach&&L.devices?.strike(source.x+dir[0]*dist,source.eye+dir[1]*dist,source.z+dir[2]*dist))L.devices.commit();
}
function hitGuard(b,damage,critical,absorbed=false,gun=null,grouped=false,kind=null){
 if(b.hp<=0)return;
 const blocked=b.role==='shield'&&b.field>0&&b.screen>.5&&absorbed;
 if(blocked){
   // The pane belongs to the shield. A stopped hit cannot also
   // damage its carrier or carry a head bonus through the shield.
   // A grouped shell already includes the bonus of each individual pellet.
   b.field=Math.max(0,Math.round((b.field-damage*(absorbed==='pane'&&!grouped?b.pattern.visor:1))*1e6)/1e6);
   damage=0;b.glint=1;critical=false;
   if(!b.field){b.reset=5.45;endAction(b,1.29)}
 }
 const factor=critical?headFactor(b.pattern?.head,gun?.headBonus):1;
 b.hp=Math.max(0,Math.round((b.hp-damage*(grouped?1:factor))*1e6)/1e6);b.hit=1;b.next=0;b.seen=b.patrol?.memory??4.1;b.lastX=p.x;b.lastZ=p.z;b.lastY=p.y;b.cool=Math.max(.27,b.cool);
 b.headHit=critical;
 if(!grouped)confirmedHit(critical,b.hp<=0,b.role==='heavy',factor,!!kind,blocked?{pane:absorbed==='pane',broke:!b.field}:null);
 if(b.hp>0)return;
 if(b.role){endAction(b,0);b.showRole=false;b.field=b.pulse=b.glint=b.screen=0}
 creditKill(a,gun,a.maxHp);b.dead=.001;b.flash=0;
 a.feed=2.3;a.feedText=(critical?'精准命中   ·   ':'已清除   ·   ')+(b.pattern?.name||['巡逻守卫','警戒守卫','精英守卫'][b.type]);
 if(kind){finishGuard(b,kind);finishMedal(kind,critical)}
 else if(!grouped)a.skinMark=null;
 if(a.kills===a.bots.length){a.burn=null;a.douse=0;a.complete=grouped?1.8:kind==='frost'?1.72:.95;tip(L.duel?'庭院已清空':L.yard?'货场已清空':'核心区已清空',1)}
 else if(!a.bots.some(o=>o.hp>0&&o.sector===b.sector)){
   const next=L.sectors.filter((_,i)=>a.bots.some(o=>o.hp>0&&o.sector===i));
   tip(L.sectors[b.sector].name+'已清空  ·  '+(next.length===1?'最后一区  '+next[0].name:'剩余 '+(a.bots.length-a.kills)+' 名，按住 {Tab} 查看位置'),4);
 }else if(a.kills===1)tip('按住 {Tab}'+(L.duel?' 查看庭院和剩余守卫':L.yard?' 查看通道和剩余守卫':' 查看分层地图和剩余守卫'),3);
}
function loseHealth(amount){
 // Keep fractional regeneration, but prevent floating-point residue at zero.
 a.lastHurt=a.t;
 a.hp=Math.max(0,Math.round((a.hp-amount)*1e6)/1e6);
}
function hitPlayer(amount,x,z,head=false){
 if(a.complete||a.t<3.25||a.t-a.lastHurt<.17)return;
 a.from=Math.atan2(x-p.x,p.z-z);a.hurt=.52;loseHealth(amount);audio.play('hurt');
 if(head)a.headHurt=.42;
 if(a.hp<=0)finish(false);
}
function catchFire(b){
 if(a.pvp||a.complete||a.t<3.25||a.hp<=0)return;
 hitPlayer(mission.normalHits.jet,b.x,b.z);
 // Jet contact and periodic burn have separate clocks. Overlapping
 // streams never stack or push back the next second of damage.
 if(a.hp>0&&!a.burn){
   a.burn={next:a.t+1,started:a.t};
   audio.play('heat',.51);
 }
}
function updateBurn(dt){
 if(!a.burn||a.pvp||a.complete)return;
 while(a.t+1e-7>=a.burn.next){
   a.burn.next+=1;
   loseHealth(mission.burnDamage(false));
   audio.play('char',.55);
   if(a.hp<=0){finish(false);return}
 }
 if(a.douse>0){
   const was=a.douse;
   a.douse-=dt;
   if(Math.ceil(was*2-1e-7)!==Math.ceil(a.douse*2-1e-7)&&a.douse>.01)audio.play('pat',.61);
   if(a.douse<1e-7){
     a.burn=null;a.douse=0;audio.play('clear',.65);tip('火已扑灭',1.15);
   }
 }
}
// Projectiles and the local sight use identical guard and visor surfaces.
// Only the projectile simulation or room host can apply damage.
function firstContact(f,old,end,probe=false){
 const d=f.dir;
 let victim=null,head=false,absorbed=false;
 const test=(b,x,z,bottom,height,radius,headAt=1.46)=>{
   let dx=x-f.x,dz=z-f.z,h2=d.x*d.x+d.z*d.z;
   const mid=(dx*d.x+dz*d.z)/(h2||1e-8);
   const dd=radius*radius-(dx-d.x*mid)**2-(dz-d.z*mid)**2;
   if(dd<0)return;
   const half=Math.sqrt(dd/(h2||1e-8));
   const lo=d.y===0?-Infinity:((d.y>0?bottom:bottom+height)-f.y)/d.y;
   const hi=d.y===0?Infinity:((d.y>0?bottom+height:bottom)-f.y)/d.y;
   if(d.y===0&&(f.y<bottom||f.y>bottom+height))return;
   const t=Math.max(old,mid-half,lo);
   if(t>Math.min(end,mid+half,hi))return;
   end=t;victim=b;head=f.y+d.y*t>bottom+headAt;absorbed=false;
 };
 if(!a.pvp&&f.own)return ballisticContact(f,old,end,a.bots,null,L);
 if(probe){
   // Ranging sees the rendered player, even while leaning. No information
   // from behind the nearest piece of cover enters this display.
   const parts=[];
   for(const b of a.bots)if(b.hp>0){
     if(f.gun&&(b.team===a.pvp.team||b.shield>0))continue;
     avatarParts(parts,L,b,b.drawX??b.x,b.y,b.drawZ??b.z,Math.PI-b.angle,b.low,b.flat,b.lean,b.size||1,b.headScale||1,a.pvp.bigHead);
   }
   const hit=rayAvatar(parts,f.x,f.y,f.z,d.x,d.y,d.z,end);
   if(hit.victim&&hit.dist>=old){end=hit.dist;victim=hit.victim;head=hit.head}
 }else if(!a.pvp){
   const scale=p.size||1,height=(p.peek||p).eye-p.y+.17*scale,level=p.y+avatarHeadLevel(height/scale)*scale;
   L.playerParts(p.x,p.y,p.z,height,.34*scale,p.peek,(x,z,base,h,r)=>test(p,x,z,base,h,r,level-base));
 }
 return {end,victim,head,absorbed};
}
const rangeRay={x:0,y:0,z:0,dir:new T.Vector3(),own:true};
const beam={range:0,hit:false,u:0,v:0};
function updateLaser(lens){
 const gun=a.weapons[a.slot];
 if(!gun.optic||a.inspect||a.hp<=0||a.bigMap||a.swapT||a.reload>=0||a.douse||p.ride||p.climb||p.mantle||p.release)return null;
 const f=rangeRay,d=f.dir,proj=camera.projectionMatrix.elements;
 f.x=camera.position.x;f.y=camera.position.y;f.z=camera.position.z;
 // The line always starts at the animated diode. Outside a sprint its
 // endpoint and range both come from the centre of the player's camera.
 // Lowering the rifle blends back into the physical bore while running.
 const run=a.running?T.MathUtils.smoothstep(a.sprint,.18,.84):0;
 const boreU=run*lens.boreU,boreV=run*lens.boreV;
 let depth=run*lens.emitterDepth;
 if(depth>0){
   d.set(2*lens.u/proj[0],-2*lens.v/proj[5],-1);
   const length=d.length();
   d.multiplyScalar(1/length).applyQuaternion(camera.quaternion);
   depth=Math.max(0,L.trace(f.x,f.y,f.z,d.x,d.y,d.z,depth*length)-.008)/length;
   f.x+=d.x*depth*length;f.y+=d.y*depth*length;f.z+=d.z*depth*length;
 }
 // The physical ray and the HUD share a single hit on a wall, guard or
 // shield. At full aim the offset vanishes and the meter is zeroed.
 d.set(2*boreU/proj[0],-2*boreV/proj[5],-1).normalize();
 const forward=-d.z;
 d.applyQuaternion(camera.quaternion);
 const wall=L.trace(f.x,f.y,f.z,d.x,d.y,d.z,gun.reach);
 beam.range=Math.max(0,firstContact(f,0,wall,true).end);
 beam.hit=beam.range<gun.reach-.001;
 const t=depth>0?depth/(depth+forward*beam.range):0;
 beam.u=boreU+(lens.u-boreU)*t;
 beam.v=boreV+(lens.v-boreV)*t;
 return a.beam=beam;
}
function updateFx(dt){
 for(let i=fx.length-1;i>=0;i--){
   const f=fx[i],m=f.m;let done=false;
   if(!f.dir){
     m.position.x+=f.vx*dt;m.position.y+=f.vy*dt;m.position.z+=f.vz*dt;f.vy-=6*dt;
     f.life-=dt;done=f.life<=0;
   }else{
     const d=f.dir,old=f.traveled;let end=Math.min(f.dist,old+dt*(f.own?162:60));
     const {end:stop,victim,head,absorbed}=firstContact(f,old,end);
     end=stop;
     const x=f.x+d.x*end,y=f.y+d.y*end,z=f.z+d.z*end;
     f.traveled=end;f.ttl-=dt;
     if(victim){
       if(f.own){
         // The M14 body change does not retune headshots or shield hits.
         const power=(absorbed?f.gun.shieldHit:head?f.gun.headHit:null)??f.damage;
         hitGuard(victim,power,head,absorbed,f.gun,false,f.kind);
       }else hitPlayer(f.damage,f.x,f.z,head);
       done=true;
     }else if(end>=f.dist||f.ttl<=0){
       if(end>=f.dist&&f.wall&&L.devices?.strike(x,y,z))L.devices.commit();
       else if(end>=f.dist&&f.wall){
         ballistics.impact(f.x,f.y,f.z,d,end,f.gun);
         dust(x-d.x*.045,y-d.y*.045,z-d.z*.045,5,f.kind);
         if(f.own)audio.play('impact',.32);
       }
       done=true;
     }
   }
   if(done){f.done=true;if(m){m.visible=false;flashPool.push(m)}fx.splice(i,1)}
   if(mode!=='playing')return;
 }
}
let route,clearPath;
function patrol(b){
 b.target=null;
 const zone=L.zoneAt(b.homeX,b.homeZ,b.homeY);
 // On narrow balconies, a random sample over the room can miss the entire
 // walkway. Prefer a clear short trip along it over waiting for another roll.
 const offset=b.phase,span=b.patrol?2*b.patrol.radius:13;
 for(let k=0;k<35;k++){
   const near=k>=11,r=k<23?1.94:1.03,t=offset+k*Math.PI/6;
   const x=b.homeX+(near?r*cos(t):(rand()-.5)*span),z=b.homeZ+(near?r*sin(t):(rand()-.5)*span);
   if(b.patrol&&(!mission.nearPost(b,x,z,b.patrol.radius)||
      a.bots.some(o=>o!==b&&o.hp&&Math.abs(o.y-b.homeY)<1.5&&(o.x-x)**2+(o.z-z)**2<2.25)))continue;
   const y=L.floorY(x,z,b.homeY);
   if(!Number.isFinite(y)||Math.abs(y-b.homeY)>.8||hypot(b.x-x,b.z-z)<.93||
      b.sector>=2&&L.sectorAt(x,z,y)!==b.sector||!L.can(x,z,y,Math.max(.43,.33*b.size))||L.zoneAt(x,z,y)!==zone)continue;
   if(b.sector>=2){
     // Cross the stair if required, but keep the endpoints and rope clear.
     if(L.extra.stairs.some(f=>x>f.l-.91&&x<f.r+.91&&z>f.n-.91&&z<f.s+.91&&
          y>=Math.min(f.h,f.h+f.rise)-.09&&y<=Math.max(f.h,f.h+f.rise)+.09))continue;
     if(b.sector===4&&hypot(x-L.extra.rope.x,z-L.extra.rope.z)<1.35)continue;
   }
   if((near||b.patrol)&&!clearPath(b,x,z,y))continue;
   b.target={x,y,z};break;
 }
 if(b.patrol&&!b.target&&!mission.nearPost(b,b.x,b.z,1))b.target={x:b.homeX,y:b.homeY,z:b.homeZ};
 b.wait=b.target?3.5+rand()*3:.53;
}
function endAction(b,pause){
 b.stage='rest';b.progress=0;b.charge=0;b.action=0;b.jet=0;b.cool=pause;
}
function specialist(b,dt,sees,d,dy,ang){
 const spec=b.pattern,heavy=b.role==='heavy',flame=b.role==='flame';
 const v=p.peek||p,dx=v.x-b.x,dz=v.z-b.z;
 const direct=sees&&b.seen>0;
 const front=cos(b.angle-ang);
 b.showRole=direct&&d<20;
 b.glint=Math.max(0,b.glint-4.6*dt);
 b.pulse=Math.max(0,b.pulse-3.5*dt);
 b.reset=Math.max(0,b.reset-dt);
 const gain=clamp(1.14-d/26,.23,.86);
 const pan=clamp(-(dx*cos(p.angle)+dz*sin(p.angle))/d,-1,1);
 if(b.stage==='rest'&&b.cool<=0){b.stage='ready';b.progress=0}
 if(!direct&&(b.stage==='wind'||b.stage==='act')){
   endAction(b,.88);
 }
 if(b.stage==='ready'&&direct&&front>.85&&d<=spec.range&&a.t>3.25&&b.cool<=0&&b.hit<.4){
   b.stage='wind';b.action=b.progress=0;b.fired=0;
   b.jetPitch=Math.atan2(dy-.08,d);
   audio.play(heavy?'wind':'heat',gain*.77,pan);
 }
 if(b.stage==='wind'){
   b.action+=dt;
   b.progress=clamp(b.action/spec.wind);b.charge=b.progress;
   if(d>spec.range+(heavy?2:.82)||front<.24)endAction(b,.66);
   else if(b.action>=spec.wind){
     b.stage='act';b.action=b.progress=0;b.charge=1;b.fired=0;b.jetTime=a.t;
     b.lock=b.angle;b.jetPitch=Math.atan2(dy-.077+.07*(b.size-1),d);
     if(flame)audio.play('flare',gain,pan);
   }
 }
 if(b.stage==='act'){
   b.action+=dt;b.progress=clamp(b.action/spec.live);
   if(heavy){
     const index=b.fired%6,cycle=Math.floor(b.fired/6);
     if(cycle<3&&b.action>=cycle*spec.live/3+index*.122){
       const turn=b.lock+[-.09,-.044,0,.044,.075,.022][index];
       b.fired++;
       const rise=b.jetPitch+(rand()-.5)*.03,c=cos(rise);
       const dir=new T.Vector3(sin(turn)*c,sin(rise),cos(turn)*c);
       const y=b.y+(1.30-.395*b.low)*b.size;
       trail(b.x,y,b.z,dir,26,false,mission.normalHits.heavy,null,null,b.actor.muzzle);
       b.flash=1;audio.play('rapid',gain*.78,pan);
     }
   }else if(flame){
     // One shared cone for graphics and damage. Stop it at the scene
     // geometry and cancel immediately on loss of sight.
     const c=cos(b.jetPitch),ux=sin(b.angle)*c,uz=cos(b.angle)*c,uy=sin(b.jetPitch);
     const reach=spec.range*Math.min(1,b.action*5.4,(1-b.progress)*6);
     b.jet=Math.max(0,L.trace(b.x,b.y+1.30*b.size,b.z,ux,uy,uz,reach)-.04);
     b.flash=.72+.24*sin(a.t*35);
     if(b.action>=.13+b.fired*.236){
       b.fired++;
       const off=dy-.077;
       const width=.387+.112*d,side=Math.abs(dx*cos(b.angle)-dz*sin(b.angle));
       if(front>.5&&side<width&&Math.abs(off-d*Math.tan(b.jetPitch))<width&&hypot(d,off)<b.jet+.18)catchFire(b);
     }
   }
   if(b.progress>=1)endAction(b,spec.rest);
 }else if(b.stage==='rest')b.progress=clamp(1-b.cool/spec.rest);
 b.hot=ease(b.hot,b.charge,heavy?6:10,dt);
 if(heavy)b.barrel=(b.barrel+dt*(b.hot*27+.29))%TAU;
}
function guardAI(b,dt){
 if(b.hp<=0){b.dead=Math.min(1,b.dead+dt*1.27);b.hit=Math.max(0,b.hit-dt*5);return}
 const v=p.peek||p;
 // A tall guard bends under a low lintel and stands back up gradually.
 const radius=.33*b.size;
 if(b.size>1){
   const space=L.overhead(b.x,b.z,.5,b.y)-b.y;
   const duck=clamp((1.88-space/b.size)/.42);
   b.low=Math.max(duck,ease(b.low,duck,9,dt));
 }
 const sight=b.y+(1.37-.395*b.low)*b.size;
 const dx=v.x-b.x,dz=v.z-b.z,dy=v.eye-.195*p.size-sight,d=hypot(dx,dz)||.01,D=hypot(d,dy);
 const range=b.roof||b.role==='shield'?b.pattern.range:[18.5,21.2,23.5][b.type],ang=Math.atan2(dx,dz);
 const focused=b.roof||cos(b.angle-ang)>-.36||d<8||b.seen>0||a.cooldown>0||a.sprint>.55;
 const sees=d<range&&focused&&L.trace(b.x,sight,b.z,dx/D,dy/D,dz/D,D)>=D-.02;
 if(sees&&a.t>1.45){
   if(b.seen<=0){b.cool=1.02-.2*b.type+rand()*.5;b.next=0}
   b.seen=b.patrol?.memory??3.8;b.lastX=p.x;b.lastY=p.y;b.lastZ=p.z;
 }else b.seen=Math.max(0,b.seen-dt);
 b.next-=dt;b.wait-=dt;b.cool-=dt;b.hit=Math.max(0,b.hit-dt*4.65);b.flash=Math.max(0,b.flash-dt*11);
 if(b.roof||b.role==='shield'){
   b.showRole=!!sees&&d<(b.roof?54:20);
   if(b.roof){
     b.angle+=Math.atan2(sin(ang-b.angle),cos(ang-b.angle))*ease(0,+!!sees,9,dt);
     b.alert=ease(b.alert,b.seen>0?1:0,8,dt);
   }
   mission.ranged(b,a.t,dt,sees&&b.seen>0&&a.t>3.25,{dx,dy:dy-.06,dz,d,ang},false,normalBurst,guardCue);
   if(b.roof)return;
 }else if(b.role)specialist(b,dt,sees,d,dy,ang);
 let tx=0,tz=0,speed=0,look=b.angle;
 if(b.seen>0&&sees){
   look=ang;
   if(b.next<=0){
     b.next=.73+rand()*1.35;
     b.side=(rand()<.5?-1:1)*(.28+rand()*.57);
     if(b.type===2){
       // Elite: favor the dodge that reaches an occluded position.
       for(let i of [-1,1]){
         const x=b.x+i*dz*2.6/d,z=b.z-i*dx*2.6/d;
         if(!clearPath(b,x,z))continue;
         let q=hypot(x-v.x,dy,z-v.z);
         if(L.trace(x,L.floorY(x,z,b.y)+1.37*b.size,z,(v.x-x)/q,dy/q,(v.z-z)/q,q)<q-.1)b.side=i*1.31;
       }
     }
   }
   const advance=d>12?.67:d<5?-.6:0;
   tx=(dx*advance+dz*b.side)/d;tz=(dz*advance-dx*b.side)/d;speed=(.92+b.type*.38)*(b.cool<.19?.22:1);
   if(b.role){
     const distance=b.role==='shield'?6.1:b.role==='flame'?3.64:10.5;
     const busy=b.stage==='wind'||b.stage==='act',close=d<distance-.67;
     const forward=d>distance+.35?1:close&&b.role!=='shield'?-.59:0;
     const side=forward>0?.095*b.side:b.side*.61;
     tx=(dx*forward+dz*side)/d;tz=(dz*forward-dx*side)/d;
     speed=busy?0:b.role==='shield'?(b.reset>4.7?0:1.16):b.role==='flame'?1.92:.96;
     if(b.role==='heavy'&&b.stage==='act')look=b.lock;
   }else if(b.cool<=0&&cos(b.angle-ang)>.89&&a.t>3.3&&b.hit<.44){
     const miss=.45+.039*d+.2*a.sprint;
     const accurate=rand()<[.29,.37,.48][b.type];
     const scatter=accurate?.13:miss;
     const dir=new T.Vector3(dx+(rand()*2-1)*scatter,dy-.14+(rand()*2-1)*scatter,dz+(rand()*2-1)*scatter).normalize();
     trail(b.x,sight,b.z,dir,48,false,mission.normalHits.rifle[b.type],null,null,b.actor.muzzle);
     b.flash=1;b.cool=[1.43,1.21,1.04][b.type]+rand()*.56;
     audio.play('enemy',clamp(1.1-d/31,.27,.91),(dx*cos(p.angle)+dz*sin(p.angle))/d);
   }
   b.target=null;b.sub=null;
   if(b.patrol){
     b.wait=0;
     [tx,tz]=mission.defend(b,tx,tz);
   }
 }else{
   if(b.patrol&&b.chasing&&!b.seen){b.target=b.sub=null;b.wait=0}
   b.chasing=b.seen>0&&mission.canFollow(b,b.lastX,b.lastY,b.lastZ);
   if(b.chasing){b.target={x:b.lastX,z:b.lastZ,y:b.lastY};speed=1.9}
   else{
     if(b.wait<=0){patrol(b);b.sub=null}
     speed=.81+.11*b.type;
   }
   if(b.target){
     if(hypot(b.x-b.target.x,b.z-b.target.z,b.y-b.target.y)<.52){b.target=null;b.sub=null;b.seen=0}
     else{
       if(!b.sub||hypot(b.sub.x-b.x,b.sub.z-b.z)<.23||b.next<=0){
         b.next=.83;b.sub=clearPath(b,b.target.x,b.target.z,b.target.y)?b.target:route(b,b.target.x,b.target.z,b.target.y);
       }
       tx=b.sub.x-b.x;tz=b.sub.z-b.z;look=Math.atan2(tx,tz);
       const len=hypot(tx,tz)||1;tx/=len;tz/=len;
     }
   }
 }
 const turnRate=b.role==='flame'&&b.stage==='act'?.85:b.role==='shield'?2.55:5.8;
 b.angle+=clamp(Math.atan2(sin(look-b.angle),cos(look-b.angle)),-dt*turnRate,dt*turnRate);
 for(let other of a.bots)if(other!==b&&other.hp>0&&Math.abs(other.y-b.y)<1.75){
   let u=b.x-other.x,v=b.z-other.z,q=hypot(u,v);
   const sep=.56*(other.size+b.size);
   if(q<sep&&q>.001){tx+=u*(sep-q)/q;tz+=v*(sep-q)/q}
 }
 if(d<.5+.56*b.size&&Math.abs(b.y-p.y)<1.75){tx-=dx/d;tz-=dz/d}
 const pace=dt*speed*(1-.56*b.hit),x=b.x+tx*pace,z=b.z+tz*pace,bx=b.x,bz=b.z;
 if((!b.patrol||mission.nearPost(b,x,b.z))&&(b.sector<2||L.sectorAt(x,b.z,b.y)===b.sector)&&L.can(x,b.z,b.y,radius)&&(b.size===1||L.overhead(x,b.z,radius,b.y)-b.y>1.46*b.size))b.x=x;
 if((!b.patrol||mission.nearPost(b,b.x,z))&&(b.sector<2||L.sectorAt(b.x,z,b.y)===b.sector)&&L.can(b.x,z,b.y,radius)&&(b.size===1||L.overhead(b.x,z,radius,b.y)-b.y>1.46*b.size))b.z=z;
 b.y=L.floorY(b.x,b.z,b.y);
 const moved=hypot(b.x-bx,b.z-bz);
 b.speedX=(b.x-bx)/dt;b.speedZ=(b.z-bz)/dt;
 b.blocked=b.target&&!b.seen&&moved<.075*dt?b.blocked+dt:0;
 if(b.blocked>1.25){b.blocked=0;b.wait=0;b.sub=null}
 b.phase+=moved*5.05;b.move=ease(b.move,clamp(moved/dt*.86),11,dt);b.alert=ease(b.alert,b.seen>0?1:0,8,dt);
}
function updateLean(dt){
 const target=p.climb||p.ride||p.mantle||a.bigMap||a.complete?0:a.actions.dodging?a.actions.side:down('KeyE')-down('KeyQ');
 if(!target&&!p.peek)return;
 let lean=ease(p.peek?.lean||0,target,a.actions.dodging?34:19,dt);
 if(Math.abs(lean-target)<.005)lean=target;
 if(!lean){p.peek=null;return}
 // Never feed the offset back into movement, footsteps or floor selection.
 p.peek=L.leanView(p.x,p.y,p.z,p.angle,p.poseLow??p.low,p.poseFlat??p.flat,lean,p.eye,p.size);
}
function alignSight(){
 // A new bearing changes the eye position while leaning. Resolve the
 // offset again before emitting a shot or publishing the pose.
 a.actions.acquire(a);
 if(a.actions.lock&&p.peek){
   p.peek=L.leanView(p.x,p.y,p.z,p.angle,p.poseLow??p.low,p.poseFlat??p.flat,p.peek.lean,p.eye,p.size);
   a.actions.acquire(a);
 }
}
function movePlayer(dt){
 const lookDt=a.bigMap?0:a.slot===3?dt/opticalScale():dt,turn=(down('ArrowRight')-down('ArrowLeft'))*1.9*lookDt;
 p.angle+=turn;p.pitch=clamp(p.pitch+(down('ArrowUp')-down('ArrowDown'))*1.4*lookDt,-1.46,1.46);
 const x=down('KeyD')-down('KeyA'),z=down('KeyW')-down('KeyS'),len=Math.max(1,hypot(x,z));
 if(p.slide&&(a.complete||a.actions.evade))cancelSlide(p);
 const slide=p.slide;
 p.slidePose=slide?ease(p.slidePose||0,1,21,dt):p.slidePose>.001?ease(p.slidePose,0,16,dt):0;
 const low=!p.climb&&!p.ride&&!p.mantle&&(slide||p.prone||!a.actions.dodging&&(down('ControlLeft')||down('ControlRight')));
 // The bolt/pump can finish slightly before the next shot is ready. Do not
 // introduce a one-frame walk between either action and a queued reload.
 const loading=a.reload>=0;
 const run=(down('ShiftLeft')||down('ShiftRight'))&&z>0&&!low&&p.flat<.1&&
   (loading||!mouseAim&&canRunAfterShot(a));
 p.low=ease(p.low,low?1:0,slide?25:a.actions.dodging?21:14,dt);p.flat=ease(p.flat,p.prone?1:0,a.actions.dodging?18:10,dt);
 a.running=!!run;
 a.sprint=ease(a.sprint,run?1:0,11,dt);
 if(p.climb||p.grip)p.grip=clamp((p.grip||0)+(p.climb?1:-1)*dt*6);
 if(p.climb||p.ride||p.mantle){p.stepLift=0;p.highJump=false}
 if(p.mantle){
   const m=p.mantle,prev=m.t;
   const ok=L.mantleStep(p,dt,a.bots);
   a.sprint=a.move=0;
   if(!p.mantle){
     if(ok){
       p.eye=p.y+1.65-p.low*.56;
       if(p.onGround)audio.play('land',.59);
       else p.tuck=p.low>0;
     }else{
       // If the landing fills mid-climb, the body drops from here. Blend
       // out the planted hands, view offset and tilt without a camera pop.
       m.t=prev;m.offset=(p.eye-p.y)/p.size-1.65;m.fade=1;m.exit=0;p.release=m;
     }
   }else{
     const t=m.t,h=m.top-m.y,smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
     const push=smooth((t-.288)/.712);
     const sink=smooth(t/.24)*(1-smooth((t-.256)/.373));
     const dip=m.falling?Math.min(.145,.046+h*.134):.345;
     p.eye=m.y+1.65+h*push-Math.min(dip,Math.max(0,1.411-h))*sink;
     p.eye+=((m.eye0??(m.y+1.65))-m.y-1.65)*(1-smooth(t/.29));
     if(m.vault)p.eye=Math.min(p.eye,p.y+1.65-p.low*.56);
     if(prev<.261&&t>=.261)audio.play('land',.31);
     if(prev<.328&&t>=.328)audio.play('step',.43);
   }
   a.zone=L.zoneAt(p.x,p.z,p.y);
   return;
 }
 if(p.climb){
   const ladder=p.climb.rail||L.lab.ladder,prev=Math.floor((p.y-ladder.bottom)*2);
   ladder.advance(p,dt);a.move=0;a.sprint=0;
   const height=p.y-ladder.bottom;
   if(!p.climb)audio.play('land',.44);
   else if(prev!==Math.floor(height*2))audio.play('step',.49);
   p.eye=p.y+1.65-p.low*.56-p.flat*.64+.013*sin(height*4*Math.PI)*clamp(((ladder.endY??0)-p.y)*4);
   a.zone=L.zoneAt(p.x,p.z,p.y);
   return;
 }
 if(p.ride){
   L.extra.ascend(p,dt);a.move=0;a.sprint=0;
   if(!p.ride)audio.play('land',.44);
   p.eye=p.y+1.65-p.low*.56-p.flat*.64;a.zone=L.zoneAt(p.x,p.z,p.y);
   return;
 }
 if(p.release){
   const m=p.release,u=clamp((m.exit+=dt)/.247);
   m.fade=1-u*u*(3-2*u);
   if(u===1)p.release=null;
 }
 if(slide){
   // Midpoint integration keeps the 5.04 m glide consistent at low FPS.
   const speed=10.8-7.2*(slide.age+dt*.5)/slideDuration;
   p.vx=slide.x*speed;p.vz=slide.z*speed;slide.age+=dt;
 }else{
   const speed=(mission.walkSpeed+2.72*a.sprint)*(1-.49*p.low)*(1-.54*p.flat)*(1-.4*a.ads);
   const vx=(x*cos(p.angle)+z*sin(p.angle))*speed/len,vz=(x*sin(p.angle)-z*cos(p.angle))*speed/len;
   // Touch is already proportional. A long second ramp makes small
   // corrections (especially letting go at a doorway) feel delayed.
   const response=touch?(x||z?48:60):18;
   p.vx=ease(p.vx,vx,response,dt);p.vz=ease(p.vz,vz,response,dt);
 }
 const ox=p.x,oz=p.z;
 // Scale distance after acceleration so switching off never leaves excess
 // velocity. Each contact stays within a quarter of the current foot radius.
 const boost=a.rushEnd>a.t?guerrilla.speed:1;
 const factor=(a.actions.evade?evadeSpeedFactor:1)*boost*(a.form?bodySpeed(a.form):1);
 // Carry the actual speed envelope through this jump only. Expiring
 // skills still drop out of the stride multiplier immediately.
 p.airBoost=p.onGround?1:Math.max(p.airBoost||1,boost*(a.form<0?bodySpeed(a.form):1));
 const foot=Math.min(.36,p.radius||.36);
 const parts=Math.max(1,Math.ceil(hypot(p.vx,p.vz)*dt*factor/Math.min(.085,foot*.24)));
 const stride=dt*factor/parts;
 let floor;
 for(let i=0;i<parts;i++){
   const fromX=p.x,fromZ=p.z;
   L.travel(p,p.vx*stride,p.vz*stride,a.bots);
   floor=L.ground(p.x,p.z,foot,p.y);
   // Only enlarge the foot for a rim the giant actually stepped onto.
   // Release it as soon as the normal foot reaches the top or leaves it.
   if(p.rimHeight!==undefined){
     if(p.onGround&&p.radius>foot&&p.rimHeight===p.y&&floor<p.y&&
        L.ground(p.x,p.z,p.radius,p.y)===p.y)floor=p.y;
     else p.rimHeight=undefined;
   }
   if(p.onGround&&L.onGrade(p.y-floor,hypot(p.x-fromX,p.z-fromZ)))p.y=floor;
 }
 const dv=L.jump.gravity*dt;
 p.vy=Math.max(-11.9,p.vy-dv);
 // Account for the half-step lost to gravity before each position update.
 // Scale the actual rise by 2.5 while leaving ordinary jumps untouched.
 p.y+=(p.vy-(p.highJump?L.jump.stepBias*dv:0))*dt;
 const maxY=L.overhead(p.x,p.z,foot,p.y)-1.82;
 if(p.tuck)p.low=Math.max(p.low,clamp((p.y-maxY+.02)/.56));
 if(p.vy>0&&p.y>maxY){p.y=Math.max(floor,maxY);p.vy=0}
 if(p.y<=floor){
   if(p.vy< -3.2)audio.play('land',.75);
   p.vy=0;p.y=floor;p.onGround=true;p.highJump=false;p.airBoost=1;p.tuck=false;p.vaultUntil=p.grabUntil=0;
 }else p.onGround=false;
 const moved=hypot(p.x-ox,p.z-oz)/factor;
 if(slide){
   // A head-on contact absorbs momentum. Glancing contact still follows
   // the tangent resolved by travel(), without pushing through a corner.
   if(moved<.3*dt*hypot(p.vx,p.vz))cancelSlide(p);
   else if(!p.onGround||slide.age>=slideDuration-1e-8)p.slide=null;
 }
 a.move=ease(a.move,p.onGround?clamp(moved/dt/4.65):0,10,dt);
 if(!slide)p.walk+=moved;
 a.phase=p.walk*2.18;
 const step=Math.floor(a.phase/Math.PI);
 if(step!==p.step&&p.onGround)audio.play('step',.56+.23*a.sprint-.25*p.low);
 p.step=step;p.eye=p.y+1.65-p.low*.56-p.flat*.64+sin(a.phase*2)*a.move*.012*(1-a.ads*.72)*(1-p.slidePose);
 // Feet have already cleared the lip. Ease the view up independently
 // without stealing horizontal speed or delaying the next input.
 if(p.stepLift){
   p.stepLift-=Math.min(3.85*dt,p.stepLift*(1-Math.exp(-28*dt)));
   if(p.stepLift<.001)p.stepLift=0;
   p.eye-=p.stepLift;
 }
 if(p.release)p.eye+=p.release.offset*p.release.fade;
 a.zone=L.zoneAt(p.x,p.z,p.y);
 for(let b of station.supplies)if(b.mesh.visible&&hypot(b.x-p.x,b.z-p.z)<1.31&&Math.abs(p.y-b.y)<1){
   if(a.hp>=a.maxHp&&a.weapons.every(g=>g.stock>=g.reserve&&(!a.hard||g.mag>=g.cap)))continue;
   if(a.hard){
     if(!(a.pickAt>a.t)){a.pickAt=a.t+.31;hardInteract('pickup',station.supplies.indexOf(b))}
     continue;
   }
   b.mesh.visible=false;audio.play('pickup');a.hp=a.maxHp;
   for(let g of a.weapons)g.stock=g.reserve;
   tip('生命和备用弹药已补满');
 }

}
function step(dt){
 if(a.complete){a.complete-=dt;if(a.complete<=0){finish(true);return}}else a.t+=dt;
 updateForm(dt);
 if(L.devices){
   L.devices.update();
   for(const gate of L.devices.gates){
     const bit=1<<gate.id;
     if(!gate.unlocked||a.sawGate&bit)continue;
     a.sawGate|=bit;
     if(a.hp<=0||!gate.doors.some(d=>Math.hypot(p.x-d.x,p.z-d.z)<Math.max(6,d.w*.5+3)))continue;
     audio.play('clear',.67);
     const hut=gate.reader&&Math.hypot(p.x-gate.reader.x,p.z-gate.reader.z)<5;
     tip(hut?'刷卡成功  ·  直走到蓝箱，右转攀上黄管':gate.name+'已解锁',2.5);
   }
 }
 turbines.advance(dt,p);finishFX.advance(dt,p);
 // Leave a single crystalline tail when the burst actually ends. The next
 // automatic round re-arms this timer, including when a frame is skipped.
 if(a.iceTail!=null&&(a.iceTail+=dt)>=(fireHeld&&a.weapons[0].auto ? .153 : .081)){
   audio.play('iceRing',.76);a.iceTail=null;
 }
 if(a.skinMark&&(a.skinMark.age+=dt)>3.5)a.skinMark=null;
 if(a.award&&(a.award.age+=dt)>3.5)a.award=null;
 if(a.deflect>0)a.deflect=Math.max(0,a.deflect-dt);
 for(let k of ['cooldown','feed','tip','marker','hurt','headMark','headHurt'])a[k]=Math.max(0,a[k]-dt);
 if(a.hard){
   if(a.wave){
     positionOperator();a.wave.advance(dt);copyOperator();
     if(a.wave.done){finish(a.wave.done==='cleared');return}
   }else{
     animatePeers(dt,a.allies);animateRaid(dt);
     if(!a.hp)followSquad();
   }
   if(!a.hp||a.wave?.complete||a.kills===a.bots.length){updateFx(dt);return}
 }else if(a.pvp){animatePeers(dt);if(!a.hp){updateFx(dt);return}}
 else if(a.burn){updateBurn(dt);if(a.hp<=0)return}
 else if(a.hp<a.maxHp*.65&&a.t-a.lastHurt>6.5)a.hp=Math.min(a.maxHp*.65,a.hp+dt*4.2);
 if(a.swapT){
   a.swapT=Math.max(0,a.swapT-dt);a.swap=sin(Math.PI*a.swapT/.46);
   if(a.swapT<.23&&a.slot!==a.newSlot){
     a.slot=a.newSlot;a.ads=0;a.cooldown=Math.max(0,a.weapons[a.slot].readyAt-a.t);
     a.lens=a.zoom;a.cant=+(a.zoom===1.25);a.focus=null;a.shock=0;
     if(a.slot!==3)a.zoomTip=0;
   }
 }
 const gun=a.weapons[a.slot];
 a.swing=Math.max(0,a.swing-dt);
 if(a.cycle>0){
   const prev=a.cycle;a.cycle=Math.max(0,prev-dt);
   if(gun.pump){
     if(prev>.50&&a.cycle<=.50)audio.play('pump',a.award?.age<.48 ? .18 : .36);
     if(prev>.35&&a.cycle<=.35)vm.eject(false,true);
   }else{
     const release=(settings.awmSkin&&gun.mag) ? .74 : .45;
     if(prev>release&&a.cycle<=release&&a.reload<0){vm.eject(true);audio.play(settings.awmSkin?'arcBolt':'cycle',.77)}
   }
 }
 if(a.reload>=0){
   const from=a.reload;a.reload+=dt/gun.duration;
   if(gun.pump){
     if(from<.67&&a.reload>=.67&&gun.mag<gun.cap&&gun.stock>0){
       gun.mag++;gun.stock--;audio.play('insert',.75);
     }
     if(a.reload>=1){
       if(gun.mag<gun.cap&&gun.stock>0)a.reload-=1;
       else{a.reload=-1;audio.play('ready',.55)}
     }
   }else{
     if(from<.61&&a.reload>=.61)audio.play(selection(a.slot)==='arc'?'arcDraw':selection(a.slot)==='frost'?'iceLock':'magin');
     if(from<.86&&a.reload>=.86)audio.play('ready');
     if(a.reload>=1){
       const n=Math.min(gun.stock,gun.cap-gun.mag);gun.mag+=n;gun.stock-=n;a.reload=-1;
     }
   }
 }
 if(autoLoad>0&&!p.mantle&&!a.douse){autoLoad-=dt;if(autoLoad<=0)reload()}
 if(gun.pump&&a.reload>=0){
   const returning=a.reload>=.7&&(gun.mag===gun.cap||gun.stock===0);
   a.pumpLoad=clamp((a.pumpLoad||0)+(returning?-6.75:8.15)*dt);
 }else a.pumpLoad=0;
 advanceInspect(dt,gun);
 if(a.zoomTip>0)a.zoomTip=Math.max(0,a.zoomTip-dt);
 if(a.focus){
   const f=a.focus,u=clamp((f.time+=dt)/f.duration),v=u*u*(3-2*u);
   a.cant=f.roll+(+(a.zoom===1.25)-f.roll)*v;
   a.lens=f.from*Math.pow(a.zoom/f.from,v);
   if(u===1){a.lens=a.zoom;a.cant=+(a.zoom===1.25);a.focus=null}
 }
 const previousADS=a.ads;
 a.ads=ease(a.ads,mouseAim&&!gun.melee&&a.reload<0&&!a.swapT&&!a.douse&&!p.climb&&!p.ride&&!p.mantle?1:0,gun.optic&&mouseAim?13:19,dt);
 if(gun.optic&&settings.awmSkin&&previousADS<.48&&a.ads>=.48)audio.play('arcAim',.56);
 if(a.ads>.997)a.ads=1;if(a.ads<.003)a.ads=0;
 updateRecoil(dt);a.shock*=Math.exp(-dt*9);
 a.swayX*=Math.exp(-dt*9);a.swayY*=Math.exp(-dt*9);
 const spread=gun.pump?shotgunSpreadScale*(.006+.012*a.move+.014*a.sprint+a.shock):.009+.012*a.move+.012*a.sprint+.004*a.slot+a.shock;
 a.spread=gun.melee?0:spread*(1-a.ads)*(.99-p.low*.37);
 // Take-off and movement alone never request a pull, even beside a rail.
 if(p.grabUntil>a.t&&!p.onGround&&!p.release&&!p.mantle&&!p.ride&&!p.climb&&!p.slide&&!a.douse&&!a.complete&&!a.bigMap&&a.hp>0){
   if(down('KeyS')-down('KeyW')>.1)p.grabUntil=0;
   else if(!fireHeld&&!down('Mouse0')&&!queued&&!a.contact&&!mouseAim&&a.ads<=.14&&a.reload<0&&!down('ControlLeft')&&!down('ControlRight')){
     let m=p.vaultUntil>a.t&&railAhead(true);
     if(m&&m.top-p.jumpY>1.91)m=null;
     if(!m&&!a.swapT){
       if(p.vy<=0)m=L.mantlePlan(p,a.bots,'fall',true);
       else if(p.vaultUntil>a.t)m=L.mantlePlan(p,a.bots,true);
     }
     if(m)beginPull(m);
   }
 }
 a.actions.advance(a,dt);
 movePlayer(dt);if(mode!=='playing')return;
 fitFormView(dt);
 updateLean(dt);
 if(a.actions.spin)alignSight();
 if(!p.onGround||a.douse||p.slide||p.release||p.prone||p.low>.64||p.flat>.18||a.ads>.14||a.swapT||a.complete||a.bigMap)a.mantleHint=null;
 else if(!(a.hintAt>a.t)){
   a.hintAt=a.t+.06;a.mantleHint=railAhead()||L.mantlePlan(p,a.bots);
 }
 if(a.contact>0){
   a.contact=Math.max(0,a.contact-dt);
   if(!a.contact)bladeHit(gun);
 }
 if(!a.cooldown&&(queued>0||(fireHeld&&gun.auto)))shoot();
 queued=Math.max(0,queued-dt);
 if(!a.pvp&&!a.hard)for(const b of a.bots){
   if(b.hp<=0&&b.dead>=1)continue;
   // Far patrols tick at staggered intervals. Never carry a large time
   // step into a near encounter or across a flight of steps.
   if(b.hp>0&&!b.seen&&(p.x-b.x)**2+(p.z-b.z)**2>28*28){
     b.think+=dt;if(b.think<.0999)continue;
     guardAI(b,.1);b.think-=.1;
   }else{b.think=0;guardAI(b,dt)}
 }
 updateFx(dt);
}
const cameraFrustum=new T.Frustum(),viewProjection=new T.Matrix4(),bounds=new T.Sphere(new T.Vector3(),2.1);
function render(dt){
 const v=p.peek||p,lean=v.lean||0;
 if(a.pvp)updateScan(a.pvp);
 const scanning=a.hp>0&&(a.pvp?.reveal>0||a.actions.reveal)&&!a.bigMap;
 for(const mesh of scanScene.children)mesh.visible=false;
 camera.position.set(v.x,v.eye,v.z);
 const m=p.mantle||p.release,t=m?.t||0,retain=p.release?.fade??1;
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 const hoist=retain*smooth(t/.17)*(1-smooth((t-.71)/.29));
 const tilt=m?Math.min(0,-.51+.17*(m.top-m.y-.94)-lookPitch()):0;
 const nod=retain*smooth(t/.287)*(1-smooth((t-.38)/.553));
 const skid=p.slidePose*(1-a.ads);
 camera.rotation.set(lookPitch()+tilt*nod,-lookYaw(),-.155*lean+.025*nod*sin(t*7.1)+.036*skid,'YXZ');
 // Magnification multiplies the projected size, even on ultrawide displays.
 const hfov=horizontalFov(settings.fov*(a.slot===3?1:1-.304*a.ads),camera.aspect);
 const fov=360/Math.PI*Math.atan(Math.tan(hfov/2)/camera.aspect/opticalScale());
 if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
 a.projectScale=camera.projectionMatrix.elements[5]*.5;
 const section=L.extra.section(v.x,v.z,v.y);
 camera.updateMatrixWorld();
 cameraFrustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 const behindEastBend=!L.arena&&(v.x>=28||v.x>20&&!cameraFrustum.intersectsBox(east.door)&&!cameraFrustum.intersectsBox(east.courtyard));
 camera.layers.mask=L.arena||section||behindEastBend?1:west.visibleLayers(cameraFrustum,v);
 const throughGlass=station.cull(camera,cameraFrustum)&&Math.abs(v.x)<12.25;
 const visible=L.arena?{}:expansion.prepare(section,v,cameraFrustum,!!L.extra.north,throughGlass,opticalScale());
 // Restore the detailed rig when the suit fills the scope, even if it is
 // far across the yard. The simplified rig never changes hit detection.
 const detailRange=Math.max(11,1.8*view.height*a.projectScale/115);
 for(let b of a.party?a.bots.concat(a.allies):a.bots){
   if(a.follow===b){b.actor.root.visible=false;continue}
   const model=b,bx=model.drawX??b.x,by=model.y,bz=model.drawZ??b.z;
   if(b.vaporized&&!b.hp){b.actor.root.visible=false;continue}
   const region=L.extra.section(bx,bz,by);
   const inLink=bx>=19.7&&bx<28||bx< -14.2&&bx> -19.2&&bz< -9.1;
   b.actor.root.visible=L.arena?true:region?expansion.shows(region,bz):section&&inLink?
     (bx>0?visible.intoEast:visible.intoWest):bx>=19.7?visible.east:L.inLab(bx,bz)
     ? visible.west&&(v.x< -14&&v.z< -12||v.x<=-23||section==='road'||section==='north')
     : (camera.layers.mask&2)!==0||bx< -11.7&&!section&&v.x> -23;
   const mark=scanning&&b.hp>0;
   if(!b.actor.root.visible&&!mark)continue;
   if(b.id)b.actor.root.scale.setScalar(b.size||1);
   bounds.radius=b.jet>0?b.jet+1:(2.1+.34*((b.headScale||1)-1))*(b.size||1);
   bounds.center.set(bx,by+.85*(b.size||1),bz);
   if(!cameraFrustum.intersectsSphere(bounds)||!L.arena&&expansion.hiddenBehindWall(v,bounds)){
     b.actor.root.visible=false;if(!mark)continue;
   }
   b.actor.root.position.set(bx,by,bz);b.actor.root.rotation.y=model.angle-(b.turn||0);
   // Derive the remote climbing pose from the interpolated position. Keep
   // the existing seven-field room protocol and leave local aim independent.
   const rail=b.id&&L.east.machine?.ladders.find(r=>Math.abs(bx-r.feetX)<.09&&Math.abs(bz-r.z)<.09)||L.lab.ladder;
   let climb=0;
   if(b.id&&b.hp&&Math.abs(bx-rail.feetX)<.09&&Math.abs(bz-rail.z)<.09){
     climb=clamp(Math.min(by-rail.bottom,(rail.endY??0)-by)*3.4);
     const delta=(rail.side?(rail.side>0?Math.PI:0):Math.PI/2)-model.angle;
     b.actor.root.rotation.y+=Math.atan2(sin(delta),cos(delta))*climb;
   }
   const distant=!b.id&&bounds.center.distanceToSquared(camera.position)>(detailRange*(b.size||1))**2;
   b.actor.update(dt,{distant,unit:b.role?b:null,headScale:b.headScale,bigHead:!!a.pvp?.bigHead,time:a.t,phase:b.phase,move:model.move,alert:b.alert,hit:b.hit,headHit:b.headHit,dead:b.dead,flash:b.flash,low:b.low,flat:b.flat,lean:b.lean,shield:b.shield,slot:b.slot,themed:b.themed,swing:b.swing,inspect:b.inspect,pumping:b.pumping,
     climb,pull:b.pull||0,slide:b.slidePose,cant:b.cant,rung:climb?(by-rail.bottom)/rail.rung:0,turn:b.turn,spinPitch:b.spinPitch});
   if(mark){
     const actor=b.actor;
     if(!actor.scanShape)addScanShape(actor);
     const shape=actor.scanShape;
     shape.geometry=actor.scanSuit.geometry;
     shape.material=(a.party&&b.id||a.actions.reveal&&a.pvp&&b.team===a.pvp.team)?allyInk:scanInk;
     shape.visible=cameraFrustum.intersectsSphere(bounds);
     if(!b.actor.root.visible)b.actor.root.updateMatrixWorld(true);
   }
 }
 station.animate(a.t);
 vm.camera.rotation.z=.10*lean-.13*skid;
 vm.climb(p,p.climb?.rail||L.lab.ladder);vm.mantle(p);
 a.beam=null;
 a.finish=selection(a.slot);
 vm.update(dt,{douse:!p.climb&&!m?a.douse:0,time:a.t,ads:a.ads,move:a.move,sprint:a.sprint,crouch:p.low,phase:a.phase,reload:a.reload,pumpLoad:a.pumpLoad,swayX:a.swayX,swayY:a.swayY,slot:a.slot,swing:a.swing,inspect:a.inspect,handed:a.handed,cycle:a.cycle,zoom:a.zoom,cant:a.cant,traceLaser:updateLaser,opticView:a.opticView,hoist,swap:Math.max(a.swap,1.85*p.grip,1.83*hoist),skin:settings.skin,awmSkin:settings.awmSkin,fill:a.weapons[0].mag/a.weapons[0].cap,empty:!a.weapons[a.slot].mag});
 renderer.clear();renderer.render(scene,camera);
 // Draw the real world before the clear panes. The glass tint and its
 // printed band blend over the scenery without resetting scene depth.
 if(!L.arena)expansion.render(camera,v,section);
 if(visible.west)west.render(camera,v,cameraFrustum,a.t,visible.intoWest);
 if(visible.east)east.render(camera,v,cameraFrustum,visible.lowerHall,visible.intoEast);
 if(L.devices)windowsFX.render(renderer,camera,dt,p,visible.west,expansion);
 drawActorEffects();
 ballistics.render(renderer,camera,dt);
 turbines.render(renderer,camera);finishFX.render(renderer,camera);
 if(scanning){renderer.clearDepth();renderer.render(scanScene,camera)}
 if(!a.hard||a.hp>0){renderer.clearDepth();renderer.render(vm.scene,vm.camera)}
 hud.draw(a,camera);
}
function schedule(){if(!framePending){framePending=true;requestAnimationFrame(frame)}}
function frame(now){
 framePending=false;if(mode!=='playing')return;
 if(touch&&!touch.frames.due(now)){schedule();return}
 // Keep real walking speed down to 10 fps. Integrate in short steps so
 // collision never sees a long jump, and discard tab switches/long freezes.
 const elapsed=Math.max(0,(now-last)/1000);last=Math.max(now,last);
 const dt=elapsed>.18?1/24:Math.min(elapsed,.1);
 if(!a.bigMap)adaptScale(elapsed);
 let remaining=dt;
 while(remaining>1e-6&&mode==='playing'){
   let d=Math.min(remaining,1/90);step(d);remaining-=d;
 }
 if(mode!=='playing')return;
 if((a.pvp||a.party)&&a.hp>0)sendPose();
 // The tactical chart covers the world. Keep its markers, hit warnings,
 // game steps and room updates live; refresh only the dim 3D layer at 30 Hz.
 const deferred=(a.mapDelta||0)+dt;
 if(a.bigMap&&a.mapDelta!=null&&deferred<1/30){a.mapDelta=deferred;hud.draw(a,camera)}
 else {a.mapDelta=a.bigMap?0:null;render(deferred)}
 touch?.frames.drawn(now);
 if(mode==='playing')schedule();
}
// The bundled edition can start before the trailing artwork finishes.
// In the unbundled development page, wait for the separate resources.
window.addEventListener('load',()=>{document.fonts.ready.then(()=>{if(!building&&!ready)setTimeout(makeScene,0)})},{once:true});
touch?.attach({
 press:pressCommand,release:releaseCommand,pause,
 state:()=>a,level:()=>L,aim:()=>mouseAim,options:()=>settings,
 floor:()=>hud.onFloor(p),reset:resetInput,
 look(dx,dy){
   if(!p||mode!=='playing'||a.hp<=0||a.bigMap||!Number.isFinite(dx+dy))return;
   p.angle+=dx;p.pitch=clamp(p.pitch-dy,-1.46,1.46);
   a.swayX=clamp(a.swayX+dx*4,-1,1);a.swayY=clamp(a.swayY+dy*5,-1,1);
 }
});
lobbyScreen.ready();
if(downloaded||!document.currentScript?.src)document.fonts.ready.then(()=>setTimeout(makeScene,0));
})();

