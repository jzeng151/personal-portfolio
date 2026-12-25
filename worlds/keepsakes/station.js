// The station is a separate place, with one local case at a time. No network dispatch.
window.NVStation=(()=>{
  'use strict';
  const key='nv.room.1';
  const esc=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const names={radio:'Radio',deck:'Cassette deck',terminal:'Terminal',desk:'Duty desk',map:'Island map',
    files:'Plans & files',maintenance:'Logbooks',slides:'Projector',table:'Light table',folder:'Folder',
    case:'Case file',camera:'Instant camera',tapes:'Blank tapes',past:'Past visits'};
  const initial=()=>({radio:NVRelay.fresh(),tool:'room',items:[],messages:[],pages:{},pins:[],active:'',bench:undefined});
  // Memory is only a fallback for a blocked or full store. A previous visit
  // in this tab must not supersede a more recent one in a different tab.
  let unsaved;
  function read(){
    try {return localStorage.getItem(key);} catch {return undefined;}
  }
  function recordFor(id){
    if(typeof id==='string' && Object.hasOwn(NVRecords.docs,id))return NVRecords.docs[id];
  }
  const isObject=value=>value!==null && typeof value==='object' && !Array.isArray(value);
  const isVisit=state=>isObject(state?.radio) && Array.isArray(state.items);
  const canReopen=entry=>isVisit(entry?.state);
  function normalizeVisit(state){
    if(typeof state.tool!=='string' || !Object.hasOwn(names,state.tool))state.tool='room';
    if(!isObject(state.pages))state.pages={};
    for(const section of ['desk','slides']){
      if(recordFor(state.pages[section])?.section!==section)delete state.pages[section];
    }
    state.pins=Array.isArray(state.pins)?state.pins.filter(pin=>typeof pin==='string' && /^[A-F][1-5]$/.test(pin)):[];
    if(!Array.isArray(state.messages))state.messages=[];
    if(!isObject(state.bench))delete state.bench;
    else if(!isObject(state.bench.table))delete state.bench.table;
    else {
      const table=state.bench.table;
      table.papers=Array.isArray(table.papers)?table.papers.filter(p=>isObject(p?.item)):[];
    }
    return state;
  }
  function load(raw){
    if(unsaved && unsaved.base===raw)return unsaved.data;
    try {
      const stored=JSON.parse(raw);
      if(isVisit(stored?.now)){
        if(!Array.isArray(stored.past))stored.past=[];
        normalizeVisit(stored.now);
        return stored;
      }
    }catch { /* A blocked store must not keep a visitor out of the room. */ }
    return {now:initial(),past:[]};
  }
  function open(root,upstairs){
    let snapshot=read(),data=load(snapshot),paused=false;
    let state=data.now,from='room';
    const events=new AbortController();
    const listen=(node,event,fn)=>node.addEventListener(event,fn,{signal:events.signal});
    const find=selector=>root.querySelector(selector);
    function outdated(){
      if(paused)return true;
      const current=read();
      if(current===undefined || current===snapshot)return false;
      paused=true;
      audio.stop();
      // Finish any active control handler before putting the desk out of reach.
      queueMicrotask(()=>{
        if(events.signal.aborted || !root.isConnected)return;
        const prompt=document.createElement('dialog');
        prompt.className='nv-conflict';
        prompt.setAttribute('aria-label','Station paused');
        prompt.innerHTML='<p>This visit changed in another tab. Load the latest save to continue here.</p><button>Continue here</button> <button data-nv="up">Upstairs</button>';
        prompt.oncancel=e=>{e.preventDefault();upstairs();};
        prompt.querySelector('button').onclick=()=>{
          prompt.close();snapshot=read();data=load(snapshot);state=data.now;
          data.revision=(data.revision||0)+1;
          paused=false;last=performance.now();render();save();
        };
        root.append(prompt);prompt.showModal();
      });
      return true;
    }
    function save(){
      if(outdated())return;
      try {
        const next=JSON.stringify(data);
        if(next!==snapshot)localStorage.setItem(key,next);
        snapshot=next;unsaved=undefined;
        find('.nv-warning')?.setAttribute('hidden','');
      }catch {
        unsaved={base:snapshot,data};
        find('.nv-warning')?.removeAttribute('hidden');
      }
    }
    function keep(item){
      if(!state.items.some(old=>old.id===item.id))state.items.push(item);
      state.active=item.id;
      save();
    }
    const ctx={get state(){return state;},save,go,keep,esc,find,openSource(id){
      const record=recordFor(id);
      if(!record)return;
      if(record.section==='maintenance'){state.volume='road';state.pocket=id==='carbon';}
      state.pages[record.section]=id;
      go(record.section);
    }};
    const audio=NVConsole.create(ctx);
    function go(tool){
      if(!Object.hasOwn(names,tool))tool='room';
      from=state.tool;state.tool=tool;
      render();save();
    }
    function prop(tool,art){
      return `<button type="button" class="nv-prop nv-${tool}" aria-label="${names[tool]}" data-nv="${tool}">${art}<b>${names[tool]}</b></button>`;
    }
    function scene(){
      const duty=NVRecords.docs[state.pages.desk]?.title;
      const frame=NVRecords.docs[state.pages.slides]?.title.split(' ').at(-1);
      const pins=state.pins.map(pin=>{
        const x=('ABCDEF'.indexOf(pin[0])+.5)*100/6,y=(Number(pin[1])-.5)*20;
        return `<span class="nv-route-pin" style="left:${x}%;top:${y}%"></span>`;
      }).join('');
      return `<div class="nv-room">
        <div class="nv-joinery" aria-hidden="true"></div>
        <div class="nv-port" aria-hidden="true"><i></i></div>
        <div class="nv-wood" aria-hidden="true"></div>
        <div class="nv-fixture" aria-hidden="true"></div>
        <div class="nv-stencil">瀬戸内 <i>•</i> Coastal relay &nbsp; Nº 04</div>
        <button class="nv-up" data-nv="up" aria-label="Upstairs">↖ &nbsp; Upstairs</button>
        ${prop('files','<i></i><i></i><i></i>')}
        ${prop('maintenance','<i></i><i></i><i></i><i></i><i></i>')}
        ${prop('map',`<i></i><i></i>${pins}`)}
        ${prop('terminal','<i>RELAY 04<br>&gt; '+(state.messages.length?'INBOX':'STANDBY')+' ▮</i><em></em>')}
        ${prop('radio','<i></i><strong data-freq></strong><em></em><em></em><em></em>')}
        ${prop('deck',`<i></i>${state.radio.loaded?'<em></em><em></em>':''}<span data-transport></span>`)}
        ${prop('slides',`<i></i><em></em>${frame?`<span>${esc(frame)}</span>`:''}`)}
        ${prop('tapes',state.radio.loaded?'':'<i></i>')}
        ${prop('desk',`<i></i>${duty?`<span>${esc(duty)}</span>`:''}`)}
        ${prop('table','<span class="nv-photo" aria-hidden="true"></span>')}
        ${prop('folder',`<i></i>${state.items.length?`<em></em><span>${state.items.length}</span>`:''}`)}
        ${prop('camera','<i></i>')}
        ${state.radio.phase==='done'||data.past.some(canReopen)?'<button class="nv-visit" data-nv="past">Past visits</button>':''}
      </div>`;
    }
    function cabinet(host){
      host.innerHTML=`<div class="nv-ledger"><h2>Station visits</h2>
        <p>The frequency stays quiet after the last call. Your papers and tapes stay here.</p>
        ${state.radio.phase==='done'?'<button data-new>Archive & start a fresh visit</button>':''}
        ${data.past.map((a,i)=>canReopen(a)?`<button data-old="${i}">Open ${typeof a.label==='string'?esc(a.label):'Past visit'} · ${a.state.items.length} filed items</button>`:'').join('')}
      </div>`;
      function swap(index){
        audio.stop();
        const next=index===undefined?initial():normalizeVisit(data.past.splice(index,1)[0].state);
        state.tool='room';
        data.past.push({label:state.radio.phase==='done'?'Completed visit':'In progress',state});
        state=data.now=next;
        go('room');
      }
      host.querySelector('[data-new]')?.addEventListener('click',()=>swap());
      host.querySelectorAll('[data-old]').forEach(b=>b.onclick=()=>swap(Number(b.dataset.old)));
    }
    function render(){
      const tool=state.tool;
      const room=tool==='room';
      root.dataset.tool=tool;
      root.innerHTML=`<h1 class="scene-description" tabindex="-1">${room?'Coastal station':names[tool]}</h1>
        <div class="nv-workspace">${room?scene():`<div class="nv-closeup">
          <div class="nv-edge"><button data-nv="room">← Desk</button><h2>${names[tool]}</h2>
          ${tool!=='folder'?'<button data-nv="folder">Folder</button>':'<button data-nv="radio">Radio</button>'}
          </div><div class="nv-toolbody"></div></div>`}</div>
        <p class="nv-warning" role="alert" hidden>Can’t save in this browser. Keep this tab open to continue.</p>
        <div class="nv-signal" role="status" aria-atomic="true"></div>`;
      const host=find('.nv-toolbody');
      if(room){
        const table=state.bench?.table;
        if(table)NVWorkbench.preview(find('.nv-table .nv-photo'),table);
        const folder=find('.nv-folder');
        folder.setAttribute('aria-description',`${state.items.length} filed`);
        find('.nv-deck').setAttribute('aria-description',state.radio.recording?'Recording':state.radio.loaded?'Tape 01':'Empty');
      }else{
        if(['radio','deck','tapes'].includes(tool))audio.mount(host);
        else if(['case','table','camera'].includes(tool))NVWorkbench.mount(host,ctx);
        else if(tool==='past')cabinet(host);
        else NVArchive.mount(host,ctx);
      }
      audio.display();
      root.scrollTop=0;
      const focus=room&&Object.hasOwn(names,from)?find(`[data-nv="${from}"]`):null;
      (focus||find('h1')).focus({preventScroll:true});
    }
    render();save();
    listen(root,'click',event=>{
      const button=event.target.closest('[data-nv]');
      if(!button)return;
      if(button.dataset.nv==='up')upstairs();
      else go(button.dataset.nv);
    });
    listen(window,'keydown',event=>{
      if(event.defaultPrevented||event.key!=='Escape'||event.target.closest?.('select,dialog,textarea,input'))return;
      event.preventDefault();
      if(state.tool==='room')upstairs();else go('room');
    });
    let last=performance.now(),lastSave=last;
    const interval=setInterval(()=>{
      const now=performance.now();
      if(!paused && !document.hidden){
        audio.step(now-last);
        if(now-lastSave>4000){save();lastSave=now;}
      }
      last=now;
    },230);
    listen(window,'storage',e=>{if(e.key===key||e.key===null)outdated();});
    listen(window,'pageshow',()=>{last=performance.now();outdated();});
    listen(document,'visibilitychange',()=>{
      last=performance.now();
      if(document.hidden){audio.stop();save();}else outdated();
    });
    listen(window,'pagehide',()=>{audio.stop();save();});
    return ()=>{clearInterval(interval);events.abort();audio.stop();save();};
  }
  return {open};
})();
