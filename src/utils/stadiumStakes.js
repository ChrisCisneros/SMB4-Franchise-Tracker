import {getPlayoffSeries,getWinsNeededForSeries} from './playoffUtils';
import {franchiseRecordChases} from './anniversaryExpansion.js';
import {buildPlayoffPictureFromTeams} from './v65LifeUtils';
import {getPostseasonStatus,sortStandingsTeams} from './standingsUtils';
import {recordPulse,gameResultEmotion} from './onFieldLife.js';
import {SEASON_LENGTH} from '../config/constants';
export function stadiumStakes(data,teams,game){
 if(!game||!teams?.length)return {};
 const home=teams.find(t=>t.id===game.homeTeamId),away=teams.find(t=>t.id===game.awayTeamId);if(!home||!away)return {};
 const chases=franchiseRecordChases(data,[home,away]);
 const pulses={};
 for(const chase of chases){const side=chase.team.id===home.id?'home':'away';const p=recordPulse(chase);if(!p)continue;
  const delta=chase.wins-chase.record.wins;
  const recent=(data.games||[]).filter(g=>g.status==='Final'&&g.gameType!=='playoff'&&(!g.seasonName||g.seasonName===data.activeSeasonName)&&[g.homeTeamId,g.awayTeamId].includes(chase.team.id)).sort((a,b)=>(Number(b.finalSequence)||0)-(Number(a.finalSequence)||0)||String(b.finalizedAt||b.date||'').localeCompare(String(a.finalizedAt||a.date||''))).slice(0,3);
  const won=g=>g.homeTeamId===chase.team.id?Number(g.homeScore)>Number(g.awayScore):Number(g.awayScore)>Number(g.homeScore);
  if(delta>0&&(!recent.length||!recent.some(won)||delta<=2&&recent.filter(won).length<delta))continue;
  pulses[side]={...p,teamAbbr:chase.team.abbr,wins:chase.wins,previous:chase.record.wins,delta};
 }
 const pictures=buildPlayoffPictureFromTeams(data,teams);let race=null;
 const picture=pictures.find(p=>p.league===home.league&&p.leagueTeams.length===15&&p.divisionLeaders.length===3);
 if(picture&&game.gameType!=='playoff'){
  const status=getPostseasonStatus(home,picture);const games=Number(home.wins||0)+Number(home.losses||0);const remaining=Math.max(0,SEASON_LENGTH-games);
  if(status.marker==='e')race={label:'PLAY FOR PRIDE',detail:'THANK YOU FOR STANDING WITH US',boost:0};
  else if(status.marker&&remaining<=10)race={label:'THE ROAD TO OCTOBER',detail:status.detail.toUpperCase(),boost:9};
  else if(remaining<=10){const rivals=sortStandingsTeams(picture.leagueTeams.filter(t=>t.division===home.division&&t.id!==home.id));const leader=picture.divisionLeaders.find(t=>t.division===home.division);const magic=leader?.id===home.id&&rivals.length?Math.max(0,SEASON_LENGTH+1-Number(home.wins)-Math.min(...rivals.map(t=>Number(t.losses)))):null;
   const close=leader&&Math.abs((Number(leader.wins)-Number(home.wins)+Number(home.losses)-Number(leader.losses))/2)<=3;
   if(magic!==null&&magic>0&&magic<=4)race={label:'DIVISION CLINCH WATCH',detail:`MAGIC NUMBER ${magic}`,boost:22,magic};
   else if(close)race={label:'PENNANT RACE',detail:'EVERY GAME MATTERS',boost:15};
   else if(picture.cutoffTeam&&Math.abs((Number(picture.cutoffTeam.wins)-Number(home.wins)+Number(home.losses)-Number(picture.cutoffTeam.losses))/2)<=2)race={label:'WILD CARD WATCH',detail:'EVERY GAME MATTERS',boost:14};
  }
 }
 if(game.gameType==='playoff'){
  race={label:'THE ROAD TO THE CHAMPIONSHIP',detail:game.playoffSeriesId==='finals'?'WORLD SERIES':'POSTSEASON BASEBALL',boost:17};
  if(game.playoffSeriesId&&data.playoffBracket){const series=getPlayoffSeries(data.playoffBracket,game.playoffSeriesId),needed=getWinsNeededForSeries(game.playoffSeriesId);const wins=t=>series.homeTeamId===t.id?Number(series.homeWins):series.awayTeamId===t.id?Number(series.awayWins):NaN;const h=wins(home),a=wins(away);if(Number.isFinite(h)&&Number.isFinite(a)){race.detail=`${home.abbr} ${h} · ${away.abbr} ${a} · FIRST TO ${needed}`;if(h===needed-1){race.label='SERIES CLINCH WATCH';race.magic=1;race.boost=27;}else if(a===needed-1){race.label='ELIMINATION WATCH';race.boost=25;}}}
 }
 const result=gameResultEmotion(game);
 const recordFinal=result&&result.winner==='home'&&game.gameType!=='playoff'&&pulses.home&&pulses.home.delta>=0&&(pulses.home.delta<=1||pulses.home.label==='EXTENDING THE LEGACY')?pulses.home:null;
 return {record:pulses.home||null,awayRecord:pulses.away||null,race,recordFinal,boost:Math.max(pulses.home?.boost||0,pulses.away?.boost||0,race?.boost||0)};
}
