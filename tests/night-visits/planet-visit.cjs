const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const url = new URL('?view=doodle-do', process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8843/explore/').href;
let browser;
before(async () => {
  browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL, args:['--enable-unsafe-swiftshader']});
});
after(() => browser?.close());
const button = (page, name) => page.getByRole('button', {name, exact:true});
const art = canvas => canvas.evaluate(c => c.toDataURL());
async function garden(t, {live = false, phone = false, viewport} = {}) {
  const page = await browser.newPage({hasTouch:phone, reducedMotion:'reduce',
    viewport:viewport ?? (phone ? {width:360,height:780} : {width:1280,height:800})});
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  t.after(async () => {await page.close(); assert.deepEqual(errors, []);});
  if (!live) await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith('webgl') ? null : get.call(this, type, ...args);
    };
  });
  await page.goto(url);
  await button(page, 'Read the Doodle-Do book').waitFor();
  return page;
}

test('the easel holds one frame still while the monitor plays; clear and undo affect only that frame', async t => {
  const page = await garden(t);
  const easel = button(page, 'Paint at the easel');
  await easel.focus();
  await page.keyboard.press('Enter');
  const sheet = page.getByLabel('Drawing sheet', {exact:true});
  const monitor = page.getByLabel('Animation preview', {exact:true});
  const first = await art(sheet);
  await button(page, 'Frame 2').click();
  const second = await art(sheet);
  assert.notEqual(second, first);
  await button(page, 'Play preview').click();
  await page.waitForFunction(ref => document.querySelector('canvas[aria-label="Animation preview"]').toDataURL() !== ref, await art(monitor));
  assert.equal(await art(sheet), second);
  await button(page, 'Pause preview').click();
  await sheet.click({position:{x:4,y:4}});
  const edited = await art(sheet);
  assert.notEqual(edited, second);
  await button(page, 'Clear frame').click();
  assert.equal(await sheet.evaluate(c => c.getContext('2d').getImageData(0,0,16,16).data.every(v=>v===0)), true);
  await button(page, 'Frame 1').click();
  assert.equal(await art(sheet), first);
  await button(page, 'Undo').click();
  assert.equal(await art(sheet), edited);
  await button(page, 'Garden').click();
  await page.reload();
  await easel.click();
  assert.equal(await art(sheet), edited);
});

test('keyboard Clear frame and final Undo leave visible focus on a usable control', async t => {
  const page = await garden(t);
  const sheet = page.getByLabel('Drawing sheet',{exact:true});
  const clear = button(page,'Clear frame'), undo = button(page,'Undo');
  const focused = target => target.evaluate(el => el.matches(':focus-visible'));
  await button(page,'Paint at the easel').press('Enter');
  const original = await art(sheet);
  await clear.press('Enter');
  assert.ok(await clear.isDisabled());
  assert.ok(await focused(undo),'Clear should offer Undo');
  await page.keyboard.press('Space');
  assert.ok(await undo.isDisabled());
  assert.ok(await focused(sheet),'last Undo should return to the drawing sheet');
  assert.equal(await art(sheet),original);

  await page.keyboard.press('Space');
  assert.notEqual(await art(sheet),original);
  assert.ok(await focused(sheet));
  const mint = button(page,'Mint');
  await mint.press('Control+z');
  assert.equal(await art(sheet),original);
  assert.ok(await focused(mint),'the Undo shortcut should leave the palette focused');
});

test('keyboard Undo stays put until the final splice is undone', async t => {
  const page = await garden(t);
  const undo = button(page,'Undo');
  await button(page,'Paint at the easel').press('Enter');
  await button(page,'Add frame').press('Enter');
  await button(page,'Duplicate frame').press('Enter');
  await undo.press('Enter');
  assert.ok(await undo.evaluate(el => el.matches(':focus-visible')));
  await page.keyboard.press('Enter');
  assert.ok(await undo.isDisabled());
  assert.ok(await page.getByLabel('Drawing sheet',{exact:true}).evaluate(el => el.matches(':focus-visible')));
});

