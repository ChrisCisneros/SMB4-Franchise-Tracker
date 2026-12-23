import {fixtureNight} from '../utils/gameNightUtils';
import {makeLeaguePlan,scheduleSettings} from '../utils/leagueSchedule';
import {advanceHistory,finalSequence,nextFinalStamp} from '../utils/makingHistory';
import {anchorRegularFinals,isCalendarAnchorGame,nextCalendarIndexAfterGame,calendarGameMeta} from '../utils/seasonCalendarUtils';
import {getScheduledGameNight} from '../utils/gameNightUtils';
import {finalizeOperations} from '../utils/leagueOperations';
import {advanceAutonomyForGame} from '../utils/autonomyEngine';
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

  function applyDailyResults(request) {
    const single=request?.masterResult;
    if(!single){
      const batch=data.dailyResultsRows.filter(r=>r.fixture?.ordered);
      if(batch.length){
        const current=makeLeaguePlan(data,teams).master;
        let gap=false;
        for(const r of batch){
          const g=current[r.fixture.position-1];
          if(!g||g.masterKey!==r.fixture.masterKey||g.f||g.d<0||g.a!==r.awayTeamId||g.h!==r.homeTeamId){
            setBulkWarnings(['Master list changed. Check loaded games before reloading the batch.']);return;
          }
          if(!isValidDailyRow(r,batch))gap=true;
          else if(gap){setBulkWarnings(['Finish earlier SMB4 rows first to preserve streak order.']);return;}
        }
      }
      const scored=new Set((data.games||[]).filter(g=>g.seasonName===data.activeSeasonName&&g.status==='Final'&&g.masterKey).map(g=>g.masterKey));
      if(data.dailyResultsRows.some(r=>r.fixture?.masterKey&&r.fixture.a===r.awayTeamId&&r.fixture.h===r.homeTeamId&&scored.has(r.fixture.masterKey)&&isValidDailyRow(r,data.dailyResultsRows))){
        setBulkWarnings(['A loaded matchup is already final. Clear the stale row before applying results.']);
        return;
      }
    }
    setData((prev) => {
      const rowsToApply = single?[single]:prev.dailyResultsRows.filter((row) => isValidDailyRow(row, prev.dailyResultsRows));
      if (!rowsToApply.length) return prev;
      const updatedTeams = [...prev.teams];
      const newGames = [...prev.games];
      const plan=makeLeaguePlan(prev,teams);
      const selected=single&&plan.master.find(g=>g.masterKey===single.masterKey);
      if(single&&(!selected||selected.f||selected.d<0||selected.d!==single.d||single.season!==prev.activeSeasonName||
        selected.a!==single.awayTeamId||selected.h!==single.homeTeamId||selected.num||!isValidDailyRow(single,[single])||
        prev.dailyResultsRows.some(r=>r.fixture?.masterKey===single.masterKey)))return prev;
      const day=single?selected.d:prev.dailyLeagueSeason===prev.activeSeasonName&&Number.isInteger(prev.dailyLeagueSlot)?prev.dailyLeagueSlot:plan.today;
      const dailyPlan=day<plan.today?makeLeaguePlan(prev,teams,true,day):plan;
      const fixtures=dailyPlan.games.filter(g=>g.kind!=='Projected'&&g.d===day&&!g.f);
      const consumed=new Set(prev.games.filter(g=>g.seasonName===prev.activeSeasonName&&g.status==='Final'&&g.masterKey).map(g=>g.masterKey));
      const stale=rowsToApply.some(r=>r.fixture?.masterKey&&r.fixture.a===r.awayTeamId&&r.fixture.h===r.homeTeamId&&consumed.has(r.fixture.masterKey));
      if(stale)return prev;
      const draw=plan.games.filter(g=>g.kind==='Projected'&&g.d>=plan.today).map(g=>[g.d,g.a,g.h]);
      // Keep the published dates and giveaways between score batches. Explicit edits still win.
      const published=plan.master.filter(g=>g.kind==='Listed'&&g.d>=0).map(g=>[g.masterKey,g.d,g.promo||'',g.time||'']);
      let nextExtras={...prev.leagueExtras,leaguePlan:{...scheduleSettings(prev),draw,published}};

      const simulationBatchId = crypto.randomUUID();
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
          awayScore, homeScore, status: "Final", quickEntry: true, simulationBatchId,
          gameType: "regular", inning: Number(row.innings || 9), innings: Number(row.innings || 9),
          extraInnings: Number(row.innings || 9) > 9, walkoff: Boolean(row.walkoff),
          winnerTeamId: awayWon?row.awayTeamId:row.homeTeamId, loserTeamId:awayWon?row.homeTeamId:row.awayTeamId, margin:Math.abs(margin), totalRuns:awayScore+homeScore,
          gameNote: row.note || "", source: "simulation", seasonName: prev.activeSeasonName || "Season 4",
          inningsKnown: Boolean(row.inningsKnown || Number(row.innings)>9), walkoffVerified: Boolean(row.walkoff),
          finalSequence: finalSequence(newGames), finalizedAt: nextFinalStamp(newGames)
        };
        const gameContext={...prev,games:newGames,leagueExtras:nextExtras};
        if(!isCalendarAnchorGame(finished,gameContext,prev.teams)){
          finished.leagueSlot=day;
          const same=g=>g.a===row.awayTeamId&&g.h===row.homeTeamId;
          const requested=single?.masterKey||row.fixture?.masterKey;
          let at=requested?fixtures.findIndex(g=>same(g)&&g.masterKey===requested&&!consumed.has(g.masterKey)):-1;
          if(at<0)at=fixtures.findIndex(g=>same(g)&&!consumed.has(g.masterKey));
          let match=requested?plan.master.find(g=>g.masterKey===requested&&!g.f&&same(g)&&!consumed.has(g.masterKey)):null;
          if(!match&&at>=0)match=fixtures.splice(at,1)[0];
          if(!match?.masterKey){
            const listed=plan.master.find(g=>!g.f&&g.kind==='Listed'&&same(g)&&!consumed.has(g.masterKey)&&
              (g.masterKey===requested||!requested));
            if(listed)match=listed;
          }
          if(match?.masterKey){consumed.add(match.masterKey);if(match.d>=0)finished.leagueSlot=match.d;}
          const saved=row.fixture;
          if(match?.masterKey)finished.masterKey=match.masterKey;
          const fixture=match?.masterKey?match:saved&&saved.d===day&&saved.a===row.awayTeamId&&saved.h===row.homeTeamId?saved:match;
          if(fixture){
            finished.scheduledFirstPitch=fixture.time||'';
            if(match?.farewell)finished.homeFinale=true;
            if(Number.isFinite(match?.demand))finished.projectedDemand=match.demand;
            if(fixture.promo)finished.promotion=fixtureNight(fixture.promo);
          }
        }
        if(isCalendarAnchorGame(finished,gameContext,prev.teams)){
          const n=anchorRegularFinals(gameContext,prev.teams).length+1;
          if(n<=40){const meta=calendarGameMeta(gameContext,n);finished.seasonGameNumber=n;finished.scheduledFirstPitch=meta.startTime;finished.scheduledTimeType=meta.timeType;finished.promotion=getScheduledGameNight(gameContext,n)||null;const nextIndex=nextCalendarIndexAfterGame(gameContext,prev.teams,n);if(nextIndex!==null)nextExtras={...nextExtras,seasonDayIndex:nextIndex};}
        }
        finished.operations=finalizeOperations(gameContext,finished,beforeTeams,finished.promotion);
        const life=advanceHistory({...gameContext,leagueExtras:nextExtras},beforeTeams,updatedTeams,finished);
        nextExtras=life.extras;finished.historyMilestones=life.events;
        nextExtras=advanceAutonomyForGame({...gameContext,leagueExtras:nextExtras},finished,updatedTeams);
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
        dailyLeagueSlot:single?(prev.dailyLeagueSlot??null):prev.dailyResultsRows.some(r=>!rowsToApply.includes(r)&&(r.awayTeamId||r.homeTeamId||r.homeScore!==''||r.awayScore!==''))?day:null,
        dailyResultsRows: single?prev.dailyResultsRows:prev.dailyResultsRows.map((row) =>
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
