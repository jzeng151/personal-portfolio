// Serve two site roots. Set NIGHT_VISITS_BEFORE and NIGHT_VISITS_URL to their
// /explore/ URLs and run node tests/night-visits/bench/entry.cjs. Optional:
// ENTRY_MBPS=10 for a capped connection, ENTRY_PHONE=1 for a touch viewport.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const urls=[process.env.NIGHT_VISITS_BEFORE,process.env.NIGHT_VISITS_URL];
const rounds=Number(process.env.ENTRY_ROUNDS||4),mbps=Number(process.env.ENTRY_MBPS||0);
const phone=!!process.env.ENTRY_PHONE;
assert.ok(urls.every(Boolean) && urls[0]!==urls[1],'provide two different /explore/ URLs');
assert.ok(Number.isInteger(rounds) && rounds>0 && rounds%2===0,'use complete AB/BA pairs');

// Wellspring leaves the chart document. Carry only the start timestamp in
// this disposable tab, and measure frame gaps separately within each page.
function observe() {
  const square=location.pathname.endsWith('/betwixt.html');
  function start() {
    const now=()=>performance.timeOrigin+performance.now();
    if (!square) sessionStorage.benchStart=now();
    const origin=Number(sessionStorage.benchStart);
    const result=window.nvEntryTiming={gap:0,task:0};
    let last=now();
    new PerformanceObserver(list=>{
      for (const e of list.getEntries()) if (performance.timeOrigin+e.startTime>=origin)
        result.task=Math.max(result.task,e.duration);
    }).observe({type:'longtask',buffered:true});
    function frame() {
      const time=now();result.gap=Math.max(result.gap,time-last);last=time;
      const view=document.querySelector(square?'body[data-renderer=webgl] #depth':'body.immersive #world-view');
      const next=document.querySelector('.passage [aria-label="Next viewpoint"]');
      if (view && next && !next.closest('[inert]') && !document.querySelector('.nv-landing')) {
        if (result.ms) {result.done=true;return;}
        result.ms=time-origin;
        const gl=view.getContext('webgl2')||view.getContext('webgl');
        result.quality=document.body.dataset.quality;
        result.buffer=[gl.drawingBufferWidth,gl.drawingBufferHeight,gl.getContextAttributes().antialias];
        const debug=gl.getExtension('WEBGL_debug_renderer_info');
        result.adapter=debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL);
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  if (square) start();
  else document.addEventListener('click',e=>{if(e.target.closest('#pins [data-to]')) start();},true);
}
async function trip(url,id) {
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL});
  try {
    const p=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1280,height:720},
      hasTouch:phone,deviceScaleFactor:1,reducedMotion:'no-preference'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('requestfailed',r=>errors.push(r.failure().errorText+' '+new URL(r.url()).pathname));
    p.on('response',r=>{if(r.status()>=400) errors.push(r.status()+' '+new URL(r.url()).pathname);});
    if (mbps) {
      const cdp=await p.context().newCDPSession(p);
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:80,
        downloadThroughput:mbps*125000,uploadThroughput:250000});
    }
    await p.addInitScript(observe);
    const chart=new URL(url);chart.searchParams.set('view','chart');
    await p.goto(chart.href,{waitUntil:'commit'});
    const pin=p.locator(`body.immersive #pins [data-to=${id}]`);
    await pin.waitFor();
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    if (phone) await pin.tap(); else await pin.click();
    await p.waitForFunction(()=>window.nvEntryTiming?.done);
    const row=await p.evaluate(()=>window.nvEntryTiming);
    assert.ok(row.ms>0 && row.quality!=='illustrated');
    const next=p.getByRole('button',{name:'Next viewpoint',exact:true});
    const target=await next.getAttribute('title');
    await next.click();
    await p.waitForFunction(name=>document.querySelector('.bearing span')?.textContent===name,target);
    assert.deepEqual(errors,[]);
    return row;
  } finally {await browser.close();}
}
function median(values) {
  const sorted=values.slice().sort((a,b)=>a-b),mid=sorted.length/2;
  return (sorted[mid-1]+sorted[mid])/2;
}
(async()=>{
  const worlds=['soilsense','popengine','betwixt','renshuu','planet'],pairs=[];
  for (let round=0;round<rounds;round++) for (const id of worlds) {
    const pair=[];
    for (const index of round%2?[1,0]:[0,1]) {
      const row=await trip(urls[index],id);
      console.log(JSON.stringify({id,round,index,mbps,phone,...row}));
      pair[index]=row;
    }
    for (const key of ['quality','adapter','buffer']) assert.deepEqual(pair[0][key],pair[1][key],`${id}: unmatched ${key}`);
    pairs.push({id,pair});
  }
  for (const id of [...worlds,'all']) {
    const rows=pairs.filter(r=>id==='all'||r.id===id).map(r=>r.pair);
    const [before,after]=[0,1].map(i=>median(rows.map(r=>r[i].ms)));
    const hits=rows.filter(([a,b])=>b.ms<=a.ms/2).length;
    console.log(`${id}: ${before.toFixed(1)} → ${after.toFixed(1)} ms, ${(100*(1-after/before)).toFixed(1)}% less time; halved in ${hits}/${rows.length} pairs`);
  }
})();
