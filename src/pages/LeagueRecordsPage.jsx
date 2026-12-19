import SeasonRecordDesk from "../components/SeasonRecordDesk";
import {enabled} from "../utils/seasonRecords";
import React, { useMemo } from "react";
import { buildLeagueRecords, formatPct } from "../utils/recordsUtils";
import { buildNMLBUniverse } from "../utils/nmlbUniverseUtils";
import { buildPostseasonPush } from "../utils/postseasonPushUtils";
import PlayerRecordBookPanel from "../components/PlayerRecordBookPanel";

function LeaderNames({ rows, valueKey, suffix = "" }) {
  if (!rows?.length) return <span className="records-empty-inline">No archived result yet</span>;
  const value = rows[0]?.[valueKey] ?? 0;
  return (
    <>
      <strong>{rows.map((row) => row.abbr).join(" · ")}</strong>
      <span>{value}{suffix}</span>
    </>
  );
}

function RecordCard({ eyebrow, title, children, detail }) {
  return (
    <div className="record-spotlight-card">
      <div className="record-eyebrow">{eyebrow}</div>
      <h3>{title}</h3>
      <div className="record-spotlight-value">{children}</div>
      {detail && <p>{detail}</p>}
    </div>
  );
}

function RankingTable({ title, rows, value, note }) {
  return (
    <div className="card records-table-card">
      <div className="records-section-heading">
        <div>
          <div className="records-section-kicker">Leaderboard</div>
          <h3>{title}</h3>
        </div>
        {note && <span className="records-table-note">{note}</span>}
      </div>
      {rows.length === 0 ? (
        <p className="muted">No qualifying archived seasons yet.</p>
      ) : (
        <div className="records-ranking-list">
          {rows.map((row, index) => (
            <div className="records-ranking-row" key={`${title}-${row.teamId}`}>
              <span className="records-rank">{index + 1}</span>
              <span className="records-team-block">
                <strong>{row.abbr}</strong>
                <small>{row.name}</small>
              </span>
              <strong className="records-ranking-value">{value(row)}</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TeamPillList({ title, subtitle, rows, emptyText = "Nobody yet." }) {
  return (
    <div className="card records-list-card">
      <div className="records-section-kicker">NMLB ARCHIVE</div>
      <h3>{title}</h3>
      <p className="muted">{subtitle}</p>
      {rows.length ? (
        <div className="records-team-pills">
          {rows.map((row) => (
            <span key={`${title}-${row.teamId}`} className="records-team-pill">
              {row.abbr}
            </span>
          ))}
        </div>
      ) : (
        <div className="records-all-clear">{emptyText}</div>
      )}
    </div>
  );
}

function SingleSeasonCard({ label, entry, formatter }) {
  return (
    <div className="records-season-card">
      <span>{label}</span>
      {entry ? (
        <>
          <strong>{entry.abbr}</strong>
          <b>{formatter(entry)}</b>
          <small>{entry.seasonName}</small>
        </>
      ) : (
        <em>No data</em>
      )}
    </div>
  );
}

export default function LeagueRecordsPage({ ctx }) {
  const { data, teams, playoffPicture } = ctx;
  const settings=data.leagueExtras?.recordCategorySettings||{};
  const majorPlayerRecords = (data.leagueExtras?.majorPlayerRecords || []).filter(r=>enabled(settings,"career",r.stat));
  const nmlb = useMemo(()=>buildNMLBUniverse(data,teams,playoffPicture||[]),[data,teams,playoffPicture]);
  const postseasonPush = useMemo(()=>buildPostseasonPush(data,teams),[data,teams]);
  const records = useMemo(
    () => buildLeagueRecords(data.seasonHistory || [], teams || []),
    [data.seasonHistory, teams]
  );

  if (!records.seasons.length) {
    return (
      <div className="records-page">
        <SeasonRecordDesk ctx={ctx}/>
        <div className="card records-empty-state">
          <div className="records-section-kicker">League Records</div>
          <h2>The record book is waiting for its first archived season.</h2>
          <p className="muted">
            Archive a completed season from Season History and this page will build itself automatically.
          </p>
        </div>
      </div>
    );
  }

  const s = records.singleSeason;

  return (
    <div className="records-page">
        <SeasonRecordDesk ctx={ctx}/>
      <section className="records-hero card">
        <div>
          <div className="records-hero-kicker">NMLB 6.5 · HALL OF RECORDS</div>
          <h2>NMLB Hall of Records</h2>
          <p>
            Every championship, playoff run, dynasty, drought, and ridiculous season preserved from the archive.
          </p>
        </div>
        <div className="records-hero-stats">
          <div><strong>{records.summary.seasonsArchived}</strong><span>Seasons</span></div>
          <div><strong>{records.summary.championsCrowned}</strong><span>Champions</span></div>
          <div><strong>{records.summary.teamsTracked}</strong><span>Franchises</span></div>
        </div>
      </section>

      <section className="card v66-record-command">
        <div className="records-section-heading"><div><div className="records-section-kicker">V6.6 · THE POSTSEASON PUSH</div><h3>Record Chase Command</h3></div><span className="records-table-note">Curated history watches, not ordinary milestones</span></div>
        {postseasonPush.topAlert&&<div className="v66-record-lead"><span>{postseasonPush.topAlert.badge}</span><strong>{postseasonPush.topAlert.headline}</strong><p>{postseasonPush.topAlert.detail}</p></div>}
        <div className="v66-record-watch-grid">
          {postseasonPush.teamChases.slice(0,6).map(x=><article key={x.id}><small>{x.urgency}</small><strong>{x.team.abbr}</strong><b>{x.recordTied?'RECORD TIED':x.recordBroken?'RECORD BROKEN':`${x.remaining} away`}</b><span>{x.label}</span>{x.seasonRecordThreat&&<em>{x.seasonRemaining<=0?'NEW FRANCHISE HIGH':`${x.seasonRemaining} from best season`}</em>}</article>)}
          {postseasonPush.playerWatches.slice(0,5).map(x=><article key={x.id}><small>{x.urgency}</small><strong>{x.player?.name||x.playerName}</strong><b>{x.current===x.target?'RECORD TIED':x.current>x.target?'RECORD BROKEN':`${x.remaining} away`}</b><span>{x.title}</span><em>{x.current.toLocaleString()} / {x.target.toLocaleString()}</em></article>)}
        </div>
        {!postseasonPush.teamChases.length&&!postseasonPush.playerWatches.length&&<p className="muted">No curated record chase is close enough for October coverage yet.</p>}
      </section>

      <PlayerRecordBookPanel records={majorPlayerRecords} settings={settings} readOnly />

      <section className="card nmlb63-record-chases"><div className="records-section-heading"><div><div className="records-section-kicker">LIVE HISTORY WATCH</div><h3>Record Chases</h3></div><span className="records-table-note">The closer they get, the louder the league gets</span></div><div>{nmlb.chases.length?nmlb.chases.slice(0,6).map(x=><article key={x.id}><small>{x.urgency}</small><strong>{x.player.name}</strong><b>{x.remaining===0?'RECORD BROKEN':`${x.remaining.toLocaleString()} away`}</b><span>{x.current.toLocaleString()} / {x.target.toLocaleString()} {x.label}</span></article>):<p className="muted">Set major player records in Player Legacy to activate chase coverage.</p>}</div></section>
      {majorPlayerRecords.length>0&&<section className="card v61-player-record-gallery"><div className="records-section-heading"><div><div className="records-section-kicker">PLAYER IMMORTALS</div><h3>All-Time Career Records</h3></div><span className="records-table-note">Retired legends + active chase targets</span></div><div>{majorPlayerRecords.map(r=><article key={r.id||r.stat}><small>{String(r.label||r.stat).toUpperCase()}</small><strong>{Number(r.value||0).toLocaleString()}</strong><b>{r.holder}</b><span>{r.teamAbbr||'LEAGUE'} · {r.status||'RETIRED'}</span></article>)}</div></section>}

      <section className="records-spotlight-grid">
        {enabled(settings,"franchise",'Most World Series Wins')&&<RecordCard eyebrow="Championships" title="Most World Series Wins">
          <LeaderNames rows={records.leaders.championships} valueKey="championships" />
        </RecordCard>}
        {enabled(settings,"franchise",'Most Playoff Appearances')&&<RecordCard eyebrow="October" title="Most Playoff Appearances">
          <LeaderNames rows={records.leaders.playoffAppearances} valueKey="playoffAppearances" />
        </RecordCard>}
        {enabled(settings,"franchise",'Most Playoff Game Wins')&&<RecordCard eyebrow="Postseason" title="Most Playoff Game Wins">
          <LeaderNames rows={records.leaders.playoffGameWins} valueKey="playoffGameWins" />
        </RecordCard>}
        {enabled(settings,"franchise",'Longest World Series Streak')&&<RecordCard eyebrow="Dynasty" title="Longest World Series Streak">
          <LeaderNames rows={records.leaders.longestWsStreak} valueKey="longestWsStreak" suffix=" seasons" />
        </RecordCard>}
      </section>

      <section className="card records-single-season-wrap">
        <div className="records-section-heading">
          <div>
            <div className="records-section-kicker">Single-Season Records</div>
            <h3>Best, Worst & Wildest Seasons</h3>
          </div>
        </div>
        <div className="records-season-grid">
          {enabled(settings,"franchise",'Best Record')&&<SingleSeasonCard label="Best Record" entry={s.bestSeason} formatter={(x) => `${x.wins}-${x.losses} (${formatPct(x.pct)})`} />}
          {enabled(settings,"franchise",'Worst Record')&&<SingleSeasonCard label="Worst Record" entry={s.worstSeason} formatter={(x) => `${x.wins}-${x.losses} (${formatPct(x.pct)})`} />}
          {enabled(settings,"franchise",'Best Run Differential')&&<SingleSeasonCard label="Best Run Differential" entry={s.bestRunDiffSeason} formatter={(x) => `${x.runDiff > 0 ? "+" : ""}${x.runDiff}`} />}
          {enabled(settings,"franchise",'Worst Run Differential')&&<SingleSeasonCard label="Worst Run Differential" entry={s.worstRunDiffSeason} formatter={(x) => `${x.runDiff}`} />}
          {enabled(settings,"franchise",'Most Runs Scored')&&<SingleSeasonCard label="Most Runs Scored" entry={s.mostRunsSeason} formatter={(x) => `${x.runsScored}`} />}
          {enabled(settings,"franchise",'Fewest Runs Allowed')&&<SingleSeasonCard label="Fewest Runs Allowed" entry={s.fewestRunsAllowedSeason} formatter={(x) => `${x.runsAllowed}`} />}
          {enabled(settings,"franchise",'Fewest Runs Scored')&&<SingleSeasonCard label="Fewest Runs Scored" entry={s.fewestRunsSeason} formatter={(x) => `${x.runsScored}`} />}
          {enabled(settings,"franchise",'Most Runs Allowed')&&<SingleSeasonCard label="Most Runs Allowed" entry={s.mostRunsAllowedSeason} formatter={(x) => `${x.runsAllowed}`} />}
        </div>
      </section>

      <section className="records-tables-grid">
        {enabled(settings,"franchise",'World Series Titles')&&<RankingTable title="World Series Titles" rows={records.rankings.championships} value={(r) => r.championships} />}
        {enabled(settings,"franchise",'World Series Appearances')&&<RankingTable title="World Series Appearances" rows={records.rankings.wsAppearances} value={(r) => r.wsAppearances} />}
        {enabled(settings,"franchise",'Playoff Appearances')&&<RankingTable title="Playoff Appearances" rows={records.rankings.playoffAppearances} value={(r) => r.playoffAppearances} />}
        {enabled(settings,"franchise",'Playoff Game Wins')&&<RankingTable title="Playoff Game Wins" rows={records.rankings.playoffGameWins} value={(r) => r.playoffGameWins} />}
        {enabled(settings,"franchise",'Playoff Series Wins')&&<RankingTable title="Playoff Series Wins" rows={records.rankings.playoffSeriesWins} value={(r) => r.playoffSeriesWins} />}
        {enabled(settings,"franchise",'Division Titles')&&<RankingTable title="Division Titles" rows={records.rankings.divisionTitles} value={(r) => r.divisionTitles} />}
        {enabled(settings,"franchise",'#1 Seeds')&&<RankingTable title="#1 Seeds" rows={records.rankings.topSeeds} value={(r) => r.topSeeds} />}
        {enabled(settings,"franchise",'All-Time Regular Season Wins')&&<RankingTable title="All-Time Regular Season Wins" rows={records.rankings.allTimeWins} value={(r) => r.wins} />}
        {enabled(settings,"franchise",'All-Time Regular Season Win %')&&<RankingTable title="All-Time Regular Season Win %" rows={records.rankings.allTimePct} value={(r) => formatPct(r.regularSeasonPct)} note="Archived seasons only" />}
        {enabled(settings,"franchise",'Postseason Win %')&&<RankingTable title="Postseason Win %" rows={records.rankings.playoffPct} value={(r) => formatPct(r.playoffPct)} note="Game wins from archived brackets" />}
      </section>

      <section className="records-achievement-grid">
        {enabled(settings,"franchise",'Still Searching')&&<TeamPillList
          title="Still Searching"
          subtitle="Teams with no playoff appearance in the archived record book."
          rows={records.lists.noPlayoffs}
          emptyText="Every franchise has reached the postseason."
        />}
        {enabled(settings,"franchise",'No Trophy Yet')&&<TeamPillList
          title="No Trophy Yet"
          subtitle="Teams still looking for their first World Series title."
          rows={records.lists.noTrophy}
          emptyText="Everybody has a ring. Absolute chaos."
        />}
        {enabled(settings,"franchise",'Never Reached the World Series')&&<TeamPillList
          title="Never Reached the World Series"
          subtitle="Teams that have not won a league pennant yet."
          rows={records.lists.neverWorldSeries}
          emptyText="Every franchise has been to the World Series."
        />}
        {enabled(settings,"franchise",'Perfect Attendance')&&<TeamPillList
          title="Perfect Attendance"
          subtitle="Teams that have made the playoffs in every archived season."
          rows={records.lists.perfectPlayoffAttendance}
          emptyText="Nobody has made every postseason."
        />}
      </section>

      <section className="records-drought-grid">
        {enabled(settings,"franchise",'Active Playoff Droughts')&&<RankingTable
          title="Active Playoff Droughts"
          rows={records.lists.activePlayoffDroughts}
          value={(r) => `${r.activePlayoffDrought} season${r.activePlayoffDrought === 1 ? "" : "s"}`}
        />}
        {enabled(settings,"franchise",'Active Championship Droughts')&&<RankingTable
          title="Active Championship Droughts"
          rows={records.lists.activeTitleDroughts}
          value={(r) => `${r.activeTitleDrought} season${r.activeTitleDrought === 1 ? "" : "s"}`}
        />}
      </section>
    </div>
  );
}
