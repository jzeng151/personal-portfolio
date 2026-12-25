// The desk, map and projector all point at the same source records. Taking a
// sheet makes a reference, not a second editable copy of the original.
window.NVArchive=(()=>{
  'use strict';
  const grid=Array.from({length:30},(_,i)=>'ABCDEF'[i%6]+(1+Math.floor(i/6)));
  const itemFor=id=>({id:'record-'+id,title:NVRecords.docs[id].title,doc:id});
  function mount(host,ctx){
    const {state,esc,save,keep,go}=ctx;
    const {tool,pages,items}=state;
    if(tool==='terminal')return terminal(host,ctx);
    const one=selector=>host.querySelector(selector);
    const choices=(entries,active)=>entries.map(([id,title])=>`<button data-page="${esc(id)}" aria-pressed="${id===active}">${esc(title)}</button>`).join('');
    const layout=(tabs,content)=>{
      host.innerHTML=`<div class="nv-drawer"><div class="nv-index">${tabs}</div><div class="nv-paper">${content}</div></div>`;
    };
    const turn=(fn)=>{
      for(const b of host.querySelectorAll('[data-page]'))b.onclick=()=>{
        fn(b.dataset.page);save();mount(host,ctx);
        const selected=one('[data-page][aria-pressed=true]');
        selected?.focus({preventScroll:true});
        one('.nv-paper')?.scrollIntoView({block:'nearest'});
      };
    };
    const tools='<button data-nv="table">Light table</button><button data-nv="camera">Instant camera</button><button data-nv="case">Case file</button>';
    if(tool==='folder'){
      const active=items.find(i=>i.id===state.active)||items.at(-1);
      layout(choices(items.map(i=>[i.id,i.title]),active?.id),`<div class="nv-actions">${tools}</div>
        <form class="nv-note"><label>Index card<textarea maxlength="1800" name="note" required placeholder="Write a note…">${esc(state.draft||'')}</textarea></label><button>File note</button></form>
        ${active?'<div class="nv-leaf"></div>':'<p>File a sheet from the duty desk, make a mark on a recording or take a photograph. You can bring anything you keep here to the light table.</p>'}`);
      turn(id=>state.active=id);
      const note=one('textarea');
      note.oninput=()=>{state.draft=note.value;save();};
      one('form').onsubmit=e=>{
        e.preventDefault();const text=note.value.trim();if(!text)return;
        state.draft='';keep({id:'note-'+items.length,title:'Note · '+text.slice(0,30),text});mount(host,ctx);
        one('textarea').focus();
      };
      if(!active)return;
      const leaf=one('.nv-leaf');NVWorkbench.show(leaf,active);
      const action=(title,fn)=>{
        const b=document.createElement('button');b.textContent=title;b.onclick=fn;one('.nv-actions').append(b);
      };
      const source=active.doc||active.photo?.source.doc;
      if(source)action('Return to source',()=>ctx.openSource(source));
      if(active.tapeIndex!==undefined)action('Play from mark',()=>{state.cue=active.tapeIndex;go('deck');});
      return;
    }
    const docs=NVRecords.docs;
    let entries=Object.entries(docs).filter(([id,d])=>d.section===tool&&id!=='carbon').map(([id,d])=>[id,d.title]);
    if(tool==='map')entries.push(['print','Old landing · illustration']);
    if(tool==='maintenance'){
      const volume=state.volume||'road';
      const pocket=state.pocket;
      const receipts=volume==='road'?['supply','carbon','oil']:['gloves','paint'];
      entries=volume==='road'?entries:[['dock','Wharf · work ledger']];
      if(pocket)entries=receipts.map((id,i)=>[id,'Loose sheet '+(i+1)]);
    }
    const id=entries.some(e=>e[0]===pages[tool])?pages[tool]:entries[0]?.[0];
    const index=entries.findIndex(e=>e[0]===id);
    const maintenance=tool==='maintenance',slides=tool==='slides';
    const bound=slides||(maintenance&&!state.pocket);
    if(tool==='desk'||slides)pages[tool]=id;
    const roll=slides?`<div class="nv-carousel">
      <button data-slide="1" aria-label="Next slide"><span>▶</span></button>
      <div aria-live="polite">${esc(entries[index][1])}</div>
      <button data-slide="-1" aria-label="Previous slide">◀ Prev</button>
    </div>`:'';
    layout(`${maintenance?`<label>Volume<select aria-label="Volume"><option value="road">Roads & buildings</option><option value="dock" ${state.volume==='dock'?'selected':''}>Wharf</option></select></label><button data-pocket>${state.pocket?'Turn to ledger':'Inside back cover'}</button>`:''}
      ${slides?roll:choices(entries,id)}<button data-nv="radio">Radio</button>`,
      `<div class="nv-actions"></div><div class="nv-leaf"></div>${tool==='map'&&id==='survey'?'<div class="nv-pins"></div>':''}`);
    const leaf=one('.nv-leaf');
    const change=next=>{pages[tool]=next;save();mount(host,ctx);};
    turn(next=>pages[tool]=next);
    if(maintenance){
      one('select').onchange=e=>{state.volume=e.target.value;state.pocket=false;change(null);one('select').focus();};
      one('[data-pocket]').onclick=()=>{state.pocket=!state.pocket;change(null);one('[data-pocket]').focus();};
    }
    if(slides){
      const advance=d=>{
        change(entries[(index+entries.length+d)%entries.length][0]);
        one(`[data-slide="${d}"]`).focus({preventScroll:true});
      };
      for(const b of host.querySelectorAll('[data-slide]'))b.onclick=()=>advance(Number(b.dataset.slide));
      leaf.title='Next slide';
      leaf.onclick=()=>advance(1);
    }
    if(id==='print'){
      leaf.innerHTML='<img alt="Old ferry landing with the buildings above the pier" src="keepsakes/island.svg"><p>Old landing · October 1993</p>';return;
    }
    const slips={dock:['Wharf · October','14 Oct. Replaced a mooring ring on the west side.\n16 Oct. Checked the ramp at low tide. Adjusted both chains.'],
      supply:['Stores · receipt','Two boxes of road flares. Signed out 14 October at 09:00.'],oil:['Fuel chit','Generator oil · 4 L. Collect the empty cans on Friday.'],
      gloves:['Issue slip','Dock crew · 6 pairs rubber gloves, large.'],paint:['Receipt','Signal paint · 2 tins white, 1 tin red.']};
    const item=docs[id]?itemFor(id):{id:'slip-'+id,title:slips[id][0],text:slips[id][1]};
    if(item.doc)NVRecords.show(leaf,id);else NVWorkbench.show(leaf,item);
    const actions=one('.nv-paper .nv-actions');
    const filed=items.some(i=>i.id===item.id);
    actions.innerHTML=`${bound?'':`<button data-take ${filed?'disabled':''}>${filed?'In folder':'Take to folder'}</button>`}<button data-photo>Photograph</button>`;
    if(!bound){
      const tab=one('[data-page][aria-pressed=true]');
      const stamp=()=>{
        tab?.classList.add('nv-filed');
        leaf.classList.add('nv-filed');
      };
      if(filed)stamp();
      one('[data-take]').onclick=e=>{
        keep(item);stamp();e.currentTarget.textContent='In folder';e.currentTarget.disabled=true;
      };
      for(const b of host.querySelectorAll('[data-page]')){
        if(items.some(i=>i.doc===b.dataset.page||i.id==='slip-'+b.dataset.page))b.classList.add('nv-filed');
      }
    }
    one('[data-photo]').onclick=()=>{state.original=item;state.subject=item.id;go('camera');};
    if(one('.nv-pins'))mapPins(one('.nv-pins'),ctx);
  }
  function mapPins(host,{state,save}){
    state.pins=state.pins.filter(pin=>grid.includes(pin));
    host.innerHTML=`<h3>Plot a route</h3><p>Mark squares in order. Press a pin again to lift it.</p><div>${grid.map(pin=>`<button data-grid="${pin}">${pin}</button>`).join('')}</div><output></output>`;
    function redraw(){
      for(const b of host.querySelectorAll('[data-grid]'))b.setAttribute('aria-pressed',state.pins.includes(b.dataset.grid));
      host.querySelector('output').textContent=state.pins.join(' → ');
    }
    for(const b of host.querySelectorAll('[data-grid]'))b.onclick=()=>{
      const pin=b.dataset.grid;
      if(state.pins.includes(pin))state.pins.splice(state.pins.indexOf(pin),1);else state.pins.push(pin);
      redraw();save();
    };
    redraw();
  }
  function terminal(host,ctx){
    const {state,esc,save}=ctx;
    const {messages,items}=state;
    const photos=items.filter(i=>i.photo);
    const current=messages[state.mail]||messages.at(-1);
    const draft=state.update||{};
    const field=(name,label)=>`<label>${label}<input name="${name}" value="${esc(draft[name]||'')}" maxlength="80"></label>`;
    host.innerHTML=`<div class="nv-terminal-face"><h2>Coastal dispatch / 04</h2>
      <p>Fictional station · messages stay in this browser.</p>
      <form><fieldset><legend>Distress call · details optional</legend>
        ${field('grid','Map square')}${field('building','Building ID')}${field('who','Caller or set number')}
        <label>Photograph<select name="photo"><option value="">No attachment</option>${photos.map(p=>`<option value="${esc(p.id)}" ${draft.photo===p.id?'selected':''}>${esc(p.title)}</option>`).join('')}</select></label>
      </fieldset><button>${messages.length?'Send update':'Report distress call'}</button></form>
      <button data-nv="case">Case file · request a review</button>
      ${current?`<hr><label>Received<select data-inbox>${messages.map((m,i)=>`<option value="${i}" ${m===current?'selected':''}>Dispatch / ${i+1}</option>`).join('')}</select></label>
        <div tabindex="-1" data-reply><p>OUT &gt; ${esc(current.sent)}</p><p>IN &gt; ${esc(current.text)}</p></div><button data-print>Print reply</button><div data-printout></div>`:''}</div>`;
    const form=host.querySelector('form');
    form.oninput=()=>{state.update=Object.fromEntries(new FormData(form));save();};
    form.onsubmit=e=>{
      e.preventDefault();const f=new FormData(form);
      const square=f.get('grid').trim().toUpperCase(),building=f.get('building').trim(),who=f.get('who').trim();
      const photo=photos.find(p=>p.id===f.get('photo'));
      const sent=['Distress call',square,building,who,photo?.title].filter(Boolean).join(' · ');
      const reply=['Report received.'];
      if(square)reply.push(({B4:'That’s the old ferry landing.',E4:'That’s the current ferry landing.',B3:'The present chart shows a service building there.'})[square]||(grid.includes(square)?'Square noted. No confirmed location.':'Our grid runs from A1 to F5.'));
      if(building)reply.push(/^G-?4$/i.test(building)?'No active facility under that number.':'We can’t match that building to a call.');
      if(who)reply.push(/^((haru )?mori|0?7|cedar 3)$/i.test(who)?'No match on the current duty roster.':'We can’t confirm the caller’s identity.');
      if(photo)reply.push('Print received as attached.');
      if(reply.length===1)reply.push('We can’t place the caller. Do you have a name or a landmark?');
      messages.push({sent,text:reply.join(' '),photo:photo?.id});state.mail=messages.length-1;state.update={};
      save();terminal(host,ctx);host.querySelector('[data-reply]').focus();
    };
    if(!current)return;
    host.querySelector('[data-inbox]').onchange=e=>{state.mail=Number(e.target.value);save();terminal(host,ctx);host.querySelector('[data-inbox]').focus();};
    const attachment=photos.find(p=>p.id===current.photo);
    if(attachment)NVWorkbench.show(host.querySelector('[data-printout]'),attachment);
    const index=messages.indexOf(current);
    host.querySelector('[data-print]').onclick=e=>{
      ctx.keep({id:'dispatch-'+index,title:'Dispatch / '+(index+1),text:current.sent+'\n\n'+current.text});
      e.currentTarget.textContent='Printed · in folder';
    };
  }
  return {mount};
})();
