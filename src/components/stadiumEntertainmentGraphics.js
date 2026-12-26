import {boardColors} from '../utils/ballparkAppearance.js';
import {getTeamColorsByAbbr} from '../config/teamColors.js';
import {dogParade,themeQuestion} from '../utils/promotionPresentation.js';
import {fireworksAge,fireworksPhase} from '../utils/postgameFireworks.js';
import {triviaFor} from '../utils/nmlbTrivia.js';
import {fanBoardMessage,fanMessageSlot} from '../utils/fanStyle.js';
import {gameResultEmotion,scoringPresentation} from '../utils/onFieldLife.js';
import {anniversaryForGame} from '../utils/anniversaryExpansion.js';
import {legacyShirt} from '../utils/legacyDay.js';
import {gameClockSummary} from '../utils/ballparkDay.js';
import {entertainmentTheme,strikeoutCells} from '../utils/stadiumEntertainment.js';
import {contrastInk} from '../utils/ballparkCulture.js';
import {crowdHash} from '../utils/crowdExperience.js';
const rect=(c,x,y,w,h,color,r=3)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();};
const line=(c,x,y,a,b,color,w=1)=>{c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=color;c.lineWidth=w;c.stroke();};
const circle=(c,x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();};
const text=(c,s,x,y,size,color,max=300,mono=false)=>{c.font=`900 ${size}px ${mono?'monospace':'system-ui, sans-serif'}`;c.fillStyle=color;c.textAlign='center';c.fillText(String(s??'').replace(/\b(?:undefined|null)\b/gi,''),x,y,Math.max(1,max));};
const poly=(c,pts,color)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();};
function star(c,x,y,r,color,angle=0){poly(c,Array.from({length:10},(_,i)=>{const a=i*Math.PI/5+angle-Math.PI/2,d=i%2?r*.42:r;return [x+Math.cos(a)*d,y+Math.sin(a)*d];}),color);}
const marks={SF:'GIANTS',BAL:'BIRDLAND',BOS:'RED SOX',CHC:'NORTH SIDE',CWS:'SOUTH SIDE',CIN:'REDS',CLE:'GUARDIANS',COL:'ROCKIES',DET:'TIGERS',HOU:'ASTROS',KC:'ROYALS',LAA:'ANGELS',LAD:'DODGERS',MIA:'MARLINS',MIL:'BREW CREW',MIN:'TWINS',NYM:'METS',NYY:'YANKEES',OAK:'ATHLETICS',ATH:'ATHLETICS',PHI:'PHILLIES',PIT:'BUCS',SD:'PADRES',SEA:'MARINERS',STL:'CARDINALS',TB:'RAYS',TEX:'RANGERS',TOR:'BLUE JAYS',WSH:'NATIONALS',ATL:'BRAVES',ARI:'D-BACKS',AZ:'D-BACKS'};
export function clubMark(home){return marks[home.abbr]||home.abbr||'NMLB';}
function pennant(c,x,y,w,h,colors,abbr,clock=0,reverse=false){
 const direction=reverse?-1:1,flutter=Math.sin(clock/330+x)*1.8;
 line(c,x,y-3,x,y+h+7,'#d3d0c4',1.6);
 poly(c,[[x,y],[x+direction*w*.54,y+flutter],[x+direction*w,y+h*.5],[x+direction*w*.54,y+h-flutter],[x,y+h]],colors[0]);
 line(c,x,y+h-1,x+direction*w*.52,y+h-flutter-1,colors[1],1.5);
 text(c,abbr,x+direction*w*.32,y+h*.65,Math.min(8,h*.7),contrastInk(colors[0]),w*.62);
}
export function drawClubDecor(c,{layout,home,palette,plan,game,clock=0,reduced=false}){
 const {gate,concourse,plaza,board}=layout,theme=entertainmentTheme(plan,game);
 const colors=[palette.home.main,palette.home.alt];
 const hash=crowdHash(home.abbr),t=reduced?0:clock;
 const anniversary=anniversaryForGame(plan,game);
 if(anniversary){const colors=anniversary===10?['#233d65','#c4d7ec']:anniversary===25?['#6e3547','#eac1a6']:['#59398a','#e2b95f'];pennant(c,gate.x-49,gate.y-51,32,17,colors,String(anniversary),t,true);pennant(c,gate.x+49,gate.y-51,32,17,colors,String(anniversary),t,false);rect(c,plaza.x-38,plaza.y-77,76,13,colors[0],2);text(c,`${anniversary} SEASONS`,plaza.x,plaza.y-67,8,colors[1],70);}
 for(const [i,sign] of [-1,1].entries()){const x=board.x+sign*(board.w/2+22);pennant(c,x,board.y-22,33,19,colors,home.abbr,t,i===0);}
 // Distinct combinations anchored to existing buildings, not to pedestrian lanes or turf.
 for(const [x,y,reverse] of [[gate.x-77,gate.y-35,true],[gate.x+77,gate.y-35,false],[concourse.x-65,concourse.y-34,true],[concourse.x+65,concourse.y-34,false]])pennant(c,x,y,25,15,colors,home.abbr,t,reverse);
 const anchors=hash%2?[plaza,concourse]:[plaza];
 // Theme-day bunting is additional to the permanent club flags.
 if(theme.colors){const y=plaza.y-63;line(c,plaza.x-61,y,plaza.x+61,y,theme.colors[2],1);for(let i=0;i<7;i++){const x=plaza.x-60+i*18;poly(c,[[x,y],[x+14,y],[x+7,y+10]],theme.colors[i%theme.colors.length]);}}
 if(theme.colors){
  // Short festive strings at the gate and concourse, above the existing signs.
  for(const a of [gate,concourse]){const y=a.y-47;line(c,a.x-44,y,a.x+44,y,theme.colors[2],1);for(let i=0;i<5;i++){const x=a.x-43+i*18;poly(c,[[x,y],[x+13,y],[x+6.5,y+8]],theme.colors[1+i%Math.max(1,theme.colors.length-1)]);}}
 }
 for(const a of anchors){const x=a.x,y=a.y-51;rect(c,x-33,y-8,66,13,'#172531',2);rect(c,x-31,y-6,62,9,palette.home.main,1);text(c,clubMark(home),x,y+1,7,contrastInk(palette.home.main),58);}
 // Rail-end banners use actual grandstand positions; skip the scoreboard, auxiliary boards and field.
 for(const [i,section] of layout.sections.entries()){
  if((i+hash)%3===0)continue;
  const p=layout.rail(section.start+(section.end-section.start)*.18,151);
  if(p.x<220||p.x>980||p.y<72||Math.abs(p.x-board.x)<board.w/2+35&&Math.abs(p.y-board.y)<76)continue;
  pennant(c,p.x,p.y-22,28,15,colors,home.abbr,t,i<2);
  if(theme.kind==='legacy'){const q=layout.rail(section.start+(section.end-section.start)*.72,151);if(q.x>=220&&q.x<=980&&q.y>=72&&!(Math.abs(q.x-board.x)<board.w/2+35&&Math.abs(q.y-board.y)<76))pennant(c,q.x,q.y-22,30,15,[theme.colors[0],theme.colors[2]],'LD',t,i<2);}
 }
 // Colored fascia and a permanent club wordmark. No replacement of championship banners.
 rect(c,gate.x-73,gate.y-12,146,3,palette.home.main,1);
 rect(c,gate.x-73,gate.y-9,146,2,palette.home.alt,1);
 if(theme.kind==='legacy'){
  // Fit the holiday banner to the gate facade, avoiding adjacent concourse signs.
  rect(c,gate.x-79,gate.y-12,158,24,'#512b83',3);rect(c,gate.x-77,gate.y-10,154,2,'#ffdf86',1);
  star(c,gate.x-69,gate.y-1,4,'#ffdf86');star(c,gate.x+69,gate.y-1,4,'#ffdf86');
  text(c,'HAPPY LEGACY DAY!',gate.x,gate.y+2,12,'#fff1d0',132);text(c,'BALLPARK ENTRANCE',gate.x,gate.y+10,7,'#ffdf86',142);
 }else if(theme.kind!=='club'&&theme.label){rect(c,gate.x-70,gate.y-29,140,14,theme.colors?.[0]||'#243441',2);text(c,theme.label.toUpperCase(),gate.x,gate.y-19,8,theme.colors?.[2]||'#fff',110);if(theme.kind==='pets'){paw(c,gate.x-61,gate.y-22,3,theme.colors[2]);paw(c,gate.x+61,gate.y-22,3,theme.colors[2]);}else if(theme.kind==='fireworks'){star(c,gate.x-61,gate.y-22,5,theme.colors[1]);star(c,gate.x+61,gate.y-22,5,theme.colors[3]);}}
}
export function drawAuxiliaryBoards(c,{scores=[],strikeouts=[],plan,game,clock=0,reduced=false,palette}){
 const theme=entertainmentTheme(plan,game),retro=theme.kind==='retro',bg=retro?'#201e15':theme.kind==='legacy'?'#281d40':'#192633',ink=retro?'#f3cf7a':'#fff1d6',trim=retro?'#9e8050':theme.kind==='legacy'?theme.colors[0]:palette.home.main;
 // Ground-level boards: the skyline ends at y=348. Keep both panels and feet below it.
 const x=8,y=350,w=140,h=60,foot=416;for(const px of [x+15,x+w-15]){rect(c,px-3,y+h,6,foot-y-h,'#354552',0);rect(c,px-7,foot-4,14,5,'#435461',1);}rect(c,x-2,y-2,w+4,h+4,'#0f1922',4);rect(c,x,y,w,h,bg);rect(c,x,y,w,17,trim,2);text(c,'AROUND THE LEAGUE',x+w/2-9,y+12,10,contrastInk(trim),w-34,retro);
 const pages=Math.max(1,Math.ceil(scores.length/3)),page=reduced?0:Math.floor(clock/8500)%pages;
 const visible=scores.slice(page*3,page*3+3);
 if(!visible.length)text(c,'AWAITING RESULTS',x+w/2,y+45,10,ink,w-10,retro);
 visible.forEach((s,i)=>{if(i%2===0)rect(c,x+3,y+19+i*13,w-6,12,'#ffffff0c',0);text(c,s,x+w/2,y+29+i*13,11,ink,w-12,retro);});
 if(pages>1)text(c,`${page+1}/${pages}`,x+w-16,y+12,7,contrastInk(trim),24,retro);
 const kw=w,kx=1200-x-kw,ky=y,kh=h;for(const px of [kx+15,kx+kw-15]){rect(c,px-3,ky+kh,6,foot-ky-kh,'#354552',0);rect(c,px-7,foot-4,14,5,'#435461',1);}rect(c,kx-2,ky-2,kw+4,kh+4,'#0f1922',4);rect(c,kx,ky,kw,kh,bg);rect(c,kx,ky,kw,17,trim,2);text(c,`HOME STRIKEOUTS  ${strikeouts.length}`,kx+kw/2,ky+12,10,contrastInk(trim),kw-8,retro);
 const cells=strikeoutCells(strikeouts),total=Math.max(27,cells.length),cols=Math.ceil(total/3),cw=(kw-10)/cols;
 for(let i=0;i<total;i++){const px=kx+5+(i%cols)*cw,py=ky+19+Math.floor(i/cols)*13;rect(c,px,py,Math.max(1,cw-2),11, cells[i]?((i+1)%3===0?palette.home.alt:palette.home.main):'#ffffff10',1);if(cells[i]){c.save();c.translate(px+(cw-2)/2,py+9);if(cells[i].backward)c.scale(-1,1);text(c,'K',0,0,Math.min(11,cw-2),contrastInk((i+1)%3===0?palette.home.alt:palette.home.main),cw-2,true);c.restore();}}
}
const glyphs={
 '0':['111','101','101','101','111'],'1':['010','110','010','010','111'],'2':['111','001','111','100','111'],'3':['111','001','111','001','111'],'4':['101','101','111','001','001'],'5':['111','100','111','001','111'],'6':['111','100','111','101','111'],'7':['111','001','010','010','010'],'8':['111','101','111','101','111'],'9':['111','101','111','001','111'],
 A:['010','101','111','101','101'],B:['110','101','110','101','110'],C:['111','100','100','100','111'],D:['110','101','101','101','110'],E:['111','100','110','100','111'],F:['111','100','110','100','100'],G:['111','100','101','101','111'],H:['101','101','111','101','101'],I:['111','010','010','010','111'],J:['001','001','001','101','111'],K:['101','101','110','101','101'],L:['100','100','100','100','111'],M:['101','111','111','101','101'],N:['101','111','111','111','101'],O:['111','101','101','101','111'],P:['111','101','111','100','100'],Q:['111','101','101','111','001'],R:['110','101','110','101','101'],S:['111','100','111','001','111'],T:['111','010','010','010','010'],U:['101','101','101','101','111'],V:['101','101','101','101','010'],W:['101','101','111','111','101'],X:['101','101','010','101','101'],Y:['101','101','010','010','010'],Z:['111','001','010','100','111'],'-':['000','000','111','000','000'],'!':['010','010','010','000','010'],'.':['000','000','000','000','010'],':':['000','010','000','010','000'],'/':['001','001','010','100','100'],' ':['000','000','000','000','000']};
