// Atlas and House share local scene navigation and accessible HTML controls.
// A lazy-loaded observatory supplies depth; the illustrated route remains
// usable without WebGL (including file:// previews).
'use strict';

const el = id => document.getElementById(id);
const art = el('art'), stage = el('stage'), plate = el('plate'), pins = el('pins');
const panel = el('panel'), dialog = el('workshop');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-aspect-ratio: 1/1)');
// The URL wins even if the shared graphics helper is missing or predates this mode.
const requestedQuality = new URLSearchParams(location.search).get('quality');
const illustrated = requestedQuality === 'illustrated';
if (illustrated) {
  document.body.dataset.quality = 'illustrated';
  if (window.NightStudio) delete window.NightStudio;
}

const EMAIL = 'jason.zeng@pursuit.org';
const PROJECT_CUES = {
  planet:'Pixel animation', soilsense:'Crop planning', popengine:'Event permits',
  betwixt:'Story mapping', renshuu:'Japanese practice',
};
const STUDY_STOPS = [['explore','Projects'],['personal','About me'],['resume','Résumé'],['contact','Contact']];
if (window.NVLoft) STUDY_STOPS.push(['library','Project books']);
// Each still is rendered with its own camera. Anchors are the label center x,
// top y and clickable height above it, as percentages of the uncropped still.
const HOME_FRAMES = [
  {max:.61, suffix:'-tall', aspect:390/844, anchors:{
    explore:[52.3,45.3,13],personal:[27.2,71.6,8],resume:[48.9,81,5],contact:[84.3,62.8,9],
    planet:[65.5,21.8,10],soilsense:[75,43.9,9],popengine:[22.5,33,6],betwixt:[33.3,56.6,7],renshuu:[72.6,77.9,7],
  }},
  {max:1, suffix:'-tablet', aspect:800/1000, anchors:{
    explore:[51.3,45.3,13],personal:[36.8,71.6,8],resume:[49.3,81,5],contact:[69.8,62.8,9],
    planet:[51.5,31.3,15],soilsense:[76.5,50.7,13],popengine:[23,43.7,9],betwixt:[32.5,68,11],renshuu:[73.5,80.3,11],
  }},
  {max:1.5, suffix:'-book', aspect:1072/800, anchors:{
    explore:[47.6,46.4,19],personal:[26.4,76.3,12],resume:[69.6,84.8,8],contact:[74.6,66.2,19],
    planet:[51,32.3,22],soilsense:[77.3,43.5,19],popengine:[35.5,51.1,13],betwixt:[53.7,72.6,15],renshuu:[78.9,77.6,15],
  }},
  {max:1.95, suffix:'', aspect:1440/810, anchors:{
    explore:[47.9,45.8,20],personal:[27.7,83.3,12],resume:[69.3,93.8,8],contact:[72,69.3,20],
    planet:[51.5,32.3,22],soilsense:[77.7,43.5,19],popengine:[36.3,51.1,13],betwixt:[54.3,72.6,15],renshuu:[80.1,77.6,15],
  }},
  {max:Infinity, suffix:'-wide', aspect:1728/768, anchors:{
    explore:[48.3,45.8,20],personal:[32.4,83.3,12],resume:[65.3,93.5,8],contact:[67.4,69.3,20],
    planet:[51.8,32.3,22],soilsense:[78,43.5,19],popengine:[36.9,51.1,13],betwixt:[54.6,72.6,15],renshuu:[80.9,77.6,15],
  }},
];
const RESUME = '../assets/resume.pdf';

const STUDY_ALT = 'Lamplit attic study at night: a brass telescope before a circular window overlooking a mountain lake, a wooden radio, Korpokkur and Chocorpokkur plushies beside the journal, and a platypus plush by the coffee and résumé.';

// Only places have URLs. Inspecting an object, turning and editing stay local.
function viewName(variant, screen) {
  if (screen === 'relay') return 'relay';
  if (screen === 'planet') return 'doodle-do';
  if (projectFor(screen)) return screen;
  return variant === 'house' ? 'attic' : 'chart';
}

function setView(url, variant, screen) {
  url.searchParams.delete('street');
  const name = viewName(variant, screen);
  if (name) url.searchParams.set('view', name); else url.searchParams.delete('view');
}

