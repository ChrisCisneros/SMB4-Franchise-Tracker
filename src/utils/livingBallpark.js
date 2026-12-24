import {fanObservations} from './fanObservations.js';
import {anniversaryNumber} from './seasonAnniversary.js';
import {activeSponsorships} from './sponsorships';
import {fanIdentity as resident} from './livingWorld';
import {buildLeagueInsights,contextualReaction} from './leagueIntelligence';
import {crowdBreak,stretchActive,souvenirEvent} from './crowdExperience';
import {resolveOperationsPlan,liveOperations,formatNumber} from './leagueOperations';
import {buildAttendanceForecast} from './ballparkLifeUtils';
import {sponsorCampaigns,clubCulture} from './networkCulture';
import {upcomingConfirmed} from './gameNightUtils';
import {buildSeasonCalendar,inferredLeagueDayIndex,getCalendarAnchorTeam,anchorRegularFinals,getScheduleEntry,leagueDayMeta,isCalendarAnchorGame} from './seasonCalendarUtils';
import {getScheduledGameNight,listedPromotions} from './gameNightUtils';
import {ceremonyForGame} from './ceremonyUtils';
import {isNmlbPostseason} from './nmlbPostseasonLifeUtils';

export const hash = s => {let h=2166136261;for(const c of String(s)){h=Math.imul(h^c.charCodeAt(0),16777619)}return h>>>0};
const pick=(a,k)=>a[hash(k)%a.length];
const n=x=>Math.max(0,Number(x)||0);
const brand={name:"Nicky's Major League Baseball",abbr:'NMLB',handle:'@NMLB'};
const labels={single:'single',double:'double',triple:'triple',homerun:'home run',flyout:'flyout',groundout:'groundout',lineout:'lineout',popup:'popout',doubleplay:'double play',strikeout:'strikeout',calledstrikeout:'called strikeout',walk:'walk',hitbypitch:'hit by pitch',error:'error',sacfly:'sacrifice fly',fielderschoice:"fielder's choice",caughtstealing:'caught stealing',pickoff1:'pickoff attempt at first',pickoff2:'pickoff attempt at second',pickoff3:'pickoff attempt at third',intentionalwalk:'intentional walk'};
Object.assign(labels,{fielderschoicesafe:"fielder's choice, all safe",throwingerror:'throwing error',runnererror:'fielding error',runnerthrowingerror:'throwing error',foulerror:'dropped foul',errorout:'error and out',wildpitch:'wild pitch',passedball:'passed ball',balk:'balk',defensiveindifference:'defensive indifference',catcherinterference:'catcher interference',droppedthirdstrike:'uncaught third strike',sacbunt:'sacrifice bunt',pickoffout1:'pickoff out at first',pickoffout2:'pickoff out at second',pickoffout3:'pickoff out at third'});
const defense=new Set(['flyout','groundout','lineout','popup','doubleplay','caughtstealing','pickoff1','pickoff2','pickoff3']);
const types=['loyalist','analyst','skeptic','comedian','collector','traditionalist','casual','optimist','rival','scorekeeper','traveler','rookie fan'];
const goals={loyalist:'Follow the club through every kind of season',analyst:'Find the story behind the numbers',skeptic:'Hold the club to its own standards',comedian:'Keep the group chat laughing',collector:'Build a season-by-season giveaway collection',traditionalist:'Keep baseball traditions alive',casual:'Enjoy the ballpark experience',optimist:'Believe until the final out',rival:'Remember the rivalry receipts',scorekeeper:'Keep a detailed scorebook',traveler:'Explore all the league ballparks','rookie fan':'Learn the game one inning at a time'};
const names=['Dugout','Bleacher','Harbor','Diamond','BoxSeat','Rally','Scorebook','Clubhouse','Concourse','Bullpen','Grandstand','WarningTrack','Infield','ExtraInnings','RoadTrip','Pennant','Ballpark','FoulPole'];
export function fanIdentity(team,i){const abbr=team?.abbr||'NMLB',k=`${abbr}-${i}`,style=types[i%types.length];const name=`${abbr} ${names[i%names.length]}${i>=names.length?' '+(1+Math.floor(i/names.length)):''}`;return {name,handle:`@${abbr.toLowerCase()}_${names[i%names.length].toLowerCase()}${i>=names.length?1+Math.floor(i/names.length):''}`,kind:'fan',team:team||null,badge:style,style,goal:goals[style],optimism:hash(k+'opt')%101,humor:hash(k+'hum')%101,tone:'neutral'}}
const official=team=>({name:team?`${team.city||''} ${team.name||team.abbr}`.trim():brand.name,handle:team?`@${team.abbr}Baseball`:brand.handle,kind:team?'team-official':'league',team:team||null,badge:'VERIFIED',tone:'official',style:'official'});
const reporter={name:'NMLB Network Desk',handle:'@NMLBNetwork',kind:'media',team:null,badge:'NETWORK',tone:'media',style:'analyst'};
export function promotionCampaigns(data,teams){
 const preseason=Boolean(data.presentationOffseason&&data.leagueExtras?.preparedSeason===data.activeSeasonName&&data.leagueExtras?.preparedSeason);
 if((data.presentationOffseason&&!preseason)||isNmlbPostseason(data))return [];
 const anchor=getCalendarAnchorTeam(data,teams);if(!anchor)return [];
 const slots=buildSeasonCalendar(data,teams),today=inferredLeagueDayIndex(data,teams),completed=anchorRegularFinals(data,teams).length;
 const campaigns=slots.flatMap(slot=>slot.gameNumbers.map(gameNumber=>({slot,gameNumber}))).filter(({slot,gameNumber})=>preseason?gameNumber<=6:slot.slotIndex>=today&&slot.slotIndex<=today+3&&gameNumber>completed).flatMap(({slot,gameNumber})=>{
 const schedule=getScheduleEntry(data,gameNumber),promo=getScheduledGameNight(data,gameNumber);if(!promo||!schedule)return [];
 const road=schedule.location==='away';
 const host=road?teams.find(t=>t.abbr===schedule.opponentAbbr):anchor;
 if(!host)return [];
 const days=slot.slotIndex-today;return [{id:`${data.activeSeasonName||'season'}-promo-${gameNumber}-${promo.id||promo.name}`,promo,team:host,days,gameNumber,opponent:road?anchor.abbr:schedule.opponentAbbr,day:slot.label,date:slot.dateLabel||'',stage:preseason?'PRESEASON PREVIEW':days===0?'GAME DAY':days===1?'TOMORROW':`IN ${days} LEAGUE DAYS`}];
 });
 if(!preseason)for(const g of listedPromotions(data,teams)){
  const team=teams.find(t=>t.id===g.h),opponent=teams.find(t=>t.id===g.a)
  if(!team||!opponent)continue
  campaigns.push({id:data.activeSeasonName+'-'+g.masterKey,team,opponent:opponent.abbr,promo:g.event,days:g.days,day:slots[g.d].label,date:slots[g.d].dateLabel,gameNumber:g.position,stage:g.days===0?'GAME DAY':g.days===1?'TOMORROW':'IN '+g.days+' LEAGUE DAYS'})
 }
 return campaigns;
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
 const stage=/^(mid|end)\s/i.test(g.inningStatus||'')?g.inningStatus:`${half} ${inning}`;
 const e0=g.fieldState?.socialEvent,age=now-Number(e0?.id);const e=e0&&labels[e0.type]&&Number(e0.id)>1e12&&age>=-15000&&age<=24000&&(!Number.isFinite(Number(e0.awayScoreAfter))||(n(e0.awayScoreAfter)===a&&n(e0.homeScoreAfter)===h))?e0:null;
 const type=e?.type,label=e?.highlight?String(e.highlight).toLowerCase():labels[type]||'',side=e?.highlightSide||e?.beneficiarySide||(defense.has(type)?e?.fieldingSide:e?.battingSide||e?.side),beneficiary=side==='away'?away:side==='home'?home:null;
 const prev=Array.isArray(g.history)?g.history[g.history.length-1]:null;const beforeA=Number(e?.awayScoreBefore??prev?.awayScore),beforeH=Number(e?.homeScoreBefore??prev?.homeScore),knownBefore=Number.isFinite(beforeA)&&Number.isFinite(beforeH),swing=knownBefore?Math.max(0,a-beforeA)+Math.max(0,h-beforeH):0;
 const score=`${away.abbr} ${a} – ${home.abbr} ${h}`,situation=gap===0?'tied':gap<=2?'close':gap>=8?'blowout':'margin';
 return {a,h,gap,inning,half,stage,intermission:/^(mid|end)\s/i.test(stage),battingTeam:half==='Top'?away:home,score,situation,leader:a>h?away:h>a?home:null,outs:n(g.outs),traffic:['first','second','third'].filter(k=>g.bases?.[k]).length,e,label,beneficiary,swing,leadChanged:knownBefore&&swing>0&&(beforeA-beforeH)*(a-h)<0,tiedAfter:knownBefore&&swing>0&&beforeA!==beforeH&&a===h,token:`${label?e?.id:'state'}:${a}:${h}:${inning}:${stage}:${n(g.outs)}:${['first','second','third'].map(k=>g.bases?.[k]?1:0).join('')}`};
}
function baseReaction(f,c,phase,k,foe){
 const team=f.team,lead=c.leader?.id===team?.id,trail=Boolean(c.leader)&&!lead,own=c.beneficiary?.id===team?.id;
 const score=c.score,at=c.stage.toLowerCase(),margin=c.gap,club=team.abbr;
 if(phase==='warmup')return pick([`First pitch can't come soon enough. ${club} today.`,`What are we expecting from ${club} against ${foe.abbr}?`,`New game, clean slate.`,`My prediction: I'm not making one until we see a pitch.`,`Anyone else following ${club} from home?`,`I want a clean start from ${club}.`],k);
 if(phase==='delay')return pick([`At least we have time to check the other scores.`,`Still here. ${score}.`,`Anyone got an update on the delay?`,`The wait is worse than the baseball sometimes.`],k);
 if(phase==='postgame')return pick(lead?[`${score}. That one's going in the scrapbook.`,`Taking the ${club} win and enjoying my evening.`,`Final score looks good from here. ${score}.`,`A win for ${club}. On to the next one.`]:trail?[`${score}. Not the result I wanted.`,`Time to stop refreshing the box score.`,`That final is going to sting for a while.`,`We have another game to look forward to. ${score}.`]:[`Final: ${score}.`],k);
 if(f.style==='analyst'||f.style==='scorekeeper')return pick([`${score}, ${at}. ${c.traffic} on base, ${c.outs} out.`,c.leader?`${c.leader.abbr} has a ${margin}-run cushion in the ${c.inning}${c.inning===1?'st':c.inning===2?'nd':c.inning===3?'rd':'th'}.`:`Still even at ${c.a} apiece.`,`${club} perspective: ${lead?'protect the lead':trail?`need ${margin} to tie`:'the next run breaks the tie'}.`,`${score}. ${c.outs} out${c.outs===1?'':'s'} right now.`],k);
 if(c.label&&c.beneficiary&&hash(k+'play')%3===0)return pick([`${c.label.charAt(0).toUpperCase()+c.label.slice(1)} for ${c.beneficiary.abbr}. ${own?'love seeing that':'not what I wanted'}.`,`${own?'Needed that':'That hurts'}. ${score}.`,`A ${c.label} there. ${own?'I will take it':'Credit where it is due'}.`],k);
 if(c.situation==='blowout')return pick(lead?[`Up ${margin}. I can finally unclench.`,`${club} by ${margin} and I'm still watching every pitch.`,`A ${margin}-run lead. Save some for tomorrow, please.`,`Not calling this a close game. ${score}.`,`This is a very comfortable scoreboard.`,`Imagine explaining this score to someone who just tuned in. ${score}.`]:[`Down ${margin}. I'm here out of loyalty at this point.`,`${margin} runs just to tie. That is a lot of baseball.`,`Can we get one good inning at least?`,`${score}. I have no words.`,`The comeback math is not looking friendly.`,`I refuse to leave, but this is testing me.`],k);
 if(c.situation==='tied')return pick([`All square at ${c.a}.`, `A tie in the ${at}. Who breaks it?`,`My stress level is not reflected in this scoreboard.`,`Even game. Keep it simple, ${club}.`,`Nobody has the lead right now.`,`One run changes the entire conversation.`],k);
 if(c.situation==='close')return pick(lead?[`${margin}-run lead. Not a single free out, please.`,`Can we get some insurance? ${score}.`,`Ahead, but not comfortable.`,`Holding my breath for this one.`,`Every run matters with this margin.`]:[`Only ${margin} to tie. I'm not going anywhere.`,`This is still within reach. ${score}.`,`Get a runner on and let's see what happens.`,`Need ${margin}, not a miracle.`,`One good sequence and we're back in it.`],k);
 return pick(lead?[`${club} up ${margin}. Keep adding.`,`I like this lead, but let's keep working.`,`Scoreboard check: ${score}.`,`Protect the cushion.`,`Would love another run or two.`]:[`Need ${margin} to tie. Start with one.`,`There is work to do, ${club}.`,(margin>4?`Can't get ${margin} back in one swing.`:`A big swing could help if we get runners aboard.`),`Not giving up, just being realistic. ${score}.`,`A few clean innings would help.`],k);
}
const officialVoices=['traditional','playful','community','concise','analytical','rally'];
export function officialVoice(team){return officialVoices[hash(team?.id||team?.abbr||'NMLB')%officialVoices.length];}
export function officialGameText(team,c,phase,key,away,home){
 const club=team?.abbr||'NMLB',style=officialVoice(team),score=c.score,won=c.leader?.id===team?.id,final=phase==='postgame',tied=!c.leader,margin=c.gap;
 const sets={
 traditional:{warmup:[`First pitch ahead. ${away.abbr} at ${home.abbr}.`,`A new day of baseball. Welcome to ${home.abbr}.`],postgame:won?[`That's a ${club} win. Thank you, fans. ${score}.`,`A hard-earned final. ${score}.`]:[`Final: ${score}. Thank you for your support.`,`Not our result today. We turn the page. ${score}.`]},
 playful:{warmup:[`Baseball day. Snacks encouraged. ${away.abbr} at ${home.abbr}.`,`Baseball looks good on the calendar today.`],postgame:won?[`Put this one in the win column. ${score}.`,`We like this screenshot. ${score}.`]:[`That one wasn't fun. Back at it next game. ${score}.`,`The scoreboard gets the last word today. ${score}.`]},
 community:{warmup:[`To everyone making the trip to the park: welcome!`,`Baseball brings us together. ${away.abbr} at ${home.abbr}.`],postgame:won?[`A win for everyone wearing our colors. ${score}.`,`Thank you for bringing the energy. ${score}.`]:[`You showed up for us today. Thank you. ${score}.`,`A difficult result, but we appreciate every supporter. ${score}.`]},
 concise:{warmup:[`${away.abbr} at ${home.abbr}. Game day.`,`All set for first pitch.`],postgame:[`FINAL | ${score}`,`${won?'W':tied?'FINAL':'L'} | ${score}`]},
 analytical:{warmup:[`The next matchup: ${away.abbr} at ${home.abbr}.`,`Another game, another opportunity to build on the season.`],postgame:won?[`${club} finishes ${margin} run${margin===1?'':'s'} ahead. ${score}.`,`Final score and another win for ${club}: ${score}.`]:[`Final result: ${score}.`,`The ${margin}-run margin is the difference today. ${score}.`]},
 rally:{warmup:[`IT'S GAME DAY. Let's hear you, ${club}!`,`Let's get loud for first pitch!`],postgame:won?[`THAT'S A ${club} WIN! ${score}.`,`Raise the victory flag. ${score}.`]:[`We fight again next game. ${score}.`,`Keep the faith, ${club}. Thank you for sticking with us. ${score}.`]}};
 if(phase==='delay')return pick([`Play is temporarily paused. ${score}.`,`We'll resume when play is ready. ${score}.`],key);
 if(phase==='warmup'||final)return pick(sets[style][phase],key);
 if(c.leadChanged)return won?pick([`We have the lead! ${score}.`,`That changes the scoreboard. ${score}.`],key):`The lead changes hands. ${score}.`;
 if(c.intermission)return pick(style==='concise'?[`${c.stage} | ${score}`]:[`Through ${c.stage.toLowerCase()}: ${score}.`,`A break in the action. ${score}.`],key);
 return pick([`${c.stage} | ${score}.`,won?`Ahead for now. ${score}.`:`Still in this one. ${score}.`,tied?`Level at ${c.a} apiece.`:`${c.stage}: ${margin}-run margin.`],key);
}
function reaction(f,c,phase,k,foe){
 const team=f.team,lead=c.leader?.id===team?.id,trail=Boolean(c.leader)&&!lead;
 let text=baseReaction(f,c,phase,k,foe);
 if(phase==='live'){
  const club=team.abbr,score=c.score,margin=c.gap,at=c.stage.toLowerCase();
  const voices={
   loyalist: [lead?`That's my ${club}. Keep the foot down.`:trail?`Still wearing the colors. ${margin} back or not.`:`Still here for ${club}.`, `Watching until the final out. ${score}.`,`I planned my whole evening around this one.`,`Whatever happens, still my team.`],
   skeptic:[lead?`Good cushion, but the scoreboard isn't final.`:trail?`I'm going to need more than optimism at ${score}.`:`Neither side has convinced me yet.`,trail?`Can we at least make ${margin} look a little smaller?`:`Let's see what the next inning brings.`,`I'm not getting carried away before the final out.`],
   comedian:[c.gap>=8?(lead?`Someone check the scoreboard battery. ${score}.`:`I ordered baseball, not a math assignment. Down ${margin}.`):`My group chat has become a baseball support group.`, `Current plans: sit here and overanalyze ${at}.`,`My emotional support snack is doing a lot of work tonight.`,`Baseball is just a socially acceptable reason to stare at numbers.`],
   collector:[`Scorebook update: ${score}, ${at}.`, `This is going into my game-day notes. ${score}.`, `Still looking for that older ${club} cap. The new City Connects are tempting.`,`Anyone collecting the Diamond Falls gear?`,`I love seeing old championship jerseys in the crowd.`],
   traditionalist:[`The best part of baseball is that the clock can't end it. ${score}.`, `Keeping score the old way. ${c.outs} out in the ${at}.`,`Give me a seat, a scorecard and nine innings.`,`Nothing beats a quiet moment between pitches.`],
   casual:[`Just checking in. ${score}?`, `Following on the NMLB app today.`,c.gap>=8?`Okay, that's quite a margin.`:`What a game to follow.`,`The little ballpark scenes are half the fun of game day.`,`Anybody else watching with dinner?`],
   optimist:[trail?`One inning at a time. ${margin} to tie.`:lead?`Love seeing ${club} ahead. Keep going!`:`Let's go ${club}!`, `I'm here for whatever happens next.`],
   rival:[lead?`Enjoy the scoreboard, ${foe.abbr} fans. ${score}.`:trail?`Yes, I can read the score. No, I'm not switching teams.`:`Nobody gets bragging rights yet.`, `The ${club}/${foe.abbr} chat is going to have opinions about this.`],
   traveler:[`Checking the score from the road. ${score}.`, `Would rather be in the stands than staring at this app.`, `Putting ${foe.abbr} on my list of road trips.`,`I always forget how much baseball there is to follow.`],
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
  const side=e.highlightSide||e.beneficiarySide;const team=side==='away'?away:side==='home'?home:null;if(!team)continue;
  const inning=Number(e.inning)||Number(g.inning)||1,half=e.half==='Bottom'?'Bottom':'Top',label=e.highlight?String(e.highlight):labels[e.type],score=`${away.abbr} ${a} – ${home.abbr} ${h}`,key=`${gameKey}:recorded:${e.id}`;
  // High-value recorded moments only; no message for every pitch or routine out.
  if(!e.highlight&&!['homerun','triple','doubleplay'].includes(e.type)&&a===Number(e.awayScoreBefore)&&h===Number(e.homeScoreBefore))continue;
  const lead=a===h?null:a>h?away:home,margin=Math.abs(a-h),f=fanIdentity(team,hash(key)%36);
  const voice=officialVoice(team);const top=post(official(team),pick(voice==='playful'?[`We'll take that ${label}. ${score}.`,`Well, hello there, ${label}. ${score}.`]:voice==='concise'?[`${label.toUpperCase()} | ${score}`]:voice==='rally'?[`${team.abbr}! ${label.toUpperCase()}! ${score}.`]:[`${label.charAt(0).toUpperCase()+label.slice(1)}! ${score}.`,`A big moment for ${team.abbr}: ${label}. ${score}.`,`${team.abbr} with the ${label} in the ${inning}${inning===1?'st':inning===2?'nd':inning===3?'rd':'th'}. ${score}.`],key),key,{contextLabel:`${half} ${inning} · Recorded`,recorded:true,eventId:e.id});
  const reactionText=lead?.id===team.id?`${score}. ${team.abbr} ${margin===1?'has the lead':`ahead by ${margin}`}.` : lead?`${score}. Still ${margin} to tie for ${team.abbr}.`:`${score}. All square.`;
  const reply=post(f,reactionText,key+'reply',{contextLabel:top.contextLabel,recorded:true,eventId:e.id,parentId:top.id,replyTo:top.handle,quotedText:top.text});out.push(top);if(hash(key)%3===0)out.push(reply);
 }
 return out.slice(-16);
}
function promoPosts(c,key,live){const p=c.promo,name=p.displayName||p.name,item=p.giveaway||p.merch||'Ballpark event',actualItem=p.type==='giveaway'&&p.id!=='mystery-giveaway';const f=fanIdentity(c.team,4);const main=post(official(c.team),`${c.stage}: ${name} · vs ${c.opponent}. ${item}. ${c.day}.`,`${c.id}-${c.stage}-official`,{visual:{campaign:c,mode:'poster'}});const attending=live&&c.days===0&&actualItem;return [main,post(f,attending?`Just added this to my collection: ${name}.`:pick([`I've got ${name} circled on my calendar.`,`Anyone else planning for ${name}?`,`The collector in me is looking forward to this one.`],key),`${c.id}-${c.stage}-collector-${attending?'live':'before'}`,{replyTo:main.handle,quotedText:main.text,parentId:main.id,visual:attending?{campaign:c,mode:'collection'}:null})];}
export function collectionHistory(data,teams){
 const anchor=getCalendarAnchorTeam(data,teams);if(!anchor)return [];
 const snapshots=[{name:data.activeSeasonName,calendar:{seasonCalendar:data.leagueExtras?.seasonCalendar,seasonSchedule:data.leagueExtras?.seasonSchedule,gameNightSchedule:data.leagueExtras?.gameNightSchedule},games:anchorRegularFinals(data,teams)},...(data.seasonHistory||[]).slice(0,4)];
 const out=[],seen=new Set();for(const snap of snapshots){const cal=snap.calendar;if(!cal?.gameNightSchedule||!snap.name)continue;
  const finals=(snap.games||[]).filter(g=>g.status==='Final'&&g.gameType!=='playoff'&&(g.awayTeamId===anchor.id||g.homeTeamId===anchor.id)).sort((a,b)=>(Date.parse(a.finalizedAt||a.date)||0)-(Date.parse(b.finalizedAt||b.date)||0));
  for(let i=finals.length-1;i>=0;i--){const g=finals[i],gameNumber=i+1;const host=teams.find(t=>t.id===g.homeTeamId);if(!host)continue;const p=g.promotion||getScheduledGameNight({leagueExtras:{gameNightSchedule:cal.gameNightSchedule}},gameNumber);if(!p||p.type!=='giveaway'||p.id==='mystery-giveaway')continue;const key=`${snap.name}:${gameNumber}:${p.id}`;if(seen.has(key))continue;seen.add(key);out.push({id:key,team:host,promo:p,gameNumber,days:0,day:`${snap.name} · Game ${gameNumber}`,stage:'COLLECTION ARCHIVE',opponent:teams.find(t=>t.id===g.awayTeamId)?.abbr||'Opponent'});if(out.length>=6)return out;}
 }return out;
}
export function buildLivingBallpark(data={},teams=[],playoffPicture=[],now=Date.now()){
 const season=data.activeSeasonName||'Season',off=Boolean(data.presentationOffseason),g=data.currentGame||{},byId=id=>teams.find(t=>t.id===id),valid=g.awayTeamId&&g.homeTeamId&&g.awayTeamId!==g.homeTeamId&&byId(g.awayTeamId)&&byId(g.homeTeamId);let active=valid&&!off?g:null,phase=active?(g.status==='Live'?'live':g.status==='Delay'?'delay':g.status==='Final'?'postgame':'warmup'):'offday';
 const final=data.lastFinalGame,ft=Date.parse(final?.finalizedAt||'');if(!active&&!off&&final&&(!final.seasonName||final.seasonName===season)&&Number.isFinite(ft)&&now-ft>=0&&now-ft<45*60000&&byId(final.awayTeamId)&&byId(final.homeTeamId)){active=final;phase='postgame';}
 const away=active?byId(active.awayTeamId):null,home=active?byId(active.homeTeamId):getCalendarAnchorTeam(data,teams)||teams[0],campaigns=promotionCampaigns(data,teams),day=off?null:leagueDayMeta(inferredLeagueDayIndex(data,teams));
 if(!home)return {phase:'idle',brand,posts:[],streamPosts:[],awayPosts:[],homePosts:[],leaguePosts:[]};
 const c=active?gameContext(active,away,home,now):null;const bucket=Math.floor(now/(phase==='live'?65000:phase==='offday'?90000:45000));
 const gameKey=active?`${season}:${active.startedAt||active.date||''}:${away.id}:${home.id}:${active.seasonGameNumber||active.playoffSeriesId||''}`:`${season}:${off?'offseason':day.slotIndex}`;
 const gameNumber=active&&[active.awayTeamId,active.homeTeamId].includes(getCalendarAnchorTeam(data,teams)?.id)&&active.gameType!=='playoff'?Number(active.seasonGameNumber||anchorRegularFinals(data,teams).length+(phase==='postgame'?0:1)):0;
 const operationsPlan=c?(resolveOperationsPlan(data,active,teams,active.promotion||(gameNumber?getScheduledGameNight(data,gameNumber):null))):null;
 const ops=operationsPlan?liveOperations(operationsPlan,active,now):null;
 const token=c?.token||gameKey,base=`${gameKey}:${phase}:${token}:${bucket}`,posts=[];
 if(c){const big=Boolean(c.swing>=2||c.leadChanged||['home run','double play','triple'].includes(c.label));const officialText=officialGameText(c.leader||home,c,phase,`${gameKey}:${phase}:${token}`,away,home);
 if(phase!=='live'||big||c.intermission)posts.push(post(big&&phase==='live'?reporter:official(c.leader||home),officialText,`${gameKey}:${phase}:${token}:score`));
 if(phase==='warmup'||phase==='postgame'){const other=(c.leader||home).id===home.id?away:home;posts.push(post(official(other),officialGameText(other,c,phase,`${gameKey}:${phase}:${other.id}`,away,home),`${gameKey}:${phase}:${other.id}:club`));}
 if(ops){const ledger=active.operations;const topic=phase==='warmup'?`Ballpark report: ${formatNumber(ops.scanned)} tickets scanned, ${formatNumber(ops.tickets)} sold at ${ops.parkName}.`:phase==='postgame'&&ledger?`Final attendance: ${formatNumber(ledger.attendance)}. Estimated peak audience: ${formatNumber(ledger.peakViewers)}.`:phase==='live'?pick([`${formatNumber(ops.inside)} inside ${ops.parkName}; about ${Math.round(ops.awayShareLive*100)}% visiting supporters.`,`Concourse update: ${formatNumber(ops.concourse)} fans away from their seats. ${ops.signatureFood} is the local specialty.`,`The broadcast crew is settled in at ${ops.parkName}.`],base+'ballpark'):null;if(topic&&(phase!=='live'||bucket%9===0))posts.push(post(reporter,topic,`${gameKey}:operations:${phase}:${Math.floor(bucket/3)}`));
 if(phase==='live'&&crowdBreak(active)){const stretch=stretchActive(active);const spectator=fanIdentity(home,hash(gameKey+active.inningStatus)%36);posts.push(post(spectator,stretch?'Seventh-inning stretch! Everybody up.':pick([`Inning break. Heading to the concourse for ${ops.signatureFood}.`,`Perfect time to grab a snack before play resumes.`,`Checking the stadium video board while we wait.`],gameKey+active.inningStatus),`${gameKey}:break:${active.inningStatus}`));}
 if(['live','postgame'].includes(phase)&&operationsPlan){for(const seen of fanObservations(operationsPlan.key)){const key=`${gameKey}:observed:${seen.id}`;if(seen.kind==='commissioner'){const witness=fanIdentity(hash(key)%2?away:home,hash(key)%36);posts.unshift(post(witness,pick(['Wait, I think I just saw the commissioner in the stands.','Pretty sure Commissioner Nicky is here! Saw the purple jacket.','Is that Nicky a few rows over?','The commissioner is at the ballpark! Love that.','I think I spotted Nicky at the game tonight.','Purple jacket, gold trim. That has to be the commissioner.','Someone said Nicky is in our section. Looking around now.','Commissioner sighting at the ballpark!','I love that Nicky comes out to watch ordinary games too.','Pretty sure I walked past the commissioner earlier.'],key),key,{contextLabel:'Fan sighting'}));}else if(seen.kind==='souvenir'){const club=seen.side==='away'?away:seen.side==='home'?home:null;const fan=fanIdentity(club,Number(seen.fanIndex)||0);if(club&&seen.regular)fan.name=resident(club.id,seen.fanIndex).name;const ball=seen.ballKind||'baseball';const text=seen.commissioner?'I think the commissioner just caught that ball!':pick([`I actually got a ${ball}! Can't believe it.`,`Everyone reached for that ${ball}. Somehow it ended up with me!`,`Taking home a little piece of this game.`,`That's going straight into my souvenir collection!`],key);posts.unshift(post(seen.commissioner?fanIdentity(home,3):fan,text,key,{contextLabel:'From the stands'}));}}}

 }
 for(let i=0;i<(big?2:1);i++){for(const team of [away,home]){const foe=team===away?home:away;const f=fanIdentity(team,hash(`${base}:${team.id}:${i}`)%36);let text=(big||hash(base+f.handle)%4===0?contextualReaction(f,c,phase,foe,base+i):null)||reaction(f,c,phase,`${base}:${f.handle}:${i}`,foe);if(f.style==='traditionalist'&&hash(base+f.handle)%4===0){const lore=cultureFacts(data,team);if(lore.length)text=pick(lore,base+f.handle)+' '+text;}if(!posts.some(p=>similarText(p.text,text)))posts.push(post(f,text,`${base}:${f.handle}:${i}`));}}
 const anchor=posts.find(p=>p.kind==='fan'&&p.team?.id&&(p.team.id===away.id||p.team.id===home.id));if(anchor&&(big||hash(base)%4===0)){const rival=anchor.team.id===away.id?home:away,reply=fanIdentity(rival,hash(base+'reply')%36);const replyText=pick([reaction(reply,c,phase,base+'reply1',anchor.team),`I'm watching it a little differently from this side. ${reaction(reply,c,phase,base+'reply2',anchor.team)}`,`Fair enough. Let's see how this plays out.`],base+'thread');posts.push(post(reply,replyText,base+'reply',{replyTo:anchor.handle,quotedText:anchor.text,parentId:anchor.id}));}
 if(phase==='postgame'){const roster=(data.players||[]).filter(p=>p.teamId===(c.leader||home).id&&p.name);if(roster.length){const p=pick(roster,gameKey+'player');posts.push(post({name:p.name,handle:`@player_${String(p.id).replace(/[^a-z0-9]/gi,'')}`,team:c.leader||home,kind:'player',badge:'SIMULATED PLAYER',tone:'neutral'},`Appreciate everyone who followed the game. ${c.score}.`,gameKey+'player-final'));}}
 }else{const lore=cultureFacts(data,home);posts.push(post(official(null),off?`${season} offseason · The next chapter is on the way.`:`League day ${day.slotIndex+1} · Follow the calendar for the next game.`,gameKey+'notice'));for(let i=0;i<3;i++){const f=fanIdentity(home,hash(base+i)%36),text=lore.length&&i===0?pick(lore,base):pick(off?['Already looking forward to opening day.','The offseason is for revisiting the archive.','Anyone planning their next collection?','What should the next season bring?']:['Checking the calendar for the next matchup.','A little baseball downtime never hurts.','Anyone else browsing the merchandise collection?'],base+i);if(!posts.some(p=>similarText(p.text,text)))posts.push(post(f,text,base+i));}}
 if(!c){const other=pick(teams.length?teams:[home],base+'club'),identity=clubCulture(data,other),fan=fanIdentity(other,hash(base+'city')%36);const cityFacts=cultureFacts(data,other);const topic=cityFacts.length?pick(cityFacts,base+'history'):identity.detail;posts.push(post(fan,`${topic} ${pick(['What are we hoping for next?','That is our story so far.','Curious what everyone thinks.'],base+'opinion')}`,base+'culture'));const partner=pick(sponsorCampaigns(data),base+'partner');const collector=fanIdentity(other,4);posts.push(post(collector,pick([`Saw the ${partner.name} spot on NMLB Network. Anyone else recognize that brand?`,`The ${partner.name} commercial is a reminder that baseball season is never far away.`,`I keep noticing ${partner.name} in the Network rotation.`],base+'brandvoice'),base+'brand',{badge:'collector'}));}
 if(!c||phase==='postgame'){const collected=collectionHistory(data,teams);if(collected.length){const item=pick(collected,gameKey+':collection');const fan=fanIdentity(item.team,4);posts.push(post(fan,`From the simulated collection: ${item.promo.name} · ${item.day}. A little bit of NMLB history.`,gameKey+':collection:'+item.id,{visual:{campaign:item,mode:'collection'}}));}}
 for(const campaign of campaigns.slice(0,2))posts.push(...promoPosts(campaign,base,phase==='live'&&home?.id===campaign.team.id&&isCalendarAnchorGame(active,data,teams)&&Number(active?.seasonGameNumber||anchorRegularFinals(data,teams).length+1)===campaign.gameNumber));
 if(campaigns.length){const promoBatch=posts.filter(p=>p.visual||p.parentId&&p.id&&p.badge==='collector');const others=posts.filter(p=>!promoBatch.includes(p));posts.splice(0,posts.length,...(c?[others[0],...promoBatch,...others.slice(1)].filter(Boolean):[...promoBatch,...others]));}
 if(!off&&!isNmlbPostseason(data)&&(!c||phase==='warmup'||crowdBreak(active))){
  const slate=upcomingConfirmed(data,teams)
  const watch=slate.find(g=>g.stakes.length)||slate.find(g=>g.national)
  if((c?operationsPlan?.founders:day.slotIndex>=9&&day.slotIndex<=12)&&bucket%3===0){
   const memory=pick(cultureFacts(data,home),season+'founding')
   posts.splice(1,0,post(fanIdentity(home,7),'Purple and gold for Legacy Day! '+(memory||'Who’s staying for the fireworks?'),season+':founders:'+home.id))
  }else if(watch&&bucket%3===1){
   const line=byId(watch.a).abbr+' at '+byId(watch.h).abbr+' · '+leagueDayMeta(watch.d).label+'. '+(watch.stakes[0]||'NMLB Game of the Week.')
   posts.splice(1,0,post(reporter,line,season+watch.masterKey+line))
  }else if(!c&&bucket%5===0&&data.leagueExtras?.leaguePlan?.release?.added){
   const r=data.leagueExtras.leaguePlan.release
   posts.push(post(fanIdentity(home,11),'Another '+r.added+' matchups released. Checking the '+home.abbr+' road dates first!',season+':release:'+r.end))
  }
 }
 // One stable, evidence-linked discussion per topic, not a fresh copy every timer tick.
 const insights=buildLeagueInsights(data,teams,playoffPicture).filter(x=>x?.team?.id);const relevant=c?insights.filter(x=>(x.team.id===home.id||x.team.id===away.id)&&(x.kind!=='promotion'||(x.opponent?.id===away.id&&x.gameNumber===gameNumber))&&(x.kind!=='recap'||phase==='postgame')):insights;
 const insight=relevant.length?((!c&&off&&bucket%4===0&&relevant.find(x=>x.kind==='promotion'))||relevant[Math.floor(bucket/3)%relevant.length]):null;
 if(insight&&(!c||phase!=='live'||(c.swing<2&&!c.leadChanged))){const k=insight.id,host=fanIdentity(insight.team,insight.prediction?7:3),guest=fanIdentity(insight.opponent||insight.team,8);const story=post(reporter,insight.fact,k+':desk',{contextLabel:insight.label});const first=post(host,insight.homeVoice,k+':fan',{contextLabel:insight.label,...(insight.prediction?{prediction:insight.prediction}:{}),parentId:story.id,replyTo:story.handle,quotedText:story.text});const reply=post(guest,insight.opponent?insight.awayVoice:insight.neutralVoice||insight.awayVoice,k+':reply',{contextLabel:insight.label,parentId:first.id,replyTo:first.handle,quotedText:first.text});posts.splice(c?1:0,0,story,first,reply);
 if(insight.kind==='promotion'){const analyst=fanIdentity(insight.team,1);posts.splice(c?4:3,0,post(analyst,insight.neutralVoice,k+':analyst',{contextLabel:insight.label,parentId:story.id,replyTo:story.handle,quotedText:story.text}));}}
 const winter=off?(data.offseasonBulletin?.stories||[]).filter(story=>story.stage==='confirmed').slice(0,2):[];
 for(const story of winter)posts.push(post(reporter,story.title+' · '+story.detail,story.id));
 const life=(data.leagueExtras?.makingHistory?.events||[]).filter(e=>e.season===season&&(!c||phase==='postgame'&&e.gameId===active.id));if(life.length){const e=life[0],club=byId(e.teamId);posts.splice(c?1:0,0,post(reporter,e.detail,e.id+':history',{contextLabel:e.kind==='manager'?'SIMULATED MANAGEMENT':'MAKING HISTORY'}));if(club)posts.push(post(fanIdentity(club,7),e.kind==='manager'?'A new chapter for our club. Curious to see what happens next.':`Another milestone for ${club.abbr}.`,e.id+':fan',{contextLabel:'FAN REACTION'}));}
 const districts=(data.leagueExtras?.nmlbAutonomy?.events||[]).filter(e=>e.season===season&&byId(e.teamId)&&!/^game-night|^restock/.test(e.type)&&(!c||[home.id,away?.id].includes(e.teamId))).slice(0,5);
 if(districts.length&&(!c||phase==='warmup'||phase==='postgame'||crowdBreak(active))&&bucket%3===0){
   const e=districts[Math.floor(bucket/3)%districts.length],club=byId(e.teamId);
   const story=post(reporter,e.title+'. '+e.detail,e.id+'-local',{contextLabel:'District wire'});
   const reaction=/manager/.test(e.type)?'I want to see what this means for our bullpen.':e.type==='release'?'Saving my money for that one.':e.type==='pressure'?'Give the dugout a chance. We still have baseball to play.':e.type.startsWith('closure')?'There goes my usual pregame stop.':e.type==='landmark'?'That section finally has a name!':'Anyone else catch the news out of '+club.abbr+'?';
   const index=hash(e.id)%200,local=resident(club.id,index);
   posts.splice(2,0,story,post({...fanIdentity(club,index),name:local.name},reaction,e.id+'-reply',{parentId:story.id,replyTo:story.handle,contextLabel:'District wire'}));
 }
 const gameSnapshot=c&&['live','postgame'].includes(phase)?{gameKey,a:c.a,h:c.h,gap:c.gap,score:c.score,leaderId:c.leader?.id||'',stage:c.stage}:null;
 const unique=posts.filter((p,i)=>posts.findIndex(q=>q.id===p.id)===i).map(p=>gameSnapshot&&p.kind==='fan'&&!p.contextLabel&&!p.visual&&!p.prediction?{...p,gameSnapshot}:p),big=Boolean(c&&(c.swing>=2||c.leadChanged||['home run','double play','triple'].includes(c.label))),attendance=c?buildAttendanceForecast(data,teams,home.id,away.id,gameNumber?getScheduledGameNight(data,gameNumber):null,null):null,heat=off?25:c?Math.min(100,Math.round(20+(ops?ops.occupancy*100:(attendance?.pctFull||60))*.16+(big?33:0)+(c.gap<=2?15:0)+(c.inning>=7?10:0)+(c.traffic*3)+(isNmlbPostseason(data)?9:0))):35;
 return {phase,game:active,away,home,brand,recordedPosts:phase==='live'||phase==='postgame'?recordedEventPosts(active,away,home,gameKey):[],promo:gameNumber?getScheduledGameNight(data,gameNumber):null,campaigns,ceremonies:gameNumber?ceremonyForGame(data,teams,gameNumber):[],gameNumber,posts:unique,streamPosts:unique,awayPosts:unique.filter(p=>p.team?.id===away?.id&&away),homePosts:unique.filter(p=>p.team?.id===home.id),leaguePosts:unique.filter(p=>!p.team),score:c?.score||'',inning:c?c.stage:'',play:c?.label||'',isBigMoment:big,attendance,watching:ops?.viewers??Math.round(heat*180),chatterScore:heat,chatterHeat:heat>=75?'HOT':heat>=50?'BUZZING':heat>=35?'ACTIVE':'QUIET',eventToken:token,streamKey:base,gameKey,shouldAmbientPost:true,day,event:off?{name:'Offseason Wire'}:{name:'Around the League'},offseason:off,gameSnapshot,predictionContext:{season,offseason:off,teams:teams.map(t=>({id:t.id,abbr:t.abbr,wins:n(t.wins),losses:n(t.losses)}))}};
}
export function livingCampaignAds(data,teams,legacy=[]){const off=data.presentationOffseason,postseason=isNmlbPostseason(data);const campaigns=promotionCampaigns(data,teams).map(c=>({id:c.id,kicker:`${c.team.abbr} · ${c.stage}`,title:c.promo.displayName||c.promo.name,copy:`${c.promo.giveaway||c.promo.merch||'Ballpark event'} · ${c.day} · vs ${c.opponent}`,cta:'EVENT GUIDE',campaign:c,theme:'promo'}));if(!off&&!postseason&&[9,10,11,12].includes(inferredLeagueDayIndex(data,teams)))campaigns.unshift({id:'founders23',kicker:'NMLB OFFICIAL • M1 D13',title:'Legacy Day',copy:'Wear purple and gold. Stay for the postgame fireworks.',cta:'CELEBRATE THE LEAGUE',theme:'network'});const evergreen=[{id:'official82',kicker:'NMLB OFFICIAL',title:'30 teams. One league.',copy:'From Opening Day to the Commissioner’s Trophy. Every game writes history.',cta:'OFFICE OF THE COMMISSIONER',theme:'network'},{id:'network71',kicker:'NMLB NETWORK',title:'Every game writes history.',copy:'The live field, the fan wire and the record book. One league.',cta:'EXPLORE NMLB',theme:'network'},{id:'gear71',kicker:'NMLB OUTFITTERS',title:'Wear your colors.',copy:'Official simulated club apparel and championship collections.',cta:'VIEW COLLECTION',theme:'gear'},{id:'archive71',kicker:'NMLB CLASSICS',title:'The moments that made us.',copy:'Revisit the games, records and champions in the archive.',cta:'LEAGUE HISTORY',theme:'archive'}];const anniversary=anniversaryNumber(data.activeSeasonName);if(anniversary)evergreen.unshift({id:`nmlb-anniversary-${anniversary}`,kicker:'NMLB OFFICIAL',title:`${anniversary} seasons of baseball`,copy:'Every game writes history. Celebrate with the league anniversary collection.',cta:'ANNIVERSARY COLLECTION',theme:'gear',brandBase:'#59398a',brandDark:'#24163f',brandAccent:'#e2b95f',anniversary});const ads=sponsorCampaigns(data),activeIds=new Set(teams.flatMap(team=>activeSponsorships(data,team.id).map(deal=>deal.companyId)));
const commercial=ads.filter(ad=>activeIds.has(ad.id));
const partners=commercial.length?commercial:ads.filter(ad=>ad.tier==='major');
if(off)return [...campaigns,...partners,...evergreen];return [...campaigns,...evergreen,...partners];}
