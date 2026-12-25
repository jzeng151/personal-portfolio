// Run against the static site, like entry.cjs. Use a clean browser context per visit.
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8843/explore/';
let browser;
before(async()=>{browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});});
after(()=>browser?.close());
async function open(t, route='', live=false, width=390, height=844) {
  const context=await browser.newContext({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const p=await context.newPage();
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  t.after(async()=>{await context.close();assert.deepEqual(errors,[]);});
  if(!live) await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:get.call(this,type,...args);};
  });
  p.setDefaultTimeout(6000);
  await p.goto(base+route);
  return p;
}
test('an undiscovered bookmark opens the ordinary attic, without fetching the mystery',async t=>{
  const p=await open(t,'?view=relay');
  assert.equal(await p.locator('#title').innerText(),'The attic');
  assert.equal(new URL(p.url()).searchParams.get('view'),'attic');
  assert.equal(await p.getByRole('button',{name:/hatch/i}).count(),0);
  assert.ok(!await p.evaluate(()=>performance.getEntriesByType('resource').some(r=>/records\.js|station\.js/.test(r.name))));
  for(const id of ['personal','resume','contact','explore','library']) {
    const control=p.locator('#pins [data-to='+id+']');
    assert.equal(await control.count(),1,id);
    assert.ok(await control.evaluate(b=>{const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),id);
  }
});

test('the bookcase itself can be tapped away from its label',async t=>{
  const p=await open(t,'',true,1344,800);
  await p.locator('body.immersive #world-view').waitFor({timeout:15000});
  const point={x:1200,y:287};
  assert.equal(await p.evaluate(({x,y})=>document.elementFromPoint(x,y).id,point),'world-view');
  await p.touchscreen.tap(point.x,point.y);
  await p.locator('#nv-library[open]').waitFor();
  await p.keyboard.press('Escape');
  await p.locator('#nv-library[open]').waitFor({state:'hidden'});
  assert.equal(await p.locator('#title').innerText(),'The attic');
});

test('a project has a book within reach without leaving the scene',async t=>{
  const p=await open(t);
  for(const view of ['doodle-do','soilsense','popengine','renshuu']){
    await p.goto(base+'?view='+view);
    const book=p.locator('.nv-perch [data-book]');
    assert.equal(await book.count(),1,view);
    assert.ok(await book.evaluate(b=>{const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),view);
  }
});

test('a returning visitor resumes the radio and can go back to their attic',async t=>{
  const p=await open(t);
  await p.evaluate(()=>localStorage.setItem('nv.hatch','open'));
  await p.goto(base+'?view=relay');
  const button=name=>p.getByRole('button',{name,exact:true});
  await button('Radio').click();
  await button('Fit spare fuse').click();
  await p.reload();
  await button('Fuse fitted').waitFor();
  await p.keyboard.press('Escape');
  await button('Upstairs').click();
  await p.locator('body.attic-home').waitFor();
  await button('Go down through the lit hatch').click();
  await button('Radio').waitFor();
});

test('shelf → book → illustration and back to the same project book',async t=>{
  const p=await open(t);
  await p.locator('[data-to=library]').click();
  await p.locator('.nv-cover[data-volume=planet]').click();
  await p.locator('.nv-portal').click();
  await p.locator('body[data-screen=planet]').waitFor();
  await p.locator('[data-book]').press('Enter');
  await p.locator('.nv-binding h2').waitFor();
  assert.equal(await p.locator('.nv-binding h2').innerText(),'Doodle-Do');
  await p.keyboard.press('Escape');
  assert.ok(await p.locator('[data-book]').evaluate(e=>e===document.activeElement));
});

test('a fresh visit from the journal to the last call; cassette, folder and archive survive',async t=>{
  const p=await open(t);
  const tap=selector=>p.locator(selector).tap();
  const press=name=>p.locator('#soundings').getByRole('button',{name,exact:true}).tap();
  const read=()=>p.locator('[data-feed]').innerText();
  const stored=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('nv.room.1')).now);
  await tap('[data-to=personal]');
  for(let n=0;n<3;n++)await tap('.nv-change');
  assert.ok(await p.locator('body.ink-light').count());
  await tap('.nv-next');await tap('.nv-next');await tap('.nv-pocket');
  for(const tile of [4,5,2,3,6])await tap(`[data-tile="${tile}"]`);
  await p.locator('.nv-lit [data-tile="0"]').waitFor();
  await tap('.nv-enter');
  await press('Blank tapes');await press('Load blank cassette');await press('Record');
  await press('← Desk');await press('Duty desk');
  await press('Shore party · night');await press('Photograph');await press('Take photograph');
  await press('Open folder');await press('Return to source');await press('Shore party · morning');await press('Take to folder');
  await press('Radio');await press('Fit spare fuse');
  for(const [dial,key,arrow] of [['rx','Home','ArrowRight'],['tx','End','ArrowLeft']]){
    await p.locator(`[name=${dial}]`).press(key);
    for(let i=0;i<8;i++)await p.keyboard.press(arrow);
  }
  await p.locator('[name=call]').fill('Haru Mori');await press('Transmit');
  assert.match(await read(),/outside/);
  await press('How did you get down there?');assert.match(await read(),/rabbit/);
  await press('Could you hear anyone on the radio?');
  const share=async (value,text)=>{
    const before=await read();
    await p.getByRole('combobox',{name:'Read from your folder'}).selectOption(value);
    assert.equal(await read(),before,'selection is silent');
    await press(text);
  };
  await share('instant-1','They called your name outside the garage. Did you hear them?');
  await press('Was the rabbit still with you when they called?');assert.match(await read(),/already gone/);
  await p.reload();await p.locator('[data-feed]').waitFor();assert.match(await read(),/already gone/);
  await share('record-morning','They were still looking the next morning. October 17th, 1996.');
  await press('What’s the last thing you remember hearing?');await press('Stay on the line');
  assert.match(await read(),/Click. Click./);await press('Transmit');await press('Transmit');
  assert.match(await read(),/Thanks for staying with me/);
  assert.deepEqual((await stored()).radio.tape.slice(-4).map(l=>l.side),['RX','TX','TX','RX']);
  await press('Tape 01');await press('Stop recording');await press('Mark tape');
  await p.locator('[data-note]').fill('Last call');await press('Folder');await press('Play from mark');
  assert.match(await read(),/Thanks for staying with me/);
  await press('← Desk');await press('Past visits');await press('Archive & start a fresh visit');
  assert.equal((await stored()).radio.tape.length,0);
  await press('Past visits');await tap('[data-old="0"]');assert.equal((await stored()).radio.phase,'done');
  await press('Upstairs');await tap('[data-to=personal]');
  assert.equal(await p.locator('.nv-journal').getAttribute('data-color'),'3');
  assert.notEqual(await p.locator('.nv-journal .nv-note').evaluate(e=>getComputedStyle(e).display),'flex');
});

