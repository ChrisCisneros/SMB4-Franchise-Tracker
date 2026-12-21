import {storageKey} from './sponsorships';
import {recordBroadcast} from './broadcastRights';
import {advanceSponsorships} from './sponsorships';
import {franchiseOwner,worldHash as hash} from './livingWorld';
import {parkBusinesses} from './localShops';
import {sponsorCatalog} from './networkCulture';

const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const num=x=>Number(x)||0;
const first='Riley Morgan Jordan Casey Taylor Cameron Avery Drew Quinn Parker Jamie Rowan Reese Logan Skyler Devin Kendall Blake Milan Ellis Remy Sasha Noah Mara Theo Nina Cole Jo Vince Alex'.split(' ');
const last='Mercer Bennett Sato Caldwell Navarro Price Whitaker Maddox Reed Sullivan Kwan Ellis Vega Ramirez Carter Foster Hayes Grant Monroe Kim Brooks Delgado Dawson Vale Briggs Morrow Cruz Perry Bishop Lane'.split(' ');
const year=s=>num(String(s).match(/\d+/)?.[0]);
const anchor=d=>d.leagueExtras?.calendarAnchorTeamAbbr||'SF';
const policy=(d,t)=>t.abbr===anchor(d)||d.leagueExtras?.makingHistory?.autoManagers===false;
const styles=['Analytical','Traditionalist','Player-first','Aggressive','Patient'];
const fields={regularGames:0,wins:0,losses:0,playoffGames:0,playoffWins:0,playoffLosses:0,winStreak:0,lossStreak:0};
function expectation(d,t,owner){
 const row=(d.seasonHistory||[]).filter(a=>(a.seasonName||a.name)!==d.activeSeasonName).slice().sort((a,b)=>year(b.seasonName||b.name)-year(a.seasonName||a.name))[0]?.teams?.find(x=>x.id===t.id);
 const gp=num(row?.wins)+num(row?.losses);
 return clamp(.5+(gp?(num(row.wins)/gp-.5)*.65:0)-owner.patience/400,.35,.68);
}
function hire(t,season,reason,exp){
 const id='mgr-'+t.id+'-'+reason,h=hash(id);
 return {...fields,id,name:first[h%30]+' '+last[Math.floor(h/31)%30],style:styles[h%5],careerWins:0,careerLosses:0,titles:0,playoffAppearances:0,seatHeat:30,seatStatus:'NEW HIRE',expectedPct:exp,approval:60,hiredSeason:season,term:2+h%2};
}
function announce(s,t,key,title,detail,type='district'){
 const e={id:[key,t.id,type].join(':'),gameId:key,season:s.season,teamId:t.id,teamAbbr:t.abbr,type,title,detail};
 if(type!=='game-night'&&!/^(stock|price|forecast|restock|delivery)/.test(type)){
   s.archiveEvents=[e,...(s.archiveEvents||[])].slice(0,2400)
 }
 s.events=[e,...s.events].slice(0,120);
 if(type.startsWith('manager'))s.moves=[{...e,kind:type.split('-')[1]},...s.moves].slice(0,100);
 return e;
}
function replace(s,t,key,reason,name){
 const m=s.managers[t.id],old=m.current;
 const candidate=!name&&s.pool.find(x=>x.from!==t.id&&x.released!==key);
 const next=hire(t,s.season,key,old.expectedPct);
 if(candidate){
   for(const k of ['id','name','style','careerWins','careerLosses','titles','playoffAppearances'])next[k]=candidate[k]??next[k];
   s.pool=s.pool.filter(x=>x.id!==candidate.id);
 }else if(name)next.name=name;
 const departed={...old,from:t.id,released:key,departedSeason:s.season,departure:reason,finalStatus:reason};
 next.predecessor=old.name
 if(!candidate&&!name)next.mentor=old.name
 if(candidate&&candidate.mentor)next.mentor=candidate.mentor
 if(reason==='Retirement')announce(s,t,key,old.name+' retires',old.careerWins+' career wins. '+next.name+' takes the job.','manager-retirement')
 if(!m.manual&&reason!=='Retirement')s.pool=[...s.pool,departed].slice(-40);
 const move=announce(s,t,key,t.abbr+' hires '+next.name,old.name+' departs ('+reason+'). '+(candidate?'A return to an NMLB dugout. ':'')+next.term+' seasons under contract.','manager-hire');
 s.managers[t.id]={...m,current:next,history:[departed,...m.history],moves:[move,...m.moves],changed:s.season};
}
function setup(d,teams){
 const old=d.leagueExtras?.nmlbAutonomy||{},season=d.activeSeasonName||'Season 4',roll=!!old.season&&old.season!==season;
 const s={...old,version:2,season,archiveEvents:roll?[]:old.archiveEvents||[],managers:{},businesses:{},ownership:{...old.ownership},pool:old.pool||[],events:old.events||[],moves:old.moves||[],processedGameIds:roll?[]:old.processedGameIds||[]};
 for(const t of teams){
  const prev=old.managers?.[t.id],legacy=d.leagueExtras?.makingHistory?.managers?.[t.id];
  const owner=franchiseOwner(d,t);
  const previousOwner=old.ownership?.[t.id];
  const departedOwners=previousOwner?.history||[];
  const transfer=roll&&!policy(d,t)&&previousOwner&&old.businesses?.[t.id]?.homeGames>=12&&hash(t.id+season+':sale')%79===0;
  const incoming=transfer?franchiseOwner({}, {...t,id:t.id+':'+season}):owner;
  s.ownership[t.id]={current:incoming,history:transfer?[...departedOwners,{...owner,departedAfter:old.season}]:departedOwners};
  if(transfer)announce(s,t,season,t.abbr+' changes ownership',incoming.group+' acquires the franchise and adopts a '+incoming.style.toLowerCase()+' approach.','ownership');
  const exp=expectation(d,t,incoming),base=hire(t,season,'original',exp);
  const x={...base,...prev?.current,expectedPct:exp};
  if(!prev||String(x.id).startsWith('operator-')){
    if(legacy)Object.assign(x,{name:legacy.name||base.name,style:legacy.style||base.style,hiredSeason:legacy.appointed||season,titles:legacy.titles||0});
    else Object.assign(x,base);
    if(prev&&old.version===1&&!roll){
      for(const g of (d.games||[]).filter(g=>s.processedGameIds.includes(g.id)&&[g.homeTeamId,g.awayTeamId].includes(t.id)))record(x,g,t,s.ownership[t.id].current);
    }
  }
  if(old.version===1&&prev&&prev.current.regularGames!==num(x.wins)+num(x.losses))x.regularGames=num(x.wins)+num(x.losses);
  if(!prev&&legacy){
    const current=(d.games||[]).filter(g=>g?.seasonName===season&&g.status==='Final'&&g.gameType!=='playoff'&&[g.homeTeamId,g.awayTeamId].includes(t.id));
    x.careerWins=Math.max(0,num(legacy.wins)-current.filter(g=>g.winnerTeamId===t.id).length);
    x.careerLosses=Math.max(0,num(legacy.losses)-current.filter(g=>g.loserTeamId===t.id).length);
    x.titles=Math.max(0,x.titles-(d.games||[]).filter(g=>g?.seasonName===season&&g.championshipClinched&&g.winnerTeamId===t.id).length);
  }
  const manual=t.abbr===anchor(d);
  const history=prev?.history||[];
  s.managers[t.id]={teamId:t.id,manual,season,current:x,history,moves:prev?.moves||[],changed:prev?.changed||''};
  if(roll){
    const fired=x.regularGames>=20&&x.seatHeat>=78&&!x.playoffGames;
    x.term=Math.max(0,x.term-1);
    x.tenure=num(x.tenure)+1
   if(!policy(d,t)&&x.tenure>=7&&!x.term&&hash(x.id+season)%3===0)replace(s,t,season,'Retirement')
   else if(!policy(d,t)&&(fired||(!x.term&&x.seatHeat>52&&x.regularGames>=20)))replace(s,t,season,'Offseason review');
    else {
      if(!x.term&&!policy(d,t)){x.term=2;announce(s,t,season,t.abbr+' extends '+x.name,'Two more seasons in the dugout.','manager-extension');}
      Object.assign(x,fields,{seatHeat:30,seatStatus:'OPENING DAY'});
    }
  }
  const prior=old.businesses?.[t.id],names=parkBusinesses(t.abbr);
  const shops=['concessions','club-store','district'].map((kind,i)=>{
    const b=prior?.shops?.find(x=>x.id===kind),capacity=b?.capacity||[4400,1600,2700][i],staff=b?.staff||[22,11,15][i];
    const initial={id:kind,kind,capacity,staff,shiftStaff:staff,level:1,stock:capacity,status:'OPEN',restockPending:0,reputation:55,price:[13,38,18][i],lastAction:'Ready for opening day.',trend:[],losses:0,net:0,gross:0,unitsSold:0};
    const shop={...initial,...b,name:b?.rebranded||names[[0,2,1][i]].name};
    if(old.version===1)shop.restockPending=Math.min(shop.capacity-shop.stock,shop.restockPending);
    if(roll)Object.assign(shop,{closed:0,losses:0,sold:0,stock:capacity,restockPending:0,shiftStaff:staff,gross:0,net:0,unitsSold:0,trend:[],lastAction:'Opening delivery received.',highDemandGames:0});
    return shop;
  });
  s.businesses[t.id]={homeGames:0,...prior,...(roll?{homeGames:0,localGross:0,localUnits:0,quietGames:0,localNet:0,receipts:[],review:0,edition:null,keepsake:"",clubEvent:null,dropUntil:0,calls:0,correct:0,forecast:null}:{}),shops,season,teamId:t.id};
 }
 return s;
}
function record(x,g,t,owner){
 const won=g.homeTeamId===t.id?+g.homeScore>+g.awayScore:+g.awayScore>+g.homeScore;
 if(g.gameType==='playoff'){
  if(!x.playoffGames)x.playoffAppearances=num(x.playoffAppearances)+1;
  x.playoffGames++;x[won?'playoffWins':'playoffLosses']++;
  if(won&&g.championshipClinched)x.titles++;
  return;
 }
 x.regularGames++;x[won?'wins':'losses']++;x[won?'careerWins':'careerLosses']++;
 x.lossStreak=won?0:x.lossStreak+1;x.winStreak=won?x.winStreak+1:0;
 const gap=(x.expectedPct*x.regularGames-x.wins)/(x.regularGames+5);
 x.seatHeat=clamp(Math.round(34+gap*165+(x.lossStreak-x.winStreak)*4-owner.patience),3,98);
 x.approval=clamp(Math.round(65-gap*130+(x.winStreak-x.lossStreak)*3),2,99);
 x.seatStatus=x.regularGames<6?'EARLY SEASON':x.seatHeat>=75?'HOT SEAT':x.seatHeat>=55?'UNDER WATCH':'SECURE';
}
function trade(s,t,g){
 const o=g.operations,b=s.businesses[t.id];
 if(!o?.plan?.capacity||o.attendance==null)return;
 const fill=clamp(o.attendance/o.plan.capacity,0,1),promo=o.plan.promoName||g.promotion?.name||'';
 const key=g.id,win=+g.homeScore>+g.awayScore,owner=s.ownership[t.id].current;
 b.homeGames++;
 b.quietGames=fill<.48?num(b.quietGames)+1:0;
 const notes=[];
 if(b.forecast){
  const right=b.forecast.busy===(fill>=.8);
  b.calls=num(b.calls)+1;b.correct=num(b.correct)+(right?1:0);
  if(b.calls%4===0)announce(s,t,key,'Local desk • '+b.correct+' of '+b.calls+' crowd calls correct','Last call '+(b.forecast.busy?'above':'below')+' the 80% mark. Actual occupancy '+Math.round(fill*100)+'%.','receipt');
 }
 b.forecast={busy:fill+(win ? .04:-.04)>=.8};
 let gross=0,net=0,units=0;
 const big=win&&(g.walkoff||g.seriesClinched);
 const rare=hash(key+t.id)%57;
 if((!b.rights||b.rights.expires<year(s.season))&&b.homeGames>num(b.rightsRetryAfter)){
   const majors=sponsorCatalog.filter(brand=>brand.tier==='major');
   const start=hash('park'+t.id+s.season)
   const bids=[0,1,2].map(i=>{
    const name=majors[(start+i*17)%majors.length]?.name||'NMLB'
    return {name,amount:Math.round(40000+fill*70000+hash(name+t.id+s.season)%50000)}
   }).sort((a,b)=>b.amount-a.amount)
   const provider=bids[0].name
   b.bids=bids;b.rightsLog=[...(b.rightsLog||[]),{season:s.season,provider,amount:bids[0].amount}]
   b.localNet=num(b.localNet)+bids[0].amount;b.localGross=num(b.localGross)+bids[0].amount
   b.rights={provider,expires:year(s.season)+2};
   announce(s,t,key,provider+' takes the plaza naming rights','The agreement covers three seasons.','rights');
 }
 if(b.homeGames===1&&b.anniversary!==s.season){
   b.anniversary=s.season;b.years=num(b.years)+1;
   if(b.years%5===0)announce(s,t,key,b.shops[0].name+' celebrates '+b.years+' seasons','The original menu returns for the home opener.','anniversary');
 }
 if(!b.appeal)b.appeal=50;
 if(!b.lifetime)b.lifetime=0;
 b.lifetime+=o.attendance;
 if(Math.floor(b.lifetime/500000)>Math.floor((b.lifetime-o.attendance)/500000))announce(s,t,key,t.abbr+' reaches '+(Math.floor(b.lifetime/500000)*500000).toLocaleString()+' admissions','Across tracked district home dates.','attendance');
 b.appeal=clamp(b.appeal+(win?1:-1)+(big?3:0),10,95);
 if(!b.partner||b.homeGames>num(b.review)){
  const sponsor=sponsorCatalog[hash(t.id+s.season+b.homeGames)%sponsorCatalog.length];
  const renew=b.partner&&b.localNet>0;
  b.partner=renew?b.partner:sponsor?.name||'NMLB';
  b.review=b.homeGames+7;
  b.grant=Math.round(4000+fill*6000);
  announce(s,t,key,b.partner+(renew?' renews':' signs')+' with '+t.abbr,'Eight home dates of neighborhood sponsorship • $'+b.grant+' per date.','sponsor');
 }
 if(big||b.homeGames===1||b.homeGames===10||b.homeGames===19){
  b.keepsake=g.championshipClinched?'Champion gold jersey':g.seriesClinched?'Series victory cap':big?'Walk-off print':s.season+(b.homeGames===10?' summer cap':b.homeGames===19?' farewell print':' opening pin');
  b.edition={name:b.keepsake,run:300+hash(key)%701,sold:0,date:b.homeGames};
  b.dropUntil=b.homeGames+2;
  announce(s,t,key,t.abbr+' releases a '+b.keepsake,'Available through home date '+b.dropUntil+'.','release');
 }
 if(win&&g.walkoff&&!b.section){
  b.section='Walk-off Corner • '+s.season;
  announce(s,t,key,'Fans name Walk-off Corner',t.abbr+' won '+g.homeScore+'–'+g.awayScore+' at home.','landmark');
 }
 for(const [i,x] of b.shops.entries()){
  const base=[13,38,18][i],rate=[.105,.034,.062][i];
  const oldPrice=x.price;
  const report=(type,detail)=>announce(s,t,key,x.name+' • '+type,detail,type+'-'+i);
  if(x.closed){
   x.closed--;
   if(x.closed){x.lastAction='Closed for renovation.';x.sold=0;x.shiftStaff=0;continue;}
   x.stock=x.capacity;x.losses=0;x.reputation=52;x.price=base;
   if(i===2){x.name=t.abbr+' Market No. '+b.homeGames;x.rebranded=x.name;}
   report('opening','Doors reopen with fresh stock and a new menu.');
  }
  if(x.restockPending){
    if(rare===1&&i===1&&!x.delayed){x.delayed=true;report('delay','The jersey delivery will miss this home date.');}
    else{
     const qty=Math.min(x.capacity-x.stock,x.restockPending);
     x.stock+=qty;x.restockPending=0;x.delayed=false;
     notes.push(x.name+' received '+qty.toLocaleString());
    }
  }
  const drop=i===1&&b.dropUntil>=b.homeGames;
  const value=b.quietGames>=2||x.losses>=2;
  x.price=Math.round(base*(value ? .84:drop?1.18:fill>.83?1.08:1)*100)/100;
  x.lastOffer=drop?b.keepsake:promo|| (value?'Value menu':['Local favorite','Team collection','Street special'][i]);
  x.shiftStaff=x.staff+((g.projectedDemand!=null?g.projectedDemand>=80:fill>.8)?3:0);
  const demand=Math.round(o.attendance*rate*(1+(win ? .055:0)+(b.appeal-50)/400+(promo ? .10:0)+(drop ? .28:0)+(x.reputation-55)/300+(x.shiftStaff-x.staff)*.018+(base-x.price)/base*.65+(i===2?(b.shops[0].price-base*.72)/100:0)));
  x.sold=Math.min(x.stock,demand);
  x.stock-=x.sold;
  if(drop&&b.edition){
   const edition={...b.edition},remaining=edition.run-edition.sold
   edition.sold+=Math.min(remaining,Math.round(x.sold*.26))
   if(remaining>0&&edition.sold===edition.run)announce(s,t,key,edition.name+' sold out',edition.run+' numbered pieces claimed.','sellout')
   b.edition=edition
  }
  const shortage=x.sold<demand;
  x.highDemandGames=demand>=x.capacity*.84?num(x.highDemandGames)+1:0;
  const revenue=Math.round(x.sold*x.price);
  let cost=Math.round(x.sold*base*.43+x.shiftStaff*175+x.capacity*base*.14);
  x.status=shortage?'SOLD OUT':value?'VALUE OFFERS':fill>.8?'EXTENDED HOURS':'OPEN';
  if(x.highDemandGames>=3&&x.level<4){
   x.level++;x.capacity=Math.round(x.capacity*1.16);x.staff+=2;x.highDemandGames=0;
   cost+=owner.style==='Financial steward'?6500:8500;
   report('expansion','Level '+x.level+' • two permanent hires and room for '+x.capacity+' units.');
  }
  if(!x.restockPending&&x.stock<Math.max(.45*x.capacity,demand*1.05)){
    x.restockPending=x.capacity-x.stock;x.restockOrders=num(x.restockOrders)+1;
    if(shortage)report('restock','Sold out. '+x.restockPending+' units ordered for the next home date.');
  }
  x.lastAction=x.sold+' sold at $'+x.price.toFixed(2)+(oldPrice!==x.price?' • price changed':'')+(x.restockPending?' • '+x.restockPending+' on order':'');
  x.reputation=clamp(x.reputation+(shortage?-3:value?3:1),5,99);
  x.losses=cost>revenue?x.losses+1:0;
  if(x.losses>=4){
    x.closed=2;x.status='CLOSED';x.restockPending=0;
    report('closure','Four losing dates. Renovation starts after tonight and lasts one home game.');
  }
  x.net+=revenue-cost;x.gross+=revenue;x.unitsSold+=x.sold;
  x.trend=[...(x.trend||[]),revenue-cost].slice(-12);
  gross+=revenue;net+=revenue-cost;units+=x.sold;
 }
 b.localNet=num(b.localNet)+net+b.grant;b.localGross=num(b.localGross)+gross+b.grant;b.localUnits=num(b.localUnits)+units;
 b.mood=fill>.83?'Boom':fill<.48?'Slow trade':'Steady';
 if(b.homeGames===10&&b.localNet>140000&&!b.renovation){
  b.renovation='New covered market';b.localNet-=85000;
  announce(s,t,key,t.abbr+' approves a covered market','$85,000 committed from district earnings.','renovation');
 }
 b.receipts=[...(b.receipts||[]),{id:key,prices:b.shops.map(x=>x.price),available:b.shops.map(x=>x.sold>0),drop:b.dropUntil>=b.homeGames?b.keepsake:''}];
 if(b.homeGames>=6&&fill>.8&&b.localNet>110000&&!b.branch){
  b.branch=b.shops[0].name+' Express';b.localNet-=45000
  announce(s,t,key,b.branch+' opens near the station','A second counter adds 500 servings per home game.','branch')
  b.shops[0].capacity+=500
 }
 if([4,12,18].includes(b.homeGames)){
  const event=['Scorebook social','Vintage jersey meet','Road trip sign-up'][hash(t.id+s.season+key)%3]
  b.clubEvent={name:event,day:b.homeGames+1}
  announce(s,t,key,t.abbr+' supporters organize a '+event.toLowerCase(),'Meet by the station before home game '+(b.homeGames+1)+'.','supporters')
 }
 if(rare===3)announce(s,t,key,b.shops[0].name+' honors a retiring vendor','The regulars signed a team apron for the farewell.','vendor');
 if(rare===4)announce(s,t,key,t.abbr+' supporters book a road coach','A neighborhood partner will cover the trip for first-time travelers.','travel');
 if(rare===2)announce(s,t,key,b.partner+' hosts a neighborhood cookout','The sponsor covers a team meal for local volunteers.','community');
 announce(s,t,key,t.abbr+' • '+(promo||b.mood),units.toLocaleString()+' purchases. '+notes.join(' • '),'game-night');
}
function apply(s,d,teams,g){
 if(!g.id||g.status!=='Final'||s.processedGameIds.includes(g.id)||g.homeTeamId===g.awayTeamId||+g.homeScore===+g.awayScore)return;
 const clubs=[g.homeTeamId,g.awayTeamId].map(id=>teams.find(t=>t.id===id));
 if(!clubs.every(Boolean))return;
 for(const t of clubs){
  const m=s.managers[t.id],x=m.current,prior=x.seatStatus;
  record(x,g,t,s.ownership[t.id].current);
  if(g.gameType==='playoff')continue;
  if(x.seatStatus==='UNDER WATCH'&&prior!==x.seatStatus&&x.regularGames>=10)announce(s,t,g.id,x.name+' receives a performance review',t.abbr+' is '+x.wins+'–'+x.losses+' against a '+Math.round(x.expectedPct*40)+'-win target.','manager-review');
  if(x.seatStatus==='HOT SEAT'&&prior!==x.seatStatus)announce(s,t,g.id,x.name+' faces questions',t.abbr+' is '+x.wins+'–'+x.losses+'. “We have to give our fans a better start tomorrow.”','pressure');
  if(prior==='HOT SEAT'&&x.seatStatus!=='HOT SEAT')announce(s,t,g.id,x.name+' eases the pressure',t.abbr+' improves to '+x.wins+'–'+x.losses+'.','recovery');
  if(policy(d,t)||m.changed===s.season||x.regularGames<20)continue;
  if(x.seatHeat>=75&&x.wins/x.regularGames<=.36)replace(s,t,g.id,'Performance review');
  else if(x.term<=1&&x.seatHeat<20){x.term+=2;m.changed=s.season;announce(s,t,g.id,t.abbr+' extends '+x.name,'Two more years after a '+x.wins+'–'+x.losses+' start.','manager-extension');}
 }
 trade(s,clubs[0],g);
 s.processedGameIds=[...s.processedGameIds,g.id];s.lastUpdatedGameId=g.id;
}
export function getAutonomyState(d={},teams=d.teams||[]){
 const s=setup(d,teams),done=new Set(s.processedGameIds);
 const games=(d.games||[]).filter(g=>g?.seasonName===s.season&&g.status==='Final'&&!done.has(g.id)).reverse().sort((a,b)=>num(a.finalSequence)-num(b.finalSequence)||String(a.finalizedAt||a.date).localeCompare(String(b.finalizedAt||b.date)));
 for(const g of games)apply(s,d,teams,g);
 return s;
}
export function advanceAutonomyForGame(d,g,teams){
 const s=getAutonomyState(d,teams);
 if(g.seasonName===s.season&&!s.processedGameIds.includes(g.id)){
  apply(s,d,teams,g);
  const business=s.businesses[g.homeTeamId],team=teams.find(t=>t.id===g.homeTeamId);
  if(business&&s.processedGameIds.includes(g.id)&&g.operations?.plan?.capacity&&Number.isFinite(g.operations.attendance)){
   const {commercial,news}=advanceSponsorships(business,team,g,s.season);
   business.commercial=commercial;
   recordBroadcast(d,s,g);
   if(g.operations.communityDonation){
    const donation=g.operations.communityDonation;
    const annual=business.community?.annual||{},period=storageKey(s.season);
    business.community={annual:{...annual,[period]:num(annual[period])+donation}};
    if(donation)announce(s,team,g.id,team.abbr+' backs neighborhood baseball',`$${donation.toLocaleString()} in simulated game-day support for local youth programs.`,'charitable');
   }
   if(g.operations.plan.market?.state)business.market=g.operations.plan.market.state;
   const construction=g.operations.plan.market?.state?.construction;
   if(construction&&g.operations.expenses?.construction)announce(s,team,g.id,team.abbr+' starts a ballpark expansion',
    `${construction.seats.toLocaleString()} new seats after ${construction.completeAfter} home dates · $${construction.cost.toLocaleString()} committed.`,'construction');
   if(construction&&commercial.homeDates===construction.completeAfter&&g.gameType!=='playoff')announce(s,team,g.id,team.abbr+' opens its expanded seating',
    `${construction.seats.toLocaleString()} permanent seats are ready for the next home date.`,'expansion');
   for(const item of news)announce(s,team,item.id,item.title,item.detail,'commercial');
  }
 }
 return {...d.leagueExtras,nmlbAutonomy:s};
}
export function appointManager(d,teams,t,name){
 const s=getAutonomyState(d,teams);
 if(t.abbr===anchor(d)&&name.trim())replace(s,t,crypto.randomUUID(),'Commissioner appointment',name.trim());
 return {...d.leagueExtras,nmlbAutonomy:s};
}
