import {getBallparkGeometry} from './ballparkGeometryUtils';
import {crowdHash} from './crowdExperience';
import {venueArchitecture} from './venueLayout';
import {foulLineEnd} from './ballparkDay';

export const sceneWidth=1200;
export const sceneHeight=740;
export const fieldFrame={left:96,top:273,width:1008,height:302};
export const sceneStyle={
 '--park-aspect':`${sceneWidth} / ${sceneHeight}`,
 '--field-left':`${fieldFrame.left/sceneWidth*100}%`,
 '--field-top':`${fieldFrame.top/sceneHeight*100}%`,
 '--field-width':`${fieldFrame.width/sceneWidth*100}%`,
 '--field-height':`${fieldFrame.height/sceneHeight*100}%`,
};
const home={x:50,y:88};
const interior={x:50,y:77};
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
export const scenePoint=({x,y})=>({x:fieldFrame.left+x/100*fieldFrame.width,y:fieldFrame.top+y/100*fieldFrame.height});
export const fieldPoint=({x,y})=>({x:(x-fieldFrame.left)/fieldFrame.width*100,y:(y-fieldFrame.top)/fieldFrame.height*100});

export const spectatorSpeed=24;
export const parkSeatBands=[
 {label:'Premium boxes',start:6,end:30,color:'#63535b',seat:'#e3b77b'},
 {label:'Lower reserve',start:31,end:63,color:'#2f515e',seat:'#7b9ba2'},
 {label:'Upper deck',start:68,end:105,color:'#344151',seat:'#91a2b0'},
 {label:'Bleachers',start:109,end:141,color:'#3d4857',seat:'#adb6bb'},
];

