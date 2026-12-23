// The list holds references, never copies of scores. Real results remain in data.games.
export const keyOf=g=>g.masterKey||(g.num?'sf:'+g.num:g.f?.masterKey||(g.pin?'pin:'+g.pin:g.f?'final:'+g.f.id:'pin:'+g.id))
const hash=s=>Array.from(s).reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261)
const sides=g=>[g.a,g.h]
export function placeMaster({exclusive,settings,by,anchor,games,undated,today,issues,add,seed,recorded}){
 const published=new Map((settings.published||[]).map(([key,d,promo,time])=>[key,{d,promo,time}]))
 const entries=settings.entries||[],fixed=[...games,...undated],map=new Map(),order=settings.order||[]
 for(const g of fixed){
  let key=keyOf(g)
  if(map.has(key))key='final:'+(g.f?.id||map.size)
  g.masterKey=key
  map.set(key,g)
 }
 for(const e of entries){
  const g=map.get(e.id)
  if(g?.f)continue
  if(!by.has(e.a)||!by.has(e.h)||e.a===e.h||sides(e).includes(anchor)){
   issues.push('A listed game uses an unavailable club or the master club.');continue
  }
  map.set(e.id,{...e,masterKey:e.id,kind:'Listed',d:-1})
 }
 const rows=[]
 for(const k of order)if(map.has(k)){rows.push(map.get(k));map.delete(k)}
 const extra=[...map.values()].sort((a,b)=>{
  if(a.f&&b.f)return recorded.get(a.f.id)-recorded.get(b.f.id)
  return Number(!!b.f)-Number(!!a.f)||a.d-b.d
 })
 // Insert newly reported results before the next unplayed matchup.
 if(!rows.length)rows.push(...extra)
 else for(const g of extra){
  const i=rows.findIndex(r=>!r.f&&(g.f||r.d>g.d))
  rows.splice(i<0?rows.length:i,0,g)
 }
 // Walk backwards first. Each club must have room to reach its next locked game.
 const last=new Map(),counts=new Map(),future=new Map(),limits=new Map(),reserved=new Map()
 for(const g of rows){
  const day=settings.edits?.[g.masterKey]?.day
  if(g.d<0&&Number.isInteger(day)&&day>=0&&day<56){
   for(const id of sides(g)){
    if(!reserved.has(id))reserved.set(id,new Map())
    reserved.get(id).set(day,g)
   }
  }
 }
 for(const g of [...rows].reverse()){
  const end=Math.min(...sides(g).map(id=>(future.get(id)??56)-1))
  const pin=settings.edits?.[g.masterKey]?.day
  limits.set(g,end)
  if(g.f&&g.d<0&&!settings.estimatePast&&!Number.isInteger(pin))continue
  const latest=g.d>=0?g.d:Number.isInteger(pin)?pin:Math.max(g.f?0:today,end)
  for(const id of sides(g))future.set(id,latest)
 }
 for(const c of by.values()){
  c.weeks=Array.from({length:8},(_,w)=>c.dates.slice(w*7,w*7+7).reduce((n,x)=>n+x.length,0))
 }
 const finalCounts=new Map([...by].map(([id,c])=>[id,c.list.filter(g=>g.f).length]))
 for(const [index,g] of rows.entries()){
  g.position=index+1
  const key=g.masterKey,clubs=sides(g).map(id=>by.get(id))
  if(!clubs.every(Boolean))continue
  const pref=settings.edits?.[key]||{},prior=published.get(key)
  const listed=g.kind==='Listed',legacy=g.f&&g.d<0
  const n=clubs.map(c=>counts.get(c.id)||0)
  const upper=limits.get(g)
  if(listed||legacy&&(settings.estimatePast||Number.isInteger(pref.day))){
   const start=legacy?0:today,end=legacy?today:55
   const preferred=Number.isInteger(pref.day)?pref.day:null
   const desired=legacy?Math.round(today*Math.max(...clubs.map((c,i)=>n[i]/Math.max(1,finalCounts.get(c.id))))):Math.floor((n[0]+n[1])*.7)
   let best=Infinity,chosen=-1
   for(let d=start;d<=end;d++){
    if(preferred!==null&&d!==preferred)continue
    const ceremony=exclusive?.get(d);
    if(preferred===null&&ceremony&&(!sides(g).includes(ceremony.champ||ceremony)||(ceremony.runnerUp&&!sides(g).includes(ceremony.runnerUp))))continue
    if(preferred===null&&clubs.some(c=>reserved.get(c.id)?.has(d)))continue
    const [a,h]=clubs.map(c=>c.dates[d])
    const dh=a.length===1&&h.length===1&&a[0]===h[0]&&a[0].a===g.a&&a[0].h===g.h&&a[0].kind!=='Master'&&a[0].kind!=='Locked'&&(!a[0].f||!!g.f||a[0].f.masterKey?.startsWith('list:'))&&(!a[0].time||!pref.time||a[0].time!==pref.time)
    if((a.length||h.length)&&!dh)continue
    const w=Math.floor(d/7),over=clubs.reduce((v,c)=>v+Math.max(0,c.weeks[w]-4),0)
    const early=clubs.reduce((v,c)=>v+Math.max(0,(last.get(c.id)??-1)-d),0)
    const cost=(prior?.d===d?-100000:0)+over*12+early*500+Math.max(0,d-upper)*200+Math.abs(d-desired)*3+
     (dh?(hash(seed+key)%7===0?0:19):0)+(hash(key+d)%11)/6
    if(cost<best){best=cost;chosen=d}
   }
   if(chosen<0&&preferred!==null)issues.push('#'+g.position+' • reserved date is unavailable.')
   if(chosen<0&&listed)issues.push('#'+g.position+' • needs an open date.')
   g.d=chosen
   if(listed){

    g.promo=pref.promo??prior?.promo??''
    g.published=!!prior&&prior.d===chosen
    g.time=pref.time||(g.published?prior.time:'')
    add(g)
   }else if(chosen>=0){
    undated.splice(undated.indexOf(g),1);games.push(g)
    for(const c of clubs)c.dates[chosen].push(g)
    g.estimated=preferred===null
   }
   if(chosen>=0)for(const c of clubs)c.weeks[Math.floor(chosen/7)]++
  }
  for(const c of clubs){
   counts.set(c.id,(counts.get(c.id)||0)+1)
   if(g.d>=0)last.set(c.id,g.d)
  }
 }
 return rows
}

