// Shiomi, between showers. Paint in the same display space as the shop model
// so that the real lens and its cached pavement reflection see the same art.
window.NightStudio = window.NightStudio || {};
window.NightStudio.street = function(T, scene, ctx, base) {
  const fittings={},place=base({shopCat:false,fittings}),arcade=ctx.world.art==='arcade';
  const {slope:grade,horizon,floor,ocean,rain,roof}=fittings;
  const {PI,sin,cos,abs}=Math, TAU=2*PI;
  let seed=24803;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=a=>a[Math.floor(rnd()*a.length)];

  const {field,t}=floor.material.uniforms;
  // Keep the builder's hooks, clock, reflective lens, ray test and passage
  // entirely intact. All added textures are ordinary traversable uniforms.
  function paint(w,h,draw){
    const map=new T.CanvasTexture(NightQuality.paint(w,h,draw));map.anisotropy=4;return map;
  }
  function ellipse(c,color,x,y,w,h=w,a=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,a,0,TAU);c.fill();
  }
  function path(c,color,points,line=0){
    c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
    if(line){c.strokeStyle=color;c.lineWidth=line;c.stroke();}else{c.fillStyle=color;c.fill();}
  }
  function grad(c,x,y,x1,y1,...colors){
    const g=c.createLinearGradient(x,y,x1,y1);
    colors.forEach((s,i)=>Array.isArray(s)?g.addColorStop(...s):g.addColorStop(i/(colors.length-1),s));return g;
  }
  function halo(c,x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  const grain=`
    float h2(vec2 q){return fract(52.982*fract(dot(q,vec2(.06711056,.00583715))));}

    const float grade=${grade};
    uniform sampler2D field;uniform float t;varying vec3 p;`;
  // A cylindrical matte, at ~one paint sample per screen pixel from the
  // seawall. Shape the banks around a small ragged break above the rooftops.
  // Paint the cloud edges separately from the moon and the fishing town.
  // Half resolution is enough for this wash, even at the sea wall.
  const weather=document.createElement('canvas');
  weather.width=NightQuality.low?1024:2048;weather.height=weather.width*3/8;
  const airbrush=weather.getContext('2d');airbrush.scale(weather.width/4096,weather.height/1536);
  const sky=paint(4096,1536,(c,w,h)=>{
    const X=w/2-49,Y=960;
    c.fillStyle=grad(c,0,0,0,1240,[0,'#0a122d'],[.45,'#152c59'],[.625,'#215094'],[.74,'#46a1c8'],[.81,'#a59bc7'],[.875,'#fa98a5'],[.917,'#ffd389'],[1,'#f18472']);
    c.fillRect(0,0,w,h);
    halo(c,X,1105,485,'#ffa78e6b');
    for(let i=0;i<1900;i++){
      const x=rnd()*w,y=1100*rnd(),r=.5+1.75*rnd()**13;
      if(r>1.8)halo(c,x,y,11,'#5ac9ff86');
      ellipse(c,pick(['#fff4ccc1','#c5ddfe89','#fcebdc94']),x,y,r*.73,r);
    }
    // Lay a pale edge under a torn shape, then scumble bands of shadow
    // through it. Use the same outline for all the translucent washes.
    function bank(x,y,span,r,far){
      const c=airbrush;
      const contour=[], phase=rnd()*TAU;
      const n=Math.max(34,Math.ceil(span*.6));
      for(let i=-n;i<=n;i++){
        const u=i/n,g=(1-u*u),a=phase+u*8;
        const mass=g*(.65+.28*sin(a)+.17*cos(a*2.4)+.075*sin(a*5)+.036*sin(a*12)+rnd()*.074);
        contour.push([x+u*span,y-r*mass+.045*span*u]);
      }
      const bottom=[];
      for(let i=n;i>=-n;i--){
        const u=i/n,a=phase+u*14;
        bottom.push([x+u*span,y+r*(1-u*u)*(.26+.081*sin(a)+.043*sin(2.61*a)+.015*cos(a*7)+rnd()*.034)+.045*span*u]);
      }
      const shape=contour.concat(bottom);
      const edge=far?'#ffdeb7':'#ffbfaf';
      path(c,edge+'78',shape);
      c.save();c.translate(-1,-Math.max(1,r*.02));
      const cols=far?['#8e75af','#9661a0','#eb889a','#ffb891']:y>810?['#277fa6','#394e9a','#6962a0','#e08da1']:['#0d2246','#142a59','#1f4978','#6198b2'];
      path(c,grad(c,0,y-r,0,y+r*.35,...cols),shape);c.clip();
      for(let j=0;j<72;j++){
        const u=rnd()-.5,xx=x+u*span*2,yy=y+(rnd()*1.45-1)*r;
        ellipse(c,pick([cols[0]+'65',cols[2]+'51',cols[3]+'35']),xx,yy,span*(.03+rnd()*.25),r*(.02+rnd()*.14),.064+rnd()*.085);
      }
      c.restore();
    }
    for(let i=0;i<112;i++){
      const x=rnd()*w, y=975+rnd()*136,r=4+68*rnd()**3;
      if(abs(x-X)<220&&y<1025)continue;
      bank(x,y,36+rnd()*209,r,true);
    }
    for(let i=0;i<75;i++){
      const x=rnd()*w, y=280+710*rnd(),r=24+rnd()**2*165;
      if(abs(x-X)<590&&y>684)continue;
      bank(x,y,r+70+rnd()*209,r,false);
    }
    for(const s of [-1,1]){
      for(let i=0;i<17;i++){
        const x=X+s*(147+rnd()*795),y=725+rnd()*300;
        bank(x,y,Math.min(abs(x-X)-77,51+rnd()*351),18+103*rnd()**2,false);
      }
      bank(X+s*238,s<0?933:881,182,85,false);
      bank(X+s*162,s<0?1023:1003,124,18,true);
      bank(X+s*193,s<0?1033:1021,115,11,true);
    }
    bank(X-168,817,342,110,false);bank(X+338,750,463,185,false);
    halo(c,X,Y,224,'#72e5fab3');halo(c,X,Y,134,'#90e2ffcc');halo(c,X,Y,70,'#ffeda4d0');
    ellipse(c,'#fffbd6',X,Y,31);ellipse(c,'#fffef1',X-1,Y-3,28);
    for(let j=0;j<70;j++){
      const x=X+(rnd()-.5)*980, y=802+314*rnd();
      if(abs(y-Y)<39&&abs(x-X)<130)continue;
      ellipse(c,y<935?'#80d8ff48':'#ffe3c574',x,y,9+rnd()*62,.39+rnd()**4*3.5,.035);
    }
    // Foothills grow more detailed, cooler and darker toward the boats.
    for(let i=0;i<5;i++){
      const ridge=[],tops=['#c27391','#94588c','#5b5689','#334677','#172e55'];
      for(let x=0;x<=w;x++){
        const d=x-X,f=x+i*417;
        const rise=.8+.28*cos(f*.012)+.18*sin(f*.026)+.085*cos(f*.064)+.04*sin(f*.171)+.019*cos(f*.376);
        const y=1160+12*i-(129-22*i)*(.19+.81*Math.min(1,abs(d+(i-1)*50)/415))*rise-rnd()*(1+i);
        ridge.push([x,y]);
      }
      path(c,grad(c,0,1040+i*26,0,1215,tops[i],['#ffbc8d','#f99c8c','#b97393','#696192','#254367'][i]),[[0,h],...ridge,[w,h]]);
      for(let j=0;j<850;j++){
        const [x,y]=ridge[Math.floor(rnd()*w)];
        path(c,tops[i]+'4a',[[x,y],[x+2+rnd()*8,y+3],[x+21,y+29],[x+18,y+28]]);
      }
      if(i<2)continue;
      for(let x=0;x<w;){
        const y=1200-rnd()**2*65;
        if(y>ridge[x][1]+6){
          const width=4+Math.round(rnd()*11);
          c.fillStyle=pick(['#172e56','#39567b','#2a3660','#292d54']);c.fillRect(x,y,width,11);
          c.fillStyle='#1e2447';c.fillRect(x-1,y,width+2,2);
          const col=pick(['#ffb263','#fddab1','#f99475','#71daff']);
          if(rnd()<.41)halo(c,x+2,y+3,12,col+'94');
          c.fillStyle=col;for(let j=1;j<width;j+=3)if(rnd()<.78)c.fillRect(x+j,y+3,1.8,1.68);
        }
        x+=1+Math.floor(rnd()*7);
      }
    }
    // The harbour ends far behind the pier. Hide the join to the real sea.
    c.fillStyle=grad(c,0,1198,0,1218,'#42588600','#425886');c.fillRect(0,1198,w,340);
  });
  const clouds={value:new T.CanvasTexture(weather)};
  const panorama=`
    uniform sampler2D sky,clouds;
    vec3 dusk(vec2 uv){
      vec3 paint=texture2D(sky,uv).rgb;
      // The lower band drifts more slowly. Keep the break in the cloud
      // over the bay; taper the moving layer out above the mountain crests.
      float gap=smoothstep(.315,.52,uv.y);
      vec2 shift=vec2(.034*sin(t*.094)+gap*.012*sin(t*.16),.002*sin(t*.31));
      vec4 wash=texture2D(clouds,uv-shift);
      float amount=wash.a*smoothstep(.30,.347,uv.y);
      float shine=length((uv-vec2(.48804,.375))*vec2(2.6667,1.));
      vec3 rim=vec3(.11,.29,.32)*exp(-shine*13.);
      return mix(paint,wash.rgb+rim,amount*(.98-.55*exp(-shine*30.)));
    }
    vec2 bearing(vec3 dir){
      return vec2(.5+.29296875*atan(dir.x,-dir.z),.21875+.78125*atan(dir.y,length(dir.xz)));
    }`;
  horizon.material.uniforms.sky.value.dispose();horizon.material.uniforms.sky.value=sky;
  horizon.material.uniforms.clouds=clouds;
  horizon.material.fragmentShader=grain+panorama+`
    void main(){
      vec2 uv=bearing(p-cameraPosition);
      vec3 daub=texture2D(field,uv*vec2(5.,9.)).rgb-.5;
      uv+=(daub.xy*.0022+texture2D(field,uv*23.).gb*.001)*smoothstep(.238,.38,uv.y);
      vec3 c=dusk(uv);
      float veil=texture2D(field,uv*vec2(8.,.84)+vec2(t*.002,0.)).y;
      c+=vec3(.08,.09,.13)*daub.y+vec3(.05,.068,.091)*smoothstep(.48,.71,veil);
      gl_FragColor=vec4(c,1.);
    }`;
  // The last local rounds the bay on the far breakwater. Keep the train
  // and viaduct on a separate depth plane from both pier and mountains.
  const train=paint(1024,160,(c,w,h)=>{
    for(let car=0;car<2;car++){
      c.save();c.translate(car*512,0);
      c.fillStyle='#213054';c.fillRect(2,53,508,91);
      c.fillStyle='#518698';c.fillRect(5,36,502,94);
      c.fillStyle='#fff0c9';c.fillRect(4,39,504,8);
      c.fillStyle='#183451';c.fillRect(6,46,500,62);
      c.fillStyle='#e1543b';c.fillRect(6,105,500,19);
      for(const x of [75,365]){
        c.fillStyle='#374564';c.fillRect(x,23,99,13);
      }
      for(let j=0;j<15;j++){
        const x=15+32.5*j;
        c.fillStyle=grad(c,0,53,0,94,'#fffde1','#ffcb6e');
        c.fillRect(x,53,j%6?27:20,41);
        if(j%3){
          const m=x+(j%2?17:10);
          ellipse(c,'#89585c',m,81,6.5);ellipse(c,'#89585c',m,94,10,9);
        }
        halo(c,x+14,71,29,'#ffbc6790');
      }
      const x=car?502:10;
      ellipse(c,car?'#fff9c2':'#fc5140',x,106,9);
      halo(c,x,106,68,car?'#ffd879da':'#ff5226c0');c.restore();
    }
  });
  const crossing=`float railX(){return mod(122.+t*4.29,282.)-141.;}`;
  const viaduct=new T.Mesh(new T.PlaneGeometry(272,7.1),new T.ShaderMaterial({
    uniforms:{train:{value:train},t,field},vertexShader:horizon.material.vertexShader,
    fragmentShader:grain+crossing+`
      uniform sampler2D train;
      void main(){
        float y=p.y-(${ocean.position.y});
        float x=mod(p.x,12.)-6.;
        vec2 uv=vec2((p.x-railX())/21.+.5,(y-1.34)/3.21);
        vec4 car=texture2D(train,uv);
        float wire=abs(y-5.51-.018*pow(6.-abs(x),2.));
        vec3 rail=vec3(.131,.198,.322);
        float a=0.;
        if(y<1.49&&(y>.93||abs(x)<.72))a=.92;
        if(abs(uv.x-.5)<.5&&car.a>.25){rail=car.rgb;a=1.;}
        if((abs(x)<.128&&y<6.64)||wire<.051)a=.76;
        if(abs(x)<.128&&y<6.64)rail=vec3(.124,.198,.33);
        if(a<.1)discard;
        gl_FragColor=vec4(mix(vec3(.346,.415,.61),rail,.82*a),1.);
      }`}));
  viaduct.position.set(0,ocean.position.y+3.55,-108);scene.add(viaduct);
  // Break the painted sky into ribbons. Four sloping shadow patches are
  // attached to the hulls; each point light has its own glitter path.
  ocean.material.uniforms={field,t,sky:{value:sky},clouds};
  ocean.material.fragmentShader=grain+panorama+crossing+`
    vec3 hull(vec2 q,vec2 center,float yaw,float scale,vec2 offset){
      vec2 a=(q-center+offset*.58)/scale;
      a.x+=a.y*yaw;
      float hull=length(a*vec2(.312,.73));
      float wake=(1.-smoothstep(.78,1.23,hull));
      float light=exp(-.85*abs(a.y-1.2)-2.2*abs(a.x+.41));
      return vec3(wake,light,1.-smoothstep(.015,.12,abs(hull-.83)));
    }
    void main(){
      vec2 q=p.xz;
      vec3 a=texture2D(field,q*vec2(.025,.21)+vec2(t*.012,t*.024)).rgb-.5;
      vec3 b=texture2D(field,q*vec2(.12,.57)-vec2(t*.013,t*.031)).rgb-.5;
      vec3 d=texture2D(field,q*vec2(.32,1.67)+vec2(t*.025,t*.035)).rgb-.5;
      float wave=a.g+b.x*.88+d.b*.68;
      float distanceFade=smoothstep(22.,116.,-q.y);
      vec3 c=mix(vec3(.019,.125,.235),vec3(.161,.364,.542),smoothstep(-.18,.2,wave));
      c+=vec3(.04,.092,.122)*smoothstep(.083,.105,wave);
      vec2 uv=bearing(p-cameraPosition);float beam=(uv.x-.5)/.29296875;
      vec2 curl=vec2(.008*(a.y+b.g),.274-.47*uv.y+.23*wave);
      vec3 reflection=dusk(vec2(uv.x+curl.x,.22+abs(curl.y)));
      c=mix(c,reflection*vec3(.85,.81,1.13),.24+.36*smoothstep(-.063,.176,wave));
      vec3 boats=hull(q,vec2(-3.81,-30.),.38,1.,b.rg)+hull(q,vec2(8.,-33.),-.64,1.17,b.rg)
                +hull(q,vec2(1.067,-42.),-1.46,.76,b.rg)+hull(q,vec2(-13.4,-40.),-.16,.71,b.rg);
      c*=1.-.7*boats.x;
      float tower=abs((q.x-cameraPosition.x)-(q.y-cameraPosition.z)*(4.36-cameraPosition.x)/(-48.-cameraPosition.z)+a.x*2.+d.r*1.47);
      float moon=abs(beam+.041+.187*b.g+.22*a.x+.172*d.r);
      float spark=smoothstep(.07,.131,b.y+a.b+d.g);
      float shore=pow(max(0.,cos((q.x+22.8+a.z*1.2+b.x)*3.2725)),6.)*smoothstep(30.,48.,-q.y);
      c+=vec3(.71,.98,1.1)*exp(-moon*16.)*(.37+spark)*(1.-boats.x);
      c+=vec3(1.,.54,.215)*(shore*.78+exp(-1.21*tower)+boats.y*3.)*(.13+spark*.94);
      c+=vec3(.52,.81,.97)*(smoothstep(.32,.4,wave)*.38+boats.z*.65)*spark;
      c=mix(c,vec3(.259,.345,.525),smoothstep(.32,1.,distanceFade));
      float farWater=smoothstep(49.,80.,-q.y)*(1.-smoothstep(110.,154.,-q.y));
      c+=vec3(.144,.21,.225)*farWater*wave;
      float local=q.x-cameraPosition.x-(railX()-cameraPosition.x)*(q.y-cameraPosition.z)/(-108.-cameraPosition.z);
      float windows=.5+.45*sin(local*6.3+a.x*9.);
      c+=vec3(.66,.349,.09)*(1.-smoothstep(7.,11.,abs(local)))*windows*spark*smoothstep(56.,104.,-q.y);
      gl_FragColor=vec4(c,1.);
    }`;

  // Only replace geometry on the street. The fleet shares its finishes,
  // but carries its own pennants, rigging and lights on the moving group.
  const {timber,solid,plank,citrus,crumbs,paper,leaf,triangle,creeper,prints}=fittings;
  const pieces=scene.children.filter(o=>o.isInstancedMesh);
  const families=new Map([[timber,'wood'],[solid,'solid'],[plank,'stone'],[citrus,'fruit'],[crumbs,'panko']]);
  const air=`
    vec3 atmos(vec3 c){
      float dist=length(p-cameraPosition);
      float sea=smoothstep(20.,28.,-p.z);
      vec3 veil=mix(vec3(.345,.58,.84),vec3(.73,.55,.78),smoothstep(12.,45.,dist));
      float damp=1.-exp(-max(0.,dist-2.)*mix(.021,.008,sea));
      vec3 tint=mix(vec3(.024,.029,.105),vec3(.065,.046,.064),smoothstep(.1,.45,c.r));
      c=max(vec3(.0),c*tint*.38+c*vec3(1.014,.99,1.01)-.036)+tint*.69;
      return mix(c,veil,damp);
    }`;
  const wetLight=`
    vec3 lit(vec3 pigment,vec3 N,vec3 eye,float height,vec3 dab,float rim){
      float sx=sign(p.x),z=mod(p.z+6.1,4.9)-2.45;
      float harbour=smoothstep(20.,23.,-p.z);
      vec3 L=vec3(sx*2.39-p.x,2.038-height,-z*.39);
      vec3 l=normalize(L);
      float facing=dot(l,N)+.21*dab.r;
      float falloff=1./(1.+1.21*dot(L,L));
      float awning=1.-smoothstep(2.27,2.68,height+.04*dab.x);
      float pool=(1.-harbour)*awning;
      float lamp=exp(-2.4*abs(abs(z)-1.79)-abs(abs(p.x)-2.05)-1.66*abs(height-2.05))*(1.-harbour);
      float wrap=pool*(.31+.69*max(0.,facing)+.67*smoothstep(.01,.34,facing))*falloff;
      vec3 cool=vec3(.24,.407,.677)*(.86+.32*N.y+.13*N.z)+vec3(.012,.10,.16)*harbour;
      vec3 warm=vec3(1.35,.748,.305)*wrap+vec3(1.,.393,.105)*lamp;
      float floorGlow=pool*exp(-abs(height-.61)*2.54)*smoothstep(1.86,2.43,abs(p.x))*max(0.,-N.x*sx);
      float shine=pow(max(0.,dot(normalize(l+eye),N)),24.);
      vec3 c=pigment*(cool+warm+vec3(.71,.331,.154)*floorGlow);
      c+=vec3(.49,.302,.158)*shine*wrap+vec3(.061,.16,.228)*rim*(.16+max(0.,N.y));
      c+=vec3(.082,.026,.018)*floorGlow+vec3(.075,.021,.003)*wrap;
      c*=.42+.58*smoothstep(.0,.52,height+harbour);
      // Blue-grey stone receives a fan of glints and reflected pier light.
      if(harbour>.0){
        float below=smoothstep(22.,25.,-p.z);
        float a=fract((p.x+22.8)/1.92+.5)-.5;
        c+=harbour*vec3(.184,.128,.074)*exp(-abs(a*5.))*smoothstep(45.,47.,-p.z);
        c+=harbour*vec3(.16,.165,.237)*max(.0,N.y)*(.82+dab.r);
        c+=vec3(.07,.12,.178)*below*rim;
        // Salt stains on the seawall and dashes of cabin light along the gunwales.
        float water=p.y-(${ocean.position.y});
        float deck=smoothstep(.34,.57,water)*(1.-smoothstep(.6,.83,water));
        c+=vec3(.232,.134,.052)*deck*below*(1.-smoothstep(44.,47.,-p.z));
        c+=vec3(.303,.19,.09)*exp(-abs(water-.761)*13.)*below*max(0.,N.z);
        c*=1.-.18*smoothstep(46.,47.,-p.z)*smoothstep(.07,.156,dab.r);
      }
      return c;
    }`;
  const details={
    wood:`
      vec2 fibre=texture2D(field,st*vec2(1.6,.082)+dab.xy*.017).rg-.5;
      float lip=1.-smoothstep(0.,.025,min(edges.x,edges.y));
      float brush=smoothstep(.034,.11,dab.z)-smoothstep(.08,.19,dab.x);
      c*=.9+fibre.x*.61+fibre.y*.46+.31*dab.y+.063*brush+.27*lip;
      c=lit(c,N,eye,height,dab,rim);
      c+=vec3(.154,.102,.065)*lip*(.22+max(.0,N.y));`,
    solid:`
      c=lit(c*(.98+.35*dab.x),N,eye,height,dab,rim);
      c+=vec3(.051,.079,.07)*smoothstep(.5,1.,N.y);`,
    stone:`
      float line=smoothstep(.0,.053,abs(fract(p.z*2.2)-.5));
      c=(vec3(.151,.177,.229)+.23*dab.y+vec3(.45,.192,.077)*(.46+.44*cos((p.z+3.65)*1.284)))
        *(.45+.55*line)*(.34+.66*smoothstep(.0,.49,3.36-abs(p.x)))*(.27+.73*N.y);`,
    fruit:`
      vec3 pores=texture2D(field,st*vec2(2.1,.64)).rgb-.5;
      float value=N.y*.87+N.z*.15+N.x*.12+dab.r*.47+pores.y*.18-.21;
      float top=smoothstep(.071,.29,value),pool=smoothstep(.63,.72,value);
      vec3 shadow=mix(vec3(.242,.132,.165),vec3(.812,.518,.405),smoothstep(-.47,.27,value));
      c*=shadow+vec3(.23,.338,.19)*top+vec3(.097,.137,.11)*pool;
      c+=vec3(.08,.066,.024)*pool+pores.r*.17+smoothstep(.17,.24,pores.b)*.063;
      c+=vec3(.128,.129,.095)*rim;
      float glint=dot(normalize(eye+normalize(vec3(.38,1.,-.57))),N)+.046*pores.g;
      c+=vec3(.934,.789,.545)*(.158*smoothstep(.91,.97,glint)+.68*smoothstep(.985,.993,glint));
      c*=.76+.24*smoothstep(.03,.17,min(st.y,1.-st.y));`,
    panko:`
      vec3 toasted=texture2D(paint,st*vec2(1.,1.)).rgb;
      float light=N.y+.22*N.z+.38*toasted.g;
      c=toasted*mix(vec3(.282,.134,.118),vec3(.953,.712,.415),smoothstep(-.33,.61,light));
      c+=vec3(.156,.194,.137)*smoothstep(.69,.96,light)+vec3(.087,.078,.047)*smoothstep(.46,.67,toasted.g);
      c+=vec3(.22,.113,.045)*rim+.36*dab.y;`
  };
  for(const [m,kind] of families){
    m.fragmentShader=grain+air+wetLight+`
      varying vec3 n,col;varying vec2 st;uniform sampler2D paint;
      void main(){
        vec3 eye=normalize(cameraPosition-p),N=normalize(n),c=col;
        vec3 dab=texture2D(field,(p.xz+vec2(.48,.83)*p.y)*vec2(.39,.92)).rgb-.5;
        float height=p.y-grade*p.z;
        float rim=pow(max(.0,1.-abs(dot(eye,N))),3.);
        vec2 edges=min(st,1.-st);
        ${details[kind]}
        gl_FragColor=vec4(atmos(c),1.);
      }`;
  }
  for(const piece of pieces){
    const kind=families.get(piece.material);
    if(kind==='fruit'||kind==='panko')piece.geometry=new T.SphereGeometry(1,NightQuality.low?10:16,NightQuality.low?7:10);
  }

  // Printed matter. A wave-and-flower maker's mark recurs on shop signs,
  // wrapping paper, the roof lights and the ribbed festival lanterns.
  function ume(c,x,y,r,color,center){
    for(let i=0;i<5;i++){
      const a=i*TAU/5;
      ellipse(c,color,x+sin(a)*r*.581,y-cos(a)*r*.581,r*.337,r*.415,a);
    }
    ellipse(c,center,x,y,r*.242);
    ellipse(c,color,x,y,r*.13);
  }
  function type(c,text,x,y,h,maxWidth,color){
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
    c.font=`bold ${h}px "Yu Mincho", "MS Mincho", serif`;
    c.fillText(text,x,y+h*.064,maxWidth);
  }
  function waves(c,x,y,w,r,color){
    c.lineWidth=r*.059;c.strokeStyle=color;
    for(let k=0;k<3;k++)for(let u=x-r*(k%2);u<=x+w+r;u+=r*2){
      for(let j=1;j<=4;j++){
        c.beginPath();c.arc(u,y+k*r*.59,r*j*.25,-PI*.85,-PI*.15);c.stroke();
      }
    }
  }
  function printOn(m,map){m.uniforms.paint.value?.dispose();m.uniforms.paint.value=map;}
  function plaque(text,blue){
    return paint(224,640,(c,w,h)=>{
      const ink=blue?'#ffe9aa':'#581f26',wash=blue?'#0f4456':'#ffe3a9';
      c.fillStyle=grad(c,0,0,0,h,...(blue?['#102a49','#1d6b70','#193951']:['#c34e38','#ffdc91','#fff5bf','#ffcc84','#de8054']));c.fillRect(0,0,w,h);
      for(const [i,b] of [[5,7],[14,2]]){c.lineWidth=b;c.strokeStyle=ink;c.strokeRect(i,i,w-2*i,h-2*i);}
      ume(c,112,57,30,ink,wash);
      c.globalAlpha=.62;waves(c,14,593,w-28,29,ink);c.globalAlpha=1;
      const step=465/text.length;
      [...text].forEach((ch,j)=>type(c,ch,w/2,87+step*(j+.5),Math.min(step,144),172,ink));
      for(let j=0;j<1800;j++){
        c.fillStyle=pick(['#592a291c','#fce7b521']);c.fillRect(rnd()*w,rnd()*h,1+rnd()*4,1+rnd()*6);
      }
    });
  }
  function ticket(text,veg){
    return paint(384,144,(c,w,h)=>{
      const ink=veg?'#144345':'#57272c',red='#ba3826';
      c.fillStyle=grad(c,0,0,w,h,'#f9dea8','#fff6d9','#ffedc5','#f0b977');c.fillRect(0,0,w,h);
      c.lineWidth=3;c.strokeStyle=veg?'#467068':'#992f1c';c.strokeRect(7,7,w-14,h-14);
      c.globalAlpha=.18;waves(c,0,139,w,21,ink);c.globalAlpha=1;
      if(text.includes(' ')){
        const [name,price]=text.split(' ');
        type(c,name,94,72,77,137,ink);type(c,price,266,72,70,179,red);
      }else{
        type(c,text,192,72,86,277,ink);
        for(const x of [34,350])ume(c,x,75,17,red,'#fff3c9');
      }
    });
  }
  const marks=paint(1280,256,c=>{
    for(const [i,glyph] of [...'肉青麺茶花'].entries()){
      const x=128+i*256;
      c.strokeStyle='#371728';c.lineWidth=9;
      c.beginPath();c.arc(x,128,111,0,TAU);c.stroke();
      if(i===4)ume(c,x,128,82,'#361528','#f6995c');
      else type(c,glyph,x,129,157,166,'#361528');
      for(const k of [-1,1])ellipse(c,'#35162a',x+95*k,128,5);
    }
  });
  const curtain=new T.PlaneGeometry(1,1,14,7),stamp=new T.Matrix4();
  for(const o of pieces){
    const m=o.material,print=prints.get(m);
    if(print?.kind==='plaque'||print?.kind==='ticket'){
      o.getMatrixAt(0,stamp);
      const pos=new T.Vector3().setFromMatrixPosition(stamp),s=Math.sign(pos.x);
      const bay=Math.round((-3.65-pos.z)/4.9);
      printOn(m,print.kind==='ticket'?ticket(print.text,s<0):plaque(print.text,bay===0?s<0:(bay+s)%3!==0));
    }else if(print?.kind==='gate'){
      printOn(m,paint(1024,192,(c,w,h)=>{
        c.fillStyle=grad(c,0,0,0,h,'#8a3927','#ffe293','#fff2bf','#ffbe68');c.fillRect(0,0,w,h);
        const ink=arcade?'#164356':'#57182a';
        c.strokeStyle=ink;c.lineWidth=8;c.strokeRect(9,9,w-18,h-18);
        for(const x of [77,w-77]){ume(c,x,96,38,'#ad351c','#ffdf9a');}
        [...print.text].forEach((ch,j)=>type(c,ch,w/2+(j-2)*154,96,132,137,ink));
        c.globalAlpha=.3;waves(c,0,194,w,24,ink);
      }));
    }else if(m===paper){
      printOn(m,marks);
      o.geometry=new T.SphereGeometry(1,24,18);
      m.fragmentShader=grain+air+`
        varying vec3 n,col;varying vec2 st;uniform sampler2D paint;
        void main(){
          vec3 N=normalize(n);
          float z=floor((-1.2-p.z)/4.9),s=sign(p.x);
          float glyph=z==0.?step(.0,-s):z==1.?2.+step(.0,s):4.;
          float angle=atan(N.x,N.z)+s*.63;
          vec2 card=vec2(fract(angle/3.14159+.5)*2.-.5,(st.y-.5)*3.22+.5);
          vec4 mark=texture2D(paint,vec2((glyph+clamp(card.x,.0,1.))*.2,card.y));
          float rib=fract(st.y*31.);
          float heat=sin(st.y*3.14159);
          vec3 c=mix(vec3(.54,.027,.076),vec3(1.25,.379,.072),heat);
          c+=vec3(.03,.25,.126)*heat*heat+vec3(.0,.203,.204)*step(.6,col.g);
          c*=.96+.31*texture2D(field,st*vec2(2.12,.41)).g-.29*smoothstep(.246,.52,abs(rib-.5));
          c*=1.-.76*step(.281,abs(st.y-.5))*(1.-step(.309,abs(st.y-.5)));
          c=mix(c,mark.rgb,mark.a*.91);
          gl_FragColor=vec4(atmos(c),1.);
        }`;
    }else if(print?.kind==='cloth'){
      o.geometry=curtain;
      m.vertexShader=`uniform float t;varying vec3 p;varying vec2 st;
        void main(){
          st=uv;vec3 q=position;
          float phase=instanceMatrix[3].z*3.+2.2*t;
          float loose=1.-uv.y;
          q.z+=.019*sin(uv.x*14.+uv.y*1.35)+loose*(.052+.038*sin(phase+.66*uv.x+2.*loose));
          q.y+=.014*loose*sin(phase+uv.x*8.);
          p=(instanceMatrix*vec4(q,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`;
      m.fragmentShader=grain+air+`
        uniform sampler2D paint;varying vec2 st;
        void main(){
          vec3 c=texture2D(paint,st).rgb;
          vec2 base=st*vec2(5.,6.);
          float w=length(vec2(fract(base.x)-.5,base.y));
          float wave=(1.-smoothstep(.1,.16,abs(fract(w*5.)-.5)))*(1.-step(.73,w));
          float stitch=step(.037,st.y)-step(.046,st.y)+step(.91,st.y)-step(.92,st.y);
          c=mix(c,vec3(1.,.721,.357),.72*stitch+.42*wave);
          c*=.89+.22*sin(st.x*14.+st.y*1.35)+.096*cos(st.x*27.)+.33*(texture2D(field,st*vec2(1.12,.67)).g-.5);
          c+=vec3(.104,.015,.031)*(.54+.46*cos(p.z*2.2));
          c*=1.-.46*smoothstep(.64,1.,st.y);
          gl_FragColor=vec4(atmos(c),1.);
        }`;
    }
  }
  if(arcade){
    // The iron barrel vault is glazed like a lamp shade; a mother-of-pearl
    // river at the crown, citrus & enamel in the margins, soldered seams.
    const glass=paint(1024,2048,(c,w,h)=>{
      c.fillStyle=grad(c,0,0,w,0,'#182f49','#22717a','#52b4b3','#f0dfae','#52b4b3','#22717a','#182f49');c.fillRect(0,0,w,h);
      const lead='#133946',honey='#edab55',ivory='#ffebb5';
      for(let i=0;i<24;i++){
        const y=i*h/24,dy=h/24;
        for(let j=0;j<16;j++){
          const x=j*64;
          c.fillStyle=pick(['#abe0cd27','#f3f4cb34','#c6f0ff1c','#0c4b562c']);c.fillRect(x,y,64,dy);
          c.lineWidth=1.55;c.strokeStyle=lead;c.strokeRect(x,y,64,dy);
        }
        for(const x of [240,784]){
          const cx=x,cy=y+dy*.5;
          c.fillStyle='#1c515e';c.fillRect(x-50,y,100,dy);
          for(const d of [-1,1]){c.fillStyle=honey;c.fillRect(x-2+d*46,y,4,dy);}
          path(c,honey,[[cx-41,cy],[cx,y],[cx+41,cy],[cx,y+dy]]);
          ume(c,cx,cy,24,lead,ivory);
        }
        for(const x of [368,656]){
          c.lineWidth=2.4;c.strokeStyle=lead;
          c.beginPath();c.arc(x,y,41,0,PI);c.stroke();
          c.beginPath();c.arc(x,y+dy,41,PI,TAU);c.stroke();
          ellipse(c,lead,x,y+dy/2,13);ellipse(c,honey,x,y+dy/2,10);
        }
        for(const x of [448,576]){
          path(c,lead,[[x-16,y],[x,y-31],[x+16,y],[x,y+31]]);
          path(c,ivory,[[x-12,y],[x,y-25],[x+12,y],[x,y+25]]);
        }
      }
      for(let i=0;i<5500;i++){
        const x=rnd()*w,y=rnd()*h;
        ellipse(c,pick(['#acd9e72f','#fffddb37','#12577a18']),x,y,2+rnd()*9,1+rnd()*4,.42);
      }
    });
    printOn(roof,glass);
    roof.fragmentShader=grain+`
      varying vec2 st;uniform sampler2D paint;
      void main(){
        vec3 bead=texture2D(field,st*vec2(3.,7.)).rgb-.5;
        vec3 cloud=texture2D(field,st*vec2(.36,1.16)+vec2(.019*t,.003*t)).rgb-.5;
        vec3 c=texture2D(paint,st+bead.xy*.003).rgb;
        c*=.952+cloud.x*.84+bead.r*.46;
        c+=vec3(.119,.21,.18)*smoothstep(.096,.17,bead.g);
        c+=vec3(.241,.099,.026)*smoothstep(11.,21.,-p.z);
        gl_FragColor=vec4(c,1.);
      }`;
    // Festival miniature koinobori. Replace only the arcade's bunting;
    // pennants on the fishing boats retain their original silhouettes.
    const fish=paint(768,512,c=>{
      const white='#ffe5ab',navy='#1d2d4b';
      for(let i=0;i<3;i++){
        c.save();c.translate(256*i,0);
        const hue=['#c03627','#1c7292','#df8021'][i];
        path(c,hue,[[31,0],[225,0],[234,138],[211,271],[183,395],[237,502],[125,463],[17,502],[69,395],[31,275],[22,141]]);c.clip();
        c.fillStyle=white;c.fillRect(0,12,256,16);
        for(let j=0;j<6;j++){
          for(let x=-32+(j%2)*32;x<281;x+=64){
            ellipse(c,white,x,372-34*j,36,37);ellipse(c,hue,x,367-34*j,31,34);
          }
        }
        path(c,white,[[0,147],[128,183],[256,147],[256,171],[128,208],[0,171]]);
        for(const [r,col] of [[61,navy],[56,white],[38,'#ffc653'],[26,navy]])ellipse(c,col,119,101,r);
        ellipse(c,'#ffffe7',111,91,9);
        for(let j=-3;j<=3;j++)path(c,white,[[128+j*12,406],[128+j*33,498]],5);
        c.restore();
      }
    });
    const streamer=new T.PlaneGeometry(1,1,3,10);
    const scales=new T.ShaderMaterial({uniforms:{t,field,fish:{value:fish}},side:T.DoubleSide,
      vertexShader:`uniform float t;varying vec3 p;varying vec2 st;varying float index;
        void main(){
          st=uv;vec3 q=position;q.y-=.5;
          if(abs(instanceMatrix[3].x)>1.48){gl_Position=vec4(2.,2.,2.,1.);return;}
          index=mod(floor(instanceMatrix[3].x/.318+.5),3.);
          float phase=2.1*t+q.y*4.26+instanceMatrix[3].x*4.3;
          q.y*=1.63;q.x+=q.y*(.084+.051*sin(phase));q.z+=q.y*.042*sin(phase);
          p=(instanceMatrix*vec4(q,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,
      fragmentShader:grain+air+`
        varying vec2 st;varying float index;uniform sampler2D fish;
        void main(){
          vec4 c=texture2D(fish,vec2((st.x+index)/3.,st.y));
          if(c.a<.45)discard;
          float fold=.82+.18*sin(st.x*3.14159)+.08*sin(st.y*11.+t*2.1);
          gl_FragColor=vec4(atmos(c.rgb*fold),1.);
        }`});
    // Printed citrus pennants and plain bunting are separate instance batches.
    for(const flags of pieces)if(flags.geometry===triangle){
      flags.geometry=streamer;flags.material=scales;
    }
  }

  // Rain-weighted leaves. One folded & serrated blade mesh, with a vein
  // field and a free tip. Foliage, panko garnish and fruit use the same
  // species, but a leaf on a tray should not be flapping in the wind.
  const leaves=pieces.find(o=>o.geometry===leaf);
  const blade=new T.BufferGeometry(),points=[],uvs=[],faces=[];
  for(let i=0;i<=10;i++){
    const u=i/10,w=(.29+(i%2)*.054)*(sin(u*PI)**.65)*(1.49-u);
    for(let k=-1;k<=1;k++){
      points.push(k*w,-u,.18*sin(u*PI)+(k===0?.054:-.03)*w*4);
      uvs.push(k*.5+.5,u);
      const n=i*3+k+1;
      if(i<10&&k<1)faces.push(n,n+3,n+1,n+1,n+3,n+4);
    }
  }
  blade.setAttribute('position',new T.Float32BufferAttribute(points,3));
  blade.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));blade.setIndex(faces);
  // On the painted vines the top edge is fixed, while each loose blade
  // starts at UV zero. Keep the cutout colour and alpha on the vine panels.
  const breeze=panel=>`uniform float t;varying vec3 p,col,n;varying vec2 st;
      void main(){
        vec3 q=position;st=uv;col=instanceColor;
        ${panel?'n=normalize(mat3(instanceMatrix)*normal);':''}
        vec3 root=instanceMatrix[3].xyz;
        float wind=sin(1.67*t+root.y*3.1+root.z*2.7)+.45*cos(3.17*t-root.z*.84);
        float loose=${panel?'1.-uv.y':'uv.y'};
        q.z+=loose*loose*${panel?'.037':'.114'}*wind*smoothstep(1.51,2.15,root.y-root.z*${grade});
        p=(instanceMatrix*vec4(q,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`;
  const vines=pieces.find(o=>o.material===creeper);
  vines.geometry=new T.PlaneGeometry(1,1,1,5);
  creeper.vertexShader=breeze(true);
  leaves.geometry=blade;
  leaves.material=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t,field},
    vertexShader:breeze(false),
    fragmentShader:grain+air+`
      varying vec3 col;varying vec2 st;
      void main(){
        float h=p.y-p.z*grade;
        float nerve=1.-smoothstep(.013,.029,abs(st.x-.5));
        float v=fract(st.y*6.-abs(st.x-.5)*1.18);
        float veins=1.-smoothstep(.03,.083,abs(v-.5));
        float lamp=1.-smoothstep(.12,1.59,abs(h-1.92));
        float sun=texture2D(field,st*.27+p.z*.05).r;
        vec3 c=col*(vec3(.25,.562,.73)+vec3(.835,.48,.045)*lamp);
        c*=.41+.49*sun+.22*step(.49,st.x)+.31*st.y+.38*nerve+.13*veins;
        c+=vec3(.15,.19,.21)*smoothstep(.86,1.,st.x);
        c+=vec3(.314,.256,.119)*smoothstep(.647,.71,sun)*st.y;
        gl_FragColor=vec4(atmos(c),1.);
      }`});

  // A loose second layer of garden colour. Paint separate nodding heads
  // and individual vines so the silhouettes can slip past one another.
  const garden=paint(1024,512,c=>{
    function sprig(x,y,r,turn,sun){
      c.save();c.translate(x,y);c.rotate(turn);c.scale(r,r);
      const leaf=[[0,0],[-.23,.19],[-.31,.56],[-.26,.51],[-.15,.78],[.1,1],[.26,.74],[.32,.56],[.31,.31],[.22,.09]];
      path(c,sun?pick(['#66a379','#56895c','#3f9c8f','#87a850']):pick(['#113b45','#182c4b','#144c52','#1e5754']),leaf);
      path(c,'#192b436f',[[0,0],[.1,1],...leaf.slice(6)]);
      path(c,sun?'#ffde7893':'#73b49b80',[[0,0],[.04,.6],[.1,1]],.031);
      ellipse(c,'#a8d7cf9e',-.15,.24,.035,.12,.43);
      c.restore();
    }
    for(let i=0;i<15;i++){
      const x=25+rnd()*447,dy=60+rnd()*114;
      let prev=[x,0];
      const n=3+Math.floor(12*rnd()**2);
      for(let j=0;j<n;j++){
        const pt=[x+23*sin(i+.67*j),dy*j/5];
        path(c,'#304b48',[prev,pt],2.3);prev=pt;
        for(const s of [-1,1])sprig(...pt,(26+42*rnd())*(1-.4*j/n),s*(.33+rnd()*.92),rnd()<.17+j/n*.63);
        if(j>2&&rnd()>.72)ume(c,pt[0]+4,pt[1]+7,6+rnd()*11,pick(['#ffb681','#e58689','#ffc2aa']),'#fff9af');
      }
    }
    for(let j=0;j<52;j++){
      const a=2.4*j;
      sprig(770+90*cos(a),266+63*sin(a),64+80*rnd(),a-PI/2,rnd()>.71);
    }
    for(const [x,y,r] of [[662,200,85],[835,146,90],[881,262,74],[743,284,92]]){
      const cold=y<210;
      ellipse(c,'#493875',x,y,.89*r);
      for(let i=86;i>=0;i--){
        const u=i*2.4,d=Math.sqrt(i/86)*r,X=x+d*cos(u),Y=y+d*sin(u),shade=(Y-y)/r;
        const tint=pick(shade>.23?['#584288','#3f5995','#75558d']:cold?['#93aeee','#609eda','#bdb1dd','#984f91']:['#ffada3','#d8849c','#c66b96','#a9618c']);
        ume(c,X,Y,10+7*rnd(),tint,'#ffd388');ellipse(c,'#fff2b9a1',X-4,Y-9,4,2.3,.1);
      }
    }
  });
  const gardens=[];
  function grow(x,h,z,yaw,w,d,flowers=false){gardens.push({x,y:h+z*grade,z,yaw,w,d,flowers});}
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const z=-3.65-j*4.9;
      grow(s*2.31,4.49,z+1.15,-s*1.39,1.57,1.22);
      if((s<0&&j===0)||(s>0&&j===1)||j===3)grow(s*1.872,2.79,z+(j===0?.57:1.67),-s*1.46,1.34,1.063);
      if(j===0||s<0&&j===1){
        for(const k of [-1,1])grow(s*2.28,.728,z+2.055*k,-s*(.39+rnd()*.38),.655,.583,true);
      }
    }
  }
  const clusters=new T.InstancedMesh(new T.PlaneGeometry(1,1,4,8),new T.ShaderMaterial({
    uniforms:{t,field,garden:{value:garden}},side:T.DoubleSide,
    vertexShader:`uniform float t;varying vec3 p;varying vec2 st;
      void main(){
        st=vec2((.002+.996*uv.x+instanceColor.r)*.5,uv.y);
        vec3 q=position;
        float loose=1.-uv.y;
        float sway=sin(t*1.68+uv.x*2.27+instanceMatrix[3].z);
        q.x+=.033*sway*loose*(1.-instanceColor.r);
        q.z+=.027*loose*sway+.052*sin(uv.x*6.2832);
        p=(instanceMatrix*vec4(q,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:grain+air+`
      varying vec2 st;uniform sampler2D garden;
      void main(){
        vec4 leaves=texture2D(garden,st);if(leaves.a<.45)discard;
        float light=1.-smoothstep(.21,2.3,abs(p.y-p.z*grade-1.65));
        vec3 c=leaves.rgb*(vec3(.27,.41,.67)+light*vec3(.85,.596,.21));
        gl_FragColor=vec4(atmos(c),1.);
      }`}),gardens.length);
  gardens.forEach(({x,y,z,yaw,w,d,flowers},i)=>{
    clusters.setColorAt(i,new T.Color(+flowers,0,0));
    clusters.setMatrixAt(i,new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(w,d,1)).setPosition(x,y-(flowers?0:d*.5),z));
  });
  scene.add(clusters);

  // Glazed green tile in the gallery; in the lane, an uneven surface of
  // blue granite with calmer islands of water over the low spots.
  floor.material.fragmentShader=grain+air+`
    varying vec4 clip;uniform sampler2D reflected;
    float line(float x,float w){
      #if __VERSION__ >= 300 || defined(GL_OES_standard_derivatives)
        float aa=max(fwidth(x)*.57,.003);
      #else
        float aa=.003*clip.w;
      #endif
      return 1.-smoothstep(w-aa,w+aa,abs(x));
    }
    vec3 rings(vec2 basin,float speed){
      vec2 key=floor(basin);
      float phase=t*speed+23.*h2(key);
      float life=fract(phase);
      vec2 delta=fract(basin)-.5-.137*cos(floor(phase)*vec2(2.41,1.147)+key);
      float d=length(delta)-.338*life;
      float ridge=(line(d,.012)+.38*line(d+.054,.008))*(1.-life);
      return vec3(delta*ridge,ridge);
    }
    void main(){
      vec3 blot=texture2D(field,p.xz*vec2(.146,.098)).rgb-.5;
      vec3 wav=texture2D(field,p.xz*vec2(.35,1.64)).rgb-.5;
      vec3 grit=texture2D(field,p.xz*vec2(1.81,3.28)).rgb-.5;
      vec2 uv=clip.xy/clip.w*vec2(-.5,.5)+.5;
      float x=abs(p.x),lane=1.-smoothstep(1.69,1.96,x);
      float pool=(.5+.48*cos(1.282*(p.z+3.65)))*exp(-abs(1.42-x)*2.7);
      ${arcade?`
      vec2 grid=p.xz/.426;grid.x+=.5;
      vec2 edge=.5-abs(fract(grid)-.5);
      float diamond=edge.x+edge.y;
      float joint=line(min(edge.x,edge.y),.012);
      float tile=h2(floor(grid));
      float ribbon=step(1.065,x)-step(1.49,x);
      float band=line(x-1.056,.012)+line(x-1.50,.014);
      float fleck=step(.117,diamond)-step(.141,diamond);
      vec3 stone=mix(vec3(.13,.251,.285),vec3(.18,.362,.378),tile);
      stone=mix(stone,vec3(.495,.308,.221),ribbon);
      stone=mix(stone,vec3(.895,.586,.26),band+.62*fleck+.37*(1.-step(.117,diamond)));
      float wet=.32+blot.x*.41;vec3 ripple=vec3(0.);
      vec2 curve=.185*vec2(wav.x+grit.y,blot.z+wav.y);`:`
      vec2 grid=p.xz/vec2(.607,.403);grid.x+=.5*mod(floor(grid.y),2.);
      vec2 edge=.5-abs(fract(grid+grit.z*.018)-.5);
      float joint=line(min(edge.x,edge.y),.013);
      float tile=h2(floor(grid));
      float wet=smoothstep(-.117,.062,blot.x+.34*wav.g+grit.r*.12);
      vec3 stone=mix(vec3(.083,.108,.173),vec3(.227,.287,.383),tile);
      vec3 ripple=rings(p.xz*1.89,1.27)+.68*rings(p.xz*2.74+.42,.83);
      vec2 curve=(wav.xy+.32*grit.zy+.47*blot.yz)*(.83-.64*wet);
      curve+=vec2(.27*(tile-.5),.047*sin(p.z*44.+wav.x*4.31+t*2.4))+ripple.xy*2.17;`}
      vec2 sampleUV=uv+curve*vec2(.038,.14);
      vec2 daub=vec2(.001,.003+(1.-wet)*.019);
      vec3 image=texture2D(reflected,sampleUV).rgb*.54;
      image+=texture2D(reflected,sampleUV+daub).rgb*.23;
      image+=texture2D(reflected,sampleUV-daub).rgb*.23;
      float glancing=1.-dot(normalize(cameraPosition-p),normalize(vec3(0.,1.,-grade)));
      vec3 orange=vec3(.652,.244,.059)*pool*(.77+wav.z);
      stone+=.116*grit.r+.112*wav.r+orange*.46;
      image*=vec3(1.42,1.41,1.71)+.23*wet;
      vec3 c=mix(stone,image,.234+glancing*.29+wet*.293)+orange*.55;
      c+=vec3(.447,.664,.86)*ripple.z*(.25+.65*wet);
      c*=1.-joint*(.63-.342*wet);
      c+=vec3(.2,.251,.28)*line(edge.y-.029,.008)*(.42+wav.r);
      gl_FragColor=vec4(atmos(c*(.46+.54*lane)),1.);
    }`;
  if(rain){
    rain.material.vertexShader=`
      attribute float tail;uniform float t;varying float opacity;varying vec3 hue;
      void main(){
        vec3 q=position;
        float height=mod(q.y-tail-t*(5.23+1.64*sin(q.x*4.))+q.z*3.,8.);
        q.y=height+tail*1.18;
        q.x+=q.y*(.129+.054*sin(.85*t+q.z*.48))+.12*sin(t+q.z);
        q.y+=q.z*${grade};
        vec4 view=viewMatrix*vec4(q,1.);
        float rim=1.-smoothstep(.24,1.54,abs(abs(q.x)-1.84));
        hue=mix(vec3(.626,.847,1.),vec3(1.,.815,.538),rim);
        opacity=(.251+rim*.218)*smoothstep(.84,2.92,-view.z)*(1.-smoothstep(6.,17.,-view.z));
        opacity*=mix(1.,.13,step(.01,tail));
        gl_Position=projectionMatrix*view;
      }`;
    rain.material.fragmentShader=`varying float opacity;varying vec3 hue;
      void main(){gl_FragColor=vec4(hue,opacity);}`;
  }
  // The ledge is sloped, but the cat sits upright. Let its coat catch the
  // same cool sky and lantern light as the flowers, including in the mirror.
  const fur=new T.ShaderMaterial({uniforms:{field,t},vertexColors:true,
    vertexShader:`varying vec3 p,n,pigment;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;n=mat3(modelMatrix)*normal;
        pigment=sqrt(color);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:grain+air+wetLight+`
      varying vec3 n,pigment;
      void main(){
        vec3 N=normalize(n),eye=normalize(cameraPosition-p);
        float h=p.y-grade*p.z,rim=pow(max(0.,1.-abs(dot(eye,N))),3.);
        vec3 brush=texture2D(field,(p.xy+.36*p.z)*vec2(4.,1.2)).rgb-.5;
        vec3 c=lit(pigment,N,eye,h,brush,rim);
        c+=pigment*vec3(.40,.225,.14)*(.51+.49*N.y+.36*max(N.z,0.));
        c+=vec3(.49,.27,.09)*max(0.,N.y+.3*N.x)*(.42+rim)*(.62+brush.x);
        c*=.94+brush.g*.51;
        gl_FragColor=vec4(atmos(c),1.);
      }`});
  const cat=NightStudio.tabby(T,true,fur);
  cat.mesh.rotation.set(-Math.atan(grade),.88,0);
  cat.mesh.position.set(-2.079,.109-5.962*grade,-5.962);scene.add(cat.mesh);
  const update=place.update;
  place.update=(time,s)=>{update(time,s);cat.pose(time);};
  return place;
};