export function pointOnField(point,polygon){
 let inside=false;
 for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const a=polygon[i],b=polygon[j];
  if((a.y>point.y)!==(b.y>point.y)&&point.x<(b.x-a.x)*(point.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
 }
 return inside;
}

export function sceneRouteLength(points){
 return points.slice(1).reduce((total,p,i)=>total+Math.hypot(p.x-points[i].x,p.y-points[i].y),0);
}

export function sceneWalkDuration(points){
 return Math.round(sceneRouteLength(points)/spectatorSpeed*1000);
}

export function parkScene(team,park={}){
 const field=park.geometry?.points||getBallparkGeometry(team)?.points||'';
 const fieldVertices=field.split(/\s+/).filter(Boolean).map(pair=>scenePoint({x:Number(pair.split(',')[0]),y:Number(pair.split(',')[1])}));
 const seed=crowdHash(team?.abbr||'NMLB');
 const profile=team?.abbr==='SF'?0:seed%5;
 const board=[{x:600,y:102,w:328},{x:798,y:116,w:266},{x:383,y:125,w:268},{x:688,y:103,w:294},{x:514,y:111,w:292}][profile];
 const architecture=venueArchitecture(team?.abbr);
 const origin=scenePoint(home);
 const plazaRight=profile%2===0;
 const sections=Array.from({length:4},(_,section)=>{
   const span=.69+(seed%7)*.009;
   const split=[-span,-span*(.42+((seed>>>4)%15)/100),((seed>>>9)%11-5)*.009,span*(.42+((seed>>>15)%15)/100),span];
   const gap=.012+((seed>>>20)%4)*.004;
   const start=split[section]+gap;
   return {section,start,end:split[section+1]-gap,depth:[1+(seed%13)/90,1+((seed>>>5)%17)/90,1+((seed>>>10)%15)/90,1+((seed>>>15)%17)/90][section]};
 });
 const railCache=new Map();
 const rawRail=(angle,depth=0)=>{
   const key=`${angle.toFixed(5)}:${depth}`;
   const known=railCache.get(key);
   if(known)return known;
   const sine=Math.sin(angle),cosine=Math.cos(angle);
   const edge=scenePoint(foulLineEnd(field,interior,{x:interior.x+sine,y:interior.y-cosine}));
   // Short straight radial access at the walls keeps stairs behind the turf.
   const dx=sine*.82;
   const dy=-Math.max(.16,cosine)*.79;
   const rise=Math.max(0,depth-7)*.61;
   const point={x:edge.x+dx*depth,y:edge.y+dy*depth-rise};
   if(depth>0&&(pointOnField(point,fieldVertices)||pointOnField({x:point.x,y:point.y+5},fieldVertices))){
     const across=ordinate=>fieldVertices.flatMap((a,i)=>{
       const b=fieldVertices[(i+1)%fieldVertices.length];
       return (a.y>ordinate)!==(b.y>ordinate)?[a.x+(b.x-a.x)*(ordinate-a.y)/(b.y-a.y)]:[];
     });
     if(Math.abs(sine)>.35){
       const edges=[...across(point.y),...across(point.y+5)];
       point.x=sine<0?Math.min(...edges)-8:Math.max(...edges)+8;
     }else while(pointOnField(point,fieldVertices)||pointOnField({x:point.x,y:point.y+5},fieldVertices))point.y-=6;
   }
   railCache.set(key,point);
   return point;
 };
 // Straight grandstand bays: interpolate between the ends of each bay.
 const rail=(angle,depth=0)=>{
   const section=sections.find(s=>angle>=s.start-1e-7&&angle<=s.end+1e-7);
   if(!section||depth<4)return rawRail(angle,depth);
   const start=section.start;
   const end=section.end;
   const scale=.90+section.depth*.10;
   const a=rawRail(start,depth*scale),b=rawRail(end,depth*scale);
   const p=mix(a,b,(angle-start)/(end-start));
   return p;
 };
 const rowDepths=[132,121,109,98,86,74,60,47,32,19];
 const backDepth=158;
 const sweep=(start,end,depth)=>{
   const segments=Math.max(1,Math.ceil(Math.abs(end-start)*26));
   return Array.from({length:segments+1},(_,i)=>rail(start+(end-start)*i/segments,depth));
 };
 const positions=new Map(),routes=new Map();
 const position=seat=>{
   if(positions.has(seat.i))return positions.get(seat.i);
   if(seat.wing){const point=foreground(seat.wing,(seat.c+.5)/20,25+seat.r*19);positions.set(seat.i,point);return point;}
   const section=sections[seat.section%4];
   const t=(seat.c%10+.5)/10;
   const angle=section.start+(section.end-section.start)*t;
   const point=rail(angle,rowDepths[seat.r]);
   positions.set(seat.i,point);
   return point;
 };
 const gate={x:600+((seed>>>8)%9-4)*18,y:701};
 const plaza=[{x:1010,y:680},{x:600,y:645},{x:175,y:590},{x:1050,y:570},{x:185,y:690}][profile];
 const concourse=[{x:190,y:695},{x:1050,y:680},{x:600,y:655},{x:170,y:680},{x:1030,y:610}][profile];
 const store={x:gate.x+(plaza.x>gate.x?-145:145),y:722};
 const foreground=(side,t,depth=0)=>{
   const edgeX=951-296*t;
   const edgeY=383+178*t;
   const reach=depth*(.91-.32*t);
   const point={x:side==='left'?sceneWidth-edgeX-reach:edgeX+reach,y:edgeY+depth*(.34+t*.49)};
   const direction=side==='left'?-1:1;
   while([0,10,20,30].some(gap=>pointOnField({x:point.x-direction*gap,y:point.y},fieldVertices)))point.x+=direction*6;
   return point;
 };
 const sectionSign=(section)=>rail((section.start+section.end)/2,149);
 const fieldBounds={
  left:Math.min(...fieldVertices.map(p=>p.x))-14,
  right:Math.max(...fieldVertices.map(p=>p.x))+14,
  top:Math.min(...fieldVertices.map(p=>p.y))-14,
  bottom:Math.max(...fieldVertices.map(p=>p.y))+14,
 };
 const landing=left=>({x:left?65+(seed%5)*8:1135-(seed%5)*8,y:510+((seed>>>6)%5)*9});
 const sideLane=left=>[landing(left),{x:left?145+((seed>>>10)%5)*12:1055-((seed>>>10)%5)*12,y:630+((seed>>>18)%4)*9},{x:left?340+(seed%5)*15:860-(seed%5)*15,y:695}];
 const promenade=sections.flatMap(s=>sweep(s.start,s.end,backDepth));
 const ring=[gate,...sideLane(true).reverse(),...promenade,...sideLane(false),gate];
 const path=(seat,kind='exit')=>{
   const key=`${seat.i}:${kind}`;
   if(routes.has(key))return routes.get(key);
   if(seat.wing){
     const left=seat.wing==='left',t=(seat.c+.5)/20,aisle=[.29,.65].sort((a,b)=>Math.abs(a-t)-Math.abs(b-t))[0],depth=25+seat.r*19;
     const lane=sideLane(left),destination=kind==='exit'?gate:kind==='raffle'||kind==='plaza'?plaza:concourse;
     const route=outsideWalk([position(seat),foreground(seat.wing,aisle,depth),foreground(seat.wing,aisle,158),{...lane[1],hidden:true},lane[2],gate,destination],fieldVertices,fieldBounds);
     routes.set(key,route);return route;
   }
   const left=seat.section<2,section=sections[seat.section%4];
   const angle=section.start+(section.end-section.start)*(seat.c%10+.5)/10;
   const aisle=seat.c%10<5?section.start:section.end;
   const edge=left?sections[0].start:sections[3].end;
   const stairs=[...sweep(angle,aisle,rowDepths[seat.r]),...Array.from({length:12},(_,i)=>rail(aisle,rowDepths[seat.r]+(backDepth-rowDepths[seat.r])*(i+1)/12))];
   const around=left?sections.slice(0,seat.section+1).reverse().flatMap((s,i)=>sweep(i===0?aisle:s.end,s.start,backDepth)):sections.slice(seat.section).flatMap((s,i)=>sweep(i===0?aisle:s.start,s.end,backDepth));
   const branches=sideLane(left);
   let end;
   if(kind==='exit')end=[...branches,gate];
   else {
     const destination=kind==='raffle'||kind==='plaza'?plaza:concourse;
     const otherSide=(destination.x<sceneWidth/2)!==left;
     end=otherSide?[...branches,gate,...sideLane(!left).slice(1).reverse(),destination]:[...branches.slice(0,2),destination];
   }
   const route=outsideWalk([position(seat),...stairs,...around.map(p=>({...p,hidden:true})),...end],fieldVertices,fieldBounds);
   routes.set(key,route);
   return route;
 };
 board.y=Math.max(45,Math.min(board.y,...sections.flatMap(s=>[rail(s.start,145),rail(s.end,145)]).filter(p=>Math.abs(p.x-board.x)<board.w/2+80).map(p=>p.y-62)));
 return {field,fieldVertices,profile,architecture,board,sections,rail,position,path,origin,gate,plaza,concourse,store,foreground,sectionSign,ring,sideLanes:[sideLane(true),sideLane(false)]};

}

function outsideWalk(points,field,bounds){
 const route=[points[0]];
 for(const next of points.slice(1)){
  const from=route.at(-1);
  if(!clearSegment(from,next,field)){
   const detours=[
    [{x:bounds.left,y:from.y},{x:bounds.left,y:next.y}],
    [{x:bounds.right,y:from.y},{x:bounds.right,y:next.y}],
    [{x:from.x,y:bounds.top},{x:next.x,y:bounds.top}],
    [{x:from.x,y:bounds.bottom},{x:next.x,y:bounds.bottom}],
    [{x:bounds.left,y:from.y},{x:bounds.left,y:bounds.top},{x:next.x,y:bounds.top}],
    [{x:bounds.right,y:from.y},{x:bounds.right,y:bounds.top},{x:next.x,y:bounds.top}],
    [{x:from.x,y:bounds.top},{x:bounds.left,y:bounds.top},{x:bounds.left,y:next.y}],
    [{x:from.x,y:bounds.top},{x:bounds.right,y:bounds.top},{x:bounds.right,y:next.y}],
   ].map(nodes=>[from,...nodes,next]);
   const bypass=detours.filter(nodes=>nodes.slice(1).every((p,i)=>clearSegment(nodes[i],p,field)))
     .sort((a,b)=>sceneRouteLength(a)-sceneRouteLength(b))[0];
   if(bypass)route.push(...bypass.slice(1,-1).map(p=>({...p,hidden:true})));
  }
  route.push(next);
 }
 return route;
}

function clearSegment(start,end,field){
 const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 for(let i=0;i<field.length;i++){
  const a=field[i],b=field[(i+1)%field.length];
  if(cross(start,end,a)*cross(start,end,b)<0&&cross(a,b,start)*cross(a,b,end)<0)return false;
 }
 return !pointOnField(start,field)&&!pointOnField(end,field);
}

export function homerSeat(layout,seats,event,seed=''){
 if(!event||!seats.length)return null;
 const x=Number(event.targetX);
 const y=Number(event.targetY);
 const aim=Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-50)+Math.abs(y-88)>2?
  Math.atan2(x-50,88-y):(crowdHash(seed+':'+event.id)%201-100)/95;
 const bearing=Math.min(1.08,Math.max(-1.08,aim));
 const target=layout.rail(bearing,25+(crowdHash(seed+':row:'+event.id)%90));
 return seats.filter(seat=>!seat.wing).reduce((best,seat)=>{
   const spot=layout.position(seat);
   const distance=(target.x-spot.x)**2+(target.y-spot.y)**2;
   return !best||distance<best.distance?{seat,spot,distance}:best;
 },null);
}

