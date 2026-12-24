import {boardMilestone} from './makingHistory';
export {parkNames,parkBusinesses} from './localShops';
import {parkNames,parkBusinesses} from './localShops';
import {cultureProfile} from './ballparkCulture';
export function teamDisplayColor(hex){const h=String(hex||'').replace('#','');if(!/^[0-9a-f]{6}$/i.test(h))return '#e6e7eb';const rgb=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)),lum=(rgb[0]*299+rgb[1]*587+rgb[2]*114)/1000;return lum>=110?`#${h}`:'#'+rgb.map(v=>Math.round(v+(255-v)*.42).toString(16).padStart(2,'0')).join('');}
export const personality=s=>s.commissioner?'Diehard':['Diehard','Foodie','Collector','Superfan','Casual visitor','Photographer','Optimist','Visiting regular','Nervous fan'][s.look%9];
export function openCounters(abbr,markets){
 return parkBusinesses(abbr).map((shop,i)=>{
  const market=markets?.[[0,2,1,-1][i]]
  if(!market)return shop
  const closed=market.closed>1?'Renovating':market.stock===0&&!market.restockPending&&!market.closed?'Sold out':''
  return {...shop,name:market.name||shop.name,closed,price:market.price,staff:market.shiftStaff,level:market.level}
 })
}
export function visitActivity(s,game,now){const start=Number(game.ballparkGatesAt||game.ballparkStartedAt)||now;const t=Math.max(0,(now-start)/1000),slot=Math.floor(s.i/7),kind=slot%4;const since=t-(game.ballparkGatesAt?60:0)-12-Math.floor(slot/4)*4.5-kind*1.15;const cycle=((since%101)+101)%101;const live=game.status==='Live'||game.status==='Warmup';const late=Number(game.inning)>=7&&Math.abs(Number(game.homeScore)-Number(game.awayScore))<=2;const intense=late||Boolean(game.bases?.first&&game.bases?.second&&game.bases?.third);const counter=game.visitShops?.[[0,2,1,-1][kind]]
 const open=!counter||!(counter.closed>1||counter.stock===0&&!counter.restockPending&&!counter.closed)
 const shopping=open&&s.i%7===0&&live&&since>=0&&cycle<18&&!(intense&&(s.style===0||s.style===3));return {cycle,kind,shopping,owned:open&&since>=18&&s.i%7===0,personality:personality(s)};}
export function fireworksPhase(game,now){const age=now-Number(game.ballparkFinalAt);return age<15000?'COUNTDOWN':age<45000?'OPENING BURSTS':age<75000?'COLOR SHOW':age<105000?'COORDINATED BURSTS':'GRAND FINALE';}
export function fireworksActive(plan,game,now){const age=now-Number(game.ballparkFinalAt);return game.status==='Final'&&Boolean(game.ballparkFinalAt)&&(plan.founders||/firework/i.test(`${plan.promoId||''} ${plan.promoName||''}`))&&age>=0&&age<120000;}
export function parkGreeting(plan,game,now,next){const age=Math.max(0,now-Number(game.ballparkFinalAt||game.ballparkGatesAt||now));const i=Math.floor(age/(game.status==='Final'?18000:12000));if(game.status==='Final'){const milestone=boardMilestone(game,now);if(milestone)return milestone;const won=Number(game.homeScore)>Number(game.awayScore),lost=Number(game.homeScore)<Number(game.awayScore);const final=`FINAL · ${game.awayScore||0} – ${game.homeScore||0}`;const upcoming=next?.time?`NEXT FIRST PITCH ${next.time}`:'SEE YOU AT THE NEXT HOME GAME!';const choices=won?[game.walkoff?'WHAT A FINISH!':'THAT’S A HOME WIN!',final,'OUR HOUSE!',upcoming,'SAFE TRAVELS!']:lost?['THANK YOU, FANS!',final,'WE WILL BE BACK!',upcoming,'SAFE TRAVELS!']:[final,upcoming,'SAFE TRAVELS!'];return choices[i%choices.length];}return [`WELCOME TO ${plan.parkName}`,'GREAT DAY FOR BASEBALL',plan.promoName||'ENJOY THE GAME!',next?.time?`FIRST PITCH ${next.time}`:'MAKE YOURSELF AT HOME'][i%5];}
// One representative visit: queue first, then service, then a visible purchase on exit.
export function transactionStage(cycle,closed=false){if(closed)return {stage:'queue',progress:0,purchased:false};if(cycle<0)return {stage:'approach',progress:0,purchased:false};if(cycle<4)return {stage:'approach',progress:cycle/4,purchased:false};if(cycle<10)return {stage:'queue',progress:(cycle-4)/6,purchased:false};if(cycle<13)return {stage:'service',progress:(cycle-10)/3,purchased:false};return {stage:'departure',progress:Math.min(1,(cycle-13)/5),purchased:true};}

export function shopMenu(shop){if(!shop)return [];if(shop.kind==='drink')return /coffee/i.test(shop.name)?['Coffee','Iced coffee','Tea','Water']:['Soda','Lemonade','Water','Sports drink'];if(shop.kind==='snack')return [shop.item,'Popcorn','Pretzel','Candy'];if(shop.kind==='store')return ['Cap','Pennant','Jersey','Baseball card'];return [shop.item,'Fries','Water','Hot dog'];}
