const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8843/explore/';
let browser;
before(async () => {
  browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL, args:['--enable-unsafe-swiftshader']});
});
after(() => browser?.close());

async function visit(t, live, width, height) {
  const page = await browser.newPage({viewport:{width,height}, hasTouch:true, reducedMotion:'reduce'});
  t.after(() => page.close());
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  t.after(() => assert.deepEqual(errors, []));
  if (!live) await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(kind,...args) {
      return /webgl/.test(kind) ? null : get.call(this,kind,...args);
    };
  });
  return page;
}

async function holdTools(page, id, fail=false) {
  const gate = Promise.withResolvers();
  await page.route(`**/visits/${id}.js`, async route => {
    await gate.promise;
    return fail ? route.abort() : route.continue();
  });
  return gate.resolve;
}

test('delayed Doodle-Do tools keep the book focused after returning from the reader', async t => {
  const page = await visit(t, false, 390, 844);
  const release = await holdTools(page, 'planet');
  const book = page.getByRole('button',{name:'Read the Doodle-Do book'});
  const title = page.getByRole('dialog',{name:'Project books'}).getByRole('heading',{name:'Doodle-Do',exact:true});
  try {
    await page.goto(base);
    await page.locator('[data-to=library]').click();
    await page.locator('.nv-cover[data-volume=planet]').click();
    await page.locator('.nv-portal').click();
    await page.locator('body[data-screen=planet]').waitFor();
    await book.press('Enter');
    await title.waitFor();
    await page.keyboard.press('Escape');
    assert.ok(await book.evaluate(el=>el===document.activeElement), 'Escape returns focus to the book');
    assert.equal(await page.locator('.planet-easel').count(),0);
  } finally {release();}
  await page.locator('.planet-easel').waitFor();
  assert.ok(await book.evaluate(el=>el===document.activeElement), 'mounting the easel keeps focus on the book');
  await page.keyboard.press('Enter');
  await title.waitFor();
});

test('delayed Doodle-Do tools keep the live book focusable while the reader pauses the scene', async t => {
  const page=await visit(t,true,1280,720);
  const release=await holdTools(page,'planet');
  const title=page.getByRole('dialog',{name:'Project books'}).getByRole('heading',{name:'Doodle-Do',exact:true});
  try {
    await page.goto(base+'?view=doodle-do',{waitUntil:'domcontentloaded'});
    await page.locator('body.immersive .passage').waitFor();
    for (const key of 'ddd') await page.keyboard.press(key);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await page.touchscreen.tap(210,594);
    await title.waitFor();
  } finally {release();}
  await page.locator('.planet-easel').waitFor({state:'attached'});
  assert.ok(await title.evaluate(el=>el===document.activeElement));
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>document.activeElement.ariaLabel),'Read the Doodle-Do book');
  await page.keyboard.press('Enter');
  await title.waitFor();
});

for (const fail of [false,true]) test(`delayed PopEngine tools keep the chart focused on ${fail?'failure':'mount'}`, async t => {
  const page = await visit(t, false, 940, 660);
  const release = await holdTools(page, 'popengine', fail);
  const chart = page.getByRole('button',{name:'Return to star chart'});
  try {
    await page.goto(base+'?view=popengine',{waitUntil:'domcontentloaded'});
    await chart.focus();
  } finally {release();}
  await page.getByRole('button',{name:fail?'Move the show':/Plan the show/}).waitFor();
  assert.ok(await chart.evaluate(el=>el===document.activeElement));
  await page.keyboard.press('Enter');
  await page.locator('#pins [data-to=popengine]').waitFor();
});

test('delayed renshuu tools do not take focus from an open book', async t => {
  const page = await visit(t, false, 390, 844);
  const release = await holdTools(page, 'renshuu');
  const title = page.getByRole('dialog',{name:'Project books'}).getByRole('heading',{name:'renshuu',exact:true});
  try {
    await page.goto(base+'?view=renshuu',{waitUntil:'domcontentloaded'});
    await page.getByRole('button',{name:'Read the renshuu book'}).press('Enter');
    await title.waitFor();
    assert.ok(await title.evaluate(el=>el===document.activeElement));
  } finally {release();}
  await page.locator('.rn-charm').waitFor();
  assert.ok(await title.evaluate(el=>el===document.activeElement));
});

