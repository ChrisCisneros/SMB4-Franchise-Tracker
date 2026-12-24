// Visual-only scheduled fireworks. Never changes the recorded final timestamp.
export const FIREWORKS_DURATION=132000;
export const FIREWORKS_REVIEW_WINDOW=300000;
const text=p=>typeof p==='string'?p:[p?.id,p?.promoId,p?.name,p?.displayName,p?.promoName].filter(Boolean).join(' ');
export function hasPostgameFireworks(plan={},game={}){
 return Boolean(plan?.founders||/firework/i.test(text(plan))||/firework/i.test(text(game?.promotion))||/firework/i.test(text(game?.operations?.plan)));
}
export function fireworksAge(game={},now=Date.now()){
 const at=Number(game?.fireworksStartedAt||game?.ballparkFinalAt);return at>0?now-at:Infinity;
}
export function fireworksPhase(game,now){const a=fireworksAge(game,now);return a<0||a>=FIREWORKS_DURATION?'COMPLETE':a<15000?'COUNTDOWN':a<45000?'OPENING BURSTS':a<75000?'COLOR SHOW':a<105000?'COORDINATED BURSTS':a<120000?'GRAND FINALE':'APPLAUSE';}
export function fireworksActive(plan,game,now){const a=fireworksAge(game,now);return game?.status==='Final'&&hasPostgameFireworks(plan,game)&&a>=0&&a<FIREWORKS_DURATION;}
export function initialFireworksStart(finalAt,now){const age=now-Number(finalAt);return Number(finalAt)>0&&age>=0&&age<FIREWORKS_REVIEW_WINDOW?(age<15000?Number(finalAt):now):0;}
export function fireworkBursts(age,legacy=false,detail=true){
 const phase=fireworksPhase({fireworksStartedAt:1},age+1);if(['COUNTDOWN','APPLAUSE','COMPLETE'].includes(phase))return [];
 const elapsed=age-15000,finale=phase==='GRAND FINALE',coordinated=phase==='COORDINATED BURSTS',colorShow=phase==='COLOR SHOW';
 const step=finale?420:coordinated?800:colorShow?1050:1450;
 const local=age-(finale?105000:coordinated?75000:colorShow?45000:15000),out=[];
 const colors=legacy?['#c49aff','#f8d56e','#fff1d1']:['#f9d77a','#94c9ff','#f491ad','#b5f2cf','#e3adff','#fff4d9'];
 for(let i=0;i<=(finale?7:4);i++){
  const n=Math.floor(local/step)-i;if(n<0)continue;const t=(local-n*step)/2400;if(t>=1)continue;
  const count=finale?(detail?3:2):coordinated?2:1;
  for(let j=0;j<count;j++){const seed=n*73+j*131+Math.floor(elapsed/30000)*17;const x=count>1?((j+1)/(count+1))+(seed%13-6)*.007:.10+(seed%79)*.01;out.push({x,y:29+seed%25,t,color:colors[(n+j+(colorShow?2:0))%colors.length],radius:(finale?35:colorShow?31:26)+seed%9,spokes:detail?(finale?22:18):12});}
 }
 return out;
}
