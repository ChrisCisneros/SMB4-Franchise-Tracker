import {ScheduleHealth,useAuditTarget} from './LegacyAudit';
import {addedOverages} from '../utils/legacyAudit';
import HistoryCheck from './HistoryCheck'
import {protectedCalendarGames} from '../utils/seasonCalendarUtils'
import React,{useMemo,useState,useRef} from 'react'
import {dayLabel,makeLeaguePlan,scheduleSettings,includesClub} from '../utils/leagueSchedule'
import {insertBatch,keyOf,correctListedMatchup} from '../utils/masterOrder'
import {GAME_NIGHT_BANK} from '../utils/gameNightUtils'
import {getTeamColorsByAbbr} from '../config/teamColors'
import './MasterSchedule.css'

function MatchEditor({g,plan,settings,save,move,busy,openCalendar,ctx,target}){
 const key=keyOf(g),pref=settings.edits?.[key]||{}
 const [night,setNight]=useState(g.promo||'')
 const [to,setTo]=useState(g.position),[day,date]=useState(pref.day??''),[promo,event]=useState(pref.promo??'auto'),[time,clock]=useState(pref.time||'')
 const [away,visiting]=useState(''),[home,hosting]=useState(''),[innings,inn]=useState(''),[walkoff,walk]=useState(false)
 const [awayClub,setAwayClub]=useState(g.a),[homeClub,setHomeClub]=useState(g.h)
 const editableTeams=g.kind==='Listed'&&!g.f&&!g.num
 const teamsChanged=editableTeams&&(awayClub!==g.a||homeClub!==g.h)
 const teamPending=editableTeams&&ctx.data.dailyResultsRows.some(r=>!r.applied&&(r.fixture?.masterKey===key||(r.awayTeamId===g.a&&r.homeTeamId===g.h)))
 const correctionOver=teamsChanged?[awayClub,homeClub].filter(id=>id!==g.a&&id!==g.h).map(id=>({id,count:plan.master.filter(r=>r.a===id||r.h===id).length+1})).filter(r=>r.count>target):[];
 const teamError=teamsChanged?(awayClub===homeClub?'Choose two different teams.':teamPending?'Clear the loaded Daily Results row for this game before correcting its teams.':''):''
 const legacy=g.f&&!g.num&&!Number.isInteger(g.f.leagueSlot)
 const canScore=!g.num&&!g.f&&g.d>=0&&plan.by.get(g.a).dates[g.d].every(r=>r===g||r.f||r.position>g.position)
 const pending=ctx.data.dailyResultsRows.some(r=>r.fixture?.masterKey===key||(r.awayTeamId===g.a&&r.homeTeamId===g.h))
 const row={awayTeamId:g.a,homeTeamId:g.h,awayScore:away,homeScore:home,walkoff,innings,inningsKnown:!!innings,masterKey:key,season:ctx.data.activeSeasonName,d:g.d}
 const valid=ctx.getDailyRowIssue(row,[row])==='ready'
 function saveTeams(){
  if(!teamsChanged||teamError||busy)return
  try{
   const next=correctListedMatchup(settings,g,ctx.teams,plan.anchor,awayClub,homeClub)
   // Freeze the visible order even if the old saved list only had partial ordering.
   save({...next,order:plan.master.map(keyOf)},false,{}, {keepEditor:true,preservePublished:true,correction:{position:g.position,from:[g.a,g.h],to:[awayClub,homeClub]}})
  }catch(error){window.alert(error.message)}
 }
 function change(){
  if(teamsChanged)return
  const edit={}
  if(day!=='')edit.day=Number(day)
  if(!g.f){
   if(promo!=='auto')edit.promo=promo
   if(time)edit.time=time
  }
  if(day!==''&&plan.exclusive.has(+day)&&g.d!==+day)return window.alert('Reserved championship ceremony date.')
  if(promo!=='auto'&&promo&&plan.by.get(g.h).dates[+(day===''?g.d:day)]?.some(x=>x!==g&&x.promo)&&!window.confirm('Another promotion is booked on this date. Keep both?'))return
  const edits={...settings.edits}
  if(Object.keys(edit).length)edits[key]=edit
  else delete edits[key]
  save({...settings,edits})
 }
 function remove(){
  if(!window.confirm('Remove this listed game and allow the generator to fill the gap?'))return
  const edits={...settings.edits};delete edits[key]
  save({...settings,edits,entries:(settings.entries||[]).filter(e=>e.id!==key),order:plan.master.map(keyOf).filter(k=>k!==key)})
 }
 return <div className="ms-edit">
 <div>Move to # <input aria-label="New position" type="number" min="1" max={plan.master.length} value={to} onChange={e=>setTo(e.target.value)}/><button disabled={busy||!Number.isInteger(+to)||to<1||to>plan.master.length} onClick={()=>move(key,to-1)}>Move</button>
 {g.f&&<small>Final locked · Moving only changes the list</small>}
 {g.num&&<button onClick={openCalendar}>Edit {plan.by.get(plan.anchor).t.abbr} dates & promotions</button>}
 </div>
 {editableTeams&&<div className="ms-team-correction" style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:8,margin:'10px 0'}}>
 <label>Away team <select aria-label="Correct away team" value={awayClub} disabled={busy||!ctx.controlsUnlocked} onChange={e=>setAwayClub(e.target.value)}>{ctx.numberedTeams.filter(t=>t.id!==plan.anchor).map(t=><option key={t.id} value={t.id}>{t.abbr} · {t.city} {t.name}</option>)}</select></label>
 <span>@</span>
 <label>Home team <select aria-label="Correct home team" value={homeClub} disabled={busy||!ctx.controlsUnlocked} onChange={e=>setHomeClub(e.target.value)}>{ctx.numberedTeams.filter(t=>t.id!==plan.anchor).map(t=><option key={t.id} value={t.id}>{t.abbr} · {t.city} {t.name}</option>)}</select></label>
 <button type="button" className="ms-gold" disabled={busy||!ctx.controlsUnlocked||!teamsChanged||!!teamError} onClick={saveTeams}>Save teams</button>
 {teamError&&<small role="alert">{teamError}</small>} {correctionOver.length>0&&<small className="pl-issue">Advisory: {correctionOver.map(r=>`${plan.by.get(r.id)?.t.abbr||r.id} ${r.count}/${target}`).join(', ')} · correction is allowed.</small>}
 <small style={{flexBasis:'100%'}}>Correct the matchup in place. Game #{g.position} stays in the list; automatic dates may adjust.</small>
 </div>}
 {(g.kind==='Listed'||legacy)&&<div>
 <select aria-label="Game date" value={day} onChange={e=>date(e.target.value)}>
 <option value="">{legacy?'Use history setting':'Automatic date'}</option>
 {plan.slots.filter(s=>legacy?s.slotIndex<=plan.today:s.slotIndex>=plan.today).map(s=><option key={s.slotIndex} value={s.slotIndex}>{dayLabel(s.slotIndex)} · {s.weekday}</option>)}
 </select>
 {!legacy&&<><input type="time" aria-label="Start time" value={time} onChange={e=>clock(e.target.value)}/>
 <select aria-label="Promotion" value={promo} onChange={e=>event(e.target.value)}>
 <option value="auto">Automatic promotion</option><option value="">No promotion</option>
 {GAME_NIGHT_BANK.map(p=><option key={p.id} value={p.name}>{p.name}</option>)}</select></>}
 <button disabled={busy||teamsChanged} onClick={change}>Save game</button>
 {!legacy&&<button disabled={busy} onClick={remove}>Remove</button>}
 </div>}
 {!!g.num&&!g.f&&g.num>protectedCalendarGames(ctx.data,ctx.teams)&&<div>
 <label>{plan.by.get(g.h).t.abbr} hosts <select aria-label="Host promotion" value={night} onChange={e=>setNight(e.target.value)}>
 <option value="">No promotion</option>{GAME_NIGHT_BANK.map(p=><option key={p.id} value={p.name}>{p.name}</option>)}</select></label>
 <button disabled={busy||night===(g.promo||'')} onClick={()=>{
  const gameNightSchedule={...ctx.data.leagueExtras.gameNightSchedule}
  const item=GAME_NIGHT_BANK.find(p=>p.name===night)
  if(item)gameNightSchedule[g.num]={...item,gameNumber:g.num,source:'manual'}
  else delete gameNightSchedule[g.num]
  save(settings,false,{gameNightSchedule})
 }}>Save shared promotion</button></div>}
 {g.kind==='Locked'&&<p>Manage this reservation in League Life → Calendars.</p>}
 {canScore&&(pending?<p>This matchup is in Daily Results. Finish or clear that row first.</p>:<div>
 <input aria-label="Away runs" type="number" min="0" value={away} placeholder={plan.by.get(g.a).t.abbr} onChange={e=>visiting(e.target.value)}/>
 <input aria-label="Home runs" type="number" min="0" value={home} placeholder={plan.by.get(g.h).t.abbr} onChange={e=>hosting(e.target.value)}/>
 <input aria-label="Innings" type="number" min="1" max="30" value={innings} placeholder="Inn." onChange={e=>inn(e.target.value)}/>
 <label><input type="checkbox" checked={walkoff} onChange={e=>walk(e.target.checked)}/>Walk-off</label>
 <button disabled={busy||!valid||teamsChanged} onClick={()=>{if(window.confirm('Apply '+plan.by.get(g.a).t.abbr+' '+away+' at '+plan.by.get(g.h).t.abbr+' '+home+' to the standings?'))ctx.applyDailyResults({masterResult:row})}}>Record final</button>
 </div>)}
 </div>
}

