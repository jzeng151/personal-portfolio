// Classic-script wrapper keeps the interactive viewer usable from file:// too.
window.NightVisits.openObservatory = (() => {
const T = window.THREE;

const clamp = T.MathUtils.clamp;
const vector = tuple => new T.Vector3(...tuple);
const smooth = t => t * t * (3 - 2 * t);
const flightDuration = 360; // Match the approach and dissolve in observatory.css.
const inspectionDuration = 700, inspectionReturn = 320;

// The scene builders own the places. This viewer owns a single GPU context,
// camera, render clock and projected HTML controls for all of them.
return function openObservatory({host, state, pick, onFailure, surface}) {
  const renderer = new T.WebGLRenderer(surface);
  renderer.debug.onShaderError = (gl, program, vs, fs) => {
    throw new Error('Shader Error: '+gl.getShaderInfoLog(fs)+gl.getShaderInfoLog(vs));
  };
  renderer.setClearColor(0x03050a);
  const canvas = renderer.domElement;
  canvas.id = 'world-view'; canvas.setAttribute('aria-hidden', 'true');
  canvas.style.touchAction = 'pinch-zoom'; // One finger turns the scene; two belong to the browser.
  const camera = new T.PerspectiveCamera(46, 1, .035, 1500);
  const ray = new T.Raycaster(), coords = new T.Vector2(), projected = new T.Vector3();
  let scene, place, context, labels = [], selection, pointer, flight, key;
  let width = 0, height = 0, aspectBuilt = 0, frame = 0, last = 0, elapsed = 0;
  let yaw = 0, pitch = 0, hoverX = 0, hoverY = 0, drawnX = 0, drawnY = 0, dead = false;
  const eye = new T.Vector3(), aim = new T.Vector3(), forward = new T.Vector3();
  let passage, slowDustFrames=0;
  const primerMaterials=new Set();
  function releasePrimers() {
    for (const material of primerMaterials) material.dispose();
    primerMaterials.clear();
  }
  const turnBar=document.getElementById('turn');
  const turnButtons=[...turnBar.children];
  function leavePath() {
    passage?.set(null);
    if (!turnBar.childElementCount) turnBar.replaceChildren(...turnButtons);
  }
  // Visit shared geometry, materials and maps once, both at upload and disposal.
  function sceneResources() {
    const resources = new Set();
    scene.traverse(o => {
      if (o.shadow) resources.add(o.shadow);
      if (o.geometry) resources.add(o.geometry);
      if (o.isInstancedMesh) resources.add(o);
      for (const m of [].concat(o.material || [])) {
        for (const v of Object.values(m)) if (v?.isTexture) resources.add(v);
        for (const v of Object.values(m.uniforms || {})) if (v.value?.isTexture) resources.add(v.value);
        resources.add(m);
      }
    });
    if (scene.background?.isTexture) resources.add(scene.background);
    return resources;
  }
  const release = () => {
    releasePrimers();
    if (!scene) return;
    place?.dispose?.();
    for (const r of sceneResources()) r.dispose();
    scene.clear();
    place = scene = null;
  };
  function build(returning=false, next=context) {
    release(); scene = new T.Scene();
    const {kind} = next;

    aspectBuilt = width / height;
    const {buildGarden, buildStudy, buildSpace} = window.NightVisits;
    const project = projectFor(kind);
    const builder = project ? window.NightVisits[project.builder] : kind === 'garden' ? buildGarden : kind === 'study' ? buildStudy : buildSpace;
    const settings = {...next, aspect:aspectBuilt, keepsakes:document.body.classList.contains('with-keepsakes')};
    const base = (overrides) => builder(T,scene,overrides ? {...settings,...overrides} : settings);
    const name = next.world ? projectSceneFile(next.screen) : kind==='atlas' ? 'space' : kind;
    const edition = window.NightStudio && !NightStudio.original && NightStudio[name];
    place = edition ? edition(T,scene,settings,base) : base();
    if (place.keepsakes) {
      place.perch = host.querySelector('.nv-place .nv-perch');
      // Share the visible shelf hit across buttons and canvas. A scene with
      // overlapping instruments (PopEngine) owns the whole priority decision.
      place.controlAt ??= ray=>NVPerch.controlAt(place.keepsakes,ray,scene);
    }
    if (kind==='study') window.NVLoft?.furnish(place,scene,aspectBuilt);
    if (window.NightStudio) document.body.dataset.studioScene=edition ? name : 'original';
    camera.aspect = aspectBuilt; camera.fov = 46; camera.clearViewOffset();
    if (place.stops) {
      passage ||= window.createPassage(T, {host, wake,
        enabled:()=>!!context && !host.classList.contains('inspecting') && !state().modal,
        resetLook:()=>{yaw=pitch=hoverX=hoverY=0;},turn:dir=>turn(dir*.15)});
      if (context) {
        turnBar.replaceChildren();
        passage.set(place,!returning);
      }
    } else leavePath();
    selection = Object.entries(place.anchors || {}).map(([id,p]) => [id,vector(p)]);
  }
  function size() {
    const w = Math.max(1,host.clientWidth), h = Math.max(1,host.clientHeight);
    if (w === width && h === height) return false;
    width = w; height = h;
    renderer.setPixelRatio(NightQuality.ratio(w,h));
    renderer.setSize(w,h,false); camera.aspect = w/h; camera.updateProjectionMatrix();
    return true;
  }
  // The engravings need their final layout, and Three creates depth materials
  // only inside the shadow pass. Link those variants with the rest of the room.
  // These samples never enter the scene or participate in drawing or picking.
  function compileExtras(study) {
    const map=new T.Texture(), geometry=new T.BufferGeometry();
    const signs=new T.Group();
    function sample(group,material,instances=false) {
      primerMaterials.add(material);
      const mesh=instances ? new T.InstancedMesh(geometry,material,1) : new T.Mesh(geometry,material);
      if (instances) mesh.setColorAt(0,new T.Color());
      group.add(mesh);
    }
    if (renderer.shadowMap.enabled) {
      const shadows=new T.Group();
      const depth=alphaTest=>new T.MeshDepthMaterial({map,alphaTest,depthPacking:T.RGBADepthPacking,side:T.BackSide});
      sample(shadows,depth(0),true);
      sample(shadows,depth(0));
      sample(shadows,depth(.45));
      // A render target selects the shadow pass's linear output color space.
      const target=new T.WebGLRenderTarget(1,1);
      try {
        renderer.setRenderTarget(target);
        renderer.compile(shadows,camera,scene);
      } finally {
        renderer.setRenderTarget(null);
        target.dispose();
      }
    }
    if (window.fitLettering) {
      sample(signs,new T.MeshBasicMaterial({map,transparent:!study}));
      if (study) sample(signs,new T.MeshStandardMaterial());
      renderer.compile(signs,camera,scene);
    }
  }
  // Queue the room's shaders together rather than blocking on each material
  // at its first draw. Keep the canvas detached and input asleep until set().
  async function prepareHome(next) {
    size();
    build(false,next);
    key=next.kind+'/'+next.variant;
    const room=scene, active=()=>scene===room && !dead && !context;
    const pause=()=>new Promise(resolve=>setTimeout(resolve,0));
    await pause();
    if (!active()) return;
    const s=state();
    renderer.shadowMap.enabled=next.kind==='study' && s.windowShadow;
    place.update?.(elapsed,s);
    compileExtras(next.kind==='study');
    renderer.compile(scene,camera);

    // Upload maps while the driver links the programs. Never touch a scene
    // that has been replaced or released during a yield.
    await pause();
    if (!active()) return;
    let slice=performance.now();
    // Three r160 normally does the uniform lookups during draw. Let each
    // program complete its normal shader checks, but not all in one task.
    for (const item of [...sceneResources(),...renderer.info.programs]) {
      if (item.isTexture && item.version) renderer.initTexture(item);
      else if (item.isInstancedMesh && !item.boundingSphere) item.computeBoundingSphere();
      else if (item.getUniforms) item.getUniforms();
      else continue;
      if (performance.now()-slice>=10) {
        await pause();
        if (!active()) return;
        slice=performance.now();
      }
    }
  }
  async function prepareWorld(next) {
    if (!NightQuality.preparePrograms) return;
    size();
    // The orbit builder binds its hover handlers to the actual canvas.
    // Keep it behind the arrival view, with the path controls still unmounted.
    host.prepend(canvas);
    build(false,next);
    key=next.kind+'/'+next.variant;
    const room=scene, active=()=>scene===room && !dead && !context;
    await new Promise(resolve=>setTimeout(resolve,0));
    if (!active()) return;
    renderer.shadowMap.enabled=false;
    // Wet streets and the pond render into a linear target before the screen.
    // Compile both color spaces, without drawing or advancing either mirror.
    if (place.mirror) {
      try {
        renderer.setRenderTarget(place.mirror);
        renderer.compile(scene,camera);
      } finally {renderer.setRenderTarget(null);}
    }
    renderer.compile(scene,camera);
    await NightQuality.preparePrograms(renderer,active,sceneResources());
  }
  function set(next) {
    if (dead) return;
    NightQuality.reset();
    slowDustFrames=0;
    if (!canvas.isConnected) host.prepend(canvas);
    endFlight(); const nextKey = next.kind + '/' + next.variant;
    context = next; const resized = size();
    if (nextKey !== key || resized || Math.abs(aspectBuilt - width/height) > .01) build();
    else if (place.stops) {turnBar.replaceChildren();passage.set(place);}
    key = nextKey;
    pointer = null; yaw = pitch = drawnX = drawnY = hoverX = hoverY = 0;
    refreshPins(next.labels);
    draw(performance.now(), true); wake();
  }
  function refreshPins(nodes) {
    labels = nodes.map(node => ({node, point:selection.find(([id]) => id === (node.dataset.anchor || node.dataset.to))?.[1]})).filter(x => x.point);
    if (!window.NightStudio && window.fitLettering && ['study','atlas'].includes(context.kind)) {
      place.lettering ||= fitLettering(T,scene,place,labels,width,height,context.kind==='atlas');
      for (const label of labels) {
        label.plate=place.lettering.get(label.node.dataset.to);
        label.node.toggleAttribute('data-mounted',!!label.plate);
      }
    }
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
    if (pointer?.surface.hasPointerCapture(pointer.id)) pointer.surface.releasePointerCapture(pointer.id);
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
  function easeLook(x,y,ease) {
    drawnX += (x-drawnX)*ease;
    drawnY += (y-drawnY)*ease;
    // An asymptotic sub-pixel drift keeps invalidating a stationary camera's depth plate.
    if (place.draw && ease && Math.abs(x-drawnX)+Math.abs(y-drawnY)<.00001) {
      drawnX=x;drawnY=y;
    }
  }
  function projectTools() {
    if (place?.stops) window.NVVisits?.active?.frame?.(camera,place,passage);
  }
  function draw(now, force = false, s = state()) {
    if (!context || !place || dead) return;
    if (s.modal || document.hidden) {last=0; return;}
    renderer.shadowMap.enabled = context.kind === 'study' && s.windowShadow;
    // An immediate draw can run after the browser timestamp of the next
    // scheduled frame. Never wind animation clocks back past frame zero.
    const dt = last ? clamp((now-last)/1000,0,.08) : 0;
    last = Math.max(last,now);
    if (s.motion) elapsed += dt;
    place.update?.(elapsed,s);
    // Hold the visitor's look direction while inspecting a landmark.
    if (place.stops) {
      const ease = !s.motion || force ? 1 : 1-Math.exp(-dt*9);
      if (!host.classList.contains('inspecting')) easeLook(yaw,pitch,ease);
      passage.frame(camera,now,s,drawnX/(drawnX<0 ? leftSweep() : .43),drawnY/.15,host.dataset.inspection==='remix');
      projectTools();
      if (place.keepsakes) window.NVPerch?.align?.(place.perch,place.keepsakes,camera,width,height);
      if (place.draw) place.draw(renderer,scene,camera);
      else renderer.render(scene,camera);
      return;
    }
    eye.fromArray(place.eye); aim.fromArray(place.aim);
    const distance = eye.distanceTo(aim);
    let shiftX = 0, shiftY = 0;
    if (place.anchors[context.focus]) {
      const target = vector(place.targets?.[context.focus] || place.anchors[context.focus]);
      eye.lerp(target, .40); aim.copy(target);
      if (width < 700) shiftY = .21;
      else shiftX = document.querySelector('.sheet.right') ? .19 : -.19;
    } else if (context.kind !== 'atlas') {
      // A small orbit reveals depth through occlusion.
      const ease = flight ? 0 : !s.motion || force ? 1 : 1-Math.exp(-dt*7);
      easeLook(yaw+(s.motion ? hoverX : 0),pitch+(s.motion ? hoverY : 0),ease);
      // A narrow window needs a smaller sweep; otherwise one finger takes
      // the whole room past the lens and exposes the back of the set.
      const sweep=drawnX*(place.lettering ? Math.min(.95,camera.aspect*.68) : 1);
      eye.x += distance * sweep * .26; eye.y += distance * drawnY * .16;
      forward.subVectors(aim,eye).applyEuler(new T.Euler(drawnY*.68,-sweep,0,'YXZ')); aim.copy(eye).add(forward);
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
      if (flight.inspect && context.kind==='study') {
        if (width<=700) shiftY=.21*k;
        else shiftX=-.18*k;
      }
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
    const plaques = width <= 700 && (context.kind === 'study' || context.kind === 'atlas' || projectFor(context.kind)) ? [] : null;
    for (const {node,point,plate} of labels) {
      projected.copy(plate?.point || point).project(camera);
      // Keep subpixel precision: snapping to CSS pixels makes slow camera moves step.
      let x = (.5+projected.x/2)*width, y = (.5-projected.y/2)*height;
      // Mounted controls leave the viewport with their owners. The hatch
      // still uses the floor lip for its anchor, rather than its center.
      if (plate) {
        y-=node.offsetHeight/2;
      } else if (!place.lettering) {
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
    if (place.draw) place.draw(renderer,scene,camera);
    else renderer.render(scene,camera);
    if (primerMaterials.size) releasePrimers();
    arrived?.();
  }
  function tick(now) {
    frame = 0;
    try {
      const current=state();
      if (!context || dead || document.hidden || current.modal) {last=0;NightQuality.reset();return;}
      // The Studio chart is slow-moving. Limit its idle redraws, not flights.
      if(context.kind==='atlas' && place.update && !flight && current.motion && last && now-last<60){wake();return;}
      const adaptive=!flight && current.motion && context.kind!=='atlas';
      if (!adaptive) NightQuality.reset();
      const resized=adaptive && NightQuality.sample(now);
      if (resized) renderer.setPixelRatio(NightQuality.ratio(width,height));
      // Only the dust moves in the resting attic. Sample the real callback
      // cadence above, but leave full-rate drawing to turns and flights.
      const dustOnly=adaptive && context.kind==='study' && !place.draw &&
        Math.abs(yaw+hoverX-drawnX)+Math.abs(pitch+hoverY-drawnY)<.00001;
      if (dustOnly && !resized && last && now-last<60) {wake();return;}
      if (!dustOnly) slowDustFrames=0;
      else if (last) slowDustFrames=now-last>150 ? slowDustFrames+1 : 0;
      // A software renderer can take hundreds of milliseconds per frame.
      // Lighten the next turn before parking; explicit quality still wins.
      const park=slowDustFrames>=2;
      if (park && NightQuality.backOff?.()) renderer.setPixelRatio(NightQuality.ratio(width,height));
      draw(now,false,current);
      if (park) {last=0;NightQuality.reset();return;}
      const s=state();
      if (!context || s.modal || (context.kind === 'atlas' && !place.update && !flight?.arrive)) {last=0;return;}
      if (flight?.arrive || s.motion) wake();
    } catch (error) {fail(error);}
  }
  function wake() {if (context && !dead && !frame && !document.hidden && !state().modal) frame=requestAnimationFrame(tick);}
  function suspend() {
    const previousScreen=context?.screen;
    leavePath();
    cancelAnimationFrame(frame); frame=last=0; endFlight(); context=pointer=null;
    // Release the previous world before decoding its successor, even if that fetch fails.
    release(); key=null; labels=[]; selection=[];
    canvas.remove(); canvas.classList.remove('dragging');
    return previousScreen;
  }
  const leftSweep=()=>place?.islandView ? .30 : .43;
  function turn(amount) {if (dead || flight || context?.kind === 'atlas') return; yaw=clamp(yaw+amount,-leftSweep(),.43); hoverX=0; wake();}
  const events = new AbortController();
  const listen = (obj,type,handler) => obj.addEventListener(type,handler,{signal:events.signal});
  function returnToDesk() {
    yaw=pitch=hoverX=hoverY=0;wake();
  }
  listen(host,'focusin',e=>{
    if (context?.kind!=='study' || !e.target.matches('.pin:focus-visible') || flight) return;
    const r=e.target.getBoundingClientRect();
    if(r.left<0 || r.right>width || r.top<0 || r.bottom>height) returnToDesk();
  });
  listen(window,'keydown',e=>{
    if(context?.kind!=='study' || flight || e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey ||
      e.key.toLowerCase()!=='r' || e.target.closest?.('input,select,textarea,dialog,[contenteditable],#panel')) return;
    returnToDesk();
  });
  // A browser fling can swallow the next tap. Keep the non-passive listener
  // on the swipe surface, not on scrollable dialogs or the whole viewer.
  function preventFling(e) {
    if (pointer?.drag && pointer.surface===e.currentTarget && context?.kind!=='atlas' && e.touches.length===1 && e.cancelable) e.preventDefault();
  }
  const guardSwipe=surface=>surface.addEventListener('touchmove',preventFling,{passive:false,signal:events.signal});
  guardSwipe(canvas);
  // The street projects buttons over the lens. Track the same gesture on
  // either surface, but leave capture (and a stationary click) on its owner.
  const onPointer=(type,handler)=>host.addEventListener(type,handler,{capture:true,signal:events.signal});
  onPointer('pointerdown',e=>{
    const street=e.pointerType==='touch' && place?.stops && window.NVVisits?.active?.walkOnSwipe;
    // A pinch can start on the water and finish on a projected tool.
    if (e.target===canvas || (!e.isPrimary && context?.kind==='garden') ||
        (street && e.target.closest('.rn-sign,.rn-shelf .nv-modeled button'))) startPointer(e,e.target,street);
  });
  function startPointer(e,surface=canvas,street=false) {
    if (!e.isPrimary) {pointer=null;canvas.classList.remove('dragging');return;}
    if (!context || e.button !== 0 || pointer || flight || context.focus || host.classList.contains('inspecting')) return;
    pointer={id:e.pointerId,surface,street,x:e.clientX,y:e.clientY,yaw,pitch,drag:false};
    surface.setPointerCapture(e.pointerId);
    if (surface!==canvas) guardSwipe(surface);
  }
  function movePointer(e) {
    if (flight || !context || context.focus || host.classList.contains('inspecting')) return;
    if (pointer && pointer.id===e.pointerId) {
      const dx=e.clientX-pointer.x, dy=e.clientY-pointer.y;
      if (!pointer.drag && Math.hypot(dx,dy)>5) {
        pointer.drag=true;
        // Lock a street swipe to one axis. Turning stays available on a
        // horizontal drag; a mouse can still tilt up and down anywhere.
        if (pointer.street && Math.abs(dy)>Math.abs(dx)) {
          pointer.walk=passage.position;
        }
      }
      if (pointer.drag && context.kind !== 'atlas') {
        if (pointer.walk!==undefined) {
          passage.move(pointer.walk-dy/Math.max(140,height*.42));
          return;
        }
        yaw=clamp(pointer.yaw-dx/width*.95,-leftSweep(),.43);
        pitch=clamp(pointer.pitch+dy/height*.35,-.15,.15);
        hoverX=hoverY=0; canvas.classList.add('dragging'); wake();
      }
    } else if (e.target===canvas && e.pointerType==='mouse' && context.kind !== 'atlas') {
      const rect=canvas.getBoundingClientRect();
      hoverX=((e.clientX-rect.left)/width-.5)*.06; hoverY=(.5-(e.clientY-rect.top)/height)*.045; wake();
    }
  }
  onPointer('pointermove',movePointer);
  // A projected control can hand off a drag after the tap threshold. Include
  // that first movement, even if the next event will be the release.
  function dragFrom(start,e) {
    startPointer(start);
    if (pointer?.id===e.pointerId) movePointer(e);
  }
  listen(canvas,'pointerleave',e=>{
    if (flight) return;
    if (e.relatedTarget?.closest?.('.pin')) {
      // A label overlays the canvas. Hold the displayed pose rather than
      // easing back to center and moving the button out from under the mouse.
      hoverX=drawnX-yaw; hoverY=drawnY-pitch;
    } else {hoverX=hoverY=0;}
    wake();
  });
  function cast(e) {
    const rect=canvas.getBoundingClientRect();
    coords.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
    ray.setFromCamera(coords,camera);
    return ray;
  }
  // Projected buttons and exposed canvas pixels see the same rendered pose.
  function controlAt(e) {return place?.controlAt?.(cast(e));}
  onPointer('pointerup',e=>{
    if (!pointer || pointer.id!==e.pointerId) return;
    const {drag,surface,street}=pointer; pointer=null; canvas.classList.remove('dragging');
    if (drag) {
      // Short drags can still earn a compatibility click. Cancel only this
      // finger's touchend, even if the shop has moved out from under it.
      if (street) surface.addEventListener('touchend',end=>{
        if (end.cancelable && !end.touches.length) end.preventDefault();
      },{once:true,passive:false,signal:events.signal});
      return;
    }
    if (surface!==canvas || flight || !context || context.focus) return;
    // A ray pick can travel on pointerup, before the browser targets its
    // compatibility click. A cached destination reuses this very canvas.
    let handled=false;
    if (e.pointerType==='touch' && e.isPrimary) {
      const origin=context;
      canvas.addEventListener('touchend',end=>{
        if (end.cancelable && !end.touches.length && (handled || context!==origin)) end.preventDefault();
      },{once:true,passive:false,signal:events.signal});
    }
    cast(e);
    if (place.pick) {
      if (Nightfall.restoreControls()) return;
      const action=place.controlAt?.(ray);
      if (action) {handled=true;NVVisits.press(action);return;}
      const hit=place.pick(ray);
      if (hit==='curtain') {handled=true;NVVisits.press('curtain');}
      else if (hit==='island') {handled=true;passage.faceIsland();}
      else if (hit) {handled=true;pick('remix');}
      return;
    }
    for (const h of ray.intersectObjects(scene.children,true)) {
      if (context.kind==='study' && window.NVLoft) {
        const detail=h.object.material?.userData;
        if (detail?.volume) {NVLoft.books();return;}
        if (detail?.lightSwitch) {NVLoft.switchLamp();return;}
      }
      let o=h.object;
      while(o && !o.userData.destination) o=o.parent;
      if (o && labels.some(l=>l.node.dataset.to===o.userData.destination)) {
        const id=o.userData.destination;
        pick(id); break;
      }
    }
  });
  function cancelPointer(e) {
    if (pointer?.id!==e.pointerId) return;
    // The garden prop loses capture when its drag transfers to the canvas.
    if (e.type==='lostpointercapture' && e.target!==pointer.surface) return;
    pointer=null; canvas.classList.remove('dragging');
  }
  onPointer('pointercancel',cancelPointer);
  onPointer('lostpointercapture',cancelPointer);
  listen(document,'visibilitychange',()=>{last=0;NightQuality.reset();wake();});
  if (window.NightStudio) listen(window,'night:edition',()=>{
    if (!context || dead) return;
    try {build(true); if (flight) flight.reframe=true; draw(performance.now(),true);wake();}
    catch (error) {fail(error);}
  });
  const observer=new ResizeObserver(()=>{
    if (!context || dead) return;
    try {if(size()){build(true);if(flight) flight.reframe=true;refreshPins(labels.map(l=>l.node));last=0;wake();}} catch(e){fail(e);}
  });
  observer.observe(host);
  function fail(error) {
    if(dead) return; dead=true;
    leavePath();passage?.dispose();
    cancelAnimationFrame(frame); endFlight(); events.abort(); observer.disconnect(); release(); renderer.dispose(); canvas.remove(); onFailure(error);
  }
  listen(canvas,'webglcontextlost',()=>fail(new Error('3D graphics context lost')));
  return {prepareHome,prepareWorld,set,refreshPins,fly,inspect,dismiss,turn,dragFrom,wake,suspend,fail,controlAt,projectTools};
};
})();
