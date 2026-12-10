// Atlas and House share local scene navigation and accessible HTML controls.
// A lazy-loaded observatory supplies depth; the illustrated route remains
// usable without WebGL (including file:// previews).
'use strict';

const el = id => document.getElementById(id);
const art = el('art'), stage = el('stage'), plate = el('plate'), pins = el('pins');
const panel = el('panel'), dialog = el('workshop'), belt = el('belt');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-aspect-ratio: 1/1)');

const SIZES = {
  'telescope-wide': [1024,576], 'telescope-tall': [585,1024],
  attic: [1024, 576], loft: [576, 1024], atlas: [510, 576], sky: [1024, 576],
  'local-stars': [1024, 576], 'garden-local': [509, 576], study: [1024, 585], 'study-tall': [585, 1024],
};

const SKILLS = ['HTML', 'CSS', 'JavaScript', 'TypeScript', 'Python', 'React', 'Next.js', 'Tailwind', 'MongoDB', 'SQL', 'AWS', 'Git', 'GitHub', 'Claude Code'];
const EMAIL = 'jason.zeng@pursuit.org';
const PROJECT_LINKS = {revis:'https://revis.dev', chain:'https://chain-reaction-clone-7vc2.vercel.app/'};
const PROJECT_CUES = {planet:'Explore world', revis:'Visit site ↗', chain:'Visit site ↗', movieflix:'Project notes'};
// Illustrated plate hotspots. Live labels use the matching mesh anchors instead.
function telescopePins(mobile) {
  return [
    ['planet','Doodle-do',...(mobile ? [70,29,28,14.20] : [56,28,16,24.86])],
    ['revis','Revis',...(mobile ? [74,56,20,8.54] : [83,42,12,14.94])],
    ['chain','Chain Reaction',...(mobile ? [27,46,40,7.04] : [45,61,18,12.32])],
    ['movieflix','MovieFlix',...(mobile ? [59,79,25,6.48] : [70,73,12,11.34])],
    ['skills','Skills',...(mobile ? [20,72,30,4] : [18,65,26,7])],
  ];
}
const RESUME = '../assets/resume.pdf';

// Homeworld study objects, in % of the artwork: [centre x, centre y, width, height].
// `side` puts the always-visible label above or below the object.
const STUDY = {
  wide: {
    art: 'study',
    about: { label: 'About', object: 'Journal', box: [77.5, 68, 7.6, 8], side: 'above' },
    resume: { label: 'Résumé', object: 'Desk document', box: [86.5, 71.3, 10, 8], side: 'below' },
    contact: { label: 'Contact', object: 'Radio', box: [14.5, 63.8, 14.5, 16], side: 'below' },
  },
  tall: {
    art: 'study-tall',
    about: { label: 'About', object: 'Journal', box: [76, 67, 11.5, 5], side: 'above' },
    resume: { label: 'Résumé', object: 'Desk document', box: [89.6, 68, 14.7, 5], side: 'below end' },
    contact: { label: 'Contact', object: 'Radio', box: [17.6, 73.7, 27, 21], side: 'below' },
  },
};
const STUDY_ALT = 'Lamplit attic study at night: a brass telescope at the open window, a wooden radio, and an open journal beside a printed résumé on the desk.';

// Only places have URLs. Inspecting an object, turning and editing stay local.
function viewName(variant, screen) {
  if (screen === 'planet') return 'doodle-do';
  if (screen === 'skills') return 'skills';
  return variant === 'house' ? 'attic' : null;
}

function setView(url, variant, screen) {
  const name = viewName(variant, screen);
  if (name) url.searchParams.set('view', name); else url.searchParams.delete('view');
}

function readRoute() {
  const url = new URL(location.href);
  const legacy = /^#(atlas|house)\/(home|planet|skills)$/.exec(url.hash);
  if (legacy) {
    setView(url, legacy[1], legacy[2]);
    url.hash = '';
    try { history.replaceState(history.state, '', url); }
    catch (e) {
      if (location.protocol !== 'file:' || e.name !== 'SecurityError') throw e;
      location.replace(url.href);
    }
  }
  const view = url.searchParams.get('view');
  if (view === 'attic') return {variant:'house', screen:'home'};
  return {variant:'atlas', screen: view === 'doodle-do' ? 'planet' : view === 'skills' ? 'skills' : 'home'};
}
let {variant, screen} = readRoute();
let inspection = null, asset, focusView, pan = 0, speed = 1, playing = !reduced.matches;

let viewer = null, motion = !reduced.matches;
let moonlit = false, windowShadow = true;

