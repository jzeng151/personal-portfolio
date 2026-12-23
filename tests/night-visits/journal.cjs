// Serve the repo and run: node --test tests/night-visits/journal.cjs
const {after, before, test} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8891/explore/';
let browser;
before(async () => {
  browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'msedge', args:['--disable-webgl']});
});
after(async () => { await browser?.close(); });

// Use the real attic and sheet cascade. Only the host's callbacks are supplied here.
async function attic(t, options = {}) {
  const page = await browser.newPage({reducedMotion:'reduce', ...options});
  t.after(() => page.close());
  page.setDefaultTimeout(4500);
  await load(page);
  return page;
}

async function load(page) {
  await page.goto(base);
  await page.locator('[data-to="personal"]').waitFor();
  const asset = file => new URL('../worlds/keepsakes/' + file, base).href;
  if (!await page.evaluate(() => !!window.NVJournal)) await page.addScriptTag({url:asset('journal.js')});
  if (!await page.locator('link[href$="keepsakes/journal.css"]').count()) await page.addStyleTag({url:asset('journal.css')});
}

async function open(page, unlocked = false) {
  const mounted = await page.evaluate(unlocked => {
    if (!window.NVJournal) return false;
    const main = document.querySelector('#main');
    const host = document.querySelector('#panel');
    main.classList.add('inspecting');
    main.dataset.inspection = 'personal';
    window.events = [];
    window.NVJournal.open(host, {
      email:'jason.zeng@pursuit.org', resume:'../assets/resume.pdf', unlocked,
      tint: stage => events.push(stage), unlock: () => events.push('unlock'),
      enter: () => events.push('enter'), close: () => { events.push('close'); host.replaceChildren(); }
    });
    host.querySelector('#sheet-title')?.focus({preventScroll:true});
    return true;
  }, unlocked);
  assert.ok(mounted, 'About opens the journal on the attic panel');
  return page.locator('#panel > .sheet.nv-journal');
}

test('About keeps the contact and résumé links on the opening spread and closes through the host', async t => {
  const page = await attic(t);
  const journal = await open(page);
  assert.ok(await journal.locator('#sheet-title[tabindex="-1"]:focus').isVisible());
  assert.match(await journal.innerText(), /I like seeing my code come to life\./);
  assert.ok(await journal.locator('a[href="mailto:jason.zeng@pursuit.org"]').isVisible());
  const resume = journal.getByRole('link', {name:/résumé/i});
  assert.equal(await resume.getAttribute('href'), '../assets/resume.pdf');
  assert.equal(await resume.getAttribute('target'), '_blank');
  await journal.locator('#dismiss-sheet').click();
  assert.deepEqual(await page.evaluate(() => events), ['close']);
  assert.equal(await journal.count(), 0);
});

test('the same button changes the little page, paper, then lights, and only the fourth press resets', async t => {
  const page = await attic(t);
  const journal = await open(page);
  const change = journal.getByRole('button', {name:'Change color'});
  assert.ok(await change.isVisible(), 'the taped-in page has a working color button');
  const colors = () => change.evaluate(button => [button.parentElement, button.closest('.nv-leaf')]
    .map(el => getComputedStyle(el).backgroundColor));
  const [web, paper] = await colors();
  for (const stage of [1, 2, 3, 0]) {
    await change.press('Enter');
    const current = await colors();
    assert.equal(current[0] !== web, stage > 0);
    assert.equal(current[1] !== paper, stage > 1);
    const status = await journal.getByRole('status').innerText();
    await journal.locator('#dismiss-sheet').click();
    assert.deepEqual(await page.evaluate(() => events), [stage, 'close']);
    assert.equal(await page.evaluate(() => localStorage.getItem('nv.color')), String(stage));
    await load(page);
    await open(page);
    assert.deepEqual(await colors(), current);
    if (stage) assert.equal(await journal.getByRole('status').innerText(), status);
  }
  const flip = journal.getByRole('button', {name:/Flip/});
  await flip.click();
  assert.equal(await journal.locator('s').innerText(), 'Reset on close, too.');
  assert.match(await journal.innerText(), /Remember the last change, even between visits\./);
  assert.ok(!await change.isVisible());
  await flip.click();
  assert.ok(await change.isVisible());
  assert.deepEqual(await page.evaluate(() => events), []);
});

