import assert from 'node:assert/strict';
import {test} from 'node:test';
import {sponsorCatalog} from '../src/utils/networkCulture.js';
import {activeSponsorships,advanceSponsorships,commercialGameRevenue,plazaAgreement,storageKey} from '../src/utils/sponsorships.js';
import {sponsorLineup} from '../src/utils/crowdExperience.js';
import {clubMarket} from '../src/utils/clubMarket.js';
import {raffleStage,raffleArrival,raffleEnd,lockRaffle} from '../src/utils/ballparkDay.js';
import {finalInningLabel} from '../src/utils/gameDisplay.js';
import {advanceOffseason,offseasonEdition} from '../src/utils/offseason.js';
import {buildOperationsPlan,finalizeOperations} from '../src/utils/leagueOperations.js';
import {advanceAutonomyForGame} from '../src/utils/autonomyEngine.js';
import {ceremonyDays,fixDates,legacyDayName} from '../src/utils/leagueDates.js';
import {insertBatch} from '../src/utils/masterOrder.js';
import {makeLeaguePlan} from '../src/utils/leagueSchedule.js';
import {autoFiveGameWeeks} from '../src/utils/seasonCalendarUtils.js';

const team={id:'sf',abbr:'SF',name:'Giants',league:'NL',division:'West',wins:20,losses:12};
const visitor={id:'la',abbr:'LAD',name:'Dodgers',league:'NL',division:'West',wins:18,losses:14};
const season='Season 6';
const operations={attendance:36000,plan:{capacity:40000,homePrestige:65},net:500000};
const data={activeSeasonName:season,teams:[team,visitor],games:[],leagueExtras:{}};

test('sponsors sign for eligible placements, expire, and retain earlier agreements',()=>{
  assert.equal(sponsorCatalog.filter(x=>x.tier==='major').length,120);
  assert.equal(sponsorCatalog.filter(x=>x.tier==='minor').length,50);
  assert.equal(new Set(sponsorCatalog.map(x=>x.id)).size,170);
  let business={};
  for(let day=1;day<=23;day++){
    const round=advanceSponsorships(business,team,{id:`g${day}`,operations},season);
    business={commercial:round.commercial};
  }
  const d={...data,leagueExtras:{nmlbAutonomy:{businesses:{sf:business}}}};
  const deals=activeSponsorships(d,team.id);
  assert.equal(deals.length,6);
  assert.ok(business.commercial.contracts.some(x=>x.status==='expired'));
  const plan={key:'sf-test',deals};
  const first=sponsorLineup(plan,{inning:1},sponsorCatalog);
  const next=sponsorLineup(plan,{inning:4},sponsorCatalog);
  assert.equal(first[0],next[0]);
  assert.equal(first[4],next[4]);
  assert.notEqual(first[1],next[1]);
  assert.equal(first[1].tier,'minor');
  assert.ok(commercialGameRevenue(deals,operations.attendance,operations.plan.capacity)>0);
  const signed={...d,leagueExtras:{nmlbAutonomy:{businesses:{sf:{...business,rights:{provider:'Test Bank',expires:6},rightsLog:[{provider:'Test Bank',amount:40000}]}}}}};
  assert.equal(plazaAgreement(signed,team.id).value,40000);
  assert.equal(plazaAgreement(signed,team.id,'Season 7'),null);
});

test('finalized game keeps ticket scans and costs balanced without issuing duplicate deals or rights entries',()=>{
  const game={id:'one',homeTeamId:team.id,awayTeamId:visitor.id,seasonName:season,status:'Final',homeScore:4,awayScore:2,innings:9,leagueSlot:12,date:'2026-12-21'};
  const plan=buildOperationsPlan(data,game,data.teams);
  const result={...game,operations:finalizeOperations(data,{...game,ballparkPlan:plan},data.teams)};
  const ledger=result.operations;
  assert.equal(plan.founders,true);
  assert.match(plan.promoName,/Legacy Day/);
  assert.ok(ledger.communityDonation>0);
  assert.equal(ledger.expenses.community,ledger.communityDonation);
  assert.equal(ledger.generalScans+ledger.memberScans,ledger.attendance);
  assert.equal(ledger.net,ledger.gross-ledger.cost);
  assert.ok(ledger.memberRevenue>0&&ledger.memberRevenue<ledger.revenue.tickets);
  const extras=advanceAutonomyForGame(data,result,data.teams);
  assert.equal(extras.nmlbAutonomy.mediaRights.contracts.length,4);
  assert.equal(extras.nmlbAutonomy.mediaRights.revenue[storageKey(season)].league,ledger.broadcastLeague);
  assert.equal(extras.nmlbAutonomy.mediaRights.revenue[storageKey(season)].franchise,ledger.revenue.broadcast);
  assert.deepEqual(advanceAutonomyForGame({...data,leagueExtras:extras},result,data.teams),extras);
});