export function pixelText(c,value,x,y,size,color,max=300){const s=String(value??'').toUpperCase().replace(/[^A-Z0-9 !.:/\-]/g,' ');const d=Math.min(size/5,max/Math.max(1,s.length*4-1));const left=x-(s.length*4-1)*d/2;for(let i=0;i<s.length;i++){const g=glyphs[s[i]]||glyphs[' '];for(let r=0;r<5;r++)for(let k=0;k<3;k++)if(g[r][k]==='1'){c.fillStyle=color;c.fillRect(left+(i*4+k)*d,y-size+r*d,Math.max(.5,d*.8),Math.max(.5,d*.8));}}}
function paw(c,x,y,r,ink){circle(c,x,y+r*.35,r,ink);for(let i=0;i<4;i++){const a=Math.PI+(i+.5)*Math.PI/4;circle(c,x+Math.cos(a)*r*1.5,y+Math.sin(a)*r*1.5,r*.43,ink);}}
function icon(c,kind,x,y,ink,accent,t){
 if(kind==='paw'){paw(c,x,y,10,ink);return;}
 if(kind==='bases'){for(const [i,dx,dy] of [[0,0,-15],[1,-13,-2],[2,13,-2]]){const glow=.72+.28*Math.sin(t/220+i*1.8);c.save();c.globalAlpha=glow;poly(c,[[x+dx,y+dy-7],[x+dx+7,y+dy],[x+dx,y+dy+7],[x+dx-7,y+dy]],ink);c.restore();}poly(c,[[x,y+9],[x+5,y+9],[x+5,y+14],[x,y+18],[x-5,y+14],[x-5,y+9]],accent);return;}
 if(kind==='count'){for(let i=0;i<3;i++)circle(c,x-11+i*11,y-6,4,'#a6e1ab');for(let i=0;i<2;i++)circle(c,x-5+i*11,y+7,4,'#ffd16f');return;}
 if(kind==='trophy'){poly(c,[[x-10,y-14],[x+10,y-14],[x+7,y+1],[x,y+6],[x-7,y+1]],'#f3cf79');for(const d of [-1,1]){c.beginPath();c.arc(x+d*9,y-7,7,d===1?-Math.PI/2:Math.PI/2,d===1?Math.PI/2:Math.PI*1.5);c.strokeStyle='#f7d988';c.lineWidth=2;c.stroke();}rect(c,x-2,y+5,4,8,'#f3cf79',1);rect(c,x-11,y+13,22,4,'#f3cf79',1);return;}
 if(kind==='bracket'){for(const d of [-1,1]){line(c,x+d*19,y-13,x+d*12,y-13,ink,2);line(c,x+d*19,y+10,x+d*12,y+10,ink,2);line(c,x+d*12,y-13,x+d*12,y+10,ink,2);line(c,x+d*12,y-1,x+d*5,y-1,ink,2);}circle(c,x,y-1,8,'#e8ba65');line(c,x-4,y-1,x-1,y+2,'#fff',2);line(c,x-1,y+2,x+4,y-4,'#fff',2);return;}
 if(kind==='farewell'){line(c,x-12,y-13,x-12,y+16,'#d4dde4',2);poly(c,[[x-11,y-12],[x+15,y-10],[x+8,y+2],[x-11,y]],'#9ca9b8');return;}
 if(kind==='pitch'){circle(c,x,y-10,5,ink);line(c,x,y-5,x,y+6,ink,4);line(c,x,y+6,x-8,y+15,ink,3);line(c,x,y+6,x+8,y+15,ink,3);const angle=t/400;line(c,x,y-2,x+Math.cos(angle)*13,y-2+Math.sin(angle)*12,accent,3);circle(c,x+Math.cos(angle)*15,y-2+Math.sin(angle)*14,2,'#fff');return;}
 if(kind==='shuffle'){for(let i=0;i<3;i++){const cx=x-13+i*13;const lift=t%6000>4500&&i===1?8:0;rect(c,cx-5,y-3-lift,10,8,accent,4);rect(c,cx-7,y+3-lift,14,3,ink,1);}if(t%6000>4500)circle(c,x,y+7,2,'#fff');return;}
 if(kind==='medical'){rect(c,x-4,y-15,8,30,ink,1);rect(c,x-15,y-4,30,8,ink,1);return;}
 if(kind==='rain'){circle(c,x-8,y-6,9,ink);circle(c,x+4,y-9,12,ink);rect(c,x-16,y-7,33,9,ink,4);for(let i=0;i<4;i++)line(c,x-11+i*8,y+6+(t/90%4),x-15+i*8,y+14+(t/90%4),'#80cffa',2);return;}
 if(kind==='K'){text(c,'K',x,y+16,43,ink,40);return;}
 if(kind==='clap'){for(const sign of [-1,1]){c.save();c.translate(x+sign*(6+4*Math.sin(t/140)),y);c.rotate(sign*.32);rect(c,-5,-3,10,16,ink,4);for(let i=0;i<4;i++)rect(c,-5+i*3,-13+(i%2)*2,2.6,15,ink,1);c.restore();}for(const sign of [-1,1])line(c,x+sign*18,y-14,x+sign*23,y-20,accent,2);return;}
 if(kind==='rally'){for(let i=0;i<5;i++){const h=8+22*(.5+.5*Math.sin(t/170+i));rect(c,x-17+i*8,y+14-h,5,h,i%2?accent:ink,1);}return;}
 if(kind==='flag'){line(c,x-12,y-15,x-12,y+17,ink,2);poly(c,[[x-11,y-14],[x+16,y-9+3*Math.sin(t/150)],[x+10,y+4],[x-11,y]],accent);return;}
 if(kind==='heart'){text(c,'♥',x,y+11,31,'#ffc3db',40);return;}
 if(kind==='ticket'){rect(c,x-18,y-11,36,22,ink,2);for(const k of [-1,1])circle(c,x+k*18,y,3,accent);text(c,'50/50',x,y+3,8,'#17212d',27,true);return;}
 if(kind==='gift'){rect(c,x-14,y-8,28,22,ink,2);rect(c,x-16,y-12,32,7,accent,2);rect(c,x-3,y-12,6,26,accent,0);return;}
 if(kind==='music'){text(c,'♪',x,y+13,39,ink,40);return;}
 if(kind==='trivia'){text(c,'?',x,y+15,42,ink,40);return;}
 if(kind==='food'){rect(c,x-9,y-11,18,26,accent,3);rect(c,x-12,y-14,24,5,ink,1);line(c,x+2,y-13,x+6,y-23,ink,2);return;}
 if(kind==='ball'){circle(c,x,y,14,ink);for(const s of [-1,1]){c.beginPath();c.arc(x+s*13,y,9,s===1?Math.PI*.6:-Math.PI*.4,s===1?Math.PI*1.4:Math.PI*.4);c.strokeStyle='#b94d46';c.lineWidth=1.5;c.stroke();}return;}
 star(c,x,y,16,ink,t/2400);
}
export function drawJumbotron(c,s){
 const {situational,atmosphere,board,home,away,game,plan,palette,clock=0,reduced,activeEvent,program,tradition,mosaic,anticipation,raffleBoard,raffle,raffleAge,raffleFinish,raffleStage,cameraFans=[],drawPerson,colorFor,archival,holidayTrivia,triviaBank,fireworksShow,culture={},sponsor,effects=true,beat=0,nextPitch,wallNow}=s;
 const theme=entertainmentTheme(plan,game),retro=theme.kind==='retro',arcade=theme.kind==='arcade',pixel=retro||arcade,paused=game.status==='Delay';
 const t=reduced?0:clock, x=board.x, y=board.y,w=board.w;
 let [dark,accent,ink]=theme.kind==='fireworks'?['#122a49',getTeamColorsByAbbr(home.abbr,game.homeLook?.mode||'primary',game.homeLook?.index||0).main,'#fff4df']:theme.colors||['#182a3b',getTeamColorsByAbbr(home.abbr,game.homeLook?.mode||'primary',game.homeLook?.index||0).main,'#fff4df'];
 const parade=effects?dogParade(plan,game,wallNow||Date.now(),clock):null;
 rect(c,x-w/2-5,y-38,w+10,86,retro?'#796341':theme.kind==='legacy'?'#b89a57':'#182232',5);rect(c,x-w/2+3,y-30,w-6,70,retro?'#171d13':theme.kind==='legacy'?'#241633':'#101722',3);
 const write=(v,a,b,size,color=ink,max=w-18)=>pixel?pixelText(c,v,a,b,size,color,max):text(c,v,a,b,size,color,max);
 c.save();c.beginPath();c.rect(x-w/2+6,y-27,w-12,64);c.clip();
 const batting=game.half==='Bottom'?'home':'away';
 const pressure=effects&&!program&&!activeEvent&&!tradition&&!mosaic&&!raffleBoard&&!paused&&game.status==='Live'&&(game.strikes===2&&batting==='away'||batting==='home'&&(game.bases?.second||game.bases?.third))&&clock%42000<9500;
 const final=game.status==='Final';
 const displayProgram=final?'':program||'';
 let title='',subtitle='',kind='ball';
 const scored=scoringPresentation(game,wallNow||Date.now());
 const result=atmosphere?.result||gameResultEmotion(game),stakes=atmosphere?.stakes||{},finalAge=game.ballparkFinalAt?Math.max(0,(wallNow||Date.now())-Number(game.ballparkFinalAt)):Infinity;
 if(final&&fireworksShow){const age=fireworksAge(game,wallNow||Date.now()),phase=fireworksPhase(game,wallNow||Date.now());title=phase==='COUNTDOWN'?`FIREWORKS IN ${Math.max(1,Math.ceil((15000-age)/1000))}s`:phase==='GRAND FINALE'?'GRAND FINALE!':phase==='APPLAUSE'?'WHAT A SHOW!':theme.kind==='legacy'?'LEGACY DAY FIREWORKS':'FIREWORKS NIGHT';subtitle=phase==='COUNTDOWN'?'STAY FOR THE SHOW':phase==='APPLAUSE'?'THANK YOU, FANS!':phase;kind='star';}
 else if(parade){title=parade.title;subtitle='LET’S HEAR IT FOR OUR FOUR-LEGGED FANS!';kind='paw';}
 else if(final){
 const summary=gameClockSummary(game),age=Math.max(0,(wallNow||Date.now())-Number(game.ballparkFinalAt||wallNow||Date.now()));
 const messages=[['FINAL',`${away.abbr} ${game.awayScore||0} - ${home.abbr} ${game.homeScore||0}`],['THANK YOU, FANS!',Number(game.homeScore)>Number(game.awayScore)?`${clubMark(home)} WIN!`:'THANKS FOR SUPPORTING '+clubMark(home)],...(summary?[['GAME TIME',`${summary.partial?'PARTIAL · ':''}${summary.duration} · END ${summary.finish}`]]:[]),['NEXT HOME GAME',nextPitch?`${nextPitch.sameDay?'TODAY':nextPitch.tomorrow?'TOMORROW':nextPitch.day} ${nextPitch.time||'TIME TBD'} VS ${nextPitch.opponent||'TBD'}${nextPitch.projected?'*':''}`:'SEE YOU AT THE NEXT HOME GAME!'],...(theme.kind==='legacy'?[['THANK YOU FOR CELEBRATING!', 'OUR LEGACY · ONE LEAGUE · ONE GAME']]:[]),['SAFE TRAVELS!', 'SEE YOU AT THE BALLPARK']];
 [title,subtitle]=messages[Math.floor(Math.max(0,age-(theme.kind==='legacy'&&age>=120000?120000:0))/8000)%messages.length];kind=title==='GAME TIME'?'ball':title==='NEXT HOME GAME'?'flag':'star';
 const special=effects&&(result?.title?result:stakes.recordFinal?{title:stakes.recordFinal.label,subtitle:stakes.recordFinal.detail,kind:'trophy',duration:22000}:null);if(special&&age<special.duration&&Math.floor(age/8000)%2===0){title=special.title;subtitle=special.subtitle;kind=special.kind;}
 }else if(paused){title=String(game.delayReason||'PLAY PAUSED').toUpperCase();subtitle=/injury/i.test(title)?'PLEASE BE PATIENT':/rain|weather/i.test(title)?'WAITING FOR PLAY TO RESUME':'PLAY TEMPORARILY SUSPENDED';kind=/injury/i.test(title)?'medical':/rain|weather/i.test(title)?'rain':/pitching change|mound visit/i.test(title)?'pitch':'ball';if(/pitching change/i.test(title))subtitle='NEW PITCHER · WARMING UP';else if(/replay/i.test(title)){title='UNDER REVIEW';subtitle='AWAITING THE CALL';}}
 else if(raffleBoard){title=`50/50 · ${raffle?.winning||''}`;subtitle=raffleStage(raffleAge,raffleFinish);kind='ticket';}
 else if(activeEvent&&!final){title=activeEvent.label||'GREAT PLAY!';subtitle=activeEvent.type==='homerun'?`${clubMark(home)} GO DEEP!`: /STRIKEOUT/.test(title)?'SIT HIM DOWN!':activeEvent.highlight?'THAT’S OUR TEAM!':`${home.abbr} BASEBALL`;kind=/STRIKEOUT/.test(title)?'K':/FOUL/.test(title)?'ball':/DOUBLE PLAY/.test(title)?'bases':'star';if(/DOUBLE PLAY/.test(title))subtitle='TURN TWO!';if(scored&&activeEvent.side==='home'&&activeEvent.type==='homerun'){({title,subtitle,kind}=scored);}}
 else if(anticipation&&!final){title=anticipation.label;subtitle='WATCH THE FLIGHT';kind='ball';}
 else if(!final&&(tradition||mosaic)){title=mosaic==='legacy'?'LEGACY DAY MOSAIC':mosaic?'CROWD CARD DISPLAY':tradition;subtitle=mosaic==='legacy'?'PURPLE & GOLD · ONE LEAGUE':`${clubMark(home)} · ALL TOGETHER NOW`;kind=/CLAP|STOMP|RATTLE/.test(title)?'clap':/FLAG|TOWEL|OUT|RIPPLE|CARD/.test(title)?'flag':'rally';}
 else if(displayProgram){title=displayProgram;kind=title==='HAPPY LEGACY DAY!'?'flag':/KISS/.test(title)?'heart':/CAM|SIGN|LUCKY/.test(title)?'star':/TRIVIA/.test(title)?'trivia':/FOOD/.test(title)?'food':/STRETCH|DANCE|MASCOT/.test(title)?'music':/ITEM|CHALLENGE|MESSAGE/.test(title)?'gift':'ball';
  if(/BASES LOADED|HOLD THE LINE/.test(title))kind='bases';else if(/ON YOUR FEET/.test(title))kind='rally';else if(/PITCHING CHANGE/.test(title))kind='pitch';else if(/CHAMPION|CLINCHED|HISTORY MADE/.test(title))kind='trophy';else if(/ADVANCING/.test(title))kind='bracket';else if(/SEASON ENDS/.test(title))kind='farewell';else if(/CAP SHUFFLE/.test(title))kind='shuffle';
  subtitle=title==='HAPPY LEGACY DAY!'?'ONE LEAGUE · PURPLE & GOLD':title==='LEGACY DAY TRIVIA'?(beat<12000?holidayTrivia?.question||'WHICH COLORS CELEBRATE LEGACY DAY?':holidayTrivia?.answer||'ANSWER: PURPLE & GOLD'):title==='LUCKY SEAT'?(cameraFans[0]?`${cameraFans[0].wing?(cameraFans[0].wing==='left'?'3B WING':'1B WING'):`SEC ${101+cameraFans[0].section}`} · ROW ${cameraFans[0].r+1} · SEAT ${cameraFans[0].c+1}`:'WAITING FOR A FAN'):title==='KISS CAM'?'SEND SOME LOVE!':title==='BALLPARK TRIVIA'?(beat<13000?'HOW MANY OUTS IN A FULL INNING?':'ANSWER: SIX OUTS!'):title==='FOOD OF THE DAY'?culture.food:title==='ITEM OF THE DAY'?culture.item:title==='FAN MESSAGE'?'FROM THE STANDS':title==='CAP SHUFFLE'?(t%6000>4500?'THERE IT IS!':'FOLLOW THE BASEBALL'):title==='ATTENDANCE TODAY'?`${Number(plan.attendance||0).toLocaleString('en-US')} PROJECTED ATTENDANCE`:title==='SEVENTH-INNING STRETCH'?'TAKE ME OUT TO THE BALL GAME':cameraFans.length?'LIVE FROM THE STANDS':sponsor?`PRESENTED BY ${sponsor}`:clubMark(home);
  if(['BALLPARK TRIVIA','NMLB TRIVIA','GUESS THE TEAM','HIGHER OR LOWER'].includes(displayProgram)){const question=triviaFor(triviaBank,plan,game,beat,displayProgram);title=displayProgram==='BALLPARK TRIVIA'?'NMLB TRIVIA':displayProgram;subtitle=beat%15000<10000?question.question:question.answer;kind='trivia';}
  if(displayProgram==='SOUVENIR CAM'&&!cameraFans.length){title='SOUVENIR SPOTLIGHT';subtitle='KEEP AN EYE ON THE FLYING BASEBALLS';}
  if(displayProgram==='COMMISSIONER CAM'){title=cameraFans.length?'COMMISSIONER NICKY':'NMLB FAN CAM';subtitle=cameraFans.length?'WELCOME TO THE BALLPARK!':'ENJOY THE GAME';}
  if(displayProgram==='JERSEY CAM')subtitle='SHOW OFF YOUR GAME DAY GEAR';
  if(displayProgram==='FLEX CAM')subtitle='SHOW YOUR BASEBALL MUSCLES!';
  if(displayProgram==='LOOK-ALIKE CAM')subtitle='DOUBLE TAKE!';
  if(displayProgram==='THEME ANNOUNCEMENT'){title=theme.label.toUpperCase();subtitle=theme.announcement;kind=theme.kind==='pets'?'paw':theme.kind==='food'?'food':theme.kind==='giveaway'?'gift':theme.kind==='music'?'music':'star';}
  if(displayProgram==='THEME TRIVIA'){title=theme.kind==='pets'?'BARK AT THE PARK TRIVIA':theme.kind==='fireworks'?'FIREWORKS TRIVIA':'THEME DAY TRIVIA';subtitle=themeQuestion(theme,game,beat);kind='trivia';}
  if(displayProgram==='FAN MESSAGE'){({title,subtitle}=fanBoardMessage(plan,game,fanMessageSlot(game,beat)));kind='heart';}
 }
 else if(effects&&scored){({title,subtitle,kind}=scored);}
 else if(effects&&situational){({title,subtitle,kind}=situational);if(stakes.race?.magic===1&&atmosphere?.standing&&game.half==='Top'&&Number(game.homeScore)>Number(game.awayScore)&&situational.key.endsWith(':stand')){title='ONE OUT AWAY';subtitle='CLINCH WATCH · EVERYBODY ON YOUR FEET!';}}
 else if(pressure){title=batting==='away'?'EVERYBODY CLAP!':'GET ON YOUR FEET!';subtitle=batting==='away'?'TWO STRIKES · MAKE SOME NOISE':'LET’S GO '+clubMark(home);kind=batting==='away'?'clap':'rally';}

 else if(effects&&archival&&game.status==='Live'&&clock%90000<8000){title='ON THIS DAY';subtitle=archival.replace(/^ON THIS DAY\s*[·-]\s*/i,'');kind='star';}
 if(!title&&effects&&game.status==='Live'&&clock%96000>=69000&&clock%96000<76000){const update=stakes.record||stakes.race||stakes.awayRecord;if(update){title=update===stakes.awayRecord?'AROUND THE LEAGUE · RECORD WATCH':update.label;subtitle=update===stakes.awayRecord?`${update.teamAbbr} · ${update.detail}`:update.detail;kind=update===stakes.race?'bracket':'trophy';}}
 if(!title&&effects&&game.status==='Live'&&clock%147000>=122000&&clock%147000<128000&&raffle?.prize>0){title='50/50 JACKPOT';subtitle=`$${Number(raffle.prize).toLocaleString('en-US')} · GOOD LUCK!`;kind='ticket';}
 if(!title&&effects&&game.status==='Live'&&clock%125000>=90000&&clock%125000<97000&&Number(plan.attendance)>0){title='TODAY AT THE BALLPARK';subtitle=`${Number(plan.attendance).toLocaleString('en-US')} PROJECTED ATTENDANCE`;kind='flag';}
 if(!title&&effects&&theme.kind==='legacy'&&(['Not Started','Warmup'].includes(game.status)&&clock%30000<7000||game.status==='Live'&&clock%135000>=95000&&clock%135000<102000)){title='HAPPY LEGACY DAY!';subtitle='ONE LEAGUE · PURPLE & GOLD';kind='flag';}
 if(effects&&!final&&!paused&&!activeEvent&&!raffleBoard&&!tradition&&!mosaic&&theme.kind!=='club'&&theme.kind!=='legacy'&&(['Warmup','Not Started'].includes(game.status)&&!parade&&clock%30000<8500&&['GATES OPEN','GATES CLOSED','BATTING PRACTICE'].includes(displayProgram)||!title&&game.status==='Live'&&clock%127000>=100000&&clock%127000<107000)){title=theme.label.toUpperCase();subtitle=theme.announcement;kind=theme.kind==='pets'?'paw':'star';}
 if(!title&&effects&&anniversaryForGame(plan,game)&&game.status==='Live'&&clock%150000>=110000&&clock%150000<116000){title=`${anniversaryForGame(plan,game)} SEASONS OF NMLB`;subtitle='EVERY GAME WRITES HISTORY';kind='star';}
 if(!title&&effects&&game.status==='Live'&&!/^(mid|end)\b/i.test(game.inningStatus||'')&&clock%110000>=48000&&clock%110000<55000){({title,subtitle}=fanBoardMessage(plan,game,50+Math.floor(clock/110000)));kind='heart';}
 const appearance=boardColors(game.appearanceConfig,home.abbr,final?'final':activeEvent||situational||pressure?'play':displayProgram||tradition||mosaic?'entertainment':theme.kind!=='club'&&title?'promotion':'scoreboard',game.homeLook,theme.id||theme.kind);dark=appearance.background||dark;accent=appearance.accent||accent;ink=appearance.text||ink;
 if(appearance.background)rect(c,x-w/2+6,y-27,w-12,64,dark,0);
 if(title){
  const left=x-w/2+7,top=y-26,bw=w-14,bh=62;
  const gradient=c.createLinearGradient(left,top,left+bw,top+bh);gradient.addColorStop(0,appearance.background|| (kind==='farewell'?'#222b35':paused?'#1c3248':retro?'#181e13':dark));gradient.addColorStop(1,appearance.background|| (kind==='farewell'?'#35404b':paused?'#38546a':retro?'#292c18':dark)); c.fillStyle=gradient;c.fillRect(left,top,bw,bh);
  if(!retro){rect(c,left,top,bw,3,accent,0);rect(c,left,top+bh-3,bw,3,accent,0);for(let i=0;i<7;i++){const p=(t/18+i*53)%(bw+50)-25;line(c,left+p,top,left+p-27,top+bh,'#ffffff14',5);}if(activeEvent?.fireworks||kind==='star'||kind==='heart'){for(let i=0;i<12;i++){const px=left+((i*53+t/25)%bw),py=top+5+((i*19+t/48)%50);star(c,px,py,2+i%3,i%2?ink:accent,t/450);}}}
  if(cameraFans.length&&displayProgram&&!activeEvent&&!paused&&!raffleBoard&&!tradition&&!mosaic){const n=cameraFans.length;for(let i=0;i<n;i++){const fan=cameraFans[i];c.save();c.translate(left+20+i*27,y+9);c.scale(1.8,1.8);drawPerson(c,fan,0,0,colorFor(fan),{arms:beat<1600?1:7+Math.sin(t/170+i)*3,sway:beat<1600?0:Math.sin(t/220+i)*2,phone:beat<1600&&displayProgram==='FAN CAM',shirtOverride:legacyShirt(plan,fan)});c.restore();}if(n===2&&displayProgram==='KISS CAM')text(c,'♥',left+34,y-15,14,'#ffc4db',22);const off=n===2?70:43;write(title,x+off/2,y-1,18,ink,bw-off-6);write(subtitle,x+off/2,y+20,10,ink,bw-off-6);}
  else {icon(c,kind,left+25,y+2,retro?ink:'#fff1cc',accent,t);write(title,x+23,y-1,activeEvent?21:17,appearance.text|| (retro?ink:'#fff9e9'),bw-60);write(subtitle||clubMark(home),x+23,y+20,10,appearance.text|| (retro?ink:'#fff7e3'),bw-60);}
 }else{
  if(!retro){rect(c,x-w/2+6,y-27,w-12,13,accent,1);text(c,theme.label||`${clubMark(home)} · ${plan.parkName||'BALLPARK'}`,x,y-17,9,contrastInk(accent),w-20);}
  else write(theme.label||'RETRO SCOREBOARD',x,y-15,8,ink,w-18);
  const scoreY=y+8;write(`${away.abbr} ${game.awayScore||0}   -   ${home.abbr} ${game.homeScore||0}`,x,scoreY,22,ink,w-22);
  write(`${final?'FINAL':game.inningStatus||`${game.half||'Top'} ${game.inning||1}`}  B ${game.balls||0}  S ${game.strikes||0}  O ${game.outs||0}`,x,y+29,11,ink,w-18);

 }
 if(pixel){for(let yy=y-26;yy<y+37;yy+=3)line(c,x-w/2+7,yy,x+w/2-7,yy,'#00000022',.6);}
 c.restore();
}
