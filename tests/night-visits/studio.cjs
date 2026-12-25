// Opt-in renderer tests. Run with the same Playwright setup and URL as spatial.cjs.
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {singleSample,sameView}=require('./same-view.cjs');
const root=process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8908/explore/';
let browser;
before(async()=>{browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});});
after(()=>browser?.close());
async function enter(t,phone=false){
  const p=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1280,height:800},hasTouch:phone,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if (m.type()==='error') errors.push(m.text().slice(0,180));});
  t.after(async()=>{await p.close();assert.deepEqual(errors,[]);});
  p.setDefaultTimeout(10000);
  return p;
}

test('the telescope opens straight on the draggable histories and keeps the edition on return',async t=>{
  const p=await enter(t);
  const extras=[];
  p.on('request',r=>{if(r.url().includes('/studio/'))extras.push(r.url());});
  await p.goto(root+'?view=chart');
  await p.locator('body.immersive #world-view').waitFor();
  assert.deepEqual(extras,[]);
  await p.goto(root+'?view=betwixt&studio=1');
  await p.locator('body[data-renderer=webgl] #depth').waitFor();
  const handle=p.getByRole('slider',{name:'Compare the two histories'});
  assert.equal(await handle.isVisible(),true);
  assert.equal(await handle.getAttribute('aria-valuenow'),'50');
  assert.equal(await p.getByRole('navigation',{name:/Choose a road/}).count(),0);
  const box=await handle.boundingBox();
  await p.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await p.mouse.down();await p.mouse.move(400,400,{steps:6});await p.mouse.up();
  const split=Number(await handle.getAttribute('aria-valuenow'));
  assert.ok(split>20 && split<40);
  await p.keyboard.press('w');
  assert.equal(await p.locator('.bearing span').innerText(),'The toymaker');
  assert.equal(Number(await handle.getAttribute('aria-valuenow')),split);
  assert.equal(new URL(p.url()).searchParams.get('studio'),'1');
  await p.locator('#telescope').click();
  await p.locator('body.immersive #world-view').waitFor();
  assert.equal(new URL(p.url()).searchParams.get('studio'),'1');
  await p.locator('#pins [data-to=betwixt]').click();
  await handle.waitFor();
  assert.equal(await handle.getAttribute('aria-valuenow'),'50');
  await p.keyboard.press('Escape');
  await p.locator('body.immersive #world-view').waitFor();
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.to),'betwixt');
});

test('compare both telescope editions in place, keeping the planets operable',async t=>{
  const p=await enter(t);
  await singleSample(p);
  await p.goto(root+'?view=chart&studio=1');
  const sky=p.locator('body.immersive #world-view');
  await sky.waitFor();
  assert.equal(await p.locator('body').getAttribute('data-studio-scene'),'space');
  const snap=()=>p.screenshot({clip:{x:140,y:105,width:975,height:560}});
  const printed=await snap();
  await p.keyboard.press('b');
  await p.locator('body[data-edition=original]').waitFor();
  assert.ok(!await sameView(p,printed,await snap()));
  await p.keyboard.press('b');
  await p.locator('body[data-edition=studio]').waitFor();
  assert.ok(await sameView(p,printed,await snap()));
  assert.equal(await p.locator('#pins button:visible').count(),5);
});

test('Studio telescope moves behind fixed labels and comes to rest on pause',async t=>{
  const p=await enter(t);
  await p.goto(root+'?view=chart&studio=1');
  await p.locator('body[data-studio-scene=space] #world-view').waitFor();
  await p.evaluate(()=>document.fonts.ready);
  const label=p.locator('#pins [data-to=soilsense]');
  const anchor=await label.boundingBox();
  const snap=()=>p.screenshot({clip:{x:90,y:110,width:1050,height:545}});
  const start=await snap();
  await p.locator('#motion').click();
  await p.waitForTimeout(670);
  await p.locator('#motion').click();
  const stopped=await snap();
  assert.ok(!await sameView(p,start,stopped));
  assert.deepEqual(await label.boundingBox(),anchor);
  await p.waitForTimeout(250);
  assert.ok(await sameView(p,stopped,await snap()));
});

test('garden reads the editable drawing, its active frame and timing, not a second sprite',async t=>{
  const p=await enter(t);
  await p.goto(root+'?view=doodle-do&controls=classic');
  await p.getByRole('button',{name:'Remix an animation',exact:true}).first().click();
  await p.locator('.remix-frames').waitFor();
  // Exercise the same public document the studio consumes, independent of the art pass.
  const state=await p.evaluate(()=>{
    const editor=createRemix(),host=document.createElement('div');
    editor.mount(host,()=>{});
    if(!editor.drawing)return null;
    const old=editor.drawing.version;
    host.querySelectorAll('.remix-frames button')[1].click();
    host.querySelector('[aria-label=Mint]').click();
    const slider=host.querySelector('input');slider.value=14;slider.dispatchEvent(new Event('input'));
    const grid=host.querySelector('[role=application]');
    grid.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown'}));
    grid.dispatchEvent(new KeyboardEvent('keydown',{key:' '}));
    const {frames,palette,fps,frame,version}=editor.drawing;
    editor.stop();
    return [frames.length,frames[1].length,palette[2],fps,frame,frames[1][55],version>old];
  });
  assert.deepEqual(state,[4,256,'#5fdfbc',14,1,1,true]);
});