const cottage = page => button(page, 'Enter the cottage: Doodle-Do editor');
const app = page => page.frameLocator('iframe[title="Doodle-Do editor"]:visible');
const frames = page => app(page).getByRole('group',{name:'Frames',exact:true}).getByRole('button');
const leave = page => button(page,'Back to garden').click();

for (const [whileHeld,afterLoad,blankFrame] of [
  [[],['Undo','Garden']],
  [['Undo'],['Garden']],
  [['Undo','Frame 2','Clear frame'],['Garden'],2],
  [[],['Undo','Frame 2','Clear frame','Garden'],2],
  [['Garden'],[],1],
]) {
  const order = [...whileHeld,'load',...afterLoad].join(' → ');
  test(`slow cottage restore during Clear frame: ${order}`, async t => {
    const page = await garden(t);
    const door = cottage(page), screen = door.locator('canvas');
    await door.click();
    await app(page).locator('canvas.editor').click({position:{x:35,y:10}});
    await leave(page);
    const painting = await art(screen);
    assert.match(await door.getAttribute('aria-description'),/^Cottage frame 1 of 2\./);

    const script = '**/planet-editor.js';
    let release;
    const held = new Promise(resolve => {release = resolve;});
    await page.route(script, async route => {await held; await route.continue();}, {times:1});
    const restored = () => page.getByText(/Cottage project · The easel stays separate/).waitFor({state:'attached'});
    try {
      await Promise.all([page.waitForRequest(script),page.reload({waitUntil:'domcontentloaded'})]);
      await button(page,'Paint at the easel').click();
      await button(page,'Clear frame').click();
      for (const action of whileHeld) await button(page,action).click();
    } finally { release(); }
    await restored();
    for (const action of afterLoad) await button(page,action).click();

    const expected = blankFrame ? new RegExp(`^Easel frame ${blankFrame} of 4, blank`) : /^Cottage frame 1 of 2\./;
    assert.match(await door.getAttribute('aria-description'),expected);
    const shown = await art(screen);
    if (!blankFrame) assert.ok(shown===painting,'the original painting is back');
    else assert.ok(await screen.evaluate(c=>!c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(Boolean)));
    await page.reload();
    await restored();
    assert.match(await door.getAttribute('aria-description'),expected);
    assert.ok(await art(screen)===shown,'the stage already matched the saved film before reload');
  });
}

for (const phone of [false,true]) {
  test(`illustrated ${phone?'phone':'desktop'}: the easel plays in color beside it, never on the cottage`, async t => {
    const page = await garden(t,{phone});
    await page.locator('body[data-graphics-error] #art[src]').evaluate(img=>img.decode());
    const easel = button(page,'Paint at the easel'), door = cottage(page);
    const screen = door.locator('canvas');
    const [s,e,d] = await Promise.all([screen.boundingBox(),easel.boundingBox(),door.boundingBox()]);
    assert.ok(s && s.x >= e.x+e.width && s.x < e.x+2*e.width && s.y+s.height <= e.y+e.height &&
      (s.x+s.width <= d.x || s.y >= d.y+d.height), 'the screen belongs to the easel bank, away from the entrance');

    // Read the rendered paper, not just the colored RGBA backing canvas.
    const paper = async () => page.evaluate(async png => {
      const image = new Image(); image.src='data:image/png;base64,'+png; await image.decode();
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.drawImage(image,0,0);
      return [0.28,0.78].map(x=>Array.from(ctx.getImageData(image.width*x,image.height*.53,1,1).data));
    },(await screen.screenshot()).toString('base64'));
    const press = (target,options) => phone ? target.tap(options) : target.click(options);
    // Inspect exactly the chosen frame with the real fabric pulled back.
    await page.clock.install({time:new Date('2026-12-22T21:00:00Z')});
    await page.clock.pauseAt(new Date('2026-12-22T21:01:00Z'));
    await press(page.getByRole('button',{name:/Open curtains/}));
    await press(easel);
    await press(button(page,'Frame 3'));
    await press(button(page,'Clear frame'));
    await press(button(page,'Garden'));
    const entry = await door.screenshot();
    const blank = await paper();
    assert.ok(blank.every(([r,g,b])=>r>210 && g>180 && b>120),'clearing the cel reveals lit paper');
    await press(easel);
    await press(button(page,'Mint'));
    const sheet = page.getByLabel('Drawing sheet',{exact:true});
    const box = await sheet.boundingBox();
    await press(sheet,{position:{x:box.width*.28,y:box.height*.53}});
    await press(button(page,'Garden'));
    const [ink,empty] = await paper();
    assert.deepEqual(ink,[99,201,165,255],'the mint drawing keeps its color onstage');
    assert.deepEqual(empty,blank[1]);
    assert.equal((await door.screenshot()).equals(entry),true,'the entrance does not play the drawing');
    assert.equal(await door.locator('.planet-reel').isVisible(),false);
  });
}