export function walkScenePath(points,progress){
 if(progress<=0)return points[0];
 if(progress>=1)return points.at(-1);
 const lengths=points.slice(1).map((p,i)=>Math.hypot(p.x-points[i].x,p.y-points[i].y));
 let remaining=Math.max(0,Math.min(1,progress))*lengths.reduce((sum,n)=>sum+n,0);
 for(let i=0;i<lengths.length;i++){
  if(remaining<=lengths[i])return {...mix(points[i],points[i+1],lengths[i]?remaining/lengths[i]:0),hidden:Boolean(points[i].hidden||points[i+1].hidden),alpha:points[i].hidden||points[i+1].hidden?0:1};
  remaining-=lengths[i];
 }
 return points.at(-1);
}

export function flagMounts(board,count){
 if(!count)return [];
 const columns=Math.min(count,Math.max(9,Math.ceil(count/3)));
 const rows=Math.ceil(count/columns);
 const spacing=Math.min(37,(board.w-28)/columns);
 const step=Math.min(18,Math.floor((board.y-64)/rows));
 return Array.from({length:count},(_,index)=>{
  const column=index%columns,row=Math.floor(index/columns);
  const inRow=Math.min(columns,count-row*columns);
  return {x:board.x+(column-(inRow-1)/2)*spacing,base:board.y-38-row*step,
    width:Math.min(33,spacing-4),height:Math.max(7,Math.min(12,step-3))};
 });
}