test('the Wellspring proof holds a split through changes in edition, travel and the bear’s story',async t=>{
  const p=await enter(t);
  await singleSample(p);
  await p.goto(root+'betwixt.html?studio=1&split=50&quality=high#market');
  await p.locator('body[data-renderer=webgl][data-view=market] #depth').waitFor();
  const handle=p.locator('#pull');
  assert.equal(await handle.getAttribute('aria-valuenow'),'50');
  const snap=()=>p.screenshot({clip:{x:75,y:130,width:520,height:520}});
  const print=await snap();
  await p.keyboard.press('b');
  await p.locator('body[data-edition=original]').waitFor();
  assert.ok(!await sameView(p,print,await snap()));
  await p.keyboard.press('b');
  await p.locator('body[data-edition=studio]').waitFor();
  assert.ok(await sameView(p,print,await snap()));
  await p.keyboard.press('w');
  assert.equal(await p.locator('.bearing span').innerText(),'The toymaker');
  assert.equal(await handle.getAttribute('aria-valuenow'),'50');
  await handle.press('Home');
  await p.locator('#inspect').click();
  await p.locator('#truce').click();
  assert.match(await p.locator('#event').innerText(),/copper coins/);
  await p.locator('#war').click();
  assert.match(await p.locator('#event').innerText(),/ear gone/);
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('.bearing span').innerText(),'The toymaker');
});

test('Moss lies face up on rubble inside the dry fountain, clear of the pedestal',async t=>{
  const p=await enter(t,true);
  await p.addInitScript(()=>{
    Object.defineProperty(window,'buildWellspring',{configurable:true,set(build){
      Object.defineProperty(window,'buildWellspring',{value(T,r){
        const world=build(T,r);
        window.ruinAt=t=>{
          world.render(t,0);
          return world.bear(true).center.toArray();
        };
        window.poseOnStone=()=>{
          const scene=new T.Scene(),moss=createMoss(T,scene,true),fountain=NightStudio.fountain(T);
          moss.place(new T.Matrix4(),0,0,0,1.5);moss.rest(true,fountain.seat);
          const cloth=scene.children.find(o=>o.isGroup);
          const bounds=new T.Box3().setFromObject(cloth,true);
          return {up:cloth.getWorldDirection(new T.Vector3()).y,height:bounds.max.y-bounds.min.y,right:bounds.max.x,
            gap:bounds.min.y-fountain.seat.y};
        };
        return world;
      }});
    }});
  });
  await p.goto(root+'betwixt.html?studio=1&quality=low#ruins');
  await p.locator('body[data-studio-scene=wellspring] #depth').waitFor();
  const [first,last]=await p.evaluate(()=>[ruinAt(0),ruinAt(4.5)]);
  const radius=Math.hypot(first[0],first[2]);
  assert.ok(radius>.65 && radius<1.32,'Moss is between the broken column and the inner rim');
  assert.ok(first[1]>.62 && first[1]<1.16,'Moss rests low on fallen stones, not on the upper bowl');
  const pose=await p.evaluate(()=>poseOnStone());
  assert.ok(pose.right<-.04,'the market must cover the whole torn bear at the initial split');
  assert.ok(pose.up>.96 && pose.height<.67,`face should point up, not toward the lens: ${JSON.stringify(pose)}`);
  assert.ok(Math.abs(pose.gap)<.025,'the back of the bear should touch the rubble');
  assert.deepEqual(first,last,'the torn bear must not bob');
  await p.keyboard.press('w');await p.keyboard.press('w');
  await p.getByRole('button',{name:'Examine Moss'}).tap();
  assert.match(await p.locator('#event').innerText(),/rubble.*dry fountain/);
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('#feature').isVisible(),false);
  await p.getByRole('button',{name:'Story wiki'}).tap();
  await p.locator('#mira').tap();await p.locator('#byID button').tap();
  assert.equal(await p.locator('#entity').innerText(),'Mira');
  await p.keyboard.press('Escape');await p.locator('#pull').press('End');
  await p.getByRole('button',{name:'Story wiki'}).tap();
  assert.equal(await p.locator('#entity').innerText(),'Mira');
});

