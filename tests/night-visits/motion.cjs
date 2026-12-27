// Start a static server at the repo root: python -m http.server 8893 --bind 127.0.0.1
// With Playwright installed: node --test tests/night-visits/motion.cjs
const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const {chromium} = require('playwright');
const url = process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8893/explore/';
let browser;
before(async () => {browser = await chromium.launch({executablePath:process.env.BROWSER_PATH, channel:process.env.BROWSER_CHANNEL, args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});});
after(async () => {await browser?.close();});
async function page(t, {unsupported=false, phone=false} = {}) {
  const ctx = await browser.newContext({viewport:phone ? {width:390,height:844} : {width:960,height:720},hasTouch:phone,isMobile:phone});
  t.after(() => ctx.close());
  const p = await ctx.newPage(); p.setDefaultTimeout(6000);
  const errors=[]; p.on('pageerror',e=>errors.push(e.message)); t.after(()=>assert.deepEqual(errors,[]));
  await p.addInitScript(({unsupported}) => {
    if (unsupported) {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type,...args) {return /webgl/.test(type) ? null : get.call(this,type,...args);};
    }
    window.samples = [];
    // Count completed parent renders (not JS animation callbacks, not the iframe).
    let bus; Object.defineProperty(window,'NightVisits',{get:()=>bus,set:ns=>{bus=new Proxy(ns,{set(obj,k,fn){
      obj[k] = /^build/.test(k) ? function(T,scene,opts){const place = fn.apply(this,arguments);
        const prior = scene.onAfterRender; scene.onAfterRender = function(renderer,scene,cam){samples.push({kind:opts.kind,z:cam.position.z,t:performance.now()});prior?.apply(this,arguments);}; return place;
      } : fn; return true;
    }});}});
  },{unsupported});
  return p;
}
const resourceManifest = p => p.evaluate(()=>location.protocol==='file:' ? [...document.scripts].map(s=>({file:s.src.split('/worlds/').pop()})) : [...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource').filter(e=>new URL(e.name).pathname.includes('/worlds/'))].map(e=>({file:e.name.split('/worlds/').pop(),bytes:e.encodedBodySize,transfer:e.transferSize})));
function coldTransfer(t,manifest) {
  t.diagnostic(`cold HTTP body ${manifest.reduce((n,e)=>n+e.bytes,0)} B, transfer ${manifest.reduce((n,e)=>n+e.transfer,0)} B: ${manifest.map(x=>x.file).join(', ')}`);
}
const live = p => p.waitForFunction(()=>document.body.classList.contains('immersive') && samples.length);
const free = p => p.waitForFunction(()=>!document.querySelector('#pins').inert);

test('animated comparison keeps the keyboard on its control, not the camera',async t=>{
  const p=await page(t);
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.goto(url+'betwixt.html#market');
  await p.locator('body[data-view=market]').waitFor();
  await p.locator('#pull').press('Enter');
  await p.locator('body[data-view=ruins]').waitFor();
  assert.equal(await p.evaluate(()=>document.activeElement.id),'pull');
  await p.keyboard.press('ArrowRight');
  assert.equal(await p.locator('#pull').getAttribute('aria-valuenow'),'5');
  await p.keyboard.press('Home');
  await p.locator('#change').press('Enter');
  await p.locator('body[data-view=market]').waitFor();
  assert.equal(await p.evaluate(()=>document.activeElement.id),'change');
  await p.locator('#pull').press('Enter');
  await p.locator('body.switching').waitFor();
  await p.locator('#motion').focus();
  await p.locator('body[data-view=ruins]').waitFor();
  assert.equal(await p.evaluate(()=>document.activeElement.id),'motion');
});
test('resuming in Twin Peaks clears a previously paused telescope link',async t=>{
  const p=await page(t);
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.goto(url+'betwixt.html?motion=off&controls=classic');
  const link=p.locator('#telescope');
  await p.locator('body.between #pull').waitFor();
  // Keep the document alive, just as when Back restores it from cache.
  await link.evaluate(a=>a.addEventListener('click',e=>e.preventDefault(),{once:true}));
  await link.click();
  assert.equal(await link.evaluate(a=>new URL(a.href).searchParams.get('motion')),'off');
  await p.getByRole('button',{name:'Resume motion'}).click();
  await link.click();
  await p.locator('[data-to=betwixt]').waitFor();
  assert.equal(new URL(p.url()).searchParams.has('motion'),false);
  assert.equal(await p.locator('#motion').getAttribute('aria-pressed'),'true');
});
test('unsupported cold load fetches no 3D scripts and remains selectable',async t=>{
  const p = await page(t,{unsupported:true}); await p.goto(url+'?view=chart'); await p.locator('[data-to=planet]').waitFor();
  const manifest=await resourceManifest(p); coldTransfer(t,manifest);
  assert.deepEqual(manifest.filter(({file})=>/vendor\/|scenes\/|observatory\.js/.test(file)),[]);
  await p.locator('[data-to=popengine]').press('Enter'); await p.click('.nv-perch [data-book]'); await p.locator('.nv-binding h2').waitFor();
});
test('cold chart loads only space; the garden poster is only needed for fallback, including file previews',async t=>{
  for(const href of [url,pathToFileURL(path.resolve(__dirname,'../../explore/index.html')).href]) {
    const p=await page(t); await p.goto(href+'?view=chart'); await live(p);
    const manifest=await resourceManifest(p); if(href===url) coldTransfer(t,manifest);
    assert.deepEqual(manifest.filter(x=>x.file.startsWith('scenes/')).map(x=>x.file),['scenes/space.js']);
    await p.click('[data-to=planet]'); await p.waitForFunction(()=>samples.at(-1)?.kind==='garden');
    const names=(await resourceManifest(p)).map(x=>x.file);
    assert(names.includes('scenes/lagoon.js'));
    assert(!names.includes('assets/night/garden.js'));
    assert(!names.includes('remix.js')); assert(!names.includes('scenes/study.js'));
    const flat=await page(t,{unsupported:true});
    await flat.goto(href+'?view=planet');
    await flat.waitForFunction(()=>document.querySelector('#art').naturalWidth>0);
    const files=(await resourceManifest(flat)).map(x=>x.file);
    assert(files.includes('assets/night/garden.js'));
    assert(!files.includes('scenes/lagoon.js'));
  }
});
for (const unsupported of [false,true]) test(`pointer notes are usable in the click event (${unsupported?'illustrated':'live'})`,async t=>{
  const p=await page(t,{unsupported}); await p.goto(url+'?controls=classic&view=popengine'); if (!unsupported) await live(p);
  await p.evaluate(()=>document.addEventListener('click',()=>{
    window.noteReady=document.activeElement.id==='sheet-title' && !!document.querySelector('#panel a[href]');
  },{once:true}));
  await p.click('[data-to=problem]'); assert.equal(await p.evaluate(()=>window.noteReady),true);
  await p.keyboard.press('Escape'); await free(p);
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.to),'problem');
});
for (const unsupported of [false,true]) test(`paper note leaves the scene in place and closes from the page (${unsupported?'illustrated':'live'})`,async t=>{
  const p=await page(t,{unsupported}); await p.goto(url+'?controls=classic&view=popengine'); if (!unsupported) await live(p);
  const pose=()=>p.evaluate(()=>[samples.at(-1)?.z,getComputedStyle(document.querySelector('#plate')).transform]);
  const before=await pose(); await p.click('[data-to=problem]'); await p.waitForTimeout(380);
  assert.deepEqual(await pose(),before);
  const x=p.locator('.sheet').getByRole('button',{name:'Close note'}); assert.equal(await x.innerText(),'×');
  await x.click(); await free(p); assert.equal(await p.evaluate(()=>document.activeElement.dataset.to),'problem');
});
test('a short planet flight blends into the destination instead of black and can still reverse',async t=>{
  const p=await page(t);await p.goto(url+'?view=chart');await live(p);
  const flight=await p.evaluate(async()=>{
    // Observe the real transition, not wall-clock speed on the test machine.
    const main=document.querySelector('#main');
    document.querySelector('[data-to=popengine]').dispatchEvent(new MouseEvent('click',{detail:1}));
    const style=getComputedStyle(main,'::after');
    const duration=parseFloat(style.transitionDuration)+parseFloat(style.transitionDelay);
    const image=style.backgroundImage;
    document.querySelector('#cancel-flight').click();
    return {image,duration};
  });
  assert.match(flight.image,/arrivals\/popengine\.webp/);
  assert.ok(flight.duration>0 && flight.duration<=.49,JSON.stringify(flight));
  await free(p);
  assert.equal(await p.locator('#main').evaluate(m=>getComputedStyle(m,'::after').backgroundImage),'none');
  assert.equal(new URL(p.url()).search,'?view=chart');
});
test('interrupted world flight retraces rendered camera poses, never arrives',async t=>{
  const p=await page(t);await p.goto(url+'?view=chart');await live(p);
  const trace=await p.evaluate(()=>new Promise(resolve=>{let arrived=false;const z=samples.at(-1).z;viewer.fly('planet',()=>{arrived=true;});setTimeout(()=>{const i=samples.length;viewer.dismiss(()=>resolve({z,arrived,eye:samples.slice(i).map(f=>f.z)}));},260);}));
  assert(!trace.arrived); assert(trace.eye.length>=2,'expected multiple reverse frames, got '+trace.eye.length);assert.notEqual(trace.eye[0],trace.z);assert(Math.abs(trace.eye.at(-1)-trace.z)<.00001);
});
test('Escape during a pointer flight retraces rather than snapping or navigating',async t=>{
  const p=await page(t);await p.goto(url+'?view=chart');await live(p);const home=await p.evaluate(()=>samples.at(-1).z);
  await p.click('[data-to=planet]');await p.waitForFunction(z=>Math.abs(samples.at(-1).z-z)>.3,home);
  await p.evaluate(()=>addEventListener('keydown',()=>{window.cancelFrame=samples.length;},{once:true,capture:true}));
  await p.keyboard.press('Escape');await free(p);const trace=await p.evaluate(()=>samples.slice(cancelFrame).map(f=>f.z));
  assert(trace.length>=2 && trace[0]!==home && Math.abs(trace.at(-1)-home)<.00001,JSON.stringify(trace));assert.equal(new URL(p.url()).search,'?view=chart');
});
for(const quality of ['auto','high']) test(`stalled attic backs off before parking and honors ${quality} graphics`,async t=>{
  const p=await page(t);
  await p.addInitScript(()=>{
    Object.defineProperty(navigator,'deviceMemory',{value:8});
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,options){
      return get.call(this,type,options?.failIfMajorPerformanceCaveat ? {...options,failIfMajorPerformanceCaveat:false} : options);
    };
    const raf=requestAnimationFrame;
    let last,clock=0;
    window.requestAnimationFrame=cb=>raf(t=>{
      if(!document.body?.classList.contains('immersive')) return cb(t);
      if(t!==last){clock=(clock || performance.now())+300;last=t;}
      cb(clock);
    });
  });
  await p.goto(url+(quality==='auto'?'':'?quality=high'));await live(p);
  const result=await p.evaluate(async()=>{
    for(let i=0;i<10;i++) await new Promise(requestAnimationFrame);
    return {quality:document.body.dataset.quality,draws:samples.length,width:document.querySelector('#world-view').width};
  });
  assert.equal(result.quality,quality==='auto'?'low':'high');
  assert.equal(result.width<960,quality==='auto');
  assert.ok(result.draws<=3,JSON.stringify(result));
  await p.keyboard.press('ArrowRight');
  await p.waitForFunction(n=>samples.length>n,result.draws);
  await p.getByRole('button',{name:'Projects',exact:true}).press('Enter');
  await p.waitForSelector('body.immersive [data-to=planet]');
});
test('settled attic spends fewer draws on dust than a camera turn, and pauses completely',async t=>{
  const p=await page(t);
  // Control the callback clock, not the machine's actual frame rate.
  await p.addInitScript(()=>{
    const raf=requestAnimationFrame;
    window.interval=1000/60;
    let time,last;
    window.requestAnimationFrame=cb=>raf(t=>{
      if(!document.body?.classList.contains('immersive')) return cb(t);
      if(last!==t){
        last=t;
        time=(time??performance.now())+interval;
      }
      cb(time);
    });
  });
  await p.goto(url);await live(p);
  await p.waitForFunction(()=>samples.length>=2);
  async function draws() {
    return p.evaluate(async()=>{
      const start=samples.length;
      for(let i=0;i<12;i++) await new Promise(requestAnimationFrame);
      return (samples.length-start)/12;
    });
  }
  const idle=await draws();
  assert.ok(idle>0 && idle<=.5,`idle draws per tick: ${idle}`);
  await p.evaluate(()=>{window.interval=300;});
  await draws();
  assert.equal(await draws(),0,'a struggling renderer should stop spending frames on dust');
  await p.evaluate(()=>{window.interval=1000/60;});
  await p.keyboard.press('ArrowRight');
  assert.ok(await draws()>.75,'turns still draw at display cadence');
  await p.click('#motion');
  const n=await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(samples.length))));
  await p.waitForTimeout(200);
  assert.equal(await p.evaluate(()=>samples.length),n);
});
test('settled workshop draws zero parent frames for one second and restores playback',async t=>{
  const p=await page(t);await p.goto(url+'?controls=classic&view=chart');await live(p);
  await p.click('[data-to=planet]'); await p.waitForFunction(()=>samples.at(-1)?.kind==='garden');
  await p.route('https://doodledo.xyz/**',route=>route.abort()); // Only parent rendering is under test.
  await p.click('[data-to=problem]');await p.click('[data-to=editor]'); await p.waitForSelector('dialog[open]');
  await p.waitForTimeout(180); const before=await p.evaluate(()=>samples.length); await p.waitForTimeout(1100); const diff=await p.evaluate(n=>samples.length-n,before);
  t.diagnostic(`covered garden: ${diff} parent renders / 1100 ms`);assert.equal(diff,0); await p.click('#close');await p.waitForFunction(n=>samples.length>n+2,before);await p.keyboard.press('Escape');
  await p.click('[data-to=remix]');await p.getByRole('slider',{name:'Frames per second'}).focus();await p.keyboard.press('End');await p.click('.remix-play');await p.click('#dismiss-sheet');await free(p);await p.click('#motion');
  await p.click('[data-to=problem]');await p.click('[data-to=editor]');await p.waitForSelector('dialog[open]');await p.click('#close');await p.keyboard.press('Escape');await free(p);await p.waitForTimeout(150);
  const paused=await p.evaluate(()=>samples.length);await p.waitForTimeout(1100);assert.equal(await p.evaluate(()=>samples.length),paused);
  await p.click('[data-to=remix]');assert.equal(await p.getByRole('slider',{name:'Frames per second'}).inputValue(),'24');assert.equal(await p.locator('.remix-play').innerText(),'Play');
});
test('real context loss preserves a focused control and restores previously live chart art',async t=>{
  const p=await page(t);await p.goto(url+'?controls=classic&view=chart');await live(p);await p.click('[data-to=planet]');await p.waitForFunction(()=>samples.at(-1)?.kind==='garden');
  await p.click('[data-to=remix]');await p.getByRole('slider',{name:'Frames per second'}).focus();await p.keyboard.press('End');
  await p.evaluate(()=>{const c=document.querySelector('#world-view');(c.getContext('webgl2') || c.getContext('webgl')).getExtension('WEBGL_lose_context').loseContext();});
  await p.waitForFunction(()=>!document.querySelector('#world-view')); assert.ok(await p.getByRole('slider').evaluate(n=>n===document.activeElement));assert.equal(await p.getByRole('slider',{name:'Frames per second'}).inputValue(),'24');
  await p.click('#dismiss-sheet');await free(p);await p.click('#back');
  await p.waitForFunction(()=>document.querySelector('#art').naturalWidth>0 && document.querySelector('#art').src.includes('planets'));
  assert.equal(await p.locator('#pins button').count(),5);
  await p.click('[data-to=popengine]');await p.waitForSelector('[data-to=remix]');
});
test('rotating a covered scene preserves the editor document and does not redraw the parent',async t=>{
  const p=await page(t);await p.goto(url+'?controls=classic&view=doodle-do');await live(p);await p.route('https://doodledo.xyz/**',route=>route.abort());await p.click('[data-to=problem]');await p.click('[data-to=editor]');await p.waitForSelector('dialog[open]');
  await p.evaluate(()=>window.openEditor=document.querySelector('dialog iframe'));const frames=await p.evaluate(()=>samples.length);
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(550);
  assert(await p.evaluate(()=>openEditor===document.querySelector('dialog[open] iframe')));assert.equal(await p.evaluate(()=>samples.length),frames);
  await p.click('#close');assert.equal(await p.evaluate(()=>document.activeElement.dataset.to),'editor');await p.keyboard.press('Escape');await free(p);
});
test('early illustrated interaction survives delayed engine without replacement or focus loss', async t=>{
  const p=await page(t); let unblock, request; const held=new Promise(r=>{unblock=r;}); const started=new Promise(r=>{request=r;});
  await p.route('**/vendor/three.min.js',async route=>{request();await held;await route.continue();});
  await p.goto(url+'?controls=classic&view=popengine',{waitUntil:'domcontentloaded'}); await started; await p.click('[data-to=problem]'); await p.locator('#sheet-title').waitFor();
  await p.evaluate(()=>window.originalHeading=document.activeElement);unblock();await p.waitForLoadState('networkidle');await p.waitForTimeout(300);
  assert(await p.evaluate(()=>originalHeading===document.activeElement && originalHeading.isConnected && !document.body.classList.contains('immersive')));
});
test('Lighting owns its native left/right keys; atlas shortcuts do not swallow arrows',async t=>{
  const p=await page(t);await p.goto(url+'?view=attic');await live(p);await p.locator('#lighting summary').click();await p.locator('#mood').focus();
  async function checkArrow() {await p.evaluate(()=>window.addEventListener('keydown',e=>{window.arrowPrevented=e.defaultPrevented;},{once:true}));await p.keyboard.press('ArrowRight');assert.equal(await p.evaluate(()=>arrowPrevented),false);}
  await checkArrow(); assert.equal(await p.locator('#mood').inputValue(),'moon');await p.goto(url+'?view=chart');await live(p);await checkArrow();
});
test('a failed lazy garden builder leaves its intended route usable without a live canvas',async t=>{
  const p=await page(t);await p.route('**/scenes/lagoon.js',route=>route.abort());await p.goto(url+'?controls=classic&view=chart');await live(p);await p.click('[data-to=planet]');
  await p.waitForFunction(()=>!document.querySelector('#world-view'));assert.equal(new URL(p.url()).searchParams.get('view'),'doodle-do');
  await p.click('[data-to=remix]');await p.getByRole('slider',{name:'Frames per second'}).focus();await p.keyboard.press('End');assert.equal(await p.getByRole('slider',{name:'Frames per second'}).inputValue(),'24');
});
test('two-finger pinch zooms the page over both garden surfaces',async t=>{
  for(const unsupported of [true,false]) {
    const p=await page(t,{unsupported,phone:true});await p.goto(url+'?view=doodle-do');if(!unsupported)await live(p);
    const c=await p.context().newCDPSession(p),r=await p.locator('#main').boundingBox(), y=r.y+r.height*.2, x=r.width*.5;
    const touch=async(type,d)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{id:1,x:x-d,y},{id:2,x:x+d,y}]:[]});
    await touch('touchStart',35);for(let d=40;d<=95;d+=5)await touch('touchMove',d);await touch('touchEnd',0);
    assert(await p.evaluate(()=>visualViewport.scale>1.1),unsupported?'illustrated pinch':'live pinch');
  }
});
test('illustrated garden owns a blank horizontal touch drag, not pinch or buttons',async t=>{
  const p=await page(t,{unsupported:true,phone:true});await p.goto(url+'?view=chart'); await p.locator('[data-to=planet]').tap();await p.locator('.nv-perch [data-chart]').waitFor();
  const stage=p.locator('#stage'),r=await stage.boundingBox(),x=r.x+r.width*.25,y=r.y+r.height*.23;
  const plate=()=>p.locator('#plate').evaluate(n=>n.style.transform);const start=await plate();
  const c=await p.context().newCDPSession(p);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  for(let i=1;i<=6;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+i*16,y}]});
  await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); assert.notEqual(await plate(),start); assert.match(await stage.evaluate(n=>getComputedStyle(n).touchAction),/pinch-zoom/);
  await p.waitForTimeout(550); // Let the swipe settle before a separate touch activation.
  await p.locator('[data-turn="1"]').tap();await p.waitForFunction(value=>document.querySelector('#plate').style.transform===value,start);
});
