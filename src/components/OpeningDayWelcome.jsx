import React,{useEffect,useState} from 'react';
export default function OpeningDayWelcome({opening}){
 const [now,setNow]=useState(Date.now),[dismissed,setDismissed]=useState(null);
 useEffect(()=>{setNow(Date.now());if(!opening?.at)return;const t=setTimeout(()=>setNow(Date.now()),Math.max(0,opening.at+18000-Date.now()));return()=>clearTimeout(t)},[opening?.at]);
 if(!opening?.at||now-opening.at>=18000||dismissed===opening.at)return null;
 return <aside className="nmlb74-opening" role="dialog" aria-label="Opening Day welcome"><div><small>NICKY'S MAJOR LEAGUE BASEBALL</small><span className="nmlb74-opening-diamond">⚾</span><h1>{opening.season}</h1><h2>BASEBALL IS BACK.</h2><p>From the commissioner's office: welcome back to the ballpark. To every club, player and supporter, here's to a new season of baseball.</p><button onClick={()=>setDismissed(opening.at)}>Enter the ballpark</button></div></aside>;
}