test('wind moves over both ridges while the ruined foreground stays deserted',async t=>{
  const p=await enter(t);
  await p.addInitScript(()=>{
    Object.defineProperty(window,'buildWellspring',{configurable:true,set(build){
      Object.defineProperty(window,'buildWellspring',{value(T,renderer){
        const world=build(T,renderer);
        const gl=renderer.getContext(),draw=renderer.render.bind(renderer);
        let flock,trail;
        renderer.render=(scene,camera)=>{
          const birds=scene.getObjectByName('Market swifts');
          if(birds?.visible)flock=true;
          trail ||= scene.getObjectByName('Moss scraps');
          return draw(scene,camera);
        };
        window.exposure=(seconds,edge)=>{
          flock=false;trail=null;
          world.render(seconds,edge);
          // A cached pass hides static props only while drawing the moving layer.
          const scraps=trail?.visible ? new T.Box3().setFromObject(trail,true) : null;
          const sample=(x,y,w,h)=>{
            const pixels=new Uint8Array(w*h*4);
            gl.readPixels(x,y,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
            return pixels;
          };
          // Keep the stalls outside the paving sample.
          return {flock,scraps,stones:sample(364,48,526,126),sky:sample(456,612,368,170)};
        };
        return world;
      }});
    }});
  });
  await p.goto(root+'betwixt.html?studio=1&split=50&quality=high#market');
  await p.locator('body[data-studio-scene=wellspring] #depth').waitFor();
  const results=await p.evaluate(()=>[0,.5,1].map(edge=>{
    const a=exposure(0,edge),b=exposure(3.5,edge),again=exposure(0,edge);
    function changes(key,threshold){
      let n=0;
      for(let i=0;i<a[key].length;i+=4)if(Math.abs(a[key][i]-b[key][i])>threshold)n++;
      return n;
    }
    return {edge,flock:b.flock,scraps:a.scraps||b.scraps,stones:changes('stones',32),sky:changes('sky',5),
      repeats:['stones','sky'].every(key=>a[key].every((v,i)=>v===again[key][i]))};
  }));
  for(const row of results){
    assert.equal(row.flock,row.edge>0,'only the market draws the flock');
    if(row.edge===1)assert.equal(row.scraps,null,'no torn cloth in the living market');
    if(row.edge===0)assert.ok(row.scraps?.min.x< -2.5 && row.scraps.max.x>.3 && row.scraps.max.y>.5,
      'the trail of stuffing reaches from the toy stall to the rubble');
    assert.ok(row.edge===0 ? row.stones<1200 : row.stones>3000,`market activity at ${row.edge}: ${row.stones} pixels`);
    assert.ok(row.sky>5500,`sky frozen at ${row.edge}: ${row.sky} pixels changed`);
    assert.ok(row.repeats,'a new time must not leave trails on a cached frame');
  }
});

test('the tabby walks on the market stones; the ruins have no cast or contact shadows',async t=>{
  const p=await enter(t);
  await p.goto(root+'betwixt.html?studio=1&quality=high#market');
  await p.locator('body[data-studio-scene=wellspring] #depth').waitFor();
  const poses=await p.evaluate(()=>{
    const market=NightStudio.square(THREE,false),ruins=NightStudio.square(THREE,true);
    const point=new THREE.Vector3();
    function bounds(cast,time){
      if(!cast)return null;
      cast.pose(time);
      const cat=new THREE.Box3(),seller=new THREE.Box3();
      for(const mesh of cast.meshes){
        if(mesh.material.transparent)continue; // contact shadows
        const vertices=mesh.geometry.attributes.position;
        for(let i=0;i<vertices.count;i++){
          point.fromBufferAttribute(vertices,i);
          if(point.z>1.55)cat.expandByPoint(point);
          if(point.x>3.56 && point.y>1.65)seller.expandByPoint(point);
        }
      }
      return {cat:[...cat.min.toArray(),...cat.max.toArray()],head:seller.max.x-seller.min.x};
    }
    return [0,1.7,3,5.55,7.2,10,13.5,14.25,16.3].map(t=>[bounds(market,t),bounds(ruins,t)]);
  });
  for(const [market,ruins] of poses){
    assert.ok(!ruins,'no cat or cast shadows in the ruined square');
    const [,floor,,,top]=market.cat;
    assert.ok(Math.abs(floor)<.015 && top>.28 && top<.58,'paws on the square, ears and tail below knee height');
    assert.ok(market.head>.13 && market.head<.36,'the seller’s head and cap should fit between his shoulders');
  }
  const left=poses.map(([market])=>market.cat[0]);
  assert.ok(Math.max(...left)-Math.min(...left)>1,'the cat still walks');
  assert.ok(poses.every(([market])=>market.cat[3]<0),'the default split keeps the whole cat in the town');
});

test('with motion paused, moving just the split reuses both prints, but turning refreshes them',async t=>{
  const p=await enter(t);
  await p.addInitScript(()=>{
    window.drawCount=0;
    for (const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']) {
      const proto=WebGL2RenderingContext.prototype,draw=proto[name];
      proto[name]=function(...args){window.drawCount++;return draw.apply(this,args);};
    }
  });
  await p.goto(root+'betwixt.html?studio=1&quality=high#market');
  await p.locator('body[data-renderer=webgl][data-view=market] #depth').waitFor();
  const handle=p.locator('#pull');
  for(let i=0;i<10;i++) await handle.press('ArrowLeft');
  const count=()=>p.evaluate(()=>window.drawCount);
  const start=await count();
  await handle.press('ArrowRight');
  const afterSplit=await count();
  assert.ok(afterSplit>start && afterSplit-start<=2,`split cost ${afterSplit-start} draws`);
  await p.keyboard.press('d');
  assert.ok((await count())-afterSplit>2,'look changes the view and invalidates both static plates');
});

test('the studio opens at the split, lets me change art without losing the scene, and offers every project',async t=>{
  const p=await enter(t,true);
  const response=await p.goto(root+'studio.html');
  assert.equal(response.status(),200);
  const frame=p.frameLocator('iframe');
  await frame.locator('body[data-studio-scene=wellspring] #depth').waitFor();
  assert.equal(await frame.locator('#pull').getAttribute('aria-valuenow'),'50');
  await frame.locator('.passage button').last().click();
  await p.getByRole('button',{name:'Original',exact:true}).click();
  await frame.locator('body[data-edition=original]').waitFor();
  assert.equal(await frame.locator('.bearing span').innerText(),'The toymaker');
  await p.getByRole('button',{name:'Studio',exact:true}).click();
  await frame.locator('body[data-edition=studio]').waitFor();
  const selector=p.getByLabel('Destination',{exact:true});
  assert.equal(await selector.locator('option').count(),7);
  await selector.selectOption('doodle-do');
  await frame.locator('body[data-studio-scene=lagoon] #world-view').waitFor();
  assert.equal(await frame.locator('#world-view').getAttribute('data-garden'),'batched');
  await selector.selectOption('chart');
  await frame.locator('body[data-studio-scene=space] #world-view').waitFor();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth),true);
});

test('Studio starts live, carries a pause across destinations and honors reduced motion',async t=>{
  const p=await enter(t);
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.goto(root+'studio.html');
  const frame=p.frameLocator('iframe'),motion=frame.locator('#motion');
  await frame.locator('body[data-studio-scene=wellspring] #depth').waitFor();
  assert.equal(await motion.getAttribute('aria-label'),'Pause motion');
  await motion.click();
  await p.locator('#views').selectOption('doodle-do');
  await frame.locator('body[data-studio-scene=lagoon]').waitFor();
  assert.equal(await motion.getAttribute('aria-pressed'),'false');
  await motion.click();
  await p.locator('#views').selectOption('betwixt');
  await frame.locator('body[data-studio-scene=wellspring] #depth').waitFor();
  assert.equal(await motion.getAttribute('aria-label'),'Pause motion');
  await p.emulateMedia({reducedMotion:'reduce'});
  await frame.locator('body.paused').waitFor();
  await p.reload();
  await frame.locator('body[data-studio-scene=wellspring].paused').waitFor();
  assert.equal(await motion.getAttribute('aria-label'),'Resume motion');
});

