// Run against the static /explore/ site (same environment as rotations.cjs).
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8908/explore/';
const button=(scope,name)=>scope.getByRole('button',{name,exact:true});
const field=p=>p.getByRole('dialog',{name:'Kansas field'});
const consoleView=p=>p.getByRole('dialog',{name:'Satellite console'});
let browser;
before(async()=>{browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});});
after(()=>browser?.close());

async function visit(t,{phone=false,flat=false}={}) {
  const page=await browser.newPage({reducedMotion:'reduce',hasTouch:phone,
    viewport:phone?{width:390,height:844}:{width:1280,height:800}});
  page.setDefaultTimeout(9000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  t.after(async()=>{await page.close();assert.deepEqual(errors,[]);});
  if(flat) await page.route('**/vendor/three.min.js',r=>r.abort());
  await page.goto(base+'?view=soilsense&quality=low');
  await page.waitForFunction(mode=>document.querySelector('#mode-label').textContent===mode,flat?'Illustrated view':'Live 3D');
  if(flat) await page.waitForFunction(()=>document.querySelector('#art').naturalWidth>0);
  await button(page,'Earth: visit field in Kansas').waitFor();
  await button(page,'Satellite console: compare rotations').waitFor();
  return page;
}

for(const flat of [true,false]) test(`Earth opens a planted parcel, not a comparison (${flat?'illustration':'3D'})`,async t=>{
  const p=await visit(t,{flat});
  await p.mouse.click(800,495);
  assert.ok(await field(p).isVisible(),'Earth leads directly to the Kansas field');
  assert.equal(await consoleView(p).isVisible(),false);
  const photo=button(p,'Season 2: Wheat');
  await photo.press('Enter');
  assert.equal(await photo.getAttribute('aria-pressed'),'true');
  const before=await photo.screenshot();
  await button(p,'Sorghum seed packet').press('Space');
  await button(p,'Plant Sorghum in season 2').press('Enter');
  const changed=button(p,'Season 2: Sorghum');
  assert.equal(await changed.getAttribute('aria-pressed'),'true');
  assert.equal(await changed.textContent(),'Season 2 Sorghum');
  assert.equal(before.equals(await changed.screenshot()),false);
  assert.ok(await button(p,'Season 1: Soybean').isVisible());
  assert.ok(await button(p,'Season 3: Soybean').isVisible());
  await p.keyboard.press('Escape');
  await field(p).waitFor({state:'hidden'});
  await button(p,'First light').press('Enter');
  await button(p,'Night pass').press('Space');
});

test('the illustrated 07 target leads to the same parcel on the paper, the dish and the returned camera',async t=>{
  const p=await visit(t,{flat:true,phone:true});
  const target=p.getByText('07',{exact:true});
  assert.ok(await target.isVisible(),'the window marks the parcel even without WebGL');
  const r=await target.boundingBox();
  await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
  await button(p,'Season 2: Wheat').tap();
  const prints=field(p).getByRole('group',{name:'Season photographs'});
  const frames=()=>prints.locator('canvas').evaluateAll(photos=>photos.map(c=>c.toDataURL()));
  const before=await frames();
  assert.ok(before[0]!==before[2],'the two soybean prints have different frame numbers');
  await button(p,'Sorghum seed packet').tap();
  await button(p,'Plant Sorghum in season 2').tap();
  const after=await frames();
  assert.ok(after[1]!==before[1] && after[0]===before[0] && after[2]===before[2]);
  await button(p,'Satellite dish: compare rotations').tap();
  const display=button(p,'Yours, season 2, Sorghum ↓ Visit field');
  assert.equal(await display.getAttribute('aria-description'),'Parcel 07');
  await button(p,'Back to observation window').tap();
  assert.match(await button(p,'Satellite console: field camera').getAttribute('aria-description'),/Parcel 07.*Yours, season 2, Sorghum/);
  assert.equal(await p.getByRole('button',{name:/Turn selector:/}).count(),0,'the narrow bay keeps the dial in the close-up');
});

test('the illustrated scale is visible and clickable without labeling the selector',async t=>{
  const p=await visit(t,{flat:true});
  const compare=button(p,'Satellite console: compare rotations');
  const dial=button(p,'Turn selector: Estimated net return');
  const marks=p.locator('.ss-meter span:visible');
  assert.deepEqual(await marks.allTextContents(),['Water','Return','Soil','Weather']);
  assert.doesNotMatch(await dial.innerText(),/Water|Return|Soil|Weather/i,'scale markings are not button text');
  await compare.focus();
  await p.keyboard.press('Tab');
  assert.ok(await dial.evaluate(el=>el.matches(':focus-visible') && getComputedStyle(el).outlineStyle!=='none'));
  await p.keyboard.press('ArrowRight');
  assert.ok(await button(p,'Turn selector: Irrigation pumped').isVisible());
  assert.equal(await p.locator('.ss-meter .lit:visible').textContent(),'Water');
  const r=await marks.last().boundingBox();
  await p.mouse.click(r.x+r.width/2,r.y+r.height/2);
  assert.ok(await button(p,'Turn selector: Soil health').isVisible());
  assert.match(await compare.getAttribute('aria-description'),/Soil health: 58 out of 100/);
});

test('the illustrated shelf leaves the last comparison value exposed after a turn',async t=>{
  const p=await visit(t,{flat:true});
  await p.keyboard.press('ArrowLeft');
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await button(p,'Earth: visit field in Kansas').click();
  await button(p,'Season 2: Wheat').click();
  await button(p,'Sorghum seed packet').click();
  await button(p,'Plant Sorghum in season 2').click();
  await button(p,'Back to observation window').click();
  const dial=button(p,'Turn selector: Estimated net return');
  assert.ok(await dial.isVisible(),'the selector stays in the gap between the turned screens');
  await dial.click();
  assert.match(await button(p,'Satellite console: compare rotations').getAttribute('aria-description'),/Irrigation pumped: 9.7/);
  const r=await button(p,'Satellite console: compare rotations').boundingBox();
  await p.mouse.click(r.x+r.width*.955,r.y+r.height*.87);
  assert.ok(await consoleView(p).isVisible(),'the comparison figure must not open the book');
  assert.ok(await button(p,'Yours, season 2, Sorghum ↓ Visit field').isVisible());
});

test('dragging plants just one season; missing the field does not replant',async t=>{
  const p=await visit(t,{flat:true});
  await button(p,'Earth: visit field in Kansas').press('Enter');
  const first=button(p,'Season 1: Soybean');
  const second=button(p,'Season 2: Wheat');
  const third=button(p,'Season 3: Soybean');
  const sorghum=button(p,'Sorghum seed packet');
  await sorghum.dragTo(second);
  assert.equal(await first.getAttribute('aria-pressed'),'true');
  assert.equal(await sorghum.getAttribute('aria-pressed'),'false');
  await p.mouse.move(3,5); // compare the prints without the hover highlight
  const initial=await second.screenshot();
  await sorghum.dragTo(button(p,'Field — Season 1: Soybean'));
  assert.ok(await button(p,'Season 1: Sorghum').isVisible(),'drag changes the selected photo');
  assert.ok(await third.isVisible());
  assert.ok(initial.equals(await second.screenshot()),'the neighboring photo was untouched');
  await p.getByRole('combobox',{name:'Rotation'}).selectOption('B');
  assert.ok(await first.isVisible());
  await p.getByRole('combobox',{name:'Rotation'}).selectOption('Yours');
  assert.ok(await button(p,'Season 1: Sorghum').isVisible());
});

for(const flat of [true,false]) test(`the physical instruments compare plans without a field visit (${flat?'illustration':'3D'})`,async t=>{
  const p=await visit(t,{flat});
  // Both instrument faces, independent of the planet pick.
  await p.mouse.click(900,750);
  const scope=consoleView(p);
  assert.ok(await scope.isVisible(),'the right scope opens the console');
  const rows=scope.getByRole('group',{name:'Crop rotations'}).getByRole('button');
  const values=async()=>rows.allTextContents();
  // SoilSense finneyInputs, balanced + limited water, 2027–29.
  assert.match((await values())[0],/Soybean → Wheat → Soybean.*\$135/);
  await rows.nth(2).press('Enter');
  await button(scope,'Season 3').press('Space');
  const current=button(scope,'Plan C, season 3, Wheat ↓ Visit field');
  assert.ok(await current.isVisible());
  const knob=scope.getByRole('button',{name:/Metric dial/});
  for (const expected of [['9.5','9.7','9.5'],['58','48','77'],['68.2%','68.9%','81.5%'],['$135','$147','$46']]) {
    await knob.press('ArrowRight');
    (await values()).forEach((row,i)=>assert.ok(row.endsWith(expected[i]),row));
    assert.equal(await rows.nth(2).getAttribute('aria-pressed'),'true');
    assert.ok(await current.isVisible());
  }
  await current.press('Enter');
  assert.equal(await button(p,'Season 3: Wheat').getAttribute('aria-pressed'),'true');
  await button(p,'Satellite dish: compare rotations').press('Enter');
  assert.ok(await current.isVisible());
  await button(p,'Back to observation window').click();
  await p.mouse.click(315,747);
  assert.ok(await current.isVisible(),'left instrument also opens the satellite console');
});

test('touch: the custom row survives a rule exclusion, a dial change and a reload',async t=>{
  const p=await visit(t,{flat:true,phone:true});
  await button(p,'Earth: visit field in Kansas').tap();
  await button(p,'Season 2: Wheat').tap();
  await button(p,'Soybean seed packet').tap();
  await button(p,'Plant Soybean in season 2').tap();
  await button(p,'Satellite dish: compare rotations').tap();
  const scope=consoleView(p);
  assert.ok(await scope.isVisible());
  const rows=scope.getByRole('group',{name:'Crop rotations'}).getByRole('button');
  const custom=rows.nth(3);
  assert.match(await custom.textContent(),/pests and disease/i);
  assert.doesNotMatch(await custom.textContent(),/\$|\d/);
  const warning=await custom.textContent();
  await scope.getByRole('button',{name:/Metric dial/}).tap();
  assert.equal(await custom.textContent(),warning);
  assert.match(await rows.first().textContent(),/9\.5/);
  await p.keyboard.press('Escape');
  await p.reload();
  await button(p,'Satellite console: compare rotations').tap();
  assert.equal(await custom.textContent(),warning);
  await button(p,'Yours, season 2, Soybean ↓ Visit field').tap();
  await button(p,'Sorghum seed packet').tap();
  await button(p,'Plant Sorghum in season 2').tap();
  const photo = await button(p,'Season 2: Sorghum').locator('canvas').evaluate(c=>c.toDataURL());
  await button(p,'Satellite dish: compare rotations').tap();
  assert.match(await custom.textContent(),/Soybean → Sorghum → Soybean.*9\.7/);
  const season = button(scope,'Season 2');
  assert.equal(await season.getAttribute('aria-pressed'),'true');
  assert.equal(await season.locator('canvas').count(),1,'the same photograph sits in the season switch');
  assert.equal(await season.locator('canvas').evaluate(c=>c.toDataURL()),photo);
  assert.equal(await custom.locator('mark').textContent(),'Sorghum');
  await button(scope,'Season 3').tap();
  assert.equal(await custom.locator('mark').textContent(),'Soybean');
  await button(p,'Back to observation window').tap();
  const scopeGlass=button(p,'Satellite console: compare rotations').locator('canvas');
  const before=await scopeGlass.evaluate(c=>c.toDataURL());
  await button(p,'Satellite console: compare rotations').tap();
  await rows.first().tap();
  await button(p,'Back to observation window').tap();
  assert.notEqual(await scopeGlass.evaluate(c=>c.toDataURL()),before,'the glass follows a change of active row even with the same crop');
});

test('the console stays reachable at the glass and keyboard focus never scrolls the cabin',async t=>{
  const p=await visit(t);
  const scope=button(p,'Satellite console: compare rotations');
  await scope.focus();
  await p.keyboard.press('Enter');
  await button(p,'Back to observation window').click();
  assert.equal(await p.locator('#main').evaluate(el=>el.scrollTop),0);
  await p.keyboard.press('w');
  await p.evaluate(()=>new Promise(requestAnimationFrame));
  assert.equal(await p.evaluate(()=>document.elementFromPoint(innerWidth/2,innerHeight*.93).closest('button')?.getAttribute('aria-label')==='Satellite console: field camera'),false);
  assert.equal(await scope.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
  await scope.press('Enter');
  assert.ok(await consoleView(p).isVisible());
  await p.keyboard.press('Escape');
  await p.keyboard.press('r');
  await button(p,'Satellite console: field camera').waitFor();
});

test('the cabin glass shows the selected comparison and crop, including a custom exclusion',async t=>{
  const p=await visit(t,{phone:true});
  await p.touchscreen.tap(206,380); // Kansas on Earth itself, not an HTML button
  await button(p,'Season 2: Wheat').tap();
  await button(p,'Sorghum seed packet').tap();
  await button(p,'Plant Sorghum in season 2').tap();
  await button(p,'Satellite dish: compare rotations').tap();
  await p.getByRole('button',{name:/Metric dial/}).tap();
  await button(p,'Back to observation window').tap();
  const compare=button(p,'Satellite console: compare rotations');
  assert.match(await compare.getAttribute('aria-description'),/Yours, season 2, Sorghum.*Irrigation pumped.*9.7 inches/);
  const before=await compare.screenshot();
  await button(p,'Earth: visit field in Kansas').tap();
  await button(p,'Soybean seed packet').tap();
  await button(p,'Plant Soybean in season 2').tap();
  await button(p,'Back to observation window').tap();
  assert.match(await compare.getAttribute('aria-description'),/Yours, season 2, Soybean.*Excluded/);
  assert.ok(!(await compare.screenshot()).equals(before),'the glass actually changed, not just the description');
});

test('the brass selector between the wide screens changes the same metric as the close-up',async t=>{
  const p=await visit(t);
  const compare=button(p,'Satellite console: compare rotations');
  const before=await compare.screenshot();
  await p.mouse.click(640,707);
  assert.equal(await p.getByRole('dialog').count(),0,'no separate overlay');
  assert.match(await compare.getAttribute('aria-description'),/Plan A, season 1, Soybean.*Irrigation pumped.*9.5/);
  assert.ok(!(await compare.screenshot()).equals(before));
  await button(p,'Turn selector: Irrigation pumped').press('Enter');
  await compare.click();
  await button(p,'Metric dial: Soil health, score / 100').waitFor();
  assert.ok(await button(p,'Plan A, season 1, Soybean ↓ Visit field').isVisible());
});

for(const flat of [false,true]) test(`the cabin dial turns backwards through the same stops as the close-up (${flat?'illustration':'3D'})`,async t=>{
  const p=await visit(t,{flat});
  const selector=p.getByRole('button',{name:/Turn selector:/});
  assert.ok(await selector.isVisible(),'a working selector between the two wide screens');
  const {x,y,width,height}=await selector.boundingBox();
  const cx=x+width/2,cy=y+height/2,r=Math.min(width,height)*.32;
  await p.mouse.move(cx,cy-r);
  await p.mouse.down();
  await p.mouse.move(cx-r,cy,{steps:6});
  await p.mouse.up();
  assert.match(await selector.getAttribute('aria-label'),/Weather reliability/);
  const comparison=button(p,'Satellite console: compare rotations');
  assert.match(await comparison.getAttribute('aria-description'),/Plan A, season 1, Soybean.*68.2%/);
  await comparison.click();
  await button(p,'Metric dial: Weather reliability, % of replays').press('ArrowRight');
  await button(p,'Back to observation window').click();
  assert.match(await selector.getAttribute('aria-label'),/Estimated net return/);
  assert.match(await comparison.getAttribute('aria-description'),/Plan A, season 1, Soybean.*\$135/);
});

test('a quarter turn around the dial rim changes the reading but not the selected field',async t=>{
  const p=await visit(t,{flat:true});
  await p.locator('#motion').click();
  await button(p,'Satellite console: compare rotations').click();
  const knob=p.getByRole('button',{name:/Metric dial/});
  const {x,y,width,height}=await knob.boundingBox();
  const field=button(p,'Plan A, season 1, Soybean ↓ Visit field');
  assert.ok(await field.isVisible());
  await p.mouse.move(x+width*.5,y+height*.15);
  await p.mouse.down();
  await p.mouse.move(x+width*.85,y+height*.5,{steps:6});
  await p.mouse.up();
  assert.match(await knob.getAttribute('aria-label'),/Irrigation pumped/);
  assert.ok(await field.isVisible());
  await field.click();
  await button(p,'Satellite dish: compare rotations').click();
  assert.ok(await field.isVisible());
});

test('a short landscape screen fits the planting gesture and the console dial',async t=>{
  const p=await visit(t,{phone:true,flat:true});
  await p.setViewportSize({width:844,height:390});
  await button(p,'Earth: visit field in Kansas').tap();
  const first=button(p,'Field — Season 1: Soybean'), seed=button(p,'Wheat seed packet');
  const from=await seed.boundingBox(),dest=await first.boundingBox();
  assert.ok(from.y>=0 && from.y+from.height<390 && dest.y>=0 && dest.y+dest.height<390);
  const client=await p.context().newCDPSession(p);
  const center=r=>({x:r.x+r.width/2,y:r.y+r.height/2});
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[center(from)]});
  // Slow down over the field before releasing. A fast fling makes Chromium
  // consume the next tap as a scroll-stop rather than clicking the dish.
  const a=center(from), b=center(dest);
  for(let i=1;i<=12;i++) {
    const k=1-(1-i/12)**3, x=a.x+(b.x-a.x)*k, y=a.y+(b.y-a.y)*k;
    await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y}]});
  }
  await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await button(p,'Season 1: Wheat').waitFor();
  await button(p,'Satellite dish: compare rotations').tap();
  assert.match(await consoleView(p).innerText(),/mid-October 2026/);
  const dial=await p.getByRole('button',{name:/Metric dial/}).boundingBox();
  assert.ok(dial.y+dial.height<390,'the whole dial should be in reach');
});

