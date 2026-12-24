// V7.9: deterministic, presentation-only game clock and modeled game-day details.
export function dayHash(value){let h=2166136261;for(const c of String(value))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
export function startMinutes(value){const m=String(value||'').match(/^(\d{1,2}):(\d{2})$/);return m&&+m[1]<24&&+m[2]<60?+m[1]*60+ +m[2]:null;}
export function clockLabel(minutes){if(!Number.isFinite(minutes))return 'Unrecorded';const m=((Math.floor(minutes)%1440)+1440)%1440,h=Math.floor(m/60);return `${h%12||12}:${String(m%60).padStart(2,'0')} ${h>=12?'PM':'AM'}${minutes>=1440?` (+${Math.floor(minutes/1440)} day)`:''}`;}
export function durationLabel(seconds){return Number.isFinite(seconds)?`${Math.floor(seconds/3600)}h ${Math.floor(seconds/60)%60}m`:'Unrecorded';}
export function initializeClock(game,start){if(game.dayClock||startMinutes(start)===null)return game;return {...game,dayClock:{start:startMinutes(start),seconds:0,events:0,partial:Boolean(game.inning>1||game.playLog?.length),lastBreak:'',pace:1}};}
export function advanceClock(before,next){const c=before.dayClock;if(!c||before.status!=='Live'||!['Live','Final'].includes(next.status))return next;const a=before.fieldState||{},b=next.fieldState||{},event=b.socialEvent?.id!==a.socialEvent?.id?b.socialEvent:null;const runner=b.runnerEvent?.id!==a.runnerEvent?.id?b.runnerEvent:null;const batter=before.awayBatterIndex!==next.awayBatterIndex||before.homeBatterIndex!==next.homeBatterIndex;const logged=next.playLog?.[0]!==before.playLog?.[0]||next.playLog?.length!==before.playLog?.length;const type=event?.type||'';let seconds=0;const random=dayHash(`${before.ballparkSessionId||''}:${c.events}:${type}`)%61;if(runner?.source==='stolen-base'||/pickoff/.test(type))seconds=15+random%31;else if(/challenge|upheld|overturned/.test(type))seconds=60+random;else if(batter||event||logged)seconds=/walk|strikeout|homerun/.test(type)?120+random:65+random;else if(next.outs>before.outs)seconds=85+random%41;const breakKey=/^(Mid|End) \d+$/.test(next.inningStatus||'')?next.inningStatus:'';if(breakKey&&breakKey!==c.lastBreak)seconds+=breakKey==='Mid 7'?180:90;if(!seconds)return next;return {...next,dayClock:{...c,seconds:c.seconds+Math.round(seconds*(c.pace||1)),events:c.events+1,lastBreak:breakKey||c.lastBreak}};}
export function gameClockSummary(game){const c=game?.dayClock;if(!c||!Number.isFinite(c.start)||!Number.isFinite(c.seconds))return null;return {first:clockLabel(c.start),finish:clockLabel(c.start+c.seconds/60),duration:durationLabel(c.seconds),partial:!!c.partial,minutes:c.start+c.seconds/60};}
// Separate buyers, dollar sales and numbered entries. A ticket bundle is not $5 per number.
export const raffleBundles=[{price:5,entries:5,share:.52},{price:10,entries:15,share:.35},{price:50,entries:150,share:.10},{price:100,entries:300,share:.03}];
export function raffleFor(plan,game={}){
 if(!plan?.key)return null;
 if(game.dayRaffle?.winning)return game.dayRaffle; // Never alter an announced drawing.
 const seed=dayHash(plan.key+':raffle'),attendance=Math.max(0,Math.floor(Number(plan.attendance)||0));
 const heat=Math.max(0,Math.min(1,(Number(plan.rivalryHeat)||0)/100));
 const variation=dayHash(plan.key+':raffle-demand')/4294967295;
 const rate=Math.min(.24,.045+variation*.03+.12*Math.pow(heat,1.6)+(plan.playoff?.035:0)+(plan.world?.035:0));
 const inning=Number(game.inning||game.innings)||1;
 const draw=inning>8||/^End 8$/i.test(game.inningStatus||'');
 const warm=['Warmup','Not Started'].includes(game.status);
 const progress=draw?1:warm?.025:Math.max(0,Math.min(1,.06+.94*((inning-1+(game.half==='Bottom'?.5:0))/8)));
 const buyers=Math.floor(attendance*rate*progress);
 // Every block of 100 buyers has the same mix, in a stable shuffled order.
 // The prefix grows monotonically so the jackpot never shrinks as sales advance.
 const counts=raffleBundles.map(b=>Math.floor(buyers/100)*Math.round(b.share*100));
 for(let i=0;i<buyers%100;i++){const pick=(i*37+seed%100)%100;counts[pick<52?0:pick<87?1:pick<97?2:3]++;}
 let total=0,tickets=0;
 const bundles=raffleBundles.map((bundle,i)=>{const count=counts[i];total+=count*bundle.price;tickets+=count*bundle.entries;return {price:bundle.price,entries:bundle.entries,count};});
 return {version:2,buyers,bundles,tickets,total,prize:Math.floor(total/2),winning:draw&&tickets?String(1+dayHash(plan.key+':raffle-winning-number')%tickets).padStart(6,'0'):null,draw,seed};
}
export const seatingClasses=[{name:'Upper View',share:.26,price:24},{name:'Bleachers',share:.18,price:29},{name:'Lower Reserved',share:.27,price:46},{name:'Field Box',share:.18,price:82},{name:'Club Level',share:.08,price:135},{name:'Suites',share:.03,price:275}];
export function seatingBreakdown(plan,ops){const cap=Math.max(0,Number(plan?.capacity)||0),seated=Math.max(0,Math.min(cap,Number(ops?.seated)||0));let remain=seated,remainingCap=cap;return seatingClasses.map((s,i)=>{const capacity=i===seatingClasses.length-1?remainingCap:Math.min(remainingCap,Math.round(cap*s.share));remainingCap-=capacity;const filled=i===seatingClasses.length-1?remain:Math.min(capacity,remain,Math.max(remain-remainingCap,Math.round(seated*s.share*[1.02,1.12,1.04,.96,.74,.62][i])));remain-=filled;return {...s,capacity,filled};});}
export function ticketFor(plan,seat,game){const seed=dayHash(`${plan.key}:${seat}`),section=seatingClasses[seed%seatingClasses.length];return {section:101+seed%32,row:1+(seed>>>5)%20,seat:1+(seed>>>11)%18,className:section.name,price:section.price,edition:game.gameType==='playoff'?'Postseason':/opening|champion|appreciation|rivalry/i.test(plan.promoName||'')?plan.promoName:Number(game.seasonGameNumber)===1?'Opening Day':'Regular season'};}
// Intersect the existing traced perimeter with a ray through each base.
export function foulLineEnd(points,origin,base){const vertices=String(points||'').trim().split(/\s+/).map(x=>x.split(',').map(Number)).filter(x=>x.length===2&&x.every(Number.isFinite));const dx=base.x-origin.x,dy=base.y-origin.y;let far=-1;for(let i=0;i<vertices.length;i++){const [x,y]=vertices[i],[xx,yy]=vertices[(i+1)%vertices.length],ex=xx-x,ey=yy-y,det=dx*ey-dy*ex;if(Math.abs(det)<1e-8)continue;const ax=x-origin.x,ay=y-origin.y,t=(ax*ey-ay*ex)/det,u=(ax*dy-ay*dx)/det;if(t>=0&&u>=0&&u<=1)far=Math.max(far,t);}return far>=0?{x:origin.x+far*dx,y:origin.y+far*dy}:base;}
export function supporterClubs(team){const names=team.abbr==='SF'?['Harbor Faithful','Comeback Crew','Orange & Black Society']:[`${team.city||team.abbr} Faithful`,`${team.name||team.abbr} Brigade`,`${team.abbr} Road Crew`];return names.map((name,i)=>({id:`${team.id}:club:${i}`,name,members:24+dayHash(`${team.id}:${i}`)%42,section:101+i,tradition:['Coordinated cards','Scarves & clapping','Traveling supporters'][i]}));}
export function fanWardrobe(fan,visits,team){const count=Math.max(0,Number(visits)||0),h=dayHash(fan.id);const items=[];if(count>=2+h%3)items.push(`${team.abbr} cap`);if(count>=5+h%5)items.push(`${team.abbr} jersey`);if(count>=12+h%8)items.push(`Custom jersey #${1+h%99}`);return items;}

export function lockRaffle(plan,game,seats=[]){if(game.dayRaffle?.winning)return game.dayRaffle;const raffle=raffleFor(plan,game);if(!raffle?.winning)return null;const winner=seats.length?seats[raffle.seed%seats.length]:null;return {...raffle,winnerSeat:winner?.i??null,winnerSide:winner?.side??null};}

export const raffleDeparture = 30000;
export const raffleArrival = 46000;
export const raffleEnd = 53000;
const raffleStages = [
  [0, 'Winning ticket announced'],
  [5000, 'Fans check their tickets'],
  [11000, 'The winner reads their number'],
  [17000, 'It’s a match!'],
  [22000, 'Their section cheers'],
  [raffleDeparture, 'Winner heads to the plaza'],
  [raffleArrival, 'Prize claimed at the plaza'],
];

export function raffleStage(elapsed, arrival=raffleArrival) {
  return raffleStages.findLast(([start]) => elapsed >= (start===raffleArrival?arrival:start))?.[1] || '';
}

export function raffleProgress(key) {
  try {
    return JSON.parse(sessionStorage.getItem('nmlb-raffle:' + key)) || null;
  } catch {
    return null;
  }
}

export function saveRaffleProgress(key, elapsed, seat, arrival=raffleArrival) {
  try {
    sessionStorage.setItem('nmlb-raffle:' + key, JSON.stringify({elapsed, seat, arrival}));
  } catch {
    // The live presentation still works with storage disabled.
  }
}
