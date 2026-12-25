// A route is a continuous path through the model. Stops are bookmarks on it,
// not separate scenes. The space owns the path; this controller owns the lens.
window.createPassage = function createPassage(T, {host, enabled, wake, resetLook, turn}) {
  const clamp=T.MathUtils.clamp, radians=T.MathUtils.degToRad;
  const eye=new T.Vector3(), target=new T.Vector3(), point=new T.Vector3();
  const bar=document.createElement('div');
  bar.className='passage';
  bar.setAttribute('role','group');
  bar.setAttribute('aria-label','Explore in 3D');
  const chevron='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m9 5 7 7-7 7"/></svg>';
  bar.innerHTML=`<button type="button" aria-label="Previous viewpoint" aria-keyshortcuts="S ArrowDown">${chevron}</button>
    <button type="button" class="bearing" title="Return to start (R)" aria-keyshortcuts="R"><span></span><i aria-hidden="true"></i></button>
    <button type="button" aria-label="Next viewpoint" aria-keyshortcuts="W ArrowUp">${chevron}</button>
    <span class="route-help" aria-live="polite"></span>`;
  const [prev,home,next]=bar.querySelectorAll('button');
  for (const arrow of [prev,next]) {
    const destination=document.createElement('span');
    destination.className='passage-stop';
    arrow.append(destination);
  }
  const label=home.firstElementChild, marks=home.lastElementChild, help=bar.lastElementChild;
  const events=new AbortController();
  // The visitor carries a small brass finder. Only unfasten the guide on
  // request: neither the route names nor the exits follow the camera.
  const clasp=document.createElement('button');
  clasp.type='button';clasp.className='guide-clasp';
  clasp.setAttribute('aria-label','Open field guide');
  clasp.setAttribute('aria-haspopup','dialog');
  clasp.title='Field guide · project book and star chart';
  clasp.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
    <path d="M12 6Q8 3 2 5v14q5-2 10 1 5-3 10-1V5q-6-2-10 1v14"/><path d="M17 6v6l-2-2-2 2V6" fill="currentColor"/></svg>`;
  const guide=document.createElement('dialog');
  guide.className='route-folio';
  guide.setAttribute('aria-label','Field guide');
  guide.innerHTML=`<button type="button" aria-label="Close field guide" autofocus>×</button>
    <small>Field guide</small><h2></h2><p></p>
    <p data-directions></p>
    <div><button type="button" data-route="island" hidden>Garden theater</button>
    <button type="button" data-route="book">Project book</button>
    <button type="button" data-route="chart">Star chart</button></div>`;
  clasp.onclick=()=>{
    if (!enabled()) return;
    guide.querySelector('[data-route=island]').hidden=!space.islandView;
    guide.querySelector('h2').textContent=label.textContent;
    guide.querySelector('p').textContent=`${current+1} / ${limit()+1}`+(current<limit()?`   ·   Next: ${next.title}`:'   ·   End of path');
    const directions=window.NVVisits?.active?.directions ||
      'Drag to look around. The arrows take you to the next or previous stop. Tap the compass to return to the start.';
    guide.querySelector('[data-directions]').textContent=directions+
      (space.islandView ? ' At the theater, pull the gold ring to pause or play.' : '');
    document.body.append(guide);guide.showModal();
  };
  guide.onkeydown=e=>e.stopPropagation(); // Leave Escape to the native dialog, not the scene beneath.
  guide.onclose=()=>{if(!guide.open) guide.remove();};
  guide.onclick=e=>{
    const action=e.target.closest('button');
    if(!action && e.target!==guide) return;
    guide.close();clasp.focus({preventScroll:true});
    const key=action?.dataset.route;
    if(key==='island')return faceIsland();
    if(key) document.querySelector(`.nv-perch [data-${key}]`)?.click();
  };
  function putAway() {guide.close();guide.remove();bar.remove();}
  let space, distance=0, speed=0, goal=0, current=-1, inspect=0, framed, last=0;
  const limit=()=>space.stops.length-1;
  function announce() {
    const index=Math.round(goal);
    if (index===current) return;
    current=index;
    const {name}=space.stops[index];
    label.textContent=name;
    home.setAttribute('aria-label',`${name} · Return to start`);
    help.textContent=`${name}, viewpoint ${index+1} of ${limit()+1}. Drag to look. Scroll or use W and S to move.`;
    for (const [i,dot] of [...marks.children].entries()) dot.classList.toggle('here',index===i);
    prev.title=index ? space.stops[index-1].name : 'Start of path';
    next.title=index<limit() ? space.stops[index+1].name : 'End of path';
    for (const arrow of [prev,next]) {
      arrow.lastElementChild.textContent=arrow.title;
      arrow.setAttribute('aria-description',arrow.title);
    }
  }
  function move(to, recenter=false) {
    if (!space || !enabled()) return;
    const destination=clamp(to,0,limit());
    if (destination===goal && !recenter) return;
    goal=destination;
    prev.setAttribute('aria-disabled',String(goal===0));
    next.setAttribute('aria-disabled',String(goal===limit()));
    announce();resetLook();wake();
  }
  const step=direction=>move(direction>0 ? Math.floor(goal+.001)+1 : Math.ceil(goal-.001)-1);
  const reset=()=>move(0,true);
  function faceIsland(){
    if(!space?.islandView || !enabled())return;
    move(1,true);
    turn(-2);
  }
  prev.onclick=()=>step(-1); next.onclick=()=>step(1); home.onclick=reset;
  const editable=e=>e.target.closest?.('input,select,textarea,dialog,[contenteditable]');
  window.addEventListener('keydown',e=>{
    if (!space || !enabled() || e.defaultPrevented || e.isComposing || e.altKey || e.shiftKey || e.ctrlKey || e.metaKey || editable(e)) return;
    const key=e.key.toLowerCase();
    // A comparison slider owns the arrows, but not the travel shortcuts.
    if (key.startsWith('arrow') && e.target.closest?.('[role=slider]')) return;
    if (['w','s','arrowup','arrowdown'].includes(key)) {
      const direction=(key==='w' || key==='arrowup') ? 1 : -1;
      if (!e.repeat) step(direction);
    } else if (key==='r') reset();
    else if (['a','d','arrowleft','arrowright'].includes(key)) turn(key==='a' || key==='arrowleft' ? -1 : 1);
    else return;
    e.preventDefault();
  },{signal:events.signal});
  host.addEventListener('wheel',e=>{
    if (!space || !enabled() || e.ctrlKey || e.metaKey || e.altKey || editable(e) || Math.abs(e.deltaX)>Math.abs(e.deltaY)) return;
    const delta=e.deltaY*(e.deltaMode===1 ? 20 : e.deltaMode===2 ? 640 : 1);
    if (!delta) return;
    e.preventDefault();
    move(goal+clamp(delta/550,-1,1));
  },{passive:false,signal:events.signal});
  function set(model,reset=true) {
    space=model;
    if (!space) {putAway();return;}
    const visiting=!!document.querySelector('.nv-perch');
    bar.classList.toggle('finder',visiting);
    if (!visiting) clasp.remove();
    else if (clasp.parentNode!==bar) bar.append(clasp); // Moving a focused button on resize blurs it.
    if (reset) {goal=distance=speed=inspect=last=0;framed=null;}
    else {goal=clamp(goal,0,limit());distance=clamp(distance,0,limit());}
    if (!bar.isConnected) host.append(bar);
    marks.replaceChildren(...space.stops.map(()=>document.createElement('b')));
    current=-1;
    prev.setAttribute('aria-disabled',String(goal===0));next.setAttribute('aria-disabled',String(goal===limit()));
    announce();
  }
  function frame(camera,now,s,yaw,pitch,inspecting=false) {
    const dt=last ? clamp((now-last)/1000,0,.12) : 0;
    last=Math.max(last,now);
    const ease=s.motion ? 1-Math.exp(-dt*6.5) : 1;
    // Critically damped dolly: build speed from rest instead of lurching
    // most of the way to the next stop on the first slow frame. A reversal
    // brakes immediately. No overshoot or travel while motion is disabled.
    const gap=goal-distance;
    if (!s.motion || Math.abs(gap)<.0001) {distance=goal;speed=0;}
    else if (dt) {
      if(speed*gap<0) speed=0;
      const decay=Math.exp(-10*dt), slope=10*gap-speed;
      const delta=gap-(gap+slope*dt)*decay;
      speed=clamp((speed+10*slope*dt)*decay,-3,3);
      distance+=Math.sign(gap)*Math.min(Math.abs(gap),Math.abs(delta),3*dt);
    }
    const i=Math.floor(distance), k=distance-i;
    const from=space.stops[i],to=space.stops[Math.min(i+1,limit())];
    eye.fromArray(from.eye).lerp(point.fromArray(to.eye),k);
    target.fromArray(from.aim).lerp(point.fromArray(to.aim),k);
    let fov=T.MathUtils.lerp(from.fov,to.fov,k);
    const focus=inspecting && space.inspect?.(s);
    if (focus) framed=focus;
    inspect=T.MathUtils.lerp(inspect,focus ? 1 : 0,ease);
    if (inspect<.0001) inspect=0;
    if (inspect && framed) {
      eye.lerp(point.fromArray(framed.eye),inspect);
      target.lerp(point.fromArray(framed.aim),inspect);
      fov=T.MathUtils.lerp(fov,framed.fov,inspect);
    }
    // A fixed vertical lens becomes a fisheye-like sweep on a wide screen.
    // Preserve the framed subject's size by backing up along the sightline.
    const half=Math.tan(radians(fov/2)),maxHalf=Math.tan(radians(50))/camera.aspect;
    if (half>maxHalf) {
      eye.sub(target).multiplyScalar(half/maxHalf).add(target);
      fov=T.MathUtils.radToDeg(2*Math.atan(maxHalf));
    }
    camera.position.copy(eye);camera.lookAt(target);
    const [wide,high]=space.limits || [52,21];
    camera.rotation.reorder('YXZ');
    const bearing=camera.rotation.y;
    camera.rotation.y-=radians(wide)*yaw*(1-inspect);
    // Follow the gap between the paper and stage as we round the fork.
    // Finish the dolly before the turn: small adjustments near the easel
    // are pure pans and retain the same plant samples and reflection eye.
    const side=space.islandView;
    const reach=side && yaw<0 ? 1-T.MathUtils.smoothstep(distance,1,2) : 0;
    if(reach){
      const turn=-yaw,amount=T.MathUtils.smoothstep(turn,0,.8)*reach;
      const aim=side.aim, start=Math.atan2(eye.x-aim.x,eye.z-aim.z);
      if(amount===1)camera.position.copy(side.eye);
      else camera.position.lerp(side.eye,amount);
      const toward=Math.atan2(camera.position.x-aim.x,camera.position.z-aim.z);
      camera.rotation.y=T.MathUtils.lerp(camera.rotation.y,toward+(bearing-start)*(1-turn),reach);
      camera.rotation.x=T.MathUtils.lerp(camera.rotation.x,side.pitch,amount);
      fov=T.MathUtils.lerp(fov,side.fov,amount);
    }
    if (clasp.isConnected) {
      const angle=`${Math.round(reach ? T.MathUtils.radToDeg(camera.rotation.y-bearing) : -wide*yaw)}deg`;
      if (home.style.getPropertyValue('--needle')!==angle) home.style.setProperty('--needle',angle);
    }
    camera.rotation.x=clamp(camera.rotation.x+radians(high)*pitch*(1-inspect),-1.53,1.53);
    if (camera.fov!==fov) {camera.fov=fov;camera.updateProjectionMatrix();}
    camera.updateMatrixWorld();
  }
  return {set,frame,move,faceIsland,get position(){return distance;},get moving(){return goal!==distance;},dispose(){events.abort();putAway();}};
};
