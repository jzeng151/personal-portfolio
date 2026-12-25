// Run with the same NIGHT_VISITS_URL, NODE_PATH and BROWSER_CHANNEL as spatial.cjs.
const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8908/explore/';
let browser;
before(async () => {
  browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL, args:['--enable-unsafe-swiftshader']});
});
after(() => browser?.close());
const button = (p, name) => p.getByRole('button', {name, exact:typeof name === 'string'});
const dialog = (p, name) => p.getByRole('dialog', {name});
async function visitPage(t, {phone=false, flat=false, reducedMotion='reduce', viewport=phone ? {width:375,height:812} : {width:1280,height:800}}) {
  const context = await browser.newContext({viewport, hasTouch:phone, reducedMotion});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  t.after(async () => { await context.close(); assert.deepEqual(errors, []); });
  page.setDefaultTimeout(8000);
  if (flat) await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.includes('webgl') ? null : context.call(this, type, ...args);
    };
  });
  return page;
}
async function visit(t, options = {}) {
  const page = await visitPage(t,options);
  await page.goto(base+'?view=renshuu'+(options.arcade ? '&street=arcade' : ''));
  await page.locator(options.flat ? 'body[data-graphics-error]' : 'body.immersive').waitFor();
  await charm(page).waitFor();
  return page;
}

test('the map is folded in the bag, leaving all four counters on the same walk', async t => {
  const p = await visit(t,{phone:true});
  assert.equal(await button(p,/^Visit the /).count(),4);
  assert.equal(await button(p,/Take the alley|Open the neighborhood map/).count(),0);
  await charm(p).tap();
  await button(dialog(p,'Shoulder bag'),'Open the neighborhood map').tap();
  const map = dialog(p,'Neighborhood map');
  await button(map,'Show route to fruit stand').tap();
  await button(map,'Show route to croquette stall').tap();
  assert.equal(await button(map,'Show route to fruit stand').innerText(),'Fruit stand');
  assert.equal(await button(map,'Walk to croquette stall').innerText(),'Walk →');
  assert.match(await map.innerText(),/lantern/);
  assert.doesNotMatch(await map.innerText(),/alley/i);
  await button(map,'Close map').tap();
  assert.equal(await p.getByRole('dialog').count(),0);
  assert.ok(await charm(p).evaluate(node => node === document.activeElement));
});

const painted = p => p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
async function mapWalk(p,shop) {
  await charm(p).tap();
  await button(p,'Open the neighborhood map').tap();
  await button(p,`Show route to ${shop}`).tap();
  await button(p,`Walk to ${shop}`).tap();
}

async function loseContext(p) {
  return p.locator('#world-view').evaluate(canvas => {
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    const extension = gl.getExtension('WEBGL_lose_context');
    extension?.loseContext();
    return !!extension;
  });
}

const mobile = {phone:true,viewport:{width:390,height:844}};
async function delayedStreet(t,choose,options=mobile) {
  const p = await visitPage(t,options);
  const gate = Promise.withResolvers();
  await p.route('**/scenes/street.js',async route => {await gate.promise; await route.continue();});
  try {
    const requested = p.waitForRequest('**/scenes/street.js');
    await p.goto(base+'?view=renshuu',{waitUntil:'domcontentloaded'});
    await requested;
    await choose(p);
    assert.equal(await p.locator('body.immersive').count(),0);
  } finally {gate.resolve();}
  return p;
}

async function atBookstore(p) {
  await p.locator('body.immersive').waitFor();
  await painted(p);
  assert.equal(await p.locator('.bearing span').textContent(),'Harbour gate');
  assert.equal(await p.getByRole('dialog').count(),0);
  const books = button(p,'Visit the used bookstore');
  const box = await books.boundingBox();
  assert.ok(box.width>=44 && box.height>=44,JSON.stringify(box));
  return books;
}

for (const arrival of ['ready','delayed','Retry 3D']) test(`the map walk reaches the bookstore once (${arrival})`,async t => {
  const choose = p => mapWalk(p,'used bookstore');
  const retry = arrival==='Retry 3D';
  let p;
  if (arrival==='delayed') p = await delayedStreet(t,choose);
  else {
    p = await visit(t,mobile);
    if (retry) {
      if (!await loseContext(p)) return t.skip('WEBGL_lose_context unavailable');
      await p.locator('#retry-3d').waitFor();
    }
    await choose(p);
    if (retry) await p.locator('#retry-3d').tap();
  }
  const books = await atBookstore(p);
  if (retry) {
    assert.equal(await p.evaluate(()=>document.activeElement.id),'title');
    await books.tap();
  } else {
    assert.ok(await books.evaluate(node=>node===document.activeElement));
    await p.keyboard.press('Enter');
  }
  await dialog(p,'Used bookstore').waitFor();
  await walk(p,['Escape','r']);
  assert.equal(await p.locator('.bearing span').textContent(),'Glass arcade');
  if (retry) {
    await loseContext(p);
    await p.locator('#retry-3d').tap();
    await p.locator('body.immersive').waitFor();
    await painted(p);
    assert.equal(await p.locator('.bearing span').textContent(),'Glass arcade');
  }
});

