import {promotionTheme,dogParade,dogParadePosition,dogSeat} from '../utils/promotionPresentation.js';
import {fanOutfit} from '../utils/fanStyle.js';
import {fireworksPhase,fireworksAge,fireworkBursts} from '../utils/postgameFireworks.js';
import {LEGACY_COLORS,legacyShirt,legacyPresentation} from '../utils/legacyDay.js';
import {drawClubDecor,drawAuxiliaryBoards,drawJumbotron,clubMark} from './stadiumEntertainmentGraphics';
import {cameraEventKey,selectCameraFans,homePresentation} from '../utils/stadiumEntertainment';
import {mosaicPixel} from '../utils/parkAtmosphere';
import {sceneWidth as W,sceneHeight as H,scenePoint,walkScenePath,homerSeat,flagMounts,parkSeatBands,sceneWalkDuration,sceneTripAt,pointOnField} from '../utils/ballparkScene';
import {landscapeShapes,traditionPose,mosaicGroup} from '../utils/venueLayout';
import {foulLineEnd,raffleDeparture,raffleStage} from '../utils/ballparkDay';
import {crowdHash,fanSignText,ease} from '../utils/crowdExperience';

// Small, bounded canvas sprites; no additional DOM or animation timers.
function dog(c,x,y,look,step=0,dir=1,scale=1){
 const fur=['#ac7849','#795140','#e3d5bb','#33333c','#c19a70'][look%5];c.save();c.translate(x,y);c.scale(dir*scale,scale);
 dot(c,0,2,4,'#00000020');box(c,-6,-6,11,6,fur,3);dot(c,5,-7,3.5,fur);dot(c,8,-6,1.7,'#302823');box(c,2,-9,2.5,5,'#674b37',1);dot(c,6,-8,.65,'#232329');curve(c,[{x:-6,y:-4},{x:-9,y:-8+step}],fur,1.7);for(let i=0;i<4;i++){const a=-4+i*2.5;curve(c,[{x:a,y:-1},{x:a+(i%2?step:-step),y:3}],fur,1.5);}box(c,1,-5,3,2,'#e9bd70',.5);c.restore();
}
function polygon(c,points,color,stroke,width=1){
 if(points.length<2)return;
 c.beginPath();
 c.moveTo(points[0].x,points[0].y);
 for(const p of points.slice(1))c.lineTo(p.x,p.y);
 c.closePath();
 if(color){c.fillStyle=color;c.fill();}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function curve(c,points,color,width){
 c.beginPath();
 c.moveTo(points[0].x,points[0].y);
 for(const p of points.slice(1))c.lineTo(p.x,p.y);
 c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke();
}
function box(c,x,y,w,h,color,r=4){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();}
function words(c,value,x,y,size,color='#fff',max=280){
 if(!value)return;
 c.fillStyle=color;c.font=`700 ${size}px system-ui`;c.textAlign='center';c.fillText(value,x,y,max);
}
function dot(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
const mow=['#2a784b','#337e4e','#367f50'];
const stone=['#274653','#524334','#51474d','#414c60','#384f45'];
const railPoints=(layout,a,b,depth)=>Array.from({length:18},(_,i)=>layout.rail(a+(b-a)*i/17,depth));
const foregroundPoints=(layout,side,depth)=>Array.from({length:25},(_,i)=>layout.foreground(side,i/24,depth));
const deckDepth=(plan)=>plan.market?.state?.capacityIncrease?plan.market.working?16:25:0;

export function paintPark(layout,plan,sky,home,colors){
 const layer=document.createElement('canvas');
 layer.width=W;layer.height=H;
 const c=layer.getContext('2d');
 const light=sky==='day', dusk=sky==='sunset';
 const horizon=c.createLinearGradient(0,0,0,275);
 horizon.addColorStop(0,light?'#629ec4':dusk?'#392e64':'#10172a');
 horizon.addColorStop(1,light?'#c9e0df':dusk?'#d08771':'#3c5068');
 c.fillStyle=horizon;c.fillRect(0,0,W,H);
 // Extend the landscape to the plaza horizon and ground the skyline on a shore.
 const landscape=landscapeShapes(home.abbr,sky,W,348);
 for(const s of landscape){
  c.fillStyle=s.fill;
  if(s.type==='rect')c.fillRect(s.x,s.y,s.w,s.h);
  if(s.type==='circle')dot(c,s.x,s.y,s.r,s.fill);
  if(s.type==='polygon')polygon(c,s.points.map(([x,y])=>({x,y})),s.fill);
 }
 const plazaColor=light?'#a48777':'#574b54';
 polygon(c,[{x:0,y:348},{x:W,y:348},{x:W,y:H},{x:0,y:H}],plazaColor);
 for(const lane of layout.sideLanes||[]){
  curve(c,[layout.gate,...lane.slice().reverse()],'#39454c',22);
  curve(c,[layout.gate,...lane.slice().reverse()],'#a99b88',16);
 }
 for(let i=0;i<layout.sections.length-1;i++){
  const a=layout.sections[i].end,b=layout.sections[i+1].start;
  const left=railPoints(layout,a,a,4)[0],right=layout.rail(b,4);
  polygon(c,[left,right,layout.rail(b,145),layout.rail(a,145)],'#737b80','#39454c',2);
  for(let d=8;d<145;d+=7)curve(c,[layout.rail(a,d),layout.rail(b,d)],'#c0c3bc',1.5);
 }
 for(const section of layout.sections){
  const {start,end}=section;
  const arch=layout.architecture;
  const backed=145+deckDepth(plan);
  polygon(c,[...railPoints(layout,start,end,4),...railPoints(layout,end,start,backed)],arch.accent,'#111a28',3);
  for(const band of parkSeatBands){
   polygon(c,[...railPoints(layout,start,end,band.start),...railPoints(layout,end,start,band.end)],band.color);
   for(let offset=band.start+5;offset<band.end;offset+=9){
    curve(c,railPoints(layout,start,end,offset),band.seat,band===parkSeatBands[0]?4:3);
   }
   curve(c,railPoints(layout,start,end,band.end),'#b6b1a3',1.6);
  }
 const roof=railPoints(layout,start,end,backed);
 curve(c,roof,arch.trim,arch.height);
 if(arch.roof==='canopy'||arch.roof==='gable'){
  const raised=roof.map((p,i)=>({x:p.x,y:p.y-(arch.roof==='gable'?Math.sin(i/(roof.length-1)*Math.PI)*15+5:12)}));
  polygon(c,[...roof,...raised.reverse()],arch.accent,arch.trim,2);
 }else if(arch.roof==='cornice'){for(let i=1;i<roof.length;i+=3){const p=roof[i];curve(c,[p,{x:p.x,y:p.y+12}],arch.trim,4);}}
 if(deckDepth(plan)){
   const outer=railPoints(layout,start,end,backed-4);
   curve(c,outer,plan.market.working?'#e6b843':colors.alt,5);
   for(let j=0;j<outer.length;j+=2){const p=outer[j];curve(c,[{x:p.x,y:p.y-9},{x:p.x,y:p.y+5}],'#cab8a0',1.5);}
  }

 }
 polygon(c,layout.fieldVertices,mow[layout.profile%3],'#384343',14);
 polygon(c,layout.fieldVertices,null,'#a97155',8);
 c.save();polygon(c,layout.fieldVertices);c.clip();
 for(let x=-260;x<W+350;x+=78)polygon(c,[{x,y:230},{x:x+34,y:230},{x:x+258,y:680},{x:x+223,y:680}],'#ffffff0e');
 c.restore();
 // The dirt and grass share the same projected base coordinates as the controls.
 c.save();
 polygon(c,layout.fieldVertices);
 c.clip();
 const infield=(_x,_y)=>scenePoint({x:_x,y:_y});
 const corners=[infield(50,89),infield(31,71),infield(50,40),infield(69,71)];
 c.beginPath();
 c.moveTo(corners[0].x,corners[0].y);
 c.lineTo(corners[1].x,corners[1].y);
 c.quadraticCurveTo(corners[2].x,corners[2].y,corners[3].x,corners[3].y);
 c.closePath();
 c.fillStyle='#ba825b';
 c.fill();
 polygon(c,[infield(50,55),infield(65,70),infield(50,86),infield(35,70)],'#347e4e');
 for(const [x,y,rx,ry] of [[50,70,29,12],[50,88,25,13]]){
  const p=infield(x,y);
  c.beginPath();c.ellipse(p.x,p.y,rx,ry,0,0,Math.PI*2);
  c.fillStyle='#bd8b60';c.fill();
 }
 c.restore();
 const homePlate={x:50,y:88};
 for(const base of [{x:33,y:70},{x:67,y:70}]){
  const end=scenePoint(foulLineEnd(layout.field,homePlate,base));
  curve(c,[scenePoint(homePlate),end],'#eae5d0',2);
 }
 for(const side of ['left','right']){
  const inner=foregroundPoints(layout,side,0);
  const outer=foregroundPoints(layout,side,166);
  polygon(c,[...inner,...outer.reverse()],'#253643','#121e29',3);
  const boxSeats=foregroundPoints(layout,side,32);
  polygon(c,[...inner,...boxSeats.reverse()],'#624f57');
  for(let tier=0;tier<7;tier++){
   curve(c,foregroundPoints(layout,side,16+tier*21),tier<2?'#b79473':tier===3?'#9aaba8':tier%2?'#5e747d':'#4b606a',tier===3?5:6);
  }
  for(const aisle of [.29,.65]){
   curve(c,[layout.foreground(side,aisle,0),layout.foreground(side,aisle,166)],'#9eaaa6',11);
   curve(c,[layout.foreground(side,aisle,0),layout.foreground(side,aisle,166)],'#d5d7c430',2);
  }
  curve(c,inner,'#26343c',12);
  curve(c,inner,'#c4c0a4',3);
  curve(c,foregroundPoints(layout,side,158),'#849b99',4);
 }
 const {gate,concourse,plaza,board}=layout;
 const building=(x,y,tint,trim)=>{
   box(c,x-34,y-20,68,36,'#303941',3);
   polygon(c,[{x:x-39,y:y-20},{x:x-25,y:y-30},{x:x+31,y:y-30},{x:x+37,y:y-20}],tint);
   box(c,x-31,y-19,62,28,tint,2);
   for(let i=0;i<4;i++)box(c,x-27+i*14,y-9,9,9,trim,1);
 };
 const outward=concourse.x<W/2?-1:1;
 building(concourse.x+outward*64,concourse.y-33,'#596773','#eac79b');
 box(c,plaza.x-48,plaza.y-45,96,32,'#9e8f7c',6);
 for(const [x,y] of [[plaza.x-53,plaza.y-33],[plaza.x+51,plaza.y-31],[concourse.x+outward*105,concourse.y-13]]){
   dot(c,x,y+3,13,'#424e43');
   dot(c,x,y,10,light?'#557556':'#354c44');
 }
 dot(c,plaza.x,plaza.y-30,17,'#394750');
 dot(c,plaza.x,plaza.y-30,12,light?'#86afbc':'#597e8b');
 dot(c,plaza.x,plaza.y-30,4,'#cae1dd');
 box(c,gate.x-80,gate.y-12,160,34,'#243441',5);
 for(let i=0;i<4;i++)box(c,gate.x-65+i*41,gate.y+12,10,9,'#dfc3a0',1);
 words(c,'BALLPARK ENTRANCE',gate.x,gate.y+5,12,'#ffe4b6');
 box(c,concourse.x-71,concourse.y-15,142,33,'#454254');
 words(c,'CONCOURSE',concourse.x,concourse.y+5,13,'#fee6c6');
 box(c,plaza.x-65,plaza.y-15,130,33,'#475252');
 words(c,'PLAZA',plaza.x,plaza.y+5,13,'#ffe7bd');
 for(const x of [board.x-board.w/2-22,board.x+board.w/2+22]){
  curve(c,[{x,y:board.y+101},{x,y:board.y-69}],'#334252',6);
  box(c,x-14,board.y-72,28,25,'#334252',2);
  for(let row=0;row<3;row++)for(let col=0;col<4;col++)
   dot(c,x-9+col*6,board.y-67+row*7,1.8,light?'#afbec8':'#f8e8ac');
 }
 return layer;
}

// Cache stationary fan glyphs (including their individual merchandise), not the crowd itself.
const fanSprites=new WeakMap(),signRanks=new WeakMap();
function drawFanSprite(c,layout,seat,palette,detail,drawPerson){
 if(detail.stand!==0||detail.arms!==0||detail.sway!==0||detail.walk||detail.flag||detail.towel||detail.eating||detail.clap!=null||detail.rippleCard||detail.alpha!==1){drawPerson(c,seat,0,0,palette,detail);return;}
 let cache=fanSprites.get(layout);if(!cache){cache=new Map();fanSprites.set(layout,cache);}
 const key=JSON.stringify([seat.look,seat.fanIndex,seat.regular,seat.newPurchase,seat.commissioner,seat.side,detail.shirtOverride,detail.carrying,detail.foodKind,detail.mealFraction,detail.merch,detail.phone,detail.talk,detail.sad,detail.ball,detail.shoppingBag,detail.prop,detail.coat,detail.umbrella,detail.sleepy]);
 let entry=cache.get(seat.i);
 if(!entry||entry.key!==key||entry.palette!==palette||entry.drawPerson!==drawPerson){
  const sprite=entry?.sprite||document.createElement('canvas');sprite.width=80;sprite.height=80;const ctx=sprite.getContext('2d');ctx.setTransform(2,0,0,2,40,40);drawPerson(ctx,seat,0,0,palette,detail);entry={key,palette,drawPerson,sprite};cache.set(seat.i,entry);
 }
 c.drawImage(entry.sprite,-20,-20,40,40);
}
function rankedSigns(seats,plan,cycle){let entry=signRanks.get(seats);if(!entry||entry.cycle!==cycle||entry.key!==plan.key){entry={cycle,key:plan.key,rank:seats.map(s=>({s,h:crowdHash(`${plan.key}:sign:${cycle}:${s.i}`)})).sort((a,b)=>a.h-b.h).map(o=>o.s)};signRanks.set(seats,entry);}return entry.rank;}
export function drawBallparkScene(c,scene){
 const {situational,layout,base,plan,game,ops,palette,fanPalette,home,away,seats,occupied,trips,departed,carry,meals,bags,clock,reduced,flags,activeEvent,
  eventAge,raffle,raffleSeat,raffleAge,raffleBoard,raffleFinish,raffleRoute,tossScene,tossAge,program,archival,holidayTrivia,triviaBank,pregame,tradition,mosaic,mosaicAge,signs,atmosphere,anticipation,plazaName,lineup,budget,fireworksShow,drawPerson,emitMoment,poseMemory,dt,catchLocks,cameraLocks,souvenirOwners,breakKey,beat,scores=[],strikeouts=[],culture={},effects=true,nextPitch,wallNow,diagnostics,onCameraReservation}=scene;
 c.drawImage(base,0,0);
 const {board,gate,plaza,concourse,store}=layout;
 if(store){const x=store.x,y=store.y-7;box(c,x-55,y-38,110,37,'#253047',3);box(c,x-57,y-41,114,12,'#674396',2);words(c,'DUGOUT STORE',x,y-32,9,'#fff0d3',105);box(c,x-48,y-25,33,19,'#e5d4ae',2);box(c,x+15,y-25,33,19,'#e5d4ae',2);for(let i=0;i<3;i++){const col=[palette.home.main,palette.away.main,'#743bb0'][i];box(c,x-44+i*10,y-20,7,11,col,1);box(c,x+18+i*10,y-19,8,5,col,2);}box(c,x-10,y-25,20,25,'#56657b',1);words(c,'CAPS / JERSEYS',x,y+1,7,'#fff1ca',106);}
 drawClubDecor(c,{layout,home,palette,plan,game,clock,reduced});
 const colorFor=seat=>fanPalette?.[seat.side]||palette[seat.side]||palette.neutral;
 const showPhase=fireworksShow?fireworksPhase(game,wallNow||Date.now()):'';const showCheer=['GRAND FINALE','APPLAUSE'].includes(showPhase);const holiday=legacyPresentation(plan,game);const petEvent=promotionTheme(plan,game).kind==='pets';const parade=effects&&petEvent?dogParade(plan,game,wallNow||Date.now(),clock):null;
 const pose=(seat,point,detail={},scale=.72)=>{
  if(point.hidden||!Number.isFinite(point.x)||!Number.isFinite(point.y)||point.x<0||point.x>W||point.y<0||point.y>H||pointOnField({x:point.x,y:point.y+3},layout.fieldVertices))return;
  c.save();c.translate(point.x,point.y);c.scale(scale,scale);
  const prior=poseMemory?.get(seat.i)||{stand:0,arms:0,sway:0};
  const blend=reduced?1:1-Math.exp(-Math.max(0,dt||16)/180);
  const smooth={};for(const key of ['stand','arms','sway'])smooth[key]=prior[key]+((detail[key]||0)-prior[key])*blend;
  poseMemory?.set(seat.i,smooth);
  const d={...detail,...smooth,shirtOverride:detail.shirtOverride||legacyShirt(plan,seat),alpha:point.alpha??1};
  // Round subpixel settling values to zero. Keep moving and expressive fans fully animated.
  for(const k of ['stand','arms','sway'])if(Math.abs(d[k])<.15)d[k]=0;
  if(!d.carrying)d.mealFraction=1;
  if(!budget?.detail)drawFanSprite(c,layout,seat,colorFor(seat),d,drawPerson);else drawPerson(c,seat,0,0,colorFor(seat),d);
  c.restore();
 };
 const deskX=plaza.x,deskY=plaza.y-12;
 box(c,deskX-31,deskY-24,62,23,'#283747',3);
 box(c,deskX-29,deskY-20,58,10,'#e4bd77',2);
 words(c,'50/50 PRIZE DESK',deskX,deskY-13,7,'#26313b',55);
 box(c,deskX-26,deskY-9,52,9,'#536b75',2);
 // Uniformed staff remain at the public entrance, clear of the crowd lane.
 for(let i=0;i<2;i++)pose({i:-100-i,side:'neutral',look:21+i},{x:gate.x+(i?69:-69),y:gate.y-19},{shirtOverride:'#547d88',arms:!reduced&&Math.sin(clock/2200+i)>.7?4:0},.78);
 const recent=game.fieldState?.playEvent;
 const hitSource=recent?.type==='homerun'?recent:game.fieldState?.socialEvent?.type==='homerun'?game.fieldState.socialEvent:null;
 const cue=game.fieldState?.cueEvent;
 const foul=cue?.kind==='foul'&&Number(cue.id)>Number(hitSource?.id||0)&&Date.now()-Number(cue.id)>=0&&Date.now()-Number(cue.id)<6500;
 const isHomer=!foul&&activeEvent&&(activeEvent.type==='homerun'||(hitSource&&String(activeEvent.id)===String(hitSource.id)));
 const catchId=isHomer?`hr:${hitSource?.id||activeEvent.id}`:foul?`foul:${cue.id}`:'';
 const eligible=(catchId||/CAM|LUCKY SEAT|BEST SIGN/.test(program||''))?occupied.filter(s=>!trips.has(s.i)&&!departed.has(s.i)&&s.i!==raffleSeat?.i):[];
 if(catchId&&!catchLocks.has(catchId)){
   let target=null;
   if(isHomer){const nominal=homerSeat(layout,seats,hitSource||activeEvent,plan.key);if(nominal&&eligible.some(s=>s.i===nominal.seat.i))target=nominal;}
   else {const side=crowdHash(plan.key+catchId)%2?'left':'right';const pool=eligible.filter(s=>s.wing===side);if(pool.length&&crowdHash(catchId+'chance')%4!==0){const seat=pool[crowdHash(catchId)%pool.length];target={seat,spot:layout.position(seat)};}}
   catchLocks.set(catchId,target);
 }
 const catchSpot=catchId?catchLocks.get(catchId):null;
 const catchAge=isHomer?eventAge:Date.now()-Number(cue?.id||0);
 const caught=effects&&catchSpot&&catchAge>=0&&catchAge<6500;
 const scramble=new Map();
 if(caught&&catchAge<5700){const target=catchSpot.spot;const nearby=eligible.filter(s=>s.i!==catchSpot.seat.i&&s.wing===catchSpot.seat.wing&&s.section===catchSpot.seat.section&&!s.commissioner).map(s=>({s,p:layout.position(s)})).map(o=>({...o,d:Math.hypot(o.p.x-target.x,o.p.y-target.y)})).filter(o=>o.d<65).sort((a,b)=>a.d-b.d).slice(0,10);for(const {s,p,d} of nearby){const lift=ease((catchAge-200-d*7)/1050)*ease((5700-catchAge)/1600);const amount=reduced?0:Math.min(8,d*.18)*lift;const q={x:p.x+(target.x-p.x)/Math.max(1,d)*amount,y:p.y+(target.y-p.y)/Math.max(1,d)*amount};scramble.set(s.i,{point:pointOnField(q,layout.fieldVertices)?p:q,lift});}}

 const sectionName=s=>s.wing?(s.wing==='left'?'third-base wing':'first-base wing'):`Section ${101+s.section}`;
 if(caught&&catchAge>=1700){const fan=catchSpot.seat;const team=fan.side==='home'?home:fan.side==='away'?away:null;souvenirOwners.add(fan.i);emitMoment(`stadium-${catchId}`,`A fan in ${sectionName(fan)} caught the ${isHomer?'home run':'foul'} ball.`,game,{kind:'souvenir',ballKind:isHomer?'home run':'foul ball',teamId:team?.id||'',side:fan.side,fanIndex:fan.fanIndex,regular:!!fan.regular,seatId:fan.i,commissioner:!!fan.commissioner,section:sectionName(fan)});}
 const cameraProgram=effects&&/CAM|LUCKY SEAT|BEST SIGN/.test(program||'')&&!activeEvent&&game.status!=='Delay'&&!raffleBoard&&!tradition&&!mosaic;
 const cameraId=cameraProgram?cameraEventKey(plan,breakKey,program,beat):'';
 if(cameraId&&!cameraLocks.has(cameraId)){
  let saved=null;
  const key=`nmlb-camera:${cameraId}`;
  if(program==='LUCKY SEAT'&&!diagnostics)try{const ids=JSON.parse(sessionStorage.getItem(key)||'null');if(Array.isArray(ids)&&ids.length)saved=ids;}catch{}
  // Once selected, do not replace a winner even if they are temporarily not visible.
  const preferred=program==='SOUVENIR CAM'?eligible.filter(s=>souvenirOwners.has(s.i)):program==='COMMISSIONER CAM'?eligible.filter(s=>s.commissioner):program==='JERSEY CAM'?eligible.filter(s=>{const gear=fanOutfit(colorFor(s)?.wardrobe,s);return !s.commissioner&&gear?.kind==='JERSEY';}):eligible;const selected=selectCameraFans({plan,program,key:cameraId,pool:saved?seats:preferred,lockedIds:saved});
  if(selected.length){cameraLocks.set(cameraId,selected);if(program==='LUCKY SEAT'&&!diagnostics)try{sessionStorage.setItem(key,JSON.stringify(selected.map(s=>s.i)));}catch{}}
 }
 const cameraFans=cameraId?cameraLocks.get(cameraId)||[]:[];
 const cameraIds=new Set(cameraFans.map(s=>s.i));
 onCameraReservation?.(cameraIds);
 const localToss=tossScene&&seats.find(s=>s.i===tossScene.seatId);
 const stillPlaying=recent&&clock>0&&Date.now()-Number(recent.id)<3000&&Date.now()-Number(recent.id)>=500;
 const hit=['single','double','triple'].includes(recent?.type)&&stillPlaying;
 const hitter=game.half==='Bottom'?'home':'away';
 const construction=plan.market?.working;
 const building=plan.market?.state?.capacityIncrease>0&&!construction;
 // Individual activity is staggered by seat identity, independent of stadium traditions.
 const rowTrips=new Map();
 for(const trip of trips.values()){
  const progress=sceneTripAt(trip,clock);
  if(!progress||progress.point.hidden||!progress.walking)continue;
  const key=`${trip.seat.section}:${trip.seat.r}`;
  if(!rowTrips.has(key))rowTrips.set(key,[]);
  rowTrips.get(key).push(progress.point);
 }
 const cells=mosaicCells(seats,mosaic);
 const cardPalette=mosaic==='away'?palette.away:palette.home;
 if(mosaic&&cells.ids.size&&mosaicAge>=1400){
  emitMoment(`mosaic:${game.inningStatus}:${mosaic}`,mosaic==='legacy'?'Supporters raised a purple-and-gold Legacy Day card mosaic.':`${mosaic==='away'?away.abbr:home.abbr} fans raised a coordinated card mosaic.`,game);
 }
 const signCycle=Math.floor(clock/19000),signAge=clock%19000;
 const signIds=new Set();if(signs&&!mosaic&&!tradition&&!activeEvent&&!fireworksShow&&signAge<12500){const ids=new Set(occupied.map(s=>s.i));for(const s of rankedSigns(seats,plan,signCycle)){if(ids.has(s.i)&&!trips.has(s.i)&&!departed.has(s.i)&&!carry?.has(s.i)&&s.i!==raffleSeat?.i)signIds.add(s.i);if(signIds.size>=4)break;}}
 for(const seat of occupied){
  if(seat.i===raffleSeat?.i||(caught&&seat.i===catchSpot?.seat.i)||departed.has(seat.i)||trips.has(seat.i))continue;
  const point=layout.position(seat);
  const near=catchSpot?.seat.section===seat.section;
  const triggered=Boolean(activeEvent)&&((activeEvent.side===seat.side)||(activeEvent.side==null&&near))&&seat.look%5!==0;
  const applauding=raffleSeat&&raffleAge>=22000&&raffleAge<30000&&seat.section===raffleSeat.section&&Math.abs(seat.c-raffleSeat.c)<3;
  const onCamera=cameraIds.has(seat.i);
  const result=atmosphere?.result,finalAge=game.ballparkFinalAt?Math.max(0,(wallNow||Date.now())-Number(game.ballparkFinalAt)):Infinity;
  const celebratingResult=effects&&result&&finalAge<result.duration&&seat.side===result.winner&&seat.look%(result.level>=3?9:3)!==0;
  const standing=(showCheer||effects&&atmosphere?.standing)&&seat.look%10!==0;
  const reaching=scramble.get(seat.i);
  const wave=(showCheer&&seat.look%9!==0)||(onCamera&&beat>=1600)||triggered||applauding||celebratingResult||(standing&&seat.look%3!==0)||(hit&&seat.side===hitter&&seat.look%8===0);
  const localTradition=!wave&&tradition&&(/OUT$/.test(tradition)?seat.look%10!==0:seat.side==='home')?traditionPose(tradition,clock,seat):null;
  const up=signs&&cells.ids.has(seat.i)?mosaicLift(mosaicAge,seat,reduced):0;
  const free=!wave&&!localTradition&&up<=0;
  const offset=seat.idleOffset??(seat.idleOffset=crowdHash(`idle:${seat.i}`)%31000);const phase=(clock+offset)%(17000+seat.look%14000);
  const idle=free&&!reduced&&!standing&&phase<6500+(atmosphere?.stakes?.boost||0)*85;
  const mode=crowdHash(`gesture:${seat.i}:${Math.floor((clock+offset)/(17000+seat.look%14000))}`)%5;
  const idleClap=idle&&mode===0;
  const cheer=idle&&mode===1;
  const mealAge=clock-(meals?.get(seat.i)??clock);
  const eating=free&&carry?.has(seat.i)&&mealAge%7600<2500;
  const scooch=reduced?0:Math.max(0,...(rowTrips.get(`${seat.section}:${seat.r}`)||[]).map(p=>ease(1-Math.hypot(p.x-point.x,p.y-point.y)/25)));
  const sad=free&&((stillPlaying&&['strikeout','out','calledstrikeout'].includes(recent?.type)&&seat.side===hitter&&seat.look%7===0)||(result&&finalAge<result.duration&&seat.side===result.loser&&seat.look%(result.level>=3?3:7)===0));
  pose(seat,reaching?.point||point,{stand:reaching?6*reaching.lift:scooch?4*scooch:wave?5:standing?5:cheer?3:idle&&mode===4?2:0,
   sway:scooch?2.5*scooch:idle?Math.sin(clock/430+seat.i)*1.3:0,
   arms:reaching?12*reaching.lift:wave||cheer?7+(reduced?0:Math.sin(clock/170+seat.i)*4):idleClap?3:0,
   clap:idleClap?.5+Math.sin(clock/145+seat.i)*.45:null,
   carrying:carry?.has(seat.i),foodKind:seat.look%3,eating,mealFraction:Math.max(.25,1-mealAge/90000),
   merch:bags?.has(seat.i)?(seat.look%2?0:2):-1,phone:idle&&mode===3&&seat.look%5===0&&!eating,talk:idle&&(mode===2||mode===3)&&!eating,sad,
   ...localTradition,rippleCard:localTradition?.color?(localTradition.shirtColor||palette.home.main):localTradition?.card?(localTradition.cardPhase?palette.home.alt:palette.home.main):null,flag:localTradition?.flag||wave&&seat.look%13===0||free&&idle&&mode===1&&seat.side==='home'&&seat.look%9===0,ball:souvenirOwners.has(seat.i)||localToss?.i===seat.i&&tossAge>=1700,
   shirtOverride:legacyShirt(plan,seat)},seat.wing ? .77+seat.r*.036 : .72);
  if(petEvent&&dogSeat(seat)){const dx=seat.wing==='right'?-7:7,dp={x:point.x+dx,y:point.y+4};if(!pointOnField(dp,layout.fieldVertices))dog(c,dp.x,dp.y,seat.look,reduced?0:Math.sin(clock/500+seat.look)*.6,dx<0?-1:1,.72);}
  if(seat.commissioner&&game.status==='Live'&&Number(game.inning)>=1&&Number(game.inning)<=3&&clock>=8000&&clock<14500){dot(c,point.x,point.y-7,9,'#e1c37c55');if(clock<11500){box(c,point.x-28,point.y-31,56,12,'#432962',3);words(c,'NICKY',point.x,point.y-22,8,'#ffe9ab',52);}}
  if(onCamera){dot(c,point.x,point.y-5,12,'#ffe3a355');if(seat.i===cameraFans[0]?.i){box(c,point.x-27,point.y-30,54,12,'#fff4db',3);words(c,beat<1600?'IS THAT ME?':program==='LUCKY SEAT'?'I WON!':"THAT'S ME!",point.x,point.y-21,8,'#23313c',50);emitMoment(`camera:${cameraId}`,program==='LUCKY SEAT'?`Lucky Seat winner in ${sectionName(seat)}, row ${seat.r+1}, seat ${seat.c+1}.`:`Fan spotlight in ${sectionName(seat)} · ${program}.`,game);}}
  else if(idle&&(mode===2||mode===3)&&!eating&&!signIds.has(seat.i)&&seat.look%11===0){const msg=['What a game!','Did you see that?','Nice seats!',`Go ${seat.side==='away'?away.abbr:home.abbr}!`][seat.look%4];box(c,point.x-30,point.y-26,60,12,'#fff8df',3);words(c,msg,point.x,point.y-17,7,'#27323a',56);}
  // One spectator per logical seat; no overlapping visual clones.
  if(up>0){
   const lit=mosaic==='full'?mosaicPixel(home.abbr,seat.r,seat.c):(seat.r+seat.c)%2===0;
   const flipped=mosaicAge>10500+seat.c*25;
   const color=mosaic==='legacy'?((seat.r+Math.floor(seat.c/2)+(flipped?1:0))%3===0?LEGACY_COLORS[2]:(seat.r%2?LEGACY_COLORS[0]:LEGACY_COLORS[1])):lit?'#fff3cb':flipped?cardPalette.alt:cardPalette.main;
   const width=12;
   box(c,point.x-width*up/2,point.y-8-5*up,width*up,10*up,color,1);
  }
  if(signIds.has(seat.i)&&free&&!eating){
   const text=fanSignText(seat,plan,game,home,away,atmosphere||{});
   const lines=text.length>9?text.split(/\s+/).reduce((a,w)=>{if(a.length===1&&a[0].length+w.length+1<=9)a[0]+=(a[0]?" ":"")+w;else if(a.length===1)a.push(w);else a[1]+=" "+w;return a;},[""]):[text];
   const width=Math.min(38,Math.max(24,...lines.map(line=>line.length*4.1+5)));
   const lift=reduced?1:ease(Math.min(1,signAge/650,(12500-signAge)/650));
   const y=point.y-10-5*lift;
   curve(c,[{x:point.x-5,y:point.y-2},{x:point.x-5,y:y+5}],'#e6cba0',1);
   curve(c,[{x:point.x+5,y:point.y-2},{x:point.x+5,y:y+5}],'#e6cba0',1);
   box(c,point.x-width/2-1,y-8,width+2,17,'#26313b',1);
   box(c,point.x-width/2,y-7,width,15,'#fff4d6',1);
   lines.forEach((line,i)=>words(c,line,point.x,y+(lines.length===1?3:-1+i*7),7,'#172131',width-3));
  }
 }
 for(const trip of trips.values()){
  const progress=sceneTripAt(trip,clock);
  if(progress?.returning&&['store','dugout-store'].includes(trip.stopKind))trip.seat.newPurchase=true;
  if(progress)pose(trip.seat,progress.point,{walk:reduced||!progress.walking?0:Math.sin(clock/(190+trip.seat.look%70)+trip.seat.i)*1.55*(progress.motion??1),stand:progress.walking?2*(progress.motion??1):0,carrying:progress.returning&&(trip.kind==='food'||trip.stopKind==='food'),foodKind:trip.seat.look%3,shoppingBag:progress.returning&&(trip.kind==='store'||['store','dugout-store'].includes(trip.stopKind)),phone:progress.activity==='photo',talk:progress.activity==='plaza'});
 }
 if(parade){for(let i=0;i<10;i++){const p=dogParadePosition(parade.age,i);if(!p)continue;const q=scenePoint(p),seat={i:-500-i,look:crowdHash(`${plan.key}:dog-handler:${i}`),side:i%4===0?'away':'home'};c.save();c.globalAlpha=p.alpha;c.translate(q.x,q.y-2);c.scale(.82,.82);drawPerson(c,seat,0,0,colorFor(seat),{walk:reduced?0:Math.sin(clock/180+i)*1.4});c.restore();c.save();c.globalAlpha=p.alpha;const dx=p.dir*14;curve(c,[{x:q.x,y:q.y-6},{x:q.x+dx,y:q.y+4}],'#d9c7a7',.9);dog(c,q.x+dx,q.y+5,seat.look,reduced?0:Math.sin(clock/130+i)*1.2,p.dir,1.1);c.restore();}}
 if(pregame==='AUTOGRAPH SESSION'){
  for(const section of [0,3]){
   const rail=layout.rail(section===0?-1.39:1.39,12);
   for(let i=0;i<4;i++)pose(seats[section*10+i],{x:rail.x+(section===0?-1:1)*i*8,y:rail.y+i*7},{arms:4,prop:i%2?'card':null});
  }
 }
 if(localToss&&tossAge>=0&&tossAge<1700){
  const target=layout.position(localToss), start=layout.origin;
  const t=tossAge/1700;
  dot(c,start.x+(target.x-start.x)*t,start.y+(target.y-start.y)*t-Math.sin(t*Math.PI)*70,3,'#fff6d6');
 }
 if(caught){
  const {spot,seat}=catchSpot;
  dot(c,spot.x,spot.y-7,13,'#ffdf9b75');
  if(!isHomer&&catchAge<1700){const t=Math.max(0,catchAge/1700);dot(c,layout.origin.x+(spot.x-layout.origin.x)*t,layout.origin.y+(spot.y-layout.origin.y)*t-Math.sin(t*Math.PI)*55,3,'#fff7df');}
  pose(seat,spot,{stand:7,arms:11,ball:catchAge>=1700},.88);
  if(catchAge>=1700)words(c,`CAUGHT · ${sectionName(seat)}`,spot.x,spot.y-25,10,'#fff2c9',140);
 }
 let banner=anticipation?.label||program||archival||plan.stakes||plan.promoName||'';
 if(activeEvent?.label)banner=activeEvent.label;
 if(!activeEvent&&(tradition||mosaic))banner=mosaic?'CROWD CARD DISPLAY':tradition;
 if(game.status==='Delay')banner=game.delayReason||'Play paused';
 if(raffleBoard&&raffleSeat){
  const walking=raffleAge>=raffleDeparture&&raffleAge<raffleFinish;
  const point=raffleAge<raffleDeparture?layout.position(raffleSeat):walkScenePath(raffleRoute,(raffleAge-raffleDeparture)/(raffleFinish-raffleDeparture));
  if(raffleAge>=raffleDeparture)words(c,'50/50 PRIZE DESK',plaza.x,plaza.y+34,11,'#ffe4ad');
  if(!point.hidden)dot(c,point.x,point.y-6,18,'#ffdf9199');
  pose(raffleSeat,point,{stand:walking?0:raffleAge>=17000?7:2,arms:walking?1:raffleAge>=17000?12:4,walk:walking&&!reduced?Math.sin(clock/215)*1.7:0},1.09);
  if(raffleAge>=11000&&raffleAge<17000)box(c,point.x+5,point.y-11,6,4,'#fff1c4',1);
  banner=`50/50 ${raffle.winning} · ${raffleStage(raffleAge,raffleFinish)}`;
 }
 if(fireworksShow){
  const age=fireworksAge(game,wallNow||Date.now());
  for(const burst of fireworkBursts(age,holiday,Boolean(budget?.detail)&&!reduced)){
   const {x,y,t,color,radius,spokes}=burst;const cx=x*W;
   if(t<.20){const q=t/.20;dot(c,cx,y+50*(1-q),2.2,color);continue;}
   const p=(t-.20)/.80,r=radius*(1-Math.pow(1-p,2));c.save();c.globalAlpha=reduced?.85:Math.max(.12,1-p);c.strokeStyle=color;c.lineWidth=1.5;c.beginPath();
   for(let k=0;k<spokes;k++){const angle=k*Math.PI*2/spokes,dx=Math.cos(angle)*r,dy=Math.sin(angle)*r;c.moveTo(cx+dx*.58,y+dy*.58+p*p*8);c.lineTo(cx+dx,y+dy+p*p*8);}c.stroke();c.restore();
  }
  if(showPhase==='APPLAUSE')emitMoment(`fireworks-show:${game.fireworksStartedAt||game.ballparkFinalAt}`,'The crowd erupted in applause after the fireworks grand finale.',game);
 }else if(activeEvent?.fireworks&&eventAge<6500&&!reduced){
  for(let i=0;i<3;i++){const t=(clock/1900+i*.37)%1,x=260+i*345,y=65+i%2*26;for(let j=0;j<14;j++){const a=j*Math.PI/7;dot(c,x+Math.sin(a)*t*55,y+Math.cos(a)*t*44,Math.max(.7,3*(1-t)),holiday?LEGACY_COLORS[(i+j)%3]:i%2?'#f1d292':'#a8b9ff');}}
 }
 const resultFx=atmosphere?.result,fxAge=game.ballparkFinalAt?Math.max(0,(wallNow||Date.now())-Number(game.ballparkFinalAt)):Infinity;
 if(effects&&!reduced&&resultFx?.homeCelebrate&&resultFx.level>=3&&fxAge<Math.min(36000,resultFx.duration)){
  for(let i=0;i<64;i++){const x=(i*173+Math.sin(clock/1300+i)*17+1200)%1200,y=32+(i*61+clock*(.025+i%5*.008))%300;c.save();c.translate(x,y);c.rotate(clock/380+i);box(c,-2,-3,4,7,[palette.home.main,palette.home.alt,'#e9c56f'][i%3],0);c.restore();}
 }
 for(const section of layout.sections){
  const label=layout.sectionSign(section);
  box(c,label.x-21,label.y-10,42,15,'#33434b',2);
  words(c,`SEC ${101+section.section}`,label.x,label.y+1,9,'#fff0e2',37);
 }
 // Fixed contracts use their own venue fixtures, never the rotating app ad slot.
 const sponsor=lineup[1]?.name;
 const wallBrand=lineup[0];
 if(wallBrand){
  // Mount on the scoreboard fascia, outside the playing surface in every park.
  ribbon(c,wallBrand,board.x,board.y+53,Math.min(150,board.w-20),0);
 }
 if(lineup[2]?.name)ribbon(c,lineup[2],concourse.x,concourse.y+25,130,0);
 if(lineup[4]?.name)ribbon(c,lineup[4],gate.x,gate.y+25,130,0);
 if(plazaName&&!raffleBoard)words(c,plazaName,plaza.x,plaza.y+31,9,'#fff2d8',155);
 // Closing shift: only after departing crowds have had time to clear. These are visual staff, not ticket holders.
 if(game.status==='Final'&&game.ballparkFinalAt&&!fireworksShow&&Number(wallNow||Date.now())-Number(game.ballparkFinalAt)>120000&&Number(ops?.inside||0)<Math.max(200,Number(plan.attendance||0)*.08)){
  const center=layout.fieldVertices.reduce((a,p)=>({x:a.x+p.x/layout.fieldVertices.length,y:a.y+p.y/layout.fieldVertices.length}),{x:0,y:0});
  for(let i=0;i<3;i++){const x=center.x+(i-1)*54+Math.sin((reduced?0:clock)/2400+i)*14,y=center.y+Math.cos((reduced?0:clock)/2800+i)*9;if(!pointOnField({x,y},layout.fieldVertices))continue;box(c,x-3,y-4,6,9,'#e7b94a',1);dot(c,x,y-7,3,'#d6b18c');curve(c,[{x:x+3,y:y-1},{x:x+11,y:y+9}],'#af956b',1.5);curve(c,[{x:x+7,y:y+9},{x:x+15,y:y+9}],'#bcac87',2);}
 }
 const boardEvent=homePresentation(activeEvent);
 const boardAnticipation=anticipation?.side==='home'?anticipation:null;
 drawJumbotron(c,{situational,atmosphere,board,home,away,game,plan,palette,clock,reduced,activeEvent:boardEvent,program:effects?program:'',tradition,mosaic,anticipation:boardAnticipation,raffleBoard,raffle,raffleAge,raffleFinish,raffleStage,cameraFans,drawPerson,colorFor,archival,holidayTrivia,triviaBank,fireworksShow,culture,sponsor,effects,beat,nextPitch,wallNow});
 drawAuxiliaryBoards(c,{scores,strikeouts,plan,game,clock,reduced,palette});
 if(sponsor&&!raffleBoard&&!activeEvent&&sponsor!==wallBrand?.name){box(c,board.x-75,board.y+65,150,16,'#26313b',2);words(c,sponsor,board.x,board.y+76,10,'#fff1d2',142);}
 const mounts=flagMounts(board,flags.length);
 for(const mount of mounts){
  const top=mount.base-mount.height-5;
  curve(c,[{x:mount.x,y:top},{x:mount.x,y:board.y-36}],'#aab9be',1.3);
 }
 for(const [index,flag] of flags.entries()){
  const {x,base,width,height}=mounts[index],y=base-height-5;
  const wave=0;
  polygon(c,[{x,y},{x:x+width,y:y+wave},{x:x+width-3,y:y+height+wave},{x,y:y+height}],palette.home.main,flag.type==='WS'?'#f3c677':'#b6c5ce');
  words(c,flag.label||[flag.type,flag.season].filter(Boolean).join(' '),x+width/2,y+height-2,7,'#fff',width-3);
 }
}


function ribbon(c,brand,x,y,width,angle){
 if(!brand?.name)return;
 c.save();c.translate(x,y);c.rotate(angle);
 box(c,-width/2-2,-7,width+4,15,'#1a2530',2);
 box(c,-width/2,-5,width,11,brand.brandBase||'#435855',1);
 words(c,brand.name,0,3,8,brand.brandAccent||'#fbecd1',width-7);
 c.restore();
}

const mosaicCache=new WeakMap();
function mosaicCells(seats,mode){
 if(!mosaicCache.has(seats))mosaicCache.set(seats,new Map());
 const modes=mosaicCache.get(seats);
 if(!modes.has(mode)){
  const rows=mode==='full'||mode==='legacy'?seats:mode?mosaicGroup(seats,mode):[];
  modes.set(mode,{ids:new Set(rows.map(seat=>seat.i))});
 }
 return modes.get(mode);
}

function mosaicLift(age,seat,reduced){
 if(reduced)return 1;
 const delay=(seat.c+seat.r)*26;
 return ease((age-delay)/1000)*ease((22000-age+delay)/1600);
}

const ambientCache=new WeakMap();
function ambientRoute(layout,seat,kind){
 if(!ambientCache.has(layout))ambientCache.set(layout,new Map());
 const paths=ambientCache.get(layout),key=`${seat.i}:${kind}`;
 if(!paths.has(key)){
  const full=layout.path(seat,kind);
  const lastHidden=full.findLastIndex(p=>p.hidden);
  paths.set(key,full.slice(Math.min(full.length-2,Math.max(0,lastHidden+1))));
 }
 return paths.get(key);
}
