import {legacyPresentation,LEGACY_COLORS} from './legacyDay.js';
import {crowdHash,crowdBreak} from './crowdExperience.js';

// Presentation state only; never mutate a game, a ticket, or a result.
export function entertainmentTheme(plan={},game={}){
 const id=String(plan.promoId??game.promotion?.id??'').toLowerCase();
 const name=String(plan.promoName??game.promotion?.name??'');
 const text=`${id} ${name}`.toLowerCase();
 if(legacyPresentation(plan,game))return {kind:'legacy',label:'LEGACY DAY',colors:LEGACY_COLORS};
 if(/retro.scoreboard|throwback|scorecard|radio.night|retro.jersey|history.night|old.timers/.test(text))return {kind:'retro',label:name||'RETRO NIGHT',colors:['#191f16','#d8ab58','#ffdf94']};
 if(/video.game|80s|90s|neon/.test(text))return {kind:/video.game/.test(text)?'arcade':'neon',label:name||'NEON NIGHT',colors:['#211749','#79e5db','#f489cf']};
 if(/championship|champ.anniversary|ring.night|mini.trophy/.test(text)||game.ceremonyMessage)return {kind:'champion',label:game.ceremonyMessage||name,colors:['#392c1b','#c29a4b','#ffe6a1']};
 if(/hawaiian|tropical/.test(text))return {kind:'tropical',label:name,colors:['#155c69','#f7b86b','#f68c9f']};
 if(/opening.day|all.star/.test(text))return {kind:'opening',label:name,colors:['#263c6a','#bc5257','#fff2d5']};
 if(/fireworks/.test(text))return {kind:'fireworks',label:name,colors:['#252048','#edb56c','#c3a6f7']};
 if(/rivalry|division.showdown|first.place|pennant.race|section.takeover/.test(text))return {kind:'rivalry',label:name,colors:['#26323f','#df7753','#f8d4a0']};
 if(/food|bites/.test(text))return {kind:'food',label:name,colors:['#5c3824','#e6a75e','#ffe7b4']};
 if(/kids|family|mascot|fan.cam|photo.night/.test(text))return {kind:'family',label:name,colors:['#24566e','#8fd0de','#ffe4a2']};
 if(/service|military|first.responders|teacher|healthcare|charity|community|local.heroes|fan.appreciation/.test(text))return {kind:'community',label:name,colors:['#27475c','#9ecbdf','#f5e1ac']};
 if(plan.promoType==='giveaway'||/giveaway|bobble|pennant|collector/.test(text))return {kind:'giveaway',label:name,colors:['#503d61','#bca5e2','#ffe4ac']};
 return {kind:'club',label:name,colors:null};
}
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
