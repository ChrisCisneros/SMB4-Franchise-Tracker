import {SEASON_LENGTH} from '../config/constants.js';
export const defaultAuditTarget=SEASON_LENGTH;
const validTarget=x=>Number.isInteger(+x)&&+x>0&&+x<=200;
export const auditTarget=x=>validTarget(x)?+x:defaultAuditTarget;
export function scheduleAudit(rows=[],teams=[],target=defaultAuditTarget,holiday=12){
 target=auditTarget(target);const by=new Map(teams.map(t=>[t.id,{team:t,home:0,away:0,holiday:0,positions:[],opponents:new Map()}])),ids=new Set(),dates=new Map(),issues=[];
 const warn=(text,positions=[])=>issues.push({text,positions});let undated=0;
 for(const [i,g] of rows.entries()){
  const pos=g.position||i+1,key=g.masterKey||g.id||g.f?.id;
  if(key&&ids.has(key))warn('Duplicate schedule identifier: '+key,[pos]);if(key)ids.add(key);
  const a=by.get(g.a),h=by.get(g.h);if(!a||!h||a===h){warn('Invalid matchup',[pos]);continue;}
  a.away++;h.home++;for(const [r,o] of [[a,h],[h,a]]){r.positions.push(pos);r.opponents.set(o.team.id,(r.opponents.get(o.team.id)||0)+1);if(g.d===holiday)r.holiday++;}
  if(!Number.isInteger(g.d)||g.d<0){undated++;continue;}
  for(const id of [g.a,g.h]){const k=JSON.stringify([id,g.d]);const v=dates.get(k)||[];v.push({...g,position:pos});dates.set(k,v);}
 }
 for(const list of dates.values())if(list.length>2||list.length===2&&(list[0].a!==list[1].a||list[0].h!==list[1].h||list[0].time&&list[0].time===list[1].time))warn('Possible date conflict: league slot '+(list[0].d+1),list.map(g=>g.position));
 const clubs=[...by.values()].map(r=>({...r,total:r.home+r.away,over:Math.max(0,r.home+r.away-target),balance:Math.abs(r.home-r.away)>1})).sort((a,b)=>a.team.abbr.localeCompare(b.team.abbr));
 return {target,clubs,issues,undated,total:rows.length,expected:teams.length*target/2,complete:clubs.filter(r=>r.total===target).length,over:clubs.filter(r=>r.over),holidayMissing:clubs.filter(r=>!r.holiday),holidayMultiple:clubs.filter(r=>r.holiday>1)};
}
export function addedOverages(rows,added,teams,target){const before=scheduleAudit(rows,teams,target),after=scheduleAudit([...rows,...added],teams,target);return after.over.filter(r=>r.total>(before.clubs.find(x=>x.team.id===r.team.id)?.total||0));}
const regular=g=>!g.gameType||g.gameType==='regular';
export function integrityAudit(data={},teams=[]){
 const results=(data.games||[]),season=data.activeSeasonName,by=new Map(teams.map(t=>[t.id,{team:t,w:0,l:0,rs:0,ra:0}])),seen=new Set(),master=new Set(),issues=[];let verified=0,unassigned=0;
 const note=(kind,text)=>issues.push({kind,text});
 for(const g of results){if(!g){note('Result','Empty game entry');continue;}if(g.status!=='Final')continue;
  if(g.id&&seen.has(g.id)){note('Duplicate','Repeated final ID '+g.id);continue;}if(g.id)seen.add(g.id);else note('Reference','Final missing game ID');
  if(!g.seasonName){unassigned++;continue;}if(g.seasonName!==season)continue;
  if(g.masterKey&&regular(g)){if(master.has(g.masterKey))note('Duplicate','Repeated schedule reference '+g.masterKey);master.add(g.masterKey);}
  const a=by.get(g.awayTeamId),h=by.get(g.homeTeamId),as=+g.awayScore,hs=+g.homeScore;
  if(!a||!h||a===h){note('Reference','Final '+(g.id||'without ID')+' has an unknown or identical team');continue;}
  if(g.awayScore==null||g.homeScore==null||!Number.isInteger(as)||!Number.isInteger(hs)||as<0||hs<0||as===hs){note('Score','Invalid final '+(g.id||'without ID'));continue;}
  if(!regular(g))continue;verified++;a.rs+=as;a.ra+=hs;h.rs+=hs;h.ra+=as;if(as>hs){a.w++;h.l++;}else{h.w++;a.l++;}
 }
 if(unassigned)note('Coverage',unassigned+' final(s) lack season labels; excluded from active-season reconciliation.');
 for(const r of by.values()){const t=r.team;if(r.w!==Number(t.wins||0)||r.l!==Number(t.losses||0))note('Standings',`${t.abbr}: recorded ${r.w}–${r.l}; standings ${t.wins||0}–${t.losses||0}. May include manual adjustments or missing historical games.`);if(t.runsScored!=null&&t.runsAllowed!=null&&(r.rs!==+t.runsScored||r.ra!==+t.runsAllowed))note('Run totals',`${t.abbr}: recorded ${r.rs}/${r.ra}; standings ${t.runsScored}/${t.runsAllowed}.`);if(t.runDiff!=null&&t.runsScored!=null&&t.runsAllowed!=null&&+t.runDiff!==+t.runsScored-+t.runsAllowed)note('Run differential',t.abbr+' run differential does not match stored runs.');}
 const archives=new Set();for(const s of data.seasonHistory||[]){const name=s.seasonName||s.name;if(!name){note('Archive','Unnamed season archive');continue;}if(archives.has(name))note('Archive','Multiple snapshots for '+name+'; verify intended archive.');archives.add(name);const localIds=new Set(),localTeams=new Set((s.teams||[]).map(t=>t.id));for(const g of s.games||[]){if(!g||g.status!=='Final')continue;if(g.id&&localIds.has(g.id))note('Archive',name+' repeats final '+g.id);if(g.id)localIds.add(g.id);if(localTeams.size&&(!localTeams.has(g.awayTeamId)||!localTeams.has(g.homeTeamId)))note('Archive',name+' has a final with a missing archived club: '+(g.id||'unknown ID'));}if(s.championTeamId&&!(s.teams||[]).some(t=>t.id===s.championTeamId))note('Archive',name+' champion not found in its saved team list.');}
 const walk=(obj,path)=>{if(!obj||typeof obj!=='object')return;if(obj.winnerTeamId){const sides=[obj.awayTeamId,obj.homeTeamId,obj.team1Id,obj.team2Id,obj.topTeamId,obj.bottomTeamId].filter(Boolean);if(sides.length>=2&&!sides.includes(obj.winnerTeamId))note('Postseason',path+' winner not among saved participants.');if(!by.has(obj.winnerTeamId))note('Postseason',path+' winner not in current team directory.');if(obj.awayTeamId&&obj.homeTeamId&&Number.isFinite(+obj.awayWins)&&Number.isFinite(+obj.homeWins)){const winnerWins=obj.winnerTeamId===obj.awayTeamId?+obj.awayWins:+obj.homeWins,loserWins=obj.winnerTeamId===obj.awayTeamId?+obj.homeWins:+obj.awayWins;if(winnerWins<=loserWins)note('Postseason',path+' winner does not lead the recorded series.');}}for(const [k,v] of Object.entries(obj))if(v&&typeof v==='object'&&!Array.isArray(v))walk(v,path+' / '+k);};walk(data.playoffBracket,'Current bracket');
 return {issues,verified,unassigned,clubs:[...by.values()],archives:archives.size};
}
