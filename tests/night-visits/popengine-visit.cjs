const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8137/explore/';
const url = new URL('?view=popengine', base).href;
let browser;
before(async () => {
  browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL, args: ['--enable-unsafe-swiftshader']});
});
after(async () => browser?.close());

async function visit(t, {now='2026-08-12T16:00:00Z', ticking=false, ...options} = {}, illustrated = false) {
  const page = await browser.newPage({reducedMotion: 'reduce', timezoneId:'America/New_York', ...options});
  if (ticking) await page.clock.install({time:new Date(now)});
  else await page.clock.setFixedTime(new Date(now));
  const errors = [];
  t.after(async () => { await page.close(); assert.deepEqual(errors, []); });
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(6000);
  if (illustrated) await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...options) {
      return /webgl/.test(kind) ? null : context.call(this, kind, ...options);
    };
  });
  const response = await page.goto(url);
  assert.ok(response.ok());
  if (illustrated) await page.getByText('Illustrated view', {exact:true}).first().waitFor({state:'attached'});
  else {
    await page.getByRole('button',{name:'Drawing table · Return to start'}).waitFor({timeout:20000});
    await page.getByRole('button',{name:/^Drag band to /}).waitFor();
  }
  return page;
}
const button = (page, name) => page.getByRole('button', {name, exact: true});
const desk = page => page.getByRole('dialog', {name:'Bushwick drafting table'});
const assessment = page => desk(page).getByRole('status');
// A label or viewport can change before the new projection is painted.
// Wait for the model before using fixed screen coordinates.
const afterPaint = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));

async function swipe(page, touch, [x,y], [toX,toY]) {
  if (touch) {
    const session = await page.context().newCDPSession(page);
    const send = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', {type, touchPoints});
    await send('touchStart', {x,y});
    await send('touchMove', {x:toX,y:toY});
    await send('touchEnd');
    await session.detach();
  } else {
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(toX,toY,{steps:5});
    await page.mouse.up();
  }
}

for (const touch of [false,true]) {
  test(`Drawing table: dragging the band moves the concert, not the camera (${touch?'touch':'mouse'})`, async t => {
    const viewport = touch ? {width:390,height:844} : {width:1366,height:768};
    const page = await visit(t,{viewport,hasTouch:touch,isMobile:touch});
    const ticket = button(page,/Plan the show/);
    await ticket.waitFor();
    // Start on the lead singer itself, not on a label or the close-up.
    const street = touch ? [76,592] : [444,511];
    const hall = touch ? [318,592] : [945,511];
    await swipe(page,touch,street,hall);
    assert.ok(!await desk(page).isVisible());
    assert.equal(await button(page,/^Drag band to Street/).innerText(),'Drag band');
    await ticket.press('Enter');
    assert.match(await assessment(page).innerText(), /Warehouse.*Assembly review.*2 vendors/s);
    await button(page,'Back to studio').click();
    await afterPaint(page);
    await swipe(page,touch,hall,street);
    await ticket.press('Enter');
    assert.match(await assessment(page).innerText(), /Street.*10 days late/s);
    await button(page,'Back to studio').click();
    await afterPaint(page);
    const band = button(page,/^Drag band to Warehouse/);
    const before = await band.boundingBox();
    await swipe(page,touch,[120,170],[195,170]);
    await page.waitForFunction(x => {
      const button = document.querySelector('[aria-label^="Drag band"]');
      return button.hidden || Math.abs(button.getBoundingClientRect().x-x)>10;
    }, before.x);
  });
}

test('The folded lip at the kerb travels with the band and leaves a working socket', async t => {
  const page = await visit(t,{viewport:{width:1366,height:768}});
  await button(page,'Remove red food stall').click();
  await button(page,'One week earlier').click();
  // Grab the lower fold below the audience, not the musicians or the roof sign.
  await swipe(page,false,[421,565],[945,511]);
  assert.ok(await button(page,'Move band to Street').isVisible());
  await button(page,'Move band to Street').click();
  await button(page,/^Drag band to Warehouse/).click();
  assert.match(await assessment(page).innerText(),/Street.*Sep 9.*17 days late.*1 vendor/s);
});

test('The last visible Freight Hall speaker keeps the keyboard switch after a turn', async t => {
  const page = await visit(t,{viewport:{width:1366,height:768}});
  await button(page,'Move band to Warehouse').click();
  for (const key of 'wwwddd') await page.keyboard.press(key);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const speaker = button(page,'Disconnect speakers');
  assert.equal(await speaker.count(),1,'right cabinet is still exposed beside the door');
  assert.ok(await speaker.evaluate(el => el.tabIndex >= 0));
  await speaker.press('Space');
  await button(page,'Connect speakers').waitFor();
  await page.keyboard.press('r');
  await button(page,/Plan the show/).press('Enter');
  assert.match(await assessment(page).innerText(),/Warehouse.*Unplugged.*2 vendors/s);
});

