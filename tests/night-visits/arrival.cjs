// Hold individual requests, not the transition or renderer.
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const {chromium}=require('playwright');
const base=process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8908/explore/';
let browser;
before(async()=>{browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});});
after(()=>browser?.close());
async function page(t,touch) {
  const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:720},hasTouch:touch,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',error=>errors.push(error.message));
  p.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text());});
  t.after(async()=>{await p.close();assert.deepEqual(errors,[]);});
  p.setDefaultTimeout(5500);
  return p;
}
async function chart(t,touch=false,classic=false) {
  const p=await page(t,touch);
  await p.goto(base+'?view=chart'+(classic?'&controls=classic':''));
  await p.waitForSelector('body.immersive #world-view');
  return p;
}
async function live(p) {
  await p.waitForSelector('body.immersive:has(.passage) #world-view');
  assert.equal(await p.locator('#mode-label').textContent(),'Live 3D');
  assert.ok(await p.locator('#world-view').evaluate(c=>!(c.getContext('webgl2')||c.getContext('webgl')).isContextLost()));
}
async function loseContext(p) {
  return p.locator('#world-view').evaluate(c=>{
    const ext=(c.getContext('webgl2')||c.getContext('webgl')).getExtension('WEBGL_lose_context');
    ext?.loseContext();return !!ext;
  });
}
async function watchShelf(p) {
  await p.evaluate(()=>{
    const build=NVPerch.model;
    NVPerch.model=(...args)=>{
      const shelf=build(...args);
      window.shelfTextured=!!shelf.getObjectByName('Korpokkur & Chocorpokkur')?.material.map?.image.naturalWidth;
      return shelf;
    };
  });
}
async function arrive(p) {
  let start,release;
  const requested=new Promise(resolve=>{start=resolve;});
  const held=new Promise(resolve=>{release=resolve;});
  await p.route('**/scenes/borough.js',async r=>{start();await held;await r.continue();});
  await p.click('[data-to=popengine]');
  await requested;
  const classic=new URL(p.url()).searchParams.get('controls')==='classic';
  await p.waitForSelector(classic?'#visit-caption [data-to=remix]':'.nv-perch [data-chart]');
  return release;
}
async function holdRequest(p,pattern) {
  let release;
  const held=new Promise(resolve=>{release=resolve;});
  await p.route(pattern,async r=>{await held;await r.continue();});
  return release;
}
test('the chosen book starts fetching its studio during the dissolve, not on the shelf',async t=>{
  const p=await page(t,false),routes=[];
  await p.emulateMedia({reducedMotion:'no-preference'});
  p.on('request',r=>{if(r.url().endsWith('/scenes/borough.js')) routes.push(p.url());});
  await p.goto(base);
  await p.locator('body.immersive [data-to=library]').click();
  await p.locator('.nv-cover[data-volume=popengine]').click();
  await p.locator('.nv-portal img').evaluate(i=>i.decode());
  assert.deepEqual(routes,[]);
  const attic=p.url();
  await p.locator('.nv-portal').click();
  await live(p);
  assert.deepEqual(routes,[attic]);
});
for (const [world,src] of [
  ['popengine','scenes/borough.js'],['popengine','roam.js'],['soilsense','scenes/satellite.js']
]) test(`a blank world script during a canceled book trip does not poison the next visit: ${src}`,async t=>{
  const p=await page(t,false);
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.goto(base);
  await p.locator('body.immersive [data-to=library]').click();
  await p.locator(`.nv-cover[data-volume=${world}]`).click();
  const portal=p.locator('.nv-portal');
  await portal.locator('img').evaluate(i=>i.decode());
  await p.route(`**/${src}`,r=>r.fulfill({status:200,contentType:'text/javascript',body:''}));
  const blank=p.waitForResponse(`**/${src}`);
  await portal.click();
  await p.keyboard.press('Escape');
  await blank;
  await p.waitForFunction(path=>!document.querySelector(`script[src$="/${path}"]`),src);
  const retry=p.waitForRequest(`**/${src}?retry=*`);
  await portal.click();
  await retry;
  await live(p);
});
test('book travel holds a full-size studio capture, not a zoomed illustration, until the live scene arrives',async t=>{
  const p=await chart(t);
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.goto(base);
  await p.locator('body.immersive [data-to=library]').click();
  await p.locator('.nv-cover[data-volume=popengine]').click();
  const photo=p.locator('.nv-portal img');
  await photo.evaluate(i=>i.decode());
  const release=await holdRequest(p,'**/scenes/borough.js');
  try {
    await p.locator('.nv-portal').click();
    await p.waitForURL('**/*view=popengine*');
    const still=p.locator('body > img.nv-landing');
    assert.equal(await still.isVisible(),true,'cover the slow scene download with the studio, not the generic sky');
    await still.evaluate(i=>i.decode());
    assert.equal(await p.locator('.nv-place').evaluate(node=>getComputedStyle(node).visibility),'hidden',
      'do not paint the illustrated instruments behind the photograph');
    assert.deepEqual(await still.boundingBox(),{x:0,y:0,width:1280,height:720});
    assert.ok(await still.evaluate(i=>i.naturalWidth>=1920 && i.naturalHeight>=1080));
    assert.match(await still.getAttribute('src'),/arrivals\/popengine\.webp$/);
    const exit=p.getByRole('button',{name:'Back to star chart'});
    assert.equal(await exit.isVisible(),false,'no loading controls on a quick arrival');
    await p.waitForTimeout(4800); // Cross the previous 4.5s cutoff while the request is still in flight.
    assert.ok(await p.evaluate(()=>document.elementFromPoint(innerWidth/2,innerHeight/2).matches('img.nv-landing')),
      'keep the studio, not the generic sky, while offering a way out');
    await exit.click({trial:true});
  } finally {release();}
  await live(p);
  await p.locator('.nv-landing').waitFor({state:'detached'});
  assert.equal(await p.getByRole('button',{name:'Back to star chart'}).count(),0);
  await p.locator('.pe-ticket').click();
  await p.getByRole('button',{name:'Move stage to warehouse'}).waitFor();
});

