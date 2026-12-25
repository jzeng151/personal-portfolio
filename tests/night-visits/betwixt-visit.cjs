'use strict';
const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const url = new URL('betwixt.html', process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8843/explore/');
let browser;
before(async () => { browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || undefined}); });
after(async () => { await browser?.close(); });
async function square(t, {mobile = false, flat = false, path = '', reducedMotion = 'reduce', beforeVisit, waitUntil = 'load'} = {}) {
  const context = await browser.newContext({reducedMotion, hasTouch: mobile, isMobile: mobile,
    viewport: mobile ? {width: 390, height: 844} : {width: 1200, height: 750}});
  const errors = [];
  t.after(async () => { await context.close(); assert.deepEqual(errors, []); });
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', req => { if (req.method() !== 'GET') errors.push(req.method() + ' ' + req.url()); });
  if (flat) await context.route('**/three.min.js', route => route.abort());
  await beforeVisit?.(page);
  await page.goto(new URL(path, url).href, {waitUntil});
  await page.getByRole('group', {name:'Look around Wellspring'}).waitFor();
  page.setDefaultTimeout(6000);
  return page;
}
const button = (page, name) => page.getByRole('button', {name, exact: typeof name === 'string'});

const center = locator => locator.evaluate(b => {
  const r = b.getBoundingClientRect();
  const x = r.x+r.width/2, y = r.y+r.height/2;
  return {x,y,hit:b.contains(document.elementFromPoint(x,y))};
});

test('The writer’s journal stays in the square when I turn or walk past it', async t => {
  const p = await square(t);
  await p.locator('body[data-renderer=webgl] #depth').waitFor();
  const journal = button(p, 'Writer’s journal');
  const here = await center(journal);
  assert.ok(here.hit);
  await p.keyboard.press('ArrowRight');
  const turned = await center(journal);
  assert.ok(turned.hit && turned.x < here.x-80, 'The lectern did not turn with the fountain');
  await p.keyboard.press('Home');
  await p.keyboard.press('ArrowLeft');
  assert.ok((await center(journal)).x > here.x+80);
  await p.keyboard.press('w');
  assert.equal(await journal.evaluate(b=>getComputedStyle(b).pointerEvents),'none');
  await p.keyboard.press('j');
  await p.getByRole('dialog').getByRole('button',{name:'Story Graph'}).waitFor();
  await p.keyboard.press('Escape');
  await p.keyboard.press('r');
  assert.deepEqual(await center(journal),here);
  assert.equal(await p.locator('#wb-square button[data-do] :is(svg,span):visible').count(),0);
  await p.mouse.click(here.x,here.y);
  await button(p,'Pause story clock').click();
  await button(p,'Resume story clock').waitFor();
});

test('A first visit opens the uneasy market, not a comparison', async t => {
  const p = await square(t);
  assert.equal(await p.getByRole('slider').count(), 0, 'No comparison divider on arrival');
  assert.match(await p.title(), /market/i);
  assert.equal(await button(p, /hourglass/i).count(), 0);
  await button(p, /Nell.*Moss/).click();
  assert.match(await p.getByRole('dialog').innerText(), /three copper coins/i);
});

test('The visitor sees Nell while deciding, then the original square with the purchase', async t => {
  const p = await square(t,{mobile:true});
  await p.locator('body[data-renderer=webgl] #depth').waitFor();
  const girl = p.locator('#wb-square .wb-nell');
  for (const [width,height] of [[390,844],[640,360],[1200,750]]) {
    await p.setViewportSize({width,height});
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const here = await girl.boundingBox();
    await p.touchscreen.tap(here.x+here.width/2,here.y+here.height*.25);
    const dialog = p.getByRole('dialog');
    await button(dialog,'Buy Moss').waitFor();
    const shot = await girl.boundingBox(), content = await dialog.boundingBox();
    assert.ok(shot.height > here.height*1.5, 'Nell stays on stage, close enough to see her expression');
    assert.ok(shot.x+shot.width*.5 < content.x || shot.y+shot.height*.4 < content.y,'Dialogue covers Nell');
    if (width===1200) await button(dialog,'Buy Moss').tap();
    else await p.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    assert.deepEqual(await girl.boundingBox(),here,'The choice should not move the visitor');
  }
  await button(p,'Nell carrying Moss').waitFor();
  await button(p,/Hourglass by the journal/).tap();
  const cross=button(p,'Cross the fracture'), end=button(p,'End preview');
  const spot=await center(cross);
  assert.ok(spot.hit && (await center(end)).hit);
  const slider = p.getByRole('slider');
  await slider.press('Home');
  assert.deepEqual(await center(cross),spot,'Moving the wipe cannot move the fracture');
  await p.keyboard.press('a');
  assert.ok((await center(cross)).x>spot.x+80);
  await cross.tap();
  await button(p,'Step through').tap();
  await button(p,'Return through the fracture').tap();
  await button(p,'Nell carrying Moss').waitFor();
});

