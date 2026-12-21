import {test} from 'node:test'
import assert from 'node:assert/strict'
import {editions,issue,eras,chart,headline,gameDay,timeline,recordTrail,ticketValue,raceBoard} from '../src/utils/almanac.js'
import {getAutonomyState} from '../src/utils/autonomyEngine.js'
import {crowdSeats,souvenirEvent} from '../src/utils/crowdExperience.js'
import {regulars} from '../src/utils/regulars.js'
import {fanIdentity} from '../src/utils/livingWorld.js'
const teams=['SF','LAD'].map(id=>({id,abbr:id,name:id,wins:1,losses:1,runDiff:0}))
const plan={key:'season5',homeId:'SF',awayId:'LAD',capacity:40000,homeShare:.75,awayShare:.2,neutralShare:.05}
const game=(n,homeScore=4)=>({id:'g'+n,seasonName:'Season 5',gameType:'regular',status:'Final',homeTeamId:'SF',awayTeamId:'LAD',homeScore,awayScore:3,finalSequence:n,seasonGameNumber:n,operations:{plan,attendance:38000,gross:800,net:500}})
const data={teams,activeSeasonName:'Season 5',games:[game(2),game(1,1)],leagueExtras:{seasonCalendar:{7:{gameNumbers:[1,2]}}}}

test('almanac deduplicates, retains doubleheader order, rejects unfinished and tied scores',()=>{
 const s=issue({...data,games:[...data.games,game(2),game(4,3),{...game(5),status:'Live'}],calendar:data.leagueExtras})
 assert.deepEqual(chart(s.games,'SF').map(x=>x.net),[-1,0])
 assert.equal(s.sum('attendance'),76000)
 assert.deepEqual(s.games.map(g=>gameDay(g,s)),[7,7])
 assert.equal(gameDay(game(3),s),-1)
 assert.equal(headline({...game(2),walkoff:true,walkoffVerified:false}),'One-run finish')
 assert.equal(ticketValue(game(2),2).value,ticketValue({...game(2),walkoff:true,walkoffVerified:false},2).value)
 assert.equal(timeline(s,'SF')[0].title,'LAD 3 · SF 4')
 assert.ok(raceBoard(s).every(x=>x.delta===null))
})
test('club history handles partial archives without manufacturing game logs or titles',()=>{
 const seasonHistory=[1,2,3,4].map(i=>({teams,seasonName:'Season '+i,championTeamId:i===3?'LAD':'SF'}))
 const years=editions({...data,seasonHistory:[...seasonHistory,seasonHistory[0]]})
 assert.equal(years.length,5)
 assert.equal(eras(years,'SF').titles.length,3)
 assert.ok(eras(years,'SF').dynasty)
 assert.equal(eras(years,'LAD').drought,1)
 assert.equal(eras(years,'LAD').dynasty,undefined)
 assert.equal(years[1].games.length,0)
})
test('standings history respects ties between record holders and different books',()=>{
 const seasonRecordEntries=[8,7,8,11].map((value,i)=>({book:'season',season:i+1,holder:'A'+i,stat:'hr',value}))
 const trail=recordTrail({leagueExtras:{seasonRecordEntries,majorPlayerRecords:[{holder:'B',value:30,stat:'hr'}]}})
 assert.equal(trail.length,2)
 assert.deepEqual(trail[0].rows.map(x=>x.value),[8,8,11])
})
test('replaying a save keeps sponsors, receipts and release counts stable',()=>{
 const original=JSON.stringify(data),a=getAutonomyState(data)
 const b=a.businesses.SF
 assert.equal(b.homeGames,2)
 assert.equal(b.bids.length,3)
 assert.equal(b.rights.provider,b.bids[0].name)
 assert.ok(b.edition.sold>0&&b.edition.sold<=b.edition.run)
 const next={...data,leagueExtras:{...data.leagueExtras,nmlbAutonomy:a}}
 assert.deepEqual(getAutonomyState(next).businesses,a.businesses)
 const prior=JSON.stringify(a)
 const roll=getAutonomyState({...next,activeSeasonName:'Season 6'})
 assert.equal(roll.businesses.SF.homeGames,0)
 assert.equal(roll.businesses.SF.edition,null)
 assert.equal(roll.businesses.SF.rights.provider,b.rights.provider)
 assert.equal(roll.managers.SF.manual,true)
 assert.equal(JSON.stringify(a),prior)
 assert.equal(JSON.stringify(data),original)
})
test('seated regulars match the supporter directory and souvenir feed',()=>{
 const seats=crowdSeats(plan),people=regulars(data,...teams,seats)
 assert.equal(people.size,38)
 assert.equal(new Set([...people.values()].map(f=>f.id)).size,38)
 for(const [i,f] of people)assert.equal(f.name,fanIdentity(seats[i].side==='home'?'SF':'LAD',seats[i].fanIndex).name)
 const ops={inside:40000,seated:40000,homeInside:30000,awayInside:8000,neutralInside:2000}
 const event=souvenirEvent(plan,{fieldState:{socialEvent:{id:111,type:'homerun',previewSouvenir:true}}},ops)
 assert.equal(event.fanIndex,seats[event.seatId].fanIndex)
 assert.equal(event.regular,people.has(event.seatId))
})
