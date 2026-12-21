import assert from 'node:assert/strict'
import {makeLeaguePlan} from '../src/utils/leagueSchedule.js'
import {rankGames,raceStatus} from '../src/utils/raceWatch.js'
import {titleYears} from '../src/utils/leagueDates.js'
import {autoFiveGameWeeks,calendarNumbers} from '../src/utils/seasonCalendarUtils.js'
import {insertBatch} from '../src/utils/masterOrder.js'
const teams=Array.from({length:30},(_,i)=>({id:'t'+i,abbr:i?'A'+i:'SF',division:'D'+Math.floor(i/5),league:i<15?'NL':'AL',wins:0,losses:0}))
const data={activeSeasonName:'Season 5',teams,games:[],seasonHistory:[{name:'Season 4',championTeamId:'t0',playoffBracket:{al:{lc:{winnerTeamId:'t16'}}}}],leagueExtras:{seasonCalendar:autoFiveGameWeeks(),seasonSchedule:Array.from({length:40},(_,i)=>({gameNumber:i+1,opponentAbbr:'A'+(1+Math.floor(i/2)%19),location:i<20?'home':'away'})),ceremonies:[{seasonName:'Season 5',teamId:'t0',gameNumber:2,type:'championship-opening'}]}}
for(const cell of data.leagueExtras.seasonCalendar){
 const [a,b]=calendarNumbers(cell)
 if(b)data.leagueExtras.seasonSchedule[b-1].opponentAbbr=data.leagueExtras.seasonSchedule[a-1].opponentAbbr
}
assert.deepEqual(titleYears(data,'t16'),{ws:[],league:['S4']})
const partial=makeLeaguePlan(data,teams)
assert.equal(partial.master.length,40)
assert.ok(partial.games.filter(g=>g.kind==='Projected').every(g=>!g.national&&!g.stakes))
const code=id=>partial.by.get(id).t.abbr
for(const n of [208,600]){
 const raw=partial.games.slice(0,n).map(g=>code(g.a)+' '+code(g.h)).join('\n')
 const b=insertBatch(partial.master,raw,teams,'t0',0,true)
 data.leagueExtras.leaguePlan={season:'Season 5',entries:b.added,order:b.order}
 const p=makeLeaguePlan(data,teams)
 assert.equal(p.games.length,600)
 assert.equal(p.games.filter(g=>g.d===2).length,1)
 for(const d of [0,12,27,28,55])assert.ok(p.clubs.every(c=>c.dates[d].length===1),'Missing club on '+d)
 for(const c of p.clubs){
  assert.equal(c.home,20)
  assert.equal(c.away,20)
  const promos=c.list.filter(g=>g.h===c.id&&g.promo)
  assert.ok(c.id==='t0'?promos.length===0:promos.length>=10&&promos.length<=13)
  for(const g of promos){
   assert.doesNotMatch(g.promo,/trophy/i)
   if(/pennant/i.test(g.promo))assert.equal(c.id,'t16')
  }
 }
}
const league=teams.slice(0,15).map(t=>({...t,wins:19,losses:20}))
league[0].wins=20;league[0].losses=19
league[1].wins=20;league[1].losses=19
assert.equal(raceStatus(league,'t0').division,false)
const match={a:'t0',h:'t1',kind:'Listed',d:55,position:1,demand:65,heat:9}
const by=new Map(league.map(t=>[t.id,{t,dates:[]}]))
rankGames(league,[match],by,55)
assert.ok(match.stakes.some(x=>x.includes('clinches')))
for(const t of league.slice(2))Object.assign(t,{wins:21,losses:18})
assert.equal(raceStatus(league,'t0').out,false)
rankGames(league,[match],by,55)
assert.ok(match.stakes.some(x=>x.includes('eliminate')))
console.log('Schedule, promotions and race scenarios passed')
