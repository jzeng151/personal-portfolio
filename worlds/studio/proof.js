// A proof changes the rendering only. Keep the document, viewpoint, story and edits.
(() => {
  'use strict';
  const studio=window.NightStudio;
  const params=new URL(location.href).searchParams;
  const embedded=params.get('review')==='1' && window.parent!==window;
  const origin=location.protocol==='file:'?'*':location.origin;
  const survey=()=>document.body.dataset.screen==='survey';
  const motion=document.getElementById('motion');
  const inStory=!!document.getElementById('pull');
  function report() {
    const url=new URL(location.href);
    document.body.dataset.edition=studio.original?'original':'studio';
    const ready=inStory ? document.body.dataset.view!=='loading' : document.body.dataset.screen;
    const paused=inStory ? document.body.classList.contains('paused') : motion.getAttribute('aria-pressed')==='false';
    // Capture a last-moment pause even if the parent replaces us before the
    // message queue drains. Separate file: origins still use postMessage.
    if(embedded && ready && window.frameElement)window.frameElement.dataset.paused=paused;
    if (embedded) window.parent.postMessage({type:'night:proof',edition:document.body.dataset.edition,
      view:inStory?'betwixt':url.searchParams.get('view')||'attic',paused:ready?paused:undefined,
      shared:survey(),fallback:!!document.body.dataset.graphicsError},origin);
  }
  function choose(original) {
    if(survey() || document.body.dataset.graphicsError)return;
    if (studio.original!==original) {
      studio.original=original;
      window.dispatchEvent(new Event('night:edition'));
    }
    report();
  }
  addEventListener('keydown',e=>{
    if(e.code!=='KeyB'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||
        e.target.closest?.('input,select,textarea,[contenteditable],[role=application]'))return;
    choose(!studio.original);
  });
  if (embedded) addEventListener('message',event=>{
    const expected=location.protocol==='file:'?'null':location.origin;
    if(event.source!==window.parent || event.origin!==expected || event.data?.type!=='night:edition')return;
    if(typeof event.data.original==='boolean')choose(event.data.original);
  });
  new MutationObserver(report).observe(document.body,{attributes:true,
    attributeFilter:['data-studio-scene','data-view','data-screen','data-quality','data-graphics-error']});
  if(embedded)new MutationObserver(report).observe(motion,{attributes:true,attributeFilter:['aria-label','aria-pressed']});
  addEventListener('pageshow',report);
  report();
})();
