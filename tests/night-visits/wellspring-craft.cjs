'use strict';
const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const url = new URL('betwixt.html', process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8843/explore/');
let browser;
before(async () => { browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL, args:['--enable-unsafe-swiftshader']}); });
after(() => browser?.close());

async function enter(t, renderer, width = 360, height = 740) {
  const page = await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  t.after(async () => { await page.close(); assert.deepEqual(errors, []); });
  if (renderer === 'illustration') await page.route('**/three.min.js', route => route.abort());
  await page.goto(url.href);
  await page.locator(`body[data-renderer=${renderer}]`).waitFor({state:'attached'});
  page.setDefaultTimeout(9000);
  return page;
}
const named = (page, name) => page.getByRole('button', {name});

test('the eclipse is a solid dark inlay above the live fountain, missing after the siege', async t => {
  const page = await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  t.after(async()=>{await page.close();assert.deepEqual(errors,[]);});
  // Sample the actual game output while its drawing buffer is still valid.
  // The sightline runs through the inlay, not through a fixed screen pixel.
  await page.addInitScript(()=>{
    Object.defineProperty(window,'buildWellspring',{configurable:true,set(build){
      Object.defineProperty(window,'buildWellspring',{value(T,gpu,visit){
        const world=build(T,gpu,visit),draw=world.render,gl=gpu.getContext();
        world.render=(...args)=>{
          draw(...args);
          const [u,v]=world.project({x:0,y:2.86,z:0});
          const block=new Uint8Array(16*16*4);
          gl.readPixels(Math.round(u*gl.drawingBufferWidth)-8,Math.round((1-v)*gl.drawingBufferHeight)-8,
            16,16,gl.RGBA,gl.UNSIGNED_BYTE,block);
          let dark=0;
          for(let i=0;i<block.length;i+=4)if(Math.max(block[i],block[i+1],block[i+2])<118)dark++;
          window.eclipse={u,dark,visit};
        };
        return world;
      }});
    }});
  });
  await page.goto(new URL('?view=betwixt',new URL('.',url)).href);
  await page.waitForSelector('body[data-renderer=webgl] #depth');
  const sample=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(window.eclipse)))));
  const center=await sample();
  assert.equal(center.visit,true);
  assert.ok(center.dark>180,`no eclipse over the square: ${JSON.stringify(center)}`);
  for(const direction of ['a','d']){
    await page.keyboard.press(direction);
    const side=await sample();
    assert.ok(Math.abs(side.u-center.u)>.04 && side.dark>180,`eclipse lost on ${direction}: ${JSON.stringify(side)}`);
    await page.keyboard.press('r');
  }
  for(const label of [/Sealed letter/,'Hide the letter',/Hourglass by/,/Cross the fracture/,'Step through'])await named(page,label).click();
  await named(page,'Moss in the pool').waitFor();
  const ruined=await sample();
  assert.ok(ruined.dark<100,`no longer an open sightline over the ruin: ${JSON.stringify(ruined)}`);
});