test('book travel waits for the fallback illustration, not just its failed scene request',async t=>{
  const p=await chart(t);
  await p.goto(base);
  const release=await holdRequest(p,'**/assets/popengine.webp');
  await p.route('**/assets/night/office-detail.js',r=>r.abort());
  await p.route('**/assets/night/office.js',r=>r.abort());
  try {
    await p.locator('body.immersive [data-to=library]').click();
    await p.locator('.nv-cover[data-volume=popengine]').click();
    await p.locator('.nv-portal img').evaluate(i=>i.decode());
    await p.locator('.nv-portal').click();
    const art=p.locator('body[data-graphics-error] #art[src$="/popengine.webp"]');
    await art.waitFor({state:'attached'});
    await p.keyboard.press('Tab');
    const exit=p.getByRole('button',{name:'Back to star chart'});
    assert.ok(await exit.evaluate(el=>el===document.activeElement),'Tab brings up the exit immediately');
    await p.waitForTimeout(2200); // The automatic reveal must not reinsert a focused button.
    assert.ok(await exit.evaluate(el=>el===document.activeElement),'delayed controls must not drop keyboard focus');
    assert.equal(await art.evaluate(i=>i.complete),false);
    assert.ok(await p.locator('.nv-landing').isVisible(),'keep the photo until the illustrated view loads');
  } finally {release();}
  await p.locator('#art').evaluate(i=>i.decode());
  await p.locator('.nv-landing').waitFor({state:'detached'});
  await p.locator('.nv-perch [data-chart]').click();
});

test('a slow book photo allows keyboard cancellation and only covers the scene after loading',async t=>{
  const p=await chart(t);
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.goto(base);
  await p.locator('body.immersive [data-to=library]').click();
  const photo=await holdRequest(p,'**/arrivals/popengine.webp');
  const scene=await holdRequest(p,'**/scenes/borough.js');
  try {
    await p.locator('.nv-cover[data-volume=popengine]').click();
    const portal=p.locator('.nv-portal');
    await p.locator('.nv-books:not(.nv-moving) .nv-binding:not([inert])').waitFor();
    await portal.press('Enter');
    await p.keyboard.press('Escape');
    assert.ok(await portal.evaluate(el=>document.activeElement===el));
    await portal.click();
    await p.waitForURL('**/*view=popengine*');
    assert.equal(await p.locator('body > img.nv-landing').count(),0,'no transparent still while the photo is pending');
    photo();
    await p.locator('body > img.nv-landing').waitFor();
    assert.ok(await p.locator('.nv-landing').evaluate(i=>i.complete && i.naturalWidth>0));
    await p.goBack({waitUntil:'commit'});
    await p.locator('body.immersive [data-to=library]').waitFor();
    assert.equal(await p.locator('.nv-landing').count(),0);
  } finally {photo();scene();}
});

test('a still-pending portrait photo cannot block the chart or follow a different visit',async t=>{
  const p=await chart(t,true);
  await p.goto(base);
  await p.locator('body.immersive [data-to=library]').tap();
  const photo=await holdRequest(p,'**/arrivals/popengine-tall.webp');
  const scene=await holdRequest(p,'**/scenes/borough.js');
  try {
    await p.locator('.nv-cover[data-volume=popengine]').tap();
    await p.locator('.nv-portal').tap();
    const exit=p.locator('.nv-perch [data-chart]');
    await exit.waitFor();
    assert.ok(await exit.evaluate(el=>{
      const {x,y,width,height}=el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(x+width/2,y+height/2));
    }),'the chart must receive taps without waiting for the image or a timeout');
    await exit.tap();
    await p.locator('body.immersive [data-to=soilsense]').tap();
    await live(p);
    photo();scene();
    await p.waitForLoadState('networkidle');
    assert.equal(new URL(p.url()).searchParams.get('view'),'soilsense');
    assert.equal(await p.locator('.nv-landing').count(),0);
    await p.locator('.nv-perch [data-chart]').tap();
  } finally {photo();scene();}
});

async function illustratedBook(t,id) {
  const p=await page(t,true);
  await p.route('**/three.min.js',r=>r.abort());
  await p.goto(base);
  await p.locator('[data-to=library]').tap();
  await p.locator(`.nv-cover[data-volume=${id}]`).tap();
  await p.locator('.nv-portal img').evaluate(i=>i.decode());
  return p;
}

