// Same garden, movement, sprite document, pixel grid and clock. Only drawing differs.
// GPU timers and draw counting run separately: do not instrument the timed GL calls.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8908/explore/';
const rounds=Number(process.env.GARDEN_ROUNDS||3),samples=Number(process.env.GARDEN_SAMPLES||90);
const modes=['three','batched','direct'];
async function visit(browser,mode){
  const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,320));});
  await page.addInitScript(()=>{
    Object.defineProperty(window,'NightStudio',{configurable:true,set(ns){
      Object.defineProperty(window,'NightStudio',{value:ns,writable:true});
      Object.defineProperty(ns,'lagoon',{configurable:true,set(build){
        Object.defineProperty(ns,'lagoon',{value(...args){
          const place=build(...args),draw=place.draw;
          place.draw=(r,scene,c)=>{
            window.garden={r,scene,c,place,draw};return draw(r,scene,c);
          };
          return place;
        }});
      }});
    }});
  });
  await page.goto(base+`?view=doodle-do&studio=1&quality=high&garden=${mode}`);
  await page.waitForSelector('body[data-studio-scene=lagoon] #world-view');
  assert.equal(await page.locator('#world-view').getAttribute('data-garden'),mode);
  const result=await page.evaluate(async n=>{
    const {r,scene,c,place,draw}=window.garden,gl=r.getContext();
    const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2'),debug=gl.getExtension('WEBGL_debug_renderer_info');
    const details={adapter:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'unknown',width:gl.drawingBufferWidth,
      height:gl.drawingBufferHeight,timer:!!timer,quality:document.body.dataset.quality,aa:gl.getContextAttributes().antialias};
    const tick=()=>new Promise(requestAnimationFrame),state={...Nightfall.state(),motion:true};
    const target=new THREE.Vector3(),next=new THREE.Vector3();
    const rows={};
    function frame(name,i){
      const distance=name==='walk'?1.5+1.5*Math.sin(i*Math.PI*2/n):0;
      const stop=Math.floor(distance),a=place.stops[stop],b=place.stops[Math.min(3,stop+1)],k=distance-stop;
      c.position.fromArray(a.eye).lerp(next.fromArray(b.eye),k);
      c.lookAt(target.fromArray(a.aim).lerp(next.fromArray(b.aim),k));
      c.fov=a.fov+(b.fov-a.fov)*k;c.updateProjectionMatrix();c.updateMatrixWorld();
      // Cross a garden tick on every fresh frame, and none on a repeated exposure.
      const time=name==='held'?0:(i+100)/16;
      place.update(time,state);draw(r,scene,c);
    }
    for(const name of ['walk','fresh','held']){
      for(let i=-36;i<0;i++){await tick();frame(name,i);}
      const values=[];
      if(timer)gl.getParameter(timer.GPU_DISJOINT_EXT);
      for(let i=0;i<n;i++){
        await tick();const q=timer?gl.createQuery():null;
        if(q)gl.beginQuery(timer.TIME_ELAPSED_EXT,q);
        const start=performance.now();frame(name,i);const cpu=performance.now()-start;
        if(q)gl.endQuery(timer.TIME_ELAPSED_EXT);
        values.push({cpu,q});
      }
      if(timer){
        gl.flush();let spins=0;
        while(!gl.getQueryParameter(values.at(-1).q,gl.QUERY_RESULT_AVAILABLE)&&++spins<90)await tick();
        if(spins>=90||gl.getParameter(timer.GPU_DISJOINT_EXT))throw Error('GPU clock unavailable or disjoint');
        for(const v of values){v.gpu=gl.getQueryParameter(v.q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(v.q);delete v.q;}
      }
      rows[name]=values;
    }
    let calls=0;
    for(const key of ['drawElements','drawArrays','drawArraysInstanced','drawElementsInstanced']){
      const draw=gl[key];gl[key]=function(...args){calls++;return draw.apply(this,args);};
    }
    for(const name of Object.keys(rows)){
      frame(name,-1);
      for(let i=0;i<n;i++){calls=0;frame(name,i);rows[name][i].calls=calls;}
    }
    if(gl.getError())throw Error('WebGL error');
    return {rows,details};
  },samples);
  await page.close();assert.deepEqual(errors,[]);return result;
}
function stats(rows){
  return Object.fromEntries(['calls','cpu','gpu'].filter(k=>rows[0][k]!=null).map(k=>{
    const a=rows.map(r=>r[k]).sort((x,y)=>x-y),q=p=>+a[Math.ceil(p*a.length)-1].toFixed(4);
    return [k,{median:q(.5),p95:q(.95),mean:+(a.reduce((l,r)=>l+r)/a.length).toFixed(4)}];
  }));
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-gpu']});
  const runs=[],all={},summary={};let details;
  try{
    for(let round=0;round<rounds;round++)for(let i=0;i<modes.length;i++){
      const mode=modes[(round+i)%modes.length],result=await visit(browser,mode);
      if(!details)details=result.details;else assert.deepEqual(result.details,details);
      const run={round,mode};
      for(const [name,rows] of Object.entries(result.rows)){
        (all[name]??={})[mode]??=[];all[name][mode].push(...rows);run[name]=stats(rows);
      }
      runs.push(run);
    }
    for(const [name,group] of Object.entries(all))summary[name]=Object.fromEntries(modes.map(mode=>[mode,stats(group[mode])]));
    console.log(JSON.stringify({browser:browser.version(),details,rounds,samples,summary,runs},null,2));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});