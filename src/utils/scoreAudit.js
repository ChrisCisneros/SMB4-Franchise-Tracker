import {makeLeaguePlan,scheduleSettings} from './leagueSchedule.js'

const n=x=>Number(x||0)
const fields=['wins','losses','runsScored','runsAllowed']
const seasonFinals=data=>(data.games||[]).filter(g=>g?.status==='Final'&&(g.gameType||'regular')==='regular'&&
 (g.seasonName===data.activeSeasonName||(!g.seasonName&&data.leagueExtras?.preparedSeason!==data.activeSeasonName))).reverse()

// Recount history independently of the list. A gap is evidence, not permission to change a record.
export function auditSeason(data,teams,plan){
 const finals=seasonFinals(data),issues=[],ids=new Set()
 const by=new Map(teams.map(t=>[t.id,{t,wins:0,losses:0,runsScored:0,runsAllowed:0}]))
 const linked=new Set(plan.master.filter(g=>g.f).map(g=>g.f.id))
 for(const g of finals){
  const a=by.get(g.awayTeamId),h=by.get(g.homeTeamId),x=Number(g.awayScore),y=Number(g.homeScore)
  if(!g.id||ids.has(g.id)){issues.push('A final has a missing or repeated ID.');continue}
  ids.add(g.id)
  if(!linked.has(g.id))issues.push('Unlinked final • '+g.awayTeamId+' at '+g.homeTeamId)
  if(!a||!h||a===h||x===y||![g.awayScore,g.homeScore].every(v=>v!=null&&v!==''&&Number.isInteger(+v)&&+v>=0)){
   issues.push('Check the result for '+g.awayTeamId+' at '+g.homeTeamId);continue
  }
  a.runsScored+=x;a.runsAllowed+=y;h.runsScored+=y;h.runsAllowed+=x
  ;(x>y?a:h).wins++;(x>y?h:a).losses++
 }
 const gaps=[]
 for(const c of by.values()){
  c.delta=Object.fromEntries(fields.map(k=>[k,n(c.t[k])-c[k]]))
  if(fields.some(k=>c.delta[k])||n(c.t.runDiff)!==n(c.t.runsScored)-n(c.t.runsAllowed))gaps.push(c)
 }
 const registered=new Set(plan.master.map(g=>g.masterKey))
 const orphan=(scheduleSettings(data).order||[]).filter(k=>!registered.has(k))
 if(orphan.length)issues.push(orphan.length+' saved list references no longer resolve.')
 const winner=gaps.filter(c=>c.delta.wins===1&&!c.delta.losses)
 const loser=gaps.filter(c=>c.delta.losses===1&&!c.delta.wins)
 const candidate=winner.length===1&&loser.length===1&&gaps.every(c=>!c.delta.wins&&!c.delta.losses||c===winner[0]||c===loser[0])?[loser[0].t,winner[0].t]:null
 return {finals,by,gaps,issues,candidate}
}

function orderedKeys(plan,finals){
 const links=new Map(plan.master.filter(g=>g.f).map(g=>[g.f.id,g.masterKey]))
 const keys=finals.map(g=>links.get(g.id))
 if(keys.some(k=>!k)||new Set(keys).size!==keys.length)throw Error('Check unlinked or duplicate finals first.')
 return keys
}
export function recordedOrder(plan,finals){
 return [...orderedKeys(plan,finals),...plan.master.filter(g=>!g.f).map(g=>g.masterKey)]
}

// Match the confirmed Season 5 sequence, with the missing row omitted.
const opening80='AZ 1 5 MIL,CWS 4 7 SF,HOU 5 3 LAA,DET 17 2 BOS,MIN 10 1 TB,STL 4 8 TEX,CLE 2 3 WSH,COL 8 2 TOR,LAD 2 1 MIA,BAL 1 4 PIT,CIN 15 2 SD,CHC 2 7 ATH,KC 2 5 PHI,NYY 2 5 SEA,ATL 8 2 NYM,HOU 0 2 LAA,AZ 3 16 SF,STL 0 3 ATH,WSH 2 1 PHI,MIL 0 3 NYY,TB 3 4 TOR,DET 2 3 MIN,PIT 5 2 TEX,LAD 7 5 CIN,CLE 0 4 SEA,COL 4 7 MIA,BAL 4 3 CWS,KC 1 6 SD,CHC 6 3 BOS,ATL 1 4 NYM,HOU 13 2 PHI,STL 5 3 AZ,TB 0 3 TOR,MIL 1 2 PIT,DET 8 7 MIN,ATL 2 7 WSH,LAA 3 2 SEA,CWS 2 3 ATH,TEX 2 4 BOS,BAL 10 1 LAD,CIN 2 7 NYY,KC 5 22 SF,COL 2 3 CHC,MIA 9 12 SD,CLE 7 4 NYM,ATL 10 6 WSH,TEX 10 6 PHI,LAA 3 8 SEA,TOR 9 3 ATH,LAD 2 8 DET,STL 8 3 HOU,BOS 2 5 MIN,NYY 2 9 BAL,KC 5 7 TB,PIT 11 6 CIN,MIL 10 4 NYM,CHC 4 6 AZ,CLE 7 12 COL,SF 6 7 MIA,CWS 3 2 SD,WSH 2 3 CHC,DET 2 10 HOU,CWS 0 4 MIN,MIA 5 3 ATH,TOR 6 4 TEX,LAA 5 2 PHI,BOS 6 1 AZ,NYY 8 7 BAL,SF 4 3 LAD,TB 6 3 STL,PIT 2 1 CIN,COL 2 1 ATL,SD 9 11 NYM,KC 3 4 CLE,MIL 9 5 SEA,PHI 1 4 PIT,CWS 7 8 MIN,DET 4 2 SD,COL 0 3 WSH,ATH 7 2 NYY'.split(',')
const signature=g=>[g.awayTeamId,g.awayScore,g.homeScore,g.homeTeamId].join(' ')
export function openingGap(data,audit){
 if(data.activeSeasonName!=='Season 5'||audit.finals.length<79)return false
 return opening80.every((s,i)=>i===19||signature(audit.finals[i<19?i:i-1])===s)
}

