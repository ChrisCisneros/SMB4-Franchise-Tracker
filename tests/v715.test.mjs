import {clubMarket} from '../src/utils/clubMarket.js';
import {advanceSponsorships} from '../src/utils/sponsorships.js';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {advanceOffseason,offseasonEdition,upgradeOffseasonRun} from '../src/utils/offseason.js';
import {installWinterDecisions} from '../src/utils/offseasonDecisions.js';
import {getAutonomyState} from '../src/utils/autonomyEngine.js';
import {organizationalCandidates,finalizedOrganizationAwards} from '../src/utils/organizationalAwards.js';
import {storageKey} from '../src/utils/sponsorships.js';
import {chronicleCirculation} from '../src/utils/chronicleCirculation.js';

const season='Season 5';
const target='Season 6';
const teams=[{id:'sf',abbr:'SF',name:'Giants',wins:25,losses:15},{id:'bos',abbr:'BOS',name:'Red Sox',wins:11,losses:29}];
const games=Array.from({length:24},(_,i)=>({id:'game-'+i,seasonName:season,date:'2026-08-'+String(1+Math.floor(i/2)).padStart(2,'0'),status:'Final',winnerTeamId:'sf',
 homeTeamId:i%2?'bos':'sf',awayTeamId:i%2?'sf':'bos',homeScore:i%2?1:4,awayScore:i%2?4:1,operations:{
  attendance:37000,gross:820000,net:380000,broadcastLeague:11000,communityDonation:1000,peakViewers:63000,
  leagueCommerce:{sponsors:1500,licensing:2000,championship:0},plan:{capacity:40000,parkName:i%2?'Fenway Park':'Oracle Park'},
 }}));
const seed={teams,games,activeSeasonName:season,leagueExtras:{}};
const world=getAutonomyState(seed,teams);
world.managers.bos.current={...world.managers.bos.current,name:'Sam Pilot',id:'manager-pilot',regularGames:28,wins:8,losses:20,seatHeat:86,term:1};
world.managers.bos.changed='';
world.businesses.sf.market={season,members:3600,projects:[],capacityIncrease:0};
world.businesses.bos.market={season,members:3400,projects:[],capacityIncrease:0};
world.businesses.bos.rights={provider:'Expiring Bank',expires:5};
const archive={seasonName:season,championTeamId:'sf',teams,games,leagueWorld:world};
const data={...seed,seasonHistory:[archive],leagueExtras:{nmlbAutonomy:world}};

function progress(){
 let shared={phase:'offseason'};
 for(let day=1;day<=14;day++){
  const old=shared.offseasonRuns?.[storageKey(season)];
  const edition=offseasonEdition(data,season,day,old);
  const result=advanceOffseason(shared,season,day-1,edition);
  assert.ok(result);
  assert.equal(advanceOffseason(result,season,day-1,edition),undefined);
  shared=JSON.parse(JSON.stringify(result));
 }
 return shared.offseasonRuns[storageKey(season)];
}

test('fourteen recorded days negotiate, publish updates, produce market plans and settle once at Opening Day',()=>{
 const run=progress();
 assert.equal(run.day,14);
 assert.ok(run.decisions.accounts.rights>0);
 assert.ok(run.decisions.accounts.payments.some(p=>p.club==='sf'&&p.value>0));
 assert.equal(run.decisions.plazaBids.find(x=>x.club==='bos').bidders.length,3);
 assert.ok(run.entries['day-6'].stories.some(s=>s.stage==='developing'));
 assert.ok(run.entries['day-13'].stories.some(s=>s.title.includes('plaza')));
 assert.ok(run.decisions.markets.sf.construction.seats>0);
 assert.ok(run.decisions.commercial.sf.contracts.length>0);
 assert.equal(run.decisions.managers.rows.sf.current.id,world.managers.sf.current.id);
 assert.notEqual(run.decisions.managers.rows.bos.current.id,'manager-pilot');
 const opening={...data,activeSeasonName:target};
 const patch=installWinterDecisions(opening,run);
 assert.equal(patch.nmlbAutonomy.businesses.sf.market.season,target);
 assert.ok(patch.nmlbAutonomy.businesses.sf.leagueFunding.total>0);
 assert.ok(patch.nmlbAutonomy.headquarters.history[storageKey(season)]);
 const accounts=patch.nmlbAutonomy.headquarters.closing;
 assert.equal(accounts.reserve,accounts.opening+accounts.rights+accounts.sponsors+accounts.licensing+accounts.championship-accounts.expenses-accounts.specials-accounts.payments.reduce((total,payment)=>total+payment.value,0));
 assert.equal(patch.nmlbAutonomy.managers.sf.current.id,world.managers.sf.current.id);
 assert.notEqual(patch.nmlbAutonomy.managers.bos.current.id,'manager-pilot');
 assert.deepEqual(installWinterDecisions({...opening,leagueExtras:{...opening.leagueExtras,...patch}},run),{});
});

