(() => {
'use strict';
// Observatory scenes. Framing assumes the host's 46-degree vertical FoV.
// All light levels are authored for Three's default NoToneMapping / sRGB output.
const TAU = 2 * Math.PI;
const HALF_FOV = Math.tan(23 * Math.PI / 180);
const mix = (a, b, t) => a + (b - a) * t;
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => x * x * (3 - 2 * x);
const ramp = (a, b, x) => ease(clamp((x - a) / (b - a)));

function random(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
}

// Periodic value noise, sampled on a sphere for seamless seas, cloud decks and regolith.
function noiseField(seed) {
  const rng = random(seed);
  const table = Float32Array.from({ length: 32768 }, rng);
  const at = (x, y, z) => table[(x & 31) | ((y & 31) << 5) | ((z & 31) << 10)];
  function noise(x, y, z) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
    const u = ease(x - i), v = ease(y - j), w = ease(z - k);
    return mix(mix(mix(at(i,j,k), at(i+1,j,k), u), mix(at(i,j+1,k), at(i+1,j+1,k), u), v),
      mix(mix(at(i,j,k+1), at(i+1,j,k+1), u), mix(at(i,j+1,k+1), at(i+1,j+1,k+1), u), v), w);
  }
  function fbm(x, y, z) {
    return .53 * noise(x,y,z) + .27 * noise(x*2.03+7,y*2.03,z*2.03) +
      .14 * noise(x*4.13,y*4.13+5,z*4.13) + .06 * noise(x*8.21,y*8.21,z*8.21+3);
  }
  return { noise, fbm };
}

function texture(T, bytes, w, h, srgb = false) {
  const map = new T.DataTexture(bytes, w, h, T.RGBAFormat);
  if (srgb) map.colorSpace = T.SRGBColorSpace;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

function starStamp(T) {
  const w = 32, bytes = new Uint8Array(w*w*4);
  for (let i = 0; i < w*w; i++) {
    const x = ((i % w + .5) / w - .5) * 2, y = ((Math.floor(i/w) + .5) / w - .5) * 2;
    const rr = x*x + y*y;
    bytes.set([255,255,255,255 * (Math.exp(-rr*7) + .07*Math.exp(-rr*2)) * clamp(1-rr)], i*4);
  }
  return texture(T, bytes, w, w);
}

function stars(T, parent, coords, colors, size, stamp, opacity) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const mat = new T.PointsMaterial({ map: stamp, size, opacity, vertexColors: true,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  const points = new T.Points(geo, mat);
  points.raycast = () => {}; // Do not let dust or background stars intercept a destination tap.
  parent.add(points);
  return points;
}

function starfield(T, scene, aspect, travel, stamp, rng) {
  const palette = ['#b1c5e8','#f2dfc9','#8faacb','#d7dfed','#dbc9b8'].map(c => new T.Color(c));
  for (let layer = 0; layer < 3; layer++) {
    const positions = [], colors = [];
    const count = Math.ceil((aspect + travel / 38) * [540,140,17][layer]);
    for (let i = 0; i < count; i++) {
      const z = -16-rng()*48, h = (16-z)*HALF_FOV*1.18;
      positions.push(rng()*(2*h*aspect+travel)-h*aspect, (rng()*2-1)*h, z);
      const color = palette[Math.floor(rng()*palette.length)], k = .3+.7*rng();
      colors.push(color.r*k, color.g*k, color.b*k);
    }
    stars(T, scene, positions, colors, [.29,.48,.72][layer], stamp, [.77,.91,1][layer]);
  }
}

// The disk is a diffuse stellar population with lanes cut OUT of it. Resolved
// associations follow the same pitch angle but have height above/below the disk.
const winding = r => .45 + 2.8*Math.log(1+5*r);
function galaxy(T, radius, stamp, rng) {
  const root = new T.Group(), disk = new T.Group();
  root.rotation.order = 'ZXY';
  root.rotation.set(1.30, 0, .70, 'ZXY');
  root.scale.setScalar(radius);
  root.add(disk);
  const { fbm } = noiseField(7182);
  const w = 512, pixels = new Uint8Array(w*w*4);
  for (let j=0; j<w; j++) for (let i=0; i<w; i++) {
    const x = (i+.5)*2/w-1, y = (j+.5)*2/w-1, r = Math.hypot(x,y);
    // An old ivory bulge, a broken blue outer ring and several dusty lanes.
    // The extinction pattern cuts across the light, not just the spiral arms.
    const grain=fbm(x*55,y*55,9), clouds=fbm(x*12,y*12,3), angle=Math.atan2(y,x);
    const phase=2*(angle-winding(r))+(clouds-.5)*2;
    const arm=(.5+.5*Math.cos(phase))**3;
    const band=r+.044*Math.sin(angle*2+.7)+.033*Math.sin(angle+3*r)+.065*(clouds-.5)+.020*(grain-.5);
    const ridge=(c,w)=>Math.exp(-((band-c)**2)/(w*w));
    const lane=(ridge(.18,.014)+ridge(.30,.019)+ridge(.48,.027)+ridge(.64,.029));
    const extinction=1-Math.min(.68,lane*(.13+.90*clouds)*(.45+.55*arm))*ramp(.05,.18,r);
    const edge=1-ramp(.66,1,r), knots=(.42+1.2*clouds)*(.6+.83*grain);
    const disc=edge*knots*(.33+.49*arm)*Math.exp(-1.68*r);
    const halo=Math.exp(-5.3*r), core=Math.exp(-17*r);
    const ring=(ridge(.52,.095)+.65*ridge(.69,.10))*clouds*grain;
    const rgb=[(disc*.63+halo*.72+core*.92+ring*.22)*extinction,
      (disc*.64+halo*.55+core*.86+ring*.30)*extinction,
      (disc*.79+halo*.39+core*.75+ring*.52)*extinction];
    for (let c=0; c<3; c++) pixels[(j*w+i)*4+c] = 255*clamp(rgb[c]);
    pixels[(j*w+i)*4+3] = 255;
  }
  const body = new T.Mesh(new T.CircleGeometry(1,64), new T.MeshBasicMaterial({
    map: texture(T,pixels,w,w,true), side: T.DoubleSide, blending: T.AdditiveBlending,
    transparent: true, opacity: .64, depthWrite: false }));
  disk.add(body);
  for (let tier=0; tier<2; tier++) {
    const pos=[], col=[];
    for (let i=0,n=tier ? 1100 : 11000; i<n; i++) {
      const r = Math.sqrt(rng()) * .97, spread = rng()+rng()+rng()-1.5;
      const a = winding(r) + Math.PI*(rng()<.5 ? 0 : 1) + spread*(.45+.18/(r+.1)) + (rng()<.18 ? rng()*TAU : 0);
      const x = r*Math.cos(a), y = r*Math.sin(a);
      pos.push(x, y, (rng()+rng()-1)*(.09*(1-r)+.012));
      const k = (.24+.75*rng())*(1-.84*ramp(.56,1,r));
      const blue = ramp(.1,.68,r) * (.46+.54*rng());
      const pink = blue>.45 && rng()<.13;
      col.push(k*mix(1,pink ? .99 : .48,blue), k*mix(.66,pink ? .36 : .7,blue), k*mix(.32,.99,blue));
    }
    stars(T,disk,pos,col,radius*(tier ? .014 : .0075),stamp,tier ? .62 : .40);
  }
  return {root, disk};
}

// Bake land, gloss and translucent cloud coverage once. The cloud shell sits
// just above the coast so its silhouette stays separate at the limb.
function climate(T) {
  const w=512, h=w/2;
  const surface = new Uint8Array(w*h*4), relief = new Uint8Array(w*h*4), clouds = new Uint8Array(w*h*4);
  const {noise, fbm} = noiseField(51427);
  const lng = Array.from({length:w}, (_,i) => [(Math.cos(TAU*(i+.5)/w)), Math.sin(TAU*(i+.5)/w)]);
  for (let j=0;j<h;j++) {
    const lat = Math.PI*((j+.5)/h-.5), y=Math.sin(lat), ring=Math.cos(lat);
    for (let i=0;i<w;i++) {
      const x = -lng[i][0]*ring, z = lng[i][1]*ring;
      const twist = noise(x*3+7,y*3,z*3)-.5;
      const plate = fbm(x*2.7+twist,y*2.7,z*2.7+4) + .038*(noise(x*56,y*56,z*56)-.5);
      const land = ramp(.535,.55,plate), shelf = ramp(.46,.54,plate);
      const crags = Math.abs(fbm(x*13,y*13,z*13)-.5)*2.4;
      const ice = ramp(.85,.99,Math.abs(y) + twist*.11);
      // Latitude shears the cloud field; fine filaments wrap around large weather systems.
      const curl = 2.6*noise(x*2,y*3,z*2) + .8*Math.sin(y*5);
      const weather = fbm(x*5+curl,y*9+1.65*twist,z*5-curl);
      const wisps = noise(x*29+curl*4,y*52,z*29);
      const cloud = ramp(.46,.73,weather+.075*(wisps-.5))*(.79+.19*wisps);
      const shade = .96+.08*crags;
      const rocky = [39+crags*105,88+crags*78,76+crags*68];
      const lagoon = shelf**3;
      const sea = [9+20*lagoon,38+95*lagoon,104+65*lagoon];
      const beach = ramp(.526,.538,plate)*(1-ramp(.542,.558,plate));
      const off=(j*w+i)*4;
      for (let c=0;c<3;c++) {
        const bed = mix(mix(sea[c],rocky[c],land)*shade,186+10*c,ice);
        surface[off+c] = mix(bed,[181,165,123][c],beach*.64);
        clouds[off+c] = 185 + 35*wisps + c*8;
      }
      clouds[off+3]=Math.round(255*cloud);
      surface[off+3]=relief[off+3]=255;
      // The red channel is used by three's Phong specularMap.
      relief[off]=Math.round(255*(1-land)*(1-ice));
      relief[off+1]=relief[off+2]=relief[off];
    }
  }
  const map=texture(T,surface,w,h,true), gloss=texture(T,relief,w,h);
  const weatherMap=texture(T,clouds,w,h,true);
  map.wrapS=gloss.wrapS=weatherMap.wrapS=T.RepeatWrapping;
  return {map, specularMap:gloss, weatherMap};
}

function planet(T, radius, sun) {
  const root=new T.Group(), globe=new T.SphereGeometry(radius,64,40);
  const {map,specularMap,weatherMap}=climate(T);
  const land=new T.Mesh(globe,new T.MeshPhongMaterial({ map,specularMap,
    specular: 0x526575, shininess: 33 }));
  land.rotation.set(.08,-.55,.20);
  const clouds=new T.Mesh(globe,new T.MeshLambertMaterial({map:weatherMap,transparent:true,depthWrite:false,opacity:.91}));
  clouds.scale.setScalar(1.009); clouds.rotation.copy(land.rotation);
  root.add(land,clouds);
  // A thin air column inside the limb plus a separate back-face shell OUTSIDE
  // the horizon. Its scattering fades towards the night side, not a neon ring.
  const vertexShader=`varying vec3 n; varying vec3 v;
    void main(){vec4 mv=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal;
    v=-mv.xyz; gl_Position=projectionMatrix*mv;}`;
  for (const outer of [false,true]) {
    const air=new T.ShaderMaterial({ side:outer ? T.BackSide : T.FrontSide,
      transparent:true, depthWrite:false, blending:T.AdditiveBlending,
      uniforms:{sun:{value:sun}}, vertexShader,
      fragmentShader:`uniform vec3 sun; varying vec3 n; varying vec3 v;
      void main(){ vec3 N=normalize(n); float mu=dot(N,normalize(v));
        float day=smoothstep(-.28,.78,dot(N,mat3(viewMatrix)*sun));
        float air=${outer ? 'smoothstep(0.,.25,-mu)*.57' : 'pow(1.-clamp(mu,0.,1.),4.4)*.65'};
        gl_FragColor=vec4(vec3(.17,.49,.98),air*(.055+.945*day));
        #include <colorspace_fragment>
      }`});
    const shell=new T.Mesh(globe,air);
    shell.scale.setScalar(outer ? 1.032 : 1.0005);
    root.add(shell);
  }
  return root;
}

// These distant worlds share one inexpensive shading model. Pigment lives on
// the sphere's vertices; only the watery Doodle-do world needs texture shells.
function companion(T, id, radius) {
  const geo=new T.SphereGeometry(radius,48,32), normals=geo.attributes.normal;
  const {noise}=noiseField(specimenSeed(id)), colors=[];
  const tones={revis:['#854539','#f1ad74'],chain:['#80624f','#ead39d'],movieflix:['#544e7c','#afcbea']}[id];
  const dark=new T.Color(tones[0]), light=new T.Color(tones[1]), pigment=new T.Color();
  for(let i=0;i<normals.count;i++) {
    const x=normals.getX(i),y=normals.getY(i),z=normals.getZ(i);
    const drift=noise(3*x+7,4*y,3*z), grain=noise(15*x,15*y,15*z);
    const bands=.5+.5*Math.sin(y*(id==='chain' ? 23 : 15)+4*drift);
    const tint=id==='movieflix' ? ramp(.31,.69,drift+.19*grain)+.1*bands : .56*bands+.25*drift+.19*grain;
    pigment.copy(dark).lerp(light,clamp(tint)); colors.push(pigment.r,pigment.g,pigment.b);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const body=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}));
  body.rotation.z=id==='movieflix' ? -.34 : .16;
  if(id==='chain') {
    const rings=new T.Group(); rings.rotation.set(1.21,0,.19,'ZXY');
    for(const [inner,outer,color] of [[1.30,1.62,0xaf9978],[1.69,1.97,0xd2c29c],[2.01,2.04,0xa58e77]]) {
      // Icy grit transmits a little light through the ring's unlit face.
      const material=new T.MeshLambertMaterial({color,emissive:color,emissiveIntensity:.24,side:T.DoubleSide});
      rings.add(new T.Mesh(new T.RingGeometry(radius*inner,radius*outer,72),material));
    }
    body.add(rings);
  }
  return body;
}

// Displace a subdivided icosahedron radially so vertices shared by neighboring
// triangles always agree. Impact bowls have both recessed floors and raised rims.
function regolith(T, seed, detail, specimen=false) {
  const rng=random(seed), {noise, fbm}=noiseField(seed);
  const geo=new T.IcosahedronGeometry(1,detail), pos=geo.attributes.position;
  const colors=new Float32Array(pos.count*3), craters=[];
  for (let i=0;i<12;i++) {
    const a=rng()*TAU, y=rng()*2-1, r=Math.sqrt(1-y*y);
    craters.push([r*Math.cos(a),y,r*Math.sin(a),i<2 ? .31+.13*rng() : .09+.19*rng()]);
  }
  if (specimen) {
    // A broad impact basin with a broken lip; the smaller strikes above
    // pepper its walls instead of all having the same scale.
    const a=rng()*TAU, y=.12+rng()*.42, s=Math.sqrt(1-y*y);
    craters.push([Math.cos(a)*s,y,Math.sin(a)*s,.48+rng()*.16]);
  }
  const tones=specimen ? ['#80796f','#ab8060','#748386','#918aa1','#9d9583','#986e61','#69746d'] : ['#898489','#a29383','#8a9299','#aa9487'];
  const tint=new T.Color(tones[seed%tones.length]);
  const type=seed%4, skew=rng()-.5;
  for (let i=0;i<pos.count;i++) {
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
    const low=noise(x*1.55+2,y*1.55,z*1.55), grit=fbm(x*9,y*9,z*9);
    let pit=0, rim=0;
    for (const [a,b,c,size] of craters) {
      const d2=2-2*(a*x+b*y+c*z);
      if(d2>size*size*1.5) continue;
      const d=Math.sqrt(Math.max(0,d2))/size;
      pit += size*.52*(1-ramp(.42,1,d));
      rim += size*.15*(1-ramp(0,.22,Math.abs(d-.94)));
    }
    let r=.79+.36*low+.105*(grit-.5)-pit+rim;
    // A necked rubble pile, cleaved slab, angular shard or eroded boulder.
    // Change the outline, not just the orientation or surface colour.
    if(specimen) {
      const seamAxis=x+.26*y+skew*z;
      if(type===0) r*=1-.32*Math.exp(-seamAxis*seamAxis*11);
      if(type===1) r=Math.min(r,.72/Math.max(.1, Math.abs(.93*y+.37*z)));
      if(type===2) r*=.91+.22*x-.15*y+.08*Math.abs(z);
      if(type===3) r+=.17*(fbm(x*2+3,y*2,z*2)-.45);
    }
    // Pale mineral seams follow warped strata, interrupted by impact bowls.
    const seam=(1-ramp(.045,.25,Math.abs(Math.sin(x*5+y*10+z*2+low*8))))*ramp(.27,.57,grit);
    let tone=(.60+.76*grit+.27*seam)*(1-1.9*pit+2.3*rim);
    let exposure=0;
    if(specimen) {
      const plane=.68*x+.32*y-.61*z+skew*.48+.12*(grit-.5);
      const fracture=1-ramp(.015,.105,Math.abs(plane));
      r-=.078*fracture;
      exposure=(1-ramp(.015,.14,Math.abs(plane-.15)))*(.6+grit);
      tone=(tone+.25*exposure)*(1-.46*fracture);
    }
    pos.setXYZ(i,x*r*(specimen && type===0 ? 1.34 : 1),y*r*(specimen && type===1 ? .79 : 1),z*r);
    colors.set([tint.r*tone+.105*seam+.068*exposure,tint.g*tone+.061*seam+.047*exposure,tint.b*tone+.024*seam+.026*exposure],i*3);
  }
  geo.setAttribute('color',new T.BufferAttribute(colors,3));
  geo.computeVertexNormals();
  if (specimen) {
    // IcosahedronGeometry duplicates corners for UV seams; average the
    // lighting normals across those corners while retaining some fracture edges.
    const normals=geo.attributes.normal, sums=new Map(), ids=[], n=new T.Vector3();
    for(let i=0;i<pos.count;i++) {
      const id=[pos.getX(i),pos.getY(i),pos.getZ(i)].map(x=>Math.round(x*1e5)).join(':');
      if(!sums.has(id)) sums.set(id,new T.Vector3());
      sums.get(id).add(n.fromBufferAttribute(normals,i)); ids.push(id);
    }
    sums.forEach(sum=>sum.normalize());
    for(let i=0;i<pos.count;i++) {
      n.fromBufferAttribute(normals,i).lerp(sums.get(ids[i]),.77).normalize(); normals.setXYZ(i,n.x,n.y,n.z);
    }
  }
  return geo;
}

// Stable across reordering the skill list and across phone/desktop layouts.
function specimenSeed(name) {
  return Array.from(name).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
}
function stonework(T,rng,skills) {
  const pool=skills ? skills.map(name=>regolith(T,specimenSeed(name),13,true)) : Array.from({length:4},(_,i)=>regolith(T,370+i,8));
  const chips=regolith(T,813,1);
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:.055});
  let rockMaterial=material;
  if(skills) {
    // A single band-limited grain map for the close specimens, sampled on a
    // sphere so the wrap and poles don't reveal a texture seam. Chips stay cheap.
    const w=512,h=256,pixels=new Uint8Array(w*h*4), relief=new Uint8Array(w*h*4), field=noiseField(4387);
    for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
      const a=TAU*(i+.5)/w, b=Math.PI*((j+.5)/h-.5), c=Math.cos(b);
      const x=c*Math.cos(a), y=Math.sin(b), z=c*Math.sin(a);
      const grit=field.fbm(x*47,y*47,z*47), strata=field.fbm(x*7,y*11,z*7);
      const bands=y*13+x*3+3*strata+.38*grit;
      const vein=(1-ramp(.04,.17,Math.abs(Math.sin(bands))))*ramp(.29,.64,strata);
      const pores=(1-ramp(.25,.46,grit))*ramp(.3,.68,strata);
      const flakes=ramp(.53,.72,grit)*ramp(.4,.62,strata);
      const value=124+101*strata+42*grit-67*pores, at=4*(j*w+i);
      pixels.set([Math.min(255,value+45*vein+19*flakes),Math.min(255,value+31*vein+19*flakes),Math.min(255,value+16*vein+23*flakes),255],at);
      // Red: relief; green: roughness. Mineral faces catch a harder highlight
      // than the dust filling adjacent pores, even while the body tumbles.
      relief.set([Math.round(78+112*grit+30*vein-48*pores),Math.round(242-112*flakes-60*vein),0,255],at);
    }
    const grain=texture(T,pixels,w,h), reliefMap=texture(T,relief,w,h);
    grain.wrapS=reliefMap.wrapS=T.RepeatWrapping;
    rockMaterial=new T.MeshStandardMaterial({vertexColors:true,map:grain,bumpMap:reliefMap,bumpScale:.083,roughnessMap:reliefMap,roughness:.95,metalness:.12});
  }
  const debris=[];
  function rock(parent,x,y,z,size,index) {
    const body=new T.Mesh(pool[index%pool.length],rockMaterial);
    body.position.set(x,y,z); body.scale.set(size*(1.12+.22*rng()),size*(.73+.22*rng()),size);
    body.rotation.set(rng()*.8,rng()*TAU,rng()*.9-.45); parent.add(body);
    if(skills) {
      // Partly buried angular clasts interrupt the silhouette. Place them on
      // actual surface vertices so they rotate with the specimen, never hover.
      const local=random(specimenSeed(skills[index])^0x6aa1), geo=body.geometry;
      const deposits=new T.InstancedMesh(chips,material,26), pose=new T.Object3D(), n=new T.Vector3();
      for(let j=0;j<deposits.count;j++) {
        const v=Math.floor(local()*geo.attributes.position.count);
        n.fromBufferAttribute(geo.attributes.normal,v);
        const s=.035+local()**2*.135;
        pose.position.fromBufferAttribute(geo.attributes.position,v).addScaledVector(n,-.21*s);
        pose.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP,n); pose.rotateY(local()*TAU);
        pose.scale.set(s*(1+local()),s*.62,s);pose.updateMatrix();deposits.setMatrixAt(j,pose.matrix);
        deposits.setColorAt(j,new T.Color().fromBufferAttribute(geo.attributes.color,v).multiplyScalar(2.6+local()*.9));
      }
      body.add(deposits);
    }
    return body;
  }
  function chip(x,y,z,r) { debris.push([x,y,z,r]); }
  function finish(parent) {
    const mesh=new T.InstancedMesh(chips,material,debris.length), pose=new T.Object3D();
    debris.forEach(([x,y,z,r],i)=>{
      pose.position.set(x,y,z); pose.scale.set(r*(1+rng()),r*(.6+.4*rng()),r);
      pose.rotation.set(rng()*TAU,rng()*TAU,rng()*TAU); pose.updateMatrix(); mesh.setMatrixAt(i,pose.matrix);
    });
    parent.add(mesh);
  }
  return {rock,chip,finish};
}

