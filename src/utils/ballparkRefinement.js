import {legacyPresentation} from './legacyDay.js';
import {fieldTimeline} from './fieldMotion.js';
export const HOMER_REVEAL_MS=fieldTimeline({type:'homerun',kind:'batted'}).runnersAt;
export function homerAnticipation(event,now=Date.now()){
 if(event?.type!=='homerun'||!event.id)return null;
 const age=now-Number(event.id),side=event.battingSide||event.beneficiarySide||event.side;
 if(age<0||age>=HOMER_REVEAL_MS||!['home','away'].includes(side))return null;
 return {side,age,progress:Math.min(1,age/HOMER_REVEAL_MS),label:age<900?'CONTACT!':age<3400?'DEEP FLY BALL...':'WILL IT CARRY?'};
}
// No simulated purchases, stats, or game outcomes are modified by these decorations.
export function eventDecor(plan={},game={}){
 if(legacyPresentation(plan,game)&&!game.ceremonyMessage)return {kind:'heritage',colors:['#632bbd','#ffd568','#fff'],icon:'◆',name:'NMLB Legacy Day'};
 const name=String(game.ceremonyMessage||(plan.promoName??game.promotion?.name??'')),id=String(plan.promoId??game.promotion?.id??'');
 const text=`${id} ${name}`.toLowerCase();if(!name&&!id)return null;
 let kind='community',colors=['#8464bd','#e6d6ac','#ece3f5'],icon='*';
 if(game.ceremonyMessage||/championship|ring.night/.test(text)){kind='championship';colors=/league champions/.test(text)?['#c5d5e6','#edf2f5','#839cb6']:['#d6ac55','#f4dc91','#8a643c'];}
 else if(/pride/.test(text)){kind='pride';colors=['#d75d70','#edaa51','#f2da73','#6ba784','#6d99d5','#a17ac8'];}
 else if(/bark|dog|pet/.test(text)){kind='pets';colors=['#6d9c83','#e6d1a7','#8e705d'];}
 else if(/purple|color.out/.test(text)){kind='colorout';colors=['#7744b0','#a47de0','#d7b9fa'];}
 else if(/hawaiian|tropical/.test(text)){kind='tropical';colors=['#ec7c88','#78b69d','#edd377','#62b3ca'];}
 else if(/neon|video.game|80s|90s/.test(text)){kind='neon';colors=['#f27dce','#77e2da','#a595f5'];}
 else if(/heritage|retro|alumni|history|old.timers/.test(text)){kind='heritage';colors=['#bc8b55','#e7d1a7','#657d85'];}
 else if(/opening|first pitch/.test(text)){kind='opening';colors=['#ba5358','#f4ece1','#557baa'];}
 else if(/firework/.test(text)){kind='fireworks';colors=['#c49bdc','#efd074','#f7f2d5'];}
 else if(/fan.appreciation|finale/.test(text)){kind='appreciation';colors=['#ecd17f','#ca9b4e','#f3e7cb'];}
 else if(/food|bites/.test(text)){kind='food';colors=['#df955b','#d4be72','#76a184'];}
 else if(plan.promoType==='giveaway'||/giveaway|bobble|pennant|cards|beanie/.test(text)){kind='giveaway';colors=['#bc99e5','#eed49a','#e9e2ef'];}
 return {name:name||id.replace(/-/g,' '),kind,colors,icon};
}
