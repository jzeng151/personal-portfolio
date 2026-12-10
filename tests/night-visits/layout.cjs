// Serve the repo, then: NIGHT_VISITS_URL=http://127.0.0.1:8892/explore/ node tests/night-visits/layout.cjs
// Requires Playwright + Chromium. Options: BROWSER_CHANNEL, SCREENSHOTS=<dir>, LAYOUT_MOTION=no-preference.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const base = process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8892/explore/';
const shots = process.env.SCREENSHOTS;
if (shots) fs.mkdirSync(shots,{recursive:true});
const parts = process.argv.slice(2);
const run = id => !parts.length || parts.includes(id);
// Route focus and ResizeObserver callbacks can schedule another render on the next frame.
async function settled(p) { await p.evaluate(async()=>{await document.fonts.ready; for(let i=0;i<4;i++) await new Promise(requestAnimationFrame);}); }
async function shot(p,name) { await settled(p); if(shots) {await p.waitForTimeout(350);await p.screenshot({path:path.join(shots,name+'.png')});} }
async function ready(p,mode) {
  await p.waitForFunction(live => document.body.classList.contains('immersive') === live && /live 3d|illustrated/i.test(document.querySelector('#mode-label').textContent), mode==='live');
}
async function attic(p,mode,width) {
  await p.goto(base+'?view=attic'); await ready(p,mode);
  const ids = ['explore','personal','resume','contact'];
  const outcomes = {explore:'[data-to="planet"]',personal:'.sheet a[href^="mailto:"]',resume:'.sheet a[download]',contact:'#copy-email'};
  await shot(p,`${mode}-${width}-attic`);
  for (const id of ids) for (const spot of ['center','left','right','top','bottom']) {
    await settled(p);
    const point = await p.locator(`[data-to="${id}"]`).evaluate((node,spot)=>{
      const r=node.getBoundingClientRect();
      const x=spot==='left'?r.left+1:spot==='right'?r.right-1:r.left+r.width/2;
      const y=spot==='top'?r.top+1:spot==='bottom'?r.bottom-1:r.top+r.height/2;
      return {x,y,hit:document.elementFromPoint(x,y)?.closest('.pin')?.dataset.to,w:r.width,h:r.height};
    },spot);
    const msg=`${mode} ${width} ${id} ${spot} ${JSON.stringify(point)}`;
    assert.equal(point.hit,id,msg); assert.ok(point.w>=43.99 && point.h>=43.99,msg);
    await p.touchscreen.tap(point.x,point.y);
    try {await p.locator(outcomes[id]).first().waitFor({timeout:3000});}
    catch(error) {throw new Error(`${msg}; opened ${await p.locator('#main').getAttribute('data-inspection')}: ${await p.locator('#panel').innerText()}; url ${p.url()}`);}
    if(id==='explore') await p.locator('#leave-telescope').tap(); else await p.locator('#dismiss-sheet').tap();
    await p.waitForFunction(()=>document.body.classList.contains('attic-home') && !document.querySelector('main').classList.contains('inspecting'));
  }
}
async function garden(p,mode,width) {
  await p.goto(base); await ready(p,mode);
  // Observe real render-camera transforms (without substituting objects, cameras or renderer).
  if(mode==='live') await p.evaluate(()=>{
    const original=THREE.Scene.prototype.onBeforeRender;
    THREE.Scene.prototype.onBeforeRender=function(renderer,scene,camera,...rest){
      original.call(this,renderer,scene,camera,...rest);
      const moth=this.getObjectByName('Luna moth'); if(!moth) return;
      const bounds=[Infinity,Infinity,-Infinity,-Infinity];
      moth.traverse(mesh=>{
        if(!mesh.isInstancedMesh) return;
        const matrix=new THREE.Matrix4();
        for(let i=0;i<mesh.count;i++){
          mesh.getMatrixAt(i,matrix); matrix.premultiply(mesh.matrixWorld);
          for(const x of [-.5,.5]) for(const y of [-.5,.5]) for(const z of [-.5,.5]) {
            const v=new THREE.Vector3(x,y,z).applyMatrix4(matrix).project(camera);
            const sx=(1+v.x)/2,sy=(1-v.y)/2;
            bounds[0]=Math.min(bounds[0],sx);bounds[1]=Math.min(bounds[1],sy);bounds[2]=Math.max(bounds[2],sx);bounds[3]=Math.max(bounds[3],sy);
          }
        }
      }); window.mothBounds=bounds;
    };
  });
  await p.locator('[data-to="planet"]').tap(); await p.locator('[data-to="remix"]').waitFor();
  if(mode==='illustrated') await p.locator('#art').evaluate(img=>img.decode());
  const geometry = () => p.evaluate(()=>{
    const rect=s=>{const r=document.querySelector(s)?.getBoundingClientRect(); return r && [r.left,r.top,r.right,r.bottom];};
    const canvas=document.getElementById('world-view')?.getBoundingClientRect();
    const moth=canvas ? window.mothBounds.map((v,i)=>i%2 ? canvas.top+v*canvas.height : canvas.left+v*canvas.width) : rect('.moth');
    return {main:rect('#main'),right:rect('[data-turn="1"]'),moth,label:rect('[data-to="remix"] span'),sheet:rect('.sheet'),play:rect('#play')};
  });
  await shot(p,`${mode}-${width}-garden`);
  for(const node of await p.locator('#turn button,#pins .pin').all()) {
    const hit=await node.evaluate(e=>{const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      return {name:e.innerText,w:r.width,h:r.height,points:[[x,y],[r.left+1,y],[r.right-1,y],[x,r.top+1],[x,r.bottom-1]].map(([a,b])=>e.contains(document.elementFromPoint(a,b)))};});
    assert.ok(hit.points.every(Boolean),JSON.stringify(hit));
  }
  const arrival=await geometry(),msg=JSON.stringify(arrival);
  assert.ok(arrival.right[2]<=width && arrival.main[2]<=width,msg);
  assert.ok(arrival.moth[0]>=0 && arrival.moth[2]<=width && arrival.moth[1]>arrival.main[1],msg);
  assert.ok(arrival.label[1]>=arrival.moth[3]-2 && arrival.label[0]<arrival.moth[2] && arrival.label[2]>arrival.moth[0],msg);
  await p.locator('[data-to="remix"]').tap(); await p.locator('#play').waitFor();
  await shot(p,`${mode}-${width}-remix`);
  const detail=await geometry(),note=JSON.stringify(detail);

  assert.ok(detail.sheet[0]>=0 && detail.sheet[2]<=width && detail.play[3]<=detail.sheet[3],note);
  assert.ok(detail.moth[0]>=0 && detail.moth[2]<=width && detail.moth[3]<=detail.main[3] && detail.sheet[3]+4<=detail.moth[1],note);
  await p.locator('#play').tap(); await p.locator('#tempo').focus(); await p.keyboard.press('ArrowRight');
  assert.notEqual(await p.locator('#readout').textContent(),'1×');
  await p.locator('#dismiss-sheet').tap(); await settled(p);
  // Do not load a remote application to measure its local modal wrapper.
  await p.route('https://doodledo.xyz/**',route=>route.abort());
  await p.locator('[data-to="editor"]').tap();await p.locator('dialog[open]').waitFor();
  for(const node of await p.locator('dialog[open],dialog[open] button,dialog[open] a').all()) {
    const r=await node.boundingBox();assert.ok(r && r.x>=0 && r.x+r.width<=width,`Workshop ${JSON.stringify(r)}`);
  }
  await shot(p,`${mode}-${width}-workshop`);
}
async function chart(p,mode,width){
  await p.goto(base);await ready(p,mode);await shot(p,`${mode}-${width}-chart`);
  const nodes=await p.locator('#pins .pin').all();assert.equal(nodes.length,5);
  for(const node of nodes) {
    const sample=await node.evaluate(pin=>{
      const control=pin.getBoundingClientRect(),label=pin.querySelector('span').getBoundingClientRect();
      const hit=(x,y)=>document.elementFromPoint(x,y)?.closest('.pin')?.dataset.to;
      return {id:pin.dataset.to,left:label.left,right:label.right,
        hits:[hit(control.left+control.width/2,control.top+control.height/2),hit(label.left+label.width/2,label.top+label.height/2)],
        kind:pin.querySelector('small')?.textContent};
    });
    assert.ok(sample.left>=0 && sample.right<=width,JSON.stringify(sample));
    assert.deepEqual(sample.hits,[sample.id,sample.id],JSON.stringify(sample));
    if(sample.id!=='skills') assert.ok(sample.kind,JSON.stringify(sample));
  }
}
async function viewport(p,mode){
  for(const route of ['', '?view=attic','?view=doodle-do','?view=skills']) {
    await p.goto(base+route);await ready(p,mode);
    assert.equal(await p.locator('#shell header,#shell footer').count(),0);
    const r=await p.locator('#main').boundingBox(),size=p.viewportSize();
    assert.deepEqual(r,{x:0,y:0,width:size.width,height:size.height});
    const motion=p.getByRole('button',{name:'Ambient motion'}),was=await motion.getAttribute('aria-pressed');
    await motion.tap();assert.notEqual(await motion.getAttribute('aria-pressed'),was);
  }
}
(async()=>{
  let failed=0;
  for(const mode of ['live','illustrated']) {
    const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[mode==='live'?'--enable-unsafe-swiftshader':'--disable-webgl']});
    try {for(const [width,height] of [[320,568],[390,844]]) {
      for(const [name,test] of Object.entries({attic,garden,viewport,chart})) if(run(name)) {
        const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:process.env.LAYOUT_MOTION||'reduce'});
        try{await test(p,mode,width);console.log('PASS',mode,width,name);}catch(e){failed++;console.error('FAIL',mode,width,name,e.message);}finally{await p.context().close();}
      }
    }}finally{await b.close();}
  }
  process.exitCode=failed?1:0;
})().catch(e=>{console.error(e);process.exitCode=1;});
