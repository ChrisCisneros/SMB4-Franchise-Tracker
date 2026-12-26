import {getAvailableLooks} from '../config/teamColors.js';
const hex=v=>/^#[0-9a-f]{6}$/i.test(v||'');
export const wardrobeDefaults={current:46,city:26,brand:14,other:14,special:24,neutralSpecial:64,cap:66};
export const appearanceFields=['background','text','accent'];
export const boardModes=['all','scoreboard','play','entertainment','final','promotion'];
export function wardrobeSettings(config={},abbr){const raw={...wardrobeDefaults,...config.wardrobe,...config.teams?.[abbr]?.wardrobe};return Object.fromEntries(Object.entries(wardrobeDefaults).map(([k,v])=>[k,Number.isFinite(Number(raw[k]))?Math.max(0,Math.min(100,Number(raw[k]))):v]));}
export function boardColors(config={},abbr,mode,look,event){const key=look?`${look.mode||'primary'}:${look.index||0}`:'';const layers=[config.boards?.all,config.boards?.[mode],config.teams?.[abbr]?.boards?.all,config.teams?.[abbr]?.boards?.[mode],config.teams?.[abbr]?.looks?.[key]?.all,config.teams?.[abbr]?.looks?.[key]?.[mode],event&&config.events?.[event]?.board];return Object.assign({},...layers.filter(Boolean).map(p=>Object.fromEntries(appearanceFields.filter(k=>hex(p[k])).map(k=>[k,p[k]]))));}
export function eventPalette(config={},id,colors){const override=config.events?.[id]?.colors;if(!colors||!Array.isArray(override))return colors;return colors.map((c,i)=>hex(override[i])?override[i]:c);}
export function scheduledLook(config={},abbr,slot,isHome,game={}){if(!Number.isInteger(slot)||slot<0||slot>=56||game.gameType==='playoff'||slot===12)return null;const rule=config.teams?.[abbr]?.uniformDays?.[slot%7];if(!rule||rule.homeOnly&&!isHome)return null;const look=getAvailableLooks(abbr).find(l=>l.mode===rule.mode&&l.index===Number(rule.index)&&!['primary','post'].includes(l.mode));return look?{mode:look.mode,index:look.index}:null;}
export function cameraView(zoom=1,x=.5,y=.5){const z=Math.max(1,Math.min(4,Number(zoom)||1)),edge=.5/z;return {zoom:z,x:Math.max(edge,Math.min(1-edge,Number.isFinite(Number(x))?Number(x):.5)),y:Math.max(edge,Math.min(1-edge,Number.isFinite(Number(y))?Number(y):.5))};}
export function cameraPoint(view,x,y,width,height){return {x:(view.x+(x-.5)/view.zoom)*width,y:(view.y+(y-.5)/view.zoom)*height};}

export function fanColors(config={},abbr,look,palette={}){const layers=[config.fanColors?.all,config.fanColors?.[look],config.teams?.[abbr]?.fanColors?.all,config.teams?.[abbr]?.fanColors?.[look]];return {...palette,...Object.assign({},...layers.filter(Boolean).map(p=>Object.fromEntries(['main','alt'].filter(k=>hex(p[k])).map(k=>[k,p[k]]))))};}
