import React,{useEffect,useState,useMemo} from 'react';
import {CampaignVisual} from './LivingCampaign';
import SponsorArt from './SponsorArt';
import {commercialPlaylist} from '../utils/networkCulture';
export default function NetworkCommercial({ads=[],interval=14000}){
 const signature=ads.map(a=>a.id).join('|');
 const playlist=useMemo(()=>commercialPlaylist(ads),[signature]);
 const [index,setIndex]=useState(0);const count=playlist.length;
 useEffect(()=>{if(count<2)return;const timer=setInterval(()=>{setIndex(i=>i+1)},interval);const wake=()=>{if(!document.hidden)setIndex(i=>i+1)};document.addEventListener("visibilitychange",wake);return()=>{clearInterval(timer);document.removeEventListener("visibilitychange",wake)}},[count,interval]);
 if(!count)return null;const id=playlist[index%count]?.id;const ad=ads.find(a=>a.id===id)||ads[0];
 return <section className="net722-reel" aria-label="Fictional NMLB sponsor advertising"><div key={ad.id} className={`net722-commercial motion-${ad.brandMotion||0}`} style={{'--brand-base':ad.brandBase||'#453078','--brand-dark':ad.brandDark||'#171329','--brand-accent':ad.brandAccent||'#e2c681','--ad-duration':`${interval}ms`}}><div className="net722-brand"><small>NMLB NETWORK · PARTNER</small><b>{ad.kicker||ad.name}</b><span>{ad.cta||'OFFICIAL PARTNER'}</span></div><div className="net722-art">{ad.campaign?<CampaignVisual campaign={ad.campaign}/>:<SponsorArt ad={ad}/>}</div><div className="net722-copy"><strong>{ad.title}</strong><p>{ad.copy}</p></div></div></section>;
}
