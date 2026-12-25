// Receiver, return transmitter and cassette deck share one listening position.
window.NVConsole=(()=>{
  'use strict';
  const fmt=f=>(f/10).toFixed(1);
  function position(ms){
    const s=Math.floor(ms/1000);
    return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
  }
  const describe=l=>`${l.side} · ${fmt(l.freq)} MHz   ${l.words}`;
  const presetChannels=[1512,1518,1524,1530,1536,1542];
  const cassette='<span class="nv-cassette" aria-hidden="true"><i></i><i></i></span>';
  const motion=()=>!document.body.classList.contains('still')&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  function create(ctx){
    const {esc,find,save}=ctx;
    const state=()=>ctx.state.radio;
    const printLine=(l,index)=>({id:`strip-${index}`,title:`Tape 01 · ${position(l.at)} · ${l.side}`,text:describe(l)});
    let device,spoken,hold=0,noticeUntil=0;
    const synth=window.speechSynthesis;
    function stop(){
      if(spoken){synth?.cancel();spoken=null;}
      noticeUntil=0;
    }
    function sound(line){
      if(!state().sound || !line)return;
      stop();
      if(line.clicks && device){
        for(let i=0;i<line.clicks;i++){
          const t=device.currentTime+i*.43;
          const o=device.createOscillator(),v=device.createGain();
          o.type='triangle';o.frequency.setValueAtTime(1150,t);o.frequency.exponentialRampToValueAtTime(170,t+.065);
          v.gain.setValueAtTime(.18,t);v.gain.exponentialRampToValueAtTime(.001,t+.085);
          o.connect(v).connect(device.destination);o.start(t);o.stop(t+.1);
        }
      }else if(line.side==='RX' && synth){
        // The page never requests a microphone or a remote voice.
        const voices=synth.getVoices().filter(v=>v.localService && /^en\b/i.test(v.lang));
        const voice=voices.find(v=>/david|daniel|alex|george/i.test(v.name)) || voices[0];
        if(voice){
          spoken=new SpeechSynthesisUtterance(line.words);spoken.voice=voice;spoken.rate=.93;
          synth.speak(spoken);
        }
      }
    }
    function event(line){
      if(!line)return;
      const led=find('[data-pilot]');
      if(led){
        led.dataset.side=line.side;
        if(motion())led.animate([{opacity:1},{opacity:.18}],{duration:430,iterations:line.clicks||1});
      }
      sound(line);
      noticeUntil=state().time+9500;
    }
    function tapeLine(s){return s.tape[s.track];}
    function selected(s){return s.replay?s.track:s.liveTrack;}
    function display(){
      const s=state(),line=s.replay?tapeLine(s):s.line;
      const set=(selector,text)=>{
        const node=find(selector);
        if(node && node.textContent!==text)node.textContent=text;
      };
      set('[data-freq]',fmt(s.rx)+' MHz');
      set('[data-counter]',position(s.replay?s.head:s.counter));
      set('[data-transport]',s.recording?'● REC':s.playing?'▶ PLAY':s.loaded?'01':'');
      find('.nv-deckface .nv-cassette')?.classList.toggle('rolling',s.recording||s.playing);
      set('[data-feed]',line?describe(line):s.replay?'Leader · no transmission':'…');
      set('[data-live]',s.liveUnread?'LIVE •':'LIVE');
      find('[data-live]')?.setAttribute('aria-pressed',String(!s.replay));
      const notice=find('.nv-signal');
      if(notice){
        const show=s.subtitles && line && s.time<noticeUntil && !['radio','deck'].includes(ctx.state.tool);
        set('.nv-signal',show?describe(line):'');
      }
      const meter=find('[data-meter]');
      if(meter)meter.value=s.phase==='done'?0:NVRelay.signal(s);
      for(const name of ['rx','tx']){
        const range=find(`[name=${name}]`);
        if(range&&range.getAttribute('aria-valuetext')!==fmt(s[name])+' MHz'){
          range.value=s[name];
          range.setAttribute('aria-valuetext',fmt(s[name])+' MHz');
          range.closest('.nv-dial').style.setProperty('--angle',(s[name]-1530)*6+'deg');
        }
      }
      const pilot=find('[data-pilot]');if(pilot)pilot.dataset.mode=s.phase;
      const folder=find('[data-nv=folder]');if(folder)folder.classList.toggle('nv-new',!!s.unread);
      if(ctx.state.tool==='deck'){
        set('[data-play]',s.playing?'Pause':'Play');
        const note=find('[data-note]');
        const mark=s.replay && s.marks.find(m=>m.index===s.track);
        if(note){
          note.parentElement.hidden=!mark;
          if(mark && note.dataset.index!==String(mark.index)){
            note.dataset.index=mark.index;
            note.value=mark.note;
            set('[data-mark-time]',position(s.tape[mark.index].at));
          }
        }
        const scrub=find('[data-scrub]');
        if(scrub){scrub.max=Math.max(s.counter,1);scrub.value=s.head;}
        for(const b of document.querySelectorAll('#soundings [data-needs-tape]'))b.disabled=!s.tape.length;
        find('[data-mark]').disabled=find('[data-print]').disabled=!s.tape[selected(s)];
      }
    }
    function step(ms){
      const s=state();
      const line=NVRelay.tick(s,ms);
      if(line){
        if(s.recording)s.unread=true;
        if(!s.replay)event(line);
        save();
      }
      if(s.replay && s.playing){
        // Leave enough time to read even immediately adjacent send/receive entries.
        hold=Math.max(0,hold-ms);
        if(!hold){
          s.head=Math.min(s.head+ms,s.counter);
          const next=s.tape[s.track+1];
          if(next && next.at<=s.head){s.track++;playLine(next);}
          else if(s.head>=s.counter)s.playing=false;
        }
      }
      display();
    }
    function playLine(line){
      event(line);
      hold=line?Math.max(950,line.words.length*49):0;
    }
    function live(){
      const s=state();s.replay=false;s.playing=false;s.liveUnread=false;stop();
    }
    function source(){
      const s=state();
      return `<div class="nv-source"><button data-live aria-pressed="${!s.replay}">LIVE</button><button data-nv="deck">Tape 01</button>
        <button data-sound aria-pressed="${!!s.sound}">${s.sound?'Sound on':'Sound off'}</button>
        <button data-captions aria-pressed="${s.subtitles}">Captions ${s.subtitles?'on':'off'}</button></div>
        <div class="nv-readout"><i data-pilot></i><output data-feed aria-live="polite"></output></div>`;
    }
    function connect(host){
      const s=state();
      host.querySelector('[data-live]').onclick=()=>{live();mount(host);save();};
      host.querySelector('[data-sound]').onclick=e=>{
        s.sound=!s.sound;
        if(s.sound && window.AudioContext){device ||= new AudioContext();device.resume();}
        if(s.sound)sound(s.replay?tapeLine(s):s.line);else stop();
        e.currentTarget.setAttribute('aria-pressed',s.sound);
        e.currentTarget.textContent=s.sound?'Sound on':'Sound off';save();
      };
      host.querySelector('[data-captions]').onclick=e=>{
        s.subtitles=!s.subtitles;e.currentTarget.setAttribute('aria-pressed',s.subtitles);
        e.currentTarget.textContent='Captions '+(s.subtitles?'on':'off');save();
      };
    }
    function receiver(host){
      const s=state();
      const listening=s.phase==='listen';
      const disabled=listening?'':' disabled';
      const range=(name,title)=>`<div class="nv-dial">
        <div class="nv-wheel"><button aria-label="Lower ${title.toLowerCase()}"${disabled}>−</button><button aria-label="Raise ${title.toLowerCase()}"${disabled}>+</button></div>
        <label>${title}<br><strong data-${name==='rx'?'freq':'return'}>${fmt(s[name])} MHz</strong>
        <input type="range" aria-label="${title}" name="${name}" min="1510" max="1550" step="1" value="${s[name]}"${disabled}></label></div>`;
      host.innerHTML=`<div class="nv-rack">${source()}
        <div class="nv-instruments"><div>${range('rx','Receiver')}
          <meter min="0" max="100" data-meter aria-label="Signal strength"></meter>
          <div class="nv-keys">${presetChannels.map(f=>`<button data-band="${f}" aria-pressed="${s.presets.includes(f)}"${disabled}>${fmt(f)}</button>`).join('')}</div>
          <button data-scan aria-pressed="${s.scan}"${disabled}>Scan presets</button> <span data-preset-count></span>
          <button data-dir>Directory</button>
        </div><div>${range('tx','Return channel')}
          <button data-fuse ${s.fused?'disabled':''}>${s.fused?'Fuse fitted':'Fit spare fuse'}</button>
          ${listening?`<label class="nv-address">Call by name<input name="call" placeholder="Name on duty sheet" maxlength="48" value="${esc(s.name)}" autocapitalize="words"></label>`:''}
          <button class="nv-transmit" data-tx ${!s.fused||s.replay||s.phase==='done'?'disabled':''}>Transmit</button>
          <span data-result role="status"></span>
        </div></div>
        <div class="nv-talk"></div>
        <details class="nv-procedure"><summary>Radio procedure · 04</summary><p>Check your return channel against the directory. Address the operator by name. When speech isn’t possible, acknowledge with two short presses of the transmit switch.</p></details>
      </div>`;
      connect(host);
      const count=()=>{find('[data-preset-count]').textContent=`${s.presets.length} / 3`;};count();
      find('[data-dir]').onclick=()=>ctx.openSource('directory');
      find('[data-fuse]').onclick=()=>{s.fused=true;save();mount(host);(find('[name=call]')||find('[data-tx]')).focus();};
      const call=find('[name=call]');
      if(call)call.oninput=()=>{s.name=call.value;save();};
      for(const dial of host.querySelectorAll('input[type=range]'))dial.oninput=()=>{
        s[dial.name]=Number(dial.value);
        if(dial.name==='tx')find('[data-return]').textContent=fmt(s.tx)+' MHz';
        else {s.scan=false;find('[data-scan]').setAttribute('aria-pressed','false');}
        display();save();
      };
      // A click is one detent. Drag either half for coarse tuning. Keep the
      // native scale as the single source of keyboard and scan behaviour.
      if(listening)for(const wheel of host.querySelectorAll('.nv-wheel')){
        const dial=wheel.parentElement.querySelector('input');
        let grip,turned;
        function tune(value){
          dial.value=value;
          dial.oninput();
        }
        wheel.onpointerdown=e=>{
          if(!e.isPrimary||e.button!==0)return;
          grip={id:e.pointerId,x:e.clientX,y:e.clientY,value:dial.valueAsNumber};turned=false;
          e.target.setPointerCapture(e.pointerId);
        };
        wheel.onpointermove=e=>{
          if(grip?.id!==e.pointerId)return;
          const steps=Math.round((e.clientX-grip.x+grip.y-e.clientY)/8);
          if(!steps&&!turned)return;
          turned=true;
          if(dial.valueAsNumber!==grip.value+steps)tune(grip.value+steps);
        };
        wheel.onlostpointercapture=()=>{grip=null;};
        wheel.onclick=e=>{
          if(!turned||!e.detail)tune(dial.valueAsNumber+(e.target===wheel.firstElementChild?-1:1));
        };
      }
      for(const b of host.querySelectorAll('[data-band]'))b.onclick=()=>{
        const f=Number(b.dataset.band);
        if(s.presets.includes(f))s.presets=s.presets.filter(v=>v!==f);
        else if(s.presets.length<3)s.presets.push(f);
        else {find('[data-preset-count]').textContent='3 / 3 · Release a preset first';return;}
        b.setAttribute('aria-pressed',s.presets.includes(f));
        if(!s.presets.length){s.scan=false;find('[data-scan]').setAttribute('aria-pressed','false');}
        count();save();
      };
      find('[data-scan]').onclick=e=>{
        if(!s.presets.length){find('[data-preset-count]').textContent='Choose a preset first';return;}
        s.scan=!s.scan;e.currentTarget.setAttribute('aria-pressed',s.scan);
        if(s.scan)s.rx=s.presets[0];display();save();
      };
      find('[data-tx]').onclick=()=>{
        const phase=s.phase;
        const response=NVRelay.press(s);
        if(phase!==s.phase)mount(host);
        event(response);display();save();
        if(s.phase==='listen')find('[data-result]').textContent='Sent · no reply';
        if(phase!==s.phase)find('[data-feed]').scrollIntoView({block:'nearest'});
      };
      if(s.replay)find('.nv-talk').textContent='Playback selected. Switch to LIVE to transmit.';
      else conversation(host);
    }
    function conversation(host){
      const s=state(),area=find('.nv-talk');
      if(s.phase==='done'){area.textContent='Carrier lost.';return;}
      if(!['talk','answer'].includes(s.phase))return;
      const papers=ctx.state.items.filter(i=>i.doc||i.photo);
      const ids=papers.map(NVRelay.documentId);
      const choices=NVRelay.choices(s,ids);
      const ask=key=>{
        const answer=NVRelay.say(s,key,ids);save();
        if(s.phase==='wait')mount(host);else conversation(host);
        event(answer);display();
        const feed=find('[data-feed]');feed.tabIndex=-1;feed.focus({preventScroll:true});feed.scrollIntoView({block:'nearest'});
      };
      area.replaceChildren();
      function add(id){
        const btn=document.createElement('button');btn.textContent=choices[id];btn.onclick=()=>ask(id);area.append(btn);
      }
      for(const id of Object.keys(choices))if(!['morning','search'].includes(id))add(id);
      if(s.phase==='talk'){
        const holder=document.createElement('div');
        holder.innerHTML='<button data-nv="desk">Duty desk</button> <select aria-label="Read from your folder"><option value="">Read from your folder…</option></select>';
        const select=holder.querySelector('select');
        for(const paper of papers)select.add(new Option(paper.title,paper.id));
        const question=document.createElement('div');
        select.onchange=()=>{
          question.replaceChildren();const id=ids[select.selectedIndex-1];
          if(['morning','search'].includes(id)&&choices[id]){
            const b=document.createElement('button');b.textContent=choices[id];b.onclick=()=>ask(id);question.append(b);
          }else if(select.value)question.textContent=s.asked.includes(id)?'Already discussed.':'Nothing to ask about this page right now.';
        };
        holder.append(question);area.append(holder);
        if(!Object.keys(choices).some(id=>!['morning','search'].includes(id)))holder.prepend('The duty desk holds the search sheets. Take one to your folder to read it to him. ');
      }
    }
    function deck(host){
      const s=state();
      host.innerHTML=`<div class="nv-rack">${source()}
        <div class="nv-deckface">${s.loaded?`<div class="nv-tape-well">${cassette}</div>`:'<button class="nv-tape-well" data-nv="tapes" aria-label="Choose cassette">Empty</button>'}
        <div><strong>${s.recording?'● REC':s.loaded?'Tape 01':'Empty'}</strong> <output data-counter aria-live="off"></output>
        <p>${s.loaded?'<button data-rec>'+(s.recording?'Stop recording':'Record')+'</button>':'<button data-nv="tapes">Open tape drawer</button>'} <button data-nv="radio">Radio</button></p></div></div>
        <input type="range" min="0" step="1" data-scrub aria-label="Tape position" data-needs-tape>
        <div class="nv-keys"><button data-seek="-1" data-needs-tape>Previous transmission</button><button data-reel="-10000" data-needs-tape>Rewind</button><button data-play data-needs-tape>Play</button><button data-reel="10000" data-needs-tape>Fast-forward</button><button data-seek="1" data-needs-tape>Next transmission</button></div>
        <div class="nv-talk"><button data-mark>Mark tape</button><button data-print>Print transcript</button><span data-saved role="status"></span>
        ${s.marks.map(m=>`<button data-cue="${m.index}">${position(s.tape[m.index].at)} · ${esc(m.note||s.tape[m.index].side)}</button>`).join('')}
        <label hidden>Card note · <span data-mark-time></span> <input data-note maxlength="140"></label></div></div>`;
      connect(host);s.unread=false;
      const rec=find('[data-rec]');
      if(rec)rec.onclick=()=>{s.recording=!s.recording;save();mount(host);find('[data-rec]').focus();};
      function seek(index,play=true,at){
        if(!s.tape.length)return;
        stop();s.replay=true;s.playing=play;s.track=Math.min(s.tape.length-1,Math.max(-1,index));
        const line=tapeLine(s);s.head=at??line?.at??0;
        if(play)playLine(line);else hold=0;
        save();display();
      }
      function scrub(at){seek(s.tape.findLastIndex(l=>l.at<=at),false,at);}
      find('[data-scrub]').oninput=e=>scrub(Number(e.target.value));
      for(const b of host.querySelectorAll('[data-reel]'))b.onclick=()=>scrub(Math.max(0,Math.min(s.counter,s.head+Number(b.dataset.reel))));
      for(const b of host.querySelectorAll('[data-seek]'))b.onclick=()=>{
        const d=Number(b.dataset.seek);
        const start=s.replay?s.track:(d<0?s.tape.length:-1);
        seek(Math.max(0,start+d));
      };
      find('[data-play]').onclick=()=>{
        if(s.playing){s.playing=false;stop();}
        else if(s.track===undefined || (s.head===s.counter && s.track===s.tape.length-1))seek(0);
        else seek(s.track,true,s.head);
        display();save();
      };
      find('[data-print]').onclick=()=>{
        const index=selected(s),l=s.tape[index];if(!l)return;
        ctx.keep(printLine(l,index));find('[data-saved]').textContent='Strip filed';
      };
      find('[data-mark]').onclick=()=>{
        const index=selected(s);if(!s.tape[index])return;
        if(!s.marks.some(m=>m.index===index))s.marks.push({index,note:''});
        const line=s.tape[index];
        ctx.keep({id:`mark-${index}`,title:`Tape 01 · ${position(line.at)} · ${fmt(line.freq)} MHz`,tapeIndex:index,text:'Tape bookmark'});
        seek(index,false);mount(host);find('[data-note]').focus();
      };
      for(const b of host.querySelectorAll('[data-cue]'))b.onclick=()=>{seek(Number(b.dataset.cue));mount(host);};
      const note=find('[data-note]');
      note.onfocus=()=>{if(s.playing){s.playing=false;stop();display();save();}};
      note.oninput=e=>{
        const mark=s.replay && s.marks.find(m=>m.index===s.track);
        if(!mark || note.dataset.index!==String(mark.index))return;
        mark.note=e.target.value;
        const item=ctx.state.items.find(i=>i.tapeIndex===mark.index);
        if(item)item.text=mark.note||'Tape bookmark';
        find(`[data-cue="${mark.index}"]`).textContent=position(s.tape[mark.index].at)+' · '+(mark.note||s.tape[mark.index].side);
        save();
      };
      if(ctx.state.cue!==undefined){const index=ctx.state.cue;delete ctx.state.cue;seek(index);}
    }
    function drawer(host){
      const s=state();
      host.innerHTML=`<div class="nv-tape-drawer">
        <div class="nv-tape-tray">${s.loaded?'<p>Tape 01 in deck</p>':`<button data-load aria-label="Load blank cassette">${cassette}<span>Load blank cassette</span></button>`}</div>
        <button class="nv-tape-well" data-slot>${s.loaded?'Return to deck':'Insert tape'}</button>
        <div class="nv-drawer-pull">Type I · Normal bias</div></div>`;
      const tape=find('[data-load]'),slot=find('[data-slot]');
      function insert(){
        const start=tape?.querySelector('.nv-cassette').getBoundingClientRect();
        s.loaded=true;
        ctx.go('deck');
        if(!start)return;
        find('[data-rec]').focus({preventScroll:true});
        if(!motion())return;
        const seated=find('.nv-cassette'),end=seated.getBoundingClientRect();
        seated.animate([
          {transform:`translate(${start.x-end.x}px,${start.y-end.y}px) scale(${start.width/end.width})`,transformOrigin:'top left'},
          {transform:'translateY(15%) scale(1.06)',offset:.68},
          {transform:'none'}
        ],{duration:440,easing:'ease-out'});
      }
      slot.onclick=insert;
      if(!tape)return;
      const shell=tape.querySelector('.nv-cassette');
      let grip,dragged=false;
      tape.onclick=e=>{if(!dragged||!e.detail)insert();};
      tape.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0)return;
        dragged=false;grip=e;tape.setPointerCapture(e.pointerId);
      };
      function aimed(e){
        const r=slot.getBoundingClientRect();
        return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
      }
      tape.onpointermove=e=>{
        if(e.pointerId!==grip?.pointerId)return;
        const x=e.clientX-grip.clientX,y=e.clientY-grip.clientY;
        if(!dragged&&Math.hypot(x,y)<7)return;
        dragged=true;shell.style.translate=`${x}px ${y}px`;
        slot.classList.toggle('ready',aimed(e));
      };
      tape.onpointerup=e=>{
        if(e.pointerId===grip?.pointerId&&dragged&&aimed(e))insert();
      };
      tape.onlostpointercapture=e=>{
        if(e.pointerId!==grip?.pointerId)return;
        grip=null;shell.style.translate='';slot.classList.remove('ready');
      };
    }
    function mount(host){
      const s=state();
      if(ctx.state.tool==='radio')receiver(host);
      else if(ctx.state.tool==='deck')deck(host);
      else drawer(host);
      display();
    }
    return {mount,display,step,stop(){stop();device?.close();device=null;}};
  }
  return {create};
})();