test('the last confirmed walk waits for the bag to close without taking its focus',async t => {
  const p = await delayedStreet(t,async page => {
    await mapWalk(page,'fruit stand');
    await mapWalk(page,'used bookstore');
    await charm(page).tap();
  });
  await p.waitForFunction(()=>!!window.NightVisits.buildStreet);
  assert.ok(await dialog(p,'Shoulder bag').evaluate(node=>node.contains(document.activeElement)));
  await p.keyboard.press('Escape');
  await atBookstore(p);
  assert.ok(await charm(p).evaluate(node=>node===document.activeElement));
});

const focused = node => node.matches(':focus-visible');
async function tabToCroquettes(p) {
  const fruit = button(p,'Visit the fruit stand');
  for (let i=0; i<20 && !await fruit.evaluate(focused); i++) await p.keyboard.press('Tab');
  assert.ok(await fruit.evaluate(focused));
  await p.keyboard.press('Tab');
  assert.ok(await button(p,'Visit the croquette stall').evaluate(focused));
}

test('a shop reached by Tab before the street loads keeps visible focus on arrival',async t => {
  const p = await delayedStreet(t,tabToCroquettes);
  async function checkStall() {
    await painted(p);
    const stall = button(p,'Visit the croquette stall');
    assert.ok(await stall.evaluate(focused));
    const box = await stall.boundingBox();
    assert.ok(box.width>=44 && box.height>=44,JSON.stringify(box));
    assert.equal(await p.locator('.bearing span').textContent(),'Croquette shop');
  }
  await p.locator('body.immersive').waitFor();
  await checkStall();
  await p.keyboard.press('Enter');
  await dialog(p,'Croquette stall').waitFor();
  await p.keyboard.press('Escape');
  await checkStall();
  await walk(p,'r');
  assert.equal(await p.locator('.bearing span').textContent(),'Glass arcade');
});

for (const arrival of ['ready','delayed']) test(`Shift+Tab keeps the fruit stand in view during travel (${arrival})`,async t => {
  const options = {...mobile,reducedMotion:'no-preference'};
  const p = arrival==='delayed' ? await delayedStreet(t,tabToCroquettes,options) : await visit(t,options);
  if (arrival==='ready') await tabToCroquettes(p);
  const fruit = button(p,'Visit the fruit stand');
  // Reverse on the approach, while the fruit stand is growing in the frame.
  await p.waitForFunction(()=>document.querySelector('.bearing span')?.textContent==='Croquette shop');
  const start = await fruit.boundingBox();
  await p.waitForFunction(w=>document.querySelector('.rn-fruit').getBoundingClientRect().width>w,start.width);
  await p.keyboard.press('Shift+Tab');
  assert.ok(await fruit.evaluate(node=>node.matches(':focus-visible') && node.getBoundingClientRect().width>1));
  await fruit.click({trial:true}); // Wait for a stable, hittable counter without activating it.
  const box = await fruit.boundingBox();
  assert.ok(box.width>=44 && box.height>=44,JSON.stringify(box));
  assert.equal(await p.locator('.bearing span').textContent(),'Fruit stand');
  await p.keyboard.press('Enter');
  await dialog(p,'Fruit stand').waitFor();
  await p.keyboard.press('Escape');
  await painted(p);
  assert.ok(await fruit.evaluate(focused));
});

test('tabbing to another shop supersedes a walk while the street loads',async t => {
  const p = await delayedStreet(t,async page => {
    await mapWalk(page,'used bookstore');
    await page.keyboard.press('Shift+Tab');
    assert.equal(await page.evaluate(()=>document.activeElement.ariaLabel),'Visit the noodle bar');
  });
  await p.locator('body.immersive').waitFor();
  await painted(p);
  assert.equal(await p.locator('.bearing span').textContent(),'Noodle bar');
  assert.equal(await p.evaluate(()=>document.activeElement.ariaLabel),'Visit the noodle bar');
});

// Points on the painted curtain, independent of the projected button bounds.
for (const [width,height,x,y] of [[480,320,176,58],[568,320,225,55],[667,375,265,63],[740,360,299,64]]) {
  test(`the noodle curtain has visible focus from Tab and the map (${width}×${height})`,async t => {
    const p = await visit(t,{phone:true,viewport:{width,height}});
    const curtain = button(p,'Visit the noodle bar');
    async function checkCurtain() {
      await painted(p);
      assert.equal(await p.locator('.bearing span').textContent(),'Noodle bar');
      const box = await curtain.boundingBox();
      assert.ok(box.width>=44 && box.height>=24,JSON.stringify(box));
      assert.ok(await curtain.evaluate((node,[x,y])=>{
        const r = node.getBoundingClientRect();
        return node.matches(':focus-visible') && getComputedStyle(node).outlineStyle!=='none' &&
          document.elementFromPoint(x,y)===node &&
          [...document.querySelectorAll('.passage,#motion,#quiet,.rn-charm')].every(control=>{
            const c = control.getBoundingClientRect();
            return r.left>=c.right || r.right<=c.left || r.top>=c.bottom || r.bottom<=c.top;
          });
      },[x,y]),'focus stays on the curtain and clear of the guide and tools');
    }
    await button(p,'Visit the croquette stall').focus();
    await painted(p);
    await p.keyboard.press('Tab');
    await checkCurtain();
    await p.keyboard.press('Enter');
    await dialog(p,'Noodle bar').waitFor();
    await p.keyboard.press('Escape');
    await checkCurtain();
    await walk(p,'r');
    await mapWalk(p,'noodle bar');
    await checkCurtain();
    await p.touchscreen.tap(x,y);
    await dialog(p,'Noodle bar').waitFor();
    await p.keyboard.press('Escape');
    await button(p,'Open field guide').tap();
    await dialog(p,'Field guide').waitFor();
  });
}