test('the illustrated pull covers the performance and leaves the easel and the cottage independent',async t=>{
  const page=await garden(t,{phone:true});
  const pull=page.getByRole('button',{name:/curtains/i});
  assert.equal(await pull.count(),1);
  const screen=cottage(page).locator('canvas');
  assert.match(await pull.getAttribute('aria-label'),/Open.*play/);
  await pull.tap();
  assert.match(await pull.getAttribute('aria-label'),/Close.*pause/);
  const exposed=await screen.screenshot();
  await pull.tap();
  assert.match(await pull.getAttribute('aria-label'),/open.*play/i);
  assert.ok(!exposed.equals(await screen.screenshot()));
  await button(page,'Paint at the easel').tap();
  await button(page,'Frame 2').tap();
  await button(page,'Clear frame').tap();
  await button(page,'Garden').tap();
  assert.match(await pull.getAttribute('aria-label'),/open.*play/i);
  const blank=await art(screen);
  await page.waitForTimeout(320);
  assert.ok(await art(screen)===blank);
  await pull.tap();
  await page.waitForFunction(saved=>document.querySelector('.planet-cottage canvas').toDataURL()!==saved,blank,{timeout:2200});
  await cottage(page).tap();
  await button(app(page),'Add frame').waitFor();
});

test('panning the illustrated cottage away keeps its shortcut clear of the stage',async t => {
  const page = await garden(t,{phone:true,viewport:{width:320,height:568}});
  const right = button(page,'Look right'), left = button(page,'Look left');
  await right.tap();await right.tap();
  const door = cottage(page);
  // The left edge still shows part of the real door at this width.
  const edge = await door.boundingBox();
  assert.ok(edge.x<0 && edge.x+edge.width>0);
  await page.touchscreen.tap((edge.x+edge.width)/2,edge.y+edge.height/2);
  await button(app(page),'Add frame').waitFor();
  await leave(page);
  for(let i=0;i<4;i++)await left.tap();
  await page.locator('.planet-cottage.planet-offpath').waitFor();
  await button(page,'Paint at the easel').focus();
  await page.keyboard.press('Tab');
  assert.ok(await door.evaluate(el=>el.matches(':focus-visible')));
  const [d,s] = await Promise.all([door.boundingBox(),door.locator('canvas').boundingBox()]);
  assert.ok(s.x+s.width<=d.x || s.y>=d.y+d.height,'the shortcut must not cover the performance');
  assert.equal(await door.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
  await page.keyboard.press('Enter');
  await button(app(page),'Add frame').waitFor();
  await leave(page);
  await button(page,'Read the Doodle-Do book').tap();
  await page.getByRole('dialog',{name:'Project books'}).waitFor();
});

test('the cottage opens the real editor, carries a copy and keeps both versions through conflict and reload', async t => {
  const page = await garden(t);
  const edit = button(page,'Paint at the easel');
  await cottage(page).click();
  await button(app(page),'Add frame').waitFor();
  assert.equal(await app(page).getByLabel('Document name').inputValue(),'Untitled');
  assert.equal(await frames(page).count(),2); // Doodle-Do's new 32×32 document
  await leave(page);
  await edit.click();
  await button(page,'Frame 3').click();
  const sheet = page.getByLabel('Drawing sheet',{exact:true});
  await sheet.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  const copy = await art(sheet);
  await page.keyboard.press('Escape');
  await cottage(page).click();
  await button(app(page),'Add frame').waitFor();
  assert.equal(await frames(page).count(),4);
  assert.equal(await art(frames(page).nth(2).locator('canvas')),copy);
  assert.ok(await page.getByText(/easel copy.*edits stay in the cottage/i).isVisible(), 'the handoff explains the separate draft in place');
  assert.equal(await frames(page).nth(2).getAttribute('aria-pressed'),'true');
  await button(app(page),'Add frame').click();
  await frames(page).nth(4).waitFor();
  const duration = app(page).getByLabel('Frame duration in milliseconds');
  await duration.fill('850');
  await duration.press('Tab');
  await leave(page);
  const door = page.locator('button[aria-label^="Enter the cottage"] canvas');
  await page.waitForFunction(() => document.querySelector('button[aria-label^="Enter the cottage"] canvas').getContext('2d').getImageData(0,0,128,128).data.every(v=>v===0));
  const blank = await art(door);
  await page.locator('#motion').click();
  const held = await door.evaluate(async c => {
    const start = performance.now();
    const pixelData = () => c.getContext('2d').getImageData(0,0,128,128).data;
    while (!pixelData().some(Boolean) && performance.now()-start < 2500) {
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
    return performance.now()-start;
  });
  assert.ok(held>550 && held<2300, `blank frame should hold for the custom duration, saw ${held} ms`);
  await page.locator('#motion').click();
  await page.reload();
  await cottage(page).click();
  await frames(page).nth(4).waitFor();
  assert.equal(await duration.inputValue(),'850');
  const heldFrame = await art(frames(page).nth(3).locator('canvas')); // Add inserts directly after frame 3
  await leave(page);
  await edit.click();
  assert.equal(await art(sheet),copy);
  await sheet.click({position:{x:5,y:5}});
  const changed = await art(sheet);
  await button(page,'Garden').click();
  assert.notEqual(await art(door),blank);
  await cottage(page).click();
  const editorPreview = page.getByLabel('Editor frame 4 of 5, 850 ms',{exact:true});
  await editorPreview.waitFor();
  assert.equal(await art(editorPreview),heldFrame);
  await button(page,'Next editor frame').click();
  await page.getByLabel('Editor frame 5 of 5, 125 ms',{exact:true}).waitFor();
  assert.equal(await art(page.getByLabel('Easel frame 3 of 4, 125 ms',{exact:true})),changed);
  await button(page,'Cancel').click();
  await page.reload();
  await cottage(page).click();
  await editorPreview.waitFor();
  await button(page,'Resume editor project').click();
  assert.equal(await frames(page).count(),5);
  await leave(page);
  await cottage(page).click();
  await button(page,'Use easel drawing').click();
  await button(app(page),'Add frame').waitFor();
  assert.equal(await frames(page).count(),4);
  await leave(page);
  await edit.click();
  assert.equal(await art(sheet),changed);
});

for (const [splice,count,exit] of [['Add',5,'Copy to cottage'],['Remove',3,'Garden'],['Duplicate',5,'Garden']]) {
  test(`closed theater: ${splice} then ${exit} starts on the final selection, not the splice`, async t => {
    const page = await garden(t);
    const door = cottage(page), screen = door.locator('canvas');
    const first = await art(screen);
    const pull = page.getByRole('button',{name:/curtains/i});
    assert.match(await pull.getAttribute('aria-label'),/Open.*play/);
    for (const name of ['Paint at the easel','Frame 4',`${splice} frame`,'Frame 1',exit]) {
      await button(page,name).click();
    }
    if (exit==='Copy to cottage') {
      assert.equal(await frames(page).first().getAttribute('aria-pressed'),'true');
      await leave(page);
    }
    assert.match(await door.getAttribute('aria-description'),new RegExp(`frame 1 of ${count}`));
    assert.ok(await art(screen)===first,'the same drawing should be ready behind the curtains');
    await pull.press('Enter');
    await page.waitForFunction(old=>document.querySelector('.planet-cottage canvas').toDataURL()!==old,first);
  });
}

test('a closed edit holds its new cel through undo, first copy and rename, but not a timing change', async t => {
  const page = await garden(t);
  const door = cottage(page), screen = door.locator('canvas');
  const pull = page.getByRole('button',{name:/curtains/i});
  assert.match(await pull.getAttribute('aria-label'),/Open.*play/);
  const desk = button(page,'Paint at the easel');
  await desk.click();
  await button(page,'Clear frame').click();
  await button(page,'Frame 2').click();
  await button(page,'Garden').click();
  assert.match(await door.getAttribute('aria-description'),/Easel frame 2 of 4/);
  const held = await art(screen);
  await desk.click();
  for (const name of ['Frame 1','Add frame','Undo','Garden']) await button(page,name).click();
  assert.ok(await art(screen)===held,'undo restores the film, not the blank selection');
  await door.click();
  assert.equal(await frames(page).first().getAttribute('aria-pressed'),'true');
  await leave(page);
  assert.ok(await art(screen)===held,'copying does not seek');
  await door.click();
  const name = app(page).getByLabel('Document name');
  await name.fill('Evening walk');
  await name.press('Tab');
  await leave(page);
  assert.ok(await art(screen)===held,'renaming does not seek');
  await door.click();
  assert.equal(await name.inputValue(),'Evening walk');
  const duration = app(page).getByLabel('Frame duration in milliseconds');
  await duration.fill('850');
  await duration.press('Tab');
  await leave(page);
  assert.match(await door.getAttribute('aria-description'),/Cottage frame 1 of 4, blank/);
  assert.ok(await art(screen)!==held);
  await pull.press('Enter');
  await page.waitForFunction(old=>document.querySelector('.planet-cottage canvas').toDataURL()===old,held);
});

test('renaming a fresh cottage protects the document without replacing the held sample', async t => {
  const page = await garden(t);
  const door = cottage(page), screen = door.locator('canvas');
  const name = app(page).getByLabel('Document name');
  await door.click();
  await name.waitFor();
  await leave(page);
  assert.equal(await page.getByRole('button',{name:/Open curtains.*play/}).count(),1);
  const sample = await art(screen);
  await door.click();
  await name.fill('Evening');
  await name.press('Tab');
  await leave(page);
  assert.match(await door.getAttribute('aria-description'),/Easel frame 1 of 4/);
  assert.ok(await art(screen)===sample,'renaming should not seek or publish the blank document');
  await page.reload();
  await door.click();
  assert.equal(await name.inputValue(),'Evening');
  await frames(page).last().click();
  await leave(page);
  assert.ok(await art(screen)===sample,'selecting another frame after reload leaves the sample alone');
  for (const action of ['Paint at the easel','Duplicate frame','Copy to cottage','Resume editor project']) {
    await button(page,action).click();
  }
  assert.equal(await name.inputValue(),'Evening');
  const duration = app(page).getByLabel('Frame duration in milliseconds');
  await duration.fill('850');
  await duration.press('Tab');
  await leave(page);
  assert.match(await door.getAttribute('aria-description'),/Cottage frame 2 of 2, blank/);
});

async function undoCottageFilm(t, viaEasel) {
  const page = await garden(t);
  const door = cottage(page), screen = door.locator('canvas');
  const sample = await art(screen);
  const add = button(app(page),'Add frame');
  await door.click();
  await add.waitFor();
  await leave(page);
  assert.ok(await art(screen)===sample,'visiting the empty editor leaves the sample alone');
  await door.click();
  await add.click();
  await app(page).locator('canvas.editor').click({position:{x:35,y:10}});
  await leave(page);
  assert.match(await door.getAttribute('aria-description'),/Cottage frame 2 of 3\./);
  const pull = page.getByRole('button',{name:/curtains/i});
  assert.match(await pull.getAttribute('aria-label'),/Open.*play/);
  if (viaEasel) {
    for (const action of ['Paint at the easel','Frame 2','Duplicate frame','Copy to cottage','Resume editor project']) {
      await button(page,action).click();
    }
  } else await door.click();
  await add.press('Control+z');
  await add.press('Control+z');
  assert.equal(await frames(page).count(),2);
  assert.equal(await frames(page).last().getAttribute('aria-pressed'),'true');
  await leave(page);
  assert.match(await door.getAttribute('aria-description'),/Cottage frame 2 of 2, blank/);
  await pull.press('Enter');
  assert.ok(await screen.evaluate(c=>!c.getContext('2d').getImageData(0,0,128,128).data.some(Boolean)));
}

test('undoing an uncopied cottage film to its blank start retires the deleted cel', t => undoCottageFilm(t,false));
test('undoing a resumed cottage film to two blanks replaces the intervening easel film', t => undoCottageFilm(t,true));

for (const held of [5,3]) {
  test(`replacing a paused cottage film on frame ${held} starts at the easel selection`, async t => {
    const page = await garden(t);
    const door = cottage(page), screen = door.locator('canvas');
    const pull = page.getByRole('button',{name:/curtains/i});
    const clear = async frame => {
      await button(page,'Paint at the easel').click();
      await button(page,`Frame ${frame}`).click();
      await button(page,'Clear frame').click();
      await button(page,'Garden').click();
    };
    await clear(held-1);
    await door.click();
    await button(app(page),'Add frame').click();
    await leave(page);
    await clear(1);
    const blank = await art(screen);
    await door.click();
    await button(page,'Resume editor project').click();
    await leave(page);
    assert.match(await door.getAttribute('aria-description'),new RegExp(`Cottage frame ${held} of 5`));
    assert.match(await pull.getAttribute('aria-label'),/Open.*play/);
    await door.click();
    await button(page,'Use easel drawing').click();
    await button(app(page),'Add frame').waitFor();
    assert.equal(await frames(page).first().getAttribute('aria-pressed'),'true');
    await leave(page);
    const published = await door.getAttribute('aria-description');
    const paused = await art(screen);
    await pull.press('Enter');
    assert.match(published,/Cottage frame 1 of 4, blank/);
    assert.equal(paused,blank);
    await page.waitForFunction(old=>document.querySelector('.planet-cottage canvas').toDataURL()!==old,blank);
  });
}

test('phone: touch the easel, the island and the 3D cottage itself; Escape returns from the full editor', async t => {
  const page = await garden(t,{live:true,phone:true});
  await page.locator('body.immersive .passage').waitFor({timeout:15000});
  const easel = button(page,'Paint at the easel');
  const book = button(page,'Read the Doodle-Do book');
  const chart = button(page,'Return to star chart');
  for (const target of [easel,book,chart,cottage(page)]) {
    const b = await target.boundingBox();
    assert.ok(b && b.x>=0 && b.y>=0 && b.x+b.width<=360 && b.y+b.height<=780);
  }
  await easel.tap();
  await button(page,'Mint').tap();
  const sheet = page.getByLabel('Drawing sheet',{exact:true});
  await sheet.tap({position:{x:6,y:6}});
  const mint = await art(sheet);
  assert.deepEqual(await sheet.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,1,1).data)), [99,201,165,255]);
  await button(page,'Garden').tap();
  await book.tap();
  await page.getByRole('dialog',{name:'Project books'}).waitFor();
  await page.keyboard.press('Escape');
  const door = await cottage(page).boundingBox();
  await page.touchscreen.tap(door.x+door.width/2,door.y-door.height); // gable, outside the door control
  await frames(page).nth(3).waitFor();
  assert.equal(await art(frames(page).first().locator('canvas')),mint);
  await button(app(page),'Add frame').tap();
  await page.keyboard.press('Escape');
  await button(page,'Back to garden').waitFor({state:'hidden'});
  await chart.tap();
  const star=page.locator('#pins [data-to=planet]');
  await star.press('Enter');
  await cottage(page).tap();
  await frames(page).nth(4).waitFor();
  await leave(page);
  await easel.tap();
  assert.equal(await art(sheet),mint);
});

