// Serve the portfolio root. Exercise the public desk contract without loading the 3D viewer.
const {before, after, test} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8891/explore/';
const asset = file => new URL('../worlds/keepsakes/' + file, base).href;
let browser;
before(async () => { browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'msedge'}); });
after(async () => browser?.close());

const button = (page, name) => page.getByRole('button', {name, exact: true});
const click = (page, name) => button(page, name).click();
async function station(t, width = 390) {
  const page = await browser.newPage({viewport:{width,height:844}, hasTouch:true, reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  t.after(async () => { await page.close(); assert.deepEqual(errors, []); });
  await page.addInitScript(() => localStorage.setItem('nv.hatch', 'open'));
  await page.goto(base + '?view=relay');
  await page.locator('#soundings .nv-room').waitFor({timeout:10000});
  page.setDefaultTimeout(3500);
  return page;
}

test('tapping the cassette itself seats it without starting the recorder', async t => {
  const page = await station(t);
  await click(page, 'Blank tapes');
  await page.locator('#soundings .nv-cassette').tap();
  assert.ok(await button(page, 'Record').isVisible(), 'the deck is ready to record');
  await button(page, 'Record').press('Space');
  await page.keyboard.press('Escape');
  assert.match(await button(page, 'Cassette deck').innerText(), /REC/);
  await click(page, 'Blank tapes');
  assert.equal(await page.locator('#soundings .nv-cassette').count(), 0);
  await click(page, 'Return to deck');
  assert.ok(await button(page, 'Stop recording').isVisible());
});

test('a missed drop leaves the cassette loose; sliding it into the bay seats it', async t => {
  const page = await station(t, 1100);
  await click(page, 'Cassette deck');
  await click(page, 'Choose cassette');
  const tape = page.locator('.nv-cassette');
  await tape.dragTo(button(page, '← Desk'));
  assert.ok(await tape.isVisible());
  await tape.dragTo(button(page, 'Insert tape'));
  assert.ok(await button(page, 'Record').isVisible());
  await page.reload();
  await button(page, 'Record').waitFor();
});

test('fine tuning on the receiver moves the scale; the return channel stays put', async t => {
  const page = await station(t);
  await click(page, 'Radio');
  const receiver = page.getByRole('slider', {name:'Receiver'});
  const tx = page.getByRole('slider', {name:'Return channel'});
  await click(page, 'Raise receiver');
  assert.equal(await receiver.inputValue(), '1516');
  assert.equal(await tx.inputValue(), '1515');
  await receiver.press('ArrowRight');
  const wheel = await button(page, 'Lower receiver').boundingBox();
  await page.mouse.move(wheel.x + 22, wheel.y + 44);
  await page.mouse.down();
  await page.mouse.move(wheel.x + 22, wheel.y + 20, {steps:4});
  await page.mouse.up();
  assert.equal(await receiver.inputValue(), '1520');
  assert.equal(await tx.inputValue(), '1515');
  await click(page, '← Desk');
  assert.match(await button(page, 'Radio').innerText(), /152\.0 MHz/);
});

test('the projected frame, duty sheet and filed evidence stay visible at the desk', async t => {
  const page = await station(t, 320);
  await click(page, 'Projector');
  await page.locator('.nv-leaf svg').tap();
  assert.match(await page.locator('.nv-leaf').innerText(), /1992/);
  await click(page, '← Desk');
  assert.match(await button(page, 'Projector').innerText(), /08/);
  await click(page, 'Duty desk');
  await click(page, 'Evening roster');
  await click(page, 'Take to folder');
  await click(page, '← Desk');
  assert.match(await button(page, 'Duty desk').innerText(), /roster/i);
  assert.match(await button(page, 'Folder').innerText(), /1/);
  await click(page, 'Duty desk');
  assert.ok(await button(page, 'In folder').isDisabled());
  assert.ok(await page.locator('.nv-workspace').evaluate(e => e.scrollWidth <= e.clientWidth));
});

test('station reload without saved pages keeps the tuned receiver and filed roster', async t => {
  const page = await station(t);
  await click(page, 'Radio');
  await click(page, 'Raise receiver');
  await click(page, '← Desk');
  await click(page, 'Duty desk');
  await click(page, 'Evening roster');
  await click(page, 'Take to folder');
  await click(page, '← Desk');
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('nv.room.1'));
    delete save.now.pages;
    localStorage.setItem('nv.room.1', JSON.stringify(save));
  });
  await page.reload();
  assert.match(await button(page, 'Radio').innerText(), /151\.6 MHz/);
  await click(page, 'Duty desk');
  await click(page, 'Evening roster');
  assert.ok(await button(page, 'In folder').isDisabled());
});