function showRoute(v, place, returnTo) {
  dismiss(false);
  variant = v; screen = place;
  render(returnTo);
}

function visit(v, place, returnTo) {
  const url = new URL(location.href);
  setView(url, v, place);
  if (url.href !== location.href) {
    try { history.pushState(null, '', url); }
    catch (e) { // Some file:// origins disallow changing the query with pushState.
      if (location.protocol !== 'file:' || e.name !== 'SecurityError') throw e;
      location.assign(url.href); return;
    }
  }
  showRoute(v, place, returnTo);
}
function switchEntrance(v) {visit(v, 'home', v === 'house' ? 'explore' : undefined);}
addEventListener('popstate', () => {
  const next = readRoute();
  let source;
  if (next.screen === 'home') source = next.variant === 'house' ? 'explore' : variant === 'house' ? 'leave-telescope' : screen;
  showRoute(next.variant, next.screen, source);
});

function layout() {
  const [w, h] = SIZES[asset];
  const scale = Math.min(stage.clientWidth / w, stage.clientHeight / h);
  plate.style.width = w * scale + 'px';
  plate.style.height = h * scale + 'px';
  if (focusView && !viewer) focusOn(...focusView);
}

function background(name, description) {
  asset = name;
  if (!viewer) art.src = 'assets/' + name + '.webp';
  art.alt = description;
  layout();
}

