// Read-only projections from authoritative finals. No timers, writes or invented scores.
export const worldHash=s=>Array.from(String(s)).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
const first=['Alex','Robin','Jamie','Morgan','Casey','Taylor','Avery','Jordan','Sam','Riley','Drew','Cameron'];
const last=['Chen','Rivera','Brooks','Patel','Nguyen','Park','Ellis','Reed','Diaz','Wilson','Kim','Hayes'];
const extraFirst=['Chris','Dana','Emerson','Francis','Harper','Isaac','Jules','Kai','Lee','Marin','Noel','Parker','Quinn','Reese','Sasha','Terry','Val','Wren','Zion','Blair'];
const extraLast=['Allen','Baker','Cruz','Das','Evans','Flores','Garcia','Hassan','Ito','Jones','Khan','Lopez','Miller','Nash','Ortiz','Price','Quinn','Ross','Shah','Tran'];
export const SUPPORTER_COUNT=200;
const roles=['Season ticket holder','Collector','Traveler','Foodie','Photographer','Diehard'];
export function fanIdentity(teamId,index){const h=worldHash(`${teamId}:fan:${index}`);return {id:`${teamId}:fan:${index}`,name:index<12?`${first[h%12]} ${last[Math.floor(h/12)%12]}`:`${extraFirst[(index-12)%20]} ${extraLast[(Math.floor((index-12)/20)+worldHash(teamId)%20)%20]}`,role:roles[index%roles.length],seat:`${101+index%4} / ${1+Math.floor(index/4)} / ${2+index%10}`,look:h,sinceSeason:1+h%5,group:index%3===0?'Family':index%3===1?'Friends':'Solo'};}
export function worldFinals(data){const seen=new Set();return [...(data.games||[]),...(data.seasonHistory||[]).flatMap(s=>(s.games||[]).map(g=>({...g,seasonName:g.seasonName||s.name||s.seasonName})))].filter(g=>{if(g.status!=='Final'||!g.homeTeamId||!g.awayTeamId)return false;const k=g.id||JSON.stringify([g.seasonName,g.date,g.homeTeamId,g.awayTeamId,g.homeScore,g.awayScore]);if(seen.has(k))return false;seen.add(k);return true;});}
export function fanAttends(fan,g,teamId){if(g.homeTeamId===teamId)return fan.role==='Diehard'||fan.role==='Season ticket holder'||worldHash(`${fan.id}:${g.id}:home`)%5!==0;return g.awayTeamId===teamId&&fan.role==='Traveler'&&worldHash(`${fan.id}:${g.id}:road`)%3===0;}
export function fanJourneys(finals,team,season){const games=finals.filter(g=>(g.seasonName||season)===season&&(g.homeTeamId===team.id||g.awayTeamId===team.id));return Array.from({length:SUPPORTER_COUNT},(_,i)=>{const fan=fanIdentity(team.id,i),visits=games.filter(g=>fanAttends(fan,g,team.id)),parks=[...new Set(visits.map(g=>g.homeTeamId))],gifts=visits.filter(g=>Number(g.operations?.giveaways)>0&&worldHash(`${fan.id}:${g.id}:gift`)%3===0).map(g=>g.operations?.plan?.promoName||g.promotion?.name||'Game-day giveaway');return {...fan,visits:visits.length,parks,gifts,homeVisits:visits.filter(g=>g.homeTeamId===team.id).length,goal:fan.role==='Traveler'?30:fan.role==='Collector'?10:20,progress:fan.role==='Traveler'?parks.length:fan.role==='Collector'?gifts.length:visits.length};});}
export function ownerProfile(team){const h=worldHash(`${team.id}:owner`);const styles=['Patient builder','Win-now ownership','Community first','Financial steward'];return {name:`${first[h%12]} ${last[Math.floor(h/12)%12]}`,style:styles[h%4],patience:[12,-8,7,0][h%4]};}
// Shared rivalry evidence; derived from saved finals, never incremented on render.
export function rivalryEvidence(games=[]){
 const r={games:0,playoffs:0,close:0,oneRun:0,extras:0,walkoffs:0,championships:0,points:0};
 for(const g of games){if(g.status!=='Final'||g.homeScore==null||g.awayScore==null)continue;
  const margin=Math.abs(Number(g.homeScore)-Number(g.awayScore));if(!Number.isFinite(margin)||margin===0)continue;
  const playoff=g.gameType==='playoff',championship=playoff&&['finals','worldSeries'].includes(g.playoffSeriesId),extra=g.inningsKnown!==false&&Number(g.innings??g.inning)>9,walk=g.walkoffVerified===true&&g.walkoff===true;
  r.games++;r.playoffs+=Number(playoff);r.championships+=Number(championship);r.close+=Number(margin<=2);r.oneRun+=Number(margin===1);r.extras+=Number(extra);r.walkoffs+=Number(walk);
  r.points+=2+(margin<=2?2:0)+(margin===1?1:0)+(extra?2:0)+(walk?3:0)+(playoff?6:0)+(championship?4:0);
 }
 return {...r,heat:Math.min(100,r.points)};
}
export function rivalryRows(finals,teamId){const rows=new Map();for(const g of finals){if(g.homeTeamId!==teamId&&g.awayTeamId!==teamId)continue;const id=g.homeTeamId===teamId?g.awayTeamId:g.homeTeamId;if(id===teamId)continue;const list=rows.get(id)||[];list.push(g);rows.set(id,list);}return [...rows].map(([id,list])=>({id,...rivalryEvidence(list)})).filter(r=>r.games).sort((a,b)=>b.points-a.points||b.games-a.games||String(a.id).localeCompare(String(b.id)));}
export function leagueRivalries(data,teams,season='all'){
 const finals=worldFinals(data).filter(g=>season==='all'||(g.seasonName||data.activeSeasonName)===season);
 const map=new Map(teams.map(t=>[t.id,t]));
 return teams.flatMap(team=>rivalryRows(finals,team.id).filter(r=>String(team.id)<String(r.id)&&map.has(r.id)).map(r=>({...r,team,opponent:map.get(r.id)}))).sort((a,b)=>b.points-a.points||b.games-a.games);
}
export function clubExhibits(data,team){const e=data.leagueExtras||{};const career=(e.majorPlayerRecords||[]).filter(r=>r.teamAbbr===team.abbr||r.teamId===team.id).filter(r=>e.recordCategorySettings?.career?.[r.stat]!==false).map(r=>({...r,holder:r.playerName||r.holder||r.name,book:'career'}));const manual=Object.values(e.seasonRecordEntries||{}).filter(r=>r.teamAbbr===team.abbr||r.teamId===team.id).filter(r=>['career','season'].includes(r.book)&&e.recordCategorySettings?.[r.book]?.[r.stat]!==false);const seen=new Set();return [...career,...manual].filter(r=>{const k=JSON.stringify([r.book,r.stat,r.holder,r.value,r.season,r.phase||'regular']);if(seen.has(k))return false;seen.add(k);return true;}).slice(0,30);}
export function editionDates(events,season){return [...new Set(events.filter(e=>e.season===season).map(e=>e.date||'Undated'))].sort().reverse();}
// Attendance milestones count only stored simulation ledgers, never estimates for missing games.
export function attendanceMilestones(data,game,season){const attendance=Number(game.operations?.attendance);if(!Number.isFinite(attendance)||attendance<=0)return [];const prior=worldFinals(data).filter(g=>g.id!==game.id&&g.homeTeamId===game.homeTeamId);const current=prior.filter(g=>(g.seasonName||data.activeSeasonName)===season);const total=rows=>rows.reduce((s,g)=>s+(Math.max(0,Number(g.operations?.attendance)||0)),0);const events=[];for(const [rows,threshold,key,label] of [[current,100000,'attendance100k','100,000 FANS THIS SEASON'],[prior,1000000,'attendance1m','ONE MILLION FRANCHISE VISITS']]){const old=total(rows);if(old<threshold&&old+attendance>=threshold)events.push({key,label,detail:`${(old+attendance).toLocaleString()} recorded simulated admissions in the ${key==='attendance100k'?'season':'franchise archive'}.`});}const sellout=g=>Number(g.operations?.plan?.capacity)>0&&Number(g.operations?.tickets)>=Number(g.operations.plan.capacity);if(sellout(game)&&!current.some(sellout))events.push({key:'firstSellout',label:'FIRST SELLOUT OF THE SEASON',detail:'A full ticket allocation, based on the recorded simulation ledger.'});return events;}

export function franchiseOwner(data, team) {
  const existing=data.leagueExtras?.nmlbAutonomy?.ownership?.[team.id]?.current;
  if(existing)return existing;
  const base=ownerProfile(team);
  return {...base,group:`${base.name} Ownership Group`,capital:2500000+worldHash(team.id+'capital')%4500001,
    ticketBias:base.style==='Financial steward'?.06:base.style==='Community first'?-.06:0};
}
