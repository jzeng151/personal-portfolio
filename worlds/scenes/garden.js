(() => {
// The night-shift print shop. All dimensions are in garden coordinates (Y up).
// Batch by object, not by palette entry: each interactive object keeps its own hits.
function voxelKit(T) {
  const cube = new T.BoxGeometry(1, 1, 1);
  const clay = new T.MeshLambertMaterial({ color: 0xffffff });
  const silk = new T.MeshBasicMaterial({ color: 0xffffff });
  const transform = new T.Object3D(), tint = new T.Color();
  return function batch(parent, name) {
    const lists = [[], []];
    function box(x, y, z, w, h, d, color, rz = 0, ry = 0, rx = 0, bright = false) {
      lists[+bright].push([x, y, z, w, h, d, color, rz, ry, rx]);
    }
    function glow(x, y, z, w, h, d, color) {
      box(x, y, z, w, h, d, color, 0, 0, 0, true);
    }
    function finish() {
      lists.forEach((list, i) => {
        if (!list.length) return;
        const mesh = new T.InstancedMesh(cube, i ? silk : clay, list.length);
        mesh.name = name + (i ? ' · luminous pixels' : '');
        list.forEach(([x, y, z, w, h, d, color, rz, ry, rx], j) => {
          transform.position.set(x, y, z);
          transform.scale.set(w, h, d);
          transform.rotation.set(rx, ry, rz);
          transform.updateMatrix();
          mesh.setMatrixAt(j, transform.matrix);
          mesh.setColorAt(j, tint.set(color));
        });
        mesh.computeBoundingSphere();
        parent.add(mesh);
        list.length = 0;
      });
    }
    return { box, glow, finish };
  };
}

function nightSky(T, scene, batch, random) {
  scene.background = new T.Color(0x131d3b);
  scene.fog = new T.FogExp2(0x364361, 0.031);
  const dome = new T.SphereGeometry(64, 32, 24);
  const pos = dome.attributes.position, colors = [];
  const dusk = new T.Color(0x676079), blue = new T.Color(0x273251);
  const zenith = new T.Color(0x0c112b), c = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const h = Math.max(0, pos.getY(i) / 64);
    if (h < 0.15) c.copy(dusk).lerp(blue, h / 0.15);
    else c.copy(blue).lerp(zenith, Math.min(1, (h - 0.15) * 2.8));
    colors.push(c.r, c.g, c.b);
  }
  dome.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  scene.add(new T.Mesh(dome, new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true, fog: false })));
  const stars = [];
  for (let i = 0; i < 720; i++) {
    const az = random() * 2 * Math.PI, h = 0.04 + random() * 0.93;
    const r = 57 * Math.sqrt(1 - h * h);
    stars.push(r * Math.sin(az), h * 57, r * Math.cos(az));
  }
  const dust = new T.BufferGeometry();
  dust.setAttribute('position', new T.Float32BufferAttribute(stars, 3));
  scene.add(new T.Points(dust, new T.PointsMaterial({ color: 0xbac9db, size: 0.11, fog: false })));

  const horizon = batch(scene, 'Distant valley');
  // An offset disc cut from the moon, in pixel rows; no plane around the crescent.
  for (let y = -7; y <= 7; y++) {
    const edge = Math.floor(Math.sqrt(56.25 - y * y));
    const cut = Math.floor(Math.sqrt(Math.max(0, 42 - (y - 2) ** 2)));
    const end = Math.abs(y - 2) < 6.5 ? Math.min(edge, 2 - cut) : edge;
    if (end < -edge) continue;
    horizon.glow(-4.2 + (end - edge) * 0.085, 12.35 + y * 0.17, -26, (end + edge + 1) * 0.17, 0.17, 0.14, 0xffe5ba);
  }
  for (let i = -22; i <= 22; i++) {
    const h = 3.5 + 1.8 * Math.cos(i * 0.57) + 1.2 * Math.sin(i * 0.24) + random() * 0.6;
    horizon.box(i * 1.55, h / 2 - 1.9, -18 - random(), 1.68, h, 3, 0x40486b);
  }
  horizon.finish();
}

