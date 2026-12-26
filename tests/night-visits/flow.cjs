// Check the assembled visitor experience, not the book in isolation.
const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8137/explore/';
let browser;
before(async () => {browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL});});
after(async () => browser?.close());
async function enter(t, view, width=1366, height=768, reducedMotion='reduce') {
  const page = await browser.newPage({viewport:{width,height},reducedMotion,hasTouch:width<500});
  page.setDefaultTimeout(7000);
  const errors=[];
  page.on('pageerror', e=>errors.push(e.message));
  t.after(async()=>{await page.close(); assert.deepEqual(errors,[]);});
  await page.goto(new URL(view ? `?view=${view}` : '.',base).href);
  await page.locator(view && view!=='chart' ? '[data-book]:visible' : '#pins .pin:visible').first().waitFor();
  return page;
}
function button(page,name) {return page.getByRole('button',{name,exact:true});}

test('The shelf identifies the project by subject before you open its book',async t=>{
  const page=await enter(t,'',390,844);
  await button(page,'Project books').click();
  const planning=button(page,'PopEngine Event permits');
  await planning.waitFor();
  assert.ok(await planning.getByText('Event permits').isVisible());
  await planning.tap();
  await button(page,'Visit the planning studio').tap();
  await page.locator('body.immersive .passage').waitFor();
  const next=button(page,'Next viewpoint');
  const target=await next.getAttribute('title');
  assert.ok(target);
  await page.locator('.bearing').focus();
  await page.keyboard.press('Tab');
  assert.ok(await next.evaluate(el=>document.activeElement===el));
  assert.ok(await next.getByText(target,{exact:true}).isVisible());
  await page.keyboard.press('Enter');
  assert.ok(await button(page,target+' · Return to start').isVisible());
});

test('A chart flight reaches the drawing table even if the 3D studio is late',async t=>{
  const page=await enter(t,'chart');
  await page.locator('body.immersive #world-view').waitFor();
  await button(page,'Ambient motion').click();
  let release;
  const stalled=new Promise(resolve=>{release=resolve;});
  await page.route('**/scenes/borough.js',async r=>{await stalled;await r.continue();});
  try {
    await page.locator('#pins [data-to=popengine]').click();
    await page.waitForURL(/view=popengine/);
    await page.locator('img.nv-landing[data-world=popengine]').waitFor({timeout:3000});
  } finally {release();}
  await page.locator('body.immersive .passage').waitFor();
  await page.locator('.nv-landing').waitFor({state:'detached'});
  assert.ok(await button(page,'Return to star chart').isVisible());
});

test('A tap on the exposed telescope stops at the chart until a second tap selects renshuu',async t=>{
  const page=await enter(t,'chart',430,320);
  await page.locator('body.immersive #pins [data-to=popengine]').tap();
  await page.locator('body.immersive .passage').waitFor();
  await page.evaluate(()=>document.fonts.ready);
  // The telescope mesh and the next chart's renshuu label share this point.
  const point=[373,275];
  assert.equal(await page.evaluate(xy=>document.elementFromPoint(...xy).id,point),'world-view');
  const visits=[];
  page.on('framenavigated',frame=>{
    if(frame===page.mainFrame()) visits.push(new URL(frame.url()).searchParams.get('view'));
  });
  await page.touchscreen.tap(...point);
  const target=await page.evaluate(xy=>document.elementFromPoint(...xy).closest('[data-to]')?.dataset.to,point);
  assert.deepEqual(visits,['chart']);
  assert.equal(target,'renshuu');
  await page.touchscreen.tap(...point);
  await page.locator('body.immersive .passage').waitFor();
  assert.deepEqual(visits,['chart','renshuu']);
});

test('Attic close-ups leave the object in sight above the card on a phone',async t=>{
  const page=await enter(t,'',390,844);
  await page.locator('body.immersive #world-view').waitFor();
  for(const name of ['Contact','Résumé']) {
    await button(page,name).tap();
    const card=await page.locator('.sheet').boundingBox();
    assert.ok(card.y>=400 && card.y+card.height<=844, `${name} hides the object`);
    await button(page,'Close note').tap();
  }
});

