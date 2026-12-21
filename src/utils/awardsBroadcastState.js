export function advanceAwardsState(current,expected,kind,now){
  const s=current.session;
  if(!s||s.status!=='active'||s.id!==expected.id||s.owner!==expected.owner||s.revision!==expected.revision)return undefined;
  const next={...s,revision:s.revision+1,updatedAt:now};
  const count=Array.isArray(s.awards)?s.awards.length:0;
  if(kind==='cancel')return {...current,session:{...next,status:'cancelled'}};
  if(kind==='finish')return s.stage==='closing'?{...current,phase:'offseason',offseasonSeason:s.season,session:{...next,status:'completed',completedAt:now}}:undefined;
  if(kind!=='advance')return undefined;
  if(s.stage==='address')next.stage=count?'awards':'closing';
  else if(s.stage==='awards'){
    if(!s.revealed)next.revealed=true;
    else if(s.index+1<count){next.index=s.index+1;next.revealed=false;}
    else next.stage='closing';
  }else return undefined;
  return {...current,session:next};
}