test('the observatory plants use curved, folded leaves and share their geometry across pots',async t=>{
  const p=await enter(t);
  await p.goto(root+'?view=attic&studio=1');
  await p.waitForSelector('body[data-studio-scene=study] #world-view');
  const foliage=await p.evaluate(async()=>{
    const T=window.THREE,scene=new T.Scene();
    NightVisits.buildStudy(T,scene,{aspect:1.6,images:await Nightfall.load('study')});
    const leaves=[];
    scene.traverse(mesh=>{
      if(!mesh.isInstancedMesh || !mesh.geometry.name.startsWith('Leaf:'))return;
      const geo=mesh.geometry;
      geo.computeBoundingBox();
      const {x,y,z}=geo.boundingBox.getSize(new T.Vector3());
      leaves.push({copies:mesh.count,depth:z/y,width:x/y,points:geo.attributes.position.count});
    });
    return leaves;
  });
  assert.ok(foliage.length>=2 && foliage.length<=4,'distinct silhouettes without a draw call per leaf');
  for(const shape of foliage){
    assert.ok(shape.copies>10 && shape.points>=25 && shape.depth>.05,JSON.stringify(shape));
  }
  assert.ok(foliage.some(s=>s.width>.6) && foliage.some(s=>s.width<.42));
});

test('the telescope points through the clear middle pane in both room layouts',async t=>{
  const p=await enter(t);
  await p.goto(root+'?view=attic&studio=1');
  await p.waitForSelector('body[data-studio-scene=study] #world-view');
  const poses=await p.evaluate(async()=>{
    const T=window.THREE,images=await Nightfall.load('study');
    return [1.6,.46].map(aspect=>{
      const scene=new T.Scene(),room=NightVisits.buildStudy(T,scene,{aspect,images});
      scene.updateMatrixWorld();
      // The long cylinder runs along local +Y, from eyepiece to objective.
      const tube=new T.Matrix4(),m=new T.Matrix4();
      scene.traverse(o=>{
        if(o.parent?.userData.destination!=='explore' || o.geometry?.type!=='CylinderGeometry')return;
        for(let i=0;i<o.count;i++){
          o.getMatrixAt(i,m);
          if(new T.Vector3().setFromMatrixScale(m).y>2.5)tube.multiplyMatrices(o.matrixWorld,m);
        }
      });
      const origin=new T.Vector3().setFromMatrixPosition(tube);
      const axis=new T.Vector3(0,1,0).transformDirection(tube);
      const pane=new T.Ray(origin,axis).intersectPlane(new T.Plane(new T.Vector3(0,0,1),2.65),new T.Vector3());
      const focus=new T.Vector3().fromArray(room.targets.explore);
      return {z:origin.z,forward:-axis.z,pane:pane?.toArray(),miss:focus.sub(origin).cross(axis).length()};
    });
  });
  for(const {z,forward,pane,miss} of poses){
    assert.ok(z< -1 && forward>.6,`scope depth ${z}, forward component ${forward}`);
    assert.ok(pane && Math.abs(pane[0])<1 && pane[1]>3.25 && pane[1]<4.6,`window crossing: ${pane}`);
    assert.ok(miss<.02,'the Projects approach follows the tube');
  }
});

test('the two front desks have separate footprints, including their angled corners',async t=>{
  const p=await enter(t);
  await p.goto(root+'?view=attic&studio=1');
  await p.waitForSelector('body[data-studio-scene=study] #world-view');
  for(const aspect of [1.6,.46]) {
    const clearance=await p.evaluate(async aspect=>{
      const T=window.THREE, scene=new T.Scene();
      NightVisits.buildStudy(T,scene,{aspect,images:await Nightfall.load('study')});
      // Read the actual slab corners after batching, not the desk origins.
      scene.updateMatrixWorld();
      const tops=[];
      scene.traverse(mesh=>{
        if(!mesh.isInstancedMesh || mesh.geometry.type!=='BoxGeometry')return;
        const m=new T.Matrix4();
        for(let i=0;i<mesh.count;i++){
          mesh.getMatrixAt(i,m);m.premultiply(mesh.matrixWorld);
          const d=new T.Vector3().setFromMatrixScale(m);
          if(d.x<1.4 || d.z<1 || Math.abs(d.y-.076)>.0001)continue;
          tops.push([[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([x,z])=>new T.Vector3(x,0,z).applyMatrix4(m)));
        }
      });
      if(tops.length!==2)throw Error(`Found ${tops.length} full desks`);
      // A gap on any edge normal separates the two rectangles in plan.
      return Math.max(...tops.flatMap(rect=>rect.map((v,i)=>{
        const edge=v.clone().sub(rect[(i+1)%4]);
        const axis=new T.Vector3(edge.z,0,-edge.x).normalize();
        const [a,b]=tops.map(top=>top.map(corner=>corner.dot(axis)));
        return Math.min(...a)-Math.max(...b);
      })));
    },aspect);
    assert.ok(clearance>.04,`desk clearance ${clearance} at aspect ${aspect}`);
  }
});

test('the keepsakes sit on the desktops and leave both documents and the radio accessible',async t=>{
  for(const phone of [false,true]){
    const p=await enter(t,phone);
    await p.goto(root+'?view=attic&studio=1');
    await p.waitForSelector('body[data-studio-scene=study] #world-view');
    const layout=await p.evaluate(async()=>{
      const T=window.THREE,scene=new T.Scene();
      const room=NightVisits.buildStudy(T,scene,{aspect:innerWidth/innerHeight,images:await Nightfall.load('study')});
      const lens=new T.PerspectiveCamera(46,innerWidth/innerHeight,.035,1500);
      lens.position.fromArray(room.eye);lens.lookAt(...room.aim);lens.updateMatrixWorld();scene.updateMatrixWorld();
      return ['Korpokkur & Chocorpokkur','Platypus'].map(name=>{
        const toy=scene.getObjectByName(name);
        if(!toy)return {name};
        const bounds=new T.Box3().setFromObject(toy,true);
        const above=bounds.getCenter(new T.Vector3());above.y=bounds.min.y+.001;
        const hit=new T.Raycaster(above,new T.Vector3(0,-1,0)).intersectObjects(scene.children,true)
          .find(h=>h.object.geometry.type==='BoxGeometry');
        const projected=bounds.applyMatrix4(new T.Matrix4().multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse));
        return {name,gap:hit?.distance,left:projected.min.x,right:projected.max.x,bottom:projected.min.y};
      });
    });
    for(const toy of layout){
      assert.ok(toy.gap<.012 && toy.left>-1 && toy.right<1 && toy.bottom>-1,JSON.stringify(toy));
    }
    for(const [id,selector] of [['personal','.sheet a[href^="mailto:"]'],['resume','.sheet a[download]'],['contact','#copy-email']]){
      await p.locator(`#pins [data-to=${id}]`)[phone?'tap':'click']();
      await p.locator(selector).first().waitFor();await p.locator('#dismiss-sheet').click();
    }
  }
});

