// Real projected counter edges and exposed canvas taps in the public visit.
const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8908/explore/';
let browser;
before(async () => {
  browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL, args:['--enable-unsafe-swiftshader']});
});
after(() => browser?.close());
const button = (p,name) => p.getByRole('button',{name});
async function street(t,{phone=false, flat=false, arcade=true, mobileViewport}={}) {
  const viewport=mobileViewport || (phone ? {width:360,height:740} : {width:1440,height:900});
  const p = await browser.newPage({viewport, isMobile:!!mobileViewport && viewport.width<900, hasTouch:true, reducedMotion:'reduce'});
  const errors = [];
  p.on('pageerror',e => errors.push(e.message));
  t.after(async () => {await p.close(); assert.deepEqual(errors,[]);});
  p.setDefaultTimeout(12000);
  if (flat) await p.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type,...args) {
      return type.includes('webgl') ? null : get.call(this,type,...args);
    };
  });
  await p.goto(base+'?view=renshuu'+(arcade?'&street=arcade':''));
  await p.locator(flat ? 'body[data-graphics-error]' : 'body.immersive').waitFor();
  await button(p,/Open shoulder bag/).waitFor();
  await p.evaluate(() => document.fonts.ready);
  await paint(p);
  return p;
}
const paint=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));

async function walk(p,steps) {
  for(let i=0;i<steps;i++)await p.keyboard.press('w');
  await paint(p);
}

// Sample broad patches rather than requiring identical colours across GPUs.
async function streetLight(p) {
  return p.evaluate(async encoded=>{
    const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
    const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
    const ctx=new OffscreenCanvas(image.width,image.height).getContext('2d');
    ctx.drawImage(image,0,0);
    const mean=(x,y,w,h)=>{
      const {data}=ctx.getImageData(x,y,w,h);
      let sum=0;
      for(let i=0;i<data.length;i+=4)sum+=.3*data[i]+.59*data[i+1]+.11*data[i+2];
      return sum/(w*h);
    };
    // Paving under the arch and beyond it, clear of the two speakers' subtitles.
    const {data,width,height}=ctx.getImageData(606,515,152,65);
    let sum=0;
    const stride=width*4;
    for(let i=stride;i<data.length;i+=4) sum+=Math.abs(data[i+1]-data[i+1-stride]);
    return {sparkle:sum/(width*(height-1)),left:mean(10,371,200,158),right:mean(1070,353,270,119)};
  },(await p.screenshot()).toString('base64'));
}

test('the light changes under one roof: muted flowers opposite citrus, then a bright warmer across wet paving',async t=>{
  const p=await street(t,{arcade:false});
  await p.setViewportSize({width:1366,height:768});
  await paint(p);
  const dry=await streetLight(p);
  await walk(p,2);
  const wet=await streetLight(p);
  assert.ok(wet.right>dry.right*1.2,`flower buckets ${dry.right}, warmer ${wet.right}`);
  assert.ok(wet.right>wet.left*1.2,`indigo ${wet.left}, warmer ${wet.right}`);
  assert.ok(wet.sparkle>dry.sparkle*1.3 && dry.sparkle>0,`vertical contrast: rainy ${wet.sparkle}, sheltered ${dry.sparkle}`);
});

