import {fanSouvenirs} from './fanObservations.js';
import {worldHash as hash,fanIdentity,fanAttends,worldFinals} from './livingWorld';
import {supporterClubs} from './ballparkDay';

const yr=s=>Number(String(s).match(/\d+/)?.[0])||1;
export function fanBook(d,t,world){
 const season=d.activeSeasonName;
 const receipts=new Map();
 for(const w of [...(d.seasonHistory||[]).map(a=>a.leagueWorld),world]){
  for(const b of Object.values(w?.businesses||{}))for(const r of b.receipts||[])receipts.set(r.id,r);
 }
 const games=worldFinals(d).filter(g=>[g.homeTeamId,g.awayTeamId].includes(t.id)).reverse().sort((a,b)=>yr(a.seasonName)-yr(b.seasonName)||Number(a.finalSequence||0)-Number(b.finalSequence||0));
 const players=(d.players||[]).filter(p=>p.teamId===t.id&&p.name);
 return i=>{
  const fan=fanIdentity(t.id,i),h=fan.look,number=h%99+1;
  const previous=fanIdentity(t.id,(i+163)%200);
  const inherits=previous.sinceSeason+80-(16+Math.floor(previous.look/103)%56);
  const visits=[],items=[],parks=new Set(),gifts=[],stories=[];
  let wallet=0,last='',spent=0,wins=0;
  const allowance=22+h%54,firstAge=16+Math.floor(h/103)%56,age=firstAge+Math.max(0,yr(season)-fan.sinceSeason);
  for(const g of games){
   if(yr(g.seasonName)<fan.sinceSeason||yr(g.seasonName)>=fan.sinceSeason+80-firstAge||(!fanAttends(fan,g,t.id)&&!(yr(g.seasonName)>=inherits&&g.homeTeamId===t.id)))continue;
   const home=g.homeTeamId===t.id,roll=hash(fan.id+g.id),r=receipts.get(g.id);
   const won=home?+g.homeScore>+g.awayScore:+g.awayScore>+g.homeScore;
   wins+=won?1:0;
   if(last!==g.seasonName){wallet=allowance;last=g.seasonName;}
   wallet=Math.min(280,wallet+allowance);
   const before=wallet;
   const purchases=[];
   if(r?.available?.[0]&&roll%5&&wallet>=r.prices[0]){wallet-=r.prices[0];purchases.push('Meal');}
   if(home&&r?.available?.[1]){
    const step=items.length;
    const item=step===0?t.abbr+' cap':step===1?t.abbr+' jersey':step===2?'Custom #'+number:r.drop||'Season '+yr(last)+' pennant';
    const price=Math.round(r.prices[1]*([.75,2.1,3.3,.6][Math.min(step,3)]));
    if(wallet>=price&&visits.length>=step*4+1&&roll%3!==0&&!items.includes(item)){
      wallet-=price;items.push(item);purchases.push(item);
    }
   }
   if(g.operations?.giveaways>0&&hash(fan.id+':'+g.id+':gift')%3===0)gifts.push(g.operations.plan?.promoName||g.promotion?.name||'Giveaway');
   parks.add(g.homeTeamId);spent+=before-wallet;
   const label=g.championshipClinched?'Title clincher':g.walkoff?'Walk-off':g.inningsKnown&&g.inning>9?'Extra innings':visits.length===0?'First visit':(visits.length+1)%25===0?'Visit '+(visits.length+1):'';
   const visit={g,label,purchases,cost:before-wallet,won};
   visits.push(visit);if(label)stories.push(visit);
  }
  const souvenirs=fanSouvenirs(t.id,i);for(const ball of souvenirs)gifts.push(`${ball.season||'NMLB'} ${ball.ballKind||'souvenir'} baseball`);
  const club=visits.length>=4+h%8?supporterClubs(t)[h%3].name:'Independent';
  return {...fan,seat:yr(season)>=inherits?previous.seat:fan.seat,age,number,visits,items,parks:[...parks],gifts,stories,wallet,spent,wins,club,
   occupation:age>=80?'Retired':age<21?'Student':['Teacher','Baker','Nurse','Mechanic','Designer','Transit operator'][h%6],
   town:t.city||t.abbr,successor:age>=80?fanIdentity(t.id,(i+37)%200).name:'',
   player:players[h%players.length]?.name,
   companion:fan.group==='Solo'?null:fanIdentity(t.id,i^1).name,
   followers:8+h%290+visits.length*3+stories.length*19,
   level:age>=80?'Retired supporter':visits.length>=18||fan.role==='Season ticket holder'?'Season ticket holder':visits.length>=5?'Regular':'Newcomer'};
 };
}
