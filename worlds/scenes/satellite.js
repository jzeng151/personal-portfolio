// Surveyor 07, from the pressurized side of the observation port. The initial
// frustum at the rear seal is two units tall. All trim is in cabin coordinates:
// the camera can approach the glass and look back along the deep reveal.
window.NightVisits.satellite = function satellite(T,aspect,portrait) {
  const root=new T.Group(); root.name='Surveyor 07 · observation bay';
  let seed = 706;
  const random=()=>((seed=Math.imul(seed,48271)>>>0)/4294967296);
  const half=.825*aspect, high=.697-.073*portrait, y0=.078+.017*portrait;
  const unit=Math.min(1,aspect), pi=Math.PI;
  const steel=0x728090, zinc=0xa7b8c4, iron=0x293549, black=0x0a101a, brass=0xcc8753;
  function mesh(geometry,material,x=0,y=0,z=0){
    const o=new T.Mesh(geometry,material);o.position.set(x,y,z);root.add(o);return o;
  }

  // Sweep the lip's section around a radiused frame. A dressed metal seat,
  // a pair of rubber seals, bright reveal, black break and bolted flange.
  const pos=[],rgb=[],indices=[];
  function rim(d,z,color){
    const w=half+d*unit,h=high+d,r=Math.min(half*.60,.285)+d*unit*.66;
    const start=pos.length/3;
    for(let corner=0;corner<4;corner++) for(let i=0;i<=12;i++){
      const a=(corner+i/12)*pi/2;
      const x=(corner===0||corner===3?w-r:r-w)+r*Math.cos(a);
      const y=(corner<2?h-r:r-h)+r*Math.sin(a);
      pos.push(x,y+y0,z);
      const shade=.59+.3*(1-y)+.18*x/w;
      new T.Color(color).multiplyScalar(shade).toArray(rgb,rgb.length);
    }
    if(!start)return;
    const count=pos.length/3-start;
    for(let i=0;i<count;i++){
      const a=start+i,b=start+(i+1)%count;
      indices.push(a-count,a,b,b,b-count,a-count);
    }
  }
  for(const section of [[.04,-.11,iron],[0,-.06,zinc],[0,-.044,0x465d74],[.006,-.04,black],
    [.018,-.036,black],[.021,-.033,steel],[.021,-.024,zinc],[.036,-.018,iron],[.043,-.016,black],
    [.048,.015,black],[.055,.02,0xcae2e8],[.057,.036,steel],[.065,.04,0x213043],
    [.09,.129,0x687f95],[.096,.136,0x9ab1c2],[.105,.14,0x596478],[.11,.142,brass],
    [.114,.141,0xcbb6a0],[.12,.125,black],[.123,.118,black],[.13,.154,iron],[.138,.167,zinc],
    [.19,.17,steel],[.197,.155,iron],[.203,.145,black],[.218,.17,iron],[.23,.20,steel],
    [.45,.19,0x1a273b],[2,.15,black]])rim(...section);
  const frame=new T.BufferGeometry();frame.setIndex(indices);
  frame.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  frame.setAttribute('color',new T.Float32BufferAttribute(rgb,3));frame.computeVertexNormals();
  const metal=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x526076,shininess:23});
  mesh(frame,metal).name='Pressure seals';
  // Faint strip-light reflections on the inner pane, with a narrow double
  // image from the second surface. Neither layer intercepts the pick ray.
  const pane=mesh(new T.PlaneGeometry(2*half,2*high),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
      void main(){
        vec2 q=abs(p-.5);
        float y=p.y-.957+.065*q.x*q.x;
        float spill=exp(-abs(y)*27.)*(1.-smoothstep(.06,.20,abs(q.x-.29)));
        float reflection=(1.-smoothstep(.10,.124,abs(q.x-.29)))*(exp(-abs(y)*410.)+.4*exp(-abs(y+.017)*630.));
        float edge=exp(-(.5-q.x)*49.)+exp(-p.y*48.);
        gl_FragColor=vec4(vec3(.95,.55,.25)*(.105*reflection+.074*spill)+vec3(.045,.125,.185)*edge,1.);
      }`}),0,y0,-.08);
  pane.raycast=()=>{};
  const boxes=[],caps=[],lamps=[];
  const box=(x,y,z,w,h,d,color,angle=0)=>boxes.push([x,y,z,w,h,d,color,angle]);
  const bulb=(x,y,z,w,h,color)=>lamps.push([x,y,z,w,h,.009,color]);
  function screw(x,y,z,r=.015){
    // Counterbore, dark annulus, and a smaller chamfered head. The actual
    // bevel faces the window light; the slot stays in shadow.
    caps.push([x,y,z+.002,r*1.67,.005,r*1.67,0x425164],
      [x,y,z+.005,r*1.49,.004,r*1.49,black],[x,y,z+.009,r*1.07,.008,r*1.07,zinc]);
    box(x,y,z+.013,r*1.36,r*.24,.002,black,random()*pi);
  }
  function batch(rows,geometry,material,face=false){
    const batch=new T.InstancedMesh(geometry,material,rows.length),pose=new T.Object3D();
    rows.forEach(([x,y,z,w,h,d,color,angle=0],i)=>{
      pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(face?pi/2:0,0,angle);pose.updateMatrix();
      batch.setMatrixAt(i,pose.matrix);batch.setColorAt(i,new T.Color(color));
    });
    root.add(batch);
  }
  function tube(points,r,color,grip=false){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const skin=new T.TubeGeometry(path,grip?60:36,r,grip?20:10,false);
    if(!grip){
      mesh(skin,new T.MeshPhongMaterial({color,specular:0x616572,shininess:30}));return;
    }
    // Worn insulation, dull at the palm and darker under both ferrules.
    const {position,normal}=skin.attributes,colors=[];
    const rust=new T.Color(0x90371d),enamel=new T.Color(color),rubber=new T.Color(0xc88656);
    for(let i=0;i<position.count;i++){
      const y=position.getY(i)-y0+.025,z=normal.getZ(i),x=normal.getX(i);
      const shade=T.MathUtils.smoothstep(Math.abs(y),.12,.2);
      const palm=T.MathUtils.smoothstep(z+.035*Math.sin(84*y),.77,.99)*
        (1-T.MathUtils.smoothstep(Math.abs(y+x*.016),.087,.147));
      enamel.clone().lerp(rust,shade).lerp(rubber,palm).toArray(colors,colors.length);
    }
    skin.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    mesh(skin,new T.MeshPhongMaterial({vertexColors:true,specular:0x281a12,shininess:13}));
  }
  for(const side of [-1,1]){
    const rimX=side*(half+.159*unit);
    for(let i=-3;i<=3;i++)screw(rimX,y0+i*.124,.167,.012*unit);
    for(let i=-4;i<=4;i++){
      const y=y0+i*.092;
      screw(side*(half+.078*unit),y,.116,.008*unit);
      if(Math.abs(i)>2) for(let tick=0;tick<6;tick++){
        box(side*(half+.095*unit),y+tick*.009,.143,(tick?.006:.016)*unit,.002,.005,brass);
      }
    }
    for(let i=-5;i<=5;i++)screw(i*.126*unit,y0+side*(high+.157),.168,.012*unit);
    // Red insulated handholds, braided umbilicals and retaining straps.
    const x=side*(half+.086*unit), y=y0-.025;
    for(const s of [-1,1]){
      const v=y+.273*s;
      box(x,v,.157,.102*unit,.072,.088,iron);
      box(x,v,.203,.089*unit,.049,.026,steel);
      screw(x-side*.026*unit,v,.22,.009*unit);
    }
    tube([[x,y-.27,.2],[x-side*.047*unit,y-.238,.256],[x-side*.054*unit,y-.18,.267],
      [x-side*.054*unit,y+.18,.267],[x-side*.047*unit,y+.238,.256],[x,y+.27,.2]],.022*unit,0xe26932,true);
    for(const j of [-1,1]){
      const gripX=x-side*.054*unit;
      box(gripX,y+j*.18,.267,.049*unit,.033,.047*unit,black);
      box(gripX,y+j*.18,.268,.05*unit,.021,.048*unit,steel);
      box(gripX,y+j*.19,.269,.05*unit,.004,.049*unit,zinc);
      for(let k=0;k<3;k++)box(gripX,y+j*(.151-k*.009),.267,.044*unit,.004,.046*unit,0x71311d);
    }
    for(let i=0;i<3;i++){
      const a=side*(half+(.20+i*.029)*unit);
      tube([[a,-.7,.265],[a,-.53,.246],[a-side*.07,.0,.30],[a,.47,.25],[a-side*.1,.8,.25]],.013*unit,[iron,brass,black][i]);
    }
    // Cast overhead bridge: inset work lights, vents and keeper ears.
    const px=side*.49*aspect;
    box(px,.875,.157,.55*aspect,.16,.127,iron);
    box(px,.823,.23,.52*aspect,.037,.043,black);
    box(px,.82,.255,.385*aspect,.021,.026,brass);
    bulb(px,.82,.272,.377*aspect,.012,0xffdea2);
    for(let i=-4;i<=4;i++)box(px+i*.039*aspect,.82,.28,.003*aspect,.019,.006,iron);
    for(let i=0;i<14;i++)box(px+(i-6.5)*.028*aspect,.878,.234,.015*aspect,.05,.02,black,-.28);
    for(const j of [-1,1]){
      box(px+j*.24*aspect,.846,.252,.044*unit,.107,.077,steel);
      screw(px+j*.24*aspect,.826,.29,.011*unit);
    }
    // Closed breaker guards. Only the little witness on the guard is lit;
    // these are not another bank of working rockers.
    const edge=side*.68*aspect;
    box(edge,-.737,.275,.32*aspect,.33,.09,iron);
    box(edge,-.74,.333,.30*aspect,.29,.038,0x182637);
    for(const [u,w] of [[-.054,.144],[.075,.086]]){
      const k=edge+side*u*aspect;
      box(k,-.675,.354,w*aspect,.112,.012,black);
      box(k,-.677,.361,(w-.012)*aspect,.09,.012,iron);
      box(k,-.633,.367,(w-.014)*aspect,.005,.005,0x536173);
      if(u<0){
        for(let j=-1;j<=1;j++)box(k,-.677+j*.016,.367,w*.72*aspect,.008,.004,black);
      }else{
        box(k,-.671,.371,w*.64*aspect,.056,.014,0x623527);
        box(k,-.675,.379,w*.52*aspect,.021,.005,black);
        bulb(k,-.675,.382,.016*aspect,.005,0xb68b65);
      }
    }
    for(let j=0;j<4;j++)box(edge,-.837+j*.022,.357,.225*aspect,.011,.018,black);
    for(const dx of [-1,1])screw(edge+dx*.132*aspect,-.793,.354,.008*unit);
  }
  box(0,.892,.167,.49*aspect,.139,.14,0x101926);
  box(0,.831,.219,.43*aspect,.017,.072,steel);
  box(0,-.852,.21,4*aspect,.505,.16,black);
  box(0,-.60,.29,1.55*aspect,.05,.074,iron);
  box(0,-.574,.27,1.49*aspect,.006,.045,0x8996a2);
  // Recess the service doors below the camera and scope. Leave the span
  // under the selector empty instead of competing with its four detents.
  for(const side of [-1,1]){
    for(const [u,w] of [[.345,.35],[.64,.19],[.798,.092]]){
      const x=side*u*aspect;
      box(x,-.966,.305,w*aspect,.112,.035,0x354154);
      box(x,-.966,.325,w*aspect-.009*unit,.103,.014,black);
      box(x,-.971,.333,w*aspect-.028*unit,.083,.014,0x222e40);
      if(w>.3){
        for(const s of [-1,1])screw(x+s*w*.414*aspect,-.973,.34,.009*unit);
        box(x,-.968,.342,.126*aspect,.037,.005,black);
        box(x,-.956,.348,.108*aspect,.012,.018,0x627081);
      }else if(w>.1){
        for(let i=0;i<7;i++)box(x+(i-3)*.019*aspect,-.973,.342,.009*aspect,.057,.006,black,-.18);
      }else box(x,-.963,.342,.048*aspect,.019,.008,0x73513c);
    }
  }

  // Vector scopes drawn onto recessed instrument glass. No caption layer:
  // these are physical surfaces that foreshorten and occlude the planet.
  function scope(side){
    const glass=document.createElement('canvas');glass.width=640;glass.height=256;
    const c=glass.getContext('2d');
    c.fillStyle='#061621';c.fillRect(0,0,640,256);
    c.strokeStyle='#18424e';c.lineWidth=1;
    for(let i=0;i<640;i+=32){c.strokeRect(i,0,32,256);c.strokeRect(0,i,640,32);}
    c.lineWidth=3;c.strokeStyle='#86ffe7';c.shadowColor='#56ecff';c.shadowBlur=8;
    if(side<0){
      for(let j=-3;j<=3;j++){
        c.beginPath();c.ellipse(151,127,95,Math.abs(j)*29+3,-.42,0,pi*2);c.stroke();
      }
      c.strokeStyle='#ffbf68';c.beginPath();c.ellipse(151,127,135,45,.5,0,pi*2);c.stroke();
      c.fillStyle='#ffde88';c.fillRect(260,175,13,13);
      for(let j=0;j<18;j++){
        c.fillStyle=j%4?'#8be2cf':'#efb77d';c.fillRect(316+j*16,190,9,-30-random()*120);
      }
    }else{
      for(let i=0;i<2;i++){
        c.beginPath();for(let x=0;x<640;x+=3)c.lineTo(x,92+i*85+Math.sin(.03*x)*26+Math.cos(.1*x)*13+random()*10);
        c.stroke();c.strokeStyle='#ffbe65';
      }
    }
    c.fillStyle='#a3f5ed';for(let i=0;i<64;i++)c.fillRect(i*10,11,3,i%4===0?14:6);
    const map=new T.CanvasTexture(glass);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const w=Math.min(.74,aspect*.40),h=Math.min(.255,w*.53+.042*portrait);
    const x=side*aspect*(.344-.085*portrait),y=-(.60+h*.5)+portrait*.073;
    box(x,y,.334,w+.079*unit,h+.068,.108,steel);
    box(x,y,.395,w+.06*unit,h+.049,.057,black);
    mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,.425);
    for(const dx of [-1,1])for(const dy of [-1,1])screw(x+dx*(w*.5+.013*unit),y+dy*(h*.5+.01),.425,.007*unit);
  }
  scope(-1);scope(1);
  // The oblique view looks well past the seal. Carry the pressure shell
  // around the console with recessed access panels, a louvered return and
  // a cable chase. Use the existing instance batches, not extra passes.
  const cabin=half+.31*unit+2.54;
  // At the survey seat a corner ray can point behind the window plane.
  // Turn the shell back around the viewer instead of extending the facade.
  const length=Math.max(6,aspect*2.6+4);
  box(0,0,length,2*cabin,3,.12,iron);
  for(const side of [-1,1]) {
    box(0,side*1.47,length/2,2*cabin,.12,length,0x131e2d);
    box(0,side*1.24,.085,2*cabin,.5,.08,iron);
    box(0,side*1.16,.235,2*cabin,.095,.17,0x192537);
    box(0,side*1.16,.325,2*cabin,.013,.014,steel);
    box(side*cabin,0,length/2,.12,3,length,0x182332);
    for(let i=0;i<length-1;i++) {
      const z=.75+i;
      // Riveted ribs and recessed running lights, continuous with the vents.
      box(0,side*1.41,z,2*cabin,.09,.055,iron);
      box(side*(cabin-.07),0,z,.13,2.8,.057,iron);
      box(side*(cabin-.065),.035,z+.5,.06,1.93,.887,0x33475d);
      box(side*(cabin-.094),.035,z+.5,.037,1.84,.821,0x243244);
      box(side*(cabin-.13),.99,z+.5,.1,.092,.76,black);
      box(side*(cabin-.182),.984,z+.5,.012,.026,.65,0xce9656);
    }
    for(const y of [-.41,.41]) {
      box(side*(cabin-.153),y,length/2,.075,.083,length-.5,black);
      box(side*(cabin-.19),y,length/2,.032,.035,length-.5,brass);
    }
    const rim=half+.31*unit;
    const wall=(u,y,z,w,h,d,tint)=>box(side*(rim+u),y,z,w,h,d,tint);
    wall(1.35,0,.105,2.72,3.4,.14,iron);
    for(let i=0;i<4;i++) {
      const u=.32+i*.635;
      wall(u,.03,.188,.6,2.68,.056,0x36445a);
      wall(u,.03,.22,.548,2.64,.04,0x192537);
      for(const y of [-.81,-.005,.8]) {
        wall(u,y,.24,.503,.762,.03,0x45546a);
        wall(u,y,.256,.472,.732,.019,0x36465c);
        for(const h of [-.31,.31])for(const x of [-.19,.19])
          screw(side*(rim+u+x),y+h,.267,.01);
      }
      wall(u,.022,.274,.4,.302,.025,iron);
      wall(u,.022,.293,.37,.272,.014,black);
      for(let row=-4;row<=4;row++)wall(u,.022+row*.029,.303,.35,.012,.037,steel);
      wall(u,-.26,.273,.226,.045,.022,black);
      for(let j=-2;j<=2;j++)bulb(side*(rim+u+j*.039),-.26,.289,.024,.011,j===side?0xef9f5b:0x85ccc6);
      wall(u+.312,.01,.25,.028,2.34,.16,iron);
      wall(u+.312,.01,.336,.025,2.34,.023,steel);
      wall(u,.55,.27,.339,.027,.012,0xc7aa73);
    }
    for(const y of [-.485,.475]) {
      wall(1.24,y,.271,2.53,.086,.083,black);
      wall(1.24,y,.315,2.53,.037,.039,brass);
      for(let i=0;i<12;i++)wall(.065+i*.214,y,.326,.026,.087,.045,zinc);
    }
  }
  const hardware=new T.MeshPhongMaterial({specular:0x3c4854,shininess:21});
  batch(boxes,new T.BoxGeometry(),hardware);
  batch(caps,new T.CylinderGeometry(.83,1,1,12),new T.MeshPhongMaterial({specular:0x9badbb,shininess:37}),true);
  batch(lamps,new T.BoxGeometry(),new T.MeshBasicMaterial());
  const rimLight=new T.DirectionalLight(0x88d7ff,2.2);rimLight.position.set(-2,3,-3);
  const key=new T.DirectionalLight(0xffc382,.94);key.position.set(-4,2,1);
  const bounce=new T.PointLight(0x5ac7ff,.98,2.4,2);bounce.position.set(.29,-.66,.91);
  root.add(key,bounce,rimLight,new T.HemisphereLight(0x94bcff,0x6685af,.65));
  root.userData.illuminate=(day,t)=>{
    key.intensity=1.36+day*2.35; bounce.intensity=.64+Math.sin(t*1.2)*.035;
  };
  return root;
};