function buildSpace(T, scene, {kind, aspect=1, skills=[]}) {
  if (!['atlas','belt'].includes(kind)) throw new RangeError(`Unknown space scene: ${kind}`);
  const ar=Math.max(.2,aspect), eye=[0,0,16], aim=[0,0,0], anchors={}, targets={}, animated=[];
  const rng=random(kind==='atlas' ? 23857 : 52246);
  const stamp=starStamp(T);
  const unit=z=>(eye[2]-z)*HALF_FOV;
  const place=(u,v,z)=>[u*unit(z)*ar,v*unit(z),z];
  const narrow=1-ramp(.7,1.3,ar);
  scene.background=new T.Color(kind==='atlas' ? 0x020204 : 0x03050a);
  const sun=new T.Vector3(-.86,.65,.34).normalize();
  const key=new T.DirectionalLight(0xffedda,2.55); key.position.copy(sun);
  const fill=new T.DirectionalLight(0x97bfff,.48); fill.position.set(3,1,-3);
  scene.add(key,fill,new T.HemisphereLight(0xa5bbdc,0x443a3f,.32));
  function destination(obj,id,xyz,drop) {
    obj.position.fromArray(xyz); obj.userData.destination=id; scene.add(obj);
    targets[id]=obj.getWorldPosition(new T.Vector3()).toArray();
    anchors[id]=[xyz[0],xyz[1]-drop,xyz[2]];
  }
  let beltTravel=0;
  if(kind==='atlas') {
    // Coordinates are fractions of the framed chart measured from top left.
    // Bodies scale to its short edge; each label starts just below its limb.
    const chart=(x,y,z)=>place(2*x-1,1-2*y,z);
    const scale=z=>unit(z)*Math.min(1,ar);
    const gZ=-3.2, gR=scale(gZ)*mix(.58,.49,narrow);
    const {root}=galaxy(T,gR,stamp,rng);
    root.position.fromArray(chart(mix(.22,.23,narrow),mix(.28,.19,narrow),gZ));
    root.traverse(o=>{o.raycast=()=>{};}); scene.add(root); // Background, not a destination.
    for(const [id,wideX,wideY,tallX,tallY,z,size] of [
      ['planet',.56,.28,.70,.29,.8,.228],
      ['revis',.83,.42,.74,.56,-.9,.137],
      ['chain',.45,.61,.27,.46,.1,.113],
      ['movieflix',.70,.73,.59,.79,-1.6,.104]
    ]) {
      const r=scale(z)*size;
      const body=id==='planet' ? planet(T,r,sun) : companion(T,id,r);
      destination(body,id,chart(mix(wideX,tallX,narrow),mix(wideY,tallY,narrow),z),r*1.09);
    }
    const rocks=stonework(T,rng), cluster=new T.Group(), sZ=.65;
    const sx=mix(.18,.20,narrow), sy=mix(.65,.72,narrow);
    destination(cluster,'skills',chart(sx,sy,sZ),scale(sZ)*.07);
    // Taper the stream through the lower-left quadrant around a stable guide rock.
    function stream(t, spread) {
      const z=mix(1.7,-1.4,t)+(rng()-.5)*.85;
      const d=t-.52, scatter=(rng()+rng()-1)*spread*(1-.6*t);
      const xyz=chart(sx+d*.39,sy+d*.25-.09*d*d+scatter,z);
      return xyz.map((value,j)=>value-cluster.position.getComponent(j));
    }
    for(let i=0;i<26;i++) {
      const t=(i+rng()*.8)/26, xyz=stream(t,.055);
      const size=scale(sZ)*mix(.055,.021,t)*(.42+.85*rng());
      if(i===13) rocks.rock(cluster,0,0,0,scale(sZ)*.061,i);
      else rocks.rock(cluster,...xyz,size,i);
    }
    for(let i=0;i<165;i++) {
      const t=rng(), xyz=stream(t,.068);
      rocks.chip(...xyz,scale(sZ)*(.005+.014*rng()**2)*(1-.43*t));
    }
    rocks.finish(cluster);
  } else {
    const n=skills.length, spacing=Math.min(5.8,Math.max(1.75,ar*3.9));
    const span=Math.max(0,n-1)*spacing, lead=Math.min(span/2,ar*unit(0)*.42);
    beltTravel=Math.max(0,span-2*lead);
    const stones=stonework(T,rng,skills);
    for(let i=0;i<n;i++) {
      const phase=i*2.39996+.78, depth=rng()*1.6-.45;
      const r=Math.min(1.43,ar*1.72)*(.84+.28*rng());
      const body=stones.rock(scene,0,0,depth,r,i);
      const anchor=anchors[`skill${i}`]=[0,0,0];
      const yaw0=body.rotation.y, roll0=body.rotation.z;
      const pace=(.021+.013*rng())*(i%2 ? -1 : 1);
      const period=n*spacing;
      function drift(t,state) {
        // One continuous stream: wrap across the far side of the belt, never
        // at a visible screen edge. Manual pan moves the observer independently.
        const cx=(state.progress || 0)*beltTravel;
        const travel=i*spacing-lead-t*spacing*.09+.10*spacing*Math.sin(phase+t*.045);
        const x=travel-period*Math.floor((travel-cx)/period+.5);
        const z=depth+.85*Math.sin(phase*.73+t*.032);
        // One and a half vertical waves per circuit: the next pass takes
        // each rock through the opposite half of the view, not the same lane.
        const wave=t*spacing*.09/period*Math.PI*3;
        const y=unit(z)*(.59*Math.sin(phase+wave)+.085*Math.sin(phase*1.8+3*wave));
        body.position.set(x,y,z);
        body.rotation.y=yaw0+t*pace;
        body.rotation.z=roll0+.19*Math.sin(phase+t*.031);
        anchor[0]=x; anchor[1]=y-r*1.07; anchor[2]=z;
      }
      drift(0,{progress:0}); animated.push(drift);
    }
    // Offset distant swarms and a few near fragments from the labeled mid-plane.
    for(let i=0;i<Math.max(85,n*20);i++) {
      const x=mix(-lead-11,span-lead+11,rng()), near=rng()<.11;
      stones.chip(x,near ? (rng()<.5 ? -1 : 1)*(2.8+rng()*1.4) : Math.sin(x*.20)*1.4+(rng()+rng()-1)*4,
        near ? 1+rng()*3 : -2-rng()*13, (near ? .085 : .04)+rng()**3*(near ? .20 : .33));
    }
    stones.finish(scene);
  }
  starfield(T,scene,ar,beltTravel,stamp,rng);
  if (kind==='atlas') {
    // A restrained layer of well-resolved foreground stars against the fine dust.
    const coords=[], hues=[];
    for(let i=0;i<Math.ceil(ar*145);i++){
      coords.push(...place(2*rng()-1,2*rng()-1,-10-10*rng()));
      const k=.4+.6*rng(); hues.push(k,k*(.7+.29*rng()),k*(.54+.45*rng()));
    }
    stars(T,scene,coords,hues,.31,stamp,.95);
  }
  const view={eye,aim,anchors,targets};
  if(kind==='belt') {
    view.beltTravel=beltTravel;
    // A paused belt still resolves wrapping for manual panning at frozen time.
    view.update=(time,state)=>{for(const advance of animated) advance(time,state);};
  }
  return view;
}

window.NightVisits.buildSpace = buildSpace;
})();