test('Tapping the right street speaker on a short phone leaves the red stall in place', async t => {
  const page = await visit(t,{viewport:{width:320,height:480},hasTouch:true,isMobile:true});
  await page.touchscreen.tap(97,332);
  const stall = button(page,'Remove red food stall');
  assert.ok(await stall.isVisible(), 'the stall is still present');
  assert.ok(await button(page,'Connect speakers').isVisible(), 'the speakers disconnected');
  const stack = await page.locator('.pe-stack').last().boundingBox();
  assert.ok(stack.x+stack.width <= (await stall.boundingBox()).x, 'the two targets have separate hit areas');
});

for (const rotate of [false,true]) test(`The tally key is clear of the book at 480×320 (${rotate?'rotation':'entry'})`, async t => {
  const landscape = {width:480,height:320};
  const page = await visit(t,{viewport:rotate?{width:320,height:480}:landscape,hasTouch:true,isMobile:true});
  if (rotate) {
    await page.setViewportSize(landscape);
    await afterPaint(page);
  }
  const tally = page.getByRole('group',{name:'Crowd size'});
  for (const x of [342,355]) {
    await page.touchscreen.tap(x,290);
    assert.ok(!await page.getByRole('dialog',{name:'Project books'}).isVisible(),`book opened at ${x},290`);
    assert.match(await tally.innerText(),/125\s+people/);
    await button(page,'Subtract 25 people').tap();
    assert.match(await tally.innerText(),/100\s+people/);
  }
  await page.touchscreen.tap(392,287); // cover on the cutting mat
  await page.getByRole('dialog',{name:'Project books'}).waitFor();
  await button(page,'Close').tap();
  await page.touchscreen.tap(439,286); // tripod and toys
  await page.waitForURL(/view=chart/);
});

// From the street the counter is in front of the cutting mat. At this
// angle the book and even the tripod project inside the tally's hit area.
for (const [width,height,plus,minus,book,chart] of [
  [1280,720,[858,352],[829,398],[854,329],[845,290]], // brass rim over the book target
  [1024,768,[751,383],[724,429],[739,353],[761,322]], // toys
  [568,320,[381,156],[368,177],[377,142],[383,133]]  // cropped targets, tripod
]) for (const input of ['touch','mouse']) test(`Street stage: two right turns leave the tally and shelf usable at ${width}×${height} (${input})`, async t => {
  const page = await visit(t,{viewport:{width,height},hasTouch:true,isMobile:width<800});
  for (const key of 'wdd') await page.keyboard.press(key);
  await afterPaint(page);
  const tally = page.getByRole('group',{name:'Crowd size'});
  const press = point => input==='touch' ? page.touchscreen.tap(...point) : page.mouse.click(...point);
  await press(plus);
  assert.equal(page.url(),url,'the visible + must not open the star chart');
  assert.match(await tally.innerText(),/125\s+people/);
  await page.keyboard.press(input==='touch' ? 'Enter' : 'Space');
  assert.equal(page.url(),url,'the next key must repeat +, not take the telescope');
  assert.match(await tally.innerText(),/150\s+people/);
  assert.ok(await button(page,'Add 25 people').isDisabled());
  await afterPaint(page); // The disabled key now passes covered picks to the canvas.
  await press(plus);
  assert.equal(page.url(),url,'a disabled + must not fall through to the shelf');
  assert.ok(!await button(page,'Return to star chart').evaluate(el => el===document.activeElement));
  await press(book);
  await page.getByRole('dialog',{name:'Project books'}).waitFor();
  await button(page,'Close').tap();
  assert.match(await tally.innerText(),/150\s+people/);
  await press(minus);
  assert.match(await tally.innerText(),/125\s+people/);
  await page.keyboard.press('Enter');
  assert.match(await tally.innerText(),/100\s+people/);
  await press(chart);
  await page.waitForURL(/view=chart/);
});

for (const [width,height] of [[390,844],[320,568]]) test(`Loading dock frames the whole warehouse target at ${width}×${height}`, async t => {
  const page = await visit(t,{viewport:{width,height},hasTouch:true,isMobile:true});
  for (const key of 'www') await page.keyboard.press(key);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const hall = button(page,'Move band to Warehouse');
  const box = await hall.boundingBox();
  // Leave room for the two brick jambs beyond the hit area of the door and sign.
  assert.ok(box.x > width*.05 && box.x + box.width < width*.95,'both sides of the projected warehouse must clear the frame');
  assert.ok(box.width > width/2 && box.height > 44,'keep a large destination, not just the lettering');
  await hall.tap();
  await button(page,/^Drag band to Street/).waitFor();
  await button(page,'Disconnect speakers').first().tap();
  await button(page,'Connect speakers').first().waitFor();
  await button(page,/Plan the show/).press('Enter');
  assert.match(await assessment(page).innerText(),/Warehouse.*Assembly review.*Unplugged.*2 vendors/s);
});

async function delayedVisit(t, options) {
  const page = await browser.newPage({hasTouch:true,reducedMotion:'reduce',...options});
  t.after(() => page.close());
  const {promise,resolve:release} = Promise.withResolvers();
  await page.route('**/visits/popengine.js',async route => {await promise;await route.continue();});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('body.immersive .passage').waitFor();
  return {page,release};
}

