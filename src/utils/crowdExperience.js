import {themedBreak} from './promotionPresentation.js';
import {finalOutStand,gameResultEmotion} from './onFieldLife.js';
import {legacyBreakProgram} from './legacyDay.js';
import {seatingLayout,seatGeometry,awayClubBlock} from './venueLayout.js';
// Presentation-only simulation. Never changes game or financial records.
import {commissionerSeat} from './fanStyle.js';
export const clamp01=x=>Math.max(0,Math.min(1,x));
export const ease=x=>{x=clamp01(x);return x*x*(3-2*x)};
export function crowdHash(text){let x=2166136261;for(const c of String(text))x=Math.imul(x^c.charCodeAt(0),16777619);x^=x>>>16;x=Math.imul(x,0x85ebca6b);x^=x>>>13;x=Math.imul(x,0xc2b2ae35);return (x^(x>>>16))>>>0;}
export const chance=key=>crowdHash(key)/4294967296;
export const crowdBreak=g=>['Live','Delay'].includes(g?.status)&&/^(mid|end)\b/i.test(g?.inningStatus||'');
export const stretchActive=g=>g?.status==='Live'&&Number(g.inning)===7&&/^mid\b/i.test(g.inningStatus||'');
export function sponsorBlock(g={}){const inning=Math.max(1,Math.floor(Number(g.inning)||1));return Math.floor(Math.max(0,inning-1+( /^end\b/i.test(g.inningStatus||'')?1:0))/3);}
export function sponsorLineup(plan,g,catalog){
 if(plan.deals){
  const brand=deal=>catalog.find(x=>x.id===deal?.companyId);
  const fixed=placement=>brand(plan.deals.find(deal=>deal.placement===placement));
  const spots=plan.deals.filter(deal=>deal.placement==='Jumbotron');
  return [fixed('Outfield wall'),brand(spots[sponsorBlock(g)%spots.length]),fixed('Concourse'),undefined,fixed('Stadium entrance')];
 }
 const permanent=catalog.find(x=>x.name===plan.sponsorName)||catalog[crowdHash(plan.key)%catalog.length];const pool=catalog.filter(x=>x.id!==permanent?.id).sort((a,b)=>crowdHash(plan.key+a.id)-crowdHash(plan.key+b.id));const block=sponsorBlock(g);return [permanent,...[0,1,2,3].map(i=>pool[(block*4+i)%pool.length])].filter(Boolean);}