for (const exit of ['touch','Tab and Enter','Escape']) {
  test(`leaving by ${exit} cancels the uncommitted Wellspring document`,async t=>{
    const p=await illustratedBook(t,'betwixt');
    const release=await holdRequest(p,'**/betwixt.html*');
    let request;
    try {
      // Locators wait for navigation. Send real input to the departing document instead.
      const {x,y,width,height}=await p.locator('.nv-portal').boundingBox();
      const pending=p.waitForRequest('**/betwixt.html*');
      await p.touchscreen.tap(x+width/2,y+height/2);
      request=await pending;
      assert.equal(request.resourceType(),'document');
      if (exit==='touch') {
        await p.waitForTimeout(2600); // Automatic reveal of Back to star chart.
        await p.touchscreen.tap(84,37);
      } else if (exit==='Tab and Enter') {
        await p.keyboard.press('Tab');
        await p.keyboard.press('Enter');
      } else await p.keyboard.press('Escape');
      await p.waitForURL('**/*view=chart*',{waitUntil:'commit'});
    } finally {release();}
    assert.ok(!(await request.response()),'the delayed HTML must not replace the chart');
    assert.equal(new URL(p.url()).searchParams.get('view'),'chart');
    assert.equal(await p.locator('.nv-landing,.nv-landing-exit').count(),0);
    await p.locator('[data-to=planet]').tap();
    await p.locator('body[data-screen=planet] [data-book]').waitFor();
  });
}

test('the garden telescope cancels delayed Wellspring HTML even when the portrait photo fails',async t=>{
  const p=await page(t,true);
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.route('**/three.min.js',r=>r.abort());
  await p.route('**/arrivals/betwixt-tall.webp',r=>r.abort());
  await p.goto(base+'?view=doodle-do');
  await p.locator('body[data-graphics-error] .planet-easel').waitFor();
  // Measure before the book opens: Playwright locators wait for pending navigation.
  const {x,y,width,height}=await p.locator('.nv-perch [data-chart]').boundingBox();
  await p.locator('.nv-perch [data-book]').tap();
  await p.locator('.nv-shelf').tap();
  await p.locator('.nv-cover[data-volume=betwixt]').tap();
  await p.locator('.nv-portal img[src$="assets/betwixt.webp"]').evaluate(i=>i.decode());
  const release=await holdRequest(p,'**/betwixt.html*');
  let request;
  try {
    const pending=p.waitForRequest('**/betwixt.html*');
    await p.locator('.nv-portal').tap();
    request=await pending;
    assert.equal(request.resourceType(),'document');
    await p.touchscreen.tap(x+width/2,y+height/2);
    await p.waitForURL('**/*view=chart*',{waitUntil:'commit'});
  } finally {release();}
  assert.ok(!(await request.response()),'delayed Wellspring HTML must not replace the chart');
  assert.equal(new URL(p.url()).searchParams.get('view'),'chart');
  await p.locator('[data-to=planet]').tap();
  await p.locator('body[data-screen=planet] [data-book]').waitFor();
});

test('a reopened garden book owns the keyboard while the illustration loads',async t=>{
  const p=await illustratedBook(t,'planet');
  const release=await holdRequest(p,'**/assets/night/garden.js');
  const book=p.locator('.nv-perch [data-book]');
  try {
    await p.locator('.nv-portal').tap();
    await p.locator('body[data-screen=planet] > .nv-landing').waitFor();
    await book.press('Enter');
    await p.getByRole('heading',{name:'Doodle-Do',exact:true}).waitFor();
    assert.equal(await p.locator('.nv-landing,.nv-landing-exit').count(),0,'no stale still behind the book');
    await p.keyboard.press('Escape');
    assert.equal(new URL(p.url()).searchParams.get('view'),'doodle-do');
    assert.ok(await book.evaluate(el=>document.activeElement===el));
  } finally {release();}
  await p.locator('#art[src]').evaluate(i=>i.decode());
  await p.keyboard.press('Escape');
  await p.locator('[data-to=planet]').waitFor();
});

test('a stalled book trip to Wellspring can be left by touch before its scripts run',async t=>{
  const p=await chart(t,true);
  await p.goto(base);
  await p.locator('body.immersive [data-to=library]').tap();
  await p.locator('.nv-cover[data-volume=betwixt]').tap();
  await p.locator('.nv-portal img').evaluate(i=>i.decode());
  const release=await holdRequest(p,'**/scenes/wellspring.js');
  try {
    await p.locator('.nv-portal').tap();
    await p.waitForURL('**/betwixt.html*',{waitUntil:'commit'});
    await p.locator('body > img.nv-landing').waitFor();
    await p.getByRole('button',{name:'Back to star chart'}).tap();
    await p.locator('body.immersive [data-to=betwixt]').waitFor();
    assert.equal(new URL(p.url()).searchParams.get('view'),'chart');
  } finally {release();}
});

test('portrait book travel keeps Wellspring in view across the document change and leaves a playable market',async t=>{
  const p=await chart(t,true);
  await p.goto(base);
  await p.locator('body.immersive [data-to=library]').tap();
  await p.locator('.nv-cover[data-volume=betwixt]').tap();
  await p.locator('.nv-portal img').evaluate(i=>i.decode());
  const release=await holdRequest(p,'**/scenes/wellspring.js');
  try {
    await p.locator('.nv-portal').tap();
    await p.waitForURL('**/betwixt.html*',{waitUntil:'commit'});
    await p.locator('#loading').waitFor({state:'attached'});
    const still=p.locator('body > img.nv-landing');
    await still.waitFor();
    await still.evaluate(i=>i.decode());
    assert.match(await still.getAttribute('src'),/arrivals\/betwixt-tall\.webp$/);
    assert.equal(await still.evaluate(i=>i.naturalHeight>i.naturalWidth && !i.getAnimations().length),true);
    assert.equal(new URL(p.url()).hash,'');
  } finally {release();}
  await p.locator('.nv-landing').waitFor({state:'detached'});
  await p.getByRole('button',{name:/Red jug/}).tap();
  await p.getByRole('button',{name:'Take the blue glass'}).waitFor();
});

