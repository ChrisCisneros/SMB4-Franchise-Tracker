// Presentation only. No standings, score, or historic venue writes.
export const clamp01=v=>Math.max(0,Math.min(1,v));
export const easing=v=>{const t=clamp01(v);return t*t*(3-2*t);};
const number=v=>Number(v)||0;
const other=s=>s==='home'?'away':'home';
export const battingSide=g=>g.half==='Bottom'?'home':'away';
export const isBreak=g=>/^(mid|end)\b/i.test(g.inningStatus||'');
export const winningSide=g=>number(g.homeScore)===number(g.awayScore)?null:number(g.homeScore)>number(g.awayScore)?'home':'away';
export function finalOutStand(g={}){return g.status==='Live'&&!isBreak(g)&&number(g.inning)>=9&&number(g.outs)===2;}
export function walkoffThreat(g={}){return g.status==='Live'&&!isBreak(g)&&g.half==='Bottom'&&number(g.inning)>=9&&number(g.homeScore)<=number(g.awayScore)&&number(g.awayScore)-number(g.homeScore)<=['first','second','third'].filter(k=>g.bases?.[k]).length;}
export function situation(g={}){
 if(g.status!=='Live'||isBreak(g))return null;
 const side=battingSide(g),half=`${g.inning}:${side}`,bases=g.bases||{},outs=number(g.outs),strikes=number(g.strikes),balls=number(g.balls);
 const make=(key,title,subtitle,kind)=>({key:`${half}:${key}`,title,subtitle,kind});
 if(bases.first&&bases.second&&bases.third)return make('loaded',side==='home'?'BASES LOADED!':'HOLD THE LINE!',side==='home'?"BRING 'EM HOME!":'BASES LOADED · KEEP THEM STRANDED','bases');
 if(finalOutStand(g))return make('stand','EVERYBODY ON YOUR FEET!',side==='away'?'DEFENSE · MAKE SOME NOISE!':'LET’S KEEP THE RALLY ALIVE!','rally');
 if(walkoffThreat(g)&&side==='home')return make('walkoff','THE MOMENT IS NOW','POTENTIAL WALK-OFF · STAY LOUD','rally');
 if(balls===3&&strikes===2)return make('full','THE PAYOFF PITCH','FULL COUNT · 3–2','count');
 if(outs===2&&(bases.second||bases.third))return make('runners',side==='home'?'KEEP THE RALLY ALIVE!':'ONE MORE OUT!',side==='home'?'RUNNERS IN SCORING POSITION':'KEEP THEM STRANDED','bases');
 if(number(g.inning)>9)return make('extras','FREE BASEBALL!','EVERY PITCH MATTERS','ball');
 return null;
}
// A stable trigger per situation. Normal pitch count changes cannot restart a loaded-bases or standing presentation.
export function tickSituation(state,g,clock,blocked=false){const next=situation(g);if(!next){state.key='';state.at=null;return null;}if(state.key!==next.key){state.key=next.key;state.at=null;}if(blocked)return null;if(state.at===null||state.at===undefined)state.at=clock;const age=clock-state.at;return age>=0&&age<8500?next:null;}
export function gameResultEmotion(g={}){
 if(g.status!=='Final')return null;
 const winner=winningSide(g);if(!winner)return null;
 const milestones=Array.isArray(g.historyMilestones)?g.historyMilestones:[];
 const home=milestones.filter(e=>String(e.teamId)===String(g.homeTeamId));
 const away=milestones.filter(e=>String(e.teamId)===String(g.awayTeamId));
 const clinch=e=>e.kind==='race'&&/CLINCHED/i.test(e.label||'');
 const eliminated=e=>e.kind==='race'&&/ELIMINAT/i.test(e.label||'')&&!/DIVISION/i.test(e.label||'');
 const homeEliminated=home.some(eliminated)||(g.seriesClinched===true&&winner==='away');
 const awayEliminated=away.some(eliminated)||(g.seriesClinched===true&&winner==='home');
 const homeClinch=home.find(clinch),awayClinch=away.find(clinch);
 const homeMilestone=home.find(e=>e.kind==='milestone'&&/WINS|RECORD|STRAIGHT/i.test(e.label||''));
 const walkoff=winner==='home'&&g.walkoff===true&&g.walkoffVerified===true;
 let level=g.gameType==='playoff'?2:1;
 if(walkoff)level=Math.max(level,2);
 if(homeClinch||awayClinch||g.seriesClinched||homeEliminated||awayEliminated)level=3;
 if(g.leagueChampionshipClinched)level=4;
 if(g.championshipClinched)level=5;
 let title='',subtitle='',kind='star',homeCelebrate=false;
 if(homeEliminated){title='OUR SEASON ENDS';subtitle=g.championshipClinched&&winner==='away'?'VISITORS WIN THE WORLD SERIES':g.seriesClinched&&winner==='away'?'VISITORS ADVANCE · THANK YOU, FANS':'THANK YOU FOR BELIEVING';kind='farewell';}
 else if(g.championshipClinched){title=winner==='home'?'WORLD SERIES CHAMPIONS!':'VISITORS WIN THE WORLD SERIES';subtitle=winner==='home'?'FOREVER IN HISTORY':'THANK YOU, HOME SUPPORTERS';kind=winner==='home'?'trophy':'farewell';homeCelebrate=winner==='home';}
 else if(g.leagueChampionshipClinched||g.seriesClinched){title=winner==='home'?(g.leagueChampionshipClinched?'LEAGUE CHAMPIONS!':'ADVANCING!'):'VISITORS ADVANCE';subtitle=winner==='home'?'THE ROAD CONTINUES':'THANK YOU, HOME SUPPORTERS';kind=winner==='home'?(g.leagueChampionshipClinched?'trophy':'bracket'):'farewell';homeCelebrate=winner==='home';}
 else if(homeClinch){title=homeClinch.label;subtitle='THE ROAD CONTINUES';kind='trophy';homeCelebrate=true;}
 else if(homeMilestone){title=homeMilestone.label;subtitle='MAKING HISTORY';kind='trophy';homeCelebrate=true;}
 else if(walkoff){title='WALK-OFF WIN!';subtitle='WHAT A FINISH!';kind='star';homeCelebrate=true;}
 else if(winner==='home'&&g.gameType==='playoff'){title='POSTSEASON VICTORY!';subtitle='ONE GAME CLOSER';kind='bracket';homeCelebrate=true;}
 else if(awayClinch){title='VISITORS CLINCH';subtitle='THANK YOU FOR YOUR SUPPORT';kind='farewell';}
 return {winner,loser:other(winner),level,walkoff,homeEliminated,awayEliminated,homeClinch:!!homeClinch,awayClinch:!!awayClinch,title,subtitle,kind,homeCelebrate,duration:level>=5?65000:level>=3?45000:walkoff?32000:22000};
}
export function recordPulse(chase){if(!chase||!Number.isFinite(chase.wins)||!Number.isFinite(chase.record?.wins))return null;const w=chase.wins,r=chase.record.wins,d=w-r;if(d<-2)return null;if(d<0)return {label:'THE CHASE CONTINUES',detail:`${-d+1} WINS TO A NEW RECORD`,boost:12};if(d===0)return {label:'FRANCHISE RECORD TIED',detail:`${w} WINS · ONE FROM HISTORY`,boost:20};if(d<=2)return {label:'HISTORY MADE!',detail:`${w} WINS · PREVIOUS RECORD ${r}`,boost:17};if(d%3===0||[30,32,35,40].includes(w))return {label:'EXTENDING THE LEGACY',detail:`${w} WINS · ${d} ABOVE THE OLD RECORD`,boost:14};return null;}
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*easing(t),y:a.y+(b.y-a.y)*easing(t)});
// Dugouts sit along the actual foul-side wall, not in the seating wings.
// The field has a 1008:302 projection; match CSS roof size and angle in that space.
const dugoutCache=new Map();
export function dugout(side,parkPoints=''){
 const key=side+':'+parkPoints;
 if(dugoutCache.has(key))return dugoutCache.get(key);
 const left=side==='home',sign=left?-1:1,ratio=1008/302,y=80;
 const polygon=String(parkPoints||'').trim().split(/\s+/).map(p=>p.split(',').map(Number)).filter(p=>p.length===2&&p.every(Number.isFinite));
 const edge=at=>{
  const xs=polygon.flatMap(([ax,ay],i)=>{const [bx,by]=polygon[(i+1)%polygon.length];return (ay>at)!==(by>at)?[ax+(bx-ax)*(at-ay)/(by-ay)]:[];});
  return xs.length?(left?Math.min(...xs):Math.max(...xs)):50+sign*(88-at)*1.05;
 };
 const angle=(left?1:-1)*Math.max(12,Math.min(30,Math.atan2(8/ratio,Math.abs(edge(84)-edge(76)))*180/Math.PI));
 const radians=angle*Math.PI/180,cos=Math.cos(radians),sin=Math.sin(radians);
 // Keep the complete roof outside the playing surface, including irregular foul walls.
 let x=edge(y)+sign*1.1;
 for(let i=0;i<=60;i++)for(let j=0;j<=40;j++){
  if(i!==0&&i!==60&&j!==0&&j!==40)continue;
  const u=-3+i/10,v=-2+j/10;
  const dx=u*cos-v/ratio*sin,dy=u*ratio*sin+v*cos;
  const limit=edge(y+dy)+sign*.45-dx;
  x=left?Math.min(x,limit):Math.max(x,limit);
 }
 const gate={x,y,angle};
 if(dugoutCache.size>=128)dugoutCache.clear();
 dugoutCache.set(key,gate);return gate;
}
const mound={x:50,y:70},plate={x:50,y:88};
const defense=[mound,{x:50,y:92},{x:69,y:65},{x:59,y:55},{x:41,y:55},{x:31,y:65},{x:30,y:32},{x:50,y:24},{x:70,y:32}];
export function postgameActors(g,age,parkPoints){const result=gameResultEmotion(g);if(!result||age<0||age>=result.duration+12000)return [];const fielding=other(battingSide(g)),actors=[];const center=result.walkoff?plate:mound;for(const side of ['home','away'])for(let i=0;i<9;i++){const gate=dugout(side,parkPoints),start=side===fielding?defense[i]:i===0?plate:{x:gate.x+(side==='home'?1:-1)*(1+(i%3)*.7),y:gate.y-1-Math.floor(i/3)*1.2};const delay=i*240;const t=age-delay;const win=side===result.winner;const angle=i*Math.PI*2/9;const dest={x:center.x+Math.cos(angle)*6,y:center.y+Math.sin(angle)*8};let point,alpha=1,action='walk';if(!win){const linger=result.level>=3?3500:1000;const f=clamp01((t-linger)/9500);point=lerp(start,gate,f);alpha=1-clamp01((f-.82)/.18);action=t<linger?'sad':'walk';}else if(t<9000){point=lerp(start,dest,clamp01(t/9000));}else if(t<result.duration){point=dest;action='celebrate';}else {const f=clamp01((t-result.duration)/10000);point=lerp(dest,gate,f);alpha=1-clamp01((f-.82)/.18);}if(alpha>.001)actors.push({id:`${side}:${i}`,side,...point,alpha,action,index:i});}return actors;}
export function pitchingActors(g,age){if(g.status!=='Delay'||!/pitching change/i.test(g.delayReason||''))return [];const side=other(battingSide(g));if(age<5200){const t=clamp01(age/5200);return [{id:'outgoing',side,...lerp(mound,plate,t),alpha:1-clamp01((t-.78)/.22),action:'walk',index:0}];}const t=clamp01((age-5200)/7500);return [{id:'incoming',side,...lerp({x:50,y:9},mound,t),alpha:Math.min(1,t*6),action:t<1?'walk':'warmup',index:1}];}
// The incoming defense stays on the field until the break actually ends.
export const CHANGEOVER_READY_MS=5500+6100+(defense.length-1)*110;
export function inningActors(g,age,parkPoints){
 if(g.status!=='Live'||!isBreak(g)||age<0)return [];
 const outgoing=/^mid/i.test(g.inningStatus)?'home':'away',incoming=other(outgoing);
 return defense.flatMap((p,i)=>{
  const delay=i*110,a=clamp01((age-delay)/5200),b=clamp01((age-5500-delay)/6100);
  const out={id:'out:'+i,side:outgoing,...lerp(p,dugout(outgoing,parkPoints),a),alpha:1-clamp01((a-.8)/.2),action:'walk',index:i};
  const enter={id:'in:'+i,side:incoming,...lerp(dugout(incoming,parkPoints),p,b),alpha:Math.min(1,b*5),action:b<1?'walk':age>=CHANGEOVER_READY_MS?'warmup':'ready',index:i};
  return [out,enter].filter(x=>x.alpha>.001);
 });
}
// Throws exist only between visible, stationary incoming defenders. No free-floating CSS loops.
export function inningWarmupBalls(actors,age){
 if(age<CHANGEOVER_READY_MS)return [];
 const ready=new Map(actors.filter(a=>a.action==='warmup'&&a.alpha>=1).map(a=>[a.id,a]));
 return [[6,7],[4,2],[0,1]].flatMap(([i,j],index)=>{
  const a=ready.get('in:'+i),b=ready.get('in:'+j);
  if(!a||!b||a.side!==b.side)return [];
  const elapsed=age-CHANGEOVER_READY_MS-350-index*650;
  if(elapsed<0)return [];
  const cycle=elapsed%3400,returning=cycle>=1700,t=(cycle%1700-350)/950;
  if(t<0||t>1)return [];
  const from=returning?b:a,to=returning?a:b;
  return [{id:'warmup:'+index,x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t-Math.sin(Math.PI*t)*2}];
 });
}
// A queued play retains its original batting side even if the game has advanced to the next half.
export function eventBattingSide(event,g={}){
 const side=event?.battingSide||event?.side;
 return side==='home'||side==='away'?side:event?.half==='Top'?'away':event?.half==='Bottom'?'home':battingSide(g);
}