function Batch({rows,ctx,plan,settings,save,busy,at,setAt,target}){
 const [text,input]=useState(''),[reuse,link]=useState(true)
 const result=useMemo(()=>{
  if(!text.trim())return null
  if(!Number.isInteger(+at)||at<1||at>rows.length+1)return {error:"Choose a valid insertion position."}
  try{return insertBatch(rows,text,ctx.numberedTeams,plan.anchor,at-1,reuse)}
  catch(error){return {error:error.message}}
 },[rows,text,ctx.numberedTeams,plan.anchor,at,reuse])
 const over=result&&!result.error?addedOverages(rows,result.added,ctx.teams,target):[];
 async function insert(){
  if(!result||result.error||busy)return
  const ok=await save({...settings,order:result.order,release:{start:+at,end:result.next,added:result.added.length},entries:[...(settings.entries||[]),...result.added]})
  if(ok){input('');setAt(result.next+1)}
 }
 return <div className="ms-batch">
 <div><small>SMB4 order · Away first</small>
 <textarea aria-label="Matchup list" value={text} onChange={e=>input(e.target.value)} placeholder={'CWS @ SF\nLAD SD\n12 24'}/>
 <p>One game per line. Paste codes or Daily Results team numbers. Use #1 to match a full list.</p></div>
 <div><label>Insert at # <input type="number" aria-label="Insert at" value={at} min="1" max={rows.length+1} onChange={e=>setAt(e.target.value)}/></label>
 <button onClick={()=>setAt(1)}>Start</button><button onClick={()=>setAt(rows.length+1)}>End</button>
 <div><label><input type="checkbox" checked={reuse} onChange={e=>link(e.target.checked)}/> Link existing games from here</label></div>
 <p>Each occurrence links once, in order. Uncheck for a new repeat series. {plan.by.get(plan.anchor)?.t.abbr} games always link.</p>
 <div role="status">{result?.error||(result?result.linked+' linked · '+result.added.length+' new':'No scores are applied on import.')}</div>
 {over.length>0&&<p className="pl-issue" role="status">Advisory: {over.map(r=>r.team.abbr+' will have '+r.total+'/'+target).join('; ')}. You can still save.</p>}
 <button className="ms-gold" disabled={busy||!result||!!result.error||!Number.isInteger(+at)||at<1||at>rows.length+1} onClick={insert}>Save batch</button></div>
 </div>
}