test('Radio sound is opt-in, can be muted on the chart, and never gates contact or résumé',async t=>{
  const page=await enter(t,'');
  await button(page,'Contact').click();
  assert.ok(await button(page,'Copy address').isVisible());
  const dial=button(page,'Room sound');
  assert.ok(await dial.isVisible());
  assert.equal(await dial.getAttribute('aria-pressed'),'false');
  await dial.click();
  await page.getByRole('button',{name:'Room sound',pressed:true}).waitFor();
  await page.keyboard.press('Escape');
  await button(page,'Projects').click();
  await button(page,'Mute room sound').click();
  assert.ok(!await button(page,'Mute room sound').isVisible());
  await page.locator('#leave-telescope').click();
  await button(page,'Résumé').click();
  assert.ok(await page.getByRole('link',{name:/Open résumé/}).isVisible());
  await page.keyboard.press('Escape');
  assert.ok(await button(page,'Résumé').evaluate(b=>document.activeElement===b));
});

test('The guide and the radio mute key have separate reaches on a narrow phone',async t=>{
  const page=await enter(t,'',320,568);
  await page.locator('body.immersive #world-view').waitFor();
  await button(page,'Contact').tap();
  await button(page,'Room sound').tap();
  await page.getByRole('button',{name:'Room sound',pressed:true}).waitFor();
  await page.keyboard.press('Escape');
  await button(page,'Projects').tap();
  await page.locator('body.immersive #pins [data-to=soilsense]').tap();
  await page.locator('body.immersive .finder').waitFor();
  const guide=button(page,'Open field guide'), mute=button(page,'Mute room sound');
  const g=await guide.boundingBox(), m=await mute.boundingBox();
  assert.ok(g.x+g.width<=m.x && m.x+m.width<=320,JSON.stringify({g,m}));
  await page.touchscreen.tap(g.x+g.width-3,g.y+g.height/2);
  await page.getByRole('dialog',{name:'Field guide'}).waitFor();
  await page.keyboard.press('Escape');
  await page.touchscreen.tap(m.x+3,m.y+m.height/2);
  assert.ok(!await mute.isVisible());
  await guide.tap();
  await button(page,'Star chart').tap();
  await page.locator('body.immersive #pins [data-to=planet]').waitFor();
});

test('The lamp controls the room, a stamped spine opens the shelf, and the plushies lead to the chart',async t=>{
  const page=await enter(t,'');
  await page.locator('body.immersive #world-view').waitFor();
  await page.mouse.click(205,403);
  assert.equal(await page.locator('#mood').inputValue(),'moon');
  await page.mouse.click(1132,268);
  await button(page,'PopEngine Event permits').click();
  await page.getByRole('heading',{name:'PopEngine',exact:true}).waitFor();
  await button(page,'Back to shelf').click();
  assert.equal(await page.locator('.nv-cover').count(),5);
  await page.keyboard.press('Escape');
  await page.mouse.click(594,555);
  await page.getByRole('heading',{name:'Through the telescope'}).waitFor({state:'attached'});
});

test('A shelf selection offers cancellable travel; the studio book returns directly to the same plan',async t=>{
  const page=await enter(t,'',1366,768,'no-preference');
  await page.locator('body.immersive #world-view').waitFor();
  const attic=page.url();
  await page.mouse.click(1132,268);
  await button(page,'PopEngine Event permits').click();
  const title=page.getByRole('heading',{name:'PopEngine',exact:true});
  await title.waitFor();
  const visit=button(page,'Visit the planning studio');
  await visit.click();
  await page.keyboard.press('Escape');
  assert.equal(page.url(),attic);
  assert.ok(await title.isVisible());
  assert.ok(await visit.evaluate(el=>document.activeElement===el));

  await page.keyboard.press('Enter');
  await page.waitForURL(/view=popengine/);
  const plan=page.getByRole('button',{name:/Plan the show/});
  await plan.click();
  await button(page,'Move stage to warehouse').click();
  await button(page,'Back to studio').click();
  await button(page,'Read the PopEngine book').click();
  await visit.click();
  assert.equal(await page.getByRole('dialog',{name:'Project books'}).isVisible(),false);
  await plan.click();
  assert.ok(await button(page,'Move stage to street').isVisible());
});

