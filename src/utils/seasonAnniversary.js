// Anniversary branding follows the selected season, never the wall clock.
export function anniversaryNumber(seasonName){
 const match=String(seasonName??'').trim().match(/^season\s+(\d+)(?=$|\s|-)/i);
 const n=match?Number(match[1]):0;
 return Number.isSafeInteger(n)&&n>=5&&n%5===0?n:0;
}
export function anniversaryArtwork(n){
 if(!Number.isSafeInteger(n)||n<5||n%5!==0)return '';
 const [base,mid,metal,light]=n===10?['#182345','#334e78','#c3d7ea','#f3f8ff']:n===25?['#311923','#6e3547','#eac1a6','#fff0d8']:['#24163f','#59398a','#e2b95f','#fff0be'];
 const stars=Array.from({length:n===5?5:3},(_,i)=>{
  const count=n===5?5:3,x=80+(i-(count-1)/2)*13;
  return `<path d="M${x} 21 l1.7 4.4 4.8 .2 -3.7 3 1.2 4.5 -4 -2.6 -4 2.6 1.2 -4.5 -3.7 -3 4.8 -.2Z" fill="${metal}"/>`;
 }).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 172" role="img" aria-label="NMLB ${n} seasons anniversary emblem">
 <defs><linearGradient id="shield" x2="1" y2="1"><stop stop-color="${mid}"/><stop offset="1" stop-color="${base}"/></linearGradient><linearGradient id="gold" x2="0" y2="1"><stop stop-color="${light}"/><stop offset=".5" stop-color="${metal}"/><stop offset="1" stop-color="${light}"/></linearGradient></defs>
 <path d="M80 3 145 27 145 103 Q145 131 80 168 Q15 131 15 103 L15 27Z" fill="${base}" stroke="${metal}" stroke-width="3"/>
 <path d="M80 10 138 32 138 102 Q138 125 80 159 Q22 125 22 102 L22 32Z" fill="url(#shield)" stroke="${metal}" stroke-width="1"/>
 ${stars}
 <text x="80" y="49" text-anchor="middle" font-family="Arial,sans-serif" font-size="16" font-weight="900" letter-spacing="3" fill="${light}">NMLB</text>
 <path d="M80 52 127 91 80 132 33 91Z" fill="none" stroke="${metal}" stroke-width="1.3" opacity=".48"/>
 <path d="M40 69 Q23 89 40 112 M120 69 Q137 89 120 112" fill="none" stroke="${metal}" stroke-width="1.6"/>
 <g fill="${metal}"><path d="M32 81 q-11 -4 -10 -12 q11 3 10 12 M30 92 q-11 -1 -13 -9 q11 0 13 9 M34 103 q-11 3 -15 -5 q10 -3 15 5 M40 112 q-10 6 -16 0 q9 -6 16 0"/><path d="M128 81 q11 -4 10 -12 q-11 3 -10 12 M130 92 q11 -1 13 -9 q-11 0 -13 9 M126 103 q11 3 15 -5 q-10 -3 -15 5 M120 112 q10 6 16 0 q-9 -6 -16 0"/></g>
 <text x="80" y="110" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="${n>=100?44:n>=10?58:76}" fill="url(#gold)">${n}</text>
 <path d="M8 119 H152 L145 130 152 141 H8 L15 130Z" fill="${metal}" stroke="${base}" stroke-width="1.6"/>
 <text x="80" y="133" text-anchor="middle" font-family="Arial,sans-serif" font-size="11" font-weight="900" letter-spacing="2" fill="${base}">SEASONS</text>
 <text x="80" y="151" text-anchor="middle" font-family="Arial,sans-serif" font-size="6.8" font-weight="bold" letter-spacing=".7" fill="${light}">MAKING HISTORY</text>
 </svg>`;
}
export function anniversaryImage(seasonName){
 const n=anniversaryNumber(seasonName);
 return n?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(anniversaryArtwork(n)):'';
}
