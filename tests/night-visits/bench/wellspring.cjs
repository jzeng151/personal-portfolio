// Standalone render-path measurement. Run against the served working copy like spatial.cjs.
// No FPS claims: these are hardware timer queries around the world, not full page latency.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8908/explore/';
const rounds=Number(process.env.PRESS_ROUNDS || 3);
const samples=Number(process.env.PRESS_SAMPLES || 60);
const viewport={width:1280,height:800};
const modes=['original','uncached','studio'];
async function visit(browser,mode){
  const p=await browser.newPage({viewport,reducedMotion:'reduce',deviceScaleFactor:1});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240));});
  // Hold the real builder result, not a reproduction of the model or its rendering loop.
  await p.addInitScript(()=>{
    Object.defineProperty(window,'buildWellspring',{configurable:true,set(build){
      Object.defineProperty(window,'buildWellspring',{value(T,renderer){
        const world=build(T,renderer);
        window.measure={world,renderer};return world;
      }});
    }});
  });
  const variant=mode==='original'?'':mode==='studio'?'&studio=1':'&studio=1&cache=off';
  await p.goto(base+'betwixt.html?quality=high'+variant+'#market');
  await p.locator('body[data-renderer=webgl][data-view=market] #depth').waitFor({timeout:12000});
  if(mode!=='original')assert.equal(await p.locator('body').getAttribute('data-studio-scene'),'wellspring');
  const results=await p.evaluate(async n=>{
    const {world,renderer}=window.measure,gl=renderer.getContext(),info=renderer.info;
    const x=gl.getExtension('EXT_disjoint_timer_query_webgl2'),debug=gl.getExtension('WEBGL_debug_renderer_info');
    const details={adapter:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'unknown',width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,
      aa:gl.getContextAttributes().antialias,timer:!!x,quality:document.body.dataset.quality};
    const c=world.camera,stops=world.route(innerWidth/innerHeight).stops;
    const tick=()=>new Promise(requestAnimationFrame);
    function pose(i,yaw=0){
      const spot=stops[i];c.position.fromArray(spot.eye);c.lookAt(...spot.aim);c.rotation.reorder('YXZ');c.rotation.y+=yaw;
      c.fov=spot.fov;c.updateProjectionMatrix();c.updateMatrixWorld();
    }
    const rows={};info.autoReset=false;
    for(const name of ['square','toymaker','turn','pausedWipe','liveWipe']){
      let time=0;const values=[];
      pose(name==='toymaker'?1:0);
      function frame(i){
        if(name==='turn')pose(0,.34*Math.sin(i*.10472));
        const edge=name.endsWith('Wipe')?.5+.43*Math.sin(i*.10472):.5;
        if(name!=='pausedWipe')time+=1/30;
        world.render(time,edge);
      }
      for(let k=-18;k<0;k++){await tick();frame(k);}
      if(x)gl.getParameter(x.GPU_DISJOINT_EXT);
      for(let i=0;i<n;i++){
        await tick();info.reset();
        const q=x?gl.createQuery():null;
        if(q)gl.beginQuery(x.TIME_ELAPSED_EXT,q);
        const t=performance.now();frame(i);const cpu=performance.now()-t;
        if(q)gl.endQuery(x.TIME_ELAPSED_EXT);
        values.push({cpu,q,calls:info.render.calls,triangles:info.render.triangles});
      }
      if(x){
        gl.flush();let k=0;
        while(!gl.getQueryParameter(values.at(-1).q,gl.QUERY_RESULT_AVAILABLE)&&++k<90)await tick();
        if(k>=90||gl.getParameter(x.GPU_DISJOINT_EXT))throw Error('GPU timing unavailable or disjoint');
        for(const row of values){row.gpu=gl.getQueryParameter(row.q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(row.q);delete row.q;}
      }
      if(gl.getError())throw Error('WebGL error during '+name);
      rows[name]=values;
    }
    info.autoReset=true;return {rows,details};
  },samples);
  await p.close();assert.deepEqual(errors,[]);return results;
}
function stats(list){
  const a=list.slice().sort((l,r)=>l-r);
  const q=p=>+a[Math.ceil(a.length*p)-1].toFixed(4);
  return {median:q(.5),p95:q(.95)};
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-gpu']});
  try{
    const all={},runs=[];let details;
    for(let r=0;r<rounds;r++)for(let i=0;i<modes.length;i++){
      const mode=modes[(r+i)%modes.length];
      const result=await visit(browser,mode);
      if(!details)details=result.details;else assert.deepEqual(result.details,details);
      const run={round:r,mode,medians:{}};
      for(const [name,rows] of Object.entries(result.rows)){
        (all[name]??={})[mode]??=[];all[name][mode].push(...rows);
        run.medians[name]=stats(rows.map(v=>v.gpu??v.cpu)).median;
      }
      runs.push(run);
    }
    const summary={};
    for(const [name,group] of Object.entries(all)){
      summary[name]={};
      for(const [mode,rows] of Object.entries(group)){
        summary[name][mode]=Object.fromEntries(['calls','triangles','cpu','gpu'].filter(k=>rows[0][k]!==undefined).map(k=>[k,stats(rows.map(row=>row[k]))]));
      }
    }
    console.log(JSON.stringify({browser:browser.version(),details,rounds,samples,summary,runs},null,2));
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
