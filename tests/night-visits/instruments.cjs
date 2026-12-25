const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8843/explore/';
let browser;
before(async () => {
  browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});
});
after(() => browser?.close());

// Sample the painted cover near its right edge and the glass itself in the
// reviewed poses. Button centers miss a misplaced split at the lens.
for (const [width,height,cover,lens,turn] of [
  [360,740,[243,551],[251,544]],
  [360,740,[40,555],[50,545],'d'],
  [842,390,[631,294],[639,290]],
  [320,568,[216,418],[225,413]],
  [1440,900,[1117,682],[1133,671]]
]) test(`the garden book opens the reader and the miniature lens returns to the chart at ${width}px${turn?' after turning':''}`,async t=>{
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>p.close());
  p.setDefaultTimeout(10000);
  await p.goto(base+'?view=doodle-do');
  await p.locator('body.immersive .planet-cottage.planet-live').waitFor();
  if(turn) {
    await p.keyboard.press(turn);
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  }
  const book=p.getByRole('button',{name:'Read the Doodle-Do book'});
  const chart=p.getByRole('button',{name:'Return to star chart'});
  const [b,c]=await Promise.all([book.boundingBox(),chart.boundingBox()]);
  assert.ok([b,c].every(r=>r.width>=44 && r.height>=44),'both targets fit a fingertip');
  assert.ok(b.x+b.width<=c.x,'book and chart do not overlap');

  const reader=p.getByRole('dialog',{name:'Project books'});
  await p.touchscreen.tap(...cover);
  assert.ok(await reader.isVisible(),`the visible book at ${cover} should open the reader`);
  await reader.getByRole('heading',{name:'Doodle-Do',exact:true}).waitFor();
  await p.keyboard.press('Escape');
  await reader.waitFor({state:'hidden'});
  assert.ok(await book.evaluate(el=>el===document.activeElement));
  await p.touchscreen.tap(...lens);
  const star=p.locator('#pins [data-to=planet]');
  await star.or(reader).waitFor();
  assert.ok(await star.isVisible(),`lens at ${lens} should return to the chart, not reopen the book`);
});

test('Turning past either edge of the satellite window reveals a fitted service bay',async t=>{
  const p=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  t.after(()=>p.close());
  await p.goto(base+'?view=soilsense');
  await p.locator('body.immersive .ss-earth').waitFor();
  for(const direction of ['a','d']) {
    await p.keyboard.press('r');
    await p.keyboard.press(direction);await p.keyboard.press(direction);
    const range=await p.evaluate(async direction=>{
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const T=window.THREE,aspect=innerWidth/innerHeight;
      const hull=NightVisits.satellite(T,aspect,0);
      hull.updateMatrixWorld(true);
      const offsets=[];
      hull.traverse(o=>{
        if(!o.isInstancedMesh) return;
        const m=new T.Matrix4();
        for(let i=0;i<o.count;i++) {
          o.getMatrixAt(i,m);
          const x=m.elements[12]*(direction==='a'?-1:1);
          if(x>.825*aspect+.34 && m.elements[13]>-.55) offsets.push(m.elements[14]);
        }
      });
      return Math.max(...offsets)-Math.min(...offsets);
    },direction);
    assert.ok(range>.08,'no depth beyond the window rim');
  }
});

test('A wide turn at the survey console stays inside the cabin on both sides',async t=>{
  const p=await browser.newPage({viewport:{width:1680,height:720},reducedMotion:'reduce'});
  t.after(()=>p.close());
  await p.goto(base+'?view=soilsense');
  await p.locator('body.immersive .ss-mapped').waitFor();
  // Sample the rendered cabin, not just the front panel. At the oblique
  // seats a corner ray can pass the window plane altogether.
  await p.evaluate(()=>{
    const visit=NVVisits.active,frame=visit.frame;
    visit.frame=function(camera,place){
      frame.call(this,camera,place);
      window.bay={camera,hull:place.scopes[0].parent};
    };
  });
  for(const [keys,side] of [['wwddd',1],['waaa',-1]]) {
    for(const key of keys)await p.keyboard.press(key);
    const visible=await p.evaluate(async side=>{
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const {camera,hull}=window.bay,ray=new THREE.Raycaster();
      return [-.95,0,.95].map(y=>{
        ray.setFromCamera({x:.97*side,y},camera);
        return ray.intersectObject(hull,true).some(hit=>!hit.object.material.transparent);
      });
    },side);
    assert.deepEqual(visible,[true,true,true],`open hull after ${keys}`);
  }
});

