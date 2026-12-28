const paths={
 devices:'M5 4h14v11H5zM9 19h6M12 15v4M8 10h2l2-3 2 5 1-2h2',
 home:'M2 11 12 3l10 8M5 9v12h5v-7h4v7h5V9',
 stack:'M3 5h18M3 12h18M3 19h18',
 deck:'M3 3h7v8H3zM14 3h7v5h-7zM3 15h7v6H3zM14 12h7v9h-7z',
 detail:'M3 4h18v6H3zM3 14h18v6H3z',
 info:'M12 21a9 9 0 1 1 0-18 9 9 0 1 1 0 18M12 11v5M12 8v.2',
 aperture:'M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20M14 8.5l6 10M10 8.5h11.4M8 12l5.8-9.8M10 15.5 4 5.6M14 15.5H2.6M16 12l-5.8 9.8',
 plus:'M12 5v14M5 12h14',minus:'M5 12h14',down:'M6 9l6 6 6-6',close:'M5 5l14 14M19 5 5 19',
 play:'M7 4.5v15l12-7.5z',pause:'M8 5v14M16 5v14',stop:'M5 5h14v14H5z',
 back:'M4 5v14M19 5 8 12l11 7z',next:'M20 5v14M5 5l11 7-11 7z',
 inspect:'M2 8V3h5m10 0h5v5M2 16v5h5m10 0h5v-5M5 12h4l2-5 3 10 2-5h3',
 tune:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 4v4m8 2v4m-8 2v4',
 flag:'M5 22V4c4-4 10 4 15 0v10c-5 4-11-4-15 0',
 people:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 20c0-8 16-8 16 0M17 5a3 3 0 0 1 0 6M19 14q3 1 3 5',
 orb:'M12 22a10 10 0 1 1 0-20 10 10 0 1 1 0 20M4 17c10 6 22-11 11-12S-1 18 10 18s17-14 5-14',
 save:'M3 16v5h18v-5M12 3v12M7 10l5 5 5-5',
 brain:'M12 5C10 2 6 3 6 7 2 7 1 13 4 14c-1 4 3 7 5 6q3 1 3-3V5C14 2 18 3 18 7c4 0 5 6 2 7 1 4-3 7-5 6q-3 1-3-3M6 7q0 3 2 3M18 7q0 3-2 3M4 14q2-2 4 1m12-1q-2-2-4 1',
 heart:'M12 21 4 13C-3 5 7 0 12 7c5-7 15-2 8 6z',
 pulse:'M2 12h5l3-9 4 18 3-9h5',
 layers:'m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
 beats:'M3 10v4M7 5v14M11 8v8M15 3v18M19 7v10M22 11v2',
 wave:'M2 12C6-9 9 33 13 12s7 15 9 0',arrow:'M5 12h14M13 6l6 6-6 6',
 camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0'
}
export const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true" class="ico '+k+'"><path d="'+paths[k]+'"/></svg>'
export function icons(root=document){root.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)))}
export function sigil(){
  document.querySelector('#sigil').innerHTML=Array.from({length:11},(_,i)=>'<ellipse transform="rotate('+i*16+' 24 24)" cx="24" cy="24" rx="20.5" ry="9.5" fill="none" stroke="hsl('+(340+2*i)+' 94% '+(53+2*i)+'%)" stroke-width="1.1"/>').join('')
}
