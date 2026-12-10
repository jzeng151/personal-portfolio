// Classic-script wrapper keeps the interactive viewer usable from file:// too.
window.NightVisits.openObservatory = (() => {
const T = window.THREE;

const clamp = T.MathUtils.clamp;
const vector = tuple => new T.Vector3(...tuple);
const smooth = t => t * t * (3 - 2 * t);
const flightDuration = 980;
const inspectionDuration = 700, inspectionReturn = 320;

// The scene builders own the places. This viewer owns a single GPU context,
// camera, render clock and projected HTML controls for all of them.
return function openObservatory({host, state, pick, onFailure, surface}) {
  const renderer = new T.WebGLRenderer({...surface, alpha:false, antialias:true, powerPreference:'low-power'});
  renderer.setClearColor(0x03050a);
  const canvas = renderer.domElement;
  canvas.id = 'world-view'; canvas.setAttribute('aria-hidden', 'true');
  canvas.style.touchAction = 'pinch-zoom'; // One finger turns the scene; two belong to the browser.
  host.prepend(canvas);
  const camera = new T.PerspectiveCamera(46, 1, .035, 1500);
  const ray = new T.Raycaster(), coords = new T.Vector2(), projected = new T.Vector3();
  let scene, place, context, labels = [], selection, pointer, flight, key;
  let width = 0, height = 0, aspectBuilt = 0, frame = 0, last = 0, elapsed = 0, mothTime = 0;
  let beltEpoch = 0;
  let yaw = 0, pitch = 0, hoverX = 0, hoverY = 0, drawnX = 0, drawnY = 0, dead = false;
  const eye = new T.Vector3(), aim = new T.Vector3(), forward = new T.Vector3();
  const release = () => {
    if (!scene) return;
    const resources = new Set();
    scene.traverse(o => {
      o.shadow?.dispose();
      if (o.geometry) resources.add(o.geometry);
      if (o.isInstancedMesh) o.dispose();
      for (const m of [].concat(o.material || [])) {
        for (const v of Object.values(m)) if (v?.isTexture) resources.add(v);
        for (const v of Object.values(m.uniforms || {})) if (v.value?.isTexture) resources.add(v.value);
        resources.add(m);
      }
    });
    if (scene.background?.isTexture) resources.add(scene.background);
    for (const r of resources) r.dispose();
    scene.clear();
  };
  function build() {
    release(); scene = new T.Scene();
    const {kind} = context;

    aspectBuilt = width / height;
    const {buildGarden, buildStudy, buildSpace} = window.NightVisits;
    const builder = kind === 'garden' ? buildGarden : kind === 'study' ? buildStudy : buildSpace;
    place = builder(T, scene, {...context, aspect:aspectBuilt});
    selection = Object.entries(place.anchors).map(([id,p]) => [id,vector(p)]);
  }
  function size() {
    const w = Math.max(1,host.clientWidth), h = Math.max(1,host.clientHeight);
    if (w === width && h === height) return false;
    width = w; height = h;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 700 ? 1.4 : 1.6, Math.sqrt(2100000/(w*h))));
    renderer.setSize(w,h,false); camera.aspect = w/h; camera.updateProjectionMatrix();
    return true;
  }
  function set(next) {
    if (dead) return;
    canvas.style.display = '';
    endFlight(); const nextKey = next.kind + '/' + next.variant;
    if (next.kind === 'belt' && nextKey !== key) beltEpoch = elapsed;
    context = next; const resized = size();
    if (nextKey !== key || resized || Math.abs(aspectBuilt - width/height) > .01) build();
    key = nextKey;
    pointer = null; yaw = pitch = drawnX = drawnY = hoverX = hoverY = 0;
    labels = next.labels.map(node => ({node, point:selection.find(([id]) => id === node.dataset.to)?.[1]})).filter(x => x.point);
    if (context.kind === 'belt') canvas.style.cursor = '';
    draw(performance.now(), true); wake();
  }
  function endFlight() {flight = null; host.classList.remove('in-flight');}
  function targetFor(id) {
    const point = place?.targets?.[id] || place?.anchors[id];
    return point && vector(point);
  }
  function begin(id, arrive, pickedPoint, inspect, immediate) {
    if (dead || flight) return;
    const target = pickedPoint?.clone() || targetFor(id);
    if (!target || immediate || (!inspect && !state().motion)) {arrive(); return;}
    if (pointer && canvas.hasPointerCapture(pointer.id)) canvas.releasePointerCapture(pointer.id);
    pointer = null; canvas.classList.remove('dragging');
    const start = performance.now();
    flight = {id, inspect, start, progress:0, from:camera.position.clone(), gaze:camera.getWorldDirection(new T.Vector3()), target, arrive};
    if (!inspect) host.classList.add('in-flight');
    if (!state().motion) draw(start);
    wake();
  }
  function fly(id, arrive, pickedPoint, immediate = false) {begin(id, arrive, pickedPoint, false, immediate);}
  function inspect(id, arrive, pickedPoint, immediate = false) {begin(id, arrive, pickedPoint, true, immediate);}
  function dismiss(done) {
    if (!flight || dead) {done?.(); return;}
    if (done && state().motion && flight.progress > 0) {
      // Retrace the frames already shown, even if Escape interrupted the approach.
      flight.returnFrom = flight.progress;
      host.classList.remove('in-flight');
      flight.start = performance.now(); flight.arrive = done; wake(); return;
    }
    endFlight(); last = 0; draw(performance.now()); wake();
    done?.();
  }
  function draw(now, force = false) {
    if (!context || !place || dead) return;
    const s = state();
    if (s.modal || document.hidden) {last=0; return;}
    renderer.shadowMap.enabled = context.kind === 'study' && s.windowShadow;
    const dt = last ? Math.min(.08,(now-last)/1000) : 0;
    last = now;
    if (s.motion) elapsed += dt;
    if (s.playing && context.kind === 'garden') mothTime += dt * s.speed;
    place.update?.(context.kind==='belt' ? elapsed-beltEpoch : elapsed,{...s,mothTime});
    eye.fromArray(place.eye); aim.fromArray(place.aim);
    const distance = eye.distanceTo(aim);
    let shiftX = 0, shiftY = 0;
    if (context.kind === 'belt') {
      const dx = s.progress * (place.beltTravel || 0); eye.x += dx; aim.x += dx;
    } else if (place.anchors[context.focus]) {
      const target = vector(place.targets?.[context.focus] || place.anchors[context.focus]);
      eye.lerp(target, .40); aim.copy(target);
      if (width < 700) shiftY = .21;
      else shiftX = document.querySelector('.sheet.right') ? .19 : -.19;
    } else if (context.kind !== 'atlas') {
      // Pivot in place in the garden. Elsewhere a small orbit reveals depth
      // through actual occlusion; no tilt permissions or device sensors.
      // Keep the displayed overview's turn and hover offsets for dismissal.
      const ease = flight ? 0 : !s.motion || force ? 1 : 1-Math.exp(-dt*7);
      drawnX += ((yaw + (s.motion ? hoverX : 0))-drawnX)*ease;
      drawnY += ((pitch + (s.motion ? hoverY : 0))-drawnY)*ease;
      const garden = context.kind === 'garden';
      if (!garden) {
        eye.x += distance * drawnX * .26; eye.y += distance * drawnY * .16;
      }
      forward.subVectors(aim,eye).applyEuler(new T.Euler(drawnY*.68,-drawnX,0,'YXZ')); aim.copy(eye).add(forward);
    }
    let arrived;
    if (flight) {
      if (flight.reframe) {
        // A new aspect can rebuild the entire scene in different coordinates.
        flight.from.copy(eye); flight.gaze.subVectors(aim,eye).normalize();
        flight.target = targetFor(flight.id) || flight.target; flight.reframe = false;
      }
      const returning = flight.returnFrom !== undefined;
      const duration = flight.inspect ? (returning ? inspectionReturn : inspectionDuration) : flightDuration;
      const elapsedFraction = Math.max(0,now-flight.start)/duration;
      const raw = returning ? (s.motion ? Math.max(0,flight.returnFrom-elapsedFraction) : 0)
        : s.motion && flight.arrive ? Math.min(1,elapsedFraction) : 1;
      flight.progress = raw;
      const k = smooth(raw);
      eye.copy(flight.from).lerp(flight.target,k * (flight.inspect ? .46 : .88));
      // Acquire the landmark before the fast part of the dolly.
      aim.copy(flight.from).addScaledVector(flight.gaze,distance).lerp(flight.target,smooth(Math.min(1,raw/.55)));
      if (returning && raw === 0) {
        arrived = flight.arrive; endFlight();
      } else if (!returning && raw >= 1 && flight.arrive) {
        arrived = flight.arrive;
        if (flight.inspect) flight.arrive = null; // Keep rendering this pose.
        else {endFlight(); arrived(); return;}
      }
    }
    if (shiftX || shiftY) camera.setViewOffset(width,height,width*shiftX,height*shiftY,width,height);
    else if (camera.view?.enabled) camera.clearViewOffset();
    camera.position.copy(eye); camera.lookAt(aim); camera.updateMatrixWorld();
    const plaques = context.kind === 'study' && width <= 700 ? [] : null;
    for (const {node,point} of labels) {
      if (context.kind === 'belt') point.fromArray(place.anchors[node.dataset.to]);
      projected.copy(point).project(camera);
      // Keep subpixel precision: snapping to CSS pixels makes slow camera moves step.
      let x = (.5+projected.x/2)*width, y = (.5-projected.y/2)*height;
      // Pin labels to the frame edge when looking away, so keyboard and
      // narrow-screen visitors never lose the route back to an object.
      const outside = x < -35 || x > width+35 || projected.z > 1;
      if (context.kind === 'belt') {
        node.hidden = outside;
        if (outside) continue;
      } else {
        const w = node.offsetWidth || 92, h = node.offsetHeight || 44;
        const half = Math.min(width/2, w/2 + 5);
        x = clamp(x,half,width-half);
        y = clamp(y,4,height-h-6);
        if (plaques) {
          // Sort caps onto the nearest free row only when projected hit areas
          // intersect. Use button dimensions, not their smaller text spans.
          const neighbors = plaques.filter(r => Math.abs(x-r.x) < (w+r.w)/2+3);
          const fits = top => top >= 4 && top+h <= height-6 &&
            neighbors.every(r => top+h+3 <= r.y || top >= r.y+r.h+3);
          if (!fits(y)) {
            const rows = neighbors.flatMap(r => [r.y-h-3,r.y+r.h+3]).filter(fits);
            if (rows.length) y = rows.reduce((a,b)=>Math.abs(a-y)<=Math.abs(b-y)?a:b);
          }
          plaques.push({x,y,w,h});
        }
      }
      const transform = `translate3d(${x}px,${y}px,0) translateX(-50%)`;
      if (node.style.transform !== transform) node.style.transform = transform;
    }
    renderer.render(scene,camera);
    arrived?.();
  }
  function tick(now) {
    frame = 0;
    try {
      if (!context || dead || document.hidden || state().modal) {last=0;return;}
      draw(now);
      const s=state();
      if (!context || s.modal || (context.kind === 'atlas' && !flight?.arrive)) {last=0;return;}
      if (flight?.arrive || (context.kind === 'garden' ? s.playing || (!flight && s.motion && (Math.abs(drawnX-yaw-hoverX)+Math.abs(drawnY-pitch-hoverY)>.0001)) : s.motion)) wake();
    } catch (error) {fail(error);}
  }
  function wake() {if (context && !dead && !frame && !document.hidden && !state().modal) frame=requestAnimationFrame(tick);}
  function suspend() {
    cancelAnimationFrame(frame); frame=last=0; endFlight(); context=pointer=null;
    canvas.style.display='none'; canvas.classList.remove('dragging');
  }
  function turn(amount) {if (dead || flight || context?.kind === 'atlas') return; yaw=clamp(yaw+amount,-.43,.43); hoverX=0; wake();}
  const events = new AbortController();
  const listen = (obj,type,handler) => obj.addEventListener(type,handler,{signal:events.signal});
  listen(canvas,'pointerdown',e=>{
    if (!e.isPrimary) {pointer=null;canvas.classList.remove('dragging');return;}
    if (!context || context.kind === 'belt' || e.button !== 0 || pointer || flight || context.focus || host.classList.contains('inspecting')) return;
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,drag:false};
    canvas.setPointerCapture(e.pointerId);
  });
  listen(canvas,'pointermove',e=>{
    if (flight || !context || context.kind === 'belt' || context.focus || host.classList.contains('inspecting')) return;
    const rect=canvas.getBoundingClientRect();
    if (pointer && pointer.id===e.pointerId) {
      const dx=e.clientX-pointer.x, dy=e.clientY-pointer.y;
      if (Math.hypot(dx,dy)>5) pointer.drag=true;
      if (pointer.drag && context.kind !== 'atlas') {
        yaw=clamp(pointer.yaw-dx/width*.95,-.43,.43);
        pitch=context.kind==='garden'?0:clamp(pointer.pitch+dy/height*.35,-.15,.15);
        hoverX=hoverY=0; canvas.classList.add('dragging'); wake();
      }
    } else if (e.pointerType==='mouse' && context.kind !== 'garden' && context.kind !== 'atlas') {
      hoverX=((e.clientX-rect.left)/width-.5)*.06; hoverY=(.5-(e.clientY-rect.top)/height)*.045; wake();
    }
  });
  listen(canvas,'pointerleave',e=>{
    if (flight) return;
    if (e.relatedTarget?.closest?.('.pin')) {
      // A label overlays the canvas. Hold the displayed pose rather than
      // easing back to center and moving the button out from under the mouse.
      hoverX=drawnX-yaw; hoverY=drawnY-pitch;
    } else {hoverX=hoverY=0;}
    wake();
  });
  listen(canvas,'pointerup',e=>{
    if (!pointer || pointer.id!==e.pointerId) return;
    const tap=!pointer.drag; pointer=null; canvas.classList.remove('dragging');
    if (!tap || flight || !context || context.focus) return;
    const rect=canvas.getBoundingClientRect();
    coords.set((e.clientX-rect.left)/width*2-1,1-(e.clientY-rect.top)/height*2);
    ray.setFromCamera(coords,camera);
    for (const h of ray.intersectObjects(scene.children,true)) {
      let o=h.object;
      while(o && !o.userData.destination) o=o.parent;
      if (o && labels.some(l=>l.node.dataset.to===o.userData.destination)) {
        const id=o.userData.destination;
        // The belt is long: honour the actual fragment rather than flying
        // to the group's label when the visitor taps an outlying rock.
        const hit=context.kind==='atlas' && id==='skills'
          ? (h.object.isInstancedMesh ? h.point.clone() : h.object.getWorldPosition(new T.Vector3())) : null;
        pick(id,hit); break;
      }
    }
  });
  listen(canvas,'lostpointercapture',()=>{pointer=null;canvas.classList.remove('dragging');});
  listen(document,'visibilitychange',()=>{last=0;wake();});
  const observer=new ResizeObserver(()=>{
    if (!context || dead) return;
    try {if(size()){build();if(flight) flight.reframe=true; labels.forEach(l=>{l.point=vector(place.anchors[l.node.dataset.to]);}); wake();}} catch(e){fail(e);}
  });
  observer.observe(host);
  function fail(error) {
    if(dead) return; dead=true;
    cancelAnimationFrame(frame); endFlight(); events.abort(); observer.disconnect(); release(); renderer.dispose(); canvas.remove(); onFailure(error);
  }
  listen(canvas,'webglcontextlost',()=>fail(new Error('3D graphics context lost')));
  return {set,fly,inspect,dismiss,turn,wake,suspend,fail};
};
})();
