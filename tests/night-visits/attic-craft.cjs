// Run against the same local site and Playwright setup as keepsakes.cjs.
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8843/explore/';
let browser;
before(async()=>{browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});});
after(()=>browser?.close());

async function attic(t,width,height,flat=false,returning=false,studio=false){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',error=>errors.push(error.message));
  t.after(async()=>{await p.close();assert.deepEqual(errors,[]);});
  if(flat)await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:get.call(this,type,...args);};
  });
  if(returning)await p.addInitScript(()=>localStorage.setItem('nv.hatch','open'));
  p.setDefaultTimeout(12000);
  await p.goto(base+'?view=attic'+(studio?'&studio=1':''));
  await p.locator(flat?'body[data-graphics-error] #pins [data-to=library]':'body.immersive #world-view').waitFor();
  return p;
}

for(const mode of ['Live','Illustrated','Studio']){
  test(`${mode}: solving the journal lights the seam without leaving the attic`,async t=>{
    const flat=mode==='Illustrated';
    const p=await attic(t,360,740,flat,false,mode==='Studio');
    const hatch=p.locator('#pins [data-to=hatch]');
    assert.equal(await hatch.count(),0);
    if(flat)await p.locator('#art').evaluate(i=>i.decode());
    const lip=()=>p.screenshot({clip:{x:183,y:714,width:65,height:13}});
    const dark=await lip();
    for(const selector of ['[data-to=personal]','.nv-next','.nv-next','.nv-pocket'])await p.locator(selector).tap();
    for(const tile of [4,5,2,3,6])await p.locator(`[data-tile="${tile}"]`).tap();
    await p.getByRole('button',{name:'Close journal'}).tap();
    await hatch.waitFor();
    assert.ok(!dark.equals(await lip()),'no light in the opening');
    await hatch.press('Enter');
    await p.locator('.nv-room').waitFor();
  });
}

test('the supplied textile portraits have depth and respond to the room lighting',async t=>{
  const p=await attic(t,1440,900);
  const models=await p.evaluate(async()=>{
    const T=window.THREE,scene=new T.Scene(),images=await Nightfall.load('study');
    NightVisits.buildStudy(T,scene,{aspect:1.6,images});
    return [['Korpokkur & Chocorpokkur','sprouts'],['Platypus','platypus']].map(([name,key])=>{
      const toy=scene.getObjectByName(name),mesh=toy.geometry;
      mesh.computeBoundingBox();
      const size=mesh.boundingBox.getSize(new T.Vector3());
      return {name,depth:size.z/size.x,lit:!!toy.material.isMeshStandardMaterial,art:toy.material.map.image===images[key]};
    });
  });
  for(const model of models)assert.ok(model.depth>.09&&model.lit&&model.art,JSON.stringify(model));
});

test('Every shelf carries the same sewn, closed volumes as the attic, not a plane turned to the lens',async t=>{
  const p=await attic(t,1440,900);
  await p.click('[data-to=explore]');
  await p.click('[data-to=planet]');
  await p.locator('body.immersive .nv-modeled [data-book]').waitFor();
  const shapes=await p.evaluate(async()=>{
    const T=window.THREE, scene=new T.Scene();
    await NVPerch.ready;
    NightVisits.buildStudy(T,scene,{aspect:1.6,images:await Nightfall.load('study')});
    const shelves=Object.keys(NVPerch.covers).map(id=>NVPerch.model(T,id));
    const cloth=document.createElement('canvas');
    let original;
    return [scene,...shelves].map(group=>{
      const toy=group.getObjectByName('Korpokkur & Chocorpokkur');
      if(!toy) return null;
      const g=toy.geometry;
      g.computeBoundingBox();
      const {x,z}=g.boundingBox.getSize(new T.Vector3());
      const edges=new Map();
      const index=g.index.array;
      for(let i=0;i<index.length;i++) {
        const a=index[i], b=index[i%3===2?i-2:i+1];
        const k=Math.min(a,b)*g.attributes.position.count+Math.max(a,b);
        edges.set(k,1+(edges.get(k)||0));
      }
      const image=toy.material.map.image;
      cloth.width=image.naturalWidth;cloth.height=image.naturalHeight;
      cloth.getContext('2d').drawImage(image,0,0);
      const pixels=cloth.toDataURL();
      original??=pixels;
      return {positions:g.attributes.position.count,faces:index.length/3,depth:z/x,
        solid:[...edges.values()].every(n=>n===2),fabric:pixels===original};
    });
  });
  assert.equal(shapes.length,6);
  assert.ok(shapes[0].solid && shapes[0].fabric && shapes[0].depth>.36,JSON.stringify(shapes[0]));
  for(const toy of shapes.slice(1)) assert.deepEqual(toy,shapes[0]);
});

