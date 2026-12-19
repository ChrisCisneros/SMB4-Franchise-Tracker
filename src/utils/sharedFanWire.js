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
 const prior=read(old?.posts),known=new Set(prior.map(p=>p.id)),fresh=[],context=social.inning||(social.offseason?'Offseason':social.phase==='postgame'?'Final':social.phase==='warmup'?'Pregame':'League day');
 const candidates=arr(social.streamPosts),limit=!old?8:old.token!==social.eventToken?(social.isBigMoment?5:3):2;
 for(const p of candidates){if(!p?.id||!p.text||known.has(p.id)||fresh.some(q=>similarText(q.text,p.text))||prior.some(q=>similarText(q.text,p.text)))continue;if(p.parentId&&!known.has(p.parentId)&&!fresh.some(q=>q.id===p.parentId))continue;fresh.push(clean(p,context));if(fresh.length>=limit)break;}
 // Recall an actual earlier remark from this session; never make up a score or past statement.
 if(old?.token!==social.eventToken&&social.phase==='live'&&hash(social.eventToken)%3===0){const previous=prior.find(p=>p.kind==='fan'&&p.team&&p.contextLabel!==context);const response=fresh.find(p=>p.kind==='fan'&&p.team&&p.team.id!==previous?.team?.id&&!p.parentId);if(previous&&response){response.parentId=previous.id;response.replyTo=previous.handle;response.quotedText=previous.text;}}
 const historical=arr(social.recordedPosts).filter(p=>p?.id&&!known.has(p.id)&&!fresh.some(q=>q.id===p.id)).slice(old?-4:-10).map(p=>clean(p,context));
 if(!fresh.length&&!historical.length)return undefined;
 const posts=[...fresh.reverse(),...historical.reverse(),...prior].slice(0,55);sessions[id]={key,stream:social.streamKey,token:social.eventToken||'',updatedAt:now,posts:JSON.stringify(posts)};
 return {version:1,sessions:Object.fromEntries(Object.entries(sessions).sort((a,b)=>Number(b[1].updatedAt)-Number(a[1].updatedAt)).slice(0,5))};
}