test('the window shadow switch removes and restores the plushies’ shadows on the journal desk',async t=>{
  const p=await enter(t);
  await singleSample(p);
  await p.goto(root+'?view=attic&studio=1&quality=high');
  await p.waitForSelector('body[data-studio-scene=study] #world-view');
  await p.locator('#lighting summary').click();
  // Just in front of the plushies’ feet, excluding the journal and labels.
  const wood=()=>p.screenshot({clip:{x:535,y:648,width:118,height:17}});
  const shade=await wood();
  await p.locator('#window-shadow').uncheck();
  assert.ok(!await sameView(p,shade,await wood()),'window light should reach the desk');
  await p.locator('#window-shadow').check();
  assert.ok(await sameView(p,shade,await wood()));
});

test('the studio study redraws the light, keeps the telescope and can return to the same room',async t=>{
  const p=await enter(t);
  await singleSample(p);
  await p.goto(root+'?view=attic&studio=1');
  await p.locator('body.immersive,body[data-graphics-error]').waitFor({state:'attached'});
  assert.equal(await p.locator('body').getAttribute('data-studio-scene'),'study');
  const snap=()=>p.screenshot({clip:{x:245,y:135,width:770,height:480}});
  const before=await snap();
  await p.locator('#lighting summary').click();
  await p.locator('#mood').selectOption('moon');
  assert.ok(!await sameView(p,before,await snap()));
  await p.locator('#mood').selectOption('dusk');
  await p.locator('#lighting summary').click();
  assert.ok(await sameView(p,before,await snap()));
  await p.locator('#pins [data-to=explore]').click();
  await p.locator('body[data-studio-scene=space]').waitFor();
  await p.locator('#leave-telescope').click();
  await p.locator('body[data-studio-scene=study]').waitFor();
});

test('after a turn the study settles back to a single atmospheric pass while motion stays on',async t=>{
  const p=await enter(t);
  await p.addInitScript(()=>{
    let draws=0;
    window.countPasses=()=>{const n=draws;draws=0;return n;};
    for(const method of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
      const proto=WebGL2RenderingContext.prototype,draw=proto[method];
      proto[method]=function(...args){draws++;return draw.apply(this,args);};
    }
  });
  await p.goto(root+'?studio=1&view=attic&quality=high');
  await p.waitForSelector('body[data-studio-scene=study] #world-view');
  await p.locator('#motion').click();
  await p.locator('#title').press('ArrowRight');
  const frames=await p.evaluate(async()=>{
    const out=[];let start;
    for(;;){
      const t=await new Promise(requestAnimationFrame);start??=t;
      out.push(countPasses());
      if(t-start>2000 && out.length>=25)return out;
    }
  });
  assert.ok(frames.slice(1).some(x=>x>1),'moving the lens must redraw the room');
  assert.deepEqual(frames.slice(-3),[1,1,1]);
});

test('studio tells the reviewer when 3D is unavailable; the illustrated split and story still work',async t=>{
  const p=await enter(t,true);
  await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind.includes('webgl')?null:get.call(this,kind,...args);};
  });
  await p.goto(root+'studio.html');
  const frame=p.frameLocator('iframe');
  await frame.locator('body[data-view=market][data-renderer=illustration]').waitFor();
  assert.equal(await frame.locator('#pull').getAttribute('aria-valuenow'),'50');
  await frame.locator('#pull').press('Home');
  await frame.getByRole('button',{name:'Examine Moss'}).tap();
  await frame.locator('#book[open]').waitFor();
  assert.match(await frame.locator('#event').innerText(),/dry fountain/);
  await p.getByLabel('Destination',{exact:true}).selectOption('chart');
  await frame.locator('body[data-graphics-error=webgl-unavailable]').waitFor();
  assert.match(await p.locator('#note').textContent(),/Illustrated view/);
  assert.equal(await p.locator('#new').isDisabled(),true);
  await frame.locator('#pins [data-to=planet]').click();
  await frame.locator('[data-to=remix]').first().click();
  await frame.locator('.remix-frames').waitFor();
});

test('the offline proof switches art without needing an HTTP origin',async t=>{
  const p=await enter(t);
  await p.context().setOffline(true);
  const local=require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../../explore/studio.html'));
  await p.goto(local.href);
  const frame=p.frameLocator('iframe');
  await frame.locator('body[data-studio-scene=wellspring]').waitFor();
  await p.locator('#old:enabled').click();
  await frame.locator('body[data-edition=original]').waitFor();
  assert.equal(await frame.locator('#pull').getAttribute('aria-valuenow'),'50');
  await p.setViewportSize({width:320,height:650});
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
  await frame.locator('#pull').press('End');
  await frame.locator('#inspect').click();
  await frame.locator('#book .close:focus').waitFor();
});

