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
    await page.waitForURL('**/explore/index.html?view=attic');
    await page.locator('[data-to=personal]').press('Enter');
    assert.equal(new URL(page.url()).searchParams.get('view'),'attic');
    const classic = page.getByRole('link',{name:/classic desktop portfolio/i});
    assert.equal(await classic.count(),1);
    await classic.click();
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
test('the round observatory leads to exactly five labeled planets, with no Skills destination', async () => {
  const page = await browser.newPage({reducedMotion:'reduce'});
  try {
    await page.goto(base);
    assert.equal(await page.locator('#title').innerText(), 'The attic');
    assert.equal(await page.getByText('Jason Zeng',{exact:true}).filter({visible:true}).count(),1);
    await page.waitForSelector('body.immersive,body[data-graphics-error]',{state:'attached'});
    assert.match(await page.locator('#shell').ariaSnapshot(),/Jason Zeng/);
    await page.getByRole('button',{name:'Projects',exact:true}).press('Enter');
    assert.equal(new URL(page.url()).searchParams.get('view'),'chart');
    assert.equal(await page.locator('#pins button').count(),5);
    assert.equal(await page.getByRole('button',{name:/Jason Zeng.*About.*résumé/}).count(),1);
    const chart = await page.locator('#pins').ariaSnapshot();
    for (const cue of ['Pixel animation','Crop planning','Event permits','Story mapping','Japanese practice']) {
      assert.ok(chart.includes(cue), `Missing ${cue} in ${chart}`);
    }
    assert.doesNotMatch(await page.locator('body').innerText(), /skills|asteroid belt/i);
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