export function previewRepair(data,teams,plan,audit,input){
 const {a,h,align}=input
 const x=+input.x,y=+input.y,pos=+input.pos
 if(audit.issues.length)throw Error('Resolve the history warnings before restoring a game.')
 if(['Live','Delay','Warmup'].includes(data.currentGame?.status))throw Error('Finish the live game before repairing history.')
 if(!audit.candidate||!a||!h||a===h||a===plan.anchor||h===plan.anchor)throw Error('Select the two non-anchor clubs with a missing win and loss.')
 if(![input.x,input.y].every(v=>v!==''&&v!=null&&Number.isInteger(+v)&&+v>=0)||x===y)throw Error('Enter the confirmed final score, away first.')
 if(!Number.isInteger(pos)||pos<1||pos>audit.finals.length+1)throw Error('Choose a game number within the completed sequence.')
 if(audit.candidate[0].id!==(x<y?a:h)||audit.candidate[1].id!==(x>y?a:h))throw Error('Winner and loser must match the standing gaps.')
 if(audit.finals.some(g=>g.awayTeamId===a&&g.homeTeamId===h&&+g.awayScore===x&&+g.homeScore===y))throw Error('An identical final exists. Verify the series manually.')
 const exact=openingGap(data,audit)
 if(exact&&(pos!==20||a!=='MIL'||h!=='NYY'||x!==0||y!==3))throw Error('The verified Season 5 gap is #20 • MIL 0 at NYY 3.')
 const changes=[]
 const updated=data.teams.map(t=>{
  if(!t||![a,h].includes(t.id))return t
  const c=audit.by.get(t.id)
  const rf=c.runsScored+(a===t.id?x:y),ra=c.runsAllowed+(a===t.id?y:x)
  if(![c.runsScored,rf].includes(n(t.runsScored))||![c.runsAllowed,ra].includes(n(t.runsAllowed))||
   ![rf-ra,n(t.runsScored)-n(t.runsAllowed)].includes(n(t.runDiff)))throw Error('Run totals contain other discrepancies. Check '+t.abbr+' first.')
  changes.push({abbr:t.abbr,rf,ra,oldRF:n(t.runsScored),oldRA:n(t.runsAllowed),diff:rf-ra})
  return {...t,runsScored:rf,runsAllowed:ra,runDiff:rf-ra}
 })
 const before=audit.finals[pos-2],after=audit.finals[pos-1]
 const id='restored-'+encodeURIComponent(data.activeSeasonName).replaceAll('.','_')+'-'+pos+'-'+a+'-'+h
 if(data.games.some(g=>g.id===id))throw Error('Repair already recorded.')
 const key='final:'+id
 // No invented attendance, player decisions, extra innings, walk-off or league date.
 const game={id,seasonName:data.activeSeasonName,status:'Final',gameType:'regular',source:'historical-repair',quickEntry:true,
  awayTeamId:a,homeTeamId:h,awayScore:x,homeScore:y,winnerTeamId:x>y?a:h,loserTeamId:x>y?h:a,
  margin:Math.abs(x-y),totalRuns:x+y,inningsKnown:false,walkoffVerified:false,
  date:before?.date&&before.date===after?.date?before.date:'',gameNote:'Historical final • win and loss already counted',restoredPosition:pos}
 const games=[...data.games]
 const idx=after?games.indexOf(after)+1:before?games.indexOf(before):0
 games.splice(idx,0,game)
 const settings=scheduleSettings(data)
 const upcoming=plan.master.filter(g=>!g.f)
 const candidates=upcoming.filter(g=>g.a===a&&g.h===h&&g.kind==='Listed')
 const replacement=candidates.find(g=>g.masterKey===input.replace)
 if(input.replace&&!replacement)throw Error('The selected scheduled row has changed.')
 const remaining=upcoming.filter(g=>g!==replacement)
 const keys=orderedKeys(plan,audit.finals)
 keys.splice(pos-1,0,key)
 if(align&&exact&&keys.length===80){
  const sf=remaining.findIndex(g=>g.num===6&&g.a==='SF'&&g.h==='LAD')
  if(sf>=0)remaining.unshift(...remaining.splice(sf,1))
  const tb=remaining.findIndex(g=>g.a==='TB'&&g.h==='BAL')
  if(tb>=0)remaining.splice(1,0,...remaining.splice(tb,1))
 }
 const order=align?[...keys,...remaining.map(g=>g.masterKey)]:plan.master.filter(g=>g!==replacement).map(g=>g.masterKey)
 if(!align)order.splice(pos-1,0,key)
 const leaguePlan={...settings,order,entries:(settings.entries||[]).filter(e=>e.id!==replacement?.masterKey)}
 const extras={...data.leagueExtras,leaguePlan}
 const next={...data,games,teams:updated,leagueExtras:extras}
 const preview=makeLeaguePlan(next,updated.filter(t=>t?.id&&t.abbr))
 if([a,h].some(id=>preview.by.get(id).list.filter(g=>g.kind!=='Projected').length>40))throw Error('A club would exceed 40 games. Check for an existing unscored row.')
 if(preview.master[pos-1]?.f?.id!==id||preview.master.length!==order.length)throw Error('List validation failed. No changes were made.')
 return {changes,patch:{games,teams:updated,leagueExtras:extras},game,nextAnchor:preview.master.find(g=>!g.f&&g.num)?.position}
}