function workshop(T, scene, batch, pick) {
  const shop = new T.Group();
  shop.name = 'Doodle-do print workshop';
  shop.userData.destination = 'editor';
  shop.position.set(2.45, 0.72, -2.25);
  shop.rotation.y = 0.24;
  scene.add(shop);
  const { box, glow, finish } = batch(shop, 'Timber, tiles and shop fittings');
  const wood = 0x673c3a, trim = 0xb47554, plaster = 0xd29880;
  box(0, 0.14, 0, 4.28, 0.28, 3.23, 0x685960);
  box(0, 1.47, 0, 4.06, 2.46, 3.03, plaster);
  for (const x of [-1.98, -0.15, 1.98]) box(x, 1.49, 1.53, 0.14, 2.53, 0.17, wood);
  for (const z of [-1.46, 0, 1.46]) box(-2.02, 1.47, z, 0.14, 2.5, 0.15, wood);
  // The side light is visible on approach and when looking back at the shop.
  box(-2.06, 1.71, 0.7, 0.13, 1.03, 1.05, wood);
  glow(-2.14, 1.71, 0.7, 0.07, 0.82, 0.86, 0xe7a467);
  box(-2.19, 1.71, 0.7, 0.07, 0.84, 0.075, wood);
  box(-2.19, 1.83, 0.7, 0.07, 0.075, 0.87, wood);
  box(0, 0.47, 1.54, 4.1, 0.14, 0.13, trim);
  box(0, 2.66, 1.53, 4.3, 0.23, 0.22, wood);

  // Gable and overlapping stepped rows of individually glazed shingles.
  const tiles = [0x337178, 0x3f7b81, 0x4c8888, 0x39747a, 0x558c8b];
  for (let row = 0; row < 8; row++) {
    const span = 2.34 - 0.28 * row, y = 2.8 + 0.19 * row;
    box(0, y, 0, Math.max(0.2, span * 2 - 0.5), 0.2, 3.06, plaster);
    for (const s of [-1, 1]) {
      box(s * (span - 0.18), y - 0.025, 0, 0.44, 0.19, 3.78, wood);
      for (let k = 0; k < 7; k++) {
        box(s * (span - 0.17), y + 0.075, -1.6 + k * 0.535, 0.48, 0.145, 0.53, pick(tiles));
      }
    }
  }
  box(0, 4.33, 0, 0.51, 0.21, 3.83, 0x729e92);
  box(0, 3.15, 1.55, 0.13, 0.91, 0.12, wood);
  // A backlit moth cutout in the gable ties the workshop to its featured loop.
  for (const s of [-1,1]) {
    box(s*.91,3.09,1.57,1.54,.11,.14,wood,s*-.56);
    box(s*.68,3.03,1.61,.10,.56,.10,trim);
  }
  box(0,3.45,1.62,.71,.71,.13,wood,Math.PI/4);
  box(0,3.45,1.715,.55,.55,.08,0xc58954,Math.PI/4);
  glow(0,3.45,1.78,.40,.40,.05,0xffdfa1);
  for (const s of [-1,1]) {
    box(s*.107,3.47,1.82,.105,.16,.04,0x385e62,s*.57);
    box(s*.067,3.39,1.82,.07,.08,.04,wood,s*-.4);
  }
  box(0,3.44,1.83,.03,.19,.04,wood);
  // A folded verge and alternating copper caps catch the moon on the roofline.
  for (let i=0;i<6;i++) box(0,4.47,-1.57+i*.61,.36,.13,.56,i%2?0x8eb3a1:0x80a091);
  for (const s of [-1,1]) {
    for(let i=0;i<4;i++) box(s*1.96,2.6,1.14-i*.78,.25,.19,.17,trim,0,0,s*.16);
  }
  for (let k = 0; k < 8; k++) {
    box(1.17, 3.2 + k * 0.18, -0.85, 0.49, 0.175, 0.57, pick([0xad7468, 0x926465, 0xbd8272]));
  }
  box(1.17, 4.62, -0.85, 0.65, 0.17, 0.7, wood);

  // The amber slit at the jamb and the recessed window panes remain lit at rest.
  const dx = 0.97;
  box(dx, 1.36, 1.56, 1.25, 2.19, 0.2, wood);
  glow(dx, 1.36, 1.675, 1.01, 2, 0.09, 0xffbb68);
  for (let i = 0; i < 5; i++) box(dx - 0.46 + i * 0.178, 1.31, 1.75 + i * 0.018, 0.176, 1.86, 0.12, i % 2 ? 0x96583d : 0x9d6044);
  box(dx - 0.08, 1.72, 1.9, 0.71, 0.7, 0.09, wood);
  glow(dx - 0.08, 1.72, 1.96, 0.55, 0.54, 0.07, 0xffcd7e);
  box(dx - 0.08, 1.72, 2.01, 0.055, 0.54, 0.06, trim);
  box(dx - 0.08, 1.72, 2.01, 0.55, 0.055, 0.06, trim);
  box(dx + 0.2, 1.1, 1.94, 0.13, 0.13, 0.14, 0xf6bc73);
  box(dx, 0.19, 1.84, 1.47, 0.16, 0.62, 0xa58e82);
  box(-1.07, 1.68, 1.59, 1.48, 1.05, 0.17, wood);
  glow(-1.07, 1.68, 1.7, 1.26, 0.89, 0.09, 0xffc77f);
  for (const x of [-1.28, -0.87]) box(x, 1.68, 1.77, 0.065, 0.9, 0.07, wood);
  box(-1.07, 1.81, 1.77, 1.27, 0.07, 0.08, wood);
  box(-1.07, 1.13, 1.75, 1.64, 0.13, 0.5, trim);
  // Paint pots on the serving hatch and a striped canvas canopy.
  [0xcc707c, 0x679b92, 0xc89e57].forEach((col, i) => {
    const x = -1.56 + i * 0.24;
    box(x, 1.32, 1.87, 0.17, 0.24, 0.15, col);
    box(x, 1.46, 1.87, 0.15, 0.05, 0.14, wood);
  });
  for (let i = 0; i < 7; i++) {
    const x = -1.82 + 0.25 * i, color = i % 2 ? 0xffce9f : 0xc66a65;
    box(x, 2.35, 1.86, 0.25, 0.105, 0.72, color, 0, 0, 0.2);
    box(x, 2.22, 2.2, 0.25, 0.17, 0.12, color);
  }
  box(1.79, 2.23, 1.76, 0.1, 0.11, 0.48, wood);
  box(1.79, 2.04, 1.94, 0.25, 0.1, 0.25, wood);
  glow(1.79, 1.86, 1.94, 0.2, 0.28, 0.2, 0xffdb95);
  box(1.79, 1.68, 1.94, 0.26, 0.08, 0.26, wood);
  // Put a trough of trailing bellflowers beneath the striped awning.
  box(-1.07,1.035,1.82,1.53,.22,.39,0x8e5246);
  box(-1.07,1.14,1.83,1.62,.055,.43,trim);
  for (let i=0;i<11;i++) {
    const x=-1.74+i*.134, drop=.13+(i%4)*.059;
    box(x,1.13-drop*.45,2.05,.044,drop,.056,0x507666);
    box(x-.036,1.12-drop*.55,2.08,.094,.057,.063,0x71957a,-.4);
    box(x,1.11-drop,2.08,.077,.094,.075,i%3?0xdc9aac:0xf3cb91);
  }
  // Copper strap hinges and a raised backplate on the workshop door.
  for (const y of [.52,1.43]) {
    box(dx+.30,y,1.915,.31,.052,.038,0x544f4a);
    box(dx+.40,y,1.945,.055,.078,.023,0xcb9a61);
  }
  finish();
  const lamp = new T.PointLight(0xffad67, 19, 8, 2);
  lamp.position.set(1.42, 2.28, 2.66);
  shop.add(lamp);
  return shop.localToWorld(new T.Vector3(dx, 0.27, 2)).toArray();
}