test('station reload ignores inherited slide labels and malformed pins, keeping valid selections', async t => {
  const page = await station(t);
  await click(page, 'Duty desk');
  await click(page, 'Evening roster');
  await click(page, '← Desk');
  await click(page, 'Island map');
  await click(page, 'B4');
  await click(page, '← Desk');
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('nv.room.1'));
    save.now.pages.slides = 'constructor';
    save.now.pins.push(['C3'], null, 'F9');
    localStorage.setItem('nv.room.1', JSON.stringify(save));
  });
  await page.reload();
  assert.match(await button(page, 'Duty desk').innerText(), /roster/i);
  assert.equal(await button(page, 'Island map').locator('.nv-route-pin').count(), 1);
  await click(page, 'Projector');
  await click(page, 'Next slide');
  await click(page, '← Desk');
  assert.match(await button(page, 'Projector').innerText(), /08/);
});

test('station reload can reopen an older visit with missing desk fields and switch back', async t => {
  const page = await station(t);
  await click(page, 'Blank tapes');
  await page.locator('#soundings .nv-cassette').tap();
  await click(page, '← Desk');
  const older = await page.evaluate(() => JSON.parse(localStorage.getItem('nv.room.1')).now);
  await click(page, 'Projector');
  await click(page, 'Next slide');
  await click(page, '← Desk');
  await page.evaluate(state => {
    const save = JSON.parse(localStorage.getItem('nv.room.1'));
    state.pages = 'old';
    delete state.pins;
    delete state.messages;
    save.past.push(null, {label:'Earlier', state});
    localStorage.setItem('nv.room.1', JSON.stringify(save));
  }, older);
  await page.reload();
  await click(page, 'Past visits');
  await click(page, 'Open Earlier · 0 filed items');
  assert.equal(await button(page, 'Cassette deck').getAttribute('aria-description'), 'Tape 01');
  await click(page, 'Island map');
  await click(page, 'A1');
  await click(page, '← Desk');
  await click(page, 'Duty desk');
  await click(page, '← Desk');
  await click(page, 'Past visits');
  await click(page, 'Open In progress · 0 filed items');
  assert.match(await button(page, 'Projector').innerText(), /08/);
});

test('station reload without visit history keeps the inbox despite an invalid tool and table preview', async t => {
  const page = await station(t);
  await click(page, 'Terminal');
  await page.getByLabel('Map square').fill('B4');
  await click(page, 'Report distress call');
  await click(page, '← Desk');
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('nv.room.1'));
    delete save.past;
    save.now.tool = '__proto__';
    save.now.bench = {table:{papers:null}};
    save.now.pins = 'B4';
    localStorage.setItem('nv.room.1', JSON.stringify(save));
  });
  await page.reload();
  assert.match(await button(page, 'Terminal').innerText(), /INBOX/);
  await click(page, 'Terminal');
  assert.match(await page.locator('[data-reply]').innerText(), /old ferry landing/);
  await click(page, 'Print reply');
  await click(page, '← Desk');
  await click(page, 'Light table');
  await click(page, 'Place copy');
  assert.ok(await button(page, 'Sliding guides').isVisible());
});

