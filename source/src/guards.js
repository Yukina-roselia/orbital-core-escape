/* Original orbital facility security suits. Each rigid panel is weighted to a
   single joint; every suit is one draw, with an extra contact shadow. */
(function (T) {
  'use strict';
  const V = T.Vector3, PI = Math.PI, sin = Math.sin, cos = Math.cos;
  const mobile=typeof document!=='undefined'&&document.documentElement?.dataset?.edition==='mobile';
  const mix = (a,b,k) => a+(b-a)*k, smooth = T.MathUtils.smoothstep;
  const upAxis=new V(0,1,0);
  const forms = [], skeletonNames = ['pelvis','chest','head','tool','rotor'];
  for (let i=0; i<2; i++) for (const key of ['upper','fore','thigh','shin','foot']) skeletonNames.push(key+i);
  const shadowPlane = new T.PlaneGeometry(1,1);
  let shadowMap, flashMap, shieldMap;
  const teamKits=[
    {shell:0xff9b42,plate:0xe65b1c,band:0xff7622,light:0xff591b,hot:0xffc578},
    {shell:0x53beff,plate:0x1474d4,band:0x2599ff,light:0x2caaff,hot:0xacf1ff}
  ];

  const variants={
    ninja:{shell:0x1c1c24,plate:0x272936,band:0x932736,light:0xbd9075,hot:0xebf7ff,signal:[.08,.11,.16]},
    sniper:{shell:0xa1a68d,plate:0x4c594e,band:0xc28234,light:0xe98437,hot:0xffeab7,signal:[1.15,.32,.046]},
    shield:{shell:0xcadce1,plate:0x355772,band:0x118fa2,light:0x24d8ff,hot:0xf1ffff,signal:[.014,.72,1.14]},
    heavy:{shell:0xffbd47,plate:0x534f47,band:0xea8721,light:0xffba17,hot:0xffffbf,signal:[1.24,.52,.019]},
    flame:{shell:0xd6341c,plate:0x672317,band:0xff6f27,light:0xff450b,hot:0xffdf79,signal:[1.31,.085,.012]}
  };

  function skin(type,team,item=0,role='',distant=false) {
    const kit=teamKits[team],paint=kit||variants[role];
    const dark=0x121923, black=0x070d13, rubber=0x242e38, cloth=0x303d48,
      iron=0x485764, steel=0x768798, bone=paint?.shell??[0xaebcc5,0xd2d9d6,0x89969e][type],
      plate=paint?.plate??[0x536470,0x96a7b1,0x2e3741][type],
      orange=paint?.band??[0xe95122,0xf44916,0xff6a16][type], light=paint?.light??0xff4416, hot=paint?.hot??0xffac54;
    const pos=[], nor=[], col=[], ix=[], bones=[], weights=[], signals=[];
    const a=new V(), b=new V(), normal=new V(), rgb=new T.Color();
    let joint=0;
    function face(points,c) {
      normal.crossVectors(a.subVectors(points[1],points[0]),b.subVectors(points[2],points[0])).normalize();
      const n=pos.length/3;
      rgb.setHex(c);
      for(const p of points) {
        pos.push(p.x,p.y,p.z); nor.push(normal.x,normal.y,normal.z);
        col.push(rgb.r,rgb.g,rgb.b);
        signals.push(c===hot ? 2 : c===light ? 1 : 0);
        bones.push(joint,0,0,0); weights.push(1,0,0,0);
      }
      for(let i=2;i<points.length;i++) ix.push(n,n+i-1,n+i);
    }
    function use(name){ joint=skeletonNames.indexOf(name); }
    // Cross sections are given bottom to top as [height,width,depth,x,z].
    function loft(c, rows, cut=.32, tr=null) {
      const u=1-cut;
      const outline=cut===0?[[-1,1],[1,1],[1,-1],[-1,-1]]:[[-u,1],[u,1],[1,u],[1,-u],[u,-1],[-u,-1],[-1,-u],[-1,u]];
      let prev;
      for(const [y,w,d,x=0,z=0] of rows) {
        const ring=outline.map(([i,j])=>{
          const v=new V(x+i*w*.5,y,z+j*d*.5);
          return tr ? v.applyMatrix4(tr) : v;
        });
        if(!prev) face(ring.slice().reverse(),c);
        else for (let i=0; i<ring.length; i++) {
          const k=(i+1)%ring.length;
          face([prev[i],prev[k],ring[k],ring[i]],c);
        }
        prev=ring;
      }
      face(prev,c);
    }
    function panel(c,x,y,z,w,h,d,rx=0,ry=0,rz=0,edge=0) {
      // At radar distance these bevels and fasteners are subpixel. Keep
      // the original armor silhouette, colored signals and joint weights.
      if(distant&&c!==hot&&c!==light&&Math.max(w,h,d)<.054)return;
      const tr=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z);
      const simple=distant||mobile&&(edge<.009||Math.min(w,h,d)<.056);
      const hh=h/2, e=simple?0:Math.min(edge,.4*hh,.25*w,.25*d);
      const rows=e ? [[-hh,w-2*e,d-2*e],[-hh+e,w,d],[hh-e,w,d],[hh,w-2*e,d-2*e]] :
        [[-hh,w,d],[hh,w,d]];
      loft(c,rows,simple?0:Math.min(.38,.014/Math.min(w,d)),tr);
    }
    if(role==='ninja'){
      // Wrapped hood, tied headband, overlapping gi and tucked hakama.
      // All folds, hand wraps, blade facets and tabs share the suit draw.
      const silk=0x161926,hem=0x303444,fold=0x252737,midnight=0x0a0c16,
        ties=0x571830,braid=0x8a2531,brass=0xbd8745,welt=0x40485e;
      use('pelvis');
      loft(midnight,[[-.23,.393,.292],[-.04,.354,.233],[.109,.269,.197]],.38);
      loft(ties,[[.016,.336,.239],[.052,.372,.26],[.123,.316,.241]],.42);
      panel(braid,0,.087,.128,.269,.024,.018,0,0,-.049);
      panel(brass,-.04,.08,.147,.054,.054,.012,0,0,.785);
      panel(midnight,-.04,.08,.157,.034,.034,.01,0,0,.785);
      for(const s of [-1,1]){
        panel(silk,s*.122,-.103,.113,.131,.316,.042,-.117,.19*s,.123*s,.011);
        panel(hem,s*.081,-.09,.143,.017,.294,.012,-.111,.18*s,.127*s);
        panel(ties,s*.071,-.152,-.137,.06,.351,.027,.19,0,s*.173);
      }
      use('chest');
      loft(silk,[[.04,.31,.202],[.18,.327,.208],[.32,.414,.257],[.434,.437,.231],[.51,.191,.182]],.46);
      for(const s of [-1,1]){
        panel(fold,.074*s,.32,.13,.075,.409,.03,0,.05*s,-.61*s,.011);
        panel(welt,.052*s,.313,.151,.009,.38,.008,0,.05*s,-.61*s);
      }
      for(let j=0;j<3;j++)panel(dark,.08,.238+.033*j,.146,.162,.017,.019,0,0,.58);
      loft(fold,[[.397,.36,.252],[.459,.392,.28],[.528,.253,.217],[.642,.195,.19,0,.01]],.46);
      loft(midnight,[[.48,.323,.256],[.508,.332,.257],[.558,.263,.212]],.44);
      panel(silk,.005,.252,-.151,.063,1.08,.057,0,0,-.76,.009);
      for(const t of [-.33,.29,.48])panel(brass,.005+t*.689,.252+t*.725,-.151,.075,.031,.065,0,0,-.76);
      use('head');
      loft(silk,[[-.198,.206,.208],[-.131,.246,.245],[-.01,.251,.26],[.078,.231,.26],[.143,.167,.197],[.17,.097,.12]],.53);
      loft(fold,[[.013,.267,.279],[.064,.265,.288],[.09,.24,.262]],.51);
      loft(midnight,[[.026,.269,.286],[.071,.268,.294]],.5);
      panel(hem,0,.044,.148,.166,.006,.008,0,0,-.027);
      panel(0xad7758,0,-.013,.135,.169,.058,.027,0,0,0,.009);
      for(const s of [-1,1]){
        panel(black,.045*s,-.012,.151,.068,.021,.008,0,0,.19*s);
        panel(0xfde4c2,.043*s,-.013,.156,.049,.008,.004,0,0,.167*s);
        panel(black,.043*s,-.013,.161,.011,.012,.004);
        panel(midnight,.062*s,.012,.152,.126,.023,.011,0,0,.21*s);
      }
      loft(midnight,[[-.16,.2,.22,0,.018],[-.084,.23,.261,0,.025],[-.047,.238,.269,0,.023],[-.022,.086,.197,0,.067]],.43);
      panel(fold,0,-.074,.157,.141,.009,.007,0,0,.12);
      panel(hem,0,-.098,.149,.111,.008,.008,0,0,-.1);
      panel(braid,.014,.044,-.148,.096,.072,.067,0,0,.55,.013);
      use('rotor');
      for(const s of [-1,1]){
        panel(s>0?ties:fold,.025*s,-.048,-.116,.045,.018,.258,-.42,-s*.19);
        panel(s>0?braid:silk,.067*s,-.084,-.334,.04,.015,.214,.126,-s*.19);
      }
      for(let i=0;i<2;i++){
        const s=i?1:-1;
        use('upper'+i);
        loft(silk,[[-.246,.128,.148],[-.18,.159,.164],[-.149,.181,.19],[-.05,.188,.182],[.041,.14,.143],[.068,.081,.09]],.49);
        panel(hem,.073*s,-.088,.005,.02,.046,.064,.12,0,.23*s);
        panel(brass,.084*s,-.091,.005,.016,.032,.032,.79,0,0);
        use('fore'+i);
        loft(midnight,[[-.25,.077,.086],[-.16,.09,.102],[-.036,.139,.137],[.032,.122,.133]],.47);
        for(let j=0;j<6;j++)panel(j%2?fold:hem,0,-.056-j*.031,0,.13-j*.008,.022,.136-j*.007,0,0,s*.15,.006);
        panel(silk,0,-.273,0,.09,.109,.109,0,0,.09*s,.017);
        for(let j=0;j<4;j++)panel(fold,-s*.024,-.305+j*.021,.03,.068,.018,.064,0,0,0,.006);
        use('thigh'+i);
        loft(silk,[[-.421,.125,.167],[-.33,.177,.19],[-.251,.197,.201],[-.075,.184,.189],[.031,.156,.176]],.44);
        panel(fold,.064*s,-.204,.069,.031,.278,.041,.055,0,s*.02);
        use('shin'+i);
        loft(midnight,[[-.418,.088,.114],[-.271,.125,.139],[-.125,.14,.144],[.028,.146,.174]],.51);
        panel(fold,0,-.052,.078,.134,.136,.061,-.1,0,0,.02);
        for(let j=0;j<5;j++)panel(j%2?hem:fold,0,-.144-j*.05,0,.145-j*.01,.031,.166-j*.01,.033,0,(j%2?.194:-.114)*s,.007);
        use('foot'+i);
        panel(midnight,0,-.029,.047,.134,.103,.224,.036,0,0,.013);
        for(const k of [-1,1])panel(fold,k*.035,-.034,.151,.063,.077,.089,.06,0,0,.012);
        panel(black,0,-.071,.054,.141,.029,.264);
      }
      use('tool');
      // Curved, single-edged katana with a wrapped two-handed grip.
      const collar=(c,z,l,r)=>loft(c,[[-l/2,r,r],[l/2,r,r]],.54,new T.Matrix4().makeRotationX(PI/2).setPosition(0,0,z));
      collar(midnight,-.015,.335,.041);
      for(let j=0;j<12;j++)collar(j%3?fold:braid,-.168+j*.027,.016,.046);
      collar(brass,-.187,.022,.052);collar(brass,.138,.026,.132);
      collar(ties,.155,.014,.106);collar(brass,.177,.037,.053);
      const edge=(z,h,x)=>new V(x,h+.073*(z-.19)**2,z);
      for(let j=0;j<11;j++){
        const z=.19+j*.081,w=z+.081;
        const blade=(u,side,k)=>edge(u,k===0?.023:k===1?.001:-.023,k===1?side*.009:0);
        for(const s of [-1,1])for(let k=0;k<2;k++){
          const tri=[blade(z,s,k),blade(z,s,k+1),blade(w,s,k+1),blade(w,s,k)];
          face(s===-1?tri:tri.reverse(),k?hot:0x93a6c8);
        }
      }
      for(const s of [-1,1]){
        const p1=edge(1.081,.023,0),pm=edge(1.081,.001,s*.009),p2=edge(1.081,-.023,0),tip=edge(1.184,.021,0);
        face(s<0?[p1,pm,tip]:[pm,p1,tip],0xbacbea);
        face(s<0?[pm,p2,tip]:[p2,pm,tip],hot);
      }
    }else{
    use('pelvis');
    loft(rubber,[[-.11,.24,.17],[-.04,.338,.237],[.092,.312,.216]],.44);
    panel(dark,0,.06,0,.36,.083,.25,0,0,0,.01);
    panel(steel,0,.057,.127,.087,.054,.021);
    panel(black,0,.057,.138,.054,.029,.012);
    for(const s of [-1,1]) {
      panel(iron,s*.116,.045,.113,.096,.107,.077,0,s*.27,0,.009);
      panel(rubber,s*.116,.067,.138,.091,.034,.034,0,s*.27);
      panel(dark,s*.184,.013,-.037,.067,.133,.122,0,0,s*.09,.009);
    }
    use('chest');
    loft(cloth,[[.025,.29,.18],[.14,.307,.207],[.333,.434,.246],[.425,.389,.198],[.486,.187,.162]],.5);
    // Torso shell, floating abdominal plates, harness and utility pack.
    loft(dark,[[.127,.30,.211],[.245,.395,.264],[.387,.428,.271],[.453,.32,.222]]);
    for(let i=0; i<3; i++) panel(i===2?iron:rubber,0,.111+i*.046,.116+i*.005,.236+i*.01,.048,.033,-.12,0,0,.006);
    loft(plate,[[.229,.237,.051,0,.132],[.3,.366,.075,0,.134],[.387,.346,.061,0,.13],[.43,.229,.05,0,.11]],.32);
    panel(black,0,.349,.17,.175,.064,.016,-.09,0,0,.004);
    panel(orange,0,.348,.179,.133,.031,.009,-.09);
    panel(light,0,.349,.185,.084,.009,.006);
    panel(dark,0,.306,-.158,.30,.348,.157,-.02,0,0,.027);
    panel(plate,0,.311,-.22,.237,.291,.069,0,0,0,.017);
    panel(black,0,.318,-.254,.179,.154,.024,0,0,0,.006);
    for(let i=0; i<4;i++) panel(iron,0,.275+i*.03,-.269,.135,.011,.009);
    panel(orange,0,.425,-.251,.173,.034,.026);
    panel(light,0,.427,-.265,.135,.017,.009);
    if(kit)for(let j=0;j<=team;j++) {
      const x=(j-team*.5)*.054;
      panel(light,x,.319,-.279,.032,.124,.012,0,0,-.24);
      panel(hot,x,.319,-.286,.013,.116,.006,0,0,-.24);
    }
    for(const s of [-1,1]) {
      panel(dark,s*.15,.438,.058,.071,.095,.187,-.26,s*.12,0,.011);
      panel(steel,s*.145,.415,.106,.045,.087,.073,-.24,s*.12,0,.009);
      panel(plate,s*.139,.494,-.024,.048,.138,.216,-.36,s*.116,s*.127,.012);
      panel(steel,s*.139,.546,-.053,.053,.023,.166,-.36,s*.116,s*.127,.005);
      panel(dark,s*.123,.237,.146,.078,.121,.072,0,s*.185,0,.009);
      panel(iron,s*.123,.272,.171,.08,.032,.042,0,s*.185);
      panel(rubber,s*.152,.302,-.179,.077,.239,.092,0,0,0,.014);
      panel(orange,s*.152,.375,-.181,.08,.042,.097);
      panel(light,s*.152,.375,-.231,.052,.018,.01);
      if(type===2) panel(orange,s*.094,.314,.169,.013,.065,.016,0,0,-s*.55);
    }
    loft(black,[[.439,.214,.198],[.552,.17,.165,0,.021],[.693,.138,.154,0,.043]],.55);
    for(let i=0;i<3;i++) panel(rubber,0,.524+i*.028,.014+i*.005,.174,.016,.166,-.14);
    loft(iron,[[.434,.24,.224],[.474,.276,.242],[.515,.252,.21]],.46);
    loft(dark,[[.49,.262,.23],[.503,.264,.233],[.513,.259,.22]],.46);
    use('head');
    // Full-face ceramic helmet with continuous amber visor and luminous brow.
    loft(dark,[[-.137,.149,.177,0,.025],[-.073,.216,.247],[.054,.232,.253],[.125,.182,.195]],.49);
    loft(type===2&&!kit ? iron : bone,[[.033,.267,.287,0,-.004],[.088,.255,.278,0,-.007],[.137,.202,.212,0,-.018],[.159,.136,.158,0,-.025]],.48);
    panel(type===2?orange:plate,0,.136,-.007,.065,.065,.205,-.021,0,0,.012);
    panel(iron,0,.108,.094,.075,.046,.034,-.38,0,0,.006);
    panel(black,0,.112,.112,.046,.022,.014,-.38);
    loft(black,[[-.054,.207,.171,0,.059],[.025,.261,.177,0,.061],[.057,.257,.182,0,.059]],.46);
    loft(orange,[[-.031,.203,.122,0,.087],[.019,.251,.136,0,.086],[.032,.235,.128,0,.087]],.43);
    loft(light,[[-.014,.201,.113,0,.095],[.018,.236,.127,0,.095]],.414);
    panel(hot,0,.01,.159,.118,.009,.004);
    panel(dark,0,.056,.119,.237,.029,.087,.13,0,0,.006);
    panel(plate,0,-.09,.122,.10,.103,.07,-.177,0,0,.015);
    for(let i=0;i<3;i++) panel(black,0,-.071-i*.018,.158-i*.003,.064-i*.007,.009,.007);
    for (const s of [-1,1]) {
      panel(iron,s*.082,-.076,.083,.055,.089,.081,.24,s*.26,-s*.3,.011);
      panel(black,s*.119,-.006,-.018,.046,.147,.115,-.12,0,0,.011);
      panel(plate,s*.139,.0,-.016,.028,.105,.091,-.12,0,0,.009);
      panel(orange,s*.155,.007,-.016,.011,.065,.028);
      if(type===2) panel(orange,s*.111,.096,-.018,.038,.066,.163,-.18,0,s*.42,.006);
      for(let j=0;j<3;j++) panel(dark,s*(.093+j*.005),.083,-.065+j*.024,.039,.018,.012,-.14,0,s*.45);
    }
    panel(light,0,.022,-.132,.119,.022,.012);
    for(let i=0;i<2;i++) {
      const s=i?1:-1;
      use('thigh'+i);
      loft(cloth,[[-.405,.135,.142],[-.315,.166,.18],[-.09,.184,.213],[-.023,.166,.18],[.043,.123,.144]],.51);
      panel(dark,0,-.249,0,.18,.041,.209,.025,0,0,.006);
      panel(plate,0,-.166,.08,.133,.179,.068,-.055,0,s*.06,.013);
      panel(rubber,0,-.131,.11,.122,.049,.024,-.052,0,s*.06,.006);
      panel(steel,s*.014,-.128,.122,.055,.011,.008,0,0,s*.06);
      panel(black,0,-.284,.003,.172,.021,.198,0,0,-s*.053);
      panel(dark,s*.08,-.165,.007,.065,.163,.155,0,0,s*.05,.011);
      panel(iron,s*.102,-.113,.004,.031,.047,.145,0,0,0,.006);
      use('shin'+i);
      loft(rubber,[[-.412,.11,.119],[-.282,.126,.152,0,-.014],[-.135,.16,.176,0,-.017],[-.038,.149,.152],[.053,.131,.134]],.52);
      panel(black,0,-.027,.04,.155,.167,.123,-.1,0,0,.02);
      panel(type===1?bone:plate,0,-.018,.082,.144,.134,.075,-.11,0,0,.023);
      panel(orange,0,-.018,.117,.074,.017,.008,-.11);
      for(let j=0;j<2;j++) panel(dark,0,-.045-j*.014,.116,.063-j*.015,.006,.006,-.11);
      loft(plate,[[-.31,.077,.034,0,.061],[-.144,.128,.047,0,.073],[-.108,.113,.051,0,.072]],.22);
      panel(dark,0,-.311,-.013,.131,.047,.148,.025,0,0,.006);
      panel(steel,s*.041,-.171,.088,.017,.072,.01,.133,0,-s*.06);
      panel(iron,s*.045,-.312,.061,.029,.036,.028,.025,0,0,.004);
      use('foot'+i);
      panel(black,0,-.067,.042,.147,.047,.265,0,0,0,.01);
      loft(dark,[[-.055,.143,.26,0,.042],[-.002,.14,.242,0,.04],[.042,.136,.149],[.102,.125,.144]],.26);
      panel(rubber,0,-.023,.125,.14,.055,.104,.108,0,0,.011);
      panel(iron,0,.035,.063,.105,.03,.044,.32,0,0,.005);
      use('upper'+i);
      loft(cloth,[[-.306,.094,.124],[-.212,.118,.145],[-.055,.145,.166],[.047,.114,.126]],.51);
      panel(dark,0,-.187,0,.138,.046,.16,.05,0,0,.006);
      loft(type===2&&!kit?dark:bone,[[-.155,.149,.169,s*.024],[-.089,.19,.218,s*.019],[.023,.181,.19,s*.015],[.069,.144,.152,s*.011]],.4);
      loft(orange,[[-.117,.184,.211,s*.023],[-.063,.197,.226,s*.018]],.4);
      panel(light,s*.026,-.086,.111,.097,.023,.012);
      panel(light,s*.116,-.084,0,.013,.03,.116);
      panel(black,s*.021,-.022,.095,.078,.053,.027,.08,0,0,.006);
      for(let k=0;k<=type;k++) panel(bone,s*.021+(k-type*.5)*.019,-.022,.11,.01,.028,.006,0,0,-.31);
      use('fore'+i);
      loft(rubber,[[-.245,.084,.097],[-.085,.119,.134],[.043,.105,.128]],.45);
      panel(plate,0,-.102,.04,.107,.163,.078,-.084,0,0,.014);
      panel(black,0,-.205,0,.106,.042,.116,0,0,0,.006);
      panel(dark,0,-.251,0,.099,.071,.091,0,0,0,.012);
      if(i) {
        panel(black,0,-.293,0,.098,.087,.106,0,0,0,.017);
        for(let j=0;j<4;j++) panel(rubber,-.037,-.294,-.032+j*.022,.038,.069,.021,0,0,-.23,.004);
      }
    }
    if(role==='sniper'){
      use('head');
      loft(0x465444,[[.037,.302,.326,0,-.014],[.124,.257,.294,0,-.026],[.172,.157,.211,0,-.023]],.46);
      panel(0x475645,0,.065,.173,.317,.037,.133,-.083,0,0,.009);
      use('chest');
      loft(plate,[[.258,.562,.431,0,-.075],[.421,.645,.39,0,-.047],[.532,.36,.23]],.45);
      for(let j=0;j<19;j++){
        const a=j*.22-.43;
        panel([0x738063,0x51593f,0x959375,0x343b36][j%4],.303*cos(a),.298+.027*sin(j*13.2),-.058-.196*sin(a),.078,.297+.101*cos(j*2.1),.063,.196,a,.29*cos(j),.01);
      }
    }
    // The patrol types share joints but read differently in silhouette.
    if(role==='heavy'){
      use('chest');
      panel(dark,0,.326,-.251,.465,.416,.203,0,0,0,.032);
      for(const s of [-1,1]){
        panel(plate,s*.209,.34,-.256,.131,.374,.186,0,0,s*.084,.025);
        panel(bone,s*.217,.461,-.26,.129,.136,.193,0,0,s*.084,.019);
        panel(black,s*.144,.324,-.354,.093,.277,.021);
        for(let j=0;j<4;j++)panel(j===3?light:steel,s*.144,.227+.056*j,-.368,.066,.024,.012);
        panel(plate,s*.102,.338,.163,.19,.133,.07,-.18,s*.24,0,.013);
        panel(bone,s*.107,.356,.196,.154,.079,.026,-.18,s*.234,0,.006);
        for(let j=-1;j<2;j++)panel(black,s*(.105+j*.032),.352,.213-j*.007,.013,.053,.009,-.18,s*.23,-s*.32);
        use('upper'+(s>0?1:0));
        loft(plate,[[-.168,.185,.253,.048*s],[-.073,.269,.297,.051*s],[.074,.24,.298,.039*s],[.125,.192,.231,.023*s]],.35);
        loft(bone,[[-.054,.268,.307,s*.051],[.075,.248,.307,.039*s],[.125,.18,.24,.031*s]],.33);
        panel(black,.05*s,.011,.154,.131,.071,.011);
        for(let j=0;j<3;j++)panel(light,s*(.015+j*.036),.012,.161,.016,.046,.007,0,0,-.29);
        use('head');
        panel(plate,.133*s,-.028,0,.066,.207,.237,.035,0,.152*s,.018);
        panel(orange,.151*s,-.011,.112,.038,.103,.03,0,0,.13*s,.005);
        use('chest');
      }
      use('head');
      panel(plate,0,.089,.087,.265,.085,.174,.06,0,0,.016);
      panel(bone,0,.064,.152,.283,.037,.098,.06,0,0,.009);
    }else if(role==='flame'){
      for(const s of [-1,1]){
        use('chest');
        const x=.226*s,z=-.246;
        loft(dark,[[.027,.096,.102,x,z],[.088,.176,.174,x,z],[.59,.177,.175,x,z],[.647,.112,.112,x,z]],.53);
        for(const y of [.146,.316,.486])loft(bone,[[y-.07,.183,.187,x,z],[y+.07,.184,.19,x,z]],.56);
        for(const y of [.091,.216,.413,.569])loft(y===.413?orange:steel,[[y,.197,.2,x,z],[y+.023,.197,.2,x,z]],.56);
        panel(black,x,.325,z-.097,.069,.321,.022,0,0,0,.006);
        for(let i=0;i<5;i++)panel(i===4?hot:light,x,.215+i*.055,z-.111,.044,.033,.008);
        panel(rubber,x,.637,z,.092,.082,.093,0,0,0,.014);
        panel(light,x,.676,z,.083,.027,.081,0,0,0,.006);
        panel(0xe4ded4,s*.137,.404,.126,.05,.12,.073,-.26,s*.102,-s*.29,.008);
        use('head');
        panel(dark,s*.089,-.072,.138,.081,.096,.105,.0,.31*s,-.23*s,.018);
        panel(steel,s*.104,-.068,.178,.078,.071,.034,0,.31*s,0,.009);
        panel(black,s*.11,-.068,.193,.061,.051,.019,0,.31*s);
        for(let j=-1;j<2;j++) panel(orange,s*.113,-.068+j*.014,.205,.041,.005,.007,0,.31*s);
        use('upper'+(s>0?1:0));
        panel(0xf7e8bf,.019*s,-.063,0,.204,.032,.23,0,0,0,.007);
      }
      use('head');
      loft(bone,[[.042,.293,.318],[.112,.276,.265],[.17,.19,.198],[.183,.12,.138]],.57);
      panel(0xffdfa8,0,.122,.019,.035,.133,.246,-.09,0,0,.006);
    }else if(role==='shield'){
      use('head');
      panel(plate,0,.083,.09,.267,.083,.173,.09,0,0,.012);
      panel(hot,0,.081,.181,.078,.013,.008);
      for(const s of [-1,1]){
        use('upper'+(s>0?1:0));
        panel(plate,s*.059,-.046,0,.154,.253,.257,0,0,-s*.24,.024);
        panel(bone,s*.058,-.03,.091,.162,.176,.087,0,0,-s*.24,.018);
      }
    }
    use('tool');
    // Share the articulated avatar across loadout variants.
    if(role==='shield'){
      // Independent right hand. The SMG stays up even with a broken field.
      use('rotor');
      panel(black,0,.069,.086,.093,.114,.285,0,0,0,.012);
      panel(iron,0,.121,.124,.088,.034,.28,0,0,0,.006);
      panel(plate,0,.073,.251,.099,.079,.119,0,0,0,.01);
      panel(dark,0,.08,.342,.069,.071,.098);
      panel(black,0,.081,.4,.055,.053,.064);
      panel(light,0,.081,.434,.026,.026,.009);
      panel(black,0,.166,.093,.058,.061,.037);
      panel(rubber,0,-.047,0,.09,.158,.113,.09,0,0,.01);
      panel(iron,0,-.066,.132,.06,.193,.087,-.24,0,0,.008);
      panel(dark,0,-.154,.155,.066,.029,.092,-.24);
      for(const s of [-1,1]){
        panel(orange,s*.047,.072,.115,.008,.019,.107);
        for(let i=0;i<4;i++)panel(black,s*.049,.077,.22+i*.021,.009,.037,.012,.19);
      }
      use('tool');
      // The open panel contains a separately animated luminous visor.
      loft(dark,[[-.701,.752,.103],[-.626,.953,.125],[.321,.954,.125],[.395,.877,.102]],.23);
      panel(plate,0,-.174,.059,.656,.964,.074,0,0,0,.019);
      panel(black,0,-.147,.09,.534,.644,.036,0,0,0,.011);
      panel(rubber,0,-.147,.105,.486,.602,.021);
      panel(iron,0,.358,.068,.686,.072,.047,0,0,0,.012);
      panel(black,0,.662,0,.821,.078,.112,0,0,0,.018);
      panel(light,0,.661,.058,.502,.017,.008);
      // Armoured brow and horizontal return above the sight window.
      const fit=mission.shieldFit;
      panel(black,0,(fit.top+.69)/2,0,fit.half*2,fit.top-.69,.145,0,0,0,.014);
      panel(plate,0,.785,.074,.692,.124,.038,0,0,0,.012);
      panel(steel,0,fit.top-.021,(fit.back+fit.front)/2-.406,fit.half*2,.042,fit.front-fit.back,0,0,0,.008);
      panel(light,0,.785,.096,.262,.016,.008);
      for(const s of [-1,1])panel(orange,s*.288,.785,.096,.042,.076,.009,0,0,-.3*s);
      for(const s of [-1,1]){
        panel(black,s*.408,.513,0,.119,.321,.109,0,0,s*.18,.015);
        panel(steel,s*.42,.517,.052,.049,.295,.031,0,0,s*.18,.007);
        panel(bone,s*.388,-.137,.073,.163,.931,.067,0,0,0,.015);
        panel(plate,s*.387,.215,.108,.168,.214,.025);
        panel(dark,s*.405,-.176,.104,.075,.608,.026);
        panel(light,s*.404,-.168,.123,.023,.542,.015);
        panel(orange,s*.305,-.112,.104,.022,.794,.013);
        panel(black,s*.293,-.578,.059,.263,.123,.071,0,0,0,.012);
        for(let j=0;j<3;j++)panel(orange,s*(.223+j*.063),-.578,.095,.031,.085,.009,0,0,-.38*s);
        panel(bone,s*.077,-.087,.125,.043,.217,.018,0,0,s*.766);
        panel(bone,s*.077,-.247,.125,.043,.217,.018,0,0,-s*.766);
        if(s===1)panel(light,0,-.166,.128,.031,.137,.018,0,0,-.246);
        panel(steel,s*.176,.095,-.105,.049,.289,.072,0,0,0,.01);
        for(const y of [-.5,.284])panel(black,s*.339,y,.117,.031,.031,.017,0,0,.785);
      }
      panel(dark,0,.238,.102,.442,.099,.023);
      for(let j=0;j<6;j++)panel(light,(j-2.5)*.061,.238,.118,.043,.031,.008,0,0,-.225);
    }else if(role==='heavy'||role==='flame'){
      const heavy=role==='heavy';
      panel(dark,0,.031,.078,.188,.201,.394,0,0,0,.024);
      panel(plate,0,.108,.118,.227,.135,.317,0,0,0,.022);
      panel(black,0,.081,.284,.243,.23,.094,0,0,0,.018);
      for(const s of [-1,1]){
        panel(bone,s*.107,.095,.119,.049,.133,.198,0,0,0,.011);
        panel(iron,s*.101,.056,.29,.061,.123,.152,0,0,0,.012);
        for(let i=0;i<3;i++)panel(dark,s*.134,.108,.072+.043*i,.014,.092,.019,.31);
        panel(light,s*.092,.162,.132,.023,.012,.217);
      }
      // Orbital plasma spool. The heavy suit spins the vanes as it charges.
      use('rotor');
      const rings=heavy?8:6;
      for(let j=0;j<rings;j++){
        const t=j*2*PI/rings,dx=sin(t),dy=cos(t);
        panel(heavy?plate:iron,dx*.105,dy*.105,.053,heavy?.085:.097,.062,.231,0,0,-t,.01);
        panel(heavy?bone:orange,dx*.106,dy*.106,.084,heavy?.087:.109,.079,.066,0,0,-t,.01);
        panel(dark,dx*.096,dy*.096,.163,heavy?.081:.111,.079,.066,0,0,-t,.012);
        panel(light,dx*.09,dy*.09,.193,.041,.027,.019,0,0,-t);
      }
      panel(black,0,0,.119,.151,.151,.117,0,0,.785,.027);
      panel(hot,0,0,.179,.073,.073,.017,0,0,.785,.006);
    }else if(item===2){
      panel(rubber,-.024,-.009,0,.105,.109,.118,-.2,0,0,.018);
      panel(0x303262,-.02,.008,.032,.038,.042,.237,-.28,0,0,.011);
      panel(0x1c87bb,-.02,.041,.147,.066,.078,.036,-.28,0,0,.01);
      panel(0x60e7ff,-.046,.041,.147,.021,.058,.049,-.28,0,0,.008);
      for(let j=0;j<7;j++){
        panel([0xd971ce,0xba63fc,0x963ef3,0x6657ed,0x455dff,0x198ffc,0x7ddfff][j],
          -.022,.051+j*.011,.177+.032*j,.021,.052-.006*j,.042,-.33,0,0,.005);
      }
      panel(0x8de8ff,-.021,.026+.046,.262,.024,.005,.201,-.41);
    }else if(item===4){
      // Keep the fan, receiver and twin tubes on the existing tool bone.
      const gold=0xedb951,white=0xe1e1ef,heat=0xff4a20;
      const axial=(c,z,y,len,r)=>loft(c,[[-len/2,r,r],[len/2,r,r]],.56,new T.Matrix4().makeRotationX(PI/2).setPosition(0,y,z));
      panel(iron,0,.035,-.144,.065,.066,.246,.13,0,0,.01);
      panel(white,0,.056,-.136,.069,.032,.204,.13,0,0,.008);
      panel(black,0,.069,.048,.089,.123,.292,0,0,0,.015);
      panel(gold,0,.087,.055,.096,.084,.288,0,0,0,.015);
      panel(white,0,.134,.086,.076,.032,.306);
      axial(dark,.389,.097,.456,.055);axial(steel,.344,.05,.378,.036);
      axial(black,.597,.097,.062,.067);axial(iron,.618,.097,.016,.069);
      axial(black,.628,.097,.006,.045);
      panel(white,0,.097,.345,.061,.041,.324,0,0,0,.008);
      panel(iron,0,.133,.519,.037,.075,.023);
      panel(black,0,.049,.295,.086,.075,.164,0,0,0,.013);
      for(const s of [-1,1]){
        panel(heat,s*.049,.092,-.051,.006,.016,.081,.39);
        panel(gold,s*.036,.15,-.061,.061,.016,.046,0,s*.42,s*.24);
        panel(white,s*.055,.102,-.027,.02,.068,.106,.13,s*.27);
        for(let j=0;j<3;j++)panel(heat,s*.066,.089+j*.014,-.044,.007,.005,.08,.16,s*.24);
        panel(black,s*.025,.15,-.043,.017,.051,.039);
        for(let j=0;j<7;j++)panel(dark,s*.031,.1,.226+.04*j,.008,.024,.017,-.32);
        const fan=(c,x,r)=>loft(c,[[-.004,r,r],[.004,r,r]],.56,new T.Matrix4().makeRotationZ(PI/2).setPosition(s*x,.079,.074));
        fan(black,.051,.093);fan(heat,.056,.073);fan(iron,.061,.05);fan(0xffbe52,.065,.029);
      }
      panel(rubber,-.019,-.009,0,.102,.126,.121,-.2,0,0,.021);
    }else if(item===6){
      // Pale dorsal scales and a long horned muzzle distinguish the ice rifle at range.
      const ice=0xc1f4ff,blue=0x29c6e8,snow=0xf3f6ff,ink=0x203151;
      panel(dark,0,.076,.12,.091,.112,.457,0,0,0,.012);
      panel(ink,0,.09,-.153,.092,.081,.197,0,0,0,.013);
      panel(blue,0,.087,.374,.071,.053,.261);
      panel(snow,0,.106,.439,.118,.072,.154,0,0,0,.018);
      panel(ice,0,.058,.441,.104,.022,.145);
      panel(ink,0,.172,.032,.124,.032,.086);
      panel(blue,0,-.025,.081,.076,.107,.11,.07,0,0,.011);
      for(const s of [-1,1]){
        panel(snow,s*.05,.204,.025,.011,.066,.029);
        panel(blue,s*.058,.112,.469,.009,.018,.038,.24);
        for(let j=0;j<7;j++)panel(j%2?ice:blue,s*.05,.093,-.123+j*.075,.033,.061,.047,-.64,0,.14*s,.01);
        loft(snow,[[.119,.037,.087,s*.046,.404],[.205,.003,.008,s*.085,.305]],.4);
      }
    }else if(item===5){
      // The arc finish uses the same skeleton, grip and barrel length as the AWM.
      const dusk=0x233355,frost=0xbbd5ee,core=0x29cfff,iris=0x456af1;
      panel(dusk,0,.085,.168,.093,.097,.664,0,0,0,.014);
      panel(black,0,.076,-.164,.09,.105,.155,0,0,0,.013);
      panel(frost,0,.106,.529,.066,.058,.375,0,0,0,.012);
      panel(dusk,0,.102,.733,.058,.063,.102,0,0,0,.008);
      panel(core,0,.104,.741,.061,.064,.015);
      panel(dusk,0,-.014,.106,.067,.142,.092,.11);
      panel(black,0,.172,.048,.053,.071,.126);
      panel(dusk,0,.209,.042,.136,.106,.216,0,0,0,.019);
      for(const s of [-1,1]){
        panel(iris,0,.209,.042+s*.108,.112,.081,.01,0,0,0,.009);
        panel(core,0,.209,.042+s*.113,.079,.062,.006,0,0,0,.01);
        panel(frost,s*.064,.229,.04,.016,.035,.195);
        panel(core,s*.051,.077,.229,.011,.027,.549);
        panel(frost,s*.05,.122,.211,.017,.041,.493,0,0,0,.006);
        panel(iris,s*.046,.074,.584,.013,.03,.281);
        for(let j=0;j<3;j++)panel(frost,s*.057,.068,.137+j*.07,.013,.077,.024,-.55);
        panel(core,s*.034,-.011,.105,.012,.056,.061,.11);
      }
    }else if(item===3||role==='sniper'){
      // Use the existing weapon bone for the AWM and both hands. Faceted
      // cross sections keep the scope readable without another draw pass.
      const marksman=role==='sniper';
      const gold=marksman?0x424a40:0xdca443,edge=marksman?0x9d915d:0xffdf86,
        bronze=marksman?0x171e1c:0x8c5721,enamel=marksman?0x869170:0xf2eee5;
      const shaft=(c,x,y,z,len,w,tip=w)=>loft(c,[[-len/2,w,w],[len/2,tip,tip]],.585,
        new T.Matrix4().makeRotationX(PI/2).setPosition(x,y,z));
      panel(gold,0,.078,.131,.088,.106,.707,0,0,0,.013);
      panel(enamel,0,.073,.175,.096,.076,.606,0,0,0,.011);
      panel(gold,0,.071,-.162,.087,.105,.129,0,0,0,.015);
      panel(enamel,0,.072,-.171,.094,.076,.118,0,0,0,.016);
      panel(bronze,0,-.019,.107,.064,.111,.091,.08,0,0,.007);
      panel(gold,0,-.023,.107,.068,.086,.074,.08,0,0,.004);
      for(const s of [-1,1]){
        panel(gold,s*.048,.08,.176,.005,.009,.57);
        panel(0x50318b,s*.05,.08,.112,.01,.019,.019,.785);
      }
      shaft(gold,0,.098,.554,.206,.036);
      shaft(enamel,0,.098,.59,.085,.039);
      shaft(gold,0,.098,.704,.151,.055);
      shaft(edge,0,.098,.761,.013,.059);
      shaft(black,0,.098,.78,.004,.038);
      shaft(bronze,-.05,.121,.406,.091,.026);
      shaft(0xd38aff,-.05,.121,.454,.006,.018);
      for(const z of [-.027,.12])panel(bronze,0,.156,z,.053,.064,.038);
      shaft(gold,0,.206,.051,.233,.058);
      shaft(gold,0,.206,.155,.072,.056,.096);
      for(const s of [-1,1]){
        const z=s<0?-.098:.211;
        shaft(gold,0,.206,z,.076,.092);
        shaft(edge,0,.206,z+s*.031,.009,.098);
        shaft(0x09162c,0,.206,z+s*.039,.004,.079);
      }
      panel(gold,-.055,.211,-.093,.014,.079,.073,0,0,-.2,.006);
      panel(gold,0,.252,.057,.051,.05,.045);
      panel(enamel,0,.282,.057,.13,.058,.071,0,0,0,.009);
      panel(0x7685ad,0,.284,.018,.099,.038,.009);
      panel(gold,-.074,.093,-.046,.103,.015,.012,0,0,.18);
      loft(edge,[[.066,.016,.016,-.126,-.046],[.077,.032,.032,-.126,-.046],[.094,.019,.019,-.126,-.046]],.54);
      panel(dark,-.019,-.009,0,.102,.126,.121,-.2,0,0,.021);
    }else{
      // Fictional energy projector and gloved hands move as one assembly.
      panel(dark,0,.074,.098,.093,.139,.435,0,0,0,.016);
      panel(iron,0,.144,.093,.076,.024,.364,0,0,0,.006);
      panel(plate,0,.089,.299,.112,.101,.231,0,0,0,.016);
      panel(black,0,.086,.413,.091,.082,.066,0,0,0,.008);
      panel(light,0,.087,.447,.053,.04,.008);
      panel(hot,0,.087,.452,.033,.023,.006);
      panel(iron,0,.078,-.15,.075,.091,.116,.074,0,0,.01);
      for(const s of [-1,1]) {
        panel(orange,s*.047,.088,.089,.012,.039,.132);
        for(let j=0;j<3;j++) panel(black,s*.055,.094,.313+j*.029,.015,.069,.014,.25);
      }
      panel(black,-.019,-.009,0,.102,.126,.121,-.2,0,0,.021);
      for(let i=0;i<4;i++){
        panel(rubber,-.022,-.052+i*.024,.043,.095,.021,.039,0,0,0,.006);
      }
    }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    g.setAttribute('signal',new T.Uint8BufferAttribute(signals,1));
    g.setAttribute('skinIndex',new T.Uint8BufferAttribute(bones,4));
    g.setAttribute('skinWeight',new T.Uint8BufferAttribute(weights,4));
    g.setIndex(ix);
    return g;
  }

  function spriteMap(flare) {
    const c=document.createElement('canvas'); c.width=c.height=128;
    const ctx=c.getContext('2d'), g=ctx.createRadialGradient(64,64,0,64,64,64);
    if (flare) {
      g.addColorStop(0,'#ffffed'); g.addColorStop(.12,'#fff3c0');
      g.addColorStop(.26,'#ffae51ad'); g.addColorStop(.48,'#ff852959');
      g.addColorStop(1,'#ff601200');
    } else {
      g.addColorStop(0,'#000000de'); g.addColorStop(.33,'#0000008f');
      g.addColorStop(.78,'#0000002b'); g.addColorStop(1,'#00000000');
    }
    ctx.fillStyle=g; ctx.fillRect(0,0,128,128);
    const tx=new T.CanvasTexture(c); tx.colorSpace=T.SRGBColorSpace;
    return tx;
  }
  const down=new V(0,-1,0);
  function protectionIcon(){
    const c=document.createElement('canvas');c.width=c.height=64;
    const g=c.getContext('2d');
    g.beginPath();g.moveTo(32,4);g.lineTo(55,13);g.lineTo(54,33);
    g.quadraticCurveTo(51,49,32,60);g.quadraticCurveTo(13,49,10,33);
    g.lineTo(9,13);g.closePath();
    g.fillStyle='#0c2339';g.fill();g.lineWidth=5;g.strokeStyle='#d4fbff';g.stroke();
    g.fillStyle='#bdfbff';g.fillRect(28,19,8,24);g.fillRect(20,27,24,8);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
  }
  let paneMap,ringShape,jetShape;
  function hexPane(){
    const c=document.createElement('canvas');c.width=256;c.height=128;
    const g=c.getContext('2d'),grad=g.createLinearGradient(0,0,12,128);
    grad.addColorStop(0,'#55eeff99');grad.addColorStop(.48,'#27b1dd22');
    grad.addColorStop(1,'#22eaffbb');g.fillStyle=grad;g.fillRect(0,0,256,128);
    g.strokeStyle='#bdfaff45';g.lineWidth=1.3;
    for(let i=-1;i<16;i++)for(let j=-1;j<9;j++){
      g.beginPath();
      for(let k=0;k<6;k++){
        const a=k*PI/3;
        g.lineTo(18*i+12*cos(a),(j+.5*(i&1))*20.785+12*sin(a));
      }
      g.closePath();g.stroke();
    }
    const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return tx;
  }
  function guardField(root,tool){
    paneMap||=hexPane();
    const pane=new T.Mesh(shadowPlane,new T.MeshBasicMaterial({map:paneMap,transparent:true,depthWrite:false,side:T.DoubleSide}));
    pane.position.set(0,.501,.018);pane.scale.set(.785,.247,1);tool.add(pane);
    const hit=new T.Mesh(shadowPlane,new T.MeshBasicMaterial({map:paneMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    hit.position.set(0,-.016,.144);hit.scale.set(.91,1.307,1);hit.userData.fxWarm=true;tool.add(hit);
    ringShape||=new T.RingGeometry(.87,1,36,1,-.83,1.66);
    const wave=new T.Mesh(ringShape,new T.MeshBasicMaterial({color:0x44f3ff,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));
    wave.rotation.set(PI/2,0,PI/2);wave.position.set(0,.093,0);wave.userData.fxWarm=true;root.add(wave);
    return {pane,hit,wave,dispose(){pane.material.dispose();hit.material.dispose();wave.material.dispose()}};
  }
  // Each jet is one strip of camera-facing lobes and rising sparks. Travel
  // is limited by the same scene trace that stops the attack at cover.
  function heatStream(root){
    if(!jetShape){
      const pos=[],idx=[];
      for(let j=0;j<68;j++){
        const i=j*4;
        for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]])pos.push(x,y,j);
        idx.push(i,i+1,i+2,i,i+2,i+3);
      }
      jetShape=new T.BufferGeometry();
      jetShape.setAttribute('position',new T.Float32BufferAttribute(pos,3));jetShape.setIndex(idx);
    }
    const stream=new T.Mesh(jetShape,new T.ShaderMaterial({
      uniforms:{flow:{value:new V(1,0,0)}},transparent:true,depthWrite:false,
      vertexShader:`
        uniform vec3 flow;
        varying vec2 off;
        varying vec3 tint;
        varying float weight;
        varying float seed;
        void main(){
          float k=position.z;
          float spark=step(43.5,k);
          float t=fract(k*(17./44.)+flow.z*(1.51+.49*spark));
          float a=flow.z*6.3+k*14.81+t*6.8;
          float endAt=max(.71,flow.x);
          float s=mix(.71,endAt,t);
          float r=(.106+.127*s)*(.98+.22*sin(k*3.4));
          r=min(r,.075+(endAt-s)*1.3);
          float f=sin(k*394.51);
          float drift=(.41+1.36*spark)*r*t;
          vec3 center=vec3(cos(a)*drift,1.30+sin(flow.y)*s+sin(a)*drift+.09*t*t+s*spark*t*.123,s*cos(flow.y));
          vec4 mv=modelViewMatrix*vec4(center,1.);
          off=position.xy;
          float farEnough=smoothstep(.21,1.33,-mv.z);
          r*=mix(.44,1.,farEnough);
          weight=farEnough*(1.-smoothstep(.73,1.,t))*smoothstep(.69,1.18,flow.x);
          seed=a;
          tint=mix(vec3(1.,.76,.115),vec3(.96,.038,.003),t*.88);
          if(spark>.5){
            mv.xy+=off*vec2(.016,.033)*(.81+.49*f);
            tint=vec3(1.,.585,.079);
          }else{
            vec2 axis=(modelViewMatrix*vec4(0.,sin(flow.y),cos(flow.y),0.)).xy;
            float mag=length(axis);
            axis=mag>.001?axis/mag:vec2(1.,0.);
            float w=min(r*(1.+mag*.63),.074+endAt-s);
            mv.xy+=axis*off.x*w+vec2(-axis.y,axis.x)*off.y*r;
            weight*=mix(.20,.74,mag);
          }
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        varying vec2 off;
        varying vec3 tint;
        varying float weight;
        varying float seed;
        void main(){
          float d=dot(off,off);
          d+=.22*sin(off.y*8.+off.x*3.+seed)*sin(7.*off.x-off.y*6.+seed)*d;
          d+=.08*sin(off.y*22.+off.x*13.-seed*2.)*d;
          float a=max(0.,1.-d);
          vec3 rgb=mix(vec3(.89,.029,.001),tint,a*a)+vec3(.86,.378,.096)*pow(a,5.);
          gl_FragColor=vec4(rgb,weight*a*a*(1.+.45*a));
          #include <colorspace_fragment>
        }`
    }));
    stream.frustumCulled=false;stream.userData.fxWarm=true;root.add(stream);return stream;
  }
  // One reusable strip mesh for the blade edge, its wake and the short
  // filaments that break off the edge. It lives in the attacker's +Z plane
  // and depth-tests against the world in the same pass as the shield.
  let slashGeometry;
  function katanaWake(root){
    if(!slashGeometry){
      const vertices=[],idx=[];
      for(let strip=0;strip<16;strip++){
        const steps=strip<4?(mobile?28:44):4;
        for(let i=0;i<=steps;i++){
          const j=vertices.length/3,t=i/steps;
          vertices.push(t,0,strip,t,1,strip);
          if(i<steps)idx.push(j,j+1,j+3,j,j+3,j+2);
        }
      }
      slashGeometry=new T.BufferGeometry();
      slashGeometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      slashGeometry.setIndex(idx);
    }
    const material=new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,
      uniforms:{age:{value:0},stroke:{value:0}},
      vertexShader:`
        uniform float age,stroke;
        varying vec2 uvBlade;
        varying float light;
        varying float under;
        void main(){
          float t=position.x,h=position.y,id=position.z;
          float seed=fract(id*0.618034);
          float fleck=step(3.5,id);
          float tip=clamp(stroke+.018-.057*min(id,2.),.001,1.);
          float tail=smoothstep(.27,1.,age)*.94;
          float pct=mix(min(tail,tip),tip,t);
          float bow=sin(3.14159265*t);
          float radius=1.17+.28*age;
          float band=.43;
          float offset=0.;
          light=1.;
          if(id>.5){
            band=.036;
            radius+=id<1.5?.079:-.225;
            offset=(id<1.5?.032:-.07)*bow;
            light=.68;
          }
          // The outer edge passes the camera in melee. Keep a faint
          // curved reflection on the inner third of the moving blade.
          if(id==3.){
            radius=.57+.076*age;
            band=.255;
            offset=.024;
            light=.64*(1.-smoothstep(1.4,2.85,-modelViewMatrix[3].z));
          }
          if(fleck>.5){
            float p=fract(.3587*id);
            pct=.045+.81*seed+t*(.024+.071*p);
            float dt=max(0.,age-pct*.52);
            radius=1.09+.058*sin(id*9.)+dt*(.37+.74*p);
            band=.008+.018*p;
            offset=(.26*sin(13.*id)-.23*dt)*dt;
            light=smoothstep(.0,.045,dt)*(1.-smoothstep(.07,.36,dt));
          }
          float angle=-1.14+2.28*pct;
          float width=pow(max(bow,0.),.74)*band;
          float x=sin(angle),r=radius-h*width;
          vec3 p=vec3(.835*x*r,-.55*x*r+offset+.063+.49*h*width,cos(angle)*r);
          vec4 mv=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*mv;
          uvBlade=vec2(t,h);
          light*=smoothstep(.10,.68,-mv.z)*(1.-smoothstep(.54,1.,age));
          under=id==3.?0.:step(.5,id);
        }`,
      fragmentShader:`
        varying vec2 uvBlade;
        varying float light;
        varying float under;
        void main(){
          float t=uvBlade.x,h=uvBlade.y;
          float line=1.-smoothstep(.02,.116,abs(h-.105));
          float shine=pow(max(0.,1.-h),2.4);
          vec3 col=mix(vec3(.18,.048,.62),vec3(.25,.72,1.),shine);
          col=mix(col,vec3(.94,1.,1.),line);
          col=mix(col,vec3(.7,.85,1.),under);
          float a=mix((.83*shine+.51*line)*smoothstep(0.,.08,h),1.,under);
          gl_FragColor=vec4(col,min(1.,a)*light*smoothstep(0.,.17,t)*(1.-smoothstep(.95,1.,t)));
          #include <colorspace_fragment>
        }`
    });
    material.forceSinglePass=true;
    const wake=new T.Mesh(slashGeometry,material);
    wake.name='Katana wake';wake.frustumCulled=false;wake.visible=false;
    root.add(wake);
    return wake;
  }
  function createGuard(type=0,team,role='') {
    const kit=teamKits[team],key=kit?3+team*3+type:role?role+type:type;
    if (!forms[key]){
      forms[key]=skin(type,team,0,role);
      if(!kit)forms[key].far=skin(type,team,0,role,true);
    }
    if (!shadowMap) {shadowMap=spriteMap(false);flashMap=spriteMap(true);}
    const options=kit?[forms[key],forms[key],...[2,3,4,5,6].map(slot=>{
      const code=key+slot*9;
      return forms[code]||(forms[code]=skin(type,team,slot));
    })]:null;
    const root=new T.Group(), rig={}, parts=[];
    const material=new T.MeshPhongMaterial({vertexColors:true,shininess:28,specular:0x262b2e});
    const power={value:1};
    material.onBeforeCompile = shader=>{
      shader.uniforms.signalPower=power;
      shader.uniforms.signalColor={value:role?new V(...variants[role].signal):team===1?new V(.011,.42,1.32):new V(1.05,.074,.006)};
      shader.vertexShader='attribute float signal; varying float vSignal;\n'+
        shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSignal = signal;');
      // Every vertex above has exactly one joint and weight 1. Fetch one
      // matrix per vertex instead of blending four on every device.
      shader.vertexShader=shader.vertexShader
        .replace('#include <skinbase_vertex>','mat4 rigidBone=bindMatrixInverse * getBoneMatrix(skinIndex.x) * bindMatrix;')
        .replace('#include <skinnormal_vertex>','objectNormal=mat3(rigidBone)*objectNormal;')
        .replace('#include <skinning_vertex>','transformed=(rigidBone*vec4(transformed,1.0)).xyz;');
      shader.fragmentShader='uniform float signalPower; uniform vec3 signalColor; varying float vSignal;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += signalPower * vSignal * signalColor;');
    };
    const suit=new T.SkinnedMesh(forms[key],material);
    suit.boundingSphere=new T.Sphere(new V(0,.82,0),1.72);
    root.add(suit);
    for (const name of skeletonNames) {
      const bone=rig[name]=new T.Bone(); bone.name=name; parts.push(bone);
      const parent=name==='rotor'?(role==='shield'?rig.chest:role==='ninja'?rig.head:rig.tool):name==='pelvis' ? suit : name==='chest'||/^(thigh|shin|foot)/.test(name) ? rig.pelvis : rig.chest;
      parent.add(bone);
    }
    // All geometry is authored in its joint's own local coordinates.
    suit.bind(new T.Skeleton(parts));
    const {pelvis,chest,head,tool}=rig;
    const wake=role==='ninja'?katanaWake(root):null;
    const bladePose=wake?new T.Quaternion():null;
    const field=role==='shield'?guardField(root,tool):null,stream=role==='flame'?heatStream(root):null;
    let shieldIcon;
    if(kit){
      if(!shieldMap)shieldMap=protectionIcon();
      shieldIcon=new T.Sprite(new T.SpriteMaterial({map:shieldMap,depthWrite:false}));
      shieldIcon.scale.setScalar(.21);shieldIcon.position.y=.34;head.add(shieldIcon);
    }
    const flare=new T.Sprite(new T.SpriteMaterial({map:flashMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
    flare.position.set(0,.088,.497); (field?rig.rotor:tool).add(flare);
    let scopeLight;
    if(role==='sniper'){
      scopeLight=new T.Sprite(new T.SpriteMaterial({map:flashMap,color:0xff9747,depthWrite:false,transparent:true,blending:T.AdditiveBlending}));
      scopeLight.position.set(0,.208,.282);tool.add(scopeLight);
    }
    const shade=new T.Mesh(shadowPlane,new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,opacity:.75}));
    shade.rotation.x=-PI/2; shade.position.y=.013; root.add(shade);
    const end=new V(), mid=new V(), dir=new V(), bend=new V();
    const parentRotation=new T.Quaternion(),barrelAngles=new T.Euler();
    const seed=Math.random()*PI*2;
    function reach(upper,lower,target,l1,l2) {
      dir.subVectors(target,upper.position);
      const length=Math.max(.001,Math.min(l1+l2-.0001,dir.length()));
      dir.normalize(); bend.addScaledVector(dir,-bend.dot(dir)).normalize();
      const along=(l1*l1-l2*l2+length*length)/(2*length);
      mid.copy(dir).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-along*along)));
      lower.position.copy(upper.position).add(mid);
      upper.quaternion.setFromUnitVectors(down,mid.normalize());
      lower.quaternion.setFromUnitVectors(down,dir.subVectors(target,lower.position).normalize());
    }
    function update(dt, state) {
      const {time=0,phase=0,move=0,alert=0,hit=0,dead=0,flash=0}=state;
      const slot=kit?(state.slot??0):0;
      if(kit)suit.geometry=options[state.themed&&slot===3?5:state.themed&&!slot?6:slot]||forms[key];
      else suit.geometry=state.distant?forms[key].far:forms[key];
      const falling=smooth(dead,0,.82), drop=smooth(dead,.14,.89);
      const live=1-falling, aim=alert*live;
      const slide=kit?Math.min(state.slide||0,state.low||0)*live:0;
      const m=move*live*(1-slide);
      const step=sin(phase)*m, bounce=Math.abs(cos(phase))*m;
      const breath=sin(time*2.54+seed)*live;
      const recoil=hit*live, nod=state.headHit?recoil*recoil:0, stagger=sin(dead*PI), jolt=flash*live;
      const flat=kit?T.MathUtils.clamp(state.flat||0,0,1)*live:0;
      const low=role==='shield'?.343*(state.unit?.screen??1)*live:kit||role==='heavy'||role==='ninja'?T.MathUtils.clamp(state.low||0,0,1)*live*(1-flat):0;
      // The avatar faces local +Z, so the player's right is local -X.
      const lean=(state.lean||0)*live,shift=lean*(.072-.05*flat);
      const bendAngle=lean*(.56-.09*low-.26*flat);
      const pitch=flat*1.32;
      const height=mix(.903+.006*breath-.039*aim-.034*m+.028*bounce-.043*recoil,.171,flat)-.381*low-.14*slide;
      pelvis.position.set(.026*step-shift,mix(height,.166,drop)-.13*stagger, -.48*falling-.182*low-.34*flat);
      pelvis.rotation.set(pitch-1.54*falling,.071*step+.12*falling,-.036*step+.058*falling);
      chest.rotation.set(mix(.035+.084*aim+.097*m+.008*breath-.26*recoil-.03*jolt-.22*stagger,-.19,flat)+.386*low-.52*slide,
        -.128*step+.1*recoil-.084*falling,.039*step-.14*recoil+.01*falling+bendAngle);
      head.position.set(-.032*aim,.718,.022+.035*aim+.012*m);
      head.rotation.set(-pitch-chest.rotation.x*.82-.033*aim+.046*breath-.138*recoil-.30*nod-.044*falling,
        -chest.rotation.y*.84+.21*sin(time*.87+seed)*(1-aim)*live+.46*falling,.093*aim+.046*recoil+.155*nod-.68*bendAngle);
      tool.position.set(-.115+.033*aim-.24*falling,.314+.075*aim+.009*breath-.235*falling,
        .225+.026*aim-.03*jolt-.209*falling);
      tool.rotation.set(.39-.521*aim-.11*jolt-.09*recoil+.035*step+1.01*falling,
        .15-.053*aim-.063*step-.19*falling,.032+.02*breath+.13*recoil+.81*falling);
      const unit=state.unit;
      const glow=unit?unit.hot*live:0;
      if(role==='shield'){
        const open=unit?unit.screen:1, pulse=unit?.pulse||0,fit=mission.shieldFit;
        tool.scale.set(Math.max(.01,open),.018+.982*open,Math.max(.02,open));
        parentRotation.multiplyQuaternions(pelvis.quaternion,chest.quaternion).invert();
        // Keep both the face and shield aligned through the run cycle.
        end.set(0,fit.headY-fit.duck*open,fit.headZ).sub(pelvis.position).applyQuaternion(parentRotation);
        head.position.lerp(end,live);
        tool.position.set(0,fit.center,.406).sub(pelvis.position).applyQuaternion(parentRotation);
        tool.quaternion.copy(parentRotation);
        rig.rotor.position.set(-.49+.22*(1-open),.332+.057*aim,.229-.046*jolt);
        rig.rotor.rotation.set(-chest.rotation.x-(unit?.aimPitch||0)-.068*jolt,-chest.rotation.y+.043,0);
        const {pane,hit,wave}=field;
        pane.visible=open>.08;
        pane.material.opacity=.66+glow*.34;
        hit.visible=(unit?.glint||0)>.02||glow>.24;
        if(hit.visible)hit.material.opacity=Math.min(1,unit.glint+.31*glow);
        wave.visible=false;
        if(wave.visible){
          wave.scale.setScalar(.54+2.38*(1-pulse));
          wave.material.opacity=.13+.74*pulse;
          wave.position.y=.093+.354*pulse;
        }
      }else if(role==='sniper'){
        const light=unit?.stage==='wind'?unit.progress:0;
        tool.rotation.set(-chest.rotation.x-(unit?.aimPitch||0)-.092*jolt,-chest.rotation.y-pelvis.rotation.y,0);
        tool.position.y-=.022;
        scopeLight.visible=light>0&&dead===0;
        scopeLight.material.opacity=.44+.56*light;
        scopeLight.scale.setScalar(.19+.65*light*light+.05*sin(time*20));
      }else if(role&&role!=='ninja'){
        const hold=glow*glow;
        rig.rotor.position.set(0,.091,.346);
        rig.rotor.rotation.z=unit?.barrel||0;
        tool.rotation.x=mix(tool.rotation.x,-chest.rotation.x-(unit?.jetPitch||0)-.056*jolt,hold);
        tool.rotation.y=mix(tool.rotation.y,-chest.rotation.y-pelvis.rotation.y,glow);
        tool.position.x+=.064*glow;
        tool.position.y-=.049*aim;
        tool.position.z-=.037*aim;
        if(stream){
          stream.visible=!!unit&&unit.jet>.725&&dead===0;
          if(stream.visible)stream.material.uniforms.flow.value.set(unit.jet/(unit.size||1),unit.jetPitch,time-unit.jetTime);
        }
      }
      if(slot===2){
        const sweep=sin(PI*(state.swing||0)/.34)*live;
        tool.rotation.x-=.38+.25*sweep;
        tool.rotation.y+=.33+1.23*sweep;
        tool.position.x+=.21*sweep;
        tool.position.z+=.083*sweep;
      }
      if(low||flat){
        tool.position.x-=.046*flat;
        tool.position.y=mix(tool.position.y+.072*low,.625,flat);
        tool.position.z=mix(tool.position.z,.182,flat);
        tool.rotation.x-=.386*low+.998*flat-.52*slide;
      }
      let tuck=0,lunge=0;
      if(role==='ninja'){
        const roll=unit?.stage==='roll'?unit.progress:0,wind=unit?.stage==='wind'?unit.progress*live:0;
        const age=1-(unit?.slash||0),stroke=smooth(age,0,.67),cut=age<1?1-smooth(age,.60,1):0;
        tuck=Math.pow(Math.max(0,sin(PI*roll)),.56)*live;
        lunge=cut*smooth(age,0,.28)*live;
        const leanIn=(.19*m+.14*aim)*(1-.85*Math.max(wind,cut))*live+.07*lunge;
        pelvis.rotation.x+=2*PI*roll*live;
        pelvis.position.y+=.136*tuck-.032*lunge;
        chest.rotation.x+=leanIn+.85*tuck;chest.rotation.y-=.31*(1-tuck)*live;
        head.rotation.x+=-.85*leanIn+1.05*tuck;
        tool.position.set(-.213+.166*lunge-.029*wind,.168+.13*wind+.266*lunge,.275-.164*wind+.174*lunge);
        tool.rotation.set(-.61+.29*wind+.13*step+.08*breath+.12*lunge-.55*tuck,
          .87-.44*wind-.54*lunge-1.87*tuck,.32+.42*wind);
        // Wind up over the right shoulder, then sweep diagonally in the
        // same arc as the luminous edge. Both wrists follow via the arm IK.
        wake.visible=age<1&&age>=0&&dead<=0;
        if(wind||cut){
          const k=live*(wind||cut),yaw=wind?-1.14:-1.14+2.28*stroke,x=sin(yaw);
          end.set(-.014+.142*x,.466-.122*x,.318+.075*cos(yaw));
          tool.position.lerp(end,k);
          parentRotation.multiplyQuaternions(pelvis.quaternion,chest.quaternion);
          barrelAngles.set(0,yaw,-.582,'ZYX');
          bladePose.setFromEuler(barrelAngles).premultiply(parentRotation.invert());
          tool.quaternion.slerp(bladePose,k);
          if(wake.visible){
            wake.position.copy(tool.position).applyQuaternion(chest.quaternion)
              .add(chest.position).applyQuaternion(pelvis.quaternion).add(pelvis.position);
            wake.material.uniforms.age.value=age;
            wake.material.uniforms.stroke.value=stroke;
          }
        }
        rig.rotor.position.set(.014,.046,-.142);
        rig.rotor.rotation.set(.21*sin(time*6)+.56*m+.24*tuck,.21*cos(time*5),.06*step);
      }
      // Alternate the reaching arm with the opposite knee on the pool ladder.
      const climb=kit?(state.climb||0)*live:0;
      const stride=climb?cos(PI*state.rung):0;
      const pull=kit?state.pull||0:0;
      const liftBody=smooth(pull,0,.22)*(1-smooth(pull,.71,1))*live;
      if(kit){
        tool.scale.setScalar(Math.max(.001,1-climb-liftBody));
        shade.material.opacity=.75*(1-climb);
        pelvis.position.z+=.148*climb;
        chest.rotation.x-=.094*climb;
        if(liftBody){
          chest.rotation.x+=.53*liftBody;
          head.rotation.x-=.29*liftBody;
          pelvis.position.y-=.204*liftBody;
          pelvis.position.z+=.078*liftBody;
          shade.material.opacity*=1-liftBody;
        }
        if(state.spinPitch!=null&&slot!==2&&!climb&&!pull&&!dead){
          // Cancel suit yaw and torso tilt for the barrel before solving
          // the arms. The local barrel axis is +Z.
          parentRotation.multiplyQuaternions(pelvis.quaternion,chest.quaternion).invert();
          barrelAngles.set(-state.spinPitch,state.turn||0,0,'YXZ');
          tool.quaternion.setFromEuler(barrelAngles).premultiply(parentRotation);
          tool.position.set(-.064,.43-.23*flat,.246+.15*flat-.024*jolt)
            .applyAxisAngle(upAxis,state.turn||0).applyQuaternion(parentRotation);
        }
      }
      if(kit&&state.inspect&&!climb&&!pull){
        const look=live*state.inspect;
        tool.rotateY(.86*look);tool.rotateZ((.33+.17*sin(time*3.1))*look);
        tool.rotation.x-=.28*look;tool.position.y+=.038*look;
        tool.position.z+=.097*look;
      }
      if(slot===3&&state.cant){
        const tilt=.75*live*state.cant;
        tool.rotateZ(-tilt);
        tool.position.y+=.043*tilt;
      }
      for(let i=0;i<2;i++){
        const s=i?1:-1, up=rig['upper'+i], fore=rig['fore'+i], thigh=rig['thigh'+i], shin=rig['shin'+i], foot=rig['foot'+i];
        up.position.set(.227*s,.428,0);
        if(i) end.set(.077,.016,.21-.105*flat);
        else end.set(-.045,-.031,-.029);
        if(i&&slot===4){
          const t=.69-(state.pumping||0);
          const stroke=smooth(t,.17,.354)-smooth(t,.384,.597);
          end.set(.046,.016,.305-.079*stroke-.092*flat);
        }
        if(role==='ninja')end.set(s*.014,-.016,i?-.086:.069);
        end.applyQuaternion(tool.quaternion).add(tool.position);
        if(field){
          if(i)end.set(.174,.125,.323);
          else end.copy(rig.rotor.position);
        }
        if(i&&slot===2)end.set(.215+.038*step,.315+.018*bounce,.373);
        if(i) end.lerp(mid.set(.444,.104,-.045),falling);
        bend.set(.48*s,-1+.78*flat,1.92*flat-.48).lerp(mid.set(.65*s,-.28,-.14),falling);
        if(climb)end.lerp(mid.set(s*.23,.62+s*stride*.158,.433-.055*Math.abs(stride)),climb);
        if(pull){
          const grab=smooth(pull,.02+.04*i,.23+.04*i)*(1-smooth(pull,.56+.04*i,.84+.04*i));
          end.lerp(mid.set(s*.21,.39-.431*smooth(pull,.14,.56),.42-.236*smooth(pull,.39,.69)),grab);
        }
        reach(up,fore,end,.278,.252);
        thigh.position.set(s*.103,-.013,0);
        const lift=Math.max(0,s*cos(phase))*m;
        foot.position.set(s*(.155+.052*aim+.148*falling)+shift,
          mix(.09-height,-.786,falling)+.115*lift,
          .032+s*(.07*live+.08*aim+.237*step)-.056*falling+(.144-s*.042)*low);
        if(role==='ninja'){
          if(lunge)foot.position.lerp(mid.set(s*.183,-height+.21,s*.491+.06),lunge);
          if(tuck)foot.position.lerp(mid.set(s*.139,-.232,-.24),tuck);
        }
        if(flat){
          // Feet stay near the floor as the pelvis tips forwards into prone.
          const dy=.09-height+.07*flat+.058*lift,dz=mix(foot.position.z,-.735+s*.045*step,flat);
          foot.position.set(foot.position.x+s*.081*flat,cos(pitch)*dy+sin(pitch)*dz,cos(pitch)*dz-sin(pitch)*dy);
        }
        bend.set(s*(.17+.34*aim+.53*falling+flat),0,1-.93*flat);
        if(slide){
          // Plant one heel out front and fold the other knee outwards.
          foot.position.lerp(mid.set(s*(i?.16:.29),.09-height,i?.746:.31),slide);
          bend.lerp(mid.set(s*(i?.12:.84),1,.3),slide);
        }
        if(climb)foot.position.lerp(mid.set(s*.134,-.586-s*stride*.139,.303-.075*s*stride),climb);
        if(pull){
          const plant=smooth(pull,.135+i*.143,.47+i*.143)*(1-smooth(pull,.623+i*.084,.92+i*.08));
          foot.position.lerp(mid.set(s*.16,-.31-i*.065,.49-.115*i),plant);
        }
        reach(thigh,shin,foot.position,.412,.414);
        foot.rotation.set(.24*lift-.11*s*step+.47*falling-.9*flat-(i?.94:.17)*slide,s*(.131+.2*aim+.36*falling),.09*s*falling);
      }
      if(kit){
        const k=state.headScale||1;
        head.scale.setScalar(k);
        suit.boundingSphere.radius=1.72+.34*(k-1);
        if(state.bigHead){
          const h=avatarHelmet(state.low||0,state.flat||0,state.lean||0,k);
          parentRotation.multiplyQuaternions(pelvis.quaternion,chest.quaternion).invert();
          end.set(h.x,h.y,h.z).sub(pelvis.position).applyQuaternion(parentRotation);
          head.position.lerp(end,live);
        }
      }
      shade.scale.set(1.12+aim*.22,.89+falling*1.61+flat*1.72,1);
      shade.position.z=-.47*falling-.32*flat;
      power.value=live*(1+.34*aim+glow*(1.68+.43*sin(31*time)));
      const intensity=Math.min(1,jolt+(role?.53:0)*glow);
      flare.visible=intensity>.02&&slot!==2&&role!=='ninja';
      flare.position.z=field?.45:role==='sniper'?.785:role?.576:slot===3?.785:slot===4?.639:.497;
      if(flare.visible){
        flare.material.color.setHex(slot===4?0x977bff:state.themed?(slot===3?0x55afff:0x85fff8):0xffffff);
        flare.scale.setScalar((role?.106:.19)+.55*intensity);
        flare.material.opacity=intensity;
      }
      material.emissive.setRGB(.63*recoil+.036*jolt,.075*recoil+.012*jolt,.028*recoil+.002*jolt);
      if(shieldIcon){
        shieldIcon.visible=state.shield>0&&dead===0;
        if(shieldIcon.visible){
          const glow=.36+.17*sin(time*6.5);
          material.emissive.r+=glow*(team===0?.59:.07);
          material.emissive.g+=glow*(team===0?.23:.33);
          material.emissive.b+=glow*(team===0?.06:.56);
        }
      }
    }
    update(0,{});
    return {root,wake,update,muzzle:flare,dispose(){
      field?.dispose();stream?.material.dispose();wake?.material.dispose();
      suit.skeleton.dispose(); material.dispose(); shade.material.dispose(); flare.material.dispose();shieldIcon?.material.dispose();scopeLight?.material.dispose();
    }};
  }
  window.createGuard=createGuard;
})(THREE);