test('passing under the noodle curtain leaves the guide usable mid-scroll', async t => {
  const p = await visit(t,{phone:true});
  await p.setViewportSize({width:740,height:360});
  await walk(p,'wwww');
  await p.mouse.move(354,215);
  const curtain = await button(p,'Visit the noodle bar').boundingBox();
  assert.ok(curtain.width>1);
  await p.mouse.wheel(0,110);
  await p.waitForFunction(width=>document.querySelector('.rn-noodles').getBoundingClientRect().width!==width,curtain.width);
  const guide = button(p,'Open field guide');
  const overlap = await guide.evaluate(node=>{
    const a=node.getBoundingClientRect(), b=document.querySelector('.rn-noodles').getBoundingClientRect();
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  });
  assert.equal(overlap,false);
  await guide.tap();
  assert.match(await dialog(p,'Field guide').innerText(),/shoulder bag/);
});

async function walk(p,keys) {
  for (const key of keys) await p.keyboard.press(key);
  await painted(p);
}

test('a vertical swipe walks the lane in both directions without tapping a shop', async t => {
  const p = await visit(t,{phone:true});
  const cd = await p.context().newCDPSession(p);
  const url = p.url();
  async function swipe(from,to) {
    for (let i=0; i<=8; i++) {
      const y=from+(to-from)*i/8;
      await cd.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:188,y}]});
    }
    await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await painted(p);
    assert.equal(p.url(),url);
    assert.equal(await p.getByRole('dialog').count(),0);
  }
  const start=await button(p,/Return to start/).getAttribute('aria-label');
  await swipe(620,210);
  const forward=await button(p,/Return to start/).getAttribute('aria-label');
  assert.notEqual(forward,start);
  await swipe(210,620);
  assert.equal(await button(p,/Return to start/).getAttribute('aria-label'),start);
  await walk(p,'w');
  assert.match(await button(p,/Return to start/).getAttribute('aria-label'),/Fruit stand/);
});

// Hit the drawing itself, not the reply button or a locator that scrolls it into view.
async function pointAtDisplay(p, counter, touch = false) {
  const {x,y,width,height} = await counter.getByRole('img').boundingBox();
  const point = [x + width / 2, y + height * 214 / 260];
  if (touch) await p.touchscreen.tap(...point);
  else await p.mouse.click(...point);
}

test('pointing at the croquettes on the plate speaks the same phrase as the card', async t => {
  const p = await visit(t);
  await walk(p,'www');
  await button(p, 'Visit the croquette stall').click();
  const stall = dialog(p, 'Croquette stall');
  await pointAtDisplay(p, stall);
  assert.match(await stall.innerText(), /How many would you like/);
  assert.match(await stall.innerText(), /これ、ください。/);
});

test('a receipt stays on the counter until taken, without displacing the previous slip or delaying the journal', async t => {
  const p = await visit(t, {phone:true,flat:true});
  const stall = dialog(p,'Croquette stall');
  const bag = dialog(p,'Shoulder bag');
  const first = /1 croquette · 100 yen/;
  const second = /2 croquettes · 200 yen/;
  await button(p,'Visit the croquette stall').tap();
  await button(stall,/Point to a croquette/).tap();
  await button(stall,/One, please/).tap();
  await charm(p).tap();
  assert.doesNotMatch(await bag.innerText(), /Receipt/);
  await button(bag,'ことば Pocket phrasebook').tap();
  const book = dialog(p,'Pocket phrasebook');
  assert.match(await book.innerText(), /One, please/);
  await button(book,'Close phrasebook').tap();
  await button(stall,/Take receipt/).tap();
  await charm(p).tap();
  assert.match(await bag.innerText(), first);
  await button(bag,'Close bag').tap();
  await button(stall,/Step away/).tap();
  await p.reload();
  await charm(p).waitFor();
  assert.equal(await charm(p).getAttribute('aria-description'),'In bag: Receipt · 1 croquette · 100 yen');
  await button(p,'Visit the croquette stall').tap();
  await button(stall,/Point to a croquette/).tap();
  await button(stall,/Two, please/).tap();
  await charm(p).tap();
  assert.match(await bag.innerText(), first);
  assert.doesNotMatch(await bag.innerText(), second);
  await button(bag,'Close bag').tap();
  await button(stall,/Take receipt/).tap();
  await charm(p).tap();
  await button(bag,second).tap();
  assert.match(await book.innerText(), first);
  assert.match(await book.innerText(), second);
});