export function crowdSeats(plan){const out=[],layout=seatingLayout(plan);for(let r=0;r<10;r++)for(let c=0;c<40;c++){const i=r*40+c,k=plan.key,group=Math.floor(c/3);const affiliation=chance(`${k}:similar:${r}:${group}`);const value=chance(`${k}:mix:${i}`)<.72?affiliation:chance(`${k}:side:${i}`);const side=value<plan.awayShare?'away':value<plan.awayShare+plan.neutralShare?'neutral':'home';const {section,tier,x,y,aisle,seatWidth}=seatGeometry(layout,r,c);const look=crowdHash(k+'look'+i);out.push({i,r,c,section,tier,x,y,aisle,seatWidth,side,look,rank:chance(k+'arrival'+i),style:look%9,fanIndex:look%200});}
 const desired={home:Math.round(400*plan.homeShare),away:Math.round(400*plan.awayShare)};desired.neutral=400-desired.home-desired.away;const counts={home:0,away:0,neutral:0};out.forEach(s=>counts[s.side]++);for(const s of [...out].sort((a,b)=>a.rank-b.rank)){if(counts[s.side]<=desired[s.side])continue;const next=['home','away','neutral'].find(side=>counts[side]<desired[side]);if(next){counts[s.side]--;counts[next]++;s.side=next;}}
 awayClubBlock(out,desired.away,plan.key,Boolean(plan.previewAwayGroup));
 // Reserve preferred locations after the mix and supporter sections are settled.
 for(const side of ['home','away']){
  const available=out.filter(s=>s.side===side)
  for(let i=0;i<(side==='home'?32:6)&&available.length;i++){
   const index=side==='home'?i:2+6*i
   const target=(crowdHash(plan.homeId+side)+137*i)%400
   const seat=available.reduce((a,b)=>Math.abs(a.i-target)<=Math.abs(b.i-target)?a:b)
   available.splice(available.indexOf(seat),1)
   seat.fanIndex=index
   seat.regular=true
  }
 }
 const commissioner=commissionerSeat(out,plan);if(commissioner){commissioner.commissioner=true;commissioner.regular=false;commissioner.style=0;commissioner.look=84265;}
 for(const side of ['home','away','neutral']){const priority=s=>s.commissioner?-1:s.rank*(s.tier===1?1.8:s.tier===0?1.12:.82);const group=out.filter(s=>s.side===side).sort((a,b)=>priority(a)-priority(b));group.forEach((s,i)=>{s.index=i;s.total=group.length});[...group].sort((a,b)=>Number(b.style===0)-Number(a.style===0)||a.rank-b.rank).forEach((s,i)=>{s.loyalIndex=i;})}return out;
}
export function seatedTarget(seat,plan,ops){const share=ops.inside?ops.seated/ops.inside:0,inside={home:ops.homeInside,away:ops.awayInside,neutral:ops.neutralInside},original=plan.capacity*(seat.side==='home'?plan.homeShare:seat.side==='away'?plan.awayShare:plan.neutralShare);return (ops.departure?.[seat.side]>.05?seat.loyalIndex:seat.index)<Math.round(seat.total*share*inside[seat.side]/Math.max(1,original));}
export function aisleX(s){return s.aisle??(s.c%10<5?26+s.section*190:26+(s.section+1)*190);}
export const tripPath=s=>[[s.x,s.y],[s.x,s.y-10],[aisleX(s),s.y-10],[aisleX(s),338],[aisleX(s),362]];
export function pathLength(path){return path.slice(1).reduce((v,p,i)=>v+Math.hypot(p[0]-path[i][0],p[1]-path[i][1]),0)}
export function pointOnPath(path,t){let distance=clamp01(t)*pathLength(path);for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(distance<=l||i===path.length-1){const f=l?clamp01(distance/l):0;return {x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,dx:b[0]-a[0],dy:b[1]-a[1]};}distance-=l;}return {x:path[0][0],y:path[0][1],dx:0,dy:0};}
export function tripPose(trip,now){const t=Math.max(0,now-trip.started),duration=trip.duration,hold=trip.hold;if(t<duration)return {...pointOnPath(trip.path,ease(t/duration)),walking:true,visible:true,carrying:false};if(trip.oneWay)return {visible:false,done:true};if(t<duration+hold)return {visible:false,done:false};if(t<duration*2+hold)return {...pointOnPath([...trip.path].reverse(),ease((t-duration-hold)/duration)),walking:true,visible:true,carrying:trip.kind==='food'||trip.kind==='store'};return {visible:false,done:true};}
export const entertainment=['FAN CAM','BEST SIGN','BALLPARK TRIVIA','MASCOT MOMENT','SMILE CAM','DANCE CAM','SPONSORED FAN CHALLENGE','FAN MESSAGE','LUCKY SEAT','FOOD OF THE DAY','ITEM OF THE DAY','CAP SHUFFLE','ATTENDANCE TODAY','FLEX CAM','LOOK-ALIKE CAM','JERSEY CAM','SOUVENIR CAM','COMMISSIONER CAM','NMLB TRIVIA','GUESS THE TEAM','HIGHER OR LOWER'];
export function breakProgram(plan,g,elapsed){
 if(!crowdBreak(g))return '';
 const phase=String(g.inningStatus||'');
 if(/^mid\s+8$/i.test(phase))return elapsed<35000?'KISS CAM':'';
 if(stretchActive(g))return elapsed<60000?'SEVENTH-INNING STRETCH':'';
 if(/^mid\s+5$/i.test(phase))return elapsed<28000?'LUCKY SEAT':'';
 const holiday=legacyBreakProgram(plan,g,elapsed);if(holiday)return holiday;
 const themed=themedBreak(plan,g,elapsed);if(themed!==null)return themed;
 if(!plan.founders&&/^end\s+(2|5)$/i.test(phase))return elapsed<24000?'FAN MESSAGE':'';
 const pool=entertainment.filter(p=>p!=='LUCKY SEAT');
 if(/^mid\s+(3|6)$/i.test(phase))return elapsed<30000?'NMLB TRIVIA':'';
 const i=crowdHash(`${plan.key}:${phase}`);
 if(elapsed>52000)return '';
 if(elapsed>26000)return '';
 return pool[i%pool.length];
}
export function souvenirEvent(plan,g,ops){const social=g?.fieldState?.socialEvent,cue=g?.fieldState?.cueEvent;const e=cue?.kind==='foul'&&Number(cue.id)>Number(social?.id||0)?{...cue,type:'foul'}:social;if(!e?.id||!['homerun','foul','foulball'].includes(e.type)||(!e.previewSouvenir&&chance(plan.key+e.id+'souvenir')>.55))return null;const candidates=crowdSeats(plan).filter(s=>seatedTarget(s,plan,ops));if(!candidates.length)return null;const s=candidates[crowdHash(plan.key+e.id+'seat')%candidates.length];return {id:e.id,seatId:s.i,side:s.side,regular:!!s.regular,fanIndex:s.fanIndex,kind:['clean catch','glove catch','retrieved souvenir'][crowdHash(e.id+'catch')%3]};}
export function winningSide(g){const h=Number(g.homeScore)||0,a=Number(g.awayScore)||0;return h===a?null:h>a?'home':'away';}