function readRoute() {
  const url = new URL(location.href);
  if (url.searchParams.get('view')==='relay') {
    if (window.NVLoft?.unlocked) return {variant:'house',screen:'relay'};
    setView(url,'house','home');
    try {history.replaceState(null,'',url);} catch { /* file:// may block URL changes. */ }
  }
  const legacy = /^#(atlas|house)\/(home|planet|skills)$/.exec(url.hash);
  const retired = url.searchParams.get('view') === 'skills';
  if (legacy || retired) {
    if (!legacy || legacy[2] === 'skills') setView(url, 'atlas', 'home');
    else setView(url, legacy[1], legacy[2]);
    url.hash = '';
    try { history.replaceState(history.state, '', url); }
    catch (e) {
      if (location.protocol !== 'file:' || e.name !== 'SecurityError') throw e;
      location.replace(url.href);
    }
  }
  const view = url.searchParams.get('view');
  if (projectFor(view)) return {variant:'atlas',screen:view};
  if (!view || view === 'attic') return {variant:'house', screen:'home'};
  return {variant:'atlas', screen: view === 'doodle-do' ? 'planet' : 'home'};
}
let {variant, screen} = readRoute();
let inspection = null, asset, focusView;

let viewer = null, motion = !reduced.matches;
let moonlit = false, windowShadow = true;
let layer = .52, step = 0;

function showRoute(v, place, returnTo) {
  dismiss(false);
  const sameField = (screen==='soilsense' && place==='survey') || (screen==='survey' && place==='soilsense');
  if (!sameField) step = 0;
  variant = v; screen = place; layer = .52;
  render(returnTo);
}

// Twin Peaks has its own camera, two histories and deep links within the square.
// Use normal document navigation so it can release the chart's WebGL context.
function storyPage(page) {
  const url = new URL(page, location.href);
  if (new URL(location.href).searchParams.get('controls')==='classic') url.searchParams.set('controls','classic');
  if (!illustrated && window.NightQuality) NightQuality.carry(url);
  else if (['illustrated','low','balanced','high'].includes(requestedQuality)) url.searchParams.set('quality',requestedQuality);
  if (!motion && !reduced.matches) url.searchParams.set('motion','off');
  if (['#market','#flood','#ruins'].includes(location.hash)) url.hash=location.hash;
  return url;
}
function visit(v, place, returnTo) {
  const page=projectFor(place)?.page;
  if (page) {
    history.replaceState({returnTo:place},'');
    const target=storyPage(page);
    window.NVLanding?.carry(target);
    location.assign(target);
    return;
  }
  const url = new URL(location.href);
  setView(url, v, place);
  navigate(url,v,place,returnTo);
}
function navigate(url,v,place,returnTo) {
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
  if (next.screen === 'soilsense' && screen === 'survey') source='survey';
  if (next.screen === 'renshuu' && screen === 'renshuu') source='walk';
  showRoute(next.variant, next.screen, source);
});

function layout() {
  if (Nightfall.world) {Nightfall.pose();return;}
  const width=stage.clientWidth, height=stage.clientHeight;
  if (!width || !height) return;
  const frame=screen==='home' && HOME_FRAMES.find(f=>width/height<=f.max);
  const aspect=frame ? frame.aspect : 1024/576;
  const w=frame ? Math.max(width,height*aspect) : Math.min(width,height*aspect);
  const h=w/aspect;
  const src='assets/'+asset+(frame ? frame.suffix : '')+'.webp';
  if (!viewer && document.body.dataset.graphicsError && art.getAttribute('src')!==src) art.src=src;
  plate.style.width=w+'px'; plate.style.height=h+'px';
  if (frame) {
    // The plate is centered and clipped by the stage. Keep labels within the
    // visible crop, including the résumé on a short landscape screen.
    plate.style.setProperty('--film',h/100+'px');
    for (const button of pins.children) {
      const [x,y,reach]=frame.anchors[button.dataset.to] || NVLoft.spot(button.dataset.to,HOME_FRAMES.indexOf(frame));
      const margin=((w-width+button.offsetWidth)/2+3)*100/w;
      const bottom=((h+height)/2-button.offsetHeight-2)*100/h;
      button.style.left=Math.min(100-margin,Math.max(margin,x))+'%';
      button.style.top=Math.min(bottom,y)+'%';
      button.style.setProperty('--reach',reach);
    }
  }
  if (focusView && !viewer) focusOn(...focusView);
}

function background(name, description) {
  asset = name;
  art.alt = description;
  layout();
}

