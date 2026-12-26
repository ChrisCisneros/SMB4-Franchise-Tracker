import {postgameActors,pitchingActors,inningActors,inningWarmupBalls,eventBattingSide,gameResultEmotion,isBreak,clamp01,easing,dugout} from '../utils/onFieldLife.js';
import {sceneStyle} from '../utils/ballparkScene';
import {FieldCrew} from './ParkScenes'
import {foulLineEnd} from '../utils/ballparkDay';
import {breakToss} from '../utils/ballparkPresentation';
import {pregameProgram} from '../utils/ballparkCulture';
import React, { useEffect, useMemo, useRef, useState } from "react";
import {fieldTimeline, runnerDuration, freshFieldEvent, fielderPositions, nearestFielder, legalFielderPoint, runnersOnContact, returnFlight} from '../utils/fieldMotion';

function PlayerGlyph({runner=false}){return <svg className="lb-player-glyph" viewBox="0 0 32 36" aria-hidden="true"><ellipse cx="16" cy="32" rx="10" ry="3" fill="#0c1725" opacity=".6"/><path d="M11 23L10 31M21 23L22 31" stroke="#f1eee6" strokeWidth="5" strokeLinecap="round"/><path d="M10 14L5 21M22 14L27 19" stroke="var(--uniform)" strokeWidth="5" strokeLinecap="round"/><path d="M10 12L22 12L24 24L8 24Z" fill="var(--uniform)" stroke="var(--uniform-border)" strokeWidth="1.3"/><path d="M16 13V24" stroke="var(--uniform-border)" strokeWidth="1" opacity=".8"/><circle cx="16" cy="8" r="5.4" fill="#d7aa83"/><path d="M10 7Q10 1 16 1Q22 1 22 7Z" fill="var(--uniform)" stroke="var(--uniform-border)" strokeWidth=".8"/><path d="M13 7H25" stroke="var(--uniform-border)" strokeWidth="1.5" strokeLinecap="round"/>{!runner&&<ellipse cx="27" cy="20" rx="3" ry="4" fill="#a66f40" stroke="#5b3b20"/>}</svg>}

// All positions are in the existing field coordinate system, not stadium/crowd coordinates.
// These actors are representative artwork: they do not create roster records or score plays.
function FieldLifeGlyph({actor,age,reduced}){
 const walking=actor.action==='walk',celebrate=actor.action==='celebrate',sad=actor.action==='sad',warmup=actor.action==='warmup';
 const t=reduced?0:age/170+actor.index*1.3;const stride=walking?Math.sin(t)*3.2:0;const bounce=celebrate?Math.max(0,Math.sin(t))*3:walking?Math.abs(Math.sin(t))*1.6:0;
 return <svg className="lb-player-glyph" viewBox="0 0 32 36" aria-hidden="true"><ellipse cx="16" cy="32" rx="10" ry="3" fill="#0c1725" opacity=".5"/><g transform={`translate(0,${-bounce})`}><path d={`M11 23L${10+stride} 31M21 23L${22-stride} 31`} stroke="#f1eee6" strokeWidth="5" strokeLinecap="round"/><path d={`M10 14L${celebrate?4:walking?5+stride:5} ${celebrate?5:21}M22 14L${celebrate?28:warmup?27+Math.sin(t)*2:27-stride} ${celebrate?5:warmup?9+Math.sin(t)*10:20}`} stroke="var(--uniform)" strokeWidth="5" strokeLinecap="round"/><path d="M10 12L22 12L24 24L8 24Z" fill="var(--uniform)" stroke="var(--uniform-border)" strokeWidth="1.3"/><path d="M16 13V24" stroke="var(--uniform-border)" strokeWidth="1" opacity=".8"/><g transform={sad?'rotate(13 16 10)':''}><circle cx="16" cy="8" r="5.4" fill="#d7aa83"/><path d="M10 7Q10 1 16 1Q22 7Z" fill="var(--uniform)" stroke="var(--uniform-border)" strokeWidth=".8"/><path d="M13 7H25" stroke="var(--uniform-border)" strokeWidth="1.5" strokeLinecap="round"/></g></g></svg>;
}
function FieldLifeScene({game,mode,homeColors,awayColors,playEvent,playPhase,parkPoints}){
 const localStart=useRef({key:'',at:0});
 const eventKey=`${game?.ballparkSessionId||game?.id||game?.date||''}:${mode}:${mode==='pitch'?game?.fieldState?.interruptionAt||game?.delayReason:mode==='break'?game?.inningStatus:mode==='final'?game?.ballparkFinalAt:playEvent?.id}`;
 const [now,setNow]=useState(Date.now);
 const reduced=typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 if(localStart.current.key!==eventKey)localStart.current={key:eventKey,at:Date.now()};
 const savedAt=mode==='final'?game?.ballparkFinalAt:['pitch','visit','injury'].includes(mode)?game?.fieldState?.interruptionAt:mode==='break'?game?.fieldState?.breakPresentationAt:playEvent?.id;
 const timestamp=Number(savedAt);const at=Number.isFinite(timestamp)&&timestamp>1e12?timestamp:localStart.current.at;
 const age=Math.max(0,Math.max(now,at)-at);
 const result=mode==='final'?gameResultEmotion(game):null;
 const moving=mode==='final'?age<(result?.duration||0)+12000:mode==='break'?true:mode==='pitch'?true:age<15000;
 useEffect(()=>{if(!moving)return;let raf=0,last=0,alive=true;const frame=t=>{if(!alive)return;if(t-last>=50){last=t;setNow(Date.now());}raf=requestAnimationFrame(frame);};raf=requestAnimationFrame(frame);return()=>{alive=false;cancelAnimationFrame(raf);};},[eventKey,moving]);
 let actors=mode==='final'?postgameActors(game,age,parkPoints):mode==='pitch'?pitchingActors(game,age):mode==='break'?inningActors(game,age,parkPoints):[];
 if(mode==='homer'&&['flight','runners','settle'].includes(playPhase)){
  const side=eventBattingSide(playEvent,game),gate=dugout(side,parkPoints);
  const travel=age<5000?easing(age/5000):age<11000?1:1-easing((age-11000)/3000);
  if(age<14000)actors=[0,1].map(i=>({id:`greet:${i}`,side,x:gate.x+(46+i*8-gate.x)*travel,y:gate.y+(89+i*4-gate.y)*travel,alpha:Math.min(1,age/700,(14000-age)/700),action:age>=5000&&age<11000?'celebrate':'walk',index:i}));
 }
 if(mode==='visit'||mode==='injury'){
  const side=mode==='visit'?(game?.half==='Top'?'home':'away'):(game?.half==='Top'?'away':'home'),gate=dugout(side,parkPoints);
  const p=easing(age/4500);actors=[{id:'staff',side,x:gate.x+(48-gate.x)*p,y:gate.y+((mode==='visit'?72:87)-gate.y)*p,alpha:1,action:p<1?'walk':'sad',index:0,staff:true}];
 }
 const warmupBalls=mode==='break'&&!reduced?inningWarmupBalls(actors,age):[];
 return <div aria-hidden="true" style={{position:'absolute',inset:0,zIndex:6,pointerEvents:'none'}}>{actors.map(actor=>{const colors=actor.side==='home'?homeColors:awayColors;return <div key={actor.id} className="lb-fielder nmlb-field-life-actor" style={{position:'absolute',left:`${actor.x}%`,top:`${actor.y}%`,opacity:actor.alpha,transform:'translate(-50%,-50%)',transition:reduced?'none':'left 55ms linear, top 55ms linear, opacity 100ms linear','--uniform':actor.staff?'#456574':colors?.main||'#ece8db','--uniform-border':colors?.border||colors?.alt||'#465568',animation:'none',pointerEvents:'none'}}><FieldLifeGlyph actor={actor} age={age} reduced={reduced}/></div>;})}{warmupBalls.map(ball=><i key={ball.id} className="lb-baseball" style={{position:'absolute',left:`${ball.x}%`,top:`${ball.y}%`,width:7,height:7,zIndex:10,transform:'translate(-50%,-50%)',pointerEvents:'none'}}/>)}</div>;
}