for(const mobile of [false,true]) test(`The toymaker frames Nell and Moss together (${mobile?'portrait':'wide'})`,async t=>{
  const p=await square(t,{mobile});
  await p.locator('body[data-renderer=webgl] #depth').waitFor();
  await p.keyboard.press('w');
  const {height,width}=p.viewportSize();
  const girl=button(p,'Nell and Moss at the toy stall');
  const bear=button(p,'Moss at the toy stall');
  for(const character of [girl,bear]) {
    const rect=await character.boundingBox();
    assert.ok((await center(character)).hit && rect.y>44 && rect.y+rect.height<height-6 &&
      rect.x>3 && rect.x+rect.width<width-3,JSON.stringify(rect));
  }
  await bear.click();
  await button(p,'Buy Moss').waitFor();
});

test('A drag starting on the invitation looks around; a tap and drag deliver it', async t => {
  const p=await square(t);
  await p.locator('body[data-renderer=webgl] #depth').waitFor();
  const letter=button(p,'Sealed letter for the guard');
  const here=await center(letter);
  await p.mouse.move(here.x,here.y);
  await p.mouse.down();
  await p.mouse.move(here.x-71,here.y,{steps:4});
  await p.mouse.up();
  assert.ok((await center(letter)).x < here.x-40,'dragging across the letter must turn the camera');
  assert.equal(await p.getByRole('dialog').count(),0);
  const turned=await center(letter);
  await p.mouse.click(turned.x,turned.y);
  const note=p.getByRole('dialog');
  await note.getByRole('img',{name:'Sealed invitation'}).dragTo(button(note,'Deliver the invitation'));
  await p.keyboard.press('j');
  assert.match(await note.innerText(),/delivered the invitation/);
  await button(note,'Lantern').click();
  await button(note,'Journal').click();
  await button(note,'Revisit Letter').click();
  await button(note,'Hide the letter').click();
  await p.keyboard.press('j');
  assert.match(await note.innerText(),/hid the invitation/);
});

test('Both visible bears can be inspected across the wipe, and crossing fits short screens', async t => {
  const p=await square(t);
  await p.locator('body[data-renderer=webgl] #depth').waitFor();
  await choose(p,/Sealed letter/,'Hide the letter');
  await button(p,/Hourglass by/).click();
  const divider=p.getByRole('slider');
  for(let i=0;i<4;i++)await divider.press('ArrowLeft');
  const bears=p.getByRole('button',{name:/Inspect Moss/});
  assert.equal(await bears.count(),2,'The stall is on the left and the broken fountain on the right');
  for (const bear of await bears.all()) {
    const pt=await center(bear);
    assert.ok(pt.hit);
    await p.mouse.click(pt.x,pt.y);
    await p.getByRole('dialog').getByRole('img',{name:/Torn Moss/}).waitFor();
    await p.keyboard.press('Escape');
  }
  await p.setViewportSize({width:640,height:360});
  await button(p,'Cross the fracture').click();
  const crossing=await center(button(p,'Step through'));
  assert.ok(crossing.hit && crossing.y<334,'Crossing should not need scrolling');
  await p.keyboard.press('Escape');
  assert.equal(await divider.getAttribute('aria-valuenow'),'30');
  await button(p,'End preview').click();
  await button(p,'The guard’s letter').waitFor();
  await p.keyboard.press('w');
  assert.equal(await p.locator('#wb-square button:focus-visible').count(),0,
    'Travel must dismiss the old keyboard label, even if the journal has left the view');
});

async function choose(p, item, decision) {
  await button(p, item).click();
  await button(p.getByRole('dialog'), decision).click();
}

