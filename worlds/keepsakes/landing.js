// A real first view, shared by the book and the destination while its renderer starts.
window.NVLanding = (() => {
  const folder = new URL('../assets/arrivals/', document.currentScript.src);
  const tall = matchMedia('(max-aspect-ratio: 4/5)');
  const source = id => new URL(`${id}${tall.matches ? '-tall' : ''}.webp`, folder).href;
  let cover, timeout, illustration;
  let leavingDocument = false;
  const exit = document.createElement('button');
  exit.className = 'nv-landing-exit';
  exit.textContent = 'Back to star chart';
  exit.onclick = () => {
    cancel();
    // Wellspring's native link works even before its scene scripts run.
    const back = document.getElementById('telescope') || document.getElementById('back');
    if (back?.href || back?.onclick) back.click();
    else {
      const chart = new URL('index.html?view=chart', location.href);
      const quality = url.searchParams.get('quality');
      if (['illustrated','low','balanced','high'].includes(quality)) chart.searchParams.set('quality', quality);
      location.assign(chart);
    }
  };

  function cancel() {
    // The chart uses pushState, which cannot supersede a pending location.assign.
    // Stop only an outgoing document, never the arriving scene's asset requests.
    if (leavingDocument) {
      leavingDocument = false;
      window.stop();
    }
    clear();
  }
  function clear() {
    clearTimeout(timeout);
    exit.remove();
    illustration?.removeEventListener('load', finish);
    illustration?.removeEventListener('error', finish);
    illustration = null;
    if (!cover) return;
    cover.onload = cover.onerror = null;
    cover.remove();
    cover = null;
  }
  function hold(id, image) {
    cancel();
    cover = image;
    image.className = 'nv-landing';
    image.dataset.world = id;
    image.alt = '';
    // Until the picture is usable, leave the destination's own controls exposed.
    image.onload = () => {
      image.onload = null;
      if (!image.naturalWidth) return clear();
      document.body.append(image);
      // A slow download needs a way out, not a deadline for the picture.
      timeout = setTimeout(() => document.body.append(exit), 2000);
    };
    image.onerror = clear;
    if (image.complete) image.onload();
  }
  function finish() {
    const image = cover;
    if (!image || leavingDocument) return;
    // The illustrated fallback may have only just assigned its poster URL.
    const art = document.querySelector('body[data-graphics-error] img#art');
    if (art && !art.complete) {
      illustration = art;
      art.addEventListener('load', finish);
      art.addEventListener('error', finish);
      return;
    }
    if (!image.isConnected) return clear();
    clearTimeout(timeout);
    // The destination has drawn. Blend on its first frame without holding
    // input or waiting for another (potentially expensive) render.
    if (document.body.matches('.still,.paused') || !image.animate) return clear();
    image.style.pointerEvents='none';
    const fade = image.animate([{opacity:1},{opacity:0}], {duration:120,fill:'forwards'});
    fade.onfinish = () => { if (image === cover) clear(); };
  }

  function depart(root, id, arrive) {
    const button = root.querySelector('.nv-portal');
    const dialog = root.closest('dialog');
    const image = new Image();
    image.alt = '';
    image.src = source(id);
    const commit = () => {
      if (!dialog.open || !root.isConnected) return;
      hold(id, image);
      arrive();
    };
    if (document.body.matches('.still,.paused') || !image.animate) return commit();
    const cancel = document.createElement('button');
    cancel.className = 'nv-depart';
    cancel.setAttribute('aria-label', 'Cancel travel');
    cancel.textContent = 'Cancel travel';
    image.onload = () => cancel.replaceChildren(image);
    dialog.append(cancel);
    root.inert = true;
    cancel.focus({preventScroll:true});
    const fade = cancel.animate([{opacity:0},{opacity:1}], {duration:380,easing:'ease-out',fill:'forwards'});
    cancel.onclick = () => {
      fade.cancel();
      image.onload = null;
      cancel.remove();
      root.inert = false;
      button.focus({preventScroll:true});
    };
    cancel.onkeydown = e => {
      if (e.key === 'Escape') {e.preventDefault();cancel.click();}
    };
    fade.onfinish = () => { if (cancel.isConnected) commit(); };
  }

  // Wellspring has its own document. Consume the marker before any slow scene
  // scripts, without storing a visitor's route or changing a legacy history link.
  const url = new URL(location.href);
  if (url.hash === '#from-book') {
    url.hash = '';
    try { history.replaceState(history.state, '', url); } catch { /* file: */ }
    const view = url.pathname.endsWith('/betwixt.html') ? 'betwixt' : url.searchParams.get('view');
    const id = view === 'doodle-do' ? 'planet' : view;
    if (['planet','soilsense','popengine','renshuu','betwixt'].includes(id)) {
      const image = new Image();
      image.src = source(id);
      hold(id, image);
    }
  }
  addEventListener('pagehide', () => {
    leavingDocument = false;
    clear();
  });
  addEventListener('pointerdown', () => {
    if (cover && !cover.isConnected) cancel();
  }, true);
  // Keyboard users can reopen the book before the illustration paints. Retire
  // the still on entry, so neither its timer nor its shortcuts outlive the trip.
  addEventListener('focusin', event => {
    if ((cover || leavingDocument) && event.target.closest?.('dialog[open]')) cancel();
  }, true);
  addEventListener('keydown', event => {
    // A direct Wellspring visit can also be left before the viewer takes over.
    if (event.key === 'Escape' && document.body.dataset.view === 'loading' && !document.querySelector('dialog[open]')) {
      event.preventDefault();
      event.stopPropagation();
      return exit.click();
    }
    if (!cover) return;
    if (cover.style.pointerEvents==='none' || !cover.isConnected || document.querySelector('dialog[open]')) return cancel();
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      exit.click();
    } else if (event.key === 'Tab') {
      // The first Tab offers the exit immediately. A second reveals normal navigation.
      if (document.activeElement === exit) return cancel();
      event.preventDefault();
      clearTimeout(timeout);
      if (!exit.isConnected) document.body.append(exit);
      exit.focus({preventScroll:true});
    }
  }, true);
  function prepare(id) {
    if (!['planet','soilsense','popengine','renshuu','betwixt'].includes(id)) return;
    // Warm only the selected photograph during the flight. A cancelled trip
    // never installs a cover or waits for an image decode.
    const image = new Image();
    image.src = source(id);
    return () => hold(id,image);
  }
  return {source, depart, finish, prepare,
    retain(id) { if (leavingDocument || (cover && cover.dataset.world !== id)) cancel(); },
    carry(target) {
      // A failed photo drops the cover, not the pending location.assign.
      leavingDocument = true;
      if (cover && !target.hash) target.hash = 'from-book';
    }
  };
})();