test('a missing field print can be retried without losing a planting',async t=>{
  const p=await browser.newPage({reducedMotion:'reduce'});
  t.after(()=>p.close());
  p.setDefaultTimeout(6500);
  await p.route('**/scenes/soilsense.js',route=>route.fulfill({status:200,contentType:'text/javascript',body:''}),{times:1});
  await p.goto(base+'?view=soilsense');
  await button(p,'Earth: visit field in Kansas').click();
  const retry=button(p,'Reload field illustration');
  await retry.waitFor();
  await button(p,'Sorghum seed packet').click();
  await button(p,'Plant Sorghum in season 1').click();
  const photo=button(p,'Season 1: Sorghum');
  const blank=await photo.screenshot();
  await retry.click();
  await p.waitForFunction(()=>document.querySelector('dialog[open] canvas')?.getContext('2d').getImageData(512,320,1,1).data[3]===255,null,{timeout:2400});
  assert.equal(blank.equals(await photo.screenshot()),false);
  assert.equal(await retry.isVisible(),false);
});

test('a late parcel illustration does not outlive a rapid exit or disturb the next visit',async t=>{
  const p=await browser.newPage({reducedMotion:'reduce'});
  p.setDefaultTimeout(7500);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  t.after(async()=>{await p.close();assert.deepEqual(errors,[]);});
  let release;
  const stalled=new Promise(resolve=>{release=resolve;});
  await p.route('**/scenes/soilsense.js',async route=>{await stalled;await route.continue();});
  const loading=p.waitForRequest('**/scenes/soilsense.js');
  await p.goto(base+'?view=soilsense',{waitUntil:'domcontentloaded'});
  await loading;
  await button(p,'Return to star chart').click();
  const pin=p.locator('#pins [data-to=soilsense]');
  await pin.waitFor();
  const ready=p.waitForResponse('**/scenes/soilsense.js');
  release();
  await ready;
  assert.equal(await p.getByRole('dialog').count(),0);
  await pin.press('Enter');
  await button(p,'Earth: visit field in Kansas').click();
  assert.ok(await button(p,'Season 1: Soybean').isVisible());
});