test('slow arrivals never show the flat artwork or its turn controls before a live frame',async t=>{
  const p=await chart(t);
  let release;
  const held=new Promise(resolve=>{release=resolve;});
  await p.route('**/scenes/study.js',async r=>{await held;await r.continue();});
  await p.goto(base+'?view=attic',{waitUntil:'domcontentloaded'});
  try {
    await p.waitForSelector('#arrival');
    assert.equal(await p.locator('#art').isVisible(),false);
    assert.equal(await p.locator('#art').getAttribute('src'),null,'do not download 2D while the renderer is loading');
    assert.equal(await p.locator('#retry-3d').isVisible(),false);
  } finally {release();}
  await p.waitForSelector('body.immersive #world-view');
  await p.goto(base+'?view=chart');
  await p.waitForSelector('body.immersive #world-view');
  const finish=await arrive(p);
  try {assert.equal(await p.locator('#turn').isVisible(),false);} finally {finish();}
  await live(p);
  assert.equal(await p.locator('#arrival').isVisible(),false);
});
test('Earth maps start decoding during flight without waiting for the arrival or a decode promise',async t=>{
  const p=await chart(t);
  // Remove the network race with the flight; a script alone contains no Images.
  await p.evaluate(()=>Nightfall.load('terrestrial',undefined,true));
  await p.click('#motion');
  const release=await holdRequest(p,'**/scenes/orbit.js');
  await p.evaluate(()=>{
    window.maps=new Set();
    const decode=Image.prototype.decode;
    Image.prototype.decode=function(){
      if (this.naturalWidth!==4096) return decode.call(this);
      if (document.body.dataset.screen==='home') maps.add(this.src);
      return new Promise(()=>{});
    };
  });
  try {
    await p.click('#pins [data-to=soilsense]');
    await p.waitForURL(/view=soilsense/);
    assert.equal(await p.evaluate(()=>maps.size),3);
  } finally {release();}
  await live(p);
});
test('loaded textures work in an embedded pane that defers decode promises until first paint',async t=>{
  const p=await chart(t);
  await p.addInitScript(()=>{HTMLImageElement.prototype.decode=()=>new Promise(()=>{});});
  await p.goto(base+'?view=chart');
  await p.waitForSelector('body.immersive #world-view');
  await p.click('[data-to=soilsense]');await live(p);
  await p.route('**/scenes/wellspring.js',r=>r.abort());
  await p.goto(base+'betwixt.html#ruins');
  await p.waitForSelector('body[data-view=ruins][data-renderer=illustration] #art');
});
test('the survey overlay cannot appear as a flash even if its drawing script loads first',async t=>{
  const p=await chart(t);
  let release;
  const held=new Promise(resolve=>{release=resolve;});
  await p.route('**/vendor/three.min.js',async r=>{await held;await r.continue();});
  await p.goto(base+'?view=survey',{waitUntil:'domcontentloaded'});
  try {
    await p.waitForFunction(()=>!!window.NightVisits.parcelView);
    assert.equal(await p.locator('#plate canvas:visible').count(),0);
  } finally {release();}
  await p.waitForSelector('body.immersive #world-view');
});
test('a suspended chart losing its context during download still arrives in 3D',async t=>{
  const p=await chart(t);
  const lost=await p.locator('#world-view').evaluateHandle(c=>c.getContext('webgl2')?.getExtension('WEBGL_lose_context'));
  if (!await lost.evaluate(ext=>!!ext)) return t.skip('WEBGL_lose_context extension unavailable');
  const release=await arrive(p);
  try {
    await lost.evaluate(ext=>ext.loseContext());
    await p.waitForSelector('body[data-quality=low]');
  } finally {release();}
  await p.waitForSelector('#world-view, #retry-3d:visible');
  assert.equal(await p.locator('#mode-label').textContent(),'Live 3D');
  await live(p);
});
test('trackpad inertia during a slow planet arrival cannot cancel 3D',async t=>{
  const p=await chart(t),release=await arrive(p);
  await p.mouse.move(630,300);await p.mouse.wheel(0,49);await p.keyboard.press('ArrowRight');
  release();await live(p);
  await p.click('.nv-perch [data-chart]');await p.click('[data-to=popengine]');await live(p);
});
test('a sheet opened during arrival keeps focus, then hands back a live world',async t=>{
  const p=await chart(t,true,true),release=await arrive(p);
  await p.tap('[data-to=problem]');
  const heading=await p.waitForSelector('#sheet-title');
  release();await p.waitForLoadState('networkidle');
  assert.ok(await heading.evaluate(node=>node===document.activeElement));
  await p.tap('#dismiss-sheet');await live(p);
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.to),'problem');
});
test('a missing 2D preview cannot prevent a procedural street from opening',async t=>{
  const p=await chart(t);
  await p.route('**/assets/night/seaside.js',r=>r.abort());
  await p.click('[data-to=renshuu]');await live(p);
});
test('one interrupted download does not disable the telescope or poison repeat visits',async t=>{
  const p=await chart(t);
  await p.route('**/scenes/borough.js',r=>r.abort(),{times:1});
  await p.click('[data-to=popengine]');
  await p.waitForFunction(()=>!document.querySelector('#world-view') && document.querySelector('#art').naturalWidth);
  await p.click('.nv-perch [data-chart]');await p.waitForSelector('body.immersive #world-view');
  await p.click('[data-to=planet]');await live(p);
  await p.click('.nv-perch [data-chart]');await p.click('[data-to=popengine]');await live(p);
});
test('the illustrated observatory can retry an empty engine response without losing the journal',async t=>{
  const p=await chart(t);
  await p.route('**/vendor/three.min.js',r=>r.fulfill({status:200,contentType:'text/javascript',body:''}),{times:1});
  await p.goto(base+'?view=attic');
  await p.waitForSelector('#retry-3d');
  assert.equal(await p.locator('body').getAttribute('data-graphics-error'),'assets');
  await p.click('[data-to=personal]');await p.waitForSelector('.sheet a[href^="mailto:"]');
  await p.click('#dismiss-sheet');await p.click('#retry-3d');
  await p.waitForSelector('body.immersive #world-view');
});
const shelfScript=url=>url.pathname.endsWith('/visits/props.js');
for (const [place,query] of [
  ['attic',''],['chart','?view=chart'],['classic SoilSense','?view=soilsense&controls=classic'],
  ['classic flight','?view=chart&controls=classic']
]) {
  test(`${place} stays live without downloading the project shelf`,async t=>{
    const p=await page(t,false);
    await p.setViewportSize({width:1024,height:720});
    const requests=[];
    p.on('request',r=>{
      const path=new URL(r.url()).pathname;
      if (/\/(props\.js|textiles\.js|sprouts\.webp)$/.test(path)) requests.push(path.split('/').pop());
    });
    await p.route(shelfScript,r=>r.abort());
    await p.goto(base+query);
    await p.waitForSelector('body.immersive #world-view, #retry-3d:visible');
    assert.equal(await p.locator('#mode-label').textContent(),'Live 3D');
    if (place==='classic flight') {
      await p.click('#motion');
      await p.click('[data-to=soilsense]');
      await live(p);
    } else if (place==='classic SoilSense') {
      await live(p);
      await p.keyboard.press('w');
      assert.equal(await p.locator('.bearing span').innerText(),'Observation glass');
    }
    assert.deepEqual(requests,place==='attic'?['textiles.js']:[]);
  });
}
for (const failure of ['interrupted','empty']) {
  const fail=r=>failure==='interrupted' ? r.abort() : r.fulfill({status:200,contentType:'text/javascript',body:''});
  test(`A single ${failure} shelf script still opens a live project with working keepsakes`,async t=>{
    const p=await page(t,false);
    await p.route(shelfScript,fail,{times:1});
    // The shelf and camera must not wait for the easel to finish loading.
    const release=await holdRequest(p,'**/visits/planet.js');
    try {
      await p.goto(base+'?view=doodle-do',{waitUntil:'domcontentloaded'});
      await p.waitForSelector('body.immersive #world-view, #retry-3d:visible');
      assert.equal(await p.locator('#mode-label').textContent(),'Live 3D');
    } finally {release();}
    await p.locator('.nv-modeled [data-book]').click();
    await p.getByRole('heading',{name:'Doodle-Do',exact:true}).waitFor();
  });
  test(`Retry 3D restores the shelf after repeated ${failure} downloads`,async t=>{
    const p=await page(t,false);
    await p.route(shelfScript,fail);
    await p.goto(base+'?view=soilsense');
    await p.waitForSelector('body[data-graphics-error=assets] #retry-3d');
    await p.locator('#art[src]').evaluate(i=>i.decode());
    await p.unroute(shelfScript,fail);
    await p.click('#retry-3d');await live(p);
    await p.locator('.nv-modeled [data-chart]').click();
    await p.waitForSelector('body.immersive [data-to=soilsense]');
  });
  test(`An ${failure} perch script recovers the attic and the next project's textured shelf`,async t=>{
    const p=await page(t,false);
    const requests=[];
    p.on('request',r=>{
      if (/\/(perch\.js|textiles\.js|sprouts\.webp)$/.test(r.url())) requests.push(r.url().split('/').pop());
    });
    await p.route('**/visits/perch.js',fail,{times:1});
    await p.goto(base);
    await p.waitForSelector('body.immersive #world-view, #retry-3d:visible');
    // Chromium can reuse the empty deferred response until the document finishes loading.
    if (await p.isVisible('#retry-3d')) await p.click('#retry-3d');
    await p.waitForSelector('body.immersive #world-view');
    assert.deepEqual(requests,['perch.js','perch.js','textiles.js'],'restore the prerequisite before loading the pattern, not the extra swatch');
    await p.click('[data-to=explore]');
    const release=await holdRequest(p,'**/scenes/lagoon.js');
    try {
      await p.click('[data-to=planet]');
      await p.waitForFunction(()=>typeof NVPerch.model==='function');
      await watchShelf(p);
    } finally {release();}
    await live(p);
    assert.ok(await p.evaluate(()=>window.shelfTextured),'the live shelf uses the loaded swatch');
    await p.locator('.nv-modeled [data-book]').click();
    await p.getByRole('heading',{name:'Doodle-Do',exact:true}).waitFor();
    await p.keyboard.press('Escape');
    await p.click('.nv-modeled [data-chart]');
    await p.waitForSelector('body.immersive [data-to=planet][aria-description*="Visited"]');
  });
}
for (const offline of [false,true]) for (const retry of [false,true]) {
  test(`a failed ${offline?'offline ':''}swatch recovers on ${retry?'Retry 3D after context loss':'the next project from the chart'}`,async t=>{
    const p=await page(t,false);
    const url=offline?pathToFileURL(path.resolve(__dirname,'../../explore/index.html')).href:base;
    const source=offline?'**/assets/night/study.js':'**/sprouts.webp';
    let failures=0;
    await p.route(source,r=>{failures++;return r.abort();});
    await p.goto(url+'?view=renshuu');await live(p);
    // HTTP can request the same portrait for both the HTML button and the mesh.
    assert.ok(failures>0 && failures<=(offline?1:2),`${failures} failed requests on one visit`);
    await p.unroute(source);
    await watchShelf(p);
    if (retry) {
      if (!await loseContext(p)) return t.skip('WEBGL_lose_context extension unavailable');
      await p.click('#retry-3d');
    } else {
      await p.locator('.nv-perch [data-chart]').press('Enter');
      await p.locator('body.immersive #pins [data-to=planet]').press('Enter');
    }
    await live(p);
    assert.ok(await p.evaluate(()=>window.shelfTextured),'the new 3D shelf needs a texture, not just the HTML button');
  });
}
test('Retry 3D restores the shelf after an unavailable perch kept the visit illustrated',async t=>{
  const p=await page(t,false);
  await p.route('**/visits/perch.js',r=>r.abort());
  await p.goto(base+'?view=doodle-do');
  await p.waitForSelector('body[data-graphics-error=assets] #retry-3d');
  await p.locator('#art[src]').evaluate(i=>i.decode());
  await p.unroute('**/visits/perch.js');
  await p.click('#retry-3d');await live(p);
  await p.locator('.nv-modeled [data-chart]').click();
  await p.waitForSelector('body.immersive [data-to=planet]');
});
for (const [view,empty] of [['attic',false],['doodle-do',true]]) {
  test(`Retry 3D replaces a missing textile model without reloading the ${view} visit`,async t=>{
    const p=await page(t,false);
    let requests=0;
    await p.route('**/visits/textiles.js',r=>{
      if (++requests>1) return r.continue();
      return empty ? r.fulfill({status:200,contentType:'text/javascript',body:''}) : r.abort();
    });
    await p.goto(base+'?view='+view);
    await p.waitForSelector('#retry-3d');
    await p.evaluate(()=>{window.sameVisit=true;});
    await p.click('#retry-3d');
    await p.waitForSelector('body.immersive #world-view');
    assert.equal(requests,2);
    assert.ok(await p.evaluate(()=>window.sameVisit && typeof NVPerch.textiles==='function'));
  });
}
test('Retry 3D works in place after an interrupted texture download',async t=>{
  const p=await chart(t);
  await p.route('**/assets/night/office-detail.js',r=>r.abort(),{times:1});
  await p.click('[data-to=popengine]');
  await p.getByRole('button',{name:/Retry 3D/i}).click();await live(p);
  assert.equal(new URL(p.url()).search,'?view=popengine');
  await p.goBack();await p.waitForSelector('body.immersive [data-to=popengine]');
});
test('late downloads cannot replace a more recent destination',async t=>{
  const p=await chart(t),release=await arrive(p);
  await p.click('.nv-perch [data-chart]');await p.click('[data-to=soilsense]');await live(p);
  release();await p.waitForLoadState('networkidle');
  assert.equal(await p.locator('.bearing span').innerText(),'Earthrise');
});
async function delayedDrawer(t,width,height,keys,fail=false) {
  const p=await page(t,true);
  await p.setViewportSize({width,height});
  const script='**/visits/popengine.js';
  const gate=Promise.withResolvers();
  await p.route(script,async route=>{await gate.promise;return fail ? route.abort() : route.continue();});
  const requested=p.waitForRequest(script);
  await p.goto(base+'?view=popengine',{waitUntil:'domcontentloaded'});
  await requested;
  await live(p);
  for (const key of keys) await p.keyboard.press(key);
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  return {p,release:gate.resolve};
}
const streetDrawer=(t,width,height,fail)=>delayedDrawer(t,width,height,'wdd',fail);

