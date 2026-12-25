// Exercise the books inside a stand-in for the attic's native dialog.
const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8137/explore/';
const projects = {
  planet: ['Doodle-Do', 'Pixel animation'],
  soilsense: ['SoilSense', 'Crop planning'],
  popengine: ['PopEngine', 'Event permits'],
  renshuu: ['renshuu', 'Japanese conversation'],
  betwixt: ['Betwixt and Between', 'Story planning']
};
let browser;
before(async () => { browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL}); });
after(async () => { await browser?.close(); });

async function mount(t, initial, options = {}) {
  const page = await browser.newPage({reducedMotion: 'reduce', ...options});
  t.after(() => page.close());
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === new URL(base).origin) return route.continue();
    errors.push(`Unexpected request: ${url}`);
    return route.abort();
  });
  const response = await page.goto(base);
  assert.ok(response.ok());
  const root = await page.evaluate(() => document.baseURI);
  for (const ext of ['js', 'css']) {
    const url = new URL(`keepsakes/books.${ext}`, root).href;
    const loaded = await page.evaluate(async url => {
      const script = url.endsWith('.js');
      const tag = document.createElement(script ? 'script' : 'link');
      if (script) tag.src = url;
      else { tag.rel = 'stylesheet'; tag.href = url; }
      return new Promise(resolve => {
        tag.onload = () => resolve(true);
        tag.onerror = () => resolve(false);
        document.head.append(tag);
      });
    }, url);
    assert.ok(loaded, `Book component not available at ${url}`);
  }
  assert.equal(await page.evaluate(() => typeof window.NVBooks?.open), 'function');
  await page.evaluate(initial => {
    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-label', 'Book case');
    dialog.style.cssText = 'padding:0;border:none;width:min(96vw,1060px);height:min(92dvh,780px);max-width:96vw;max-height:92dvh;overflow:auto';
    const host = dialog.appendChild(document.createElement('div'));
    host.style.cssText = 'height:100%;width:100%';
    document.body.append(dialog);
    dialog.showModal();
    window.visits = [];
    window.NVBooks.open(host, {visit: id => window.visits.push(id), close: () => dialog.close()}, initial);
  }, initial);
  t.after(() => assert.deepEqual(errors, []));
  const book = page.getByRole('dialog', {name: 'Book case'});
  const button = name => book.getByRole('button', {name, exact: typeof name === 'string'});
  return {page, book, button};
}

test('each illustrated book opens, turns both ways and leads straight to its own world', async t => {
  const {page, book, button} = await mount(t);
  const expected = [];
  for (const [id, [name, subject]] of Object.entries(projects)) {
    const cover = button(`${name} ${subject}`);
    assert.ok(await cover.isVisible(), `Cover name must include ${name} and ${subject}`);
    await cover.locator('img').evaluate(image => image.decode());
    assert.ok((await cover.locator('img').getAttribute('src')).endsWith(`assets/spines/${id}.webp`));
    await cover.press('Enter');
    assert.ok(await book.getByRole('heading', {name, exact: true}).isVisible());
    const corner = async (label, side) => assert.ok(await button(label).evaluate((el, side) => {
      const page = el.closest('.nv-binding').getBoundingClientRect();
      const target = el.getBoundingClientRect();
      return Math.abs(page[side] - target[side]) < 24 && Math.abs(page.bottom - target.bottom) < 24;
    }, side));
    await corner('Next spread', 'right');
    await button('Next spread').press('Enter');
    await corner('Previous spread', 'left');
    assert.ok(await button('Previous spread').isVisible());
    await button('Previous spread').press('Space');
    const scene = button(/^Visit /);
    await scene.locator('img').evaluate(image => image.decode());
    await scene.press('Enter');
    expected.push(id);
    assert.deepEqual(await page.evaluate(() => window.visits), expected);
    await button('Back to shelf').click();
    assert.ok(await cover.evaluate(node => document.activeElement === node));
  }
  await button('Close').press('Enter');
  assert.equal(await book.isVisible(), false);
});

