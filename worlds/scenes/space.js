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

function starfield(T, scene, aspect, stamp, rng) {
  const palette = ['#b1c5e8','#f2dfc9','#8faacb','#d7dfed','#dbc9b8'].map(c => new T.Color(c));
  for (let layer = 0; layer < 3; layer++) {
    const positions = [], colors = [];
    const count = Math.ceil(aspect * [540,140,17][layer]);
    for (let i = 0; i < count; i++) {
      const z = -16-rng()*48, h = (16-z)*HALF_FOV*1.18;
      positions.push(rng()*(2*h*aspect)-h*aspect, (rng()*2-1)*h, z);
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

function buildSpace(T,scene,{aspect,images}) {
  const ar=Math.max(.2,aspect), eye=[0,0,16], aim=[0,0,0], anchors={}, targets={};
  const rng=random(23857), r=random(616344);
  const stamp=starStamp(T);
  const unit=z=>(eye[2]-z)*HALF_FOV;
  const place=(u,v,z)=>[u*unit(z)*ar,v*unit(z),z];
  const narrow=1-ramp(.7,1.3,ar);
  const sun=new T.Vector3(-.86,.65,.34).normalize();
  const key=new T.DirectionalLight(0xffdeb4,3.9); key.position.copy(sun);
  const fill=new T.DirectionalLight(0x78adff,2.8); fill.position.set(3,1,-3);
  scene.add(key,fill,new T.HemisphereLight(0xa5bbdc,0x443a3f,.86));
    // Coordinates are fractions of the framed chart measured from top left.
    // Bodies scale to its short edge; each label starts just below its limb.
    const chart=(x,y,z)=>place(2*x-1,1-2*y,z);
    const scale=z=>unit(z)*Math.min(1,ar);
    const gZ=-3.2, gR=scale(gZ)*mix(.58,.49,narrow);
    const {root,disk}=galaxy(T,gR,stamp,rng);
    root.position.fromArray(chart(mix(.22,.23,narrow),mix(.28,.19,narrow),gZ));
    root.traverse(o=>{o.raycast=()=>{};}); scene.add(root); // Background, not a destination.
    root.scale.multiplyScalar(.78);
    root.traverse(o=>{if(o.material?.transparent) o.material.opacity*=.25;});
  starfield(T,scene,ar,stamp,rng);
    // A restrained layer of well-resolved foreground stars against the fine dust.
    const coords=[], hues=[];
    for(let i=0;i<Math.ceil(ar*145);i++){
      coords.push(...place(2*rng()-1,2*rng()-1,-10-10*rng()));
      const k=.4+.6*rng(); hues.push(k,k*(.7+.29*rng()),k*(.54+.45*rng()));
    }
    stars(T,scene,coords,hues,.31,stamp,.95);
 const mat=o=>new T.MeshBasicMaterial(o),mesh=(g,geo,m)=>{const x=new T.Mesh(geo,m);g.add(x);return x};
 function map(name){let t=new T.Texture(images[name]);t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;if(name==='mint'){t.magFilter=t.minFilter=T.NearestFilter;t.generateMipmaps=false}return t}
 const sk=map('dust');let k=ar/(sk.image.width/sk.image.height);sk.repeat.set(Math.min(k,1),Math.min(1/k,1));sk.offset.set((1-sk.repeat.x)/2,(1-sk.repeat.y)/2);scene.background=sk;
 const halo=document.createElement('canvas');halo.width=halo.height=128;const c=halo.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);for(let [o,a] of [[0,1],[.27,.73],[.52,.26],[.73,.06],[1,0]])g.addColorStop(o,'rgba(255,255,255,'+a+')');c.fillStyle=g;c.fillRect(0,0,128,128);const soft=new T.CanvasTexture(halo);
 function glow(p,x,y,z,s,color,opacity){let h=new T.Sprite(new T.SpriteMaterial({map:soft,blending:T.AdditiveBlending,depthWrite:false,color,opacity}));h.position.set(x,y,z);h.scale.set(s,s,1);h.raycast=()=>{};p.add(h);return h}
 // A straight interpolation stacks the garden's caption on Earth on tablets.
 // Give the two their own columns before spreading out to the desktop chart.
 const phone={planet:[.655,.167],soilsense:[.75,.395],popengine:[.225,.299],betwixt:[.333,.53],renshuu:[.726,.744]};
 const compact={planet:[.515,.235],soilsense:[.765,.44],popengine:[.23,.39],betwixt:[.325,.625],renshuu:[.735,.75]};
 const offsets={popengine:[-.64,.22],betwixt:[-.46,.33],renshuu:[-.96,.57],soilsense:[-.32,.45],planet:[-.35,.11]};
 const tablet=ar>=.76 && ar<1.24;
 for(const [id,,wideX,wideY,tallX,tallY,z,size] of CHART_WORLDS) {
   const [source,hue,factor,angle]=({planet:['mint','#71ffde',1.19,-.12],soilsense:['earth','#64cfff',1.32,.26],betwixt:['ore','#ff9e48',1.37,-.29],popengine:['city','#ffb969',1.29,.12],renshuu:['silk','#ff91bd',1.23,.38]})[id];
   const R = scale(z)*size*factor*(tablet ? .87 : 1);
   const system = new T.Group();
   if (tablet || ar<.76) {
     const [x,y]=(tablet ? compact : phone)[id];
     system.position.fromArray(chart(x,y,z));
   } else {
     const [dx,dy]=offsets[id];
     system.position.fromArray(chart(mix(wideX,tallX,narrow),mix(wideY,tallY,narrow),z));
     system.position.x+=dx; system.position.y+=dy;
   }
   system.userData.destination=id;scene.add(system);
   targets[id]=system.position.toArray();anchors[id]=[system.position.x,system.position.y-R*1.04,system.position.z];
   const globe=mesh(system,new T.SphereGeometry(R,80,56),new T.ShaderMaterial({uniforms:{tex:{value:map(source)},hue:{value:new T.Color(hue)},hot:{value:source==='ore'?1:source==='city'?.23:.05}},vertexShader:`varying vec2 vUv; varying vec3 N,V; void main(){vUv=uv;N=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);V=-p.xyz;gl_Position=projectionMatrix*p;}`,
   fragmentShader:`uniform sampler2D tex;uniform vec3 hue;uniform float hot; varying vec2 vUv;varying vec3 N,V;
   void main(){vec3 n=normalize(N),v=normalize(V),l=normalize(vec3(-.9,.78,.43));vec3 a=texture2D(tex,vUv).rgb;float d=dot(n,l),day=smoothstep(-.25,.38,d),edge=1.-max(0.,dot(n,v));vec3 col=a*(vec3(.042,.048,.12)+day*(.18+1.03*max(d,0.)));col+=hot*a*vec3(2.6,1.6,.6)*smoothstep(.16,.81,a.r);col+=pow(edge,3.1)*hue*(.21+1.39*day)+pow(edge,6.)*day*vec3(.64,.86,1.);col+=.017*hue*day+.005*vec3(.4,.6,1.2);gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
   }`}));globe.rotation.set(.12,source==='earth'?-1.87:-.73,angle);
   glow(system,-R*.29,R*.32,-R*.46,R*4.0,hue,.39);
   if(source==='city'){
     let ring=new T.Group();ring.rotation.set(1.29,0,.30,'ZXY');system.add(ring);
     for(let [a,b,alpha] of [[1.24,1.32,.28],[1.37,1.73,.77],[1.79,1.89,.47],[1.96,1.98,.86],[2.13,2.146,.45]])mesh(ring,new T.RingGeometry(a*R,b*R,140),mat({color:'#ffcea0',opacity:alpha,transparent:true,side:T.DoubleSide,depthWrite:false}));
     for(let j=0;j<9;j++){const a=1.38+.04*j;mesh(ring,new T.RingGeometry(a*R,(a+.01)*R,120),mat({color:'#ffeed0',side:T.DoubleSide}))}
   }else if(source==='mint'){
     const pix=new T.InstancedMesh(new T.BoxGeometry(),mat({}),32),m=new T.Object3D();system.add(pix);for(let i=0;i<32;i++){let a=i/32*TAU+(.3*r()),rad=R*(1.18+.47*r());m.position.set(rad*Math.cos(a),rad*(Math.sin(a)*.30-Math.cos(a)*.37)+R*(r()-.5)*.36,rad*Math.sin(a));m.scale.setScalar((.035+.055*r())*R);m.updateMatrix();pix.setMatrixAt(i,m.matrix);pix.setColorAt(i,new T.Color(['#44ffda','#ff82ae','#7379ff','#f9dfac'][i%4]))}
   }else if(source==='silk'){
     for(let [x,y,z,s] of [[-1.19,.59,.1,.21],[-1.5,.19,.15,.09]]){let m=mesh(system,new T.SphereGeometry(R*s,20,18),new T.MeshPhongMaterial({color:'#ffdcac',emissive:'#623252'}));m.position.set(x*R,y*R,z*R)}
   }else if(source==='earth'){
     const orb=new T.Group();system.add(orb);orb.rotation.set(-.26,0,.59);orb.position.set(R*.96,R*.79,.26*R);mesh(orb,new T.BoxGeometry(.122*R,.13*R,.12*R),mat({color:'#ffdc87'}));for(let s of [-1,1]){const p=mesh(orb,new T.BoxGeometry(.21*R,.082*R,.02*R),mat({color:'#65aaf0'}));p.position.x=s*.18*R}glow(orb,0,0,.06*R,.36*R,'#ffdda5',.8);
   }
 }
 return {eye,aim,anchors,targets,disk};
}
window.NightVisits.buildSpace = buildSpace;
})();