// These points on the workshop become controls inside the cached editor.
// Test bare paint as well as the live mesh: they handle touch independently.
for (const [width,height,x,y,control,live=true] of [
  [344,882,172,328,'Pick'], [390,844,195,293,'Select'], [667,375,333,125,'Export'],
  [380,740,74,285,'Eraser',false], [320,568,212,332,'Select',false]
]) {
  test(`reopening the cottage from the ${live?'sign':'illustration'} does not tap ${control} (${width}×${height})`, async t => {
    const page = await garden(t,{live,phone:true,viewport:{width,height}});
    if (live) {
      await page.locator('body.immersive .planet-cottage.planet-live').waitFor();
      for (const key of 'www') await page.keyboard.press(key);
    } else await page.locator('body[data-graphics-error] #art[src]').evaluate(img=>img.decode());
    const editor = app(page);
    const active = control==='Export' ? editor.getByRole('group',{name:'Export',exact:true})
      : editor.getByRole('button',{name:control,exact:true,pressed:true});
    for (const visit of ['open','reopen']) {
      if (visit==='reopen') await button(page,'Back to garden').tap();
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      if (live) assert.equal(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id,[x,y]),'world-view');
      else assert.ok(await page.evaluate(([x,y])=>!document.elementFromPoint(x,y).closest('button'),[x,y]));
      await page.touchscreen.tap(x,y);
      await button(editor,'Add frame').waitFor();
      assert.equal(await active.isVisible(),false,`${visit} must not activate ${control}`);
      assert.equal(await button(editor,'Pencil').getAttribute('aria-pressed'),'true');
    }
    await page.touchscreen.tap(x,y);
    assert.ok(await active.isVisible(),`a separate tap at the same spot activates ${control}`);
  });
}

