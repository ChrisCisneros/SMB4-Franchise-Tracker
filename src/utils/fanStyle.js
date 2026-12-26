import {wardrobeSettings,fanColors} from './ballparkAppearance.js';
import {getAvailableLooks,getTeamColorsByAbbr,hasPostseasonPalette,TEAM_COLOR_BASE_MAP,TEAM_COLORS} from '../config/teamColors.js';
const hash=s=>{let h=2166136261;for(const ch of String(s))h=Math.imul(h^ch.charCodeAt(0),16777619);h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);return (h^(h>>>16))>>>0;};
const fraction=s=>hash(s)/4294967296;
const code=abbr=>TEAM_COLORS[abbr]?abbr:({OAK:'ATH',ARI:'AZ'}[abbr]||abbr);
const lookKey=l=>`${l.mode}:${Number(l.index)||0}`;
export function fanCollections(abbr,{includePost=false}={}){
 const a=code(abbr);
 return getAvailableLooks(a).filter(l=>l.mode!=='post'||(includePost&&hasPostseasonPalette(a))).map(l=>({...l,key:lookKey(l),palette:{...getTeamColorsByAbbr(a,l.mode,l.index),abbr}}));
}
export function makeFanWardrobe(abbr,selected={},postseason=false,products=[],gameKey='',config={}){
 const weights=wardrobeSettings(config,abbr);const a=code(abbr),key=lookKey({mode:selected?.mode||'primary',index:selected?.index||0});
 const looks=fanCollections(abbr,{includePost:postseason||selected?.mode==='post'}),current=looks.find(l=>l.key===key)||looks[0];
 const base=TEAM_COLOR_BASE_MAP[a==='AZ'?'ARI':a==='ATH'?'OAK':a];
 const brand={...looks[0].palette,main:base?.primary||looks[0].palette.main,alt:base?.accent||looks[0].palette.alt};
 const city=looks.find(l=>l.mode==='cityConnect'&&l.key!==current.key),others=looks.filter(l=>l.key!==current.key&&l.key!==city?.key);
 const choices=[{...current,weight:weights.current},{key:'brand',palette:brand,weight:weights.brand},...(city?[{...city,weight:weights.city}]:[]),...others.map(l=>({...l,weight:weights.other/others.length}))];
 if(!choices.some(c=>c.weight>0))choices[0].weight=1;for(const c of choices)c.palette=fanColors(config,abbr,c.key,c.palette);return {choices,weights,total:choices.reduce((n,l)=>n+l.weight,0),abbr,gameKey,config,products:products.filter(p=>p.team?.abbr===abbr||p.team?.abbr==='NMLB')};
}
const outfits=new WeakMap(),wardrobePools=new WeakMap();
const leaguePalette={main:'#572b8e',alt:'#e3c677',text:'#fff',abbr:'NMLB'};
const pick=(a,k)=>a[hash(k)%a.length];
export const commissionerPalette={main:'#743bb0',alt:'#f1d077',text:'#fff',abbr:'NMLB'};
export function fanIdentityKey(fan={},abbr='NMLB'){
 if(fan.commissioner)return 'commissioner-nicky';
 return fan.regular?`${abbr}:regular:${fan.fanIndex}`:`${fan.side}:${fan.look??fan.i??0}`;
}
const appearanceCache=new Map();
export function fanAppearance(fan={},abbr='NMLB'){
 const k=fanIdentityKey(fan,abbr);if(appearanceCache.has(k))return appearanceCache.get(k);const child=!fan.commissioner&&!fan.regular&&fraction(k+':age')<.105;
 const result={child,height:child?.69+fraction(k+':height')*.13:.85+fraction(k+':height')*.30,build:child?.82:.83+fraction(k+':build')*.34,skin:pick(['#e8be98','#a77555','#ebd0b7','#78503b','#c9936e','#694b3d','#b98868','#f0c5a3'],k+':skin'),hair:pick(['#302520','#6d4a35','#b78b58','#241e20','#a9a4a0','#52372b'],k+':hair'),hairStyle:hash(k+':hair-style')%5,pants:pick(['#364254','#737c83','#aa987e','#34333b','#506985','#55505b'],k+':pants'),glasses:fraction(k+':glasses')<.16};if(appearanceCache.size>=6000)appearanceCache.clear();appearanceCache.set(k,result);return result;
}
export function commissionerSeat(seats,plan={}){
 const candidates=seats.filter(s=>!s.wing&&s.side==='neutral');const pool=candidates.length?candidates:seats.filter(s=>!s.wing);if(!pool.length)return null;
 return [...pool].sort((a,b)=>a.rank-b.rank||a.i-b.i)[0];
}
export function leagueWardrobe(products=[],gameKey='',config={}){
 return {choices:[{key:'league',palette:leaguePalette,weight:35},{key:'casual',palette:{main:'#87959f',alt:'#e1d6bd',text:'#1d2530',abbr:'NMLB'},weight:65}],total:100,weights:wardrobeSettings(config,'NMLB'),abbr:'NMLB',gameKey,products:products.filter(p=>p.team?.abbr==='NMLB')};
}
const wearable=p=>['TEE','JERSEY','HOODIE','JACKET','CAP'].includes(p.type)&&p.id!=='league-jacket';
const labelFor=p=>p.collection==='DIAMOND FALLS'?'DF':p.scope==='championship'?'CHAMP':p.collection==='ANNIVERSARY COLLECTION'?'NMLB '+String(p.edition||'').replace(/[^0-9]/g,''):p.collection==='LEGACY DAY'?'LEGACY':p.team?.abbr||'NMLB';
export function purchasedOutfit(wardrobe,fan){return fanOutfit(wardrobe,{...fan,newPurchase:true});}