test('season roll starts eligible expansion, then restores and adds seats after construction',()=>{
  const previous={season:'Season 5',members:3800,capacityIncrease:0,projects:[]};
  const saved={...data,seasonHistory:[{name:'Season 5',games:Array.from({length:10},(_,i)=>({id:'a'+i,status:'Final',homeTeamId:team.id,operations}))}],
    leagueExtras:{nmlbAutonomy:{businesses:{sf:{market:previous}}}}};
  const first=clubMarket(saved,team,40000,season,.9);
  assert.ok(first.working&&first.capacity<40000&&first.projectCost>0);
  assert.equal(first.state.renewed+first.state.newMembers,first.state.members);
  const completed={...saved,leagueExtras:{nmlbAutonomy:{businesses:{sf:{market:first.state,commercial:{season,homeDates:5}}}}}};
  const newPark=clubMarket(completed,team,40000,season,.9);
  assert.equal(newPark.capacity,40000+first.state.construction.seats);
  assert.equal(newPark.projectCost,0);
});

test('raffle identity survives inning transition and only arrival can claim the prize',()=>{
  const plan={key:'drawing',attendance:32000};
  const game={inning:8,inningStatus:'End 8'};
  const locked=lockRaffle(plan,game,[{i:10,side:'home'},{i:18,side:'away'}]);
  assert.ok(locked.winning&&locked.winnerSeat!=null);
  assert.equal(lockRaffle(plan,{inning:11,dayRaffle:locked},[{i:33}]),locked);
  assert.match(raffleStage(11000),/reads/);
  assert.match(raffleStage(22000),/cheers/);
  assert.match(raffleStage(raffleArrival-1),/heads/);
  assert.match(raffleStage(raffleArrival),/claimed/);
  assert.ok(raffleEnd>=45000&&raffleEnd<=55000);
});

test('offseason retains exactly fourteen editions and rejects stale or repeated days',()=>{
  let shared={phase:'offseason'};
  for(let day=0;day<14;day++){
    const edition=offseasonEdition(data,season,day+1);
    const updated=advanceOffseason(shared,season,day,edition);
    assert.ok(updated);
    assert.equal(advanceOffseason(updated,season,day,edition),undefined);
    shared=updated;
  }
  assert.equal(Object.keys(shared.offseasonRuns[storageKey(season)].entries).length,14);
  assert.equal(advanceOffseason(shared,season,14,{day:15,season}),undefined);
});

test('ceremony moves existing conflicts and keeps champion against runner-up',()=>{
  const d={...data,seasonHistory:[{championTeamId:'a',playoffBracket:{finals:{awayTeamId:'b',homeTeamId:'a',winnerTeamId:'a'}}}],
    leagueExtras:{ceremonies:[{type:'championship-opening',teamId:'a',seasonName:season,gameNumber:2}]}};
  const exclusive=ceremonyDays(d,[{slotIndex:4,gameNumbers:[2]}]);
  const games=[{a:'a',h:'c',d:4,kind:'Projected'},{a:'b',h:'a',d:6,kind:'Projected'},{a:'b',h:'d',d:4,kind:'Projected'}];
  const by=new Map(['a','b','c','d'].map(id=>[id,{t:{abbr:id},list:games.filter(g=>[g.a,g.h].includes(id)),
    dates:Array.from({length:56},(_,day)=>games.filter(g=>[g.a,g.h].includes(id)&&g.d===day)),weeks:Array(8).fill(0)}]));
  fixDates({games,by,today:3,settings:{},issues:[],exclusive,label:String});
  assert.deepEqual(games.filter(g=>g.d===4).map(g=>[g.a,g.h]),[['b','a']]);
  assert.equal(games.length,3);
});

test('regulation, shortened, and extra innings appear independent of scoring rows',()=>{
  assert.match(finalInningLabel({status:'Final',innings:9}),/9 innings/);
  assert.equal(finalInningLabel({status:'Final',innings:7}),'7 innings');
  assert.equal(finalInningLabel({status:'Final',innings:12}),'12 innings');
  assert.match(finalInningLabel({status:'Final',inningsKnown:false}),/Regulation scheduled/);
  assert.equal(legacyDayName('NMLB Founders’ Day'), 'NMLB Legacy Day');
});

test('Master Schedule inserts a missing TB–BAL fixture once at the intended sequence position',()=>{
  const teams=Array.from({length:30},(_,i)=>({id:`t${i}`,abbr:i===0?'SF':i===20?'TB':i===21?'BAL':`T${i}`,division:'D'+Math.floor(i/5),league:i<15?'NL':'AL'}));
  const d={...data,teams,leagueExtras:{seasonCalendar:autoFiveGameWeeks(),seasonSchedule:Array.from({length:40},(_,i)=>({gameNumber:i+1,opponentAbbr:teams[i%19+1].abbr,location:i<20?'home':'away'}))}};
  const rows=Array.from({length:92},(_,i)=>[teams[(i%18)+1].abbr,teams[(i%18)+2].abbr].join(' ')).join('\n');
  const original=insertBatch(makeLeaguePlan(d,teams).master,rows,teams,'t0',0,true);
  const next={...d,leagueExtras:{...d.leagueExtras,leaguePlan:{season,entries:original.added,order:original.order}}};
  const inserted=insertBatch(makeLeaguePlan(next,teams).master,'TB BAL',teams,'t0',92,false);
  const settings={...next.leagueExtras.leaguePlan,entries:[...original.added,...inserted.added],order:inserted.order};
  const tracked=makeLeaguePlan({...next,leagueExtras:{...next.leagueExtras,leaguePlan:settings}},teams).master;
  assert.equal(tracked[92]?.a,'t20');
  assert.equal(tracked[92]?.h,'t21');
  assert.equal(tracked.filter(g=>g.a==='t20'&&g.h==='t21').length,1);
});
