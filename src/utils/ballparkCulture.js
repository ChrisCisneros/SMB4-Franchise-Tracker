// Presentation-only culture profiles; editable data, not live MLB claims.
const rows={SF:['Harbor garlic fries','Championship cap','TOWEL RIPPLE','COMEBACK KINGS','TWO-STRIKE CLAP','orange'],BAL:['Crab fries','Bird cap','BIRD WINGS','ORANGE OUT','BOUNCE','orange'],CHC:['Deep dish pizza','Victory flag','FLAG SALUTE','SING ALONG','CLAP','blue'],TEX:['Smoked brisket','Western cap','COLOR RIPPLE','STOMP','FLAG SALUTE','red'],CWS:['Loaded hot dog','South Side cap','CLAP','BLACKOUT','FLAG SALUTE','gray'],LAD:['Street tacos','Blue cap','TOWEL RIPPLE','BLUE OUT','CLAP','blue'],AZ:['Sonoran dog','Desert cap','RATTLE','CLAP','COLOR RIPPLE','red'],COL:['Mountain nachos','Purple scarf','STOMP','PURPLE OUT','CLAP','purple'],SD:['Fish tacos','Gold cap','FLAG SALUTE','GOLD OUT','CLAP','gold'],SEA:['Salmon sandwich','Compass cap','TOWEL RIPPLE','SING ALONG','CLAP','teal'],LAA:['Orange chicken','Halo cap','HALO HANDS','CLAP','COLOR RIPPLE','red'],OAK:['Garlic nachos','Green scarf','DRUM CLAP','FLAG SALUTE','BOUNCE','green'],ATH:['Garlic nachos','Green scarf','DRUM CLAP','FLAG SALUTE','BOUNCE','green'],HOU:['BBQ tacos','Space cap','ORBIT ARMS','STOMP','CLAP','orange'],KC:['BBQ sandwich','Royal cap','CROWN HANDS','CLAP','COLOR RIPPLE','blue'],MIN:['Cheese curds','Twin cap','CLAP','SING ALONG','FLAG SALUTE','red'],DET:['Coney dog','Tiger cap','TIGER CLAWS','STOMP','CLAP','orange'],CLE:['Pierogi','City cap','DRUM CLAP','COLOR RIPPLE','CLAP','red'],NYY:['Pretzel','Pinstripe cap','ROLL CALL','CLAP','FLAG SALUTE','gray'],BOS:['Lobster roll','Red cap','SING ALONG','CLAP','TOWEL RIPPLE','red'],TOR:['Poutine','Blue scarf','WING CLAP','COLOR RIPPLE','FLAG SALUTE','blue'],TB:['Grouper sandwich','Ray cap','RIPPLE','CLAP','BOUNCE','blue'],ATL:['Peach cobbler','Red scarf','CLAP','FLAG SALUTE','STOMP','red'],MIA:['Cuban sandwich','Ocean cap','DANCE','COLOR RIPPLE','CLAP','teal'],NYM:['Italian sandwich','Orange cap','SING ALONG','BOUNCE','CLAP','orange'],PHI:['Cheesesteak','Red towel','TOWEL RIPPLE','STOMP','CLAP','red'],WSH:['Half smoke','Capital cap','FLAG SALUTE','COLOR RIPPLE','CLAP','red'],STL:['Toasted ravioli','Red cap','RED OUT','CLAP','FLAG SALUTE','red'],MIL:['Cheese brat','Brew cap','BOUNCE','SING ALONG','CLAP','gold'],CIN:['Chili dog','Red scarf','CLAP','RED OUT','STOMP','red'],PIT:['Pierogi','Gold towel','TOWEL RIPPLE','STOMP','FLAG SALUTE','gold']};
export function cultureProfile(abbr){const r=rows[abbr==='ARI'?'AZ':abbr]||['Ballpark hot dog','Club cap','CLAP','FLAG SALUTE','BOUNCE','blue'];return {food:r[0],item:r[1],traditions:r.slice(2,5),style:r[5],wave:abbr!=='SF'};}
export function championshipFlags(data={},team={}){const map=new Map();for(const s of data.seasonHistory||[]){const season=String(s.seasonName||s.name||'');const match=season.match(/\d+/);if(!match)continue;const n=Number(match[0]),f=s.playoffBracket?.finals||s.playoffBracket?.worldSeries||{};const champ=s.championTeamId===team.id||s.championAbbr===team.abbr||f.winnerTeamId===team.id;const league=['al','nl'].find(l=>s.playoffBracket?.[l]?.lc?.winnerTeamId===team.id);const finalist=s.runnerUpTeamId===team.id||s.runnerUpAbbr===team.abbr||f.loserTeamId===team.id||([f.homeTeamId,f.awayTeamId].includes(team.id)&&Boolean(f.winnerTeamId||s.championTeamId||s.championAbbr));if(champ||league||finalist){const type=champ?'WS':(league||team.league||'').toUpperCase().replace('AMERICAN LEAGUE','AL').replace('NATIONAL LEAGUE','NL');if(!['WS','AL','NL'].includes(type))continue;if(!map.has(n)||champ)map.set(n,{season:n,type});}}return [...map.values()].filter(f=>!(data.leagueExtras?.ceremonies||[]).some(c=>(c.teamId===team.id||c.teamAbbr===team.abbr)&&c.status!=='completed'&&Number(String(c.originSeasonName||'').match(/\d+/)?.[0])===f.season&&(f.type==='WS'?c.type==='championship-opening':c.type==='banner'))).sort((a,b)=>a.season-b.season);}
// Use the same league fixtures as the Master Schedule; never substitute unrelated older scores.
export function scoreboardDay(data={},game={},league={}){
 const known=league.games||[];
 const exact=known.find(g=>g.f&&(game.id&&g.f.id===game.id||game.ballparkSessionId&&g.f.ballparkSessionId===game.ballparkSessionId));
 if(exact&&exact.d>=0)return exact.d;
 if(Number.isInteger(game.leagueSlot)&&game.leagueSlot>=0)return game.leagueSlot;
 const anchor=known.find(g=>g.num&&g.num===Number(game.seasonGameNumber)&&g.a===game.awayTeamId&&g.h===game.homeTeamId);
 return anchor?.d??league.today??0;
}
function calendarOutOfTown(data={},game={},teams=[],league={}){
 const lookup=id=>teams.find(t=>t.id===id)?.abbr||'?';
 const season=game.seasonName||data.activeSeasonName,day=scoreboardDay(data,game,league);
 const isCurrent=g=>g===game||Boolean(game.id&&g.id===game.id||game.ballparkSessionId&&g.ballparkSessionId===game.ballparkSessionId);
 const eligible=g=>(!g.seasonName||g.seasonName===season)&&!isCurrent(g)&&['Final','Live','Delay'].includes(g.status);
 const records=(data.games||[]).filter(eligible);
 const live=data.currentGame;if(live&&!(live.homeTeamId===game.homeTeamId&&live.awayTeamId===game.awayTeamId&&game.status!=='Final')&&eligible(live)&&!records.some(g=>g.id&&g.id===live.id))records.push(live);
 const result=g=>`${lookup(g.awayTeamId)} ${g.awayScore??0}  ${lookup(g.homeTeamId)} ${g.homeScore??0}  ${g.status==='Final'?'F':g.status==='Delay'?'DELAY':g.inningStatus||`${g.half==='Bottom'?'BOT':'TOP'} ${g.inning||1}`}`;
 const rows=[],seen=new Set(),matched=new Set();
 const add=(key,line)=>{if(!seen.has(key)){seen.add(key);rows.push(line);}};
 const fixtures=(league.games||[]).filter(g=>g.d===day||g.d===day-1).slice().sort((a,b)=>a.d-b.d||String(a.time||'').localeCompare(String(b.time||'')));
 for(const f of fixtures){
  const previous=f.d===day-1,tag=previous?'PREV':'TODAY';
  if(f.f&&isCurrent(f.f))continue;
  if(!f.f&&f.d===day&&f.a===game.awayTeamId&&f.h===game.homeTeamId&&(!game.masterKey||game.masterKey===f.masterKey)&&(!game.seasonGameNumber||!f.num||Number(game.seasonGameNumber)===f.num))continue;
  const g=f.f||records.find(r=>!matched.has(r)&&((r.masterKey&&r.masterKey===f.masterKey)||r.awayTeamId===f.a&&r.homeTeamId===f.h&&r.leagueSlot===f.d));
  if(g){if(!eligible(g)||previous&&g.status!=='Final')continue;matched.add(g);add(g.id||f.masterKey||`${f.d}:${f.a}:${f.h}:${f.time}`,`${tag} · ${result(g)}`);}
  else if(!previous)add(f.masterKey||`${f.d}:${f.a}:${f.h}:${f.time}`,`TODAY · ${lookup(f.a)} @ ${lookup(f.h)} ${f.time||'TBD'}${f.kind==='Projected'?'*':''}`);
 }
 for(const g of records){if(matched.has(g)||g.leagueSlot!==day&&g.leagueSlot!==day-1||g.leagueSlot===day-1&&g.status!=='Final')continue;add(g.id||`${g.leagueSlot}:${g.awayTeamId}:${g.homeTeamId}:${g.date}`,`${g.leagueSlot===day?'TODAY':'PREV'} · ${result(g)}`);}
 return rows;
}
// The scoreboard follows the commissioner's game-entry order, which can differ
// from estimated calendar dates. Only reveal results in the current/recent block.
export function outOfTown(data={},game={},teams=[],league={}){
 const anchor=league.anchor??teams.find(t=>t.abbr===String(data.leagueExtras?.calendarAnchorTeamAbbr||'SF').toUpperCase())?.id;
 const master=league.master||[];
 const configured=data.leagueExtras?.leaguePlan;
 const ordered=Boolean(configured?.order?.length&&(!configured.season||configured.season===data.activeSeasonName));
 if(!anchor||!master.length||!ordered||game.gameType==='playoff')return calendarOutOfTown(data,game,teams,league);
 const rows=master.filter(f=>f&&f.a!=null&&f.h!=null&&f.a!==f.h);
 const club=f=>f.a===anchor||f.h===anchor;
 const season=game.seasonName||data.activeSeasonName;
 const validFinal=f=>f?.status==='Final'&&(!f.seasonName||!season||f.seasonName===season);
 const sameGame=f=>Boolean(f.f&&(f.f===game||game.id&&f.f.id===game.id||game.ballparkSessionId&&f.f.ballparkSessionId===game.ballparkSessionId));
 const currentIsAnchor=game.awayTeamId===anchor||game.homeTeamId===anchor;
 const number=Number(game.seasonGameNumber)||0;
 let boundary=currentIsAnchor?rows.findIndex(f=>club(f)&&(sameGame(f)||game.masterKey&&f.masterKey===game.masterKey)): -1;
 if(boundary<0&&currentIsAnchor&&number)boundary=rows.findIndex(f=>club(f)&&Number(f.num||f.f?.seasonGameNumber)===number&&f.a===game.awayTeamId&&f.h===game.homeTeamId);
 if(boundary<0&&currentIsAnchor&&game.status!=='Final')boundary=rows.findIndex(f=>club(f)&&!f.f&&f.a===game.awayTeamId&&f.h===game.homeTeamId);
 if(boundary<0){for(let i=0;i<rows.length;i++)if(club(rows[i])&&validFinal(rows[i].f))boundary=i;}
 let previous=-1;for(let i=0;i<boundary;i++)if(club(rows[i]))previous=i;
 const next=rows.findIndex((f,i)=>i>boundary&&club(f));
 if(boundary<0&&next<0)return calendarOutOfTown(data,game,teams,league);
 const lookup=id=>teams.find(t=>t.id===id)?.abbr||'?';
 const result=g=>`${lookup(g.awayTeamId)} ${g.awayScore??0}  ${lookup(g.homeTeamId)} ${g.homeScore??0} F`;
 const output=[],seen=new Set();
 for(let i=previous+1;i<(next<0?rows.length:next);i++){
  const f=rows[i];if(club(f)||sameGame(f))continue;
  const key=f.masterKey||f.f?.id||`row:${i}`;if(seen.has(key))continue;seen.add(key);
  if(i<boundary&&validFinal(f.f))output.push(`RECENT · ${result(f.f)}`);
  else output.push(`NEXT · ${lookup(f.a)} @ ${lookup(f.h)} ${f.time||f.f?.scheduledFirstPitch||'TBD'}${f.kind==='Projected'?'*':''}`);
 }
 return output;
}
export function nextHomePitch(data={},game={},teams=[],league={}){
 const day=scoreboardDay(data,game,league), current= (league.games||[]).find(f=>f.f&&(game.id&&f.f.id===game.id||game.ballparkSessionId&&f.f.ballparkSessionId===game.ballparkSessionId));
 const start=game.dayClock?.start;const time=current?.time||game.scheduledFirstPitch||(Number.isFinite(start)?`${String(Math.floor(start/60)%24).padStart(2,'0')}:${String(Math.floor(start)%60).padStart(2,'0')}`:'');
 const next=(league.games||[]).filter(f=>!f.f&&f.h===game.homeTeamId&&(f.d>day||f.d===day&&time&&f.time>time)&&!(f.a===game.awayTeamId&&f.d===day&&f.time===time)).sort((a,b)=>a.d-b.d||String(a.time||'').localeCompare(String(b.time||'')))[0];
 if(!next)return null;
 return {time:next.time||'',day:`M${1+Math.floor(next.d/28)} D${1+next.d%28}`,sameDay:next.d===day,tomorrow:next.d===day+1,projected:next.kind==='Projected',opponent:teams.find(t=>t.id===next.a)?.abbr||''};
}
export function addStrikeout(game,type,side){if(!['strikeout','calledstrikeout'].includes(type))return;game.strikeoutWall=[...(game.strikeoutWall||[]),{side,type}];}
export const homeStrikeouts=game=>(game.strikeoutWall||[]).filter(k=>k.side==='home');

export function contrastInk(hex){const s=String(hex||'').replace('#','');if(!/^[0-9a-f]{6}$/i.test(s))return '#fff';const [r,g,b]=[0,2,4].map(i=>parseInt(s.slice(i,i+2),16));return (r*299+g*587+b*114)/1000>145?'#18191d':'#fff';}
export function pregameProgram(game,now=Date.now()){if(!game.ballparkGatesAt)return 'GATES OPEN';const sec=Math.max(0,(now-Number(game.ballparkGatesAt))/1000);if(sec<60)return 'GATES CLOSED';return ['GATES OPEN','BATTING PRACTICE','AUTOGRAPH SESSION','FIELD PREPARATION','STARTING LINEUPS'][Math.min(4,Math.floor((sec-60)/60))];}
export function walkoffGrandSlam(g){const e=g.fieldState?.socialEvent;return Boolean(g.walkoffVerified&&g.walkoff&&e?.type==='homerun'&&e.battingSide==='home'&&Number(g.homeScore)-Number(e.homeScoreBefore)===4&&Number(g.homeScore)>Number(g.awayScore)&&Number(e.homeScoreBefore)<=Number(e.awayScoreBefore));}
