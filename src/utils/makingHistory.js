import {getAutonomyState} from './autonomyEngine';
import {attendanceMilestones,worldFinals} from './livingWorld';
import { buildPlayoffPictureFromTeams, captureRaceTransitions } from './v65LifeUtils';
import { getPostseasonStatus, sortStandingsTeams } from './standingsUtils';
export const winMilestones = [[25,'ELITE SEASON'],[28,'DOMINANT SEASON'],[30,'HISTORIC SEASON'],[32,'LEGENDARY SEASON']];
export const finalSequence = games => (games||[]).reduce((max,g)=>Math.max(max,Number(g.finalSequence)||0),0)+1;
export function compareFinals(a,b){const x=Number(a.finalSequence)||0,y=Number(b.finalSequence)||0;return x&&y?x-y:(Date.parse(a.finalizedAt||a.date)||0)-(Date.parse(b.finalizedAt||b.date)||0);}
export function nextFinalStamp(games){const last=(games||[]).reduce((max,g)=>Math.max(max,Date.parse(g.finalizedAt)||0),0);return new Date(Math.max(Date.now(),last+1)).toISOString();}
const n=x=>Number(x)||0;
const hash=s=>Array.from(String(s)).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
const first=['Walter','Robin','Morgan','Sam','Alex','Cameron','Jordan','Casey','Riley','Drew','Taylor'];
const last=['Bennett','Hayes','Reed','Mendoza','Park','Morales','Brooks','Ellis','Sato','Sullivan','Diaz','Wong','Foster'];
export function createManager(team,season, generation=0){const h=hash(`${team.id}:${generation}`);return {id:`manager:${team.id}:${generation}`,name:`${first[h%first.length]} ${last[Math.floor(h/11)%last.length]}`,style:['Analytical','Traditionalist','Player-first','Aggressive','Patient'][h%5],generation,appointed:season,wins:0,losses:0,security:80,expectation:.45+(h%16)/100};}
export function managerFor(data,team){const x=getAutonomyState(data,data.teams||[team]).managers[team.id]?.current;return x?{...x,appointed:x.hiredSeason,security:100-x.seatHeat,expectation:x.expectedPct}:createManager(team,data.activeSeasonName);}
export function advanceHistory(data,before,after,game){const extras=data.leagueExtras||{},old=extras.makingHistory||{},season=game.seasonName||data.activeSeasonName||'Current season';if((old.processed||[]).includes(game.id))return {extras,events:[]};const events=[],managers={...old.managers},departed=[...(old.departed||[])];const emit=(team,key,label,detail,kind='milestone')=>{if(!team)return;if(kind==='milestone'&&key.startsWith('wins')&&(old.events||[]).some(e=>e.season===season&&e.teamId===team.id&&e.label===label))return;events.push({id:`${game.id}:${team.id}:${key}`,gameId:game.id,teamId:team.id,teamAbbr:team.abbr,season,date:game.date||'',label,detail,kind});};
 let raceTransitions=[];
 if(game.gameType!=='playoff'){
 const validLeagues=buildPlayoffPictureFromTeams(data,after).filter(p=>p.leagueTeams.length===15&&p.divisionLeaders.length===3).map(p=>p.league);
 raceTransitions=captureRaceTransitions(data,before,after).filter(e=>validLeagues.includes(e.league));
 for(const e of raceTransitions){const t=after.find(x=>x.id===e.teamId);emit(t,e.marker,e.label,e.headline,'race');}
 for(const t of after){if(![game.homeTeamId,game.awayTeamId].includes(t.id))continue;const prev=before.find(x=>x.id===t.id)||t;for(const [w,label] of winMilestones)if(n(prev.wins)<w&&n(t.wins)>=w)emit(t,`wins${w}`,`${w} WINS · ${label}`,`${t.abbr} reaches ${w} wins.`);for(const streak of [3,5,8,10])if(t.streak===`W${streak}`&&prev.streak!==t.streak)emit(t,`streak${streak}`,`${streak} STRAIGHT WINS`,`${t.abbr} has won ${streak} in a row.`);
 }
 }else {if(game.seriesClinched){const t=after.find(x=>x.id===game.winnerTeamId);const losing=after.find(x=>x.id===game.loserTeamId);if(losing)emit(losing,'eliminated','POSTSEASON ELIMINATION',`${losing.abbr} is eliminated from the postseason.`,'race');emit(t,'advance',game.championshipClinched?'WORLD SERIES CHAMPIONS':game.leagueChampionshipClinched?'LEAGUE CHAMPIONS':'CONGRATULATIONS',`${t?.abbr||''} ${game.championshipClinched?'wins the NMLB Classic':'wins the series'}.`,'advance');}}
 for(const m of attendanceMilestones(data,game,season))emit(after.find(t=>t.id===game.homeTeamId),m.key,m.label,m.detail);
 const previous=worldFinals(data).filter(row=>row.id!==game.id);
 const leagueEvents=[
  ['games',previous.length,1,500,'RECORDED LEAGUE GAMES'],
  ['admissions',previous.reduce((sum,row)=>sum+n(row.operations?.attendance),0),n(game.operations?.attendance),1000000,'RECORDED BALLPARK ADMISSIONS'],
  ['charity',previous.reduce((sum,row)=>sum+n(row.operations?.communityDonation),0),n(game.operations?.communityDonation),25000,'DOLLARS CONTRIBUTED TO COMMUNITY PROGRAMS'],
 ];
 for(const [name,prior,added,step,label] of leagueEvents){
  const milestone=Math.floor((prior+added)/step)*step;
  if(milestone>prior)events.push({id:`league:${name}:${milestone}`,gameId:game.id,season,date:game.date||'',teamId:'',teamAbbr:'NMLB',
   label:`${milestone.toLocaleString()} ${label}`,detail:'The league passed this milestone in its recorded ledger.',kind:'league'});
 }

 return {events,extras:{...extras,...(raceTransitions.length?{raceEvents:[...raceTransitions.map(e=>({...e,season,id:`${game.id}:${e.teamId}:${e.marker}`})),...(extras.raceEvents||[])].slice(0,160)}:{}),makingHistory:{...old,managers,departed,events:[...events,...(old.events||[])],processed:[game.id,...(old.processed||[])].slice(0,2500)}}};}
