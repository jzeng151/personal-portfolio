// One place to find two things: the local project book and the way back.
window.NVPerch = (() => {
  'use strict';
  const toys = new URL('../assets/night/sprouts.webp', document.currentScript.src).href;
  // These small props must work even while the reader is still downloading.
  const portraits = new URL('../assets/spines/', document.currentScript.src);
  const miniatures = new Map();
  const covers = {
    planet: {title:'Doodle-Do', cloth:'#225953', trim:'#f2d090',
      emblem:'M6 26l7-2L32 5l-4-4-19 19-3 6Zm5-8 5 5M6 30h23M4 6h5v5H4zM23 17h5v5h-5z'},
    soilsense: {title:'SoilSense', cloth:'#28436a', trim:'#f2dca3',
      emblem:'M16 30V13C8 13 5 9 4 3c7 0 12 3 12 10Zm0 7Q16 7 29 7q0 12-13 13ZM4 29q12-12 24 0M2 24q3-4 7-5m14 0q4 1 7 5'},
    popengine: {title:'PopEngine', cloth:'#833d27', trim:'#ffe3b3',
      emblem:'M1 29h30M4 29V14h7v15m0-19h3V6h6v4h3v19m-6-23V1m-6 9v4m12 2h5v13m-13-15h4m-4 4h4m-4 4h4m-12-3h1m-1 4h1'},
    renshuu: {title:'renshuu', cloth:'#702c43', trim:'#fed694',
      emblem:'M16 0v5M9 5h14v3H9zm0 18h14v3H9zM9 8c-8 2-8 13 0 15m14-15c8 2 8 13 0 15M5 12h22M4 16h24M5 20h22M16 26v6m-3-4v3m6-3v3'},
    betwixt: {title:'Betwixt and Between', cloth:'#443454', trim:'#f6d994',
      emblem:'M3 6q7-3 13 2 6-5 13-2v20q-7-3-13 2-6-5-13-2ZM16 8v20M7 12l5 1m-5 4 5 1m8-5 5-1m-5 6 5-1'}
  };

  // One unfolded jacket for the illustrated button and the modeled book.
  // The first 128 pixels wrap the spine; the next 320 face the reader.
  function jacket(id, forTexture=false) {
    const {cloth, trim, title, emblem} = covers[id];
    const paper = document.createElement('canvas');
    paper.width = paper.height = 448;
    paper.setAttribute('aria-hidden','true');
    const c = paper.getContext('2d');
    c.fillStyle = cloth;
    c.fillRect(0,0,448,448);
    for (let i=0; i<448; i+=4) {
      c.fillStyle = '#17111e20'; c.fillRect(0,i,448,1);
      c.fillStyle = '#fdf5c815'; c.fillRect(i,0,1,448);
    }
    const seam = c.createLinearGradient(0,0,156,0);
    for (const [stop, ink] of [[0,'#130d2388'],[.3,'#fff1cb14'],[.7,'#130d2322'],[.83,'#130d2388'],[1,'#130d2300']]) seam.addColorStop(stop,ink);
    c.fillStyle=seam; c.fillRect(0,0,156,448);
    c.fillStyle=c.strokeStyle=trim;
    c.lineWidth=6; c.strokeRect(148,16,284,416);
    c.lineWidth=2; c.strokeRect(157,25,266,398);
    for (const y of [18,29,413,424]) c.fillRect(6,y,116,5);
    c.save();
    c.translate(216,81); c.scale(4.6,4.6);
    c.lineWidth=2.25; c.lineCap=c.lineJoin='round'; c.stroke(new Path2D(emblem));
    c.restore();
    c.textAlign='center'; c.textBaseline='middle';
    c.font='bold 58px Georgia,serif';
    const lines = title.split(' and ');
    if (lines.length===2) lines[0]+=' and';
    lines.forEach((line,i)=>c.fillText(line,290,310+(i-(lines.length-1)/2)*59,252));
    c.save(); c.translate(64,289); c.rotate(-Math.PI/2);
    c.font='bold 47px Georgia,serif';
    lines.forEach((line,i)=>c.fillText(line,0,(i-(lines.length-1)/2)*42,224));
    c.restore();
    c.beginPath(); c.roundRect(16,48,96,116,[48,48,4,4]); c.lineWidth=5; c.stroke();
    // A local file image taints the WebGL canvas. Keep the foil stamp if
    // the portrait is unavailable or the book is opened directly from disk.
    c.save(); c.translate(32,74); c.scale(2,2); c.lineWidth=2; c.stroke(new Path2D(emblem)); c.restore();
    if (forTexture && location.protocol==='file:') {
      paper.ready=Promise.resolve();
      return paper;
    }
    // The illustrated controls usually mount before the 3D scene. Reuse
    // their decoded portrait synchronously for the first paused render.
    let image = miniatures.get(id);
    if (!image) {
      image = new Image();
      image.src = new URL(`${id}.webp`, portraits).href;
      miniatures.set(id,image);
    }
    function paint() {
      c.save(); c.clip(); c.drawImage(image,16,48,96,116); c.restore();
      c.stroke(); paper.dataset.image=image.src;
    }
    if (image.complete && image.naturalWidth) {
      paint();
      paper.ready=Promise.resolve();
    } else {
      paper.ready=image.decode().then(paint, () => {
        if (miniatures.get(id)===image) miniatures.delete(id);
      });
    }
    return paper;
  }
  // A pencil mark on the chart lasts for this tab, not a permanent profile.
  const explored = new Set();
  function perch(id, name, {book, chart}) {
    explored.add(id);
    try { sessionStorage.setItem('nv.seen.'+id,'1'); } catch { /* Storage is optional. */ }
    const group = document.createElement('div');
    group.className = 'nv-perch';
    group.innerHTML = `<button type="button" data-book></button><button type="button" data-chart aria-label="Return to star chart">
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
    cover.append(jacket(id));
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
  perch.jacket = jacket;
  perch.visited = id => {
    if (explored.has(id)) return true;
    try {return sessionStorage.getItem('nv.seen.'+id)==='1';} catch {return false;}
  };
  return perch;
})();
