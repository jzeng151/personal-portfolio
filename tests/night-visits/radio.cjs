const {test}=require('node:test');
const assert=require('node:assert/strict');
const path='../../worlds/keepsakes/radio.js';
if(require('node:fs').existsSync(require('node:path').resolve(__dirname,path))) require(path);
const radio=globalThis.NVRelay;

test('listen before recording; only the repaired return channel and a name earn a reply',()=>{
  assert.ok(radio, 'a station must have a working receiver');
  const s=radio.fresh();
  s.rx=1518;
  radio.tick(s,2000);
  assert.match(s.line.words,/Cedar 3/);
  assert.deepEqual(s.tape,[]);
  s.recording=true;
  s.name='Mori'; radio.press(s); assert.equal(s.phase,'listen');
  s.fused=true; radio.press(s); assert.equal(s.phase,'listen');
  s.tx=1542; s.name='Sato'; radio.press(s); assert.equal(s.phase,'listen');
  s.name='Haru Mori';radio.press(s);
  assert.equal(s.phase,'talk');assert.match(s.line.words,/outside/);
  assert.equal(s.tape.at(-2).side,'TX');
  assert.match(s.tape.at(-2).words,/Haru Mori/);
  assert.equal(s.tape.at(-1).side,'RX');
  assert.ok(!s.tape.some(x=>x.words.includes('Cedar 3')));
});

test('only an uncropped photograph can stand in for the whole page on the radio',()=>{
  const source={doc:'search'};
  const photo={source,width:600,height:720,crop:[0,0,600,720]};
  assert.equal(radio.documentId(source),'search');
  assert.equal(radio.documentId({photo}),'search');
  assert.equal(radio.documentId({photo:{...photo,crop:[100,0,500,600]}}),undefined);
  assert.equal(radio.documentId({photo:{...photo,source:{layout:{}}}}),undefined);
  assert.equal(radio.documentId({text:'search'}),undefined);
});

function connected(){
  const s=Object.assign(radio.fresh(),{rx:1518,tx:1542,name:'Mori',fused:true,recording:true});
  radio.press(s);
  return s;
}
for(const early of [true,false]) test(`two independent conversation paths, date shared ${early?'early':'late'}`,()=>{
  const s=connected();
  const papers=['morning','search','log'];
  const options=()=>radio.choices(s,papers);
  const ask=id=>{
    assert.ok(Object.hasOwn(options(),id),`${id} available`);
    radio.say(s,id,papers);
    return s.line.words;
  };
  assert.equal(typeof radio.choices,'function');
  assert.ok(!JSON.stringify(options()).includes('rabbit'));
  assert.ok(!radio.choices(s,[]).morning);
  if(early) ask('morning');
  assert.match(ask(early?'fall':'people'),/rabbit/i);
  ask('log');
  assert.match(s.line.words,/twice/);
  ask('search');
  assert.match(ask('jacket'),/already gone/);
  if(!early) ask('morning');
  assert.match(ask('outside'),/I never made it out of here, did I/);
  const before=s.tape.length;
  ask(early?'stay':'sorry');
  assert.equal(s.tape.length-before,early?1:2);
  assert.equal(s.line.clicks,2);
  radio.tick(s,30000);assert.equal(s.tape.at(-1).clicks,2);
  radio.press(s);radio.tick(s,35000);assert.equal(s.line.side,'TX');
  radio.press(s);assert.equal(s.phase,'done');
  assert.equal(s.line.words,'Thanks for staying with me.');
  assert.deepEqual(s.tape.slice(-4).map(l=>l.side),['RX','TX','TX','RX']);
  radio.tick(s,30000);assert.equal(s.line.words,'Thanks for staying with me.');
});
