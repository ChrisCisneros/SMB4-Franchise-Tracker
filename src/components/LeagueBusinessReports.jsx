import {franchiseOwner} from '../utils/livingWorld';
import React from 'react';
import {formatMoney,formatNumber} from '../utils/leagueOperations';
import {buildBallparkProfile} from '../utils/ballparkLifeUtils';
import {legacyDayName} from '../utils/leagueDates';
import {seasonNumber} from '../utils/sponsorships';

const n=value=>Number(value)||0;
const number=formatNumber;
const money=formatMoney;
const sum=(rows,field)=>rows.reduce((total,row)=>total+n(row[field]),0);
const legacy=plan=>plan?.founders||/legacy day/i.test(legacyDayName(plan?.promoName));

function Figures({items}) {
  return <div className="bp73-stats">{items.map(([label,value])=><div key={label} className="bp73-stat"><small>{label}</small><strong>{value}</strong></div>)}</div>;
}

export function BallparkReports({data,team,season,finals}) {
  if(!team)return null;
  const games=finals.filter(g=>g.homeTeamId===team.id&&(season==='all'||g.seasonName===season)&&g.operations);
  const rows=games.map(g=>g.operations);
  const latest=rows.find(row=>row.plan?.market?.state);
  const business=data.leagueExtras?.nmlbAutonomy?.businesses?.[team.id];
  const currentMarket=business?.market?.season===season?business.market:null;
  const market=currentMarket||latest?.plan.market.state;
  const park=buildBallparkProfile(data,team);
  const owner=franchiseOwner(data,team);
  const trackedLegacy=rows.filter(row=>legacy(row.plan));
  const members=rows.filter(row=>row.plan?.market);
  const staff=rows.filter(row=>row.staff!=null);
  const local=season===data.activeSeasonName?business:null;
  return <section className="bp73-panel">
    <h2>{team.abbr} ballpark operations</h2><p>{owner.group} · {owner.style} · {money(owner.capital)} investment capacity</p>
    <Figures items={[
      ['Recorded home dates',number(rows.length)],['Average attendance',rows.length?number(sum(rows,'attendance')/rows.length):'—'],
      ['Capacity on latest ledger',number(rows[0]?.plan?.capacity||park.capacity)],
      ['Sellouts',number(rows.filter(row=>row.plan?.capacity>0&&row.tickets>=row.plan.capacity).length)],
      ['Tickets sold',number(sum(rows,'tickets'))],['Typical gate wait',rows.some(row=>row.gateWaitMinutes!=null)?number(sum(rows,'gateWaitMinutes')/rows.filter(row=>row.gateWaitMinutes!=null).length)+' min':'—'],['Average staff',staff.length?number(sum(staff,'staff')/staff.length):'—'],
      ['Concession transactions',number(sum(rows,'concessions'))],['Estimated beverage sales',staff.length?number(sum(staff,'beverageTransactions')):'—'],
      ['Merchandise units',number(sum(rows,'merchUnits'))],['50/50 numbered entries sold',rows.some(r=>r.raffleTickets!=null)?number(sum(rows,'raffleTickets')):'—'],['50/50 buyers (new model)',rows.some(r=>r.raffleBuyers!=null)?number(sum(rows,'raffleBuyers')):'—'],['50/50 sales (new model)',rows.some(r=>r.raffleSales!=null)?money(sum(rows,'raffleSales')):'—'],
      ['Recorded raffle prizes',members.length?money(sum(members,'rafflePrize')):'—'],['Community donations',members.length?money(sum(members,'communityDonation')):'—'],
    ]}/>
    <h3>Season ticket office</h3>
    {market?<Figures items={[
      ['Memberships',number(market.members)],['Renewals',number(market.renewed)],['New memberships',number(market.newMembers)],
      ['Cancellations',number(market.cancellations)],['Waiting list',number(market.waiting)],['Member entrance scans',number(sum(members,'memberScans'))],
      ['General entrance scans',number(sum(members,'generalScans'))],['Membership revenue included in ticket sales',money(sum(members,'memberRevenue'))],
    ]}/>:<p>No memberships recorded in the selected report season.</p>}
    <h3>Ballpark development</h3>
    {market?.projects?.length?market.projects.map(project=><div className="bp73-record" key={project.season}>
      <span>{project.season} · Seating expansion</span><strong>+{number(project.seats)} seats</strong><small>{money(project.cost)} · {project.completeAfter} home dates of construction</small>
    </div>):<p>No seating projects recorded for this club.</p>}
    <h3>Neighborhood economy</h3>
    {local?.shops?.length?<><Figures items={[
       ['Operating businesses',number(local.shops.filter(shop=>shop.status!=='CLOSED').length+Number(Boolean(local.branch)))],
       ['Recorded game-day spending',money(local.localGross)],['Net district operations',money(local.localNet)],
       ['Neighborhood outlook',local.mood||'Preseason'],
    ]}/>{local.branch&&<p>{local.branch}</p>}{local.shops.map(shop=><div className="bp73-record" key={shop.id}><span>{shop.name}</span><strong>{shop.status}</strong><small>{shop.lastAction}</small></div>)}</>:<p>No active district report for the selected period.</p>}
    <h3>Legacy Day</h3>
    {trackedLegacy.length?<Figures items={[
      ['Recorded games',number(trackedLegacy.length)],['Average attendance',number(sum(trackedLegacy,'attendance')/trackedLegacy.length)],
      ['Gross revenue',money(sum(trackedLegacy,'gross'))],['Net operations',money(sum(trackedLegacy,'net'))],
    ]}/>:<p>No Legacy Day operations recorded in the selected report season.</p>}
  </section>;
}

