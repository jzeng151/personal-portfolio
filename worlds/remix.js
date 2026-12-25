// Doodle-Do’s native walking chicken example. Pixel values are one-based; zero is clear.
window.createRemix = function () {
  'use strict';
  const EXAMPLE = {"format":"doodledo-project","version":2,"meta":{"name":"chicken-example","width":16,"height":16,"fps":8,"syncMeta":null},"palette":["#d04648","#140c1c","#fffafa","#dad45e","#8595a1"],"frames":[{"layers":[{"name":"Layer 1","visible":true,"pixels":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQEAAAAAAAAAAAAAAAAAAQEBAAAAAAAAAAAAAAAAAAICAgAAAAAAAAAAAAAAAAIDAwMCBAAAAAAAAAAAAAICAwIDAgQEAAAAAAAAAAIDAwMDAwIBAAAAAAAAAAIDAwMDAwMDAgAAAAACAgIDAwMDAwMDAwMCAAAAAgMDAwUDAwMDAwMDAgAAAAACAwUFAwMDAwMDAwIAAAAAAAIFAwMDAwMDAwIAAAAAAAAAAAICAwMDAgIAAAAAAAAAAAAAAAQAAAAEAAAAAAAAAAAAAAAEAAAABAAAAAAAAAAAAAAABAQEAAQEBAAAAA=="}]},{"layers":[{"name":"Layer 1","visible":true,"pixels":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAQAAAAAAAAAAAAAAAAABAQEAAAAAAAAAAAAAAAAAAgICAAAAAAAAAAAAAAAAAgMDAwIEAAAAAAAAAAAAAgIDAgMCBAQAAAAAAAAAAgMDAwMDAgEAAAAAAAACAwMDAwMDAwIAAAAAAgICAwMDAwMDAwMDAgAAAAIDAwMFAwMDAwMDAwIAAAAAAgMFBQMDAwMDAwMCAAAAAAACBQMDAwMDAwMCAAAAAAAAAAACAgMDAwICAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAQEBAAAAAAAAA=="}]},{"layers":[{"name":"Layer 1","visible":true,"pixels":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQEAAAAAAAAAAAAAAAAAAQEBAAAAAAAAAAAAAAAAAAICAgAAAAAAAAAAAAAAAAIDAwMCBAAAAAAAAAAAAAICAwIDAgQEAAAAAAAAAAIDAwMDAwIBAAAAAAAAAgMDAwMDAwMCAAAAAAICAgMDAwMDAwMDAwIAAAACAwMDAwMFBQMDAwMCAAAAAAIDAwMDAwUFAwMDAgAAAAAAAgIDAwMDAwMDAgAAAAAAAAAAAgIDAwMCAgAAAAAAAAAAAAAEAAAAAAQAAAAAAAAAAAAABAAAAAAEAAAAAAAAAAAAAAQEBAAABAQEAA=="}]},{"layers":[{"name":"Layer 1","visible":true,"pixels":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAQAAAAAAAAAAAAAAAAABAQEAAAAAAAAAAAAAAAAAAgICAAAAAAAAAAAAAAAAAgMDAwIEAAAAAAAAAAAAAgIDAgMCBAQAAAAAAAAAAgMDAwMDAgEAAAAAAAAAAgMDAwMDAwMCAAAAAAICAgMDAwMDAwMDAwIAAAACAwMDBQMDAwMDAwMCAAAAAAIDBQUDAwMDAwMDAgAAAAAAAgUDAwMDAwMDAgAAAAAAAAAAAgIDAwMCAgAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAQEAAAAAA=="}]}]};
  const size = EXAMPLE.meta.width;
  const feathers = [
    ['Original', EXAMPLE.palette[2]], ['Tangerine', '#ff9a49'], ['Mint', '#5fdfbc'],
    ['Lilac', '#b094fa'], ['Rose', '#ff87a3']
  ];
  const colors = [...EXAMPLE.palette];
  const colorNames = ['Clear', 'Red', 'Black', 'White', 'Yellow', 'Gray'];
  const pristine = EXAMPLE.frames.map(frame =>
    Uint8Array.from(atob(frame.layers[0].pixels), byte => byte.charCodeAt(0))
  );
  let pixels = structuredClone(pristine);
  let fps = EXAMPLE.meta.fps;
  let frame = 0;
  let cursor = 39;
  let ink = 1;
  let onChange;
  // Let the workshop read the exact indexed drawing that Save exports.
  let version = 0;
  const drawing = {
    get frames() {return pixels;}, palette:colors,
    get frame() {return frame;}, get fps() {return fps;}, get version() {return version;}
  };
  function changed() {
    version++;
    onChange?.(colors[2]);
  }

  function save() {
    const file = structuredClone(EXAMPLE);
    file.meta.name = 'night-remix';
    file.meta.fps = fps;
    file.palette = colors;
    file.frames.forEach((item, i) => {
      item.layers[0].pixels = btoa(String.fromCharCode(...pixels[i]));
    });
    const link = document.createElement('a');
    link.download = 'night-remix.doodledo';
    link.href = URL.createObjectURL(new Blob([JSON.stringify(file)], { type: 'application/json' }));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 6000);
  }

  const root = document.createElement('div');
  root.className = 'remix';
  const find = selector => root.querySelector(selector);
  const canvas = `width="${size}" height="${size}"`;
  root.innerHTML = `
    <div class="remix-top">
      <span class="remix-frame"></span>
      <button type="button" class="remix-undo" aria-keyshortcuts="Control+z Meta+z">Undo</button>
      <button type="button" class="remix-reset">Reset</button>
    </div>
    <div class="remix-work">
      <div class="remix-sheet">
        <div class="remix-board">
          <canvas ${canvas} role="application" tabindex="0"></canvas>
          <span class="remix-cursor" aria-hidden="true"></span>
        </div>
        <div class="remix-frames" role="group" aria-label="Choose a frame">
          ${pixels.map((_, i) => `<button type="button" aria-label="Edit frame ${i + 1}">
            <canvas ${canvas} aria-hidden="true"></canvas></button>`).join('')}
        </div>
      </div>
      <div class="remix-tools">
        <div class="remix-playback">
          <canvas ${canvas} role="img" aria-label="Animation preview"></canvas>
          <div class="remix-speed">
            <button type="button" class="remix-play"></button>
            <input type="range" min="1" max="24" step="1" aria-label="Frames per second">
            <span></span>
          </div>
        </div>
        <div class="remix-brush" role="group" aria-label="Brush">
          <span>Brush</span>
          ${colors.map((_, i) => `<button type="button" data-ink="${i + 1}"></button>`).join('')}
          <button type="button" data-ink="0" title="Eraser" aria-label="Eraser">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
              <path d="M3 14 14 3l7 7-10 10H9zM8 9l7 7M11 20h10"/>
            </svg>
          </button>
        </div>
        <div class="remix-feathers" role="group" aria-label="Feathers">
          <span>Feathers</span>
          ${feathers.map(([name, color]) => `<button type="button" title="${name}" aria-label="${name}"
            style="--swatch:${color}"></button>`).join('')}
        </div>
      </div>
    </div>
    <div class="remix-bottom">
      <span>Tap or drag to draw. Use arrow keys to move and Space to paint.</span>
      <button type="button" class="remix-save">Save .doodledo</button>
    </div>`;

  const grid = find('[role="application"]');
  const preview = find('[role="img"]');
  const slider = find('input');
  const frames = root.querySelectorAll('.remix-frames button');
  const tones = root.querySelectorAll('.remix-feathers button');
  const brushes = root.querySelectorAll('.remix-brush button');
  const undo = find('.remix-undo');
  const history = [];
  let stroke = null;
  let scrubbing = false;

  function render(target, index) {
    const ctx = target.getContext('2d');
    ctx.clearRect(0, 0, size, size);
    pixels[index].forEach((value, i) => {
      if (!value) return;
      ctx.fillStyle = colors[value - 1];
      ctx.fillRect(i % size, Math.floor(i / size), 1, 1);
    });
  }

  let phase = 0;
  let timer;
  let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const play = find('.remix-play');

  function syncPlayback() {
    clearInterval(timer);
    play.dataset.play = playing;
    play.textContent = playing ? 'Pause' : 'Play';
    if (!playing || document.hidden || !root.isConnected) return;
    timer = setInterval(() => {
      phase = (phase + 1) % frames.length;
      render(preview, phase);
    }, 1000 / fps);
  }

  function setMotion(enabled) {
    playing = enabled;
    syncPlayback();
  }
  play.onclick = () => setMotion(!playing);

  function refresh() {
    render(grid, frame);
    render(preview, phase);
    frames.forEach((button, i) => {
      button.setAttribute('aria-pressed', i === frame);
      render(button.querySelector('canvas'), i);
    });
    tones.forEach((button, i) => button.setAttribute('aria-pressed', colors[2] === feathers[i][1]));
    const tint = feathers.find(([, color]) => color === colors[2])[0];
    colorNames[3] = tint === 'Original' ? 'White' : tint;
    brushes.forEach(button => {
      const value = Number(button.dataset.ink);
      button.setAttribute('aria-pressed', value === ink);
      if (value) {
        button.style.setProperty('--swatch', colors[value - 1]);
        button.title = `Paint ${colorNames[value]}`;
        button.setAttribute('aria-label', button.title);
      }
    });
    undo.disabled = !history.length;
    slider.value = fps;
    showSpeed();
    find('.remix-frame').textContent = `Frame ${frame + 1} of ${frames.length}`;
    positionCursor();
  }

  function showSpeed() {
    find('.remix-speed span').textContent = `${fps} fps`;
    slider.setAttribute('aria-valuetext', `${fps} frames per second`);
  }

  function positionCursor() {
    const x = cursor % size;
    const y = Math.floor(cursor / size);
    find('.remix-cursor').style.transform = `translate(${100 * x}%,${100 * y}%)`;
    const pixel = colorNames[pixels[frame][cursor]];
    grid.setAttribute('aria-label', `Edit frame ${frame + 1}, column ${x + 1}, row ${y + 1}: ${pixel}. ` +
      `${ink ? colorNames[ink] + ' brush' : 'Eraser'}. Use the arrow keys and Space to draw.`);
  }

  // Snapshot the small indexed frames once per gesture, never once per pixel.
  function remember() {
    history.push({ frame, pixels: structuredClone(pixels), color: colors[2], fps });
    if (history.length > 96) history.shift();
    undo.disabled = false;
  }

  undo.onclick = () => {
    const previous = history.pop();
    if (!previous) return;
    stroke = null;
    frame = phase = previous.frame;
    pixels = previous.pixels;
    colors[2] = previous.color;
    fps = previous.fps;
    refresh();
    syncPlayback();
    changed();
  };
  root.onkeydown = event => {
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      undo.click();
    }
  };
  find('.remix-reset').onclick = () => {
    history.length = 0;
    stroke = null;
    frame = phase = 0;
    cursor = 39;
    ink = 1;
    pixels = structuredClone(pristine);
    colors[2] = EXAMPLE.palette[2];
    fps = EXAMPLE.meta.fps;
    refresh();
    syncPlayback();
    changed();
  };

  brushes.forEach(button => {
    button.onclick = () => {
      ink = Number(button.dataset.ink);
      refresh();
    };
  });
  frames.forEach((button, i) => {
    button.onclick = () => {
      stroke = null;
      frame = i;
      if (!playing) phase = frame;
      refresh();
      changed();
    };
  });
  tones.forEach((button, i) => {
    button.onclick = () => {
      if (colors[2] === feathers[i][1]) return;
      remember();
      colors[2] = feathers[i][1];
      refresh();
      changed();
    };
  });
  slider.oninput = () => {
    if (!scrubbing) remember();
    scrubbing = true;
    fps = slider.valueAsNumber;
    showSpeed();
    syncPlayback();
    changed();
  };
  slider.onchange = () => { scrubbing = false; };
  find('.remix-save').onclick = save;

  function paint(index) {
    if (pixels[frame][index] === ink) return;
    if (!stroke?.changed) remember();
    if (stroke) stroke.changed = true;
    pixels[frame][index] = ink;
    if (!playing) phase = frame;
    changed();
  }

  function updateDrawing() {
    render(grid, frame);
    render(frames[frame].querySelector('canvas'), frame);
    if (phase === frame) render(preview, frame);
  }

  const clamp = n => Math.min(size - 1, Math.max(0, n));
  grid.onkeydown = event => {
    const x = cursor % size;
    const y = Math.floor(cursor / size);
    switch (event.key) {
      case 'ArrowLeft': cursor = y * size + clamp(x - 1); break;
      case 'ArrowRight': cursor = y * size + clamp(x + 1); break;
      case 'ArrowUp': cursor = clamp(y - 1) * size + x; break;
      case 'ArrowDown': cursor = clamp(y + 1) * size + x; break;
      case 'Enter':
      case ' ': paint(cursor); updateDrawing(); break;
      default: return;
    }
    event.preventDefault();
    positionCursor();
  };

  function draw(event) {
    if (event.pointerId !== stroke?.id) return;
    const bounds = grid.getBoundingClientRect();
    const x = clamp(Math.floor((event.clientX - bounds.left) * size / bounds.width));
    const y = clamp(Math.floor((event.clientY - bounds.top) * size / bounds.height));
    // Join sparse pointer events so a quick swipe leaves a continuous stroke.
    if (x === stroke.x && y === stroke.y) return;
    const dx = x - (stroke.x ?? x);
    const dy = y - (stroke.y ?? y);
    const steps = Math.max(Math.abs(dx), Math.abs(dy));
    for (let i = 1; i < steps; i++) {
      paint(Math.round(stroke.y + dy * i / steps) * size + Math.round(stroke.x + dx * i / steps));
    }
    stroke.x = x;
    stroke.y = y;
    cursor = y * size + x;
    paint(cursor);
    updateDrawing();
    positionCursor();
  }
  grid.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    grid.setPointerCapture(event.pointerId);
    stroke = { id: event.pointerId, changed: false };
    draw(event);
  };
  grid.onpointermove = grid.onpointerup = draw;
  grid.onlostpointercapture = event => {
    if (event.pointerId === stroke?.id) stroke = null;
  };

  function mount(container, callback) {
    onChange = callback;
    container.replaceChildren(root);
    document.addEventListener('visibilitychange', syncPlayback);
    refresh();
    syncPlayback();
  }

  function stop() {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', syncPlayback);
    stroke = null;
    scrubbing = false;
    root.remove();
    onChange = null;
  }

  return { mount, stop, setMotion, drawing };
};
