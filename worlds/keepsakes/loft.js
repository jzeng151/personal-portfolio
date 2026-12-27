// Object actions shared by the live room and the illustrated view.
window.NVLoft = (() => {
  let unlocked=false, purple=false, activeStation;
  try {
    unlocked=localStorage.getItem('nv.hatch')==='open';
    purple=localStorage.getItem('nv.color')==='3';
  } catch { /* Private windows can still play for the current session. */ }
  const library=document.createElement('dialog');
  library.id='nv-library';
  library.setAttribute('aria-label','Project books');
  document.body.append(library);
  library.addEventListener('close',()=>{
    if (library.open) return;
    library.replaceChildren();
    presentScene();
    viewer?.wake();
  });
  function refreshLight() {
    // The Studio long exposure caches a stationary room. Request the same
    // rebuild as a proof change, preserving the edition, camera and journal.
    if(viewer && document.body.dataset.studioScene==='study')window.dispatchEvent(new Event('night:edition'));
    viewer?.wake();
  }
  function tint(stage) {
    const previous=purple;
    purple=stage===3;
    document.body.classList.toggle('ink-light',purple);
    if(previous!==purple)refreshLight();
  }
  document.body.classList.toggle('ink-light',purple);

  function furnish(room,scene,aspect) {
    const portrait=aspect<1.02;
    // Seat the brass plate on the tripod instead of in the window.
    room.anchors.explore=portrait?[-.46,2.20,-1.13]:[-.83,2.26,-1.12];
    const lamps=[];
    scene.traverse(part=>{
      if (part.isPointLight && part.color.r>part.color.b) lamps.push([part,part.color.clone()]);
    });
    const draw=room.update;
    let previous=false;
    room.update=(t,s)=>{
      draw?.(t,s);
      if (purple===previous) return;
      previous=purple;
      for(const [light,original] of lamps) {
        if (purple) light.color.set('#bc6aff'); else light.color.copy(original);
      }
    };
  }
  // Percentages on the five illustrated crops, in HOME_FRAMES order.
  function spot(id,frame) {
    const shelf=[[18.1,81.54,8],[31.58,81.54,8],[88.6,41.55,10],[83.03,40.33,11],[76.1,40.33,11]];
    if(id==='library'){
      const [x,y]=[[39.47,45.11],[43.92,45.11],[40.19,49.02],[41.47,48.88],[43.26,48.88]][frame];
      pins.style.setProperty('--tripod-x',x+'%');
      pins.style.setProperty('--tripod-y',y+'%');
      return shelf[frame];
    }
    const [x,y,width]=[[61.29,97.49,33.38],[56.52,97.49,19.28],[46.53,89.94,9.46],
      [46.93,97.02,8.36],[47.57,97.02,6.62]][frame];
    pins.style.setProperty('--lip-x',x+'%');
    pins.style.setProperty('--lip-y',y+'%');
    pins.style.setProperty('--lip-width',width+'%');
    return [x,y-6,0];
  }
  function switchLamp() {
    // The glass shade and keyboard-accessible light menu use the same setting.
    const mood=document.getElementById('mood');
    mood.value=mood.value==='moon'?'dusk':'moon';
    mood.dispatchEvent(new Event('change'));
  }
  function books(id) {
    if (library.open || inspection) return;
    const host=document.createElement('div');
    const notice=document.createElement('div');
    notice.className='nv-books';
    notice.innerHTML=`<div class="nv-rail"><p role="status">Opening the shelf…</p>
      <button type="button" class="nv-dismiss">Close <span aria-hidden="true">×</span></button></div>`;
    const close=notice.querySelector('button');
    close.onclick=()=>library.close();
    host.append(notice);
    library.replaceChildren(host);
    library.showModal();
    loadScript('keepsakes/books.js',{ready:()=>typeof window.NVBooks?.open==='function'}).then(()=>{
      if (!host.isConnected || !library.open) return;
      NVBooks.open(host,{
        currentWorld:screen,
        prepareVisit:window.warmWorld,
        keepsake:id && id===screen ? window.NVVisits?.active?.keepsake?.() : '',
        close:()=>library.close(),
        visit:key=>{
          library.close();
          if (key!==screen) visit('atlas',key);
        },
      },id);
    }).catch(()=>{
      if (!host.isConnected || !library.open) return;
      notice.querySelector('p').textContent='Couldn’t open the shelf.';
      // A failed render may already have replaced the loading controls.
      if (!notice.isConnected) {
        host.replaceChildren(notice);
        close.focus({preventScroll:true});
      }
    });
  }
  function journal() {
    NVJournal.open(panel,{
      close:()=>dismiss(true,true),unlocked,email:EMAIL,resume:RESUME,tint,
      unlock(){
        unlocked=true;
        try {localStorage.setItem('nv.hatch','open');} catch { /* This visit only. */ }
        showHatch();
        if(viewer){viewer.refreshPins([...pins.children]);refreshLight();}
        else layout();
      },enter:descend,
    });
  }
  function showHatch() {
    if(!unlocked || pins.querySelector('[data-to=hatch]'))return;
    pin('Go downstairs',0,0,0,0,'hatch').setAttribute('aria-label','Go down through the lit hatch');
  }
  function descend(){if (unlocked) visit('house','relay');}
  function upstairs(){visit('house','home','hatch');}
  function leave() {
    activeStation?.();activeStation=null;
    document.getElementById('soundings')?.remove();
    if(library.open) library.close();
  }
  async function station() {
    const host=document.createElement('main');
    host.id='soundings';
    document.body.append(host);
    document.title='Coastal station · Night Visits';
    host.innerHTML='<p role="status">Turning on the lights…</p><button>Upstairs</button>';
    host.querySelector('button').onclick=upstairs;
    try {
      if(!document.querySelector('link[data-coast]')){
        for(const name of ['station','workbench','records']){
          const link=document.createElement('link');
          link.rel='stylesheet';link.href=`keepsakes/${name}.css`;link.dataset.coast='';
          document.head.append(link);
        }
      }
      await Promise.all(['records','workbench','radio','console','station','archive'].map(file=>loadScript(`keepsakes/${file}.js`)));
      if(host.isConnected) activeStation=NVStation.open(host,upstairs);
    } catch(err) {
      if(!host.isConnected) return;
      console.warn('Station unavailable:',err.message);
      host.innerHTML='<p role="alert">The station couldn’t open. Return upstairs and try again.</p><button>Upstairs</button>';
      host.querySelector('button').onclick=upstairs;
    }
  }
  return {get unlocked(){return unlocked;},get reading(){return library.open;},books,journal,showHatch,descend,station,leave,spot,furnish,switchLamp};
})();
