// Two histories share one camera. The foreground comparison owns a separate pointer.
'use strict';
const $ = (id) => document.getElementById(id),
  body = document.body,
  scene = $('scene'),
  art = $('art'),
  feature = $('feature'),
  moss = $('moss'),
  book = $('book'),
  album = $('album'),
  ctx = art.getContext('2d', { alpha: false }),
  reduce = matchMedia('(prefers-reduced-motion: reduce)');
const illustrated = new URLSearchParams(location.search).get('quality') === 'illustrated';
if (illustrated) {
  body.dataset.quality = 'illustrated';
  if (window.NightStudio) delete window.NightStudio;
}
const imgs = {};
async function illustrations() {
  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    // The later plates have Moss in the original dry basin, not the trough.
    script.src = revised() || visitSquare ? '../worlds/assets/night/studio-square.js' : '../worlds/assets/night/wellspring.js';
    script.onload = resolve;
    script.onerror = () => reject(new Error('Missing Wellspring artwork'));
    document.head.append(script);
  });
  // Old illustrated editions also contain retired approach views. Don't decode those.
  await Promise.all(['square0', 'square1', 'toy0', 'toy1'].map(key => new Promise((resolve, reject) => {
    const art = wellspringArt[key];
    const image = new Image();
    image.onload = resolve;
    image.onerror = () => reject(new Error('Missing Wellspring illustration ' + key));
    imgs[key] = image;
    image.src = art.img;
  })));
  // Only the visit needs to lift Moss off either plate. Leave the earlier
  // illustrated walkthrough and the Studio comparison on their own art.
  if (visitSquare) for (const side of [0,1]) {
    const key = 'square' + side;
    imgs[key] = visitSquare.illuminate(imgs[key], side);
  }
}
const clamp = (n) => Math.min(1, Math.max(0, n)),
  ease = (t) => t * t * (3 - 2 * t);
const states = ['market', 'ruins'];
let W,
  H,
  dpr,
  ready = false,
  quiet = false,
  choice = 0,
  p = 0,
  paused = reduce.matches || new URL(location.href).searchParams.get('motion') === 'off',
  clock = 0,
  last = 0,
  raf = 0,
  anim = null,
  drag = null;
