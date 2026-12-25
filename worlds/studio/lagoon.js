// The lantern pond · A multiplane pixel set. One unit = 40 workshop pixels.
// Paint once, move the lens through the cels, and print the live drawing last.
window.NightStudio = window.NightStudio || {};
window.NightStudio.lagoon = function (T, scene, ctx) {
  'use strict';
  const {aspect}=ctx;
  const {sin, cos, PI, abs, round, floor, min, max, sqrt} = Math;
  const phone = T.MathUtils.clamp((1.23-aspect)/.77,0,1);
  const stops = [
    {name:'Wisteria pond',eye:[-.6,2.38,16.7],aim:[-1.34+1.22*phone,1.78,0],fov:48+13*phone},
    {name:'Water lilies',eye:[1.04,1.76,11.7],aim:[-.35+.35*phone,1.7,0],fov:51+17*phone},
    {name:'Firefly bend',eye:[-1.43,1.98,7.85],aim:[.43-.43*phone,2.13,0],fov:59+15*phone},
    {name:'The workshop',eye:[0,2.31,4.33],aim:[0,2.02,0],fov:54+16*phone}
  ];
  let seed = 3435;
  function rand() { seed = (Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; }
  const range = (a,b) => a+rand()*(b-a);
  const pick = array => array[floor(rand()*array.length)];
  const night = 0x11102b, bark = 0x301b37, plum = 0x613043, clay = 0x974347;
  const peach = 0xe3784b, honey = 0xffb459, butter = 0xffec99, light = 0xfffbd0;
  const teal = [0x091431,0x102347,0x12445a,0x196672,0x319489,0x6ac89e];
  const lilac = [0x211842,0x393074,0x5c43a1,0x9061cd,0xc085f1,0xf1b3fb,0xffdeed];
  const rose = [0x531f50,0xa13769,0xe85082,0xff8f99,0xffd1bb];
  const time = {value:0};
  const paper = new T.Group();
  scene.add(paper);
  const ink = new T.PlaneGeometry(1,1);
  const cards = new Map();
  function texture(source) {
    const map = new T.CanvasTexture(source);
    map.generateMipmaps = false;
    map.magFilter = map.minFilter = T.NearestFilter;
    return map;
  }
  // No antialiased paths. Line ends, scallops and stray glints share the same grid.
  function cel(w,h,paint) {
    const c = document.createElement('canvas'); c.width=w; c.height=h;
    const g = c.getContext('2d');
    function rect(x,y,a,b,k) {
      g.fillStyle='#'+k.toString(16).padStart(6,'0');
      g.fillRect(round(x),round(y),round(a),round(b));
    }
    function oval(x,y,a,b,k) {
      b=round(b);
      for(let i=-b;i<=b;i++) {
        const r=round(a*sqrt(1-(i/(b+.35))**2));
        rect(x-r,y+i,2*r+1,1,k);
      }
    }
    function line(x,y,u,v,k,s=1) {
      const n=max(1,round(max(abs(u-x),abs(v-y))));
      for(let i=0;i<=n;i++)rect(x+(u-x)*i/n,y+(v-y)*i/n,s,s,k);
    }
    function star(x,y,r,k) {rect(x-r,y,2*r+1,1,k);rect(x,y-r,1,2*r+1,k);}
    paint({rect,oval,line,star,g});
    return c;
  }
  // Cards face south (+Z). Portions of the sides of the pond face inward.
  function card(c,x,bottom,z,w,h=w*c.height/c.width,turn=0) {
    if(!cards.has(c))cards.set(c,new T.MeshBasicMaterial({map:texture(c),side:T.DoubleSide,alphaTest:.5,toneMapped:false}));
    const mesh=new T.Mesh(ink,cards.get(c));
    mesh.position.set(x,bottom+h/2,z);mesh.rotation.y=turn;mesh.scale.set(w,h,1);
    paper.add(mesh);return mesh;
  }
  // Dusk is painted in angular coordinates, not a screen background. The
  // direction stays put when walking; the three nearer ridgelines do not.
  const noise=`
    float hash(vec2 p){
      vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
      a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }`;
  const vault=new T.Mesh(new T.SphereGeometry(300,32,20),new T.ShaderMaterial({
    side:T.DoubleSide,depthWrite:false,uniforms:{time},
    vertexShader:`varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*viewMatrix*(modelMatrix*vec4(position,0.)+vec4(cameraPosition,1.));
      }`,
    fragmentShader:`varying vec3 ray;uniform float time;
      ${noise}
      float stars(vec2 p, float size){
        vec2 cell=floor(p);
        float t=hash(cell+9.3);
        vec2 q=abs(fract(p)-.12-vec2(t,hash(cell+28.4))*.76)/size;
        float i=.63+.37*sin(time*2.+t*56.);
        float radius=length(q);
        float spike=step(.91,t)*step(min(q.x,q.y),.026)*step(max(q.x,q.y),.072+.074*i);
        return step(.53,hash(cell))*(i*step(radius,.037)+spike+.22*max(0.,1.-6.*radius));
      }
      void main(){
        vec3 d=normalize(ray);vec2 p=vec2(atan(d.x,-d.z),asin(d.y));
        vec2 uv=floor(p*340.)/340.;
        float y=uv.y;
        vec3 c=mix(vec3(1.,.56,.52),vec3(.58,.39,.72),smoothstep(.035,.173,y));
        c=mix(c,vec3(.11,.19,.49),smoothstep(.13,.315,y));
        c=mix(c,vec3(.025,.033,.175),smoothstep(.25,.56,y));
        float grain=noise(uv*19.)*.55+noise(uv*42.)*.32+noise(uv*115.)*.13;
        float trail=max(0.,1.-5.4*abs(y-.37-uv.x*.37+(grain-.5)*.23));
        c+=vec3(.095,.2,.3)*floor(trail*trail*grain*12.)/12.;
        // Two banks at different heights. Move in whole sky pixels so
        // the cloud edges and their reflection keep the workshop's grid.
        vec2 q=(uv-vec2(floor(time*2.)/340.,0.))*vec2(10.,113.);
        float bank=noise(q)*.63+noise(q*2.1)*.24+noise(q*.4)*.13;
        c+=vec3(.22,.095,.084)*step(.60,bank)*(1.-smoothstep(.13,.255,y));
        c+=vec3(.12,.085,.06)*step(.69,bank)*(1.-smoothstep(.13,.255,y));
        c=floor(c*52.)/52.;
        c+=(stars(p*18.,1.)*vec3(1.,.92,.65)+stars(p*39.,1.25)*vec3(.55,.83,1.)*(.56+trail*.55))*smoothstep(.11,.26,y);
        vec2 m=(uv-vec2(-.078,.278))*vec2(.96,1.);
        float r=length(m),mouth=length(m-vec2(.016,.011));
        c+=vec3(.54,.53,.36)*floor(exp(-max(r-.025,0.)*21.)*16.)/16.;
        if(r<.043)c=mouth<.038 ? vec3(.32,.39,.67) : (r<.039 ? vec3(1.,1.,.88) : vec3(1.,.87,.58));
        vec2 w=uv-vec2(floor(time*5.)/340.,0.);
        float roll=noise(w*vec2(9.,56.))*.67+noise(w*vec2(27.,124.))*.33;
        float fade=smoothstep(.115,.177,y)*(1.-smoothstep(.26,.36,y));
        vec3 violet=mix(vec3(.51,.36,.72),vec3(.15,.21,.54),smoothstep(.15,.32,y));
        c=mix(c,violet+vec3(.32,.20,.19)*step(.72,roll),fade*step(.59,roll)*.55);
        // The occasional falling star breaks into a trail of square sparks.
        float beat=mod(time+1.1,13.);
        vec2 head=vec2(.205-.157*beat,.389-.096*beat);
        vec2 delta=uv-floor(head*340.)/340.;
        float trailY=abs(delta.y-.61*delta.x);
        if(beat<2.5&&delta.x>=0.&&delta.x<.096&&trailY<.0027){
          c+=vec3(.87,.81,.59)*(1.-delta.x/.096)*smoothstep(0.,.42,beat)*(1.-smoothstep(1.7,2.5,beat));
        }
        gl_FragColor=vec4(c,1.);
      }`
  }));
  vault.renderOrder=-10;paper.add(vault);
  // Peaks have a dawn-facing edge; the foothills dissolve into blue mist.
  function ridge(r,layer,ramp) {
    const w=1920,h=126;
    const art=cel(w,h,({rect:R,line:L})=>{
      for(let x=0;x<w;x++){
        const a=(x-w/2)*.005+layer*.34;
        const n=.5+.21*sin(a*11)+.09*sin(a*27)+.07*sin(a*44)+.038*sin(a*94)+range(-.015,.015);
        const y=round([47,58,76][layer]-n*[64,48,30][layer]);
        R(x,y,1,h-y,ramp[0]);
        for(let j=1;j<4;j++){
          const v=round((h-9-y)*j/4+y+range(-1,1));
          R(x,v,1,h-v,ramp[j]);
        }
        if(layer!==2&&sin(a*24)<-.25&&rand()>.3)L(x-1,y+1,x-1-rand()*7,y+1+rand()*11,ramp[1]);
        if(layer===2&&rand()>.38){
          const tip=round(y-range(3,13));
          R(x,tip,1,y-tip+2,ramp[0]);R(x-1,tip+4,3,y-tip-1,ramp[0]);
        }
      }
    });
    // Cut the long landscape into facets with continuous texture coordinates.
    const geo=new T.PlaneGeometry(1,1,96,1), pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const a=pos.getX(i)*5.28;
      pos.setXYZ(i,sin(a)*r,(pos.getY(i)+.5)*r*.223,-cos(a)*r);
    }
    paper.add(new T.Mesh(geo,new T.MeshBasicMaterial({map:texture(art),side:T.DoubleSide,alphaTest:.5})));
  }
  ridge(135,0,[0x814b82,0x935688,0xa96491,0xc4789e]);
  ridge(94,1,[0x463979,0x544688,0x6b5797,0x996ba1]);
  ridge(54,2,[0x22275b,0x293065,0x373d78,0x585890]);

  // Filter the reflection only. The dry artwork and editable pixels stay crisp.
  const target=filter=>new T.WebGLRenderTarget(1,1,{magFilter:filter,minFilter:filter});
  const mirror=target(T.LinearFilter), print=target(T.NearestFilter), grid={value:new T.Vector2()};
  const water=new T.Mesh(ink,new T.ShaderMaterial({
    uniforms:{time,grid,reflection:{value:mirror.texture}},
    vertexShader:`varying vec3 point;
      void main(){point=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);}`,
    fragmentShader:`uniform sampler2D reflection;uniform vec2 grid;uniform float time;varying vec3 point;
      ${noise}
      void main(){
        // Paint the stepped wave crests on the pond. Only the mirror lookup
        // belongs in screen space; a screen-space wave stays stuck to the lens.
        vec2 p=point.xz;
        float dist=length(point-cameraPosition);
        float slide=sin(time*.69+p.y*1.54)*.64;
        float wave=noise(p*vec2(.72,5.)+vec2(slide,time*.61));
        // Fade out rows that would be thinner than a pixel near the horizon.
        float detail=smoothstep(.065,.43,cameraPosition.y*grid.y/(22.*dist*dist));
        vec2 cell=floor(p*vec2(6.,22.));
        float band=noise(cell*vec2(.45,.78)+vec2(slide,time*.86));
        band=mix(wave,band,detail);
        vec2 roll=vec2((wave-.5)*.012+(band-.5)*.019,(band-.5)*.007);
        vec3 image=texture2D(reflection,gl_FragCoord.xy/grid+roll).rgb;
        vec3 lavender=vec3(.25,.23,.48),deep=vec3(.026,.047,.178);
        vec3 lake=mix(deep,lavender,smoothstep(3.,32.,dist));
        lake+=vec3(.018,.056,.096)*floor(5.*wave)*.24;
        vec3 c=lake+image*vec3(.39,.36,.42);
        float hot=smoothstep(.5,1.,image.r);
        c+=vec3(.43,.21,.025)*hot*(.19+.81*band);
        float moon=abs(atan(p.x-cameraPosition.x,cameraPosition.z-p.y)+.078);
        float streak=(1.-smoothstep(.007,.086,moon))*smoothstep(.53,.71,band)*smoothstep(4.,19.,dist);
        c+=vec3(.37,.48,.56)*streak;
        float line=smoothstep(.71,.83,band)*smoothstep(.32,.55,wave)*detail;
        c+=line*mix(vec3(.17,.32,.39),vec3(.38,.28,.06),hot);
        gl_FragColor=vec4(c,1.);
      }`
  }));
  water.rotation.x=-PI/2;water.scale.set(365,365,1);scene.add(water);

  // The crossing is a run of individual chipped flagstones. Their top
  // outlines are shared with the wet edges so they hold up at grazing angles.
  const trail=new T.CatmullRomCurve3([
    [0,1.73],[.07,3.48],[-1.4,6.7],[-1.43,7.85],[1.04,11.7],[.99,13.1],[-.6,16.7]
  ].map(([x,z])=>new T.Vector3(x,0,z)));
  const positions=[], colours=[];
  function ledge(x,z,w,d,y,a,ramp,step=false) {
    const rim=step?[[-1,-1],[1,-1],[1,1],[-1,1]]:
      [[-.7,-.94],[.55,-1],[.85,-.8],[1,-.24],[.92,.54],[.69,.9],[.17,1],[-.65,.92],[-.93,.48],[-1,-.42]];
    const c=cos(a), s=sin(a);
    function triangle(u,v,t,k){
      for(const [dx,h,dz] of [u,v,t]){
        positions.push(x+dx*c+dz*s,h,z+dz*c-dx*s);
        colours.push((k>>16)/255,((k>>8)&255)/255,(k&255)/255);
      }
    }
    const border=rim.map(([u,v])=>[u*w*.5+(step?0:range(-.046,.046)),y,v*d*.5+(step?0:range(-.043,.043))]);
    const ring=(pt,r,h)=>[pt[0]*r,h,pt[2]*r];
    for(let i=0;i<border.length;i++){
      const u=border[i],v=border[(i+1)%border.length];
      function strip(r0,h0,r1,h1,k){
        const p=ring(u,r0,h0),q=ring(v,r0,h0),s=ring(u,r1,h1),t=ring(v,r1,h1);
        triangle(p,q,t,k);triangle(p,t,s,k);
      }
      strip(.98,0,.98,y-.043,ramp[0]);
      strip(.98,y-.09,1,y-.024,i%4?ramp[1]:ramp[0]);
      strip(1,y-.024,1,y,ramp[2]);
      const r=step ? .98 : .925;
      strip(1,y,r,y,i%3?ramp[4]:ramp[3]);
      triangle(ring(u,r,y),ring(v,r,y),[0,y,0],ramp[3]);
    }
    for(let i=0;i<(step?26:14);i++){
      const u=w*range(-.35,.35),v=d*range(-.34,.34),h=y+.002;
      const b=step ? .12 : range(.032,.11),k=pick([ramp[2],ramp[4],lilac[3]]);
      triangle([u-b,h,v],[u+b,h,v],[u+.02,h,v+.053],k);
    }
  }
  const slate=[0x0b1031,0x1e2250,0x414c86,0x7e93c4,0xb8d8e8];
  const moss=[0x101336,0x1a2346,0x234259,0x205764,0x38878a];
  const wood=[0x241530,0x582c41,0x914549,0xcf7057,0xffb564];
  for(let i=0;i<18;i++){
    const p=trail.getPointAt(i/17),v=trail.getTangentAt(i/17);
    const rock=i<2?[...slate.slice(0,3),0x9d849c,0xecc49e]:slate;
    ledge(p.x,p.z,range(1.35,1.69),range(.7,.81),range(.145,.195),Math.atan2(v.x,v.z)+range(-.12,.12),rock);
  }
  ledge(0,-.54,7.9,3,.28,0,moss);
  for(let i=0;i<3;i++)ledge(0,.24+i*.4,2.35+i*.14,.5,.48-i*.118,0,wood,true);

  // The eaves are a separate cel in front of the plaster and paper windows.
  function workshop() {
    const wall=cel(272,224,p=>{
      const {rect:R,line:L,oval:O,star:S}=p;
      R(14,91,244,133,night);R(20,97,232,115,plum);
      for(let x=22;x<=244;x+=8){R(x,102,7,105,pick([0x833a45,0x8c4145,clay]));R(x,105,1,102,0xb45846);}
      for(const x of [16,88,179,251]){
        R(x,94,7,125,bark);R(x+1,102,4,108,clay);R(x+1,103,1,104,peach);
        R(x-1,208,9,6,plum);R(x,208,7,1,honey);
      }
      for(const x of [28,187]){
        R(x,111,57,77,bark);R(x+2,113,53,69,peach);R(x+3,114,51,68,plum);
        R(x+5,115,47,64,honey);R(x+5,125,47,49,butter);R(x+8,134,41,36,light);
        for(const u of [5,21,37]){
          R(x+u,115,2,66,clay);R(x+u+1,115,1,61,peach);
          R(x+u+7,116,1,12,peach);R(x+u+7,154,1,25,peach);
        }
        for(const y of [126,153,173]){R(x+4,y,49,2,clay);R(x+5,y+2,47,1,honey);}
        // Parted curtains, hem and velvet tiebacks.
        for(let i=0;i<60;i++){
          const d=round(1+13*(1-min(i,37)/37)**2+max(0,i-37)*.18);
          for(const s of [-1,1]){
            const u=s===1?x+52-d:x+5;
            R(u,115+i,d,1,teal[2]); R(s===1?u:u+d-1,115+i,1,1,teal[4]);
            if(d>4)R(u+floor(d*.4),115+i,2,1,teal[3]);
          }
        }
        R(x-1,177,59,5,bark);R(x,177,57,2,honey);R(x,179,57,2,peach);
        R(x+2,182,53,15,plum);R(x+3,183,50,10,clay);R(x+2,185,53,1,peach);
      }
      // A few brushes, a pot of ink and a leaning stack of sketchbooks.
      for(let j=0;j<4;j++){
        R(39-j%2*2,173-j*4,20-j,4,plum); R(41-j%2*2,174-j*4,18-j,2,j%2?peach:honey);
      }
      for(let j=-3;j<=3;j++){
        const x=219+j*3,y=round(146+rand()*10);
        L(219,170,x,y,plum);L(x,y,x+j*.7,y-4,j%2?clay:teal[2],2);
      }
      for(const x of [68,219]){R(x-6,164,13,13,teal[2]);R(x-7,163,15,3,teal[1]);R(x-4,166,3,9,teal[4]);R(x-6,163,6,1,teal[5]);}
      R(12,211,248,8,night); R(14,211,244,3,clay); R(21,211,230,1,peach);
      // The middle door doubles as an animation stand. Sprocket holes above
      // and below the exposure; brass corner screws catch the lamplight.
      R(90,99,92,116,night);R(92,101,88,113,peach);R(94,102,84,111,plum);
      for(let i=0;i<8;i++){R(96+i*10,185,9,26,clay);R(96+i*10,186,1,25,peach);}
      R(96,101,80,88,bark);R(98,103,76,82,honey);R(99,104,74,80,plum);
      R(100,109,72,70,night);R(102,110,68,68,0x372556);
      R(103,111,66,66,0x4d3980);R(104,112,64,64,0x625098);
      for(const y of [105,180])for(let j=0;j<10;j++)R(102+j*7,y,4,3,j%3?honey:butter);
      for(const x of [98,173])for(const y of [103,184])S(x,y,2,light);
      R(98,190,76,2,peach);R(98,208,76,2,bark);
      for(let j=0;j<4;j++){
        const x=118+j*12;
        for(let i=-4;i<=4;i++)R(x-4+abs(i),199+i,9-abs(i)*2,1,bark);
        S(x,199,2,peach);
      }
      R(164,190,8,14,bark);O(168,195,4,4,honey);O(168,194,3,2,butter);R(166,193,2,1,light);
    });
    const front=card(wall,0,.3,0,6.8);
    const roof=cel(288,224,p=>{
      const {rect:R,line:L,oval:O}=p;
      // An asymmetric sweep of blue ceramic tiles and the centre gable.
      R(213,37,19,51,night);R(215,40,14,39,plum);R(217,40,4,40,clay);
      R(210,33,25,7,bark);R(211,33,23,2,lilac[3]);
      for(let i=0;i<4;i++)R(215,43+i*7,14,2,bark);
      for(let x=1;x<287;x++){
        const d=abs(x-144),e=round(94+7*cos(d*.018)-max(0,d-128)**2*.033),top=round(33+d*.2+max(0,d-106)*.52);
        R(x,top,1,e-top+9,night);R(x,top+2,1,e-top-3,0x254064);
        for(let i=0;i<6;i++){
          const y=round(e-(e-top)*i/6),u=(x+i*5)%11;
          R(x,y-6,1,6,u===0?0x182449:u<4?0x365b80:0x283d69);
          R(x,y,1,2,night);R(x,y-1,1,1,u>4?0x40345e:0x52799b);
        }
        R(x,e+4,1,2,clay);R(x,e+6,1,1,peach);
        if(d<106){
          const a=round(7+d*.98-d*d*.0024);
          R(x,a,1,101-a,night);R(x,a+7,1,96-a,clay);R(x,a+8,1,2,peach);
          if(d<87)R(x,a+17,1,80-a,plum);
          R(x,a+3,1,3,0x40578b);R(x,a+2,1,1,0x7197b7);
          if(d%13===1)R(x,a,1,6,0x182044);
        }
      }
      for(const d of [-1,1]){
        L(143+d*68,96,143+d*5,44,bark,5);L(143+d*65,94,143+d*5,45,clay,2);
        R(142+d*35,58,5,44,bark);R(143+d*35,61,2,36,clay);
      }
      R(141,21,6,80,bark);R(136,5,17,6,night);R(139,4,11,3,teal[4]);R(141,9,7,7,night);
      R(42,97,205,9,bark);R(43,98,203,2,clay);R(48,103,192,1,peach);
      // Round attic window: the four holes in a film reel.
      for(const [r,k] of [[28,bark],[26,clay],[24,peach],[23,bark],[21,honey],[19,butter],[16,plum]])O(144,67,r,r,k);
      for(const d of [-1,1])for(const e of [-1,1]){O(144+d*7,67+e*7,5,5,honey);O(144+d*7,67+e*7,4,4,light);}
      O(144,67,3,3,honey);
      for(let i=0;i<=22;i++) {const x=23+i*11;R(x,103,3,5,clay);R(x,105,3,3,honey);R(x,106,2,2,light);}
    });
    const eaves=card(roof,0,.3,.25,7.2);
    const surfaces=[front,eaves];
    const masks=surfaces.map(m=>{
      const c=m.material.map.image;
      return c.getContext('2d').getImageData(0,0,c.width,c.height);
    });
    return ray=>ray.intersectObjects(surfaces,false).some(({object,uv})=>{
      const m=masks[surfaces.indexOf(object)];
      return !!m.data[4*(floor((1-uv.y)*m.height)*m.width+floor(uv.x*m.width))+3];
    });
  }
  const hit = workshop();
  const daffodil=[0x902e52,clay,peach,honey,butter];
  const blues=[lilac[1],lilac[2],0x5788db,0x9dcfff,0xf4ffe2];
  function bloom(p,x,y,size,colour){
    for(let i=0;i<5;i++){
      const a=i*1.257+.4;
      const u=x+size*cos(a),v=y+size*sin(a);
      p.oval(u,v,size,size,colour[0]);p.oval(u,v-1,size*.86,size*.82,colour[2]);
      p.rect(u-1,v-size,2,1,colour[3]);
    }
    p.oval(x,y,size*.79,size*.79,colour[1]);p.oval(x,y-1,size*.64,size*.64,honey);p.rect(x-1,y-2,2,1,light);
  }
  const beds=Array.from({length:7},(_,j)=>cel(96,53,p=>{
    for(let i=0;i<19;i++){
      const x=range(10,86),y=range(12,33);
      p.line(x,44,x+range(-9,9),y,teal[2],2);
    }
    for(let i=0;i<4;i++)leaves(p,16+i*21,34+range(-6,5),range(9,17),range(6,12),1);
    for(let i=0;i<42;i++){
      const x=range(8,86),y=range(35,51),d=range(-9,9),h=range(6,17),k=pick([0,1,2]);
      p.line(x,y,x+d*.6,y-h*.58,teal[k],3);p.line(x+d*.6,y-h*.58,x+d,y-h,teal[k],2);
      p.line(x+d*.6,y-h*.58,x+d,y-h,teal[k+2]);
    }
    const colour=[rose,daffodil,blues][j%3];
    for(let i=0;i<7;i++){
      const x=11+i*12+range(-3,3),y=range(12,37);
      p.line(x-3,y+11,x,y,teal[4]);
      bloom(p,x,y,range(1.4,3),i%3?colour:pick([rose,blues,daffodil]));
    }
  }));
  const reeds=cel(68,40,p=>{
    for(let i=0;i<38;i++){
      const x=range(11,58),h=range(8,32),d=range(-9,9),k=pick([1,2,3]);
      p.line(x,40,x+d*.4,40-h*.6,teal[k],2);p.line(x+d*.4,40-h*.6,x+d,40-h,teal[k+1]);
      if(i%7===1){p.line(x+d,40-h,x+d+1,34-h,clay,2);p.rect(x+d+1,33-h,1,3,honey);}
    }
  });
  function bank(x,z,turn,h){
    for(let i=-1;i<=1;i++){
      const u=i*h*.18,v=h*range(.05,.13);
      card(pick(beds),x+u*cos(turn)+v*sin(turn),.24,z-u*sin(turn)+v*cos(turn),h*range(.21,.32),undefined,turn);
    }
    card(reeds,x+h*.17*sin(turn),.02,z+h*.17*cos(turn),h*.26,undefined,turn);
  }
  for(const d of [-1,1]){
    card(beds[d+1],d*2.05,.96,.15,1.35,.51);
    card(pick(beds),d*2.91,.22,.43,1.8);
    card(beds[3],d*1.95,.21,.69,1.38);
    card(reeds,d*3.29,.02,.57,1.12);
  }
  // Notched pads lie flat, with the flowers on separate cels above them.
  const pad=cel(40,40,({rect:R,oval:O,g})=>{
    O(20,20,19,19,teal[2]);O(20,19,18,17,teal[4]);O(20,21,18,16,teal[3]);
    O(19,20,9,8,teal[2]);R(7,9,7,1,teal[5]);R(14,7,5,1,teal[5]);
    for(let i=0;i<21;i++)g.clearRect(20+i,20,1,1+floor(i*.52));
  });
  const lily=cel(37,20,({rect:R,oval:O,line:L})=>{
    O(18,16,13,3,rose[0]);
    for(const i of [-2,-1,0,1,2]){
      const x=18+i*7,y=1+i*i*1.5;
      for(let k=0;k<14;k++){
        const f=k/13,r=3*sin(PI*f),u=x*(1-f)+18*f,v=y*(1-f)+16*f;
        O(u,v,r,1,rose[k<7?3:2]);L(u-r,v,u-r+1,v,rose[k<5?4:3]);
      }
    }
    O(18,11,6,3,honey);O(18,10,4,2,butter);R(17,8,2,2,light);
    for(let i=-2;i<=2;i++){
      L(17+i*3,16,17+i*8,11-abs(i),rose[1],3);
      L(17+i*2,15,17+i*8,10-abs(i),rose[2],2);
      L(17+i*2,14,17+i*8,9-abs(i),rose[3]);
    }
  });
  for(const [x,z,w] of [[-1.29,2.82,.87],[1.69,3.65,.85],[2.58,4.33,.46],[-2.97,5.24,1.04],[-3.52,6.95,.85],
      [.32,6.69,.96],[.93,7.51,.51],[3.1,7.97,1.22],[-2.89,9.92,1.14],[-1.22,11.01,.85],[2.71,11.29,1.13],
      [-1.05,12.33,1.13],[1.98,13.57,.78],[-1.66,14.84,.87],[4.92,2.19,1.05],[-5.83,1,.96]]){
    for(let i=0;i<4;i++){
      const a=i*2.09+z,r=i?w*.68:0;
      const disc=card(pad,x+r*cos(a),0,z+r*sin(a),i?range(.36,.68)*w:w);
      disc.rotation.order='YXZ';disc.rotation.x=-PI/2;disc.rotation.y=a;disc.position.y=.012+i*.003;
    }
    card(lily,x,.033,z,.75*w);
  }
  const wind=[];
  function leaves({oval:O,line:L},x,y,w,h,k=1){
    // Interlocking dark clumps, then a rim of leaves reaching for the moon.
    O(x,y,w,h,teal[k]);
    for(let i=0;i<w*.82;i++){
      const a=i*2.4,u=x+w*.82*cos(a),v=y+h*.68*sin(a),r=range(.16,.36);
      O(u,v,max(2,w*r),max(2,h*r),teal[v<y?k+1:k]);
      for(let j=0;j<4;j++){
        const dx=u+range(-1,1)*r*w,dy=v+range(-1,1)*r*h;
        L(dx,dy,dx+range(-4,4),dy-2,teal[v<y?k+2:k+1],2);
      }
    }
  }
  // Wisteria racemes: deep blue behind, lavender and blush on the tips.
  // Deliberately leave gaps between sprays for the sky to show through.
  function cascade({oval:O,line:L,rect:R},x,y,n,tone=0) {
    let u=x;
    const curve=range(-.085,.085);
    L(x,y,x+curve*n,y+n-1,lilac[1+tone]);
    for(let i=0;i<n;i+=2){
      u=x+curve*i+.8*sin(i*.19);
      const f=i/n,r=max(1,round((1-f)*4+.6)),k=min(4,1+tone+floor(f*2.3));
      O(u,y+i,r,2,lilac[k]);
      for(const d of [-1,1]){
        const q=u+d*(r-1+rand()*2);
        if(rand()<.15)continue;
        L(q,y+i,q+d,y+i+1,lilac[k+(d===1?1:0)],r>2?2:1);
        if(rand()<.48)R(q,y+i,2,1,lilac[k+2]);
      }
    }
    R(u,y+n+2,2,2,lilac[4+tone]);
  }
  const sprays=Array.from({length:6},(_,j)=>cel(104,104,p=>{
    for(let i=0;i<7;i++)cascade(p,12+i*13,33+range(-5,2),range(14,41));
    leaves(p,50,33,42,14,0);leaves(p,34,24,27,15,1);leaves(p,70,23,25,15,1);
    for(let i=0;i<6;i++){
      const x=14+i*15+range(-3,3),y=27+range(-3,10);
      cascade(p,x,y,(i===j?59:range(12,47)),i%3===1?0:1);
      leaves(p,x-2,y-3,8,5,i%2);
    }
  }));
  function spray(x,y,z,w,turn=0){
    const mesh=card(pick(sprays),x,y-w*.67,z,w,w,turn);
    wind.push({mesh,x,phase:range(0,6)});
  }
  // Each tree has a twisting silhouette, forked arms and a separate canopy.
  const trunks=Array.from({length:3},()=>cel(160,162,p=>{
    function bough(path) {
      for(let i=1;i<path.length;i++){
        const [x,y,r]=path[i-1],[u,v,s]=path[i];
        const len=round(Math.hypot(x-u,y-v));
        for(let j=0;j<=len;j++){
          const f=j/len,w=(1-f)*r+f*s,X=x*(1-f)+u*f+sin(f*PI)*1.6,Y=y*(1-f)+v*f;
          p.oval(X,Y,w,w,night);p.oval(X+w*.36,Y,w*.62,w*.75,0x2a1c41);
          p.oval(X+w*.74,Y,w*.18,w*.68,0x533052);
        }
      }
    }
    bough([[76,160,16],[84,124,11],[77,86,10],[87,60,8],[115,39,6],[145,31,1]]);
    bough([[83,94,8],[64,77,6],[32,64,4],[13,42,1]]);
    bough([[80,80,7],[109,61,5],[133,57,2],[143,49,1]]);
    bough([[74,80,6],[61,47,4],[67,31,2],[55,17,1]]);
    bough([[84,118,9],[79,141,8],[57,159,4]]);
    bough([[82,132,7],[92,153,6],[110,160,3]]);
    for(let i=0;i<10;i++)leaves(p,range(23,139),range(17,41),range(17,30),range(12,20),i%2);
  }));
  function tree(x,z,h,turn=0){
    ledge(x,z,h*.64,h*.36,.32,turn,moss);
    bank(x,z,turn,h);
    const trunk=card(pick(trunks),x,.3,z,h,h,turn);
    if(x>0)trunk.scale.x*=-1;
    for(const [offset,y,w] of [[-.32,.7,.51],[.32,.69,.48],[0,.9,.73]]){
      const a=offset*h;
      spray(x+a*cos(turn),y*h+.3,z-a*sin(turn)+.2,h*w,turn);
    }
  }
  for(const d of [-1,1]){
    tree(d*6.08,-2+d,6.8+d*.41,d*-.19);
    tree(d*5.38,4.18-d*.45,6.48-d*.26,d*-.23);
    tree(d*5.83-.36,9.32,6.72,d*-.36);
    tree(d*3.97-.62,13.34,6.19,d*-.59);
    tree(d*10.79,2.3,8.8,d*-.75);
    tree(d*11.24,12.36,7.5,d*-1.05);
    spray(d*3.06,3.98,.43,1.5);
    spray(d*2.67,4.24,.41,.86);
  }
  // A glimpse of the village on the far shore, through layers of bamboo.
  const shore=cel(458,76,p=>{
    p.rect(0,70,458,6,0x101733);
    for(let i=0;i<118;i++){
      const x=range(2,457),h=range(12,50)+13*cos(x*.027),k=pick([0x131942,0x16204c,0x20285b]);
      p.rect(x,73,1,-h,k);
      for(let j=0;j<16;j++){
        const d=range(-6,6),y=74-h+rand()*h*.62;
        p.line(x,y,x+d,y-3,k,2);
      }
    }
    for(const x of [43,131,157,304,376,400,423]){
      const h=round(range(7,17));
      p.rect(x,72-h,17,h,0x222144);
      for(let i=0;i<7;i++)p.rect(x-4+i,72-h-i,25-2*i,1,0x151435);
      for(let i=0;i<4;i++)p.rect(x+2+i*4,74-h,2,3,pick([clay,peach,honey,plum]));
    }
    for(let i=0;i<180;i++)p.oval(rand()*458,73,range(2,9),range(1,5),pick([teal[1],0x181c43]));
  });
  for(let i=-3;i<=3;i++){
    const a=i*.845;
    card(shore,32*sin(a),0,-32*cos(a),29,undefined,-a);
  }

  // Paper lanterns have two cels: the finely striped shade and a pool of
  // stepped, additive amber light. The whole garden stays in display RGB.
  const amber=cel(80,80,p=>{
    for(let i=18;i>0;i--){
      p.g.globalAlpha=.003+.017*(1-i/18);
      p.oval(40,40,i*2,i*2,0xff5318);
    }
  });
  function pool(x,y,z,w,h=w){
    const light=card(amber,x,y-h/2,z,w,h);
    Object.assign(light.material,{transparent:true,depthWrite:false,alphaTest:0,blending:T.AdditiveBlending,forceSinglePass:true});
  }
  for(const d of [-1,1]){
    pool(1.98*d,2.22,.3,3.5,3.7);
    pool(1.98*d,1.56,.42,3.2,1.88);
  }
  pool(0,4.23,.41,3.54);
  const lamp=cel(24,80,({rect:R,oval:O})=>{
    R(11,0,2,45,night);R(12,20,1,23,clay);R(9,39,6,6,bark);
    O(11,55,11,14,night);O(11,55,10,13,clay);
    O(11,55,9,12,peach);O(11,55,7,11,honey);
    O(11,55,6,9,butter);O(11,55,4,8,light);
    for(let i=-2;i<=2;i++){
      const y=55+i*4;
      R(2+abs(i),y,4,1,peach);R(16-abs(i),y,4,1,peach);R(8,y,7,1,butter);
    }
    for(const y of [42,66]){R(5,y,13,3,bark);R(7,y+1,9,1,peach);}
    R(10,69,3,5,honey);R(9,73,5,6,clay);R(10,73,2,6,peach);
  });
  for(const [x,y,z,w,turn] of [[-3.74,2.81,5.01,.6,.23],[4.42,2.54,4.29,.55,-.2],
    [-4.48,2.96,10.35,.57,.36],[3.46,3.11,9.67,.58,-.36],[-7.56,2.86,2.45,.65,.64],
    [8.01,2.76,12.48,.78,-.75],[-8.41,2.95,12.39,.84,.89]]){
    card(lamp,x,y-w,z,w,undefined,turn);
    pool(x,y,z+.09,w*5.7);pool(x,y,z+.11,w*2.5);
  }
  // In portrait the high branches, rather than the trunks, frame the view.
  // Lean the near sprays over the path, clear of the route and inspection.
  if(phone>.6){
    spray(1.36,5.25,10.45,2.13,-.25);
    spray(-2.38,5.12,9.05,1.9,.22);
    card(lamp,.78,3.5,10.25,.31);
    pool(.78,3.81,10.31,1.54);
  }

  // A cast of fireflies and tumbling petals in one draw. Their reflected
  // counterparts use the same clock, but the pond breaks their trails up.
  const lights=Array.from({length:145},(_,i)=>{
    const x=range(1.84,8)*pick([-1,1]),y=range(.26,3.66),z=range(.47,15.2);
    return [x,y,z,range(0,6.28),i%3===0];
  });
  const silk=new T.ShaderMaterial({
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`varying vec2 coord;varying float level;
      void main(){coord=uv-.5;level=instanceColor.x;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 coord;varying float level;
      void main(){
        float r=length(coord);
        if(level<.5){
          if(length(coord*vec2(.68,1.))>.31)discard;
          gl_FragColor=vec4(.73,.32,.69,.75);
        }else{
          vec3 gold=vec3(1.,.63,.15);
          float f=pow(max(0.,1.-2.*r),4.);
          float star=step(r,.073)+step(min(abs(coord.x),abs(coord.y)),.024)*step(r,.17)*step(.938,level);
          gl_FragColor=vec4(gold*(.58*f+star)+vec3(.13,.24,.16)*star,2.*level-1.);
        }
      }`
  });
  const motes=new T.InstancedMesh(ink,silk,lights.length);
  motes.frustumCulled=false;paper.add(motes);
  const obj=new T.Object3D(), tint=new T.Color();
  function fireflies(t){
    lights.forEach(([x,y,z,k,petal],i)=>{
      let level=0;
      if(petal){
        const cycle=(i*.746+t*(.082+.053*(i%4)/4))%1;
        obj.position.set(x+.62*sin(k+t*1.2),4.36*(1-cycle),z+.29*cos(t*.8+k));
        obj.rotation.z=k+t*1.89;
        obj.scale.set(.17,.044+.08*abs(sin(k+t*2)),1);
      }else{
        const a=k+t*.72;
        level=.5+.5*cos(k*4+t*2.22);
        obj.position.set(x+.47*cos(a),y+.22*sin(k+a*1.72),z+.43*sin(a));
        obj.rotation.z=0;obj.scale.setScalar(.38+.21*level);level=.54+.46*level;
      }
      obj.updateMatrix();motes.setMatrixAt(i,obj.matrix);motes.setColorAt(i,tint.setRGB(level,0,0));
    });
    motes.instanceColor.needsUpdate=motes.instanceMatrix.needsUpdate=true;
  }
  const clockwork = cel(16,16,()=>{});
  const sign = card(clockwork,0,1.5,.025,1.6);
  const face = clockwork.getContext('2d');
  // Four inlaid brass diamonds under the film gate count the actual frames.
  const cue=card(cel(11,11,p=>{
    p.oval(5,5,4,4,peach);p.star(5,5,5,honey);p.oval(5,5,2,2,butter);p.star(5,5,2,light);
  }),0,.775,.019,.275);

  // Keep independent depths, but submit the crossing as one mesh, and
  // plants, bell shades and luminous pools as one batch per painted cel.
  const shoreMesh=new T.BufferGeometry();
  shoreMesh.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  shoreMesh.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  paper.add(new T.Mesh(shoreMesh,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
  const waving=new Set(wind.map(item=>item.mesh));
  for(const material of cards.values()){
    const batch=paper.children.filter(mesh=>mesh.material===material && !waving.has(mesh) && mesh.scale.x>0);
    if(batch.length<2)continue;
    const group=new T.InstancedMesh(ink,material,batch.length);
    batch.forEach((mesh,i)=>{mesh.updateMatrix();group.setMatrixAt(i,mesh.matrix);paper.remove(mesh);});
    paper.add(group);
  }
  let lastFrame, lastVersion, lastTick;
  function update(t,s) {
    const d=s.drawing;
    const index=s.motion===false ? d.frame : floor(t*d.fps)%d.frames.length;
    const frame=d.frames[index];
    cue.position.x=(index-1.5)*.3+.0125;
    if(s.motion!==false)time.value=floor(t*16)/16;
    if(time.value!==lastTick){
      lastTick=time.value;fireflies(lastTick);
      for(const {mesh,x,phase} of wind){
        const a=sin(lastTick*.95+phase)*.018;
        mesh.rotation.z=a;mesh.position.x=x+a*mesh.scale.x*.24;
      }
      cards.get(amber).opacity=.92+.08*sin(lastTick*3.2);
    }
    if(frame===lastFrame && lastVersion===d.version)return;
    lastFrame=frame;lastVersion=d.version;
    face.clearRect(0,0,16,16);
    for(let i=0;i<256;i++)if(frame[i]){
      face.fillStyle=d.palette[frame[i]-1];face.fillRect(i%16,floor(i/16),1,1);
    }
    sign.material.map.needsUpdate=true;
  }
  // Print the scene with nearest sampling. Render the 16² indexed drawing
  // at the display resolution so a distant single edited pixel cannot vanish.
  const output=new T.Scene();
  function sheet(map,full){
    const m=new T.ShaderMaterial({uniforms:{image:{value:map}},depthTest:false,depthWrite:false,
      vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=${full?'vec4(position.xy*2.,0.,1.)':'projectionMatrix*modelViewMatrix*vec4(position,1.)'};}`,
      fragmentShader:`varying vec2 coord;uniform sampler2D image;void main(){vec4 texel=texture2D(image,coord);if(texel.a<.5)discard;gl_FragColor=texel;}`});
    const mesh=new T.Mesh(ink,m);
    mesh.frustumCulled=false;mesh.renderOrder=full?0:1;
    output.add(mesh);return mesh;
  }
  const world=sheet(print.texture,true),stamp=sheet(sign.material.map,false);
  stamp.position.copy(sign.position);stamp.scale.copy(sign.scale);
  const pose=new T.Matrix4(),lens=new T.Matrix4();
  let printedTick,printedInk,canvas,priorSampling,direct;
  function stampPose(camera){
    pose.copy(camera.matrixWorld);lens.copy(camera.projectionMatrix);
    printedTick=lastTick;printedInk=sign.material.map.version;
  }
  function draw(renderer,set,camera){
    const before=renderer.getRenderTarget(), surface=renderer.domElement;
    // Low quality can give the shared canvas a backing store smaller than
    // the viewport. Keep that last enlargement sharp, only for this scene.
    if(!canvas && surface.style){
      canvas=surface;priorSampling=canvas.style.imageRendering;
      canvas.style.imageRendering='pixelated';
      if(NightStudio.cels && renderer.capabilities.isWebGL2){
        try{direct=NightStudio.cels(T,renderer,{paper,ink,sign,cue,wind,water,vault,motes,shoreMesh,time});}
        catch(error){console.warn('Using the Three.js garden:',error.message);}
      }
      const batched=!direct && NightStudio.batchCels && renderer.capabilities.isWebGL2;
      if(batched)NightStudio.batchCels(T,paper,ink,sign);
      canvas.dataset.garden=direct?'direct':batched?'batched':'three';
    }
    // Let the cels define the pixel size. Enlarging a coarse final frame
    // snapped the entire camera to that grid, independently of the live sign.
    const {width:w,height:h}=surface;
    // Hold the exposure between animation ticks, never while the lens moves.
    camera.updateMatrixWorld();
    const reuse=w===grid.value.x && h===grid.value.y && pose.equals(camera.matrixWorld) && lens.equals(camera.projectionMatrix)
        && printedTick===lastTick && printedInk===sign.material.map.version;
    if(direct){
      direct.draw(camera,w,h,!reuse);grid.value.set(w,h);stampPose(camera);return;
    }
    if(reuse){renderer.render(output,camera);return;}
    print.setSize(w,h);mirror.setSize(Math.ceil(w/2),Math.ceil(h/2));grid.value.set(w,h);
    try{
      paper.scale.y=-1;water.visible=false;sign.visible=true;
      renderer.setRenderTarget(mirror);renderer.render(set,camera);
      paper.scale.y=1;water.visible=true;sign.visible=false;
      renderer.setRenderTarget(print);renderer.render(set,camera);
      renderer.setRenderTarget(before);renderer.render(output,camera);
      stampPose(camera);
    } finally {
      paper.scale.y=1;water.visible=true;sign.visible=true;
      if(renderer.getRenderTarget()!==before)renderer.setRenderTarget(before);
    }
  }
  return {stops,pick:hit,update,draw,
    inspect(){return {eye:[0,2.3,3.6],aim:[-1.24*(1-phone),2.3-.8*phone,0],fov:54+25*phone};},
    dispose(){
      direct?.dispose();
      if(canvas){canvas.style.imageRendering=priorSampling;delete canvas.dataset.garden;}
      mirror.dispose();print.dispose();world.material.dispose();stamp.material.dispose();
    }
  };
};
