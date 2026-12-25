// Run against the same server and browser as nightfall.cjs.
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {singleSample,sameView}=require('./same-view.cjs');
const base=process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8908/explore/';
let browser;
before(async()=>{browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});});
after(()=>browser?.close());
async function visit(t,url,phone=false){
  const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1280,height:800},reducedMotion:'reduce',hasTouch:phone});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.text().includes('Shader Error')) errors.push(m.text());});
  t.after(async()=>{await page.close();assert.deepEqual(errors,[]);});
  page.setDefaultTimeout(6000);
  if(!phone) await singleSample(page);
  await page.goto(base+url);
  await page.locator('body.immersive,body[data-renderer=webgl][data-view=market]').waitFor();
  return page;
}
for(const [id,action] of [['betwixt','Meet the sisters'],['doodle-do','Remix an animation'],['popengine','Move the show'],['soilsense','Compare rotations'],['renshuu','Try a phrase'],['renshuu&street=arcade','Try a phrase']]){
  test(`${id}: travel, look, return, and open the encounter`,async t=>{
    const story=id==='betwixt';
    const p=await visit(t,story?'betwixt.html#market':'?controls=classic&view='+id);
    const route=p.getByRole('group',{name:'Explore in 3D'});
    assert.ok(await route.isVisible(),'the live environment offers a journey through the space');
    const first=await route.innerText();
    const pixels=()=>p.screenshot({clip:{x:275,y:202,width:705,height:346}});
    const start=await pixels();
    await p.keyboard.press('w');
    await p.waitForFunction(start=>document.querySelector('[aria-label="Explore in 3D"]').innerText!==start,first);
    const second=await pixels();
    assert.ok(!await sameView(p,start,second),'moving forwards changes the scenery');
    await p.mouse.move(410,400);await p.mouse.down();await p.mouse.move(650,430,{steps:6});await p.mouse.up();
    const turned=await pixels();
    assert.ok(!await sameView(p,second,turned),'looking around is independent of travel');
    await route.getByRole('button',{name:/next viewpoint/i}).click();
    const third=await pixels();
    assert.ok(!await sameView(p,turned,third) && !await sameView(p,second,third),'next moves past the second viewpoint');
    await route.getByRole('button',{name:/return to start/i}).click();
    assert.equal(await route.innerText(),first);
    assert.ok(await sameView(p,start,await pixels()),'return restores the original view while motion is off');
    await p.getByRole('button',{name:action,exact:true}).first().click();
    await p.locator(story?'#book[open]':'#sheet-title').waitFor();
    await p.keyboard.press('Escape');
    assert.equal(await route.innerText(),first);
  });
}

test('Camera travel eases out of a stop, does not skip bends, and holds a bounded wide lens',async t=>{
  const p=await visit(t,'?view=doodle-do');
  const run=await p.evaluate(()=>{
    const T=window.THREE,host=document.createElement('div');
    const passage=window.createPassage(T,{host,enabled:()=>true,wake(){},resetLook(){},turn(){}});
    const cam=new T.PerspectiveCamera(60,2.5,.035,100);
    const stops=[0,1,2,3].map(x=>({name:String(x),eye:[x,0,5],aim:[x,0,0],fov:60}));
    passage.set({stops});
    function frame(ms,motion=true) {
      passage.frame(cam,ms,{motion},0,0);
      return cam.position.x;
    }
    frame(100);
    const degrees=T.MathUtils.radToDeg(2*Math.atan(cam.aspect*Math.tan(T.MathUtils.degToRad(cam.fov/2))));
    const forward=host.querySelector('[aria-label="Next viewpoint"]');
    forward.click();
    const first=frame(116),second=frame(132);
    forward.click();forward.click();
    const delayed=frame(252);
    const end=frame(253,false);
    passage.dispose();return {first,second,delayed,end,degrees};
  });
  assert.ok(run.first>0 && run.second-run.first>run.first,`abrupt start: ${JSON.stringify(run)}`);
  assert.ok(run.delayed-run.second<.4,`a delayed frame skips the turn: ${JSON.stringify(run)}`);
  assert.equal(run.end,3,'motion-off is immediate');
  assert.ok(run.degrees<=100.01,`wide lens: ${run.degrees}`);
});

test('looking around at the start survives a backward step until explicitly reset',async t=>{
  const p=await visit(t,'?view=popengine');
  const pixels=()=>p.screenshot({clip:{x:275,y:202,width:705,height:346}});
  const start=await pixels();
  await p.keyboard.press('d');
  const turned=await pixels();
  assert.ok(!await sameView(p,start,turned),'the camera turned');
  await p.keyboard.press('s');
  assert.ok(await sameView(p,turned,await pixels()),'no travel past the start or change in direction');
  await p.keyboard.press('r');
  assert.ok(await sameView(p,start,await pixels()),'reset also works at the start');
});

