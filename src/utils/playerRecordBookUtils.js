export const PLAYER_RECORD_DEFS = [
  { id: 'hr', label: 'Home Runs', short: 'HR', icon: '💥' },
  { id: 'strikeouts', label: 'Strikeouts', short: 'K', icon: '☄️' },
  { id: 'hits', label: 'Hits', short: 'H', icon: '⚾' },
  { id: 'stolenBases', label: 'Stolen Bases', short: 'SB', icon: '⚡' },
  { id: 'saves', label: 'Saves', short: 'SV', icon: '🔒' },
  { id: 'rbi', label: 'RBIs', short: 'RBI', icon: '🎯' },
  { id: 'wins', label: 'Pitching Wins', short: 'W', icon: '🏆' },
];

export function playerRecordRows(records = [], stat, limit=3) {
  return competitionRows(records.filter(row=>row?.stat===stat)).filter(row=>row.rank<=limit);
}

export function normalizedPlayerRecordRows(records = []) {
  return PLAYER_RECORD_DEFS.flatMap((def) => playerRecordRows(records, def.id));
}

export function recordStatusLabel(row) {
  return String(row?.recordStatus || 'SET').toUpperCase();
}

// Legacy pipe-delimited ties are expanded for display; the editor saves separate rows.
export function expandRecordTies(rows=[]){return rows.flatMap(row=>{const names=String(row.holder||'').split('|').map(s=>s.trim()).filter(Boolean),teams=String(row.teamAbbr||'').split('|').map(s=>s.trim());if(names.length<2)return [row];return names.map((holder,i)=>({...row,holder,teamAbbr:teams.length===names.length?teams[i]:teams.length===1&&teams[0]===row.teamAbbr?teams[0]:'',id:`${row.id||row.stat||'record'}:tie:${i}`,legacyTieUncertain:teams.length!==names.length}));});}
export function competitionRows(rows=[]){const sorted=expandRecordTies(rows).filter(r=>String(r.holder||'').trim()&&Number.isFinite(Number(r.value))).sort((a,b)=>Number(b.value)-Number(a.value)||String(a.holder).localeCompare(String(b.holder)));return sorted.map((r,i)=>({...r,rank:sorted.findIndex(x=>Number(x.value)===Number(r.value))+1,tied:sorted.filter(x=>Number(x.value)===Number(r.value)).length>1}));}
export function rankChanges(before,after,stat,season,at=new Date().toISOString()){
 const old=competitionRows(before),next=competitionRows(after),key=r=>String(r.holder).trim().toLowerCase(),map=new Map(old.map(r=>[key(r),r]));
 return next.flatMap(r=>{const p=map.get(key(r)),delta=p?Number(r.value)-Number(p.value):null,move=p?p.rank-r.rank:null;let kind=delta>0&&r.rank===1&&Number(r.value)>Number(old[0]?.value)&&p.rank===1?'Record extended':r.rank===1&&old.length&&Number(r.value)>Number(old[0].value)&&p?.rank!==1?'Record broken':r.rank===1&&r.tied&&(!p||p.rank!==1)?'Record tied':!p?'New entry':move>0?'Rank gained':move<0?'Rank lost':delta!==0?'Total updated':'';if(!kind)return [];return [{stat,season,at,holder:r.holder,teamAbbr:r.teamAbbr||'',value:r.value,previous:p?.value??null,rank:r.rank,previousRank:p?.rank??null,delta,move,kind,overtook:old.filter(o=>o.rank<(p?.rank??Infinity)&&next.some(n=>key(n)===key(o)&&n.rank>r.rank)).map(o=>o.holder)}];});
}

export const playerStatusKey=name=>encodeURIComponent(String(name||'').trim().replace(/\s+/g,' ').toLowerCase()).replace(/\./g,'%2E');