for(const [width,height] of [[390,844],[1366,768]]) {
  test(`Brass plates stay on the furniture through a pan and keyboard return at ${width}×${height}`,async t=>{
    const p=await attic(t,width,height);
    const plates=p.locator('#pins .pin span');
    const state=()=>plates.evaluateAll(list=>list.map(s=>{
      const r=s.parentElement.getBoundingClientRect();
      return {left:r.x,top:r.y,painted:getComputedStyle(s).opacity==='0'};
    }));
    const rest=await state();
    assert.equal(rest.length,5);
    assert.ok(rest.every(x=>x.painted),'lettering belongs in the 3D render');
    await p.mouse.move(width*.58,height*.26);await p.mouse.down();
    await p.mouse.move(width*.04,height*.21,{steps:12});await p.mouse.up();
    await p.evaluate(()=>new Promise(requestAnimationFrame));
    const turned=await state();
    assert.ok(turned.some((b,i)=>Math.abs(b.left-rest[i].left)>12));
    assert.ok(turned.filter(x=>Math.abs(x.left-5)<1).length<2,'labels piled up at the screen edge');
    await p.keyboard.press('r');
    await p.waitForFunction(x=>Math.abs(document.querySelector('#pins .pin').getBoundingClientRect().x-x)<1,rest[0].left);
    await p.getByRole('button',{name:'Contact',exact:true}).tap();
    await p.locator('#copy-email').waitFor();
  });
}

async function chart(t,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',error=>errors.push(error.message));
  t.after(async()=>{await p.close();assert.deepEqual(errors,[]);});
  p.setDefaultTimeout(12000);
  await p.goto(base+'?view=chart');
  await p.locator('body.immersive #pins [data-mounted]').first().waitFor();
  await p.evaluate(()=>document.fonts.ready);
  return p;
}

for(const [width,height,x,y] of [[480,320,373,108],[568,320,443,108]]){
  test(`chart: SoilSense and the renshuu engraving have distinct taps at ${width}×${height}`,async t=>{
    const p=await chart(t,width,height);
    // An invisible HTML button used to cover the actual Earth in the canvas.
    await p.touchscreen.tap(x,y);
    assert.equal(new URL(p.url()).searchParams.get('view'),'soilsense');
    await p.goBack();
    await p.locator('body.immersive #pins [data-to=renshuu][data-mounted]').waitFor();
    await p.getByRole('button',{name:/renshuu/i}).tap();
    assert.equal(new URL(p.url()).searchParams.get('view'),'renshuu');
  });
}

test('chart: one tap on the pink planet stays in renshuu, not the return control beneath it',async t=>{
  const p=await chart(t,320,320);
  await p.touchscreen.tap(239,238);
  assert.equal(new URL(p.url()).searchParams.get('view'),'renshuu');
  await p.locator('body.immersive[data-screen=renshuu]').waitFor();
  await p.getByRole('button',{name:'Return to star chart'}).press('Enter');
  await p.locator('body.immersive #pins [data-to=renshuu][data-mounted]').waitFor();
});

