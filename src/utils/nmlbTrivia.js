const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const validNum=v=>v!==null&&v!==''&&v!==undefined&&Number.isFinite(Number(v));
export function buildTriviaBank(data={},home={},away={}){
 const bank=[],add=(q,a,kind='trivia')=>{if(q&&a!==null&&a!==undefined&&String(a).trim())bank.push({question:q.toUpperCase(),answer:('ANSWER: '+a).toUpperCase(),kind});};
 [['WHERE IS NMLB HISTORY PRESERVED?','Diamond Falls'],['WHAT ARE HALL OF GLORY INDUCTEES CALLED?','NMLB Diamonds'],['WHEN IS LEGACY DAY?','Month 1, Day 13'],['WHICH COLORS REPRESENT LEGACY DAY?','Purple and gold'],['WHICH INNING HAS THE TRADITIONAL STRETCH?','Seventh'],['HOW MANY OUTS IN A HALF INNING?','Three'],['HOW MANY OUTS IN A FULL INNING?','Six'],['HOW MANY BASES MAKE UP THE DIAMOND?','Four'],['HOW MANY BALLS EARN A WALK?','Four'],['HOW MANY STRIKES FOR A STRIKEOUT?','Three'],['HOW MANY RUNS IN A GRAND SLAM?','Four'],['WHICH SIDE BATS FIRST?','Visiting team'],['WHICH BASE IS FARTHEST FROM HOME?','Second base'],['WHAT IS A SCORELESS PITCHING GAME CALLED?','Shutout'],['WHAT IS A GAME-ENDING HIT FOR THE HOME TEAM CALLED?','Walk-off'],['WHAT DOES RBI STAND FOR?','Run batted in'],['WHAT DOES ERA STAND FOR?','Earned run average'],['WHAT IS IT CALLED WHEN A BATTER HITS ALL FOUR HIT TYPES?','Cycle'],['HOW MANY DEFENDERS ARE NORMALLY ON THE FIELD?','Nine']].forEach(([q,a])=>add(q,a));
 const teams=data.teams||[];if(teams.length)add('How many franchises are in the league?',teams.length);
 if(data.activeSeasonName)add('Which season is underway?',data.activeSeasonName);
 const abbr=t=>t?.abbr||'';const resolve=(id,s)=>[...(s.teams||[]),...teams].find(t=>String(t.id)===String(id))?.abbr;
 for(const s of data.seasonHistory||[]){const season=s.seasonName||s.name;if(!season)continue;const winner=s.championAbbr||resolve(s.championTeamId||s.playoffBracket?.finals?.winnerTeamId||s.playoffBracket?.worldSeries?.winnerTeamId,s);if(winner)add(`Who won the ${season} World Series?`,winner);
 const clubs=(s.teams||[]).filter(t=>t.abbr&&validNum(t.wins)&&validNum(t.losses)&&Number(t.wins)+Number(t.losses)>0);if(clubs.length){const max=Math.max(...clubs.map(t=>Number(t.wins))),leaders=clubs.filter(t=>Number(t.wins)===max);if(leaders.length===1)add(`Who led ${season} in regular-season wins?`,leaders[0].abbr);add(`What was the highest win total in ${season}?`,max);for(const t of clubs.filter(t=>[abbr(home),abbr(away)].includes(t.abbr)))add(`How many games did ${t.abbr} win in ${season}?`,t.wins);}}
 for(const t of [home,away]){if(t.city&&t.name)add(`Which club uses the abbreviation ${t.abbr}?`,t.name);if(t.abbr&&t.city)add(`Guess the team: ${t.abbr} represents which city?`,t.city,'team');if(t.abbr&&validNum(t.wins)&&validNum(t.losses)&&Number(t.wins)+Number(t.losses)>0)add(`How many wins does ${t.abbr} have in the current standings?`,t.wins);}
 if(home.abbr&&away.abbr&&validNum(home.wins)&&validNum(away.wins)&&Number(home.wins)!==Number(away.wins))add(`Higher win total: ${home.abbr} or ${away.abbr}?`,Number(home.wins)>Number(away.wins)?home.abbr:away.abbr,'higher');
 return [...new Map(bank.map(q=>[q.question,q])).values()];
}
export function triviaFor(bank=[],plan={},game={},beat=0,program='NMLB TRIVIA'){
 const preferred=program==='GUESS THE TEAM'?bank.filter(q=>q.kind==='team'):program==='HIGHER OR LOWER'?bank.filter(q=>q.kind==='higher'):[];const pool=preferred.length?preferred:bank.length?bank:buildTriviaBank();
 const m=String(game.inningStatus||'').match(/^(mid|end)\s+(\d+)/i),inning=m?Number(m[2]):Number(game.inning)||1,slot=(inning-1)*2+(m&&m[1].toLowerCase()==='end'?1:0);
 // An offset and consecutive slots rotate without repeating within a full bank.
 return pool[(hash(plan.key||'NMLB')+slot*2+Math.floor(Math.max(0,beat)/15000))%pool.length];
}
