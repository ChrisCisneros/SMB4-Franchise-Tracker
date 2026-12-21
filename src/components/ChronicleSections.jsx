import React,{useMemo,useState} from 'react';
import {allFinals,formatMoney} from '../utils/leagueOperations';
import {legacyDayName} from '../utils/leagueDates';

const sections = [
  'Headlines','Around the Diamond','Business of Baseball','The Manager’s Office',
  'Beyond the Gates','Ballpark Watch','Inside the Numbers','Rumor Mill','Editorials',
  'From the Archives','Offseason Wire','Special Editions',
];
const isLegacy = game => game.operations?.plan?.founders ||
  /legacy day/i.test(legacyDayName(game.operations?.plan?.promoName || game.promotion?.name));

function compile(data,teams,offseasonRuns) {
  const short = id => teams.find(team=>team.id===id)?.abbr || 'Club';
  const finals=allFinals(data);
  const archives=data.seasonHistory||[];
  const world=data.leagueExtras?.nmlbAutonomy;
  const recorded=(data.leagueExtras?.makingHistory?.events||[]).map(e=>({
    ...e,title:e.label,section:'Around the Diamond',
  }));
  const operations=[...(world?.archiveEvents||[]),...(world?.events||[]),
    ...archives.flatMap(a=>a.leagueWorld?.archiveEvents||[])].filter(e=>!(/^(game-night|price|delivery|stock|forecast)/.test(e.type)));
  const reporting=operations.map(e=>({...e,section:/^manager|pressure|recovery/.test(e.type)?'The Manager’s Office':
    /^(sponsor|rights|commercial|ownership)/.test(e.type)?'Business of Baseball':
    /^(renovation|expansion|branch|landmark)/.test(e.type)?'Ballpark Watch':'Beyond the Gates'}));
  const special=finals.filter(isLegacy).map(game=>({
    id:'legacy:'+game.id,season:game.seasonName,date:game.date,title:`Legacy Day at ${game.operations?.plan?.parkName||short(game.homeTeamId)}`,
    detail:`${short(game.awayTeamId)} ${game.awayScore} – ${game.homeScore} ${short(game.homeTeamId)}`+
      (game.operations?` · ${game.operations.attendance.toLocaleString()} admissions · ${formatMoney(game.operations.gross)} gross`:''),
    section:'Special Editions',
  }));
  const books=archives.filter(a=>a.championTeamId||a.championAbbr&&a.championAbbr!=='TBD').map(a=>({
    id:'archive:'+a.id,season:a.seasonName||a.name,title:`${a.championAbbr||short(a.championTeamId)} takes the championship`,
    detail:`From the ${a.seasonName||a.name} yearbook.`,section:'From the Archives',
  }));
  const stats=finals.filter(g=>g.operations?.attendance!=null).slice(0,30).map(g=>({
    id:'stats:'+g.id,season:g.seasonName,date:g.date,title:`${short(g.homeTeamId)} draws ${g.operations.attendance.toLocaleString()}`,
    detail:`${(g.operations.peakViewers||0).toLocaleString()} peak viewers · ${formatMoney(g.operations.net)} game-day net.`,section:'Inside the Numbers',
  }));
  const winter=Object.values(offseasonRuns||{}).flatMap(run=>Object.values(run.entries||{}).filter(Boolean).flatMap(e=>[
    {...e,stories:undefined,id:`${e.season}:winter:${e.day}`,section:'Offseason Wire'},
    ...(e.stories||[]).map(story=>({...story,day:e.day,season:e.season})),
  ])).sort((a,b)=>b.day-a.day);
  return [...new Map([...winter,...reporting,...recorded,...special,...books,...stats].map(e=>[e.id,e])).values()];
}

export default function ChronicleSections({ctx}) {
  const [section,setSection]=useState('Headlines');
  const [season,setSeason]=useState('');
  const stories=useMemo(()=>compile(ctx.data,ctx.teams,ctx.offseasonRuns),[ctx.data,ctx.teams,ctx.offseasonRuns]);
  const current=season||ctx.data.activeSeasonName;
  const calendarDate=ctx.data.currentGame?.date||new Date().toISOString().slice(0,10);
  const anniversary=stories.filter(story=>/^\d{4}-\d{2}-\d{2}$/.test(story.date||'')&&story.season!==ctx.data.activeSeasonName&&story.date.slice(5)===calendarDate.slice(5)).slice(0,4);
  const scope=stories.filter(story=>current==='all'||story.season===current);
  const selection=scope.filter(story=>section==='Headlines'?story.section!=='Inside the Numbers':story.section===section);
  return <section className="net72-panel">
    <div className="net72-section-title"><h2>Editorial desks</h2><label>Season <select value={current} onChange={e=>setSeason(e.target.value)}>
      {[...new Set([ctx.data.activeSeasonName,...stories.map(s=>s.season)].filter(Boolean))].map(name=><option key={name}>{name}</option>)}
      <option value="all">All editions</option>
    </select></label></div>
    <nav className="net72-tabs" aria-label="Chronicle editorial desks">{sections.map(name=><button key={name} type="button" aria-pressed={name===section} onClick={()=>setSection(name)}>{name}</button>)}</nav>
    {['Headlines','From the Archives'].includes(section)&&anniversary.length>0&&<article className="net72-story"><h3>On this day in NMLB history</h3>{anniversary.map(story=><p key={story.id}>{story.season} · {story.title}</p>)}</article>}
    {selection.slice(0,20).map(story=><article key={story.id} className="net72-story">
      <small>{story.section} · {story.season}{story.day?` · Day ${story.day}`:story.date?` · ${story.date}`:''}{story.stage==='developing'?' · Developing':story.stage==='confirmed'?' · Confirmed':''}</small>
      <h3>{story.title}</h3><p>{story.detail}</p>
      {story.thread&&scope.some(prior=>prior.thread===story.thread&&prior.day<story.day)&&<details><summary>Earlier developments</summary>{scope.filter(prior=>prior.thread===story.thread&&prior.day<story.day).map(prior=><p key={prior.id}>Day {prior.day} · {prior.title}</p>)}</details>}
    </article>)}
    {!selection.length&&<p>No articles for this desk in the selected season.</p>}
  </section>;
}