for (const delayed of [false,true]) for (const input of ['touch','mouse']) test(`Loading dock: the visible + takes focus from the telescope (${input}, ${delayed?'delayed':'ready'})`, async t => {
  const options = {viewport:{width:320,height:568},hasTouch:true};
  const {page,release} = delayed ? await delayedVisit(t,options) : {page:await visit(t,options)};
  const telescope = button(page,'Return to star chart');
  try {
    for (const key of 'wwwddd') await page.keyboard.press(key);
    // The stop name changes on keydown. Tab and click only after the camera
    // has drawn the turn, even when the planning script is still on hold.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    for (let i=0; i<20 && !await telescope.evaluate(el => el===document.activeElement); i++) await page.keyboard.press('Tab');
    assert.ok(await telescope.evaluate(el => el===document.activeElement));
    if (input==='touch') await page.touchscreen.tap(206,479);
    else await page.mouse.click(206,479);
  } finally { release?.(); }
  const count = page.locator('.pe-live .pe-tally strong');
  if (delayed) {
    await count.waitFor({state:'attached'});
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  }
  assert.equal(await count.innerText(),'125');
  await page.keyboard.press(input==='touch' ? 'Enter' : 'Space');
  assert.equal(page.url(),url,'the next key belongs to the counter, not the telescope');
  assert.equal(await count.innerText(),'150');
  assert.ok(await button(page,'Add 25 people').isDisabled());
  await page.keyboard.press('w');
  await page.locator('.pe-live .pe-tally').waitFor({state:'hidden'});
  assert.ok(!await button(page,'Subtract 25 people').isVisible(),'no stale key at the park');
});

for (const during of ['stay','resize','rotate','revisit']) test(`The first tap on a drawn instrument belongs to this visit while the planning script loads (${during})`, async t => {
  const {page,release} = await delayedVisit(t,{viewport:{width:568,height:320},isMobile:true});
  try {
    await page.touchscreen.tap(400,292);
    if (during==='resize' || during==='rotate') {
      const width = await page.locator('#world-view').evaluate(canvas => canvas.width);
      await page.setViewportSize(during==='resize' ? {width:580,height:328} : {width:390,height:844});
      await page.waitForFunction(old => document.querySelector('#world-view').width!==old,width);
    } else if (during==='revisit') {
      await button(page,'Return to star chart').press('Enter');
      await page.locator('body.immersive #pins [data-to=popengine]').press('Enter');
      await page.locator('body.immersive .passage').waitFor();
    }
  } finally { release(); }
  await button(page,/^Drag band to /).waitFor();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  assert.match(await page.getByRole('group',{name:'Crowd size'}).innerText(),during==='revisit' ? /100\s+people/ : /125\s+people/);
  assert.ok(!await desk(page).isVisible());
});

test('Turning the lens changes the print with the model, not a layer of screen labels', async t => {
  const page = await visit(t,{viewport:{width:1024,height:680}});
  const onlyInk = async () => {
    const shot = {clip:{x:0,y:100,width:1024,height:580}};
    const visible = await page.screenshot(shot);
    const canvas = await page.screenshot({...shot,style:'.pe-ticket,.pe-live,.pe-wall {opacity:0!important}'});
    assert.ok(canvas.equals(visible),'all lettering and switches are part of the paused 3D scene');
    return canvas;
  };
  const start = await onlyInk();
  await page.keyboard.press('a');
  const left = await onlyInk();
  assert.ok(!left.equals(start));
  await page.keyboard.press('r');
  for (let i = 0; i < 3; i++) await page.keyboard.press('d');
  await button(page,'Inspect wall planning board').waitFor();
  await onlyInk();
  await button(page,/Plan the show/).press('Enter');
  assert.ok(await desk(page).isVisible(),'keyboard still reaches the offscreen clipboard');
});

for (const [width,height] of [[568,320],[390,844],[1366,768],[320,480],[320,568]]) test(`Tab follows the visible model without moving the studio at ${width}×${height}`, async t => {
  const page = await visit(t,{viewport:{width,height}});
  const key = name => page.keyboard.press(name);
  const compass = await page.locator('.passage').boundingBox();
  async function step(direction) {
    await key(direction);
    const {name,origin,visible,cue} = await page.evaluate(() => {
      const main = document.querySelector('#main'), canvas = document.querySelector('#world-view').getBoundingClientRect();
      const el = document.activeElement, r = el.getBoundingClientRect();
      const hint = document.querySelector('.pe-focus-hint');
      return {name:el.ariaLabel || el.className, origin:[main.scrollLeft,main.scrollTop,canvas.x,canvas.y],
        cue:Math.min(r.width,r.height)>=8 || (hint?.offsetWidth>0 && hint.innerText===(el.ariaLabel || el.querySelector('strong')?.textContent)),
        visible:el.matches(':focus-visible') && r.width>0 && r.height>0 && r.left>=0 && r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight};
    });
    assert.deepEqual(origin,[0,0,0,0],`${direction} to ${name} moved the scene`);
    assert.ok(visible,`${direction} to ${name} must show focus in the viewport`);
    assert.ok(cue,`${name} needs a visible cue when too narrow for the focus ring`);
    return name;
  }
  const poses = height===568 ? ['wwddd','rwwwddd','rwwww'] : ['aa','rdd','rw'];
  for (const pose of poses) {
    for (const turn of pose) await key(turn);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    const order = [];
    while (order.length < 24 && order.at(-1) !== 'Open field guide') order.push(await step('Tab'));
    assert.equal(order.at(-1),'Open field guide');
    assert.ok(order.includes('Read the PopEngine book') && order.includes('Return to star chart'));
    if (width===568 && pose==='aa') {
      assert.ok(order.includes('Unfold alternatives') && order.includes('One week later'));
      assert.ok(!order.includes('Add 25 people'),'the hidden plus should not take focus');
    }
    if (width===568 && pose==='rdd') assert.ok(order.includes('Add 25 people') && order.includes('Subtract 25 people'));
    if (pose==='rw') assert.ok(order.includes('One week earlier'));
    if (pose==='wwddd') assert.ok(order.includes('Remove green food stall') && !order.includes('Add 25 people'));
    if (pose==='rwwwddd') assert.ok(order.includes('Add 25 people') && !order.includes('Subtract 25 people'));
    if (pose==='rwwww') assert.ok(!order.includes('Add 25 people') && !order.includes('Remove green food stall'));
    assert.deepEqual(await page.locator('.passage').boundingBox(),compass);
    for (const name of order.slice(0,-1).reverse()) assert.equal(await step('Shift+Tab'),name);
  }
});

