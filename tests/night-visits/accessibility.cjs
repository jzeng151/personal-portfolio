// Run against the served working tree. Third-party editor content is out of scope.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const axe = require.resolve('axe-core/axe.min.js');
const base = process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8891/explore/';
const tags = ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'];
const results = [];

async function check(page, key, state) {
  await page.addScriptTag({path:axe});
  const report = await page.evaluate(tags => window.axe.run(document, {runOnly:{type:'tag',values:tags}}), tags);
  results.push({key, state, browser:page.context().browser().version(), axe:report.testEngine.version,
    violations:report.violations.map(r => ({rule:r.id,nodes:r.nodes.map(n => ({target:n.target, summary:n.failureSummary}))})),
    incomplete:report.incomplete.map(r => ({rule:r.id,nodes:r.nodes.length}))});
}
async function walk(browser, live, width, height) {
  const page = await browser.newPage({viewport:{width,height}, hasTouch:width<500, isMobile:width<500, reducedMotion:'reduce'});
  page.setDefaultTimeout(7000);
  const key = `${live?'webgl':'illustrated'}-${width}`;
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  const select = id => page.locator(`[data-to="${id}"]`).press('Enter');
  const activate = name => page.getByRole('button',{name, exact:typeof name==='string'}).click();
  const snap = state => check(page, key, state);
  try {
    // Avoid sharing user data or following an unrelated app's iframe in this scan.
    await page.route('https://doodledo.xyz/**', route => route.abort());
    // These are separate from the classic walkthroughs below. A clean arrival
    // scan cannot detect inaccessible controls inside a closed book or dialog.
    await page.goto(base);
    await select('library');
    await page.locator('.nv-cover').first().waitFor();
    await snap('project-shelf');
    await page.locator('.nv-cover[data-volume=betwixt]').click();
    await page.locator('.nv-portal img').evaluate(image=>image.decode());
    await snap('project-book');
    for (const [id,name] of [['doodle-do',/Paint at the easel/],['soilsense',/Earth: visit/i],
        ['popengine',/Plan the show/],['renshuu',/Open shoulder bag/],['betwixt',/Nell and Moss/]]) {
      await page.goto(base+'?view='+id);
      await page.getByRole('button',{name}).waitFor();
      if (id==='betwixt') await page.waitForSelector(live?'body[data-renderer=webgl]':'body[data-renderer=illustration]');
      else await page.waitForSelector(live?'body.immersive .passage':'body[data-graphics-error] #retry-3d');
      await page.evaluate(()=>document.fonts.ready);
      await snap(id+'-arrival');
      if (live) {
        await activate('Open field guide');
        await page.getByRole('dialog',{name:'Field guide'}).waitFor();
        await snap(id+'-guide');
        await page.keyboard.press('Escape');
        await page.locator('.route-folio').waitFor({state:'detached'});
      }
      if (id==='doodle-do') {
        await activate(name);
        await snap('easel');
      } else if (id==='soilsense') {
        await activate(name);
        await activate(/Season 2.*Wheat/i);
        await activate('Sorghum seed packet');
        await activate('Plant Sorghum in season 2');
        await snap('planted-field');
        await activate(/Satellite dish/);
        await snap('rotation-console');
      } else if (id==='popengine') {
        await activate(name);
        await activate('Move stage to warehouse');
        await snap('warehouse');
        await activate('Inspect planning board');
        await snap('planning-board');
      } else if (id==='renshuu') {
        await activate(/Open shoulder bag/);
        await activate('Open the neighborhood map');
        await activate('Show route to croquette stall');
        await snap('neighborhood-map');
        await activate('Walk to croquette stall');
        await activate('Visit the croquette stall');
        await snap('croquette-stall');
        await activate(/Point to a croquette/);
        await activate(/One, please/);
        await snap('croquette-order');
        await page.keyboard.press('Escape');
        await activate(/Open.*bag/i);
        await snap('shoulder-bag');
      } else if (id==='betwixt') {
        await activate(/Red jug/);
        await activate('Take the blue glass');
        await activate(/Hourglass by/);
        await page.getByRole('slider').press('ArrowRight');
        await snap('hourglass');
        await activate('End preview');
        await activate(/Writer’s journal/);
        await activate('Story Graph');
        await snap('story-graph');
      }
    }
    // Retain the original walkthrough coverage, including the hosted editor.
    await page.goto(base+'?view=chart&controls=classic');
    await page.waitForFunction(live => document.querySelector('#mode-label').textContent === (live?'Live 3D':'Illustrated view'),live);
    await snap('chart');
    async function enter(id) {
      await select(id);
      await page.waitForFunction(live=>live?document.body.classList.contains('immersive'):document.querySelector('#art').naturalWidth>0,live);
    }
    await select('betwixt');
    await page.locator('body.between #pull').waitFor();await snap('initial-split');
    await page.locator('#toMarket').click();await page.locator('body[data-view=market]:not(.between)').waitFor();await snap('market');
    await page.locator('#pull').press('ArrowLeft');await snap('compare');
    await page.locator('#pull').press('Home');await page.locator('body[data-view=ruins]').waitFor();await snap('ruins');
    await page.locator('#inspect').click();await snap('story-link');await page.keyboard.press('Escape');
    await page.locator('#telescope').click();
    await page.waitForFunction(live => document.querySelector('#mode-label').textContent === (live?'Live 3D':'Illustrated view'),live);
    for(const id of ['renshuu','soilsense','popengine']) {
      await enter(id); await select('remix');
      if(id==='renshuu') await page.locator('#reveal').click();
      else await page.locator('#trial button').last().click();
      await snap(id+'-experience');await page.keyboard.press('Escape');
      if(id!=='popengine') await page.locator('#back').click();
    }
    await select('problem');await select('engineering'); await page.locator('#sheet-title').waitFor(); await snap('project-note');
    await page.keyboard.press('Escape'); await page.locator('#back').click();
    await enter('planet'); await page.locator('[data-to=remix]').waitFor(); await snap('garden');
    await select('remix'); await page.locator('.remix-play').waitFor(); await snap('remix');
    await page.keyboard.press('Escape');
    await select('problem');await select('editor'); const dialog = page.getByRole('dialog',{name:/Doodle-do/i});
    await dialog.waitFor(); await snap('workshop'); await page.locator('#close').click();
    await page.locator('#back').click(); await page.locator('#leave-telescope').click();
    await page.locator('[data-to=personal]').waitFor(); await snap('attic');
    await select('personal'); await page.locator('#sheet-title').waitFor(); await snap('journal');
    await page.keyboard.press('Escape'); await page.locator('#lighting summary').click(); await snap('lighting');
    assert.deepEqual(errors,[],key); console.log(`${key}: ${results.filter(r=>r.key===key).length} states scanned`);
  } finally {await page.close();}
}
(async () => {
  for (const live of [false,true]) {
    const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge',args:[live?'--enable-unsafe-swiftshader':'--disable-webgl']});
    try {for (const [w,h] of [[320,568],[390,844],[1280,800]]) await walk(browser,live,w,h);} finally {await browser.close();}
  }
  const violations=results.filter(r => r.violations.length);
  if (process.env.AUDIT_OUTPUT) await fs.writeFile(process.env.AUDIT_OUTPUT, JSON.stringify(results,null,2)+'\n');
  console.log(`${results.length} scans; ${violations.length} states with violations. Incomplete checks are not passes.`);
  assert.deepEqual(violations,[]);
})().catch(e=>{console.error(e);process.exitCode=1;});
