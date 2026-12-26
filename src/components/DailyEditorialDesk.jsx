import React,{useEffect,useMemo,useState} from 'react';
import {ref,get,query,orderByKey,limitToLast,endBefore,runTransaction} from 'firebase/database';
import {db} from '../firebase';
import {makeLeaguePlan} from '../utils/leagueSchedule';
import {newspaperCopy,issueKey,submissionCoverage} from '../utils/dailyEditorial';
import {recordedGames} from '../utils/anniversaryExpansion';
import ChronicleEdition from './ChronicleEdition';
const PATH='chronicleDailyIssuesV1';
function useSlate(data,teams){return useMemo(()=>{
 const plan=makeLeaguePlan(data,teams),groups=new Map();
 for(const f of plan.games){if(!f.f||f.d<0)continue;if(!groups.has(f.d))groups.set(f.d,[]);groups.get(f.d).push(f.f);}
 const seen=new Set([...groups.values()].flat().map(g=>String(g.id)));
 // Postseason or legacy entries with an explicit slot can join their actual edition.
 const active=recordedGames(data).filter(g=>g.seasonName===data.activeSeasonName||(!g.seasonName&&data.leagueExtras?.preparedSeason!==data.activeSeasonName));
 for(const g of active){if(seen.has(String(g.id))||!Number.isInteger(g.leagueSlot)||g.leagueSlot<0)continue;if(!groups.has(g.leagueSlot))groups.set(g.leagueSlot,[]);groups.get(g.leagueSlot).push(g);seen.add(String(g.id));}
 const remaining=active.filter(g=>!seen.has(String(g.id)));
 return {today:plan.today,groups,plan,remaining};
 },[data,teams]);}