test('the 3D square keeps Nell’s face, coins and boots tappable beside the modeled book', async t => {
  const p = await enter(t,'webgl',1440,900);
  await named(p,/Nell and Moss/).waitFor();
  for (const [width,height] of [[1440,900],[360,740]]) {
    await p.setViewportSize({width,height});
    await p.evaluate(() => new Promise(resolve => requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const nell = named(p,/Nell and Moss/), r = await nell.boundingBox();
    assert.ok(r.height > height*.14, 'target includes head and hands, not just the feet');
    assert.equal(await nell.evaluate(obstruction),null);
    const b = await named(p,/Read the Betwixt/).boundingBox();
    assert.ok(b.x > width/2 && b.y > height*.63);
    assert.ok(await named(p,/Read the Betwixt/).evaluate(el => el.closest('.nv-modeled') !== null));
    await p.touchscreen.tap(r.x+r.width/2,r.y+r.height*.16);
    await named(p,'Buy Moss').waitFor();
    await p.keyboard.press('Escape');
  }
});

// Test the full hit regions, not just Playwright's preferred unobstructed point.
function obstruction(button) {
  const r = button.getBoundingClientRect();
  for (const [u,v] of [[.5,.5],[.06,.5],[.94,.5],[.5,.1],[.5,.9]]) {
    const x = Math.round(r.x + r.width*u), y = Math.round(r.y + r.height*v);
    const top = document.elementFromPoint(x,y);
    if (!button.contains(top)) return `${x},${y} intercepted by ${top?.closest('button')?.getAttribute('aria-label') || top?.id || 'edge'}`;
  }
  return null;
}

test('landscape: approaching the toymaker keeps Moss clear of the viewpoint controls',async t=>{
  const p=await enter(t,'webgl',842,390);
  const bear=named(p,/^Moss at the toy stall$/);
  await bear.waitFor();
  await p.keyboard.press('w');
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  assert.equal(await bear.evaluate(obstruction),null);
});

for (const renderer of ['illustration','webgl']) {
  test(`${renderer}: a first action on the rim leads to a rescue in that same fountain`, async t => {
    const p = await enter(t,renderer);
    const tap = name => named(p,name).tap();
    await named(p,/Sealed letter/).waitFor();
    assert.match(await p.getByRole('status').filter({hasText:/letter/}).innerText(), /read.*letter/i);
    const letter = await named(p,/Sealed letter/).boundingBox();
    await tap(/Sealed letter/);
    await tap('Hide the letter');
    await tap(/Hourglass by/);
    await tap(/Cross the fracture/);
    await tap('Step through');
    const bear = named(p,'Moss in the pool');
    await bear.waitFor();
    const r = await bear.boundingBox();
    assert.ok(Math.hypot(r.x-letter.x,r.y-letter.y)<130, 'Moss is inside the fountain');
    await bear.tap();
    assert.match(await p.getByRole('dialog').innerText(), /dry fountain/i);
    await tap('Lift Moss out');
    await named(p,'Rescued Moss').waitFor();
    await tap(/Return through the fracture/);
    await named(p,/The guard’s letter/).waitFor();
    assert.match(await p.title(),/uneasy market/i);
  });

  test(`${renderer}: crossing, book and star chart have separate touch targets throughout the wipe`, async t => {
    const p = await enter(t,renderer);
    const tap = name => named(p,name).tap();
    await tap(/Red jug/);
    await tap(/Take the blue glass/);
    await tap(/Hourglass by/);
    const slider = p.getByRole('slider');
    const book = named(p,/Read the Betwixt and Between book/), chart = named(p,/Return to star chart/);
    const cross = p.getByRole('button',{name:'Cross the fracture',exact:true});
    assert.equal(await cross.isVisible(), true, 'Cross is named for its visible action');
    assert.equal(await cross.innerText(), 'Cross');
    for (let value=0; value<=100; value+=5) {
      await slider.press(value ? 'ArrowRight' : 'Home');
      assert.equal(await slider.getAttribute('aria-valuenow'), String(value));
      for (const control of [book, chart, cross, slider]) {
        const issue = await control.evaluate(obstruction);
        assert.equal(issue, null, `${value}%: ${issue}`);
      }
      const overlaps = await cross.evaluate(door => {
        const a = door.getBoundingClientRect();
        return Array.from(document.querySelectorAll('button,a,[role=slider]')).filter(b => {
          if (b === door || !b.checkVisibility()) return false;
          const r = b.getBoundingClientRect();
          return a.right>r.left && a.left<r.right && a.bottom>r.top && a.top<r.bottom;
        }).map(b => b.getAttribute('aria-label') || b.id || b.innerText);
      });
      assert.deepEqual(overlaps, [], `Cross at ${value}% overlaps ${overlaps}`);
      if ([55,60,70].includes(value)) {
        const r = await book.boundingBox();
        await p.touchscreen.tap(r.x + r.width*({55:.06,60:.5,70:.94}[value]), r.y+r.height/2);
        await p.getByRole('heading',{name:'Betwixt and Between',exact:true}).waitFor();
        await p.keyboard.press('Escape');
        assert.equal(await slider.getAttribute('aria-valuenow'), String(value));
      }
      if ([0,60,90,100].includes(value)) {
        await cross.tap();
        await named(p,'Step through').waitFor();
        await p.keyboard.press('Escape');
        assert.equal(await slider.getAttribute('aria-valuenow'), String(value));
      }
    }
    for (const [value,part] of [[100,.5],[90,.94],[80,.06]]) {
      if (value !== 100) {
        await p.goBack();
        if (!await slider.isVisible()) await tap(/Hourglass by/);
        await slider.press('End');
        for (let n=100;n>value;n-=5) await slider.press('ArrowLeft');
      }
      assert.equal(await slider.getAttribute('aria-valuenow'),String(value));
      const r = await chart.boundingBox();
      await p.touchscreen.tap(r.x + r.width*part, r.y + r.height/2);
      await p.waitForURL(/view=chart/);
    }
  });
}
