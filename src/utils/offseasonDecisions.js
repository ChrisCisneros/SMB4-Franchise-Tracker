import {getAutonomyState} from './autonomyEngine';
import {clubMarket} from './clubMarket';
import {buildBallparkProfile} from './ballparkLifeUtils';
import {mediaRightsFor} from './broadcastRights';
import {advanceSponsorships,seasonNumber,sponsorCompany,storageKey} from './sponsorships';
import {franchiseIdentity} from './leagueOperations';
import {sponsorCatalog} from './networkCulture';
import {worldHash} from './livingWorld';

const money=value=>'$'+value.toLocaleString();
const number=value=>Number(value)||0;
const round=value=>Math.round(number(value));
const stable=(id,title,detail,section,stage='confirmed')=>({id,title,detail,section,stage});

function seasonData(data,season,target){
  const archive=(data.seasonHistory||[]).find(row=>(row.seasonName||row.name)===season);
  const teams=(data.teams||[]).map(team=>({...team,...archive?.teams?.find(row=>row.id===team.id)}));
  const finals=[...new Map([...(archive?.games||[]),...(data.games||[]).filter(g=>g.seasonName===season)]
    .filter(g=>g.id&&g.status==='Final').map(g=>[g.id,g])).values()];
  const stored=data.leagueExtras?.nmlbAutonomy;
  const source=stored?.season===season?stored:archive?.leagueWorld;
  const extras={...data.leagueExtras,...(source?{nmlbAutonomy:source}:{})};
  const sourceData={...data,teams,activeSeasonName:season,leagueExtras:extras,games:finals};
  const world=getAutonomyState(sourceData,teams);
  const history={...(archive||{}),seasonName:season,games:finals,teams};
  const next={...sourceData,activeSeasonName:target,seasonHistory:[history,...(data.seasonHistory||[]).filter(row=>(row.seasonName||row.name)!==season)],
    games:[],leagueExtras:{...extras,nmlbAutonomy:world}};
  const champion=archive?.championTeamId||finals.find(g=>g.championshipClinched)?.winnerTeamId||
    (data.activeSeasonName===season?data.playoffBracket?.finals?.winnerTeamId:null);
  return {next,world,teams,finals,champion};
}

function plazas(world,teams,season,target,finals){
  return teams.flatMap(team=>{
    const b=world.businesses[team.id];
    if(b.rights?.expires>=seasonNumber(target)||!finals.some(game=>game.homeTeamId===team.id&&game.operations?.plan?.capacity))return [];
    const id=season+':plaza:'+team.id;
    const majors=sponsorCatalog.filter(brand=>brand.tier==='major');
    const bidders=[0,1,2].map(i=>{
      const brand=majors[(worldHash(id)%majors.length+i*31)%majors.length];
      return {name:brand.name,amount:40000+worldHash(id+brand.id)%115000};
    }).sort((a,b)=>b.amount-a.amount);
    return [{id,club:team.id,abbr:team.abbr,bidders,withdraws:worldHash(id+':walk')%5===0,stalls:worldHash(id+':wait')%4===0}];
  });
}

function headquarters(finals,teams,champion,previous){
  const games=finals.filter(g=>g.operations);
  const add=read=>games.reduce((total,g)=>total+round(read(g)),0);
  const rights=add(g=>g.operations.broadcastLeague);
  const sponsors=add(g=>g.operations.leagueCommerce?.sponsors);
  const licensing=add(g=>g.operations.leagueCommerce?.licensing);
  const championship=add(g=>g.operations.leagueCommerce?.championship);
  const expenses=Math.min(rights+sponsors+licensing+championship,18000+games.length*265);
  const opening=number(previous?.reserve);
  const available=Math.max(0,opening+rights+sponsors+licensing+championship-expenses);
  const payments=[];
  if(champion&&available>0)payments.push({club:champion,kind:'Championship bonus',value:Math.min(125000,Math.floor(available*.12))});
  for(const team of teams){
    const home=games.filter(g=>g.homeTeamId===team.id);
    if(home.length>=5&&home.reduce((sum,g)=>sum+number(g.operations.net),0)<0){
      const value=Math.min(25000,Math.floor(available*.12/Math.max(1,teams.length)));
      if(value)payments.push({club:team.id,kind:'Revenue-sharing assistance',value});
    }
  }
  const specials=Math.floor(available*.04);
  return {opening,rights,sponsors,licensing,championship,expenses,payments,specials,reserve:available-specials-payments.reduce((sum,item)=>sum+item.value,0)};
}

