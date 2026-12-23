import {normalizeSeasonCalendar,calendarNumbers,isCalendarAnchorGame,inferredLeagueDayIndex} from './seasonCalendarUtils.js';

// A league holiday is independent of a club's promotional giveaway.
export const LEGACY_COLORS=['#512b83','#a879d8','#ffdf86'];
const named=value=>/(?:legacy|founders[’']?)\s+day/i.test(String(value||''))||/^(?:legacy|founders)$/.test(String(value||'').toLowerCase());
export function legacyPresentation(plan={},game={},promo=null){
 if(plan.previewThemeOverride)return plan.previewThemeOverride==='legacy';
 if(game.gameType==='playoff'||plan.playoff)return false;
 return Boolean(plan.founders||game.ballparkPlan?.founders||game.operations?.plan?.founders||[plan.promoId,plan.promoName,game.promotion?.id,game.promotion?.name,game.promotion?.displayName,promo?.id,promo?.promoId,promo?.name,promo?.displayName].some(named));
}
export function isLegacyDay(data={},game={},teams=[],promo=null,plan={},gameNumber=0){
 if(game.gameType==='playoff'||plan.playoff)return false;
 if(legacyPresentation(plan,game,promo))return true;
 if(Number.isInteger(game.leagueSlot)&&game.leagueSlot>=0)return game.leagueSlot===12;
 const hasMatchup=Boolean(game.homeTeamId&&game.awayTeamId);
 const anchor=!hasMatchup||isCalendarAnchorGame(game,data,teams);
 const n=Number(game.seasonGameNumber||gameNumber||0);
 if(anchor&&n>0){const slot=normalizeSeasonCalendar(data).findIndex(cell=>calendarNumbers(cell).includes(n));if(slot>=0)return slot===12;}
 // Historical finals must not inherit the present day's celebration.
 if(game.status==='Final')return false;
 return inferredLeagueDayIndex(data,teams)===12;
}
export function legacyShirt(plan={},seat={}){
 if(!plan.founders||!Number.isFinite(seat.look)||seat.i<0||seat.look%100>=45)return null;
 return ['#7437ad','#8d4ed0','#ab78dd','#5c2689'][Math.floor(seat.look/100)%4];
}
