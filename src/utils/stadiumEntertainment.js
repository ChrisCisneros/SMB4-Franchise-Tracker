import {crowdHash,crowdBreak} from './crowdExperience.js';

// Presentation state only; never mutate a game, a ticket, or a result.
export {promotionTheme as entertainmentTheme} from './promotionPresentation.js';
export function traditionSlots(plan={}){return plan.promoId==='supporters'||plan.promoId==='rally-towel'||plan.rivalryHeat>=65?[1,3,5,6,8]:[2,4,6,8];}
export function newEntertainmentState(){return {played:[],active:null,lastEnd:-Infinity};}
export function tickTradition(state,{plan={},game={},clock=0,dt=0,traditions=[],blocked=false,enabled=true,allowStart=true}={}){
 if(!enabled||game.status==='Final'){state.active=null;return null;}
 if(game.status!=='Live'||blocked)return null;
 if(state.active){state.active.remaining-=Math.max(0,dt);if(state.active.remaining>0)return state.active.kind;state.active=null;state.lastEnd=clock;}
 if(!allowStart||clock-state.lastEnd<48000)return null;
 const inning=Number(game.inning)||1;
 // Skip missed slots rather than playing a backlog after opening the ballpark late.
 const due=traditionSlots(plan).filter(n=>n<=inning&&!state.played.includes(n)).at(-1);
 if(due===undefined)return null;
 const choices=traditions.length?traditions:['CLAP','FLAG SALUTE','TOWEL RIPPLE'];
 const kind=choices[(crowdHash(plan.key||'park')+state.played.length)%choices.length];
 state.played=[...new Set([...state.played,...traditionSlots(plan).filter(n=>n<=due)])];
 state.active={kind,remaining:15000,slot:due};return kind;
}
export function cameraEventKey(plan,breakKey,program,beat){
 if(!/CAM|LUCKY SEAT|BEST SIGN/.test(program||''))return '';
 if(program==='LUCKY SEAT')return `${plan.key}:lucky-seat`;
 return `${breakKey}:${program}:${Math.floor((beat||0)/12000)}`;
}
export function selectCameraFans({plan,program,key,pool,lockedIds}){
 if(Array.isArray(lockedIds))return lockedIds.map(id=>pool.find(s=>s.i===id)).filter(Boolean);
 const adults=program==='KISS CAM'?pool.filter(s=>s.look%23!==0&&!s.commissioner):program==='LUCKY SEAT'?pool.filter(s=>!s.commissioner):pool;
 const adjacent=s=>adults.filter(t=>t.i!==s.i&&t.section===s.section&&t.r===s.r&&t.wing===s.wing&&Math.abs(t.c-s.c)===1);
 const choices=program==='KISS CAM'?adults.filter(s=>adjacent(s).length):adults;
 const first=choices[crowdHash(`${plan.key}:${key}`)%Math.max(1,choices.length)];
 if(!first)return [];
 const partner=program==='KISS CAM'?adjacent(first)[0]:program==='LOOK-ALIKE CAM'?adults.find(s=>s.i!==first.i&&s.look%5===first.look%5):null;
 return partner?[first,partner]:[first];
}
export function homePresentation(event){return event&&(event.side==='home'||(event.side==null&&/foul|delay/i.test(event.type||event.label||'')))?event:null;}
export function strikeoutCells(strikeouts=[]){return strikeouts.map((s,i)=>({backward:s.type==='calledstrikeout',n:i+1}));}
