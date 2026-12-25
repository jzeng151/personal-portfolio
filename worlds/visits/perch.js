// One place to find two things: the local project book and the way back.
window.NVPerch = (() => {
  'use strict';
  const toys = new URL('../assets/night/sprouts.webp', document.currentScript.src).href;
  const covers = {
    planet: ['#62c8a1','#17655b','M23 52v-5h4v-5h6v-6h6v3h4v8h-4v6H28v-1zM31 53v4m5-4v4M40 42h4'],
    soilsense: ['#6f91ac','#284355','M33 57V43Q25 43 23 35Q33 34 33 43Q33 35 43 36Q42 44 33 45M23 55Q33 46 43 55'],
    popengine: ['#b9573f','#782927','M21 55h24M23 55V42h6v13m0-15v-4h3v-4h3v4h3v19m0-10h5v10'],
    renshuu: ['#557c99','#303858','M26 36h14M26 53h14M30 33h6M30 56h6M33 56v4M28 37q-8 8 0 15m10-15q8 8 0 15M24 44h18'],
    betwixt: ['#847398','#423352','M23 36h20M23 55h20M26 36c0 11 14 10 14 19M40 36c0 11-14 10-14 19M30 52l3-3 3 3']
  };
  // A pencil mark on the chart lasts for this tab, not a permanent profile.
  const explored = new Set();
  function perch(id, name, {book, chart}) {
    explored.add(id);
    try { sessionStorage.setItem('nv.seen.'+id,'1'); } catch { /* Storage is optional. */ }
    const group = document.createElement('div');
    group.className = 'nv-perch';
    const [cloth, binding, emblem] = covers[id];
    group.innerHTML = `<button type="button" data-book>
      <svg viewBox="0 0 66 90" aria-hidden="true" focusable="false">
        <g transform="rotate(-7 33 45)" stroke-linejoin="round">
          <path fill="#24191c" d="M9 13 53 9l7 5v63l-46 4-6-4Z"/>
          <path fill="#f1ca8d" d="M13 14 55 11l3 4v60l-44 4Z"/>
          <path fill="#bf4841" d="m38 74 9-1v13l-5-3-4 4Z"/>
          <path fill="${cloth}" stroke="#352022" stroke-width="1.7" d="M9 13 55 9v64L9 77Z"/>
          <path fill="${binding}" d="M9 13l6-.6v64l-6 .6q-4 0-4-4V17q0-4 4-4"/>
          <path fill="none" stroke="#ffe198" stroke-width="1.4" d="M5 22h9M5 25h9M5 65h9M5 68h9M18 17l33-3v55l-33 3Z"/>
          <path fill="none" stroke="${binding}" stroke-width="3.7" d="${emblem}"/>
          <path fill="none" stroke="#ffedb6" stroke-width="2.1" d="${emblem}"/>
          <path fill="#fff0ba" d="m34 21 1 3 3 1-3 1-1 3-1-3-3-1 3-1zM28 63l11-1v1l-11 1z"/>
        </g>
      </svg>
    </button><button type="button" data-chart aria-label="Return to star chart">
      <svg viewBox="0 0 78 96" aria-hidden="true" focusable="false">
        <g stroke-linecap="round" stroke-linejoin="round" fill="none">
          <path stroke="#231826" stroke-width="8" d="m23 87 19-47 22 46M42 41l1 39"/>
          <path stroke="#884125" stroke-width="5" d="m23 87 19-47 22 46M42 41l1 39"/>
          <path stroke="#eda557" stroke-width="2" d="m22 86 19-47 22 45M41 42l1 36"/>
          <path stroke="#efb960" stroke-width="4" d="m22 88 1-2m42 2-1-2m-21-5v-2"/>
          <g transform="rotate(30 39 36)" stroke="#2c1b21" stroke-width="2">
            <path fill="#84644a" d="M37 31h34v10H37z"/><path fill="#271f29" d="M68 29h6v14h-6z"/>
            <path fill="#ad692d" d="M3 27h54v18H3z"/><path fill="#f3c872" stroke="none" d="M5 29h51v6H5z"/>
            <path stroke="#fff1ba" d="M5 31h51m3 2h7"/>
            <path fill="#e0a556" d="M6 24h6v23H6zM49 26h6v20h-6z"/>
            <ellipse fill="#334956" cx="5" cy="36" rx="4" ry="11"/>
            <path stroke="#99e3f0" d="M4 29q-2 4-1 9"/>
          </g>
          <circle cx="42" cy="42" r="7" fill="#c1873d" stroke="#362123" stroke-width="2"/>
          <circle cx="41" cy="41" r="3" fill="#ffe191"/>
          <path fill="#fff0ae" d="m20 44 2 8 7 2-7 1-2 8-2-8-7-1 7-2Z"/>
        </g>
      </svg>
      <img alt="" draggable="false" src="${toys}">
    </button>`;
    const cover = group.querySelector('[data-book]');
    cover.style.setProperty('--cloth',binding);
    cover.setAttribute('aria-label', `Read the ${name} book`);
    cover.onclick = book;
    const home = group.querySelector('[data-chart]');
    home.onclick = chart;
    for (const target of [cover,home]) {
      const tag = document.createElement('span');
      tag.className = 'nv-tag';
      tag.textContent = target===cover ? 'Book' : 'Star chart';
      target.append(tag);
    }
    return group;
  }
  perch.covers = covers;
  perch.visited = id => {
    if (explored.has(id)) return true;
    try {return sessionStorage.getItem('nv.seen.'+id)==='1';} catch {return false;}
  };
  return perch;
})();
