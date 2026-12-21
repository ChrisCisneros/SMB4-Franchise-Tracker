import {finalizedOrganizationAwards} from '../utils/organizationalAwards';
import {getAutonomyState} from '../utils/autonomyEngine';
import { DAILY_ROWS } from "../config/constants";
import { defaultCurrentGame, defaultData, emptyDailyRow } from "../utils/gameState";
import { defaultPlayoffBracket, makeSafePlayoffBracket } from "../utils/playoffUtils";

export default function createSeasonActions({
  data, setData, setExpandedHistorySeasonIds, setPage, teamById, teams, broadcastActive,
  syncCurrentGameToFirebase, syncDailyResultsRowsToFirebase,
  syncLastFinalGameToFirebase, syncPlayoffBracketToFirebase,
  syncSeasonHistoryToFirebase, syncTeamsToFirebase, syncPlayersToFirebase, syncSeasonResetToFirebase,
}) {
  function resetLeague() {
    const typed = window.prompt(
      'Emergency local reset only. Firebase is NOT erased and may restore synced data. Type RESET LOCAL to continue:'
    );
    if (typed !== 'RESET LOCAL') return;
    if (!window.confirm('Reset this browser copy to defaults? Synced Firebase data is intentionally left untouched.')) return;
    setData({ ...defaultData, currentGame: defaultCurrentGame(), dailyResultsRows: Array.from({ length: DAILY_ROWS }, emptyDailyRow) });
    setPage("dashboard");
  }

  async function archiveCurrentSeason() {
  if(broadcastActive){window.alert("Finish the live Awards Night broadcast before archiving.");return;}
  const seasonName = window.prompt(
    "Name this season snapshot:",
    data.activeSeasonName || `Season ${new Date().getFullYear()}`
  );

  if (seasonName === null) return;

  const safeBracket = makeSafePlayoffBracket(data.playoffBracket);
  const championTeam = teamById(safeBracket.finals?.winnerTeamId);

  const snapshot = {
    leagueWorld:getAutonomyState(data,teams),
    memoryEvents:(data.leagueExtras?.makingHistory?.events||[]).filter(e=>e.season===data.activeSeasonName),
    id: crypto.randomUUID(),
    name: seasonName.trim() || data.activeSeasonName || `Season ${new Date().getFullYear()}`,
    seasonName: data.activeSeasonName || "Season 4",
    archivedAt: new Date().toISOString(),
    championTeamId: championTeam?.id || "",
    championAbbr: championTeam?.abbr || "TBD",
    teams: teams.map((team) => ({
      id: team.id,
      abbr: team.abbr,
      name: team.name,
      league: team.league,
      division: team.division,
      wins: Number(team.wins || 0),
      losses: Number(team.losses || 0),
      runDiff: Number(team.runDiff || 0),
      runsScored: Number(team.runsScored || 0),
      runsAllowed: Number(team.runsAllowed || 0),
    })),
    playoffBracket: safeBracket,
    calendar: {seasonCalendar:data.leagueExtras?.seasonCalendar||[],seasonSchedule:data.leagueExtras?.seasonSchedule||[],seasonStartMonday:data.leagueExtras?.seasonStartMonday||"",gameNightSchedule:data.leagueExtras?.gameNightSchedule||{},dayEventSchedule:data.leagueExtras?.dayEventSchedule||{},gameDayMeta:data.leagueExtras?.gameDayMeta||{}},
    games: (data.games || []).filter((game) => game.seasonName === (data.activeSeasonName || "Season 4")),
    players: (data.players || []).map((player) => ({
      id: player.id, teamId: player.teamId||"", name: player.name||"", number: player.number??"",
      seasonAB: Number(player.seasonAB || 0), seasonHits: Number(player.seasonHits || 0),
      seasonDoubles: Number(player.seasonDoubles || 0), seasonTriples: Number(player.seasonTriples || 0),
      seasonHR: Number(player.seasonHR || 0), seasonWalks: Number(player.seasonWalks || 0),
      seasonStrikeouts: Number(player.seasonStrikeouts || 0), seasonHBP: Number(player.seasonHBP || 0),
      seasonPitchingWins: Number(player.seasonPitchingWins || 0), seasonPitchingLosses: Number(player.seasonPitchingLosses || 0),
      careerAB: Number(player.careerAB || 0), careerHits: Number(player.careerHits || 0),
      careerDoubles: Number(player.careerDoubles || 0), careerTriples: Number(player.careerTriples || 0),
      careerHR: Number(player.careerHR || 0), careerWalks: Number(player.careerWalks || 0),
      careerStrikeouts: Number(player.careerStrikeouts || 0), careerHBP: Number(player.careerHBP || 0),
      careerPitchingWins: Number(player.careerPitchingWins || 0), careerPitchingLosses: Number(player.careerPitchingLosses || 0),
    })),
    organizationalAwards: finalizedOrganizationAwards(data),
    awards: (data.leagueExtras?.awards || []).filter((a) => a?.winner && (!a.season || a.season === (data.activeSeasonName || "Season 4"))).map((a)=>({...a})),
    postseasonAwards: (data.leagueExtras?.postseasonAwards || []).filter(a => a?.winner && (!a.season || a.season === (data.activeSeasonName || "Season 4"))).map(a=>({...a})),
    awardsAddress: (data.leagueExtras?.awardsAddresses || []).find(a=>a.season === (data.activeSeasonName || "Season 4")) || null,
    achievements: (data.leagueExtras?.achievements || []).filter((a) => !a.season || a.season === (data.activeSeasonName || "Season 4")).map((a)=>({...a})),
  };

  const nextHistory = [snapshot, ...(data.seasonHistory || [])];

  if(!(await syncSeasonHistoryToFirebase(nextHistory))){window.alert("Season history was not saved to Firebase. No local archive change was applied. Check your connection and try again.");return;}

  setData((prev) => ({
    ...prev,
    seasonHistory: nextHistory,
  }));

  setPage("history");
}

async function deleteSeasonSnapshot(snapshotId) {
  const snapshot = (data.seasonHistory || []).find((item) => item.id === snapshotId);

  if (!snapshot) return;

  if (
    !window.confirm(
      `Delete "${snapshot.name}" from season history? This cannot be undone.`
    )
  ) {
    return;
  }

  const nextHistory = (data.seasonHistory || []).filter(
    (item) => item.id !== snapshotId
  );

  if(!(await syncSeasonHistoryToFirebase(nextHistory))){window.alert("Season history was not saved to Firebase. No local archive change was applied. Check your connection and try again.");return;}

  setData((prev) => ({
    ...prev,
    seasonHistory: nextHistory,
  }));
}

function toggleHistorySeason(snapshotId) {
  setExpandedHistorySeasonIds((prev) =>
    prev.includes(snapshotId)
      ? prev.filter((id) => id !== snapshotId)
      : [...prev, snapshotId]
  );
}

  async function resetRegularSeasonStats() {
  if(broadcastActive){window.alert("Finish the live Awards Night broadcast before resetting the season.");return;}
  const season=data.activeSeasonName || "Season 4";
  const hasActivity=teams.some(t=>Number(t.wins||0)+Number(t.losses||0)>0)||(data.games||[]).some(g=>g.seasonName===season);
  const archived=(data.seasonHistory||[]).some(x=>x.seasonName===season||x.name===season);
  if(hasActivity&&!archived&&!window.confirm(`No archive matching ${season} was found. Resetting now can lose current-season standings and player totals. Continue without an archive?`))return;
  if (
    !window.confirm(
      "Reset all team records, run differential, live game, daily results, and playoff bracket for a new season? Teams and players will stay."
    )
  ) {
    return;
  }

  const resetTeams = teams.map((team) => ({
    ...team,
    wins: 0,
    losses: 0,
    runDiff: 0,
    runsScored: 0,
    runsAllowed: 0,
    streak: "",
  }));

  const resetGame = defaultCurrentGame();
  const resetDailyRows = Array.from({ length: DAILY_ROWS }, emptyDailyRow);
  const resetBracket = defaultPlayoffBracket();
  const resetPlayers = (data.players || []).map((player) => ({
    ...player,
    seasonAB: 0, seasonHits: 0, seasonDoubles: 0, seasonTriples: 0, seasonHR: 0,
    seasonWalks: 0, seasonStrikeouts: 0, seasonHBP: 0,
    seasonPitchingWins: 0, seasonPitchingLosses: 0,
    ab: 0, hits: 0, lastAB: ""
  }));

  // One atomic multi-path Firebase update. Games, career totals and archives are not touched.
  const payload={teams:resetTeams,players:resetPlayers,currentGame:resetGame,lastFinalGame:null,dailyResultsRows:resetDailyRows,playoffBracket:resetBracket};
  if(!(await syncSeasonResetToFirebase(payload))){window.alert("The season reset was not saved. No local reset was applied. Check your connection and permissions.");return;}

  setData((prev) => ({
    ...prev,
    teams: resetTeams,
    currentGame: resetGame,
    lastFinalGame: null,
    dailyResultsRows: resetDailyRows,
    playoffBracket: resetBracket,
    players: resetPlayers,
  }));

  setPage("dashboard");
}


  return {
    resetLeague, archiveCurrentSeason, deleteSeasonSnapshot,
    toggleHistorySeason, resetRegularSeasonStats,
  };
}
