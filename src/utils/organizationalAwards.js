import {getAutonomyState} from './autonomyEngine';
import {worldFinals} from './livingWorld';
import {storageKey} from './sponsorships';

export function organizationalCandidates(data,season=data.activeSeasonName){
 const teams=data.teams||[],games=worldFinals(data).filter(g=>g.seasonName===season);
 const world=getAutonomyState(data,teams);
 const recorded=games.filter(g=>g.operations?.plan?.capacity>0);
 const team=id=>teams.find(row=>row.id===id);
 const leaders=teams.map(t=>{
   const home=recorded.filter(g=>g.homeTeamId===t.id);
   const manager=world.managers[t.id]?.current;
   return {t,manager,home,crowd:home.reduce((s,g)=>s+g.operations.attendance,0),fill:home.reduce((s,g)=>s+g.operations.attendance/g.operations.plan.capacity,0)/Math.max(1,home.length),
     donations:home.reduce((s,g)=>s+(g.operations.communityDonation||0),0),wins:Number(t.wins)||0};
 });
 const top=(rows,value)=>[...rows].sort((a,b)=>value(b)-value(a)||String(a.t?.id||a.id).localeCompare(String(b.t?.id||b.id)))[0];
 const franchise=top(leaders.filter(r=>r.home.length>=5),r=>r.wins+r.fill*10+Number(games.some(g=>g.championshipClinched&&g.winnerTeamId===r.t.id))*10);
 const park=top(leaders.filter(r=>r.home.length>=5),r=>r.fill);
 const manager=top(leaders.filter(r=>r.manager?.regularGames>=10),r=>r.manager.wins/r.manager.regularGames-r.manager.expectedPct);
 const crowd=top(leaders.filter(r=>r.home.length>=5),r=>r.crowd/r.home.length);
 const community=top(leaders.filter(r=>r.donations>0),r=>r.donations);
 const broadcast=top(recorded.filter(g=>g.operations.peakViewers>0),g=>g.operations.peakViewers);
 const brands=new Map();
 for(const g of recorded)for(const deal of g.operations.plan.deals||[]){
   const brand=brands.get(deal.companyId)||{id:deal.companyId,reach:0,dates:0};
   brand.reach+=g.operations.attendance;brand.dates++;
   brands.set(deal.companyId,brand);
 }
 const partner=top([...brands.values()],b=>b.reach);
 const row=(id,award,winner,club,note)=>winner?{id:`${season}:${id}`,season,award,winner,teamAbbr:club||'NMLB',scope:'ORGANIZATIONAL',note}:null;
 return {partner,rows:[
  row('franchise','Franchise of the Year',franchise?.t.name,franchise?.t.abbr,'Regular-season wins, home occupancy and championship results.'),
  row('park','Ballpark of the Year',park?.home[0]?.operations.plan.parkName,park?.t.abbr,park?`${Math.round(park.fill*100)}% average occupancy.`:''),
  row('manager','Manager of the Year',manager?.manager.name,manager?.t.abbr,'Best winning percentage relative to the club’s target.'),
  row('fans','Best Fan Atmosphere',crowd?.t.name,crowd?.t.abbr,crowd?`${Math.round(crowd.crowd/crowd.home.length).toLocaleString()} average home attendance.`:''),
  row('community','Community Impact Award',community?.t.name,community?.t.abbr,community?`$${community.donations.toLocaleString()} in recorded community contributions.`:''),
  row('broadcast','Broadcast of the Year',broadcast?`${team(broadcast.awayTeamId)?.abbr||'Away'} at ${team(broadcast.homeTeamId)?.abbr||'Home'}`:null,team(broadcast?.homeTeamId)?.abbr,broadcast?`${broadcast.operations.peakViewers.toLocaleString()} peak viewers.`:''),
 ].filter(Boolean)};
}

export const finalizedOrganizationAwards=(data,season=data.activeSeasonName)=>data.leagueExtras?.organizationalAwards?.[storageKey(season)]||[];