test('The exposed calendar corner at the street still belongs to the earlier week', async t => {
  const page = await visit(t,{viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  await page.keyboard.press('w');
  await button(page,'Street stage · Return to start').waitFor();
  await afterPaint(page);
  await page.touchscreen.tap(378,818);
  assert.match(await page.getByRole('group',{name:'Event date'}).innerText(),/Sep 9/);
  assert.ok(!await button(page,'One week later').isVisible(),'the other half is entirely outside the view');
});

test('After two left turns, a tap on the calendar advances one week, not the offscreen book', async t => {
  const page = await visit(t,{viewport:{width:568,height:320},hasTouch:true,isMobile:true});
  const calendar = page.getByRole('group',{name:'Event date'});
  assert.match(await calendar.innerText(),/Sep 16/);
  await page.keyboard.press('a');
  await page.keyboard.press('a');
  await afterPaint(page);
  await page.touchscreen.tap(436,298);
  assert.ok(!await page.getByRole('dialog',{name:'Project books'}).isVisible());
  assert.match(await calendar.innerText(),/Sep 23/);
  await button(page,'One week earlier').tap();
  assert.match(await calendar.innerText(),/Sep 16/);
});

test('In short landscape the tally plus adds people without opening the neighbouring book', async t => {
  const page = await visit(t,{viewport:{width:568,height:320},hasTouch:true,isMobile:true});
  const tally = page.getByRole('group',{name:'Crowd size'});
  await page.touchscreen.tap(400,292);
  assert.ok(!await page.getByRole('dialog',{name:'Project books'}).isVisible());
  assert.match(await tally.innerText(),/125\s+people/);
  const box = await tally.boundingBox();
  for (const name of ['Read the PopEngine book','Return to star chart']) {
    const target = button(page,name);
    const {x,width,height} = await target.boundingBox();
    assert.ok(width>=44 && height>=44 && x>=box.x+box.width, `${name} has a clear touch area`);
    await target.tap();
    if (name === 'Read the PopEngine book') await button(page,'Close').tap();
    else await page.waitForURL(/view=chart/);
  }
});

test('A narrow phone can refill either dashed stall without switching the adjacent speakers', async t => {
  const page = await visit(t,{viewport:{width:320,height:568},hasTouch:true,isMobile:true});
  const tap = (x,y) => page.touchscreen.tap(x,y);
  const street = [69,391], hall = [255,398];
  for (const [from,to,next,speaker] of [[street,hall,'Warehouse',92],[hall,street,'Street',228]]) {
    for (const [color,x,y,edge] of [['red',115,405,96],['green',197,399,216]]) {
      await tap(x,y);
      const pitch = button(page,`Place ${color} food stall`);
      assert.ok(await pitch.isVisible(),`${color} removed before moving to ${next}`);
      assert.ok(await pitch.evaluate(el => {
        const {left,right,top,bottom} = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        const rim = style.outlineStyle === 'none' ? 0 : Math.max(0,parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth));
        return [left-rim+1,right+rim-1].every(x => el.contains(document.elementFromPoint(x,(top+bottom)/2)));
      }),`both marked edges belong to the ${color} stall before moving to ${next}`);
      await tap(edge,y);
      assert.ok(await button(page,`Remove ${color} food stall`).isVisible(),`${color} restored at ${edge},${y}`);
      assert.ok(await button(page,'Disconnect speakers').isVisible());
    }
    await tap(speaker,396);
    assert.ok(await button(page,'Connect speakers').isVisible());
    await tap(speaker,396);
    assert.ok(await button(page,'Disconnect speakers').isVisible());
    await swipe(page,true,from,to);
    await button(page,/Plan the show/).press('Enter');
    assert.match(await assessment(page).innerText(),new RegExp(`${next}.*Sound permit.*2 vendors`,'s'));
    await button(page,'Back to studio').click();
  }
});

test('Sloping paper edges separate the board and note after turning left', async t => {
  const page = await visit(t,{viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
  await page.keyboard.press('a');
  await page.keyboard.press('a');
  await afterPaint(page);
  await page.touchscreen.tap(913,703);
  await page.getByRole('dialog',{name:'Planning board'}).waitFor();
  await page.keyboard.press('Escape');
  await page.touchscreen.tap(907,751);
  assert.ok(await button(page,'Try the warehouse').isVisible());
});

test('The exposed end of the desk still works from the street', async t => {
  const page = await visit(t,{viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  await page.keyboard.press('w');
  await button(page,'Street stage · Return to start').waitFor();
  await afterPaint(page);
  await page.touchscreen.tap(722,357);
  assert.match(await page.getByRole('group',{name:'Event date'}).innerText(),/Sep 23/);
  await page.touchscreen.tap(792,275); // near the minus key, still on the paper
  assert.ok(await page.getByRole('dialog',{name:'Planning board'}).isVisible());
  await page.keyboard.press('Escape');
  await page.touchscreen.tap(795,311);
  assert.ok(await button(page,'Try the warehouse').isVisible());
  assert.match(await page.locator('.pe-unfolded').innerText(),/100 people/);
});

test('At the street stop a speaker is still a switch and the singer opens the plan', async t => {
  const page = await visit(t,{viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  await page.keyboard.press('w');
  await button(page,'Street stage · Return to start').waitFor();
  await afterPaint(page);
  await page.touchscreen.tap(87,450);
  assert.ok(!await desk(page).isVisible());
  assert.ok(await button(page,'Connect speakers').isVisible());
  await page.touchscreen.tap(179,461);
  assert.match(await assessment(page).innerText(),/Street.*Unplugged/s);
});

test('A real book on a partly visible cutting mat can still be picked', async t => {
  const page = await visit(t,{viewport:{width:430,height:320},hasTouch:true,isMobile:true});
  await page.touchscreen.tap(349,278);
  assert.ok(await page.getByRole('dialog',{name:'Project books'}).isVisible());
  await button(page,'Close').tap();
  await page.touchscreen.tap(309,283);
  assert.match(await page.getByRole('group',{name:'Crowd size'}).innerText(),/125\s+people/);
});

test('The live note stays usable through turns, travel and rotation; Escape discards only the preview', async t => {
  const page = await visit(t,{viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const key = name => page.keyboard.press(name);
  const onScreen = async name => assert.ok(await button(page,name).evaluate(el => {
    const {left,top,right,bottom} = el.getBoundingClientRect();
    return left>=0 && top>=0 && right<=innerWidth && bottom<=innerHeight &&
      el.contains(document.elementFromPoint((left+right)/2,(top+bottom)/2));
  }),`${name} must be visible and reachable`);
  await button(page,'Remove red food stall').tap();
  await button(page,'Unfold alternatives').tap();
  await button(page,'Try the warehouse').tap();
  await key('d');
  assert.match(await page.locator('.pe-unfolded').innerText(),/Warehouse.*Sep 16.*100 people.*Assembly review/s);
  await key('Tab');
  await key('Tab');
  assert.ok(await button(page,'Keep change').evaluate(el => el === document.activeElement));
  await onScreen('Keep change');
  for (const stop of ['Street stage','Crosswalk']) {
    await key('w');
    await button(page,`${stop} · Return to start`).waitFor();
    await onScreen('Keep change');
  }
  await page.setViewportSize({width:568,height:320});
  await onScreen('Revert');
  await onScreen('Keep change');
  await button(page,'Inspect planning board').tap();
  assert.match(await page.getByRole('dialog',{name:'Planning board'}).innerText(),/Preview.*Warehouse.*1 vendor/s);
  await key('Escape');
  await onScreen('Revert');
  await key('h');
  assert.ok(!await button(page,'Keep change').isVisible());
  await key('Escape');
  await onScreen('Keep change');
  await key('Escape');
  assert.ok(!await button(page,'Keep change').isVisible());
  await button(page,/Plan the show/).press('Enter');
  assert.match(await assessment(page).innerText(),/Street.*10 days late.*1 vendor/s);
  await key('Escape');
  await key('r');
  await button(page,'Unfold alternatives').press('Enter');
  await key('Escape');
  assert.ok(await button(page,'Unfold alternatives').evaluate(el => el === document.activeElement));
});

test('The model, instruments, alternatives and board share the close-up plan', async t => {
  const page = await visit(t,{viewport:{width:1366,height:768}});
  await page.mouse.click(559,534); // red awning
  assert.ok(!await desk(page).isVisible(), 'the awning itself packs away');
  await page.mouse.click(380,510); // speaker stack
  const click = name => button(page,name).click();
  await click('One week earlier');
  await click('Subtract 25 people');
  await click('Unfold alternatives');
  await click('Try the warehouse');
  await click('Inspect planning board');
  const board = page.getByRole('dialog',{name:'Planning board'});
  const text = await board.innerText();
  assert.match(text,/Preview.*Warehouse.*Sep 9.*75 people.*Assembly review.*1 vendor/s);
  assert.doesNotMatch(text,/Sound Device Permit/);
  await page.keyboard.press('Escape');
  await click('Revert');
  await click('Place red food stall');
  await click('Unfold alternatives');
  await click('Try the warehouse');
  await click('Keep change');
  await click(/Drag band/);
  assert.match(await assessment(page).innerText(),/Warehouse.*Sep 9.*75 people.*Unplugged.*2 vendors/s);
});

test('The phone calendar distinguishes local today from the event and remembers weeks, not a fixed date', async t => {
  // Already Dec 23 in UTC, still Dec 22 on the visitor’s desk.
  const page = await visit(t,{now:'2026-12-23T03:30:00Z',viewport:{width:320,height:568},isMobile:true,hasTouch:true});
  const tap = name => button(page,name).tap();
  const calendar = page.getByRole('group',{name:'Event date'});
  assert.match(await calendar.innerText(),/Today.*Dec 22, 2026.*Event.*Jan 26, 2027/s);
  await tap('One week later');
  await tap(/Plan the show/);
  assert.match(await calendar.innerText(),/Today.*Dec 22, 2026.*Event.*42 days.*Feb 2, 2027/s);
  assert.ok(await desk(page).evaluate(d => d.scrollWidth === d.clientWidth));
  await tap('Unfold alternatives');
  await tap('Try Feb 9, 2027');
  assert.match(await assessment(page).innerText(),/Preview.*Feb 9, 2027.*49 days/s);
  await tap('Inspect planning board');
  const board = page.getByRole('dialog',{name:'Planning board'});
  assert.match(await board.innerText(),/Today.*Dec 22, 2026.*Preview.*Feb 9, 2027/s);
  assert.match(await board.innerText(),/45 days before · Dec 26, 2026 · 4 days left/);
  assert.match(await board.innerText(),/5 days before · Feb 4, 2027 · 44 days left/);
  await page.clock.setFixedTime(new Date('2027-01-01T05:30:00Z'));
  await page.reload();
  await tap(/Plan the show/);
  assert.match(await calendar.innerText(),/Today.*Jan 1, 2027.*Event.*42 days.*Feb 12/s);
  const slip = await assessment(page).innerText();
  assert.doesNotMatch(slip,/Preview/);
  assert.match(slip,/3 days late.*Dec 29, 2026/s);
  await tap('Inspect planning board');
  assert.match(await board.innerText(),/45 days before · Dec 29, 2026 · 3 days overdue/);
});

test('A 23-hour day ends at local midnight without closing the preview or moving board focus', async t => {
  const page = await visit(t,{now:'2027-03-14T05:05:00Z',ticking:true},true);
  const press = name => button(page,name).press('Enter');
  await press(/Plan the show/);
  await press('Unfold alternatives');
  await press('Try May 2');
  await press('Inspect planning board');
  const board = page.getByRole('dialog',{name:'Planning board'});
  assert.match(await board.innerText(),/Today: Mar 14, 2027.*Preview.*May 2.*Mar 18, 2027 · 4 days left/s);
  await page.keyboard.press('Tab');
  const link = board.getByRole('link',{name:/SAPO deadlines/});
  const focused = el => el === document.activeElement;
  assert.ok(await link.evaluate(focused));
  // New York, 00:05 EST to 00:01 EDT. Adding 24 hours misses the rollover.
  await page.clock.fastForward('22:56:00');
  assert.match(await board.innerText(),/Today: Mar 15, 2027.*Preview.*May 3.*Mar 19, 2027 · 4 days left/s);
  assert.ok(await link.evaluate(focused));
  await page.keyboard.press('Escape');
  assert.equal(await button(page,'Try May 3').getAttribute('aria-pressed'),'true');
  await press('Keep change');
  await press('One week later');
  assert.match(await assessment(page).innerText(),/May 10.*11 days left.*Mar 26, 2027/s);
});

test('Resuming a suspended desk refreshes local dates, keeping the selected week and keyboard target', async t => {
  const page = await visit(t,{now:'2027-11-07T04:05:00Z',viewport:{width:1366,height:768}});
  const calendar = page.getByRole('group',{name:'Event date'});
  await button(page,'One week later').press('Enter');
  assert.match(await calendar.innerText(),/Nov 7, 2027.*42 days.*Dec 19/s);
  // Advance wall time but not the suspended tab's timers.
  await page.clock.setFixedTime(new Date('2027-11-08T05:01:00Z'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  assert.match(await calendar.innerText(),/Nov 8, 2027.*42 days.*Dec 20/s);
  await page.keyboard.press('Enter');
  assert.match(await calendar.innerText(),/49 days.*Dec 27/s);
  await button(page,'Return to star chart').press('Enter');
  await page.waitForURL(/view=chart/);
  await page.clock.setFixedTime(new Date('2027-11-09T05:01:00Z'));
  await page.goBack();
  await button(page,/Plan the show/).press('Enter');
  assert.match(await calendar.innerText(),/Nov 9, 2027.*49 days.*Dec 28/s);
});

test('A visitor can move the concert, keeping food and date fixed, and check the new filing on the wall', async t => {
  const page = await visit(t);
  await button(page,/Plan the show/).click();
  assert.match(await assessment(page).innerText(), /10 days late/i);
  assert.match(await desk(page).innerText(), /35 days/);
  await button(page,'Move stage to warehouse').click();
  const slip = await assessment(page).innerText();
  assert.match(slip, /Assembly review/i);
  assert.match(slip, /2 vendors/);
  assert.match(await desk(page).innerText(), /35 days/);
  await button(page,'Inspect planning board').click();
  const board = page.getByRole('dialog', {name:'Planning board'});
  const text = await board.innerText();
  const assembly = await board.getByRole('article').filter({hasText:'Assembly review'}).innerText();
  assert.match(assembly, /May be required.*10 business days to avoid a late fee/s);
  assert.doesNotMatch(assembly, /Aug|Sep|days left|overdue|due today/i);
  assert.match(text, /May be required\s+Sound Device Permit\s+5 days before · Sep 11, 2026 · 30 days left/);
  assert.match(text, /Food vendor permits\s+Confirm timing with NYC Health/);
  assert.doesNotMatch(text, /Large street event permit/i);
  assert.ok(await board.getByRole('link', {name:/DOB/}).count());
  await page.keyboard.press('Escape');
  assert.ok(await desk(page).isVisible());
});

test('The stage follows a drag. Independent vendors, speakers, calendar and tally change the same assessment', async t => {
  const page = await visit(t);
  await button(page,/Plan the show/).click();
  await button(page,'Remove red food stall').click();
  await button(page,'Drag concert stage').dragTo(button(page,'Move stage to warehouse'));
  assert.match(await assessment(page).innerText(), /1 vendor ·/);
  assert.match(await assessment(page).innerText(), /Assembly review/);
  assert.match(await assessment(page).innerText(), /Sound permit possible/);
  const on = button(page,'Speakers on');
  assert.equal(await on.getAttribute('aria-description'), 'Disconnect speakers');
  await on.click();
  await button(page,'Subtract 25 people').click();
  assert.match(await assessment(page).innerText(), /75 people.*Assembly review/s);
  await button(page,'Subtract 25 people').click();
  assert.match(await assessment(page).innerText(), /50 people.*Below the 75-person/s);
  await button(page,'One week earlier').click();
  assert.match(await assessment(page).innerText(), /Sep 9.*notice past due/is);
  await button(page,'Inspect planning board').click();
  const board = page.getByRole('dialog', {name:'Planning board'});
  assert.doesNotMatch(await board.innerText(), /Assembly review|Sound Device Permit/);
  assert.match(await board.innerText(), /May be required\s+Organizer notice\s+30 days before · Aug 10, 2026 · 2 days overdue/);
  await button(board,'Back to table').click();
  await button(page,'Remove green food stall').click();
  await button(page,'Move stage to street').click();
  assert.match(await assessment(page).innerText(), /17 days late.*Unplugged.*No food vendors/s);
  await button(page,'Place red food stall').click();
  const off = button(page,'Speakers off');
  assert.equal(await off.getAttribute('aria-description'), 'Connect speakers');
  await off.click();
  await button(page,'One week later').click();
  await button(page,'Add 25 people').click();
  await button(page,'Inspect planning board').click();
  const text = await board.innerText();
  assert.match(text, /45 days before · Aug 2, 2026 · 10 days overdue/);
  assert.match(text, /5 days before · Sep 11, 2026 · 30 days left/);
  assert.match(text, /30 days before · Aug 17, 2026 · 5 days left/);
  assert.match(text, /1 vendor at a public concert/);
});

test('Alternative previews always start from the actual plan; only Keep survives a reload', async t => {
  const page = await visit(t);
  const press = name => button(page,name).press('Enter');
  await press(/Plan the show/);
  await press('Remove green food stall');
  await press('Unfold alternatives');
  await press('Try the warehouse');
  assert.match(await assessment(page).innerText(), /Preview.*Warehouse.*Sep 16.*Assembly review.*1 vendor/s);
  await press('Inspect planning board');
  const board = page.getByRole('dialog', {name:'Planning board'});
  assert.match(await board.innerText(), /Preview.*Warehouse.*Assembly review/s);
  await page.keyboard.press('Escape');
  await press('Try Sep 30');
  assert.match(await assessment(page).innerText(), /Preview.*Street.*Sep 30.*49 days.*1 vendor/s);
  await press('Inspect planning board');
  assert.match(await board.innerText(), /Street.*Sep 30.*Large street event permit.*45 days before · Aug 16/s);
  await page.keyboard.press('Escape');
  await press('Revert');
  assert.match(await assessment(page).innerText(), /Street.*Sep 16.*10 days late.*1 vendor/s);
  await press('Unfold alternatives');
  await press('Try the warehouse');
  await press('Keep change');
  await press('Unfold alternatives');
  await press('Go acoustic');
  assert.match(await assessment(page).innerText(), /Unplugged/);
  await page.reload();
  await press(/Plan the show/);
  const saved = await assessment(page).innerText();
  assert.match(saved, /Warehouse.*Sep 16.*Sound permit possible.*1 vendor/s);
  assert.doesNotMatch(saved, /Preview/);
});

test('The wall board is selectable when looking right, and returns to the same viewpoint', async t => {
  const page = await visit(t);
  await button(page,/Plan the show/).click();
  await button(page,'Move stage to warehouse').click();
  await button(page,'Speakers on').click();
  await button(page,'Back to studio').click();
  const wall = button(page,'Inspect wall planning board');
  assert.equal(await wall.isVisible(), false);
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await wall.click();
  const board = page.getByRole('dialog', {name:'Planning board'});
  assert.match(await board.innerText(), /Warehouse.*Assembly review/s);
  assert.doesNotMatch(await board.innerText(), /Sound Device Permit/);
  await button(board,'Back to studio').click();
  assert.ok(await wall.isVisible());
  await page.keyboard.press('r');
  await wall.waitFor({state:'hidden'});
});

test('The drawing identifies the same movable concert, including a provisional move without WebGL', async t => {
  const page = await visit(t,{viewport:{width:390,height:844},hasTouch:true,isMobile:true},true);
  await button(page,/Plan the show/).tap();
  const stage = button(page,'Drag concert stage');
  assert.equal(await stage.innerText(),'Drag →');
  assert.match(await stage.getAttribute('aria-description'),/Night Shift.*Street.*10 days late.*Drag the tab or press to move to Warehouse/);
  await button(page,'Unfold alternatives').tap();
  await button(page,'Try the warehouse').tap();
  const preview = button(page,'Preview: Concert stage');
  assert.equal(await preview.innerText(),'Preview');
  assert.match(await preview.getAttribute('aria-description'),/Preview.*Night Shift.*Warehouse.*Assembly review/);
  assert.ok(await preview.isDisabled());
  await button(page,'Revert').tap();
  await stage.press('Enter');
  assert.ok(await stage.evaluate(el => el === document.activeElement));
  assert.equal(await stage.innerText(),'← Drag');
  assert.match(await stage.getAttribute('aria-description'),/^Night Shift.*Warehouse.*Assembly review.*Drag the tab or press to move to Street/);
  assert.match(await assessment(page).innerText(),/Warehouse.*Sep 16.*2 vendors/s);
});

test('A phone visitor can read first, plan without WebGL, leave via the telescope and return', async t => {
  const page = await visit(t, {viewport:{width:390,height:844}, hasTouch:true, isMobile:true}, true);
  const tap = name => button(page,name).tap();
  const artwork = () => page.locator('#art').getAttribute('src');
  await page.waitForFunction(() => document.querySelector('#art').naturalWidth > 0);
  const street = await artwork();
  await tap('Read the PopEngine book');
  await page.getByText(/A single New York City event/).first().waitFor();
  await tap('Next spread');
  await page.getByRole('dialog').getByText('May be required', {exact:true}).waitFor();
  await tap('Close');
  await tap(/Plan the show/);
  assert.ok(await desk(page).evaluate(d => d.scrollWidth === d.clientWidth));
  await tap('Move stage to warehouse');
  await tap('Speakers on');
  await tap('Remove red food stall');
  await tap('Back to studio');
  assert.notEqual(await artwork(), street);
  await tap('Read the PopEngine book');
  await tap('Close');
  await tap(/Plan the show/);
  assert.match(await assessment(page).innerText(), /Warehouse.*Unplugged.*1 vendor/s);
  await tap('Back to studio');
  await tap('Return to star chart');
  await page.waitForURL(/view=chart/);
  await page.goBack();
  await tap(/Plan the show/);
  assert.match(await assessment(page).innerText(), /Warehouse.*Unplugged.*1 vendor/s);
});

test('Touch drag works both ways, including after rotation. A preview leaves the model in view', async t => {
  const page = await visit(t, {viewport:{width:320,height:568}, hasTouch:true, isMobile:true}, true);
  const touch = await page.context().newCDPSession(page);
  const move = async target => {
    const center = async loc => {
      const {x,y,width,height} = await loc.boundingBox();
      return {x:x+width/2, y:y+height/2};
    };
    const start = await center(button(page,'Drag concert stage'));
    const end = await center(button(page,target));
    await touch.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[start]});
    await touch.send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:[end]});
    await touch.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
  };
  const tap = name => button(page,name).tap();
  await tap(/Plan the show/);
  await move('Move stage to warehouse');
  assert.match(await assessment(page).innerText(), /Assembly review/);
  await page.setViewportSize({width:568,height:320});
  await move('Move stage to street');
  assert.match(await assessment(page).innerText(), /10 days late/);
  await tap('Unfold alternatives');
  await tap('Try the warehouse');
  const stage = await button(page,'Preview: Concert stage').boundingBox();
  assert.ok(stage.y >= 50 && stage.y+stage.height <= 320, 'previewed stage visible below the desk heading');
  assert.ok(await desk(page).evaluate(d => d.scrollWidth === d.clientWidth));
  await tap('Back to studio');
  await tap(/Plan the show/);
  assert.match(await assessment(page).innerText(), /10 days late/);
});
