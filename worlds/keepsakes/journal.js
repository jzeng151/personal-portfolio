(() => {
  'use strict';

  const colorNames = ['Original colors', 'Lavender web page', 'Lavender paper', 'Purple attic lights'];

  // Keep the button working for this visit even when storage is disabled (e.g. file:).
  let unsavedColor;
  function readColor() {
    if (unsavedColor !== undefined) return unsavedColor;
    try {
      const value = localStorage.getItem('nv.color');
      return /^[0-3]$/.test(value) ? Number(value) : 0;
    } catch { return 0; }
  }

  const finished = [1,2,3,4,5,6,7,8,0];
  // Starting from the complete picture, move the gap up, up, left, down, left.
  const start = [1,5,2,0,4,3,7,8,6];
  const row = position => Math.floor(position / 3);
  const col = position => position % 3;
  const adjacent = (a, b) => Math.abs(row(a) - row(b)) + Math.abs(col(a) - col(b)) === 1;

  function open(host, {close, tint, email, resume, unlocked, unlock, enter}) {
    const journal = document.createElement('section');
    let squares = (unlocked ? finished : start).slice();
    journal.className = 'sheet nv-journal';
    let color = readColor();
    journal.dataset.color = color;
    journal.setAttribute('aria-labelledby', 'sheet-title');
    journal.innerHTML = `
      <button type="button" id="dismiss-sheet" aria-label="Close journal">×</button>
      <div class="nv-pages"></div>`;
    const pages = journal.querySelector('.nv-pages');
    journal.querySelector('#dismiss-sheet').onclick = () => close();

    function turn(spread) {
      pages.onkeydown = null;
      spread();
      journal.scrollTop = 0;
      pages.querySelector('#sheet-title').focus({preventScroll:true});
    }

    function corner(direction, label, spread) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `nv-corner nv-${direction}`;
      button.textContent = label;
      button.onclick = () => turn(spread);
      pages.append(button);
    }

    function about() {
      pages.innerHTML = `
        <div class="nv-leaf">
          <h2 id="sheet-title" tabindex="-1">Hi, I’m Jason.</h2>
          <p>I fell for programming in a web development elective. I still remember making a button like this one.</p>
          <div class="nv-contact">
            <a target="_blank" rel="noopener">Read résumé ↗</a>
            <a>Email Jason</a>
            <a href="../classic.html" aria-label="Classic desktop portfolio">Classic desktop</a>
          </div>
        </div>
        <div class="nv-leaf">
          <div class="nv-course">Web development elective</div>
          <div class="nv-insert">
            <div class="nv-browser">
              <div class="nv-bar" aria-hidden="true">index.html</div>
              <div class="nv-demo">
                <button type="button" class="nv-change">Change color</button>
                <span role="status" class="nv-status">${color ? colorNames[color] : ''}</span>
              </div>
            </div>
            <div id="nv-spec" hidden>
              <strong>The button spec</strong>
              <ol>
                <li>Turn the web page lavender.</li>
                <li>Tint the journal paper too.</li>
                <li>Tint the lamps. Leave the sky alone.</li>
                <li>Reset all the colors.</li>
              </ol>
              <s>Reset on close, too.</s>
              <ins>Remember the last change, even between visits.</ins>
            </div>
            <button type="button" class="nv-flip" aria-controls="nv-spec" aria-expanded="false">Flip</button>
          </div>
          <p class="nv-note">I like seeing my code <span>come to life.</span></p>
        </div>`;
      const [pdf, mail] = pages.querySelectorAll('a');
      pdf.href = resume;
      mail.href = `mailto:${email}`;
      const flip = pages.querySelector('.nv-flip');
      const spec = pages.querySelector('#nv-spec');
      flip.onclick = () => {
        spec.hidden = !spec.hidden;
        pages.querySelector('.nv-browser').hidden = !spec.hidden;
        flip.setAttribute('aria-expanded', !spec.hidden);
        flip.textContent = spec.hidden ? 'Flip' : 'Flip back';
      };
      pages.querySelector('.nv-change').onclick = () => {
        color = (color + 1) % 4;
        journal.dataset.color = color;
        try {
          localStorage.setItem('nv.color', String(color));
          unsavedColor = undefined;
        } catch { unsavedColor = color; }
        tint(color);
        pages.querySelector('.nv-status').textContent = colorNames[color];
      };
      corner('next', 'How I work', work);
    }

    function work() {
      pages.innerHTML = `
        <div class="nv-leaf">
          <h2 id="sheet-title" tabindex="-1">How I work</h2>
          <dl class="nv-notes">
            <dt>Writing feature specs</dt>
            <dd>We can use different AI tools and still work from the same spec.</dd>
            <dt>Choosing storage</dt>
            <dd>Do I even need a database for this?</dd>
          </dl>
        </div>
        <div class="nv-leaf">
          <div class="nv-sketch" aria-hidden="true">
            <svg viewBox="0 0 215 75" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">
              <path d="M14 11 Q81 8 190 12 L191 54 Q94 57 15 54 Z M18 55 L21 59 H195 L194 17 L190 13 M191 54 L195 59"/>
              <path d="M149 39l10 29 5-10 10 13 6-5-10-12 11-1z" fill="var(--paper)"/>
              <path d="M142 40l-8 3 M145 35l-5-5 M151 33l1-9"/>
            </svg>
            <span>Change color</span>
          </div>
          <div class="nv-foldouts">
            <details name="nv-questions"><summary>Which background changes?</summary>
              The web page, then the journal paper, then the attic lamps. The fourth press resets all three.</details>
            <details name="nv-questions"><summary>What happens on close?</summary>
              Keep the last change, even halfway through the sequence.</details>
            <details name="nv-questions"><summary>Where should the color live?</summary>
              I used localStorage so this browser can remember your choice without making you sign up. If you switch devices or clear the site data, the colors start over.</details>
          </div>
        </div>`;
      corner('prev', 'About me', about);
      corner('next', 'Back pocket', pocket);
    }

    function pocket() {
      pages.innerHTML = `
        <div class="nv-leaf">
          <h2 id="sheet-title" tabindex="-1">Back pocket</h2>
          <p>I like solving puzzles, listening to R&amp;B and visiting Japan.</p>
        </div>
        <div class="nv-leaf nv-lining">
          <button type="button" class="nv-pocket">
            <span class="nv-peek" aria-hidden="true"></span>
            <span class="nv-flap">Take out puzzle</span>
          </button>
        </div>`;
      pages.querySelector('.nv-pocket').onclick = () => turn(puzzle);
      corner('prev', 'How I work', work);
    }

    function puzzle() {
      pages.innerHTML = `
        <div class="nv-leaf">
          <h2 id="sheet-title" tabindex="-1">Sliding puzzle</h2>
          <div class="nv-caption">
            <p>Rebuild the picture. Tap a tile beside the gap or move the gap with the arrow keys.</p>
            <button type="button" class="nv-reset">Reset puzzle</button>
          </div>
        </div>
        <div class="nv-leaf nv-board-page">
          <div class="nv-frame">
            <div class="nv-board" role="group" aria-label="Arrange tiles one to eight in reading order, gap at bottom right"></div>
          </div>
        </div>`;
      corner('prev', 'Put back', pocket);
      const board = pages.querySelector('.nv-board');
      const cells = finished.map(id => {
        const cell = document.createElement(id ? 'button' : 'span');
        cell.dataset.tile = id;
        if (id) {
          cell.type = 'button';
          cell.style.backgroundPosition = `${50 * col(id - 1)}% ${50 * row(id - 1)}%`;
          cell.onclick = () => slide(squares.indexOf(id));
        } else {
          cell.setAttribute('role', 'img');
        }
        board.append(cell);
        return cell;
      });
      const picture = new Image();
      picture.onerror = () => {
        for (const tile of board.querySelectorAll('button')) tile.textContent = tile.dataset.tile;
      };
      picture.src = 'keepsakes/island.svg';

      function paint() {
        const gap = squares.indexOf(0);
        for (const cell of cells) {
          const id = Number(cell.dataset.tile);
          const position = squares.indexOf(id);
          cell.style.transform = `translate(${col(position) * 100}%, ${row(position) * 100}%)`;
          const label = id ? `Tile ${id}` : unlocked ? 'Light through the gap' : 'Gap';
          cell.setAttribute('aria-label', `${label}, row ${row(position) + 1}, column ${col(position) + 1}`);
          if (id) cell.disabled = unlocked || !adjacent(position, gap);
        }
      }

      function reveal() {
        board.classList.add('nv-lit');
        const caption = pages.querySelector('.nv-caption');
        caption.innerHTML = `
          <p tabindex="-1" role="status">A muffled transmission comes from beneath the attic floor.</p>
          <button type="button" class="nv-enter">Go down through the lit hatch</button>`;
        caption.querySelector('.nv-enter').onclick = () => enter();
      }

      function slide(from) {
        const gap = squares.indexOf(0);
        if (unlocked || from < 0 || from >= squares.length || !adjacent(from, gap)) return;
        squares[gap] = squares[from];
        squares[from] = 0;
        unlocked = squares.every((id, i) => id === finished[i]);
        paint();
        if (unlocked) {
          reveal();
          unlock();
          pages.querySelector('.nv-caption p').focus();
        } else {
          // The moved tile can always slide back. Never leave focus on a disabled neighbor.
          board.querySelector(`[data-tile="${squares[gap]}"]`).focus();
        }
      }

      pages.onkeydown = event => {
        if (unlocked || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const step = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-3, ArrowDown:3}[event.key];
        if (step) {
          event.preventDefault();
          slide(squares.indexOf(0) + step);
        }
      };

      pages.querySelector('.nv-reset').onclick = () => {
        squares = start.slice();
        paint();
      };
      paint();
      if (unlocked) reveal();
    }

    about();
    host.replaceChildren(journal);
  }

  window.NVJournal = {open};
})();