function garden(scene, batch, random, pick) {
  const { box, finish } = batch(scene, 'Garden terraces');
  const stone = [0x656781, 0x726e85, 0x807887, 0x535c75];
  const greens = [0x427167, 0x37655f, 0x507b69];
  box(0, -1.17, -1, 72, 2, 49, 0x345858);
  // Two retaining walls, laid in bonded courses beneath a cap of turf.
  for (const [front, top, width] of [[1.52, 0.72, 24], [-5.3, 1.47, 26]]) {
    box(0, top - 0.46, front - 5.1, width, 0.91, 10, 0x645f74);
    for (let row = 0; row < 3; row++) {
      for (let j = -width / 2; j < width / 2; j++) {
        box(j + 0.5 + (row % 2) * 0.48, top - 0.2 - row * 0.26, front - random() * 0.07, 0.98, 0.25, 0.44, pick(stone));
      }
    }
    box(0, top - 0.045, front - 4.95, width + 0.2, 0.09, 10.3, 0x52816e);
  }
  // Turn from the low meadow up the pale flagstone steps to the threshold.
  const paving = [0xb6a6a0, 0xa1979a, 0xc2b3a5, 0x918e96];
  for (let k = 0; k < 18; k++) {
    const z = -0.23 + k * 0.51;
    const x = 3.4 - Math.max(0, z - 0.6) * 0.56 - 0.22 * Math.sin(z * 1.2);
    const top = z < 1.75 ? 0.8 : Math.max(-0.12, 0.8 - Math.ceil((z - 1.75) / 0.51) * 0.18);
    const split = 0.63 + random() * 0.35;
    if (top > 0 && z > 1.52) box(x, (top - 0.24) / 2, z, 1.61, top + 0.12, 0.52, 0x706b7c);
    box(x - 0.83 + split / 2, top - 0.11, z, split, 0.22, 0.5, pick(paving));
    box(x + split / 2, top - 0.11, z, 1.63 - split, 0.22, 0.5, pick(paving));
  }
  function leaf(x, y, z, size, dir, color) {
    box(x + dir * size * 0.29, y, z, size * 0.7, size * 0.28, size * 0.42, color, dir * 0.42);
  }
  function flower(x, y, z, s, petals) {
    box(x, y + s * 0.49, z, s * 0.085, s, s * 0.09, 0x4f866a);
    leaf(x, y + s * 0.48, z, s * 0.66, -1, 0x6ca18a);
    leaf(x, y + s * 0.68, z, s * 0.46, 1, 0x8bad77);
    for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      box(x + a * s * 0.18, y + s * 1.02, z + b * s * 0.18, s * 0.28, s * 0.17, s * 0.28, petals);
    }
    box(x, y + s * 1.09, z, s * 0.19, s * 0.16, s * 0.19, 0xffce83);
  }
  flower(-2.55, 0.72, 0.91, 1.18, 0xe78baf);
  flower(-3.15, 0.72, 0.64, 0.8, 0xc677a1);
  const beds = [[-4.2, 0, 1.8, 0.8], [-1.2, 0.39, 1.35, 0.92], [5.9, 0.7, 1.65, 0.75], [-3, 4.4, 2, 1.6], [4.8, 4.8, 1.6, 1.9], [-6.4, -3, 1.9, 1.2]];
  for (const [cx, cz, w, d] of beds) {
    const top = cz < 1.52 ? 0.72 : -0.17;
    for (let j = 0; j < 26; j++) {
      const x = cx + (random() - 0.5) * w, z = cz + (random() - 0.5) * d;
      const s = 0.21 + random() * 0.37;
      if (j % 4 === 0) flower(x, top, z, s, pick([0xc48fc3, 0xf19aad, 0xf0c382]));
      else {
        leaf(x, top + s * 0.23, z, s, -1, pick(greens));
        leaf(x, top + s * 0.32, z, s, 1, pick([0x74a481, 0x5b9080]));
      }
    }
  }
  // Branching mulberries: broad offset masses with smaller sunlit crown facets.
  for (const [x, z, s] of [[-6.7, -2.5, 1.23], [-6.3, -7.4, 0.97], [0.1, -8, 1.06], [8, -4, 1.36], [11, -9, 1], [-10, -8, 1.3]]) {
    const y = z < -5.3 ? 1.47 : 0.72;
    box(x, y + 1.37 * s, z, 0.45 * s, 2.74 * s, 0.46 * s, 0x634e57);
    for (const [dx, dz, dy] of [[-0.89, 0.1, 2.69], [0.71, 0.23, 3.02], [0, -0.61, 3.65]]) {
      box(x + dx * s * 0.48, y + (dy - 0.86) * s, z + dz * s, 0.27 * s, 1.52 * s, 0.31 * s, 0x735862, -dx * 0.6);
      // Make each crown a stepped fan, with gaps between the hanging sprays.
      // Broad masses read across the garden; silver tips and berries read up close.
      const cx = x + dx * s, cy = y + dy * s, cz = z + dz * s;
      for (let i = 0; i < 13; i++) {
        const a = i * 2.40, r = Math.sqrt(i / 13), ox = Math.cos(a) * r, oz = Math.sin(a) * r;
        const px = cx + ox * s, pz = cz + oz * s * .83;
        const py = cy + (.49 - r * .49 + random() * .15) * s;
        const breadth = (.53 + random() * .31) * s;
        box(px, py, pz, breadth, (.32 + r * .12) * s, breadth * .83, pick([0x36606a,0x416e72,0x43797a,0x52817b]));
        box(px - .07*s, py + .20*s, pz, breadth*.70, .14*s, breadth*.61, pick([0x678e83,0x72988c,0x527d78]));
        if (i % 3 === 1) {
          box(px+.14*s,py-.25*s,pz+.14*s,.19*s,.43*s,.19*s,0x315b62);
          box(px+.14*s,py-.46*s,pz+.14*s,.14*s,.16*s,.14*s,0xb58291);
        }
      }
    }
  }
  // Dabs of turf and exposed stone break up the lawn between bigger silhouettes.
  // These use the existing terrace instance batch, not a mesh per leaf.
  for(let i=0;i<480;i++) {
    const x=(random()-.5)*19, z=-4.8+random()*12;
    const pathX=3.4-Math.max(0,z-.6)*.56-.22*Math.sin(z*1.2);
    if(Math.abs(x-pathX)<.9 || (Math.abs(x-2.45)<2.35 && z<-.6)) continue;
    const y=z<1.52?.72:-.17, w=.07+random()*.23;
    box(x,y+.013,z,w,.026,w*.5,pick([0x466c62,0x486f64,0x617e6c,0x688779]),0,random()*.5);
    if(i%6===0)box(x,y+.07,z,.043,.13,.052,0x789273,-.27);
  }
  // A rail behind the beds, with breaks at the trees and the house.
  for (const [x, n] of [[-8.3, 5], [5.5, 4]]) {
    for (let i = 0; i < n; i++) {
      box(x + i * 1.2, 1.26, -3.4, 0.14, 1.08, 0.18, 0x897779);
      if (i < n - 1) for (const h of [1.07, 1.51]) box(x + i * 1.2 + 0.6, h, -3.43, 1.2, 0.11, 0.12, 0x9c8880);
    }
  }
  finish();
}

