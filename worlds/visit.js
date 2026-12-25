// The art and the primary action never depend on optional portfolio content.
const Nightfall = (() => {
  let world, sample, pan = 0, tint = '#fffafa', sunrise = false;
  let surveyPrint;
  // Static wisteria.js art only: name, FNV-1a of the complete PNG data URL,
  // and number of native pixels passing the pond material's alphaTest (.5).
  // A damaged PNG can fire load and even keep its silhouette with wrong colours.
  const pondDrawings=[
    ['arch',0x68374ddf,5703],['theater',0x76921993,18045],
    ['sky',0x105e2dbc,119680],['sun',0x44420592,1806],['mountains',0x28b9da27,12267],
    ['hills',0x3d7d861e,8636],['pines',0xf58774e3,5417],['workshop',0x857a24de,3430],
    ['facade',0x378e7ac6,3430],['tiles',0x5107fd83,2645],['wall',0x4a657093,1595],
    ['steps',0x2e96d96b,248],['easel',0x358bd45f,1303],['slate',0x2ed4c812,320],
    ['pearl',0xe0f53aa7,321],['stone',0x2d08a1ae,320],['brush',0xdbd554d7,320],
    ['stars',0x8dd1235c,320],['grass',0x768c8fd2,3578],['earth',0xbf1aaf29,3578],
    ['tree',0xcfcd37ba,49408],['grove',0x9ea28ce9,9984],['pigment',0x4d3d2abd,950400]
  ];
  function pondChecksum(src) {
    if (typeof src!=='string' || !src.startsWith('data:image/png;base64,')) return;
    let hash=0x811c9dc5;
    for (let i=0;i<src.length;i++) hash=Math.imul(hash^src.charCodeAt(i),0x01000193);
    return hash>>>0;
  }
  let retryPond=false;
  async function load(art, keys, preload=false) {
    const pond=art==='wisteria', src=`assets/night/${art}.js`;
    const ready=()=>{
      const layers=NightVisits.artwork[art];
      if (!pond) return !!layers;
      // Check the whole drawing set even when a flight only warms the script.
      if (pondDrawings.every(([name,checksum])=>pondChecksum(layers?.[name])===checksum)) return true;
      delete NightVisits.artwork[art];
      return false;
    };
    const request=loadScript(src,{ready,refresh:pond && retryPond});
    try {
      await request;
      if (preload) return;
      const images=await loadImages(art,keys);
      if (pond) checkPondDrawings(images);
      return images;
    } catch (error) {
      if (pond) {
        // Chromium may reuse a bad 200 while the optional tools are pending.
        retryPond=true;
        if (invalidateScript(src,request)) delete NightVisits.artwork[art];
      }
      throw error;
    }
  }
  function checkPondDrawings(images) {
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    for (const [name,,expected] of pondDrawings) {
      const img=images[name];
      canvas.width=img.naturalWidth;
      canvas.height=img.naturalHeight;
      ctx.drawImage(img,0,0);
      const {data}=ctx.getImageData(0,0,canvas.width,canvas.height);
      let visible=0;
      for (let i=3;i<data.length;i+=4) if (data[i]>=128) visible++;
      if (visible!==expected) throw new Error(`Incomplete texture: wisteria/${name}`);
    }
  }
  async function loadImages(art, keys) {
    const layers = NightVisits.artwork[art], images = {};
    await Promise.all((keys || Object.keys(layers)).map(async name => {
      const src = layers[name];
      if (typeof src !== 'string') {images[name] = src; return;}
      // Hidden Electron panes can defer decode() until a compositor frame.
      // A loaded image can already be uploaded to WebGL without that frame.
      const img = new Image();
      await new Promise((resolve,reject)=>{
        img.onload=resolve;
        img.onerror=()=>reject(new Error(`Missing texture: ${art}/${name}`));
        img.src=src;
      });
      images[name] = img;
    }));
    return images;
  }

  // Frame the fallback illustration so a swipe can reach either storefront.
  function subject(p) {
    if (p.art==='office' && (step || inspection?.id==='remix')) return step ? 757 : 259;
    if (inspection?.id==='remix' && p.arcade) return p.hit[0];
    return p.focus[0];
  }
  function gate(p, aspect, yaw = 0, pitch = 0, x = subject(p)) {
    const h = Math.min(576,1024/aspect) * (aspect < 1 ? .97 : .91), w = h*aspect;
    const y=p.art==='office' && aspect>1.9 ? 368 : p.focus[1];
    const clamp = (v,min,max) => Math.min(max,Math.max(min,v));
    const margin = Math.min(34,(1024-w)*.33);
    const origin = clamp(x-w/2,margin,1024-w-margin);
    const track = inspection?.id==='remix' && (p.art==='office' || p.arcade);
    // Frame the tabletop even if the visitor was looking up at the skyline.
    // Only override the inspection lens, not the pose restored on close.
    if (track && p.art==='office') pitch=0;
    const shift = track ? 0 : yaw/.43;
    const left = origin + shift*(shift < 0 ? origin-margin : 1024-w-origin-margin);
    const top = clamp(y-h/2,8,568-h);
    return {left,top:top+(pitch/.15)*(pitch<0?top-8:568-h-top),w,h,pitch};
  }
  function cabinPrint(w,h) {
    const key=w/h<.65?'phone':w/h<1.22?'square':w/h<1.93?'wide':'long';
    return NightVisits.artwork.orbit?.[key];
  }
  function pose(amount=0) {
    if (!world) return;
    pan = Math.max(-.43,Math.min(.43,pan+amount));
    const {clientWidth:w,clientHeight:h}=stage;
    if (world.art==='orbit') {
      const print=cabinPrint(w,h);
      if (!viewer && document.body.dataset.graphicsError && print) {
        const src=sunrise?print.day:print.night;
        if (art.getAttribute('src')!==src) art.src=src;
      }
      const zoom=1+Math.abs(pan)*.32;
      plate.style.width=w*zoom+'px';plate.style.height=h*zoom+'px';
      plate.style.transform=`translate(${w*((1-zoom)*.5-pan*.16)}px,${h*(1-zoom)*.5}px)`;
      return;
    }
    const view=gate(world,w/h,pan);
    const scale=w/view.w;
    plate.style.width=1024*scale+'px';plate.style.height=576*scale+'px';
    plate.style.transform=`translate(${-view.left*scale}px,${-view.top*scale}px)`;
  }
  function hit(x,y) {
    if (!world || !art.naturalWidth) return false;
    const box=plate.getBoundingClientRect();
    if (world.art==='orbit') {
      // Visible range of the sphere on each scanline, baked with the same
      // camera and occlusion as the plate. Map through its current pan.
      const mask=cabinPrint(box.width,box.height)?.mask;
      const row=Math.floor((y-box.top)/box.height*(mask?.length || 0));
      const u=(x-box.left)/box.width;
      return !!mask?.[row] && u>mask[row][0] && u<mask[row][1];
    }
    const u=(x-box.x)*1024/box.width, v=(y-box.y)*576/box.height;
    if (world.illustratedHit) return world.illustratedHit(u,v);
    const [cx,cy,w,h]=world.hit;
    return Math.abs(u-cx)<w/2 && Math.abs(v-cy)<h/2;
  }
  function illustrate() {
    if (screen==='survey') {
      surveyPrint=loadScript('scenes/soilsense.js').then(()=>{
        if (screen!=='survey' || !document.body.dataset.graphicsError) return;
        const existing=plate.querySelector('.parcel-print');
        if (existing) {existing.drawLayer();return;}
        const print=document.createElement('canvas');
        print.className='parcel-print';print.width=print.height=2048;
        print.setAttribute('aria-hidden','true');
        NightVisits.parcelView(print,true)(plans[step][season]);
        const film=print.cloneNode();
        film.className='parcel-film';
        const draw=NightVisits.parcelLayer(film);
        print.drawLayer=()=>draw(layer);
        print.drawLayer();
        plate.insertBefore(print,pins);
        plate.insertBefore(film,pins);
      }).catch(()=>{}); // Keep the survey poster if the drawing script is unavailable.
      return;
    }
    if (!world) return;
    // Keep the garden poster selected by fallback() when the easel redraws.
    if (world.art==='orbit' || world.art==='garden') {pose();return;}
    const daylight=world.art==='office' && window.NightStudio && !NightStudio.original;
    const layers=daylight ? NightStudio.officePrint : NightVisits.artwork[world.art];
    if (layers) art.src = world.art==='office' && step ? layers.hall : layers.still || layers.image;

    pose();
  }
  function quiet(enabled) {
    document.body.classList.toggle('quiet',enabled);
    el('quiet').setAttribute('aria-label',enabled?'Show controls':'Hide controls');
    el('quiet').title=enabled?'Show controls (H)':'Hide controls (H)';
    if (enabled) el('title').focus({preventScroll:true});
  }
  function restoreControls() {
    if (!document.body.classList.contains('quiet')) return false;
    quiet(false);
    return true;
  }
  function instrument(name,path,action) {
    return `<button type="button" ${action} aria-label="${name}"><svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${path}</svg></button>`;
  }
  function cabinKeys(more) {
    return instrument('Compare rotations','<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>','data-to="remix"')
      +(more?instrument('Project details','<circle cx="12" cy="12" r="9"/><path d="M12 16v-5m0-3v-.5"/>','data-to="problem"'):'')
      +instrument(sunrise?'Night pass':'First light','<g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></g><path class="moon" d="M20 15A9 9 0 0 1 9 4a8.6 8.6 0 1 0 11 11Z"/>','id="daylight"');
  }
  function enter(p) {
    surveyPrint=null;
    if (screen!=='soilsense' && screen!=='survey') season=0;
    // Show the whole crop until the visitor reveals the contour layer.
    if (screen==='survey') layer=0;
    world=p?.art ? p : null;
    if (world?.art==='office' && window.NightStudio) world={...p,place:'Overlooking Central Park',
      description:'A model of a large Bushwick street event sits on a drafting table facing the Manhattan skyline. Move the concert indoors to see which permits change.'};
    if (world?.arcade && new URL(location.href).searchParams.get('street')==='arcade') world={...p,...p.arcade};
    pan=0; quiet(false); el('quiet').hidden=!world;
    document.body.classList.toggle('cinema',!!world);
    const bar=el('visit-caption');bar.replaceChildren();bar.hidden=!p;

    if (!world) return;
    const alt=world.art==='arcade';
    const more=p.problem || p.engineering || p.live || p.demo || p.repo;
    const book=instrument(`Read the ${p.name} book`,'<path d="M12 6c-3-2-6-3-10-2v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2zM12 6v15"/>','data-book');
    bar.innerHTML=p.art==='orbit' ? cabinKeys(more)+book : `<b>${book}${p.name}</b><div class="choices">
      <button data-to="remix">${p.action}<span aria-hidden="true"> →</span></button>
      ${more?'<button data-to="problem">Project details<span aria-hidden="true"> ＋</span></button>':''}
      </div><div class="detour">
      ${p.arcade?`<button id="walk">${alt?'Seaside street':'Covered arcade'}</button>`:''}
      </div>`;
    for (const b of bar.querySelectorAll('[data-to]')) b.onclick=()=>selectObject(b.dataset.to);
    if(window.NVLoft)bar.querySelector('[data-book]').onclick=()=>NVLoft.books(screen);
    else bar.querySelector('[data-book]').remove();
    el('quiet').onclick=()=>quiet(!document.body.classList.contains('quiet'));
    if (p.arcade) el('walk').onclick=()=>{
      const url=new URL(location.href);
      if (alt) url.searchParams.delete('street'); else url.searchParams.set('street','arcade');
      navigate(url,'atlas','renshuu','walk');
    };
    if (el('daylight')) el('daylight').onclick=()=>{
      sunrise=!sunrise;el('daylight').setAttribute('aria-label',sunrise?'Night pass':'First light');
      update();
    };
    art.alt=world.description; art.removeAttribute('src');
    title(screen==='planet'?world.place:p.name+' · '+world.place,world.description+' Drag or use left and right to look around. In 3D, scroll or use up and down to travel. R returns to the start. H hides controls.');
    pose();
  }
  function update() {if (viewer) viewer.wake(); else illustrate();}

  function details() {
    const {name,problem,engineering,repo,demo,live,clip}=world;
    const links=`${demo?'<button data-to="demo">Watch demo</button>':''}
      ${live?`<button data-to="${screen==='planet'?'editor':'live'}">Open ${screen==='planet'?'editor':'live app'}</button>`:''}
      ${repo?`<a href="https://github.com/jzeng151/${repo}" target="_blank" rel="noopener noreferrer">Source code ↗</a>`:''}`;
    sheet(name,problem?.[0] || 'Project details',`${problem?`<p>${problem[1]}</p>`:''}
      ${engineering?`<details class="engineering"><summary data-to="engineering">Engineering process</summary><h3>${engineering[0]}</h3><p>${engineering[1]}</p><div id="experiment"></div></details>`:''}
      <div class="links">${links}</div>${screen==='soilsense'?`<p class="texture-credit">Earth maps adapted from <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noopener">Solar System Scope</a> via Three.js · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p>`:''}`);
    if (engineering) experiment();
    for (const b of panel.querySelectorAll('.links button')) b.onclick=()=>{
      const video=b.dataset.to==='demo';
      openProjectMedia(name+' · '+(video?clip||'Demo':screen==='planet'?'Editor':'Live app'),video?demo:live,video?'demo':'live','Back to details');
    };
  }
  const plans=[['Soybean','Wheat','Sorghum'],['Wheat','Soybean','Sorghum']];
  let season=0;
  const comparisons={
    soilsense:{heading:'One field, three seasons',labels:['Plan A','Plan B'],results:plans.map(crops=>crops.join(' → '))},
    popengine:{heading:'The show is in 35 days.',labels:['Street','Private venue'],
      results:['Street filing closed · Filing requires 45 days, but only 35 remain.','Assembly review · The street filing no longer applies. Check assembly approval at the new venue.']},
  };
  function comparison(host) {
    const {labels,results}=comparisons[screen];
    if (screen==='soilsense' && host.id==='trial') return rotations(host,labels);
    switcher(host,labels,i=>{
      if (i!==step) {step=i;update();}
      return results[i];
    },step);
  }
  function rotations(host,labels) {
    host.innerHTML=`<div class="plans" role="group" aria-label="Rotation">${labels.map(label=>`<button>${label}</button>`).join('')}</div>
      <canvas width="1024" height="512" role="img"></canvas>
      <output aria-label="Choose a season" aria-live="off">${plans[step].map((_,i)=>`<button data-season="Season ${i+1}"></button>`).join(' → ')}</output>
      <p role="status"></p>`;
    const choices=host.querySelectorAll('.plans button'), seasons=host.querySelectorAll('output button');
    const field=host.querySelector('canvas');
    let draw;
    function show() {
      choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(step===i)));
      seasons.forEach((b,i)=>{
        const crop=plans[step][i];
        b.textContent=crop;
        b.dataset.crop=crop;
        b.setAttribute('aria-label',`${b.dataset.season}: ${crop}`);
        b.setAttribute('aria-pressed',String(season===i));
      });
      const crop=plans[step][season];
      field.setAttribute('aria-label',`Parcel 07, ${labels[step]}, season ${season+1}: ${crop}`);
      const alternative=plans[1-step][season];
      host.querySelector('p').textContent=crop===alternative
        ? 'Both plans finish with sorghum. Only the first two seasons change.'
        : `Season ${season+1}: ${crop.toLowerCase()} instead of ${alternative.toLowerCase()}. Both plans finish with sorghum.`;
      draw?.(crop);
    }

    choices.forEach((b,i)=>b.onclick=()=>{step=i;show();});
    seasons.forEach((b,i)=>b.onclick=()=>{season=i;show();});
    show();
    // The map is a canvas drawing, independent of Three.js and its quality tier.
    loadScript('scenes/soilsense.js').then(()=>{
      if (!host.isConnected) return;
      draw=NightVisits.parcelView(field);
      show();
    }).catch(()=>field.remove());
  }
  function experiment() {
    if (comparisons[screen]) return comparison(el('experiment'));
    const pairs={
      planet:[['Original','Mint'],['One white swatch supplies four frames.','All four frames use mint instead.']],
      renshuu:[['Again','Good'],['Missed it · Bring it back sooner.','Recalled it · Wait longer before reviewing.']],
    };
    const [labels,results]=pairs[screen];
    switcher(el('experiment'),labels,i=>results[i]);
  }
  function switcher(host,labels,choose,start=0) {
    const buttons=labels.map(label=>{const b=document.createElement('button');b.textContent=label;host.append(b);return b;});
    const out=document.createElement('output');host.append(out);
    function change(i) {
      buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      out.textContent=choose(i);
    }
    buttons.forEach((b,i)=>b.onclick=()=>change(i));change(start);
  }
  function phrase() {
    const market=world.art==='arcade';
    const prompt=market?'Ask for two mandarins.':'Ask for one croquette.';
    const answer=market?'みかんを二つください。':'コロッケを一つください。';
    sheet(market?'At the greengrocer':'At the croquette shop',prompt,`<p id="cue">Try saying it before you look.</p>
      <button id="reveal">Reveal phrase</button><div id="recall" hidden><p lang="ja">${answer}</p>
      <p>${market?'Two mandarins, please.':'One croquette, please.'}</p><div id="rating"></div></div>`,market?'right':'left');
    const reveal=el('reveal');
    reveal.onclick=()=>{
      const show=el('recall').hidden;el('cue').hidden=show;el('recall').hidden=!show;
      reveal.textContent=show?'Try again':'Reveal phrase';
      el('rating').replaceChildren();
      if (show) switcher(el('rating'),['Again','Good'],i=>['Review this phrase sooner.','Wait longer before the next review.'][i] || 'How well did you remember it?',-1);
    };
  }
  function animation() {
    if (!sample) {sample=createRemix();sample.setMotion(motion);}
    return sample;
  }
  function open(id) {
    if (id==='problem') {details();return;}
    if (screen==='renshuu') {phrase();update();return;}
    if (screen==='planet') {
      sheet('Doodle-Do','Remix an animation','<div id="drawing">Opening the example…</div>');
      const container=el('drawing');
      loadScript('remix.js').then(()=>{
        if (!container.isConnected) return;
        container.replaceChildren();
        animation().mount(container,color=>{
          if (window.NightStudio || color!==tint) {tint=color;update();}
        });
      }).catch(()=>{container.textContent='The sample could not load. Try reloading this page.';});
      return;
    }
    const {heading}=comparisons[screen];
    const soil=screen==='soilsense';
    sheet(soil?'SoilSense · Parcel 07, Kansas':world.name,heading,`<div id="trial"></div>${soil?`
      <button data-to="survey">Inspect field survey →</button>
      <span class="rotation-note">Illustrative rotations, not yield predictions.</span>`:''}`);
    if (screen==='soilsense') panel.querySelector('[data-to="survey"]').onclick=()=>visit('atlas','survey');
    comparison(el('trial'));
    update();
  }
  return {enter,load,open,pose,gate,subject,hit,illustrate,restoreControls,update,get world(){return world;},
    get surveyPrint(){return surveyPrint;},
    get rotation(){return {plan:comparisons.soilsense.labels[step],season:season+1,crops:plans[step],crop:plans[step][season]};},
    state:()=>({tint,sunrise,drawing:window.NightStudio && screen==='planet' && window.createRemix ? animation().drawing : null}),
    stop:()=>sample?.stop(), motion:enabled=>sample?.setMotion(enabled)};
})();