for (const [quantity, nextSlip] of [['Two', /2 croquettes · 200 yen/], ['One', /1 croquette · 100 yen/]]) {
  test(`the bag focuses the exact receipt when ordering one then ${quantity.toLowerCase()} in one visit`, async t => {
    const p = await visit(t, {phone:true,flat:true});
    const stall = dialog(p,'Croquette stall');
    const bag = dialog(p,'Shoulder bag');
    const book = dialog(p,'Pocket phrasebook');
    async function followSlip(label) {
      await charm(p).tap();
      await button(bag,label).tap();
      assert.match(await book.locator(':focus').innerText(), label);
      return button(book,/Revisit exchange/).evaluateAll(items => items.indexOf(document.activeElement));
    }
    await button(p,'Visit the croquette stall').tap();
    await button(stall,/Point to a croquette/).tap();
    await button(stall,/One, please/).tap();
    await button(stall,/Take receipt/).tap();
    await button(stall,/dinner/).tap();
    await button(stall,/Point to a croquette/).tap();
    await button(stall,new RegExp(`${quantity}, please`)).tap();

    const first = await followSlip(/1 croquette · 100 yen/);
    assert.equal(await button(book,/Replay: That’s .* yen/).count(), 2);
    assert.equal(await button(book,/Revisit exchange/).count(), 2);
    await button(book,'Close phrasebook').tap();
    await button(stall,/Take receipt/).tap();
    const second = await followSlip(nextSlip);
    assert.notEqual(second, first, 'even identical orders have distinct receipts');
  });
}

for(const arcade of [false,true]) test(`the ${arcade?'fruit bag':'croquette sleeve'} shows exactly what was ordered before taking the slip`,async t=>{
  const p=await visit(t,{phone:true,arcade,flat:arcade});
  await p.setViewportSize({width:390,height:844});
  if (!arcade) await walk(p,'www');
  const shop=arcade?'Fruit stand':'Croquette stall', counter=dialog(p,shop);
  const orders=arcade?[[/Two, please/,2,'2 mandarins · 150 yen'],[/Four, please/,4,'4 mandarins · 300 yen']]:
    [[/One, please/,1,'1 croquette · 100 yen'],[/Two, please/,2,'2 croquettes · 200 yen']];
  for(const [reply,quantity,item] of orders){
    await button(p,`Visit the ${shop.toLowerCase()}`).tap();
    await pointAtDisplay(p,counter,true);
    await button(counter,reply).tap();
    const keeper=counter.getByRole('img');
    const label=await keeper.getAttribute('aria-label');
    assert.ok(label.includes(item.split(' · ')[0]),label);
    assert.match(label,arcade?/citrus.*bag/i:/paper sleeve/i);
    const print=keeper.getByText(`×${quantity}`,{exact:true});
    assert.ok(await print.isVisible(),'the quantity is printed even with motion off');
    const receipt=button(counter,/Take receipt/);
    const a=await receipt.boundingBox(), b=await print.boundingBox();
    assert.ok(a.x+a.width<b.x||a.y+a.height<b.y,'separate slip does not cover the quantity');
    await receipt.tap();
    assert.ok(!await print.isVisible());
    await charm(p).tap();
    await button(dialog(p,'Shoulder bag'),new RegExp(item)).tap();
    const journal=dialog(p,'Pocket phrasebook');
    assert.ok((await journal.locator(':focus').innerText()).includes(item));
    await button(journal,'Close phrasebook').tap();
    await button(counter,/Step away/).tap();
  }
});

test('an offered apple parcel leaves the automatically saved meal ticket in the pocket until pickup', async t => {
  const p = await visit(t, {phone:true,arcade:true,flat:true});
  const bag = dialog(p,'Shoulder bag');
  await button(p,'Visit the noodle bar').tap();
  await button(p,/Salt ramen, please/).tap();
  await button(p,/Step away/).tap();
  await button(p,'Visit the fruit stand').tap();
  for (const reply of [/try one/,/a bit tart/,/one apple/]) await button(p,reply).tap();
  assert.match(await dialog(p,'Fruit stand').getByRole('img').getAttribute('aria-label'),/1 apple/);
  await charm(p).tap();
  assert.match(await bag.innerText(), /Meal ticket · Salt ramen/);
  await button(bag,'Close bag').tap();
  await button(p,'Take parcel 1 apple').tap();
  await charm(p).tap();
  assert.match(await bag.innerText(), /Parcel · 1 apple/);
});