test('a turn cannot put a glass hit area over the light switch or field control',async t=>{
  const p=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>p.close());
  await p.goto(base+'?view=soilsense');
  await p.locator('body.immersive .ss-earth').waitFor();
  const face=async name=>{
    const target=p.getByRole('button',{name});
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    const r=await target.boundingBox();
    await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
  };
  await p.keyboard.press('d');
  await face('First light');
  assert.equal(await p.getByRole('dialog').count(),0,'changing the light should not open the console');
  await p.getByRole('button',{name:'Night pass'}).waitFor();
  await p.keyboard.press('r');
  for(let n=0;n<3;n++)await p.keyboard.press('w');
  await face(/Earth: visit/);
  assert.equal(await p.getByRole('dialog',{name:'Kansas field'}).isVisible(),true);
});

test('the short cabin rockers have fingertip room without taking a tap from the field camera',async t=>{
  const p=await browser.newPage({viewport:{width:842,height:390},hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>p.close());
  await p.goto(base+'?view=soilsense');
  await p.locator('body.immersive .ss-mapped').waitFor();
  for(const control of ['.ss-earth','.ss-sun']){
    const r=await p.locator(control).boundingBox();
    assert.ok(r.height>=43.9,`${control}: ${r.height}px`);
  }
  await p.touchscreen.tap(233,320);
  assert.ok(await p.getByRole('dialog',{name:'Satellite console'}).isVisible());
});

test('a small cabin still has two working screens, not an extra Compare switch over the pictures',async t=>{
  const p=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>p.close());
  await p.goto(base+'?view=soilsense');
  await p.locator('body.immersive .ss-earth').waitFor();
  const consoleView=p.getByRole('dialog',{name:'Satellite console'});
  for (const x of [107,213]) {
    await p.touchscreen.tap(x,490);
    assert.ok(await consoleView.isVisible(),'touch the label on each screen');
    await p.keyboard.press('Escape');
  }
});

test('past the console, the toys stay behind rather than reappearing over Earth',async t=>{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>p.close());
  await p.goto(base+'?view=soilsense');
  await p.locator('body.immersive .ss-earth').waitFor();
  await p.keyboard.press('w');
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert.equal(await p.locator('.ss-socket').isVisible(),false,'no floating Compare over the window');
  for(const target of ['.ss-sun','.ss-scope']){
    assert.ok(await p.locator(target).evaluateAll(items=>items.every(el=>getComputedStyle(el).pointerEvents==='none')));
  }
  const chart=p.getByRole('button',{name:'Return to star chart'});
  assert.equal(await chart.locator('img').isVisible(),false,'no second pair of floating toys');
  await chart.press('Enter');
  await p.locator('[data-to=soilsense]').waitFor();
});

test('the field and light switches travel with the cabin view, without a second painted face',async t=>{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>p.close());
  await p.goto(base+'?view=soilsense');
  await p.locator('body.immersive .ss-mapped').waitFor();
  const controls=p.locator('.ss-earth,.ss-sun,.ss-scope');
  assert.equal(await p.evaluate(()=>document.elementFromPoint(206,380).id),'world-view','the globe is draggable even at the beacon');
  const centers=()=>controls.evaluateAll(items=>items.map(el=>el.getBoundingClientRect().x));
  const start=await centers();
  await p.keyboard.press('d');
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const turned=await centers();
  assert.ok(turned.every((x,i)=>x<start[i]-10),`turned ${turned}, from ${start}`);
  assert.equal(await controls.locator('svg:visible,canvas:visible').count(),0);
  await p.locator('.ss-earth').tap();
  await p.getByRole('dialog',{name:'Kansas field'}).waitFor();
});

