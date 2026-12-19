// Presentation-only timing; the recorded game remains the source of truth.
export const FIELD_FLIGHT_MS={groundout:1020,fielderschoice:1020,doubleplay:1020,error:1020,lineout:820,single:960,double:1100,triple:1200,flyout:1360,sacfly:1360,popup:1440,homerun:1600};
const order=['home','first','second','third'];
export function routeLegCount(move={}){if(move.fullCycle&&move.from===move.to)return 4;const a=order.indexOf(move.from),b=order.indexOf(move.to);if(a<0||b<0)return 0;return (b-a+4)%4;}
export function runnerDuration(move){return Math.max(650,routeLegCount(move)*630);}
export function fieldTimeline(event={}){const kind=event.kind||'batted',flight=FIELD_FLIGHT_MS[event.type]||1000;const runnersAt=kind==='batted'?560+flight:kind==='pitch'?650:kind==='pickoff'?920:0;const runLength=Math.max(750,...(event.runnerMoves||[]).map((m,i)=>runnerDuration(m)+i*65));return {flight,runnersAt,end:kind==='log-only'?500:Math.max(1000,runnersAt+runLength+100)};}
export function freshFieldEvent(e,now=Date.now()){return !!e?.id&&(!Number.isFinite(Number(e.id))||Number(e.id)<1e12||now-Number(e.id)<12000);}
export function fielderPositions(){return [{id:'P',x:50,y:70},{id:'C',x:50,y:94},{id:'1B',x:69,y:65},{id:'2B',x:59,y:55},{id:'SS',x:41,y:55},{id:'3B',x:31,y:65},{id:'LF',x:30,y:32},{id:'CF',x:50,y:24},{id:'RF',x:70,y:32}];}
export function nearestFielder(x,y){return fielderPositions().filter(p=>p.id!=='C').sort((a,b)=>Math.hypot(x-a.x,y-a.y)-Math.hypot(x-b.x,y-b.y))[0]?.id;}

// Keep illustrated defender centers on the traced park polygon. Raw ball targets remain unchanged.
export function insidePark(x,y,points){const vertices=String(points||'').trim().split(/\s+/).map(p=>p.split(',').map(Number)).filter(p=>p.length===2&&p.every(Number.isFinite));if(vertices.length<3)return true;let inside=false;for(let i=0,j=vertices.length-1;i<vertices.length;j=i++){const [a,b]=vertices[i],[c,d]=vertices[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;}return inside;}
export function legalFielderPoint(x,y,points){if(!points)return {x,y};for(let i=0;i<=30;i++){const t=i/30,px=x+(50-x)*t,py=y+(55-y)*t;if([[0,0],[-2,0],[2,0],[0,-3],[0,3]].every(([dx,dy])=>insidePark(px+dx,py+dy,points)))return {x:px,y:py};}return {x:50,y:55};}