test('chart: all five gold rules and the planets above them stay clear after resize',async t=>{
  const p=await chart(t,480,320);
  for(const [width,height] of [[480,320],[568,320],[320,320],[390,844],[1024,768]]){
    await p.setViewportSize({width,height});
    await p.evaluate(async()=>{await document.fonts.ready;for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);});
    // Check the rendered engraving, not just the transparent DOM label.
    const results=await p.evaluate(async png=>{
      const image=new Image();image.src='data:image/png;base64,'+png;await image.decode();
      const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
      const ctx=c.getContext('2d');ctx.drawImage(image,0,0);
      return [...document.querySelectorAll('#pins button')].map(pin=>{
        const {left,top,width,height}=pin.getBoundingClientRect(),x=left+width/2;
        const w=Math.floor(width*.6);
        const rule=ctx.getImageData(x-w/2,top+height/2-1,w,7).data;
        let gold=0;
        for(let i=0;i<w;i++)for(let j=0;j<7;j++){
          const k=(j*w+i)*4;
          if(rule[k]>65&&rule[k]-rule[k+2]>20){gold++;break;}
        }
        const globe=document.elementFromPoint(x,top-Math.min(innerWidth,innerHeight)*.09);
        return {id:pin.dataset.to,gold:gold/w,globe:globe?.id,hit:pin.contains(document.elementFromPoint(x,top+height/2))};
      });
    },(await p.screenshot()).toString('base64'));
    assert.equal(results.length,5);
    for(const result of results)assert.ok(result.gold>.9&&result.globe==='world-view'&&result.hit,
      `${width}×${height}: ${JSON.stringify(result)}`);
  }
});

for(const [size,x,y] of [[320,141,101],[360,158,113],[360,158,114]]){
  test(`illustrated Projects opens the chart at ${size}×${size} (${x},${y})`,async t=>{
    const p=await attic(t,size,size,true);
    await p.locator('#art').evaluate(i=>i.decode());
    await p.evaluate(()=>document.fonts.ready);
    await p.touchscreen.tap(x,y);
    assert.equal(new URL(p.url()).searchParams.get('view'),'chart');
    assert.equal(await p.locator('#pins button').count(),5);
  });
}

for(const [width,height] of [[320,320],[360,360],[320,480],[390,390],[600,800]]){
  test(`illustrated desk plaques and Retry 3D keep their own tap edges at ${width}×${height}`,async t=>{
    const p=await attic(t,width,height,true,true);
    await p.locator('#art').evaluate(i=>i.decode());
    await p.evaluate(()=>document.fonts.ready);
    const misses=await p.locator('#pins .pin, #retry-3d').evaluateAll(pins=>pins.flatMap(pin=>{
      const r=pin.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      if(r.width<44||r.height<44)return [[pin.dataset.to||pin.id,r.width,r.height]];
      return [[x,y],[r.left+1,y],[r.right-1,y],[x,r.top+1],[x,r.bottom-1]].flatMap(([x,y])=>{
        const hit=document.elementFromPoint(x,y)?.closest('button');
        return hit===pin?[]:[[pin.dataset.to||pin.id,x,y,hit?.dataset.to||hit?.id]];
      });
    }));
    assert.deepEqual(misses,[]);
  });
}

test('illustrated arrivals keep the book spines and hatch pull tappable in all five crops',async t=>{
  const p=await attic(t,390,844,true,true);
  for(const [width,height,sx,sy,hx,hy] of [
    [390,844,70,657,237,804],[800,1000,253,778,449,951],
    [1072,800,947,282,501,710],[1440,810,1190,285,677,771],[1728,768,1310,266,823,730]
  ]){
    await p.setViewportSize({width,height});
    await p.waitForFunction(([w,h])=>{
      const r=document.querySelector('#art').getBoundingClientRect();
      return Math.abs(r.width-w)<1&&Math.abs(r.height-h)<1;
    },[width,height]);
    await p.locator('#art').evaluate(i=>i.decode());
    const hits=await p.evaluate(points=>points.map(([x,y])=>document.elementFromPoint(x,y).closest('button')?.dataset.to),[[sx,sy],[hx,hy]]);
    assert.deepEqual(hits,['library','hatch'],`${width}×${height}: ${hits}`);
  }
  await p.touchscreen.tap(1310,266);
  await p.locator('#nv-library[open] .nv-cover').first().waitFor();
  await p.keyboard.press('Escape');
  await p.touchscreen.tap(823,730);
  await p.locator('.nv-room').waitFor();
});

