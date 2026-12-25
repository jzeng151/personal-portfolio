(() => {
  'use strict';
  const slot = 'night-visits:pond:1';
  // Indexed from the supplied Wisteria free-play sprite. These four cels
  // match Doodle-Do's own example without loading either editor on arrival.
  const walk = [
    '................ ................ ................ ................',
    '........rr...... ..........rr.... ...........rr... ..........rr....',
    '.......rrr...... .........rrr.... ..........rrr... .........rrr....',
    '.......kkk...... .........kkk.... ..........kkk... .........kkk....',
    '......kwwwky.... ........kwwwky.. .........kwwwky. ........kwwwky..',
    '.....kkwkwkyy... .......kkwkwkyy. ........kkwkwkyy .......kkwkwkyy.',
    '....kwwwwwkr.... ......kwwwwwkr.. .......kwwwwwkr. ......kwwwwwkr..',
    '...kwwwwwwwk.... ....kwwwwwwwk... .....kwwwwwwwk.. .....kwwwwwwwk..',
    'kkkwwwwwwwwwk... .kkkwwwwwwwwwk.. ..kkkwwwwwwwwwk. ..kkkwwwwwwwwwk.',
    'kwwwgwwwwwwwk... .kwwwgwwwwwwwk.. ..kwwwwwggwwwwk. ..kwwwgwwwwwwwk.',
    '.kwggwwwwwwwk... ..kwggwwwwwwwk.. ...kwwwwwggwwwk. ...kwggwwwwwwwk.',
    '..kgwwwwwwwk.... ...kgwwwwwwwk... ....kkwwwwwwwk.. ....kgwwwwwwwk..',
    '....kkwwwkk..... .....kkwwwkk.... ......kkwwwkk... ......kkwwwkk...',
    '......y...y..... .......y........ .......y....y... .........y......',
    '......y...y..... .......y........ .......y....y... .........y......',
    '......yyy.yyy... .......yyy...... .......yyy..yyy. .........yyy....',
  ].map(row => row.split(' '));
  const colors = ['#d04648','#140c1c','#fffafa','#dad45e','#8595a1','#63c9a5','#ac79ec','#467cdc','#fa9163'];
  const fps = 8;
  const names = ['Eraser','Red','Ink','White','Yellow','Slate','Mint','Wisteria','Sky','Coral'];
  const clamp = (v, a, b) => Math.max(a, Math.min(v, b));
  const canvas = label => `<canvas width="16" height="16" ${label ? `aria-label="${label}"` : 'aria-hidden="true"'}></canvas>`;
  const stone = sign => `<svg class="planet-stone" aria-hidden="true" viewBox="0 0 64 40" shape-rendering="crispEdges">
    <path fill="#22183f" d="M2 13 45 3l17 9v14L24 39 2 31z"/><path fill="#494c60" d="M3 12 44 3l17 9v9L25 35 3 28z"/>
    <path fill="#787986" d="M3 12 41 2l9 1 11 9-2 5-33 12-9-1-14-8z"/><path fill="#b8b8bc" d="m4 20 15 7h8l30-10-30 12h-9z"/>
    ${sign === 'brush' ? `<path fill="#22183f" d="m11 21 6-7h7L49 5l2 2-23 12-7 4z"/><path fill="#ffe586" d="M27 15 49 6 29 17z"/><path fill="#67d2ad" d="m15 20 4-4 4 1-2 4z"/><path stroke="#fffbd6" stroke-width="3" d="m24 15 2 4"/>` : `<path fill="none" stroke="#22183f" stroke-width="2" d="m11 17 15-7 9 9 14-9"/><path fill="#ffe586" stroke="#fffbd6" d="m11 13 1 3 4 1-4 1-1 3-1-3-4-1 4-1zM26 6l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM35 14l1 4 4 1-4 1-1 4-1-4-4-1 4-1zM49 6l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>`}
  </svg>`;

  // One pair of curtains for the physical theater and the illustrated bank.
  const panelWidth=57, clothHeight=76, clothScale=4;
  function dressStage(canvas, extent, lit, tug) {
    const pen=canvas.getContext('2d');
    const night='#190f28',shade='#18334a',brass='#ca8a45',gold='#ffe586',light='#fffbd6';
    function rect(x,y,w,h,color){pen.fillStyle=color;pen.fillRect(x,y,w,h);}
    // Keep each crease at the same fraction of the cloth all the way from
    // the rail to the hem. Subpixels prevent a gathered fold disappearing.
    pen.setTransform(clothScale,0,0,clothScale,0,0);
    pen.clearRect(0,0,2*panelWidth,clothHeight);
    const t=extent/panelWidth, spread=t*t*(3-2*t);
    const width=open=>open+(panelWidth-open)*spread;
    const rail=width(23), waist=width(10), foot=width(14), folds=5;
    // Overlap bands from the leading edge back to the post. A single
    // curved boundary per band avoids cracks between neighbouring fills.
    function band(fraction,color,inset=0){
      const x=w=>(w-inset)*fraction;
      pen.beginPath();pen.moveTo(0,0);pen.lineTo(x(rail),0);
      pen.bezierCurveTo(x(rail),16,x(waist),28,x(waist),41);
      pen.bezierCurveTo(x(waist),54,x(foot),64,x(foot),clothHeight);
      pen.lineTo(0,clothHeight);pen.fillStyle=color;pen.fill();
    }
    const stripes=[[1,shade],[.84,'#22536b'],[.7,'#1d6e6c'],[.58,'#168282'],
      [.47,'#34af98'],[.27,'#168282'],[.17,'#22536b']];
    for(let side=0;side<2;side++){
      pen.save();
      if(side){pen.translate(2*panelWidth,0);pen.scale(-1,1);}
      const hem=new Path2D();
      for(let i=0;i<folds;i++){
        const x=foot*i/folds, w=foot/folds;
        hem.lineTo(x,71);hem.lineTo(x+w*.26,73);hem.lineTo(x+w*.74,73);hem.lineTo(x+w,71);
      }
      const cloth=new Path2D(hem);
      cloth.lineTo(panelWidth,71);cloth.lineTo(panelWidth,0);cloth.lineTo(0,0);
      pen.save();pen.clip(cloth);
      band(1,night);band(1,brass,.7);
      for(let i=folds-1;i>=0;i--){
        for(const [edge,color] of stripes)band((i+edge)/folds,color,1.45);
      }
      rect(0,0,rail,2,night);
      pen.restore();
      pen.lineJoin='round';
      for(const [size,color] of [[4,night],[2.5,brass],[.85,gold]]){
        pen.strokeStyle=color;pen.lineWidth=size;pen.stroke(hem);
      }
      // The tie withdraws to the post as the fabric is released.
      const tie=Math.round(9*(1-Math.min(1,spread*3)));
      if(tie){
        rect(0,39,tie,5,night);rect(0,40,tie,3,brass);rect(1,41,tie-1,1,gold);
        if(tie>3){
          rect(tie-4,44,4,9,night);rect(tie-3,44,2,7,brass);rect(tie-3,45,1,4,gold);
        }
      }
      pen.restore();
    }
    // Braided cord, brass ring and a silk tassel. The knot dips on the pull.
    const y=23+tug+Math.round(6*Math.sin(extent*Math.PI/panelWidth));
    rect(104,0,4,y+1,night);rect(105,0,2,y,brass);
    for(let i=0;i<y;i+=3)rect(105,i,1,2,gold);
    const colors={k:night,b:brass,g:gold,w:light,r:'#ce435d',p:'#ff9181'};
    ['....kkkk....','...kbggbk...','..kkbggbkk..','.kggwwgggbk.',
     'kwggkkkkggbk','kwgk....kgbk','kggk....kgbk','kgbk....kgbk',
     'kbggkkkkggbk','.kbggggggbk.','..kkbbbbkk..','....kkkk....',
     '...kbgwbk...','...krrrrk...','..kkpprrkk..','..krpprrrk..',
     '..kprprrrk..','.kprrprrrrk.','.krrrkrkrbk.','.kkkk.k.kkk.'].forEach((row,j)=>{
      for(let i=0;i<row.length;i++){
        const key=row[i];
        if(key!=='.')rect(100+i,y+j,1,1,lit && key==='g' ? light : colors[key]);
      }
    });
  }

  // Keep a tab-local copy when returning from another world or reloading.
  // The in-memory visit also works when browser storage is unavailable.
  let visit;
  function readVisit() {
    if (visit) return visit;
    try { visit = JSON.parse(sessionStorage.getItem(slot)); } catch { /* file preview */ }
    return visit ||= {};
  }
  function keep() {
    try { sessionStorage.setItem(slot, JSON.stringify(visit)); } catch { /* keep the live document */ }
  }

  (window.NVPlaces ||= {}).planet = function mount(host, ctx) {
    const events = new AbortController();
    const {signal} = events;
    const data = readVisit();
    const $ = selector => host.querySelector(selector);
    host.insertAdjacentHTML('afterbegin', `
      <div class="planet-fork" aria-hidden="true"></div>
      <button class="planet-easel" aria-label="Paint at the easel" aria-haspopup="dialog">
        <span class="planet-stand">${canvas()}</span>${stone('brush')}
      </button>
      <button class="planet-cottage" aria-label="Enter the cottage: Doodle-Do editor" aria-haspopup="dialog">
        <span class="planet-sign" aria-hidden="true">Doodle-Do</span>
        <span class="planet-theater" aria-hidden="true"><span><canvas width="128" height="128"></canvas></span></span>
        <span class="planet-reel" aria-hidden="true"></span>
      </button>
      <div class="planet-rig">
        <canvas width="${2*panelWidth*clothScale}" height="${clothHeight*clothScale}" aria-hidden="true"></canvas>
        <button class="planet-pull" type="button" hidden></button>
      </div>
      <div class="planet-islet"></div>
      <span aria-hidden="true" data-stone="brush" hidden></span>
      <span aria-hidden="true" data-stone="stars" hidden></span>
      <dialog class="planet-desk" aria-label="The wisteria easel">
        <div class="planet-rack">
          <div class="planet-paper"><div class="planet-board">${canvas('Drawing sheet')}<i hidden></i></div></div>
          <div class="planet-monitor">
            ${canvas('Animation preview')}
            <button class="planet-switch">Play preview</button>
          </div>
          <div class="planet-timeline">
            <div class="planet-strip">
              <button class="planet-prev" aria-label="Previous frame" title="Previous frame">‹</button>
              <div class="planet-cels" role="group" aria-label="Choose a frame"></div>
              <button class="planet-next" aria-label="Next frame" title="Next frame">›</button>
            </div>
            <div class="planet-splice">
              <button class="planet-remove" aria-label="Remove frame" title="Remove this frame">Remove</button>
              <span class="planet-count" aria-live="polite" aria-atomic="true"></span>
              <button class="planet-duplicate" aria-label="Duplicate frame" title="Insert a copy after this frame">Duplicate</button>
              <button class="planet-add" aria-label="Add frame" title="Insert a blank frame after this one">Add</button>
            </div>
          </div>
          <div class="planet-tray">
            <span class="planet-jar" aria-hidden="true"><i></i><i></i><i></i></span>
            <div class="planet-wells" role="group" aria-label="Paint colors"></div>
            <button class="planet-undo" aria-label="Undo" aria-keyshortcuts="Control+z Meta+z"><span aria-hidden="true">↶</span> Undo</button>
            <button class="planet-clear">Clear frame</button>
          </div>
          <div class="planet-depart"><button class="planet-garden">Garden</button>
            <button class="planet-copy" disabled>Copy to cottage</button></div>
          <span class="planet-sr" id="planet-directions">Arrow keys move the brush. Space or Enter paints.</span>
          <span class="planet-sr" role="status"></span>
        </div>
      </dialog>
      <dialog class="planet-choice" aria-labelledby="planet-choice-title" aria-describedby="planet-choice-loss">
        <h2 id="planet-choice-title">Which drawing goes in the cottage?</h2>
        <p id="planet-choice-loss">Both drawings changed. The easel copy replaces unsaved cottage edits and extra frames. Resume the editor first to save a file.</p>
        <div class="planet-prints">
          <div><button class="planet-flip" aria-label="Next editor frame" aria-describedby="planet-proof-editor"></button>
            <span id="planet-proof-editor" aria-live="polite"></span>
            <button class="planet-resume" autofocus>Resume editor project</button></div>
          <div><button class="planet-flip" aria-label="Next easel frame" aria-describedby="planet-proof-easel"></button>
            <span id="planet-proof-easel" aria-live="polite"></span>
            <button class="planet-replace">Use easel drawing</button></div>
        </div>
        <button class="planet-cancel">Cancel</button>
      </dialog>
      <dialog class="planet-studio" aria-label="Doodle-Do in the cottage">
        <div><button class="planet-back" autofocus>Back to garden</button><span role="status" id="planet-handoff"></span></div>
      </dialog>`);
    const easel = $('.planet-easel'), cottage = $('.planet-cottage'), islet = $('.planet-islet');
    islet.append(ctx.perch);
    ctx.perch.querySelector('[data-chart]').insertAdjacentHTML('beforeend', stone('chart'));
    // Extra pointer area on the engraved stones. The actions themselves
    // remain the existing keyboard controls on the easel and telescope.
    const brushStone = $('[data-stone="brush"]'), stars = $('[data-stone="stars"]');
    brushStone.onclick = () => easel.click();
    stars.onclick = () => ctx.perch.querySelector('[data-chart]').click();
    // Keep real clicks (including the thumbnail coordinates) on the control.
    // Once a drag starts, the active renderer owns capture through release.
    let press, panning=false;
    // The second finger may land on water, outside this layer entirely.
    window.addEventListener('pointerdown',e=>{
      if (!e.isPrimary) {press=null;panning=false;}
    },{signal,capture:true});
    for(const prop of [easel,cottage,brushStone,stars]) {
      prop.onpointerdown=e=>{
        if (!e.isPrimary || e.button!==0) return;
        prop.setPointerCapture(e.pointerId);
        press=e; panning=false;
      };
      prop.onpointermove=e=>{
        if (press?.pointerId!==e.pointerId || Math.hypot(e.clientX-press.clientX,e.clientY-press.clientY)<=5) return;
        panning=true;
        dragSceneFrom(press,e);
      };
      prop.onlostpointercapture=()=>{press=null;};
      // Touch events still target the original prop after capture transfers.
      // Stop the fling and any compatibility click, never the following tap.
      for(const type of ['touchmove','touchend']) prop.addEventListener(type,e=>{
        if (panning && e.cancelable && e.touches.length===(type==='touchmove'?1:0)) e.preventDefault();
      },{passive:false,signal});
    }
    const desk = $('.planet-desk'), sheet = $('.planet-board canvas'), cursor = $('.planet-board i');
    const monitor = $('.planet-monitor canvas'), player = $('.planet-switch');
    const cels=$('.planet-cels'), count=$('.planet-count');
    const addFrame=$('.planet-add'), removeFrame=$('.planet-remove');
    const prevFrame=$('.planet-prev'), nextFrame=$('.planet-next');
    const slots=[], drawings=[], easelFrames=[];
    const undo = $('.planet-undo'), clear = $('.planet-clear'), status = $('.planet-desk [role=status]');
    const drawing = {canvas:easel.querySelector('canvas'), drawings, version:0};
    const pull = $('.planet-pull');
    ctx.controls.curtain=pull;
    const door = {canvas:cottage.querySelector('canvas'), version:0, drape:$('.planet-rig canvas'), costume:0};
    const copyButton = $('.planet-copy');
    let selected, preview, display, phase, timer, doorTimer;
    let frames = walk[0].map((_,i) => Uint8Array.from(walk.map(row => row[i]).join(''), key => '.rkwyg'.indexOf(key)));
    const pristine = serialize();
    if (data.easel) {
      const saved = JSON.parse(data.easel);
      frames = saved.frames.map(frame=>Uint8Array.from(atob(frame.layers[0].pixels), c=>c.charCodeAt(0)));
    }
    let playing = ctx.motion(), ink = 1, x = 0, y = 0, stroke;
    const history = [];

    function paint(target, pixels) {
      const pen = target.getContext('2d');
      pen.clearRect(0,0,16,16);
      pixels.forEach((value, i) => {
        if (!value) return;
        pen.fillStyle = colors[value-1];
        pen.fillRect(i%16, i>>4, 1, 1);
      });
    }
    // Keep the thumbnail canvases as the reel's actual source. Reuse them
    // across splices so the monitor, the oak strip and the stage stay aligned.
    function syncStrip(){
      while(slots.length>frames.length){
        slots.pop().remove(); drawings.pop(); easelFrames.pop();
      }
      while(slots.length<frames.length){
        const i=slots.length, button=document.createElement('button');
        button.setAttribute('aria-label',`Frame ${i+1}`);
        button.innerHTML=`${canvas()}<span>${i+1}</span><i></i>`;
        button.onclick=()=>{finish();select(i);};
        const thumbnail=button.querySelector('canvas');
        slots.push(button);drawings.push(thumbnail);
        easelFrames.push({canvas:thumbnail,ms:1000/fps});
        cels.append(button);
      }
      drawings.forEach((el,i)=>paint(el,frames[i]));
      removeFrame.disabled=player.disabled=frames.length===1;
    }
    function revealCel(){
      if(!desk.open)return;
      const {left,right}=slots[selected].getBoundingClientRect();
      const box=cels.getBoundingClientRect();
      if(left<box.left+6)cels.scrollLeft+=left-box.left-6;
      else if(right>box.right-6)cels.scrollLeft+=right-box.right+6;
    }
    function refreshSheet() {
      paint(sheet, frames[selected]);
      paint(drawings[selected], frames[selected]);
      paint(drawing.canvas,frames[selected]);
      drawing.selected=selected;
      drawing.version++;
      // Disabling the focused button sends keyboard focus out of the dialog.
      const active = document.activeElement;
      const keyboard = (active===clear || active===undo) && active.matches(':focus-visible');
      clear.disabled = !frames[selected].some(Boolean);
      undo.disabled = !history.length;
      if (keyboard && active.disabled) (undo.disabled ? sheet : undo).focus();
    }
    function select(index) {
      selected = index;
      slots.forEach((el,i) => el.setAttribute('aria-pressed',String(i === index)));
      refreshSheet();
      count.textContent=`${index+1} / ${frames.length}`;
      prevFrame.setAttribute('aria-disabled',String(index===0));
      nextFrame.setAttribute('aria-disabled',String(index===frames.length-1));
      revealCel();
      if (!playing || frames.length===1) showPreview(index);
    }
    function choose(index) {
      ink = index;
      desk.style.setProperty('--tip',colors[index-1] || '#dfccd2');
      [...$('.planet-wells').children].forEach(el => el.setAttribute('aria-pressed',String(+el.value === index)));
    }
    function showPreview(index) {
      preview = index;
      paint(monitor, frames[preview]);
      slots.forEach((el,i) => el.classList.toggle('on-air', i === preview));
    }
    // The pull stops the projector, not the pond or the editor preview. On
    // reopening, hold that same cel until it has been visible for its own time.
    let closed=!ctx.motion(), manuallyClosed=false, extent=0, tug=0, travel;
    function dress(next){
      extent=next;
      dressStage(door.drape,next,pull.matches(':hover,:focus-visible'),tug);
      door.costume++;
      ctx.wake();
    }
    function sweep(){
      const goal=closed ? panelWidth : 0, step=closed ? 1 : -1;
      const start=performance.now(), from=extent;
      cancelAnimationFrame(travel);
      function draw(now){
        const pixels=ctx.motion() ? Math.max(0,now-start)*panelWidth/400 : panelWidth;
        const next=from+step*Math.min(pixels,Math.abs(goal-from));
        if(next!==extent)dress(next);
        if(next!==goal)travel=requestAnimationFrame(draw);
        else clock();
      }
      draw(start);
    }
    function labelPull(){
      pull.title=closed ? 'Open curtains and play the garden theater' : 'Close curtains and pause the garden theater';
      pull.setAttribute('aria-label',pull.title);
    }
    function toggleCurtain(){
      closed=!closed;
      // Explicit play can start just this reel with ambient motion turned off.
      manuallyClosed=closed;
      if(closed)door.departure=0;
      labelPull();clock();sweep();
    }
    // Capture the whole pull, even past the ring. Browsers can send a
    // compatibility click after a mouse drag but omit it after a touch drag.
    let grip;
    pull.onpointerdown=e=>{
      if(!e.isPrimary || e.button!==0 || grip)return;
      pull.setPointerCapture(e.pointerId);
      grip={id:e.pointerId,x:e.clientX,y:e.clientY};
    };
    pull.onpointermove=e=>{
      if(grip?.id!==e.pointerId)return;
      const dy=e.clientY-grip.y;
      const next=clamp(Math.round(dy/3),0,12);
      if(next!==tug){tug=next;dress(extent);}
    };
    function letGo(e){
      if(grip?.id!==e.pointerId)return;
      const dx=e.clientX-grip.x,dy=e.clientY-grip.y;
      grip=null;tug=0;dress(extent);
      const tap=Math.hypot(dx,dy)<10;
      if(e.type==='pointerup' && !pull.hidden && (tap || dy>Math.abs(dx)))toggleCurtain();
    }
    pull.onpointerup=pull.onlostpointercapture=pull.onpointercancel=letGo;
    // Taps also finish on pointerup: a browser can swallow the first click
    // after a swipe. Keep native keyboard and scene activations (detail 0).
    pull.onclick=e=>{if(!e.detail)toggleCurtain();};
    for(const event of ['mouseenter','mouseleave','focus','blur']){
      pull.addEventListener(event,()=>dress(extent),{signal});
    }
    function clock() {
      clearTimeout(timer);
      clearTimeout(doorTimer);
      if (signal.aborted || document.hidden) return;
      player.textContent = frames.length===1 ? 'Still frame' : playing ? 'Pause preview' : 'Play preview';
      if (desk.open && playing && frames.length>1) {
        timer = setTimeout(() => { showPreview((preview+1)%frames.length); clock(); }, 1000/fps);
      } else if (!closed && !extent && display?.length > 1 &&
                 !host.querySelector('dialog[open]') && !window.NVLoft?.reading) {
        doorTimer = setTimeout(() => {
          showDoor((phase+1)%display.length);
          if(!ctx.motion())ctx.wake();
          clock();
        }, display[phase].ms);
      }
    }
    function showDoor(index) {
      phase = index;
      door.index=index;
      const image = display[phase].canvas, pen = door.canvas.getContext('2d');
      const scale = 128/Math.max(image.width,image.height), w = image.width*scale, h = image.height*scale;
      pen.imageSmoothingEnabled = false;
      pen.clearRect(0,0,128,128);
      pen.drawImage(image,(128-w)/2,(128-h)/2,w,h);
      door.frame=image;
      door.version++;
    }
    const pixels = image => image.getContext('2d').getImageData(0,0,image.width,image.height).data;
    const blank = image => !pixels(image).some(Boolean);
    // Compare the active, composited side, not document names, layer metadata
    // or editor selection. Read at most one pair of cels at a time on handoff.
    function sameFilm(a,b) {
      return a.length===b.length && a.every(({canvas,ms},i) => {
        const other = b[i].canvas;
        if (ms!==b[i].ms || canvas.width!==other.width || canvas.height!==other.height) return false;
        const left = pixels(canvas), right = pixels(other);
        for (let n=0;n<left.length;n++) if (left[n]!==right[n]) return false;
        return true;
      });
    }
    function publish(reel,index) {
      // In-place easel edits are already checked against the drawing at entry.
      const held = closed && display && display!==reel && sameFilm(display,reel);
      display = reel;
      showDoor(held ? phase : index);
      labelReel();
      ctx.wake();
    }
    function labelReel() {
      const label = $('.planet-reel');
      label.hidden = !data.easel && data.onDoor!=='editor';
      // Publish the chosen print, not every frame advanced by the playback timer.
      door.published=door.version;
      door.source=display===easelFrames?'Easel':'Cottage';
      door.count=display.length;
      door.selected=phase;
      door.blank=blank(door.frame);
      label.textContent = `${door.source} · ${phase+1} / ${door.count}${door.blank?' · Blank':''}`;
      cottage.setAttribute('aria-description',`${door.source} frame ${phase+1} of ${door.count}${door.blank?', blank':''}. ${data.easel && data.copied!==data.easel ? 'Bring a copy of the easel drawing.':''}`);
      labelCopy();
    }
    function labelCopy() {
      copyButton.disabled=!data.easel;
      copyButton.textContent=data.copied && data.copied===data.easel ? 'Resume cottage' : 'Copy to cottage';
    }
    // Start at the object that was actually picked, including after a pan.
    function approach(target, source) {
      if (!ctx.motion() || source.matches('.planet-spatial .planet-easel:not(.on-shore),.planet-live.planet-offpath')) return;
      const a=source.getBoundingClientRect(), b=target.getBoundingClientRect();
      const x=a.left+a.width/2-b.left, y=a.top+a.height/2-b.top;
      target.animate([{transformOrigin:`${x}px ${y}px`,transform:'scale(.37)',opacity:0},
        {transformOrigin:`${x}px ${y}px`,transform:'scale(1)',opacity:1}],{duration:370,easing:'cubic-bezier(.17,.8,.28,1)'});
    }
    function releasePrint() {
      if (signal.aborted || closed || !ctx.motion() || (!data.easel && data.onDoor!=='editor')) return;
      door.departure = performance.now();
      if (!cottage.classList.contains('planet-live')) {
        door.canvas.animate([{transform:'translateY(95%) scale(1.9)'},{transform:'translateY(-20%) scale(1.2)'},{transform:'none'}],{duration:650});
      }
    }
    function serialize() {
      return JSON.stringify({format:'doodledo-project',version:2,
        meta:{name:'Wisteria walk',width:16,height:16,fps,syncMeta:null}, palette:colors,
        frames:frames.map(pixels => ({layers:[{name:'Layer 1',visible:true,pixels:btoa(String.fromCharCode(...pixels))}]}))
      });
    }
    let beforeDesk;
    function record() {
      const drawing = serialize();
      data.easel = !data.copied && drawing===pristine ? undefined : drawing;
      data.selected = selected;
      data.onDoor = data.easel===beforeDesk.easel ? beforeDesk.onDoor : 'easel';
      keep();
      if (!playing || frames.length===1) showPreview(selected);
      labelCopy();
    }
    function remember(step){
      history.push(step);
      if(history.length>80)history.shift();
    }
    function commit(before) {
      if (before.every((v,i) => v === frames[selected][i])) return;
      remember({index:selected, before});
      refreshSheet();
      record();
    }
    clear.onclick = () => {
      finish();
      const before = frames[selected];
      frames[selected] = new Uint8Array(256);
      commit(before);
    };
    // Save the inverse splice and the old selection, not a copy of the film.
    function resizeFilm(index){
      syncStrip();select(index);showPreview(index);record();clock();
    }
    function insertFrame(duplicate){
      finish();
      const index=selected+1;
      remember({index,selection:selected});
      frames.splice(index,0,duplicate ? frames[selected].slice() : new Uint8Array(256));
      resizeFilm(index);
    }
    addFrame.onclick=()=>insertFrame(false);
    $('.planet-duplicate').onclick=()=>insertFrame(true);
    removeFrame.onclick=()=>{
      finish();
      if(frames.length===1)return;
      const [removed]=frames.splice(selected,1);
      remember({index:selected,selection:selected,removed});
      resizeFilm(Math.min(selected,frames.length-1));
      if(removeFrame.disabled)addFrame.focus({preventScroll:true});
    };
    undo.onclick = () => {
      finish();
      const last = history.pop();
      if (!last) return;
      if(last.before){
        frames[last.index]=last.before;
        select(last.index);record();
      }else{
        if(last.removed)frames.splice(last.index,0,last.removed);
        else frames.splice(last.index,1);
        resizeFilm(last.selection);
      }
    };
    prevFrame.onclick=()=>{finish();if(selected>0)select(selected-1);};
    nextFrame.onclick=()=>{finish();if(selected<frames.length-1)select(selected+1);};
    player.onclick = () => { playing = !playing; clock(); };
    sheet.tabIndex = 0;
    sheet.setAttribute('role','application');
    sheet.setAttribute('aria-describedby','planet-directions');
    function brush(e) {
      const b = sheet.getBoundingClientRect();
      const u = clamp(Math.floor((e.clientX-b.left)*16/b.width),0,15);
      const v = clamp(Math.floor((e.clientY-b.top)*16/b.height),0,15);
      if (stroke.start) { x=u; y=v; stroke.start=false; }
      const steps = Math.max(Math.abs(u-x),Math.abs(v-y),1);
      for (let i=1; i<=steps; i++) {
        const col = Math.round(x+(u-x)*i/steps), row = Math.round(y+(v-y)*i/steps);
        frames[selected][row*16+col] = ink;
      }
      x=u; y=v;
      refreshSheet();
      if (!playing || frames.length===1) showPreview(selected);
    }
    function finish() {
      if (!stroke) return;
      commit(stroke.before); stroke = null;
    }
    sheet.onpointerdown = e => {
      if (stroke || e.button !== 0) return;
      sheet.setPointerCapture(e.pointerId);
      cursor.hidden = true;
      stroke = {id:e.pointerId, start:true, before:frames[selected].slice()};
      brush(e);
    };
    sheet.onpointermove = e => { if (stroke?.id === e.pointerId) brush(e); };
    // A fast stroke can start a browser fling that swallows the next button
    // tap. Cancel only single-finger drawing moves, not frame-strip scrolling.
    sheet.addEventListener('touchmove',e=>{
      if (stroke && e.touches.length===1 && e.cancelable) e.preventDefault();
    },{passive:false,signal});
    sheet.onlostpointercapture = e => { if (stroke?.id === e.pointerId) finish(); };
    function mark() {
      cursor.hidden = false;
      cursor.style.left = `${x*6.25}%`;
      cursor.style.top = `${y*6.25}%`;
      status.textContent = `Frame ${selected+1}, row ${y+1}, column ${x+1}: ${names[frames[selected][y*16+x]]}`;
    }
    sheet.onfocus = mark;
    sheet.onblur = () => { cursor.hidden=true; };
    sheet.onkeydown = e => {
      if (stroke) return;
      switch (e.key) {
        case 'ArrowRight': x=Math.min(15,x+1); break;
        case 'ArrowLeft': x=Math.max(0,x-1); break;
        case 'ArrowUp': y=Math.max(0,y-1); break;
        case 'ArrowDown': y=Math.min(15,y+1); break;
        case ' ': case 'Enter': {
          const before = frames[selected].slice();
          frames[selected][y*16+x] = ink;
          commit(before); break;
        }
        default: return;
      }
      e.preventDefault(); mark();
    };
    desk.onkeydown = e => {
      if ((e.ctrlKey||e.metaKey) && !e.shiftKey && e.key.toLowerCase()==='z') {
        e.preventDefault(); finish(); undo.click();
      }
    };
    let lens, bank;
    easel.onclick = e => {
      beforeDesk = {easel:data.easel, onDoor:data.onDoor};
      if(bank && e.detail){
        const b=host.getBoundingClientRect();
        const index=bank.pickCel(lens,2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height);
        if(index>=0) select(index);
      }
      desk.showModal(); revealCel(); approach(desk,easel); sheet.focus({preventScroll:true}); clock();
    };
    // The thumbnails are mutable. Publish only the final drawing and selection,
    // before Copy can open another dialog or the projector clock can restart.
    function closeDesk() {
      finish(); data.selected = selected; keep();
      // A restore can finish while a temporary edit owns the stage. Undo
      // returns ownership to the cottage without changing the easel film.
      if (data.onDoor==='editor' && editorPrint && display===easelFrames) {
        publish(editorPrint.frames,editorPrint.selected);
      } else if (data.easel!==beforeDesk.easel) publish(easelFrames,selected);
      beforeDesk = null;
      desk.close(); clock();
    }
    function garden() {
      closeDesk();
      if (data.onDoor==='easel') releasePrint();
      ctx.wake();
      easel.focus({preventScroll:true});
    }
    $('.planet-garden').onclick = garden;
    desk.oncancel = event => {event.preventDefault(); garden();};
    copyButton.onclick = () => {closeDesk(); primary();};
    document.addEventListener('visibilitychange',clock,{signal});
    document.addEventListener('close',clock,{signal,capture:true});

    // The local app keeps its live undo stack. Only the native document and
    // comparison fork cross a page reload, never the editor's UI state.
    const choice = $('.planet-choice'), studio = $('.planet-studio');
    const notice = $('.planet-studio [role=status]');
    studio.setAttribute('aria-describedby','planet-handoff');
    let editor, pending, editorPrint;
    // Older visits published any changed document or easel copy.
    data.hasEditorFilm ??= !!(data.changed || data.copied || data.onDoor==='editor');
    // Flip the actual composited frames, not a resampled door texture. A blank
    // frame, custom duration or the active side of Compare can be significant.
    function proof(button, name, images, index) {
      button.disabled = !images || images.length<2;
      const caption=button.nextElementSibling;
      if (!images) {button.replaceChildren();caption.textContent=pending?'Developing…':'Preview unavailable';return;}
      // A blank hold is part of the work. Show its neighbours alongside it
      // without advancing the editor or silently substituting a different cel.
      const strip=document.createElement('canvas');
      strip.setAttribute('aria-hidden','true');
      const count=Math.min(images.length,5);
      strip.width=count*64;strip.height=64;
      const ink=strip.getContext('2d');
      ink.imageSmoothingEnabled=false;
      const next = () => {
        const {canvas,ms}=images[index];
        const copy=canvas.cloneNode();
        copy.removeAttribute('aria-hidden');
        copy.setAttribute('aria-label',`${name} frame ${index+1} of ${images.length}, ${ms} ms`);
        copy.getContext('2d').drawImage(canvas,0,0);
        const start=clamp(index-2,0,images.length-count);
        for(let n=0;n<count;n++){
          const image=images[start+n].canvas,scale=48/Math.max(image.width,image.height);
          const w=image.width*scale,h=image.height*scale;
          ink.fillStyle=index===start+n?'#91452e':'#382439';ink.fillRect(n*64,0,64,64);
          ink.fillStyle=index===start+n?'#ffdb74':'#f4e5d8';ink.fillRect(n*64+5,5,54,54);
          ink.drawImage(image,n*64+32-w/2,32-h/2,w,h);
        }
        caption.textContent=`${blank(canvas)?'Blank · ':''}${index+1} / ${images.length} · ${ms} ms${images.length>1?' ›':''}`;
        button.replaceChildren(copy,strip);
        index=(index+1)%images.length;
      };
      button.onclick=next;
      next();
    }
    function proofs() {
      const [left,right]=choice.querySelectorAll('.planet-flip');
      proof(left,'Editor',editorPrint?.frames,editorPrint?.selected);
      proof(right,'Easel',easelFrames,selected);
    }
    function capture() {
      const snapshot = editor.contentWindow.gardenSnapshot();
      // A fresh document doesn't displace the sample on a rename or selection.
      // Once it has a film, Resume can show it even after an intervening easel
      // edit, including when undo takes the film back to its blank start.
      data.hasEditorFilm ||= !sameFilm(editorPrint.frames,snapshot.frames);
      editorPrint = snapshot;
      data.editor = snapshot.editor;
      data.changed = data.editor.project !== data.baseline ||
        (!!data.editor.fork && data.editor.fork !== data.baseline);
      if (data.hasEditorFilm) {
        data.onDoor = 'editor';
        publish(snapshot.frames,snapshot.selected);
      }
      keep();
    }
    function loadEditor(resume) {
      const candidate = document.createElement('iframe');
      pending = candidate;
      // A plain object, not interpolated HTML, even for a visitor's own file.
      candidate.planetSeed = resume ? data.editor : {project:data.easel,selected:selected ?? data.selected ?? 0};
      candidate.title = 'Doodle-Do editor';
      candidate.srcdoc = `<!doctype html><html lang="en"><head><meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <title>Doodle-Do</title><link rel="stylesheet" href="visits/planet-editor.css">
        <link rel="stylesheet" href="visits/planet.css"></head>
        <body class="pond-editor"><script src="visits/planet-editor.js"></script></body></html>`;
      candidate.onload = () => {
        if (signal.aborted || pending !== candidate) return;
        pending = null;
        let snapshot;
        try { snapshot = candidate.contentWindow.gardenSnapshot(); }
        catch {
          candidate.remove();
          if (choice.open) proofs();
          notice.textContent = 'The editor could not load. Your work is intact. Return to the garden and try again.';
          return;
        }
        // A failed or canceled replacement must never discard the previous app.
        editor?.remove();
        editor = candidate;
        editorPrint = snapshot;
        if (choice.open) proofs();
        editor.hidden = false;
        // Escape does not bubble out of an iframe. Leave nested file dialogs,
        // menus and an in-progress selection to the editor first.
        candidate.contentWindow.addEventListener('keydown', event => {
          if (event.key !== 'Escape' || event.defaultPrevented || !studio.open ||
              candidate.contentDocument.querySelector('dialog[open],:popover-open')) return;
          event.preventDefault();
          back();
        });
        notice.textContent = handoff(resume);
        if (!resume) {
          data.editor = snapshot.editor;
          data.baseline = snapshot.editor.project;
          data.changed = false;
          data.copied = candidate.planetSeed.project;
          data.hasEditorFilm = !!data.copied;
          keep();
        } else if (data.onDoor === 'editor') {
          publish(snapshot.frames,snapshot.selected);
          clock();
        }
      };
      notice.textContent = 'Opening Doodle-Do…';
      if (editor) editor.hidden = true;
      studio.append(candidate);
    }
    function handoff(resume) {
      return !resume && data.easel ? 'Easel copy · Edits stay in the cottage.' : 'Cottage project · The easel stays separate.';
    }
    function enter(resume) {
      choice.close();
      cottage.focus({preventScroll:true});
      studio.showModal(); approach(studio,cottage); clock();
      if (resume && editor) { editor.hidden = false; notice.textContent = handoff(true); return; }
      if (pending && resume) return;
      pending?.remove();
      loadEditor(resume);
    }
    function primary() {
      if (studio.open || choice.open || desk.open) return;
      const different = data.copied !== data.easel;
      const matches = data.easel && data.editor?.project === data.easel &&
        (!data.editor.fork || data.editor.fork===data.easel);
      if (different && data.changed && !matches) {
        cottage.focus({preventScroll:true});
        proofs();
        choice.showModal(); clock();
      } else enter(!!data.editor && (!different || matches));
    }
    function back() {
      if (pending) { pending.remove(); pending = null; }
      else if (editor && !editor.hidden) {
        try { capture(); if (data.onDoor==='editor') releasePrint(); }
        catch { data.changed = true; } // keep the live editor and its replacement guard
      }
      studio.close();
      clock(); ctx.wake();
    }
    $('.planet-back').onclick = back;
    studio.oncancel = event => { event.preventDefault(); back(); };
    cottage.onclick = primary;
    $('.planet-resume').onclick = () => enter(true);
    $('.planet-replace').onclick = () => enter(false);
    $('.planet-cancel').onclick = () => choice.close();
    window.addEventListener('pagehide',() => {
      finish();
      if (studio.open && editor && !editor.hidden) capture();
    },{signal});

    // The illustrated theater shares the compositor but not the door's position.
    // Only mounted instruments can advertise their controls. Classic and
    // the static poster share a description but have no 3D side path.
    const stageHint=document.createTextNode('');
    document.getElementById('hint').append(stageHint);
    const cordHint=' Pull the gold ring to pause or play.';
    const plate = document.getElementById('plate');
    function illustrate() {
      if (!document.body.dataset.graphicsError) return;
      const b = plate.getBoundingClientRect(), a=host.getBoundingClientRect();
      const cx=b.left-a.left+b.width*.603,cy=b.top-a.top+b.height*.469;
      const size=Math.max(32,b.width*16/320); // Door spans sixteen dots of the print.
      const w=host.clientWidth, h=host.clientHeight;
      if (!w || !h || !Number.isFinite(cx+cy+size)) return;
      const away = !b.width || cx+size/2<=0 || cx-size/2>=w || cy+size/2<=0 || cy-size/2>=h;
      stageHint.data=' The garden theater sits beside the easel.'+cordHint;
      host.classList.remove('planet-spatial');
      bank=lens=null;
      brushStone.hidden=stars.hidden=true;
      pull.hidden=false;
      cottage.classList.remove('planet-live');
      cottage.classList.toggle('planet-offpath',away);
      // Keep only the keyboard shortcut in the viewport once the door leaves.
      cottage.style.setProperty('--door-x',away ? '50vw' : cx+'px');
      cottage.style.setProperty('--door-y',away ? '50dvh' : cy+'px');
      cottage.style.width = away ? '' : size+'px';
      const shift = clamp((cx/w-(w<h ? .56 : .62))*45,-6,6);
      host.style.setProperty('--pond-pan',shift+'vw');
    }
    const observe = new MutationObserver(illustrate);
    observe.observe(plate,{attributes:true,attributeFilter:['style']});
    observe.observe(document.body,{attributes:true,attributeFilter:['data-graphics-error']});
    const resize = new ResizeObserver(()=>{illustrate();revealCel();});
    resize.observe(host);resize.observe(cels);
    illustrate();
    // Clip to the part of each object still in frame. The keyboard shortcuts
    // survive a walk past the fork; they never claim a tap over open water.
    function frame(camera,{fork}){
      if (!fork) return;
      lens=camera;bank=fork;
      if(!host.classList.contains('planet-spatial')){
        stageHint.data=' Turn left at the pond to face the garden theater.'+cordHint;
        host.classList.add('planet-spatial');
        cottage.classList.add('planet-live');
        for(const key of ['left','top','width']) cottage.style.removeProperty(key);
      }
      const w=host.clientWidth, h=host.clientHeight;
      function trace(node,corners){
        const primary=node===easel || node===cottage;
        let l=Infinity, r=-Infinity, t=Infinity, b=-Infinity;
        for(const corner of corners || []){
          const p=corner.clone().project(camera);
          if(p.z>1 || p.z< -1){r=-Infinity;break;}
          const x=(1+p.x)*w/2,y=(1-p.y)*h/2;
          l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
        }
        l=Math.max(l,0); r=Math.min(r,w); t=Math.max(t,0); b=Math.min(b,h);
        const seen=r-l>=12 && b-t>=8;
        // Don't turn a restored post-dialog focus into a permanent label
        // on the next W/A/D. Tabbing back to an absent tool still names it.
        if(primary && !seen && node===document.activeElement && (node===easel ?
          node.classList.contains('on-shore') : !node.classList.contains('planet-offpath')))node.blur();
        if(node===easel) node.classList.toggle('on-shore',seen);
        else if(node===cottage) node.classList.toggle('planet-offpath',!seen);
        else node.hidden=!seen;
        if(!seen)return;
        const padded=primary || node===pull;
        const width=Math.max(r-l,padded?44:32), height=Math.max(b-t,padded?44:35);
        const x=clamp((l+r-width)/2,0,w-width),y=clamp((t+b-height)/2,0,h-height);
        const bounds=[x,y,width,height].map(Math.round).join(' ');
        if(node.dataset.bounds===bounds)return;
        node.dataset.bounds=bounds;
        node.style.setProperty('--x',x+'px');
        node.style.setProperty('--y',y+'px');
        node.style.setProperty('--w',width+'px');
        node.style.setProperty('--h',height+'px');
      }
      trace(cottage,fork.door); trace(easel,fork.easel);
      trace(pull,fork.facing(camera) ? fork.pull : null);
      trace(brushStone,fork.brush); trace(stars,fork.stars);
    }

    function prepare() {
      for (const i of [1,2,3,4,5,6,7,8,9,0]) {
        const well = document.createElement('button');
        well.value = i;
        well.setAttribute('aria-label',names[i]);
        well.title = names[i];
        well.style.setProperty('--ink',colors[i-1] || 'transparent');
        well.onclick = () => choose(i);
        $('.planet-wells').append(well);
      }
      syncStrip();
      choose(ink); select(clamp(data.selected||0,0,frames.length-1)); showPreview(selected);
      labelPull();dress(closed ? panelWidth : 0);
      publish(easelFrames,selected); clock();
      if ((data.onDoor === 'editor' || data.changed) && data.editor) loadEditor(true);
    }
    prepare();
    return {
      frame, primary,
      keepsake() {
        if (data.changed && editorPrint) {
          const n=editorPrint.frames.length;
          return `Cottage project · ${n} ${n===1?'frame':'frames'}.`;
        }
        return data.easel ? `Wisteria easel · ${frames.length} ${frames.length===1?'frame':'frames'}.` : '';
      },
      state:()=>({pondDoor:door,pondSheet:drawing}),
      motion(enabled) {
        playing=enabled;
        // A still visit starts with the projector shut. A single pull can
        // play just this film. Don't undo a deliberate pause on re-enabling.
        closed=!enabled || manuallyClosed;
        cancelAnimationFrame(travel);
        labelPull();dress(closed ? panelWidth : 0);
        if(!enabled){door.departure=0;showPreview(selected);}
        clock();
      },
      dispose() {
        cancelAnimationFrame(travel);
        stageHint.remove();
        events.abort(); observe.disconnect(); resize.disconnect(); clock();
        if (studio.open) back();
        if (choice.open) choice.close();
        if (desk.open) closeDesk();
      }
    };
  };
})();