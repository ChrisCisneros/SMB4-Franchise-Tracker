import {rememberPredictions,predictionReceipts,gameCallback} from './fanMemory';
// A bounded, presentation-only document. Never mutates games, teams or archives.
import {hash,similarText} from './livingBallpark';
export const FAN_WIRE_PATH='leagueSocialWire';
export const wireSessionId=key=>`w${hash(key).toString(36)}`;
const arr=x=>Array.isArray(x)?x:[];
const read=x=>{try{const v=JSON.parse(x||'[]');return arr(v).filter(p=>p?.id&&typeof p.text==='string').slice(0,60)}catch{return []}};
export function sharedWirePosts(root,key){const entry=root?.sessions?.[wireSessionId(key)];return entry?.key===key?read(entry.posts):[];}
export function sharedWireHistory(root){return Object.values(root?.sessions||{}).sort((a,b)=>Number(b.updatedAt)-Number(a.updatedAt)).slice(0,5).flatMap(e=>read(e.posts));}
const cleanTeam=t=>t?{id:t.id,abbr:t.abbr,city:t.city||'',name:t.name||''}:null;
function clean(p,context){return {...p,team:cleanTeam(p.team),contextLabel:p.contextLabel||context,...(p.visual?{visual:{...p.visual,campaign:{...p.visual.campaign,team:cleanTeam(p.visual.campaign?.team)}}}:{})};}
export function mergeFanWire(root,social,now){if(!social?.gameKey||social.phase==='idle'||!social.streamKey)return undefined;
 const key=social.gameKey,id=wireSessionId(key),sessions={...(root?.sessions||{})},old=sessions[id]?.key===key?sessions[id]:null;
 if(old?.stream===social.streamKey||Number(old?.updatedAt||0)>now)return undefined;
 const prior=read(old?.posts),memory=arr(old?.memory).filter(p=>p?.id&&typeof p.text==='string').slice(0,240),known=new Set([...prior,...memory].map(p=>p.id)),fresh=[],context=social.inning||(social.offseason?'Offseason':social.phase==='postgame'?'Final':social.phase==='warmup'?'Pregame':'League day');
 const receipts=predictionReceipts(root?.predictions,social.predictionContext,root?.receiptIds);const callback=old?.token!==social.eventToken?gameCallback(prior,social):null;const candidates=[...receipts.slice(0,1),...(callback?[callback]:[]),...arr(social.streamPosts)],limit=!old?8:old.token!==social.eventToken?(social.isBigMoment?5:3):2;
 for(const p of candidates){if(!p?.id||!p.text||known.has(p.id)||fresh.some(q=>similarText(q.text,p.text))||prior.some(q=>similarText(q.text,p.text))||memory.some(q=>similarText(q.text,p.text)))continue;if(p.parentId&&!prior.some(q=>q.id===p.parentId)&&!fresh.some(q=>q.id===p.parentId))continue;fresh.push(clean(p,context));if(fresh.length>=limit)break;}
 const historical=arr(social.recordedPosts).filter(p=>p?.id&&!known.has(p.id)&&!fresh.some(q=>q.id===p.id)).slice(old?-4:-10).map(p=>clean(p,context));
 if(!fresh.length&&!historical.length&&now-Number(old?.updatedAt||0)<60000)return undefined;
 if(!fresh.length&&!historical.length&&!old)return undefined;
 const posts=[...fresh.reverse(),...historical.reverse(),...prior].slice(0,55);sessions[id]={key,stream:social.streamKey,token:social.eventToken||'',updatedAt:now,posts:JSON.stringify(posts),memory:[...new Map([...posts,...memory].map(p=>[p.id,{id:p.id,text:p.text}])).values()].slice(0,240)};
 const predictions=rememberPredictions(root?.predictions,fresh);const receiptIds=[...new Set([...fresh.filter(p=>p.receipt).map(p=>p.id),...arr(root?.receiptIds)])].slice(0,240);
 return {version:2,predictions,receiptIds,sessions:Object.fromEntries(Object.entries(sessions).sort((a,b)=>Number(b[1].updatedAt)-Number(a[1].updatedAt)).slice(0,5))};
}
