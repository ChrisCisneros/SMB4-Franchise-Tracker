import {isLegacyDay,LEGACY_COLORS,promotionForLegacyDay} from './legacyDay.js';
const clean=(s='')=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const hash=(s='')=>[...String(s)].reduce((n,c)=>((n*33)^c.charCodeAt(0))>>>0,5381);

const NIGHT_PALETTES={
  spectacle:['#8b5cf6','#ec4899','#22d3ee'], giveaway:['#2563eb','#7c3aed','#f59e0b'], rivalry:['#dc2626','#f97316','#facc15'],
  heritage:['#92400e','#d97706','#f5deb3'], community:['#0f766e','#2563eb','#22c55e'], family:['#2563eb','#f59e0b','#ec4899'], food:['#ea580c','#eab308','#dc2626']
};
const NIGHT_OVERRIDES={
  fireworks:['#172554','#7c3aed','#f43f5e'], 'opening-day':['#b91c1c','#f8fafc','#1d4ed8'], 'all-star':['#1d4ed8','#f8fafc','#dc2626'],
  dog:['#78350f','#f59e0b','#14b8a6'], hawaiian:['#0f766e','#f97316','#ec4899'], neon:['#111827','#22d3ee','#f0abfc'],
  '80s':['#4c1d95','#ec4899','#22d3ee'], '90s':['#1e3a8a','#facc15','#a855f7'], 'video-game':['#172554','#22c55e','#a78bfa'],
  'champ-anniversary':['#422006','#f59e0b','#fde68a'], 'ring-night':['#3f2a00','#fbbf24','#e2e8f0'], 'mini-trophy':['#422006','#d97706','#fde68a'], bobblehead:['#493721','#af8041','#ffe3b3'], cap:['#18334c','#3f7bb2','#c6e4ff'], jersey:['#493026','#b65a2d','#ffe1ad'], cards:['#234456','#287d94','#a3e0ed'], 'fan-appreciation':['#264a40','#367c68','#a9efd4'], throwback:['#544637','#876a48','#f1d5a7'], 'rally-towel':['#3e205d','#985bc0','#f0d8ff'],
  'city-night':['#0f172a','#2563eb','#f97316'], 'first-responders':['#7f1d1d','#1d4ed8','#f8fafc'], military:['#14532d','#1e3a8a','#f8fafc'],
  healthcare:['#0f766e','#38bdf8','#f8fafc'], charity:['#1e3a8a','#ec4899','#f8fafc'], 'season-finale':['#111827','#f59e0b','#ef4444']
};

function nightPalette(theme={}){
  const id=String(theme?.promo?.id||theme?.id||'regular').replace(/^night-/,'');
  const base=NIGHT_OVERRIDES[id]||NIGHT_PALETTES[theme?.subtype]||['#1d4ed8','#7c3aed','#ec4899'];
  if(NIGHT_OVERRIDES[id])return base;
  // Rotate generic category colors by ID so two community/giveaway nights still do not look identical.
  const shift=(hash(id)%29)-14;
  const bump=(hex,amount)=>{
    const n=parseInt(hex.slice(1),16);
    const r=Math.max(0,Math.min(255,(n>>16)+amount));
    const g=Math.max(0,Math.min(255,((n>>8)&255)+Math.round(amount*.65)));
    const b=Math.max(0,Math.min(255,(n&255)-Math.round(amount*.35)));
    return `#${((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1)}`;
  };
  return [bump(base[0],shift),bump(base[1],-Math.round(shift*.55)),base[2]];
}