test('Pass the sealed letter to the guard by hand and see where it went', async t => {
  const p = await square(t, {flat:true});
  const dialog = p.getByRole('dialog');
  await button(p, /Sealed letter/).click();
  const letter = dialog.getByRole('img', {name:'Sealed invitation'});
  assert.ok(await letter.isVisible(), 'The letter itself is available to move');
  await letter.dragTo(button(dialog, 'Deliver the invitation'));
  await button(p, /The guard’s letter/).click();
  assert.ok(await dialog.getByRole('img', {name:/invitation in the guard’s hand/i}).isVisible());
  assert.match(await dialog.innerText(), /delivered the invitation/);
});
test('Nell’s coppers buy an intact bear. Across the fracture, torn Moss needs a wrap', async t => {
  const p = await square(t, {flat:true, mobile:true});
  const dialog = p.getByRole('dialog');
  const tap = name => button(p,name).tap();
  const picture = name => dialog.getByRole('img',{name});
  await tap(/Nell and Moss/);
  assert.ok(await picture(/three copper coins/i).isVisible());
  await tap('Buy Moss');
  await tap(/Hourglass by Nell/);
  await tap(/Inspect Nell/);
  assert.ok(await picture(/Intact Moss.*red scarf/i).isVisible());
  const torn = picture(/Torn Moss.*loose ear.*cotton.*red scarf/i);
  assert.ok(await torn.isVisible());
  assert.notDeepEqual(await torn.screenshot(), await picture(/Intact Moss/).screenshot());
  assert.equal(await button(dialog,/Lift Moss out/).count(),0);
  await p.keyboard.press('Escape');
  await tap('Cross the fracture');
  await tap('Step through');
  await tap('Moss in the pool');
  assert.ok(await torn.isVisible());
  await tap('Lift Moss out');
  await tap('Rescued Moss');
  assert.ok(await picture(/Moss wrapped in cloth/).isVisible());
  await p.keyboard.press('Escape');
  await tap('Return through the fracture');
  await tap(/Signal lantern/);
  await tap('Light the road');
  await tap(/Signal lantern/);
  assert.ok(await picture(/lantern.*gold flame/i).isVisible());
});

test('The match lights the lantern. The project book follows a revised personal outcome, even across the fracture', async t => {
  const p = await square(t,{flat:true});
  const dialog = p.getByRole('dialog');
  await choose(p, /Sealed letter/, 'Deliver the invitation');
  await choose(p, /Nell and Moss/, 'Buy Moss');
  await button(p, /Signal lantern/).click();
  await button(dialog,'Light the road').dragTo(button(dialog,'Light the wick'));
  assert.match(await p.title(), /truce/i);
  async function checkBook(draft) {
    await button(p,/Read the Betwixt and Between book/).click();
    await dialog.getByAltText(`${draft} · Timeline of a sample draft`).waitFor();
    await p.keyboard.press('Escape');
  }
  await crossToOther(p);
  assert.match(await p.title(),/ruins/i);
  await checkBook('Truce');
  await button(p,'Return through the fracture').click();
  await revise(p,'Letter','Hide the letter');
  await checkBook('War');
  await button(p,/Nell carrying Moss/).waitFor();
});

test('The pass needs both a letter and a light. A revision keeps the letter but undoes an impossible rescue', async t => {
  const p = await square(t);
  await choose(p, /Nell and Moss/, 'Keep the coins');
  await choose(p, /Sealed letter/, 'Deliver the invitation');
  assert.match(await p.title(), /uneasy market/i);
  await choose(p, /Signal lantern/, 'Leave the road dark');
  assert.match(await p.title(), /ruins/i);
  await choose(p, /Moss in the pool/, 'Lift Moss out');
  await p.reload();
  await button(p, /Writer’s journal/).click();
  const page = p.getByRole('dialog');
  assert.match(await page.innerText(), /lifted Moss/);
  await button(page, 'Revisit Rescue').click();
  await button(page, 'Leave Moss in the pool').click();
  await choose(p, /Moss in the pool/, 'Lift Moss out');
  await button(p, /Writer’s journal/).click();
  await button(page, 'Story Graph').click();
  await button(page, 'Nell').click();
  await button(page, 'Revisit Nell').click();
  await button(page, 'Buy Moss').click();
  assert.match(await p.title(), /ruins/i);
  await button(p, /Writer’s journal/).click();
  assert.doesNotMatch(await page.innerText(), /lifted Moss/);
  assert.match(await page.innerText(), /delivered the invitation/);
  await button(page, 'Revisit Lantern').click();
  await button(page, 'Light the road').click();
  assert.match(await p.title(), /truce/i);
  await p.reload();
  await button(p, /Nell carrying Moss/).waitFor();
  assert.match(await p.title(), /truce/i);
});

test('Walking to the toymaker clears the letter hint but keeps last call through redraws', async t => {
  const p = await square(t, {mobile:true, reducedMotion:'no-preference', beforeVisit: async page => {
    await page.setViewportSize({width:844, height:390});
    await page.clock.install({time:0});
    await page.clock.pauseAt(60000);
  }});
  await p.locator('body[data-renderer=webgl] #depth').waitFor();
  const voice = p.locator('#wb-voice');
  assert.match(await voice.innerText(), /read the letter/);
  await p.keyboard.press('w');
  await p.clock.runFor(1000);
  assert.equal(await p.locator('.wb-letter.wb-unseen').count(), 1);
  assert.equal(await voice.textContent(), '', 'The hint should disappear before its timeout');

  // fastForward fires the story interval once per jump. Run the warning second
  // frame by frame so the square redraws with the letter still offscreen.
  const tick = async seconds => {
    for (let i = 0; i < seconds; i++) await p.clock.fastForward(1000);
  };
  await tick(103);
  assert.equal(await voice.textContent(), '');
  await p.clock.runFor(1100);
  assert.match(await voice.innerText(), /Last call!/);
  assert.ok(await voice.isVisible());
  await tick(14);
  assert.equal(await voice.textContent(), '');
  assert.equal(await button(p, 'Nell and Moss at the toy stall').count(), 1);
  await tick(1);
  assert.match(await voice.innerText(), /Nell left the stall empty-handed/);
  assert.equal(await button(p, 'Nell’s three coins').count(), 1);
});