test('optional evidence: pockets, projector, chart pins, printed replies and comparison',async t=>{
  const p=await open(t,'',false,320);
  await p.evaluate(()=>localStorage.setItem('nv.hatch','open'));
  await p.goto(base+'?view=relay');
  const press=name=>p.locator('#soundings').getByRole('button',{name,exact:true}).click();
  await press('Island map');await press('B3');await press('B4');await p.reload();
  assert.equal(await p.locator('.nv-pins output').innerText(),'B3 → B4');
  await press('Old landing · illustration');assert.match(await p.locator('.nv-leaf').innerText(),/October 1993/);
  await press('← Desk');await press('Logbooks');assert.equal(await p.locator('[data-page=carbon]').count(),0);
  await press('Inside back cover');await press('Loose sheet 2');await press('Take to folder');
  await press('← Desk');await press('Projector');await press('Next slide');await press('Photograph');await press('Take photograph');
  await press('Open folder');await press('Light table');await press('Place copy');
  assert.equal(await p.locator('.wb-paper').evaluate(e=>getComputedStyle(e).padding),'0px');
  await press('← Desk');await press('Terminal');await press('Report distress call');
  await p.locator('[name=grid]').fill('B4');await p.locator('[name=photo]').selectOption({index:1});await press('Send update');
  await p.locator('[data-printout] .wb-print').waitFor();await press('Print reply');await press('Folder');
  assert.match(await p.locator('.nv-leaf').innerText(),/old ferry landing/);
  assert.ok(await p.locator('#soundings').evaluate(e=>e.scrollWidth<=e.clientWidth));
});

async function station(t){
  const p=await open(t);
  await p.evaluate(()=>localStorage.setItem('nv.hatch','open'));
  await p.goto(base+'?view=relay');
  await p.locator('.nv-room').waitFor();
  return p;
}
const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('nv.room.1')).now);
const click=(p,name)=>p.locator('#soundings').getByRole('button',{name,exact:true}).click();

test('a return downstairs reads changes made from another tab while upstairs',async t=>{
  const a=await station(t);await click(a,'Upstairs');
  const b=await a.context().newPage();await b.goto(base+'?view=relay');
  await click(b,'Radio');await click(b,'Fit spare fuse');await click(b,'Folder');
  await b.locator('.nv-note textarea').fill('West gate');await click(b,'File note');
  await click(b,'← Desk');await click(b,'Upstairs');await b.close();
  await a.locator('[data-to=hatch]').click();await a.locator('.nv-room').waitFor();
  assert.equal((await saved(a)).items[0]?.text,'West gate');
  await a.reload();await click(a,'Radio');await a.locator('[data-fuse]:disabled').waitFor();
});

