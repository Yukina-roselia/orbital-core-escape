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
