import {worldFinals,worldHash} from './livingWorld';

export function chronicleCirculation(data,teams,season,runs){
 const finals=worldFinals(data).filter(g=>g.seasonName===season&&g.id);
 const run=Object.values(runs||{}).find(row=>row.season===season);
 const editions=new Map(),market=new Map(),articles=[];
 const teamFor=id=>teams.find(t=>t.id===id);
 const add=({id,date,title,clubs,readers})=>{
   const period=editions.get(date)||{date,articles:0,readers:0};
   period.articles++;period.readers+=readers;
   editions.set(date,period);
   articles.push({id,title,date,readers});
   for(const [index,club] of clubs.entries()){
     if(!club)continue;
     const row=market.get(club)||{club,articles:0,readers:0};
     row.articles++;row.readers+=index===0?Math.ceil(readers/2):Math.floor(readers/2);
     market.set(club,row);
   }
 };
 for(const game of finals){
   const a=teamFor(game.awayTeamId),h=teamFor(game.homeTeamId),ops=game.operations;
   if(!a||!h)continue;
   const readers=Math.round((ops?.peakViewers||0)*.035+(ops?.attendance||0)*.24);
   add({id:game.id,date:game.date||'Undated',title:`${a.abbr} ${game.awayScore} – ${h.abbr} ${game.homeScore}`,clubs:[h.abbr,a.abbr],readers});
 }
 for(const edition of Object.values(run?.entries||{})){
   if(!edition)continue;
   const date='Offseason Day '+String(edition.day).padStart(2,'0');
   add({id:'winter:'+edition.day,date,title:edition.title,clubs:[],readers:300+worldHash(season+date)%401});
   for(const story of edition.stories||[])add({id:story.id,date,title:story.title,clubs:[],readers:150+worldHash(story.id)%401});
 }
 const ordered=[...editions.values()].sort((a,b)=>b.date.localeCompare(a.date));
 const readers=articles.reduce((sum,row)=>sum+row.readers,0);
 const subscriptions=Math.round(readers*.0075);
 return {readers,subscriptions,editions:ordered,articles:articles.sort((a,b)=>b.readers-a.readers),
   markets:[...market.values()].sort((a,b)=>b.readers-a.readers),advertising:Math.round(readers*.012)};
}
