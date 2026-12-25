// World tools are enhancements: if an activity can't load, keep its original
// walkthrough. Never make a successful WebGL context a prerequisite for play.
window.NVVisits = (() => {
  'use strict';
  const styles = new Map();
  let host, activity, controls;

  function style(id) {
    if (!styles.has(id)) styles.set(id, new Promise((resolve,reject) => {
      const link=document.createElement('link');
      link.rel='stylesheet'; link.href=`visits/${id}.css`;
      link.onload=resolve;
      link.onerror=()=>{styles.delete(id);link.remove();reject(new Error(`Missing ${id} stylesheet`));};
      document.head.append(link);
    }));
    return styles.get(id);
  }

  function leave() {
    if (!host) return;
    const old = host, previous = activity;
    host = activity = controls = null;
    previous?.dispose?.();
    old.remove();
    document.body.classList.remove('with-keepsakes','with-activity');
  }

  // The physical controls belong to the visit, even when its optional tools
  // are pending or unavailable. Never leave Enter on an overlapping shortcut.
  function press(action) {
    const button=controls[action];
    button?.focus({preventScroll:true});
    // A clipped or disabled key can still be picked on the canvas, but
    // focus() on its hidden button leaves the previous shortcut active.
    if (document.activeElement!==button) el('title').focus({preventScroll:true});
    if (button) button.click();
    else activity?.defer?.(action);
  }

  function open(id, world) {
    if (!world || window.NightStudio || !window.NVPerch || !window.NVLoft ||
        new URL(location.href).searchParams.get('controls')==='classic') return;
    const root = host = document.createElement('div');
    root.className='nv-place'; root.dataset.place=id;
    const current = () => host===root;
    let pending;
    const book = () => {
      if (pending==='remix') pending=null;
      if (current()) NVLoft.books(id);
    };
    const chart = () => {if (current()) visit('atlas','home',id);};
    const perch=NVPerch(id,world.name,{book,chart});
    root.append(perch);
    root.addEventListener('close', () => {
      if (current()) {presentScene(); viewer?.wake();}
    }, true);
    el('main').append(root);
    el('visit-caption').querySelector('[data-book]')?.remove();
    document.body.classList.add('with-keepsakes','with-activity');
    controls={book:perch.querySelector('[data-book]'),chart:perch.querySelector('[data-chart]')};
    // Touch adjustment can move a click from a cropped book onto a nearby
    // instrument. Keep the finger position, but wait for an actual click so
    // a cancelled gesture or a drag never activates the shelf.
    let finger;
    root.addEventListener('pointerup',e=>{
      finger=e.pointerType==='touch' && e.isPrimary ? e : null;
    },true);
    function sceneTarget(button,tap) {
      if (Object.values(controls).includes(button)) return true;
      if (!tap) return false;
      if (id==='soilsense' && button?.parentElement===root) return true;
      // An adjusted click can land on a carried control beside the canvas.
      // Only test the scene underneath if the finger actually hit the canvas.
      return document.elementFromPoint(tap.clientX,tap.clientY)?.id==='world-view';
    }
    root.addEventListener('click',e=>{
      const tap=finger && finger.pointerId===e.pointerId ? finger : null;
      finger=null;
      if (!current() || !e.detail || !viewer) return; // Native keyboard activation and illustration.
      const button=e.target.closest('button');
      if (!sceneTarget(button,tap)) return;
      const action=viewer.controlAt(tap || e);
      if (!action || controls[action]===button) return; // Keep the native hit padding.
      e.stopPropagation();
      press(action);
    },true);
    const ctx = {
      id, book, chart, perch, controls, arcade:world.art==='arcade', load:loadScript,
      canResumeFocus:()=>current() && !inspection && !document.body.classList.contains('quiet') &&
        (document.activeElement===el('title') || document.activeElement===document.body) && !document.querySelector('dialog[open]'),
      motion:()=>motion,
      wake:()=>{if (current()) Nightfall.update();},
      details:()=>{if (current()) selectObject('problem');},
      setStep(index) {
        if (!current() || (index!==0 && index!==1) || step===index) return;
        step=index;
        Nightfall.update();
      }
    };
    // Keep the first tap for this visit, never for another book or destination.
    const defer=action=>{pending ||= action;};
    activity={primary:()=>defer('remix'),defer};
    const script=loadScript(`visits/${id}.js`,{ready:()=>typeof window.NVPlaces?.[id]==='function'});
    // Moving the perch detaches its buttons, both on mount and on fallback.
    let focusBeforeMount;
    Promise.all([style(id),script]).then(()=>{
      if (!current()) return;
      focusBeforeMount=document.activeElement;
      activity=NVPlaces[id](root,ctx);
      // A late mount can move the shelf into a still-hidden support. Project
      // it before native focus restoration, even while reading pauses draws.
      if (NVLoft.reading || perch.contains(focusBeforeMount)) viewer?.projectTools();
      viewer?.wake();
    }).catch(error=>{
      if (!current()) return;
      focusBeforeMount??=document.activeElement;
      console.warn('Using the original walkthrough:',error.message);
      activity=null;
      root.replaceChildren(perch);
      document.body.classList.remove('with-activity');
    }).then(()=>{
      if (!current()) return;
      if (perch.contains(focusBeforeMount) && document.activeElement===document.body && !document.querySelector('dialog[open]')) {
        focusBeforeMount.focus({preventScroll:true});
      }
      if (pending==='remix') {
        if (ctx.canResumeFocus()) selectObject('remix');
      } else if (pending) activity?.resume?.(pending);
    });
  }

  return {
    open, leave, press,
    get active() {return activity;},
    get reading() {return !!host?.querySelector('dialog[open]');}
  };
})();
