// Shared by the observatory and Twin Peaks. CSS and picking always use logical pixels.
window.NightQuality = (() => {
  const levels = ['low','balanced','high'];
  const params = new URL(location.href).searchParams;
  const requested = levels.indexOf(params.get('quality'));
  const illustrated = params.get('quality')==='illustrated';
  if (!illustrated && params.get('studio')==='1') {
    // Only the opt-in visits install studio builders. Keep an edition across documents.
    const garden=params.get('garden');
    window.NightStudio = {original:params.get('edition')==='original',
      garden:['three','direct'].includes(garden)?garden:'batched'};
  }
  const memory = navigator.deviceMemory;
  let ceiling = requested >= 0 ? requested : memory <= 2 ? 0 : memory <= 4 || navigator.connection?.saveData ? 1 : 2;
  let level = ceiling;
  document.body.dataset.quality = illustrated ? 'illustrated' : levels[level];

  function use(next) {
    level = next;
    document.body.dataset.quality = levels[level];
  }
  function safeMode() {
    ceiling = 0;
    use(0);
  }
  // A parked animation won't produce enough samples for the normal ramp.
  // Keep the ceiling intact so a healthy foreground scene can recover.
  function backOff() {
    if (requested>=0 || !level) return false;
    use(0);
    reset();
    return true;
  }
  function context(canvas) {
    function open(options) {
      for (const type of ['webgl2','webgl']) {
        try {
          const gl=canvas.getContext(type,options);
          if (gl && !gl.isContextLost()) return gl;
        } catch { /* Some embedded views throw instead of returning null. */ }
      }
      return null;
    }
    const options = {alpha:false,stencil:false};
    if (level) {
      // Let the browser flag software rendering without collecting a device identifier.
      const gl = open({...options,powerPreference:'low-power',antialias:level===2,failIfMajorPerformanceCaveat:requested<0});
      if (gl) return gl;
    }
    // Let the host choose its available adapter, including software WebGL.
    const gl = open({...options,antialias:false});
    if (gl) safeMode();
    return gl;
  }
  // Start the long downloads while the other deferred scripts run. Check
  // support on the actual canvas, not a throwaway second WebGL context.
  let initialSurface;
  if (document.currentScript?.hasAttribute('data-attic') && !illustrated &&
      location.protocol!=='file:' && !location.hash && (!params.has('view') || params.get('view')==='attic')) {
    const canvas=document.createElement('canvas');
    const gl=context(canvas);
    initialSurface=gl ? {canvas,context:gl} : null;
    if (gl) {
      for (const href of ['vendor/three.min.js','observatory.js','scenes/study.js']) {
        const link=document.createElement('link');
        link.rel='preload';link.as='script';link.href=href;link.fetchPriority='high';
        document.head.append(link);
      }
    }
  }
  function takeSurface() {
    const ready=initialSurface;
    initialSurface=undefined;
    return ready;
  }
  function carry(url) {
    if (illustrated) url.searchParams.set('quality','illustrated');
    if (requested >= 0) url.searchParams.set('quality',levels[requested]);
    if (window.NightStudio) {
      url.searchParams.set('studio','1');
      if (params.get('review')==='1') url.searchParams.set('review','1');
      if (params.has('garden')) url.searchParams.set('garden',NightStudio.garden);
      if (NightStudio.original) url.searchParams.set('edition','original');
      else url.searchParams.delete('edition');
    }
  }

  // Sample animation callbacks, not draw calls (some views intentionally draw at 30 Hz).
  // Back off after two slow windows. Require longer headroom to try a step up,
  // and don't try the same upgrade again if it immediately proved too costly.
  let last,elapsed,frames,slow,fast,trial;
  function reset() {
    last=elapsed=frames=slow=fast=trial=0;
  }
  reset();
  function sample(now) {
    if (requested>=0 || !ceiling) return false;
    const gap=now-last;
    if (!last || gap<=0 || gap>750) {reset();last=now;return false;}
    last=now;
    elapsed+=gap;
    frames++;
    if (elapsed<600 || frames<4) return false;
    const ms=elapsed/frames;
    elapsed=frames=0;
    slow=ms>38 ? slow+1 : 0;
    fast=ms<19 ? fast+1 : 0;
    if (slow>=2 && level>0) {
      if (trial) ceiling=level-1;
      use(level-1);
      reset();
      return true;
    }
    if (fast>=10 && level<ceiling) {
      use(level+1);
      reset();
      trial=6;
      return true;
    }
    if (trial) trial--;
    return false;
  }

  function ratio(w,h) {
    const dpr = devicePixelRatio || 1;
    const scale = [.74,1,w < 700 ? 1.4 : 1.6][level];
    const pixels = [500000,1000000,2100000][level];
    return Math.min(dpr,scale,Math.sqrt(pixels/(w*h)));
  }

  // Scale the backing store, not the artist's coordinates. Leave type and small decals sharp.
  function paint(w,h,draw) {
    const canvas = document.createElement('canvas');
    const half = Math.max(w,h) > [1024,2048,Infinity][level];
    canvas.width = half ? w/2 : w;
    canvas.height = half ? h/2 : h;
    const ctx = canvas.getContext('2d');
    if (half) ctx.scale(.5,.5);
    draw(ctx,w,h);
    return canvas;
  }

  // Ripples animate in the water shader. Rendering the entire world a second
  // time can wait when the camera is stationary, but never during a turn.
  function reflection(T,target) {
    const {width,height} = target;
    const pose = new T.Matrix4(), lens = new T.Matrix4();
    let lastTime = -Infinity, previousLevel, previousTint;
    return (camera,time=0,tint) => {
      if (level!==previousLevel) {
        const scale = [.5,.75,1][level];
        target.setSize(width*scale,height*scale);
        previousLevel=level;
      } else if (previousTint===tint && pose.equals(camera.matrixWorld) && lens.equals(camera.projectionMatrix)
        && time-lastTime<=[Infinity,.12,0][level]) return false;
      pose.copy(camera.matrixWorld);
      lens.copy(camera.projectionMatrix);
      previousTint=tint;
      lastTime=time;
      return true;
    };
  }
  // Three r160 links on compile(), but normally waits for each program and
  // looks up its uniforms inside the first draw. Keep those waits off the
  // draw path. A driver without parallel compilation still gets short batches.
  async function preparePrograms(renderer,active,resources=[]) {
    const pause=()=>new Promise(resolve=>setTimeout(resolve,0));
    const programs=renderer.info.programs.slice();
    const deadline=performance.now()+2000;
    renderer.getContext().flush();
    await pause();
    // Uploading an image or querying a completed program can still force
    // a driver round trip behind every other queued link. Wait as a group.
    while (active() && performance.now()<deadline && programs.some(p=>p.isReady && !p.isReady())) await pause();
    let start=performance.now();
    for (const item of [...programs,...resources]) {
      if (!active()) return;
      if (item.getUniforms) item.getUniforms();
      else if (item.isTexture && item.version && !item.isRenderTargetTexture) renderer.initTexture(item);
      else continue;
      if (performance.now()-start>=10) {
        await pause();
        start=performance.now();
      }
    }
  }
  return {illustrated,ratio,paint,context,takeSurface,carry,safeMode,backOff,sample,reset,reflection,preparePrograms,get low(){return level===0;},get high(){return level===2;}};
})();