test('an existing journal preserves its original reports while recovering winter decisions',()=>{
 const old={season,day:4,entries:{'day-2':{season,day:2,title:'Published title',detail:'Original report.'}}};
 const upgraded=upgradeOffseasonRun(data,old);
 assert.equal(upgraded.day,4);
 assert.equal(upgraded.entries['day-2'].title,'Published title');
 assert.ok(upgraded.decisions.accounts.reserve>0);
 assert.ok(upgraded.entries['day-3'].stories.some(s=>s.title.includes('manager search')));
});

test('award candidates come from recorded results and require explicit finalization',()=>{
 const result=organizationalCandidates(data,season);
 assert.ok(result.rows.find(row=>row.award==='Community Impact Award'));
 assert.ok(result.rows.find(row=>row.award==='Broadcast of the Year'));
 assert.deepEqual(finalizedOrganizationAwards(data,season),[]);
 const finalized={...data,leagueExtras:{...data.leagueExtras,organizationalAwards:{[storageKey(season)]:result.rows}}};
 assert.deepEqual(finalizedOrganizationAwards(finalized,season),result.rows);
});

test('Chronicle circulation is consistent across reloads and uses unique game results',()=>{
 const reports={[storageKey(season)]:progress()};
 const first=chronicleCirculation(data,teams,season,reports);
 assert.ok(first.articles.length>games.length);
 assert.ok(first.markets.every(row=>row.articles===games.length));
 assert.equal(first.readers,first.articles.reduce((sum,row)=>sum+row.readers,0));
 assert.deepEqual(chronicleCirculation(JSON.parse(JSON.stringify(data)),teams,season,reports),first);
});


test('a major upper deck carries construction forward and charges the project only once',()=>{
 const owner={...world.ownership.sf.current,capital:6500000};
 const full=Array.from({length:20},(_,i)=>({...games[0],id:'full-'+i,operations:{...games[0].operations,attendance:39000,net:480000}}));
 const context={...data,activeSeasonName:target,seasonHistory:[{...archive,games:full}],leagueExtras:{nmlbAutonomy:{...world,ownership:{sf:{current:owner}}}}};
 const first=clubMarket(context,teams[0],40000,target,.95);
 assert.equal(first.state.construction.completeAfter,28);
 assert.equal(first.projectCost,2200000);
 const nextSeason='Season 7';
 const rollover={...context,activeSeasonName:nextSeason,seasonHistory:[{seasonName:target,games:full.slice(0,20)}],
  leagueExtras:{nmlbAutonomy:{...context.leagueExtras.nmlbAutonomy,businesses:{sf:{market:first.state,commercial:{season:nextSeason,homeDates:3}}}}}};
 const ongoing=clubMarket(rollover,teams[0],40000,nextSeason,.95);
 assert.equal(ongoing.state.construction.completeAfter,8);
 assert.equal(ongoing.projectCost,0);
 assert.equal(ongoing.working,true);
 rollover.leagueExtras.nmlbAutonomy.businesses.sf.commercial.homeDates=8;
 const finished=clubMarket(rollover,teams[0],40000,nextSeason,.95);
 assert.equal(finished.capacity,40000+first.state.construction.seats);
});

test('persistent low attendance terminates an underperforming sponsor without an immediate same-brand renewal',()=>{
 const opening=advanceSponsorships({},teams[0],games[0],season).commercial;
 let commercial=opening;
 const major=opening.contracts.find(deal=>deal.tier==='major');
 for(let i=0;i<8;i++){
  const weak={...games[i],operations:{...games[i].operations,attendance:3000}};
  commercial=advanceSponsorships({commercial},teams[0],weak,season).commercial;
 }
 assert.equal(commercial.contracts.find(deal=>deal.id===major.id).status,'terminated');
 assert.ok(!commercial.contracts.some(deal=>deal.companyId===major.companyId&&deal.status==='active'));
});