test('curved arrows lift the paper on hover without committing a turn', async t => {
  const {page, book, button} = await mount(t, 'soilsense', {reducedMotion:'no-preference'});
  for (const label of ['Next spread', 'Previous spread']) {
    const arrow = button(label);
    assert.equal((await arrow.textContent()).trim(), '');
    assert.equal(await arrow.locator('svg').count(), 1);
    const paper = book.locator('.nv-spread:not([hidden]) .nv-leaf').nth(label === 'Next spread' ? 1 : 0);
    const clip = () => paper.evaluate(el => getComputedStyle(el).clipPath);
    const flat = await clip();
    const print = arrow.locator('svg');
    const ink = await print.boundingBox();
    await arrow.hover();
    assert.deepEqual(await print.boundingBox(), ink, 'the arrow stays printed as the corner lifts');
    await paper.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
    assert.deepEqual(await print.boundingBox(), ink, 'the lifted corner leaves the ink in place');
    assert.notEqual(await clip(), flat);
    const curl = await arrow.evaluate(el => getComputedStyle(el, '::after').width);
    assert.ok(parseFloat(curl) > 48, 'the curl reaches further into the paper');
    assert.equal(await book.locator('.nv-turning').count(), 0);
    await page.mouse.move(5,5);
    await paper.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
    assert.equal(await clip(), flat);
    assert.deepEqual(await print.boundingBox(), ink);
    await arrow.click();
    await book.locator('.nv-turning').waitFor({state:'detached'});
  }
});

test('the illustration stays unfiltered and both spreads share one desktop binding', async t => {
  const {book, button} = await mount(t, undefined, {viewport:{width:1366,height:768}});
  for (const [name, subject] of Object.values(projects)) {
    await button(`${name} ${subject}`).click();
    const image = book.locator('.nv-portal img');
    await image.evaluate(el => el.decode());
    await image.hover();
    assert.equal(await image.evaluate(el => getComputedStyle(el).filter), 'none', name);
    const binding = book.locator('.nv-binding');
    const size = await binding.boundingBox();
    await button('Next spread').click();
    assert.deepEqual(await binding.boundingBox(), size, name);
    assert.equal(await image.isVisible(), false);
    if (name === 'SoilSense') {
      const paper = await book.locator('.nv-path button').first().evaluate(el => getComputedStyle(el, '::before').backgroundImage);
      assert.equal(paper, 'none');
    }
    await button('Previous spread').click();
    assert.deepEqual(await binding.boundingBox(), size, name);
    await button('Back to shelf').click();
  }
});

test('a selected spine lifts, opens, folds shut and returns to its own slot', async t => {
  const {book, button} = await mount(t, undefined, {reducedMotion:'no-preference'});
  const spine = button('SoilSense Crop planning');
  await spine.click();
  await book.locator('.nv-case[inert]').waitFor();
  const board = await book.locator('.nv-board').elementHandle();
  const seam = await book.evaluate(root => {
    const spine = root.querySelector('.nv-cover[data-volume=soilsense]');
    const cover = root.querySelector('.nv-board');
    for (const el of [spine, cover]) {
      const motion = el.getAnimations().find(a => a.effect.getKeyframes()[0].transform);
      motion.currentTime = motion.effect.getTiming().duration / 2;
    }
    const a = spine.getBoundingClientRect(), b = cover.getBoundingClientRect();
    return a.width > 10 && b.width > 10 && Math.abs(a.right - b.left) < 2;
  });
  assert.ok(seam, 'the spine and cover must meet throughout the rotation');
  await book.locator('.nv-binding[inert]').waitFor();
  assert.ok(await board.evaluate(el => el.isConnected), 'keep the same board through the hinge');
  const covers = book.locator('.nv-spread:not([hidden]) .nv-cover-half');
  const checkHinge = async () => {
    assert.equal(await covers.count(), 2);
    const pose = await covers.evaluateAll(([left, right]) => {
      const leaf = left.parentElement.querySelector('.nv-leaf');
      const animations = [left, leaf].map(el => el.getAnimations()[0]);
      return {
        rotation: animations.map(a => a.effect.getKeyframes().map(f => f.transform)),
        direction: animations.map(a => a.effect.getTiming().direction),
        fixed: !right.getAnimations().length,
        cloth: getComputedStyle(right).backgroundColor
      };
    });
    assert.deepEqual(pose.rotation[0], pose.rotation[1]);
    assert.equal(pose.direction[0], pose.direction[1]);
    assert.ok(pose.fixed);
    assert.notEqual(pose.cloth, 'rgba(0, 0, 0, 0)');
  };
  await checkHinge();
  await button('Next spread').click();
  await book.locator('.nv-turning').waitFor();
  assert.equal(await book.locator('.nv-spread:not([hidden])').count(), 2);
  assert.equal(await book.locator('.nv-leaf.nv-swing').count(), 2);
  await button('Previous spread').click();
  await book.locator('.nv-turning').waitFor();
  assert.equal(await book.locator('.nv-leaf.nv-swing').count(), 2);
  await button('Back to shelf').click();
  await book.locator('.nv-board').waitFor({state:'attached'});
  await checkHinge();
  await book.locator('.nv-case[inert]').waitFor();
  await book.locator('.nv-case:not([inert])').waitFor();
  assert.ok(await spine.evaluate(el => el === document.activeElement));
});

