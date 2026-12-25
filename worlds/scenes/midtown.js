// From west of the park, looking southeast. Model the city in metres, then bring it into
// the office's depth range. The block survey lives in manhattan.js; the skyline
// profiles, facades, park and sky are an illustration, not a survey of finishes.
window.NightVisits.midtown = function midtown(T,scene,daylight){
  // Stand in a block west of the park. Rotate the whole district so the
  // avenue, roof decks and skyline agree on perspective.
  const district=new T.Group();district.name='West Side to Midtown';scene.add(district);
  const scale=.16,eye=new T.Vector3(1020,194,1290);
  district.scale.setScalar(scale);
  district.rotation.y=-Math.atan2(eye.x-45,eye.z);
  district.position.copy(eye).multiplyScalar(-scale).applyQuaternion(district.quaternion);
  district.position.add(new T.Vector3(0,3.5,9));
  const distanceGLSL=`float distanceToOffice(vec2 p){return length(p-vec2(${eye.x.toFixed(1)},${eye.z.toFixed(1)}));}`;
  let seed=51851;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const choose=a=>a[Math.floor(random()*a.length)];
  const noise=`
    float hash(vec2 p){
      vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
      p3+=dot(p3,p3.yzx+33.33);
      return fract((p3.x+p3.y)*p3.z);
    }
    float noise2(vec2 p){
      vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
    }
    float billow(vec2 p){
      return .53*noise2(p)+.26*noise2(p*2.6)+.14*noise2(p*5.4)+.07*noise2(p*12.);
    }
    void finish(vec3 c){
      gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(2.2)),1.);
      #include <colorspace_fragment>
    }`;
  const sky=new T.Mesh(new T.SphereGeometry(900,48,18),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{daylight},
    vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader:`varying vec3 ray;uniform float daylight;
      ${noise}
      void main(){
        vec3 p=normalize(ray);
        vec3 c=mix(vec3(.91,.948,.962),vec3(.218,.585,.879),smoothstep(-.09,.36,p.y));
        vec2 q=vec2(atan(p.x,-p.z)*5.1-daylight*.047,p.y*14.);
        float high=billow(q*vec2(.78,3.3)+vec2(18.+daylight*.03,0.));
        c=mix(c,vec3(.97,.985,1.),.44*smoothstep(.47,.76,high));
        float n=billow(q)+.16*noise2(q*vec2(1.5,.63));
        float puff=smoothstep(.585,.708,n)*smoothstep(.015,.095,p.y);
        float light=smoothstep(.48,.73,billow(q+vec2(.095,-.26)));
        c=mix(c,mix(vec3(1.,.998,.977),vec3(.756,.84,.92),light),puff*.94);
        finish(c);
      }`
  }));
  sky.name='Cloud banks';sky.renderOrder=-10;scene.add(sky);

  // Each mass is one instance. The custom attributes keep window pitch in
  // metres even on setbacks, and shrink a floor plate toward a sloping roof.
  const blocks=[],facades=[],pose=new T.Object3D();
  function block(x,d,w,l,base,top,style,taper=1){
    pose.position.set(x,(top+base)*.5,-d);pose.scale.set(w,top-base,l);pose.updateMatrix();
    blocks.push(pose.matrix.clone());facades.push(style,taper,random(),random());
  }
  for(const [x,d,w,l,h,kind] of NightVisits.manhattan){
    const mass=(bottom,top,width,depth,style,taper=1,dx=0,dz=0)=>block(x+dx,d+dz,width,depth,bottom,top,style,taper);
    switch(kind){
      case 'central': // Central Park Tower, the cantilever and a recessed crown
        mass(0,89,74,54,2);mass(89,h-32,48,34,5,1,-7);mass(h-32,h,39,30,5,1,-4);
        mass(96,h-7,6,31,8,1,14);mass(h-5,h,38,29,8,1,-4);break;
      case 'steinway':
        mass(0,69,w,l,1);mass(69,278,19,35,6);
        for(let i=0;i<9;i++)mass(278+i*17,295+i*17,18.8-i*.65,33-i*3,6,1,0,-i*1.45);
        mass(431,h,12,7,8);break;
      case 'park432':
        mass(0,43,w,l,1);mass(43,h,28,28,7);break;
      case 'one57':
        mass(0,74,w,l,1);mass(74,190,43,46,5);mass(190,h-12,34,34,5,1,-4);
        mass(h-12,h,34,34,5,.78,-4);break;
      case 'limestone':
        mass(0,65,w,l,1);mass(65,h-24,28,27,9);mass(h-24,h,21,21,9);break;
      case 'diagrid':mass(0,h,52,48,10,.15);break;
      case 'columbus':
        mass(0,67,w,l,3);
        for(const s of [-1,1])mass(67,h,43,38,5,.86,s*33,s*27);break;
      case 'plaza':
        mass(0,67,w,l,9);mass(67,h,w,l,11,.75);
        for(const a of [-1,1])for(const b of [-1,1]){
          mass(0,72,18,17,9,1,a*38,b*27);mass(72,93,19,18,11,.46,a*38,b*27);
        }break;
      case 'empire':case 'chrysler':case 'vanderbilt':{
        const glass=kind==='vanderbilt',height=kind==='chrysler'?319:h;
        mass(0,height*.21,w,l,glass?4:1);
        mass(height*.21,height*.78,61,46,glass?5:9,glass?.63:.88);
        for(let i=0;i<4;i++)mass(height*(.78+i*.04),height*(.82+i*.04),43-8*i,35-6*i,glass?4:9,.89);
        mass(height*.94,height,11,11,8,.6);mass(height,height+(kind==='empire'?65:24),3,3,8,.24);break;
      }
      default:{
        const old=kind<3,wide=w*.96,deep=l*.96;
        const step=h>86 && w>21 && random()<(old?.8:.37);
        const top=step?h*(.61+.19*random()):h;
        mass(0,top,wide,deep,kind);
        if(step)mass(top,h,wide*.69,deep*.76,kind);
        if(old)mass(h,h+1.25,wide*(step?.73:1.03),deep*(step?.8:1.03),8);
        if(w>15 && l>16){
          mass(h,h+3+random()*7,w*.37,l*.42,8,1,w*.08,l*.1);
          if(old && random()<.55){
            mass(h,h+9,4,4,12,1,-w*.23,-l*.24);mass(h+9,h+11,5,5,8,.14,-w*.23,-l*.24);
          }
        }
        if(h>137 && random()<.41)mass(h+2,h+11+random()*18,1.2,1.2,8,.52);
      }
    }
  }
  // Fill the lower street wall below the survey's height cutoff. At the
  // outer edges, a distant shore is visible across the Hudson and East River.
  for(const side of [-1,1]){
    for(let row=0;row<27;row++)for(let col=0;col<13;col++){
      const x=100+side*(492+col*102),d=-412-row*98;
      if(Math.abs(x-100)>1530+Math.sin(d*.003)*80)continue;
      for(let k=0;k<2;k++){
        const h=12+random()*15;
        block(x,d+k*38,82,33,0,h,1);
        block(x-16,d+k*38,11,12,h,h+3,8);
      }
    }
    // A continuous bank below the far silhouettes avoids isolated towers in the river.
    const bank=side>0?3350:2580;
    for(let i=0;i<72;i++){
      const d=i*80-3800;
      block(100+side*(bank+365+45*Math.sin(d*.003)),d,985,89,0,9+random()*14,11);
    }
    for(let i=0;i<250;i++){
      const x=100+side*(bank+random()*(side>0?740:630));
      block(x,random()*5600-3800,43+random()*120,62,0,33+random()*random()*125,3);
    }
  }
  // Frame the smaller park with two rows of apartment blocks. Leave an
  // avenue between the trees and the first row of setbacks and water tanks.
  for(const s of [-1,1])for(let i=0;i<20;i++){
    const d=-86-i*67;
    for(const [offset,width] of [[354,56],[401,28]]){
      const x=100+s*offset,top=31+random()*38;
      block(x,d,width,51,0,top,1);block(x,d,width+1,52,top,top+1,8);
      block(x-4,d+5,width*.61,32,top+1,top+8,2);
      block(x-7,d+4,8,14,top+8,top+12,8);
      if(i%3===1){block(x+5,d-7,5,5,top+8,top+17,12);block(x+5,d-7,6,6,top+17,top+20,8,.14);}
    }
  }
  const cube=new T.BoxGeometry();cube.setAttribute('facade',new T.InstancedBufferAttribute(new Float32Array(facades),4));
  const towers=new T.InstancedMesh(cube,new T.ShaderMaterial({uniforms:{daylight},extensions:{derivatives:true},
    vertexShader:`attribute vec4 facade;
      varying vec4 style;
      varying vec3 local,n;
      varying vec2 bay,roofSize;
      void main(){
        style=facade;n=normal;
        vec3 p=position;p.xz*=mix(1.,facade.y,position.y+.5);
        local=(instanceMatrix*vec4(p,1.)).xyz;
        vec2 dims=vec2(abs(n.x)>.5?instanceMatrix[2].z:instanceMatrix[0].x,instanceMatrix[1].y);
        roofSize=vec2(instanceMatrix[0].x,instanceMatrix[2].z)*facade.y;
        bay=(uv-.5)*(n.y>.5?roofSize:dims);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(local,1.);
      }`,
    fragmentShader:`uniform float daylight;
      varying vec4 style;varying vec3 local,n;varying vec2 bay,roofSize;
      ${noise}
      ${distanceGLSL}
      void main(){
        float type=floor(style.x+.5),s=style.z,j=style.w;
        bool old=type<2.5 || type==9.;
        vec2 pitch=type==7.?vec2(4.66,4.86):old?vec2(3.45,3.6):vec2(2.18,4.12);
        vec2 q=vec2(bay.x,local.y)/pitch;
        vec2 f=abs(fract(q)-.5);
        #if __VERSION__ >= 300 || defined(GL_OES_standard_derivatives)
          vec2 aa=clamp(fwidth(q)*.46,.012,.43);
        #else
          vec2 aa=vec2(.21);
        #endif
        vec2 edge=old?vec2(.233,.304):type==7.?vec2(.353):vec2(.433,.38);
        vec2 pane=1.-smoothstep(edge-aa,edge+aa,f);
        float lit=hash(floor(q)+s*87.);
        float side=n.x;float h=smoothstep(33.,260.,local.y);
        vec2 sky=vec2(local.x*.009+local.z*.0046+daylight*.029+s*12.,local.y*.015);
        float cloud=smoothstep(.45,.67,billow(sky));
        vec3 glass=mix(vec3(.086,.163,.239),vec3(.405,.69,.875),.18+j*.35+h*.42);
        glass+=vec3(.35,.28,.19)*cloud*(.24+.7*h);
        glass+=.082*(lit-.5)+.091*(hash(vec2(floor(q.x),s))-.5);
        glass+=.068*(hash(vec2(floor(q.y),j))-.5);
        vec3 stone=mix(vec3(.49,.319,.248),vec3(.938,.845,.703),s);
        if(type==9.||type==7.)stone=vec3(.948,.909,.81);
        if(type==2.)stone=mix(vec3(.34,.382,.43),vec3(.89,.82,.735),j);
        if(type==6.)stone=vec3(.935,.799,.57);
        if(type==3.)glass*=vec3(.775,.78,.86);
        if(type==4.)glass*=mix(vec3(.59,.67,.72),vec3(.97,1.04,.98),s);
        if(type==5.)glass+=vec3(.07,.086,.094)*sin(bay.x*.31);
        vec3 wall=(old||type==7.||type==6.)?stone:glass*vec3(.74,.78,.82)+.1*s;
        vec3 c=mix(wall,glass*(old?.63:1.),pane.x*pane.y);
        if(type==7. && mod(local.y,60.)<6.)c*=.56;
        if(type==5.||type==6.){
          float stripe=smoothstep(.4,.5,abs(fract(q.x*.25)-.5));
          c+=vec3(.22,.204,.185)*stripe;
          if(type==6. && abs(bay.x)>6.7)c=stone;
        }
        if(type==10.){
          float brace=max(abs(fract((local.y+bay.x*1.58)*.023)-.5),abs(fract((local.y-bay.x*1.58)*.023)-.5));
          c=mix(c*.78,vec3(.169,.217,.27),smoothstep(.432,.49,brace));
        }
        if(type==8.)c=mix(vec3(.315,.355,.404),vec3(.82,.807,.745),j);
        if(type==11.)c=vec3(.238,.50,.48);
        if(type==12.)c=vec3(.48,.316,.23);
        if(n.y>.5){
          // Flashing, shaded parapet and tar seams on the nearer roof decks.
          vec2 inset=roofSize*.5-abs(bay);
          float rim=min(inset.x,inset.y);
          vec2 seam=abs(fract(local.xz/vec2(4.,7.)+s)-.5);
          float tar=.71+.34*j+.07*noise2(local.xz*.47);
          tar-=.085*(1.-smoothstep(.0,.055,min(seam.x,seam.y)));
          tar*=.68+.32*smoothstep(.35,1.9,rim);
          c=vec3(.61,.61,.59)*mix(1.28,tar,smoothstep(.15,.59,rim));
        }
        // Sunlight strikes the east reveals. Cloud shade passes across whole
        // blocks, while the glass picks up smaller reflected patches of sky.
        float sun=noise2(vec2(local.x+local.y*.4,local.z)*.005+daylight*.025);
        c*=mix(.56,1.,smoothstep(0.,100.,local.y+s*27.));
        c*=.82-.29*side+.12*n.y+.18*sun;
        float dist=distanceToOffice(local.xz);
        float mist=clamp(.033+dist*.000131+.26*smoothstep(1950.,3400.,dist),.06,.82);
        finish(mix(c,vec3(.737,.843,.93),mist));
      }`
  }),blocks.length);
  blocks.forEach((m,i)=>towers.setMatrixAt(i,m));towers.name='Midtown';district.add(towers);

  // A cut-paper flock, in the air between the park and the real towers.
  const flight=new T.BufferGeometry();
  flight.setAttribute('position',new T.Float32BufferAttribute([
    0,0,0, -.44,.18,0, -1.,0,0, 0,0,0, -.54,-.1,0, -.44,.18,0,
    0,0,0, 1.,0,0, .44,.18,0, 0,0,0, .44,.18,0, .54,-.1,0],3));
  const flock=new T.InstancedMesh(flight,new T.ShaderMaterial({uniforms:{daylight},side:T.DoubleSide,
    vertexShader:`uniform float daylight;
      void main(){
        float i=instanceMatrix[3].x;
        float phase=daylight*.134-.021*i;
        vec3 p=vec3(76.*sin(phase-.4),11.+2.5*sin(phase*3.)+sin(i*5.1)*1.65,-94.-i*1.47);
        vec3 wing=position;
        wing.y+=abs(wing.x)*(.29+.37*sin(daylight*7.1+i*2.8))+.26*wing.x*sin(3.*phase);
        gl_Position=projectionMatrix*viewMatrix*vec4(p+wing*.58,1.);
      }`,fragmentShader:`void main(){gl_FragColor=vec4(.067,.093,.14,1.);
        #include <colorspace_fragment>
      }`}),13);
  const index=new T.Matrix4();
  for(let i=0;i<flock.count;i++)flock.setMatrixAt(i,index.makeTranslation(i,0,0));
  flock.frustumCulled=false;flock.raycast=()=>{};scene.add(flock);

  // Scale the grounds and canopy together, anchored at the south entrance.
  const park=new T.Group();park.scale.set(.68,1,.67);park.position.set(32,0,12);district.add(park);
  const ponds=[[-113,-259,124,74],[245,-1210,217,110],[-125,-405,78,46]];
  const inside=(x,d,[cx,cd,w,h])=>((x-cx)/w)**2+((d-cd)/h)**2<1;
  const radius=a=>151+11*Math.sin(a*3)+21*Math.cos(a*2)+7*Math.sin(7*a);
  const lawn=(x,d)=>Math.hypot(x-217,d+693)<radius(Math.atan2(d+693,x-217));
  const ground=NightQuality.paint(1536,2048,(c,w,h)=>{
    c.scale(w/1000,-h/3100);c.translate(400,0);
    c.fillStyle='#59606a';c.fillRect(-400,-3100,1000,3100);
    c.fillStyle='#58703b';c.fillRect(-320,-3100,860,3060);
    const verge=new Path2D();
    for(let i=0;i<96;i++){
      const a=Math.PI*i/48,r=radius(a);
      verge.lineTo(217+r*Math.cos(a),-693+r*Math.sin(a));
    }
    verge.closePath();c.fillStyle='#96b650';c.fill(verge);
    c.save();c.clip(verge);
    for(let i=0;i<34;i++){
      c.fillStyle=i%2?'#94ae4b':'#9db854';c.fillRect(50,-860+i*10,340,10);
    }
    c.restore();
    // Sand-coloured drives wrap around the meadow, with one straight walk
    // down the double row of elms. Keep the grass broken up by picnic groups.
    c.strokeStyle='#d0bf92';c.lineWidth=6;
    c.stroke(verge);
    for(const s of [-1,1]){
      c.beginPath();c.moveTo(6+s*305,-50);
      c.bezierCurveTo(6+s*27,-236,6+s*32,-327,6+s*26,-497);
      c.lineTo(6+s*26,-963);c.quadraticCurveTo(6+s*39,-1006,6+s*226,-1100);c.stroke();
      c.fillStyle='#b4ab85';c.fillRect(s<0?-318:532,-3099,6,3055);
    }
    c.fillStyle='#ceb88e';c.fillRect(0,-959,13,569);
    for(let i=0;i<17500;i++){
      c.fillStyle=choose(['#eef1ac23','#35432219','#acc83831']);
      c.fillRect(random()*500-100,-random()*640-430,random()*10+1,random()*4+1);
    }
    for(let i=0;i<630;i++){
      const x=random()*296+67,d=-random()*298-544;
      if(!lawn(x,d))continue;
      c.fillStyle='#435438a8';c.fillRect(x+1,d-1,4.4,1.9);
      c.fillStyle=choose(['#ddd9cb','#282c33','#fcd36a','#c54042','#2c5270']);c.fillRect(x,d,2.5,2);
    }
    for(const pond of ponds){
      const [x,d,r,z]=pond;
      c.beginPath();c.ellipse(...pond,0,0,Math.PI*2);c.fillStyle='#548fa0';c.fill();c.save();c.clip();
      for(let i=0;i<550;i++){
        c.fillStyle=choose(['#a8d7de88','#5cb4dc91','#4d728278']);
        c.fillRect(x+r*(random()*2-1),d+z*(random()*2-1),random()*23+6,1+random()*3);
      }c.restore();
    }
  });
  const map=new T.CanvasTexture(ground);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  // Use the same moving cloud field in park metres on either side of the tree line.
  const parkLight=`float sunPatch(vec2 land){return noise2(land*.004+vec2(daylight*.026,.25));}`;
  const grass=new T.ShaderMaterial({uniforms:{map:{value:map},daylight},
    vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;uniform sampler2D map;uniform float daylight;
      ${noise}
      ${parkLight}
      void main(){
        vec2 land=vec2(st.x*1000.-400.,(1.-st.y)*3100.);
        float shade=.76*sunPatch(land)+.24*noise2(land*.032);
        vec3 c=texture2D(map,st).rgb*mix(.47,1.18,smoothstep(.22,.78,shade));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  });
  const turf=new T.Mesh(new T.PlaneGeometry(1000,3100),grass);
  turf.rotation.x=-Math.PI/2;turf.position.set(100,0,1550);park.add(turf);
  const bay=new T.ShaderMaterial({uniforms:{daylight},
    vertexShader:`varying vec2 land;void main(){
      land=vec2(position.x,-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 land;uniform float daylight;
      ${noise}
      ${distanceGLSL}
      void main(){
        float r=distanceToOffice(land);
        float shore=abs(land.x-100.)+85.*sin(land.y*.003);
        vec3 c=vec3(.33,.38,.421)+.08*noise2(land*.017);
        if(shore>1650. && shore<(land.x>0.?3320.:2550.)){
          float shine=noise2(land*vec2(.096,.016)+daylight*.23);
          c=vec3(.26,.516,.663)+vec3(.23,.188,.157)*shine;
        }
        finish(mix(c,vec3(.888,.93,.97),smoothstep(820.,4350.,r)));
      }`
  });
  const floor=new T.Mesh(new T.PlaneGeometry(10100,10100),bay);
  floor.rotation.x=-Math.PI/2;floor.position.y=-1;district.add(floor);
  // Uneven branch tips wrap around two off-centre shoulders. Keep the folds
  // in the silhouette in the mesh, not in a stack of transparent leaf cards.
  const boughs=new T.BufferGeometry(),faces=[];
  const tips=[
    1,.1,.04, .89,.38,.21, .69,.34,-.28, .69,.69,.12, .52,.82,-.17,
    .24,.66,.21, .1,.93,-.13, -.22,.94,.11, -.38,.72,.28, -.61,.81,-.14,
    -.84,.52,.15, -.74,.29,.28, -1,.22,-.1, -.96,-.19,.19, -.75,-.23,-.22,
    -.79,-.51,.17, -.44,-.67,-.2, -.23,-.59,.18, .25,-.79,-.09, .83,-.42,.15
  ];
  const rim=tips.length/3;
  for(let i=0;i<rim;i++)faces.push(i,(i+1)%rim,rim,(i+1)%rim,i,rim+1);
  tips.push(.12,.17,.94,-.21,.08,-.91);
  boughs.setAttribute('position',new T.Float32BufferAttribute(tips,3));boughs.setIndex(faces);
  // Leave room for the trunks visible across the open north lawns. Even a
  // trunk for every crown stays below the previous 128k / 226k triangles.
  const maxCrowns=NightQuality.low?2700:4900,elmsPerRow=52;
  const trunks=new T.InstancedMesh(new T.CylinderGeometry(.047,.08,1,3,1,true),
    new T.MeshBasicMaterial({color:0x3d4039,fog:false}),maxCrowns);
  trunks.name='Park trunks';trunks.count=0;park.add(trunks);
  const trees=new T.InstancedMesh(boughs,new T.ShaderMaterial({
    vertexShader:`varying vec3 colour;varying vec2 p,land;varying float distanceToTree,light;
      void main(){
        vec3 point=(instanceMatrix*vec4(position,1.)).xyz;
        distanceToTree=length((modelMatrix*vec4(point,1.)).xz-cameraPosition.xz)/${scale};
        land=point.xz;
        vec2 axis=normalize(instanceMatrix[2].xz);
        p=vec2(dot(land,vec2(axis.y,-axis.x)),point.y*1.5-.25*dot(land,axis));
        vec3 n=normalize(mat3(instanceMatrix)*position);
        colour=instanceColor;
        light=.54+.56*n.y-.31*n.x-.09*n.z;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`varying vec3 colour;varying vec2 p,land;varying float distanceToTree,light;uniform float daylight;
      ${noise}
      ${parkLight}
      void main(){
        float sprays=noise2(.17*p)+.74*noise2(.44*p)+.46*noise2(.95*p);
        float sun=smoothstep(.03,1.12,light+.69*(sprays-1.1));
        vec3 c=mix(colour*vec3(.36,.43,.64),colour*1.12,sun);
        c+=vec3(.17,.135,.046)*smoothstep(1.11,1.72,sprays)*(.34+sun);
        c*=.67+.51*sunPatch(land);
        finish(mix(c,vec3(.59,.733,.875),.013+.000137*distanceToTree));
      }`,uniforms:{daylight}
  }),maxCrowns);
  // Stamp each tree's shadow into the existing turf before its first upload.
  // The ground context still uses the same x,d coordinates as the drives.
  const soil=ground.getContext('2d'),shadow=NightQuality.paint(32,32,c=>{
    const fade=c.createRadialGradient(16,16,0,16,16,16);
    fade.addColorStop(0,'#132b2bba');fade.addColorStop(.55,'#162d307e');fade.addColorStop(1,'#162d3000');
    c.fillStyle=fade;c.fillRect(0,0,32,32);
  });
  const tint=new T.Color(),oak=new T.Color(0x2d603e).convertLinearToSRGB();
  const lime=new T.Color(0x94a541).convertLinearToSRGB();let count=0;
  function crown(x,d,y,r){
    // Spread the boughs across the sightline from the West Side. The pose is
    // fixed in the district, independent of camera turns or the animation clock.
    const bearing=Math.atan2(eye.x-park.position.x-x*park.scale.x,eye.z-park.position.z+d*park.scale.z);
    pose.rotation.set(-.42+random()*.57,bearing+random()*.85-.425,random()*1.5-.75,'YXZ');
    pose.position.set(x,y,-d);pose.scale.set(r,r*(.54+random()*.42),r);pose.updateMatrix();
    trees.setMatrixAt(count,pose.matrix);
    trees.setColorAt(count++,tint);
    soil.drawImage(shadow,x+.56*y-1.5*r,d-.21*y-1.18*r,3*r,2.36*r);
  }
  function tree(x,d,y,r){
    pose.rotation.set(0,0,0);pose.position.set(x,y*.5,-d);pose.scale.set(r,y,r);pose.updateMatrix();
    trunks.setMatrixAt(trunks.count++,pose.matrix);
    crown(x,d,y,r);
  }
  for(let i=0;i<maxCrowns && count+2<=maxCrowns-2*elmsPerRow;i++){
    const x=-315+random()*847,d=-55-random()*(i%4?1375:2940);
    if(ponds.some(p=>inside(x,d,p)) || lawn(x,d) || (Math.abs(x-6)<31 && d< -380 && d> -1000))continue;
    const grove=Math.sin(x*.027+d*.018)*Math.cos(d*.032);
    const r=(NightQuality.low?9:6.7)+random()*9,y=r*.61+random()*7+grove*2;
    tint.copy(oak).lerp(lime,T.MathUtils.clamp(.07+.72*random()+.31*grove,0,1));
    tree(x,d,y,r);
    if(random()<.35){
      const a=random()*Math.PI*2;
      crown(x+Math.cos(a)*r*.72,d+Math.sin(a)*r*.72,y+r*.28,r*.64);
    }
  }
  for(let i=0;i<elmsPerRow;i++)for(const s of [-1,1]){
    tint.setHex(i%3?0x568037:0x70963d).convertLinearToSRGB();
    tree(6+s*16,-415-10.5*i,9,6+random()*4);
  }
  trees.count=count;trees.name='Central Park';park.add(trees);
};