test('Reading the field guide pauses the stall clock without cancelling Nell’s turn', async t => {
  const p=await square(t,{beforeVisit:page=>page.clock.install()});
  await button(p,'Open field guide').click();
  await p.clock.runFor(125000);
  await p.keyboard.press('Escape');
  assert.equal(await button(p,'Nell and Moss at the toy stall').count(),1);
  await p.clock.runFor(125000);
  await button(p,'Nell’s three coins').waitFor();
});

const timedSquare = t => square(t, {flat:true, beforeVisit: p => p.clock.install()});
async function revise(p, item, decision) {
  await button(p, /Writer’s journal/).click();
  await choose(p, `Revisit ${item}`, decision);
}

test('Revising the invitation changes Nell’s automatic decision in both directions, not her explicit choices', async t => {
  const p = await timedSquare(t);
  const journal = p.getByRole('dialog');
  await choose(p, /Sealed letter/, 'Deliver the invitation');
  await choose(p, /Signal lantern/, 'Light the road');
  await p.clock.runFor(28000);
  await button(p, /Nell carrying Moss/).waitFor();
  await revise(p, 'Letter', 'Hide the letter');
  await button(p, /Writer’s journal/).click();
  assert.match(await journal.innerText(), /While you were away, Nell left the stall empty-handed/);
  await p.keyboard.press('Escape');
  await choose(p, /Moss in the pool/, 'Lift Moss out');
  await p.reload();
  await button(p, 'Rescued Moss').waitFor();
  await revise(p, 'Letter', 'Deliver the invitation');
  await p.reload();
  await button(p, /Writer’s journal/).click();
  assert.match(await journal.innerText(), /While you were away, Nell bought Moss/);
  assert.doesNotMatch(await journal.innerText(), /lifted Moss/);
  await choose(p, 'Revisit Nell', 'Keep the coins');
  await revise(p, 'Letter', 'Hide the letter');
  await revise(p, 'Letter', 'Deliver the invitation');
  await button(p, /Writer’s journal/).click();
  assert.match(await journal.innerText(), /Nell kept her coins/);
  await choose(p, 'Revisit Nell', 'Buy Moss');
  await revise(p, 'Letter', 'Hide the letter');
  await button(p, /Writer’s journal/).click();
  assert.match(await journal.innerText(), /Nell bought Moss with her three coppers/);
});

test('Only decisions before Nell’s automatic turn count, even when a later signal leaves the town in ruins', async t => {
  const p = await timedSquare(t);
  await choose(p, /Sealed letter/, 'Deliver the invitation');
  await p.clock.runFor(130000);
  await button(p, /Nell carrying Moss/).waitFor();
  await choose(p, /Signal lantern/, 'Leave the road dark');
  await p.reload();
  await button(p, /Nell carrying Moss/).waitFor();
  await revise(p, 'Letter', 'Hide the letter');
  assert.ok(await button(p, 'Moss in the pool').isVisible());
  await choose(p, /Moss in the pool/, 'Lift Moss out');
  await revise(p, 'Letter', 'Deliver the invitation');
  assert.match(await p.title(), /ruins/i);
  await button(p, /Nell carrying Moss/).waitFor();
  await button(p, /Writer’s journal/).click();
  assert.doesNotMatch(await p.getByRole('dialog').innerText(), /lifted Moss/);
});

async function rescueAfterDark(p) {
  await choose(p, /Signal lantern/, 'Leave the road dark');
  await p.clock.runFor(35000);
  await button(p, /Writer’s journal/).click();
  await choose(p, 'Rescue', 'Lift Moss out');
}

