'use strict';

const paths={
 palette:'M12 21a9 9 0 1 1 9-9q0 3-3 3h-3q-2 0-1 2t-2 4ZM7 11h.3M10 7.3h.3M15 8h.3',
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 moon:'M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z',
 system:'M4 4h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM9 21h6m-3-3v3',
 piano:'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM9 13v7m6-7v7M7.7 4v9h2.6V4m3.4 0v9h2.6V4',
 tune:'M4 14a8 8 0 1 1 16 0M12 6v2M5 10l1.5 1M19 10l-1.5 1M12 17l3-7M10 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',

 metronome:'M9 3h6l5 18H4L9 3Zm3 14 7-13m-3 3 3 2M6 17h12',
 sliders:'M3 7h6m4 0h8M3 17h10m4 0h4M11 4a3 3 0 1 0 .01 6A3 3 0 0 0 11 4M15 14a3 3 0 1 0 .01 6A3 3 0 0 0 15 14',
 drill:'M2.5 10v4M7 6v12M12 3v18M17 8v8M21.5 10v4',
 route:'M5 19H16a4 4 0 1 0 0-8H8a3 3 0 0 1 0-6h9M5 16a3 3 0 1 0 .01 6A3 3 0 0 0 5 16M18 2a3 3 0 1 0 .01 6A3 3 0 0 0 18 2',
 report:'M4 20V11h3v9zM10.5 20V4h3v16zM17 20V8h3v12z',
 next:'M9 5l7 7-7 7',back:'M15 5l-7 7 7 7',close:'M6 6l12 12M6 18 18 6',
 arrow:'M4 12h15m-6-6 6 6-6 6',again:'M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6',
 play:'M6.5 4.6Q6.5 3 8 3.9L20 11Q21.6 12 20 13L8 20.1Q6.5 21 6.5 19.4Z',
 stop:'M6 6h12v12H6z',check:'M4 12l5 5L20 6',
 listen:'M3 15v-3a9 9 0 1 1 18 0v3M3 14q0-2 2-2h2v8H5q-2 0-2-2zm18 0q0-2-2-2h-2v8h2q2 0 2-2z',
 info:'M12 2a10 10 0 1 0 .01 20A10 10 0 0 0 12 2M12 11v5M12 7h.01',
 bulb:'M9 18h6m-5 3h4M9 15C9 12 5 12 5 8A7 7 0 0 1 19 8C19 12 15 12 15 15Z',
 erase:'M9 5h12v14H9l-7-7zM12 9l6 6m0-6-6 6',
 book:'M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1zM12 5v15',
 calendar:'M4 5h16v15H4zM8 3v4m8-4v4M4 10h16m-11 5 2 2 4-4',
 i0:'M5 18V9m-3 3 3-3 3 3m11-6v9m-3-3 3 3 3-3M10 5h5M9 19h5',
 i1:'M3 19h5v-5h5V9h5V4h3M4 7l3-3 3 3M7 4v6',
 modalTune:'M3 18h4v-5h4V8h4M20 15V3l-5 1.5M20 15c0 4-6 5-6 2s6-4 6-2',
 i2:'M3 5h8M3 9h5m-5 4h3M20 4v11m0-11-9 2v11m0 0c0 4-6 5-6 2s6-4 6-2m9-2c0 4-6 5-6 2s6-4 6-2',
 i3:'M8 11V7a4 4 0 0 1 8 0v4a4 4 0 0 1-8 0ZM5 11a7 7 0 0 0 14 0m-7 7v4m-3 0h6',
 i4:'M3 5h18v14H3zM9 5v14m6-14v14M7.5 5h3v7h-3zm6 0h3v7h-3z',
 i5:'M4 6h14l-3-3m3 3-3 3m5 9H6l3-3m-3 3 3 3M7 12h10',
 i6:'M3 8l9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5',
 i7:'M3 14h4v6H3zM10 9h4v11h-4zM17 4h4v16h-4z',
 i8:'M4 19 20 5m-1 11a3 3 0 1 1-6 0 3 3 0 1 1 6 0M11 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 i9:'M3 16v-6h4v6zM11 16v-6h4v6zM19 16v-6h2v6zM4 6h16M4 20h16',
 i10:'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5ZM3 3v4M1 5h4',
 i11:'M2 12C6-3 9-3 12 12s7 15 10 0M2 17h.1M22 7h.1',
};
function ic(name,size=20){
 return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="${['stop','play'].includes(name)?'currentColor':'none'}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${name==='drill'?2.3:1.8}"><path d="${paths[name]}"/></svg>`;
}
function brand(){return '<svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true"><rect width="36" height="36" rx="11" fill="var(--action)"/><path d="M10 17v8M18 9v18M26 13v9" stroke="var(--logo-ink)" stroke-width="4.5" stroke-linecap="round"/></svg>'}
function keyboardArt(){
 const white=Array.from({length:12},(_,i)=>`<rect x="${i*16}" y="0" width="15.3" height="85" rx="2" fill="#99bfb1"/><rect x="${i*16}" y="-6" width="15.3" height="85" rx="2" fill="url(#ivory)"/>`).join('');
 const black=[1,2,4,5,6,8,9,11].map(n=>`<rect x="${16*n-4.8}" y="-6" width="9.6" height="52" rx="1.6" fill="#092a24"/><rect x="${16*n-4.8}" y="-7" width="9.6" height="49" rx="1.6" fill="#193f36"/>`).join('');
 const swirls=Array.from({length:6},(_,i)=>`<path d="M12 ${133+i*7}C57 ${130+i*6} 45 ${23+i*9} 126 ${13+i*7}S190 ${58+i*10} 245 ${24+i*9}" fill="none" stroke="#9dd5b9" stroke-opacity=".35" stroke-width=".8"/>`).join('');
 return `<svg class="heroArt" viewBox="0 0 211 204" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
 <defs><linearGradient id="ivory" x2=".3" y2="1"><stop stop-color="#cfdfcf"/><stop offset=".5" stop-color="#fffbed"/><stop offset="1" stop-color="#f7f3df"/></linearGradient><linearGradient id="orb" x2=".4" y2=".9"><stop stop-color="#e4f7a6"/><stop offset="1" stop-color="#a6db86"/></linearGradient></defs>
 <circle cx="147" cy="107" r="73" fill="url(#orb)"/>
 ${swirls}
 <g transform="translate(48 164) rotate(-32) skewX(-8)"><rect x="-5" y="-16" width="207" height="108" rx="5" fill="#0b342b"/>${white}${black}</g>
 <path d="M58 52Q58 65 70 65Q58 65 58 78Q58 65 46 65Q58 65 58 52M176 14Q176 22 183 22Q176 22 176 30Q176 22 169 22Q176 22 176 14" fill="#fff6cc"/>
 <circle cx="41" cy="94" r="2.4" fill="#d5ee9b"/><circle cx="93" cy="17" r="2" fill="#eefade"/>
 </svg>`;
}
