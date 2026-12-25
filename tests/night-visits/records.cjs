// Serve the portfolio root, then run: node --test tests/night-visits/records.cjs
const {after, before, test} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8891/explore/';
const asset = name => new URL(`../worlds/keepsakes/${name}`, base).href;
let browser, page;
before(async () => {
  browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge'});
  page = await browser.newPage({reducedMotion:'reduce'});
  await page.goto(base, {waitUntil:'domcontentloaded'});
  // Exercise the archive against the portfolio's actual global styles, independently of the hatch.
  await page.evaluate(() => {
    const host = document.createElement('div');
    host.id = 'record-host';
    host.style.cssText = 'position:absolute;left:0;top:0;z-index:9999;width:320px';
    document.body.appendChild(host);
  });
  if (!await page.evaluate(() => Boolean(window.NVRecords))) {
    const script = await page.request.get(asset('records.js'));
    if (script.ok()) await page.addScriptTag({url:asset('records.js')});
  }
  const css = await page.request.get(asset('records.css'));
  if (css.ok()) await page.addStyleTag({url:asset('records.css')});
});
after(async () => { await browser?.close(); });

async function read(id, width = 320) {
  return page.evaluate(({id,width}) => {
    const host = document.getElementById('record-host');
    host.style.width = `${width}px`;
    const doc = window.NVRecords?.docs[id];
    if (!doc) throw Error(`Missing record: ${id}`);
    window.NVRecords.show(host, id);
    const record = host.querySelector(':scope > .nv-record:only-child');
    if (!record) throw Error(`Expected one record: ${id}`);
    const text = el => el.innerText.replace(/\s+/g, ' ').trim();
    return {
      title:doc.title, section:doc.section, text:text(record),
      rows:Array.from(record.querySelectorAll('tbody tr'), row => Array.from(row.cells,text)),
      drawings:Array.from(record.querySelectorAll('svg[role="img"]'), svg => svg.outerHTML)
    };
  }, {id,width});
}

test('the changeover directory distinguishes the handheld presets from the station return', async () => {
  assert.equal(await page.evaluate(() => typeof window.NVRecords?.show), 'function');
  const directory = await read('directory');
  assert.equal(directory.section, 'desk');
  assert.match(directory.text, /14–20 October 1996/i);
  assert.match(directory.text, /changeover/i);
  assert.deepEqual(directory.rows.find(row => row[0] === '07'), ['07','151.8','152.4','153.6']);
  assert.match(directory.text, /return[^0-9]*154\.2 MHz/i);
});

test('any two evening changes identify one shift; each on its own fits several', async t => {
  const road = await read('road');
  const ferry = await read('ferry');
  const roster = await read('roster');
  const dates = Array.from({length:7}, (_,i) => {
    const date = new Date(Date.UTC(1996,9,14+i));
    return date.toUTCString().slice(0,3) + ' ' + date.getUTCDate();
  });
  for (const doc of [road,ferry,roster]) {
    assert.match(doc.text, /14–20 October 1996/i);
    assert.deepEqual(doc.rows.slice(0,7).map(row => row[0]), dates);
  }
  assert.match(road.text, /old landing/i);
  assert.match(ferry.text, /old landing.*B4/i);
  assert.match(ferry.text, /new landing.*E4/i);
  assert.match(roster.text, /extra patrol.*west service road/i);
  const changes = {
    closure: road.rows.filter(row => /closed/i.test(row[1])),
    diversion: ferry.rows.filter(row => /E4/.test(row[1])),
    patrol: roster.rows.slice(7)
  };
  for (const [a, b] of [['closure','diversion'],['closure','patrol'],['diversion','patrol']]) {
    const days = key => changes[key].map(row => row[0]);
    assert.ok(days(a).length > 1);
    const overlap = days(a).filter(day => days(b).includes(day));
    t.diagnostic(`${a} (${days(a).join(', ')}) + ${b} (${days(b).join(', ')}) = ${overlap}`);
    assert.deepEqual(overlap, ['Wed 16']);
  }
  assert.deepEqual(changes.closure.map(r => r[0]),dates.slice(0,3));
  assert.deepEqual(changes.diversion.map(r => r[0]),dates.slice(2,5));
  assert.deepEqual(changes.patrol.map(r => r[0]),['Wed 16','Sat 19','Sun 20']);
});