export default function MasterSchedule({ctx,openCalendar}){
 const {data,teams}=ctx,settings=scheduleSettings(data)
 const plan=useMemo(()=>makeLeaguePlan(data,teams),[data.games,data.leagueExtras,data.activeSeasonName,data.seasonHistory,teams])
 const rows=plan.master
 const [target,setTarget]=useAuditTarget(data.activeSeasonName);
 const resume=Math.min(rows.length+1,1+Math.max(settings.release?.end||0,rows.findLastIndex(g=>!g.num||g.f)+1))
 const [at,setAt]=useState(resume),[filter,show]=useState(''),[status,select]=useState('all'),[editor,edit]=useState('')
 const [message,report]=useState(''),[busy,lock]=useState(false),[history,remember]=useState([])
 const [corrections,setCorrections]=useState(()=>{try{return JSON.parse(localStorage.getItem('nmlb-schedule-corrections:'+data.activeSeasonName))||[]}catch{return []}});
 const undo=history[0]
 const list=useRef(null),saving=useRef(false)
 const [jump,go]=useState('')
 function jumpTo(number){
  if(!Number.isInteger(number)||number<1||number>rows.length)return
  select('all');show('');edit(rows[number-1].masterKey)
  requestAnimationFrame(()=>list.current?.querySelector('[data-position="'+number+'"]')?.scrollIntoView({block:'center'}))
 }
 const count=rows.filter(g=>g.f).length
 const code=id=>plan.by.get(id)?.t.abbr||'?'
 const visible=rows.filter(g=>(!filter||includesClub(g,filter))&&(status==='all'||(status==='final'?g.f:status==='undated'?g.d<0:!g.f)))
 async function save(next,restoring=false,patch={},options={}){
  if(!ctx.controlsUnlocked||saving.current)return false
  const leaguePlan={...next,season:data.activeSeasonName}
  if(!restoring&&!options.preservePublished)delete leaguePlan.published
  saving.current=true;lock(true);report('Saving…')
  try{
   const extras={...data.leagueExtras,...patch,leaguePlan}
   try{localStorage.setItem('NMLB-before-list-edit-'+data.activeSeasonName,JSON.stringify({settings,gameNightSchedule:data.leagueExtras.gameNightSchedule||{},finals:count}))}catch{}
   if(!await ctx.syncLeagueExtrasToFirebase(extras))throw Error()
   remember(old=>restoring?old.slice(1):patch.gameNightSchedule?[]:[{settings,finals:count},...old].slice(0,8))
   ctx.setData(prev=>({...prev,leagueExtras:{...prev.leagueExtras,...patch,leaguePlan}}))
   if(options.correction){const item={...options.correction,at:new Date().toISOString()};setCorrections(old=>{const next=[item,...old].slice(0,100);try{localStorage.setItem('nmlb-schedule-corrections:'+data.activeSeasonName,JSON.stringify(next))}catch{}return next})}
   report(options.keepEditor?'Teams corrected · game number kept · calendars updated':'Saved · calendars updated');if(!options.keepEditor)edit('')
   return true
  }catch{report('Sync failed. Check the connection and reload before editing.');return false}
  finally{saving.current=false;lock(false)}
 }
 async function apply(check){
  if(!ctx.controlsUnlocked||saving.current||check.error)return
  const g=check.game
  if(!window.confirm('Restore #'+g.restoredPosition+' • '+code(g.awayTeamId)+' '+g.awayScore+' at '+code(g.homeTeamId)+' '+g.homeScore+'? This updates history, run totals and list order. Keep a backup first.'))return
  saving.current=true;lock(true);report('Checking saved league…')
  try{
   if(!await ctx.syncHistoryRepair(check.patch))throw Error('Could not save. Refresh the league and check the connection.')
   ctx.setData(old=>({...old,games:check.patch.games,teams:check.patch.teams,leagueExtras:{...old.leagueExtras,leaguePlan:check.patch.leagueExtras.leaguePlan}}))
   remember([]);edit('');report('Restored #'+g.restoredPosition+' • standings preserved.')
  }catch(error){report(error.message)}
  finally{saving.current=false;lock(false)}
 }
 function move(key,to){
  const order=rows.map(keyOf),from=order.indexOf(key)
  if(from<0||from===to)return
  order.splice(from,1);order.splice(to,0,key)
  save({...settings,order})
 }
 const club=id=>{
  const abbr=code(id),c=getTeamColorsByAbbr(abbr)
  return <b style={{background:c.main,color:c.text,borderColor:c.border}}>{abbr}</b>
 }
 return <section className="ls711 ms-list">
 <header><div><small>NMLB Office / {data.activeSeasonName}</small><h2>Master Schedule</h2></div><div><h2>{rows.length} / {teams.length*target/2}</h2><small>{count} finals · {rows.length-count} upcoming</small></div></header>
 <progress max={teams.length*target/2} value={rows.length}/>
 <p>{code(plan.anchor)} games, reservations and recorded finals are already linked. Projections only fill the team calendars. List numbers follow SMB4. Dates target five games a week around fixed dates.</p>
 <div role="status">{message}</div>
 <HistoryCheck {...{ctx,plan,busy,apply,save,settings}}/>
 <button onClick={()=>{setAt(resume);list.current.closest('section').querySelector('.ms-batch textarea').focus()}}>Continue entry at #{resume}</button>
 <Batch {...{ctx,plan,settings,rows,save,busy,at,setAt,target}}/>
 <details open={ctx.featureId==='audit'||undefined}><summary>Schedule health · {rows.length} listed games</summary><ScheduleHealth {...{ctx,plan,target}} onTarget={setTarget} onFilter={id=>{show(id);select('all');requestAnimationFrame(()=>list.current?.scrollIntoView({block:'start'}))}} onJump={jumpTo}/></details>
 <details><summary>Local matchup correction history ({corrections.length})</summary>{corrections.map((r,i)=><p key={i}>#{r.position} · {r.from.map(code).join(' @ ')} → {r.to.map(code).join(' @ ')} · {String(r.at).slice(0,10)}</p>)}<small>Browser-local correction log; existing Undo List Edit remains separate.</small></details>
 <div className="ms-bar"><select aria-label="Filter club" value={filter} onChange={e=>show(e.target.value)}><option value="">All teams</option>{ctx.numberedTeams.map(t=><option key={t.id} value={t.id}>{t.listNumber} · {t.abbr}</option>)}</select>
 <select aria-label="Game status" value={status} onChange={e=>select(e.target.value)}><option value="all">All games</option><option value="final">Finals</option><option value="future">Upcoming</option><option value="undated">Needs date</option></select>
 <button onClick={()=>jumpTo(rows.find(g=>!g.f)?.position)}>Next game</button>
 <input type="number" min="1" max={rows.length} value={jump} onChange={e=>go(e.target.value)} aria-label="Jump to game number" placeholder="Game #" onKeyDown={e=>{if(e.key==='Enter')jumpTo(+jump)}}/>
 <button onClick={()=>jumpTo(+jump)}>Jump</button>
 <button disabled={busy||!undo||undo.finals!==count} onClick={()=>save(undo.settings,true)}>Undo list edit ({history.length})</button>
 </div>
 <label><input disabled={busy} type="checkbox" checked={!!settings.estimatePast} onChange={e=>save({...settings,estimatePast:e.target.checked})}/> Estimate missing dates for older finals</label>
 {plan.issues.length>0&&<details><summary>Schedule checks · {plan.issues.length}</summary>{plan.issues.map((v,i)=><p key={i}>{v}</p>)}</details>}
 <p>Drag rows or open a matchup to move it, correct its teams, change its date, select a promotion or record a score. Use + to insert above a row.</p>
 <div className="ms-scroll" ref={list}>
 {visible.map(g=>{
  const key=keyOf(g)
  return <React.Fragment key={key}><div className="ms-game" draggable={!busy} onDragStart={e=>e.dataTransfer.setData('text/plain',key)} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();move(e.dataTransfer.getData('text/plain'),g.position-1)}}>
   <button aria-label={'Insert before '+g.position} onClick={()=>{setAt(g.position);list.current.closest('section').querySelector('textarea').focus()}}>+</button>
   <button className="ms-line" data-position={g.position} aria-expanded={editor===key} onClick={()=>edit(editor===key?'':key)}>
   <span>#{g.position}</span>{club(g.a)}<span>@</span>{club(g.h)}
   <strong>{g.f?g.f.awayScore+'–'+g.f.homeScore+' F':g.time||'TBD'}</strong>
   <span>{g.estimated?'≈ ':''}{g.d<0?'Undated':dayLabel(g.d)}</span>
   <small>{g.num?code(plan.anchor)+' G'+g.num:g.kind} {g.promo?' · ★ '+g.promo:''}</small>
   </button></div>
   {editor===key&&<MatchEditor key={key+g.kind} {...{g,plan,settings,save,move,busy,openCalendar,ctx,target}}/>}
  </React.Fragment>
 })}
 {!visible.length&&<p>No matching games.</p>}
 </div></section>
}
