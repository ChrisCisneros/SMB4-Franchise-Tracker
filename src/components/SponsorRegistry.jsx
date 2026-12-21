import React,{useState} from 'react';
import {sponsorCatalog} from '../utils/networkCulture';
import {activeSponsorships,plazaAgreement,sponsorCompany,seasonNumber} from '../utils/sponsorships';
import {plazaProfile} from '../utils/plazaProfiles';
import {formatMoney} from '../utils/leagueOperations';

export default function SponsorRegistry({data,teams}) {
  const [club,setClub]=useState('');
  const [company,setCompany]=useState('');
  const businesses=data.leagueExtras?.nmlbAutonomy?.businesses||{};
  const active=teams.flatMap(team=>activeSponsorships(data,team.id).map(deal=>({...deal,team})));
  const history=teams.flatMap(team=>(businesses[team.id]?.commercial?.contracts||[]).map(deal=>({...deal,team})));
  const activeIds=new Set(active.map(deal=>deal.id));
  const plazas=teams.map(team=>({team,original:plazaProfile(team.abbr).name,rights:plazaAgreement(data,team.id),history:businesses[team.id]?.rightsLog||[]}));
  const selected=sponsorCompany(company);
  const matches=deal=>(!club||club===deal.team.id)&&(!company||company===deal.companyId);
  const visible=active.filter(matches);
  const portfolio=history.filter(matches);
  const leaders=teams.map(team=>({team,revenue:(data.games||[]).filter(g=>g.status==='Final'&&g.homeTeamId===team.id&&g.seasonName===data.activeSeasonName).reduce((total,g)=>total+(g.operations?.revenue?.sponsorship||0),0)})).filter(row=>row.revenue>0).sort((a,b)=>b.revenue-a.revenue);
  return <section className="bp73-panel">
    <h2>Sponsors & Brands</h2>
    <div className="bp73-stats">
      <div className="bp73-stat"><small>Major agreements</small><strong>{active.filter(d=>d.tier==='major').length}</strong></div>
      <div className="bp73-stat"><small>Minor agreements</small><strong>{active.filter(d=>d.tier==='minor').length}</strong></div>
      <div className="bp73-stat"><small>Annual major contract value</small><strong>{formatMoney(active.filter(d=>d.tier==='major').reduce((sum,d)=>sum+d.value,0))}</strong></div>
      <div className="bp73-stat"><small>Recorded sponsorship revenue</small><strong>{formatMoney(leaders.reduce((sum,row)=>sum+row.revenue,0))}</strong></div>
    </div>
    <div className="bp73-filter">
      <label>Franchise <select value={club} onChange={e=>setClub(e.target.value)}><option value="">All franchises</option>{teams.map(t=><option key={t.id} value={t.id}>{t.abbr}</option>)}</select></label>
      <label>Company <select value={company} onChange={e=>setCompany(e.target.value)}><option value="">All companies</option>{['major','minor'].map(tier=><optgroup key={tier} label={tier==='major'?'Major companies':'Minor companies'}>{sponsorCatalog.filter(brand=>brand.tier===tier).sort((a,b)=>a.name.localeCompare(b.name)).map(brand=><option key={brand.id} value={brand.id}>{brand.name}</option>)}</optgroup>)}</select></label>
    </div>
    {selected&&<article className="card"><h3>{selected.name}</h3><p>{selected.category} · {selected.preferredMarket} markets · {formatMoney(selected.budget)} simulated budget</p><p>Target occupancy {selected.expectedOccupancy}% · Prestige {selected.prestige}/100 · Risk tolerance {selected.riskTolerance}/100</p></article>}
    <h3>Active agreements</h3>
    {!visible.length&&<p>New agreements appear after a tracked home game is finalized.</p>}
    {visible.map(deal=><div className="bp73-record" key={deal.id}>
      <span>{deal.team.abbr} · {sponsorCompany(deal.companyId)?.name} · {deal.placement}</span>
      <strong>{formatMoney(deal.value)}{deal.tier==='major'?' / season':''}</strong>
      <small>{deal.tier==='major'?`Through Season ${deal.expiresSeason}${deal.expiresSeason===seasonNumber(data.activeSeasonName)?' · expires this season':''}`:`${deal.season} · through home date ${deal.expiresAfter}`}{deal.renewed?' · renewed':''}</small>
    </div>)}
    <h3>Plaza naming rights</h3>
    {plazas.filter(row=>(!club||club===row.team.id)&&(!selected||row.rights?.provider===selected.name||row.history.some(a=>a.provider===selected.name))).map(({team,original,rights,history:past})=><div className="bp73-record" key={team.id}>
      <span>{team.abbr} · {original}</span>
      <strong>{rights?`${rights.provider} · ${original}`:original}</strong>
      <small>{rights?`Through Season ${rights.expires}${rights.value==null?'':` · ${formatMoney(rights.value)}`}`:'Original name'}{past.length>1?` · Previous agreements ${past.slice(0,-1).map(a=>a.provider).join(', ')}`:''}</small>
    </div>)}
    <h3>Neighborhood partners</h3>
    {teams.filter(t=>!club||club===t.id).map(t=>({team:t,business:businesses[t.id]})).filter(r=>r.business?.partner&&(!selected||selected.name===r.business.partner)).map(({team,business})=><div className="bp73-record" key={team.id}>
      <span>{team.abbr} · {business.partner}</span><strong>{formatMoney(business.grant)} per home date</strong>
      <small>{business.shops?.map(shop=>shop.name).join(' · ')}</small>
    </div>)}
    <details><summary>Contract history</summary>
      {portfolio.filter(deal=>!activeIds.has(deal.id)).map(deal=><p key={deal.id}>{deal.season} · {deal.team.abbr} · {sponsorCompany(deal.companyId)?.name} · {deal.placement} · {formatMoney(deal.value)} · {deal.status==='terminated'?'Terminated':'Expired'}</p>)}
    </details>
    <details><summary>Sponsorship revenue rankings</summary>
      {leaders.map(({team,revenue})=><div className="bp73-record" key={team.id}><span>{team.abbr}</span><strong>{formatMoney(revenue)}</strong></div>)}
    </details>
  </section>;
}
