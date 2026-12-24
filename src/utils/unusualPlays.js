export const ERROR_REACH=['error','throwingerror'];
export const ERROR_CONTINUE=['runnererror','runnerthrowingerror','foulerror'];
export const ERROR_TYPES=[...ERROR_REACH,...ERROR_CONTINUE,'errorout'];
export const RUNNER_ONLY_PLAYS=['wildpitch','passedball','defensiveindifference'];
export const PICKOFF_OUTS=['pickoffout1','pickoffout2','pickoffout3'];
export const unusualPlayLabels={wildpitch:'Wild pitch (runners only)',passedball:'Passed ball (runners only)',balk:'Balk',defensiveindifference:'Defensive indifference',catcherinterference:"Catcher's interference",droppedthirdstrike:'Dropped third strike - batter safe',sacbunt:'Sacrifice bunt',pickoffout1:'Pickoff OUT at 1B',pickoffout2:'Pickoff OUT at 2B',pickoffout3:'Pickoff OUT at 3B',fielderschoicesafe:"Fielder's choice - all safe",throwingerror:'Throwing error - batter reaches',runnererror:'Error - runners only',runnerthrowingerror:'Throwing error - runners only',foulerror:'Dropped foul - at-bat continues',errorout:'Error and batter out'};
export function forcedAdvance(bases={}){return {bases:{first:true,second:Boolean(bases.first||bases.second),third:Boolean(bases.third||(bases.first&&bases.second))},runs:Number(Boolean(bases.first&&bases.second&&bases.third))};}
export function unusualPlayIssue(g,type){if(type==='droppedthirdstrike'&&g.bases?.first&&Number(g.outs)<2)return 'Batter cannot reach on an uncaught third strike with first occupied and fewer than two outs.';if(type==='sacbunt'&&(Number(g.outs)>=2||!Object.values(g.bases||{}).some(Boolean)))return 'A sacrifice bunt requires a runner on base and fewer than two outs.';if(PICKOFF_OUTS.includes(type)&&!g.bases?.[['first','second','third'][Number(type.at(-1))-1]])return 'No runner on that base.';return null;}
export function applyUnusualPlay(next,type,{preserveRunners=false,scoreRuns,recordError,clearCount,stepBatter,maybeAdvanceHalfInning,addPitch}={}){
 if(['fielderschoicesafe','catcherinterference','droppedthirdstrike'].includes(type)||ERROR_REACH.includes(type)){
  if(ERROR_REACH.includes(type)||type==='catcherinterference')recordError(next);
  if(!preserveRunners){const p=forcedAdvance(next.bases);next.bases=p.bases;if(p.runs)scoreRuns(next,p.runs);}else next.bases={...next.bases,first:true};
  clearCount(next);stepBatter(next);return true;
 }
 if(ERROR_CONTINUE.includes(type)){recordError(next);if(type==='foulerror'){addPitch(next);next.strikes=Math.min(2,Number(next.strikes||0)+1);}return true;}
 if(RUNNER_ONLY_PLAYS.includes(type))return true;
 if(type==='balk'){if(!preserveRunners){const b=next.bases;if(b.third)scoreRuns(next,1);next.bases={first:false,second:Boolean(b.first),third:Boolean(b.second)};}return true;}
 if(PICKOFF_OUTS.includes(type)){const base=['first','second','third'][Number(type.at(-1))-1];next.bases={...next.bases,[base]:false};next.outs+=1;maybeAdvanceHalfInning(next);return true;}
 if(type==='sacbunt'){if(!preserveRunners){const b=next.bases;if(b.third)scoreRuns(next,1);next.bases={first:false,second:Boolean(b.first),third:Boolean(b.second)};}next.outs+=1;clearCount(next);stepBatter(next);maybeAdvanceHalfInning(next);return true;}
 if(type==='errorout'){recordError(next);next.outs+=1;clearCount(next);stepBatter(next);maybeAdvanceHalfInning(next);return true;}
 return false;
}
