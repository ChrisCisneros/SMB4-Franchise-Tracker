import React, {useState} from "react";
import {commentaryReport} from "../utils/commentaryReport";

export default function CommentaryReportPanel({game,away,home,completed=false}){
 const [copyState,setCopyState]=useState("");
 const [expanded,setExpanded]=useState(completed);
 const report=commentaryReport(game,away,home);
 async function copyReport(){
  try{await navigator.clipboard.writeText(report);setCopyState("Copied!");}
  catch{setCopyState("Select and copy the text below.");}
 }
 return <details className="card" open={expanded} onToggle={e=>setExpanded(e.currentTarget.open)}>
  <summary>{completed?`Completed game commentary report · ${away||"AWY"} ${game.awayScore}–${game.homeScore} ${home||"HME"}`:"Commentary report · copy recorded game details"}</summary>
  {completed&&<p className="muted">Saved final report · available until the next matchup is loaded.</p>}
  <button type="button" onClick={copyReport}>Copy report</button>{" "}<span role="status">{copyState}</span>
  <textarea readOnly value={report} rows={9} style={{width:"100%",fontFamily:"monospace",marginTop:8}} aria-label="Commentary report"/>
 </details>;
}
