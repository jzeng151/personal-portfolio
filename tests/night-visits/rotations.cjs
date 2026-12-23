// Same Playwright / static server setup as nightfall.cjs.
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {singleSample,sameView}=require('./same-view.cjs');
const base=process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8908/explore/';
let browser;
before(async()=>{browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});});
after(()=>browser?.close());
const button=(page,name)=>page.getByRole('button',{name,exact:true});
async function open(t,{phone=false,illustrated=false,viewport,arrive=false}={}) {
  viewport ||= phone?{width:390,height:844}:{width:1280,height:800};
  const p=await browser.newPage({viewport,hasTouch:phone,reducedMotion:'reduce'});
  const errors=[];
  p.setDefaultTimeout(10000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.text().includes('Shader Error')) errors.push(m.text());});
  t.after(async()=>{await p.close();assert.deepEqual(errors,[]);});
  if(illustrated) await p.route('**/vendor/three.min.js',route=>route.abort());
  else await singleSample(p);
  await p.goto(base+'?view=soilsense&controls=classic'+(phone?'&quality=low':''));
  await p.waitForFunction(mode=>document.querySelector('#mode-label').textContent===mode,illustrated?'Illustrated view':'Live 3D');
  if (!arrive) await button(p,'Compare rotations').click();
  await p.evaluate(()=>document.fonts.ready);
  return p;
}

for (const illustrated of [false,true]) test(`SoilSense: Earth opens the rotation sample, the cabin does not (illustration: ${illustrated})`,async t=>{
  const p=await open(t,{arrive:true,illustrated});
  if (illustrated) await p.waitForFunction(()=>document.querySelector('#art').naturalWidth>0);
  await p.mouse.click(36,410);
  assert.equal(await p.locator('.sheet').count(),0);
  await p.mouse.click(280,178);
  assert.equal(await p.locator('.sheet').count(),0,'empty sky is not a field');
  await p.mouse.click(800,495);
  assert.equal(await button(p,'Plan A').isVisible(),true,'touching Earth opens the parcel');
  await p.keyboard.press('Escape');
  await button(p,'First light').press('Enter');
  await button(p,'Night pass').press('Space');
  await button(p,'Compare rotations').press('Enter');
  assert.equal(await button(p,'Plan A').isVisible(),true);
});

test('SoilSense: the console keys stay on the console, not over Earth at the glass',async t=>{
  const p=await open(t,{arrive:true});
  const keys=p.locator('#visit-caption');
  // With reduced motion, travel snaps on the next draw, not on keydown.
  const move=async key=>{
    await p.keyboard.press(key);
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
  };
  const origin=await keys.boundingBox();
  await move('w');
  const onGlass=await p.evaluate(()=>{
    const target=document.elementFromPoint(innerWidth/2,innerHeight*.93);
    return !!target.closest('#visit-caption');
  });
  assert.equal(onGlass,false,'the glass should be unobstructed');
  await move('w');
  await move('w');
  const side=await keys.boundingBox();
  assert.ok(side.x+side.width < origin.x && side.y<origin.y,'the controls track their mounting between the two scopes');
  await button(p,'First light').click();
  await move('r');
  assert.ok(await button(p,'Night pass').isVisible());
  assert.deepEqual(await keys.boundingBox(),origin);
});

test('SoilSense: an unconfigured details key is absent, not a blank note',async t=>{
  const p=await open(t,{arrive:true});
  await p.route('**/projects.js',async route=>{
    const response=await route.fetch();
    await route.fulfill({response,body:await response.text()+`\nfor(const key of ['problem','engineering','demo','live','repo']) delete PROJECT_WORLDS.soilsense[key];`});
  });
  await p.reload();
  await p.waitForSelector('body.immersive #world-view');
  assert.equal(await button(p,'Project details').count(),0);
  await button(p,'Compare rotations').click();
  assert.ok(await button(p,'Plan A').isVisible());
});

test('SoilSense: contour selection survives an illustrated → 3D → illustrated survey',async t=>{
  const p=await open(t,{arrive:true});
  await p.route('**/vendor/three.min.js',r=>r.abort(),{times:1});
  await p.goto(base+'?view=survey');
  await p.waitForSelector('.parcel-film');
  const leaf=()=>p.locator('.parcel-film').evaluate(canvas=>canvas.getContext('2d').getImageData(980,980,1,1).data[3]);
  assert.equal(await leaf(),0);
  await p.click('#retry-3d');
  await p.waitForSelector('body.immersive #world-view');
  await p.locator('#pins [data-to=engineering]').press('Enter');
  await p.locator('#layer-wipe').press('End');
  const lost=await p.locator('#world-view').evaluate(canvas=>{
    const ext=(canvas.getContext('webgl2')||canvas.getContext('webgl')).getExtension('WEBGL_lose_context');
    ext?.loseContext();return !!ext;
  });
  if(!lost)return t.skip('WEBGL_lose_context unavailable');
  await p.waitForSelector('body[data-graphics-error=context-lost] .parcel-film');
  assert.equal(await p.locator('#layer-wipe').inputValue(),'100');
  assert.ok(await leaf()>0,'the restored illustration shows the selected contour layer');
});

test('SoilSense: no inert slider if the survey layer is missing',async t=>{
  const p=await open(t,{arrive:true});
  await p.route('**/scenes/soilsense.js',r=>r.abort());
  await p.goto(base+'?view=survey');
  await p.waitForSelector('body[data-graphics-error] #retry-3d');
  await p.locator('#pins [data-to=engineering]').press('Enter');
  assert.equal(await p.locator('#layer-wipe:enabled').count(),0);
  assert.match(await p.locator('.sheet').innerText(),/unavailable/i);
  await p.keyboard.press('Escape');
  await p.unroute('**/scenes/soilsense.js');
  await p.click('#retry-3d');
  await p.waitForSelector('body.immersive #world-view');
  await p.locator('#pins [data-to=engineering]').press('Enter');
  assert.equal(await p.locator('#layer-wipe:enabled').count(),1);
});

