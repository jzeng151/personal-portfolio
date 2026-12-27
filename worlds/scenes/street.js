// Shiomi Shōtengai. Shop fittings are in metres, in a local frame facing the lane.
window.NightVisits.buildStreet = function buildStreet(T, scene, {world, aspect=1.6,shopCat=true,keepsakes=false,fittings}) {

  // Only the historical editions still choose one street or the other.
  const arcade=!keepsakes&&world.art==='arcade', side=keepsakes||arcade?-1:1, slope=arcade?.024:.071;
  const bay=j=>-3.65-j*4.9, fruitZ=bay(-2), roofEdge=2.42, rear=18.4;
  const PI=Math.PI, grade=Math.atan(slope), ground=z=>z*slope, v=(...a)=>new T.Vector3(...a);
  const mementos=keepsakes && window.NVPerch?.model?.(T,'renshuu');
  const portrait=mementos ? T.MathUtils.clamp((1.3-aspect)/.82,0,1) : 0;
  let seed=710115;
  const rand=()=>((seed=(Math.imul(seed,1664525)+0x3c6ef35f)>>>0)/4294967296);
  const choose=a=>a[Math.floor(rand()*a.length)];
  const clock={value:0};
  function canvas(w,h,draw,repeat=false) {
    const c=NightQuality.paint(w,h,draw);
    const tex=new T.CanvasTexture(c);tex.anisotropy=4;
    if(repeat) tex.wrapS=tex.wrapT=T.RepeatWrapping;
    return tex;
  }
  // A small repeatable field of turbulence: wood fibres, weathering, ripples, steam.
  const noise=canvas(512,512,(ctx,w,h)=>{
    const c=document.createElement('canvas');c.width=c.height=512;
    const a=c.getContext('2d'),field=a.createImageData(w,h);
    for(let i=0;i<field.data.length;i+=4){
      field.data[i]=rand()*255;field.data[i+1]=rand()*255;field.data[i+2]=rand()*255;field.data[i+3]=255;
    }
    a.putImageData(field,0,0);ctx.fillStyle='#808080';ctx.fillRect(0,0,w,h);
    for(let n=8;n<=512;n*=2){
      ctx.globalAlpha=n===8?1:.28;
      ctx.drawImage(c,0,0,n,n,0,0,w,h);
    }
  },true);
  const shared={t:clock,field:{value:noise}};
  const common=`
    varying vec3 p;
    uniform sampler2D field; uniform float t;
    const float slope=${slope};
    float hash(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711056,.00583715))));}
    float grit(){return .024*(hash(gl_FragCoord.xy)-.5);}
    vec3 mist(vec3 c){
      float d=length(p-cameraPosition);
      vec3 veil=mix(vec3(.37,.52,.74),vec3(.67,.52,.68),smoothstep(10.,54.,d));
      return mix(c,veil,1.-exp(-max(0.,d-2.)*.012))+grit();
    }`;
  const worldVertex=`varying vec3 p;
    void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
  const cube=new T.BoxGeometry(), sheet=new T.PlaneGeometry(), tube=new T.CylinderGeometry(1,1,1,8),
    strut=new T.CylinderGeometry(1,1,1,5,1,true),
    oval=NightQuality.low?new T.SphereGeometry(1,6,4):new T.SphereGeometry(1,8,6), bulb=new T.OctahedronGeometry(1), batches=new Map();
  const temp=new T.Object3D(), identity=new T.Matrix4();
  function frame(base,x,y,z,ry=0,rx=0,rz=0){
    temp.position.set(x,y,z);temp.scale.set(1,1,1);temp.rotation.set(rx,ry,rz,'YXZ');temp.updateMatrix();
    return temp.matrix.clone().premultiply(base);
  }
  // Warm bounce around each serving window, cool skylight on the eaves, wet edges.
  // Keep painted tones in display space throughout, including in the mirror pass.
  // These instanced paints already produce final RGB. Declare the inputs
  // directly so Three doesn't compile a second color-space variant for rain.
  function painted(options) {
    // Studio replaces entire shader bodies and expects Three's declarations.
    if (window.NightStudio) return new T.ShaderMaterial(options);
    const precision=`#ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
      #else
      precision mediump float;
      #endif\n`;
    return new T.RawShaderMaterial({...options,
      vertexShader:precision+`uniform mat4 modelMatrix,modelViewMatrix,viewMatrix,projectionMatrix;
        attribute vec3 position,normal,instanceColor;
        attribute vec2 uv;
        attribute mat4 instanceMatrix;\n`+options.vertexShader,
      fragmentShader:precision+'uniform vec3 cameraPosition;\n'+options.fragmentShader});
  }
  function finish(style='timber',map=null) {
    return painted({uniforms:{...shared,paint:{value:map}},side:T.DoubleSide,
      vertexShader:`varying vec3 p,n,col;varying vec2 st;
        void main(){
          p=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
          mat3 m=mat3(instanceMatrix);
          n=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
          col=instanceColor;st=uv;
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,
      fragmentShader:common+`
        varying vec3 n,col;varying vec2 st;uniform sampler2D paint;
        void main(){
          vec3 c=col;
          ${map?'vec4 ink=texture2D(paint,st); if(ink.a<.44)discard;c*=ink.rgb;':''}
          vec3 N=normalize(n);float height=p.y-p.z*slope;
          vec3 eye=normalize(cameraPosition-p);
          vec3 grain=texture2D(field,(p.xz+vec2(.38,.72)*p.y)*.63).rgb-.5;
          ${style==='timber'?`
            float fibre=texture2D(field,st*vec2(1.76,.078)+grain.xy*.015).r;
            float bevel=1.-smoothstep(0.,.016,min(.5-abs(st.x-.5),.5-abs(st.y-.5)));
            c*=.61+fibre*.71+grain.y*.48+bevel*.18;
          `:''}
          ${style==='light'?`
            c*=1.+grain.z*.12;
          `:style==='cloth'?`
            float hem=step(.03,st.y)-step(.036,st.y);
            c*=.83+.14*sin(st.x*13.+st.y)+.09*cos(st.x*22.)+.28*grain.r+.29*hem;
          `:style==='paper'?`
            float rib=fract(st.y*29.);
            c*=.36+.78*sin(st.y*3.14159)-.28*smoothstep(.27,.5,abs(rib-.5));
            c+=vec3(.1,.1,.055)*max(0.,dot(eye,N))+.11*grain.g;
            c*=1.-.71*step(.287,abs(st.y-.5))*(1.-step(.319,abs(st.y-.5)));
          `:style==='foliage'?`
            float rim=1.-abs(dot(eye,N));
            c*=vec3(.52,.71,.89)*(.84+.15*N.y)+vec3(.49,.32,.11)*max(0.,1.-abs(height-2.)*.64);
            c+=rim*rim*vec3(.07,.09,.12)+.1*grain.g;
          `:`
            vec3 sky=vec3(.317,.481,.71)*(.66+.34*N.y+.097*N.z);
            float phase=mod(p.z+6.1,4.9)-2.45;
            vec3 L=vec3(sign(p.x)*2.41-p.x,2.163-height,-phase*.44);
            float beam=max(.0,dot(normalize(L),N));
            float pool=(1.-smoothstep(2.29,3.2,height))*(1.-smoothstep(19.4,22.,-p.z));
            float warm=pool*(.36+beam*1.35)/(1.+.85*dot(L,L));
            float spec=pow(max(0.,dot(normalize(normalize(L)+eye),N)),18.)*warm;
            vec3 bounce=vec3(.92,.435,.13)*exp(-2.12*abs(abs(phase)-1.83)-abs(abs(p.x)-2.13)-1.1*abs(height-2.12));
            c=c*(sky+vec3(1.19,.79,.4)*warm+bounce)+vec3(.336,.212,.107)*spec;
            c+=vec3(.19,.154,.115)*pool*exp(-abs(height-.62)*2.)*smoothstep(1.95,2.43,abs(p.x))*max(0.,-N.x*sign(p.x));
            c*=.54+.46*smoothstep(.04,.56,height);
            c+=vec3(.08,.13,.15)*pow(max(0.,1.-abs(dot(eye,N))),3.0)*max(0.,N.y);
            ${style==='sett'?`
              float seam=smoothstep(.0,.047,abs(fract(p.z*2.2)-.5));
              c=(.53*c+vec3(.135,.117,.122)+.146*grain.y+vec3(.337,.206,.084)*(.6+.4*cos((p.z+3.65)*1.284)))
                *(.44+.56*seam)*(.42+.58*smoothstep(0.,.49,3.36-abs(p.x)))*(.27+.73*N.y);
            `:style==='liner'?`
              vec2 center=(fract(st*vec2(3.,2.))-.5)*2.;
              c*=.36+.64*smoothstep(.1,1.095,dot(center,center));
            `:style==='fruit'?`
              c*=.49+.39*smoothstep(-.23,.93,N.y)+grain.y*.12+texture2D(field,st*1.36).g*.11;
              c+=vec3(.13,.08,.04)*pow(max(0.,dot(normalize(normalize(L)+eye),N)),39.);
            `:''}
          `}
          gl_FragColor=vec4(mist(c),1.);
        }`});
  }
  const timber=finish(), solid=finish('solid'), light=finish('light'), paper=finish('paper');
  // Keep pick ownership per instance. The same timber batch contains stock,
  // lamps, non-trading shops and the posts which can obscure a shopkeeper.
  let serving;
  function piece(base,geo,mat,x,y,z,w,h,d,color,rx=0,ry=0,rz=0){
    const id=geo.id+':'+mat.id;
    if(!batches.has(id))batches.set(id,{geo,mat,poses:[],colors:[]});
    const b=batches.get(id);
    if(serving){
      b.shops??=new Map();
      b.shops.set(b.poses.length,serving);
    }
    b.poses.push(frame(base,x,y,z,ry,rx,rz).scale(v(w,h,d)));
    b.colors.push(new T.Color(color).convertLinearToSRGB());
  }
  const box=(g,x,y,z,w,h,d,c,m=timber,rx,ry,rz)=>piece(g,cube,m,x,y,z,w,h,d,c,rx,ry,rz);
  const panel=(g,x,y,z,w,h,m,c='#fff',ry=0,rx=0)=>piece(g,sheet,m,x,y,z,w,h,1,c,rx,ry);
  const egg=(g,x,y,z,w,h,d,c,m=solid,rx,ry,rz)=>piece(g,oval,m,x,y,z,w,h,d,c,rx,ry,rz);
  const cyl=(g,x,y,z,r,h,c,m=solid,rx,rz)=>piece(g,tube,m,x,y,z,r,h,r,c,rx,0,rz);
  function rod(g,a,b,r,c,m=solid,geo=strut){
    const d=v(...b).sub(v(...a)),mid=v(...a).lerp(v(...b),.5);
    const dir=new T.Quaternion().setFromUnitVectors(v(0,1,0),d.clone().normalize());
    piece(new T.Matrix4().compose(mid,dir,v(1,1,1)).premultiply(g),geo,m,0,0,0,r,d.length(),r,c);
  }
  function flush(parent=scene){
    for(const {geo,mat,poses,colors,shops} of batches.values()){
      const mesh=new T.InstancedMesh(geo,mat,poses.length);
      if(shops)mesh.userData.shops=shops;
      poses.forEach((p,i)=>{mesh.setMatrixAt(i,p);mesh.setColorAt(i,colors[i]);});parent.add(mesh);
    }
    batches.clear();
    if(strings.length){
      const spans=new T.BufferGeometry();spans.setAttribute('position',new T.Float32BufferAttribute(strings,3));
      parent.add(new T.LineSegments(spans,new T.LineBasicMaterial({color:'#1b202a'})));
      strings.length=0;
    }
  }
  const W=identity,ink='#23212a',cedar='#774435',pine='#af7246',brass='#dba258',cream='#ffebb6';
  const lights=[],steams=[],strings=[];
  function bloom(g,x,y,z,size,c='#ff982f',power=.38){
    lights.push([v(x,y,z).applyMatrix4(g),size,c,power]);
  }
  function wire(g,a,b,sag,count=12){
    let prev=v(...a).applyMatrix4(g);
    for(let i=1;i<=count;i++){
      const pt=v(...a).lerp(v(...b),i/count);pt.y-=4*sag*i/count*(1-i/count);pt.applyMatrix4(g);
      strings.push(...prev.toArray(),...pt.toArray());prev=pt;
    }
  }
  // Individual lettering on cloth, enamel signboards and paper price cards.
  const labels=new Map(),prints=fittings&&new Map();
  function letter(text,bg,fg,vertical=false,border=true){
    const key=[text,bg,fg,vertical,border].join(':');if(labels.has(key))return labels.get(key);
    const length=Math.max(1,text.length);
    const m=finish(length===1?'cloth':'light',canvas(vertical?144:128*length,vertical?128*length:144,(c,w,h)=>{
      c.fillStyle=bg;c.fillRect(0,0,w,h);c.strokeStyle=fg;c.lineWidth=3;
      if(border)c.strokeRect(6,6,w-12,h-12);
      c.textAlign='center';c.textBaseline='middle';c.fillStyle=fg;
      c.font='bold 91px "Yu Mincho", "MS Mincho", serif';
      if(text.endsWith('円')){c.scale(1,.7);c.translate(0,30);c.font='bold 107px "Yu Mincho", "MS Mincho", serif';}
      [...text].forEach((ch,i)=>c.fillText(ch,vertical?w/2:(i+.5)*128,(vertical?(i+.5)*128:h/2)+6));
      for(let i=0;i<900*length;i++){c.fillStyle='rgba(80,29,0,.07)';c.fillRect(w*rand(),h*rand(),rand()*5,rand()*3);}
      const shade=c.createLinearGradient(0,0,0,h);shade.addColorStop(0,'#29122630');shade.addColorStop(.42,'#ffc34706');shade.addColorStop(1,'#33091424');c.fillStyle=shade;c.fillRect(0,0,w,h);
    }));labels.set(key,m);return m;
  }
  // The alternate edition reprints these faces, including the lifted noren.
  function printed(kind,text,...args){
    const mat=letter(text,...args);
    prints?.set(mat,{kind,text});
    return mat;
  }
  function lantern(g,x,y,z,r,c='#ff913f') {
    const h=1.58*r;
    piece(g,washi,paper,x,y,z,r,h,r,c);
    for(const s of [-1,1])cyl(g,x,y+s*h*.94,z,.56*r,.26*r,ink);
    cyl(g,x,y+h+.14,z,.009,.29,ink);
    bloom(g,x,y,z+.089,r*11,c,.48);
  }
  // The shōji have different shelves, stock and backlit transoms behind the bars.
  function interior(up){
    return finish('light',canvas(768,384,(c,w,h)=>{
      const grad=c.createRadialGradient(370,75,16,390,140,410);
      grad.addColorStop(0,up?'#e3a57c':'#ffd78d');grad.addColorStop(.49,up?'#895f5b':'#ba7459');grad.addColorStop(1,'#383754');
      c.fillStyle=grad;c.fillRect(0,0,w,h);
      for(let i=0;i<45;i++){c.fillStyle='rgba(66,32,28,.06)';c.fillRect(rand()*w,0,rand()*33,384);}
      if(!up)for(let j=0;j<3;j++){
        const y=172+j*95;
        for(let i=6;i<w;i+=23+rand()*17){
          let a=18+rand()*46; c.fillStyle=choose(['#7f3926','#5b4629','#383421','#bd6833','#d8954f','#393436']);
          c.fillRect(i,y-a,20,a);c.fillRect(i+6,y-a-14,8,15);
          c.fillStyle='#ffe7ad99';c.fillRect(i+2,y-a*.7,16,a*.45);c.fillRect(i+3,y-a,2,a);
        }
        c.fillStyle='#382433';c.fillRect(0,y,w,10);
      }
      const shadow=c.createLinearGradient(0,0,0,h);shadow.addColorStop(0,'#3217168a');shadow.addColorStop(.23,'#fdd38608');shadow.addColorStop(1,'#381a1699');c.fillStyle=shadow;c.fillRect(0,0,w,h);
    }));
  }
  const shopLight=interior(false),upstairs=interior(true);
  // Soft contact patches use local coordinates on counters and the lane grade
  // outside. This keeps the small props grounded without a live shadow map.
  const contact=painted({transparent:true,depthWrite:false,
    vertexShader:`varying vec2 uv0;varying float power;
      void main(){uv0=uv;power=instanceColor.r;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 uv0;varying float power;
      void main(){vec2 q=(uv0-.5)*2.;gl_FragColor=vec4(.055,.028,.055,power*(1.-smoothstep(.03,1.,dot(q,q))));}`});
  function shade(g,x,y,z,w,d,power=.79){
    let base=g;
    if(y===null){
      const pt=v(x,0,z).applyMatrix4(g);
      base=W;x=pt.x;z=pt.z;y=ground(z)+.099;
    }
    piece(base,sheet,contact,x,y,z,w,d,1,new T.Color(power,power,power).convertSRGBToLinear(),-PI/2-(base===W?grade:0));
  }
  const panes=painted({transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 uv0;
      void main(){uv0=uv;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 uv0;
      void main(){vec2 e=min(uv0,1.-uv0);float band=fract(uv0.x*2.68-uv0.y*.29);
        float a=.038+.21*smoothstep(.31,.5,abs(uv0.y-.5))+.098*(1.-smoothstep(.0,.165,band));
        a+=.32*(1.-smoothstep(.0,.016,min(e.y,4.*e.x)));
        gl_FragColor=vec4(.99,.825,.602,a);}`});
  const washi=new T.SphereGeometry(1,12,9),lamp=new T.SphereGeometry(1,5,3);
  const plank=finish('sett'),citrus=finish('fruit'),liner=finish('liner');
  const torus=new T.TorusGeometry(1,.054,4,20);
  function bicycle(g,x,z){
    shade(g,x,null,z,.83,2.31,.61);
    const b=frame(g,x,.011,z,-.68),teal='#39b697';
    for(const a of [-.55,.55]){
      piece(b,torus,solid,a,.33,0,.32,.32,.53,'#15161d');
      piece(b,torus,solid,a,.33,0,.296,.296,.28,'#b6b3a6');
      for(let i=0;i<11;i++){
        const u=.29*Math.sin(i*PI/11),v=.29*Math.cos(i*PI/11);
        wire(b,[a-u,.33-v,0],[a+u,.33+v,0],0,1);
      }
      rod(b,[a,.33,0],[a-.15*Math.sign(a),.81,0],.018,teal);
    }
    for(const [x,y,u,h] of [[-.55,.33,-.05,.33],[-.05,.33,-.18,.94],[-.05,.33,.36,.71],[-.18,.8,.4,.82],[-.55,.33,-.18,.8],[.35,.73,.29,1.04]])rod(b,[x,y,0],[u,h,0],.023,teal);
    rod(b,[.29,1.04,-.24],[.29,1.04,.24],.017,'#b1aa94');
    egg(b,-.18,.94,0,.16,.045,.073,'#592d1a');
    for(let i=0;i<5;i++)box(b,.57,.7+i*.055,0,.34+i*.011,.035,.33,'#bc8150');
    for(const k of [-1,1])for(let j=-1;j<=1;j++)box(b,.57+.13*j,.81,k*.166,.022,.24,.016,'#553427');
    for(const k of [-1,1])cyl(b,.29,1.04,k*.193,.026,.121,'#552f25',solid,PI/2);
    cyl(b,.728,.605,0,.062,.07,cream,light,0,PI/2);
    piece(b,torus,solid,-.05,.33,.035,.109,.109,.22,'#d7a561');
    bloom(b,.75,.64,.01,.38,cream,.56);
  }
  // A folded blade, arched from the stalk to a turned-down tip. Keep the
  // same root and long axis for the loose leaves, garnishes and Studio.
  const leaf=new T.PlaneGeometry(1,1,2,4);
  for(let i=0;i<=4;i++)for(let j=0;j<3;j++){
    const t=i/4,w=[.012,.29,.36,.245,.004][i];
    leaf.attributes.position.setXYZ(i*3+j,(j-1)*w+.095*t*t,-t,.22*Math.sin(t*PI)-.09*t*t-(j===1?0:w*.32));
  }
  leaf.computeVertexNormals();
  const greens=['#507064','#668157','#96a35e','#2c514b','#466659','#375258'];
  const foliage=finish('foliage',canvas(96,128,c=>{
    const wash=c.createLinearGradient(0,0,24,128);
    wash.addColorStop(0,'#605568');wash.addColorStop(.6,'#ffefce');wash.addColorStop(1,'#c7d9df');
    c.fillStyle=wash;c.fillRect(0,0,96,128);c.fillStyle='#13294263';c.fillRect(0,0,48,128);
    c.fillStyle='#ffefad73';c.fill(new Path2D('M46 0L48 116L51 0Z'));
    c.strokeStyle='#fff3cf40';c.lineWidth=1.6;
    for(let y=17;y<97;y+=19){c.beginPath();c.moveTo(3,y+23);c.lineTo(48,y);c.lineTo(92,y+29);c.stroke();}
  }));
  // Trailing vines grow from the lip of each planter. Leave space between
  // the smaller leaf pairs at the ends to see the awning through them.
  const creeper=finish('light',canvas(384,512,c=>{
    const blade=new Path2D('M0 0Q-17 1 -16 15L-19 23L-12 22Q-9 33 3 44Q6 31 15 26L12 21L18 18Q13 2 0 0Z');
    const fold=new Path2D('M0 0Q-17 1 -16 15L-19 23L-12 22Q-9 33 3 44L-2 17Z');
    const sprig=(x,y,a,r,color)=>{
      c.save();c.translate(x,y);c.rotate(a);c.scale(r,r);c.fillStyle=color;c.fill(blade);
      c.fillStyle='#0f233e70';c.fill(fold);
      c.strokeStyle='#e0dc9454';c.lineWidth=1.5;c.beginPath();c.moveTo(0,1);c.lineTo(-2,17);c.lineTo(1,31);c.stroke();
      c.restore();
    };
    for(const [x,h] of [[65,293],[111,455],[155,244],[194,315],[236,177],[274,381],[313,231]]){
      const stem=y=>x+13*Math.sin(y*.025+x)+y*.042*Math.cos(x);
      c.strokeStyle='#33463c';c.lineWidth=3;c.beginPath();c.moveTo(x,46);
      for(let y=46;y<h;y+=6)c.lineTo(stem(y),y);c.stroke();
      for(let j=0;j*18<h-43;j++){
        const y=44+j*18,scale=1.11-.64*y/h;
        sprig(stem(y),y,(j%2?1:-1)*(.43+rand()),scale,choose(['#23333e','#355752','#4a6654','#233e43','#64754e']));
      }
    }
    for(let i=0;i<76;i++){
      const y=48+rand()**2*80;
      sprig(51+rand()*275,y,rand()*4-2,.68+rand()*.55,choose(['#172b38','#254245','#314649','#465d4b','#69714e']));
    }
  }));
  function ivy(g,x,y,z,width){
    for(const j of [-1,1]){
      const length=(.63+rand()*.41)*(j===1?1:.64);
      panel(g,x+j*width*.219,y+.045-length/2,z+.072+length*.06,width*.66,length,creeper,
        j===1?'#fff':'#adc6d6',j*.104,-.14);
      // A few leaves arch out over the trough even seen end-on.
      for(let i=0;i<5;i++){
        const a=Math.sin(i*2.4+length*5);
        piece(g,leaf,foliage,x+j*width*(.12+.074*i),y-.045,z-.024,.112,.224+.064*a,.22,
          greens[(i+1+j)%greens.length],-1.43-.46*a,.69*a);
      }
    }
  }
  // Small cut flowers and the pots out on the street share one cupped bloom.
  const cup=new T.PlaneGeometry(2,2,4,4),rim=cup.attributes.position;
  for(let i=0;i<rim.count;i++)rim.setZ(i,.37*(rim.getX(i)**2+rim.getY(i)**2));
  cup.computeVertexNormals();
  const petals=finish('foliage',canvas(128,128,c=>{
    c.translate(64,64);
    const petal=new Path2D('M0 4Q-30 -39 -11 -57Q-4 -62 1 -57C22 -64 26 -29 0 4Z');
    for(let i=0;i<9;i++){
      c.rotate(2.79);c.fillStyle=['#a48a98','#e4c7b0','#fff2d6'][i%3];c.fill(petal);
      c.fillStyle='#743f675c';c.fill(new Path2D('M0 2Q-15 -24 -9 -39L1 -16L7 -46Q14 -13 0 2Z'));
    }
    c.fillStyle='#8b3b2d';c.beginPath();c.arc(0,0,16,0,PI*2);c.fill();
    c.fillStyle='#ffcb54';c.beginPath();c.arc(-2,-3,12,0,PI*2);c.fill();
  }));
  // Match the eight sides of the applied foot and rolled rim.
  const pot=new T.CylinderGeometry(1,.73,1,8,1,true);
  function flowerpot(g,x,z,scale=1){
    shade(g,x,null,z,.64*scale,.58*scale);
    const pt=v(x,0,z).applyMatrix4(g);
    const p=frame(g,x,ground(pt.z)+.094-pt.y,z).scale(v(scale,scale,scale));
    const glaze=choose(['#ae6549','#586671','#6d8581']);
    cyl(p,0,.01,0,.127,.041,glaze);
    piece(p,pot,solid,0,.154,0,.17,.273,.17,glaze);
    cyl(p,0,.275,0,.18,.041,glaze);
    cyl(p,0,.297,0,.181,.012,'#da9c6d');cyl(p,0,.303,0,.16,.008,ink);
    const tint=choose(['#e48b72','#efbd6c','#f5dfbd',null]);
    for(let i=0;i<9;i++){
      const a=i*2.4+x,r=.045+.14*rand(),dx=Math.sin(a)*r,dz=Math.cos(a)*r,h=.29+rand()*.22-r;
      const branch=frame(p,dx*.24,.303,dz*.24);
      rod(branch,[0,0,0],[dx,h,dz],.005,'#45543a');
      piece(branch,leaf,foliage,0,0,0,.118,.235,.17,'#315049',-1.46-r*2,a-.3);
      piece(branch,leaf,foliage,.45*dx,h*.45,.45*dz,.107,.148,.164,choose(greens),-1.8,a+1.08,.37);
      piece(branch,leaf,foliage,.71*dx,h*.71,.71*dz,.086,.132,.124,choose(greens),-2.1,a-.81,-.42);
      if(tint&&i%3)piece(branch,cup,petals,dx,h,dz,.046,.046,.046,tint,-.52-r*3,a*.61,a);
      else piece(branch,leaf,foliage,dx,h,dz,.082,.126,.12,'#6c875d',-2.34,a,.21);
    }
  }
  // A miniature menu at the kerb, hand-painted in chalk on the timber A-frame.
  function sandwichBoard(g,x,z,yaw){
    const pt=v(x,0,z).applyMatrix4(g),a=frame(g,x,ground(pt.z)+.096-pt.y,z,yaw);
    shade(g,x,null,z,.83,.81);
    for(const s of [-1,1])for(const end of [-1,1])box(a,s*.309,.526,end*.134,.058,1.066,.056,pine,timber,-end*.22);
    const front=frame(a,0,.574,.155,0,-.22);
    box(front,0,0,0,.614,.812,.037,'#213539');
    for(const s of [-1,1])box(front,0,s*.401,.028,.699,.059,.06,pine);
    const menu=finish('light',canvas(288,384,(c,w,h)=>{
      c.fillStyle='#1e3031';c.fillRect(0,0,w,h);
      c.textAlign='center';c.font='bold 41px "Yu Mincho",serif';c.fillStyle='#f5d185';c.fillText('本日限定',w/2,68);
      c.strokeStyle='#e6d6b9';c.lineWidth=5;c.beginPath();c.moveTo(24,86);c.lineTo(261,86);c.stroke();
      c.fillStyle='#e9e9ca';c.font='bold 31px "Yu Mincho",serif';c.fillText('クリームソーダ',w/2,134);
      c.fillStyle='#5cb897';c.beginPath();c.moveTo(91,206);c.lineTo(191,206);c.lineTo(169,294);c.lineTo(113,294);c.fill();
      c.strokeStyle='#ffe9c5';c.stroke();c.fillStyle='#ffe9c5';c.beginPath();c.arc(141,195,33,0,PI*2);c.fill();
      c.fillStyle='#fd7854';c.beginPath();c.arc(165,174,12,0,PI*2);c.fill();c.fillStyle='#efdaa6';c.fillText('450 円',w/2,347);
    }));
    panel(front,0,0,.022,.568,.746,menu);
  }
  const crumbs=finish('solid',canvas(256,128,(c,w,h)=>{
    c.fillStyle='#d58132';c.fillRect(0,0,w,h);for(let i=0;i<6700;i++){
      c.fillStyle=choose(['#eea331','#ffcd6a','#aa460e','#ffbd51']);
      const x=rand()*w,y=rand()*h;
      c.fillRect(x,y,1+rand()*6,1+rand()*3);
      c.fillStyle='#ffdb764d';c.fillRect(x,y,4,1);
    }
  }));
  function tray(g,x,y,z,w,d){
    box(g,x,y,z,w,.032,d,'#bb9260',liner);
    for(const a of [-1,1]){
      box(g,x,y+.032,z+a*d/2,w,.056,.018,'#dac39e',solid);
      box(g,x+a*w/2,y+.032,z,.018,.056,d,'#b6a884',solid);
    }
  }
  function tag(g,x,y,z,text){
    const card=frame(g,x,y,z,0,-.09,.054*rand()-.027);
    box(card,0,0,0,.39,.147,.016,'#673c2a');
    panel(card,0,0,.009,.38,.14,printed('ticket',text,'#ffe9bd','#692617',false,false));
    box(card,0,.071,.012,.071,.025,.021,brass,solid);
    box(card,0,.076,.024,.049,.004,.002,cream,light);
  }
  // Project the stock itself: a sloping crate, the glass case, the noren
  // and the row of spines. The visit owns their transparent native buttons.
  const streetSigns={};
  function servingFace(id,face,w,h){
    if(!keepsakes)return;
    streetSigns[id]={
      normal:v(0,0,1).transformDirection(face),
      corners:[[-1,1],[1,1],[1,-1],[-1,-1]].map(([x,y])=>v(x*w/2,y*h/2,0).applyMatrix4(face))
    };
  }
  // Ink cels are fitted into the serving bays, behind the glass and stock.
  // Keep a held pose at street scale. The close-up supplies the next gesture.
  function keeper(g,id,x,y,z,yaw){
    const reader=id==='books',cook=id==='noodles',fujita=id==='stall';
    const coat=fujita?'#ffefca':cook?'#4a506b':reader?'#c4865b':'#f2c365';
    const apron=fujita?'#ac3c2f':cook?'#282537':reader?'#344765':'#1c5755';
    const drawing=canvas(360,440,c=>{
      c.scale(2,2);c.lineJoin='round';c.lineCap='round';c.lineWidth=2.7;c.strokeStyle='#43212d';
      const shape=(d,color,edge=true)=>{
        const p=new Path2D(d);c.fillStyle=color;c.fill(p);if(edge)c.stroke(p);
      };
      const dot=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,PI*2);c.fill();};
      const skin='#ffbd87',hair=reader?'#685462':'#302433';
      shape('M4 202L20 134Q26 117 76 106H108Q157 115 161 133L176 204Z',coat);
      shape('M12 206L36 145L53 173L133 171L147 141L169 209Z','#51263550',false);
      shape('M74 85L70 114L91 141L112 116L105 83Z','#d5865c');
      shape('M73 104L91 135L107 104L122 111L108 143L104 135L91 151L78 134L73 142L58 110Z',coat);
      shape('M33 209L47 113L59 109L56 149H125L122 110L134 114L149 209Z',apron);
      c.save();c.strokeStyle='#ffcf88';c.lineWidth=1.6;c.setLineDash([3,3]);c.stroke(new Path2D('M51 116L48 157H132L128 116'));c.restore();
      c.save();c.translate(90,70);c.rotate(reader?.17:-.055);c.translate(-90,reader?-59:-70);
      shape('M47 85Q30 5 87 13Q151 12 132 90L115 107H63Z',hair);
      shape('M53 64Q38 53 44 76Q47 84 55 84Q62 105 88 114Q109 114 126 84Q144 78 136 63L128 63Q130 29 96 26Q50 25 53 64Z',skin);
      shape('M56 59Q59 98 99 111L88 112Q57 102 53 76Z','#e99269',false);
      if(fujita){
        shape('M51 73L47 31L133 25L129 72L120 47L110 50L112 42Q93 52 63 46L59 71Z',hair);
        shape('M48 39L43 15Q76 1 137 9L132 36Q93 26 48 39Z','#fff3cf');
        shape('M48 36Q90 17 129 30L136 11L132 34Q92 26 48 38Z','#d7aa70',false);
      }else if(cook){
        shape('M50 71L44 34L39 17L59 23L52 10L73 15L93 6L105 17L124 11L136 36L129 74L121 37L60 41Z',hair);
        shape('M45 32Q92 19 135 33L157 27L148 39L162 51L134 45Q92 31 46 46Z','#ba3831');
        shape('M78 88Q90 78 103 87L112 94L90 90L71 94Z',hair);
      }else{
        shape('M49 73Q31 9 89 12Q143 14 130 73Q117 38 93 38Q68 58 52 54Z',hair);
        if(reader)shape('M48 47Q67 9 105 23Q78 16 48 47M106 30Q126 33 132 59Q121 38 106 30','#dfb59e',false);
        else shape('M46 45Q60 -7 120 17Q136 25 133 48Q104 2 46 45Z','#bd4136');
      }
      c.stroke(new Path2D('M63 58Q73 52 80 57M102 57Q111 52 119 58M90 69L87 79L92 80'));
      for(const x of [73,108]){
        if(reader){
          c.stroke(new Path2D(`M${x-7} 73q7 4 14 0`));c.beginPath();c.arc(x,71,13,0,PI*2);c.stroke();
        }else{dot(x,69,4.7,hair);dot(x+1,67,1.5,'#fffae0');}
        dot(x+(x>90?6:-6),82,5,'#ce4a4757');
      }
      if(reader)c.stroke(new Path2D('M86 70H95M85 94Q90 97 96 94'));
      else shape('M80 94Q89 99 102 93Q91 108 80 94Z','#fff2d9');
      c.restore();
      shape('M5 196L43 177L69 190L81 215H19ZM175 196L137 177L113 190L99 215H161Z',coat);
      shape('M33 214L32 201Q63 181 74 191L86 210L82 215ZM147 214L148 201Q117 181 106 191L94 210L98 215Z',skin);
      if(reader){
        shape('M43 160Q70 148 89 163Q117 147 137 158L133 203H47Z','#ffd991');
        shape('M39 161L90 170L141 160L134 201L90 214L46 203Z','#3f5371');
        c.strokeStyle='#cc9c64';c.stroke(new Path2D('M89 170V212M99 179L129 173'));
      }
    });
    panel(g,x,y+.398,z,.68,.83,finish('light',drawing),'#fff',yaw);
  }
  function croquettes(g){
    servingFace('stall',frame(g,-.03,1.426,1.18),1.27,.515);
    box(g,0,.495,.58,3.68,.94,1.12,'#442524');
    for(let i=0;i<32;i++)box(g,i*.114-1.77,.51,1.15,.108,.87,.038,choose(['#562e22','#713d25','#472524']));
    box(g,0,.981,.62,3.8,.095,1.26,'#d18746');
    box(g,0,.917,1.2,3.8,.024,.035,'#ffb960',light);
    for(const y of [.274,.819])box(g,0,y,1.185,3.69,.048,.043,pine);
    for(const x of [-1.756,-.89,0,.89,1.756]){
      box(g,x,.49,1.183,.064,.868,.069,cedar);
      for(const y of [.274,.819])cyl(g,x,y,1.226,.021,.023,brass,solid,PI/2);
    }
    panel(g,-.442,.561,1.21,.764,.33,letter('揚げたて','#923327','#ffdda1'));
    // Brass and glass hot case, two tiers of panko, price cards and a warming strip.
    shade(g,-1.5,1.032,1,.845,.35,.64);
    keeper(g,'stall',-1.56,1.024,.997,.91);
    const hot=frame(g,.12,1.04,.86).scale(v(.77,1,1));
    panel(hot,0,.34,.313,2.427,.657,panes);
    for(const k of [-1,1]){
      for(const z of [-.296,.296])box(hot,k*1.22,.34,z,.035,.68,.032,brass,solid);
      box(hot,0,.69,k*.3,2.48,.047,.044,'#653222');
      box(hot,k*1.22,.69,0,.043,.046,.61,brass,solid);
      panel(hot,k*1.22,.34,0,.586,.652,panes,'#fff',PI/2);
      box(hot,0,.289,k*.289,2.46,.021,.022,'#b06532');
      for(const y of [.02,.29,.672]){
        box(hot,k*1.22,y,.301,.054,.051,.04,'#703722');
        cyl(hot,k*1.22,y,.322,.011,.008,brass,solid,PI/2);
      }
      box(hot,k*.407,.34,-.286,.027,.665,.025,brass,solid);
    }
    box(hot,0,.688,0,2.414,.03,.55,'#7f4c2c');
    box(hot,0,.663,.299,2.432,.01,.031,brass,solid);
    box(hot,0,.65,.068,2.34,.029,.078,'#fff1ad',light);bloom(hot,0,.57,.075,1.95,cream,.313);
    for(let tier=0;tier<2;tier++)for(let i=-1;i<=1;i++){
      const y=.019+tier*.285;tray(hot,i*.782,y,0,.75,.5);
      const batch=i<0?'#ffb883':i===0?'#ffdfa1':'#f0ba82';
      for(let j=0;j<6;j++){
        const x=i*.782+.226*(j%3-1),z=j<3?.104:-.1;
        if(!tier&&i===0&&(j===0||j===3))continue;
        if(!tier&&i===1&&j===2){
          egg(hot,x,y+.101,z,.112,.087,.069,batch,crumbs,-.39,.29);
          egg(hot,x+.016,y+.121,z+.055,.086,.049,.017,'#d6ac71',light,-.39,.29);
          for(const k of [-1,0,1])egg(hot,x+.032*k,y+.117+.014*Math.sin(k*5+3),z+.074-k*.008,.009,.005,.006,k>0?'#b35d29':'#67843d');
          continue;
        }
        egg(hot,x,y+.079+rand()*.012,z,.112+rand()*.009,.064,.087,batch,crumbs,-.13,rand()*.46-.23,rand()*.38-.17);
        if(j<3&&i!==1)for(let k=0;k<3;k++)piece(hot,leaf,foliage,x-.045,y+.137,z+.026,.028,.062,.054,choose(greens),-1.56,k*1.18);
      }
      for(let j=0;j<18;j++)piece(hot,bulb,solid,i*.782+rand()*.665-.335,y+.019,.178+rand()*.058,.006,.004,.005,choose([brass,cedar,cream]));
      tag(hot,i*.782,y+.052,.331,tier?['野菜 120円','コロッケ','カレー 150円'][i+1]:['牛肉 180円','一個 100円','ポテト'][i+1]);
    }
    shade(g,1.4,1.032,.841,.659,.625);
    for(let j=0;j<5;j++){
      cyl(g,1.4,1.049+j*.019,.84,.206,.016,'#d9d3bd');
      cyl(g,1.4,1.055+j*.019,.84,.209,.006,'#294761');
    }
    for(const k of [-1,1]){
      rod(g,[1.51,1.136,.985],[1.29+k*.038,1.148,.71],.013,'#afa691');
      egg(g,1.29+k*.038,1.148,.71,.026,.018,.048,'#998e75');
    }
    for(let i=0;i<3;i++){
      const x=1.15+i*.24;cyl(g,x,1.229,.32,.084,.398,['#7d3122','#555431','#302220'][i]);
      egg(g,x,1.421,.32,.086,.074,.086,'#693421');
      cyl(g,x,1.515,.32,.04,.12,brass);cyl(g,x,1.23,.32,.086,.14,'#ffe4ab');
      panel(g,x,1.23,.409,.093,.119,letter('ソース','#eacf9e','#852517',true,false));
      cyl(g,x,1.571,.32,.05,.046,'#932822');
    }
    steams.push(v(.61,1.65,.53).applyMatrix4(g),v(1.4,1.18,.9).applyMatrix4(g));
  }
  // Shiomi Florist. Work from the far end towards the entrance, whichever
  // side the shop is on. Local +z always points out towards the paving.
  function florist(g){
    const near=Math.sign(v(1,0,0).transformDirection(g).z);
    // Individual ajisai heads have a rounded silhouette in profile. Paint
    // the florets in washes, from a blue-black fringe into the lantern light.
    const crown=cup.clone(),points=crown.attributes.position;
    for(let i=0;i<points.count;i++)points.setZ(i,-.72*(points.getX(i)**2+points.getY(i)**2));
    crown.computeVertexNormals();
    const hydrangea=[['#303052','#4f5b90','#7894bf','#b4cce2','#ffefd4'],
      ['#39263f','#83394e','#c9575b','#ff966d','#ffddaf']].map(tones=>finish('foliage',canvas(256,256,c=>{
      c.translate(128,128);
      const petal=new Path2D('M0 2Q-12 -7 -6 -14L-1 -17Q14 -15 0 2Z');
      c.fillStyle=tones[0];c.beginPath();c.ellipse(0,3,94,83,0,0,PI*2);c.fill();
      for(let i=0;i<125;i++){
        const a=i*2.4+rand()*.13,r=Math.sqrt(1-i/125),y=91*r*Math.sin(a);
        const tone=2.55-y*.019+rand()*1.47-r*1.86,k=.63+rand()*.56;
        c.save();c.translate(103*r*Math.cos(a),y);c.scale(k,k*.91);c.rotate(rand()*PI);
        for(let j=0;j<4;j++){
          c.rotate(PI/2);c.fillStyle=tones[T.MathUtils.clamp(Math.floor(tone-.79*(j%2)),0,4)];c.fill(petal);
        }
        c.fillStyle=tone>2?'#ffd489':'#514358';c.fillRect(-2,-2,5,5);c.restore();
      }
    })));
    // Inverted cedar boxes lift the long stems above the low cutting bench.
    const bench=.35;
    box(g,0,.061,.71,3.56,.47,1.04,'#4a2d29');
    box(g,0,bench-.028,.71,3.64,.056,1.11,pine);
    for(let i=-1;i<=1;i++){
      box(g,0,.179+i*.084,1.24,3.54,.069,.028,cedar);
      shade(g,1.16*i,null,1.16,.78,1.91,.62);
    }
    function stand(x,w,top){
      const h=top-bench;
      box(g,x*near,bench+h/2-.019,.449,w,h-.038,.45,'#5c3528');
      box(g,x*near,top-.022,.449,w+.048,.044,.514,pine);
      for(const s of [-1,1])box(g,x*near+s*(w/2-.044),bench+h/2-.019,.682,.066,h-.038,.032,cedar);
      return top;
    }
    const far=stand(-1.15,1.16,.66),middle=stand(-.148,.66,.795),end=stand(1.012,1.391,.579);
    const blue={bunch:hydrangea[0]},rose={bunch:hydrangea[1]},snow={tint:'#fff1cd',spray:true},gold={tint:'#ffba46'};
    function pail(x,y,z,height,reach,{bunch,tint='#fff',spray},enamel){
      const p=frame(g,x*near,y,z,near*.58),radius=.097+height*.19;
      shade(p,0,.003,0,.47,.421);
      piece(p,pot,solid,0,height/2,0,radius,height,radius,enamel);
      cyl(p,0,.014,0,radius*.795,.028,'#434046');
      cyl(p,0,height-.014,0,radius+.009,.026,'#c9ab77');
      cyl(p,0,height,0,radius*.947,.009,'#1d2932');
      // Wire bail draped against the enamel.
      let last=[radius,height-.019,0];
      for(let j=1;j<=6;j++){
        const a=PI*j/6,pt=[radius*Math.cos(a),height-.019-.117*Math.sin(a),radius*Math.sin(a)];
        rod(p,last,pt,.005,'#ac8853');last=pt;
      }
      for(let i=0;i<7;i++){
        const a=i*2.4+x*2.7,r=.062+rand()*.163,k=rand();
        const dx=near*r*Math.sin(a),dz=r*Math.cos(a),h=reach*(.89+k*.45-r*1.41);
        const twig=frame(p,.23*dx,height,.23*dz);
        rod(twig,[0,0,0],[dx,h,dz],.0058,'#526243');
        piece(twig,leaf,foliage,0,0,0,.152,.252,.215,'#34534c',-1.39-k*.69,near*a);
        piece(twig,leaf,foliage,.45*dx,.45*h,.45*dz,bunch?.173:.097,.191,.184,greens[i%greens.length],-1.81,near*(a+1),.29);
        piece(twig,leaf,foliage,.71*dx,.71*h,.71*dz,bunch?.136:.079,.157,.13,greens[(i+2)%greens.length],-2.09,near*(a-.92),-.37);
        const size=(bunch?.129:.074)*(.75+k*.44);
        if(bunch&&i>3)piece(twig,leaf,foliage,dx,h,dz,.146,.178,.16,'#617b50',-1.99,near*a);
        else piece(twig,bunch?crown:cup,bunch||petals,dx,h,dz,size,size,size,tint,-.23-k*.61,.34*near+dx*4,.28*Math.sin(a));
        if(spray){
          const bud=[dx*.84-.066*near,h*.88,dz*.84+.047];
          rod(twig,[dx*.62,h*.62,dz*.62],bud,.0035,'#627147');
          piece(twig,cup,petals,...bud,.033,.033,.033,tint,-.81,a);
        }
      }
    }
    const teal='#386060',tin='#839391',indigo='#364762';
    pail(-1.53,far,.42,.36,.46,blue,teal);
    pail(-.929,far,.487,.244,.388,gold,tin);
    pail(-.164,middle,.41,.331,.472,snow,indigo);
    pail(.681,end,.497,.298,.379,rose,teal);
    pail(1.378,end,.395,.426,.455,gold,indigo);
    pail(-1.341,bench,.949,.241,.302,snow,tin);
    pail(-.825,bench,1.046,.327,.312,rose,indigo);
    pail(.139,bench,.907,.382,.365,blue,teal);
    pail(1.291,bench,1.002,.285,.363,blue,tin);

    // A fresh cutting, laid down at the open end of the bench.
    const cutting=frame(g,1.548*near,bench,.86,near*.46);
    shade(cutting,0,.002,.141,.173,.394,.49);
    rod(cutting,[0,.009,0],[0,.022,.267],.005,'#597044');
    piece(cutting,leaf,foliage,0,.014,.087,.079,.135,.083,'#789458',-1.55,-.74);
    piece(cutting,cup,petals,0,.022,.267,.068,.068,.068,gold.tint,-1.29,.38);
    const ticket=finish('light',canvas(256,112,c=>{
      c.fillStyle='#f3d19d';c.fillRect(0,0,256,112);
      c.lineWidth=3;c.strokeStyle='#ad492b';c.strokeRect(7,7,242,98);
      c.fillStyle='#592d24';c.font='bold 52px "Yu Mincho",serif';c.fillText('一束 500円',16,78,222);
    }));
    const card=frame(g,.787*near,bench,1.085,near*.57);
    shade(card,0,.003,0,.385,.212,.6);
    box(card,0,.023,0,.252,.046,.079,cedar);
    panel(card,0,.1,0,.312,.137,ticket,'#e4c6aa',0,-.21);
    box(card,0,.044,.024,.093,.016,.021,brass,solid);
    bloom(g,1.49*near,1.38,.811,1.294,'#ffb55a',.26);
  }
  function produce(g){
    servingFace('fruit',frame(g,.53,.952,.958,0,.32-PI/2),1.16,.84);
    keeper(g,'fruit',1.06,.923,.41,-.78);
    for(let i=-2;i<=2;i++){
      const x=i*.745,crate=frame(g,x,.54,.82,0,.32);
      box(g,x,.36,.82,.726,.69,.76,cedar);
      for(let j=0;j<5;j++)box(g,x,.144+j*.1,1.21,.73,.087,.026,pine);
      box(crate,0,.235,0,.72,.14,1.03,'#7a3917');
      for(const sign of [-1,1]){
        box(crate,sign*.35,.3,0,.033,.25,1.04,pine);
        box(crate,0,.288,sign*.51,.73,.2,.034,'#d39451');
      }
      for(let j=0;j<28;j++){
        const a=(j%4-1.5)*.162+rand()*.031,z=(Math.floor(j/4)-3)*.14,h=.363+rand()*.017;
        const c=i===-2?'#aabb48':i===2?'#cb3728':i===1?'#ffbd31':choose(['#ff8712','#ff9a1a','#ef6e09']);
        const radius=.075+rand()*.013;
        if(i===0&&(j===20||j===21)){
          if(j===21){
            shade(crate,a-.094,.308,z,.313,.154);
            cyl(crate,a-.094,.317,z,.134,.019,'#b2c2bd');
            cyl(crate,a-.094,.325,z,.138,.007,'#264c65');
            for(const k of [-1,1])egg(crate,a-.094+k*.047,.351,z,.033,.029,.067,'#ffd16e',light,.07,k*.22);
          }
          continue;
        }
        egg(crate,a,h,z,radius,i===-2?.094:.075,radius,c,citrus);
        const top=h+(i===-2?.094:.075);
        if(i===0&&j===23)piece(crate,leaf,foliage,a,top,z,.09,.206,.08,'#539453',-1.89,1.12,.23);
        piece(crate,bulb,solid,a,top,z,.013,.008,.012,'#697228');
        if((i*2+j*13)%5<2)piece(crate,leaf,foliage,a,top,z,.045,.071,.047,choose(greens),-1.82,rand()*PI*2,.18);
      }
      box(g,x,1.076,.43,.023,.39,.023,cedar);
      tag(g,x,1.213,.44,['梨','みかん','二個 150円','ゆず','りんご'][i+2]);
    }
    // Three shelves of preserves and paper-wrapped gifts behind the fruit.
    for(let j=0;j<3;j++){
      box(g,0,1+j*.32,.05,3.54,.048,.4,cedar);
      for(let i=0;i<17;i++){
        const x=(i-8)*.2,y=1.027+j*.32;
        if((j===1&&i>=9&&i<=13)||(j===2&&i<=7)){
          if(i%2===0)continue;
          box(g,x-.078,y+.113,.07,.354,.224,.272,['#4a7971','#cb7132','#782d21'][i%3]);
          box(g,x-.078,y+.186,.07,.358,.016,.278,cream);
          box(g,x-.078,y+.113,.07,.039,.233,.282,'#eac084');
          continue;
        }
        const size=.136+rand()*.065;
        cyl(g,x,y+size*.5,.09,.071,size,choose(['#a14c12','#bb7821','#6d5e24']));
        cyl(g,x,y+size*.55,.09,.072,.09,'#ffdfa4');cyl(g,x,y+size+.012,.09,.077,.03,i%3?brass:'#802d23');
        panel(g,x,y+size*.55,.164,.09,.069,letter(i%2?'ゆず':'梅蜜','#f2dca7','#703022',false,false));
      }
    }
  }
  function ramen(g){
    servingFace('noodles',frame(g,.12,2.222,1.13),1.19,.374);
    keeper(g,'noodles',1.28,1.12,.257,-.87);
    box(g,0,.55,.55,3.8,1.1,.83,cedar);box(g,0,1.12,.55,3.96,.09,1.03,pine);
    for(let j=-18;j<=18;j++)box(g,j*.101,.562,.97,.082,.927,.044,j%3?cedar:'#613627');
    for(const y of [.191,.977])box(g,0,y,.984,3.788,.074,.069,'#885339');
    for(const s of [-1,1]){
      const x=s*.578;
      shade(g,x,1.169,.54,.649,.438);
      box(g,x,1.196,.52,.516,.052,.287,'#69221a');
      cyl(g,x+.127,1.315,.536,.081,.19,'#57482a');
      cyl(g,x+.127,1.413,.536,.084,.023,brass);
      for(let j=0;j<13;j++)cyl(g,x+.126+.048*Math.sin(j*2.4),1.478,.54+.049*Math.cos(j*2.4),.007,.25+rand()*.068,'#eac082',solid,rand()*.19-.1,rand()*.18-.09);
      for(const k of [0,1]){
        const u=x-.158+k*.126;
        cyl(g,u,1.299,.524,.049,.153,k?'#ba3526':'#64321e');
        cyl(g,u,1.31,.524,.051,.052,'#eec67c');
        cyl(g,u,1.393,.524,.04,.035,ink);
      }
    }
    for(let i=-1;i<=1;i++){
      const x=i*1.15,seat=frame(g,i===0?.147:0,0,i===0?.122:0);
      shade(seat,x,null,1.37,.726,.766);shade(g,x,1.169,.77,.594,.49);
      const foot=-slope*x-.029;cyl(seat,x,.329+foot/2,1.37,.057,.656-foot,ink);cyl(seat,x,.665,1.37,.238,.11,'#9a2a1e');
      cyl(seat,x,foot,1.37,.182,.078,ink);egg(g,x,1.26,.77,.188,.11,.188,'#dad1af');
      cyl(g,x,1.327,.77,.163,.04,'#ab511d');
      cyl(g,x,1.321,.77,.18,.053,'#e5d9b9');
      for(const y of [1.295,1.319,1.345])piece(g,torus,solid,x,y,.77,.18,.18,.127,y===1.319?'#225569':'#f4d698',PI/2);
      cyl(g,x,1.348,.77,.169,.009,'#8b421b');
      box(g,x+(i===0?.096:-.069),1.399,.675,.125,.134,.007,'#283026',solid,-.32,i===0?-.62:.11,i===0?-.13:.23);
      egg(g,x+.062,1.354,.814,.048,.019,.059,cream);egg(g,x+.062,1.371,.814,.032,.009,.034,'#ffa735');
      for(const y of [.606,.689])cyl(seat,x,y,1.37,.24,.011,y>.65?'#f06832':'#5a3122');
      piece(seat,torus,solid,x,.265,1.37,.167,.167,.27,brass,PI/2);
      for(const dir of [-1,1])rod(seat,[x,.27,1.37],[x+dir*.167,.27,1.37],.009,brass);
      for(let j=0;j<5;j++)egg(g,x+rand()*.15-.085,1.342,.77+rand()*.14-.07,.054,.029,.05,choose(['#719440','#ede5ae','#b67644']));
      if(i!==0)for(const a of [0,.027])rod(g,[x-.21,1.368,.896+a],[x+.206,1.368,.773+a],.008,'#e9ae62');
      if(i===1)steams.push(v(x,1.36,.78).applyMatrix4(g));
    }
    for(let j=0;j<8;j++)panel(g,(j-3.5)*.35-.27,1.69,.076,.244,.62,letter(['中華そば','麦酒','日本酒','焼豚','餃子','味玉','塩そば','替玉'][j],'#ffe0a6','#4a2c25',true));
  }
  function awning(g,color,name,curtain){
    const roof=frame(g,0,2.97,0,0,.264);
    box(roof,0,0,.72,4.76,.08,1.54,color);
    for(let i=-10;i<=10;i++){
      const c=!curtain&&i%2?'#ffdaa0':color;
      box(roof,i*.226,.046,.73,.223,.024,1.49,c,solid);
      box(g,i*.226,2.486,1.421,.223,.192,.046,c,solid);
      if(!curtain)egg(g,i*.226,2.4,1.421,.112,.083,.024,c);
    }
    for(const a of [-2.24,2.24])rod(g,[a,1.94,0],[a,2.55,1.4],.02,ink);
    rod(g,[-2.32,2.389,1.444],[2.32,2.389,1.444],.011,'#deb67f');
    if(curtain){
      const n=name.length,wide=Math.min(.61,3.39/n);
      rod(g,[-2.13,2.43,1.107],[2.13,2.43,1.107],.024,pine);
      for(let j=0;j<n;j++){
        const x=(j-(n-1)/2)*wide-(name==='コロッケ'?.403:0);
        const lift=j===n-1;
        const y=2.159+rand()*.036+(lift?.038:0);
        panel(g,x,y,lift?1.179:1.124,wide-.013,lift?.496:.551,printed('cloth',name[j],color,'#ffdfad',false,false),'#fff',rand()*.134-.067,lift?-.22:-rand()*.11);
        for(const s of [-1,1])box(g,x+s*wide*.35,2.419,1.123,.056,.103,.033,color);
      }
    }
  }
  function shop(s,j){
    const z=bay(j);
    const g=frame(W,s*3.43,ground(z)+.13,z,-s*PI/2);
    const hero=j===0||keepsakes&&j===-2, noodles=j===1&&s===-1;
    const flowers=keepsakes&&j===-2&&s===1, dyeHouse=keepsakes&&j===0&&s===-1;
    const produceStand=hero&&s<0&&!dyeHouse, butcher=hero&&s>0&&!flowers, bookshop=j===2&&s<0;
    const dealer=keepsakes&&(produceStand?'fruit':butcher?'stall':noodles?'noodles':bookshop?'books':null);
    const names=s>0?['梅の湯','寿司','潮見生花','時計店','コロッケ','茶房','鮮魚店','酒処']:
      ['南洋堂','薬局','山田青果','和菓子','藍染','らあめん','古本屋','喫茶店'];
    const name=!keepsakes&&j===-1?(s>0?'肉屋':'花屋'):!keepsakes&&j===0&&s<0?'山田青果':names[j+4];
    const color=(s>0?['#364e5f','#9b4931','#92322a','#6d2535','#992523','#31625b','#354968','#852620']:
      ['#8f3d28','#31625b','#b5382b','#b34d44',arcade?'#b5382b':'#2c655c','#a7291d','#315768','#893e26'])[j+4];
    const h=5.76+rand()*.97, plaster=choose(['#7c6960','#ae896c','#73645d','#486969','#ac947f']);
    box(g,0,h/2-1,-2.63,4.85,h+2,4.1,plaster);
    box(g,0,(h+2.63)/2,-.25,4.85,h-2.63,.6,plaster);
    box(g,0,-.117,-.068,4.849,.352,.855,'#463838');
    
    panel(g,0,1.52,-.46,4.53,2.46,shopLight,hero?'#ffead7':j===2?'#71b5d5':'#efddc3');
    for(const a of [-1,1]){
      box(g,2.29*a,h*.5,0,.225,h,.27,'#472e2b');
      box(g,2.2*a,1.39,-.17,.23,2.79,.81,cedar);
      cyl(g,2.375*a,h*.48,.21,.056,h,'#38404a');
      for(let y=1;y<h;y+=1.16)cyl(g,2.375*a,y,.21,.063,.042,'#ab8961');
    }
    for(let i=-6;i<=6;i++)box(g,i*.35,1.41,-.38,i%3?.036:.084,2.7,.075,cedar);
    for(const y of [.73,1.83,2.37])box(g,0,y,-.33,4.5,.069,.05,cedar);
    if(!hero&&!noodles){
      for(let i=-3;i<=3;i++)box(g,i*.61,1.36,0,.057,2.7,.119,'#62351d');
      for(const y of [.62,2.09])box(g,0,y,.02,4.4,.085,.11,cedar);
      box(g,0,.325,.02,4.5,.65,.076,'#442622');
      for(let i=-16;i<=16;i++)box(g,i*.131,.325,.082,.03,.61,.024,pine);
    }
    serving=dealer;
    box(g,0,3.295,.075,4.88,.666,.137,'#432821');
    panel(g,0,3.31,.155,3.55,.536,letter(butcher?'お肉の藤田':produceStand?'山田青果店':name,'#f4d29c','#471f19'));
    serving=null;
    box(g,0,3.71,.118,4.97,.219,.43,ink);
    for(const a of [-1,1]){
      box(g,1.61*a,3.675,.407,.054,.055,.57,ink);
      cyl(g,1.61*a,3.589,.668,.116,.131,'#2e4a49');
      cyl(g,1.61*a,3.519,.668,.093,.019,cream,light);
      bloom(g,1.61*a,3.489,.668,.97,'#ffbd65',.43);
    }
    const dark=rand()>.56;
    panel(g,0,4.71,.104,3.99,1.52,upstairs,dark?'#386182':'#d1b8a3');
    for(let i=-9;i<=9;i++)box(g,.223*i,4.71,.161,i%3?.032:.087,1.58,.076,'#382624');
    for(const y of [3.93,4.48,5.22,5.49])box(g,0,y,.162,4.14,.067,.08,'#462824');
    if((j+s)%3||j===1){
      box(g,0,3.878,.349,4.31,.089,.796,'#382c2b');
      box(g,0,4.425,.697,4.34,.087,.089,cedar);
      for(let i=-12;i<=12;i++)box(g,i*.172,4.14,.697,.044,.537,.044,'#492f23');
      if(j>=0){
        box(g,-s,4.453,.831,1.76,.239,.286,cedar);
        ivy(g,-s,4.61,.949,1.69);
      }
    }
    box(g,0,h,.163,5.02,.198,1.39,'#252736',solid,.26);
    for(let i=-11;i<=11;i++)box(g,i*.21,h-.21,.33,.091,.108,1.11,'#68412f',timber,.26);
    serving=dealer;
    awning(g,color,name,noodles||hero&&s>0||j===3);
    serving=null;
    if(hero&&s<0||j===1&&s>0||j===3||keepsakes&&j===-1&&s>0){
      const u=hero?-.57:s*1.67;
      box(g,u,2.622,1.341,1.18,.166,.27,'#886343');
      ivy(g,u,2.774,1.484,1.22);
    }
    if(hero&&s>0||noodles){
      // A brass bell with a paper tail under the noren.
      const u=hero?-1.237:1.43;
      cyl(g,u,2.305,1.442,.008,.244,ink);
      egg(g,u,2.153,1.442,.081,.095,.08,'#6bb6b4');
      cyl(g,u,2.106,1.442,.089,.014,brass);
      cyl(g,u,2.01,1.442,.005,.183,ink);
      box(g,u,1.866,1.469,.068,.238,.005,'#e3c79a',solid,-.22,.74,.077);
    }
    serving=dealer;
    // Skirting runs down to the inclined flags under the level counters.
    if(keepsakes&&(hero||noodles)){
      const front=flowers?1.253:dyeHouse?.89:noodles?.956:s>0?1.128:1.19;
      box(g,0,-.054,front-.467,3.636,.335,.924,'#442829');
      shade(g,0,null,front,.591,4.54,.64);
    }
    if(flowers)florist(g);
    else if(dyeHouse){
      // A quiet indigo dyer's across from the hot case. Bolts of fabric
      // below the half-drawn bamboo blind leave the light with Fujita.
      const deep=['#223650','#3a5684','#2b5861','#536284'];
      // Resist-dyed waves on the bolts and a pair of samples over the blind.
      const indigo=finish('cloth',canvas(384,384,(c,w,h)=>{
        c.fillStyle='#4b6696';c.fillRect(0,0,w,h);
        c.strokeStyle='#dbdccb99';c.lineWidth=2.5;
        for(let row=0;row<=12;row++)for(let x=(row%2)*48-96;x<=w;x+=96){
          const y=row*32+32;
          for(let r=46;r>2;r-=11){
            c.beginPath();c.arc(x,y,r,PI,2*PI);c.fill();c.stroke();
          }
        }
        for(const y of [4,12,h-14,h-7]){c.fillStyle='#efdbac';c.fillRect(0,y,w,3);}
      }));
      rod(g,[-1.06,2.447,.308],[1.06,2.447,.308],.022,pine);
      for(const s of [-1,1]){
        const x=s*.428;
        rod(g,[s*.92,2.439,.32],[s*.92,2.475,.025],.026,ink);
        panel(g,x,1.985,.348,.837,.937,indigo,s<0?'#dbe8ec':'#87b9df',-.032*s,-.067);
      }
      box(g,0,.441,.416,3.91,.93,.95,'#4b2924');
      box(g,0,.93,.448,4.05,.072,1.07,'#946046');
      for(let i=-15;i<=15;i++)box(g,i*.123,.474,.918,.067,.84,.035,cedar);
      for(let j=0;j<16;j++)box(g,0,2.46-.059*j,.133,3.98,.05,.039,'#aa7650');
      for(const x of [-1.74,-.5,.62,1.74])cyl(g,x,2,.162,.011,1.01,ink);
      for(let i=-5;i<=5;i++){
        const x=i*.322,h=.48+.114*Math.cos(i*2.61);
        shade(g,x,.97,.64,.42,.45);
        cyl(g,x,.967+h*.5,.64,.156,h,i%3?deep[(i+5)%4]:'#b4c7d1',i%3?solid:indigo);
        cyl(g,x,.967+h,.64,.123,.012,'#ac9481');
        cyl(g,x,.977+h,.64,.066,.014,ink);
        cyl(g,x,1.193,.64,.158,.057,'#c6b497');
        cyl(g,x,1.195,.64,.16,.008,'#9b693e');
      }
    }else if(butcher)croquettes(g);
    else if(produceStand)produce(g);
    if(noodles)ramen(g);
    const bladeX=-s*(s===1?1.47:1.99),bladeY=3.37+(s===1?-.124:.08),depth=hero?(s>0?1.58:1.221):.93;
    const blue=s<0&&hero||s>0&&j===2;
    box(g,bladeX,bladeY,depth,.16,1.63,.631,ink);
    panel(g,bladeX+s*.086,bladeY,depth,.566,1.55,printed('plaque',name,blue?'#234a56':'#ffdc90',blue?'#ffdf96':'#451d16',true),'#fff',s*PI/2);
    box(g,bladeX,bladeY+.87,depth*.5+.15,.094,.092,depth+.39,ink);
    serving=null;
    bloom(g,bladeX,bladeY,depth+.31,2.21,blue?'#74c7e2':'#ffac4a',blue?.159:.31);
    for(const a of [-1,1]) {
      if(hero&&(keepsakes?dealer:s===side)&&a===s)lantern(g,a*1.667,2.042,1.37,.213,'#ff8b39');
      else if(hero&&s===1&&a===-1)lantern(g,-1.935,1.908,1.427,.229,'#ff5327');
      else if(j!==1||noodles)lantern(g,a*1.868,2.016,1.31,hero||noodles?.192:.158,hero||j===2?'#ffba55':'#ff6c38');
      if(hero||noodles)flowerpot(g,a*2.05,1.058,.84+rand()*.32);
    }
    if(j===1&&s===1){
      bicycle(g,.19,1.117);
      sandwichBoard(g,1.423,1.342,1.083);
    }
    serving=dealer;
    if(bookshop){
      servingFace('books',frame(g,.232,.894,.91),1.449,.46);
      keeper(g,'books',.64,.912,.426,-.77);
      // Old books from the secondhand shop, stacked on a trestle table.
      for(const a of [-1,1]){
        const drop=keepsakes?.116:0;
        box(g,a*.77,.324-drop/2,.579,.093,.658+drop,.77,cedar);
        if(keepsakes)shade(g,a*.77,null,.579,1.14,.34,.71);
      }
      box(g,0,.672,.579,2.085,.093,.887,pine);
      for(let i=-9;i<=9;i++){
        if(i===-3||i===1||i>5)continue;
        const h=.18+rand()*.165,tilt=i===-4||i===0?-.27:0;
        const spine=frame(g,.106*i,.716,.73+rand()*.044,0,0,tilt);
        box(spine,0,h/2,0,.082,h,.265,choose(['#892e30','#354760','#6d877a','#dc955f']));
        box(spine,0,h,0,.065,.002,.244,'#d4b581');
        if(i%3)box(spine,0,h*.73,.134,.065,.054,.005,i%2?brass:'#e1d1b9');
        if(i%2)box(spine,0,.035,.134,.074,.009,.005,brass);
      }
      // Faded lighthouse photograph, propped face out on the trestle.
      const cover=finish('light',canvas(256,320,(c,w,h)=>{
        c.fillStyle='#415771';c.fillRect(0,0,w,h);c.fillStyle='#edd5a5';c.fillRect(17,18,222,274);
        c.fillStyle='#d69877';c.fillRect(25,26,206,230);
        c.fillStyle='#ffe5a4';c.beginPath();c.arc(86,81,32,0,2*PI);c.fill();
        c.fillStyle='#73657c';c.fill(new Path2D('M25 146L59 97L117 158L195 85L231 128V208H25Z'));
        c.fillStyle='#39687a';c.fillRect(25,174,206,82);
        c.fillStyle='#ffe1b0';c.fill(new Path2D('M133 182L144 81H173L181 182ZM45 211H137L112 219H51Z'));
        c.fillStyle='#9d4639';c.fill(new Path2D('M132 82L159 56L181 82ZM140 111H176V127H140Z'));
        c.fillStyle='#392836';c.fillRect(149,84,18,17);c.fillRect(120,178,79,10);
        c.fillStyle='#705044';c.font='bold 26px serif';c.fillText('潮見の港',73,285);
      }));
      const album=frame(g,.82,.903,.875,-.74,-.14);
      box(album,0,0,0,.288,.365,.046,'#435c73');panel(album,0,0,.024,.289,.363,cover);
    }
    if(j===2){
      const flag=frame(g,s*(s<0?1.45:.77),0,1.208,s*.85);
      shade(flag,-.344,null,0,.627,.627);
      cyl(flag,-.344,1.19,0,.016,2.38,brass);cyl(flag,-.344,.086,0,.166,.17,'#655553');
      panel(flag,0,1.558,0,.655,1.541,letter(s===1?'大漁市':'古本市',color,'#ffe3b0',true));
    }
    serving=null;
    bloom(g,0,1.69,1.057,4.97,'#ff952b',.2);
    bloom(g,0,.43,1.398,2.57,'#ffa340',.095);
    if(j>=1&&!noodles)flowerpot(g,s*1.9,.829,1.2);
    if(j===3||j===1&&s>0)flowerpot(g,-s*1.79,1.121,1.51);
  }
  for(const s of [-1,1])for(let j=keepsakes?-4:-1;j<=3;j++)shop(s,j);
  const paving=frame(W,0,0,0,0,-grade);
  if(mementos){
    // Use the very same slope as the tiles, including the little contact
    // shadows built into the book, the tripod and the two cloth companions.
    const scale=.39+.161*portrait;
    const rest=frame(paving,1.38-.585*portrait,0,fruitZ+.78+1.78*portrait,-.22);
    rest.scale(v(scale,scale,scale)).decompose(mementos.position,mementos.quaternion,mementos.scale);
    shade(rest,-.16,.004,.055,3.12,1.08,.42);
    for(const x of [.45,.95])shade(rest,x,.006,.042,.496,.453,.84);
    // The street shaders already paint their own pools of light. Let the
    // same paper lantern cast a warm glint on the brass and a rim on cloth.
    const spill=new T.PointLight('#ffce88',6.4,5.9,2);
    spill.position.set(2.12,ground(fruitZ)+2.146,fruitZ+1.868);
    scene.add(spill);
    scene.add(mementos);
  }
  // The shop cat sits on the dry lip beside the first stool, not in the path.
  if(shopCat){
    const cat=frame(paving,-1.977,.096,-5.962,.55),fur='#ffae56',bib='#fff1cb';
    const head=frame(cat,0,.335,.04,.51,-.14,-.14);
    const ear=new T.ConeGeometry(1,1,5);
    shade(paving,-1.932,null,-5.962,.68,.55);
    egg(cat,0,.161,-.04,.12,.169,.143,fur);
    egg(cat,0,.199,.028,.081,.128,.099,bib);
    egg(head,0,.006,0,.125,.111,.118,fur);
    bloom(cat,-.04,.44,.091,.774,'#ffae54',.245);
    for(const s of [-1,1]){
      piece(head,ear,solid,.078*s,.109,.001,.054,.114,.039,fur,0,0,-s*.27);
      egg(head,s*.055,.023,.1,.017,.022,.012,ink);
      egg(head,s*.053,.03,.111,.005,.005,.003,cream,light);
      egg(head,s*.03,-.016,.107,.042,.027,.019,bib);
      egg(cat,s*.052,.092,.085,.034,.089,.041,fur);
      egg(cat,s*.057,.029,.102,.035,.028,.054,bib);
    }
    egg(head,0,-.001,.13,.014,.011,.009,'#54232a');
    cyl(cat,0,.259,0,.11,.024,'#b72e26');egg(cat,0,.244,.13,.02,.02,.019,brass);
    for(let i=0;i<=18;i++){
      const a=.211*i,r=.184-.004*i;
      egg(cat,-.173+r*Math.cos(a),.041+Math.max(0,i-11)*.027,-.089+r*Math.sin(a),.042,.035,.043,i>16?bib:i%5?fur:'#a3562e');
    }
  }else shade(paving,-2.066,null,-5.962,.53,.56);
  // Cast-iron municipal covers with a seigaiha pattern and raised rim.
  const drain=finish('light',canvas(384,384,(c,w,h)=>{
    c.translate(w/2,h/2);c.beginPath();c.arc(0,0,191,0,2*PI);c.clip();
    c.fillStyle='#202636';c.fillRect(-192,-192,w,h);
    c.strokeStyle='#9ba8bb';c.lineWidth=3;
    for(let j=-6;j<=7;j++)for(let i=-4;i<=4;i++){
      const x=i*62+(j%2)*31,y=j*31;
      for(let r=39;r>=9;r-=10){c.beginPath();c.arc(x,y,r,PI,PI*2);c.fill();c.stroke();}
    }
    for(const [r,b,col] of [[168,46,'#232531'],[181,6,'#c0bec6'],[149,4,'#ad8f6a'],[49,7,'#d1ac78']]){
      c.strokeStyle=col;c.lineWidth=b;c.beginPath();c.arc(0,0,r,0,2*PI);if(r===49)c.fill();c.stroke();
    }
    c.fillStyle='#e8cb95';c.textAlign='center';c.font='bold 62px "Yu Mincho",serif';c.fillText('潮',0,22);
  }));
  for(const [x,z] of [[-.44,-4.48],[.516,-14.73]])panel(paving,x,.005,z,.814,.814,drain,'#8890aa',0,-PI/2);
  for(let i=0;i<88;i++){
    const x=(i%2?1:-1)*(1.782-.92*rand()**2),z=-2-rand()*17;
    piece(paving,leaf,foliage,x,.012,z,.045,.068,.028,choose(['#c99047','#8f6323','#ac8945','#617539']),PI/2,rand()*PI*2);
  }
  for(const s of [-1,1]){
    const end=keepsakes?rear:2.97, mid=keepsakes?(end-20.17)/2:-8.6, length=keepsakes?end+20.17:23.14;
    box(paving,s*2.84,-.065,mid,1.82,.319,length,'#665956',plank);
    for(let i=keepsakes?-20:0;i<29;i++)box(paving,s*1.931,.047,2.45-i*.8,.102,.15,.789,'#977968',solid);
    box(paving,s*1.814,.006,mid,.036,.015,length+.03,'#ca9b65',solid);
    for(let j=0;j<5;j++){
      const z=-1.34-j*4.566;
      box(paving,s*1.704,.011,z,.249,.014,.508,'#171c2a',solid);
      for(let i=-5;i<=5;i++)box(paving,s*1.704,.021,z+i*.046,.235,.014,.019,'#716d67',solid);
    }
  }
  // The glass ends in a double rib above the first rain gutter. Run both
  // the glazing and its ironwork in the same frame as the sloped paving.
  if(arcade||keepsakes){
    const crown=keepsakes?.506:.69;
    const arch=(a,r=3.24)=>[Math.sin(a)*r,4.156+Math.cos(a)*r*crown];
    const glass=finish('light',canvas(512,1024,(c,w,h)=>{
      const grad=c.createLinearGradient(0,0,w,0);
      ['#3b5b72','#558798','#74b2c4','#a6cbd6','#8abbcf','#6593a1','#426574'].forEach((color,i)=>grad.addColorStop(i/6,color));
      c.fillStyle=grad;c.fillRect(0,0,w,h);
      // Condensation gathers along the crown. A few clear tracks run downhill.
      for(let i=0;i<55;i++){
        const y=rand()*h;
        c.fillStyle=i%4?'#ecfff91c':'#748ea21a';
        c.beginPath();c.ellipse(241+rand()*20,y,24+rand()*12,48+rand()*100,.06,0,PI*2);c.fill();
      }
      for(let i=0;i<310;i++){
        const x=rand()*w,y=rand()*h,d=(x>w/2?1:-1)*(8+rand()*31);
        c.strokeStyle=i%3?'#ebfff432':'#2449682a';c.lineWidth=.6+rand()*1.4;
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+d*.4,y+2,x+d,y-1);c.stroke();
      }
      c.fillStyle='#073e51';for(let i=0;i<=10;i++)c.fillRect(w*i/10-1.75,0,3.5,h);
      for(let i=0;i<=22;i++)c.fillRect(0,h*i/22-2,w,4);
      c.fillStyle='#e6fff92b';for(let i=0;i<8000;i++)c.fillRect(rand()*w,rand()*h,rand()*1.5,rand()*4);
    }));
    const center=keepsakes?(rear+roofEdge)/2:-7.33, length=keepsakes?rear-roofEdge:24.81;
    const roof=new T.CylinderGeometry(1,1,1,32,1,true,-PI/2,PI),archFrame=frame(paving,0,4.156,center,0,-PI/2);
    piece(archFrame,roof,glass,0,0,0,3.245,length,keepsakes?1.66:2.264,'#fff');
    if(fittings)fittings.roof=glass;
    for(let i=0;i<7;i++){
      const z=keepsakes?roofEdge+i*length/6:4.86-i*4.1;
      for(let j=0;j<16;j++){
        const a=arch(PI*(j/16-.5),3.172),b=arch(PI*((j+1)/16-.5),3.172);
        rod(paving,[...a,z],[...b,z],.159,'#20515b',solid,cube);
      }
      for(const s of [-1,1]){
        box(paving,s*3.59,2.19,z,.154,4.21,.188,'#246572',solid);
        rod(paving,[s*3.17,3.91,z],[s*2.365,keepsakes?5.19:5.55,z],.105,'#325757',solid,cube);
      }
    }
    for(const a of [-.98,-.44,0,.44,.98]){
      const [x,y]=arch(a,3.186);
      box(paving,x,y,keepsakes?center:-7.42,.057,.068,keepsakes?length:24.74,'#1d4757',solid);
    }
    if(keepsakes){
      // Thin copper lip catches the last of the daylight at the eave.
      for(let j=0;j<16;j++){
        const a=arch(PI*(j/16-.5),3.084),b=arch(PI*((j+1)/16-.5),3.084);
        rod(paving,[...a,roofEdge+.078],[...b,roofEdge+.078],.037,brass,light,cube);
      }
      for(const s of [-1,1])box(paving,s*3.236,4.1,center,.35,.236,length,'#17434d',solid);
    }
  }
  if(!arcade){
    for(const s of [-1,1]){
      const spans=s>0?3:4;
      const pole=j=>.83-j*7.44+(s>0?-1.72:0);
      for(let j=0;j<spans;j++){
        const z=pole(j),x=2.081*s;
        shade(paving,x,null,z,.486,.469);
        cyl(paving,x,3.806,z,.084,7.628,'#4e4845');
        for(const y of [4.46,6.6,7.16]){
          box(paving,x,y,z,1.165,.082,.085,ink);
          for(const d of [-.5,.44]){
            cyl(paving,x+d,y+.16,z,.056,.253,'#796e61');
            cyl(paving,x+d,y+.17,z,.091,.088,ink);
            if(j+1<spans)wire(paving,[x+d,y+.27,z],[x+d,y+.27,pole(j+1)],.322+rand()*.32);
          }
        }
        if(j%2)cyl(paving,x-.243*s,5.455,z,.229,.79,'#65696f');
        if(j+1<spans)wire(paving,[x,4.07,z],[x,4.07,pole(j+1)],.215);
        wire(paving,[x,5.12,z],[s*3.3,4.12,z-1.21],.51);
      }
    }
    for(const z of [-1.33,-8.43,-17.22])wire(paving,[-3.4,5.87,z],[3.4,5.12,z+1.18],.796);
  }
  const triangle=new T.BufferGeometry();triangle.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,0,-1,0],3));
  triangle.setAttribute('normal',new T.Float32BufferAttribute([0,0,1,0,0,1,0,0,1],3));
  triangle.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,.5,0],2));
  const pennant=(arcade||keepsakes)&&finish('light',canvas(128,192,(c,w,h)=>{
    c.fillStyle='#266568';c.fillRect(0,0,w,h);c.fillStyle='#eec57b';c.fillRect(0,6,w,4);
    c.fillStyle='#ffb13e';c.beginPath();c.ellipse(64,67,29,26,-.2,0,PI*2);c.fill();
    c.fillStyle='#fff2c5';c.fill(new Path2D('M62 45Q57 17 88 21Q88 37 62 45M59 42Q36 45 33 28Q47 23 59 42M46 64Q47 49 60 51L55 56Z'));
  }));
  for(let j=keepsakes?-3:0;j<4;j++){
    const covered=arcade||j<0;
    const z=j<0?[roofEdge,4.03,9.74][-j-1]:-4.934-j*4.638;
    const base=covered?4.84:j===0?4.57:4.296,sag=j===-2?.39:j===-1?1.24:.77+Math.abs(j%2)*.28;
    wire(paving,[-3.18,base,z],[3.18,base,z],sag,22);
    for(let i=-9;i<=9;i++){
      const x=i*.318,y=base-sag*(1-x*x/(3.18*3.18));
      if(covered&&j%2===0){
        const fruit=(j===0||j===-2)&&i%2===0;
        piece(paving,triangle,fruit?pennant:solid,x,y,z,.281,.423+.032*Math.sin(i*7),1,
          fruit?'#fff':choose(['#b44927','#eda439','#db7566']),.13,.27*Math.sin(i*3),-.05*x);
      }
      else{
        cyl(paving,x,y-.071,z,.021,.123,ink);
        piece(paving,lamp,light,x,y-.155,z,.036,.056,.036,'#fff4bc');
        bloom(paving,x,y-.151,z+.026,.74,'#ffab44',.58);
      }
    }
  }
  const gate=frame(paving,0,0,-15.872);
  for(const s of [-1,1]){
    box(gate,s*1.99,2.003,0,.157,4.192,.166,'#342b2c');
    rod(gate,[s*1.969,2.184,0],[s*1.144,2.991,0],.118,'#412d29',timber,cube);
  }
  box(gate,0,3.404,0,4.36,.858,.213,'#30242a');
  panel(gate,0,3.404,.112,3.583,.68,printed('gate','潮見商店街','#ecc594','#351b1b'));
  box(gate,0,3.91,0,4.537,.18,.46,'#2c2a35');

  // The squall has passed the bay. Paint distant ridges and torn banks of
  // backlit cloud once in angular coordinates; boats and pier sit in front.
  const seaY=ground(-21.8)-1.16;
  const moonAngle=-.032;
  const view=canvas(4096,1024,(c,w,h)=>{
    // Keep this skyline fixed when shops are restocked or the arcade is selected.
    seed=6092;
    const g=c.createLinearGradient(0,0,0,h);
    for(const [at,color] of [[0,'#091329'],[.173,'#132951'],[.275,'#29538d'],[.338,'#547eca'],[.393,'#cf99b4'],[.432,'#ffa87d'],[.468,'#ffe2ac'],[.508,'#634674'],[.58,'#325375'],[1,'#0b2538']])g.addColorStop(at,color);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    function glow(x,y,r,color){
      const grad=c.createRadialGradient(x,y,0,x,y,r);
      grad.addColorStop(0,color);grad.addColorStop(1,color.slice(0,7)+'00');
      c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2);
    }
    for(let i=0;i<2650;i++){
      const x=w*rand(),y=372*rand(),r=.35+rand()**6*1.5;
      c.fillStyle=choose(['#d6e6ff66','#fdf7e17f','#aadbff91']);c.fillRect(x,y,r,r);
      if(r>1.4)glow(x,y,r*4,'#9ac6ff65');
    }
    const mx=w*(.5+moonAngle/(2*PI)),my=365;
    glow(mx,my,137,'#80caffb0');glow(mx,my,65,'#9fddffff');glow(mx,my,32,'#fff3caef');
    c.fillStyle='#ffffeb';c.beginPath();c.arc(mx,my,16,0,2*PI);c.fill();
    for(let i=0;i<475;i++){
      const x=rand()*w,y=75+rand()*375,r=16+rand()**2*172,thick=r*(.02+rand()**2*.18);
      if(Math.abs(y-my)<22&&Math.abs(x-mx)<r+10)continue;
      const grad=c.createLinearGradient(0,y-thick,0,y+thick);
      grad.addColorStop(0,'#1c315600');grad.addColorStop(.61,y<340?'#1a2c54b0':'#543d6f97');
      grad.addColorStop(.87,y<325?'#5676a295':'#f7a396b0');grad.addColorStop(1,'#ffdaa3ef');
      c.fillStyle=grad;c.beginPath();
      const shape=u=>(1-u*u)*(.66+.29*Math.sin(u*7+i)+.13*Math.cos(u*23+i)+rand()*.165);
      for(let j=-40;j<=40;j++)c.lineTo(x+r*j/40,y-thick*shape(j/40));
      for(let j=40;j>=-40;j--)c.lineTo(x+r*j/40,y+thick*shape(j/40)*.47);
      c.fill();
    }
    for(let i=0;i<4;i++){
      const land=Array.from({length:w+1},(_,x)=>{
        const u=x-mx,pass=.28+.72*Math.min(1,Math.abs(u/193));
        const ridge=1+.35*Math.sin(u*.018+2.78*i)+.2*Math.sin(u*.048+i)+.06*Math.sin(u*.151+2*i)+.035*Math.cos(u*.41);
        return 488+i*5-(74-i*16)*pass*ridge-rand()*(2+i*.81);
      });
      c.beginPath();c.moveTo(0,h);land.forEach((y,x)=>c.lineTo(x,y));c.lineTo(w,h);c.closePath();
      const fade=c.createLinearGradient(0,385+i*30,0,514);fade.addColorStop(0,['#9c6586','#604c80','#34375f','#111e39'][i]);fade.addColorStop(1,['#ffc392','#d98894','#73609a','#2e4068'][i]);c.fillStyle=fade;c.fill();
      if(i<2)continue;
      for(let k=0;k<1400;k++){
        const x=Math.floor(rand()*w),y=509-rand()**2*36;if(y<land[x]+6||y<land[x+6]+4)continue;
        c.fillStyle='#16203d5a';c.fillRect(x,y-3,7,8);
        c.fillStyle=choose(['#ffa45f','#ffde98','#aaddff','#ffd985']);
        for(let j=0;j<3;j++)if(rand()>.31)c.fillRect(x+j*2.4,y-1,1.6,1.22);
        if(k%6===0)glow(x,y,6,'#ff874981');
      }
    }
  },true);
  const horizon=new T.Mesh(new T.SphereGeometry(188,48,24),new T.ShaderMaterial({
    uniforms:{...shared,sky:{value:view}},side:T.BackSide,vertexShader:worldVertex,
    fragmentShader:common+`uniform sampler2D sky;
      void main(){vec3 dir=normalize(p-cameraPosition);vec2 uv=vec2(.5+atan(dir.x,-dir.z)/6.283185,.5+atan(dir.y,length(dir.xz))*.63662);
      uv.y=clamp(uv.y,.01,.998);
      vec3 haze=texture2D(field,uv*vec2(6.,4.)).rgb-.5;
      vec3 c=texture2D(sky,uv).rgb+haze.x*vec3(.13,.17,.25)*smoothstep(.58,.8,uv.y);
      gl_FragColor=vec4(c+grit(),1.);}`
  }));scene.add(horizon);
  scene.background=new T.Color('#18273d');
  const ocean=new T.Mesh(new T.PlaneGeometry(270,150),new T.ShaderMaterial({
    uniforms:shared,vertexShader:worldVertex,side:T.DoubleSide,
    fragmentShader:common+`
    void main(){vec2 q=p.xz;
      vec3 a=texture2D(field,q*vec2(.024,.2)+vec2(t*.006,t*.014)).rgb-.5;
      vec3 b=texture2D(field,q*vec2(.045,.4)-vec2(0.,t*.022)).rgb-.5;
      float distant=smoothstep(3.,70.,-q.y-21.);
      vec3 c=mix(vec3(.028,.145,.28),vec3(.37,.398,.64),pow(distant,.55));
      c+=vec3(.25,.34,.5)*(a.x+.53*b.y)+vec3(.1,.08,.17)*smoothstep(.15,.22,a.z);
      float ray=abs(q.x-cameraPosition.x+(q.y-cameraPosition.z)*${moonAngle}+a.x*2.6+b.y*1.3);
      c+=exp(-ray*.59)*vec3(.52,.67,.97)*(.27+1.96*smoothstep(.03,.285,a.r+b.g));
      float sh=pow(max(0.,sin(q.x*1.114+a.z+.12*q.y)),19.);
      c+=vec3(1.,.537,.231)*sh*step(.094,b.y+a.y)*(.45+distant*.53);
      c+=vec3(1.,.43,.12)*exp(-abs(q.x-4.36+.16*(q.y+48.)+a.y*3.))*smoothstep(-.05,.18,b.y+a.x);
      // Contact patches and the rippled fishing lights reflected underneath the hulls.
      vec2 a0=vec2(q.x+3.81+(q.y+30.)*.38,q.y+30.)+a.xy*.77;
      vec2 b0=vec2(q.x-8.-(q.y+33.)*.54,q.y+33.)+a.zy*.77;
      float dark=min(length(a0*vec2(.26,.48)),length(b0*vec2(.245,.465)));
      c*=.54+.46*smoothstep(.16,.96,dark);
      float streak=smoothstep(.012,.103,b.r+a.r*.56);
      c+=vec3(.94,.58,.26)*streak*exp(-.58*min(length(a0*vec2(1.2,.56)),length(b0*vec2(1.2,.56))));
      gl_FragColor=vec4(c+grit(),1.);
    }`
  }));ocean.rotation.x=-PI/2;ocean.position.set(0,seaY,-95);scene.add(ocean);
  const harbour=frame(W,0,seaY,0);
  box(harbour,0,.462,-49,48,1.097,2.18,'#48515b');
  for(let i=0;i<25;i++){
    const x=i*1.92-22.8;cyl(harbour,x,1.186,-48,.062,.483,'#263240');
    piece(harbour,bulb,light,x,1.46,-48,.096,.115,.096,cream);bloom(harbour,x,1.46,-47.98,1.53,'#ffaf46',.74);
  }
  const beacon=frame(harbour,4.36,1,-47.956);
  for(let i=0;i<4;i++)cyl(beacon,0,.69+i*1.31,0,1.058-i*.088,1.33,i%2?'#97332d':'#d6ccad');
  cyl(beacon,0,5.276,0,1.081,.163,ink);cyl(beacon,0,5.825,0,.568,.973,'#ffdb81',light);cyl(beacon,0,6.334,0,.795,.186,'#622323');
  cyl(beacon,0,6.746,0,.031,.892,ink);
  piece(beacon,torus,solid,0,5.918,0,1.03,1.03,.318,ink,PI/2);
  for(let i=0;i<12;i++)cyl(beacon,Math.sin(i*PI/6)*1.027,5.596,Math.cos(i*PI/6)*1.027,.022,.667,ink);
  for(let i=1;i<4;i++)box(beacon,0,.58+i*1.31,1.044-i*.088,.245,.472,.082,ink);
  bloom(beacon,0,5.87,.66,6.17,'#ff8d38',.83);
  bloom(beacon,0,5.87,.76,2.74,'#ffe199',.84);
  for(const [x,y,z,r] of [[-7,9,-42,.8],[-9,9.75,-43,.6],[-4,10,-49,.47],[10,7.2,-40,.66],[11.4,7.65,-40,.4]]){
    const bird=frame(harbour,x,y,z,.3,0,(rand()-.5)*.8);
    for(const s of [-1,1]){
      rod(bird,[0,0,0],[s*.32*r,.18*r,0],.032*r,ink,solid,cube);
      rod(bird,[s*.32*r,.18*r,0],[s*.69*r,.093*r,0],.023*r,ink,solid,cube);
    }
  }
  for(let i=0;i<8;i++)cyl(beacon,Math.sin(i*PI/4)*.587,5.791,Math.cos(i*PI/4)*.587,.044,1.025,ink);
  // Move the rigging, cabin lights and hulls on the same quiet swell.
  flush();
  const fleet=new T.Group(),firstLamp=lights.length;scene.add(fleet);
  for(const [x,z,angle,size,paint] of [[-3.81,-30,.36,1,'#24617d'],[8,-33,-.57,1.17,'#9f3b30'],[-13.4,-40,-.16,.71,'#3b826b'],[1.067,-42,-.97,.76,'#a04b2c']]){
    const b=frame(harbour,x,0,z,angle).scale(v(size,size,size));
    egg(b,0,.168,0,2.74,.528,.965,'#f3dab7');egg(b,0,.509,0,2.758,.19,.977,paint);
    egg(b,0,.58,0,2.699,.112,.967,'#f9cb8f');
    box(b,-.41,1.017,0,1.64,.861,1.166,'#efdbc2');box(b,-.41,1.486,0,1.884,.129,1.374,ink);
    for(let j=-1;j<=1;j++)box(b,-.418+j*.503,1.141,.592,.445,.376,.032,j?'#c68749':'#ffcd74',light);
    cyl(b,-.223,2.16,0,.035,3.3,ink);wire(b,[-2,.62,0],[-.223,3.76,0],.137);wire(b,[2.238,.606,0],[-.223,3.76,0],.09);
    box(b,-.41,1.536,0,1.77,.036,1.203,'#ac8f6c');
    box(b,-.41,.808,.595,1.685,.059,.062,'#732e23');
    box(b,-.41,.843,.605,1.685,.021,.022,'#efbe67',light);
    for(const k of [-1,1]){
      box(b,-.41+.832*k,1.137,0,.018,.378,.787,'#f69b43',light);
      wire(b,[-1.098,1.503,k*.523],[-.223,3.347,0],.061);
      wire(b,[.423,1.5,k*.523],[1.981,.533,k*.413],.069);
    }
    for(let i=0;i<=5;i++){
      const x=.403+i*.348,z=.779-.015*i*i;
      cyl(b,x,.804,z,.014,.457,'#586271');if(i<5)wire(b,[x,1.024,z],[x+.348,1.024,.779-.015*(i+1)**2],.026,3);
    }
    box(b,-.223,2.661,0,1.728,.045,.063,'#142230');
    for(const k of [-1,1]){
      wire(b,[-.223,3.619,0],[-.223+.851*k,2.658,0],.044);
      piece(b,bulb,light,-.223+.757*k,2.658,0,.051,.062,.051,k>0?'#d85845':'#b1dfd3');
    }
    const sail=frame(b,-.218,3.747,.017,0,0,-1.63);
    piece(sail,triangle,solid,0,0,0,.318,.781,1,'#a02622');
    piece(b,torus,solid,-.749,.975,.636,.191,.191,.978,'#ce553e');
    cyl(b,-.81,1.729,0,.088,.39,ink);
    bloom(b,-.41,1.27,.69,2.43,'#ffbf62',.76);
    if(size>=1){
      // Squid-fishing lamps on an outrigger, floats and a stack of fish boxes.
      const rack=x>0?2.86:2.35;
      rod(b,[-1.82,rack-.48,.56],[1.9,rack,.56],.025,ink);
      wire(b,[-1.82,rack-.48,.56],[-.22,3.7,0],.07);
      wire(b,[1.9,rack,.56],[-.22,3.7,0],.08);
      for(let j=0;j<10;j++){
        const u=-1.78+.4*j,h=rack-.59+.052*j;
        cyl(b,u,h+.075,.56,.034,.116,ink);
        piece(b,lamp,light,u,h,.56,.051,.086,.051,j%2?cream:'#fff7eb');
        bloom(b,u,h,.56,.72,'#ffb64a',.55);
      }
      for(let j=0;j<3;j++)box(b,-1.59,.78+j*.19,.055,.56,.173,.76,j%2?'#dc6e33':'#579395');
      if(x<0){
        // Canvas cover, rolled and lashed to the cabin roof.
        cyl(b,-.41,1.637,.49,.104,1.54,'#61a19c',solid,0,PI/2);
        for(const x of [-1,-.78,.14])cyl(b,x,1.637,.49,.113,.047,'#e0b477',solid,0,PI/2);
      }else for(let i=0;i<3;i++){
        cyl(b,.99,.789+.163*i,.13,.351,.168,'#ba7241');
        cyl(b,.99,.86+.163*i,.13,.361,.032,'#edb069');
      }
    }
    for(let i=0;i<3;i++)egg(b,.641+i*.353,.66,.903,.112,.151,.113,'#c45424');
  }
  flush(fleet);
  const fishingLights=lights.splice(firstLamp);
  box(paving,0,-.709,-20.866,39,1.378,2.022,'#4b4850',solid);
  box(paving,0,.018,-21.57,36,.146,.486,'#727177',solid);
  for(let i=-8;i<=8;i++)cyl(paving,i*1.67,.446,-21.545,.049,.861,'#1b303d');
  for(const y of [.393,.863])rod(paving,[-13.5,y,-21.545],[13.5,y,-21.545],.036,'#293a4e');
  for(const x of [-3.47,3.47]){
    const p=frame(paving,x,0,-21.291);cyl(p,0,1.453,0,.057,2.923,ink);cyl(p,0,.33,0,.136,.668,ink);
    cyl(p,0,3.126,0,.215,.501,cream,light);cyl(p,0,3.426,0,.302,.134,ink);
    bloom(p,0,3.126,.19,2.884,'#ffad52',.66);
  }
  flush();
  // Soft haloes have depth-tested centres but face the lens. The steam billows
  // in the same local coordinates in the main view and in the reflected view.
  function sprites(data,steam,parent=scene){
    const mat=painted({uniforms:shared,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
      vertexShader:`varying vec2 st; varying vec3 tint;
        void main(){st=uv;tint=instanceColor;
          vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
          center.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);center.z+=instanceMatrix[2].z;
          gl_Position=projectionMatrix*center;}`,
      fragmentShader:`uniform float t;uniform sampler2D field;varying vec2 st;varying vec3 tint;
        void main(){
          ${steam?`vec2 q=st-vec2(.5,.35);
          q.x+=sin(t*1.27+q.y*13.)*.058+.09*q.y;
          float mist=texture2D(field,st*vec2(.11,.14)-vec2(.018,.057)*t).x;
          float alpha=(.27*smoothstep(.285,.77,mist)+.65*exp(-abs(q.x)*39.))*smoothstep(.0,.2,st.y)*(1.-smoothstep(.09,.42,length(q)));`:
          `float r=length((st-.5)*2.);
          float alpha=(.8*exp(-r*3.7)+.63*exp(-r*15.))*(1.-smoothstep(.62,1.,r));`}
          gl_FragColor=vec4(tint,alpha);
        }`});
    const s=new T.InstancedMesh(sheet,mat,data.length);
    data.forEach(([pt,size,c,power],i)=>{
      s.setMatrixAt(i,new T.Matrix4().makeScale(size,steam?1.43*size:size,steam?.015:Math.min(.318,size*.112)).setPosition(pt));
      s.setColorAt(i,new T.Color(c).convertLinearToSRGB().multiplyScalar(power));
    });
    s.frustumCulled=false;s.renderOrder=3;parent.add(s);
  }
  sprites(fishingLights,false,fleet);
  sprites(lights,false);sprites(steams.map(pt=>[pt.add(v(0,.373,0)),.904,'#ffe7c1',.343]),true);
  if(!arcade){
    const geo=new T.BufferGeometry(),positions=[],tails=[];
    const count=NightQuality.low?940:1880;
    for(let i=0;i<count;i++){
      const x=rand()*10-5,y=rand()*8,z=(keepsakes?roofEdge-.55:2)-rand()*36;
      const len=.068+.116*rand();positions.push(x,y,z,x,y+len,z);tails.push(0,len);
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('tail',new T.Float32BufferAttribute(tails,1));
    const drops=new T.LineSegments(geo,new T.ShaderMaterial({uniforms:shared,depthWrite:false,transparent:true,
      vertexShader:`attribute float tail;uniform float t;varying float opacity;
        void main(){vec3 q=position;
          float shift=tail;
          q.y=mod(q.y-shift-t*(4.2+1.3*sin(q.x*4.))+q.z*3.,8.)+shift;q.x+=q.y*.078;
          q.y+=q.z*${slope};
          vec4 view=viewMatrix*vec4(q,1.);
          opacity=.21*smoothstep(1.14,2.84,-view.z)*(1.-smoothstep(6.,15.,-view.z));
          ${keepsakes?`opacity*=1.-smoothstep(1.85,2.03,abs(q.x))*(1.-smoothstep(2.6,3.,q.y-q.z*${slope}));`:''}
          gl_Position=projectionMatrix*view;}`,
      fragmentShader:`varying float opacity;void main(){gl_FragColor=vec4(.74,.86,.94,opacity);}`
    }));drops.frustumCulled=false;scene.add(drops);
    if(fittings)fittings.rain=drops;
  }
  // Paint the extent of the water in street metres, not screen UV. The colour
  // is a wash under the reflected image; alpha says where that image can move.
  const washLength=keepsakes?40:24;
  const water=canvas(512,2048,(c,w,h)=>{
    c.scale(w/4,h/washLength);c.translate(2,washLength-20);
    if(arcade||keepsakes){
      // Wet shoes leave fading prints as they come in under glass.
      const sole=new Path2D('M-5 1Q-9 -14 0 -15Q8 -15 5 -3L3 1ZM-4 5H4Q6 15 0 14Q-6 14 -4 5');
      for(const s of [-1,1])for(let i=0;i<14;i++){
        const step=i%2?1:-1;
        const z=keepsakes?-roofEdge-.47*i-.62*(s+1):s<0?2.9+.49*i:19-.51*i;
        c.save();c.translate(s*(.61+.1*step+.23*Math.cos(i*.32)),z);
        c.rotate((s<0?PI:0)+.14*step);c.scale(.01*step,.01);
        c.globalAlpha=(.9-.052*i)*(i%5===3?.35:1);c.fillStyle='#283349';c.fill(sole);
        c.clip(sole);c.clearRect(-6,-6,12,.9);c.clearRect(-5,8,6,1);c.restore();
      }
      if(arcade)return;
    }
    // Broken ribbons of reflected sky and lanterns; gravel shows through
    // between the brush strokes. Leave the drain covers in quiet stone.
    const pool=new Path2D('M-.34 0 Q.21 -.08 .39 .13L.32 .27 .53 .34 .42 .39 .46 .53 .22 .56 .36 .68 .27 .73 .38 .88 .12 .96 -.21 1 -.14 .91 -.36 .88 -.28 .72 -.52 .64 -.25 .61 -.4 .45 -.29 .34 -.55 .28 -.25 .26Z');
    for(const [x,z,width,length] of [[.12,1,.91,3.81],[-1.17,2.9,.59,3.17],[1.18,3.42,.75,4.29],
      [.25,5.23,.66,2.83],[-.68,6.54,.74,3.77],[1.52,8.63,.55,3.14],[-1.49,8.58,.48,4.54],
      [.21,9.45,1.11,4.32],[.97,11.68,.47,2.57],[-.52,12.55,.78,4.05],[1.25,14.72,.51,3.84],
      [-1.12,15.17,.67,3.35],[.36,16.21,1.05,4.17]]){
      c.save();c.translate(x,z);c.scale(width,length);c.transform(1,0,.57*(rand()-.5),1,0,0);
      c.fillStyle=Math.abs(x)>.9?'#efa373':'#77b2e4';
      c.globalAlpha=.36;c.fill(pool);c.scale(-.85,.86);c.translate(.11,.081);c.globalAlpha=.83;c.fill(pool);
      for(let i=0;i<15;i++){
        c.globalAlpha=.35+rand()*.52;c.fillRect(rand()-.6,rand(),.13+rand()*.37,.003+rand()*.013);
      }
      for(let i=0;i<8;i++)c.clearRect(rand()-.82,rand(),.15+rand()*.51,.003+rand()*.016);
      c.restore();
    }
    for(const s of [-1,1]){
      c.fillStyle='#ababc6';c.fillRect(s*1.86,-3,-s*.057,23);
      for(let z=0;z<20;z+=.24)c.fillRect(s*1.84,z,-s*rand()*.11,.17+rand()*.3);
    }
  });
  // A second, low-resolution lens mirrored in the slope. Cache it while still.
  const mirror=new T.WebGLRenderTarget(640,384),lens=new T.PerspectiveCamera();
  const floor=new T.Mesh(new T.PlaneGeometry(4.04,keepsakes?39.54:25.14),new T.ShaderMaterial({
    extensions:{derivatives:true},
    uniforms:{...shared,reflected:{value:mirror.texture},water:{value:water}},
    vertexShader:`varying vec3 p;varying vec4 clip;
      void main(){p=(modelMatrix*vec4(position,1.)).xyz;clip=projectionMatrix*viewMatrix*vec4(p,1.);gl_Position=clip;}`,
    fragmentShader:common+`
      varying vec4 clip;uniform sampler2D reflected,water;
      float pixelWidth(float d){
        #if __VERSION__ >= 300 || defined(GL_OES_standard_derivatives)
          return fwidth(d);
        #else
          return .0025*clip.w;
        #endif
      }
      void main(){
        vec2 uv=clip.xy/clip.w*vec2(-.5,.5)+.5;
        vec2 tile=p.xz/vec2(.607,.403);tile.x+=.5*mod(floor(tile.y),2.);
        vec2 cell=fract(tile),ed=min(cell,1.-cell);float edge=min(ed.x,ed.y);
        float seam=smoothstep(.003,.022+pixelWidth(edge)*.6,edge);
        vec3 a=texture2D(field,p.xz*.097).rgb-.5;
        vec3 b=texture2D(field,p.xz*vec2(.16,.76)).rgb-.5;
        vec2 wash=(p.xz+vec2(2.,20.))/vec2(4.,${washLength}.);
        float variation=hash(floor(tile));
        float lantern=smoothstep(.47,1.87,abs(p.x))*(.64+.36*cos((p.z+3.65)*1.282));
        float shelter=${keepsakes?`smoothstep(${roofEdge-1.02},${roofEdge+.1},p.z+.59*a.x+.27*b.y)`:arcade?'1.':'0.'};
        vec3 c=vec3(0.);
        if(shelter>0.){
          // Satin tile, broad skylight and a soft echo of the vaulted ribs.
          float print=texture2D(water,wash).a;
          c=vec3(.27,.292,.339)+.038*variation+.055*a.x+.036*b.y;
          c+=vec3(.27,.128,.048)*lantern;
          vec3 image=.5*(texture2D(reflected,uv+vec2(.003,.008)).rgb+texture2D(reflected,uv-vec2(.003,.008)).rgb);
          c=mix(c,image,.106+.23*print);
          float arch=abs(fract((p.z-.16*p.x*p.x)/1.46)-.5);
          c+=vec3(.07,.098,.11)*smoothstep(.0,.16,arch)*(1.-smoothstep(.61,1.8,abs(p.x)));
          c*= (.79+.21*seam)*(1.-.44*print);
        }
        if(shelter<1.){
          vec4 paint=texture2D(water,wash+vec2(.044,.004)*b.xy);
          float puddle=paint.a;
          vec2 ripple=a.yz*.32+b.xy*.81;
          ripple.y+=.033*sin(p.z*36.+a.x*6.+t*1.72);
          // Each impact starts from a different point in a tile of water.
          vec2 pool=p.xz*1.62;
          float tick=hash(floor(pool))*29.+t*.84;
          vec2 origin=.5+.17*sin(vec2(floor(tick),floor(tick)*3.3));
          vec2 delta=fract(pool)-origin;
          float ring=length(delta)-.301*fract(tick);
          float wave=(1.-smoothstep(.0,.029+pixelWidth(ring),abs(ring)))*(1.-fract(tick))*puddle;
          ripple+=delta*wave*4.;
          uv+=ripple*vec2(.023,.078);
          vec3 image=texture2D(reflected,uv).rgb*.52;
          image+=texture2D(reflected,uv+vec2(.003,.009)).rgb*.24;
          image+=texture2D(reflected,uv-vec2(.002,.007)).rgb*.24;
          float fresnel=1.-dot(normalize(cameraPosition-p),normalize(vec3(0.,1.,-${slope})));
          vec3 base=vec3(.156,.191,.263)+.056*variation+.12*a.x+.096*b.y;
          base+=vec3(.216,.092,.021)*lantern;
          vec3 wet=mix(base,image*1.14+paint.rgb*.29,puddle*(.46+.29*fresnel));
          wet+=wave*vec3(.38,.42,.47);
          wet*=.62+.38*seam;wet+=.046*step(.019,ed.y)*step(ed.y,.036)*seam;
          c=mix(wet,c,shelter);
        }
        c*=1.-.43*smoothstep(1.64,1.95,abs(p.x));
        gl_FragColor=vec4(mist(c),1.);
      }`
  }));
  const floorZ=keepsakes?-.8:-8;
  floor.rotation.x=-PI/2-grade;floor.position.set(0,ground(floorZ),floorZ);scene.add(floor);
  // Share the actual surfaces, not assumptions about scene order or tessellation.
  if(fittings)Object.assign(fittings,{slope,horizon,ocean,floor,prints,timber,solid,plank,citrus,crumbs,paper,leaf,triangle,creeper});
  const normal=v(0,1,-slope).normalize(),reflect=NightQuality.reflection(T,mirror),look=new T.Vector3();
  scene.onBeforeRender=(renderer,scene,camera)=>{
    if(camera===lens||!reflect(camera))return;
    lens.projectionMatrix.copy(camera.projectionMatrix);
    lens.position.copy(camera.position).reflect(normal);
    lens.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(normal);
    lens.lookAt(camera.getWorldDirection(look).reflect(normal).add(lens.position));
    lens.updateMatrixWorld();
    const active=renderer.getRenderTarget();floor.visible=false;
    try{renderer.setRenderTarget(mirror);renderer.render(scene,lens);}
    finally{floor.visible=true;renderer.setRenderTarget(active);}
  };
  // Constant clearance above the inclined path keeps the entire trip walkable.
  const narrow=Math.max(0,Math.min(1,(1.48-aspect)/1.025));
  const stop=(name,x,y,z,ax,ay,az,fov)=>({name,eye:[x,ground(z)+y,z],aim:[ax,ground(az)+ay,az],fov:fov+22*narrow});
  const stops=keepsakes?[
    stop('Glass arcade',-.1*portrait,1.504,10.62+3.32*portrait,-.1*portrait,1.976,3.62+3.32*portrait,57),
    stop('Fruit stand',-.66,1.472,fruitZ+1.977,-2.54,1.417,fruitZ-.286,56),
    stop('Shopping street',.3*portrait,1.538,1.46*narrow,.57*narrow,1.777,-7,57),
    stop('Croquette shop',.66,1.472,-1.977,2.66-.26*portrait,1.417,-4.074,56),
    stop('Noodle bar',-.193,1.584,-6.565,-1.871-1.11*narrow,1.308,-9.19,57),
    stop('Harbour gate',.315,1.57,-10.738,-1.64-3.45*portrait,1.722,-16.52,56)
  ]:[
    stop(arcade?'Glass arcade':'Shopping street',0,1.538,1.46*narrow,.57*narrow*side,arcade?2.168:1.777,-7,57),
    stop(arcade?'Fruit stand':'Croquette shop',side*.66,1.472,-1.977,side*2.66,1.417,-4.074,56),
    stop('Noodle bar',-.193,1.584,-6.565,-1.871-.49*narrow,1.308,-9.19,57),
    stop('Harbour gate',.315,1.57,-10.738,-.06,1.722,-16.52,56)
  ];
  stops.push(stop('Sea wall',-.438,1.614,-19.511,.092,1.94,-26.4,49));
  // The original inspection is still available if the activity fails to load.
  const primary=keepsakes?fruitZ:bay(0);
  const counter=new T.Box3(v(side===1?1.931:-3.542,ground(primary)+.119,primary-2.228),v(side===1?3.542:-1.931,ground(primary)+2.687,primary+2.236));
  const hit=new T.Vector3();
  return {
    stops,limits:[keepsakes?66:49,20],keepsakes:mementos,streetSigns,mirror,
    // Return an action so the viewer consumes the touch before the browser
    // can click a reply in the conversation just opened on pointerup.
    controlAt(cast){
      if(!keepsakes)return;
      const prop=NVPerch.controlAt(mementos,cast,scene);
      if(prop || !window.NVVisits?.active)return prop;
      // Projected buttons also ask controlAt. Keep their native padding:
      // only exposed canvas pixels should reach a counter behind them.
      const canvas=document.getElementById('world-view');
      const {left,top,width,height}=canvas.getBoundingClientRect();
      cast.ray.at(1,hit).project(cast.camera);
      if(document.elementFromPoint(left+(1+hit.x)*width/2,top+(1-hit.y)*height/2)!==canvas)return;
      const first=cast.intersectObjects(scene.children,true).find(NVPerch.solid);
      return first?.object.userData.shops?.get(first.instanceId);
    },
    pick({ray}){
      // Studio, classic and a failed activity still use the original walkthrough.
      return (!keepsakes || !window.NVVisits?.active) && ray.intersectsBox(counter);
    },
    inspect(){
      if(keepsakes)return stop('Counter',-1.203,1.536,fruitZ+.471,-2.812,1.135,fruitZ-.142+.558*narrow,53);
      return stop('Counter',side*1.203,1.536,-3.179,side*2.812,arcade?1.135:1.402,-3.792+(arcade?.558:-.386)*narrow,53);
    },
    update(t){clock.value=t;fleet.position.y=.034*Math.sin(t*1.28);},
    dispose(){mirror.dispose();}
  };
};

