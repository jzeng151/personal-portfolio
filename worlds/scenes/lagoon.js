// The wisteria pond. World coordinates are metres; the still waterline is y = 0.
window.NightVisits.buildGarden = function buildGarden(T, scene, {aspect, keepsakes:visit, images}) {
  const {sin, cos, PI, abs, max, min} = Math;
  const tau = PI*2, clock = {value:0}, ink = new T.Color();
  let seed = 9193;
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  const span = (a,b) => a + random()*(b-a);
  const choose = list => list[Math.floor(random()*list.length)];
  const clamp = v => max(0,min(1,v));
  const phone = clamp((1.24-aspect)/.78);
  const stops = [
    {name:'Wisteria pond', eye:[0,2.18,19], aim:[visit ? 2.26 : -.52+2.76*phone,1.66,0], fov:48+13*phone},
    {name:'Water lilies', eye:[1.17,1.62,12.2], aim:[.54+1.8*phone,1.36,0], fov:54+14*phone},
    {name:'Firefly bend', eye:[-1.27,1.92,7.5], aim:[2.4,1.72,0], fov:58+14*phone},
    {name:'The workshop', eye:[1.43,2.04,3.52], aim:[3,1.98,0], fov:58+9*phone}
  ];
  // Lay the foreground out once in metres, in the first camera's bearing.
  // The bend is narrower on a phone; the shore on the right comes closer.
  if(visit){
    stops[1].eye[0]+=.20*phone;
    // Give the upstage wing room beside the bend. The tread spline and
    // the camera share this stop; moving just the camera strands the path.
    stops[2].eye[0]=1.42+.58*phone;
    // On a very short screen leave the sign beside the longest label,
    // which can appear as soon as a second step is requested. Raise the
    // eye, not the aim: both treads need visible depth to take a tap.
    const low=clamp((232-innerHeight)/52);
    stops[0].aim[0]-=min(4*low,clamp((360-innerWidth)/28));
    stops[0].eye[1]+=.5*low;
    // The finder and its label reach 76px down. At the bend the wooden
    // rim crosses the label on narrow windows even before the letters do.
    const headroom=min(.58,88/innerHeight), shortfall=max(0,headroom-88/320);
    stops[1].aim[1]+=12*shortfall;
    const bend=stops[2];
    bend.aim[1]+=max(10*shortfall,9*(headroom-.25)*clamp((540-innerWidth)/100))+.58*clamp((headroom-.20)/.07);
    // Step back as we look higher to keep the whole entrance in frame.
    const workshop=stops[3], stepBack=max(clamp((.87-aspect)/.41),.25+2*headroom);
    workshop.eye=[1.43-.93*stepBack,2.04,3.52+1.87*stepBack];
    workshop.aim[1]+=max(0,3*headroom-.32*phone)+2.5*max(0,headroom-.32);
    // Centre the cottage sooner in portrait. The 4.41m plaque projects
    // .55m from the wall; open the lens only if the ends would be cropped.
    bend.aim[0]+=.6*clamp((.56-aspect)/.12);
    for(const stop of [bend,workshop]){
      const depth=Math.hypot(3-stop.eye[0],stop.eye[2])-.55;
      stop.fov=max(stop.fov,360/PI*Math.atan2(2.36,aspect*depth));
    }
  }
  const bearing = -Math.atan2(2.26,19);
  const pondFrame = new T.Matrix4().makeRotationY(bearing).setPosition(0,0,19);
  const pondPoint = (x,y,depth) => new T.Vector3(x,y,-depth).applyMatrix4(pondFrame);
  const cube = new T.BoxGeometry(), flat = new T.PlaneGeometry();
  const add = object => {scene.add(object);return object;};
  function shader(vertexShader,fragmentShader,options={}) {
    return new T.ShaderMaterial({uniforms:{clock},vertexShader,fragmentShader,...options});
  }
  const noiseField=`
    float hash(vec2 p){
      vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
      a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
    }
    float noise2(vec2 p){
      vec2 k=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(k),hash(k+vec2(1.,0.)),f.x),
                 mix(hash(k+vec2(0.,1.)),hash(k+1.),f.x),f.y);
    }`;
  const obj=new T.Object3D(), houseFrame=new T.Matrix4().makeRotationY(-.465).setPosition(3,0,0);
  const doorPoint = new T.Vector3(0,2.25,.427).applyMatrix4(houseFrame);
  // Arc sampled by distance so the slabs never merge on the tight turns.
  const trail=new T.CatmullRomCurve3([
    ...(visit ? [pondPoint(-.38*phone,0,0),pondPoint(-.48*phone,0,4.95),pondPoint(.11,0,6.54)] :
      [new T.Vector3(2.7,0,19),new T.Vector3(2.74,0,16.4)]),
    new T.Vector3(stops[1].eye[0]-.01,0,12.2),new T.Vector3(stops[2].eye[0],0,7.5),
    new T.Vector3(visit ? .76+.61*phone : -.34,0,5.05),new T.Vector3(2.03,0,2.05)
  ]);
  const posts=[[-1.32,10.36],[.24,6.25],[3.78,2.41],[.56,1.15],[-6.39,1],[7.27,8.3]];
  // The reflected lens reverses the horizontal axis. Sample its image at
  // the actual water surface, independently of the painted light above it.
  const mirror=new T.WebGLRenderTarget(aspect<1?384:768,aspect<1?704:432);
  const lens=new T.PerspectiveCamera(),up=new T.Vector3(0,1,0),look=new T.Vector3();
  if(visit)mirror.texture.magFilter=mirror.texture.minFilter=T.NearestFilter;
  const water=shader(`
    varying vec3 p;
    varying vec4 projected;
    void main(){
      p=(modelMatrix*vec4(position,1.)).xyz;
      projected=projectionMatrix*viewMatrix*vec4(p,1.);
      gl_Position=projected;
    }`, `
    varying vec3 p;
    varying vec4 projected;
    uniform sampler2D reflection;
    uniform vec2 piles[4];
    uniform float clock;
    ${noiseField}
    float wave(vec2 point,vec2 centre,float phase){
      float age=mod(clock*.43+phase,1.9);
      float d=abs(length(point-centre)-age);
      return (1.-step(.028,d)+.54*step(.112,d)*(1.-step(.144,d)))*(1.-smoothstep(.7,1.86,age));
    }
    void main(){
      vec2 uv=projected.xy/projected.w*vec2(-.5,.5)+.5;
      ${visit ? `
      // Sample the live mirror once. Ripples change the light on the water,
      // never the position of a reflected window or drawing.
      vec3 paint=sqrt(texture2D(reflection,uv).rgb);
      vec2 q=vec2(.993*p.x+.118*p.z,.993*p.z-.118*p.x);
      float farBank=smoothstep(14.,35.,length(p.xz-vec2(0.,19.)));
      vec3 col=vec3(9.,40.,72.)+paint*vec3(112.,108.,115.);
      // Let the blue show through even the brightest band of sunset.
      float amber=smoothstep(.73,.96,paint.r)*smoothstep(.77,.97,paint.g)
        *(1.-smoothstep(.85,.98,paint.b));
      col=mix(col,vec3(211.,158.,111.),amber*.72);
      col=mix(col,vec3(30.,85.,109.),farBank*.86);
      // Interlocking pools of light at fixed positions on the pond. Only a
      // few short crests catch the sun; the darks stay connected underneath.
      vec2 tile=floor(q*vec2(29.,24.))/vec2(29.,24.);
      float t=clock*.42;
      float swell=noise2(tile*vec2(.87,2.8)+vec2(t*.3,t*.24));
      float wind=noise2(tile*vec2(2.4,6.4)-vec2(.34*t,.24*t));
      float wavelet=sin(tile.y*19.+swell*6.+1.3*t+tile.x*1.4);
      float crest=step(.82,wavelet)*smoothstep(.58,.86,wind);
      float light=floor((.65*swell+.35*wind)*6.)-2.5;
      col+=(light*vec3(3.,6.,6.)+crest*vec3(51.,71.,57.))*(1.-farBank);
      gl_FragColor=vec4(col/255.,1.);
      ` : `
      // A short, symmetric brush softens vertical seams without bending them.
      vec2 brush=vec2(.0018,0.);
      vec3 image=.5*texture2D(reflection,uv).rgb+.25*(texture2D(reflection,uv-brush).rgb+texture2D(reflection,uv+brush).rgb);
      vec3 ray=normalize(p-cameraPosition);
      vec3 deep=mix(vec3(.105,.096,.29),vec3(.078,.185,.45),smoothstep(.13,.73,-ray.y));
      vec3 base=mix(deep,image,.48-.29*abs(ray.y));
      // Group the still tones first. Only the strokes pulse, so a pane or
      // timber never jumps between bands as the surface catches light.
      vec3 col=mix(base,floor(base*10.+.5)/10.,.86);
      vec2 scale=vec2(17.,37.);
      vec2 g=floor(p.xz*scale);
      float offset=hash(vec2(g.y,7.));
      g.x=floor(p.x*scale.x+offset);
      vec2 point=(g+.5-vec2(offset,0.))/scale;
      float wind=noise2(g*vec2(.067,.62)+clock*vec2(.19,.37))-.5;
      float wavelet=noise2(g*vec2(.17,1.21)-clock*vec2(.43,.45))-.5;
      float ripple=wave(point,vec2(-.33,13.87),.89)+wave(point,vec2(-3.73,9.6),.55)
        +wave(point,vec2(1.7,5.19),.74)+wave(point,vec2(5.,3.),.24);
      ripple*=step(-.12,wavelet);
      float light=smoothstep(.24,.62,wind+.48*wavelet);
      float moon=exp(-abs(ray.x-(-.087))*18.)*exp(-abs(ray.y+.28)*5.)*max(0.,-ray.z);
      col+=vec3(.42,.68,1.)*(light*(.105+moon*.63)+ripple*.18);
      // Dark water at the foot of the piles; broken ribbons of amber below
      // the lanterns, converging on the reflection as the eye moves.
      float amber=0.;
      for(int i=0;i<4;i++){
        vec2 delta=point-piles[i];
        float side=abs(delta.x*ray.z-delta.y*ray.x),along=-dot(delta,ray.xz);
        col*=.44+.56*smoothstep(.12,.54,length(delta));
        amber+=exp(-side*7.-abs(along-1.2)*.83)*smoothstep(-.3,.58,along);
      }
      col+=vec3(1.,.55,.18)*amber*(.072+.48*light);
      col+=vec3(.34,.19,.095)*light*smoothstep(.31,.89,image.r);
      gl_FragColor=vec4(col,1.);
      `}
    }`,{uniforms:{clock,reflection:{value:mirror.texture},piles:{value:posts.slice(0,4).flat()}}});
  const pond=add(new T.Mesh(flat,water));pond.rotation.x=-PI/2;pond.scale.set(140,140,1);pond.renderOrder=1;
  const reflect=NightQuality.reflection(T,mirror);
  let mirrorKey,printing=false;
  scene.onBeforeRender=(renderer,stage,camera)=>{
    if(printing || camera===lens || !reflect(camera,clock.value,mirrorKey))return;
    lens.projectionMatrix.copy(camera.projectionMatrix);
    lens.position.copy(camera.position).reflect(up);
    lens.up.copy(up).applyQuaternion(camera.quaternion).reflect(up);
    lens.lookAt(camera.getWorldDirection(look).reflect(up).add(lens.position));
    const previous=renderer.getRenderTarget();pond.visible=false;
    try{renderer.setRenderTarget(mirror);renderer.render(stage,lens);}
    finally{renderer.setRenderTarget(previous);pond.visible=true;}
  };

  const view={stops,doorPoint,mirror,
    dispose(){mirror.dispose();},
    inspect(){return {eye:[1.72,2.23,2.55],aim:[2.82,2.22,.38],fov:48+22*phone};}
  };
  // Classic animates the print on the door. The garden only borrows the
  // stamp as a stand-in until the stage has a live reel.
  // One body stamp with the four poses of the foot and wing cycle.
  const stamp=[
    '........rr....','.......rrr....','.......kkk....','......kwwwky..',
    '.....kkwkwkyy.','....kwwwwwkr..','...kwwwwwwwk..','kkkwwwwwwwwwk.',
    'kwwwgwwwwwwwk.','.kwggwwwwwwwk.','..kgwwwwwwwk..','....kkwwwkk...'
  ];
  if(visit)return paintedPond();

  const pixels=add(new T.InstancedMesh(cube,new T.MeshBasicMaterial(),160));
  pixels.frustumCulled=false;
  const palette={k:0x231628,w:0xfffafa,g:0x8595a1,r:0xd33739,y:0xffe95d};
  let lastFrame=-1,lastTint;
  function chicken(t,tint){
    const frame=Math.floor(t*8)%4;
    if(frame===lastFrame && tint===lastTint)return;
    lastFrame=frame;lastTint=tint;
    const feet=['......y...y...','......y.......','.....y....y...','.........y....'][frame];
    const tail=feet.replaceAll('y..','yyy');
    let i=0;
    const c=new T.Color();
    [...stamp,feet,feet,tail].forEach((line,row)=>{
      if(frame===2 && row>=8 && row<=10)line=['kwwwwwggwwwwk.','.kwwwwwggwwwk.','..kwwwwwgwwk..'][row-8];
      [...line].forEach((key,col)=>{
        if(key==='.')return;
        const u=col-6+(frame===2 ? .5 : 0);
        obj.position.set(u*.062,2.25+(7-row)*.062+(frame%2)*.017,.427);
        obj.rotation.set(0,0,0);obj.scale.set(.0625,.0625,.033);obj.updateMatrix();
        pixels.setMatrixAt(i,obj.matrix.premultiply(houseFrame));
        pixels.setColorAt(i++,c.set(key==='w'?tint:palette[key]));
      });
    });
    pixels.count=i;pixels.instanceColor.needsUpdate=pixels.instanceMatrix.needsUpdate=true;
  }

  // The classic walkthrough and Studio's Original keep their own materials.
  // Display RGB. Quantise the cirrus and moon on the same fine pixel grid;
  // the star field stays fixed on the vault while the garden moves past it.
  const moonX='-.09';
  const sky = shader(`
    varying vec3 direction;
    void main() {
      direction=position-cameraPosition;
      gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
    }`, `
    varying vec3 direction;
    uniform float clock;
    ${noiseField}
    float stars(vec2 p,float size){
      vec2 k=floor(p);
      float a=hash(k), b=hash(k+15.8);
      vec2 q=abs(fract(p)-.19-vec2(a,b)*.62)/size;
      float r=length(q), flare=step(.973,hash(k-21.3));
      float core=1.-smoothstep(.018,.083,r);
      float crossLight=exp(-min(q.x,q.y)*60.-r*7.);
      return (core+flare*(.42*exp(-r*9.)+crossLight))*step(.65,a)*(.74+.26*sin(clock*1.4+b*25.));
    }
    void main() {
      vec3 d=normalize(direction);
      vec2 uv=vec2(atan(d.x,-d.z),d.y), p=floor(uv*240.)/240.;
      vec3 c=mix(vec3(1.,.50,.46),vec3(.62,.285,.705),smoothstep(.138,.248,p.y));
      c=mix(c,vec3(.14,.155,.515),smoothstep(.205,.318,p.y));
      c=mix(c,vec3(.028,.044,.20),smoothstep(.30,.54,p.y));
      float dust=.54*noise2(p*15.)+.28*noise2(p*39.)+.18*noise2(p*124.);
      float lane=exp(-abs(p.y-.34-.32*p.x+.12*(dust-.5))*11.);
      c+=vec3(.19,.39,.58)*lane*max(0.,dust-.27);
      // Shallow banks of clouds edged in peach on the horizon.
      vec2 cloud=p*vec2(7.,98.);
      float bank=noise2(cloud)*.69+noise2(cloud*2.4)*.31;
      float mist=step(.555,bank)*(1.-smoothstep(.19,.32,p.y));
      c=mix(c,vec3(.38,.215,.605),.55*mist);
      c+=vec3(.38,.25,.19)*mist*step(.60,noise2(cloud+vec2(0.,.34)));
      c+=(vec3(.93,.83,.6)*stars(uv*26.,1.)+vec3(.58,.76,1.)*stars(uv*56.,1.37)*(.37+.42*lane))*smoothstep(.19,.31,d.y);
      vec2 m=(p-vec2(${moonX},.28))*vec2(.958,1.044);
      float r=length(m);
      c+=vec3(.43,.39,.41)*exp(-16.*max(.0,r-.025));
      c=floor(c*32.+.5)/32.;
      c=mix(c,r<.033?vec3(1.,1.,.86):vec3(1.,.82,.48),step(r,.037));
      gl_FragColor=vec4(c,1.);
    }`,{side:T.BackSide,depthWrite:false});
  add(new T.Mesh(new T.SphereGeometry(400,40,22),sky)).renderOrder=10;

  // Bake the positions into batches, not scene nodes. Shade the facets in
  // world space so the moonlit edges and pools of lamplight survive a turn.
  const bells=[[-2.44,2.72,14.06,4.46],[-3.05,2.95,6.98,4.93],[4.84,2.92,7.02,5.42],
    [2.43,3.1,13.55,4.75],[-4.22,2.88,.39,5.08],[6.85,3.49,-1.18,6.3]];
  const voxel = shader(`
    varying vec3 world, colour, facet, base;
    varying vec2 edge;
    float lantern(vec3 n,vec3 v){
      float d=dot(v,v);
      return (.22+max(0.,dot(n,v)*inversesqrt(.01+d)))*exp(-.75*d);
    }
    void main(){
      vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
      world=p.xyz;edge=uv;
      vec3 n=normalize(mat3(instanceMatrix)*normal);
      facet=n;base=instanceColor;
      float moon=max(0.,dot(n,normalize(vec3(-.58,.91,-.52))));
      colour=base*(vec3(.47,.52,.71)+.17*n.y+.085*n.z+vec3(.65,.82,1.)*moon);
      if(world.y<3.4 && abs(world.x)<10. && world.z>-2.){
        float lit=0.;
        ${posts.map(([x,z])=>`lit+=lantern(n,vec3(${x},1.04,${z.toFixed(2)})-world);`).join('\n')}
        colour+=(vec3(.34,.102,.017)+base*vec3(1.,.53,.1))*lit;
      }
      if(world.y>1.55 && world.y<5.7 && abs(world.x)<9.){
        float lit=0.;
        ${bells.map(([x,y,z])=>`lit+=lantern(n,vec3(${x},${y},${z})-world);`).join('\n')}
        colour+=(vec3(.31,.105,.035)+base*vec3(.57,.34,.16))*lit;
      }
      gl_Position=projectionMatrix*viewMatrix*p;
    }`, `
    varying vec3 world,colour,facet,base;
    varying vec2 edge;
    ${noiseField}
    void main(){
      vec3 c=colour;
      vec2 e=min(edge,1.-edge);
      float lip=1.-smoothstep(.0,.043,min(e.x,e.y));
      vec3 grid=floor(world*23.);
      vec2 coord=(grid.xz+grid.y*vec2(.52,.36))/23.;
      float pool=noise2(coord*.83)+.38*noise2(coord*3.2);
      float shade=floor(smoothstep(.34,.91,pool)*4.+.5)*.25;
      c*=.66+.48*shade;
      c+=vec3(.048,.098,.18)*shade*max(0.,facet.y)*smoothstep(.06,.23,base.b);
      // Low, raking light on the chipped lips of the wet stepping stones.
      if(world.y<.29 && base.b>.45 && facet.y>.98){
        float chip=step(.57,noise2(floor(world.xz*21.)*.32));
        float rim=1.-smoothstep(.0,.072,min(e.x,e.y)+.064*(chip-.44));
        c+=rim*vec3(.13,.164,.225)*(.35+shade);
        c*=.89+.085*chip;
      }
      if(base.b>base.g*1.4 && base.r>.22 && world.y>1.6 && world.z>-5.){
        float rim=max(0.,dot(facet,normalize(vec3(-world.x,.9,1.5))));
        c+=vec3(.18,.088,.22)*(.24+.76*shade)*(.4+rim)*smoothstep(.42,.95,base.b);
      }
      vec2 h=mat2(.894,-.448,.448,.894)*(world.xz-vec2(3.,0.));
      float x=abs(h.x), y=world.y, z=h.y;
      if(x<3.55 && z>-.6 && z<2.45){
        vec3 lamp=vec3(x-1.8,y-2.,z-.39);
        vec3 door=vec3(x,y-2.2,z-.6);
        float sill=exp(-dot(lamp,lamp)*1.24), signLight=exp(-dot(door,door)*1.16);
        float loft=exp(-length(vec3(x,y-4.45,z-.25))*1.9);
        float light=1.3*sill+signLight*.95+loft*1.64;
        light+=.42*exp(-2.*abs(y-.68)-x*x*.54-abs(z-.64)*1.5);
        light+=.54*exp(-abs(y-3.12)*6.)*smoothstep(.64,1.,x)*exp(-abs(z-.25)*4.);
        float dyedCloth=step(base.r*1.7,base.b);
        c+=light*(vec3(.25,.073,.012)*(1.-dyedCloth*.71)+base*vec3(.71,.39,.135));
        if(z<.23){
          float eaves=abs(y-3.26);
          float post=min(abs(x-.83),abs(x-2.77));
          if(y<3.44)c*=1.-.5*exp(-min(eaves,post)*9.);
          if(x>1. && x<2.6)c*=1.-.52*exp(-abs(y-2.765)*13.);
        }
        if(z>.39 && z<.41 && x<.55 && abs(y-2.25)<.55){
          vec2 cell=fract(edge*18.);
          float gridLine=step(min(cell.x,cell.y),.048);
          c=mix(vec3(.115,.071,.24),vec3(.37,.27,.57),edge.y)*(1.-.19*gridLine);
          c*=.63+.37*smoothstep(.0,.17,min(e.x,e.y));
        }
        if(base.r>base.b && base.r<.97){
          vec2 wood=vec2(h.x+z,y);
          if((x<.71 && y>.75 && y<1.52) || (abs(x-.83)<.09 && y>.74 && y<3.4))wood=wood.yx;
          if(facet.y>.8)wood.y=z;
          float fibre=step(.52,noise2(floor(wood*vec2(21.,41.))*vec2(.19,.61)));
          c*=.9+.13*fibre;
          if(facet.y>.8)c*=.86;
        }
      }
      c*=.72+.28*smoothstep(-.07,.34,y);
      c+=lip*(.024+.09*max(facet.y,0.))*vec3(.81,.92,1.);
      if(base.r>.988){
        c=base;
        if(base.b<.66)c+=vec3(.035,.17,.27)*(.24+.76*step(.137,min(e.x,e.y)));
        if(x>1.12 && x<2.47 && z>.21 && z<.22 && y>1.3 && y<2.7){
          float bevel=.52*step(.07,min(e.x,e.y))+.48*step(.19,min(e.x,e.y));
          c*=vec3(1.,.75,.63)+vec3(0.,.25,.37)*bevel;
          c*=1.-.4*smoothstep(2.45,2.73,y);
        }
      }
      // Break the foliage into clusters and pick out a few bright petals.
      float speck=hash(grid.xy+grid.z*vec2(.52,1.37));
      if(base.g>1.8*base.r && base.g>.14 && base.b<.40 && y>.38){
        float leaf=noise2(coord*6.)+.21*speck;
        c*=.71+.37*step(.55,leaf);
        c+=vec3(.03,.12,.09)*step(.82,leaf);
      }else if(base.b>base.g*1.4 && base.r>.28 && y>1.6){
        c+=vec3(.145,.18,.10)*step(.86,speck);
      }
      float dist=length(world-cameraPosition);
      float haze=smoothstep(10.,53.,dist)*.68;
      float low=exp(-max(0.,y)*.69)*smoothstep(8.,32.,dist)*(.23+.17*shade);
      c=mix(c,vec3(.18,.22,.52),haze);
      c=mix(c,vec3(.31,.44,.89),low);
      c=floor(c*25.+.5)/25.;
      gl_FragColor=vec4(c,1.);
    }`);
  let pieces=[];
  let local=false;
  function placement(x,y,z,w,h,d,ry=0,rz=0,rx=0) {
    obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz,'YXZ');obj.scale.set(w,h,d);
    obj.updateMatrix();if(local)obj.matrix.premultiply(houseFrame);
    return obj.matrix.clone();
  }
  function instances(geometry,material,stamps) {
    const mesh=add(new T.InstancedMesh(geometry,material,stamps.length)),rgb=new T.Color();
    stamps.forEach(([mat,c],i)=>{mesh.setMatrixAt(i,mat);mesh.setColorAt(i,rgb.setHex(c,T.LinearSRGBColorSpace));});
    return mesh;
  }
  function box(x,y,z,w,h,d,colour,ry,rz,rx) {
    pieces.push([placement(x,y,z,w,h,d,ry,rz,rx),colour]);
  }
  function batch() {
    if(!pieces.length)return;
    const mesh=instances(cube,voxel,pieces);
    pieces=[];return mesh;
  }
  // Join horizontal sections into a closed volume. Repeated heights cut a
  // step into the outline. Each design shares one mesh across the garden.
  // The painted patches use the same world grid in both lenses.
  const forms=[];
  function form(sections,paint,outline=8){
    const ring=Array.isArray(outline)?outline:Array.from({length:outline},(_,i)=>[cos(tau*i/outline),sin(tau*i/outline)]);
    const sides=ring.length;
    const xyz=[],indices=[],stamps=[];
    sections.forEach(([y,r,x=0,z=0,depth=r],row)=>{
      for(let i=0;i<sides;i++){
        const [dx,dz]=ring[i];
        xyz.push(x+r*dx,y,z+depth*dz);
        if(!row)continue;
        const u=(row-1)*sides+i,v=(row-1)*sides+(i+1)%sides;
        // At a tip all vertices in the ring coincide. Emit a fan, not quads.
        if(sections[row-1][1])indices.push(u,u+sides,v);
        if(r)indices.push(v,u+sides,v+sides);
      }
    });
    forms.push(()=>{
      if(!stamps.length)return;
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      geometry.setIndex(indices);
      const material=shader(`
        varying vec3 world,at,ink;
        void main(){
          at=position;ink=instanceColor;
          vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
          world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;
        }`, `
        varying vec3 world,at,ink;
        ${noiseField}
        void main(){
          vec3 grid=floor(world*26.);
          vec2 cell=grid.xy+grid.z*vec2(.41,.27);
          float grain=hash(cell);
          vec3 c=ink;
          ${paint}
          float haze=smoothstep(12.,47.,distance(world,cameraPosition));
          gl_FragColor=vec4(mix(c,vec3(.31,.28,.59),haze*.76),1.);
        }`);
      instances(geometry,material,stamps);
      stamps.length=0;
    });
    return (x,y,z,w,h,d,colour,angle=0,tilt=0,pitch=0)=>{
      stamps.push([placement(x,y,z,w,h,d,angle,tilt,pitch),colour]);
    };
  }
  const halos=[];
  function bloom(x,y,z,r,colour,strength) {
    const p=new T.Vector3(x,y,z);if(local)p.applyMatrix4(houseFrame);
    halos.push([p,r,colour,strength]);
  }
  // Interlocking planks, casement lights and a hand-laid slate roof.
  local=true;
  const timber=0x472337, oak=[0x9b5342,0xa85c45,0x814334,0x935041];
  const slate=[0x213155,0x26385f,0x2f4269,0x222e52,0x283553];
  box(0,.42,-2.16,5.86,.66,4.64,0x453349);
  for(let row=0;row<13;row++)box(0,.8+row*.22,-2.24,5.68,.211,4.48,choose(oak));
  for(let i=0;i<12;i++)box(0,3.65+i*.205,-2.24,5.62-i*.46,.2,4.47,choose(oak));
  for(const x of [-2.78,-.83,.83,2.78])box(x,2.05,.06,.17,2.92,.21,timber);
  for(const y of [.69,3.41])box(0,y,-2.16,5.99,.22,4.73,timber);
  // Follow a gently flared pitch with overlapping slates and fine copper
  // trim. The front board and its hairline follow the same arc as the roof.
  const roofHeight=x=>6.19-1.03*x+.043*x*x;
  for(const side of [-1,1]){
    for(let i=0;i<14;i++){
      const u=(i+.5)*.238,x=side*u,y=roofHeight(u),slope=1.03-.086*u;
      const angle=-side*Math.atan(slope),width=.238*Math.hypot(1,slope);
      box(x,y,-2.17,width+.067,.191,5.85,0x171a36,0,angle);
      for(let j=0;j<7;j++)box(x,y+.157,-4.71+j*.855,width+.024,.071,.844,choose(slate),0,angle);
      box(x,y-.07,.784,width+.04,.153,.165,0x542033,0,angle);
      box(x,y-.121,.88,width+.01,.028,.024,0xe28b51,0,angle);
      box(x,y+.086,.861,width+.02,.051,.098,0x354572,0,angle);
    }
    const x=1.8*side;
    box(x,2.01,.1,1.41,1.58,.16,timber);
    for(let col=-1;col<=1;col++)for(let row=-1;row<=1;row++){
      box(x+col*.395,2.01+row*.44,.194,.353,.397,.044,choose([0xffb335,0xffd96a,0xffef9b,0xffca52]));
    }
    box(x,1.21,.215,1.64,.14,.46,0x58263b);
    box(x,2.82,.21,1.6,.11,.44,timber);
    bloom(x,2.04,.43,2.94,0xff8521,.27);
    for(const z of [-1.38,-3.13]){
      box(side*2.86,2,z,.14,1.42,1.13,timber);
      for(const c of [-1,1])for(const r of [-1,1])box(side*2.95,2+r*.311,z+c*.23,.08,.55,.399,0xffb044);
      bloom(side*3,2,z,2.45,0xff9323,.36);
    }
  }
  for(let i=0;i<8;i++)box(1.91,4.56+i*.24,-3,.61,.226,.69,choose(oak));
  box(1.91,6.42,-3,.76,.21,.84,0x352743);
  // A turned timber frame with a small flower cut into amber glass.
  const rose=form([[0,0],[0,1],[.65,1],[1,.95],[1,0]], `
      vec2 q=floor(at.xz*19.+.5)/19.;
      float r=length(q);
      vec2 petal=abs(q);
      if(petal.x<petal.y)petal=petal.yx;
      float pane=length((petal-vec2(.401,0.))*vec2(.88,1.));
      c=mix(ink,vec3(.68,.304,.168),step(.77,r)*step(r,.9));
      if(r<.15 || pane<.218 || abs(r-.71)<.045)c=vec3(1.,.85,.36);
      if(pane<.157 || r<.10)c=vec3(1.,.978,.708);
    `,32);
  rose(0,4.45,.08,.726,.26,.726,0x471e30,0,0,PI/2);
  bloom(0,4.45,.39,2.72,0xff9232,.45);
  for(let i=0;i<4;i++)box(0,.17+i*.14,1.58-i*.39,2.35,.19,.48,choose(oak));
  box(0,1.94,.1,1.54,2.51,.16,0xffde79);
  for(let i=-3;i<=3;i++)box(i*.2,1.94,.2,.193,2.42,.13,choose(oak));
  for(const y of [.92,1.54,2.95])box(0,y,.29,1.42,.094,.087,timber);
  box(.54,1.46,.37,.14,.14,.14,0xffba46);
  box(0,2.25,.3,1.24,1.24,.16,timber);
  box(0,2.25,.39,1.104,1.104,.035,0x3e2357);
  bloom(0,2.27,.54,3.45,0xff9125,.175);
  // Tools left out on the sill: the brush bristles echo the paint swatches.
  const swatches=[0xff9a49,0x5fdfbc,0xb094fa,0xff87a3];
  const bottle=form([[0,0],[0,.67],[.086,.91],[.31,1],[.72,.96],[.84,.71],[.9,.81],[1,.8],[1,0]], `
      vec3 q=floor(at*12.)/12.;
      c=ink*(.62+.33*step(-.56,q.x)+.18*step(.3,q.y)-.42*step(.51,q.x));
      if(at.y>.975)c=vec3(.16,.068,.16);
      else if(at.y>.886)c=ink*.67+vec3(.31,.26,.13);
      if(abs(q.x+.41)<.11 && abs(q.y-.56)<.16)c=vec3(1.,.94,.66);
      if(at.y<.09)c*=.46;
    `,12);
  // Each curtain gathers at its brass tie. The coloured hem follows the
  // folds rather than making a staircase of separate slats across the glass.
  const drape=form([[0,0,.25],[0,.58,.25],[.25,.46,.12],[.43,.29],[.54,.38,.08],
    [.73,.56,.28],[.86,.76,.48],[1,1,.71],[1,0,.71]], `
      float t=abs(at.y-.43);
      float fold=at.x/(.32+2.*t*t);
      float light=cos(floor(fold*26.)*.49);
      c=ink*(.7+.38*step(-.38,light)+.21*step(.55,light));
      if(at.y<.031 || fold>1.54)c=vec3(.89,.515,.264);
    `,12);
  const brushTip=form([[0,0],[0,.71],[.34,1],[.65,.86],[.89,.46,.19],[1,0,.52]], `
      c=ink*(.74+.26*step(-.43,at.x));
      if(at.y>.62)c=mix(c,vec3(1.,.9,.71),.38);
    `);
  for(const side of [-1,1]){
    const sill=side*1.81;
    box(sill,1.225,.49,1.57,.072,.37,0x623338);
    box(sill,1.202,.672,1.55,.034,.015,0xba7149);
    for(const n of [-1,1]){
      box(sill+n*.58,1.124,.418,.048,.23,.34,0x35273a);
      box(sill+n*.58,1.124,.604,.034,.037,.027,0xf3ae54);
    }
    for(let j=0;j<4;j++){
      const x=sill+side*(.01+j*.137);
      bottle(x,1.26,.554,.066,.204,.066,swatches[j]);
    }
    const jar=sill-side*.38;
    bottle(jar,1.26,.535,.137,.324,.133,0x298894);
    for(let j=-1;j<=1;j++){
      const x=jar+j*.079, y=1.72-.045*abs(j);
      box(x,y,.54,.029,.359,.028,0x552437,0,-.36*j);
      box(x+j*.054,y+.15,.54,.047,.088,.04,0x9b8387,0,-.36*j);
      brushTip(x+j*.066,y+.184,.54,.032,.097,.027,swatches[j+1],0,-.36*j);
    }
    for(const y of [.92,1.54,2.95]){
      box(side*.568,y,.35,.187,.066,.063,0x432434);
      box(side*.592,y,.395,.026,.026,.022,0xffc767);
    }
    // Brass pins and inset strips around the pixel lightbox.
    box(side*.565,2.25,.401,.019,1.15,.034,0xce7d36);
    for(const y of [1.69,2.81])box(side*.559,y,.425,.051,.051,.037,0xffda7d,0,PI/4);
    box(0,2.25+side*.565,.402,1.141,.019,.034,0xce7d36);
    for(let i=0;i<8;i++){
      const x=side*(.48+i*.337),y=3.25-.045*cos(i*1.618);
      box(x,y,.218,.067,.109,.058,0x392339);
      box(x,y-.067,.263,.067,.082,.067,i%3?0xffc942:0xff9121);
      bloom(x,y-.062,.34,.48,0xff8d38,.37);
      if(i)box(x-side*.1685,(y+3.25-.045*cos((i-1)*1.618))/2,.222,.348,.019,.015,0x3d2337,0,side*.13*sin((i-.5)*1.618));
    }
    // Fitted sea-green curtains, caught back with a brass ring. Low light
    // catches the fold edges and the bevel on the casements behind them.
    for(const wing of [-1,1]){
      const post=sill+wing*.625;
      box(post,2.01,.234,.073,1.46,.08,0x472134);
      box(sill+wing*.2,2.01,.244,.046,1.39,.067,0x381d36);
      drape(post-wing*.012,1.435,.301,.184,1.288,.059,0x206075,wing>0?PI:0);
      box(post-wing*.012,2.024,.318,.13,.055,.102,0xea9546);
      box(post-wing*.012,2.024,.381,.056,.056,.031,0xffbd49,0,PI/4);
      box(post,2.796,.448,.074,.074,.028,0xeca64c,0,PI/4);
    }
    for(const y of [1.79,2.23])box(sill,y,.229,1.24,.05,.041,0x401c32);
    box(sill,2.844,.442,1.67,.037,.056,0xb16e44);
    box(sill,2.903,.293,1.45,.087,.28,0x352238);
    box(side*.831,2.016,.19,.035,2.53,.05,0xa65b43);
    for(const y of [.87,1.48,2.88]){
      box(side*.831,y,.208,.168,.109,.084,0x32182b);
      box(side*.831,y,.257,.045,.045,.022,0xf6a74c,0,PI/4);
    }
    // Carved bargeboards and brass-capped joints on the stair treads.
    box(side*.93,3.876,.128,.134,.82,.188,timber);
    box(side*1.54,3.74,.201,1.43,.105,.192,timber,0,-side*.55);
    box(side*.878,4.45,.173,.156,.156,.123,0xcc8141,0,PI/4);
    for(let j=0;j<4;j++){
      const y=.17+j*.14,z=1.58-j*.39;
      box(side*1.065,y,z+.25,.177,.184,.043,0x412037);
      box(side*1.065,y,z+.278,.045,.045,.022,0xe6a444,0,PI/4);
      if(side===1)box(0,y+.077,z+.237,2.39,.048,.089,0xba734e);
    }
  }
  // Tiny stars in the negative space of the animation cel. Keep all four
  // silhouettes free, including the raised wing and the moving toes.
  for(const [x,y,s] of [[-.38,2.56,.07],[-.243,2.42,.035],[.383,2.638,.044],[.43,2.084,.042],[-.39,1.89,.046]]){
    box(x,y,.413,s,.018,.01,0xffdb86);box(x,y,.414,.018,s,.012,0xffdb86);
  }
  for(let i=-2;i<=2;i++){
    box(i*.132,1.228,.282,.091,.091,.049,0x512535,0,PI/4);
    box(i*.132,1.228,.313,.047,.047,.026,i===0?0xffbe5a:0xd48244,0,PI/4);
  }
  box(.54,1.386,.325,.097,.205,.04,0x381826);
  box(.503,1.49,.449,.047,.041,.027,0xffed9b);
  const cottage=batch();

  const foliage=[0x104b60,0x0b5351,0x0b3545,0x0f2342,0x145b54,0x12685d];
  const petal=[0xf34285,0xfa8e49,0x9951eb,0xffbf50,0xf55bb7,0x61afff];
  // Broken leaf silhouettes over one shared mass of shadow. The outer
  // leaves are folded along a vein and stay attached even in profile.
  const crownShade=form([[-.5,0],[-.43,.47],[-.27,.81],[-.09,.97],[.1,.94],
    [.24,.77],[.41,.48],[.52,0]], `
      vec2 p=floor(vec2(at.x+.51*at.z,at.y+.33*at.z)*37.);
      float leaf=noise2(p*vec2(.24,.45));
      float value=at.y+.18*noise2(cell*.21)-.13*at.x+.23*(leaf-.5);
      c=mix(vec3(.045,.058,.16),ink*.65,step(-.08,value));
      c=mix(c,ink,step(.27,value));
      c=mix(c,ink*1.18+vec3(.043,.046,.07),step(.5,value));
      c+=vec3(.075,.14,.124)*step(.79,leaf)*step(.21,value);
    `,[[1,.14],[.83,.65],[.35,.87],[-.14,.99],[-.61,.82],[-.98,.31],[-.94,-.35],[-.41,-.95],[.12,-1],[.78,-.74]]);
  const leaf=form([[0,0],[.18,.66,.14],[.5,1,.26],[.76,.63,.21],[1,0,.05]], `
      float face=step(.13,at.z+.18*at.y);
      c=ink*(.64+.44*face+.16*step(.51,at.y));
      if(at.y>.72 && face>.5)c+=vec3(.061,.102,.075);
    `,4);
  function tuft(x,y,z,w,h,d,colour,angle=0){
    crownShade(x,y,z,w,h,d,colour,angle);
    if(w>1.5 || w<.16 || (!local && abs(x)>8))return;
    const phase=sin(x*17.+z*29.);
    const n=w>.46?13:7;
    for(let i=0;i<n;i++){
      const a=i*2.4+phase,t=.26*sin(3.3*i+phase),r=.81-1.26*t*t;
      const v=cos(a)*r,u=sin(a)*r,size=(.206+.065*cos(i*1.9))*min(w,h);
      leaf(x+v*w,y+t*h,z-u*d,size*.33,size*1.53,size*.53,colour,a,-1.57+t*2.4);
    }
  }
  function shrub(x,y,z,w,h,d){
    const ink=choose(foliage);
    tuft(x,y,z,w*.55,h,d*.53,ink);
    for(const side of [-1,1])tuft(x+side*w*.34,y+h*.11,z+d*.23,w*.27,h*.72,d*.31,ink,side*.48);
  }
  // A five-lobed corolla, cupped around one amber heart, rather than
  // separate lit bricks for the centre, the cross and its highlight.
  const bloomEdge=Array.from({length:25},(_,i)=>{
    const a=i*tau/25,r=[.59,.91,1,.97,.85][i%5];
    return [r*cos(a),r*sin(a)];
  });
  const wildflower=form([[-.45,0],[-.21,.57],[.13,1],[.16,.82],[0,.35],[.33,.26],[.38,0]], `
      vec2 q=floor(at.xz*9.+.5)/9.;
      float radius=length(q);
      c=ink*(.69+.31*step(-.04,at.y));
      if(q.y<-.38)c=mix(c,vec3(1.,.83,.84),.4);
      if(radius<.41)c=vec3(1.,.59,.12);
      if(radius<.27)c=vec3(1.,.95,.55);
    `,bloomEdge);
  const stem=form([[0,.54],[.44,.79,.68],[1,.66]],`c*=.7+.31*step(.56,at.y);`,3);
  function flower(x,y,z,s){
    const h=span(.21,.49)*s,colour=choose(petal),a=sin(x*33+z*11);
    stem(x,y,z,.014*s,h,.014*s,0x318267,a);
    leaf(x,y+h*.19,z,.045*s,.17*s,.022*s,0x39a274,a,-.85);
    leaf(x,y+h*.38,z,.033*s,.142*s,.018*s,0x287d74,a,1.12);
    wildflower(x,y+h,z,.097*s,.086*s,.097*s,colour,.58*a,.28*a,1.08+.24*cos(x*5));
  }
  for(const side of [-1,1]){
    box(1.8*side,1.05,.28,1.37,.26,.32,0x7e3631);
    for(let i=-3;i<=3;i++)flower(1.8*side+i*.19,1.18,.34,span(.41,.67));
    for(let i=0;i<22;i++){
      const x=side*span(1.31,3.26),z=span(.52,1.33);
      shrub(x,.55,z,.44,span(.4,.78),.54);
      if(i%2)flower(x,.78,z,span(.8,1.3));
    }
  }
  // The grassy banks share a scalloped edge; only the upper lip catches
  // the moon. Leave the broad flat top free for the stands and the steps.
  const island=form([[-1,0],[-1,.9],[-.27,.96],[-.14,1],[-.046,.997],[0,.967],[0,0]], `
      float moss=noise2(cell*.2);
      c=mix(vec3(.071,.067,.164),ink*.52,step(-.31,at.y));
      c=mix(c,ink,step(-.12,at.y));
      if(at.y>-.09)c+=vec3(.037,.105,.094)*step(.57,moss);
    `,[[1,.06],[.97,.51],[.86,.71],[.67,.791],[.44,.95],[.11,.98],[-.12,1],[-.46,.94],
      [-.68,.85],[-.92,.69],[-1,.23],[-.94,-.48],[-.73,-.69],[-.56,-.91],[-.19,-.97],
      [.41,-1],[.73,-.82],[.92,-.6]]);
  island(0,.38,-2.81,4.83,.45,4.12,0x165666);
  for(let i=-5;i<=5;i++){
    const x=i*.83;
    tuft(x,.38,-.41-abs(i)*.19,.62,.26,.37,choose(foliage));
  }
  local=false;
  // A few shapes of worn slate, with a narrow wet edge and flecks in
  // the grain. Keep the large faces quiet enough to read the painted fork.
  const stones=[
    [[1,.08],[.92,.56],[.52,.94],[-.13,1],[-.76,.74],[-1,.24],[-.89,-.46],[-.51,-.89],[.18,-1],[.78,-.67]],
    [[.91,.22],[.67,.79],[.16,1],[-.62,.93],[-.98,.46],[-.91,-.19],[-.56,-.73],[.08,-.99],[.81,-.69],[1,-.18]],
    [[1,.35],[.77,.65],[.2,.83],[-.23,1],[-.82,.72],[-.98,.28],[-.96,-.49],[-.62,-.92],[.18,-.97],[.73,-.76],[.93,-.38]],
    [[.97,.23],[.63,.95],[-.38,.89],[-.79,.61],[-1,-.16],[-.61,-.79],[-.04,-1],[.6,-.82],[1,-.49]]
  ].map(outline=>form([[-1,0],[-1,.84],[-.51,.96],[-.12,1],[-.054,.984],[0,.955],[0,0]], `
      vec2 slate=floor(world.xz*vec2(48.,53.));
      float chip=noise2(slate*vec2(.22,.49));
      float pool=noise2(slate*.034);
      vec3 top=ink+vec3(.067,.073,.102)*step(.57,pool);
      top+=vec3(.16,.157,.184)*step(.87,chip);
      top-=vec3(.106,.103,.145)*step(chip,.119);
      float lit=step(.39,chip+.09*at.x-.14*at.z);
      vec3 rim=mix(ink*.94,vec3(.664,.73,.94),lit);
      c=mix(vec3(.082,.073,.182),ink*.46,step(-.47,at.y));
      c=mix(c,rim,step(-.088,at.y));
      c=mix(c,top,step(-.001,at.y));
    `,outline));
  const rock=[0x6666a1,0x676ba4,0x7775ad,0x595f96,0x605e98];
  for(let i=0;i<=20;i++){
    const p=trail.getPointAt(i/20),dir=trail.getTangentAt(i/20);
    const a=Math.atan2(dir.x,dir.z)+span(-.21,.21),x=p.x+span(-.119,.119),z=p.z;
    const h=span(.14,.22),w=span(1.18,1.57),d=span(.65,.8);

    stones[i%stones.length](x,h+.046,z,w*.51,h+.056,d*.51,choose(rock),a+PI*(i%3===1));
  }
  batch();

  // The three ridges stay at different depths, including in the reflection.
  // Step the silhouette in rock columns and paint a five-ink ramp on each.
  const points=[],texels=[];
  const columns=1001, rows=64, layers=3, middle=(columns-1)/2;
  const rockFace=new Uint8Array(columns*rows*layers*4);
  function ridge(layer,r,height,phase,swatches){
    const heights=[],pitch=.005, horizon=height/(r*pitch);
    // One sample per column keeps the seeded garden beyond the hills intact.
    for(let i=0;i<columns;i++){
      const a=(i-middle)*pitch,b=a+phase;
      const spine=.024*sin(16*b)+.014*sin(33*b)+.009*sin(61*b)+.005*sin(128*b);
      const saddle=.034*Math.exp(-((a+.092)**2)*118);
      heights.push(Math.round(horizon+(spine+span(-.002,.002)-saddle)/pitch));
    }
    const crest=x=>heights[max(0,min(columns-1,x))];
    function corner(x,y){
      const a=(x-middle)*pitch, reach=r*(.84+y*pitch*.78);
      points.push(reach*sin(a),r*y*pitch,-reach*cos(a));
      texels.push(x/columns,(rows*layer+y)/(layers*rows));
    }
    for(let x=0;x<columns;x++){
      const h=heights[x];
      corner(x,h);corner(x,0);corner(x+1,h);
      corner(x,0);corner(x+1,0);corner(x+1,h);
      // Let a low sun rake the left slopes. Follow their spurs down in
      // broken diagonals, and group the foothills into bands of mist.
      const sunward=h-crest(x-3)>=2;
      // Pad above the crest: antialiasing can sample just outside a step.
      for(let y=0;y<rows;y++){
        const seam=sin(3.74*x+1.2*y);
        const u=x+Math.round((horizon-y)*.5+1.7*sin(y*.32+x*.21)+.45*seam);
        const slope=crest(u+2)-crest(u-3);
        const mist=horizon-y+1.3*sin(.17*x)+.45*seam;
        let shade=slope>=3?2:slope>0?1:0;
        if(mist>7)shade=mist>14?3:shade+1;
        if(sunward && h-y<4)shade=h-y<=1?4:2;
        const color=swatches[shade];
        const offset=4*((layer*rows+y)*columns+x);
        rockFace[offset]=color>>16;rockFace[offset+1]=color>>8;
        rockFace[offset+2]=color;rockFace[offset+3]=255;
      }
    }
  }
  ridge(0,121,25.6,.064,[0x843693,0xa246a0,0xbf589f,0xd773a2,0xffa980]);
  ridge(1,83,13.81,.202,[0x493088,0x5d3a9f,0x764bb1,0x9462bc,0xb779cb]);
  ridge(2,52,7.44,-.07,[0x201e5e,0x302976,0x3c398b,0x5353a1,0x5c5ab5]);
  const mountains=new T.BufferGeometry();
  mountains.setAttribute('position',new T.Float32BufferAttribute(points,3));
  mountains.setAttribute('uv',new T.Float32BufferAttribute(texels,2));
  const peaks=new T.DataTexture(rockFace,columns,rows*layers);
  peaks.magFilter=peaks.minFilter=T.NearestFilter;
  peaks.colorSpace=T.SRGBColorSpace;peaks.needsUpdate=true;
  add(new T.Mesh(mountains,new T.MeshBasicMaterial({side:T.DoubleSide,map:peaks})));
  const firs=[0x171b50,0x22205c,0x151444,0x202057];
  // Keep the skyline fine even in a side view. Stagger the boughs so
  // neighbouring firs don't trace identical horizontal shelves.
  const firOutline=Array.from({length:13},(_,i)=>{
    const a=tau*i/13,r=i%2?.76:1;
    return [r*cos(a),r*sin(a)];
  });
  const crown=form([[.12,0],[.078,.17],[.18,.146],[.32,.084],[.227,.181],
    [.44,.089],[.36,.14],[.59,.064],[.51,.11],[.707,.039],[.646,.083],
    [.838,.023],[.803,.046],[1,0]], `
      float frond=at.y+length(at.xz)*1.23+.064*grain;
      c*=.84+.17*step(.52,fract(frond*6.))+.1*at.y;
    `,firOutline);
  function fir(x,y,z,h){
    const w=h*span(.63,1.08);
    crown(x,y,z,w,h,w,choose(firs),span(-.5,.5));
    box(x,y+h*.11,z,.037*h,.26*h,.037*h,0x181639);
  }
  for(let i=0;i<228;i++){
    const a=span(-2.25,2.25),r=span(21,38),x=r*sin(a),z=-r*cos(a);
    fir(x,0,z,span(1.86,5.42)*(1-.31*Math.exp(-a*a*18)));
  }
  for(let i=0;i<46;i++){
    const a=(i-23)*.09,r=span(19,21.5);
    tuft(r*sin(a),.14,-r*cos(a),2,1.14,3,0x172054,-a);
    for(let j=0;j<5;j++){
      const b=a+span(-.046,.046);
      fir(r*sin(b),.3,-r*cos(b),span(1.2,2.7));
    }
    if(random()<.6){
      const x=(r-3.29)*sin(a),z=-(r-3.29)*cos(a);
      for(const y of [.66,.87])for(const dx of [-.14,.14])box(x+dx,y,z,.115,.084,.115,0xffb752);
      bloom(x,.78,z,2.31,0xff8a5a,.38);
    }
  }
  const earth=form([[-.31,0],[-.31,.91],[-.06,.95],[-.06,1],[0,1],[0,0]], `
      float edge=step(-.06,at.y);
      c=mix(vec3(.076,.07,.18),ink,edge);
      c*=.78+.22*step(.44,noise2(cell*.32));
    `,12);
  function bank(x,z,w,d){
    earth(x,.32,z,w*.53,1.26,d*.54,0x185761);
  }
  for(const side of [-1,1])for(let i=-8;i<11;i++){
    const z=i*2,x=side*(15+cos(i*.71)*2+.73*sin(i*.8));
    bank(x,z,10,3.82);
    fir(x-2*side,.23,z,span(2.5,6.1));
    for(let j=0;j<4;j++){
      const u=x-span(1,4.6)*side;
      shrub(u,.6,z+span(-.83,.83),span(.69,1.55),span(.76,1.63),1.12);
    }
  }
  batch();

  // A single shadow runs through the forks. The highlights follow the
  // winding grain rather than the normals of the individual faces.
  const bark=`
      vec2 q=floor(at.xy*vec2(52.,134.))/vec2(52.,134.);
      float knot=q.x+.059*sin(q.y*8.+world.z)+.026*sin(q.y*23.+world.x);
      float edge=abs(knot)+.18*noise2(cell*vec2(.19,.061))-.14*at.z;
      float vein=noise2(vec2(knot*34.+world.z*1.6,q.y*8.));
      c=mix(vec3(.063,.048,.145),ink,step(.36,edge));
      c=mix(c,vec3(.275,.14,.246),step(.53,edge+.078*vein));
      c+=vec3(.12,.064,.089)*step(.707,vein)*step(.31,edge);
      c*=1.-.28*step(vein,.24);
    `;
  const bole=form([[0,0],[0,.88],[.16,.66,.04],[.29,.55,.11],[.4,.48,.05],[.57,.47,-.113],
    [.69,.42,-.115],[.77,.39,-.04],[.88,.32,.13],[1.06,0,.24]],bark,12);
  const forkWood=form([[0,0],[.1,.24,.04],[.31,.204,.14],[.48,.166,.34],[.6,.153,.56],
    [.72,.12,.74],[.87,.076,.85],[1,0,1]],bark);
  const root=form([[0,0],[0,.49,.68],[.18,.37,.51],[.38,.31,.25],[1,0,0]],bark);
  const drops=[];
  // The blossom stalk curls as it descends. Small folded petals open away
  // from it in a spiral, with daylight between the last few at the tip.
  const floret=form([[0,0],[.27,.76,.42],[.69,1,.51],[1,0,.24]], `
      float turn=floor((at.y+.16*at.z+.24*at.x)*8.)/8.;
      c=ink*(.78+.22*step(.49,turn));
      if(turn>.86)c=mix(c,vec3(1.,.66,.97),.28);
      if(turn>1.13)c=mix(c,vec3(1.,.88,.98),.53);
    `,5);
  function strand(x,y,z,len,r,colour,a,vine){
    const count=max(4,Math.ceil(len*(abs(x)>8?5:10)));
    const phase=.9*sin(16*x+23*z),bow=.012;
    stem(x,y-len,z,bow,len,bow,vine?0x19314a:0x6d378e,a);
    for(let i=0;i<count;i++){
      const t=(i+.42+.28*sin(i*5.3+phase))/count,angle=a+2.4*i+phase;
      const u=x+bow*.68*sin(PI*t)*cos(a),v=z-bow*.68*sin(PI*t)*sin(a);
      const size=r*(.27+.8*sin(1.36+1.61*t))*(1+.26*cos(i*4.6+phase));
      const ink=vine?colour:t<.31?0x553188:t<.65?colour:t<.88?0xbe73ed:0xe7a0ff;
      if(vine)leaf(u,y-len*t,v,size*.47,size*1.5,size*.28,ink,angle,-2.22);
      else floret(u,y-len*t,v,size*.35,size*1.57,size*.62,ink,angle,-2.33-.33*t+.34*sin(i*1.81));
    }
  }
  function raceme(x,y,z,len,s){
    for(const [lx,ly,lz] of bells){
      if(abs(x-lx)<.42 && z>=lz-.24 && z<lz+1.4)len=min(len,max(.24,y-ly-.31));
    }
    const vine=random()<.16;
    const colour=vine?choose([0x15534f,0x18546a]):choose([0x924ee6,0xa847d6,0x7448cb,0xa969e6]);
    const r=s*span(.102,.174);
    strand(x,y,z,len,r,colour,span(-.5,.5),vine);
    for(const side of [-1,1]){
      const l=len*span(.4,.79);
      strand(x+side*r*.79,y,z+.63*r,l,.74*r,colour,side,vine);
    }
    if(!vine)drops.push([x,y-len,z]);
  }
  function tree(x,z,h,reach,depth,count){
    const angle=x>0?PI:0, side=x>0?-1:1;
    bole(x,0,z,1.08,h,1.12,0x35203c,angle);
    for(let i=0;i<5;i++)root(x,.24,z,1.01,1.24,.61,0x382340,i*tau/5+.39);
    for(const [a,y,w] of [[0,.47,.91],[-.56,.58,.63],[.5,.65,.59],[PI,.46,.51]]){
      forkWood(x,h*y,z,w*reach,h*(1.08-y),1.02,0x35203c,angle+a);
    }
    for(let i=0;i<16;i++){
      const u=span(-1.48,reach-.64),v=span(-depth,depth);
      tuft(x+u*side,h+span(.11,.62),z+v,span(.71,1.2),span(.65,1.08),.85,choose(foliage),v);
    }
    for(let i=0;i<count;i++){
      const u=span(-.93,reach),v=span(-depth,depth),y=h+span(-.16,.28);
      const px=x+side*u,pz=z+v;
      tuft(px,y+.14,pz,.59,.62,.54,choose(foliage),u);
      const len=span(.95,2.38)*(u>reach*.72 ? .74 : 1);
      raceme(px,y,pz,len,span(.78,1.26));
    }
  }
  for(const [x,z,h,r] of [[-10,-4,6,3],[-9,3,5.1,3.7],[11,-2,6.6,3.44],[10,7,6,3.4],[-11,13,6,3.8],[10,16,5.7,3.2]])tree(x,z,h,r,1.25,8);
  const willow = [[-3.96,14.4],[4.12,14.24]];
  for(const [x,z,h,r,n] of [[...willow[0],4.44,2.94,22],[...willow[1],4.71,3.03,24],[-5.8,6.48,4.87,3.53,16],[6.26,6.42,5.41,3.2,17],[-6.4,.35,5.02,2.96,16],[7.5,-1.62,6.23,2.17,11]]){
    // Set the front lip back behind both work surfaces, including the strip.
    bank(x,z-.24,3.41,z>10?2.04:2.83);
    tree(x,z,h,r,1.01,n);
    for(let i=0;i<18;i++){
      const u=x+span(-1.4,1.4),v=z+span(-.86,.39);
      shrub(u,.47,v,span(.4,.71),span(.36,.75),.56);
      if(i%2===0)flower(u,.58,v+.2,span(.67,1.05));
    }
  }
  // A break in the rim and a pale vein distinguish each floating leaf.
  const pad=form([[-.06,0],[-.06,.91],[-.02,1],[0,1],[0,0]], `
      vec2 q=floor(at.xz*12.)/12.;
      float radius=length(q);
      float rib=step(abs(q.x+.44*q.y),.061)*step(.3,radius);
      c=mix(ink*.57,ink,step(.2,at.y+noise2(cell*.15)));
      c+=vec3(.03,.14,.14)*max(rib,step(.88,radius)*step(.42,grain));
      if(at.y<-.002)c=vec3(.041,.146,.213);
    `,[[.87,.45],[.53,.82],[.23,.82],[.08,.98],[-.39,.98],[-.39,.86],[-.64,.86],[-.88,.59],
      [-.88,.36],[-1,.36],[-1,-.36],[-.81,-.36],[-.81,-.64],[-.48,-.89],[.32,-.89],
      [.32,-.81],[.61,-.81],[.86,-.58],[.98,-.26],[.98,.021],[.12,.082]]);
  // Petals open radially from the heart. A paler row stands inside the bowl.
  const sepal=form([[0,0],[.12,.26,.17],[.38,.34,.48],[.59,.24,.66],
    [.59,.18,.71],[.83,.113,.8],[.83,.079,.86],[1,0,.98]], `
      float y=at.y+.106*grain;
      c=mix(ink*.57,ink,step(.32,y));
      c=mix(c,vec3(1.,.45,.62),step(.63,y));
      c=mix(c,vec3(1.,.78,.661),step(.826,y));
    `,5);
  const heart=form([[0,0],[.2,1],[.82,1],[.82,.7],[1,.7],[1,0]], `
      c=mix(ink,vec3(1.,.96,.617),step(.61,at.y));
    `);
  function lily(x,z,s,open){
    const a=span(-.62,.32),water=.031+s*.016;
    pad(x,water,z,s*.54,s,s*.494,choose([0x126364,0x145564,0x14696b]),a-1.2);
    if(!open)return;
    for(let j=0;j<7;j++){
      const angle=j*tau/7+a;
      sepal(x,water,z,.348*s,s*span(.172,.242),.333*s,choose([0xe23979,0xff5276,0xf43b85]),angle);
      sepal(x,water,z,.213*s,s*span(.242,.364),.21*s,0xff737d,angle+.39);
    }
    heart(x,water,z,s*.082,s*.235,s*.082,0xffab39);
    bloom(x,water+s*.29,z+.07*s,s*.91,0xff782e,.46);
    bloom(x,water+s*.16,z+.19*s,s*.93,0xff477c,.32);
  }
  const bendLily=.85;
  for(const [x,z,size] of [[-1.33,15.91,1],[-2.69,14.38,.75],[1.02,16.07,.82],[-2.44,11.24,1.09],[3.64,10.4,1.18],[-2.84,8.87,.77],[bendLily,8.29,.95],[-3.57,6.7,.86],[4.37,5.45,.94],[-2.61,4.41,1.05],[-1.94,3.49,.68],[5.56,3.97,.76],[-5.6,11,.89],[8.44,5.8,.83]]){
    lily(x,z,size,true);lily(x+.66*size,z-.48*size,size*.66,false);lily(x-.56*size,z-.61*size,size*.77,false);
  }
  // Round silk shades under the branches; square glass lamps mark the trail.
  const silk=form([[-1,0],[-1,.42],[-.84,.42],[-.84,.69],[-.66,.69],[-.66,.86],
    [-.4,.86],[-.4,1],[.4,1],[.4,.86],[.66,.86],[.66,.69],[.84,.69],[.84,.42],[1,.42],[1,0]], `
      vec3 q=floor(at*12.+.5)/12.;
      float edge=abs(q.y)+.64*abs(q.x);
      c=mix(ink,vec3(1.,.67,.16),step(.78,edge));
      c=mix(c,vec3(.94,.33,.14),step(1.06,edge));
      float rib=1.-step(.16,fract(q.y*3.+.04));
      c*=1.-vec3(.048,.21,.26)*rib;
    `,12);
  function pendant(x,y,z,s){
    silk(x,y,z,.196*s,.241*s,.196*s,0xffe569);
    for(const sign of [-1,1])box(x,y+sign*.243*s,z,.186*s,.044*s,.184*s,0x4b2134);
    box(x,y-.294*s,z,.051*s,.073*s,.051*s,0xffba32);
    box(x,y-.391*s,z,.062*s,.133*s,.061*s,0xd6532c);
    box(x,y-.36*s,z,.068*s,.025*s,.067*s,0xffbd52);
    bloom(x,y,z+.198*s,1.76*s,0xff7935,.46);
  }
  // Turned foot and a swept cap on each glass lantern. Keep the square
  // casement legible beside the round paper shades in the branches.
  const post=form([[0,0],[0,.67],[.11,.72],[.19,.54],[.71,.43],[.8,.5],[.89,.86],
    [.95,1],[1,.95],[1,0]], `
      c=ink*(.56+.47*step(-.3,at.x)+.27*step(.06,at.x));
      if(at.y<.18)c*=.56;
      if(abs(at.y-.72)<.024 || at.y>.96)c=vec3(.72,.35,.18);
    `,10);
  const hood=form([[0,0],[0,.94],[.11,1],[.19,.78],[.46,.48],[.76,.265],
    [.81,.14],[.92,.19],[1,0]], `
      c=ink*(.7+.45*step(.05,at.z)+.42*step(.43,at.y));
      if(at.y>.8 || abs(at.y-.115)<.042)c=vec3(.98,.56,.22);
    `,8);
  function lantern(x,y,z,s){
    post(x,0,z,.214*s,y-.193*s,.214*s,0x42223a);
    box(x,y,z,.254*s,.394*s,.254*s,0xffc451);
    for(const sign of [-1,1]){
      box(x,y+sign*.169*s,z,.278*s,.019*s,.278*s,0xc87840);
      for(const side of [-1,1])box(x+sign*.13*s,y,z+side*.13*s,.026*s,.411*s,.026*s,timber);
    }
    hood(x,y+.19*s,z,.244*s,.209*s,.244*s,0x483042);
    bloom(x,y,z+.18*s,1.58*s,0xff9c37,.57);
  }
  for(const [x,z] of posts)lantern(x,1.02,z,.96);
  batch();

  // One soft billboard batch for the windows, lamp halos and fireflies.
  const glow=shader(`
    varying vec2 coord;
    varying vec3 light;
    void main(){
      coord=position.xy*2.;light=instanceColor;
      vec4 p=viewMatrix*vec4(instanceMatrix[3].xyz,1.);
      p.xy+=position.xy*instanceMatrix[0][0];gl_Position=projectionMatrix*p;
    }`, `
    varying vec2 coord;
    varying vec3 light;
    void main(){
      float r=length(coord);
      gl_FragColor=vec4(light,pow(max(0.,1.-r),3.));
    }`,{blending:T.AdditiveBlending,transparent:true,depthWrite:false});
  const sparks=Array.from({length:93},(_,i)=>[span(-6,6),span(.21,i%4?1.35:3.7),span(.63,17.25),span(0,tau)]);

  // Pendant lanterns nestled in the wisteria. The narrow gold tassel and
  // the hooked bracket distinguish these lights from the wayfinding posts.
  for(const [x,y,z,top] of bells){
    const side=Math.sign(x);
    box(x+side*.42,top,z,.92,.105,.12,0x31192b);
    box(x,(y+top)/2,z,.028,top-y,.028,0x603138);
    pendant(x,y,z,z>9?1:.9);
    for(let i=0;i<11;i++){
      const a=span(.39,1.79)*choose([-1,1]),u=x+a,v=z+span(-.84,.47);
      if(abs(u)<1.32 || (z<2 && u>0 && u<6.31))continue;
      const h=top+.16-.26*abs(a);
      tuft(u,h+.16,v,.51,.57,.49,choose(foliage),a);
      const len=span(.85,2.49)*(abs(a)>1.26 ? .72 : 1);
      raceme(u,h,v,len,span(.51,.82));
      if(i%4===1)bloom(u,h-len+.31,v+.12,1.3,0x9855fd,.24);
    }
  }
  // Small peach shelves emerge from the lit side of the trunk.
  const cap=form([[0,0],[0,.84],[.23,1],[.43,1],[.43,.78],[.77,.78],[.77,.48],[1,0]], `
      c=mix(vec3(.155,.085,.204),ink,step(.2,at.y));
      c=mix(c,vec3(.99,.672,.45),step(.25,at.y)*step(at.y,.46));
    `);
  const blade=form([[0,0],[0,.062],[.44,.053,.075],[.78,.037,.219],[1,0,.42]], `
      c*=.75+step(.54,at.y)*.4;
    `,4);
  for(const [x,z] of [...willow,[-5.8,6.48],[6.26,6.42],[-6.4,.35],[7.5,-1.62]]){
    for(let i=0;i<6;i++){
      const a=i*.41+.38,s=span(.064,.154),y=.83+.118*i;
      cap(x-Math.sign(x)*(.05+.48*cos(a)),y,z+.52*sin(a),s,s*.61,s,choose([0xb75063,0x9c5273,0x773b66]));
    }
    for(let i=0;i<32;i++){
      const a=i*tau/32,u=x+1.51*cos(a),v=z-.24+(z>10?.86:1.22)*sin(a);
      const h=span(.24,.55);
      for(const tilt of [-.5,.3,1.2])blade(u,.29,v,h,h,h,choose(foliage),a+tilt);
      if(i%2===0)flower(u,.32,v,span(.5,.87));
    }
  }
  // Bow the rushes out from a common root, with a few russet seed heads.
  for(const [x,z] of [[-3.33,16.22],[4.26,15.99],[-4.22,7.73],[5.35,7.81],[-5.44,1.7],[6.43,.62],[-.42,.11],[5.58,2.43],[7.66,10.81],[-7.7,9]]){
    for(let i=0;i<13;i++){
      const a=tau*i/13,h=span(.28,.82),u=x+.112*cos(a),v=z-.112*sin(a);
      blade(u,0,v,h,h,h,choose([0x156459,0x31664f,0x2e885f]),a);
      if(i%4===1)box(u+.42*h*cos(a),h,v-.42*h*sin(a),.058,.183,.058,0xcd7347,a,-.39);
    }
  }
  // A young vine has taken root above the workshop. The tips break the
  // roofline at the bend without obscuring the front door on approach.
  local=true;
  for(const side of [-1,1]){
    for(let i=0;i<26;i++){
      const x=span(2.16,3.24),z=span(.43,.94),y=roofHeight(x)+span(.055,.296);
      tuft(side*x,y,z,.218,.288,.21,choose(foliage),side);
      if(i%3===1){
        const len=span(.45,1.04)+max(0,y-3.56);
        const n=Math.ceil(len/.102);
        for(let j=0;j<n;j++){
          const u=x+.09*sin(j*.87+i),s=.14-j*.065/n;
          const c=j>n*.69?choose([0x9353bf,0xd894f8,0x6f5bca]):choose([0x1d6648,0x258766,0x324443]);
          box(side*u,y-j*.086,z+.18,.032,.13,.032,0x195657,0,.71*cos(j*.87+i));
          if(j>n*.69)floret(side*u,y-j*.086,z+.18,s*.58,.149,s*.79,c,j,-2.6);
          else if(j%2)leaf(side*u,y-j*.086,z+.18,s*.46,.221,s*.57,c,j,-1.96);
        }
      }
    }
  }
  local=false;
  // A few fallen blossoms have caught in the lee of the stepping stones.
  for(let i=0;i<107;i++){
    const p=trail.getPointAt(span(.04,.93));
    box(p.x+choose([-1,1])*span(.68,2.44),.009,p.z,span(.045,.104),.014,.051,
      choose([0x8a69b9,0xcd87ea,0xb878cf]),span(0,PI));
  }
  batch();

  for(const build of forms)build();
  if (NightQuality.low) {
    sparks.length=Math.ceil(sparks.length/2);
    drops.length=Math.ceil(drops.length/2);
  }
  const motes=add(new T.InstancedMesh(cube,new T.MeshBasicMaterial(),sparks.length));
  const petals=add(new T.InstancedMesh(cube,new T.MeshBasicMaterial(),drops.length));
  const lights=add(new T.InstancedMesh(flat,glow,halos.length+sparks.length));
  lights.renderOrder=2;
  for(const mesh of [motes,petals,lights])mesh.frustumCulled=false;
  const matrix=new T.Matrix4(),rgb=new T.Color();
  halos.forEach(([p,r,c,intensity],i)=>{
    lights.setMatrixAt(i,matrix.makeScale(r,r,1).setPosition(p));
    lights.setColorAt(i,rgb.setHex(c,T.LinearSRGBColorSpace).multiplyScalar(intensity));
  });
  drops.forEach((_,i)=>petals.setColorAt(i,rgb.set(choose([0xb472e7,0x946aea,0xdd95f5,0xa360e0]))));
  function update(t,{tint='#fffafa'}){
    clock.value=t;
    chicken(t,tint);
    mirrorKey=lastTint;
    motes.material.color.set(tint==='#fffafa'?0xffdc65:tint);
    const colour=ink.copy(motes.material.color).convertLinearToSRGB();
    sparks.forEach(([x,y,z,k],i)=>{
      x+=.35*cos(k+t*.64);z+=.31*sin(k*3+t*.39);y+=.14*sin(t*1.29+k*2);
      const power=.5+.5*cos(k*8+t*1.76),h=.016+.03*power;
      motes.setMatrixAt(i,matrix.makeScale(h,h,h).setPosition(x,y,z));
      lights.setMatrixAt(halos.length+i,matrix.makeScale(h*10,h*10,1).setPosition(x,y,z));
      lights.setColorAt(halos.length+i,rgb.copy(colour).multiplyScalar(.36+.32*power));
    });
    drops.forEach(([x,y,z],i)=>{
      const f=(i*.618+t*(.104+i%4*.028))%1, a=i+t*1.47;
      const size=.042*sin(PI*f);
      obj.position.set(x+f*.51+.18*cos(a),y*(1-f),z+.26*sin(a));
      obj.rotation.set(a,a*.3,a*.7);obj.scale.set(size,size*1.3,size*.53);obj.updateMatrix();
      petals.setMatrixAt(i,obj.matrix);
    });
    lights.instanceColor.needsUpdate=lights.instanceMatrix.needsUpdate=true;
    petals.instanceMatrix.needsUpdate=motes.instanceMatrix.needsUpdate=true;
  }
  return {...view,update,pick:ray=>ray.intersectObject(cottage,false).length>0};

  function paintedPond(){
    // Keep the drawings as patterns for the solids. Visible surfaces, picks
    // and reflections share the same hull, including gaps cut into the trim.
    const papers=new Map();
    function drawing(name){
      if(papers.has(name))return papers.get(name);
      const image=images[name];
      if(!image)throw new Error(`Missing pond drawing: ${name}`);
      const map=new T.Texture(image);
      map.colorSpace=T.SRGBColorSpace;
      map.minFilter=map.magFilter=T.NearestFilter;
      map.generateMipmaps=false;map.needsUpdate=true;
      const material=new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.5});
      papers.set(name,material);
      return material;
    }
    const masks=new Map();
    function pattern(image){
      const {width,height}=image;
      if(!masks.has(image)){
        const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
        const pen=canvas.getContext('2d');pen.drawImage(image,0,0);
        masks.set(image,pen.getImageData(0,0,width,height).data);
      }
      return masks.get(image);
    }
    function sampler(name){
      const image=images[name],data=pattern(image);
      return (x,y)=>{
        const i=4*(y*image.width+x);
        return data[i+3]>=128 ? data[i]<<16|data[i+1]<<8|data[i+2] : null;
      };
    }
    function frame(point,yaw,scale=1){
      return new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(scale,scale,scale)).setPosition(point);
    }
    function local(base,x,y,z,scale=1,yaw=0){
      return frame(new T.Vector3(x,y,z),yaw,scale).premultiply(base);
    }
    // One mesh per reusable model, not one draw per petal. Give each facet
    // one of the drawing inks instead of relighting it with the shelf lights.
    const inks=[
      0x000000,0x22183f,0x303065,0x304a70,0x22536b,0x168282,0x2eac92,0x67d2ad,
      0x4ae6d6,0xd1f3ae,0xffe586,0xfffbd6,0xca8a45,0xeea966,0x733746,0xa24b51,
      0x462340,0x783685,0xb95392,0xe473ae,0xff98bc,0xffd4c5,0x595291,
    ];
    const black=inks[1],navy=inks[2],pine=inks[4],sea=inks[5],mint=inks[7];
    const gold=inks[10],cream=inks[11],peach=inks[13],bark=inks[14],oak=inks[15];
    const plum=inks[16],rose=inks[18],lilac=inks[19],pink=inks[20];
    const finish=new T.MeshBasicMaterial({vertexColors:true}),models=new Map();
    function solid(name,base,make){
      if(!models.has(name))models.set(name,sculpt(make));
      const {geometry,material}=models.get(name);
      const mesh=add(new T.Mesh(geometry,material));
      mesh.name=name;mesh.applyMatrix4(base);return mesh;
    }
    function sculpt(make){
      const position=[],color=[],indices=[],printed=[],uv=[],rgb=new T.Color();
      let patternName;
      function face(a,b,c,d,tone,print){
        const i=position.length/3;
        position.push(...a,...b,...c);
        rgb.setHex(tone);
        for(let j=0;j<3;j++)color.push(rgb.r,rgb.g,rgb.b);
        const buffer=print?printed:indices;
        buffer.push(i,i+1,i+2);
        if(d){position.push(...d);color.push(rgb.r,rgb.g,rgb.b);buffer.push(i,i+2,i+3);}
        if(print){
          const [name,l,t,r,b]=print;
          if(patternName && name!==patternName)throw new Error('Use a separate mesh for each print');
          patternName=name;
          while(uv.length<i*2)uv.push(0);
          uv.push(l,b,r,b,r,t,l,t);
        }
      }
      // Stack elliptical cross-sections from foot to tip: [y,radius,x,z,depth].
      // Move the centres to bend a stem or flare a petal. The slightly larger
      // inside-out shell draws just the silhouette, including in the mirror.
      function loft(rows,sides,paint,line=0){
        const last=rows.length-1;
        function skin(pad){
          let previous;
          for(let j=0;j<=last;j++){
            const [y,r,x=0,z=0,d=r]=rows[j],ring=[];
            const level=y+(j===0?-pad:j===last?pad:0);
            for(let i=0;i<sides;i++){
              const angle=tau*i/sides;
              const u=sides===4?(i===0 || i===3?-1:1):sin(angle);
              const v=sides===4?(i<2?1:-1):cos(angle);
              ring.push([x+u*(r+pad),level,z+v*(d+pad)]);
            }
            for(let i=0;i<sides;i++){
              const k=(i+1)%sides;
              const swatch=pad?black:typeof paint==='function'?paint(j,i):paint;
              const print=Array.isArray(swatch)?swatch:null,tone=print?plum:swatch;
              if(j){
                if(pad)face(previous[k],previous[i],ring[i],ring[k],black);
                else face(previous[i],previous[k],ring[k],ring[i],tone,print);
              }
              if(j===0 || j===last){
                const centre=[x,level,z],up=pad?j===0:j===last;
                face(centre,ring[up?i:k],ring[up?k:i],null,tone);
              }
            }
            previous=ring;
          }
        }
        skin(0);if(line)skin(line);
      }
      make(loft,face);
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));
      geometry.setAttribute('color',new T.Float32BufferAttribute(color,3));
      if(!printed.length){geometry.setIndex(indices);return {geometry,material:finish};}
      // Keep the nearest-filtered paint on continuous surfaces. Individual
      // triangles per letter would blend the lettering under multisampling.
      while(uv.length<position.length/3*2)uv.push(0);
      geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geometry.setIndex(indices.concat(printed));
      geometry.addGroup(0,indices.length,0);geometry.addGroup(indices.length,printed.length,1);
      return {geometry,material:[finish,drawing(patternName)]};
    }

    // Cut a relief from a joinery drawing. Continuous paint runs share a
    // face. Close the silhouette and just the exposed depth changes, never
    // build a box per pixel. The steps between parts can be seen from either
    // side, and the same surfaces catch the ray and reflect in the pond.
    function relief(face,name,w,h,foot,back,depth,edge,stone=false){
      const {width,height}=images[name],pixel=sampler(name);
      const dx=w/width,dy=h/height,rows=[];
      for(let y=0;y<height;y++){
        const row=[];
        for(let x=0;x<width;x++){
          const tone=pixel(x,y);
          const z=tone!==null ? depth(x,y,tone) : back;
          row.push({tone,z});
        }
        rows.push(row);
      }
      for(let y=0;y<height;y++){
        const t=foot+(height-y)*dy,b=t-dy,row=rows[y];
        for(let x=0;x<width;x++){
          const {z,tone}=row[x];
          if(z<=back)continue;
          const l=(x-width/2)*dx,r=l+dx;
          const prev=row[x-1],next=row[x+1];
          if(prev?.z!==z){
            let end=x+1;while(row[end]?.z===z)end++;
            const right=(end-width/2)*dx;
            face([l,b,z],[right,b,z],[right,t,z],[l,t,z],tone,[name,x/width,1-y/height,end/width,1-(y+1)/height]);
            face([right,b,back],[l,b,back],[l,t,back],[right,t,back],edge?navy:plum);
          }
          const left=prev?.z??back,right=next?.z??back;
          const above=rows[y-1]?.[x].z??back,below=rows[y+1]?.[x].z??back;
          if(z>left)face([l,b,left],[l,b,z],[l,t,z],[l,t,left],edge || bark);
          if(z>right)face([r,b,z],[r,b,right],[r,t,right],[r,t,z],stone?0x44475b:edge || plum);
          if(z>above)face([l,t,z],[r,t,z],[r,t,above],[l,t,above],edge || (tone===black?plum:oak));
          if(z>below){
            if(stone){
              // Sun catches the chipped rim; the bottom stays dark where
              // the water meets the stone. Both follow the actual footprint.
              const split=x<5 || (x+3*y)%13<2?-.35:-.21;
              face([l,b,below],[r,b,below],[r,b,-.8],[l,b,-.8],0x33354a);
              face([l,b,-.8],[r,b,-.8],[r,b,split],[l,b,split],edge);
              face([l,b,split],[r,b,split],[r,b,z],[l,b,z],0x626372);
            }else face([l,b,below],[r,b,below],[r,b,z],[l,b,z],edge || black);
          }
        }
      }
    }

    // Trace each ridgeline from its ink. Bring the feet of the mountains
    // forward, fold the slopes into spurs, then descend on the far side.
    // The sky alone stays on the vault. Fold UVs at the panorama seams.
    scene.background=new T.Color(0x304a70);
    function horizon(name,radius,top,bottom){
      const points=[],uv=[],indices=[],sky=name==='sky';
      const image=images[name],{width,height}=image,data=pattern(image);
      const steps=sky?32:width,columns=sky?3:4;
      for(let i=0;i<=steps*4;i++){
        const a=(i/(steps*4)-.125)*tau-bearing, u=1-abs(i%(2*steps)-steps)/steps;
        const x=min(width-1,Math.floor(u*width));
        let row=0;
        while(row<height-1 && data[(row*width+x)*4+3]<128)row++;
        const peak=sky?1:1-(row+.28)/height;
        const ridge=radius*(1+.032*sin(17*a)+.018*cos(27*a));
        // Continue the last strip over the crown for tall, upward looks.
        const section=sky?[[radius,0],[radius,1],[radius,1,2.7]]:[
          [radius*.79,0],[radius*(.87+.05*cos(19*a)),peak*.46],[ridge,peak],[radius*1.16,0]];
        for(const [r,v,cap=0] of section){
          const j=points.length/3;
          const lift=sky ? .959+.041*cos(u*tau+PI) : 1;
          points.push(r*sin(a),r*lift*(bottom+(top-bottom)*v+cap),19-r*cos(a));
          uv.push(u,v);
          if(i && j%columns)indices.push(j-1-columns,j-1,j,j-1-columns,j,j-columns);
        }
      }
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
      geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);
      add(new T.Mesh(geometry,drawing(name)));
    }
    horizon('sky',240,.621,-.02);
    horizon('mountains',110,.226,-.022);
    horizon('hills',72,.174,-.022);
    horizon('pines',46,.111,-.007);
    solid('sun',local(pondFrame,-9-3*phone,64+8*phone,-196),(_,face)=>
      relief(face,'sun',26.4,26.4,-13.2,-1.8,()=>0,gold));

    // Cut each footprint to the waterline, including the asymmetrical corners
    // of the treads. The marks are printed on the actual walking surface.
    function footing(name,base,w,d){
      const height=base.elements[13]/base.getMaxScaleOnAxis();
      const pose=new T.Matrix4().makeRotationX(-PI/2).scale(new T.Vector3(w,d,height)).premultiply(base);
      const grass=name==='grass' || name==='earth';
      solid(name,pose,(_,face)=>relief(face,name,1,1,-.5,-1,()=>0,grass?pine:0x494c60,!grass));
    }
    const silk=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
    // Give each rooted plant its own pixel grid. A screen-sized grid changes
    // which side of a petal gets sampled even if the whole flower just pans.
    // Rasterize the actual triangles into separate tiles, with true depth.
    const plants=[],plantLayer=1,resolveLayer=2,printLayer=3;
    const lastEye=new T.Vector3(Infinity,0,0);
    const edgeWidth={value:0};
    let samples,plantPlate,tileInk,canPrint;
    function plant(mesh,cells){
      mesh.material=silk;
      plants.push({mesh,cells});
    }
    function prepareSheet(renderer){
      // Allocate by the closest view along the walk. Two banks pass right
      // beside the camera; giving them lotus-sized tiles loses entire petals.
      // Pack largest first, with two clear cells on each side for the rim.
      const extent=NightQuality.low?820:1024;
      if(2*extent>renderer.capabilities.maxTextureSize)return false;
      const unit=1/extent,scale=NightQuality.low ? .8 : 1;
      let x=0,y=0,row=0;
      plants.sort((a,b)=>b.cells-a.cells);
      for(const plant of plants){
        const side=2*Math.floor(plant.cells*scale/2)+4;
        if(x+side>extent){x=0;y+=row;row=0;}
        plant.tile=new T.Vector3((x+side*.5)*unit,(y+side*.5)*unit,(side*.5-2)*unit);
        row=max(row,side);x+=side;
      }
      if(y+row>extent)return false;
      const colorSpace=renderer.capabilities.isWebGL2?T.SRGBColorSpace:T.NoColorSpace;
      function target(size){
        return new T.WebGLRenderTarget(size,size,{
          colorSpace,depthTexture:new T.DepthTexture(size,size),
          minFilter:T.NearestFilter,magFilter:T.NearestFilter
        });
      }
      samples=target(2*extent);plantPlate=target(extent);
      plantPlate.texture.magFilter=plantPlate.texture.minFilter=T.LinearFilter;
      // Stable axes on a plane normal to the ray through the plant centre.
      // A camera turn alone doesn't change any of the samples in this frame.
      const axes=`
        mat3 frame(vec3 ray){
          vec3 forward=normalize(ray);
          vec3 up=abs(forward.y)>.9999 ? vec3(0.,0.,1.) : vec3(0.,1.,0.);
          vec3 right=normalize(cross(forward,up));
          return mat3(right,cross(right,forward),forward);
        }`;
      const uniforms={root:{value:null},tile:{value:null}};
      tileInk=new T.ShaderMaterial({
        side:T.DoubleSide,vertexColors:true,uniforms,
        vertexShader:`${axes}
          uniform vec4 root;
          uniform vec3 tile;
          varying vec2 offset;
          varying vec3 ink;
          void main(){
            vec3 ray=root.xyz-cameraPosition;
            vec3 point=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
            vec3 p=point*frame(ray);
            offset=p.xy*length(ray)/(max(p.z,.0001)*root.w);
            vec2 xy=(tile.xy+tile.z*offset)*2.-1.;
            gl_Position=vec4(xy*p.z,-projectionMatrix[2].z*p.z+projectionMatrix[3].z,p.z);
            ink=color;
          }`,
        fragmentShader:`varying vec2 offset;varying vec3 ink;
          void main(){
            if(max(abs(offset.x),abs(offset.y))>1.)discard;
            gl_FragColor=vec4(ink,1.);
            #include <colorspace_fragment>
          }`
      });
      // One batch of sample windows. Each one carries the centre, physical
      // radius and atlas rectangle of the geometry it belongs to.
      const centres=[],radii=[],tiles=[],corners=[],index=[];
      plants.forEach(({mesh,tile},i)=>{
        mesh.updateMatrixWorld();
        const geometry=mesh.geometry;
        if(!geometry.boundingSphere)geometry.computeBoundingSphere();
        const {center,radius}=geometry.boundingSphere.clone().applyMatrix4(mesh.matrixWorld);
        const root=new T.Vector4(center.x,center.y,center.z,1.19*radius);
        mesh.onBeforeRender=()=>{
          if(mesh.material!==tileInk)return;
          uniforms.root.value=root;uniforms.tile.value=tile;
          tileInk.uniformsNeedUpdate=true;
        };
        for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
          centres.push(center.x,center.y,center.z);radii.push(root.w);
          tiles.push(tile.x,tile.y,tile.z);corners.push(u,v);
        }
        const k=i*4;index.push(k,k+1,k+2,k,k+2,k+3);
      });
      const windows=new T.BufferGeometry();
      windows.setAttribute('position',new T.Float32BufferAttribute(centres,3));
      windows.setAttribute('radius',new T.Float32BufferAttribute(radii,1));
      windows.setAttribute('tile',new T.Float32BufferAttribute(tiles,3));
      windows.setAttribute('corner',new T.Float32BufferAttribute(corners,2));
      windows.setIndex(index);
      function pass(layer,geometry,input,vertexShader,fragmentShader,extra={}){
        const material=new T.ShaderMaterial({
          uniforms:{
            pigment:{value:input.texture},depthMap:{value:input.depthTexture},unit:{value:unit},...extra
          },
          extensions:{fragDepth:true,derivatives:true},transparent:layer===printLayer,
          vertexShader,fragmentShader:`varying vec2 at;
            uniform sampler2D pigment,depthMap;
            uniform float unit;
            ${fragmentShader}`
        });
        const mesh=add(new T.Mesh(geometry,material));
        mesh.layers.set(layer);mesh.frustumCulled=false;mesh.raycast=()=>{};
      }
      pass(resolveLayer,flat,samples,`varying vec2 at;
        void main(){at=uv;gl_Position=vec4(position.xy*2.,0.,1.);}`,`
        uniform vec3 greens[3];
        void main(){
          float z=1.,hits=0.;
          vec3 sum=vec3(0.),ink=vec3(0.);
          for(int y=0;y<2;y++)for(int x=0;x<2;x++){
            vec2 uv=at+(vec2(float(x),float(y))-.5)*unit*.5;
            float depth=texture2D(depthMap,uv).r;
            if(depth<1.){
              vec3 c=texture2D(pigment,uv).rgb;
              if(hits==0.)ink=c;
              sum+=c;z=min(z,depth);hits+=1.;
            }
          }
          gl_FragDepthEXT=z;
          // Keep a flat ink when the four samples agree. Match leaf mixes to
          // the garden palette; only blend at genuinely contrasting edges.
          const vec3 rim=vec3(.035,.021,.072);
          vec3 mean=sum/max(1.,hits);
          vec3 mid=sqrt(mean);
          float error=length(sqrt(ink)-mid);
          for(int i=0;i<3;i++){
            float d=length(sqrt(greens[i])-mid);
            if(d<error){error=d;ink=greens[i];}
          }
          // Put the outline colour in uncovered samples before filtering.
          // Otherwise a mix with transparent black leaves a blinking dark seam.
          vec3 fill=mix(ink,mean,smoothstep(.165,.23,error));
          gl_FragColor=vec4(mix(rim,fill,hits*.25),hits*.25);
          #include <colorspace_fragment>
        }`,{greens:{value:inks.slice(5,8).map(c=>new T.Color(c))}});
      pass(printLayer,windows,plantPlate,`${axes}
        attribute float radius;
        attribute vec2 corner;
        attribute vec3 tile;
        uniform float unit;
        varying vec2 at;
        varying float distanceToRoot;
        void main(){
          vec3 ray=position-cameraPosition;
          distanceToRoot=length(ray);
          vec2 q=corner*(tile.z+unit);
          at=tile.xy+q;
          vec3 p=position+frame(ray)*vec3(q*radius/tile.z,0.);
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,`
        varying float distanceToRoot;
        uniform mat4 projectionMatrix;
        uniform float edgeWidth;
        void main(){
          // Filter the transition between two inks, not their interiors.
          // Use a softer edge on partially covered petals and stems.
          vec2 pos=at/unit;
          vec2 footprint=fwidth(pos);
          float stepSize=max(footprint.x,footprint.y);
          // At the closest approach a tile cell spans several pixels. A
          // fixed fraction of the cell would turn the keyline into a halo.
          float fine=smoothstep(.23,.45,stepSize);
          float blendWidth=mix(.32,edgeWidth,fine);
          vec2 edge=clamp(footprint*blendWidth,vec2(.001),vec2(.99));
          vec2 local=fract(pos)-.5,limit=.5*(1.-edge);
          vec2 blend=(local-clamp(local,-limit,limit))/edge;
          vec2 uv=(floor(pos)+.5+blend)*unit;
          vec4 cell=texture2D(pigment,uv);
          if(cell.a<.99)cell=mix(cell,texture2D(pigment,at),.52*fine);
          float z=texture2D(depthMap,at).r;
          float coverage=cell.a;
          if(coverage<1.){
            vec2 dx=vec2(unit,0.),dy=vec2(0.,unit);
            float rim=max(max(texture2D(pigment,uv+dx).a,texture2D(pigment,uv-dx).a),
                          max(texture2D(pigment,uv+dy).a,texture2D(pigment,uv-dy).a));
            coverage=max(coverage,rim);
            if(coverage==0.)discard;
            if(z==1.)z=min(min(texture2D(depthMap,at+dx).r,texture2D(depthMap,at-dx).r),
                           min(texture2D(depthMap,at+dy).r,texture2D(depthMap,at-dy).r));
          }
          // Convert inverse depth along the tile axis back to camera space.
          if(z==1.)discard;
          float farZ=(1.-projectionMatrix[2].z)*.5;
          gl_FragDepthEXT=farZ+(z-farZ)*distanceToRoot*gl_FragCoord.w;
          gl_FragColor=vec4(cell.rgb,coverage);
          #include <colorspace_fragment>
        }`,{edgeWidth});
      lens.layers.enable(plantLayer);
      return true;
    }
    function printPlants(renderer,stage,camera){
      // Only the eye position affects the rays. A turn or FOV change can
      // reproject the last samples without redrawing any triangles.
      if(lastEye.equals(camera.position))return;
      printing=true;
      try{
        for(const {mesh} of plants){mesh.material=tileInk;mesh.frustumCulled=false;}
        camera.layers.set(plantLayer);renderer.setRenderTarget(samples);
        renderer.render(stage,camera);
        camera.layers.set(resolveLayer);renderer.setRenderTarget(plantPlate);
        renderer.render(stage,camera);
        lastEye.copy(camera.position);
      }finally{
        // Reflections and picking still use the real, unfiltered geometry.
        for(const {mesh} of plants){mesh.material=silk;mesh.frustumCulled=true;}
        printing=false;
      }
    }
    function draw(renderer,stage,camera){
      if(canPrint===undefined){
        const supported=renderer.capabilities.isWebGL2 || (renderer.extensions.has('WEBGL_depth_texture') &&
          renderer.extensions.has('EXT_frag_depth') && renderer.extensions.has('OES_standard_derivatives'));
        canPrint=supported && prepareSheet(renderer);
      }
      if(!canPrint){renderer.render(stage,camera);return;}
      // On Low even one backing pixel can span several display pixels.
      // Keep the transition narrower than one pixel, including after a downgrade.
      edgeWidth.value=NightQuality.low ? .78 : .63;
      const original=renderer.getRenderTarget(),mask=camera.layers.mask;
      camera.updateMatrixWorld();
      for(const {mesh} of plants)mesh.layers.set(plantLayer);
      try{
        printPlants(renderer,stage,camera);
        renderer.setRenderTarget(original);camera.layers.mask=mask;camera.layers.enable(printLayer);
        renderer.render(stage,camera);
      }finally{
        renderer.setRenderTarget(original);camera.layers.mask=mask;
        for(const {mesh} of plants)mesh.layers.set(0);
      }
    }

    const cottage=[];
    cottage.push(solid('timber workshop',houseFrame,(loft,face)=>{
      // Pattern measurements in the 79 × 60 front elevation.
      // Geometry uses the joinery mask, not the lit colours. The sign is
      // painted one native row lower for the view from the top step.
      drawing('workshop').map.image=images.facade;
      const glass=tone=>tone===0xffeab2 || tone===0xffb851;
      const trim=tone=>tone===0xa5c3e5 || tone===0x5267a5 || tone===0x140c1c;
      const flowers=tone=>tone===0xffc1d9 || tone===0xac79ec || tone===0x99d87d || tone===0x63c9a5;
      relief(face,'workshop',7.11,5.4,.87,-.14,(x,y,tone)=>{
        const d=abs(x-39);
        if(y<14 && x>=57)return -.14; // separate chimney on the right slope
        if(y>=24 && y<=34 && d<=24 && d+max(0,26-y,y-32)<=24)return .55;
        if(y<32){
          if(d*d+(y-15)**2<91)return glass(tone) ? .45 : .54;
          if(trim(tone))return .61;
          return .39;
        }
        if(d>=14 && d<=30 && y>=49 && y<=53)return .77;
        if(d>=15 && d<=29 && y>=34 && y<=48){
          if(y>=47 && flowers(tone))return .65;
          return glass(tone) ? .29 : .43;
        }
        if((d>=10 && d<=11) || d>=30)return .51;
        return .36;
      });
      // An enclosed house, not four intersecting paintings. Its cross section
      // follows the eave, pitch and ridge beneath the two shingled surfaces.
      loft([[.13,2.94,0,-2,2.16],[.84,2.94,0,-2,2.16],[.86,2.91,0,-2,2.16],
        [3.53,2.91,0,-2,2.16],[3.58,3.52,0,-2.1,2.38],[3.72,3.52,0,-2.1,2.38],
        [3.82,3.36,0,-2.1,2.38],[6.125,.08,0,-2.1,2.38]],4,
        j=>[plum,plum,black,bark,black,plum,oak,navy][j]);
      loft([[4.3,.27,1.93,-.68,.29],[5.38,.27,1.93,-.68,.29],[5.39,.35,1.93,-.68,.36],
        [5.56,.35,1.93,-.68,.36]],4,(j,k)=>j===1?(k===0?oak:bark):plum,.055);
      // Each tread has a horizontal top and its own vertical riser.
      const stair=sampler('steps');
      for(let i=0;i<3;i++){
        const h=.42+i*.22,w=1.48-i*.15,z=1.51-i*.39;
        loft([[h-.219,w,0,(z-.08)/2,(z+.08)/2],[h-.085,w,0,(z-.08)/2,(z+.08)/2],
          [h,w,0,(z-.08)/2,(z+.08)/2]],4,j=>j===1?plum:stair(17,5-2*i),.026);
        const l=-w+.22,r=l+.61;
        face([l,h+.004,z],[r,h+.004,z],[r,h+.004,z-.34],[l,h+.004,z-.34],stair(8,5-2*i));
      }
    }));
    for(const side of [-1,1]){
      const wall=local(houseFrame,side*2.936,2.19,-2,1,side*PI/2);
      cottage.push(solid('side windows',wall,(_,face)=>{
        relief(face,'wall',4.31,2.67,-1.335,-.13,(x,y,tone)=>{
          if(y>=20 && y<=22 && (x>=7 && x<=22 || x>=28 && x<=43))return .16;
          return tone===black || tone===bark ? .05 : 0;
        });
      }));
      const pitch=local(houseFrame,side*1.71,4.973,-2.1,1,side*PI/2);
      pitch.multiply(new T.Matrix4().makeRotationX(-.957));
      cottage.push(solid('tile courses',pitch,(_,face)=>{
        relief(face,'tiles',4.74,4.2,-2.1,-.14,(_,row)=>row%6<2?.048:.09);
      }));
    }
    footing('grass',local(houseFrame,0,.29,-2.25),9.9,7.2);
    for(const side of [-1,1])hedge(houseFrame,side*3.07,.29,.64,3.06,side*.32,232);

    // Paint both faces of a curved spray on the same grid. Close only
    // exposed edges so the silhouette stays stepped from the side.
    function hedge(base,x,y,z,width,yaw=0,cells=width<1?56:96){
      const bed=local(base,x,y,z,width/100,yaw);
      const small=width<1;
      const shape=small?'edging':width>10?'woodland':x>0?'east bed':'west bed';
      plant(solid(shape,bed,(loft,face)=>{
        const seed=shape==='woodland'?7:shape==='east bed'?11:17;
        const top=small ? .47 : shape==='woodland' ? .85 : 1;
        const spray=[
          '    76   a9   ',
          '  99776 aa7  7',
          ' 7766567776577',
          ' 5556777546675',
          '4576665444764 ',
          ' 477544677554 ',
          ' 4455476644455',
          '  45665445554 ',
          '  3445533444  ',
          '    343334    '
        ];
        const shoots=[
          '  97          ',
          '  677  997  97',
          '   56777656776',
          ' 775455556655 ',
          ' 567636677544 ',
          '  45465434566 ',
          '  3555446545  ',
          '    3345344   '
        ];
        const cluster=[
          '    hh   h  ',
          '  hppph hpp ',
          '  ppylllpyp ',
          ' lplpgsrllr ',
          ' p rrplr hpp',
          'hhpprl  pghp',
          'lpgyplh lpp ',
          ' lppslpp rr ',
          '  rlrgypl   ',
          '    rllr    '
        ];
        const bud=[
          '   hh   ',
          ' hhppp  ',
          ' hpllhh ',
          ' lpgypp ',
          'rplppll ',
          ' rrlsr  ',
          '    r   '
        ];
        const green={3:navy,4:pine,5:sea,6:inks[6],7:mint,9:inks[9],a:gold};
        const shade={3:black,4:navy,5:pine,6:sea,7:inks[6],9:mint,a:inks[9]};
        const blush={h:inks[21],p:pink,l:lilac,r:rose,s:inks[17],g:peach,y:gold};
        const light={h:cream,p:gold,l:inks[21],r:lilac,s:rose,g:peach,y:cream};
        function crown(rows,paint,u,h,v,size,turn,depth){
          const w=rows[0].length,n=rows.length,dx=cos(turn),dz=sin(turn);
          const underside=rows===spray || rows===shoots?pine:rose;
          const point=(i,j,side)=>{
            const along=(i-w/2)*size;
            const dome=max(0,1-(2*i/w-1)**2-(2*j/n-1)**2);
            const across=(side*(.22+depth*dome)+j*.24)*size;
            return [u+along*dx+across*dz,(h-j*size)*top,v-along*dz+across*dx];
          };
          for(let j=0;j<n;j++)for(let i=0;i<w;i++){
            const ink=paint[rows[j][i]];
            if(!ink)continue;
            const a=point(i,j,1),b=point(i+1,j,1),c=point(i+1,j+1,1),d=point(i,j+1,1);
            const e=point(i,j,-1),f=point(i+1,j,-1),g=point(i+1,j+1,-1),k=point(i,j+1,-1);
            face(a,d,c,b,ink);face(e,f,g,k,ink);
            if(!paint[rows[j-1]?.[i]])face(a,b,f,e,ink);
            if(!paint[rows[j+1]?.[i]])face(d,k,g,c,underside);
            if(!paint[rows[j][i-1]])face(a,e,k,d,ink);
            if(!paint[rows[j][i+1]])face(b,c,g,f,ink);
          }
        }
        // A continuous root in shadow, with interleaved light and dark
        // sprays climbing behind it and spilling over the water's edge.
        loft([[-3,41,0,1,10],[1,45,0,1,13],[5*top,41,0,1,10],[9*top,32,0,0,6]],12,
          (j,i)=>j<2?navy:i%3?sea:pine);
        // Keep the shorter sprays on the easel and keepsake ledges below the controls.
        const count=small?4:7;
        for(let i=0;i<count;i++){
          const u=(i-(count-1)*.5)*(small?21:11.6),t=seed+2.7*i;
          const h=19+5*cos(t)-abs(u)*.10+(small?6:0),lean=.54*sin(t);
          crown(spray,i%3===0?shade:green,u,h,-5,small?2.4:1.74,lean,4.2);
          crown(shoots,i%3===1?shade:green,u+3*sin(t),h*.65,6,small?2:1.38,-lean,2.8);
          const front=i%3!==1,height=front ? h*.58+2+3*sin(t) : h+5,v=front?12:1;
          const scale=small?1.7:.96+.18*sin(3.7*i+seed);
          loft([[0,1,u,v-5],[height*top,1,u+2,v]],4,pine);
          const petals=(i+seed)%4===0?light:blush;
          crown(i%3===0?bud:cluster,petals,u+2,height+4,v,scale,lean*.5,1.8);
          if(!small && (i===2 || i===4)){
            loft([[(height-4)*top,.65,u+1,v-1],[(height+4)*top,.6,u-4,v+1]],4,pine);
            crown(bud,petals===light?blush:light,u-4,height+7,v+1,.77,-lean,1.6);
          }
        }
      }),cells);
    }

    // The wisteria study's nine volumes: four leaf masses, heartwood and
    // four hanging sprays. Both resolutions have the same roots and boughs.
    // Four opaque RGB pixels per triangle: [part, plate, 0], then three XYZ
    // triples in the study's 200 × 176 × 151 grid. Zero part = end padding.
    // Project the paint from the front, side or top once, in model space.
    // In particular the yellow leaf tips don't move when the viewer turns.
    function wisteria(name,source=name){
      const data=pattern(images[source]),points=[],uv=[];
      for(let i=0;i<data.length && data[i];i+=16){
        const row=data[i]-1,plate=data[i+1];
        for(let j=i+4;j<i+16;j+=4){
          const x=data[j],y=data[j+1],z=data[j+2];
          // Lift the bough and its sprays together to clear the stage roof
          // on the island, or the workshop plaque on narrow screens.
          const rise=name==='island tree' ? .575*max(0,x-85) :
            name==='tree' ? phone*max(0,x-96)*.69 : 0;
          points.push(x-60,163-y+rise,z-75);
          const u=plate===1?z:x,v=plate===2?z:y;
          uv.push((plate*200+u+.5)/600,1-(row*176+v+.5)/1584);
        }
      }
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
      geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      models.set(name,{geometry,material:drawing('pigment')});
    }
    wisteria('tree');wisteria('grove');wisteria('island tree','tree');
    const distant=drawing('pigment').clone();
    distant.color.setHex(0x91a4ca);
    function lantern(loft,x,y,z,r,hanging=false){
      // Wrap four panes of the workshop's round window around the shade.
      // Read each line from the crown down, starting at a wooden rib.
      const ring=(h,w)=>[y+h*r/10,w*r/10,x,z];
      const paper=[
        'bttttttt','bppgggpp','bggllggp','bgllllgg','bgllglgg',
        'bllllllg','bllllllg','blllgllg','bggllllg','pggggggg',
        'bllllllg','bllllllg','bllllllg','bllllglg','bgllllgg',
        'pggllggp','bgggggpp','bggppppp','bppppppt','bttttttt'
      ];
      const paint={b:bark,t:oak,p:peach,g:gold,l:cream};
      const widths=[5,6,7,9,9,10,10,10,10,10];
      const ribs=[],last=paper.length-1;
      for(let row=0;row<paper.length;row++){
        const w=widths[min(row,last-row)];
        ribs.push(ring(row-9.9,w),ring(row-9.1,w));
      }
      loft(ribs,32,(j,i)=>paint[paper[last-Math.floor(j/2)][i%8]],r*.12);
      // Lacquered caps, a brass clasp and a silk knot below the pendant.
      for(const sign of [-1,1]){
        const cap=[[9.8,5],[10,6],[11,6],[11.2,5],[12,5],[12.2,3],[13,3]];
        if(sign<0)cap.reverse();
        loft(cap.map(([h,w])=>ring(sign*h,w)),12,(j,i)=>{
          const band=sign>0?j:cap.length-j;
          if(band===2)return i%3===0?peach:oak;
          if(band===4)return i%3===0?sea:pine;
          return plum;
        },r*.085);
      }
      if(hanging){
        loft([ring(-15,1),ring(-14,2),ring(-13,1)],8,gold,r*.06);
        loft([ring(-20,1.8),ring(-18,1.8),ring(-17.8,1.2),ring(-15,1.2)],8,
          (j,i)=>j===1?rose:i%3?lilac:pink,r*.067);
      }
    }
    function wisteriaTree(tree,name='tree'){
      solid(name,tree);
      solid('silk pendant',tree,loft=>{
        lantern(loft,39,67,15,7.3,true);
        loft([[76,.68,39,15],[91,.68,39,15]],6,black);
      });
    }
    const spanY=2*Math.tan(stops[0].fov*PI/360), spanX=spanY*aspect;
    for(const side of [-1,1]){
      if(side>0){
        const offset=min(6.42,spanX*9.45*.5+3.14);
        const tree=frame(pondPoint(offset,.093,9.45),bearing-.28,.0364);
        tree.scale(new T.Vector3(-(.915-.06*phone),1+.27*phone,1));
        wisteriaTree(tree);
        footing('grass',tree,113,76);
        hedge(tree,-22,0,24,69,0,192);hedge(tree,47,0,22,60,.25,192);
      }
      const bank=frame(pondPoint(side*(4.54-.26*phone),0,14.4),bearing);
      footing('grass',local(bank,0,.11,0),4.18,2.88);
      hedge(bank,-side*.51,.11,.51,3.44,0,272);
      solid('garden light',local(bank,-side*(side<0?1.55:1.07),0,.22),loft=>{
        loft([[0,.11],[.14,.13],[.16,.056],[1.37,.056],[1.46,.19]],8,(j,k)=>k===0?peach:bark,.025);
        lantern(loft,0,1.67,0,.171);
      });
      for(const [x,z,size,yaw] of [[10,2,.04,1.38],[14,12,.035,.87],[10.65,25,.023,.53],[22,24,.039,.83]]){
        const base=frame(pondPoint(side*x,.1,z),bearing-side*yaw,size);
        base.scale(new T.Vector3(-side,1,1));
        if(side>0 || z>14)solid('grove',base).material=distant;
        footing('grass',base,111,71);
        hedge(base,0,0,25,93);
      }
    }

    // Keep the tread centres on the spline followed by the relief print.
    const landings=[];
    for(let i=0;i<=20;i++){
      const point=trail.getPointAt(i/20);
      point.y=.22;landings.push(point);
      const width=(1.31+.09*sin(i*3))*(1-(.107+.592*phone)*clamp((point.z-8)/4));
      const base=frame(point,bearing+.08*sin(i));
      footing(['slate','pearl','stone'][i%3],base,width,.7);
    }
    // The lotus study in its original units, tessellated once per growth
    // stage. Two-sided curved blades wrap around a cup of raised stamens.
    function lotus(face,stage){
      const petal=1,leaf=2,wood=3,gold=4,drop=5;
      const ab=new T.Vector3(),ad=new T.Vector3(),sun=new T.Vector3(-.57,.8,-.2).normalize();
      function sheet(kind,cols,rows,position,dye){
        let last;
        for(let j=0;j<=rows;j++){
          const row=[];
          for(let i=0;i<=cols;i++){
            row.push(position(i/cols,j/rows));
            if(!i || !j)continue;
            const a=last[i-1],b=last[i],c=row[i],d=row[i-1];
            ab.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
            ad.set(d[0]-a[0],d[1]-a[1],d[2]-a[2]);
            const n=ab.cross(ad).normalize().dot(sun);
            const ink=dye((i-.5)/cols,(j-.5)/rows);
            face(a,b,c,d,inks[light(kind,ink,kind===leaf || kind===petal?-n:n)]);
          }
          last=row;
        }
      }
      function light(kind,ink,n){
        if(kind===petal){
          if(n<-.38)return ink===11?20:ink===21?19:ink===18?17:18;
          if(n<.08)return ink===11?21:max(18,ink-1);
          if(n>.73&&ink!==18)return ink===11||ink>=21?11:ink+1;
        }
        if(kind===leaf){
          if(n<-.18)return 4;
          if(n<.34)return ink>=7?6:5;
          if(n>.8 && ink===5)return 6;
        }
        if(kind===gold)return ink===12&&n>.66?13:ink;
        if(kind===wood)return n>.35?7:n>0?5:4;
        if(kind===drop)return n>.62?11:n>.24?8:5;
        return ink;
      }
      function stalk(x,z,dx,dz,h,r){
        r*=stage==='bud'?2:1.55;
        sheet(wood,6,3,(u,v)=>[x+dx*v*(2-v)+r*cos(tau*u),-.4+v*(h+.5),z+dz*v+r*sin(tau*u)],()=>5);
      }
      function roundel(kind,x,y,z,r,h,ink){
        sheet(kind,5,3,(u,v)=>[x+r*sin(v*PI)*sin(u*tau),y-h*cos(v*PI),z+r*sin(v*PI)*cos(u*tau)],()=>ink);
      }
      function pad(x,z,r,h,tilt,spin){
        if(h>2)stalk(x+2,z-1,-2,1,h,.84);
        const tip=(u,v)=>{
          const a=u*(tau-.24)+spin,dist=v*r*(1+.033*sin(5*a+spin)+.055*cos(3*a-1)),rx=dist*sin(a),rz=dist*cos(a);
          const lift=v*v*r*(.075+.03*cos(6*a+spin)+.023*cos(3*a)+.016*cos(11*a));
          return [x+rx,max(.48,h+lift+tilt*(rx*.48-rz*.81)),z+rz*.92];
        };
        sheet(leaf,40,6,tip,(u,v)=>v>.91?7:v<.1?9:sin(tau*u*8+.1)>.75?5:6);
        for(let j=0;j<8;j++){
          const reach=.61+.22*cos(j*17);
          sheet(leaf,1,4,(u,v)=>{
            const p=tip(j/8+.038+.014*sin(PI*v)+(u-.5)*.055*(1-v*.52),.07+reach*v);
            p[1]+=.64;return p;
          },(_,v)=>v<.38?9:7);
        }
        for(const [u,v,size] of [[.27,.59,1.6],[.24,.48,.72]]){
          const [a,b,c]=tip(u,v);roundel(drop,a,b+.6,c,size,size*.86,8);
        }
      }
      function flower(h,variation){
        stalk(2,-1,-2,1,h,1.2);
        // Open blades roll outwards; upright inner petals curl in towards the cup.
        function whorl(n,phase,rise,reach,width,inner){
          for(let k=0;k<n;k++){
            const a=phase+tau*k/n+.036*sin(7*k+phase), bend=.95+.085*sin(15*k+.4), side=cos(a);
            const height=rise*bend,span=reach*(1+.062*cos(3*k+phase));
            sheet(petal,6,7,(u,v)=>{
              const t=u*2-1, arch=Math.pow(max(0,sin(PI*v)),.78), curl=t*t*arch;
              const across=t*width*arch*(.96+.25*v)+1.8*v*v*sin(k*1.8);
              const dist=3+span*(inner ? .83*v+.22*sin(v*PI) : v)-curl*(inner?3.1:1.8);
              const y=h+height*(inner?v:.37*v+.63*v*v)+curl*2.10-3.7*t*t*v*v*min(1,arch*2.45)+across*(inner ? .12 : .085)-.145*dist*side;
              return [sin(a)*dist+cos(a)*across, y, cos(a)*dist-sin(a)*across];
            },(u,v)=>{
              const t=abs(2*u-1);
              if(v<.18)return 18;
              if(v>.9)return 19;
              if(t>.82)return v>.47?19:18;
              if(abs(u-.5)<.1 && v>.37 && v<.78)return inner?21:19;
              return v>.59||t>.67?20:inner?11:21;
            });
          }
        }
        whorl(8,.38+variation,stage==='half'?19:14.5,stage==='half'?27:35,13.5,false);
        whorl(7,.19+variation,stage==='half'?28:25.5,stage==='half'?18:23.5,11.8,true);
        // The flower sits on a small flared green calyx, not on the leaf surface.
        sheet(leaf,10,2,(u,v)=>[sin(tau*u)*(1+5*v),h-3+v*4,cos(tau*u)*(1+5*v)],()=>5);
        const heart=16.2;
        for(let i=0;i<12;i++){
          const a=tau*i/12,rad=9.5+1.05*cos(13*i),height=heart-2.1+1.65*sin(i*5);
          sheet(gold,4,1,(u,v)=>[(4+(rad-4)*v)*sin(a)+.45*cos(tau*u),h+2+v*(height-2),(4+(rad-4)*v)*cos(a)+.45*sin(tau*u)],()=>13);
          roundel(gold,rad*sin(a),h+height,rad*cos(a),1.17,1.5,i%4?10:11);
        }
        sheet(gold,12,2,(u,v)=>[(4+3*v)*sin(u*tau),h+4+v*(heart-4),(4+3*v)*cos(u*tau)],()=>12);
        sheet(gold,12,1,(u,v)=>[7*v*sin(u*tau),h+heart,7*v*cos(u*tau)],()=>10);
        for(let i=0;i<7;i++){
          const a=tau*i/6,r=i===6?0:4.3;
          roundel(gold,sin(a)*r,h+heart+.05,cos(a)*r,.82,.35,12);
        }
      }
      function bud(x,z,height,size){
        stalk(x+9,z+1,-9,-1,height,1);
        for(let k=0;k<5;k++){
          const a=tau*k/5+.35,reach=size*(k%2 ? .97 : .81);
          sheet(petal,5,7,(u,v)=>{
            const arc=a+(u-.5)*1.46, r=reach*(.018+.39*Math.pow(max(0,sin(PI*Math.pow(v,.75))),.9));
            return [x+sin(arc)*r+size*.19*v,height+v*size*(1-.13*abs(2*u-1)**2*sin(v*PI)),z+cos(arc)*r];
          },(u,v)=>v>.87?19:u>.65?21:20);
          sheet(leaf,4,4,(u,v)=>{
            const arc=a+(u-.5)*1.6*(1-v),r=size*(.07+.33*sin(PI*v*.63));
            return [x+sin(arc)*r+v*size*.10,height-1+v*size*.34,z+cos(arc)*r];
          },()=>6);
        }
      }
      if(stage==='bud')bud(-3,0,28,25);
      else if(stage!=='leaf')flower(stage==='half'?20:22,stage==='half' ? .43 : 0);
      pad(-22,16,31,1.2,.04,.48);
      pad(24,-14,25,3.4,.12,1.4);
    }
    function lily(base,x,z,width,stage='open',cells){
      const flower=local(base,x,0,z,width/100,.37*sin(x*3+z));
      // A first-step bloom can fill the corner of the frame as the camera
      // passes it. Keep the grid fixed for the entire trip, even on turns.
      const front=NightQuality.low?74:78;
      if(cells===undefined){
        if(stage==='open')cells=z>-6?front:96;
        else cells=stage==='half'?78:44;
      }
      plant(solid('lotus '+stage,flower,(_,face)=>lotus(face,stage)),cells);
    }
    const leftDepth=6.8+.74*phone, rightDepth=6.12-phone;
    const leftX=-min(.30*spanX+.028*phone,.46)*leftDepth, rightX=min((.316-.046*phone)*spanX,.54)*rightDepth;
    const rightWidth=min(.225*spanY,.364*spanX)*rightDepth;
    // Pivot the whole island toward the fork, including its shoreline, picking
    // surfaces, planting and audience position. Positive v leads upstage.
    const across=bearing+50*PI/180;
    const scale=clamp(-leftX/2.93);
    const shore=frame(pondPoint(leftX,0,leftDepth),across,scale);
    const bank=(u,y,v)=>local(shore,u,y,-v);
    for(const side of [-1,1]){
      const spread=1-.37*phone;
      const blooms=side<0 ? [
        [-1.89*spread,4.89,.68],[-2.43*spread,4.55,.39,'bud'],[-1.47*spread,5.16,.29,'leaf'],
        [leftX-.81,2.35,.49,'half'],[-2.69*spread,4.01,.46,'leaf'],[leftX-4.12,4.92,.53],
        [leftX-2.96,12.7,.68,'bud'],[leftX-5.21,9.3,1.18]
      ] : [
        [1.89*spread,4.89,.68],[2.43*spread,4.99,.39,'bud'],[1.47*spread,5.16,.29,'leaf'],
        [3.13*spread,5,.49,'half'],[2.69*spread,4.3,.46,'leaf'],[3.92*spread,5.53,.53],
        [2.34*spread,8.3,.69,'half',128],[2.63*spread,7.94,.36,'bud'],[2.05*spread,8.74,.38,'leaf'],
        [3.96*spread,10.8,.89],[2.62*spread,12.2,.68,'bud'],[7.1*spread,9.3,1.18]
      ];
      for(const [x,d,size,stage,cells] of [...blooms,[side*4.1*spread,15.6,.91],
        [side*2.89*spread,side>0?16.16:17.52,.71,'half'],[side*6.5*spread,14,1.1]
      ])lily(pondFrame,x,-d,size*(1-.36*phone),stage,cells);
      if(phone>.35){
        lily(pondFrame,side<0?-.98:.47,-3.88,.31,side<0?'half':'open');
        lily(pondFrame,side<0?-1.16:.67,-4.13,.19,'bud');
      }
    }

    // Pixel lettering for the brass book cover.
    const letters={
      B:[30,17,17,30,17,17,30],O:[14,17,17,17,17,17,14],K:[17,18,20,24,20,18,17]
    };
    function print(pen,text,x,y,size,width){
      const dx=min(size,Math.floor(width/(text.length*6-1)));
      let left=Math.round(x-(text.length*6-1)*dx/2);
      for(const char of text){
        letters[char]?.forEach((bits,row)=>{
          for(let col=0;col<5;col++)if(bits&(16>>col))pen.fillRect(left+col*dx,y+row*size,dx,size);
        });
        left+=6*dx;
      }
    }
    // Prints sit just in front of the wood surface, in its own coordinate
    // system. They participate in both the main depth pass and the water lens.
    function inset(frame,x,y,z,w,h,width,height){
      const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
      // The first update supplies the actual pixels. Don't allocate GPU storage
      // for the placeholder: the curtain canvas arrives at a larger resolution.
      const map=new T.Texture(canvas);map.colorSpace=T.SRGBColorSpace;
      map.magFilter=T.NearestFilter;
      const face=add(new T.Mesh(flat,new T.MeshBasicMaterial({map})));
      face.position.set(x,y,z);face.scale.set(w,h,1);face.applyMatrix4(frame);
      return face;
    }
    const fork={door:[[-.61,-.61],[.61,-.61],[.61,.61],[-.61,.61]].map(([x,y])=>
      new T.Vector3(x,2.25+y,.427).applyMatrix4(houseFrame))};
    // A small, fixed stained-glass emblem identifies the studio. Its arch,
    // carving and hanging lamp stand forward of the original door recess.
    cottage.push(solid('workshop arch',houseFrame,(_,face)=>{
      relief(face,'arch',2.61,2.46,.868,.358,(x,y,tone)=>{
        if(x>73 && y>17)return .635;
        if(x<14 || x>71 || y<9)return .569;
        if(tone===0xe473ae || tone===0xff98bc || tone===0xb95392)return .59;
        if((x-42)**2+(y-30)**2<280)return .472;
        return x<18 || x>66 || x>57 && y>42 && y<60 ? .523:.415;
      });
    }));
    function island(base){
      // A single continuous turf top; use the same edge for the cut bank and reflected waterline.
      const front=[[-3.73,1.18],[-3.61,.65],[-3.28,.32],[-2.96,.16],[-2.38,-.04],[-1.68,.04],[-1.34,-.14],[-.98,-.46],[-.51,-.73],
        [.1,-.77],[.63,-.69],[1.18,-.40],[1.57,-.09],[1.83,.04],[2.22,.15],
        [2.91,.36],[3.29,.75],[3.91,1.15],[4.49,1.42],[5.11,1.83],[5.58,2.45],[5.74,3.16]];
      const rear=[[-3.73,1.18],[-3.36,2.14],[-2.92,2.43],[-1.96,2.76],[-1.34,3.03],
        [-.1,3.84],[1.7,4.14],[3.57,4.29],[4.62,4.12],[5.36,3.71],[5.74,3.16]];
      function trace(points,x){
        let i=1;
        while(points[i][0]<x)i++;
        const [xa,za]=points[i-1],[xb,zb]=points[i];
        return za+(zb-za)*(x-xa)/(xb-xa);
      }
      const grain=(i,j)=>{const v=sin(i*338.74+j*72.515)*227.13;return v-Math.floor(v)};
      const pace=.057;
      const coast=u=>trace(front,u)+.038*sin(u*8)+.022*sin(u*22)-.11*clamp((u-1.1)/.8)*clamp((4.68-u)/1.7);
      const height=(u,v)=>.251-.116*clamp((-u-.54)/1.2)-.096*clamp((v-.32)/1.96)*clamp((u+2.1)/1.8)-.042*clamp((u-3.7)/1.13);
      const stripes=[];
      for(let i=Math.round(front[0][0]/pace);i<Math.round(front[front.length-1][0]/pace);i++){
        const u=(i+.5)*pace,l=Math.round(coast(u)/pace),r=Math.ceil(trace(rear,u)/pace);
        stripes.push({i,l,r});
      }
      // Positions in metres relative to the easel: centre, radii, skew.
      const pavers=[[-.21,-.60,.39,.125,-.12],[-.04,-.31,.38,.125,.08],
        [.58,.19,.28,.135,.34],[.92,.55,.32,.16,.33],[1.23,.96,.31,.168,.12],
        [1.49,1.41,.34,.175,-.11],[1.7,1.87,.35,.178,-.11],[1.8,2.26,.365,.154,.025]];
      const path=(u,v)=>{
        const centre=v<0?.23*v:.07+1.38*v-.253*v*v;
        return abs(u-centre)-.345-.073*sin(7*v)-.035*sin(v*17+2*u);
      };
      solid('island bank',base,(_,face)=>{
        const pt=(x,z,t=0)=>[x*pace,height(x*pace,z*pace)+t,-z*pace];
        for(let k=0;k<stripes.length;k++){
          const {i,l,r}=stripes[k],x=(i+.5)*pace;
          for(let j=l;j<r;j++){
            const v=(j+.5)*pace,near=j-l,g=grain(i,j),s=grain(Math.floor((i+.6*sin(j))*.29),Math.floor(j*.4));
            const shine=sin(x*6+v*4)+.72*cos(v*7-x*.8)+.58*sin(x*3-v*4)+s+g*.28;
            const shade=(x<-1.4 && v>.25 && v<1.92) || (x<.74 && v>-.23+.06*sin(9*x) && v<.3 && x>-.7) || (v>2.17+.1*sin(7*x) && x<3.85 && x>-.22);
            let tone=(shine>2.4?inks[9]:shine>1.05?mint:shine>.02?inks[6]:sea);
            if(near<=2)tone=near===0?(s>.6?inks[9]:mint):near===1?mint:inks[6];
            if(shade)tone=shine>1.8?sea:shine>.8?pine:0x25485b;
            if(near>0)for(const [cx,cy,rw,rd,phase] of pavers){
              const a=(x-cx)/rw,b=(v-cy-(x-cx)*phase)/rd;
              const radius=max(abs(a),abs(b),(abs(a)+abs(b))*.665);
              if(radius>=1.09)continue;
              tone=radius>.98 || b<-.61 ? 0x364466 : radius>.81 ? 0x5f6580 : s<.4 ? 0x99919a : 0xb6a7a3;
              if(b>.63 && radius<1)tone=0xd7cfbd;
              if(shade)tone=radius<.89?0x66627a:0x333250;
            }
            face(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),tone);
          }
          function rim(a,b,j){
            const h=grain(Math.floor(i/4),j),edge=-.04-.014*h;
            const va=pt(...a),vb=pt(...b),at=(p,t)=>[p[0],t,p[2]];
            function tier(lo,hi,c){face(at(va,lo[0]),at(vb,lo[1]),at(vb,hi[1]),at(va,hi[0]),c)}
            const band=t=>[va[1]+t,vb[1]+t];
            tier([-.05,-.05],band(-.104),h>.44?navy:0x25345c);
            tier(band(-.104),band(edge),h>.68?0x40516e:inks[3]);
            tier(band(edge),band(-.014),h>.55?sea:pine);
            tier(band(-.014),band(0),h>.44?inks[6]:sea);
          }
          rim([i,l],[i+1,l],l);rim([i+1,r],[i,r],r);
          const left=stripes[k-1],right=stripes[k+1];
          for(let j=l;j<r;j++){
            if(!left || j<left.l || j>=left.r)rim([i,j+1],[i,j],j);
            if(!right || j<right.l || j>=right.r)rim([i+1,j],[i+1,j+1],j);
          }
        }
        // A few low sprays and fallen petals mark the edge of the shared lawn.
        function chip(u,v,w,h,ink,up=.004){
          const p=(a,b)=>[a,height(a,b)+up,-b];face(p(u,v),p(u+w,v),p(u+w,v+h),p(u,v+h),ink);
        }
        for(let i=0;i<114;i++){
          const x=-2.65+7*grain(i,71),v=coast(x)+.17+grain(i,143)*1.22;
          if(v>2.46 || abs(x)<.66 && v<.15 || (x>0 && path(x,v)<.09))continue;
          const w=x<0 ? .031 : .04,y=height(x,v);
          if(grain(i,81)>.59){
            chip(x,v,w*1.25,w*1.4,rose);chip(x-w*.55,v+w*.7,w*1.25,w*1.6,i%3?pink:inks[21],.007);
            continue;
          }
          const c=i%4?sea:pine;
          for(let k=-1;k<=1;k++){
            const a=x+k*w*.64,h=(.042+.056*grain(i,k))* (k===0?1:.74),u=a+w*.4*k;
            face([a,y-.003,-v],[a+w*.58,y-.003,-v],[u+w*.58,y+h,-v],[u,y+h,-v],c);
            face([u,y+h,-v],[u+w*.58,y+h,-v],[u+w*.58,y+h+.016,-v],[u,y+h+.016,-v],i%4===0?gold:inks[9]);
          }
        }
      });
    }
    const home=frame(pondPoint(rightX,.251,rightDepth),bearing-.21,rightWidth/2.45);
    footing('grass',home,3.43,2.2);
    hedge(home,0,-.04,-.72,2.95,0,192);
    for(const side of [-1,1]){
      hedge(home,side*1.25,0,.38,.94,-side*.58);
      const pad=new T.Vector3(side<0?-.44:1.3,0,1.28).applyMatrix4(home);
      pad.y=0;
      lily(frame(pad,bearing-.21),0,0,.57*rightWidth/2.45,'bud');
    }
    const keepsakes=window.NVPerch?.model?.(T,'planet',print);
    if(keepsakes){
      keepsakes.applyMatrix4(home);add(keepsakes);
      // Keep the observatory's brass and velvet in their own light, not the
      // illustration's palette. The same model also casts the shelf shadows.
      add(new T.DirectionalLight(0xffd28a,2.28)).position.set(-3,5,1);
      add(new T.DirectionalLight(0x8bb9fa,1.19)).position.set(4,2,-3);
    }
    island(bank(0,0,0));
    const stagePose=bank(1.755,.175,2.86);
    // Recess the paper behind the curtains and posts. Its ink is a separate
    // moving layer, so the scenery and its reflection never contain a baked cel.
    const unit=3.96/160;
    const theater=solid('garden theater',stagePose,(loft,face)=>{
      // Leave room behind the moving hem below the bottom of the paper.
      const pendant=(x,y)=>y>=44 && y<70 && (x<14 || x>=146);
      relief(face,'theater',160*unit,141*unit,-.06,-.38,(x,y)=>{
        if(y<44)return y<38?.31:.45;
        if(y>=122)return y>=130?.42:.48;
        if(pendant(x,y))return -.38;
        return x<23 || x>=137 || y>=120 ? .365 : .23;
      });
      // Only the illustrated view uses the two flat pendants on the plate.
      // Suspend round paper shades at the same hooks in the eaves. Work in
      // the print's row coordinates, from the tassel up to the roof.
      for(const side of [-1,1]){
        const ring=(row,r)=>[(141-row)*unit-.06,r*unit,side*73.5*unit,.235];
        const amber=0xffc755,copper=0xe58943,brass=0xca8a45;
        const ribs=[gold,amber,gold,amber,copper,0x923d3e,copper,amber];
        loft([ring(60,3.7),ring(59,4.7),ring(58,5.65),ring(56,5.65),
          ring(54,5.65),ring(51,5.65),ring(50,4.7),ring(49,3.7)],24,(j,i)=>{
          const facet=i%8;
          if(j<2 || j===7)return facet===5 ? bark : copper;
          if(j===2 || j===6)return facet>=4 && facet<=6 ? copper : amber;
          if(j===4 && facet===0)return cream;
          return ribs[facet];
        },.72*unit);
        // Stepped lacquer caps, brass bands, chain and knotted silk.
        for(const y of [62,49]){
          loft([ring(y,2.9),ring(y-.6,3.9),ring(y-1.5,3.9),ring(y-2,2.9)],12,
            (j,i)=>j===2 ? (i%4 ? brass : oak) : plum,.46*unit);
        }
        loft([ring(47.3,.76),ring(43,.76)],8,brass,.42*unit);
        loft([ring(65.5,.68),ring(64,1.25),ring(63.5,.65),ring(61.6,.65)],8,
          (j,i)=>j===2 && i%3 ? gold : brass,.4*unit);
        loft([ring(69.2,1.8),ring(68,1.65),ring(65,.96)],12,
          (j,i)=>j===1 ? rose : i%3 ? 0xcb4d7c : 0xff9181,.5*unit);
      }
    });
    const screen=inset(stagePose,-2*unit,(141-88)*unit-.06,.24,48*unit,48*unit,128,128);
    screen.material.transparent=true;
    screen.material.depthWrite=false;
    const screenMap=screen.material.map;
    screenMap.generateMipmaps=false;screenMap.minFilter=T.NearestFilter;
    const projector=screenMap.image.getContext('2d');
    projector.imageSmoothingEnabled=false;
    // The curtain hangs between the recessed paper and the proscenium. Use
    // the same native pixels and projection for the brass loop and its target.
    const drape=inset(stagePose,0,59*unit-.06,.319,114*unit,76*unit,114,76);
    const fabric=drape.material.map;
    drape.visible=false;drape.material.transparent=true;
    drape.material.alphaTest=.5;drape.renderOrder=2;
    fabric.generateMipmaps=false;fabric.minFilter=T.NearestFilter;
    const front=new T.Vector3(0,0,1).transformDirection(stagePose), gaze=new T.Vector3();
    fork.facing=camera=>camera.getWorldDirection(gaze).dot(front)<-.84;
    fork.pull=[[40,45],[58,45],[58,83],[40,83]].map(([x,y])=>
      new T.Vector3(x*unit,y*unit-.06,.319).applyMatrix4(stagePose));
    // Keep the whole spread of each bed outside the footings on both wings.
    hedge(stagePose,2.68,-.035,.42,1.22,-.12,168);
    hedge(stagePose,-2.82,-.024,.30,1.52,.12,168);
    hedge(stagePose,3.30,-.055,-.18,1.07,-.4,196);
    const tree=local(shore,-2.28,.105,-1.01,.0238,-.025);
    tree.scale(new T.Vector3(.982,1.06,1));
    hedge(tree,7,0,-11,88,-.1,180);
    hedge(tree,-24,0,25,64,.04,192);hedge(tree,42,0,26,60,-.28,180);
    wisteriaTree(tree,'island tree');
    // The pads along this edge follow the shifted shoreline on narrow screens.
    for(const [u,v,w,kind,cells] of [[2.55,-.82,.69,'half',128],[2.03,-.99,.36,'bud'],
      [2.96,-.52,.38,'leaf'],[3.82,.69,.47,'half'],[3.41,.22,.34,'leaf'],[4.59,1.23,.44,'bud'],
      [-1.58,-.9,.6,'half'],[-1.12,-1.08,.46,'bud'],[1.56,-.58,.37,'leaf']]){
      lily(bank(u,0,v),0,0,w,kind,cells);
    }
    const mount=bank(0,.251,0),size=.633+.047*phone;
    mount.scale(new T.Vector3(size,size,size));
    // These two low beds fill the foreground at the end of the turn; the
    // smaller shelf tiles lose entire petals between adjacent eye positions.
    for(const side of [-1,1])hedge(mount,side*1.25,0,.38,.94,-side*.58,152);
    solid('oak easel',mount,(loft,face)=>{
      // The paper and miniature strip are still live on the front, while
      // the clamp, tray and paint wells project out over the splayed legs.
      relief(face,'easel',1.95,2.52,0,-.025,(x,y)=>{
        if(y<8 && x<16)return .245;
        if(y<12 && x>=15 && x<24)return .234;
        if(y>=36 && y<40)return .335;
        if(y>=33 && y<36 && x>=6 && x<=30)return .28;
        if(x>=31 && y>=30 && y<36)return .314;
        return y>=40?.119:.163;
      });
      loft([[0,.088,0,-.78,.079],[1.9,.07,0,-.04,.075]],4,(j,i)=>i?bark:oak,.023);
      loft([[.32,.055,0,-.32,.29],[.409,.055,0,-.32,.29]],4,bark,.02);
      loft([[.16,.62,0,.055,.11],[.51,.62,0,.055,.11]],4,plum,.019);
      loft([[.69,.127,.75,.221],[.944,.146,.75,.221],[.999,.16,.75,.221]],10,
        (j,i)=>j===2?mint:i<4?pine:sea,.018);
      for(let i=-1;i<=1;i++){
        const x=.75+i*.193,y=1.45-.075*abs(i);
        loft([[.958,.018,.75+i*.052,.25],[y-.08,.019,x,.27],[y,.027,x,.27],[y+.06,.01,x,.27]],6,
          j=>j<2?plum:j===2?gold:[0xd04648,lilac,0x467cdc][i+1]);
      }
    });
    const strip=inset(mount,0,.337,.191,1.158,.285,320,80);
    const picker=new T.Raycaster();
    let stripStart=0,stripCount=0;
    fork.pickCel=(camera,x,y)=>{
      picker.setFromCamera({x,y},camera);
      // The desk still opens on the wood, but only exposed papers select a frame.
      const hit=picker.intersectObjects(scene.children,true).find(NVPerch.solid);
      if(hit?.object!==strip)return -1;
      const index=Math.floor(hit.uv.x*4-(4-stripCount)/2);
      return index>=0 && index<stripCount ? stripStart+index : -1;
    };
    fork.easel=[[-.89,0],[.89,0],[-.89,2.51],[.89,2.51]].map(([x,y])=>new T.Vector3(x,y,.24).applyMatrix4(mount));
    const paper=add(new T.Mesh(flat,new T.MeshBasicMaterial({transparent:true})));
    paper.applyMatrix4(mount);paper.translateY(1.38*paper.scale.y);paper.translateZ(.24*paper.scale.z);
    paper.scale.multiplyScalar(1.03);paper.visible=false;
    function step(x,depth,w,mark){
      const base=frame(pondPoint(x,.233,depth),bearing,w);
      footing(mark || 'slate',base,1.04,1.1);
      if(mark)fork[mark]=[[-.5,-.51],[.5,-.51],[-.5,.51],[.5,.51]].map(([u,v])=>
        new T.Vector3(u,0,v).applyMatrix4(base));
    }
    // Keep the constellation in front of the book's enlarged touch margin
    // on short, wide screens. The painted stars move with their stone.
    const wide=clamp((aspect-1.25)/.45);
    const stars=rightX-rightWidth*(.95-phone*.262)-.46*wide;
    const brushWidth=min(.652,spanX*leftDepth*.135), starWidth=min(.67,spanX*rightDepth*.125);
    const fromWorld=pondFrame.clone().invert();
    const pathHead=new T.Vector3(-.17,0,1.26).applyMatrix4(shore).applyMatrix4(fromWorld);
    const junction=landings[7].clone().applyMatrix4(fromWorld);
    const length=Math.hypot(pathHead.x-junction.x,pathHead.z-junction.z);
    const count=max(1,Math.round((length-.36*(1-phone))/(brushWidth*1.1)));
    for(let i=0;i<count;i++){
      const f=i*brushWidth*1.1/length,at=pathHead.clone().lerp(junction,f);
      step(at.x,-at.z-.22*sin(PI*f),brushWidth,i===0?'brush':null);
    }
    step(stars,rightDepth-.315-.22*wide,starWidth,'stars');
    if(stars>1.55)step((stars+.43)*.5,rightDepth-.22,.493);

    // Falling petals and fireflies use solid ink, not additive halos.
    const sparks=Array.from({length:NightQuality.low?26:52},(_,i)=>[
      span(-7,7),span(.28,4.05),span(.42,11.9),span(0,tau)
    ]);
    const motes=add(new T.InstancedMesh(new T.OctahedronGeometry(.58),new T.MeshBasicMaterial(),sparks.length));
    motes.frustumCulled=false;
    motes.raycast=()=>{}; // A passing spark cannot intercept a tap.
    sparks.forEach((_,i)=>motes.setColorAt(i,new T.Color(i%3?cream:pink)));
    function drift(t){
      sparks.forEach(([x,y,z,k],i)=>{
        const falling=i%3===0;
        const f=(k+t*.13)%1;
        const size=falling ? .077*sin(PI*f) : .043+.022*cos(k*8+t*1.76);
        const lift=falling ? 4.35*(1-f) : y+.14*sin(t*1.29+k*2);
        motes.setMatrixAt(i,matrix.makeScale(size,falling?size*.65:size,falling?size*.4:size)
          .setPosition(x+.28*cos(k+t*.64),lift,z+.24*sin(k*3+t*.39)));
      });
      motes.instanceMatrix.needsUpdate=true;
    }
    const matrix=new T.Matrix4(),rgb=new T.Color();
    let displayed, hasReel, costume, walker, shadow, drawn, block, carved;
    function expose(strip, sheet){
      const map=strip.material.map,pen=map.image.getContext('2d');
      pen.imageSmoothingEnabled=false;
      pen.fillStyle='#22183f';pen.fillRect(0,0,320,80);
      // The physical ledge fits four papers, not necessarily the full film.
      // Remember exactly which ones are visible for the next ray pick.
      stripCount=min(4,sheet.drawings.length);
      stripStart=max(0,min(sheet.selected-1,sheet.drawings.length-stripCount));
      for(let i=0;i<stripCount;i++){
        const x=(4-stripCount)*40+i*80,index=stripStart+i;
        pen.fillStyle=index===sheet.selected?'#ffe586':'#733746';pen.fillRect(x+2,2,76,76);
        pen.fillStyle='#fffbd6';pen.fillRect(x+8,8,64,64);
        pen.drawImage(sheet.drawings[index],x+8,8,64,64);
      }
      map.needsUpdate=true;
    }
    function project(frame,t){
      const version=frame ? frame.version : Math.floor(t*8)%4;
      if(displayed===version && !!frame===hasReel)return;
      displayed=version;hasReel=!!frame;
      const size=screenMap.image.width;
      projector.clearRect(0,0,size,size);
      if(frame){
        // Keep the original colors and alpha, including an intentionally
        // empty cel. The same surface is drawn in the pond reflection.
        projector.drawImage(frame.canvas,0,0,size,size);
      }else{
        // The stand-in uses the same five inks as the easel sample.
        const inks={r:'#d04648',k:'#140c1c',w:'#fffafa',y:'#dad45e',g:'#8595a1'};
        const foot=['......y...y...','......y.......','.....y....y...','.........y....'][version];
        const rows=[...stamp,foot,foot,foot.replaceAll('y..','yyy')];
        rows.forEach((row,y)=>{
          for(let x=0;x<row.length;x++)if(row[x]!=='.'){
            projector.fillStyle=inks[row[x]];
            projector.fillRect((x+1)*8,(y+1)*8,8,8);
          }
        });
      }
      screenMap.needsUpdate=true;
    }
    // A little relief print walks the actual tread centres, not a sprite that
    // turns with the visitor. Extrude runs of adjacent pixels from the active
    // compositor, preserving empty space, custom holds and non-square drawings.
    function carve(image){
      const {width:w,height:h}=image;
      if(!walker || walker.instanceMatrix.count<w*h){
        if(walker){scene.remove(walker);walker.dispose();walker.material.dispose();}
        // Light the face from within like the stage. Blue edges reveal the
        // thickness without turning the visitor's whites into brown at night.
        if(!block){
          block=cube.clone();
          const normals=block.attributes.normal, facets=[];
          for(let i=0;i<normals.count;i++){
            const shade=normals.getZ(i)>.5 ? 1 : normals.getY(i)>.5 ? .76 : .38;
            facets.push(shade,shade,Math.sqrt(shade));
          }
          block.setAttribute('color',new T.Float32BufferAttribute(facets,3));
        }
        walker=add(new T.InstancedMesh(block,new T.MeshBasicMaterial({vertexColors:true}),w*h));
        walker.frustumCulled=false;
      }
      const pixels=image.getContext('2d').getImageData(0,0,w,h).data;
      const runs=new Uint32Array(pixels.buffer), pitch=1/max(w,h);
      let count=0;
      for(let y=0;y<h;y++)for(let x=0;x<w;){
        const at=y*w+x,start=x++;
        while(x<w && runs[y*w+x]===runs[at])x++;
        if(!pixels[at*4+3])continue;
        const depth=.076+.075*sin(PI*(y+.5)/h);
        matrix.makeScale((x-start)*pitch,pitch,depth).setPosition((x+start-w)*pitch/2,(h-y-.5)*pitch,0);
        walker.setMatrixAt(count,matrix);
        walker.setColorAt(count++,rgb.setRGB(pixels[at*4]/255,pixels[at*4+1]/255,pixels[at*4+2]/255,T.SRGBColorSpace));
      }
      walker.count=count; walker.boundingSphere=null;
      if(count)walker.instanceMatrix.needsUpdate=walker.instanceColor.needsUpdate=true;
    }
    function hop(door){
      const age=door?.departure ? (performance.now()-door.departure)/4300 : 1;
      const moving=age>=0 && age<1;
      if(moving && carved!==door.version){carve(door.frame);carved=door.version;}
      if(!walker)return;
      if(!shadow){
        shadow=add(new T.Mesh(new T.CircleGeometry(1,12),new T.MeshBasicMaterial({color:0x19152d,transparent:true,depthWrite:false})));
        shadow.rotation.x=-PI/2;
      }
      walker.visible=shadow.visible=moving && !!walker.count;
      if(!walker.visible)return;
      const step=age*13,i=20-Math.floor(step),k=step%1,lift=sin(k*PI);
      const a=landings[i],b=landings[i-1], foot=k<.5?a:b;
      const size=(.94-.27*phone)*min(1,age*10,(1-age)*9);
      walker.position.lerpVectors(a,b,k);walker.position.y+=.154*lift;
      walker.rotation.set(0,.44*(b.x-a.x),.075*sin(step*PI));
      walker.scale.setScalar(size);
      shadow.position.copy(foot);shadow.scale.set(.31*size,.145*size,1);
      shadow.material.opacity=.64*(1-lift);
    }
    function update(t,{pondDoor,pondSheet,motion}){
      project(pondDoor,t);
      drape.visible=!!pondDoor?.drape;
      if(drape.visible && (fabric.image!==pondDoor.drape || costume!==pondDoor.costume)){
        fabric.image=pondDoor.drape;fabric.needsUpdate=true;costume=pondDoor.costume;
      }
      strip.visible=!!pondSheet;
      if(pondSheet && drawn!==pondSheet.version){
        drawn=pondSheet.version;
        expose(strip,pondSheet);
        if(!paper.material.map){
          const map=new T.CanvasTexture(pondSheet.canvas);
          map.colorSpace=T.SRGBColorSpace;map.magFilter=map.minFilter=T.NearestFilter;
          map.generateMipmaps=false;paper.material.map=map;paper.material.needsUpdate=true;
        }
        paper.material.map.needsUpdate=true;paper.visible=true;
      }
      clock.value=t;
      hop(pondDoor);
      drift(t);
      // Low reuses a stationary mirror during playback. Edits to either print
      // and the frame restored on pause must still refresh it at a fixed pose.
      mirrorKey=pondDoor ? `${drawn}:${costume}:${motion ? pondDoor.published : pondDoor.version}` : displayed;
    }
    // Stand back from the original easel pivot as the horizontal field
    // narrows. Keep both the right eave and the outside leg in frame.
    const angle=55+phone*20;
    const halfWidth=aspect*Math.tan(angle*PI/360);
    const retreat=max(min(4.04,.60+2.05*spanX),3.2/halfWidth-2.36,1.6/halfWidth+.2);
    const islandView={
      aim:new T.Vector3(.835,0,-1.25).applyMatrix4(shore),
      eye:new T.Vector3(.835,1.53+.82*phone,retreat).applyMatrix4(shore),
      pitch:-Math.atan(.435/5)-.099*phone,fov:angle
    };
    return {...view,update,draw,keepsakes,fork,islandView,
      dispose(){tileInk?.dispose();samples?.dispose();plantPlate?.dispose();view.dispose();},
      pick(ray){
        if(walker?.visible && ray.intersectObject(walker,false).length)return true;
        const hit=ray.intersectObjects(scene.children,true).find(NVPerch.solid);
        if(hit?.object===theater){
          // From the path, turn toward the stage. Up close the fabric itself
          // is a forgiving tap target; the timber frame is not a pause switch.
          if(drape.visible && ray.camera && fork.facing(ray.camera)){
            const {x,y}=theater.worldToLocal(hit.point);
            if(abs(x)<=56*unit && y>=23*unit-.06 && y<=97*unit-.06)return 'curtain';
          }
          return 'island';
        }
        return !!hit && cottage.includes(hit.object);
      }
    };
  }
};
