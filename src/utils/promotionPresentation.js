import {eventPalette} from './ballparkAppearance.js';
import {legacyPresentation,LEGACY_COLORS,isLegacyPromotion} from './legacyDay.js';
import {GAME_NIGHT_BANK} from './gameNightUtils.js';
const styles={
 fireworks:['#122a49','#55b9ed','#f7f5de','#f18b8c','#78d9b5'],pets:['#304b39','#b9d9a5','#fff0cf','#c59867'],retro:['#191f16','#d8ab58','#ffdf94'],arcade:['#211749','#79e5db','#f489cf'],neon:['#16313d','#79e5db','#f489cf'],champion:['#392c1b','#c29a4b','#ffe6a1'],tropical:['#155c69','#f7b86b','#f68c9f','#87cf9d'],opening:['#263c6a','#bc5257','#fff2d5'],rivalry:['#26323f','#df7753','#f8d4a0'],food:['#5c3824','#e6a75e','#ffe7b4'],family:['#24566e','#8fd0de','#ffe4a2'],community:['#27475c','#9ecbdf','#f5e1ac'],giveaway:['#243c55','#88b9df','#f5f0e0'],heritage:['#3d3430','#bc8b55','#f2dfb8'],appreciation:['#4b2b32','#e8a7a5','#fff0d6'],music:['#26394a','#f2946d','#a9e3ef'],city:['#1d484c','#91d3c5','#fff2da'],trivia:['#25375a','#88c3ef','#fff1b8'],pride:['#3d2c51','#f2da73','#fff3e0','#d75d70','#edaa51','#6ba784','#6d99d5','#a17ac8'],colorout:['#273448','#a2badc','#fff3dd']};
const catalog=new Map(GAME_NIGHT_BANK.map(p=>[p.id,p]));
const matchName=n=>String(n||'').toLowerCase().replace(/\b(day|night|twilight)\b/g,'').replace(/[^a-z0-9]/g,'');
export function promotionTheme(plan={},game={}){
 if(legacyPresentation(plan,game))return {kind:'legacy',id:'legacy',label:'LEGACY DAY',colors:eventPalette(game.appearanceConfig,'legacy',LEGACY_COLORS),announcement:'ONE LEAGUE · PURPLE & GOLD'};
 if(game.ceremonyMessage)return {kind:'champion',label:game.ceremonyMessage,colors:styles.champion,announcement:'HONORING OUR CHAMPIONS'};
 const p=game.promotion||{};const rawId=String(plan.promoId??p.id??p.promoId??'').toLowerCase();const name=String(plan.promoName??p.displayName??p.name??'');
 if(isLegacyPromotion({id:rawId,name})||!rawId&&!name)return {kind:'club',label:'',colors:null};
 const item=catalog.get(rawId)||GAME_NIGHT_BANK.find(v=>matchName(v.name)===matchName(name));const id=item?.id||rawId;
 const t=`${id} ${name}`.toLowerCase(),type=item?.type||plan.promoType||p.type;
 let kind=/firework/.test(t)?'fireworks':/bark|\bdog\b|\bpet\b/.test(t)?'pets':/pride/.test(t)?'pride':/color.out|purple/.test(t)?'colorout':/retro.scoreboard|throwback|scorecard|radio.night|retro.jersey|history.night|old.timers|broadcaster/.test(t)?'retro':/video.game/.test(t)?'arcade':/80s|90s|neon/.test(t)?'neon':/championship|champ.anniversary|ring.night|mini.trophy/.test(t)?'champion':/hawaiian|tropical/.test(t)?'tropical':/opening.day|all.star/.test(t)?'opening':/fan.appreciation|season.finale|season.ticket/.test(t)?'appreciation':/music/.test(t)?'music':/city.night|local.business|neighborhood/.test(t)?'city':/trivia/.test(t)?'trivia':type==='rivalry'||/rivalry|showdown|pennant.race|section.takeover/.test(t)?'rivalry':type==='food'||/food|bites/.test(t)?'food':type==='family'||/kids|family|mascot|fan.cam|photo.night/.test(t)?'family':type==='heritage'||/heritage|alumni|history/.test(t)?'heritage':type==='giveaway'||/giveaway|bobble|pennant|collector/.test(t)?'giveaway':'community';
 const announcement=kind==='fireworks'?'STAY AFTER THE FINAL OUT FOR FIREWORKS':kind==='pets'?'WELCOME, FOUR-LEGGED FANS!':item?.id==='mystery-giveaway'?'CHECK THE GATE FOR TODAY’S SURPRISE':item?.giveaway||p.giveaway||'ENJOY TODAY’S SPECIAL EVENT';
 return {kind,id,label:name||item?.name||id.replace(/-/g,' '),colors:eventPalette(game.appearanceConfig,id,styles[kind]),announcement};
}
const questions={
 pets:[['WHICH SENSE IS A DOG BEST KNOWN FOR?','ANSWER: SMELL'],['WHAT IS A YOUNG DOG CALLED?','ANSWER: A PUPPY'],['HOW MANY PAWS DOES A DOG HAVE?','ANSWER: FOUR']],
 fireworks:[['WHAT METAL GIVES FIREWORKS A RED COLOR?','ANSWER: STRONTIUM'],['WHICH METAL CAN MAKE GREEN FIREWORKS?','ANSWER: BARIUM']],
 food:[['WHAT IS A CLASSIC BALLPARK SNACK?','ANSWER: PEANUTS & CRACKER JACK'],['WHAT IS A HOT DOG SERVED IN?','ANSWER: A BUN']],
 retro:[['HOW MANY OUTS IN A FULL INNING?','ANSWER: SIX'],['WHAT LETTER MARKS A STRIKEOUT?','ANSWER: K']],
 heritage:[['HOW MANY TEAMS PLAY IN THE NMLB?','ANSWER: 30'],['WHERE DO NMLB DIAMONDS LIVE FOREVER?','ANSWER: DIAMOND FALLS']],
 champion:[['HOW MANY GAMES IN A BEST-OF-SEVEN SERIES ARE NEEDED TO WIN?','ANSWER: FOUR'],['WHAT IS THE HOME OF NMLB HISTORY?','ANSWER: DIAMOND FALLS']],
 family:[['HOW MANY BASES ARE ON A DIAMOND?','ANSWER: FOUR'],['HOW MANY STRIKES MAKE A STRIKEOUT?','ANSWER: THREE']],
 giveaway:[['WHAT DO FANS HOLD UP TO WAVE FOR THEIR TEAM?','ANSWER: PENNANTS'],['HOW MANY PLAYERS DEFEND THE FIELD?','ANSWER: NINE']],
 rivalry:[['HOW MANY RUNS DOES A GRAND SLAM SCORE?','ANSWER: FOUR'],['HOW MANY OUTS END A HALF INNING?','ANSWER: THREE']],
 music:[['WHICH INNING IS THE TRADITIONAL STRETCH?','ANSWER: SEVENTH'],['WHAT SONG IS ASSOCIATED WITH THE STRETCH?','ANSWER: TAKE ME OUT TO THE BALL GAME']],
 arcade:[['HOW MANY BASES DOES A HOME RUN COVER?','ANSWER: FOUR']],neon:[['HOW MANY STRIKES MAKE A STRIKEOUT?','ANSWER: THREE']],tropical:[['WHICH OCEAN SURROUNDS HAWAII?','ANSWER: PACIFIC']],opening:[['HOW MANY INNINGS IN A REGULATION GAME?','ANSWER: NINE']],city:[['HOW MANY FRANCHISES ARE IN THE NMLB?','ANSWER: 30']],community:[['WHAT DAY CELEBRATES ONE LEAGUE?','ANSWER: LEGACY DAY']],appreciation:[['WHAT ARE NMLB HALL OF GLORY INDUCTEES CALLED?','ANSWER: DIAMONDS']],trivia:[['WHERE IS THE HALL OF GLORY?','ANSWER: DIAMOND FALLS']]};