for (const [width,height,keys,point,initial,latest] of [
  [568,320,'',[400,292],'125','075'],
  [568,320,'',[340,292],'075','125'],
  [568,320,'',null,'100','075'],
  [1280,720,'wdd',[858,352],'125','075'],
  [1280,720,'wdd',[829,398],'075','125']
]) test(`Illustrated plan after context loss: ${width}×${height}, ${point || 'no tap'} before the tools arrive`,async t=>{
  const {p,release}=await delayedDrawer(t,width,height,keys);
  try {
    if (point) await p.touchscreen.tap(...point);
    if (!await loseContext(p)) return t.skip('WEBGL_lose_context extension unavailable');
    await p.locator('#retry-3d').waitFor();
  } finally { release(); }
  await p.getByRole('button',{name:/Plan the show/}).tap();
  const desk=p.getByRole('dialog',{name:'Bushwick drafting table'});
  const count=desk.locator('.pe-tally strong');
  assert.equal(await count.innerText(),initial,'the illustrated plan must include the first tap');
  const edit=desk.getByRole('button',{name:latest==='075'?'Subtract 25 people':'Add 25 people'});
  await edit.tap();
  if (point) await edit.tap();
  assert.equal(await count.innerText(),latest);
  await p.keyboard.press('Escape');
  await p.locator('#retry-3d').tap();
  const tally=p.getByRole('group',{name:'Crowd size'}).locator('strong');
  await live(p);
  assert.equal(await tally.innerText(),latest,'retry must not replay the original tap');
  await p.reload();
  await live(p);
  assert.equal(await tally.innerText(),latest,'the last illustrated edit must survive reload');
});

