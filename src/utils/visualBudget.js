// Local presentation policy only: never changes scoring or simulated attendance.
export function visualBudget(mode='Adaptive', reduced=false, average=0){
 if(reduced)return {interval:200,dpr:1,detail:false};
 if(mode==='Low')return {interval:1000/24,dpr:1,detail:false};
 if(mode==='High')return {interval:1000/60,dpr:2,detail:true};
 if(mode==='Adaptive'&&average>12)return {interval:50,dpr:1.5,detail:false};
 return {interval:1000/30,dpr:2,detail:true};
}
export function smoothCost(previous,cost){return previous*.95+Math.max(0,cost)*.05;}