test('if a save fails, closing the journal still leaves the button in step with the room', async t => {
  const page = await attic(t);
  await page.evaluate(() => {
    localStorage.setItem('nv.color', '3');
    Storage.prototype.setItem = () => { throw new DOMException('Storage full', 'QuotaExceededError'); };
  });
  const journal = await open(page);
  const change = journal.getByRole('button', {name:'Change color'});
  await change.click();
  assert.deepEqual(await page.evaluate(() => events), [0]);
  await journal.locator('#dismiss-sheet').click();
  await open(page);
  await change.click();
  assert.deepEqual(await page.evaluate(() => events), [1]);
});

async function pocket(journal) {
  await journal.getByRole('button', {name:'How I work'}).click();
  await journal.getByRole('button', {name:'Back pocket'}).click();
}

test('page corners and the handwritten foldouts work in both directions on a phone', async t => {
  const page = await attic(t, {viewport:{width:360,height:740}, hasTouch:true, isMobile:true});
  const journal = await open(page);
  const turn = name => journal.getByRole('button', {name}).tap();
  assert.ok(await journal.getByRole('button', {name:'How I work'}).isVisible(), 'turn without flipping the insert');
  await turn('How I work');
  assert.equal(await journal.locator('#sheet-title:focus').innerText(), 'How I work');
  const question = journal.getByText('Where should the color live?');
  assert.doesNotMatch(await journal.innerText(), /localStorage/);
  await question.tap();
  assert.match(await journal.innerText(), /localStorage/);
  await question.tap();
  assert.doesNotMatch(await journal.innerText(), /localStorage/);
  await turn('Back pocket');
  assert.ok(await journal.getByRole('button', {name:'Take out puzzle'}).isVisible());
  assert.doesNotMatch(await journal.ariaSnapshot(), /station|hatch|radio|downstairs|spotify/i);
  await turn('How I work');
  await turn('About me');
  assert.ok(await journal.getByRole('link', {name:'Email Jason'}).isVisible());
  assert.deepEqual(await page.evaluate(() => events), []);
});

// Read the picture in screen order, not the order of the DOM or internal game state.
async function layout(journal) {
  return journal.locator('[data-tile]').evaluateAll(tiles => tiles.map(tile => {
    const {x,y} = tile.getBoundingClientRect();
    return {x,y,id:tile.dataset.tile};
  }).sort((a,b) => a.y - b.y || a.x - b.x).map(cell => cell.id).join(''));
}

test('only neighboring squares slide; the last move lights the gap without entering', async t => {
  const page = await attic(t);
  const journal = await open(page);
  const tile = id => journal.locator(`[data-tile="${id}"]`);
  const take = journal.getByRole('button', {name:'Take out puzzle'});
  const hatch = journal.getByRole('button', {name:/through the lit hatch/i});
  const gap = () => tile(0).evaluate(el => getComputedStyle(el).background);
  await pocket(journal);
  await take.click();
  assert.equal(await layout(journal), '152043786');
  const art = await journal.locator('button[data-tile]').evaluateAll(async tiles => {
    const image = new Image();
    image.src = 'keepsakes/island.svg';
    await image.decode();
    const styles = tiles.map(tile => getComputedStyle(tile));
    return {
      square: image.naturalWidth === image.naturalHeight && image.naturalWidth > 0,
      illustrated: styles.every(style => style.backgroundImage.includes(image.src)),
      crops: new Set(styles.map(style => style.backgroundPosition)).size
    };
  });
  assert.deepEqual(art, {square:true, illustrated:true, crops:8});
  const dark = await gap();
  assert.equal(await hatch.count(), 0);
  assert.doesNotMatch(await journal.ariaSnapshot(), /station|hatch|downstairs/i);
  // The tile at the end of the previous row must not wrap to the gap.
  assert.ok(await tile(2).isDisabled());
  await tile(4).click();
  assert.equal(await layout(journal), '152403786');
  await journal.getByRole('button', {name:'Put back'}).click();
  await take.click();
  assert.equal(await layout(journal), '152403786');
  await journal.getByRole('button', {name:'Reset puzzle'}).click();
  assert.equal(await layout(journal), '152043786');
  for (const id of [4,5,2,3]) await tile(id).click();
  assert.deepEqual(await page.evaluate(() => events), []);
  assert.equal(await hatch.count(), 0);
  await tile(6).click();
  assert.equal(await layout(journal), '123456780');
  assert.notEqual(await gap(), dark);
  assert.match(await journal.innerText(), /transmission/i);
  assert.deepEqual(await page.evaluate(() => events), ['unlock']);
  assert.ok(await hatch.isVisible());
  await journal.getByRole('button', {name:'Put back'}).click();
  await take.click();
  assert.equal(await layout(journal), '123456780');
  await hatch.click();
  assert.deepEqual(await page.evaluate(() => events), ['unlock','enter']);
});