// Turn until the lower cover meets the telescope's projected edge. On a short
// screen choose an angle where the book is drawn directly on the canvas.
for (const [view,id,name,edge,lens,cover,smallLens] of [
  ['renshuu','renshuu','renshuu',[269,690],[299,632],[201,282],[218,268]],
  ['doodle-do','planet','Doodle-Do',[218,594],[230,541],[130,249],[143,236]]
]) for (const [surface,width,height,turns,bookPoint,chartPoint] of [
  ['projected',1280,720,id==='renshuu'?'dd':'ddd',edge,lens],
  ['canvas',480,320,id==='renshuu'?'d':'dd',cover,smallLens]
]) test(`${name} shelf: the visible book and telescope keep their actions and focus (${surface})`, async t => {
  const page=await visit(t,true,width,height);
  const url=base+'?view='+view;
  await page.goto(url);
  await page.locator(id==='planet'?'body.immersive .planet-easel':'body.immersive .rn-charm').waitFor();
  for (const key of turns) await page.keyboard.press(key);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const book=page.getByRole('button',{name:`Read the ${name} book`});
  const title=page.getByRole('dialog',{name:'Project books'}).getByRole('heading',{name,exact:true});
  for (const input of ['touch','mouse']) {
    if (input==='touch') await page.touchscreen.tap(...bookPoint);
    else await page.mouse.click(...bookPoint);
    assert.equal(page.url(),url,`${input} on the cover at ${bookPoint} must not leave for the chart`);
    await title.waitFor();
    await page.keyboard.press('Escape');
    assert.ok(await book.evaluate(el=>el===document.activeElement),`${input} returns focus to the book`);
    await page.keyboard.press('Enter');
    await title.waitFor();
    await page.keyboard.press('Escape');
  }
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.ariaLabel),'Return to star chart');
  await page.touchscreen.tap(...chartPoint);
  const star=page.locator(`#pins [data-to=${id}]`);
  await star.waitFor();
  assert.ok(await star.evaluate(el=>el===document.activeElement),'one tap returns to the same star');
});

test('renshuu shelf: touch adjustment must not move an exposed cover tap onto the bag', async t => {
  const page=await visit(t,true,480,320);
  await page.goto(base+'?view=renshuu');
  await page.locator('body.immersive .rn-charm').waitFor();
  for (const key of 'dd') await page.keyboard.press(key);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await page.touchscreen.tap(62,300);
  assert.equal(await page.getByRole('dialog').getAttribute('aria-label'),'Project books');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>document.activeElement.ariaLabel),'Read the renshuu book');
  // The bag covers the left edge of the book and must still take the tap.
  await page.touchscreen.tap(56,300);
  await page.getByRole('dialog',{name:'Shoulder bag'}).waitFor();
});

test('the book stays here, the telescope takes you back to the same star', async t => {
  const page = await visit(t, false, 390, 844);
  // The perch must remain usable even if the richer local activity fails to load.
  await page.route('**/visits/planet.js', route => route.abort());
  await page.goto(base+'?view=doodle-do');
  const book = page.getByRole('button',{name:'Read the Doodle-Do book',exact:true});
  const chart = page.getByRole('button',{name:'Return to star chart',exact:true});
  await chart.waitFor();
  await book.tap();
  const reader = page.getByRole('dialog',{name:'Project books'});
  await reader.getByRole('heading',{name:'Doodle-Do',exact:true}).waitFor();
  await page.keyboard.press('Escape');
  await reader.waitFor({state:'hidden'});
  assert.equal(new URL(page.url()).searchParams.get('view'),'doodle-do');
  assert.ok(await book.evaluate(el=>el===document.activeElement));
  await chart.press('Enter');
  await page.locator('#pins [data-to=planet]').waitFor();
  assert.equal(new URL(page.url()).searchParams.get('view'),'chart');
  assert.ok(await page.locator('#pins [data-to=planet]').evaluate(el=>el===document.activeElement));
});

test('a touch reader can leave SoilSense while the book is still downloading', async t => {
  const page = await visit(t, false, 360, 740);
  const script = '**/keepsakes/books.js';
  const gate = Promise.withResolvers();
  await page.route(script, async route => {await gate.promise; return route.continue();});
  await page.goto(base+'?view=soilsense');
  const book = page.getByRole('button',{name:'Read the SoilSense book'});
  const reader = page.getByRole('dialog',{name:'Project books'});
  const close = reader.getByRole('button',{name:'Close',exact:true});
  const star = page.locator('#pins [data-to=soilsense]');
  try {
    const loading = page.waitForRequest(script);
    await book.tap();
    await loading;
    await reader.getByText('Opening the shelf…').waitFor();
    assert.ok(await close.isVisible(), 'Close must be available before the download finishes');
    assert.ok(await close.evaluate(el=>el===document.activeElement));
    await close.tap();
    assert.ok(await book.evaluate(el=>el===document.activeElement));
    await page.getByRole('button',{name:'Return to star chart'}).tap();
    await star.waitFor();
  } finally {gate.resolve();}
  await page.waitForLoadState('networkidle');
  assert.equal(await reader.isVisible(),false);
  assert.ok(await star.evaluate(el=>el===document.activeElement));
});

