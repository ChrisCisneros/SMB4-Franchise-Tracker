import {getAutonomyState} from './autonomyEngine';
import {calendarNumbers, normalizeSeasonCalendar, calendarGameMeta, SEASON_GAMES} from './seasonCalendarUtils';
const label=s=>s?.seasonName||s?.name||'';
export function preparationStatus(data={}){
 const current=data.activeSeasonName||'Season 4';const archives=data.seasonHistory||[];
 const archived=archives.some(a=>label(a)===current);
 const last=[...archives].sort((a,b)=>(Date.parse(b.archivedAt)||0)-(Date.parse(a.archivedAt)||0))[0];
 const n=Number(current.match(/^Season\s+(\d+)$/i)?.[1]);
 const reset=Boolean(data.teams?.length)&&!(data.teams||[]).some(t=>Number(t.wins||0)+Number(t.losses||0)>0)&&!['Live','Delay','Warmup'].includes(data.currentGame?.status);
 const proposed=archived&&n?`Season ${n+1}`:current;
 const prepared=data.leagueExtras?.preparedSeason===current&&!archived;
 return {current,archived,last:label(last),reset,proposed,prepared};
}
export function prepareSeasonPlan(data,name){
 const s=preparationStatus(data);name=String(name||'').trim();
 if(!s.reset)return {error:'Reset team records and finish the current game before preparing a new season.'};
 if(!s.last)return {error:'Archive the completed season before preparing the next season.'};
 if(!name||(data.seasonHistory||[]).some(a=>label(a)===name)||(data.games||[]).some(g=>g.seasonName===name))return {error:'Choose a new season name with no archived or recorded games.'};
 if(!s.archived&&s.current!==name)return {error:'Current season is not archived. Use its existing name if it is already the new season.'};
 return {name,extras:{...data.leagueExtras,nmlbAutonomy:getAutonomyState({...data,activeSeasonName:name}),preparedSeason:name,preparationOrigin:s.last,seasonDayIndex:null,seasonPhase:'regular',postseasonStartedAt:''}};
}
export function scheduleIssues(data,teams=[]){
 const cal=normalizeSeasonCalendar(data),numbers=cal.flatMap(calendarNumbers),entries=data.leagueExtras?.seasonSchedule||[],anchor=data.leagueExtras?.calendarAnchorTeamAbbr||'SF',issues=[];
 if(numbers.length!==SEASON_GAMES)issues.push(`${numbers.length}/40 dates assigned`);
 if(new Set(numbers).size!==numbers.length||numbers.some((n,i)=>n!==i+1))issues.push('Game numbers are not unique and chronological');
 const missing=numbers.filter(n=>{const e=entries.find(x=>Number(x.gameNumber)===n);return !e||!teams.some(t=>t.abbr===e.opponentAbbr&&t.abbr!==anchor)||!['home','away'].includes(e.location)});
 if(missing.length)issues.push(`Missing or invalid matchups: ${missing.map(n=>'G'+n).join(', ')}`);
 cal.forEach((cell,i)=>{const a=calendarNumbers(cell);if(a.length>1&&calendarGameMeta(data,a[0]).startTime>=calendarGameMeta(data,a[1]).startTime)issues.push(`Day ${i+1}: Game 2 must follow Game 1`)});
 return issues;
}
export function bulkGameTimes(data,locked,mode,weekday='NIGHT',weekend='AFTERNOON'){
 const next={...data.leagueExtras?.gameDayMeta};const presets={DAY:'11:00',AFTERNOON:'13:05',TWILIGHT:'17:05',NIGHT:'19:05'};
 normalizeSeasonCalendar(data).forEach((cell,i)=>{const nums=calendarNumbers(cell);nums.forEach((n,j)=>{if(n<=locked)return;const type=nums.length===2?(j?'NIGHT':'AFTERNOON'):mode==='mixed'?(i%7>=5?weekend:weekday):mode==='varied'?(i%7>=5?['DAY','AFTERNOON','TWILIGHT','NIGHT'][i%4]:['NIGHT','NIGHT','TWILIGHT'][i%3]):mode;next[n]={...next[n],timeType:type,startTime:presets[type]}})});return next;
}
