// Serve the repo and run: node --test tests/night-visits/navigation.cjs (requires Playwright).
// Set NIGHT_VISITS_LIVE=1 for the same journeys in 3D rather than illustrated mode.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = new URL(process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8894/explore/');
let browser;
before(async () => { browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || undefined}); });
after(async () => { await browser?.close(); });
async function open(t, path, options = {}) {
  const { live = process.env.NIGHT_VISITS_LIVE === '1', ...contextOptions } = options;
  const context = await browser.newContext(contextOptions);
  t.after(() => context.close());
  if (!live) await context.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind.includes('webgl') ? null : get.call(this, kind, ...args);
    };
  });
  const p = await context.newPage();
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on('pageerror', err => errors.push(err.message));
  t.after(() => assert.deepEqual(errors, []));
  await p.goto(new URL(path, base).href);
  if (live) await p.waitForFunction(() => document.body.classList.contains('immersive'), undefined, {timeout:5000});
  return p;
}
const pin = (p, id) => p.locator(`[data-to="${id}"]`);
const active = p => p.evaluate(() => document.activeElement.dataset.to || document.activeElement.id || document.activeElement.className);
const view = p => new URL(p.url()).searchParams.get('view');
const title = p => p.locator('#title').innerText();
test('delayed 3D startup does not steal focus from the illustrated chart', async t => {
  const p = await browser.newPage();
  t.after(()=>p.close());
  const gate = Promise.withResolvers();
  await p.route('**/vendor/three.min.js', async route => {
    await gate.promise; await route.continue();
  });
  const requested = p.waitForRequest('**/vendor/three.min.js', {timeout:5000});
  await p.goto(new URL('?view=chart',base).href,{waitUntil:'domcontentloaded'});
  await requested;
  await pin(p,'planet').focus();
  await p.keyboard.press('Tab');
  assert.equal(await active(p),'soilsense');
  const loaded = p.waitForResponse('**/observatory.js');
  gate.resolve(); await (await loaded).finished();
  await p.waitForLoadState('load');
  assert.equal(await active(p),'soilsense');
});
test('browser Back from the attic restores its telescope control; Forward restores Explore', async t => {
  const p = await open(t, '?view=chart');
  await p.getByRole('button',{name:/Jason Zeng.*About.*résumé/}).click();
  assert.equal(await title(p),'The attic');
  assert.equal(await active(p),'explore');
  await p.goBack();
  assert.equal(await active(p),'leave-telescope');
  await p.goForward();
  assert.equal(await active(p),'explore');
});
test('legacy house bookmark resolves to the attic without adding a redirect to history', async t => {
  const p = await open(t, '?view=chart');
  await p.goto(new URL('../worlds/index.html?source=bookmark#house/home',base).href);
  await p.waitForURL('**/explore/**');
  assert.equal(view(p), 'attic');
  assert.equal(new URL(p.url()).searchParams.get('source'), 'bookmark');
  assert.equal(new URL(p.url()).hash, '');
  assert.equal(await title(p), 'The attic');
  await p.goBack();
  assert.equal(await title(p), 'Through the telescope');
});
test('old Skills links resolve to the chart without an extra history entry', async t => {
  for (const path of ['?view=skills&source=bookmark','?source=bookmark#atlas/skills','?source=bookmark#house/skills']) {
    const p = await open(t, path, {reducedMotion:'reduce'});
    assert.equal(view(p),'chart');
    assert.equal(new URL(p.url()).searchParams.get('source'),'bookmark');
    assert.equal(new URL(p.url()).hash,'');
    assert.equal(await p.locator('#pins button').count(),5);
    assert.equal(await p.locator('[data-to=skills],#belt').count(),0);
    await pin(p,'popengine').press('Enter');
    await p.goBack();
    assert.equal(view(p),'chart');
    assert.equal(await active(p),'popengine');
    await p.keyboard.press('Escape');
    assert.equal(await active(p),'explore');
  }
});
test('keyboard details and Escape make the source usable in the activation event', async t => {
  const p = await open(t, '?controls=classic&view=popengine');
  await p.evaluate(() => {
    const snapshots = window.snapshots = [];
    for (const name of ['click','keydown']) window.addEventListener(name, e => {
      if (e.type === 'click' || e.key === 'Escape') snapshots.push({
        event:e.type, active:document.activeElement.id || document.activeElement.dataset.to,
        detail:document.querySelector('#main').dataset.inspection || null,
        inert:document.querySelector('#pins').inert,
      });
    });
  });
  await pin(p,'problem').press('Enter');
  await p.keyboard.press('Escape');
  assert.deepEqual(await p.evaluate(() => snapshots), [
    {event:'click',active:'sheet-title',detail:'problem',inert:true},
    {event:'keydown',active:'problem',detail:null,inert:false},
  ]);
});
test('pointer flight offers a focused native Cancel immediately; no stale arrival after cancel', async t => {
  const p = await open(t, '?view=chart');
  await pin(p,'planet').click();
  const cancel = p.getByRole('button',{name:/cancel/i});
  assert.equal(await cancel.isVisible(), true);
  assert.equal(await active(p),'cancel-flight');
  await cancel.click();
  await p.waitForFunction(() => !document.querySelector('#pins').inert);
  assert.equal(await active(p),'planet');
  assert.equal(await title(p),'Through the telescope');
  assert.equal(view(p), 'chart');
});
test('named telescope exit reaches the chart even with a garden detail open', async t => {
  const p = await open(t, '?controls=classic&view=doodle-do', {reducedMotion:'reduce'});
  await pin(p,'remix').press('Enter');
  assert.equal(await p.getByRole('button',{name:'Close note'}).isVisible(),true);
  await p.getByRole('button',{name:/back to telescope/i}).click();
  assert.equal(await title(p), 'Through the telescope');
  assert.equal(await active(p), 'planet');
  assert.equal(await p.locator('#sheet-title').count(),0);
  const home=p.getByRole('button',{name:/Jason Zeng.*About.*résumé/});
  await home.click();
  assert.equal(await title(p),'The attic');
});
test('details open the editor once; Back and Escape return to its launcher', async t => {
  const p = await open(t, '?controls=classic&view=doodle-do');
  const requests=[];
  await p.route('https://doodledo.xyz/**', route=>{ requests.push(route.request().url()); return route.abort(); });
  await pin(p,'problem').press('Enter');
  for (const exit of ['button','escape']) {
    await pin(p,'editor').press('Enter');
    const modal = p.locator('dialog[open]');
    assert.equal(await modal.count(),1);
    assert.equal(await modal.locator('iframe').getAttribute('src'),'https://doodledo.xyz/canvas');
    assert.equal(await active(p),'close');
    if (exit==='button') await modal.locator('#close').click(); else await p.keyboard.press('Escape');
    assert.equal(await active(p),'editor');
    assert.equal(await p.locator('dialog[open],iframe').count(),0);
    assert.equal(await p.locator('#sheet-title').count(),1);
    assert.equal(view(p),'doodle-do');
  }
  assert.deepEqual(requests,['https://doodledo.xyz/canvas','https://doodledo.xyz/canvas']);
  await p.keyboard.press('Escape');assert.equal(await active(p),'problem');
});
test('Escape leaves a quiet scene before it leaves the project',async t=>{
  const p=await open(t,'?controls=classic&view=renshuu');
  await p.locator('#quiet').click();await p.keyboard.press('Escape');
  assert.equal(view(p),'renshuu');assert.equal(await pin(p,'remix').isVisible(),true);
  await p.locator('#walk').click();await p.keyboard.press('Escape');
  assert.equal(view(p),'chart');assert.equal(await active(p),'renshuu');
});
test('Escape from a garden detail and then its restored pin reaches the telescope', async t => {
  const p = await open(t,'?controls=classic&view=doodle-do');
  await pin(p,'remix').press('Enter');
  await p.keyboard.press('Escape');
  assert.equal(await active(p),'remix');
  await p.keyboard.press('Escape');
  assert.equal(await active(p),'planet');
  assert.equal(view(p),'chart');
});
test('shared garden URL survives reload; browser Back and Forward revisit each room', async t => {
  const p = await open(t, '?view=doodle-do', {reducedMotion:'reduce'});
  assert.equal(await title(p), 'The animation garden');
  await p.reload();
  assert.equal(await title(p), 'The animation garden');
  await p.locator('.nv-perch [data-chart]').click();
  assert.equal(view(p), 'chart');
  assert.equal(await active(p), 'planet');
  await pin(p,'planet').press('Enter');
  assert.equal(view(p), 'doodle-do');
  await p.goBack();
  assert.equal(await title(p), 'Through the telescope');
  assert.equal(await active(p), 'planet');
  await p.goForward();
  assert.equal(await title(p), 'The animation garden');
});