export function resolveBroadcastTheme({data={},teams=[],currentGame={},rivalry=null,promo=null,ceremonies=[],gameNumber=0}={}){
  if(data.presentationOffseason)return {id:'offseason',kind:'offseason',priority:0,label:'OFFSEASON',detail:'The next chapter',icon:'⚾'};
  const away=teams.find(t=>t.id===currentGame?.awayTeamId)||null;
  const home=teams.find(t=>t.id===currentGame?.homeTeamId)||null;
  const activeCeremony=(ceremonies||[]).find(c=>c&&c.status!=='completed'&&c.status!=='cancelled'&&c.status!=='closed')||null;
  const playoff=currentGame?.gameType==='playoff';
  const championship=playoff&&['finals','worldSeries'].includes(currentGame?.playoffSeriesId);
  const interleague=Boolean(away&&home&&away.league&&home.league&&away.league!==home.league);
  const rivalryMode=Boolean(rivalry&&((rivalry.heat||0)>=35||(rivalry.playoffs||0)>=2));
  const n=Number(gameNumber||currentGame?.seasonGameNumber||0);

  // Precedence is intentional: ceremonies > special nights > postseason > season events > rivalry > featured > interleague > regular.
  if(activeCeremony){
    return {id:`ceremony-${clean(activeCeremony.type||'special')}`,kind:'ceremony',priority:100,label:'CEREMONY BROADCAST',detail:activeCeremony.title||'League ceremony',icon:'✨',ceremony:activeCeremony};
  }
  if(isLegacyDay(data,currentGame,teams,promo,currentGame.ballparkPlan||{},n)){
    const giveaway=promo?.giveaway||promo?.displayName||promo?.name;
    return {id:'legacy-day',kind:'season-event',priority:95,label:'LEGACY DAY BROADCAST',detail:giveaway?`Purple & gold · ${giveaway}`:'Celebrating the history of the NMLB',icon:'◆',secondaryPromo:promo};
  }
  promo=promotionForLegacyDay(promo,false);
  if(promo){
    const id=clean(promo.id||promo.name||promo.type||'special-night');
    const label=String(promo.displayName||promo.name||'Special Night').toUpperCase();
    return {id:`night-${id}`,kind:'special-night',subtype:clean(promo.type||'event'),priority:90,label,detail:promo.giveaway||promo.name||'Special ballpark presentation',icon:promo.icon||'🎟️',promo};
  }
  if(championship)return {id:'championship',kind:'postseason',priority:80,label:'WORLD SERIES',detail:'The final stage',icon:'🏆'};
  if(playoff)return {id:'postseason',kind:'postseason',priority:75,label:'NMLB CLASSIC',detail:'The road to glory',icon:'🔥'};
  if(n===1)return {id:'opening',kind:'season-event',priority:85,label:'OPENING DAY BROADCAST',detail:'A new season begins',icon:'⚾'};
  if(n===20)return {id:'allstar',kind:'season-event',priority:85,label:'ALL-STAR BREAK',detail:'Midseason celebration',icon:'⭐'};
  if(rivalryMode)return {id:'rivalry',kind:'rivalry',priority:55,label:'RIVALRY NIGHT',detail:`${Math.round(rivalry?.heat||0)} heat · ${rivalry?.games||0} meetings`,icon:'🔥'};
  if(currentGame?.featuredGame||currentGame?.broadcastPackage==='game-of-week'||(away&&home&&Number(away.wins||0)+Number(home.wins||0)>=32&&Math.abs(Number(away.wins||0)-Number(home.wins||0))<=3))return {id:'game-of-week',kind:'featured',priority:50,label:'GAME OF THE WEEK',detail:'Primetime baseball',icon:'⚾'};
  if(interleague)return {id:'interleague',kind:'interleague',priority:40,label:'INTERLEAGUE SHOWCASE',detail:`${away.league} vs ${home.league}`,icon:'⚔️',awayLeague:away.league,homeLeague:home.league};
  return {id:'regular',kind:'regular',priority:10,label:'REGULAR SEASON',detail:data.activeSeasonName||'League broadcast',icon:'⚾'};
}

export function broadcastThemeClasses(theme={}){
  const pattern=hash(theme?.promo?.id||theme?.id||theme?.kind||'regular')%6;
  return [`dashboard-theme-${theme.kind||'regular'}`,`dashboard-theme-${theme.id||'regular'}`,theme.subtype?`dashboard-theme-type-${theme.subtype}`:'',`dashboard-theme-pattern-${pattern}`].filter(Boolean).join(' ');
}

export function broadcastThemeStyle(theme={}){
  const packages={regular:['#35205c','#6c4ca0','#d7c3ff'],offseason:['#685384','#967eb8','#f0e6ff'],rivalry:['#461a24','#a72d3f','#ff9a93'],'game-of-week':['#193d60','#366e9d','#b7dcff'],allstar:['#20564d','#32877c','#a6f1d9'],opening:['#35205c','#6c4ca0','#e6cf8b'],postseason:['#222228','#6d5428','#ebc978'],championship:['#302113','#a77926','#ffe0a0'],interleague:['#213b68','#5a4d86','#d1e7ff']};
  const [a,b,c]=theme.id==='legacy-day'?LEGACY_COLORS:theme.kind==='special-night'?nightPalette(theme):(packages[theme.id]||(theme.kind==='ceremony'?['#3d2c18','#a37c2d','#f5d695']:nightPalette(theme)));
  return {
    '--theme-night-a':a,
    '--theme-night-b':b,
    '--theme-night-c':c,
    '--theme-panel-rgb':'7 13 25',
  };
}