for(const [width,height,x,y] of [[360,740,56,592],[1440,900,1250,322]]){
  test(`tap the actual cloth bindings above the plaque at ${width}×${height}`,async t=>{
    const p=await attic(t,width,height);
    assert.equal(await p.evaluate(([x,y])=>document.elementFromPoint(x,y).id,[x,y]),'world-view');
    // A tap alone can pass by hitting a distant case *through* the floor.
    const first=await p.evaluate(async([x,y])=>{
      const T=window.THREE,scene=new T.Scene(),aspect=innerWidth/innerHeight;
      const room=NightVisits.buildStudy(T,scene,{aspect,images:await Nightfall.load('study')});
      const camera=new T.PerspectiveCamera(46,aspect,.035,1500);
      camera.position.fromArray(room.eye);camera.lookAt(...room.aim);camera.updateMatrixWorld();scene.updateMatrixWorld();
      const ray=new T.Raycaster();ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera);
      const hit=ray.intersectObjects(scene.children,true).find(h=>h.object.isMesh&&!h.object.material.transparent);
      return {surface:hit?.object.geometry.name, volume:hit?.object.material.userData.volume};
    },[x,y]);
    assert.equal(first.surface,'Project spine');
    assert.ok(['planet','popengine','soilsense','renshuu','betwixt'].includes(first.volume));
    await p.touchscreen.tap(x,y);
    await p.locator('#nv-library[open] .nv-cover').first().waitFor();
    assert.equal(await p.locator('#nv-library .nv-cover').count(),5);
    await p.keyboard.press('Escape');
    await p.locator('#nv-library').waitFor({state:'hidden'});
    await p.getByRole('button',{name:'Project books',exact:true}).press('Enter');
    await p.locator('#nv-library[open] .nv-cover[data-volume=planet]').waitFor();
    assert.equal(await p.locator('#nv-library .nv-cover').count(),5);
  });

  test(`the ${width}×${height} hatch is a clear cut in the floor, not a sticker`,async t=>{
    const p=await attic(t,width,height,false,true);
    const hatch=p.getByRole('button',{name:'Go down through the lit hatch'});
    const box=await hatch.boundingBox();
    const result=await p.evaluate(async box=>{
      const T=window.THREE,scene=new T.Scene(),aspect=innerWidth/innerHeight;
      const room=NightVisits.buildStudy(T,scene,{aspect,images:await Nightfall.load('study')});
      const camera=new T.PerspectiveCamera(46,aspect,.035,1500);
      camera.position.fromArray(room.eye);camera.lookAt(...room.aim);camera.updateMatrixWorld();scene.updateMatrixWorld();
      const door=scene.getObjectByName('Floor hatch');
      if(!door)return null;
      const boards=door.children.find(m=>m.geometry?.name==='Lift boards');
      const bounds=new T.Box3().setFromObject(boards);
      const floorRay=new T.Raycaster(new T.Vector3(bounds.min.x-.1,.05,door.position.z+.1),new T.Vector3(0,-1,0));
      const floor=floorRay.intersectObjects(scene.children,true).find(h=>h.object.material.map&&!h.object.material.transparent);
      const samples=[];
      for(const x of [.08,.5,.92])for(const z of [.15,.85]){
        const point=bounds.min.clone().lerp(bounds.max,x);
        point.y=bounds.max.y;point.z=bounds.min.z+(bounds.max.z-bounds.min.z)*z;
        const projected=point.project(camera),ray=new T.Raycaster();ray.setFromCamera(projected,camera);
        const first=ray.intersectObjects(scene.children,true).find(h=>h.object.isMesh&&!h.object.material.transparent);
        samples.push(first?.object.parent===door&&Math.abs(projected.y)<1&&Math.abs(projected.x)<1);
      }
      const center=bounds.getCenter(new T.Vector3()).project(camera);
      return {samples,gap:Math.abs(floor.point.y-bounds.max.y),grain:floor.object.material.map===boards.material.map,
        error:Math.hypot((center.x+1)*innerWidth/2-box.x-box.width/2,(1-center.y)*innerHeight/2-box.y-box.height/2)};
    },box);
    assert.ok(result,'missing hatch geometry');
    assert.ok(result.samples.every(Boolean)&&result.gap<.001&&result.grain&&result.error<18,JSON.stringify(result));
    await hatch.tap();
    await p.locator('.nv-room').waitFor();
  });
}
