import {createPortal} from 'react-dom';
import {dogPostgameHold} from '../utils/promotionPresentation.js';
import {recordFanObservation,fanSouvenirs} from '../utils/fanObservations.js';
import {buildMerch} from '../utils/fandomUtils.js';
import {buildTriviaBank} from '../utils/nmlbTrivia.js';
import {makeFanWardrobe,leagueWardrobe,fanOutfit,fanAppearance,fanBoardMessage,fanMessageSlot} from '../utils/fanStyle.js';
import {tickSituation} from '../utils/onFieldLife.js';
import {legacyPresentation,legacyMosaicEligible,legacyTrivia} from '../utils/legacyDay';
import {newEntertainmentState,tickTradition} from '../utils/stadiumEntertainment';
import {activeSponsorships} from '../utils/sponsorships';
import {sceneWidth,sceneHeight,sceneWalkDuration,sceneTripAt,arrivalItinerary,itineraryDuration} from '../utils/ballparkScene';
import {drawBallparkScene,paintPark} from './drawBallparkScene';
import {regulars} from '../utils/regulars'
import {HOMER_REVEAL_MS,homerAnticipation,eventDecor} from '../utils/ballparkRefinement';
import {seatingLayout,venueProfile,landscapeShapes,traditionPose,mosaicGroup,venueArchitecture} from '../utils/venueLayout';
import {raffleFor,gameClockSummary,raffleStage,raffleProgress,saveRaffleProgress,raffleArrival,raffleEnd,raffleDeparture} from '../utils/ballparkDay';
import {mosaicEligible,mosaicPixel} from '../utils/parkAtmosphere';
import {visualBudget,smoothCost} from '../utils/visualBudget';
import {presentationDuration,homeBoardEvent,tossRecipient,mascotProfile,franchiseCheers} from '../utils/ballparkPresentation';
import {contrastInk} from '../utils/ballparkCulture';
import {personality,visitActivity,parkGreeting,fireworksPhase,teamDisplayColor} from '../utils/parkVisit';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {getTeamColorsByAbbr,TEAM_COLOR_BASE_MAP} from '../config/teamColors';
import {sponsorCatalog} from '../utils/networkCulture';
import {crowdSeats,seatedTarget,tripPath,pathLength,tripPose,pointOnPath,ease,crowdBreak,stretchActive,breakProgram,sponsorLineup,sponsorBlock,souvenirEvent,winningSide,chance,crowdHash,fanSignText,giveawayProp} from '../utils/crowdExperience';
const brandPalette=abbr=>{const base=TEAM_COLOR_BASE_MAP[abbr==='AZ'?'ARI':abbr==='ATH'?'OAK':abbr];const colors=getTeamColorsByAbbr(abbr);return {...colors,main:base?.primary||colors.main,alt:base?.accent||colors.alt,text:'#fff',abbr}};
const W=812,H=460,SKY_PAD=66,skins=['#e8be98','#a77555','#ebd0b7','#78503b','#c9936e','#694b3d'],neutral=['#b9c3ca','#7e8796','#c8b8a5','#505c6b','#ece6d8'];
const rr=(c,x,y,w,h,r,fill)=>{c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
const circle=(c,x,y,r,fill)=>{c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
function line(c,x,y,a,b,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
function txt(c,str,x,y,size=12,color='#fff',weight=700){c.font=`${weight} ${size}px system-ui,sans-serif`;c.fillStyle=color;c.textAlign='center';c.fillText(String(str??'').replace(/\b(?:undefined|null)\b/gi,'').trim()||'NMLB',x,y)}
function fitted(c,str,x,y,max,size=11,color='#fff'){c.font=`800 ${size}px system-ui`;while(c.measureText(str).width>max&&size>5){size--;c.font=`800 ${size}px system-ui`;}txt(c,str,x,y,size,color,800)}
function person(c,s,x,y,palette,{stand=0,arms=0,sway=0,walk=0,carrying=false,flag=false,towel=false,phone=false,sad=false,ball=false,alpha=1,shirtOverride=null,merch=-1,number=null,prop=null,talk=false,sleepy=false,eating=false,umbrella=false,coat=false,clap=null,wide=false,rippleCard=null,shoppingBag=false,foodKind=0,mealFraction=1}={}){
 const outfit=fanOutfit(palette?.wardrobe,s);const appearance=fanAppearance(s,palette?.wardrobe?.abbr||palette?.abbr);if(outfit)palette=outfit.palette;
 const color=shirtOverride||outfit?.shirt||(s.side==='neutral'?neutral[s.look%neutral.length]:(s.side==='away'?[palette.main,'#a7a9ad',palette.alt,'#c9cace',palette.main]:[palette.main,palette.main,palette.alt,'#e9e4da',palette.alt,palette.main,'#81858a'])[s.look%(s.side==='away'?5:7)]),skin=appearance.skin;
 c.save();c.globalAlpha=alpha;c.translate(x+sway,y-stand);c.rotate(sway*.015);const child=appearance.child;c.scale(appearance.build,appearance.height);
 c.fillStyle='#0a102650';c.beginPath();c.ellipse(0,8+stand,6,2,0,0,Math.PI*2);c.fill();
 line(c,-2,4,-3+walk,9,appearance.pants,2.5);line(c,2,4,3-walk,9,appearance.pants,2.5);
 rr(c,-4.6,-2,9.2,10,2.8,color);const trim=outfit?.palette?.alt||palette.alt||'#fff';const kind=outfit?.kind;if(kind==='JERSEY'){line(c,0,-1,0,7,trim,.65);line(c,-4,0,-2,0,trim,1);line(c,2,0,4,0,trim,1);for(let i=2;i<8;i+=2)circle(c,0,i,.45,trim);}else if(kind==='HOODIE'){rr(c,-4,-3,8,3,1,trim);rr(c,-2.5,4,5,2.6,1,trim+'99');}else if(kind==='JACKET'){line(c,0,-2,0,7,trim,.85);line(c,-4,6,4,6,trim,.8);}else if(kind==='TANK'){line(c,-3,-1,-2,2,trim,1);line(c,3,-1,2,2,trim,1);}if(outfit?.label&&outfit.kind!=='JERSEY')txt(c,outfit.label,0,3.8,outfit.label.length>4?2.2:3,contrastInk(color),800);if(kind==='JERSEY')txt(c,outfit.label||'',0,3.5,3,contrastInk(color),800);if(s.commissioner){rr(c,-4.5,0,9,2,0,'#edc978');txt(c,'NMLB',0,5,3.2,'#fff1bc',900);circle(c,3,-.4,1.25,'#fff0a4');}if(coat){rr(c,-5.2,-2,10.4,11,2,color);line(c,0,-2,0,7,'#d9d9d9',.8);}if(!outfit&&s.look%4===0)line(c,0,-1,0,6,'#e7e7e7aa',.7);if(!outfit&&s.side==='away'){rr(c,-4.5,0,9,2,0,palette.alt);txt(c,palette.abbr||'',0,4,3.2,contrastInk(color),800);}
 circle(c,sleepy?1.5:0,sleepy?-4:-5.8,3.5,skin);if(outfit?!outfit.hat:s.look%3===1){c.fillStyle=appearance.hair;c.beginPath();c.arc(0,-7,3.5,Math.PI,Math.PI*2);c.fill();if(appearance.hairStyle===2||appearance.hairStyle===4){rr(c,-4,-7,2,6,1,c.fillStyle);rr(c,2,-7,2,6,1,c.fillStyle);}if(appearance.hairStyle===3)for(let i=-3;i<=3;i+=2)circle(c,i,-8,1.6,appearance.hair);}else{c.fillStyle=outfit?.hat||color;c.beginPath();c.arc(0,-6.5,3.7,Math.PI,Math.PI*2);c.fill();rr(c,-3.8,-7,9.4,1.8,.8,outfit?.hat||color)}if(appearance.glasses){line(c,-3,-6,3,-6,'#252b35',1.4);line(c,-3,-5,-.7,-5,'#252b35',1.1);line(c,.7,-5,3,-5,'#252b35',1.1);}
 if(merch===0&&!s.commissioner){rr(c,-4,-10,8,4,1,palette.main);rr(c,-4,-7,10,1.5,.7,palette.alt)}
 if(merch===2&&!outfit){rr(c,-4.6,-2,9.2,10,2,shirtOverride||palette.main);txt(c,String(number??(1+s.look%99)),0,5,5.4,contrastInk(shirtOverride||palette.main),900)}
 const raise=sad?7:arms;
 line(c,-3.5,0,clap!==null?-1-5*clap:wide?-10:-6,5-raise,skin,1.7);line(c,3.5,0,clap!==null?1+5*clap:wide?10:6,5-raise,skin,1.7);
 if(carrying){const fy=eating?-6:1;const size=Math.max(.35,Math.min(1,mealFraction));
  line(c,3,0,6,fy+3,skin,1.8);
  if(foodKind===1){rr(c,4,fy,5.5,8,1,'#f3eee1');rr(c,4,fy+2,5.5,3,0,palette.main);line(c,7,fy,8,fy-4,'#f5e9b6',1);}
  else if(foodKind===2){rr(c,3,fy+1,7,7,1,'#d94c42');for(let k=0;k<4;k++)circle(c,4+k*1.6,fy+1,1.7*size,'#fff0ac');}
  else{rr(c,3,fy,8*size,4.5,2,'#e8cb91');rr(c,4,fy+1,6*size,2,1,'#af4c37');}
 }
 if(shoppingBag){rr(c,-11,2,7,9,1,'#e9d9b7');line(c,-9,2,-9,-1,'#e9d9b7',1);line(c,-9,-1,-6,2,'#e9d9b7',1);}
 if(phone)rr(c,4,-3,3.5,5,1,'#b6e1ff');if(!carrying&&!phone&&!flag&&!towel&&!prop&&s.look%31===0){rr(c,-7,-7,3.5,5,1,'#252934');rr(c,-3,-7,3.5,5,1,'#252934');line(c,-5,-5,-2,-5,'#89919d');}if(!carrying&&!phone&&!flag&&!towel&&!prop&&s.look%47===0){rr(c,5,-8,4,9,1,'#f6db9e');line(c,7,-8,7,-14,'#f6db9e',2);}if(!phone&&!carrying&&!flag&&!towel&&s.look%29===0){rr(c,-7,2,6,5,1,'#e9dfbc');line(c,-4,2,-4,7,'#8f897b',.7);}if(s.look%37===0&&!phone&&!flag&&!towel){rr(c,-4,-7,8,3,1,'#252c35');line(c,-1,-7,-1,-4,'#9da4a8',.6);}
 if(flag){line(c,6,5-raise,6,-17,palette.alt||'#fff',1.2);c.fillStyle=palette.main;c.beginPath();c.moveTo(6,-17);c.quadraticCurveTo(12,-20+sway,18,-15);c.lineTo(18,-8);c.quadraticCurveTo(12,-12-sway,6,-10);c.fill();txt(c,palette.abbr||'',12,-12,4.5,palette.text||'#fff',800)}
 if(rippleCard){rr(c,-6,-13,12,10,1,rippleCard);line(c,-4,0,-5,-4,skin,1.5);line(c,4,0,5,-4,skin,1.5);}
 if(towel){c.fillStyle=palette.main;c.beginPath();c.moveTo(6,-4);c.quadraticCurveTo(15,-12+sway,17,-5);c.lineTo(9,-1);c.fill()}
 if(prop){c.save();c.translate(7,0);if(prop==='pennant'){line(c,0,4,0,-12,'#eee2cd',1);c.fillStyle=palette.alt;c.beginPath();c.moveTo(0,-12);c.lineTo(11,-9);c.lineTo(0,-5);c.fill()}else if(prop==='trophy'){rr(c,-3,-7,7,6,2,'#eac35b');line(c,0,-2,0,3,'#eac35b',2);rr(c,-4,3,8,2,1,'#b48b32');}else if(prop==='bobble'){circle(c,0,-6,3.5,skin);rr(c,-2,-3,4,6,1,palette.main);rr(c,-4,3,8,2,1,'#b9a16d');}else if(prop==='towel'||prop==='shirt'){rr(c,-3,-6,9,9,1,palette.main);line(c,-1,-3,4,-3,'#fff',1);}else if(prop==='cap'){circle(c,0,-2,4,palette.main);rr(c,-3,-1,9,2,1,palette.alt);}else{rr(c,-4,-7,8,11,1,'#f5e4bb');rr(c,-2,-5,4,5,1,palette.main);}c.restore();}
 if(talk)line(c,4,0,9,-3,skin,1.8);if(sleepy){txt(c,'z',7,-10,5,'#e7e8ef');}if(umbrella){line(c,5,2,5,-15,'#c9c9c9',1);c.fillStyle=color;c.beginPath();c.arc(5,-14,9,Math.PI,2*Math.PI);c.fill();}
 if(ball)circle(c,6,-10,2.7,'#fff9e9');c.restore();
}
function drawMascot(c,x,y,profile,palette,clock,reduced){const bob=reduced?0:Math.sin(clock/190)*2,shape=profile.shape;const main=palette.main,light='#e4d4b8';c.save();c.translate(x,y-bob);c.scale(1.25,1.25);line(c,-4,8,-6,15,'#d9d7ca',4);line(c,4,8,6,15,'#d9d7ca',4);rr(c,-8,-1,16,12,5,main);line(c,-6,0,-13,-5-bob,main,5);line(c,6,0,13,2+bob,main,5);circle(c,0,-8,8,main);if(['bear','cat','dog','fox','ram','elephant'].includes(shape)){circle(c,-6,-14,4,main);circle(c,6,-14,4,main);}if(shape==='ram'){circle(c,-9,-9,4,light);circle(c,9,-9,4,light);}if(shape==='bird'||shape==='fish'){c.fillStyle='#efbc64';c.beginPath();c.moveTo(-3,-7);c.lineTo(10,-5);c.lineTo(-3,-2);c.fill();}else{rr(c,-4,-8,8,5,2,light);circle(c,0,-7,1.5,'#25282e');}if(shape==='elephant')line(c,0,-6,2,3,main,5);if(shape==='cowboy'||shape==='pirate'){rr(c,-10,-17,20,3,1,'#29252a');rr(c,-5,-22,10,6,1,'#29252a');}if(shape==='alien'){line(c,0,-15,0,-21,'#d7d9d2');circle(c,0,-22,2,'#d7d9d2');}circle(c,-3,-10,1.2,'#151c25');circle(c,3,-10,1.2,'#151c25');txt(c,palette.abbr||'',0,6,6,contrastInk(main),900);c.restore();}
function board(c,a,x,y,w,h){rr(c,x,y,w,h,3,a?.brandBase||'#58388a');fitted(c,(a?.name||'NMLB NETWORK').toUpperCase(),x+w/2,y+h*.66,w-8,10,a?.brandAccent||'#e2d1ff');}
function background(plan,game,ads){const cv=document.createElement('canvas');cv.width=W*2;cv.height=H*2;const c=cv.getContext('2d');c.scale(2,2);const sky=plan.sky==='day'?['#91c8e6','#d7e5e5']:plan.sky==='sunset'?['#754c78','#e9a17b']:['#141a32','#354560'];const gr=c.createLinearGradient(0,0,0,110);gr.addColorStop(0,sky[0]);gr.addColorStop(1,sky[1]);c.fillStyle=gr;c.fillRect(0,0,W,H);if(plan.sky!=='night')circle(c,710,plan.sky==='day'?24:64,19,'#ffdfab');
 const joined=venueProfile(plan.homeAbbr).mountains;c.save();if(joined)c.translate(0,-SKY_PAD);
 for(const sh of landscapeShapes(plan.homeAbbr,plan.sky,W,joined?SKY_PAD+102:102)){c.fillStyle=sh.fill;if(sh.type==='rect')c.fillRect(sh.x,sh.y,sh.w,sh.h);else if(sh.type==='circle')circle(c,sh.x,sh.y,sh.r,sh.fill);else{c.beginPath();sh.points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}}c.restore();
 const project=plan.market?.state?.construction;
 const deck=plan.market?.state?.capacityIncrease||0;
 if(deck){
  const active=plan.market.working;
  [[47,221],[544,221]].forEach(([x,w])=>{
   rr(c,x,48,w,38,4,'#263247');
   for(let i=0;i<3;i++){
    const y=55+i*9;
    rr(c,x+5,y,w-10,6,2,active?'#68626c':(i%2?'#63537c':'#78698c'));
    for(let j=0;j<16;j++){
     const px=x+12+j*(w-22)/15;
     if(active)line(c,px,y-3,px,y+7,'#efbd58',1);
     else {circle(c,px,y,1.5,'#dac9d9');line(c,px,y+2,px,y+5,'#a78cbc',2);}
    }
   }
   line(c,x+5,84,x+w-5,84,active?'#edb145':'#dac1ef',2);
   if(active)for(let j=0;j<9;j++)line(c,x+7+j*23,86,x+16+j*23,78,'#edb145',1.5);
  });
  if(project&&plan.market.working)fitted(c,'UPPER DECK · CONSTRUCTION',161,94,194,6,'#fff2c2');
 }
 for(const x of [24,788]){line(c,x,94,x,10,'#8a9aa6',3);rr(c,x-18,9,36,13,3,plan.sky==='day'?'#bec8cd':'#fff1c2')}
 const layout=seatingLayout(plan),profile=venueProfile(plan.homeAbbr),arch=venueArchitecture(plan.homeAbbr);rr(c,8,96,W-16,249,9,'#252e39');for(const tier of layout.tiers){rr(c,20,tier.top,W-40,tier.bottom-tier.top,4,tier.name==='CLUB BOXES'?'#665947':'#3d4858');for(const section of layout.sections){rr(c,section.left+8,tier.top+2,section.width-16,tier.bottom-tier.top-4,3,tier.name==='CLUB BOXES'?'#4c4845':'#343f4e');if(tier.name==='CLUB BOXES'){line(c,section.left+10,tier.top+2,section.right-10,tier.top+2,'#ddbe83',2);line(c,section.left+section.width/2,tier.top+3,section.left+section.width/2,tier.bottom-2,'#aa9578',1);}}txt(c,tier.name,406,tier.top-2,7,'#f3e4c5');}
 // Venue-specific architectural fascia, above seating and outside the animated aisle paths.
 for(const section of layout.sections){const x=section.left+7,w=section.width-14;const y=96; c.fillStyle=arch.accent;c.beginPath();c.moveTo(x,y);if(arch.roof==='gable'){c.lineTo(x+w*.48,y-arch.height);c.lineTo(x+w,y);}else if(arch.roof==='curved'){c.quadraticCurveTo(x+w/2,y-arch.height*1.6,x+w,y);}else if(arch.roof==='cornice'){c.lineTo(x,y-5);c.lineTo(x+w,y-5);c.lineTo(x+w,y);}else{c.lineTo(x+w*.16,y-arch.height);c.lineTo(x+w,y-6);c.lineTo(x+w,y);}c.closePath();c.fill();line(c,x,y,x+w,y,arch.trim,2);}
 for(const x of [...layout.sections.map(s=>s.left),layout.sections.at(-1).right]){rr(c,x-5,111,10,225,2,'#687380');for(const y of layout.rows)line(c,x-5,y,x+5,y,'#9da5aa',.8);}
 for(const section of layout.sections){txt(c,`SEC ${101+section.index}`,section.left+section.width/2,106,7,'#e5e8e9');line(c,section.left+7,114,section.left+7,335,plan.teamColor||'#737982',.8);}for(const y of layout.tiers.slice(0,2).map(t=>t.bottom+3)){rr(c,12,y,W-24,7,1,'#78828a');line(c,13,y+1,W-13,y+1,'#c1c5c8',1);}if(profile.theme==='classic'||profile.theme==='brick')for(const section of layout.sections)line(c,section.left+2,99,section.left+2,110,'#d6c2a3',4);if(profile.theme==='modern'||profile.theme==='evergreen')line(c,16,98,W-16,98,'#8eabb6',4);rr(c,0,337,W,45,1,'#434b58');line(c,0,350,W,350,'#79818a',1);txt(c,'GATES  /  CONCOURSE  /  TEAM STORE',406,374,10,'#d7dbe1');
 c.fillStyle='#356c48';c.beginPath();c.moveTo(0,381);c.quadraticCurveTo(W/2,414,W,381);c.lineTo(W,H);c.lineTo(0,H);c.fill();
 rr(c,255,8,302,75,7,'#151a24');txt(c,'NMLB · '+String(plan.parkName||'BALLPARK').toUpperCase(),406,22,10,teamDisplayColor(plan.teamColor));
 board(c,ads[0],45,18,200,28);board(c,ads[4],567,18,200,28);
 for(let i=0;i<3;i++)board(c,plan.deals?[ads[0],ads[2],ads[4]][i]:ads[i+1],26+i*254,82,249,19);
 return cv;}
export default function StadiumCrowd(props){const {plan,home,away,unified}=props;const canvas=useRef(null),latest=useRef(props),syncActive=useRef(null),diagnostics=useRef(null);const [inspection,setInspection]=useState(null);const [failure,setFailure]=useState(null);const seats=useMemo(()=>{const base=crowdSeats(plan);if(!unified)return base;const wings=[];for(const wing of ['left','right'])for(let r=0;r<7;r++)for(let c=0;c<20;c++){const t=(c+.5)/20;if(Math.abs(t-.29)<.035||Math.abs(t-.65)<.035)continue;const i=400+wings.length,source=base[(i*17+31)%400];wings.push({...source,i,r,c,wing,section:wing==='left'?4:5,look:crowdHash(plan.key+':wing:'+i),regular:false,commissioner:false});}return [...base,...wings];},[Boolean(unified),plan.key,plan.homeShare,plan.awayShare,plan.neutralShare,plan.previewAwayGroup]);const residents=useMemo(()=>regulars(props.data,home,away,seats),[seats,props.data?.games,props.data?.seasonHistory,props.data?.activeSeasonName,props.data?.leagueExtras?.nmlbAutonomy,home.id,away.id]);
 const archiveMoment=useMemo(()=>{
  const date=String(props.game?.date||'');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return '';
  for(const season of props.data?.seasonHistory||[]){
   const match=(season.games||[]).find(g=>g.status==='Final'&&g.date?.slice(5)===date.slice(5)&&
    [g.awayTeamId,g.homeTeamId].includes(home.id)&&(g.championshipClinched||g.seriesClinched||g.walkoffVerified&&g.walkoff));
   if(match)return `ON THIS DAY · ${season.seasonName||season.name} · ${match.championshipClinched?'CHAMPIONSHIP CLINCHER':match.seriesClinched?'SERIES CLINCHER':'WALK-OFF FINAL'}`;
  }
  return '';
 },[props.game?.date,props.data?.seasonHistory,home.id]);
 const merchCatalog=useMemo(()=>buildMerch(props.data||{},props.data?.teams||[home,away]),[props.data?.teams,props.data?.seasonHistory,props.data?.activeSeasonName,props.data?.presentationOffseason,props.data?.leagueExtras?.retiredNumbers,home.id,away.id]);
 const triviaBank=useMemo(()=>buildTriviaBank(props.data||{},home,away),[props.data?.teams,props.data?.seasonHistory,props.data?.activeSeasonName,home.id,away.id]);
 const holidayTrivia=useMemo(()=>legacyTrivia(props.data,plan,props.game),[props.data?.seasonHistory,props.data?.teams,props.data?.activeSeasonName,plan.season,props.game?.seasonName]);
 latest.current={...props,residents,archiveMoment,holidayTrivia,triviaBank,visibleSeats:latest.current.visibleSeats}
 const watched=residents.get(inspection?.i)
 const seatedRegulars=seats.filter(s=>residents.has(s.i)&&seatedTarget(s,plan,props.ops)&&!visitActivity(s,props.game,props.now||Date.now()).shopping)
 useEffect(()=>setInspection(null),[plan.key])
 const palette=useMemo(()=>({home:brandPalette(home.abbr),away:brandPalette(away.abbr),neutral:{main:'#aab5be',alt:'#eee',abbr:'NMLB'}}),[home.abbr,away.abbr]);
 const fanPalette=useMemo(()=>({home:{...palette.home,wardrobe:makeFanWardrobe(home.abbr,props.game?.homeLook,Boolean(plan.playoff),merchCatalog,plan.key,props.game?.appearanceConfig)},away:{...palette.away,wardrobe:makeFanWardrobe(away.abbr,props.game?.awayLook,Boolean(plan.playoff),merchCatalog,plan.key,props.game?.appearanceConfig)},neutral:{...palette.neutral,wardrobe:leagueWardrobe(merchCatalog,plan.key,props.game?.appearanceConfig)}}),[palette,merchCatalog,plan.key,props.game?.homeLook?.mode,props.game?.homeLook?.index,props.game?.awayLook?.mode,props.game?.awayLook?.index,plan.playoff,props.game?.appearanceConfig]);
 latest.current.fanPalette=fanPalette;
 useEffect(()=>{const cv=canvas.current,c=cv?.getContext('2d');if(!c)return;const motion=window.matchMedia('(prefers-reduced-motion: reduce)');let frame=0,visible=true,stopped=false,lastDraw=0,last=performance.now(),clock=0,nextTrip=800,breakKey='',breakAt=0,eventKey='',eventAt=0,souvenir=null,adsKey='',adsOld=null,adsNew=null,adAt=0,staticBg=null,staticHorizon=null,lastSky='',lastStatus='',finalAt=0;let vendorSeat=null,vendorRound=-1,unifiedLayer=null,unifiedKey='';const situationState={key:"",at:null};const bags=new Set(),trips=new Map(),visibility=new Map(),carry=new Set(),departed=new Set(),poseMemory=new Map(),present=new Set();let crowdInitialized=false,nextFlow=0;const mosaicStoreKey=(legacyPresentation(plan,props.game)?'nmlb-legacy-card-stunt:':'nmlb-card-stunt:')+plan.key;let mosaicAt=-Infinity,mosaicPlayed=false,mosaicCards=[],mosaicMode='',mosaicSide='home',mosaicAttempt=-Infinity,lastMosaicPreview=null;try{mosaicPlayed=sessionStorage.getItem(mosaicStoreKey)==='1';}catch{}let serial=0,lastProgram='',cameraKey='',cameraSeat=null;const meals=new Map(),souvenirOwners=new Set(),momentsSeen=new Set(),catchLocks=new Map(),cameraLocks=new Map(),entertainmentState=newEntertainmentState();let reservedCameraIds=new Set();try{const saved=JSON.parse(sessionStorage.getItem(`nmlb-traditions:${plan.key}`)||"[]");if(Array.isArray(saved)&&!latest.current.diagnostics)entertainmentState.played=saved;}catch{}let tossScene=null,tossKey="",heldEvent=null,raffleAge=-1,raffleSeat=null,rafflePhase='',raffleSaved=-1,raffleFinish=raffleArrival,raffleRoute=null,unifiedMosaicStart=0;const mascot=mascotProfile(home.abbr);const emitMoment=(id,text,game,observation)=>{if(momentsSeen.has(id))return;momentsSeen.add(id);if(observation&&!latest.current.diagnostics)recordFanObservation(plan.key,{id,phase:game.inningStatus||`${game.half||'Top'} ${game.inning||1}`,season:plan.season,...observation});latest.current.onMoment?.({id,phase:game.inningStatus||`${game.half||"Top"} ${game.inning||1}`,text,simulated:true});};
 const observe=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;if(visible){last=performance.now();lastRaf=0;rafGap=16;wake();}else{cancelAnimationFrame(frame);frame=0;}}):null;
 if(observe)observe.observe(cv);
 let average=0,frames=0,sampleAt=0,dealCache={},lastRaf=0,rafGap=16,slowUntil=0;function wake(){if(!stopped&&!frame&&visible&&!document.hidden&&latest.current.active!==false)frame=requestAnimationFrame(t=>{const before=performance.now();if(lastRaf&&t-lastRaf<500)rafGap=rafGap*.90+(t-lastRaf)*.10;lastRaf=t;if(rafGap>27||average>8)slowUntil=t+8000;try{draw(t);if(lastDraw===t){average=smoothCost(average,performance.now()-before);frames++;if(!sampleAt)sampleAt=t;if(t-sampleAt>=1000){if(diagnostics.current)diagnostics.current.textContent=`${Math.round(frames*1000/(t-sampleAt))} FPS · ${average.toFixed(1)} ms draw · Grandstand`;frames=0;sampleAt=t;}}}catch(error){stopped=true;cancelAnimationFrame(frame);frame=0;setFailure(error);}})}
 function onVisibility(){if(document.hidden){cancelAnimationFrame(frame);frame=0;}else{last=performance.now();lastRaf=0;rafGap=16;wake();}}
 function draw(now){frame=0;if(stopped||document.hidden||!visible||latest.current.active===false)return;wake();const reduced=motion.matches;const budget=visualBudget(latest.current.quality,reduced,now<slowUntil?Math.max(average,9):average);if(now-lastDraw<budget.interval-1)return;const dt=Math.min(100,now-last);last=now;lastDraw=now;clock+=dt;
 const {plan,ops,game,signs,effects,celebration,sky,atmosphere,flags=[],scores=[],culture={},strikeouts=[],pregame,fireworksShow,now:uiNow}=latest.current;const wallNow=fireworksShow?Date.now():uiNow;const actualSky=sky||plan.sky;const rainy=game.status==='Delay'&&/rain|weather/i.test(game.delayReason||'');const temp=Number(String(plan.weather||'').match(/\d+/)?.[0])||65;const breaking=crowdBreak(game),stretch=stretchActive(game),final=game.status==='Final',winner=winningSide(game);const dogHolding=final&&dogPostgameHold(plan,game,wallNow||Date.now());const k=breaking?game.inningStatus:'';if(k!==breakKey){breakKey=k;breakAt=clock;}
 if(lastStatus!==game.status){if(final)finalAt=clock;lastStatus=game.status;}
 const block=sponsorBlock(game);const data=latest.current.data;const season=game.seasonName||data?.activeSeasonName;if(dealCache.data!==data||dealCache.season!==season||dealCache.plan!==plan.deals){dealCache={data,season,plan:plan.deals,deals:data?activeSponsorships(data,home.id,season):plan.deals};}const deals=dealCache.deals;const key=JSON.stringify([home.id,block,deals?.map(d=>[d.companyId,d.placement])]);const lineup=adsNew&&adsKey===key?adsNew:sponsorLineup({...plan,deals},game,sponsorCatalog);if(key!==adsKey||actualSky!==lastSky){adsOld=staticBg;adsNew=lineup;adsKey=key;adAt=clock;if(!unified){staticBg=background({...plan,sky:actualSky,teamColor:palette.home.main,homeAbbr:home.abbr},game,lineup);if(actualSky!==lastSky||!staticHorizon){staticHorizon=document.createElement('canvas');staticHorizon.width=W;staticHorizon.height=SKY_PAD;const hc=staticHorizon.getContext('2d');if(venueProfile(home.abbr).mountains){for(const sh of landscapeShapes(home.abbr,actualSky,W,SKY_PAD+102).filter(s=>s.type==='polygon')){hc.fillStyle=sh.fill;hc.beginPath();sh.points.forEach(([x,y],i)=>i?hc.lineTo(x,y):hc.moveTo(x,y));hc.closePath();hc.fill();}}}}lastSky=actualSky;}
 if(celebration?.id&&String(celebration.id)!==eventKey){eventKey=String(celebration.id);eventAt=clock;heldEvent=celebration;souvenir=effects?souvenirEvent(plan,game,ops):null;}
 const currentId=String(game.fieldState?.socialEvent?.id||''),cueId=String(game.fieldState?.cueEvent?.id||'');if(!celebration&&heldEvent&&!final&&clock-eventAt>=presentationDuration(heldEvent)&&eventKey!==currentId&&eventKey!==cueId){heldEvent=null;souvenir=null;}
 if(final&&!celebration&&heldEvent&&eventKey!==String(game.ballparkFinalAt)){heldEvent=null;souvenir=null;}
 const anticipation=game.status==='Delay'?null:homerAnticipation(game.fieldState?.socialEvent,Date.now());if(anticipation&&final&&heldEvent&&heldEvent.type!=='homerun')eventAt=clock;const eventAge=heldEvent?.type==='homerun'?Math.max(0,Date.now()-Number(heldEvent.id)-HOMER_REVEAL_MS):clock-eventAt,celebrating=effects&&Boolean(heldEvent)&&!anticipation&&eventAge<presentationDuration(heldEvent);const activeEvent=celebrating&&game.status!=='Delay'?heldEvent:null;const boardEvent=homeBoardEvent(activeEvent);if(celebrating||game.status==='Delay')breakAt+=dt;
 if(!celebrating&&eventAge>7500)souvenir=null;
 if(!breaking||game.status==='Delay'){tossScene=null;}else if(effects&&!celebrating){const at=Number(game.fieldState?.breakPresentationAt||0),id=`toss:${at}`,age=Date.now()-at;if(at&&age>=3500&&age<9500&&tossKey!==id){tossKey=id;tossScene=tossRecipient(plan,game,ops);}}
 const tossAge=tossScene?Date.now()-tossScene.at:Infinity;if(tossScene&&tossAge>=1700&&tossAge<7000){souvenirOwners.add(tossScene.seatId);emitMoment(tossScene.id,'A spectator caught an inning-end souvenir baseball.',game);}

 // Small bounded sample of pedestrians; rows are reserved while a trip is active.
 for(const [id,t] of trips){if(t.route?!sceneTripAt(t,clock):tripPose(t,clock).done){trips.delete(id);if(t.kind==='food'){carry.add(id);meals.set(id,clock);}if(t.kind==='store'){bags.add(id);t.seat.newPurchase=true;}if(t.kind==='arrival'){present.add(id);departed.delete(id);if(t.stopKind==='food'){carry.add(id);meals.set(id,clock);}if(['store','dugout-store'].includes(t.stopKind)){bags.add(id);t.seat.newPurchase=true;}}else if(t.oneWay){departed.add(id);present.delete(id);}}}
 const desired=seats.filter(s=>s.commissioner&&!final&&ops.inside>0||seatedTarget(s,plan,unified?{...ops,seated:ops.inside}:ops));
 const desiredIds=new Set(desired.map(s=>s.i));
 if(unified){
  const warming=['Warmup','Not Started'].includes(game.status);
  if(!crowdInitialized){crowdInitialized=true;if(!warming&&!final)for(const s of desired)present.add(s.i);if(final&&game.ballparkFinalAt&&Date.now()-Number(game.ballparkFinalAt)<(fireworksShow?270000:150000)){for(const s of desired)present.add(s.i);}}
  if(clock>=nextFlow){
   const flowSeed=plan.key+":flow:"+serial++;
   nextFlow=clock+(warming?100:220)+chance(flowSeed)* (warming?240:480);
   const layout=latest.current.unified;
   const activeFlow=Array.from(trips.values()).filter(t=>t.oneWay).length;
   const candidates=seats.filter(s=>!trips.has(s.i)&&s.i!==raffleSeat?.i&&(!s.commissioner||!present.has(s.i)||final)&&!reservedCameraIds.has(s.i)&&(final?present.has(s.i)&&(!fireworksShow)&&!dogHolding&&clock-finalAt> (s.side===winner?Math.max(18000+(game.walkoff?15000:0),atmosphere?.result?.level>=3?atmosphere.result.duration:0):atmosphere?.result?.level>=3?14000:7000)+(personality(s)==='Diehard'?12000:0)+chance(plan.key+':linger:'+s.i)*16000:present.has(s.i)?!desiredIds.has(s.i):desiredIds.has(s.i)));
   // Interleave sections so arrivals and exits are distributed across the park.
   const groupRank=s=>s.commissioner?-1:crowdHash(plan.key+':flow:'+s.section+':'+s.r+':'+Math.floor(s.c/4));
   candidates.sort((a,b)=>groupRank(a)-groupRank(b)||a.c-b.c);
   let batchIndex=0;
   for(const seat of candidates.slice(0,Math.max(0,Math.min(warming?10+Math.floor(chance(flowSeed+'burst')*17):3+Math.floor(chance(flowSeed+'burst')*8),(warming?240:96)-activeFlow)))){
    const arriving=!present.has(seat.i),route=layout.path(seat,'exit');
    if(!route||route.length<2)continue;
    const path=arriving?[...route].reverse():route;
    departed.delete(seat.i);
    const identity=plan.key+':journey:'+seat.i;
    const speed=.83+chance(identity+':speed')*.34;
    const preference=personality(seat),roll=chance(identity+':stop');
    const explore=warming&&pregame!=='STARTING LINEUPS'&&arriving;
    let stopKind='seat';
    if(explore){
     if(seat.commissioner||preference==='Diehard'&&roll<.78)stopKind='food';
     else if(roll>.82&&roll<.97)stopKind='dugout-store';
     else if(preference==='Photographer'&&roll<.65)stopKind='photo';
     else if(preference==='Foodie'&&roll<.7)stopKind='food';
     else if(preference==='Collector'&&roll<.6)stopKind='store';
     else if(roll<.12)stopKind='plaza';else if(roll<.26)stopKind='food';else if(roll<.34)stopKind='restroom';else if(roll<.41)stopKind='store';else if(roll<.47)stopKind='photo';
    }
    const legs=arriving&&stopKind!=='seat'?arrivalItinerary(layout,seat,path,stopKind,speed):null;
    const groupDelay=Math.floor(batchIndex++/4)*190+chance(identity+':delay')*280;
    trips.set(seat.i,{seat,route:path,legs,stopKind,kind:arriving?'arrival':'exit',started:clock+groupDelay,duration:legs?itineraryDuration(legs):sceneWalkDuration(path)/speed,hold:0,oneWay:true,laneOffset:(chance(identity+':lane')-.5)*9,gateX:layout.gate.x});
   }
  }
 }
 const occupied=unified?seats.filter(s=>present.has(s.i)):desired;
 const commissioner=occupied.find(s=>s.commissioner&&!trips.has(s.i)&&!departed.has(s.i));const commissionerPoint=commissioner&&unified?latest.current.unified.position(commissioner):null;if(commissionerPoint){cv.dataset.nickyX=String(commissionerPoint.x/sceneWidth);cv.dataset.nickyY=String(commissionerPoint.y/sceneHeight);}else{delete cv.dataset.nickyX;delete cv.dataset.nickyY;}latest.current.visibleSeats=occupied.filter(s=>!trips.has(s.i)&&!departed.has(s.i));if(commissioner&&game.status==='Live'&&Number(game.inning)>=1&&clock>=8000&&!latest.current.diagnostics){emitMoment(`commissioner:${plan.key}`,'Commissioner Nicky was spotted in the stands.',game,{kind:'commissioner',seatId:commissioner.i});}
 for(const [id,at] of meals)if(clock-at>(unified?90000:25000)){meals.delete(id);carry.delete(id);}
 const raffle=raffleFor(plan,game);
 if(!raffle?.winning&&latest.current.diagnostics){raffleAge=-1;raffleSeat=null;rafflePhase='';}
 if(raffle?.winning&&raffleAge<0&&(!final||game.dayRaffle?.winning)){
  const saved=latest.current.diagnostics?null:raffleProgress(plan.key);
  const availableRaffle=occupied.filter(s=>!trips.has(s.i)&&!departed.has(s.i));const eligible=(availableRaffle.length?availableRaffle:occupied.length?occupied:seats).filter(s=>!s.commissioner);
  raffleSeat=seats.find(s=>s.i===(game.dayRaffle?.winnerSeat??saved?.seat))||eligible[raffle.seed%eligible.length];
  raffleRoute=unified?latest.current.unified.path(raffleSeat,'raffle'):null;
  raffleFinish=raffleRoute?raffleDeparture+sceneWalkDuration(raffleRoute):raffleArrival;
  raffleAge=saved?.elapsed??0;
  if(saved&&raffleAge>raffleDeparture){
   const priorArrival=saved.arrival||raffleArrival;
   const travel=raffleAge>=priorArrival?1:(raffleAge-raffleDeparture)/Math.max(1,priorArrival-raffleDeparture);
   raffleAge=raffleDeparture+travel*(raffleFinish-raffleDeparture)+Math.max(0,raffleAge-priorArrival);
  }
  trips.delete(raffleSeat.i);
  departed.delete(raffleSeat.i);
  emitMoment(`raffle:${plan.key}`,`Winning ticket ${raffle.winning} · $${raffle.prize.toLocaleString()} simulated prize.`,game);
 }
 if(raffleSeat&&raffleAge>=0){
  if(game.status!=='Delay')raffleAge=Math.min(raffleFinish+raffleEnd-raffleArrival,raffleAge+dt);
  const phase=raffleStage(raffleAge,raffleFinish);
  if(phase!==rafflePhase){
   rafflePhase=phase;
   latest.current.onRafflePhase?.({key:plan.key,phase,winning:raffle.winning,section:101+raffleSeat.section,claimed:raffleAge>=raffleFinish});
  }
  if(raffleAge<raffleFinish&&!departed.has(raffleSeat.i)&&raffleAge>=30000){departed.add(raffleSeat.i);present.delete(raffleSeat.i);}
  if(raffleAge>=raffleFinish)emitMoment(`raffle-claim:${plan.key}`,`Ticket ${raffle.winning} reached the plaza prize desk and claimed $${raffle.prize.toLocaleString()}. Congratulations!`,game);
  const second=Math.floor(raffleAge/1000);
  if(!latest.current.diagnostics&&second!==raffleSaved){raffleSaved=second;saveRaffleProgress(plan.key,raffleAge,raffleSeat.i,raffleFinish);}
 }
 const raffleBoard=raffleAge>=0&&raffleAge<raffleFinish+raffleEnd-raffleArrival;
 const occupiedIds=new Set(occupied.map(s=>s.i));const visitNow=wallNow||Date.now();
 if((!unified||!final&&!['Warmup','Not Started'].includes(game.status))&&!latest.current.previewMosaic&&!latest.current.previewTradition&&!reduced&&(!activeEvent&&!anticipation)&&clock>=nextTrip&&clock-mosaicAt>=26000&&!stretch&&!celebrating&&game.status!=='Delay'){const max=unified?(breaking?14:10):(breaking?7:3);const candidates=occupied.filter(s=>!trips.has(s.i)&&!departed.has(s.i)&&s.i!==cameraSeat?.i&&s.i!==raffleSeat?.i&&!s.commissioner&&!reservedCameraIds.has(s.i)&&!Array.from(trips.values()).some(t=>t.seat.r===s.r&&t.seat.section===s.section)&&(s.style!==0||final)&&(!final||personality(s)!=='Diehard'||clock-finalAt>26000)&&(!final||!fireworksShow&&!dogHolding)&&(!final||s.side!==winner||clock-finalAt>18000));if(trips.size<max&&candidates.length){const s=candidates[crowdHash(plan.key+serial++)%candidates.length];const path=tripPath(s);const kind=final?'exit':carry.has(s.i)?['restroom','store','plaza'][serial%3]:['food','food','restroom','store','plaza'][serial%5];const route=unified?latest.current.unified.path(s,kind):null;trips.set(s.i,{seat:s,path,route,kind,started:clock,duration:route?sceneWalkDuration(route):Math.max(2100,pathLength(path)*15),hold:kind==='food'||kind==='store'?6500+(s.look%5500):3200+(s.look%3500),oneWay:final});}nextTrip=clock+(breaking?950:2800)+chance(plan.key+serial+'wait')*2400;}
 if(unified){
  const layout=latest.current.unified;
  const cacheKey=[actualSky,layout.field,plan.market?.working,plan.market?.state?.capacityIncrease].join(':');
  if(unifiedKey!==cacheKey||!unifiedLayer){unifiedKey=cacheKey;unifiedLayer=paintPark(layout,plan,actualSky,home,palette.home);}
  const ratio=Math.min(cv.closest('.park-camera-viewport')?.dataset.zoom>1?Math.max(budget.dpr,2):budget.dpr,Math.max(.65,(window.devicePixelRatio||1)*cv.clientWidth/sceneWidth));
  const width=Math.round(sceneWidth*ratio),height=Math.round(sceneHeight*ratio);
  if(cv.width!==width||cv.height!==height){cv.width=width;cv.height=height;}
  c.setTransform(width/sceneWidth,0,0,height/sceneHeight,0,0);
  const beforeGame=['Warmup','Not Started'].includes(game.status)?pregame:'';
  const recognition=game.specialRecognition&&Date.now()-game.specialRecognition.at<30000?game.specialRecognition.label:'';
  const preview=latest.current.previewTradition;
  const mosaicMode=latest.current.previewMosaic;
  const holiday=legacyPresentation(plan,game);
  const holidayMosaic=holiday&&legacyMosaicEligible(plan,game);
  if(!mosaicPlayed&&effects&&!activeEvent&&!anticipation&&!raffleBoard&&!recognition&&!stretch&&game.status==='Live'&&breaking&&(holiday?holidayMosaic&&clock-breakAt>(/^end\s+6$/i.test(game.inningStatus)?9000:1500):clock-breakAt>11500&&mosaicEligible(plan,game))){
   mosaicAt=clock;mosaicPlayed=true;
   try{sessionStorage.setItem(mosaicStoreKey,'1');}catch{}
  }
  if(mosaicMode!==lastMosaicPreview){lastMosaicPreview=mosaicMode;unifiedMosaicStart=clock;}
  const mosaic=mosaicMode||(clock-mosaicAt<22000?(holiday?'legacy':'full'):false);
  const mosaicAge=clock-(mosaicMode?unifiedMosaicStart:mosaicAt);
  const beat=clock-breakAt;
  const traditions=culture.traditions||[];
  const program=latest.current.previewProgram||recognition||beforeGame|| (breaking?(game.ceremonyMessage||breakProgram(plan,game,beat)):'');
  const protectedProgram=Boolean(latest.current.previewProgram)||/CAM|LUCKY SEAT|BEST SIGN|FAN MESSAGE|STRETCH|CHAMPION|LEGACY DAY|THEME /.test(program||'');
  const beforeSlots=entertainmentState.played.length;
  const tradition=preview||tickTradition(entertainmentState,{plan,game,clock,dt,traditions,enabled:effects,blocked:Boolean(activeEvent||anticipation||mosaic||raffleBoard||stretch||protectedProgram||recognition),allowStart:!breaking||beat>2000});
  if(beforeSlots!==entertainmentState.played.length&&!latest.current.diagnostics)try{sessionStorage.setItem(`nmlb-traditions:${plan.key}`,JSON.stringify(entertainmentState.played));}catch{}
  const situational=effects?tickSituation(situationState,game,clock,Boolean(activeEvent||anticipation||mosaic||raffleBoard||tradition||program)):null;
  drawBallparkScene(c,{situational,layout,base:unifiedLayer,plan,game,ops,palette,home,away,seats,occupied,trips,departed,carry,meals,bags,clock,reduced,flags,activeEvent,eventAge,scores,strikeouts,culture,effects,
   raffle,raffleSeat,raffleAge,raffleBoard,raffleFinish,raffleRoute,tossScene,tossAge,program,pregame:beforeGame,tradition,mosaic,mosaicAge,signs,atmosphere,anticipation,archival:latest.current.archiveMoment,holidayTrivia:latest.current.holidayTrivia,triviaBank:latest.current.triviaBank,plazaName:latest.current.plazaName,lineup,budget,fireworksShow,drawPerson:person,fanPalette:latest.current.fanPalette,emitMoment,poseMemory,dt,catchLocks,cameraLocks,souvenirOwners,breakKey,beat,nextPitch:latest.current.nextPitch,wallNow,diagnostics:latest.current.diagnostics,onCameraReservation:ids=>{reservedCameraIds=ids;}});
  if(commissionerPoint&&cv.closest('.park-camera-viewport')?.dataset.locate==='true'){c.save();c.strokeStyle='#ffdc78';c.lineWidth=2;c.beginPath();c.arc(commissionerPoint.x,commissionerPoint.y-5,13,0,Math.PI*2);c.stroke();rr(c,commissionerPoint.x-27,commissionerPoint.y-33,54,12,3,'#422661');txt(c,'NICKY',commissionerPoint.x,commissionerPoint.y-24,8,'#ffedb7');c.restore();}
  return;
 }
 // Draw static venue, then blend its digital ribbon boards at inning changes.
 const dpr=Math.min(budget.dpr,Math.max(1,(window.devicePixelRatio||1)*cv.clientWidth/W));const bw=Math.round(W*dpr),bh=Math.round((H+SKY_PAD)*dpr);if(cv.width!==bw||cv.height!==bh){cv.width=bw;cv.height=bh;}c.setTransform(bw/W,0,0,bh/(H+SKY_PAD),0,0);c.clearRect(0,0,W,H+SKY_PAD);const upper=c.createLinearGradient(0,0,0,SKY_PAD);upper.addColorStop(0,actualSky==='night'?'#0e162c':actualSky==='sunset'?'#453252':'#75b5db');upper.addColorStop(1,actualSky==='night'?'#141a32':actualSky==='sunset'?'#754c78':'#91c8e6');c.fillStyle=upper;c.fillRect(0,0,W,SKY_PAD);if(actualSky==='night'){for(let j=0;j<28;j++)circle(c,(j*83)%W,4+(j*19)%55,.65+(j%3)*.25,'#cfd8ea');circle(c,710,25,10,'#f2ebd1');}else{for(let j=0;j<3;j++){const x=((clock/160+j*300)%900)-45;c.globalAlpha=.42;circle(c,x,18+j*12,13,'#eef0ee');circle(c,x+16,14+j*12,19,'#eef0ee');circle(c,x+34,20+j*12,12,'#eef0ee');c.globalAlpha=1;}}if(staticHorizon)c.drawImage(staticHorizon,0,0);if(budget.detail&&!reduced&&!fireworksShow&&clock%42000<14000){const x=(clock%42000)/14000*(W+60)-30;c.save();c.translate(x,38);c.fillStyle='#e8e9ef';c.beginPath();c.moveTo(16,0);c.quadraticCurveTo(14,-3,7,-3);c.lineTo(1,-3);c.lineTo(-8,-11);c.lineTo(-12,-11);c.lineTo(-5,-3);c.lineTo(-12,-2);c.lineTo(-17,-6);c.lineTo(-19,-6);c.lineTo(-16,0);c.lineTo(-19,6);c.lineTo(-17,6);c.lineTo(-12,2);c.lineTo(-5,3);c.lineTo(-12,11);c.lineTo(-8,11);c.lineTo(1,3);c.lineTo(7,3);c.quadraticCurveTo(14,3,16,0);c.fill();c.restore();}c.translate(0,SKY_PAD);if(adsOld&&clock-adAt<850&&!reduced){c.drawImage(adsOld,0,0,W,H);c.globalAlpha=ease((clock-adAt)/850);c.drawImage(staticBg,0,0,W,H);c.globalAlpha=1;}else c.drawImage(staticBg,0,0,W,H);
 if(budget.detail&&!reduced){
   for(let i=0;i<3;i++){
    const x=(clock/(100+i*35)+i*311)%940-60
    c.fillStyle=actualSky==='night'?'#dfe6ff12':'#ffffff4a'
    c.beginPath();c.ellipse(x,-45+i*12,35,5,0,0,Math.PI*2);c.fill()
    circle(c,x+6,-49+i*12,8,c.fillStyle)
   }
   if(['sunset','night','twilight'].includes(actualSky))for(let i=0;i<8;i++){
    const x=i<4?32+i*13:690+i*13
    rr(c,x,-32,10,7,1,clock>i*750?'#fff8cc':'#838692')
   }
   if(final&&winner==='home'&&clock-finalAt>1200)for(let i=0;i<48;i++){
    const part=Math.min(1,(clock-finalAt-1200)/(3500+(i%9)*430))
    rr(c,20+(i*113)%765+Math.sin(part*9+i)*4,340+part*(38+i%20),3,2,0,i%2?palette.home.main:'#ffcf56')
   }
 }
 // Small environmental movements, clear of sponsor and flag placements.
 if(budget.detail&&!reduced&&actualSky!=='night'){const x=(clock/90)%900-45;for(let j=0;j<3;j++){const bx=x+j*13,by=-8-j*3;line(c,bx-4,by,bx,by+2,'#34465a',.8);line(c,bx,by+2,bx+4,by,'#34465a',.8);}}
 if(fireworksShow&&['OPENING BURSTS','COLOR SHOW','COORDINATED BURSTS','GRAND FINALE'].includes(fireworksPhase(game,wallNow||Date.now()))){const finale=fireworksPhase(game,wallNow||Date.now())==='GRAND FINALE';for(let j=0;j<(finale?9:5);j++){const t=((clock+j*730)%3500)/3500,x=60+(j*173+Math.floor(clock/3500)*53)%690,y=-36+j%2*12,r=5+30*ease(t);c.globalAlpha=1-t;for(let i=0;i<22;i++){const a=i*Math.PI/11;line(c,x+Math.cos(a)*r*.65,y+Math.sin(a)*r*.65,x+Math.cos(a)*r,y+Math.sin(a)*r,[palette.home.main,'#ffdc89','#d8ebff','#e6a4ee'][j%4],1.8);}c.globalAlpha=1;}}
 if(budget.detail&&!reduced&&home.abbr==='SF'){const bx=(clock/180)%160+45;line(c,bx-10,78,bx+11,78,'#719ab0',2);line(c,bx,77,bx,61,'#e7e6dc',1);c.fillStyle='#e7e6dc';c.beginPath();c.moveTo(bx,61);c.lineTo(bx+10,76);c.lineTo(bx,76);c.fill();}if(/opening|championship|postseason/i.test(plan.promoName||'')||plan.playoff){for(let i=0;i<8;i++){const x=40+i*98;c.fillStyle=plan.playoff?'#b7a4e7':palette.home.main;c.beginPath();c.moveTo(x,103);c.quadraticCurveTo(x+15,122,x+30,103);c.fill();}}
 const decoration=eventDecor(plan,game);if(decoration){for(let i=0;i<12;i++){const x=32+i*63;c.fillStyle=decoration.colors[i%decoration.colors.length];c.beginPath();c.moveTo(x,99);c.quadraticCurveTo(x+22,117,x+44,99);c.fill();}rr(c,302,337,208,13,2,'#242735');fitted(c,decoration.name.toUpperCase(),406,346,198,8,decoration.colors[1]);}
 const poses=[...trips.values()].map(t=>({t,p:tripPose(t,clock)}));
 const paused=game.status==='Delay';const recognition=game.specialRecognition&&Date.now()-game.specialRecognition.at<30000?game.specialRecognition:null;const program=paused?'':recognition?String(recognition.label||'SPECIAL RECOGNITION').toUpperCase():breaking?(game.ceremonyMessage&&(Number(game.inning||1)+Math.floor((clock-breakAt)/35000))%3===0?game.ceremonyMessage:breakProgram(plan,game,clock-breakAt)):'';
 const featured=effects&&!activeEvent&&!anticipation&&/CAM|LUCKY SEAT|BEST SIGN/.test(program)?occupied.filter(s=>!trips.has(s.i)&&!departed.has(s.i)&&s.i!==raffleSeat?.i):[];const nextCameraKey=featured.length?breakKey+program:'';if(nextCameraKey!==cameraKey){cameraKey=nextCameraKey;cameraSeat=featured.length?featured[crowdHash(plan.key+cameraKey)%featured.length]:null;}const featuredSeat=featured.find(s=>s.i===cameraSeat?.i)||null;
 const legacyRibbon=['◆ NMLB LEGACY DAY ◆','PURPLE • GOLD • ONE LEAGUE',...(flags.length?[`${home.abbr} · ${flags.length} ARCHIVED CHAMPIONSHIP BANNERS`]:[]),'FIREWORKS AFTER THE FINAL OUT'];
 const holidayText=plan.founders?legacyRibbon[Math.floor(clock/15000)%legacyRibbon.length]:plan.national?'NMLB • GAME OF THE WEEK':'';
 const ribbon23=final&&plan.farewell&&clock%24000<8000?'ONE LAST SALUTE • '+home.abbr:!final&&!recognition&&!anticipation&&clock%30000<7500?(plan.stakes||holidayText||latest.current.archiveMoment):'';
 const text=(paused?String(game.delayReason||'PLAY PAUSED').toUpperCase():'')||boardEvent?.label||(raffleBoard?`50/50 WINNER ${raffle.winning}`:'')||ribbon23||(final?parkGreeting(plan,game,wallNow||Date.now(),latest.current.nextPitch):program||`${away.abbr} ${game.awayScore||0}  —  ${game.homeScore||0} ${home.abbr}`);
 fitted(c,text,406,46,290,17,/WORLD SERIES CHAMPIONS/.test(text)?'#eac06d':/LEAGUE CHAMPIONS/.test(text)?'#d2dfef':'#fff2d0');txt(c,final?parkGreeting(plan,game,wallNow||Date.now(),latest.current.nextPitch):program&&!activeEvent?`PRESENTED BY ${lineup[1]?.name?.toUpperCase()||'NMLB'}`:`${game.inningStatus||`${game.half||'Top'} ${game.inning||1}`}  ·  ${ops.stage||'GAME DAY'}`,406,65,9,'#c8b9e4');
 const signQueue=[],bubbleQueue=[];
 const streetTime=clock%24000
 if(Math.floor(clock/24000)!==vendorRound){
  vendorRound=Math.floor(clock/24000)
  const choices=occupied.filter(s=>s.r===9&&s.x>140&&s.x<670&&!trips.has(s.i)&&!departed.has(s.i))
  vendorSeat=choices[crowdHash(plan.key+vendorRound)%choices.length]||null
 }
 const vending=!reduced&&budget.detail&&game.status==='Live'&&vendorSeat&&!trips.has(vendorSeat.i)&&!departed.has(vendorSeat.i)
 if(vending&&streetTime>11100&&streetTime<11600&&!meals.has(vendorSeat.i)){
  carry.add(vendorSeat.i);meals.set(vendorSeat.i,clock)
 }
 const prop=giveawayProp(plan);const hype=atmosphere?.energy||0;const interactionCycle=Math.floor(clock/12500);const interactionOn=game.status==='Live'&&clock%12500>4000&&clock%12500<8500&&!stretch&&!celebrating&&!final&&Boolean(atmosphere?.division||atmosphere?.rivalry);const available=interactionOn?new Set(occupied.map(s=>s.i)):null;const neighbors=interactionOn?occupied.filter(s=>s.side!=='neutral'&&[seats[s.i-1],seats[s.i+1]].some(o=>o&&available.has(o.i)&&o.r===s.r&&o.section===s.section&&o.side!==s.side&&o.side!=='neutral')):[];const talkSeat=neighbors.length?neighbors[crowdHash(plan.key+interactionCycle)%neighbors.length]:null;const wave=!latest.current.previewTradition&&game.status==='Live'&&culture.wave&&!stretch&&!final&&!celebrating&&clock>30000&&clock%180000<12000&&chance(plan.key+Math.floor(clock/180000))<.4;const forcedTradition=latest.current.previewTradition;const tradition=forcedTradition||culture.traditions?.[Math.floor(clock/110000)%3];
 for(const s of seats){rr(c,s.x-s.seatWidth/2,s.y-5,s.seatWidth,s.tier===1?14:16,2,s.tier===1?'#9b8463':palette.home.alt);const target=occupiedIds.has(s.i)&&!departed.has(s.i),prev=visibility.get(s.i)??(target?1:0);const alpha=reduced?(target?1:0):Math.max(0,Math.min(1,prev+(target?1:-1)*dt/650));visibility.set(s.i,alpha);if(trips.has(s.i)&&!trips.get(s.i).oneWay&&s.look%4===0){rr(c,s.x-5,s.y+1,9,6,1,'#d1b18a');line(c,s.x-3,s.y,s.x+2,s.y,'#f0e2c8',1.5)}
 if(alpha<=0||trips.has(s.i)||s.i===raffleSeat?.i)continue;
 if(raffleSeat&&raffleAge>=22000&&raffleAge<30000&&s.r===raffleSeat.r&&Math.abs(s.c-raffleSeat.c)<=2){
  person(c,s,s.x,s.y,latest.current.fanPalette[s.side],{stand:4,arms:6,clap:reduced?.5:(1+Math.sin(clock/140))/2,alpha});
  continue;
 }
 const local=latest.current.residents?.get(s.i);const visit=visitActivity(s,game,visitNow);if(visit.shopping&&!latest.current.previewMosaic&&!latest.current.previewTradition&&!(clock-mosaicAt<26000&&mosaicCards.some(o=>o.i===s.i)))continue;
 let stand=0,arms=0,sway=0,flag=false,towel=false,sad=false;const delay=(s.look%600);const rise=ease((eventAge-delay)/500),fall=ease((presentationDuration(heldEvent)-eventAge)/800);
 if(fireworksShow&&effects){stand=s.look%3===0?4:0;arms=s.look%5===0?7:0;}else if(stretch){const a=reduced?1:ease((clock-breakAt-s.look%1000)/900);stand=6*a;arms=5+4*a;sway=reduced?0:Math.sin(clock/600+s.c*.06)*3*a;}
 else if(activeEvent?.side===s.side&&s.look%4!==0){stand=6*rise*fall;arms=9*rise*fall;flag=s.look%13===0;towel=s.look%7===0;sway=reduced?0:Math.sin(clock/170+s.look)*1.9;}
 else if(final&&!anticipation&&effects&&clock-finalAt<18000){const a=ease((clock-finalAt-delay)/850);if(s.side===winner){stand=5*a;arms=8*a;flag=s.look%9===0;sway=reduced?0:Math.sin(clock/300+s.look)*2;}else sad=s.look%4===0;}
 else if(!activeEvent&&!wave&&effects&&atmosphere?.live&&(!atmosphere.pressure||s.side===atmosphere.batting)&&hype>=40&&s.side!=='neutral'&&s.look%100<(s.side==='home'?atmosphere.homeEnergy:atmosphere.awayEnergy)*.32){const a=reduced?0:Math.max(0,Math.sin(clock/1200+s.look%100));stand=4*a;arms=6*a;flag=s.look%13===0&&a>.5;towel=s.look%9===0&&clock%110000<14000;sway=reduced?0:Math.sin(clock/330+s.look)*a;}
 else if(activeEvent&&activeEvent.side&&s.side!==activeEvent.side){sad=s.side!=='neutral'&&s.look%3===0;}
 else if(wave&&effects&&s.side==='home'){const phase=(clock%180000)/12000*48-4;const a=ease(1-Math.abs(s.c-phase)/4);stand=7*a;arms=10*a;}
 for(const {t,p} of poses){if(p.visible&&t.seat.r===s.r&&t.seat.section===s.section&&Math.abs(p.y-(s.y-10))<13)stand=Math.max(stand,8*ease(1-Math.abs(s.x-p.x)/30));}
 const isCatch=effects&&activeEvent&&souvenir?.seatId===s.i&&eventAge>1700&&eventAge<5500;const phone=(!breaking&&!activeEvent&&(s.look%17===0)&&Math.sin(clock/2200+s.look)>.75)||(fireworksShow&&s.look%9===0);
 const tossedCatch=tossScene?.seatId===s.i&&tossAge>=1700&&tossAge<5500;if(isCatch||tossedCatch){stand=7;arms=12;souvenirOwners.add(s.i);if(isCatch&&souvenir)emitMoment(`catch:${souvenir.id}`,"A spectator secured a souvenir baseball.",game);} if(!activeEvent&&!paused&&(s.side==='home'?atmosphere?.homeNervous:atmosphere?.awayNervous)&&s.look%4===0){sad=true;stand=1;arms=0;towel=false;flag=false;} if(paused){stand=0;arms=0;flag=false;towel=false;sad=/injury/i.test(game.delayReason||'')&&s.look%5===0;}let traditionStyle=null;if(effects&&!reduced&&!activeEvent&&!final&&!stretch&&!paused&&s.side==='home'&&(forcedTradition||(!wave&&clock%110000<14000&&hype>40&&game.status==='Live'&&(!atmosphere?.pressure||atmosphere.batting==='home')))&&!(tradition==='WAVE'&&home.abbr==='SF')){traditionStyle=traditionPose(tradition,clock*.55,s);stand=traditionStyle.stand||0;arms=traditionStyle.arms||0;sway=traditionStyle.sway||0;flag=!!traditionStyle.flag;towel=!!traditionStyle.towel;}if(effects&&!reduced&&!paused&&!activeEvent&&!final&&!stretch&&!traditionStyle&&!anticipation&&s.side==='home'&&game.status==='Live'){
 const block=Math.floor(clock/220000),beat=clock%220000-55000-s.c*32
 if(beat>0&&beat<14000&&s.section===(block+home.abbr.charCodeAt(0))%4&&s.look%5!==0){
  const rise=Math.min(1,beat/800,(14000-beat)/900),pulse=(1+Math.sin(beat/450))/2
  stand=rise*(4+1.5*pulse);arms=rise*(3+6*pulse);sway=rise*Math.sin(beat/430)*2
  traditionStyle=block%2?{clap:pulse}:{wide:true};towel=block%2===0&&s.look%3===0
 }
 }
 const decor=decoration;const shirtOverride=plan.founders&&chance(plan.key+':legacy:'+s.i)<.45?['#7437ad','#8d4ed0','#ab78dd','#5c2689'][s.look%4]:traditionStyle?.color?(traditionStyle.shirtColor||palette.home.main):decor&&s.side==='home'&&['pride','colorout','tropical','neon','heritage','championship'].includes(decor.kind)&&s.look%5===0?decor.colors[s.look%decor.colors.length]:s.side==='neutral'&&s.look%31===0?'#43886f':plan.promoId==='rally-towel'?null:plan.promoType==='giveaway'&&s.side==='home'&&s.look%11===0?palette.home.main:null;
 const talking=talkSeat&&(talkSeat.i===s.i||(talkSeat.r===s.r&&Math.abs(talkSeat.c-s.c)===1&&talkSeat.side!==s.side&&s.side!=='neutral'));
 const holding=prop&&s.rank<Math.min(1,(ops.giveaways||0)/Math.max(1,ops.scanned||1))&&s.look%5===0&&(!activeEvent||s.look%2===0)?prop:null;
 if(anticipation&&!paused){traditionStyle=null;flag=false;towel=false;sad=false;arms=0;stand=s.side===anticipation.side&&s.look%4!==0?7*ease((anticipation.age-350-s.look%1050)/1900):s.look%5===0?2*ease(anticipation.progress):0;sway=0;arms=stand>4?2:0;}
 if(budget.detail&&!reduced&&!activeEvent&&!stretch&&!paused&&!final&&!anticipation&&!traditionStyle){
   if(actualSky==='day'&&s.look%29===0&&clock%17000<5200)arms=12
   if((s.side==='home'?atmosphere?.homeNervous:atmosphere?.awayNervous)&&s.look%7===2)arms=10
 }
 if(souvenir?.kind&&activeEvent&&eventAge>950&&eventAge<3200){
  const dest=seats[souvenir.seatId]
  if(dest&&dest!==s&&Math.abs(s.x-dest.x)<23&&Math.abs(s.y-dest.y)<19){stand=5;arms=10;sway=Math.sign(dest.x-s.x)*3}
 }
 const onCamera=featuredSeat?.i===s.i; if(onCamera){emitMoment(`camera:${breakKey}:${program}:${s.i}`,program==='LUCKY SEAT'?`A lucky spectator in section ${101+s.section} won the simulated seat contest.`:`A spectator in section ${101+s.section} was featured on ${program}.`,game);stand=7;arms=10;sway=reduced?0:Math.sin(clock/180)*2;circle(c,s.x,s.y-5,12,'#fff0a855');bubbleQueue.push({s,text:program==='LUCKY SEAT'?'I WON!':'THAT’S ME!'})} if(activeEvent?.highlight&&activeEvent.side===s.side&&s.look%4!==0){stand=7*rise*fall;arms=9*rise*fall;}else if(activeEvent?.highlight&&s.side!==activeEvent.side&&s.look%23===0){arms=3*rise*fall;stand=1;}const mealAge=clock-(meals.get(s.i)??clock);const boughtFood=visit.owned&&visit.kind!==2&&visit.cycle>18&&visit.cycle<42;const eating=(carry.has(s.i)||boughtFood)&&!paused&&!activeEvent&&!onCamera&&(boughtFood?visit.cycle*1000:mealAge)%5000<1800;const oldPose=poseMemory.get(s.i)||{stand,arms,sway};const blend=reduced?1:Math.min(1,dt/650);stand=oldPose.stand+(stand-oldPose.stand)*blend;arms=oldPose.arms+(arms-oldPose.arms)*blend;sway=oldPose.sway+(sway-oldPose.sway)*blend;poseMemory.set(s.i,{stand,arms,sway});person(c,s,s.x,s.y,latest.current.fanPalette[s.side],{number:local?.number,stand,arms,sway,walk:traditionStyle?.walk||0,clap:traditionStyle?.clap??null,wide:!!traditionStyle?.wide,rippleCard:traditionStyle?.card?(traditionStyle.cardPhase?palette.home.alt:palette.home.main):null,flag,towel,phone,sad,ball:isCatch||tossedCatch||souvenirOwners.has(s.i),carrying:carry.has(s.i)||boughtFood,eating,sleepy:!activeEvent&&!paused&&!stretch&&!final&&hype<45&&s.look%41===0&&clock%31000<3500,umbrella:rainy&&s.look%5===0,coat:temp<61&&s.look%3!==0,alpha:alpha*(visit.owned&&!reduced&&!latest.current.previewTradition&&!latest.current.previewMosaic&&visit.cycle>=18?Math.min(1,(visit.cycle-18)/1.3):1),shirtOverride,merch:traditionStyle?-1:visit.owned&&visit.kind===2?s.look%4:bags.has(s.i)?0:local?.gear??-1,prop:holding||(visit.owned&&visit.kind===2&&s.look%2?(s.look%4===1?'pennant':'card'):null),talk:talking||(!activeEvent&&!paused&&s.look%19===0&&clock%14000<2500)}); if(mealAge>25000){carry.delete(s.i);meals.delete(s.i);}
 if(budget.detail&&alpha>.8&&!traditionStyle){
  if(local?.child){person(c,{side:s.side,look:23},s.x+6,s.y+3,latest.current.fanPalette[s.side],{merch:0,arms:stand?8:0})}
  if((local?.role==='Collector'||s.look%59===0)&&!stand&&!activeEvent&&!eating&&!final&&!flag&&!holding){
   rr(c,s.x-6,s.y+1,10,6,1,'#f9efd1');line(c,s.x-1,s.y+1,s.x-1,s.y+7,'#80664d',.7)
   line(c,s.x+1,s.y+4,s.x+5,s.y+(reduced?0:Math.sin(clock/210)),'#192f57',1.3)
  }
  if(carry.has(s.i)&&activeEvent?.side===s.side&&eventAge<1400&&s.look%3===1&&!reduced){
   const f=eventAge/1400;for(let k=0;k<3;k++)circle(c,s.x+5+f*(3+k*2),s.y-stand+f*f*16-f*13+k,1,'#82dcff')
  }
 }
 if(signs&&s.r>0&&signQueue.length<5&&s.look%43===0&&alpha>.85){const text=fanSignText(s,plan,game,home,away,atmosphere||{});if(!signQueue.some(q=>q.text===text||Math.abs(q.s.x-s.x)<95&&Math.abs(q.s.y-s.y)<35))signQueue.push({s,text,stand});}
 if(talking&&talkSeat.i===s.i)bubbleQueue.push({s,text:s.side==='home'?`OUR HOUSE, ${away.abbr}!`:`COME ON ${away.abbr}!`});

 }
 for(const {t,p} of poses){if(p.visible)person(c,t.seat,p.x,p.y,palette[t.seat.side],{stand:2,walk:reduced?0:Math.sin(clock/(t.kind==='raffle'?115:160))*2.5,carrying:p.carrying});}
 // Draw placards last so later seating rows never paint over them.
 for(const {s,text,stand} of signQueue){const x=Math.max(62,Math.min(W-62,s.x)),y=s.y-22-stand;c.save();c.translate(x,y);c.rotate((s.look%7-3)*.012);line(c,-25,8,-25,19,'#e6cba0',1.5);line(c,25,8,25,19,'#e6cba0',1.5);const w=Math.min(110,Math.max(46,text.length*6+12)),h=17+s.look%8;rr(c,-w/2,-h/2,w,h,3,'#121926');rr(c,-w/2+2,-h/2+2,w-4,h-4,2,s.side==='away'?'#e6ebf3':'#ffe4ae');fitted(c,text,0,3,w-6,12,'#202231');c.restore();}
 for(const {s,text} of bubbleQueue){const x=Math.max(75,Math.min(W-75,s.x)),y=s.y-26;rr(c,x-40,y-10,80,13,4,'#fff9e9');fitted(c,text,x,y,74,8,'#263044');}
 // Incoming groups on the concourse: a representative sample, not a literal headcount.
 if(!reduced&&['Warmup','Not Started'].includes(game.status))for(let i=0;i<Math.min(6,Math.ceil((ops.gateQueue||0)/250));i++){const t=((clock+i*1300)%9000)/9000;const s=seats[(i*61+12)%seats.length];person(c,s,35+t*740,360+(i%2)*9,latest.current.fanPalette[s.side],{walk:Math.sin(clock/90+i)*2,prop:t>.25&&ops.giveaways>0?prop:null,flag:i%3===0,towel:i%3===1});}
 // One rare, choreographed individual-card stunt per mounted game. Manual Lab preview bypasses eligibility.
 const previewMosaic=latest.current.previewMosaic;if(previewMosaic!==lastMosaicPreview){lastMosaicPreview=previewMosaic;if(previewMosaic){mosaicAt=-Infinity;mosaicAttempt=-Infinity;mosaicCards=[];}}
 if(signs&&effects&&!reduced&&!final&&!paused&&!activeEvent&&clock-mosaicAttempt>1500&&((!mosaicPlayed&&mosaicEligible(plan,game)&&occupied.length>=220)||previewMosaic&&clock-mosaicAt>28000)){
  mosaicAttempt=clock;const eligible=occupied.filter(s=>!trips.has(s.i)&&!departed.has(s.i)&&(!previewMosaic?!visitActivity(s,game,visitNow).shopping:true));const requested=typeof previewMosaic==='string'?previewMosaic:null;let side=requested==='away'?'away':requested==='home'||requested==='full'?'home':crowdHash(plan.key+':mosaic-side')%4===0?'away':'home';let mode=requested==='full'||(!requested&&eligible.length>=340&&crowdHash(plan.key+':mosaic-size')%4===0)?'full':'small';let cards=mode==='full'&&eligible.length>=320?eligible:mosaicGroup(eligible,side);if(mode==='full'&&cards.length<320){mode='small';cards=mosaicGroup(eligible,side);}if(!cards.length&&side==='away'&&!previewMosaic){side='home';cards=mosaicGroup(eligible,side);}if(cards.length){mosaicAt=clock;mosaicMode=mode;mosaicSide=side;mosaicCards=cards;if(!previewMosaic){mosaicPlayed=true;try{sessionStorage.setItem(mosaicStoreKey,'1');}catch{}}emitMoment(`mosaic:${plan.key}`,`${side==='away'?'Visiting':'Home'} supporters raised a ${mode==='full'?'grandstand':'small-section'} card mosaic.`,game);}}
 const mosaicAge=clock-mosaicAt;if(signs&&effects&&mosaicAge>=0&&mosaicAge<26000&&!final){for(const s of mosaicCards){if(!occupiedIds.has(s.i)||trips.has(s.i)||departed.has(s.i))continue;const delay=(s.c+s.r)*36,up=ease((mosaicAge-delay)/1600)*ease((26000-mosaicAge-delay)/1800);if(up<=0)continue;const flip=1-Math.max(0,1-Math.abs(mosaicAge-13000-s.c*35)/650),fg=mosaicMode==='small'?(s.r+s.c)%2===0:mosaicPixel(home.abbr,s.r,s.c),cardPalette=mosaicSide==='away'?palette.away:palette.home,w=Math.min(14,s.seatWidth+1)*up*Math.max(.08,flip);rr(c,s.x-w/2,s.y-12-5*up,w,14*up,1,fg?'#fff3cb':mosaicAge>13000+s.c*35?cardPalette.alt:cardPalette.main);}}
 // Visible gate pickup, staff, food vendor and late departures stay on the concourse.
 if(!reduced&&!paused){const stop=vending?vendorSeat.x:406
 const vx=streetTime<9000?48+(stop-48)*ease(streetTime/9000):streetTime<13500?stop:stop+(767-stop)*ease((streetTime-13500)/10500)
 if(vending&&streetTime>=9000&&streetTime<13500){
   const f=ease((streetTime-9700)/1400),y=349+(vendorSeat.y-349)*f
   rr(c,stop+6,y-3,5,7,1,'#ce5a45');rr(c,stop+5,y-4,7,2,1,'white')
   txt(c,streetTime<11100?'SNACKS':'SOLD',stop,368,8,'#fff3b1')
 }
 const staff={side:'neutral',look:12};person(c,staff,vx,351,{main:'#e6b94f',alt:'#fff'},{walk:streetTime>=9000&&streetTime<13500?0:Math.sin(clock/95)*2,carrying:true,shirtOverride:'#d5a74c'});if(['Warmup','Not Started'].includes(game.status)){rr(c,16,351,40,22,3,'#212c3c');txt(c,'GATE',36,365,8,'#fff');if(prop){rr(c,744,350,61,25,3,'#31264a');txt(c,'GIVEAWAY',774,365,8,'#fff');person(c,staff,739,362,palette.home,{shirtOverride:'#d5a74c',prop});}}}
 if(effects&&tossScene&&tossAge>=0&&tossAge<1700){const target=seats[tossScene.seatId];if(target){const t=ease(tossAge/1700);circle(c,W+5+(target.x-W-5)*t,355+(target.y-355)*t-90*Math.sin(t*Math.PI),3,'#fffdf3');}}
 if(effects&&tossScene&&tossAge>=1700&&tossAge<5200){rr(c,285,345,242,23,4,'#1b2030');txt(c,'SOUVENIR FROM THE FIELD!',406,360,10,'#f7d99e');}
 if(effects&&!paused&&!final&&!stretch&&!activeEvent&&(program==='MASCOT MOMENT'||(!reduced&&clock>25000&&clock%105000<10000))){const phase=program==='MASCOT MOMENT'?Math.min(1,(clock-breakAt)%35000/35000):(clock%105000)/10000;drawMascot(c,70+phase*650,365,mascot,palette.home,clock,reduced);if(program==='MASCOT MOMENT')emitMoment(`mascot:${breakKey}`,`${mascot.name} visited the crowd.`,game);}
 if(effects&&activeEvent&&souvenir&&eventAge<1700){const target=seats[souvenir.seatId];if(target){const t=ease(eventAge/1700);circle(c,W+18+(target.x-W-18)*t,95+(target.y-109)*t-80*Math.sin(t*Math.PI),3,'#fffdf3');}}
 if(effects&&activeEvent&&souvenir&&eventAge>=1700&&eventAge<5200){rr(c,285,345,242,23,4,'#1b2030');txt(c,`SOUVENIR! · ${souvenir.kind.toUpperCase()}`,406,360,10,'#f7d99e');}
 if(effects&&activeEvent?.fireworks&&(activeEvent.grandSlam||plan.tradition==='Fireworks'||plan.promoId==='fireworks')){for(let j=0;j<3;j++){const t=((activeEvent.grandSlam?eventAge%3000:eventAge)-j*300)/2500;if(t<0||t>1)continue;const x=120+j*280,y=32+j%2*24;for(let i=0;i<16;i++){const a=i*Math.PI/8,r=5+40*ease(t);c.globalAlpha=1-t;line(c,x+Math.cos(a)*r*.65,y+Math.sin(a)*r*.65,x+Math.cos(a)*r,y+Math.sin(a)*r,[palette.home.main,'#f7d782','#fff'][i%3],2);}c.globalAlpha=1;}}
 if(effects&&activeEvent?.fireworks&&plan.tradition!=='Fireworks'&&plan.promoId!=='fireworks'&&!reduced){c.save();c.globalAlpha=.16*Math.max(0,1-eventAge/5000);c.fillStyle=palette.home.main;c.beginPath();c.moveTo(24,22);c.lineTo(170+Math.sin(clock/400)*60,335);c.lineTo(20,335);c.fill();c.beginPath();c.moveTo(788,22);c.lineTo(640-Math.sin(clock/400)*60,335);c.lineTo(790,335);c.fill();c.restore();}
 // Last home date. Keep the rail clear during play and let the scoreboard finish its call.
 if(plan.farewell&&effects&&!reduced&&(final||game.status==='Warmup')){
  const age=final?(wallNow||Date.now())-Number(game.ballparkFinalAt||0):clock%60000
  if(age>=8000&&age<32000){
   const alpha=Math.min(1,(age-8000)/1400,(32000-age)/1400)
   for(let j=0;j<5;j++){
    const x=230+j*88,y=385
    const phase=(age+j*811)%5000
    person(c,{side:'home',look:10+j},x,y,palette.home,{merch:2,alpha,arms:final?9+Math.sin(age/290+j)*4:3,sway:Math.sin(age/400+j)})
    if(final&&phase<1500){
     const t=phase/1500
     circle(c,x+7+19*t,y-10-100*t-44*Math.sin(t*Math.PI),2.6,'#fff')
    }else if(!final){
     person(c,{side:'home',look:34+j},x+17,y,palette.home,{alpha,merch:0,arms:3})
     rr(c,x+6,y-7,8,6,1,'#fff');line(c,x+7,y-3,x+8+phase/1100,y-5,'#343457')
    }
   }
  }
 }
 // Permanent bottom-wall displays, independent of the ad ribbon and pedestrian routes.
 rr(c,0,405,W,55,2,'#171b22');txt(c,'AROUND THE NMLB',100,416,9,'#c5d5a5');const offset=Math.floor(clock/8000)*3;for(let i=0;i<Math.max(1,Math.min(3,scores.length));i++)txt(c,scores.length?scores[(offset+i)%scores.length]:'No other recorded finals',110,428+i*12,10,'#dce7ce');
 txt(c,'HOME K',345,419,10,'#fff');txt(c,String(strikeouts.length),345,440,17,'#fff');const slots=Math.max(27,strikeouts.length),cols=Math.ceil(slots/3),kw=Math.min(40,402/cols);for(let i=0;i<slots;i++){const x=405+i%cols*kw,y=409+Math.floor(i/cols)*16;rr(c,x,y,kw-2,14,2,i<strikeouts.length?((i+1)%3===0?palette.home.alt:palette.home.main):'#30343b');if(i<strikeouts.length){c.save();c.translate(x+(kw-2)/2,y+11);if(strikeouts[i].type==='calledstrikeout')c.scale(-1,1);txt(c,'K',0,0,Math.min(12,kw-3),contrastInk((i+1)%3===0?palette.home.alt:palette.home.main),900);c.restore();}}
 for(const [side,group] of [[0,flags.filter(f=>f.type==='WS')],[1,flags.filter(f=>f.type!=='WS')]]){const cols=Math.min(6,Math.max(1,group.length)),rows=Math.ceil(group.length/cols),fw=Math.min(39,190/cols),fh=Math.min(34,36/Math.max(1,rows));group.forEach((f,i)=>{const x=(side?570:45)+(i%cols)*fw,y=47+Math.floor(i/cols)*fh,trim=f.type==='WS'?'#e7c369':'#e1e4eb';line(c,x,y,x,y+fh,trim,1);c.save();c.translate(x,y);c.transform(1,reduced?0:Math.sin(clock/600+i)*.045,0,1,0,0);rr(c,1,0,fw-3,fh-1,1,palette.home.main);c.strokeStyle=trim;c.strokeRect(1,0,fw-3,fh-1);fitted(c,`S${f.season} ${f.type}`,fw/2,fh*.43,fw-5,9,'#fff');if(fh>15)fitted(c,'CHAMPS',fw/2,fh*.78,fw-5,7,trim);c.restore();});}
 // Board overlay: animated graphics stay inside the video board.
 if(effects&&(anticipation||paused||boardEvent||program||final||['Warmup','Not Started'].includes(game.status)||atmosphere?.pressure||(game.strikes===2&&game.outs===2)||atmosphere?.extras||(!reduced&&clock%110000<14000&&hype>40&&game.status==='Live'&&(!atmosphere?.pressure||atmosphere.batting==='home')))){c.save();c.beginPath();c.rect(258,25,296,55);c.clip();rr(c,258,25,296,55,4,'#191e2b');if(!reduced){const sweep=258+(clock/12)%296;const glow=c.createRadialGradient(sweep,53,2,sweep,53,75);glow.addColorStop(0,palette.home.main+'42');glow.addColorStop(1,palette.home.main+'00');c.fillStyle=glow;c.fillRect(258,25,296,55);for(let i=0;i<6;i++){const x=260+(clock/38+i*51)%291,y=31+i%3*18;c.globalAlpha=.12+.08*Math.sin(clock/350+i);circle(c,x,y,1.5,palette.home.main);}c.globalAlpha=1;}let headline=anticipation?.label||(forcedTradition&&!paused&&!boardEvent?forcedTradition:'')||(paused?String(game.delayReason||'PLAY PAUSED').toUpperCase():'')||boardEvent?.label||program||(final?(fireworksShow?(fireworksPhase(game,wallNow||Date.now())==='COUNTDOWN'?'FIREWORKS COUNTDOWN':fireworksPhase(game,wallNow||Date.now())==='GRAND FINALE'?'GRAND FINALE!':'FIREWORKS NIGHT'):parkGreeting(plan,game,wallNow||Date.now(),latest.current.nextPitch)):['Warmup','Not Started'].includes(game.status)?['GATES OPEN','GATES CLOSED'].includes(pregame)?parkGreeting(plan,game,wallNow||Date.now(),latest.current.nextPitch):pregame||'PREGAME WARMUP':atmosphere?.pressure?(atmosphere.batting==='home'?'BASES LOADED':'HOLD THEM HERE!'):atmosphere?.extras?'FREE BASEBALL':game.strikes===2&&game.outs===2?'TWO STRIKES · TWO OUTS':tradition||'MAKE SOME NOISE');let subtitle=fireworksShow?fireworksPhase(game,wallNow||Date.now()):final?`${away.abbr} ${game.awayScore||0} – ${game.homeScore||0} ${home.abbr}`:lineup[1]?.name?`Presented by ${lineup[1].name}`:'NMLB';const focus=boardEvent||anticipation?null:featuredSeat;if(recognition&&!paused&&!boardEvent)subtitle=recognition.name;if(paused)subtitle=/injury/i.test(headline)?'PLEASE REMAIN PATIENT':/rain|weather/i.test(headline)?'WAITING FOR PLAY TO RESUME':'PLAY TEMPORARILY SUSPENDED';if(fireworksShow&&fireworksPhase(game,wallNow||Date.now())==='COUNTDOWN')subtitle=`SHOW STARTS IN ${Math.max(0,Math.ceil((15000-((wallNow||Date.now())-Number(game.ballparkFinalAt)))/1000))}s`;if(!boardEvent&&program==='LUCKY SEAT'&&!focus){headline='LUCKY SEAT · WAITING';subtitle='No occupied seats';}if(program==='LUCKY SEAT'&&focus)subtitle=`SECTION ${focus.section+1} · ROW ${focus.r+1} · SEAT ${focus.c%10+1}`;if(program==='BALLPARK TRIVIA')subtitle=['Outs in a full inning? 6','Bases on a diamond? 4','Grand slam runs? 4'][crowdHash(plan.key+breakKey)%3];if(program==='MASCOT MOMENT')subtitle=`${mascot.name.toUpperCase()} · MAKE SOME NOISE!`;if(boardEvent?.highlight)subtitle=franchiseCheers(home.abbr,boardEvent.label);if(program==='FOOD OF THE DAY')subtitle=culture.food||plan.signatureFood||'BALLPARK FAVORITES';if(program==='ITEM OF THE DAY')subtitle=culture.item||'BALLPARK SHOP';if(program==='FAN MESSAGE'){const msg=fanBoardMessage(plan,game,fanMessageSlot(game,clock-breakAt));headline=msg.title;subtitle=msg.subtitle;}if(focus&&/CAM|SIGN/.test(program)){c.save();c.translate(282,56);c.scale(1.9,1.9);person(c,focus,0,0,latest.current.fanPalette[focus.side],{arms:7});c.restore();subtitle=`SECTION ${focus.section+1} · FAN SPOTLIGHT`;}if(!focus){const scale=reduced?1:1+.12*Math.sin(clock/220);c.save();c.translate(280,51);c.scale(scale,scale);if(paused&&/rain|weather/i.test(headline)){for(let i=0;i<4;i++)line(c,-9+i*6,-5,-12+i*6,5,'#9bd4ff',2);}else if(paused&&/injury/i.test(headline)){rr(c,-3,-11,6,22,1,'#fff');rr(c,-11,-3,22,6,1,'#fff');}else if(boardEvent?.highlight){c.fillStyle='#f5d482';c.beginPath();for(let k=0;k<10;k++){const a=k*Math.PI/5-Math.PI/2,r=k%2?5:12;c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}c.closePath();c.fill();}else if(/STRIKEOUT/.test(headline)){txt(c,'K',0,7,24,'#f3d07c',900);}else{circle(c,0,0,10,'#fff3d5');c.rotate(reduced?0:clock/550);line(c,-5,-8,-5,8,'#bc4542',1.5);line(c,5,-8,5,8,'#bc4542',1.5);}c.restore();}fitted(c,headline,426,46,237,16,'#fff2d0');fitted(c,subtitle||'',414,67,250,8,'#b9bfd0');c.restore();}

 if(raffleBoard&&raffleSeat){
  const pickup=[698,421];
  if(raffleAge>=30000){
   rr(c,638,397,120,44,5,'#30204f');
   txt(c,'PLAZA PRIZE DESK',698,410,9,'#f9db8f');
  }
  const aisleRoute=tripPath(raffleSeat);
  const path=[...aisleRoute,[aisleRoute.at(-1)[0],390],[pickup[0],390],pickup];
  const walking=raffleAge>=30000&&raffleAge<raffleArrival;
  const pos=raffleAge<30000?raffleSeat:pointOnPath(path,(raffleAge-30000)/(raffleArrival-30000));
  const cheering=raffleAge>=17000&&!walking;
  circle(c,pos.x,pos.y-5,17,'#ffe39d99');
  person(c,raffleSeat,pos.x,pos.y,latest.current.fanPalette[raffleSeat.side],{stand:cheering?8:2,arms:cheering?13:4,walk:walking&&!reduced?Math.sin(clock/115)*2.5:0});
  if(raffleAge>=11000&&raffleAge<17000)rr(c,pos.x+7,pos.y-10,8,5,1,'#fff0b4');
  rr(c,258,25,296,55,4,'#30204f');
  txt(c,`50/50 · TICKET ${raffle.winning} · SECTION ${101+raffleSeat.section}`,406,39,10,'#e9c574');
  fitted(c,raffleStage(raffleAge),406,59,279,16,'#fff');
  txt(c,`$${raffle.prize.toLocaleString()} · SIMULATED PRIZE`,406,72,9,'#e9c574');
 }

 }
 syncActive.current=()=>{if(latest.current.active===false){cancelAnimationFrame(frame);frame=0;frames=0;sampleAt=0;if(diagnostics.current)diagnostics.current.textContent="Grandstand paused";}else{last=performance.now();lastRaf=0;rafGap=16;wake();}};onVisibility();document.addEventListener('visibilitychange',onVisibility);return()=>{syncActive.current=null;stopped=true;cancelAnimationFrame(frame);observe?.disconnect();document.removeEventListener('visibilitychange',onVisibility)};
 },[plan.key,seats,palette,home.abbr,away.abbr]);
 useEffect(()=>{syncActive.current?.();},[props.active]);
 if(failure)throw failure;
 const inspectionHost=canvas.current?.closest('.live-field-shell')?.querySelector('[data-fan-inspection]');const showInspection=node=>inspectionHost?createPortal(node,inspectionHost):node;
 return <><canvas onClick={e=>{const b=e.currentTarget.getBoundingClientRect(),x=(e.clientX-b.left)*(unified?sceneWidth:W)/b.width,y=(e.clientY-b.top)*(unified?sceneHeight:H+SKY_PAD)/b.height-(unified?0:SKY_PAD);const s=(latest.current.visibleSeats||[]).map(s=>({s,p:unified?unified.position(s):s})).filter(({p})=>Math.abs(p.x-x)<8&&Math.abs(p.y-y)<12).sort((a,b)=>Math.hypot(a.p.x-x,a.p.y-y)-Math.hypot(b.p.x-x,b.p.y-y))[0]?.s;setInspection(s||null)}} ref={canvas} className="nmlb74-crowd" width={unified?sceneWidth:W} height={unified?sceneHeight:H+SKY_PAD} role="img" aria-label={`${unified?'Connected ballpark':'Simulated mixed stadium crowd'}, ${props.ops.seated.toLocaleString()} fans seated. ${props.game.inningStatus||props.game.status}.`}/>{seatedRegulars.length>0&&<button className="meet713" onClick={()=>setInspection(seatedRegulars[(seatedRegulars.findIndex(s=>s.i===inspection?.i)+1)%seatedRegulars.length])}>{watched?'Meet another fan':'Meet the regulars'} · {seatedRegulars.length} in the stands</button>}{props.diagnostics&&<small ref={diagnostics}>Waiting for visible frames…</small>}{inspection&&showInspection(<div className="v77-inspect">{watched&&<><b>{watched.name} · {watched.level}</b><span>{watched.visits.length} prior visits · {watched.role} · {watched.items.at(-1)||'No club gear yet'}{watched.child?' · Family outing':''}</span><span>{watched.memory}</span></>}<b>{inspection.commissioner?'Commissioner Nicky · Diehard':personality(inspection)} · {inspection.side==='home'?home.abbr:inspection.side==='away'?away.abbr:'Neutral'}</b><span>Section {101+inspection.section} · Row {inspection.r+1} · Seat {inspection.c%10+1} · {visitActivity(inspection,props.game,props.now||Date.now()).owned?'Purchased a souvenir or snack':'Watching the game'}</span><span>{(()=>{const outfit=fanOutfit(fanPalette[inspection.side]?.wardrobe,inspection);return outfit?`${outfit.productName||outfit.label+' '+outfit.kind.toLowerCase()}${outfit.capName?' · '+outfit.capName:outfit.hat?' · Cap':''}`:'Casual clothing'})()}</span><button onClick={()=>setInspection(null)}>Close</button></div>)}</>;
}