test('all three aids fit at laptop height; pick up the receipt and find the same order in the bag', async t => {
  const p = await visit(t, {flat:true});
  await p.setViewportSize({width:1366,height:768});
  const stall = dialog(p,'Croquette stall');
  await button(p,'Visit the croquette stall').click();
  await pointAtDisplay(p,stall);
  await button(stall,/One, please/).click();
  await button(stall,'Open pocket phrasebook').click();
  for (const name of ['English','Romaji','Furigana']) await p.getByRole('checkbox',{name}).check();
  await button(p,'Close phrasebook').click();
  await p.evaluate(() => document.fonts.ready);
  for (const name of [/Step away/,/Thank you/,/dinner/]) {
    const r = await button(stall,name).boundingBox();
    assert.ok(r.y >= 0 && r.y + r.height <= 768, `${name} clipped: ${JSON.stringify(r)}`);
  }
  const receipt = button(stall,/Take receipt/);
  assert.equal((await receipt.innerText()).replace(/\s+/g,' '), 'Take receipt 100 yen');
  assert.equal(await button(stall,/Take receipt 100 yen.*1 croquette/).count(), 1);
  await receipt.press('Enter');
  assert.match(await stall.innerText(), /100 yen/);
  await charm(p).click();
  await button(dialog(p,'Shoulder bag'),/1 croquette · 100 yen/).click();
  assert.match(await dialog(p,'Pocket phrasebook').innerText(),/One, please/);
  await p.keyboard.press('Escape');
  await button(stall,/Thank you/).click();
  assert.match(await stall.innerText(), /Careful, it’s hot/);
});

test('the illustrated counters identify their own stock even without the shop headings',async t=>{
  const p=await visit(t,{phone:true,flat:true});
  for(const [shop,detail] of [['croquette stall',/blue-rimmed plates.*sauce/i],['noodle bar',/hanging menu/i],['used bookstore',/harbor photograph/i]]){
    await button(p,`Visit the ${shop}`).tap();
    const keeper=p.getByRole('dialog').getByRole('img');
    assert.match(await keeper.getAttribute('aria-description') || '',detail);
    if(shop==='used bookstore'){
      await button(p,/Excuse me/).tap();
      assert.match(await keeper.getAttribute('aria-label'),/looks up/);
      assert.match(await keeper.getAttribute('aria-description'),detail);
    }
    await button(p,/Step away/).tap();
  }
  await button(p,'Visit the fruit stand').tap();
  const vendor=dialog(p,'Fruit stand').getByRole('img');
  assert.match(await vendor.getAttribute('aria-description') || '',/crates.*mandarins/i);
});

test('touching the actual basket, book and bowl uses their current dialogue turns', async t => {
  const p = await visit(t, {phone:true,arcade:true,flat:true});
  for (const [shop, reply] of [['Fruit stand', /How many/],['Used bookstore',/old harbor photos/],['Noodle bar',/Here’s your salt ramen/]]) {
    await button(p, `Visit the ${shop.toLowerCase()}`).tap();
    const counter = dialog(p,shop);
    await pointAtDisplay(p,counter,true);
    assert.match(await counter.innerText(),reply);
    if (shop === 'Noodle bar') {
      await pointAtDisplay(p,counter,true);
      assert.match(await counter.innerText(), /Thank you for the meal/);
    }
    await button(counter,/Step away/).tap();
  }
});

test('stepping away mid-order and checking the map does not make the seller forget the question', async t => {
  const p = await visit(t, {flat:true,phone:true});
  const stall = dialog(p,'Croquette stall');
  await button(p,'Visit the croquette stall').tap();
  await pointAtDisplay(p,stall,true);
  await button(stall,/Step away/).tap();
  await charm(p).tap();
  await button(p,'Open the neighborhood map').tap();
  await button(p,'Show route to fruit stand').tap();
  await button(p,'Close map').tap();
  await button(p,'Visit the croquette stall').tap();
  assert.match(await stall.innerText(), /How many/);
  await button(stall,'Start over').tap();
  await button(stall,/What do you recommend/).tap();
  assert.match(await stall.innerText(), /potato croquettes/);
});

test('a call is not an order; point to the croquette and answer in Japanese by keyboard', async t => {
  const p = await visit(t);
  await walk(p,'www');
  assert.equal(await p.getByRole('dialog').count(), 0);
  const counter = button(p, 'Visit the croquette stall');
  assert.ok(await counter.isVisible(), 'enter the stall directly from the shopping street');
  await counter.focus();
  await p.keyboard.press('Enter');
  const stall = dialog(p, 'Croquette stall');
  await button(stall, /Point to a croquette/).press('Enter');
  assert.match(await stall.innerText(), /How many/);
  await button(stall, /One, please/).press('Enter');
  assert.match(await stall.innerText(), /100 yen/);
  await p.keyboard.press('Escape');
  await stall.waitFor({state:'hidden'});
  assert.match(p.url(), /view=renshuu/);
});

