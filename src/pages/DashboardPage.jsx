import {NMLB_BRAND} from '../config/nmlbBrand';
import {gameClockSummary} from '../utils/ballparkDay';
import VisualBoundary from '../components/VisualBoundary';
import OffDayPark from '../components/OffDayPark';
import {seasonWatches} from "../utils/seasonRecords";
import {stadiumSky} from '../utils/crowdExperience';
import {getCurrentGameNight} from '../utils/gameNightUtils';
import BallparkLive from '../components/BallparkLive';
import {buildOperationsPlan,liveOperations} from '../utils/leagueOperations';
import React, { useEffect, useMemo, useState } from "react";
import { BaseDiamond } from "../components/GameWidgets";
import LiveField from "../components/LiveField";
import { getVisibleInnings, renderInningCell } from "../utils/gameDisplay";
import { gamesBack, pct, wildCardGamesBack, getPlayoffMarker, isDivisionEliminated } from "../utils/standingsUtils";
import { WILD_CARD_TEAMS_PER_LEAGUE } from "../config/constants";
import { buildPowerRankings } from "../utils/universeUtils";
import { buildNewsFeed } from "../utils/newsUtils";
import { buildDashboardAlerts, buildGameRecords } from "../utils/historyUtils";
import { buildLeagueRecords } from "../utils/recordsUtils";
import { buildNoHitWatch, buildV4TeamMetrics, buildWinProbability, buildGamesThatMatter } from "../utils/v4Utils";
import { buildHeadToHead } from "../utils/historyUtils";
import { buildFanUniverse, buildFanPoll, buildMerch, buildSocialChatter, getSeasonPulse } from "../utils/fandomUtils";
import { buildLivingFeed } from "../utils/livingWorldUtils";
import { buildGameDaySocial } from "../utils/gameDaySocialUtils";
import GameDaySocial from "../components/GameDaySocial";
import { getTeamColorsByAbbr } from "../config/teamColors";
import { buildWorldState } from "../utils/cultureUtils";
import { buildSeasonCalendar, flattenCalendarGames, calendarGameMeta, currentLeagueDay, currentSeasonDay, canAdvanceLeagueDay, nextLeagueDayIndex, scheduleEntryLabel } from "../utils/seasonCalendarUtils";
import { ceremonyForGame, buildCeremonyScript } from "../utils/ceremonyUtils";
import ChampionshipCeremony from "../components/ChampionshipCeremony";
import { buildAroundLeagueTonight,  buildFansTalkingAbout, buildHotColdBoard, buildTicketForecast, buildWeeklyMediaRoundup } from "../utils/mediaMemoryUtils";
import { buildLeagueMainCharacter, buildMediaOutlets, buildOffDayWorld, buildPredictionReceipts, buildTopicLifecycles } from "../utils/lifeSystemsUtils";
import { buildBallparkLife, buildHistoricGameAlerts, buildRevengeWatch, buildAttendanceForecast, buildBallparkProfile, buildGameConditions } from "../utils/ballparkLifeUtils";
import { broadcastThemeClasses, broadcastThemeStyle, resolveBroadcastTheme } from "../utils/broadcastThemeUtils";
import LivingLeagueHome from "../components/LivingLeagueHome";
import MerchProductArt from "../components/MerchProductArt";
import NMLBUniverseHub from "../components/NMLBUniverseHub";
import { buildNMLBCulture } from "../utils/nmlbCultureUtils";
import { buildNMLBPostseasonTakeover } from "../utils/nmlbUniverseUtils";
import { buildPostseasonChatter, isNmlbPostseason } from "../utils/nmlbPostseasonLifeUtils";
import { buildPostseasonNightlyShow, buildPostseasonMythology, buildPostseasonMemoryCards, buildPostseasonSeriesMemory } from "../utils/postseasonMemoryUtils";
import { buildStretchRunBoard, postseasonGamePressure } from "../utils/finalWeeksUtils";
import { buildFinalWeekCommand, buildLeaguePulse65, buildPostseasonReadiness, buildWeeklyRituals65 } from "../utils/v65LifeUtils";
import { buildPostseasonPush } from "../utils/postseasonPushUtils";
import NMLBClassicPreflight from "../components/NMLBClassicPreflight";

function MiniPill({ children, tone="" }) { return <span className={`v3-mini-pill ${tone}`}>{children}</span>; }
function TeamMark({ team, colors = { main:"#0f172a", alt:"#1e293b", border:"#334155", text:"#ffffff", gradient:false } }) {
  if (!team) return <div className="v3-team-mark v3-team-mark-empty">—</div>;
  return <div className="v3-team-mark" style={{background:colors?.gradient?`linear-gradient(135deg,${colors.main},${colors.alt})`:colors?.main,borderColor:colors?.border,color:colors?.text}}>{team.abbr}</div>;
}