test('SoilSense: a delayed survey makes the open layer note usable in place',async t=>{
  const p=await open(t,{arrive:true});
  const gate=Promise.withResolvers();
  await p.route('**/vendor/three.min.js',r=>r.abort());
  await p.route('**/scenes/soilsense.js',async r=>{await gate.promise;await r.continue();});
  await p.goto(base+'?view=survey',{waitUntil:'domcontentloaded'});
  try {
    await p.waitForSelector('body[data-graphics-error] #retry-3d');
    await p.locator('#pins [data-to=engineering]').press('Enter');
    assert.equal(await p.locator('#layer-wipe:enabled').count(),0);
  } finally {gate.resolve();}
  await p.waitForSelector('.parcel-film');
  assert.equal(await p.locator('#layer-wipe:enabled').count(),1);
  assert.equal(await p.evaluate(()=>document.activeElement.id),'sheet-title');
});

test('SoilSense rotations change the chosen season on one parcel, not the globe',async t=>{
  const p=await open(t);
  const earth=()=>p.screenshot({clip:{x:865,y:515,width:405,height:280}});
  const before=await earth();
  await button(p,'Plan B').press('Enter');
  assert.ok(await sameView(p,before,await earth()),'the background should not scramble when the crop order changes');
  const field=p.getByRole('img',{name:/Parcel 07/});
  const plot=async crop=>{
    await field.waitFor();
    assert.match(await field.getAttribute('aria-label'),new RegExp(crop));
    return field.screenshot();
  };
  const wheat=await plot('Wheat');
  await button(p,'Season 2: Soybean').press('Space');
  const soy=await plot('Soybean');
  assert.ok(!await sameView(p,wheat,soy));
  await button(p,'Plan A').click();
  assert.equal(await button(p,'Season 2: Wheat').getAttribute('aria-pressed'),'true');
  assert.ok(await sameView(p,wheat,await plot('Wheat')),'the same crop on the same parcel is recognizable in either season');
  await button(p,'Season 3: Sorghum').click();
  const last=await plot('Sorghum');
  assert.ok(!await sameView(p,wheat,last));
  await button(p,'Plan B').click();
  assert.ok(await sameView(p,last,await plot('Sorghum')),'both plans end in sorghum');
});

test('SoilSense rotations fit a short landscape phone without hiding the survey',async t=>{
  const p=await open(t,{phone:true,illustrated:true,viewport:{width:844,height:390}});
  await button(p,'Plan B').tap();
  assert.ok(await p.locator('.sheet').evaluate(el=>el.scrollWidth<=el.clientWidth && el.scrollHeight<=el.clientHeight));
});

for(const illustrated of [false,true]) test(`SoilSense rotations: phone keeps the plan and season through survey and back (illustration: ${illustrated})`,async t=>{
  const p=await open(t,{phone:true,illustrated});
  const ready=screen=>p.waitForFunction(([screen,mode])=>document.body.dataset.screen===screen && document.querySelector('#mode-label').textContent===mode,
    [screen,illustrated?'Illustrated view':'Live 3D']);
  const survey=async()=>{
    await button(p,'Inspect field survey →').tap();
    await ready('survey');
    if(illustrated) await p.locator('.parcel-print').waitFor();
    assert.equal(new URL(p.url()).searchParams.get('view'),'survey');
    return p.locator('#visit-caption').innerText();
  };
  // Inside the pivot, clear of the survey tools.
  const pivot=()=>p.screenshot({clip:{x:125,y:390,width:90,height:56}});
  await button(p,'Season 2: Wheat').tap();
  await button(p,'Plan B').tap();
  assert.ok(await p.locator('.sheet').evaluate(el=>el.scrollWidth<=el.clientWidth && el.scrollHeight<=el.clientHeight));
  assert.match(await survey(),/Plan B.*Season 2.*Soybean/i);
  const soybean=await pivot();
  await p.touchscreen.tap(155,409);
  assert.match(await p.locator('.sheet').innerText(),/Wheat → Soybean → Sorghum/);
  await p.keyboard.press('Escape');
  await p.locator('#back').tap();await ready('soilsense');
  await button(p,'Compare rotations').tap();
  assert.equal(await button(p,'Plan B').getAttribute('aria-pressed'),'true');
  assert.equal(await button(p,'Season 2: Soybean').getAttribute('aria-pressed'),'true');
  await p.keyboard.press('Escape');
  await button(p,'Project details').tap();await p.locator('[data-to=engineering]').tap();
  await button(p,'Plan A').tap();await p.keyboard.press('Escape');
  await button(p,'Compare rotations').tap();
  assert.equal(await button(p,'Season 2: Wheat').getAttribute('aria-pressed'),'true');
  assert.match(await survey(),/Plan A.*Season 2.*Wheat/i);
  const wheat=await pivot();
  assert.ok(!await sameView(p,soybean,wheat),'the selection reaches the survey artwork, not just the caption');
  await p.locator('#pins [data-to=engineering]').press('Enter');
  const wipe=p.locator('#layer-wipe');
  await wipe.press('End');
  assert.ok(!await sameView(p,wheat,await pivot()),'the contour layer still covers the field');
  await wipe.press('Home');await p.keyboard.press('Escape');
  assert.ok(await sameView(p,wheat,await pivot()),'removing contours restores the selected crop');
  await p.goBack();await ready('soilsense');
  await button(p,'Compare rotations').press('Enter');
  assert.equal(await button(p,'Season 2: Wheat').getAttribute('aria-pressed'),'true');
});