test('a recommendation is optional; only the customer carries the news between shops', async t => {
  const p = await visit(t);
  const noodles = dialog(p, 'Noodle bar');
  const stall = dialog(p, 'Croquette stall');
  await walk(p,'wwww');
  await button(p, 'Visit the noodle bar').click();
  assert.doesNotMatch(await noodles.innerText(), /sent me/);
  await button(noodles, /What do you recommend/).click();
  assert.match(await noodles.innerText(), /salt ramen/);
  await p.keyboard.press('Escape');
  await walk(p,'s');
  await button(p, 'Visit the croquette stall').click();
  await button(stall, /What do you recommend/).click();
  assert.match(await stall.innerText(), /potato croquettes/);
  await button(stall, /dinner/).click();
  assert.match(await stall.innerText(), /red stools/);
  await p.keyboard.press('Escape');
  await p.reload();
  await charm(p).waitFor();
  await walk(p,'wwww');
  await button(p, 'Visit the noodle bar').click();
  await button(noodles, /sent me/).click();
  await button(noodles, /Salt ramen, please/).click();
  await button(noodles, /Thank you for the meal/).click();
  await button(noodles, /Back to/).click();
  await walk(p,'s');
  await button(p, 'Visit the croquette stall').click();
  assert.doesNotMatch(await stall.innerText(), /glad you/);
  await button(stall, /ramen was delicious/).click();
  assert.match(await stall.innerText(), /glad you/);
});

test('in the arcade, point at the mandarins or try a sample, without a prerequisite', async t => {
  const p = await visit(t, {phone:true, arcade:true});
  await button(p, 'Visit the fruit stand').tap();
  const fruit = dialog(p, 'Fruit stand');
  await button(fruit, /Point to the mandarins/).tap();
  await button(fruit, /Two, please/).tap();
  assert.match(await fruit.innerText(), /150 yen/);
  await button(fruit, /Step away/).tap();
  await button(p, 'Visit the fruit stand').tap();
  await button(fruit, /try one/).tap();
  await button(fruit, /sweet/).tap();
  assert.match(await fruit.innerText(), /mandarins/);
});

test('the map previews either direction without jumping routes or ordering', async t => {
  const p = await visit(t, {phone:true});
  const map = dialog(p, 'Neighborhood map');
  const url = p.url();
  await button(p, /Glass arcade · Return to start/).waitFor();
  for (const [shop,stop] of [['noodle bar','Noodle bar'],['fruit stand','Fruit stand']]) {
    await charm(p).tap();
    await button(p, 'Open the neighborhood map').tap();
    await button(map, `Show route to ${shop}`).tap();
    assert.equal(p.url(),url);
    await button(map, `Walk to ${shop}`).tap();
    await button(p, `${stop} · Return to start`).waitFor();
    await painted(p);
    assert.equal(p.url(),url);
    assert.equal(await p.getByRole('dialog').count(),0);
    assert.equal(await p.evaluate(()=>document.activeElement.ariaLabel),`Visit the ${shop}`);
  }
  await button(p, 'Visit the fruit stand').tap();
  assert.ok(await dialog(p, 'Fruit stand').isVisible());
});

test('find the quiet bookseller by the harbor gate; ask a question before receiving directions', async t => {
  const p = await visit(t);
  await charm(p).click();
  await button(p, 'Open the neighborhood map').click();
  await button(p, 'Show route to used bookstore').click();
  await button(p, 'Walk to used bookstore').click();
  await button(p, /Harbour gate · Return to start/).waitFor();
  await button(p, 'Visit the used bookstore').click();
  const books = dialog(p, 'Used bookstore');
  assert.match(await books.innerText(), /bookseller is reading/);
  await button(books, /Excuse me/).click();
  await button(books, /covered arcade/).click();
  assert.match(await books.innerText(), /straight up this street.*florist/);
});

const charm = p => button(p, 'Open shoulder bag with the mandarin charm');
async function unpack(p, touch = false) {
  const activate = touch ? 'tap' : 'click';
  await charm(p)[activate]();
  await button(dialog(p, 'Shoulder bag'), 'ことば Pocket phrasebook')[activate]();
  return dialog(p, 'Pocket phrasebook');
}