test('the stock moves with the shop: no English boards, map post or alley controls',async t=>{
  const p=await street(t,{arcade:false});
  assert.equal(await p.locator('.rn-sign').count(),4);
  assert.equal(await p.locator('.rn-road').count(),0);
  assert.equal(await button(p,'Open the neighborhood map').count(),0);
  assert.equal(await button(p,/Take the alley/).count(),0);
  for (const face of await p.locator('.rn-sign').all()) {
    assert.equal(await face.innerText(),'');
    assert.equal(await face.locator('svg:visible').count(),0);
    assert.equal(await face.evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
  }
  const fruit=button(p,'Visit the fruit stand');
  const start=await fruit.boundingBox();
  await p.keyboard.press('a');
  await paint(p);
  const turned=await fruit.boundingBox();
  assert.ok(turned.x>start.x+50 && Math.abs(turned.width-start.width)>4);
  await fruit.tap();
  await p.getByRole('dialog',{name:'Fruit stand'}).waitFor();
  await p.keyboard.press('Escape');
  await walk(p,6);
  assert.equal(await p.locator('.bearing span').textContent(),'Sea wall');
  assert.equal(await fruit.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
  await button(p,'Visit the used bookstore').press('Enter');
  await p.getByRole('dialog',{name:'Used bookstore'}).waitFor();
});

// The exposed shop and a control in its newly opened conversation share a pixel.
// Only a second tap there should touch the plate, basket, bowl or shoulder bag.
for (const arcade of [false,true]) {
  const route=arcade?'arcade':'street';
  for (const [shop,steps,x,y,greeting,reply] of [
    ['Fruit stand',1,132,448,/Welcome!/,/How many/],
    ['Croquette stall',3,158,487,/Welcome!/,/How many/],
    ['Noodle bar',4,148,540,/Good evening/,/Here’s your salt ramen/],
    ['Used bookstore',5,74,465,/The bookseller is reading/]
  ]) test(`${route}: one tap opens the ${shop} without acting inside it`,async t=>{
    const mobileViewport=shop==='Used bookstore'?{width:360,height:740}:{width:390,height:844};
    const p=await street(t,{arcade,mobileViewport});
    await walk(p,steps);
    assert.equal(await p.evaluate(([x,y])=>document.elementFromPoint(x,y).id,[x,y]),'world-view');
    await p.touchscreen.tap(x,y);
    const counter=p.getByRole('dialog',{name:shop});
    assert.equal(await p.locator('dialog[open]').count(),1);
    assert.match(await counter.innerText(),greeting);
    assert.equal(await button(counter,/Open shoulder bag/).getAttribute('aria-description'),null);
    await p.touchscreen.tap(x,y);
    if (reply) assert.match(await counter.innerText(),reply);
    else await p.getByRole('dialog',{name:'Shoulder bag'}).waitFor();
    if (shop==='Noodle bar') {
      await p.reload();
      await button(p,/Open shoulder bag/).tap();
      assert.match(await p.getByRole('dialog',{name:'Shoulder bag'}).innerText(),/Meal ticket · Salt ramen/);
    }
  });
}

test('on a phone the noodle curtain leaves the menu clear and the counter itself starts the order',async t => {
  const p=await street(t,{mobileViewport:{width:390,height:844},arcade:false});
  await walk(p,4);
  const sign=button(p,'Visit the noodle bar'), box=await sign.boundingBox();
  assert.ok(box.width<235 && box.height>=44 && box.y+box.height<295,`board over menu: ${JSON.stringify(box)}`);
  // Exposed timber between the bowl and the first stool, not the sign.
  await p.touchscreen.tap(98,431);
  const shop=p.getByRole('dialog',{name:'Noodle bar'});
  await button(shop,/Salt ramen, please/).waitFor({timeout:2500});
  await p.keyboard.press('Escape');
  await sign.tap();
  await button(shop,/Salt ramen, please/).tap();
  await button(shop,/Step away/).tap();
  await walk(p,1);
  await button(p,'Visit the used bookstore').tap();
  await p.getByRole('dialog',{name:'Used bookstore'}).waitFor();
});

test('meet the keepers before ordering, then greet the reader by touching the books',async t => {
  const p=await street(t,{phone:true,arcade:false});
  await p.setViewportSize({width:390,height:844});
  for(const [steps,shop,detail] of [[3,'croquette stall',/Fujita.*cap/],[1,'noodle bar',/cook.*headband/],[1,'used bookstore',/reading.*harbor/]]) {
    await walk(p,steps);
    assert.match(await button(p,`Visit the ${shop}`).getAttribute('aria-description') || '',detail);
  }
  await p.touchscreen.tap(211,501);
  await p.getByRole('img',{name:/bookseller.*reading/i}).waitFor({timeout:2500});
  await p.keyboard.press('Escape');
  await p.keyboard.press('r');
  await paint(p);
  const fruit=button(p,'Visit the fruit stand');
  assert.match(await fruit.getAttribute('aria-description') || '',/Yamada.*mandarins/);
  await fruit.tap();
  await p.getByRole('img',{name:/Yamada/}).waitFor();
});

test('the exposed fruit at the edge of the market opens Yamada, not a side street',async t => {
  const p = await street(t);
  await p.touchscreen.tap(114,632);
  assert.match(p.url(),/street=arcade/);
  const fruit = p.getByRole('dialog',{name:'Fruit stand'});
  assert.match(await fruit.innerText(),/Yamada/i);
  await button(fruit,/Step away/).tap();
  await checkSigns(p);
  await walk(p,2);
  await button(p,'Visit the croquette stall').tap();
  await p.getByRole('dialog',{name:'Croquette stall'}).waitFor();
  assert.match(p.url(),/street=arcade/);
});

test('the shops’ own lettering takes taps, but not the florist or the open paving',async t=>{
  const p=await street(t,{arcade:false});
  await p.setViewportSize({width:1366,height:768});
  await paint(p);
  for (const [x,y] of [[906,177],[718,533]]) {
    await p.touchscreen.tap(x,y);
    assert.equal(await p.locator('dialog[open]').count(),0);
  }
  // 山田青果 and コロッケ on their projecting boards, then 古本市 on the cloth.
  for (const [steps,x,y,shop] of [[0,438,169,'Fruit stand'],[2,946,154,'Croquette stall'],[2,830,331,'Used bookstore']]) {
    await walk(p,steps);
    assert.equal(await p.evaluate(([x,y])=>document.elementFromPoint(x,y).id,[x,y]),'world-view');
    await p.touchscreen.tap(x,y);
    assert.equal(await p.locator('dialog[open]').count(),1,shop);
    assert.ok(await p.getByRole('dialog',{name:shop}).isVisible(),shop);
    await p.keyboard.press('Escape');
  }
});

for (const arcade of [false,true]) test(`wheel under glass, out into the rain and back (${arcade?'arcade link':'direct link'})`,async t=>{
  const p=await street(t,{arcade});
  const start=p.url(), canvas=await p.locator('#world-view').elementHandle();
  const bearing=p.locator('.bearing span');
  assert.equal(await bearing.textContent(),'Glass arcade');
  assert.equal(await p.locator('.bearing b').count(),7);
  await p.mouse.move(720,360);
  for (const [delta,stop] of [[550,'Fruit stand'],[330,'Shopping street'],[-550,'Fruit stand'],[-550,'Glass arcade']]) {
    await p.mouse.wheel(0,delta);
    await p.waitForFunction(name=>document.querySelector('.bearing span').textContent===name,stop);
    await paint(p);
    if(stop==='Shopping street'){
      // The bearing rounds to the next stop. The actual stall should keep
      // getting closer through the last part of a wheel stroke.
      const mid=await button(p,'Visit the croquette stall').boundingBox();
      await p.mouse.wheel(0,220);
      await p.waitForFunction(w=>document.querySelector('.rn-stall').getBoundingClientRect().width>w*1.5,mid.width);
      assert.equal(await bearing.textContent(),stop);
    }
    assert.equal(p.url(),start);
    assert.ok(await canvas.evaluate(el=>el===document.querySelector('body.immersive #world-view')));
    assert.equal(await p.getByRole('dialog').count(),0);
  }
});

async function gestures(p) {
  const cd=await p.context().newCDPSession(p), url=p.url();
  return async (x,y,dx,dy,end='touchEnd')=>{
    for(let i=0;i<=5;i++) await cd.send('Input.dispatchTouchEvent',{
      type:i?'touchMove':'touchStart',touchPoints:[{x:x+dx*i/5,y:y+dy*i/5}]
    });
    await cd.send('Input.dispatchTouchEvent',{type:end,touchPoints:[]});
    await paint(p);
    assert.equal(p.url(),url);
    assert.equal(await p.locator('dialog[open],.rn-charm.rn-packed').count(),0,`drag from ${x},${y}`);
  };
}

test('one thumb can walk to the sea and back without steering around the stalls',async t=>{
  const p=await street(t,{arcade:false,mobileViewport:{width:390,height:844}});
  const swipe=await gestures(p);
  const path=['Glass arcade','Fruit stand','Shopping street','Croquette shop','Noodle bar','Harbour gate','Sea wall'];
  for(const dy of [-355,355]) {
    for(const next of path.slice(1)) {
      await swipe(195,dy<0?480:395,0,dy);
      assert.equal(await p.locator('.bearing span').textContent(),next);
    }
    path.reverse();
  }
});

test('arcade link: swipes starting on the book, telescope and merchandise walk like the paving',async t=>{
  const p=await street(t,{mobileViewport:{width:390,height:844}});
  const swipe=await gestures(p);
  for(const [steps,x,y,dy,target,next] of [
    [0,232,581,-225,/renshuu book/,'Fruit stand'],[0,269,567,-225,/star chart/,'Fruit stand'],
    [1,223,483,-355,/fruit stand/,'Shopping street'],[3,195,422,-355,/croquette/,'Noodle bar'],
    [4,195,240,355,/noodle bar/,'Croquette shop'],[5,195,504,-355,/bookstore/,'Sea wall']
  ]) {
    await p.keyboard.press('r');
    await walk(p,steps);
    assert.match(await p.evaluate(([x,y])=>document.elementFromPoint(x,y).ariaLabel,[x,y]),target);
    await swipe(x,y,0,dy);
    assert.equal(await p.locator('.bearing span').textContent(),next);
  }
});

test('a fast swipe over the book leaves the first tap for the shoulder bag',async t=>{
  const p=await street(t,{mobileViewport:{width:390,height:844}});
  const swipe=await gestures(p);
  assert.match(await p.evaluate(()=>document.elementFromPoint(232,581).ariaLabel),/renshuu book/);
  await swipe(232,581,0,-225);
  assert.equal(await p.locator('.bearing span').textContent(),'Fruit stand');
  await p.waitForTimeout(510); // A distinct tap while a browser fling could still eat the click.
  await p.touchscreen.tap(50,797);
  assert.ok(await p.getByRole('dialog',{name:'Shoulder bag'}).isVisible());
});

test('a short turn over fruit and a cancelled drag leave the next tap for Yamada',async t=>{
  const p=await street(t,{arcade:false,mobileViewport:{width:390,height:844}});
  const swipe=await gestures(p), fruit=button(p,'Visit the fruit stand');
  await walk(p,1);
  const start=await fruit.boundingBox();
  await swipe(195,480,10,0); // Above the lens drag threshold but still a browser click.
  assert.ok(Math.abs((await fruit.boundingBox()).x-start.x)>2);
  await swipe(195,480,0,-20,'touchCancel');
  assert.equal(await p.locator('.bearing span').textContent(),'Fruit stand');
  await p.touchscreen.tap(195,480);
  assert.match(await p.getByRole('dialog',{name:'Fruit stand'}).innerText(),/Welcome!/);
});

async function checkSigns(p) {
  const blocked = await p.locator('.rn-visit button:visible').evaluateAll(nodes => {
    const problems = [];
    nodes=nodes.filter(n=>{
      if (!n.matches('.rn-offstage,.nv-away button')) return true;
      if (getComputedStyle(n).pointerEvents!=='none') problems.push([n.getAttribute('aria-label'),'offstage but active']);
      return false;
    });
    // An oblique face has two empty corners in its bounding rectangle.
    // Test along each actual edge, not the paving behind the sign.
    const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
    for (const [i,a] of nodes.entries()) {
      const rect = a.getBoundingClientRect(), label = a.getAttribute('aria-label');
      const clip = getComputedStyle(a).clipPath;
      const corners = clip.startsWith('polygon(') ? clip.slice(8,-1).split(',').map(pair=>pair.trim().split(/\s+/).map(parseFloat))
        : [[0,0],[rect.width,0],[rect.width,rect.height],[0,rect.height]];
      // The illustrated edition uses round seals. Sample diagonals inside the rim.
      const inset=a.matches('body:not(.immersive) .rn-sign')?.18:.1;
      for (const [u,v] of [[.5,.5],[.08,.5],[.92,.5],[.5,.12],[.5,.88],[inset,inset],[1-inset,1-inset]]) {
        const [dx,dy]=lerp(lerp(corners[0],corners[1],u),lerp(corners[3],corners[2],u),v);
        if (!a.contains(document.elementFromPoint(rect.x+dx,rect.y+dy))) problems.push([label,u,v]);
      }
      for (const b of nodes.slice(i+1)) {
        const r = b.getBoundingClientRect();
        if (Math.min(rect.right,r.right)-Math.max(rect.left,r.left) > .5 &&
            Math.min(rect.bottom,r.bottom)-Math.max(rect.top,r.top) > .5) problems.push([label,b.getAttribute('aria-label')]);
      }
    }
    return problems;
  });
  assert.deepEqual(blocked,[]);
}

for(const [width,height,arcade] of [[390,844,true],[320,568,false],[740,360,false],[1366,768,false]]) {
  test(`all four counters stay tappable on the same walk (${width}×${height})`,async t=>{
    const p=await street(t,{mobileViewport:{width,height},arcade});
    for (const [steps,shop] of [[1,'fruit stand'],[2,'croquette stall'],[1,'noodle bar'],[1,'used bookstore']]) {
      await walk(p,steps);
      const sign=button(p,`Visit the ${shop}`);
      const rect=await sign.boundingBox();
      assert.ok(rect.width>=44 && rect.height>=(height>700?55:44),`${shop} too small: ${JSON.stringify(rect)}`);
      assert.ok(rect.x>=0 && rect.x+rect.width<=width && rect.y>=0 && rect.y+rect.height<=height,`${shop} clipped: ${JSON.stringify(rect)}`);
      await checkSigns(p);
      await sign.tap();
      await p.getByRole('dialog',{name:new RegExp(shop,'i')}).waitFor();
      await p.keyboard.press('Escape');
    }
  });
}

for (const phone of [false,true]) test(`the book and telescope rest beside the florist, clear of ordering (${phone?'phone':'wide'})`, async t => {
  const p = await street(t,{phone,arcade:false});
  await checkSigns(p);
  const book = button(p,/Read the renshuu book/);
  const chart = button(p,'Return to star chart');
  const a = await book.boundingBox(), b = await chart.boundingBox();
  assert.ok(a.x>p.viewportSize().width/2 && a.x<b.x && Math.abs(a.y-b.y)<2);
  assert.ok(a.height>50 && a.width+b.width>=(phone?124:180) && a.width+b.width<=(phone?154:235),'full-size pavement targets, not the offscreen tabs');
  assert.equal(await book.evaluate(el=>getComputedStyle(el.querySelector('svg')).display),'none','no second illustrated book over the model');
  await book.tap();
  await p.getByRole('dialog',{name:'Project books'}).waitFor();
  await p.keyboard.press('Escape');
  await chart.tap();
  await p.waitForURL(/view=chart/);
});

for (const flat of [false,true]) test(`Yamada's counter and the quiet bookseller (${flat?'illustrated':'3D'} phone)`,async t => {
  const p = await street(t,{phone:true,flat});
  await checkSigns(p);
  const sign = button(p,'Visit the fruit stand');
  await sign.press('Enter');
  const counter = p.getByRole('dialog',{name:'Fruit stand'});
  await counter.getByRole('img',{name:/Yamada/}).waitFor();
  assert.match(await counter.innerText(),/Scripted conversation/);
  await button(counter,/Point to the mandarins/).tap();
  await button(counter,/Two, please/).tap();
  assert.match(await counter.innerText(),/150 yen/);
  await p.keyboard.press('Escape');
  await sign.waitFor();
  assert.ok(await sign.evaluate(el => el === document.activeElement));
  await button(p,/Open shoulder bag/).tap();
  await button(p,'Open the neighborhood map').tap();
  await button(p,'Show route to used bookstore').tap();
  await button(p,'Walk to used bookstore').tap();
  await button(p,'Visit the used bookstore').tap();
  const books = p.getByRole('dialog',{name:'Used bookstore'});
  await books.getByRole('img',{name:/bookseller.*reading/i}).waitFor();
  await button(books,/Excuse me/).tap();
  await books.getByRole('img',{name:/bookseller.*looks up/i}).waitFor();
  await button(books,'Open pocket phrasebook').tap();
  const journal = p.getByRole('dialog',{name:'Pocket phrasebook'});
  await journal.getByRole('combobox').selectOption({label:'Fruit stand'});
  assert.match(await journal.innerText(),/150 yen/);
});

for (const flat of [true,false]) test(`rotating the phone keeps the stall clear of the return controls (${flat?'illustrated':'3D'})`, async t => {
  const p = await street(t,{phone:true,arcade:false,flat});
  await p.setViewportSize({width:740,height:360});
  await paint(p);
  await checkSigns(p);
  if(!flat){await walk(p,3);await checkSigns(p);}
  await button(p,'Visit the croquette stall').tap();
  await p.getByRole('img',{name:/Fujita/}).waitFor();
});