// Scoring graphics rely on the committed event, not the operator's draft ball position.
export function scoringPresentation(g={},now=Date.now()){
 if(g.status!=='Live')return null;
 const e=g.fieldState?.socialEvent,age=now-Number(e?.id);
 if(e&&Number.isFinite(age)&&age>=0&&age<8500){
  const side=e.battingSide||e.side;if(side==='home'){
   const before=Number(e.homeScoreBefore)-Number(e.awayScoreBefore),after=Number(e.homeScoreAfter)-Number(e.awayScoreAfter);
   if(e.type==='homerun'){
    if(age<5360)return null;
    const runs=Number(e.homeScoreAfter)-Number(e.homeScoreBefore);
    if(runs===4)return {title:'GRAND SLAM!',subtitle:'FOUR RUNS COME HOME!',kind:'star'};
    const appearances=new Set(['single','double','triple','homerun','walk','intentionalwalk','hitbypitch','error','sacfly','strikeout','calledstrikeout','groundout','flyout','lineout','popup','doubleplay','fielderschoice','fielderschoicesafe','throwingerror','errorout','droppedthirdstrike','catcherinterference','sacbunt']);
    const entries=(g.commentaryEvents||[]).filter(x=>appearances.has(x.type));const prev=entries.at(-2),last=entries.at(-1);
    if(prev?.type==='homerun'&&last?.type==='homerun'&&prev.side==='home'&&last.side==='home'&&prev.inning===last.inning&&prev.half===last.half)return {title:'BACK TO BACK!',subtitle:'CONSECUTIVE HOME RUNS',kind:'star'};
   }else if(Number.isFinite(before)&&Number.isFinite(after)&&Number(e.homeScoreAfter)>Number(e.homeScoreBefore)){
    if(before<=0&&after>0)return {title:'WE TAKE THE LEAD!',subtitle:'KEEP THAT ENERGY GOING!',kind:'rally'};
    if(before<0&&after===0)return {title:'ALL TIED UP!',subtitle:'BELIEVE IN THE COMEBACK',kind:'rally'};
   }
  }
 }
 const runner=g.fieldState?.runnerEvent,runnerAge=now-Number(runner?.id);
 if(runner?.source==='stolen-base'&&runner.side==='home'&&runnerAge>=0&&runnerAge<6000)return {title:'STOLEN BASE!',subtitle:'SPEED ON THE DIAMOND',kind:'bases'};
 return null;
}
