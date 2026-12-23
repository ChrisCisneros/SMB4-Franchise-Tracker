import {legacyShirt} from '../utils/legacyDay';
import {landscapeShapes,venueArchitecture} from '../utils/venueLayout';
import {eventDecor} from '../utils/ballparkRefinement';
import {shopMenu,openCounters} from '../utils/parkVisit';
import {entranceProfile,productGlyph,skyColors} from '../utils/parkAtmosphere';
import {HeritageExhibits} from './LivingWorldDesk';
import {fanIdentity,clubExhibits} from '../utils/livingWorld';
import {trophiesFor} from '../utils/plazaProfiles';
import {visualBudget,smoothCost} from '../utils/visualBudget';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {crowdSeats} from '../utils/crowdExperience';
import {parkBusinesses,visitActivity,teamDisplayColor,transactionStage} from '../utils/parkVisit';
import {getTeamColorsByAbbr,TEAM_COLOR_BASE_MAP} from '../config/teamColors';
const W=812,H=420;
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
const circle=(c,x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
const line=(c,x,y,xx,yy,color,width=2)=>{c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke()};
const text=(c,t,x,y,size=12,color='#fff',weight=700)=>{c.font=`${weight} ${size}px system-ui`;c.textAlign='center';c.fillStyle=color;c.fillText(t,x,y)};
const ease=t=>t*t*(3-2*t);
function staticScene(plan,shops,color,gate,closed,trophies,records,abbr,sky){const cv=document.createElement('canvas');cv.width=W*2;cv.height=H*2;const c=cv.getContext('2d');c.scale(2,2);rect(c,0,0,W,H,'#263342');rect(c,0,126,W,H-126,'#626a73');if(gate){const profile=entranceProfile(abbr);rect(c,0,0,W,126,skyColors(sky)[0]);const arch=venueArchitecture(abbr);for(const sh of landscapeShapes(abbr,sky,W,126)){c.fillStyle=sh.fill;if(sh.type==='rect')c.fillRect(sh.x,sh.y,sh.w,sh.h);else if(sh.type==='circle')circle(c,sh.x,sh.y,sh.r,sh.fill);else{c.beginPath();sh.points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}}rect(c,10,47,792,111,profile.material);for(let j=0;j<8;j++)line(c,12,49+j*13,800,49+j*13,profile.material+'88',1);rect(c,20,8,772,42,'#17202c');text(c,plan.parkName,406,34,19,teamDisplayColor(color));for(let i=0;i<4;i++){const x=20+i*198;rect(c,x,60,180,91,'#18232e');c.fillStyle=arch.accent;c.beginPath();c.moveTo(x,63);if(arch.roof==='gable'){c.lineTo(x+90,48-arch.height/2);c.lineTo(x+180,63);}else if(arch.roof==='curved'){c.quadraticCurveTo(x+90,40-arch.height/2,x+180,63);}else{c.lineTo(x+12,55-arch.height/3);c.lineTo(x+180,55-arch.height/3);c.lineTo(x+180,63);}c.closePath();c.fill();line(c,x,63,x+180,63,arch.trim,2);rect(c,x+20,87,140,64,closed?'#404650':'#101820');text(c,`GATE ${i+1}`,x+90,79,13);rect(c,x+145,99,10,30,'#9ba5ae');circle(c,x+150,103,3,closed?'#f47d77':'#79ee9f');line(c,x+48,154,x+48,310,'#aeb6b9',1);line(c,x+133,154,x+133,310,'#aeb6b9',1);if(profile.arch){c.strokeStyle=profile.material;c.lineWidth=6;c.beginPath();c.arc(x+90,95,64,Math.PI,2*Math.PI);c.stroke();}for(const px of [x+12,x+168]){rect(c,px-8,152,16,9,'#8b6c53');line(c,px,152,px,128,'#715d47',3);if(profile.tree==='cactus'){line(c,px,150,px,126,'#50784e',6);line(c,px-6,139,px+6,139,'#50784e',4);}else if(profile.tree==='pine'){c.fillStyle='#476c50';c.beginPath();c.moveTo(px,116);c.lineTo(px-13,145);c.lineTo(px+13,145);c.fill();}else{circle(c,px,128,12,'#50794d');circle(c,px-5,123,8,'#729659');}}}text(c,'NMLB OFFICIAL BALLPARK',406,46,8,'#e9ca86');}else shops.forEach((s,i)=>{const x=12+i*200;c.save();c.translate(x+94,0);c.scale(.84,1);c.translate(-x-94,0);rect(c,x,12,188,142,'#192330');rect(c,x,12,188,28,color);text(c,s.name,x+94,30,12);rect(c,x+9,49,170,70,'#c5b494');text(c,s.item,x+94,65,12,'#25272b');for(let j=0;j<4;j++){const px=x+22+j*40;if(s.kind==='store'){circle(c,px+8,80,8,color);rect(c,px+2,83,18,3,color);c.fillStyle='#263342';c.beginPath();c.moveTo(px,91);c.lineTo(px+25,98);c.lineTo(px,104);c.fill();}else text(c,productGlyph(shopMenu(s)[j]||s.item),px+8,95,18,'#222');}circle(c,x+94,111,8,'#bd8c69');rect(c,x+82,119,24,21,'#d8a94a');rect(c,x+4,136,180,15,'#8b8070');
 if(s.closed){rect(c,x+6,45,176,103,'#354153');for(let y=50;y<145;y+=8)rect(c,x+6,y,176,2,'#1e2837');rect(c,x+22,81,144,28,'#301f31');text(c,s.closed.toUpperCase(),x+94,100,12,'#ffd182')}
 else if(s.price){rect(c,x+5,136,178,15,'#161d2b');text(c,'AVG $'+Number(s.price).toFixed(2)+'  •  '+(s.staff||0)+' ON SHIFT',x+94,147,9,'#f7d688')}
 c.restore();});if(!gate){rect(c,245,265,322,66,'#26303c');text(c,'FRANCHISE HERITAGE',406,279,11,'#ecd19a');if(trophies.length){trophies.slice(-5).forEach((t,i)=>{const x=280+i*53;if(t.gold){for(let j=0;j<7;j++)line(c,x+j*3,310,x-4+j*4,288+Math.abs(j-3)*2,'#e5bb68',1.5);rect(c,x-2,310,25,3,'#b88e43');}else{line(c,x,288,x,313,'#c5d3e0',1.5);c.fillStyle=color;c.beginPath();c.moveTo(x+2,289);c.lineTo(x+29,298);c.lineTo(x+2,307);c.closePath();c.fill();c.strokeStyle='#c5d3e0';c.lineWidth=1;c.stroke();text(c,t.label.split(' ')[0],x+10,300,7,'#fff');}text(c,t.season,x+9,324,9);});}else text(c,'TEAM MEMORIES',406,304,12);rect(c,12,265,220,66,'#222d38');text(c,'WALL OF LEGENDS',122,279,10,'#e9ca86');records.slice(0,2).forEach((r,i)=>{text(c,`${r.stat.toUpperCase()} · ${r.value}`,122,295+i*15,10);});rect(c,580,265,220,66,'#222d38');text(c,'FAN LOUNGE · GAME MONITOR',690,279,10,'#e9ca86');rect(c,662,286,56,28,'#47765b');line(c,690,289,690,311,'#dce5c5',1);}for(let i=0;i<4;i++)line(c,20+i*198,321,192+i*198,321,'#89939c',1);text(c,gate?(closed?'WAITING FOR GATES TO OPEN':'TICKET SCANNING · ENTRY'):'CONCESSIONS · TEAM STORE · SHARED GAME CLOCK',406,342,12);const decor=eventDecor(plan);if(decor){for(let i=0;i<12;i++){const x=24+i*65;c.fillStyle=decor.colors[i%decor.colors.length];c.beginPath();c.moveTo(x,154);c.lineTo(x+32,154);c.lineTo(x+16,171);c.closePath();c.fill();}rect(c,250,184,312,18,'#252738');text(c,decor.name.toUpperCase(),406,197,10,decor.colors[1]);}return cv;}
function visitor(c,s,x,y,color,awayColor,stage,kind,t,gate,showGift,{child=false,reaction=false,companion=false,item="",holidayShirt=null}={}){
 const small=child||s.look%23===0,scale=small?.75:1,moving=!reaction&&(stage==='approach'||stage==='departure'),step=moving?Math.sin(t/130+s.i)*4:0,skin=['#d9a780','#95674b','#ecc9aa'][s.look%3];
 c.save();c.translate(x,y);c.scale(scale,scale);c.fillStyle='#30343b88';c.beginPath();c.ellipse(0,17,9,3,0,0,Math.PI*2);c.fill();
 line(c,-4,12,-4+step,21,'#313743',4);line(c,4,12,4-step,21,'#313743',4);const shirt=holidayShirt||(stage==='departure'&&item==='Jersey'?color:s.side==='home'?[color,color,color,'#7a8088','#d8c2a2','#35455b','#9e744e'][s.look%7]:s.side==='away'?[awayColor,awayColor,'#a6a8ae','#484f61','#b39a78'][s.look%5]:['#607e92','#a2846b','#566c57','#685779','#c9bca6'][s.look%5]);rect(c,-8,0,16,16,shirt);circle(c,0,-6,6,skin);if(s.look%3===0){rect(c,-6,-10,13,4,shirt);rect(c,-1,-7,10,2,shirt);}else if(s.look%5===0){rect(c,-6,-11,12,3,'#604a38');}
 if(stage==='departure'&&!companion&&item==='Jersey'){text(c,String(1+s.look%99),0,12,10,'#fff',900);line(c,-7,2,7,2,'#ffe0ab',1)}
 if(stage==='departure'&&!companion&&item==='Cap'){rect(c,-6,-12,13,5,color);rect(c,-5,-8,15,2,'#f2d293')}
 if(s.look%17===0&&!child){rect(c,-10,0,4,12,'#343b43');line(c,-6,0,-4,10,'#c6c4bd',1);}
 line(c,-7,2,-10,reaction?-6:9,skin,3);line(c,7,2,10,reaction?-6:stage==='service'?0:9,skin,3);
 if(!companion&&gate){if(stage!=='departure')rect(c,8,2,7,11,'#f4e7ce');if(stage==='service')circle(c,13,-10,3,'#8aeb9d');if(stage==='departure'&&showGift)rect(c,9,2,9,11,'#edca91');}
 else if(!companion&&stage==='departure'){if(kind===2&&(item==='Jersey'||item==='Cap')){rect(c,9,5,10,10,'#c69661');line(c,11,5,14,1,'#ffe4ad',1);line(c,14,1,17,5,'#ffe4ad',1);}else if(kind===2&&item==='Baseball card'){rect(c,9,0,8,12,'#eee6d8');rect(c,11,2,4,5,color);}else if(kind===2){circle(c,13,0,6,color);rect(c,9,2,13,3,color);line(c,-10,10,-10,-14,'#e0d8c6',1);c.fillStyle=color;c.beginPath();c.moveTo(-10,-14);c.lineTo(4,-9);c.lineTo(-10,-4);c.fill();}else if(/water/i.test(item)){rect(c,10,0,7,13,'#b5d9ec');rect(c,11,-2,5,3,'#577ca1');rect(c,10,4,7,5,'#f4f4ef');}else text(c,productGlyph(item|| (kind===1?'drink':'popcorn')),13,12,13,'#fff');}
 c.restore();
}
function handover(c,x,y,color,kind,gate,stage,gift){if(stage.stage!=='service')return;const p=stage.progress;if(gate){circle(c,x+17,y-21,3.5,p>.35?'#7af1a5':'#f0d48a');if(gift&&p>.65)rect(c,x-6,y-23+12*p,8,11,'#edca91');return;}if(p<.55)return;const yy=y-27+20*(p-.55)/.45;line(c,x+10,y-26,x+5,yy,'#bc8c68',3);if(kind===2){circle(c,x+5,yy,5,color);rect(c,x+1,yy+2,12,3,color);}else rect(c,x+1,yy,8,10,kind===1?'#b54e46':'#e5bf77');}
export default function ParkVisit({plan,game,ops,home,away,tab,quality,diagnostics=false,data={},sky="day"}){
 const [failure,setFailure]=useState(null);const meter=useRef(null),ref=useRef(null),latest=useRef({game,ops,plan,quality,sky});latest.current={game,ops,plan,quality,sky};
 const gate=tab==='tickets',abbr=home.abbr,color=TEAM_COLOR_BASE_MAP[abbr==='AZ'?'ARI':abbr==='ATH'?'OAK':abbr]?.primary||getTeamColorsByAbbr(abbr).main,awayColor=getTeamColorsByAbbr(away?.abbr).main;
 const trophies=useMemo(()=>trophiesFor(data,home),[data.seasonHistory,home.id,home.abbr]);
 const records=useMemo(()=>clubExhibits(data,home),[data.leagueExtras?.majorPlayerRecords,data.leagueExtras?.seasonRecordEntries,data.leagueExtras?.recordCategorySettings,home.id,home.abbr]);
 const shops=useMemo(()=>openCounters(abbr,game.visitShops),[abbr,game.visitShops]);
 const menus=useMemo(()=>shops.map(shopMenu),[shops]);
 const sample=useMemo(()=>crowdSeats(plan).filter(s=>s.i%7===0),[plan.key,plan.homeShare,plan.awayShare,plan.neutralShare]);
 useEffect(()=>{
  const cv=ref.current,c=cv?.getContext('2d');if(!c)return;
  let frame=0,last=0,bg=null,bgClosed=null,visible=true,disposed=false;const positions=new Map();const familiar=fanIdentity(home.id,0);const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  let average=0,frames=0,sampleAt=0;function wake(){if(!frame&&!disposed&&visible&&!document.hidden)frame=requestAnimationFrame(t=>{const before=performance.now();try{draw(t);if(last===t){average=smoothCost(average,performance.now()-before);frames++;if(!sampleAt)sampleAt=t;if(t-sampleAt>=1000){if(meter.current)meter.current.textContent=`${Math.round(frames*1000/(t-sampleAt))} FPS · ${average.toFixed(1)} ms draw`;frames=0;sampleAt=t;}}}catch(error){disposed=true;cancelAnimationFrame(frame);frame=0;setFailure(error);}});}
  function visibility(){if(document.hidden||!visible){cancelAnimationFrame(frame);frame=0;}else{last=0;wake();}}
  const observer=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(es=>{visible=es[0]?.isIntersecting??true;visibility();}):null;observer?.observe(cv);document.addEventListener('visibilitychange',visibility);
  function draw(t){frame=0;if(disposed||!visible||document.hidden)return;wake();const budget=visualBudget(latest.current.quality,media.matches,average);if(t-last<budget.interval-1)return;const dt=last?Math.min(100,t-last):33;last=t;
   const now=Date.now(),{game,ops,plan}=latest.current;const age=Math.max(0,now-Number(game.ballparkGatesAt||game.ballparkStartedAt||now)),closed=gate&&['Warmup','Not Started'].includes(game.status)&&Boolean(game.ballparkGatesAt)&&age<60000;
   const sceneKey=`${closed}:${latest.current.sky}:${plan.founders||false}:${plan.promoId||''}:${plan.promoName||''}:${game.ceremonyMessage||''}`;if(!bg||bgClosed!==sceneKey){bg=staticScene(game.ceremonyMessage?{...plan,promoName:game.ceremonyMessage,promoId:'championship-ceremony'}:plan,shops,color,gate,closed,trophies,records,abbr,latest.current.sky);bgClosed=sceneKey;}
   const dpr=Math.min(budget.dpr,Math.max(1,(window.devicePixelRatio||1)*cv.clientWidth/W));const w=Math.round(W*dpr),h=Math.round(H*dpr);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
   c.setTransform(w/W,0,0,h/H,0,0);c.drawImage(bg,0,0,W,H);
   if(gate){
    const scan=ops.scanned||0;const hasMembers=!plan.playoff&&plan.market?.state.members>0;
    for(let i=0;i<4;i++){
      const x=110+i*198,light=!closed&&ops.gateQueue&&((t/1000+i*1.2)%4.5)<1
      rect(c,x-39,131,78,18,'#142337');circle(c,x-28,140,3.5,closed?'#ef9a86':light?'#fff':'#92f6bc')
      text(c,closed?'WAIT':light?'ADMIT':i===0&&hasMembers?'MEMBERS':'LANE '+(1+i),x+5,144,10,'#ffffff')
      for(const offset of [-28,28])for(let j=0;j<4;j++){const y=176+j*36;line(c,x+offset,y,x+offset,y+30,'#ad9567',2);circle(c,x+offset,y,3,'#f6d58d')}
    }
    rect(c,284,373,244,28,'#192535');text(c,closed?'GATES OPEN IN '+Math.ceil((60000-age)/1000)+'s':Math.round(scan).toLocaleString()+' TICKETS SCANNED',406,392,13,'#ffdf96')
   }
   const visitors=[];
   if(gate){const count=Math.min(32,Math.max(0,Math.ceil((closed?plan.tickets*.04*Math.min(1,.15+age/60000):ops.gateQueue||0)/50)));for(let i=0;i<count;i++){const s=sample[i%sample.length],member=!plan.playoff&&plan.market?.state.members>0&&s.look%4===0,lane=member?0:plan.market?.state.members&&!plan.playoff?1+i%3:i%4,rank=Math.floor(i/4),cycle=closed?0:((age/1000-60-rank*4.5-lane*.7)%36+36)%36;if(!closed&&cycle>=18)continue;visitors.push({s,lane,rank,cycle,kind:0,stage:transactionStage(cycle,closed)});}}
   else {const count=Math.min(32,Math.max(0,Math.ceil(ops.concourse/80)));for(const s of sample){const a=visitActivity(s,game,now);if(a.shopping)visitors.push({s,lane:a.kind,kind:a.kind,cycle:a.cycle,stage:transactionStage(a.cycle)});}visitors.sort((a,b)=>b.cycle-a.cycle);visitors.splice(count);}
   const ranks=[0,0,0,0];for(const v of visitors)if(v.stage.stage==='queue')v.rank=ranks[v.lane]++;else v.rank=0;
   const active=new Set(visitors.map(v=>v.s.i));for(const id of positions.keys())if(!active.has(id))positions.delete(id);
   const event=game.fieldState?.socialEvent,cheer=Boolean(game.status==='Live'&&event?.id&&now-Number(event.id)>=0&&now-Number(event.id)<2200&&(event.highlight||event.type==='homerun'));const side=event?.highlightSide||event?.beneficiarySide;
   for(const v of visitors){const {s,lane,rank,kind,stage}=v,center=gate?110+lane*198:106+lane*200,p=ease(stage.progress);let x=center,y=172+rank*21;
    if(stage.stage==='approach'){x=center-62*(1-p);y=311-(101-Math.min(55,ranks[lane]*20))*p;}
    else if(stage.stage==='queue'){y=closed?171+rank*21:185+rank*23-5*p;}
    else if(stage.stage==='service'){y=169-11*p;}
    else {x=center+(gate?24:65)*p;y=gate?158-65*p:160+146*p;}
    const target={x,y:Math.min(gate?317:240,y)},previous=positions.get(s.i)||target,reaction=cheer&&s.side===side&&s.look%3===0,rate=media.matches?1:Math.min(1,dt/115);
    const point=reaction?previous:{x:previous.x+(target.x-previous.x)*rate,y:previous.y+(target.y-previous.y)*rate};positions.set(s.i,point);
    const gift=plan.giveawayStock>0&&s.i%3===0&&ops.giveaways>0;
    handover(c,center,169,color,kind,gate,stage,gift);
    visitor(c,s,point.x,point.y,color,awayColor,stage.stage,kind,media.matches?0:t,gate,gift,{reaction,holidayShirt:legacyShirt(plan,s),item:menus[kind][s.look%4]||shops[kind]?.item});
    if(s.look%13===0){visitor(c,s,point.x-19,point.y+6,color,awayColor,stage.stage,kind,media.matches?0:t,gate,false,{child:true,companion:true,reaction,holidayShirt:legacyShirt(plan,s)});}
   }
   // A staff restock route is independent of customer lines and never affects modeled purchases.
   if(budget.detail&&!gate&&!media.matches&&!cheer&&game.status!=='Final'&&t%44000<8500){const x=32+(t%44000)/8500*748;visitor(c,{i:1,look:9,side:'neutral'},x,245,'#d1a658','#d1a658','departure',0,t,false,false);rect(c,x+10,245,12,9,'#bda177');}
   if(!gate&&budget.detail&&!media.matches&&ops.concourse>0){const photoClock=now/1000,photoCycle=(photoClock%58)/58,photoWalk=photoCycle<.25?ease(photoCycle/.25):photoCycle>.65?ease((photoCycle-.65)/.35):0;const x=photoCycle<.25?120+260*photoWalk:photoCycle>.65?380+260*photoWalk:380;const photoStage=photoCycle<.25?'approach':photoCycle>.65?'departure':'queue';c.save();c.globalAlpha=Math.min(1,photoCycle*25,(1-photoCycle)*25);visitor(c,{i:81,look:5,side:'home'},x-85,371,color,awayColor,photoCycle<.25?'approach':photoCycle>.65?'departure':'queue',0,t,false,false);rect(c,x-73,356,8,6,'#18202d');if(photoCycle>.35&&photoCycle<.65&&now%6500<120)rect(c,x-75,352,14,12,'#fff3c7');const f=familiar;visitor(c,{i:90,look:f.look,side:'home'},x-100,373,color,awayColor,photoStage,0,t,false,false,{companion:true});visitor(c,{i:92,look:13,side:'home'},x-115,379,color,awayColor,photoStage,0,t,false,false,{child:true,companion:true});visitor(c,{i:93,look:7,side:'home'},x+10,383,color,awayColor,photoStage,0,t,false,false);line(c,x+20,385,x+4,365,'#d9a780',3);rect(c,x,362,8,5,'#18202d');c.restore();}if(!gate&&game.status==='Final'&&game.ballparkFinalAt&&now-Number(game.ballparkFinalAt)>(/firework/i.test(`${plan.promoId||''} ${plan.promoName||''}`)?270000:150000)){rect(c,0,0,W,155,'#15202ba8');rect(c,0,330,W,19,'#263342');text(c,'CONCOURSE CLOSED · CLEANUP CREW',406,342,12,'#e9ca86');if(budget.detail){const x=media.matches?220:70+(t%22000)/22000*660;visitor(c,{i:2,look:9,side:'neutral'},x,300,'#d1a658','#d1a658','approach',0,t,false,false);line(c,x+8,305,x+16,324,'#d4b284',3);rect(c,x+12,321,13,5,'#9a795c');}}if(cheer)text(c,'THE CROWD IS CHEERING!',406,326,11,teamDisplayColor(color));
  }
  wake();return()=>{disposed=true;cancelAnimationFrame(frame);observer?.disconnect();document.removeEventListener('visibilitychange',visibility);};
 },[gate,shops,menus,color,awayColor,sample,trophies,records]);
 if(failure)throw failure;
 return <div className="v77-visit"><canvas className="v771-visit-canvas" ref={ref} width={W} height={H} role="img" aria-label={gate?'Animated ticket entrance':'Animated concession and team store'}/>{diagnostics&&<small ref={meter}>Waiting for visible frames…</small>}<small>{plan.sponsorName?`Ballpark partner · ${plan.sponsorName} · `:''}Representative animated visitors · {gate?`${ops.scanned.toLocaleString()} scanned${ops.memberScans?` · ${ops.memberScans.toLocaleString()} member entrance`:''}`:`${ops.concourse.toLocaleString()} in concourse`}</small>{!gate&&<details><summary>Explore the heritage gallery</summary><HeritageExhibits data={data} team={home}/></details>}</div>;
}
