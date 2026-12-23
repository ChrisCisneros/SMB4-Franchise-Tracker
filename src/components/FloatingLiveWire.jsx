import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import './FloatingLiveWire.css';

const PREFS='nmlb-live-wire-layout-v1';
const READ='nmlb-live-wire-read-v1';
const corners=[['top-right','Top right'],['top-left','Top left'],['bottom-right','Bottom right'],['bottom-left','Bottom left']];
const empty=[];
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
function prefs(){const p=read(PREFS,{});return {open:typeof p.open==='boolean'?p.open:typeof window==='undefined'||window.innerWidth>=760,corner:corners.some(([id])=>id===p.corner)?p.corner:'top-right',expanded:p.expanded===true,notifications:p.notifications!==false}}
function readSeen(key){const all=read(READ,{});return Array.isArray(all[key])?all[key]:empty}
function saveSeen(key,ids){if(!key)return;const all=read(READ,{});delete all[key];all[key]=ids.slice(0,180);write(READ,Object.fromEntries(Object.entries(all).slice(-8)))}
function notable(post){return ['media','league','team-official'].includes(post.kind)&&/walk.off|home run|grand slam|final|clinch|record|injur|delay|legacy day|champion|extra inning|no.hitter|perfect game/i.test(post.text||'')}

// One feed source: GameDaySocial owns the shared subscription, history and filters.
export default function FloatingLiveWire({target,gameKey,posts=empty,onOpenFull,fullOpen=false,paused=false}){
 const [layout,setLayout]=useState(prefs);
 const [seen,setSeen]=useState(()=>({key:gameKey,ids:readSeen(gameKey)}));
 const [toast,setToast]=useState(null);
 const previous=useRef({key:gameKey,ids:new Set(),ready:false});
 const ids=posts.map(p=>String(p.id)).filter(Boolean);
 const signature=JSON.stringify(ids);
 const seenIds=seen.key===gameKey?seen.ids:readSeen(gameKey);
 const unread=ids.filter(id=>!seenIds.includes(id)).length;
 const active=layout.open||fullOpen;
 useEffect(()=>{write(PREFS,layout)},[layout]);
 useEffect(()=>{
   const old=previous.current;
   if(old.key!==gameKey){previous.current={key:gameKey,ids:new Set(ids),ready:ids.length>0};setToast(null);return}
   if(old.ready&&!active&&layout.notifications&&!paused){const p=posts.find(p=>!old.ids.has(String(p.id))&&notable(p));if(p)setToast({key:gameKey,id:p.id,name:p.name,text:p.text})}
   previous.current={key:gameKey,ids:new Set(ids),ready:old.ready||ids.length>0};
 },[gameKey,signature,active,layout.notifications,paused]);
 useEffect(()=>{
   if(seen.key!==gameKey){setSeen({key:gameKey,ids:readSeen(gameKey)});return}
   if(!active||!ids.some(id=>!seen.ids.includes(id)))return;
   const next=[...new Set([...ids,...seen.ids])].slice(0,180);saveSeen(gameKey,next);setSeen({key:gameKey,ids:next});
 },[gameKey,signature,active,seen]);
 useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(null),6500);return()=>clearTimeout(t)},[toast]);
 function change(patch){setLayout(old=>({...old,...patch}))}
 function openFull(){change({open:false});setToast(null);onOpenFull?.()}
 if(!target)return null;
 return createPortal(<aside className={`nmlb-floating-wire wire-${layout.corner} ${layout.open?'is-open':'is-closed'} ${layout.open&&layout.expanded?'is-expanded':''}`} aria-label="Live Wire overlay">
  <div className="nmlb-wire-bar"><button type="button" className="nmlb-wire-toggle" aria-expanded={layout.open} onClick={()=>{change({open:!layout.open});setToast(null)}}><i aria-hidden="true"/> Live Wire{!layout.open&&unread>0&&<span className="nmlb-wire-unread" aria-label={`${unread} new posts`}>{unread>99?'99+':unread}</span>}<span aria-hidden="true">{layout.open?'−':'+'}</span></button>{layout.open&&<button type="button" className="nmlb-wire-expand" onClick={()=>change({expanded:!layout.expanded})} aria-pressed={layout.expanded} title={layout.expanded?'Compact feed':'Expand feed'}>{layout.expanded?'Compact':'Expand'}</button>}</div>
  {layout.open?<><div className="nmlb-wire-settings"><label>Position <select aria-label="Live Wire position" value={layout.corner} onChange={e=>change({corner:e.target.value})}>{corners.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><button type="button" aria-pressed={layout.notifications} onClick={()=>change({notifications:!layout.notifications})} title="Important-post alerts when collapsed">Alerts {layout.notifications?'on':'off'}</button></div><div className="nmlb-wire-posts" tabIndex={0} aria-label="Recent live posts">{posts.slice(0,layout.expanded?25:3).map(p=><article key={p.id}><div><b>{p.name||p.handle||'NMLB'}</b><time>{p.contextLabel||''}</time></div><p>{p.text}</p></article>)}{!posts.length&&<p className="nmlb-wire-empty">Waiting for the next post…</p>}</div><button className="nmlb-wire-full" type="button" onClick={openFull}>View full feed ↓</button></>:toast&&toast.key===gameKey&&!active&&layout.notifications&&<div className="nmlb-wire-toast" role="status"><button type="button" onClick={()=>setToast(null)} aria-label="Dismiss notification">×</button><b>{toast.name}</b><p>{toast.text}</p></div>}
 </aside>,target);
}