export function winterDecisions(data,season,day,run){
  const target=run?.target||(data.activeSeasonName!==season?data.activeSeasonName:`Season ${seasonNumber(season)+1}`);
  const saved=run?.decisions||{};
  const stories=[];
  const one=(key,title,detail,section,stage)=>stories.push({...stable(season+':'+day+':'+key,title,detail,section,stage),thread:key});
  const {next,world,teams,finals,champion}=seasonData(data,season,target);
  const decisions={};
  if(day===1){
    decisions.accounts=headquarters(finals,teams,champion,data.leagueExtras?.nmlbAutonomy?.headquarters?.closing);
    for(const a of decisions.accounts.payments){
      const team=teams.find(t=>t.id===a.club);
      one(a.club,a.kind,`${team?.abbr||a.club} receives ${money(a.value)} in the opening budget.`,'Business of Baseball');
    }
  }
  if(day===2||day===3||day===4||day===9||day===13){
    const staged=getAutonomyState(next,teams);
    const newEvents=(staged.archiveEvents||[]).filter(e=>e.season===target);
    if(day===2){
      decisions.ownership=staged.ownership;
      for(const e of newEvents.filter(e=>e.type==='ownership'))one(e.id,e.title,e.detail,'Business of Baseball');
    }
    if(day===3||day===4||day===9){
      const candidates=newEvents.filter(e=>e.type==='manager-hire');
      if(day===3)for(const e of candidates)one(e.teamId,`${e.teamAbbr} opens its manager search`,'The club has decided to change managers for the upcoming season.','The Manager’s Office','developing');
      if(day===4)for(const e of newEvents.filter(e=>['manager-extension','manager-retirement'].includes(e.type)))one(e.id,e.title,e.detail,'The Manager’s Office',e.type==='manager-retirement'?'developing':'confirmed');
      if(day===9)for(const e of candidates)one(e.teamId,`${e.teamAbbr} interviews candidates`,'The club is considering returning managers and new candidates.','The Manager’s Office','developing');
    }
    if(day===13){
      decisions.managers={rows:staged.managers,pool:staged.pool,events:newEvents.filter(e=>e.type.startsWith('manager'))};
      for(const e of decisions.managers.events.filter(e=>e.type==='manager-hire'))one(e.id,e.title,e.detail+' The appointment takes effect on Opening Day.','The Manager’s Office');
    }
  }
  if(day===5){
    decisions.plazaBids=plazas(world,teams,season,target,finals);
    for(const p of decisions.plazaBids)one(p.id,`${p.abbr} opens plaza naming rights`,'The club is inviting bids for its next plaza agreement.','Rumor Mill','developing');
  }
  if(day===6||day===7||day===13){
    for(const p of saved.plazaBids||[]){
      if(day===6)one(p.id,`${p.abbr} receives ${p.bidders.length} plaza bids`,p.bidders.map(b=>b.name).join(', ')+'.','Business of Baseball','developing');
      if(day===7&&(p.withdraws||p.stalls))one(p.id,`${p.abbr} plaza negotiations ${p.stalls?'need more time':'lose a bidder'}`,p.withdraws?`${p.bidders[0].name} withdrew its bid.`:'The club is reviewing the competing offers.','Business of Baseball','developing');
    }
  }
  if(day===7){
    decisions.commercial={};
    for(const team of teams){
      const latest=finals.find(g=>g.homeTeamId===team.id&&g.operations?.plan?.capacity);
      if(!latest)continue;
      const game={...latest,id:season+':offseason:'+team.id,date:'',gameType:'playoff'};
      const result=advanceSponsorships(world.businesses[team.id],team,game,target);
      decisions.commercial[team.id]=result.commercial;
      for(const item of result.news)one(item.id,item.title,item.detail+' Effective next season.','Business of Baseball');
    }
  }
  if(day===8){
    const known=new Set((world.mediaRights?.contracts||[]).map(deal=>deal.id));
    decisions.media=mediaRightsFor(next,target).filter(deal=>!known.has(deal.id));
    for(const deal of decisions.media)one(deal.id,`${deal.network} secures ${deal.label.toLowerCase()}`,
      `${money(deal.value)} per season. The package takes effect next season.`,'Business of Baseball');
  }
  if(day===10||day===12){
    const markets={};
    const nextOwners={...next,leagueExtras:{...next.leagueExtras,nmlbAutonomy:{...world,ownership:saved.ownership||world.ownership}}};
    for(const team of teams){
      if(!finals.some(g=>g.homeTeamId===team.id&&g.operations?.plan?.capacity))continue;
      const capacity=buildBallparkProfile(nextOwners,team).capacity;
      const history=finals.filter(g=>g.homeTeamId===team.id&&g.operations?.plan?.capacity);
      const occupancy=history.reduce((total,g)=>total+g.operations.attendance/g.operations.plan.capacity,0)/history.length;
      const plan=clubMarket(nextOwners,team,capacity,target,occupancy);
      markets[team.id]=plan.state;
      if(day===10&&plan.state.construction){
       const project=plan.state.construction;
       const continues=project.season!==target;
       one(team.id,`${team.abbr} ${continues?'continues construction on':'approves'} an upper-deck project`,
        `${project.seats} seats · ${money(project.cost)} · ${project.completeAfter} home dates of work ahead.`,'Ballpark Watch');
      }
      if(day===12)one(team.id,`${team.abbr} season ticket office completes renewals`,`${plan.state.renewed.toLocaleString()} renewals · ${plan.state.newMembers.toLocaleString()} new memberships.`,'Beyond the Gates');
    }
    decisions.markets=day===12?{...markets,...saved.markets}:markets;
  }
  if(day===11){
    decisions.districts={};
    for(const team of teams){
      const business=world.businesses[team.id];
      if(business.homeGames<8||!business.shops?.length)continue;
      const district=business.shops.find(shop=>shop.kind==='district');
      if(!district||worldHash(season+':district:'+team.id)%4!==0)continue;
      if(district.net>75000&&!business.branch){
        decisions.districts[team.id]={branch:district.name+' Annex'};
        one(team.id,decisions.districts[team.id].branch+' opens next season','The ballpark district adds another local business.','Beyond the Gates');
      }else if(district.net<0){
        decisions.districts[team.id]={closed:district.id};
        one(team.id,district.name+' will close for repairs','The district plans to reopen the shop after the first home date.','Beyond the Gates');
      }
    }
  }
  if(day===13){
    decisions.plazaDeals={};
    for(const p of saved.plazaBids||[]){
      const remaining=p.bidders.slice(p.withdraws?1:0);
      if(p.stalls&&worldHash(p.id+':fail')%3===0){
        decisions.plazaDeals[p.club]={failed:true};
        one(p.id,`${p.abbr} ends plaza talks`,'The plaza will open under its original name.','Business of Baseball');
      }else{
        const winner=remaining[0];
        decisions.plazaDeals[p.club]={...winner,bids:remaining};
        one(p.id,`${winner.name} wins ${p.abbr} plaza rights`,`${money(winner.amount)} for three seasons, beginning on Opening Day.`,'Business of Baseball');
      }
    }
  }
  return {target,decisions,stories};
}

