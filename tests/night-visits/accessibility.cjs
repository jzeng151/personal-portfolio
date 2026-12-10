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
  const snap = state => check(page, key, state);
  try {
    // Avoid sharing user data or following an unrelated app's iframe in this scan.
    await page.route('https://doodledo.xyz/**', route => route.abort());
    await page.goto(base);
    await page.waitForFunction(live => document.querySelector('#mode-label').textContent === (live?'Live 3D':'Illustrated view'),live);
    await snap('chart');
    await select('movieflix'); await page.locator('#sheet-title').waitFor(); await snap('project-note');
    await page.keyboard.press('Escape');
    await select('skills'); await page.locator('.belt-scroller:focus').waitFor(); await snap('skills');
    await page.locator('#back').click();
    await select('planet'); await page.locator('[data-to=remix]').waitFor(); await snap('garden');
    await select('remix'); await page.locator('#tempo').waitFor(); await snap('remix');
    await page.keyboard.press('Escape');
    await select('editor'); const dialog = page.getByRole('dialog',{name:/Doodle-do/i});
    await dialog.waitFor(); await snap('workshop'); await page.locator('#close').click();
    await page.locator('#back').click(); await page.locator('#leave-telescope').click();
    await page.locator('[data-to=personal]').waitFor(); await snap('attic');
    await select('personal'); await page.locator('#sheet-title').waitFor(); await snap('journal');
    await page.keyboard.press('Escape'); await page.locator('#lighting summary').click(); await snap('lighting');
    assert.deepEqual(errors,[],key); console.log(`${key}: nine states scanned`);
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
