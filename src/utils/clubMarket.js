import {worldHash,franchiseOwner} from './livingWorld';

const n = value => Number(value) || 0;
const cap = (value,min,max) => Math.max(min,Math.min(max,value));

export function clubMarket(data, team, baseCapacity, season, attendanceDemand) {
  const business = data.leagueExtras?.nmlbAutonomy?.businesses?.[team.id];
  const previous = business?.market;
  const homeDates = business?.commercial?.season === season ? n(business.commercial.homeDates) : 0;
  if (previous?.season === season) return marketProgress(previous,baseCapacity,homeDates);
  const archive = (data.seasonHistory || []).find(row => (row.seasonName || row.name) === previous?.season);
  const games = (archive?.games || []).filter(g => g.status==='Final' && g.homeTeamId===team.id && g.operations?.plan?.capacity);
  const usable = games.filter(g => g.gameType!=='playoff');
  const avgOccupancy = usable.length ? usable.reduce((sum,g)=>sum+g.operations.attendance/g.operations.plan.capacity,0)/usable.length : attendanceDemand;
  const profits = games.reduce((sum,g)=>sum+n(g.operations.net),0);
  const owner = franchiseOwner(data,team);
  const oldMembers = n(previous?.members);
  const renewalRate = cap(.55 + avgOccupancy*.37 + owner.patience/325,.48,.96);
  const renewed = Math.round(oldMembers * renewalRate);
  const capacityIncrease = n(previous?.capacityIncrease);
  const limit = Math.round((baseCapacity+capacityIncrease)*.25);
  const requested = renewed + Math.round(baseCapacity*(oldMembers?.025:.10)*cap(avgOccupancy,.2,1));
  const members = Math.min(limit,requested);
  const major=avgOccupancy>=.94&&profits>=6200000&&owner.capital>=4000000;
  const investment=major?2200000:1100000;
  const priorWork=previous?.construction;
  const remaining=priorWork?priorWork.completeAfter-usable.length:0;
  const continuing=remaining>0?{...priorWork,completeAfter:remaining}:null;
  const expansion = !continuing&&previous&&usable.length>=8&&avgOccupancy>=.85&&profits>investment*2&&owner.capital>=investment&&capacityIncrease<5000 ? {
    season,seats:Math.min(5000-capacityIncrease,(major?1600:850)+worldHash(team.id+season)%650),cost:investment,completeAfter:major?28:5,
  } : null;
  const state = {season,members,renewed,newMembers:Math.max(0,members-renewed),cancellations:oldMembers-renewed,
    waiting:Math.max(0,requested-limit),capacityIncrease:capacityIncrease+n(expansion?.seats),construction:continuing||expansion,
    projects:[...(previous?.projects || []),...(expansion?[expansion]:[])]};
  return marketProgress(state,baseCapacity,homeDates);
}

function marketProgress(state,baseCapacity,homeDates) {
  const project=state.construction;
  const working=project&&homeDates<project.completeAfter;
  const capacity=baseCapacity+state.capacityIncrease-(working?project.seats+Math.ceil(project.seats*.3):0);
  return {state,capacity,working:Boolean(working),projectCost:project?.season===state.season&&homeDates===0?project.cost:0};
}
