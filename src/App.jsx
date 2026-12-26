import {scheduledLook} from './utils/ballparkAppearance';
import {normalizeSeasonCalendar as uniformCalendar,calendarNumbers as uniformCalendarNumbers,isCalendarAnchorGame as uniformAnchor,anchorRegularFinals as uniformFinals} from './utils/seasonCalendarUtils';
import FeatureNavigation,{FeatureGuide} from './components/FeatureNavigation';
import {findDestination} from './utils/navigationCatalog';
import {IntegrityChecker} from './components/LegacyAudit';
import AnniversaryEmblem from './components/AnniversaryEmblem';
import {appendReport} from './utils/commentaryReport';
import {EditorialPublisher} from './components/DailyEditorialDesk';
import {Briefing} from './components/MemoryDesk'
import {Checkpoints} from './components/CommissionerMemory'
import LeagueStation from './components/LeagueStation';
import {crowdSeats,seatedTarget} from './utils/crowdExperience';
import {buildGameConditions} from './utils/ballparkLifeUtils';
import {initializeClock,advanceClock,lockRaffle} from './utils/ballparkDay';
import {CommissionerHome} from './components/CalendarHome';
import {resolveRunnerDraft,defaultTarget,highlightSide,HIGHLIGHTS} from './utils/playChoreography';
import {ERROR_TYPES,ERROR_REACH,RUNNER_ONLY_PLAYS,PICKOFF_OUTS,unusualPlayLabels,unusualPlayIssue,applyUnusualPlay} from './utils/unusualPlays.js';
import {addStrikeout} from './utils/ballparkCulture';
import OperationsCenter, {LeagueNotices} from './pages/OperationsCenter';
import {trackOperations,rivalryProfile,liveOperations} from './utils/leagueOperations';
import {resolveBroadcastTheme,broadcastThemeStyle} from './utils/broadcastThemeUtils';
import NetworkCommercial from './components/NetworkCommercial';
import {livingCampaignAds} from './utils/livingBallpark';
import FanWirePublisher from './components/FanWirePublisher';
import {FranchiseLife,HistoryFeed} from './components/MakingHistoryDesk';
import LeaguePulseDesk from './components/LeaguePulseDesk';
import NetworkHome from './pages/NetworkHome';

import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import "./App.css";
import DashboardPage from "./pages/DashboardPage";
import LivePage from "./pages/LivePage";
import DailyPage from "./pages/DailyPage";
import BracketPage from "./pages/BracketPage";
import StandingsPage from "./pages/StandingsPage";
import QuickPage from "./pages/QuickPage";
import HistoryPage from "./pages/HistoryPage";
import NewsPage from "./pages/NewsPage";
import V4CenterPage from "./pages/V4CenterPage";
import FandomPage from "./pages/FandomPage";
import ModeratorHubPage from "./pages/ModeratorHubPage";
import LeagueHubPage from "./pages/LeagueHubPage";
import BracketAdminPage from "./pages/BracketAdminPage";
import AdminPage from "./pages/AdminPage";
import {
  CONTROL_PASSWORD, DAILY_ROWS, MAX_HISTORY, MAX_PLAY_LOG, POSITION_OPTIONS,
  SEASON_LENGTH, WILD_CARD_TEAMS_PER_LEAGUE
} from "./config/constants";
import {
  getAvailableLooks, getPostseasonColorsByAbbr, getTeamColorsByAbbr
} from "./config/teamColors";
import {
  advancePlayoffWinner, defaultBracketSeries, defaultPlayoffBracket,
  getPlayoffSeries, getWinsNeededForSeries, makeSafePlayoffBracket, setPlayoffSeries
} from "./utils/playoffUtils";
import {
  addPitchToCurrentPitcher, defaultCurrentGame, defaultData, defaultFieldState, emptyDailyRow, getInitialData,
  makeSafeGame, safeCloneSnapshot
} from "./utils/gameState";
import {
  formatGamesBack, gamesBack, gamesBackRaw, gamesRemaining, getLastNameSortValue, getPlayoffMarker,
  getWildcardMarker, pct, sortStandingsTeams, sortTeams, teamLabel,
  teamOptionLabel, wildCardGamesBack, winningPctValue
} from "./utils/standingsUtils";
import { getDisplayGameState, getVisibleInnings, renderInningCell } from "./utils/gameDisplay";
import { BaseDiamond, ChallengeBars, CountControls } from "./components/GameWidgets";
import WorldPulseRibbon from './components/WorldPulseRibbon';
import usePersistence from "./hooks/usePersistence";
import {prepareSeasonPlan,preparationStatus} from "./utils/seasonPreparation";
import OpeningDayWelcome from "./components/OpeningDayWelcome";
import useAwardsBroadcast from "./hooks/useAwardsBroadcast";
import NMLBAwardsShow from "./components/NMLBAwardsShow";
import createAdminActions from "./actions/createAdminActions";
import createSeasonActions from "./actions/createSeasonActions";
import createPlayoffController from "./controllers/createPlayoffController";
import createDailyResultsController from "./controllers/createDailyResultsController";
import createGameFinalizationController from "./controllers/createGameFinalizationController";
import { currentSeasonDay, isCalendarAnchorGame } from "./utils/seasonCalendarUtils";
import { buildChronicleSnapshot, getChronicleWeek } from "./utils/seasonChronicleUtils";
import { buildPlayoffPictureFromTeams } from "./utils/v65LifeUtils";
import { getCurrentGameNight } from "./utils/gameNightUtils";