test('on that evening Cedar 3, the extra round and radio 07 independently name the same caretaker', async t => {
  const roster = await read('roster');
  const register = await read('register');
  assert.match(roster.text, /Cedar 3/i);
  assert.match(register.text, /14–20 October 1996/i);
  const calls = roster.rows.slice(0,7).map(([date,name]) => [date,name]);
  const patrols = roster.rows.slice(7);
  const sets = register.rows.filter(row => row[1] === '07').map(([date,,name]) => [date,name]);
  for (const [key,rows] of Object.entries({calls, patrols, sets})) {
    assert.deepEqual(rows.filter(row => row[0] === 'Wed 16'), [['Wed 16','Haru Mori']]);
    for (const alternate of ['Ito','Sato']) assert.ok(rows.some(row => row[1].endsWith(alternate)));
    t.diagnostic(`${key}: ${rows.map(row => row.join(' ')).join('; ')}`);
  }
});

test('the radio watch, outside search and next morning are separate and in sequence', async () => {
  const {text:log} = await read('log');
  const {text:search} = await read('search');
  const {text:morning} = await read('morning');
  for (const text of [log,search]) assert.match(text, /Wednesday 16 October 1996/i);
  assert.match(log, /can’t speak.*press .*twice.*no reply/i);
  assert.match(search, /outside.*G-4.*chain.*called.*name.*no reply/i);
  assert.match(morning, /Thursday 17 October 1996.*search continues/i);
  assert.ok(log.match(/\d\d:\d\d/g).at(-1) < search.match(/\d\d:\d\d/)[0]);
});

test('the G-4 drawings register at both punches but the east partition moves', async () => {
  for (const width of [320,600,800]) {
    const plans = [];
    for (const id of ['plan','revision']) {
      const doc = await read(id,width);
      assert.match(doc.text, /G-4/);
      assert.match(doc.text, /inspection pit/i);
      assert.match(doc.text, /bay 1/i);
      assert.match(doc.text, /bay 2/i);
      assert.match(doc.text, /maintenance/i);
      plans.push(await page.locator('#record-host svg[role="img"]').evaluate(svg => {
        const origin = svg.closest('.nv-record').getBoundingClientRect();
        function box(shape) {
          const {x,y,width,height} = shape.getBoundingClientRect();
          return [x-origin.x,y-origin.y,width,height];
        }
        return {
          drawing:box(svg), punches:[...svg.querySelectorAll('circle')].map(box),
          labels:[...svg.querySelectorAll('text')].map(box),
          exterior:box(svg.querySelector('path')), room:box(svg.querySelector('rect'))
        };
      }));
    }
    const [first,second] = plans;
    assert.equal(first.punches.length,2);
    for (const key of ['drawing','punches','exterior','labels']) assert.deepEqual(first[key],second[key]);
    if (width === 600) {
      const centres = first.punches.map(([x,y,w,h]) => [Math.round(x+w/2), Math.round(y+h/2)]);
      assert.deepEqual(centres,[[127,31],[473,31]],'registration centres on the light table');
    }
    assert.equal(first.room[0], second.room[0]);
    assert.ok(first.room[2] > second.room[2]);
  }
});

test('one inspection, two aligned copies; the filed exposure is on a dated earlier slide', async t => {
  const earlier = await read('earlier');
  assert.match(earlier.text, /1992/);
  for (const width of [320,520,800]) {
    const rows = () => page.locator('#record-host tbody tr').evaluateAll(trs => trs.map(tr => {
      const row = tr.getBoundingClientRect();
      return [row.top - tr.closest('.nv-record').getBoundingClientRect().top,row.width,row.height];
    }));
    const report = await read('report',width);
    const register = await rows();
    const reportSize = await page.locator('#record-host .nv-record').boundingBox();
    const carbon = await read('carbon',width);
    assert.deepEqual(await rows(),register);
    assert.deepEqual(await page.locator('#record-host .nv-record').boundingBox(),reportSize,'equal sheets at fixed workbench scale');
    for (const copy of [report,carbon]) {
      assert.match(copy.text, /G-4/);
      assert.match(copy.text, /18 October 1996/);
      assert.match(copy.text, /Inspection pit Empty/i);
      assert.match(copy.text, /41-6/);
    }
    assert.match(report.text,/Ladder Intact/i);
    assert.match(carbon.text,/Ladder Broken/i);
    assert.match(report.text,/taken at inspection/i);
    assert.equal(report.drawings.length,1);
    assert.equal(earlier.drawings.length,1);
    assert.equal(report.drawings[0],earlier.drawings[0]);
    t.diagnostic(`${width}px: ${register.length} rows registered; filed exposure matches 1992 slide`);
  }
});