test('reopening a pending book keeps the current reader focused through failure and retry', async t => {
  const page = await visit(t, false, 360, 740);
  const script = '**/keepsakes/books.js';
  const failure = Promise.withResolvers(), retry = Promise.withResolvers();
  let downloads = 0;
  await page.route(script, async route => {
    if (++downloads===1) {await failure.promise; return route.abort();}
    await retry.promise;
    return route.continue();
  });
  await page.goto(base+'?view=soilsense');
  const book = page.getByRole('button',{name:'Read the SoilSense book'});
  const reader = page.getByRole('dialog',{name:'Project books'});
  const close = reader.getByRole('button',{name:'Close',exact:true});
  async function reopenDuringDownload() {
    const loading = page.waitForRequest(script);
    await book.tap();
    await loading;
    assert.ok(await close.isVisible(), 'The pending reader needs a touch exit');
    await close.tap();
    await book.tap();
    await reader.getByText('Opening the shelf…').waitFor();
  }
  try {
    await reopenDuringDownload();
    failure.resolve();
    await reader.getByText(/Couldn’t open the shelf/).waitFor();
    assert.ok(await close.evaluate(el=>el===document.activeElement));
    await close.tap();
    await reopenDuringDownload();
    retry.resolve();
    const title = reader.getByRole('heading',{name:'SoilSense',exact:true});
    await title.waitFor();
    assert.ok(await title.evaluate(el=>el===document.activeElement));
    assert.equal(downloads,2);
    await close.tap();
    assert.ok(await book.evaluate(el=>el===document.activeElement));
  } finally {failure.resolve(); retry.resolve();}
});

test('an empty activity response leaves a working tour and is retried on a second visit', async t => {
  const page=await visit(t,false,940,660);
  let downloads=0;
  await page.route('**/visits/popengine.js',route=>{
    downloads++;
    return route.fulfill({status:200,contentType:'text/javascript',body:''});
  });
  await page.goto(base+'?view=popengine');
  await page.getByRole('button',{name:'Move the show'}).click();
  await page.getByRole('button',{name:'Private venue'}).click();
  assert.match(await page.locator('#trial output').innerText(),/assembly approval/);
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Return to star chart'}).click();
  await page.locator('#pins [data-to=popengine]').press('Enter');
  await page.getByRole('button',{name:'Move the show'}).waitFor();
  assert.equal(downloads,2);
});

test('a tap before the activity arrives cannot open the wrong tour or replace an open book', async t => {
  const page=await visit(t,false,1280,720);
  let release;
  const held=new Promise(resolve=>{release=resolve;});
  await page.route('**/visits/popengine.js',async route=>{await held;await route.abort();});
  await page.goto(base+'?view=popengine',{waitUntil:'domcontentloaded'});
  try {
    await page.waitForFunction(()=>document.querySelector('#art').naturalWidth>0);
    await page.touchscreen.tap(294,555);
    assert.equal(await page.locator('#sheet-title').count(),0);
    await page.getByRole('button',{name:'Read the PopEngine book'}).tap();
    await page.getByRole('dialog',{name:'Project books'}).getByRole('heading',{name:'PopEngine',exact:true}).waitFor();
  } finally {release();}
  await page.waitForLoadState('networkidle');
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Move the show'}).waitFor();
  assert.equal(await page.locator('#sheet-title').count(),0);
});

test('a reader can cancel the move into the picture and try again from the same page', async t => {
  const page = await visit(t, false, 1080, 700);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(base);
  await page.locator('[data-to=library]').click();
  await page.locator('.nv-cover[data-volume=popengine]').click();
  await page.locator('.nv-books:not(.nv-moving) .nv-binding:not([inert])').waitFor();
  const illustration = page.getByRole('button',{name:'Visit the planning studio'});
  await illustration.press('Enter');
  await page.keyboard.press('Escape');
  assert.equal(await illustration.isVisible(),true);
  assert.equal(new URL(page.url()).searchParams.get('view'),null);
  await illustration.press('Enter');
  await page.getByRole('button',{name:'Return to star chart'}).waitFor();
  assert.equal(new URL(page.url()).searchParams.get('view'),'popengine');
});

