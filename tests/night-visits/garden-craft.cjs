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
async function garden(t,width,height,flat=false,{blocked,quality,clock,mobile=false}={}) {
  const page = await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:true,isMobile:mobile});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  t.after(async()=>{await page.close();assert.deepEqual(errors,[]);});
  if (flat) await page.addInitScript(()=>{
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type,...args){
      return type.startsWith('webgl') ? null : get.call(this,type,...args);
    };
  });
  if (clock) await page.clock.install({time:new Date('2026-12-22T21:00:00Z')});
  if (blocked) await page.route(blocked,route=>route.abort());
  if (mobile) await page.goto(new URL('.',url).href); // Give a browser Back gesture somewhere to go.
  await page.goto(quality ? `${url}&quality=${quality}` : url);
  await page.locator(flat?'body[data-graphics-error] .planet-cottage':'body.immersive .planet-cottage.planet-live').waitFor();
  return page;
}
const center = async target => {
  const b = await target.boundingBox();
  assert.ok(b && b.width && b.height, 'target has a footprint');
  return {x:b.x+b.width/2, y:b.y+b.height/2};
};
async function crops(page,clip,count=1,deltaY=0) {
  const frames=[];
  for(let i=0;i<count;i++) {
    if(deltaY){
      await page.evaluate(async step=>{
        if(step)document.getElementById('world-view').dispatchEvent(
          new WheelEvent('wheel',{deltaY:step,bubbles:true,cancelable:true}));
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      },i?deltaY:0);
    }else if(i)await page.waitForTimeout(600);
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
      // Count the cream paper between the lantern's amber ribs, too.
      if((r>228 && g>135 && b<158) || (r===255 && g===251 && b===214))amber++;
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
// Sunlit Paint, with the two hand-lettered sign inks. Don't constrain
// the shared observatory models or the visitor’s own drawings.
const pondInks = [
  0x22183f,0x303065,0x304a70,0x22536b,0x168282,0x2eac92,0x67d2ad,0x4ae6d6,
  0xd1f3ae,0xffe586,0xfffbd6,0xca8a45,0xeea966,0x733746,0xa24b51,0x462340,
  0x783685,0xb95392,0xe473ae,0xff98bc,0xffd4c5,0x595291,
  0xffeab2,0xffb851
];
test('sunlight reaches the sky, flowering canopy and lotus beds',async t=>{
  const page=await garden(t,1366,768,false,{quality:'high'});
  for(const [name,x,y,width,height,tones,min] of [
    ['sun',515,0,300,163,[0xfffbd6],3500],
    ['leaf light',50,25,400,230,[0xffe586,0xd1f3ae],600],
    ['trailing blooms',52,135,405,235,[0xff98bc,0xe473ae,0xb95392],1400],
    ['lotus petals',0,644,1366,124,[0xff98bc,0xe473ae,0xffd4c5],1200]
  ]){
    const shots=await crops(page,{x,y,width,height});
    const area=await shots.evaluate(([{data}],tones)=>{
      let n=0;
      for(let i=0;i<data.length;i+=4)if(tones.includes(data[i]<<16|data[i+1]<<8|data[i+2]))n++;
      return n;
    },tones);
    assert.ok(area>min,`${name}: only ${area} painted pixels`);
  }
});
test('the pond uses the chicken’s ink weight on the wisteria and workshop',async t=>{
  const page=await garden(t,1366,768,false,{quality:'high'});
  for(const clip of [{x:24,y:64,width:350,height:248},{x:592,y:184,width:240,height:225}]) {
    const shots=await crops(page,clip);
    const {coverage,lines,median}=await shots.evaluate(([{width,data}],palette)=>{
      const colours=new Set(palette),spans=[];
      let painted=0,run=0;
      for(let i=0;i<data.length;i+=4){
        const rgb=data[i]<<16|data[i+1]<<8|data[i+2];
        if(colours.has(rgb))painted++;
        if(rgb!==palette[0] || i/4%width===0){
          if(run)spans.push(run);
          run=0;
        }
        if(rgb===palette[0])run++;
      }
      spans.sort((a,b)=>a-b);
      return {coverage:painted*4/data.length,lines:spans.length,median:spans[spans.length>>1]};
    },pondInks);
    // A logical pixel spans about four display pixels here. Allow perspective,
    // diagonal line crossings and antialiasing at the outer mesh boundary.
    assert.ok(coverage>.85,`only ${coverage} of the crop uses the pond palette`);
    assert.ok(lines>300 && median>=2 && median<=6,`${lines} ink runs, median width ${median}`);
  }
});
async function crossSections(t,cuts){
  const page=await garden(t,1366,768);
  return page.evaluate(async cuts=>{
    const T=window.THREE, scene=new T.Scene();
    const place=NightVisits.buildGarden(T,scene,{aspect:1366/768,keepsakes:true,images:await Nightfall.load('wisteria')});
    scene.updateMatrixWorld();
    // Probe the same slice from opposite sides in world metres. A flat
    // painting gives the same intersection twice, even if it faces the lens.
    function span(x,y,z,r,axis){
      let width=2*r;
      for(const sign of [-1,1]){
        const origin=new T.Vector3(x,y,z),direction=new T.Vector3();
        origin[axis]+=sign*r;direction[axis]=-sign;
        const hit=new T.Raycaster(origin,direction,0,2*r).intersectObjects(scene.children,true).find(NVPerch.solid);
        if(!hit)return 0;
        width-=hit.distance;
      }
      return width;
    }
    const result=cuts.map(cut=>['x','z'].map(axis=>span(...cut,axis)));
    place.dispose();return result;
  },cuts);
}
test('the flanking wisteria trunks and silk lantern have round sections, not painted fronts',async t=>{
  const sections=await crossSections(t,[[-4.656,1.5,12.703,1],[7.58,1.66,10.33,1],[-3.739,1.795,12.362,.45]]);
  for(const [width,depth] of sections)assert.ok(Math.min(width,depth)>.28 && depth>width*.5,JSON.stringify(sections));
});
test('the first lotus blooms above the water in both directions, and the flowerbed has a back',async t=>{
  const [lily,bed]=await crossSections(t,[[2.454,.214,14.367,.32],[-4.68,.28,13.52,.5]]);
  assert.ok(Math.min(...lily)>.16,`bloom: ${lily}`);
  assert.ok(bed[1]>.34,`hedge: ${bed}`);
});
test('a stepping stone has a continuous rim from just under the tread to the pond',async t=>{
  const cuts=await crossSections(t,[.04,.125,.194].map(y=>[.50,y,14.64,.83]));
  for(const [width,depth] of cuts)assert.ok(width>.85 && depth>.48,JSON.stringify(cuts));
});
test('the two mountain ranges have sloping ground below the ridgelines',async t=>{
  const page=await garden(t,1366,768);
  const slopes=await page.evaluate(async()=>{
    const T=window.THREE,scene=new T.Scene(),images=await Nightfall.load('wisteria');
    const place=NightVisits.buildGarden(T,scene,{aspect:1366/768,keepsakes:true,images});
    scene.updateMatrixWorld();
    const ranges=['mountains','hills'].map(name=>{
      const range=scene.children.find(o=>o.material?.map?.image===images[name]);
      const distance=y=>new T.Raycaster(new T.Vector3(0,y,19),new T.Vector3(0,0,-1))
        .intersectObject(range,false)[0].distance;
      return distance(5)-distance(.25);
    });
    place.dispose();return ranges;
  });
  assert.ok(slopes.every(d=>d>3),`run to the foothills: ${slopes}`);
});
test('a left turn at the pond faces the easel across one continuous bank',async t=>{
  const page=await garden(t,1600,900);
  const pose=async()=>page.evaluate(async()=>{
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const visit=NVVisits.active,frame=visit.frame;
    let lens,bank;
    visit.frame=(camera,place)=>{lens=camera;bank=place.fork;frame.call(visit,camera,place);};
    try{viewer.projectTools();}finally{visit.frame=frame;}
    const [a,b,c]=bank.easel,front=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    const look=lens.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
    return {angle:Math.atan2(look.x,-look.z),alignment:look.dot(front)};
  });
  const start=await pose();
  for(const key of 'aa')await page.keyboard.press(key);
  const turned=await pose();
  const degrees=(start.angle-turned.angle)*180/Math.PI;
  assert.ok(Math.abs(degrees-50)<1,`expected the easel at the shorter left turn, got ${degrees}°`);
  assert.ok(turned.alignment<-.999,'the paper faces the path');
  // The ground between the easel and stage is a walk, not an open water channel.
  const turf=await crops(page,{x:760,y:573,width:271,height:63});
  const coverage=await turf.evaluate(([{data,width,height}])=>{
    let green=0;
    for(let i=0;i<data.length;i+=4)if(data[i+1]>105 && data[i+1]>data[i]+30 && data[i+1]>data[i+2])green++;
    return green/(width*height);
  });
  assert.ok(coverage>.27,`expected the shared lawn, got ${coverage}`);
  await page.keyboard.press('r');
  assert.deepEqual(await pose(),start);
});
test('tiny turns by the two path bushes pan without shifting the planting underfoot',async t=>{
  const page=await garden(t,1366,768,false,{quality:'high'});
  await page.mouse.move(440,170);await page.mouse.down();
  const views=[];
  for(const x of [815,821,827,821,815]){
    await page.mouse.move(x,170);
    views.push(await page.evaluate(async()=>{
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const visit=NVVisits.active,frame=visit.frame;
      let pose;
      visit.frame=(camera,place)=>{
        pose={eye:camera.position.toArray(),angle:camera.rotation.y};
        frame.call(visit,camera,place);
      };
      try{viewer.projectTools();}finally{visit.frame=frame;}
      return pose;
    }));
  }
  await page.mouse.up();
  // A stationary eye reuses the same samples for each petal, even in reverse.
  assert.ok(views[2].angle>views[1].angle && views[1].angle>views[0].angle);
  for(const view of views)assert.deepEqual(view.eye,views[0].eye);
  assert.deepEqual(views[0],views[4]);assert.deepEqual(views[1],views[3]);
});
async function stageInks(page,clip){
  const frames=await crops(page,clip);
  return frames.evaluate(([{data}])=>{
    const ink={red:0,yellow:0,white:0,slate:0,mint:0,outline:0,paper:0};
    const swatches={0xd04648:'red',0xdad45e:'yellow',0xfffafa:'white',0x8595a1:'slate',
      0x63c9a5:'mint',0x140c1c:'outline',0xfffbd6:'paper'};
    for(let i=0;i<data.length;i+=4){
      const key=swatches[data[i]<<16|data[i+1]<<8|data[i+2]];
      if(key)ink[key]++;
    }
    return ink;
  });
}
test('the stage plays the actual easel colors, including a completely blank cel',async t=>{
  const page=await garden(t,1600,900,false,{clock:true});
  for(const key of 'aa')await page.keyboard.press(key);
  const pull=page.getByRole('button',{name:/Open curtains/});
  await pull.waitFor();await page.clock.pauseAt(new Date('2026-12-22T21:01:00Z'));
  await pull.press('Enter');
  const stage=async()=>{
    await page.clock.runFor(36);
    return stageInks(page,{x:837,y:312,width:163,height:155});
  };
  const bird=await stage();
  assert.ok(bird.red>120 && bird.yellow>200 && bird.slate>100 && bird.white>2400 &&
    bird.outline>1400 && bird.paper>6600,`original inks: ${JSON.stringify(bird)}`);
  await button(page,'Paint at the easel').tap();
  await button(page,'Clear frame').tap();
  await button(page,'Garden').tap();
  const blank=await stage();
  assert.ok(blank.paper>23800,`empty stage: ${JSON.stringify(blank)}`);
  await button(page,'Paint at the easel').tap();
  await button(page,'Mint').tap();
  await page.getByLabel('Drawing sheet',{exact:true}).tap();
  await button(page,'Garden').tap();
  const mark=await stage();
  assert.ok(mark.mint>55 && mark.paper>23000,`new paint on clear paper: ${JSON.stringify(mark)}`);
  await button(page,'Paint at the easel').tap();
  await button(page,'Undo').tap();await button(page,'Undo').tap();
  await button(page,'Garden').tap();
  assert.deepEqual(await stage(),bird);
});
test('the island leaves open water under the lotus pads on both sides of the stage',async t=>{
  const p=await garden(t,390,844);
  const stranded=await p.evaluate(async()=>{
    const T=window.THREE,images=await Nightfall.load('wisteria'),failed=[];
    for(const aspect of [390/844,1,1280/800,16/9]){
      const scene=new T.Scene(),place=NightVisits.buildGarden(T,scene,{aspect,keepsakes:true,images});
      scene.updateMatrixWorld();
      const shore=scene.children.filter(o=>['island bank','slate','pearl','stone','brush','stars'].includes(o.name));
      const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),point=new T.Vector3();
      for(const mesh of scene.children.filter(o=>o.name.startsWith('lotus '))){
        const vertices=mesh.geometry.attributes.position;
        // Include the new fork and the main path. Neither turf nor a tread
        // should cut through a pad at the waterline.
        const seen=new Set();
        for(let i=0;i<vertices.count;i++){
          point.fromBufferAttribute(vertices,i).applyMatrix4(mesh.matrixWorld);
          if(point.y>.04)continue;
          const key=Math.round(point.x*8)+':'+Math.round(point.z*8);
          if(seen.has(key))continue;
          seen.add(key);
          point.y=1;ray.set(point,down);
          if(ray.intersectObjects(shore,false).length){failed.push([aspect,mesh.name]);break;}
        }
      }
      place.dispose();
    }
    return failed;
  });
  assert.deepEqual(stranded,[]);
});
test('the two theater lanterns have round lit shades, not dark slabs behind a print',async t=>{
  const page=await garden(t,1280,720);
  const shades=await page.evaluate(async()=>{
    const T=window.THREE,scene=new T.Scene(),images=await Nightfall.load('wisteria');
    const place=NightVisits.buildGarden(T,scene,{aspect:16/9,keepsakes:true,images});
    scene.updateMatrixWorld();
    const stage=scene.getObjectByName('garden theater'),u=3.96/160;
    const samples=[-1,1].map(side=>{
      const center=new T.Vector3(side*73.5*u,(141-54.5)*u-.06,.235);
      return Array.from({length:16},(_,i)=>{
        const angle=(i+.25)*Math.PI/8,normal=new T.Vector3(Math.sin(angle),0,Math.cos(angle));
        const origin=center.clone().addScaledVector(normal,7*u).applyMatrix4(stage.matrixWorld);
        const ray=new T.Raycaster(origin,normal.negate().transformDirection(stage.matrixWorld));
        const hit=ray.intersectObject(stage,false)[0];
        return hit ? stage.worldToLocal(hit.point).distanceTo(center)/u : 0;
      });
    });
    place.dispose();return samples;
  });
  for(const radii of shades){
    assert.ok(Math.min(...radii)>4.5 && Math.max(...radii)<6.6 &&
      Math.max(...radii)-Math.min(...radii)<.5,`shade around the whole lamp: ${radii}`);
  }
});
test('theater joinery leaves the curtain hem whole, pendants clear and flowers off the planks',async t=>{
  const p=await garden(t,1280,720);
  const result=await p.evaluate(async()=>{
    const T=window.THREE,scene=new T.Scene(),images=await Nightfall.load('wisteria');
    const place=NightVisits.buildGarden(T,scene,{aspect:16/9,keepsakes:true,images});
    scene.updateMatrixWorld();
    const stage=scene.getObjectByName('garden theater'),inverse=stage.matrixWorld.clone().invert();
    const point=new T.Vector3(),direction=new T.Vector3(0,0,-1).transformDirection(stage.matrixWorld);
    // Sample the actual front surfaces in the native artwork grid, not the flat PNG.
    function depth(x,y){
      point.set((x+.5-80)*3.96/160,(140.5-y)*3.96/160-.06,1).applyMatrix4(stage.matrixWorld);
      const hit=new T.Raycaster(point,direction).intersectObject(stage,false)[0];
      return hit ? Math.round((1-hit.distance)*1000) : null;
    }
    // The stationary backdrop must not contain a second pair of tied wings.
    const paint=document.createElement('canvas').getContext('2d');
    paint.drawImage(images.theater,0,0);
    const plain=[30,129].every(x=>paint.getImageData(x,54,1,54).data.every((v,i)=>i%4!==0 || v>220));
    const hems=[28,131].map(x=>[108,111,112,115,118].map(y=>depth(x,y)));
    const lamps=[0,1].map(side=>[7,13,16].map(x=>depth(side?159-x:x,53)));
    let flowers=0,beds=0;
    for(const bed of scene.children.filter(o=>['east bed','west bed','edging','woodland'].includes(o.name))){
      const vertices=bed.geometry.attributes.position,local=new T.Matrix4().multiplyMatrices(inverse,bed.matrixWorld);
      for(let i=0;i<vertices.count;i++){
        point.fromBufferAttribute(vertices,i).applyMatrix4(local);
        if(Math.abs(point.x)<4 && Math.abs(point.z)<1 && point.y>.06){
          beds++;
          if(Math.abs(point.x)<1.96 && point.z>-.38 && point.z<.48 && point.y<.47)flowers++;
        }
      }
    }
    place.dispose();return {plain,hems,lamps,flowers,beds};
  });
  assert.ok(result.plain,'there is only light behind the gathered fabric');
  assert.ok(result.beds>0);
  assert.deepEqual({steps:result.hems.map(row=>new Set(row).size),
    clear:result.lamps.map(([lamp,gap,post])=>lamp>0 && gap===null && post>0),flowers:result.flowers},
    {steps:[1,1],clear:[true,true],flowers:0});
  assert.ok(result.hems.flat().every(z=>z>0));
});
test('the field guide can face the garden theater from the workshop and reset to the pond',async t=>{
  const p=await garden(t,390,844);
  const paint=button(p,'Paint at the easel');
  for(const key of 'www')await p.keyboard.press(key);
  await button(p,'Open field guide').tap();
  const view=button(p,'Garden theater');
  assert.equal(await view.count(),1);
  await view.tap();
  const afterPaint=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await afterPaint();
  assert.equal(await paint.evaluate(el=>getComputedStyle(el).pointerEvents),'auto');
  const b=await paint.boundingBox();
  assert.ok(b.x>0 && b.width>70 && b.x+b.width<195,JSON.stringify(b));
  await p.getByRole('button',{name:/Open curtains/}).tap();await afterPaint();
  const stage=await sample(p,{x:196,y:366,width:92,height:78});
  assert.ok(stage.paper>.15 && stage.paper<.95,JSON.stringify(stage));
  await p.keyboard.press('r');
  await afterPaint();
  assert.equal(await p.locator('.bearing span').innerText(),'Wisteria pond');
  await button(p,'Read the Doodle-Do book').tap();
  await p.getByRole('dialog',{name:'Project books'}).waitFor();
});
for(const flat of [false,true])test(`the same two curtains gather and spread from the posts (${flat?'illustrated':'3D'})`,async t=>{
  const page=await garden(t,390,844,flat,{clock:true});
  if(!flat)for(const k of 'aa')await page.keyboard.press(k);
  const pull=page.getByRole('button',{name:/curtains/i});
  await pull.waitFor();
  await page.clock.pauseAt(new Date('2026-12-22T21:01:00Z'));
  const widths=()=>page.locator('.planet-rig canvas').evaluate(canvas=>{
    const pen=canvas.getContext('2d'),scale=canvas.width/114;
    return [10,41,66].map(y=>{
      const line=pen.getImageData(0,y*scale,canvas.width,1).data;
      let x=0;
      while(x<canvas.width/2 && line[x*4+3]>127)x++;
      return x/scale;
    });
  });
  assert.match(await pull.getAttribute('aria-label'),/Open.*play/);
  assert.deepEqual(await widths(),[57,57,57]);
  await pull.press('Enter');
  const open=await widths();
  assert.ok(open[0]>open[1] && open[2]>open[1] && open[1]>=7,`gathered silk: ${open}`);
  await page.locator('#motion').press('Enter');
  await pull.press('Enter');await page.clock.runFor(200);
  const half=await widths();
  assert.ok(half.every((x,i)=>x>open[i] && x<57) && half[0]>half[1],`unfolding: ${half}`);
  await pull.press('Enter');await page.clock.runFor(430);
  assert.deepEqual(await widths(),open,'reversing gathers the original folds');
  await page.locator('#motion').press('Enter');
  assert.match(await pull.getAttribute('aria-label'),/Open.*play/);
  assert.deepEqual(await widths(),[57,57,57]);
});
test('each curtain fold travels with the fabric without blinking or sliding backwards',async t=>{
  const page=await garden(t,390,844,true,{clock:true});
  await page.clock.pauseAt(new Date('2026-12-22T21:01:00Z'));
  const pull=page.getByRole('button',{name:/curtains/i});
  await pull.press('Enter');await page.locator('#motion').press('Enter');
  // Follow the five turquoise ridges, not just the leading edge. A new
  // stripe appearing at the edge or a fold wandering inwards is visible.
  const cloth=page.locator('.planet-rig canvas');
  const ridges=()=>cloth.evaluate(canvas=>{
    const w=canvas.width/2,ctx=canvas.getContext('2d');
    return [.15,.38,.8].map(y=>{
      const row=ctx.getImageData(0,Math.round(canvas.height*y),w,1).data;
      const marks=[];
      let lit=false;
      for(let x=0;x<w;x++){
        const bright=row[4*x+1]>135 && row[4*x+2]>100;
        if(bright && !lit)marks.push(x);
        lit=bright;
      }
      return marks;
    });
  });
  let before=await ridges();
  for(const direction of [1,-1]){
    await pull.press('Enter');
    for(let i=0;i<27;i++){
      await page.clock.runFor(16);
      const after=await ridges();
      for(const [j,row] of after.entries()){
        assert.equal(row.length,5,`ridges on row ${j}, step ${i}: ${row}`);
        assert.ok(row.every((v,k)=>(v-before[j][k])*direction>=-1),`${before[j]} → ${row}`);
      }
      before=after;
    }
  }
});
test('the gold pull closes both curtains, holds the same cel and resumes without stopping the pond',async t=>{
  const p=await garden(t,1600,900,false,{quality:'low',clock:true});
  const pull=p.getByRole('button',{name:/curtains/i});
  assert.equal(await pull.count(),0,'no pull over the water on arrival');
  for(const key of 'aaa')await p.keyboard.press(key);
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  assert.equal(await pull.count(),1,'a cord belongs to the stage');
  const pos=await center(pull);
  assert.ok(pos.x>1020 && pos.x<1160 && pos.y>300 && pos.y<430,JSON.stringify(pos));
  const paper=async()=>{
    const frames=await crops(p,{x:847,y:320,width:153,height:135});
    return frames.evaluate(([{data}])=>{
      let silk=0;
      for(let i=0;i<data.length;i+=4)if(data[i+2]>data[i]+35 && data[i+1]>data[i]+15)silk++;
      return silk;
    });
  };
  const reel=()=>p.locator('.planet-cottage canvas').evaluate(c=>c.toDataURL());
  const ambient=p.locator('#motion');
  await ambient.click();
  assert.ok(await paper()<150);
  await p.clock.pauseAt(new Date('2026-12-22T21:01:00Z'));
  await p.clock.runFor(200);
  await p.touchscreen.tap(pos.x,pos.y);
  const held=await reel();
  await p.clock.runFor(750);
  assert.equal(await ambient.getAttribute('aria-pressed'),'true');
  assert.match(await pull.getAttribute('aria-label'),/open.*play/i);
  assert.ok(await paper()>15500,'both halves must cover the bright paper');
  assert.ok(held===await reel(),'the hidden reel must not advance');
  await pull.press('Enter');
  await p.clock.runFor(460);
  assert.ok(held===await reel(),'open on the held drawing');
  assert.ok(await paper()<150,'the paper is exposed again');
  await p.clock.runFor(135);
  assert.ok(held!==await reel(),'advance after revealing the held cel');
});

test('the stage itself operates the curtain on a phone; reopening can play just the reel',async t=>{
  const p=await garden(t,390,844);
  for(const key of 'aaa')await p.keyboard.press(key);
  const pull=p.getByRole('button',{name:/curtains/i});
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const b=await pull.boundingBox({timeout:1500});
  assert.ok(b.width>=44 && b.height>=44 && b.x+b.width<=390 && b.x>245,JSON.stringify(b));
  assert.match(await pull.getAttribute('aria-label'),/Open.*play/);
  await p.touchscreen.tap(235,410);
  assert.match(await pull.getAttribute('aria-label'),/Close.*pause/);
  assert.equal(await p.locator('#motion').getAttribute('aria-pressed'),'false');
  const before=await p.locator('.planet-cottage canvas').evaluate(c=>c.toDataURL());
  await p.waitForFunction(old=>document.querySelector('.planet-cottage canvas').toDataURL()!==old,before,{timeout:2000});
  await p.keyboard.press('r');
  await pull.waitFor({state:'hidden'});
});

test('the 3D curtain never paints a second panel under the compass',async t=>{
  const p=await garden(t,390,844);
  for(const key of 'aaa')await p.keyboard.press(key);
  await p.getByRole('button',{name:/Open curtains/}).tap();
  await p.getByRole('button',{name:/Close curtains/}).tap();
  for(const key of ['','r']){
    if(key)await p.keyboard.press(key);
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    assert.equal(await p.locator('.planet-rig canvas').isVisible(),false);
  }
});
async function propPoint(target,u=.5){
  return target.evaluate((el,u)=>{
    const b=el.getBoundingClientRect(), x=b.x+u*b.width, y=b.y+b.height/2;
    if(!el.contains(document.elementFromPoint(x,y)))throw Error(`Not over ${el.getAttribute('aria-label')}`);
    return {x,y};
  },u);
}
async function panFrom(p,target,dx,touch){
  const {x,y}=await propPoint(target);
  if(touch){
    const cdp=await p.context().newCDPSession(p);
    const send=(type,step)=>cdp.send('Input.dispatchTouchEvent',{
      type,touchPoints:step===undefined?[]:[{x:x+dx*step/12,y}]
    });
    await send('touchStart',0);
    for(let i=1;i<=12;i++)await send('touchMove',i);
    await send('touchEnd');
    await cdp.detach();
  }else{
    await p.mouse.move(x,y);await p.mouse.down();
    await p.mouse.move(x+dx,y,{steps:12});await p.mouse.up();
  }
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  assert.equal(p.url(),url,'a pan must not navigate Back');
  assert.equal(await p.locator('dialog[open]').count(),0,'a drag is not a tap');
}
for(const first of ['easel','pond'])test(`pinching from the ${first} across both surfaces zooms without turning`,async t=>{
  const p=await garden(t,390,844,false,{mobile:true});
  const {x,y}=await propPoint(button(p,'Paint at the easel'));
  const water=x+p.viewportSize().width/6;
  assert.ok(await p.locator('#world-view').evaluate((el,[x,y])=>document.elementFromPoint(x,y)===el,[water,y]));
  // Compare layout coordinates, not Playwright's zoomed visual viewport.
  const doorX=()=>button(p,'Enter the cottage: Doodle-Do editor').evaluate(el=>el.getBoundingClientRect().x);
  const before=await doorX();
  const cdp=await p.context().newCDPSession(p);
  const send=(type,d)=>{
    const points=d===undefined?[]:[{x:x-d,y},{x:water+d,y}];
    if(first==='pond')points.reverse();
    return cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
  };
  await send('touchStart',0);
  for(let i=1;i<=7;i++)await send('touchMove',i*x/10);
  await send('touchEnd');
  await p.waitForFunction(()=>visualViewport.scale>1.1,null,{timeout:3000});
  assert.equal(await doorX(),before,'no simultaneous camera pan');
  assert.equal(await p.locator('dialog[open]').count(),0);
});
test('swiping from the easel reaches the theater and the next edge tap paints',async t=>{
  const p=await garden(t,390,844,false,{mobile:true});
  const easel=button(p,'Paint at the easel');
  await panFrom(p,easel,p.viewportSize().width*.74,true);
  const pull=p.getByRole('button',{name:/curtains/i});
  assert.ok(await pull.isVisible(),'the theater is in view');
  const {x,y}=await propPoint(easel,.1);
  await p.touchscreen.tap(x,y);
  await button(p,'Garden').waitFor({timeout:3000});
  await button(p,'Garden').tap();
  assert.match(await pull.getAttribute('aria-label'),/Open/);
});
for(const flat of [false,true])test(`the first tap after a fast drawing stroke edits the right frame (${flat?'illustrated':'3D'})`,async t=>{
  const p=await garden(t,390,844,flat,{mobile:true});
  await button(p,'Paint at the easel').tap();
  const sheet=p.getByLabel('Drawing sheet',{exact:true});
  const picture=()=>sheet.evaluate(c=>c.toDataURL());
  const first=await picture();
  const two=button(p,'Frame 2');
  const second=await two.locator('canvas').evaluate(c=>c.toDataURL());
  const b=await sheet.boundingBox();
  const cdp=await p.context().newCDPSession(p);
  // A real touch sequence can launch a browser fling even on a non-scrolling
  // canvas. A dispatched click or a mouse drag cannot reproduce the lost tap.
  const touch=(type,t)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:t===undefined?[]:[{
    x:b.x+b.width*(.03+.79*t),y:b.y+b.height*(.05+.88*t)
  }]});
  await touch('touchStart',0);
  for(let i=1;i<=6;i++)await touch('touchMove',i/6);
  await touch('touchEnd');
  await cdp.detach();
  const painted=await picture();
  assert.notEqual(painted,first);
  await two.tap();
  assert.equal(await two.getAttribute('aria-pressed'),'true','one tap must select frame 2');
  assert.equal(await picture(),second);
  await sheet.tap({position:{x:5,y:5}});
  assert.notEqual(await picture(),second);
  await button(p,'Frame 1').tap();
  assert.equal(await picture(),painted,'the next mark must not land on the first drawing');
});
for(const touch of [true,false])test(`short ${touch?'touch':'mouse'} swipes on the easel and door only turn the camera`,async t=>{
  const p=await garden(t,...(touch?[390,844]:[1440,900]),false,{mobile:touch});
  const easel=button(p,'Paint at the easel'), door=button(p,'Enter the cottage: Doodle-Do editor');
  for(const [target,dx,exit] of [[easel,10,'Garden'],[door,-10,'Back to garden']]){
    const before=await center(door);
    await panFrom(p,target,dx,touch);
    assert.ok(((await center(door)).x-before.x)*Math.sign(dx)>1,`turn from ${await target.getAttribute('aria-label')}`);
    const {x,y}=await propPoint(target);
    if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
    await button(p,exit).waitFor({timeout:3000});
    await button(p,exit).click();
  }
});
for(const touch of [true,false])test(`a downward ${touch?'touch':'mouse'} pull past the gold ring toggles exactly once`,async t=>{
  const p=await garden(t,...(touch?[375,667]:[1100,720]));
  await button(p,'Open field guide').tap();
  await button(p,'Garden theater').tap();
  const pull=p.getByRole('button',{name:/curtains/i});
  await pull.waitFor();
  const {x,y}=await center(pull);
  const cdp=await p.context().newCDPSession(p);
  const send=(type,dy)=>cdp.send('Input.dispatchTouchEvent',{
    type,touchPoints:dy===undefined ? [] : [{x,y:y+dy}]
  });
  async function drag(cancel){
    if(touch){
      await send('touchStart',0);
      for(let i=1;i<=8;i++)await send('touchMove',i*5.5);
      await send(cancel?'touchCancel':'touchEnd');
    }else{
      await p.mouse.move(x,y);await p.mouse.down();
      await p.mouse.move(x,y+100,{steps:9});await p.mouse.up();
    }
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  }
  await pull.tap();
  if(touch){await drag(true);assert.match(await pull.getAttribute('aria-label'),/Close/);}
  await drag(false);assert.match(await pull.getAttribute('aria-label'),/Open/);
  await drag(false);assert.match(await pull.getAttribute('aria-label'),/Close/);
  await pull.tap();assert.match(await pull.getAttribute('aria-label'),/Open/);
});
for(const flat of [false,true])test(`visiting the easel without painting preserves the held cel (${flat?'illustrated':'3D'})`,async t=>{
  const p=await garden(t,390,844,flat,{clock:true});
  if(!flat)for(const key of 'aaa')await p.keyboard.press(key);
  const pull=p.getByRole('button',{name:/curtains/i});
  await pull.waitFor();
  await p.clock.pauseAt(new Date('2026-12-22T21:01:00Z'));
  const reel=()=>p.locator('.planet-cottage canvas').evaluate(c=>c.toDataURL());
  const first=await reel();
  assert.match(await pull.getAttribute('aria-label'),/Open.*play/);
  await pull.press('Enter');
  await p.clock.runFor(145);
  await pull.press('Enter');
  const held=await reel();assert.ok(first!==held);
  await button(p,'Paint at the easel').press('Enter');
  await button(p,'Garden').press('Enter');
  await p.clock.runFor(500);
  assert.ok(held===await reel(),'closing an unchanged desk must not seek to frame one');
  await pull.press('Space');assert.ok(held===await reel());
  await p.clock.runFor(145);assert.ok(held!==await reel());
});

