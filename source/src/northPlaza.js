'use strict';

// North entry court. Its service lanes meet the two lab doors at y=2.8.
function buildNorthPlaza(K,G){
  const {box,rod,beam,tile,mat}=K,{palm,hedge,bush}=G;
  const black=0x161e25,steel=0x36434c,dark=0x252f38,gray=0x788388;
  const yellow=0xd2a649, ivory=0xe3e3dc, chalk=0xc2c7c4;
  const asphalt=tile(0x50575b,5,8),stone=tile(0xb8b2a7,14,4);
  const lit=mat(0xfff8e6,{emissive:0x948771});
  function block(x,z,a,b,w,d,m){
    box(x,(a+b)*.5,z,w,b-a,d,m);
  }
  // The top face of each sloped slab follows the line between (z0,a) and (z1,b).
  function slope(x,w,z0,z1,a,b,thickness,m){
    const angle=-Math.atan2(b-a,z1-z0);
    box(x,(a+b-thickness*Math.cos(angle))*.5,(z1+z0-thickness*Math.sin(angle))*.5,
      w,thickness,Math.hypot(z1-z0,b-a),m,0,0,angle);
  }
  function stairs(x,w,z0,z1,a,b,n,strip=false){
    const d=(z1-z0)/n,h=(b-a)/n;
    for(let j=0;j<n;j++){
      const y=a+(j+1)*h,z=z0+j*d;
      block(x,z+d/2,a,y,w,d,dark);
      box(x,y-.021,z-.012,w,.04,.046,strip?0x626d74:gray);
      if(strip){
        const modules=Math.floor(w/.65);
        for(let i=0;i<modules;i++)box(x+w*((i+.5+.25*(j%2))/modules-.5),y-.039,z-.04,.26,.033,.014,lit);
      }
    }
  }
  function planter(x,y,z,w,d,h,trim=.47){
    block(x,z,y,y+h,w,d,steel);
    box(x,y+.068,z,w+.018,.126,d+.018,black);
    box(x,y+h-.029,z,w+.04,.06,d+.04,gray);
    box(x,y+h,z,w-.12,.027,d-.12,0x47372a);
    hedge(x,y+h,z,w-.13,d-.13,trim);
  }
  function caseBox(x,y,z,w,d,h,c){
    block(x,z,y+.033,y+h,w,d,c);
    box(x,y+.058,z,w+.045,.114,d+.041,black);
    box(x,y+h-.041,z,w+.028,.076,d+.03,gray);
    for(let s of [-1,1]){
      for(let t of [-1,1])box(x+s*(w/2-.046),y+h/2,z+t*(d/2-.026),.085,h,.097,steel);
      box(x+w*.33*s,y+h-.153,z-d/2-.017,.069,.188,.061,chalk);
      box(x+w*.38*s,y+.07,z-d/2-.038,.075,.051,.02,0xbd4c19);
      box(x+w*.5*s,y+h*.47,z,.045,h*.42,d*.65,dark);
    }
    box(x,y+h*.49,z-d/2-.015,w*.38,.054,.041,black);
  }

  // The truck apron ends in a full-width landing between the two flights.
  block(1.77,-49.9,0,2.8,35.04,9.8,stone);
  stairs(0,12.4,-58,-54.8,0,2.8,15);
  for(const [x,w] of [[-10.975,9.55],[12.745,13.09]]){
    slope(x,w,-60,-54.8,0,2.8,.33,asphalt);
    block(x,-49.9,2.8,2.812,w,9.8,asphalt);
    box(x,2.821,-52.45,w,.015,.084,0xb4b5a9);
    box(x,2.821,-52.62,w,.015,.046,yellow);
  }
  for(const side of [-1,1]){
    slope(side*6.16,.18,-58,-54.8,.14,2.94,.24,gray);
    const x=side*8.7;
    box(x,2.823,-49.37,4.26,.014,.077,ivory);
    for(let j=0;j<5;j++)box(x+(j-2)*.83,2.827,-48.98,.067,.014,.8,ivory,.52);
  }

  // The central ramp splits the upper set of steps above the landing.
  const upper=4.56;
  stairs(0,12.34,-51.41,-49.09,2.8,3.59,7,true);
  block(0,-48.375,2.8,3.59,12.34,1.43,asphalt);
  for(let side of [-1,1]){
    stairs(side*3.83,4.67,-47.66,-45,3.59,upper,8,true);
    slope(side*1.52,.074,-47.66,-45,3.62,upper+.03,.08,ivory);
    for(let [z0,z1,a,b] of [[-51.41,-49.09,2.8,3.59],[-49.09,-47.66,3.59,3.59],[-47.66,-45,3.59,upper]]){
      slope(side*6.16,.28,z0,z1,a+.25,b+.25,.44,steel);
      slope(side*6.16,.24,z0,z1,a+.264,b+.264,.047,chalk);
    }
    planter(side*5.73,3.59,-48.37,.76,1.27,.25,.31);
  }
  slope(0,3.05,-47.66,-45,3.59,upper,.42,asphalt);
  box(0,3.87,-45.23,2.99,.84,.42,steel);

  // Raised causeway, loading stripes and recessed service covers.
  block(0,-33.5,2.78,upper,12.33,23,asphalt);
  for(const side of [-1,1]){
    for(let i=0;i<5;i++)box(side*3.89,upper+.011,-43.83+2.37*i,.069,.019,1.36,0xd2d2c6);
    box(side*5.97,upper+.039,-33.5,.19,.11,23,chalk);
    block(side*11.52,-33.49,2.799,2.828,10.61,22.96,asphalt);
    box(side*8.32,2.838,-33.5,.067,.014,22.94,0xcacac5);
    for(let j=0;j<10;j++)box(side*12.04,2.837,-43.82+j*2.12,.076,.013,.99,0xc9cabf);
    planter(side*5.08,upper,-41.46,1.09,6.38,.239,.37);
    planter(side*15.39,2.83,-37.44,2.03,12.96,.52,.67);
    palm(side*15.46,3.35,-40.36,8.65);
    palm(side*15.13,3.35,-36.18,8.01);
    palm(side*15.56,3.35,-32.25,6.69);
    planter(side*13.64,2.83,-42.18,1.38,3.51,.52,.71);
    palm(side*13.58,3.35,-41.92,6.36);
    bush(side*13.55,3.35,-42.94,.97);
    planter(side*4.19,upper,-34.84,1.56,3.57,.39,.48);
    palm(side*4.34,upper+.39,-34.9,5.76);
    palm(side*3.8,upper+.39,-33.69,4.23);
  }
  for(let i=0;i<5;i++){
    const z=-43.74+i*1.58;
    box(0,upper+.013,z,2.98,.025,1.22,i%2?0x626969:0x69706e);
    box(0,upper+.026,z-.5,2.19,.023,.17,black);
    box(0,upper+.03,z-.27,1.46,.024,.067,steel);
    for(const s of [-1,1])box(s*1.349,upper+.031,z,.06,.028,.81,steel);
  }
  planter(.03,upper,-31.07,5.21,1.21,.44,.61);
  caseBox(-.26,upper,-35.68,1.43,1.08,.62,steel);

  // Landing beneath the overhead office, with twin staircases and railings.
  const deck=6.72;
  block(0,-24.32,deck-.44,deck,20.51,4.64,steel);
  box(0,deck-.36,-26.68,20.5,.19,.27,dark);
  for(let side of [-1,1]){
    block(side*15.62,-24.32,deck-.44,deck,5.56,4.64,steel);
    block(side*11.54,-22.92,deck-.44,deck,2.64,1.84,steel);
    for(let x of [8.98,16.91])block(x*side,-24.46,2.8,deck-.42,1.14,3.68,steel);
    for(let [a,b,n] of [[8.53,10.23,2],[12.88,17.49,5]]){
      for(let j=0;j<=n;j++){
        const x=side*(a+j*(b-a)/n);
        rod([x,deck,-26.57],[x,deck+.96,-26.57],.026,black);
      }
      for(let y of [deck+.39,deck+.97])rod([side*a,y,-26.57],[side*b,y,-26.57],.036,steel);
    }
    const x=side*5.65;
    stairs(x,3.72,-32.09,-26.64,upper,deck,14);
    slope(x-side*1.13,.93,-32.09,-26.64,upper+.058,deck+.036,.14,gray);
    for(let k=0;k<13;k++){
      const t=k/13;
      box(x-side*1.13,upper+.12+(deck-upper)*t,-32+t*5.45,.87,.049,.171,ivory,0,0,-.37);
    }
    for(let end of [-1,1]){
      const xx=x+end*1.84;
      slope(xx,.22,-32.09,-26.64,upper+.33,deck+.33,.57,black);
      beam([xx,upper+.4,-32.09],[xx,deck+.4,-26.64],.062,gray);
    }
    caseBox(x+side*.11,upper,-32.84,1.38,1.09,.72,black);
    caseBox(x-side*.03,upper+.72,-32.81,1.29,1.03,.67,steel);
    planter(side*2.78,deck,-25.42,2.77,1.16,.22,.45);
    bush(side*2.85,deck+.22,-25.52,.91);
    // Side flights climb through openings in the deck.
    stairs(side*11.54,2.62,-31.9,-23.84,2.83,deck,21);
    for(let f of [-1,1]){
      const xx=side*11.54+f*1.286;
      slope(xx,.11,-31.9,-23.84,3.22,deck+.39,.51,steel);
      beam([xx,3.36,-31.9],[xx,deck+.53,-23.84],.046,gray);
    }
  }

  // Freight stack at the entrance to the lime-trimmed wing.
  for(let base of [2.82,4.95]){
    block(15.5,-48.71,base,base+2.13,4.21,2.24,0x747978);
    for(let i=0;i<18;i++)box(13.56+.229*i,base+1.06,-49.84,.089,1.99,.055,0x929391);
    for(let j of [-1,1]){
      box(15.5,base+1.07+j*.984,-48.72,4.28,.16,2.36,steel);
      box(15.5+j*2.075,base+1.065,-49.85,.14,2.13,.17,gray);
      box(13.36,base+1.07,-48.71+j*.54,.12,1.94,1.02,gray);
      box(13.29,base+1.07,-48.71+j*.33,.075,2.09,.08,steel);
    }
  }
  for(let side of [-1,1]){
    const x=side*11.58,z=-46.19;
    rod([x,2.82,z],[x,7.53,z],.057,steel);
    rod([x,2.82,z],[x,3.27,z],.125,gray);
    for(let f of [-1,1]){
      beam([x,7.49,z],[x+.79*f,7.91,z+.32*f],.088,steel);
      box(x+.895*f,7.94,z+.365*f,.62,.079,.155,gray,-.39);
      box(x+.895*f,7.894,z+.365*f,.6,.021,.14,lit,-.39);
    }
  }

  // White electric apron tug with a low tow bar, open cab and safety cage.
  function tug(x,y,z){
    const B=(a,b,c,w,h,d,m)=>box(x+a,y+b,z+c,w,h,d,m);
    B(0,.325,0,1.27,.29,2.08,black);
    B(0,.52,-.015,1.23,.34,1.99,chalk);
    B(0,.705,-.62,1.22,.114,.87,ivory);
    B(0,.452,-1.073,1.32,.152,.146,steel);
    B(0,.562,-1.016,.62,.12,.07,black);
    B(0,.541,1.11,.39,.127,.38,steel);
    B(0,.63,.66,1.26,.32,.58,ivory);
    B(0,.792,.13,.57,.177,.54,black);
    B(0,1.006,.39,.58,.39,.129,dark);
    for(let s of [-1,1]){
      rod([x+s*.575,y+.59,z+.78],[x+s*.575,y+1.94,z+.78],.037,steel);
      rod([x+s*.575,y+1.94,z+.78],[x+s*.575,y+1.94,z-.25],.035,steel);
      rod([x+s*.575,y+.68,z-.44],[x+s*.575,y+1.94,z-.25],.03,steel);
      B(s*.476,.61,-1.038,.169,.088,.078,lit);
      B(s*.579,.914,.78,.106,.39,.264,gray);
      for(let dz of [-.694,.696]){
        const axle=(a,b,r,c)=>rod([x+s*a,y+.295,z+dz],[x+s*b,y+.295,z+dz],r,c);
        axle(.477,.696,.289,black);axle(.695,.716,.166,gray);axle(.716,.735,.093,steel);
      }
    }
    B(0,1.976,.245,1.27,.081,1.18,ivory);
    B(0,1.91,-.291,1.25,.082,.068,steel);
    B(.498,2.077,.61,.117,.13,.117,0xf39519);
  }
  tug(.47,2.805,-53.25);
  for(let x of [1.94,3.45])caseBox(x,2.8,-52.49,1.47,1.18,1.02,dark);
  caseBox(-2.06,2.8,-52.91,1.08,1.13,1.23,steel);
  caseBox(-3.51,2.8,-53.19,1.45,1.26,.86,black);
  caseBox(-3.49,3.66,-53.21,1.42,1.2,.75,steel);
  caseBox(3.08,0,-59.9,1.62,1.27,1.41,gray);
  caseBox(4.74,0,-60.42,1.45,1.26,1.14,steel);
  caseBox(-2.99,0,-59.88,1.33,1.51,1.26,dark);
}
