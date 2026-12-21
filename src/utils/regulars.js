import {fanBook} from './supporterLife'
import {getAutonomyState} from './autonomyEngine'

// The same numbered seats are used by the live canvas and the souvenir feed.
// Build profiles once per game or ledger change, never in a drawing loop.
export function regulars(data,home,away,seats){
 const result=new Map()
 if(!data?.activeSeasonName||!home||!away)return result
 const season=Number(String(data.activeSeasonName).match(/\d+/)?.[0])||1
 const world=data.leagueExtras?.nmlbAutonomy||getAutonomyState(data)
 for(const [side,club] of [['home',home],['away',away]]){
  const book=fanBook(data,club,world)
  for(const seat of seats){
   if(seat.side!==side||!seat.regular)continue
   const fan=book(seat.fanIndex)
   if(fan.age>=80||fan.sinceSeason>season)continue
   const memory=fan.stories.at(-1)
   const child=fan.group==='Family'&&fan.age>=26&&season-fan.sinceSeason>=3
   result.set(seat.i,{...fan,child,gear:fan.items.length>=3?2:fan.items.length>=2?1:fan.items.length?0:-1,
    memory:memory?memory.g.seasonName+' · '+memory.label+' · '+memory.g.awayScore+'–'+memory.g.homeScore:'No past visit on file'})
  }
 }
 return result
}