const before=(groups,slot)=>[...groups].filter(([d])=>d<slot).sort(([a],[b])=>a-b).flatMap(([,g])=>g);
const eventList=data=>data.leagueExtras?.makingHistory?.events||[];
function upcomingSlate(plan,slot,teams){
 const abbr=id=>teams.find(t=>String(t.id)===String(id))?.abbr||String(id);
 const ranked=plan.games.filter(g=>!g.f&&g.d>=slot&&g.d<=slot+6).sort((a,b)=>a.d-b.d||Number(a.kind==='Projected')-Number(b.kind==='Projected')||Number(!!b.national)-Number(!!a.national)||(b.heat||0)-(a.heat||0)||String(a.a).localeCompare(String(b.a)));
 const chosen=[],covered=new Set();for(const g of ranked){if(covered.has(g.a)||covered.has(g.h))continue;chosen.push(g);covered.add(g.a);covered.add(g.h);if(chosen.length===9)break;}
 for(const g of ranked){if(chosen.length===9)break;if(!chosen.includes(g))chosen.push(g);}
 return chosen.sort((a,b)=>a.d-b.d).map(g=>({away:abbr(g.a),home:abbr(g.h),day:`Day ${g.d+1}`,time:g.time||'',projected:g.kind==='Projected',featured:!!g.national}));
}
export function EditorialPublisher({data,teams,enabled}){
 const {today,groups}=useSlate(data,teams);
 useEffect(()=>{if(!enabled||!data.activeSeasonName||!teams.length)return;let cancelled=false;
 async function save(){for(const [slot,games] of groups){if(cancelled||slot>=today||!games.length)continue;const key=issueKey(data.activeSeasonName,slot),target=ref(db,`${PATH}/${key}`);try{const existing=await get(target);if(existing.exists())continue;if(cancelled)return;const copy=newspaperCopy(games,teams,before(groups,slot),eventList(data));await runTransaction(target,old=>old||{season:data.activeSeasonName,slot,...copy,publishedAt:new Date().toISOString()},{applyLocally:false});}catch(e){console.warn('Chronicle archive write failed',e);break;}}}
 save();return()=>{cancelled=true};},[today,groups,enabled,data.activeSeasonName,teams,data.leagueExtras?.makingHistory?.events]);return null;
}
// Old seasons and finals without a league day remain discoverable, without treating
// real-world input dates as the current season's newspaper calendar.
function historicalEditions(data,remaining){
 const result=new Map();const add=(g,season)=>{const slot=Number.isInteger(g.leagueSlot)&&g.leagueSlot>=0?g.leagueSlot:null;const date=g.date||'Undated';const key=JSON.stringify([season,slot,slot===null?date:'']);if(!result.has(key))result.set(key,{key,season,slot,date,games:[]});result.get(key).games.push(g);};
 for(const g of remaining)add(g,data.activeSeasonName||'Current season');
 for(const g of recordedGames(data)){if(g.seasonName&&g.seasonName!==data.activeSeasonName)add(g,g.seasonName);}
 return [...result.values()].sort((a,b)=>String(b.season).localeCompare(String(a.season),undefined,{numeric:true})||(b.slot??-1)-(a.slot??-1)||String(b.date).localeCompare(String(a.date)));
}
export default function DailyEditorialDesk({ctx,network=false}){
 const {data,teams}=ctx,{today,groups,plan,remaining}=useSlate(data,teams);
 const days=[...groups.keys()].sort((a,b)=>b-a),[selected,setSelected]=useState(''),[archive,setArchive]=useState([]),[cursor,setCursor]=useState(''),[error,setError]=useState(''),[stored,setStored]=useState(null),[historic,setHistoric]=useState('');
 const histories=useMemo(()=>historicalEditions(data,remaining),[data,remaining]);
 const batchMode=selected==='latest',slot=selected===''||batchMode?today:Number(selected),old=histories.find(h=>h.key===historic);
 const submission=useMemo(()=>submissionCoverage(data,groups,teams),[data.games,data.activeSeasonName,groups,teams]);
 const otherWalkoffs=submission.walkoffs.filter(w=>w.slot!==slot);
 const batchCopy=useMemo(()=>{if(!batchMode)return null;const c=newspaperCopy(submission.batch,teams,[],eventList(data),[],false);return {...c,races:[],form:[],rivalries:[],upcoming:[],body:c.body+' This submission may span multiple league days; it is not a single daily edition.'};},[batchMode,submission,teams,data.leagueExtras?.makingHistory?.events]);
 const liveCopy=useMemo(()=>newspaperCopy(groups.get(slot)||[],teams,before(groups,slot),eventList(data),slot===today?upcomingSlate(plan,today,teams):[]),[groups,slot,teams,data.leagueExtras?.makingHistory?.events,plan,today]);
 const historicCopy=useMemo(()=>old?newspaperCopy(old.games,teams,old.slot===null?[]:histories.filter(h=>h.season===old.season&&h.slot!==null&&h.slot<old.slot).flatMap(h=>h.games),eventList(data)):null,[old,histories,teams,data.leagueExtras?.makingHistory?.events]);
 const baseCopy=stored||(old?.slot===null&&historicCopy?{...historicCopy,races:[],form:[]}:historicCopy)||batchCopy||(!network&&selected===''&&otherWalkoffs.length?{...liveCopy,body:liveCopy.body+' Latest submission, outside this edition: '+otherWalkoffs.map(w=>`${w.score} (walk-off · ${w.slot===null?'league day unassigned':`Day ${w.slot+1}`})`).join('; ')+'.'}:liveCopy);
 const recordUpdates=(data.leagueExtras?.playerRecordChanges||[]).filter(e=>e.season===data.activeSeasonName&&['Record broken','Record extended','Record tied','Rank gained'].includes(e.kind));const lastByPlayer=new Map();for(const e of recordUpdates){const key=e.stat+':'+e.holder;if(!lastByPlayer.has(key))lastByPlayer.set(key,e);}const recentRecords=[...lastByPlayer.values()].slice(0,8);const copy=!stored&&!old&&!batchMode&&slot===today&&recentRecords.length?{...baseCopy,notebook:[...(baseCopy.notebook||[]),{id:'record-book-update',headline:'From the Record Book · latest saved updates',body:recentRecords.map(e=>`${e.holder}: ${e.kind.toLowerCase()} (${e.stat.toUpperCase()} ${e.previous??'new'} → ${e.value})${e.overtook?.length?' · passed '+e.overtook.join(', '):''}`).join('; ')+'. These are manually saved statistical updates, not results attributed to this league day.'}]}:baseCopy;
 async function load(more=false){try{const base=ref(db,PATH),q=more&&cursor?query(base,orderByKey(),endBefore(cursor),limitToLast(20)):query(base,orderByKey(),limitToLast(20));const snap=await get(q),rows=[];snap.forEach(s=>{rows.push({key:s.key,...s.val()})});setCursor(rows.length===20?rows[0].key:'');setArchive(old=>more?[...old,...rows.reverse()]:rows.reverse());setError('');}catch(e){setError('Archive unavailable: '+e.message)}}
 if(network)return <section className="net72-panel"><small>NMLB NETWORK · DEVELOPING COVERAGE</small><h2>Around the league today</h2><h3>{liveCopy.headline}</h3><p>{data.activeSeasonName} · Day {today+1}</p><p>{liveCopy.body}</p><div>{liveCopy.rows.map(r=><p key={r.id}><b>{r.score}</b>{r.walk?' · Walk-off':''}{r.extra?` · ${r.innings} innings`:''}</p>)}</div></section>;
 const returnToday=()=>{setStored(null);setHistoric('');setSelected('');};
 const controls=<><div className="lw-paper-controls"><label>League day<select value={selected} onChange={e=>{setSelected(e.target.value);setStored(null);setHistoric('')}}><option value="">Today · Day {today+1}</option>{submission.batch.length>0&&<option value="latest">Latest submission · {submission.batch.length} finals</option>}{days.map(d=><option key={d} value={d}>Day {d+1}</option>)}</select></label><label>Historical editions & unassigned finals<select value={historic} onChange={e=>{setHistoric(e.target.value);setStored(null)}}><option value="">Choose a historical edition</option>{histories.map(h=><option key={h.key} value={h.key}>{h.season} · {h.slot!==null?`Day ${h.slot+1}`:`Recorded ${h.date} (league day unknown)`}</option>)}</select></label></div>{!stored&&!old&&!batchMode&&otherWalkoffs.length>0&&<p className="chronicle791-caption">Recent walk-offs in other editions: {otherWalkoffs.map(w=><React.Fragment key={w.id}><span>{w.score} · </span>{w.slot===null?<button onClick={()=>{setSelected("latest");setHistoric("")}}>Latest submission</button>:<button onClick={()=>{setSelected(String(w.slot));setHistoric("")}}>Day {w.slot+1}</button>}{" "}</React.Fragment>)}</p>}<details style={{marginBottom:18}}><summary>Published issue archive</summary><button onClick={()=>load(false)}>Browse published issues</button>{archive.map(a=><p key={a.key}><button onClick={()=>{setStored(a);setHistoric('')}}>{a.season} · Day {a.slot+1} — {a.headline}</button></p>)}{cursor&&<button onClick={()=>load(true)}>Older issues</button>}{error&&<p role="alert">{error}</p>}</details>{(stored||old||selected!=='')&&<p><button onClick={returnToday}>Return to today's Chronicle</button></p>}</>;
 const season=stored?.season||old?.season||data.activeSeasonName||'NMLB';
 const editionLabel=stored?`Day ${stored.slot+1} · Published edition`:old?old.slot!==null?`Day ${old.slot+1} · Historical edition`:`Recorded ${old.date} · League day unknown`:batchMode?'Latest submission · Multiple league days possible':`League day ${slot+1} · ${slot===today?'Developing coverage':'Daily edition'}`;
 return <ChronicleEdition {...{copy,season,editionLabel,controls}}/>;
}
