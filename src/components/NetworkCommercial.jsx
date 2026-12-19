import React,{useEffect,useState,useMemo,useRef} from 'react';
import {CampaignAd} from './LivingCampaign';
import {commercialPlaylist} from '../utils/networkCulture';
export default function NetworkCommercial({ads=[],onNavigate,title='Around the league',interval=14000}){
 const playlist=useMemo(()=>commercialPlaylist(ads),[ads]);const promoSignature=ads.filter(a=>a.campaign).map(a=>a.id).join('|');const previousPromo=useRef(promoSignature);const [index,setIndex]=useState(()=>promoSignature?0:Math.floor(Date.now()/interval)),[paused,setPaused]=useState(false);const count=playlist.length;
 useEffect(()=>{if(promoSignature&&promoSignature!==previousPromo.current)setIndex(0);previousPromo.current=promoSignature},[promoSignature]);
 useEffect(()=>{if(paused||count<2)return;const t=setInterval(()=>{if(!document.hidden)setIndex(i=>i+1)},interval);return()=>clearInterval(t)},[paused,count,interval]);
 if(!count)return null;const ad=playlist[index%count];return <section className="net72-commercial" aria-label="Fictional NMLB commercials"><header><div><small>NMLB NETWORK · PARTNER BREAK</small><h3>{title}</h3></div><div className="net72-controls"><button onClick={()=>setIndex(i=>(i-1+count)%count)} aria-label="Previous commercial">‹</button><button aria-pressed={paused} onClick={()=>setPaused(p=>!p)}>{paused?'Resume':'Pause'}</button><button onClick={()=>setIndex(i=>i+1)} aria-label="Next commercial">›</button></div></header><div key={ad.id} className="net72-spot"><CampaignAd ad={ad} onNavigate={onNavigate}/></div><footer><span>Fictional league advertising</span><span>{index%count+1} / {count}</span></footer></section>;
}