for (const [object,x,y] of [['ticket',89,285],['stage',178,197]]) test(`A later field guide owns focus instead of a delayed ${object}`,async t=>{
  const {p,release}=await delayedDrawer(t,568,320,'');
  const guide=p.getByRole('button',{name:'Open field guide'});
  try {
    await p.touchscreen.tap(x,y);
    await guide.tap();
    await p.getByRole('dialog',{name:'Field guide'}).waitFor();
  } finally { release(); }
  await p.locator('.pe-ticket').waitFor({state:'attached'});
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await p.keyboard.press('Escape');
  assert.ok(await guide.evaluate(el=>el===document.activeElement));
  assert.equal(await p.locator('dialog[open]').count(),0);
});

test('Illustrated plan after context loss: a delayed calendar tap is applied only once',async t=>{
  const {p,release}=await delayedDrawer(t,568,320,'');
  try {
    await p.clock.setFixedTime(new Date(2026,7,12,12));
    await p.touchscreen.tap(227,291); // right chevron
    if (!await loseContext(p)) return t.skip('WEBGL_lose_context extension unavailable');
    await p.locator('#retry-3d').waitFor();
  } finally { release(); }
  await p.getByRole('button',{name:/Plan the show/}).tap();
  const date=p.getByRole('group',{name:'Event date'}).locator('strong');
  assert.equal(await date.innerText(),'Sep 23');
  await p.getByRole('button',{name:'One week earlier'}).tap();
  await p.keyboard.press('Escape');
  await p.locator('#retry-3d').tap();
  await live(p);
  assert.equal(await date.innerText(),'Sep 16');
});

