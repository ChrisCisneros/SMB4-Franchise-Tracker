import React,{useMemo,useState} from 'react';
import {organizationalCandidates,finalizedOrganizationAwards} from '../utils/organizationalAwards';
import {sponsorCompany,storageKey} from '../utils/sponsorships';

export default function OrganizationalHonors({ctx}){
 const {data}=ctx,season=data.activeSeasonName;
 const result=useMemo(()=>organizationalCandidates(data,season),[data,season]);
 const official=finalizedOrganizationAwards(data,season);
 const [status,setStatus]=useState('');
 const brand=sponsorCompany(result.partner?.id);
 const nominees=[...result.rows,...(brand?[{id:season+':commercial',season,award:'Commercial Partner of the Year',winner:brand.name,
  teamAbbr:'NMLB',scope:'ORGANIZATIONAL',note:`${result.partner.reach.toLocaleString()} recorded admissions across contracted dates.`}]:[])];
 const rows=official.length?official:nominees;
 async function finalize(){
   if(!ctx.controlsUnlocked||!nominees.length||official.length)return;
   setStatus('Saving awards…');
   const patch={...data.leagueExtras,organizationalAwards:{...data.leagueExtras?.organizationalAwards,[storageKey(season)]:nominees}};
   const ok=await ctx.syncLeagueExtrasToFirebase(patch);
   if(ok)ctx.setData(prev=>({...prev,leagueExtras:{...prev.leagueExtras,organizationalAwards:patch.organizationalAwards}}));
   setStatus(ok?'Organizational awards finalized.':'Could not save awards. Try again.');
 }
 return <section className="bp73-panel">
   <h2>Organizational awards</h2>
   <p>{official.length?'Finalized for Awards Night.':'Season candidates from recorded results. The commissioner finalizes the winners for Awards Night.'}</p>
   {rows.map(row=><div className="bp73-record" key={row.id}><span>{row.award}</span><strong>{row.winner}</strong><small>{row.note}</small></div>)}
   {ctx.controlsUnlocked&&!official.length&&nominees.length>0&&<button type="button" disabled={status==='Saving awards…'} onClick={finalize}>Finalize organizational awards</button>}
   {status&&<p role="status">{status}</p>}
 </section>;
}
