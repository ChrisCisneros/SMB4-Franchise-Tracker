import React,{useMemo} from 'react';
import {chronicleCirculation} from '../utils/chronicleCirculation';

const number=value=>value.toLocaleString();
export default function ChronicleCirculation({data,teams,season,runs}){
 const report=useMemo(()=>chronicleCirculation(data,teams,season,runs),[data,teams,season,runs]);
 return <section className="bp73-panel"><h2>Chronicle circulation</h2>
 <p>Simulated readership and advertising estimates use recorded games and published offseason stories.</p>
 <div className="bp73-stats">
   <div className="bp73-stat"><small>Published stories</small><strong>{number(report.articles.length)}</strong></div>
   <div className="bp73-stat"><small>Estimated readership</small><strong>{number(report.readers)}</strong></div>
   <div className="bp73-stat"><small>Estimated subscriber growth</small><strong>{number(report.subscriptions)}</strong></div>
   <div className="bp73-stat"><small>Estimated ad income</small><strong>${number(report.advertising)}</strong></div>
 </div>
 <details><summary>Daily editions</summary>{report.editions.map(row=><div className="bp73-record" key={row.date}><span>{row.date}</span><strong>{number(row.readers)} reads</strong><small>{row.articles} stories</small></div>)}</details>
 <details><summary>Most-read stories</summary>{report.articles.slice(0,15).map(row=><div className="bp73-record" key={row.id}><span>{row.title}</span><strong>{number(row.readers)}</strong><small>{row.date}</small></div>)}</details>
 <details><summary>Coverage by market</summary>{report.markets.map(row=><div className="bp73-record" key={row.club}><span>{row.club}</span><strong>{number(row.readers)} reads</strong><small>{row.articles} stories</small></div>)}</details>
 </section>;
}
