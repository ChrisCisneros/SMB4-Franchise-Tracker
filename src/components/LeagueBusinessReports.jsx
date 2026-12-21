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
  const market=latest?.plan.market.state;
  const park=buildBallparkProfile(data,team);
  const owner=franchiseOwner(data,team);
  const trackedLegacy=rows.filter(row=>legacy(row.plan));
  const members=rows.filter(row=>row.plan?.market);
  const staff=rows.filter(row=>row.staff!=null);
  return <section className="bp73-panel">
    <h2>{team.abbr} ballpark operations</h2><p>{owner.group} · {owner.style} · {money(owner.capital)} investment capacity</p>
    <Figures items={[
      ['Recorded home dates',number(rows.length)],['Average attendance',rows.length?number(sum(rows,'attendance')/rows.length):'—'],
      ['Capacity on latest ledger',number(rows[0]?.plan?.capacity||park.capacity)],
      ['Sellouts',number(rows.filter(row=>row.plan?.capacity>0&&row.tickets>=row.plan.capacity).length)],
      ['Tickets sold',number(sum(rows,'tickets'))],['Average staff',staff.length?number(sum(staff,'staff')/staff.length):'—'],
      ['Concession transactions',number(sum(rows,'concessions'))],['Estimated beverage sales',staff.length?number(sum(staff,'beverageTransactions')):'—'],
      ['Merchandise units',number(sum(rows,'merchUnits'))],['50/50 tickets sold',members.length?number(sum(members,'raffleTickets')):'—'],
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
