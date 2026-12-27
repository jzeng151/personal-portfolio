// Check real backing stores and route behavior, not timing thresholds on the CI host.
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8908/explore/';
let browser;
before(async()=>{browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});});
after(()=>browser?.close());
async function phone(t, motion='reduce') {
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,
    isMobile:true,hasTouch:true,reducedMotion:motion});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  t.after(async()=>{await page.close();assert.deepEqual(errors,[]);});
  page.setDefaultTimeout(8000);
  return page;
}
const live='body.immersive:has(.passage) #world-view';
async function watchIllustrated(p) {
  const requests=[];
  await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    window.attempts=0;
    HTMLCanvasElement.prototype.getContext=function(kind){
      if (kind.includes('webgl')) attempts++;
      return get.apply(this,arguments);
    };
  });
  p.on('request',r=>{
    const path=new URL(r.url()).pathname;
    if (/\/(three\.min|observatory|study|space|wellspring|moss|roam)\.js$/.test(path) && !path.includes('/assets/')) requests.push(path);
  });
  return async function illustrated(){
    assert.equal(new URL(p.url()).searchParams.get('quality'),'illustrated');
    assert.equal(await p.evaluate(()=>window.attempts),0);
    assert.deepEqual(requests,[]);
    assert.equal(await p.locator('#retry-3d').isVisible(),false);
  };
}
const illustratedTrip='an illustrated link skips WebGL through both viewers and the trip back';
for (const quality of ['current','missing on Betwixt','empty on chart','old'])
test(quality==='current'?illustratedTrip:`${illustratedTrip} (quality.js: ${quality})`,async t=>{
  const p=await phone(t),illustrated=await watchIllustrated(p);
  let changed=0;
  if (quality!=='current') await p.route('**/worlds/quality.js',async r=>{
    const betwixt=new URL(r.request().frame().url()).pathname.endsWith('/betwixt.html');
    if (quality==='missing on Betwixt' && !betwixt || quality==='empty on chart' && betwixt) return r.continue();
    changed++;
    if (quality==='missing on Betwixt') return r.abort();
    if (quality==='empty on chart') return r.fulfill({contentType:'text/javascript',body:''});
    const response=await r.fetch();
    // Previous helpers supported live tiers, not the illustrated flag or its handoff.
    return r.fulfill({response,body:await response.text()+'\ndelete NightQuality.illustrated; NightQuality.carry=()=>{};'});
  });
  await p.goto(base+'?quality=illustrated'+(quality==='current'?'':'&view=chart'));
  await illustrated();
  await p.locator('#art[src]').evaluate(i=>i.decode());
  if (quality==='current') await p.tap('[data-to=explore]');
  await p.tap('[data-to=betwixt]');
  await p.waitForSelector('body[data-renderer=illustration] #art');
  await illustrated();
  await p.getByRole('button',{name:'Return to star chart'}).tap();
  await p.waitForSelector('[data-to=planet]');
  await p.tap('[data-to=planet]');
  await p.waitForSelector('.planet-easel');
  await p.tap('.nv-perch [data-book]');
  await p.getByRole('heading',{name:'Doodle-Do',exact:true}).waitFor();
  await illustrated();
  if (quality!=='current') assert.ok(changed>0,'exercise the broken quality script');
});
for (const exit of ['book Escape','native link','direct Escape','book Escape without link']) {
  test(`an illustrated visit can leave Wellspring before its scripts run: ${exit}`,async t=>{
    const p=await phone(t),illustrated=await watchIllustrated(p);
    await p.goto(base+'?quality=illustrated');
    const book=exit.startsWith('book');
    const script=book?'**/scenes/twin-peaks.js':exit==='native link'?'**/keepsakes/landing.js':'**/worlds/quality.js';
    const gate=Promise.withResolvers();
    await p.route(script,async r=>{await gate.promise;return r.continue();},{times:1});
    const pending=p.waitForRequest(script);
    try {
      if (!book) await p.goto(base+'betwixt.html?quality=illustrated',{waitUntil:'commit'});
      else {
        await p.tap('[data-to=library]');
        await p.tap('.nv-cover[data-volume=betwixt]');
        await p.locator('.nv-portal img').evaluate(i=>i.decode());
        await p.tap('.nv-portal');
      }
      await pending;
      await p.locator('#telescope').waitFor();
      await illustrated();
      if (exit==='native link') await p.tap('#telescope');
      else {
        if (book) await p.locator('body > img.nv-landing').waitFor();
        if (exit==='book Escape without link') await p.locator('#telescope').evaluate(a=>a.remove());
        await p.keyboard.press('Escape');
      }
      await p.waitForURL(/view=chart/,{waitUntil:'commit'});
      await p.locator('[data-to=planet]').waitFor();
      await illustrated();
    } finally {gate.resolve();}
  });
}
test('a live attic starts fetching the engine before unrelated deferred scripts finish',async t=>{
  const p=await phone(t),gate=Promise.withResolvers();
  await p.route('**/keepsakes/journal.js',async route=>{await gate.promise;await route.continue();});
  const engine=p.waitForRequest('**/vendor/three.min.js',{timeout:4000});
  try {
    await p.goto(base,{waitUntil:'commit'});
    await engine;
  } finally {gate.resolve();}
  await p.waitForSelector('body.immersive #world-view');
  const loads=await p.evaluate(()=>performance.getEntriesByType('resource').filter(r=>r.name.endsWith('/vendor/three.min.js')).length);
  assert.equal(loads,1,'use the same download for the live viewer');
});
test('an unsupported attic opens the chart without downloading any 3D code',async t=>{
  const p=await phone(t),requests=[];
  await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type){return type.includes('webgl')?null:get.apply(this,arguments);};
  });
  p.on('request',r=>{if (/\/(vendor|scenes)\/|\/observatory\.js|\/assets\/night\/(study|atlas)\.js/.test(r.url())) requests.push(r.url());});
  await p.goto(base);
  await p.waitForSelector('body[data-graphics-error=webgl-unavailable] #art');
  await p.tap('[data-to=explore]');
  await p.waitForSelector('[data-to=planet]');
  await p.locator('#art').evaluate(i=>i.decode());
  assert.deepEqual(requests,[]);
});
test('the attic and chart stay live with a cached viewer and atlas',async t=>{
  const p=await phone(t),warnings=[],changed=[];
  p.on('console',m=>{if (m.type()==='warning' && /texture/i.test(m.text())) warnings.push(m.text());});
  for (const [path,change] of [
    ['observatory.js',`(open=>{NightVisits.openObservatory=options=>{
      const viewer=open(options);delete viewer.prepareHome;return viewer;
    };})(NightVisits.openObservatory);`],
    ['assets/night/atlas.js','delete NightVisits.artwork.atlas.spiral;']
  ]) await p.route('**/worlds/'+path,async r=>{
    const response=await r.fetch();
    changed.push(path);
    return r.fulfill({response,body:await response.text()+'\n;'+change});
  });
  await p.goto(base);
  await p.waitForSelector('body.immersive #world-view, #retry-3d:visible');
  assert.equal(await p.locator('body.immersive #world-view').isVisible(),true,'live attic');
  await p.tap('[data-to=explore]');
  await p.waitForSelector('body.immersive [data-to=planet]');
  assert.deepEqual(changed,['observatory.js','assets/night/atlas.js']);
  assert.deepEqual(warnings,[]);
});
test('the live attic and chart each transfer less than half their original artwork budget',async t=>{
  const p=await phone(t);
  for(const [view,limit] of [['attic',480000],['chart',550000]]) {
    await p.goto(base+'?view='+view);
    await p.waitForSelector('body.immersive #world-view');
    const bytes=await p.evaluate(()=>performance.getEntriesByType('resource')
      .filter(r=>r.name.includes('/assets/night/') && !r.name.endsWith('.woff2'))
      .reduce((n,r)=>n+r.decodedBodySize,0));
    assert.ok(bytes>0 && bytes<limit,`${view}: ${bytes} bytes`);
    assert.equal(await p.locator('#pins button').count(),5);
  }
});
for (const [view,limit] of [['soilsense',1155000],['popengine',350000]]) {
  test(`${view} loads less than half the original texture bundle without fetching the fallback`,async t=>{
    const p=await phone(t);
    await p.goto(base+`?view=${view}&quality=high`);
    await p.waitForSelector(live);
    const art=await p.evaluate(()=>performance.getEntriesByType('resource')
      .filter(r=>/\/assets\/night\/[^/]+\.js$/.test(r.name))
      .map(r=>[r.name.split('/').pop(),r.decodedBodySize]));
    assert.equal(art.length,1,JSON.stringify(art));
    assert.ok(art[0][1]>0 && art[0][1]<limit,JSON.stringify(art));
    if (view==='popengine') {
      assert.notEqual(art[0][0],'office.js');
      await p.locator('#world-view').evaluate(c=>(c.getContext('webgl2')||c.getContext('webgl')).getExtension('WEBGL_lose_context').loseContext());
      await p.locator('body[data-graphics-error] #art[src]').evaluate(img=>img.decode());
      assert.ok(await p.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.endsWith('/night/office.js'))));
    }
  });
}
test('the opening notice does not compete with the attic for the project heading font',async t=>{
  const p=await phone(t),fonts=[];
  p.on('request',r=>{if (r.url().endsWith('/newsreader.woff2')) fonts.push(r.url());});
  await p.goto(base);
  await p.waitForSelector('body.immersive #world-view');
  assert.deepEqual(fonts,[]);
});
test('leaving during attic construction cancels the remaining GPU work',async t=>{
  const p=await phone(t);
  await p.addInitScript(()=>{
    window.linkedBeforeExit=0;
    const gl=WebGL2RenderingContext.prototype,link=gl.linkProgram;
    gl.linkProgram=function(){
      if (document.body.classList.contains('attic-home')) ++linkedBeforeExit;
      return link.apply(this,arguments);
    };
    // Navigate on the first task after the furniture is built, not after a draw.
    const ready=()=>{
      const furnish=NVLoft.furnish;
      NVLoft.furnish=function(){
        NVLoft.furnish=furnish;
        setTimeout(()=>document.querySelector('[data-to=explore]').click(),0);
        return furnish.apply(this,arguments);
      };
    };
    document.addEventListener('DOMContentLoaded',ready,{once:true});
  });
  await p.goto(base);
  await p.waitForSelector('body.immersive [data-to=planet]');
  assert.equal(await p.evaluate(()=>linkedBeforeExit),0);
  await p.tap('#leave-telescope');
  await p.waitForSelector('body.immersive.attic-home #world-view');
  assert.ok(await p.evaluate(()=>linkedBeforeExit>0));
});
test('the first attic frame draws without linking extra programs for shadows or signs',async t=>{
  const p=await phone(t);
  await p.addInitScript(()=>{
    window.links={before:0,during:0};
    const gl=WebGL2RenderingContext.prototype,link=gl.linkProgram;
    gl.linkProgram=function(){
      if (this.canvas.id==='world-view') ++links[this.canvas.isConnected?'during':'before'];
      return link.apply(this,arguments);
    };
  });
  await p.goto(base);
  await p.waitForSelector('body.immersive #world-view');
  const result=await p.evaluate(()=>links);
  assert.ok(result.before>0 && result.during===0,JSON.stringify(result));
});
test('the attic batches shader work and yields to the browser before the first draw',async t=>{
  const p=await phone(t);
  await p.addInitScript(()=>{
    window.startup={linked:0,yielded:false};
    const gl=WebGL2RenderingContext.prototype,link=gl.linkProgram,draw=gl.drawElementsInstanced;
    gl.linkProgram=function(){
      if(++startup.linked===1) setTimeout(()=>{startup.yielded=true;},0);
      return link.apply(this,arguments);
    };
    gl.drawElementsInstanced=function(){
      startup.first??={linked:startup.linked,yielded:startup.yielded};
      return draw.apply(this,arguments);
    };
  });
  await p.goto(base);
  await p.waitForSelector('body.immersive #world-view');
  const first=await p.evaluate(()=>startup.first);
  assert.ok(first.linked>=5 && first.yielded,JSON.stringify(first));
});
for (const view of ['soilsense','popengine','renshuu','doodle-do','betwixt']) {
  test(`${view} queues its shaders together and yields before drawing the world`,async t=>{
    const p=await phone(t);
    await p.addInitScript(()=>{
      const work=window.worldWork={links:0,yielded:false};
      for (const proto of [WebGLRenderingContext.prototype,WebGL2RenderingContext.prototype]) {
        const link=proto.linkProgram,check=proto.getProgramInfoLog;
        proto.linkProgram=function(...args){
          if (++work.links===1) setTimeout(()=>{work.yielded=true;},0);
          return link.apply(this,args);
        };
        proto.getProgramInfoLog=function(...args){
          work.firstCheck??={links:work.links,yielded:work.yielded};
          return check.apply(this,args);
        };
      }
    });
    await p.goto(base+'?view='+view,{waitUntil:'commit'});
    await p.waitForSelector(view==='betwixt'?'body[data-renderer=webgl] #depth':live);
    const work=await p.evaluate(()=>worldWork);
    assert.ok(work.firstCheck.links>=5 && work.firstCheck.yielded,JSON.stringify(work));
    // The two histories share a lighting rig. The wet street's painted
    // surfaces use identical colors in the main and reflected passes.
    if (view==='betwixt') assert.ok(work.links<70,JSON.stringify(work));
    if (view==='renshuu') assert.ok(work.links<40,JSON.stringify(work));
    await p.getByRole('button',{name:'Next viewpoint',exact:true}).tap();
    await p.getByRole('button',{name:'Previous viewpoint',exact:true,disabled:false}).waitFor();
  });
}