function lunaMoth(T, scene, batch) {
  const moth = new T.Group();
  moth.name = 'Luna moth';
  moth.userData.destination = 'remix';
  moth.position.set(-2.55, 2.34, 0.97);
  moth.rotation.set(-0.21, 0.16, -0.13);
  scene.add(moth);
  const body = batch(moth, 'Velvet thorax and feathered antennae');
  body.box(0, -0.04, 0, 0.16, 0.56, 0.17, 0xa48e75);
  body.box(0, 0.13, 0.04, 0.24, 0.26, 0.23, 0xffe3ae);
  body.box(0, 0.3, 0.04, 0.17, 0.17, 0.16, 0xe4c996);
  for (const s of [-1, 1]) {
    body.box(s * 0.073, 0.32, 0.13, 0.047, 0.047, 0.036, 0x413348);
    body.box(s * 0.13, 0.46, 0.02, 0.056, 0.28, 0.056, 0xe9ca98, -s * 0.52);
    for (let k = 0; k < 3; k++) body.box(s * (0.13 + k * 0.028), 0.41 + k * 0.055, 0.02, 0.12 - k * 0.018, 0.033, 0.042, 0xf6d6a1, s * 0.22);
  }
  body.finish();
  // Each row is a strip through a thick silk wing. The aubergine costa,
  // jade scales, paired ocelli and trailing hindwings read even at rest.
  const pattern = [
    '        vv', '     vvvaa', '  vvvaaamm', 'vvaaammmmg',
    'aammmoggg ', 'mmmocoggg ', 'mmggoogge ', 'mgggggee  ',
    'mgggeee   ', ' mmmgg    ', ' mmoog    ', ' mmocg    ',
    '  mmgg    ', '   mgg    ', '    mg    ', '    mg    ', '     g    ',
  ];
  const ink = { v: 0x86617c, a: 0xffe1a0, m: 0xc2e8ad, g: 0x85c7ab, e: 0x639c9b, o: 0xc79a72, c: 0x493956 };
  const wings = [-1, 1].map(s => {
    const hinge = new T.Group();
    hinge.position.set(s * 0.07, 0.08, -0.01);
    moth.add(hinge);
    const wing = batch(hinge, 'Luna silk');
    pattern.forEach((row, j) => {
      for (let i = 0; i < row.length;) {
        const key = row[i];
        let end = i + 1;
        while (row[end] === key) end++;
        if (key !== ' ') wing.box(s * (i + end) * 0.056, (5 - j) * 0.084, 0, (end - i) * 0.112, 0.084, key === 'v' ? 0.1 : 0.074, ink[key]);
        i = end;
      }
    });
    wing.finish();
    return hinge;
  });
  function update(_timeSeconds, state) {
    // Host owns playback, reduced motion and tempo. Sampling its clock also
    // makes pause and seeking deterministic; never integrate frame deltas here.
    const t = state?.mothTime ?? 0;
    const fold = 0.56 - 0.49 * Math.cos(t * Math.PI * 2 * 1.35);
    wings[0].rotation.y = fold;
    wings[1].rotation.y = -fold;
  }
  update(0);
  return { anchor: [-2.55, 1.62, 1.06], update };
}