// A stable itinerary keeps the same spectator and assigned seat through stops.
export function arrivalItinerary(layout,seat,route,kind,speed=1){
 const legs=[];
 const walk=(points,carrying=false)=>legs.push({route:points,duration:Math.max(1,sceneWalkDuration(points)/speed),carrying});
 const stop=(point,duration,activity,hidden=false)=>legs.push({point,duration,activity,hidden});
 if(kind==='photo'){
  const index=route.findIndex((p,i)=>i>0&&!p.hidden&&p.y>600&&Math.hypot(p.x-layout.gate.x,p.y-layout.gate.y)>35);
  if(index>0&&index<route.length-1){walk(route.slice(0,index+1));stop(route[index],3500+seat.look%3500,'photo');walk(route.slice(index));return legs;}
 }
 if(kind==='dugout-store'&&layout.store){const point={x:layout.store.x+(seat.look%5-2)*9,y:layout.store.y};const approach=[route[0],{x:route[0].x,y:point.y},point];walk(approach);stop(point,4200+seat.look%4100,'dugout-store');walk([...approach].reverse(),true);walk(route,true);return legs;}
 if(['food','store','restroom','plaza'].includes(kind)){
  const destination=kind==='plaza'?layout.plaza:layout.concourse;
  const lane=layout.sideLanes[destination.x<sceneWidth/2?0:1];
  // Follow the lower promenade, not a straight shortcut through the stands.
  const approach=outsideWalk([layout.gate,lane[2],...(destination.y<660?[lane[1]]:[]),destination],layout.fieldVertices,{
   left:Math.min(...layout.fieldVertices.map(p=>p.x))-14,right:Math.max(...layout.fieldVertices.map(p=>p.x))+14,
   top:Math.min(...layout.fieldVertices.map(p=>p.y))-14,bottom:Math.max(...layout.fieldVertices.map(p=>p.y))+14});
  walk(approach);stop(destination,kind==='plaza'?5000+seat.look%5000:6500+seat.look%6000,kind,kind!=='plaza');
  walk([...approach].reverse(),true);walk(route,true);return legs;
 }
 walk(route);return legs;
}