const open = (page, tool) => page.evaluate(tool => window.desk.go(tool), tool);
const restore = page => page.evaluate(() => {
  window.desk.state = JSON.parse(window.saved);
  window.draw();
});
const add = async (page, label) => {
  await page.getByLabel('From folder', {exact: true}).selectOption({label});
  await click(page, 'Place copy');
};
async function fixture(t, width = 1024) {
  const page = await browser.newPage({viewport: {width, height: 900}, hasTouch: true});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  t.after(async () => { await page.close(); assert.deepEqual(errors, []); });
  page.setDefaultTimeout(2500);
  await page.setContent(`<style>* {box-sizing:border-box} body {font:16px sans-serif}</style>
    <div id="soundings"><div class="nv-toolbody"></div><div id="folder"></div></div>`);
  for (const file of ['workbench.css', 'workbench.js']) {
    const response = await page.request.get(asset(file));
    if (!response.ok()) continue;
    if (file.endsWith('.css')) await page.addStyleTag({content: await response.text()});
    else await page.addScriptTag({content: await response.text()});
  }
  await page.evaluate(() => {
    window.desk = {
      state: {tool: 'table', items: [
        {id: 'a', title: 'Ledger', text: '14:00\nNorth pier\n<em>tide</em>'},
        {id: 'b', title: 'Carbon', text: 'Phone log\nWind NW'}
      ]},
      save() { window.saved = JSON.stringify(this.state); },
      go(tool) { this.state.tool = tool; this.save(); window.draw(); },
      openSource(id) { window.opened = id; }
    };
    window.draw = () => window.NVWorkbench?.mount(document.querySelector('.nv-toolbody'), window.desk);
    window.draw();
  });
  return page;
}

test('loose papers move, stack and turn on the glass; restore, read and remove without losing originals', async t => {
  const page = await fixture(t);
  assert.equal(await button(page, 'Place copy').count(), 1, 'light table accepts a folder item');
  await add(page, 'Ledger');
  await add(page, 'Carbon');
  const paper = button(page, 'Move Carbon');
  const start = await paper.boundingBox();
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(start.x + start.width / 2 - 110, start.y + start.height / 2 + 38, {steps: 5});
  await page.mouse.up();
  const moved = await paper.boundingBox();
  assert.ok(moved.x < start.x - 100 && moved.y > start.y + 30);
  await paper.press('ArrowRight');
  assert.ok((await paper.boundingBox()).x > moved.x);
  await click(page, 'Turn right');
  const turned = await paper.boundingBox();
  assert.ok(turned.width > start.width);
  await restore(page);
  assert.deepEqual(await paper.boundingBox(), turned);
  await page.getByLabel('Top paper').selectOption({label: 'Ledger'});
  await click(page, 'Lift');
  assert.equal(await button(page, 'Move Ledger').isVisible(), false);
  await click(page, 'Lower');
  await click(page, 'Read');
  assert.ok(await page.getByText('<em>tide</em>', {exact: false}).isVisible());
  assert.equal(await page.locator('em').count(), 0);
  await click(page, 'Put back');
  await click(page, 'Remove copy');
  assert.equal(await button(page, 'Move Ledger').count(), 0);
  assert.equal(await page.evaluate(() => window.desk.state.items.length), 2);
  await page.setViewportSize({width: 320, height: 750});
  await paper.tap();
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
});

async function archive(page) {
  await page.addStyleTag({url: asset('records.css')});
  await page.addScriptTag({url: asset('records.js')});
  await page.evaluate(() => {
    for (const doc of ['plan', 'revision']) window.desk.state.items.push({id: 'file-' + doc, title: doc, doc});
    window.draw();
  });
}

