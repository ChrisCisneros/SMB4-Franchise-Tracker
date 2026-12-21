import React,{useMemo,useState} from 'react'
import {auditSeason,openingGap,previewRepair,recordedOrder} from '../utils/scoreAudit'

function Restore({ctx,plan,audit,busy,apply}){
 const [loser,winner]=audit.candidate
 const known=openingGap(ctx.data,audit)
 const [input,set]=useState({a:loser.id,h:winner.id,x:known?'0':'',y:known?'3':'',pos:known?'20':'',align:known,replace:''})
 const change=patch=>set(old=>({...old,...patch}))
 const possible=plan.master.filter(g=>g.kind==='Listed'&&g.a===input.a&&g.h===input.h)
 const check=useMemo(()=>{
  try{return previewRepair(ctx.data,ctx.teams,plan,audit,input)}
  catch(error){return {error:error.message}}
 },[plan,audit,input,ctx.data,ctx.teams])
 return <div className="hc-repair"><h3>{known?'Season 5 · Restore game #20':'Restore an already-counted final'}</h3>
 <p>{known?'The 79 recorded scores match the opening sequence with MIL at NYY missing.':'Only use this when the win and loss already count. Verify the matchup and score against SMB4.'}</p>
 <label>Game # <input type="number" min="1" max={audit.finals.length+1} value={input.pos} disabled={known} onChange={e=>change({pos:e.target.value})}/></label>
 <label>{plan.by.get(input.a).t.abbr} away <input type="number" min="0" value={input.x} disabled={known} onChange={e=>change({x:e.target.value})}/></label>
 <label>{plan.by.get(input.h).t.abbr} home <input type="number" min="0" value={input.y} disabled={known} onChange={e=>change({y:e.target.value})}/></label>
 {!known&&<button onClick={()=>change({a:input.h,h:input.a,x:input.y,y:input.x,replace:''})}>Swap venues</button>}
 {!!possible.length&&<div><select aria-label="Matching listed game" value={input.replace} onChange={e=>change({replace:e.target.value})}><option value="">Keep future meetings</option>{possible.map(g=><option key={g.masterKey} value={g.masterKey}>Replace unscored row #{g.position}</option>)}</select></div>}
 <p><label><input type="checkbox" checked={input.align} onChange={e=>change({align:e.target.checked})}/> Restore recorded order for all finals{known&&audit.finals.length===79?' and put SF at LAD before TB at BAL':''}</label></p>
 {check.error?<p role="status">{check.error}</p>:<>
 <small>Preview · no changes yet</small>
 {check.changes.map(c=><p key={c.abbr}><strong>{c.abbr}</strong> · Runs scored {c.oldRF} → {c.rf} · Allowed {c.oldRA} → {c.ra} · Differential {c.diff}</p>)}
 <p>Wins, losses and streaks stay unchanged. {check.nextAnchor?'Next '+plan.by.get(plan.anchor).t.abbr+' game at #'+check.nextAnchor+'.':''} No live game or attendance will be created.</p>
 <button className="ms-gold" disabled={busy||!ctx.controlsUnlocked} onClick={()=>apply(check)}>Apply historical repair</button>
 </>}
 </div>
}

export default function HistoryCheck({ctx,plan,busy,apply,save,settings}){
 const audit=useMemo(()=>auditSeason(ctx.data,ctx.teams,plan),[plan,ctx.teams,ctx.data.games,ctx.data.activeSeasonName])
 const warnings=audit.issues.length+audit.gaps.length
 const order=audit.issues.length?null:recordedOrder(plan,audit.finals)
 const moved=order?.filter((k,i)=>k!==plan.master[i]?.masterKey).length
 const recent=audit.finals.filter(g=>g.source==='historical-repair')
 return <section className="hc-box">
 <small>Automatic history check · {audit.finals.length} regular season finals</small>
 {warnings?<><h3>Review {audit.gaps.length} club records · {audit.issues.length} list warnings</h3>
 {audit.issues.map((v,i)=><p key={i}>{v}</p>)}
 {audit.gaps.map(c=><p key={c.t.id}><b>{c.t.abbr}</b> · Standings {c.t.wins}–{c.t.losses} / Finals {c.wins}–{c.losses} · Runs for and against {c.t.runsScored||0}/{c.t.runsAllowed||0} vs {c.runsScored}/{c.runsAllowed}</p>)}
 {audit.candidate&&!audit.issues.length&&<Restore key={audit.candidate.map(t=>t.id).join('-')} {...{audit,ctx,plan,busy,apply}}/>}</>:<h3>Standings and run totals match recorded finals</h3>}
 {!!moved&&<details><summary>Review recorded order · {moved} rows would move</summary>
 <p>Place all finals first, oldest entry to newest. Future games keep their relative order. This uses entry order, which can differ from the game’s schedule.</p>
 <button disabled={busy} onClick={()=>save({...settings,order})}>Use recorded order</button></details>}
 {!!recent.length&&<details><summary>Restored results · {recent.length}</summary>{recent.map(g=><p key={g.id}>#{g.restoredPosition} · {g.awayTeamId} {g.awayScore} at {g.homeTeamId} {g.homeScore} · Standings already counted</p>)}</details>}
 </section>
}
