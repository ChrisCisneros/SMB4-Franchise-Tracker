import {rankGames} from './raceWatch.js'
import {ceremonyDays,fixDates,promotions} from './leagueDates.js'
import {placeMaster} from './masterOrder.js'
import {buildSeasonCalendar,getCalendarAnchorTeam,inferredLeagueDayIndex,calendarGameMeta,SEASON_GAMES as target,SEASON_SLOTS as days} from './seasonCalendarUtils.js'

const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(),16777619);return h>>>0}
export const dayLabel=d=>'M'+(1+Math.floor(d/28))+' D'+(1+d%28)
export const includesClub=(g,id)=>g.a===id||g.h===id
export const scheduleSettings=data=>data.leagueExtras?.leaguePlan&&data.leagueExtras.leaguePlan.season===data.activeSeasonName?data.leagueExtras.leaguePlan:{season:data.activeSeasonName||'Season',pins:[]}
const promoName=p=>typeof p==='string'?p:p?.name||p?.title||p?.promoName||p?.label||p?.id||''
const pair=(a,b)=>JSON.stringify([a,b].sort())
const pct=t=>(Number(t.wins||0)+3)/(Number(t.wins||0)+Number(t.losses||0)+6)
const division=(a,b)=>a.division&&a.division===b.division&&a.league===b.league
const zones={SF:0,LAD:0,SD:0,SEA:0,ATH:0,OAK:0,LAA:0,AZ:1,ARI:1,COL:1,TEX:2,HOU:2,STL:2,CHC:2,CWS:2,MIL:2,MIN:2,KC:2}
const zone=t=>zones[t?.abbr]??3
export function makeLeaguePlan(data,teams,reuse=true,start=null){
 const slots=buildSeasonCalendar(data,teams),anchor=getCalendarAnchorTeam(data,teams)?.id
 const today=start??inferredLeagueDayIndex(data,teams),issues=[],games=[],undated=[],by=new Map(),history=new Map()
 const clubs=[...teams].sort((a,b)=>String(a.id).localeCompare(String(b.id),'en')).map(t=>{
  const c={t,id:t.id,home:0,away:0,dates:Array.from({length:days},()=>[]),list:[]}
  by.set(t.id,c);return c
 })
 const pool=clubs.filter(c=>c.id!==anchor),used=new Set()
 function add(g){
  const a=by.get(g.a),h=by.get(g.h)
  if(!a||!h||a===h){issues.push('Unknown or identical clubs on '+dayLabel(g.d));return}
  a.away++;h.home++
  if(g.kind==="Projected")for(const c of [a,h])c.weeks[Math.floor(g.d/7)]++
  for(const c of [a,h]){
   c.list.push(g)
   if(g.d>=0)c.dates[g.d].push(g)
  }
  const k=pair(g.a,g.h);history.set(k,(history.get(k)||0)+1)
  if(g.d<0){if(g.f)undated.push(g)}else games.push(g)
 }
 function final(f,d,num){
  if(used.has(f.id||f))return
  used.add(f.id||f)
  add({a:f.awayTeamId,h:f.homeTeamId,d,f,num,kind:'Final',promo:promoName(f.promotion),time:f.scheduledFirstPitch})
 }
 if(teams.length!==30)issues.push('Expected 30 clubs. Found '+teams.length+'.')
 if(!anchor)issues.push('Choose a valid calendar anchor before planning.')
 let missing=target-slots.reduce((n,x)=>n+x.gameNumbers.length,0)
 for(const s of slots)s.gameNumbers.forEach((num,i)=>{
  const f=[s.result,...s.extraResults][i],entry=[s.schedule,...s.extraSchedules][i]
  if(f){final(f,s.slotIndex,num);return}
  const opp=teams.find(t=>t.abbr?.toUpperCase()===entry?.opponentAbbr?.toUpperCase())?.id
  if(!anchor||!opp||opp===anchor){missing++;return}
  const away=entry.location==='away'
  add({d:s.slotIndex,a:away?anchor:opp,h:away?opp:anchor,kind:'Master',time:calendarGameMeta(data,num).startTime,promo:promoName(s.gamePromos[i]),num})
 })
 if(missing)issues.push(missing+' master games need dates or opponents. Complete the master calendar for a full draw.')
 const finals=(data.games||[]).filter(f=>f.status==='Final'&&(!f.gameType||f.gameType==='regular')&&(f.seasonName===data.activeSeasonName||(!f.seasonName&&data.leagueExtras?.preparedSeason!==data.activeSeasonName)))
 for(const f of [...finals].reverse().sort((a,b)=>(a.finalSequence||0)-(b.finalSequence||0))){
   const d=Number.isInteger(f.leagueSlot)&&f.leagueSlot>=0&&f.leagueSlot<days?f.leagueSlot:-1
   final(f,d)
 }
 const settings=scheduleSettings(data),pins=settings.pins||[]
 for(const p of [...pins].sort((a,b)=>String(a.time).localeCompare(String(b.time)))){
  if(!Number.isInteger(p.d)||p.d<0||p.d>=days||includesClub(p,anchor)||!by.has(p.a)||!by.has(p.h)||p.a===p.h){issues.push('Invalid reservation. Review overrides.');continue}
  const date=by.get(p.a).dates[p.d]
  const actual=date.find(g=>g.f&&g.h===p.h&&!g.pin&&(!g.f.masterKey||g.f.masterKey==='pin:'+p.id))
  if(actual){actual.pin=p.id;actual.promo=actual.promo||p.promo;continue}
  if([p.a,p.h].some(id=>by.get(id).dates[p.d].some(g=>g.a!==p.a||g.h!==p.h)||by.get(id).dates[p.d].length>=2)){
    issues.push(dayLabel(p.d)+' • A final conflicts with a reservation. Review overrides.');continue
  }
  add({...p,kind:'Locked'})
 }
 const exclusive=ceremonyDays(data,slots)
 const master=placeMaster({exclusive,settings,by,anchor,games,undated,today,issues,add,recorded:new Map([...finals].reverse().map((g,i)=>[g.id,i])),seed:data.activeSeasonName||'Season'})
 // Allocate directed home and road quotas. Never add games for the calendar anchor.
 let demand=0
 for(const c of pool){
  c.left=Math.max(0,target-c.home-c.away)
  c.host=Math.max(0,Math.min(c.left,target/2-c.home))
  demand+=c.left
 }
 let delta=Math.floor(demand/2)-pool.reduce((n,c)=>n+c.host,0)
 while(delta){
  const c=pool.filter(t=>delta>0?t.host<t.left:t.host>0).sort((a,b)=>Math.sign(delta)*(a.home+a.host-b.home-b.host))[0]
  if(!c)break
  c.host+=Math.sign(delta);delta-=Math.sign(delta)
 }
 for(const c of pool)c.road=c.left-c.host
 // Carry forward untouched pairings after daily entry. Relax projections if the remaining draw is impossible.
 const previous=scheduleSettings(data).draw||[]
 let reused=0
 if(reuse&&anchor)for(const [d,aid,hid] of previous){
  const a=by.get(aid),h=by.get(hid)
  if(!Number.isInteger(d)||exclusive.has(d)||!a?.road||!h?.host||a===h||d<today||d>=days||a.dates[d].length||h.dates[d].length)continue
  if(pool.some(c=>c.left-Number(c===a||c===h)>Math.floor(demand/2)-1))continue
  add({d,a:aid,h:hid,kind:'Projected'})
  a.left--;h.left--;a.road--;h.host--;demand-=2;reused++
 }
 const seed=data.activeSeasonName||'NMLB'
 const costs=pool.map(a=>pool.map(h=>({a,h,key:pair(a.id,h.id),bonus:division(a.t,h.t)?5:0,noise:hash(seed+a.id+'@'+h.id)})))
 // Most constrained clubs first. Leave enough other teams to fill both sides of every remaining game.
 for(let n=Math.floor(demand/2);anchor&&n>0;n--){
  const heavy=pool.filter(c=>c.left>=n)
  let best=-Infinity,pick
  for(const row of costs){
   if(!row[0].a.road)continue
   for(const item of row){
    const {a,h,key,bonus,noise}=item
    if(!h.host||a===h||heavy.some(c=>a!==c&&h!==c))continue
    const met=history.get(key)||0
    const score=(a.left+h.left)*6+a.road+h.host+bonus-met*7+((noise^Math.imul(n,2654435761))>>>0)%19
    if(score>best){best=score;pick=item}
   }
  }
  if(!pick)break
  const {a,h,noise}=pick
  let d=-1,min=Infinity
  for(let i=today;i<days;i++){
   if(exclusive.has(i))continue;
   const ad=a.dates[i],hd=h.dates[i]
   if(ad.length||hd.length){
    if(ad.length!==1||hd.length!==1||ad[0]!==hd[0]||ad[0].kind!=='Projected')continue
   }
   const prev=a.dates[i-1]?.[0],next=a.dates[i+1]?.[0]
   const series=prev?.h===h.id&&prev.a===a.id||next?.h===h.id&&next.a===a.id
   const week=Math.floor(i/7)
   const busy=(a.weeks[week]>=5?1:0)+(h.weeks[week]>=5?1:0)
   const cost=busy*70+ad.length*500+(series?-36:0)+((Math.imul(noise+i,2246822519)>>>0)%31)+
     (a.dates[i-1]?.length&&a.dates[i-2]?.length&&a.dates[i-3]?.length?15:0)+
     (h.dates[i-1]?.length&&h.dates[i-2]?.length&&h.dates[i-3]?.length?15:0)
   if(cost<min){min=cost;d=i}
  }
  if(d<0){
   // No shared open day. Move a provisional game to a mutually free day.
   for(let i=today;i<days&&d<0;i++){
    if(exclusive.has(i))continue;
    const busy=[...a.dates[i],...h.dates[i]]
    if(busy.length!==1||busy[0].kind!=='Projected')continue
    const g=busy[0],u=by.get(g.a),v=by.get(g.h)
    if(u.dates[i].length!==1||v.dates[i].length!==1)continue
    const j=u.dates.findIndex((r,k)=>k>=today&&!exclusive.has(k)&&!r.length&&!v.dates[k].length)
    if(j<0)continue
    for(const c of [u,v]){c.dates[i]=[];c.dates[j].push(g)}
    g.d=j;d=i
   }
  }
  if(d<0)break
  add({d,a:a.id,h:h.id,kind:'Projected'})
  a.road--;h.host--;a.left--;h.left--
  // Extend selected visits in one direction so road clubs can stay overnight.
  const span=noise%5===0?1:noise%3===0?3:2
  const direction=d+1<days&&!a.dates[d+1].length&&!h.dates[d+1].length?1:-1
  for(let j=1;j<span&&n>2&&a.road&&h.host;j++){
   const next=d+j*direction
   if(next<today||next>=days||exclusive.has(next)||a.dates[next].length||h.dates[next].length)break
   if(pool.some(c=>c!==a&&c!==h&&c.left>n-2))break
   add({d:next,a:a.id,h:h.id,kind:'Projected'})
   a.road--;h.host--;a.left--;h.left--;n--
  }
 }
 if(reused&&pool.reduce((n,c)=>n+c.left,0)>1)return makeLeaguePlan(data,teams,false,start)
 fixDates({games,by,today,settings,issues,exclusive,label:dayLabel})
 // Recheck after the shared-date pass. SMB4 order always drives scoring.
 if(settings.order?.length){
  const last=new Map()
  for(const g of master)if(g.d>=0){
   if([g.a,g.h].some(id=>last.get(id)>g.d))issues.push('#'+g.position+' • Calendar date falls before an earlier matchup. SMB4 entry order is preserved.')
   for(const id of [g.a,g.h])last.set(id,g.d)
  }
 }
 promotions({clubs,anchor,settings,data,issues})
 games.sort((a,b)=>a.d-b.d)
 for(const c of clubs){
  if(c.list.length!==target||c.home!==target/2)issues.push(c.t.abbr+' • '+c.home+' home / '+c.away+' road')
  let last=-1,park=c.t,load=0
  c.dates.forEach((row,d)=>{
   if(row.length>2||row.length===2&&(row[0].h!==row[1].h||row[0].a!==row[1].a))issues.push(c.t.abbr+' • check '+dayLabel(d))
   for(const g of row){
    const venue=by.get(g.h).t,rest=last<0?0:Math.max(0,d-last-1),travel=park.id===venue.id?0:1+Math.abs(zone(park)-zone(venue))
    load=Math.max(0,Math.min(100,load+6+travel*4-rest*23-(rest?0:3)))
    g[c.id===g.h?'homeTrip':'awayTrip']={rest,travel,load,from:park.abbr}
    last=d;park=venue
   }
  })
 }
  const seasonNo=v=>Number(String(v||'').match(/\d+/)?.[0]||0)
 const meetings=new Map(),seenHistory=new Set()
 for(const f of [...finals,...(data.seasonHistory||[]).flatMap(s=>(s.games||[]).map(g=>({...g,seasonName:g.seasonName||s.seasonName||s.name})))]){
  if(f.status!=='Final'||seenHistory.has(f.id||f))continue
  seenHistory.add(f.id||f)
  const key=pair(f.awayTeamId,f.homeTeamId)
  const age=f.seasonName?Math.max(0,seasonNo(data.activeSeasonName)-seasonNo(f.seasonName)):0
  meetings.set(key,(meetings.get(key)||0)+(.72**age)*(1+Number(Math.abs(f.homeScore-f.awayScore)<=2)+3*Number(f.gameType==='playoff')))
 }
 for(const g of games){
  const a=by.get(g.a).t,h=by.get(g.h).t
  const dh=by.get(g.h).dates[g.d],first=dh[0]===g
  if(!g.time&&!g.f)g.time=dh.length>1?(first?(dh[1].time==='13:05'?'11:00':'13:05'):(dh[0].time==='19:05'?'20:05':'19:05')):g.d%7>=5?'14:10':'19:05'
  g.heat=(meetings.get(pair(g.a,g.h))||0)+(division(a,h)?5:0)
  g.odds=Math.round(Math.max(15,Math.min(85,54+(pct(h)-pct(a))*55+(g.awayTrip.load-g.homeTrip.load)*.08)))
  const weather=hash(seed+g.h+g.a+g.d)%12
  g.forecast=weather===0?'Rain risk':weather<3?'Hot':weather<6?'Overcast':'Clear'
  g.demand=Math.min(99,Math.round(29+(weather===0?-8:weather<3?-2:0)+45*pct(h)+15*pct(a)+Math.min(16,g.heat)+(g.promo?12:0)+(g.d%7>=5?8:0)))
 }
 // Season carryover fades. A recent close series matters more than an old rout.
 const races=rankGames(teams,games,by,today)
 return {release:settings.release,races,exclusive,master,games,clubs,by,issues,undated,anchor,today,slots,pins}
}
