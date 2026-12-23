const {test,before,after} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const url = new URL('?view=doodle-do', process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8843/explore/').href;
let browser;
before(async () => {
  browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});
});
after(() => browser?.close());
const button = (page,name) => page.getByRole('button',{name,exact:true});
async function garden(t,width,height,flat=false,{blocked,quality}={}) {
  const page = await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:true});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  t.after(async()=>{await page.close();assert.deepEqual(errors,[]);});
  if (flat) await page.addInitScript(()=>{
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type,...args){
      return type.startsWith('webgl') ? null : get.call(this,type,...args);
    };
  });
  if (blocked) await page.route(blocked,route=>route.abort());
  await page.goto(quality ? `${url}&quality=${quality}` : url);
  await page.locator(flat?'body[data-graphics-error] .planet-cottage':'body.immersive .planet-cottage.planet-live').waitFor();
  return page;
}
const center = async target => {
  const b = await target.boundingBox();
  assert.ok(b && b.width && b.height, 'target has a footprint');
  return {x:b.x+b.width/2, y:b.y+b.height/2};
};
async function crops(page,clip,count=1) {
  const frames=[];
  for(let i=0;i<count;i++) {
    if(i)await page.waitForTimeout(600);
    frames.push((await page.screenshot({clip})).toString('base64'));
  }
  return page.evaluateHandle(async shots=>Promise.all(shots.map(async shot=>{
    const image=new Image();image.src='data:image/png;base64,'+shot;await image.decode();
    const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
    const ctx=c.getContext('2d');ctx.drawImage(image,0,0);
    return ctx.getImageData(0,0,c.width,c.height);
  })),frames);
}
async function sample(page,clip) {
  const shots=await crops(page,clip);
  return shots.evaluate(([image])=>{
    const {data}=image;
    const counts=new Map(),pixels=data.length/4;
    let sum=0,paper=0,neighbors=0,amber=0;
    for(let i=0;i<data.length;i+=4){
      const r=data[i],g=data[i+1],b=data[i+2],peak=Math.max(r,g,b);
      if(r>175 && g>135 && b>100)paper++;
      if(r>228 && g>135 && b<158)amber++;
      if(i/4%image.width && Math.max(Math.abs(r-data[i-4]),Math.abs(g-data[i-3]),Math.abs(b-data[i-2]))<5)neighbors++;
      if(peak)sum+=(peak-Math.min(r,g,b))/peak;
      const rgb=(r<<16)|(g<<8)|b;
      counts.set(rgb,(counts.get(rgb)||0)+1);
    }
    const top=[...counts.values()].sort((a,b)=>b-a).slice(0,12);
    return {saturation:sum/pixels,top12:top.reduce((a,b)=>a+b,0)/pixels,largest:top[0]/pixels,
      paper:paper/pixels,runs:neighbors/(pixels-image.height),amber:amber/pixels};
  });
}
test('the ridges beside the cottage use distinct, saturated bands instead of a smooth gradient',async t=>{
  const page=await garden(t,1366,768);
  // Between the wisteria and the eaves, below the moon. Allow blended edges
  // on smaller WebGL buffers without pinning the art to particular hex codes.
  const {saturation,top12,largest,runs}=await sample(page,{x:480,y:233,width:98,height:68});
  assert.ok(top12>.45 && largest<.65 && runs>.62,`expected clusters of several tones: ${top12}, ${largest}, ${runs}`);
  assert.ok(saturation>.43,`washed-out ridges: ${saturation}`);
});
test('the left shore leaves all four thumbnail papers visible at the fork',async t=>{
  const page=await garden(t,1366,768);
  // The painted strip can be behind a bank even when its touch target works.
  for(const x of [201,228,255,282]) {
    const {paper}=await sample(page,{x,y:583,width:19,height:20});
    assert.ok(paper>.48,`thumbnail at ${x} obscured: ${paper}`);
  }
});
test('the open water below the workshop groups the reflection into horizontal strokes',async t=>{
  const page=await garden(t,1366,768);
  const {runs,largest}=await sample(page,{x:708,y:463,width:90,height:92});
  assert.ok(runs>.65 && largest<.55,`expected broken bands of reflected color: ${runs}, ${largest}`);
});
test('at Water lilies the windows stay put while light plays over their reflection',async t=>{
  const page=await garden(t,1366,768);
  await page.keyboard.press('w');
  await page.locator('.bearing span',{hasText:'Water lilies'}).waitFor();
  await page.locator('#motion').click();
  // Both the lit right window and the dark timber alongside it. The drawing
  // itself can change, so allow a few pixels to change by a full shade.
  const frames=await crops(page,{x:775,y:514,width:180,height:110},3);
  const {warm,held,moving}=await frames.evaluate(shots=>{
    const images=shots.map(shot=>shot.data);
    let warm=0,held=0,moving=0;
    for(let i=0;i<images[0].length;i+=4){
      const lit=a=>a[i]>96 && a[i]>a[i+2]+15;
      if(lit(images[0]))warm++;
      if(images.every(lit))held++;
      if(images.some(a=>Math.abs(a[i+1]-images[0][i+1])>7))moving++;
    }
    return {warm,held,moving};
  });
  assert.ok(warm>1500 && held>warm*.68,`only ${held} of ${warm} window pixels held their colour`);
  assert.ok(moving>80,`expected some moving light, got ${moving} pixels`);
});
for(const [source,quality,playing] of [['Cottage','high',false],['Easel','low',false],['Cottage','low',true]]) {
  test(`at Water lilies a blank ${source} frame clears the reflection without a turn (${quality}, ${playing?'playing':'paused'})`,async t=>{
    const page=await garden(t,1366,768,false,{quality});
    const painted=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const reflectedInk=async()=>{
      await painted();
      // The chicken's white breast, dimmed by the water below the door.
      const shots=await crops(page,{x:815,y:597,width:22,height:16});
      return shots.evaluate(([{data}])=>{
        let ink=0;
        for(let i=0;i<data.length;i+=4)if(Math.min(data[i],data[i+1],data[i+2])>90)ink++;
        return ink;
      });
    };
    await page.keyboard.press('w');
    await page.locator('.bearing span',{hasText:'Water lilies'}).waitFor();
    assert.ok(await reflectedInk()>150,'the original white print should reflect');
    if(playing)await page.locator('#motion').click();
    if(source==='Cottage') {
      await page.touchscreen.tap(827,327);
      const app=page.frameLocator('iframe:visible');
      await button(app,'Add frame').tap();
      if(playing) {
        // Keep the new blank frame on display while sampling the moving water.
        const duration=app.getByLabel('Frame duration in milliseconds');
        await duration.fill('3000');
        await duration.press('Tab');
      }
      await button(page,'Back to garden').tap();
    } else {
      for(const key of ['Tab','Tab','Tab','Enter'])await page.keyboard.press(key);
      await button(page,'Clear frame').tap();
      await button(page,'Garden').tap();
    }
    const still=await reflectedInk();
    const door=button(page,'Enter the cottage: Doodle-Do editor');
    assert.match(await door.getAttribute('aria-description'),new RegExp(`${source} frame .*blank`));
    if(playing)await page.locator('#motion').click();
    await page.keyboard.press('d');
    await painted();
    await page.keyboard.press('a');
    const returned=await reflectedInk();
    assert.ok(returned<30 && still<30,`white pixels with a blank print: ${still} at rest, ${returned} after turning`);
    if(source==='Easel') {
      await button(page,'Paint at the easel').press('Enter');
      await button(page,'Frame 2').tap();
      await button(page,'Garden').tap();
      assert.ok(await reflectedInk()>150,'switching to a painted frame restores the reflection');
    }
  });
}
test('the left roofline slopes up to the ridge without tall square steps',async t=>{
  const page=await garden(t,1366,768);
  await page.keyboard.press('w');
  await page.locator('.bearing span',{hasText:'Water lilies'}).waitFor();
  const frames=await crops(page,{x:720,y:25,width:90,height:157});
  const {rise,ledges}=await frames.evaluate(([{data,width,height}])=>{
    const edge=[];
    for(let x=0;x<width;x++) {
      let y=0;
      for(;y<height;y++){
        const i=(y*width+x)*4;
        if(data[i]<80 && data[i+2]<95)break;
      }
      edge.push(y);
    }
    return {rise:edge[0]-edge.at(-1),ledges:edge.filter((y,i)=>edge[i-1]-y>=8).length};
  });
  assert.ok(rise>60 && ledges<3,`roof rises ${rise}px with ${ledges} tall steps`);
});
test('the paper lantern under the left tree has a wide middle and narrow shoulders',async t=>{
  const page=await garden(t,1366,768);
  const band=y=>sample(page,{x:269,y,width:63,height:8});
  const middle=await band(288),shoulder=await band(268);
  assert.ok(middle.amber>.54 && middle.amber>shoulder.amber+.13,
    `paper lantern: ${middle.amber} across the middle, ${shoulder.amber} at the top`);
});
test('the square enamel wells keep the selected paint and its keyboard focus distinct',async t=>{
  const page=await garden(t,390,844);
  await button(page,'Paint at the easel').tap();
  const mint=button(page,'Mint');
  await mint.press('Enter');
  await page.keyboard.press('Tab');
  assert.equal(await mint.getAttribute('aria-pressed'),'true');
  assert.ok(await mint.evaluate(el=>{
    const focus=document.activeElement;
    return el.offsetWidth>=24 && parseFloat(getComputedStyle(el).borderRadius)<=4 &&
      el!==focus && focus.matches(':focus-visible') && getComputedStyle(focus).outlineStyle!=='none';
  }),'paint should have square corners and keyboard focus should follow Tab');
});
async function checkSunset(page) {
  await page.locator('#art[src]').evaluate(image=>image.decode());
  const sky=await page.locator('#art').evaluate(image=>{
    const canvas=document.createElement('canvas');canvas.width=128;canvas.height=72;
    const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,128,72);
    const {data}=ctx.getImageData(48,12,22,15);
    let rose=0;
    for(let i=0;i<data.length;i+=4)if(data[i]>145 && data[i]>data[i+1]+35 && data[i+2]>105)rose++;
    return rose;
  });
  assert.ok(sky>28,`missing sunset in the illustrated garden: ${sky}`);
}
test('the illustrated pond keeps the pink sunset beside the workshop',async t=>{
  await checkSunset(await garden(t,1366,768,true));
});
test('the illustrated pond still loads when the separate garden.webp is unavailable',async t=>{
  const page=await garden(t,1366,768,true,{blocked:'**/assets/garden.webp'});
  await checkSunset(page);
  await tapPrint(page,560,278);
  await button(page.frameLocator('iframe:visible'),'Add frame').waitFor({timeout:7000});
});
async function tapPrint(page,x,y) {
  const plate=await page.locator('#plate').boundingBox();
  await page.touchscreen.tap(plate.x+x*plate.width/1024,plate.y+y*plate.height/576);
}
for(const [width,height] of [[1366,768],[360,780]]) {
  test(`illustrated cottage: only the painted slopes catch taps beside the ridge (${width})`,async t=>{
    const page=await garden(t,width,height,true);
    await page.locator('#art[src]').evaluate(image=>image.decode());
    const studio=page.getByRole('dialog',{name:'Doodle-Do in the cottage'});
    // Pink sky just outside each pitch, then the pond below the steps.
    for(const [x,y] of [[582,150],[596,133],[634,133],[662,150],[612,390]]) {
      await tapPrint(page,x,y);
      assert.equal(await studio.isVisible(),false,`outside the roof at ${x},${y}`);
    }
    for(const [x,y] of [[592,150],[607,133],[626,133],[652,150]]) {
      await tapPrint(page,x,y);
      await button(page.frameLocator('iframe:visible'),'Add frame').waitFor({timeout:7000});
      await button(page,'Back to garden').tap();
    }
  });
}
for(const [width,height,part,x,y] of [
  [360,780,'upper gable',620,153], [360,780,'left pane',550,278],
  [1366,768,'upper gable',618,154], [1366,768,'side pane',734,272],
  [1366,768,'steps',610,337],
]) {
  test(`illustrated cottage: tapping the ${part} opens the editor (${width})`,async t=>{
    const page=await garden(t,width,height,true);
    await page.locator('#art[src]').evaluate(image=>image.decode());
    await tapPrint(page,x,y);
    const app=page.frameLocator('iframe[title="Doodle-Do editor"]:visible');
    await button(app,'Add frame').tap({timeout:7000});
    await app.getByRole('group',{name:'Frames',exact:true}).getByRole('button').nth(2).waitFor();
  });
}
test('illustrated cottage: the roof follows a pan without claiming the sky or the bank',async t=>{
  const page=await garden(t,360,780,true);
  await page.locator('#art[src]').evaluate(image=>image.decode());
  const studio=page.getByRole('dialog',{name:'Doodle-Do in the cottage'});
  await tapPrint(page,560,150); // Sky beside the gable, inside the span of the eaves.
  assert.equal(await studio.isVisible(),false);
  await tapPrint(page,677,336); // Beside the steps.
  assert.equal(await studio.isVisible(),false);
  const start=await page.locator('#plate').boundingBox();
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(x=>document.querySelector('#plate').getBoundingClientRect().x<x-80,start.x,{timeout:5000});
  await tapPrint(page,620,153);
  await button(page.frameLocator('iframe:visible'),'Add frame').waitFor({timeout:7000});
});
test('turning past the shore retires pointer targets, not keyboard actions, on a short phone',async t=>{
  const p=await garden(t,842,390);
  for(const [width,height] of [[842,390],[320,568]]) {
    await p.setViewportSize({width,height});
    await p.keyboard.press('r');
    await p.keyboard.press('d');
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const easel=button(p,'Paint at the easel');
    if(width===320) {
      assert.equal(await easel.evaluate(el=>getComputedStyle(el).pointerEvents),'none','no Easel tab over the pond');
      await easel.press('Enter');
      await button(p,'Garden').tap();
      await p.keyboard.press('r');
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    }
    for(const name of ['Paint at the easel','Read the Doodle-Do book','Enter the cottage: Doodle-Do editor']) {
      const target=button(p,name);
      assert.ok(await target.evaluate(el=>{
        const r=el.getBoundingClientRect();
        return [[.5,.5],[.1,.5],[.5,.9]].every(([u,v])=>el.contains(document.elementFromPoint(r.x+u*r.width,r.y+v*r.height)));
      }),`${name} at ${width}px`);
    }
    await button(p,'Paint at the easel').tap();
    await button(p,'Garden').tap();
  }
});
test('at the workshop the print belongs to the door, not a caption in front of it',async t=>{
  const p=await garden(t,390,844);
  await button(p,'Paint at the easel').tap();
  await button(p,'Clear frame').tap();
  await button(p,'Garden').tap();
  for(let n=0;n<3;n++) await p.keyboard.press('w');
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const door=button(p,'Enter the cottage: Doodle-Do editor');
  assert.equal(await door.locator('.planet-reel').isVisible(),false);
  assert.match(await door.getAttribute('aria-description'),/Easel.*1 of 4.*blank/i);
  const away=button(p,'Paint at the easel');
  assert.deepEqual(await away.evaluate(el=>[getComputedStyle(el).pointerEvents,getComputedStyle(el).opacity]),['none','0']);
  await door.tap();
  await button(p.frameLocator('iframe:visible'),'Add frame').waitFor();
});
test('the last miniature on the oak crossbar opens frame four',async t=>{
  const p=await garden(t,1280,800);
  await p.touchscreen.tap(277,614);
  assert.equal(await button(p,'Frame 4').getAttribute('aria-pressed'),'true');
  await button(p,'Garden').tap();
  await p.touchscreen.tap(195,619);
  assert.equal(await button(p,'Frame 1').getAttribute('aria-pressed'),'true');
});
for (const flat of [true,false]) {
  test(`phone: the cottage sign opens a fully framed drawing surface (${flat?'illustration':'3D'})`,async t=>{
    const page = await garden(t,360,740,flat);
    const door=button(page,'Enter the cottage: Doodle-Do editor');
    // The reviewed 360 × 740 pose has its painted sign over the doorway.
    // In 3D this taps the physical fascia rather than the DOM fallback.
    const point=flat ? await center(door.getByText('Doodle-Do',{exact:true})) : {x:199,y:316};
    const boundsDoor=await door.boundingBox();
    assert.ok(point.y<boundsDoor.y);
    await page.touchscreen.tap(point.x,point.y);
    const app=page.frameLocator('iframe[title="Doodle-Do editor"]:visible');
    const sheet=app.locator('canvas.editor');
    await sheet.waitFor({timeout:7000});
    const bounds=await sheet.boundingBox();
    assert.ok(bounds.width>=130 && bounds.y+bounds.height<=740,`sheet clipped at ${JSON.stringify(bounds)}`);
    const add=button(app,'Add frame');
    await add.tap();
    const frames=app.getByRole('group',{name:'Frames',exact:true}).getByRole('button');
    await frames.nth(2).waitFor();
    await button(page,'Back to garden').tap();
    await door.press('Enter');
    assert.equal(await frames.count(),3);
  });
}
for (const [width,height] of [[1440,900],[360,740],[568,320]]) {
  test(`the easel turns with the pond and the two marked stones lead to different destinations (${width})`,async t=>{
    const page = await garden(t,width,height);
    const easel = button(page,'Paint at the easel');
    const start = await center(easel);
    const door = await center(button(page,'Enter the cottage: Doodle-Do editor'));
    const book = await center(button(page,'Read the Doodle-Do book'));
    assert.ok(start.x<width*.32 && book.x>width*.55 && Math.abs(door.x-width/2)<width*.08,'cottage faces the fork');
    assert.ok(start.y>door.y && book.y>door.y);
    await page.keyboard.press('ArrowLeft');
    await page.waitForFunction(x=>{
      const b = document.querySelector('[aria-label="Paint at the easel"]').getBoundingClientRect();
      return b.x+b.width/2>x+innerWidth*.045;
    },start.x,{timeout:6000});
    await page.keyboard.press('r');
    await page.waitForFunction(x=>{
      const b = document.querySelector('[aria-label="Paint at the easel"]').getBoundingClientRect();
      return Math.abs(b.x+b.width/2-x)<2;
    },start.x);
    const [brush,stars] = await Promise.all(['brush','stars'].map(mark=>center(page.locator(`[data-stone="${mark}"]`))));
    assert.ok(brush.x>start.x && brush.x<width*.5 && stars.x>width*.5 && stars.x<book.x);
    assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y).dataset.stone,stars),'stars','the constellation does not open the book');
    await page.touchscreen.tap(brush.x,brush.y);
    await button(page,'Clear frame').tap();
    await button(page,'Undo').tap();
    await button(page,'Garden').tap();
    await page.touchscreen.tap(stars.x,stars.y);
    await page.locator('#pins [data-to=planet]').waitFor();
  });
}