export function MediaReports({data,season,finals,teams}) {
  const media=data.leagueExtras?.nmlbAutonomy?.mediaRights;
  const games=finals.filter(g=>(season==='all'||g.seasonName===season)&&n(g.operations?.peakViewers)>0);
  const deals=(media?.contracts||[]).filter(deal=>season==='all'||deal.startSeason<=seasonNumber(season)&&deal.endSeason>=seasonNumber(season));
  const revenue=Object.values(media?.revenue||{}).filter(row=>season==='all'||row.season===season);
  const audience=Object.values(Object.groupBy(games.filter(g=>g.operations.plan?.broadcastDeal),g=>g.operations.plan.broadcastDeal.network));
  const short=id=>teams.find(team=>team.id===id)?.abbr||id;
  const records=[...games].sort((a,b)=>b.operations.peakViewers-a.operations.peakViewers).slice(0,10);
  return <section className="bp73-panel"><h2>Broadcasting & Media</h2>
    <Figures items={[
      ['Recorded broadcasts',number(games.length)],['Average peak viewers',games.length?number(sum(games.map(g=>g.operations),'peakViewers')/games.length):'—'],
      ['Franchise rights distributions',money(sum(revenue,'franchise'))],['League headquarters share',money(sum(revenue,'league'))],
    ]}/>
    <h3>Rights agreements</h3>
    {deals.map(deal=><div className="bp73-record" key={deal.id}>
      <span>{deal.network} · {deal.label}</span><strong>{money(deal.value)} annual</strong><small>Seasons {deal.startSeason}–{deal.endSeason}</small>
    </div>)}
    {!deals.length&&<p>New rights agreements are recorded with the next tracked final.</p>}
    <h3>Recorded audience by network</h3>
    {audience.map(rows=><div className="bp73-record" key={rows[0].operations.plan.broadcastDeal.network}>
      <span>{rows[0].operations.plan.broadcastDeal.network}</span><strong>{number(sum(rows.map(g=>g.operations),'peakViewers')/rows.length)} average peak viewers</strong><small>{rows.length} broadcasts</small>
    </div>)}
    <h3>Most-watched games</h3>
    {records.map(g=><div key={g.id} className="bp73-record"><span>{short(g.awayTeamId)} at {short(g.homeTeamId)}</span><strong>{number(g.operations.peakViewers)}</strong><small>{g.seasonName} · {g.date}</small></div>)}
  </section>;
}

