'use strict';
// Southern pair of halls. The terrace is y=2.8, both main facades face +Z.
function buildSouthWings(K){
  const {box,beam,rod,sign,stamp}=K, half=Math.PI/2;
  const pore=0x929290, seam=0x686d6d, steel=0x384044, dark=0x222a30, deep=0x151c20;
  const chalk=0xdcd7cf, white=0xe9e7e1, gray=0xb2b2af, trim=0xc6c9ca, lead=0x5d6264;
  const cuboid=(a,b,bot,top,back,front,c)=>box((a+b)/2,(bot+top)/2,(back+front)/2,b-a,top-bot,front-back,c);
  const poly=(c,style,pts)=>{
    c.fillStyle=style;c.beginPath();pts.forEach(([u,v],i)=>i?c.lineTo(u,v):c.moveTo(u,v));c.closePath();c.fill()
  };
  const glow=stamp((c,w,h)=>{
    const g=c.createRadialGradient(w/2,8,0,w/2,8,w/2);
    g.addColorStop(0,'#fffbeaff');g.addColorStop(.14,'#fffbeeb5');
    g.addColorStop(.52,'#fff2dc44');g.addColorStop(1,'#ffe6bc00');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  },128,72);
  const soot=stamp((c,w,h)=>{
    let g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#081521bf');g.addColorStop(.44,'#12202b35');g.addColorStop(1,'#10212b00');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  },64,128);
  function downlight(x,y,z){
    box(x,y,z,.42,.14,.31,steel);box(x,y-.071,z+.02,.3,.026,.22,0xfff5db);
    sign(x,y-.48,z+.17,1.95,1.11,glow)
  }
  function strip(x,y,z,w,h,green=false){
    let banner=stamp((c,W,H)=>{
      const a=green?'#96d338':'#1787d3',b=green?'#7ec441':'#135fb7';
      c.fillStyle=a;c.fillRect(0,0,W,H);
      poly(c,'#f4f9f7',[[12,0],[94,0],[94,785],[12,703]]);
      poly(c,b,[[0,580],[128,791],[128,1012],[0,720]]);
      poly(c,'#e7f4ff',[[0,745],[128,924],[128,965],[0,811]]);
      poly(c,'#eff8ff',[[128,698],[79,897],[111,944],[128,834]]);
      c.save();c.translate(65,58);c.rotate(half);
      c.fillStyle=green?'#89bb43':'#6193bc';c.font='900 48px Arial';c.fillText('H Λ W K',0,32);
      c.fillStyle='#ecf6ff';c.font='bold 18px Arial';c.fillText('A E R O S P A C E',40,-37);c.restore();
      for(let i=0;i<8;i++){c.fillStyle='#ffffff57';c.fillRect(3,820+i*22,18,3)}
    },128,1024);
    box(x,y,z,w+.31,h+.18,.23,steel);
    sign(x,y,z+.125,w,h,banner);
  }
  function rack(a,b,y,z,N){
    const d=(b-a)/N;
    rod([a,y+.45,z],[b,y+.45,z],.033,trim);
    for(let j=0;j<=N;j++)rod([a+d*j,y,z],[a+d*j,y+.45,z],.03,lead);
  }
  function cap(a,b,y0,y1,z,finish){
    const w=b-a,h=y1-y0,mid=(a+b)/2;
    cuboid(a,b,y0,y1,-1.5,z,finish);
    box(mid,y0-.07,z-.4,w+.14,.16,1.06,dark);
    box(mid,y1+.06,z-.29,w+.12,.13,.75,steel);
    box(mid,y1+.2,z-.27,w+.09,.16,.69,trim);
    const n=Math.round(w/.395);
    for(let i=0;i<n;i++){
      const x=a+(i+.5)*w/n;
      box(x,(y1+y0)/2,z+.015,.048,h-.035,.112,steel);
      box(x+.032,(y1+y0)/2,z+.056,.021,h-.035,.036,0x909496);
    }
    for(let x=a+.4;x<b;x+=1.58)beam([x,y0-.64,z-.99],[x,y0-.06,z-.21],.099,lead,.14);
    for(let x of [a,b])box(x,(y1+y0)/2,z-.18,.156,h,.47,lead)
  }
  // Left: tall ivory panels above a recessed blue loading gallery.
  {
    cuboid(-47,-18.9,2.79,6.76,-2,27.02,lead);
    cuboid(-47,-18.9,6.37,17.87,-2,27.73,pore);
    cuboid(-47,-18.75,17.86,18.1,-2,27.99,trim);
    cuboid(-47,-18.75,17.66,17.85,27.6,28.03,steel);
    const intervals=[-46.9,-41.7,-39.86,-35.95,-32.32,-29.2,-23.7,-19.15];
    for(let i=1;i<intervals.length;i++){
      const a=intervals[i-1]+.034,b=intervals[i]-.034;
      cuboid(a,b,6.79,17.64,27.71,27.98,i%3===0?0xd5d1cd:chalk);
      if(i>4)for(let y of [10.35,14.13])box((a+b)/2,y,27.99,b-a,.022,.032,0xb4b3ac);
    }
    cuboid(-46.95,-40.34,2.8,19.2,-1.99,28.33,lead);
    cuboid(-41.54,-40.91,2.8,19.86,28.27,28.7,steel);
    // Angled color break on the outer panels.
    sign(-38.22,10.1,28.01,4.28,6.5,stamp((c,w,h)=>{
      poly(c,'#747777',[[0,0],[.5*w,0],[w,h],[0,h]]);
      poly(c,'#404a52',[[0,0],[.52*w,0],[w,h],[.97*w,h],[.5*w,7],[0,7]]);
    },256,512));
    cap(-29.51,-18.7,17.49,22.66,28.54,0x757b7c);
    rack(-29.08,-19.11,22.93,28.23,5);
    for(let i=0;i<19;i++)box(-18.65,20.02,28.13-i*.39,.075,5.13,.045,steel);
    box(-18.85,15.08,27.98,.36,14.51,.37,steel);
    box(-19.25,11.89,28.06,.12,10.07,.23,lead);
    box(-19.26,12.13,28.12,.045,9.98,.21,trim);
    strip(-22.67,12.1,28.02,1.96,10.53);
    box(-29.32,10.74,28.07,.104,7.82,.163,seam);
    beam([-29.32,14.64,28.1],[-30.47,17.67,28.1],.145,steel);
    box(-29.32,14.65,28.12,.233,.33,.26,steel);
    for(let i=0;i<4;i++)box(-19.17,8+i*2.25,28.11,.29,.09,.31,lead);
    // Slender cantilever above the recessed doors.
    box(-29.67,6.58,28.11,21.53,.21,2.54,lead);
    box(-29.67,6.72,29.32,21.53,.085,.18,trim);
    box(-29.67,6.412,28.67,21.52,.139,1.45,steel);
    for(let x=-39.22;x< -19.3;x+=2.19){
      rod([x,7.63,28.09],[x,6.74,29.36],.029,seam);
      box(x,7.63,28.077,.085,.149,.21,steel);
    }
    cuboid(-40.32,-19.05,2.8,3.84,26.98,27.13,0x264878);
    for(let x of [-29,-27.9,-20,-19.2]){
      box(x,4.62,27.37,.72,3.61,.87,0x848588);
      box(x,3.33,27.42,.729,1.06,.878,0x254674);
      downlight(x,5.98,27.82);
    }
    cuboid(-27.11,-21.22,2.8,5.68,27,27.42,dark);
    for(let x of [-25.49,-22.86]){
      box(x,3.98,27.43,2.58,2.53,.2,0x696e77);
      box(x,3.98,27.54,2.18,2.31,.025,0x747a80)
    }
    sign(-24.18,5.92,27.66,6.56,1.61,soot);
    sign(-24.12,16.99,28.21,9.88,1.19,soot);
    for(let j=0;j<6;j++){
      let z=25.9-j*4.8;
      box(-18.79,11.94,z,.23,10.24,4.7,gray);
      box(-18.79,5.03,z,.23,4.05,4.7,seam);
      box(-18.62,4.02,z,.08,.49,4.79,0x244e7f);
    }
  }
  // Right: technical glass blades, lime-colored vertical band and recessed hangar bay.
  {
    cuboid(14.83,43.81,2.76,17.36,-3,31.05,pore);
    cuboid(14.83,23.95,3,19.45,25,31.7,gray);
    cuboid(14.8,23.28,18.03,22.92,-2.87,31.46,lead);
    // West return, descending upper cladding and angled metal braces.
    for(let j=0;j<7;j++){
      let z=28.88-4.74*j;
      box(14.78,10.19,z,.33,14.58,4.682,j%3===1?0xc1c1bc:0xccc9c3);
      box(14.67,16.56,z,.38,1.11,4.679,0xb2b2b0);
      box(14.59,3.01,z,.28,.49,4.75,0x529329);
    }
    cuboid(13.73,15.59,16.8,22.83,-2.76,30.11,0x595f64);
    box(13.74,22.88,13.74,.46,.18,32.96,trim);
    box(13.73,16.86,13.97,.38,.199,32.48,dark);
    for(let j=0;j<80;j++)box(13.7,19.86,-2.46+j*.404,.09,5.83,.052,steel);
    box(13.61,19.86,14.06,.11,5.83,.48,0x4b972d);
    for(let z=1.2;z<29.6;z+=2.16){
      beam([14.63,16.03,z],[13.78,16.88,z],.145,lead);
      box(14.39,15.99,z,.48,.16,.218,seam)
    }
    for(let z of [23.17,29.99]){
      box(14.53,14.96,z,.3,4.07,.38,steel);
      box(14.366,14.96,z,.072,4.04,.049,trim)
    }
    box(14.541,14.94,26.81,.21,3.16,5.99,steel);
    for(let z of [24.65,26.67,28.69])box(14.38,14.92,z,.16,2.82,1.9,0x49565d);
    // Recessed service truss and stepped flashing above the corner.
    box(13.58,19.39,28.88,.14,4.88,2.07,dark);
    for(let z of [27.8,29.95])box(13.46,19.44,z,.17,5.05,.14,gray);
    for(let i=0;i<4;i++){
      const y=17.02+1.15*i;
      beam([13.43,y,i%2?29.94:27.86],[13.43,y+1.15,i%2?27.86:29.94],.106,gray);
    }
    beam([14.25,20.78,21.86],[13.42,20.19,24.15],.33,white);
    beam([13.42,20.19,24.15],[13.42,21.34,27.97],.35,white);
    beam([13.42,21.34,27.97],[13.43,19.66,28.93],.27,gray);
    box(14.2,21.68,29.72,1.22,2.32,4.05,seam);
    // Front tower shell and upper corner service rail.
    for(let x of [14.93,19.1,23.4])box(x,9.04,31.83,.4,12.42,.54,0xd6d1cd);
    cuboid(14.83,23.58,2.77,15.16,31.57,32,0xd8d4cf);
    cuboid(15.38,23.64,15.19,18.83,31.61,31.9,0xc7c2bb);
    cuboid(14.61,15.52,2.78,15.73,31.91,32.14,white);
    cuboid(20.63,23.62,2.78,15.36,31.92,32.12,chalk);
    for(let x of [15.68,20.42]){
      box(x,7.38,32.13,.19,9.53,.28,steel);
      box(x-.058,7.37,32.17,.039,9.57,.287,deep);
    }
    box(18.07,12,32.18,4.92,.196,.27,steel);
    box(18.05,11.1,32.125,4.57,1.53,.18,0x98958a);
    box(18.05,10.065,32.126,4.57,.51,.18,0xb7881b);
    box(18.05,9.39,32.126,4.57,.94,.18,0xbd8f20);
    sign(18.05,9.47,32.25,4.54,.93,stamp((c,w,h)=>{
      c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f5ecbc';
      c.font='700 49px Arial';c.fillText('DARK CHAMBER',w/2,h/2)
    },512,128));
    for(let i=0;i<4;i++)box(18.05,3.55+i*1.49,32.157,4.53,1.446,.173,0xcac9c4);
    sign(18.05,11.43,32.34,4.57,.99,soot);
    // Stepped, ribbed overhang above the entrance.
    cap(14.25,23.53,19.04,22.94,31.94,0x575b58);
    box(17.58,22.31,32.11,6.35,.21,.19,gray);
    for(let x of [14.49,20.43])box(x,21.37,32.16,.097,1.99,.096,gray);
    for(let j=0;j<7;j++)box(16.71,19.92+j*.214,32.22,3.6,.065,.13,trim);
    // Gantry against the corner of the black louver bank.
    box(33.81,11.19,31.37,20.49,12.88,.78,deep);
    for(let x of [23.75,25.54])box(x,10.17,32,.2,14.82,.25,steel);
    for(let j=0;j<7;j++){
      const y=3.02+2.031*j;
      beam([23.77,y+(j%2?2:0),32.01],[25.5,y+(j%2?0:2),32.01],.188,seam);
      box(24.62,y,31.998,1.87,.088,.186,steel);
    }
    strip(26.64,11.31,32,1.91,12.74,true);
    for(let j=0;j<9;j++){
      const x=28.05+j*1.818;
      box(x,11.61,31.997,.31,11.81,.93,0x697572,-.23);
      box(x-.107,11.61,32.443,.217,11.81,.066,0xd8dcd6,-.23);
      box(x+.8,11.61,31.855,.056,11.81,.26,0x334244);
      box(x+.98,11.61,31.861,.032,11.81,.27,0x394c4c);
    }
    cuboid(27.56,43.99,5.33,5.73,31.89,32.6,gray);
    cuboid(27.56,43.99,5.71,5.83,31.71,32.68,trim);
    cuboid(27.56,43.99,2.76,5.33,31.05,31.43,lead);
    for(let j=0;j<6;j++){
      const x=31.19+j*.81;
      box(x,3.99,31.66,.798,2.51,.41,deep);
      box(x,4.28,31.88,.7,1.27,.1,0x4a737c);
      box(x,4.33,31.962,.76,.05,.16,steel);
    }
    for(let x of [28.22,37.05,43]){
      box(x,4.02,31.91,1.25,2.7,1.04,seam);downlight(x,4.93,32.46)
    }
    cap(23.48,43.98,17.66,24.59,32.5,0x555552);
    box(29.86,21.18,32.61,.27,7.11,.22,white);
    box(30.14,21.18,32.606,.22,7.11,.23,steel);
    sign(36.92,21.97,32.715,10.57,2.7,stamp((c,w,h)=>{
      c.fillStyle='#d7dce0';
      const mark=[[20,131],[111,26],[111,122],[136,122],[136,26],[227,131],[136,231],[136,161],[111,161],[111,231]];
      c.shadowColor='#121a23';c.shadowBlur=8;c.shadowOffsetY=10;c.shadowOffsetX=4;
      poly(c,'#d7dce0',mark);
      poly(c,'#626568',[[57,132],[89,95],[89,167]]);
      poly(c,'#626568',[[159,166],[159,96],[191,132]]);
      c.font='900 175px Arial';c.textBaseline='middle';c.fillStyle='#d7dce0';c.fillText('HΛWK',262,148,698);
    },1024,256));
    sign(35.88,16.82,32.6,15.96,1.61,soot);
  }
}