const POSITIONS = {
  // V5.4: tighter basepath footprint so the distinctive outfield geometry has room to breathe.
  home: { x: 50, y: 88, label: "HOME" },
  first: { x: 67, y: 70, label: "1B" },
  second: { x: 50, y: 52, label: "2B" },
  third: { x: 33, y: 70, label: "3B" },
  pitcher: { x: 50, y: 70, label: "P" },
};

const BASEPATH_ORDER = ["home", "first", "second", "third"];

function runnerRoute(from, to, fullCycle = false) {
  if (!POSITIONS[from] || !POSITIONS[to]) return [];
  if (from === to && !fullCycle) return [];
  if (from === "home" && to === "home" && fullCycle) {
    return [POSITIONS.home, POSITIONS.first, POSITIONS.second, POSITIONS.third, POSITIONS.home];
  }

  const start = BASEPATH_ORDER.indexOf(from);
  const end = BASEPATH_ORDER.indexOf(to);
  if (start < 0 || end < 0) return [POSITIONS[from], POSITIONS[to]];

  const route = [POSITIONS[from]];
  let index = start;
  let guard = 0;
  while (index !== end && guard < BASEPATH_ORDER.length) {
    index = (index + 1) % BASEPATH_ORDER.length;
    route.push(POSITIONS[BASEPATH_ORDER[index]]);
    guard += 1;
  }
  return route;
}

const BALL_RESULTS = [
  ["HIT", "Hit"],
  ["1B", "1B"],
  ["2B", "2B"],
  ["3B", "3B"],
  ["HR", "HR"],
  ["OUT", "Out"],
  ["ERROR", "Error"],
  ["FOUL", "Foul"],
];

const FIELD_POSITION_LABELS = [
  { label: "LF", x: 22, y: 25 },
  { label: "CF", x: 50, y: 15 },
  { label: "RF", x: 78, y: 25 },
  { label: "SS", x: 41, y: 57 },
  { label: "2B", x: 59, y: 57 },
  { label: "C", x: 50, y: 94 },
];