test('Twin Peaks: travel through the split without changing either history',async t=>{
  const p=await visit(t,'betwixt.html#market',true);
  const pull=p.getByRole('slider',{name:'Compare the two histories'});
  await pull.focus();
  for(let i=0;i<10;i++) await p.keyboard.press('ArrowLeft');
  const place=p.locator('.bearing span');
  assert.equal(await pull.getAttribute('aria-valuenow'),'50');
  assert.equal(await place.innerText(),'The square');
  await p.keyboard.press('w');
  assert.equal(await place.innerText(),'The toymaker');
  assert.equal(await pull.getAttribute('aria-valuenow'),'50');
  await p.keyboard.press('ArrowUp');
  assert.equal(await pull.getAttribute('aria-valuenow'),'55');
  assert.equal(await place.innerText(),'The toymaker');
  await p.getByRole('button',{name:'Next viewpoint'}).tap();
  assert.equal(await place.innerText(),'Fountain steps');
  await p.locator('#toRuins').tap();
  await p.locator('body[data-view=ruins]').waitFor();
  assert.equal(await place.innerText(),'Fountain steps');
  await p.locator('#feature').tap();
  await p.locator('#book[open]').waitFor();
  await p.keyboard.press('Escape');
  await p.locator('.bearing').tap();
  await p.locator('#pull').press('End');
  assert.equal(await p.locator('#pull').getAttribute('aria-valuenow'),'100');
  assert.equal(await place.innerText(),'The square');
});

test('Twin Peaks: examine the bear and change the fate of the pass without leaving the toymaker',async t=>{
  const p=await visit(t,'betwixt.html#market',true);
  await p.keyboard.press('w');
  const bear=p.getByRole('button',{name:'Examine Moss',exact:true});
  assert.ok(await bear.isVisible(),'the toy on the counter can be picked');
  await bear.tap();
  const note=p.getByRole('dialog',{name:/Moss/});
  await note.waitFor();
  const subject=()=>p.screenshot({clip:{x:70,y:90,width:250,height:215}});
  const before=await subject();
  await note.getByRole('button',{name:'War'}).tap();
  assert.match(await note.innerText(),/scarf/);
  assert.equal(new URL(p.url()).hash,'#ruins');
  assert.ok(!await sameView(p,before,await subject()),'the portrait changes with the story');
  await note.getByRole('button',{name:'Truce'}).tap();
  assert.ok(await sameView(p,before,await subject()));
  await note.getByRole('button',{name:'War'}).tap();
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('.bearing span').innerText(),'The toymaker');
  assert.equal(await p.locator('#pull').getAttribute('aria-valuenow'),'0');
  assert.ok(await bear.isVisible(),'the damaged toy can also be picked');
  await bear.press('Enter');
  await note.getByRole('button',{name:'See the app’s Timeline'}).click();
  assert.equal(await p.locator('#screenTitle').innerText(),'Timeline');
  assert.match(await p.locator('#caption').innerText(),/siege/i);
  const warImage=await p.locator('#capture').getAttribute('src');
  await p.keyboard.press('Escape');
  await note.getByRole('button',{name:'Truce'}).tap();
  await note.getByRole('button',{name:'See the app’s Timeline'}).click();
  assert.match(await p.locator('#caption').innerText(),/market/i);
  assert.notEqual(await p.locator('#capture').getAttribute('src'),warImage);
  await p.locator('#capture').evaluate(img=>img.decode());
  await p.locator('#next').tap();
  assert.equal(await p.locator('#capture').getAttribute('src'),warImage);
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('#war').getAttribute('aria-pressed'),'true');
  assert.equal(new URL(p.url()).hash,'#ruins');
});

test('Twin Peaks: opening the bear as a comparison starts uses the destination’s story',async t=>{
  const p=await visit(t,'betwixt.html#market');
  await p.locator('#motion').click();
  await p.evaluate(()=>{
    document.getElementById('change').click();
    document.getElementById('inspect').click();
  });
  assert.equal(new URL(p.url()).hash,'#ruins');
  assert.equal(await p.locator('#war').getAttribute('aria-pressed'),'true');
  assert.match(await p.locator('#event').innerText(),/War/);
});

test('Twin Peaks: old bookmarks reach the ruins and the illustrated square keeps both objects',async t=>{
  const p=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
  t.after(()=>p.close());
  await p.route('**/vendor/three.min.js',r=>r.abort());
  await p.goto(base+'betwixt.html#flood');
  await p.locator('body[data-renderer=illustration] #art').waitFor();
  assert.equal(new URL(p.url()).hash,'#ruins');
  assert.doesNotMatch(await p.locator('body').innerText(),/flood|rainstorm|rockslide/i);
  assert.ok(await p.getByRole('button',{name:'Examine Moss'}).isVisible());
  await p.click('#moss');
  assert.equal(await p.locator('#war').getAttribute('aria-pressed'),'true');
  await p.click('#truce');
  await p.keyboard.press('Escape');
  await p.click('#feature');
  assert.equal(await p.locator('#entity').innerText(),'Lina');
  await p.keyboard.press('Escape');
  await p.locator('#pull').press('Home');
  await p.click('#feature');
  await p.click('#mira');
  await p.locator('#byID button').click();
  await p.click('#journal');
  await p.click('#readMoss');
  assert.equal(await p.locator('#war').getAttribute('aria-pressed'),'true');
});