export function itineraryDuration(legs){return legs.reduce((sum,leg)=>sum+leg.duration,0);}

function itineraryPose(trip,age){
 let remaining=age;
 for(let i=0;i<trip.legs.length;i++){
  const leg=trip.legs[i];if(remaining>=leg.duration){remaining-=leg.duration;continue;}
  const p=remaining/leg.duration;
  const point=leg.route?walkScenePath(leg.route,p):{...leg.point,hidden:leg.hidden,alpha:leg.hidden?0:1};
  const prior=trip.legs[i-1],next=trip.legs[i+1];
  const fade=Math.min(1,i===0?remaining/800:prior?.hidden?remaining/800:1,next?.hidden?(leg.duration-remaining)/800:1);
  return {point:{...point,alpha:Math.min(point.alpha??1,fade)},walking:Boolean(leg.route),returning:Boolean(leg.carrying),activity:leg.activity,motion:Math.min(1,remaining/650,(leg.duration-remaining)/650)};
 }
 return null;
}

// Offset only on the wide lower promenade, tapering at either end.
function flowOffset(trip,pose){
 if(!pose||!trip.laneOffset||pose.point.hidden||pose.point.y<650)return pose;
 const p=pose.point;const taper=Math.min(1,(p.y-650)/20,Math.abs(p.x-(trip.gateX??600))/35);
 return {...pose,point:{...p,y:p.y+trip.laneOffset*taper}};
}

export function sceneTripAt(trip,now){
 if(now<trip.started)return {point:{...trip.route[0],hidden:true,alpha:0},walking:false,returning:false,motion:0};
 const age=Math.max(0,now-trip.started);
 if(trip.legs)return flowOffset(trip,itineraryPose(trip,age));
 const {route,duration,hold=0,oneWay}=trip;
 if(age>=duration&&oneWay)return null;
 if(age>=duration*2+hold)return null;
 const p=age<duration?age/duration:age<duration+hold?1:1-(age-duration-hold)/duration;
 const returning=age>=duration+hold;
 const point=walkScenePath(route,p);
 const fade=oneWay?Math.min(1,trip.kind==='arrival'?age/800:(duration-age)/800):Math.min(1,Math.abs(age-duration)/1000,Math.abs(age-duration-hold)/1000);
 const motion=Math.min(1,age/650,Math.max(0,((oneWay?duration:duration*2+hold)-age)/650));
 return flowOffset(trip,{point:{...point,alpha:Math.min(point.alpha??1,age>=duration&&age<duration+hold?0:fade)},walking:age<duration||returning,returning,motion});
}
