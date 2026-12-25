// Run against the static site with Playwright. Set NIGHT_VISITS_SHOTS for captures.
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8137/explore/';
const shots=process.env.NIGHT_VISITS_SHOTS;
if(shots) require('node:fs').mkdirSync(shots,{recursive:true});
let browser;
before(async()=>{browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});});
after(async()=>{await browser?.close();});
test('configured media opens only on request; closing removes the embed and restores focus',async()=>{
  const p=await browser.newPage({reducedMotion:'reduce'});
  try {
    // Local fixture only. Production does not depend on a third-party test service.
    await p.route('**/projects.js',async route=>{const response=await route.fetch();await route.fulfill({response,body:await response.text()+`\nObject.assign(PROJECT_WORLDS.renshuu,{live:'https://fixture.invalid/tutor',demo:'https://fixture.invalid/clip.mp4'});`});});
    const requests=[];await p.route('https://fixture.invalid/**',r=>{requests.push(r.request().url());return r.abort();});
    await p.goto(base+'?view=renshuu&controls=classic');assert.deepEqual(requests,[]);
    await p.locator('[data-to=problem]').press('Enter');assert.deepEqual(requests,[]);
    for(const [id,tag,url] of [['live','iframe','https://fixture.invalid/tutor'],['demo','video','https://fixture.invalid/clip.mp4']]){
      await p.locator(`[data-to=${id}]`).press('Enter');
      assert.equal(await p.locator(`dialog[open] ${tag}`).getAttribute('src'),url);
      assert.equal(await p.locator('dialog a').getAttribute('href'),url);
      await p.locator('#close').click();assert.equal(await p.locator('dialog iframe,dialog video').count(),0);
      assert.equal(await p.evaluate(()=>document.activeElement.dataset.to),id);
    }
  } finally {await p.close();}
});
for(const [width,height,live] of [[1280,800,true],[390,844,true],[390,844,false]]){
  test(`new project journeys ${width}×${height}, WebGL ${live}`,async()=>{
    const p=await browser.newPage({viewport:{width,height},hasTouch:width<500,reducedMotion:'reduce'});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(15000);
    try{
      if(!live)await p.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...rest){return k.includes('webgl')?null:get.call(this,k,...rest);};});
      await p.goto(base+'?view=chart&controls=classic');
      const pin=id=>p.locator(`#pins [data-to="${id}"]`);
      async function ready(id){
        await p.waitForFunction(({id,live})=>document.body.dataset.screen===id && (live?document.getElementById('mode-label').textContent==='Live 3D':document.getElementById('art').naturalWidth>0),{id,live});
        const bad=await p.locator('#pins button,#visit-caption button').evaluateAll(ns=>ns.filter(n=>{const r=n.getBoundingClientRect();return !n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}).map(n=>n.dataset.to||n.id));assert.deepEqual(bad,[],`${id}: targets must be reachable`);
        if(shots && live){await p.screenshot({path:require('node:path').join(shots,`${id}-${width}.jpg`),quality:82});}
      }
      for(const id of ['popengine','betwixt','renshuu','soilsense','planet']){
        if(id==='betwixt') {
          await pin(id).press('Enter');
          await p.locator('body.between #pull').waitFor({timeout:4000});
          assert.equal(await p.locator('body').getAttribute('data-renderer'),live?'webgl':'illustration');
          await p.getByRole('button',{name:'Project details'}).click();
          await p.locator('#real').click();
          assert.equal(await p.locator('#screenTitle').innerText(),'Wiki');
          await p.keyboard.press('Escape');await p.keyboard.press('Escape');
          await p.locator('#toMarket').click();await p.locator('body[data-view=market]:not(.between)').waitFor();
          await p.locator('#pull').press('ArrowLeft');
          assert.equal(await p.locator('body.between').count(),1);
          await p.locator('#pull').press('Home');
          await p.locator('body[data-view=ruins]').waitFor();
          await p.locator('#feature').click();await p.locator('#mira').click();
          assert.equal(await p.locator('#mira').getAttribute('aria-pressed'),'true');
          await p.keyboard.press('Escape');
          await p.locator('#telescope').click();await ready('home');
          assert.equal(await p.evaluate(()=>document.activeElement.dataset.to),'betwixt');
          continue;
        }
        await pin(id).press('Enter');await ready(id);
        const select=action=>p.locator(`[data-to=${action}]`).press('Enter');
        await select('problem');await p.locator('#sheet-title').waitFor();
        assert.equal(await p.locator('[data-to=live]').count(),0);
        assert.equal(await p.locator('[data-to=editor]').count(),Number(id==='planet'));
        if(['popengine','soilsense','planet'].includes(id)){
          await select('demo');await p.waitForFunction(()=>document.querySelector('video')?.currentTime>0);
          await p.keyboard.press('Escape');assert.equal(await p.locator('video').count(),0);
        }else assert.equal(await p.locator('[data-to=demo]').count(),0);
        await select('engineering');await p.locator('#experiment button').last().click();
        assert.equal(await p.locator('#experiment button').last().getAttribute('aria-pressed'),'true');
        await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>document.activeElement.dataset.to),'problem');
        if(id==='popengine'){
          await select('remix');
          const venue=p.getByRole('button',{name:'Private venue',exact:true});await venue.click();
          assert.equal(await venue.getAttribute('aria-pressed'),'true');assert.match(await p.locator('#trial output').textContent(),/assembly approval/);
          await p.keyboard.press('Escape');await select('remix');assert.equal(await venue.getAttribute('aria-pressed'),'true');await p.keyboard.press('Escape');
        }
        if(id==='soilsense'){
          await select('remix');await select('survey');await ready('survey');
          await pin('problem').press('Enter');await p.locator('#sheet-title').waitFor();await p.keyboard.press('Escape');
          await pin('engineering').press('Enter');
          if(live){await p.locator('#layer-wipe').press('End');assert.equal(await p.locator('#layer-wipe').inputValue(),'100');}
          await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>document.activeElement.dataset.to),'engineering');
          await p.locator('#back').click();await ready('soilsense');
        }
        await p.locator('#back').click();await ready('home');
      }
      assert.deepEqual(errors,[]);
    }finally{await p.close();}
  });
}
