'use strict';
const {test,before,after} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const url = new URL('?view=betwixt',process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8843/explore/');
let browser;
before(async()=>{ browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']}); });
after(()=>browser?.close());

async function square(t,width=1366,height=768,flat=false){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<600,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  t.after(async()=>{await p.close();assert.deepEqual(errors,[]);});
  if(flat)await p.route('**/three.min.js',r=>r.abort());
  await p.goto(url.href);
  await p.locator(`body[data-renderer=${flat?'illustration':'webgl'}]`).waitFor();
  await button(p,/Nell and Moss/).waitFor();
  return p;
}
const button=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'});
const settle=p=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));

test('Nell’s journal portrait follows the coppers into the purchase and back on revision',async t=>{
  const p=await square(t);
  const journal=p.getByRole('dialog');
  const portrait=name=>journal.getByRole('img',{name});
  await p.keyboard.press('j');
  assert.ok(await portrait(/Nell.*three copper coins/i).isVisible());
  await p.keyboard.press('Escape');
  await p.keyboard.press('w');await settle(p);
  await button(p,'Moss at the toy stall').tap();
  await portrait(/three copper coins/i).dragTo(button(journal,'Buy Moss'));
  await button(p,'Nell carrying Moss').waitFor();
  assert.equal(await button(p,'Moss at the toy stall').count(),0);
  await p.keyboard.press('j');
  const carried=await portrait(/Nell.*Moss/i).screenshot();
  await button(journal,'Revisit Nell').tap();
  await button(journal,'Keep the coins').tap();
  await button(p,'Nell’s three coins').waitFor();
  await button(p,'Moss at the toy stall').waitFor();
  await p.keyboard.press('j');
  const kept=await portrait(/Nell.*three copper coins/i).screenshot();
  assert.ok(!kept.equals(carried),'Revising must also change the painted entry');
});

// Read screen crops in the browser so the test needs no image dependencies.
async function pixels(p,shot){
  return p.evaluate(async png=>{
    const image=new Image();image.src='data:image/png;base64,'+png;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
    const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
    return Array.from(ctx.getImageData(0,0,image.width,image.height).data);
  },shot.toString('base64'));
}

// Compare areas of scarlet wool with the competing prop in the same
// light. Use the projected targets, not exact pixel locations.
async function scarlet(target){
  const data=await pixels(target.page(),await target.screenshot()),reds=[];
  for(let i=0;i<data.length;i+=4)if(data[i]>2*data[i+1] && data[i]>1.6*data[i+2])reds.push(data[i]);
  return reds.sort((a,b)=>b-a)[30] || 0;
}

test('At Fountain steps the scarf leads past the jug to torn Moss, then peeks out of his wrap',async t=>{
  const p=await square(t);
  const tap=name=>button(p,name).tap();
  for(const name of [/Nell and Moss/,'Buy Moss',/Hourglass by/,'Cross the fracture','Step through'])await tap(name);
  await button(p,'Moss in the pool').waitFor();
  for(let i=0;i<2;i++){await p.keyboard.press('w');await settle(p);}
  const jug=await scarlet(button(p,/Red jug/));
  const torn=await scarlet(button(p,'Moss in the pool'));
  assert.ok(jug>75 && torn>jug,`expected a red jug (${jug}) and brighter scarf (${torn})`);
  await tap('Moss in the pool');await tap('Lift Moss out');await settle(p);
  const wrapped=button(p,'Rescued Moss');
  assert.ok(await scarlet(wrapped)>jug,'A fold of scarlet is still visible');
  await wrapped.tap();
  await p.getByRole('dialog').getByRole('img',{name:/Moss wrapped in cloth/}).waitFor();
  await p.keyboard.press('Escape');await p.keyboard.press('r');await settle(p);
  await tap('Return through the fracture');
  await button(p,'Nell carrying Moss').waitFor();
});

test('Lighting the road throws a pool of amber onto the cobbles below the east lane signal',async t=>{
  const p=await square(t);
  for(let i=0;i<3;i++){await p.keyboard.press('w');await settle(p);}
  const signal=button(p,'Signal lantern');
  const r=await signal.boundingBox();
  const clip={x:r.x+r.width*.82,y:r.y+r.height*2.05,width:r.width*.45,height:r.height*.71};
  async function warmth(){
    const data=await pixels(p,await p.screenshot({clip}));
    let sum=0;
    for(let i=0;i<data.length;i+=4)sum+=data[i]-data[i+2];
    return sum/(data.length/4);
  }
  const before=await warmth();
  await signal.tap();await button(p,'Light the road').tap();await settle(p);
  const lit=await warmth();
  assert.ok(lit>before+25,`road warmth: ${before} → ${lit}`);
  await signal.tap();
  await p.getByRole('dialog').getByRole('img',{name:/lantern.*gold flame/i}).waitFor();
});

test('An illustrated wipe keeps both bears inspectable after panning, but allows no rescue until crossing',async t=>{
  const p=await square(t,1366,768,true);
  const tap=name=>button(p,name).tap();
  await tap(/Sealed letter/);await tap('Hide the letter');await tap(/Hourglass by/);
  const slider=p.getByRole('slider');
  for(let i=0;i<4;i++)await slider.press('ArrowLeft');
  const figures=button(p,/Inspect Moss/);
  assert.equal(await figures.count(),2);
  const old=await figures.first().boundingBox();
  await button(p,'End preview').focus();await p.keyboard.press('ArrowLeft');await settle(p);
  assert.ok((await figures.first().boundingBox()).x>old.x,'The shelf and its tap area follow the same pan');
  for(const bear of await figures.all()){
    await bear.tap();
    const d=p.getByRole('dialog');
    assert.ok(await d.getByRole('img',{name:/Torn Moss/}).isVisible());
    assert.equal(await button(d,'Lift Moss out').count(),0);
    await p.keyboard.press('Escape');
  }
  await tap('Cross the fracture');await tap('Step through');
  await tap('Moss in the pool');await tap('Lift Moss out');
  await button(p,'Rescued Moss').waitFor();
  await tap('Return through the fracture');await button(p,'Moss at the toy stall').waitFor();
});

test('Illustrated Wellspring retains the eclipse over its coping, but the other sky is open',async t=>{
  const p=await square(t,390,844,true);
  // The disc sits on the same survey as the red jug, even off centre.
  async function darkness(){
    await settle(p);
    const jug=await button(p,/Red jug|Inspect Jug/).boundingBox();
    const zoom=p.viewportSize().height/1000;
    const clip={x:jug.x+jug.width/2-72*zoom,y:jug.y+jug.height/2-323*zoom,width:36*zoom,height:36*zoom};
    const data=await pixels(p,await p.screenshot({clip}));
    let dark=0;
    for(let i=0;i<data.length;i+=4)if(Math.max(data[i],data[i+1],data[i+2])<105)dark++;
    return dark/(data.length/4);
  }
  assert.ok(await darkness()>.7,'The dark centre must survive the narrow crop');
  await p.keyboard.press('ArrowRight');
  assert.ok(await darkness()>.7,'The eclipse travels with the fountain');
  await p.keyboard.press('Home');
  for(const name of [/Nell and Moss/,'Buy Moss',/Hourglass by/])await button(p,name).tap();
  const slider=p.getByRole('slider');
  await slider.press('Home');
  assert.ok(await darkness()<.2,'The broken arch must not leave a second black sun in the ruin');
  await slider.press('End');assert.ok(await darkness()>.7);
  await button(p,'End preview').tap();await button(p,'Nell carrying Moss').waitFor();
});

async function illustratedRescue(t){
  const p=await square(t,390,844,true);
  for(const name of [/Nell and Moss/,'Buy Moss',/Hourglass by/,'Cross the fracture','Step through'])await button(p,name).tap();
  await button(p,'Moss in the pool').waitFor();
  return p;
}

// Use the painted point, not a locator tap that waits for an unobstructed button.
async function touch(target,down=.5){
  const {x,y,width,height}=await target.boundingBox();
  await target.page().touchscreen.tap(x+width/2,y+height*down);
}

test('A touch low on the illustrated red jug opens the jug, not the book',async t=>{
  const p=await square(t,568,320,true);
  await touch(button(p,/Red jug/),.75);
  assert.ok(await button(p,'Take the blue glass').isVisible());
  await p.keyboard.press('Escape');
  await touch(button(p,/Read the Betwixt and Between book/).getByText('Book'));
  await p.getByRole('dialog').getByRole('heading',{name:'Betwixt and Between'}).waitFor();
});

for(const [width,height,caption] of [[640,480,false],[480,320,true]]){
  test(`The illustrated star chart ${caption?'caption':'centre'} leaves the ruins for the chart at ${width}×${height}`,async t=>{
    const p=await illustratedRescue(t);
    await p.setViewportSize({width,height});
    await p.keyboard.press('ArrowLeft');await p.keyboard.press('ArrowLeft');await settle(p);
    const chart=button(p,'Return to star chart');
    await touch(caption?chart.getByText('Star chart'):chart);
    await p.waitForURL(/view=chart/,{waitUntil:'commit',timeout:5000});
  });
}

test('Rotating the illustrated rescue leaves room to touch the jug, the letter and Return',async t=>{
  const p=await illustratedRescue(t);
  for(const [width,height] of [[640,360],[844,390],[390,844]]){
    await p.setViewportSize({width,height});await settle(p);
    for(const name of ['Moss in the pool',/guard’s letter/i,/Red jug/,'Return through the fracture']){
      const clear=await button(p,name).evaluate(el=>{
        const {x,y,width:w,height:h}=el.getBoundingClientRect();
        return [[.5,.5],[.15,.5],[.85,.5],[.5,.18],[.5,.8]].every(([u,v])=>
          el.contains(document.elementFromPoint(x+u*w,y+v*h)));
      });
      assert.ok(clear,`${name} at ${width}×${height}`);
    }
  }
  await button(p,'Moss in the pool').tap();await button(p,'Lift Moss out').tap();
  await button(p,'Return through the fracture').tap();await button(p,'Nell carrying Moss').waitFor();
});