test('arrow keys move the gap and restored puzzles do not signal a second unlock', async t => {
  const page = await attic(t);
  const journal = await open(page);
  await pocket(journal);
  const take = journal.getByRole('button', {name:'Take out puzzle'});
  await take.press('Enter');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await layout(journal), '152043786');
  await page.keyboard.press('ArrowRight');
  assert.equal(await layout(journal), '152403786');
  for (const key of ['ArrowUp','ArrowRight','ArrowDown','ArrowDown']) await page.keyboard.press(key);
  assert.deepEqual(await page.evaluate(() => events), ['unlock']);
  await page.keyboard.press('Tab');
  assert.ok(await journal.locator('.nv-enter:focus').isVisible());
  await journal.locator('#dismiss-sheet').press('Enter');
  await open(page, true);
  await pocket(journal);
  await take.press('Enter');
  await page.keyboard.press('ArrowUp');
  assert.equal(await layout(journal), '123456780');
  assert.ok(await journal.getByRole('img', {name:/light through the gap/i}).isVisible());
  await journal.getByRole('button', {name:/through the lit hatch/i}).press('Enter');
  assert.deepEqual(await page.evaluate(() => events), ['enter']);
});

test('a missing picture leaves a playable number puzzle, not eight identical tiles', async t => {
  const page = await attic(t);
  await page.route('**/keepsakes/island.svg', route => route.abort());
  const journal = await open(page);
  await pocket(journal);
  await journal.getByRole('button', {name:'Take out puzzle'}).click();
  await journal.locator('[data-tile="4"]').filter({hasText:'4'}).click();
  assert.equal(await layout(journal), '152403786');
});

for (const [width, height] of [[320,568], [360,704], [660,700], [844,390]]) {
  test(`a ${width}×${height} touch screen can see and solve the whole picture`, async t => {
    const page = await attic(t, {viewport:{width,height}, hasTouch:true, isMobile:true});
    const journal = await open(page);
    async function fits() {
      const clipped = await journal.evaluate(async el => {
        await document.fonts.ready;
        const box = el.getBoundingClientRect();
        const course = el.querySelector('.nv-course');
        if (course) {
          const range = document.createRange();
          range.selectNodeContents(course);
          const text = range.getBoundingClientRect();
          const ribbon = el.querySelector('#dismiss-sheet').getBoundingClientRect();
          if (text.top < ribbon.bottom && text.right > ribbon.left) return ['Ribbon over course label'];
        }
        return [...el.querySelectorAll('button, a, summary, [data-tile]')].filter(item => {
          const r = item.getBoundingClientRect();
          if (!r.height) return false;
          return r.left < box.left || r.top < box.top || r.right > box.right || r.bottom > box.bottom ||
            r.width < 44 || r.height < 44 || !item.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        }).map(item => item.textContent || item.ariaLabel);
      });
      assert.deepEqual(clipped, []);
    }
    await fits();
    for (const name of ['How I work','Back pocket','Take out puzzle']) {
      await journal.getByRole('button', {name}).tap();
      await fits();
    }
    for (const id of [4,5,2,3,6]) await journal.locator(`[data-tile="${id}"]`).tap();
    await fits();
    await journal.getByRole('button', {name:/through the lit hatch/i}).tap();
    assert.deepEqual(await page.evaluate(() => events), ['unlock','enter']);
  });
}
