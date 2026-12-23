import {getAvailableLooks,getTeamColorsByAbbr,hasPostseasonPalette,TEAM_COLOR_BASE_MAP,TEAM_COLORS} from '../config/teamColors.js';
const hash=s=>{let h=2166136261;for(const ch of String(s))h=Math.imul(h^ch.charCodeAt(0),16777619);h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);return (h^(h>>>16))>>>0;};
const fraction=s=>hash(s)/4294967296;
const code=abbr=>TEAM_COLORS[abbr]?abbr:({OAK:'ATH',ARI:'AZ'}[abbr]||abbr);
const lookKey=l=>`${l.mode}:${Number(l.index)||0}`;
export function fanCollections(abbr,{includePost=false}={}){
 const a=code(abbr);
 return getAvailableLooks(a).filter(l=>l.mode!=='post'||(includePost&&hasPostseasonPalette(a))).map(l=>({...l,key:lookKey(l),palette:{...getTeamColorsByAbbr(a,l.mode,l.index),abbr}}));
}
export function makeFanWardrobe(abbr,selected={},postseason=false){
 const a=code(abbr),key=lookKey({mode:selected?.mode||'primary',index:selected?.index||0});
 const looks=fanCollections(abbr,{includePost:postseason||selected?.mode==='post'}),current=looks.find(l=>l.key===key)||looks[0];
 const base=TEAM_COLOR_BASE_MAP[a==='AZ'?'ARI':a==='ATH'?'OAK':a];
 const brand={...looks[0].palette,main:base?.primary||looks[0].palette.main,alt:base?.accent||looks[0].palette.alt};
 const city=looks.find(l=>l.mode==='cityConnect'&&l.key!==current.key),others=looks.filter(l=>l.key!==current.key&&l.key!==city?.key);
 const choices=[{...current,weight:46},{key:'brand',palette:brand,weight:14},...(city?[{...city,weight:26}]:[]),...others.map(l=>({...l,weight:14/others.length}))];
 return {choices,total:choices.reduce((n,l)=>n+l.weight,0)};
}
const outfits=new WeakMap();
export function fanOutfit(wardrobe,fan={}){
 if(!wardrobe||fan.side==='neutral')return null;
 const id=`${fan.side}:${fan.look??fan.i??0}`;let cache=outfits.get(wardrobe);if(!cache){cache=new Map();outfits.set(wardrobe,cache);}if(cache.has(id))return cache.get(id);let draw=fraction(id+':collection')*wardrobe.total;
 const chosen=wardrobe.choices.find(l=>(draw-=l.weight)<0)||wardrobe.choices.at(-1),p=chosen.palette;
 // Most supporters wear replica jerseys or team apparel; a minority mix in a neutral shirt.
 const colorRoll=fraction(id+':shirt'),shirt=colorRoll<.73?p.main:colorRoll<.95?p.alt:(fan.side==='away'?'#c9cace':'#e9e4da');
 const result={key:chosen.key,palette:p,shirt};cache.set(id,result);return result;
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