function pin(label, x, y, w, h, to, { side = '' } = {}) {
  const b = document.createElement('button');
  b.className = 'pin' + (side ? ' ' + side : '');
  b.dataset.to = to;
  const caption = document.createElement('span');
  caption.textContent = label;
  if (PROJECT_CUES[to]) {
    const cue = document.createElement('small');
    cue.className = 'destination-kind';
    cue.textContent = PROJECT_CUES[to];
    caption.append(cue);
    if (window.NVPerch?.visited(to)) b.setAttribute('aria-description','Visited this session');
  }
  b.append(caption);
  b.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`;
  b.onclick = e => selectObject(to, undefined, e.detail === 0);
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
  if (id==='remix' && window.NVVisits?.active) return NVVisits.active.primary();
  if (id==='library') return NVLoft.books();
  if (id==='hatch') return NVLoft.descend();

  const source = (Nightfall.world ? el('visit-caption') : pins).querySelector(`[data-to="${id}"]`);
  if (!source) return;

  const travel = ['explore','planet'].includes(id) || !!projectFor(id);
  const current = inspection = {id, source, immediate, transform:plate.style.transform, origin:plate.style.transformOrigin};
  const main = el('main');
  main.dataset.inspection = id;
  main.classList.add('inspecting');
  main.classList.toggle('fast-transition', immediate);


  pins.inert = true; el('turn').inert = true;
  if (!travel) {
    if (Nightfall.world) Nightfall.open(id);
    else if (projectFor(screen)) projectNote(id); else SHEETS[id]();
    // The page is usable immediately. The view behind it settles on the prop.
    if (variant==='house' && (id==='contact' || id==='resume')) viewer?.inspect(id,()=>{});
    if (!dialog.open) el('sheet-title').focus({preventScroll:true});
    return;
  }
  el('cancel-flight').hidden = false;
  el('cancel-flight').focus({preventScroll:true});
  const preview=motion && !immediate && !window.NightStudio && variant==='atlas' && !document.body.dataset.graphicsError &&
    !new URL(location.href).searchParams.has('controls') && window.NVLanding?.prepare(id);
  if (preview && viewer) main.style.setProperty('--arrival-photo',`url("${NVLanding.source(id)}")`);
  const arrive = () => {
    if (inspection !== current || current.closing) return;
    if (id === 'explore') {switchEntrance('atlas'); return;}
    if (preview && motion) preview();
    visit('atlas',id);
  };
  if (viewer) {
    // Start fetching only the selected world during the approach. A cancelled
    // flight may warm the cache, but only the destination can mount a scene.
    if (motion && !immediate) {
      if (id==='explore') {
        loadHome('atlas',true).catch(()=>{});
        document.fonts?.load('italic 500 18px Newsreader').catch(()=>{});
      } else warmWorld(id);
    }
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
  closeMedia();
  if (Nightfall.world && current.id==='remix') Nightfall.stop();
  el('cancel-flight').hidden = true;
  panel.replaceChildren();
  focusView = null;
  plate.style.transformOrigin = origin; plate.style.transform = transform;
  const finish = () => {
    if (inspection !== current) return;
    inspection = null;
    delete main.dataset.inspection;
    main.style.removeProperty('--arrival-photo');
    pins.inert = false; el('turn').inert = false;
    main.classList.remove('inspecting');
    // Keep the no-transition rule until the next selection. Removing it in
    // this event would let the restored transform start animating on paint.

    if (restoreFocus) {
      if (Nightfall.world) Nightfall.update();
      source.focus({preventScroll:true});
      presentScene();
    }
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

function openProjectMedia(heading,url,kind,backLabel='Back to world',linkLabel='Open in a new tab ↗') {
  const link=dialog.querySelector('a'); link.href=url; link.textContent=linkLabel;
  el('workshop-title').textContent=heading; el('close').textContent=backLabel;
  const media=document.createElement(kind==='demo'?'video':'iframe');
  media.title=heading;
  if(kind==='demo'){media.controls=true;media.playsInline=true;media.preload='metadata';}
  media.src=url; dialog.append(media); dialog.showModal(); el('close').focus({preventScroll:true});
  if (kind==='demo') media.play().catch(()=>{});
}

function projectNote(id) {
  const p=projectFor(screen);
  if(id==='live' || id==='demo'){
    openProjectMedia(p.name+(id==='demo'?' · demo':' · live app'),p[id],id); return;
  }
  let [heading,copy]=p[id];
  sheet(p.name+' / '+(id==='problem'?'Field note':'Engineering'),heading,
    `<p>${copy}</p><div id="experiment"></div><a href="https://github.com/jzeng151/${p.repo}" target="_blank" rel="noopener">Project on GitHub ↗</a>`);
  if(id!=='engineering') return;
  const area=el('experiment');
  if(screen==='survey') surveyControl(area);
}

async function surveyControl(area) {
  if (!viewer) {
    area.setAttribute('role','status');
    area.textContent='Opening the contour layer…';
    await Nightfall.surveyPrint;
    if (!area.isConnected) return;
    if (!plate.querySelector('.parcel-print')) {
      area.previousElementSibling.textContent='The contour layer is unavailable. Close this note and retry 3D.';
      area.replaceChildren();
      return;
    }
    area.removeAttribute('role');
  }
  area.innerHTML='<label>Survey boundary <input type="range" min="0" max="100" id="layer-wipe"></label>';
  const slider=el('layer-wipe'); slider.value=Math.round(layer*100);
  slider.oninput=()=>{
    layer=slider.valueAsNumber/100;
    if(viewer) viewer.wake(); else plate.querySelector('.parcel-print')?.drawLayer();
  };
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

const SHEETS = {
  personal: () => window.NVLoft && window.NVJournal ? NVLoft.journal() : sheet('Journal', 'A little about me', `<p>I’m a developer who enjoys learning, solving puzzles, listening to R&amp;B, and visiting Japan.</p><a href="${RESUME}" target="_blank" rel="noopener">Read résumé ↗</a><a href="mailto:${EMAIL}">Email Jason</a><p><a class="inline" href="../classic.html">Classic desktop portfolio</a></p>`, 'right'),
  resume: () => sheet('Jason Zeng · One page', 'Résumé',
    '<div class="nv-letterhead" aria-hidden="true">JZ</div>' +
    `<a href="${RESUME}" target="_blank" rel="noopener">Open résumé (PDF) ↗</a><a href="${RESUME}" download="Jason-Zeng-resume.pdf">Download</a>`),
  contact: () => {
    sheet('Observatory radio', 'Get in touch',
      `<div class="nv-postcard"><a class="inline" href="mailto:${EMAIL}">${EMAIL}</a>
       <a href="mailto:${EMAIL}">Email Jason</a><button type="button" id="copy-email">Copy address</button><p id="copy-status" role="status"></p></div>` +
      (window.NVSound ? '<div class="nv-power"><button type="button" id="room-dial" aria-pressed="false" aria-describedby="room-power">Room sound</button><b id="room-power">Off</b></div>' : ''));
    window.NVSound?.attach(el('room-dial'));
    const status=el('copy-status');
    el('copy-email').onclick = async () => {
      try { await navigator.clipboard.writeText(EMAIL); status.textContent = 'Copied ' + EMAIL; }
      catch { status.textContent = 'Couldn’t copy automatically. The address is above.'; }
    };
  },
};

function render(returnTo) {
  window.NVSound?.enter(screen==='home' ? variant : screen);
  window.NVLanding?.retain(screen);
  window.NVVisits?.leave();
  window.NVLoft?.leave();
  swipe=null;
  const project=projectFor(screen);
  document.body.classList.toggle('project-land',!!project);
  Nightfall.enter(project);
  if(project && !project.art) el('visit-caption').innerHTML=`<small>${project.name}</small><b>${project.place}</b>`;
  document.body.dataset.screen = screen;
  el('lighting').open = false;
  focusView = null;
  const house = variant === 'house';
  document.body.classList.toggle('attic-home', house && screen === 'home');
  document.documentElement.classList.toggle('atlas-overview', !house && screen === 'home');
  el('leave-telescope').hidden = house || screen !== 'home';
  plate.querySelectorAll('canvas').forEach(c => c.remove());
  pins.replaceChildren();
  if (!Nightfall.world) plate.style.transform = '';
  plate.style.transformOrigin = '';
  art.style.transformOrigin = 'center';
  panel.replaceChildren();
  el('turn').hidden = screen !== 'planet' && !project;
  el('back').hidden = screen === 'home';
  el('back').textContent = screen==='survey' ? '← Orbital pass' : '← Back to telescope';
  let focusTarget = el('title');

  if (screen==='relay') {
    ++generation;
    prepared=null;
    observatory?.suspend();
    viewer=null;
    asset=null;
    document.body.classList.remove('immersive','opening','attic-home');
    el('shell').dataset.ready='';
    NVLoft.station();
    return;
  }

  if (screen === 'home') {
    for (const [id,label] of house ? STUDY_STOPS : CHART_WORLDS) pin(label,0,0,0,0,id);
    if (house) window.NVLoft?.showHatch();
    background(house ? 'observatory' : 'planets', house ? STUDY_ALT : 'Five project planets against a star field and a distant spiral galaxy.');
    title(house ? 'The attic' : 'Through the telescope', house ? 'Look through the telescope, open my journal, read my résumé, or tune in on the radio.' : 'Select a planet to open a project.');
  }

  if(project && !project.art){
    background(screen,project.description); title(project.name+' · '+project.place,project.description);
    for(const [id,[label,x,y]] of Object.entries(project.stops)){
      if(id!=='survey' && !project[id]) continue;
      const b=pin(label,x,y,18,12,id); b.setAttribute('aria-label',label+' — '+({problem:'The problem',engineering:'Engineering approach',demo:'Demo video',live:'Open live app',survey:'Descend to survey'}[id]));
    }
  }
  window.NVVisits?.open(screen,Nightfall.world);
  if (returnTo==='walk' && !document.body.classList.contains('with-keepsakes')) focusTarget=el('walk');
  else if (returnTo==='survey') focusTarget=el('visit-caption').querySelector('[data-to=remix]') || focusTarget;
  else if (returnTo === 'leave-telescope') focusTarget = el('leave-telescope');
  else if (returnTo) focusTarget = pins.querySelector(`[data-to="${returnTo}"]`) || focusTarget;
  syncScene();
  el('shell').dataset.ready = '';
  if (!dialog.open) focusTarget.focus({ preventScroll: true });
}

function back() {
  if (inspection) dismiss(true, true);
  else if (screen === 'survey') visit('atlas','soilsense','survey');
  else if (screen !== 'home') visit(variant,'home',screen);
  else if (variant === 'atlas') switchEntrance('house');
}
el('back').onclick = () => screen==='survey' ? visit('atlas','soilsense','survey') : visit('atlas','home',screen);
el('cancel-flight').onclick = e => dismiss(true, e.detail === 0);
el('leave-telescope').onclick = () => switchEntrance('house');
function closeMedia() {
  if (dialog.open) dialog.close();
  dialog.querySelectorAll('iframe,video').forEach(node=>node.remove());
}
el('close').onclick = () => Nightfall.world ? closeMedia() : dismiss(true,true);
dialog.addEventListener('cancel', e => {e.preventDefault(); el('close').click();});
dialog.addEventListener('close', () => {
  if (dialog.open) return; // A close event from a previous visit may still be queued.
  presentScene();
  viewer?.wake();
});
// Scene shortcuts must leave arrow keys to native controls. Escape still
// exits a section from its controls, including the pin a closed sheet focuses.
function turn(amount) { if (viewer) viewer.turn(amount*.05); else Nightfall.pose(amount*.05); }
el('turn').onclick = e => { if (e.target.dataset.turn) turn(Number(e.target.dataset.turn) * 3); };
let swipe;
const illustratedWorld = () => document.body.dataset.graphicsError && !inspection && !dialog.open && Nightfall.world;
function startSwipe(e,drag=false) {
  swipe = {id:e.pointerId, x:e.clientX, y:e.clientY, drag};
  stage.setPointerCapture(e.pointerId);
}
function dragSceneFrom(start,e) {
  if (viewer) viewer.dragFrom(start,e);
  else if (illustratedWorld()) startSwipe(start,true);
}
stage.addEventListener('pointerdown', e => {
  if (!e.isPrimary) {swipe=null;return;} // A pinch never turns the camera.
  if (!illustratedWorld() || e.button !== 0 || e.target.closest('button,a,input')) return;
  startSwipe(e);
});
stage.addEventListener('pointerup', e => {
  if (swipe?.id !== e.pointerId) return;
  const dx=e.clientX-swipe.x, dy=e.clientY-swipe.y, tap=!swipe.drag && Math.hypot(dx,dy)<6; swipe=null;
  if (illustratedWorld() && tap && !Nightfall.restoreControls() && Nightfall.hit(e.clientX,e.clientY)) {
    // A touch on the painted cottage can expose the cached editor before
    // the compatibility click. Consume this release, not the next tap.
    if (screen==='planet' && e.pointerType==='touch' && e.isPrimary) {
      stage.addEventListener('touchend',end=>{
        if (end.cancelable && !end.touches.length) end.preventDefault();
      },{once:true,passive:false});
    }
    selectObject('remix');
  }
  if (illustratedWorld() && Math.abs(dx)>20 && Math.abs(dx)>Math.abs(dy)) turn(dx>0 ? -3 : 3);
  presentScene();
});
for (const event of ['pointercancel','lostpointercapture']) stage.addEventListener(event,e=>{
  if (swipe?.id===e.pointerId) {swipe=null;presentScene();}
});
stage.addEventListener('dragstart',e=>{if (illustratedWorld() && e.target===art) e.preventDefault();});
addEventListener('keydown', e => {
  if (screen==='relay' || window.NVLoft?.reading || window.NVVisits?.reading) return;
  if (e.defaultPrevented || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || dialog.open) return;
  const target=e.target;
  if (target.closest?.('.nv-place :is(textarea,input,select,[contenteditable])')) return;
  if (e.key==='Escape' && window.NVVisits?.active?.escape?.()) {e.preventDefault();return;}
  if (Nightfall.world && !inspection && (e.key.toLowerCase()==='h' || (e.key==='Escape' && document.body.classList.contains('quiet')))) {
    e.preventDefault(); el('quiet').click();return;
  }
  const surface = target===document.body || target===el('title') || target===el('main') || target===el('world-view') || el('visit-caption').contains(target) || (stage.contains(target) && !target.closest('a,button,input,select,textarea,[contenteditable]'));
  if (surface && !inspection && (Nightfall.world || (viewer && (projectFor(screen) || (variant==='house' && screen==='home')))) && ['ArrowLeft','ArrowRight'].includes(e.key)) {
    e.preventDefault(); turn(e.key === 'ArrowRight' ? 3 : -3);
  } else if (e.key==='Escape' && !target.closest?.('select,[contenteditable],#lighting') && (inspection || screen!=='home' || variant==='atlas')) {
    e.preventDefault();
    if (inspection && !panel.firstElementChild) dismiss(); // Retrace a pointer approach; don't teleport on Escape.
    else back();
  }
});
let refreshAfterEditor=false;
narrow.addEventListener('change',()=>{
  if (screen==='relay' || window.NVLoft?.reading || inspection?.id==='personal') return;
  if (Nightfall.world) {if (!viewer) Nightfall.pose();return;}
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
new ResizeObserver(() => { if ((asset || Nightfall.world) && !viewer) layout(); }).observe(stage);
function setMotion(enabled) {
  Nightfall.motion(enabled);
  motion = enabled;
  window.NVVisits?.active?.motion?.(motion);
  el('motion').setAttribute('aria-pressed', String(enabled));
  el('motion').title = enabled ? 'Pause ambient motion' : 'Enable ambient motion';
  el('motion').firstElementChild.textContent = enabled ? 'Ⅱ' : '▷';
  document.body.classList.toggle('still', !enabled);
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
  return {motion, moonlit, windowShadow, layer, step, ...Nightfall.state(), ...window.NVVisits?.active?.state?.(),
    modal:dialog.open || !!window.NVLoft?.reading || !!window.NVVisits?.reading};
}
function showScene(kind, images) {
  const labels = [...pins.children];
  viewer=observatory;
  document.body.classList.add('immersive'); // Measure live plaques in the live layout.
  try {
    viewer.set({kind,screen,variant:Nightfall.world?.art || variant,labels,images,world:Nightfall.world});
    if (Nightfall.world) art.removeAttribute('src');
    delete document.body.dataset.graphicsError;
    document.body.classList.remove('opening');
    el('arrival').hidden=true;
    el('mode-label').textContent='Live 3D'; stage.style.touchAction='';
    window.NVLanding?.finish();
  } catch(e) {viewer.fail(e);}
}
function showIllustration() {
  delete document.body.dataset.studioScene;
  viewer=null; document.body.classList.remove('immersive');
  stage.style.touchAction=Nightfall.world ? 'pan-y pinch-zoom' : '';
  Nightfall.illustrate();
  if (Nightfall.world) return;
  // Restore artwork in place; don't replace focused controls or the editor iframe.
  for (const node of pins.children) node.style.transform='';
  layout();
}
let surface, observatory, generation=0, prepared;
function ensureSurface() {
  surface ||= NightQuality.takeSurface?.();
  // A failed early probe is authoritative for this attempt, not for Retry.
  if (surface===null) return false;
  if (surface && !surface.context.isContextLost()) return true;
  if (surface) {
    // A loss event can still be queued when the next scene finishes loading.
    observatory?.fail(new Error('3D graphics context lost'));
    NightQuality.safeMode();
    surface=null;
  }
  const canvas=document.createElement('canvas');
  const context=NightQuality.context(canvas);
  if (!context) return false;
  surface={canvas,context};
  return true;
}
const scripts=new Map(), homeImages=new Map();
function loadScript(src, {ready,refresh=false}={}) {
  // Classic local scripts also work with the opaque origin of a file:// preview.
  if (!scripts.has(src)) scripts.set(src,new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    // Keep one shared promise per script even when replacing a cached blank response.
    script.src=refresh && location.protocol!=='file:' ? `${src}?retry=${Date.now()}` : src;
    const failed=()=>{scripts.delete(src);script.remove();reject(new Error('Could not load '+src));};
    // A blank script still fires load. Cache only a successful registration.
    script.onload=()=>{
      if (src==='vendor/three.min.js' && !window.THREE?.WebGLRenderer) return failed();
      if (ready && !ready()) return failed();
      resolve();
    };
    script.onerror=failed;
    document.head.append(script);
  }));
  return scripts.get(src);
}
function invalidateScript(src,request) {
  // A late image error from an earlier visit must not evict a repaired bundle.
  return scripts.get(src)===request && scripts.delete(src);
}
function arrival(loading) {
  const status=el('arrival');
  document.body.classList.toggle('opening',loading);
  if (loading) delete document.body.dataset.graphicsError;
  status.hidden=illustrated;
  status.firstElementChild.textContent=loading?'Opening in 3D…':'Illustrated view';
  el('retry-3d').hidden=loading || illustrated;
  el('mode-label').textContent=status.firstElementChild.textContent;
}
el('retry-3d').onclick=()=>{
  if (!window.NightQuality) return location.reload();
  el('title').focus({preventScroll:true});
  syncScene();
};
function fallback(error, reason='assets') {
  document.body.dataset.graphicsError=reason;
  if (error) console.warn('Using the illustrated route:',error.message);
  showIllustration();
  arrival(false);
  // A poster is never a dependency of a procedural scene. Fetch it only if needed.
  const world=Nightfall.world, token=generation;
  if (!world || art.hasAttribute('src')) return window.NVLanding?.finish();
  const print=world?.art==='office' && window.NightStudio && !NightStudio.original ? 'studio-office' : world?.art;
  // The garden script can load even when img-src blocks its embedded still.
  const poster=print==='garden' ? Nightfall.load(print,['still']) : loadScript(`assets/night/${print}.js`);
  poster.then(images=>{
    if (token!==generation || viewer) return;
    if (print==='garden') art.src=images.still.src;
    else Nightfall.illustrate();
  }).catch(()=>{
    if (token===generation && !viewer) art.src=`assets/${screen==='planet'?'garden':screen}.webp`;
  }).finally(()=>{if (token===generation) window.NVLanding?.finish();});
}
function rendererFailed(error) {
  const lost=surface?.context.isContextLost();
  NightQuality.safeMode();
  observatory=null;surface=null;
  // A suspended canvas can lose its context during the next download.
  if (!viewer) return;
  fallback(error,lost?'context-lost':'render');
  if (inspection && !dialog.open && !panel.firstElementChild) dismiss(true,true);
}
// Only navigation supersedes an arrival. In particular a canvas pick on pointerup
// can start the next route *before* the browser dispatches its trailing click.
// Hold the finished scene while the visitor is reading or touching the preview.
async function presentScene() {
  if (!prepared || document.hidden || inspection || dialog.open || swipe || window.NVLoft?.reading || window.NVVisits?.reading) return;
  const {kind,images,warmed}=prepared;
  const token=generation;
  prepared=null;
  try {
    // Reuse the downloaded scene if the host discarded our inactive canvas.
    if (!ensureSurface()) return fallback(null,'webgl-unavailable');
    observatory ||= NightVisits.openObservatory({host:el('main'),state:sceneState,pick:selectObject,onFailure:rendererFailed,surface});
    const world=Nightfall.world;
    const prepare=screen==='home' ? observatory.prepareHome : world && observatory.prepareWorld;
    if (!window.NightStudio && !warmed && typeof prepare==='function') {
      await prepare({kind,images,variant:world?.art || variant,screen,world});
      // Let input and the loading view run between building and drawing. Check
      // ownership again: a link, modal or context loss can intervene here.
      await new Promise(resolve=>setTimeout(resolve,0));
      if (token!==generation) return;
      prepared={kind,images,warmed:true};
      return presentScene();
    }
    if (screen==='home') homeImages.set(kind,images);
    showScene(kind,images);
  } catch (error) {
    if (token!==generation) return;
    observatory?.fail(error);
    surface=null;NightQuality.safeMode();fallback(error,'initialization');
  }
}
document.addEventListener('visibilitychange',presentScene);
// Keep the second chance a direct visit had after a failed deferred script.
async function loadShelfModel() {
  let empty=false;
  const ready=()=>{
    empty=typeof NVPerch.model!=='function';
    return !empty;
  };
  try {await loadScript('visits/props.js',{ready});}
  catch {
    // Chromium can reuse a blank 200 until window.load. Don't wait for
    // unrelated project tools before opening the scene and its book.
    await loadScript('visits/props.js',{ready,refresh:empty});
  }
}
// Both scripts register on the perch. The attic uses its own portraits and
// needs only the sewing pattern, not the project's shelf or extra swatch.
async function loadTextiles({shelf=false}={}) {
  if (!window.NVPerch) await loadScript('visits/perch.js',{ready:()=>typeof window.NVPerch==='function'});
  const pattern=loadScript('visits/textiles.js',{ready:()=>typeof NVPerch.textiles==='function'});
  if (!shelf) return pattern;
  await Promise.all([pattern,loadShelfModel()]);
  return NVPerch.ready;
}
function decodeImages(images) {
  // Overlap image decoding with scene downloads. A hidden tab can postpone
  // decode promises indefinitely, so never gate a draw on them.
  if (images) for (const image of Object.values(images)) image?.decode?.().catch(()=>{});
  return images;
}
// A canceled trip may leave a blank 200 in the browser cache. Only reuse
// registered scripts and bypass that response on the next visit or Retry 3D.
const blankParts=new Set();
function loadPart(src,registered) {
  return loadScript(src,{
    refresh:blankParts.has(src),
    ready(){
      if (registered()) return true;
      blankParts.add(src);
      return false;
    }
  });
}
function loadScene(scene,builder) {
  return loadPart(`scenes/${scene}.js`,()=>typeof NightVisits[builder]==='function');
}
function loadHome(kind,preload=false) {
  const scene=kind==='atlas' ? 'space' : kind;
  const builder=kind==='atlas' ? 'buildSpace' : 'buildStudy';
  const art=homeImages.get(kind) || Nightfall.load(kind,undefined,preload).then(decodeImages);
  return Promise.all([art,loadScene(scene,builder),
    kind==='study' && loadTextiles()]).then(([images])=>images);
}
// Both daylight offices look out on the same district. Load it with the room,
// not the optional Studio furniture (and never on a plain Classic walk).
function loadMidtown() {
  return Promise.all([
    loadPart('scenes/manhattan.js',()=>Array.isArray(NightVisits.manhattan) && NightVisits.manhattan.length>0),
    loadScene('midtown','midtown')
  ]);
}
function warmWorld(id) {
  const project=projectFor(id);
  if (viewer && motion && project?.art) loadWorld(id,project,true).catch(()=>{});
}
function loadWorld(id,world,preload=false){
  // Match NVVisits.open even during a flight, before the controls are mounted.
  const shelf=window.NVVisits && window.NVLoft && !window.NightStudio &&
    new URL(location.href).searchParams.get('controls')!=='classic';
  const texture=world.art==='orbit' ? 'terrestrial' : world.art==='office' ? 'office-detail' :
    shelf && world.art==='garden' ? 'wisteria' : null;
  // The sunset comparison still needs the old painted horizon when toggled.
  const officeLayers=shelf ? ['image'] : ['sky','image'];
  // Start the large Earth maps in flight. Only warm the script for the
  // smaller sets: e.g. the garden also validates every pixel on arrival.
  const content=texture && Nightfall.load(texture,world.art==='office'?officeLayers:undefined,
    preload && texture!=='terrestrial').then(decodeImages);
  return Promise.all([content,shelf && loadTextiles({shelf:true}),loadScene(projectSceneFile(id),world.builder),
    world.art==='office' && (shelf || window.NightStudio) && loadMidtown(),
    loadPart('roam.js',()=>typeof window.createPassage==='function'),
    world.model && loadScene(world.model,world.model)]).then(([images])=>images);
}
function loadEdition(name) {
  if (!window.NightStudio) return;
  const files=['studio/proof.js'];
  if (name!=='soilsense') files.push(`studio/${name}.js`);
  if (name==='street') files.push('studio/tailor.js','studio/tabby.js');
  if (name==='borough') files.push('studio/highrise.js');
  if (name==='lagoon') {
    files.push('remix.js');
    if (NightStudio.garden!=='three') files.push('studio/cel-sheet.js');
    if (NightStudio.garden==='direct') files.push('studio/cels.js');
  }
  return Promise.all(files.map(src=>loadScript(src)));
}
async function syncScene() {
  const token=++generation;
  prepared=null;
  const project=projectFor(screen);
  const kind=screen==='planet' ? 'garden' : project ? screen : variant==='house' ? 'study' : 'atlas';
  const name=project ? projectSceneFile(screen) : kind==='atlas' ? 'space' : kind;
  if (screen==='home' && observatory && homeImages.has(kind) && !surface.context.isContextLost() && !document.hidden) {
    showScene(kind,homeImages.get(kind)); return;
  }
  const previousScreen=observatory?.suspend();
  viewer=null;
  document.body.classList.remove('immersive');
  const world=Nightfall.world;
  if (illustrated) return fallback(null,'requested');
  if (!window.NightQuality) return fallback(null,'assets');
  arrival(true);
  try {
    if (!ensureSurface()) return fallback(null,'webgl-unavailable');
    const content=world ? loadWorld(screen,world) : screen==='home' ? loadHome(kind) : loadScript(`scenes/${name}.js`);
    const [images]=await Promise.all([content,loadScript('vendor/three.min.js').then(()=>loadScript('observatory.js')),loadEdition(name)]);
    if (token!==generation) return;
    // A direct project visit may have skipped its controls before the perch recovered.
    if (world && !document.body.classList.contains('with-keepsakes')) window.NVVisits?.open(screen,world);
    // Keep a live handoff within the same world so its first camera turn
    // isn't lost to another round of warm-up.
    prepared={kind,images,warmed:!!world && previousScreen===screen};
    presentScene();
  } catch (error) {
    if (token===generation) fallback(error);
  }
}
function boot() {
  window.NightVisits = {artwork:{}};
  const url=new URL(location.href);
  if (window.NightStudio) loadScript('studio/proof.js').catch(()=>{});
  setMotion(!reduced.matches && url.searchParams.get('motion')!=='off');
  const page=projectFor(screen)?.page;
  if (page) {location.replace(storyPage(page));return;}
  const fromStory=url.hash==='#betwixt' && screen==='home' && variant==='atlas';
  if (fromStory) {
    url.hash='';
    history.replaceState({returnTo:'betwixt'},'',url);
  }
  render(history.state?.returnTo);
}
// A page restored from the back/forward cache still has its departure pose.
addEventListener('pageshow', event=>{
  if (event.persisted && history.state?.returnTo) showRoute(variant,screen,history.state.returnTo);
});
boot();
