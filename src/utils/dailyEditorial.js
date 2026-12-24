import {isLegacy,rewindEvents} from './anniversaryExpansion.js';
import {latestSimulationBatch} from './simulationReview.js';
// Explicit verification is sufficient even if an older serialized record omitted
// the redundant flag. A manually marked simulation walk-off is explicit evidence
// when no verification field exists; never infer one from a close home win.
export function editorialWalkoff(g){
 return Number(g.homeScore)>Number(g.awayScore)&&g.walkoff!==false&&(g.walkoffVerified===true||(g.walkoffVerified==null&&g.walkoff===true&&(g.quickEntry===true||g.source==='simulation')));
}
export function submissionCoverage(data,groups,teams=[]){
 const batch=latestSimulationBatch(data.games||[],data.activeSeasonName);
 const slots=new Map();for(const [slot,games] of groups)for(const g of games)if(g.id!=null)slots.set(String(g.id),slot);
 const name=id=>teams.find(t=>String(t.id)===String(id))?.abbr||String(id);
 return {batch,walkoffs:batch.filter(editorialWalkoff).map(g=>({id:g.id,slot:slots.get(String(g.id))??null,score:`${name(g.awayTeamId)} ${g.awayScore} – ${g.homeScore} ${name(g.homeTeamId)}`}))};
}
// Compact, deterministic editorial copy. No fabricated play details.
export const issueKey=(season,slot)=>encodeURIComponent(season).replace(/\./g,'%2E')+'-day-'+String(slot+1).padStart(3,'0');
export function editorial(games,teams=[]){
 const name=id=>{const t=teams.find(t=>String(t.id)===String(id));return t?.abbr||String(id)};
 const rows=games.map(g=>{const margin=Math.abs(Number(g.homeScore)-Number(g.awayScore)),home=Number(g.homeScore)>Number(g.awayScore),win=name(home?g.homeTeamId:g.awayTeamId),lose=name(home?g.awayTeamId:g.homeTeamId),innings=Number(g.innings??g.inning??9),walk=editorialWalkoff(g),extra=g.inningsKnown!==false&&innings>9;return {id:String(g.id||`${g.awayTeamId}-${g.homeTeamId}-${g.finalSequence||g.date}`),win,lose,margin,walk,extra,innings,score:`${name(g.awayTeamId)} ${g.awayScore} – ${g.homeScore} ${name(g.homeTeamId)}`,rank:(walk?12:0)+(extra?8+Math.min(innings-9,8):0)+(margin===1?5:0)+(margin>=10?7:0)+(g.gameType==='playoff'?10:0)+(g.championshipClinched?40:g.seriesClinched?25:0)}}).sort((a,b)=>b.rank-a.rank||a.id.localeCompare(b.id));
 const close=rows.filter(r=>r.margin===1),walks=rows.filter(r=>r.walk),extras=rows.filter(r=>r.extra),lead=rows[0];
 const headline=walks.length>=2?'Walk-offs steal the spotlight':lead?.walk?`${lead.win} has the last word`:close.length>=3?'A day on the narrowest of margins':extras.length>=2?'Baseball refuses to end on schedule':lead?lead.walk?`${lead.win} has the last word`:lead.extra?`${lead.win} outlasts ${lead.lose} in ${lead.innings}`:lead.margin>=10?`${lead.win} runs away with the result`:`${lead.win} takes the honours`:'The diamond awaits';
 const body=rows.length?`Across ${rows.length} recorded final${rows.length===1?'':'s'}, ${close.length} came down to a single run, ${walks.length} ended in verified walk-offs and ${extras.length} went beyond nine innings. ${close.length>=3?'The narrow margins were the defining thread: a single run could have changed the complexion of much of the slate. ':walks.length?'The home clubs had the last word in the most dramatic finishes. ':''}${walks.length?'Walk-off watch: '+walks.map(r=>r.score).join('; ')+'. ':''}${extras.length?'Extra-inning battles: '+extras.map(r=>`${r.score} (${r.innings} innings)`).join('; ')+'. ':''} ${lead?`The editorial desk leads with ${lead.score}${lead.walk?', a verified walk-off':lead.extra?', settled in extra innings':''}.`:''}`:'No completed games have been recorded for this league day.';
 const legacyGames=games.filter(isLegacy);const details=games.flatMap(g=>rewindEvents(g).filter(e=>e.walkoff||e.type==='delay'||e.runs>=3).slice(0,2).map(e=>({g,e}))).slice(0,6);
 const notes=details.map(({g,e})=>`${name(g.awayTeamId)} at ${name(g.homeTeamId)}: ${e.half||''} ${e.inning}, ${e.type==='delay'?(e.text||'recorded delay'):e.walkoff?'recorded walk-off':`${e.runs} runs on a ${e.type==='homerun'?'home run':e.type||'scoring play'}`} (${e.awayAfter}–${e.homeAfter}).`);
 const expandedBody=body+(legacyGames.length?` Legacy Day notebook: ${legacyGames.length} completed holiday game${legacyGames.length===1?'':'s'} recorded so far. The league-wide celebration belongs to every franchise, regardless of the result.`:'')+(notes.length?' From the recorded play logs: '+notes.join(' '):'');
 return {headline:legacyGames.length?`Legacy Day: ${headline}`:headline,body:expandedBody,rows,close:close.length,walkoffs:walks.length,extras:extras.length,leadId:lead?.id||''};
}

