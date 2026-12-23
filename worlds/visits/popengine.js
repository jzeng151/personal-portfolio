// Bushwick, a prepared public-concert example. This is a slice of nyc.v2.13,
// not the live planner. The selected rules stay fixed; planning starts today.
(() => {
  'use strict';
  const rules = 'https://github.com/jzeng151/pop-engine/blob/main/rules/nyc-rules.v2.13.json';
  const sources = {
    'SAPO deadlines': 'https://www.nyc.gov/site/cecm/permitting/permit-deadlines.page',
    'SAPO event sizes': 'https://www.nyc.gov/site/cecm/permitting/permit-types/street-events.page',
    'DOB assembly': 'https://www.nyc.gov/site/buildings/dob/project-categories-paco.page',
    'DOB filing': 'https://nyc-business.nyc.gov/nycbusiness/description/temporary-place-of-assembly-certificate-of-operation',
    'NYPD sound permits': 'https://www.nyc.gov/site/nypd/services/law-enforcement/permits-licenses-permits.page',
    'NYC Health': 'https://www.nyc.gov/site/doh/business/food-operators/temporary-food-service-establishments.page',
    'PopEngine · nyc.v2.13': rules
  };
  const source = name => `<a href="${sources[name]}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`;
  const calendar = new Intl.DateTimeFormat('en-US', {month:'short', day:'numeric', timeZone:'UTC'});
  // Start with the visitor's local date. Use UTC only as a calendar grid so
  // a week stays seven dates even when the clocks move forward or back.
  function calendarFor(now) {
    const year = now.getFullYear(), month = now.getMonth(), day = now.getDate();
    return (offset, withYear=false) => {
      const d = new Date(Date.UTC(year, month, day + offset));
      const y = d.getUTCFullYear();
      return calendar.format(d) + (withYear || y !== year ? `, ${y}` : '');
    };
  }
  const venue = p => p.indoor ? 'Warehouse' : 'Street';
  const vendorCount = p => Number(p.red) + Number(p.green);
  const vendors = p => `${vendorCount(p)} vendor${vendorCount(p) === 1 ? '' : 's'}`;
  const storageKey = 'night-visits.popengine.bushwick.v1';
  function restore() {
    const initial = {indoor:false, red:true, green:true, sound:true, crowd:100, days:35};
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (saved && ['red','green','indoor','sound'].every(k => typeof saved[k] === 'boolean') &&
          Number.isInteger(saved.days) && saved.days >= 7 && saved.days <= 70 && saved.days % 7 === 0 &&
          Number.isInteger(saved.crowd) && saved.crowd >= 25 && saved.crowd <= 150 && saved.crowd % 25 === 0) {
        return Object.fromEntries(Object.keys(initial).map(k => [k,saved[k]]));
      }
    } catch { /* Local storage is optional, including in a file preview. */ }
    return initial;
  }

  function alternatives(p, date) {
    const options = [];
    if (!p.indoor) options.push({label:'Try the warehouse', patch:{indoor:true}, reason:'The street filing drops out.'});
    const later = !p.indoor && p.days < 45 ? 49 : vendorCount(p) && p.days < 30 ? 35 : 0;
    if (later) options.push({label:`Try ${date(later)}`, patch:{days:later}, reason:later === 49
      ? 'The street deadline is now ahead.' : 'The possible food notice is back in time.'});
    if (p.sound) options.push({label:'Go acoustic', patch:{sound:false}, reason:'No amplified sound to check.'});
    if (vendorCount(p)) options.push({label:'Pack up the stalls', patch:{red:false,green:false}, reason:'The food checks drop out.'});
    return options.slice(0,2);
  }

  function assess(p, date) {
    const cards = [];
    function remaining(offset) {
      if (!offset) return 'Due today';
      const count = Math.abs(offset);
      return `${count} day${count === 1 ? '' : 's'} ${offset < 0 ? 'overdue' : 'left'}`;
    }
    function deadline(days) {
      const offset = p.days - days;
      return [`${days} days before`, date(offset,true), remaining(offset)];
    }
    const assembly = p.indoor && p.crowd >= 75;
    const food = vendorCount(p) > 0;
    // SAPO-STREET-LARGE-001: the sample fixes size independently of headcount.
    if (!p.indoor) cards.push(['Large street event permit', 'Required', deadline(45),
      'This example uses the large street event category, not a block party permit. The tally counter changes attendance, not that category.', 'SAPO deadlines', 'SAPO event sizes']);
    // DOB-ASSEMBLY-001 uses business days. Its 10-day mark is a late fee
    // threshold, not a last possible date. Do not invent a holiday calendar.
    if (assembly) cards.push(['Assembly review', 'May be required', '10 business days to avoid a late fee',
      'At 75 or more indoors, check whether the venue approval covers this use, layout and capacity. Confirm temporary filing dates with DOB. With three business days or less, processing isn’t guaranteed.', 'DOB assembly', 'DOB filing']);
    // NYPD-SOUND-001: street audibility from the warehouse stays unknown.
    if (p.sound) cards.push(['Sound Device Permit', p.indoor ? 'May be required' : 'Required', deadline(5),
      p.indoor ? 'Can people on the public street hear the amplified music inside? We don’t know yet.' : 'The speakers amplify the concert on a public street.', 'NYPD sound permits']);
    if (food) {
      // DOHMH-VENDOR-PERMIT-001 and DOHMH-ORGANIZER-NOTIFY-001.
      cards.push(['Food vendor permits', 'Required', 'Confirm timing with NYC Health',
        `${vendors(p)} at a public concert. Each needs an accepted food permit, even on private property.`, 'NYC Health']);
      cards.push(['Organizer notice', 'May be required', deadline(30),
        'PopEngine flags a possible notice. NYC Health’s organizer instructions call for a list of participating food vendors and their permit numbers.', 'NYC Health']);
    }
    const streetOffset = p.days - 45;
    const streetLate = !p.indoor && streetOffset < 0;
    const foodLate = food && p.days < 30;
    const summary = p.indoor ? (foodLate ? 'Check food notice' : assembly ? 'Assembly review' : 'Check the plan')
      : `Street filing · ${streetLate ? `${-streetOffset} days late` : remaining(streetOffset)}`;
    const reason = p.indoor ? (assembly ? 'Check the venue’s approval for this crowd.' : 'Below the 75-person indoor threshold in this example.')
      : `Large street event: file 45 days ahead (${date(streetOffset,true)}). ${streetLate ? 'Only ' : ''}${p.days} days until the show.`;
    const sound = !p.sound ? 'Unplugged' : p.indoor ? 'Sound permit possible' : 'Sound permit required';
    const foodStatus = food ? `${vendors(p)} · ${foodLate ? 'Possible notice past due' : 'Check permits'}` : 'No food vendors';
    const rule = p.indoor ? (assembly ? 'Assembly review' : 'Below 75') :
      streetLate ? `${45-p.days} days late` : 'File 45 days ahead';
    return {cards, summary, rule, reason, sound, foodStatus, late: streetLate || foodLate};
  }

  function boardTiming(timing) {
    // Wrap between the rule, date and countdown rather than inside a date.
    return Array.isArray(timing) ? timing.map(part => `<span>${part}</span>`).join(' · ') : timing;
  }
  function boardCard([title, status, timing, detail, ...links], updated) {
    return `<article${updated?' class="pe-edited"':''}><b>${status}</b><h3>${title}</h3><strong>${boardTiming(timing)}</strong><p>${detail}</p>${links.map(source).join(' ')}</article>`;
  }

  function audience(count) {
    const coats = ['#fead37','#a02f31','#fff0bf','#348985','#47365f'];
    let people = '';
    for (let i = 0; i < count / 5; i++) {
      const row = Math.floor(i / 10);
      const x = 130 + (i % 10 - 4.5) * 24 + (row % 2 ? 6 : -6);
      const y = 10 + row * 27 + (i * 13 % 6);
      people += `<g transform="translate(${x},${y})"><path d="M-4 18v14m8-14v14" stroke="#281c2a" stroke-width="5"/>
        <path d="M-12 33h24" stroke="#ffe3a9" stroke-width="4"/>
        <path d="M-8 22V7q8-6 16 0v15z" fill="${coats[(i * 3 + row) % 5]}"/>
        <path d="M-6 10l-9 -13M6 10l8 -14" stroke="#e6a66f" stroke-width="4" stroke-linecap="round"/>
        <circle r="7" fill="${i % 3 ? '#422231' : '#a55735'}"/></g>`;
    }
    return `<svg aria-hidden="true" viewBox="0 0 260 110" preserveAspectRatio="none">${people}</svg>`;
  }

  function stall(color) {
    return `<button type="button" class="pe-stall" data-color="${color}">
      <svg viewBox="0 0 120 135" aria-hidden="true">
        <g class="pe-canopy">
          <path d="M9 107V40h102v67z" fill="#642031" stroke="#2b1c25" stroke-width="5"/>
          <path d="M4 111V84h112v27M1 41L60 3l59 38v17H1z" fill="currentColor" stroke="#411d25" stroke-width="3"/>
          <path d="M12 42h96" stroke="#ffedbc" stroke-width="28" stroke-dasharray="14 16"/>
          <path d="M1 36L60 1l59 35Z" fill="currentColor"/>
          <path d="M8 58h105" stroke="#ffdb67" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 12"/>
          <path d="M12 79h96" stroke="#e98a36" stroke-width="13" stroke-dasharray="12 5"/>
          <path d="M5 86h110" stroke="#ffe8a1" stroke-width="5"/>
        </g>
        <path class="pe-empty" d="M13 103l8-36h78l8 36z" fill="#422134" stroke="#ffdda1" stroke-width="4" stroke-dasharray="8 4"/>
      </svg><span></span></button>`;
  }

  (window.NVPlaces ||= {}).popengine = function mount(host, ctx) {
    let plan = restore(), preview = null, unfolded = false;
    let date, midnight, sceneState, changed = false;
    host.insertAdjacentHTML('afterbegin', `
      <button type="button" class="pe-ticket">
        <span>PopEngine</span> <strong>Plan the show →</strong> <em></em>
      </button>
      <button class="pe-wall" type="button" hidden aria-label="Inspect wall planning board"></button>
      <span class="pe-focus-hint" aria-hidden="true"></span>
      <div class="pe-live" hidden>
        <button class="pe-live-stage" type="button">Drag band</button>
        <button class="pe-destination" type="button"></button>
        <button type="button" class="pe-awning" data-color="red"></button>
        <button type="button" class="pe-awning" data-color="green"></button>
        <button type="button" class="pe-stack"></button>
        <button type="button" class="pe-stack" aria-hidden="true" tabindex="-1"></button>
        <div class="pe-dockets">
          <button type="button" class="pe-file" aria-label="Inspect planning board">Board ↗</button>
          <button type="button" class="pe-tab" aria-label="Unfold alternatives">Alternatives</button>
        </div>
        <div class="pe-postmark" role="status" aria-atomic="true"></div>
      </div>
      <div class="pe-live pe-unfolded" hidden><div class="pe-dockets"></div></div>
      <dialog class="pe-desk" aria-label="Bushwick drafting table">
        <div class="pe-rail"><h2>Bushwick <span>Public concert · Demo</span></h2>
          <button type="button" data-close>Back to studio</button></div>
        <div class="pe-work">
          <div class="pe-build">
            <p class="pe-guide">Drag the stage or tap a site. Tap a food stall to add or remove it.</p>
            <div class="pe-model">
              <button type="button" class="pe-site" data-site="street"><span>Street</span></button>
              <button type="button" class="pe-site" data-site="warehouse"><span>Warehouse</span></button>
              <button type="button" class="pe-stage">
                <i></i><i></i><span class="pe-fans"></span><span class="pe-pull"></span></button>
              ${stall('red')}${stall('green')}
            </div>
            <div class="pe-tools">
              <div class="pe-calendar" role="group" aria-label="Event date">
                <div><small>Today <time></time></small><span></span><strong></strong></div>
                <button type="button" aria-label="One week earlier">‹</button>
                <button type="button" aria-label="One week later">›</button>
              </div>
              <button type="button" class="pe-plug">
                <svg viewBox="0 0 142 60" aria-hidden="true">
                  <path d="M93 7h39v49H93z" fill="#29202a" stroke="#c59754" stroke-width="2"/>
                  <circle cx="112" cy="33" r="13" fill="#0f1520" stroke="#e7d1ad" stroke-width="4"/>
                  <g><path d="M2 49Q20 61 34 33h54" fill="none" stroke="#201723" stroke-width="9"/>
                    <path d="M67 33h33" stroke="#e7c16f" stroke-width="8" stroke-linecap="round"/>
                    <rect x="37" y="21" width="35" height="24" rx="5" fill="#e1683e" stroke="#492635" stroke-width="3"/>
                    <path d="M43 25v16m6-16v16m6-16v16" stroke="#713032" stroke-width="3"/></g>
                </svg><span></span>
              </button>
              <div class="pe-tally" role="group" aria-label="Crowd size">
                <div><strong></strong> people</div>
                <button type="button" aria-label="Subtract 25 people">−</button>
                <button type="button" aria-label="Add 25 people">+</button>
              </div>
            </div>
          </div>
          <div class="pe-papers">
            <div class="pe-assessment"><div role="status" aria-atomic="true"></div>
              <button type="button" class="pe-inspect" aria-label="Inspect planning board">Planning board ↗</button>
            </div>
            <div class="pe-note">
              <button type="button" class="pe-fold" aria-expanded="false">Unfold alternatives</button>
              <div class="pe-options" hidden>
                <p>Preview one change at a time.</p>
                <div><button type="button" data-suggest></button><button type="button" data-suggest></button></div>
                <div class="pe-confirm" hidden>
                  <button type="button" class="pe-keep">Keep change</button><button type="button" class="pe-revert">Revert</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </dialog>
      <dialog class="pe-board" aria-label="Planning board">
        <div class="pe-rail"><h2>Planning board <span>Today: <time></time></span></h2><button type="button" data-close>Back to table</button></div>
        <div class="pe-posts"></div>
      </dialog>`);
    const $ = s => host.querySelector(s);
    const desk = $('.pe-desk');
    const board = $('.pe-board');
    const model = $('.pe-model');
    const wall = $('.pe-wall');
    const live = $('.pe-live'), band = $('.pe-live-stage'), destination = $('.pe-destination');
    const stage = $('.pe-stage');
    const ticket = $('.pe-ticket');
    // A sliver can still be pressed, but may not fit the inset focus ring.
    // Echo its name outside the clip without adding another target.
    const hint = $('.pe-focus-hint');
    host.addEventListener('focusin', ({target}) => {
      if (target===ticket || target===wall || live.contains(target)) {
        hint.textContent = target===ticket ? ticket.querySelector('strong').textContent : target.getAttribute('aria-label');
      }
    });
    const slip = $('.pe-assessment [role=status]');
    const sites = Array.from(model.querySelectorAll('[data-site]'));
    const stalls = Array.from(model.querySelectorAll('.pe-stall'));
    const plug = $('.pe-plug');
    const [earlier, later] = desk.querySelectorAll('.pe-calendar button');
    const [less, more] = desk.querySelectorAll('.pe-tally button');
    const note = $('.pe-note'), fold = $('.pe-fold'), options = $('.pe-options');
    const suggestions = Array.from(note.querySelectorAll('[data-suggest]'));
    const awnings = [...live.querySelectorAll('.pe-awning')], stacks = [...live.querySelectorAll('.pe-stack')];
    const dockets = $('.pe-dockets'), tab = $('.pe-tab'), mark = $('.pe-postmark');
    const held = $('.pe-unfolded'), file = $('.pe-file');
    const dateWheel = $('.pe-calendar').cloneNode(true), counter = $('.pe-tally').cloneNode(true);
    live.append(dateWheel,counter);
    const detents = [...dateWheel.querySelectorAll('button'),...counter.querySelectorAll('button')];
    const paper = note.parentElement;
    const support = document.createElement('div');
    support.className = 'pe-ledge';
    host.insertBefore(support, ctx.perch);
    support.append(ctx.perch);

    let previousPlan, slide;
    function render(dropped=false) {
      const p = preview ? {...plan, ...preview.patch} : plan;
      const report = assess(p, date);
      const today = date(0,true), eventDate = date(p.days);
      const title = `${preview ? 'Preview · ' : ''}${venue(p)} · Event ${eventDate} · ${p.crowd} people`;
      ticket.querySelector('em').textContent = `${venue(p)} · ${p.days} days · ${report.summary}`;
      const next = p.indoor ? 'Street' : 'Warehouse';
      band.setAttribute('aria-label', `Drag band to ${next} or open the drafting table`);
      destination.setAttribute('aria-label', `Move band to ${next}`);
      const identity = `${preview?'Preview · ':''}Night Shift · ${venue(p)} · ${report.rule}`;
      band.setAttribute('aria-description', identity);
      stage.setAttribute('aria-label', preview ? 'Preview: Concert stage' : 'Drag concert stage');
      stage.setAttribute('aria-description', preview ? identity : `${identity}. Drag the tab or press to move to ${next}.`);
      stage.querySelector('.pe-pull').textContent = preview ? 'Preview' : p.indoor ? '← Drag' : 'Drag →';
      const moving = desk.open && sceneState?.popengine.indoor !== p.indoor && !dropped && ctx.motion();
      const left = moving && stage.offsetLeft;
      model.dataset.venue = p.indoor ? 'warehouse' : 'street';
      if (moving) {
        const start = `${left-stage.offsetLeft}px`;
        slide?.cancel();
        slide = stage.animate([{translate:`${start} 0`},{translate:`${start} -10%`,offset:.2},
          {translate:'0 -10%',offset:.8},{translate:'0 0'}],{duration:370,easing:'ease-in-out'});
      }
      for (const site of sites) {
        const active = site.dataset.site === model.dataset.venue;
        site.setAttribute('aria-pressed', String(active));
        site.setAttribute('aria-label', active ? `Stage on ${site.dataset.site}` : `Move stage to ${site.dataset.site}`);
      }
      for (const stall of stalls) {
        const color = stall.dataset.color;
        stall.setAttribute('aria-pressed', String(p[color]));
        stall.setAttribute('aria-label', `${p[color] ? 'Remove' : 'Place'} ${color} food stall`);
        stall.querySelector('span').textContent = p[color] ? '−' : '+';
      }
      plug.setAttribute('aria-description', `${p.sound ? 'Disconnect' : 'Connect'} speakers`);
      plug.setAttribute('aria-pressed', String(p.sound));
      plug.querySelector('span').textContent = p.sound ? 'Speakers on' : 'Speakers off';
      stage.dataset.sound = String(p.sound);
      $('.pe-fans').innerHTML = audience(p.crowd);
      board.querySelector('time').textContent = today;
      for (const pad of [desk.querySelector('.pe-calendar'), dateWheel]) {
        pad.querySelector('time').textContent = today;
        pad.querySelector('span').textContent = `Event in ${p.days} days`;
        pad.querySelector('strong').textContent = eventDate;
      }
      earlier.disabled = p.days <= 7;
      later.disabled = p.days >= 70;
      desk.querySelector('.pe-tally strong').textContent = counter.querySelector('strong').textContent = String(p.crowd).padStart(3,'0');
      less.disabled = p.crowd <= 25;
      more.disabled = p.crowd >= 150;
      slip.innerHTML = `<div class="pe-ink"><div class="pe-today">Today: ${today}</div>${title}</div><h3>${report.summary}</h3>
        <p>${preview ? `<b>${preview.reason}</b> ` : ''}${report.reason}</p>
        <p>${report.sound}<br>${report.foodStatus}</p><span>Sample only · Not permit advice</span>`;
      slip.classList.toggle('pe-late', report.late);
      const before = preview ? plan : previousPlan;
      const oldCards = before && assess(before, date).cards;
      const edited = report.cards.map(card => !!oldCards && !oldCards.some(old => old.join()===card.join()));
      if (board.open) {
        // Only the calendar can change while reading. Leave the links and
        // their keyboard focus in place as the dates roll over.
        $('.pe-caption strong').textContent = title;
        board.querySelectorAll('article strong').forEach((line,i) => {
          line.innerHTML = boardTiming(report.cards[i][2]);
        });
      } else {
        const sheets = report.cards.map((card,i) => boardCard(card,edited[i]));
        $('.pe-posts').innerHTML = `<div class="pe-caption"><strong>${title}</strong> · Open to the public</div>
          ${sheets.join('') || '<article>No matches in this selection. Other rules may apply.</article>'}
          <div class="pe-source">${source('PopEngine · nyc.v2.13')} · Selected rules only, not approval. Verify current requirements with the agencies.</div>`;
      }
      const choices = alternatives(plan, date);
      if (!choices.length) unfolded = false;
      note.hidden = !choices.length;
      fold.hidden = !!preview;
      fold.textContent = unfolded ? 'Fold note' : 'Unfold alternatives';
      fold.setAttribute('aria-expanded', String(unfolded));
      options.hidden = !unfolded;
      $('.pe-confirm').hidden = !preview;
      options.querySelector('p').textContent = !preview ? 'Preview one change at a time.' :
        choices.length > 1 ? 'Try another from your original plan:' : 'Preview only. Your plan hasn’t changed.';
      suggestions.forEach((button, i) => {
        const choice = choices[i];
        button.hidden = !choice;
        if (!choice) return;
        button.textContent = choice.label;
        button.setAttribute('aria-pressed', String(preview?.index === i));
        button.onclick = e => {
          preview = {...choice, index:i};
          render();
          // On small screens reveal the changed stage and slip together.
          // A keyboard visitor keeps the selected suggestion in view instead.
          if (e.detail) desk.scrollTop = 0;
          else button.scrollIntoView({block:'nearest'});
        };
      });
      desk.classList.toggle('pe-preview', !!preview);
      for (const button of desk.querySelectorAll('.pe-build button')) {
        if (preview) button.disabled = true;
        else if (![earlier, later, more, less].includes(button)) button.disabled = false;
      }
      detents.forEach((button,i) => button.disabled = [earlier,later,less,more][i].disabled);
      awnings.forEach((button,i) => {
        button.setAttribute('aria-label',stalls[i].getAttribute('aria-label'));
        button.setAttribute('aria-pressed',String(p[button.dataset.color]));
        button.onclick = stalls[i].onclick;
      });
      for (const stack of stacks) {
        stack.setAttribute('aria-label',plug.getAttribute('aria-description'));
        stack.setAttribute('aria-pressed',String(p.sound));
      }
      for (const button of [band,destination,...awnings,...stacks]) button.disabled = !!preview;
      tab.hidden = note.hidden || unfolded;
      held.hidden = !unfolded || desk.open;
      if (held.hidden && file.parentElement !== dockets) {
        dockets.prepend(file);
        // The camera may have moved while reading. Restore the target
        // before finish() returns keyboard focus, not on the next paint.
        if (lastPins) pinSlips(lastPins);
      }
      mark.textContent = `${title}. ${report.summary}. ${report.sound}. ${report.foodStatus}.`;
      if (unfolded && !desk.open) {
        const heading=document.createElement('strong');
        heading.textContent=title;
        options.querySelector('p').replaceChildren(heading,preview ? `${preview.reason} ${report.summary}` : report.summary);
      }
      sceneState = {popengine:{...p, today, date:eventDate, cards:report.cards, edited, summary:report.summary,
        rule:report.rule, folded:!tab.hidden, inHand:!held.hidden, preview:!!preview, late:report.late}};
      ctx.setStep(p.indoor ? 1 : 0);
      ctx.wake();
    }
    function change(patch,dropped=false) {
      if (preview) return;
      previousPlan = plan;
      plan = {...plan, ...patch};
      changed = true;
      try { localStorage.setItem(storageKey, JSON.stringify(plan)); } catch { /* Remains usable in this visit. */ }
      render(dropped);
    }
    fold.onclick = () => {
      if (unfolded && !desk.open) return finish(false);
      unfolded = !unfolded;
      render();
      if (unfolded) suggestions[0].focus();
    };
    function finish(keep) {
      const patch = preview?.patch;
      preview = null;
      unfolded = false;
      if (keep && patch) change(patch); else render();
      if (desk.open) (note.hidden ? $('.pe-inspect') : fold).focus();
      else {
        paper.append(note);
        const target = note.hidden ? file : tab;
        const box = target.getBoundingClientRect();
        (box.width && box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight ? target : ticket).focus();
      }
    }
    $('.pe-keep').onclick = () => finish(true);
    $('.pe-revert').onclick = () => finish(false);
    function primary() {
      if (!desk.open && !board.open) {
        paper.append(note);
        desk.showModal(); desk.scrollTop = 0;
        if (unfolded) render();
      }
    }
    // A mesh pick opens the desk on canvas pointerup. On touch the browser
    // can then aim a synthetic click at a *new* control in the open dialog.
    // Suppress only that original canvas touch, never a tap inside the desk.
    const studio=host.parentElement;
    function endPick(e) {
      if (e.target.id==='world-view' && e.cancelable && !e.touches.length && (desk.open || window.NVLoft?.reading)) e.preventDefault();
    }
    studio.addEventListener('touchend',endPick,{passive:false});
    function inspect() {
      board.querySelector('[data-close]').textContent = desk.open ? 'Back to table' : 'Back to studio';
      board.showModal();
      board.scrollTop = 0;
    }
    // Keep grabs on the model, not the canvas: a drag starting anywhere
    // else still belongs to the camera. A tap opens the same working plan.
    let lens, lastPins, grab, carried;
    Object.assign(ctx.controls,{less:detents[2],more:detents[3]});
    function project(points, min = 44, minHeight = min, venue = false) {
      const a = points[0].clone().project(lens), b = points[1].clone().project(lens);
      if (venue) {
        // At the street stop the far end of a marquee is higher than its
        // near end. Include both in the pick, not just one diagonal.
        const c=points[0].clone(), d=points[1].clone();
        c.x=points[1].x; d.x=points[0].x;
        c.project(lens); d.project(lens);
        a.x=Math.min(a.x,d.x);a.y=Math.max(a.y,c.y);
        b.x=Math.max(b.x,c.x);b.y=Math.min(b.y,d.y);
      }
      const x = (2+a.x+b.x)*innerWidth/4, y = (2-a.y-b.y)*innerHeight/4;
      const w = Math.max(min,(b.x-a.x)*innerWidth/2), h = Math.max(minHeight,(a.y-b.y)*innerHeight/2);
      const hidden = Math.abs(a.z)>1 || Math.abs(b.z)>1 || x<0 || x>innerWidth || y<54 || y>innerHeight;
      return {x,y,w,h,hidden};
    }
    function pin(node, {x,y,w,h,hidden}) {
      node.hidden = hidden;
      if (hidden) return;
      const left=Math.max(0,x-w/2), top=Math.max(0,y-h/2);
      const width=Math.min(innerWidth,x+w/2)-left, height=Math.min(innerHeight,y+h/2)-top;
      writeBox(node, `left:${left}px;top:${top}px;width:${width}px;height:${height}px`);
    }
    function writeBox(node,css,box) {
      // A single exposed key may fill its parent even as that parent shrinks.
      node.classList.toggle('pe-fragment',!!box && Math.min(box.right-box.left,box.bottom-box.top)<12);
      if (node.dataset.box !== css) {node.style.cssText = css; node.dataset.box = css;}
    }
    function pinModel(camera, pins) {
      lens = camera;
      lastPins = pins;
      const close=camera.position.z < 5;
      // At the loading dock a turn can bring a single raised key back
      // into view. Project on every stop, including the walk past the desk.
      live.hidden = !pins;
      if (live.hidden) return;
      const indoor = sceneState.popengine.indoor;
      const stage = project(indoor ? pins.warehouse : pins.street,44,44,true);
      const pitches = awnings.map(button => project(pins[button.dataset.color],40,44));
      const speakers = pins.stacks[Number(indoor)].map(points => project(points,innerHeight<600||innerWidth<500?24:34,36));
      // Limit the dashed pitch before it covers the speaker centre. Shift
      // only the overlapping stack padding inward, clear of the singer's drag.
      const pitch = pitches[indoor ? 1 : 0], stack = speakers[indoor ? 0 : 1];
      const side = indoor ? -1 : 1;
      const space = Math.min(side*(pitch.x-stack.x)-3,side*(pitch.x-stage.x)-stack.w-2);
      pitch.w = Math.max(24,Math.min(pitch.w,space*2));
      const overlap = (pitch.w+stack.w)/2-side*(pitch.x-stack.x);
      if (overlap>0) stack.x -= side*overlap;
      pin(band, stage);
      pin(destination, project(indoor ? pins.street : pins.warehouse,44,44,true));
      // When the other venue is out of view a swipe on the close-up stage
      // still belongs to the camera. The model pick handles a singer tap.
      band.classList.toggle('pe-look',close && destination.hidden);
      awnings.forEach((button,i) => pin(button,pitches[i]));
      // Both cabinets operate one plug. Keep the keyboard button on the
      // remaining cabinet when a turn crops the left side of the stage.
      if (speakers[0].hidden) speakers.reverse();
      stacks.forEach((button,i) => pin(button,speakers[i]));
      // The end-on view foreshortens these faces. Don't expand a key
      // over the adjacent paper just to keep its front-view touch size.
      const minimum=close?0:Math.min(74,innerWidth*.15);
      surface(dateWheel,pins.calendar,minimum,44);
      surface(counter,pins.tally,minimum,44);
      if (held.hidden) pinSlips(pins);
    }
    function pinSlips(pins) {
      surface(file,pins.file,0,24);
      surface(tab,pins.tab,0,24);
    }
    function overSite(e) {
      if (destination.hidden) return false;
      const {left,right,top,bottom,height} = destination.getBoundingClientRect();
      return e.clientX >= left-18 && e.clientX <= right+18 && e.clientY >= top-height*.85 && e.clientY <= bottom+18;
    }
    band.onpointerdown = e => {
      if (!e.isPrimary || e.button || grab || preview) return;
      carried = false;
      grab = {id:e.pointerId,x:e.clientX,y:e.clientY};
      band.setPointerCapture(e.pointerId);
    };
    band.onpointermove = e => {
      if (grab?.id !== e.pointerId || (!carried && Math.hypot(e.clientX-grab.x,e.clientY-grab.y)<5)) return;
      carried = true;
      live.classList.add('pe-carry');
      // Put the touring rig just in front of the loading door, clear of the
      // facade and the garlands, on the ray through the visitor's fingertip.
      const ray = lens.position.clone().set(e.clientX*2/innerWidth-1,1-e.clientY*2/innerHeight,0)
        .unproject(lens).sub(lens.position);
      const point = ray.multiplyScalar((2.31-lens.position.z)/ray.z).add(lens.position);
      point.y = Math.max(.38,point.y-.26); point.z = 1.69;
      sceneState.popCarry = point;
      sceneState.popReady = overSite(e);
      ctx.wake();
    };
    function release(e) {
      if (!grab || (e && grab.id !== e.pointerId)) return;
      grab = null;
      sceneState.popCarry = null;
      live.classList.remove('pe-carry');
      if (carried && e?.type === 'pointerup' && overSite(e)) change({indoor:!plan.indoor});
      else ctx.wake();
    }
    band.onpointerup = band.onlostpointercapture = band.onpointercancel = release;
    band.onclick = e => { if (!carried || !e.detail) primary(); };
    destination.onclick = () => change({indoor:!plan.indoor});
    // Project the actual corners (including perspective), not a guessed
    // rectangle around the centre or a second ticket in a screen corner.
    const corners = [];
    function bounds(face) {
      let left=Infinity, top=Infinity, right=-Infinity, bottom=-Infinity;
      for (const p of face) {
        left=Math.min(left,p.x);right=Math.max(right,p.x);
        top=Math.min(top,p.y);bottom=Math.max(bottom,p.y);
      }
      return {left,right,top,bottom};
    }
    // A clip-path alone leaves the full layout box in the Tab scroll area.
    // Intersect the tilted face with each crossed edge, keeping its slope.
    function clip(face, axis, edge, side) {
      const result=[];
      let a=face.at(-1);
      for (const b of face) {
        const start=(a[axis]-edge)*side, end=(b[axis]-edge)*side;
        if ((start<0)!==(end<0)) {
          const t=start/(start-end);
          result.push({x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y)});
        }
        if (end>=0) result.push(b);
        a=b;
      }
      return result;
    }
    function inset(box, parent={left:0,top:0,right:innerWidth,bottom:innerHeight}) {
      return `${box.top-parent.top}px ${parent.right-box.right}px ${parent.bottom-box.bottom}px ${box.left-parent.left}px`;
    }
    function pinKeys(node, face, box, split) {
      // Split at the original centre, not halfway across the remaining
      // fragment. Each key gets only its own visible part of the face.
      for (let i=0; i<2; i++) {
        const key=detents[(node===dateWheel?0:2)+i];
        // Disabled buttons swallow clicks, including those on a visible book
        // in front of the key. Let the canvas resolve that ray instead.
        const pass=node===counter && key.disabled ? 'pointer-events:none;' : '';
        if (face===corners) {
          key.hidden=false;
          writeBox(key,pass); // Full face: keep the padded 50% targets.
          continue;
        }
        const part=bounds(clip(face,'x',split,i?1:-1));
        key.hidden=part.right<=part.left || part.bottom<=part.top;
        if (!key.hidden) writeBox(key,`${pass}inset:${inset(part,box)};width:auto;height:auto`,part);
      }
    }
    function surface(node, points, minWidth=0, minHeight=0) {
      let visible=true;
      for (let i=0; i<4; i++) {
        const p=(corners[i] ||= points[i].clone()).copy(points[i]).project(lens);
        if (Math.abs(p.z)>1) visible=false;
        p.x=(p.x+1)*innerWidth/2; p.y=(1-p.y)*innerHeight/2;
      }
      const {left,right,top,bottom}=bounds(corners);
      const dx=Math.max(0,(minWidth-right+left)/2), dy=Math.max(0,(minHeight-bottom+top)/2);
      // Grow the two slips away from their shared tilted edge.
      const offset=node===file?-dy:node===tab?dy:0;
      for (let i=0; i<4; i++) {
        corners[i].x+=i===1||i===2?dx:-dx;
        corners[i].y+=offset+(i>1?dy:-dy);
      }
      let face=corners;
      if (left-dx<0) face=clip(face,'x',0,1);
      if (right+dx>innerWidth) face=clip(face,'x',innerWidth,-1);
      if (top-dy+offset<0) face=clip(face,'y',0,1);
      if (bottom+dy+offset>innerHeight) face=clip(face,'y',innerHeight,-1);
      const box=bounds(face);
      visible &&= right>0 && left<innerWidth && bottom>0 && top<innerHeight && box.right>box.left && box.bottom>box.top;
      if (node===ticket) ticket.classList.toggle('pe-pinned',visible);
      else if (node===file || node===tab) node.classList.toggle('pe-out',!visible);
      else node.hidden=!visible;
      if (!visible) {
        if (node===ticket) writeBox(node,'');
        return;
      }
      if (node===dateWheel || node===counter) pinKeys(node,face,box,(left+right)/2);
      const path=face.map(({x,y})=>`${x-box.left}px ${y-box.top}px`);
      const shape=`polygon(${path.join(',')})`;
      writeBox(node,node===ticket ? `--pe-face:${inset(box)};--pe-shape:${shape}` :
        `inset:${inset(box)};width:auto;height:auto;clip-path:${shape}`,box);
    }
    // Apply the pick when the visit is ready, even if the renderer is gone.
    // Only the focus handoff needs the next projection of the live controls.
    let focusWhenPinned;
    function resume(action) {
      const edit = ctx.controls[action] || {earlier:detents[0],later:detents[1],
        red:awnings[0],green:awnings[1],sound:stacks[0],destination}[action];
      const liveView = document.body.classList.contains('immersive');
      if (edit) {
        edit.click();
        if (liveView && ctx.canResumeFocus()) focusWhenPinned=edit;
      } else if (ctx.canResumeFocus()) {
        // The illustrated view keeps the note inside the drafting table.
        if (action==='tab' && !liveView) {primary();fold.click();}
        else ({ticket,file,tab})[action].click();
      }
    }
    function frame(camera, place) {
      const pins = place.modelPins;
      pinModel(camera,pins);
      if (!pins) return;
      const crossing=camera.position.z<4 && Math.abs(camera.position.x)<1;
      if (camera.position.z>=5 || crossing) surface(ticket,crossing?pins.banner:place.ticketFace,0,44);
      else {ticket.classList.remove('pe-pinned');writeBox(ticket,'');}
      if (camera.position.z>=5 && place.permitBoard) surface(wall,place.permitBoard);
      else wall.hidden=true;
      if (focusWhenPinned) {
        if (ctx.canResumeFocus()) focusWhenPinned.focus({preventScroll:true});
        focusWhenPinned=null;
      }
    }
    ticket.onclick = primary;
    $('.pe-inspect').onclick = wall.onclick = inspect;
    for (const dialog of [desk, board]) {
      dialog.querySelector('[data-close]').onclick = () => dialog.close();
      dialog.onclose = () => ctx.wake();
    }
    for (const site of sites) site.onclick = () => change({indoor:site.dataset.site === 'warehouse'});
    for (const stall of stalls) {
      const color = stall.dataset.color;
      stall.onclick = () => change({[color]: !plan[color]});
    }
    earlier.onclick = () => change({days:plan.days - 7});
    later.onclick = () => change({days:plan.days + 7});
    less.onclick = () => change({crowd:plan.crowd - 25});
    more.onclick = () => change({crowd:plan.crowd + 25});
    plug.onclick = () => change({sound:!plan.sound});
    stacks.forEach(stack => stack.onclick = plug.onclick);
    detents.forEach((button,i) => button.onclick = [earlier,later,less,more][i].onclick);
    file.onclick = inspect;
    // Lift the note and its board link out of the projected drawer. They
    // stay in hand even when the visitor walks away from the table.
    tab.onclick = () => {
      const origin = tab.getBoundingClientRect();
      writeBox(file,'');file.classList.remove('pe-out');
      held.firstElementChild.append(file,note); fold.click();
      if (ctx.motion() && origin.width) {
        const paper = note.getBoundingClientRect();
        const x = origin.x+origin.width/2-paper.x-paper.width/2;
        const y = origin.y+origin.height/2-paper.y-paper.height/2;
        held.firstElementChild.animate([{transform:`translate(${x}px,${y}px) scale(.52,.22)`},
          {transform:'translate(0,0) scale(1,1)'}],{duration:320,easing:'ease-out'});
      }
    };
    function escape() {
      if (held.hidden || document.body.classList.contains('quiet')) return false;
      finish(false);
      return true;
    }

    let drag, dragged;
    // A fast throw can otherwise start a browser fling and swallow the next
    // tap on the folded note. Intercept only an active single-touch drag.
    stage.addEventListener('touchmove', e => {
      if (drag && dragged && e.touches.length === 1 && e.cancelable) e.preventDefault();
    }, {passive:false});
    stage.onpointerdown = e => {
      if (!e.isPrimary || e.button || drag) return;
      slide?.cancel();
      dragged = false;
      drag = {id:e.pointerId, x:e.clientX, y:e.clientY};
      stage.setPointerCapture(e.pointerId);
    };
    stage.onpointermove = e => {
      if (drag?.id !== e.pointerId) return;
      const x = e.clientX - drag.x, y = e.clientY - drag.y;
      if (!dragged && Math.hypot(x,y) < 5) return;
      dragged = true;
      // Translate in desk space before the lifted piece's own tilt and scale.
      stage.style.translate = `${x}px ${y}px`;
      stage.classList.add('pe-lift');
    };
    function drop(e) {
      if (!drag || (e && drag.id !== e.pointerId)) return;
      drag = null;
      stage.classList.remove('pe-lift');
      stage.style.translate = '';
      if (!dragged || e?.type !== 'pointerup') return;
      const {left, width, top, bottom} = model.getBoundingClientRect();
      const pos = (e.clientX - left) / width;
      if (pos >= 0 && pos <= 1 && e.clientY >= top && e.clientY <= bottom && Math.abs(pos - .5) > .06) {
        change({indoor:pos > .5},true);
      }
    }
    stage.onpointerup = stage.onlostpointercapture = stage.onpointercancel = drop;
    stage.onclick = e => { if (!dragged || !e.detail) change({indoor: !plan.indoor}); };
    desk.onclose = () => {
      drop();
      if (!desk.open && unfolded) finish(false);
      ctx.wake();
    };
    function syncCalendar() {
      const now = new Date();
      // Schedule the next local midnight, not 24 hours from this one.
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate()+1);
      clearTimeout(midnight);
      midnight = setTimeout(syncCalendar, tomorrow - now);
      date = calendarFor(now);
      if (sceneState?.popengine.today !== date(0,true)) render();
    }
    syncCalendar();
    document.addEventListener('visibilitychange',syncCalendar);
    window.addEventListener('pageshow',syncCalendar);
    window.addEventListener('focus',syncCalendar);
    function keepsake() {
      return changed ? `${venue(plan)} · ${date(plan.days)} · ${plan.crowd} people · ${vendors(plan)} · ${plan.sound?'amplified':'acoustic'}` : '';
    }
    return {primary, resume, frame, keepsake, escape, state:() => sceneState, dispose() {
      clearTimeout(midnight);
      document.removeEventListener('visibilitychange',syncCalendar);
      window.removeEventListener('pageshow',syncCalendar);
      window.removeEventListener('focus',syncCalendar);
      release();
      studio.removeEventListener('touchend',endPick);
      for (const dialog of [board, desk]) {
        dialog.onclose = null;
        if (dialog.open) dialog.close();
      }
    }};
  };
})();
