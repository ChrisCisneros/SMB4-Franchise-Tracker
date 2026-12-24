import {promotionTheme} from './promotionPresentation.js';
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
 const theme=promotionTheme(plan,game);if(!theme.colors)return null;
 return {kind:theme.kind==='legacy'?'heritage':theme.kind==='champion'?'championship':theme.kind==='pets'?'pets':theme.kind==='retro'?'heritage':theme.kind,colors:theme.colors,icon:theme.kind==='pets'?'PAW':'*',name:theme.kind==='legacy'?'NMLB Legacy Day':theme.label};
}
