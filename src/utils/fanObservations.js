// Presentation-only observations. The scoring database is never touched.
const storageKey='nmlb-v8-fan-observations';
let cache=null;
function entries(){if(cache)return cache;try{const parsed=JSON.parse(localStorage.getItem(storageKey)||'[]');cache=Array.isArray(parsed)?parsed:[];}catch{cache=[];}return cache;}
export function recordFanObservation(planKey,observation){if(!planKey||!observation?.id||!['commissioner','souvenir'].includes(observation.kind))return false;const all=entries();if(all.some(o=>o.planKey===planKey&&o.id===observation.id))return false;cache=[{...observation,planKey},...all].slice(0,600);try{localStorage.setItem(storageKey,JSON.stringify(cache));}catch{}return true;}
export function fanObservations(planKey){return entries().filter(o=>o.planKey===planKey).slice(0,12);}
export function fanSouvenirs(teamId,fanIndex){return entries().filter(o=>o.kind==='souvenir'&&o.regular&&o.teamId===teamId&&o.fanIndex===fanIndex);}
