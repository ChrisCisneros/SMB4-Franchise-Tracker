import React,{useEffect,useMemo,useRef} from 'react';
import {getTeamColorsByAbbr,TEAM_COLOR_BASE_MAP} from '../config/teamColors';
import {sponsorCatalog} from '../utils/networkCulture';
import {crowdSeats,seatedTarget,tripPath,pathLength,tripPose,ease,crowdBreak,stretchActive,breakProgram,sponsorLineup,sponsorBlock,souvenirEvent,winningSide,chance,crowdHash} from '../utils/crowdExperience';
const brandPalette=abbr=>{const base=TEAM_COLOR_BASE_MAP[abbr];const colors=getTeamColorsByAbbr(abbr);return {...colors,main:base?.primary||colors.main,alt:base?.accent||colors.alt,text:'#fff',abbr}};
const W=812,H=410,skins=['#e8be98','#a77555','#ebd0b7','#78503b','#c9936e','#694b3d'],neutral=['#b9c3ca','#7e8796','#c8b8a5','#505c6b','#ece6d8'];
const rr=(c,x,y,w,h,r,fill)=>{c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
const circle=(c,x,y,r,fill)=>{c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
function line(c,x,y,a,b,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
function txt(c,str,x,y,size=12,color='#fff',weight=700){c.font=`${weight} ${size}px system-ui,sans-serif`;c.fillStyle=color;c.textAlign='center';c.fillText(str,x,y)}
function fitted(c,str,x,y,max,size=11,color='#fff'){c.font=`800 ${size}px system-ui`;while(c.measureText(str).width>max&&size>5){size--;c.font=`800 ${size}px system-ui`;}txt(c,str,x,y,size,color,800)}
function person(c,s,x,y,palette,{stand=0,arms=0,sway=0,walk=0,carrying=false,flag=false,towel=false,phone=false,sad=false,ball=false,alpha=1,shirtOverride=null}={}){
 const color=shirtOverride||(s.side==='neutral'?neutral[s.look%neutral.length]:[palette.main,palette.alt,'#e9e4da',palette.main][s.look%4]),skin=skins[s.look%skins.length];
 c.save();c.globalAlpha=alpha;c.translate(x+sway,y-stand);c.rotate(sway*.015);
 c.fillStyle='#0a102650';c.beginPath();c.ellipse(0,8+stand,6,2,0,0,Math.PI*2);c.fill();
 line(c,-2,4,-3+walk,9,'#a7a9ac',2);line(c,2,4,3-walk,9,'#a7a9ac',2);
 rr(c,-4.6,-2,9.2,10,2.8,color);if(s.look%4===0)line(c,0,-1,0,6,'#e7e7e7aa',.7);
 circle(c,0,-5.8,3.5,skin);if(s.look%3!==1){c.fillStyle=color;c.beginPath();c.arc(0,-6.5,3.7,Math.PI,Math.PI*2);c.fill();rr(c,-3.8,-7,9.4,1.8,.8,color)}
 const raise=sad?7:arms;
 line(c,-3.5,0,-6,5-raise,skin,1.7);line(c,3.5,0,6,5-raise,skin,1.7);
 if(carrying){rr(c,4,1,5.5,7,1,'#e8cb91');rr(c,4,3,5.5,1.8,0,'#af4c37')}
 if(phone)rr(c,4,-3,3.5,5,1,'#b6e1ff');
 if(flag){line(c,6,5-raise,6,-17,palette.alt||'#fff',1.2);c.fillStyle=palette.main;c.beginPath();c.moveTo(6,-17);c.quadraticCurveTo(12,-20+sway,18,-15);c.lineTo(18,-8);c.quadraticCurveTo(12,-12-sway,6,-10);c.fill();txt(c,palette.abbr||'',12,-12,4.5,palette.text||'#fff',800)}
 if(towel){c.fillStyle=palette.main;c.beginPath();c.moveTo(6,-4);c.quadraticCurveTo(15,-12+sway,17,-5);c.lineTo(9,-1);c.fill()}
 if(ball)circle(c,6,-10,2.7,'#fff9e9');c.restore();
}
function board(c,a,x,y,w,h){rr(c,x,y,w,h,3,a?.brandBase||'#58388a');fitted(c,(a?.name||'NMLB NETWORK').toUpperCase(),x+w/2,y+h*.66,w-8,10,a?.brandAccent||'#e2d1ff');}
function background(plan,game,ads){const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');const sky=plan.sky==='day'?['#91c8e6','#d7e5e5']:plan.sky==='sunset'?['#754c78','#e9a17b']:['#141a32','#354560'];const gr=c.createLinearGradient(0,0,0,110);gr.addColorStop(0,sky[0]);gr.addColorStop(1,sky[1]);c.fillStyle=gr;c.fillRect(0,0,W,H);if(plan.sky!=='night')circle(c,710,plan.sky==='day'?24:64,19,'#ffdfab');
 for(let i=0;i<22;i++)rr(c,i*39-4,50+crowdHash(plan.key+i)%28,34,49,2,plan.sky==='day'?'#6d8697':'#394355');
 for(const x of [24,788]){line(c,x,94,x,10,'#8a9aa6',3);rr(c,x-18,9,36,13,3,plan.sky==='day'?'#bec8cd':'#fff1c2')}
 rr(c,8,96,W-16,249,9,'#262e39');for(let r=0;r<10;r++){rr(c,20,111+r*21,W-40,19,3,r<4?'#39424f':'#343d4a');}
 for(let i=0;i<5;i++){const x=26+i*190;rr(c,x-7,108,14,231,2,'#57616d');for(let r=0;r<10;r++)line(c,x-6,124+r*21,x+6,124+r*21,'#858d93',.8);}
 rr(c,0,337,W,45,1,'#434b58');line(c,0,350,W,350,'#79818a',1);txt(c,'GATES  /  CONCOURSE  /  TEAM STORE',406,374,10,'#d7dbe1');
 c.fillStyle='#356c48';c.beginPath();c.moveTo(0,381);c.quadraticCurveTo(W/2,414,W,381);c.lineTo(W,H);c.lineTo(0,H);c.fill();
 rr(c,255,8,302,75,7,'#151a24');txt(c,'NMLB · '+String(plan.parkName||'BALLPARK').toUpperCase(),406,22,10,'#dcc9ff');
 board(c,ads[0],45,18,200,28);board(c,ads[4],567,18,200,28);
 for(let i=0;i<3;i++)board(c,ads[i+1],26+i*254,82,249,19);
 return cv;}
export default function StadiumCrowd(props){const {plan,home,away}=props;const canvas=useRef(null),latest=useRef(props);latest.current=props;const seats=useMemo(()=>crowdSeats(plan),[plan.key,plan.homeShare,plan.awayShare,plan.neutralShare]);const palette=useMemo(()=>({home:brandPalette(home.abbr),away:brandPalette(away.abbr),neutral:{main:'#aab5be',alt:'#eee',abbr:'NMLB'}}),[home.abbr,away.abbr]);
 useEffect(()=>{const cv=canvas.current,c=cv?.getContext('2d');if(!c)return;const motion=window.matchMedia('(prefers-reduced-motion: reduce)');let frame=0,visible=true,stopped=false,lastDraw=0,last=performance.now(),clock=0,nextTrip=800,breakKey='',breakAt=0,eventKey='',eventAt=0,souvenir=null,adsKey='',adsOld=null,adsNew=null,adAt=0,staticBg=null,lastSky='',lastStatus='',finalAt=0;const trips=new Map(),visibility=new Map(),carry=new Set(),departed=new Set();let serial=0,lastProgram='';
 const observe=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;if(visible){last=performance.now();wake();}else{cancelAnimationFrame(frame);frame=0;}}):null;
 if(observe)observe.observe(cv);
 function wake(){if(!stopped&&!frame&&visible&&!document.hidden)frame=requestAnimationFrame(draw)}
 function onVisibility(){if(document.hidden){cancelAnimationFrame(frame);frame=0;}else{last=performance.now();wake();}}
 function draw(now){frame=0;if(stopped||document.hidden||!visible)return;wake();const reduced=motion.matches;if(now-lastDraw<(reduced?200:33))return;const dt=Math.min(100,now-last);last=now;lastDraw=now;clock+=dt;
 const {plan,ops,game,signs,effects,celebration}=latest.current;const breaking=crowdBreak(game),stretch=stretchActive(game),final=game.status==='Final',winner=winningSide(game);const k=breaking?game.inningStatus:'';if(k!==breakKey){breakKey=k;breakAt=clock;}
 if(lastStatus!==game.status){if(final)finalAt=clock;lastStatus=game.status;}
 const block=sponsorBlock(game);const lineup=adsNew&&adsKey===String(block)?adsNew:sponsorLineup(plan,game,sponsorCatalog),key=String(block);if(key!==adsKey||plan.sky!==lastSky){adsOld=staticBg;adsNew=lineup;adsKey=key;adAt=clock;staticBg=background(plan,game,lineup);lastSky=plan.sky;}
 if(celebration?.id&&String(celebration.id)!==eventKey){eventKey=String(celebration.id);eventAt=clock;souvenir=effects?souvenirEvent(plan,game,ops):null;}
 if(!celebration&&clock-eventAt>6000)souvenir=null;
 const eventAge=clock-eventAt,celebrating=effects&&Boolean(celebration)&&eventAge<5500;const activeEvent=celebrating?celebration:null;
 // Small bounded sample of pedestrians; rows are reserved while a trip is active.
 for(const [id,t] of trips){if(tripPose(t,clock).done){trips.delete(id);if(t.kind==='food'||t.kind==='store')carry.add(id);if(t.oneWay)departed.add(id);}}
 const occupied=seats.filter(s=>seatedTarget(s,plan,ops));
 if(!reduced&&clock>=nextTrip&&!stretch&&!celebrating){const max=breaking?7:3;const candidates=occupied.filter(s=>!trips.has(s.i)&&!departed.has(s.i)&&!Array.from(trips.values()).some(t=>t.seat.r===s.r&&t.seat.section===s.section)&&s.style!==0&&(!final||s.side!==winner));if(trips.size<max&&candidates.length){const s=candidates[crowdHash(plan.key+serial++)%candidates.length];const path=tripPath(s);const kind=final?'exit':['food','restroom','store'][s.look%3];trips.set(s.i,{seat:s,path,kind,started:clock,duration:Math.max(2100,pathLength(path)*15),hold:3200+(s.look%3500),oneWay:final});}nextTrip=clock+(breaking?950:2800)+chance(plan.key+serial+'wait')*2400;}
 // Draw static venue, then blend its digital ribbon boards at inning changes.
 c.clearRect(0,0,W,H);if(adsOld&&clock-adAt<850&&!reduced){c.drawImage(adsOld,0,0);c.globalAlpha=ease((clock-adAt)/850);c.drawImage(staticBg,0,0);c.globalAlpha=1;}else c.drawImage(staticBg,0,0);
 const poses=[...trips.values()].map(t=>({t,p:tripPose(t,clock)}));
 const program=breaking?breakProgram(plan,game,clock-breakAt):'';
 const text=activeEvent?.label||(final?`${winner==='home'?home.abbr:winner==='away'?away.abbr:'NMLB'} ${winner?'WINS!':'FINAL'}`:program||`${away.abbr} ${game.awayScore||0}  —  ${game.homeScore||0} ${home.abbr}`);
 fitted(c,text,406,46,290,17,'#fff2d0');txt(c,final?'FINAL · THANK YOU FOR COMING':program&&!activeEvent?`PRESENTED BY ${lineup[1]?.name?.toUpperCase()||'NMLB'}`:`${game.inningStatus||`${game.half||'Top'} ${game.inning||1}`}  ·  ${ops.stage}`,406,65,9,'#c8b9e4');
 let signsDrawn=0;const wave=breaking&&!stretch&&Math.floor((clock-breakAt)/15000)%3===1;
 for(const s of seats){rr(c,s.x-6.2,s.y-5,12.4,16,2,s.r<3?'#637083':'#505b6b');const target=seatedTarget(s,plan,ops)&&!departed.has(s.i),prev=visibility.get(s.i)??(target?1:0);const alpha=reduced?(target?1:0):Math.max(0,Math.min(1,prev+(target?1:-1)*dt/650));visibility.set(s.i,alpha);if(alpha<=0||trips.has(s.i))continue;
 let stand=0,arms=0,sway=0,flag=false,towel=false,sad=false;const delay=(s.look%600);const rise=ease((eventAge-delay)/500),fall=ease((5500-eventAge)/800);
 if(stretch){const a=reduced?1:ease((clock-breakAt-s.look%1000)/900);stand=6*a;arms=5+4*a;sway=reduced?0:Math.sin(clock/600+s.c*.06)*3*a;}
 else if(activeEvent?.side===s.side&&s.look%4!==0){stand=6*rise*fall;arms=9*rise*fall;flag=s.look%13===0;towel=s.look%7===0;sway=reduced?0:Math.sin(clock/170+s.look)*1.9;}
 else if(final&&effects){const a=ease((clock-finalAt-delay)/850);if(s.side===winner){stand=5*a;arms=8*a;flag=s.look%9===0;sway=reduced?0:Math.sin(clock/300+s.look)*2;}else sad=s.look%4===0;}
 else if(wave&&effects){const phase=((clock-breakAt)%4200)/4200*48-4;const a=ease(1-Math.abs(s.c-phase)/4);stand=7*a;arms=10*a;}
 for(const {t,p} of poses){if(p.visible&&t.seat.r===s.r&&t.seat.section===s.section&&Math.abs(p.y-(s.y-10))<13)stand=Math.max(stand,8*ease(1-Math.abs(s.x-p.x)/30));}
 const isCatch=effects&&souvenir?.seatId===s.i&&eventAge>1700&&eventAge<5500;const phone=!breaking&&!activeEvent&&(s.look%17===0)&&Math.sin(clock/2200+s.look)>.75;
 if(isCatch){stand=7;arms=12;}const shirtOverride=plan.promoId==='rally-towel'?null:plan.promoType==='giveaway'&&s.side==='home'&&s.look%11===0?palette.home.main:null;
 person(c,s,s.x,s.y,palette[s.side],{stand,arms,sway,flag,towel,phone,sad,ball:isCatch,carrying:carry.has(s.i),alpha,shirtOverride});
 if(signs&&signsDrawn<6&&s.look%67===0&&alpha>.8){const text=s.side==='away'?`GO ${away.abbr}!`:s.side==='neutral'?'LOVE BASEBALL':plan.promoType==='giveaway'&&s.look%2===0?'HERE FOR THE GIVEAWAY':plan.homeTitles>=3&&home.abbr==='SF'?'COMEBACK KINGS':`LET'S GO ${home.abbr}!`;c.save();c.translate(s.x,s.y-18-stand);c.rotate((s.look%9-4)*Math.PI/180);rr(c,-28,-7,56,13,1,s.side==='away'?palette.away.main:'#f4dfae');fitted(c,text,0,2,52,7,s.side==='away'?palette.away.text:'#241b23');c.restore();signsDrawn++;}
 }
 for(const {t,p} of poses){if(p.visible)person(c,t.seat,p.x,p.y,palette[t.seat.side],{stand:2,walk:reduced?0:Math.sin(clock/85)*2.5,carrying:p.carrying});}
 // Incoming groups on the concourse: a representative sample, not a literal headcount.
 if(!reduced&&game.status==='Warmup')for(let i=0;i<Math.min(6,Math.ceil((ops.gateQueue||0)/250));i++){const t=((clock+i*1300)%9000)/9000;const s=seats[(i*61+12)%seats.length];person(c,s,35+t*740,360+(i%2)*9,palette[s.side],{walk:Math.sin(clock/90+i)*2});}
 if(effects&&souvenir&&eventAge<1700){const target=seats[souvenir.seatId];if(target){const t=ease(eventAge/1700);circle(c,W+18+(target.x-W-18)*t,95+(target.y-109)*t-80*Math.sin(t*Math.PI),3,'#fffdf3');}}
 if(effects&&souvenir&&eventAge>=1700&&eventAge<5200){rr(c,285,345,242,23,4,'#1b2030');txt(c,`SOUVENIR! · ${souvenir.kind.toUpperCase()}`,406,360,10,'#f7d99e');}
 if(effects&&activeEvent?.fireworks&&(plan.tradition==='Fireworks'||plan.promoId==='fireworks')){for(let j=0;j<3;j++){const t=(eventAge-j*300)/2500;if(t<0||t>1)continue;const x=120+j*280,y=32+j%2*24;for(let i=0;i<16;i++){const a=i*Math.PI/8,r=5+40*ease(t);c.globalAlpha=1-t;line(c,x+Math.cos(a)*r*.65,y+Math.sin(a)*r*.65,x+Math.cos(a)*r,y+Math.sin(a)*r,[palette.home.main,'#f7d782','#fff'][i%3],2);}c.globalAlpha=1;}}
 if(effects&&activeEvent?.fireworks&&plan.tradition!=='Fireworks'&&plan.promoId!=='fireworks'&&!reduced){c.save();c.globalAlpha=.16*Math.max(0,1-eventAge/5000);c.fillStyle=palette.home.main;c.beginPath();c.moveTo(24,22);c.lineTo(170+Math.sin(clock/400)*60,335);c.lineTo(20,335);c.fill();c.beginPath();c.moveTo(788,22);c.lineTo(640-Math.sin(clock/400)*60,335);c.lineTo(790,335);c.fill();c.restore();}
 if(breaking&&!stretch&&!celebrating){const focus=occupied[crowdHash(plan.key+program+breakKey)%Math.max(1,occupied.length)];if(focus&&/CAM|SIGN/.test(program)){rr(c,580,346,213,33,4,'#192333');person(c,focus,598,363,palette[focus.side],{stand:1,arms:6});fitted(c,`${program} · SECTION ${focus.section+1}`,695,360,180,10,'#e4cbff');txt(c,'SIMULATED FAN SPOTLIGHT',695,372,8,'#d6dbe3');}else if(program==='BALLPARK TRIVIA'){rr(c,260,345,292,24,4,'#192333');const qs=['How many outs in a full inning?  6','How many bases on a diamond?  4','What does a grand slam score?  4 runs','How many strikes for a strikeout?  3'];fitted(c,qs[crowdHash(plan.key+breakKey)%qs.length],406,360,280,11,'#e4cbff');}else if(program==='MASCOT MOMENT'){rr(c,328,345,156,27,4,'#192333');circle(c,350,355,7,palette.home.main);circle(c,345,351,3,palette.home.alt);circle(c,355,351,3,palette.home.alt);circle(c,347,355,1,'#fff');circle(c,353,355,1,'#fff');txt(c,'MASCOT WAVE!',416,361,10,'#f6e5c8');}else if(program==='SPONSORED FAN CHALLENGE'){rr(c,275,345,262,25,4,'#192333');fitted(c,`MAKE SOME NOISE · ${lineup[2]?.name||'NMLB'}`,406,361,250,11,'#e4cbff');}}
 txt(c,'BALLPARK LIVE · SIMULATED CROWD',406,400,9,'#ecf2e5');
 }
 onVisibility();document.addEventListener('visibilitychange',onVisibility);return()=>{stopped=true;cancelAnimationFrame(frame);observe?.disconnect();document.removeEventListener('visibilitychange',onVisibility)};
 },[plan.key,plan.sky,seats,palette,home.abbr,away.abbr]);
 return <canvas ref={canvas} className="nmlb74-crowd" width={W} height={H} role="img" aria-label={`Simulated mixed stadium crowd, ${props.ops.seated.toLocaleString()} fans seated. ${props.game.inningStatus||props.game.status}.`}/>;
}