// A single instanced layer grounds the shop and plants without a mobile
// shadow-map pass. Each print stays in world space as the visitor looks around.
function contactShadows(T, scene) {
  const c=document.createElement('canvas'); c.width=c.height=64;
  const ctx=c.getContext('2d'), fade=ctx.createRadialGradient(32,32,3,32,32,32);
  fade.addColorStop(0,'rgba(11,17,30,.62)'); fade.addColorStop(.55,'rgba(16,20,35,.34)');
  fade.addColorStop(1,'rgba(16,20,35,0)'); ctx.fillStyle=fade; ctx.fillRect(0,0,64,64);
  const stamp=new T.CanvasTexture(c); stamp.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({map:stamp,transparent:true,depthWrite:false});
  const prints=[[2.45,.725,-2.24,6.2,5.5],[-6.7,.726,-2.5,4.4,3.0],[8,.726,-4,4.7,3.1],
    [-2.55,.727,.75,1.3,.87],[-1.2,.727,.39,1.8,1.05],[-4.2,.727,0,2.6,1.18],
    [5.9,.727,.67,2.25,1.33],[-3,-.165,4.4,2.7,2.2],[4.8,-.165,4.8,2.3,2.3]];
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,prints.length), pose=new T.Object3D();
  mesh.name='Grounding shadows'; pose.rotation.x=-Math.PI/2;
  prints.forEach(([x,y,z,w,d],i)=>{pose.position.set(x,y,z);pose.scale.set(w,d,1);pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);});
  mesh.raycast=()=>{}; scene.add(mesh);
}

function buildGarden(T, scene, { aspect = 1 } = {}) {
  let seed = 0x45bc039;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const pick = a => a[Math.floor(random() * a.length)];
  const batch = voxelKit(T);
  nightSky(T, scene, batch, random);
  scene.add(new T.HemisphereLight(0xe2e7ff, 0x957490, 1.35));
  const moon = new T.DirectionalLight(0xc9defe, 1.45);
  moon.position.set(-5, 9, 4);
  scene.add(moon);
  garden(scene, batch, random, pick);
  contactShadows(T, scene);
  const editor = workshop(T, scene, batch, pick);
  const { anchor: remix, update } = lunaMoth(T, scene, batch);
  // Frame the span from the left wing to the threshold, not just the door.
  // Pull back in portrait; keep the same garden-level viewing angle.
  const distance = Math.max(10.65, 1.4 + 10.3 / (.849 * aspect));
  const aim = [.34, 2.31, -.6];
  const eye = [.12, 3.08 + (distance - 10.65) * .072, distance];
  return { eye, aim, anchors: { editor, remix },
    targets: { editor: [editor[0],editor[1]+1.08,editor[2]], remix: [-2.55,2.34,.97] }, update };
}
window.NightVisits.buildGarden = buildGarden;
})();
