import {dayLabel,makeLeaguePlan} from './leagueSchedule.js'
import {calendarNumbers} from './seasonCalendarUtils.js'
export const year=s=>Number(String(s).match(/\d+/)?.[0]||0)
export const gamesFor=(games,id)=>games.filter(g=>g.homeTeamId===id||g.awayTeamId===id)
export const won=(g,id)=>g.homeTeamId===id?+g.homeScore>+g.awayScore:+g.awayScore>+g.homeScore
export const record=(games,id)=>{const w=games.filter(g=>won(g,id)).length;return w+'–'+(games.length-w)}
export const score=(g,code)=>code(g.awayTeamId)+' '+g.awayScore+' · '+code(g.homeTeamId)+' '+g.homeScore
const pct=t=>+t.wins/(+t.wins + +t.losses||1)
const regular=g=>!g.gameType||g.gameType==='regular'
export function headline(g){
 if(g.championshipClinched)return 'Championship clincher'
 if(g.walkoff&&g.walkoffVerified!==false)return 'Walk-off'
 if(g.inningsKnown!==false&&+(g.innings||g.inning)>9)return (g.innings||g.inning)+' innings'
 if(g.gameType==='playoff')return 'Postseason'
 if(+g.homeScore===0||+g.awayScore===0)return 'Shutout'
 if(Math.abs(g.homeScore-g.awayScore)===1)return 'One-run finish'
 if(Math.max(+g.homeScore,+g.awayScore)>=15)return 'Offensive showcase'
 return 'Final'
}
export function issue(source){
 const {teams=[],playoffBracket:b}=source
 const code=id=>teams.find(t=>t.id===id)?.abbr||id||'—'
 const seen=new Set()
 const games=(source.games||[]).filter(g=>{
  if(!g||g.status!=='Final'||g.homeScore==null||g.awayScore==null||+g.homeScore===+g.awayScore||!Number.isFinite(+g.homeScore + +g.awayScore)||g.homeTeamId===g.awayTeamId||!g.homeTeamId||!g.awayTeamId||seen.has(g.id||g))return false
  seen.add(g.id||g);return true
 }).reverse().sort((a,b)=>a.finalSequence&&b.finalSequence?a.finalSequence-b.finalSequence:String(a.finalizedAt||a.date||'').localeCompare(String(b.finalizedAt||b.date||'')))
 const standings=[...teams].sort((a,b)=>pct(b)-pct(a)||b.wins-a.wins||b.runDiff-a.runDiff)
 const champion=source.championTeamId||b?.finals?.winnerTeamId||teams.find(t=>t.abbr===source.championAbbr)?.id
 const honors=[...(source.awards||[]),...(source.postseasonAwards||[])].filter(x=>x?.winner)
 const logs=games.filter(g=>g.operations?.attendance!=null)
 const sum=k=>logs.reduce((n,g)=>n+(Number(g.operations[k])||0),0)
 const pairs=new Map(),runs=new Map(),upsets=[]
 for(const g of games){
  const ids=[g.homeTeamId,g.awayTeamId].sort(),key=JSON.stringify(ids)
  const p=pairs.get(key)||{ids,meetings:0,close:0,heat:0}
  p.meetings++;if(Math.abs(g.homeScore-g.awayScore)<=2)p.close++
  p.heat=p.meetings+2*p.close;pairs.set(key,p)
  if(!regular(g))continue
  const [w,l]=won(g,ids[0])?ids:[ids[1],ids[0]]
  const a=runs.get(w)||{wins:0,losses:0},z=runs.get(l)||{wins:0,losses:0}
  if(Math.min(a.wins+a.losses,z.wins+z.losses)>=5&&pct(z)-pct(a)>=.25)upsets.push({g,detail:code(w)+' entered '+a.wins+'–'+a.losses+' and beat '+code(l)+' ('+z.wins+'–'+z.losses+').'})
  a.wins++;z.losses++;runs.set(w,a);runs.set(l,z)
 }
 const specials=games.filter(g=>headline(g)!=='Final')
 const events=[...new Map([...(source.leagueWorld?.archiveEvents||[]),...(source.leagueWorld?.events||[]),...(source.memoryEvents||[])].filter(e=>e?.season===(source.seasonName||source.name)&&e.type!=='game-night').map(e=>[e.id,e])).values()]
 return {...source,name:source.name||source.seasonName,code,teams,standings,champion,honors,games,logs,sum,specials,events,upsets,pairs:[...pairs.values()].sort((a,b)=>b.heat-a.heat)}
}
export function editions(data,world){
 const active=data.activeSeasonName,e=data.leagueExtras||{},years=[],seen=new Set()
 for(const s of data.seasonHistory||[]){
  const name=s.seasonName||s.name
  if(!name||seen.has(name))continue
  seen.add(name);years.push(issue(s))
 }
 if(!seen.has(active))years.unshift(issue({name:active,seasonName:active,live:true,teams:(data.teams||[]).filter(t=>t?.id&&t.abbr),achievements:(e.achievements||[]).filter(a=>a.season===active),games:(data.games||[]).filter(g=>g.seasonName===active),playoffBracket:data.playoffBracket,awards:(e.awards||[]).filter(a=>!a.season||a.season===active),postseasonAwards:(e.postseasonAwards||[]).filter(a=>!a.season||a.season===active),calendar:e,leagueWorld:world||e.nmlbAutonomy,memoryEvents:e.makingHistory?.events}))
 return years.sort((a,b)=>year(b.seasonName||b.name)-year(a.seasonName||a.name))
}
export function gameDay(g,edition){
 if(Number.isInteger(g.leagueSlot))return g.leagueSlot
 if(!g.seasonGameNumber||!regular(g))return -1
 const dates=edition.calendar?.seasonCalendar||[]
 return Number(Object.keys(dates).find(d=>calendarNumbers(dates[d]).includes(+g.seasonGameNumber))??-1)
}
export function timeline(edition,id){
 const rows=[],{games,code,champion,honors,events}=edition
 const push=(kind,title,text,order)=>rows.push({kind,title,text,order})
 const positions=new Map(games.map((g,i)=>[g.id,i]))
 games.forEach((g,i)=>{
  if(id&&![g.homeTeamId,g.awayTeamId].includes(id))return
  const d=gameDay(g,edition)
  push(headline(g),score(g,code),[d>=0?dayLabel(d):g.date,g.operations?.plan?.parkName,g.gameNote].filter(Boolean).join(' · '),i)
 })
 for(const e of events)if(!id||id===e.teamId)push(e.type||e.kind||'League',e.title||e.label,e.detail,(positions.get(e.gameId)??games.length)+.1)
 for(const a of edition.achievements||[])if(!id||a.teamAbbr===code(id)||a.teamId===id)push('Milestone',a.title||a.stat,[a.playerName,a.teamAbbr,a.note].filter(Boolean).join(' · '),positions.get(a.gameId)??games.length)
 for(const a of honors)if(!id||a.teamAbbr===code(id)||a.teamId===id)push('Award',a.award||a.category,[a.winner,a.teamAbbr,a.note].filter(Boolean).join(' · '),games.length+2)
 if(champion&&(!id||id===champion))push('World Series',code(champion)+' wins the championship',edition.name,games.length+1)
 return rows.sort((a,b)=>b.order-a.order)
}
export function eras(editions,id){
 const rows=editions.filter(s=>s.teams.some(t=>t.id===id)).map(s=>({s,t:s.teams.find(t=>t.id===id),title:s.champion===id,flag:['al','nl'].some(k=>s.playoffBracket?.[k]?.lc?.winnerTeamId===id)}))
 const complete=rows.filter(r=>!r.s.live&&r.s.champion)
 const titles=complete.filter(r=>r.title),last=complete.findIndex(r=>r.title)
 const dynasty=titles.find((r,i)=>titles[i+2]&&year(r.s.seasonName||r.s.name)-year(titles[i+2].s.seasonName||titles[i+2].s.name)<=3)
 return {rows,titles,drought:last<0?complete.length:last,dynasty}
}
export function chart(games,id){
 let w=0
 return gamesFor(games.filter(regular),id).map((g,i)=>{if(won(g,id))w++;return {g,w,l:i+1-w,net:w*2-i-1}})
}
export function raceBoard(edition){
 const rank=games=>edition.teams.map(t=>{
  const seq=chart(games,t.id),last=seq.slice(-5),wins=seq.at(-1)?.w||0
  return {t,seq,rating:100*(wins+2)/(seq.length+4)+last.reduce((n,x)=>n+(won(x.g,t.id)?2:-2),0)}
 }).sort((a,b)=>b.rating-a.rating||a.t.abbr.localeCompare(b.t.abbr))
 const games=edition.games.filter(regular)
 const prior=rank(games.slice(0,-75))
 return rank(games).map((r,i)=>({...r,delta:games.length>75?prior.findIndex(p=>p.t.id===r.t.id)-i:null}))
}
export function ticketValue(g,age){
 const rare=!!(g.championshipClinched||g.gameType==='playoff'||g.operations?.plan?.founders||g.seasonGameNumber===1)
 const base=rare?68:headline(g)!=='Final'?33:12
 return {rare,base,value:Math.round(base*(1+Math.max(0,age)*.09+(g.walkoff&&g.walkoffVerified!==false ? .55 : 0)+(g.promotion?.name ? .15 : 0)))}
}
export function recordTrail(data){
 const e=data.leagueExtras||{},groups=new Map(),seen=new Set()
 for(const raw of [...Object.values(e.seasonRecordEntries||{}),...(e.majorPlayerRecords||[])]){
  if(!raw||raw.value==null||raw.value==='')continue
  const row={...raw,holder:raw.holder||raw.playerName||raw.name}
  if(!row?.holder||!Number.isFinite(+row.value))continue
  if(e.recordCategorySettings?.[row.book||'career']?.[row.stat]===false)continue
  const key=[row.book||'career',row.phase||'regular',row.stat||row.label].join(' · ')
  const identity=JSON.stringify([key,row.holder,row.teamAbbr,row.value,year(row.season)])
  if(seen.has(identity))continue
  seen.add(identity)
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(row)
 }
 return [...groups].map(([key,rows])=>{
  let max=-Infinity
  return {key,rows:rows.sort((a,b)=>year(a.season)-year(b.season)||+b.value- +a.value).filter(r=>{if(+r.value<max)return false;max=+r.value;return true})}
 })
}
export function outlook(data,teams,id){
 const p=makeLeaguePlan(data,teams)
 const games=p.games.filter(g=>!g.f&&g.kind!=='Projected'&&g.d>=p.today).sort((a,b)=>a.d-b.d||String(a.time).localeCompare(String(b.time)))
 const next=games.find(g=>[g.a,g.h].includes(id))
 return {p,next,spot:games.filter(g=>g.d<p.today+7).sort((a,b)=>Number(!!b.national)-Number(!!a.national)||(b.rank||0)-(a.rank||0))[0]}
}
