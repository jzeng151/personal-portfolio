// The attic radio is the only power switch. No permissions, downloads or
// autoplay. A visitor who turns it on can mute it without going back upstairs.
window.NVSound = (() => {
  'use strict';
  const mute = document.getElementById('mute-room');
  let context, noise, tone, level, enabled = false;
  // Wind at the window, the enclosed satellite, the garden and the rainy lane
  // use the same loop through different filters. Leave the relay receiver alone.
  const rooms = {house:420, atlas:190, planet:750, renshuu:2000, popengine:315, soilsense:145};
  let room = 'house';
  function mix() {
    if (!level) return;
    const now = context.currentTime;
    tone.frequency.setTargetAtTime(rooms[room] || 250,now,.15);
    level.gain.setTargetAtTime(enabled && rooms[room] && !document.hidden ? .038 : 0,now,.04);
  }
  function setup() {
    context = new AudioContext();
    const buffer = context.createBuffer(1,context.sampleRate*4,context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
    noise = context.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    tone = context.createBiquadFilter();
    tone.type = 'lowpass';
    level = context.createGain();
    level.gain.value=0;
    noise.connect(tone).connect(level).connect(context.destination);
    noise.start();
  }
  function show() {
    mute.hidden = !enabled;
    const dial=document.getElementById('room-dial');
    if (dial) {
      dial.setAttribute('aria-pressed',String(enabled));
      document.getElementById('room-power').textContent=enabled?'On':'Off';
    }
    mix();
  }
  function off() {
    enabled=false;
    if (context) {
      context.close().catch(()=>{});
      context=noise=tone=level=null;
    }
    show();
  }
  function attach(dial) {
    dial.onclick=async()=>{
      if (enabled) return off();
      if (context) return;
      try {
        setup();
        const expected=context;
        await context.resume();
        if (context!==expected) return;
        enabled=true;
        show();
      } catch {
        off();
        dial.disabled=true;
        dial.nextElementSibling.textContent='Unavailable';
      }
    };
    show();
  }
  // Short, filtered accents on physical controls rather than every click.
  document.addEventListener('click', event=>{
    if (!enabled || !rooms[room]) return;
    const object=event.target.closest?.('.nv-corner,.nv-cover,.nv-perch button,.pe-plug,.pe-calendar button,.ss-dial,.rn-fold,.planet-stand,#room-dial');
    if (!object) return;
    const paper=object.matches('.nv-corner,.nv-cover,.rn-fold');
    const source=context.createBufferSource(), gain=context.createGain(), filter=context.createBiquadFilter();
    const now=context.currentTime;
    source.buffer=noise.buffer;
    filter.type='bandpass';
    filter.frequency.value=paper?2300:880;
    gain.gain.value=.085;
    gain.gain.exponentialRampToValueAtTime(.0001,now+(paper ? .28 : .09));
    source.connect(filter).connect(gain).connect(context.destination);
    source.start(now,Math.random()*2,.3);
  },true);
  mute.onclick=off;
  document.addEventListener('visibilitychange',mix);
  addEventListener('pagehide',off);
  return {attach,enter(id){room=id;mix();}};
})();