test('A failed invitation opens the War sample; switching examples leaves the town alone',async t=>{
  const page=await enter(t,'betwixt');
  await button(page,'Nell and Moss at the toy stall').click();
  await button(page,'Buy Moss').click();
  await button(page,'Sealed letter for the guard').click();
  await button(page,'Hide the letter').click();
  await button(page,'Signal lantern').click();
  await button(page,'Light the road').click();
  await button(page,'Read the Betwixt and Between book').click();
  assert.equal(await button(page,'War').getAttribute('aria-pressed'),'true');
  await button(page,'Truce').click();
  await page.keyboard.press('Escape');
  await page.getByText('The talks failed',{exact:true}).waitFor();
});

test('First touch: use the garden objects without floating labels; the chart remembers just that visit',async t=>{
  const page=await enter(t,'doodle-do',390,844);
  await page.locator('body.immersive .planet-live').first().waitFor();
  const cover=button(page,'Read the Doodle-Do book');
  const lens=button(page,'Return to star chart');
  for (const [control,name] of [[cover,'Book'],[lens,'Star chart']]) {
    const tag=control.getByText(name,{exact:true});
    assert.equal(await tag.isVisible(),false,`${name} must be on the model, not over the glass`);
    assert.ok(await reachable(control));
    const bounds=await control.boundingBox();
    assert.ok(bounds.width>=44 && bounds.height>=44);
  }
  await cover.tap();
  await page.getByRole('heading',{name:'Doodle-Do',exact:true}).waitFor();
  await page.keyboard.press('Escape');
  await lens.tap();
  const garden=page.locator('#pins [data-to=planet]');
  await garden.waitFor();
  assert.match(await garden.getAttribute('aria-description')||'',/Visited/);
  assert.equal(await page.locator('#pins [aria-description*="Visited"]').count(),1);
});
async function reachable(control) {
  return control.evaluate(b=>{
    const r=b.getBoundingClientRect();
    return [r.top+4,r.bottom-4].every(y=>b.contains(document.elementFromPoint(r.x+r.width/2,y)));
  });
}

for(const view of ['doodle-do','soilsense','popengine','renshuu','betwixt']) {
  test(`The field guide works away from the shelf without blocking the view: ${view}`,async t=>{
    const page=await enter(t,view,390,844);
    await page.locator('.passage').waitFor();
    await page.keyboard.press('d');
    await page.keyboard.press('d');
    const guide=button(page,'Open field guide');
    assert.ok(await guide.isVisible());
    const route=page.getByRole('dialog',{name:'Field guide'});
    await guide.tap();
    await route.waitFor();
    await page.keyboard.press('Escape');
    await route.waitFor({state:'hidden'});
    assert.ok(await guide.evaluate(el=>el===document.activeElement));
    await guide.tap();
    await button(page,'Project book').tap();
    await page.getByRole('dialog',{name:'Project books'}).waitFor();
    await page.keyboard.press('Escape');
    await guide.tap();
    await button(page,'Star chart').tap();
    await page.waitForURL(/view=chart/);
    await page.locator('#pins [data-to=planet]').waitFor();
    assert.equal(await route.count(),0);
  });
}