test('survey locates both landings and garage on the six by five island grid', async () => {
  const map = await read('survey',600);
  assert.match(map.text,/September 1996/);
  assert.match(map.text,/G-4.*B3/i);
  assert.match(map.text,/old landing.*B4/i);
  assert.match(map.text,/new landing.*E4/i);
  const labels = await page.locator('#record-host svg[role="img"] text').allTextContents();
  assert.deepEqual(labels.filter(l => /^[A-F]$/.test(l)),Array.from('ABCDEF'));
  assert.deepEqual(labels.filter(l => /^[1-5]$/.test(l)),Array.from('12345'));
  const opening = await read('opening');
  assert.match(opening.text,/new landing.*16 October 1996/i);
  assert.match(opening.drawings[0],/red roof/i);
  assert.match(opening.drawings[0],/chimney/i);
});

test('the puzzle is a square, unlettered, self-contained illustration; its landmarks clear the last tile', async () => {
  const src = asset('island.svg');
  const response = await page.request.get(src);
  assert.ok(response.ok(), `Missing ${src}`);
  const xml = await response.text();
  assert.doesNotMatch(xml,/<(text|script|image|foreignObject)\b/i);
  const sizes = await page.evaluate(async ({src,xml}) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    const svg = new DOMParser().parseFromString(xml,'image/svg+xml').documentElement;
    document.getElementById('record-host').replaceChildren(svg);
    const {width,height} = svg.viewBox.baseVal;
    return {width,height, ratio:image.naturalWidth/image.naturalHeight,
      landmarks:[...svg.querySelectorAll('g[aria-label]')].map(g => {
        const {x,y,width:w,height:h} = g.getBBox();
        return {name:g.getAttribute('aria-label'),right:(x+w)/width,bottom:(y+h)/height};
      })};
  },{src,xml});
  assert.equal(sizes.width, sizes.height);
  assert.equal(sizes.ratio,1);
  for (const clue of [/landing/i,/garage/i,/chimney/i]) {
    const box = sizes.landmarks.find(item => clue.test(item.name));
    assert.ok(box, String(clue));
    assert.ok(box.right < 2/3 || box.bottom < 2/3, box.name);
  }
});

test('the archive opens on the survey and ferry opening, and every leaf works as a paper copy', async t => {
  const ids = {
    desk:['directory','roster','register','log','search','morning'],
    files:['plan','revision','report'], maintenance:['road','carbon'],
    map:['survey','ferry'], slides:['opening','earlier']
  };
  const list = await page.evaluate(() => Object.entries(NVRecords.docs).map(([id,doc]) => [id,doc.section]));
  for (const [section,keys] of Object.entries(ids)) {
    const actual = list.filter(pair => pair[1] === section).map(pair => pair[0]);
    assert.equal(actual[0],keys[0],`first leaf in ${section}`);
    for (const key of keys) assert.ok(actual.includes(key),`${section} needs ${key}`);
  }
  for (const width of [320,435,600,800]) {
    const failures = await page.evaluate(width => {
      const host = document.querySelector('#record-host');
      host.style.width = `${width}px`;
      const issues = [];
      for (const [id,doc] of Object.entries(NVRecords.docs)) {
        NVRecords.show(host,id);
        const paper = host.querySelector(':scope > .nv-record:only-child');
        if (!paper || !doc.title || !doc.html) { issues.push(`incomplete ${id}`); continue; }
        if (paper.querySelector('button,a,input,select,details,textarea,script,style,iframe,object,[contenteditable],[tabindex],[id]')) issues.push(`not a static copy: ${id}`);
        if ([...paper.querySelectorAll('*')].some(el => el.getAttributeNames().some(a => /^on/i.test(a)))) issues.push(`inline handler in ${id}`);
        if (paper.scrollWidth>width || paper.offsetHeight<80) issues.push(`${id}: ${paper.scrollWidth} × ${paper.offsetHeight}`);
        for (const el of paper.querySelectorAll('td,th,p,h3,figcaption')) {
          if (parseFloat(getComputedStyle(el).fontSize)<13 || el.scrollWidth>el.clientWidth+1) issues.push(`${id}: ${el.innerText}`);
        }
      }
      return issues;
    },width);
    assert.deepEqual(failures,[],`${width}px: ${failures.join(', ')}`);
    t.diagnostic(`${list.length} static records fit ${width}px`);
  }
});
