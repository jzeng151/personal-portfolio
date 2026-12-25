// Run with the same Playwright and static server as projects.cjs.
const {before,after,test} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {singleSample,sameView} = require('./same-view.cjs');
const base = process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8137/explore/';
let browser;
before(async () => {browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});});
after(async () => browser?.close());
async function open(t,view,width=1280,height=800,live=true,prepare) {
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<850});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.text().includes('Shader Error')) errors.push(m.text());});
  t.after(async()=>{await p.close(); assert.deepEqual(errors,[]);});
  if(!live) await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:get.call(this,type,...args);};
  });
  p.setDefaultTimeout(6000);
  await prepare?.(p);
  await p.goto(base+'?controls=classic&view='+view);
  await p.waitForFunction(mode=>document.getElementById('mode-label').textContent===mode,live?'Live 3D':'Illustrated view');
  return p;
}
const button=(p,name)=>p.getByRole('button',{name,exact:true});
for(const live of [true,false]) test(`tap the scenery to restore hidden controls on touch (WebGL ${live})`,async t=>{
  const p=await open(t,'renshuu',390,844,live);
  await button(p,'Hide controls').tap();
  await p.touchscreen.tap(195,290);
  assert.equal(await button(p,'Try a phrase').isVisible(),true);
  assert.equal(await p.locator('#sheet-title').count(),0);
});
for (const live of [true,false]) test(`the scene itself opens the experience (WebGL ${live})`,async t=>{
  for (const [view,x,y,label] of [
    ['renshuu',1115,402,'Ask for one croquette.'],
    ['renshuu&street=arcade',147,532,'Ask for two mandarins.'],
    ['popengine',294,555,'The show is in 35 days.'],
    ['soilsense',598,308,'One field, three seasons'],
    ['doodle-do',765,357,'Remix an animation'],
  ]) {
    const p=await open(t,view,1280,720,live);
    if(!live) await p.waitForFunction(()=>document.querySelector('#art').naturalWidth>0);
    await p.mouse.click(x,y);
    assert.equal(await p.locator('#sheet-title').textContent({timeout:1400}),label,view);
    await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>document.activeElement.dataset.to),'remix');
  }
});
test('all supporting content can be omitted without losing the shop encounter',async t=>{
  const p=await open(t,'renshuu');
  await p.route('**/projects.js',async route=>{
    const response=await route.fetch();
    await route.fulfill({response,body:await response.text()+`\nfor(const k of ['problem','engineering','demo','live','repo']) delete PROJECT_WORLDS.renshuu[k];`});
  });
  await p.reload();assert.equal(await button(p,'Project details').count(),0);
  await button(p,'Try a phrase').click();await button(p,'Reveal phrase').click();
  assert.match(await p.locator('#recall').innerText(),/コロッケ/);
});
for(const live of [true,false]) test(`on a phone the venue changes in the visible part of the model (WebGL ${live})`,async t=>{
  const p=await open(t,'popengine',390,844,live);
  if(!live) await p.waitForFunction(()=>document.querySelector('#art').naturalWidth>0);
  await button(p,'Move the show').click();
  assert.match(await p.title(),/Above Central Park/);
  assert.match(await p.locator('#trial output').innerText(),/Street filing closed.*45 days/);
  const venue={x:80,y:555,width:225,height:166};
  const view=()=>p.screenshot({clip:venue});
  const street=await view();await button(p,'Private venue').click();
  assert.match(await p.locator('#trial output').innerText(),/Assembly review/);
  if(!live)await p.locator('#art').evaluate(img=>img.decode());
  const panel=await p.locator('.sheet').boundingBox();assert.ok(panel.y+panel.height<venue.y);
  assert.ok(!await sameView(p,street,await view()),'the visible model changes with the venue');
  await p.keyboard.press('Escape');await p.mouse.click(195,620);
  assert.equal(await button(p,'Private venue').getAttribute('aria-pressed'),'true');
});
test('Move the show frames both venues after an upward drag on an ultrawide screen',async t=>{
  const p=await open(t,'popengine',2560,1080,true,singleSample);
  const venues=()=>p.screenshot({clip:{x:410,y:555,width:1730,height:350}});
  await button(p,'Move the show').click();
  const street=await venues();
  await button(p,'Private venue').click();
  const hall=await venues();
  assert.ok(!await sameView(p,street,hall),'the stage changes in the visible area');
  await button(p,'Street').click();
  await p.keyboard.press('Escape');
  await p.mouse.move(1280,845);await p.mouse.down();
  await p.mouse.move(1280,135,{steps:6});await p.mouse.up();
  assert.ok(!await sameView(p,street,await venues()),'the camera turned away from the model');
  await button(p,'Move the show').click();
  assert.ok(await sameView(p,street,await venues()),'the street stage is back in frame');
  await button(p,'Private venue').click();
  assert.ok(await sameView(p,hall,await venues()),'the indoor stage is back in frame');
});
test('the lit cottage opens a native animation that can be saved again',async t=>{
  const p=await open(t,'doodle-do',1280,720);
  await p.mouse.click(797,324);
  await button(p,'Mint').click();
  const saved=p.waitForEvent('download');
  await button(p,'Save .doodledo').click();
  const doc=JSON.parse(require('node:fs').readFileSync(await (await saved).path(),'utf8'));
  assert.equal(doc.frames.length,4);assert.equal(doc.palette[2],'#5fdfbc');
  await p.keyboard.press('Escape');assert.ok(await button(p,'Remix an animation').isVisible());
});
test('the shopping street opens on the walk to the sea, with an optional covered arcade',async t=>{
  const p=await open(t,'renshuu');
  assert.match(await p.locator('#title').innerText(),/shopping street/i);
  await button(p,'Try a phrase').click();
  await button(p,'Reveal phrase').click();
  assert.match(await p.locator('#panel').innerText(),/コロッケ/);
  await button(p,'Good').click();
  assert.match(await p.locator('#panel').innerText(),/longer/);
  await p.keyboard.press('Escape');
  await button(p,'Covered arcade').click();
  await button(p,'Try a phrase').click();
  await button(p,'Reveal phrase').click();
  assert.match(await p.locator('#panel').innerText(),/みかん/);
});
for (const [id,action,next,expected] of [
  ['soilsense','Compare rotations','Plan B','Wheat → Soybean → Sorghum'],
  ['popengine','Move the show','Private venue','assembly approval'],
]) test(`${id}: a single invitation and direct details work with the camera paused`,async t=>{
  const p=await open(t,id);
  await button(p,action).click();await button(p,next).click();
  assert.ok((await p.locator('#trial output').innerText()).includes(expected));
  await p.keyboard.press('Escape');
  await button(p,'Project details').click();await p.getByText('Engineering process',{exact:true}).click();
  assert.ok(await p.locator('#experiment output').isVisible());
  assert.equal(await button(p,next).getAttribute('aria-pressed'),'true','details reflect the active choice');
  await p.locator('#experiment button').first().click();
  await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.to),'problem');
  await button(p,action).click();
  assert.equal(await p.locator('#trial button').first().getAttribute('aria-pressed'),'true','changes in details return to the scene');
  await p.keyboard.press('Escape');
  await p.keyboard.press('h');assert.equal(await button(p,action).isVisible(),false);
  await p.keyboard.press('Escape');assert.equal(await button(p,action).isVisible(),true);
});
test('Twin Peaks works as an illustration when the 3D script is unavailable',async t=>{
  const p=await browser.newPage({reducedMotion:'reduce'});
  t.after(()=>p.close());p.setDefaultTimeout(5000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/vendor/three.min.js',route=>route.abort());
  await p.goto(base+'betwixt.html?controls=classic');
  assert.deepEqual(errors,[]);
  await p.locator('body[data-renderer=illustration].between #pull').waitFor();
  assert.equal(await p.locator('#pull').getAttribute('aria-valuenow'),'50');
  await p.locator('#toMarket').click();
  await p.locator('body[data-view=market]:not(.between)').waitFor();
  await p.locator('#pull').press('Home');
  await p.locator('body[data-view=ruins]').waitFor();
  await p.locator('#feature').click();
  await p.locator('#book[open]').waitFor();
  assert.deepEqual(errors,[]);
});
for (const live of [true,false]) test(`Twin Peaks opens from a bookmark and both histories work (WebGL ${live})`,async t=>{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>p.close());p.setDefaultTimeout(6000);
  if (!live) await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(k,...a){return k.includes('webgl')?null:get.call(this,k,...a);};
  });
  await p.goto(base+'?view=betwixt&controls=classic');
  await p.locator('body.between #pull').waitFor();
  assert.equal(await p.locator('body').getAttribute('data-renderer'),live?'webgl':'illustration');
  await p.locator('#toRuins').tap();await p.locator('body[data-view=ruins]').waitFor();
  await p.locator('#inspect').tap();await p.locator('#book[open]').waitFor();
  await p.keyboard.press('Escape');await p.locator('#change').tap();
  await p.locator('body[data-view=market]').waitFor();await p.reload();
  await p.locator('body[data-view=market]').waitFor();
  assert.equal(await p.locator('#pull').getAttribute('aria-valuenow'),'100');
  await p.keyboard.press('Escape');
  await p.locator('[data-to=betwixt]').waitFor();
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.to),'betwixt');
});