test('viewing Compare is not a conflicting edit, and a failed editor load cannot erase work', async t => {
  const page = await garden(t);
  const paint = button(page,'Paint at the easel');
  await paint.click();
  await button(page,'Clear frame').click();
  await button(page,'Garden').click();
  await cottage(page).click();
  await button(app(page),'Compare').click();
  await leave(page);
  await paint.click();
  await button(page,'Frame 2').click();
  await button(page,'Clear frame').click();
  await button(page,'Garden').click();
  await cottage(page).click();
  await button(app(page),'Add frame').click(); // no work in either version in Compare
  await leave(page);
  await paint.click();
  await button(page,'Frame 4').click();
  await button(page,'Clear frame').click();
  await button(page,'Garden').click();
  await page.route('**/visits/planet-editor.js',route=>route.abort(),{times:1});
  await cottage(page).click();
  await button(page,'Use easel drawing').click();
  await page.getByText(/editor could not load/).waitFor();
  await leave(page);
  await cottage(page).click();
  await button(page,'Resume editor project').click();
  assert.equal(await frames(page).count(),5);
});

test('the garden needs neither the old remix script nor the full editor on arrival', async t => {
  const page = await garden(t);
  await button(page,'Paint at the easel').click();
  const scripts = await page.evaluate(()=>performance.getEntriesByType('resource').map(r=>new URL(r.name).pathname));
  assert.deepEqual(scripts.filter(path=>/\/(remix|planet-editor)\.js$/.test(path)),[]);
  await button(page,'Clear frame').click();
  await button(page,'Undo').click();
  assert.ok(await button(page,'Clear frame').isEnabled());
});

