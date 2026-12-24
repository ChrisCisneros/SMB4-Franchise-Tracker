import React,{useEffect,useRef,useState} from 'react';
import {allowedDestinations,currentDestination,findDestination,groups,searchDestinations} from '../utils/navigationCatalog';
import './PreservingLegacy.css';
function load(k,fallback){try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}}
function store(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
const groupInfo={
 'Game Day':{color:'#dca779',bg:'#543521',icon:'⚾',desc:'Play games, enter scores and manage the schedule.'},
 'League':{color:'#92bce9',bg:'#243e60',icon:'▥',desc:'Standings, pennant races, rankings, playoffs and awards.'},
 'Franchises':{color:'#8fd4b6',bg:'#204b43',icon:'♟',desc:'Teams, managers, careers, ownership and rivalries.'},
 'Media':{color:'#f1a3c0',bg:'#562b49',icon:'▤',desc:'The Chronicle, broadcasts, stories and fan conversations.'},
 'League Life':{color:'#8ed6de',bg:'#244b58',icon:'◈',desc:'Ballparks, supporters, merchandise and the league calendar.'},
 'NMLB Official':{color:'#efcf89',bg:'#51412a',icon:'◆',desc:'Diamond Falls, records, champions and historical archives.'},
 'Commissioner':{color:'#c2c4df',bg:'#393951',icon:'⚙',desc:'League administration, diagnostics and customization.'}
};
const primary={ 'NMLB Official':['diamond','glory','diamonds','records','museum','champions','almanac','compare','traditions','diamondshop'] };
function ordered(items,group){const ids=primary[group]||[];return [...items].sort((a,b)=>{const ai=ids.indexOf(a.id),bi=ids.indexOf(b.id);return (ai<0?999:ai)-(bi<0?999:bi)})}
function rankedSearch(query,unlocked){
 const normalize=v=>String(v||'').toLowerCase().trim().replace(/\bmanagers\b/g,'manager');const q=normalize(query);const results=searchDestinations(query,unlocked);if(!q)return results;
 const rank=d=>{const title=normalize(d.label);return title===q?0:title.startsWith(q)?1:title.includes(q)?2:q.split(/\s+/).every(w=>title.includes(w))?3:4};return [...results].sort((a,b)=>rank(a)-rank(b));
}
function groupStyle(g){return {'--pl-accent':groupInfo[g]?.color||'#d0b5f8','--pl-tint':groupInfo[g]?.bg||'#473360'}}
function GroupMark({group}){return <span className="pl-group-mark" aria-hidden="true">{groupInfo[group]?.icon||'◆'}</span>}
// Initial sub-tab is set by direct navigation; ordinary internal navigation remembers last tab.
export function useFeatureTab(ctx,key,fallback,explicit){const [value,setValue]=useState(()=>explicit??(ctx.navPage===key?ctx.initialFeatureSub:null)??load('nmlb-feature-tab:'+key,fallback));useEffect(()=>{if(ctx.navPage===key){store('nmlb-feature-tab:'+key,value);ctx.reportFeatureSub?.(key,value)}},[key,value,ctx.navPage,ctx.reportFeatureSub]);return [value,setValue];}
export default function FeatureNavigation({page,sub,unlocked,navigate,preferredId}){
 const current=currentDestination(page,sub,unlocked,preferredId),items=allowedDestinations(unlocked),[query,setQuery]=useState(''),[searchOpen,setSearchOpen]=useState(false),[pins,setPins]=useState(()=>load('nmlb-feature-pins',['dashboard','standings','managers','chronicle'])),[recent,setRecent]=useState(()=>load('nmlb-feature-recent',[])),[showAll,setShowAll]=useState(false);const input=useRef(null);
 const [group,setGroup]=useState(current?.group||'Game Day');
 useEffect(()=>{if(current?.group)setGroup(current.group)},[current?.group,current?.id]);
 useEffect(()=>{if(!current?.id)return;setRecent(old=>{const next=[current.id,...old.filter(id=>id!==current.id)].slice(0,8);store('nmlb-feature-recent',next);return next})},[current?.id]);
 useEffect(()=>{const listener=e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setSearchOpen(true);requestAnimationFrame(()=>input.current?.focus())}if(e.key==='Escape')setSearchOpen(false)};window.addEventListener('keydown',listener);return()=>window.removeEventListener('keydown',listener)},[]);
 const go=id=>{const d=findDestination(id);if(!d||(d.restricted&&!unlocked))return;setGroup(d.group);navigate(id);setSearchOpen(false);setQuery('');setShowAll(false)};
 const pin=()=>{if(!current)return;const next=pins.includes(current.id)?pins.filter(id=>id!==current.id):[...pins,current.id];setPins(next);store('nmlb-feature-pins',next)};
 const shortcuts=ids=>ids.map(findDestination).filter(d=>d&&(!d.restricted||unlocked));const results=rankedSearch(query,unlocked);
 const sections=ordered(items.filter(d=>d.group===group),group),limit=group==='NMLB Official'?10:7;
 const visible=showAll?sections:sections.slice(0,limit).concat(sections.slice(limit).filter(d=>d.id===current?.id));
 const hidden=sections.length-visible.length;
 return <section className="pl-navigation" aria-label="NMLB navigation">
 <div className="pl-navtop"><div className="pl-nav-heading"><span>NMLB DIRECTORY</span><strong>Navigate the league</strong></div><div className="pl-nav-tools"><button type="button" className="pl-nav-utility" onClick={()=>go('guide')}>Explore / Help <span aria-hidden="true">↗</span></button><button type="button" className="pl-nav-utility" onClick={()=>{setSearchOpen(v=>!v);requestAnimationFrame(()=>input.current?.focus())}} aria-expanded={searchOpen}>Find a feature <kbd>Ctrl K</kbd></button></div></div>
 <div className="pl-navgroups" role="group" aria-label="Main categories">{groups.map(([g])=><button type="button" key={g} style={groupStyle(g)} aria-pressed={group===g} onClick={()=>{setGroup(g);setShowAll(false)}}><GroupMark group={g}/><span>{g}</span></button>)}</div>
 <div className="pl-nav-section" style={groupStyle(group)}><div className="pl-section-heading"><strong><GroupMark group={group}/>{group}</strong><span>{groupInfo[group]?.desc}</span></div><div className="pl-navlinks" role="group" aria-label={`${group} destinations`}>{visible.map(d=><button type="button" key={d.id} title={d.description} aria-current={current?.id===d.id?'page':undefined} onClick={()=>go(d.id)}>{d.label}</button>)}{(hidden>0||showAll&&sections.length>limit)&&<button type="button" className="pl-more" aria-expanded={showAll} onClick={()=>setShowAll(v=>!v)}>{showAll?'Show fewer':`All destinations (+${hidden})`} <span aria-hidden="true">{showAll?'−':'+'}</span></button>}</div></div>
 {searchOpen&&<div className="pl-search"><label>Find any feature <input ref={input} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Managers, raffle, jerseys, records..." onKeyDown={e=>{if(e.key==='Enter'&&results[0])go(results[0].id)}}/></label><div className="pl-search-results">{results.slice(0,20).map(d=><button type="button" key={d.id} style={groupStyle(d.group)} onClick={()=>go(d.id)}><strong>{d.label}</strong><small>{d.group} · {d.description}</small></button>)}{!results.length&&<p>No available destinations match.</p>}</div></div>}
 <div className="pl-quick"><small>PINNED</small>{shortcuts(pins).map(d=><button type="button" key={d.id} style={groupStyle(d.group)} aria-current={current?.id===d.id?'page':undefined} onClick={()=>go(d.id)}>{d.label}</button>)}<button type="button" className="pl-pin" onClick={pin} disabled={!current}>{pins.includes(current?.id)?'Unpin current':'Pin current'}</button><details><summary>Recent</summary><div className="pl-recent-list">{shortcuts(recent).map(d=><button type="button" key={d.id} onClick={()=>go(d.id)}>{d.label}</button>)}</div></details></div>
 {current&&<div className="pl-crumb"><small>YOU ARE HERE · {current.group} / {current.label}</small><div><strong>{current.label}</strong><span>{current.description}</span>{current.restricted&&<small className="pl-access-tag">Commissioner</small>}</div></div>}</section>;
}
export function FeatureGuide({ctx}){
 const [q,Q]=useState(''),[filter,F]=useState('All');const all=allowedDestinations(ctx.controlsUnlocked),matches=rankedSearch(q,ctx.controlsUnlocked),results=matches.filter(d=>filter==='All'||d.group===filter);
 const open=id=>{ctx.navigateFeature(id);if(id!=='guide'&&typeof window!=='undefined')window.scrollTo(0,0)};
 const common=['managers','master','chronicle','records','merch','live'].map(findDestination).filter(d=>d&&all.some(a=>a.id===d.id));
 return <section className="pl-panel pl-guide" aria-label="Explore the NMLB"><header className="pl-guide-hero"><small>NMLB · FEATURE DIRECTORY</small><h2>Explore the NMLB</h2><p>Everything in the league, organized by what you want to do. Select a feature name to go straight to that page.</p><label className="pl-guide-search">Find a feature<input type="search" value={q} onChange={e=>{Q(e.target.value);F('All')}} placeholder="Try managers, jerseys, raffle or records"/></label><span className="pl-guide-count" aria-live="polite">{results.length} {results.length===1?'destination':'destinations'} available{filter!=='All'?` in ${filter}`:''}</span></header>
 {!q.trim()&&filter==='All'&&<div className="pl-guide-popular"><h3>Frequently needed</h3><div>{common.map(d=><button type="button" key={d.id} style={groupStyle(d.group)} onClick={()=>open(d.id)}><GroupMark group={d.group}/>{d.label}<span aria-hidden="true">↗</span></button>)}</div></div>}
 <div className="pl-guide-filters" role="group" aria-label="Filter by category"><button type="button" aria-pressed={filter==='All'} onClick={()=>F('All')}>All categories <small>{matches.length}</small></button>{groups.map(([g])=><button type="button" key={g} style={groupStyle(g)} aria-pressed={filter===g} onClick={()=>F(g)}><GroupMark group={g}/>{g} <small>{matches.filter(d=>d.group===g).length}</small></button>)}</div>
 <p className="pl-guide-access"><span className="pl-access-tag">Commissioner</span> marks destinations requiring unlocked controls. {ctx.controlsUnlocked?'Authorized destinations are currently visible.':'Restricted destinations are hidden until you unlock controls.'} Historical views use saved records; simulated systems evolve as games are recorded.</p>
 <div className="pl-guide-sections">{groups.map(([g])=>{const rows=ordered(results.filter(d=>d.group===g),g);return rows.length?<section className="pl-guide-category" style={groupStyle(g)} key={g}><header><div><h3><GroupMark group={g}/>{g}</h3><p>{groupInfo[g]?.desc}</p></div><small>{rows.length} features</small></header><div className="pl-guide-list">{rows.map(d=><article key={d.id}><div className="pl-guide-name"><button type="button" className="pl-feature-link" onClick={()=>open(d.id)}>{d.label}<span aria-hidden="true">↗</span></button>{d.restricted&&<small className="pl-access-tag">Commissioner</small>}</div><p>{d.description}</p></article>)}</div></section>:null})}</div>{!results.length&&<p className="pl-guide-empty">No matching features. Try another word or choose All categories.</p>}</section>
}