test('every split column matches its own full timeline after a turn and a reversal',async t=>{
  const p=await enter(t);
  await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,options){
      return get.call(this,kind,kind.startsWith('webgl')?{...options,antialias:false,preserveDrawingBuffer:true}:options);
    };
  });
  await p.goto(root+'betwixt.html?quality=high&studio=1#market');
  await p.waitForSelector('body[data-studio-scene=wellspring] #depth');
  const check=()=>p.evaluate(()=>{
    const gl=document.querySelector('#depth').getContext('webgl2'),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    const handle=document.getElementById('pull');
    const press=key=>handle.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
    const sample=()=>{
      const pixels=new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      return new Uint32Array(pixels.buffer);
    };
    press('End');const market=sample();press('Home');const ruins=sample();
    let mismatches=0;
    const different=market.some((v,i)=>v!==ruins[i]);
    for(const key of ['ArrowRight','ArrowLeft']){
      for(let k=0;k<10;k++)press(key);
      const split=sample();
      for(let i=0;i<split.length;i++)if(split[i]!==((i%w)<w/2?market:ruins)[i])mismatches++;
      press('End');
    }
    return {different,mismatches,error:gl.getError()};
  });
  const pass={different:true,mismatches:0,error:0};
  assert.deepEqual(await check(),pass);
  await p.keyboard.press('w');await p.keyboard.press('d');
  assert.deepEqual(await check(),pass);
  await p.setViewportSize({width:390,height:844});
  await p.waitForFunction(()=>document.getElementById('depth').width===390);
  assert.deepEqual(await check(),pass);
});

const button=(p,name)=>p.getByRole('button',{name,exact:true}).first();
async function project(t,id,name,phone=false){
  const p=await enter(t,phone);
  await singleSample(p);
  await p.goto(root+`?studio=1&view=${id}&quality=${phone?'low':'high'}`);
  await p.locator(`body.immersive[data-studio-scene=${name}] #world-view`).waitFor();
  await p.evaluate(()=>document.fonts.ready);
  return p;
}
async function compare(p,scene,clip){
  const view=()=>p.screenshot({clip});
  const stop=await p.locator('.bearing span').innerText();
  const image=await view();
  await p.keyboard.press('b');
  await p.locator('body[data-studio-scene=original]').waitFor();
  assert.ok(!await sameView(p,image,await view()),'the edition switch changes the artwork');
  await p.keyboard.press('b');
  await p.locator(`body[data-studio-scene=${scene}]`).waitFor();
  assert.equal(await p.locator('.bearing span').innerText(),stop);
  assert.ok(await sameView(p,image,await view()),'the round trip restores the artwork');
}

test('a fast touch pan does not swallow the next garden viewpoint tap',async t=>{
  const p=await project(t,'doodle-do','lagoon',true);
  const c=await p.context().newCDPSession(p);
  const swipe=(type,x)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:320}]:[]});
  await swipe('touchStart',82);
  for(let x=100;x<=262;x+=18)await swipe('touchMove',x);
  await swipe('touchEnd');
  await p.getByRole('button',{name:'Next viewpoint'}).tap();
  assert.equal(await p.locator('.bearing span').innerText(),'Water lilies');
});

async function gardenPan(p,clip,start,positions,measure){
  await p.keyboard.press('h');
  await p.locator('body.quiet').waitFor();
  await p.mouse.move(...start);await p.mouse.down();
  const frames=[];
  for(const position of positions){
    await p.mouse.move(...position);
    frames.push((await p.screenshot({animations:'disabled',clip})).toString('base64'));
  }
  await p.mouse.up();
  const images=await p.evaluateHandle(async shots=>Promise.all(shots.map(async data=>{
    const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
    const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
    return ctx.getImageData(0,0,image.width,image.height);
  })),frames);
  return images.evaluate(measure);
}

test('paused glints move with the pond instead of staying on the glass',async t=>{
  const p=await project(t,'doodle-do','lagoon');
  // Look down at the open water between the lily pads and the stepping stones.
  const clip={x:400,y:590,width:420,height:200};
  const {count,pinned}=await gardenPan(p,clip,[505,440],[[505,198],[555,198],[605,198]],images=>{
    const masks=images.map(({data})=>{
      const blue=new Set();
      for(let i=0;i<data.length;i+=4){
        const r=data[i],g=data[i+1],b=data[i+2];
        if(b>139 && g>88 && b>g+36 && g>r+21 && r<130)blue.add(i);
      }
      return blue;
    });
    return {count:masks.map(m=>m.size),pinned:[...masks[0]].filter(i=>masks[1].has(i)&&masks[2].has(i)).length};
  });
  assert.ok(count.every(n=>n>150),`missing blue ripples: ${count}`);
  assert.ok(pinned<count[0]*.2,`${pinned} of ${count[0]} highlights stayed fixed across both turns`);
});

test('a slow pan carries the garden past the lens without three-pixel hops',async t=>{
  const p=await project(t,'doodle-do','lagoon');
  // Start past the drag threshold. Match the round attic window against its
  // previous position: each single mouse pixel should move it one or two pixels.
  const clip={x:676,y:221,width:105,height:80};
  const moves=Array.from({length:8},(_,i)=>[511+i,375]);
  const shifts=await gardenPan(p,clip,[505,375],moves,images=>images.slice(1).map(({width,data},i)=>{
    const prev=images[i].data;
    const errors=[0,1,2,3].map(dx=>{
      let error=0;
      for(let j=0;j<data.length;j+=4)if(j/4%width<width-3)error+=Math.abs(data[j+4*dx]-prev[j]);
      return error;
    });
    return errors.indexOf(Math.min(...errors));
  }));
  assert.ok(shifts.every(dx=>dx===1 || dx===2),`workshop displacement per frame: ${shifts}`);
});

for(const backend of ['three','batched','direct']) test(`the workshop displays edits from the saved frame, even after an edition round trip (${backend})`,async t=>{
  const p=await project(t,'doodle-do&garden='+backend,'lagoon');
  assert.equal(await p.locator('#world-view').getAttribute('data-garden'),backend);
  for(let i=0;i<3;i++) await p.keyboard.press('w');
  await p.locator('.bearing span',{hasText:'The workshop'}).waitFor();
  const clip={x:450,y:187,width:380,height:378};
  const sign=()=>p.screenshot({clip});
  const original=await sign();
  await p.mouse.click(640,400);
  const grid=p.locator('.remix-board canvas');
  await grid.waitFor();
  const bounds=await grid.boundingBox();
  await p.mouse.move(bounds.x+bounds.width*.03,bounds.y+bounds.height*.03);
  await p.mouse.down();
  await p.mouse.move(bounds.x+bounds.width*.97,bounds.y+bounds.height*.03,{steps:4});
  await p.mouse.up();
  const saved=p.waitForEvent('download');
  await button(p,'Save .doodledo').click();
  const file=JSON.parse(require('node:fs').readFileSync(await (await saved).path(),'utf8'));
  assert.ok(Buffer.from(file.frames[0].layers[0].pixels,'base64').subarray(0,16).equals(Buffer.alloc(16,1)));
  await p.keyboard.press('Escape');
  assert.ok(!await sameView(p,original,await sign()),'a stroke alone must reach the sign without a palette change');
  await compare(p,'lagoon',clip);
  await button(p,'Remix an animation').click();
  await button(p,'Undo').click();
  await p.keyboard.press('Escape');
  assert.ok(await sameView(p,original,await sign()),'undo restores the displayed drawing');
});

