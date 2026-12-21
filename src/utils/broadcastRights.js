import {worldHash} from './livingWorld';
import {seasonNumber,storageKey} from './sponsorships';

const networks = ['NMLB Network','Diamond Coast Sports','Pennant Sports','Grandstand Sports Radio','Continental Baseball'];
const packages = [
  {id:'regional',label:'Regional games',minimum:18000000,inventory:600},
  {id:'national',label:'National and featured games',minimum:12000000,inventory:190},
  {id:'postseason',label:'Postseason',minimum:7000000,inventory:68},
  {id:'championship',label:'World Series',minimum:6500000,inventory:7},
];

export function mediaRightsFor(data, season) {
  const year=seasonNumber(season);
  const existing=data.leagueExtras?.nmlbAutonomy?.mediaRights?.contracts||[];
  return packages.map(pkg=>{
    const current=existing.findLast(deal=>deal.package===pkg.id&&deal.startSeason<=year&&deal.endSeason>=year);
    if(current)return current;
    const prior=existing.findLast(deal=>deal.package===pkg.id);
    const bids=networks.map(network=>({network,value:pkg.minimum+worldHash(`${season}:${pkg.id}:${network}`)%Math.floor(pkg.minimum*.5)}))
      .sort((a,b)=>b.value-a.value);
    const winner=bids[0];
    const years=2+worldHash(winner.network+season+pkg.id)%3;
    return {id:`${season}:${pkg.id}`,package:pkg.id,label:pkg.label,network:winner.network,value:winner.value,
      startSeason:year,endSeason:year+years-1,inventory:pkg.inventory,bids,renewed:prior?.network===winner.network};
  });
}

export function broadcastFor(data, season, {national,playoff,world}) {
  const pkg=world?'championship':playoff?'postseason':national?'national':'regional';
  const rights=mediaRightsFor(data,season);
  return rights.find(deal=>deal.package===pkg);
}

export function distributeBroadcast(state, plan) {
  const deal=plan.broadcastDeal;
  if(!deal)return {franchise:null,league:0};
  const consumed=state?.mediaRights?.appearances?.[storageKey(deal.id)]?.[storageKey(plan.season)]||0;
  if(consumed>=deal.inventory)return {franchise:0,league:0};
  const installment=Math.floor(deal.value/deal.inventory);
  const franchise=Math.floor(installment*.8);
  return {franchise,league:installment-franchise};
}

export function recordBroadcast(data, state, game) {
  const plan=game.operations.plan;
  if(!plan.broadcastDeal)return;
  const old=state.mediaRights||{};
  const prior=old.contracts||[];
  const known=new Set(prior.map(deal=>deal.id));
  const additions=mediaRightsFor(data,plan.season).filter(deal=>!known.has(deal.id));
  const deal=plan.broadcastDeal;
  const seasonKey=storageKey(plan.season),dealKey=storageKey(deal.id);
  const counts=old.appearances?.[dealKey]||{};
  const period=old.revenue?.[seasonKey]||{};
  state.mediaRights={...old,
    contracts:[...prior,...additions],
    appearances:{...old.appearances,[dealKey]:{...counts,[seasonKey]:(counts[seasonKey]||0)+1}},
    revenue:{...old.revenue,[seasonKey]:{
      season:plan.season,league:(period.league||0)+(game.operations.broadcastLeague||0),
      franchise:(period.franchise||0)+(game.operations.revenue?.broadcast||0),
    }},
  };
}