test('world jackets use the shelf titles, emblems, cloth and miniature scenes', async t => {
  const page = await visit(t, true, 1280, 760);
  await page.goto(base);
  await page.locator('[data-to=library]').click();
  await page.locator('.nv-cover').first().waitFor();
  const jackets = await page.locator('.nv-cover').evaluateAll(async spines => {
    const results = [];
    for (const spine of spines) {
      const id = spine.dataset.volume;
      const title = spine.querySelector('.nv-name').firstChild.textContent.trim();
      const perch = NVPerch(id, title, {});
      const art = perch.querySelector('[data-book] canvas');
      if (!art) return [];
      await art.ready;
      const {cloth, trim, emblem, title: printed} = NVPerch.covers[id];
      const css = getComputedStyle(spine);
      results.push([id, printed === title, cloth === css.getPropertyValue('--cloth').trim(),
        trim === css.getPropertyValue('--trim').trim(), emblem === spine.querySelector('svg path').getAttribute('d'),
        art.dataset.image === spine.querySelector('img').src]);
    }
    return results;
  });
  assert.deepEqual(jackets, ['planet','soilsense','popengine','renshuu','betwixt'].map(id => [id,true,true,true,true,true]));
});

test('the same book illustrations load outside the main viewer’s base directory', async t => {
  const page = await visit(t, false, 960, 700);
  await page.goto(base);
  await page.locator('[data-to=library]').click();
  const reader = page.getByRole('dialog',{name:'Project books'});
  await reader.locator('[data-volume=betwixt]').waitFor();
  // Wellspring embeds the same reader from /explore/, not /worlds/.
  await page.evaluate(()=>document.querySelector('base').remove());
  await reader.locator('[data-volume=betwixt]').click();
  for (const draft of ['Truce','War']) {
    await reader.getByRole('button',{name:draft,exact:true}).click();
    const image = reader.getByRole('img',{name:`${draft} · Timeline of a sample draft`});
    assert.ok(await image.evaluate(el=>new URL(el.src).pathname.includes('/worlds/assets/night/')));
    await image.evaluate(el=>el.decode());
  }
});

for (const live of [false,true]) test(`all four main-viewer books open in place, then return to the right star (${live?'3D':'illustrated'})`, async t => {
  const page=await visit(t,live,live?1280:390,live?760:844);
  await page.goto(base+'?view=chart');
  for (const [id,name] of [['planet','Doodle-Do'],['soilsense','SoilSense'],['popengine','PopEngine'],['renshuu','renshuu']]) {
    const star=page.locator(`#pins [data-to=${id}]`);
    await star.press('Enter');
    await page.locator(live?'body.immersive .passage':'body[data-graphics-error] #retry-3d').waitFor({timeout:15000});
    await page.getByRole('button',{name:{planet:/Paint at the easel/,soilsense:/Earth: visit/i,popengine:/Plan the show/,renshuu:/Open shoulder bag/}[id]}).waitFor();
    const blocked = await page.locator('.passage button:visible,#turn button:visible').evaluateAll(buttons=>buttons.filter(b=>{
      const r=b.getBoundingClientRect();
      return !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }).map(b=>b.getAttribute('aria-label')));
    assert.deepEqual(blocked,[],`${id}: camera controls clear of props`);
    const location=page.url();
    assert.equal(await page.locator('#visit-caption').isVisible(),false,`${id}: no floating action bar`);
    assert.equal(await page.locator('#back').isVisible(),false,`${id}: no duplicate return button`);
    const book=page.getByRole('button',{name:`Read the ${name} book`,exact:true});
    const chart=page.getByRole('button',{name:'Return to star chart',exact:true});
    await book.tap();
    const reader=page.getByRole('dialog',{name:'Project books'});
    await reader.getByRole('heading',{name,exact:true}).waitFor();
    await page.keyboard.press('Escape');
    assert.equal(page.url(),location);
    assert.ok(await book.evaluate(el=>document.activeElement===el),`${id}: return to book`);
    await page.keyboard.press('h');
    assert.equal(await chart.isVisible(),false);
    await page.keyboard.press('Escape');
    await chart.tap();
    await star.waitFor();
    assert.equal(await page.locator('.nv-perch').count(),0);
    assert.ok(await star.evaluate(el=>document.activeElement===el),`${id}: return to star`);
  }
});