function playCue(type) {
  const map = {
    single: ["1B", "SINGLE"], double: ["2B", "DOUBLE"], triple: ["3B", "TRIPLE"], homerun: ["HR", "HOME RUN"],
    flyout: ["OUT", "FLY OUT"], groundout: ["OUT", "GROUND OUT"], lineout: ["OUT", "LINE OUT"], popup: ["OUT", "POP OUT"],
    fielderschoice: ["FC", "FIELDER'S CHOICE"], fielderschoicesafe:["FC", "ALL SAFE"], throwingerror:["E","THROWING ERROR"],runnererror:["E","FIELDING ERROR"],runnerthrowingerror:["E","THROWING ERROR"],foulerror:["E","DROPPED FOUL"],errorout:["E","ERROR / OUT"],wildpitch:['WP','WILD PITCH'],passedball:['PB','PASSED BALL'],balk:['BK','BALK'],defensiveindifference:['DI','DEFENSIVE INDIFFERENCE'],catcherinterference:['CI','CATCHER INTERFERENCE'],droppedthirdstrike:['K','UNCAUGHT THIRD STRIKE'],sacbunt:['SAC','SACRIFICE BUNT'],pickoffout1:['OUT','PICKOFF 1B'],pickoffout2:['OUT','PICKOFF 2B'],pickoffout3:['OUT','PICKOFF 3B'], doubleplay: ["DP", "DOUBLE PLAY"], strikeout: ["K", "STRIKEOUT"], calledstrikeout: ["ꓘ", "CALLED STRIKEOUT"],
    caughtstealing: ["OUT", "CAUGHT STEALING"], walk: ["BB", "WALK"], hitbypitch: ["HBP", "HIT BY PITCH"], error: ["E", "ERROR"],
    sacfly: ["SF", "SAC FLY"], pickoff1: ["OUT", "PICKOFF 1B"], pickoff2: ["OUT", "PICKOFF 2B"], pickoff3: ["OUT", "PICKOFF 3B"],
  };
  return map[type] || [String(type || "PLAY").toUpperCase(), String(type || "Play").replace(/([a-z])([A-Z])/g, "$1 $2")];
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function pointerPercent(event, rect) {
  return {
    x: clamp(((event.clientX - rect.left) / rect.width) * 100, 5, 95),
    y: clamp(((event.clientY - rect.top) / rect.height) * 100, 8, 94),
  };
}

function closestBase(point) {
  let best = null;
  let bestDistance = Infinity;
  Object.entries(POSITIONS).forEach(([key, pos]) => {
    if (key === "pitcher") return;
    const distance = Math.hypot(point.x - pos.x, point.y - pos.y);
    if (distance < bestDistance) {
      best = key;
      bestDistance = distance;
    }
  });
  return bestDistance <= 18 ? best : null;
}

function routeVars(move) {
  const route = runnerRoute(move.from, move.to, move.fullCycle);
  if (!route.length) return { route, className: "route-1", style: {} };
  const last = route[route.length - 1];
  const p1 = route[1] || last;
  const p2 = route[2] || last;
  const p3 = route[3] || last;
  return {
    route,
    className: route.length >= 5 ? "route-4" : route.length === 4 ? "route-3" : route.length === 3 ? "route-2" : "route-1",
    style: {
      "--from-x": `${route[0].x}%`,
      "--from-y": `${route[0].y}%`,
      "--via1-x": `${p1.x}%`,
      "--via1-y": `${p1.y}%`,
      "--via2-x": `${p2.x}%`,
      "--via2-y": `${p2.y}%`,
      "--via3-x": `${p3.x}%`,
      "--via3-y": `${p3.y}%`,
      "--to-x": `${last.x}%`,
      "--to-y": `${last.y}%`,
    },
  };
}

function ballMotion(type) {
  if (["groundout", "fielderschoice", "fielderschoicesafe", "doubleplay", "error","throwingerror","errorout"].includes(type)) return "ground";
  if (["lineout"].includes(type)) return "liner";
  if (type === "single") return "single";
  if (type === "double") return "double";
  if (type === "triple") return "triple";
  if (type === "homerun") return "homer";
  if (["flyout", "sacfly"].includes(type)) return "fly";
  if (type === "popup") return "popup";
  return "standard";
}

function curvePoint(start, control, end, t) {
  const mt = 1 - t;
  return {
    x: (mt * mt * start.x) + (2 * mt * t * control.x) + (t * t * end.x),
    y: (mt * mt * start.y) + (2 * mt * t * control.y) + (t * t * end.y),
  };
}

function runnerPhaseDelay(type) {
  if (["groundout", "fielderschoice", "fielderschoicesafe", "doubleplay", "error","throwingerror","errorout"].includes(type)) return 1580;
  if (type === "lineout") return 1480;
  if (type === "single") return 1620;
  if (type === "double") return 1720;
  if (type === "triple") return 1820;
  if (["flyout", "sacfly"].includes(type)) return 1920;
  if (type === "popup") return 1880;
  if (type === "homerun") return 2060;
  return 1620;
}

export default function LiveField({
  game,
  battingColors,
  fieldingColors,
  homeColors,
  awayColors,
  park = null,
  crowdHeat = 0,
  crowdFull = 0,
  interactive = false,
  onRunnerMove = undefined,
  onRunnerRemove = undefined,
  onRunnerSteal = undefined,
  onBallDrop = undefined,
  onBallResult = undefined,
  onToggleBase = undefined,
  onClearBall = undefined,
  onAdvanceAll = undefined,
  compact = false,
  plannedRunners = {},
  ballparkBackdrop = null,
  homeRunDestination,
  commissionerLocator=false,
}) {
  const fieldRef = useRef(null);
  const cameraRef=useRef(null),focusRef=useRef(null);
  const [cameraZoom,setCameraZoom]=useState(1),[locateNicky,setLocateNicky]=useState(false),[cameraMessage,setCameraMessage]=useState('');
  const changeZoom=z=>{const el=cameraRef.current;if(el)focusRef.current={x:(el.scrollLeft+el.clientWidth/2)/el.scrollWidth,y:(el.scrollTop+el.clientHeight/2)/el.scrollHeight};setLocateNicky(false);setCameraZoom(z);};
  const findNicky=()=>{const cv=cameraRef.current?.querySelector('canvas.nmlb74-crowd');if(!cv?.dataset.nickyX){setCameraMessage('Nicky has not reached his seat, or has already left.');return;}focusRef.current={x:Number(cv.dataset.nickyX),y:Number(cv.dataset.nickyY)};setLocateNicky(true);setCameraMessage('Commissioner Nicky · highlighted at his current seat');setCameraZoom(4);if(cameraZoom===4){const el=cameraRef.current;el.scrollTo({left:focusRef.current.x*el.scrollWidth-el.clientWidth/2,top:focusRef.current.y*el.scrollHeight-el.clientHeight/2});focusRef.current=null;}};
  useEffect(()=>{const el=cameraRef.current;if(el&&focusRef.current){const p=focusRef.current;el.scrollTo({left:p.x*el.scrollWidth-el.clientWidth/2,top:p.y*el.scrollHeight-el.clientHeight/2});focusRef.current=null;}},[cameraZoom]);
  useEffect(()=>{setCameraZoom(1);setLocateNicky(false);setCameraMessage('');},[game?.ballparkSessionId,game?.homeTeamId,game?.awayTeamId]);
  const [drag, setDrag] = useState(null);
  const [runnerAnimationId, setRunnerAnimationId] = useState(null);
  const [playPhase, setPlayPhase] = useState("idle");
  const fieldState = game?.fieldState || {};
  const rawBall = fieldState.ball || { x: 50, y: 86, visible: false, result: "HIT", eventId: 0 };
  const ball=interactive?rawBall:{...rawBall,visible:!!rawBall.visible&&!!fieldState.playEvent?.id&&rawBall.eventId===fieldState.playEvent.id};
  const bases = game?.bases || { first: false, second: false, third: false };
  const runnerEvent = fieldState.runnerEvent || null;
  const incomingPlay = fieldState.playEvent || null;
  const matchupKey=`${game?.awayTeamId||''}:${game?.homeTeamId||''}:${game?.date||''}:${game?.seasonGameNumber||''}`;
  const [playEvent,setPlayEvent]=useState(()=>freshFieldEvent(incomingPlay)?incomingPlay:null);
  const queue=useRef([]),lastIncoming=useRef(null),currentMatch=useRef(matchupKey);
  const playSnapshot=useRef(playEvent);
  // A spectator sees complete recent plays in order. Operator input remains immediate.
  useEffect(()=>{
    if(currentMatch.current!==matchupKey){currentMatch.current=matchupKey;queue.current=[];lastIncoming.current=null;playSnapshot.current=null;setPlayEvent(null);}
    if(!incomingPlay?.id){queue.current=[];lastIncoming.current=null;playSnapshot.current=null;setPlayEvent(null);return;}
    if(lastIncoming.current===incomingPlay.id)return;
    if(Number(incomingPlay.id)<Number(lastIncoming.current)){queue.current=[];playSnapshot.current=null;lastIncoming.current=incomingPlay.id;setPlayEvent(null);return;}
    lastIncoming.current=incomingPlay.id;
    if(!freshFieldEvent(incomingPlay))return;
    if(interactive||!playSnapshot.current){queue.current=[];playSnapshot.current=incomingPlay;setPlayEvent(incomingPlay);}
    else queue.current=[...queue.current,incomingPlay].slice(-4);
  },[incomingPlay?.id,matchupKey,interactive]);
  const cueEvent = fieldState.cueEvent || null;
  const [cueVisibleId, setCueVisibleId] = useState(null);
  const parkGeometry = park?.geometry || null;
  const parkPoints = parkGeometry?.points || '';
  const hasParkGeometry = Boolean(parkPoints);
  const pregameScene=(!interactive||ballparkBackdrop)&&["Warmup","Not Started"].includes(game?.status)?pregameProgram(game):null;

  useEffect(() => {
    if (!freshFieldEvent(runnerEvent)) {setRunnerAnimationId(null);return undefined;}
    setRunnerAnimationId(runnerEvent.id);
    const timeout = window.setTimeout(() => setRunnerAnimationId(null), runnerDuration(runnerEvent)+80);
    return () => window.clearTimeout(timeout);
  }, [runnerEvent?.id]);

  useEffect(() => {
    if (!playEvent?.id) {
      setPlayPhase("idle");
      return undefined;
    }

    const kind=playEvent.kind||'batted',timing=fieldTimeline(playEvent),timers=[];
    const at=(ms,phase)=>timers.push(window.setTimeout(()=>setPlayPhase(phase),ms));
    setPlayPhase(kind==='runner'?'runners':kind==='log-only'?'settle':'pitch');
    if(kind==='batted'){at(360,'contact');at(560,'flight');at(timing.runnersAt,'runners');}
    else if(kind==='pitch'){at(420,'contact');at(650,'runners');}
    else if(kind==='pickoff'){at(360,'flight');at(timing.runnersAt,'runners');}
    timers.push(window.setTimeout(()=>{setPlayPhase('settle');playSnapshot.current=null;const next=queue.current.shift();if(next){playSnapshot.current=next;setPlayEvent(next);}},timing.end));
    // Remove stale cues after the animation, without clearing the authoritative ball.
    timers.push(window.setTimeout(()=>setPlayPhase('idle'),timing.end+1100));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [playEvent?.id]);

  useEffect(() => {
    if (!freshFieldEvent(cueEvent)) {setCueVisibleId(null);return undefined;}
    setCueVisibleId(cueEvent.id);
    const timeout = window.setTimeout(() => setCueVisibleId(null), 2200);
    return () => window.clearTimeout(timeout);
  }, [cueEvent?.id]);

  const fieldVars = useMemo(() => ({
    "--runner-main": battingColors?.main || "#f8fafc",
    "--runner-border": battingColors?.border || battingColors?.alt || "#ffffff",
    "--runner-text": battingColors?.text || "#ffffff",
    "--fielder-main":fieldingColors?.main||'#f5f5ed',
    "--fielder-border":fieldingColors?.border||fieldingColors?.alt||'#73849b',
  }), [battingColors,fieldingColors]);

  const startRunnerDrag = (origin, event) => {
    if (!interactive||game?.status==='Delay'||!['idle','settle'].includes(playPhase)) return;
    event.preventDefault();
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDrag({ kind: "runner", origin, pointerId: event.pointerId, ...pointerPercent(event, rect) });
  };

  const startBallDrag = (event) => {
    if (!interactive || playPhase !== "idle" && playPhase !== "settle") return;
    event.preventDefault();
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDrag({ kind: "ball", pointerId: event.pointerId, ...pointerPercent(event, rect) });
  };

  const moveDrag = (event) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) return;
    setDrag((prev) => ({ ...prev, ...pointerPercent(event, rect) }));
  };

  const finishDrag = (event) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) {
      setDrag(null);
      return;
    }
    const point = pointerPercent(event, rect);
    if (drag.kind === "runner") {
      const destination = closestBase(point);
      if (destination) {
        onRunnerMove?.(drag.origin, destination);
      }
    } else if (drag.kind === "ball") {
      onBallDrop?.(point.x, point.y);
    }
    setDrag(null);
  };

  const runnerStyle = (origin) => {
    if (drag?.kind === "runner" && drag.origin === origin) {
      return { left: `${drag.x}%`, top: `${drag.y}%` };
    }
    const key = origin === "batter" ? "home" : origin;
    return { left: `${POSITIONS[key].x+(key==='third'?-3:3)}%`, top: `${POSITIONS[key].y+3}%` };
  };

  const ballStyle = drag?.kind === "ball"
    ? { left: `${drag.x}%`, top: `${drag.y}%` }
    : { left: `${ball.x ?? 50}%`, top: `${ball.y ?? 86}%` };

  const eventFrom = runnerEvent?.from && POSITIONS[runnerEvent.from] ? POSITIONS[runnerEvent.from] : null;
  const eventTo = runnerEvent?.to && POSITIONS[runnerEvent.to] ? POSITIONS[runnerEvent.to] : null;
  const activeRunnerAnimation = Boolean(runnerEvent?.id && runnerAnimationId === runnerEvent.id);
  const manualRoute = eventFrom && eventTo ? routeVars({ from: runnerEvent.from, to: runnerEvent.to, fullCycle: runnerEvent.fullCycle }) : null;

  const playMoves = Array.isArray(playEvent?.runnerMoves) ? playEvent.runnerMoves : [];
  const playingRunners = playPhase === "runners" || (playPhase === "flight" && playEvent?.kind==='batted' && runnersOnContact(playEvent.type));
  const preparingRunners=Boolean(!playingRunners&&playEvent&&['pitch','contact','flight'].includes(playPhase));
  const activeMoves=playingRunners||preparingRunners;
  const visualBases=activeMoves?{...(preparingRunners?playEvent?.basesBefore||bases:playEvent?.basesAfter||bases)}:bases;
  if(preparingRunners&&!playEvent?.basesBefore){for(const move of playMoves){if(move.to&&move.to!=='home')visualBases[move.to]=false;}for(const move of playMoves){if(move.from&&move.from!=='home')visualBases[move.from]=true;}}
  const hiddenPlayBases = new Set(playingRunners
    ? playMoves.flatMap((move) => [move.from, !move.out && move.to !== "home" ? move.to : null]).filter((base) => ["first", "second", "third"].includes(base))
    : []);

  const homeRunTarget=playEvent?.type==='homerun'?homeRunDestination?.(playEvent):null;
  const playBallPosition = (() => {
    if (!playEvent || ["idle", "settle"].includes(playPhase)) return null;
    if (playEvent.kind === "runner" || playEvent.kind === "log-only") return null;
    if (playPhase === "pitch") return POSITIONS.pitcher;
    if (playPhase === "contact") return POSITIONS.home;
    if(homeRunTarget)return homeRunTarget;
    return { x: playEvent.targetX ?? ball.x ?? 50, y: playEvent.targetY ?? ball.y ?? 30 };
  })();
  const playMotion = ballMotion(playEvent?.type);
  const targetX = Number(homeRunTarget?.x ?? playEvent?.targetX ?? ball.x ?? 50);
  const targetY = Number(homeRunTarget?.y ?? playEvent?.targetY ?? ball.y ?? 30);
  const startPoint = playEvent?.kind==='pickoff'?POSITIONS.pitcher:POSITIONS.home;
  const midX = (50 + targetX) / 2;
  const naturalMidY = (startPoint.y + targetY) / 2;
  const arcLift = playEvent?.kind==='pickoff'?0:playMotion === "homer" ? 42 : playMotion === "popup" ? 46 : playMotion === "fly" ? 35 : playMotion === "triple" ? 27 : playMotion === "double" ? 22 : playMotion === "single" ? 12 : playMotion === "liner" ? 6 : playMotion === "ground" ? -1 : 8;
  const controlPoint = { x: midX, y: Math.max(5, naturalMidY - arcLift) };
  const curveSamples = Array.from({ length: 9 }, (_, i) => curvePoint(startPoint, controlPoint, { x: targetX, y: targetY }, (i + 1) / 10));
  const ballAnimationVars = {
    "--ball-flight-ms":`${fieldTimeline(playEvent||{}).flight}ms`,
    "--ball-start-y":`${startPoint.y}%`,"--ball-target-x": `${targetX}%`, "--ball-target-y": `${targetY}%`,
    ...curveSamples.reduce((vars, point, index) => ({
      ...vars,
      [`--ball-q${index + 1}-x`]: `${point.x}%`,
      [`--ball-q${index + 1}-y`]: `${point.y}%`,
    }), {}),
  };
  const trailPath = playMotion === "ground"
    ? `M 50 ${startPoint.y} Q ${controlPoint.x.toFixed(2)} ${controlPoint.y.toFixed(2)} ${targetX.toFixed(2)} ${targetY.toFixed(2)}`
    : `M 50 ${startPoint.y} Q ${controlPoint.x.toFixed(2)} ${controlPoint.y.toFixed(2)} ${targetX.toFixed(2)} ${targetY.toFixed(2)}`;

  const [cueGlyph, cueLabel] = playCue(playEvent?.type);
  const scoringMoves = playMoves.filter((move) => move.scored).length;
  const markerMove = playMoves.find((move) => move.out) || playMoves[0];
  const markerBase = markerMove?.to && POSITIONS[markerMove.to] ? POSITIONS[markerMove.to] : null;
  const markerPoint = playEvent?.kind === "runner" && markerBase ? markerBase : playEvent?.kind === "pickoff" ? { x: targetX, y: targetY } : { x: targetX, y: targetY };
  const revealHomer=playEvent?.type!=="homerun"||["runners","settle"].includes(playPhase);
  const showPlayOverlay = Boolean(playEvent?.id && playPhase !== "idle");
  const showTrail = Boolean(playEvent?.id && ['flight','runners'].includes(playPhase) && ["batted", "pickoff"].includes(playEvent?.kind));
  const chase=playEvent?.kind==='batted'&&['flight','runners'].includes(playPhase)?playEvent.type==='homerun'?(targetX<38?'LF':targetX>62?'RF':'CF'):nearestFielder(targetX,targetY,playEvent.type,playEvent.fielder):null;
  const flightMs=fieldTimeline(playEvent||{}).flight;
  const cueKind = cueEvent?.kind || "pitch";
  const throwBack=playPhase==='runners'&&playEvent?.kind==='batted'?returnFlight(playEvent):null;
  const toss=breakToss(game);
  const inningBreak=!pregameScene&&game?.status==='Live'&&/^(mid|end)/i.test(game.inningStatus||'')&&['idle','settle'].includes(playPhase);

  const finalScene=!interactive&&game?.status==='Final';
  const pitchingScene=!interactive&&game?.status==='Delay'&&/pitching change/i.test(game.delayReason||'');
  const visitScene=!interactive&&game?.status==='Delay'&&/mound visit/i.test(game.delayReason||'');
  const injuryScene=!interactive&&game?.status==='Delay'&&/injury/i.test(game.delayReason||'');
  const breakScene=!interactive&&!pregameScene&&game?.status==='Live'&&isBreak(game)&&['idle','settle'].includes(playPhase);
  const homerScene=!interactive&&!finalScene&&!breakScene&&playEvent?.type==='homerun'&&['flight','runners','settle'].includes(playPhase);
  const suppressPlayers=finalScene||breakScene;
  const lifeMode=finalScene?'final':pitchingScene?'pitch':breakScene?'break':visitScene?'visit':injuryScene?'injury':homerScene?'homer':'';
  const lifeHome=homeColors||(game?.half==='Bottom'?battingColors:fieldingColors),lifeAway=awayColors||(game?.half==='Bottom'?fieldingColors:battingColors);
  const colorsFor=side=>side==='home'?lifeHome:lifeAway;
  const currentBattingSide=eventBattingSide(null,game);
  const visualBattingSide=game?.status==='Live'&&playEvent&&['pitch','contact','flight','runners','settle'].includes(playPhase)?eventBattingSide(playEvent,game):currentBattingSide;
  const uniformStyle=(side)=>{const colors=colorsFor(side);return {'--uniform':colors?.main||'#ece8db','--uniform-border':colors?.border||colors?.alt||'#465568','--runner-border':colors?.border||colors?.alt||'#465568'};};
  return (
    <div className={`live-field-shell ${ballparkBackdrop?'is-connected-park':''} ${compact ? "is-compact" : ""} ${interactive ? "is-interactive" : "is-broadcast"} ${hasParkGeometry ? "has-park-geometry" : ""} ${playEvent?.type?`play-${playEvent.type}`:''}`} style={fieldVars}>
      <div className="live-field-header">
        <div>
          <span className="live-field-kicker">{ballparkBackdrop?"NMLB GAMECAST · LIVE BALLPARK":"NMLB GAMECAST · LIVE FIELD"}</span>
          <strong>{interactive ? "GameCast operator field" : "Animated broadcast view"}</strong>
          {park?.name && <small className="live-field-venue">{park.name}</small>}
        </div>
        <div className="live-field-status">
          <span>{game?.half || "Top"} {game?.inning || 1}</span>{game?.status==='Delay'&&<b>{game.delayReason||'PLAY PAUSED'}</b>}
          {ball?.visible && <b className={`field-result-badge result-${String(ball.result || "HIT").toLowerCase()}`}>{ball.result || "HIT"}</b>}
        </div>
      </div>

      {interactive && (
        <>
          <div className="field-result-toolbar">
            {BALL_RESULTS.map(([value, label]) => (
              <button
                type="button"
                key={value}
                className={(ball.result || "HIT") === value ? "active" : ""}
                onClick={() => onBallResult?.(value)}
              >
                {label}
              </button>
            ))}
            <button type="button" className="field-clear-ball" onClick={onClearBall}>Clear Ball</button>
          </div>
          <div className="field-runner-tools">
            <div className="field-runner-primary-actions">
              <button type="button" className="advance-all-button" onClick={onAdvanceAll}>Plan runners +1</button>
              {bases.first && !bases.second && (
                <button type="button" className="steal-runner-button" onClick={() => onRunnerSteal?.("first", "second")}>Steal 2B</button>
              )}
              {bases.second && !bases.third && (
                <button type="button" className="steal-runner-button" onClick={() => onRunnerSteal?.("second", "third")}>Steal 3B</button>
              )}
              {bases.third && (
                <button type="button" className="steal-runner-button steal-home-button" onClick={() => onRunnerSteal?.("third", "home")}>Steal Home</button>
              )}
            </div>
            <span className="field-runner-help">Drag runners to plan advances; they stay put until Start Play. The play result moves the batter. Steals execute immediately.</span>
            <div className="field-remove-runner-group">
              {["first", "second", "third"].filter((base) => bases[base]).map((base) => (
                <button type="button" key={base} className="remove-runner-button" onClick={() => onRunnerRemove?.(base)}>
                  Plan out · {POSITIONS[base].label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {ballparkBackdrop&&<div className="park-camera-tools"><b>Ballpark camera</b><button type="button" onClick={()=>changeZoom(Math.max(1,cameraZoom-.5))}>−</button><label><input aria-label="Camera zoom" type="range" min="1" max="4" step=".5" value={cameraZoom} onChange={e=>changeZoom(Number(e.target.value))}/>{cameraZoom.toFixed(1)}×</label><button type="button" onClick={()=>changeZoom(Math.min(4,cameraZoom+.5))}>+</button><button type="button" onClick={()=>{changeZoom(1);setCameraMessage('')}}>Full park</button>{commissionerLocator&&<button type="button" onClick={findNicky}>Find Nicky</button>}<small>{cameraZoom>1?'Scroll horizontally or vertically to explore. ':''}{cameraMessage}</small></div>}
      <div ref={cameraRef} className={ballparkBackdrop?'park-camera-viewport':''} data-zoom={cameraZoom} data-locate={locateNicky&&commissionerLocator} style={ballparkBackdrop?{aspectRatio:sceneStyle['--park-aspect'],overflow:cameraZoom>1?'auto':'hidden'}:{display:'contents'}}>
      <div className={ballparkBackdrop?'connected-park-stage':'field-only-stage'} style={ballparkBackdrop?{...sceneStyle,width:`${100*cameraZoom}%`,minWidth:0}:undefined}>
        {ballparkBackdrop&&<div className="connected-park-backdrop">{ballparkBackdrop}</div>}
      <div
        ref={fieldRef}
        className={`live-field play-phase-${playPhase} ${crowdHeat>=75?"crowd-electric":""}`}
        onPointerMove={moveDrag}
        onPointerUp={finishDrag}
        onPointerCancel={() => setDrag(null)}
      >
        {hasParkGeometry && !ballparkBackdrop && (
          <svg className="field-park-geometry" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <defs><pattern id={`v77-mow-${interactive?'operator':'broadcast'}`} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(27)"><rect width="12" height="12" fill="#17653a"/><rect width="6" height="12" fill="#ffffff" opacity=".035"/></pattern></defs><polygon className="field-park-turf" points={parkPoints} style={{fill:`url(#v77-mow-${interactive?'operator':'broadcast'})`}} />
            <polygon className="field-park-warning" points={parkPoints} />
            <polygon className="field-park-wall" points={parkPoints} />{[POSITIONS.third,POSITIONS.first].map((base,i)=>{const end=foulLineEnd(parkPoints,POSITIONS.home,base);return <line key={i} x1={POSITIONS.home.x} y1={POSITIONS.home.y} x2={end.x} y2={end.y} stroke="#f4ead5" strokeWidth=".35"/>})}
          </svg>
        )}
        {!interactive&&!ballparkBackdrop&&<FieldCrew game={game||{}} inningBreak={inningBreak}/>}<div className="field-warning-track" />
        <div className="field-outfield-arc" />
        <div className="field-infield-dirt" />
        <div className="field-grass-diamond" />
        {!hasParkGeometry&&<><div className="field-foul-line field-foul-left" /><div className="field-foul-line field-foul-right" /></>}
        <div className="field-mound">P</div>{!interactive&&park?.team?.abbr&&<div className="v77-field-mark" aria-hidden="true">{park.team.abbr}</div>}

        <div className="lb-field-brand" aria-hidden="true">NMLB · GAMECAST</div>{crowdFull>0&&<div className="net72-crowd" aria-label={`Simulated crowd: ${crowdFull}% full`}><span>◉ {crowdHeat>=75?"ELECTRIC":"CROWD"}</span><i style={{width:`${Math.min(100,Math.max(0,crowdFull))}%`}}/></div>}
        {!pregameScene&&!suppressPlayers&&fielderPositions().filter(spot=>!pitchingScene||spot.id!=='P').map(spot=>{const moving=chase===spot.id;const receiver=throwBack&&spot.id===throwBack.receiver;const p=receiver?throwBack.to:spot.id==='C'?(moving?{x:targetX,y:targetY}:{x:spot.x,y:spot.y}):legalFielderPoint(moving?targetX:spot.x,moving?targetY:spot.y,parkPoints);return <div key={spot.id} className={`lb-fielder ${moving?'is-pursuing':''} ${receiver?'v771-glove':''} ${moving&&playPhase==='runners'&&playEvent?.highlight?/Diving|Sliding/.test(playEvent.highlight)?'v771-dive':/Robbed|Wall/.test(playEvent.highlight)?'v771-leap':'v771-glove':''} ${playPhase==='idle'&&game?.status!=='Delay'?'v771-idle-player':''}`} style={{...uniformStyle(visualBattingSide==='home'?'away':'home'),left:`${p.x}%`,top:`${p.y}%`,'--pursuit-ms':`${Math.max(450,flightMs-100)}ms`,'--idle-delay':`${spot.x*.07}s`}} aria-hidden="true"><PlayerGlyph/><span>{spot.id}</span></div>})}

        {!interactive&&ballparkBackdrop&&<>{['home','away'].map(side=>{const gate=dugout(side,parkPoints);return <div key={side} aria-hidden="true" style={{position:'absolute',left:`${gate.x}%`,top:`${gate.y}%`,transform:`translate(-50%,-50%) rotate(${gate.angle}deg)`,boxSizing:'border-box',width:'6%',height:'4%',border:'1px solid #a9b0ad',background:'#253340',borderTop:`3px solid ${(side==='home'?lifeHome:lifeAway)?.main||'#8b9ba1'}`,borderRadius:3,zIndex:2,textAlign:'center',fontSize:'clamp(5px,.55vw,8px)',fontWeight:800,color:'#faf1db',lineHeight:'1.1',whiteSpace:'nowrap',pointerEvents:'none'}}>{side==='home'?'HOME':'VISITORS'}</div>})}</>}
        {lifeMode&&<FieldLifeScene key={`${lifeMode}:${game?.ballparkSessionId||game?.id||matchupKey}`} game={game} mode={lifeMode} homeColors={lifeHome} awayColors={lifeAway} playEvent={playEvent} playPhase={playPhase} parkPoints={parkPoints}/>}
        {pregameScene&&<div className="bp76-pregame-scene" aria-label={pregameScene}>{!ballparkBackdrop&&<b>{pregameScene}</b>}{(pregameScene==='AUTOGRAPH SESSION'?[[32,79],[38,84],[65,79],[70,82]]:pregameScene==='FIELD PREPARATION'?[[39,69],[61,69],[50,53]]:['GATES OPEN','GATES CLOSED'].includes(pregameScene)?[]:[[50,70],[53,84],[35,44],[65,44],[50,32]]).map(([x,y],i)=><div key={i} className="bp76-pregame-person" style={{left:`${x}%`,top:`${y}%`,'--delay':`${i*.35}s`,'--uniform':pregameScene==='FIELD PREPARATION'?'#d0a54c':fieldingColors?.main,'--uniform-border':fieldingColors?.border||'#172130'}}><PlayerGlyph runner/>{pregameScene==='AUTOGRAPH SESSION'&&<span>✎</span>}{pregameScene==='FIELD PREPARATION'&&<span>▰</span>}</div>)}</div>}
        {interactive&&!playingRunners&&Object.keys(plannedRunners).length>0&&<svg className="v771-run-plan" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{Object.entries(plannedRunners).map(([origin,destination])=>{const target=destination==='out'?({first:'second',second:'third',third:'home'}[origin]):destination;const points=runnerRoute(origin==='batter'?'home':origin,target);return points.length>1?<g key={origin}><polyline points={points.map(p=>`${p.x},${p.y}`).join(' ')} fill="none" stroke="#ffe09a" strokeWidth=".8" strokeDasharray="2 2"/><circle cx={POSITIONS[target].x} cy={POSITIONS[target].y} r="3" fill="none" stroke="#ffe09a" strokeWidth=".7"/></g>:null;})}</svg>}
        {inningBreak&&!interactive&&<>{!ballparkBackdrop&&toss&&Date.now()>=toss.at&&Date.now()-toss.at<5000&&<div key={toss.id} className="v771-souvenir-toss" aria-label="Player tosses a souvenir baseball into the stands"/>}<div className="v771-groundkeeper" aria-hidden="true" style={{'--uniform':'#d0a54c','--uniform-border':'#465568'}}><PlayerGlyph runner/><span>▰</span></div></>}
        {!suppressPlayers&&showTrail && (
          <svg className="field-play-trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d={trailPath} />
            <circle cx={targetX} cy={targetY} r="1.35" />
          </svg>
        )}

        {Object.entries(POSITIONS).filter(([key]) => key !== "pitcher").map(([key, pos]) => (
          <button
            type="button"
            key={key}
            className={`field-base field-base-${key} ${key !== "home" && visualBases[key] ? "occupied" : ""}`}
            style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
            onClick={() => interactive && key !== "home" && onToggleBase?.(key)}
            title={interactive && key !== "home" ? `Click to toggle ${pos.label}` : pos.label}
          >
            <span>{pos.label}</span>
          </button>
        ))}

        {!suppressPlayers&&!playingRunners && (
          <div
            className={`field-runner field-batter ${!drag&&playPhase==='idle'?'v771-batter-ready':''} ${drag?.kind === "runner" && drag.origin === "batter" ? "dragging" : ""}`}
            style={{...runnerStyle("batter"),...uniformStyle(visualBattingSide)}}
            onPointerDown={(event) => startRunnerDrag("batter", event)}
            title="Drag batter to a base"
          >
            <PlayerGlyph runner/><span className="lb-runner-label">B</span>
          </div>
        )}

        {!suppressPlayers&&["first", "second", "third"].map((base) => visualBases[base] && !hiddenPlayBases.has(base) && !(activeRunnerAnimation && runnerEvent?.to === base) && (
          <div
            key={base}
            className={`field-runner ${!drag&&playPhase==='idle'?'v771-runner-lead':''} ${drag?.kind === "runner" && drag.origin === base ? "dragging" : ""}`}
            style={{...runnerStyle(base),...uniformStyle(visualBattingSide)}}
            onPointerDown={(event) => startRunnerDrag(base, event)}
            title={interactive ? `Drag runner from ${POSITIONS[base].label}` : `Runner on ${POSITIONS[base].label}`}
          >
            <PlayerGlyph runner/><span className="lb-runner-label">R</span>
          </div>
        ))}

        {!suppressPlayers&&runnerEvent && manualRoute?.route.length > 0 && activeRunnerAnimation && (
          <div
            key={runnerEvent.id}
            className={`field-runner-ghost ${manualRoute.className} ${runnerEvent.scored ? "scored" : ""}`}
            style={{...manualRoute.style,...uniformStyle(eventBattingSide(runnerEvent,game)),"--runner-duration":`${runnerDuration(runnerEvent)}ms`}}
          >
            <PlayerGlyph runner/><span className="lb-runner-label">R</span>
          </div>
        )}

        {!suppressPlayers&&playingRunners && playMoves.map((move, index) => {
          const routed = routeVars(move);
          if (!routed.route.length) return null;
          return (
            <div
              key={`${playEvent.id}-${index}`}
              className={`field-runner-ghost field-play-runner ${routed.className} ${move.scored ? "scored" : ""} ${move.out ? "runner-out" : ""}`}
              style={{ ...routed.style, ...uniformStyle(eventBattingSide(playEvent,game)), "--runner-delay": `${index * 65}ms`,"--runner-duration":`${runnerDuration(move)}ms` }}
            >
              <PlayerGlyph runner/><span className="lb-runner-label">{move.batter ? "B" : "R"}</span>
            </div>
          );
        })}

        {!suppressPlayers&&throwBack&&<div key={`throw-${playEvent.id}`} className="v771-return-ball" style={{'--throw-x':`${throwBack.from.x}%`,'--throw-y':`${throwBack.from.y}%`,'--return-x':`${throwBack.to.x}%`,'--return-y':`${throwBack.to.y}%`,'--throw-via-x':`${throwBack.via.x}%`,'--throw-via-y':`${throwBack.via.y}%`,'--throw-ms':`${throwBack.duration}ms`}}><i className="lb-baseball"/></div>}
        {!suppressPlayers&&playBallPosition && !throwBack && (
          <div
            key={`play-ball-${playEvent?.id}`}
            className={`field-play-ball phase-${playPhase} motion-${playEvent?.kind==='pickoff'?'pickoff':playMotion}`}
            style={{ left: `${playBallPosition.x}%`, top: `${playBallPosition.y}%`, ...ballAnimationVars }}
          >
            <i className="lb-baseball"/>
          </div>
        )}

        {!suppressPlayers&&showPlayOverlay && (
          <>
            <div key={`ribbon-${playEvent.id}`} className={`field-play-ribbon ribbon-${String(playEvent.type || "play")}`}>
              <span>{revealHomer?cueGlyph:"⚾"}</span><strong>{!revealHomer?"DEEP FLY BALL":playEvent.highlight?`${cueLabel} · ${playEvent.highlight.toUpperCase()}`:cueLabel}</strong>
            </div>
            {revealHomer&&!["single","double","triple","flyout","groundout","lineout","popup","fielderschoice","doubleplay","strikeout","calledstrikeout","caughtstealing","pickoff1","pickoff2","pickoff3","sacfly"].includes(playEvent.type) && (
              <div
                key={`marker-${playEvent.id}`}
                className={`field-play-marker marker-${String(playEvent.type || "play")}`}
                style={{ left: `${markerPoint.x}%`, top: `${markerPoint.y}%` }}
              >
                {cueGlyph}
              </div>
            )}
            {revealHomer&&scoringMoves > 0 && (
              <div key={`run-${playEvent.id}`} className="field-run-cue">{scoringMoves === 1 ? "RUN SCORES" : `${scoringMoves} RUNS SCORE`}</div>
            )}
            {revealHomer&&playEvent.type === "homerun" && (
              <div key={`hr-${playEvent.id}`} className="field-hr-burst" aria-hidden="true">
                {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ "--burst-i": i }} />)}
              </div>
            )}
          </>
        )}

        {!suppressPlayers&&cueEvent?.id && cueVisibleId === cueEvent.id && (
          <div key={`cue-${cueEvent.id}`} className={`field-pitch-cue cue-${cueKind}`}>{cueEvent.text}</div>
        )}

        <div
          className={`field-ball ${interactive ? "draggable" : ""} ${drag?.kind === "ball" ? "dragging" : ""} ${!suppressPlayers&&(ball?.visible || interactive) ? "visible" : ""} ${playBallPosition ? "is-playing" : ""}`}
          style={ballStyle}
          onPointerDown={startBallDrag}
          title={interactive ? "Drag the ball to the play destination" : ball?.result || "Ball"}
        >
          <i className="lb-baseball"/>
          {!suppressPlayers&&ball?.visible && <span>{ball.result || "HIT"}</span>}
        </div>
      </div>

      </div>
      </div>
      {ballparkBackdrop&&<div data-fan-inspection="true"/>}
      <div className="live-field-footer">
        {interactive ? (
          <><span>Drag the ball and plan runners, then use Start Play beside the field.</span><span>The ball resets automatically after 7 seconds.</span></>
        ) : (
          <><span>{game?.latestPlay || "Waiting for the next recorded play."}</span><span>{playPhase !== "idle" && playPhase !== "settle" ? "Illustrated play in motion" : ball?.visible ? `${ball.result || "HIT"} location` : "Ready"}</span></>
        )}
      </div>
    </div>
  );
}
