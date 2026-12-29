'use strict';
function createHUD(canvas,L,key=code=>code.replace(/^(Key|Digit)/,''),touch){
 const slots=n=>Array.from({length:n},(_,i)=>key('Digit'+(i+1))).join(' / ');
 const closeChart=(wheel=false)=>touch?'':(arena?'':slots(3)+(wheel?' 或滚轮':'')+'切层     ')+'松开 '+key('Tab')+' 关闭';
 let g=canvas.getContext('2d');
 const PI=Math.PI,TAU=2*PI;
 const white='#f5f8f8',accent='#ff924c',green='#75ffcf',red='#ff654f',soft='#c8d7df',shade='rgba(6,21,31,.79)';
 const {arena,yard,duel}=L;
 const teams=[
   {base:arena?.bases[0]??'黑室',name:'橙队',color:'#ffa253',fill:'#583420',progress:'#fc822d'},
   {base:arena?.bases[1]??'浮力',name:'蓝队',color:'#65c6ff',fill:'#123e65',progress:'#35acfa'}
 ];
 const clock=t=>[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':');
 const countdown=seconds=>(Math.ceil(seconds*10)/10).toFixed(1)+' s';
 let W,H,scale;
 // Rasterize the soft edge and the short direction arc at setup. First
 // damage should only composite two cached images, even on a cold driver.
 const tint=document.createElement('canvas'),arcMark=document.createElement('canvas');
 arcMark.width=288;arcMark.height=84;
 const stroke=arcMark.getContext('2d',{willReadFrequently:true});
 stroke.scale(3,3);stroke.translate(48,126);stroke.beginPath();
 stroke.arc(0,0,116,-1.94,-1.2);stroke.strokeStyle='#ff4829';stroke.lineWidth=7;stroke.stroke();
 function cacheTint(){
   const factor=640/Math.max(W,H);
   tint.width=Math.ceil(W*factor);tint.height=Math.ceil(H*factor);
   const ctx=tint.getContext('2d',{willReadFrequently:true});
   const x=tint.width/2,y=tint.height/2;
   const fade=ctx.createRadialGradient(x,y,y*.34,x,y,x*1.2);
   fade.addColorStop(0,'#e1280d00');fade.addColorStop(1,'#ea2502bb');
   ctx.fillStyle=fade;ctx.fillRect(0,0,tint.width,tint.height);
 }
 function resize(){
   const w=touch?.width??innerWidth,h=touch?.height??innerHeight;
   // Text and touch targets are native DOM on phones. Avoid clearing a
   // full high-DPI overlay just for the reticle and moving markers.
   const dpr=Math.min(devicePixelRatio,touch?touch.frames.overlayDpr:2,Math.max(1,Math.sqrt((touch?1000000:3600000)/w/h)));
   canvas.width=w*dpr;canvas.height=h*dpr;
   scale=touch?Math.min(1.1,Math.max(.55,Math.min(w/1075,h/562))):Math.max(.69,Math.min(w/1400,h/790,2));
   W=w/scale;H=h/scale;cacheTint();
   g.setTransform(dpr*scale,0,0,dpr*scale,0,0);
   // Let the compositor retain the edge shade instead of rasterizing
   // a full-screen gradient again on every HUD frame.
   canvas.style.backgroundImage='radial-gradient(circle '+Math.hypot(w,h)*.55+'px at center,transparent '+h*.29+'px,#00121f88)';
 }
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function outline(x,y,w,h,r){
   g.beginPath();
   if(g.roundRect)g.roundRect(x,y,w,h,r);
   else g.rect(x,y,w,h);
 }
 function plate(x,y,w,h,c=shade,r=6){
   outline(x,y,w,h,r);g.fillStyle=c;g.fill();
 }
 function text(t,x,y,size=16,c=white,align='left',cond=false,maxWidth){
   g.textAlign=align;g.textBaseline='middle';g.fillStyle=c;g.font=cond?'600 '+size+'px Cond,Arial':'bold '+size+'px "Microsoft YaHei",sans-serif';if(maxWidth)g.fillText(t,x,y,maxWidth);else g.fillText(t,x,y);
 }
 function path(pts,c,width=0){
   g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
   if(width){g.lineWidth=width;g.strokeStyle=c;g.stroke()}else{g.closePath();g.fillStyle=c;g.fill()}
 }
 function circle(x,y,r,c,width=0){
   g.beginPath();g.arc(x,y,r,0,TAU);if(!width){g.fillStyle=c;g.fill()}else{g.strokeStyle=c;g.lineWidth=width;g.stroke()}
 }
 const poolLabel='浮力·实验池';
 const plans=[null,
   {title:'广场与实验厅',mx:4.6,mz:-14,spanX:133,spanZ:99,
     labels:[['北广场',0,-53],['北阶花园',0,-37.4],['中庭',0,0],['南广场',0,25.4],
       ['浮力',-39.75,-38.3],['离心',-39,14],['蓝室',32.62,-42.593],['滑索',48.9,-36],['货运站',38,-17.5],
       ['黑室',38,-2],['南门',37,19],['东梯',52.6,8],['展厅',63.2,4.938],['接待厅',-19.4,11.993]],
     links:[[-33,-38],[-48.5,-33],[27,-39],[50,-37.5],[-56.4,17.2],[-22.5,8.52],[62.33,2.19],[30.4,2.6],[54,7]]},
   {title:'浮力与离心环廊',mx:0,mz:-8,spanX:125,spanZ:84,
     labels:[['浮力',-39,-31],[poolLabel,-34.8,-20.6],['爬梯',-24.3,-13.2],['货运廊',-31.85,-3.15],['离心',-40.745,14],
       ['西梯',-54.69,20.82],['东梯',-19.61,8],['蓝室',40,-29],['数据中心',47.35,-14.98],['楼梯',27,-39],['滑索',48.7,-37.4],['观察室',49.94,7.77]],
     links:[[-33,-38],[-48.5,-26],[27,-39],[50,-37.5],[-56.4,17.2],[-16.54,8.52],[54,7]]},
   {title:'总裁室与连廊',mx:10,mz:-14,spanX:102,spanZ:68,
     labels:[['总裁室',0,5],['西廊',-17,-16],['浮力',-26,-30],['爬梯',-26.5,-12.8],['楼梯',-33,-40],['东廊',22,1],['黑室',38.09,6.657],['东梯',54,6]],
     links:[[-33,-38],[30.4,6.5],[54,7]]}];
 const buildingIds={蓝室:'H1',浮力:'H2',离心:'H3',黑室:'H4'};
 const charts=new Map(),E=L.extra,coast=E.coast;
 const shoreFill={railway:'#786d52',westService:'#456e81',eastService:'#456e81',westShore:'#416477',eastShore:'#416477',waterfront:'#336b69',pier:'#2e6685',testStand:'#3c695c',launchPad:'#76583e'};
 if(E.north){
   Object.assign(plans[1],{title:'核心区与外围',mx:11.5,mz:-48.5,spanX:264,spanZ:178});
   plans[1].labels.push(['宿舍楼',-115,-71],['宿舍沙地',-51,-111],['中控楼',0,-117],
     ['跨河滑索',0,-71],['牢区沙地',37,-108],['二员',38,-89],['黄管',49.5,-70],
     ['东桥',70,-52.5],['工业区',115,-108],['打印室',131,-87],['吊装室',111,-58],['组装室',135,-55],['罐装区',128,4]);
   const links=E.stairs.filter(f=>f.group==='north').map(f=>[f.x,f.z]);
   plans[1].links.push(...links);
   Object.assign(plans[2],{title:'二层连廊与检修桥',mx:11.5,mz:-46,spanX:264,spanZ:172});
   plans[2].labels.push(['宿舍楼',-115,-71],['中控二楼',0,-116],['中控桥',0,-72],['滑索',8.73,-94],
     ['打印室',129,-86.5],['组装室',137,-56],['检修桥',128,-1.95]);
   plans[2].links.push(...links);
 }
 if(arena){
   plans.length=2;
   plans[1]={title:arena.name+'   /   '+arena.w+' × '+arena.d+' m',mx:0,mz:0,spanX:arena.w+4,spanZ:arena.d+4,links:[],rooms:L.footprint,
     edges:L.solids.filter(b=>!b.base),labels:duel?[['北庭',0,-10.12],['南庭',0,10.12],['日晷',0,0],['西廊',-8.25,1.04],['东廊',8.25,-1.04]]:[['北闸',8.5,-12.55],['南闸',-8.5,12.55],['吊区',0,0],['西栈道',-13.1,-10.2],['东栈道',13.1,10.2]]};
 }else{
 for(let level=1;level<=3;level++){
   const plan=plans[level],lo=[0,-10.59,-5.59,.01][level],hi=[0,-8.1,-2.8,1.9][level];
   plan.rooms=L.lab.footprint.filter(b=>b.level===level);
   plan.edges=L.lab.solids.filter(b=>{
     if(b.glazing)return false;
     const hatch=b.z>=-20&&b.z<=-14.5&&b.x>=-25.6&&b.x<=-19&&b.base>=-.23;
     if(level===3&&(b.x< -36.6||b.z> -28&&b.x< -23.2&&!hatch)||level===1&&b.z> -30.9&&!(b.x< -46&&b.z<=-29.9))return false;
     if(b.x< -46&&b.z>=-35.4&&b.kind==='step')return level===(b.z< -29.9?1:2);
     if(b.kind==='step')return b.h>[0,-11,-8.1,-2.8][level]&&b.h<=hi;
     const floor=level===2&&b.z> -28?-7.33:lo;
     return b.h>floor&&b.base<hi;
   });
   if(level===3){plan.rooms.push(...L.footprint);plan.edges.push(...L.solids)}
 }
 // H2 is one building. Carry its observation room, pool and stair outline
 // into the ground-floor overview without merging live floor markers.
 // H3 starts on the far side of the pool's south doorway.
 const first=plans[1],second=plans[2];
 const approach=first.rooms.filter(r=>r.x< -36);
 const stairEdges=first.edges.filter(b=>b.x< -36&&b.z< -32);
 first.rooms.push(...second.rooms.filter(r=>r.z> -32));
 first.edges.push(...second.edges.filter(b=>b.z> -28.2||(b.z> -29.9&&b.x< -46)||
   (b.kind==='wall'&&b.z> -31&&b.d>b.w)));
 second.rooms.unshift(...approach);
 second.edges.push(...stairEdges);
 first.labels.push([poolLabel,-34.8,-20.6],['货运廊',-31.85,-3.15]);
 second.labels.push(['大厅 1F',-41.28,-38.7]);
 if(coast){
   // Both charts use the same north-up projection, including when the
   // active floor changes halfway up a flight of stairs.
   const {left,right,top,bottom}=coast.bounds;
   const frame={mx:(right+left)*.5,mz:(bottom+top)*.5,spanX:right-left+12,spanZ:bottom-top+12};
   for(const plan of [first,second]){
     Object.assign(plan,frame);
     plan.links.push(...coast.paths);
   }
   // Draw the principal landmarks first. The last field sets the
   // minimum detail tier (preview, main map, large main map).
   const core=[['浮力',-37,-35],['离心',-35,16],['蓝室',32,-29],
     [poolLabel,-34.8,-21,1],['货运廊',-31.85,-3.15,1]];
   const at=(id,name,x,z,...tail)=>[name,...coast.areas.get(id).frame.point(x,z,...tail)];
   const pier=(...args)=>at('pier',...args),test=(...args)=>at('testStand',...args),
         pad=(...args)=>at('launchPad',...args),rail=(...args)=>at('railway',...args);
   Object.assign(first,{title:'全域总览',labels:[
     ['中控楼',0,-117],['宿舍楼',-115,-71],['二员',38,-89],['桥下滑索',0,-71],
     ['西大门',-100.5,-22],['工业区',112,-131],['罐装区',128,6],
     ...core,['黑室',34.3,9.1],['中心花园',8,54],rail('东区吊桥',0,-37),pier('码头',-63,54),
     pad('发射区',-25,127),test('水平试车间',72,77),test('丢包点',42,77),
     ['总裁室',0,0,1],['北广场',0,-52,1],['南广场',2,25,1],
     ['北货场',140,-123,1],['打印室',131,-86,1],['组装室',137,-54,1],['吊装室',108,-60,1],
     ['停车场',-134,-99,1],['停机坪',-93,-1,1],pier('驳船',-91,51,1),
     rail('桥下通道',.8,29,1),rail('断桥',0,coast.breakAt,1),pad('燃料场',5,120,1),
     ['一员',-64,-72,1],['黄管',49,-70,2],['货运站',38,-17.5,2],
     ['宿舍沙地',-51,-111,1],['牢区沙地',37,-108,1],
     ['东环路',65,-20,1],['西环路',-64,16,1],['检查场',-137,-24,1],['北阶花园',0,-37,2],['展厅',63,4,2],['接待厅',-19,12,2]
   ]});
   Object.assign(second,{title:'连廊与高架轨道',labels:[
     pad('发射台',-21,126),pier('码头·观景廊',-65,55.5),pier('候船廊',-26,70,1),test('试车控制室',70,86),
     ...core,['黑室·观察室',50,6],['中控桥',0,-72],['宿舍楼',-115,-71],
     ['中控二楼',0,-116],['打印室',129,-86.5],['组装室',137,-56],['检修桥',128,-2],
     rail('东区吊桥',0,-37),rail('发射轨道',0,23),rail('断桥',0,coast.breakAt,1),
     pad('指挥舱',-18,136,1),pad('整备库',-31,116,1),['数据中心',48,-15,1],
     ['滑索',E.north.cable.x,(E.north.cable.n+E.north.cable.s)/2,1],
     ['跨海滑索',(coast.cable.x+coast.cable.u)/2-8,(coast.cable.z+coast.cable.v)/2,1]
   ]});
 }
 // Ground-level entrances and outdoor links share a common north-up plan.
 for(const r of L.east.rooms)plans[r.level===2?1:3].rooms.push(r);
 plans[3].rooms.push({x:30.35,z:5.9,w:2.7,d:4.2});
 plans[3].edges.push(...L.east.solids.filter(b=>b.x<28||b.z>=8&&b.h>0||b.z>=3.8&&b.x<=31.8));
 plans[1].edges.push(...L.east.solids.filter(b=>b.x>=28&&b.z<=8&&b.base< -1.75));
 let westSpur;
 for(const r of E.floors){
   if(r.group==='coast'){
     const crossLevel=r.area==='railway'&&r.style==='grade'&&r.closed;
     if(r.style==='coastStep'||crossLevel){first.rooms.push(r);second.rooms.push(r)}
     else plans[r.story||1].rooms.push(r);
     // The west spur runs level into H3's freight hall, but its local
     // story changes at the door. Keep the same slab on both charts.
     if(r.area==='westShore'&&r.r===-54&&r.n< -2&&r.s> -2){westSpur=r;second.rooms.push(r)}
     continue;
   }
   // The curved approach rises from the tank apron onto the bridge.
   // Both maps need the entire road, including the high landing and bend.
   if(r.style==='canalRoad'){first.rooms.push(r);second.rooms.push(r);continue}
   const n=E.level(r.group,r.x,r.z,r.h+r.rise/2);
   plans[n].rooms.push(r);
   if(n===2&&r.group==='spin'&&r.style==='freight')first.rooms.push(r);
   if(r.rise&&(r.style==='stair'||r.style==='foyer'||r.style==='northStep')){
     const a=E.level(r.group,r.x,r.z,r.h),b=E.level(r.group,r.x,r.z,r.h+r.rise);
     if(a!==n)plans[a].rooms.push(r);
     if(b!==n&&b!==a)plans[b].rooms.push(r);
   }
 }
 for(const b of E.solids){
   if(b.glazing||b.kind==='deck'||b.kind==='beam'||b.style==='shutter')continue;
   if(b.group==='coast'){
     // Use the floor under a solid, not the level at its centre. A rail
     // can straddle two decks. The flight already includes its banisters.
     if(b.kind==='step'||b.style==='banister'||b.style==='stairFoot')continue;
     let low=false,high=false;
     for(const f of coast.areas.get(b.area).floors){
       if(f.rise||b.x2<f.l-.08||b.x1>f.r+.08||b.z2<f.n-.08||b.z1>f.s+.08||
          b.h<=f.h+.04||b.base>=f.h+2.1)continue;
       if(f.story===2)high=true;else low=true;
     }
     if(low)first.edges.push(b);
     const spurRail=westSpur&&b.area===westSpur.area&&b.rail&&b.x2>=westSpur.r&&b.x1<=westSpur.l&&b.z>=westSpur.n&&b.z<=westSpur.s;
     if(high||spurRail)second.edges.push(b);
     continue;
   }
   const n=E.level(b.group,b.x,b.z,b.base),top=E.level(b.group,b.x,b.z,b.h-.05);
   plans[n].edges.push(b);
   if(n===2&&b.group==='spin'&&b.z<2&&b.base< -5.44)first.edges.push(b);
   if(b.kind==='wall'&&n!==top&&!(b.group==='north'&&b.style==='perimeter'))for(let i=n+1;i<=top;i++)plans[i].edges.push(b);
 }
 }
 // Keep nine metres outside the radar on all devices. This lets the
 // terrain slide with the player; markers and supplies still update live.
 const margin=arena?0:9;
 for(const plan of plans.slice(1)){
   const boxes=plan.rooms.map(r=>({...r,x1:r.l??(r.x-r.w/2),x2:r.r??(r.x+r.w/2),z1:r.n??(r.z-r.d/2),z2:r.s??(r.z+r.d/2)}));
   plan.roomsAt=indexFootprints(boxes,18.5+margin,8);
   plan.edgesAt=indexFootprints(plan.edges,18.5+margin,8);
 }
 function onFloor(b){
   if(b.roof)return 1;
   const level=L.levelAt(b.x,b.z,b.y);
   return level===2&&L.east.inside(b.x,b.z)&&!E.section(b.x,b.z,b.y)?1:level;
 }
 function soloMapSize(){
   const tall=!arena&&H>W*.97,ratio=tall?.64:arena?1:1.53;
   const h=Math.min(tall?965:645,H-142,touch?(W-2*touch.mapEdge/scale-10)/ratio:tall?(W-42)/ratio:W*.6);
   return {w:ratio*h+10,h};
 }
 function matchMapSize(){
   const portrait=H>W*.97;
   return {portrait,w:portrait?696:848,h:portrait?(coast?936:456):554};
 }
 function prepareMap(a){
   const {w,h}=a.pvp?matchMapSize():soloMapSize();
   // Each floor can be the main chart or one of the two smaller panels.
   // Rasterize both sizes outside combat, never on the first wheel event.
   if(arena)floorPanels(a,0,0,w,h,true);
   else for(const mapFloor of [1,2,3])floorPanels({...a,mapFloor},0,0,w,h,true);
 }
 function floorPanels(a,x,y,w,h,preparing=false){
   if(arena){map(a,x,y,w,h,true,1,false,preparing);return}
   const main=a.mapFloor||onFloor(a.p),other=[1,2,3].filter(i=>i!==main);
   if(h>w){
     // Use the free vertical space on narrow phones. Keep the two
     // smaller panes below the main map, clear of the floor controls.
     const top=(h-9)*.70,preview=h-top-9,split=(w-9)/2;
     map(a,x,y,w,top,true,main,false,preparing);
     map(a,x,y+top+9,split,preview,true,other[0],true,preparing);
     map(a,x+split+9,y+top+9,split,preview,true,other[1],true,preparing);
     return;
   }
   const left=w*.63,right=w-left-9,half=(h-9)/2;
   map(a,x,y,left,h,true,main,false,preparing);
   map(a,x+left+9,y,right,half,true,other[0],true,preparing);
   map(a,x+left+9,y+half+9,right,half,true,other[1],true,preparing);
 }
 const labelInk={'码头':'#a0e7ff','候船廊':'#a0e7ff','驳船':'#a0e7ff','码头·观景廊':'#a0e7ff','发射区':'#ffce92','发射台':'#ffce92',
   '水平试车间':'#acffce','试车控制室':'#acffce','丢包点':'#ffe271','西大门':'#a9e8ff',
   '中心花园':'#99ffe0','东区吊桥':'#ffdb90','断桥':'#ffda87','发射轨道':'#ffda87','桥下通道':'#ffdc9c','跨海滑索':'#ffd16b',[poolLabel]:'#adf4ff','货运廊':'#b1ffed'};
 function shoreLabels(plan,X,Z,k,w,h,header,secondary,cache){
   const placed=[],tier=secondary?0:k>=1.8&&!touch?2:1,compact=!secondary&&k<1.85;
   // On a small phone the H2 pool and the lobby are closer than a
   // label's height. Use one name at the pool on 2F, keep H2 on 1F.
   const smallPool=!secondary&&k<1.32;
   const gates=secondary?[]:plan.links.map(([x,z])=>[X(x),Z(z)]);
   if(!secondary&&plan===plans[2])gates.push([X(L.lab.ladder.x),Z(L.lab.ladder.z)]);
   const atGate=(x,y,w,r)=>gates.some(([u,v])=>Math.abs(u-x)<w+3&&Math.abs(v-y)<r+3);
   // Keep the turquoise through-route visible alongside its labels.
   // Compact panels carry only district names, never the room list.
   for(const [label,u,v,detail=0] of plan.labels){
     if(detail>tier)continue;
     if(smallPool&&(plan===plans[2]?label==='浮力':label===poolLabel))continue;
     const name=secondary&&k<.9&&label==='水平试车间'?'试车间':label;
     const size=secondary?(touch?11:10):detail?(touch&&!smallPool?13:11):(touch&&!smallPool?15:13);
     const rightOf=name==='货运廊'?-39.86:name===poolLabel?-44.62:name==='浮力'?-48.35:null;
     g.font='bold '+size+'px "Microsoft YaHei",sans-serif';
     const pad=secondary||k<1.32?2:4,half=Math.ceil(g.measureText(name).width*.5)+pad,r=size*.5+(secondary?2:3);
     // Put narrow links beside their names. On small screens a three-
     // character plate is wider than the whole H2–H3 transfer corridor.
     let left=rightOf==null?3:X(rightOf)+2,right=w-3,ax=X(u),base=Z(v),minY=header+2+r,maxY=h-2-r;
     if(name==='桥下滑索'||name==='中控桥')right=X(-2.4)-1;
     if(!secondary){
       if(name==='滑索')left=X(8.55)+3;
       if(compact){
         if(name==='货运廊'){ax=X(-51.6);left=3;right=X(-51.6)-3;maxY=base=Z(-3.7)-r-2}
         if(name==='北广场')base=Z(-58.2)+r+4;
         if(name==='数据中心'||name==='货运站')left=X(54)+3;
         if(name==='检修桥'||name==='罐装区')base-=r;
         if(plan===plans[2]&&name==='浮力')base=Z(-43);
         if(plan===plans[2]&&name===poolLabel)base=Z(L.lab.ladder.z)-r-4;
         if(smallPool&&name===poolLabel){
           left=3;right=X(-50.3)-2;
           base=Z(v)-r*.8;
         }
         if(name==='黑室·观察室')base+=r;
       }
     }
     const x0=Math.max(half+left,Math.min(right-half,ax));
     if(x0+half>right+.01)continue;
     const gallery=!secondary&&(name==='试车控制室'||name==='码头·观景廊');
     const offsets=gallery?[-2.4,-1.8,0]:[0,-.42,.42,-.8,.8,-1.45,1.45,-2.36,2.36,-3.1,3.1];
     // The broad garden stairs sit on the old label anchor. On phones,
     // search the nearby water for a free plate before dropping a landmark.
     if(!detail&&compact)offsets.push(-3.75,3.75,-4.35,4.35,-5.1,5.1);
     // Keep labels near their anchors even when a small chart has to fit
     // a district, a ramp and the icon for a stairway within a few pixels.
     let home,weight=Infinity;
     for(const sx of (compact?[0,-1,1,-2,2,-3,3,-4,4,-5,5,-6,6]:[0,-.75,.75])){
       if(Math.abs(sx)>=weight)break;
       const x=x0+sx*r;
       if(x-half<left||x+half>right)continue;
       for(const offset of offsets){
         const y=base+offset*r;
         if(y<minY||y>maxY||placed.some(b=>Math.abs(b.x-x)<b.half+half+2&&Math.abs(b.y-y)<b.r+r+2))continue;
         if(atGate(x,y,half,r))continue;
         const score=Math.abs(sx)+(gallery?0:Math.abs(offset));
         if(score<weight){home={x,y};weight=score}
         if(weight<=Math.abs(sx))break;
       }
     }
     if(!home)continue;
     const color=labelInk[name]||(v< -60?(name.includes('沙地')?'#ffcf92':'#a4f4eb'):detail?'#dbecf4':white);
     placed.push({...home,half,r,left,right,minY,maxY,name,size,color,ax,ay:Z(v)});
     if(secondary){
       plate(home.x-half,home.y-r,2*half,2*r,'#061522eb',2);
       text(name,home.x,home.y+.35,size,color,'center');
     }
   }
   if(!secondary&&k>1){
     // The open water south of the test stand is clear on both floors.
     const end=X(123),start=end-20*k,y=Z(188);
     path([[start,y-4],[start,y],[end,y],[end,y-4]],soft,1.3);
     text('20 m',(end+start)/2,y-11,12,soft,'center');
     path([[start-20,y-14],[start-15,y-1],[start-20,y-4],[start-25,y-1]],white);
     text('N',start-20,y-21,13,white,'center',true);
   }
   if(secondary)return;
   // The primary map can move a label aside when an operator walks
   // through it. Cache the glyphs once, in a strip only as wide as
   // the longest caption. Alternate positions cannot cover other homes.
   const strip=document.createElement('canvas'),target=g;
   strip.width=Math.max(1,...placed.map(b=>4*b.half));
   strip.height=placed.reduce((n,b)=>n+4*b.r+4,0);
   g=strip.getContext('2d');g.scale(2,2);
   let row=0;
   for(const b of placed){
     const {x,y,half,r,left,right,name,size,color}=b;
     b.row=row;b.options=[];
     plate(0,row,2*half,2*r,'#061522eb',3);
     text(name,half,row+r+.35,size,color,'center');
     row+=2*r+2;
     for(const dy of [0,-.7*r,.7*r,-1.5*r,1.5*r,-1.85*r,1.85*r,-2.4*r,2.4*r])for(const dx of [0,-r,r,-2.4*r,2.4*r]){
       const u=x+dx,v=y+dy;
       if(Math.abs(dx)+Math.abs(dy)>r*3)continue;
       if(u-half<left-.01||u+half>right+.01||v<b.minY||v>b.maxY)continue;
       if(placed.some(t=>b!==t&&Math.abs(t.x-u)<t.half+half+2&&Math.abs(t.y-v)<t.r+r+2))continue;
       const cost=Math.abs(dx)+Math.abs(dy);
       if(atGate(u,v,half,r))continue;
       b.options.push({x:u,y:v,cost});
     }
     b.options.sort((a,b)=>a.cost-b.cost);
   }
   g=target;cache.signs={strip,placed,pins:[]};
 }
 function placeSigns({strip,placed,pins}){
   for(let i=0;i<placed.length;i++){
     const b=placed[i],{half,r}=b;
     let best=Infinity;
     for(const pt of b.options){
       const {x,y}=pt;
       let cost=pt.cost;
       if(cost>=best)break;
       for(let j=0;j<i;j++){
         const p=placed[j];
         if(Math.abs(p.u-x)<p.half+half+2&&Math.abs(p.v-y)<p.r+r+2){cost=Infinity;break}
       }
       if(cost>=best)continue;
       for(let j=0;j<pins.length;j+=3){
         const rad=pins[j+2];
         if(Math.abs(pins[j]-x)<half+rad&&Math.abs(pins[j+1]-y)<r+rad)cost+=rad*18;
       }
       if(cost<best){b.u=x;b.v=y;best=cost}
     }
     if(Math.abs(b.u-b.ax)>half+2||Math.abs(b.v-b.ay)>r+2){
       path([[b.ax,b.ay],[b.u,b.v]],'#051622ec',2.5);
       path([[b.ax,b.ay],[b.u,b.v]],b.color,1);
       if(b.name==='丢包点'){
         circle(b.ax,b.ay,4.5,'#19232b');
         circle(b.ax,b.ay,3,b.color,1.7);
       }
     }
   }
   for(const b of placed)g.drawImage(strip,0,2*b.row,4*b.half,4*b.r,b.u-b.half,b.v-b.r,2*b.half,2*b.r);
 }
 function map(a,x,y,w,h,expanded,level=onFloor(a.p),secondary=false,preparing=false){
   const {p,bots,st,pvp}=a,plan=plans[level],here=level===onFloor(p);
   const own=pvp?teams[pvp.team]:null,tone=own?.color??accent;
   const header=expanded?(w<200?24:31):0,k=expanded?Math.min(w/plan.spanX,(h-header)/plan.spanZ):w/(arena?Math.max(arena.d,arena.w)+3:37);
   const full=coast&&level<=2,icon=full&&expanded?Math.max(.42,Math.min(.88,k*.42)):1;
   const mx=expanded||arena?plan.mx:p.x,mz=expanded||arena?plan.mz:p.z;
   const X=x=>(x-mx)*k+w/2,Z=z=>(z-mz)*k+(h+header)/2;
   function footprint(r,color,min=.25,extra=.32){
     if(r.outline){
       g.beginPath();
       for(let i=0;i<r.outline.length;i++){
         const [x,z]=r.outline[i];
         if(i)g.lineTo(X(x),Z(z));else g.moveTo(X(x),Z(z));
       }
       g.closePath();g.fillStyle=color;g.fill();
       g.strokeStyle=color;g.lineWidth=.48;g.stroke();
       return;
     }
     const width=Math.max(min,r.w*k+extra),depth=Math.max(min,r.d*k+extra);
     if(!r.orient){rect(X(r.x)-width/2,Z(r.z)-depth/2,width,depth,color);return}
     g.save();g.translate(X(r.x),Z(r.z));
     const {c,s}=r.orient;g.transform(c,-s,s,c,0,0);
     rect(-width/2,-depth/2,width,depth,color);
     g.restore();
   }
   if(!preparing){
     g.save();g.translate(x,y);g.shadowBlur=0;
     rect(0,0,w,h,expanded?'#081623f7':shade);
     g.save();g.beginPath();g.rect(0,header,w,h-header);g.clip();
   }
   // Only the terrain and captions are cached. Player and teammate
   // markers, counts and supplies remain live while the map is open.
   // The arena always fits the radar. Cache that fixed terrain separately
   // from the expanded plan, even on a narrow screen.
   const border=expanded?0:margin*k;
   const liveContext=g,fixed=expanded||arena||border>0,chartKey=expanded?level*2+(secondary?1:0):-level;
   let cached=fixed&&charts.get(chartKey);
   if(!cached||cached.w!==w||cached.h!==h||border&&(Math.abs(mx-cached.x)>8||Math.abs(mz-cached.z)>8)){
     if(fixed){
       const sheet=cached?.sheet||document.createElement('canvas');
       const sw=w+2*border,sh=h+2*border;
       sheet.width=Math.ceil(sw*1.65);sheet.height=Math.ceil(sh*1.65);
       g=sheet.getContext('2d');g.scale(sheet.width/sw,sheet.height/sh);
       cached={sheet,w,h,x:mx,z:mz};charts.set(chartKey,cached);
     }
     terrain(w+2*border,h+2*border);
     g=liveContext;
   }
   if(preparing)return;
   if(fixed)g.drawImage(cached.sheet,(cached.x-mx)*k-border,(cached.z-mz)*k-border,w+2*border,h+2*border);
   function terrain(w,h){
   const X=x=>(x-mx)*k+w/2,Z=z=>(z-mz)*k+(h+header)/2;
   // Mark the channel before drawing the terraces and the upper walkway.
   if(E.north&&level<=2)rect(X(-83),Z(-82),137*k,22*k,'#103a48');
   if(full&&level===2&&(expanded||mz>12||mx< -44)){
     // Muted ground footprints locate the independent upper decks,
     // without putting ground obstacles or ground markers on this floor.
     for(const r of expanded?plans[1].rooms:plans[1].roomsAt(mx,mz)){
       if(expanded||r.group==='coast')footprint(r,'#152a38');
     }
   }
   for(let r of expanded?plan.rooms:plan.roomsAt(mx,mz)){
     const x1=X(r.x-r.w/2),z1=Z(r.z-r.d/2);
     if(!expanded&&(r.orient?X(r.l)>w||Z(r.n)>h||X(r.r)<0||Z(r.s)<0:x1>w||z1>h||x1+r.w*k<0||z1+r.d*k<0))continue;
     if(r.style==='canalRoad'){
       footprint(r,r.rise?'#886e41':r.h<-6?'#42676e':'#786d52');
       continue;
     }
     if(r.group==='coast'){
       const stairs=r.style==='coastStep';
       footprint(r,stairs?'#a57535':shoreFill[r.area]);
       if(stairs&&!expanded){
         const d=(r.axis==='z'?PI/2:0)-(r.orient?Math.atan2(r.orient.s,r.orient.c):0);
         g.save();g.translate(X(r.x),Z(r.z));g.rotate(d+(r.rise<0?PI:0));
         for(const j of [-4,2])path([[j-1,-3.6],[j+2,0],[j-1,3.6]],'#fff0b1',1.5);
         g.restore();
       }
       continue;
     }
     const outdoor=r.group==='road'||r.group==='court'||r.group==='south'&&r.z>15;
     const building=r.group==='lab'?(r.style==='water'?'#1b8199':'#365f89'):r.group==='north'?({pipes:'#ac8024',sand:'#947453',boarding:'#916f51',track:'#547d90',gallery:'#836450',pavers:'#685f58',industrial:'#396c70',works:'#626679',tankPad:'#39686f',tankWalk:'#369d9b'})[r.style]||'#526677':r.group==='spin'?'#3a6478':r.group==='blue'?'#335780':
       L.east.inside(r.x,r.z)||r.group==='fold'?'#346361':r.group==='court'&&Math.abs(r.z)<=16?'#546875':
       outdoor?'#42606b':'#455c70';
     rect(x1,z1,r.w*k+.32,r.d*k+.32,r.style==='ring'?'#546d7e':r.style==='pit'&&!r.rise?'#1b3656':
       r.rise&&r.style!=='grade'&&r.style!=='ramp'?'#987038':building);
   }
   if(full){
     // Draw the elevated line as a muted trace on 1F, keeping the
     // underpass and yard legible. The 2F plan shows the full deck.
     const tr=coast.track;
     const trackPoint=t=>[X(tr.X(0,t)),Z(tr.Z(0,t))];
     if(level===1){
       for(const r of plans[2].rooms)if(r.area==='eastShore'&&r.story===2)footprint(r,'#6c6452');
       // Keep the road beside the rails and the zig-zag service passage
       // distinct. Painting a single thick stroke here concealed both exits.
       for(const r of plans[2].rooms)if(r.area==='railway'&&r.story===2&&r.style!=='coastStep'&&
         (tr.V(r.x,r.z)<-20||tr.V(r.x,r.z)>60))footprint(r,'#6c6452');
       g.save();g.setLineDash([4*icon,3*icon]);path([trackPoint(-20),trackPoint(60)],'#ffda83bd',1.7*icon);g.restore();
     }else{
       path([[X(95.8),Z(4.97)],trackPoint(-61),trackPoint(150)],'#ffe195ab',1.68*icon);
       const fork=[[111.9,5],[111.4,9],[109.1,12.61],[104.18,12.54],tr.point(7.26,-61),tr.point(7.26,-27.6),tr.point(8.4,-14)];
       path(fork.map(([x,z])=>[X(x),Z(z)]),'#ffe195ab',1.25*icon);
     }
     const canal=[[99.5,-33],[99.5,-23],[98.2,-13],[94.6,-3],[94.6,5.8]];
     path(canal.map(([x,z])=>[X(x),Z(z)]),'#ffe195a6',1.25*icon);
     const cable=coast.cable;
     const ends=[[X(cable.x),Z(cable.z)],[X(cable.u),Z(cable.v)]];
     if(level===2||expanded){
       g.save();g.setLineDash([4*icon,2*icon]);
       path(ends,level===2?'#ffcf52':'#ffcf528f',1.85*icon);g.restore();
       for(const [x,z] of ends){circle(x,z,3.7*icon,'#142632');circle(x,z,2.6*icon,'#ffcc62')}
     }
   }
   const grid=full&&expanded?10:5;
   for(let j=full?-150:E.north&&level!==3?-135:-65;j<=(full?220:E.north&&level!==3?120:70);j+=grid){
     if(X(j)>=0&&X(j)<w)rect(X(j),0,1,h,'#ffffff0e');
     if(Z(j)>=0&&Z(j)<h)rect(0,Z(j),w,1,'#ffffff0e');
   }
   if(duel){
     for(const t of [-1,1])rect(X(-11.92),Z(t>0?9.8:-13.88),23.84*k,4.08*k,t>0?'#ff842940':'#27afff47');
     circle(X(0),Z(0),3.33*k,'#f8c785bb',expanded?2:1);circle(X(0),Z(0),1.87*k,'#9bcfc8ac',1);
   }
   if(yard)for(const b of yard.containers)if(!b.base&&b.open){
     rect(X(b.x-b.w/2),Z(b.z-b.d/2),b.w*k,b.d*k,'#1d404e');
     const x=X(b.x),z=Z(b.z);
     g.save();g.translate(x,z);if(b.axis)g.rotate(PI/2);
     const q=Math.min(5,k*.57);
     for(const t of [-1,1]){
       const tip=(b.len/2-.3)*k*t;
       path([[tip-t*q,-q],[tip,0],[tip-t*q,q]],'#80f1e1',expanded?2:1.1);
     }
     g.restore();
   }
   for(let b of expanded?plan.edges:plan.edgesAt(mx,mz)){
     if(b.kind==='beam'||b.kind==='deck'||b.group==='north'&&b.z===-60&&b.style==='pier'||b.kind==='planter'&&b.base>0||b.style==='h1array'||b.style==='h1dishes')continue;
     if(!expanded&&(X(b.x1)>w||Z(b.z1)>h||X(b.x2)<0||Z(b.z2)<0))continue;
     if(full&&expanded&&b.kind==='prop'&&Math.max(b.w,b.d)*k<1.5)continue;
     if(b.group==='coast'&&b.rail){
       const t=expanded?.65:1.15;
       footprint(b,'#b9ddeda0',t,0);continue;
     }
     if(b.kind==='step'){
       if(b.style==='ramp')continue;
       rect(X(b.x1),Z(b.z1),b.w<b.d?Math.max(.5,b.w*k*.47):b.w*k,b.w<b.d?b.d*k:Math.max(.5,b.d*k*.47),'#dfb870b0');continue;
     }
     const wall=b.kind==='wall'||b.kind==='link'&&b.h===4,c=wall?'#afbfca':!arena?'#92a3ac81':b.kind==='pallet'?'#d5974e':b.kind==='shell'?'#7ce3d5':b.kind==='truck'?'#efbc55':'#8ba2b5';
     if(b.kind==='pot'||b.kind==='statue'||b.detail==='reservoir'||b.group==='coast'&&b.rounding>=b.w*.49)circle(X(b.x),Z(b.z),b.w*k*.5,c);
     else if(b.orient||b.outline)footprint(b,c,(wall?1.5:1)*icon,0);
     else rect(X(b.x1),Z(b.z1),Math.max((wall?1.5:1)*icon,b.w*k),Math.max((wall?1.5:1)*icon,b.d*k),c);
   }
   // The same surveyed route is cached in both Tab and the moving radar.
   // Follow the west steps and the pool rim, then branch at the two doors.
   if(!arena&&level<=2&&X(-51)<w&&X(-39)>0&&Z(-42)<h&&Z(16)>0){
     const main=[[-48.35,-41.35],[-48.35,-23.34],[-44.62,-23.34],[-44.62,-10.51],
       [-39.86,-10.51],[-39.86,4.8]];
     const side=[[-39.86,-3.3],[-50.62,-3.3],[-50.62,4.8]];
     const width=Math.max(secondary&&full?1:1.5,Math.min(2.5,k*.55));
     g.save();g.lineCap='round';g.lineJoin='round';
     for(const [ink,weight] of [['#042634de',width+1.9*icon],['#6ff6dc',width]]){
       for(const leg of [main,side])path(leg.map(([u,v])=>[X(u),Z(v)]),ink,weight);
     }
     for(const [u,v] of [[-48.35,-29.9],[-39.86,-8],[-39.86,2],[-50.62,2]]){
       const r=Math.min(3.45,k*.87);
       rect(X(u)-r,Z(v)-.88,2*r,1.76,'#d5fff7');
     }
     g.restore();
     if(!expanded&&!full){
       const caption=(word,u,v,half=18)=>{
         const x=X(u),y=Z(v);
         plate(x-half,y-7,half*2,14,'#071824e0',2);
         text(word,x,y+.4,10.5,'#b5fff0','center',false,2*half-4);
       };
       caption('浮力',-39.75,-38.3);caption('离心',-39,14);
       // Keep the entire label visible from the west stair and east ladder.
       caption(poolLabel,-36.35,-19.5,6.1*k);
     }
   }
   if(level===1&&expanded&&!arena){
     // Mark the two walk-through portals below the executive floor.
     for(const [u,v,d] of [...(E.north?[[-48,-60,0],[-30,-60,0],[0,-60,0],[82,-97.5,1],[82,-86.7,1],[73,-52.5,1],[-46,29,0],[42,29,0],[68,24.5,1]]:[]),[0,-45,0],[0,18,0],[-24,25.9,1],[27,24.4,1]]){
       g.save();g.translate(X(u),Z(v));g.scale(icon,icon);g.rotate(d*PI*.5);
       for(const dir of [-1,1])path([[-3,dir*2],[0,dir*4],[3,dir*2]],'#8de1e7',1.55);
       g.restore();
     }
   }
   if(expanded)for(const [x,z] of plan.links){
     const u=X(x),v=Z(z);
     rect(u-4*icon,v-4*icon,8*icon,8*icon,'#ffb446');rect(u-2*icon,v-2*icon,4*icon,4*icon,'#1e2c36');
   }
   if(!arena&&level!==3){
     const u=X(E.rope.x),v=Z(E.rope.z);
     circle(u,v,expanded?3*icon:4,accent);
     if(!expanded){rect(u-1,v-3,2,6,shade);rect(u-3,v-1,6,2,shade)}
   }
   if(level<=2&&E.north){
     const cable=level===1?E.north.river:E.north.cable,u=X(cable.x),v=Z(cable.n),last=Z(cable.s);
     if(u>=-6&&u<w+6){
       if(cable.river){
         g.save();g.setLineDash([3.25*icon,1.7*icon]);
         path([[u,v],[u,last]],'#ffcf52',2*icon);g.restore();
       }else rect(u-icon,v,2*icon,last-v,'#ffcc62');
       for(const y of [v,last]){circle(u,y,3.55*icon,'#101e27');circle(u,y,2.4*icon,'#ffcc62')}
     }
   }
   if(level>=2){
     const u=X(L.lab.ladder.x),v=Z(L.lab.ladder.z);
     if(u>=-6&&u<=w+6&&v>=-7&&v<=h+7){
       const gold='#ffd470';
       g.save();g.translate(u,v);g.scale(icon,icon);g.translate(-u,-v);
       rect(u-5.5,v-7,11,14,'#17232b');
       for(const side of [-1,1])rect(u+side*3.3-.8,v-6,1.6,12,gold);
       for(let j=-1;j<=1;j++)rect(u-3.3,v+j*3.5-.64,6.6,1.28,gold);
       g.restore();
     }
   }
   if(expanded&&full)shoreLabels(plan,X,Z,k,w,h,header,secondary,cached);
   else if(expanded)for(let [name,u,v] of plan.labels){
     if(w<380&&['数据中心','楼梯','东梯','滑索','爬梯','西廊','东廊','北阶花园','南门'].includes(name))continue;
     const pool=name===poolLabel;
     if(secondary&&k<2.15&&['大厅 1F','货运廊',poolLabel].includes(name))continue;
     const font=pool?Math.min(12,Math.max(9,Math.floor(k*3.3))):k<3.35?10:14,id=k>=4.2&&buildingIds[name];
     const title=id?id+' '+name:pool&&level===1&&k>=3.9?name+' 2F':name;
     g.font='bold '+font+'px "Microsoft YaHei",sans-serif';
     const half=Math.ceil(g.measureText(title).width*.5)+4;
     const left=name==='货运廊'?X(-39.86)+3:pool?X(-44.62)+3:
       name==='大厅 1F'||name==='浮力'&&level!==3?X(-48.35)+2:3;
     const posX=Math.min(w-half-3,Math.max(half+left,X(u)));
     rect(posX-half,Z(v)-font*.77,2*half,font*1.54,'#081825ea');
     const color=pool?'#a4e7ff':v> -46&&u>=70?'#90ffe9':u>=70||name==='滑索'?'#ffc462':v< -60?(name.includes('沙地')?'#ffd190':'#98f6e9'):name==='南闸'||name==='南庭'?'#ffac68':name==='北闸'||name==='北庭'?'#79d3ff':name.endsWith('梯')?'#ffc462':name.includes('广场')||name==='中庭'||name==='北阶花园'?'#9fe2eb':white;
     text(title,posX,Z(v),font,color,'center');
   }
   }
   // The live layer tracks individual panes and gates across cached tiles.
   if(L.devices){
     if(!expanded)for(const b of L.devices.panes){
       if(!Number.isFinite(b.base)||Math.abs(mx-b.x)>22||Math.abs(mz-b.z)>22)continue;
       const story=b.group==='spin'?1:b.group==='blue'?b.sill< -2?1:2:2;
       if(level===story)footprint(b,'#91e6fb',1.5,0);
     }
     for(const gate of L.devices.gates){
       if(level!==(gate===coast?.drawbridge?2:1))continue;
       const ink=gate.unlocked?green:'#ffc34e';
       for(const d of gate.doors)footprint(d,ink,expanded?2:3,0);
       if(!expanded&&!gate.unlocked){
         const r=gate.reader||gate.doors[0],x=X(r.x)-(gate.reader?4:0),y=Z(r.z);
         rect(x-6,y-4.5,12,9,'#101f2b');rect(x-5,y-3.5,10,7,ink);rect(x-5,y-2,10,2,'#101f2b');
       }
     }
   }
   // Do not stamp a clipped waypoint on the edge of the moving radar,
   // or put a long sign underneath the player's direction arrow.
   if(full&&!expanded){
     // Text stays in the live viewport. Cached glyphs would scroll
     // behind the floor badge and north mark at the west crossing.
     const caption=(name,u,v,half=name.length*5.5+4,ink=labelInk[name]||white)=>{
       const x=X(u),y=Z(v);
       if(x<half+2||x>w-half-2||y<23||y>h-9||Math.abs(x-w/2)<half+9&&Math.abs(y-h/2)<17)return;
       plate(x-half,y-8,2*half,16,'#061522dd',2);
       text(name,x,y+.4,11,ink,'center',false,2*half-4);
     };
     if(p.x< -16&&p.x> -56&&p.z<32&&p.z> -57){
       caption('浮力',-39.75,-38.3,18,'#b5fff0');
       caption('离心',-39,14,18,'#b5fff0');
       caption(poolLabel,-36.35,-19.5,6.1*k);
     }
     if(p.z>12||p.x< -50)for(const [name,u,v] of plan.labels)if(v>=30||u<=-70)caption(name,u,v);
   }
   if(cached.signs){
     const pins=cached.signs.pins;pins.length=0;
     if(here&&!(pvp?.spawnIn>0))pins.push(X(p.x),Z(p.z),9);
     for(const b of st?.supplies??[])if(b.mesh.visible&&onFloor(b)===level)pins.push(X(b.x),Z(b.z),5*icon);
     for(const b of bots)if(b.hp>0&&onFloor(b)===level&&(!pvp||b.team===pvp.team||a.actions?.reveal&&a.hp))
       pins.push(X(b.x),Z(b.z),(b.roof?8:5)*icon);
     for(const b of a.allies||[])if(b.hp>0&&b!==a.follow&&onFloor(b)===level)pins.push(X(b.x),Z(b.z),6*icon);
     placeSigns(cached.signs);
   }
   if(here&&!(pvp?.spawnIn>0)){
     g.save();g.translate(X(p.x),Z(p.z));g.scale(icon,icon);g.rotate(p.angle);
     const grad=g.createRadialGradient(0,0,1,0,0,62),cone=pvp?tone:'#ffac4d';grad.addColorStop(0,cone+'88');grad.addColorStop(1,cone+'00');
     g.beginPath();g.moveTo(0,0);g.arc(0,0,62,-2.4,-.74);g.closePath();g.fillStyle=grad;g.fill();g.restore();
   }
   for(let b of st?.supplies??[])if(b.mesh.visible&&onFloor(b)===level){
     const x=X(b.x),y=Z(b.z),s=Math.max(icon,.6);
     rect(x-5*s,y-1.35*s,10*s,2.7*s,green);rect(x-1.35*s,y-5*s,2.7*s,10*s,green);
   }
   let live=0;
   for(let b of bots)if(b.hp>0&&onFloor(b)===level){
     const opponent=pvp&&b.team!==pvp.team;
     if(opponent&&(!a.actions?.reveal||!a.hp))continue;
     if(!opponent)++live;
     const x=X(b.x),y=Z(b.z);circle(x,y,expanded?6*icon:4,'#08131f');circle(x,y,expanded?4.7*icon:3.1,pvp&&!opponent?tone:red);
     if(b.roof){
       const u=expanded?8*icon:6;
       path([[x,y-u-2],[x+u,y+u-2],[x-u,y+u-2],[x,y-u-2]],'#ffbe76',Math.max(1,1.8*icon));
     }
     if(pvp&&b.shield>0)circle(x,y,expanded?7.2*icon:5.7,white,1.1);
     if(!pvp&&b.flash>.01)circle(x,y,11*icon,red,1.6);
   }
   for(const b of a.allies||[])if(b.hp>0&&b!==a.follow&&onFloor(b)===level){
     const x=X(b.x),y=Z(b.z);
     circle(x,y,6*icon,'#061322');circle(x,y,4.6*icon,'#53f4fc');
     if(expanded&&!(full&&secondary))text(b.name,x,y-13,12,'#90f6ff','center',false,78);
   }
   if(here&&!(pvp?.spawnIn>0)){
     g.save();g.translate(X(p.x),Z(p.z));g.scale(Math.max(.7,icon),Math.max(.7,icon));g.rotate(p.angle+(a.actions?.turn||0));
     path([[0,-10],[7,8],[0,5],[-7,8]],'#071116');path([[0,-8],[5.7,6.7],[0,4],[-5.7,6.7]],pvp?white:accent);g.restore();
   }
   g.restore();
   if(expanded){
     const title=plan.title,y=header*.52;
     rect(0,0,w,header,here?(own?.fill??'#413328'):'#162a39');rect(0,0,3,header,here?tone:soft);
     text(level+'F',w<200?7:13,y,w<200?14:18,here?tone:white,'left',true);
     text(title,w<200?30:44,y,w<200?11:14);
     if(here&&w>=270)text('当前位置',w-65,y,12,tone,'right');
     else if(full&&here&&w>=222)text('当前',w-59,y,12,tone,'right');
     if(w>=200){circle(w-38,y,3.8,pvp?tone:live?red:green);text(live,w-17,y,16,white,'center',true)}
   }else{
     rect(0,0,31,22,'#08131fbc');text(level+'F',16,11,15,tone,'center',true);
     rect(w-25,0,25,22,'#08131fbc');text('N',w-13,11,15,white,'center',true);
     const q=a.actions;
     if(a.hp&&q&&(q.spin||q.reveal||q.evade)){
       let x=w/2-10*(q.spin+q.reveal+q.evade);
       const badge=(letter,color)=>{rect(x,2,18,18,'#07131fe8');text(letter,x+9,11,14,color,'center',true);x+=20};
       if(q.spin)badge('M',q.lock?green:accent);
       if(q.reveal)badge('B','#ff697a');
       if(q.evade)badge('N','#7ceaff');
     }
   }
   if(expanded)for(let i of [0,w])for(let j of [0,h])path([[i+(i?-10:10),j],[i,j],[i,j+(j?-10:10)]],here?tone:white,1.6);
   g.restore();
 }
 function scoreStrip(v,cx,y,k=1){
   g.save();g.translate(cx,y);g.scale(k,k);g.shadowBlur=0;
   outline(-183,0,366,53,6);g.clip();
   rect(-51,0,102,53,'#07131ef2');
   text(clock(Math.max(0,Math.ceil(v.remaining))),0,18,25,v.remaining<=30?red:white,'center',true);
   text('目标 '+v.goal,0,40,13,soft,'center');
   for(let i=0;i<2;i++){
     const d=i?1:-1,team=teams[i],score=v.scores[i],own=v.team===i;
     rect(d*53,0,d*130,53,team.fill+'ec');
     rect(d*53,50,d*130,3,'#00000045');
     rect(d*53,50,d*130*Math.min(1,score/v.goal),3,team.progress);
     text(score,d*83,25,35,team.color,'center',true);
     text(team.base,d*143,25,18,white,'center');
     if(own)path([[d*143,6],[d*137,0],[d*149,0]],team.color);
   }
   g.restore();
 }
 // Match the 3D scan layer to the animated head, including when a
 // player is on a ladder or leaning. Off-screen arrows are bearing only.
 const scanLabels=[];
 function scanMarks(a,camera){
   const v=a.pvp,cx=W/2,cy=H/2;
   anchor||=camera.position.clone();
   scanLabels.length=0;
   g.save();g.shadowBlur=3;g.shadowColor='#170810';
   for(const b of a.bots){
     if(b.hp<=0||!b.actor.scanHead)continue;
     anchor.setFromMatrixPosition(b.actor.scanHead.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
     const range=anchor.length(),focal=cy*camera.projectionMatrix.elements[5],inFront=anchor.z<-.04;
     const ally=v&&v.team===b.team,ink=ally&&a.actions?.reveal?'#5dedff':'#ff3750';
     const point=(v?ally?'队友':'对手':b.pattern?.name||'守卫')+'  '+Math.round(range)+' m';
     const k=focal/Math.max(.04,-anchor.z);
     const px=anchor.x*k,py=-anchor.y*k;
     if(!inFront||Math.abs(px)>cx-8||Math.abs(py)>cy-8){
       const angle=inFront?Math.atan2(py,px):Math.atan2(-anchor.y,anchor.x||.001);
       const dx=Math.cos(angle),dy=Math.sin(angle),r=Math.min((cx-29)/Math.abs(dx),(cy-28)/Math.abs(dy));
       g.save();g.translate(cx+dx*r,cy+dy*r);g.rotate(angle);
       path([[9,0],[-4,-8],[-1,0],[-4,8]],ink);path([[-7,-6],[-4,0],[-7,6]],ally?'#92eeff':white,2);g.restore();
       continue;
     }
     const x=cx+px,y=cy+py,gap=Math.max(12,Math.min(.26*k,cy*.42));
     const left=Math.max(6,Math.min(W-92,x-43));
     let top=Math.max(6,Math.min(H-38,y-gap-30));
     for(let j=0;j<8&&scanLabels.some(q=>Math.abs(q.x-left)<88&&Math.abs(q.y-top)<23);j++)
       top=top>=30?top-24:Math.min(H-26,y+gap+15);
     if(!v&&(scanLabels.some(q=>Math.abs(q.x-left)<88&&Math.abs(q.y-top)<23)||b.role&&b.showRole&&b.actor.root.visible))continue;
     scanLabels.push({x:left,y:top});
     g.shadowBlur=2;
     g.beginPath();g.moveTo(left+43,top+18);g.lineTo(x,y-gap+1);g.strokeStyle='#ff969d';g.lineWidth=1.25;g.stroke();
     rect(left,top,86,20,ally&&a.actions?.reveal?'#082d3cea':'#4d0615ea');rect(left,top,3,20,ally?'#8ae7ff':ink);
     text(point,left+44,top+10,13,ally?'#baf3ff':white,'center',79);
     path([[x-5,y-gap],[x+5,y-gap],[x,y-gap+6]],ink);
     if(k<32){
       const sy=y+k*.55;
       for(const sign of [-1,1])path([[x+sign*6,sy-7],[x+sign*9,sy-7],[x+sign*9,sy+7],[x+sign*6,sy+7]],ink,1.8);
     }
   }
   g.restore();
 }
 function scanWarning(v,y){
   if(!(v.warning>0)||v.spawnIn>0)return;
   const x=W/2-116;
   g.save();g.shadowBlur=0;
   rect(x,y,232,34,'#520c1de8');rect(x,y,4,34,'#ff4155');
   for(let j=0;j<2;j++)circle(x+24,y+17,5+j*5,'#ff7e83',1.4);
   circle(x+24,y+17,2,white);
   text('你已被扫描',x+45,y+17,16,white);text(countdown(v.warning),x+216,y+16.5,20,'#ffb3b3','right',true);
   rect(x,y+32,232*Math.min(1,v.warning/4),2,'#ff5366');
   g.restore();
 }
 function formMeter(a){
   const y=H-156,active=formTime(a);
   plate(29,y,214,35);
   for(const [x,form,id,label] of [[35,-1,'KeyO','缩小'],[141,1,'KeyP','巨化']]){
     const cd=formWait(a,form),on=a.form===form&&active>0;
     const color=on?(form<0?'#72ecff':'#ffbd7f'):cd||a.form?soft:green;
     plate(x,y+7,26,21,on?color:'#9ad9ea2e',3);
     text(key(id),x+13,y+18,15,on?'#071b21':white,'center',true,24);
     text(label,x+32,y+18,14,cd&&!on?soft:white);
     if(cd>0){
       text((on?active.toFixed(1):Math.ceil(cd))+'s',x+97,y+17,16,color,'right',true,33);
       rect(x,y+33,97*(on?active/formSkill.duration:1-cd/formSkill.cooldown),2,color);
     }else if(!a.form)circle(x+89,y+18,2.5,color);
   }
   rect(135,y+9,1,17,'#aaccde42');
 }
 function scanMeter(v,narrow){
   const active=v.reveal>0,charged=v.scans>0;
   const color=active?'#ff5466':charged?'#72f6e2':'#a4cbe0';
   const y=narrow?95:97,x=W-215;
   g.save();g.shadowBlur=0;
   plate(x,y,186,41);
   plate(x+7,y+9,31,22,color,3);
   text(key('KeyG'),x+22.5,y+20.5,17,'#071b21','center',true,28);
   text(active?'扫描中':charged?'扫描  ×'+v.scans:'扫描充能',x+42,y+20,15,active||charged?white:soft);
   text(active?countdown(v.reveal):(charged?'+1  ':'')+Math.ceil(v.chargeIn)+' s',x+174,y+20,18,color,'right',true);
   rect(x+5,y+39,176*Math.max(0,Math.min(1,active?v.reveal/4:1-v.chargeIn/30)),2,color);
   g.restore();
 }
 function connection(v,yy=147){
   const net=v.network;if(!net||!net.total)return;
   const lost=performance.now()*.001-v.received>.85;
   const ms=net.ms,poor=lost||ms>=190,mid=ms>=95;
   const color=poor?'#ff8662':mid?'#ffd47c':'#7ee5ce';
   const x=W-215;
   const label=lost?'等待同步':({relay:'中继',mixed:'混合',checking:'测速中'})[net.mode]||'直连';
   const showMax=v.id===v.host&&net.total>1;
   g.save();g.shadowBlur=0;plate(x,yy,186,26);
   for(let j=0;j<3;j++){
     rect(x+11+j*5,yy+19-(5+4*j),3,5+4*j,j<(poor?1:mid?2:3)?color:'#576270');
   }
   text(label,x+32,yy+13,13,soft);
   if(!lost&&ms!=null){
     if(showMax)text('最高',x+87,yy+13,12,soft);
     text(Math.max(1,ms)+' ms',x+174,yy+12,16,color,'right',true);
   }else if(!lost)text('测速中',x+174,yy+13,12,soft,'right');
   g.restore();
 }
 function matchHUD(v,mw,headScale){
   const team=teams[v.team],narrow=W<865;
   const size=Math.min(1,Math.max(.65,(W-460)/380));
   scoreStrip(v,Math.max(W/2,mw+46+189*size),24,size);
   const x=narrow?29:W-215,y=narrow?mw+70:28,w=narrow?mw:186;
   plate(x,y,w,61);
   text('我方  ·  '+team.name,x+12,y+17,14,team.color);
   if(v.bigHead)text('大头 ×'+Number(headScale.toFixed(2)),x+w-10,y+17,13,green,'right',false,w-75);
   else if(!narrow)text(team.base,x+w-13,y+17,14,soft,'right');
   const n=narrow?13:15;
   text('击杀',x+12,y+42,n,soft);text(v.kills,x+w*.46,y+41,21,white,'right',true);
   text('阵亡',x+w*.55,y+42,n,soft);text(v.deaths,x+w-10,y+41,21,white,'right',true);
   if(v.spawnIn<=0){scanMeter(v,narrow);connection(v)}
   scanWarning(v,narrow?85:137);
   if(v.shield>0&&v.spawnIn<=0){
     const y=H-193;
     plate(29,y,214,30);
     path([[49,y+6],[57,y+9],[56,y+19],[49,y+24],[42,y+19],[41,y+9],[49,y+6]],green,1.8);
     text('复活保护',67,y+15,15,green);text(countdown(v.shield),228,y+15,18,white,'right',true);
   }
 }
 function standings(v,index,x,y,w,h){
   const team=teams[index],own=index===v.team;
   const rows=v.players.filter(p=>p.team===index).sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths);
   const nameX=x+18,kx=x+w-90,dx=x+w-34,hx=kx-64,stop=v.bigHead?hx-8:kx;
   rect(x,y,w,h,'#0b1b2af5');rect(x,y,w,50,team.fill);rect(x,y,4,50,team.color);
   text(team.name+'  ·  '+team.base,nameX,y+25,18,team.color);
   text(own?'我方':'对方',nameX+119,y+26,14,white);text(v.scores[index],x+w-21,y+25,29,white,'right',true);
   text('玩家   '+rows.length+'/4',nameX,y+70,14,soft);
   if(v.bigHead)text('头部倍率',hx,y+70,14,green,'center');
   text('击杀',kx,y+70,14,soft,'center');text('阵亡',dx,y+70,14,soft,'center');
   if(!rows.length)text('等待玩家加入',x+w/2,y+h*.61,15,soft,'center');
   const rh=(h-91)/4;
   rows.forEach((player,j)=>{
     const me=player.id===v.id,top=y+86+rh*j,mid=top+rh/2;
     if(me){rect(x+5,top,w-10,rh-2,team.fill);rect(x+5,top,3,rh-2,team.color)}
     else rect(x+5,top,w-10,rh-2,j%2?'#112739':'#152d40');
     const offset=me?30:0;
     if(me){rect(nameX-3,mid-11,23,22,team.color);text('我',nameX+8.5,mid,14,'#091625','center')}
     // Bound each name independently so long names never overlap the stats.
     g.save();g.beginPath();g.rect(nameX+offset,top,stop-nameX-offset-28,rh);g.clip();
     const chars=Array.from(player.name||'匿名玩家');
     g.font='bold 16px "Microsoft YaHei",sans-serif';
     const fit=stop-nameX-offset-29;
     let label=chars.join('');
     while(chars.length&&g.measureText(label).width>fit){chars.pop();label=chars.join('')+'…'}
     text(label,nameX+offset,mid,16,me?team.color:white);g.restore();
     if(v.bigHead)text('×'+Number(player.headScale.toFixed(2)),hx,mid,17,green,'center',true,60);
     text(player.kills,kx,mid,20,white,'center',true);text(player.deaths,dx,mid,20,soft,'center',true);
   });
 }
 function matchMap(a){
   const v=a.pvp,{portrait,w:mapWidth,h}=matchMapSize(),w=portrait?mapWidth:1220;
   const k=Math.min(1.12,(W-(touch?2*touch.mapEdge/scale:32))/w,(H-24)/(h+139+(portrait?256:0)));
   rect(0,0,W,H,'#030d14e8');
   g.save();g.translate(W/2-w*k/2,H/2-(h+(portrait?256:0))*k/2+14*k);g.scale(k,k);
   text(v.bigHead?'大头模式':'团队对抗',0,-41,22,white);scoreStrip(v,w/2,-68);
   text(closeChart(),w,-41,15,soft,'right');
   floorPanels(a,0,0,mapWidth,h);
   for(let i=0;i<2;i++){
     if(portrait)standings(v,i,i*(w/2+5),h+10,w/2-5,246);
     else standings(v,i,mapWidth+12,i*(h/2+5),w-mapWidth-12,h/2-5);
   }
   const y=h+(portrait?256:0)+27;
   path([[w/2-57,y-8],[w/2-51,y+6],[w/2-57,y+3],[w/2-63,y+6]],white);
   text('自己',w/2-42,y,16,white);
   circle(w/2+24,y,5,teams[v.team].color);text('队友',w/2+39,y,16,white);
   g.restore();
 }
 // Fixed vector art is rasterised once. The actual world is drawn only once
 // per frame and can change magnification without stretching the interface.
 // Only the reticle and optical falloff are drawn here. The gold rim,
 // hinge, dark glass and rangefinder are actual foreground geometry.
 const scope=document.createElement('canvas'),lensCtx=scope.getContext('2d');
 function prepareScope(){
   const q=lensCtx,R=620;
   scope.width=scope.height=2*R;q.translate(R,R);q.scale(R/460,R/460);
   const edge=q.createRadialGradient(0,0,0,0,0,460);
   for(const [t,c] of [[0,'#8297c000'],[.62,'#57608208'],[.8,'#10172b27'],[.89,'#06091062'],[.955,'#04060acc'],[1,'#020409ff']])edge.addColorStop(t,c);
   q.beginPath();q.arc(0,0,460,0,TAU);q.fillStyle=edge;q.fill();
   for(let k=0;k<4;k++){
     q.shadowColor='#e1faffcc';q.shadowBlur=2;q.fillStyle='#080b12';
     q.fillRect(-1,6,2,254);q.fillRect(-2.7,260,5.4,195);
     for(let j=1;j<=8;j++){
       const w=j%4?4:10;
       q.fillRect(-w,j*29-.8,w*2,1.6);
     }
     q.rotate(PI/2);
   }
 }
 prepareScope();
 function arcGlass(a,R,lens){
   const span=R*43/32,h=R,k=h*9/32;
   const stops=[[-span+k,-h],[span-k,-h],[span,-h+k],[span,h-k],[span-k,h],[-span+k,h],[-span,h-k],[-span,-h+k]];
   const shape=()=>{g.moveTo(...stops[0]);for(let j=1;j<stops.length;j++)g.lineTo(...stops[j]);g.closePath()};
   // The housing moves with the shoulder. Keep the point of impact at the
   // screen centre when leaning and keep the readouts level.
   g.save();g.globalAlpha=lens.open;g.rotate(lens.roll||0);
   g.beginPath();g.rect(-W,-H,W*2,H*2);shape();g.fillStyle='#030b1d66';g.fill('evenodd');
   g.beginPath();shape();g.clip();
   const edge=g.createRadialGradient(0,0,.59*h,0,0,1.48*h);
   edge.addColorStop(0,'#12346700');edge.addColorStop(.75,'#00518a17');edge.addColorStop(1,'#0c254567');
   rect(-span,-h,span*2,h*2,edge);
   const cool=Math.min(1,Math.max(0,(a.cooldown||0)/a.weapons[3].delay));
   // A pulse runs along the rails as the bolt cycles. Leave the
   // interior of the optic and the aim point clear throughout.
   const recoil=Math.max(0,1-(1-cool)*6.8);
   if(recoil){
     const pulse=g.createLinearGradient(-span,0,span,0);
     pulse.addColorStop(0,'#4aafff');
     pulse.addColorStop(.14,'#198eff00');
     pulse.addColorStop(.86,'#198eff00');
     pulse.addColorStop(1,'#4aafff');
     g.globalAlpha=lens.open*recoil*.7;
     rect(-span,-h,span*2,h*2,pulse);
     g.beginPath();shape();g.strokeStyle='#b5ffff';g.lineWidth=6;g.stroke();
     g.globalAlpha=lens.open;
   }
   for(let i=0;i<4;i++){
     g.save();g.scale(i%2?1:-1,i<2?1:-1);
     g.lineWidth=1.8;g.strokeStyle='#84efffa3';g.beginPath();
     g.moveTo(span-k*1.64,h-5);g.lineTo(span-k-3,h-5);g.lineTo(span-5,h-k-3);g.lineTo(span-5,h-k*1.49);g.stroke();
     g.restore();
   }
   g.restore();
   g.save();g.globalAlpha=lens.open;
   // A thin interrupted crosshair leaves a clear opening on both sides.
   for(const s of [-1,1]){
     g.save();g.scale(s,1);
     rect(h*.15,-1.58,h*.82,3.16,'#c2f8ff74');
     rect(h*.15,-.85,h*.76,1.7,'#041121ec');rect(h*.76,-1.7,h*.21,3.4,'#041121eb');
     rect(h*.77,-.4,h*.18,.8,'#9ee8ffb8');
     for(let j=1;j<6;j++){
       const y=j%2?4:7;
       rect(h*(.17+j*.096),-y/2,1.15,y,'#001021');
     }
     for(let j=0;j<6;j++)rect(h*1.16-12,-h*.16+8*j,11,3,j+.5<6*(1-cool)?'#8afaffcc':'#01142d78');
     g.restore();
   }
   rect(-1.5,h*.073,3,.51*h,'#d5f9ff6a');
   rect(-.73,h*.073,1.46,.51*h,'#061420f5');
   for(let j=1;j<=4;j++){const w=j%2?4:8;rect(-w,h*(.074+j*.096),2*w,1.35,'#0b1729')}
   if(lens.open>.85){
     const y=.76*h;
     plate(-81,y-13,162,26,'#061726d4',3);
     text(a.scopePower+'×',-43,y,16,'#b5fbff','center',true);
     rect(-7,y-6,1,12,'#4e93a7');
     text(a.beam?.hit?a.beam.range.toFixed(1)+' M':'— M',36,y,16,'#b5fbff','center',true,72);
   }
   g.restore();
 }
 function drawScope(a){
   const lens=a.opticView;
   if(!lens)return;
   const cx=W/2,cy=H/2,t=lens.open,R=lens.radius*H;
   g.save();g.translate(cx,cy);
   if(t>.001&&lens.arc)arcGlass(a,R,lens);
   else if(t>.001){
     g.globalAlpha=t;
     // Dim the periphery without covering the lens cap or side targets.
     g.fillStyle='#0307146e';g.beginPath();g.rect(-cx,-cy,W,H);g.moveTo(R*1.16,0);g.arc(0,0,R*1.16,0,TAU);g.fill('evenodd');
     g.drawImage(scope,-R,-R,2*R,2*R);
     if(t>.88){
       const y=-.735*R,w=Math.min(222,.80*R);
       plate(-w*.5,y-16,w,32,'#100e0def',4);
       text(a.scopePower+'×',-w*.23,y,18,'#ffcd7c','center',true);
       rect(0,y-7,1,14,'#846038');
       text(a.beam?.hit?a.beam.range.toFixed(1)+' M':'— M',w*.23,y,18,'#ffab75','center',true,w*.42);
     }
   }
   const beam=a.beam;
   if(beam){
     // The beam originates at the projected diode, or at the edge of
     // the visible glass when the gun is shouldered. No wall markers.
     const x=lens.u*W*(1-t)+R*.385*t,y=lens.v*H*(1-t)+R*.863*t;
     const u=beam.u*W,v=beam.v*H,spot=beam.hit||a.ads>.85;
     const strength=(.64+.36*a.ads)*lens.beamAlpha;
     g.globalAlpha=strength;
     if(Math.hypot(x-u,y-v)>2&&(!lens.arc||t<.99)){
       const line=g.createLinearGradient(x,y,u,v);
       if(lens.arc){
         line.addColorStop(0,'#62f9ff66');line.addColorStop(.37,'#339affae');line.addColorStop(1,spot?'#a4fdfff4':'#a4fdff00');
       }else{
         line.addColorStop(0,t>.80?'#a778f000':'#e8c5ffbc');
         line.addColorStop(.24,'#9c63f3aa');if(spot)line.addColorStop(.94,'#bf83ffdb');
         line.addColorStop(1,spot?'#efbdfffa':'#efbdff00');
       }
       if(lens.arc)g.globalAlpha*=1-t;
       g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
       if(spot){g.strokeStyle=lens.arc?'#1b96ef4d':t>.8?'#8635f42d':'#6f23e34f';g.lineWidth=3.8;g.stroke()}
       g.strokeStyle=line;g.lineWidth=1.75-.42*t;g.stroke();
     }
     g.save();g.translate(u,v);
     if(lens.arc&&spot){
       g.globalAlpha=Math.max(strength,t);
       const r=t>.65?2.18:2.4;
       circle(0,0,r*3.9,t>.65?'#ff40482d':'#46deff44');
       circle(0,0,r*1.53,'#041022cc');circle(0,0,r,t>.65?'#ff4453':'#40eaff');circle(0,0,r*.39,'#fff');
     }else if(beam.hit){
       const size=1.65+1.08*a.ads+.6*Math.max(0,1-beam.range/12);
       circle(0,0,size*4.5,'#9345ff18');circle(0,0,size*2.5,'#a23aff3b');
       circle(0,0,size*1.42,'#6726b6');circle(0,0,size,'#de82ff');
       circle(0,0,size*.49,'#fff8ff');
     }else if(spot)circle(0,0,1.45,'#f8eaff');
     g.restore();
   }
   if(a.zoomTip>0&&a.reload<0&&!a.swapT&&t<=.88){
     g.globalAlpha=Math.min(1,a.zoomTip*5);
     const label=a.zoom===1.25?'战术据枪  ·  1.25×':'瞄具倍率  ·  '+a.zoom+'×';
     const y=-H*.216;
     plate(-87,y-16,174,32,'#05101cda',5);
     text(label,0,y,15,white,'center');
   }
   g.restore();
 }
 // Small in-world tells are visible only in the current line of sight.
 let anchor;
 function squadMarks(a,camera){
   anchor||=camera.position.clone();
   const pos=camera.position,ink='#68f4ff';
   for(const b of a.allies){
     if(!b.hp||b===a.follow||!b.actor.root.visible||!b.actor.scanHead)continue;
     anchor.setFromMatrixPosition(b.actor.scanHead.matrixWorld);
     const dx=anchor.x-pos.x,dy=anchor.y-pos.y,dz=anchor.z-pos.z,d=Math.hypot(dx,dy,dz);
     anchor.y+=.32*(b.size||1);anchor.project(camera);
     if(d<.55||anchor.z>=1||anchor.z<0||Math.abs(anchor.x)>.95||Math.abs(anchor.y)>.92)continue;
     if(L.trace(pos.x,pos.y,pos.z,dx/d,dy/d,dz/d,d)<d-.04)continue;
     const x=Math.round((1+anchor.x)*W*.5),y=Math.round((1-anchor.y)*H*.5);
     const w=Math.min(112,Math.max(48,14*Array.from(b.name).length+14));
     if(Math.abs(x-W*.5)<w*.5+10&&Math.abs(y-H*.5)<37)continue;
     rect(x-w/2,y-29,w,20,'#05252fce');
     text(b.name,x,y-19,13,'#c3fbff','center',false,w-10);
     rect(x-w/2,y-9,w,2,'#081825');rect(x-w/2,y-9,w*b.hp/healthLimit(b,a.baseHp),2,ink);
     path([[x-5,y-6],[x+5,y-6],[x,y]],ink);
   }
 }
 function warnings(a,camera){
   anchor||=camera.position.clone();
   let count=0,lastX=-200,lastY=-200;
   const pos=camera.position;
   for(const b of a.bots){
     if(!b.showRole||b.hp<=0||!b.actor.root.visible)continue;
     const lift=.42*(b.low||0),size=b.size||1;
     anchor.set(b.x,b.y+(1.885-lift)*size,b.z).project(camera);
     if(anchor.z>=1||anchor.z<0||Math.abs(anchor.x)>.915||Math.abs(anchor.y)>.9)continue;
     const x=Math.round((1+anchor.x)*W*.5),y=Math.round((1-anchor.y)*H*.5)-22;
     if(y<56||y>H-112||Math.abs(x-lastX)<164&&Math.abs(y-lastY)<39)continue;
     const dx=b.x-pos.x,dy=b.y+(1.54-lift)*size-pos.y,dz=b.z-pos.z,d=Math.hypot(dx,dy,dz);
     if(L.trace(pos.x,pos.y,pos.z,dx/d,dy/d,dz/d,d)<d-.04)continue;
     const spec=b.pattern,wind=b.stage==='wind',active=b.stage==='act',rest=b.stage==='rest';
     const shield=b.role==='shield',down=shield&&b.reset>0;
     const title=b.stage==='roll'?'翻滚':wind?spec.cue:active?spec.act:down?'破盾':shield?spec.ready:rest?spec.recover:spec.ready;
     const color=wind||active?'#ff7143':down?'#ffd194':spec.color;
     const fraction=wind?b.progress:active?1-b.progress:down?1-b.reset/5.45:shield?b.field/spec.capacity:rest?b.progress:b.hp/b.maxHp;
     const w=shield?142:152;
     g.save();g.translate(x,y);g.globalAlpha=active||wind?1:.93;
     rect(-w/2,-13,w,26,'#09161ee0');
     rect(-w/2,-13,3,26,spec.color);
     if(active)rect(w/2-41,-13,41,26,'#a92e11');
     text(spec.name,-w/2+10,.25,14,white);
     const barrier=shield&&!down;
     if(barrier)path([[-17,-6],[-11,-8],[-5,-6],[-6,2],[-11,7],[-16,2],[-17,-6]],spec.color,1.3);
     else{rect(-21,-1,10,3,spec.color);rect(-17.5,-4.5,3,10,spec.color)}
     text(Math.ceil(barrier?b.field:b.hp),barrier?-1:-7,0,17,white,'left',true);
     text(title,w/2-8,.25,14,active?white:color,'right');
     rect(-w/2,12,w,2,'#0a151c');rect(-w/2,12,w*Math.max(0,fraction),2,color);
     path([[-4,17],[4,17],[0,21]],color);
     g.restore();
     lastX=x;lastY=y;
     if(++count===2)break;
   }
 }
 function drawShieldHit(a){
   const pane=a.visor,broken=a.brokeGuard,c=pane?'#ff9a42':'#64e0ff';
   const span=broken?.48:pane?.38:.30;
   const pulse=Math.max(0,1-(span-a.deflect)/.09);
   const r=13+4*pulse;
   g.save();g.globalAlpha=Math.min(1,a.deflect*10);
   g.lineCap='round';g.lineJoin='round';g.shadowBlur=0;
   // Keep the centre clear and reserve the X for a kill or a real head hit.
   if(!a.fatal&&a.headMark<=0){
     const edge=pane?[[-8,8-r-5],[0,-r-5],[8,8-r-5]]:[[r-8,-r],[r,-r],[r,8-r]];
     for(let i=0;i<4;i++){
       path(edge,'#06101be6',5);path(edge,c,2.65);
       g.rotate(PI/2);
     }
   }
   const label=(pane?'观察窗 ×'+(a.hard?mission.hardPatterns:mission.patterns).shield.visor:'盾面')+(broken?' · 破盾':'');
   const w=(pane?(a.hard?65:60):36)+(broken?24:0);
   g.translate(0,(a.headMark>0?-1:1)*(41+2*pulse));
   path([[-w+4,-12],[w+4,-12],[w-4,12],[-w-4,12]],'#07131dec');
   path([[-w+4,-12],[-w+7,-12],[-w-1,12],[-w-4,12]],c);
   g.save();g.translate(13-w,0);
   if(broken)path([[-6,-5],[0,-7],[-2,-1],[2,-1],[-1,6],[-5,3],[-6,-5],[0,-7],[6,-5],[5,3],[2,5]],c,1.65);
   else if(pane)path([[0,-6],[6,0],[0,6],[-6,0],[0,-6]],c,2);
   else path([[-6,-5],[0,-7],[6,-5],[5,3],[0,7],[-5,3],[-6,-5]],c,1.8);
   g.restore();
   text(label,10,0,15,pane?'#ffbe75':'#91edff','center',false,2*w-32);
   g.restore();
 }
 function burnEdges(t,remaining){
   const heat=1-(remaining>0?.83*(1-remaining/2):0);
   const y=H*(.79+.013*Math.sin(t*8));
   const fire=g.createLinearGradient(0,y,0,H);
   fire.addColorStop(0,'#ff541200');fire.addColorStop(.72,'#fa450539');fire.addColorStop(1,'#ff7b14b0');
   g.save();g.globalAlpha=heat;rect(0,y,W,H-y,fire);
   for(let j=0;j<48;j++){
     const age=(t*(.69+.21*Math.sin(j*37))+j*.619)%1;
     const x=(j*.3731%1)*W+25*age*Math.sin(3*t+j),h=(.13+.08*Math.sin(j*78))*H;
     g.globalAlpha=(1-age)*heat;
     rect(x,H-age*h,1.3+(j%3),3+(j%5),j%3?'#ffad3c':'#fff3b0');
   }
   g.restore();
 }
 // One ribbon per confirmed shell. Two targets get two world effects,
 // but the medals and the total always read as a single, short animation.
 function turbineMedal(a){
   const {age:t,bonus,chain,count}=a.award;
   const clamp=x=>Math.min(1,Math.max(0,x));
   const fade=clamp((1.65-t)*3.6);
   const left=W/2,warning=a.pvp?.warning>0;
   const small=touch?.83:Math.max(.68,Math.min(1.13,H/750));
   const top=touch?Math.max(touch.statusBottom(a.pvp,a.feed>0)/scale+(warning?48:6)+38*small,H*.18)
     :a.pvp?(W<865?128:172)+(warning?48:0):Math.max(109,H*.179);
   const title=bonus[0]||'消灭';
   function label(s,x,y,size,col,center=false){
     g.fillStyle=col;g.textAlign=center?'center':'left';g.textBaseline='middle';
     g.font='bold '+size+'px "Microsoft YaHei",sans-serif';
     g.lineJoin='round';g.lineWidth=2.8;g.strokeStyle='#211708b5';
     g.strokeText(s,x,y);g.fillText(s,x,y);
   }
   function glint(x,y,w,h,amount){
     g.save();g.globalAlpha*=amount;g.translate(x,y);g.scale(w,h);
     const r=g.createRadialGradient(0,0,0,0,0,1);
     r.addColorStop(0,'#fffff5');r.addColorStop(.23,'#ffdc72ac');r.addColorStop(1,'#ff8a0900');
     rect(-1,-1,2,2,r);g.restore();
   }
   function medal(x,k,name){
     g.save();g.translate(x,0);g.scale(k,k);
     const gold=g.createLinearGradient(-14,-34,8,34);
     for(const [at,c] of [[0,'#fff8c9'],[.29,'#e6b459'],[.48,'#fff5c8'],[.53,'#ab6924'],[.81,'#edbd6e'],[1,'#92551e']])gold.addColorStop(at,c);
     const shield=[[0,-32],[28,-28],[33,-17],[30,12],[21,22],[0,34],[-21,22],[-30,12],[-33,-17],[-28,-28]];
     for(let s=-1;s<=1;s+=2){
       g.save();g.scale(s,1);
       path([[22,-13],[51,-22],[47,-7],[42,-3],[41,4],[28,15],[20,10]],'#131316');
       path([[25,-10],[49,-19],[44,-9],[25,0]],gold);
       path([[25,3],[43,-5],[39,3],[25,11]],'#c98f43');
       g.restore();
     }
     g.save();g.scale(1.08,1.08);path(shield,'#110f13');g.restore();
     path(shield,gold);
     g.save();g.scale(.91,.9);path(shield,'#241d1d');g.restore();
     path([[-27,-22],[0,-26],[26,-22],[25,-7],[-25,8]],'#594538');
     path([[-21,12],[0,23],[21,12],[15,19],[0,27],[-15,19]],'#a46e37');
     if(name==='一枪秒了'){
       g.save();g.rotate(-.46);
       path([[-23,-4],[-3,-4],[-3,-8],[14,-8],[22,0],[14,8],[-3,8],[-3,4],[-23,4],[-12,0]],gold);
       rect(-7,-8,2.6,16,'#ffdb86');rect(10,-6,2,12,'#884d18');
       rect(-20,-8,9,1.5,'#ffe9a1');rect(-20,7,9,1.5,'#ffe9a1');g.restore();
     }else if(chain>1&&name===title){
       text('×'+chain,0,-2,31,'#ffe9a3','center',true,42);
     }else{
       circle(0,-1,16.5,'#ffe8a9',2.4);
       for(let j=0;j<4;j++){
         g.save();g.translate(0,-1);g.rotate(j*PI/2);rect(-1.15,12,2.3,11,'#fff7cd');g.restore();
       }
       circle(0,-6,4.6,'#ffe29d');path([[-8,8],[-6,0],[0,-2],[6,0],[8,8]],gold);
     }
     g.restore();
   }
   g.save();g.shadowBlur=0;g.globalAlpha=fade;
   g.translate(left,top);g.scale(small,small);
   const flash=clamp(1-t/.27),pop=1+.25*flash-.22*Math.sin(PI*clamp(t/.132));
   glint(0,0,103,57,.23+.61*flash);
   for(let j=1;j<bonus.length;j++){
     const f=clamp((t-.11*j)/.14);
     if(f>0)medal(f*(29+40*j),f*.54,bonus[j]);
   }
   medal(0,pop,title);
   glint(0,0,125,6,flash);glint(0,-1,31,31,flash);
   glint(-35+70*clamp(t/.49),-25,21,6,clamp(1-t/.67));
   label(title,0,51,17,'#fff2c5',true);g.restore();
   g.save();g.shadowBlur=0;g.globalAlpha=fade;
   g.translate(left+Math.min(W*.121,H*.177),H*.409);g.scale(small,small);
   g.translate(-18*flash,-9*t);
   glint(46,0,117,24,.09+.73*flash);
   label('+'+count,0,0,28,'#ffea82');
   label(a.pvp?'我方得分':'消灭',53,0,19,'#ffe985');
   for(let i=0;i<bonus.length;i++){
     const f=clamp((t-.052*(i+1))/.118);
     g.globalAlpha=f*fade;
     label(bonus[i],53+14*(1-f),23*(i+1),17,'#ffdb62');
   }
   g.restore();
 }
 function finishBadge(a){
   const {age:t,head,chain,kind}=a.skinMark,cold=kind==='frost',warning=a.pvp?.warning>0;
   const scope=a.skinMark.scoped;
   const top=touch?touch.statusBottom(a.pvp,false)/scale+(warning?45:0)+23:a.pvp?(W<865?106:143)+(warning?46:0):93;
   // While looking through the scope, keep the award outside its middle.
   const x=scope?W/2+Math.min(W*.30,H*.56):W/2;
   const y=scope?Math.max(top,H*.23):Math.max(top,H*.15);
   const c=cold?'#66fff2':'#82c3ff',glint=cold?'#e6ffff':'#e5f2ff',shadow=cold?'#155367':'#233b8c';
   const s=(touch?.88:1)*(1+.18*Math.sin(Math.min(1,t/.21)*PI));
   const label=(chain>1?chain+' 连杀':head?'精准消灭':'消灭')+'  +1';
   g.save();g.globalAlpha=Math.min(1,(1.32-t)*3.2);
   g.translate(x,y);g.scale(s,s);
   path([[-82,-15],[97,-15],[87,15],[-84,15]],'#061426e6');
   path([[-80,-15],[-75,-15],[-82,15],[-87,15]],c);
   rect(-75,13,157*(1-t/1.32),1.5,c);
   g.save();g.translate(-49,0);
   for(let i=0;i<6;i++){
     g.rotate(PI/3);
     path([[0,-25],[22,-12.5],[0,0]],i%2?c:glint);
     path([[0,-22],[19,-11],[0,0]],i%2?shadow:'#102844');
   }
   if(cold){
     for(let j=0;j<6;j++){
       g.rotate(PI/3);
       path([[0,0],[-2,-8],[0,-17],[2,-8]],glint);
       path([[0,-7],[-6,-11],[-2,-5],[0,-3],[2,-5],[6,-11]],c);
     }
   }else path([[1,-15],[11,-15],[2,-3],[9,-3],[-7,16],[-3,3],[-11,3]],glint);
   g.restore();text(label,30,-.2,17,glint,'center',false,98);
   g.restore();
 }
 function draw(a,camera){
   const {p,t,hp,kills,bots,zone,ads,reload,slot,weapons}=a;
   const gun=weapons[slot],z=L.zones[zone],cx=W/2,cy=H/2,clear=kills===bots.length,v=a.pvp;
   g.clearRect(0,0,W,H);
   const here=arena?z.name:p.climb?.rail?'黑室 · 检修梯':p.climb?'浮力 · 黄梯':zone===2&&p.z> -20?'浮力 · 连廊':z.name;
   if(touch)touch.update(a,zone===9?'黑室一楼':here,onFloor(p));
   if(v&&a.bigMap){matchMap(a);scanWarning(v,H-42);return}
   if(!arena&&a.bigMap){missionMap(a,here);return}
   g.save();
   if(camera&&a.party&&!a.bigMap)squadMarks(a,camera);
   if(camera&&!v&&hp>0&&!a.bigMap)warnings(a,camera);
   if(camera&&(v?.reveal>0||a.actions?.reveal)&&hp>0&&!a.bigMap)scanMarks(a,camera);
   if(gun.optic&&!a.bigMap&&a.hp>0)drawScope(a);
   if(hp>0&&a.burn)burnEdges(t,a.douse);
   g.shadowBlur=0;g.shadowColor='#08131ccc';
   const compact=W<915;
   const mw=compact?122:165;
   if(touch){
     if(!a.bigMap){
       // The radar is an editable touch target. Draw at its cached position
       // in HUD space without measuring the document on every animation frame.
       const b=touch.mapBox;
       if(b.alpha>0){
         g.save();g.globalAlpha=b.alpha;
         g.translate(b.left/scale,b.top/scale);g.scale(b.width/scale/146,b.width/scale/146);
         outline(0,0,146,146,9);g.clip();map(a,0,0,146,146,false);g.restore();
       }
       if(v)scanWarning(v,touch.statusBottom(v,a.feed>0)/scale+6);
     }
   }else{
   g.save();outline(29,28,mw,mw+36,6);g.clip();
   map(a,29,28,mw,mw,false);
   const zoneText=zone===9?'黑室一楼':!compact?here:!arena&&zone===4?poolLabel:here.split(' · ').pop();
   const chartKey=key('Tab').toUpperCase(),kw=chartKey.length<=3?33:compact?41:51;
   rect(29,28+mw,mw,36,'#071824e8');
   circle(40,46+mw,3,z.tone);
   text(zoneText,49,46+mw,compact?14:15,white,'left',false,mw-kw-33);
   plate(21+mw-kw,36+mw,kw,20,'#c5e4f621',3);
   text(chartKey,21+mw-kw*.5,46+mw,14,soft,'center',true,kw-5);
   g.restore();
   }
   if(v){
     if(!touch)matchHUD(v,mw,a.headScale);
     if(v.spawnIn>0){
       const team=teams[v.team];
       g.shadowBlur=0;rect(0,0,W,H,'#06112068');rect(cx-149,cy-52,298,104,'#04111deb');rect(cx-149,cy-52,298,3,team.color);
       text('复活倒计时',cx-119,cy-13,20,white);
       text(countdown(v.spawnIn),cx+119,cy-13,34,team.color,'right',true);
       text((arena?team.base:v.team?'浮力一楼':'黑室一楼')+'  ·  '+(v.bigHead?'大头 ×'+Number(a.headScale.toFixed(2)):team.name+'出生点'),cx,cy+24,15,soft,'center');
       g.restore();return;
     }
   }else if(!touch){
     const color=clear?green:accent;
     plate(W-242,28,214,74);
     text(clear?'守卫已清除':a.party?'困难合作':a.hard?'困难清剿':'清除守卫',W-227,50,15,clear?green:white);
     text(clock(a.missionTime??t),W-227,74,20,soft,'left',true);
     text(String(kills).padStart(2,'0'),W-88,60,36,color,'right',true);
     text('/ '+String(bots.length).padStart(2,'0'),W-43,64,20,soft,'right',true);
     rect(W-227,90,184,3,'#c9e0ec3d');
     if(kills)rect(W-227,90,184*kills/bots.length,3,color);
   }
   if(a.party&&!a.bigMap){
     if(!touch){
       for(const [i,b] of a.allies.entries()){
         const y=108+i*27;
         rect(W-242,y,214,25,'#06131ccb');
         rect(W-242,y,3,25,b.hp?'#66e9ed':soft);
         text(b.name,W-230,y+12,13,b.hp?'#acfbff':soft,'left',false,120);
         text(b.hp?b.hp+' HP':'观战',W-39,y+12,13,b.hp?white:soft,'right');
       }
       connection(a.party,108+a.allies.length*27);
     }
     if(!hp){
       rect(cx-132,H*.74,264,38,'#05151feb');
       text(a.follow?'已阵亡　·　观战 '+a.follow.name:'小队全员阵亡',cx,H*.74+19,16,'#9deefa','center',false,242);
       g.restore();return;
     }
   }
   if(!touch&&!compact&&!a.bigMap&&!(gun.optic&&ads>.5)){
     g.save();if(v)g.translate(0,64);
     const degrees=((p.angle*180/PI)%360+360)%360;
     let labels=['N','NE','E','SE','S','SW','W','NW'];
     const grad=g.createLinearGradient(cx-246,0,cx+246,0);grad.addColorStop(0,'#0a172100');grad.addColorStop(.5,'#0a1721ae');grad.addColorStop(1,'#0a172100');rect(cx-246,19,492,42,grad);
     for(let i=Math.ceil((degrees-60)/5)*5;i<=degrees+60;i+=5){
       let x=cx+(i-degrees)*3.68,n=(i+360)%360;
       g.globalAlpha=Math.min(1,Math.max(0,(60-Math.abs(i-degrees))/16));
       if(n%45===0)text(labels[n/45],x,33,18,white,'center',true);
       else if(n%15===0)text(n,x,33,13,soft,'center',true);
       rect(x-.68,53-(n%15?5:10),1.4,n%15?5:10,white);
     }
     g.globalAlpha=1;path([[cx,50],[cx-5,59],[cx+5,59]],accent);
     g.restore();
   }
   g.shadowBlur=0;
   if(!touch){
   formMeter(a);
   const maxHp=a.maxHp||100,health=Math.max(0,Math.min(1,hp/maxHp)),life=health<.35?red:white;
   plate(29,H-114,214,86);
   const cross=health<.35?red:green;
   rect(44,H-84,20,7,cross);rect(50.5,H-90.5,7,20,cross);
   text(Math.ceil(hp),76,H-81,hp>=10000?29:hp>=1000?37:43,life,'left',true,89);
   if(v||a.hard||a.form===1)text('/ '+maxHp,228,H-77,21,soft,'right',true,61);
   else text('HP',146,H-76,17,soft,'left',true);
   if(p.slide||p.prone||p.low>.6){
     const posture=p.slide?'滑铲':p.prone?'卧倒':'蹲伏';
     if(v||a.hard||a.form===1){
       const top=H-(v?.shield>0?229:191);
       plate(29,top,62,28);text(posture,60,top+14,14,soft,'center');
     }else text(posture,228,H-79,14,soft,'right');
   }
   rect(44,H-51,184,8,'#c8e1ee38');rect(44,H-51,184*health,8,life);
   for(let j=1;j<5;j++)rect(44+36.8*j,H-51,2,8,'#0a1820');
   g.save();g.translate(W-242,H-135);
   plate(0,0,214,107);
   if(gun.melee){
     text('折光刀',16,20,18,white);
     text('近战',199,20,14,soft,'right');
     g.save();g.translate(104,56);g.rotate(-.08);
     const strip=g.createLinearGradient(-88,0,78,0);
     strip.addColorStop(0,'#50edff');strip.addColorStop(.48,'#bf9cff');strip.addColorStop(.68,'#e9c3ec');strip.addColorStop(1,'#4bb9ef');
     path([[-84,0],[-55,-8],[-11,-7],[14,-4],[19,-3],[21,5],[-44,6]],strip);
     path([[-68,0],[-11,-4],[13,0],[-13,2]],'#212e56');
     path([[20,-6],[76,-6],[84,1],[78,7],[23,6]],'#4385ae');
     for(let i=0;i<5;i++)rect(34+i*8,-4,4,8,'#152641');
     circle(22,0,13,'#0c1e35');circle(22,0,12,'#e6c58a',2);circle(22,0,8,'#6aebfe',1.7);circle(22,0,4,'#bf9cff');
     g.restore();
     rect(15,90,184,5,'#29363ee8');rect(15,90,184*(1-a.cooldown/gun.delay),5,a.cooldown>0?accent:'#76e6f5');
   }else{
     text(gun.name,15,19,24,white,'left',true);
     if(gun.optic){
       text(a.zoom+'×',82,20,19,a.finish?'#8eefff':'#ffbf65','left',true);
       text(a.zoom===1.25?'战术据枪':a.finish?'动能弧光':'单点',199,20,15,white,'right');
       plate(0,-38,214,30);
       text(key('KeyV')+' 变倍   /   '+key('KeyC')+(a.zoom===1.25?' 返回 '+a.scopePower+'×':' 战术据枪'),107,-23,14,soft,'center',false,190);
     }else if(gun.pump){
       text(gun.finish,122,20,14,'#ffda83','center',false,58);
       text('泵动',199,20,15,white,'right');
     }else{
       text(slot?'备用':a.finish?'冰霜':'红点',70,20,14,a.finish?'#95fdff':soft);
       plate(109,9,34,21,'#bce0f51c',3);
       text(key('KeyC'),126,20,16,soft,'center',true,31);
       text(gun.auto?'全自动':'单点',199,20,15,gun.auto?accent:white,'right');
     }
     const warn=gun.mag<=(gun.optic||gun.pump?1:4)?accent:white;
     text(('0'+gun.mag).slice(-2),113,61,49,warn,'right',true);
     text('/  '+String(gun.stock).padStart(2,'0'),130,63,26,soft,'left',true);
     for(let i=0;i<gun.cap;i++)rect(15+i*184/gun.cap,90,184/gun.cap-2.2,6,i<gun.mag?warn:'#29363ee8');
     if((gun.optic||gun.pump)&&a.cooldown>0&&reload<0){
       rect(15,102,182,2,'#20303e');rect(15,102,182*(1-a.cooldown/gun.delay),2,accent);
     }
   }
   g.restore();
   }
   if(hp>0&&a.rushEnd>t&&!a.complete&&!a.bigMap){
     const left=a.rushEnd-t,back=a.rushShells;
     const w=back?208:148,amber='#ffcd68';
     const y=touch?cy+H*(a.burn||p.climb||p.ride||a.mantleHint ? .07 : .136):H-(gun.optic?198:158);
     g.save();g.translate(touch?cx:W-135,y);
     if(touch)g.scale(.86,.86);
     g.globalAlpha=Math.min(1,left*7);
     plate(-w/2,-15,w,30,'#081622ed',4);
     const x=12-w/2;
     for(let i=0;i<2;i++){
       const u=x+i*6;
       path([[u,-6],[u+3.7,-6],[u+8,0],[u+3.7,6],[u,6],[u+4.3,0]],amber);
     }
     text('游击 +'+rushPercent,x+21,0,14,amber);
     if(back)text('补弹 +'+back,x+99,0,14,'#a9ffe6');
     text((Math.ceil(left*10)/10).toFixed(1)+'s',w/2-10,0,17,white,'right',true);
     rect(-w/2,13,w*left/guerrilla.duration,2,amber);
     g.restore();
   }
   if(a.feed>0&&!touch){
     const y=v?197:126;
     g.globalAlpha=Math.min(1,a.feed*2);
     g.font='bold 15px "Microsoft YaHei",sans-serif';
     const w=Math.min(W-60,g.measureText(a.feedText).width+28);
     plate(W-28-w,y-16,w,32);
     text(a.feedText,W-42,y,15,white,'right',false,w-28);g.globalAlpha=1;
   }
   const ladder=p.climb?.rail||L.east.machine?.near(p)||L.lab.ladder,climb=p.climb||p.ride,ladderDir=p.climb?.dir||ladder.near(p),ropeDir=p.ride?.dir||E.nearRope(p);
   const gate=E.north?.staffGate,card=L.devices?.near(p.x,p.y,p.z),exit=gate&&!gate.unlocked&&gate.doors[1];
   if(hp>0&&a.burn){
     const y=cy+H*.148,k=a.douse,w=k?232:282,edge=cx-w/2;
     rect(edge,y-20,w,40,'#1e1010ed');rect(edge,y-20,3,40,'#ff6b30');
     text('灼烧 −'+mission.burnDamage(a.hard)+'/秒',edge+15,y,16,'#ffab69','left',false,89);
     if(k){
       text('扑火中',cx+3,y,15,white);text(countdown(k),cx+w/2-13,y,17,'#ffda95','right',true);
       rect(edge,y+18,w,3,'#754330');rect(edge,y+18,w*(1-k/2),3,'#ffbe6b');
     }else{
       rect(edge+109,y-11,34,22,white);text(key('KeyF'),edge+126,y+.3,17,'#171416','center',true,31);
       text('扑灭火焰  ·  2 秒',edge+149,y,15,white);
     }
   }else if(hp>0&&p.mantle){
     const y=cy+H*.25,t=p.mantle.t;
     rect(cx-47,y,94,3,'#091721aa');rect(cx-47,y,94*t,3,accent);
   }else if(hp>0&&(card||exit&&p.z>=exit.z&&p.z<exit.z+3.8&&Math.abs(p.x-exit.x)<3.4&&Math.abs(p.y-exit.sill)<1.1)){
     const y=cy+H*.2,w=card?Math.min(324,W-16):264,left=cx-w/2,ink='#ffd16b';
     const use=card&&(card===E.coast?.drawbridge?'放下吊桥':card===gate?'开启黄管通道':'开门');
     rect(left,y-20,w,40,'#061420eb');rect(left,y-20,3,40,ink);
     if(card&&!touch){
       rect(left+12,y-11,44,22,ink);text(key('KeyF'),left+34,y+.3,17,'#101d28','center',true,40);
       text(card.card+'  ·  刷卡'+use,left+70,y,16,white,'left',false,w-78);
     }else text(card?card.card+'  ·  点「刷卡」'+use:'黄管未开放，请在二员小屋内刷卡',cx,y,16,white,'center',false,w-16);
   }else if(hp>0&&(ladderDir||ropeDir)){
     const y=cy+H*.2,w=climb?246:218,left=cx-w/2,up=(ladderDir||ropeDir)>0;
     const crossing=ropeDir&&p.z< -60&&E.north?.lineAt(p.z);
     const harbor=p.ride?.harbor||ropeDir&&p.z>65;
     const destination=harbor?(up?'前往码头':'前往发射区'):crossing?.river?(up?'前往中控楼':'前往核心区'):
       crossing?(up?'前往中控二楼':'前往中控桥'):'';
     const gold='#ffd16b',caption=destination?'滑索   '+destination:ropeDir?(up?'滑索   上行至蓝室二楼':'滑索   下行至蓝室一楼'):
       ladder.side?(up?'检修梯   上行至机顶':'检修梯   下行至底座'):(up?'爬梯   上行至总裁室连廊':'爬梯   下行至浮力实验池');
     rect(left,y-20,w,40,'#061420eb');rect(left,y-20,3,40,gold);
     const keyX=climb?left+w-61:left+25;
     rect(keyX-16,y-11,32,22,gold);text(key('KeyF'),keyX,y+.3,17,'#101d28','center',true,29);
     if(climb){
       text(destination||(up?'↑  正在上行':'↓  正在下行'),left+22,y,16,white);
       text('换向',keyX+21,y,15,white);
     }else text(caption,left+46,y,15,white);
     if(climb){
       const t=p.ride?p.ride.time/(harbor?coast.cable.duration:(crossing||E.rope).duration):climb.t/ladder.duration;
       rect(left,y+18,w,2,'#4c6472');rect(left,y+18,w*(up?t:1-t),2,gold);
     }
   }else if(hp>0&&a.mantleHint){
     const y=cy+H*.178;
     rect(cx-78,y-18,156,36,'#061420dd');rect(cx-78,y-18,3,36,accent);
     rect(cx-67,y-11,58,22,white);text(key('Space').toUpperCase(),cx-38,y+.5,15,'#0b1a22','center',true,54);
     text(a.mantleHint.vault?'翻越':'攀上',cx+3,y,16,white);
     g.beginPath();
     for(let j=0;j<2;j++){g.moveTo(cx+44,y+4-j*5);g.lineTo(cx+50,y-1-j*5);g.lineTo(cx+56,y+4-j*5)}
     g.strokeStyle=accent;g.lineWidth=1.9;g.stroke();
   }else if(a.inspect){
     const u=cy+H*(touch?.268:.323),label=a.finish?(a.finish==='frost'?'M14   /   冰霜巨龙':'AWM   /   动能弧光'):gun.pump?'KRM-262   /   '+gun.finish:gun.melee?'折光刀':gun.name;
     const w=gun.pump?202:a.finish?182:98;
     g.save();g.globalAlpha=Math.min(1,a.inspect*9,(1-a.inspect)*9);
     plate(cx-w/2,u-15,w,30,'#07131ee6');
     rect(cx-w/2,u-15,2,30,accent);
     text(label,cx,u,15,white,'center');
     rect(cx-w/2,u+14,w*a.inspect,1.6,gun.pump?'#ffcb63':a.finish?'#7feeff':accent);g.restore();
   }else if(a.tip>0&&!(gun.optic&&ads>.25)){
     g.globalAlpha=Math.min(1,a.tip*2);const u=cy+H*(touch?.215:.29);
     g.font='bold 16px "Microsoft YaHei",sans-serif';
     const tw=Math.min(W-40,Math.max(180,Math.ceil(g.measureText(a.tipText).width)+40));
     plate(cx-tw/2,u-20,tw,40,'#071b29d6');
     text(a.tipText,cx,u,16,white,'center',false,tw-32);g.globalAlpha=1;
   }
   if(a.skinMark?.age<1.32&&a.hp>0&&!a.bigMap)finishBadge(a);
   if(a.award?.age<1.65&&!a.bigMap&&!(gun.optic&&ads>.5))turbineMedal(a);
   g.translate(cx,cy);
   const fade=slot?.65:.86;
   const reticle=!a.inspect&&!a.douse&&!p.climb&&!p.ride&&!p.mantle&&a.swap<.5;
   if(reticle&&gun.pump&&reload<0){
     g.save();
     const open=1-ads;
     if(open>.01){
       g.globalAlpha=open;
       const cone=gun.cone+a.spread;
       const r=Math.max(12,Math.min(H*.139,cone*(a.projectScale||.58)*H));
       g.shadowBlur=2;g.shadowColor='#010510';g.lineWidth=1.65;g.strokeStyle=white;
       for(let i=0;i<4;i++){
         g.beginPath();g.arc(0,0,r,-.50,.50);g.stroke();
         g.rotate(PI/2);
       }
     }
     g.globalAlpha=1;
     circle(0,0,2.26,'#121b22cf');circle(0,0,1.43,ads>.7?'#ff914e':white);
     g.restore();
   }else if(reticle&&gun.melee){
     circle(0,0,2.35,'#08111c');circle(0,0,1.4,white);
   }else if(reticle&&ads<fade&&reload<0){
     g.globalAlpha=1-ads/fade;
     let r=6+a.spread*H*.62;g.shadowBlur=2;g.shadowColor='#010510';
     for(let i=0;i<4;i++){g.rotate(PI/2);rect(-1,r,2,6,white)}
     if(!gun.optic||a.beam)circle(0,0,1.5,white);
     g.globalAlpha=1;
   }
   if(a.marker>0&&(!a.deflect||a.fatal||a.headMark>0)){
     g.save();g.rotate(PI/4);g.globalAlpha=Math.min(1,a.marker*9);
     const critical=a.headMark>0,expand=critical?Math.max(0,(a.marker-.15)*58):0;
     const tone=a.fatal?(a.skinMark?.age<.27?'#91ffff':a.award?.age<.27?'#ffdf77':red):critical?'#ffce62':white;
     for(let i=0;i<4;i++){
       g.rotate(PI/2);
       if(critical){
         rect(-2.6,7+expand,5.2,13,'#351b0cc9');
         rect(-1.65,8+expand,3.3,11,tone);
         rect(-1.35,22+expand,2.7,4,'#ffecad');
       }else rect(-1.4,8,2.8,9,tone);
     }
     g.restore();
   }
   if(a.headMark>0&&!(a.award?.age<.41&&a.award.head&&!a.heavyHead)){
     g.save();g.globalAlpha=Math.min(1,a.headMark*8);
     g.translate(0,40-Math.max(0,.32-a.headMark)*8);
     const gold='#ffdb80',label=a.heavyHead?'头部 ×'+a.headFactor:a.fatal?'爆头击倒':'头部命中';
     path([[-46,-12],[46,-12],[40,12],[-52,12]],'#1b1511dc');
     path([[-49,-12],[-46,-12],[-52,12],[-55,12]],gold);
     path([[46,-12],[49,-12],[43,12],[40,12]],gold);
     text(label,-2,0,15,gold,'center');g.restore();
   }
   if(a.headHurt>0){
     g.save();g.globalAlpha=Math.min(1,a.headHurt*7);
     rect(-42,-68,84,23,'#471709df');rect(-42,-68,84,2,red);
     text('头部受击',0,-55,14,'#ffcec0','center');g.restore();
   }
   if(a.deflect>0)drawShieldHit(a);
   if(reload>=0){rect(-58,64,116,4,shade);rect(-58,64,116*reload,4,accent);text(gun.pump?'装填中  '+gun.mag+' / '+gun.cap:'装填中',0,86,14,white,'center')}
   else if(!a.douse&&!gun.melee&&gun.mag===0)text(touch?(gun.stock?'请换弹':'请切换武器'):gun.stock?key('KeyR')+'   换弹':slots(a.weapons.length)+'   切换装备',0,74,15,accent,'center');
   if(a.hurt>0){
     g.save();g.shadowBlur=0;g.shadowColor='transparent';
     g.globalAlpha=Math.min(.88,a.hurt*2.4);g.drawImage(tint,-cx,-cy,W,H);
     g.rotate(a.from-p.angle);g.drawImage(arcMark,-48,-126,96,28);g.restore();
   }
   g.restore();
   if(a.bigMap)missionMap(a,here);
 }
 function missionMap(a,here){
     const {p,bots,kills}=a,cx=W/2,cy=H/2;
     rect(0,0,W,H,!arena?'#030d14e2':'#030d14cc');
     const {w,h}=soloMapSize(),left=cx-w/2,top=cy-h/2-11;
     floorPanels(a,left,top,w,h);
     text(duel?'日晷庭院   /   '+here:yard?'07 号泊位   /   '+here:'航天基地   /   '+here,left,top-25,19,white);
     text(closeChart(true),left+w,top-25,15,soft,'right');
     const bottom=top+h,row=w/L.sectors.length;
     const leftByZone=L.sectors.map(()=>0),totalByZone=leftByZone.slice();
     for(const b of bots){totalByZone[b.sector]++;if(b.hp>0)leftByZone[b.sector]++}
     for(let i=0;i<L.sectors.length;i++){
       const x=left+i*row,n=leftByZone[i],q=L.sectors[i],active=L.sectorAt(p.x,p.z,p.y)===i;
       rect(x,bottom+8,row-3,34,active?'#493623':'#0c1f2c');
       if(active)rect(x,bottom+8,3,34,accent);
       const stack=!arena&&row<114,size=stack||row<100?12:15;
       text(q.name,x+row*(stack?.5:!arena?.34:.38),bottom+(stack?17:25),size,n?white:green,'center',false,!arena?row*(stack?.88:.56):undefined);
       text(n?String(n)+' / '+totalByZone[i]:'已清',x+row*(stack?.5:!arena?.81:.76),bottom+(stack?33:25),size,n?accent:green,'center',!!n,!arena?row*(stack?.88:.28):undefined);
     }
     const y=bottom+64;
     circle(cx-187,y,4.8,red);text('剩余守卫  '+(bots.length-kills),cx-174,y,14,white);
     rect(cx-44,y-2,12,4,green);rect(cx-40,y-6,4,12,green);text('补给',cx-22,y,14,white);
     if(duel){
       rect(cx+59,y-4,17,8,'#8ba2b5');text('挡墙',cx+83,y,14,white);
       rect(cx+137,y-5,10,10,'#d5974e');text('可攀爬矮箱',cx+154,y,14,white);
     }else if(yard){
       path([[cx+60,y-5],[cx+65,y],[cx+60,y+5]],'#80f1e1',2);text('穿箱通道',cx+74,y,14,white);
       rect(cx+150,y-5,10,10,'#d5974e');text('矮货垛',cx+168,y,14,white);
     }else{
       rect(cx+61,y-5,10,10,'#ffb446');rect(cx+64,y-2,4,4,shade);text('楼梯 / 滑索',cx+82,y,14,white);
       path([[cx+174,y-7],[cx+181,y+6],[cx+167,y+6],[cx+174,y-7]],'#ffbe76',1.8);
       text('屋顶狙击兵',cx+188,y,14,white);
     }
 }
 resize();
 return {prepareMap,draw,resize,clock,onFloor,clear(){g.clearRect(0,0,W,H)}};
}
