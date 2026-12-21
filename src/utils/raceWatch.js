import {WILD_CARD_TEAMS_PER_LEAGUE as wild} from '../config/constants.js'

// A tie on wins can still swing on run differential. Treat it as live.
export function raceStatus(teams,id){
 const club=teams.find(t=>t.id===id)
 if(!club?.league||!club.division)return null
 const league=teams.filter(t=>t.league===club.league)
 if(league.length!==15||new Set(league.map(t=>t.division)).size!==3||
 league.some(t=>!t.division||+t.wins<0||+t.losses<0||!(+t.wins + +t.losses<=40)))return null
 const others=league.filter(t=>t.id!==id),division=others.filter(t=>t.division===club.division)
 const ceiling=40-club.losses
 // At most one leader from each division is removed from the wild-card pool.
 const contenders=rows=>rows.length-new Set(rows.map(t=>t.division)).size
 const ahead=others.filter(t=>t.wins>ceiling)
 const magic=Math.max(0,1+Math.max(...division.map(t=>40-t.losses))-club.wins)
 const seed=others.every(t=>40-t.losses<club.wins)
 const berth=magic===0||contenders(others.filter(t=>40-t.losses>=club.wins))<wild
 const out=ahead.some(t=>t.division===club.division)&&contenders(ahead)>=wild
 return {seed,division:magic===0,magic,berth,out}
}
const project=(teams,w,l)=>teams.map(t=>t.id===w?{...t,wins:+t.wins+1}:t.id===l?{...t,losses:+t.losses+1}:t)
const prize=(now,next)=>!next?'':next.seed&&!now.seed?'the league’s top seed':next.division&&!now.division?'the division':next.berth&&!now.berth?'a playoff spot':''
export function rankGames(teams,games,by,today){
 const races=new Map(teams.map(t=>[t.id,raceStatus(teams,t.id)]))
 const next=new Map()
 // A placeholder before a confirmed game prevents a reliable next-game claim.
 for(const [id,c] of by){
  const earliest=c.dates.flat().find(g=>!g.f&&g.d>=today)
  if(earliest?.kind==='Projected')next.set(id,null)
 }
 const list=games.filter(g=>!g.f&&g.d>=today&&g.kind!=='Projected').sort((a,b)=>a.d-b.d||a.position-b.position)
 for(const g of list)for(const id of [g.a,g.h])if(!next.has(id))next.set(id,g)
 const tv=new Map()
 for(const g of list){
  const a=by.get(g.a).t,h=by.get(g.h).t
  const divisional=a.league===h.league&&a.division===h.division
  g.stakes=[]
  if(next.get(g.a)===g&&next.get(g.h)===g){
   for(const [t,o] of [[a,h],[h,a]]){
    const now=races.get(t.id)
    if(!now||now.out||now.seed||+t.wins + +t.losses>=40||+o.wins + +o.losses>=40||+t.wins + +t.losses<19)continue
    const won=project(teams,t.id,o.id),lost=project(teams,o.id,t.id)
    const clinch=prize(now,raceStatus(won,t.id))
    if(clinch)g.stakes.push('🟢 '+t.abbr+' clinches '+clinch+' with a win.')
    if(raceStatus(lost,t.id)?.out)g.stakes.push('🔴 '+o.abbr+' can eliminate '+t.abbr+' with a win.')
    if(!clinch&&+t.wins + +t.losses>=28){
     for(const other of list){
      if(other.d!==g.d||other===g||next.get(other.a)!==other||next.get(other.h)!==other)continue
      const results=[[other.a,other.h],[other.h,other.a]].map(([w,l])=>prize(now,raceStatus(project(won,w,l),t.id)))
      if(results.filter(Boolean).length!==1)continue
      const i=results[0]?0:1
      g.stakes.push('🟡 '+t.abbr+' can secure '+results[i]+' with a win and a '+by.get(i?other.h:other.a).t.abbr+' win over '+by.get(i?other.a:other.h).t.abbr+'.')
      break
     }
    }
   }
  }
  if(!g.stakes.length&&divisional&&+h.wins + +h.losses>=20&&Math.abs(h.wins-a.wins-h.losses+ +a.losses)<=4&&!races.get(a.id)?.out&&!races.get(h.id)?.out)
   g.stakes.push('🟡 Division matchup within two games in today’s standings.')
  g.rank=g.heat+g.demand/10+(g.stakes.length?50:0)+(g.founders?10:0)+(g.farewell?4:0)
  const week=Math.floor(g.d/7)
  if(!tv.has(week)||tv.get(week).rank<g.rank)tv.set(week,g)
 }
 for(const g of tv.values())g.national=true
 for(const g of list)g.demand=Math.min(99,g.demand+(g.national?5:0)+(g.stakes.length?9:0)+(g.founders?12:0))
 return races
}
