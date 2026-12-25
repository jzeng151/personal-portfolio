// Two histories, one camera. Keep paint on the surfaces: the final pass
// uses only the scene and its contours, never a screen-space paper texture.
window.NightStudio.wellspring = function makePress(T, gpu, market, ruin, water, bake) {
  'use strict';
  const cache=new URL(location.href).searchParams.get('cache')!=='off';
  const useDepth=gpu.capabilities.isWebGL2 && !NightQuality.low;
  const depthCache=cache && useDepth;
  const screen=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const tri=new T.BufferGeometry();
  tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const vertexShader='varying vec2 st; void main(){ st=.5*position.xy+.5;gl_Position=vec4(position.xy,0.,1.); }';
  function pass(settings) {
    const mesh=new T.Mesh(tri,new T.ShaderMaterial({vertexShader,depthTest:false,depthWrite:false,...settings}));
    mesh.frustumCulled=false;
    const scene=new T.Scene();scene.add(mesh);
    return {scene,material:mesh.material};
  }
  // Store a static impression (with depth) separately from the moving ink. A
  // one-to-one depth copy keeps drifting ash behind the surviving masonry.
  const restore=depthCache && pass({
    uniforms:{ground:{value:null},range:{value:null}},depthTest:true,depthWrite:true,depthFunc:T.AlwaysDepth,
    fragmentShader:`uniform sampler2D ground,range;void main(){
      ivec2 p=ivec2(gl_FragCoord.xy);
      gl_FragColor=texelFetch(ground,p,0);gl_FragDepth=texelFetch(range,p,0).x;
    }`
  });

  let seed=6219;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const scale=new T.Vector2(),invLens=new T.Matrix4();
  function ink(ash) {
    return pass({defines:{ASH:ash?1:0,RELIEF:useDepth?1:0},
      uniforms:{plate:{value:null},px:{value:scale},range:{value:null},invLens:{value:invLens}},
      fragmentShader:`
      varying vec2 st;
      uniform vec2 px;
      uniform sampler2D plate;
      #if RELIEF==1
        uniform sampler2D range;
        uniform mat4 invLens;
        float depth(vec2 p){return 1./((texture2D(range,p).x*2.-1.)*invLens[2].w+invLens[3].w);}
        // A short contact shadow where nearby surfaces meet. Ignore drops
        // across distant silhouettes and leave the open sky completely clean.
        float contact(float z){
          float occ=0.;
          vec2 dir=vec2(.8,.6);
          float radius=min(4.2,.051/(px.y*z*invLens[1].y));
          for(int i=0;i<8;i++){
            vec2 d=px*dir*radius*(.24+.1*float(i));
            float delta=z-depth(st+d);
            occ+=smoothstep(.009,.076,delta)*(1.-smoothstep(.104,.37,delta));
            dir=mat2(-.737,.675,-.675,-.737)*dir;
          }
          return max(0.,occ-1.85)*.059*(1.-smoothstep(9.,18.,z));
        }
      #endif
      float luminance(vec3 rgb){return dot(rgb,vec3(.28,.60,.12));}
      vec3 sampleInk(vec2 p){return sqrt(max(texture2D(plate,p).rgb,vec3(0.)));}
      void main(){
        vec3 paint=sampleInk(st);
        vec3 n=sampleInk(st+vec2(0.,px.y)),s=sampleInk(st-vec2(0.,px.y));
        vec3 e=sampleInk(st+vec2(px.x,0.)),w=sampleInk(st-vec2(px.x,0.));
        vec3 wash=(n+s+e+w)*.25;
        float y=luminance(paint);
        float border=max(length(n-s),length(e-w));
        float relief=luminance(n+w-s-e);
        vec3 c;
        #if ASH==1
          // Blue skylight falls into the shadows. Keep local colour in the
          // sun: bare wood, limestone, patina, then scarlet on the keepsakes.
          vec3 pigment=mix(paint,wash,.26);
          float sun=smoothstep(.19,.59,y);
          vec3 undertone=mix(vec3(.009,.051,.105),vec3(.101,.074,.04),sun);
          c=undertone+vec3(.91,.98,1.01)*pigment+.10*(pigment-y);
          c+=vec3(.058,.064,.069)*smoothstep(.05,.34,y)*(1.-smoothstep(.39,.77,y));
          c=mix(c,vec3(.036,.055,.096),.29*smoothstep(.13,.64,border));
          c+=vec3(.135,.117,.096)*max(0.,relief);
          float red=smoothstep(.08,.32,paint.r-max(paint.g*1.75,paint.b*1.07))*smoothstep(.19,.46,paint.r);
          c=mix(c,vec3(.16,.012,.045)+vec3(.84,.143,.117)*paint.r,red*.93);
        #else
          // Gouache: broad value bands, cool pools in the shadows and gilt edges.
          vec3 pig=mix(paint,wash,.35);
          float value=luminance(pig);
          pig+=.012+.004*sin(value*69.);
          vec3 velvet=vec3(.061,.048,.151);
          vec3 mid=mix(velvet,pig*vec3(1.08,1.05,1.04)+vec3(.015,.018,.03),smoothstep(.0,.36,value));
          c=mix(mid,vec3(1.,.946,.745),.31*smoothstep(.53,1.,y));
          c+=vec3(.011,.021,.061)*(1.-smoothstep(.16,.49,y));

          c+=vec3(-.013,.014,.04)*(1.-smoothstep(.16,.44,y));
          c=mix(c,vec3(.139,.054,.124),.28*smoothstep(.16,.69,border));
          c+=vec3(.153,.108,.047)*smoothstep(.16,.66,relief);
          c+=vec3(.075,.038,.005)*smoothstep(.42,.77,paint.r)*max(0.,.5-paint.b);
        #endif
        #if RELIEF==1
          float z=depth(st);
          c*=1.-contact(z)*vec3(1.,.86,.7);
        #endif
        gl_FragColor=vec4(clamp(c,0.,1.),1.);
      }`});
  }
  function makeTarget(depth=false) {
    const layer=new T.WebGLRenderTarget(1,1,{colorSpace:T.SRGBColorSpace,
      minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false});
    if(depth)layer.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
    return layer;
  }
  // Swags sewn from the mountain towns' colours. On the other side of the
  // seam only the ends remain. All cutwork lives in world space, in one batch.
  function pennants(ash) {
    const vertices=[],pigments=[];
    function piece(a,b,c,color,k=1){
      const ink=new T.Color(color).multiplyScalar(k);
      vertices.push(...a,...b,...c);
      for(let i=0;i<3;i++)pigments.push(ink.r,ink.g,ink.b);
    }
    const pearl=0xffe7a4,wire=ash?0x181524:0x553144;
    for(const side of [-1,1]){
      const span=ash?7:30;
      function cord(j){
        const u=j/30;
        return [side*5.77*(1-u),5.53-1.33*u*(2-u)-(ash?u*u*22:0),1.14+.25*u+.13*Math.sin(2.4*u)];
      }
      for(let i=0;i<span;i++){
        const a=cord(i),b=cord(i+1),off=p=>[p[0],p[1]-.014,p[2]];
        piece(a,b,off(a),wire);piece(off(a),b,off(b),wire);
        if(i%2 || (side>0&&i===span-1))continue;
        const [x,y,z]=a,dy=.12+.045*Math.cos(2*i);
        const at=(u,v,d=0)=>[x+u,y-v,z+d];
        const hue=ash?0x272636:[0x078798,0xb01d42,0xfa933a,0x253e6c][(i>>1)%4];
        piece(a,at(.005,dy),at(-.005,dy),wire);
        if(i%6===0){
          const radius=i===0?.164:.117;
          for(let j=0;j<12;j++){
            const tip=j=>at(Math.sin(j*Math.PI/6)*radius*(j%2?.42:1),dy+radius*(1+Math.cos(j*Math.PI/6)*(j%2?.42:1)));
            piece(at(0,dy+radius,.045),tip(j),tip(j+1),ash?wire:pearl,j%2?.58:1.38);
          }
          if(!ash)piece(at(-.011,dy+2*radius),at(.011,dy+2*radius),at(.02,dy+2*radius+.08),pearl);
        }else{
          const low=at(.044,dy+.122,.044);
          piece(at(-.094,.028),at(.018,.027,.027),low,hue,1.29);
          piece(at(.018,.027,.027),at(.099,.022),low,hue,.66);
          if(!ash)piece(at(-.017,.091,.032),at(.047,.084,.033),at(.026,.145,.051),pearl);
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(pigments,3));
    const stitching=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
    stitching.userData.flowing=true;
    stitching.onBeforeCompile=program=>{
      program.uniforms.seconds=ash?winter:seconds;
      program.vertexShader='uniform float seconds;\n'+program.vertexShader.replace('#include <begin_vertex>',`
        vec3 transformed=position;
        float slack=max(0.,1.-abs(position.x)/5.77);
        float wave=sin(position.x*1.3-seconds*2.4)+.47*sin(position.x*3.-seconds*3.2);
        transformed.y+=.043*slack*wave;
        transformed.z+=.21*slack*sin(position.x*.84-seconds*1.93)+.18*wave*(4.2+1.33*pow(1.-slack,2.)-position.y);`);
    };
    return new T.Mesh(geo,stitching);
  }
  // The torn ends of a standard move more than the stitched edge. Animate
  // the shared cloth mesh once, then instance it at all four posts.
  function breeze({banner,heraldry},ash){
    const pos=banner.attributes.position,rest=pos.array.slice();
    heraldry.userData.flowing=true;
    return t=>{
      if(t===null)pos.array.set(rest);
      else for(let i=0;i<pos.count;i++){
        const x=rest[i*3],y=rest[i*3+1],v=1-banner.attributes.uv.getY(i);
        const gust=v*v*(ash?.3:.155)*(.69+.31*Math.sin(t*1.4));
        const wave=2.3*x+5*v-4.1*t;
        pos.setXYZ(i,x+gust*Math.cos(wave*.63),y+gust*.23*(1+Math.cos(wave)),
          rest[i*3+2]+gust*(1.42*Math.sin(wave)+.49*Math.sin(2*wave+x*4)));
      }
      pos.needsUpdate=true;banner.computeVertexNormals();
    };
  }
  // Swifts turn back over the market roofs. The ruined pass is deserted.
  function swifts(){
    const geo=new T.BufferGeometry(),wing=[];
    for(const s of [-1,1])wing.push(-.1,0,0,.17,.02,0,.02,.03,s*.12,
      .02,.03,s*.12,.17,.02,0,-.13,.03,s*.33,
      -.22,0,.072*s,.13,0,0,-.074,0,-s*.047);
    geo.setAttribute('position',new T.Float32BufferAttribute(wing,3));
    const mat=new T.ShaderMaterial({uniforms:{seconds},side:T.DoubleSide,
      vertexShader:`uniform float seconds;
        void main(){
          float i=instanceMatrix[3].x,t=seconds*.33-i*.049;
          float a=t+.43*sin(t),k=sin(i*14.8);
          vec3 p=vec3(-6.6+5.1*sin(a)+.4*k,7.1+1.57*cos(2.*a)+.55*k,-13.-7.*cos(a)-i*.46);
          vec3 forward=normalize(vec3(5.1*cos(a),-3.14*sin(2.*a),7.*sin(a)));
          vec3 across=normalize(cross(forward,vec3(0.,1.,0.)));
          vec3 q=position;
          float angle=.24+(.53+.44*sin(t*4.+i))*sin(seconds*12.+i*3.61);
          q.y+=abs(q.z)*sin(angle)+q.z*.48*sin(a);q.z*=cos(angle);
          p+=q.x*forward+q.z*across+q.y*cross(across,forward);
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,fragmentShader:`void main(){gl_FragColor=vec4(.053,.032,.071,1.);
          #include <colorspace_fragment>
        }`});
    mat.userData.flowing=true;
    const birds=new T.InstancedMesh(geo,mat,7),m=new T.Matrix4();
    for(let i=0;i<birds.count;i++)birds.setMatrixAt(i,m.makeTranslation(i,0,0));
    birds.name='Market swifts';birds.frustumCulled=false;return birds;
  }
  // Brush silhouettes in the valley. The two prints grow the same branches;
  // the colour edition gets a second impression of leaves, the other gets thorns.
  function orchard(ash) {
    const page=document.createElement('canvas');page.width=page.height=512;
    const c=page.getContext('2d'),tips=[];
    let state=1427;
    const r=()=>((state=Math.imul(48271,state)>>>0)/4294967296);
    function twig(x,y,a,len,n){
      const endX=x+len*Math.sin(a),endY=y-len*Math.cos(a);
      c.strokeStyle=ash?'#211c2b':'#5e2941';c.lineWidth=.9+n*n*.62;c.lineCap='round';
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+.31*(endX-x)+(r()-.5)*len*.35,(y+endY)/2,endX,endY);c.stroke();
      if(n===0){tips.push([endX,endY]);return;}
      for(const sign of [-1,1]) twig(endX,endY,a*.78+sign*(.14+r()*.86),len*(.61+.24*r()),n-1);
    }
    for(let i=-1;i<=1;i++)twig(251,506,i*.45,116,6);
    if(!ash){
      tips.sort((a,b)=>b[1]-a[1]);
      for(const [x,y] of tips){
        for(let j=0;j<33;j++){
          const a=6.283*r(),size=3+10*r(),u=x+Math.cos(a)*r()*29,v=y+Math.sin(a)*r()*24;
          c.fillStyle=['#872347','#c53b4e','#ef654c','#ee893c','#ffb13e','#ffe597'][Math.min(5,Math.max(0,Math.floor((y-v)*.17+1+3*r())))];
          c.beginPath();c.ellipse(u,v,size,size*.53,a,0,6.284);c.fill();
        }
      }
    }
    const tex=new T.CanvasTexture(page);tex.colorSpace=T.SRGBColorSpace;
    const grove=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:tex,alphaTest:.48,side:T.DoubleSide}),6);
    const marker=new T.Object3D();
    for(let i=0;i<6;i++){
      const side=i%2?-1:1,near=i<2;
      marker.position.set(side*(near?3.75:3.18+i*.5),near?2.16:2.33,near?-7.35:-13.05-i*.9);
      marker.rotation.y=side*(.28-.24*i);marker.scale.setScalar(near?4.92:6.93);marker.updateMatrix();grove.setMatrixAt(i,marker.matrix);
    }
    return grove;
  }
  const seconds={value:0},winter={value:0};
  function scattered(ash){
    const geo=new T.PlaneGeometry();
    const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time:ash?winter:seconds},defines:{ASH:ash?1:0},
      vertexShader:`uniform float time;varying vec2 leaf;varying float tone;
        void main(){
          vec3 p=instanceMatrix[3].xyz;leaf=position.xy;tone=instanceMatrix[0].x;
          float phase=tone*78.+time*(.58+tone);
          float height=fract(p.y-time*(.043+.037*tone));
          p.y=height*5.6;p.x+=sin(phase*.91)*.29+.46*height;
          float size=(.042+.066*tone)*smoothstep(0.,.12,height);
          #if ASH==1
            size*=.46;p.x+=2.3*height;
          #endif
          vec4 eye=viewMatrix*vec4(p,1.);
          vec2 q=position.xy*vec2(1.,.52+.37*cos(phase*2.));
          eye.xy+=mat2(cos(phase),-sin(phase),sin(phase),cos(phase))*q*size;
          gl_Position=projectionMatrix*eye;
        }`,
      fragmentShader:`varying vec2 leaf;varying float tone;
        void main(){
          if(abs(leaf.y)>.40-1.6*leaf.x*leaf.x) discard;
          #if ASH==1
            vec3 fall=mix(vec3(.063),vec3(.8),step(.65,tone));
          #else
            vec3 fall=mix(vec3(.89,.056,.12),vec3(1.,.8,.18),tone)+.08*step(0.,leaf.y);
          #endif
          gl_FragColor=vec4(fall,1.);
          #include <colorspace_fragment>
        }`});
    mat.userData.flowing=true;
    const leaves=new T.InstancedMesh(geo,mat,ash?126:84),matrix=new T.Matrix4();
    for(let i=0;i<leaves.count;i++){
      matrix.makeScale(random(),1,1);matrix.setPosition(random()*10-5,random(),3.17-11*random());leaves.setMatrixAt(i,matrix);
    }
    leaves.frustumCulled=false;
    return leaves;
  }
  // Wind over the pass. Use the existing vault and folded mountains, never
  // a filter on the finished picture. The light travels below the high cloud.
  const skies=[];
  // Let the sampler interpolate the noise lattice. The same small repeating
  // field supplies both histories, without hashing every corner of every tap.
  let weatherSeed=6239;
  const values=Uint8Array.from({length:128*128*4},()=>{
    weatherSeed=weatherSeed*16807%2147483647;
    return weatherSeed&255;
  });
  const field=new T.DataTexture(values,128,128);
  field.wrapS=field.wrapT=T.RepeatWrapping;
  field.minFilter=field.magFilter=T.LinearFilter;field.needsUpdate=true;
  function mountainWeather({vault,peaks},ash){
    const wind={seconds:ash?winter:seconds,field:{value:field}};
    const gusts=`
      uniform float seconds;
      uniform sampler2D field;
      float wash(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return texture2D(field,(i+f+.5)/128.).r;
      }
      float bank(vec2 p){
        float v=wash(p)*.6+wash(p*2.37+vec2(0.,seconds*.045))*.27+wash(p*5.51)*.13;
        return smoothstep(.43,.74,v);
      }`;
    // Wrap at the sampler, not with fract() in the shader. A discontinuity
    // in the UV derivatives would blur a vertical stripe on each revolution.
    vault.material.map.wrapS=T.RepeatWrapping;
    const sky=new T.ShaderMaterial({side:T.BackSide,defines:{ASH:ash?1:0},uniforms:{...wind,paint:{value:vault.material.map}},
      vertexShader:`varying vec2 st;
        void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:gusts+`
        varying vec2 st;uniform sampler2D paint;
        void main(){
          float a=(.75-st.x)*6.283185,h=(st.y-.5)*3.141593;
          float drift=(ASH==1?-.0012:.0017)*seconds;
          vec3 c=texture2D(paint,vec2(st.x+drift,st.y)).rgb;
          if(h>.055 && h<.99){
            vec2 p=vec2(a*4.1+(ASH==1?.073:-.117)*seconds,h*20.+sin(a*4.)*.21);
            float envelope=smoothstep(.055,.18,h)*(1.-smoothstep(.65,.99,h));
            float billow=bank(p),edge=bank(p+vec2(0.,.155));
            #if ASH==1
              vec3 body=mix(vec3(.33,.215,.21),vec3(.074,.084,.14),smoothstep(.155,.45,h));
              c=mix(c,body,.53*envelope*billow);
              c+=vec3(.39,.19,.087)*max(0.,edge-billow)*envelope;
            #else
              vec3 body=mix(vec3(1.,.57,.29),vec3(.41,.22,.43),smoothstep(.21,.52,h));
              c=mix(c,body,.53*envelope*billow);
              c+=vec3(.61,.34,.18)*max(0.,edge-billow)*envelope;
            #endif
          }
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`});
    const slopes=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,uniforms:wind,defines:{ASH:ash?1:0},
      vertexShader:`varying vec3 summit,rock;
        void main(){summit=position;rock=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:gusts+`
        varying vec3 summit,rock;
        void main(){
          vec3 p=summit;
          float shade=bank(vec2(.092*p.x+.042*p.z-.095*seconds,p.y*.14+.028*p.z));
          vec2 q=vec2(.145*p.x+seconds*.14,p.y*.85+.031*p.x);
          float mist=bank(q)*exp(-.042*pow(abs(p.y-6.),2.));
          #if ASH==1
            vec3 c=mix(rock*(1.-shade*vec3(.42,.33,.17)),vec3(.33,.29,.32),mist*.47);
          #else
            vec3 c=mix(rock*(1.-shade*vec3(.43,.32,.14)),vec3(1.,.57,.34),mist*.45);
          #endif
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`});
    skies.push([vault,vault.material,sky],[peaks,peaks.material,slopes]);
  }
  const fountain=NightStudio.fountain(T);
  function contactShadow(){
    const shadow=new T.Mesh(new T.PlaneGeometry(.98,1.34),new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`varying vec2 st;
        void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 st;
        void main(){
          vec2 p=st-.5;
          float head=length((p-vec2(0.,.16))*vec2(.82,1.));
          float back=length((p+vec2(0.,.13))*vec2(.83,1.));
          float shade=.74*(1.-smoothstep(.04,.34,min(head,back)));
          gl_FragColor=vec4(.013,.009,.022,shade);
          #include <colorspace_fragment>
        }`
    }));
    const {x,y,z,angle}=fountain.seat;
    shadow.position.set(x,y+.003,z);shadow.rotation.set(-Math.PI/2,angle,0,'YXZ');
    return shadow;
  }
  const ornaments=[];
  function makePlate(town,ash){
    const {scene}=town,cast=NightStudio.square?.(T,ash),wind=breeze(town,ash);
    mountainWeather(town,ash);
    for(const o of [pennants(ash),orchard(ash),scattered(ash),...(ash?[fountain.mesh,contactShadow(),town.moss.scraps(fountain)]:[swifts()]),...(cast?.meshes||[])]){
      scene.add(o);ornaments.push(o);
    }
    const varnish=ink(ash),live=makeTarget(useDepth),ground=depthCache?makeTarget(true):null;
    varnish.material.uniforms.plate.value=live.texture;
    varnish.material.uniforms.range.value=live.depthTexture;
    const moving=[],fixed=[];
    for(const o of scene.children){
      if(o===water || o===town.moss.wake || o.isLight || !o.visible || o===town.stillFlock)continue;
      const m=o.material;
      if (o===town.vault || o===town.peaks || m?.userData.flowing || m?.transparent || o.isPoints || o.isSprite) moving.push(o);
      else fixed.push(o);
    }
    function animate(t){
      if(t!==null)cast?.pose(t);
      wind(ash && t!==null?winter.value:t);
    }
    return {scene,varnish,live,ground,moving,fixed,animate,cast,ready:false,stamp:-1};
  }
  const left=makePlate(market,false),right=makePlate(ruin,true);
  const smoke=ruin.smokeDensity.value,fog=ruin.scene.fog.clone();
  const belowTown=new T.Matrix4().makeTranslation(0,-200,0);
  const view=new T.Matrix4(),projection=new T.Matrix4();
  let camera,width,height,edge,time,settled=0,active;
  function invalidate(){
    left.ready=right.ready=false;
    left.stamp=right.stamp=-1;settled=0;
  }
  function edition(){
    const enabled=!NightStudio.original;
    if(active!==enabled){
      active=enabled;invalidate();
      for(const [mesh,still,weather] of skies)mesh.material=active?weather:still;
      for(const o of ornaments)o.visible=active;
      market.stillFlock.visible=!active;
      water.visible=!active;
      ruin.moss.rest(active,fountain.seat);
      const extras=left.cast?market.villagers:[];
      for(const {mesh,i,matrix} of [...extras,...market.originalProps,...ruin.originalProps]){
        // Establish culling bounds before hiding every instance of a prop.
        if(!mesh.boundingSphere)mesh.computeBoundingSphere();
        mesh.setMatrixAt(i,active?belowTown:matrix);mesh.instanceMatrix.needsUpdate=true;
      }
      if(!active){left.animate(null);right.animate(null);}
      ruin.smokeDensity.value=active?.23:smoke;
      ruin.scene.fog.color.set(active?0x93a7b9:fog.color);
      ruin.scene.fog.density=active?.029:fog.density;
      ruin.bronze.color.set(active?0x85e8ef:0xffffff);
      bake();
    }
  }
  function begin(cam,t,w,h,cut){
    edition();
    const name=active?'wellspring':'original';
    if(document.body.dataset.studioScene!==name)document.body.dataset.studioScene=name;
    if(!active)return false;
    if(width!==w || height!==h || !view.equals(cam.matrixWorld) || !projection.equals(cam.projectionMatrix)){
      view.copy(cam.matrixWorld);projection.copy(cam.projectionMatrix);invLens.copy(cam.projectionMatrixInverse);invalidate();
    }else settled++;
    camera=cam;time=t;seconds.value=t;winter.value=47+t*.68;width=w;height=h;edge=cut;scale.set(1/w,1/h);
    if(edge>0 && time!==left.stamp)left.animate(t);
    if(edge<width && time!==right.stamp)right.animate(t);
    return true;
  }
  function expose(sheet,from,to) {
    const {live,ground,moving,fixed,scene}=sheet;
    if(cache && sheet.stamp===time) return;
    const still=cache && settled>0;
    live.setSize(width,height);
    // In flight only shade what is visible. At a stop fill the entire plate
    // once so a paused scrub does not have to draw the town again.
    const x=Math.max(0,from-5);
    live.scissorTest=!still;
    live.scissor.set(x,0,Math.min(width,to+5)-x,height);
    if(!ground || !still){
      gpu.setRenderTarget(live);gpu.render(scene,camera);
    }else{
      if(!sheet.ready){
        ground.setSize(width,height);
        gpu.setRenderTarget(ground);
        for(const o of moving)o.visible=false;
        try{gpu.render(scene,camera);}finally{for(const o of moving)o.visible=true;}
        sheet.ready=true;
      }
      const u=restore.material.uniforms;
      u.ground.value=ground.texture;u.range.value=ground.depthTexture;
      gpu.setRenderTarget(live);gpu.render(restore.scene,screen);
      const background=scene.background;
      for(const o of fixed)o.visible=false;
      scene.background=null;gpu.autoClear=false;
      try{gpu.render(scene,camera);}finally{
        gpu.autoClear=true;scene.background=background;
        for(const o of fixed)o.visible=true;
      }
    }
    sheet.stamp=still?time:-1;
  }
  function draw(){
    const clear=gpu.autoClear;
    try{
      if(edge>0)expose(left,0,edge);
      if(edge<width)expose(right,edge,width);
      gpu.setRenderTarget(null);
      gpu.autoClear=false;gpu.setScissorTest(true);
      if(edge>0){gpu.setScissor(0,0,edge,height);gpu.render(left.varnish.scene,screen);}
      if(edge<width){gpu.setScissor(edge,0,width-edge,height);gpu.render(right.varnish.scene,screen);}
    }finally{
      gpu.setRenderTarget(null);gpu.setScissorTest(false);gpu.autoClear=clear;
    }
  }
  return {begin,edition,draw};
};