test('a blank fifth cel stays selected, with a legible strip of the other frames in the handoff',async t=>{
  const p=await garden(t,{live:true,phone:true});
  await p.locator('body.immersive .planet-live').waitFor();
  const easel=button(p,'Paint at the easel');
  await easel.tap();
  await button(p,'Frame 4').tap();
  await p.getByLabel('Drawing sheet',{exact:true}).press('Space');
  await button(p,'Copy to cottage').tap();
  await button(app(p),'Add frame').tap();
  const last=frames(p).nth(4);
  assert.equal(await last.getAttribute('aria-pressed'),'true');
  const blank=await art(last.locator('canvas'));
  await leave(p);
  assert.match(await cottage(p).getAttribute('aria-description'),/Cottage.*5 of 5.*blank/i);
  await easel.tap();
  await button(p,'Clear frame').tap();
  await button(p,'Garden').tap();
  await p.reload();
  await p.locator('body.immersive .planet-live').waitFor();
  await cottage(p).tap();
  const proof=button(p,'Next editor frame');
  const selected=p.getByLabel('Editor frame 5 of 5, 125 ms',{exact:true});
  assert.equal(await art(selected),blank);
  assert.match(await proof.evaluate(el=>document.getElementById(el.getAttribute('aria-describedby'))?.innerText),/blank/i);
  assert.ok(await proof.locator('canvas[aria-hidden=true]').evaluateAll(cels=>cels.some(c=>
    c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(Boolean))),'other frames give the project a recognizable preview');
  for(const [width,height] of [[842,390],[320,568]]){
    await p.setViewportSize({width,height});
    const cancel=await button(p,'Cancel').boundingBox();
    assert.ok(cancel.y+cancel.height<=height,`Cancel should fit below the previews at ${width}px`);
  }
  await proof.tap();
  await p.getByLabel('Editor frame 1 of 5, 125 ms',{exact:true}).waitFor();
  await button(p,'Resume editor project').tap();
  assert.equal(await last.getAttribute('aria-pressed'),'true','flipping proofs does not select a different editor frame');
  assert.equal(await art(last.locator('canvas')),blank);
});