for(const flat of [false,true])test(`the first unchanged cottage copy holds a later cel, not the blank selection (${flat?'illustrated':'3D'})`,async t=>{
  const p=await garden(t,375,667,flat,{clock:true});
  const pull=p.getByRole('button',{name:/curtains/i});
  const reel=()=>p.locator('.planet-cottage canvas').evaluate(c=>c.toDataURL());
  if(!flat)for(const key of 'aaa')await p.keyboard.press(key);
  await pull.waitFor();
  await p.clock.pauseAt(new Date('2026-12-22T21:01:00Z'));
  await button(p,'Paint at the easel').press('Enter');
  await button(p,'Clear frame').press('Enter');
  await button(p,'Garden').press('Enter');
  await p.clock.runFor(50);
  const blank=await reel();
  assert.match(await pull.getAttribute('aria-label'),/Open.*play/);
  await pull.press('Enter');
  await p.clock.runFor(145);await pull.press('Enter');
  const held=await reel();assert.ok(held!==blank);
  const editor=p.frameLocator('iframe:visible');
  const visit=async edit=>{
    if(!flat){await p.keyboard.press('r');await p.clock.runFor(50);}
    await button(p,'Enter the cottage: Doodle-Do editor').press('Enter');
    const add=button(editor,'Add frame');await add.waitFor({timeout:6500});
    if(edit)await add.press('Enter');
    await button(p,'Back to garden').press('Enter');
    if(!flat)for(const key of 'aaa')await p.keyboard.press(key);
    await p.clock.runFor(500);
    assert.match(await pull.getAttribute('aria-label'),/Open/);
  };
  for(const which of ['copy','resume']){
    await visit(false);
    assert.ok(held===await reel(),`${which} without editing must preserve the held drawing`);
    await pull.press('Space');assert.ok(held===await reel());await pull.press('Space');
  }
  await visit(true);assert.ok(blank===await reel(),'an intentional new blank is published');
  await pull.press('Space');await p.clock.runFor(145);assert.ok(blank!==await reel());
});
test('the garden hint describes only controls available in the current renderer',async t=>{
  const p=await garden(t,390,844);
  const hint=()=>p.locator('#hint').textContent(),alt=()=>p.locator('#art').getAttribute('alt');
  assert.match(await hint(),/turn left.*gold ring/i);
  await p.locator('#world-view').evaluate(canvas=>{
    const gl=canvas.getContext('webgl2')||canvas.getContext('webgl');
    gl.getExtension('WEBGL_lose_context').loseContext();
  });
  await p.locator('body[data-graphics-error] .planet-pull').waitFor({timeout:5000});
  assert.match(await hint(),/gold ring/i);
  assert.doesNotMatch(await hint()+await alt(),/turn left/i);
  await p.locator('#retry-3d').tap();
  await p.locator('body.immersive .planet-cottage.planet-live').waitFor({timeout:7000});
  assert.match(await hint(),/turn left.*gold ring/i);
  await p.goto(url+'&controls=classic');
  await p.locator('body.immersive .passage').waitFor({timeout:8000});
  assert.doesNotMatch(await hint()+await alt(),/gold ring|turn left|garden theater/i);
});