test('registration pins seat two drawings with a common origin; guides and alignment survive a resize and reload', async t => {
  const page = await fixture(t);
  await archive(page);
  await add(page, 'Ledger');
  assert.equal(await button(page, 'Seat on pins').count(), 0);
  for (const name of ['plan', 'revision']) {
    await add(page, name);
    await click(page, 'Turn left');
    assert.equal(await button(page, 'Seat on pins').count(), 1, 'drawing has a registration action');
    await click(page, 'Seat on pins');
  }
  await click(page, 'Sliding guides');
  await page.getByLabel('Vertical guide').press('ArrowRight');
  await page.setViewportSize({width: 320, height: 740});
  await restore(page);
  assert.equal(await page.getByLabel('Vertical guide').inputValue(), '51');
  const drawing = name => button(page, 'Move ' + name).locator('svg[role="img"]').boundingBox();
  const plan = await drawing('plan');
  assert.ok(plan.width > 80);
  assert.deepEqual(plan, await drawing('revision'));
  await click(page, 'Lift');
  assert.ok(await button(page, 'Move plan').isVisible());
});

// Compare the exposed area, not shadows or the desk under its fractional edge.
// Chromium can round composited channels differently on different backgrounds.
async function pixels(page, image) {
  const style = await image.getAttribute('style');
  await image.evaluate(node => {
    Object.assign(node.style, {position: 'fixed', left: '0', top: '0', width: '300px', maxWidth: 'none', zIndex: '99'});
  });
  const {height} = await image.boundingBox();
  const png = await page.screenshot({clip: {x: 1, y: 1, width: 298, height: Math.floor(height) - 2}});
  await image.evaluate((node, style) => node.setAttribute('style', style || ''), style);
  return png.toString('base64');
}
async function sameImage(page, before, after) {
  const error = await page.evaluate(async sources => {
    const [a, b] = await Promise.all(sources.map(async source => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + source;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.width; canvas.height = img.height;
      const context = canvas.getContext('2d');
      context.drawImage(img, 0, 0);
      return context.getImageData(0, 0, img.width, img.height).data;
    }));
    if (a.length !== b.length) return 255;
    return a.reduce((sum, channel, i) => sum + Math.abs(channel - b[i]), 0) / a.length;
  }, [before, after]);
  assert.ok(error < 0.25, `saved print diverged from framing: ${error} mean channel error`);
}
async function photograph(page) {
  await click(page, 'Take photograph');
  const print = await page.evaluate(() => {
    const item = JSON.parse(window.saved).items.at(-1);
    window.NVWorkbench.show(document.querySelector('#folder'), item);
    return item;
  });
  assert.ok(print.id && print.title && print.photo);
  assert.equal(await page.locator('#folder :is(button,input,select,textarea)').count(), 0);
  return print;
}

test('camera keeps the framing, returns to the exact archive source and can reframe a print', async t => {
  const page = await fixture(t, 420);
  await archive(page);
  await page.evaluate(() => { window.desk.state.subject = 'file-revision'; });
  await open(page, 'camera');
  assert.equal(await button(page, 'Take photograph').count(), 1, 'camera shutter is available');
  const finder = page.getByRole('img', {name: 'Viewfinder'});
  const full = await pixels(page, finder);
  await page.getByLabel('Zoom').press('End');
  await page.getByLabel('Across').press('Home');
  await page.getByLabel('Down', {exact: true}).press('End');
  const crop = await pixels(page, finder);
  assert.notEqual(crop, full);
  await restore(page);
  await sameImage(page, crop, await pixels(page, finder));
  const print = await photograph(page);
  const displayed = page.locator('#folder').getByRole('img', {name: print.title});
  await sameImage(page, crop, await pixels(page, displayed));
  await click(page, 'Turn over');
  await click(page, 'revision');
  assert.equal(await page.evaluate(() => window.opened), 'revision');
  await page.evaluate(id => { window.desk.state.subject = id; }, print.id);
  await open(page, 'camera');
  await page.getByLabel('Zoom').press('PageUp');
  const second = await photograph(page);
  assert.notEqual(second.id, print.id);
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
});