export default function App() {
  const [data, setData] = useState(getInitialData);
  const [page, setPageRaw] = useState("dashboard");
  const [featureRoute,setFeatureRoute]=useState({page:'dashboard',sub:null,serial:0});
  const [reportedSub,setReportedSub]=useState(null);
  const setPage=useCallback(next=>{setPageRaw(next);setFeatureRoute(r=>({page:next,sub:null,serial:r.serial+1}));setReportedSub(null)},[]);
  const reportFeatureSub=useCallback((key,sub)=>setReportedSub(old=>old?.page===key&&old?.sub===sub?old:{page:key,sub}),[]);
  const [newTeam, setNewTeam] = useState({ city: "", name: "", abbr: "", league: "AL", division: "East" });
  const [newPlayer, setNewPlayer] = useState({ teamId: "", name: "", number: "" });
  const [playInput, setPlayInput] = useState("");
  const [fielderName, setFielderName] = useState("");
  const [selectedAdminTeamId, setSelectedAdminTeamId] = useState("");
  const [selectedDeletePlayerId, setSelectedDeletePlayerId] = useState("");
  const [playMode, setPlayMode] = useState("hits");
  const [bulkResultsInput, setBulkResultsInput] = useState("");
  const [bulkWarnings, setBulkWarnings] = useState([]);
  const [inningBanner, setInningBanner] = useState("");
  const [controlPasswordInput, setControlPasswordInput] = useState("");
  const [controlsUnlocked, setControlsUnlocked] = useState(false);
  const playerNameInputRef = useRef(null);
const [prevScore, setPrevScore] = useState({ away: 0, home: 0 });
const [scoreFlashSide, setScoreFlashSide] = useState(null);
const [bigMomentBanner, setBigMomentBanner] = useState("");
const bigMomentTimerRef = useRef(null);
const scoreFlashTimerRef = useRef(null);
const lastSeenBigMomentIdRef = useRef(0);
const hasInitializedBigMomentRef = useRef(false);
const [winningPitcherId, setWinningPitcherId] = useState("");
const [losingPitcherId, setLosingPitcherId] = useState("");
const [selectedPlayoffSeriesId, setSelectedPlayoffSeriesId] = useState("al_wc1");
const [playoffAwayScore, setPlayoffAwayScore] = useState("");
const [playoffHomeScore, setPlayoffHomeScore] = useState("");
const [recentlyUpdatedTeamId, setRecentlyUpdatedTeamId] = useState("");
const recentlyUpdatedTimerRef = useRef(null);
const fieldBallResetTimerRef = useRef(null);
const [expandedHistorySeasonIds, setExpandedHistorySeasonIds] = useState([]);
const chronicleAutoKeyRef = useRef("");


  const {
    syncTeamsToFirebase,
    syncPlayersToFirebase,
    syncCurrentGameToFirebase,
    syncLastFinalGameToFirebase,
    syncAllDataToFirebase,
    syncPlayoffBracketToFirebase,
    syncSeasonHistoryToFirebase,
    syncDailyResultsRowsToFirebase,
    syncLeagueExtrasToFirebase,
    syncGamesToFirebase,
    syncActiveSeasonNameToFirebase, syncSeasonResetToFirebase, syncHistoryRepair,
  } = usePersistence({ data, setData });
  const awardsBroadcast=useAwardsBroadcast({data,controlsUnlocked,setData,syncLeagueExtrasToFirebase});
  const prepareUpcomingSeason=async()=>{
    if(!controlsUnlocked||!awardsBroadcast.offseason||awardsBroadcast.active)return;
    const status=preparationStatus(data);
    const name=window.prompt('Upcoming season name (keeps dates, matchups and promotions; old games stay in history):',status.proposed);
    if(name===null)return;
    const plan=prepareSeasonPlan(data,name);
    if(plan.error){window.alert(plan.error);return;}
    if(!window.confirm(`Prepare ${plan.name} while staying in the offseason? No games, player totals or archives will be deleted.`))return;
    const transient=defaultCurrentGame();
    if(!(await syncSeasonResetToFirebase({activeSeasonName:plan.name,leagueExtras:plan.extras,currentGame:transient,lastFinalGame:null}))){window.alert('Preparation was not saved. Check the database connection.');return;}
    setData(p=>({...p,activeSeasonName:plan.name,leagueExtras:plan.extras,currentGame:transient,lastFinalGame:null}));
  };
  const renameActiveSeason=async()=>{if(!controlsUnlocked||awardsBroadcast.active)return;const current=data.activeSeasonName||"Season 4";const name=window.prompt("Active season name (does not reset stats):",current);if(!name?.trim()||name.trim()===current)return;const clean=name.trim();if((data.teams||[]).some(t=>Number(t.wins||0)+Number(t.losses||0)>0)&&!window.confirm("Current team records are not empty. Rename the active season without resetting them?"))return;if(!(await syncActiveSeasonNameToFirebase(clean))){window.alert("Season name could not be saved. Try again after checking your connection.");return;}setData(prev=>({...prev,activeSeasonName:clean}));};

  useEffect(() => {
    if (!inningBanner) return;
    const timeout = setTimeout(() => setInningBanner(""), 20000);
    return () => clearTimeout(timeout);
  }, [inningBanner]);

  useEffect(() => {
    if (!selectedAdminTeamId && data.teams.length) setSelectedAdminTeamId(data.teams[0].id);
    if (selectedAdminTeamId && !data.teams.find((t) => t.id === selectedAdminTeamId)) {
      setSelectedAdminTeamId(data.teams[0]?.id || "");
    }
  }, [data.teams, selectedAdminTeamId]);

  useEffect(() => {
  setSelectedDeletePlayerId((current) => (current ? "" : current));
}, [selectedAdminTeamId]);

  useEffect(() => {
    const saved = sessionStorage.getItem("franchise_controls_unlocked");
    if (saved === "true") setControlsUnlocked(true);
  }, []);

  useEffect(() => {
    sessionStorage.setItem("franchise_controls_unlocked", controlsUnlocked ? "true" : "false");
  }, [controlsUnlocked]);

  useEffect(() => {
    if (!controlsUnlocked && protectedPages.includes(page)) {
      setPage("dashboard");
    }
  }, [controlsUnlocked, page]);

  const teams = useMemo(() => (data.teams || []).filter(
  (team) => team && team.id && team.abbr
), [data.teams]);

const players = useMemo(() => (data.players || []).filter(Boolean), [data.players]);

const sortedTeams = [...teams].sort((a, b) => {
  const abbrCompare = String(a.abbr || "").localeCompare(String(b.abbr || ""));
  if (abbrCompare !== 0) return abbrCompare;

  return String(a.name || "").localeCompare(String(b.name || ""));
});

const numberedTeams = sortedTeams.map((team, index) => ({
  ...team,
  listNumber: index + 1,
}));

const teamNumberLookup = Object.fromEntries(
  numberedTeams.map((team) => [String(team.listNumber), team.id])
);

const teamAbbrLookup = Object.fromEntries(
  numberedTeams
    .filter((team) => team && team.abbr && team.id)
    .map((team) => [String(team.abbr).toUpperCase(), team.id])
);
  const currentGame = makeSafeGame(data.currentGame);
  const protectedPages = ["live", "daily", "quick", "admin", "bracketAdmin", "office", "integrity"];
  const navigateFeature=id=>{const d=findDestination(id);if(!d||(d.restricted&&!controlsUnlocked))return;setPageRaw(d.page);setFeatureRoute(r=>({page:d.page,sub:d.sub,id:d.id,serial:r.serial+1}));setReportedSub(null)};
const bestRunDiff = [...teams].sort((a, b) => (b.runDiff || 0) - (a.runDiff || 0))[0];

const topRunsScored = [...teams].sort((a, b) => (b.runsScored || 0) - (a.runsScored || 0))[0];

const bestRunsAllowed = [...teams]
  .filter((team) => Number(team.runsAllowed || 0) > 0)
  .sort((a, b) => (a.runsAllowed || 0) - (b.runsAllowed || 0))[0];

const longestWinStreak = [...teams]
  .filter((team) => String(team.streak || "").startsWith("W"))
  .sort((a, b) => Number(String(b.streak).slice(1)) - Number(String(a.streak).slice(1)))[0];

const longestLossStreak = [...teams]
  .filter((team) => String(team.streak || "").startsWith("L"))
  .sort((a, b) => Number(String(b.streak).slice(1)) - Number(String(a.streak).slice(1)))[0];



  const awayTeam = teams.find((t) => t.id === currentGame.awayTeamId);
  const homeTeam = teams.find((t) => t.id === currentGame.homeTeamId);
  const liveAwayLooks = getAvailableLooks(awayTeam?.abbr);
  const liveHomeLooks = getAvailableLooks(homeTeam?.abbr);
  const awayColors = getTeamColorsByAbbr(
    awayTeam?.abbr,
    currentGame.awayLook?.mode || "primary",
    currentGame.awayLook?.index || 0
  );
  const homeColors = getTeamColorsByAbbr(
    homeTeam?.abbr,
    currentGame.homeLook?.mode || "primary",
    currentGame.homeLook?.index || 0
  );
  const liveAwayLookLabel =
    liveAwayLooks.find(
      (look) =>
        look.mode === (currentGame.awayLook?.mode || "primary") &&
        look.index === (currentGame.awayLook?.index || 0)
    )?.label || "Primary";
  const liveHomeLookLabel =
    liveHomeLooks.find(
      (look) =>
        look.mode === (currentGame.homeLook?.mode || "primary") &&
        look.index === (currentGame.homeLook?.index || 0)
    )?.label || "Primary";
const awayRoster = [...players.filter((p) => p.teamId === currentGame.awayTeamId)].sort((a, b) => getLastNameSortValue(a.name).localeCompare(getLastNameSortValue(b.name)) || a.name.localeCompare(b.name)); 
 const homeRoster = [...players.filter((p) => p.teamId === currentGame.homeTeamId)].sort((a, b) => getLastNameSortValue(a.name).localeCompare(getLastNameSortValue(b.name)) || a.name.localeCompare(b.name));
  const selectedAdminTeam = teams.find((t) => t.id === selectedAdminTeamId);
  const selectedAdminRoster = [...players.filter((p) => p.teamId === selectedAdminTeamId)].sort((a, b) => getLastNameSortValue(a.name).localeCompare(getLastNameSortValue(b.name)) || a.name.localeCompare(b.name));

  const currentAwayBatter = awayRoster.find((p) => p.id === currentGame.awayLineup[currentGame.awayBatterIndex]);
  const currentHomeBatter = homeRoster.find((p) => p.id === currentGame.homeLineup[currentGame.homeBatterIndex]);
  const usedAwayPitchers = [...new Set([
  ...currentGame.awayPitcherHistory,
  currentGame.awayPitcherId,
])]
  .filter(Boolean)
  .map((id) => awayRoster.find((player) => player.id === id))
  .filter(Boolean);

const usedHomePitchers = [...new Set([
  ...currentGame.homePitcherHistory,
  currentGame.homePitcherId,
])]
  .filter(Boolean)
  .map((id) => homeRoster.find((player) => player.id === id))
  .filter(Boolean);

const usedGamePitchers = [
  ...usedAwayPitchers.map((player) => ({
    ...player,
    labelTeam: awayTeam?.abbr || "Away",
  })),
  ...usedHomePitchers.map((player) => ({
    ...player,
    labelTeam: homeTeam?.abbr || "Home",
  })),
];
  const currentAwayPitcher = awayRoster.find((p) => p.id === currentGame.awayPitcherId);
  const currentHomePitcher = homeRoster.find((p) => p.id === currentGame.homePitcherId);
  const currentBatter = currentGame.half === "Top" ? currentAwayBatter : currentHomeBatter;
  const onDeckBatter = currentGame.half === "Top"
  
    ? awayRoster.find((p) => p.id === currentGame.awayLineup[(currentGame.awayBatterIndex + 1) % 9])
    : homeRoster.find((p) => p.id === currentGame.homeLineup[(currentGame.homeBatterIndex + 1) % 9]);
    const battingSide = currentGame.half === "Top" ? "away" : "home";
const nextBattingSide = battingSide === "away" ? "home" : "away";


const battingTeam = battingSide === "away" ? awayTeam : homeTeam;
const battingRoster = battingSide === "away" ? awayRoster : homeRoster;
const battingLineup = battingSide === "away" ? currentGame.awayLineup : currentGame.homeLineup;
const battingIndex = battingSide === "away" ? currentGame.awayBatterIndex : currentGame.homeBatterIndex;
const battingBaseColors = getPostseasonColorsByAbbr(battingTeam?.abbr);
const nextBattingTeam = nextBattingSide === "away" ? awayTeam : homeTeam;
const nextBattingRoster = nextBattingSide === "away" ? awayRoster : homeRoster;
const nextBattingLineup = nextBattingSide === "away" ? currentGame.awayLineup : currentGame.homeLineup;
const nextBattingIndex = nextBattingSide === "away" ? currentGame.awayBatterIndex : currentGame.homeBatterIndex;

const battingLineupPlayers = battingLineup
  .map((playerId, index) => ({
    player: battingRoster.find((player) => player.id === playerId),
    index,
  }))
  .filter((item) => item.player);

const dueUpBatters = [0, 1, 2]
  .map((offset) => {
    const lineupIndex = (nextBattingIndex + offset) % 9;
    const playerId = nextBattingLineup[lineupIndex];
    const player = players.find((player) => player.id === playerId);

    return player
      ? {
          player,
          orderNumber: lineupIndex + 1,
        }
      : null;
  })
  .filter(Boolean);
  const fieldingPitcher = currentGame.half === "Top" ? currentHomePitcher : currentAwayPitcher;
  const displayGameState = getDisplayGameState(currentGame, inningBanner);
  const combinedCountText = `${currentGame.balls}-${currentGame.strikes}, ${currentGame.outs} outs`;

  const isPlayoffLiveGame = (currentGame.gameType || "regular") === "playoff";

const liveLeaderClass =
  Number(currentGame.awayScore || 0) === Number(currentGame.homeScore || 0)
    ? "scorebug-tied"
    : Number(currentGame.awayScore || 0) > Number(currentGame.homeScore || 0)
      ? "scorebug-away-leading"
      : "scorebug-home-leading";
const awayPostseasonColors = getPostseasonColorsByAbbr(awayTeam?.abbr);
const homePostseasonColors = getPostseasonColorsByAbbr(homeTeam?.abbr);

const playoffBroadcastVars = {
  "--away-main": awayPostseasonColors.main,
  "--away-alt": awayPostseasonColors.alt,
  "--away-border": awayPostseasonColors.border,
  "--home-main": homePostseasonColors.main,
  "--home-alt": homePostseasonColors.alt,
  "--home-border": homePostseasonColors.border,
};



  function cycleLiveLook(side) {
    if (side === "away") {
      const looks = getAvailableLooks(awayTeam?.abbr);
      const currentIndex = looks.findIndex(
        (look) =>
          look.mode === (currentGame.awayLook?.mode || "primary") &&
          look.index === (currentGame.awayLook?.index || 0)
      );
      const nextLook = looks[(currentIndex + 1 + looks.length) % looks.length] || looks[0];
      updateCurrentGame("awayLook", { mode: nextLook.mode, index: nextLook.index });
      return;
    }

    const looks = getAvailableLooks(homeTeam?.abbr);
    const currentIndex = looks.findIndex(
      (look) =>
        look.mode === (currentGame.homeLook?.mode || "primary") &&
        look.index === (currentGame.homeLook?.index || 0)
    );
    const nextLook = looks[(currentIndex + 1 + looks.length) % looks.length] || looks[0];
    updateCurrentGame("homeLook", { mode: nextLook.mode, index: nextLook.index });
  }
useEffect(() => {
  const incomingMomentId = Number(currentGame.bigMomentId || 0);

  if (!incomingMomentId) {
    hasInitializedBigMomentRef.current = true;
    return;
  }

  if (!hasInitializedBigMomentRef.current) {
    hasInitializedBigMomentRef.current = true;
    lastSeenBigMomentIdRef.current = incomingMomentId;
    return;
  }

  if (incomingMomentId === lastSeenBigMomentIdRef.current) {
    return;
  }

  lastSeenBigMomentIdRef.current = incomingMomentId;

  if (currentGame.bigMomentText) {
    triggerBigMoment(
      currentGame.bigMomentText,
      currentGame.bigMomentSide || "neutral",
      false
    );
  }
}, [currentGame.bigMomentId]);
useEffect(() => {
  if (currentGame.awayScore !== prevScore.away) {
    setScoreFlashSide("away");
    setTimeout(() => setScoreFlashSide(null), 400);
  }

  if (currentGame.homeScore !== prevScore.home) {
    setScoreFlashSide("home");
    setTimeout(() => setScoreFlashSide(null), 400);
  }

  setPrevScore({
    away: currentGame.awayScore,
    home: currentGame.homeScore,
  });
}, [currentGame.awayScore, currentGame.homeScore]);


  function goToPage(nextPage) {
    if (!controlsUnlocked && protectedPages.includes(nextPage)) {
      setPage("dashboard");
      return;
    }
    setPage(nextPage);
  }

  function unlockControls() {
    if (controlPasswordInput === CONTROL_PASSWORD) {
      setControlsUnlocked(true);
      setControlPasswordInput("");
      return;
    }
    window.alert("Incorrect password.");
  }

  function lockControls() {
    setControlsUnlocked(false);
    setPage("dashboard");
  }

  const standings = useMemo(() => {
    const grouped = {};
    for (const team of teams) {
      const key = `${team.league}-${team.division}`;
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(team);
    }
    Object.keys(grouped).forEach((key) => {
      grouped[key] = sortTeams(grouped[key]);
    });
    return grouped;
  }, [teams]);

  

  const memoPlayoffPicture=useMemo(()=>buildPlayoffPictureFromTeams({leagues:data.leagues,divisions:data.divisions},teams),[data.leagues,data.divisions,teams]);
  const {
    playoffPicture, playoffBracket, playoffSeriesOptions, playoffRoundName,
    playoffGameNumber, playoffGameTitle, isPlayoffGame, selectedLivePlayoffSeries,
    selectedLivePlayoffSeriesOption, selectedLivePlayoffSeriesLabel,
    liveTeamRecordLabel, gameTeamRecordLabel, teamById, teamAbbr,
    playoffSeriesDropdownLabel, playoffSeedForTeam, seriesStatusText,
    initializeBracketFromCurrentSeeds, bumpPlayoffScore, resetSelectedPlayoffSeries,
    addPlayoffGameResult, renderBracketSeries,
  } = createPlayoffController({
    data, teams, currentGame, setData, selectedPlayoffSeriesId, playoffAwayScore, playoffPictureOverride:memoPlayoffPicture,
    playoffHomeScore, setPlayoffAwayScore, setPlayoffHomeScore,
    syncPlayoffBracketToFirebase, syncGamesToFirebase, syncLeagueExtrasToFirebase,
  });

  useEffect(() => {
    const { completedWeek } = getChronicleWeek(data, teams);
    if (!completedWeek) return;
    const extras = data.leagueExtras || {};
    const snapshots = extras.chronicleSnapshots || [];
    const season = data.activeSeasonName || 'Season 4';
    const autoKey = `${season}-${completedWeek}`;
    if (snapshots.some((s) => s?.type === 'weekly' && s?.season === season && Number(s?.week) === Number(completedWeek))) { chronicleAutoKeyRef.current = autoKey; return; }
    if (chronicleAutoKeyRef.current === autoKey) return;
    chronicleAutoKeyRef.current = autoKey;
    const draft = buildChronicleSnapshot(data, teams, playoffPicture, { week: completedWeek, type: 'weekly', status: 'draft', label: `${season} · Week ${completedWeek}` });
    const nextExtras = { ...extras, chronicleSnapshots: [draft, ...snapshots].slice(0,120) };
    syncLeagueExtrasToFirebase(nextExtras);
    setData((prev) => ({ ...prev, leagueExtras: nextExtras }));
  }, [data.activeSeasonName, data.games?.length, data.leagueExtras?.seasonCalendar, teams, playoffPicture, syncLeagueExtrasToFirebase]);

  function commitGameUpdate(mutator, playerMutator = null) {
  setData((prev) => {
    const game = makeSafeGame(prev.currentGame);
    const next = safeCloneSnapshot(game);

    next.history = [
      ...(game.history || []).slice(-(MAX_HISTORY - 1)),
      safeCloneSnapshot(game),
    ];

    mutator(next, prev);
    Object.assign(next,appendReport(game,next));
    Object.assign(next,advanceClock(game,next));
    if(next.homeTeamId&&next.awayTeamId&&next.status!=="Not Started") Object.assign(next,trackOperations(prev,next));
    if(next.ballparkPlan&&!next.dayRaffle&&(/^End 8$/i.test(next.inningStatus||'')||Number(next.inning)>8)){const ops=liveOperations(next.ballparkPlan,next);const seats=crowdSeats(next.ballparkPlan).filter(seat=>seatedTarget(seat,next.ballparkPlan,ops));next.dayRaffle=lockRaffle(next.ballparkPlan,next,seats);}
    next.playLog = (next.playLog || []).slice(0, MAX_PLAY_LOG);

    const nextPlayers = playerMutator ? playerMutator(prev.players || [], next, prev) : prev.players;
    syncCurrentGameToFirebase(next);
    if (playerMutator && nextPlayers !== prev.players) syncPlayersToFirebase(nextPlayers);

    return playerMutator ? { ...prev, currentGame: next, players: nextPlayers } : { ...prev, currentGame: next };
  });
}

  function setBanner(message) {
    setInningBanner(message);
  }

  function clearBanner() {
    if (inningBanner) setInningBanner("");
  }

  function clearCount(next) {
    next.balls = 0;
    next.strikes = 0;
  }

  function clearCountAndOuts(next) {
    next.balls = 0;
    next.strikes = 0;
    next.outs = 0;
  }

  function stepBatter(next) {
    if (next.half === "Top") next.awayBatterIndex = (next.awayBatterIndex + 1) % 9;
    else next.homeBatterIndex = (next.homeBatterIndex + 1) % 9;
  }

  function addRunsToLineScore(next, side, runs) {
    if (!runs) return;
    const inningIndex = Math.max(0, next.inning - 1);
    if (side === "away") next.awayInnings[inningIndex] = (next.awayInnings[inningIndex] || 0) + runs;
    else next.homeInnings[inningIndex] = (next.homeInnings[inningIndex] || 0) + runs;
  }

  function scoreRuns(next, runs) {
    if (!runs) return;
    const previousAwayScore = Number(next.awayScore || 0);
    const previousHomeScore = Number(next.homeScore || 0);

    if (next.half === "Top") {
      next.awayScore += runs;
      addRunsToLineScore(next, "away", runs);
      // Any away-team scoring means a previously armed walk-off candidate is no longer valid.
      next.walkoffCandidate = false;
    } else {
      next.homeScore += runs;
      addRunsToLineScore(next, "home", runs);

      // A real walk-off only happens when the home team actually TAKES the lead
      // in the bottom of the 9th or later. Merely finalizing a normal home win
      // while the UI still says Bottom 9 is not enough.
      if (
        Number(next.inning || 0) >= 9 &&
        previousHomeScore <= previousAwayScore &&
        Number(next.homeScore || 0) > Number(next.awayScore || 0)
      ) {
        next.walkoffCandidate = true;
      }
    }
  }

  function recordHit(next) {
    if (next.half === "Top") next.awayHits += 1;
    else next.homeHits += 1;
  }

  function recordError(next) {
    if (next.half === "Top") next.homeErrors += 1;
    else next.awayErrors += 1;
  }

  function finishHalfInning(next) {
    const wasTop = next.half === "Top";
    const statusText = wasTop ? `Mid ${next.inning}` : `End ${next.inning}`;
    clearCountAndOuts(next);
    next.bases = { first: false, second: false, third: false };
    next.inningStatus = statusText;
    next.fieldState={...next.fieldState,breakPresentationAt:Date.now()};
    setBanner(statusText);
    if (wasTop) {
      next.half = "Bottom";
    } else {
      next.half = "Top";
      next.inning += 1;
    }
  }

  function maybeAdvanceHalfInning(next) {
    if (next.outs >= 3) finishHalfInning(next);
  }

  function setGameInterruption(reason) {
    if (!controlsUnlocked) return;
    setData(prev => {
      const game=prev.currentGame;
      if (!game?.homeTeamId || !game?.awayTeamId || !['Live','Delay'].includes(game.status)) return prev;
      const next=makeSafeGame({...game,status:reason?'Delay':'Live',delayReason:reason||'',fieldState:{...game.fieldState,interruptionAt:reason?(game.status==='Delay'&&game.delayReason===reason&&game.fieldState?.interruptionAt?game.fieldState.interruptionAt:Date.now()):0}});
      Object.assign(next,appendReport(game,next));
      syncCurrentGameToFirebase(next);
      return {...prev,currentGame:next};
    });
  }
  function applyUniformTraditions(state,game){
    const config=state.leagueExtras?.ballparkAppearance;if(!config||!game.homeTeamId||!game.awayTeamId||game.gameType==='playoff'||game.status==='Final')return game;
    const n=Number(game.seasonGameNumber)||(uniformAnchor(game,state,state.teams)?uniformFinals(state,state.teams).length+1:0);
    const slot=Number.isInteger(game.leagueSlot)?game.leagueSlot:n?uniformCalendar(state).findIndex(c=>uniformCalendarNumbers(c).includes(n)):-1;
    if(slot<0)return game;const next={...game};
    for(const side of ['home','away']){const key=side+'Look',club=(state.teams||[]).find(t=>t.id===game[side+'TeamId']),existing=game[key],rule=scheduledLook(config,club?.abbr,slot,side==='home',game);if(!game[key+'Manual']&&(!existing||existing.mode==='primary'||game[key+'Automatic'])){if(rule){next[key]=rule;next[key+'Automatic']=true;}else if(game[key+'Automatic']){next[key]={mode:'primary',index:0};next[key+'Automatic']=false;}}}
    return next;
  }
  function updateCurrentGame(field, value) {
  clearBanner();

  setData((prev) => {
    let nextGame = makeSafeGame({
      ...prev.currentGame,
      inningStatus: "",
      [field]: value,
    });

    if(field==="homeLook"||field==="awayLook"){nextGame[field+"Manual"]=true;nextGame[field+"Automatic"]=false;}
    if (field === "awayTeamId") {
      nextGame.awayLook = { mode: "primary", index: 0 };nextGame.awayLookManual=false;nextGame.awayLookAutomatic=false;
    }

    if (field === "homeTeamId") {
      nextGame.homeLook = { mode: "primary", index: 0 };nextGame.homeLookManual=false;nextGame.homeLookAutomatic=false;
    }

    if ((field === "awayTeamId" || field === "homeTeamId") && nextGame.awayTeamId && nextGame.homeTeamId && ["Not Started", ""].includes(nextGame.status || "")) {
      nextGame.status = "Warmup";
      nextGame.delayReason = "";
    }
    if (field === "status" && value === "Delay" && !nextGame.delayReason) nextGame.delayReason = "Weather Delay";
    if (field === "status" && value !== "Delay") nextGame.delayReason = "";

    if (['awayTeamId','homeTeamId'].includes(field) && prev.currentGame?.[field]!==value) {
      nextGame.dayClock=null; nextGame.dayRaffle=null; nextGame.specialRecognition=null; nextGame.strikeoutWall=[]; nextGame.ballparkSessionId=crypto.randomUUID(); nextGame.ballparkGatesAt=Date.now(); nextGame.ballparkPlan=null; nextGame.ballparkStartedAt=0; nextGame.ballparkFinalAt=0; nextGame.ballparkDeparture=null; nextGame.ballparkPeak=0;
    }
    if (nextGame.status==='Live' && !nextGame.dayClock && nextGame.homeTeamId && nextGame.awayTeamId) { const conditions=buildGameConditions(prev,nextGame,(prev.teams||[]).find(t=>t.id===nextGame.homeTeamId),(prev.teams||[]).find(t=>t.id===nextGame.awayTeamId)); nextGame=initializeClock(nextGame,nextGame.scheduledFirstPitch||conditions?.startTime||(conditions?.firstPitch==='Day game'?'13:05':conditions?.firstPitch==='Late afternoon'?'16:05':'19:05')); }
    if (['awayTeamId','homeTeamId','seasonGameNumber','leagueSlot','status'].includes(field)&&['Not Started','Warmup'].includes(prev.currentGame.status||'Not Started')) nextGame=applyUniformTraditions(prev,nextGame);
    if (nextGame.homeTeamId && nextGame.awayTeamId && nextGame.status!=='Not Started') nextGame=trackOperations(prev,nextGame);
    syncCurrentGameToFirebase(nextGame);

    return { ...prev, currentGame: nextGame };
  });
}

  function setLiveGameField(field, value) {
  clearBanner();

  commitGameUpdate((next) => {
    next.inningStatus = "";
    next[field] = value;
  });
}

function adjustLiveInning(amount) {
  clearBanner();

  commitGameUpdate((next) => {
    next.inningStatus = "";
    next.inning = Math.max(1, Number(next.inning || 1) + amount);
  });
}

function setLiveHalf(half) {
  if (currentGame.status === 'Delay') return;
  clearBanner();

  commitGameUpdate((next) => {
    next.half = half;
    next.inningStatus = "";
  });
}

function setMidEndInningStatus() {
  if (currentGame.status === 'Delay') return;
  commitGameUpdate((next) => {
    const isTop = next.half === "Top";
    const statusText = isTop ? `Mid ${next.inning}` : `End ${next.inning}`;

    next.inningStatus = statusText;
    next.fieldState={...next.fieldState,breakPresentationAt:Date.now()};
    next.balls = 0;
    next.strikes = 0;
    next.outs = 0;
    next.bases = { first: false, second: false, third: false };

    setBanner(statusText);
  });
}

function toggleOutDot(targetOuts) {
  if (currentGame.status === 'Delay') return;
  clearBanner();

  commitGameUpdate((next) => {
    next.inningStatus = "";

    if (next.outs === targetOuts) {
      next.outs = Math.max(0, targetOuts - 1);
    } else {
      next.outs = targetOuts;
    }

    clearCount(next);
  });
}

function resetBallStrikeCount() {
  clearBanner();

  commitGameUpdate((next) => {
    next.inningStatus = "";
    next.balls = 0;
    next.strikes = 0;
  });
}

function resetLiveCountAndBases() {
  clearBanner();

  commitGameUpdate((next) => {
    next.inningStatus = "";
    next.balls = 0;
    next.strikes = 0;
    next.outs = 0;
    next.bases = { first: false, second: false, third: false };
  });
}

  function changePitcher(side, pitcherId) {
  clearBanner();
  commitGameUpdate((next) => {
    next.inningStatus = "";
    if (side === "away") {
      if (next.awayPitcherId && next.awayPitcherId !== pitcherId) next.awayPitcherHistory = [...next.awayPitcherHistory, next.awayPitcherId];
      next.awayPitcherId = pitcherId;
      next.awayPitchCount = 0;
    } else {
      if (next.homePitcherId && next.homePitcherId !== pitcherId) next.homePitcherHistory = [...next.homePitcherHistory, next.homePitcherId];
      next.homePitcherId = pitcherId;
      next.homePitchCount = 0;
    }
  });
}

  function updateBases(base) {
  if (currentGame.status === 'Delay') return;
  clearBanner();

  commitGameUpdate((next) => {
    next.inningStatus = "";
    const isTurningOn = !next.bases?.[base];
    const fieldState = {
      ...defaultFieldState(),
      ...(next.fieldState || {}),
      ball: { ...defaultFieldState().ball, ...(next.fieldState?.ball || {}) },
    };

    next.bases = {
      ...next.bases,
      [base]: isTurningOn,
    };

    fieldState.runnerEvent = isTurningOn
      ? {
          id: Date.now(),
          from: "home",
          to: base,
          side: next.half === "Top" ? "away" : "home",
          scored: false,
          source: "base-toggle",
        }
      : null;
    fieldState.manualRunnerOverride = true;
    next.fieldState = fieldState;
  });
}

function moveFieldRunner(origin, destination) {
  if (currentGame.status === 'Delay') return;
  clearBanner();
  const battingSide = currentGame.half === "Top" ? "away" : "home";
  const shouldScore = destination === "home" && origin !== "batter" && Boolean(currentGame.bases?.[origin]);

  commitGameUpdate((next) => {
    const baseKeys = new Set(["first", "second", "third"]);
    const normalizedOrigin = origin === "batter" ? "home" : origin;
    const fieldState = {
      ...defaultFieldState(),
      ...(next.fieldState || {}),
      ball: { ...defaultFieldState().ball, ...(next.fieldState?.ball || {}) },
    };

    if (baseKeys.has(origin) && !next.bases?.[origin]) return;
    if (baseKeys.has(destination) && destination !== origin && next.bases?.[destination]) return;

    if (baseKeys.has(origin)) {
      next.bases = { ...next.bases, [origin]: false };
    }

    if (baseKeys.has(destination)) {
      next.bases = { ...next.bases, [destination]: true };
    }

    if (destination === "home" && origin !== "batter") {
      scoreRuns(next, 1);
      next.lastAnnouncement = `Runner scores. ${next.awayScore}-${next.homeScore}.`;
    }

    fieldState.runnerEvent = {
      id: Date.now(),
      from: normalizedOrigin,
      to: destination,
      side: battingSide,
      inning: next.inning,
      half: next.half,
      scored: destination === "home" && origin !== "batter",
    };
    fieldState.manualRunnerOverride = true;
    next.fieldState = fieldState;
  });

  if (shouldScore) {
    const scoringTeam = battingSide === "away" ? awayTeam : homeTeam;
    triggerBigMoment(`${scoringTeam?.abbr || battingSide.toUpperCase()} SCORES`, battingSide, false);
  }
}

function removeFieldRunner(base) {
  if (currentGame.status === 'Delay') return;
  if (!["first", "second", "third"].includes(base)) return;
  clearBanner();
  commitGameUpdate((next) => {
    if (!next.bases?.[base]) return;
    next.bases = { ...next.bases, [base]: false };
    const fieldState = {
      ...defaultFieldState(),
      ...(next.fieldState || {}),
      ball: { ...defaultFieldState().ball, ...(next.fieldState?.ball || {}) },
      runnerEvent: null,
      manualRunnerOverride: true,
    };
    next.fieldState = fieldState;
  });
}

function stealFieldRunner(origin, destination) {
  if (currentGame.status === 'Delay') return;
  const valid = { first: "second", second: "third", third: "home" };
  if (valid[origin] !== destination) return;
  if (!currentGame.bases?.[origin]) return;
  if (destination !== "home" && currentGame.bases?.[destination]) return;

  clearBanner();
  const battingSide = currentGame.half === "Top" ? "away" : "home";
  const fromLabel = origin === "first" ? "1B" : origin === "second" ? "2B" : "3B";
  const toLabel = destination === "second" ? "2B" : destination === "third" ? "3B" : "Home";
  const text = `Stolen base: runner advances ${fromLabel} → ${toLabel}.`;

  commitGameUpdate((next) => {
    if (!next.bases?.[origin]) return;
    if (destination !== "home" && next.bases?.[destination]) return;

    next.bases = { ...next.bases, [origin]: false };
    if (destination === "home") {
      scoreRuns(next, 1);
      next.lastAnnouncement = `Runner steals home. ${next.awayScore}-${next.homeScore}.`;
    } else {
      next.bases = { ...next.bases, [destination]: true };
    }

    const eventId = Date.now();
    next.latestPlay = text;
    next.playLog = [text, ...(next.playLog || [])];
    next.fieldState = {
      ...defaultFieldState(),
      ...(next.fieldState || {}),
      ball: { ...defaultFieldState().ball, ...(next.fieldState?.ball || {}) },
      runnerEvent: {
        id: eventId,
        from: origin,
        to: destination,
        side: battingSide,
        inning: next.inning,
        half: next.half,
        scored: destination === "home",
        source: "stolen-base",
      },
      playEvent: null,
      manualRunnerOverride: false,
    };
  });

  if (destination === "home") {
    const scoringTeam = battingSide === "away" ? awayTeam : homeTeam;
    triggerBigMoment(`${scoringTeam?.abbr || battingSide.toUpperCase()} STEALS HOME`, battingSide, false);
  }
}


function fieldRunnerMovesForPlay(game, type) {
  const bases = game?.bases || {};
  const moves = [];
  const add = (from, to, extra = {}) => moves.push({ from, to, ...extra });

  if (type === "single") {
    if (bases.third) add("third", "home", { scored: true });
    if (bases.second) add("second", "third");
    if (bases.first) add("first", "second");
    add("home", "first", { batter: true });
  } else if (type === "double") {
    if (bases.third) add("third", "home", { scored: true });
    if (bases.second) add("second", "home", { scored: true });
    if (bases.first) add("first", "third");
    add("home", "second", { batter: true });
  } else if (type === "triple") {
    if (bases.third) add("third", "home", { scored: true });
    if (bases.second) add("second", "home", { scored: true });
    if (bases.first) add("first", "home", { scored: true });
    add("home", "third", { batter: true });
  } else if (type === "homerun") {
    if (bases.third) add("third", "home", { scored: true });
    if (bases.second) add("second", "home", { scored: true });
    if (bases.first) add("first", "home", { scored: true });
    add("home", "home", { batter: true, scored: true, fullCycle: true });
  } else if (["walk", "intentionalwalk", "hitbypitch", ...ERROR_REACH,"fielderschoicesafe","catcherinterference","droppedthirdstrike"].includes(type)) {
    if (bases.first && bases.second && bases.third) add("third", "home", { scored: true });
    if (bases.first && bases.second) add("second", "third");
    if (bases.first) add("first", "second");
    add("home", "first", { batter: true });
  } else if (["balk","sacbunt"].includes(type)) {
    if (bases.third)add("third","home",{scored:true});if(bases.second)add("second","third");if(bases.first)add("first","second");if(type==="sacbunt")add("home","first",{batter:true,out:true});
  } else if(PICKOFF_OUTS.includes(type)){const base=["first","second","third"][Number(type.at(-1))-1];add(base,["second","third","home"][Number(type.at(-1))-1],{out:true});
  } else if (type === "sacfly") {
    if (bases.third) add("third", "home", { scored: true });
  } else if (type === "fielderschoice") {
    if (bases.third) add("third", "home", { out: true });
    else if (bases.second) add("second", "third", { out: true });
    else if (bases.first) add("first", "second", { out: true });
    add("home", "first", { batter: true });
  } else if (type === "groundout" || type === "doubleplay" || type === "errorout") {
    add("home", "first", { batter: true, out: true });
  } else if (type === "caughtstealing") {
    if (bases.third) add("third", "home", { out: true });
    else if (bases.second) add("second", "third", { out: true });
    else if (bases.first) add("first", "second", { out: true });
  }

  return moves;
}

function fieldAnimationKindForPlay(type) {
  if (["single", "double", "triple", "homerun", "flyout", "groundout", "lineout", "popup", "fielderschoice", "fielderschoicesafe", "doubleplay", ...ERROR_REACH,"errorout", "sacfly","sacbunt"].includes(type)) return "batted";
  if (["walk", "intentionalwalk", "hitbypitch", "strikeout", "calledstrikeout","droppedthirdstrike","catcherinterference"].includes(type)) return "pitch";
  if (["pickoff1", "pickoff2", "pickoff3",...PICKOFF_OUTS].includes(type)) return "pickoff";
  if (["caughtstealing","balk",...RUNNER_ONLY_PLAYS].includes(type)) return "runner";
  return "log-only";
}

function fieldBallResultForPlay(type) {
  const map = {
    single: "1B", double: "2B", triple: "3B", homerun: "HR",
    flyout: "OUT", groundout: "OUT", lineout: "OUT", popup: "OUT",
    fielderschoice: "OUT", fielderschoicesafe:"FC SAFE", throwingerror:"THROWING ERROR",runnererror:"ERROR",runnerthrowingerror:"THROWING ERROR",foulerror:"DROPPED FOUL",errorout:"ERROR / OUT", doubleplay: "OUT", caughtstealing: "OUT",
    error: "ERROR", sacfly: "OUT", walk: "BB", intentionalwalk: "IBB", hitbypitch: "HBP", strikeout: "K", calledstrikeout: "ꓘ",
  };
  return map[type] || unusualPlayLabels[type]?.toUpperCase() || String(type || "PLAY").toUpperCase();
}

function scheduleFieldBallReset(delay = 7000) {
  if (fieldBallResetTimerRef.current) window.clearTimeout(fieldBallResetTimerRef.current);
  fieldBallResetTimerRef.current = window.setTimeout(() => {
    clearFieldBall();
    fieldBallResetTimerRef.current = null;
  }, delay);
}

function startAnimatedFieldPlay(category, type, assignments = null, highlight = "", privateTarget = null) {
  if (currentGame.status === 'Delay') return;
  clearBanner();

  // Baseball state commits immediately; animation is presentation only.
  const issue=unusualPlayIssue(currentGame,type);if(issue){window.alert(issue);return issue;}
  const kind = fieldAnimationKindForPlay(type);
  const baseField = currentGame.fieldState || defaultFieldState();
  const existingBall = baseField.ball || defaultFieldState().ball;
  const target = privateTarget ? {x:Math.max(5,Math.min(95,Number(privateTarget.x)||50)),y:Math.max(8,Math.min(94,Number(privateTarget.y)||86))} : defaultTarget(type);

  if (kind === "pickoff") {
    const pickoffTarget = type.endsWith("1") ? { x: 67, y: 70 } : type.endsWith("2") ? { x: 50, y: 52 } : { x: 33, y: 70 };
    target.x = pickoffTarget.x;
    target.y = pickoffTarget.y;
  }

  const draft = assignments && Object.keys(assignments).length ? resolveRunnerDraft(currentGame,type,assignments) : null;
  if(draft?.error) return draft.error;
  const manualRunnerOverride = Boolean(draft || baseField.manualRunnerOverride);
  const tag=HIGHLIGHTS.includes(highlight)?highlight:"";
  const battingSide=currentGame.half === "Top" ? "away" : "home";
  const fieldingSide=battingSide === "away" ? "home" : "away";
  const event = {
    id: Date.now(),
    category,
    type,
    kind,
    label: fieldBallResultForPlay(type),
    targetX: target.x,
    targetY: target.y,
    ...(fielderName&&["P","C","1B","2B","SS","3B","LF","CF","RF"].includes(fielderName)?{fielder:fielderName}:{}),
    runnerMoves: manualRunnerOverride
      ? [...(draft?.moves||[]),...fieldRunnerMovesForPlay(currentGame, type).filter((move) => move.batter)]
      : fieldRunnerMovesForPlay(currentGame, type),
    highlight:tag,
    highlightSide:tag?highlightSide(type,tag,battingSide,fieldingSide):null,
    manualRunnerOverride,
    side: currentGame.half === "Top" ? "away" : "home",
    battingSide: currentGame.half === "Top" ? "away" : "home",
    fieldingSide: currentGame.half === "Top" ? "home" : "away",
    beneficiarySide: ["flyout","groundout","lineout","popup","strikeout","calledstrikeout","doubleplay","caughtstealing","pickoff1","pickoff2","pickoff3",...PICKOFF_OUTS,"droppedthirdstrike"].includes(type) ? (currentGame.half === "Top" ? "home" : "away") : (currentGame.half === "Top" ? "away" : "home"),
    inning: currentGame.inning,
    half: currentGame.half,
    basesBefore: { ...currentGame.bases },
    outsBefore: currentGame.outs,
    awayScoreBefore: currentGame.awayScore,
    homeScoreBefore: currentGame.homeScore,
  };

  applyQuickPlay(category, type, {
    preserveRunners: manualRunnerOverride,
    runnerDraft: draft,
    battingSide: event.battingSide,
    fieldingSide: event.fieldingSide,
    beneficiarySide: event.beneficiarySide,
    inning: event.inning,
    half: event.half,
    fieldEvent: event,
    fieldBallTarget: target,
    fieldAnimationKind: kind,
  });

  if (kind !== "log-only") scheduleFieldBallReset(7000);
  return null;
}

function advanceAllFieldRunners() {
  if (currentGame.status === 'Delay') return;
  clearBanner();
  const bases = currentGame.bases || {};
  const runnerMoves = [];
  if (bases.third) runnerMoves.push({ from: "third", to: "home", scored: true });
  if (bases.second) runnerMoves.push({ from: "second", to: "third" });
  if (bases.first) runnerMoves.push({ from: "first", to: "second" });
  runnerMoves.push({ from: "home", to: "first", batter: true });
  const eventId = Date.now();
  const battingSide = currentGame.half === "Top" ? "away" : "home";

  commitGameUpdate((next) => {
    const before = { ...next.bases };
    if (before.third) scoreRuns(next, 1);
    next.bases = {
      first: true,
      second: Boolean(before.first),
      third: Boolean(before.second),
    };
    next.fieldState = {
      ...defaultFieldState(),
      ...(next.fieldState || {}),
      ball: { ...defaultFieldState().ball, ...(next.fieldState?.ball || {}) },
      playEvent: {
        id: eventId,
        kind: "runner",
        type: "advanceall",
        label: "ADV +1",
        runnerMoves,
        side: battingSide,
        inning: next.inning,
        half: next.half,
      },
      manualRunnerOverride: true,
    };
    if (before.third) next.lastAnnouncement = `Runner scores. ${next.awayScore}-${next.homeScore}.`;
  });

  if (bases.third) {
    const scoringTeam = battingSide === "away" ? awayTeam : homeTeam;
    triggerBigMoment(`${scoringTeam?.abbr || battingSide.toUpperCase()} SCORES`, battingSide, false);
  }
}

function updateFieldBallResult(result) {
  setData((prev) => {
    const next = makeSafeGame(prev.currentGame);
    next.fieldState = {
      ...defaultFieldState(),
      ...(next.fieldState || {}),
      ball: {
        ...defaultFieldState().ball,
        ...(next.fieldState?.ball || {}),
        result,
      },
    };
    syncCurrentGameToFirebase(next);
    return { ...prev, currentGame: next };
  });
}

function dropFieldBall(x, y) {
  if (currentGame.status === 'Delay') return;
  if (fieldBallResetTimerRef.current) {window.clearTimeout(fieldBallResetTimerRef.current);fieldBallResetTimerRef.current=null;}
  setData((prev) => {
    const next = makeSafeGame(prev.currentGame);
    next.fieldState = {
      ...defaultFieldState(),
      ...(next.fieldState || {}),
      ball: {
        ...defaultFieldState().ball,
        ...(next.fieldState?.ball || {}),
        x: Math.max(5, Math.min(95, Number(x) || 50)),
        y: Math.max(8, Math.min(94, Number(y) || 86)),
        visible: true,
        eventId: Date.now(),
      },
    };
    syncCurrentGameToFirebase(next);
    return { ...prev, currentGame: next };
  });
  // A manually placed ball stays until Start Play or Clear Ball.
}

function clearFieldBall() {
  if (fieldBallResetTimerRef.current) {
    window.clearTimeout(fieldBallResetTimerRef.current);
    fieldBallResetTimerRef.current = null;
  }
  setData((prev) => {
    const next = makeSafeGame(prev.currentGame);
    next.fieldState = {
      ...defaultFieldState(),
      ...(next.fieldState || {}),
      ball: {
        ...defaultFieldState().ball,
        ...(next.fieldState?.ball || {}),
        x: 50,
        y: 86,
        visible: false,
        eventId: Date.now(),
      },
      playEvent: null,
    };
    syncCurrentGameToFirebase(next);
    return { ...prev, currentGame: next };
  });
}

  function undoLastPlay() {
    clearBanner();
    setData((prev) => {
      const history = prev.currentGame.history || [];
      if (!history.length) return prev;
      const restored = makeSafeGame(safeCloneSnapshot(history[history.length - 1]));
      restored.history = history.slice(0, -1);
      syncCurrentGameToFirebase(restored);
      return { ...prev, currentGame: restored };
    });
  }

  function setFieldCue(next, text, kind = "pitch") {
    const battingSide = next.half === "Top" ? "away" : "home";
    const fieldingSide = battingSide === "away" ? "home" : "away";
    const id = Date.now();
    next.fieldState = {
      ...defaultFieldState(),
      ...(next.fieldState || {}),
      ball: { ...defaultFieldState().ball, ...(next.fieldState?.ball || {}) },
      cueEvent: { id, text, kind, side: battingSide, battingSide, fieldingSide, beneficiarySide: ["strikeout", "calledstrikeout"].includes(kind) ? fieldingSide : battingSide, inning: next.inning, half: next.half, outsBefore: next.outs },
      ...(["strikeout", "calledstrikeout"].includes(kind) ? { socialEvent: { id, type: kind, category: "out", side: battingSide, battingSide, fieldingSide, beneficiarySide: fieldingSide, inning: next.inning, half: next.half, outsBefore: next.outs, awayScoreBefore: next.awayScore, homeScoreBefore: next.homeScore } } : {}),
    };
  }

  function updateCount(action, delta = 1) {
  if (currentGame.status === 'Delay') return;
    clearBanner();
    let strikeoutBatterId = null;
    let strikeoutType = null;
    commitGameUpdate((next, prev) => {
      next.inningStatus = "";
      if (action === "balls") {
        next.balls = Math.max(0, Math.min(4, next.balls + delta));
        addPitchToCurrentPitcher(next);
        if (delta > 0) setFieldCue(next, "BALL", "ball");
        return;
      }
      if (action === "strikes") {
        next.strikes = Math.max(0, Math.min(3, next.strikes + delta));
        addPitchToCurrentPitcher(next);
        return;
      }
      if (action === "outs") {
        next.outs = Math.max(0, next.outs + delta);
        if (delta > 0) clearCount(next);
        maybeAdvanceHalfInning(next);
        return;
      }
      if (action === "foul") {
        if (next.strikes < 2) next.strikes += 1;
        addPitchToCurrentPitcher(next);
        setFieldCue(next, "FOUL", "foul");
        return;
      }
      if (action === "swinging" || action === "called") {
        addPitchToCurrentPitcher(next);
        setFieldCue(next, action === "swinging" ? "SWING" : "CALLED STRIKE", action);
        if (next.strikes >= 2) {
          const lineup = next.half === "Top" ? next.awayLineup : next.homeLineup;
          const batterIndex = next.half === "Top" ? next.awayBatterIndex : next.homeBatterIndex;
          strikeoutBatterId = lineup?.[batterIndex] || null;
          strikeoutType = action === "swinging" ? "strikeout" : "calledstrikeout";
          const batterName = prev.players?.find((p) => p.id === strikeoutBatterId)?.name || "Batter";
          setFieldCue(next, action === "swinging" ? "K" : "ꓘ", strikeoutType);
          addStrikeout(next,strikeoutType,next.half === "Top" ? "home" : "away");
          next.latestPlay = action === "swinging" ? `${batterName} struck out swinging.` : `${batterName} struck out looking.`;
          next.playLog = [next.latestPlay, ...(next.playLog || [])];
          clearCount(next);
          next.outs += 1;
          stepBatter(next);
          maybeAdvanceHalfInning(next);
        } else {
          next.strikes += 1;
        }
      }
    }, (players) => strikeoutType ? updateBatterStatsForPlay(players, strikeoutBatterId, "out", strikeoutType) : players);
  }

  function incrementPitchCount(delta) {
    clearBanner();
    commitGameUpdate((next) => {
 
      next.inningStatus = "";
      if (next.half === "Top") next.homePitchCount = Math.max(0, next.homePitchCount + delta);
      else next.awayPitchCount = Math.max(0, next.awayPitchCount + delta);
    });
  }

  function addPitchToCurrentPitcher(next) {
  if (next.half === "Top") {
    next.homePitchCount = Number(next.homePitchCount || 0) + 1;
  } else {
    next.awayPitchCount = Number(next.awayPitchCount || 0) + 1;
  }
}
  function updateChallenges(side, delta) {
    commitGameUpdate((next) => {
      if (side === "away") next.awayChallenges = Math.max(0, Math.min(2, (next.awayChallenges || 0) + delta));
      else next.homeChallenges = Math.max(0, Math.min(2, (next.homeChallenges || 0) + delta));
    });
  }

function triggerScoreFlash(side) {
  setScoreFlashSide(side);

  if (scoreFlashTimerRef.current) {
    clearTimeout(scoreFlashTimerRef.current);
  }

  scoreFlashTimerRef.current = setTimeout(() => {
    setScoreFlashSide(null);
  }, 1200);
}

function triggerBigMoment(message, side = "neutral", shouldSync = true) {
  setBigMomentBanner(message);

  if (side === "away" || side === "home") {
    triggerScoreFlash(side);
  }

  if (bigMomentTimerRef.current) {
    clearTimeout(bigMomentTimerRef.current);
  }

  bigMomentTimerRef.current = setTimeout(() => {
    setBigMomentBanner("");
  }, 4500);

  if (!shouldSync) return;

  const nextMomentId = Date.now();

  lastSeenBigMomentIdRef.current = nextMomentId;

  commitGameUpdate((next) => {
    next.bigMomentText = message;
    next.bigMomentSide = side;
    next.bigMomentId = nextMomentId;
  });
}

function triggerLiveMoment(type) {
  const battingSide = currentGame.half === "Top" ? "away" : "home";
  const fieldingSide = currentGame.half === "Top" ? "home" : "away";
  const battingTeam = currentGame.half === "Top" ? awayTeam : homeTeam;
  const fieldingTeam = currentGame.half === "Top" ? homeTeam : awayTeam;

  const battingAbbr = battingTeam?.abbr || "BAT";
  const fieldingAbbr = fieldingTeam?.abbr || "DEF";

  if (type === "homeRun") {
    triggerBigMoment(`💥 ${battingAbbr} HOME RUN 💥`, battingSide);
    return;
  }

  if (type === "clutchHit") {
    triggerBigMoment(`🔥 ${battingAbbr} CLUTCH HIT 🔥`, battingSide);
    return;
  }

  if (type === "walkOff") {
    triggerBigMoment(`🚨 ${battingAbbr} WALK-OFF 🚨`, battingSide);
    return;
  }

  if (type === "strikeout") {
    triggerBigMoment(`⚡ ${fieldingAbbr} BIG STRIKEOUT ⚡`, fieldingSide);
    return;
  }

  if (type === "doublePlay") {
    triggerBigMoment(`🧤 ${fieldingAbbr} DOUBLE PLAY 🧤`, fieldingSide);
  }
}

function isWorldSeriesGame(game) {
  return (
    game?.gameType === "playoff" &&
    (game?.playoffSeriesId === "finals" ||
      game?.playoffSeriesId === "worldSeries")
  );
}

  function changeScore(side, amount) {
  if (currentGame.status === 'Delay') return;
    clearBanner();
    commitGameUpdate((next) => {
      next.inningStatus = "";
      const previousAwayScore = Number(next.awayScore || 0);
      const previousHomeScore = Number(next.homeScore || 0);

      if (side === "away") {
        next.awayScore = Math.max(0, next.awayScore + amount);
        if (amount > 0) addRunsToLineScore(next, "away", amount);
        if (amount !== 0) next.walkoffCandidate = false;
      } else {
        next.homeScore = Math.max(0, next.homeScore + amount);
        if (amount > 0) addRunsToLineScore(next, "home", amount);

        if (
          amount > 0 &&
          next.half === "Bottom" &&
          Number(next.inning || 0) >= 9 &&
          previousHomeScore <= previousAwayScore &&
          Number(next.homeScore || 0) > Number(next.awayScore || 0)
        ) {
          next.walkoffCandidate = true;
        }
      }

      if (Number(next.homeScore || 0) <= Number(next.awayScore || 0)) {
        next.walkoffCandidate = false;
      }
      if (amount !== 0) next.lastAnnouncement = `Score update: ${next.awayScore}-${next.homeScore}.`;
    });
    if (amount > 0) {
  const scoringTeam = side === "away" ? awayTeam : homeTeam;
  triggerBigMoment(`${scoringTeam?.abbr || side.toUpperCase()} SCORES`, side);
}
  }

  function changeBoxStat(side, stat, amount) {
  clearBanner();

  commitGameUpdate((next) => {
    const key = `${side}${stat}`;
    next.inningStatus = "";
    next[key] = Math.max(0, Number(next[key] || 0) + amount);
  });
}

  function markLive() {
    clearBanner();
    const scheduled = currentSeasonDay(data, teams);
    setData((prev) => {
      let nextGame = { ...prev.currentGame, inningStatus: "", status: "Live" };
      if ((nextGame.gameType || "regular") !== "playoff") {
        const anchorGame = isCalendarAnchorGame(nextGame, prev, prev.teams || teams);
        if (anchorGame && !Number(nextGame.seasonGameNumber || 0) && scheduled?.gameNumber) nextGame.seasonGameNumber = scheduled.gameNumber;
        if (!anchorGame) nextGame.seasonGameNumber = 0;
      }
      if(['Not Started','Warmup'].includes(prev.currentGame.status||'Not Started'))nextGame=applyUniformTraditions(prev,nextGame);
      if(!nextGame.dayClock){const conditions=buildGameConditions(prev,nextGame,(prev.teams||[]).find(t=>t.id===nextGame.homeTeamId),(prev.teams||[]).find(t=>t.id===nextGame.awayTeamId));nextGame=initializeClock(nextGame,nextGame.scheduledFirstPitch||conditions?.startTime||(conditions?.firstPitch==='Day game'?'13:05':conditions?.firstPitch==='Late afternoon'?'16:05':'19:05'));}
      nextGame=trackOperations(prev,nextGame);
      syncCurrentGameToFirebase(nextGame);
      return { ...prev, currentGame: nextGame };
    });
  }

  function updateBatterStatsForPlay(players, batterId, category, type) {
    if (!batterId) return players;
    let changed = false;
    const nextPlayers = players.map((p) => {
      if (p.id !== batterId) return p;
      if (category === "hit") {
        changed = true;
        return {
          ...p,
          ab: Number(p.ab || 0) + 1,
          hits: Number(p.hits || 0) + 1,
          seasonAB: Number(p.seasonAB || 0) + 1,
          seasonHits: Number(p.seasonHits || 0) + 1,
          careerAB: Number(p.careerAB || 0) + 1,
          careerHits: Number(p.careerHits || 0) + 1,
          seasonDoubles: Number(p.seasonDoubles || 0) + (type === "double" ? 1 : 0),
          careerDoubles: Number(p.careerDoubles || 0) + (type === "double" ? 1 : 0),
          seasonTriples: Number(p.seasonTriples || 0) + (type === "triple" ? 1 : 0),
          careerTriples: Number(p.careerTriples || 0) + (type === "triple" ? 1 : 0),
          seasonHR: Number(p.seasonHR || 0) + (type === "homerun" ? 1 : 0),
          careerHR: Number(p.careerHR || 0) + (type === "homerun" ? 1 : 0),
          lastAB: type === "single" ? "1B" : type === "double" ? "2B" : type === "triple" ? "3B" : type === "homerun" ? "HR" : "",
        };
      }
      if (category === "out" && type !== "caughtstealing" || type === "fielderschoicesafe" || type === "errorout" || type === "droppedthirdstrike") {
        changed = true;
        return {
          ...p,
          ab: Number(p.ab || 0) + 1,
          seasonAB: Number(p.seasonAB || 0) + 1,
          careerAB: Number(p.careerAB || 0) + 1,
          seasonStrikeouts: Number(p.seasonStrikeouts || 0) + (["strikeout", "calledstrikeout","droppedthirdstrike"].includes(type) ? 1 : 0),
          careerStrikeouts: Number(p.careerStrikeouts || 0) + (["strikeout", "calledstrikeout","droppedthirdstrike"].includes(type) ? 1 : 0),
          lastAB: type === "droppedthirdstrike" ? "K/SAFE" : type === "fielderschoicesafe" || type === "fielderschoice" ? "FC" : type === "errorout" ? "E/OUT" : type === "flyout" ? "FO" : type === "groundout" ? "GO" : type === "lineout" ? "LO" : type === "popup" ? "POP" : type === "strikeout" ? "K" : type === "calledstrikeout" ? "ꓘ" : "OUT",
        };
      }
      if (category === "other" && ["walk", "intentionalwalk", "hitbypitch", ...ERROR_REACH].includes(type)) {
        changed = true;
        const isWalk = ["walk", "intentionalwalk"].includes(type), isIbb = type === "intentionalwalk", isHbp = type === "hitbypitch", isError = ERROR_REACH.includes(type);
        return {
          ...p,
          ab: Number(p.ab || 0) + (isError ? 1 : 0),
          seasonAB: Number(p.seasonAB || 0) + (isError ? 1 : 0),
          careerAB: Number(p.careerAB || 0) + (isError ? 1 : 0),
          seasonWalks: Number(p.seasonWalks || 0) + (isWalk ? 1 : 0),
          careerWalks: Number(p.careerWalks || 0) + (isWalk ? 1 : 0),
          seasonIBB: Number(p.seasonIBB || 0) + (isIbb ? 1 : 0),
          careerIBB: Number(p.careerIBB || 0) + (isIbb ? 1 : 0),
          seasonHBP: Number(p.seasonHBP || 0) + (isHbp ? 1 : 0),
          careerHBP: Number(p.careerHBP || 0) + (isHbp ? 1 : 0),
          lastAB: isIbb ? "IBB" : isWalk ? "BB" : isHbp ? "HBP" : "E",
        };
      }
      return p;
    });
    return changed ? nextPlayers : players;
  }

  function applyQuickPlay(category, type, options = {}) {
    clearBanner();
    const preserveRunners = Boolean(options.preserveRunners);
    let resolvedBatterId = null;

    commitGameUpdate((next, prev) => {
      const lineup = next.half === "Top" ? next.awayLineup : next.homeLineup;
      const batterIndex = next.half === "Top" ? next.awayBatterIndex : next.homeBatterIndex;
      resolvedBatterId = lineup?.[batterIndex] || null;
      const batterName = prev.players?.find((p) => p.id === resolvedBatterId)?.name || "Batter";
      const socialBattingSide = options.battingSide || (next.half === "Top" ? "away" : "home");
      const socialFieldingSide = options.fieldingSide || (socialBattingSide === "away" ? "home" : "away");
      const offensiveTypes = new Set(["single","double","triple","homerun","walk","intentionalwalk","hitbypitch",...ERROR_TYPES,"fielderschoicesafe","sacfly"]);
      const defensiveTypes = new Set(["flyout","groundout","lineout","popup","strikeout","calledstrikeout","doubleplay","caughtstealing","pickoff1","pickoff2","pickoff3"]);
      const beneficiarySide = options.beneficiarySide || (offensiveTypes.has(type) ? socialBattingSide : defensiveTypes.has(type) ? socialFieldingSide : socialBattingSide);
      addStrikeout(next,type==="droppedthirdstrike"?"strikeout":type,socialFieldingSide);
      const socialEventId = options.fieldEvent?.id || Date.now();
      const existingField = { ...defaultFieldState(), ...(next.fieldState || {}) };
      next.fieldState = {
        ...existingField,
        ...(options.fieldEvent ? {
          ball: {
            ...defaultFieldState().ball,
            ...(existingField.ball || {}),
            x: Number(options.fieldBallTarget?.x ?? existingField.ball?.x ?? 50),
            y: Number(options.fieldBallTarget?.y ?? existingField.ball?.y ?? 34),
            visible: options.fieldAnimationKind !== "log-only",
            result: options.fieldEvent.label,
            eventId: options.fieldEvent.id,
          },
          playEvent: options.fieldEvent,
          runnerEvent: null,
        } : {}),
        socialEvent: { id: socialEventId, type, category, highlight:options.fieldEvent?.highlight||"", highlightSide:options.fieldEvent?.highlightSide||null, side: socialBattingSide, battingSide: socialBattingSide, fieldingSide: socialFieldingSide, beneficiarySide, inning: options.inning || next.inning, half: options.half || next.half, outsBefore: next.outs, awayScoreBefore: next.awayScore, homeScoreBefore: next.homeScore },
      };

      if(options.runnerDraft){next.bases={...options.runnerDraft.bases};if(options.runnerDraft.runs)scoreRuns(next,options.runnerDraft.runs);next.fieldState.runnerEvent=null;}
      const pitchCountTypes = new Set(["single","double","triple","homerun","flyout","groundout","lineout","popup","fielderschoice","fielderschoicesafe","doubleplay","sacfly",...ERROR_REACH,"errorout","sacbunt","droppedthirdstrike"]);
      if (pitchCountTypes.has(type)) addPitchToCurrentPitcher(next);
      next.inningStatus = "";
      const custom = playInput.trim();
      let text = custom || type;

      const handledUnusual = applyUnusualPlay(next,type,{preserveRunners,scoreRuns,recordError,clearCount,stepBatter,maybeAdvanceHalfInning,addPitch:addPitchToCurrentPitcher});
      if(handledUnusual){const descriptions={fielderschoicesafe:`${batterName} reached on a fielder's choice; all runners safe.`,error:`${batterName} reached on a fielding error.`,throwingerror:`${batterName} reached on a throwing error.`,runnererror:'Fielding error; current batter remains at the plate.',runnerthrowingerror:'Throwing error; current batter remains at the plate.',foulerror:'Dropped foul ball; at-bat continues.',errorout:`${batterName} was retired; an error was charged on the play.`,droppedthirdstrike:`${batterName} struck out but reached safely on an uncaught third strike.`,catcherinterference:`${batterName} awarded first on catcher interference.`};text=custom||descriptions[type]||unusualPlayLabels[type];}
      if (!handledUnusual && category === "hit") {
        const hadFirst = next.bases.first, hadSecond = next.bases.second, hadThird = next.bases.third;
        let runs = 0;
        const map = {
          single: `${batterName} hit a single${fielderName ? ` to ${fielderName}` : ""}.`,
          double: `${batterName} hit a double${fielderName ? ` to ${fielderName}` : ""}.`,
          triple: `${batterName} hit a triple${fielderName ? ` to ${fielderName}` : ""}.`,
          homerun: `${batterName} hit a home run${fielderName ? ` to ${fielderName}` : ""}.`,
        };
        text = custom || map[type] || text;
        recordHit(next);
        if (!preserveRunners) {
          if (type === "single") { if (hadThird) runs += 1; next.bases = { first: true, second: hadFirst, third: hadSecond }; }
          if (type === "double") { if (hadThird) runs += 1; if (hadSecond) runs += 1; next.bases = { first: false, second: true, third: hadFirst }; }
          if (type === "triple") { if (hadThird) runs += 1; if (hadSecond) runs += 1; if (hadFirst) runs += 1; next.bases = { first: false, second: false, third: true }; }
          if (type === "homerun") { if (hadThird) runs += 1; if (hadSecond) runs += 1; if (hadFirst) runs += 1; runs += 1; next.bases = { first: false, second: false, third: false }; }
          scoreRuns(next, runs);
        } else {
          if (type === "single") next.bases = { ...next.bases, first: true };
          if (type === "double") next.bases = { ...next.bases, second: true };
          if (type === "triple") next.bases = { ...next.bases, third: true };
          if (type === "homerun") scoreRuns(next, 1);
        }
        clearCount(next);
        stepBatter(next);
      }

      if (!handledUnusual && category === "out") {
        const map = {
          flyout: `${batterName} flied out${fielderName ? ` to ${fielderName}` : ""}.`,
          groundout: `${batterName} grounded out${fielderName ? ` to ${fielderName}` : ""}.`,
          lineout: `${batterName} lined out${fielderName ? ` to ${fielderName}` : ""}.`,
          popup: `${batterName} popped out${fielderName ? ` to ${fielderName}` : ""}.`,
          fielderschoice: `${batterName} reached on a fielder's choice${fielderName ? ` by ${fielderName}` : ""}.`,
          strikeout: `${batterName} struck out swinging.`,
          calledstrikeout: `${batterName} struck out looking.`,
          doubleplay: `${batterName} grounded into a double play${fielderName ? ` to ${fielderName}` : ""}.`,
          caughtstealing: `Runner was caught stealing${fielderName ? ` by ${fielderName}` : ""}.`,
        };
        text = custom || map[type] || text;
        if (type === "fielderschoice") {
          next.outs += 1;
          clearCount(next);
          if (!preserveRunners) {
            if (next.bases.third) next.bases.third = false;
            else if (next.bases.second) next.bases.second = false;
            else if (next.bases.first) next.bases.first = false;
          }
          next.bases = { ...next.bases, first: true };
          stepBatter(next);
        } else {
          next.outs += type === "doubleplay" ? 2 : 1;
          clearCount(next);
          if (type === "caughtstealing") {
            if (!preserveRunners) {
              if (next.bases.third) next.bases.third = false;
              else if (next.bases.second) next.bases.second = false;
              else if (next.bases.first) next.bases.first = false;
            }
          } else stepBatter(next);
        }
        maybeAdvanceHalfInning(next);
      }

      if (!handledUnusual && category === "other") {
        const map = {
          walk: `${batterName} walked.`, intentionalwalk: `${batterName} was intentionally walked.`, hitbypitch: `${batterName} was hit by pitch.`, error: `${batterName} reached on an error${fielderName ? ` by ${fielderName}` : ""}.`, sacfly: `${batterName} hit a sacrifice fly${fielderName ? ` to ${fielderName}` : ""}.`,
          pickoff1: "Pickoff attempt at 1B.", pickoff2: "Pickoff attempt at 2B.", pickoff3: "Pickoff attempt at 3B.",
          awayballupheld: `${awayTeam?.abbr || "Away"} challenged ball call - upheld.`, awayballoverturned: `${awayTeam?.abbr || "Away"} challenged ball call - overturned.`, awaystrikeupheld: `${awayTeam?.abbr || "Away"} challenged strike call - upheld.`, awaystrikeoverturned: `${awayTeam?.abbr || "Away"} challenged strike call - overturned.`,
          homeballupheld: `${homeTeam?.abbr || "Home"} challenged ball call - upheld.`, homeballoverturned: `${homeTeam?.abbr || "Home"} challenged ball call - overturned.`, homestrikeupheld: `${homeTeam?.abbr || "Home"} challenged strike call - upheld.`, homestrikeoverturned: `${homeTeam?.abbr || "Home"} challenged strike call - overturned.`,
        };
        text = custom || map[type] || text;
        const infoOnlyTypes = new Set(["pickoff1","pickoff2","pickoff3","awayballupheld","awayballoverturned","awaystrikeupheld","awaystrikeoverturned","homeballupheld","homeballoverturned","homestrikeupheld","homestrikeoverturned"]);
        if (!infoOnlyTypes.has(type)) clearCount(next);
        if (["walk","intentionalwalk","hitbypitch","error"].includes(type)) {
          if (type === "error") recordError(next);
          if (!preserveRunners) {
            if (next.bases.first && next.bases.second && next.bases.third) scoreRuns(next, 1);
            if (next.bases.first && next.bases.second) next.bases.third = true;
            if (next.bases.first) next.bases.second = true;
          }
          next.bases = { ...next.bases, first: true };
          stepBatter(next);
        }
        if (type === "sacfly") {
          if (!preserveRunners && next.bases.third) { next.bases.third = false; scoreRuns(next, 1); }
          next.outs += 1;
          stepBatter(next);
          maybeAdvanceHalfInning(next);
        }
      }

      if(options.fieldEvent?.highlight)text+=` · ${options.fieldEvent.highlight}!`;
      next.latestPlay = text;
      next.playLog = [text, ...(next.playLog || [])];
      next.lastAnnouncement = next.lastAnnouncement || "No scoring update yet.";
      if (next.fieldState?.socialEvent?.id === socialEventId) {
        if (options.fieldEvent && next.fieldState.playEvent) next.fieldState.playEvent = { ...next.fieldState.playEvent, basesAfter: { ...next.bases } };
        next.fieldState.socialEvent = { ...next.fieldState.socialEvent, outsAfter: next.outs, awayScoreAfter: next.awayScore, homeScoreAfter: next.homeScore };
      }
      next.fieldState = { ...defaultFieldState(), ...(next.fieldState || {}), ball: { ...defaultFieldState().ball, ...(next.fieldState?.ball || {}) }, manualRunnerOverride: false };
    }, (players) => updateBatterStatsForPlay(players, resolvedBatterId, category, type));

    setPlayInput("");
    setFielderName("");
  }

  const {
    addTeam, deleteTeam, editTeam, addPlayer, deletePlayer, updateRecord,
    adjustTeamNumber, adjustTeamStreak, resetTeamStreak, undoLastTeamRecordChange,
  } = createAdminActions({
    newTeam, newPlayer, playerNameInputRef, recentlyUpdatedTimerRef,
    setData, setNewPlayer, setNewTeam, setRecentlyUpdatedTeamId,
    setSelectedAdminTeamId, syncPlayersToFirebase, syncTeamsToFirebase, syncLeagueExtrasToFirebase,
  });

  function setLineup(side, index, playerId) {
    const key = side === "away" ? "awayLineup" : "homeLineup";
    const lineup = [...currentGame[key]];
    lineup[index] = playerId;
    updateCurrentGame(key, lineup);
  }

  function setLineupPosition(side, index, position) {
    const key = side === "away" ? "awayPositions" : "homePositions";
    const positions = [...currentGame[key]];
    positions[index] = position;
    updateCurrentGame(key, positions);
  }

  function addPlayLog() {
    if (!playInput.trim()) return;
    clearBanner();
    const text = playInput.trim();
    commitGameUpdate((next) => {
      next.inningStatus = "";
      next.latestPlay = text;
      next.playLog = [text, ...(next.playLog || [])];
    });
    setPlayInput("");
  }

  const {
    updateDailyRow, clearDailyRow, addDailyRows, applyBulkResultsInput,
    getDailyRowIssue, isValidDailyRow, nextStreak, applyDailyResults,
  } = createDailyResultsController({
    data, setData, bulkResultsInput, setBulkResultsInput, setBulkWarnings,
    teamNumberLookup, teamAbbrLookup, teams, syncTeamsToFirebase, syncGamesToFirebase, syncLeagueExtrasToFirebase,
  });

  const {
    applyPlayoffGameResult, finalizeGame, resetCurrentMatch, resetCurrentGamePlayerStats,
  } = createGameFinalizationController({
    data, setData, currentGame, winningPitcherId, losingPitcherId,
    setWinningPitcherId, setLosingPitcherId, setPage, nextStreak, clearBanner,
    syncPlayersToFirebase, syncLastFinalGameToFirebase, syncPlayoffBracketToFirebase,
    syncCurrentGameToFirebase, syncTeamsToFirebase, syncGamesToFirebase, syncLeagueExtrasToFirebase,
  });

  const {
    resetLeague, archiveCurrentSeason, deleteSeasonSnapshot,
    toggleHistorySeason, resetRegularSeasonStats,
  } = createSeasonActions({
    data, setData, setExpandedHistorySeasonIds, setPage, teamById, teams, broadcastActive:awardsBroadcast.active,
    syncCurrentGameToFirebase, syncDailyResultsRowsToFirebase,
    syncLastFinalGameToFirebase, syncPlayoffBracketToFirebase,
    syncSeasonHistoryToFirebase, syncTeamsToFirebase, syncPlayersToFirebase, syncSeasonResetToFirebase,
  });

  const activeButtons = playMode === "hits"
    ? [
        { label: "Single", category: "hit", type: "single" },
        { label: "Double", category: "hit", type: "double" },
        { label: "Triple", category: "hit", type: "triple" },
        { label: "Home Run", category: "hit", type: "homerun" },
      ]
    : playMode === "outs"
      ? [
          { label: "Fly Out", category: "out", type: "flyout" },
          { label: "Ground Out", category: "out", type: "groundout" },
          { label: "Line Out", category: "out", type: "lineout" },
          { label: "Pop Up", category: "out", type: "popup" },
          { label: "Fielder's Choice (out)", category: "out", type: "fielderschoice" },
          { label: "FC - all safe", category: "other", type: "fielderschoicesafe" },
          { label: "Double Play", category: "out", type: "doubleplay" },
          { label: "Caught Stealing", category: "out", type: "caughtstealing" },
        ]
      : [
          { label: "Walk", category: "other", type: "walk" },
          { label: "HBP", category: "other", type: "hitbypitch" },
          { label: "Error - reaches 1B", category: "other", type: "error" },
          ...Object.entries(unusualPlayLabels).filter(([type])=>type!=="fielderschoicesafe").map(([type,label])=>({label,category:"other",type})),
          { label: "Sac Fly", category: "other", type: "sacfly" },
          { label: "Pickoff 1B", category: "other", type: "pickoff1" },
          { label: "Pickoff 2B", category: "other", type: "pickoff2" },
          { label: "Pickoff 3B", category: "other", type: "pickoff3" },
          { label: "Away Ball Upheld", category: "other", type: "awayballupheld" },
          { label: "Away Ball Overturned", category: "other", type: "awayballoverturned" },
          { label: "Away Strike Upheld", category: "other", type: "awaystrikeupheld" },
          { label: "Away Strike Overturned", category: "other", type: "awaystrikeoverturned" },
          { label: "Home Ball Upheld", category: "other", type: "homeballupheld" },
          { label: "Home Ball Overturned", category: "other", type: "homeballoverturned" },
          { label: "Home Strike Upheld", category: "other", type: "homestrikeupheld" },
          { label: "Home Strike Overturned", category: "other", type: "homestrikeoverturned" },
        ];

        const currentPitchCount =
  currentGame.half === "Top"
    ? Number(currentGame.homePitchCount || 0)
    : Number(currentGame.awayPitchCount || 0);
    const lastFinalGame = data.lastFinalGame ? makeSafeGame(data.lastFinalGame) : null;
const lastFinalAwayTeam = lastFinalGame ? teams.find((team) => team.id === lastFinalGame.awayTeamId) : null;
const lastFinalHomeTeam = lastFinalGame ? teams.find((team) => team.id === lastFinalGame.homeTeamId) : null;
const dashboardScoreboardGame =
  homeTeam && awayTeam ? currentGame : lastFinalGame;

const dashboardScoreboardAwayTeam =
  homeTeam && awayTeam ? awayTeam : lastFinalAwayTeam;

const dashboardScoreboardHomeTeam =
  homeTeam && awayTeam ? homeTeam : lastFinalHomeTeam;
const lastFinalWinningPitcher = lastFinalGame?.winningPitcherId
  ? players.find((player) => player.id === lastFinalGame.winningPitcherId)
  : null;
const lastFinalLosingPitcher = lastFinalGame?.losingPitcherId
  ? players.find((player) => player.id === lastFinalGame.losingPitcherId)
  : null;
const favoriteTeam =
  teams.find((team) => team.abbr === "SF") || sortTeams(teams)[0] || null;

const favoritePicture = favoriteTeam
  ? playoffPicture.find((picture) => picture.league === favoriteTeam.league)
  : null;

const favoriteDivisionTeams = favoriteTeam
  ? sortStandingsTeams(
      teams.filter(
        (team) =>
          team.league === favoriteTeam.league &&
          team.division === favoriteTeam.division
      )
    )
  : [];

const favoriteDivisionLeader = favoriteDivisionTeams[0] || null;
const favoriteDivisionRank = favoriteTeam
  ? favoriteDivisionTeams.findIndex((team) => team.id === favoriteTeam.id) + 1
  : 0;

const favoriteMarker =
  favoriteTeam && favoritePicture
    ? getPlayoffMarker(favoriteTeam, favoritePicture, favoriteDivisionLeader)
    : "";

const favoriteGamesPlayed = favoriteTeam
  ? Number(favoriteTeam.wins || 0) + Number(favoriteTeam.losses || 0)
  : 0;

const favoriteGamesLeft = favoriteTeam
  ? Math.max(0, SEASON_LENGTH - favoriteGamesPlayed)
  : 0;

const bestRecordTeam = sortTeams(teams)[0] || null;

const worstRecordTeam =
  [...teams].sort((a, b) => {
    const pctDiff = winningPctValue(a) - winningPctValue(b);
    if (pctDiff !== 0) return pctDiff;
    return Number(a.runDiff || 0) - Number(b.runDiff || 0);
  })[0] || null;

const divisionRaceCards = data.leagues.flatMap((league) =>
  data.divisions
    .map((division) => {
      const divisionTeams = sortStandingsTeams(
        teams.filter((team) => team.league === league && team.division === division)
      );

      const leader = divisionTeams[0];
      const second = divisionTeams[1];

      if (!leader || !second) return null;

      return {
        league,
        division,
        leader,
        second,
        gap: gamesBack(second, leader),
        rawGap: gamesBackRaw(second, leader),
      };
    })
    .filter(Boolean)
);

const tightestDivisionRace =
  divisionRaceCards
    .filter((race) => race.rawGap >= 0)
    .sort((a, b) => a.rawGap - b.rawGap)[0] || null;

const favoriteDivisionChaser =
  favoriteDivisionTeams.find((team) => team.id !== favoriteTeam?.id) || null;

const dashboardStories = [
  favoriteTeam && {
    title: "Franchise Focus",
    value: `${favoriteTeam.abbr} ${favoriteTeam.wins}-${favoriteTeam.losses}`,
    detail:
      favoriteDivisionRank === 1
        ? `Leading the ${favoriteTeam.league} ${favoriteTeam.division} by ${
            favoriteDivisionChaser ? gamesBack(favoriteDivisionChaser, favoriteTeam) : "—"
          }.`
        : `${gamesBack(favoriteTeam, favoriteDivisionLeader)} GB in the ${favoriteTeam.league} ${favoriteTeam.division}.`,
  },
  bestRecordTeam && {
    title: "Best Record",
    value: `${bestRecordTeam.abbr} ${bestRecordTeam.wins}-${bestRecordTeam.losses}`,
    detail: `${pct(bestRecordTeam.wins, bestRecordTeam.losses)} winning percentage.`,
  },
  bestRunDiff && {
    title: "Run Differential King",
    value: `${bestRunDiff.abbr} ${bestRunDiff.runDiff > 0 ? "+" : ""}${bestRunDiff.runDiff}`,
    detail: "Biggest RD in the league right now.",
  },
  tightestDivisionRace && {
    title: "Tightest Division",
    value: `${tightestDivisionRace.league} ${tightestDivisionRace.division}`,
    detail: `${tightestDivisionRace.leader.abbr} leads ${tightestDivisionRace.second.abbr} by ${tightestDivisionRace.gap}.`,
  },
  lastFinalGame &&
    lastFinalAwayTeam &&
    lastFinalHomeTeam && {
      title: "Last Final",
      value: `${lastFinalAwayTeam.abbr} ${lastFinalGame.awayScore}, ${lastFinalHomeTeam.abbr} ${lastFinalGame.homeScore}`,
      detail: `Margin: ${Math.abs(Number(lastFinalGame.awayScore || 0) - Number(lastFinalGame.homeScore || 0))}.`,
    },
].filter(Boolean);
  const seasonAtmosphereDay = currentSeasonDay(data, teams);
  const currentGameNight = currentGame.promotion || getCurrentGameNight(data, teams);
  const shellRivalry=useMemo(()=>rivalryProfile(data,awayTeam,homeTeam),[data.games,data.seasonHistory,awayTeam?.id,homeTeam?.id]);
  const activeShellCeremony=data.leagueExtras?.ceremonySession?.status==='active'?(data.leagueExtras?.ceremonies||[]).find(c=>c.id===data.leagueExtras.ceremonySession.ceremonyId):null;
  const shellTheme=resolveBroadcastTheme({data:{...data,presentationOffseason:awardsBroadcast.offseason},teams,currentGame,promo:awardsBroadcast.offseason?null:currentGameNight,rivalry:shellRivalry,ceremonies:activeShellCeremony?[activeShellCeremony]:[],gameNumber:currentGame.seasonGameNumber||seasonAtmosphereDay?.gameNumber});
  const gameNightThemeClass = currentGameNight?.id ? `game-night-${String(currentGameNight.id).replace(/[^a-z0-9]+/gi, '-')}` : '';
  const seasonAtmosphereClass = seasonAtmosphereDay
    ? seasonAtmosphereDay.week === 1 ? 'season-atmosphere-opening'
      : seasonAtmosphereDay.week === 4 ? 'season-atmosphere-allstar'
      : seasonAtmosphereDay.week >= 7 ? 'season-atmosphere-pennant'
      : seasonAtmosphereDay.week >= 5 ? 'season-atmosphere-second-half'
      : 'season-atmosphere-regular'
    : 'season-atmosphere-finale';

  const presentationData=useMemo(()=>({...data,presentationOffseason:awardsBroadcast.offseason,offseasonBulletin:awardsBroadcast.offseasonRun?.entries?.['day-'+awardsBroadcast.offseasonRun?.day]}),[data,awardsBroadcast.offseason,awardsBroadcast.offseasonRun]);
  const globalCommercials=useMemo(()=>livingCampaignAds(presentationData,teams),[presentationData,teams]);
  const pageContext = { navPage:page,featureId:featureRoute.id,initialFeatureSub:featureRoute.page===page?featureRoute.sub:null,reportFeatureSub,navigateFeature,syncHistoryRepair, setGameInterruption, offseason:awardsBroadcast.offseason, offseasonRun:awardsBroadcast.offseasonRun, offseasonRuns:awardsBroadcast.offseasonRuns, nextOffseasonDay:awardsBroadcast.nextOffseasonDay, offseasonBusy:awardsBroadcast.busy, broadcastReady:awardsBroadcast.ready, broadcastActive:awardsBroadcast.active, launchAwardsBroadcast:awardsBroadcast.launch, changeSeasonPhase:awardsBroadcast.changePhase, renameActiveSeason, prepareUpcomingSeason, setPage, syncCurrentGameToFirebase, syncLeagueExtrasToFirebase, syncGamesToFirebase, syncTeamsToFirebase, syncLastFinalGameToFirebase, syncActiveSeasonNameToFirebase, addDailyRows, addPlayer, addPlayoffGameResult, addTeam, adjustLiveInning, adjustTeamNumber, adjustTeamStreak, resetTeamStreak, undoLastTeamRecordChange, applyBulkResultsInput, applyDailyResults, archiveCurrentSeason, awayColors, awayTeam, battingBaseColors, bestRecordTeam, bestRunDiff, bigMomentBanner, bulkResultsInput, bulkWarnings, bumpPlayoffScore, changeBoxStat, changeScore, clearDailyRow, clearFieldBall, controlsUnlocked, currentGame, cycleLiveLook, dashboardScoreboardAwayTeam, dashboardScoreboardGame, dashboardScoreboardHomeTeam, dashboardStories, data:presentationData, deletePlayer, deleteSeasonSnapshot, editTeam, expandedHistorySeasonIds, favoriteDivisionChaser, favoriteDivisionLeader, favoriteDivisionRank, favoriteGamesLeft, favoriteMarker, favoriteTeam, finalizeGame, gameTeamRecordLabel, getDailyRowIssue, homeColors, homeTeam, initializeBracketFromCurrentSeeds, isPlayoffLiveGame, isWorldSeriesGame, lastFinalAwayTeam, lastFinalGame, lastFinalHomeTeam, liveAwayLookLabel, liveHomeLookLabel, liveLeaderClass, liveTeamRecordLabel, newPlayer, newTeam, numberedTeams, playerNameInputRef, playoffAwayScore, playoffBracket, playoffBroadcastVars, playoffGameTitle, playoffHomeScore, playoffPicture, playoffSeedForTeam, playoffSeriesDropdownLabel, playoffSeriesOptions, recentlyUpdatedTeamId, renderBracketSeries, resetBallStrikeCount, resetCurrentMatch, resetLiveCountAndBases, resetLeague, resetRegularSeasonStats, resetSelectedPlayoffSeries, scoreFlashSide, selectedAdminRoster, selectedAdminTeam, selectedAdminTeamId, selectedDeletePlayerId, selectedPlayoffSeriesId, seriesStatusText, setBulkResultsInput, setData, setLiveHalf, setMidEndInningStatus, setNewPlayer, setNewTeam, setPlayoffAwayScore, setPlayoffHomeScore, setSelectedAdminTeamId, setSelectedDeletePlayerId, setSelectedPlayoffSeriesId, standings, teamAbbr, teamById, teams, tightestDivisionRace, toggleHistorySeason, toggleOutDot, triggerLiveMoment, undoLastPlay, updateBases, updateCount, updateCurrentGame, updateDailyRow, updateFieldBallResult, dropFieldBall, moveFieldRunner, removeFieldRunner, stealFieldRunner, startAnimatedFieldPlay, advanceAllFieldRunners, worstRecordTeam };

  return (
    <div className={`app-shell wide-shell nmlb-app ${awardsBroadcast.offseason ? "season-atmosphere-offseason" : `${seasonAtmosphereClass} ${gameNightThemeClass}`}`} data-broadcast-theme={shellTheme.id} style={broadcastThemeStyle(shellTheme)}>
      <header className="topbar nmlb7-header">
       <div>
  <div className="title-row">
    <h1><span className="nmlb7-diamond" aria-hidden="true"><span>⚾</span></span><span className="nmlb-wordmark">NMLB</span> <span className="nmlb-wordmark-long">Nicky's Major League Baseball</span></h1>
    <AnniversaryEmblem seasonName={data.activeSeasonName}/><span className="version-pill version-pill-v3">v7.17.0</span>
    <span className="nmlb-season-pill">{data.activeSeasonName||"Season 4"}{awardsBroadcast.offseason?(data.leagueExtras?.preparedSeason===data.activeSeasonName?" · PRESEASON PREPARATION":" · OFFSEASON"):data.leagueExtras?.seasonPhase==="postseason"||isPlayoffLiveGame?" · POSTSEASON":" · REGULAR SEASON"}</span>
  </div>
  <p>THE OFFICIAL LEAGUE EXPERIENCE · {awardsBroadcast.offseason ? "Offseason" : "League Command Center"}</p>
</div>
        <div className="topbar-actions"><LeagueNotices data={presentationData} teams={teams} onOpen={()=>setPage("operations")}/>
  {controlsUnlocked && (
    <button className="danger" onClick={resetLeague} title="Resets only this browser copy. Firebase is left untouched.">
      Emergency Local Reset
    </button>
  )}
</div>
</header>

<FeatureNavigation preferredId={featureRoute.id} page={page} sub={reportedSub?.page===page?reportedSub.sub:featureRoute.sub} unlocked={controlsUnlocked} navigate={navigateFeature}/>
<Checkpoints enabled={controlsUnlocked} data={data}/><NetworkCommercial ads={globalCommercials} onNavigate={setPage}/>
{awardsBroadcast.offseason?<div className="nmlb-offseason-banner"><strong>NMLB OFFSEASON</strong><span>Season honors complete · Preparing for the next chapter</span></div>:<WorldPulseRibbon data={data} teams={teams} playoffPicture={playoffPicture} page={page} />}
{controlsUnlocked&&awardsBroadcast.error&&<div role="alert" className="nmlb-broadcast-error">{awardsBroadcast.error}</div>}


      {!controlsUnlocked && (
        <details className="control-warning-wrap nmlb7-control-drawer">
          <summary>Commissioner access <span>· Authorized personnel only</span></summary>
          <div className="control-warning">DONT TOUCH ME! AUTHORIZED PERSONNEL ONLY</div>
          <div className="control-unlock-row">
            <input
              type="password"
              placeholder="Enter control password"
              value={controlPasswordInput}
              onChange={(e) => setControlPasswordInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") unlockControls();
              }}
            />
            <button onClick={unlockControls}>Unlock Controls</button>
          </div>
        </details>
      )}




     {page === "calendar" && <FandomPage key="calendar" ctx={{...pageContext,initialFanTab:'calendar'}}/>}
      {["commissioner","records","official-glory","official-milestones"].includes(page) && <CommissionerHome key={page+featureRoute.serial} ctx={pageContext} initialTab={page==="records"?"records":page==="official-glory"?"glory":page==="official-milestones"?"milestones":featureRoute.sub||undefined}/>}
      {page === "franchises" && <FranchiseLife ctx={pageContext}/>}
      {page === "life" && <><LeagueStation key={page+featureRoute.serial} ctx={pageContext}/><details><summary>League pulse and franchise archive</summary><LeaguePulseDesk ctx={pageContext}/><HistoryFeed ctx={pageContext}/><FranchiseLife ctx={pageContext}/></details></>}
      {["merch","official-merch","diamond-merch"].includes(page) && <FandomPage key={page} ctx={{...pageContext,initialFanTab:'merch',initialMerchScope:page==='diamond-merch'?'archive':page==='official-merch'?'league':'team'}}/>}
      {page === "dashboard" && <><Briefing ctx={pageContext}/><DashboardPage ctx={pageContext} /></>}

      {page === "live" && controlsUnlocked && <LivePage ctx={pageContext} />}

      {page === "daily" && controlsUnlocked && <DailyPage ctx={pageContext} />}

      {page === "bracket" && <BracketPage ctx={pageContext} />}

      {page === "standings" && <StandingsPage key={page+featureRoute.serial} ctx={pageContext} />}

      {page === "quick" && controlsUnlocked && <QuickPage ctx={pageContext} />}

      {page === "operations" && <OperationsCenter key={page+featureRoute.serial} ctx={pageContext}/> }
      {page === "history" && <HistoryPage ctx={pageContext} />}
      {page === "news" && <NetworkHome key={page+featureRoute.serial} ctx={pageContext} />}
      {page === "v4" && <V4CenterPage key={page+featureRoute.serial} ctx={pageContext} />}
      {page === "fandom" && <FandomPage key={page+featureRoute.serial} ctx={pageContext} />}
      {page === "league" && <LeagueHubPage key={page+featureRoute.serial} ctx={pageContext} />}
      {page === "office" && controlsUnlocked && <ModeratorHubPage key={page+featureRoute.serial} ctx={pageContext} />}
      {page === "bracketAdmin" && controlsUnlocked && <BracketAdminPage ctx={pageContext} />}

      {page === "guide" && <FeatureGuide ctx={pageContext}/>}
      {page === "integrity" && controlsUnlocked && <IntegrityChecker ctx={pageContext}/>}
      {page === "admin" && controlsUnlocked && <AdminPage ctx={pageContext} />}
      <EditorialPublisher data={presentationData} teams={teams} enabled={controlsUnlocked&&awardsBroadcast.ready&&!awardsBroadcast.active}/>
      <FanWirePublisher data={presentationData} teams={teams} playoffPicture={playoffPicture} enabled={controlsUnlocked&&awardsBroadcast.ready&&!awardsBroadcast.active}/>
      <footer className="nmlb7-footer"><strong>NMLB</strong><span>Nicky’s Major League Baseball · {data.activeSeasonName||"Season 4"} · v7.17.0</span><span>Every game writes history.</span></footer>
      {!awardsBroadcast.active&&!awardsBroadcast.offseason&&<OpeningDayWelcome opening={awardsBroadcast.opening}/> }
      {awardsBroadcast.active&&<NMLBAwardsShow session={awardsBroadcast.session} canControl={awardsBroadcast.canControl} canTakeControl={controlsUnlocked} onTakeControl={awardsBroadcast.takeover} onAdvance={awardsBroadcast.advance} onFinish={awardsBroadcast.finish} onCancel={awardsBroadcast.cancel} busy={awardsBroadcast.busy} error={awardsBroadcast.error}/>}
    </div>
  );
}
