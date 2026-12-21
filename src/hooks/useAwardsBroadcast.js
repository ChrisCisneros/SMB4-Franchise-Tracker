import {installWinterDecisions} from '../utils/offseasonDecisions';
import {storageKey} from '../utils/sponsorships';
import {advanceOffseason,offseasonEdition,offseasonLength,upgradeOffseasonRun} from '../utils/offseason';
import {useEffect,useRef,useState} from 'react';
import {onValue,ref,runTransaction} from 'firebase/database';
import {db} from '../firebase';
import {buildAwardsBroadcast} from '../components/NMLBAwardsShow';
import {advanceAwardsState} from '../utils/awardsBroadcastState';

// Independent from leagueExtras: routine saves cannot rewind the broadcast.
const PATH='leaguePresentation';
export default function useAwardsBroadcast({data,controlsUnlocked,setData,syncLeagueExtrasToFirebase}){
  const [shared,setShared]=useState(null);
  const [ready,setReady]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const inFlight=useRef(false);
  const operator=useRef(null);
  if(!operator.current)operator.current=globalThis.crypto?.randomUUID?.()||`operator-${Date.now()}-${Math.random()}`;
  useEffect(()=>onValue(ref(db,PATH),snap=>{setShared(snap.val()||{});setReady(true);setError('');},err=>{setReady(false);setError(`Broadcast connection: ${err.message}`);}),[]);
  const session=shared?.session;
  const active=session?.status==='active';
  const offseasonSeason=shared?.offseasonSeason||session?.season||data.seasonHistory?.[0]?.seasonName||data.activeSeasonName||'Season 4';
  const offseasonRun=shared?.offseasonRuns?.[storageKey(offseasonSeason)];
  const nextOffseasonDay=()=>{
    const day=offseasonRun?.day||0;
    const migrated=upgradeOffseasonRun(data,offseasonRun);
    const edition={...offseasonEdition(data,offseasonSeason,day+1,migrated),...(migrated!==offseasonRun?{migrated}:{})};
    return mutate(current=>advanceOffseason(current,offseasonSeason,day,edition));
  };
  const canControl=Boolean(controlsUnlocked&&active&&session.owner===operator.current);
  const mutate=async fn=>{
    if(!controlsUnlocked||!ready||inFlight.current)return false;
    inFlight.current=true;setBusy(true);setError('');
    try{const result=await runTransaction(ref(db,PATH),current=>fn(current||{}),{applyLocally:false});if(!result.committed){setError('The broadcast changed. Try again from the current stage.');return false;}return true;}
    catch(e){setError(`Broadcast update failed: ${e.message}`);return false;}
    finally{inFlight.current=false;setBusy(false);}
  };
  const launch=async()=>{
    if(!controlsUnlocked||active||!ready)return;
    if(data.leagueExtras?.ceremonySession?.status==='active'){window.alert('Finish the active championship ceremony first.');return;}
    const payload=buildAwardsBroadcast(data);
    if(!payload.awards.length&&!window.confirm('No finalized awards. Broadcast the commissioner address only?'))return;
    if(!window.confirm(`Start a LIVE ${payload.season} Awards Night broadcast for everyone?`))return;
    const id=globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random()}`;
    const startedAt=new Date().toISOString();
    const ok=await mutate(current=>current.session?.status==='active'?undefined:{...current,session:{...payload,id,owner:operator.current,status:'active',stage:'address',index:0,revealed:false,revision:0,startedAt}});
    if(ok){const extras=data.leagueExtras||{};if(!(extras.awardsAddresses||[]).some(x=>x.season===payload.season)){const next={...extras,awardsAddresses:[payload.address,...(extras.awardsAddresses||[])]};setData(prev=>({...prev,leagueExtras:{...prev.leagueExtras,awardsAddresses:next.awardsAddresses}}));syncLeagueExtrasToFirebase?.(next);}}
  };
  const command=kind=>{
    if(!canControl)return;
    const expected={id:session.id,revision:session.revision,owner:operator.current};
    return mutate(current=>advanceAwardsState(current,expected,kind,new Date().toISOString()));
  };
  const takeover=()=>{if(!controlsUnlocked||!active||!window.confirm('Take control of this live broadcast? The previous controller will become a viewer.'))return;return mutate(current=>current.session?.status==='active'&&current.session.id===session.id?{...current,session:{...current.session,owner:operator.current,revision:Number(current.session.revision||0)+1}}:undefined);};
  const changePhase=async phase=>{
    if(!['regular','offseason'].includes(phase)||active)return;
    if(phase==='regular'&&shared?.phase==='offseason'&&(offseasonRun?.day||0)<offseasonLength){
      setError('Advance the offseason through Day 14 in League Life before starting Opening Day.');
      return false;
    }
    if(phase==='regular'&&shared?.phase==='offseason'&&data.activeSeasonName===offseasonSeason){setError('Prepare the next season before starting Opening Day.');return false;}
    if(phase==='regular'&&(data.currentGame?.gameType==='playoff'||(data.games||[]).some(g=>g?.gameType==='playoff'&&g?.seasonName===data.activeSeasonName))){window.alert('Archive the finished season, reset season stats and rename the new season before beginning its regular-season presentation.');return;}
    if(!controlsUnlocked||!ready)return;
    if(phase==='regular'){
      const season=data.activeSeasonName||'Season 4';
      const hasGames=(data.games||[]).some(g=>g?.seasonName===season)||(data.teams||[]).some(t=>Number(t.wins||0)+Number(t.losses||0)>0);
      const patch={...installWinterDecisions(data,upgradeOffseasonRun(data,offseasonRun)),seasonPhase:'regular',postseasonStartedAt:'',...(!hasGames?{seasonDayIndex:null}:{})};
      const next={...data.leagueExtras,...patch};
      if(!(await syncLeagueExtrasToFirebase?.(next))){setError('Could not prepare regular-season settings. The offseason is still active.');return false;}
      setData(prev=>({...prev,leagueExtras:{...prev.leagueExtras,...patch}}));
    }
    return mutate(current=>current.session?.status==='active'?undefined:{...current,phase,...(phase==='offseason'&&current.phase!=='offseason'?{offseasonSeason:data.activeSeasonName}:{}),...(phase==='regular'&&current.phase==='offseason'?{opening:{season:data.activeSeasonName||'New season',at:Date.now()}}:{})});
  };
  return {opening:shared?.opening,offseasonRun,offseasonRuns:shared?.offseasonRuns,nextOffseasonDay,session,active,ready,busy,error,canControl,offseason:shared?.phase==='offseason',launch,advance:()=>command('advance'),finish:()=>command('finish'),cancel:()=>{if(window.confirm('Cancel the live show without entering the offseason?'))command('cancel');},takeover,changePhase};
}