export function themedBreak(plan,game,elapsed){const theme=promotionTheme(plan,game);if(['club','legacy'].includes(theme.kind))return null;const phase=String(game.inningStatus||'');if(/^end\s+(1|4)$/i.test(phase))return elapsed<11000?'THEME ANNOUNCEMENT':'';if(/^mid\s+(3|6)$/i.test(phase))return elapsed<15000?'THEME TRIVIA':elapsed<30000?'NMLB TRIVIA':'';return null;}
export function themeQuestion(theme,game,beat){const list=questions[theme.kind]||questions.family;const i=Math.max(0,Math.floor((Number(game.inning)||1)/3)-1);return list[i%list.length][beat%15000<10000?0:1];}
export function dogParade(plan,game,now,clock=0){if(promotionTheme(plan,game).kind!=='pets'||game.gameType==='playoff')return null;const pre=['Warmup','Not Started'].includes(game.status);const age=pre?(game.ballparkGatesAt?now-Number(game.ballparkGatesAt)-65000:clock):game.status==='Final'&&game.ballparkFinalAt?now-Number(game.ballparkFinalAt)-48000:-1;return age>=0&&age<48000?{age,pre,title:pre?'PREGAME DOG PARADE':'POSTGAME DOG PARADE'}:null;}
export function dogSeat(seat){return !seat.commissioner&&seat.look%13===0;}
export function dogParadePosition(age,i){const points=[[50,88],[67,70],[50,52],[33,70],[50,88]];const t=(age-i*1400)/31000;if(t<0||t>1)return null;const f=t*4,k=Math.min(3,Math.floor(f)),u=f-k,a=points[k],b=points[k+1];return {x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u,dir:b[0]>=a[0]?1:-1,alpha:Math.min(1,t*22,(1-t)*22)};}

export function dogPostgameHold(plan,game,now=Date.now()){const age=now-Number(game.ballparkFinalAt);return game.status==='Final'&&Number(game.ballparkFinalAt)>0&&age>=0&&age<96000&&promotionTheme(plan,game).kind==='pets';}