function layout() {
  if (!ready) return;
  const r = $('main').getBoundingClientRect();
  W = r.width;
  H = r.height;
  if (!W || !H) return;
  if (body.dataset.renderer === 'illustration') {
    dpr = Math.min(devicePixelRatio || 1, 2, 2304 / Math.max(W, H));
    art.width = Math.round(W * dpr);
    art.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  court.resize();
  paint();
}
function paint() {
  if (ready && W) court.draw();
}
function frame(now) {
  raf = 0;
  if (document.hidden || paused || !ready || book.open || album.open) return window.NightQuality?.reset();
  const resized = body.dataset.renderer === 'webgl' && NightQuality.sample(now);
  if (resized) court.resolution();
  // Let the lens follow scroll at display cadence; keep ambient animation capped.
  if (resized || !last || now - last >= 32 || anim ||
      (window.NightStudio && !NightStudio.original && court.moving)) {
    if (!visitSquare?.frozen()) clock += last ? Math.min(68, Math.max(0, now - last)) * 0.001 : 0;
    last = now;
    if (anim) {
      const f = clamp((now - anim.start) / anim.duration);
      if (f >= 1) complete();
      else render(anim.from + (anim.to - anim.from) * ease(f));
    } else paint();
  }
  wake();
}
function wake() {
  if (!raf && !paused && ready && !document.hidden && !album.open && !book.open &&
      (body.dataset.renderer === 'webgl' || anim))
    raf = requestAnimationFrame(frame);
}
function pausedState(value) {
  window.NightQuality?.reset();
  paused = value;
  body.classList.toggle('paused', paused);
  $('motion').title = paused ? 'Resume motion' : 'Pause motion';
  $('motion').setAttribute('aria-label', $('motion').title);
  const target = new URL($('telescope').href);
  if (illustrated) target.searchParams.set('quality', 'illustrated');
  else window.NightQuality?.carry(target);
  if (new URLSearchParams(location.search).get('controls') === 'classic') target.searchParams.set('controls', 'classic');
  if (paused && !reduce.matches) target.searchParams.set('motion', 'off');
  else target.searchParams.delete('motion');
  $('telescope').href = target.href;
  if (paused) {
    cancelAnimationFrame(raf);
    raf = 0;
    if (anim) complete();
  } else {
    last = 0;
    wake();
  }
}
function hide(on) {
  quiet = on;
  body.classList.toggle('quiet', on);
  for (const el of document.querySelectorAll('.ui')) el.inert = on;
  (on ? $('main') : $('hide')).focus({ preventScroll: true });
}
const revised = () => !!window.NightStudio && !NightStudio.original;
const originalHelp = $('object-help').textContent;
function describe() {
  if (visitSquare) {
    scene.hidden = $('town').hidden = false;
    visitSquare.describe();
    return;
  }
  $('object-help').textContent = revised() ? 'Pick the bear to follow Nell’s story, or open Story wiki to meet the sisters.' : originalHelp;
  $('story-wiki').hidden = !revised();
  body.dataset.view = states[choice];
  scene.hidden = false;
  $('town').hidden = false;
  const comparing = p > 0 && p < 1;
  $('picture').textContent = comparing
    ? 'Wellspring in two histories. The market is open on the left. On the right, war has left the same square in ruins.'
    : revised() ? choice
      ? 'The eastern peak is gone. Moss lies on his back on the rubble in the dry fountain. A trail of cotton leads back to the toy stall.'
      : 'Two snowy peaks rise behind the market. A bear in a red scarf sits on the toymaker’s counter.'
    : choice
      ? 'The eastern peak is gone. Rubble fills the square. A torn bear floats in a pool by the ruined toy stall. A red jug sits on the broken fountain.'
      : 'Two snowy peaks rise behind the market. A bear in a red scarf sits on the toymaker’s counter. A red clay jug rests on the rim of the fountain.';
  const title = comparing ? 'Two histories' : choice ? 'The ruins' : 'The market';
  document.title = title + ' · Betwixt and Between';
  $('announce').textContent = document.title;
  $('title').textContent = title;
  feature.title = revised() ? 'Story wiki' : choice ? 'Trace the jug' : 'Meet the sisters';
  feature.setAttribute('aria-label', feature.title);
  $('change').querySelector('span').textContent = choice ? 'See the market' : 'See the ruins';
}
// The original walkthrough keeps its deep links, including the old #flood.
function historyTo(name, mode = 'replaceState') {
  const url = new URL(location.href);
  url.searchParams.delete('split');
  url.hash = name;
  if (location.href !== url.href) history[mode]({ name }, '', url);
}
function readHistory() {
  if (visitSquare) return;
  if (location.hash === '#flood') historyTo('ruins');
  const side = states.indexOf(location.hash.slice(1));
  choice = Math.max(0, side);
  p = side < 0 || new URL(location.href).searchParams.get('split') === '50' ? .5 : choice;
}

function render(n) {
  p = clamp(n);
  paint();
}
function complete(cancelled = false) {
  const source = anim?.source;
  if (anim && !cancelled) choice = anim.to;
  anim = null;
  p = choice;
  historyTo(states[choice]);
  describe();
  paint();
  // The moving split hides the controls. Restore only focus lost to that
  // transition, not focus the visitor has since moved to another control.
  if (source && !quiet && document.activeElement === body) source.focus({ preventScroll: true });
}
function settle(to) {
  const dist = Math.abs(p - to);
  const source = document.activeElement === $('change') ? $('change') : pull;
  anim = { start: performance.now(), from: p, to, source, duration: 195 + dist * 1160 };
  if (paused || dist < 0.004) complete();
  else wake();
}
function toggle() {
  if (visitSquare) return boundary(p === .5 ? 1 : p === 1 ? 0 : .5);
  settle(1 - (anim?.to ?? choice));
}
window.onhashchange = () => {
  if (story !== storyRoute()) return location.reload();
  if (!ready) return;
  if (album.open) album.close();
  if (book.open) book.close();
  if (quiet) hide(false);
  anim = drag = null;
  body.classList.remove('looking');
  readHistory();
  describe();
  paint();
};
$('motion').onclick = () => pausedState(!paused);
$('hide').onclick = () => hide(true);
$('change').onclick = toggle;
const people = [
  { id: '7', name: 'Lina', type: 'Character' },
  { id: '8', name: 'Nell', type: 'Character' },
  { id: '12', name: 'Wellspring', type: 'Place' },
  { id: '15', name: 'The talks at the pass', type: 'Event' },
];
const notes = {
  7: [
    'Nell’s big sister taught her to sew. They keep a tin of spare buttons on the sill, sorted by colour.',
    '[[#8]] · [[#12]]',
  ],
  8: [
    'Nell saved three copper coins for the bear at the market. She named him Moss before she had the first coin.',
    '[[#7]] · [[#15]]',
  ],
  12: [
    'The road between the twin peaks leads straight to the market. The toymaker sets up on the west side of the fountain.',
    '[[#15]] · [[#7]]',
  ],
  15: [
    'Both towns claim the pass. If they agree to share it, the market reopens. If either walks away, the siege of Wellspring begins.',
    '[[#12]] · [[#8]]',
  ],
};
const linked = (raw) => Wiki.parseWikiLinks(raw, people).filter((s) => s.kind === 'link');
function paper(name, label, opener) {
  const wasPortrait = book.classList.contains('portrait');
  for (const el of book.querySelectorAll('section')) el.hidden = el.id !== name;
  $('label').textContent = label;
  book.classList.toggle('intro', name === 'intro');
  book.classList.toggle('portrait', name === 'tale');
  if (!book.open) {
    opener.focus({ preventScroll: true });
    book.showModal();
  } else book.querySelector('.close').focus({ preventScroll: true });
  book.scrollTop = 0;
  if (wasPortrait && name !== 'tale') paint();
}
function tellStory(next) {
  $('truce').setAttribute('aria-pressed', next === 0);
  $('war').setAttribute('aria-pressed', next === 1);
  $('event').textContent = next
    ? `The talks fail. War brings down the eastern peak. Nell finds Moss ${revised() ? 'face up on the rubble in the dry fountain' : 'in the water'}, one ear gone.`
    : 'The two towns agree to share the pass. On the first market day, Nell brings three copper coins to the toymaker.';
  $('memory').textContent = next
    ? '“I knew him by his scarf. I’ll give him one of my coat buttons for an eye.”'
    : '“He gave me an extra scarf. What if I have to wash the first one?”';
  choice = next;
  complete();
}
function followBear(event) {
  if (anim) complete();
  paper('tale', 'Moss · Nell’s bear', event.currentTarget);
  tellStory(choice);
}
$('war').onclick = () => tellStory(1);
$('truce').onclick = () => tellStory(0);
$('seeNell').onclick = () => entry('8');
$('readMoss').onclick = $('inspect').onclick = followBear;
function linkButton(link, kind) {
  const el = document.createElement(link.entity ? 'button' : 'span');
  el.textContent = link.entity ? link.name : 'No match';
  if (link.entity) {
    el.dataset.id = link.entity.id;
    el.onclick = () => entry(link.entity.id);
    if (kind) {
      const type = document.createElement('span');
      type.textContent = link.entity.type + ' →';
      el.append(type);
    }
  }
  return el;
}
function entry(id, opener) {
  const obj = people.find((e) => e.id === id),
    [text, rels] = notes[id];
  paper('entry', 'Wellspring · Story wiki', opener);
  $('entity').textContent = obj.name;
  $('kind').textContent = obj.type;
  $('description').textContent = text;
  $('related').replaceChildren(...linked(rels).map((l) => linkButton(l, true)));
  $('journal').textContent = people[0].name + '’s journal';
  if (!opener) $('entity').focus({ preventScroll: true });
}
function rename(name) {
  people[0].name = name;
  for (const i of ['lina', 'mira']) $(i).setAttribute('aria-pressed', $(i).textContent === name);
  const [a, b] = linked('[[Lina]] and [[#7]]');
  $('byName').replaceChildren(linkButton(a));
  $('byID').replaceChildren(linkButton(b));
  $('finding').textContent = a.entity
    ? 'Both links open Lina’s entry. Try renaming her Mira.'
    : 'Only the ID link still finds Mira. Open it, or look her up in the market.';
}
function inspect(event) {
  if (anim) complete();
  if (!choice) entry('7', event.currentTarget);
  else {
    paper('test', 'Engineering · Wiki links', event.currentTarget);
    $('mechanism').hidden = true;
    $('source').setAttribute('aria-expanded', 'false');
    rename(people[0].name);
  }
}
$('story-wiki').onclick = inspect;
$('lina').onclick = () => rename('Lina');
$('mira').onclick = () => rename('Mira');
$('source').onclick = () => {
  $('mechanism').hidden = !$('mechanism').hidden;
  $('source').setAttribute('aria-expanded', !$('mechanism').hidden);
  if (!$('mechanism').hidden) $('mechanism').scrollIntoView({ block: 'nearest' });
};
$('about').onclick = () => {
  if (anim) complete();
  paper('intro', 'Project details', $('about'));
};
$('journal').onclick = () => {
  paper('diary', 'Wellspring · Journal');
  $('signature').textContent = people[0].name + '’s journal';
  $('quote').textContent = choice
    ? '“Nell took the last button off her good coat. At least she left me the needle.”'
    : '“Nell asked the toymaker for a second scarf. She said the bear would need one for wash day.”';
  $('diaryNote').textContent = choice
    ? 'We made it to the hills before dark. She carried Moss the whole way.'
    : 'He cut it from the same piece of red wool.';
};
$('readAgain').onclick = () => entry('7');
const screens = [
  [
    'Wiki',
    '../worlds/assets/night/wellspring-wiki.webp',
    'Mara Vale’s entry links to her sister Nell and to Highbridge. The Copy Wiki link command gives writers a link that survives a rename.',
  ],
  [
    'Story Graph',
    '../worlds/assets/night/wellspring-graph.webp',
    'The same sisters appear here as a connection. Follow the edges from Mara to Ivo, then from Ivo to the Citadel.',
  ],
  [
    'Timeline',
    '../worlds/assets/night/wellspring-timeline.webp',
    'The playhead is at Highbridge. Look along Ivo’s row to see when he first appears, one scene before the rockslide.',
  ],
  [
    'Whiteboard',
    '../worlds/assets/night/wellspring-whiteboard.webp',
    'Character cards, scene art and notes share one board. A card links back to the character’s original entry.',
  ],
];
// The same playhead position in two authored drafts of Wellspring. These
// are captures of the app's Timeline, not an automatic branching feature.
const histories = [
  [
    'Timeline',
    '../worlds/assets/night/wellspring-truce.webp',
    'Truce: Nell returns on market day. At “The red scarf,” her row overlaps the toymaker’s. She buys Moss.',
  ],
  [
    'Timeline',
    '../worlds/assets/night/wellspring-war.webp',
    'War: the siege replaces market day. Nell returns a scene later, after the peak falls. The toymaker is gone when she finds Moss.',
  ],
];
const originalNote = $('album-note').innerHTML;
let which = 0,
  set = [];
function zoom(on) {
  $('enlarge').setAttribute('aria-pressed', on);
  $('zoom').textContent = on ? 'Fit image' : 'Actual size';
  $('enlarge').setAttribute('aria-label', on ? 'Fit screenshot' : 'Enlarge screenshot');
  const box = document.querySelector('.screen');
  box.scrollTo(0, 0);
}
function page(i) {
  which = (i + set.length) % set.length;
  const [title, img, caption] = set[which];
  if (set === histories && which !== choice) tellStory(which);
  $('screenTitle').textContent = title;
  $('capture').src = img;
  $('capture').alt = title + ' screenshot. ' + caption;
  $('caption').textContent = caption;
  $('count').textContent = set === histories ? (which ? 'War' : 'Truce') : `${which + 1} of ${set.length}`;
  zoom(false);
  album.scrollTop = 0;
}
function show(opener, whichSet) {
  if (anim) complete();
  set = whichSet;
  $('album-note').innerHTML = set === histories
    ? 'Wellspring · Two sample drafts in the app’s Timeline. Use the arrows to compare the same scene.'
    : originalNote;
  opener.focus({ preventScroll: true });
  page(set === histories ? choice : 0);
  album.showModal();
}
$('real').onclick = (e) => show(e.currentTarget, screens);
$('timeline').onclick = (e) => show(e.currentTarget, histories);
$('readWiki').onclick = (e) => show(e.currentTarget, screens.slice(0, 2));
$('seeTime').onclick = (e) => show(e.currentTarget, screens.slice(2));
$('prev').onclick = () => page(which - 1);
$('next').onclick = () => page(which + 1);
$('zoom').onclick = $('enlarge').onclick = () => zoom($('enlarge').getAttribute('aria-pressed') !== 'true');
for (const el of [book, album]) {
  el.querySelector('.close').onclick = () => el.close();
  el.onclick = (e) => {
    let r = el.getBoundingClientRect();
    if (
      e.target === el &&
      (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    )
      el.close();
  };
  el.onclose = () => {
    if (el === book && !book.open && book.classList.contains('portrait')) {
      book.classList.remove('portrait');
      paint();
    }
    last = 0;
    wake();
  };
}
// Both versions of the town share a camera. Only the scissor boundary moves
// when comparing histories; neither the route nor the view resets.
function createCourt() {
  const canvas = $('depth'),
    pull = $('pull'),
    cut = $('cut');
  let T, space, passage, sheets;
  let gpu,
    turn = 0,
    tilt = 0,
    offset,
    live = false;
  async function init() {
    if (illustrated) return flat('requested');
    T = window.THREE;
    if (!T || !window.NightQuality || !window.buildWellspring || !window.createMoss || !window.createPassage) return flat('assets');
    if (window.NightStudio && (!NightStudio.wellspring || !NightStudio.fountain)) return flat('assets');
    try {
      const gl = NightQuality.context(canvas);
      if (!gl) return flat('webgl-unavailable');
      // Only the live story builds a shelf in both histories. Its illustrated
      // buttons don't need the models or their fabric swatch.
      if (visitSquare) {
        if (!visitSquare.perch) return flat('assets');
        await Promise.all([loadSquareScript('visits/textiles'), loadSquareScript('visits/props')]);
        if (typeof NVPerch.textiles !== 'function' || typeof NVPerch.model !== 'function') return flat('assets');
        await NVPerch.ready;
        if (gl.isContextLost()) return flat('context-lost');
      }
      gpu = new T.WebGLRenderer({ canvas, context: gl });
      gpu.debug.onShaderError = (gl, program, vs, fs) => {
        throw Error('Shader Error: ' + gl.getShaderInfoLog(fs) + gl.getShaderInfoLog(vs));
      };
      space = window.buildWellspring(T, gpu, !!visitSquare, true);
      if (space.prepare) {
        await space.prepare();
        if (gl.isContextLost()) return flat('context-lost');
      }
      if (visitSquare) {
        if (!space.keepsakes) return flat('assets');
        visitSquare.attach(T, space);
      }
      passage = window.createPassage(T, {
        host: $('main'),
        enabled: () => live && ready && !drag && !book.open && !album.open && !visitSquare?.reading(),
        wake: () => paused ? paint() : wake(),
        resetLook: () => { focusLens(); turn = tilt = 0; },
        turn: (dir) => look(turn + 0.26 * dir, tilt),
      });
      live = true;
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        flat('context-lost');
        paint();
      });
      body.dataset.renderer = 'webgl';
    } catch (e) {
      if (gpu) console.error(e);
      flat('initialization');
    }
  }
  function flat(reason='render') {
    if (body.dataset.graphicsError) return;
    const resume = ready && !anim && !drag;
    body.dataset.graphicsError = reason;
    if (visitSquare) {
      visitSquare.perch?.classList.remove('nv-modeled','nv-away');
      visitSquare.detach();
    }
    live = false;
    passage?.dispose();
    passage = null;
    space = null;
    gpu?.dispose();
    gpu = null;
    canvas.hidden = true;
    $('retry-3d').hidden = reason==='requested';
    $('loading').hidden = false;
    ready = false;
    body.dataset.renderer = 'loading';
    return illustrations().then(() => {
      body.dataset.renderer = 'illustration';
      enterView(resume);
    }).catch(loadFailed);
  }
  function resize() {
    if (live) {
      resolution();
      const route = space.route(W / H);
      if (visitSquare) route.inspect = visitSquare.inspection;
      passage.set(route, false);
    }
    offset = Math.max(27, Math.min(52, W * 0.045));
  }
  function resolution() {
    const ratio = NightQuality.ratio(W,H);
    gpu.setSize(Math.round(W * ratio), Math.round(H * ratio), false);
  }
  function illustratedSquare(at) {
    if (book.open && book.classList.contains('portrait')) {
      const area = portraitArea(), image = imgs['toy' + choice];
      const scale = Math.min(area.w / (image.width * .75), area.h / (image.height * .8));
      const w = image.width * scale, h = image.height * scale;
      ctx.fillStyle = '#090e15';
      ctx.fillRect(0, 0, W, H);
      ctx.drawImage(image, area.x - w / 2, area.y - h / 2, w, h);
      return;
    }
    const {width, height} = imgs.square0;
    const framing = visitSquare ? (W < H ? 1 : 1.25) : (W < H ? 1.12 : 1.46);
    const zoom = Math.max(W * 1.045 / width, H * framing / height);
    const w = width * zoom, h = height * zoom;
    const x = (W - w) / 2 - turn * Math.min((w - W) / 2, w * .32);
    const y = (H - h) / 2 + tilt * Math.min((h - H) / 2, h * .15);
    if (visitSquare) {
      const point = (key, side) => {
        // Positions measured on the 1600 x 1000 square. The story adds
        // the ferryman's jug on the right side of the front coping.
        const [u, v] = key === 'jug' ? [.534,.642] : wellspringArt['square' + side][key];
        return [x + u * w, y + v * h];
      };
      const sheets = visitSquare.place(W, H, point, null, zoom, at);
      for (const sheet of sheets) {
        ctx.save();
        ctx.beginPath();
        const start = Math.round(W * sheet.left);
        ctx.rect(start, 0, Math.round(W * sheet.right) - start, H);
        ctx.clip();
        ctx.drawImage(imgs['square' + Number(sheet.ruined)], x, y, w, h);
        visitSquare.illustrate(ctx, sheet, point, zoom);
        ctx.restore();
      }
      return;
    }
    const {jug, bear} = wellspringArt['square' + choice];
    if (revised()) feature.hidden = true;
    else moveLandmark(feature, x + jug[0] * w, y + jug[1] * h, 65 * zoom, 76 * zoom);
    moveLandmark(moss, x + bear[0] * w, y + bear[1] * h, (choice ? 174 : 113) * zoom, (choice ? 105 : 143) * zoom);
    if (at > 0) ctx.drawImage(imgs.square0, x, y, w, h);
    if (at < 1) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(W * at, 0, W * (1 - at), H);
      ctx.clip();
      ctx.drawImage(imgs.square1, x, y, w, h);
      ctx.restore();
    }
  }
  function moveLandmark(el, x, y, w, h) {
    el.hidden = x < 10 || x > W - 10 || y < 24 || y > H - 24;
    Object.assign(el.style, {
      left: x + 'px',
      top: y + 'px',
      width: Math.max(46, Math.min(w, (W - 6) * 0.6)) + 'px',
      height: Math.max(46, Math.min(h, 2 * (H - y) - 1, 2 * y - 1)) + 'px',
    });
  }
  function seam() {
    const stop = 1 - p,
      pad = offset / W;
    return stop < 0.1
      ? (stop * (pad + 0.1 * (1 - 2 * pad))) / 0.1
      : stop > 0.9
        ? 1 - ((1 - stop) * (pad + 0.1 * (1 - 2 * pad))) / 0.1
        : pad + stop * (1 - 2 * pad);
  }
  function position() {
    let mid = p > 0 && p < 1,
      frac = seam();
    body.classList.toggle('between', mid);
    cut.style.left = frac * W + 'px';
    pull.style.left = offset + (W - offset * 2) * (1 - p) + 'px';
    pull.setAttribute('aria-valuenow', Math.round((1 - p) * 100));
    pull.setAttribute(
      'aria-valuetext',
      p === 0
        ? 'Market'
        : p === 1
          ? 'Ruins'
          : `${Math.round(frac * 100)}% market on the left. Ruins on the right.`,
    );
    if (visitSquare) {
      pull.title = 'Drag to compare, or tap to cycle previews';
      pull.setAttribute('aria-valuetext', `${Math.round(frac*100)}% personal on the left, ${Math.round((1-frac)*100)}% other on the right`);
    } else pull.title = mid ? 'Drag to compare or tap to finish' : 'Drag to compare or tap to switch';
    return frac;
  }
  function portraitArea() {
    const bounds = book.getBoundingClientRect();
    const below = matchMedia('(max-aspect-ratio: 1/1)').matches;
    const w = below ? W : W - bounds.right, h = below ? bounds.top : H;
    return { w, h, x: W - w / 2, y: h / 2 };
  }
  function draw() {
    body.classList.toggle('offset', Math.abs(turn) + Math.abs(tilt) > 0.001);
    const at = position(),
      switching = !!anim && p > 0 && p < 1;
    cut.hidden = switching;
    body.classList.toggle('switching', switching);
    if (live) {
      const portrait = book.open && book.classList.contains('portrait');
      const bear = space.bear(choice);
      if (portrait) bear.portrait(space.camera, W, H, portraitArea());
      else {
        if (space.camera.view?.enabled) space.camera.clearViewOffset();
        passage.frame(space.camera, performance.now(), { motion: !paused }, turn, tilt, !!visitSquare);
      }
      try {
        if (visitSquare) {
          const project = (x, y, z) => {
            const [u, v] = space.project({x, y, z});
            const [, above] = space.project({x, y:y+1, z});
            return [u * W, v * H, Math.abs(above-v)*H];
          };
          const point = (key, side) => {
            const center = key === 'bear' ? space.bear(side).center : space.jugCenter;
            return project(center.x, center.y, center.z);
          };
          // Clipping a hit target must never remove a toy from either history.
          window.NVPerch?.align?.(visitSquare.perch, space.keepsakes[0], space.camera, W, H);
          sheets = visitSquare.place(W, H, point, project, null, at);
        }
        space.render(clock, at, sheets);
      } catch (error) {
        console.error(error);
        flat();
        return paint();
      }
      if (!portrait && !visitSquare) {
        if (revised()) feature.hidden = true;
        else {
          const [x, y] = space.landmark(choice);
          moveLandmark(feature, x * W, y * H, 70, 80);
        }
        const [bx, by] = space.bearLandmark(choice);
        const distance = space.camera.position.distanceTo(bear.center);
        const unit = H / (2 * Math.tan(T.MathUtils.degToRad(space.camera.fov) / 2) * distance);
        moveLandmark(moss, bx * W, by * H, unit * (choice ? 1.12 : .78), unit * (choice ? .71 : .92));
      }
      art.hidden = true;
      canvas.hidden = false;
    } else {
      art.hidden = false;
      canvas.hidden = true;
      illustratedSquare(at);
    }
  }
  function pickShelf(e) {
    if (!e.detail || !live || !visitSquare?.perch || visitSquare.frozen() || visitSquare.reading()) return;
    const bounds=canvas.getBoundingClientRect();
    const x=(e.clientX-bounds.left)/bounds.width, y=(e.clientY-bounds.top)/bounds.height;
    // Use the history actually painted under this point, even during a wipe.
    const sheet=sheets?.find(s=>s.left<=x && x<s.right);
    if (!sheet) return;
    const shelf=space.keepsakes[sheet.ruined ? 1 : 0];
    const ray=new T.Raycaster();
    ray.setFromCamera({x:2*x-1,y:1-2*y},space.camera);
    const action=NVPerch.controlAt(shelf,ray,shelf.parent);
    if (!action) return; // Keep the native padding around the book and telescope.
    const button=visitSquare.perch.querySelector(`[data-${action}]`);
    if (button.contains(e.target)) return;
    e.stopPropagation();
    button.focus({preventScroll:true});
    button.click();
  }
  function focusLens() {
    // Keep the slider's keyboard ownership. A previously inspected object,
    // however, shouldn't narrate itself all the way down the street.
    if (visitSquare && document.activeElement?.matches('#wb-square button')) scene.focus({preventScroll:true});
  }
  function look(a, b) {
    focusLens();
    turn = Math.max(-1, Math.min(1, a));
    tilt = Math.max(-1, Math.min(1, b));
    if (ready) draw();
  }
  return {
    init,
    resize,
    resolution,
    draw,
    pickShelf,
    look,
    get moving() {return live && passage.moving;},
    pose: () => [turn, tilt],
    span: () => W - 2 * offset,
  };
}
const court = createCourt();
function storyRoute() {
  const params = new URLSearchParams(location.search);
  return !!window.NVWellspring && !window.NightStudio && params.get('studio') !== '1' &&
    params.get('controls') !== 'classic' && params.get('split') !== '50' &&
    !['#market', '#ruins', '#flood'].includes(location.hash);
}
const story = storyRoute();
let visitSquare = null;
$('retry-3d').onclick = () => {
  if (['context-lost','initialization','render'].includes(body.dataset.graphicsError)) {
    const retry = new URL(location.href);
    retry.searchParams.set('quality','low');
    location.replace(retry);
  } else location.reload();
};
const pull = $('pull');
let tap = null;
function boundary(value, done = false) {
  if (visitSquare) return render(value);
  anim = null;
  const wasComparing = p > 0 && p < 1;
  p = clamp(value);
  if (done && (p < 0.028 || p > 0.972)) {
    choice = +(p > 0.5);
    complete();
  } else {
    if (wasComparing !== (p > 0 && p < 1)) describe();
    paint();
  }
}
function start(e) {
  tap = null;
  if (!e.isPrimary) {
    cancel();
    return;
  }
  if (!ready || e.button !== 0 || drag) return;
  const el = e.currentTarget;
  el.setPointerCapture(e.pointerId);
  const [x, y] = court.pose();
  drag = { id: e.pointerId, el, x: e.clientX, y: e.clientY, turned: x, raised: y, was: p, moved: false };
  if (el === pull) {
    anim = null;
    pull.focus({ preventScroll: true });
  }
}
function move(e) {
  const d = drag;
  if (!d || e.pointerId !== d.id) return;
  const dx = e.clientX - d.x,
    dy = e.clientY - d.y;
  if (!d.moved && Math.hypot(dx, dy) < 5) return;
  d.moved = true;
  if (d.el === pull) boundary(d.was - dx / court.span());
  else {
    body.classList.add('looking');
    court.look(d.turned - dx / (W * 0.46), d.raised + dy / (H * 0.43));
  }
}
function up(e) {
  if (e.pointerId !== drag?.id) return;
  const d = drag;
  drag = null;
  body.classList.remove('looking');
  if (!d.moved) {
    tap = d.el;
    return;
  }
  if (d.el === pull) boundary(p, true);
}
function cancel() {
  if (!drag) return;
  let d = drag;
  drag = null;
  body.classList.remove('looking');
  if (d.el === pull) boundary(d.was, true);
}
// A pan may begin on a prop. Only an actual tap or a keyboard click should
// reach the story's delegated click handler after the pointer is released.
function bindGesture(el) {
  el.onpointerdown = start;
  el.onpointermove = move;
  el.onpointerup = up;
  el.onlostpointercapture = el.onpointercancel = (e) => {
    if (e.pointerId === drag?.id) cancel();
  };
  el.addEventListener(
    'touchmove',
    (e) => {
      if (
        drag &&
        e.cancelable &&
        e.touches.length === 1 &&
        Math.hypot(e.touches[0].clientX - drag.x, e.touches[0].clientY - drag.y) > 4
      )
        e.preventDefault();
    },
    { passive: false },
  );
  el.onclick = (e) => {
    const valid = e.detail === 0 || tap === el;
    tap = null;
    if (!valid) return e.stopPropagation();
    if (quiet) hide(false);
    else if (el === feature) inspect(e);
    else if (el === moss) followBear(e);
    else if (el === pull) toggle();
    else if (el === scene && e.detail) court.pickShelf(e);
  };
}
for (const el of [scene, feature, moss, pull]) bindGesture(el);
$('toMarket').onclick = () => {
  settle(0);
  pull.focus({ preventScroll: true });
};
$('toRuins').onclick = () => {
  settle(1);
  pull.focus({ preventScroll: true });
};
$('reset').onclick = () => {
  court.look(0, 0);
  scene.focus({ preventScroll: true });
};
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  if (album.open) {
    if ($('enlarge').getAttribute('aria-pressed') === 'false' && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      page(which + (e.key === 'ArrowLeft' ? -1 : 1));
    }
    return;
  }
  if (book.open || !ready || visitSquare?.reading()) return;
  if (visitSquare && e.key.toLowerCase() === 'j' && !quiet && !drag && !e.repeat && !visitSquare.frozen()) {
    e.preventDefault();
    visitSquare.journal();
    return;
  }
  if (e.key === 'Escape') {
    e.preventDefault();
    if (drag) cancel();
    else if (quiet) hide(false);
    else if (anim) complete(true);
    else if (visitSquare?.escape()) return;
    else $('telescope').click();
    return;
  }
  if (e.key.toLowerCase() === 'h') {
    hide(!quiet);
    return;
  }
  if (drag) return;
  if (e.target === pull) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggle();
      return;
    }
    const v = {
      Home: 1,
      End: 0,
      ArrowLeft: p + 0.05,
      ArrowRight: p - 0.05,
      ArrowDown: p + 0.05,
      ArrowUp: p - 0.05,
    }[e.key];
    if (v !== undefined) {
      e.preventDefault();
      boundary(v, true);
    }
    return;
  }
  if (body.dataset.renderer === 'webgl' && ['ArrowUp', 'ArrowDown'].includes(e.key)) return;
  const [x, y] = court.pose(),
    d = {
      ArrowLeft: [x - 0.26, y],
      ArrowRight: [x + 0.26, y],
      ArrowUp: [x, y + 0.26],
      ArrowDown: [x, y - 0.26],
      Home: [0, 0],
    }[e.key];
  if (d) {
    e.preventDefault();
    court.look(...d);
  }
});