for(const [view,canvas,width,height] of [['betwixt','#depth',852,393],['doodle-do','#world-view',390,844]]) {
  test(`Keyboard focus stays on Open field guide through a resize: ${view}`,async t=>{
    const page=await enter(t,view,844,390);
    const guide=button(page,'Open field guide');
    await button(page,'Next viewpoint').focus();
    await page.keyboard.press('Tab');
    assert.ok(await guide.evaluate(el=>el.matches(':focus-visible')));
    const before=await page.locator(canvas).getAttribute('width');
    await page.setViewportSize({width,height});
    // Both viewers rebuild the route in the same resize callback as the backing store.
    await page.locator(`${canvas}:not([width="${before}"])`).waitFor();
    assert.ok(await guide.evaluate(el=>el.matches(':focus-visible')),'resize dropped keyboard focus');
    await page.keyboard.press('Enter');
    await page.getByRole('dialog',{name:'Field guide'}).waitFor();
    await page.keyboard.press('Escape');
    assert.ok(await guide.evaluate(el=>document.activeElement===el));
  });
}

for (const [view,title] of [['popengine','PopEngine'],['doodle-do','Doodle-Do'],['renshuu','renshuu'],['soilsense','SoilSense']]) {
  test(`A cropped shelf still responds to a tap on the exposed book: ${view}`,async t=>{
    const page=await enter(t,view,480,320);
    await page.locator('body.immersive .passage').waitFor();
    // Simulate the edge of the frame by taking a measured point from the
    // actual projected front board, not the bounding box of its HTML button.
    const point=await page.evaluate(async()=>{
      const align=NVPerch.align;
      let xy;
      NVPerch.align=(node,model,camera,w,h)=>{
        const fitted=align(node,model,camera,w,h);
        const cover=new THREE.Vector3(-.88,.41,.12).applyMatrix4(model.matrixWorld).project(camera);
        const x=w*(1+cover.x)*.5,y=h*(1-cover.y)*.5;
        if(!fitted&&x>1&&x<w-1&&y>1&&y<h-1 && document.elementFromPoint(x,y)?.id==='world-view') xy={x,y};
        return fitted;
      };
      for(let n=0;n<60&&!xy;n++) {
        viewer.turn(n===0?0:n<=20?-.016:.016);
        await new Promise(requestAnimationFrame);
      }
      NVPerch.align=align;
      return xy;
    });
    assert.ok(point,'expose the book beside a partially cropped telescope');
    await page.touchscreen.tap(point.x,point.y);
    await page.getByRole('dialog',{name:'Project books'}).waitFor({timeout:2000});
    await page.getByRole('heading',{name:title,exact:true}).waitFor();
  });
}

for(const history of ['market','other town']) {
  test(`Wellspring: the angled book cover opens the reader in the ${history}`,async t=>{
    const page=await enter(t,'betwixt',390,844);
    await page.setViewportSize({width:1280,height:720});
    await page.locator('body[data-renderer=webgl] .passage').waitFor();
    if (history==='other town') {
      for(const name of [/Nell and Moss/,'Buy Moss',/Hourglass by the journal/,/Cross the fracture/,'Step through']) {
        await page.getByRole('button',{name}).first().tap();
      }
    }
    for(const key of 'wwddd') await page.keyboard.press(key);
    const book=page.locator('#wb-ground .nv-modeled [data-book]');
    await book.waitFor();
    // The lower right corner leans across the split with the telescope.
    if (history==='market') await page.mouse.click(635,636);
    else await page.touchscreen.tap(635,636);
    await page.locator('#wb-project[open],#pins [data-to=betwixt]').first().waitFor();
    assert.ok(await page.locator('#wb-project[open]').isVisible(),'the cover should not leave the square');
    await page.keyboard.press('Escape');
    assert.ok(await book.evaluate(el=>document.activeElement===el));
    await page.keyboard.press('Enter');
    await page.locator('#wb-project[open]').waitFor();
    await page.keyboard.press('Escape');
    await page.touchscreen.tap(645,568);
    await page.waitForURL(/view=chart/);
  });
}

test('Wellspring: the book remains usable at the edge of the square',async t=>{
  const page=await enter(t,'betwixt',1120,760);
  await page.locator('body[data-renderer=webgl] .passage').waitFor();
  await page.keyboard.press('a');
  await page.locator('#wb-ground .nv-away').waitFor();
  await page.mouse.click(953,696);
  await page.locator('#wb-project[open]').waitFor({timeout:2500});
});

