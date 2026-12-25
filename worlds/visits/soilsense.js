// Parcel 07. The observation glass, planting table and instrument close-up
// share a single rotation. The historical survey keeps its own two examples.
(() => {
  'use strict';
  const crops = {S:'Soybean', W:'Wheat', G:'Sorghum'};
  const examples = {A:'SWS', B:'SGS', C:'GSW'};
  // SoilSense 0837d364ca4d10f893b525b1aed3fe648a99a1c0, test/helpers/finney.ts.
  // buildPlan({...finneyInputs,request:{...finneyInputs.request,water:'limited'}}).
  // A–C are its returned plans. Capture runEngine's bestBySeq BEFORE filtering
  // the shortlist, checking all 27 packet combinations with feasibleSequence.
  // Columns: avgNetReturnPerAcre, waterPumpedIn, scores.soil, scores.reliability.
  const samples = {
    SSW:[107,9.5,.57,.682], SSG:[137,9.7,.36,.689], SWS:[135,9.5,.58,.682],
    SWG:[50,9.5,.77,.800],  SGS:[147,9.7,.48,.689], SGW:[55,9.5,.77,.793],
    SGG:[71,9.7,.36,.800],  GSS:[124,9.7,.36,.704], GSW:[46,9.5,.77,.815],
    GSG:[76,9.7,.48,.815],  GWS:[61,9.5,.66,.808],  GWG:[-24,9.5,.59,.926],
    GGS:[58,9.7,.36,.815],  GGW:[-47,9.5,.55,.919],
  };
  const metrics = [
    ['Estimated net return','$/acre/year',v=>`${v<0?'−':''}$${Math.abs(v)}`],
    ['Irrigation pumped','inches/year',v=>v.toFixed(1)],
    ['Soil health','score / 100',v=>String(Math.round(v*100))],
    ['Weather reliability','% of replays',v=>`${(100*v).toFixed(1)}%`],
  ];
  // These are rules for this specific example, not a test for absence in samples.
  function exclusion(seq) {
    if(seq[0]==='W') return 'Excluded: winter wheat for 2027 had to be sown by mid-October 2026.';
    if(seq.endsWith('WW')) return 'Excluded: winter wheat after winter wheat breaks the model’s harvest timing rule.';
    if(seq==='SSS' || seq==='GGG') return `Excluded: three ${crops[seq[0]].toLowerCase()} seasons in a row raise the risk of pests and disease.`;
    return '';
  }
  function planName(id) {return id==='Yours' ? id : `Plan ${id}`;}
  const key = 'nv.soilsense.field.v1';
  let last;
  function resume() {
    let state = last;
    try { state = JSON.parse(sessionStorage.getItem(key)) || last; } catch { /* disk preview */ }
    const custom = typeof state?.custom === 'string' && /^[SWG]{3}$/.test(state.custom) ? state.custom : '';
    return {
      plan:typeof state?.plan === 'string' && (Object.hasOwn(examples,state.plan) || (state.plan === 'Yours' && custom)) ? state.plan : 'A',
      season:[0,1,2].includes(state?.season) ? state.season : 0,
      metric:[0,1,2,3].includes(state?.metric) ? state.metric : 0, custom,
    };
  }
  const svg = (body,viewBox='0 0 100 100') => `<svg aria-hidden="true" viewBox="${viewBox}" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
  const specimens = {
    S:`<path fill="#7f983e" d="M52 50Q21 28 53 6Q80 29 52 50M48 62Q10 75 7 34Q40 30 48 62M54 60Q60 24 94 31Q91 64 54 60"/>
       <path fill="#476c49" d="M49 78Q42 61 20 69Q28 87 49 78M51 81Q57 64 81 67Q73 85 51 81"/>
       <path d="M53 14L50 94M18 43L50 65L83 40M42 27L52 39L64 26M25 56L36 55L31 43M72 40L66 53L80 53"/>`,
    W:`<path d="M43 95L55 24M26 88L32 35M61 85L72 42"/>
       ${[[-21,22,.89],[26,24,.88],[0,0,1]].map(([x,y,k])=>`<g transform="translate(${x} ${y}) scale(${k}) rotate(8 54 30)" fill="#e5a037"><path d="M53 28Q45 20 53 4Q61 19 53 28"/>
       ${[20,30,40,50].map(i=>`<path d="M53 ${i+12}q-14 -5 -11 -19q10 6 11 19q13 -6 11 -19q-10 6 -11 19"/>`).join('')}</g>`).join('')}`,
    G:`<path d="M51 94L49 27M47 77L29 41M51 81L69 34"/>
       <path fill="#779245" d="M52 93Q55 64 87 55Q74 77 52 93M49 89Q22 80 12 49Q41 57 49 89"/>
       ${[[-22,20,.9],[34,21,.76],[0,0,1]].map(([x,y,k])=>`<g transform="translate(${x} ${y}) scale(${k})">${[0,1,2,3,4].map(i=>Array.from({length:i+2},(_,j)=>`<circle cx="${46-i*3+j*6}" cy="${12+i*7+j%2*3}" r="5" fill="${j%2?'#d86a39':'#bf432b'}"/>`).join('')).join('')}</g>`).join('')}`,
  };
  const emblem = id => svg(`<circle cx="50" cy="50" r="48" fill="#fff4ca" stroke-width="1.7"/><g stroke-width="1.8">${specimens[id].replace(/>\s+</g,'><')}</g>`);
  const packet = id => `<button class="ss-seed" data-seed="${id}" aria-label="${crops[id]} seed packet" aria-pressed="false">
    ${emblem(id)}<b>${crops[id]}</b></button>`;
  const earth = svg('<circle cx="50" cy="50" r="41"/><ellipse cx="50" cy="50" rx="19" ry="41"/><path d="M9 50h82M18 26q32 12 64 0M18 74q32 -12 64 0"/>');
  const dish = svg(`<path d="M18 89h65L69 80H32z" fill="#425466"/><path d="M36 80l12 -33 18 33z" fill="#c8dade"/>
    <path d="M10 23Q13 78 76 68Z" fill="#8b9fb0"/><ellipse cx="43" cy="45" rx="41" ry="9" transform="rotate(34 43 45)" fill="#f2f4e2"/>
    <path d="M16 26L62 17L72 64M43 45L62 17"/><circle cx="62" cy="17" r="6" fill="#ec743c"/><path stroke="#fff1a3" d="M70 13q10 3 11 11M70 4q19 4 21 22"/>`);
  const fieldHTML = `<section class="ss-board">
    <div class="ss-heading"><div><span>Finney County · Kansas</span><strong>Parcel 07</strong></div>
      <label>Rotation<select aria-label="Rotation"><option value="A">Plan A</option><option value="B">Plan B</option><option value="C">Plan C</option></select></label>
      <button class="ss-exit" aria-label="Back to observation window">↑ Window</button></div>
    <div class="ss-map">
      <canvas width="1024" height="640" aria-hidden="true"></canvas>
      <button class="ss-plot" aria-describedby="ss-guide"></button>
      <svg class="ss-cable" viewBox="0 0 1024 640" aria-hidden="true" fill="none">
        <path d="M905 90C904 116 854 96 850 132S881 147 897 163"/>
        <path d="M916 202C913 228 881 212 878 250S939 263 937 304"/>
      </svg>
      <button class="ss-dish" aria-label="Satellite dish: compare rotations">${dish}<b>Compare</b></button>
      <span class="ss-stamp"></span>
    </div>
    <div class="ss-photos" role="group" aria-label="Season photographs">
      ${[1,2,3].map(i=>`<button class="ss-photo"><canvas width="336" height="174" aria-hidden="true"></canvas><span>Season ${i}</span> <b></b></button>`).join('')}
    </div>
    <div class="ss-pocket"><div class="ss-packets">${Object.keys(crops).map(packet).join('')}</div>
      <p id="ss-guide" role="status"></p></div>
    <div class="ss-caption">Illustrated demo · Not planting advice</div>
  </section>`;

  // Same face in the flat cabin and the enlarged instrument. The live bay
  // projects the matching machined part onto a transparent native button.
  const dialFace = '<i class="ss-wheel" aria-hidden="true"></i>';
  const meter = control => `<span aria-hidden="true">Water</span><span aria-hidden="true">Return</span>
    ${control}<span aria-hidden="true">Soil</span><span aria-hidden="true">Weather</span>`;
  const instrumentHTML = `<section class="ss-console" hidden>
    <div class="ss-rail"><b>Surveyor 07</b><span>Finney County · Kansas</span><button class="ss-exit" aria-label="Back to observation window">↑ Window</button></div>
    <div class="ss-bezel ss-downlink">
      <button class="ss-video" aria-description="Parcel 07"><canvas width="1024" height="640" aria-hidden="true"></canvas>
        <span></span> <b>↓ Visit field</b></button>
      <div class="ss-years" role="group" aria-label="Seasons">${[1,2,3].map(i=>`<button><canvas width="336" height="174" aria-hidden="true"></canvas>Season ${i}</button>`).join('')}</div>
    </div>
    <div class="ss-bezel ss-display">
      <div class="ss-units" aria-live="polite"><b></b><span></span></div>
      <div class="ss-chart" role="group" aria-label="Crop rotations">
        ${[...Object.keys(examples),'Yours'].map(id=>`<button data-plan="${id}"><span>${planName(id)}</span><b></b><em></em><i aria-hidden="true"></i></button>`).join('')}
      </div>
    </div>
    <div class="ss-data"><b>Recorded demo · 2027–29</b><span>Balanced · Limited irrigation</span>
      <details><summary>Field notes</summary>
        <p>SoilSense compared these rotations using a Kansas field example from November 15, 2026. Each uses the same 10-inch annual irrigation allowance and balanced priorities. A–C are the planner’s three alternatives. The field shows main crops only. The model also chooses cover crops.</p>
        <p>Net return and pumped water are annual averages. The soil score is a model estimate, not a soil test. Reliability averages how often crops avoided severe stress in the weather replay, weighted toward recent years.</p>
        <p>Weather: NASA POWER and Daymet (ORNL DAAC), 1991–2025. Soil: USDA NRCS SSURGO. Prices and yields: USDA NASS and SoilSense defaults. Wheat is winter wheat. These illustrations and estimates aren’t a forecast or planting advice.</p>
      </details>
    </div>
    <div class="ss-selector-bay"><div class="ss-meter">
      ${meter(`<button class="ss-dial" aria-label="Metric dial" aria-describedby="ss-dial-tip">${dialFace}</button>`)}
    </div><small id="ss-dial-tip">Turn, tap or use ← →</small></div>
  </section>`;

  (window.NVPlaces ||= {}).soilsense = function mount(host,ctx) {
    const state = resume();
    const sequence = () => examples[state.plan] || state.custom;
    const crop = () => sequence()[state.season];
    const dialog = document.createElement('dialog');
    dialog.className = 'ss-visit';
    dialog.innerHTML = fieldHTML + instrumentHTML;
    host.insertAdjacentHTML('beforeend', `<i class="ss-target" aria-hidden="true">07</i>
      <button class="ss-earth" aria-label="Earth: visit field in Kansas" aria-description="Parcel 07">${earth}<span>Visit field<br>in Kansas</span></button>
      <button class="ss-sun">${svg('<circle cx="50" cy="50" r="21"/><path d="M50 5v11m0 68v11M5 50h11m68 0h11M18 18l8 8m48 48 8 8M18 82l8 -8m48 -48 8 -8"/>')}<span></span></button>
      <button class="ss-scope" aria-label="Satellite console: field camera"><canvas width="640" height="256" aria-hidden="true"></canvas></button>
      <button class="ss-scope" aria-label="Satellite console: compare rotations"><canvas width="640" height="256" aria-hidden="true"></canvas></button>
      <div class="ss-selector-plate ss-meter" hidden>
        ${meter(`<i class="ss-detents">${dialFace}</i>`)}
        <button class="ss-selector" aria-keyshortcuts="ArrowLeft ArrowRight"></button>
      </div>
      <button class="ss-socket" aria-label="Satellite console: compare rotations" hidden>Compare</button>`);
    host.append(dialog);
    const find = selector => host.querySelector(selector);
    const list = selector => [...host.querySelectorAll(selector)];
    const board = find('.ss-board'), plot = find('.ss-plot'), selector = find('.ss-heading select');
    const photos = list('.ss-photo'), seeds = list('.ss-seed'), sun = find('.ss-sun');
    const consolePanel = find('.ss-console'), video = find('.ss-video'), dial = find('.ss-dial');
    const rows = list('.ss-chart button'), years = list('.ss-years button');
    const scopes = list('.ss-scope'), socket = find('.ss-socket');
    const prints = {}, smallPrints = {};
    const globe=find('.ss-earth'), knob=find('.ss-selector'), target=find('.ss-target');
    const selectorPlate=find('.ss-selector-plate');
    let held = '', disposed = false, turns=state.metric, downlink=0;
    const fieldPrint=find('.ss-map canvas'), cameraPrint=video.querySelector('canvas');
    const engravings=list('.ss-meter span');
    function motion(enabled) {
      host.classList.toggle('ss-moving',enabled);
      if (!enabled) {
        downlink=0;
        dialog.getAnimations({subtree:true}).forEach(a=>a.cancel());
      }
    }
    motion(ctx.motion());
    function syncSun() {
      const label = document.getElementById('daylight')?.getAttribute('aria-label') || 'First light';
      sun.querySelector('span').textContent = label;
      sun.setAttribute('aria-label',label);
      sun.classList.toggle('ss-lit',label==='Night pass');
    }
    syncSun();
    sun.onclick = () => {document.getElementById('daylight')?.click(); syncSun();};

    // Reuse the surveyed property's exact crop boundaries and pivot in the
    // parcel, instant prints and downlink. Only redraw when the crop changes.
    function frameNumber(c,season,size) {
      c.save();c.fillStyle='#081f29';c.fillRect(0,0,size*1.6,size*1.2);
      c.fillStyle='#ffde9a';c.font=`bold ${size}px Consolas,monospace`;
      c.textAlign='center';c.textBaseline='middle';c.fillText(`S${season+1}`,size*.8,size*.64);c.restore();
    }
    function copy(canvas,id,season) {
      if (!prints[id] || canvas.dataset.crop===id) return;
      canvas.dataset.crop = id;
      const c=canvas.getContext('2d');
      if(season===undefined) c.drawImage(prints[id],0,0);
      else {
        c.drawImage(smallPrints[id],17,38,460,238,0,0,canvas.width,canvas.height);
        frameNumber(c,season,32);
      }
    }
    const fieldMap = find('.ss-map');
    const mounted = () => !disposed && host.isConnected && host.contains(fieldMap);
    function loadPrints() {
      ctx.load('scenes/soilsense.js',{ready:()=>typeof window.NightVisits?.parcelView==='function'}).then(()=>{
        if (!mounted()) return;
        const map = document.createElement('canvas');
        map.width=1024; map.height=640;
        const draw = NightVisits.parcelView(map,false,true);
        for(const [id,name] of Object.entries(crops)) {
          draw(name);
          prints[id] = map.cloneNode();
          prints[id].getContext('2d').drawImage(map,0,0);
          draw(name,true);
          const small=smallPrints[id]=document.createElement('canvas');
          small.width=512;small.height=320;
          small.getContext('2d').drawImage(map,0,0,512,320);
        }
        update();
        if (!dialog.open) ctx.wake();
      }).catch(()=>{
        if (!mounted()) return;
        const retry = document.createElement('button');
        retry.className = 'ss-retry'; retry.textContent = 'Reload field illustration';
        retry.onclick = () => {retry.remove(); loadPrints();};
        fieldMap.append(retry);
      });
    }
    function update() {
      if (state.custom && !selector.querySelector('[value="Yours"]')) selector.add(new Option('Yours','Yours'));
      selector.value = state.plan;
      const name = crops[crop()];
      const current = `Season ${state.season+1}: ${name}`;
      copy(fieldPrint,crop());
      find('.ss-stamp').textContent = current;
      plot.setAttribute('aria-label',held?`Plant ${crops[held]} in season ${state.season+1}`:`Field — ${current}`);
      photos.forEach((photo,i)=>{
        const id = sequence()[i];
        copy(photo.querySelector('canvas'),id,i);
        // Copy the developed print itself. Re-typesetting its frame number
        // on a different button can pick up different tracking.
        const slide=years[i].querySelector('canvas');
        if(prints[id] && slide.dataset.crop!==id){
          slide.getContext('2d').drawImage(photo.querySelector('canvas'),0,0);
          slide.dataset.crop=id;
        }
        const caption=photo.querySelector('b');
        if(caption.textContent!==crops[id])caption.innerHTML=emblem(id)+crops[id];
        photo.setAttribute('aria-label',`Season ${i+1}: ${crops[id]}`);
        photo.setAttribute('aria-pressed',i===state.season);
      });
      seeds.forEach(b=>b.setAttribute('aria-pressed',b.dataset.seed===held));
      board.classList.toggle('ss-ready',!!held);
      find('#ss-guide').textContent = held ? `Plant ${crops[held]} on the field for season ${state.season+1}.` : 'Drag a packet to the field, or tap both in turn.';
      updateInstruments();
    }
    function change(patch) {
      transit?.cancel();
      fieldMap.querySelector('.ss-furrows')?.remove();
      Object.assign(state,patch);
      last = state;
      try { sessionStorage.setItem(key,JSON.stringify(state)); } catch { /* keep the in-memory visit */ }
      held = '';
      update();
    }
    // Only carry a print *between* the two desks. Coming from the observation
    // window, develop it in the destination bezel, never over the planet.
    let transit;
    function transfer(from, image, support) {
      if(transit?.playState==='running' && transit.effect.target.classList.contains('ss-transfer')) from=transit.effect.target.getBoundingClientRect();
      transit?.cancel();
      if(!ctx.motion() || !prints[crop()]) return;
      if(!from){
        transit=image.animate([{clipPath:'inset(0 0 95%)',filter:'brightness(1.8)'},{clipPath:'inset(0)',filter:'none'}],{duration:360});
        return;
      }
      const dest=image.getBoundingClientRect();
      const dx=from.left+from.width/2-dest.left-dest.width/2;
      const dy=from.top+from.height/2-dest.top-dest.height/2;
      const start=`translate(${dx}px,${dy}px) scale(${Math.min(from.width/dest.width,from.height/dest.height)})`;
      const print=image.cloneNode();
      print.className='ss-transfer';
      print.getContext('2d').drawImage(image,0,0);
      for(const key of ['top','left','width','height']) print.style[key]=`${dest[key]}px`;
      dialog.append(print);
      transit=print.animate([{transform:start,borderRadius:'15%'},{transform:'none',opacity:1,offset:.82},{transform:'none',opacity:0}],
        {duration:540,easing:'cubic-bezier(.2,.7,.27,1)'});
      transit.onfinish=transit.oncancel=()=>print.remove();
      support.animate([{opacity:.08},{opacity:1}],{duration:350});
    }
    function openField() {
      const start=dialog.open ? cameraPrint.getBoundingClientRect() : null;
      held = '';
      consolePanel.hidden = true;
      board.hidden = false;
      dialog.classList.remove('ss-aboard');
      dialog.setAttribute('aria-label','Kansas field');
      update();
      if(!dialog.open) dialog.showModal();
      dialog.scrollTop=0;
      photos[state.season].focus({preventScroll:true});
      transfer(start,fieldPrint,board);
    }
    globe.onclick = openField;
    list('.ss-exit').forEach(b=>b.onclick = () => dialog.close());
    selector.onchange = () => change({plan:selector.value});
    photos.forEach((photo,i)=>photo.onclick = () => change({season:i}));
    function plant(id) {
      if(!id) {
        seeds[0].focus();
        find('#ss-guide').textContent = 'Pick a seed packet first.';
        return;
      }
      const next = [...sequence()];
      next[state.season] = id;
      const before=crop();
      change({custom:next.join(''),plan:'Yours'});
      if (ctx.motion() && prints[id]) {
        const previous=fieldPrint.cloneNode();
        previous.getContext('2d').drawImage(prints[before],0,0);
        previous.className='ss-furrows';
        fieldMap.append(previous);
        const sow=previous.animate([{clipPath:'inset(0 0 0 0)'},{clipPath:'inset(0 0 0 100%)'}],{duration:630,easing:'ease-in-out'});
        sow.onfinish=sow.oncancel=()=>previous.remove();
        plot.animate([{filter:'none',backgroundColor:'#ffd07033'},{backgroundColor:'#ffe9ab00'}],{duration:600});
        photos[state.season].animate([{scale:1},{scale:1.08,rotate:'3deg'},{scale:1}],{duration:490});
        find('.ss-dish svg').animate([{rotate:'0deg'},{rotate:'-19deg'},{rotate:'0deg'}],{duration:530,delay:300});
      }
      find('#ss-guide').textContent = `${crops[id]} planted for season ${state.season+1}. Use the dish to compare.`;
    }
    plot.onclick = () => plant(held);
    // Keep the actual packet under the pointer. While captured it is
    // transparent to hit testing, so only the outlined parcel takes a drop.
    let drag;
    function release() {
      if(!drag) return;
      drag.seed.classList.remove('ss-lifted');
      drag.seed.style.removeProperty('translate');
      plot.classList.remove('ss-over');
      drag = null;
    }
    for (const seed of seeds) {
      let dragged = false;
      seed.onpointerdown = e => {
        if (!e.isPrimary || e.button!==0 || drag) return;
        dragged = false;
        drag = {seed,id:e.pointerId,x:e.clientX,y:e.clientY};
        seed.setPointerCapture(e.pointerId);
      };
      seed.onpointermove = e => {
        if (drag?.id!==e.pointerId) return;
        const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
        if (!dragged && Math.hypot(dx,dy)<6) return;
        dragged = true;
        seed.classList.add('ss-lifted');
        seed.style.translate = `${dx}px ${dy}px`;
        plot.classList.toggle('ss-over',document.elementFromPoint(e.clientX,e.clientY)===plot);
      };
      seed.onpointerup = e => {
        if (drag?.id!==e.pointerId) return;
        if (dragged && document.elementFromPoint(e.clientX,e.clientY)===plot) plant(seed.dataset.seed);
        release();
      };
      seed.onpointercancel = seed.onlostpointercapture = e => {if (drag?.id===e.pointerId) release();};
      seed.onclick = e => {
        if (e.detail && dragged) return;
        held = held===seed.dataset.seed ? '' : seed.dataset.seed;
        update();
        if (held) plot.focus({preventScroll:true});
      };
    }
    dialog.onclose = () => {
      release();transit?.cancel();
      downlink=ctx.motion()?performance.now():0;
      ctx.wake();
    };
    function openConsole() {
      const start=dialog.open ? fieldPrint.getBoundingClientRect() : null;
      held = '';
      board.hidden = true;
      consolePanel.hidden = false;
      dialog.classList.add('ss-aboard');
      dialog.setAttribute('aria-label','Satellite console');
      update();
      if(!dialog.open) dialog.showModal();
      dialog.scrollTop=0;
      const active=rows.find(r=>r.dataset.plan===state.plan);
      active.focus({preventScroll:true});
      transfer(start,cameraPrint,consolePanel);
      if(ctx.motion()) active.animate([{backgroundColor:'#ffdd8e55'},{backgroundColor:'#f7ca7821'}],{duration:630});
    }
    for (const button of [...scopes,socket,find('.ss-dish')]) button.onclick = openConsole;
    video.onclick = openField;
    rows.forEach(row=>row.onclick = () => change({plan:row.dataset.plan}));
    years.forEach((year,season)=>year.onclick = () => change({season}));
    function turn(step) {
      turns+=step;
      change({metric:(state.metric+step+metrics.length)%metrics.length});
      if(!dialog.open)ctx.wake();
    }
    let twist, turned = false;
    knob.onkeydown = dial.onkeydown = e => {
      if(e.currentTarget===knob && (e.key==='ArrowUp' || e.key==='ArrowDown'))return;
      if(!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      turn(e.key==='ArrowRight'||e.key==='ArrowUp'?1:-1);
    };
    knob.onpointerdown = dial.onpointerdown = e => {
      if(!e.isPrimary || e.button!==0) return;
      turned=false;
      const box=e.currentTarget.getBoundingClientRect(),cx=box.left+box.width/2,cy=box.top+box.height/2;
      const dx=e.clientX-cx,dy=e.clientY-cy;
      twist={id:e.pointerId,x:e.clientX,y:e.clientY,cx,cy,angle:Math.atan2(dy,dx),
        circular:Math.hypot(dx,dy)>Math.min(box.width,box.height)*.18,arc:0};
      e.currentTarget.setPointerCapture(e.pointerId);
    };
    knob.onpointermove = dial.onpointermove = e => {
      if(twist?.id!==e.pointerId) return;
      if(twist.circular){
        const next=Math.atan2(e.clientY-twist.cy,e.clientX-twist.cx);
        const delta=next-twist.angle;
        twist.arc+=Math.atan2(Math.sin(delta),Math.cos(delta));
        twist.angle=next;
        if(Math.abs(twist.arc)>Math.PI*.3){
          const step=Math.sign(twist.arc);
          turn(step);turned=true;twist.arc-=step*Math.PI/2;
        }
        return;
      }
      const delta=e.clientX-twist.x+twist.y-e.clientY;
      if(Math.abs(delta)<24) return;
      turn(Math.sign(delta));
      turned=true;
      twist.x=e.clientX;twist.y=e.clientY;
    };
    knob.onlostpointercapture = dial.onlostpointercapture = () => {twist=null;};
    knob.onclick = dial.onclick = e => {if (!e.detail || !turned) turn(1);};

    // A common zero for every plotted row. Losses extend left of it; turning
    // the hardware selector never runs a ranking or changes the active row.
    function updateInstruments() {
      copy(cameraPrint,crop());
      const label = `${planName(state.plan)}, season ${state.season+1}, ${crops[crop()]}`;
      video.querySelector('span').textContent = label;
      video.setAttribute('aria-label',`${label} ↓ Visit field`);
      years.forEach((year,i)=>{
        year.setAttribute('aria-pressed',i===state.season);
      });
      const {metric} = state;
      const [name,units,format] = metrics[metric];
      knob.setAttribute('aria-label',`Turn selector: ${name}`);
      find('.ss-units b').textContent = name;
      find('.ss-units span').textContent = units;
      dial.setAttribute('aria-label',`Metric dial: ${name}, ${units}`);
      host.style.setProperty('--turn',`${turns*90-135}deg`);
      engravings.forEach((el,i)=>el.classList.toggle('lit',[1,0,2,3][i%4]===metric));
      const all = {...examples,Yours:state.custom};
      const values = Object.values(all).map(seq=>samples[seq]?.[metric]).filter(Number.isFinite);
      const lo=Math.min(0,...values), hi=Math.max(...values);
      const scale = n => `${100*n/(hi-lo)}%`;
      for(const row of rows) {
        const plan=row.dataset.plan, seq=all[plan];
        row.hidden=!seq;
        if(!seq) continue;
        const value=samples[seq]?.[metric], valid=Number.isFinite(value);
        row.setAttribute('aria-pressed',plan===state.plan);
        row.querySelector('b').innerHTML = [...seq].map((id,i)=>i===state.season?`<mark>${crops[id]}</mark>`:crops[id]).join(' → ');
        row.querySelector('em').textContent = valid?format(value):exclusion(seq)||'No recorded value';
        row.classList.toggle('ss-excluded',!valid);
        row.classList.toggle('ss-loss',value<0);
        const track = row.querySelector('i');
        track.hidden = !valid;
        if(!valid) continue;
        track.style.setProperty('--zero',scale(-lo));
        track.style.setProperty('--start',scale(Math.min(0,value)-lo));
        track.style.setProperty('--length',scale(Math.abs(value)));
      }
      paintScopes();
    }

    // Miniatures on the cabin glass are the same readouts as the close-up.
    // In 3D, paint the physical meshes; the illustration uses their flat twins.
    let glass, painted;
    const images = scopes.map(b=>b.querySelector('canvas'));
    function paintScopes() {
      const small=innerWidth<700 || innerWidth<innerHeight;
      const stamp=[small,state.plan,state.season,state.metric,state.custom,crop(),!!prints[crop()]].join(':');
      if (stamp===painted) return;
      painted=stamp;
      const current=`Parcel 07 · ${planName(state.plan)}, season ${state.season+1}, ${crops[crop()]}`;
      const [metric,,format]=metrics[state.metric];
      const value=samples[sequence()]?.[state.metric];
      const units=['per acre per year','inches per year','out of 100','of replays'][state.metric];
      const reading=Number.isFinite(value)?`${format(value)} ${units}`:'Excluded';
      scopes[0].setAttribute('aria-description',current);
      scopes[1].setAttribute('aria-description',`${current}. ${metric}: ${reading}. Recorded demo.`);
      knob.setAttribute('aria-description',`${current}: ${reading}. Turn, tap or use Left and Right.`);
      images.forEach((image,i)=>{
        const map=glass?.[i]?.material.map;
        // Draw in the aspect of the actual lens. The prints retain their
        // proportions in both the wide double scope and narrow phone cabinet.
        const surface=map?.image || image,H=surface.height;
        const c=surface.getContext('2d');
        c.fillStyle='#041a23';c.fillRect(0,0,640,H);
        c.fillStyle='#163741';
        for(let x=0;x<640;x+=32)c.fillRect(x,0,1,H);
        for(let y=0;y<H;y+=32)c.fillRect(0,y,640,1);
        const text=(str,x,y,size,color='#cefff7',align='left',max=602)=>{
          c.fillStyle=color;c.font=`bold ${size}px Consolas,monospace`;
          c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y,max);
        };
        const gold='#ffda8d', mint='#87e4d7';
        if(i===0){
          const stacked=H>325;
          const w=stacked?640:Math.floor(H*1.48),h=stacked?H-91:H;
          const field=smallPrints[crop()];
          if(field){
            const scale=Math.max(w/field.width,h/field.height);
            const sw=w/scale,sh=h/scale;
            c.drawImage(field,(field.width-sw)/2,(field.height-sh)/2,sw,sh,0,H-h,w,h);
          }
          const name=crops[crop()].toUpperCase();
          c.save();c.translate(6,H-h+4);frameNumber(c,state.season,stacked?68:42);c.restore();
          const tag=(x,y,size)=>{
            c.save();c.translate(x,y);c.scale(size,size);
            c.beginPath();c.moveTo(0,0);c.lineTo(1.25,0);c.lineTo(1.65,.4);c.lineTo(1.65,1.25);c.lineTo(0,1.25);c.closePath();
            c.fillStyle='#092230';c.fill();c.strokeStyle=gold;c.lineWidth=.085;c.stroke();
            c.scale(.01,.01);text('07',80,68,96,gold,'center');c.restore();
          };
          if(stacked){
            tag(24,11,57);text('FIELD CAM ›',377,51,76,mint,'center',482);
            c.fillStyle='#051925e6';c.fillRect(6,H-80,628,74);
            text(name,320,H-40,68,gold,'center',604);
          }else{
            const x=w+18,span=600-w;
            text('FIELD CAM ›',x,H*.19,46,mint,'left',span);
            const size=Math.min(40,span*.16);
            tag(x,H*.49-size*.63,size);
            text(planName(state.plan).toUpperCase(),x+size*2,H*.49,43,gold,'left',span-size*2);
            text(name,x,H*.76,51,'#fff5d8','left',span);
          }
        }else{
          const plotted=[...Object.values(examples),...(state.custom?[state.custom]:[])].map(seq=>samples[seq]?.[state.metric]);
          const valid=plotted.filter(Number.isFinite),low=Math.min(0,...valid),high=Math.max(...valid);
          const step=300/(high-low),zero=131-low*step;
          const active=rows.findIndex(row=>row.dataset.plan===state.plan);
          const compact=small && H>320,head=compact?169:60;
          if(compact){
            const amount=Number.isFinite(value)?format(value)+['',' in','/100',''][state.metric]:'Excluded';
            text('COMPARE ›',320,53,86,mint,'center');
            text(`${state.plan} · ${amount}`,320,135,74,gold,'center',592);
          }else{
            text('COMPARE ›',21,head/2+4,46,mint,'left',342);
            text(['$/ACRE','WATER · IN','SOIL','WEATHER'][state.metric],618,head/2+4,39,gold,'right',254);
          }
          const dh=(H-head-12)/plotted.length;
          plotted.forEach((v,j)=>{
            const y=head+(j+.5)*dh,color=j===active?gold:mint;
            if(j===active){
              c.fillStyle='#583e27';c.fillRect(7,y-dh*.48,626,dh*.96);
              c.fillStyle=gold;c.fillRect(8,y-dh*.46,10,dh*.92);
            }
            const size=Math.min(61,dh*.89);
            text(['A','B','C','Yours'][j],26,y+2,size,color,'left',97);
            if(Number.isFinite(v)){
              c.fillStyle='#fff3ce';c.fillRect(zero-2,y-dh*.36,4,dh*.72);
              c.fillStyle=v<0?'#ff9479':color;c.fillRect(zero,y-dh*.21,v*step,dh*.42);
              text(format(v),617,y+2,size,color,'right',171);
            }else text('EXCLUDED',616,y+2,size,'#ffac83','right',390);
          });
        }
        const glint=c.createLinearGradient(0,0,0,12);
        glint.addColorStop(0,'#e5fffe66');glint.addColorStop(1,'#e5fffe00');
        c.fillStyle=glint;c.fillRect(8,6,624,9);
        c.strokeStyle=mint;c.lineWidth=6;c.strokeRect(3,3,634,H-6);
        if(map) map.needsUpdate=true;
      });
    }
    function placeScope(i,x,y,w,h) {
      const button=scopes[i];
      button.hidden=Math.min(innerWidth,x+w)-Math.max(0,x)<=40 || Math.min(innerHeight,y+h)-Math.max(0,y)<=25;
      button.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
    }
    // Local corners, including any parent hinge rotation, give the actual
    // silhouette. The clipped native target is transparent and never scales
    // an illustration to stand in for a missing or cropped instrument.
    function project(node,mesh,camera){
      mesh.updateWorldMatrix(true,false);
      const {width,height}=mesh.geometry.parameters;
      const corners=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>{
        const p=mesh.position.clone().set(u*width/2,v*height/2,0).applyMatrix4(mesh.matrixWorld).project(camera);
        return {x:(1+p.x)*innerWidth/2,y:(1-p.y)*innerHeight/2,z:p.z};
      });
      // Include the rocker's guard in short landscape. Never grow sideways
      // into its neighbour or down across the lip of the field camera.
      if(node===globe || node===sun){
        for(const [a,b] of [[corners[0],corners[3]],[corners[1],corners[2]]]){
          if(a.y<0 || b.y>innerHeight)continue;
          const extra=Math.max(0,44-(b.y-a.y)),lower=Math.min(6,extra/2);
          a.y-=extra-lower;b.y+=lower;
        }
      }
      const l=Math.max(0,Math.min(...corners.map(p=>p.x))),r=Math.min(innerWidth,Math.max(...corners.map(p=>p.x)));
      const t=Math.max(0,Math.min(...corners.map(p=>p.y))),b=Math.min(innerHeight,Math.max(...corners.map(p=>p.y)));
      const seen=r-l>=10 && b-t>=9 && corners.every(p=>Math.abs(p.z)<=1);
      if(!seen && document.activeElement===node && !node.classList.contains('ss-away'))node.blur();
      node.classList.toggle('ss-away',!seen);
      if(!seen)return;
      const polygon=corners.map(p=>`${(p.x-l).toFixed(1)}px ${(p.y-t).toFixed(1)}px`).join(',');
      const style=`left:${l.toFixed(1)}px;top:${t.toFixed(1)}px;width:${(r-l).toFixed(1)}px;height:${(b-t).toFixed(1)}px;clip-path:polygon(${polygon})`;
      if(node.getAttribute('style')!==style)node.setAttribute('style',style);
    }
    function frame(camera,place) {
      if(place.scopes?.length!==2 || place.switches?.length!==2) return;
      if(glass!==place.scopes) {
        glass=place.scopes;
        painted=null;
        host.classList.add('ss-mapped');
        socket.hidden=true;
        selectorPlate.hidden=!place.selector;
        scopes.forEach(b=>b.hidden=false);
        paintScopes();
      }
      // Keep the geographic reticle on the raw Earth pick surface, so even
      // a swipe that starts in the centre of Kansas can still turn the lens.
      project(globe,place.switches[0],camera);
      project(sun,place.switches[1],camera);
      if(place.selector)project(knob,place.selector,camera);
      glass.forEach((mesh,i)=>project(scopes[i],mesh,camera));
    }
    // Coordinates of the same two mounts baked in assets/night/orbit.js,
    // measured relative to the panning illustration, not the viewport.
    const plate = document.getElementById('plate');
    function illustrated() {
      if (!document.body.dataset.graphicsError) return;
      if(glass){
        glass=null;painted=null;
        for(const control of [globe,sun,knob,...scopes]){
          control.classList.remove('ss-away');control.removeAttribute('style');
        }
      }
      host.classList.remove('ss-mapped');
      const box=plate.getBoundingClientRect(), a=box.width/box.height;
      const [x,y,w,h,u,v]=a<.65?[.211,.831,.2494,.091,.529,.455]:a<1.22?[.1805,.8572,.2494,.1337,.554,.496]:
        a<1.93?[.1608,.8742,.2494,.159,.562,.554]:[.1797,.8742,.2115,.159,.546,.554];
      target.style.cssText=`left:${box.x+u*box.width}px;top:${box.y+v*box.height}px`;
      host.style.setProperty('--ss-shelf',`${innerHeight-box.y-(y-.054)*box.height}px`);
      // The wide original painting extends below the sill. Keep the active
      // comparison row above the frame even after the visitor pans the print.
      const visible=Math.min(h*box.height,innerHeight-box.y-y*box.height-2);
      const lines=Math.round(Math.max(200,Math.min(510,640*visible/(w*box.width))));
      if(images[0].height!==lines){images.forEach(c=>c.height=lines);painted=null;}
      paintScopes();
      [x,1-x-w].forEach((left,i)=>placeScope(i,box.x+left*box.width,box.y+y*box.height,w*box.width,visible));
      socket.hidden=scopes.some(b=>!b.hidden);
      // Follow both bezels when panning. Fit the same selector in the
      // visible recess whenever there's still a fingertip of clearance.
      const width=Math.min(208,(1-2*(x+w))*box.width-62), height=Math.min(92,.116*box.height,visible);
      const top=box.y+y*box.height, left=box.x+(box.width-width)/2;
      selectorPlate.hidden=a<1.22 || width<142 || height<44 || left<0 || left+width>innerWidth;
      if(!selectorPlate.hidden) selectorPlate.style.cssText=`left:${left}px;top:${top}px;width:${width}px;height:${height}px;--size:${Math.min(height-4,width*.36)}px`;
    }
    const observer = new MutationObserver(illustrated);
    observer.observe(plate,{attributes:true,attributeFilter:['style']});
    observer.observe(document.body,{attributes:true,attributeFilter:['data-graphics-error']});
    illustrated();
    update();
    loadPrints();
    function keepsake() {
      if(!state.custom && !last) return '';
      const seq=state.custom || sequence();
      return `Parcel 07 · ${state.custom?'Yours':planName(state.plan)}: ${[...seq].map(id=>crops[id]).join(' → ')}.`;
    }
    return {primary:openField,frame,keepsake,motion,state:()=>({downlink,surveyTurns:turns}),dispose(){
      disposed=true;observer.disconnect();release();
      if(dialog.open)dialog.close();
    }};
  };
})();