for(const backend of ['batched','direct']) test(`the ${backend} garden batches travelling frames and gives the shared context back to Three`,async t=>{
  const p=await enter(t);
  await p.addInitScript(()=>{
    const gl=WebGL2RenderingContext.prototype;
    window.calls=0;
    for(const method of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
      const draw=gl[method];gl[method]=function(...args){window.calls++;return draw.apply(this,args);};
    }
  });
  await p.goto(root+`?view=doodle-do&studio=1&garden=${backend}&quality=high`);
  const canvas=await p.waitForSelector('body[data-studio-scene=lagoon] #world-view');
  assert.equal(await canvas.getAttribute('data-garden'),backend);
  const frame=()=>p.evaluate(()=>new Promise(requestAnimationFrame));
  await frame();await frame();
  await p.evaluate(()=>{window.calls=0;});
  await p.keyboard.press('w');await frame();
  const draws=await p.evaluate(()=>calls);
  assert.ok(draws>2 && draws<=18,`travelling frame used ${draws} draws`);
  await p.keyboard.press('b');await p.waitForSelector('body[data-studio-scene=original]');
  assert.equal(await canvas.getAttribute('data-garden'),null);
  await p.keyboard.press('b');await p.waitForSelector(`#world-view[data-garden=${backend}]`);
  await p.locator('#back').click();await p.waitForSelector('body[data-studio-scene=space]');
  assert.equal(await canvas.evaluate(c=>c===document.querySelector('#world-view') && c.getContext('webgl2').getError()===0),true);
  await p.locator('#pins [data-to=soilsense]').click();
  await p.waitForSelector('body[data-studio-scene=orbit]');
  await p.mouse.click(800,495);
  assert.ok(await button(p,'Plan A').isVisible());
});

async function openTimedOrbit(p){
  await p.addInitScript(()=>{
    Object.defineProperty(window,'NightStudio',{configurable:true,set(studio){
      Object.defineProperty(window,'NightStudio',{value:studio,writable:true});
      Object.defineProperty(studio,'orbit',{configurable:true,set(build){
        Object.defineProperty(studio,'orbit',{value(...args){
          const place=build(...args),draw=place.draw;
          place.draw=(renderer,scene,camera)=>{
            window.skyAt=(seconds,hidePasses=false)=>{
              const craft=scene.getObjectByName('Survey satellite');
              const streak=scene.getObjectByName('Shooting star');
              if(hidePasses && craft)craft.visible=false;
              place.update(seconds,{sunrise:false});
              if(hidePasses && streak)streak.visible=false;
              draw(renderer,scene,camera);
              if(craft)craft.visible=true;
              const gl=renderer.getContext(),sky=new Uint8Array(157*79*4);
              // A patch of Milky Way above the western limb, clear of the cabin.
              gl.readPixels(218,572,157,79,gl.RGBA,gl.UNSIGNED_BYTE,sky);
              return sky;
            };
            draw(renderer,scene,camera);
          };
          return place;
        }});
      }});
    }});
  });
  await p.goto(root+'?view=soilsense&studio=1&quality=high');
  await p.locator('body[data-studio-scene=orbit] #world-view').waitFor();
}

test('the observation sky twinkles in place instead of rotating with the clock',async t=>{
  const p=await enter(t);
  await openTimedOrbit(p);
  const counts=await p.evaluate(()=>{
    const start=skyAt(0),later=skyAt(1.6),restored=skyAt(0);
    let changed=0,sparkle=0;
    for(let i=2;i<start.length;i+=4){
      const d=Math.abs(start[i]-later[i]);
      if(d>3)changed++;
      if(d>14)sparkle++;
    }
    return {changed,sparkle,repeat:start.every((v,i)=>v===restored[i])};
  });
  assert.ok(counts.changed<400,`sky drifted across ${counts.changed} pixels`);
  assert.ok(counts.sparkle>3,'individual stars should still change brightness');
  assert.ok(counts.repeat,'revisiting the same time restores the sky');
});