test('photograph of a comparison preserves the two papers, their overlap and their original text', async t => {
  const page = await fixture(t);
  await add(page, 'Ledger');
  await add(page, 'Carbon');
  await button(page, 'Move Carbon').press('Shift+ArrowLeft');
  await click(page, 'Turn right');
  await click(page, 'Photograph table');
  assert.equal(await page.evaluate(() => window.desk.state.subject), 'table');
  const shot = await photograph(page);
  const image = page.locator('#folder').getByRole('img', {name: shot.title});
  const before = await pixels(page, image);
  await open(page, 'table');
  await click(page, 'Remove copy');
  await page.evaluate(() => {
    window.desk.state.items[0].text = 'new text';
    window.desk.save();
  });
  await restore(page);
  await page.evaluate(() => window.NVWorkbench.show(document.querySelector('#folder'), window.desk.state.items.at(-1)));
  await sameImage(page, before, await pixels(page, image));
  assert.match(await page.locator('#folder').textContent(), /North pier/);
  assert.match(await page.locator('#folder').textContent(), /Wind NW/);
  await add(page, shot.title);
  await click(page, 'Read');
  await click(page, 'Turn over');
  await click(page, 'Light table');
  assert.ok(await page.getByText(/Wind NW/).first().isVisible());
});

test('sheet under an arrangement preserves positions; copies can be removed independently; drafts stay local', async t => {
  const page = await fixture(t);
  await add(page, 'Ledger');
  await add(page, 'Carbon');
  await click(page, 'Turn left');
  const original = await button(page, 'Move Carbon').boundingBox();
  assert.equal(await button(page, 'Slide sheet under').count(), 1);
  await click(page, 'Slide sheet under');
  assert.equal(await page.evaluate(() => window.desk.state.tool), 'case');
  const copy = await button(page, 'Move Carbon').boundingBox();
  assert.equal(copy.width, original.width);
  assert.equal(copy.x, original.x);
  await page.getByLabel('Observations').fill('First <b>reading</b>');
  await click(page, 'New sheet');
  await add(page, 'Carbon');
  await click(page, 'Remove copy');
  assert.equal(await button(page, 'Move Carbon').count(), 0);
  await page.getByLabel('Working section').selectOption({label: 'Sheet 1'});
  assert.ok(await button(page, 'Move Carbon').isVisible());
  await click(page, 'Leave at station');
  await restore(page);
  assert.ok(await page.getByText('Filed at station', {exact: true}).isVisible());
  assert.equal(await button(page, 'Submission 1').count(), 0);
  await click(page, 'Continue working');
  assert.equal(await page.getByLabel('Observations').inputValue(), 'First <b>reading</b>');
  await open(page, 'table');
  assert.deepEqual(await button(page, 'Move Carbon').boundingBox(), original);
  assert.equal(await page.evaluate(() => window.desk.state.items.length), 2);
});

test('a clip alone can go with a request; a supplement retains its own writing and never edits the first receipt', async t => {
  const page = await fixture(t, 320);
  await open(page, 'case');
  assert.equal(await button(page, 'New clip').count(), 1);
  await click(page, 'New clip');
  await add(page, 'Carbon');
  await add(page, 'Ledger');
  await click(page, 'Unclip Ledger');
  await click(page, 'Request investigation');
  await click(page, 'Keep working');
  assert.equal(await button(page, 'Submission 1').count(), 0);
  await click(page, 'Request investigation');
  await click(page, 'Send request');
  const receipt = page.getByRole('status');
  const first = await receipt.textContent();
  assert.match(first, /^Received · Case no\. [0-9-]+$/);
  await page.evaluate(() => { window.desk.state.items[1].text = 'New reading'; });
  await click(page, 'New sheet');
  await page.getByLabel('Observations').fill('Look again <script>bad()</script>');
  await add(page, 'Ledger');
  await restore(page);
  await click(page, 'Add findings');
  await click(page, 'Send supplement');
  assert.equal(await receipt.textContent(), first);
  await restore(page);
  assert.deepEqual(await page.getByRole('button', {name: /^Submission/}).allTextContents(), ['Submission 1', 'Submission 2']);
  await click(page, 'Submission 1');
  assert.equal(await page.getByText(/Look again/).count(), 0);
  assert.equal(await button(page, 'Read Ledger').count(), 0);
  await click(page, 'Read Carbon');
  assert.ok(await page.getByText(/Wind NW/).isVisible());
  await click(page, 'Put back');
  await click(page, 'Back to file');
  await click(page, 'Submission 2');
  assert.ok(await page.getByText('Look again <script>bad()</script>').isVisible());
  assert.equal(await button(page, 'Read Carbon').count(), 0);
  assert.equal(await button(page, 'Remove copy').count(), 0);
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
});

