// Serve the portfolio root, then run: node --test tests/night-visits/entry.cjs
const {after, before, test} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8891/explore/';
let browser;
before(async () => { browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge'}); });
after(async () => { await browser?.close(); });
test('portfolio home enters the attic and Journal links back to the classic desktop', async () => {
  const page = await browser.newPage({reducedMotion:'reduce'});
  const home = new URL('../',base);
  try {
    await page.goto(home.href);
    await page.locator('[data-to=personal]').press('Enter');
    assert.equal(new URL(page.url()).searchParams.get('view'),'attic');
    await page.getByRole('link',{name:/classic desktop portfolio/i}).click();
    assert.equal(page.url(),new URL('classic.html',home).href);
    await page.locator('#desktop').waitFor({state:'visible'});
  } finally { await page.close(); }
});
test('portfolio home reaches the résumé without JavaScript', async () => {
  const page=await browser.newPage({javaScriptEnabled:false});
  try {
    await page.goto(new URL('../',base).href);
    await page.waitForURL('**/explore/index.html?view=attic');
    const link=page.getByRole('link',{name:/résumé/i});
    const pdf=await page.request.get(await link.evaluate(a=>a.href));
    assert.equal(pdf.status(),200); assert.match(pdf.headers()['content-type'],/application\/pdf/);
  } finally {await page.close();}
});
test('chart names disclose which destinations leave the portfolio', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(base);
    await page.locator('[data-to=planet]').waitFor();
    const chart = await page.locator('#pins').ariaSnapshot();
    for (const name of ['Doodle-do Explore world','Revis Visit site','Chain Reaction Visit site','MovieFlix Project notes']) {
      assert.ok(chart.includes(name), `Missing ${name} in ${chart}`);
    }
  } finally { await page.close(); }
});
for (const failure of ['no JavaScript', 'main script failed']) {
  test(`Résumé stays visible with ${failure}`, async () => {
    const page = await browser.newPage({viewport:{width:320,height:568}, javaScriptEnabled:failure !== 'no JavaScript'});
    try {
      if (failure === 'main script failed') await page.route('**/worlds/worlds.js', route => route.abort());
      await page.goto(base);
      const link = page.getByRole('link', {name:/résumé/i});
      assert.equal(await link.count(), 1, 'one accessible résumé link');
      const rect = await link.boundingBox();
      assert.ok(rect && rect.y >= 0 && rect.y + rect.height <= 568, 'résumé visible without scrolling');
      const response = await page.request.get(await link.evaluate(a => a.href));
      assert.equal(response.status(), 200);
      assert.match(response.headers()['content-type'], /application\/pdf/);
    } finally { await page.close(); }
  });
}