export function fanOutfit(wardrobe,fan={}){
 if(fan.commissioner)return {key:'commissioner',palette:commissionerPalette,shirt:commissionerPalette.main,hat:commissionerPalette.main,kind:'JACKET',label:'NMLB',commissioner:true};
 if(!wardrobe)return null;
 const identity=fanIdentityKey(fan,wardrobe.abbr),id=`${identity}:${wardrobe.gameKey}:${fan.newPurchase?'new':'old'}`;let cache=outfits.get(wardrobe);if(!cache){cache=new Map();outfits.set(wardrobe,cache);}if(cache.has(id))return cache.get(id);let draw=fraction(id+':collection')*wardrobe.total;
 const chosen=wardrobe.choices.find(l=>(draw-=l.weight)<0)||wardrobe.choices.at(-1),p=chosen.palette;
 // Most supporters wear replica jerseys or team apparel; a minority mix in a neutral shirt.
 const colorRoll=fraction(id+':shirt'),shirt=colorRoll<.73?p.main:colorRoll<.95?p.alt:(fan.side==='away'?'#c9cace':'#e9e4da');
 const merchandise=wardrobe.products||[];
 let pools=wardrobePools.get(wardrobe);if(!pools){pools={special:merchandise.filter(x=>wearable(x)&&x.type!=='CAP'&&(x.team?.abbr==='NMLB'||x.scope==='championship'||x.scope==='meme'||x.scope==='postseason')),regular:merchandise.filter(x=>wearable(x)&&x.type!=='CAP'&&x.team?.abbr===wardrobe.abbr&&x.scope==='team'),cap:merchandise.filter(x=>wearable(x)&&x.type==='CAP'&&(x.team?.abbr===wardrobe.abbr||x.team?.abbr==='NMLB'))};wardrobePools.set(wardrobe,pools);}const {special,regular}=pools;
 const selectSpecial=(fan.side==='neutral'?wardrobe.weights?.neutralSpecial??64:wardrobe.weights?.special??24)/100;
 let product=null;
 if(special.length&&fraction(id+':special')<selectSpecial)product=pick(special,id+':special-pick');
 else if(fan.newPurchase&&regular.length){const match=regular.filter(x=>x.lookMode===chosen.mode);product=pick(match.length?match:regular,id+':shop');}
 const styleRoll=fraction(id+':style');const kind=product?.type||(styleRoll<.46?'JERSEY':styleRoll<.70?'TEE':styleRoll<.84?'HOODIE':styleRoll<.93?'JACKET':'TANK');
 let productPalette=product?.palette||(product?.team?.abbr==='NMLB'?leaguePalette:product?{...getTeamColorsByAbbr(code(product.team?.abbr||wardrobe.abbr)),abbr:product.team?.abbr||wardrobe.abbr}:p);
 if(product?.team?.abbr===wardrobe.abbr&&product.scope==='team')productPalette=fanColors(wardrobe.config,wardrobe.abbr,product.lookMode?`${product.lookMode}:${product.lookIndex||0}`:chosen.key,productPalette);
 const capPool=pools.cap;
 const cap=capPool.length&&fraction(id+':cap-merch')<.20?pick(capPool,id+':cap'):null;
 if(fan.newPurchase&&capPool.length&&fraction(id+':buy-cap')<.49){const old=fanOutfit(wardrobe,{...fan,newPurchase:false}),newCap=pick(capPool,id+':buy-cap-product');const result={...old,hat:newCap.palette?.main||getTeamColorsByAbbr(code(newCap.team?.abbr||wardrobe.abbr)).main,capName:newCap.name};cache.set(id,result);return result;}
 const result={key:product?.id||chosen.key,palette:productPalette,shirt:product?productPalette.main:shirt,kind,label:product?labelFor(product):wardrobe.abbr,hat:fraction(id+':hat')<(wardrobe.weights?.cap??66)/100?(cap?.palette?.main||(cap?getTeamColorsByAbbr(code(cap.team?.abbr||wardrobe.abbr)).main:productPalette.main)):null,productName:product?.name||null};cache.set(id,result);return result;
}
const messages=[
 ['HAPPY BIRTHDAY!','MAKE A WISH AT THE BALLPARK!'],['HAPPY ANNIVERSARY!','HERE’S TO MANY MORE INNINGS TOGETHER'],['FIRST GAME!','WELCOME TO THE BASEBALL FAMILY'],['HI MOM, HI DAD!','LOVE FROM THE GRANDSTAND'],['BIRTHDAY AT THE BALLPARK','CAKE CAN WAIT UNTIL THE FINAL OUT'],['A FAMILY TRADITION','THREE GENERATIONS, ONE LOVE OF BASEBALL'],['WELCOME, TRAVELING FANS!','THANKS FOR MAKING THE TRIP'],['HAPPY RETIREMENT!','MORE TIME FOR BASEBALL'],['CONGRATULATIONS, GRADUATES!','YOUR NEXT CHAPTER STARTS HERE'],['DATE NIGHT AT THE BALLPARK','LOVE AND EXTRA INNINGS'],['BEST FRIENDS, BEST SEATS','BASEBALL IS BETTER TOGETHER'],['A GAME TO REMEMBER','HERE’S TO MAKING NEW MEMORIES'],['HAPPY BIRTHDAY, SUPERFAN!','TODAY THE CHEERS ARE FOR YOU'],['WELCOME BACK!','THE BALLPARK MISSED YOU'],['A LITTLE LEAGUE SHOUTOUT','KEEP DREAMING BIG!'],['THANK YOU, FANS!','YOU MAKE THIS BALLPARK HOME'],['WEDDING BELLS!','CONGRATULATIONS TO THE HAPPY COUPLE'],['FAN MAIL FROM THE STANDS','WISH YOU WERE HERE!'],['BASEBALL BUDDIES','FROM THE FIRST PITCH TO THE LAST OUT'],['HAPPY GAME DAY!','A PERFECT DAY TO MAKE MEMORIES']
];
export function fanBoardMessage(plan={},game={},slot=0){
 const offset=hash(`${plan.key||''}:${game.id||''}:fan-messages`)%messages.length;
 // A stride coprime to pool length prevents repeated messages within a rotation.
 const i=(offset+Math.max(0,Math.floor(Number(slot)||0))*7)%messages.length;
 return {title:messages[i][0],subtitle:messages[i][1]};
}
export function fanMessageSlot(game={},beat=0){
 const inning=Math.max(1,Number(game.inning)||1),end=/^end/i.test(game.inningStatus||'');
 return (inning*2+(end?1:0))*2+(beat>=12000?1:0);
}
