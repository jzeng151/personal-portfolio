// Public planning studio, not the optional ?studio=1 edition.
const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {sameView} = require('./same-view.cjs');
const base = process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8137/explore/';
let browser;
before(async () => {
  browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL, args:['--enable-unsafe-swiftshader']});
});
after(() => browser?.close());

async function enter(t, phone = false, flat = false, query = '') {
  const viewport = phone ? {width:360,height:740} : {width:1440,height:900};
  const page = await browser.newPage({viewport, isMobile:phone, hasTouch:phone, reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  t.after(async () => { await page.close(); assert.deepEqual(errors, []); });
  if (flat) await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return /webgl/.test(kind) ? null : context.call(this,kind,...args);
    };
  });
  await page.goto(new URL('?view=popengine'+query,base).href);
  await page.locator(flat ? 'body[data-graphics-error] #retry-3d' : 'body.immersive .passage').waitFor();
  return page;
}

async function windowColor(page) {
  const {width,height} = page.viewportSize();
  const clip = {x:width*.25, y:height*.11, width:width*.5, height:height*.19};
  const shot = await page.screenshot({clip});
  return page.evaluate(async data => {
    const img = new Image(); img.src = data; await img.decode();
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.drawImage(img,0,0,100,50);
    const rgba = ctx.getImageData(0,0,100,50).data;
    let sky = 0;
    for (let i=0;i<rgba.length;i+=4) if (rgba[i+2]>165 && rgba[i+2]-rgba[i]>28) sky++;
    return sky/5000;
  }, 'data:image/png;base64,'+shot.toString('base64'));
}

for (const phone of [false,true]) test(`Daylight reaches the drawing table on ${phone?'phone':'desktop'}`, async t => {
  const page = await enter(t,phone);
  assert.ok(await windowColor(page)>.25,'daytime sky through the glass');
});

const button = (p,name) => p.getByRole('button',{name,exact:true});
test('The sky moves above the playable model and the park comes to rest on pause', async t => {
  const page = await enter(t,false,false,'&quality=balanced');
  await button(page,/Plan the show/).waitFor();
  // Keep the lens still. No title, controls, stage lights or moving taxi in these crops.
  const frames = count => page.evaluate(async n => {
    while (n--) await new Promise(resolve => requestAnimationFrame(resolve));
  }, count);
  const play = page.locator('#motion');
  for (const [stop,clip] of [
    ['Drawing table',{x:390,y:54,width:640,height:112}],
    ['Park panorama',{x:210,y:330,width:960,height:210}]
  ]) {
    if (stop==='Park panorama') for (let i=0;i<4;i++) await page.keyboard.press('w');
    await button(page,`${stop} · Return to start`).waitFor();
    await frames(2);
    const start = await page.screenshot({clip});
    await play.press('Enter');
    await frames(18);
    await play.press('Enter');
    await frames(2);
    const paused = await page.screenshot({clip});
    assert.ok(!await sameView(page,start,paused),`motion through the window at ${stop}`);
    await frames(6);
    assert.ok(await sameView(page,paused,await page.screenshot({clip})),`pause at ${stop}`);
  }
});

for (const part of ['manhattan','midtown']) test(`Retry 3D restores the playable desk after a blank ${part} script`, async t => {
  const page = await browser.newPage({reducedMotion:'reduce'});
  t.after(() => page.close());
  let requests = 0;
  await page.route(url => url.pathname.endsWith(`/${part}.js`), route => ++requests===1
    ? route.fulfill({contentType:'text/javascript',body:''}) : route.continue());
  await page.goto(new URL('?view=popengine',base).href);
  await page.locator('body.immersive .passage, #retry-3d:visible').waitFor();
  assert.equal(requests,1);
  await button(page,/Plan the show/).click();
  await button(page,'Move stage to warehouse').click();
  await button(page,'Back to studio').click();
  await page.click('#retry-3d');
  await page.locator('body.immersive .passage').waitFor();
  assert.equal(requests,2);
  assert.equal(await page.evaluate(() => NightVisits.manhattan.length),2151);
  await button(page,/Plan the show.*Warehouse/).click();
  assert.match(await page.getByRole('dialog').getByRole('status').innerText(),/Warehouse.*Assembly review/s);
});

