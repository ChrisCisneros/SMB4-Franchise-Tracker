import React from 'react';
import {anniversaryNumber,anniversaryImage} from '../utils/seasonAnniversary';
import './AnniversaryEmblem.css';

export default function AnniversaryEmblem({seasonName,variant='header'}){
 const n=anniversaryNumber(seasonName);
 if(!n)return null;
 return <img className={`nmlb-anniversary-emblem nmlb-anniversary-${variant}`} src={anniversaryImage(seasonName)} width="160" height="172" alt={`NMLB ${n} seasons anniversary emblem`} title={`Celebrating ${n} seasons of NMLB baseball`} draggable={false}/>;
}
