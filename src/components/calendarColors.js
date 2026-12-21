import {TEAM_COLOR_BASE_MAP} from '../config/teamColors.js'

// Use club identity colors even when the active uniform is white.
export function calendarColors(abbr){
 const key=({AZ:'ARI',ATH:'OAK'})[abbr]||abbr
 const {primary,accent}=TEAM_COLOR_BASE_MAP[key]||{primary:'#492477',accent:'#e8c66a'}
 const home=key==='COL'?'#54268b':primary
 const [r,g,b]=home.slice(1).match(/../g).map(hex=>{
  const c=parseInt(hex,16)/255
  return c<=.04045?c/12.92:((c+.055)/1.055)**2.4
 })
 const light=.2126*r+.7152*g+.0722*b
 return {'--club-fill':home,'--club-ink':light>.179?'#000':'#fff','--club-trim':accent,'--road-ink':light>.17?'#181b24':home}
}
