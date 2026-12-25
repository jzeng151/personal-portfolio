'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const url = new URL('betwixt.html', process.env.NIGHT_VISITS_URL || 'http://127.0.0.1:8843/explore/');

test('Nell plants both soles on the cobbles through the purchase and the market wipe', async t => {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL, args:['--enable-unsafe-swiftshader']});
  t.after(() => browser.close());
  const p = await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
  // Observe the real groups drawn for each history, including the first shadow bake.
  await p.addInitScript(() => {
    Object.defineProperty(window,'buildWellspring',{configurable:true,set(build){
      Object.defineProperty(window,'buildWellspring',{value(T,renderer,story){
        const draw = renderer.render.bind(renderer), scenes = new Set();
        renderer.render = (scene,lens) => { scenes.add(scene); return draw(scene,lens); };
        const world = build(T,renderer,story);
        window.footprints = () => {
          const x = world.camera.aspect < .86 ? -1.32 : -2.05;
          const feet = [];
          for (const scene of scenes) {
            const nell = scene.children.find(o => o.isGroup && o.position.x === x && o.position.z === 2.42);
            if (!nell) continue;
            nell.updateWorldMatrix(true,true);
            const local = nell.matrixWorld.clone().invert(), point = new T.Vector3();
            const ground = new T.Vector3().setFromMatrixPosition(nell.matrixWorld).y;
            const soles = [new T.Box3(),new T.Box3()];
            nell.traverseVisible(o => {
              if (!o.isMesh || o.material.transparent) return;
              const attr = o.geometry.attributes.position, pose = new T.Matrix4();
              for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
                if (o.isInstancedMesh) o.getMatrixAt(i,pose);
                pose.premultiply(o.matrixWorld).premultiply(local);
                for (let j = 0; j < attr.count; j++) {
                  point.fromBufferAttribute(attr,j).applyMatrix4(pose);
                  point.y += ground;
                  if (point.y <= .003) soles[Number(point.x>0)].expandByPoint(point);
                }
              }
            });
            feet.push(soles.map(box => [...box.getSize(point).toArray(),box.min.y].map(n => Math.round(n*1e5)/1e5)));
          }
          return feet;
        };
        return world;
      }});
    }});
  });
  await p.goto(url.href);
  await p.locator('body[data-renderer=webgl]').waitFor({state:'attached'});
  const button = name => p.getByRole('button',{name});
  async function check() {
    const prints = await p.evaluate(() => window.footprints());
    assert.equal(prints.length,2);
    assert.deepEqual(prints[0],prints[1], 'same stance in both histories');
    for (const [width,,depth,y] of prints[0]) {
      assert.ok(width > .05 && depth > .09 && Math.abs(y) < .003,
        `expected a flat sole touching the square, got ${width} × ${depth} m at y=${y}`);
    }
    return prints;
  }
  const before = await check();
  await button(/Nell and Moss/).click();
  await button('Buy Moss').click();
  await button(/Nell carrying Moss/).waitFor();
  await button(/Hourglass by/).click();
  await p.getByRole('slider').waitFor();
  await p.setViewportSize({width:390,height:844});
  await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  assert.deepEqual(await check(),before);
});