test('Glass taken after the rescue cannot be used when revisiting the earlier lantern', async t => {
  const p = await timedSquare(t);
  const journal = p.getByRole('dialog');
  const solidLinks = () => journal.locator('.wb-link').evaluate(path => path.getTotalLength());
  await choose(p, /Sealed letter/, 'Deliver the invitation');
  await rescueAfterDark(p);
  await button(p, /Writer’s journal/).click();
  await button(journal, 'Story Graph').click();
  const beforeGlass = await solidLinks();
  await p.keyboard.press('Escape');
  await choose(p, /Red jug/, 'Take the blue glass');
  await button(p, /Writer’s journal/).click();
  await button(journal, 'Revisit Lantern').click();
  assert.equal(await button(journal, 'Signal the ferry').count(), 0);
  assert.doesNotMatch(await journal.innerText(), /ferryman will recognize it/);
  await button(journal, 'Leave the road dark').click();
  await p.reload();
  await button(p, 'Rescued Moss').waitFor();
  await button(p, /Writer’s journal/).click();
  assert.match(await journal.innerText(), /left the road dark.*Nell left the stall empty-handed.*lifted Moss.*took a blue lens/s);
  await button(journal, 'Story Graph').click();
  assert.equal(await solidLinks(), beforeGlass, 'The later glass adds no solid link to the earlier signal');
  await button(journal, 'Lantern').click();
  await button(journal, 'Revisit Lantern').click();
  assert.equal(await button(journal, 'Signal the ferry').count(), 0);
  await button(journal, 'Light the road').click();
  assert.match(await p.title(), /truce/i);
});

test('Glass taken before the lantern still lets a revision signal the ferry and change Nell’s turn', async t => {
  const p = await timedSquare(t);
  const journal = p.getByRole('dialog');
  await choose(p, /Sealed letter/, 'Deliver the invitation');
  await choose(p, /Red jug/, 'Take the blue glass');
  await rescueAfterDark(p);
  await p.reload();
  await button(p, 'Rescued Moss').waitFor();
  await button(p, /Writer’s journal/).click();
  await button(journal, 'Story Graph').click();
  await button(journal, 'Lantern').click();
  await button(journal, 'Revisit Lantern').click();
  assert.match(await journal.innerText(), /ferryman will recognize it/);
  await button(journal, 'Signal the ferry').click();
  await p.reload();
  await button(p, /Nell carrying Moss/).waitFor();
  assert.match(await p.title(), /truce/i);
  await button(p, /Writer’s journal/).click();
  assert.match(await journal.innerText(), /took a blue lens.*signaled the ferry.*While you were away, Nell bought Moss/s);
  assert.doesNotMatch(await journal.innerText(), /lifted Moss/);
});

test('Restoring an old out-of-order ferry signal drops only the impossible signal', async t => {
  const p = await timedSquare(t);
  // A previous version could save this order after revisiting the lantern.
  await p.evaluate(() => localStorage.setItem('nv.wellspring.visit.1', JSON.stringify({events:[
    {id:'letter', value:'send'}, {id:'lamp', value:'ferry'}, {id:'nell', value:'auto-buy'}, {id:'jug', value:'take'},
  ], seconds:0, glimpse:'letter', flipped:false, paused:false})));
  await p.reload();
  await button(p, /Writer’s journal/).click();
  const journal = p.getByRole('dialog');
  assert.doesNotMatch(await journal.innerText(), /signaled the ferry|Revisit Lantern/);
  assert.match(await journal.innerText(), /delivered the invitation.*Nell bought Moss.*took a blue lens/s);
  await choose(p, 'Lantern', 'Signal the ferry');
  await button(p, /Writer’s journal/).click();
  assert.match(await journal.innerText(), /took a blue lens.*signaled the ferry/s);
});

test('Hourglass is read-only, even at either edge. A deliberate crossing has its own fixed past', async t => {
  const p = await square(t, {mobile:true,flat:true});
  const tap = name => button(p,name).tap();
  await tap(/Red jug/);
  await tap('Take the blue glass');
  await p.getByRole('img',{name:/Golden fracture/}).waitFor();
  await tap(/Hourglass by/);
  const split = p.getByRole('slider');
  await split.press('Home');
  assert.equal(await split.getAttribute('aria-valuenow'),'0');
  await tap(/Inspect.*letter/i);
  const dialog = p.getByRole('dialog');
  assert.match(await dialog.innerText(), /The other market|Other Wellspring/);
  assert.equal(await button(dialog,/Deliver|Revisit|Take the blue/).count(),0);
  await tap('Story Graph');
  assert.equal(await button(dialog,/Revisit/).count(),0);
  await p.keyboard.press('Escape');
  await split.press('End');
  assert.equal(await split.getAttribute('aria-valuenow'),'100');
  await tap('End preview');
  assert.match(await p.title(), /uneasy market/i);
  assert.equal(new URL(p.url()).hash,'');
  await tap(/Journal hourglass/);
  await tap('Cross the fracture');
  assert.match(await dialog.innerText(), /this browser/);
  await tap('Step through');
  assert.match(await p.title(), /ruins/i);
  await tap(/Writer’s journal/);
  assert.equal(await button(dialog,/Revisit|Start over/).count(),0);
  await tap('Rescue');
  await tap('Lift Moss out');
  await tap('Return through the fracture');
  await tap(/Writer’s journal/);
  assert.match(await dialog.innerText(), /took a blue lens/);
  assert.doesNotMatch(await dialog.innerText(), /lifted Moss|kept her coins/);
  await p.keyboard.press('Escape');
  await tap(/Signal lantern/);
  await tap('Signal the ferry');
  await tap(/Sealed letter/);
  await tap('Hide the letter');
  await tap(/Nell and Moss/);
  await tap('Buy Moss');
  assert.match(await p.title(), /truce/i);
  await tap(/Writer’s journal/);
  await tap('Revisit Jug');
  await tap('Leave the glass');
  assert.match(await p.title(), /uneasy market/i);
});

