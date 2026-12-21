import {winterDecisions} from './offseasonDecisions';
import {storageKey} from './sponsorships';
export const offseasonLength = 14;
const topics = [
  'Season accounts', 'Ownership reviews', 'Dugout reviews', 'Manager contracts',
  'Commercial portfolios', 'Plaza naming rights', 'Sponsor negotiations',
  'Broadcast audience review', 'Manager market', 'Ballpark construction',
  'Neighborhood business', 'Season ticket renewals', 'Attendance outlook', 'Opening Day preparations',
];
const n = value => Number(value) || 0;

export function offseasonEdition(data, season, day, run) {
  const archive = (data.seasonHistory || []).find(s => (s.seasonName || s.name) === season);
  const world = archive?.leagueWorld || data.leagueExtras?.nmlbAutonomy;
  const businesses = Object.values(world?.businesses || {});
  const allGames = [...(archive?.games || []),...(data.games || []).filter(g=>g.seasonName===season)];
  const games = [...new Map(allGames.filter(g=>g?.id&&g.status==='Final'&&g.operations).map(g=>[g.id,g])).values()];
  const total = field => games.reduce((sum,g)=>sum+n(g.operations[field]),0);
  const offices = Object.values(world?.managers || {});
  const deals = businesses.flatMap(b=>b.commercial?.contracts || []);
  const coverage = games.filter(g=>n(g.operations.peakViewers)>0);
  const record = Math.max(0,...coverage.map(g=>n(g.operations.peakViewers)));
  const details = [
    () => `${games.length} recorded home-game ledgers · $${total('gross').toLocaleString()} gross · $${total('net').toLocaleString()} net.`,
    () => `${businesses.length} franchise business offices reporting · ${businesses.filter(b=>n(b.localNet)<0).length} district ledgers in deficit.`,
    () => `${offices.filter(m=>!m.manual&&n(m.current?.seatHeat)>=75).length} simulated managers closed on the hot seat.`,
    () => `${offices.filter(m=>n(m.current?.term)===1).length} tracked managers have one season remaining on their contracts.`,
    () => `${deals.filter(d=>d.status==='active'&&d.tier==='major').length} major agreements in the latest commercial ledger.`,
    () => `${businesses.filter(b=>b.rights?.provider).length} plazas have a naming agreement on file.`,
    () => `${deals.filter(d=>d.renewed).length} renewals and ${deals.filter(d=>d.status==='expired').length} expirations in the commercial archive.`,
    () => `${coverage.length} recorded audience reports · ${record.toLocaleString()} peak viewers.`,
    () => `${world?.pool?.length || 0} former managers are available in the league hiring pool.`,
    () => `${businesses.filter(b=>b.renovation).length} ballpark districts have a recorded renovation.`,
    () => `${businesses.flatMap(b=>b.shops || []).filter(s=>s.status!=='CLOSED').length} district shops are operating.`,
    () => `${games.length?total('tickets').toLocaleString()+' recorded ticket sales will inform next season’s renewals.':'The ticket office is awaiting a recorded sales ledger.'}`,
    () => `${games.length?Math.round(total('attendance')/games.length).toLocaleString()+' average attendance across tracked home dates.':'Attendance projections are awaiting a recorded home date.'}`,
    () => `${data.activeSeasonName!==season?`${data.activeSeasonName} is in preparation.`:'The commissioner can prepare the next season from NMLB Official.'}`,
  ];
  const work=winterDecisions(data,season,day,run);
  return {day,season,title:topics[day-1],detail:details[day-1]?.() || '',...work};
}

export function advanceOffseason(current, season, expectedDay, edition) {
  if (current.phase !== 'offseason' || current.session?.status === 'active' || current.offseasonSeason&&current.offseasonSeason!==season) return undefined;
  const key = storageKey(season);
  const saved = current.offseasonRuns?.[key] || {season,day:0,entries:{}};
  if (saved.day !== expectedDay || saved.day >= offseasonLength || edition.day!==saved.day+1 || edition.season!==season) return undefined;
  const day = saved.day + 1;
  const {decisions,target,migrated,...entry}=edition;
  const base=migrated?.day===expectedDay&&migrated.season===season&&!saved.decisions?migrated:saved;
  return {...current,offseasonSeason:season,offseasonRuns:{...current.offseasonRuns,[key]:{...base,day,target:base.target||target||season,decisions:{...base.decisions,...decisions},entries:{...base.entries,['day-'+day]:entry}}}};
}

export function upgradeOffseasonRun(data,run){
  if(!run?.day||run.decisions)return run;
  let migrated={season:run.season,day:0,entries:{}};
  for(let day=1;day<=run.day;day++){
    const edition=offseasonEdition(data,run.season,day,migrated);
    const old=run.entries?.['day-'+day];
    const entry=old?{...edition,title:old.title,detail:old.detail}:edition;
    const next=advanceOffseason({phase:'offseason',offseasonRuns:{[storageKey(run.season)]:migrated}},run.season,day-1,entry);
    migrated=next.offseasonRuns[storageKey(run.season)];
  }
  return migrated;
}
