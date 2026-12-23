// This clock belongs to the room, not the computer. Leaving freezes both heads.
globalThis.NVRelay=(()=>{
  'use strict';
  const calls=[
    [1518,'Cedar 3 to the mainland. Can anyone hear me? I’ve fallen down a pit in the old garage. I can’t get out.'],
    [1524,'Don’t take the road up from the old landing. The crews have it closed. Come round the west side.'],
    [1518,'I’m covering the west road tonight. The ferry’s using the new landing. I can still hear the ramp from here.'],
    [1536,'Cedar 3. Trying the spare channel on set zero seven. If you can hear me, please answer.'],
    [1518,'Easy, easy. I’m not going anywhere. … Can anyone at the station hear me?'],
    [1524,'There are two bays. I’m in the one with the pit. The ladder came away in my hands.'],
    [1518,'This is Cedar 3, set zero seven. I went in through the truck doors. The chain was off. The road from the old landing’s still closed.'],
    [1536,'If the last boat’s come in at the new landing, could you get someone to walk up from the old one?']
  ];
  const closeTo=(a,b)=>Math.abs(a-b)<=1;
  const bands=[1518,1524,1536];
  function fresh(){
    return {time:0,rx:1515,tx:1515,name:'',fused:false,scan:false,presets:[],phase:'listen',
      line:null,next:1200,call:0,tape:[],recording:false,counter:0,head:0,replay:false,playing:false,
      marks:[],asked:[],clicks:0,liveUnread:false,subtitles:true};
  }
  function emit(s,side,words,clicks=0){
    const line={side,words,clicks,freq:side==='RX'?s.rx:s.tx,at:s.counter};
    // Retain the exact association even if the deck stops, the visit reloads,
    // or two identical transmissions have the same counter position.
    s.liveTrack=s.recording?s.tape.push(line)-1:-1;
    if (side==='RX' && s.replay) s.liveUnread=true;
    s.line=line;
    return line;
  }
  function signal(s){return Math.max(0, ...bands.map(f=>100-Math.abs(s.rx-f)*22));}
  function tick(s,ms){
    s.time+=ms;
    if(s.recording) s.counter+=ms;
    if(s.phase==='wait' && s.clicks===0 && s.next!==null && s.time>=s.next && !s.replay){
      s.next=null;
      return emit(s,'RX','[Click. Click.]',2);
    }
    if(s.phase!=='listen' || s.time<s.next) return;
    const [freq,words]=calls[s.call++%calls.length];
    s.next=s.time+11000+Math.floor(Math.random()*6500);
    if(s.scan && s.presets.includes(freq)) s.rx=freq;
    if(closeTo(s.rx,freq)) return emit(s,'RX',words);
    if(Math.abs(s.rx-freq)<=4) return emit(s,'RX','…Cedar… [static] …anyone…');
  }
  function press(s){
    if(!s.fused || s.replay || s.phase==='done') return;
    const name=s.name.trim();
    if(s.phase==='listen' && name){
      const sent=emit(s,'TX',`${name}, can you hear me?`);
      if(!/^(?:haru\s+)?mori$/i.test(name) || !closeTo(s.tx,1542) || !bands.some(f=>closeTo(s.rx,f))) return sent;
      s.scan=false;s.phase='talk';s.name='';
      return emit(s,'RX','Yes. I can hear you now. Are you still outside?');
    }
    const click=emit(s,'TX','[Click]',1);
    if(s.phase!=='wait' || ++s.clicks<2) return click;
    s.phase='done';
    return emit(s,'RX','Thanks for staying with me.');
  }
  const responses={honest:'No. I don’t think you did.',looked:'They kept looking for you.',
    sorry:'I’m sorry.',here:'I’m still here.',stay:'Stay on the line'};
  function choices(s,papers){
    if(s.phase==='answer')return responses;
    if(s.phase!=='talk')return {};
    const seen=key=>s.asked.includes(key);
    const lines={};
    if(!seen('people')&&!seen('jacket'))lines.people='How many of you are down there?';
    if(!seen('fall'))lines.fall='How did you get down there?';
    if(!seen('log'))lines.log='Could you hear anyone on the radio?';
    if(!seen('search')&&papers.includes('search'))lines.search='They called your name outside the garage. Did you hear them?';
    if(!seen('morning')&&papers.includes('morning'))lines.morning='They were still looking the next morning. October 17th, 1996.';
    if((seen('people')||seen('fall'))&&seen('search')&&!seen('jacket'))lines.jacket='Was the rabbit still with you when they called?';
    if(seen('jacket')&&seen('morning')&&seen('log'))lines.outside='What’s the last thing you remember hearing?';
    return lines;
  }
  function say(s,key,papers){
    const lines=choices(s,papers);
    if(s.replay || !Object.hasOwn(lines,key))return;
    if(key!=='stay')emit(s,'TX',lines[key]);
    if(s.phase==='answer'){
      s.phase='wait';s.next=s.time+14000;
      return emit(s,'RX','[Click. Click.]',2);
    }
    const heard=key=>s.asked.includes(key);
    const answers={
      people:heard('fall')?'Just us. Nobody else came in.':'Just me. Well, there’s a rabbit down here with me. I was trying to get him out.',
      fall:heard('people')?'The ladder pulled away from the wall. I must’ve blacked out. When I came round, both bays were dark.':'I was about to put the chain back on and heard scratching. There was a rabbit in the pit. The ladder gave way when I went down. I must’ve blacked out.',
      log:'The operator said to press the button twice if I couldn’t talk. I kept pressing it. The side of the set was crushed in.',
      search:'Yes. Right outside. I tried to shout back. I couldn’t get enough air.',
      morning:'The following morning? It hasn’t even gotten light yet. Wait. You said 1996. How long ago was that?',
      jacket:'I’d put him inside my jacket. He stopped shaking. I thought he’d warmed up. … He was already gone when they called. I was still holding him.',
      outside:'Someone outside calling my name. I thought that was you. Then I heard you on here. All those years … I never made it out of here, did I?'
    };
    s.asked.push(key);
    if(key==='outside')s.phase='answer';
    return emit(s,'RX',answers[key]);
  }
  // A crop may omit the relevant entry. Offer only lines backed by a whole page.
  function documentId(item){
    if(item.doc)return item.doc;
    if(!item.photo)return;
    const {source,width,height,crop}=item.photo;
    if(crop[0]===0&&crop[1]===0&&crop[2]===width&&crop[3]===height)return source.doc;
  }
  return {fresh,tick,signal,press,choices,say,documentId};
})();