test('Wellspring: tabbing past the jug shows both shortcuts even beyond the shelf',async t=>{
  const page=await enter(t,'betwixt',844,390);
  await page.locator('body[data-renderer=webgl] .passage').waitFor();
  await page.keyboard.press('w');await page.keyboard.press('w');
  await page.locator('#wb-ground .nv-away').waitFor();
  await page.locator('[data-do=jug]').focus();
  for(const key of ['book','chart']) {
    await page.keyboard.press('Tab');
    assert.ok(await page.locator(`[data-${key}]`).evaluate(el=>{
      const r=el.getBoundingClientRect();
      return el.matches(':focus-visible') && getComputedStyle(el.parentElement).opacity==='1' &&
        r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight;
    }),key);
  }
  await page.keyboard.press('Enter');
  await page.waitForURL(/view=chart/);
});

for(const [object,x,y] of [['book',589,360],['telescope',628,354],['toys',682,369]]) {
  test(`Wellspring: touch the cropped ${object} after panning at the fountain`,async t=>{
    const page=await enter(t,'betwixt',390,844);
    await page.setViewportSize({width:844,height:390});
    await page.locator('body[data-renderer=webgl] .passage').waitFor();
    await page.keyboard.press('w');await page.keyboard.press('w');
    await page.mouse.move(370,120);await page.mouse.down();
    await page.mouse.move(370,100,{steps:5});await page.mouse.up();
    await page.locator('#wb-ground .nv-away').waitFor();
    assert.equal(await page.locator('dialog[open]').count(),0);
    await page.touchscreen.tap(x,y);
    if(object==='book') await page.locator('#wb-project[open]').waitFor({timeout:2500});
    else await page.waitForURL(/view=chart/,{timeout:2500});
  });
}

test('Foldout ink stays as dark in the studio as on the attic shelf',async t=>{
  const page=await enter(t,'popengine');
  await button(page,'Read the PopEngine book').click();
  await button(page,'Next spread').click();
  const rule=page.getByText('How the rule runs',{exact:true});
  assert.equal(await rule.evaluate(e=>getComputedStyle(e).color),'rgb(56, 34, 31)');
  await rule.click();
  assert.ok(await page.getByText(/Git tracks changes/).isVisible());
});

for (const [width,height] of [[1366,768],[390,844],[320,568]]) {
  test(`SoilSense: both page turns are within reach before scrolling (${width}×${height})`,async t=>{
    const page=await enter(t,'soilsense',width,height);
    await button(page,'Read the SoilSense book').click();
    const next=button(page,'Next spread');
    await next.waitFor();
    await page.evaluate(()=>document.fonts.ready);
    assert.ok(await reachable(next),'the page turn is hidden beyond the bottom of the book');
    await next.click();
    const prev=button(page,'Previous spread');
    assert.ok(await reachable(prev));
    await prev.click();
    assert.ok(await button(page,'Visit the satellite').isVisible());
  });
}

test('SoilSense: scrolling the paper leaves both corners usable and each turn starts at the heading',async t=>{
  const page=await enter(t,'soilsense',320,568);
  await button(page,'Read the SoilSense book').tap();
  const title=page.getByRole('heading',{name:'SoilSense',exact:true});
  await title.waitFor();
  await page.evaluate(()=>document.fonts.ready);
  for (const [turn,last,heading] of [
    ['Next spread','Inspect the planner screenshot',page.getByRole('heading',{name:'From paper to citation'})],
    ['Previous spread','Exclude passage',title]
  ]) {
    const arrow=button(page,turn);
    const corner=await arrow.boundingBox();
    const control=button(page,last);
    await control.evaluate(el=>el.scrollIntoView({block:'end'}));
    assert.ok(await reachable(control),last);
    assert.deepEqual(await arrow.boundingBox(),corner,'the page moved the arrow');
    assert.ok(await reachable(arrow),turn);
    await page.touchscreen.tap(corner.x+corner.width/2,corner.y+corner.height/2);
    await heading.waitFor();
    assert.ok(await reachable(heading),'the turn restored a stale scroll position');
  }
});