for (const [width,height,x,y,resize] of [[1280,720,858,352,false],[1024,768,751,383,true]]) {
  test(`The street tally owns the first tap before the tools arrive at ${width}×${height}`,async t=>{
    const {p,release}=await streetDrawer(t,width,height);
    try {
      await p.touchscreen.tap(x,y);
      assert.equal(await p.evaluate(()=>location.search),'?view=popengine','the visible + must not open the chart while loading');
      assert.ok(!await p.getByRole('dialog').isVisible());
      assert.notEqual(await p.evaluate(()=>document.activeElement.ariaLabel),'Return to star chart');
      if (resize) {
        const old=await p.locator('#world-view').evaluate(c=>c.width);
        await p.setViewportSize({width:1280,height:720});
        await p.waitForFunction(w=>document.querySelector('#world-view').width!==w,old);
      }
    } finally {release();}
    const tally=p.getByRole('group',{name:'Crowd size'});
    await tally.waitFor();
    assert.match(await tally.innerText(),/125\s+people/);
    await p.keyboard.press('Enter');
    assert.equal(new URL(p.url()).search,'?view=popengine');
    assert.match(await tally.innerText(),/150\s+people/);
  });
}
test('A delayed street tally change leaves the later book in charge of focus',async t=>{
  const {p,release}=await streetDrawer(t,1280,720);
  const title=p.getByRole('dialog',{name:'Project books'}).getByRole('heading',{name:'PopEngine',exact:true});
  try {
    await p.touchscreen.tap(829,398); // − on the canvas
    await p.touchscreen.tap(854,329); // cover inside the telescope's projected button
    assert.equal(await p.evaluate(()=>location.search),'?view=popengine','the visible book must not open the chart');
    await title.waitFor();
  } finally {release();}
  await p.locator('.pe-ticket').waitFor({state:'attached'});
  assert.ok(await title.evaluate(el=>el===document.activeElement));
  await p.keyboard.press('Escape');
  const tally=p.getByRole('group',{name:'Crowd size'});
  await tally.waitFor();
  assert.match(await tally.innerText(),/075\s+people/);
  assert.ok(await p.getByRole('button',{name:'Read the PopEngine book'}).evaluate(el=>el===document.activeElement));
});
for (const fail of [false,true]) test(`The street telescope still works with ${fail?'unavailable':'delayed'} tools`,async t=>{
  const {p,release}=await streetDrawer(t,1280,720,fail);
  try {
    if (fail) {
      release();
      await p.getByRole('button',{name:'Move the show'}).waitFor();
    }
    await p.touchscreen.tap(858,352);
    assert.equal(await p.evaluate(()=>location.search),'?view=popengine');
    await p.touchscreen.tap(854,329);
    await p.getByRole('dialog',{name:'Project books'}).waitFor();
    await p.keyboard.press('Escape');
    await p.touchscreen.tap(845,290); // brass rim, inside the book's projected button
    await p.waitForURL(/view=chart/,{waitUntil:'commit'});
  } finally {release();}
  await p.locator('body.immersive #pins [data-to=popengine]').waitFor();
});
test('tapping the planet itself survives the trailing click with motion off',async t=>{
  const p=await chart(t,true);
  const planet=await p.locator('[data-to=popengine]').boundingBox();
  const point=[planet.x+planet.width/2,planet.y-24];
  assert.equal(await p.evaluate(xy=>document.elementFromPoint(...xy).id,point),'world-view');
  await p.touchscreen.tap(...point);
  await p.waitForSelector('.nv-perch [data-book]');await live(p);
  assert.equal(new URL(p.url()).search,'?view=popengine');
});
test('the illustrated ruins and both comparison crops have no fire or orange reflections',async t=>{
  const p=await chart(t);
  await p.route('**/scenes/wellspring.js',r=>r.abort());
  for (const [history,height] of [['#ruins',768],['',768],['',960]]) {
    await p.setViewportSize({width:1344,height});
    await p.goto(base+'betwixt.html?controls=classic'+history);
    await p.waitForSelector('body[data-renderer=illustration] #art');
    // Exclude the market and red jug. The brass tip of the ruined banner
    // scales with the square, so compare its area at the same reference height.
    const hot=await p.locator('#art').evaluate(c=>{
      const pixels=c.getContext('2d').getImageData(850,0,c.width-850,c.height).data;
      let count=0;
      for(let i=0;i<pixels.length;i+=4) if(pixels[i]>215 && pixels[i]-pixels[i+2]>95) count++;
      return count*(768/c.height)**2;
    });
    assert.ok(hot<10,`${history || 'comparison'} at ${height}: ${hot} warm pixels at 768px`);
  }
});
test('the retry action clears the comparison controls on narrow screens',async t=>{
  const p=await chart(t,true,true);
  await p.route('**/scenes/wellspring.js',r=>r.abort());
  await p.tap('[data-to=betwixt]');
  await p.waitForSelector('body.between #retry-3d');
  await p.evaluate(()=>document.fonts.ready);
  const retry=await p.locator('#retry-3d').boundingBox();
  assert.ok(retry.y>=(await p.locator('header').boundingBox()).height);
  assert.ok(retry.y+retry.height<(await p.locator('#pull').boundingBox()).y);
});
test('the telescope downloads the chart during the flight, not before selection or after landing',async t=>{
  const p=await page(t,false);
  const requests=[];
  p.on('request',r=>{
    if (/\/(atlas|space)\.js$/.test(r.url())) requests.push(new URL(p.url()).search);
  });
  await p.goto(base);
  await p.waitForSelector('body.immersive #world-view');
  assert.deepEqual(requests,[]);
  await p.click('#motion');
  await p.click('[data-to=explore]');
  await p.waitForSelector('body.immersive [data-to=planet]');
  assert.deepEqual(requests,['','']);
  await p.getByRole('button',{name:/Japanese practice/}).press('Enter');
  await live(p);
});
test('cancelling an empty telescope prefetch leaves the next chart visit live',async t=>{
  const p=await page(t,false);
  await p.goto(base);
  await p.waitForSelector('body.immersive #world-view');
  let requests=0;
  await p.route('**/scenes/space.js*',r=>++requests===1 ? r.fulfill({contentType:'text/javascript',body:''}) : r.continue());
  await p.click('#motion');
  const loaded=p.waitForEvent('requestfinished',r=>r.url().endsWith('/scenes/space.js'));
  await p.click('[data-to=explore]');
  await loaded;
  await p.keyboard.press('Escape');
  await p.waitForSelector('body.immersive #pins:not([inert]) [data-to=explore]');
  assert.equal(requests,1);
  await p.locator('[data-to=explore]').press('Enter');
  await p.waitForSelector('body.immersive [data-to=planet], #retry-3d:visible');
  assert.equal(requests,2);
  await p.locator('body.immersive [data-to=soilsense]').press('Enter');
  await live(p);
});
for (const [view,scene] of [['attic','study'],['chart','space']]) {
  test(`Retry 3D replaces an empty ${scene} script in place`,async t=>{
    const p=await page(t,false);
    let requests=0;
    await p.route(`**/scenes/${scene}.js*`,r=>++requests===1 ? r.fulfill({contentType:'text/javascript',body:''}) : r.continue());
    await p.goto(base+'?view='+view);
    await p.waitForSelector('#retry-3d');
    const original=await p.locator('body').elementHandle();
    await p.click('#retry-3d');
    await p.waitForSelector('body.immersive #world-view, #retry-3d:visible');
    assert.equal(requests,2);
    assert.ok(await original.evaluate(b=>b.matches('.immersive') && b.isConnected));
  });
}
test('a flight starts the destination download before the chart disappears and is still cancellable',async t=>{
  const p=await chart(t);
  await p.click('#motion');
  const requested=Promise.all([p.waitForRequest('**/scenes/borough.js'),p.waitForRequest('**/visits/props.js')]);
  await p.click('[data-to=popengine]');await requested;
  assert.equal(new URL(p.url()).search,'?view=chart');
  await p.keyboard.press('Escape');
  await p.waitForFunction(()=>!document.querySelector('#pins').inert);
  assert.equal(new URL(p.url()).search,'?view=chart');
  await p.click('[data-to=popengine]');await live(p);
  await p.locator('.nv-modeled [data-book]').waitFor();
});
test('losing a live graphics context allows a fresh 3D visit in place',async t=>{
  const p=await chart(t);
  await p.click('[data-to=popengine]');await live(p);
  if (!await loseContext(p)) return t.skip('WEBGL_lose_context extension unavailable');
  await p.click('#retry-3d');await live(p);
  assert.equal(await p.locator('.passage').count(),1);
  await p.keyboard.press('w');assert.equal(await p.locator('.bearing span').innerText(),'Street stage');
});
test('the street, arcade and Twin Peaks render on WebGL 1 without shader errors',async t=>{
  const p=await chart(t);
  await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:get.call(this,k,...args);};
  });
  await p.goto(base+'?view=renshuu&controls=classic');await live(p);
  await p.click('#walk');await live(p);
  await p.click('#back');await p.waitForSelector('body.immersive [data-to=betwixt]');
  await p.click('[data-to=betwixt]');
  await p.waitForSelector('body.between #pull');
  assert.equal(await p.locator('body').getAttribute('data-renderer'),'webgl');
  await p.click('#toMarket');await p.waitForSelector('body:not(.between)[data-view=market] #depth');
});
test('Twin Peaks lets a visitor retry the current history after a graphics failure',async t=>{
  const p=await chart(t);
  await p.route('**/scenes/wellspring.js',r=>r.abort(),{times:1});
  await p.goto(base+'betwixt.html#ruins');
  await p.waitForSelector('body[data-renderer=illustration]');
  await p.getByRole('button',{name:/Retry 3D/i}).click();
  await p.waitForSelector('body[data-view=ruins][data-renderer=webgl] #depth');
});
