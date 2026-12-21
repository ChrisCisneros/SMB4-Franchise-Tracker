export const legacyDayName = name => String(name || '').replace(/founders[’']? day/gi, 'Legacy Day');
export const holidays={0:'Opening Day',12:"NMLB Legacy Day",27:'First half finale',28:'Second half opener',55:'Closing Day'}
const sides=g=>[g.a,g.h]
const hash=s=>Array.from(s).reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261)
export function titleYears(data,id){
 const years={ws:[],league:[]}
 for(const s of data.seasonHistory||[]){
  const b=s.playoffBracket,y=String(s.name||'').replace(/^Season /i,'S')
  if(!y||!id)continue
  if((s.championTeamId||b?.finals?.winnerTeamId)===id)years.ws.push(y)
  else if([b?.al?.lc?.winnerTeamId,b?.nl?.lc?.winnerTeamId].includes(id))years.league.push(y)
 }
 return years
}
export function ceremonyDays(data,slots){
 const last=data.seasonHistory?.[0],champ=last?.championTeamId||last?.playoffBracket?.finals?.winnerTeamId
 const finals=last?.playoffBracket?.finals;
 const runnerUp=last?.runnerUpTeamId||finals?.loserTeamId||[finals?.awayTeamId,finals?.homeTeamId].find(id=>id&&id!==champ);
 const map=new Map()
 for(const c of data.leagueExtras?.ceremonies||[]){
  if(!champ||c.teamId!==champ||c.seasonName!==data.activeSeasonName||!/ring|banner|championship-opening/i.test(c.type))continue
  const d=slots.find(s=>s.gameNumbers.includes(+c.gameNumber))?.slotIndex
  if(Number.isInteger(d))map.set(d,runnerUp&&runnerUp!==champ?{champ,runnerUp}:champ)
 }
 return map
}
// Reserve a matching of existing fixtures for each shared date. Never change a pairing.
export function fixDates({games,by,today,settings,issues,exclusive,label}){
 const held=new Set(),movable=g=>!held.has(g)&&!Number.isInteger(settings.edits?.[g.masterKey]?.day)&&(g.estimated||g.kind==='Listed'||g.kind==='Projected')
 const move=(g,d)=>{
  for(const id of sides(g)){
   const c=by.get(id)
   c.dates[g.d]=c.dates[g.d].filter(x=>x!==g)
   c.dates[d].push(g)
  }
  g.d=d;g.published=false
 }
 const inversions=(g,k)=>g.position?sides(g).reduce((sum,id)=>sum+by.get(id).list.filter(other=>other.position&&other.d>=0&&(other.position-g.position)*(other.d-k)<0).length,0):0
 const relocate=(g,skip,repair=false)=>{
  const clubs=sides(g).map(id=>by.get(id))
  let best=-1,cost=repair?inversions(g,g.d)*1000:Infinity
  for(let k=g.f?0:today;k<=(g.f?today:55);k++){
   if(k===skip||exclusive.has(k)||holidays[k]||clubs.some(c=>c.dates[k].length))continue
   const v=inversions(g,k)*1000+Math.abs(k-g.d)+clubs.reduce((s,c)=>s+Math.max(0,c.dates.slice(k-k%7,k-k%7+7).flat().length-4)*8,0)
   if(v<cost){best=k;cost=v}
  }
  if(best>=0)move(g,best)
  else if(!repair){
   // One conflicting provisional game can be shifted without changing either opponent.
   for(let k=g.f?0:today;k<=(g.f?today:55);k++){
    if(k===skip||exclusive.has(k)||holidays[k])continue
    const busy=[...new Set(clubs.flatMap(c=>c.dates[k]))]
    if(busy.length!==1||!movable(busy[0])||busy[0].kind!=='Projected')continue
    const other=busy[0]
    const open=by.get(other.a).dates.findIndex((row,j)=>j>=today&&!row.length&&!exclusive.has(j)&&!holidays[j]&&!by.get(other.h).dates[j].length)
    if(open>=0){move(other,open);move(g,k);return}
   }
   issues.push(label(skip)+' • No open date for '+g.a+' @ '+g.h)
  }
 }
 for(const [d,matchup] of exclusive){
  const {champ,runnerUp}=typeof matchup==='object'?matchup:{champ:matchup};
  const matches=g=>sides(g).includes(champ)&&(!runnerUp||sides(g).includes(runnerUp));
  let keeper=games.find(g=>g.d===d&&matches(g));
  const candidate=keeper||games.filter(g=>g.d>=today&&movable(g)&&matches(g)).sort((a,b)=>Math.abs(a.d-d)-Math.abs(b.d-d))[0];
  if(!keeper&&runnerUp&&d>=today&&candidate)keeper=candidate;
  if(keeper)held.add(keeper)
  else issues.push(label(d)+' • Missing championship ceremony matchup.')
  for(const g of games.filter(g=>g.d===d&&g!==keeper)){
   if(movable(g))relocate(g,d)
   else issues.push(label(d)+' • Locked game overlaps the championship ceremony.')
  }
  if(keeper&&keeper.d!==d){
   if(!games.some(g=>g.d===d))move(keeper,d);
   else issues.push(label(d)+' • The champion and runner-up cannot be moved onto a locked date.');
  }
 }
 for(const d of Object.keys(holidays).map(Number)){
  if(exclusive.has(d)){issues.push(label(d)+' • Ceremony takes priority over '+holidays[d]);continue}
  const free=new Set([...by.keys()].filter(id=>!by.get(id).dates[d].some(g=>!movable(g))))
  const eligible=g=>movable(g)&&(g.f?d<=today:d>=today)
  const choices=new Map()
  const costs=new Map()
  // Try nearby games first across the entire slate, before allowing long jumps.
  for(const g of games)if(eligible(g)){
   costs.set(g,Math.abs(g.d-d)+inversions(g,d)*3)
  }
  for(const id of free){
   const cost=g=>costs.get(g)*10+(g.kind==='Projected'?4:0)+(g.position||0)/1000
   choices.set(id,by.get(id).list.filter(g=>g.d>=0&&eligible(g)).sort((a,b)=>cost(a)-cost(b)))
  }
  let budget=0,limit=0
  const selected=[]
  function match(){
   if(!free.size)return true
   if(--budget<0)return false
   let options
   for(const id of free){
    const list=choices.get(id).filter(g=>costs.get(g)<=limit&&free.has(g.a)&&free.has(g.h))
    if(!list.length)return false
    if(!options||list.length<options.length)options=list
   }
   for(const g of options){
    free.delete(g.a);free.delete(g.h);selected.push(g)
    if(match())return true
    selected.pop();free.add(g.a);free.add(g.h)
   }
   return false
  }
  if([0,1,2,4,7,12,24,Infinity].some(k=>{
   budget=k===Infinity?4000:240;limit=k;return match()
  })){
   for(const g of selected){held.add(g);if(g.d!==d)move(g,d)}
   for(const g of games.filter(g=>g.d===d&&movable(g)))relocate(g,d)
  }
  const missing=[...by.values()].filter(c=>!c.dates[d].length)
  if(missing.length)issues.push(holidays[d]+' • Missing '+missing.map(c=>c.t.abbr).join(', ')+' • check fixed games or missing dates.')
  for(const g of games)if(g.d===d)held.add(g)
 }
 for(let pass=0;pass<3;pass++){
  let changed=false
  for(const g of games)if(movable(g)&&g.position&&!g.published&&inversions(g,g.d)){
   const prev=g.d
   relocate(g,g.d,true)
   if(prev!==g.d)changed=true
  }
  if(!changed)break
 }
 // Make room before a locked holiday by shifting a short chain of earlier games.
 // Commit only a complete chain. Pinned dates, finals and doubleheaders stay intact.
 const ordered=games.filter(g=>g.position).sort((a,b)=>a.position-b.position)
 const previous=new Map(),before=new Map()
 for(const g of ordered){
  before.set(g,[...new Set(sides(g).map(id=>previous.get(id)).filter(Boolean))])
  for(const id of sides(g))previous.set(id,g)
 }
 function pushBack(g,deadline,trail,force=false){
  if(!force&&g.d<=deadline)return true
  if(g.f||!movable(g)||g.published||trail.size>=36||by.get(g.h).dates[g.d].length>1)return false
  let d=deadline
  while(d>=today&&(exclusive.has(d)||holidays[d]))d--
  if(d<today)return false
  for(const other of before.get(g))if(!pushBack(other,d-1,trail))return false
  if(sides(g).some(id=>by.get(id).dates[d].length))return false
  if(!trail.has(g))trail.set(g,g.d)
  move(g,d)
  return true
 }
 for(const g of ordered)for(const prev of before.get(g)){
  if(prev.d<=g.d)continue
  const trail=new Map()
  if(pushBack(prev,g.d-1,trail))continue
  for(const [game,d] of [...trail].reverse())move(game,d)
  if(movable(g)&&!g.f&&!g.published&&by.get(g.h).dates[g.d].length===1){
   const original=g.d
   for(const id of sides(g))by.get(id).dates[original]=by.get(id).dates[original].filter(x=>x!==g)
   trail.clear()
   if(!pushBack(g,prev.d,trail,true)){
    for(const [game,d] of [...trail].reverse())move(game,d)
    move(g,original)
   }
  }
 }
 for(const c of by.values())c.weeks=c.weeks.map((_,i)=>c.dates.slice(i*7,i*7+7).flat().length)
}
export function promotions({clubs,anchor,settings,data,issues}){
 for(const c of clubs){
  const home=c.list.filter(g=>g.h===c.id&&g.d>=0).sort((a,b)=>a.d-b.d||a.position-b.position)
  const seed=data.activeSeasonName+c.id,n=hash(seed)
  const past=(data.seasonHistory||[]).flatMap(s=>s.games||[]).filter(g=>g.homeTeamId===c.id&&g.operations?.attendance)
  const uptake=new Map()
  for(const g of past){
   const name=g.promotion?.name
   if(name&&g.operations.capacity)uptake.set(name,g.operations.attendance/g.operations.capacity)
  }
  const target=Math.min(13,10+n%3+Number(+c.t.losses>+c.t.wins+3||past.length>0&&past.filter(g=>g.promotion).length>=10))
  const title=titleYears(data,c.id)
  const last=home.at(-1)
  if(last&&home.length===20&&home.every(g=>g.kind!=='Projected'))last.farewell=true
  const editable=g=>c.id!==anchor&&!g.num&&!g.f&&g.kind!=='Locked'&&settings.edits?.[g.masterKey]?.promo==null
  for(const g of home){
   if(editable(g)&&!g.published)g.promo=''
   if(g.d===12)g.founders=true
  }
  if(c.id===anchor)continue
  const stock=['Bobblehead Giveaway','Kids Cap Giveaway','Trading Card Giveaway','Supporter Scarf Giveaway','Retro Jersey Giveaway','Beach Towel Giveaway','Ballpark Pin Giveaway','Replica Bat Giveaway','Schedule Magnet Giveaway','Club Socks Giveaway']
  if(title.ws.length)stock.push(title.ws[0]+' Mini Trophy Giveaway')
  if(title.league.length)stock.push(title.league[0]+' League Pennant Giveaway')
  const ordered=stock.sort((x,y)=>(uptake.get(y)||0)-(uptake.get(x)||0)||hash(seed+x)-hash(seed+y))
  const pool=home.filter(g=>editable(g)&&!g.promo)
  let remaining=target-home.filter(g=>g.promo).length
  function assign(g,name){
   if(g&&remaining>0&&pool.includes(g)){
    pool.splice(pool.indexOf(g),1);g.promo=name;remaining--
   }
  }
  assign(pool.find(g=>g.d===12),'Legacy Day • NMLB Cap Giveaway')
  assign(last,'Fan Appreciation Night')
  const names=[c.t.abbr+' Supporters Night','Fireworks Night',n%2?'City Colors Night':'Heritage Night',...ordered.slice(0,6),'Fireworks Night',...ordered.slice(6)]
  for(const g of home){
   const index=names.indexOf(g.promo)
   if(index>=0)names.splice(index,1)
  }
  for(const name of names){
   if(!remaining||!pool.length)break
   const score=g=>Math.min(9,...home.filter(x=>x.promo).map(x=>Math.abs(g.d-x.d)))*12+(g.kind==='Projected'?0:38)+(hash(seed+g.d+name)%17)+(name==='Fireworks Night'&&g.d%7>=4?20:0)
   assign(pool.sort((a,b)=>score(b)-score(a))[0],name)
  }
  if(home.length===20&&home.some(g=>!g.f)&&home.filter(g=>g.promo).length<10)issues.push(c.t.abbr+' • Too few available dates for 10 promotional games.')
 }
}
