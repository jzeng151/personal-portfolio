// The observer stays inside the pressure hull. The shorelines, lights, weather
// and tracking beacon live in the rotating Earth's coordinate system.
window.NightVisits.buildOrbit = function buildOrbit(T,scene,{aspect,images,cabin,twinkle=false,keepsakes:showProps=false}) {
  const portrait=T.MathUtils.clamp((1.22-aspect)/.76,0,1);
  const seat=1/Math.tan(T.MathUtils.degToRad(25));
  const distance=230+171*portrait, radius=100;
  const center=new T.Vector3(4*(1-portrait),-42+35*portrait,seat-distance);
  const sun=new T.Vector3(), day={value:0};
  let seed=1784;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function texture(image) {
    // Limit texture storage as well as the framebuffer on the low tier.
    if (NightQuality.low && image.width>2048) {
      const half=document.createElement('canvas');half.width=2048;half.height=1024;
      half.getContext('2d').drawImage(image,0,0,half.width,half.height);
      image=half;
    }
    const map=new T.Texture(image);
    map.wrapS=T.RepeatWrapping;map.wrapT=T.MirroredRepeatWrapping;map.needsUpdate=true;
    return map;
  }
  const noise=new T.DataTexture(Uint8Array.from({length:256*256*4},()=>random()*256),256,256);
  noise.wrapS=noise.wrapT=T.RepeatWrapping;
  noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter;
  noise.generateMipmaps=true;noise.needsUpdate=true;
  const uniforms={center:{value:center},radius:{value:radius},sun:{value:sun},day,clock:{value:0},
    atlas:{value:texture(images.earth)},lights:{value:texture(images.lights)},
    cloudMap:{value:texture(images.clouds)},grain:{value:noise}};
  const common=`
    varying vec2 st;
    varying vec3 point;
    uniform float day,radius,clock;
    uniform vec3 center,sun;
    uniform sampler2D grain,atlas,lights;
    vec4 noiseAt(vec2 p){return texture2D(grain,p/256.);}
    float sq(float x){return x*x;}
    vec3 dusk(vec3 ray){
      float d=length(ray-sun);
      return vec3(1.,.49,.25)*exp(-d*6.)*(.29+.94*day)
            +vec3(1.,.76,.42)*exp(-d*24.)*(.19+day);
    }
    vec3 air(vec3 ray,float height,float exposure){
      float warm=exp(-length(ray-sun)*3.9)*(.5+.9*day);
      vec3 blue=mix(vec3(.045,.30,.64),vec3(.97,.33,.14),warm);
      // Use the same incidence inside and outside the silhouette. A short
      // sunward crescent catches white light; the dark limb keeps only blue.
      float scatter=.16+.64*smoothstep(-.54,.64,exposure);
      float grazing=smoothstep(.60,.86,exposure);
      return blue*(scatter+.22*grazing)*exp(-height*.74)
        +vec3(.53,.71,.77)*(.32*scatter+.81*grazing)*exp(-height*3.9);
    }
  `;
  function sphere(size,segments,shader,options={}) {
    const material=new T.ShaderMaterial({uniforms,
      vertexShader:`varying vec3 point;varying vec2 st;
        void main(){
          point=(modelMatrix*vec4(position,1.)).xyz;
          st=uv;
          gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
        }`,fragmentShader:common+shader,...options});
    if (NightQuality.low && segments>96) segments/=2;
    const mesh=new T.Mesh(new T.SphereGeometry(size,segments,segments/2),material);
    mesh.position.copy(center);scene.add(mesh);return mesh;
  }

  // Signed distance to the limb keeps atmospheric scattering on the globe.
  const sky=sphere(940,64,`
    // The curtain follows the limb, not the screen. Keep the fine rays at
    // fixed longitudes while the higher folds drift across their bases.
    vec3 aurora(vec3 limb,float h){
      float u=dot(limb,vec3(.94,.33,.10));
      float west=smoothstep(-.11,.10,u)*(1.-smoothstep(.22,.33,u));
      float east=smoothstep(.35,.47,u)*(1.-smoothstep(.66,.80,u));
      float x=u*12.+clock*.062;
      float fold=noiseAt(vec2(x,7.)).g+.36*noiseAt(vec2(x*3.,1.)).r;
      float floorH=1.4+3.25*fold+.62*sin(x*3.)-8.*smoothstep(.55,.74,u);
      float y=h-floorH;
      float streak=noiseAt(vec2(396.*u+y*.07,clock*.023)).b;
      float veil=smoothstep(-1.5,.35,y)*exp(-max(y,0.)*.26);
      float curtain=.18*exp(-sq(y*.82))+veil*(.36+.56*streak);
      vec3 tint=mix(vec3(.01,.78,.58),vec3(.38,.13,.68),smoothstep(.1,7.,y));
      return tint*curtain*smoothstep(.12,.95,fold)*smoothstep(.22,.68,limb.y)*(.81*west+east);
    }
    vec3 galaxy(vec3 ray){
      vec2 p=ray.xy*vec2(15.,23.)+ray.z*7.;
      float dust=noiseAt(p).r*.44+noiseAt(p*3.).g*.28+noiseAt(p*9.).b*.17+noiseAt(p*32.).r*.11;
      float latitude=dot(ray,vec3(.39,.82,.13))+.15*(dust-.52);
      float band=exp(-sq(5.*latitude));
      float lane=exp(-sq(38.*latitude));
      float nursery=smoothstep(.42,.86,dust)*band;
      float flecks=pow(noiseAt(p*60.).a,7.);
      vec3 milk=mix(vec3(.12,.23,.42),vec3(.52,.29,.21),noiseAt(p*.46).g);
      return vec3(.006,.011,.033)+vec3(.037,.05,.108)*dust*(1.+band)
        +(milk*nursery+.26*flecks*band)*(1.-lane*.76);
    }
    void main(){
      vec3 ray=normalize(point-cameraPosition);
      vec3 axis=center-cameraPosition;
      float h=dot(ray,axis)>0.?max(0.,length(cross(axis,ray))-radius):radius;
      vec3 limb=normalize(ray*dot(ray,axis)-axis);
      float exposure=dot(limb,sun);
      vec3 color=galaxy(ray)*mix(.44,.84,smoothstep(4.,52.,h))+aurora(limb,h)*(1.-day);
      color+=air(ray,h,exposure)+dusk(ray)+vec3(.01,.029,.069)*exp(-h*.16);
      float d=length(ray-sun);
      float flare=exp(-abs(ray.y-sun.y)*285.)*exp(-d*7.);
      color+=day*vec3(1.,.93,.72)*(1.-smoothstep(.022,.024,d)+.64*exp(-d*36.)+.43*flare);
      gl_FragColor=vec4(color,1.);
    }`,{side:T.BackSide,depthWrite:false});
  sky.position.set(0,0,0);sky.renderOrder=-3;

  const stars=new T.BufferGeometry(), coords=[],flux=[];
  for(let i=0;i<18000;i++) {
    const y=random()*2-1, angle=random()*Math.PI*2, r=Math.sqrt(1-y*y);
    coords.push(r*Math.sin(angle)*760,y*760,r*Math.cos(angle)*760);
    flux.push(random(),random());
  }
  stars.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  stars.setAttribute('flux',new T.Float32BufferAttribute(flux,2));
  const points=new T.Points(stars,new T.ShaderMaterial({
    uniforms:{clock:uniforms.clock},defines:twinkle?{TWINKLE:1}:{},
    vertexShader:`attribute vec2 flux;varying vec3 tint;uniform float clock;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        float light=pow(flux.x,6.);
        gl_PointSize=1.45+light*3.6+pow(light,26.)*8.;
        tint=mix(vec3(.6,.81,1.),vec3(1.,.88,.72),flux.y)*(.35+light*1.26);
        #ifdef TWINKLE
          // Two slow beats per star. Vary the light, never the position.
          float phase=flux.y*124.7;
          float pulse=sin(phase+clock*(1.1+flux.x*1.7))*.35+sin(phase*3.7+clock*.93)*.15;
          tint*=1.1+pulse;
          gl_PointSize+=.84+light*1.45;
        #endif
      }`,
    fragmentShader:`varying vec3 tint;
      void main(){vec2 p=gl_PointCoord-.5;float r=dot(p,p);
        gl_FragColor=vec4(tint*(exp(-r*60.)+.14*exp(-r*12.)),1.);}`,
    depthWrite:false,transparent:true,blending:T.AdditiveBlending}));
  scene.add(points);

  const earth=sphere(radius,256,`
    uniform sampler2D cloudMap;
    void main(){
      vec3 n=normalize(point-center), ray=normalize(point-cameraPosition);
      float mu=max(.0,dot(n,-ray));
      float l=dot(n,sun);
      float light=smoothstep(-.25,.32,l);
      vec3 base=texture2D(atlas,st).rgb;
      float water=smoothstep(.04,.20,base.b-base.g);
      vec3 ground=mix(base*vec3(1.22,1.25,1.2),vec3(.025,.18,.38),water);
      float glint=pow(max(0.,dot(reflect(ray,n),sun)),34.);
      ground+=vec3(.79,.74,.53)*glint*water;
      vec2 skyUV=st+vec2(clock*.00021,.0);
      float cloud=texture2D(cloudMap,skyUV).r;
      float shadow=texture2D(cloudMap,skyUV-vec2(.00086,.00055)).r;
      float turbulence=noiseAt(st*vec2(6800.,3400.)).r-.5;
      float cover=smoothstep(.12,.73,cloud+.09*turbulence);
      ground*=1.-.57*shadow;
      vec3 city=vec3(1.,.66,.27)*texture2D(lights,st).r*1.8;
      city+=vec3(1.,.39,.10)*texture2D(lights,st,2.9).r*.94;
      vec3 dark=vec3(.016,.048,.10)+ground*vec3(.04,.12,.19)+city*(1.-.74*cover);
      vec3 color=mix(dark,ground*(.64+.55*max(0.,l)),light);
      vec3 sky=mix(vec3(.16,.30,.49),vec3(1.,.96,.92),light);
      float front=cloud-shadow;
      color=mix(color,sky*(.45+.61*cloud+front*.58+turbulence*.17),cover*.94);
      float haze=pow(1.-mu,3.);
      color=mix(color,mix(vec3(.05,.21,.48),vec3(.36,.68,1.),light),haze*(.65+.27*light));
      color+=air(ray,mu*mu*79.,l)+dusk(ray)*(.2+.45*haze);
      gl_FragColor=vec4(color,1.);
    }`);
  earth.name='Earth';
  cabin ??= NightVisits.satellite(T,aspect,portrait);
  scene.add(cabin);
  // Keep the original scope glass on its fittings, including in Studio.
  const scopes=cabin.children.filter(o=>o.material?.map?.isCanvasTexture && o.geometry?.type==='PlaneGeometry');
  const switches=[], feed={value:1};
  let illuminate, selector, needle;
  if(showProps && scopes.length===2){
    const steel=new T.MeshPhongMaterial({color:0x506379,shininess:30});
    const gasket=new T.MeshPhongMaterial({color:0x111927});
    const brass=new T.MeshPhongMaterial({color:0xb98044,shininess:42});
    const box=new T.BoxGeometry();
    function part(x,y,z,w,h,d,finish){
      const body=new T.Mesh(box,finish);body.scale.set(w,h,d);body.position.set(x,y,z);
      cabin.add(body);return body;
    }
    // A pair of enamel rockers mounted on the field camera's upper flange.
    // Their pivots, side cheeks and legends all share cabin coordinates.
    const w=Math.min(.312,.34*aspect),h=Math.min(.128,w*.69);
    const x=-.369*aspect, top=scopes[0].position.y+scopes[0].geometry.parameters.height/2;
    const y=top+.052+h*.5;
    part(x,y-.012,.348,2.19*w,h+.062,.117,steel);
    part(x,y,.408,2.13*w,h+.035,.041,gasket);
    part(x,y,.429,.016,h+.021,.023,steel);
    for(const side of [-1,1]){
      part(x+side*w*1.05,y,.432,.012,h+.027,.032,brass);
      part(x+side*w*.72,top+.016,.362,.039,.074,.07,steel);
    }
    function rocker(side){
      const pivot=new T.Group();pivot.position.set(x+side*.51*w,y,.439);cabin.add(pivot);
      const key=new T.Mesh(box,steel);key.scale.set(w-.011,h,.039);pivot.add(key);
      for(const edge of [-1,1]){
        const hinge=new T.Mesh(box,gasket);hinge.scale.set(w-.016,.009,.018);
        hinge.position.set(0,edge*h*.51,.006);pivot.add(hinge);
      }
      const paint=document.createElement('canvas');paint.width=512;paint.height=Math.round(512*h/w);
      const map=new T.CanvasTexture(paint);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
      const face=new T.Mesh(new T.PlaneGeometry(w-.016,h-.008),new T.MeshBasicMaterial({map}));
      face.position.z=.0205;pivot.add(face);switches.push(face);
      function label(lit){
        const c=paint.getContext('2d'),H=paint.height;
        const tint=side<0?'#ffe1a0':lit?'#cfe5fc':'#8affec';
        const enamel=c.createLinearGradient(0,0,0,H);
        enamel.addColorStop(0,'#728392');enamel.addColorStop(.07,'#30445b');
        enamel.addColorStop(.5,'#192c42');enamel.addColorStop(.89,'#142033');enamel.addColorStop(1,'#060e18');
        c.fillStyle=enamel;c.fillRect(0,0,512,H);
        c.fillStyle='#060e16';c.fillRect(448,14,47,H-28);
        c.fillStyle='#89949a';c.fillRect(448,H-16,47,4);
        c.fillStyle='#09121f';c.fillRect(0,0,8,H);c.fillRect(504,0,8,H);
        c.fillStyle=lit?'#040a13':'#bfcdd0';c.fillRect(10,4,492,5);
        if(lit){c.fillStyle='#697c8c';c.fillRect(11,H-12,490,6);}
        c.strokeStyle=c.fillStyle=tint;c.lineWidth=8;c.lineCap='round';
        c.save();c.translate(83,H/2);c.beginPath();c.arc(0,0,side<0?53:27,0,Math.PI*2);c.stroke();
        if(side<0){
          c.beginPath();c.ellipse(0,0,24,52,0,0,Math.PI*2);c.stroke();c.fillRect(-49,-4,98,8);
        }else if(lit){
          c.beginPath();c.arc(-7,5,32,0,Math.PI*2);c.fill();
          c.fillStyle='#192936';c.beginPath();c.arc(10,-7,31,0,Math.PI*2);c.fill();
        }else for(let i=0;i<8;i++){
          c.rotate(Math.PI/4);c.fillRect(41,-5,19,10);
        }
        c.restore();
        c.font=`bold ${Math.min(101,Math.round(H*.41))}px Consolas,monospace`;c.textBaseline='middle';
        c.fillText(side<0?'VISIT':lit?'NIGHT':'FIRST',155,H*.31,288);
        c.fillText(side<0?'FIELD':lit?'PASS':'LIGHT',155,H*.70,288);
        const strip=side<0?'#ffc465':lit?'#9ac9ff':'#7dffe9';
        c.fillStyle=c.shadowColor=strip;c.shadowBlur=14;c.fillRect(464,H*.22,14,H*.56);
        c.fillStyle='#ffffffbb';c.fillRect(466,H*.23,4,H*.54);c.shadowBlur=0;map.needsUpdate=true;
      }
      label(false);
      return {pivot,label};
    }
    rocker(-1).pivot.rotation.x=.11;
    const light=rocker(1);
    let daylit=false;
    illuminate=(value,motion)=>{
      if(value!==daylit){daylit=value;light.label(value);}
      const aim=value?-.18:.18;
      light.pivot.rotation.x+=(aim-light.pivot.rotation.x)*(motion ? .28 : 1);
    };
    // On wider rails the same four-detent selector can be turned directly.
    // The narrow bay keeps the knob on the pull-out instrument instead.
    const gap=2*scopes[1].position.x-scopes[1].geometry.parameters.width-.09;
    if(gap>.23){
      const panel=Math.min(.42,gap),cy=scopes[1].position.y;
      part(0,cy,.345,panel,.27,.116,steel);
      const backing=document.createElement('canvas');backing.width=Math.round(panel*1600);backing.height=400;
      const ink=backing.getContext('2d'),cx=backing.width/2;
      const enamel=ink.createLinearGradient(0,0,cx,400);
      enamel.addColorStop(0,'#314457');enamel.addColorStop(.64,'#132131');enamel.addColorStop(1,'#192b40');
      ink.fillStyle=enamel;ink.fillRect(0,0,cx*2,400);
      ink.strokeStyle='#080e18';ink.lineWidth=10;ink.strokeRect(4,4,cx*2-8,392);
      ink.fillStyle='#8798a6';ink.fillRect(10,9,cx*2-20,4);
      function disc(x,y,r,finish){
        ink.fillStyle=finish;ink.beginPath();ink.arc(x,y,r,0,Math.PI*2);ink.fill();
      }
      for(const side of [-1,1]){
        ink.save();ink.translate(cx+side*cx*.85,200);
        disc(0,3,21,'#576979');disc(0,0,21,'#060b14');disc(0,0,14,'#becbd3');disc(0,4,12,'#68798b');
        ink.rotate(-side*.62);ink.fillStyle='#101623';ink.fillRect(-13,-3,26,6);ink.restore();
      }
      // Line the stops up with the index at the raised end of the spindle.
      const fit=Math.min(1,cx/310);
      ink.save();ink.translate(cx,216);ink.scale(fit,fit);
      disc(0,4,159,'#56677b');disc(0,0,159,'#050b13');
      ink.rotate(Math.PI/4);
      for(let i=0;i<4;i++){
        ink.fillStyle='#ffd385';ink.fillRect(-12,-155,24,34);ink.rotate(Math.PI/2);
      }
      ink.restore();
      ink.fillStyle='#d3e5e7';ink.textAlign='center';ink.font='bold 42px Consolas,monospace';
      for(const [text,side,y] of [['WATER',-1,73],['SOIL',1,73],['RETURN',-1,366],['WEATHER',1,366]]){
        const room=cx-126*fit;
        ink.fillText(text,cx+side*(cx-room*.5),y,room-23);
      }
      const map=new T.CanvasTexture(backing);map.colorSpace=T.SRGBColorSpace;
      selector=new T.Mesh(new T.PlaneGeometry(panel-.01,.253),new T.MeshBasicMaterial({map}));
      selector.position.set(0,cy,.405);cabin.add(selector);
      needle=new T.Group();needle.position.set(0,cy+.005,.41);cabin.add(needle);
      needle.scale.setScalar(fit);
      const collar=new T.Shape();
      for(let i=0;i<80;i++){
        const angle=i*Math.PI/40, r=i%4<2?.064:.074;
        const x=Math.cos(angle)*r, y=Math.sin(angle)*r;
        if(i)collar.lineTo(x,y);else collar.moveTo(x,y);
      }
      collar.closePath();
      const flutes=new T.ExtrudeGeometry(collar,{depth:.025,bevelSegments:1,bevelThickness:.004,bevelSize:.002});
      needle.add(new T.Mesh(flutes,new T.MeshPhongMaterial({color:0xf8a44c,emissive:0x722e09,shininess:28})));
      const cap=new T.Mesh(new T.CylinderGeometry(.054,.059,.011,40),
        new T.MeshPhongMaterial({color:0x495059,emissive:0x15212c,shininess:12}));
      cap.rotation.x=Math.PI/2;cap.position.z=.034;needle.add(cap);
      const spindle=new T.Mesh(new T.CylinderGeometry(.008,.012,.004,20),new T.MeshPhongMaterial({color:0xcedad8,emissive:0x646155}));
      spindle.rotation.x=Math.PI/2;spindle.position.z=.041;needle.add(spindle);
      const index=new T.Mesh(box,new T.MeshBasicMaterial({color:0xffce72}));
      index.scale.set(.017,.052,.006);index.position.set(0,.044,.042);needle.add(index);
    }
    // Repaint the existing scope, not an overlay in front of the glass.
    // A returning downlink scans once across both physical CRTs, in UV space.
    for(const glass of scopes){
      const {width,height}=glass.geometry.parameters;
      glass.material.map.image.height=Math.round(640*height/width);
      glass.material.onBeforeCompile=shader=>{
        shader.uniforms.downlink=feed;
        shader.fragmentShader='uniform float downlink;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          float d=vMapUv.x-(downlink*1.18-.09);
          diffuseColor.rgb*=1.-.68*smoothstep(-.008,.008,d);
          diffuseColor.rgb+=vec3(.19,.85,.7)*exp(-abs(d)*66.);
        `);
      };
    }
  }
  const keepsakes=showProps && window.NVPerch?.model?.(T,'soilsense');
  if (keepsakes) {
    // A bolted shelf just above the right instrument. Its depth and the scale
    // of the keepsakes follow the pressure hull, not the size of a CSS button.
    const scale=.156-.04*portrait, x=.727*aspect-1.34*scale, y=-.551+.087*portrait;
    keepsakes.position.set(x,y,.443);
    keepsakes.scale.setScalar(scale);
    cabin.add(keepsakes);
    // The tray is cabin hardware, not part of the shared book or chart hit
    // model. Work in shelf units so even the short rail fits the same feet.
    const tray=new T.Group();tray.position.copy(keepsakes.position);tray.scale.setScalar(scale);cabin.add(tray);
    const iron=0x2c4051, zinc=0x92a7ad, gold=0xe8aa58, leather=0xb36434;
    const bars=[],bar=(x,y,z,w,h,d,color)=>bars.push([x,y,z,w,h,d,color]);
    bar(0,-.075,-.28,2.78,.15,1.15,iron);
    bar(0,-.015,.29,2.8,.127,.068,0x516477);
    bar(0,.044,.30,2.8,.024,.067,zinc);
    bar(0,-.045,.326,2.77,.024,.012,gold);
    for(const side of [-1,1]){
      bar(side*1.27,-.35,-.53,.14,.52,.49,iron);
      bar(side*1.34,.06,.02,.10,.24,.59,iron);
      bar(side*1.34,.18,.02,.10,.025,.59,zinc);
      bar(side*1.34,.045,.336,.066,.066,.026,gold);
      // Shoes holding the front two legs of the little brass tripod.
      bar(-.182+side*.21,.015,.16,.135,.03,.13,0x1b232c);
      bar(-.182+side*.21,.034,.16,.129,.015,.12,zinc);
    }
    // A webbing strap runs just below the cover emblem, with the ribbon free.
    bar(-.89,.17,.186,.69,.067,.026,leather);
    bar(-.89,.193,.20,.69,.009,.009,gold);
    for(const at of [-1.229,-.551]){
      bar(at,.097,.02,.042,.194,.36,iron);
      bar(at,.17,.204,.062,.091,.023,gold);
      bar(at,.17,.218,.032,.051,.012,leather);
    }
    const loop=new T.TorusGeometry(.197,.021,7,28);
    const lining=new T.MeshPhongMaterial({color:gold,emissive:0x532918,shininess:33});
    for(const at of [.451,.95]){
      const ring=new T.Mesh(loop,lining);ring.position.set(at,.106,0);ring.rotation.x=Math.PI/2;tray.add(ring);
      for(const side of [-1,1])bar(at+side*.19,.052,.03,.047,.12,.055,zinc);
    }
    const rack=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshPhongMaterial({shininess:22}),bars.length);
    const pose=new T.Object3D();
    bars.forEach(([x,y,z,w,h,d,color],i)=>{
      pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.updateMatrix();
      rack.setMatrixAt(i,pose.matrix);rack.setColorAt(i,new T.Color(color));
    });
    tray.add(rack);
  }

  // Radius and angular coordinates keep the target attached to Kansas, not
  // the viewport. The translucent texture is depth-tested against the hull.
  const target=document.createElement('canvas');target.width=target.height=256;
  const c=target.getContext('2d');c.translate(128,128);
  c.shadowColor='#10222e';c.shadowBlur=12;c.strokeStyle='#ffeabc';c.fillStyle='#fff6c9';
  c.lineWidth=6;
  if(!showProps){
    c.beginPath();c.arc(0,0,48,0,Math.PI*2);c.stroke();
    c.beginPath();c.arc(0,0,14,0,Math.PI*2);c.fill();
  }
  for(let i=0;i<4;i++){
    c.beginPath();c.arc(0,0,80,-.45,.45);c.stroke();c.fillRect(93,-3,26,6);c.rotate(Math.PI/2);
  }
  if(showProps){
    c.fillStyle='#092230';c.lineJoin='round';c.beginPath();
    c.moveTo(-53,-40);c.lineTo(27,-40);c.lineTo(53,-14);c.lineTo(53,40);c.lineTo(-53,40);c.closePath();c.fill();c.stroke();
    c.shadowBlur=0;c.fillStyle='#ffe6a5';c.font='bold 56px Consolas,monospace';c.textAlign='center';c.fillText('07',-2,20);
  }
  const mark=new T.CanvasTexture(target);mark.colorSpace=T.SRGBColorSpace;
  const lock=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:mark,transparent:true,depthWrite:false}));
  const lat=T.MathUtils.degToRad(38),lon=T.MathUtils.degToRad(-99);
  lock.position.set(Math.cos(lat)*Math.cos(lon),Math.sin(lat),-Math.cos(lat)*Math.sin(lon)).multiplyScalar(radius+1.6);
  // Tangent to the globe even during a pan; the stencil turns with Kansas.
  lock.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),lock.position.clone().normalize());
  lock.rotateZ(.32);
  earth.add(lock);
  const canvas=document.getElementById('world-view');
  const hover=new T.Raycaster(), pointer=new T.Vector2();
  const surface=new T.Sphere(center,radius);
  let camera,active=false;
  // The controls sit in the recess between the two instruments. Leave
  // the glass clear when the visitor moves past the console to the window.
  const keys=document.getElementById('visit-caption');
  // A late survey panel hides its unmapped controls until the next frame.
  // The shelf is already in place and must keep focus while the reader pauses frames.
  const perch=keepsakes ? document.querySelector('.nv-place[data-place=soilsense] .nv-perch') : null;
  if(perch) perch.style.visibility='inherit';
  const mount=new T.Vector3(0,-.694-.052*portrait,.416), point=new T.Vector3();
  scene.onAfterRender=(_renderer,_scene,view)=>{
    camera=view;
    point.copy(mount).project(view);
    const x=(1+point.x)*50, y=(1-point.y)*50;
    const beyond=point.z>1 || x<0 || x>100 || y<0 || y>101;
    keys.classList.toggle('past-console',beyond);
    if (!beyond) {
      keys.style.setProperty('--mount-x',x+'%');
      keys.style.setProperty('--mount-y',y+'%');
    }
  };
  function pick(ray){
    return ray.ray.intersectsSphere(surface) && !ray.intersectObject(cabin,true).length;
  }
  function track(e){
    const hit=camera && e.type==='pointermove' && !e.buttons && e.pointerType==='mouse';
    if(hit){
      const rect=canvas.getBoundingClientRect();
      pointer.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
      hover.setFromCamera(pointer,camera);
    }
    active=hit && pick(hover);
    canvas.classList.toggle('earth-hover',!!active);
  }
  const events=new AbortController();
  for(const type of ['pointermove','pointerleave','pointerdown']) canvas.addEventListener(type,track,{signal:events.signal});
  let lastTurn,fromAngle,started;
  function update(t,s){
    uniforms.clock.value=t;

    day.value=s.sunrise?1:0;
    sun.set(-.82,.48,-.127+1.15*day.value).normalize();
    earth.rotation.set(.3+portrait*.16,.12+Math.sin(t*.038)*.21,-.32,'ZXY');
    lock.scale.setScalar(showProps?15+15*portrait:9.8+10*portrait);
    lock.material.opacity=active ? 1 : .91+.09*Math.cos(3.6*t);
    illuminate?.(!!day.value,s.motion);
    if(needle){
      const turn=(1.5-(s.surveyTurns||0))*Math.PI/2;
      if(turn!==lastTurn){
        fromAngle=lastTurn===undefined?turn:needle.rotation.z;
        lastTurn=turn;started=performance.now();
      }
      const fraction=s.motion?Math.min(1,(performance.now()-started)/160):1;
      needle.rotation.z=turn+(fromAngle-turn)*(1-fraction)**3;
    }
    feed.value=s.motion && s.downlink ? Math.min(1,(performance.now()-s.downlink)/840) : 1;
    cabin.userData.illuminate(day.value,t);
  }
  const side=Math.min(1,aspect);
  const stops=[
    {name:'Earthrise',eye:[0,0,seat],aim:[0,0,0],fov:50},
    {name:'Observation glass',eye:[.12*side,.13,1.46],aim:[.06*side,.03,0],fov:43},
    {name:'Western limb',eye:[-.57*aspect,.04,1.86],aim:[-.41*aspect,.03,0],fov:48},
    {name:'Survey console',eye:[.37*aspect,-.22,1.88],aim:[.27*aspect,-.36,0],fov:49},
    {name:'Ground track',eye:[0,-.05,1.18],aim:[.02,-.17,0],fov:38},
  ];
  // Lower the seated eye just enough to include the bottom row on a wide
  // display. No model moves in response to the visitor's look direction.
  if(showProps){
    stops[0].aim[1]=-.11*(1-portrait);
    // Look back across the entire workbench from the survey seat.
    stops[3].eye=[.22*aspect,-.255,1.98];
    stops[3].aim=[-.085*aspect,-.47,0];
  }
  return {stops,pick,update,scopes,keepsakes,switches,selector,lock,limits:[Math.min(25,aspect*23),14],
    dispose(){
      events.abort();canvas.classList.remove('earth-hover');
      perch?.style.removeProperty('visibility');
      keys.classList.remove('past-console');
      keys.style.removeProperty('--mount-x');keys.style.removeProperty('--mount-y');
    },
    inspect:()=>({eye:[0,.06,1.59],aim:[-.22*(1-portrait),-.16-.10*portrait,0],fov:44})};
};
