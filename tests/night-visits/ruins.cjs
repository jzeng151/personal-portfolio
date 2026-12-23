// Run with the same server and Playwright environment as spatial.cjs.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8908/explore/';

test('Twin Peaks: the red jug survives the siege above dry paving and dark shops',async t=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
  await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,options){
      return get.call(this,kind,kind.startsWith('webgl')?{...options,preserveDrawingBuffer:true}:options);
    };
  });
  await page.goto(base+'betwixt.html?quality=low#ruins');
  const sample=await page.locator('body[data-view=ruins][data-renderer=webgl] #depth').evaluate(canvas=>{
    const c=document.createElement('canvas');c.width=640;c.height=400;
    const ctx=c.getContext('2d');ctx.drawImage(canvas,0,0,640,400);
    const pixels=ctx.getImageData(0,0,640,400).data;
    let blaze=0,red=0,dry=0;
    for(let i=0;i<pixels.length;i+=4){
      const x=(i/4)%640,y=Math.floor(i/2560),r=pixels[i],g=pixels[i+1],b=pixels[i+2];
      if((x<100||x>450)&&r>220&&g>75&&b<120&&g>b*1.45)blaze++;
      if(x>333&&x<375&&y>260&&y<309&&r>120&&r>g*1.55&&r>b*1.55)red++;
      // Below the fountain: exposed flagstones and cinders, not a plaza-wide reflection.
      if(x>=210&&x<430&&y>=346&&r>=b*.93&&r>22)dry++;
    }
    return {blaze,red,dry};
  });
  assert.ok(sample.red>10,'the foreground jug is still visible');
  assert.ok(sample.blaze<10,`${sample.blaze} bright orange pixels in the ruined storefronts`);
  assert.ok(sample.dry>5500,`only ${sample.dry} exposed paving pixels below the fountain`);
});

test('Twin Peaks: at the toymaker the floating toy and its pool clear the phone caption',async t=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  await page.goto(base+'betwixt.html?quality=low#ruins');
  await page.locator('body[data-view=ruins][data-renderer=webgl] #depth').waitFor();
  await page.keyboard.press('w');
  assert.equal(await page.locator('.bearing span').innerText(),'The toymaker');
  const shot=await page.screenshot();
  const sample=await page.evaluate(async png=>{
    const img=new Image();img.src='data:image/png;base64,'+png;await img.decode();
    const ctx=document.createElement('canvas').getContext('2d');
    // Centre of the live view, above the lower title and away from the split handle.
    ctx.canvas.width=226;ctx.canvas.height=200;
    ctx.drawImage(img,82,370,226,200,0,0,226,200);
    const pixels=ctx.getImageData(0,0,226,200).data;
    let scarf=0,pool=0;
    for(let i=0;i<pixels.length;i+=4){
      const [r,g,b]=[pixels[i],pixels[i+1],pixels[i+2]];
      if(r>65&&r>g*3&&r>b*2)scarf++;
      if(b>68&&b>r*1.6&&g>r*1.5)pool++;
    }
    return {scarf,pool};
  },shot.toString('base64'));
  assert.ok(sample.scarf>120,`only ${sample.scarf} red scarf pixels above the title`);
  assert.ok(sample.pool>600,`only ${sample.pool} water pixels around the toy`);
});

test('Twin Peaks: the east stall rafters stay under both cream stripes',async t=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  await page.goto(base+'betwixt.html?quality=high#market');
  const roof=page.locator('body[data-view=market][data-renderer=webgl] #depth');
  const shot=await roof.screenshot({type:'png'});
  const marks=await page.evaluate(async png=>{
    const img=new Image();img.src='data:image/png;base64,'+png;await img.decode();
    const ctx=document.createElement('canvas').getContext('2d');
    // The edge of the neighbouring crimson stripe can be as dark as oak,
    // but has more blue than green. Check the cream canvas is in frame too.
    return [[1092,371],[1420,362]].map(([x,y])=>{
      ctx.drawImage(img,x-12,y-6,24,12,0,0,24,12);
      const pixels=ctx.getImageData(0,0,24,12).data;
      let oak=0,cream=0;
      for(let i=0;i<pixels.length;i+=4){
        const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
        if(r<150&&g>b)oak++;
        if(r>205&&g>145&&b>90)cream++;
      }
      return {oak,cream};
    });
  },shot.toString('base64'));
  for(const {oak,cream} of marks){
    assert.ok(cream>50,'the illuminated canvas is in frame');
    assert.ok(oak<8,`${oak} exposed oak pixels across the awning`);
  }
});
