import {useFeatureTab} from '../components/FeatureNavigation';
import AnniversaryExpansion from './AnniversaryExpansion';
import OrganizationalHonors from './OrganizationalHonors';
import {MemoryDesk,ClubMarket,ManagerRoom} from './MemoryDesk'
import LeagueCalendar from './LeagueCalendar';
import {Fans} from './SupporterCard';
import React,{useMemo,useState} from 'react';
import {getAutonomyState,appointManager} from '../utils/autonomyEngine';
import {fanBook} from '../utils/supporterLife';
import {worldFinals,franchiseOwner,rivalryRows,worldHash,leagueRivalries} from '../utils/livingWorld';
import {getTeamColorsByAbbr} from '../config/teamColors';
import {trophiesFor} from '../utils/plazaProfiles';
import {HeritageExhibits} from './LivingWorldDesk';
import {upcomingOperations} from '../utils/leagueOperations';
import './LeagueStation.css';

const money=x=>Number(x||0).toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const score=(g,teams)=>[g.awayTeamId,g.awayScore,'–',g.homeScore,g.homeTeamId].map((v,i)=>i===0||i===4?teams.find(t=>t.id===v)?.abbr||'?':v).join(' ');
const tabs=['Today','Calendars','Museum','Front offices','Markets','Supporters','Heritage','Time Machine','Rivalries','Honors','League explorer'];
const allEvents=s=>[...new Map([...s.events,...s.moves].map(e=>[e.id,e])).values()];
function Report({e,teams}){
 const t=teams.find(t=>t.id===e.teamId),h=worldHash(e.teamId);
 const byline=['Rae','Jo','Leo','Tia','Lee','Max'][h%6]+' '+['Yu','Salazar','Vega','James','Garcia','Chen','Taylor','Ali'][Math.floor(h/7)%8];
 const c=getTeamColorsByAbbr(t?.abbr);
 return <article style={{borderTop:'3px solid '+c.main}}><small>{e.teamAbbr} • {e.season} • {String(e.type||e.kind||'news').replace(/-\d+$/,'').replaceAll('-',' ')}</small><h3>{e.title}</h3><p>{e.detail}</p><small>{byline} / {t?.city||e.teamAbbr} bureau</small></article>;
}
function Wire({events,teams}){
 return <div className="ls-grid">{events.length?events.map(e=><Report key={e.id} {...{e,teams}}/>):<p>No reports yet for this selection.</p>}</div>;
}
export function DistrictNews({ctx}){
 const {data,teams}=ctx,s=useMemo(()=>getAutonomyState(data,teams),[data.games,data.leagueExtras,teams,data.activeSeasonName,data.seasonHistory]);
 const stories=allEvents(s).filter(e=>e.season===s.season&&!/game-night|restock/.test(e.type));
 const news=stories.filter((e,i)=>stories.findIndex(y=>y.teamId===e.teamId)===i).slice(0,3);
 return news.length?<section className="ls711"><small>NMLB NETWORK • AROUND THE LEAGUE • SIMULATION</small><Wire events={news} teams={teams}/><button onClick={()=>ctx.setPage('life')}>Central Station →</button></section>:null;
}
export function StoreReport({data,team}){
 const b=data.leagueExtras?.nmlbAutonomy?.businesses?.[team?.id],x=b?.shops?.[1];
 if(!x?.price||b.season!==data.activeSeasonName)return null;
 return <section className="ls711"><small>LOCAL SHOP • LAST HOME DATE</small><h2>{x.name} / {x.status}</h2><p>{x.lastOffer} • Average sale price ${x.price.toFixed(2)} • {x.stock} units left • {x.restockPending} on order</p></section>;
}
function Market({s,t,teams}){
 const b=s.businesses[t.id];
 return <><h2>{t.abbr} • {b.mood||'Opening inventory'}</h2>
 <p>{b.rights&&b.rights.provider+" Plaza through S"+b.rights.expires+" • "}Fan interest {b.appeal||50}/100</p><p>{b.homeGames} home dates • {b.partner||'Awaiting first agreement'} {b.review?'through home date '+b.review:''} • {b.renovation}</p>
 <div className="ls-grid">{b.shops.map(x=><article key={x.id}><small>{x.status} • LEVEL {x.level}</small><h3>{x.name}</h3>
 <p>{x.lastOffer||'Opening menu'} • ${x.price.toFixed(2)}</p><progress max={x.capacity} value={x.stock}/><p>{x.stock} / {x.capacity} units • {x.restockPending} inbound</p>
 <p>{x.shiftStaff} on shift • {x.reputation}/100 reputation</p><p>{x.lastAction}</p>
 <div className="ls-bars">{(x.trend||[]).map((n,i)=><i key={i} title={money(n)} style={{height:Math.max(4,Math.abs(n)*40/Math.max(1,...x.trend.map(Math.abs))),background:n<0?'#ff968a':'#79e6bb'}}/>)}</div>
 <b>{money(x.net)} operating profit</b></article>)}</div>
 {b.forecast&&<p>Local radio expects {b.forecast.busy?'at least':'under'} 80% attendance at the next home date. {b.correct||0} of {b.calls||0} prior calls correct.</p>}
 <p>Local gross {money(b.localGross)} • Net {money(b.localNet)} including grants and improvements. District estimates are separate from ballpark receipts.</p>
 <details><summary>League economic report</summary>{Object.values(s.businesses).sort((a,b)=>(b.localNet||0)-(a.localNet||0)).map(r=><p className="ls-row" key={r.teamId}>{teams.find(x=>x.id===r.teamId)?.abbr} <b>{money(r.localGross)} gross</b>{money(r.localNet)} net • {r.homeGames} dates</p>)}</details>
 <Wire teams={teams} events={s.events.filter(e=>e.teamId===t.id&&!e.type?.startsWith('manager')).slice(0,4)}/></>;
}
function Office({ctx,s,t,choose}){
 const {teams,data}=ctx,m=s.managers[t.id],x=m.current,o=franchiseOwner(data,t);
 const [name,setName]=useState(''),[message,report]=useState('');
 async function save(){
  if(!name.trim()||!ctx.controlsUnlocked||!m.manual)return;
  const extras=appointManager(data,teams,t,name);
  report('Saving…');
  if(await ctx.syncLeagueExtrasToFirebase(extras)){
    ctx.setData(p=>({...p,leagueExtras:{...p.leagueExtras,nmlbAutonomy:extras.nmlbAutonomy}}));report('Appointment saved.');setName('');
  }else report('Appointment could not be saved.');
 }
 return <><div className="ls-grid"><article><small>{m.manual?'MANUAL':x.seatStatus} • {x.style}</small><h2>{x.name}</h2><p>{x.wins}–{x.losses} this season • {x.playoffWins}–{x.playoffLosses} postseason</p><p>{x.careerWins}–{x.careerLosses} career regular season • {x.titles} titles</p><p>Hired {x.hiredSeason} • {m.manual?'Commissioner control':x.term+' seasons left'}</p></article>
 <article><small>OWNER • {o.style}</small><h2>{o.name}</h2><p>{Math.round(x.expectedPct*40)} wins expected • {x.approval}% fan approval</p><progress value={x.seatHeat} max="100"/><p>Job pressure {x.seatHeat}% • {x.expectedPct>.55?'Contending':x.expectedPct<.45?'Rebuilding':'Building toward October'}</p></article></div>
 {m.manual&&ctx.controlsUnlocked&&<div><input value={name} placeholder="New manager name" maxLength={50} onChange={e=>setName(e.target.value)}/><button disabled={!name.trim()||message==='Saving…'} onClick={save}>Appoint manager</button> {message}</div>}
 <p>{data.leagueExtras?.makingHistory?.autoManagers===false?'Automatic changes paused in Franchises.':'Automatic changes enabled outside the calendar club.'}</p>
 <h3>Pressure around the league</h3>{[...teams].sort((a,b)=>s.managers[b.id].current.seatHeat-s.managers[a.id].current.seatHeat).map(team=>{const r=s.managers[team.id];return <button key={team.id} onClick={()=>choose(team.id)}>{team.abbr} {r.manual?'Manual':r.current.seatHeat+'%'}</button>})}
 <details><summary>Manager career leaders</summary>
 {[...new Map(Object.values(s.managers).flatMap(office=>[...office.history,office.current]).sort((a,b)=>a.careerWins-b.careerWins).map(manager=>[manager.id,manager])).values()].sort((a,b)=>b.careerWins-a.careerWins).slice(0,20).map(manager=><p key={manager.id}>{manager.name} · {manager.careerWins}–{manager.careerLosses} · {manager.titles} titles</p>)}</details>
 <h3>Transactions</h3><Wire events={s.moves.slice(0,6)} teams={teams}/></>;
}
function Heritage({t,s,data,teams,finals}){
 const b=s.businesses[t.id],champions=trophiesFor(data,t).filter(x=>x.gold);
 const games=finals.filter(g=>g.homeTeamId===t.id||g.awayTeamId===t.id);
 const timeline=[...(data.seasonHistory||[])].map(a=>({a,row:a.teams?.find(v=>v.id===t.id)})).filter(x=>x.row);
 const momentsByClub=(data.leagueExtras?.makingHistory?.events||[]).filter(e=>e.teamId===t.id);
 const moments=games.filter(g=>g.walkoff||g.seriesClinched||g.historyMilestones?.length);
 const retired=(data.leagueExtras?.retiredNumbers||[]).filter(x=>x.teamAbbr?.toUpperCase()===t.abbr);
 return <><h2>{t.city} • Franchise gallery</h2>
 <div className="ls-grid"><article><small>RING CASE</small><h2>{champions.length} championships</h2>{champions.map((x,i)=><p key={i}>💍 {x.season}</p>)}<p>{b.section||'Awaiting a signature home moment'}</p></article>
 <article><small>RETIRED NUMBERS</small>{retired.map((r,i)=><h3 key={i}>{r.title} • {r.name}</h3>)}{!retired.length&&<p>No numbers retired yet.</p>}</article>
 <article><small>DUGOUT HISTORY</small><h3>{s.managers[t.id].current.name}</h3>{s.managers[t.id].history.map((x,i)=><p key={i}>{x.name} • {x.departedSeason}</p>)}</article></div>
 <HeritageExhibits team={t} data={data}/>
 <h3>Franchise timeline</h3>{timeline.map(({a,row},i)=><details key={a.id||i}><summary>{a.name||a.seasonName} • {row.wins}–{row.losses} {a.championTeamId===t.id?'🏆':''}</summary>
 {(a.awards||[]).filter(v=>v.teamId===t.id||v.teamAbbr===t.abbr).map((v,j)=><p key={j}>{v.award} • {v.winner}</p>)}
 <p>{row.runsScored||0} runs • {row.runsAllowed||0} allowed</p>
 {momentsByClub.filter(e=>e.season===a.seasonName).slice(0,10).map(e=><p key={e.id}>{e.label} • {e.detail}</p>)}</details>)}
 <h3>Uniform archive</h3><div className="ls-grid">{[...new Map(games.flatMap(g=>{const look=g.homeTeamId===t.id?g.homeLook:g.awayLook;return look?[[g.seasonName+look.mode+look.index,{look,g}]]:[]})).values()].slice(0,12).map(({look,g})=>{const c=getTeamColorsByAbbr(t.abbr,look.mode,look.index);return <article key={g.id}><b className="ls-jersey" style={{'--club':c.main,'--ink':c.text}}>{t.abbr}</b><small>{g.seasonName}</small><h3>{look.mode} {Number(look.index||0)+1}</h3><p>{score(g,teams)}</p></article>})}</div>{!games.some(g=>g.homeTeamId===t.id?g.homeLook:g.awayLook)&&<p>No recorded uniforms yet.</p>}
 <h3>Ticket archive</h3><div className="ls-grid">{moments.slice(0,9).map(g=><article className="ls-ticket" key={g.id}><small>{g.seasonName} • {g.operations?.plan?.parkName}</small><h2>{score(g,teams)}</h2>{g.walkoff?'Walk-off':g.seriesClinched?'Series clincher':g.historyMilestones?.[0]?.label}<p>{g.promotion?.name}</p></article>)}</div>
 <h3>Rivalry watch</h3>{rivalryRows(games,t.id).slice(0,5).map(r=><p className="ls-row" key={r.id}>{teams.find(x=>x.id===r.id)?.abbr} • {r.games} meetings • {r.close} close • {r.playoffs} postseason</p>)}</>;
}
function Archive({data,teams}){
 const [i,set]=useState(0),a=data.seasonHistory?.[i];
 if(!a)return <p>Archive a season to open its yearbook.</p>;
 return <><select value={i} onChange={e=>set(+e.target.value)}>{data.seasonHistory.map((v,j)=><option key={j} value={j}>{v.name||v.seasonName}</option>)}</select>
 <h2>{a.name} • {a.championAbbr||'—'} champions</h2>
 <div className="ls-grid"><article><small>FINAL STANDINGS • WINS</small>{[...(a.teams||[])].sort((x,y)=>y.wins-x.wins).map(x=><p className="ls-row" key={x.id}>{x.abbr} <b>{x.wins}–{x.losses}</b></p>)}</article>
 <article><small>AWARDS NIGHT</small>{[...(a.awards||[]),...(a.postseasonAwards||[]),...(a.organizationalAwards||[])].map((x,j)=><p key={j}>{x.award||x.category} • {x.winner}</p>)}
 <h3>Headlines</h3>{(a.leagueWorld?.events||[]).slice(0,8).map(x=><p key={x.id}>{x.title}</p>)}
 {(a.leagueWorld?.archiveEvents||[]).filter(e=>/manager|commercial|rights|construction/.test(e.type)).slice(0,8).map(e=><p key={e.id}>{e.title}</p>)}
 {(data.leagueExtras?.makingHistory?.events||[]).filter(e=>e.season===a.seasonName).slice(0,6).map(e=><p key={e.id}>{e.label} • {e.teamAbbr}</p>)}</article>
 <article><small>RESULTS</small><div className="ls-scroll">{(a.games||[]).filter(g=>g.status==='Final').sort((x,y)=>Number(y.gameType==='playoff')-Number(x.gameType==='playoff')).map((g,j)=><p key={j}>{score(g,a.teams||teams)} {g.walkoff?'• Walk-off':''}</p>)}</div></article></div>
 {a.leagueWorld&&<details><summary>Season economy</summary>{Object.values(a.leagueWorld.businesses||{}).map(b=><p key={b.teamId}>{teams.find(t=>t.id===b.teamId)?.abbr} • {money(b.localNet)} net</p>)}</details>}</>;
}
function CommunityStage({rows,season}){
 const [index,set]=useState(-1),[playing,play]=useState(false)
 const ready=rows.filter(r=>r[1])
 React.useEffect(()=>{
 if(!playing)return
 const timer=setTimeout(()=>{if(index+1<ready.length)set(index+1);else play(false)},9000)
 return ()=>clearTimeout(timer)
 },[index,playing,ready.length])
 if(!ready.length)return null
 const active=ready[index]
 return <div className="lc-stage"><small>✦ NMLB • {season} • Community showcase ✦</small>
 {active?<><h3>{active[0]}</h3><h2 key={index}>{active[1]}</h2><p>{index+1} of {ready.length} · Current leaders</p></>:<h2>Convention Center</h2>}
 <button onClick={()=>{if(!active||index===ready.length-1&&!playing)set(0);play(!playing)}}>{playing?'Pause':!active?'Start ceremony':index===ready.length-1?'Replay':'Resume'}</button>
 <button disabled={index<1} onClick={()=>set(index-1)}>Previous</button><button disabled={index>=ready.length-1} onClick={()=>set(index+1)}>Next</button></div>
}
function Honors({s,teams,data}){
 const entries=teams.map(t=>({t,x:s.managers[t.id].current,b:s.businesses[t.id]}));
 const top=(list,f)=>[...list].sort((a,b)=>f(b)-f(a))[0];
 const manager=top(entries.filter(r=>r.x.regularGames>=10),r=>r.x.wins/r.x.regularGames-r.x.expectedPct);
 const shops=entries.flatMap(r=>r.b.shops.map(x=>({...x,t:r.t})));
 const shop=top(shops.filter(x=>x.unitsSold),x=>x.net);
 const food=top(shops.filter(x=>x.unitsSold&&x.kind==='concessions'),x=>x.reputation);
 const games=(data.games||[]).filter(g=>g.seasonName===s.season&&g.status==='Final');
 const crowd=top(games.filter(g=>g.operations),g=>g.operations.attendance);
 const gift=top(games.filter(g=>g.operations?.giveaways),g=>g.operations.giveaways);
 const classic=top(games,g=>(g.walkoff?5:0)+(g.inningsKnown?Math.max(0,g.inning-9):0)+(g.seriesClinched?4:0)-Math.abs(g.homeScore-g.awayScore));
 const matchups=new Map();
 for(const g of games){const pair=teams.filter(t=>[g.homeTeamId,g.awayTeamId].includes(t.id)).map(t=>t.abbr).sort().join(' / ');matchups.set(pair,(matchups.get(pair)||0)+1+(g.gameType==='playoff'?4:0)+(Math.abs(g.homeScore-g.awayScore)<3?2:0));}
 const rival=top([...matchups],r=>r[1]);
 const contenders=entries.filter(r=>r.b.homeGames).map(r=>{const book=fanBook(data,r.t,s);return top(Array.from({length:200},(_,i)=>{const f=book(i);return {name:f.name+' • '+r.t.abbr,club:f.club,count:f.visits.filter(v=>v.g.seasonName===s.season).length}}),v=>v.count)});
 const fan=top(contenders,v=>v.count);
 const rows=[['Manager • above expectations',manager?.x.name],['Business • profit',shop?.name],['Concession • reputation',food?.name],['Crowd • attendance',crowd?.operations?.plan?.parkName],['Giveaway • distribution',gift?.operations?.plan?.promoName],['Broadcast • drama',classic&&score(classic,teams)],['Rivalry • intensity',rival?.[0]],['Supporter • visits',fan?.name],['Supporter club • leading member',contenders.find(f=>f.count===fan?.count&&f.club!=='Independent')?.club]];
 return <><h2>Convention Center • Community honors</h2><p>Simulated leaders for {s.season}. Official awards remain with the commissioner.</p><CommunityStage rows={rows} season={s.season}/><div className="ls-grid">{rows.map(([k,v])=><article key={k}><small>{k}</small><h3>{v||'Race forming'}</h3></article>)}</div></>;
}
function RivalryCenter({data,teams,t}){
 const [scope,setScope]=useState('all'),[clubOnly,setClubOnly]=useState(false);
 const rows=useMemo(()=>leagueRivalries(data,teams,scope),[data.games,data.seasonHistory,data.activeSeasonName,teams,scope]);
 const visible=clubOnly?rows.filter(r=>r.team.id===t.id||r.opponent.id===t.id):rows;
 return <><h2>Rivalry Center</h2><p>Live standings of competitive relationships, calculated from recorded finals. Close games, extra innings, verified walk-offs and postseason meetings add intensity.</p><label>Season <select value={scope} onChange={e=>setScope(e.target.value)}><option value="all">All seasons</option>{[...new Set([data.activeSeasonName,...(data.seasonHistory||[]).map(a=>a.seasonName||a.name)].filter(Boolean))].map(season=><option key={season}>{season}</option>)}</select></label> <label><input type="checkbox" checked={clubOnly} onChange={e=>setClubOnly(e.target.checked)}/> Only {t.abbr} matchups</label><div className="ls-grid">{visible.map(r=><article key={r.team.id+':'+r.id}><small>{r.games} meetings · {r.heat>=80?'Heated':r.heat>=40?'Established':r.games>=2?'Developing':'First chapter'}</small><h3>{r.team.abbr} vs {r.opponent.abbr}</h3><strong>{r.heat}/100 intensity</strong><progress value={r.heat} max={100}/><p>{r.oneRun} one-run · {r.close} within two runs · {r.extras} extra innings · {r.walkoffs} verified walk-offs · {r.playoffs} postseason · {r.championships} championship games</p><small>{r.points} lifetime evidence points in selected scope</small></article>)}</div>{!visible.length&&<p>No recorded matchups for this selection.</p>}</>;
}
export default function LeagueStation({ctx}){
 const {data,teams}=ctx,[tab,set]=useFeatureTab(ctx,'life','Today'),[club,choose]=useState(''),[filter,show]=useState('All');
 const t=teams.find(v=>v.id===club)||teams.find(v=>v.abbr===(data.leagueExtras?.calendarAnchorTeamAbbr||'SF'))||teams[0];
 const s=useMemo(()=>getAutonomyState(data,teams),[data.games,data.leagueExtras,data.activeSeasonName,data.seasonHistory,teams]);
 const finals=useMemo(()=>worldFinals(data),[data.games,data.seasonHistory]);
 if(!t)return null;
 const feed=allEvents(s).filter(e=>e.season===s.season&&(filter==='All'||filter==='My club'&&e.teamId===t.id||filter==='Management'&&/manager|pressure|recovery/.test(e.type)||filter==='Markets'&&!/manager|pressure|recovery|game-night/.test(e.type)));
 const colors=getTeamColorsByAbbr(t.abbr);
 return <section className="ls711" style={{'--club':colors.main,'--ink':colors.text}}>
 <header><div><small>NMLB • {s.season} / SIMULATION</small><h1>Central Station</h1></div>
 <select aria-label="Club" value={t.id} onChange={e=>choose(e.target.value)}>{teams.map(v=><option key={v.id} value={v.id}>{v.abbr} · {v.city} {v.name}</option>)}</select></header>
 <nav>{tabs.map(a=><button key={a} aria-pressed={tab===a} onClick={()=>set(a)}>{a}</button>)}</nav>
 {tab==='Today'&&<><div className="ls-grid"><article><small>IN THE DUGOUT • {t.abbr}</small><h2>{s.managers[t.id].current.name}</h2><button onClick={()=>set('Front offices')}>Open front office →</button></article>
 <article><small>NEIGHBORHOOD • {t.abbr}</small><h2>{money(s.businesses[t.id].localNet)} net</h2><button onClick={()=>set('Markets')}>Visit shops →</button></article>
 <article><small>NEXT FIVE LEAGUE DAYS</small>{upcomingOperations(data,teams).slice(0,3).map((p,i)=><p key={i}>{p.day} • {teams.find(v=>v.id===p.awayId)?.abbr} → {p.parkName} {p.promoName}</p>)}<button onClick={()=>ctx.setPage('calendar')}>Calendar →</button></article></div>
 <details><summary>Where the league is traveling</summary><div className="ls-grid">{teams.map(v=>{
 const run=finals.filter(g=>g.seasonName===s.season&&[g.homeTeamId,g.awayTeamId].includes(v.id)).slice(0,5);
 if(!run.length)return null;
 const away=run[0].homeTeamId!==v.id;
 const change=run.findIndex(g=>(g.homeTeamId!==v.id)!==away);
 return <article key={v.id}><small>{v.abbr} • {away?'Road trip':'Homestand'} • {change<0?run.length:change}{change<0&&run.length===5?'+':''}</small><p>{run.slice().reverse().map(g=>teams.find(z=>z.id===g.homeTeamId)?.abbr).join(' → ')}</p></article>;
 })}</div></details>
 <details><summary>Follow {t.abbr} coverage</summary><Wire teams={teams} events={allEvents(s).filter(e=>e.teamId===t.id&&e.season===s.season&&!/game-night|restock/.test(e.type)).slice(0,6)}/></details>
 <h3>League wire</h3>{['All','My club','Markets','Management'].map(k=><button key={k} aria-pressed={filter===k} onClick={()=>show(k)}>{k==='My club'?t.abbr:k}</button>)}<Wire events={feed.slice(0,9)} teams={teams}/></>}
 {tab==='Calendars'&&<LeagueCalendar {...{ctx,t,choose}}/>}
 {tab==='Museum'&&<MemoryDesk ctx={ctx} fixed={t}/>}
 {tab==='Markets'&&<ClubMarket ctx={ctx} fixed={t}/>}
 {tab==='Front offices'&&<ManagerRoom {...{s,t,data}}/>}
 {tab==='Front offices'&&<Office key={t.id} {...{ctx,s,t,choose}}/>}
 {tab==='Markets'&&<Market {...{s,t,teams}}/>}
 {tab==='Supporters'&&<Fans key={t.id} {...{data,t,teams,s}}/>}
 {tab==='Heritage'&&<Heritage {...{t,s,data,teams,finals}}/>}
 {tab==='Time Machine'&&<Archive {...{data,teams}}/>}
 {tab==='Rivalries'&&<RivalryCenter {...{data,teams,t}}/>}
 {tab==='League explorer'&&<AnniversaryExpansion ctx={ctx} club={t.id}/>}
 {tab==='Honors'&&<><OrganizationalHonors ctx={ctx}/><Honors {...{s,teams,data}}/></>}
 </section>;
}
