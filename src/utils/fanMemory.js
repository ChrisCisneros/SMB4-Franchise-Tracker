// Fictional predictions are remembered only if their original post was published.
// This metadata lives with the bounded social wire, not the league's scoring data.
const arr=x=>Array.isArray(x)?x:[];
export function rememberPredictions(old,posts){
 const records=arr(old).filter(x=>x?.id&&x?.prediction?.season&&x?.team?.id&&typeof x.text==='string');
 for(const p of arr(posts)){const v=p?.prediction;if(!v?.season||!p?.team?.id||v.teamId!==p.team.id||!Number.isInteger(v.target)||v.target<0||v.target>40||!p.id||!p.handle)continue;records.unshift({id:p.id,handle:p.handle,name:p.name,team:{id:p.team.id,abbr:p.team.abbr},text:p.text,prediction:v});}
 return [...new Map(records.map(p=>[p.id,p])).values()].slice(0,120);
}
export function predictionReceipts(memory,context,done=[]){
 if(!context||context.offseason)return [];
 const output=[],seen=new Set(arr(done));for(const p of arr(memory)){const v=p?.prediction;if(!v||v.season!==context.season)continue;const t=arr(context.teams).find(t=>t.id===v.teamId);if(!t)continue;
 const w=Number(t.wins),l=Number(t.losses),played=w+l;if(!Number.isInteger(w)||!Number.isInteger(l)||w<0||l<0||played<20||played>40)continue;
 const stage=played===40?'final':'midseason',id=`receipt-${p.id}-${stage}`;if(seen.has(id))continue;
 const pace=Math.round(w/played*40),text=played===40?`${p.handle} called at least ${v.target} wins before the season. ${t.abbr} finished ${w}–${l}. ${w>=v.target?'That prediction landed.':'The receipts say otherwise.'}`:`Checking ${p.handle}'s preseason call: ${t.abbr} is ${w}–${l}, on a ${pace}-win pace toward a ${v.target}-win target. Nothing settled yet.`;
 output.push({id,kind:'media',name:'NMLB Network Desk',handle:'@NMLBNetwork',badge:'NETWORK',tone:'media',team:null,text,quotedText:p.text,replyTo:p.handle,contextLabel:played===40?'Prediction review':'Midseason check-in',likes:42,reposts:8,receipt:true});
 }return output;
}

// Callbacks require an actual prior post and a material change to the same game's score.
// The director never invents a prior prediction, celebration or quote.
export function gameCallback(prior,social){
 const c=social?.gameSnapshot;if(!c||!['live','postgame'].includes(social.phase)||!c.gameKey)return null;
 const list=arr(prior),used=new Set(list.filter(p=>p.callbackTo).map(p=>p.callbackTo));
 const old=list.find(p=>{const o=p.gameSnapshot;if(p.kind!=='fan'||!p.team?.id||!o||o.gameKey!==c.gameKey||used.has(p.id)||!o.leaderId||o.leaderId!==p.team.id)return false;if(o.a===c.a&&o.h===c.h)return false;
 return o.leaderId!==c.leaderId&&(o.gap>=3||Boolean(c.leaderId))||o.leaderId===c.leaderId&&c.gap>=8&&o.gap<=2;});
 if(!old)return null;const o=old.gameSnapshot;const fan=arr(social.streamPosts).find(p=>p.kind==='fan'&&p.team?.id&&p.team.id!==old.team.id&&!p.parentId&&!p.prediction&&p.gameSnapshot?.gameKey===c.gameKey);if(!fan)return null;
 const text=o.leaderId!==c.leaderId?`That was at ${o.score}. ${c.leaderId?`Now it's ${c.score}.`:`Now we're tied: ${c.score}.`} Baseball has a long memory.`:`That was only a ${o.gap}-run margin. Look at it now: ${c.score}.`;
 return {id:`callback-${old.id}-${c.a}-${c.h}`,kind:'fan',name:fan.name,handle:fan.handle,team:fan.team,badge:fan.badge,tone:fan.tone,style:fan.style,goal:fan.goal,text,quotedText:old.text,replyTo:old.handle,parentId:old.id,callbackTo:old.id,contextLabel:c.stage,gameSnapshot:c,likes:22,reposts:4};
}