test('the reader magnifies lettering without changing the paper; attaching a framed print makes a sheet, not a new table', async t => {
  const page = await fixture(t, 320);
  await add(page, 'Ledger');
  await click(page, 'Read');
  const letterHeight = () => page.getByText('Ledger', {exact: true}).evaluate(node => {
    const range = document.createRange();
    range.selectNodeContents(node);
    return range.getBoundingClientRect().height;
  });
  const initial = await letterHeight();
  await page.getByLabel('Magnify').press('End');
  assert.ok(initial > 8 && await letterHeight() > initial * 2, 'reader enlarges the letters');
  await click(page, 'Put back');
  await click(page, 'Photograph table');
  await page.getByLabel('Zoom').press('PageUp');
  const print = await photograph(page);
  await click(page, 'Attach print');
  assert.ok(await button(page, 'Move ' + print.title).isVisible());
  assert.equal(await button(page, 'Move Ledger').count(), 0);
  await click(page, 'Request investigation');
  await click(page, 'Send request');
  await click(page, 'Submission 1');
  await click(page, 'Read ' + print.title);
  await click(page, 'Turn over');
  await click(page, 'Light table');
  assert.ok(await page.locator('.nv-toolbody').getByText(/North pier/).isVisible());
  await open(page, 'table');
  assert.ok(await button(page, 'Move Ledger').isVisible());
  assert.equal(await button(page, 'Move ' + print.title).count(), 0);
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
});

test('the shutter adds each new print to the camera choices; dragging the zoomed finder persists the new framing', async t => {
  const page = await fixture(t, 570);
  await page.evaluate(() => { window.desk.state.subject = 'a'; });
  await open(page, 'camera');
  await page.getByLabel('Zoom').press('PageUp');
  const finder = page.getByRole('img', {name: 'Viewfinder'});
  const {x, y, width, height} = await finder.boundingBox();
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width, y, {steps: 4});
  await page.mouse.up();
  await restore(page);
  assert.equal(await page.getByLabel('Across').inputValue(), '0');
  assert.equal(await page.getByLabel('Down', {exact: true}).inputValue(), '100');
  const print = await photograph(page);
  const subjects = page.getByLabel('Subject', {exact: true});
  assert.ok((await subjects.locator('option').allTextContents()).includes(print.title));
  await subjects.selectOption({label: print.title});
  assert.equal(await page.evaluate(() => window.desk.state.subject), print.id);
  assert.equal(await page.getByLabel('Zoom').inputValue(), '100');
  await click(page, 'Read print');
  await click(page, 'Turn over');
  await click(page, 'Ledger');
  assert.ok(await page.locator('.nv-toolbody').getByText(/North pier/).isVisible());
});

test('photographing a bound archive page files only the print and keeps its original source', async t => {
  const page = await fixture(t, 320);
  await archive(page);
  await page.evaluate(() => {
    // A record passed directly by the archive is not necessarily in the folder.
    window.desk.state.items = [];
    window.desk.state.original = {id: 'bound-road', title: 'Roads · Volume 1', doc: 'road'};
    window.desk.state.subject = 'bound-road';
  });
  await open(page, 'camera');
  assert.equal(await button(page, 'Take photograph').count(), 1);
  await photograph(page);
  assert.equal(await page.evaluate(() => window.desk.state.items.length), 1);
  await page.evaluate(() => { window.desk.state.original = null; });
  await click(page, 'Turn over');
  await click(page, 'Roads · Volume 1');
  assert.equal(await page.evaluate(() => window.opened), 'road');
});
