// The night surveyor's loft. All dimensions and returned anchors are in room space.
// The room stays put on detail routes; the caller owns the lens and focus flight.
(() => {
'use strict';
window.NightVisits.buildStudy = function buildStudy(T, scene, { aspect = 1.6 } = {}) {
  const tall = aspect < 1.02;
  const pi = Math.PI, tau = 2 * pi;
  const root = new T.Group();
  root.name = 'Night surveyor’s loft';
  let seed = 58327;
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const v = a => new T.Vector3(...a);
  const anchors = {}, targets = {};
  const birch = '#b17a4e', oak = '#885333', walnut = '#513124', beam = '#654631';
  const brass = '#cd9f56', aged = '#957042', iron = '#33393a', teal = '#385b59';
  const vellum = '#e7cfaa', gilt = '#ba9862';

  function painted(w, h, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    draw(canvas.getContext('2d'), w, h);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }
  const grain = painted(256, 96, (c, w, h) => {
    c.fillStyle = '#dfd6c8'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) {
      const x = rand() * w - 55, y = rand() * h, l = 5 + rand() ** 2 * 140;
      c.strokeStyle = rand() < .5 ? 'rgba(59,32,17,.15)' : 'rgba(255,249,224,.37)';
      c.lineWidth = .3 + rand(); c.beginPath(); c.moveTo(x, y);
      c.bezierCurveTo(x + l * .4, y - 2, x + l * .6, y + 2, x + l, y); c.stroke();
    }
  });
  const surface = options => new T.MeshStandardMaterial(options);
  const wood = surface({ map: grain, roughness: .78 });
  const matte = surface({ roughness: .91 });
  const metal = surface({ metalness: .48, roughness: .34 });
  const lampSilk = surface({ emissive: '#f3a458', emissiveIntensity: .76, side: T.DoubleSide });
  const lit = new T.MeshBasicMaterial();
  const cube = new T.BoxGeometry(), tube = new T.CylinderGeometry(1, 1, 1, 24);
  const ball = new T.SphereGeometry(1, 20, 12), plane = new T.PlaneGeometry();
  const groups = new Map(), dummy = new T.Object3D();
  function space(parent, x, y, z, yaw = 0, destination) {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = yaw;
    if (destination) g.userData.destination = destination;
    parent.add(g); return g;
  }
  // Batch within a pickable object, never across one: even a brass rivet raycasts
  // through the same destination group as the cabinet it belongs to.
  function part(g, geo, mat, tint, pos, scale, rot = [0, 0, 0]) {
    let owner = g;
    while (owner !== root && !owner.userData.destination) owner = owner.parent;
    g.updateWorldMatrix(true, false);
    dummy.position.set(...pos); dummy.scale.set(...scale); dummy.rotation.set(...rot); dummy.updateMatrix();
    const matrix = owner.matrixWorld.clone().invert().multiply(g.matrixWorld).multiply(dummy.matrix);
    const key = `${owner.id}/${geo.id}/${mat.id}`;
    if (!groups.has(key)) groups.set(key, { owner, geo, mat, pieces: [] });
    groups.get(key).pieces.push([matrix, new T.Color(tint)]);
  }
  const box = (g, x, y, z, w, h, d, tint, mat = wood, rot) => part(g, cube, mat, tint, [x, y, z], [w, h, d], rot);
  const cyl = (g, x, y, z, r, h, tint, mat = metal, rot) => part(g, tube, mat, tint, [x, y, z], [r, h, r], rot);
  const oval = (g, x, y, z, a, b, c, tint, mat = matte) => part(g, ball, mat, tint, [x, y, z], [a, b, c]);
  function rail(g, a, b, width, depth, tint, mat = wood, round = false) {
    const axis = v(b).sub(v(a)), mid = v(a).lerp(v(b), .5);
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.clone().normalize());
    const e = new T.Euler().setFromQuaternion(q);
    part(g, round ? tube : cube, mat, tint, mid.toArray(), [width, axis.length(), depth], [e.x, e.y, e.z]);
  }
  function point(g, x, y, z, color, intensity, reach) {
    const light = new T.PointLight(color, intensity, reach, 2);
    light.position.set(x, y, z); g.add(light);
  }
  function pin(key, g, offset, focus) {
    g.updateWorldMatrix(true, false); anchors[key] = v(offset).applyMatrix4(g.matrixWorld).toArray();
    targets[key] = v(focus).applyMatrix4(g.matrixWorld).toArray();
  }

  // Hand-planed floor, plaster gable and a genuinely open, round-headed window.
  // The ridge, window and entry camera share the room's centerline.
  const back = -3.65, wx = 0, sill = 1.35, spring = 3.04, radius = tall ? 1.03 : 1.24;
  const plaster = '#64706a', ridge = 5.45, eave = 2.85, span = 6.1;
  for (let i = 0; i < 47; i++) {
    const z = back + i * .34;
    const split = -2.8 + (i % 4) * 1.5;
    for (const [a, b] of [[-span, split], [split, span]])
      box(root, (a + b) / 2, -.084, z, b - a - .012, .16, .334, ['#926044', '#996b49', '#835a40'][i % 3]);
  }
  const wall = new T.Shape(); wall.moveTo(-span, 0); wall.lineTo(span, 0); wall.lineTo(span, eave);
  wall.lineTo(0, ridge); wall.lineTo(-span, eave); wall.closePath();
  const hole = new T.Path(); hole.moveTo(wx - radius, sill); hole.lineTo(wx - radius, spring);
  hole.absarc(wx, spring, radius, pi, 0, true); hole.lineTo(wx + radius, sill); hole.closePath();
  wall.holes.push(hole);
  const limewash = painted(128, 128, (c, w, h) => {
    c.fillStyle = '#f1eada'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      c.fillStyle = rand() < .5 ? 'rgba(88,77,62,.075)' : 'rgba(255,252,244,.26)';
      c.fillRect(rand() * w, rand() * h, 1 + rand() * 4, rand() * 2);
    }
  });
  limewash.wrapS = limewash.wrapT = T.RepeatWrapping;
  part(root, new T.ShapeGeometry(wall, 24), surface({ map: limewash, roughness: 1 }), plaster, [0, 0, back], [1, 1, 1]);
  for (const side of [-1, 1]) {
    box(root, side * span, eave / 2, 3.1, .18, eave, 14, plaster, matte);
    const slope = Math.atan2(ridge - eave, span);
    for (let i = 0; i < 15; i++) {
      const x = (i + .5) * span / 15;
      box(root, side * x, ridge - x * Math.tan(slope) + .1, 3, span / 15 / Math.cos(slope) - .006, .18, 14, '#865d44', wood, [0, 0, -side * slope]);
    }
    for (const z of [back + .13, -.8, 2.2, 5.3, 8.3]) {
      rail(root, [side * span, eave - .12, z], [0, ridge - .12, z], .21, .24, beam);
      box(root, side * (span - .06), eave / 2, z, .23, eave, .24, beam);
    }
  }
  box(root, 0, ridge - .22, 3, .24, .26, 14, walnut);
  for (let i = -11; i <= 11; i++) box(root, i * .54, .57, back + .045, .532, 1.14, .08, ['#52625b', '#57645d', '#506059'][(i + 12) % 3], wood);
  box(root, 0, 1.15, back + .11, 12.2, .085, .18, oak);
  const arcGeo = new T.TorusGeometry(radius, .078, 8, 42, pi);
  part(root, arcGeo, wood, birch, [wx, spring, back + .09], [1, 1, 1]);
  for (const s of [-1, 1]) {
    box(root, wx + s * radius, (spring + sill) / 2, back + .09, .15, spring - sill, .19, birch);
    // Casements fold outward, leaving the centre open for the telescope.
    const sash = space(root, wx + s * radius, sill, back, -s * .98);
    for (const y of [.055, .8, spring - sill - .055]) box(sash, -s * radius / 2, y, 0, radius, .064, .077, oak);
    for (const u of [.04, radius - .04]) box(sash, -s * u, (spring - sill) / 2, 0, .066, spring - sill, .077, oak);
  }
  box(root, wx, spring, back + .02, 2 * radius, .08, .11, oak);
  for (let i = 1; i <= 3; i++) {
    const a = i * pi / 4;
    rail(root, [wx, spring, back], [wx + radius * Math.cos(a), spring + radius * Math.sin(a), back], .035, .055, aged);
  }
  box(root, wx, sill - .04, back + .13, radius * 2 + .42, .13, .46, birch);
  box(root, 0, 3.02, -8.4, 19, 10, .04, '#101c2e', lit);
  let updateSky, night, lastLightTime;
  const skyTint = new T.Color('#7896ca');
  // Stars and ridges share a backdrop coordinate system. The window and moon
  // sit in front of it, so a change of viewpoint can't move stars onto terrain.
  {
    const skyY = 2.95, skyHeight = 6.7, skyZ = -8.32, duskEdge = .53;
    const altitude = down => skyY + (.5 - down) * skyHeight;
    const dusk = painted(768, 320, (ctx,w,h) => {
      const wash=ctx.createLinearGradient(0,0,0,h);
      for (const [stop,color] of [[0,'#10182e'],[duskEdge,'#2c3b5a'],[.67,'#62627c'],[.77,'#b58a81'],[.88,'#655971'],[1,'#263544']]) wash.addColorStop(stop,color);
      ctx.fillStyle=wash; ctx.fillRect(0,0,w,h);
      for(let row=0;row<3;row++) {
        ctx.beginPath(); ctx.moveTo(0,h);
        for (let x=0;x<=w;x+=3) {
          const u=x/w;
          ctx.lineTo(x,h*(.75+row*.076+.058*Math.sin(u*17+row*1.9)+.029*Math.cos(u*41+row)+.009*Math.sin(u*130)));
        }
        ctx.lineTo(w,h); ctx.closePath(); ctx.fillStyle=['#655d77','#464c66','#2c3c50'][row]; ctx.fill();
      }
    });
    const skyMaterial = new T.MeshBasicMaterial({map:dusk});
    part(root,plane,skyMaterial,'#ffffff',[wx,skyY,skyZ],[17,skyHeight,1]);
    const bands = [];
    for (let band=0; band<4; band++) {
      const stars=[], colors=[];
      for (let i=0; i<115; i++) {
        const down=rand()*duskEdge;
        stars.push(wx+(rand()-.5)*17,altitude(down),skyZ+.018);
        const fade=T.MathUtils.smoothstep(duskEdge-down,0,.09);
        const color=new T.Color(rand()<.2?'#ffdec4':'#dae7ff').multiplyScalar((.45+.5*rand())*fade);
        colors.push(color.r,color.g,color.b);
      }
      const sky=new T.BufferGeometry();
      sky.setAttribute('position',new T.Float32BufferAttribute(stars,3));
      sky.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      const mat=new T.PointsMaterial({vertexColors:true,size:.018+band*.002,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false});
      root.add(new T.Points(sky,mat)); bands.push(mat);
    }
    const lunar = new T.Mesh(new T.SphereGeometry(.18,32,20), surface({color:'#aabac5',emissive:'#fff0cd',emissiveIntensity:.78,roughness:1}));
    lunar.position.set(wx+.73,3.53,-6.8); root.add(lunar);
    const halo=painted(128,128,(c,w,h)=>{
      const glow=c.createRadialGradient(64,64,0,64,64,64);
      for(const [r,a] of [[0,.48],[.27,.34],[.46,.13],[.75,.035],[1,0]]) glow.addColorStop(r,`rgba(232,221,204,${a})`);
      c.fillStyle=glow;c.fillRect(0,0,w,h);
    });
    part(root,plane,new T.MeshBasicMaterial({map:halo,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),'#ffffff',[lunar.position.x,lunar.position.y,-7.02],[1.22,1.22,1]);

    const streak=painted(128,16,(c,w,h)=>{
      const trail=c.createLinearGradient(0,0,w,0);
      trail.addColorStop(0,'rgba(166,197,255,0)'); trail.addColorStop(.80,'rgba(212,226,255,.48)'); trail.addColorStop(1,'#fff3d7');
      c.fillStyle=trail;c.beginPath();c.moveTo(0,h/2);c.lineTo(w-4,5);c.quadraticCurveTo(w+2,h/2,w-4,11);c.closePath();c.fill();
    });
    const meteor=new T.Mesh(plane,new T.MeshBasicMaterial({map:streak,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
    meteor.scale.set(.67,.055,1); meteor.rotation.z=-.30; meteor.visible=false; root.add(meteor);
    let start;
    updateSky=(time,{motion})=>{
      skyMaterial.color.setRGB(1,1,1).lerp(skyTint,night);
      for(let i=0;i<bands.length;i++) bands[i].opacity=.78+.12*Math.sin(time*(.9+i*.23)+i*2.4);
      if(start===undefined) start=time+9;
      if(time>start+1.15) start=time+19+rand()*14;
      const phase=(time-start)/1.15;
      meteor.visible=motion && phase>=0 && phase<=1;
      if(meteor.visible){
        meteor.position.set(wx-1.38+phase*2.15,4.23-phase*.67,skyZ+.035);
        meteor.material.opacity=.88*Math.sin(pi*phase);
      }
    };
    // Hang the linen roll clear of the left window trim.
    const chart = painted(240,300,(ctx,w,h)=>{
      ctx.fillStyle='#334c49';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#91a490';ctx.lineWidth=1.4;ctx.strokeRect(8,8,w-16,h-16);
      ctx.fillStyle='#eedcb1';ctx.font='16px Georgia';ctx.textAlign='center';ctx.fillText('NORTHERN SKY',w/2,36);
      ctx.save();ctx.translate(w/2,151);ctx.strokeStyle='#718881';
      for(const r of [27,55,80]){ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.stroke();}
      const points=[[-65,19],[-45,-8],[-16,-17],[3,-48],[33,-42],[44,-10],[12,-5]];
      ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle='#dec798';ctx.stroke();
      for(const [x,y] of points){ctx.beginPath();ctx.arc(x,y,3,0,tau);ctx.fill();}ctx.restore();
      ctx.font='italic 13px Georgia';ctx.fillText('Observation plate  ·  I',w/2,268);
    });
    const chartX=wx-radius-.83, chartY=2.71;
    part(root,plane,surface({map:chart}),'#ffffff',[chartX,chartY,back+.13],[.70,.88,1]);
    for (const dy of [-.45,.45]) box(root,chartX,chartY+dy,back+.15,.78,.045,.057,birch);
  }

  // Kilim under the writing furniture; the borders are woven, not floating trim.
  const rug = painted(384, 256, (c, w, h) => {
    for (const [inset, color] of [[0, '#7d5146'], [5, '#283f42'], [9, '#aa865a'], [12, '#5c3e37'], [25, '#a57a52'], [29, '#345253']]) {
      c.fillStyle = color; c.fillRect(inset, inset, w - inset * 2, h - inset * 2);
    }
    function diamond(x, y, r, fill) {
      c.fillStyle = fill; c.beginPath(); c.moveTo(x - r, y); c.lineTo(x, y - r * .87);
      c.lineTo(x + r, y); c.lineTo(x, y + r * .87); c.closePath(); c.fill();
    }
    for (let y = 51; y < 230; y += 39) for (let x = 54; x < 346; x += 46) {
      diamond(x, y, 16, '#9f7859'); diamond(x, y, 10, '#744a3d'); diamond(x, y, 4, '#c7a370');
    }
    for (let y = 0; y < h; y += 2) { c.fillStyle = 'rgba(25,19,17,.14)'; c.fillRect(0, y, w, .65); }
  });
  part(root, plane, surface({ map: rug }), '#ffffff', [0, .003, .7], [tall ? 4.2 : 7.2, 3.8, 1], [-pi / 2, 0, 0]);
  const stain = painted(64, 64, (c) => {
    const grad = c.createRadialGradient(32, 32, 2, 32, 32, 31);
    grad.addColorStop(0, 'rgba(28,16,16,.55)'); grad.addColorStop(.59, 'rgba(28,16,16,.27)');
    grad.addColorStop(1, 'rgba(28,16,16,0)'); c.fillStyle = grad; c.fillRect(0, 0, 64, 64);
  });
  const shade = new T.MeshBasicMaterial({ map: stain, transparent: true, depthWrite: false });
  const shadow = (g, x, y, z, w, d) => part(g, plane, shade, '#ffffff', [x, y, z], [w, d, 1], [-pi / 2, 0, 0]);

  function desk(g, w, d, h, drawers = 2) {
    shadow(g, 0, .01, .03, w + .8, d + .75);
    box(g, 0, h - .085, 0, w - .08, .13, d - .07, walnut);
    box(g, 0, h - .038, 0, w, .076, d, birch);
    box(g, 0, h - .2, 0, w - .15, .23, d - .13, walnut);
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      const x = s * (w / 2 - .13), z = t * (d / 2 - .13);
      box(g, x, h / 2 - .04, z, .125, h - .08, .125, oak);
      box(g, x, .08, z, .14, .08, .14, aged, metal);
    }
    for (let i = 0; i < drawers; i++) {
      const dw = (w - .32) / drawers, x = (i + .5 - drawers / 2) * dw;
      box(g, x, h - .195, d / 2 - .043, dw - .025, .175, .063, oak);
      oval(g, x, h - .19, d / 2 + .015, .058, .027, .028, brass, metal);
    }
  }
  function lamp(g, x, y, z, scale = 1) {
    const l = space(g, x, y, z); l.scale.setScalar(scale);
    cyl(l, 0, .045, 0, .235, .09, aged);
    oval(l, 0, .10, 0, .17, .095, .17, teal, metal);
    cyl(l, 0, .44, 0, .036, .67, brass);
    oval(l, 0, .28, 0, .091, .13, .091, aged, metal);
    const r1 = .385, r2 = .20, y1 = .67, y2 = 1.01;
    // Pressed silk folds catch light on alternating faces; a scalloped hem
    // breaks the silhouette even when the shade is only a few pixels wide.
    const shadeGeo = new T.CylinderGeometry(r2, r1, y2 - y1, 64, 3, true);
    const pos = shadeGeo.attributes.position;
    for (let i=0;i<pos.count;i++) {
      const x=pos.getX(i), z=pos.getZ(i), y=pos.getY(i), a=Math.atan2(x,z);
      const crease=(1-Math.cos(16*a))*.5, hem=.5-y/(y2-y1);
      const offset=1+.082*crease*hem;
      pos.setXYZ(i,x*offset,y-.033*crease*hem**3,z*offset);
    }
    shadeGeo.computeVertexNormals();
    part(l, shadeGeo, lampSilk, '#e4b476', [0, (y1 + y2) / 2, 0], [1, 1, 1]);
    for (const [r, yy] of [[r1, y1], [r2, y2]]) cyl(l, 0, yy, 0, r + .007, .024, aged);
    for (let i = 0; i < 12; i++) {
      const sn = Math.sin(i * tau / 12), cs = Math.cos(i * tau / 12);
      rail(l, [r1 * sn, y1, r1 * cs], [r2 * sn, y2, r2 * cs], .008, .008, aged, metal, true);
    }
    oval(l, 0, 1.055, 0, .03, .048, .03, brass, metal);
    point(l, 0, .60, .045, '#ffcc90', 9 * scale * scale, 6);
  }

  function scope(x, z) {
    const g = space(root, x, 0, z, 0, 'explore');
    const tripod = space(g, 0, 0, 0);
    tripod.scale.y = .75;
    for (const a of [.25, 2.35, 4.44]) {
      const sx = Math.sin(a), sz = Math.cos(a);
      rail(tripod, [sx * .11, 1.55, sz * .11], [sx * .64, .06, sz * .64], .103, .091, birch);
      rail(tripod, [0, .81, 0], [sx * .39, .73, sz * .39], .026, .022, aged, metal);
      cyl(tripod, sx * .64, .057, sz * .64, .061, .106, aged);
    }
    shadow(g, 0, .012, .02, 1.65, 1.15);
    cyl(tripod, 0, 1.54, 0, .19, .13, aged); cyl(tripod, 0, 1.72, 0, .067, .27, brass);
    oval(tripod, 0, 1.86, 0, .13, .13, .13, aged, metal);
    const axis = v([.55, .55, -.75]).normalize(), center = v([0, 1.97 * tripod.scale.y, 0]);
    const end = t => center.clone().addScaledVector(axis, t).toArray();
    const barrel = (a, b, r, color, mat = metal) => rail(g, end(a), end(b), r, r, color, mat, true);
    barrel(-.98, -.52, .073, aged); barrel(-1, -.89, .098, iron);
    barrel(-.56, .60, .145, '#537273'); barrel(.56, .95, .177, brass);
    for (const a of [-.58, -.39, -.08, .38, .89]) barrel(a, a + .05, a > .8 ? .185 : .154, brass);
    barrel(.948, .955, .15, '#334856');
    pin('explore', tripod, tall ? [.14, 3.1, -.4] : [0, 1.18, .36], [0, 1.97, 0]);
  }
  scope(wx-radius*.67, -2.08);

  function books(g, x, y, z, n) {
    for (let i = 0; i < n; i++) {
      const w = .12 + rand() * .07, h = .38 + rand() * .35;
      const color = [teal, '#75443d', '#91694c', '#41505c'][i % 4];
      box(g, x + w / 2, y + h / 2, z, w - .016, h, .29, color, matte);
      for (const f of [.16, .76, .83]) box(g, x + w / 2, y + h * f, z + .15, w - .034, .014, .009, gilt, metal);
      x += w;
    }
  }
  for (const side of [-1, 1]) {
    const x = side * (side < 0 ? 4.66 : 3.72), g = space(root, x, 0, back + .34);
    for (const y of [1.42, 2.34]) {
      box(g, 0, y, 0, 1.93, .11, .52, birch); books(g, -.81, y + .055, .015, 8);
      for (const s of [-.66, .66]) rail(g, [s, y - .32, -.19], [s, y - .055, .18], .07, .07, oak);
    }
  }
  const rightStationX = wx + radius + (tall ? .61 : 1.23);
  const bench = space(root, wx - radius - (tall ? 1.08 : 1.60), 0, back + 1.22, .13);
  const bw = tall ? 1.60 : 2.82, bh = 1.18;
  desk(bench, bw, .94, bh);

  // An upholstered swivel stool tucks into the knee space. Leave the floor
  // between this seat and the tripod quiet for the destination captions.
  const stool = space(bench, bw * .22, 0, .38);
  for (let i = 0; i < 3; i++) {
    const a = .3 + i * tau / 3, sn = Math.sin(a), cs = Math.cos(a);
    rail(stool, [sn * .23, .02, cs * .23], [sn * .14, .45, cs * .14], .056, .056, oak);
  }
  cyl(stool, 0, .435, 0, .25, .055, walnut, wood);
  oval(stool, 0, .49, 0, .275, .068, .275, '#72504a');

  // Counterweighted enamel task light, distinct from the silk reading lamp.
  const task = space(bench, -bw / 2 + .26, bh, -.20);
  cyl(task, 0, .035, 0, .15, .07, aged);
  rail(task, [0, .055, 0], [-.15, .47, -.02], .029, .029, brass, metal, true);
  rail(task, [-.15, .47, -.02], [.17, .71, .012], .025, .025, brass, metal, true);
  for (const [x, y] of [[0, .07], [-.15, .47], [.17, .71]]) oval(task, x, y, 0, .049, .049, .049, aged, metal);
  const hood = space(task, .18, .64, .01); hood.rotation.z = .27;
  part(hood, new T.LatheGeometry([[.18, -.095], [.177, -.07], [.14, -.01], [.11, .06], [.048, .095]].map(p => new T.Vector2(...p)), 24), metal, teal, [0, 0, 0], [1, 1, 1]);
  cyl(hood, 0, -.094, 0, .179, .014, gilt); cyl(hood, 0, -.104, 0, .166, .01, '#ffd496', lit);
  point(hood, 0, -.14, 0, '#ffbf78', 6.3, 5.5);

  // A wall-mounted astrolabe: toothed altitude scale, pierced rete and alidade.
  const instrument = space(root, rightStationX, 2.67, back + .15);
  const ring = (r, width, z, tint) => part(instrument, new T.TorusGeometry(r, width, 6, 48), metal, tint, [0, 0, z], [1, 1, 1]);
  cyl(instrument, 0, 0, 0, .396, .056, '#47463a', metal, [pi / 2, 0, 0]);
  ring(.383, .026, .034, brass); ring(.306, .012, .04, aged); ring(.182, .009, .045, gilt);
  for (let i = 0; i < 40; i++) {
    const a = i * tau / 40; box(instrument, .346 * Math.sin(a), .346 * Math.cos(a), .037, .008, i % 5 ? .027 : .053, .009, gilt, metal, [0, 0, -a]);
  }
  rail(instrument, [-.26, -.15, .058], [.26, .15, .058], .037, .012, brass, metal);
  oval(instrument, 0, 0, .067, .03, .03, .015, brass, metal);
  box(instrument, 0, .44, 0, .08, .11, .04, aged, metal);
  part(instrument, new T.TorusGeometry(.071, .012, 6, 20), metal, brass, [0, .528, 0], [1, 1, 1]);

  // Two pieces of writing furniture: ordinary supports, not oversized hit boxes.
  const fw = tall ? 2.42 : 3.26;
  const writing = space(root, tall ? .05 : 1.75, 0, tall ? 2.65 : 1.39, -.10);
  const top = tall ? .77 : .99;
  desk(writing, fw, 1.13, top);
  const ink = painted(512, 320, (c, w, h) => {
    c.fillStyle = '#ead5b1'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 7500; i++) { c.fillStyle = rand() < .5 ? '#ddc8a6' : '#f1dfbd'; c.fillRect(rand() * w, rand() * h, rand() * 2 + 1, 1); }
    c.strokeStyle = '#9a7952'; c.lineWidth = 2; c.strokeRect(14, 12, 484, 296);
    c.fillStyle = '#553f36'; c.font = 'italic 24px Georgia, serif'; c.fillText('Nocturnal observations', 28, 48);
    c.font = '12px Georgia, serif'; c.fillText('FIELD BOOK     /     VII', 30, 70);
    c.save(); c.translate(369, 165); c.strokeStyle = '#826a56';
    for (const r of [77, 68, 43]) { c.beginPath(); c.arc(0, 0, r, 0, tau); c.stroke(); }
    for (let i = 0; i < 32; i++) { c.rotate(tau / 32); c.fillRect(-.8, -76, 1.6, i % 4 ? 4 : 9); }
    c.beginPath(); c.ellipse(0, 0, 28, 70, -.57, 0, tau); c.stroke(); c.restore();
    for (let row = 0; row < 12; row++) {
      c.beginPath(); const y = 103 + row * 14; c.moveTo(30, y);
      const length = 100 + rand() * 103;
      for (let x = 32; x < length + 30; x += 3) c.lineTo(x, y - rand() * 3.8);
      c.lineWidth = 1.1; c.stroke();
    }
  });
  // Curved leaves rise from the sewn gutter. A single UV spread crosses the two leaves.
  {
    const key = 'personal', g = space(bench, tall ? .19 : .04, bh, 0, -.08, key);
    const w = tall ? .90 : 1.18, d = .77;
    g.rotation.x = .095;
    g.position.y += .052;
    box(g, 0, .035, 0, w + .08, .07, d + .07, '#824336', matte);
    const sheet = new T.PlaneGeometry(w, d, 32, 2); sheet.rotateX(-pi / 2);
    const p = sheet.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = Math.abs(p.getX(i)) / (w / 2);
      p.setY(i, .095 + .065 * Math.sin(pi * u) + .012 * u);
    }
    sheet.computeVertexNormals(); part(g, sheet, surface({ map: ink }), '#ffffff', [0, 0, 0], [1, 1, 1]);
    for (const s of [-1, 1]) box(g, s * w / 4, .085, 0, w / 2 - .008, .032, d, vellum, matte);
    box(g, .065, .12, d * .42, .045, .008, .23, '#863b35', matte);
    pin(key, g, [0, .015, d / 2 + .035], [0,.095,0]);
  }

  {
    const paper = space(writing, -fw * .25, top + .012, .06, .13, 'resume');
    const w = tall ? .72 : .93, d = .86;
    box(paper, -.015, .014, -.02, w, .027, d, '#d4b590', matte, [0, -.04, 0]);
    const letter = painted(224, 300, (c, w, h) => {
      c.fillStyle = '#f0e0c2'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#775034'; c.fillRect(20, 22, 4, 38); c.font = '23px Georgia, serif'; c.fillText('Curriculum vitæ', 32, 49);
      c.fillRect(21, 73, w - 42, 1); c.fillStyle = '#605653';
      for (let j = 0; j < 3; j++) {
        const y = 92 + 61 * j; c.fillRect(24, y, 49, 4);
        for (let i = 0; i < 5; i++) c.fillRect(78, y + 8 * i, 75 + rand() * 48, 1.6);
      }
      c.font = 'italic 16px Georgia'; c.fillText('J. Zeng', 131, 275);
    });
    part(paper, plane, surface({ map: letter }), '#ffffff', [0, .031, .013], [w, d, 1], [-pi / 2, 0, 0]);
    pin('resume', paper, [0, .012, d / 2], [0,.031,0]);
  }
  lamp(writing, fw / 2 - .32, top, -.32, .77);

  // Valve radio, with a slatted speaker grille, illuminated tuning scale and aerial.
  {
    const stand = space(root, rightStationX, 0, -2.04, -.055);
    desk(stand, 1.25, .78, 1.12, 1);
    const r = space(stand, 0, 1.12, 0, 0, 'contact');
    // Bent walnut shoulders and an inset sunburst speaker. The same profile
    // forms the veneered case, brass reveal and dark cloth without stacked boxes.
    function crown(w, shoulder, rise, depth, z, tint, mat) {
      const s = new T.Shape(); s.moveTo(-w,.08); s.lineTo(w,.08); s.lineTo(w,shoulder);
      s.bezierCurveTo(w,shoulder+rise*.60,w*.65,shoulder+rise,0,shoulder+rise);
      s.bezierCurveTo(-w*.65,shoulder+rise,-w,shoulder+rise*.60,-w,shoulder); s.closePath();
      const geo = new T.ExtrudeGeometry(s,{depth,curveSegments:12,bevelThickness:.012,bevelSize:.012,bevelSegments:2});
      part(r,geo,mat,tint,[0,0,z],[1,1,1]);
    }
    crown(.52,.58,.32,.39,-.20,oak,wood);
    crown(.47,.56,.29,.025,.198,gilt,metal);
    crown(.456,.553,.28,.019,.235,'#533c31',wood);
    const cloth = painted(64,64,(c,w,h) => {
      c.fillStyle='#544d40'; c.fillRect(0,0,w,h);
      c.fillStyle='#a28a65'; for(let x=0;x<w;x+=4)c.fillRect(x,0,1.4,h);
      c.fillStyle='rgba(25,22,21,.55)'; for(let y=0;y<h;y+=3)c.fillRect(0,y,w,1.2);
    });
    cloth.wrapS=cloth.wrapT=T.RepeatWrapping; cloth.repeat.set(3,3);
    crown(.416,.545,.242,.012,.267,'#f2d9b1',surface({map:cloth,roughness:.96}));
    for(let i=-3;i<=3;i++) {
      const a=i*.47;
      rail(r,[Math.sin(a)*.08,.46+Math.cos(a)*.04,.302],
        [Math.sin(a)*.414,.54+Math.cos(a)*.23,.302],.028,.019,birch);
    }
    box(r,0,.256,.295,.88,.35,.045,walnut);
    const dial=painted(256,52,(c,w,h)=>{
      c.fillStyle='#eac487'; c.fillRect(0,0,w,h); c.fillStyle='#584334';
      for(let i=0;i<46;i++)c.fillRect(12+i*5,7,1,i%5?7:13);
      c.font='bold 13px Georgia'; c.textAlign='center';
      for (let i=0;i<5;i++)c.fillText(String(60+i*20),24+i*51,40);
      c.fillStyle='#a04432'; c.fillRect(159,3,3,43);
    });
    box(r,0,.342,.329,.69,.128,.022,aged,metal);
    part(r,plane,new T.MeshBasicMaterial({map:dial}),'#ffffff',[0,.342,.343],[.65,.098,1]);
    for (const x of [-.29,.29]) {
      cyl(r,x,.174,.337,.078,.045,gilt,metal,[pi/2,0,0]);
      cyl(r,x,.174,.378,.059,.060,'#3c342d',matte,[pi/2,0,0]);
      box(r,x,.202,.410,.009,.028,.006,gilt,metal);
    }
    for (const [w,y,d] of [[1.08,.081,.47],[1.13,.041,.49]]) box(r,0,y,0,w,.044,d,walnut);
    rail(r, [.36,.72,-.08], [.60,1.21,-.14], .012,.012,aged,metal,true);
    pin('contact', r, [0, .025, .22], [0,.45,.30]);
  }

  // One distant source models the dominant window light. Change its spectrum,
  // not its direction, so both moods and every camera pose share a shadow map.
  const duskColor = new T.Color('#ffcf9d'), moonColor = new T.Color('#aecfff');
  const outside = new T.DirectionalLight(duskColor, 3.6);
  outside.position.set(wx+1.6, 6.2, back-5); outside.target.position.set(wx-.7, .1, 1.2);
  root.add(outside, outside.target);
  outside.castShadow = true;
  Object.assign(outside.shadow.camera,{left:-7,right:7,top:6,bottom:-6,near:.5,far:25});
  outside.shadow.camera.updateProjectionMatrix(); outside.shadow.mapSize.set(1024,1024);
  outside.shadow.normalBias = .018; outside.shadow.bias = -.00025;
  outside.shadow.autoUpdate = false; outside.shadow.needsUpdate = true;
  // Cheap approximation of window and lamplight reflected from plaster and wood.
  const reflected = new T.AmbientLight('#ead4bd', .48); root.add(reflected);
  const reflectedDusk = reflected.color.clone(), reflectedMoon = new T.Color('#bac7da');
  function update(time,state) {
    const target = Number(state.moonlit);
    if (night === undefined || !state.motion) night = target;
    else night = T.MathUtils.damp(night,target,6,time-lastLightTime);
    lastLightTime = time;
    outside.color.copy(duskColor).lerp(moonColor,night); outside.intensity = 3.6 - 2.25*night;
    reflected.color.copy(reflectedDusk).lerp(reflectedMoon,night); reflected.intensity = .48 - .26*night;
    updateSky(time,state);
  }
  for (const { owner, geo, mat, pieces } of groups.values()) {
    const mesh = new T.InstancedMesh(geo, mat, pieces.length);
    mesh.castShadow = mesh.receiveShadow = !!mat.isMeshStandardMaterial;
    if (mat === shade) mesh.raycast = () => {};
    pieces.forEach(([matrix, color], i) => { mesh.setMatrixAt(i, matrix); mesh.setColorAt(i, color); });
    owner.add(mesh);
  }
  scene.add(root);

  const distance = tall ? Math.max(7.7, 4.12 / (.849 * Math.max(.2, aspect))) : Math.max(5.3, 7.55 / (.849 * aspect));
  return { eye: [wx, tall ? 3.34 : 2.85, distance + .7], aim: [wx, tall ? 1.68 : 1.96, -.85], anchors, targets, update };
};
})();