// A batch can include previously recorded games. Match each occurrence at most once.
export function insertBatch(rows,raw,teams,anchor,at,reuse){
 const codes=new Map()
 for(const t of teams){
  codes.set(t.abbr.toUpperCase(),t.id)
  if(t.listNumber!=null)codes.set(String(t.listNumber),t.id)
 }
 const parts=raw.trim().split(/[;\n]+/).filter(x=>x.trim())
 if(!parts.length)throw Error('Enter one matchup per line.')
 const available=rows.slice(at),incoming=[],added=[]
 let linked=0
 for(const [i,line] of parts.entries()){
  const tokens=line.trim().toUpperCase().split(/[\s,@]+/).filter(Boolean)
  const [a,h]=tokens.map(t=>codes.get(t))
  if(tokens.length!==2||!a||!h||a===h)throw Error('Line '+(i+1)+' needs two different team codes or numbers, away first.')
  const locked=a===anchor||h===anchor
  const j=(reuse||locked)?available.findIndex(g=>g.a===a&&g.h===h):-1
  if(j>=0){incoming.push(available.splice(j,1)[0]);linked++;continue}
  if(locked)throw Error('Line '+(i+1)+' has no matching master game at or below this position. Check Calendars or move the insertion point.')
  const e={id:'list:'+crypto.randomUUID(),a,h}
  added.push(e);incoming.push({...e,masterKey:e.id})
 }
 const result=[...rows.slice(0,at),...incoming,...available]
 const totals=new Map()
 for(const g of result)for(const id of sides(g))totals.set(id,(totals.get(id)||0)+1)
 const over=teams.find(t=>totals.get(t.id)>40)
 if(over)throw Error(over.abbr+' would exceed 40 games. Check repeat series and the insertion point.')
 return {order:result.map(keyOf),added,linked,next:at+incoming.length}
}

// Correct an unplayed list row in place; its identity and order never change.
export function correctListedMatchup(settings,game,teams,anchor,a,h){
 const key=keyOf(game),entries=settings.entries||[]
 if(game.f||game.num||game.kind!=='Listed'||!entries.some(e=>e.id===key))throw Error('Only unplayed listed games can be corrected here.')
 const valid=new Set(teams.map(t=>t.id))
 if(!valid.has(a)||!valid.has(h)||a===h)throw Error('Choose two different teams.')
 if(a===anchor||h===anchor)throw Error('Games involving the calendar club must be changed in Calendars.')
 if(a===game.a&&h===game.h)return settings
 const next={...settings,entries:entries.map(e=>e.id===key?{...e,a,h}:e)}
 // Keep other published dates stable; the changed pairing must find a legal date.
 // A manual date, time or promotion (settings.edits) remains attached to the row.
 if(Array.isArray(settings.published))next.published=settings.published.filter(row=>row[0]!==key)
 return next
}