test('abandoning a world during shader preparation leaves one working chart and no late path',async t=>{
  const p=await phone(t);
  await p.goto(base+'?view=chart');
  await p.waitForSelector('body.immersive #world-view');
  await p.evaluate(()=>{
    const proto=WebGL2RenderingContext.prototype,link=proto.linkProgram;
    proto.linkProgram=function(...args){
      proto.linkProgram=link;
      setTimeout(()=>{
        window.earlyPath=!!document.querySelector('.passage');
        document.querySelector('.nv-perch [data-chart]').click();
      },0);
      return link.apply(this,args);
    };
  });
  await p.tap('[data-to=popengine]');
  await p.waitForSelector('body.immersive #pins [data-to=planet]');
  assert.equal(await p.evaluate(()=>window.earlyPath),false);
  await p.tap('[data-to=planet]');await p.waitForSelector(live);
  assert.equal(await p.locator('.bearing span').innerText(),'Wisteria pond');
  assert.equal(await p.locator('.passage').count(),1);
});
test('attic textures reach the GPU in stages before the first visible frame',async t=>{
  const p=await phone(t);
  await p.addInitScript(()=>{
    const gl=WebGL2RenderingContext.prototype,upload=gl.texSubImage2D;
    const work=window.uploadWork={count:0,interrupted:false};
    gl.texSubImage2D=function(){
      if (this.canvas.id==='world-view' && !this.canvas.isConnected) {
        if (++work.count===1) setTimeout(()=>{work.interrupted=!this.canvas.isConnected;},0);
      }
      return upload.apply(this,arguments);
    };
  });
  await p.goto(base);
  await p.waitForSelector('body.immersive #world-view');
  const work=await p.evaluate(()=>uploadWork);
  assert.ok(work.count>=10 && work.interrupted,JSON.stringify(work));
  await p.getByRole('button',{name:'Projects',exact:true}).tap();
  await p.waitForSelector('body.immersive [data-to=planet]');
});
test('the attic starts decoding its panorama while the engine is pending, without waiting for decode',async t=>{
  const p=await phone(t),gate=Promise.withResolvers();
  await p.addInitScript(()=>{
    HTMLImageElement.prototype.decode=function(){
      if (this.naturalWidth>=1400) window.decoding=true;
      return new Promise(()=>{});
    };
  });
  await p.route('**/vendor/three.min.js',async r=>{await gate.promise;await r.continue();});
  try {
    await p.goto(base,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.decoding);
    assert.equal(await p.locator('#world-view').count(),0);
  } finally {gate.resolve();}
  await p.waitForSelector('body.immersive #world-view');
});
test('the attic shares shader variants across surfaces and reuses painted textures on return',async t=>{
  const p=await phone(t);
  await p.addInitScript(()=>{
    window.programs=window.strokes=0;
    const gl=WebGL2RenderingContext.prototype,link=gl.linkProgram;
    gl.linkProgram=function(){++programs;return link.apply(this,arguments);};
    const ctx=CanvasRenderingContext2D.prototype,fill=ctx.fillRect;
    ctx.fillRect=function(){if (this.canvas.width===224 && this.canvas.height===224) ++strokes;return fill.apply(this,arguments);};
  });
  await p.goto(base);
  await p.waitForSelector('body.immersive #world-view');
  const first=await p.evaluate(()=>({programs,strokes}));
  assert.ok(first.programs>0 && first.programs<=15,JSON.stringify(first));
  assert.ok(first.strokes>0);
  await p.tap('[data-to=explore]');
  await p.waitForSelector('body.immersive [data-to=planet]');
  await p.tap('#leave-telescope');
  await p.waitForSelector('body.immersive.attic-home #world-view');
  assert.equal(await p.evaluate(()=>strokes),first.strokes,'repainted the same plaster');
});
test('low graphics limits both the framebuffer and painted skyline, with the same walk',async t=>{
  const p=await phone(t);
  await p.addInitScript(()=>{
    window.largest=0;
    const proto=WebGL2RenderingContext.prototype,allocate=proto.texStorage2D;
    proto.texStorage2D=function(target,mips,format,width,height){
      window.largest=Math.max(window.largest,width,height);
      return allocate.apply(this,arguments);
    };
  });
  await p.goto(base+'?view=popengine&quality=low');
  const canvas=await p.waitForSelector(live);
  const size=await canvas.evaluate(c=>[c.width,c.height,window.largest]);
  assert.ok(size[0]<=390 && size[1]<=844 && size[2]>0 && size[2]<=2048,JSON.stringify(size));
  await p.keyboard.press('w');
  assert.equal(await p.locator('.bearing span').innerText(),'Street stage');
});
test('a rejected multisample buffer retries lighter 3D in both viewers before illustration',async t=>{
  const p=await phone(t);
  await p.addInitScript(()=>{
    Object.defineProperty(navigator,'deviceMemory',{value:8});
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(k,options){
      if(k.startsWith('webgl') && options?.antialias) return null;
      return get.apply(this,arguments);
    };
  });
  for(const [url,selector] of [['?view=planet',live],['betwixt.html#market','body[data-renderer=webgl] #depth']]) {
    await p.goto(base+url);
    await p.waitForSelector(selector+', #retry-3d:visible');
    assert.equal(await p.locator(selector).count(),1,url);
    assert.equal(await p.locator('body').getAttribute('data-quality'),'low');
  }
});
test('a restricted webview can still use the default graphics adapter in both viewers',async t=>{
  const p=await phone(t);
  await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(k,options){
      if(k.startsWith('webgl') && options?.powerPreference==='low-power') throw new Error('adapter unavailable');
      return get.apply(this,arguments);
    };
  });
  for(const [url,selector] of [['?view=chart','body.immersive #world-view'],['betwixt.html#ruins','body[data-renderer=webgl] #depth']]) {
    await p.goto(base+url);
    await p.waitForSelector(selector+', #retry-3d:visible');
    assert.equal(await p.locator(selector).count(),1,url);
    assert.equal(await p.locator('body').getAttribute('data-quality'),'low');
  }
});
test('sustained slow animation lowers resolution without restarting either walk',async t=>{
  const p=await phone(t);
  await p.addInitScript(()=>{
    Object.defineProperty(navigator,'deviceMemory',{value:8});
    // Simulate the same initially capable GPU on hardware and software test runners.
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(k,options){
      return get.call(this,k,options?.failIfMajorPerformanceCaveat ? {...options,failIfMajorPerformanceCaveat:false} : options);
    };
    const raf=requestAnimationFrame;
    window.requestAnimationFrame=cb=>raf(time=>cb(time*6));
  });
  for(const [url,selector] of [['?view=soilsense',live],['betwixt.html#market','body[data-view=market] #depth']]) {
    await p.goto(base+url);
    const canvas=await p.waitForSelector(selector);
    await p.keyboard.press('w');
    const stop=await p.locator('.bearing span').innerText();
    const width=await canvas.evaluate(c=>c.width);
    assert.ok(width>390);
    await p.click('#motion');
    await p.waitForFunction(c=>c.width<390,canvas,{timeout:4500});
    assert.equal(await canvas.evaluate(c=>c.isConnected),true);
    assert.equal(await p.locator('.bearing span').innerText(),stop);
    assert.equal(await p.locator('body').getAttribute('data-quality'),'low');
  }
});
test('3D skips fallback-only art, then loads it on a real context loss',async t=>{
  const p=await phone(t),posters=[];
  p.on('request',r=>{
    const path=new URL(r.url()).pathname;
    if(/assets\/night\/(seaside|garden|orbit|arcade|wellspring)\.js$/.test(path)) posters.push(path);
  });
  for (const view of ['planet','renshuu','renshuu&street=arcade','soilsense']) {
    await p.goto(base+'?view='+view);
    await p.waitForSelector(live);
    assert.deepEqual(posters,[]);
  }
  async function lose(selector) {
    const supported=await p.locator(selector).evaluate(c=>{
      const ext=(c.getContext('webgl2')||c.getContext('webgl')).getExtension('WEBGL_lose_context');
      ext?.loseContext();return !!ext;
    });
    if(supported) await p.waitForSelector('body[data-graphics-error="context-lost"] #retry-3d');
    return supported;
  }
  if(!await lose(live)) return t.skip('WEBGL_lose_context unavailable');
  await p.waitForFunction(()=>document.querySelector('#art').naturalWidth>0);
  assert.equal(posters.length,1);
  await p.tap('#retry-3d');await p.waitForSelector(live);
  assert.equal(await p.locator('body').getAttribute('data-graphics-error'),null);
  await p.goto(base+'betwixt.html?quality=low#ruins');
  await p.waitForSelector('body[data-renderer=webgl][data-view=ruins] #depth');
  assert.equal(posters.length,1);
  const pull=p.locator('#pull'),box=await pull.boundingBox();
  await p.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await p.mouse.down();await p.mouse.move(195,box.y+box.height/2,{steps:5});await p.mouse.up();
  const split=Number(await pull.getAttribute('aria-valuenow'));
  assert.ok(split>35 && split<65,`comparison at ${split}`);
  await lose('#depth');
  await p.waitForSelector('body[data-renderer=illustration] #art:visible');
  assert.equal(posters.length,2);
  assert.equal(Number(await pull.getAttribute('aria-valuenow')),split);
  await p.tap('#telescope');
  await p.waitForSelector('body[data-screen=home] [data-to=betwixt]');
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.to),'betwixt');
});
test('a missing quality script still permits illustrated navigation between viewers',async t=>{
  const p=await phone(t);
  await p.route('**/worlds/quality.js',r=>r.abort());
  await p.goto(base+'?view=betwixt&controls=classic');
  await p.waitForSelector('body[data-renderer=illustration] #telescope');
  await p.tap('#telescope');
  await p.waitForSelector('body[data-graphics-error=assets] #retry-3d');
  assert.equal(new URL(p.url()).searchParams.get('view'),'chart');
});
test('leaving the chart releases its textures even if the next world cannot load',async t=>{
  const p=await phone(t);
  await p.addInitScript(()=>{
    window.released=0;
    const proto=WebGL2RenderingContext.prototype,drop=proto.deleteTexture;
    proto.deleteTexture=function(texture){
      if (texture) window.released++;
      return drop.apply(this,arguments);
    };
  });
  await p.route('**/scenes/borough.js',r=>r.abort());
  await p.goto(base+'?view=chart');
  await p.waitForSelector('body.immersive #world-view');
  const start=await p.evaluate(()=>released);
  await p.tap('[data-to=popengine]');
  await p.waitForSelector('body[data-graphics-error=assets] #retry-3d');
  assert.ok(await p.evaluate(()=>released)>start);
  await p.tap('.nv-perch [data-chart]');
  await p.waitForSelector('body.immersive #world-view');
  await p.tap('[data-to=planet]');
  await p.waitForSelector(live);
});
test('a small memory hint scales reflections and reuses them at rest, but not after travel',async t=>{
  const p=await phone(t);
  await p.addInitScript(()=>{
    Object.defineProperty(navigator,'deviceMemory',{value:2});
    const proto=WebGL2RenderingContext.prototype,bind=proto.bindFramebuffer,clear=proto.clear;
    let offscreen=false;
    window.passes={mirror:0,main:0};
    proto.bindFramebuffer=function(target,buffer){
      if(target!==this.READ_FRAMEBUFFER) offscreen=!!buffer;
      return bind.apply(this,arguments);
    };
    proto.clear=function(){
      window.passes[offscreen?'mirror':'main']++;
      return clear.apply(this,arguments);
    };
  });
  for(const [url,selector] of [['?view=planet',live],['?view=renshuu',live],['betwixt.html#ruins','body[data-view=ruins] #depth']]){
    await p.goto(base+url);
    await p.waitForSelector(selector);
    await p.tap('#motion');
    const initial=await p.evaluate(()=>passes);
    await p.waitForFunction(n=>passes.main>=n+5,initial.main);
    const still=await p.evaluate(()=>passes);
    assert.ok(still.mirror>0 && still.mirror-initial.mirror<still.main-initial.main,JSON.stringify({url,initial,still}));
    await p.keyboard.press('w');
    await p.waitForFunction(n=>passes.mirror>n,still.mirror);
    assert.equal(await p.locator('body').getAttribute('data-quality'),'low');
  }
});