function pin(label, x, y, w, h, to, { side = '' } = {}) {
  const href = PROJECT_LINKS[to];
  const b = document.createElement(href ? 'a' : 'button');
  if (href) {b.href = href; b.target = '_blank'; b.rel = 'noopener';}
  b.className = 'pin' + (side ? ' ' + side : '');
  b.dataset.to = to;
  const caption = document.createElement('span');
  caption.textContent = label;
  if (PROJECT_CUES[to]) {
    const cue = document.createElement('small');
    cue.className = 'destination-kind';
    cue.textContent = PROJECT_CUES[to];
    caption.append(cue);
    if (href) b.setAttribute('aria-description', 'Opens in a new tab');
  }
  b.append(caption);
  b.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`;
  if (!href) b.onclick = e => selectObject(to, undefined, e.detail === 0);
  pins.append(b);
  return b;
}

// A stage resize can retarget an illustrated zoom. The cancelled transition
// is not arrival: wait for its replacement, unless the visitor has left.
function afterZoom(ready, done) {
  if (!ready()) return;
  const move = plate.getAnimations().find(a => a.transitionProperty === 'transform' && a.playState === 'running');
  if (!move) {done(); return;}
  const settle = () => afterZoom(ready, done);
  move.finished.then(settle, settle);
}

// Mesh picks and native controls share a cancellable approach. Only arrival
// at a different place creates history; reading a detail never does.
function selectObject(id, point, immediate = false) {
  if (inspection) return;
  const source = pins.querySelector(`[data-to="${id}"]`);
  if (!source) return;
  if (source instanceof HTMLAnchorElement) {source.click(); return;}
  const travel = ['explore','planet','skills'].includes(id);
  const current = inspection = {id, source, immediate, transform:plate.style.transform, origin:plate.style.transformOrigin};
  const main = el('main');
  main.dataset.inspection = id;
  main.classList.add('inspecting');
  main.classList.toggle('fast-transition', immediate);


  pins.inert = true; el('turn').inert = true;
  if (!travel) {
    SHEETS[id]();
    if (!dialog.open) el('sheet-title').focus({preventScroll:true});
    return;
  }
  el('cancel-flight').hidden = false;
  el('cancel-flight').focus({preventScroll:true});
  const arrive = () => {
    if (inspection !== current || current.closing) return;
    if (id === 'explore') {switchEntrance('atlas'); return;}
    visit('atlas',id);
  };
  if (viewer) {
    viewer.fly(id, arrive, point, immediate);
    return;
  }
  const x = parseFloat(source.style.left), y = parseFloat(source.style.top);
  focusOn(x,y,1.5,narrow.matches ? .5 : x < 50 ? .3 : .7,narrow.matches ? .28 : .5,true);

  if (motion && !immediate) afterZoom(() => inspection === current && !current.closing, arrive);
  else arrive();
}

function dismiss(restoreFocus = true, immediate = false) {
  const current = inspection;
  if (!current || (current.closing && restoreFocus && !immediate)) return;
  current.closing = true;
  const {source,transform,origin} = current, main = el('main');
  const fast = immediate || current.immediate || !restoreFocus;
  main.classList.toggle('fast-transition', fast);
  if (dialog.open) dialog.close();
  dialog.querySelector('iframe')?.remove();
  el('cancel-flight').hidden = true;
  panel.replaceChildren();
  focusView = null;
  plate.style.transformOrigin = origin; plate.style.transform = transform;
  const finish = () => {
    if (inspection !== current) return;
    inspection = null;
    delete main.dataset.inspection;
    pins.inert = false; el('turn').inert = false;
    main.classList.remove('inspecting');
    // Keep the no-transition rule until the next selection. Removing it in
    // this event would let the restored transform start animating on paint.

    if (restoreFocus) source.focus({preventScroll:true});
  };
  if (viewer && !fast) {viewer.dismiss(finish); return;}
  viewer?.dismiss();
  if (!viewer && !fast && motion) afterZoom(() => inspection === current, finish);
  else finish();
}

function title(t, d) {
  el('title').textContent = t;
  el('hint').textContent = d;
  document.title = t + ' · Jason Zeng';
}

function sheet(tag, heading, content, side = 'left') {
  panel.innerHTML = `<section class="sheet ${side}" aria-labelledby="sheet-title"><button type="button" id="dismiss-sheet" aria-label="Close note">×</button><small>${tag || 'Field note'}</small><h2 id="sheet-title" tabindex="-1">${heading}</h2>${content}</section>`;
  el('dismiss-sheet').onclick = () => dismiss(true, true);
}

function moth() {
  if (viewer) return;
  const c = document.createElement('canvas');
  c.width = 13; c.height = 9; c.className = 'moth'; c.ariaHidden = 'true';
  const g = c.getContext('2d');
  ['1100000000011', '1111000001111', '0111100011110', '0011121211100', '0001122211000', '0011122211100', '0111002001110', '0110002000110', '0000002000000']
    .forEach((row, y) => [...row].forEach((p, x) => {
      if (p === '0') return;
      g.fillStyle = p === '1' ? '#fbcdac' : '#914d72';
      g.fillRect(x, y, 1, 1);
    }));
  plate.append(c);
  document.body.style.setProperty('--pace', (0.75 / speed) + 's');
  document.body.classList.toggle('paused', !playing || document.hidden || dialog.open);
}

function zoom() {
  plate.style.transformOrigin = '50% 58%';
  plate.style.transform = `translateX(${pan}%) scale(1.13)`;
}

// Move artwork point (x%, y%) to stage fraction (fx, fy) at `scale`, keeping the
// artwork covering the stage horizontally (and vertically unless `loose`).
function focusOn(x, y, scale, fx, fy, loose) {
  focusView = [x, y, scale, fx, fy, loose];
  const W = plate.offsetWidth, H = plate.offsetHeight, SW = stage.clientWidth, SH = stage.clientHeight;
  const ox = (SW - W) / 2, oy = (SH - H) / 2;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  let tx = SW * fx - ox - W * x / 100 * scale;
  let ty = SH * fy - oy - H * y / 100 * scale;
  if (W * scale >= SW) tx = clamp(tx, SW - ox - W * scale, -ox);
  if (!loose && H * scale >= SH) ty = clamp(ty, SH - oy - H * scale, -oy);
  plate.style.transformOrigin = '0 0';
  plate.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
}

// ---------------------------------------------------------------------------
// Skills belt: browse-only. One labelled asteroid per tool, no tap actions.

function rng(seed) { // mulberry32
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const ROCK_TONES = [[141, 133, 124], [154, 138, 115], [123, 119, 114], [160, 141, 114], [133, 122, 109], [112, 107, 102]];

function drawRock(canvas, seed) {
  const r = rng(seed * 7919), S = canvas.width, g = canvas.getContext('2d', { willReadFrequently: true });
  const cx = S / 2, cy = S / 2, stretch = 0.72 + r() * 0.3, tilt = r() * Math.PI;
  const waves = [2, 3, 4, 5, 7, 9].map((k, j) => ({ k, a: 0.15 / (j + 1) * (0.5 + r()), p: r() * Math.PI * 2 }));
  let pts = [];
  for (let n = 0; n < 64; n++) {
    const t = n / 64 * Math.PI * 2;
    let rad = 1 + (r() - 0.5) * 0.035;
    for (const w of waves) rad += w.a * Math.sin(w.k * t + w.p);
    const x = Math.cos(t) * rad, y = Math.sin(t) * rad * stretch;
    pts.push([x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt)]);
  }
  const extent = Math.max(...pts.map(([x, y]) => Math.hypot(x, y)));
  const R = S * 0.46 / extent;
  pts = pts.map(([x, y]) => [cx + x * R, cy + y * R]);
  const outline = () => {
    g.beginPath();
    pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.closePath();
  };

  outline();
  g.save();
  g.clip();
  const [tr, tg, tb] = ROCK_TONES[Math.floor(r() * ROCK_TONES.length)];
  g.fillStyle = `rgb(${tr},${tg},${tb})`;
  g.fillRect(0, 0, S, S);
  for (let n = 0; n < 28; n++) { // mottling
    const x = r() * S, y = r() * S, rr = R * (0.12 + r() * 0.4);
    const m = g.createRadialGradient(x, y, 0, x, y, rr);
    m.addColorStop(0, r() < 0.5 ? `rgba(255,238,215,${0.05 + r() * 0.09})` : `rgba(35,28,22,${0.08 + r() * 0.14})`);
    m.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = m;
    g.fillRect(0, 0, S, S);
  }
  const craters = 4 + Math.floor(r() * 7);
  for (let n = 0; n < craters; n++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R * 0.7;
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * stretch, cr = R * (0.05 + r() * 0.13);
    g.fillStyle = 'rgba(22,17,13,0.38)';
    g.beginPath(); g.ellipse(x, y, cr, cr * 0.82, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255,236,212,0.26)'; // far wall catches the light
    g.lineWidth = Math.max(1, cr * 0.22);
    g.beginPath(); g.ellipse(x, y, cr * 0.86, cr * 0.7, 0, -0.2, Math.PI * 0.85); g.stroke();
  }
  g.restore();
  const img = g.getImageData(0, 0, S, S), px = img.data;
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue;
    const grain = (r() - 0.5) * 26;
    px[i] += grain; px[i + 1] += grain; px[i + 2] += grain;
  }
  g.putImageData(img, 0, 0);
  outline();
  g.save();
  g.clip();
  const light = g.createRadialGradient(cx - R * 0.42, cy - R * 0.48, R * 0.08, cx - R * 0.15, cy - R * 0.18, R * 1.5);
  light.addColorStop(0, 'rgba(255,246,230,0.34)');
  light.addColorStop(0.33, 'rgba(255,246,230,0)');
  light.addColorStop(0.68, 'rgba(0,0,0,0.5)');
  light.addColorStop(1, 'rgba(0,0,0,0.94)');
  g.fillStyle = light;
  g.fillRect(0, 0, S, S);
  g.restore();
}

function starTile(size, count, seed, maxR, minAlpha) {
  const c = document.createElement('canvas'), r = rng(seed);
  c.width = c.height = size;
  const g = c.getContext('2d');
  for (let n = 0; n < count; n++) {
    const tint = r(), rgb = tint < 0.12 ? '255,226,190' : tint < 0.22 ? '205,222,255' : '255,255,255';
    g.fillStyle = `rgba(${rgb},${minAlpha + r() * (1 - minAlpha)})`;
    g.beginPath();
    g.arc(r() * size, r() * size, 0.35 + r() ** 3 * maxR, 0, Math.PI * 2);
    g.fill();
  }
  return c.toDataURL('image/png');
}

let beltBuilt = false, starLayers = [];
const scroller = () => belt.querySelector('.belt-scroller');

function buildBelt() {
  if (beltBuilt) return;
  beltBuilt = true;
  const track = belt.querySelector('.belt-track'), s = scroller();
  const far = belt.querySelector('.belt-stars.far'), near = belt.querySelector('.belt-stars.near');
  track.style.setProperty('--n', SKILLS.length);
  SKILLS.forEach((name, i) => {
    const r = rng(i + 101);
    const li = document.createElement('li');
    li.className = 'rock';
    const y = 44 + Math.sin(i * 0.85 + 0.4) * 12 + (r() - 0.5) * 12;
    li.style.cssText = `--i:${i};--jx:${((r() - 0.5) * 0.3).toFixed(3)};--y:${y.toFixed(1)};--s:${(0.78 + r() * 0.36).toFixed(2)};` +
      `--dur:${(7 + r() * 6).toFixed(1)}s;--spin:${(9 + r() * 8).toFixed(1)}s;--delay:${(-r() * 9).toFixed(1)}s`;
    const c = document.createElement('canvas');
    c.width = c.height = 224;
    c.setAttribute('aria-hidden', 'true');
    if (!viewer) drawRock(c, i + 1);
    const label = document.createElement('span');
    label.textContent = name;
    li.append(c, label);
    track.append(li);
  });
  starLayers = [[far, 640, 0.1], [near, 960, 0.28]];
  if (!viewer) far.style.backgroundImage = `url(${starTile(640, 150, 7, 0.7, 0.25)})`;
  if (!viewer) near.style.backgroundImage = `url(${starTile(960, 46, 11, 1.25, 0.45)})`;

  let ticking = false;
  s.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; parallax(); panState(); });
  }, { passive: true });
  // A vertical mouse wheel pans the belt sideways.
  s.addEventListener('wheel', e => {
    if (e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
    e.preventDefault();
    s.scrollLeft += e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
  }, { passive: false });
  // Mouse drag to pan; touch uses native scrolling.
  let drag = null;
  s.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, left: s.scrollLeft, moved: false, id: e.pointerId };
  });
  s.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 3) {
      drag.moved = true;
      s.setPointerCapture(e.pointerId);
      s.classList.add('grabbing');
    }
    if (drag.moved) s.scrollLeft = drag.left - dx;
  });
  const endDrag = () => { drag = null; s.classList.remove('grabbing'); };
  s.addEventListener('pointerup', endDrag);
  s.addEventListener('pointercancel', endDrag);
  s.addEventListener('keydown', e => {
    const [a, b] = track.children, step = b.offsetLeft - a.offsetLeft;
    const page = s.clientWidth * 0.8, max = s.scrollWidth - s.clientWidth;
    const moves = { ArrowRight: step, ArrowLeft: -step, PageDown: page, PageUp: -page };
    if (e.key in moves) scrollBelt(moves[e.key]);
    else if (e.key === 'Home') scrollBelt(-s.scrollLeft);
    else if (e.key === 'End') scrollBelt(max - s.scrollLeft);
    else return;
    e.preventDefault();
  });
  belt.querySelector('.belt-pan').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.getAttribute('aria-disabled') === 'true') return;
    scrollBelt(Number(b.dataset.pan) * s.clientWidth * 0.8);
  });
}

function scrollBelt(dx) {
  scroller().scrollBy({ left: dx, behavior: motion ? 'smooth' : 'auto' });
}

function parallax() {
  if (viewer) {viewer.wake(); return;}
  const x = motion ? scroller().scrollLeft : 0;
  for (const [layer, size, rate] of starLayers) layer.style.transform = `translate3d(${-((x * rate) % size)}px,0,0)`;
}

function panState() {
  const s = scroller(), max = s.scrollWidth - s.clientWidth;
  const [left, right] = belt.querySelectorAll('.belt-pan button');
  left.setAttribute('aria-disabled', String(s.scrollLeft <= 1));
  right.setAttribute('aria-disabled', String(s.scrollLeft >= max - 1));
}

// ---------------------------------------------------------------------------

const SHEETS = {
  movieflix: () => sheet('Project notes', 'MovieFlix',
    '<p>MovieFlix uses the movies you’ve watched to suggest what to watch next on IMDb.</p>' +
    '<a href="https://github.com/jzeng151/personal-portfolio/blob/1331d0e1f50c03fb6f9f00519add2f67bd6e66a9/index.html#L77-L78" target="_blank" rel="noopener">Original portfolio note ↗</a>'),
  editor: () => {
    dialog.showModal();
    el('close').focus({preventScroll:true});
    document.body.classList.add('paused');
    const frame = document.createElement('iframe');
    frame.title = 'Doodle-do pixel animation editor';
    frame.src = 'https://doodledo.xyz/canvas';
    dialog.append(frame);
  },
  remix: () => {
    sheet('', 'Luna moth', `<label>Wingbeat tempo <output id="readout">${speed}×</output><br><input type="range" id="tempo" min="0.5" max="2" step="0.25" value="${speed}"></label><button id="play">${playing ? 'Pause' : 'Play'}</button>`);
    el('tempo').oninput = e => {
      speed = Number(e.target.value);
      el('readout').textContent = speed + '×';
      document.body.style.setProperty('--pace', (0.75 / speed) + 's');
    };
    el('play').onclick = () => {
      playing = !playing;
      document.body.classList.toggle('paused', !playing);
      el('play').textContent = playing ? 'Pause' : 'Play';
      viewer?.wake();
    };
  },
  personal: () => sheet('Journal', 'A little about me', `<p>I’m a developer who enjoys learning, solving puzzles, listening to R&amp;B, and visiting Japan.</p><a href="${RESUME}" target="_blank" rel="noopener">Read résumé ↗</a><a href="mailto:${EMAIL}">Email Jason</a><p><a class="inline" href="../classic.html">Visit my classic desktop portfolio</a></p>`, 'right'),
  resume: () => sheet('Résumé / on the desk', 'Résumé',
    '<p>My résumé is a one-page PDF.</p>' +
    `<a href="${RESUME}" target="_blank" rel="noopener">Open résumé (PDF) ↗</a><a href="${RESUME}" download="Jason-Zeng-resume.pdf">Download</a>`),
  contact: () => {
    sheet('Contact / the radio', 'Get in touch',
      `<p>Email is the best way to reach me: <a class="inline" href="mailto:${EMAIL}">${EMAIL}</a></p>` +
      `<a href="mailto:${EMAIL}">Email Jason</a><button type="button" id="copy-email">Copy address</button><p id="copy-status" role="status"></p>`);
    el('copy-email').onclick = async () => {
      try { await navigator.clipboard.writeText(EMAIL); el('copy-status').textContent = 'Copied ' + EMAIL; }
      catch { el('copy-status').textContent = 'Couldn’t copy automatically. The address is above.'; }
    };
  },
};

function render(returnTo) {
  document.body.dataset.screen = screen;
  el('lighting').open = false;
  focusView = null;
  const house = variant === 'house', mobile = narrow.matches;
  document.body.classList.toggle('attic-home', house && screen === 'home');
  document.documentElement.classList.toggle('atlas-overview', !house && screen === 'home');
  el('leave-telescope').hidden = house || screen !== 'home';
  plate.querySelectorAll('canvas').forEach(c => c.remove());
  pins.replaceChildren();
  plate.style.transform = '';
  plate.style.transformOrigin = '';
  art.style.transformOrigin = 'center';
  panel.replaceChildren();
  el('turn').hidden = screen !== 'planet';
  el('back').hidden = screen === 'home';
  el('back').textContent = '← Back to telescope';
  const showBelt = screen === 'skills';
  belt.hidden = !showBelt;
  stage.hidden = showBelt;
  let focusTarget = el('title');

  const study = STUDY[mobile ? 'tall' : 'wide'];
  const homeArt = house ? study.art : (mobile ? 'telescope-tall' : 'telescope-wide');
  if (screen === 'home') {
    pan = 0;
    background(homeArt, house ? STUDY_ALT : 'Project planets and an asteroid belt in the telescope’s field of view, with a spiral galaxy beyond.');
    title(house ? 'The attic' : 'Through the telescope', house ? 'Look through the telescope, open my journal, read my résumé, or tune in on the radio.' : 'Select a planet to open a project, or explore the Skills belt.');
    if (house) {
      pin('Explore', mobile ? 44 : 40, mobile ? 43 : 47, 21, 16, 'explore');
      for (const id of ['about','resume','contact']) {
        const {label, box, side} = study[id];
        pin(id === 'about' ? 'Journal' : label, ...box, id === 'about' ? 'personal' : id, {side});
      }
    } else {
      for (const [id,label,...box] of telescopePins(mobile)) pin(label,...box,id,{side:'below'});
    }

  }

  if (screen === 'planet') {
    background('garden-local', 'Pixel garden under a starry sky, with a lit workshop door and a moth by a pink flower.');
    title('The animation garden', 'Select the moth for its field note, or enter the pixel editor.');
    zoom();
    moth();
    pin('Open pixel editor', 73, 58, 31, 22, 'editor');
    pin('Luna moth', 30, 68, 30, 13, 'remix');
  }
  if (showBelt) {
    buildBelt();
    title('Skills', `${SKILLS.length} tools. Drag, swipe or scroll to pan; arrow keys work too.`);
    scroller().scrollLeft = 0;
    parallax();
    panState();
    focusTarget = scroller(); // arrow keys pan straight away
  }
  if (returnTo === 'leave-telescope') focusTarget = el('leave-telescope');
  else if (returnTo) focusTarget = pins.querySelector(`[data-to="${returnTo}"]`) || focusTarget;
  syncScene();
  el('shell').dataset.ready = '';
  if (!dialog.open) focusTarget.focus({ preventScroll: true });
}

function back() {
  if (inspection) dismiss(true, true);
  else if (screen !== 'home') visit(variant,'home',screen);
  else if (variant === 'atlas') switchEntrance('house');
}
el('back').onclick = () => visit('atlas','home',screen);
el('cancel-flight').onclick = e => dismiss(true, e.detail === 0);
el('leave-telescope').onclick = () => switchEntrance('house');
el('close').onclick = () => dismiss(true, true);
dialog.addEventListener('cancel', e => {e.preventDefault(); dismiss(true, true);});
dialog.addEventListener('close', () => {
  if (dialog.open) return; // A close event from a previous visit may still be queued.
  document.body.classList.toggle('paused', !playing || document.hidden);
  viewer?.wake();
});
// Scene shortcuts must leave arrow keys to native controls. Escape still
// exits a section from its controls, including the pin a closed sheet focuses.
el('main').addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing || inspection || screen === 'home') return;
  e.preventDefault(); back();
});

function turn(amount) { if (viewer) {viewer.turn(amount * .05); return;} pan = Math.max(-5, Math.min(5, pan + amount)); zoom(); }
el('turn').onclick = e => { if (e.target.dataset.turn) turn(Number(e.target.dataset.turn) * 3); };
let swipe;
const illustratedGarden = () => !viewer && !inspection && !dialog.open && screen === 'planet';
stage.addEventListener('pointerdown', e => {
  if (!e.isPrimary) {swipe=null;return;} // A pinch never turns the camera.
  if (!illustratedGarden() || e.button !== 0 || e.target.closest('button,a,input')) return;
  swipe = {id:e.pointerId, x:e.clientX, y:e.clientY};
  stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointerup', e => {
  if (swipe?.id !== e.pointerId) return;
  const dx=e.clientX-swipe.x, dy=e.clientY-swipe.y; swipe=null;
  if (illustratedGarden() && Math.abs(dx)>20 && Math.abs(dx)>Math.abs(dy)) turn(dx>0 ? 3 : -3);
});
for (const event of ['pointercancel','lostpointercapture']) stage.addEventListener(event,e=>{if (swipe?.id===e.pointerId) swipe=null;});
stage.addEventListener('dragstart',e=>{if (illustratedGarden() && e.target===art) e.preventDefault();});
addEventListener('keydown', e => {
  if (e.defaultPrevented || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || dialog.open) return;
  const target=e.target;
  const surface = target===document.body || target===el('title') || target===el('main') || target===el('world-view') || (stage.contains(target) && !target.closest('a,button,input,select,textarea,[contenteditable]'));
  if (surface && !inspection && (screen==='planet' || (viewer && variant==='house' && screen==='home')) && ['ArrowLeft','ArrowRight'].includes(e.key)) {
    e.preventDefault(); turn(e.key === 'ArrowRight' ? 3 : -3);
  } else if (e.key==='Escape' && !target.closest?.('select,[contenteditable],#lighting') && (inspection || (surface && screen!=='home'))) {
    e.preventDefault();
    if (inspection && !panel.firstElementChild) dismiss(); // Retrace a pointer approach; don't teleport on Escape.
    else back();
  }
});
let refreshAfterEditor=false;
narrow.addEventListener('change',()=>{
  if (dialog.open) refreshAfterEditor=true; // Never replace a live editor document on rotation.
  else refresh();
});
dialog.addEventListener('close',()=>{
  if (!refreshAfterEditor || dialog.open) return;
  refreshAfterEditor=false; render(document.activeElement?.dataset.to);
});
function refresh() {
  const id = !inspection?.closing && inspection?.id;
  dismiss(false); render();
  if (id) selectObject(id);
}
reduced.addEventListener('change', () => setMotion(!reduced.matches));
document.addEventListener('visibilitychange', () => document.body.classList.toggle('paused', !playing || document.hidden));
new ResizeObserver(() => { if (asset && !viewer) layout(); }).observe(stage);
function setMotion(enabled) {
  motion = enabled;
  playing = enabled;
  el('motion').setAttribute('aria-pressed', String(enabled));
  el('motion').title = enabled ? 'Pause ambient motion' : 'Enable ambient motion';
  el('motion').firstElementChild.textContent = enabled ? 'Ⅱ' : '▷';
  document.body.classList.toggle('still', !enabled);
  document.body.classList.toggle('paused', !playing);
  if (el('play')) el('play').textContent = playing ? 'Pause' : 'Play';
  viewer?.wake();
}
el('motion').onclick = () => setMotion(!motion);
el('mood').onchange = e => {
  moonlit = e.target.value === 'moon';
  el('mood-name').textContent = e.target.selectedOptions[0].textContent;
  document.body.classList.toggle('moonlit',moonlit); viewer?.wake();
};
el('window-shadow').onchange = e => {windowShadow = e.target.checked; viewer?.wake();};

function sceneState() {
  let progress = 0;
  if (screen === 'skills') {
    const s = scroller(); progress = s.scrollLeft / Math.max(1,s.scrollWidth-s.clientWidth);
  }
  return {motion, playing, speed, progress, moonlit, windowShadow, modal:dialog.open};
}
function showScene(kind) {
  const layer = el('belt-labels'); layer.replaceChildren();
  let labels = [...pins.children];
  if (kind === 'belt') {
    el('hint').textContent=`${SKILLS.length} tools. Watch them drift, or pan with a swipe, scroll or arrow key.`;
    labels = SKILLS.map((name,i) => {
      const label = document.createElement('span'); label.textContent=name; label.dataset.to='skill'+i;
      layer.append(label); return label;
    });
  }

  viewer=observatory;
  document.body.classList.add('immersive'); // Measure live plaques in the live layout.
  try {
    viewer.set({kind,screen,variant,skills:SKILLS,labels});
    el('mode-label').textContent='Live 3D'; stage.style.touchAction='';
  } catch(e) {viewer.fail(e);}
}
function showIllustration() {
  const wasLive=!!viewer;
  viewer=null; document.body.classList.remove('immersive');
  el('mode-label').textContent='Illustrated view';
  stage.style.touchAction=screen==='planet' ? 'pan-y pinch-zoom' : '';
  el('belt-labels').replaceChildren();
  // A belt built while live has a semantic list, but no painted sprites.
  // Generate its illustration on its first fallback visit, even after a loss elsewhere.
  if (screen==='skills') {
    if (!starLayers[0][0].style.backgroundImage) {
      belt.querySelectorAll('.rock canvas').forEach((c,i)=>drawRock(c,i+1));
      for (const [layer,size] of starLayers) {
        layer.style.backgroundImage=`url(${size===640 ? starTile(size,150,7,.7,.25) : starTile(size,46,11,1.25,.45)})`;
      }
    }
    parallax();
  } else if (wasLive) {
    // Restore artwork in place; don't replace focused controls or the editor iframe.
    for (const node of pins.children) node.style.transform='';
    art.src='assets/'+asset+'.webp'; layout();
    if (screen==='planet' && !plate.querySelector('.moth')) moth();
  }
}
let surface, observatory, disabled=false, generation=0;
const scripts=new Map();
function loadScript(src) {
  // Classic local scripts also work with the opaque origin of a file:// preview.
  if (!scripts.has(src)) scripts.set(src,new Promise((resolve,reject)=>{
    const script=document.createElement('script'); script.src=src;
    script.onload=resolve; script.onerror=()=>reject(new Error('Could not load '+src)); document.head.append(script);
  }));
  return scripts.get(src);
}
function illustrated(error) {
  console.warn('Using the illustrated route:',error.message);
  ++generation; disabled=true; observatory=null; surface=null; showIllustration();
  if (inspection && !dialog.open && !panel.firstElementChild) refresh(); // Finish or cancel interrupted travel.
}
async function syncScene() {
  const token=++generation;
  const kind=screen==='planet' ? 'garden' : screen==='skills' ? 'belt' : variant==='house' ? 'study' : 'atlas';
  const name=kind==='atlas' || kind==='belt' ? 'space' : kind;
  if (observatory && NightVisits[{space:'buildSpace',garden:'buildGarden',study:'buildStudy'}[name]]) {showScene(kind); return;}
  observatory?.suspend(); showIllustration();
  if (disabled) return;
  try {
    if (!surface) {
      // Probe the very context Three will use, not just the presence of a WebGL global.
      const canvas=document.createElement('canvas'), options={alpha:false,antialias:true,stencil:true,powerPreference:'low-power'};
      const context=canvas.getContext('webgl2',options) || canvas.getContext('webgl',options);
      if (!context) {disabled=true;return;}
      surface={canvas,context};
    }
    await Promise.all([loadScript('vendor/three.min.js').then(()=>loadScript('observatory.js')),loadScript(`scenes/${name}.js`)]);
    if (token!==generation || inspection || dialog.open) return;
    observatory ||= NightVisits.openObservatory({host:el('main'),state:sceneState,pick:selectObject,onFailure:illustrated,surface});
    showScene(kind);
  } catch (error) {
    if (token===generation) {if (observatory) observatory.fail(error); else illustrated(error);}
  }
}
// If someone starts using an illustrated route while scripts are in transit,
// keep that surface for this visit. A later navigation can reuse cached scripts.
for (const event of ['pointerdown','keydown','click','wheel']) addEventListener(event,()=>{if (!viewer) ++generation;},{capture:true,passive:true});
function boot() {
  window.NightVisits = {};
  const labels = document.createElement('div'); labels.id='belt-labels'; labels.setAttribute('aria-hidden','true'); belt.prepend(labels);
  setMotion(!reduced.matches); render();
}
boot();