test('bringing a copy into reach cannot move the paper under the first stroke',async t=>{
  const p=await garden(t,{phone:true});
  await p.setViewportSize({width:320,height:568});
  await button(p,'Paint at the easel').tap();
  const paper=p.getByLabel('Drawing sheet',{exact:true});
  const start=await paper.boundingBox();
  await paper.tap({position:{x:4,y:4}});
  assert.deepEqual(await paper.boundingBox(),start);
  assert.ok(await button(p,'Copy to cottage').isEnabled());
});

test('two touched drawings are still the same two drawings after cancel and resume',async t=>{
  const p=await garden(t,{phone:true});
  const paper=p.getByLabel('Drawing sheet',{exact:true});
  await button(p,'Paint at the easel').tap();
  await button(p,'Mint').tap();
  await paper.tap({position:{x:7,y:7}});
  const initial=await art(paper);
  await button(p,'Garden').tap();
  await cottage(p).tap();
  await app(p).locator('canvas.editor').tap({position:{x:35,y:10}});
  const project=await art(frames(p).first().locator('canvas'));
  assert.notEqual(project,initial);
  await leave(p);
  await button(p,'Paint at the easel').tap();
  await button(p,'Wisteria').tap();
  await paper.tap({position:{x:9,y:9}});
  const revised=await art(paper);
  await button(p,'Garden').tap();
  await cottage(p).tap();
  assert.equal(await art(p.getByLabel('Editor frame 1 of 4, 125 ms',{exact:true})),project);
  assert.equal(await art(p.getByLabel('Easel frame 1 of 4, 125 ms',{exact:true})),revised);
  await button(p,'Cancel').tap();
  await cottage(p).tap();
  await button(p,'Resume editor project').tap();
  assert.equal(await art(frames(p).first().locator('canvas')),project);
  await leave(p);
  await button(p,'Paint at the easel').tap();
  assert.equal(await art(paper),revised);
});
