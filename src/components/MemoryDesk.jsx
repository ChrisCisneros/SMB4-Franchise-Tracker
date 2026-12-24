import React,{useMemo,useState} from 'react'
import {chart,editions,eras,gameDay,gamesFor,headline,outlook,raceBoard,record,recordTrail,score,ticketValue,timeline,won,year} from '../utils/almanac'
import {getAutonomyState} from '../utils/autonomyEngine'
import {clubExhibits} from '../utils/livingWorld'
import {fanBook} from '../utils/supporterLife'
import {dayLabel} from '../utils/leagueSchedule'
import {calendarColors} from './calendarColors'
import './MemoryDesk.css'

const count=n=>Number(n||0).toLocaleString('en-US')
const money=n=>Number(n).toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})
const current=ctx=>ctx.favoriteTeam?.id||ctx.teams.find(t=>t.abbr===(ctx.data.leagueExtras?.calendarAnchorTeamAbbr||'SF'))?.id||ctx.teams[0]?.id
function useYears({data,teams}){
 return useMemo(()=>editions(data,getAutonomyState(data,teams)),[data.activeSeasonName,data.seasonHistory,data.leagueExtras,data.games,data.playoffBracket,teams])
}
function Choice({teams,id,set,label='Club',all=false}){
 return <label>{label} <select value={id} onChange={e=>set(e.target.value)}>{all&&<option value="">League-wide</option>}{teams.map(t=><option key={t.id} value={t.id}>{t.abbr} · {t.name}</option>)}</select></label>
}
function Badges({items}){return <div className="mem-stats">{items.map(([label,value])=><div key={label}><small>{label}</small><b>{value}</b></div>)}</div>}
function Results({games,code,id}){
 return games.length?games.map((g,i)=><div className="mem-line" key={g.id||i}><b>{id?(won(g,id)?'W · ':'L · '):''}{score(g,code)}</b><span>{headline(g)} {g.date}</span></div>):<p>No individual results recorded.</p>
}
function Yearbook({s}){
 const {standings,games,champion,code,honors,logs,specials,sum,pairs,events}=s
 const league=[...new Set(standings.map(t=>t.league))]
 return <div className="mem-book">
 <header className="mem-cover"><small>NMLB  /  THE OFFICIAL ALMANAC  /  {s.live?'IN PROGRESS':'ARCHIVE'}</small>
 <h2>{s.name}</h2><strong>{champion?code(champion)+' · World Series champions':s.live?'The season so far':'Champion unavailable'}</strong></header>
 <Badges items={[['Recorded finals',games.length||'—'],['Attendance',logs.length?count(sum('attendance')):'—'],['Gross',logs.length?money(sum('gross')):'—'],['Net',logs.length?money(sum('net')):'—']]}/>
 <p>Financial and gate figures cover {logs.length} recorded games. Missing game logs are excluded.</p>
 <div className="mem-grid">{league.map(l=><article key={l}><h3>{l||'League'} standings</h3>
 {[...new Set(standings.filter(t=>t.league===l).map(t=>t.division))].map(d=><div key={d}><small>{d} · W–L / RD</small>{standings.filter(t=>t.league===l&&t.division===d).map(t=><div key={t.id} className="mem-line"><b>{t.abbr} {t.id===champion?'🏆':''}</b><span>{t.wins}–{t.losses}　{t.runDiff>0?'+':''}{t.runDiff??'—'}</span></div>)}</div>)}</article>)}</div>
 <div className="mem-grid"><article><h3>Postseason bracket</h3>{s.playoffBracket?Object.entries(s.playoffBracket).flatMap(([side,part])=>part?.winnerTeamId?[[side,part]]:part&&typeof part==='object'?Object.entries(part).filter(([,r])=>r&&typeof r==='object'&&r.winnerTeamId).map(([round,r])=>[side+' '+round,r]):[]).map(([label,r])=><div className="mem-line" key={label}><b>{label.toUpperCase()}</b><span>{code(r.winnerTeamId)} advanced / won</span></div>):<p>No bracket archived.</p>}<h3>Managerial developments</h3>{[...new Map([...(s.leagueWorld?.moves||[]),...events.filter(e=>/manager|hire|fire|appoint/i.test(String(e.type||e.kind||'')))].filter(e=>e.season===(s.seasonName||s.name)).map((e,i)=>[e.id||i,e])).values()].slice(0,20).map((e,i)=><p key={e.id||i}>{e.title||e.label} · {e.detail}</p>)}<h3>Recorded milestones</h3>{(s.achievements||[]).slice(0,20).map((a,i)=><p key={a.id||i}>{a.title||a.stat} · {a.playerName||a.teamAbbr||''} {a.note||''}</p>)}</article></div>
 <div className="mem-grid"><article><h3>Honors</h3>{honors.length?honors.map((a,i)=><div className="mem-line" key={i}><b>{a.award||a.category}</b><span>{a.winner} · {a.teamAbbr}</span></div>):<p>No published awards on file.</p>}</article>
 <article><h3>Games to remember</h3><Results games={specials.slice().reverse().sort((a,b)=>Number(!!b.walkoff)-Number(!!a.walkoff)).slice(0,6)} code={code}/>
 <h3>Rivalry watch</h3>{pairs.slice(0,3).map(p=><p key={p.ids.join()}>{p.ids.map(code).join(' / ')} · {p.close} of {p.meetings} decided by two runs or fewer</p>)}
 <h3>Life around the league</h3>{events.slice(0,8).map(e=><p key={e.id}>{e.title||e.label} · {e.detail}</p>)}{!events.length&&<p>No archived dispatches.</p>}</article></div></div>
}
function ClubFilm({rows,id}){
 const frames=rows.slice(0,6).reverse().flatMap(({s,t,title,flag})=>{
  const games=gamesFor(s.specials,id)
  const signature=games.find(g=>won(g,id)&&g.walkoff)||games.find(g=>won(g,id)&&g.gameType==='playoff')||games.at(-1)
  const frame={year:s.name,caption:title?'World Series champions':flag?'League champions':s.live?'Season in progress':'Regular season',label:t.abbr+' · '+t.wins+'–'+t.losses}
  return signature?[frame,{year:s.name,caption:headline(signature)+' · '+(won(signature,id)?'Win':'Loss'),label:score(signature,s.code)}]:[frame]
 })
 const [index,seek]=useState(0),[playing,play]=useState(false)
 const last=frames.length-1
 React.useEffect(()=>{
  if(!playing)return
  const timer=setTimeout(()=>index>=last?play(false):seek(index+1),5000)
  return ()=>clearTimeout(timer)
 },[index,last,playing])
 if(!frames.length)return null
 const f=frames[Math.min(index,last)]
 return <><div className="mem-film"><div key={index}><small>{f.year}　 /　{index+1} of {frames.length}</small>
 <strong>{f.label}</strong><span>{f.caption}</span></div></div>
 <div className="mem-tools">
 <button onClick={()=>{if(!playing&&index===last)seek(0);play(!playing)}}>{playing?'Pause':index===last?'Replay':'Play retrospective'}</button>
 <button disabled={!index} onClick={()=>seek(index-1)}>Previous</button>
 <button disabled={index>=last} onClick={()=>seek(index+1)}>Next</button></div></>
}
function Museum({years,t,data}){
 const {titles,rows,drought,dynasty}=eras(years,t.id)
 const exhibits=clubExhibits(data,t)
 const belongs=x=>x.teamId===t.id||x.teamAbbr===t.abbr
 const retired=(data.leagueExtras?.retiredNumbers||[]).filter(belongs)
 const milestones=(data.leagueExtras?.achievements||[]).filter(belongs)
 const story=rows.filter(r=>!r.s.live).slice(0,4).reverse()
 const fan=useMemo(()=>fanBook(data,t,years[0].leagueWorld)(0),[data,t,years])
 return <div style={calendarColors(t.abbr)}>
 <header className="mem-cover club"><small>FRANCHISE MUSEUM  /  {t.abbr}</small><h2>{t.city} {t.name}</h2>
 <strong>{dynasty?'Dynasty through '+dynasty.s.name+' · Three titles in four seasons':titles.length?'Most recent title · '+titles[0].s.name:'Still chasing a first recorded title'}</strong></header>
 <Badges items={[['World Series',titles.length],['League flags incl. titles',rows.filter(r=>r.title||r.flag).length],['Title drought',drought+' completed seasons']]}/>
 <div className="mem-grid"><article><small>THE TROPHY CASE</small>
 {rows.map(({s,t:club,title,flag})=><details key={s.name}><summary>{title?'🏆 ':flag?'🚩 ':''}{s.name} · {club.wins}–{club.losses} {title?'· World Series':flag?'· League champions':''}</summary>
 {s.honors.filter(a=>a.teamAbbr===club.abbr||a.teamId===club.id).map((a,i)=><p key={i}>{a.award} · {a.winner}</p>)}
 <Results games={gamesFor(s.specials,t.id).slice(-5).reverse()} code={s.code} id={t.id}/>
 {s.leagueWorld?.businesses?.[t.id]?.rights?.provider&&<p>Plaza sponsor · {s.leagueWorld.businesses[t.id].rights.provider}</p>}</details>)}
 <details><summary>Club records · {exhibits.length}</summary>
 {exhibits.map((x,i)=><div key={i} className="mem-line"><b>{x.holder} · {x.value}</b><span>{x.label||x.stat} · {x.book} · {x.phase||'regular'} {x.season}</span></div>)}
 {!exhibits.length&&<p>No player records on file.</p>}</details>
 <details><summary>Retired numbers &amp; milestones · {retired.length+milestones.length}</summary>
 {retired.map((x,i)=><p key={i}>#{String(x.number??x.title??'').replace(/^#/,'')} · {x.name} · {x.season}</p>)}
 {milestones.map((x,i)=><p key={i}>{x.playerName} · {x.title} · {x.season}</p>)}
 {!retired.length&&!milestones.length&&<p>No entries on file.</p>}</details></article>
 <article><small>CLUB FILMS · A RETROSPECTIVE</small><h3>{dynasty?'How '+t.abbr+' built a dynasty':'From one season to the next'}</h3>
 <ClubFilm key={t.id} rows={rows} id={t.id}/>
 {story.map(({s,t:team,title,flag},i)=>{
 const diff=team.wins-story[i-1]?.t.wins
 return <p key={s.name}>{s.name} · {team.abbr} finished {team.wins}–{team.losses}{diff?', '+Math.abs(diff)+(diff>0?' more':' fewer')+' wins than the previous recorded season':''}. {title?'The season ended with the championship trophy.':flag?'The club captured the league pennant.':''}</p>})}
 <small>FROM THE STANDS · SIMULATION</small><p>{fan.name} · {fan.level} · {fan.visits.length} visits</p>
 {fan.stories.slice(-2).map(({g,label})=><p key={g.id}>{g.seasonName} · {label} · {score(g,years[0].code)}</p>)}</article></div>
 </div>
}
export function MemoryDesk({ctx,start='Club museum',fixed}){
 const years=useYears(ctx),{data,teams}=ctx
 const [tab,set]=useState(start),[club,pick]=useState(current(ctx)),[season,change]=useState(''),[filter,search]=useState(''),[limit,more]=useState(16),[scope,focus]=useState('')
 const s=years.find(x=>x.name===season)||years[0],t=fixed||teams.find(x=>x.id===club)||teams[0]
 if(!s||!t)return null
 const trail=tab==='Record trail'?recordTrail(data):[]
 const rows=tab==='Timeline'?(season==='*'?years.flatMap(y=>timeline(y,scope).map(r=>({...r,kind:y.name+' · '+r.kind}))):timeline(s,scope)).filter(x=>[x.kind,x.title,x.text].join(' ').toLowerCase().includes(filter.toLowerCase())):[]
 return <section className="mem713">
 <div className="mem-tools"><small>NMLB  /  ARCHIVES</small>{['Club museum','Timeline','Almanac','Record trail'].map(x=><button key={x} aria-pressed={tab===x} onClick={()=>set(x)}>{x}</button>)}</div>
 <div className="mem-tools">
 {tab==='Club museum'&&!fixed&&<Choice teams={teams} id={t.id} set={pick}/>}
 {['Timeline','Almanac'].includes(tab)&&<label>Edition <select aria-label="Edition" value={tab==='Timeline'&&season==='*'?'*':s.name} onChange={e=>{change(e.target.value);more(16)}}>{tab==='Timeline'&&<option value="*">All seasons</option>}{years.map(y=><option key={y.name}>{y.name}</option>)}</select></label>}
 {tab==='Almanac'&&<button onClick={()=>window.print()}>Print yearbook</button>}
 {tab==='Timeline'&&<><Choice teams={teams} id={scope} set={focus} all/><input aria-label="Search timeline" placeholder="Walk-off, club, award…" value={filter} onChange={e=>search(e.target.value)}/></>}
 </div>
 {tab==='Club museum'&&<Museum years={years} data={data} t={t}/>}
 {tab==='Almanac'&&<Yearbook s={s}/>}
 {tab==='Timeline'&&<><small>Newest first · {rows.length} entries</small>{rows.slice(0,limit).map((x,i)=><div className="mem-line" key={i}><b>{x.title}</b><span>{x.kind} · {x.text}</span></div>)}{limit<rows.length&&<button onClick={()=>more(limit+20)}>Show earlier entries</button>}</>}
 {tab==='Record trail'&&<><p>Recorded high marks by category, including ties. Earlier holders appear when their entries are still on file.</p>{!trail.length&&<p>No tracked records on file.</p>}{trail.map(r=><details key={r.key}><summary>{r.key} · {r.rows.at(-1).holder} · {r.rows.at(-1).value}</summary>{r.rows.map((x,i)=><p key={i}>{x.season} · {x.holder} ({x.teamAbbr}) · {x.value}</p>)}</details>)}</>}
 </section>
}
export function Comparison({ctx}){
 const years=useYears(ctx),teams=ctx.teams
 const [a,A]=useState(current(ctx)),[b,B]=useState(teams.find(t=>t.id!==a)?.id)
 const s=years[0],colors=['#ffda85','#77dbef']
 if(!s||![a,b].every(id=>teams.some(t=>t.id===id)))return null
 const lines=[a,b].map(id=>chart(s.games,id))
 const games=gamesFor(gamesFor(s.games,a),b)
 const high=Math.max(3,...lines.flat().map(x=>Math.abs(x.net)))
 return <section className="mem713"><div className="mem-tools"><Choice teams={teams} id={a} set={A}/><Choice teams={teams} id={b} set={B} label="Compare"/></div>
 {a===b?<p>Select two different clubs.</p>:<><h3>Games above .500 · recorded regular season</h3>
 <svg className="mem-chart" viewBox="0 0 640 126" role="img" aria-label="Cumulative wins minus losses by game">
 {[high,0,-high].map(v=><g key={v}><text x="4" y={66-v*50/high} fill="#dbd4f4" fontSize="11">{v}</text><path d={'M32 '+(62-v*50/high)+'h600'} stroke="#ffffff35"/></g>)}
 {lines.map((l,i)=><polyline key={i} fill="none" stroke={colors[i]} strokeWidth="3" strokeDasharray={i?'6 3':undefined} points={'32,62 '+l.map((v,j)=>(32+(j+1)*15)+','+(62-v.net*50/high)).join(' ')}/>)}</svg>
 <p>Head-to-head · {games.length?s.code(a)+' '+record(games,a):'No meetings recorded'}</p>
 <div className="mem-grid">{[a,b].map((id,i)=>{
 const t=teams.find(x=>x.id===id),last=lines[i].slice(-10).map(v=>v.g),n=+t.wins + +t.losses
 const prior=years.slice(1).find(y=>chart(y.games,id).length>=n)
 const past=prior&&chart(prior.games,id)[n-1]
 return <article key={id}><h3 style={{color:colors[i]}}>{t.abbr} · {t.wins}–{t.losses}</h3>
 <p>{n?Math.round(40*t.wins/n)+'-win pace':'Season opening'} · RD {t.runDiff||0}</p>
 {past&&<p>{prior.name} after {n} recorded games · {past.w}–{past.l}</p>}
 {n!==lines[i].length&&<p>Partial log · {lines[i].length} of {n} games</p>}
 <details><summary>Last {last.length} logged · {record(last,id)}</summary><Results games={last.reverse()} code={s.code} id={id}/></details></article>
 })}</div></>}</section>
}
export function Briefing({ctx,network=false}){
 const years=useYears(ctx),s=years[0],{data,teams}=ctx,id=current(ctx)
 const {p,next,spot}=useMemo(()=>outlook(data,teams,id),[data.games,data.activeSeasonName,data.leagueExtras,data.seasonHistory,teams,id])
 const match=network?spot:next
 const anniversary=years.filter(x=>!x.live).flatMap(y=>y.games.filter(g=>gameDay(g,y)===p.today).map(g=>({g,y}))).sort((a,b)=>Number(!!b.g.walkoff)-Number(!!a.g.walkoff))[0]
 const team=teams.find(t=>t.id===id)
 const milestone=[10,20,25,28,30,32].find(n=>n>team?.wins&&n<=40-team?.losses)
 const notice=data.leagueExtras?.commissionerBulletin
 const history=match?gamesFor(gamesFor(s.games,match.a),match.h):[]
 const prior=history.at(-1)
 const ranks=useMemo(()=>network?raceBoard(s):[],[network,s])
 const upcoming=p.today>=0&&p.today<56&&!ctx.offseason&&data.leagueExtras?.seasonPhase!=='postseason'
 return <section className="mem713"><small>{network?'NMLB NETWORK / WEEKLY REPORT':'NMLB / DAILY BRIEFING'} · {data.activeSeasonName} {upcoming&&dayLabel(p.today)}</small>
 {notice?.season===data.activeSeasonName&&notice.text&&<p className="mem-note">Commissioner · {notice.text}</p>}
 <div className="mem-grid"><article>
 {match&&upcoming?<><small>{network?'National spotlight':'Next confirmed game'} · {dayLabel(match.d)} · {match.time}</small>
 <h3>{s.code(match.a)} at {s.code(match.h)}</h3>
 {prior&&<p>{s.code(won(prior,match.a)?match.h:match.a)} looks for payback after {score(prior,s.code)}.</p>}
 {match.stakes?.[0]&&<p>{match.stakes[0]}</p>}
 {network?<span>Model · {s.code(match.h)} {match.odds}% to win</span>:milestone&&<span>{team.abbr} needs {milestone-team.wins} more to reach {milestone} wins.</span>}</>:<h3>{s.champion?s.code(s.champion)+' · World champions':'Waiting for the next confirmed slate'}</h3>}
 </article><article>
 {anniversary&&upcoming?<><small>On this league day · {anniversary.y.name}</small><h3>{score(anniversary.g,anniversary.y.code)}</h3><span>{headline(anniversary.g)}</span></>:s.upsets.length?<><small>Upset wire · recorded results</small><p>{s.upsets.at(-1).detail}</p></>:<><small>Last recorded result</small><h3>{s.games.length?score(s.games.at(-1),s.code):'Season preview'}</h3></>}
 <button onClick={()=>ctx.setPage('history')}>Explore the archives →</button></article></div>
 {network&&<details><summary>Form rankings · {ranks.slice(0,3).map(r=>r.t.abbr).join(' / ')}</summary>
 <p>Smoothed win rate plus recent form. Movement compares the last 75 recorded regular-season results with the table before those games.</p>
 {ranks.map((r,i)=><div className="mem-line" key={r.t.id}><b>{i+1}　{r.t.abbr} · {Math.round(r.rating)}</b><span>{r.delta==null?'Opening table':r.delta>0?'▲ '+r.delta:r.delta<0?'▼ '+(-r.delta):'—'} · {r.seq.length} logged</span></div>)}</details>}
 </section>
}
export function ClubMarket({ctx,fixed}){
 const years=useYears(ctx),{teams,data}=ctx
 const [club,set]=useState(current(ctx)),[season,seasonSet]=useState('')
 const t=fixed||teams.find(t=>t.id===club)||teams[0],s=years.find(x=>x.name===season)||years[0]
 if(!s||!t)return null
 const b=s.leagueWorld?.businesses?.[t.id],shop=b?.shops?.[1],drop=b?.edition
 const tickets=gamesFor(s.games,t.id).map(g=>({g,...ticketValue(g,year(data.activeSeasonName)-year(s.seasonName||s.name))})).sort((a,b)=>b.value-a.value)
 return <section className="mem713" style={calendarColors(t.abbr)}><div className="mem-tools"><small>COLLECTORS’ MARKET · SIMULATED</small>
 {!fixed&&<Choice teams={teams} id={t.id} set={set}/>}<select aria-label="Collection season" value={s.name} onChange={e=>seasonSet(e.target.value)}>{years.map(y=><option key={y.name}>{y.name}</option>)}</select></div>
 <div className="mem-grid"><article><small>Club store · {t.abbr}</small><h3>{drop?.name||b?.keepsake||'No recorded release'}</h3>
 {drop&&<><progress value={drop.sold} max={drop.run}/><p>{drop.sold===drop.run?'Sold out':b.homeGames>b.dropUntil?'Closed':'Available'} · {drop.sold} / {drop.run} sold</p></>}
 {shop&&<p>{count(shop.unitsSold)} club store purchases · {money(shop.gross)} gross</p>}
 {!!shop?.trend?.length&&<details><summary>Net by home date · last {shop.trend.length}</summary>
 {shop.trend.map((n,i)=><div key={i} className="mem-line"><span>Game {b.homeGames-shop.trend.length+i+1}</span><meter min="0" max={Math.max(1,...shop.trend.map(Math.abs))} value={Math.abs(n)} /> <b style={{color:n<0?'#ffa69b':'#85efcb'}}>{money(n)}</b></div>)}</details>}
 {b?.branch&&<p>{b.branch} · Station counter</p>}{b?.clubEvent&&<p>{b.clubEvent.name} · Home date {b.clubEvent.day}</p>}
 {b?.bids&&<details><summary>Plaza naming rights · {b.rights.provider}</summary>{b.bids.map(x=><p key={x.name}>{x.name} · {money(x.amount)}</p>)}{b.rightsLog?.map(x=><p key={x.season}>{x.season} · {x.provider}</p>)}</details>}</article>
 <article><small>Ticket exchange · estimated collector values</small>
 {tickets.length?<><div className="mem-ticket"><b>{score(tickets[0].g,s.code)}</b><span>{headline(tickets[0].g)} · {money(tickets[0].value)}</span></div>
 <details><summary>All {tickets.length} ticket stubs</summary>{tickets.map(x=><div className="mem-line" key={x.g.id}><b>{score(x.g,s.code)}</b><span>{x.rare?'Limited':'Standard'} · {money(x.base)} → {money(x.value)}</span></div>)}</details></>:<p>No stubs on file.</p>}</article></div></section>
}
export function ManagerRoom({s,t,data}){
 const m=s.managers?.[t.id],x=m?.current
 if(!x)return null
 const g=gamesFor((data.games||[]).filter(g=>g.status==='Final'&&g.seasonName===s.season),t.id).sort((a,b)=>(b.finalSequence||0)-(a.finalSequence||0))[0]
 const pupils=Object.values(s.managers).map(m=>m.current).filter(coach=>coach.mentor===x.name)
 return <section className="mem713"><small>{t.abbr} / PRESS ROOM · SIMULATION</small><h3>{x.name} · {x.style}</h3>
 <Badges items={[['Owner target',Math.round(x.expectedPct*100)+'%'],['Approval',x.approval+'%'],['Career',x.careerWins+'–'+x.careerLosses],['Contract',x.term+' seasons']]}/>
 {g&&<blockquote>“{won(g,t.id)?g.walkoff?'Nobody wanted that at-bat to end. Then the whole bench was at home plate.':Math.abs(g.homeScore-g.awayScore)===1?'One run was all we had to play with. Every out mattered.':'We gave ourselves room to work. I want to see that again.':x.seatStatus==='HOT SEAT'?'I hear the questions. The results are my responsibility.':Math.abs(g.homeScore-g.awayScore)===1?'You replay every chance you left on the field in a game like that.':'We’ve got to come back ready to play.'}” · {score(g,id=>data.teams.find(t=>t.id===id)?.abbr||id)}</blockquote>}
 <details><summary>Coaching tree &amp; former managers</summary><p>Mentor · {x.mentor||'No recorded mentor'}　Pupils · {pupils.map(p=>p.name).join(', ')||'None recorded'}</p>
 {m.history.map((h,i)=><p key={i}>{h.name} · {h.hiredSeason}–{h.departedSeason} · {h.departure}</p>)}</details></section>
}