for (const script of ['keepsakes/books.js', 'projects.js']) {
  test(`A missing ${script} leaves a touch exit and lets the reader reopen without losing the story`, async t => {
    const pattern = `**/worlds/${script}`;
    const gate = Promise.withResolvers();
    let requests = 0;
    const p = await square(t, {flat:true, mobile:true, beforeVisit: page => page.route(pattern, async route => {
      if (++requests === 1) return route.abort();
      if (requests === 2) return route.fulfill({contentType:'text/javascript', body:''});
      await gate.promise;
      return route.continue();
    })});
    const open = () => button(p, /Read the Betwixt and Between book/).tap();
    const dialog = p.getByRole('dialog');
    const close = button(dialog, 'Close');
    await choose(p, /Nell and Moss/, 'Buy Moss');
    await open();
    assert.ok(await close.isVisible(), 'A failed reader must not trap touch users');
    await dialog.getByText(/try again/i).waitFor();
    await close.tap();
    assert.equal(await dialog.count(), 0);
    const loading = p.waitForRequest(pattern);
    await open();
    await loading;
    await close.tap();
    await open();
    gate.resolve();
    await dialog.getByRole('heading', {name:'Betwixt and Between'}).waitFor();
    assert.equal(requests, 3, 'Reopening during a retry shares the pending script');
    await close.tap();
    await button(p, /Nell carrying Moss/).waitFor();
  });
}

test('Keyboard discovery leaves Nell reachable. Book, shelf and chart preserve the story', async t => {
  const p = await square(t, {flat:true, mobile:true});
  const key = input => p.keyboard.press(input);
  const enter = item => button(p, item).press('Enter');
  for (let i=0; i<10 && !await button(p,/Nell and Moss/).evaluate(b => document.activeElement===b); i++) await key('Tab');
  assert.ok(await button(p,/Nell and Moss/).evaluate(b => document.activeElement===b));
  await key('Enter');
  await enter('Buy Moss');
  await button(p,/Hourglass by Nell/).waitFor();
  const reachable = await button(p,/Nell carrying Moss/).evaluate(b => {
    const r=b.getBoundingClientRect();
    return b.contains(document.elementFromPoint(r.x + r.width/2,r.y + r.height/4));
  });
  assert.ok(reachable, 'the hourglass should not cover Nell’s face');
  await enter(/Read the Betwixt and Between book/);
  const dialog = p.getByRole('dialog');
  await dialog.getByRole('heading',{name:'Betwixt and Between'}).waitFor();
  await dialog.locator('img').first().evaluate(image=>image.decode());
  await key('Escape');
  assert.equal(await dialog.count(),0);
  await enter(/Read the Betwixt and Between book/);
  await enter(/Visit Wellspring/);
  assert.equal(await dialog.count(),0);
  await button(p,/Nell carrying Moss/).waitFor();
  await enter(/Return to star chart/);
  await p.waitForURL(/view=chart/);
  await p.goBack();
  await button(p,/Nell carrying Moss/).waitFor();
  await enter(/Read the Betwixt and Between book/);
  await enter(/Back to shelf/);
  await enter(/Doodle-Do/);
  await enter(/Frame 2/);
  await enter(/Next spread/);
  await enter(/Beside the frames/);
  await enter(/Back to shelf/);
  await enter(/SoilSense/);
  await enter(/Visit the satellite/);
  await p.waitForURL(/view=soilsense/);
});