export function raceCards(data,teams){return buildPlayoffPictureFromTeams(data,teams).flatMap(p=>p.divisionLeaders.map(leader=>{const clubs=sortStandingsTeams(p.leagueTeams.filter(t=>t.division===leader.division));const rival=[...clubs.slice(1)].sort((a,b)=>n(a.losses)-n(b.losses))[0];return {league:p.league,division:leader.division,clubs,magic:rival?Math.max(0,41-n(leader.wins)-n(rival.losses)):null,status:getPostseasonStatus(leader,p)};}));}
export function recentForm(data,team){return (data.games||[]).filter(g=>g.status==='Final'&&g.gameType!=='playoff'&&(!g.seasonName||g.seasonName===data.activeSeasonName)&&[g.homeTeamId,g.awayTeamId].includes(team.id)).sort((a,b)=>compareFinals(b,a)).slice(0,10).map(g=>(g.homeTeamId===team.id?g.homeScore>g.awayScore:g.awayScore>g.homeScore)?'W':'L');}
export function boardMilestone(game,now){if(game.status!=='Final')return '';const list=(game.historyMilestones||[]).filter(e=>e.kind==='advance'||(e.teamId===game.homeTeamId&&['milestone','race'].includes(e.kind)&&e.label!=='DIVISION ELIMINATION'));list.sort((a,b)=>(b.kind==='advance')-(a.kind==='advance'));const labels=list.map(e=>e.label==='POSTSEASON ELIMINATION'?'THANK YOU, FANS!':e.kind==='advance'?`${e.label} · ${e.teamAbbr}`:e.label);if(!labels.length)return '';const age=Math.max(0,now-Number(game.ballparkFinalAt||now)),slot=Math.floor(age/24000);return slot<labels.length*2?(slot%2===0?labels[slot/2]:`FINAL · ${game.awayScore} – ${game.homeScore}`):'';}
export function gameDetailLabel(g){return `${g.inningsKnown===false&&Number(g.innings||g.inning||9)<=9?9:g.innings||g.inning||9} innings`;}
