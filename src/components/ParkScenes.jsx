import React from 'react'
import './ParkScenes.css'

export function BroadcastStrip({game:g,plan,home,away,ops}){
 const warm=['Warmup','Not Started'].includes(g.status),final=g.status==='Final'
 const mid=/^(mid|end)/i.test(g.inningStatus||'')
 const winner=Number(g.homeScore)>Number(g.awayScore)?home:away
 const diff=Math.abs(g.homeScore-g.awayScore)
 const label=plan.founders?'LEGACY DAY':plan.world?'WORLD SERIES':plan.national?'GAME OF THE WEEK':'NMLB TV'
 return <div className={'cast713 '+(warm?'intro ':'')+(plan.national||plan.founders?'gold':'')} key={plan.key+g.status}>
 <b>{label}</b><strong>{away.abbr} {warm?'@':(g.awayScore||0)+' – '+(g.homeScore||0)} {home.abbr}</strong>
 <span>{warm?away.wins+'–'+away.losses+' / '+home.wins+'–'+home.losses+' · '+plan.parkName:final?'FINAL · '+Number(ops.attendance||0).toLocaleString()+' at the park':g.inningStatus||g.status}</span>
 {mid&&!final&&<span>Hits {g.awayHits||0}–{g.homeHits||0} · Errors {g.awayErrors||0}–{g.homeErrors||0} · Pitches {g.awayPitchCount||0}–{g.homePitchCount||0}</span>}
 {final&&typeof g.bigMomentText==='string'&&g.bigMomentText.trim()&&<span>Game highlight · {g.bigMomentText}</span>}
 {final&&diff>0&&<details><summary>Fan interview · {winner.abbr}</summary>“{g.walkoff?'I had one foot on the stairs when the winning run came in. I’m so glad I stayed.':diff===1?'My scorebook is a mess. My hands were shaking through that last out.':winner===away?'We made the trip for this. The whole ride back is going to be loud.':'I’m hanging on to this ticket.'}” · Simulated postgame</details>}</div>
}
export function FieldCrew({game:g,inningBreak}){
 const pressure=g.status==='Live'&&(+g.inning>=7||Object.values(g.bases||{}).filter(Boolean).length>=2)
 return <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="crew713" aria-hidden="true">
 {[0,1].map(i=><g key={i} transform={'translate('+(i?83:17)+' 86)'}><path d="M-2 3L0 0L2 3" stroke="#c2c3cb" strokeWidth=".45" fill="none"/><circle cx="-1.4" cy="-1" r=".9" fill="#d9a177"/><rect x="-2.2" y="0" width="1.5" height="2.3" fill="#303039"/><g className="lens713"><rect x="-1" y="-1" width="2.3" height="1.4" fill="#14131c"/><circle cx="1.1" cy="-.4" r=".5" fill="#9eebff"/></g></g>)}
 {inningBreak&&[0,1,2].map(i=><g key={i} transform={'translate('+(38+i*11)+' '+(i===1?58:68)+')'}><g className="rake713"><path d="M0 0l3 3m-1 1l2 -2" stroke="#dad0a3" strokeWidth=".5"/><rect x="-1" y="-2" width="2" height="3" rx=".5" fill="#6dacc2"/><circle cy="-2.5" r="1" fill="#d4966e"/></g></g>)}
 {pressure&&<g transform={'translate('+(g.half==='Top'?89:6)+' 61)'}><path d="M0 0V-12" stroke="#e4ca91" strokeWidth="3.5"/>{[0,-12].map(y=><g key={y}><rect x="-.9" y={y-1} width="1.8" height="2.3" fill="#fff"/><circle cy={y-1} r=".8" fill="#273458"/></g>)}<circle className="pen713" r=".6" fill="white"/></g>}
 </svg>
}
function Pedestrian({x,y,shirt,child=false}){
 return <g transform={'translate('+x+' '+y+') scale('+(child?.75:1)+')'}><path d="M-3 5l-2 11M3 5l3 11" stroke="#192638" strokeWidth="4"/><rect x="-6" y="-3" width="12" height="12" rx="3" fill={shirt}/><circle cy="-8" r="5" fill="#ba805d"/><path d="M-6 -10q6 -10 12 0h4" fill={shirt} stroke={shirt} strokeWidth="2"/></g>
}
export function StreetScene({final,color,rain,night,won,performer=false}){
 return <g className="street713">
 {rain&&[120,370,630].map(x=><ellipse key={x} cx={x} cy="288" rx="44" ry="4" fill="#92c5d977"/>)}
 {[0,1,2].map(i=><g key={i} className="car713" style={{animationDelay:-i*7+'s'}}><path d="M0 324v-13l16-3 10-10h33l13 11 14 4v11Z" fill={['#c75444','#dbb34b','#5887b4'][i]}/><path d="M21 308l8-8h27l10 8" fill="#14203b"/><circle cx="18" cy="324" r="6"/><circle cx="70" cy="324" r="6"/>{night&&<path d="M85 315l48 12h-48" fill="#fff19870"/>}</g>)}
 {performer&&<><Pedestrian x={66} y={267} shirt="#cea055"/><path d="M70 270l19-16" stroke="#553a29" strokeWidth="5"/><ellipse cx="68" cy="271" rx="9" ry="6" fill="#ca7242"/><text x="82" y="248" fontSize="17" fill="white" className="note713">♫</text></>}
 <Pedestrian x={735} y={264} shirt="#3c6889"/><rect x="706" y="264" width="62" height="17" fill={color}/><text x="737" y="276" fontSize="10" textAnchor="middle" fill="white" stroke="black" strokeWidth=".4">CLUB CAPS</text>
 <Pedestrian x={696} y={268} shirt={color}/><Pedestrian x={684} y={269} shirt="#bb8643" child/>
 {final&&won&&Array.from({length:20},(_,i)=><rect key={i} x={180+i*21} y={284+i%6} width="4" height="2" fill={i%2?color:'#f6d784'}/>)}
 {final?<g className="sweep713"><Pedestrian x={212} y={270} shirt="#71ab81"/><path d="M218 268l18 19h-9" stroke="#dcb676" strokeWidth="3"/></g>:<><Pedestrian x={344} y={234} shirt="#d5ec58"/><Pedestrian x={463} y={234} shirt="#d5ec58"/></>}
 </g>
}