export function installWinterDecisions(data,run){
  const season=data.activeSeasonName;
  const old=data.leagueExtras?.nmlbAutonomy;
  const slot=storageKey(run?.season||'');
  const decisions=run?.decisions;
  if(!decisions||run.day!==14||season===run.season||old?.offseasonApplied?.[slot])return {};
  const world=getAutonomyState(data,data.teams||[]);
  const teams=data.teams||[];
  const presentIds=new Set(teams.map(team=>team.id));
  const managers={...world.managers};
  const staged=decisions.managers;
  for(const team of teams){
    const current=managers[team.id],planned=staged?.rows?.[team.id];
    if(current?.manual||!planned||data.leagueExtras?.makingHistory?.autoManagers===false)continue;
    const appointment={...planned.current,...(planned.current.hiredSeason===run.target?{hiredSeason:season}:{})};
    managers[team.id]={...planned,season,current:appointment,changed:planned.changed===run.target?season:planned.changed};
  }
  const ownership={...world.ownership};
  for(const team of teams)if(decisions.ownership?.[team.id])ownership[team.id]=decisions.ownership[team.id];
  const businesses={...world.businesses};
  for(const id of presentIds){
    const business={...businesses[id]};
    const commercial=decisions.commercial?.[id];
    if(commercial)business.commercial={...commercial,season,contracts:commercial.contracts.map(deal=>deal.season===run.target?{...deal,season}:deal)};
    const market=decisions.markets?.[id];
    if(market)business.market={...market,season,construction:market.construction?{...market.construction,season:market.construction.season===run.target?season:market.construction.season}:null,
      projects:market.projects.map(project=>project.season===run.target?{...project,season}:project)};
    const plaza=decisions.plazaDeals?.[id];
    if(plaza?.failed){business.rights=null;business.rightsRetryAfter=3;}
    if(plaza&&!plaza.failed){
      business.rights={provider:plaza.name,expires:seasonNumber(season)+2};
      business.bids=plaza.bids;
      business.rightsLog=[...(business.rightsLog||[]),{season,provider:plaza.name,amount:plaza.amount}];
      business.localNet=number(business.localNet)+plaza.amount;
      business.localGross=number(business.localGross)+plaza.amount;
    }
    const district=decisions.districts?.[id];
    if(district?.branch)business.branch=district.branch;
    if(district?.closed)business.shops=business.shops.map(shop=>shop.id===district.closed?{...shop,closed:2,status:'CLOSED'}:shop);
    const transfers=(decisions.accounts?.payments||[]).filter(a=>a.club===id);
    if(transfers.length)business.leagueFunding={season,items:transfers,total:transfers.reduce((total,a)=>total+a.value,0)};
    businesses[id]=business;
  }
  const existingMedia=world.mediaRights?.contracts||[];
  const mediaIds=new Set(existingMedia.map(deal=>deal.id));
  const media=(decisions.media||[]).filter(deal=>!mediaIds.has(deal.id));
  const completed=Object.values(run.entries||{}).flatMap(entry=>entry?.stories||[]).filter(e=>e.stage==='confirmed');
  const news=completed.map(e=>({...e,season,type:'offseason-development',teamId:'',teamAbbr:'NMLB'}));
  const managerEvents=(staged?.events||[]).map(event=>({...event,season,kind:event.type.split('-')[1]}));
  const latestMoveIds=new Set(managerEvents.map(event=>event.id));
  const moves=[...managerEvents,...world.moves.filter(event=>!latestMoveIds.has(event.id))].slice(0,100);
  const accounts=decisions.accounts&&{season:run.season,...decisions.accounts};
  return {nmlbAutonomy:{...world,managers,ownership,businesses,moves,pool:data.leagueExtras?.makingHistory?.autoManagers===false?world.pool:staged?.pool||world.pool,
    mediaRights:{...world.mediaRights,contracts:[...existingMedia,...media]},events:[...news,...world.events].slice(0,120),
    archiveEvents:[...news,...world.archiveEvents].slice(0,2400),offseasonApplied:{...world.offseasonApplied,[slot]:season},
    headquarters:accounts?{closing:accounts,history:{...world.headquarters?.history,[slot]:accounts}}:world.headquarters||{}}};
}