test('A missed encounter waits through reading, preview and crossing. Aid changes only the second square', async t => {
  const p = await timedSquare(t);
  await button(p,/Red jug/).click();
  await p.clock.runFor(130000);
  await p.keyboard.press('Escape');
  await p.clock.runFor(2000);
  await button(p,/Hourglass by Jug/).click();
  await p.clock.runFor(130000);
  await button(p,'Cross the fracture').click();
  await button(p,'Step through').click();
  await p.clock.runFor(130000);
  await choose(p, /Red jug/, 'Take the blue glass');
  await choose(p, /Signal lantern/, 'Call a relief boat');
  await choose(p, /Moss in the pool/, 'Lift Moss out');
  assert.match(await p.title(), /rebuilt market/i);
  await button(p, 'Return through the fracture').click();
  await button(p,/Nell and Moss/).waitFor();
  await p.clock.runFor(130000);
  await button(p,/Writer’s journal/).click();
  assert.match(await p.getByRole('dialog').innerText(), /While you were away/);
  await button(p, 'Revisit Nell').click();
  await button(p, 'Buy Moss').click();
  await button(p,/Writer’s journal/).click();
  await button(p, 'Start over').click();
  await button(p, 'Erase my story').click();
  await p.reload();
  await button(p,/Nell and Moss/).waitFor();
  assert.equal(await button(p,/hourglass/i).count(),0);
  await button(p,/Red jug/).click();
  await p.keyboard.press('Escape');
  await p.clock.runFor(2000);
  await button(p,/Hourglass by Jug/).click();
  await button(p,'Cross the fracture').click();
  await button(p,'Step through').click();
  assert.match(await p.title(), /rebuilt market/i);
});

function holdShelf(requests) {
  return page => {
    page.setDefaultTimeout(6000);
    return page.route(u => /\/(?:visits\/(?:textiles|props)\.js|sprouts\.webp)$/.test(u.pathname), route => {
      // Leave the request pending until teardown, not an immediate network error.
      requests.push(route.request().url());
    });
  };
}

test('Classic Wellspring reaches the toymaker without the story shelf', async t => {
  const requests = [];
  const p = await square(t,{path:'./?view=betwixt&controls=classic',waitUntil:'commit',beforeVisit:holdShelf(requests)});
  await p.locator('body[data-renderer=webgl] #depth').waitFor();
  await p.keyboard.press('w');
  assert.equal(await p.locator('.bearing span').innerText(),'The toymaker');
  assert.deepEqual(requests,[]);
});

test('Classic, Studio, old hashes and split links keep the original walkthrough without the story shelf', async t => {
  const requests = [];
  const p = await square(t,{flat:true,path:'?controls=classic',waitUntil:'commit',beforeVisit:holdShelf(requests)});
  assert.equal(await p.getByRole('slider').getAttribute('aria-valuenow'),'50');
  const returnUrl = new URL(await p.getByRole('link',{name:'Back to telescope'}).getAttribute('href'),url);
  assert.equal(returnUrl.searchParams.get('controls'),'classic');
  // Separate hash links with full navigations so each tests a cold start.
  for (const path of ['#market','?studio=1&edition=original','#ruins','?studio=1','#flood','?split=50']) {
    await p.goto(url.href + path,{waitUntil:'commit'});
    const slider = p.getByRole('slider');
    await slider.waitFor();
    const expected = path === '#market' ? '100' : path === '#ruins' || path === '#flood' ? '0' : '50';
    await p.waitForFunction(expected => document.querySelector('[role=slider]').getAttribute('aria-valuenow') === expected, expected);
    await button(p,'Illustrated view · Retry 3D').waitFor();
    assert.equal(await button(p,/Writer’s journal/).count(),0);
    await slider.press(expected === '0' ? 'End' : 'Home');
    assert.equal(await slider.getAttribute('aria-valuenow'),expected === '0' ? '100' : '0');
  }
  assert.deepEqual(requests,[]);
});

test('An illustrated story can meet Nell before the shelf artwork arrives', async t => {
  const requests = [];
  const p = await square(t,{flat:true,waitUntil:'commit',beforeVisit:holdShelf(requests)});
  await button(p,'Illustrated view · Retry 3D').waitFor();
  await button(p,/Nell and Moss/).click();
  await button(p,'Buy Moss').waitFor();
  // The illustrated chart button has its own image, but needs no 3D model.
  assert.ok(requests.every(src => src.endsWith('/sprouts.webp')));
});

test('Retry 3D restores the story shelf after an empty textile script without losing Nell’s purchase', async t => {
  const pattern = '**/visits/textiles.js';
  const p = await square(t,{beforeVisit:page => page.route(pattern,route =>
    route.fulfill({contentType:'text/javascript',body:''}))});
  await p.locator('body[data-renderer=illustration] #art').waitFor();
  await choose(p,/Nell and Moss/,'Buy Moss');
  await p.unroute(pattern);
  await button(p,'Illustrated view · Retry 3D').click();
  await p.locator('body[data-renderer=webgl] #depth').waitFor();
  await button(p,/Nell carrying Moss/).waitFor();
  await p.locator('.nv-modeled [data-book]').press('Enter');
  await p.getByRole('dialog').getByRole('heading',{name:'Betwixt and Between'}).waitFor();
  await p.keyboard.press('Escape');
  await p.locator('.nv-modeled [data-chart]').press('Enter');
  await p.waitForURL(/view=chart/,{waitUntil:'commit'});
});