test('counter and bag share the same readings; a saved receipt, bookmarks and practice survive a trip to the arcade', async t => {
  const p = await visit(t, {phone:true});
  await walk(p,'www');
  await button(p, 'Visit the croquette stall').tap();
  const stall = dialog(p, 'Croquette stall');
  await button(stall, /Point to a croquette/).tap();
  await button(stall, 'Open pocket phrasebook').tap();
  const book = dialog(p, 'Pocket phrasebook');
  const aid = name => book.getByRole('checkbox', {name});
  await aid('English').uncheck();
  await aid('Romaji').check();
  await button(book,'Close phrasebook').tap();
  assert.match(await stall.innerText(), /Hitotsu, onegai shimasu/);
  assert.doesNotMatch(await stall.innerText(), /One, please/);
  assert.equal(await stall.locator('rt').count(),0);
  await button(stall, 'Open pocket phrasebook').tap();
  await aid('Furigana').check();
  await aid('English').check();
  await button(book, 'Close phrasebook').tap();
  assert.equal(await button(stall,/One, please/).locator('rt').first().innerText(), 'ひと');
  await button(stall,/One, please/).tap();
  await button(stall,/Step away/).tap();
  await unpack(p,true);
  assert.match(await book.innerText(), /Receipt.*100 yen/);
  await button(book,/Bookmark: One, please/).tap();
  await button(book, 'Close phrasebook').tap();
  await walk(p, 'r');
  await button(p,'Visit the fruit stand').tap();
  await button(p,/Point to the mandarins/).tap();
  const pair = button(p,/Two, please/);
  assert.ok(await pair.locator('rt').count() > 0);
  assert.match(await pair.innerText(), /Futatsu/);
  await p.reload();
  await unpack(p,true);
  const pages = book.getByRole('combobox',{name:'Phrasebook page'});
  await pages.selectOption({label:'Bookmarks'});
  assert.match(await book.innerText(), /One, please/);
  await button(book,'Practice').tap();
  assert.match(await book.innerText(), /One, please/);
  assert.doesNotMatch(await book.innerText(), /一|Hitotsu/);
  await button(book, 'Reveal Japanese').tap();
  assert.match(await book.innerText(), /Hitotsu/);
  await button(book,'Finish practice').tap();
  await pages.selectOption({label:'Overheard'});
  assert.equal((await book.innerText()).match(/mandarins are sweet/g).length,1);
  assert.equal((await book.innerText()).match(/Freshly fried/g).length,1);
  await button(book,/Replay: Freshly fried/).tap();
  assert.match(await book.innerText(), /揚/);
  await button(book, 'Back to journal').tap();
  await button(book,'Start a new trip').tap();
  await button(book,'Keep this trip').tap();
  assert.match(await book.innerText(), /Freshly fried/);
  await button(book,'Start a new trip').tap();
  await button(book,'Clear this journal').tap();
  await p.reload();
  await unpack(p,true);
  await pages.selectOption({label:'Bookmarks'});
  assert.match(await book.innerText(), /No bookmarks/);
  await pages.selectOption({label:'Croquette stall'});
  assert.doesNotMatch(await book.innerText(), /Receipt/);
  assert.ok(await aid('Romaji').isChecked());
});

test('the carried bag follows the visitor to the counter and receives the slip without a badge', async t => {
  const p = await visit(t,{phone:true});
  await walk(p,'www');
  const bag = charm(p);
  assert.equal(await bag.innerText(),'');
  const shape = await bag.locator('svg').first().evaluate(el=>el.getAttribute('viewBox'));
  await button(p,'Visit the croquette stall').tap();
  assert.equal(await bag.innerText(),'');
  assert.equal(await bag.locator('svg').first().evaluate(el=>el.getAttribute('viewBox')),shape);
  await button(p,/Point to a croquette/).tap();
  await button(p,/One, please/).tap();
  await button(p,/Take receipt/).tap();
  assert.equal(await bag.getAttribute('aria-description'),'In bag: Receipt · 1 croquette · 100 yen');
  assert.equal(await bag.locator('.rn-tucked').isVisible(),true);
  assert.ok(await bag.evaluate(el=>el===document.activeElement));
  await bag.press('Enter');
  await p.setViewportSize({width:568,height:320});
  const pocket=dialog(p,'Shoulder bag');
  await pocket.waitFor();
  assert.ok(await pocket.evaluate(el=>el.scrollHeight<=el.clientHeight),'the slip and flap fit in short landscape');
  await button(pocket,/1 croquette · 100 yen/).tap();
  assert.match(await dialog(p,'Pocket phrasebook').innerText(),/One, please/);
});

test('looking down reveals more of the same bag without opening it, even at the counter', async t => {
  const p = await visit(t);
  await p.keyboard.press('w');
  const bag = charm(p);
  const before = await bag.boundingBox();
  await p.mouse.move(650,600); await p.mouse.down();
  await p.mouse.move(650,100,{steps:4}); await p.mouse.up();
  await p.waitForFunction(y=>document.querySelector('.rn-charm').getBoundingClientRect().top<y-25,before.y);
  assert.equal(await p.getByRole('button',{name:/Open shoulder bag/}).count(),1);
  assert.equal(await p.getByRole('dialog').count(),0);
  await bag.click();
  await button(dialog(p, 'Shoulder bag'),'ことば Pocket phrasebook').click();
  assert.ok(await dialog(p, 'Pocket phrasebook').isVisible());
  await p.keyboard.press('Escape');
  assert.ok(await charm(p).isVisible());
});

test('a harbor aside goes in Overheard once, never on the bookseller’s page', async t => {
  const p = await visit(t);
  await walk(p,'wwwww');
  await walk(p,'s');
  await walk(p,'w');
  await p.getByText('Got an umbrella?',{exact:true}).waitFor();
  const book = await unpack(p);
  assert.equal((await book.innerText()).match(/Got an umbrella/g).length,1);
  await book.getByRole('combobox').selectOption({label:'Used bookstore'});
  assert.doesNotMatch(await book.innerText(), /umbrella/);
});

