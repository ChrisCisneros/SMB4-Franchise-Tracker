import {normalizeSeasonCalendar,calendarNumbers,isCalendarAnchorGame,inferredLeagueDayIndex,anchorRegularFinals} from './seasonCalendarUtils.js';

// A league holiday belongs to a calendar slot, not a carried-over promotion.
export const LEGACY_COLORS=['#512b83','#a879d8','#ffdf86'];
export const LEGACY_SLOT=12;
const named=value=>/(?:legacy|founders[’']?)\s+day/i.test(String(value||''))||/^(?:legacy|founders)$/.test(String(value||'').toLowerCase());
export const isLegacyPromotion=(promo={})=>Boolean(promo&&[promo.id,promo.promoId,promo.promoName,promo.name,promo.displayName].some(named));
const validSlot=n=>Number.isInteger(n)&&n>=0&&n<56;
export function legacyPresentation(plan={},game={},promo=null){
 if(plan.previewThemeOverride)return plan.previewThemeOverride==='legacy';
 if(game.gameType==='playoff'||plan.playoff)return false;
 // The resolved plan is authoritative, including an explicit false.
 if(typeof plan.founders==='boolean')return plan.founders;
 if(validSlot(game.leagueSlot))return game.leagueSlot===LEGACY_SLOT;
 const stored=game.operations?.plan||game.ballparkPlan;
 if(typeof stored?.founders==='boolean')return stored.founders;
 return Boolean(isLegacyPromotion(plan)||isLegacyPromotion(game.promotion)||isLegacyPromotion(promo));
}
export function isLegacyDay(data={},game={},teams=[],promo=null,plan={},gameNumber=0){
 if(game.gameType==='playoff'||plan.playoff)return false;
 if(validSlot(game.leagueSlot))return game.leagueSlot===LEGACY_SLOT;
 const hasMatchup=Boolean(game.homeTeamId&&game.awayTeamId);
 const anchor=!hasMatchup||isCalendarAnchorGame(game,data,teams);
 const final=game.status==='Final';
 const stored=game.operations?.plan||game.ballparkPlan;
 if(anchor&&(!final||!game.seasonName||!data.activeSeasonName||game.seasonName===data.activeSeasonName)){
  const n=Number(game.seasonGameNumber||gameNumber||(final?(plan.gameNumber||stored?.gameNumber||0):anchorRegularFinals(data,teams).length+1));
  if(n>0){const slot=normalizeSeasonCalendar(data).findIndex(cell=>calendarNumbers(cell).includes(n));if(slot>=0)return slot===LEGACY_SLOT;}
 }
 // Unmapped historical games use their own saved record, never today's date.
 if(final)return legacyPresentation(Object.keys(plan).length?plan:(stored||{}),game,promo);
 return inferredLeagueDayIndex(data,teams)===LEGACY_SLOT;
}
// Ignore stale holiday promotions outside their scheduled day; unrelated events survive.
export function promotionForLegacyDay(promo,holiday){return !holiday&&isLegacyPromotion(promo)?null:promo;}
export function legacyShirt(plan={},seat={}){
 if(!plan.founders||!Number.isFinite(seat.look)||seat.i<0||seat.look%100>=45)return null;
 return ['#7437ad','#8d4ed0','#ab78dd','#5c2689'][Math.floor(seat.look/100)%4];
}

// Holiday programs occupy otherwise ordinary breaks; protected events keep their slots.
export function legacyBreakProgram(plan={},game={},elapsed=0){
 if(!legacyPresentation(plan,game)||game.status!=='Live'||game.ceremonyMessage)return null;
 const phase=String(game.inningStatus||'').trim().toLowerCase();
 if(['end 1','mid 2','end 6','end 7'].includes(phase)&&elapsed<8500)return 'HAPPY LEGACY DAY!';
 if(phase==='end 3'&&elapsed<24000)return 'LEGACY DAY TRIVIA';
 return null;
}
export function legacyMosaicEligible(plan={},game={}){
 if(!legacyPresentation(plan,game)||game.status!=='Live'||game.ceremonyMessage)return false;
 const phase=String(game.inningStatus||'').trim().toLowerCase();
 return ['mid 4','end 4','end 5','mid 6','end 6'].includes(phase);
}
export function legacyTrivia(data={},plan={},game={}){
 const history=(data.seasonHistory||[]).map(s=>({name:s.seasonName||s.name,champ:s.championAbbr||s.championTeamId||s.playoffBracket?.finals?.winnerTeamId||s.playoffBracket?.worldSeries?.winnerTeamId})).filter(s=>s.name&&s.champ);
 const teams=data.teams||[];
 const valid=history.map(s=>({...s,club:teams.find(t=>String(t.id)===String(s.champ))?.abbr||(/^[A-Z]{2,3}$/.test(String(s.champ))?s.champ:null)})).filter(s=>s.club);
 if(valid.length){const s=valid[(Number(String(game.seasonName||plan.season||'').match(/\d+/)?.[0])||0)%valid.length];return {question:`WHO WON ${String(s.name).toUpperCase()}?`,answer:`ANSWER: ${s.club} · WORLD SERIES CHAMPIONS`};}
 const n=Number(String(game.seasonName||plan.season||data.activeSeasonName||'').match(/\d+/)?.[0]);
 return Number.isSafeInteger(n)&&n>0?{question:'WHICH NMLB SEASON IS THIS?',answer:`ANSWER: SEASON ${n}`}:{question:'WHICH COLORS CELEBRATE LEGACY DAY?',answer:'ANSWER: PURPLE & GOLD'};
}