test('Enter repeat cannot close a turn and one shelf click queues the return', async t => {
  const {page, book, button} = await mount(t, 'renshuu', {reducedMotion:'no-preference'});
  await button('Next spread').focus();
  await page.keyboard.down('Enter');
  await book.locator('.nv-turning').waitFor();
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  assert.ok(await book.isVisible());
  await button('Back to shelf').click({timeout:600});
  await book.locator('.nv-case:not([inert])').waitFor();
  assert.ok(await button('renshuu Japanese conversation').evaluate(el => el === document.activeElement));
});

test('phone turns lift the current sheet from flat in both directions', async t => {
  const {book, button} = await mount(t, 'renshuu', {
    reducedMotion:'no-preference', viewport:{width:390,height:844}, hasTouch:true
  });
  for (const [label, side] of [['Next spread','first'], ['Previous spread','last']]) {
    await button(label).tap();
    const sheet = book.locator(`.nv-spread.nv-swing:${side}-child`);
    const angle = await sheet.evaluate(el => el.getAnimations()[0].effect.getKeyframes()[0].transform);
    assert.match(angle, /rotateY\(0deg\)/);
    await book.locator('.nv-turning').waitFor({state:'detached'});
  }
});

test('direct entry, printed links and on-demand recordings with a keyboard return', async t => {
  const {book, button, page} = await mount(t, 'planet');
  assert.equal(await book.getByRole('link', {name: /Open editor/}).getAttribute('href'), 'https://doodledo.xyz/canvas');
  const repos = ['doodle-do', 'soilsense', 'pop-engine', 'renshuu', 'betwixt-and-between'];
  for (const [index, [name, subject]] of Object.values(projects).entries()) {
    if (index) await button(`${name} ${subject}`).click();
    assert.equal(await book.getByRole('link', {name: /GitHub/}).getAttribute('href'), `https://github.com/jzeng151/${repos[index]}`);
    assert.equal(await book.locator('video').count(), 0);
    if (index < 3) {
      const watch = button(/Watch /);
      await watch.click();
      const src = `assets/night/${['doodle-do', 'soilsense', 'popengine'][index]}.webm`;
      const clip = book.locator('video[controls]');
      assert.equal(await clip.getAttribute('src'), src);
      assert.equal(await book.getByRole('link', {name: /Open video/}).getAttribute('href'), src);
      await clip.evaluate(async el => { await el.play(); el.pause(); });
      await page.keyboard.press('Escape');
      assert.equal(await book.locator('video').count(), 0);
      assert.ok(await watch.evaluate(node => document.activeElement === node));
    }
    await button('Back to shelf').click();
  }
  await page.keyboard.press('Escape');
  assert.equal(await book.isVisible(), false);
});

test('the chicken preview moves next to the frames; the project card opens independently', async t => {
  const {button, book} = await mount(t, 'planet');
  await button('Frame 3').click();
  assert.equal(await button('Frame 3').getAttribute('aria-pressed'), 'true');
  await button('Next spread').click();
  await button('Beside the frames').click();
  assert.equal(await button('Beside the frames').getAttribute('aria-pressed'), 'true');
  await book.getByText('Project details', {exact: true}).click();
  assert.ok(await book.getByText(/sprite sheet/i).isVisible());
  await button('Previous spread').click();
  assert.equal(await button('Frame 3').getAttribute('aria-pressed'), 'true');
});

test('a reviewer can keep a passage out of search and then trace the citation', async t => {
  const {button, book, page} = await mount(t, 'soilsense');
  await button('Inspect the planner screenshot').click();
  await page.waitForFunction(video => !video.seeking && video.currentTime >= 12 && video.paused, await book.locator('video').elementHandle());
  await button(/Back to book/).click();
  await button('Next spread').click();
  await button('Review').click();
  await button('Exclude passage').click();
  await button('Search').click();
  assert.match(await book.getByRole('status').innerText(), /not searchable/i);
  await button('Review').click();
  await button('Approve passage').click();
  await button('Cite').click();
  assert.match(await book.getByRole('status').innerText(), /10 inches/);
  assert.equal(await book.getByRole('link', {name: /Schlegel/}).getAttribute('href'), 'https://doi.org/10.4148/2378-5977.8107');
});