export function HeadquartersReport({data,season}) {
 const ledger=data.leagueExtras?.nmlbAutonomy?.headquarters;
 const entries=Object.values(ledger?.history||{}).filter(row=>season==='all'||row.season===season);
 return <section className="bp73-panel"><h2>League headquarters</h2>
 {entries.length?entries.map(row=><article key={row.season}><h3>{row.season}</h3><Figures items={[
   ['Opening reserves',money(row.opening)],['League sponsorship share',money(row.sponsors)],['Broadcasting rights retained',money(row.rights)],
   ['Merchandise licensing',money(row.licensing)],['Championship receipts',money(row.championship)],['Operating expenses',money(row.expenses)],
   ['Special-event funding',money(row.specials)],['Franchise distributions',money(sum(row.payments||[],'value'))],['Closing reserves',money(row.reserve)],
 ]}/>{(row.payments||[]).map(item=><p key={item.club+item.kind}>{data.teams?.find(team=>team.id===item.club)?.abbr||item.club} · {item.kind} · {money(item.value)}</p>)}</article>):
 <p>The headquarters ledger closes when the offseason decisions take effect on Opening Day.</p>}
 </section>;
}

export function HistoricalOperations({finals,team}){
 const periods=[...new Set(finals.map(g=>g.seasonName).filter(Boolean))];
 const entries=periods.map(season=>{
  const rows=finals.filter(g=>g.seasonName===season&&g.operations&&(!team||g.homeTeamId===team.id)).map(g=>g.operations);
  const attendance=sum(rows,'attendance');
  return {season,dates:rows.length,attendance,average:rows.length?attendance/rows.length:0,
   capacity:Math.max(0,...rows.map(row=>n(row.plan?.capacity))),net:sum(rows,'net'),audience:Math.max(0,...rows.map(row=>n(row.peakViewers))),
   commercial:rows.reduce((total,row)=>total+n(row.revenue?.sponsorship),0),donations:sum(rows,'communityDonation')};
 }).filter(row=>row.dates);
 const max=Math.max(1,...entries.map(row=>row.average));
 return <section className="bp73-panel"><h2>{team?team.abbr+' historical trends':'League historical trends'}</h2>
 <div className="ls-scroll"><table><thead><tr>{['Season','Home dates','Avg. attendance','Largest capacity','Net operations','Sponsorship','Peak audience','Donations'].map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
 <tbody>{entries.map(row=><tr key={row.season}><th scope="row">{row.season}</th><td>{number(row.dates)}</td><td><meter min={0} max={max} value={row.average} aria-label={row.season+' average attendance'}/> {number(row.average)}</td><td>{number(row.capacity)}</td><td>{money(row.net)}</td><td>{money(row.commercial)}</td><td>{number(row.audience)}</td><td>{money(row.donations)}</td></tr>)}</tbody>
 </table></div>{!entries.length&&<p>No game-day ledgers recorded for this club.</p>}
 </section>;
}

export function FranchiseFinanceReport({data,team,season,finals}){
 if(!team)return null;
 const rows=finals.filter(g=>g.homeTeamId===team.id&&g.operations&&(season==='all'||g.seasonName===season)).map(g=>g.operations);
 const total=(object,field)=>rows.reduce((sum,row)=>sum+n(row[object]?.[field]),0);
 const funding=data.leagueExtras?.nmlbAutonomy?.businesses?.[team.id]?.leagueFunding;
 const avgTicket=sum(rows,'tickets')?total('revenue','tickets')/sum(rows,'tickets'):0;
 return <section className="bp73-panel"><h2>{team.abbr} finances</h2><Figures items={[
  ['Gate revenue',money(total('revenue','tickets'))],['Concessions',money(total('revenue','concessions'))],
  ['Merchandise',money(total('revenue','merchandise'))],['Sponsorship',money(total('revenue','sponsorship'))],
  ['Broadcasting paid to club',money(total('revenue','broadcast'))],['Renovation spending',money(total('expenses','construction'))],
  ['Venue expenses',money(sum(rows,'cost'))],['Operating profit',money(sum(rows,'net'))],
  ['Average ticket yield',money(avgTicket)],['Unsold seats',number(rows.reduce((total,row)=>total+Math.max(0,n(row.plan?.capacity)-n(row.tickets)),0))],
  ['Special-event gate revenue',money(rows.filter(row=>row.plan?.promoId).reduce((sum,row)=>sum+n(row.revenue?.tickets),0))],
  ['Season funding',money(funding&&(season==='all'||funding.season===season)?funding.total:0)],
 ]}/></section>;
}
