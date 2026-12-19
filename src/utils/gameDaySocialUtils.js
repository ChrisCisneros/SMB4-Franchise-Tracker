import {buildLivingBallpark} from './livingBallpark';
export function getLeagueBrand(){return {name:"Nicky's Major League Baseball",abbr:'NMLB',handle:'@NMLB'};}
export function buildGameDaySocial(data={},teams=[],playoffPicture=[],now=Date.now()){return buildLivingBallpark(data,teams,playoffPicture,now);}
