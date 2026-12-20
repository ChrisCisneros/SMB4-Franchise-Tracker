import {advanceHistory,finalSequence,nextFinalStamp} from '../utils/makingHistory';
import {anchorRegularFinals,isCalendarAnchorGame,nextCalendarIndexAfterGame,calendarGameMeta} from '../utils/seasonCalendarUtils';
import {getScheduledGameNight} from '../utils/gameNightUtils';
import {finalizeOperations} from '../utils/leagueOperations';
import { emptyDailyRow } from "../utils/gameState";

export default function createDailyResultsController({
  data, setData, bulkResultsInput, setBulkResultsInput, setBulkWarnings,
  teamNumberLookup, teamAbbrLookup, teams, syncTeamsToFirebase, syncGamesToFirebase, syncLeagueExtrasToFirebase,
}) {
  function updateDailyRow(rowId, field, value) {
    setData((prev) => ({ ...prev, dailyResultsRows: prev.dailyResultsRows.map((row) => row.id === rowId ? { ...row, [field]: value, ...(field==="innings"?{inningsKnown:value!==""}:{}), applied: false } : row) }));
  }

  function clearDailyRow(rowId) {
    setData((prev) => ({ ...prev, dailyResultsRows: prev.dailyResultsRows.map((row) => row.id === rowId ? { ...emptyDailyRow(), id: row.id } : row) }));
  }

  function addDailyRows(count = 5) {
    setData((prev) => ({ ...prev, dailyResultsRows: [...prev.dailyResultsRows, ...Array.from({ length: count }, emptyDailyRow)] }));
  }

  function applyBulkResultsInput() {
    const lines = bulkResultsInput.split("\n").map((line) => line.trim()).filter(Boolean);
    if (!lines.length) return;

    const warnings = [];
    const parsedRows = [];
    lines.forEach((line, index) => {
      const parts = line.split(/\s+/).filter(Boolean);
      if (parts.length < 4 || parts.length > 6) {
        warnings.push(`Line ${index + 1} skipped: use "away score home score" or add innings as a fifth value.`);
        return;
      }

      const [awayToken, awayScoreRaw, homeToken, homeScoreRaw, detail, flag] = parts;
      const inningsRaw = detail?.toUpperCase() === "WO" ? undefined : detail;
      const walkoff = detail?.toUpperCase() === "WO" || flag?.toUpperCase() === "WO";
      const awayKey = awayToken.toUpperCase();
      const homeKey = homeToken.toUpperCase();
      const awayTeamId = teamNumberLookup[awayToken] || teamAbbrLookup[awayKey];
      const homeTeamId = teamNumberLookup[homeToken] || teamAbbrLookup[homeKey];
      const awayScore = Number(awayScoreRaw);
      const homeScore = Number(homeScoreRaw);
      const innings = inningsRaw === undefined ? 9 : Number(inningsRaw);

      if (flag && (flag.toUpperCase()!=="WO" || detail?.toUpperCase()==="WO")) { warnings.push(`Line ${index + 1} skipped: optional final flag must be WO.`); return; }
      if (walkoff && homeScore <= awayScore) { warnings.push(`Line ${index + 1} skipped: a walk-off must be a home win.`); return; }
      if (!awayTeamId || !homeTeamId) {
        warnings.push(`Line ${index + 1} skipped: team not recognized.`);
        return;
      }
      if (awayTeamId === homeTeamId) {
        warnings.push(`Line ${index + 1} skipped: same team used twice.`);
        return;
      }
      if (!Number.isInteger(awayScore) || !Number.isInteger(homeScore) || awayScore < 0 || homeScore < 0) {
        warnings.push(`Line ${index + 1} skipped: scores must be numbers.`);
        return;
      }
      if (awayScore === homeScore) {
        warnings.push(`Line ${index + 1} skipped: ties are not allowed.`);
        return;
      }
      if (!Number.isInteger(innings) || innings < 1 || innings > 30) {
        warnings.push(`Line ${index + 1} skipped: innings must be a whole number from 1 to 30.`);
        return;
      }
      parsedRows.push({
        id: crypto.randomUUID(),
        awayTeamId,
        homeTeamId,
        awayScore: String(awayScore),
        homeScore: String(homeScore),
        innings: String(innings),
        inningsKnown: inningsRaw !== undefined,
        walkoff,
        note: "",
        applied: false,
      });
    });

    setBulkWarnings(warnings);
    if (!parsedRows.length) {
      setBulkResultsInput("");
      return;
    }

    setData((prev) => {
      const updatedRows = [...prev.dailyResultsRows];
      let parsedIndex = 0;

      for (let i = 0; i < updatedRows.length && parsedIndex < parsedRows.length; i += 1) {
        const row = updatedRows[i];
        const isEmpty = !row.awayTeamId && !row.homeTeamId && row.awayScore === "" && row.homeScore === "";
        if (isEmpty) {
          updatedRows[i] = { ...parsedRows[parsedIndex], id: row.id };
          parsedIndex += 1;
        }
      }

      while (parsedIndex < parsedRows.length) {
        updatedRows.push(parsedRows[parsedIndex]);
        parsedIndex += 1;
      }

      return { ...prev, dailyResultsRows: updatedRows };
    });

    setBulkResultsInput("");
  }

  function getDailyRowIssue(row, allRows) {
    if (!row.awayTeamId && !row.homeTeamId && row.awayScore === "" && row.homeScore === "") return "empty";
    if (row.awayTeamId && row.awayTeamId === row.homeTeamId) return "same-team";
    if (row.awayScore !== "" && row.homeScore !== "" && Number(row.awayScore) === Number(row.homeScore)) return "tie";
    if (!row.awayTeamId || !row.homeTeamId || row.awayScore === "" || row.homeScore === "") return row.applied ? "applied" : "incomplete";
    if (row.applied) return "applied";
    if (![row.awayScore,row.homeScore].every(v=>Number.isInteger(Number(v))&&Number(v)>=0) || (row.innings!==""&&(!Number.isInteger(Number(row.innings||9))||Number(row.innings||9)<1||Number(row.innings||9)>30)) || (row.walkoff&&Number(row.awayScore)>=Number(row.homeScore))) return "invalid-detail";
    return "ready";
  }

  function isValidDailyRow(row, allRows) {
    return getDailyRowIssue(row, allRows) === "ready";
  }

function nextStreak(result, current = "") {
  const letter = String(current || "").slice(0, 1);
  const count = Number(String(current || "").slice(1)) || 0;

  if (letter === result) {
    return `${result}${count + 1}`;
  }

  return `${result}1`;
}

  function applyDailyResults() {
    setData((prev) => {
      const rowsToApply = prev.dailyResultsRows.filter((row) => isValidDailyRow(row, prev.dailyResultsRows));
      if (!rowsToApply.length) return prev;
      const updatedTeams = [...prev.teams];
      const newGames = [...prev.games];
      let nextExtras=prev.leagueExtras||{};

      rowsToApply.forEach((row) => {
        const awayScore = Number(row.awayScore);
        const homeScore = Number(row.homeScore);
        const awayWon = awayScore > homeScore;
        const homeWon = homeScore > awayScore;
        const margin = homeScore - awayScore;

        const beforeTeams=[...updatedTeams];
        const awayIndex = updatedTeams.findIndex((team) => team.id === row.awayTeamId);
        const homeIndex = updatedTeams.findIndex((team) => team.id === row.homeTeamId);

        if (awayIndex >= 0) updatedTeams[awayIndex] = {
  ...updatedTeams[awayIndex],

  wins: updatedTeams[awayIndex].wins + (awayWon ? 1 : 0),
  losses: updatedTeams[awayIndex].losses + (homeWon ? 1 : 0),

  runsScored: (updatedTeams[awayIndex].runsScored || 0) + awayScore,
  runsAllowed: (updatedTeams[awayIndex].runsAllowed || 0) + homeScore,

  runDiff:
  Number(updatedTeams[awayIndex].runDiff || 0) + (awayScore - homeScore),

  streak: nextStreak(awayWon ? "W" : "L", updatedTeams[awayIndex].streak),
};
        if (homeIndex >= 0) updatedTeams[homeIndex] = {
  ...updatedTeams[homeIndex],

  wins: updatedTeams[homeIndex].wins + (homeWon ? 1 : 0),
  losses: updatedTeams[homeIndex].losses + (awayWon ? 1 : 0),

  runsScored: (updatedTeams[homeIndex].runsScored || 0) + homeScore,
  runsAllowed: (updatedTeams[homeIndex].runsAllowed || 0) + awayScore,

  runDiff:
  Number(updatedTeams[homeIndex].runDiff || 0) + (homeScore - awayScore),

  streak: nextStreak(homeWon ? "W" : "L", updatedTeams[homeIndex].streak),
};

        const finished={
          id: crypto.randomUUID(), date: prev.dailyResultsDate,
          awayTeamId: row.awayTeamId, homeTeamId: row.homeTeamId,
          awayScore, homeScore, status: "Final", quickEntry: true,
          gameType: "regular", inning: Number(row.innings || 9), innings: Number(row.innings || 9),
          extraInnings: Number(row.innings || 9) > 9, walkoff: Boolean(row.walkoff),
          winnerTeamId: awayWon?row.awayTeamId:row.homeTeamId, loserTeamId:awayWon?row.homeTeamId:row.awayTeamId, margin:Math.abs(margin), totalRuns:awayScore+homeScore,
          gameNote: row.note || "", source: "simulation", seasonName: prev.activeSeasonName || "Season 4",
          inningsKnown: Boolean(row.inningsKnown || Number(row.innings)>9), walkoffVerified: Boolean(row.walkoff),
          finalSequence: finalSequence(newGames), finalizedAt: nextFinalStamp(newGames)
        };
        const gameContext={...prev,games:newGames,leagueExtras:nextExtras};
        if(isCalendarAnchorGame(finished,gameContext,prev.teams)){
          const n=anchorRegularFinals(gameContext,prev.teams).length+1;
          if(n<=40){const meta=calendarGameMeta(gameContext,n);finished.seasonGameNumber=n;finished.scheduledFirstPitch=meta.startTime;finished.scheduledTimeType=meta.timeType;finished.promotion=getScheduledGameNight(gameContext,n)||null;const nextIndex=nextCalendarIndexAfterGame(gameContext,prev.teams,n);if(nextIndex!==null)nextExtras={...nextExtras,seasonDayIndex:nextIndex};}
        }
        finished.operations=finalizeOperations(gameContext,finished,beforeTeams,finished.promotion);
        const life=advanceHistory({...gameContext,leagueExtras:nextExtras},beforeTeams,updatedTeams,finished);
        nextExtras=life.extras;finished.historyMilestones=life.events;
        newGames.unshift(finished);
      });

      syncTeamsToFirebase(updatedTeams);
      syncGamesToFirebase?.(newGames);
      if(nextExtras!==prev.leagueExtras)syncLeagueExtrasToFirebase?.(nextExtras);

      return {
        ...prev,
        teams: updatedTeams,
        games: newGames,
        leagueExtras:nextExtras,
        dailyResultsRows: prev.dailyResultsRows.map((row) =>
          isValidDailyRow(row, prev.dailyResultsRows)
            ? { ...emptyDailyRow(), id: row.id }
            : row
        ),
      };
    });
  }

  return {
    updateDailyRow, clearDailyRow, addDailyRows, applyBulkResultsInput,
    getDailyRowIssue, isValidDailyRow, nextStreak, applyDailyResults,
  };
}
