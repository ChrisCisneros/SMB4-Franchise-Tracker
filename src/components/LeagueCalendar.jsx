import {calendarColors} from './calendarColors'
import SeasonCalendar from './SeasonCalendar'
import {holidays} from '../utils/leagueDates'
import React,{useMemo,useState} from 'react'
import {makeLeaguePlan,dayLabel,scheduleSettings,includesClub} from '../utils/leagueSchedule'
import {buildBallparkProfile} from '../utils/ballparkLifeUtils'
import {emptyDailyRow} from '../utils/gameState'
import './LeagueCalendar.css'

function usePlan({data,teams}){
 return useMemo(()=>makeLeaguePlan(data,teams),[data.games,data.activeSeasonName,data.seasonHistory,data.leagueExtras,teams])
}
const code=(p,id)=>p.by.get(id)?.t.abbr||'?'
const title=(p,g)=>code(p,g.a)+' @ '+code(p,g.h)
const opponent=(g,id)=>g.a===id?g.h:g.a
const pending=p=>p.games.filter(g=>!g.f&&g.kind!=="Projected"&&g.d>=p.today)
function Preview({p,g,data}){
 if(g.kind==='Projected')return <article><h3>TBD</h3><p>Opponent and start time pending.</p></article>
 const h=p.by.get(g.h).t,a=p.by.get(g.a).t
 const capacity=buildBallparkProfile(data,h)?.capacity||35000
 const sold=Math.round(capacity*g.demand/100)
 const datesAway=Math.max(0,g.d-p.today)
 const advance=Math.min(capacity,Math.round(sold*(.49+.51*Math.exp(-datesAway/5))*(g.demand>=97?1.09:1)))
 const prior=[...p.games,...p.undated].filter(x=>x.f&&includesClub(x,h.id)&&includesClub(x,a.id))
 const hw=prior.filter(x=>x.h===h.id?+x.f.homeScore>+x.f.awayScore:+x.f.awayScore>+x.f.homeScore).length
 const trip=g.awayTrip
 const unknownTrip=p.by.get(g.a).dates.slice(0,g.d).flat().at(-1)?.kind==="Projected"
 const store=data.leagueExtras?.nmlbAutonomy?.businesses?.[g.h]?.shops?.[1]
 const series=p.games.filter(x=>x.kind!=="Projected"&&x.h===g.h&&x.a===g.a&&x.d>=g.d&&x.d<=g.d+3&&!x.f)
 const gamesBack=Math.abs((h.wins||0)-(a.wins||0)-(h.losses||0)+(a.losses||0))/2
 const runIn=Number(h.wins)+Number(h.losses)>=27
 const division=h.division&&a.division===h.division&&a.league===h.league
 return <article>
 <small>{dayLabel(g.d)} · {g.time} · {g.kind}</small>
 <h3>{g.position?'#'+g.position+' · ':''}{title(p,g)} {g.f&&' • '+g.f.awayScore+'–'+g.f.homeScore}</h3>
 {g.national&&<strong>⭐ NMLB Game of the Week </strong>}
 {g.farewell&&<p>Last home date · Fan salute</p>}
 {g.stakes?.map(line=><p key={line}>{line}</p>)}
 {!!g.stakes?.length&&<small>Based on current standings. Earlier results can change the scenario.</small>}
 {g.estimated&&<small>Estimated date · </small>}{g.promo&&<strong>★ {g.promo}</strong>}
 {!g.f&&<>
 <p>{a.abbr} {a.wins}–{a.losses} · {h.abbr} {h.wins}–{h.losses} · {prior.length?h.abbr+' head-to-head '+hw+'–'+(prior.length-hw):'First meeting on file'}</p>
 <small>Simulated presale · {advance===capacity?'SOLD OUT':advance>capacity*.9?'Limited availability':advance.toLocaleString()+' sold'} · {g.forecast}</small>
 <p>{g.heat>=10?'Rivalry watch • ':division?'Division matchup • ':''}{series.length>1?series.length+' meetings in four days. ':''}{h.abbr} win estimate {g.odds}%. {division&&gamesBack<=3&&Number(a.wins)+Number(a.losses)>=10?(gamesBack===0?'Tied in the division. ':gamesBack+' GB in the division matchup. ')+(runIn?'A head-to-head win swings the race by a full game.':''):''}</p>
 <p>{unknownTrip?'Travel pending':trip.travel?trip.from+' → '+h.abbr:'Already in town'} · {trip.rest} days off · {a.abbr} fatigue {trip.load}/100</p>
 <small>Projected crowd • {sold.toLocaleString()} / {capacity.toLocaleString()}</small>
 <progress value={g.demand} max="100"/>
 <p>{store?.name||h.abbr+' club store'} • {store?.closed>1?'Renovations underway':g.demand>=80?'Extra staff requested':store&&store.stock<sold*.034?'Reorder ahead of first pitch':'Regular shift planned'}</p></>}
 </article>
}
function Release({p}){
 const complete=p.master.length===600&&p.clubs.every(c=>c.list.length===40&&!c.list.some(g=>g.kind==='Projected'))
 return <div className="release23"><small>NMLB • {complete?'FULL SCHEDULE RELEASED':'SCHEDULE UPDATE'}</small>
 <strong>{p.master.length} / 600 matchups confirmed</strong>
 {p.release?.added>0&&<span>Latest release · {p.release.added} new matchups in #{p.release.start}–{p.release.end}</span>}
 <progress max="600" value={p.master.length}/>
 {!complete&&<span>More dates to come. TBD slots may move.</span>}</div>
}
export function ScheduleColumn({ctx}){
 const p=usePlan(ctx)
 const lead=pending(p).filter(g=>g.d<p.today+7).sort((a,b)=>b.rank-a.rank)[0]
 if(ctx.offseason||ctx.data.leagueExtras?.seasonPhase==='postseason')return null
 const h=lead&&p.by.get(lead.h).t,a=lead&&p.by.get(lead.a).t
 const last=lead&&p.master.filter(g=>g.f&&includesClub(g,h.id)&&includesClub(g,a.id)).at(-1)
 return <aside className="race23"><small>THE WEEK AHEAD • NMLB</small>
 {lead&&<><h3>{title(p,lead)} · {dayLabel(lead.d)}</h3>
 <p>{lead.stakes[0]|| (lead.heat>=10?'The rivals meet again. ':holidays[lead.d]||'On the schedule this week. ')} {a.abbr} ({a.wins}–{a.losses}) visits {h.abbr} ({h.wins}–{h.losses}). {last&&<>Their last meeting ended {code(p,last.a)} {last.f.awayScore}, {code(p,last.h)} {last.f.homeScore}.</>} {lead.promo&&<>Fans at the park get {lead.promo}.</>}</p></>}
 {p.today<=12&&<p>From the Commissioner • “On M1 D13 we celebrate the founding of the NMLB. Wear purple and gold and stay for the fireworks!”</p>}
 <Release p={p}/></aside>
}
export function NetworkWatch({ctx}){
 const p=usePlan(ctx),seen=new Set()
 const watch=pending(p).filter(g=>g.d<p.today+7).sort((a,b)=>b.rank-a.rank||b.demand-a.demand).filter(g=>{
 const key=[g.a,g.h].sort().join('/')
 if(seen.has(key))return false
 seen.add(key);return true
 }).slice(0,3)
 if(ctx.offseason||ctx.data.leagueExtras?.seasonPhase==='postseason')return null
 return <section className="ls711"><small>NMLB NETWORK • NEXT SEVEN DAYS / SIMULATION</small><Release p={p}/><h2>{watch.length?"Series to watch":"Awaiting the next slate"}</h2><div className="ls-grid">{watch.map(g=><Preview key={g.a+':'+g.h} {...{g,p,data:ctx.data}}/>)}</div></section>
}
function Overrides({ctx,p,t,d}){
 const {data,teams}=ctx,options=teams.filter(x=>x.id!==p.anchor&&x.id!==t.id)
 const [opp,setOpp]=useState(options[0]?.id),[road,flip]=useState(false),[promo,theme]=useState(''),[time,clock]=useState('19:05'),[msg,report]=useState('')
 const [count,length]=useState(1)
 async function save(pins){
  if(!ctx.controlsUnlocked||msg==='Saving…')return
  const leaguePlan={...scheduleSettings(data),pins}
  const extras={...data.leagueExtras,leaguePlan}
  report('Saving…')
  try{
   if(!await ctx.syncLeagueExtrasToFirebase(extras))throw Error()
   ctx.setData(old=>({...old,leagueExtras:{...old.leagueExtras,leaguePlan}}))
   report('Reservations saved.')
  }catch{report('Could not save. Check connection.')}
 }
 function lock(){
  const a=road?t.id:opp,h=road?opp:t.id
  const pins=[...p.pins]
  for(let i=0;i<count;i++){
   const slot=d+i
   if(p.exclusive.has(slot))return report("Reserved for the championship ceremony.")
   if(slot>=56||slot<p.today||!opp||!time)return report('Choose future dates, a club and a time.')
   for(const id of [a,h]){
    const fixed=p.by.get(id).dates[slot].filter(g=>g.kind!=='Projected')
    if(fixed.length>=2||fixed.some(g=>g.a!==a||g.h!==h||g.f||g.time===time)||p.by.get(id).list.filter(g=>g.kind!=='Projected').length+count>40)return report('Conflict on '+dayLabel(slot)+'. Master games, finals and reservations are protected.')
   }
   pins.push({a,h,id:crypto.randomUUID(),d:slot,time,promo:i?'':promo.trim()})
  }
  save(pins)
 }
 return <details><summary>Reserve a matchup or series · {p.pins.length} overrides</summary>
 {ctx.controlsUnlocked&&t.id!==p.anchor?<div className="lc-tools">
 <b>{dayLabel(d)} · {t.abbr}</b>
 <select aria-label="Location" value={road?'road':'home'} onChange={e=>flip(e.target.value==='road')}><option value="home">vs</option><option value="road">@</option></select>
 <select aria-label="Opponent" value={opp} onChange={e=>setOpp(e.target.value)}>{options.map(x=><option key={x.id} value={x.id}>{x.abbr}</option>)}</select>
 <select aria-label="Series length" value={count} onChange={e=>length(+e.target.value)}>{[1,2,3,4].map(n=><option key={n} value={n}>{n} day{n>1?'s':''}</option>)}</select>
 <input type="time" aria-label="First pitch" value={time} onChange={e=>clock(e.target.value)}/>
 <input aria-label="Promotion" maxLength={60} placeholder="Opener theme or giveaway" value={promo} onChange={e=>theme(e.target.value)}/>
 <button disabled={msg==='Saving…'} onClick={lock}>Reserve</button></div>:<p>Unlock controls and select a non-master club to reserve dates.</p>}
 <p role="status">{msg}</p>
 {p.pins.map(g=><div className="ls-row" key={g.id}>{dayLabel(g.d)} • {title(p,g)} • {g.time} {g.promo}{ctx.controlsUnlocked&&<button onClick={()=>save(p.pins.filter(x=>x.id!==g.id))}>Release</button>}</div>)}
 </details>
}
export default function LeagueCalendar({ctx,t,choose,readOnly=false,onSelectGame}){
 const [compact,setCompact]=useState(false)
 const p=usePlan(ctx),[selected,select]=useState(null),d=selected??p.today,c=p.by.get(t.id)
 const upcoming=c.list.filter(g=>!g.f&&g.kind!=="Projected"&&g.d>=p.today).sort((a,b)=>a.d-b.d)
 const strength=upcoming.map(g=>p.by.get(opponent(g,t.id)).t).filter(v=>v.wins||v.losses)
 const pct=strength.length?Math.round(100*strength.reduce((n,v)=>n+Number(v.wins)/(Number(v.wins)+Number(v.losses)),0)/strength.length)+'%':'—'
 const maxWins=Number(t.wins||0)+Math.max(0,40-Number(t.wins||0)-Number(t.losses||0))
 const leader=Math.max(0,...ctx.teams.filter(x=>x.division===t.division&&x.league===t.league).map(x=>Number(x.wins||0)))
 const undated=c.list.filter(g=>g.d<0)
 const day=c.dates[d]
 return <section className="lc712">
 <Release p={p}/>
 <div className="lc-tools"><label>Club calendar <select value={t.id} onChange={e=>{choose(e.target.value);select(null)}}>{p.clubs.map(x=><option key={x.id} value={x.id}>{x.t.abbr} · {x.t.name}</option>)}</select></label>
 <button onClick={()=>setCompact(!compact)}>{compact?"Classic calendar":"Compact calendar"}</button><button onClick={()=>select(null)}>Today</button><button onClick={()=>window.print()}>Print season</button></div>
 <div className="season23" style={calendarColors(t.abbr)}><h2>{t.abbr} · {ctx.data.activeSeasonName} · {c.home} home / {c.away} away</h2>
 <p>{upcoming.length} confirmed upcoming · Opponent win rate {pct} · {c.list.filter(g=>g.h===t.id&&g.promo).length} home promotions including tentative dates</p>
 <small>@ Road · ★ Promotion · ⭐ National · 🔥 Rivalry · 🟢 Clinch · 🔴 Elimination · 🟡 Race</small>
 {p.races.get(t.id)&&Number(t.wins)+Number(t.losses)>=20&&<p>{p.races.get(t.id).out?'Eliminated':p.races.get(t.id).division?'Division secured':(p.races.get(t.id).berth?'Playoff place secured · ':'')+(leader>maxWins?'Division out of reach':'Division magic number '+p.races.get(t.id).magic)}</p>}
 {compact?[0,1].map(m=><React.Fragment key={m}><h3>Month {m+1} · {m?'Second':'First'} half</h3>
 <div className="lc-grid">{['M','T','W','T','F','S','S'].map((s,i)=><small key={i}>{s}</small>)}
 {c.dates.map((row,i)=>m===Math.floor(i/28)&&<button key={i} className={[(holidays[i]?'special23':''),row[0]&&row[0].kind!=='Projected'?(row[0].h===t.id?'is-home':'is-away'):''].join(' ')} aria-pressed={d===i} onClick={()=>select(i)}>
 <small>{i%28+1}{i===p.today?' ●':''}{i===12?' ◆':''}</small>
 {row.map((g,j)=>g.kind==='Projected'?<span key={j} className="guess">TBD</span>:<span key={j} title={g.promo}>{g.a===t.id?'@':''}{code(p,opponent(g,t.id))}{g.promo?'★':''}
 {g.f?<b>{g.f.awayScore}–{g.f.homeScore}</b>:<small>{g.time} {g.stakes?.[0]?.split(' ')[0]||(g.national?'⭐':g.heat>=10?'🔥':'')}</small>}</span>)}
 {!row.length&&<i>{i<p.today?'—':'Off'}</i>}</button>)}</div></React.Fragment>):<SeasonCalendar data={ctx.data} teams={ctx.teams} plan={p} club={t} selectedSlotIndex={d} onSelectSlot={select} onSelectGame={onSelectGame}/>}
 <small>◆ M1 D13 · NMLB Founders’ Day · All scores away–home</small></div>
 <h3>{holidays[d]|| (p.exclusive.has(d)?'Championship ceremony':'')}</h3>
 <h3>{dayLabel(d)} · {p.slots[d].weekday} {p.slots[d].dateLabel}</h3>
 <div className="ls-grid">{day.map((g,i)=><Preview key={i} {...{g,p,data:ctx.data}}/>)}{!day.length&&<p>No dated game for {t.abbr}.</p>}</div>
 <details><summary>League slate · {p.games.filter(g=>g.d===d&&g.kind!=="Projected").length} confirmed games</summary>{p.games.filter(g=>g.d===d&&g.kind!=="Projected").map((g,i)=><div key={i} className="ls-row"><button onClick={()=>choose(g.a)}>{code(p,g.a)}</button> @ <button onClick={()=>choose(g.h)}>{code(p,g.h)}</button>{g.f?g.f.awayScore+'–'+g.f.homeScore:g.time} · {g.kind} {g.promo}</div>)}</details>
 <details className="promo713"><summary>Promotions · {t.abbr} home dates</summary><h3>{t.abbr} · {ctx.data.activeSeasonName} promotions</h3><button onClick={()=>{document.body.classList.add("printPromo713");try{window.print()}finally{document.body.classList.remove("printPromo713")}}}>Print promotion guide</button>{c.dates.flat().filter(g=>g.h===t.id&&g.promo).map((g,i)=><p key={i}>{dayLabel(g.d)} · {g.kind==='Projected'?'TBD · tentative':code(p,g.a)} · {g.promo}{g.f?.operations?.attendance?' · '+Number(g.f.operations.attendance).toLocaleString()+' attended':''}</p>)}</details>
 {!readOnly&&<Overrides key={t.id} {...{p,ctx,t,d}}/>}
 {undated.length>0&&<details><summary>{undated.length} older finals without league dates · included in totals</summary>{undated.map((g,i)=><p key={i}>{title(p,g)} {g.f.awayScore}–{g.f.homeScore}</p>)}</details>}
 {!readOnly&&<details><summary>{p.issues.length?'Check schedule · '+p.issues.length:'Balanced schedule · 20 home and 20 away per club'}</summary>{p.issues.map((s,i)=><p key={i}>{s}</p>)}<p>Projections use recorded regular season finals. Fatigue estimates use rest and travel zones. They never change your scores.</p></details>}
 </section>
}
export function DailySlate({ctx}){
 const {data,setData}=ctx,p=usePlan(ctx),d=data.dailyLeagueSeason===data.activeSeasonName&&Number.isInteger(data.dailyLeagueSlot)&&data.dailyLeagueSlot>=0&&data.dailyLeagueSlot<56?data.dailyLeagueSlot:p.today
 const slatePlan=useMemo(()=>d<p.today?makeLeaguePlan(data,ctx.teams,true,d):p,[p,d])
 const slate=slatePlan.games.filter(g=>g.d===d&&!g.f&&g.kind!=="Projected"&&!includesClub(g,p.anchor))
 const boundary=p.master.findIndex(g=>g.num&&!g.f)
 const ordered=p.master.slice(0,boundary<0?p.master.length:boundary).filter(g=>!g.f&&!g.num)
 const occupied=data.dailyResultsRows.some(r=>!r.applied&&(r.awayTeamId||r.homeTeamId||r.awayScore!==''||r.homeScore!==''||r.note||r.inningsKnown||r.walkoff))
 function change(day,fill,batch=slate){
  setData(prev=>({...prev,dailyLeagueSlot:day,dailyLeagueSeason:data.activeSeasonName,...(fill?{dailyResultsRows:[...batch.map(g=>({...emptyDailyRow(),awayTeamId:g.a,homeTeamId:g.h,fixture:{position:g.position,ordered:batch===ordered,masterKey:g.masterKey||'',a:g.a,h:g.h,d:g.d,promo:g.promo||'',time:g.time||''}})),...Array.from({length:3},emptyDailyRow)]}:{})}))
 }
 return <section className="ls711"><small>Daily Results • Confirmed matchups only</small>
 <div className="lc-tools"><select disabled={data.dailyResultsRows.some(r=>r.fixture?.ordered)} aria-label="League day" value={d} onChange={e=>{if(!occupied||window.confirm("Move all pending rows to this league day?"))change(+e.target.value,false)}}>{p.slots.map(s=><option key={s.slotIndex} value={s.slotIndex}>{dayLabel(s.slotIndex)} · {s.weekday}</option>)}</select>
 <button disabled={occupied||!slate.length} onClick={()=>change(d,true)}>Load {slate.length} matchups</button>
 <button disabled={occupied||!ordered.length||ordered.some(g=>g.d<0)} onClick={()=>change(d,true,ordered)}>Load SMB4 order · {ordered.length} {boundary<0?'remaining':'before #'+(boundary+1)}</button>
 {data.dailyResultsRows.some(r=>r.fixture)&&<button onClick={()=>setData(prev=>({...prev,dailyResultsRows:prev.dailyResultsRows.map(r=>r.fixture&&r.awayScore===''&&r.homeScore===''&&!r.note&&!r.inningsKnown&&!r.walkoff&&r.fixture.a===r.awayTeamId&&r.fixture.h===r.homeTeamId?emptyDailyRow():r)}))}>Clear unscored matchups</button>}</div>
 <p>Excludes {code(p,p.anchor)}. {occupied?'Clear or finish existing rows to load a slate. ':''}SMB4 order uses each listed date. The day picker applies to manual rows and day loads. {d!==p.today&&<strong>Master calendar is on {dayLabel(p.today)}.</strong>}</p></section>
}