test('two open stations: stale tabs cannot erase an edit with auto-save, pagehide or a new action',async t=>{
  const a=await station(t);
  const b=await a.context().newPage();await b.goto(base+'?view=relay');await b.locator('.nv-room').waitFor();
  await click(a,'Folder');await a.locator('.nv-note textarea').fill('West gate');await click(a,'File note');
  await b.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
  assert.equal((await saved(a)).items[0]?.text,'West gate');
  await b.getByRole('button',{name:'Continue here'}).click({timeout:4000});
  await b.locator('.nv-leaf').getByText('West gate',{exact:true}).waitFor({timeout:5000});
  await click(b,'Radio');await click(b,'Fit spare fuse');
  await a.reload();await a.locator('[data-fuse]:disabled').waitFor();
  assert.equal((await saved(a)).items[0]?.text,'West gate');
});

async function twoCalls(t){
  const p=await station(t);
  await p.locator('.nv-signal:not(:empty)').waitFor();
  for(const name of ['Blank tapes','Load blank cassette','Record'])await click(p,name);
  await p.waitForFunction(()=>document.querySelector('[data-counter]')?.textContent==='00:01');
  await click(p,'Radio');await click(p,'Fit spare fuse');
  for(const name of ['Alpha','Beta']){
    await p.locator('[name=call]').fill(name);await click(p,'Transmit');
  }
  await click(p,'Tape 01');await click(p,'Stop recording');
  assert.match(await p.locator('[data-feed]').innerText(),/Beta/);
  return p;
}

test('cassette notes follow the playhead, not the last button that created a mark',async t=>{
  const p=await twoCalls(t);
  await click(p,'Mark tape');
  const input=p.locator('[data-note]');await input.fill('Beta note');
  await click(p,'Previous transmission');
  assert.equal(await input.isVisible(),false);
  await click(p,'Mark tape');await input.fill('Alpha note');await click(p,'Next transmission');
  assert.equal(await input.inputValue(),'Beta note');await input.fill('Second');
  await click(p,'Previous transmission');assert.equal(await input.inputValue(),'Alpha note');
  await click(p,'Folder');await click(p,'Play from mark');assert.equal(await input.inputValue(),'Alpha note');
  await p.waitForFunction(()=>document.querySelector('[data-note]')?.value==='Second');
  assert.deepEqual((await saved(p)).radio.marks.map(m=>m.note),['Second','Alpha note']);
});

for(const source of ['blank leader','unrecorded live call'])test(`no transcript or bookmark: ${source}`,async t=>{
  const p=await twoCalls(t);
  await click(p,'Mark tape');await p.locator('[data-note]').fill('Keep Beta');
  if(source==='blank leader'){
    await click(p,'Rewind');assert.match(await p.locator('[data-feed]').innerText(),/Leader/);
  }else{
    await p.locator('[data-live]').click();await click(p,'Radio');
    await p.locator('[name=call]').fill('Gamma');await click(p,'Transmit');await click(p,'Tape 01');
    assert.match(await p.locator('[data-feed]').innerText(),/Gamma/);
  }
  for(const name of ['Mark tape','Print transcript'])assert.ok(await p.getByRole('button',{name,exact:true}).isDisabled(),name);
  await p.reload();await p.locator('[data-mark]:disabled').waitFor();
  assert.equal((await saved(p)).radio.marks[0].note,'Keep Beta');
  assert.equal((await saved(p)).items.length,1);
  await p.locator('[data-cue]').click();await click(p,'Print transcript');
  assert.match((await saved(p)).items.at(-1).text,/Beta/);
});

test('an incoming call leaves the labels on all the desk equipment readable',async t=>{
  const p=await station(t);
  await click(p,'Radio');await p.locator('[name=rx]').focus();
  for(let i=0;i<3;i++)await p.keyboard.press('ArrowRight');
  await click(p,'← Desk');
  await p.locator('.nv-signal:not(:empty)').waitFor();
  const covered=await p.locator('.nv-prop b').evaluateAll(labels=>{
    const y=document.querySelector('.nv-signal').getBoundingClientRect().top;
    return labels.filter(b=>b.getBoundingClientRect().bottom>y).map(b=>b.innerText);
  });
  assert.deepEqual(covered,[]);
});

test('if the loft extension cannot load, regular navigation and contact still work',async t=>{
  const p=await open(t);
  await p.route('**/keepsakes/loft.js',r=>r.abort());await p.reload();
  await p.locator('[data-to=contact]').click();await p.locator('#copy-email').waitFor();
  await p.keyboard.press('Escape');await p.locator('[data-to=explore]').click();
  await p.locator('[data-to=planet]').click();await p.locator('[data-to=problem]').click();
  await p.locator('.sheet').waitFor();
});