test('a satellite arcs over Earth and a short streak fades out of the eastern sky',async t=>{
  const p=await enter(t);
  await openTimedOrbit(p);
  const frames=await p.evaluate(()=>{
    const gl=document.querySelector('#world-view').getContext('webgl2');
    const sample=(t,hidden)=>{
      skyAt(t,hidden);
      const bytes=new Uint8Array(900*160*4);
      gl.readPixels(190,520,900,160,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
      return bytes;
    };
    return [0,3.48,7,0].map(t=>{
      const frame=sample(t,false),background=sample(t,true);
      let east=0,west=0,x=0,y=0;
      for(let i=0;i<frame.length;i+=4){
        if(Math.abs(frame[i+1]-background[i+1])<22)continue;
        const column=i/4%900;
        if(column>540)east++;
        else {west++; x+=column; y+=Math.floor(i/3600);}
      }
      return {east,west,x:x/west,y:y/west};
    });
  });
  const [start,flash,end,repeat]=frames;
  assert.ok(start.west>60 && end.west>60,'the satellite should be visible above the limb');
  assert.ok(end.x>start.x+80 && end.y>start.y+20,'the orbit should climb to the right');
  assert.ok(flash.east>20 && !start.east && !end.east,'the streak should be brief');
  assert.deepEqual(repeat,start,'rewinding scene time should restore the pass');
});

test('the observation port changes around the same Earth and returns from the field on Plan B',async t=>{
  const p=await project(t,'soilsense','orbit');
  const earth=()=>p.screenshot({clip:{x:478,y:276,width:265,height:207}});
  const center=await earth();
  await p.keyboard.press('b');
  await p.locator('body[data-studio-scene=original]').waitFor();
  assert.ok(await sameView(p,center,await earth()),'the central Earth should be preserved');
  await p.keyboard.press('b');
  await compare(p,'orbit',{x:15,y:148,width:140,height:415});
  await p.mouse.click(36,410);assert.equal(await p.locator('.sheet').count(),0);
  await button(p,'First light').click();
  assert.ok(!await sameView(p,center,await earth()));
  await p.mouse.click(800,495);
  await button(p,'Plan B').click();
  await p.locator('[data-to=survey]').click();
  await p.locator('body[data-screen=survey].immersive').waitFor();
  assert.match(await p.title(),/Plan B.*Wheat/i);
  await p.locator('#back').click();
  await p.locator('body[data-studio-scene=orbit]').waitFor();
  await button(p,'Compare rotations').click();
  assert.equal(await button(p,'Plan B').getAttribute('aria-pressed'),'true');
});

test('a field survey uses the shared map, not a pretend second edition',async t=>{
  const p=await enter(t);
  await p.goto(root+'studio.html?view=soilsense');
  const f=p.frameLocator('iframe');
  await f.locator('body[data-studio-scene=orbit] #world-view').waitFor();
  await f.locator('[data-to=remix]').click();
  await f.locator('[data-to=survey]').click();
  await f.locator('body[data-screen=survey].immersive').waitFor();
  assert.equal(await p.locator('#old').isDisabled(),true);
  assert.match(await p.locator('#note').innerText(),/same field survey/);
  await f.locator('#back').click();
  await f.locator('body[data-studio-scene=orbit]').waitFor();
  await p.locator('#old:enabled').click();
  await f.locator('body[data-studio-scene=original]').waitFor();
});

test('the studio can run the WebGL garden after comparing histories',async t=>{
  const p=await enter(t);
  await p.goto(root+'studio.html?garden=direct');
  const f=p.frameLocator('iframe');
  await f.locator('body[data-studio-scene=wellspring] #depth').waitFor();
  await f.locator('#telescope').click();
  await f.locator('body[data-studio-scene=space] #world-view').waitFor();
  await f.locator('#pins [data-to=planet]').click();
  await f.locator('body[data-studio-scene=lagoon] #world-view').waitFor();
  assert.equal(await f.locator('#world-view').getAttribute('data-garden'),'direct');
});

test('the broader studio frames the city through its front windows only',async t=>{
  const p=await project(t,'popengine','borough');
  // Check the rendered view, not just the colour of the scene background.
  async function windowLight(x=310,width=660,y=124,height=212){
    const shot=await p.screenshot({clip:{x,y,width,height}});
    return p.evaluate(async url=>{
      const img=new Image();img.src=url;await img.decode();
      const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
      const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
      const d=ctx.getImageData(0,0,c.width,c.height).data;
      let blue=0,edges=0,green=0;
      for(let i=0;i<d.length;i+=4){
        if(d[i+2]>158 && d[i+2]-d[i]>30)blue++;
        if(d[i+1]>d[i]+6 && d[i+1]>d[i+2]+8)green++;
        if(i && Math.abs(d[i+1]-d[i-3])>34)edges++;
      }
      return {blue,edges,green};
    },'data:image/png;base64,'+shot.toString('base64'));
  }
  const home=await windowLight();
  assert.ok(home.blue>24000,`daylight at the desk: ${JSON.stringify(home)}`);
  // Look into the returns from the desk. Even at the widest turn, the
  // panels and furniture should obscure the sky that used to wrap around.
  for(const [key,x] of [['a',55],['d',990]]){
    for(let i=0;i<3;i++)await p.keyboard.press(key);
    const side=await windowLight(x,235,105,150);
    assert.ok(side.blue<1700,`solid wall facing ${key}: ${JSON.stringify(side)}`);
    await p.keyboard.press('r');
  }
  for(let i=0;i<4;i++)await p.keyboard.press('w');
  await p.getByText('Park panorama',{exact:true}).first().waitFor();
  const park=await windowLight();
  assert.ok(park.blue>20000 && park.edges>1800,`sky and distinct facades: ${JSON.stringify(park)}`);
  const lower=await windowLight(160,960,472,210);
  assert.ok(lower.green>2500 && lower.green<85000,`roofs in front of a smaller park: ${JSON.stringify(lower)}`);
});

test('the miniature venue and permit change together on a phone-sized display',async t=>{
  const p=await project(t,'popengine','borough',true);
  await p.keyboard.press('w');
  await compare(p,'borough',{x:32,y:210,width:328,height:375});
  await button(p,'Move the show').tap();
  const venue=()=>p.screenshot({clip:{x:80,y:555,width:225,height:166}});
  const street=await venue();
  await button(p,'Private venue').tap();
  assert.match(await p.locator('#trial output').innerText(),/Assembly review/);
  assert.ok(!await sameView(p,street,await venue()));
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('.bearing span').innerText(),'Street stage');
});

test('the rainy shopping street and the arcade lead to different conversations',async t=>{
  const p=await project(t,'renshuu','street');
  for(const [index,phrase] of ['コロッケを一つください。','みかんを二つください。'].entries()){
    if(index)await button(p,'Covered arcade').click();
    await p.locator('body[data-studio-scene=street].immersive #world-view').waitFor();
    await p.keyboard.press('w');
    await compare(p,'street',{x:211,y:160,width:875,height:408});
    await button(p,'Try a phrase').click();
    await button(p,'Reveal phrase').click();
    assert.equal(await p.locator('#recall [lang=ja]').innerText(),phrase);
    await p.keyboard.press('Escape');
  }
  await p.locator('#back').click();
  await p.locator('body[data-studio-scene=space]').waitFor();
});
