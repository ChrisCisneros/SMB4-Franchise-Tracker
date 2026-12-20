import React,{useEffect,useMemo,useRef} from 'react';
import {crowdSeats} from '../utils/crowdExperience';
import {parkBusinesses,visitActivity,teamDisplayColor,transactionStage} from '../utils/parkVisit';
import {getTeamColorsByAbbr,TEAM_COLOR_BASE_MAP} from '../config/teamColors';
const W=812,H=350;
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
const circle=(c,x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
const line=(c,x,y,xx,yy,color,width=2)=>{c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke()};
const text=(c,t,x,y,size=12,color='#fff',weight=700)=>{c.font=`${weight} ${size}px system-ui`;c.textAlign='center';c.fillStyle=color;c.fillText(t,x,y)};
const ease=t=>t*t*(3-2*t);
function staticScene(plan,shops,color,gate,closed){const cv=document.createElement('canvas');cv.width=W*2;cv.height=H*2;const c=cv.getContext('2d');c.scale(2,2);rect(c,0,0,W,H,'#263342');rect(c,0,126,W,224,'#626a73');if(gate){rect(c,20,8,772,42,'#17202c');text(c,plan.parkName,406,34,19,teamDisplayColor(color));for(let i=0;i<4;i++){const x=20+i*198;rect(c,x,60,180,91,'#18232e');rect(c,x+20,87,140,64,closed?'#404650':'#101820');text(c,`GATE ${i+1}`,x+90,79,13);rect(c,x+145,99,10,30,'#9ba5ae');circle(c,x+150,103,3,closed?'#f47d77':'#79ee9f');line(c,x+48,154,x+48,310,'#aeb6b9',1);line(c,x+133,154,x+133,310,'#aeb6b9',1);}}else shops.forEach((s,i)=>{const x=12+i*200;rect(c,x,12,188,142,'#192330');rect(c,x,12,188,28,color);text(c,s.name,x+94,30,12);rect(c,x+9,49,170,70,'#c5b494');text(c,s.item,x+94,65,12,'#25272b');for(let j=0;j<4;j++){const px=x+22+j*40;if(s.kind==='store'){circle(c,px+8,80,8,color);rect(c,px+2,83,18,3,color);c.fillStyle='#263342';c.beginPath();c.moveTo(px,91);c.lineTo(px+25,98);c.lineTo(px,104);c.fill();}else {rect(c,px,79,15,22,s.kind==='drink'?'#af3d46':'#e7b75b');for(let k=0;k<3;k++)line(c,px+3+k*5,79,px+3+k*5,73,'#f4e2bd',2);}}circle(c,x+94,111,8,'#bd8c69');rect(c,x+82,119,24,21,'#d8a94a');rect(c,x+4,136,180,15,'#8b8070');});for(let i=0;i<4;i++)line(c,20+i*198,321,192+i*198,321,'#89939c',1);text(c,gate?(closed?'WAITING FOR GATES TO OPEN':'TICKET SCANNING · ENTRY'):'CONCESSIONS · TEAM STORE · SHARED GAME CLOCK',406,342,12);return cv;}
function visitor(c,s,x,y,color,awayColor,stage,kind,t,gate,showGift,{child=false,reaction=false,companion=false}={}){
 const small=child||s.look%23===0,scale=small?.75:1,moving=!reaction&&(stage==='approach'||stage==='departure'),step=moving?Math.sin(t/130+s.i)*4:0,skin=['#d9a780','#95674b','#ecc9aa'][s.look%3];
 c.save();c.translate(x,y);c.scale(scale,scale);c.fillStyle='#30343b88';c.beginPath();c.ellipse(0,17,9,3,0,0,Math.PI*2);c.fill();
 line(c,-4,12,-4+step,21,'#313743',4);line(c,4,12,4-step,21,'#313743',4);const shirt=s.side==='home'?color:s.side==='away'?awayColor:'#607e92';rect(c,-8,0,16,16,shirt);circle(c,0,-6,6,skin);if(s.look%3===0){rect(c,-6,-10,13,4,shirt);rect(c,-1,-7,10,2,shirt);}else if(s.look%5===0){rect(c,-6,-11,12,3,'#604a38');}
 if(s.look%17===0&&!child){rect(c,-10,0,4,12,'#343b43');line(c,-6,0,-4,10,'#c6c4bd',1);}
 line(c,-7,2,-10,reaction?-6:9,skin,3);line(c,7,2,10,reaction?-6:stage==='service'?0:9,skin,3);
 if(!companion&&gate){if(stage!=='departure')rect(c,8,2,7,11,'#f4e7ce');if(stage==='service')circle(c,13,-10,3,'#8aeb9d');if(stage==='departure'&&showGift)rect(c,9,2,9,11,'#edca91');}
 else if(!companion&&stage==='departure'){if(kind===2){circle(c,13,0,6,color);rect(c,9,2,13,3,color);line(c,-10,10,-10,-14,'#e0d8c6',1);c.fillStyle=color;c.beginPath();c.moveTo(-10,-14);c.lineTo(4,-9);c.lineTo(-10,-4);c.fill();}else{rect(c,9,2,9,12,kind===1?'#b54e46':'#e5bf77');if(kind!==1)for(let j=0;j<3;j++)line(c,10+j*3,3,10+j*3,-3,'#f5d68d',2);}}
 c.restore();
}
function handover(c,x,y,color,kind,gate,stage,gift){if(stage.stage!=='service')return;const p=stage.progress;if(gate){circle(c,x+17,y-21,3.5,p>.35?'#7af1a5':'#f0d48a');if(gift&&p>.65)rect(c,x-6,y-23+12*p,8,11,'#edca91');return;}if(p<.55)return;const yy=y-27+20*(p-.55)/.45;line(c,x+10,y-26,x+5,yy,'#bc8c68',3);if(kind===2){circle(c,x+5,yy,5,color);rect(c,x+1,yy+2,12,3,color);}else rect(c,x+1,yy,8,10,kind===1?'#b54e46':'#e5bf77');}
export default function ParkVisit({plan,game,ops,home,away,tab}){
 const ref=useRef(null),latest=useRef({game,ops,plan});latest.current={game,ops,plan};
 const gate=tab==='tickets',abbr=home.abbr,color=TEAM_COLOR_BASE_MAP[abbr==='AZ'?'ARI':abbr==='ATH'?'OAK':abbr]?.primary||getTeamColorsByAbbr(abbr).main,awayColor=getTeamColorsByAbbr(away?.abbr).main;
 const shops=useMemo(()=>parkBusinesses(abbr),[abbr]);
 const sample=useMemo(()=>crowdSeats(plan).filter(s=>s.i%7===0),[plan.key,plan.homeShare,plan.awayShare,plan.neutralShare]);
 useEffect(()=>{
  const cv=ref.current,c=cv?.getContext('2d');if(!c)return;
  let frame=0,last=0,bg=null,bgClosed=null,visible=true,disposed=false;const positions=new Map();const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  function wake(){if(!frame&&!disposed&&visible&&!document.hidden)frame=requestAnimationFrame(draw);}
  function visibility(){if(document.hidden||!visible){cancelAnimationFrame(frame);frame=0;}else{last=0;wake();}}
  const observer=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(es=>{visible=es[0]?.isIntersecting??true;visibility();}):null;observer?.observe(cv);document.addEventListener('visibilitychange',visibility);
  function draw(t){frame=0;if(disposed||!visible||document.hidden)return;wake();if(t-last<(media.matches?200:33))return;const dt=last?Math.min(100,t-last):33;last=t;
   const now=Date.now(),{game,ops,plan}=latest.current;const age=Math.max(0,now-Number(game.ballparkGatesAt||game.ballparkStartedAt||now)),closed=gate&&['Warmup','Not Started'].includes(game.status)&&Boolean(game.ballparkGatesAt)&&age<60000;
   if(!bg||bgClosed!==closed){bg=staticScene(plan,shops,color,gate,closed);bgClosed=closed;}
   const dpr=Math.min(2,Math.max(1,(window.devicePixelRatio||1)*cv.clientWidth/W));const w=Math.round(W*dpr),h=Math.round(H*dpr);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
   c.setTransform(w/W,0,0,h/H,0,0);c.drawImage(bg,0,0,W,H);
   const visitors=[];
   if(gate){const count=Math.min(32,Math.max(0,Math.ceil((closed?plan.tickets*.04*Math.min(1,.15+age/60000):ops.gateQueue||0)/50)));for(let i=0;i<count;i++){const s=sample[i%sample.length],lane=i%4,rank=Math.floor(i/4),cycle=closed?0:((age/1000-60-rank*4.5-lane*.7)%36+36)%36;if(!closed&&cycle>=18)continue;visitors.push({s,lane,rank,cycle,kind:0,stage:transactionStage(cycle,closed)});}}
   else {const count=Math.min(32,Math.max(0,Math.ceil(ops.concourse/80)));for(const s of sample){const a=visitActivity(s,game,now);if(a.shopping)visitors.push({s,lane:a.kind,kind:a.kind,cycle:a.cycle,stage:transactionStage(a.cycle)});}visitors.sort((a,b)=>b.cycle-a.cycle);visitors.splice(count);}
   const ranks=[0,0,0,0];for(const v of visitors)if(v.stage.stage==='queue')v.rank=ranks[v.lane]++;else v.rank=0;
   const active=new Set(visitors.map(v=>v.s.i));for(const id of positions.keys())if(!active.has(id))positions.delete(id);
   const event=game.fieldState?.socialEvent,cheer=Boolean(game.status==='Live'&&event?.id&&now-Number(event.id)>=0&&now-Number(event.id)<2200&&(event.highlight||event.type==='homerun'));const side=event?.highlightSide||event?.beneficiarySide;
   for(const v of visitors){const {s,lane,rank,kind,stage}=v,center=gate?110+lane*198:106+lane*200,p=ease(stage.progress);let x=center,y=172+rank*21;
    if(stage.stage==='approach'){x=center-62*(1-p);y=311-(101-Math.min(55,ranks[lane]*20))*p;}
    else if(stage.stage==='queue'){y=closed?171+rank*21:185+rank*23-5*p;}
    else if(stage.stage==='service'){y=169-11*p;}
    else {x=center+(gate?24:65)*p;y=gate?158-65*p:160+146*p;}
    const target={x,y:Math.min(317,y)},previous=positions.get(s.i)||target,reaction=cheer&&s.side===side&&s.look%3===0,rate=media.matches?1:Math.min(1,dt/115);
    const point=reaction?previous:{x:previous.x+(target.x-previous.x)*rate,y:previous.y+(target.y-previous.y)*rate};positions.set(s.i,point);
    const gift=plan.giveawayStock>0&&s.i%3===0&&ops.giveaways>0;
    handover(c,center,169,color,kind,gate,stage,gift);
    visitor(c,s,point.x,point.y,color,awayColor,stage.stage,kind,media.matches?0:t,gate,gift,{reaction});
    if(s.look%13===0){visitor(c,s,point.x-19,point.y+6,color,awayColor,stage.stage,kind,media.matches?0:t,gate,false,{child:true,companion:true,reaction});}
   }
   // A staff restock route is independent of customer lines and never affects modeled purchases.
   if(!gate&&!media.matches&&!cheer&&t%44000<8500){const x=32+(t%44000)/8500*748;visitor(c,{i:1,look:9,side:'neutral'},x,307,'#d1a658','#d1a658','departure',0,t,false,false);rect(c,x+10,307,12,9,'#bda177');}
   if(cheer)text(c,'THE CROWD IS CHEERING!',406,326,11,teamDisplayColor(color));
  }
  wake();return()=>{disposed=true;cancelAnimationFrame(frame);observer?.disconnect();document.removeEventListener('visibilitychange',visibility);};
 },[gate,shops,color,awayColor,sample]);
 return <div className="v77-visit"><canvas className="v771-visit-canvas" ref={ref} width={W} height={H} role="img" aria-label={gate?'Animated ticket entrance':'Animated concession and team store'}/><small>{plan.sponsorName?`Ballpark partner · ${plan.sponsorName} · `:''}Representative animated visitors · {gate?`${ops.scanned.toLocaleString()} scanned`:`${ops.concourse.toLocaleString()} in concourse`}</small></div>;
}
