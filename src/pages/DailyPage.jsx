import {DailySlate} from '../components/LeagueCalendar';
import {gameDetailLabel} from '../utils/makingHistory';
import {latestSimulationBatch, notableSimulationGames} from '../utils/simulationReview';
import React, { useMemo, useState } from "react";
import { teamOptionLabel } from "../utils/standingsUtils";

export default function DailyPage({ ctx }) {
  const { addDailyRows, applyBulkResultsInput, applyDailyResults, bulkResultsInput, bulkWarnings, clearDailyRow, data, getDailyRowIssue, numberedTeams, setBulkResultsInput, setData, syncLeagueExtrasToFirebase, teams, updateDailyRow } = ctx;
  const [reviewFilter, setReviewFilter] = useState("all");
  const latestBatch = useMemo(() => latestSimulationBatch(data.games || [], data.activeSeasonName), [data.games, data.activeSeasonName]);
  const recentNotableGames = useMemo(() => notableSimulationGames(latestBatch, data.leagueExtras?.simulationHighlights || [], reviewFilter), [latestBatch, data.leagueExtras?.simulationHighlights, reviewFilter]);
  const promoteGame = (game) => {
    if (!latestBatch.some(g => g.id === game.id)) return;
    const away = teams.find((team) => team.id === game.awayTeamId);
    const home = teams.find((team) => team.id === game.homeTeamId);
    if (!away || !home) return;
    const innings = Number(game.innings || game.inning || 9);
    const margin = Math.abs(Number(game.awayScore || 0) - Number(game.homeScore || 0));
    const headline = innings >= 12 ? `${away.abbr} and ${home.abbr} survive a ${innings}-inning marathon` : game.walkoff ? `${home.abbr} walks it off against ${away.abbr}` : `${away.abbr}–${home.abbr} becomes an instant classic`;
    const nextHighlight = { id: crypto.randomUUID(), gameId: game.id, createdAt: new Date().toISOString(), headline, category: "Simulation Classic", detail: `${away.abbr} ${game.awayScore}, ${home.abbr} ${game.homeScore} · ${gameDetailLabel(game)}${margin <= 1 ? " · one-run finish" : ""}.`, teams: [away.abbr, home.abbr], source: "simulation" };
    const extras = data.leagueExtras || {};
    const nextExtras = { ...extras, simulationHighlights: [nextHighlight, ...(extras.simulationHighlights || []).filter((x) => x.gameId !== game.id)].slice(0, 80) };
    syncLeagueExtrasToFirebase?.(nextExtras);
    setData((prev) => ({ ...prev, leagueExtras: nextExtras }));
  };
  const isPromoted = (game) => (data.leagueExtras?.simulationHighlights || []).some((x) => x.gameId === game.id);

  function scoreKeys(e){if(!['Enter','ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Tab'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey)return;const fields=[...e.currentTarget.closest('.daily-results-table').querySelectorAll('input[data-score]')];const i=fields.indexOf(e.currentTarget);const delta=e.key==='ArrowUp'?-2:e.key==='ArrowDown'?2:e.key==='ArrowLeft'||(e.key==='Tab'&&e.shiftKey)?-1:1;const next=fields[i+delta];if(next){e.preventDefault();next.focus();next.select();}}
  return (
    <div className="daily-page-wrap"><DailySlate ctx={ctx}/>
              <div className="card">
                <div className="daily-header-row">
                  <div>
                    <h2>Daily Results</h2>
                    <p className="muted">Use this for the other games on the schedule. Blank rows are ignored. Enter earlier games first. Innings and walk-offs are optional; scores always count. Use Enter, Tab or arrow keys to move between score boxes.</p>
                  </div>
                  <div className="daily-controls">
                    <input type="date" value={data.dailyResultsDate} onChange={(e) => setData((prev) => ({ ...prev, dailyResultsDate: e.target.value }))} />
                    <button onClick={() => addDailyRows(5)}>Add 5 Rows</button>
                    <button onClick={() => addDailyRows(10)}>Add 10 Rows</button>
                    <button onClick={applyDailyResults}>Apply All Valid Results</button>
                  </div>
                </div>
    
                <div className="daily-results-table">
                  <div className="daily-results-head">
                    <div>Away</div><div>Away Score</div><div>Home</div><div>Home Score</div><div>Inn.</div><div>Note</div><div>Status</div><div>Clear</div>
                  </div>
                  {data.dailyResultsRows.map((row) => {
                    const away = teams.find((t) => t.id === row.awayTeamId);
                    const home = teams.find((t) => t.id === row.homeTeamId);
                    const issue = getDailyRowIssue(row, data.dailyResultsRows);
                    return (
                      <div className="daily-results-row" key={row.id}>
                        <div>
                          {row.fixture?.ordered&&<small>#{row.fixture.position} · M{1+Math.floor(row.fixture.d/28)} D{1+row.fixture.d%28}</small>}
                          <select disabled={!!row.fixture?.ordered} value={row.awayTeamId} onChange={(e) => updateDailyRow(row.id, "awayTeamId", e.target.value)}>
                            <option value="">Away team</option>
                            {numberedTeams.map((team) => <option value={team.id} key={team.id}>{`${team.listNumber}. ${teamOptionLabel(team)}`}</option>)}
                          </select>
                        </div>
                        <div><input data-score="away" onKeyDown={scoreKeys} onFocus={e=>e.target.select()} type="number" value={row.awayScore} onChange={(e) => updateDailyRow(row.id, "awayScore", e.target.value)} placeholder="0" /></div>
                        <div>
                          <select disabled={!!row.fixture?.ordered} value={row.homeTeamId} onChange={(e) => updateDailyRow(row.id, "homeTeamId", e.target.value)}>
                            <option value="">Home team</option>
                            {numberedTeams.map((team) => <option value={team.id} key={team.id}>{`${team.listNumber}. ${teamOptionLabel(team)}`}</option>)}
                          </select>
                        </div>
                        <div><input data-score="home" onKeyDown={scoreKeys} onFocus={e=>e.target.select()} type="number" value={row.homeScore} onChange={(e) => updateDailyRow(row.id, "homeScore", e.target.value)} placeholder="0" /></div>
                        <div><input className="daily-innings-input" type="number" min="1" max="30" value={row.innings ?? "9"} onChange={(e) => updateDailyRow(row.id, "innings", e.target.value)} title="Final innings" /></div>
                        <div className="daily-note-cell"><input className="daily-note-input" value={row.note || ""} onChange={(e) => updateDailyRow(row.id, "note", e.target.value)} placeholder="Optional" /><label title="Mark as a walk-off"><input type="checkbox" checked={Boolean(row.walkoff)} onChange={(e) => updateDailyRow(row.id, "walkoff", e.target.checked)} /> WO</label></div>
                        <div className="daily-status-cell">
                          {issue === "applied" && <span className="status-pill applied">Applied</span>}
                          {issue === "same-team" && <span className="status-pill invalid">Same Team</span>}
                          {issue === "duplicate-team" && <span className="status-pill invalid">Duplicate Team</span>}
                          {issue === "invalid-detail" && <span className="status-pill invalid">Check details</span>}
                          {issue === "tie" && <span className="status-pill invalid">No Ties</span>}
                          {issue === "ready" && <span className="status-pill ready">Ready</span>}
                          {(issue === "empty" || issue === "incomplete") && <span className="status-pill empty">Waiting</span>}
                          {away && home && row.awayScore !== "" && row.homeScore !== "" && issue !== "tie" && <div className="muted small-text">{Number(row.awayScore) > Number(row.homeScore) ? away.abbr : home.abbr}</div>}
                        </div>
                        <div><button className="danger" onClick={() => clearDailyRow(row.id)}>Clear</button></div>
                      </div>
                    );
                  })}
                </div>
              </div>
    
              <div className="card daily-bulk-card">
              <div className="card daily-helper-card">
                <h3>Teams Added In These Rows</h3>
                <p className="muted">Filled rows light up the teams currently included in Daily Results so you can spot duplicates fast.</p>
                <div className="team-status-grid">
                  {numberedTeams.map((team) => {
                    const relatedRows = data.dailyResultsRows.filter((row) => row.awayTeamId === team.id || row.homeTeamId === team.id);
                    const isAdded = relatedRows.some((row) => row.awayTeamId && row.homeTeamId && row.awayScore !== "" && row.homeScore !== "");
                    const isOpen = relatedRows.length > 0;
    
                    return (
                      <div
                        key={`daily-status-${team.id}`}
                        className={`team-status-chip ${isAdded ? "is-added" : isOpen ? "is-open" : ""}`}
                      >
                        <span className="team-status-abbr">{team.abbr}</span>
                        <span className="team-status-name">{team.city} {team.name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
    
                <h3>Bulk Results Entry</h3>
                <p className="muted">One game per line. Examples: <strong>1 3 2 4</strong>, <strong>sf 5 sd 2</strong>, or <strong>laa 3 tex 2 15</strong> for a 15-inning final. Append WO for a confirmed home walk-off.</p>
                {bulkWarnings.length > 0 && (
                  <div className="bulk-warning-box">
                    <strong>Skipped lines</strong>
                    {bulkWarnings.map((warning, index) => <div key={`${warning}-${index}`}>{warning}</div>)}
                  </div>
                )}
                <textarea
                  className="bulk-results-input"
                  value={bulkResultsInput}
                  onChange={(e) => setBulkResultsInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      applyBulkResultsInput();
                    }
                  }}
                  placeholder={"1 3 2 4\nsf 5 sd 2\n7 1 12 6"}
                  rows={8}
                />
                <div className="inline-buttons">
                  <button onClick={applyBulkResultsInput}>Fill Rows From Bulk Entry</button>
                </div>
              </div>
              <section className="card v66-simulation-review">
                <div className="daily-header-row"><div><div className="operator-kicker">V6.6 · SIMULATION REVIEW</div><h2>Final Week Classics Desk</h2><p className="muted">Only the latest submitted results appear here. All finals still count automatically; older promotions remain in News. {latestBatch.length > 0 ? `Latest submission: ${latestBatch.length} game${latestBatch.length === 1 ? "" : "s"}.` : ""}</p></div><div className="operator-segmented">{[["all","All"],["unreviewed","Unreviewed"],["promoted","Promoted"]].map(([value,label])=><button key={value} className={reviewFilter===value?"is-active":""} onClick={()=>setReviewFilter(value)}>{label}</button>)}</div></div>
                <div className="v66-simulation-grid">{recentNotableGames.length ? recentNotableGames.map((game) => { const away=teams.find((team)=>team.id===game.awayTeamId); const home=teams.find((team)=>team.id===game.homeTeamId); const innings=Number(game.innings||game.inning||9); return <article key={game.id}><div><small>{isPromoted(game)?"PROMOTED":"NOTABLE FINAL"}</small><strong>{away?.abbr||"AWY"} {game.awayScore} · {home?.abbr||"HME"} {game.homeScore}</strong><span>{gameDetailLabel(game)}{Number.isInteger(game.leagueSlot)&&game.leagueSlot>=0?` · Day ${game.leagueSlot+1}`:""}{game.walkoff?" · WALK-OFF":""}{Math.abs(Number(game.awayScore||0)-Number(game.homeScore||0))<=1?" · ONE-RUN GAME":""}</span></div>{isPromoted(game)?<b className="v66-reviewed-pill">✓ IN NEWS</b>:<button type="button" onClick={()=>promoteGame(game)}>Promote to News</button>}</article>; }) : <p className="muted">{latestBatch.length ? "No notable finals in this submission match the selected filter." : "Submit results to review notable games from that batch. Older games remain in league history."}</p>}</div>
              </section>
            </div>
  );
}