test('Dragging the live wipe to an edge survives WebGL loss without crossing or changing the URL', async t => {
  const p = await square(t, {reducedMotion:'no-preference'});
  await p.locator('body[data-renderer=webgl] #depth').waitFor();
  await button(p, 'Moss at the toy stall').click();
  await p.keyboard.press('Escape');
  await button(p,/Hourglass by the journal/).click();
  const split = p.getByRole('slider');
  await split.waitFor();
  const box = await split.boundingBox();
  await p.mouse.move(box.x + box.width/2,box.y + box.height/2);
  await p.mouse.down();
  await p.mouse.move(1,box.y + box.height/2,{steps:6});
  await p.mouse.up();
  assert.equal(await split.getAttribute('aria-valuenow'),'0');
  assert.equal(p.url(),url.href);
  await p.locator('#depth').evaluate(canvas => (canvas.getContext('webgl2') || canvas.getContext('webgl')).getExtension('WEBGL_lose_context').loseContext());
  await p.locator('body[data-renderer=illustration] #art').waitFor();
  assert.equal(await split.getAttribute('aria-valuenow'),'0');
  await p.keyboard.press('Escape');
  assert.match(await p.title(), /uneasy market/i);
  await p.reload();
  await button(p,/Hourglass by the journal/).waitFor();
  await button(p,/Nell and Moss/).waitFor();
});

async function sharedSquare(t) {
  const first = await square(t, {flat:true});
  await choose(first, /Red jug/, 'Take the blue glass');
  await button(first, /Hourglass by/).waitFor();
  const second = await first.context().newPage();
  second.setDefaultTimeout(6000);
  await second.goto(url.href);
  await button(second, /Hourglass by/).waitFor();
  return [first, second];
}

async function crossToOther(p) {
  await button(p, /Hourglass by/).click();
  await p.getByRole('button').filter({hasText:'Cross'}).click();
  await button(p, 'Step through').click();
}

test('A conflicting rescue in the other Wellspring does not discard a personal invitation', async t => {
  const [first, second] = await sharedSquare(t);
  for (const p of [first, second]) {
    await crossToOther(p);
    await button(p, /Writer’s journal/).click();
    await choose(p, 'Rescue', 'Lift Moss out');
  }
  assert.match(await second.getByRole('alert').innerText(), /won’t be saved/);
  await button(second, 'Return through the fracture').click();
  await choose(second, /Sealed letter/, 'Deliver the invitation');
  assert.equal(await second.getByRole('alert').count(), 0);
  await button(second, /Writer’s journal/).click();
  assert.match(await second.getByRole('dialog').innerText(), /Personal story · Saved/);
  await second.keyboard.press('Escape');
  await crossToOther(second);
  assert.match(await second.getByRole('alert').innerText(), /won’t be saved/);
  await choose(second, /Red jug/, 'Take the blue glass');
  await button(second, /Writer’s journal/).click();
  assert.match(await second.getByRole('dialog').innerText(), /won’t be saved/);
  await second.reload();
  await button(second, /Writer’s journal/).click();
  assert.match(await second.getByRole('dialog').innerText(), /You delivered the invitation/);
  await second.keyboard.press('Escape');
  await crossToOther(second);
  await button(second, /Writer’s journal/).click();
  const other = await second.getByRole('dialog').innerText();
  assert.match(other, /You lifted Moss/);
  assert.doesNotMatch(other, /You took a blue lens/);
});

test('A stale personal choice cannot overwrite another tab or block a rescue in the other Wellspring', async t => {
  const [first, second] = await sharedSquare(t);
  await choose(first, /Sealed letter/, 'Hide the letter');
  await choose(second, /Sealed letter/, 'Deliver the invitation');
  assert.match(await second.getByRole('alert').innerText(), /won’t be saved/);
  await crossToOther(second);
  assert.equal(await second.getByRole('alert').count(), 0);
  await choose(second, /Moss in the pool/, 'Lift Moss out');
  await button(second, 'Return through the fracture').click();
  assert.match(await second.getByRole('alert').innerText(), /won’t be saved/);
  await second.reload();
  await button(second, /Writer’s journal/).click();
  assert.match(await second.getByRole('dialog').innerText(), /You hid the invitation/);
  await second.keyboard.press('Escape');
  await crossToOther(second);
  await button(second, /Rescued Moss/).waitFor();
});

test('When site storage is blocked the visit is playable and visibly unsaved', async t => {
  const p = await square(t, {flat:true});
  await p.addInitScript(() => { Object.defineProperty(window, 'localStorage', {get() { throw Error('blocked'); }}); });
  await p.reload();
  await choose(p, /Nell and Moss/, 'Buy Moss');
  assert.match(await p.getByRole('alert').innerText(), /won’t be saved/);
  await button(p,/Writer’s journal/).click();
  assert.match(await p.getByRole('dialog').innerText(), /Nell bought Moss/);
});
