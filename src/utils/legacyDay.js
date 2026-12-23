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