test('tap the visible stage to turn toward it without opening an editor',async t=>{
  const page=await garden(t,1366,768);
  await page.touchscreen.tap(382,405);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  assert.equal(await page.locator('dialog[open]').count(),0);
  const b=await button(page,'Paint at the easel').boundingBox();
  assert.ok(b.width>200 && b.x>365 && b.x<445,JSON.stringify(b));
});
test('the easel board has a back and the cottage sign and window boxes stand proud of the door',async t=>{
  const page=await garden(t,1366,768);
  const depths=await page.evaluate(async()=>{
    const T=window.THREE,scene=new T.Scene();
    const place=NightVisits.buildGarden(T,scene,{aspect:1366/768,keepsakes:true,images:await Nightfall.load('wisteria')});
    scene.updateMatrixWorld();
    const distance=(from,to)=>{
      const aim=to.clone().sub(from);
      const ray=new T.Raycaster(from,aim.clone().normalize(),0,aim.length());
      return ray.intersectObjects(scene.children,true).find(NVPerch.solid)?.distance ?? aim.length();
    };
    const [a,b,c]=place.fork.easel;
    const side=b.clone().sub(a),normal=side.clone().cross(c.clone().sub(a)).normalize().multiplyScalar(.3);
    const centre=a.clone().lerp(c,.6).addScaledVector(side,.72);
    const f=centre.clone().add(normal),r=centre.clone().sub(normal);
    const board=f.distanceTo(r)-distance(f,r)-distance(r,f);
    const right=new T.Vector3(Math.cos(.465),0,Math.sin(.465));
    const toward=new T.Vector3(-right.z,0,right.x);
    const relief=(x,y)=>{
      const target=place.doorPoint.clone().addScaledVector(right,x);target.y=y;
      return 1-distance(target.clone().add(toward),target.clone().sub(toward));
    };
    // Look along each end wall. The side sills should project farther out
    // than the timber below them, even on the normally hidden west side.
    const sides=[-1,1].map(k=>{
      const end=(y)=>{
        const target=place.doorPoint.clone().addScaledVector(toward,-1.56);target.y=y;
        return distance(target.clone().addScaledVector(right,4*k),target);
      };
      return end(1.1)-end(1.49);
    });
    const result={board,sign:relief(0,3.64),sill:relief(-1.98,1.62),sides};
    place.dispose();return result;
  });
  assert.ok(depths.board>.05 && depths.sign>.09 && depths.sill>.12,JSON.stringify(depths));
  assert.ok(depths.sides.every(d=>d>.07),JSON.stringify(depths));
});
test('the ridges beside the cottage use distinct, saturated bands instead of a smooth gradient',async t=>{
  const page=await garden(t,1366,768);
  // Between the wisteria and the eaves, below the sun. Allow blended edges
  // on smaller WebGL buffers without pinning the art to particular hex codes.
  const {saturation,top12,largest,runs}=await sample(page,{x:490,y:235,width:74,height:92});
  assert.ok(top12>.45 && largest<.65 && runs>.62,`expected clusters of several tones: ${top12}, ${largest}, ${runs}`);
  assert.ok(saturation>.43,`washed-out ridges: ${saturation}`);
});
test('the garden theater still plays the sample if the optional easel tools are unavailable',async t=>{
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  t.after(()=>page.close());
  await page.route('**/visits/planet.js',route=>route.abort());
  await page.goto(url);
  await page.locator('body.immersive .passage').waitFor();
  for(const key of 'aaa')await page.keyboard.press(key);
  const ink=await stageInks(page,{x:713,y:271,width:135,height:132});
  assert.ok(ink.red>60 && ink.yellow>90 && ink.white>1200 && ink.outline>600 && ink.paper>3500,JSON.stringify(ink));
});
test('the left shore leaves all four thumbnail papers visible at the fork',async t=>{
  const page=await garden(t,1366,768);
  for(const key of 'aaa')await page.keyboard.press(key);
  // The painted strip can be behind a bank even when its touch target works.
  for(const x of [458,493,529,564]) {
    const {paper}=await sample(page,{x,y:517,width:19,height:20});
    assert.ok(paper>.48,`thumbnail at ${x} obscured: ${paper}`);
  }
});
test('sunlit tips and pink-to-peach blossom clusters carry through both banks',async t=>{
  const page=await garden(t,1280,800,false,{quality:'high'});
  await page.locator('#world-view').dispatchEvent('wheel',{deltaY:370});
  await page.locator('.bearing span',{hasText:'Water lilies'}).waitFor();
  await page.mouse.move(825,630);await page.mouse.down();
  await page.mouse.move(460,630,{steps:12});
  // Match the wisteria's lit edges and two petal inks. Count solid patches,
  // not isolated highlights or anti-aliased transitions into the sky.
  for(const clip of [{x:485,y:448,width:154,height:74},{x:778,y:540,width:221,height:75}]){
    const shots=await crops(page,clip);
    const blocks=await shots.evaluate(([{width,height,data}])=>{
      const rgb=i=>data[i]<<16|data[i+1]<<8|data[i+2],row=4*width;
      const patches=new Map([[0xd1f3ae,0],[0xff98bc,0],[0xffd4c5,0]]);
      for(let y=0;y<height-1;y++)for(let x=0;x<width-1;x++){
        const i=y*row+4*x,c=rgb(i);
        if(patches.has(c) && rgb(i+4)===c && rgb(i+row)===c && rgb(i+row+4)===c){
          patches.set(c,patches.get(c)+1);
        }
      }
      return [...patches.values()];
    });
    await shots.dispose();
    assert.ok(Math.min(...blocks)>16,`bank at ${clip.x}: ${blocks} blocks of lime, pink and peach`);
  }
  await page.mouse.up();
});
test('the workshop and island have separate high and low flowers among the leaves',async t=>{
  const page=await garden(t,1366,768,false,{quality:'high'});
  await page.keyboard.press('w');
  await page.locator('.bearing span',{hasText:'Water lilies'}).waitFor();
  for(const [x,y,width,height] of [[598,394,110,58],[952,390,144,60],[232,411,242,82]]){
    const shots=await crops(page,{x,y,width,height});
    const {flowers,leaves,spread}=await shots.evaluate(([{data,width,height}])=>{
      const petals=new Set([0xfffbd6,0xffd4c5,0xff98bc,0xffe586,0xe473ae]);
      const green=new Set([0x168282,0x2eac92,0x67d2ad]);
      let flowers=0,leaves=0,first=height,last=0;
      for(let i=0;i<data.length;i+=4){
        const rgb=data[i]<<16|data[i+1]<<8|data[i+2];
        if(green.has(rgb))leaves++;
        if(!petals.has(rgb))continue;
        const row=Math.floor(i/4/width);
        first=Math.min(first,row);last=Math.max(last,row);flowers++;
      }
      return {flowers,leaves,spread:last-first};
    });
    assert.ok(flowers>width*height*.03 && leaves>width*height*.13 && spread>height*.55,
      `bed at ${x}: ${flowers} flower pixels over ${spread} rows, ${leaves} leaf pixels`);
  }
});
test('the walking stones are gray granite, not the same green as the pads',async t=>{
  const page=await garden(t,1366,768,false,{quality:'high'});
  for(const y of [632,672,733]){
    const shots=await crops(page,{x:655,y,width:72,height:8});
    const stone=await shots.evaluate(([{data}])=>{
      let n=0;
      for(let i=0;i<data.length;i+=4){
        const r=data[i],g=data[i+1],b=data[i+2];
        if(Math.min(r,g,b)>116 && Math.max(r,g,b)-Math.min(r,g,b)<22)n++;
      }
      return n*4/data.length;
    });
    assert.ok(stone>.65,`only ${stone} of the tread at ${y} reads gray`);
  }
});
for(const quality of ['high','low'])test(`the lotus and pad keep sharp blocks of ink throughout a scroll (${quality})`,async t=>{
  const page=await garden(t,1366,768,false,{quality});
  const petals=[0xb95392,0xe473ae,0xff98bc,0xffd4c5,0x783685,0xfffbd6];
  // Test the paint itself, not its alignment with the monitor. The block
  // edges must move with the plant, not snap back to every third scanline.
  for(const [name,x,y,width,height,tones] of [
    ['petals',310,669,88,53,petals],
    ['right lotus',970,678,86,56,petals],
    ['pads',280,726,135,42,[0x22536b,0x168282,0x2eac92,0x67d2ad,0xd1f3ae,0x4ae6d6]]
  ]){
    await page.keyboard.press('r');
    const shots=await crops(page,{x,y,width,height},8,1);
    const counts=await shots.evaluate((frames,tones)=>frames.map(({data,width,height})=>{
      const ink=new Set(tones),rgb=i=>data[i]<<16|data[i+1]<<8|data[i+2];
      // Count 2×2 solid interiors and two-pixel steps between ink colours,
      // allowing one partially covered display pixel along each boundary.
      const row=4*width;
      let blocks=0,horizontal=0,vertical=0;
      for(let y=0;y<height-2;y++)for(let x=0;x<width-2;x++){
        const i=y*row+4*x,c=rgb(i);
        if(!ink.has(c))continue;
        const right=rgb(i+4),down=rgb(i+row),a=rgb(i+2*row),b=rgb(i+8);
        if(c===right && c===down && c===rgb(i+row+4))blocks++;
        if(c===right && c!==a && ink.has(a) && a===rgb(i+2*row+4))horizontal++;
        if(c===down && c!==b && ink.has(b) && b===rgb(i+8+row))vertical++;
      }
      return {blocks,horizontal,vertical};
    }),tones);
    await shots.dispose();
    for(const [frame,{blocks,horizontal,vertical}] of counts.entries()){
      const sharp=quality==='high'
        ? blocks>width*height*.12 && Math.min(horizontal,vertical)>60
        : blocks>width*height*.05 && Math.min(horizontal,vertical)>12 && horizontal+vertical>44;
      assert.ok(sharp,
        `${name} frame ${frame}: ${blocks} solid blocks, ${horizontal} horizontal and ${vertical} vertical steps`);
    }
  }
});
// One oversized tile can keep a crisp edge yet turn a whole floret into
// a handful of squares. Count distinct strokes along both axes up close.
async function checkInk(page,name,x,y,width,height,minimum,vertical=minimum){
  const shots=await crops(page,{x,y,width,height});
  const [columns,rows]=await shots.evaluate(([{data,width,height}])=>{
    const edge=(i,j)=>Math.max(Math.abs(data[i]-data[j]),Math.abs(data[i+1]-data[j+1]),
      Math.abs(data[i+2]-data[j+2]))>42;
    let across=0,down=0;
    for(let i=0;i<data.length;i+=4){
      if((i/4)%width && edge(i,i-4))across++;
      if(i>=width*4 && edge(i,i-width*4))down++;
    }
    return [across/((width-1)*height),down/(width*(height-1))];
  });
  await shots.dispose();
  assert.ok(columns>minimum && rows>vertical,`${name} lost its interior detail (${columns}, ${rows})`);
}
test('looking down during the first step keeps the front lotus and veins distinct',async t=>{
  const page=await garden(t,1280,720,false,{quality:'high'});
  await page.keyboard.press('h');
  await page.mouse.move(655,431);await page.mouse.down();
  await page.locator('#world-view').dispatchEvent('wheel',{deltaY:280});
  await page.mouse.move(200,129,{steps:8});
  await checkInk(page,'front lotus',751,551,92,65,.08);
  await checkInk(page,'front pad',750,640,96,52,.07);
  await page.mouse.up();
});
test('the side lotuses keep separate petals as they pass the book and easel',async t=>{
  const page=await garden(t,1280,800,false,{quality:'high'});
  await page.locator('#world-view').dispatchEvent('wheel',{deltaY:370});
  await page.locator('.bearing span',{hasText:'Water lilies'}).waitFor();
  // At the edges these flowers are wider than when turned into the centre.
  // Check the strokes separating the stacked petals, then look at the bank.
  await checkInk(page,'book lotus',1155,708,119,74,.06,.105);
  await checkInk(page,'easel lotus',463,690,110,57,.07,.105);
  await page.mouse.move(825,630);await page.mouse.down();
  await page.mouse.move(460,630,{steps:12});
  await checkInk(page,'turned lotus',640,655,71,52,.12);
  await checkInk(page,'wisteria bed',778,540,221,75,.10,.13);
  await page.mouse.up();
});
test('the near bed, petals and lily pad retain their fine ink on approach',async t=>{
  const page=await garden(t,1280,800,false,{quality:'high'});
  await page.keyboard.press('w');
  await page.mouse.move(765,572);await page.mouse.down();
  await page.mouse.move(485,572,{steps:20});
  await checkInk(page,'petals',1001,586,78,34,.09);
  await checkInk(page,'leaf veins',1001,644,80,23,.08);
  await page.mouse.up();
  await page.keyboard.press('w');
  await checkInk(page,'Firefly bend flowers',311,454,136,109,.06);
  await page.keyboard.press('w');
  await checkInk(page,'workshop bed',22,584,202,140,.06);
});
for(const asset of ['planet.js','planet.css'])test(`late or missing ${asset} cannot blur the live garden`,async t=>{
  const pattern=`**/visits/${asset}`;
  const page=await browser.newPage({viewport:{width:1366,height:768},deviceScaleFactor:1.25,reducedMotion:'reduce'});
  t.after(()=>page.close());
  let resume;
  const pending=new Promise(r=>resume=r);
  await page.route(pattern,async route=>{await pending;await route.abort();});
  const canvas=page.locator('body.immersive #world-view');
  try{
    await Promise.all([page.waitForRequest(pattern),
      page.goto(`${url}&quality=low`,{waitUntil:'domcontentloaded'})]);
    await canvas.waitFor();
    await page.keyboard.press('w');
    await page.locator('.bearing span',{hasText:'Water lilies'}).waitFor();
    assert.equal(await canvas.evaluate(c=>getComputedStyle(c).imageRendering),'pixelated');
  }finally{resume();}
  await page.waitForLoadState();
  assert.equal(await canvas.evaluate(c=>getComputedStyle(c).imageRendering),'pixelated');
  await page.goto(`${url}&quality=low&controls=classic`);
  await canvas.waitFor();
  assert.equal(await canvas.evaluate(c=>getComputedStyle(c).imageRendering),'auto');
});
test('the garden does not smear its pixel edges when the backing store is scaled',async t=>{
  const page=await garden(t,1366,768,false,{quality:'low'});
  const canvas=page.locator('#world-view');
  for(const key of ['w','a','d','r']){
    await page.keyboard.press(key);
    const [backing,display,filter]=await canvas.evaluate(c=>[c.width,c.clientWidth,getComputedStyle(c).imageRendering]);
    assert.ok(backing<display,`expected Low to exercise magnification, got ${backing}/${display}`);
    assert.equal(filter,'pixelated');
  }
});
for(const [name,step,x,y,width,height] of [
  ['lotus',0,302,664,94,66],['island bed',1,302,432,203,82]
])test(`the ${name} keeps its paint as it travels across the screen`,async t=>{
  const page=await garden(t,1366,768,false,{quality:'high'});
  if(step)await page.keyboard.press('w');
  // Align consecutive crops first: translating a whole flower should not
  // change the brush marks inside it. Leave a margin for each candidate shift.
  const pad=6;
  const samples=await crops(page,{x:x-pad,y:y-pad,width:width+2*pad,height:height+2*pad},10,3);
  const result=await samples.evaluate((frames,pad)=>{
    const [{width:w,height:h}]=frames;
    let residual=0,motion=0;
    for(let i=1;i<frames.length;i++){
      const a=frames[i-1].data,b=frames[i].data;
      let best=Infinity,changes,shift;
      for(let dy=-pad;dy<=pad;dy++)for(let dx=-pad;dx<=pad;dx++){
        let sum=0,count=0;
        const offset=4*(dy*w+dx);
        for(let y=pad;y<h-pad;y++)for(let j=4*(y*w+pad);j<4*(y*w+w-pad);j+=4){
          const k=j+offset,delta=Math.max(Math.abs(a[j]-b[k]),Math.abs(a[j+1]-b[k+1]),Math.abs(a[j+2]-b[k+2]));
          sum+=delta;
          if(delta>56)count++;
        }
        if(sum<best){best=sum;changes=count;shift=Math.hypot(dx,dy);}
      }
      residual+=changes;motion+=shift;
    }
    return {motion,changed:residual/((w-2*pad)*(h-2*pad)*(frames.length-1))};
  },pad);
  await samples.dispose();
  assert.ok(result.motion>4,`${name} did not travel: ${result.motion}`);
  assert.ok(result.changed<.08,`${name} repainted ${result.changed} of the moving crop`);
});
for(const quality of ['high','low'])test(`plant detail does not flash on and off during small forward scrolls (${quality})`,async t=>{
  const page=await garden(t,1366,768,false,{quality});
  // Freeze the animation clock, not the lens. A moving edge normally crosses
  // a pixel once. Count big changes that reverse on the very next wheel step.
  const clips=quality==='low' ? [
    [0,'right lotus',.002,{x:970,y:669,width:90,height:60}]
  ] : [
    [0,'near lotus',.006,{x:300,y:664,width:101,height:73}],
    [0,'lily pad',.012,{x:270,y:728,width:137,height:39}],
    [1,'island leaves',.002,{x:284,y:421,width:247,height:96}]
  ];
  for(const [steps,name,limit,clip] of clips){
    await page.keyboard.press('r');
    if(steps)await page.keyboard.press('w');
    const samples=await crops(page,clip,12,1);
    const {flashes,moved}=await samples.evaluate(shots=>{
      const frames=shots.map(image=>image.data);
      let flashes=0,moved=0;
      for(let i=0;i<frames[0].length;i+=4){
        for(let j=1;j<frames.length-1;j++){
          for(let c=i;c<i+3;c++){
            const a=frames[j][c]-frames[j-1][c],b=frames[j+1][c]-frames[j][c];
            if(a*b<0 && Math.min(Math.abs(a),Math.abs(b))>50){flashes++;break;}
          }
        }
        if(Math.abs(frames[0][i+1]-frames.at(-1)[i+1])>25)moved++;
      }
      const area=frames[0].length/4;
      return {flashes:flashes/(area*(frames.length-2)),moved:moved/area};
    });
    await samples.dispose();
    assert.ok(moved>.08,`${name}: no visible travel (${moved})`);
    assert.ok(flashes<limit,`${name}: ${flashes} flashes per pixel per step`);
  }
});
test('reflections have broad connected areas rather than rows of bright dashes',async t=>{
  const page=await garden(t,1366,768,false,{quality:'high'});
  // Sample open water alongside the workshop and below the new fork,
  // not the sharp outlines of the petals or the granite rims.
  for(const [x,y,width,height] of [
    [713,465,70,80],[868,562,70,80],[532,714,37,32],[457,739,120,18],[532,691,40,65]
  ]){
    const shots=await crops(page,{x,y,width,height});
    const breaks=await shots.evaluate(([{data,width}])=>{
      const step=width*4;
      let n=0;
      for(let i=step;i<data.length;i+=4){
        if([0,1,2].some(c=>Math.abs(data[i+c]-data[i+c-step])>30))n++;
      }
      return n*4/(data.length-step);
    });
    assert.ok(breaks<.24,`hard changes on ${breaks} of adjacent rows at ${x},${y}`);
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
  // Keep the lit right window and adjacent timber inside the crop. Avoid
  // the moving print below the door, just to the left of the window.
  const frames=await crops(page,{x:874,y:580,width:180,height:110},3);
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
  test(`at the theater a blank ${source} frame clears the reflection without a turn (${quality}, ${playing?'playing':'paused'})`,async t=>{
    const page=await garden(t,1366,768,false,{quality,clock:true});
    const painted=()=>page.clock.runFor(32);
    const reflectedInk=async()=>{
      await painted();
      // The yellow foot picks up the plum water tint. Distinguish it from
      // both the cool silhouette and the warm paper left by an empty frame.
      const shots=await crops(page,{x:779,y:693,width:16,height:9});
      return shots.evaluate(([{data}])=>{
        let ink=0;
        for(let i=0;i<data.length;i+=4){
          const r=data[i],g=data[i+1],b=data[i+2];
          if(r>g+12 && b>g+15 && r<120)ink++;
        }
        return ink;
      });
    };
    await page.keyboard.press('w');
    await page.locator('.bearing span',{hasText:'Water lilies'}).waitFor();
    for(const key of 'aaa')await page.keyboard.press(key);
    const pull=page.getByRole('button',{name:/Open curtains/});
    await pull.waitFor();await page.clock.pauseAt(new Date('2026-12-22T21:01:00Z'));
    await pull.press('Enter');
    assert.ok(await reflectedInk()>92,'the original painted foot should reflect');
    if(playing)await page.locator('#motion').click();
    if(source==='Cottage') {
      await button(page,'Enter the cottage: Doodle-Do editor').press('Enter');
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
      await button(page,'Paint at the easel').press('Enter');
      await button(page,'Clear frame').tap();
      await button(page,'Garden').tap();
    }
    const still=await reflectedInk();
    const door=button(page,'Enter the cottage: Doodle-Do editor');
    assert.match(await door.getAttribute('aria-description'),new RegExp(`${source} frame .*blank`));
    if(playing){await page.locator('#motion').click();await pull.press('Enter');}
    await page.keyboard.press('d');
    await painted();
    await page.keyboard.press('a');
    const returned=await reflectedInk();
    assert.ok(returned<30 && still<30,`reflected ink with a blank print: ${still} at rest, ${returned} after turning`);
    if(source==='Easel') {
      await button(page,'Paint at the easel').press('Enter');
      await button(page,'Undo').tap();
      await button(page,'Garden').tap();
      assert.ok(await reflectedInk()>92,'switching to a painted frame restores the reflection');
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
test('the hanging paper lantern has wood divisions across its lit face',async t=>{
  const page=await garden(t,1366,768,false,{quality:'high'});
  for(const key of 'aaa')await page.keyboard.press(key);
  // Look inside the paper, not at the dark outline or its wooden caps.
  const shot=await crops(page,{x:285,y:253,width:57,height:47});
  const rows=await shot.evaluate(([{data,width,height}])=>{
    const frame=new Set([0x733746,0xa24b51,0x462340,0xca8a45]);
    let divided=0;
    for(let y=0;y<height;y++){
      let light=0,bar=false;
      for(let x=0;x<width;x++){
        const i=(y*width+x)*4,rgb=data[i]<<16|data[i+1]<<8|data[i+2];
        if(rgb===0xffe586 || rgb===0xfffbd6)light++;
        if(light>=5 && frame.has(rgb)){bar=true;light=0;}
        if(bar && light>=5){divided++;break;}
      }
    }
    return divided;
  });
  await shot.dispose();
  assert.ok(rows>=18,`only ${rows} rows of paper light on both sides of a rib`);
});
test('the paper lantern under the left tree has a wide middle and narrow shoulders',async t=>{
  const page=await garden(t,1366,768);
  for(const key of 'aaa')await page.keyboard.press(key);
  const band=y=>sample(page,{x:283,y,width:63,height:8});
  const middle=await band(270),shoulder=await band(246);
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
for (const failure of ['blocked inline images','an empty garden.js']) {
  test(`the illustrated pond uses the same-site WebP with ${failure}`,async t=>{
    const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
    t.after(()=>page.close());
    const restricted=failure==='blocked inline images';
    if (restricted) {
      await page.route(url,async route=>{
        const response=await route.fetch();
        await route.fulfill({response,headers:{...response.headers(),'content-security-policy':"img-src 'self'"}});
      });
    } else {
      await page.route('**/assets/night/wisteria.js',route=>route.abort(),{times:1});
      await page.route('**/assets/night/garden.js',route=>route.fulfill({status:200,contentType:'text/javascript',body:''}));
    }
    let posters=0;
    page.on('request',r=>{if (r.url().endsWith('/assets/garden.webp')) posters++;});
    await page.goto(url);
    const retry=page.locator('body[data-graphics-error] #retry-3d');
    await retry.waitFor({timeout:7000});
    await page.locator('#art[src$="assets/garden.webp"]').waitFor({timeout:5000});
    await checkSunset(page);
    await button(page,'Paint at the easel').click();
    await button(page,'Clear frame').click();
    await button(page,'Garden').click();
    await retry.click();
    if (restricted) {
      await retry.waitFor({timeout:7000});
      await checkSunset(page);
    } else await page.locator('body.immersive .planet-cottage.planet-live').waitFor({timeout:7000});
    assert.match(await page.locator('.planet-cottage').getAttribute('aria-description'),/Easel frame 1 of 4.*blank/);
    assert.equal(posters,1,'keep the usable poster across edits and Retry');
  });
}
// One changed base64 character, with the header intact. Edge still fires load.
const emptyWorkshop=[55,'4','5'], faintWorkshop=[215,'N','H'];
async function damageWorkshop(route,[offset,from,to]=emptyWorkshop) {
  const response=await route.fetch(), script=await response.text();
  const body=script.replace(/(workshop: 'data:image\/png;base64,)([^']+)/,(_,prefix,png)=>{
    assert.equal(png[offset],from);
    return prefix+png.slice(0,offset)+to+png.slice(offset+1);
  });
  assert.ok(body!==script,'damaged the workshop PNG');
  await route.fulfill({response,body});
}
async function recoverWorkshop(t,...failures) {
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',hasTouch:true});
  t.after(()=>page.close());
  let requests=0;
  await page.route(u=>u.pathname.endsWith('/assets/night/wisteria.js'),route=>{
    const failure=failures[requests++];
    if (failure==='blank') return route.fulfill({status:200,contentType:'application/javascript',body:''});
    return failure ? damageWorkshop(route,failure) : route.continue();
  });
  await page.goto(url);
  for (let attempt=1;attempt<=failures.length;attempt++) {
    await page.waitForSelector('body.immersive #world-view, #retry-3d:visible',{timeout:7000});
    assert.equal(requests,attempt);
    assert.equal(await page.locator('#mode-label').textContent(),'Illustrated view');
    await checkSunset(page);
    if (attempt===1) {
      await button(page,'Paint at the easel').click();
      await button(page,'Clear frame').click();
      await button(page,'Garden').click();
    }
    assert.match(await page.locator('.planet-cottage').getAttribute('aria-description'),/Easel frame 1 of 4.*blank/);
    await page.locator('#retry-3d').tap();
  }
  await page.locator('body.immersive .planet-cottage.planet-live').waitFor();
  assert.equal(requests,failures.length+1);
  assert.match(await page.locator('.planet-cottage').getAttribute('aria-description'),/Easel frame 1 of 4.*blank/);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await page.touchscreen.tap(210,342);
  await button(page.frameLocator('iframe:visible'),'Add frame').waitFor({timeout:7000});
}
test('the pond illustration keeps an edit through a blank script and a damaged workshop PNG',
  t=>recoverWorkshop(t,'blank',emptyWorkshop));
test('the pond illustration keeps an edit through a blank script and a partial workshop PNG',
  t=>recoverWorkshop(t,'blank',faintWorkshop));
// Faint ink below the alpha cutoff, then 5 and 10 surviving pixels of 3,430.
for (const damage of [faintWorkshop,[225,'T','X'],[247,'q','5']]) {
  test(`a partial workshop PNG at offset ${damage[0]} keeps Retry 3D available until repaired`,
    t=>recoverWorkshop(t,damage));
}
// Same silhouette, but Edge paints 100 pixels the wrong colour.
test('a damaged workshop PNG with full coverage still needs a fresh download',
  t=>recoverWorkshop(t,[2331,'s','A']));
for(const failure of ['blank script','missing workshop','undecodable workshop','damaged workshop PNG']) {
  test(`Retry 3D recovers from ${failure} without waiting for the easel tools`,async t=>{
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
    t.after(()=>page.close());
    let requests=0,release;
    const tools=new Promise(resolve=>{release=resolve;});
    await page.route('**/visits/planet.js',async route=>{await tools;await route.continue();});
    await page.route(u=>u.pathname.endsWith('/assets/night/wisteria.js'),async route=>{
      if (++requests>1) return route.continue();
      if (failure==='blank script') return route.fulfill({status:200,contentType:'text/javascript',body:''});
      if (failure==='damaged workshop PNG') return damageWorkshop(route);
      const response=await route.fetch();
      const damage=failure==='missing workshop' ? 'delete NightVisits.artwork.wisteria.workshop;' :
        "NightVisits.artwork.wisteria.workshop='data:image/png;base64,iVBORw0KGgo=';";
      await route.fulfill({response,body:await response.text()+'\n'+damage});
    });
    try {
      await Promise.all([page.waitForRequest('**/visits/planet.js'),page.goto(url,{waitUntil:'domcontentloaded'})]);
      await page.locator('body[data-graphics-error] #retry-3d').waitFor({timeout:7000});
      await checkSunset(page);
      assert.equal(requests,1,'wait for Retry 3D');
      await page.locator('#retry-3d').click();
      await page.waitForSelector('body.immersive #world-view, #retry-3d:visible');
      assert.equal(requests,2,'one fresh download');
      assert.equal(await page.locator('#mode-label').textContent(),'Live 3D');
    } finally {release();}
    await page.locator('body.immersive .planet-cottage.planet-live').waitFor();
    assert.equal(requests,2,'late tools reuse the repaired drawings');
  });
}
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
test('illustrated cottage: the sky pixel beside the finial stays outside the editor',async t=>{
  const page=await garden(t,390,844,true);
  await page.locator('#art[src]').evaluate(image=>image.decode());
  await page.touchscreen.tap(206,179); // Column 190, row 39 of the drawing.
  assert.equal(await page.getByRole('dialog',{name:'Doodle-Do in the cottage'}).isVisible(),false);
  for(const [x,y] of [[211,179],[206,184]]) {
    await page.touchscreen.tap(x,y);
    await button(page.frameLocator('iframe:visible'),'Add frame').waitFor({timeout:7000});
    await button(page,'Back to garden').tap();
  }
});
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
test('illustrated cottage: swipes from the easel and door pan just like the open pond',async t=>{
  const p=await garden(t,390,844,true,{mobile:true});
  const door=button(p,'Enter the cottage: Doodle-Do editor'), easel=button(p,'Paint at the easel');
  const plate=p.locator('#plate'), start=await center(plate);
  await panFrom(p,door,-10,true);
  assert.deepEqual(await center(plate),start,'below the illustrated turn threshold');
  await panFrom(p,door,-90,false);
  assert.ok((await center(plate)).x<start.x,'leftward drag turns right');
  await panFrom(p,easel,p.viewportSize().width*.74,true);
  assert.deepEqual(await center(plate),start,'one turn back');
  await door.tap();
  await button(p,'Back to garden').waitFor({timeout:5000});
});
test('illustrated cottage: Look left crops the doorway, not the theater or the keyboard shortcut',async t=>{
  const p=await garden(t,390,844,true);
  await p.locator('#art[src]').evaluate(image=>image.decode());
  const door=button(p,'Enter the cottage: Doodle-Do editor'), sign=door.locator('.planet-sign');
  const plate=p.locator('#plate'), theater=p.locator('.planet-theater');
  const start=await center(door), print=await plate.boundingBox(), stage=await center(theater);
  const footprint=await door.boundingBox();
  await button(p,'Look left').tap();
  const shift=(await plate.boundingBox()).x-print.x;
  assert.ok(start.x+shift-footprint.width/2>p.viewportSize().width,'the entire doorway has left the frame');
  assert.equal(await sign.isVisible(),false,'no sign floating on the pond');
  assert.equal(await door.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
  const after=await center(theater);
  assert.ok(Math.hypot(after.x-stage.x,after.y-stage.y)<1,'the theater stays on its bank');
  const pull=p.getByRole('button',{name:/curtains/i});
  await pull.tap();assert.match(await pull.getAttribute('aria-label'),/Close/);
  await button(p,'Paint at the easel').tap();
  await button(p,'Garden').tap();
  await p.keyboard.press('Tab');
  assert.ok(await door.evaluate(el=>el.matches(':focus-visible')));
  await p.keyboard.press('Enter');
  await button(p,'Back to garden').tap({timeout:5000});
  await button(p,'Look right').tap();
  assert.deepEqual(await center(door),start);
  await sign.tap();
  await button(p,'Back to garden').waitFor({timeout:5000});
});
test('illustrated cottage: the partly exposed door and sign travel with the print',async t=>{
  const p=await garden(t,490,844,true);
  const door=button(p,'Enter the cottage: Doodle-Do editor'), sign=door.locator('.planet-sign');
  const start=await center(door), plate=await center(p.locator('#plate'));
  await button(p,'Look left').tap();
  const x=start.x+(await center(p.locator('#plate'))).x-plate.x;
  assert.ok(x<p.viewportSize().width && x+(await door.boundingBox()).width/2>p.viewportSize().width);
  for(const target of [door,sign])assert.ok(Math.abs((await center(target)).x-x)<1,'same pan as the background');
  const edge=await propPoint(door,.15);
  await p.touchscreen.tap(edge.x,edge.y);
  await button(p,'Back to garden').waitFor({timeout:5000});
});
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
test('the workshop keeps the handoff accessible without a frame counter on the door',async t=>{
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
// Project the physical landmarks through the live lens, independently of
// the hit padding on the stones and the inset lettering on the sign.
async function gardenLandmarks(page){
  return page.evaluate(()=>{
    const visit=NVVisits.active,frame=visit.frame;
    let camera,fork;
    visit.frame=(lens,place)=>{camera=lens;fork=place.fork;frame.call(visit,lens,place);};
    try{viewer.projectTools();}finally{visit.frame=frame;}
    const project=point=>{
      const {x,y}=point.project(camera);
      return {x:(x+1)*innerWidth/2,y:(1-y)*innerHeight/2};
    };
    const mark=corners=>project(corners[0].clone().lerp(corners[3],.5));
    const edge=(x,y)=>project(new THREE.Vector3(x,y,.55)
      .applyAxisAngle(new THREE.Vector3(0,1,0),-.465).add(new THREE.Vector3(3,0,0)));
    // The stepped ends extend two more columns than the top rail.
    const left=edge(-2.205,3.93).x,top=Math.min(edge(-2.025,4.11).y,edge(2.025,4.11).y);
    return {left,top,brush:mark(fork.brush),stars:mark(fork.stars)};
  });
}
function clearOfLabel({left,top},label){
  assert.ok(left>label.x+label.width || top>label.y+label.height,
    `wooden edge under the label: ${JSON.stringify({left,top,label})}`);
}
for(const [width,height,steps=3,wheel=0] of [
  [1366,768],[912,684],[844,390],[667,375],[568,320],
  [400,320,2],[400,320,2,55],[320,320,2],[320,900,2],
  [375,211],[320,200],[320,180],[320,240,2],[320,200,2,55],
  [390,844],[360,800],[344,882],[320,844],[320,568],[320,900],
]) {
  test(`the workshop sign clears the navigation and its destination label (${width}×${height}, ${steps} steps + ${wheel}px)`,async t=>{
    const p=await garden(t,width,height);
    for(let n=0;n<steps;n++)await p.keyboard.press('w');
    if(wheel)await p.mouse.wheel(0,wheel);
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await button(p,steps===3?'Previous viewpoint':'Next viewpoint').focus();
    const label=await p.locator('.passage-stop:visible').boundingBox();
    assert.ok(label,'keyboard focus shows the destination');
    clearOfLabel(await gardenLandmarks(p),label);
    const shots=await crops(p,{x:0,y:0,width,height:Math.round(height*.6)});
    const sign=await shots.evaluate(([{data,width,height}])=>{
      // Read the sign’s two preserved accent inks. Only Doodle-Do has
      // nine separate runs of ink (including the hyphen) in one band.
      const ink=new Set(),gold=new Set();
      let start=0;
      for(let y=0;y<height;y++) {
        let blank=true;
        for(let x=0;x<width;x++) {
          const i=4*(y*width+x);
          if(data[i]!==255)continue;
          if(data[i+1]===184 && data[i+2]===81)gold.add(x);
          if(data[i+1]===234 && data[i+2]===178){ink.add(x);blank=false;}
        }
        if(!blank)continue;
        // Ignore stray fireflies outside the two gold stars.
        const west=Math.max(...[...gold].filter(x=>x<width/2));
        const east=Math.min(...[...gold].filter(x=>x>width/2));
        const word=[...ink].filter(x=>x>west && x<east);
        if(word.filter(x=>!ink.has(x-1)).length===9){
          // Clipping a D or o can still leave nine runs. The 33-column
          // word has a three-column gold star in each eight-column margin.
          const left=Math.min(...word),right=Math.max(...word),unit=(right-left+1)/33;
          const star=(edge,side)=>[...gold].filter(x=>{
            const gap=side*(x-edge);
            return gap>0 && gap<=6*unit;
          }).length>=2*unit;
          return {top:start,margin:Math.min(left,width-1-right),unit,stars:star(left,-1)&&star(right,1)};
        }
        ink.clear();gold.clear();start=y+1;
      }
    });
    assert.ok(sign,'all nine characters are visible with the label shown');
    assert.ok(sign.top>label.y+label.height,`lettering starts at ${sign.top}px, label ends at ${label.y+label.height}px`);
    assert.ok(sign.stars && sign.margin>=8*sign.unit-1,`both stars and ends of the plaque fit: ${JSON.stringify(sign)}`);
  });
}
for(const height of [180,184,200,210]){
  test(`arrival keeps the workshop sign clear and both brush and constellation tappable (320×${height})`,async t=>{
    const p=await garden(t,320,height);
    await button(p,'Next viewpoint').focus();
    const label=await p.locator('.passage-stop:visible').boundingBox();
    const arrival=await gardenLandmarks(p),{brush,stars}=arrival;
    clearOfLabel(arrival,label);
    for(const [stone,point] of Object.entries({stars,brush})){
      assert.equal(await p.evaluate(({x,y})=>document.elementFromPoint(x,y)?.dataset.stone,point),stone,
        `${stone} at ${JSON.stringify(point)}`);
    }
    // A quick pair of steps changes the destination label before the
    // animated camera leaves the pond. Check its full width there too.
    await p.keyboard.press('w');
    await p.keyboard.press('w');
    clearOfLabel(arrival,await p.locator('.passage-stop:visible').boundingBox());
    await p.keyboard.press('r');
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await p.touchscreen.tap(brush.x,brush.y);
    await button(p,'Garden').tap();
    await p.touchscreen.tap(stars.x,stars.y);
    await p.locator('#pins [data-to=planet]').waitFor();
  });
}
test('the oak side opens the desk without selecting a hidden miniature',async t=>{
  const p=await garden(t,1366,768);
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  // Seen obliquely at the fork, the left support is next to the papers.
  const wood=await sample(p,{x:236,y:584,width:9,height:9});
  assert.equal(wood.paper,0);
  await p.touchscreen.tap(240,588);
  assert.equal(await button(p,'Frame 1').getAttribute('aria-pressed'),'true');
  await button(p,'Frame 2').tap();
  await button(p,'Garden').tap();
  await p.touchscreen.tap(240,588);
  assert.equal(await button(p,'Frame 2').getAttribute('aria-pressed'),'true');
});
for(const flat of [false,true])test(`easel insert, remove and undo preserve the adjoining drawings and reload (${flat?'illustrated':'3D'})`,async t=>{
  const p=await garden(t,375,667,flat);
  if(!flat)for(const key of 'aaa')await p.keyboard.press(key);
  const desk=button(p,'Paint at the easel');
  await desk.press('Enter');
  const timeline=p.getByRole('group',{name:'Choose a frame'});
  const thumbs=timeline.getByRole('button',{name:/^Frame [0-9]+$/});
  const add=button(p,'Add frame'),remove=button(p,'Remove frame');
  const cel=n=>button(p,`Frame ${n}`);
  const pixel=el=>el.evaluate(c=>c.toDataURL());
  const all=()=>thumbs.locator('canvas').evaluateAll(list=>list.map(c=>c.toDataURL()));
  const sheet=p.getByLabel('Drawing sheet',{exact:true});
  const start=await all();assert.equal(start.length,4);
  assert.equal(await add.count(),1);assert.equal(await remove.count(),1);
  await cel(2).tap();await add.tap();
  assert.equal(await cel(3).getAttribute('aria-pressed'),'true');
  assert.ok(await sheet.evaluate(c=>!c.getContext('2d').getImageData(0,0,16,16).data.some(Boolean)));
  const blank=await pixel(sheet);
  assert.deepEqual(await all(),[...start.slice(0,2),blank,...start.slice(2)]);
  await sheet.press('Space');const mark=await pixel(sheet);assert.notEqual(mark,blank);
  await remove.tap();assert.deepEqual(await all(),start);
  await p.keyboard.press('Control+z');assert.equal(await pixel(sheet),mark);
  await button(p,'Undo').tap();assert.equal(await pixel(sheet),blank);
  await button(p,'Undo').tap();assert.equal(await pixel(sheet),start[1]);assert.deepEqual(await all(),start);
  await cel(4).tap();for(let i=0;i<7;i++)await add.tap();
  await sheet.press('Space');assert.equal(await thumbs.count(),11);
  await button(p,'Garden').tap();await p.reload();
  await desk.waitFor();await desk.press('Enter');
  assert.equal(await thumbs.count(),11);
  assert.equal(await cel(11).getAttribute('aria-pressed'),'true');assert.equal(await pixel(sheet),mark);
  await button(p,'Copy to cottage').tap();
  const app=p.frameLocator('iframe:visible');
  const frames=app.getByRole('group',{name:'Frames',exact:true}).getByRole('button');
  await frames.nth(10).waitFor({timeout:7000});assert.equal(await frames.count(),11);
  assert.equal(await frames.nth(10).getAttribute('aria-pressed'),'true');
  assert.equal(await pixel(frames.nth(10).locator('canvas')),mark);
  await button(p,'Back to garden').tap();
  assert.match(await p.locator('.planet-cottage').getAttribute('aria-description'),/11 of 11/);
});
for(const flat of [false,true])test(`duplicate frame inserts an independent drawing and can be undone (${flat?'illustrated':'3D'})`,async t=>{
  const p=await garden(t,320,568,flat);
  if(!flat)for(const key of 'aaa')await p.keyboard.press(key);
  await button(p,'Paint at the easel').press('Enter');
  const duplicate=button(p,'Duplicate frame');
  const fourInView=()=>p.getByRole('group',{name:'Choose a frame'}).evaluate(strip=>
    [...strip.children].every(button=>{
      const b=button.getBoundingClientRect(),r=strip.getBoundingClientRect();
      return b.left>=r.left && b.right<=r.right;
    }));
  assert.ok(await fourInView(),'all four starting frames must be visible');
  await p.setViewportSize({width:1280,height:720});
  assert.ok(await fourInView(),'desktop arrows must not cover the end frames');
  await p.setViewportSize({width:320,height:568});
  assert.equal(await duplicate.count(),1);
  const frames=()=>p.getByRole('group',{name:'Choose a frame'}).locator('canvas').evaluateAll(list=>list.map(c=>c.toDataURL()));
  const start=await frames();
  await button(p,'Frame 2').tap();await duplicate.tap();
  assert.equal(await button(p,'Frame 3').getAttribute('aria-pressed'),'true');
  const copy=[start[0],start[1],...start.slice(1)];
  assert.deepEqual(await frames(),copy);
  await p.getByLabel('Drawing sheet',{exact:true}).press('Space');
  const painted=await frames();
  assert.notEqual(painted[2],start[1]);
  await button(p,'Frame 2').tap();
  assert.equal(await p.getByLabel('Drawing sheet',{exact:true}).evaluate(c=>c.toDataURL()),start[1]);
  await button(p,'Undo').tap();assert.deepEqual(await frames(),copy);
  await p.keyboard.press('Control+z');assert.deepEqual(await frames(),start);
  assert.equal(await button(p,'Frame 2').getAttribute('aria-pressed'),'true');
  await button(p,'Frame 4').tap();await duplicate.press('Enter');
  await button(p,'Garden').tap();await p.reload();
  await button(p,'Paint at the easel').press('Enter');
  assert.deepEqual(await frames(),[...start,start[3]]);
  await button(p,'Copy to cottage').tap();
  const film=p.frameLocator('iframe:visible').getByRole('group',{name:'Frames',exact:true});
  await film.getByRole('button').nth(4).waitFor({timeout:7000});
  assert.deepEqual(await film.locator('canvas').evaluateAll(list=>list.map(c=>c.toDataURL())),[...start,start[3]]);
});
test('one drawing is a still; inserting a second restarts the timed easel preview',async t=>{
  const p=await garden(t,320,568,true,{clock:true});
  await button(p,'Paint at the easel').press('Enter');
  const remove=button(p,'Remove frame');assert.equal(await remove.count(),1);
  await p.clock.pauseAt(new Date('2026-12-22T21:01:00Z'));
  const preview=()=>p.getByLabel('Animation preview',{exact:true}).evaluate(c=>c.toDataURL());
  await button(p,'Play preview').press('Enter');
  for(let i=0;i<3;i++)await remove.press('Enter');
  assert.ok(await remove.isDisabled());
  const still=await preview();await p.clock.runFor(395);assert.equal(await preview(),still);
  await button(p,'Add frame').press('Enter');const empty=await preview();assert.notEqual(empty,still);
  await p.clock.runFor(145);assert.equal(await preview(),still);
  await p.clock.runFor(125);assert.equal(await preview(),empty);
  await button(p,'Garden').press('Enter');await p.clock.runFor(50);
  assert.match(await p.locator('.planet-cottage').getAttribute('aria-description'),/2 of 2, blank/);
});
test('the oak crossbar follows the selected end of a longer film and picks its actual cels',async t=>{
  const p=await garden(t,1280,800);
  for(const key of 'aaa')await p.keyboard.press(key);
  await button(p,'Paint at the easel').press('Enter');
  const add=button(p,'Add frame');assert.equal(await add.count(),1);
  await button(p,'Frame 4').tap();for(let i=0;i<3;i++)await add.tap();
  await button(p,'Garden').tap();await p.touchscreen.tap(515,570);
  assert.equal(await button(p,'Frame 7').getAttribute('aria-pressed'),'true');
  await button(p,'Garden').tap();await p.touchscreen.tap(393,570);
  assert.equal(await button(p,'Frame 4').getAttribute('aria-pressed'),'true');
});
for(const [from,to] of [[8,2],[2,7],[6,1]]){
  test(`closed theater: ${from} cottage frames to ${to} at the easel starts on the chosen drawing`,async t=>{
    const p=await garden(t,390,844,true,{clock:true});
    await p.clock.pauseAt(new Date('2026-12-22T21:01:00Z'));
    const click=name=>button(p,name).press('Enter');
    const back=async()=>{await click('Back to garden');await p.clock.runFor(70);};
    const paint=()=>click('Paint at the easel'),enter=()=>click('Enter the cottage: Doodle-Do editor');
    const pull=p.getByRole('button',{name:/curtains/i});
    const editor=p.frameLocator('iframe:visible');
    const add=button(editor,'Add frame');
    const cast=()=>p.locator('.planet-cottage canvas').evaluate(c=>c.toDataURL());
    async function setLength(n){
      const list=p.getByRole('group',{name:'Choose a frame'}).getByRole('button',{name:/^Frame /});
      const size=await list.count();
      await click(`Frame ${size}`);
      for(let i=0;i<Math.abs(size-n);i++)await click(size>n?'Remove frame':'Add frame');
      assert.equal(await list.count(),n);
    }
    await paint();await setLength(from-1);await click('Copy to cottage');
    await add.waitFor({timeout:7000});await add.press('Enter');await back();
    await paint();await setLength(to);await click('Frame 1');
    await p.getByLabel('Drawing sheet',{exact:true}).press('Space');
    await click('Garden');await p.clock.runFor(60);
    const chosen=await cast();
    await enter();await click('Resume editor project');await add.waitFor();await back();
    assert.match(await pull.getAttribute('aria-label'),/Open.*play/);
    await enter();await click('Use easel drawing');await add.waitFor();await back();
    assert.match(await p.locator('.planet-cottage').getAttribute('aria-description'),new RegExp(`Cottage frame 1 of ${to}\\b`));
    assert.ok(chosen===await cast());
    await pull.press('Enter');await p.clock.runFor(145);
    assert.equal(chosen===await cast(),to===1);
  });
}
test('the last miniature on the oak crossbar opens frame four',async t=>{
  const p=await garden(t,1280,800);
  for(const key of 'aaa')await p.keyboard.press(key);
  await p.touchscreen.tap(515,570);
  assert.equal(await button(p,'Frame 4').getAttribute('aria-pressed'),'true');
  await button(p,'Garden').tap();
  await p.touchscreen.tap(393,570);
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
