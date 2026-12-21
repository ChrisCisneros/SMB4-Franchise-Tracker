import {sponsorCatalog} from './networkCulture';
import {worldHash} from './livingWorld';

export const storageKey = value => encodeURIComponent(String(value)).replace(/\./g,'%2E');
export const seasonNumber = season => Number(String(season).match(/\d+/)?.[0]) || 1;
const byId = new Map(sponsorCatalog.map(brand => [brand.id, brand]));
export const sponsorCompany = id => byId.get(id);

export function activeSponsorships(data, teamId, season = data.activeSeasonName) {
  const portfolio = data.leagueExtras?.nmlbAutonomy?.businesses?.[teamId]?.commercial;
  const homeDates = portfolio?.season === season ? portfolio.homeDates : 0;
  return (portfolio?.contracts || []).filter(deal => deal.status === 'active' &&
    (deal.tier === 'major' ? deal.expiresSeason >= seasonNumber(season) : deal.season === season && deal.expiresAfter > homeDates));
}

function offers(team, tier, key, excluded, fill, prestige) {
  const division = String(team.division || '');
  return sponsorCatalog.filter(brand => brand.tier === tier && !excluded.has(brand.id))
    .map(brand => {
      const regional = division.includes(brand.preferredMarket) ? 16 : brand.preferredMarket === 'National' ? 8 : 0;
      const fit = regional + (fill * 100 - brand.expectedOccupancy) / 2 + brand.riskTolerance / 8 + worldHash(key + brand.id) % 68;
      const amount = Math.round(brand.budget * (tier === 'major' ? .09 : .023) * (.65 + fill / 2 + prestige / 160) * (.75 + fit / 160));
      return {brand, fit, amount};
    }).sort((a, b) => b.fit - a.fit || b.amount - a.amount).slice(0, 3);
}

export function advanceSponsorships(business, team, game, season) {
  const prior = business.commercial;
  const year = seasonNumber(season);
  const homeDates = (prior?.season === season ? prior.homeDates : 0) + Number(game.gameType !== 'playoff');
  const fill = Math.min(1, game.operations.attendance / game.operations.plan.capacity);
  const prestige = game.operations.plan.homePrestige || 50;
  const news = [];
  const withdrawals=new Set();
  const nowActive = deal => deal.tier === 'major' ? deal.expiresSeason >= year : deal.season === season && deal.expiresAfter > homeDates;
  const contracts = (prior?.contracts || []).map(deal => {
    if (deal.status !== 'active') return deal;
    if (nowActive(deal)){
      if(game.gameType==='playoff'||deal.tier!=='major')return deal;
      const weakDates=fill*100<Math.max(30,deal.expectedOccupancy-16)?(deal.weakDates||0)+1:0;
      if(weakDates<8)return {...deal,weakDates};
      const name=sponsorCompany(deal.companyId)?.name||deal.companyId;
      news.push({id:deal.id+':terminated',title:name+' ends its agreement',
        detail:team.abbr+' did not meet the attendance target for eight consecutive home dates.'});
      withdrawals.add(deal.companyId);
      return {...deal,weakDates,status:'terminated'};
    }
    const name = sponsorCompany(deal.companyId)?.name || deal.companyId;
    news.push({id:deal.id + ':ended', title:name + ' agreement expires', detail:team.abbr + ' has reopened the placement for bids.'});
    return {...deal, status:'expired'};
  });
  const current = contracts.filter(deal => deal.status === 'active');
  const excluded = new Set([...current.map(deal => deal.companyId),...withdrawals]);
  const placements = [
    ['major','Outfield wall'], ['major','Stadium entrance'], ['major','Concourse'],
    ['minor','Jumbotron'], ['minor','Jumbotron'], ['minor','Application'],
  ];
  for (const [index,[tier,placement]] of placements.entries()) {
    if (current.filter(deal => deal.placement === placement).length > (index === 4 ? 1 : 0)) continue;
    const key = game.id + ':commercial:' + index;
    const bidders = offers(team,tier,key,excluded,fill,prestige);
    const incumbent = contracts.findLast(deal => deal.placement === placement && deal.status === 'expired');
    const previousBrand = sponsorCompany(incumbent?.companyId);
    const renewal = previousBrand?.tier === tier && !excluded.has(previousBrand.id) &&
      fill * 100 >= previousBrand.expectedOccupancy && worldHash(key + ':renew') % 3 !== 0;
    const winner = renewal ? {brand:previousBrand,amount:Math.round(incumbent.value * (1 + (fill - .5) / 4))} : bidders[0];
    if (!winner) continue;
    const {brand,amount} = winner;
    const term = 1 + worldHash(key + ':term') % 5;
    const expiresAfter = homeDates + 5 + worldHash(key + ':date') % 16;
    const deal = {id:key,companyId:brand.id,tier,placement,value:amount,season,startsAfter:homeDates,expiresSeason:year+term-1,
      expiresAfter,status:'active',startGameId:game.id,startDate:game.date||'',renewed:Boolean(renewal),
      expectedOccupancy:brand.expectedOccupancy,bids:bidders.map(bid=>({companyId:bid.brand.id,value:bid.amount}))};
    contracts.push(deal);
    current.push(deal);
    excluded.add(brand.id);
    news.push({id:key,title:`${brand.name} ${renewal?'renews with':'signs with'} ${team.abbr}`,detail:`${placement} · ${tier==='major'?term+' season(s)':(expiresAfter-homeDates)+' home dates'} · $${amount.toLocaleString()}`});
  }
  return {commercial:{season,homeDates,contracts},news};
}

export function plazaAgreement(data, teamId, season = data.activeSeasonName) {
  const business = data.leagueExtras?.nmlbAutonomy?.businesses?.[teamId];
  const rights = business?.rights;
  if (!rights || rights.expires < seasonNumber(season)) return null;
  const history = business.rightsLog || [];
  return {...rights,value:history.findLast(row => row.provider === rights.provider)?.amount ?? null,history};
}

export function commercialGameRevenue(deals, attendance, capacity) {
  return deals.reduce((sum, deal) => {
    const dates = deal.tier === 'major' ? 20 : deal.expiresAfter - deal.startsAfter;
    const bonus = attendance / capacity >= Math.min(.98,(deal.expectedOccupancy + 15) / 100) ? 1.05 : 1;
    return sum + Math.round(deal.value * bonus / Math.max(1,dates));
  },0);
}