test('illustrated landscape: the lens arrows turn the street, not the telescope',async t=>{
  const p=await visit(t,{phone:true,flat:true});
  for(const [width,height] of [[852,393],[568,320],[480,320]]) {
    await p.setViewportSize({width,height});
    await p.waitForFunction(w=>document.querySelector('#stage').clientWidth===w,width);
    for(const name of ['Look right','Look left']) {
      const arrow=button(p,name), r=await arrow.boundingBox();
      const before=await p.locator('#plate').evaluate(el=>el.style.transform);
      await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
      await p.waitForFunction(prev=>document.querySelector('#plate').style.transform!==prev,before);
      assert.match(p.url(),/view=renshuu/);
    }
  }
  await button(p,'Return to star chart').tap();
  await p.waitForURL(/view=chart/);
});

test('illustrated arcade: project book and return point stay separate from the pocket journal', async t => {
  const p = await visit(t, {phone:true,arcade:true,flat:true});
  await button(p,/Read the renshuu book/).tap();
  await dialog(p,'Project books').waitFor();
  await p.keyboard.press('Escape');
  await dialog(p,'Project books').waitFor({state:'hidden'});
  await button(p,'Visit the fruit stand').tap();
  await button(p,/Point to the mandarins/).tap();
  await button(p,/Four, please/).tap();
  await button(p,/Step away/).tap();
  await button(p,'Return to star chart').tap();
  await p.waitForURL(/view=chart/);
  await p.goBack();
  await button(p,'Visit the fruit stand').waitFor();
  const notebook = await unpack(p,true);
  assert.match(await notebook.innerText(), /300 yen/);
  await button(notebook,/Revisit exchange/).tap();
  await button(notebook,'Next line →').tap();
  assert.match(await notebook.innerText(), /These mandarins/);
});

test('on a small phone the folded map destinations have separate tap areas', async t => {
  const p = await visit(t, {phone:true, arcade:true});
  await p.setViewportSize({width:320,height:568});
  const separate = async buttons => {
    const boxes = await buttons.evaluateAll(items => items.map(item => {
      const {left, top, right, bottom} = item.getBoundingClientRect();
      return {left,top,right,bottom,name:item.getAttribute('aria-label')};
    }));
    for (const [i, a] of boxes.entries()) {
      assert.ok(a.left >= 0 && a.right <= 320, a.name);
      for (const b of boxes.slice(i+1)) {
        assert.ok(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top,
          `overlap: ${a.name} and ${b.name}`);
      }
    }
  };
  await button(p, 'Visit the fruit stand').waitFor();
  await charm(p).tap();
  await button(p, 'Open the neighborhood map').tap();
  const sites = button(p, /^Show route to /);
  assert.equal(await sites.count(),4);
  await separate(sites);
  await button(p, 'Show route to croquette stall').tap();
  await button(p, 'Walk to croquette stall').tap();
  await button(p, /Croquette shop · Return to start/).waitFor();
  await button(p, 'Visit the croquette stall').tap();
  await charm(p).tap();
  await button(dialog(p,'Shoulder bag'),'ことば Pocket phrasebook').tap();
  await button(p,'Close phrasebook').tap();
  await button(p,/Point to a croquette/).tap();
  await button(p,/Two, please/).tap();
  assert.match(await dialog(p,'Croquette stall').innerText(),/200 yen/);
});

test('returning to an open tab respects a new trip started in the same browser', async t => {
  const p = await visit(t, {flat:true});
  const journal = await unpack(p);
  await button(journal,/Bookmark: The mandarins are sweet/).click();
  await journal.getByRole('combobox').selectOption({label:'Bookmarks'});
  const other = await p.context().newPage();
  other.setDefaultTimeout(5000);
  await other.goto(base+'?view=renshuu&street=arcade');
  const otherBook = await unpack(other);
  await otherBook.getByRole('combobox').selectOption({label:'Bookmarks'});
  assert.match(await otherBook.innerText(),/mandarins are sweet/);
  await button(otherBook, 'Start a new trip').click();
  await button(otherBook, 'Clear this journal').click();
  await other.close();
  await p.bringToFront();
  await journal.getByText(/No bookmarks/).waitFor({timeout:2000});
  await journal.getByRole('checkbox',{name:'Furigana'}).check();
  await p.reload();
  await unpack(p);
  await journal.getByRole('combobox').selectOption({label:'Bookmarks'});
  assert.match(await journal.innerText(),/No bookmarks/);
});

test('switching to the illustration mid-order preserves replies and restores the other storefronts', async t => {
  const p = await visit(t);
  await walk(p,'www');
  assert.equal(await button(p,'Visit the fruit stand').evaluate(el=>getComputedStyle(el).pointerEvents),'none');
  await button(p, 'Visit the croquette stall').click();
  await button(p, /Point to a croquette/).click();
  if (!await loseContext(p)) return t.skip('WEBGL_lose_context unavailable');
  await p.locator('body[data-graphics-error]').waitFor();
  await button(p, /One, please/).click();
  assert.match(await dialog(p,'Croquette stall').innerText(),/100 yen/);
  await button(p, /Step away/).click();
  assert.ok(await button(p,'Visit the noodle bar').isVisible());
  await button(p,'Visit the noodle bar').click();
  await button(p,/What do you recommend/).click();
  assert.match(await dialog(p,'Noodle bar').innerText(),/salt ramen/);
});
