import {finalizedOrganizationAwards} from '../utils/organizationalAwards';
import React,{useEffect} from 'react';
import {createPortal} from 'react-dom';

export function buildAwardsAddress(data){
  const season=data.activeSeasonName||'Season 4';
  const teams=data.teams||[];
  const finals=data.playoffBracket?.finals;
  const champion=teams.find(t=>t.id===finals?.winnerTeamId);
  const leader=[...teams].filter(t=>Number(t.wins||0)+Number(t.losses||0)>0).sort((a,b)=>Number(b.wins||0)-Number(a.wins||0)||Number(b.runDiff||0)-Number(a.runDiff||0))[0];
  const paragraphs=[
    `Welcome, players, clubs and fans, to NMLB Awards Night for ${season}. Tonight we celebrate the people who made this chapter of our league possible.`,
    'To every player who took the field, every club that competed, and everyone who kept believing through the highs and lows: thank you. Your effort, sportsmanship and dedication deserve recognition, whether or not your name is called tonight.',
  ];
  if(leader)paragraphs.push(`We recognize ${leader.name||leader.abbr} for setting the pace with ${Number(leader.wins||0)} regular-season wins and a ${Number(leader.losses||0)}-loss record.${champion?` Congratulations also to ${champion.name||champion.abbr}, our World Series champions.`:''}`);
  else if(champion)paragraphs.push(`Congratulations to ${champion.name||champion.abbr}, our World Series champions.`);
  paragraphs.push('Every comeback, every close game, and every milestone has added to our shared history. Congratulations to all our players and clubs. Tonight, we recognize those whose achievements on the field and around the league have earned special honors. Let the awards begin.');
  return paragraphs;
}

export function buildAwardsBroadcast(data){
  const season=data.activeSeasonName||'Season 4';
  const current=x=>x?.winner&&(!x.season||x.season===season);
  const regular=(data.leagueExtras?.awards||[]).filter(current).map(x=>({...x,scope:x.scope||'REGULAR SEASON'}));
  const postseason=(data.leagueExtras?.postseasonAwards||[]).filter(current).map(x=>({...x,scope:'POSTSEASON'}));
  const awards=[...regular,...postseason,...finalizedOrganizationAwards(data,season)].map(x=>({name:x.award||'Season Honor',person:x.winner,scope:x.scope,category:x.category||'',icon:x.icon||'🏆',teamAbbr:x.teamAbbr||'NMLB',note:x.note||x.stat||''}));
  const saved=(data.leagueExtras?.awardsAddresses||[]).find(x=>x.season===season);
  const address=Array.isArray(saved?.paragraphs)&&saved.paragraphs.length?saved:{season,paragraphs:buildAwardsAddress(data)};
  return {season,awards,address};
}

export default function NMLBAwardsShow({session,canControl,canTakeControl,onTakeControl,onAdvance,onFinish,onCancel,busy,error}){
  const {season,address,stage,index=0,revealed=false}=session;
  const awards=Array.isArray(session.awards)?session.awards:[];
  const item=awards[index];
  const progress=stage==='address'?0:stage==='closing'?100:Math.round(((index+(revealed?1:0))/Math.max(1,awards.length))*100);
  const action=(label,handler)=>canControl?<button className="nmlb-awards-next" disabled={busy} onClick={handler}>{label}</button>:<p className="nmlb-awards-wait">LIVE · Waiting for the commissioner</p>;
  useEffect(()=>{const previous=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.body.style.overflow=previous;};},[]);
  return createPortal(<div className="nmlb-awards-backdrop"><section tabIndex={-1} role="dialog" aria-modal="true" aria-label="NMLB Awards Night" className="nmlb-awards-stage nmlb-awards-address-stage" style={{maxHeight:'calc(100dvh - 40px)',overflowY:'auto',minHeight:0}}>
    <div className="nmlb-awards-live-label">● LIVE FROM THE NMLB CONVENTION CENTER · NMLB NETWORK</div><div className="nmlb7-awards-progress" role="progressbar" aria-label="Awards presented" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><i style={{width:`${progress}%`}}/></div>{canControl&&<button className="nmlb-awards-close" aria-label="Cancel broadcast" disabled={busy} onClick={onCancel}>×</button>}{canTakeControl&&!canControl&&<button className="nmlb-awards-takeover" disabled={busy} onClick={onTakeControl}>Take commissioner control</button>}<div className="nmlb-awards-lights"/>{error&&canTakeControl&&<p role="alert" className="nmlb-broadcast-error">{error}</p>}
    {stage==='address'?<><small>NMLB AWARDS NIGHT · {season}</small><h1 style={{fontSize:'clamp(28px,5vw,56px)'}}>Commissioner's Address</h1><div className="nmlb-awards-address"><div className="nmlb-awards-podium">NMLB</div>{address.paragraphs.map((p,i)=><p key={i}>{p}</p>)}</div>{action(awards.length?'BEGIN AWARD REVEALS':'CONTINUE',onAdvance)}<footer>OPENING ADDRESS · HONORING THE ENTIRE LEAGUE</footer></>:
    stage==='closing'||!item?<><small>NMLB AWARDS NIGHT · {season}</small><h1 style={{fontSize:'clamp(28px,5vw,56px)'}}>Congratulations</h1><div className="nmlb-awards-address"><div className="nmlb-awards-podium">NMLB</div><p>{awards.length?'Congratulations to every honoree and to every player who made this season possible. Thank you for another chapter of NMLB baseball.':'The commissioner’s address is complete. No award winners have been finalized for this season. Enter winners in NMLB Center or the postseason bracket before returning to the stage.'}</p></div>{action('CLOSE SHOW & ENTER OFFSEASON',onFinish)}<footer>{awards.length?'END OF CEREMONY':'NO FINALIZED AWARDS'}</footer></>:
    <><small>NMLB AWARDS NIGHT · {item.scope} · {season}</small><h1>{item.name}</h1><p>{item.category||item.scope||'LEAGUE HONOR'}</p><div className={`nmlb-awards-envelope ${revealed?'is-open':''}`}>{revealed?<><span>{item.icon||'🏆'}</span><strong>{item.person}</strong><b>{item.teamAbbr||'NMLB'}</b><em>{item.note||item.stat||'A season worthy of the stage.'}</em></>:<><span>✦</span><strong>AND THE HONOR GOES TO…</strong></>}</div>{action(revealed?(index===awards.length-1?'CLOSING REMARKS':'NEXT AWARD'):'REVEAL',onAdvance)}<footer>{index+1} / {awards.length}</footer></>}
  </section></div>,document.body);
}
