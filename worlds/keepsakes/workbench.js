(function () {
  'use strict';

  // One coordinate system for glass, evidence sheets and the camera, irrespective
  // of the desk's screen size. Paper centres are in these same units.
  const W = 1400, H = 920, PAGE = 600;
  const copy = value => JSON.parse(JSON.stringify(value));
  const last = list => list[list.length - 1];
  const clamp = (n, low, high) => Math.max(low, Math.min(n, high));
  const pct = n => `${100 * n}%`;
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function row(...children) {
    const bar = el('div', 'wb-row');
    bar.append(...children);
    return bar;
  }
  function button(text, action, cls) {
    const b = el('button', cls, text);
    b.type = 'button';
    b.onclick = action;
    return b;
  }
  function select(label, options, current, change) {
    const menu = el('select');
    menu.setAttribute('aria-label', label);
    options.forEach((name, i) => menu.add(new Option(name, i)));
    menu.selectedIndex = current;
    menu.onchange = () => change(menu.selectedIndex);
    return menu;
  }
  function dial(name, low, high, value, change) {
    const label = el('label', 'wb-dial', name);
    const input = el('input');
    input.type = 'range';
    input.min = low;
    input.max = high;
    input.value = value;
    input.oninput = () => change(input.valueAsNumber);
    label.append(input);
    return label;
  }
  // Scale an intact page, not a reflowed thumbnail. The same viewport can
  // frame part of a page without serialising markup or rasterising its type.
  function frame(width, height, contents) {
    const svg = tag => document.createElementNS('http://www.w3.org/2000/svg', tag);
    const view = svg('svg'), paper = svg('foreignObject');
    view.classList.add('wb-frame');
    view.setAttribute('viewBox', `0 0 ${width} ${height}`);
    paper.setAttribute('width', width);
    paper.setAttribute('height', height);
    paper.append(contents);
    view.append(paper);
    return view;
  }
  function exposure(photo, label) {
    const {source, width, height, crop} = photo;
    const scene = el('div');
    if (source.layout) scene.append(glass(source.layout, false));
    else show(scene, source);
    const view = frame(width, height, scene);
    view.setAttribute('viewBox', crop.join(' '));
    view.setAttribute('aria-hidden', 'true');
    const image = el('div', 'wb-image');
    image.setAttribute('role', 'img');
    image.setAttribute('aria-label', label);
    image.style.aspectRatio = `${width} / ${height}`;
    image.append(view);
    return image;
  }
  function show(host, item) {
    if (item.photo) {
      const print = el('figure', 'nv-photo wb-print');
      print.append(exposure(item.photo, item.title), el('figcaption', '', item.title));
      host.replaceChildren(print);
      return;
    }
    if (item.doc && window.NVRecords) {
      window.NVRecords.show(host, item.doc);
      if (host.querySelector('.nv-record')) return;
    }
    const note = el('article', 'nv-photo wb-note');
    note.append(el('strong', '', item.title), el('div', '', item.text));
    host.replaceChildren(note);
  }
  function pageSize(root, item) {
    const probe = el('div', 'nv-bench-probe');
    probe.style.cssText = 'position:fixed;top:0;left:0;visibility:hidden;pointer-events:none';
    probe.style.width = `${PAGE}px`;
    (root.isConnected ? root : document.body).append(probe);
    show(probe, item);
    const height = Math.ceil(probe.getBoundingClientRect().height);
    const punched = !!item.doc && !!probe.querySelector('.nr-plan');
    probe.remove();
    return {width: PAGE, height: height || PAGE, punched};
  }
  function sheet(root, item, n) {
    const {width, height, punched} = pageSize(root, item);
    const size = punched ? 750 : Math.min(610, 735 * width / height);
    return {item: copy(item), width, height, size, punched, angle: 0,
      x: n % 2 ? 985 : 415, y: 415 + (n % 4) * 28};
  }
  function position(node, p, index) {
    Object.assign(node.style, {
      left: pct(p.x / W), top: pct(p.y / H), width: pct(p.size / W),
      height: pct((p.height / p.width) * p.size / H), zIndex: index + 1,
      transform: `translate(-50%, -50%) rotate(${p.angle}deg)`
    });
  }
  function glass(layout, interactive) {
    const surface = el('div', 'wb-glass');
    if (layout.kind === 'Sheet') surface.classList.add('wb-sheet');
    surface.style.aspectRatio = `${W} / ${H}`;
    layout.papers.forEach((p, i) => {
      const node = el(interactive ? 'button' : 'div', 'wb-paper');
      if (interactive) {
        node.type = 'button';
        node.setAttribute('aria-label', 'Move ' + p.item.title);
      }
      node.hidden = !!p.lifted;
      if (p.item.photo) node.classList.add('wb-opaque');
      const face = el('div');
      show(face, p.item);
      node.append(frame(p.width, p.height, face));
      position(node, p, i);
      surface.append(node);
    });
    if (layout.pins) {
      // The holes are spaced at 60% of the drawing width, inside 2% margins.
      for (const side of [-1, 1]) {
        const pin = el('span', 'wb-pin');
        pin.style.left = pct(.5 + side * .30 * .96 * 750 / W);
        surface.append(pin);
      }
    }
    if (layout.guides) {
      const v = el('span', 'wb-v'), h = el('span', 'wb-h');
      v.style.left = `${layout.guides.x}%`;
      h.style.top = `${layout.guides.y}%`;
      surface.append(v, h);
    }
    return surface;
  }
  function drag(handle, start, move, finish) {
    let origin;
    handle.onpointerdown = event => {
      if (!event.isPrimary || event.button !== 0) return;
      handle.setPointerCapture(event.pointerId);
      origin = event;
      start();
    };
    handle.onpointermove = event => {
      if (origin && origin.pointerId === event.pointerId) {
        move(event.clientX - origin.clientX, event.clientY - origin.clientY);
      }
    };
    handle.onlostpointercapture = () => {
      if (origin) finish();
      origin = null;
    };
  }

  function mount(host, ctx) {
    const {state} = ctx;
    const bench = state.bench ||= {};
    const table = bench.table ||= {papers: [], pins: true};
    const root = el('section', 'nv-bench');
    host.replaceChildren(root);
    const save = () => ctx.save();
    function refresh() {
      const active = document.activeElement;
      const label = root.contains(active) && active.tagName === 'BUTTON' && active.textContent;
      save();
      draw();
      if (label) Array.from(root.querySelectorAll('button')).find(b => b.textContent === label)?.focus({preventScroll: true});
    }
    function reverse(item, back) {
      const source = item.photo.source;
      const card = el('div', 'wb-reverse');
      card.append(el('p', 'wb-label', 'Station record  /  ' + item.title),
        row(button(source.title, () => {
          if (source.doc) ctx.openSource(source.doc);
          else read(source, () => reverse(item, back));
        })));
      root.replaceChildren(row(button('Face up', back)), card);
      root.querySelector('button').focus();
    }
    function read(item, back = draw) {
      const page = el('div', 'wb-reading');
      const face = el('div');
      if (item.layout) face.append(glass(item.layout, false));
      else show(face, item);
      page.append(face);
      face.style.transformOrigin = 'top left';
      const tools = row(button('Put back', back), dial('Magnify', 100, 300, 100, zoom => {
        face.style.transform = `scale(${zoom / 100})`;
      }));
      if (item.photo) tools.append(button('Turn over', () => reverse(item, () => read(item, back))));
      root.replaceChildren(tools, page);
      root.querySelector('button').focus();
    }
    function aim(id) {
      state.subject = id;
      ctx.go('camera');
    }
    function camera() {
      const subjects = state.items.slice();
      // A bound page or projected slide passes through the archive's lens
      // without becoming a loose paper. Ignore stale originals from other visits.
      if (state.original && state.original.id === state.subject && !subjects.some(p => p.id === state.subject)) {
        subjects.push(state.original);
      }
      if (table.papers.some(p => !p.lifted)) subjects.push({id: 'table', title: 'Light table', layout: table});
      if (!subjects.length) {
        root.append(el('p', 'wb-hint', 'Choose a record or lay papers on the light table first.'),
          row(button('Open folder', () => ctx.go('folder'))));
        return;
      }
      const source = subjects.find(item => item.id === state.subject) || subjects[0];
      state.subject = source.id;
      const choose = select('Subject', subjects.map(item => item.title), subjects.indexOf(source), i => aim(subjects[i].id));
      const top = row(el('span', 'wb-label', 'Subject'), choose);
      if (source.photo) top.append(button('Read print', () => read(source)));
      const {width, height} = source.layout ? {width: W, height: H} : pageSize(root, source);
      if (bench.finder?.id !== source.id) bench.finder = {id: source.id, zoom: 100, x: 50, y: 50};
      const lens = bench.finder;
      const photo = {source, width, height, crop: [0, 0, width, height]};
      const finder = exposure(photo, 'Viewfinder');
      const body = el('div', 'wb-camera');
      finder.style.maxWidth = `${55 * width / height}vh`;
      body.append(finder);
      function focus() {
        const w = width * 100 / lens.zoom, h = height * 100 / lens.zoom;
        photo.crop = [(width - w) * lens.x / 100, (height - h) * lens.y / 100, w, h];
        finder.firstChild.setAttribute('viewBox', photo.crop.join(' '));
      }
      function adjust(key, title, start, end) {
        return dial(title, start, end, lens[key], value => {
          lens[key] = value; focus(); save();
        });
      }
      const zoom = adjust('zoom', 'Zoom', 100, 600);
      const across = adjust('x', 'Across', 0, 100);
      const down = adjust('y', 'Down', 0, 100);
      let x, y, rect;
      drag(finder, () => {
        x = lens.x; y = lens.y; rect = finder.getBoundingClientRect();
      }, (dx, dy) => {
        if (lens.zoom <= 100) return;
        const scale = 10000 / (lens.zoom - 100);
        lens.x = clamp(Math.round(x - dx * scale / rect.width), 0, 100);
        lens.y = clamp(Math.round(y - dy * scale / rect.height), 0, 100);
        across.lastChild.value = lens.x;
        down.lastChild.value = lens.y;
        focus();
      }, save);
      focus();
      const tray = row();
      tray.setAttribute('role', 'status');
      function shutter() {
        // The print owns a snapshot, never a pointer into today's arrangement.
        let serial = bench.serial || 0;
        do { serial++; } while (state.items.some(item => item.id === `instant-${serial}`));
        bench.serial = serial;
        const print = {id: `instant-${serial}`, title: 'Instant print · ' + String(serial).padStart(2, '0'), photo: copy(photo)};
        state.items.push(print);
        state.active = print.id;
        choose.add(new Option(print.title, subjects.length));
        subjects.push(print);
        save();
        tray.replaceChildren(el('strong', '', print.title + ' in folder'),
          button('Turn over', () => reverse(print, () => read(print))),
          button('Attach print', () => insert('Sheet', [sheet(root, print, 0)])),
          button('Open folder', () => ctx.go('folder')));
      }
      root.append(top, body, row(zoom, across, down),
        row(button('Take photograph', shutter, 'wb-primary'), el('span', 'wb-hint', 'Zoom in, then drag the image or slide the controls.')), tray);
    }
    function folder(place) {
      if (!state.items.length) return row(button('Open folder', () => ctx.go('folder')));
      let index = 0;
      return row(el('span', 'wb-label', 'From folder'),
        select('From folder', state.items.map(item => item.title), index, i => { index = i; }),
        button('Place copy', () => { place(state.items[index]); refresh(); }, 'wb-primary'));
    }
    function arrange(layout) {
      const papers = layout.papers;
      root.append(folder(item => papers.push(sheet(root, item, papers.length))));
      const surface = glass(layout, true);
      const rim = el('div', 'wb-rim');
      const controls = row();
      rim.append(surface);
      root.append(rim, controls);
      if (!papers.length) {
        surface.append(el('span', 'wb-empty', 'Lay a paper from the folder here.'));
        return;
      }
      const nodes = new Map(papers.map((p, i) => [p, surface.children[i]]));
      function sync() {
        papers.forEach((p, i) => {
          const node = nodes.get(p);
          position(node, p, i);
          node.classList.toggle('wb-top', p === last(papers));
          node.hidden = !!p.lifted;
        });
      }
      function raise(p) {
        if (p === last(papers)) return;
        delete last(papers).lifted;
        papers.splice(papers.indexOf(p), 1);
        papers.push(p);
        sync();
        tools();
        save();
      }
      function place(p, x, y) {
        p.x = clamp(Math.round(x), 55, W - 55);
        p.y = clamp(Math.round(y), 55, H - 55);
        delete p.lifted;
        sync();
      }
      for (const [p, node] of nodes) {
        let x, y, rect;
        drag(node, () => {
          raise(p);
          x = p.x; y = p.y; rect = surface.getBoundingClientRect();
        }, (dx, dy) => place(p, x + W * dx / rect.width, y + H * dy / rect.height), save);
        node.onclick = () => raise(p);
        node.onkeydown = event => {
          const delta = {ArrowUp: [0,-1], ArrowDown: [0,1], ArrowLeft: [-1,0], ArrowRight: [1,0]}[event.key];
          if (!delta) return;
          event.preventDefault();
          event.stopPropagation();
          raise(p);
          const step = event.shiftKey ? 40 : 8;
          place(p, p.x + step * delta[0], p.y + step * delta[1]);
          save();
        };
      }
      surface.onclick = event => {
        if (event.target !== surface || last(papers).lifted) return;
        const rect = surface.getBoundingClientRect();
        place(last(papers), W * (event.clientX - rect.left) / rect.width, H * (event.clientY - rect.top) / rect.height);
        save();
      };
      function tools() {
        const p = last(papers);
        const turn = angle => {
          p.angle = (p.angle + angle) % 360;
          sync(); save();
        };
        controls.replaceChildren(select('Top paper', papers.map(p => p.item.title), papers.length - 1, i => {
          raise(papers[i]); controls.firstChild.focus();
        }), button(p.lifted ? 'Lower' : 'Lift', () => {
          p.lifted = !p.lifted; sync(); tools(); save(); controls.children[1].focus();
        }));
        if (!p.lifted) controls.append(button('Turn left', () => turn(-5)), button('Turn right', () => turn(5)),
          button('Read', () => read(p.item)), button('Remove copy', () => { papers.pop(); refresh(); }));
        if (layout.pins && p.punched && !p.lifted) controls.append(button('Seat on pins', () => {
          p.angle = 0;
          // Register at the top edge rather than at the centre: title blocks can differ in height.
          p.x = W / 2;
          p.y = 70 + (p.height / 2 - 31) * p.size / p.width;
          sync(); save();
        }));
      }
      sync(); tools();
      root.append(el('p', 'wb-hint', 'Drag a paper, use its arrow keys or tap a clear spot to move the top copy.'));
      if (layout !== table) return;
      const guides = row(button(layout.guides ? 'Stow guides' : 'Sliding guides', () => {
        layout.guides = layout.guides ? null : {x: 50, y: 50};
        refresh();
      }));
      if (layout.guides) {
        const slide = (axis, name, cls, property) => dial(name, 0, 100, layout.guides[axis], value => {
          layout.guides[axis] = value;
          surface.querySelector(':scope > .' + cls).style[property] = `${value}%`;
          save();
        });
        guides.append(slide('x', 'Vertical guide', 'wb-v', 'left'), slide('y', 'Horizontal guide', 'wb-h', 'top'));
      }
      if (papers.some(p => !p.lifted)) guides.append(button('Photograph table', () => aim('table')),
        button('Slide sheet under', slideUnder));
      root.append(guides);
    }
    // A working file is separate from both the folder and the numbered returns.
    // Only placing, clipping or sliding a sheet under the glass makes a copy.
    const file = bench.file ||= {draft: [], current: 0, sent: []};
    function insert(kind, papers = []) {
      file.left = false;
      file.current = file.draft.push({kind, papers: copy(papers), note: ''}) - 1;
      if (state.tool === 'case') refresh();
      else ctx.go('case');
    }
    function slideUnder() {
      insert('Sheet', table.papers.filter(p => !p.lifted));
    }
    function label(part, index) { return `${part.kind} ${index + 1}`; }
    function clip(part) {
      root.append(folder(item => part.papers.push({item: copy(item)})));
      const stack = el('div', 'wb-clip');
      if (!part.papers.length) stack.append(el('p', 'wb-hint', 'Place copies from your folder under this clip.'));
      part.papers.forEach(({item}, i) => {
        const remove = button('Unclip', () => { part.papers.splice(i, 1); refresh(); });
        remove.setAttribute('aria-label', 'Unclip ' + item.title);
        stack.append(row(button('Read ' + item.title, () => read(item)), remove));
      });
      root.append(stack);
    }
    function working(part) {
      root.append(row(el('span', 'wb-label', 'Working section'),
        select('Working section', file.draft.map(label), file.current, i => {
          file.current = i; refresh(); root.querySelector('select').focus();
        }), button('Remove section', () => {
          root.replaceChildren(el('p', 'wb-heading', `Remove ${label(part, file.current)} and its observations?`),
            row(button('Keep section', draw), button('Remove from file', () => {
              file.draft.splice(file.current, 1);
              file.current = Math.max(0, file.current - 1);
              refresh();
            })));
          root.querySelector('button').focus();
        })));
      if (part.kind === 'Clip') clip(part);
      else arrange(part);
      const lines = el('textarea', 'wb-lines');
      lines.rows = 3;
      lines.value = part.note;
      lines.setAttribute('aria-label', 'Observations');
      lines.placeholder = 'Observations (optional)';
      lines.oninput = () => { part.note = lines.value; save(); };
      root.append(lines);
    }
    function bound(parts, back) {
      parts.forEach((part, i) => {
        const leaf = el('article', 'wb-return');
        leaf.append(el('h4', 'wb-label', label(part, i)));
        if (part.kind === 'Sheet') leaf.append(glass(part, false));
        const copies = row();
        for (const {item} of part.papers) {
          copies.append(button('Read ' + item.title, () => read(item, back)));
        }
        leaf.append(copies);
        if (part.note) leaf.append(el('div', 'wb-ink', part.note));
        root.append(leaf);
      });
    }
    function submission(i) {
      root.replaceChildren(el('h3', 'wb-heading', `Case no. ${file.number} · Submission ${i + 1}`),
        row(button('Back to file', draw)));
      bound(file.sent[i], () => submission(i));
      root.querySelector('button').focus();
    }
    function confirmSend() {
      const supplement = file.sent.length > 0;
      const heading = supplement ? `Supplement · Case no. ${file.number}` : 'Request a new investigation';
      root.replaceChildren(el('h3', 'wb-heading', heading),
        el('p', 'wb-hint', 'Communications terminal · Send this file to the mainland? A sealed copy will stay here. This is a fictional transmission. Nothing leaves this browser.'),
        row(button('Keep working', draw), button(supplement ? 'Send supplement' : 'Send request', () => {
          file.number ||= '96-041';
          file.sent.push(copy(file.draft));
          file.draft = [];
          file.current = 0;
          file.left = false;
          refresh();
          root.querySelector('[role="status"]').focus();
        }, 'wb-primary')));
      bound(file.draft, confirmSend);
      root.querySelector('button').focus();
    }
    function caseFile() {
      root.replaceChildren(el('h3', 'wb-heading', 'Case file  /  Missing caretaker'));
      if (file.sent.length) {
        const stamp = el('div', 'wb-stamp', `Received · Case no. ${file.number}`);
        stamp.tabIndex = -1;
        stamp.setAttribute('role', 'status');
        root.append(stamp, row(...file.sent.map((_, i) => button('Submission ' + (i + 1), () => submission(i)))));
      }
      if (file.left) {
        root.append(el('strong', 'wb-label', 'Filed at station'),
          row(button('Continue working', () => { file.left = false; refresh(); })));
        bound(file.draft, draw);
        return;
      }
      const actions = row(button('New sheet', () => insert('Sheet')), button('New clip', () => insert('Clip')));
      if (table.papers.some(p => !p.lifted)) actions.append(button('Use table layout', slideUnder));
      root.append(actions);
      if (file.draft.length) working(file.draft[file.current]);
      else root.append(el('p', 'wb-hint', 'Arrange copies on a sheet or clip them together. The originals stay in your folder.'));
      root.append(row(button('Leave at station', () => { file.left = true; refresh(); }),
        button(file.sent.length ? 'Add findings' : 'Request investigation', confirmSend, 'wb-primary')));
    }
    function draw() {
      if (state.tool === 'case') return caseFile();
      if (state.tool === 'camera') {
        root.replaceChildren(el('h3', 'wb-heading', 'Instant camera'));
        camera();
        return;
      }
      root.replaceChildren(el('h3', 'wb-heading', 'Light table'));
      arrange(table);
    }
    draw();
  }
  function preview(host, table) {
    host.replaceChildren(glass(table, false));
  }
  window.NVWorkbench = {mount, show, preview};
}());