// The ribbon can project onto the chart button, and the rim of the telescope
// onto the book button. Exercise the actual painted pixels in both directions.
for (const [pose,keys,book,chart,delayed] of [
  ['on arrival','',[1470,568],[1554,548]], // ribbon and toy
  ['after one turn','wwd',[1578,560],[1582,519]], // cover and brass rim
  ['after three turns','wwddd',[1242,526],[1250,527]], // ribbon and tripod
  ['before the tools load','wwddd',[1242,526],[1247,490],true]
]) test(`SoilSense shelf: the visible object takes the gesture ${pose}`,async t=>{
  const p=await browser.newPage({viewport:{width:1680,height:720},hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>p.close());
  p.setDefaultTimeout(10000);
  const gate=Promise.withResolvers();
  if(delayed) await p.route('**/visits/soilsense.js',async route=>{await gate.promise;await route.continue();});
  const reader=p.getByRole('dialog',{name:'Project books'});
  try {
    await p.goto(base+'?view=soilsense',{waitUntil:'domcontentloaded'});
    await p.waitForSelector(delayed?'body.immersive .passage':'body.immersive .ss-mapped');
    for(const key of keys) await p.keyboard.press(key);
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await p.touchscreen.tap(...book);
    assert.equal(await p.evaluate(()=>location.search),'?view=soilsense',`book at ${book} must not open the chart`);
    assert.ok(await reader.isVisible(),`book at ${book} should open the reader`);
    await reader.getByRole('heading',{name:'SoilSense',exact:true}).waitFor();
  } finally {gate.resolve();}
  // Mount the controls while the reader is open, before its next live frame.
  if(delayed) await p.locator('.ss-earth').waitFor({state:'attached'});
  await p.keyboard.press('Escape');
  await p.locator('.ss-mapped').waitFor();
  assert.equal(await p.evaluate(()=>document.activeElement.ariaLabel),'Read the SoilSense book');
  await p.keyboard.press('Enter');
  await reader.waitFor();
  await p.keyboard.press('Escape');
  await p.mouse.click(...chart);
  assert.equal(await p.evaluate(()=>location.search),'?view=chart',`chart at ${chart} must not reopen the book`);
});

test('SoilSense shelf: a tap on the book edge stays above the adjacent console in landscape',async t=>{
  const p=await browser.newPage({viewport:{width:568,height:320},hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>p.close());
  await p.goto(base+'?view=soilsense');
  await p.locator('body.immersive .ss-mapped').waitFor();
  await p.keyboard.press('d');
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await p.touchscreen.tap(417,244);
  assert.equal(await p.getByRole('dialog').getAttribute('aria-label'),'Project books');
  await p.keyboard.press('Escape');
  await p.touchscreen.tap(409,253);
  assert.equal(await p.getByRole('dialog').getAttribute('aria-label'),'Satellite console');
});

test('SoilSense shelf: a cropped book is reachable above the rail but not through it',async t=>{
  const p=await browser.newPage({viewport:{width:360,height:740},hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>p.close());
  await p.goto(base+'?view=soilsense');
  await p.locator('body.immersive .ss-mapped').waitFor();
  for(const key of 'www') await p.keyboard.press(key);
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await p.touchscreen.tap(232,395);
  assert.equal(await p.getByRole('dialog').count(),0);
  await p.touchscreen.tap(232,388);
  await p.getByRole('dialog',{name:'Project books'}).waitFor();
  await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(()=>document.activeElement.ariaLabel),'Read the SoilSense book');
});

for (const width of [1440,360]) test(`the satellite keepsakes follow the instrument rail, with two usable actions at ${width}px`,async t=>{
  const p=await browser.newPage({viewport:{width,height:width===360?740:900},hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>p.close());
  p.setDefaultTimeout(10000);
  await p.goto(base+'?view=soilsense');
  await p.locator('body.immersive .ss-earth').waitFor();
  const book=p.getByRole('button',{name:'Read the SoilSense book'});
  const chart=p.getByRole('button',{name:'Return to star chart'});
  const start=await book.boundingBox();
  await p.mouse.move(width*.52,300);
  await p.mouse.down();
  await p.mouse.move(width*.46,300,{steps:6});
  await p.mouse.up();
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const turned=await book.boundingBox();
  assert.ok(Math.abs(turned.x-start.x)>2,'the book moved with the camera rather than sticking to the glass');
  await p.keyboard.press('r');
  for(const control of [book,chart]) {
    const r=await control.boundingBox();
    assert.ok(r.width>=43.9 && r.height>=43.9,'comfortable phone targets');
    assert.ok(await control.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return [[.5,.5],[.08,.5],[.92,.5],[.5,.08],[.5,.92]].every(([u,v])=>
        el.contains(document.elementFromPoint(r.x+r.width*u,r.y+r.height*v)));
    }),'the center and edges belong to the object');
  }
  await book.tap();
  await p.getByRole('heading',{name:'SoilSense',exact:true}).waitFor();
  await p.keyboard.press('Escape');
  assert.ok(await book.evaluate(node=>node===document.activeElement));
  await chart.tap();
  await p.locator('[data-to=soilsense]').waitFor();
});
