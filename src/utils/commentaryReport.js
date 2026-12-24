// Only committed scoring changes enter this ledger. Older snapshots can supply a partial report.
const num=v=>Number(v)||0;
const sideOf=g=>g.half==='Top'?'away':'home';
const ordinal=n=>`${n}${n%100>=11&&n%100<=13?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th')}`;
export function reportEvent(before,after){
 const a=before.fieldState||{},b=after.fieldState||{};
 const social=b.socialEvent?.id&&b.socialEvent.id!==a.socialEvent?.id?b.socialEvent:null;
 const runner=b.runnerEvent?.id&&b.runnerEvent.id!==a.runnerEvent?.id?b.runnerEvent:null;
 const log=after.playLog||[],old=before.playLog||[];
 const logged=log.length>0&&(log.length!==old.length||log.some((x,i)=>x!==old[i]));
 const ar=num(after.awayScore)-num(before.awayScore),hr=num(after.homeScore)-num(before.homeScore);
 const delay=after.status==='Delay'&&(before.status!=='Delay'||before.delayReason!==after.delayReason);
 const resume=before.status==='Delay'&&after.status==='Live';
 if(!social&&!logged&&!ar&&!hr&&!delay&&!resume)return null;
 const side=social?.battingSide||runner?.side||sideOf(before);
 const type=delay?'delay':resume?'resume':social?.type||(runner?.source==='stolen-base'?'steal':logged?'note':'score');
 return {type,side,inning:num(social?.inning||before.inning)||1,half:social?.half||before.half||'Top',text:delay?String(after.delayReason||'Delay'):resume?'Play resumes':logged?String(log[0]):'',awayBefore:num(before.awayScore),homeBefore:num(before.homeScore),awayAfter:num(after.awayScore),homeAfter:num(after.homeScore),runs:side==='away'?ar:hr,walkoff:!!after.walkoffCandidate&&!before.walkoffCandidate};
}
export function seedReport(game){
 if(Array.isArray(game.commentaryEvents))return {events:game.commentaryEvents,partial:!!game.commentaryPartial};
 const snapshots=[...(game.history||[]),game];const events=[];
 for(let i=1;i<snapshots.length;i++){const e=reportEvent(snapshots[i-1],snapshots[i]);if(e)events.push(e);}
 const first=snapshots[0]||game;return {events,partial:!!((first.playLog||[]).length||num(first.awayScore)||num(first.homeScore)||num(first.inning)>1||num(first.outs))};
}
export function appendReport(before,after){const seed=seedReport(before),event=reportEvent(before,after);return {commentaryEvents:event?[...seed.events,event]:seed.events,commentaryPartial:seed.partial};}
export function commentaryReport(game,away='AWY',home='HME'){
 const {events,partial}=seedReport(game),labels={away,home},stats={away:{HRs:0,Ks:0,SB:0,Walks:0,'Double Plays':0},home:{HRs:0,Ks:0,SB:0,Walks:0,'Double Plays':0}};
 const moments=[];const names={homerun:'home run',single:'single',double:'double',triple:'triple',walk:'walk',intentionalwalk:'intentional walk',sacfly:'sacrifice fly',steal:'stolen base',score:'scoring play',error:'error',fielderschoicesafe:"fielder's choice",throwingerror:'throwing error',runnererror:'fielding error',runnerthrowingerror:'throwing error',errorout:'error',foulerror:'dropped foul'};
 const prefix=e=>`${e.half==='Top'?'TOP':'BOT'} ${ordinal(e.inning)} — `;
 for(const e of events){const s=stats[e.side];if(!s)continue;const opp=e.side==='away'?'home':'away';
 if(e.type==='homerun')s.HRs++;if(['strikeout','calledstrikeout','droppedthirdstrike'].includes(e.type))stats[opp].Ks++;if(e.type==='steal')s.SB++;if(['walk','intentionalwalk'].includes(e.type))s.Walks++;if(e.type==='doubleplay')stats[opp]['Double Plays']++;
 if(e.type==='delay'||e.type==='resume'){moments.push(prefix(e)+e.text+(e.type==='delay'?' stops play':''));continue;}
 if(e.runs>0){const before=e.side==='away'?e.awayBefore-e.homeBefore:e.homeBefore-e.awayBefore,after=e.side==='away'?e.awayAfter-e.homeAfter:e.homeAfter-e.awayAfter;const change=e.walkoff?'walks it off':after>0&&before<=0?'takes the lead':after===0&&before<0?'ties the game':'scores';const hit=e.type==='homerun'&&e.runs===4?'grand slam':names[e.type]||'play';if(e.type==='homerun'||change!=='scores'||e.runs>=3)moments.push(prefix(e)+`${labels[e.side]} ${change} with a ${e.runs}-run ${hit} (${e.awayAfter}–${e.homeAfter})`);}
 else if(e.type==='homerun')moments.push(prefix(e)+`${labels[e.side]} home run`);
 else if(['fielderschoicesafe','throwingerror','runnererror','runnerthrowingerror','errorout','foulerror','wildpitch','passedball','balk','defensiveindifference','catcherinterference','droppedthirdstrike','sacbunt','pickoffout1','pickoffout2','pickoffout3'].includes(e.type)&&e.text)moments.push(prefix(e)+e.text);
 else if(e.type==='note'&&e.text&&!/^(Batter|Runner)/i.test(e.text))moments.push(prefix(e)+e.text);
 }
 // Strikeout wall and box errors are complete independently of the partial event log.
 if(Array.isArray(game.strikeoutWall)&&game.strikeoutWall.length){stats.away.Ks=game.strikeoutWall.filter(x=>x.side==='away').length;stats.home.Ks=game.strikeoutWall.filter(x=>x.side==='home').length;}
 for(const side of ['away','home']){const innings=game[side+'Innings']||[];innings.forEach((runs,i)=>{if(num(runs)>=4)moments.push(`${side==='away'?'TOP':'BOT'} ${ordinal(i+1)} — ${labels[side]} scored ${runs} runs in the inning${game.status!=='Final'?' (recorded so far)':''}`);});}
 const line=side=>`${labels[side]}: ${Object.entries(stats[side]).map(([k,v])=>`${k} (${v})`).join(', ')}, Errors (${num(game[side+'Errors'])})`;
 return [line('home'),line('away'),'',...(partial?['Partial play history: event counts are minimum recorded totals; score, errors and available strikeout wall are from the current game.','']:[]),'Important moments:',...moments.map(x=>'- '+x),...(!moments.length?['- No notable recorded events yet.']:[]),'',`${game.status==='Final'?'Final':'Score'}: ${away} ${num(game.awayScore)}–${num(game.homeScore)} ${home} · ${game.inningStatus||`${game.half||'Top'} ${game.inning||1}`}`].join('\n');
}

// The scoring controls reset after a save; the saved final remains the report source
// until a complete new matchup is loaded.
export function selectCommentaryGame(currentGame,lastFinalGame){
 if(currentGame?.awayTeamId&&currentGame?.homeTeamId)return currentGame;
 if(lastFinalGame?.awayTeamId&&lastFinalGame?.homeTeamId)return lastFinalGame;
 return currentGame||null;
}
