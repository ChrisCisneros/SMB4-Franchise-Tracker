import {crowdBreak,stretchActive,souvenirEvent} from './crowdExperience';
import {buildOperationsPlan,liveOperations,formatNumber} from './leagueOperations';
import {buildAttendanceForecast} from './ballparkLifeUtils';
import {sponsorCampaigns,clubCulture} from './networkCulture';
import {buildSeasonCalendar,inferredLeagueDayIndex,getCalendarAnchorTeam,anchorRegularFinals,getScheduleEntry,leagueDayMeta,isCalendarAnchorGame} from './seasonCalendarUtils';
import {getScheduledGameNight} from './gameNightUtils';
import {ceremonyForGame} from './ceremonyUtils';
import {isNmlbPostseason} from './nmlbPostseasonLifeUtils';

export const hash = s => {let h=2166136261;for(const c of String(s)){h=Math.imul(h^c.charCodeAt(0),16777619)}return h>>>0};
const pick=(a,k)=>a[hash(k)%a.length];
const n=x=>Math.max(0,Number(x)||0);
const brand={name:"Nicky's Major League Baseball",abbr:'NMLB',handle:'@NMLB'};
const labels={single:'single',double:'double',triple:'triple',homerun:'home run',flyout:'flyout',groundout:'groundout',lineout:'lineout',popup:'popout',doubleplay:'double play',strikeout:'strikeout',calledstrikeout:'called strikeout',walk:'walk',hitbypitch:'hit by pitch',error:'error',sacfly:'sacrifice fly',fielderschoice:"fielder's choice",caughtstealing:'caught stealing',pickoff1:'pickoff attempt at first',pickoff2:'pickoff attempt at second',pickoff3:'pickoff attempt at third',intentionalwalk:'intentional walk'};
const defense=new Set(['flyout','groundout','lineout','popup','doubleplay','strikeout','calledstrikeout','caughtstealing','pickoff1','pickoff2','pickoff3']);
const types=['loyalist','analyst','skeptic','comedian','collector','traditionalist','casual','optimist','rival','scorekeeper','traveler','rookie fan'];
const names=['Dugout','Bleacher','Harbor','Diamond','BoxSeat','Rally','Scorebook','Clubhouse','Concourse','Bullpen','Grandstand','WarningTrack','Infield','ExtraInnings','RoadTrip','Pennant','Ballpark','FoulPole'];
export function fanIdentity(team,i){const abbr=team?.abbr||'NMLB',k=`${abbr}-${i}`,style=types[i%types.length];const name=`${abbr} ${names[i%names.length]}${i>=names.length?' '+(1+Math.floor(i/names.length)):''}`;return {name,handle:`@${abbr.toLowerCase()}_${names[i%names.length].toLowerCase()}${i>=names.length?1+Math.floor(i/names.length):''}`,kind:'fan',team:team||null,badge:style,style,optimism:hash(k+'opt')%101,humor:hash(k+'hum')%101,tone:'neutral'}}
const official=team=>({name:team?`${team.city||''} ${team.name||team.abbr}`.trim():brand.name,handle:team?`@${team.abbr}Baseball`:brand.handle,kind:team?'team-official':'league',team:team||null,badge:'VERIFIED',tone:'official',style:'official'});
const reporter={name:'NMLB Network Desk',handle:'@NMLBNetwork',kind:'media',team:null,badge:'NETWORK',tone:'media',style:'analyst'};
export function promotionCampaigns(data,teams){
 const preseason=Boolean(data.presentationOffseason&&data.leagueExtras?.preparedSeason===data.activeSeasonName&&data.leagueExtras?.preparedSeason);
 if((data.presentationOffseason&&!preseason)||isNmlbPostseason(data))return [];
 const anchor=getCalendarAnchorTeam(data,teams);if(!anchor)return [];
 const slots=buildSeasonCalendar(data,teams),today=inferredLeagueDayIndex(data,teams),completed=anchorRegularFinals(data,teams).length;
 return slots.flatMap(slot=>slot.gameNumbers.map(gameNumber=>({slot,gameNumber}))).filter(({slot,gameNumber})=>preseason?gameNumber<=6:slot.slotIndex>=today&&slot.slotIndex<=today+3&&gameNumber>completed).flatMap(({slot,gameNumber})=>{
 const schedule=getScheduleEntry(data,gameNumber),promo=getScheduledGameNight(data,gameNumber);if(!promo||!schedule||schedule.location!=='home')return [];
 const days=slot.slotIndex-today;return [{id:`${data.activeSeasonName||'season'}-promo-${gameNumber}-${promo.id||promo.name}`,promo,team:anchor,days,gameNumber,opponent:schedule.opponentAbbr,day:slot.label,date:slot.dateLabel||'',stage:preseason?'PRESEASON PREVIEW':days===0?'GAME DAY':days===1?'TOMORROW':`IN ${days} LEAGUE DAYS`}];
 });
}
export function cultureFacts(data,team){
 const history=data.seasonHistory||[],abbr=team?.abbr; if(!abbr)return [];
 const titles=new Set(history.filter(s=>s.championTeamId===team.id||s.championAbbr===abbr).map(s=>s.seasonName||s.name||s.championTeamId));
 const games=[...(data.games||[]),...history.flatMap(s=>s.games||[])],seen=new Set();let biggest=0,meetings=0,comeback=0;
 for(const g of games){if(g.status!=='Final'||![g.awayTeamId,g.homeTeamId].includes(team.id))continue;const key=g.id||`${g.seasonName}-${g.date}-${g.awayTeamId}-${g.homeTeamId}-${g.awayScore}-${g.homeScore}`;if(seen.has(key))continue;seen.add(key);meetings++;const margin=g.awayTeamId===team.id?n(g.awayScore)-n(g.homeScore):n(g.homeScore)-n(g.awayScore);biggest=Math.max(biggest,margin);
 if(margin>0&&Array.isArray(g.awayInnings)&&Array.isArray(g.homeInnings)&&g.awayInnings.reduce((x,y)=>x+n(y),0)===n(g.awayScore)&&g.homeInnings.reduce((x,y)=>x+n(y),0)===n(g.homeScore)){
  let a=0,h=0,deficit=0;for(let i=0;i<Math.min(20,Math.max(g.awayInnings.length,g.homeInnings.length));i++){a+=n(g.awayInnings[i]);deficit=Math.max(deficit,g.awayTeamId===team.id?h-a:a-h);h+=n(g.homeInnings[i]);deficit=Math.max(deficit,g.awayTeamId===team.id?h-a:a-h);}comeback=Math.max(comeback,deficit);
 }}
 const out=[];if(titles.size)out.push(`${abbr} has ${titles.size} archived championship${titles.size===1?'':'s'}.`);if(biggest>=10)out.push(`The archive remembers a ${biggest}-run ${abbr} win.`);if(comeback>=4)out.push(`Remember that ${comeback}-run deficit ${abbr} overcame? The archive does.`);if(meetings>0)out.push(`${meetings} recorded ${abbr} finals in the league archive.`);if(abbr==='SF'&&titles.size>=3)out.push('Comeback Kings is part of San Francisco fan culture.');return out;
}
export function gameContext(g,away,home,now){
 const a=n(g.awayScore),h=n(g.homeScore),gap=Math.abs(a-h),inning=n(g.inning)||1,half=g.half==='Bottom'?'Bottom':'Top';
 const events=['socialEvent','playEvent','runnerEvent','cueEvent'].map(k=>g.fieldState?.[k]).filter(e=>e?.id&&Number(e.id)>1e12&&now-Number(e.id)>=-15000&&now-Number(e.id)<=24000).sort((x,y)=>Number(y.id)-Number(x.id));
 const newest=events[0];const e=newest&&(!Number.isFinite(Number(newest.awayScoreAfter))||(n(newest.awayScoreAfter)===a&&n(newest.homeScoreAfter)===h))?newest:null;const type=e?.type||e?.kind,label=labels[type]||'',side=e?.beneficiarySide||(defense.has(type)?e?.fieldingSide:e?.battingSide||e?.side),beneficiary=side==='away'?away:side==='home'?home:null;
 const prev=Array.isArray(g.history)?g.history[g.history.length-1]:null;const beforeA=Number(e?.awayScoreBefore??prev?.awayScore),beforeH=Number(e?.homeScoreBefore??prev?.homeScore),knownBefore=Number.isFinite(beforeA)&&Number.isFinite(beforeH),swing=knownBefore?Math.max(0,a-beforeA)+Math.max(0,h-beforeH):0;
 const score=`${away.abbr} ${a} – ${home.abbr} ${h}`,situation=gap===0?'tied':gap<=2?'close':gap>=8?'blowout':'margin';
 return {a,h,gap,inning,half,score,situation,leader:a>h?away:h>a?home:null,outs:n(g.outs),traffic:['first','second','third'].filter(k=>g.bases?.[k]).length,e,label,beneficiary,swing,leadChanged:knownBefore&&(beforeA-beforeH)*(a-h)<0,token:`${label?e?.id:'state'}:${a}:${h}:${inning}:${half}:${n(g.outs)}:${['first','second','third'].map(k=>g.bases?.[k]?1:0).join('')}`};
}
function baseReaction(f,c,phase,k,foe){
 const team=f.team,lead=c.leader?.id===team?.id,trail=Boolean(c.leader)&&!lead,own=c.beneficiary?.id===team?.id;
 const score=c.score,at=`${c.half.toLowerCase()} ${c.inning}`,margin=c.gap,club=team.abbr;
 if(phase==='warmup')return pick([`First pitch can't come soon enough. ${club} today.`,`What are we expecting from ${club} against ${foe.abbr}?`,`New game, clean slate.`,`My prediction: I'm not making one until we see a pitch.`,`Anyone else following ${club} from home?`,`I want a clean start from ${club}.`],k);
 if(phase==='delay')return pick([`At least we have time to check the other scores.`,`Still here. ${score}.`,`Anyone got an update on the delay?`,`The wait is worse than the baseball sometimes.`],k);
 if(phase==='postgame')return pick(lead?[`${score}. That one's going in the scrapbook.`,`Taking the ${club} win and enjoying my evening.`,`Final score looks good from here. ${score}.`,`A win for ${club}. On to the next one.`]:trail?[`${score}. Not the result I wanted.`,`Time to stop refreshing the box score.`,`That final is going to sting for a while.`,`We have another game to look forward to. ${score}.`]:[`Final: ${score}.`],k);
 if(f.style==='analyst'||f.style==='scorekeeper')return pick([`${score}, ${at}. ${c.traffic} on base, ${c.outs} out.`,c.leader?`${c.leader.abbr} has a ${margin}-run cushion in the ${c.inning}${c.inning===1?'st':c.inning===2?'nd':c.inning===3?'rd':'th'}.`:`Still even at ${c.a} apiece.`,`${club} perspective: ${lead?'protect the lead':trail?`need ${margin} to tie`:'the next run breaks the tie'}.`,`${score}. ${c.outs} out${c.outs===1?'':'s'} right now.`],k);
 if(c.label&&c.beneficiary&&hash(k+'play')%3===0)return pick([`${c.label.charAt(0).toUpperCase()+c.label.slice(1)} for ${c.beneficiary.abbr}. ${own?'love seeing that':'not what I wanted'}.`,`${own?'Needed that':'That hurts'}. ${score}.`,`A ${c.label} there. ${own?'I will take it':'Credit where it is due'}.`],k);
 if(c.situation==='blowout')return pick(lead?[`Up ${margin}. I can finally unclench.`,`${club} by ${margin} and I'm still watching every pitch.`,`A ${margin}-run lead. Save some for tomorrow, please.`,`Not calling this a close game. ${score}.`,`This is a very comfortable scoreboard.`,`Imagine explaining this score to someone who just tuned in. ${score}.`]:[`Down ${margin}. I'm here out of loyalty at this point.`,`${margin} runs just to tie. That is a lot of baseball.`,`Can we get one good inning at least?`,`${score}. I have no words.`,`The comeback math is not looking friendly.`,`I refuse to leave, but this is testing me.`],k);
 if(c.situation==='tied')return pick([`All square at ${c.a}.`, `A tie in the ${at}. Who breaks it?`,`My stress level is not reflected in this scoreboard.`,`Even game. Keep it simple, ${club}.`,`Nobody has the lead right now.`,`One run changes the entire conversation.`],k);
 if(c.situation==='close')return pick(lead?[`${margin}-run lead. Not a single free out, please.`,`Can we get some insurance? ${score}.`,`Ahead, but not comfortable.`,`Holding my breath for this one.`,`Every run matters with this margin.`]:[`Only ${margin} to tie. I'm not going anywhere.`,`This is still within reach. ${score}.`,`Get a runner on and let's see what happens.`,`Need ${margin}, not a miracle.`,`One good sequence and we're back in it.`],k);
 return pick(lead?[`${club} up ${margin}. Keep adding.`,`I like this lead, but let's keep working.`,`Scoreboard check: ${score}.`,`Protect the cushion.`,`Would love another run or two.`]:[`Need ${margin} to tie. Start with one.`,`There is work to do, ${club}.`,`Can't get ${margin} back in one swing.`,`Not giving up, just being realistic. ${score}.`,`A few clean innings would help.`],k);
}
function reaction(f,c,phase,k,foe){
 const team=f.team,lead=c.leader?.id===team?.id,trail=Boolean(c.leader)&&!lead;
 let text=baseReaction(f,c,phase,k,foe);
 if(phase==='live'){
  const club=team.abbr,score=c.score,margin=c.gap,at=`${c.half.toLowerCase()} ${c.inning}`;
  const voices={
   loyalist: [lead?`That's my ${club}. Keep the foot down.`:trail?`Still wearing the colors. ${margin} back or not.`:`Still here for ${club}.`, `Watching until the final out. ${score}.`],
   skeptic:[lead?`Good cushion, but the scoreboard isn't final.`:trail?`I'm going to need more than optimism at ${score}.`:`Neither side has convinced me yet.`,trail?`Can we at least make ${margin} look a little smaller?`:`Let's see what the next inning brings.`],
   comedian:[c.gap>=8?(lead?`Someone check the scoreboard battery. ${score}.`:`I ordered baseball, not a math assignment. Down ${margin}.`):`My group chat has become a baseball support group.`, `Current plans: sit here and overanalyze ${at}.`],
   collector:[`Scorebook update: ${score}, ${at}.`, `This is going into my game-day notes. ${score}.`],
   traditionalist:[`The best part of baseball is that the clock can't end it. ${score}.`, `Keeping score the old way. ${c.outs} out in the ${at}.`],
   casual:[`Just checking in. ${score}?`, `Following on the NMLB app today.`,c.gap>=8?`Okay, that's quite a margin.`:`What a game to follow.`],
   optimist:[trail?`One inning at a time. ${margin} to tie.`:lead?`Love seeing ${club} ahead. Keep going!`:`Let's go ${club}!`, `I'm here for whatever happens next.`],
   rival:[lead?`Enjoy the scoreboard, ${foe.abbr} fans. ${score}.`:trail?`Yes, I can read the score. No, I'm not switching teams.`:`Nobody gets bragging rights yet.`, `The ${club}/${foe.abbr} chat is going to have opinions about this.`],
   traveler:[`Checking the score from the road. ${score}.`, `Would rather be in the stands than staring at this app.`],
   'rookie fan':[c.traffic?`${c.traffic} on base. I'm learning why people get so nervous about this.`:`Still learning all the little baseball details.`, `Is everyone else this invested in ${club} games?`],
  };
  if(voices[f.style]&&hash(k+'intent')%3!==0)text=pick(voices[f.style],k+'voice');
 }
 // Stable individual writing style, not a random voice on every appearance.
 if(f.style==='casual'||f.style==='comedian')text=text.replace(/\.$/,'');
 if(f.style==='scorekeeper')text=text.replace(/\.$/,'')+' | NMLB scorebook';
 if(f.style==='optimist'&&f.optimism>55&&hash(k+'enthusiasm')%3===0)text=text.replace(/[.!]$/,'')+'!';
 if(f.style==='rival'&&hash(k+'case')%4===0)text=text.toLowerCase();
 return text;
}
const normalize=s=>String(s).toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
export function similarText(a,b){const x=normalize(a),y=normalize(b);if(x===y)return true;const xs=new Set(x.split(' ')),ys=new Set(y.split(' '));const overlap=[...xs].filter(v=>ys.has(v)).length;return overlap/Math.max(1,new Set([...xs,...ys]).size)>.78;}
function post(account,text,key,extra={}){const scale=account.kind==='team-official'||account.kind==='league'?100:account.kind==='media'?35:5;return {...account,id:`wire-${hash(key).toString(36)}`,text,time:'now',likes:1+hash(key+'like')%(scale*8),reposts:hash(key+'share')%(scale*2),...extra};}
export function recordedEventPosts(game,away,home,gameKey){
 if(!game||!away||!home)return [];
 const history=Array.isArray(game.history)?game.history.slice(-28):[],snapshots=[...history,game],seen=new Set(),out=[];
 for(const g of snapshots){const e=g.fieldState?.socialEvent;if(!e?.id||seen.has(e.id)||!labels[e.type])continue;seen.add(e.id);
  const a=Number(e.awayScoreAfter),h=Number(e.homeScoreAfter);if(!Number.isFinite(a)||!Number.isFinite(h)||a<0||h<0)continue;
  const team=e.beneficiarySide==='away'?away:e.beneficiarySide==='home'?home:null;if(!team)continue;
  const inning=Number(e.inning)||Number(g.inning)||1,half=e.half==='Bottom'?'Bottom':'Top',label=labels[e.type],score=`${away.abbr} ${a} – ${home.abbr} ${h}`,key=`${gameKey}:recorded:${e.id}`;
  // High-value recorded moments only; no message for every pitch or routine out.
  if(!['homerun','triple','doubleplay','strikeout','calledstrikeout'].includes(e.type)&&a===Number(e.awayScoreBefore)&&h===Number(e.homeScoreBefore))continue;
  const lead=a===h?null:a>h?away:home,margin=Math.abs(a-h),f=fanIdentity(team,hash(key)%36);
  const top=post(official(team),`${label.charAt(0).toUpperCase()+label.slice(1)} · ${half} ${inning}. ${score}.`,key,{contextLabel:`${half} ${inning} · Recorded`,recorded:true,eventId:e.id});
  const reactionText=lead?.id===team.id?`${score}. ${team.abbr} ${margin===1?'has the lead':`ahead by ${margin}`}.` : lead?`${score}. Still ${margin} to tie for ${team.abbr}.`:`${score}. All square.`;
  const reply=post(f,reactionText,key+'reply',{contextLabel:top.contextLabel,recorded:true,eventId:e.id,parentId:top.id,replyTo:top.handle,quotedText:top.text});out.push(top,reply);
 }
 return out.slice(-16);
}
function promoPosts(c,key,live){const p=c.promo,name=p.displayName||p.name,item=p.giveaway||p.merch||'Ballpark event',actualItem=p.type==='giveaway'&&p.id!=='mystery-giveaway';const f=fanIdentity(c.team,4);const main=post(official(c.team),`${c.stage}: ${name} · vs ${c.opponent}. ${item}. ${c.day}.`,`${c.id}-${c.stage}-official`,{visual:{campaign:c,mode:'poster'}});const attending=live&&c.days===0&&actualItem;return [main,post(f,attending?`Just added this to my collection: ${name}.`:pick([`I've got ${name} circled on my calendar.`,`Anyone else planning for ${name}?`,`The collector in me is looking forward to this one.`],key),`${c.id}-${c.stage}-collector-${attending?'live':'before'}`,{replyTo:main.handle,quotedText:main.text,parentId:main.id,visual:attending?{campaign:c,mode:'collection'}:null})];}
export function collectionHistory(data,teams){
 const anchor=getCalendarAnchorTeam(data,teams);if(!anchor)return [];
 const snapshots=[{name:data.activeSeasonName,calendar:{seasonCalendar:data.leagueExtras?.seasonCalendar,seasonSchedule:data.leagueExtras?.seasonSchedule,gameNightSchedule:data.leagueExtras?.gameNightSchedule},games:anchorRegularFinals(data,teams)},...(data.seasonHistory||[]).slice(0,4)];
 const out=[],seen=new Set();for(const snap of snapshots){const cal=snap.calendar;if(!cal?.gameNightSchedule||!snap.name)continue;
  const finals=(snap.games||[]).filter(g=>g.status==='Final'&&g.gameType!=='playoff'&&(g.awayTeamId===anchor.id||g.homeTeamId===anchor.id)).sort((a,b)=>(Date.parse(a.finalizedAt||a.date)||0)-(Date.parse(b.finalizedAt||b.date)||0));
  for(let i=finals.length-1;i>=0;i--){const g=finals[i],gameNumber=i+1;if(g.homeTeamId!==anchor.id)continue;const p=getScheduledGameNight({leagueExtras:{gameNightSchedule:cal.gameNightSchedule}},gameNumber);if(!p||p.type!=='giveaway'||p.id==='mystery-giveaway')continue;const key=`${snap.name}:${gameNumber}:${p.id}`;if(seen.has(key))continue;seen.add(key);out.push({id:key,team:anchor,promo:p,gameNumber,days:0,day:`${snap.name} · Game ${gameNumber}`,stage:'COLLECTION ARCHIVE',opponent:teams.find(t=>t.id===g.awayTeamId)?.abbr||'Opponent'});if(out.length>=6)return out;}
 }return out;
}
export function buildLivingBallpark(data={},teams=[],playoffPicture=[],now=Date.now()){
 const season=data.activeSeasonName||'Season',off=Boolean(data.presentationOffseason),g=data.currentGame||{},byId=id=>teams.find(t=>t.id===id),valid=g.awayTeamId&&g.homeTeamId&&byId(g.awayTeamId)&&byId(g.homeTeamId);let active=valid&&!off?g:null,phase=active?(g.status==='Live'?'live':g.status==='Delay'?'delay':g.status==='Final'?'postgame':'warmup'):'offday';
 const final=data.lastFinalGame,ft=Date.parse(final?.finalizedAt||'');if(!active&&!off&&final&&(!final.seasonName||final.seasonName===season)&&Number.isFinite(ft)&&now-ft>=0&&now-ft<45*60000&&byId(final.awayTeamId)&&byId(final.homeTeamId)){active=final;phase='postgame';}
 const away=active?byId(active.awayTeamId):null,home=active?byId(active.homeTeamId):getCalendarAnchorTeam(data,teams)||teams[0],campaigns=promotionCampaigns(data,teams),day=off?null:leagueDayMeta(inferredLeagueDayIndex(data,teams));
 if(!home)return {phase:'idle',brand,posts:[],streamPosts:[],awayPosts:[],homePosts:[],leaguePosts:[]};
 const c=active?gameContext(active,away,home,now):null;const bucket=Math.floor(now/(phase==='live'?21000:phase==='offday'?60000:30000));
 const gameKey=active?`${season}:${active.startedAt||active.date||''}:${away.id}:${home.id}:${active.seasonGameNumber||active.playoffSeriesId||''}`:`${season}:${off?'offseason':day.slotIndex}`;
 const gameNumber=active&&[active.awayTeamId,active.homeTeamId].includes(getCalendarAnchorTeam(data,teams)?.id)&&active.gameType!=='playoff'?Number(active.seasonGameNumber||anchorRegularFinals(data,teams).length+(phase==='postgame'?0:1)):0;
 const operationsPlan=c?(active.operations?.plan||active.ballparkPlan||buildOperationsPlan(data,active,teams,gameNumber?getScheduledGameNight(data,gameNumber):null)):null;
 const ops=operationsPlan?liveOperations(operationsPlan,active,now):null;
 const token=c?.token||gameKey,base=`${gameKey}:${phase}:${token}:${bucket}`,posts=[];
 if(c){const big=Boolean(c.swing>=2||c.leadChanged||['home run','double play','triple'].includes(c.label));const officialText=phase==='warmup'?`${away.abbr} at ${home.abbr}. Pregame coverage.`:phase==='delay'?`Play paused. ${c.score}.`:phase==='postgame'?`FINAL · ${c.score}.`:`${c.score} · ${c.half} ${c.inning}, ${c.outs} out${c.outs===1?'':'s'}.${phase==='live'&&c.label&&c.beneficiary?` Recorded play: ${c.label} (${c.beneficiary.abbr}).`:''}`;
 posts.push(post(big?reporter:official(c.leader||home),officialText,`${gameKey}:${phase}:${token}:score`));
 if(ops){const ledger=active.operations;const topic=phase==='warmup'?`Ballpark report: ${formatNumber(ops.scanned)} tickets scanned, ${formatNumber(ops.tickets)} sold at ${ops.parkName}.`:phase==='postgame'&&ledger?`Final attendance: ${formatNumber(ledger.attendance)}. Estimated peak audience: ${formatNumber(ledger.peakViewers)}.`:phase==='live'?pick([`${formatNumber(ops.inside)} inside ${ops.parkName}; about ${Math.round(ops.awayShareLive*100)}% visiting supporters.`,`Concourse update: ${formatNumber(ops.concourse)} fans away from their seats. ${ops.signatureFood} is the local specialty.`,`Simulated audience: ${formatNumber(ops.viewers)} across regional and national coverage.`],base+'ballpark'):null;if(topic)posts.push(post(reporter,topic,`${gameKey}:operations:${phase}:${Math.floor(bucket/3)}`));
 if(phase==='live'&&crowdBreak(active)){const stretch=stretchActive(active);const spectator=fanIdentity(home,hash(gameKey+active.inningStatus)%36);posts.push(post(spectator,stretch?'Seventh-inning stretch! Everybody up.':pick([`Inning break. Heading to the concourse for ${ops.signatureFood}.`,`Perfect time to grab a snack before play resumes.`,`Checking the stadium video board while we wait.`],gameKey+active.inningStatus),`${gameKey}:break:${active.inningStatus}`));}
 if(phase==='live'&&c.e?.type==='homerun'){const catchInfo=souvenirEvent(operationsPlan,active,ops);if(catchInfo){const team=catchInfo.side==='away'?away:catchInfo.side==='home'?home:null;const fan=fanIdentity(team,catchInfo.fanIndex);posts.push(post(fan,'Simulated fan moment: a home-run souvenir just found a lucky spectator in the stands!',`${gameKey}:souvenir:${catchInfo.id}`));}}
 }
 for(let i=0;i<(big?3:2);i++){for(const team of [away,home]){const foe=team===away?home:away;const f=fanIdentity(team,hash(`${base}:${team.id}:${i}`)%36);let text=reaction(f,c,phase,`${base}:${f.handle}:${i}`,foe);if(f.style==='traditionalist'&&hash(base+f.handle)%4===0){const lore=cultureFacts(data,team);if(lore.length)text=pick(lore,base+f.handle)+' '+text;}if(!posts.some(p=>similarText(p.text,text)))posts.push(post(f,text,`${base}:${f.handle}:${i}`));}}
 const anchor=posts.find(p=>p.kind==='fan');if(anchor){const rival=anchor.team.id===away.id?home:away,reply=fanIdentity(rival,hash(base+'reply')%36);const replyText=pick([`From the other side of this matchup: ${reaction(reply,c,phase,base+'reply1',anchor.team)}`,`I see it a little differently. ${reaction(reply,c,phase,base+'reply2',anchor.team)}`,`Fair enough. ${c.score}.`],base+'thread');posts.push(post(reply,replyText,base+'reply',{replyTo:anchor.handle,quotedText:anchor.text,parentId:anchor.id}));}
 if(phase==='postgame'){const roster=(data.players||[]).filter(p=>p.teamId===(c.leader||home).id&&p.name);if(roster.length){const p=pick(roster,gameKey+'player');posts.push(post({name:p.name,handle:`@player_${String(p.id).replace(/[^a-z0-9]/gi,'')}`,team:c.leader||home,kind:'player',badge:'SIMULATED PLAYER',tone:'neutral'},`Appreciate everyone who followed the game. ${c.score}.`,gameKey+'player-final'));}}
 }else{const lore=cultureFacts(data,home);posts.push(post(official(null),off?`${season} offseason · The next chapter is on the way.`:`League day ${day.slotIndex+1} · Follow the calendar for the next game.`,gameKey+'notice'));for(let i=0;i<3;i++){const f=fanIdentity(home,hash(base+i)%36),text=lore.length&&i===0?pick(lore,base):pick(off?['Already looking forward to opening day.','The offseason is for revisiting the archive.','Anyone planning their next collection?','What should the next season bring?']:['Checking the calendar for the next matchup.','A little baseball downtime never hurts.','Anyone else browsing the merchandise collection?'],base+i);if(!posts.some(p=>similarText(p.text,text)))posts.push(post(f,text,base+i));}}
 if(!c){const other=pick(teams.length?teams:[home],base+'club'),identity=clubCulture(data,other),fan=fanIdentity(other,hash(base+'city')%36);const cityFacts=cultureFacts(data,other);const topic=cityFacts.length?pick(cityFacts,base+'history'):identity.detail;posts.push(post(fan,`${topic} ${pick(['What are we hoping for next?','That is our story so far.','Curious what everyone thinks.'],base+'opinion')}`,base+'culture'));const partner=pick(sponsorCampaigns(data),base+'partner');const collector=fanIdentity(other,4);posts.push(post(collector,pick([`Saw the ${partner.name} spot on NMLB Network. Anyone else recognize that brand?`,`The ${partner.name} commercial is a reminder that baseball season is never far away.`,`I keep noticing ${partner.name} in the Network rotation.`],base+'brandvoice'),base+'brand',{badge:'collector'}));}
 if(!c||phase==='postgame'){const collected=collectionHistory(data,teams);if(collected.length){const item=pick(collected,gameKey+':collection');const fan=fanIdentity(item.team,4);posts.push(post(fan,`From the simulated collection: ${item.promo.name} · ${item.day}. A little bit of NMLB history.`,gameKey+':collection:'+item.id,{visual:{campaign:item,mode:'collection'}}));}}
 for(const campaign of campaigns.slice(0,2))posts.push(...promoPosts(campaign,base,phase==='live'&&home?.id===campaign.team.id&&isCalendarAnchorGame(active,data,teams)&&Number(active?.seasonGameNumber||anchorRegularFinals(data,teams).length+1)===campaign.gameNumber));
 if(campaigns.length){const promoBatch=posts.filter(p=>p.visual||p.parentId&&p.id&&p.badge==='collector');const others=posts.filter(p=>!promoBatch.includes(p));posts.splice(0,posts.length,...(c?[others[0],...promoBatch,...others.slice(1)].filter(Boolean):[...promoBatch,...others]));}
 const unique=posts.filter((p,i)=>posts.findIndex(q=>q.id===p.id)===i),big=Boolean(c&&(c.swing>=2||c.leadChanged||['home run','double play','triple'].includes(c.label))),attendance=c?buildAttendanceForecast(data,teams,home.id,away.id,gameNumber?getScheduledGameNight(data,gameNumber):null,null):null,heat=off?25:c?Math.min(100,Math.round(20+(ops?ops.occupancy*100:(attendance?.pctFull||60))*.16+(big?33:0)+(c.gap<=2?15:0)+(c.inning>=7?10:0)+(c.traffic*3)+(isNmlbPostseason(data)?9:0))):35;
 return {phase,game:active,away,home,brand,recordedPosts:phase==='live'||phase==='postgame'?recordedEventPosts(active,away,home,gameKey):[],promo:gameNumber?getScheduledGameNight(data,gameNumber):null,campaigns,ceremonies:gameNumber?ceremonyForGame(data,teams,gameNumber):[],gameNumber,posts:unique,streamPosts:unique,awayPosts:unique.filter(p=>p.team?.id===away?.id&&away),homePosts:unique.filter(p=>p.team?.id===home.id),leaguePosts:unique.filter(p=>!p.team),score:c?.score||'',inning:c?`${c.half} ${c.inning}`:'',play:c?.label||'',isBigMoment:big,attendance,watching:ops?.viewers??Math.round(heat*180),chatterScore:heat,chatterHeat:heat>=75?'HOT':heat>=50?'BUZZING':heat>=35?'ACTIVE':'QUIET',eventToken:token,streamKey:base,gameKey,shouldAmbientPost:true,day,event:off?{name:'Offseason Wire'}:{name:'Around the League'},offseason:off};
}
export function livingCampaignAds(data,teams,legacy=[]){const off=data.presentationOffseason,postseason=isNmlbPostseason(data);const campaigns=promotionCampaigns(data,teams).map(c=>({id:c.id,kicker:`${c.team.abbr} · ${c.stage}`,title:c.promo.displayName||c.promo.name,copy:`${c.promo.giveaway||c.promo.merch||'Ballpark event'} · ${c.day} · vs ${c.opponent}`,cta:'EVENT GUIDE',campaign:c,theme:'promo'}));const evergreen=[{id:'network71',kicker:'NMLB NETWORK',title:'Every game writes history.',copy:'The live field, the fan wire and the record book. One league.',cta:'EXPLORE NMLB',theme:'network'},{id:'gear71',kicker:'NMLB OUTFITTERS',title:'Wear your colors.',copy:'Official simulated club apparel and championship collections.',cta:'VIEW COLLECTION',theme:'gear'},{id:'archive71',kicker:'NMLB CLASSICS',title:'The moments that made us.',copy:'Revisit the games, records and champions in the archive.',cta:'LEAGUE HISTORY',theme:'archive'}];if(off)return [...campaigns,...sponsorCampaigns(data),...evergreen];return [...campaigns,...evergreen,...sponsorCampaigns(data)];}
