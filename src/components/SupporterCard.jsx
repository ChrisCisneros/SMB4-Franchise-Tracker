import React,{useState,useMemo} from 'react';
import {fanIdentity as bookIdentity} from '../utils/livingWorld';
import {fanBook} from '../utils/supporterLife';
import {getAutonomyState} from '../utils/autonomyEngine';
import './LeagueStation.css';
const money=x=>Number(x||0).toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const score=(g,teams)=>[g.awayTeamId,g.awayScore,'–',g.homeScore,g.homeTeamId].map((v,i)=>i===0||i===4?teams.find(t=>t.id===v)?.abbr||'?':v).join(' ');
export function Fans({data,t,teams,s,index=0}){
 const [i,set]=useState(index);
 const book=useMemo(()=>fanBook(data,t,s),[data,t,s]);
 const f=book(i);
 return <><label>Follow a supporter <select value={i} onChange={e=>set(+e.target.value)}>{Array.from({length:200},(_,j)=><option key={j} value={j}>{j+1} · {bookIdentity(t.id,j).name}</option>)}</select></label>
 <div className="ls-grid"><article><b className="ls-jersey">{f.number}</b><small>{f.level} • SINCE S{f.sinceSeason}</small><h2>{f.name}</h2><p>{f.age} • {f.occupation} • {f.town} • {f.role}</p>{f.successor&&<p>Passed the family seat to {f.successor}</p>}<p>{f.club} • {f.followers} followers</p><p>{f.group}{f.companion?' with '+f.companion:''}{f.player?' • Favorite player '+f.player:''}</p></article>
 <article><small>PERSONAL SCORECARD</small><h2>{f.visits.length} visits</h2><p>{f.wins} wins witnessed • {f.parks.length} parks</p><p>{f.parks.map(id=>teams.find(x=>x.id===id)?.abbr).join(' / ')}</p><p>{money(f.wallet)} left after last visit • {money(f.spent)} spent</p></article>
 <article><small>LOCKER • #{f.number}</small><h3>{f.items.at(-1)||'Street clothes'}</h3><p>{f.items.join(' • ')}</p><p>{f.gifts.length} giveaways • {f.gifts.slice(-5).join(', ')}</p></article></div>
 <h3>Personal scrapbook</h3>{[...new Set([...f.visits.slice(-3),...f.stories])].sort((a,b)=>f.visits.indexOf(b)-f.visits.indexOf(a)).slice(0,10).map(v=><p className="ls-row" key={v.g.id}>{v.g.seasonName} • {score(v.g,teams)} <b>{v.label}</b> {v.purchases.join(' + ')} {v.cost>0&&money(v.cost)}</p>)}<small>Modeled visits and purchases from game history. Purchases use available shop reports and are included in the simulated crowd.</small></>;
}

export function SupporterCard({data,team,teams,index}){
 const s=useMemo(()=>getAutonomyState(data,teams),[data,teams]);
 return <div className="ls711"><Fans key={team.id+':'+index} data={data} t={team} teams={teams} s={s} index={index}/></div>;
}