// Presentation only: contextual energy, scheduled local lighting and readable props.
export function crowdAtmosphere(plan={},g={},home={},away={}){
 const inning=Math.max(1,Number(g.inning)||1),margin=Math.abs((Number(g.homeScore)||0)-(Number(g.awayScore)||0));
 const division=Boolean(home.league&&home.division&&home.league===away.league&&home.division===away.division);
 const live=g.status==='Live',extras=live&&inning>9,close=live&&inning>=5&&margin<=2;
 const rivalry=Number(plan.rivalryHeat)>=45,pressure=Boolean(g.bases?.first&&g.bases?.second&&g.bases?.third);
 const h=Number(g.homeScore)||0,a=Number(g.awayScore)||0,batting=g.half==='Bottom'?'home':'away';
 const energy=Math.round(Math.min(100,24+(division?17:0)+(rivalry?15:0)+(plan.playoff?18:0)+(plan.world?10:0)+(extras?28:0)+(close?23:0)+(live&&pressure?14:0)-(live&&margin>=8?20:0)+(plan.promoName?8:0)+(plan.stadiumStakes?.boost||0)+(finalOutStand(g)?15:0)));
 const label=plan.stadiumStakes?.race?.boost>=20?plan.stadiumStakes.race.label:plan.stadiumStakes?.record?.boost>=12?plan.stadiumStakes.record.label:extras?'EXTRA-INNING TENSION':close?'CLOSE GAME':rivalry?'RIVALRY NIGHT':division?'DIVISION SHOWDOWN':plan.world?'WORLD SERIES':plan.playoff?'POSTSEASON':energy>=55?'CROWD BUZZ':'BALLPARK BUZZ';
 return {energy,label,division,rivalry,extras,close,standing:finalOutStand(g),result:gameResultEmotion(g),stakes:plan.stadiumStakes||{},pressure:live&&pressure,batting,homeNervous:live&&pressure&&batting==='away',awayNervous:live&&pressure&&batting==='home',live,homeEnergy:Math.max(0,Math.min(100,energy+(h>a?10:h<a?-10:0)+(live&&pressure&&batting==='home'?12:0))),awayEnergy:Math.max(0,Math.min(100,energy+(a>h?10:a<h?-10:0)+(live&&pressure&&batting==='away'?12:0)))};
}
export function stadiumSky(start, fallback='day',game={}){
 if(game.dayClock&&Number.isFinite(game.dayClock.start)){const t=((game.dayClock.start+game.dayClock.seconds/60)%1440+1440)%1440;return t>=19*60||t<6*60?'night':t>=17*60?'sunset':'day';}const m=String(start||'').match(/^(\d{1,2}):(\d{2})$/);if(!m)return fallback;
 const hour=Number(m[1]),minute=Number(m[2]);if(hour>23||minute>59)return fallback;
 // League-time progression follows innings, not real-world time spent paused.
 const elapsed=Math.max(0,Number(game.inning||1)-1)*18+(game.half==='Bottom'?9:0);
 const t=((game.dayClock?game.dayClock.start+game.dayClock.seconds/60:hour*60+minute+elapsed)%1440+1440)%1440;
 return t>=19*60||t<6*60?'night':t>=17*60?'sunset':'day';
}
export function fanSignText(seat,plan,game,home,away,atmosphere){
 const team=seat.side==='away'?away.abbr:home.abbr;
 if(seat.side==='neutral')return ['LOVE BASEBALL','WHAT A GAME!','NMLB FOREVER'][seat.look%3];
 if(atmosphere.extras)return ['FREE BASEBALL!',`COME ON ${team}!`,'ONE MORE RUN!'][seat.look%3];
 if(atmosphere.close)return [`BELIEVE, ${team}!`,'MAKE IT COUNT!','ONE MORE RUN!'][seat.look%3];
 if(plan.promoType==='giveaway'&&seat.look%3===0)return 'HERE FOR THE GIFT!';
 if(atmosphere.division||atmosphere.rivalry)return [`GO ${team}!`,'THIS ONE MATTERS',`REP ${team}!`][seat.look%3];
 if(seat.side==='home'&&plan.homeTitles>=3&&home.abbr==='SF')return ['COMEBACK KINGS','HIT IT HERE!','SIGN MY BALL?','GO SF!','WE BELIEVE'][seat.look%5];
 return [`LET'S GO ${team}!`,`ALL IN FOR ${team}`,`GO ${team}!`,'HIT IT HERE!','SIGN MY BALL?','WE BELIEVE'][seat.look%6];
}
export function giveawayProp(plan={}){if(plan.promoType!=='giveaway')return null;const text=`${plan.promoId||''} ${plan.promoName||''}`.toLowerCase();return /trophy/.test(text)?'trophy':/bobble/.test(text)?'bobble':/towel/.test(text)?'towel':/card/.test(text)?'card':/cap|hat/.test(text)?'cap':/poster/.test(text)?'poster':/shirt|jersey/.test(text)?'shirt':'gift';}
