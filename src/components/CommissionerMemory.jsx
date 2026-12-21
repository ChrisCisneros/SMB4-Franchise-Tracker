import React,{useEffect,useMemo,useState} from 'react'
import {auditSeason} from '../utils/scoreAudit'
import {makeLeaguePlan} from '../utils/leagueSchedule'
import './MemoryDesk.css'

function copies(snapshot){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('nmlb-season-recovery',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('copies',{keyPath:'stamp'})
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('copies','readwrite'),store=tx.objectStore('copies')
   let rows=[]
   const read=store.getAll()
   read.onsuccess=()=>{
    rows=read.result.reverse()
    if(snapshot&&snapshot.key!==rows[0]?.key){
     store.put(snapshot);rows.unshift(snapshot)
     for(const old of rows.splice(4))store.delete(old.stamp)
    }
   }
   tx.oncomplete=()=>{db.close();resolve(rows)}
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
// Avoid serializing a running game on every pitch. Only checkpoint settled changes.
export function Checkpoints({data,enabled}){
 const e=data.leagueExtras||{}
 const n=data.games?.length||0
 useEffect(()=>{
  if(!enabled||!data.activeSeasonName||!data.teams?.length||!n||!window.indexedDB)return
  const timer=setTimeout(()=>{
   const key=[data.activeSeasonName,n,data.games[0]?.id,data.seasonHistory?.length,e.leaguePlan?.order?.length,e.seasonDayIndex,data.teams.map(t=>[t.wins,t.losses,t.runDiff].join('/')).join('.')].join(':')
   copies({key,stamp:Date.now(),data:JSON.stringify(data)}).then(()=>window.dispatchEvent(new Event('nmlb-copy'))).catch(()=>{})
  },2500)
  return ()=>clearTimeout(timer)
 },[enabled,data.activeSeasonName,data.games,data.teams,data.seasonHistory,e.leaguePlan,e.seasonDayIndex])
 return null
}
function download(row){
 const url=URL.createObjectURL(new Blob([row.data],{type:'application/json'})),a=document.createElement('a')
 a.download='NMLB-recovery-'+row.stamp+'.json';a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
export function OfficeMemory({ctx}){
 const {data,teams}=ctx
 const [text,write]=useState(''),[message,report]=useState(''),[rows,show]=useState([]),[saving,busy]=useState(false)
 const issues=useMemo(()=>{
  const p=makeLeaguePlan(data,teams),audit=auditSeason(data,teams,p)
  return [...audit.gaps.map(g=>g.t.abbr+' · Standings and final logs differ'),...audit.issues,...p.issues]
 },[data.games,data.leagueExtras,data.activeSeasonName,teams])
 useEffect(()=>{
  function load(){copies().then(show).catch(()=>report('Local checkpoints unavailable on this device.'))}
  load();window.addEventListener('nmlb-copy',load);return ()=>window.removeEventListener('nmlb-copy',load)
 },[])
 async function publish(value){
  if(!ctx.controlsUnlocked||saving)return
  busy(true)
  const commissionerBulletin={text:value,season:data.activeSeasonName}
  try{
   if(!await ctx.syncLeagueExtrasToFirebase({...data.leagueExtras,commissionerBulletin}))throw Error()
   ctx.setData(d=>({...d,leagueExtras:{...d.leagueExtras,commissionerBulletin}}))
   write('');report(value?'Published to Dashboard and Network.':'Announcement removed.')
  }catch{report('Could not sync announcement.')}finally{busy(false)}
 }
 return <details className="mem713"><summary>Commissioner desk · {issues.length} checks to review · announcements &amp; recovery</summary>
 {issues.slice(0,8).map((x,i)=><p key={i}>{x}</p>)}
 {issues.length>0&&<p>Open Master Schedule for detailed checks. No automatic corrections.</p>}
 <div className="mem-tools"><input aria-label="Commissioner announcement" value={text} maxLength={240} placeholder="Season announcement" onChange={e=>write(e.target.value)}/><button disabled={saving||!text.trim()} onClick={()=>publish(text.trim())}>Publish</button><button disabled={saving} onClick={()=>publish('')}>Clear bulletin</button></div>
 <p role="status">{message}</p><small>Local recovery · last four league checkpoints on this browser</small>
 <p>Download a JSON copy for manual recovery. Export a separate backup before major edits.</p>
 {rows.map(r=><button key={r.stamp} onClick={()=>download(r)}>{new Date(r.stamp).toLocaleString()}</button>)}</details>
}
