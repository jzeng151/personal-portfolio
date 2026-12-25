// Serve the repo, then: NIGHT_VISITS_URL=http://127.0.0.1:8892/explore/ node tests/night-visits/layout.cjs
// Requires Playwright + Chromium. Options: BROWSER_CHANNEL, SCREENSHOTS=<dir>, LAYOUT_MOTION=no-preference.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const base = process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8892/explore/';
const shots = process.env.SCREENSHOTS;
if (shots) fs.mkdirSync(shots,{recursive:true});
const parts = process.argv.slice(2);
const run = id => !parts.length || parts.includes(id);
// Route focus and ResizeObserver callbacks can schedule another render on the next frame.
async function settled(p) { await p.evaluate(async()=>{await document.fonts.ready; for(let i=0;i<4;i++) await new Promise(requestAnimationFrame);}); }
async function shot(p,name) { await settled(p); if(shots) {await p.waitForTimeout(350);await p.screenshot({path:path.join(shots,name+'.png')});} }
async function ready(p,mode) {
  await p.waitForFunction(live => document.body.classList.contains('immersive') === live && /live 3d|illustrated/i.test(document.querySelector('#mode-label').textContent), mode==='live');
}
async function attic(p,mode,width) {
  await p.goto(base+'?view=attic'); await ready(p,mode);
  const ids = ['explore','personal','resume','contact'];
  const outcomes = {explore:'[data-to="planet"]',personal:'.sheet a[href^="mailto:"]',resume:'.sheet a[download]',contact:'#copy-email'};
  await shot(p,`${mode}-${width}-attic`);
  for (const id of ids) for (const spot of ['center','left','right','top','bottom']) {
    await settled(p);
    const point = await p.locator(`[data-to="${id}"]`).evaluate((node,spot)=>{
      const r=node.getBoundingClientRect();
      const x=spot==='left'?r.left+1:spot==='right'?r.right-1:r.left+r.width/2;
      const y=spot==='top'?r.top+1:spot==='bottom'?r.bottom-1:r.top+r.height/2;
      return {x,y,hit:document.elementFromPoint(x,y)?.closest('.pin')?.dataset.to,w:r.width,h:r.height};
    },spot);
    const msg=`${mode} ${width} ${id} ${spot} ${JSON.stringify(point)}`;
    assert.equal(point.hit,id,msg); assert.ok(point.w>=43.99 && point.h>=43.99,msg);
    await p.touchscreen.tap(point.x,point.y);
    try {await p.locator(outcomes[id]).first().waitFor({timeout:3000});}
    catch(error) {throw new Error(`${msg}; opened ${await p.locator('#main').getAttribute('data-inspection')}: ${await p.locator('#panel').innerText()}; url ${p.url()}`);}
    if(id==='explore') await p.locator('#leave-telescope').tap(); else await p.locator('#dismiss-sheet').tap();
    await p.waitForFunction(()=>document.body.classList.contains('attic-home') && !document.querySelector('main').classList.contains('inspecting'));
  }
}
async function garden(p,mode,width) {
  await p.goto(base+'?view=chart&controls=classic'); await ready(p,mode);
  await p.locator('[data-to="planet"]').tap(); await p.locator('[data-to="remix"]').waitFor();
  await ready(p,mode);
  if(mode==='illustrated') await p.waitForFunction(()=>document.querySelector('#art').naturalWidth>0);
  await shot(p,`${mode}-${width}-garden`);
  for(const node of await p.locator('#turn button,.passage button,#visit-caption button,#motion,#back,#quiet').all()) {
    const hit=await node.evaluate(e=>{const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      return {name:e.innerText,w:r.width,h:r.height,points:[[x,y],[r.left+1,y],[r.right-1,y],[x,r.top+1],[x,r.bottom-1]].map(([a,b])=>e.contains(document.elementFromPoint(a,b)))};});
    assert.ok(hit.w>=44 && hit.h>=44 && hit.points.every(Boolean),JSON.stringify(hit));
  }
  // Tap the actual lit doorway in the phone composition, not the text launcher.
  const {height}=p.viewportSize();
  await p.touchscreen.tap(width*.56,height*.46);
  const play=p.locator('.remix-play'), fps=p.getByRole('slider',{name:'Frames per second'});
  await play.waitFor({timeout:3000}); await shot(p,`${mode}-${width}-remix`);
  const sheet=await p.locator('.sheet').boundingBox();
  assert.ok(sheet.x>=0 && sheet.x+sheet.width<=width && sheet.y>=0 && sheet.y+sheet.height<=height,JSON.stringify(sheet));
  for(const control of [p.locator('.remix-board'),play,fps,p.locator('.remix-save')]){
    await control.scrollIntoViewIfNeeded(); const r=await control.boundingBox();
    assert.ok(r.x>=sheet.x && r.x+r.width<=sheet.x+sheet.width && r.y>=sheet.y && r.y+r.height<=sheet.y+sheet.height,JSON.stringify(r));
  }
  const state=await play.innerText(); await play.tap();assert.notEqual(await play.innerText(),state);
  await fps.press('ArrowRight'); assert.equal(await fps.inputValue(),'9');
  await p.locator('#dismiss-sheet').tap();await settled(p);
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.to),'remix');
  await p.locator('[data-to="remix"]').tap();assert.equal(await fps.inputValue(),'9');
  assert.notEqual(await play.innerText(),state,'retain explicit playback choice');
  await p.locator('#dismiss-sheet').tap();await p.locator('[data-to="problem"]').tap();
  // Do not load a remote application to measure its local modal wrapper.
  await p.route('https://doodledo.xyz/**',route=>route.abort());
  await p.locator('[data-to="editor"]').tap();await p.locator('dialog[open]').waitFor();
  for(const node of await p.locator('dialog[open],dialog[open] button,dialog[open] a').all()) {
    const r=await node.boundingBox();assert.ok(r && r.x>=0 && r.x+r.width<=width,`Workshop ${JSON.stringify(r)}`);
  }
  await shot(p,`${mode}-${width}-workshop`);
}
async function chart(p,mode,width){
  await p.goto(base+'?view=chart');await ready(p,mode);await shot(p,`${mode}-${width}-chart`);
  const nodes=await p.locator('#pins .pin').all();assert.equal(nodes.length,5);
  for(const node of nodes) {
    const sample=await node.evaluate(pin=>{
      const control=pin.getBoundingClientRect(),label=pin.querySelector('span').getBoundingClientRect();
      const hit=(x,y)=>document.elementFromPoint(x,y)?.closest('.pin')?.dataset.to;
      return {id:pin.dataset.to,left:label.left,right:label.right,
        hits:[hit(control.left+control.width/2,control.top+control.height/2),hit(label.left+label.width/2,label.top+label.height/2)],
        kind:pin.querySelector('small')?.textContent};
    });
    assert.ok(sample.left>=0 && sample.right<=width,JSON.stringify(sample));
    assert.deepEqual(sample.hits,[sample.id,sample.id],JSON.stringify(sample));
    assert.ok(sample.kind,JSON.stringify(sample));
  }
}
async function framing(p,mode){
  for(const view of ['attic','chart']) {
    await p.goto(base+'?view='+view); await ready(p,mode);
    for(const [width,height] of [[390,844],[320,480],[390,390],[768,1024],[720,720],[1024,768],[1280,720],[844,390],[1920,820],[320,568]]) {
      await p.setViewportSize({width,height}); await settled(p);
      const image=p.locator('#art');
      await image.evaluate(img=>img.decode());
      const r=await image.boundingBox();
      assert.ok(r.x<=1 && r.y<=1 && r.x+r.width>=width-1 && r.y+r.height>=height-1,
        `${view} artwork does not cover ${width}×${height}: ${JSON.stringify(r)}`);
      const clipped=await p.locator('#pins button').evaluateAll(buttons=>buttons.filter(b=>{
        const r=b.getBoundingClientRect();
        return r.left<0 || r.top<0 || r.right>innerWidth || r.bottom>innerHeight ||
          !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      }).map(b=>b.dataset.to));
      assert.deepEqual(clipped,[],`${view} labels at ${width}×${height}: ${clipped}`);
    }
  }
}
async function viewport(p,mode){
  for(const route of ['', '?view=attic','?view=doodle-do','?view=chart']) {
    await p.goto(base+route);await ready(p,mode);
    assert.equal(await p.locator('#shell header,#shell footer').count(),0);
    const r=await p.locator('#main').boundingBox(),size=p.viewportSize();
    assert.deepEqual(r,{x:0,y:0,width:size.width,height:size.height});
    const motion=p.getByRole('button',{name:'Ambient motion'}),was=await motion.getAttribute('aria-pressed');
    await motion.tap();assert.notEqual(await motion.getAttribute('aria-pressed'),was);
  }
}
(async()=>{
  let failed=0;
  for(const mode of ['live','illustrated']) {
    const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[mode==='live'?'--enable-unsafe-swiftshader':'--disable-webgl']});
    try {for(const [width,height] of [[320,568],[390,844]]) {
      for(const [name,test] of Object.entries({attic,garden,viewport,chart,framing})) if(run(name)) {
        if(name==='framing' && (mode==='live' || width!==320)) continue;
        const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:process.env.LAYOUT_MOTION||'reduce'});
        try{await test(p,mode,width);console.log('PASS',mode,width,name);}catch(e){failed++;console.error('FAIL',mode,width,name,e.message);}finally{await p.context().close();}
      }
    }}finally{await b.close();}
  }
  process.exitCode=failed?1:0;
})().catch(e=>{console.error(e);process.exitCode=1;});
