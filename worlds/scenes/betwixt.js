// Memory Cavern. All stone, water and forest geometry is grown in local coordinates.
(() => {
'use strict';
window.NightVisits.buildBetwixt = function buildBetwixt(T, scene, {aspect = 1.6} = {}) {
  const {sin, cos, abs, exp, PI, floor} = Math, tau = 2*PI;
  const mix = (a,b,t) => a+(b-a)*t, clamp = x => Math.max(0,Math.min(1,x));
  const ease = x => { x=clamp(x); return x*x*(3-2*x); };
  let seed=1234001;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const hash=(i,j)=>{ let h=Math.imul(i,374761393)+Math.imul(j,668265263); h=Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967296; };
  function noise(x,y) {
    const i=floor(x), j=floor(y), a=ease(x-i), b=ease(y-j);
    return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b);
  }
  const squash=mix(.67,1,ease((aspect-.47)/.85));
  const group=(name,id)=>{const g=new T.Group(); g.name=name; if(id) g.userData.destination=id; scene.add(g); return g;};
  const shell=group('Basalt gallery'), seam=group('Broken honey calcite','problem'), pool=group('Mineral mirror','demo'),
    net=group('Dendritic veins','engineering'), arch=group('The amber threshold','live'), outside=group('Forest beyond the threshold');
  arch.add(outside); // The view through the opening is part of the threshold hit area.
  const color=h=>new T.Color(h);
  const basalt=color(0x3a5057), slate=color(0x58727b), umber=color(0x9a7154), ochre=color(0xc89451), dark=color(0x273f47);
  const vec=(x,y,z)=>new T.Vector3(x,y,z);
  function mesh(parent,name,geometry,material) {
    const m=new T.Mesh(geometry,material); m.name=name; parent.add(m); return m;
  }
  // Triangle batches keep hand-sized fractures and individual fir branches inexpensive to draw.
  function batch() { return {p:[],c:[],u:[],n:[]}; }
  function tri(b,a,d,e,c,uv) {
    for(const [i,v] of [a,d,e].entries()) {
      b.p.push(v.x,v.y,v.z); const k=Array.isArray(c)?c[i]:c; b.c.push(k.r,k.g,k.b);
      if(v.normal) b.n.push(v.normal.x,v.normal.y,v.normal.z);
      if(uv) b.u.push(...uv[i]);
    }
  }
  function flush(b,parent,name,mat) {
    if(!b.p.length) return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
    if(b.u.length) g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));
    g.computeVertexNormals();
    if(b.n.length===b.p.length) {
      const normals=g.getAttribute('normal'), v=new T.Vector3(), s=new T.Vector3();
      for(let i=0;i<normals.count;i++) {v.fromBufferAttribute(normals,i).lerp(s.fromArray(b.n,i*3),.69).normalize(); normals.setXYZ(i,v.x,v.y,v.z);}
    }
    return mesh(parent,name,g,mat);
  }
  // Seamlessly tiled mineral grit. The map modulates existing strata colours and gives
  // the same specks shallow relief during an inspection; no image fetch or canvas.
  const size=128, grit=new Uint8Array(size*size*4);
  for(let j=0;j<size;j++) for(let i=0;i<size;i++) {
    const n=rand(), w=tau*i/size, h=tau*j/size;
    const v=169+37*n+13*sin(3*w+sin(2*h))+13*cos(5*h+2*sin(w))+(n>.96?28:0)-(n<.06?28:0);
    const k=(size*j+i)*4; grit[k]=grit[k+1]=grit[k+2]=v; grit[k+3]=255;
  }
  const texture=new T.DataTexture(grit,size,size); texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.generateMipmaps=true; texture.magFilter=T.LinearFilter; texture.minFilter=T.LinearMipmapLinearFilter; texture.needsUpdate=true;
  const rock=new T.MeshStandardMaterial({vertexColors:true,roughness:.91,map:texture,bumpMap:texture,bumpScale:.055,side:T.DoubleSide});
  const dull=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,side:T.DoubleSide});
  const mineral=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.13,side:T.DoubleSide,emissive:0x6b340d,emissiveIntensity:.48});
  const silica=new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.18,side:T.DoubleSide,emissive:0x163e43,emissiveIntensity:.59});
  scene.background=color(0x9acbc3); scene.fog=new T.FogExp2(0x40666c,.031);
  scene.add(new T.HemisphereLight(0xb6e9ee,0x776c59,1.05));
  function light(hex,p,power,reach) {const l=new T.PointLight(hex,power,reach,2); l.position.copy(p); scene.add(l); return l;}
  const shaft=new T.DirectionalLight(0xffdc9d,1.22); shaft.position.set(-2,6,-8); scene.add(shaft);

  // A pinched, off-axis aperture cut through a single continuous mass, not a freestanding ring.
  const throat=z=>exp(-Math.pow((z+7.7)/2.45,2));
  function section(a,z) {
    const pinch=throat(z), ribs=.26*sin(2.5*z+1.9*sin(3*a))+.12*cos(4.9*z-4*a);
    const joints=.8*(noise(a*4.3,z*.74)-.5)+.24*(noise(a*14,z*2.2)-.5);
    const width=4.6+1.8*ease((z+2)/10)-2.72*pinch;
    const roof=5.25+.55*sin(z*.41)-2.24*pinch;
    return vec(squash*(.12+.55*pinch+.4*sin(.48*z)+(width+ribs+joints)*cos(a)),
      -.33+(roof+ribs*.7+joints)*sin(a)+.22*cos(2*a+.42*z),z);
  }
  const na=52,nz=139,zStart=-10,zStep=.3,aStart=-.13,aStep=(PI+.26)/na;
  const rows=Array.from({length:nz+1},(_,j)=>Array.from({length:na+1},(_,i)=>section(aStart+i*aStep,zStart+j*zStep)));
  for(let j=0;j<=nz;j++) for(let i=0;i<=na;i++) {
    const dz=rows[Math.min(nz,j+1)][i].clone().sub(rows[Math.max(0,j-1)][i]);
    const da=rows[j][Math.min(na,i+1)].clone().sub(rows[j][Math.max(0,i-1)]);
    rows[j][i].normal=dz.cross(da).normalize();
  }
  // Interpolate the exact rendered triangle to attach veins without intersections or floating segments.
  function skin(a,z,inset=0) {
    const fi=(a-aStart)/aStep, fj=(z-zStart)/zStep, i=floor(fi), j=floor(fj), u=fi-i,v=fj-j;
    const p=(u+v<=1?rows[j][i].clone().multiplyScalar(1-u-v).addScaledVector(rows[j][i+1],u).addScaledVector(rows[j+1][i],v):
      rows[j+1][i+1].clone().multiplyScalar(u+v-1).addScaledVector(rows[j][i+1],1-v).addScaledVector(rows[j+1][i],1-u));
    p.x-=inset*cos(a); p.y-=inset*sin(a); return p;
  }
  const wallB=batch(), gateB=batch(), seamB=batch(), netB=batch();
  function wallColor(a,z) {
    const n=noise(a*3,z*.64), strata=z*2.15+1.9*sin(a*2.8)+1.1*sin(z*.72-a*4);
    const ring=exp(-Math.pow((z+7.15+.38*sin(a*3.2))/.98,2));
    return basalt.clone().lerp(slate,.2+.72*n).lerp(umber,.22*noise(a*8,2*z)).lerp(ochre,ring*.95)
      .multiplyScalar(.77+.27*n+.12*sin(strata)-.17*Math.pow(.5+.5*cos(strata*3),10));
  }
  for(let j=0;j<nz;j++) for(let i=0;i<na;i++) {
    const a=aStart+i*aStep,z=zStart+j*zStep;
    const ab=a+aStep,zb=z+zStep;
    const p=rows[j][i],q=rows[j][i+1],r=rows[j+1][i],s=rows[j+1][i+1];
    const b=z< -5.9?gateB:(a>2.22&&a<3.14&&z> -3.65&&z<1.1)?seamB:(a<.95&&z> -4.65&&z<1)?netB:wallB;
    const v=wallColor(a,z),w=wallColor(ab,z),x=wallColor(a,zb),y=wallColor(ab,zb);
    const uv=(a,z)=>[a*3.4,z*.72];
    tri(b,p,r,q,[v,x,w],[uv(a,z),uv(a,zb),uv(ab,z)]); tri(b,s,q,r,[y,w,x],[uv(ab,zb),uv(ab,z),uv(a,zb)]);
  }
  for(const [b,g,n] of [[wallB,shell,'Vault and shoulders'],[gateB,arch,'Weathered ochre lip'],[seamB,seam,'Fracture face'],[netB,net,'Folded host rock']]) flush(b,g,n,rock);

  // Strips grow across the wall in its own coordinates. Irregular crystal shoulders
  // flank the narrow, bright cleavage edge; neither the seam nor its offshoots form a sign.
  const honey=batch(), veins=batch();
  const golds=[0xaa5929,0xf2a44d,0xffdf91,0xc27a38].map(color), silvers=[0x416e72,0x9bb9a2,0xaccdba,0x568e8e].map(color);
  function ribbon(b,route,width,palette,breaks=[]) {
    let prev;
    const count=Math.max(14,Math.ceil(Math.abs(route(1)[1]-route(0)[1])*18));
    for(let i=0;i<=count;i++) {
      const t=i/count,[a,z]=route(t),w=width(t)*(.83+.25*noise(t*18,33));
      const [an,zn]=route(Math.min(1,t+.001)),[ap,zp]=route(Math.max(0,t-.001));
      const da=(an-ap)*4.6,dz=zn-zp,len=Math.hypot(da,dz)||1,sa=dz/len/4.6,sz=-da/len;
      const row=[-1,-.32,.15,1].map((v,k)=>skin(a+v*w*sa,z+v*w*sz,[.018,.05,.075,.019][k]));
      if(prev&&!breaks.some(([lo,hi])=>t>lo&&t<hi)) for(let k=0;k<3;k++) {
        const c=palette[k].clone().multiplyScalar(.86+.24*rand()); tri(b,prev[k],prev[k+1],row[k],c); tri(b,row[k],prev[k+1],row[k+1],c);
      }
      prev=row;
    }
  }
  const fault=t=>[2.99-.79*t+.052*sin(11*t)+.032*sin(31*t)+.009*sin(77*t),1.19-4.96*t+.19*sin(13*t)];
  ribbon(honey,fault,t=>.038+.165*Math.pow(sin(PI*t),.65)*(.5+.5*noise(19*t,1)),golds,[[.247,.28],[.68,.71],[.86,.88]]);
  for(let i=0;i<56;i++) {
    const t=.03+.94*rand(),[a,z]=fault(t),offset=(rand()-.5)*.046;
    const p=skin(a+offset,z,.037),q=skin(a+offset+.012+rand()*.024,z+.05,.052),r=skin(a+offset+.014,z+.10+rand()*.10,.045),s=skin(a+offset+.014,z+.07,.08+rand()*.065);
    tri(honey,p,q,s,golds[0]); tri(honey,q,r,s,golds[2]); tri(honey,r,p,s,golds[1]);
  }
  flush(honey,seam,'Cleavage planes in honey calcite',mineral);
  const trunk=t=>[.13+.54*t+.033*sin(8*t)+.021*sin(26*t),1.1-5.15*t+.23*sin(13*t)];
  ribbon(veins,trunk,t=>.019+.046*(1-t),silvers);
  // The character / place / event sequence picks out three junctions of one
  // continuous mineral deposit. Selection is independent of the animation clock.
  const junctions=[batch(),batch(),batch()];
  for(let k=0;k<13;k++) {
    const t=.075+k*.067,[a,z]=trunk(t),sign=k%2?1:-1;
    const lift=sign*(.09+.21*rand()), reach=.36+.73*rand();
    const branch=u=>[a+lift*u+.016*sin(12*u)*u,z-reach*u+.13*sin(7*u)*u];
    const junction=junctions[Math.min(2,floor(k*3/13))];
    ribbon(junction,branch,u=>.005+.036*(1-u),silvers);
    const [b,d]=branch(.57);
    ribbon(junction,u=>[b+lift*.45*u,d+.31*u+.05*sin(8*u)*u],u=>.004+.018*(1-u),silvers);
  }
  flush(veins,net,'Celadon dendrites and hairline forks',silica);
  const stepMats=junctions.map((b,i)=>{const m=silica.clone();flush(b,net,['Character','Place','Event'][i]+' mineral junction',m);return m;});
  const gem=skin(...fault(.64),.055), lattice=skin(...trunk(.57),.055);
  light(0xffa54b,vec(gem.x+.75,gem.y+.18,gem.z+.55),18,7);
  light(0x89caca,vec(lattice.x-.7,lattice.y+.35,lattice.z+.85),14,7);
  light(0xffc46a,vec(.6*squash,2.1,-6.55),30,9);
  light(0xa5d9e3,vec(0,3,3.3),19,13);

  const poolX=-1.92,poolZ=2.45;
  function poolDist(x,z) {
    const u=(x-poolX)/2.24,v=(z-poolZ)/2.67, a=Math.atan2(v,u);
    return Math.hypot(u,v)+.082*sin(3*a+.5)+.055*cos(5*a)-.03*sin(8*a);
  }
  const path=z=>.65+1.16*sin(.45*z+.7);
  function terrain(x,z) {
    const d=poolDist(x,z),walk=exp(-Math.pow((x-path(z))/1.26,2));
    return .025+.11*sin(.73*z+.42*x)+(.16+.49*(1-walk))*(noise(x*1.25,z*1.25)-.38)+.11*sin(2*x+.38*z)*(1-walk)-.69*(1-ease((d-.76)/.39));
  }
  const floorB=batch(),groundRows=[];
  for(let j=0;j<=185;j++) {
    const z=-16+j*.25,row=[];groundRows.push(row);
    for(let i=0;i<=76;i++) {
      const x=(i-38)*.25, d=poolDist(x,z), trodden=exp(-Math.pow((x-path(z))/1.1,2));
      const c=dark.clone().lerp(slate,.25+.47*noise(x,z)).lerp(umber,.72*trodden).lerp(ochre,.26*exp(-Math.pow((d-1.04)/.09,2))).multiplyScalar(.8+.34*noise(x*4,z*4));
      row.push({p:vec(x*squash,terrain(x,z),z),c,uv:[x*.8,z*.8]});
      if(i&&j) {
        const p=groundRows[j-1][i-1],q=groundRows[j-1][i],r=row[i-1],s=row[i];
        for(const t of [[p,r,q],[s,q,r]]) tri(floorB,...t.map(v=>v.p),t.map(v=>v.c),t.map(v=>v.uv));
      }
    }
  }
  flush(floorB,shell,'Basalt shelf, dry path and recessed basin',rock);
  // Eroded shale flakes, deposited on the shore and against the walls rather than strewn evenly.
  const rubble=batch();
  for(let i=0;i<890;i++) {
    const z=-9+rand()*26,x=(rand()-.5)*12, d=poolDist(x,z);
    if(d<1.02 || (abs(x-path(z))<1.0 && rand()>.07)) continue;
    const w=(.04+.45*Math.pow(rand(),3))*(abs(x)>3.2?1.55:1),h=w*(.24+.55*rand()),angle=rand()*tau, n=5+floor(rand()*3),base=terrain(x,z)-.035;
    const c=basalt.clone().lerp(umber,rand()*.44).lerp(slate,rand()*.54),ring=[],cap=[];
    for(let k=0;k<n;k++) {const a=angle+k*tau/n, r=.72+.4*rand(); ring.push(vec((x+w*r*cos(a))*squash,base+w*.1*rand(),z+w*.69*r*sin(a)));
      cap.push(vec((x+w*(.48*r*cos(a)+.13))*squash,base+h*(.65+.35*rand()),z+w*.39*r*sin(a)));}
    for(let k=0;k<n;k++) {const m=(k+1)%n,tone=c.clone().multiplyScalar(.72+.37*rand());tri(rubble,ring[m],ring[k],cap[k],tone);tri(rubble,ring[m],cap[k],cap[m],tone);if(k>0&&k<n-1) tri(rubble,cap[0],cap[m],cap[k],c);}
  }
  flush(rubble,shell,'Banks of shale and alluvial gravel',dull);

  // Forest in three depth bands: crooked trunks and irregular hanging boughs grow
  // individually, so an approach to the opening changes their overlaps.
  const firs=batch();
  const woodFloor=(x,z)=>-.21+.35*sin(.46*x+.22*z)+.7*ease((-z-12)/12);
  for(let j=0;j<12;j++) for(let i=0;i<20;i++) {
    const x=(i-10)*2,z=-10-j*2.1, p=(a,b)=>vec(a,woodFloor(a,b),b),c=color(0x425c4e);
    tri(firs,p(x,z),p(x+2,z),p(x,z-2.1),c);tri(firs,p(x+2,z-2.1),p(x,z-2.1),p(x+2,z),c);
  }
  for(let i=0;i<92;i++) {
    const z=-12.5-rand()*18,x=(rand()-.5)*27;
    if(z> -19&&abs(x-.7)<2.1) continue;
    const h=1.8+rand()*3.15,lean=(rand()-.5)*.36,y=woodFloor(x,z)-.08;
    const tone=color(0x193d40).lerp(color(0x426a5e),rand()*.73),trunkCol=color(0x655d49);
    const tip=vec(x+lean,y+h,z),bottom=vec(x,y,z);
    for(let k=0;k<5;k++) { const a=k*tau/5,b=(k+1)*tau/5; tri(firs,vec(x+.075*cos(a),y,z+.075*sin(a)),vec(x+.075*cos(b),y,z+.075*sin(b)),tip,trunkCol); }
    for(let tier=0;tier<7;tier++) {
      const v=.22+tier*.105, p=bottom.clone().lerp(tip,v), peak=p.clone(); peak.y+=h*.17;
      const ring=[];
      for(let k=0;k<12;k++) {const a=k*tau/12+tier*.43,r=h*(1-v)*(.16+.13*(k%2)+.05*rand());
        ring.push(vec(p.x+r*cos(a),p.y-h*(k%2?.05:.005),p.z+r*sin(a)));}
      for(let k=0;k<12;k++) tri(firs,peak,ring[k],ring[(k+1)%12],tone.clone().multiplyScalar(.85+.18*rand()));
    }
  }
  flush(firs,outside,'Woodland silhouettes',dull);

  // Reflect the actual vault and opening, not a skybox. The low-resolution
  // reflection is cached until the eye or selected deposit changes; the water
  // continues to ripple using the host's clock without rendering a second scene.
  const waterY=-.19;
  const reflection=new T.WebGLRenderTarget(Math.round(360*clamp(aspect/1.6)+120),360);
  const waterMat=new T.ShaderMaterial({uniforms:{clock:{value:0},mirrorMap:{value:reflection.texture}},
    vertexShader:`varying vec3 world; varying vec4 clip; void main(){world=(modelMatrix*vec4(position,1.)).xyz;clip=projectionMatrix*viewMatrix*vec4(world,1.);gl_Position=clip;}`,
    fragmentShader:`varying vec3 world; varying vec4 clip; uniform float clock; uniform sampler2D mirrorMap;
    void main(){vec2 p=world.xz;float t=clock*.56;float swell=sin(8.*p.y+1.4*sin(2.4*p.x)+t)+.42*sin(18.*p.y+4.*p.x-1.2*t);
      vec2 uv=.5+.5*clip.xy/clip.w;vec2 warp=vec2(.006*sin(8.*p.x+3.*p.y+t),.011*swell+.003*sin(35.*p.y-2.*t));
      vec3 reflected=texture2D(mirrorMap,vec2(uv.x,1.-uv.y)+warp).rgb;
      vec3 view=normalize(cameraPosition-world);float fres=pow(1.-clamp(view.y,0.,1.),2.);
      vec3 water=mix(vec3(.015,.065,.076),reflected,.52+.42*fres)+vec3(.004,.011,.012)*(.65+.35*swell);
      gl_FragColor=vec4(water,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const surface=new T.PlaneGeometry(6*squash,7.7); surface.rotateX(-PI/2);
  const mirror=mesh(pool,'Rippling mineral water',surface,waterMat);mirror.position.set(poolX*squash,waterY,poolZ);
  const virtual=new T.PerspectiveCamera(), aimPoint=vec(0,0,0), up=vec(0,1,0), plane=new T.Plane(), clip=new T.Vector4(), corner=new T.Vector4();
  const lastPose=new T.Matrix4(),lastLens=new T.Matrix4();let mirrorDirty=true;
  waterMat.addEventListener('dispose',()=>reflection.dispose());
  mirror.onBeforeRender=(renderer,_scene,camera)=>{
    if(!mirrorDirty&&lastPose.equals(camera.matrixWorld)&&lastLens.equals(camera.projectionMatrix)) return;
    mirrorDirty=false;lastPose.copy(camera.matrixWorld);lastLens.copy(camera.projectionMatrix);
    camera.getWorldPosition(virtual.position);virtual.position.y=2*waterY-virtual.position.y;
    camera.getWorldDirection(aimPoint);aimPoint.y*=-1;virtual.lookAt(aimPoint.add(virtual.position));
    virtual.projectionMatrix.copy(camera.projectionMatrix);
    // The reflected camera looks forward with world up. Mirror vertically in
    // screen space, including the host camera's asymmetric inspection framing.
    virtual.projectionMatrix.elements[9]*=-1;
    virtual.updateMatrixWorld();plane.set(up,-waterY).applyMatrix4(virtual.matrixWorldInverse);
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    const m=virtual.projectionMatrix.elements;
    corner.set((Math.sign(clip.x)+m[8])/m[0],(Math.sign(clip.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
    clip.multiplyScalar(2/clip.dot(corner)); m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1;m[14]=clip.w;
    virtual.projectionMatrixInverse.copy(virtual.projectionMatrix).invert();
    const previous=renderer.getRenderTarget();mirror.visible=false;
    try {renderer.setRenderTarget(reflection);renderer.clear();renderer.render(scene,virtual);}
    finally {renderer.setRenderTarget(previous);mirror.visible=true;}
  };
  // Clip picking to exposed water as well as clipping it visually with the basin.
  const waterRay=mirror.raycast.bind(mirror);mirror.raycast=(ray,hits)=>{const found=[];waterRay(ray,found);for(const h of found) if(terrain(h.point.x/squash,h.point.z)<waterY) hits.push(h);};

  const eyeZ=Math.max(8.95,1.8+10.45*squash/(.849*Math.max(.32,aspect)));
  const eye=[.08,2.43+.07*(eyeZ-8.95),eyeZ], aim=[.03,1.94,-3.5];
  const targets={problem:gem.toArray(),demo:[poolX*squash,waterY,poolZ],engineering:lattice.toArray(),live:skin(1.98,-7.21,.09).toArray()};
  const anchors={problem:skin(...fault(.65),.14).toArray(),demo:[-1.49*squash,-.11,3.22],engineering:skin(...trunk(.69),.13).toArray(),live:[.55*squash,2.42,-7.65]};
  let selected;
  return {eye,aim,anchors,targets,update(seconds,state){
    waterMat.uniforms.clock.value=seconds;
    const step=state?.step;
    if(step===selected) return;
    selected=step;mirrorDirty=true;
    stepMats.forEach((m,i)=>{m.emissive.setHex(i===step?0xf1d18d:0x163e43);m.emissiveIntensity=i===step ? .88 : .59;});
  }};
};
})();