export default function DashboardPage({ ctx }) {
  const {
    awayColors, awayTeam, battingBaseColors, bestRecordTeam, bestRunDiff, bigMomentBanner,
    currentGame, dashboardScoreboardAwayTeam, dashboardScoreboardGame, dashboardScoreboardHomeTeam,
    favoriteDivisionChaser, favoriteDivisionLeader, favoriteDivisionRank, favoriteGamesLeft,
    favoriteMarker, favoriteTeam, gameTeamRecordLabel, homeColors, homeTeam, isPlayoffLiveGame,
    isWorldSeriesGame, lastFinalAwayTeam, lastFinalGame, lastFinalHomeTeam, liveLeaderClass,
    liveTeamRecordLabel, playoffBroadcastVars, playoffGameTitle, playoffPicture, playoffSeedForTeam,
    scoreFlashSide, teams, tightestDivisionRace, worstRecordTeam, data, setPage, setData, syncLeagueExtrasToFirebase, controlsUnlocked
  } = ctx;

  const [dashboardClock,setDashboardClock]=useState(Date.now());
  const [merchSlide,setMerchSlide]=useState(0);
  const [tickerSlide,setTickerSlide]=useState(0);
  const [activeCeremony,setActiveCeremony]=useState(null);
  const [dashboardTab,setDashboardTab]=useState('home');
  const [ballparkView,setBallparkView]=useState(()=>{try{return localStorage.getItem('nmlb76-view')||'balanced'}catch{return 'balanced'}});
  useEffect(()=>{try{localStorage.setItem('nmlb76-view',ballparkView)}catch{}},[ballparkView]);
  useEffect(()=>{const t=setInterval(()=>setDashboardClock(Date.now()),7000);return()=>clearInterval(t)},[]);
  useEffect(()=>{const t=setInterval(()=>setMerchSlide(x=>x+1),22000);return()=>clearInterval(t)},[]);
  useEffect(()=>{const t=setInterval(()=>setTickerSlide(x=>x+1),9000);return()=>clearInterval(t)},[]);
  const activeSeason = data.activeSeasonName || "Season 4";
  const isPostseason = !ctx.offseason && isNmlbPostseason(data);
  const nmlbCulture = useMemo(()=>buildNMLBCulture(data,teams,playoffPicture||[]),[data,teams,playoffPicture]);
  const postseasonTakeover = useMemo(()=>buildNMLBPostseasonTakeover(data,teams,playoffPicture||[]),[data,teams,playoffPicture]);
  const postseasonTonight = useMemo(()=>buildPostseasonNightlyShow(data,teams),[data.games,data.activeSeasonName,teams]);
  const postseasonMythology = useMemo(()=>buildPostseasonMythology(data,teams),[data.games,data.activeSeasonName,teams]);
  const postseasonMemories = useMemo(()=>buildPostseasonMemoryCards(data,teams),[data.games,data.activeSeasonName,teams]);
  const postseasonSeriesMemory = useMemo(()=>buildPostseasonSeriesMemory(data,teams),[data.games,data.playoffBracket,data.activeSeasonName,teams]);
  const stretchRun = useMemo(()=>buildStretchRunBoard({...data,currentGame},teams,playoffPicture||[]),[data,teams,playoffPicture,currentGame]);
  const v65Command = useMemo(()=>buildFinalWeekCommand(data,teams,playoffPicture||[]),[data,teams,playoffPicture]);
  const v65Pulse = useMemo(()=>buildLeaguePulse65(data,teams,playoffPicture||[]),[data,teams,playoffPicture]);
  const v65Ready = useMemo(()=>buildPostseasonReadiness(data,teams,playoffPicture||[]).slice(0,5),[data,teams,playoffPicture]);
  const v65Rituals = useMemo(()=>buildWeeklyRituals65(data,teams,playoffPicture||[]),[data,teams,playoffPicture]);
  const postseasonPush = useMemo(()=>buildPostseasonPush(data,teams),[data,teams]);
  const playoffPressure = useMemo(()=>postseasonGamePressure(currentGame,postseasonSeriesMemory),[currentGame,postseasonSeriesMemory]);
  const divisionEliminated = useMemo(() => (playoffPicture || []).flatMap((picture) => (picture.leagueTeams || []).filter((team) => isDivisionEliminated(team, picture)).map((team) => ({ team, picture }))), [playoffPicture]);
  const ticketForecast = useMemo(()=>buildTicketForecast(data,teams,playoffPicture),[data,teams,playoffPicture]);
  const hotCold = useMemo(()=>buildHotColdBoard(teams),[teams]);
  const tonightBoard = useMemo(()=>buildAroundLeagueTonight(data,teams,playoffPicture),[data,teams,playoffPicture]);
  const talkingAbout = useMemo(()=>buildFansTalkingAbout(data,teams,playoffPicture),[data,teams,playoffPicture,dashboardClock]);
  const weeklyRoundup = useMemo(()=>buildWeeklyMediaRoundup(data,teams,playoffPicture),[data,teams,playoffPicture]);
  const lifeMainCharacter = useMemo(()=>buildLeagueMainCharacter(data,teams,playoffPicture),[data,teams,playoffPicture,dashboardClock]);
  const lifeTopics = useMemo(()=>buildTopicLifecycles(data,teams,playoffPicture),[data,teams,playoffPicture,dashboardClock]);
  const lifeReceipts = useMemo(()=>buildPredictionReceipts(data,teams),[data,teams]);
  const lifeOutlets = useMemo(()=>buildMediaOutlets(data,teams,playoffPicture),[data,teams,playoffPicture]);
  const offDayWorld = useMemo(()=>buildOffDayWorld(data,teams,playoffPicture),[data,teams,playoffPicture,dashboardClock]);
  const ballparkLife = useMemo(()=>buildBallparkLife(data,teams,playoffPicture,dashboardClock),[data,teams,playoffPicture,dashboardClock]);
  const historicAlerts = useMemo(()=>buildHistoricGameAlerts(data,teams),[data,teams]);
  const revengeWatch = useMemo(()=>buildRevengeWatch(data,teams),[data,teams]);
  const v4Metrics = useMemo(()=>buildV4TeamMetrics(data,teams,playoffPicture),[data,teams,playoffPicture]);
  const fanUniverse = useMemo(()=>buildFanUniverse(data,teams,playoffPicture),[data,teams,playoffPicture]);
  const fanPoll = useMemo(()=>buildFanPoll(data,teams,playoffPicture,dashboardClock),[data,teams,playoffPicture,dashboardClock]);

  const livingFeed = useMemo(()=>buildLivingFeed(data,teams,playoffPicture,dashboardClock,favoriteTeam?.id).slice(0,3),[data,teams,playoffPicture,dashboardClock,favoriteTeam?.id]);
  const gameDaySocial = useMemo(()=>buildGameDaySocial(data,teams,playoffPicture,dashboardClock),[data,teams,playoffPicture,dashboardClock]);
  const fanChatter=gameDaySocial.posts||[];
  const seasonPulse = useMemo(()=>getSeasonPulse(data,teams),[data,teams]);
  const worldState = useMemo(()=>buildWorldState(data,teams,playoffPicture,dashboardClock),[data,teams,playoffPicture,dashboardClock]);
  const seasonCalendar = useMemo(()=>flattenCalendarGames(buildSeasonCalendar(data,teams)),[data,teams]);
  const todaySlot = useMemo(()=>currentLeagueDay(data,teams),[data,teams]);
  const nextGameSlot = useMemo(()=>currentSeasonDay(data,teams),[data,teams]);
  const upcomingSlots = useMemo(()=>{
    if(!todaySlot)return seasonCalendar.filter(x=>x.gameNumber&&!x.result).slice(0,3);
    return seasonCalendar.filter(x=>x.gameNumber && x.slotIndex>=todaySlot.slotIndex && !x.result).slice(0,3);
  },[seasonCalendar,todaySlot]);
  const todayCeremonies = useMemo(()=>todaySlot?.gameNumber?ceremonyForGame(data,teams,todaySlot.gameNumber):[],[data,teams,todaySlot?.gameNumber]);
  const ceremonyTypes=['banner','rings','trophy','championship-opening'];
  const readyCeremony = todayCeremonies.find(c=>c.status!=='completed' && ceremonyTypes.includes(c.type))||null;
  const completedCeremony = todayCeremonies.find(c=>c.status==='completed' && ceremonyTypes.includes(c.type))||null;
  const sharedCeremonySession=data.leagueExtras?.ceremonySession||null;
  const sharedCeremony=sharedCeremonySession?.ceremonyId?(data.leagueExtras?.ceremonies||[]).find(c=>c.id===sharedCeremonySession.ceremonyId)||null:null;
  useEffect(()=>{
    if(sharedCeremonySession?.status==='active'&&sharedCeremony)setActiveCeremony(sharedCeremony);
    if(sharedCeremonySession?.status==='completed'&&activeCeremony?.id===sharedCeremonySession.ceremonyId)setActiveCeremony(null);
  },[sharedCeremonySession?.ceremonyId,sharedCeremonySession?.status,sharedCeremonySession?.step,sharedCeremony?.id]);
  const saveCeremonyExtras=(next)=>{syncLeagueExtrasToFirebase?.(next);setData?.(p=>({...p,leagueExtras:next}))};
  const beginPostseason=()=>{
    if(!controlsUnlocked)return;
    if(!window.confirm('Begin the postseason? The regular-season calendar will remain preserved, and the dashboard will switch to October mode.'))return;
    const next={...(data.leagueExtras||{}),seasonPhase:'postseason',postseasonStartedAt:new Date().toISOString()};
    syncLeagueExtrasToFirebase?.(next);setData?.(p=>({...p,leagueExtras:next}));
  };
  const startSharedCeremony=(ceremony,{restart=false}={})=>{
    if(!ceremony||!controlsUnlocked)return;
    const extras=data.leagueExtras||{};
    let ceremonies=extras.ceremonies||[];
    let ceremonyCompletions=extras.ceremonyCompletions||[];
    let worldMoments=extras.worldMoments||[];
    const ceremonySession={id:`live-${ceremony.id}`,ceremonyId:ceremony.id,status:'active',replay:Boolean(restart),step:0,startedAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
    const next={...extras,ceremonies,ceremonyCompletions,worldMoments,ceremonySession};
    saveCeremonyExtras(next);setActiveCeremony(ceremony);
  };
  const setSharedCeremonyStep=(step)=>{
    if(!controlsUnlocked||!sharedCeremonySession?.ceremonyId)return;
    const extras=data.leagueExtras||{};
    const ceremonySession={...sharedCeremonySession,status:'active',step:Number(step||0),updatedAt:new Date().toISOString()};
    saveCeremonyExtras({...extras,ceremonySession});
  };
  const completeCeremony=(ceremony,revealed=[])=>{
    if(!ceremony)return;
    const extras=data.leagueExtras||{};
    if(extras.ceremonySession?.replay){saveCeremonyExtras({...extras,ceremonySession:{...extras.ceremonySession,status:'completed',updatedAt:new Date().toISOString()}});setActiveCeremony(null);return;}
    const ceremonies=(extras.ceremonies||[]).map(c=>c.id===ceremony.id?{...c,status:'completed',completedAt:new Date().toISOString()}:c);
    const ceremonyTeam=teams.find(t=>t.id===ceremony.teamId||t.abbr===ceremony.teamAbbr)||null;
    const ceremonyScript=ceremonyTeam?buildCeremonyScript(ceremony,ceremonyTeam):null;
    const completion={id:`complete-${ceremony.id}`,ceremonyId:ceremony.id,teamId:ceremony.teamId||'',teamAbbr:ceremony.teamAbbr||'',originSeasonName:ceremony.originSeasonName||ceremony.seasonName||'',revealed,script:ceremonyScript?{commissioner:ceremonyScript.commissioner,commissionerExtra:ceremonyScript.commissionerExtra,manager:ceremonyScript.manager,managerSecond:ceremonyScript.managerSecond,fans:ceremonyScript.fans}:null,ceremonyVersion:'7.6.1',completedAt:new Date().toISOString()};
    const ceremonyCompletions=[completion,...(extras.ceremonyCompletions||[]).filter(x=>x.ceremonyId!==ceremony.id)];
    const memory={id:`glory-${ceremony.id}`,type:'LEGACY',icon:'🏆',title:`${ceremony.teamAbbr||'League'} ceremony enters the Museum & Hall of Glory`,detail:`${ceremony.title} was completed and its championship hardware is now permanently unveiled.`,createdAt:new Date().toISOString()};
    const worldMoments=[memory,...(extras.worldMoments||[]).filter(x=>x.id!==memory.id)];
    const ceremonySession={...(extras.ceremonySession||{}),ceremonyId:ceremony.id,status:'completed',completedAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
    const next={...extras,ceremonies,ceremonyCompletions,worldMoments,ceremonySession};
    saveCeremonyExtras(next);setActiveCeremony(null);
  };
  const advanceLeagueDay=()=>{
    if(!controlsUnlocked||!canAdvanceLeagueDay(data,teams))return;
    const extras=data.leagueExtras||{};
    const next={...extras,seasonDayIndex:nextLeagueDayIndex(data,teams)};
    syncLeagueExtrasToFirebase?.(next);
    setData?.(p=>({...p,leagueExtras:next}));
  };
  const merchPool = useMemo(()=>buildMerch(data,teams,playoffPicture),[data,teams,playoffPicture]);
  const featuredMerch = merchPool.length ? merchPool[merchSlide%merchPool.length] : null;
  const dashboardMerch = merchPool.length ? Array.from({length:Math.min(3,merchPool.length)},(_,i)=>merchPool[(merchSlide+i)%merchPool.length]) : [];
  const v4Prob = useMemo(()=>buildWinProbability(currentGame,teams),[currentGame,teams]);
  const v4NoHit = useMemo(()=>buildNoHitWatch(currentGame,teams),[currentGame,teams]);
  const v4Importance = useMemo(()=>buildGamesThatMatter(currentGame,v4Metrics),[currentGame,v4Metrics]);
  const v4Rivalries = useMemo(()=>buildHeadToHead(data.games||[],teams,data.seasonHistory||[]),[data.games,teams,data.seasonHistory]);
  const calendarAnchorTeam = teams.find(t=>t.abbr===(data.leagueExtras?.calendarAnchorTeamAbbr||'SF'))||favoriteTeam;
  const todayOpponent = teams.find(t=>t.abbr===todaySlot?.schedule?.opponentAbbr);
  const forecastHome = currentGame?.homeTeamId ? teams.find(t=>t.id===currentGame.homeTeamId) : (todaySlot?.schedule?.location==='away'?todayOpponent:calendarAnchorTeam);
  const forecastAway = currentGame?.awayTeamId ? teams.find(t=>t.id===currentGame.awayTeamId) : (todaySlot?.schedule?.location==='away'?calendarAnchorTeam:todayOpponent);
  const v4Rivalry = currentGame?.awayTeamId&&currentGame?.homeTeamId ? v4Rivalries.find(r=>(r.teamAId===currentGame.awayTeamId&&r.teamBId===currentGame.homeTeamId)||(r.teamBId===currentGame.awayTeamId&&r.teamAId===currentGame.homeTeamId)) : null;
  const attendanceForecast = useMemo(()=>buildAttendanceForecast(data,teams,forecastHome?.id,forecastAway?.id,todaySlot?.promo,v4Rivalry),[data.leagueExtras?.ballparks,data.activeSeasonName,currentGame?.id,currentGame?.date,currentGame?.status,teams,forecastHome?.id,forecastAway?.id,todaySlot?.promo,v4Rivalry]);
  const gameConditions = useMemo(()=>buildGameConditions(data,currentGame,forecastHome,forecastAway),[data.activeSeasonName,currentGame,forecastHome,forecastAway]);
  const opsPlan=useMemo(()=>currentGame.ballparkPlan||buildOperationsPlan(data,currentGame,teams,getCurrentGameNight(data,teams)),[currentGame.ballparkPlan,currentGame.homeTeamId,currentGame.awayTeamId,currentGame.date,currentGame.seasonGameNumber,currentGame.gameType,currentGame.playoffSeriesId,teams,data.activeSeasonName,data.seasonHistory,data.leagueExtras?.ballparks,gameDaySocial?.promo]);
  const liveOps=liveOperations(opsPlan,currentGame,dashboardClock);
  const attendanceCount = liveOps?.inside??attendanceForecast?.actual??attendanceForecast?.projected??0;
  const attendanceCapacity = opsPlan?.capacity||attendanceForecast?.park?.capacity||0;
  const isSellout = Boolean(attendanceCapacity && (opsPlan?.tickets||attendanceCount) >= attendanceCapacity*.995);
  const gameRecords = useMemo(()=>buildGameRecords(data.games||[],teams,data.seasonHistory||[]),[data.games,teams,data.seasonHistory]);
  const alerts = useMemo(()=>buildDashboardAlerts(data,teams),[data,teams]);
  const power = useMemo(()=>buildPowerRankings(teams).slice(0,5),[teams]);
  const news = useMemo(()=>buildNewsFeed(data,teams,playoffPicture).slice(0,4),[data,teams,playoffPicture]);
  const leagueRecords = useMemo(()=>buildLeagueRecords(data.seasonHistory||[],teams),[data.seasonHistory,teams]);
  const latestArchive = data.seasonHistory?.[0];
  const defendingChampion = latestArchive ? (latestArchive.teams||[]).find(t=>t.id===latestArchive.championTeamId) : null;
  const gamesPlayedTotal = teams.reduce((sum,t)=>sum+Number(t.wins||0)+Number(t.losses||0),0)/2;
  const seasonProgress = teams.length ? Math.min(100,Math.round((gamesPlayedTotal/(teams.length*20))*100)) : 0;
  const hasLiveMatchup = !ctx.offseason && Boolean(homeTeam && awayTeam);
  const clinchedTeams = teams.map((team) => {
    const picture = playoffPicture.find((p)=>p.league===team.league);
    const divisionLeader = picture?.divisionLeaders?.find((leader)=>leader.division===team.division);
    const marker = picture ? getPlayoffMarker(team,picture,divisionLeader) : '';
    return {team,marker};
  }).filter((row)=>['w','x','y','z'].includes(row.marker));
  const clinchLabel = (marker) => marker === 'z' ? '#1 SEED' : marker === 'y' ? 'DIVISION' : marker === 'w' ? 'WILD CARD' : 'PLAYOFFS';
  const openingDay = data.leagueExtras?.openingDay || '';
  const seasonTagline = data.leagueExtras?.seasonTagline || '';
  const openingCountdown = openingDay ? Math.ceil((new Date(`${openingDay}T12:00:00`).getTime() - Date.now()) / 86400000) : null;
  const avgGamesPerTeam = teams.length ? teams.reduce((sum,t)=>sum+Number(t.wins||0)+Number(t.losses||0),0)/teams.length : 0;
  const v4Midseason = avgGamesPerTeam >= 19 && avgGamesPerTeam <= 21;
  const v4Opening = avgGamesPerTeam <= 1;
  const v4Championship = isPlayoffLiveGame && ["finals","worldSeries"].includes(currentGame.playoffSeriesId);
  const v4BuntingGameNumber = Number(gameDaySocial?.gameNumber || todaySlot?.gameNumber || currentGame?.seasonGameNumber || 0);
  const activePromo = ctx.offseason ? null : (currentGame.promotion || (isPostseason ? null : getCurrentGameNight(data,teams)));
  const broadcastTheme = resolveBroadcastTheme({data,teams,currentGame:isPostseason?{...currentGame,gameType:'playoff'}:currentGame,rivalry:v4Rivalry,promo:activePromo,ceremonies:activeCeremony?[activeCeremony]:sharedCeremonySession?.status==='active'&&sharedCeremony?[sharedCeremony]:[],gameNumber:v4BuntingGameNumber});
  const v4Theme = broadcastTheme.kind==='postseason'?(v4Championship?'championship':'playoff'):broadcastTheme.kind==='rivalry'?'rivalry':broadcastTheme.id==='night-all-star'?'allstar':broadcastTheme.id==='night-opening-day'?'opening':'regular';
  const v4ShowBunting = v4BuntingGameNumber === 1 || v4BuntingGameNumber === 20 || isPlayoffLiveGame;
  const v4BuntingTheme = isPlayoffLiveGame ? "postseason" : v4BuntingGameNumber === 20 ? "allstar" : "opening";
  const atmosphereLabel = broadcastTheme.priority>=55 ? broadcastTheme.label : v4Importance?.label==='MUST WATCH' ? 'MARQUEE NIGHT' : attendanceForecast?.park?.atmosphere||'BASEBALL NIGHT';
  const tickerItems = useMemo(()=>{
    const items=[
      ...news.slice(0,4).map(x=>`${x.category}: ${x.headline}`),
      fanPoll.options[0] ? `FAN POLL: ${fanPoll.options[0].team.abbr} leads "${fanPoll.question}" at ${fanPoll.options[0].pct}%` : null,
      fanChatter[0] ? `NMLB SOCIAL: ${fanChatter[0].handle} — ${fanChatter[0].text}` : null,
      featuredMerch ? `TEAM STORE: ${featuredMerch.name} · ${featuredMerch.tag}` : null,
      ctx.offseason ? `OFFSEASON: ${activeSeason} honors complete` : isPostseason ? `POSTSEASON: ${postseasonTakeover.stage}` : `WEEK ${seasonPulse.week}: ${seasonPulse.phase}`
    ].filter(Boolean);
    return items;
  },[news,fanPoll,fanChatter,featuredMerch,seasonPulse,isPostseason,postseasonTakeover.stage,ctx.offseason,activeSeason]);
  const opponentRows = useMemo(() => {
    if (!favoriteTeam) return [];
    const teamMap = new Map(teams.map((team) => [team.id, team]));
    const rows = new Map();
    (data.games || []).forEach((game) => {
      if (!game || game.status !== 'Final') return;
      if ((game.seasonName || activeSeason) !== activeSeason) return;
      const isAway = game.awayTeamId === favoriteTeam.id;
      const isHome = game.homeTeamId === favoriteTeam.id;
      if (!isAway && !isHome) return;
      const opponentId = isAway ? game.homeTeamId : game.awayTeamId;
      const opponent = teamMap.get(opponentId);
      if (!opponent) return;
      const runsFor = Number(isAway ? game.awayScore : game.homeScore) || 0;
      const runsAgainst = Number(isAway ? game.homeScore : game.awayScore) || 0;
      const won = runsFor > runsAgainst;
      const row = rows.get(opponentId) || { opponent, wins:0, losses:0, runsFor:0, runsAgainst:0, homeWins:0, homeLosses:0, awayWins:0, awayLosses:0, games:0, last:null };
      row.games += 1;
      row.runsFor += runsFor;
      row.runsAgainst += runsAgainst;
      if (won) row.wins += 1; else if (runsAgainst > runsFor) row.losses += 1;
      if (isHome) won ? row.homeWins += 1 : row.homeLosses += 1;
      if (isAway) won ? row.awayWins += 1 : row.awayLosses += 1;
      const stamp = Date.parse(game.finalizedAt || game.date || '') || 0;
      if (!row.last || stamp >= row.last.stamp) row.last = { stamp, won, runsFor, runsAgainst, date:game.date || '' };
      rows.set(opponentId,row);
    });
    return [...rows.values()].sort((a,b) => b.games-a.games || b.wins-a.wins || a.opponent.abbr.localeCompare(b.opponent.abbr));
  }, [data.games, teams, favoriteTeam, activeSeason]);

  return <div className={`dashboard-v3 dashboard-v3-home dashboard-v4 dashboard-v4-${ctx.offseason?"offseason":v4Theme} ${ctx.offseason?"":broadcastThemeClasses(broadcastTheme)}`} style={{'--theme-away':awayColors?.main||'#2563eb','--theme-home':homeColors?.main||'#ef4444',...(ctx.offseason?{}:broadcastThemeStyle(broadcastTheme))}}>
    {!ctx.offseason&&!isPostseason&&<NMLBClassicPreflight data={data} teams={teams} playoffPicture={playoffPicture||[]} />}
    {!ctx.offseason&&v65Command.pulse.week>=7&&<section className="v65-final-week-hero card"><div><small>NMLB V6.5 · FINAL WEEK COMMAND</small><h2>{v65Command.selectionReady?'THE FIELD IS SET':v65Command.pulse.week>=8?'FINAL WEEK':'THE PUSH'}</h2><p>{v65Command.unresolved?`${v65Command.unresolved} postseason spot${v65Command.unresolved===1?'':'s'} still unresolved. Every final can change the map.`:'October has its field. The league is ready for the Selection Show.'}</p></div><div className="v65-field-meter"><strong>{v65Command.claimed}/{v65Command.totalSpots}</strong><span>SPOTS CLAIMED</span><i><b style={{width:`${v65Command.totalSpots?Math.round(v65Command.claimed/v65Command.totalSpots*100):0}%`}}/></i></div><div className="v65-tonight-stakes">{v65Command.pressure.slice(0,4).map(x=><span className={`tone-${x.tone}`} key={x.team.id}><b>{x.team.abbr}</b><strong>{x.label}</strong><em>{x.detail}</em></span>)}</div></section>}
    {!ctx.offseason&&v65Command.events.length>0&&<section className="v65-changed-tonight card"><div><small>WHAT CHANGED TONIGHT?</small><h3>{v65Command.events[0].headline}</h3><p>{v65Command.events[0].detail}</p></div><div>{v65Command.events.slice(0,4).map(e=><span key={e.id}><b>{e.teamAbbr}</b>{e.label}</span>)}</div></section>}
    {!ctx.offseason&&postseasonPush.alerts.length>0&&<section className="v66-dashboard-records card"><div><small>V6.6 · HISTORY TONIGHT</small><h2>{postseasonPush.topAlert?.headline||'The record book is moving'}</h2><p>{postseasonPush.topAlert?.detail||'Curated team and player record chases are entering the postseason conversation.'}</p></div><div className="v66-dashboard-record-grid">{postseasonPush.alerts.slice(0,4).map(x=><article key={x.id}><span>{x.badge}</span><strong>{x.headline}</strong><em>{x.category}</em></article>)}</div></section>}
    {!ctx.offseason&&<section className="v65-dashboard-life"><article className="card"><small>LEAGUE PULSE</small><h3>{v65Pulse.leagueMood}</h3><p>{v65Pulse.hottestStory}</p><div className="v65-pulse-tags"><span>Loudest · {v65Pulse.loudest?.team?.abbr||'—'}</span><span>Pressure · {v65Pulse.pressure?.team?.abbr||'—'}</span><span>Underdog · {v65Pulse.underdog?.team?.abbr||'—'}</span></div></article><article className="card"><small>POSTSEASON READINESS</small>{v65Ready.map(x=><div className="v65-ready-row" key={x.team.id}><b>{x.team.abbr}</b><i><u style={{width:`${x.readiness}%`}}/></i><strong>{x.readiness}</strong><span>{x.label}</span></div>)}</article><article className="card"><small>WEEKLY RITUALS</small>{v65Rituals.slice(0,3).map(x=><p key={x.label}><b>{x.label}</b><strong>{x.value}</strong><span>{x.detail}</span></p>)}</article></section>}
    {!ctx.offseason&&activeCeremony&&<ChampionshipCeremony ceremony={activeCeremony} history={data.seasonHistory||[]} team={teams.find(t=>t.id===activeCeremony.teamId)||teams.find(t=>t.abbr===activeCeremony.teamAbbr)} sharedStep={sharedCeremonySession?.status==='active'&&sharedCeremonySession?.ceremonyId===activeCeremony.id?Number(sharedCeremonySession.step||0):null} onSharedStepChange={setSharedCeremonyStep} operator={Boolean(controlsUnlocked)} onClose={()=>setActiveCeremony(null)} onComplete={(revealed)=>completeCeremony(activeCeremony,revealed)}/>}
    <div className="dashboard-theme-canvas" data-icon={broadcastTheme.icon||"⚾"} data-label={broadcastTheme.label||"BASEBALL NIGHT"} aria-hidden="true"><i/><i/><i/><i/><i/><i/></div>
    {!ctx.offseason && v4ShowBunting && <div className={`dashboard-v4-bunting dashboard-v4-bunting-top ${v4BuntingTheme}`} aria-hidden="true">{Array.from({length:11},(_,i)=><i key={i}/>)}</div>}

    <nav className="dashboard-v61-tabs"><button type="button" className={dashboardTab==='home'?'active':''} onClick={()=>setDashboardTab('home')}>⚾ Home</button><button type="button" className={dashboardTab==='life'?'active':''} onClick={()=>setDashboardTab('life')}>🌆 League Life</button></nav>
    {dashboardTab==='home'&&<>
    <section className="dashboard-universe-plaza dashboard-network-top">
      <div className="dashboard-network-brand"><span>{ctx.offseason?"OFFSEASON":hasLiveMatchup?"● LIVE":"LEAGUE DESK"}</span><strong>NMLB NETWORK</strong><small>{activeSeason} · VERSION {NMLB_BRAND.version} · {ctx.offseason?'OFFSEASON':isPostseason?'POSTSEASON COMMAND CENTER':'REGULAR-SEASON BUILD'}</small></div>
      <div className="dashboard-universe-ticker"><b>AROUND THE LEAGUE</b><span>{tickerItems.length?tickerItems[tickerSlide%tickerItems.length]:`${activeSeason} is ready for first pitch.`}</span></div>
      <div className="dashboard-network-status"><small>{isPostseason?'PHASE':'SEASON'}</small><strong>{ctx.offseason?'OFFSEASON':isPostseason?'OCTOBER':`${seasonProgress}%`}</strong><span>{defendingChampion?`🏆 ${defendingChampion.abbr} defending champ`:ctx.offseason?'Preparing for opening day':'The league is live'}</span></div>
    </section>
    {!ctx.offseason&&!isPostseason&&controlsUnlocked&&<section className="dashboard-postseason-switch card"><div><small>REGULAR SEASON COMPLETE?</small><h2>Ready to turn the page to October?</h2><p>Lock the regular calendar in place and move the dashboard into postseason mode.</p></div><button type="button" onClick={beginPostseason}>Begin Postseason →</button></section>}
    {isPostseason&&<section className="dashboard-postseason-switch is-active card"><div><small>NMLB POSTSEASON MODE · REGULAR SEASON ARCHIVED</small><h2>October is now the main story.</h2><p>The 40-game calendar remains available under Regular Season. New games, schedules and live results belong to the Postseason center.</p></div><button type="button" onClick={()=>setPage?.('bracket')}>Open Postseason →</button></section>}
    {!ctx.offseason&&!isPostseason&&stretchRun.phase.id!=='regular'&&<section className={`nmlb6411-stretch-hero ${stretchRun.phase.id}`}><div><small>{stretchRun.phase.tag}</small><h2>{stretchRun.phase.label}</h2><p>{stretchRun.phase.detail}</p></div><div className="nmlb6411-race-night"><span>PRESSURE TEAMS <b>{stretchRun.raceNight.pressureTeams}</b></span><span>POSSIBLE DECISIONS <b>{stretchRun.raceNight.possibleClinches}</b></span><span>CLINCHED <b>{stretchRun.clinched.length}</b></span><span>ELIMINATED <b>{stretchRun.eliminated.length}</b></span></div>{stretchRun.raceNight.active&&<div className="nmlb6411-race-night-banner"><b>NMLB RACE NIGHT</b><span>{stretchRun.raceNight.pressureTeams} clubs are carrying live clinch/elimination pressure.</span></div>}</section>}
    {!ctx.offseason&&playoffPressure&&<section className="card nmlb6411-pressure-game"><small>NMLB POSTSEASON · GAME STATE</small><h2>{playoffPressure.label}</h2><p>{playoffPressure.detail}</p>{playoffPressure.series&&<strong>{playoffPressure.series.away?.abbr||'TBD'} {playoffPressure.series.awayWins}-{playoffPressure.series.homeWins} {playoffPressure.series.home?.abbr||'TBD'}</strong>}</section>}
    {!ctx.offseason&&nmlbCulture.predictions.phase.id!=='preview'&&<section className={`nmlb64-dashboard-race ${isPostseason?'is-postseason-live':''}`}><div><small>NMLB POSTSEASON CENTRAL</small><h2>{isPostseason?'THE BRACKET IS ALIVE':postseasonTakeover.headline}</h2><p>{isPostseason?'Series windows, final scores and elimination pressure now drive the league conversation.':postseasonTakeover.detail}</p><div className="nmlb64-dashboard-race-tags"><span>{isPostseason?'CURRENT POSTSEASON':nmlbCulture.predictions.phase.label}</span><span>{postseasonTakeover.qualified.length} QUALIFIED</span><span>{postseasonTakeover.eliminated.length} ELIMINATED</span>{nmlbCulture.predictions.consensus&&<span>NETWORK PICK · {nmlbCulture.predictions.consensus.abbr}</span>}</div></div><div><small>TONIGHT ON NMLB NETWORK</small><h2>{isPostseason?'POSTSEASON TONIGHT':nmlbCulture.segments[0]?.[0]}</h2><p>{isPostseason?'Every game gets its own live window. Every final becomes part of the postseason archive.':nmlbCulture.segments[0]?.[1]}</p><div className="nmlb64-dashboard-race-tags">{(isPostseason?['SERIES CONTROL','LIVE SCOREBOARD','NMLB NETWORK']:nmlbCulture.activeTraditions.slice(0,3).map(t=>t.name)).map(t=><span key={t}>{t}</span>)}</div></div></section>}
    {!ctx.offseason&&postseasonTonight&&<section className="nmlb648-postseason-tonight card"><div><small>NMLB POSTSEASON TONIGHT</small><h2>{postseasonTonight.headline}</h2><p>{postseasonTonight.detail}</p><div className="nmlb648-memory-tags"><span>DRAMA · {postseasonTonight.bestDrama}</span><span>{postseasonTonight.games.length} FINAL{postseasonTonight.games.length===1?'':'S'}</span>{postseasonMemories[0]&&<span>{postseasonMemories[0].importance}</span>}</div></div><div className="nmlb648-mythology-list">{postseasonMythology.slice(0,4).map(x=><article key={x.team.id}><b>{x.team.abbr}</b><strong>{x.label}</strong><span>{x.detail}</span></article>)}</div></section>}
    
    {!ctx.offseason&&divisionEliminated.length>0&&<section className="card nmlb646-division-watch"><div><small>NMLB RACE CONTROL · DIVISION ELIMINATIONS</small><h2>The first division doors are closing.</h2><p>These clubs can no longer win their division. A Wild Card path may still remain unless they are also marked <b>e</b>.</p></div><div className="nmlb646-division-watch-teams">{divisionEliminated.slice(0,10).map(({team,picture})=><span key={`${picture.league}-${team.id}`}><b>{team.abbr}</b>{picture.league} {team.division} OUT</span>)}</div></section>}
    <section className="dashboard-world-pulse"><div className="dashboard-world-live"><i/> WORLD PULSE</div><div className="dashboard-world-moments">{worldState.moments.map((m,i)=><span key={`${m.type}-${i}`}><b>{m.icon} {m.type}</b>{m.title}</span>)}</div><div className="dashboard-world-tags">{worldState.trending.map(x=><em key={x}>{x}</em>)}</div></section>
    {ctx.offseason&&<section className="card nmlb-offseason-home"><small>THE NEXT CHAPTER</small><h2>Welcome to the NMLB offseason.</h2><p>The league is between seasons. Celebrate the champions, revisit the record book and look ahead to opening day.</p><div className="nmlb7-offseason-links"><button onClick={()=>setPage?.("history")}>Season History</button><button onClick={()=>setPage?.("records")}>Hall of Records</button><button onClick={()=>setPage?.("fandom")}>Fan Districts & Gear</button>{controlsUnlocked&&<button onClick={()=>setPage?.("office")}>Season Administration</button>}</div></section>}
    <section className="card dashboard-today-package">
      <div className="dashboard-today-title"><div><span>{isPostseason?'TODAY IN THE POSTSEASON':`TODAY IN THE LEAGUE · MONTH ${todaySlot?.month||1} DAY ${todaySlot?.dayOfMonth||1}`}</span><h2>{isPostseason?'POSTSEASON SLATE':todaySlot?.gameNumber?`Game ${todaySlot.gameNumber} · ${scheduleEntryLabel(todaySlot.schedule)}`:todaySlot?.dayEvent?`${todaySlot.dayEvent.icon||'✨'} ${todaySlot.dayEvent.name}`:'League Off Day'}</h2><p>{isPostseason?'Current series, current scores and the road to the NMLB Classic':todaySlot?.dateLabel?`${todaySlot.weekday} · ${todaySlot.dateLabel}`:`Week ${todaySlot?.week||seasonPulse.week} · ${todaySlot?.weekday||'Off Day'}`}</p></div><div className="dashboard-today-actions"><button type="button" onClick={()=>setPage?.(isPostseason?'bracket':'fandom')}>{isPostseason?'Postseason Center →':'Full Calendar →'}</button>{!isPostseason&&controlsUnlocked&&!todaySlot?.gameNumber&&canAdvanceLeagueDay(data,teams)&&<button type="button" className="dashboard-advance-day" onClick={advanceLeagueDay}>Advance Day →</button>}</div></div>
      <div className="dashboard-today-grid"><div><small>{isPostseason?'POSTSEASON STORY':'EVENT'}</small><strong>{isPostseason?'The postseason is now the league’s main stage':todayCeremonies[0]?`${todayCeremonies[0].type==='championship-opening'?'💍🏆🎏':'✨'} ${todayCeremonies[0].title}`:todaySlot?.gameNumber&&todaySlot?.promo?`${todaySlot.promo.icon||'🎟️'} ${todaySlot.promo.displayName||todaySlot.promo.name}`:todaySlot?.dayEvent?`${todaySlot.dayEvent.icon||'✨'} ${todaySlot.dayEvent.name}`:'Open Off Day'}</strong><span>{isPostseason?'Every final builds the current bracket story.':todayCeremonies[0]?.detail||todaySlot?.promo?.giveaway||todaySlot?.dayEvent?.detail||'Fans, media and the league world still have plenty to talk about between games.'}</span></div><div><small>FAN PULSE</small><strong>{fanUniverse.leagueMood}</strong><span>{isPostseason?'NMLB fans are tracking every series':gameDaySocial.phase!=='idle'?`${gameDaySocial.watching.toLocaleString()} simulated people following the day`:`Week ${seasonPulse.week} conversation is building`}</span></div><div><small>{isPostseason?'SERIES CONTROL':todaySlot?.gameNumber?'GAME IMPORTANCE':'NEXT BASEBALL'}</small><strong>{isPostseason?'LIVE + FINAL SCOREBOARD':todaySlot?.gameNumber?(v4Importance?.label||'Regular Season'):(nextGameSlot?`Game ${nextGameSlot.gameNumber} · ${scheduleEntryLabel(nextGameSlot.schedule)}`:'Season complete')}</strong><span>{isPostseason?'Games may share a slate, but every score is tracked individually.':todaySlot?.gameNumber?(v4Rivalry?`${Math.round(v4Rivalry.heat||0)} rivalry heat`:'Every game adds to the story'):(todaySlot?.dayEvent?.location||'The league takes a breath before the next game')}</span></div><div><small>{isPostseason?'NMLB NETWORK':'BALLPARK'}</small><strong>{isPostseason?'POSTSEASON TONIGHT':todaySlot?.gameNumber?(attendanceForecast?.park?.name||'League Ballpark'):(todaySlot?.dayEvent?.location||'Around the league')}</strong><span>{isPostseason?'Series previews, live windows and final-score recaps':todaySlot?.gameNumber&&attendanceForecast?`${(attendanceForecast.actual||attendanceForecast.projected).toLocaleString()} ${attendanceForecast.actual?'in park':'projected'} · ${attendanceForecast.pctFull}% full`:(todaySlot?.dayEvent?.timeType||'No first pitch today')}</span></div></div>
    </section>
    <section className={`v3-dashboard-main-grid ${hasLiveMatchup?"bp762-live-wide":""}`}>
      <div className="v3-dashboard-primary">
        {!ctx.offseason&&readyCeremony&&<section className="ceremony-ready-card"><span>{readyCeremony.type==='championship-opening'?'💍🏆🎏':'🎏'}</span><div><small>CEREMONY READY · {readyCeremony.timing||'PREGAME'}</small><strong>{readyCeremony.title}</strong><p>{readyCeremony.detail}</p></div>{controlsUnlocked?<button type="button" onClick={()=>startSharedCeremony(readyCeremony)}>Begin Ceremony for Everyone</button>:<span className="ceremony-waiting-pill">WAITING FOR OPERATOR</span>}</section>}
        {!ctx.offseason&&!readyCeremony&&completedCeremony&&controlsUnlocked&&<section className="ceremony-ready-card ceremony-restart-card"><span>🎆</span><div><small>GRAND CEREMONY · RESTART AVAILABLE</small><strong>{completedCeremony.title}</strong><p>Restart this ceremony with the V7.6.1 presentation. Replay the shared live ceremony for everyone without removing existing honors.</p></div><button type="button" onClick={()=>startSharedCeremony(completedCeremony,{restart:true})}>Restart Grand Ceremony</button></section>}
        <section className="card dashboard-v4-intel" aria-label="Game intelligence">
          <div><span>Broadcast Theme</span><strong>{broadcastTheme.icon} {broadcastTheme.label}</strong></div>
          <div><span>Win Probability</span><strong>{v4Prob.away}% / {v4Prob.home}%</strong></div>
          <div><span>Leverage</span><strong>{v4Prob.leverage}</strong></div>
          <div><span>Crowd</span><strong>{v4Prob.crowd}/100</strong></div>
          <div><span>Game Importance</span><strong>{v4Importance?.label || "—"}</strong></div>
          {v4Rivalry && <div><span>Rivalry</span><strong>{v4Rivalry.games} meetings</strong></div>}
        </section>

        <div className={`card v3-broadcast-hero ${ctx.offseason?"nmlb7-offseason-score":`${liveLeaderClass} ${scoreFlashSide?`scorebug-flash-${scoreFlashSide}`:""} ${isPlayoffLiveGame?"playoff-broadcast-bg":""}`}`} style={ctx.offseason?{}:playoffBroadcastVars}>
          <div className="v3-broadcast-topline">
            <div><div className="v3-eyebrow">{ctx.offseason?"NMLB ARCHIVE DESK":hasLiveMatchup?"NOW PLAYING":"LATEST FROM THE LEAGUE"}</div><strong>{hasLiveMatchup?(isPlayoffLiveGame?playoffGameTitle(currentGame):"Regular Season"):lastFinalGame?(lastFinalGame.gameType==='playoff'?playoffGameTitle(lastFinalGame):"Final Result"):`${activeSeason} Central`}</strong></div>
            <div className="v3-broadcast-state">{hasLiveMatchup?<MiniPill tone="live">● LIVE</MiniPill>:lastFinalGame?<MiniPill>FINAL</MiniPill>:<MiniPill tone="gold">READY</MiniPill>}</div>
          </div>
          {!ctx.offseason&&bigMomentBanner&&<div className={`big-moment-banner v3-big-moment ${scoreFlashSide?`big-moment-${scoreFlashSide}`:""}`}>{bigMomentBanner}</div>}

          {hasLiveMatchup ? <>
            <div className="v3-matchup-stage">
              <div className="v3-match-team">{isPlayoffLiveGame&&<span className="dashboard-seed-pill">#{playoffSeedForTeam(awayTeam.id)}</span>}<TeamMark team={awayTeam} colors={awayColors}/><strong>{awayTeam.city} {awayTeam.name}</strong><span>{liveTeamRecordLabel("away",awayTeam)}</span></div>
              <div className="v3-score-center">
                {isWorldSeriesGame(currentGame)&&<div className="v3-trophy">🏆</div>}
                <div className="v3-scoreline"><b>{currentGame.awayScore}</b><em>–</em><b>{currentGame.homeScore}</b></div>
                <div className="v3-game-state">{currentGame.inningStatus || `${currentGame.half} ${currentGame.inning}`}</div>
                <div className="v3-live-meta"><MiniPill>{currentGame.balls}-{currentGame.strikes} count</MiniPill><MiniPill>{currentGame.outs} out{currentGame.outs===1?'':'s'}</MiniPill></div>
                <BaseDiamond bases={currentGame.bases} colors={battingBaseColors}/>
              </div>
              <div className="v3-match-team">{isPlayoffLiveGame&&<span className="dashboard-seed-pill">#{playoffSeedForTeam(homeTeam.id)}</span>}<TeamMark team={homeTeam} colors={homeColors}/><strong>{homeTeam.city} {homeTeam.name}</strong><span>{liveTeamRecordLabel("home",homeTeam)}</span></div>
            </div>
          </> : lastFinalGame && lastFinalAwayTeam && lastFinalHomeTeam ? <div className="v3-matchup-stage">
              <div className="v3-match-team"><TeamMark team={lastFinalAwayTeam} colors={getTeamColorsByAbbr(lastFinalAwayTeam.abbr)}/><strong>{lastFinalAwayTeam.city} {lastFinalAwayTeam.name}</strong><span>{gameTeamRecordLabel(lastFinalGame,lastFinalAwayTeam)}</span></div>
              <div className="v3-score-center">{gameClockSummary(lastFinalGame)&&<small className="day79-final-clock">{gameClockSummary(lastFinalGame).partial?"Partial clock · ":""}{gameClockSummary(lastFinalGame).duration} · End {gameClockSummary(lastFinalGame).finish}</small>}{isWorldSeriesGame(lastFinalGame)&&<div className="v3-trophy">🏆</div>}<div className="v3-scoreline"><b>{lastFinalGame.awayScore}</b><em>–</em><b>{lastFinalGame.homeScore}</b></div><div className="v3-game-state">FINAL</div><MiniPill>{lastFinalGame.date||'Latest result'}</MiniPill></div>
              <div className="v3-match-team"><TeamMark team={lastFinalHomeTeam} colors={getTeamColorsByAbbr(lastFinalHomeTeam.abbr)}/><strong>{lastFinalHomeTeam.city} {lastFinalHomeTeam.name}</strong><span>{gameTeamRecordLabel(lastFinalGame,lastFinalHomeTeam)}</span></div>
            </div> : <div className="v3-opening-stage"><div className="v3-opening-ball">⚾</div><div><div className="v3-eyebrow">{ctx.offseason?"SEASON BREAK":"OPENING DAY MODE"}</div><h3>{ctx.offseason?"The next chapter awaits.":`${activeSeason} is ready.`}</h3><p>{ctx.offseason?"There is no active broadcast. Visit the Hall of Records to relive the season.":"Set the first matchup in Live Controls and the dashboard will become a live broadcast center."}</p></div>{defendingChampion&&<div className="v3-defending"><span>Defending Champion</span><strong>🏆 {defendingChampion.abbr}</strong></div>}</div>}

          {hasLiveMatchup && (<>
            <div className="bp76-view-picker" aria-label="Broadcast layout">{[['balanced','Balanced'],['field','Field focus'],['crowd','Crowd focus']].map(([value,label])=><button key={value} type="button" aria-pressed={ballparkView===value} onClick={()=>setBallparkView(value)}>{label}</button>)}</div>
            <div className={`dashboard-live-stage bp76-stage bp76-view-${ballparkView} ${gameDaySocial.phase!=='idle'?'has-social':''}`}>
            <div className="bp751-dashboard-stands"><VisualBoundary label="Ballpark"><BallparkLive data={data} teams={teams} game={currentGame}/></VisualBoundary></div>
              <div className="dashboard-field-column">
                {seasonWatches(data).filter(w=>[homeTeam?.abbr,awayTeam?.abbr].includes(w.teamAbbr)).slice(0,2).map(w=><div className="v763-delay-banner" key={w.id}><strong>Season record watch · {w.holder}</strong><span>{w.label} · {w.value} / {w.target} · {w.state}</span></div>)}
                {currentGame.status==='Delay'&&<div role="status" className="v763-delay-banner"><strong>{currentGame.delayReason||'Play paused'}</strong><span>Waiting for the operator to resume play</span></div>}
                <div className="dashboard-game-conditions">
                  <div><small>VENUE</small><strong>{attendanceForecast?.park?.name||`${homeTeam?.city||homeTeam?.abbr||'Home'} Ballpark`}</strong><span>{homeTeam?.city||homeTeam?.name||'Home field'} · {attendanceForecast?.park?.famousSection||'Grandstand'}</span></div>
                  <div><small>WEATHER</small><strong>{gameConditions?.summary||'Baseball weather'}</strong><span>{gameConditions?`${gameConditions.wind} · ${gameConditions.firstPitch}`:'Conditions settling in'}</span></div>
                  <div><small>ATTENDANCE</small><strong>{attendanceCount?`${attendanceCount.toLocaleString()} / ${attendanceCapacity.toLocaleString()}`:'Crowd arriving'}</strong><span className={isSellout?'is-sellout':''}>{isSellout?'● SELLOUT':liveOps?`${Math.round(liveOps.inside/liveOps.capacity*100)}% INSIDE · ${liveOps.tickets.toLocaleString()} SOLD`:attendanceForecast?`${attendanceForecast.pctFull}% FULL · ${attendanceForecast.label}`:'Forecast building'}</span></div>
                  <div><small>ATMOSPHERE</small><strong>{atmosphereLabel}</strong><span>{attendanceForecast?.park?.tradition||'The crowd is settling in.'}</span></div>
                </div>
                <div className={`v3-dashboard-field-wrap bp751-sky-${stadiumSky(gameConditions?.startTime,gameConditions?.firstPitch==='Day game'?'day':gameConditions?.firstPitch==='Late afternoon'?'sunset':'night',currentGame)}`}>
                  <VisualBoundary label="GameCast"><LiveField
                    game={currentGame}
                    battingColors={battingBaseColors}
                    fieldingColors={currentGame.half==='Top'?homeColors:awayColors}
                    park={attendanceForecast?.park}
                    crowdHeat={gameDaySocial.chatterScore}
                    crowdFull={liveOps?Math.round(liveOps.occupancy*100):attendanceForecast?.pctFull||0}
                    compact
                  /></VisualBoundary>
                </div>
                {gameDaySocial.phase!=='idle' && <div className="dashboard-live-social-panel"><VisualBoundary label="Game-day social"><GameDaySocial social={gameDaySocial} compact paused={Boolean(activeCeremony)} onOpenFandom={()=>setPage?.('fandom')} /></VisualBoundary></div>}
              </div>
            </div>
          </>)}

          {dashboardScoreboardGame && dashboardScoreboardAwayTeam && dashboardScoreboardHomeTeam && <div className="v3-linescore-wrap">
            <div className="v3-linescore-row v3-linescore-head"><span>TEAM</span>{getVisibleInnings(dashboardScoreboardGame).map(n=><span key={`h-${n}`}>{n}</span>)}<span>R</span><span>H</span><span>E</span></div>
            <div className="v3-linescore-row"><strong>{dashboardScoreboardAwayTeam.abbr}</strong>{getVisibleInnings(dashboardScoreboardGame).map(n=><span key={`a-${n}`}>{renderInningCell("away",n,dashboardScoreboardGame)}</span>)}<strong>{dashboardScoreboardGame.awayScore}</strong><span>{dashboardScoreboardGame.awayHits}</span><span>{dashboardScoreboardGame.awayErrors}</span></div>
            <div className="v3-linescore-row"><strong>{dashboardScoreboardHomeTeam.abbr}</strong>{getVisibleInnings(dashboardScoreboardGame).map(n=><span key={`b-${n}`}>{renderInningCell("home",n,dashboardScoreboardGame)}</span>)}<strong>{dashboardScoreboardGame.homeScore}</strong><span>{dashboardScoreboardGame.homeHits}</span><span>{dashboardScoreboardGame.homeErrors}</span></div>
          </div>}
        </div>

        {!hasLiveMatchup&&!ctx.offseason&&offDayWorld.isOff&&offDayWorld.scheduledEvent&&calendarAnchorTeam&&<VisualBoundary label="Off-day park"><OffDayPark key={todaySlot?.slotIndex} data={data} home={calendarAnchorTeam} event={offDayWorld.scheduledEvent} slot={todaySlot?.slotIndex}/></VisualBoundary>}
        {!hasLiveMatchup&&!ctx.offseason&&lastFinalGame?.operations&&(gameDaySocial.phase==='postgame'||(/firework/i.test(`${lastFinalGame.operations?.plan?.promoId||''} ${lastFinalGame.operations?.plan?.promoName||''}`)&&dashboardClock-Number(lastFinalGame.ballparkFinalAt)<270000))&&<VisualBoundary label="Ballpark"><BallparkLive data={data} teams={teams} game={lastFinalGame}/></VisualBoundary>}
        {!hasLiveMatchup&&gameDaySocial.phase!=='idle'&&<VisualBoundary label="Game-day social"><GameDaySocial social={gameDaySocial} compact onOpenFandom={()=>setPage?.('fandom')}/></VisualBoundary>}
        {dashboardMerch.length>0 && <section className="dashboard-market-row">
          <div className="dashboard-market-label"><span>NMLB MARKET</span><strong>Fresh drops from around NMLB</strong><small>Simulated shop promos rotate while you browse.</small></div>
          {dashboardMerch.map((item,i)=>{const c=getTeamColorsByAbbr(item.team.abbr);return <button type="button" className="dashboard-market-ad v61-dashboard-merch" key={`${item.id}-${i}`} onClick={()=>setPage?.('fandom')} style={{'--ad-main':c.main,'--ad-alt':c.alt,'--ad-border':c.border,'--ad-text':c.text,'--shop-main':c.main,'--shop-alt':c.alt,'--shop-border':c.border,'--shop-text':c.text}}><MerchProductArt item={item} compact/><span>{item.tag}</span><b>{item.team.abbr}</b><strong>{item.name}</strong><small>${item.price||35} · SHOP DROP →</small></button>})}
        </section>}

        {v4NoHit.length>0 && <section className="dashboard-v4-milestone">{v4NoHit.map((x,i)=><div key={i}><b>👀 NO-HIT WATCH</b><span>{x.pitching.abbr} has held {x.batter.abbr} hitless through the current game state.</span></div>)}</section>}

        <section className="dashboard-media-memory-grid">
          <article className="card dashboard-ticket-forecast"><small>TICKET FORECAST</small><strong>{ticketForecast.label}</strong><span>{ticketForecast.team?.abbr||'—'} {ticketForecast.opponent?`vs ${ticketForecast.opponent.abbr}`:''} · demand {ticketForecast.demand}/100</span><div className="dashboard-demand-meter"><i style={{width:`${ticketForecast.demand}%`}}/></div></article>
          <article className="card dashboard-hot-cold"><small>HOT / COLD</small><strong>{hotCold.hot[0]?`🔥 ${hotCold.hot[0].abbr} ${hotCold.hot[0].streak}`:'No hot streak yet'}</strong><span>{hotCold.cold[0]?`🥶 ${hotCold.cold[0].abbr} ${hotCold.cold[0].streak}`:'No cold streak yet'}</span></article>
          <article className="card dashboard-weekly-roundup"><small>WEEK {weeklyRoundup.week} MEDIA ROUNDUP</small><strong>{weeklyRoundup.headline}</strong><span>{weeklyRoundup.rivalry?`${weeklyRoundup.rivalry.teamA?.abbr}/${weeklyRoundup.rivalry.teamB?.abbr} is the loudest rivalry`:weeklyRoundup.phase}</span></article>
        </section>

        <section className="dashboard-life-charge-grid">
          <article className="card dashboard-main-character"><small>{lifeMainCharacter.label}</small><strong>{lifeMainCharacter.title}</strong><span>{lifeMainCharacter.detail}</span><div className="life-heat-track"><i style={{width:`${lifeMainCharacter.heat}%`}}/></div></article>
          <article className="card dashboard-topic-life"><small>TOPIC LIFECYCLE</small><strong>{lifeTopics[0]?.stage||'EMERGING'} · {lifeTopics[0]?.topic||'Season conversation'}</strong><span>{lifeTopics[0]?.fatigue||'The story is still forming.'}</span></article>
          <article className="card dashboard-receipt"><small>RECEIPT DESK</small><strong>{lifeReceipts[0]?.team?.abbr||'LEAGUE'} · {lifeReceipts[0]?.verdict||'NO RECEIPT YET'}</strong><span>{lifeReceipts[0]?.oldTake||lifeOutlets[0]?.stance}</span></article>
          <article className="card dashboard-offday"><small>{offDayWorld.label}</small><strong>{offDayWorld.items[0]?.title||'The league keeps moving'}</strong><span>{offDayWorld.items[0]?.detail}</span></article>
        </section>

      </div>

      <aside className="v3-dashboard-rail">
        <div className="card v3-rail-card"><div className="v3-rail-head"><div><span>POWER FIVE</span><h3>League Rankings</h3></div><button onClick={()=>setPage?.('league')}>All</button></div><div className="v3-power-mini">{power.map((t,i)=><div key={t.id}><b>{i+1}</b><strong>{t.abbr}</strong><span>{t.wins}-{t.losses}</span><small>{t.runDiff>=0?'+':''}{t.runDiff} RD</small></div>)}</div></div>

        <div className="card v3-rail-card v3-franchise-focus"><div className="v3-rail-head"><div><span>FRANCHISE FOCUS</span><h3>{favoriteTeam?.abbr || '—'}</h3></div>{favoriteMarker&&<MiniPill tone="gold">{favoriteMarker}</MiniPill>}</div>{favoriteTeam?<><div className="v3-focus-record"><strong>{favoriteTeam.wins}-{favoriteTeam.losses}</strong><span>{pct(favoriteTeam.wins,favoriteTeam.losses)}</span></div><div className="v3-focus-grid"><div><span>Division</span><strong>#{favoriteDivisionRank||'—'}</strong></div><div><span>RD</span><strong>{favoriteTeam.runDiff>0?'+':''}{favoriteTeam.runDiff||0}</strong></div><div><span>Games Left</span><strong>{favoriteGamesLeft}</strong></div></div><p>{favoriteDivisionRank===1?`Leading the ${favoriteTeam.league} ${favoriteTeam.division}${favoriteDivisionChaser?` over ${favoriteDivisionChaser.abbr}`:''}.`:`${gamesBack(favoriteTeam,favoriteDivisionLeader)} GB in the division.`}</p></>:<p className="muted">No franchise selected.</p>}</div>

        <div className="card v3-rail-card dashboard-fandom-card"><div className="v3-rail-head"><div><span>FAN PULSE</span><h3>{isPostseason?'POSTSEASON · NMLB FAN PULSE':`Week ${seasonPulse.week} · ${seasonPulse.phase}`}</h3></div><button onClick={()=>setPage?.('fandom')}>Fandom →</button></div><div className="dashboard-fan-mood"><strong>{fanUniverse.leagueMood}</strong><span>{isPostseason?fanChatter[0]?.text||'Every series is being watched.':fanPoll.question}</span></div>{fanPoll.options.slice(0,2).map(o=><div className="dashboard-fan-poll" key={o.team.id}><b>{o.team.abbr}</b><i><em style={{width:`${o.pct}%`}}/></i><span>{o.pct}%</span></div>)}<div className="dashboard-living-wire">{(fanChatter.length?fanChatter:livingFeed).slice(0,2).map(x=><p key={x.id}><b>{x.handle||'NMLB FANS'}</b> {x.text}</p>)}</div>{featuredMerch&&<div className="dashboard-merch-ad"><small>{featuredMerch.tag}</small><strong>{featuredMerch.name}</strong><span>Visit Team Store →</span></div>}</div>

        {historicAlerts[0]&&<div className={`card v3-rail-card dashboard-extreme-card ${historicAlerts[0].live?'is-live':''}`}><div className="v3-rail-head"><div><span>{historicAlerts[0].kicker}</span><h3>{historicAlerts[0].tier} Moment</h3></div><b>{historicAlerts[0].score}/100</b></div><strong>{historicAlerts[0].headline}</strong><small>{historicAlerts[0].detail}</small></div>}
        <div className="card v3-rail-card dashboard-ballpark-card"><div className="v3-rail-head"><div><span>BALLPARK LIFE</span><h3>{ballparkLife.phase}</h3></div><button onClick={()=>setPage?.('fandom')}>Explore</button></div>{ballparkLife.events.slice(0,2).map(e=><div key={e.id} className="dashboard-ballpark-row"><b>{e.icon}</b><span><strong>{e.title}</strong><small>{e.detail}</small></span></div>)}{revengeWatch[0]&&<div className="dashboard-ballpark-row"><b>⚔️</b><span><strong>{revengeWatch[0].label}</strong><small>{revengeWatch[0].loserTeam?.abbr} remembers {revengeWatch[0].winnerTeam?.abbr}</small></span></div>}</div>
        <div className="card v3-rail-card dashboard-happening-card"><div className="v3-rail-head"><div><span>WHAT'S HAPPENING</span><h3>Universe Now</h3></div><button onClick={()=>setPage?.('fandom')}>Explore</button></div><div className="dashboard-happening-list">{(worldState.moments||[]).slice(0,4).map((m,i)=><div key={`${m.type}-${i}`}><b>{m.icon||'•'}</b><span><strong>{m.title}</strong><small>{m.detail||m.type}</small></span></div>)}{(worldState.trending||[]).slice(0,2).map(tag=><div key={tag}><b>#</b><span><strong>{tag}</strong><small>Trending around the league</small></span></div>)}</div></div>

        <div className="card v3-rail-card"><div className="v3-rail-head"><div><span>RECORD WATCH</span><h3>V3 Game Book</h3></div><button onClick={()=>setPage?.('league')}>Archive</button></div>{alerts.length?alerts.map((a,i)=><div className="v3-alert-row" key={i}><span>{a.label}</span><strong>{a.value}</strong><small>{a.detail}</small></div>):<div className="v3-empty-compact">Finalize games to unlock live game records.</div>}</div>
      </aside>
    </section>

    </>}

    {dashboardTab==='life'&&<>
    <NMLBUniverseHub data={data} teams={teams} playoffPicture={playoffPicture} />
    <LivingLeagueHome data={data} teams={teams} playoffPicture={playoffPicture} setPage={setPage} />

    <section className="dashboard-next-strip card">
      <div className="dashboard-next-label"><span>COMING UP</span><strong>Next on the franchise calendar</strong></div>
      <div className="dashboard-next-games">{upcomingSlots.length?upcomingSlots.map((slot,i)=><button type="button" key={slot.gameNumber} onClick={()=>setPage?.('fandom')} className={i===0?'next':''}><small>{i===0?'NEXT':`AFTER THAT`} · W{slot.week} {slot.weekday} · {calendarGameMeta(data,slot.gameNumber).startTime}</small><b>{scheduleEntryLabel(slot.schedule)}</b><span>{slot.promo?`${slot.promo.icon||'🎟️'} ${slot.promo.name}`:slot.dateLabel||`Game ${slot.gameNumber}`}</span></button>):<div className="dashboard-next-empty">No future franchise games are placed yet.</div>}</div>
    </section>

    {clinchedTeams.length > 0 && <section className="v3-clinch-strip"><div className="v3-section-heading compact"><div><span>POSTSEASON TICKETS PUNCHED</span><h3>Clinched</h3></div></div><div className="v3-clinch-list">{clinchedTeams.map(({team,marker})=><div className="v3-clinch-card" key={team.id}><span>{clinchLabel(marker)}</span><strong>{team.abbr}</strong><small>{team.wins}-{team.losses}</small></div>)}</div></section>}


    {!hasLiveMatchup&&gameDaySocial.phase!=='idle'&&<VisualBoundary label="Game-day social"><GameDaySocial social={gameDaySocial} compact onOpenFandom={()=>setPage?.('fandom')}/></VisualBoundary>}
    <section className="dashboard-culture-strip">
      <div className="card dashboard-around-tonight"><div className="v3-section-heading compact"><div><span>AROUND THE LEAGUE TONIGHT</span><h3>What matters elsewhere</h3></div></div>{tonightBoard.map((x,i)=><div className="dashboard-tonight-row" key={`${x.type}-${i}`}><b>{x.icon}</b><span><strong>{x.title}</strong><small>{x.detail}</small></span></div>)}</div>
      <div className="card dashboard-talking-about"><div className="v3-section-heading compact"><div><span>FANS ARE TALKING ABOUT</span><h3>Conversation Board</h3></div></div>{talkingAbout.map((x,i)=><div className="dashboard-topic-row" key={`${x.label}-${i}`}><b>{x.icon}</b><span><strong>{x.label}</strong><small>{x.detail}</small></span></div>)}</div>

    </section>

    <section className="dashboard-recent-only"><div className="card v3-recent-results"><div className="v3-section-heading compact"><div><span>SCOREBOARD</span><h3>Recent Finals</h3></div><button onClick={()=>setPage?.('league')}>Game Archive →</button></div><div className="v3-recent-list">{gameRecords.games.length?gameRecords.games.slice(0,6).map(g=><div key={g.id}><small>{g.date} · {g.gameType==='playoff'?'POST':'REG'}</small><strong>{g.away?.abbr||'AWY'} {g.awayScore} <em>–</em> {g.home?.abbr||'HME'} {g.homeScore}</strong></div>):<div className="v3-empty-compact">Season finals will appear here automatically.</div>}</div></div></section>

    <section className="card v3-opponent-book">
      <div className="v3-section-heading compact"><div><span>{activeSeason.toUpperCase()} SERIES BOOK</span><h3>{favoriteTeam?.abbr || 'Franchise'} vs Opponents</h3></div><MiniPill>{opponentRows.reduce((sum,row)=>sum+row.games,0)} scored games</MiniPill></div>
      {opponentRows.length ? <div className="v3-opponent-scroll"><div className="v3-opponent-head"><span>Opponent</span><span>Record</span><span>Runs</span><span>Diff</span><span>Home</span><span>Away</span><span>Last</span></div>{opponentRows.map((row)=>{const diff=row.runsFor-row.runsAgainst;return <div className="v3-opponent-row" key={row.opponent.id}><div className="v3-opponent-team"><strong>{row.opponent.abbr}</strong><small>{row.opponent.city} {row.opponent.name}</small></div><strong className={row.wins>row.losses?'positive':row.losses>row.wins?'negative':''}>{row.wins}-{row.losses}</strong><span>{row.runsFor}-{row.runsAgainst}</span><span className={diff>0?'positive':diff<0?'negative':''}>{diff>0?'+':''}{diff}</span><span>{row.homeWins}-{row.homeLosses}</span><span>{row.awayWins}-{row.awayLosses}</span><span className={row.last?.won?'positive':'negative'}>{row.last?`${row.last.won?'W':'L'} ${row.last.runsFor}-${row.last.runsAgainst}`:'—'}</span></div>})}</div> : <div className="v3-opponent-empty"><strong>Your {activeSeason} matchup book starts with the first final.</strong><span>Every finalized scored game will automatically add the opponent, series record, runs for/against, home/away split and latest result here.</span></div>}
    </section>
    </>}
  </div>;
}
