import React,{useEffect,useRef,useState} from 'react';
import {ref,runTransaction} from 'firebase/database';
import {db} from '../firebase';
import {buildLivingBallpark} from '../utils/livingBallpark';
import {FAN_WIRE_PATH,mergeFanWire} from '../utils/sharedFanWire';
export default function FanWirePublisher({data,teams,playoffPicture,enabled}){
 const [clock,setClock]=useState(Date.now);const pending=useRef(false),last=useRef(''),retryAt=useRef(0);
 useEffect(()=>{if(!enabled)return;const timer=setInterval(()=>{if(!document.hidden)setClock(Date.now())},12000);return()=>clearInterval(timer)},[enabled]);
 useEffect(()=>{if(!enabled||document.hidden||pending.current||Date.now()<retryAt.current||!teams.length)return;
  const now=Date.now(),social=buildLivingBallpark(data,teams,playoffPicture,now);if(!social.streamKey||last.current===social.streamKey)return;
  pending.current=true;last.current=social.streamKey;
  runTransaction(ref(db,FAN_WIRE_PATH),root=>mergeFanWire(root,social,now),{applyLocally:false}).catch(()=>{retryAt.current=Date.now()+60000;last.current='';}).finally(()=>{pending.current=false;});
 },[data,teams,playoffPicture,clock,enabled]);
 return null;
}
