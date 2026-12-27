// The shelf and the individual keepsakes share the same reader. The caller owns
// the dialog, travel and focus after dismissal. All examples stay in this book.
(() => {
  'use strict';

  const volumes = {
    planet: {
      title: 'Doodle-Do', subject: 'Pixel animation', visit: 'Visit the garden',
      emblem: 'M6 26l7-2L32 5l-4-4-19 19-3 6Zm5-8 5 5M6 30h23M4 6h5v5H4zM23 17h5v5h-5z',
      intro: 'Draw a sprite one frame at a time and watch the loop change while you work. Doodle-Do runs in the browser.',
      origin: 'It started with a virtual pet',
      story: 'I was making a calorie tracker with a virtual pet and wanted to fix the way it walked. I built Doodle-Do so you could change one frame and see the difference in the whole walk. Try it with the editor’s mascot, the chicken.',
      chapter: 'Moving the preview',
      note: 'I put the preview in the sidebar with the colors and layers. But I spent most of my time looking down at the frames. I made the preview smaller so I could fit it right next to them.'
    },
    soilsense: {
      title: 'SoilSense', subject: 'Crop planning', visit: 'Visit the satellite',
      emblem: 'M16 30V13C8 13 5 9 4 3c7 0 12 3 12 10Zm0 7Q16 7 29 7q0 12-13 13ZM4 29q12-12 24 0M2 24q3-4 7-5m14 0q4 1 7 5',
      intro: 'What should a Kansas field grow next? SoilSense helps growers compare crop rotations against water limits, field history and priorities such as soil health.',
      origin: 'Research behind the plan',
      story: 'My team built SoilSense for NASA Space Apps. I connected the AI features to Cloudflare AI Gateway and worked on how we bring research papers into the app for review.',
      chapter: 'From paper to citation',
      note: 'Sometimes a passage comes out garbled when we pull text from a PDF. A reviewer can leave that passage out and keep the rest of the paper. I checked where the citations led. I didn’t check whether every passage supported the answer.'
    },
    popengine: {
      title: 'PopEngine', subject: 'Event permits', visit: 'Visit the planning studio',
      emblem: 'M1 29h30M4 29V14h7v15m0-19h3V6h6v4h3v19m-6-23V1m-6 9v4m12 2h5v13m-13-15h4m-4 4h4m-4 4h4m-12-3h1m-1 4h1',
      intro: 'A single New York City event can involve several agencies. PopEngine helps organizers check which permits apply and when they need to file.',
      origin: 'From listings to permits',
      story: 'For my Pursuit project, I wanted to build a directory of pop-ups. Then I found sites that already did that. What I wanted to know next was how an organizer figures out if they still have time to get the permits.',
      chapter: 'When “I don’t know” meant “No”',
      note: 'When I left a question blank, a permit could disappear from the list. I added a third answer so organizers could see what they still needed to check.'
    },
    renshuu: {
      title: 'renshuu', subject: 'Japanese conversation', visit: 'Visit the shopping street',
      emblem: 'M16 0v5M9 5h14v3H9zm0 18h14v3H9zM9 8c-8 2-8 13 0 15m14-15c8 2 8 13 0 15M5 12h22M4 16h24M5 20h22M16 26v6m-3-4v3m6-3v3',
      intro: 'Knowing the word for a croquette is one thing. Ordering one is another. The renshuu tutor lets learners speak or type their own replies and review corrections later.',
      origin: 'Everyday Japanese',
      story: 'I learned a lot of words on Duolingo, but the phrases felt too formal for the conversations I wanted to have in Japan. I wanted to practice ordering food, asking for directions and making small talk.',
      chapter: 'From an order to a review',
      note: 'The shopping street uses prepared lines. The tutor accepts open-ended replies. Its review schedule depends on recall history and how difficult a learner found each card.'
    },
    betwixt: {
      title: 'Betwixt and Between', subject: 'Story planning', visit: 'Visit Wellspring',
      emblem: 'M3 6q7-3 13 2 6-5 13-2v20q-7-3-13 2-6-5-13-2ZM16 8v20M7 12l5 1m-5 4 5 1m8-5 5-1m-5 6 5-1',
      intro: 'Writers can connect characters, places and events, then play through scenes on the Timeline to see who’s there and what’s happening.',
      origin: 'Planning a game',
      story: 'I needed a place to keep track of the stories in a game I was planning. Where do they cross? What changes if the player takes another route? In Wellspring, you can compare two versions of the same town.',
      chapter: 'One character, two windows',
      note: 'Characters and the Wiki can both edit Nell. In a local test, leaving a field updated both views. A queue kept submitted saves in order, but it couldn’t protect words still being typed.'
    }
  };
  const ids = Object.keys(volumes);
  const numerals = ['I', 'II', 'III', 'IV', 'V'];
  const emblem = id => `<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"><path d="${volumes[id].emblem}"/></svg>`;
  // The attic sets a base URL; the standalone Wellspring page does not.
  const worlds = document.currentScript?.src ? new URL('../', document.currentScript.src) : new URL('.',document.baseURI);
  const asset = path => new URL('.',document.baseURI).href === worlds.href ? path : new URL(path,worlds).href;
  const poster = id => asset(`assets/${id === 'planet' ? 'garden' : id}.webp`);

  function printLink(container, label, url) {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = label + ' ↗';
    container.append(link);
  }

  function showClip(root, opener, project, seconds = 0) {
    const player = document.createElement('video');
    const src = asset(project.demo);
    player.controls = player.playsInline = true;
    player.setAttribute('aria-label', project.clip || project.name);
    // The two screenshot walkthroughs have four chapters. A bookmarked
    // screenshot is a paused frame of that real file, loaded on request only.
    if (seconds) {
      player.onloadedmetadata = () => { player.currentTime = seconds; };
      if (location.protocol === 'file:') player.src = src;
      else {
        // The static preview server doesn't support range requests. Buffer
        // these short, local files so the browser can seek to a specific page.
        fetch(src).then(response => response.blob()).then(blob => {
          if (!player.isConnected) return;
          const url = URL.createObjectURL(blob);
          player.onloadeddata = player.onerror = () => URL.revokeObjectURL(url);
          player.src = url;
        }).catch(() => { player.src = src; });
      }
    } else player.src = src;
    const surface = inspect(root, opener, player, project.clip || project.name);
    printLink(surface, 'Open video', src);
  }

  function screenPrint(root, parent, id, seconds, label) {
    const project = projectFor(id);
    if (project.demo !== `assets/night/${id}.webm`) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.onclick = () => showClip(root, button, project, seconds);
    parent.append(button);
  }

  function printResources(root, id) {
    const project = projectFor(id);
    const links = root.querySelector('.nv-links');
    const repo = id === 'betwixt' ? 'betwixt-and-between' : project.repo;
    if (project.live) printLink(links, id === 'planet' ? 'Open editor' : 'Open app', project.live);
    if (repo) printLink(links, 'GitHub', `https://github.com/jzeng151/${repo}`);
    if (id === 'soilsense') {
      const credit = document.createElement('div');
      credit.className = 'nv-credit';
      credit.innerHTML = 'Earth maps adapted from <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noopener">Solar System Scope</a> via Three.js · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>';
      links.after(credit);
    }
    if (!project.demo) return;
    const watch = document.createElement('button');
    watch.type = 'button';
    watch.textContent = id === 'planet' ? 'Watch recording' : 'Watch walkthrough';
    watch.onclick = () => showClip(root, watch, project);
    links.append(watch);
  }

  function scrollBox(host) {
    return getComputedStyle(host).overflowY === 'visible' ? host.closest('dialog') || host : host;
  }

  // Inspect a print or clip in the existing dialog, not a second modal.
  function inspect(root, opener, media, caption) {
    const binding = root.querySelector('.nv-binding');
    const rail = root.querySelector('.nv-rail');
    const host = scrollBox(root.parentElement);
    const scroll = host.scrollTop;
    const surface = document.createElement('div');
    surface.className = 'nv-viewer';
    surface.innerHTML = '<button type="button">← Back to book</button><h3></h3>';
    surface.querySelector('h3').textContent = caption;
    surface.append(media);
    root.append(surface);
    binding.hidden = rail.hidden = true;
    const back = surface.querySelector('button');
    back.onclick = () => {
      if (media.tagName === 'VIDEO') media.pause();
      surface.remove();
      binding.hidden = rail.hidden = false;
      host.scrollTop = scroll;
      opener.focus({preventScroll: true});
    };
    host.scrollTop = 0;
    back.focus({preventScroll: true});
    return surface;
  }

  function choices(parent, labels, select, initial = 0) {
    const buttons = labels.map(label => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      parent.append(button);
      return button;
    });
    function activate(index) {
      buttons.forEach((other, i) => other.setAttribute('aria-pressed', i === index));
      select(index);
    }
    buttons.forEach((button, i) => { button.onclick = () => activate(i); });
    if (initial !== null) activate(initial);
    return buttons;
  }

  async function chicken({evidence, notes, example}) {
    // Read the editor's native sample. Never mount its controls or touch the
    // live garden drawing. Each print has its own canvas, even when recolored.
    if (!window.createRemix) {
      try {
        if (window.loadScript) await window.loadScript('remix.js');
        else await new Promise((resolve,reject)=>{
          // Wellspring runs in its own document, without the observatory loader.
          const script=document.createElement('script');
          script.src=asset('remix.js');
          script.onload=resolve;
          script.onerror=reject;
          document.head.append(script);
        });
      } catch { return; } // The recording and story still work without the sample.
    }
    if (!evidence.isConnected || !window.createRemix) return;
    const leaf = notes.parentElement;
    example.append(leaf.querySelector('h3'), leaf.querySelector('p'));
    example.insertAdjacentHTML('beforeend', `<details class="nv-pocket"><summary>Project details</summary>
      <div><strong>Doodle-Do · Jason Zeng</strong><p>Browser pixel editor · indexed color</p>
      <p>Save a .doodledo project or export a sprite sheet, GIF or individual frames.</p></div></details>`);
    const {frames, palette} = window.createRemix().drawing;
    function draw(canvas, frame, mint) {
      canvas.width = canvas.height = 16;
      const ctx = canvas.getContext('2d');
      frames[frame].forEach((ink, i) => {
        if (!ink) return;
        ctx.fillStyle = ink === 3 && mint ? '#76dec7' : palette[ink - 1];
        ctx.fillRect(i % 16, Math.floor(i / 16), 1, 1);
      });
    }
    evidence.innerHTML = `<div class="nv-slip"><strong>One walk, four drawings</strong>
      <div class="nv-pair"><span>Before<canvas></canvas></span><span>After a palette swap<canvas></canvas></span></div>
      <div class="nv-strip"></div></div>`;
    const [before, after] = evidence.querySelectorAll('canvas');
    const picks = choices(evidence.querySelector('.nv-strip'), frames.map((_, i) => `Frame ${i + 1}`), i => {
      draw(before, i, false);
      draw(after, i, true);
    });
    picks.forEach((button, i) => {
      const thumb = document.createElement('canvas');
      draw(thumb, i, false);
      button.prepend(thumb);
    });
    notes.innerHTML = `<h3>Editor layout study</h3>
      <div class="nv-sketch" aria-hidden="true"><canvas></canvas><div></div><canvas></canvas></div>
      <div class="nv-choices"></div><p class="nv-caption" role="status"></p>`;
    const sketch = notes.querySelector('.nv-sketch');
    const [main, loop] = sketch.querySelectorAll('canvas');
    draw(main, 0, false);
    draw(loop, 1, false);
    frames.forEach((_, i) => {
      const copy = document.createElement('canvas');
      draw(copy, i, false);
      sketch.querySelector('div').append(copy);
    });
    choices(notes.querySelector('.nv-choices'), ['In the sidebar', 'Beside the frames'], i => {
      sketch.classList.toggle('nv-inline', !!i);
      notes.querySelector('.nv-caption').textContent = i ? 'After · The loop shares a row with the four drawings.' : 'Before · A larger loop sits above the palette.';
    });
  }

  function research({root, evidence, notes, example}) {
    evidence.innerHTML = `<div class="nv-slip"><strong>Field planner · Water allowance</strong>
      <p>The planner distinguishes how much water a grower can use from how much they actually pumped.</p></div>`;
    screenPrint(root, evidence.firstElementChild, 'soilsense', 14, 'Inspect the planner screenshot');
    const stages = ['Upload', 'Extract', 'Review', 'Search', 'Cite'];
    const captions = [
      'A research paper enters the collection. Uploading it alone doesn’t make it searchable.',
      'The document is split into passages. This one describes a limit in the experiment, not a recommendation for other fields.',
      'Decide whether to include this passage in the sample collection. The rest of the paper stays available.',
      'A search for the irrigation limit can return the approved passage.',
      'Open the cited paper to check the passage in its original context.'
    ];
    notes.innerHTML = '<div class="nv-path nv-choices" role="group" aria-label="Research stages"></div>';
    example.innerHTML = `<div class="nv-folio">Local example · Kansas, 2021</div>
      <div role="status" class="nv-report"><h3></h3><p></p>
        <div class="nv-slip"><p>“All rotations are limited to <mark>10 inches</mark> of irrigation water annually.”</p>
          <span class="nv-caption">Experimental Procedures</span></div></div>
      <div class="nv-choices"></div><div class="nv-caption"></div>`;
    const report = example.querySelector('.nv-report');
    const decide = example.querySelector('.nv-choices');
    const citation = example.lastElementChild;
    printLink(citation, 'Schlegel & Bond (2021)', 'https://doi.org/10.4148/2378-5977.8107');
    let approved = true;
    choices(decide, ['Approve passage', 'Exclude passage'], i => {
      approved = i === 0;
      report.querySelector('.nv-slip').classList.toggle('nv-excluded', !approved);
    });
    choices(notes.firstElementChild, stages, i => {
      const excluded = !approved && i > 2;
      report.querySelector('h3').textContent = stages[i];
      report.querySelector('p').textContent = excluded ? (i === 3 ? 'This passage is not searchable. The reviewer excluded it.' : 'No citation for this passage. It didn’t appear in the search.') : captions[i];
      report.querySelector('.nv-slip').hidden = excluded || !i;
      citation.hidden = excluded || i !== 4;
      decide.hidden = i !== 2;
    }, 2);
  }

  function permits({root, evidence, notes, example}) {
    evidence.innerHTML = `<div class="nv-slip"><strong>Bushwick · Sample assessment</strong>
      <p>35 days until the show. A large street event needs 45 days to file in this example. A warehouse drops that filing but adds an assembly review.</p></div>`;
    screenPrint(root, evidence.firstElementChild, 'popengine', 10, 'Inspect the assessment');
    screenPrint(root, notes, 'popengine', 14, 'Inspect the product checklist');
    notes.insertAdjacentHTML('beforeend', `<details class="nv-fold"><summary>How the rule runs</summary>
      <p><a href="https://github.com/jzeng151/pop-engine/blob/main/rules/nyc-rules.v2.13.json" target="_blank" rel="noopener">NYPD-SOUND-001 ↗</a></p>
      <p>Git tracks changes to the rules file. At startup, the API loads it into memory and copies it to Postgres. Each check uses the loaded rules instead of fetching them again.</p>
      <p>The same event details, date and rule version give the same result. I checked the rules against the agencies’ own websites.</p></details>`);
    example.innerHTML = `<div class="nv-folio">Demo · One permit only</div>
      <h3>Sound Device Permit</h3><p>Can someone on the public street hear the amplified music inside the warehouse?</p>
      <div class="nv-choices"></div><div class="nv-report" role="status">
        <div class="nv-slip">Before · Reconstruction<strong></strong></div>
        <div class="nv-slip">With a third outcome<strong></strong></div>
      </div><p class="nv-caption">Illustrative checklists, not legal advice.</p>`;
    const [before, after] = example.querySelectorAll('strong');
    choices(example.querySelector('.nv-choices'), ['Yes', 'I don’t know', 'No'], i => {
      before.textContent = i === 0 ? 'Required' : 'Not required';
      after.textContent = i === 1 ? 'May be required' : before.textContent;
    }, 1);
  }

  function receipts({evidence, notes, example}) {
    evidence.innerHTML = `<div class="nv-slip nv-receipt"><strong>Shopping street · Sample order</strong>
      <span lang="ja">コロッケを一つください。</span><p>One croquette, please.</p>
      <p class="nv-caption">On the next spread, try recalling the whole order.</p></div>`;
    notes.innerHTML = `<div class="nv-choices" role="group" aria-label="Shop receipts"></div>
      <details class="nv-fold"><summary>Listening to the tutor</summary>
      <p>Some words sounded rushed to me, and a few syllables sounded off. I asked my AI agent to look into other voices. I haven’t tested those yet.</p></details>`;
    example.innerHTML = `<div class="nv-folio">Prepared review · Demo</div>
      <div class="nv-slip nv-receipt"><strong></strong><h3></h3>
        <label><input type="checkbox" checked> I know the word for this item</label>
        <p class="nv-hint"></p><button type="button">Reveal phrase</button>
        <div class="nv-report" hidden><span lang="ja"></span>
          <div class="nv-choices" role="group" aria-label="How was your recall?"></div>
          <p role="status"></p></div>
      </div><p class="nv-caption">These ratings illustrate spacing. They don’t schedule a real review.</p>`;
    const sample = example.querySelector('.nv-report');
    const hint = example.querySelector('.nv-hint');
    const familiar = example.querySelector('input');
    const flip = example.querySelector('button');
    const feedback = sample.querySelector('p');
    const ratings = choices(sample.querySelector('.nv-choices'), ['Again', 'Good'], i => {
      feedback.textContent = i ? 'Leave a longer gap before the next review.' : 'Bring this phrase back sooner.';
    }, null);
    function reset() {
      sample.hidden = true;
      hint.hidden = familiar.checked;
      feedback.textContent = '';
      flip.textContent = 'Reveal phrase';
      ratings.forEach(button => button.setAttribute('aria-pressed', 'false'));
    }
    familiar.onchange = reset;
    flip.onclick = () => {
      if (!sample.hidden) return reset();
      flip.textContent = 'Try again';
      sample.hidden = false;
    };
    choices(notes.firstElementChild, ['Croquette', 'Mandarins'], i => {
      example.querySelector('strong').textContent = i ? 'Covered arcade · Fruit stand' : 'Seaside street · Croquette stall';
      example.querySelector('h3').textContent = i ? 'Two mandarins, please.' : 'One croquette, please.';
      hint.innerHTML = i ? '<span lang="ja">みかん</span> · mandarin' : '<span lang="ja">コロッケ</span> · croquette';
      sample.querySelector('span').textContent = i ? 'みかんを二つください。' : 'コロッケを一つください。';
      familiar.checked = true;
      reset();
    });
  }

  function writing({root, evidence, notes, example, outcome}) {
    evidence.innerHTML = `<div class="nv-choices" role="group" aria-label="Sample drafts"></div>
      <figure class="nv-draft">
        <button type="button" class="nv-timeline" aria-label="Enlarge Timeline"><img alt="">Enlarge Timeline</button>
        <figcaption class="nv-caption">sample draft</figcaption>
      </figure>`;
    const print = evidence.querySelector('.nv-timeline');
    const timeline = print.querySelector('img');
    choices(evidence.firstElementChild, ['Truce', 'War'], i => {
      timeline.src = asset(`assets/night/wellspring-${i ? 'war' : 'truce'}.webp`);
      timeline.alt = `${i ? 'War' : 'Truce'} · Timeline of a sample draft`;
    }, outcome === 'war' ? 1 : 0);
    print.onclick = () => inspect(root, print, timeline.cloneNode(), timeline.alt);

    const editor = (name, title) => `<div class="nv-slip"><strong>Nell · ${title}</strong>
      <label>Motivation<textarea aria-label="${name} motivation" rows="3" maxlength="500">Find Moss</textarea></label>
      <button type="button">Save ${name === 'Wiki' ? name : 'character'}</button></div>`;
    notes.innerHTML = editor('Character', 'Character sheet');
    example.innerHTML = `<div class="nv-folio">Proposed redesign · Local demo</div>
      <h3>Review before saving</h3><p>Try a different motivation on each page. Save either one to compare the drafts.</p>
      ${editor('Wiki', 'Wiki entry')}<p role="status" class="nv-caption"></p>
      <details class="nv-fold"><summary>What I’d revisit</summary>
        <p>In a test, “Bring Moss home” finished saving while “Stay with Moss” was still being typed. The first save replaced the unsent draft.</p>
        <p>I thought about showing a warning and letting the writer copy the text back. I’d rather pause the save so they can compare both drafts. Try that version here.</p>
      </details>`;
    const drafts = [notes, example].map(parent => parent.querySelector('textarea'));
    const status = example.querySelector('[role=status]');
    const recordSubmission = saveOrder(notes);
    let saved = drafts[0].value;
    function commit(value) {
      saved = value;
      recordSubmission(value);
      for (const draft of drafts) draft.value = value;
      status.textContent = 'Saved to both pages of this demo.';
    }
    drafts.forEach((draft, i) => {
      draft.oninput = () => { status.textContent = drafts.some(d => d.value !== saved) ? 'Unsaved draft' : ''; };
      const save = draft.closest('.nv-slip').querySelector('button');
      save.onclick = () => {
        if (draft.value === saved) {
          status.textContent = 'No changes to this page.';
          return;
        }
        const other = drafts[1 - i].value;
        if (other === saved || other === draft.value) commit(draft.value);
        else compare(root, save, drafts, draft.value, commit);
      };
    });
  }

  function saveOrder(notes) {
    const submissions = [];
    notes.insertAdjacentHTML('beforeend', `<details class="nv-fold"><summary>Two submitted saves</summary>
      <p>Local replay · Both pages show the latest edit. If the first save is slow, which version reaches storage last?</p>
      <p class="nv-caption"></p><label><input type="checkbox" checked> Slow first save</label>
      <div class="nv-choices"></div><div role="status"></div></details>`);
    const fold = notes.querySelector('details');
    const delay = fold.querySelector('input');
    let queued = true;
    function replay() {
      const useSample = submissions.length < 2;
      const [first, second] = useSample ? ['Bring Moss home', 'Stay with Moss'] : submissions;
      const reversed = !queued && delay.checked;
      fold.querySelector('.nv-caption').textContent = `${useSample ? 'Example' : 'Last two demo saves'}: ${first} → ${second}`;
      fold.querySelector('[role=status]').textContent = `Pages: ${second}\nStorage: ${reversed ? first : second}\n` +
        (reversed ? 'The earlier change arrived last.' : queued ? 'The queue sent the second change after the first finished.' : 'Both changes arrived in order.');
    }
    delay.onchange = replay;
    choices(fold.querySelector('.nv-choices'), ['Queue on', 'Queue off'], i => {
      queued = i === 0;
      replay();
    });
    return value => {
      submissions.push(value);
      if (submissions.length > 2) submissions.shift();
      replay();
    };
  }

  function compare(root, opener, drafts, current, commit) {
    const review = document.createElement('div');
    review.className = 'nv-comparison';
    review.innerHTML = `<div class="nv-sources"></div><label>Final wording<textarea rows="4"></textarea></label>
      <button type="button">Save final wording</button>`;
    const final = review.querySelector('textarea');
    final.value = current;
    drafts.forEach((draft, index) => {
      const source = document.createElement('div');
      source.innerHTML = `<p></p><button type="button">Use ${index ? 'Wiki' : 'character'} draft</button>`;
      source.querySelector('p').textContent = draft.value;
      source.querySelector('button').onclick = () => { final.value = draft.value; };
      review.firstElementChild.append(source);
    });
    const surface = inspect(root, opener, review, 'Two different motivations');
    const cancel = surface.querySelector('button');
    cancel.textContent = 'Keep both drafts';
    review.lastElementChild.onclick = () => {
      commit(final.value);
      cancel.click();
    };
  }

  const demonstrations = {planet: chicken, soilsense: research, popengine: permits, renshuu: receipts, betwixt: writing};
  const turnArrow = `<svg aria-hidden="true" viewBox="0 0 36 30" fill="none" stroke="currentColor"
    stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 23C7 12 17 9 30 12M22 4l9 8-10 7"/>
  </svg>`;

  const still = root => !root.animate || document.body.matches('.still,.paused') ||
    matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Carry the same cloth board through both stages, meeting at one closed pose.
  async function moveBook(root, id, render, returning = false) {
    if (root.matches('.nv-moving,.nv-turning')) return;
    if (still(root)) return render();
    const dialog = root.closest('dialog');
    const view = (dialog || root).getBoundingClientRect();
    const wide = root.clientWidth > 740;
    const width = Math.min(view.width * (wide ? .39 : .84), view.height * .69);
    const height = Math.min(view.height * .81, width * 1.52);
    const board = document.createElement('div');
    board.className = 'nv-board';
    board.dataset.volume = id;
    board.setAttribute('aria-hidden', 'true');
    board.innerHTML = `${emblem(id)}<strong>${volumes[id].title}</strong>`;
    board.style.width = `${width}px`;
    board.style.height = `${height}px`;
    function placeBoard() {
      root.append(board);
      const bounds = root.getBoundingClientRect();
      board.style.left = `${view.left + (view.width - width) / 2 - bounds.left}px`;
      board.style.top = `${view.top + (view.height - height) / 2 - bounds.top}px`;
      return board.getBoundingClientRect();
    }
    const play = (node, frames, duration) => node.animate(frames, {
      duration, direction: returning ? 'reverse' : 'normal', fill: 'both', easing: 'ease-in-out'
    });
    async function stage(node, animations) {
      const back = root.querySelector('.nv-shelf');
      if (back) back.disabled = true;
      root.focus({preventScroll: true});
      node.inert = true;
      await Promise.allSettled(animations.map(animation => animation.finished));
      animations.forEach(animation => animation.cancel());
      node.inert = false;
      if (back) back.disabled = false;
    }
    function lift() {
      const shelf = root.querySelector('.nv-case');
      const spine = shelf.querySelector(`[data-volume="${id}"]`);
      // Freeze any in-flight hover offset before the shelf loses focus.
      const offset = getComputedStyle(spine).translate;
      spine.style.transition = 'none';
      spine.style.translate = offset;
      const box = spine.getBoundingClientRect();
      const cover = placeBoard();
      // Project perpendicular faces about their common edge. On a narrow
      // shelf the books lie flat, so the board rises from the top edge.
      const edge = wide ? [box.right, box.top + box.height / 2] : [box.left + box.width / 2, box.top];
      const joint = wide ? [cover.left, cover.top + height / 2] : [cover.left + width / 2, cover.bottom];
      const side = [], face = [];
      for (let i = 0; i <= 40; i++) {
        const t = i / 40;
        const angle = Math.max(0, (t - .18) / .82) * Math.PI / 2;
        const reveal = Math.sin(angle), depth = Math.cos(angle);
        const rise = Math.sin(Math.PI * t);
        const x = (joint[0] - edge[0]) * t + (wide ? box.width * rise * .32 : 0);
        const y = (joint[1] - edge[1]) * t - rise * (wide ? 30 : box.height * .38);
        const length = wide ? box.height + (height - box.height) * t : box.width + (width - box.width) * t;
        const spineScale = wide ? [depth, length / box.height] : [length / box.width, depth];
        const coverScale = wide ? [reveal, length / height] : [length / width, reveal];
        side.push({transform:`translate(${x}px,${y}px) scale(${spineScale})`});
        face.push({transform:`translate(${edge[0] + x - joint[0]}px,${edge[1] + y - joint[1]}px) scale(${coverScale})`});
      }
      const surroundings = shelf.querySelectorAll(`.nv-timber,.nv-cover:not([data-volume="${id}"])`);
      spine.style.zIndex = '2';
      spine.style.transformOrigin = wide ? 'right' : 'top';
      board.style.transformOrigin = wide ? 'left' : 'bottom';
      return stage(shelf, [
        play(spine, side, 960), play(board, face, 960),
        ...Array.from(surroundings, node => play(node, [{opacity: 1}, {opacity: 1, offset: .25}, {opacity: 0}], 960))
      ]).finally(() => {
        for (const name of ['z-index','translate','transition','transform-origin']) spine.style.removeProperty(name);
      });
    }
    async function unfold() {
      const binding = root.querySelector('.nv-binding');
      const cover = placeBoard();
      const box = binding.getBoundingClientRect();
      const pageWidth = box.width / (wide ? 2 : 1);
      const x = box.right - pageWidth - cover.left, y = box.top - cover.top;
      // A stacked spread can be several screens tall. Keep the closed book
      // sized to the visible paper even when a demo loads during the turn.
      const paperHeight = wide ? box.height : Math.min(box.height, view.height);
      const sx = pageWidth / width, sy = paperHeight / height;
      // Put the title face on the same hinge as the paper while the book scales.
      binding.append(board);
      board.style.left = wide ? '50%' : '0';
      board.style.top = `${(paperHeight - height) / 2}px`;
      board.style.transformOrigin = 'left center';
      binding.style.transformOrigin = wide ? 'center top' : 'left top';
      const spread = binding.querySelector('.nv-spread:not([hidden])');
      const duration = 1080;
      const hinge = angle => `perspective(6000px) rotateY(${angle}deg)`;
      const closed = `translate(${-x}px,${-y}px) scale(${1/sx},${1/sy})`;
      const flat = 'translate(0px,0px) scale(1,1)';
      const edge = `inset(-100% -100% calc(100% - ${paperHeight}px) -100%)`;
      // Don't unroll a long phone spread below the cover before it opens.
      const layout = wide ? [{transform:closed}, {transform:flat}] : [
        {transform:closed, clipPath:edge},
        {transform:flat, clipPath:edge, offset:.5},
        {transform:flat, clipPath:'inset(-100% -100% -10% -100%)'}
      ];
      const animations = [
        play(binding, layout, duration),
        play(board, [0, -180].map(angle => ({
          transform:`${hinge(angle)} scale(${sx},${sy})`
        })), duration)
      ];
      if (wide) {
        // The rear board stays under the right page while the front lining
        // and first leaf swing together, including on the way back to the shelf.
        const opening = [180, 0].map(angle => ({transform:hinge(angle)}));
        animations.push(play(spread.querySelector('.nv-cover-half'), opening, duration));
        animations.push(play(spread.querySelector('.nv-leaf'), opening, duration));
        animations.push(play(spread.querySelector('.nv-corner'),
          [{opacity:0}, {opacity:0,offset:.8}, {opacity:1}], duration));
      }
      await stage(binding, animations);
      binding.style.removeProperty('transform-origin');
    }
    root.classList.add('nv-moving');
    try {
      await (returning ? unfold() : lift());
      if (!root.isConnected || (dialog && !dialog.open)) return;
      render();
      await (returning ? lift() : unfold());
    } finally {
      board.remove();
      root.classList.remove('nv-moving');
      root.querySelector(returning ? `[data-volume="${id}"]` : 'h2')?.focus({preventScroll: true});
    }
  }

  function open(host, options, initial) {
    // Standalone Wellspring opens its own book. The attic can preselect any spine.
    const {visit, close, outcome, keepsake, currentWorld = initial} = options;
    const root = document.createElement('section');
    root.className = 'nv-books';
    root.tabIndex = -1;
    host.replaceChildren(root);
    const scroller = scrollBox(host);
    const find = selector => root.querySelector(selector);
    const dismiss = '<button type="button" class="nv-dismiss">Close <span aria-hidden="true">×</span></button>';
    function show(markup, focus) {
      root.innerHTML = markup;
      find('.nv-dismiss').onclick = () => close();
      scroller.scrollTop = 0;
      find(focus).focus({preventScroll: true});
    }
    function shelf(returnTo) {
      root.removeAttribute('data-volume');
      show(`<div class="nv-rail">${dismiss}</div>
        <div class="nv-case">
          <div class="nv-stack">${ids.map((id, index) => `
            <button type="button" class="nv-cover" data-volume="${id}">
              <span class="nv-number" aria-hidden="true" data-numeral="${numerals[index]}"></span>
              <span class="nv-medallion"><img alt="" src="${asset(`assets/spines/${id}.webp`)}"></span>
              <span class="nv-name">${volumes[id].title} <small>${volumes[id].subject}</small></span>${emblem(id)}
            </button>`).join('')}
          </div>
          <div class="nv-timber"></div>
        </div>`, returnTo ? `[data-volume="${returnTo}"]` : '.nv-cover');
      for (const cover of root.querySelectorAll('.nv-cover')) {
        const id = cover.dataset.volume;
        cover.onclick = () => moveBook(root, id, () => read(id, true));
      }
      if (returnTo) find(`[data-volume="${returnTo}"]`).scrollIntoView({block: 'nearest'});
    }
    function read(id, fromShelf = false) {
      const book = volumes[id];
      const boards = '<span class="nv-cover-half" aria-hidden="true"></span>'.repeat(2);
      root.dataset.volume = id;
      show(`<div class="nv-rail">
          <button type="button" class="nv-shelf" aria-label="Back to shelf"><span aria-hidden="true">←</span><b>Back to</b> shelf</button>
          ${dismiss}
        </div>
        <article class="nv-binding">
          <div class="nv-spread">
            <div class="nv-leaf">
              <div class="nv-folio">${emblem(id)} ${book.subject}</div>
              <h2 tabindex="-1">${book.title}</h2><p>${book.intro}</p>
              <button type="button" class="nv-portal"><span><img alt=""></span><b>${book.visit}</b></button>
              <div class="nv-links"></div>
            </div>
            <div class="nv-leaf">
              <h3>${book.origin}</h3><p>${book.story}</p>
              <div class="nv-evidence"></div>
            </div>
            <button type="button" class="nv-corner nv-next" aria-label="Next spread">${turnArrow}</button>
            ${boards}
          </div>
          <div class="nv-spread" hidden>
            <div class="nv-leaf"><div class="nv-folio">${emblem(id)} ${book.title}</div>
              <h3 tabindex="-1">${book.chapter}</h3><p>${book.note}</p>
              <div class="nv-notes"></div>
            </div>
            <div class="nv-leaf nv-example"></div>
            <button type="button" class="nv-corner nv-previous" aria-label="Previous spread">${turnArrow}</button>
            ${boards}
          </div>
        </article>`, 'h2');
      printResources(root, id);
      if (id === currentWorld && keepsake) {
        const note = document.createElement('p');
        note.className = 'nv-memento';
        note.textContent = keepsake;
        find('.nv-portal').before(note);
      }
      demonstrations[id]?.({root, outcome, evidence: find('.nv-evidence'), notes: find('.nv-notes'), example: find('.nv-example')});
      const putAway = () => moveBook(root, id, () => shelf(id), true);
      let returnAfterTurn = false;
      find('.nv-shelf').onclick = () => {
        if (root.matches('.nv-turning')) returnAfterTurn = true;
        else putAway();
      };
      // A direct visit has no shelf to return through. Escape always exits
      // immediately, including while the cover is moving.
      if (fromShelf) find('.nv-dismiss').onclick = async () => {
        if (!root.matches('.nv-moving,.nv-turning')) await putAway();
        if (root.isConnected && root.closest('dialog')?.open) close();
      };
      // Only the open volume requests a full-size capture. The shelf stays lightweight.
      const photo = find('.nv-portal img');
      photo.onerror = () => { photo.onerror = null; photo.src = poster(id); };
      photo.src = window.NVLanding?.source(id) || poster(id);
      find('.nv-portal').onclick = () => {
        if (id === currentWorld || !window.NVLanding) return visit(id);
        options.prepareVisit?.(id);
        NVLanding.depart(root, id, () => visit(id));
      };
      const [front, back] = root.querySelectorAll('.nv-spread');
      async function turn(forward) {
        if (root.matches('.nv-turning,.nv-moving')) return;
        const [outgoing, incoming] = forward ? [front, back] : [back, front];
        if (!still(root)) {
          const binding = find('.nv-binding');
          const top = outgoing.getBoundingClientRect().top;
          root.classList.add('nv-turning');
          // A held Enter must not activate Close while the pages are inert.
          root.focus({preventScroll:true});
          binding.inert = true;
          incoming.hidden = false;
          scroller.scrollTop = 0;
          const shift = top - outgoing.getBoundingClientRect().top;
          const animations = [];
          const swing = (node, from, to) => {
            node.classList.add('nv-swing');
            const pose = angle => ({transform:`perspective(2400px) rotateY(${angle}deg)`});
            animations.push(node.animate([
              {...pose(from), filter:'brightness(1)'},
              {...pose((from + to) / 2), filter:'brightness(.83)'},
              {...pose(to), filter:'brightness(1)'}
            ], {duration:820, easing:'cubic-bezier(.42,0,.58,1)', fill:'both'}));
          };
          // Keep both spreads in the same grid cell. The right page of the
          // first spread and left page of the second are one two-sided sheet.
          if (getComputedStyle(front).display === 'grid') {
            for (const leaf of outgoing.querySelectorAll('.nv-leaf')) leaf.style.translate = `0 ${shift}px`;
            outgoing.children[forward ? 0 : 1].classList.add('nv-under');
            swing(front.children[1], forward ? 0 : -180, forward ? -180 : 0);
            swing(back.children[0], forward ? 180 : 0, forward ? 0 : 180);
          } else {
            // Lift the flat sheet from the tapped corner in either direction.
            outgoing.style.translate = `0 ${shift}px`;
            swing(outgoing, 0, forward ? -90 : 90);
          }
          await Promise.allSettled(animations.map(animation => animation.finished));
          animations.forEach(animation => animation.cancel());
          for (const el of binding.querySelectorAll('.nv-spread,.nv-leaf')) {
            el.classList.remove('nv-swing','nv-under');
            el.style.removeProperty('translate');
          }
          if (!root.isConnected) return;
          binding.inert = false;
          root.classList.remove('nv-turning');
        }
        // Narrow spreads scroll inside the binding. Reset after the swing so
        // the next turn reveals the heading without moving the outgoing page.
        outgoing.scrollTop = 0;
        outgoing.hidden = true;
        incoming.hidden = false;
        scroller.scrollTop = 0;
        if (returnAfterTurn) return putAway();
        const heading = forward ? back.querySelector('h3') : find('h2');
        heading.tabIndex = -1;
        heading.focus({preventScroll: true});
      }
      find('.nv-next').onclick = () => turn(true);
      find('.nv-previous').onclick = () => turn(false);
    }
    // Keep the world's hotkeys out of the book, including in text fields.
    root.onkeydown = event => {
      event.stopPropagation();
      if (event.key === 'Escape' && !event.isComposing && !event.defaultPrevented) {
        event.preventDefault();
        const back = find('.nv-viewer button');
        if (back) back.click();
        else close();
      }
    };
    if (ids.includes(initial)) read(initial);
    else shelf();
  }
  window.NVBooks = {open};
})();