// A single league-day newspaper, with standings reconstructed as of that edition.
export function newspaperCopy(games,teams=[],prior=[],events=[],future=[],includeRecordContext=true){
 const copy=editorial(games,teams);
 const club=id=>teams.find(t=>String(t.id)===String(id));
 const abbr=id=>club(id)?.abbr||String(id);
 const records=new Map(teams.map(t=>[String(t.id),{id:String(t.id),abbr:t.abbr||String(t.id),league:t.league||'',division:t.division||'',w:0,l:0,rs:0,ra:0,streak:0}]));
 const seen=new Set();
 for(const g of [...prior,...games].sort((a,b)=>(Number(a.finalSequence)||0)-(Number(b.finalSequence)||0)||String(a.finalizedAt||a.date||'').localeCompare(String(b.finalizedAt||b.date||'')))){
  if(g.gameType==='playoff'||(g.id&&seen.has(g.id)))continue;if(g.id)seen.add(g.id);
  const a=records.get(String(g.awayTeamId)),h=records.get(String(g.homeTeamId)),as=Number(g.awayScore),hs=Number(g.homeScore);if(!a||!h||!Number.isFinite(as)||!Number.isFinite(hs)||as===hs)continue;
  for(const [t,rs,ra] of [[a,as,hs],[h,hs,as]]){t.rs+=rs;t.ra+=ra;if(rs>ra){t.w++;t.streak=Math.max(0,t.streak)+1;}else{t.l++;t.streak=Math.min(0,t.streak)-1;}}
 }
 const fmt=t=>`${t.w}–${t.l}`;
 const idFor=g=>String(g.id||`${g.awayTeamId}-${g.homeTeamId}-${g.finalSequence||g.date}`);
 const gameById=new Map(games.map(g=>[idFor(g),g]));
 const lead=copy.rows[0],leadGame=lead&&gameById.get(lead.id);
 const briefs=[];const covered=new Set(lead?[lead.win,lead.lose]:[]);
 const ranked=copy.rows.filter(r=>r!==lead);
 const article=r=>{const g=gameById.get(r.id);const winner=records.get(String(Number(g.homeScore)>Number(g.awayScore)?g.homeTeamId:g.awayTeamId));const total=Number(g.homeScore)+Number(g.awayScore);const headline=g.championshipClinched?`${r.win} are world champions`:g.seriesClinched?`${r.win} wins the series`:r.walk?`${r.win} sends the crowd home happy`:r.extra?`${r.win} survives ${r.innings} innings`:r.margin===1?`${r.win} edges ${r.lose}`:r.margin>=8?`${r.win} overwhelms ${r.lose}`:total>=16?`Runs pile up as ${r.win} beats ${r.lose}`:`${r.win} gets past ${r.lose}`;const context=r.walk?'A verified walk-off decided the contest.':r.extra?`The clubs needed ${r.innings} innings to find a winner.`:r.margin===1?'One run separated the clubs.':total>=16?`The clubs combined for ${total} runs.`:r.margin>=8?`The ${r.margin}-run margin was among the day's decisive results.`:`${r.win} finished ${r.margin} runs clear.`;return {id:r.id,headline,body:`${r.score}. ${context}${includeRecordContext&&winner&&(winner.w+winner.l)&&g.gameType!=='playoff'?` ${winner.abbr} stands at ${fmt(winner)}${winner.streak>=3?` with ${winner.streak} straight wins`:''}.`:''}`};};
 // Prioritize distinct clubs, then fill with other noteworthy games. All finals are in the wire.
 for(const r of ranked){if(covered.has(r.win)||covered.has(r.lose))continue;briefs.push(article(r));covered.add(r.win);covered.add(r.lose);if(briefs.length===8)break;}
 for(const r of ranked){if(briefs.length===8)break;if(!briefs.some(a=>a.id===r.id))briefs.push(article(r));}
 const order=(a,b)=>b.w/(b.w+b.l)-a.w/(a.w+a.l)||b.w-a.w||a.l-b.l||a.abbr.localeCompare(b.abbr);
 const divisions=new Map();for(const t of records.values()){if(!t.league||!t.division||!t.w&&!t.l)continue;const k=`${t.league} ${t.division}`;if(!divisions.has(k))divisions.set(k,[]);divisions.get(k).push(t);}
 const races=[...divisions].sort(([a],[b])=>a.localeCompare(b)).map(([name,list])=>{list.sort(order);const a=list[0],b=list[1],gb=b?((a.w-b.w)+(b.l-a.l))/2:null;return {name,leader:a.abbr,record:fmt(a),runner:b?.abbr||'',runnerRecord:b?fmt(b):'',gap:gb};});
 const form=[...records.values()].filter(t=>Math.abs(t.streak)>=3).sort((a,b)=>Math.abs(b.streak)-Math.abs(a.streak)||a.abbr.localeCompare(b.abbr)).slice(0,6).map(t=>({team:t.abbr,record:fmt(t),streak:t.streak}));
 const gameIds=new Set(games.filter(g=>g.id!=null).map(g=>String(g.id)));const uniqueEvents=new Map();for(const e of [...events,...games.flatMap(g=>g.historyMilestones||[])]){if(!gameIds.has(String(e.gameId))&&!games.some(g=>(g.historyMilestones||[]).includes(e)))continue;const id=String(e.id||`${e.gameId}:${e.teamId}:${e.label}`);uniqueEvents.set(id,{id,team:e.teamAbbr||'NMLB',label:e.label||'League development',detail:e.detail||'',kind:e.kind||'milestone'});}
 const developments=[...uniqueEvents.values()];
 const notebook=[];
 if(games.length){
  const scoreSum=g=>Number(g.homeScore)+Number(g.awayScore);
  const high=[...games].sort((a,b)=>scoreSum(b)-scoreSum(a))[0];
  const shutouts=games.filter(g=>Number(g.homeScore)===0||Number(g.awayScore)===0);
  const admission=games.filter(g=>Number(g.operations?.attendance)>0).sort((a,b)=>b.operations.attendance-a.operations.attendance);
  notebook.push({id:'runs',headline:'Inside the numbers',body:`${games.reduce((n,g)=>n+scoreSum(g),0)} runs across ${games.length} finals. ${abbr(high.awayTeamId)} at ${abbr(high.homeTeamId)} produced the day's highest combined score (${scoreSum(high)} runs).${shutouts.length?` ${shutouts.length} shutout${shutouts.length===1?'':'s'} on the slate.`:''}`});
  if(admission.length){const g=admission[0];notebook.push({id:'attendance',headline:'Through the turnstiles',body:`${abbr(g.homeTeamId)} led the available attendance reports with ${Number(g.operations.attendance).toLocaleString('en-US')} simulated admissions. Attendance is available for ${admission.length} of ${games.length} finals.`});}
 }
 const pairings=new Map();for(const g of [...prior,...games]){const k=[String(g.awayTeamId),String(g.homeTeamId)].sort().join('|');const r=pairings.get(k)||{a:abbr(g.awayTeamId),h:abbr(g.homeTeamId),games:0,close:0,extra:0};r.games++;r.close+=Number(Math.abs(g.awayScore-g.homeScore)<=2);r.extra+=Number(g.inningsKnown!==false&&Number(g.innings??g.inning)>9);pairings.set(k,r);}
 const rivalries=[...pairings.values()].filter(r=>r.games>=2&&r.close>=1).sort((a,b)=>b.close-a.close||b.extra-a.extra||b.games-a.games).slice(0,3);
 const leadVisual=leadGame?{away:abbr(leadGame.awayTeamId),home:abbr(leadGame.homeTeamId),awayScore:Number(leadGame.awayScore),homeScore:Number(leadGame.homeScore)}:null;
 return {...copy,headline:leadGame?.championshipClinched?`${lead.win} are world champions`:leadGame?.seriesClinched?`${lead.win} wins the series`:copy.headline,briefs,races,form,developments,notebook,rivalries,upcoming:future,leadVisual};
}