test('one sound answer updates both checklists and survives unfolding the rule', async t => {
  const {button, book} = await mount(t, 'popengine');
  await button('Next spread').click();
  const checklists = book.getByRole('status');
  assert.match(await checklists.innerText(), /Not required[\s\S]+May be required/);
  await button('Yes').click();
  assert.match(await checklists.innerText(), /Required[\s\S]+Required/);
  await button('No').click();
  assert.match(await checklists.innerText(), /Not required[\s\S]+Not required/);
  const fold = book.getByText('How the rule runs', {exact: true});
  await fold.click();
  assert.ok(await book.getByRole('link', {name: /NYPD-SOUND-001/}).isVisible());
  await fold.click();
  assert.equal(await button('No').getAttribute('aria-pressed'), 'true');
});

test('switching receipts resets the prepared order and review on a narrow touch screen', async t => {
  const {button, book} = await mount(t, 'renshuu', {viewport: {width: 320, height: 640}, hasTouch: true});
  await button('Next spread').tap();
  assert.equal(await book.evaluate(dialog => dialog.scrollTop), 0, 'the new spread opens at its heading');
  await button('Reveal phrase').tap();
  assert.match(await book.innerText(), /コロッケを一つください。/);
  await button('Again').tap();
  assert.ok(await book.getByText(/sooner/).isVisible());
  await button('Mandarins').tap();
  assert.equal(await book.getByText(/sooner/).isVisible(), false);
  await button('Reveal phrase').tap();
  assert.ok(await book.getByText('みかんを二つください。').isVisible());
  assert.ok(await book.evaluate(dialog => [...dialog.querySelectorAll('div')].every(d => d.scrollWidth <= d.clientWidth + 1)));
});

test('the proposed save review keeps both of Nell’s drafts until an explicit save', async t => {
  const {button, book, page} = await mount(t, 'betwixt');
  await button('War').click();
  const enlarge = button('Enlarge Timeline');
  assert.equal(await enlarge.innerText(), 'Enlarge Timeline');
  assert.ok(await book.getByText('sample draft', {exact: true}).isVisible());
  await enlarge.click();
  await book.getByRole('img', {name: /War/}).evaluate(image => image.decode());
  await page.keyboard.press('Escape');
  await button('Next spread').click();
  const text = name => book.getByRole('textbox', {name});
  const sheet = text('Character motivation');
  const wiki = text('Wiki motivation');
  await sheet.fill('Bring Moss home');
  await wiki.fill('Stay with Moss');
  await button('Save Wiki').click();
  await button('Use character draft').click();
  assert.equal(await text('Final wording').inputValue(), 'Bring Moss home');
  await button('Keep both drafts').click();
  assert.equal(await wiki.inputValue(), 'Stay with Moss');
  await button('Save character').click();
  await text('Final wording').fill('Stay home with Moss');
  await button('Save final wording').click();
  assert.equal(await sheet.inputValue(), 'Stay home with Moss');
  assert.equal(await wiki.inputValue(), 'Stay home with Moss');
  await button('Previous spread').click();
  assert.equal(await button('War').getAttribute('aria-pressed'), 'true');
});

test('replaying a slow first save only changes the disposable copy', async t => {
  const {button, book} = await mount(t, 'betwixt');
  await button('Next spread').click();
  const wiki = book.getByRole('textbox', {name: 'Wiki motivation'});
  await wiki.fill('A private idea');
  await book.getByText('Two submitted saves').click();
  await button('Queue off').click();
  assert.match(await book.innerText(), /Storage: Bring Moss home/);
  await button('Queue on').click();
  assert.match(await book.innerText(), /Storage: Stay with Moss/);
  assert.equal(await wiki.inputValue(), 'A private idea');
  await button('Save Wiki').click();
  await wiki.fill('A later edit');
  await button('Save Wiki').click();
  assert.match(await book.innerText(), /Storage: A later edit/);
  await button('Queue off').click();
  assert.match(await book.innerText(), /Storage: A private idea/);
  assert.equal(await wiki.inputValue(), 'A later edit');
});