reduce.onchange = () => pausedState(reduce.matches);
document.onvisibilitychange = () => {
  window.NightQuality?.reset();
  if (document.hidden) {
    cancelAnimationFrame(raf);
    raf = 0;
  } else {
    last = 0;
    wake();
  }
};
new ResizeObserver(layout).observe(scene.parentElement);
function enterView(resume = false) {
  ready = true;
  $('loading').hidden = true;
  // A renderer swap is not a navigation. Keep the split and open notes.
  if (!resume) readHistory();
  describe();
  layout();
  pausedState(paused);
  window.NVLanding?.finish();
}
function loadFailed(e) {
  window.NVLanding?.finish();
  $('loading').hidden = false;
  $('loading').textContent = 'The images couldn’t load. Try again or return to the telescope.';
  $('retry-3d').textContent = 'Try again';
  $('retry-3d').hidden = false;
  console.error(e);
}
// Use classic scripts for file: visits. Check registrations at the point of
// use: an empty response fires load, and missing assets can still open in 2D.
function loadSquareScript(name) {
  return new Promise(resolve => {
    const script = document.createElement('script');
    script.src = `../worlds/${name}.js`;
    script.onload = script.onerror = resolve;
    document.head.append(script);
  });
}
async function loadPress() {
  if (!window.NightStudio) return;
  const files = ['proof','tailor','tabby','folk','square','fountain','wellspring'];
  await Promise.all(files.map(name => loadSquareScript(`studio/${name}`)));

  addEventListener('night:edition',()=>{
    describe();
    if(book.open && book.classList.contains('portrait')) tellStory(choice);
    else paint();
    pausedState(paused);
  });
}
// Carry the choice even if the visitor leaves before the pictures arrive.
pausedState(paused);
const depthScripts = illustrated ? [] : ['vendor/three.min','roam','scenes/moss','scenes/wellspring'];
Promise.all([document.fonts.ready, loadPress(), story && loadSquareScript('visits/perch'),
  ...depthScripts.map(loadSquareScript)]).then(async () => {
  if (story) {
    visitSquare = window.NVWellspring({
      paint, motion: () => !paused, wipe(value) { p = value; paint(); },
    });
    for (const el of document.querySelectorAll('#wb-square button[data-do]')) bindGesture(el);
    visitSquare.perch?.addEventListener('click', court.pickShelf, true);
  }
  await court.init();
  if (body.dataset.renderer === 'webgl') enterView();
}).catch(loadFailed);