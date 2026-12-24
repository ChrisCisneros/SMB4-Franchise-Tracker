import VisualBoundary from '../components/VisualBoundary';
import {draftKey,projectRunners,HIGHLIGHTS,BASES} from '../utils/playChoreography';
import React, { useMemo, useState } from "react";
import { teamOptionLabel } from "../utils/standingsUtils";
import { renderInningCell } from "../utils/gameDisplay";
import LiveField from "../components/LiveField";
import {selectCommentaryGame} from "../utils/commentaryReport";
import CommentaryReportPanel from "../components/CommentaryReportPanel";
import { buildBallparkProfile } from "../utils/ballparkLifeUtils";

export default function LivePage({ ctx }) {
  const [showSetup, setShowSetup] = useState(true);
  const [showMoments, setShowMoments] = useState(false);
  const [showFieldMode, setShowFieldMode] = useState(true);
  const [fieldPlayCategory, setFieldPlayCategory] = useState("hit");
  const [fieldPlayType, setFieldPlayType] = useState("single");
  const { adjustLiveInning, setData, syncLeagueExtrasToFirebase, awayColors, awayTeam, battingBaseColors, bigMomentBanner, changeBoxStat, changeScore, clearFieldBall, currentGame, cycleLiveLook, dropFieldBall, finalizeGame, homeColors, homeTeam, isPlayoffLiveGame, isWorldSeriesGame, liveAwayLookLabel, liveHomeLookLabel, liveLeaderClass, liveTeamRecordLabel, moveFieldRunner, removeFieldRunner, stealFieldRunner, startAnimatedFieldPlay, advanceAllFieldRunners, numberedTeams, playoffBroadcastVars, playoffSeriesDropdownLabel, playoffSeriesOptions, resetBallStrikeCount, resetCurrentMatch, resetLiveCountAndBases, scoreFlashSide, setLiveHalf, setMidEndInningStatus, toggleOutDot, triggerLiveMoment, undoLastPlay, updateBases, updateCount, updateCurrentGame, updateFieldBallResult } = ctx;
  const [runnerDraft,setRunnerDraft]=useState({key:'',moves:{}});
  const [playHighlight,setPlayHighlight]=useState('');
  const [planError,setPlanError]=useState('');
  const key=draftKey(currentGame);
  const planned=runnerDraft.key===key?runnerDraft.moves:{};
  const [ballDraft,setBallDraft]=useState(null);
  const draftBall=ballDraft?.key===key?ballDraft:null;
  const operatorGame={...currentGame,fieldState:{...currentGame.fieldState,ball:{x:draftBall?.x??50,y:draftBall?.y??86,result:draftBall?.result||'HIT',visible:!!draftBall?.placed,eventId:0}}};
  const reportGame=selectCommentaryGame(currentGame,ctx.lastFinalGame);
  const completedReport=reportGame===ctx.lastFinalGame&&Boolean(ctx.lastFinalGame);

  function planRunner(origin,destination){
    if(currentGame.status==='Delay'||(origin!=='batter'&&!currentGame.bases?.[origin]))return;
    const moves={...planned};if(origin===destination||(origin==='batter'&&destination==='home'))delete moves[origin];else moves[origin]=destination;
    const projected=projectRunners(currentGame.bases,moves);if(projected.error){setPlanError(projected.error);return;}
    setPlanError('');setRunnerDraft({key,moves});
  }
  function planAdvance(){if(currentGame.status==='Delay')return;const moves={};BASES.forEach((b,i)=>{if(currentGame.bases?.[b])moves[b]=BASES[i+1]||'home';});setRunnerDraft({key,moves});setPlanError('');}
  function startPlanned(){if(currentGame.status==='Delay')return;const error=startAnimatedFieldPlay(fieldPlayCategory,fieldPlayType,planned,playHighlight,draftBall?.placed?draftBall:null);if(error){setPlanError(error);return;}setRunnerDraft({key:'',moves:{}});setBallDraft(null);setPlayHighlight('');setPlanError('');}
  const setRecognition=value=>setData(prev=>{const next={...prev.currentGame,specialRecognition:value};ctx.syncCurrentGameToFirebase(next);return {...prev,currentGame:next};});
  const activePark = useMemo(()=>buildBallparkProfile(ctx.data||{}, homeTeam),[homeTeam,ctx.data?.leagueExtras?.ballparks]);

  const fieldPlayGroups = {
    hit: [
      ["single", "Single"], ["double", "Double"], ["triple", "Triple"], ["homerun", "Home Run"],
    ],
    out: [
      ["flyout", "Fly Out"], ["groundout", "Ground Out"], ["lineout", "Line Out"], ["popup", "Pop Up"],
      ["fielderschoice", "FC - runner out"], ["doubleplay", "Double Play"], ["strikeout", "Strikeout (K)"], ["calledstrikeout", "Called K (ꓘ)"], ["caughtstealing", "Caught Stealing"],
    ],
    other: [
      ["walk", "Walk"], ["intentionalwalk", "IBB"], ["hitbypitch", "HBP"], ["error", "Error - reaches 1B"], ["fielderschoicesafe", "FC - all safe"], ["throwingerror", "Throwing error - reaches 1B"], ["runnererror", "Error - runners only"], ["runnerthrowingerror", "Throwing error - runners only"], ["foulerror", "Dropped foul - at-bat continues"], ["errorout", "Error + batter out"], ["sacfly", "Sac Fly"], ["sacbunt", "Sacrifice Bunt"], ["wildpitch", "Wild pitch (runners only)"], ["passedball", "Passed ball (runners only)"], ["balk", "Balk"], ["defensiveindifference", "Defensive indifference"], ["catcherinterference", "Catcher interference"], ["droppedthirdstrike", "Dropped third strike - safe"], ["pickoffout1", "Pickoff OUT 1B"], ["pickoffout2", "Pickoff OUT 2B"], ["pickoffout3", "Pickoff OUT 3B"],
      ["pickoff1", "Pickoff 1B"], ["pickoff2", "Pickoff 2B"], ["pickoff3", "Pickoff 3B"],
      ["awayballupheld", "Away Ball Upheld"], ["awayballoverturned", "Away Ball Overturned"],
      ["awaystrikeupheld", "Away Strike Upheld"], ["awaystrikeoverturned", "Away Strike Overturned"],
      ["homeballupheld", "Home Ball Upheld"], ["homeballoverturned", "Home Ball Overturned"],
      ["homestrikeupheld", "Home Strike Upheld"], ["homestrikeoverturned", "Home Strike Overturned"],
    ],
  };

  const selectedFieldPlayLabel = fieldPlayGroups[fieldPlayCategory]?.find(([type]) => type === fieldPlayType)?.[1] || "Play";
  const capturePlayerMilestone=()=>{
    const playerName=window.prompt('Player name:',''); if(!playerName)return;
    const defaultTeam=currentGame.half==='Top'?(awayTeam?.abbr||''):(homeTeam?.abbr||'');
    const teamAbbr=(window.prompt('Team abbreviation:',defaultTeam)||'').toUpperCase(); if(!teamAbbr)return;
    const title=window.prompt('Milestone / achievement:','50th Career Home Run'); if(!title)return;
    const note=window.prompt('Game context / detail:',`${awayTeam?.abbr||'AWY'} ${currentGame.awayScore} – ${currentGame.homeScore} ${homeTeam?.abbr||'HME'} · ${currentGame.half} ${currentGame.inning}`)||'';
    setData(prev=>{
      const extras=prev.leagueExtras||{}; const now=new Date().toISOString();
      const achievementId=crypto.randomUUID(), historyId=crypto.randomUUID();
      const achievement={id:achievementId,linkedHistoryId:historyId,createdAt:now,playerName,teamAbbr,title,note,season:prev.activeSeasonName||'Season',icon:'🏅'};
      const history={id:historyId,linkedAchievementId:achievementId,createdAt:now,date:prev.activeSeasonName||'Season',teamAbbr,playerName,title,note};
      const nextExtras={...extras,achievements:[achievement,...(extras.achievements||[])],manualEvents:[history,...(extras.manualEvents||[])]};
      syncLeagueExtrasToFirebase?.(nextExtras);
      return {...prev,leagueExtras:nextExtras};
    });
    window.alert(`${playerName} — ${title} preserved in Player Achievements and History.`);
  };

  return (
    <div className="live-ipad-page">
        <div className="card live-ipad-card">
          <div className="live-ipad-header-row">
            <div>
              <h2>Live Scoring</h2>
              <p className="muted">Big-button NMLB controller for live games and postseason.</p>
            </div>
    
            <div className="inline-buttons">
      <button className="danger-lite" disabled={currentGame.status==='Delay'} onClick={resetCurrentMatch}>
        Reset Full Game
      </button>
    </div>
          </div>

          <details className="card"><summary>Special Recognition · optional</summary><div className="inline-buttons">{["Returning player","Standing ovation","Player milestone","Retirement","Custom announcement"].map(label=><button key={label} disabled={!homeTeam||!awayTeam} onClick={()=>{const name=window.prompt("Name or announcement:");if(name?.trim())setRecognition({label,name:name.trim().slice(0,80),at:Date.now()});}}>{label}</button>)}<button onClick={()=>setRecognition(null)}>Clear</button></div></details><div className="live-operator-bar">
            <div className="live-operator-matchup">
              <span className={`operator-status-dot status-${String(currentGame.status || "not-started").toLowerCase().replace(/\s+/g, "-")}`}></span>
              <strong>{awayTeam?.abbr || "AWY"} {currentGame.awayScore} – {currentGame.homeScore} {homeTeam?.abbr || "HME"}</strong>
              <span>{currentGame.inningStatus || `${currentGame.half} ${currentGame.inning}`}</span>
              <span>{currentGame.balls}-{currentGame.strikes} · {currentGame.outs} out{currentGame.outs === 1 ? "" : "s"}</span>
            </div>
            <div className="live-operator-actions">
              <button disabled={currentGame.status==='Delay'} onClick={undoLastPlay}>↶ Undo</button>
              <button disabled={currentGame.status==='Delay'} onClick={resetBallStrikeCount}>Reset Count</button>
              <button onClick={() => setShowSetup((value) => !value)}>{showSetup ? "Hide Setup" : "Game Setup"}</button>
              <button className={showFieldMode ? "field-mode-toggle active" : "field-mode-toggle"} onClick={() => setShowFieldMode((value) => !value)}>{showFieldMode ? "Hide Field" : "Field Mode"}</button>
              <button className="live-finalize-shortcut" disabled={currentGame.status==='Delay'} onClick={finalizeGame}>Finalize</button>
            </div>
          </div>

          {reportGame&&<CommentaryReportPanel key={completedReport?`final-${reportGame.id||reportGame.finalizedAt}`:'live'} game={reportGame} away={completedReport?ctx.lastFinalAwayTeam?.abbr:awayTeam?.abbr} home={completedReport?ctx.lastFinalHomeTeam?.abbr:homeTeam?.abbr} completed={completedReport}/>}
          <section className="card v763-interruptions"><strong>Game interruptions</strong><small>{currentGame.status==='Delay' ? `PLAY PAUSED · ${currentGame.delayReason||'Delay'}` : 'Operator-controlled presentation; no automatic stoppages.'}</small><div className="inline-buttons">{['Injury Delay','Rain Delay','Pitching Change','Mound Visit','Replay Review','Ejection','Equipment Delay','Other Delay'].map(reason=><button key={reason} disabled={!['Live','Delay'].includes(currentGame.status)} onClick={()=>ctx.setGameInterruption(reason)}>{reason}</button>)}<button disabled={currentGame.status!=='Delay'} onClick={()=>ctx.setGameInterruption('')}>Resume Play</button></div></section>
          <fieldset disabled={currentGame.status==='Delay'} className="v763-scoring-lock">
          <div className="live-instant-play-strip card">
            <div className="live-instant-play-head">
              <div><span className="operator-label">Instant Plays</span><strong>One tap = committed immediately</strong></div>
              <small>{currentGame.latestPlay || "No play recorded yet."}</small>
            </div>
            <div className="live-instant-play-buttons">
              <button className="instant-hit" onClick={() => startAnimatedFieldPlay("hit", "single")}>1B</button>
              <button className="instant-hit" onClick={() => startAnimatedFieldPlay("hit", "double")}>2B</button>
              <button className="instant-hit" onClick={() => startAnimatedFieldPlay("hit", "triple")}>3B</button>
              <button className="instant-homer" onClick={() => startAnimatedFieldPlay("hit", "homerun")}>HR</button>
              <button className="instant-out" onClick={() => startAnimatedFieldPlay("out", "groundout")}>GO</button>
              <button className="instant-out" onClick={() => startAnimatedFieldPlay("out", "flyout")}>FO</button>
              <button className="instant-k" onClick={() => startAnimatedFieldPlay("out", "strikeout")}>K</button>
              <button className="instant-walk" onClick={() => startAnimatedFieldPlay("other", "walk")}>BB</button>
              <button className="instant-walk instant-ibb" onClick={() => startAnimatedFieldPlay("other", "intentionalwalk")}>IBB</button>
              <button className="instant-dp" onClick={() => startAnimatedFieldPlay("out", "doubleplay")}>DP</button>
              <button className="instant-out" onClick={() => startAnimatedFieldPlay("out", "fielderschoice")}>FC / OUT</button>
              <button className="instant-walk" onClick={() => startAnimatedFieldPlay("other", "fielderschoicesafe")}>FC / SAFE</button>
            </div>
          </div>

          <details className="card"><summary>Errors and unusual plays</summary><p className="muted">Only the selected outcome is recorded. Wild pitch, passed ball and defensive indifference preserve the count: record the pitch separately and adjust runners manually or use Field Mode. Balk and sacrifice bunt advance each runner one base by default; use Field Mode for a different result.</p><div className="inline-buttons">{[['error','Fielding error / reaches 1B'],['throwingerror','Throwing error / reaches 1B'],['runnererror','Fielding error / no batter change'],['runnerthrowingerror','Throwing error / no batter change'],['foulerror','Dropped foul / continue at-bat'],['errorout','Error + batter out'],['wildpitch','Wild pitch / runners only'],['passedball','Passed ball / runners only'],['balk','Balk'],['defensiveindifference','Defensive indifference'],['catcherinterference','Catcher interference'],['droppedthirdstrike','Dropped third strike / safe'],['sacbunt','Sacrifice bunt'],['pickoffout1','Pickoff OUT 1B'],['pickoffout2','Pickoff OUT 2B'],['pickoffout3','Pickoff OUT 3B']].map(([type,label])=><button key={type} onClick={()=>startAnimatedFieldPlay('other',type)}>{label}</button>)}</div></details>
          <div className="big-moment-slot">
      {bigMomentBanner && (
        <div className={`big-moment-banner ${scoreFlashSide ? `big-moment-${scoreFlashSide}` : ""}`}>
          {bigMomentBanner}
        </div>
      )}
    </div>
    
          {showSetup && (
          <div className="live-top-setup live-top-setup-operator">
            <div>
              <label>Away Team</label>
              <select
                value={currentGame.awayTeamId}
                onChange={(e) => updateCurrentGame("awayTeamId", e.target.value)}
              >
                <option value="">Select away team</option>
                {numberedTeams.map((team) => (
                  <option value={team.id} key={team.id}>
                    {`${team.listNumber}. ${teamOptionLabel(team)}`}
                  </option>
                ))}
              </select>
            </div>
    
            <div>
              <label>Home Team</label>
              <select
                value={currentGame.homeTeamId}
                onChange={(e) => updateCurrentGame("homeTeamId", e.target.value)}
              >
                <option value="">Select home team</option>
                {numberedTeams.map((team) => (
                  <option value={team.id} key={team.id}>
                    {`${team.listNumber}. ${teamOptionLabel(team)}`}
                  </option>
                ))}
              </select>
            </div>
    
            <div>
              <label>Date</label>
              <input
                type="date"
                value={currentGame.date}
                onChange={(e) => updateCurrentGame("date", e.target.value)}
              />
            </div>
    
            <div>
              <label>Status</label>
              <select
                value={currentGame.status}
                onChange={(e) => updateCurrentGame("status", e.target.value)}
              >
                <option>Not Started</option>
                <option>Live</option>
                <option>Mid-Inning</option>
                <option>Final</option>
                <option>Warmup</option>
                <option>Delay</option>
              </select>
            </div>
    
            {currentGame.status === "Delay" && <div>
              <label>Delay Reason</label>
              <select value={currentGame.delayReason || "Weather Delay"} onChange={(e)=>updateCurrentGame("delayReason",e.target.value)}>
                <option>Weather Delay</option>
                { ["Injury Delay","Rain Delay","Pitching Change","Mound Visit","Replay Review","Ejection","Equipment Delay","Other Delay"].map(x=><option key={x}>{x}</option>)}
                <option>Ceremony Delay</option>
                <option>Technical Delay</option>
                <option>Field Maintenance</option>
                <option>Crowd Delay</option>
                <option>League Review</option>
                <option>Custom Delay</option>
              </select>
            </div>}

            <div>
              <label>Game Type</label>
              <select
                value={currentGame.gameType || "regular"}
                onChange={(e) => {
                  updateCurrentGame("gameType", e.target.value);
                  if (e.target.value === "regular") updateCurrentGame("playoffSeriesId", "");
                }}
              >
                <option value="regular">Regular Season</option>
                <option value="playoff">Playoff</option>
              </select>
            </div>
    
            <div>
              <label>Playoff Series</label>
              <select
                value={currentGame.playoffSeriesId || ""}
                disabled={(currentGame.gameType || "regular") !== "playoff"}
                onChange={(e) => updateCurrentGame("playoffSeriesId", e.target.value)}
              >
                <option value="">Select series</option>
                {playoffSeriesOptions.map((series) => (
                  <option key={series.id} value={series.id}>
                    {playoffSeriesDropdownLabel(series)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          )}
    
          <div
      className={`ipad-live-scorebug ${liveLeaderClass} ${scoreFlashSide ? `scorebug-flash-${scoreFlashSide}` : ""} ${isPlayoffLiveGame ? "playoff-broadcast-bg" : ""}`}
      style={playoffBroadcastVars}
    >
            <div className="ipad-score-team">
              <div
                className="ipad-team-abbr"
                style={{
                  background: awayColors.gradient
                    ? `linear-gradient(135deg, ${awayColors.main}, ${awayColors.alt})`
                    : awayColors.main,
                  borderColor: awayColors.border,
                  color: awayColors.text,
                }}
              >
                <span className="ipad-team-abbr-text">
      {awayTeam ? awayTeam.abbr : "AWY"}
    </span>
    <small className="ipad-team-record">
      {liveTeamRecordLabel("away", awayTeam)}
    </small>
              </div>
              <button className="ipad-look-switch-button" onClick={() => cycleLiveLook("away")}>
      {liveAwayLookLabel}
    </button>
              <div className="ipad-score-buttons">
                <button onClick={() => changeScore("away", -1)}>-</button>
                <span>{currentGame.awayScore}</span>
                <button onClick={() => changeScore("away", 1)}>+</button>
              </div>
              <div className="ipad-box-stat-grid">
      <div>
        <span>H</span>
        <div>
          <button onClick={() => changeBoxStat("away", "Hits", -1)}>-</button>
          <strong>{currentGame.awayHits}</strong>
          <button onClick={() => changeBoxStat("away", "Hits", 1)}>+</button>
        </div>
      </div>
    
      <div>
        <span>E</span>
        <div>
          <button onClick={() => changeBoxStat("away", "Errors", -1)}>-</button>
          <strong>{currentGame.awayErrors}</strong>
          <button onClick={() => changeBoxStat("away", "Errors", 1)}>+</button>
        </div>
      </div>
    </div>
            </div>
    
            <div className="ipad-center-status">
            {isWorldSeriesGame(currentGame) && (
      <div className="world-series-trophy">🏆</div>
    )}
              <div className="ipad-big-score">
                <span>{currentGame.awayScore}</span>
                <span className="ipad-score-dash">-</span>
                <span>{currentGame.homeScore}</span>
              </div>
    
              <div className="ipad-inning-display">
      {["Live", "Warmup", "Delay", "Final"].includes(currentGame.status)
        ? `${currentGame.status} · ${currentGame.inningStatus || `${currentGame.half} ${currentGame.inning}`}`
        : currentGame.inningStatus || `${currentGame.half} ${currentGame.inning}`}
    </div>
    
              <div className="ipad-count-line">
                <strong>{currentGame.balls}</strong>
                <span>B</span>
                <span className="ipad-count-separator">-</span>
                <strong>{currentGame.strikes}</strong>
                <span>S</span>
              </div>
    
              <div className="ipad-out-dots">
                {[1, 2].map((outNumber) => (
                  <button
                    key={outNumber}
                    type="button"
                    className={currentGame.outs >= outNumber ? "out-dot active" : "out-dot"}
                    onClick={() => toggleOutDot(outNumber)}
                    aria-label={`${outNumber} out`}
                  />
                ))}
              </div>
    
              <button className="ipad-third-out-button" onClick={() => updateCount("outs", 1)}>
                + Out / Next Half
              </button>
            </div>
    
            <div className="ipad-score-team">
              <div
                className="ipad-team-abbr"
                style={{
                  background: homeColors.gradient
                    ? `linear-gradient(135deg, ${homeColors.main}, ${homeColors.alt})`
                    : homeColors.main,
                  borderColor: homeColors.border,
                  color: homeColors.text,
                }}
              >
                <span className="ipad-team-abbr-text">
      {homeTeam ? homeTeam.abbr : "HME"}
    </span>
    <small className="ipad-team-record">
      {liveTeamRecordLabel("home", homeTeam)}
    </small>
              </div>
              <button className="ipad-look-switch-button" onClick={() => cycleLiveLook("home")}>
      {liveHomeLookLabel}
    </button>
              <div className="ipad-score-buttons">
                <button onClick={() => changeScore("home", -1)}>-</button>
                <span>{currentGame.homeScore}</span>
                <button onClick={() => changeScore("home", 1)}>+</button>
              </div>
              <div className="ipad-box-stat-grid">
      <div>
        <span>H</span>
        <div>
          <button onClick={() => changeBoxStat("home", "Hits", -1)}>-</button>
          <strong>{currentGame.homeHits}</strong>
          <button onClick={() => changeBoxStat("home", "Hits", 1)}>+</button>
        </div>
      </div>
    
      <div>
        <span>E</span>
        <div>
          <button onClick={() => changeBoxStat("home", "Errors", -1)}>-</button>
          <strong>{currentGame.homeErrors}</strong>
          <button onClick={() => changeBoxStat("home", "Errors", 1)}>+</button>
        </div>
      </div>
    </div>
            </div>
          </div>
    
          <div className="ipad-linescore-card">
            <div className="ipad-linescore-row ipad-linescore-head">
              <span>Team</span>
              {Array.from({ length: 12 }, (_, i) => (
                <span key={`head-${i}`}>{i + 1}</span>
              ))}
              <span>R</span>
              <span>H</span>
              <span>E</span>
            </div>
    
            <div className="ipad-linescore-row">
              <span>{awayTeam ? awayTeam.abbr : "AWY"}</span>
              {Array.from({ length: 12 }, (_, i) => (
                <span key={`away-${i}`}>{renderInningCell("away", i + 1, currentGame)}</span>
              ))}
              <span>{currentGame.awayScore}</span>
              <span>{currentGame.awayHits}</span>
              <span>{currentGame.awayErrors}</span>
            </div>
    
            <div className="ipad-linescore-row">
              <span>{homeTeam ? homeTeam.abbr : "HME"}</span>
              {Array.from({ length: 12 }, (_, i) => (
                <span key={`home-${i}`}>{renderInningCell("home", i + 1, currentGame)}</span>
              ))}
              <span>{currentGame.homeScore}</span>
              <span>{currentGame.homeHits}</span>
              <span>{currentGame.homeErrors}</span>
            </div>
          </div>
    
          <div className={showFieldMode?"bp76-operator-layout":""}>
          {showFieldMode && (
            <div className="field-command-layout">
              <VisualBoundary label="Operator field"><LiveField game={operatorGame} {...{
              battingColors:currentGame.half==='Top'?awayColors:homeColors,
              fieldingColors:currentGame.half==='Top'?homeColors:awayColors,
              homeColors,awayColors,
              park:activePark,
              interactive:true,
              onRunnerMove:planRunner,
              plannedRunners:planned,
              onRunnerRemove:base=>planRunner(base,"out"),
              onRunnerSteal:stealFieldRunner,
              onBallDrop:(x,y)=>setBallDraft({...draftBall,key,x,y,placed:true}),
              onBallResult:result=>setBallDraft({...draftBall,key,result}),
              onToggleBase:updateBases,
              onClearBall:()=>setBallDraft(null),
              onAdvanceAll:planAdvance}}
              /></VisualBoundary>

              
              <div className="field-play-console">
              <div className="field-play-console-head">
                <div>
                  <span className="operator-label">Animated Play</span>
                  <strong>Drag the ball to the destination, choose the result, then start the play.</strong>
                </div>
                <div className="field-play-selected">
                  Ready: <b>{selectedFieldPlayLabel}</b>
                  {(Object.keys(planned).length>0||currentGame.fieldState?.manualRunnerOverride) && <span className="manual-runner-badge">Manual runners</span>}
                </div>
              </div>

              <div className="field-play-category-tabs">
                {[
                  ["hit", "Hits"], ["out", "Outs"], ["other", "Other"],
                ].map(([category, label]) => (
                  <button
                    type="button"
                    key={category}
                    className={fieldPlayCategory === category ? "active" : ""}
                    onClick={() => {
                      setFieldPlayCategory(category);
                      setFieldPlayType(fieldPlayGroups[category][0][0]);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="field-play-choice-grid">
                {fieldPlayGroups[fieldPlayCategory].map(([type, label]) => (
                  <button
                    type="button"
                    key={type}
                    className={fieldPlayType === type ? "active" : ""}
                    onClick={() => setFieldPlayType(type)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <label className="v771-highlight">Optional play highlight<select value={playHighlight} onChange={e=>setPlayHighlight(e.target.value)}><option value="">None</option>{HIGHLIGHTS.map(h=><option key={h}>{h}</option>)}</select></label>
              {Object.keys(planned).length>0&&<div className="v771-plan"><b>Planned · not yet scored</b><span>{Object.entries(planned).map(([a,b])=>`${a} → ${b}`).join(' · ')}</span><button type="button" onClick={()=>{setRunnerDraft({key:'',moves:{}});setPlanError('');}}>Clear plan</button></div>}
              {planError&&<p role="alert" className="v771-plan-error">{planError}</p>}
              <button
                type="button"
                className="field-start-play-button"
                onClick={startPlanned}
              >
                ▶ Start Play · {selectedFieldPlayLabel}
              </button>
              </div>
            </div>
          )}

          <div className="live-pitch-deck">
            <div className="live-pitch-deck-status">
              <span className="operator-label">Pitch / Count</span>
              <strong>{currentGame.balls}-{currentGame.strikes}</strong>
              <small>{currentGame.outs} out{currentGame.outs === 1 ? "" : "s"}</small>
            </div>
            <button className="pitch-ball" onClick={() => updateCount("balls", 1)}>Ball</button>
            <button className="pitch-called" onClick={() => updateCount("called", 1)}>Called Strike</button>
            <button className="pitch-swing" onClick={() => updateCount("swinging", 1)}>Swinging</button>
            <button className="pitch-foul" onClick={() => updateCount("foul", 1)}>Foul</button>
            <button
              className="pitch-strikeout pitch-strikeout-swinging"
              onClick={() => startAnimatedFieldPlay("out", "strikeout")}
              title="Record a swinging strikeout immediately without tracking the strike count"
            >
              K Swinging
            </button>
            <button
              className="pitch-strikeout pitch-strikeout-looking"
              onClick={() => startAnimatedFieldPlay("out", "calledstrikeout")}
              title="Record a called strikeout immediately without tracking the strike count"
            >
              ꓘ Looking
            </button>
            <button onClick={() => updateCount("outs", 1)}>+ Out / Advance</button>
            <button disabled={currentGame.status==='Delay'} onClick={resetBallStrikeCount}>Reset B/S</button>
            <button onClick={resetLiveCountAndBases}>Clear Count + Bases</button>
            <button disabled={currentGame.status==='Delay'} onClick={undoLastPlay}>↶ Undo</button>
          </div>

          </div>
          <div className="ipad-control-grid">
            <div className="ipad-control-card">
              <h3>Balls</h3>
              <div className="ipad-stepper">
                <button onClick={() => updateCount("balls", -1)}>-</button>
                <strong>{currentGame.balls}</strong>
                <button onClick={() => updateCount("balls", 1)}>+</button>
              </div>
            </div>
    
            <div className="ipad-control-card">
              <h3>Strikes</h3>
              <div className="ipad-stepper">
                <button onClick={() => updateCount("strikes", -1)}>-</button>
                <strong>{currentGame.strikes}</strong>
                <button onClick={() => updateCount("strikes", 1)}>+</button>
                <button
      type="button"
      className="ipad-count-reset-button"
      disabled={currentGame.status==='Delay'} onClick={resetBallStrikeCount}
    >
      Reset Balls / Strikes
    </button>
              </div>
            </div>
    
            <div className="ipad-control-card">
              <h3>Inning</h3>
              <div className="ipad-stepper">
                <button onClick={() => adjustLiveInning(-1)}>-</button>
                <strong>{currentGame.inning}</strong>
                <button onClick={() => adjustLiveInning(1)}>+</button>
              </div>
    
              <div className="ipad-half-buttons">
                <button
                  className={currentGame.half === "Top" && !currentGame.inningStatus ? "active-ipad-button" : ""}
                  onClick={() => setLiveHalf("Top")}
                >
                  ▲ Top
                </button>
                <button onClick={setMidEndInningStatus}>— Mid/End</button>
                <button
                  className={currentGame.half === "Bottom" && !currentGame.inningStatus ? "active-ipad-button" : ""}
                  onClick={() => setLiveHalf("Bottom")}
                >
                  ▼ Bottom
                </button>
              </div>
            </div>
    
            <div className="ipad-control-card ipad-bases-card">
              <h3>Bases</h3>
              <div
      className="ipad-base-diamond"
      style={{
        "--base-main": battingBaseColors.main,
        "--base-border": battingBaseColors.border,
        "--base-text": battingBaseColors.text,
      }}
    >
                <button
                  className={`ipad-base ipad-base-second ${currentGame.bases.second ? "occupied" : ""}`}
                  onClick={() => updateBases("second")}
                >
                  2B
                </button>
                <button
                  className={`ipad-base ipad-base-third ${currentGame.bases.third ? "occupied" : ""}`}
                  onClick={() => updateBases("third")}
                >
                  3B
                </button>
                <button
                  className={`ipad-base ipad-base-first ${currentGame.bases.first ? "occupied" : ""}`}
                  onClick={() => updateBases("first")}
                >
                  1B
                </button>
              </div>
            </div>
          </div>
    <div className="live-secondary-tools">
      <button className="live-secondary-toggle" onClick={() => setShowMoments((value) => !value)}>
        {showMoments ? "Hide Broadcast Moments" : "Broadcast Moments"}
      </button>
      <button className="live-secondary-toggle milestone-capture" onClick={capturePlayerMilestone}>🏅 Save Player Milestone</button>
      {showMoments && (
        <div className="ipad-big-moment-actions">
          <button onClick={() => triggerLiveMoment("homeRun")}>Home Run</button>
          <button onClick={() => triggerLiveMoment("clutchHit")}>Clutch Hit</button>
          <button onClick={() => triggerLiveMoment("strikeout")}>Big Strikeout</button>
          <button onClick={() => triggerLiveMoment("doublePlay")}>Double Play</button>
          <button onClick={() => triggerLiveMoment("walkOff")}>Walk-Off</button>
        </div>
      )}
    </div>
          <div className="ipad-extra-actions live-game-status-actions">
            <span className="operator-label">Game Status</span>
            {["Warmup", "Live", "Delay", "Final"].map((status) => (
              <button
                key={status}
                className={currentGame.status === status ? "is-active-status" : ""}
                onClick={() => updateCurrentGame("status", status)}
              >
                {status === "Final" ? "Mark Final" : status}
              </button>
            ))}
            <button className="live-finalize-primary" disabled={currentGame.status==='Delay'} onClick={finalizeGame}>Finalize & Save Game</button>
          </div>
          </fieldset>
        </div>
      </div>
  );
}