for (const part of ['manhattan','midtown']) for (const blanks of [1,2]) {
  test(`Retry 3D before the planning tools arrive: ${part} blank ${blanks===1?'once':'twice'}`, async t => {
    const page = await browser.newPage({reducedMotion:'reduce'});
    t.after(() => page.close());
    const tools = '**/visits/popengine.js', gate = Promise.withResolvers();
    await page.route(tools, async route => {await gate.promise; return route.continue();});
    let requests = 0;
    await page.route(url => url.pathname.endsWith(`/scenes/${part}.js`), route => ++requests<=blanks
      ? route.fulfill({status:200,contentType:'text/javascript',body:''}) : route.continue());
    try {
      await Promise.all([
        page.waitForRequest(tools),
        page.goto(new URL('?view=popengine',base).href,{waitUntil:'domcontentloaded'})
      ]);
      const retry = page.locator('body[data-graphics-error="assets"] #retry-3d');
      const live = page.locator('body.immersive .passage');
      for (let attempt=1;attempt<=blanks;attempt++) {
        await retry.waitFor();
        assert.equal(requests,attempt,'no automatic district retry');
        await retry.click();
        await live.or(retry).waitFor();
        assert.equal(requests,attempt+1,'one fresh request per Retry 3D');
      }
      assert.ok(await live.isVisible(),'the desk should not wait for the planning tools');
      assert.equal(await page.locator('.bearing span').innerText(),'Drawing table');
      assert.equal(await page.evaluate(() => document.readyState),'interactive');
    } finally { gate.resolve(); }
    await button(page,/Plan the show/).click();
    await button(page,'Move stage to warehouse').click();
    await button(page,'Back to studio').click();
    await button(page,/Plan the show.*Warehouse/).waitFor();
  });
}

for (const phone of [false,true]) test(`The ticket, book and chart follow the table on ${phone?'phone':'desktop'}`, async t => {
  const page = await enter(t,phone);
  const ticket = button(page,/Plan the show/);
  const book = button(page,'Read the PopEngine book');
  const chart = button(page,'Return to star chart');
  await ticket.waitFor();
  const targets = [ticket,book,chart];
  const positions = () => Promise.all(targets.map(b=>b.boundingBox()));
  const initial = await positions();
  const {width,height} = page.viewportSize();
  await page.mouse.move(width/2,height/2);
  await page.mouse.down();
  await page.mouse.move(width/2,height*.39);
  await page.mouse.up();
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  const moved = await positions();
  for (const [i,name] of ['ticket','book','chart'].entries()) {
    assert.ok(initial[i].y-moved[i].y>20,`${name} should rise with the drafting table`);
    assert.ok(await targets[i].evaluate(b=>{
      const {x,y,width,height}=b.getBoundingClientRect();
      return b.contains(document.elementFromPoint(x+width/2,y+height/2));
    }),`${name} still reachable after looking down`);
  }
  const choose = b => phone ? b.tap() : b.click();
  await choose(ticket);
  const warehouse = button(page,'Move stage to warehouse');
  if (phone) await warehouse.tap();
  else await button(page,'Drag concert stage').dragTo(warehouse);
  await choose(button(page,'Back to studio'));
  await button(page,/Plan the show.*Warehouse/).waitFor();
  await choose(book);
  await choose(button(page,'Close'));
  await page.keyboard.press('r');
  for (const stop of ['Street stage','Crosswalk','Loading dock','Park panorama']) {
    await page.keyboard.press('w');
    await button(page,`${stop} · Return to start`).waitFor();
  }
  await choose(button(page,'Park panorama · Return to start'));
  await choose(chart);
  await page.waitForURL(/view=chart/);
  await page.goBack();
  await choose(ticket);
  assert.match(await page.getByRole('dialog').getByRole('status').innerText(),/Warehouse.*Assembly review/s);
});

test('A compact ticket remains usable beyond the desk without covering the street', async t => {
  const page = await enter(t,true);
  await page.keyboard.press('w');
  await page.keyboard.press('w');
  await button(page,'Crosswalk · Return to start').waitFor();
  const ticket = button(page,/Plan the show/);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  const {height} = await ticket.boundingBox();
  assert.ok(height >= 44 && height <= 55, `small but tappable ticket: ${height}`);
  await ticket.tap();
  await button(page,'Move stage to warehouse').tap();
  await button(page,'Back to studio').tap();
  await button(page,'Crosswalk · Return to start').tap();
  await button(page,/Plan the show.*Warehouse/).waitFor();
});

test('Without WebGL the illustrated ticket, venue and return still work', async t => {
  const page = await enter(t,true,true);
  await button(page,/Plan the show/).tap();
  await button(page,'Move stage to warehouse').tap();
  await button(page,'Back to studio').tap();
  await button(page,/Plan the show.*Warehouse/).waitFor();
  await button(page,'Return to star chart').tap();
  await page.waitForURL(/view=chart/);
});

test('Classic keeps sunset; the historical Studio still supplies its daylight edition', async t => {
  for (const [query,day] of [['&controls=classic',false],['&studio=1',true],['&studio=1&edition=original',false]]) {
    const page = await enter(t,false,false,query);
    assert.equal(await windowColor(page)>.25,day,query);
    assert.equal(await button(page,/Plan the show/).count(),0);
    await button(page,'Move the show').waitFor();
    await page.close();
  }
});
