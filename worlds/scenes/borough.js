// Above Central Park. The origin is on the asphalt, on top of the architect's model.
window.NightVisits.buildOffice = function buildOffice(T, scene, {aspect, images,daylight=false,keepsakes=false}) {
  // The playable desk and Studio share the view, not the room or the band.
  const editable=keepsakes && !daylight;
  const day=daylight || editable;
  const pi = Math.PI, V = (x,y,z) => new T.Vector3(x,y,z);
  let seed = 177;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const one = a => a[Math.floor(rand()*a.length)];
  function group(name, x=0, y=0, z=0, parent=scene) {
    const g = new T.Group(); g.name=name; g.position.set(x,y,z); parent.add(g); return g;
  }
  function paint(w,h,draw) {
    const canvas = NightQuality.paint(w,h,draw);
    const tex=new T.CanvasTexture(canvas); tex.colorSpace=T.SRGBColorSpace; tex.anisotropy=4;
    return tex;
  }
  function rect(c,color,...p) { c.fillStyle=color; c.fillRect(...p); }
  function path(c,color,points,width) {
    c.beginPath(); for(const [x,y] of points)c.lineTo(x,y);
    if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke();}
    else {c.fillStyle=color;c.fill();}
  }
  function disc(c,x,y,r,color) { c.beginPath();c.arc(x,y,r,0,2*pi);c.fillStyle=color;c.fill(); }
  function ramp(g,stops) {
    for(const [at,tint] of stops)g.addColorStop(at,tint);
    return g;
  }
  // A face and its hit region share one local coordinate system. The four
  // corners are fixed when the furniture is built, not when the lens turns.
  function face(g,x,y,z,w,h) {
    return [[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>g.localToWorld(V(x+u*w/2,y+v*h/2,z)));
  }
  function lettering(c,text,x,y,size,width,ink,font='Georgia') {
    c.font=`bold ${size}px ${font}`;c.fillStyle=ink;c.textAlign='center';
    c.fillText(text,x,y,width);
  }
  const solid = map => new T.MeshLambertMaterial({map});
  const light = (map,options) => new T.MeshBasicMaterial({map,...options});
  const satin=solid(null), lit=light(null), metal=new T.MeshPhongMaterial({shininess:32,specular:0x785236});
  // Polished brass reflects the cool ceiling, casements and warm work surface.
  const polished=new T.MeshMatcapMaterial({matcap:paint(256,256,(c,w,h)=>{
    rect(c,ramp(c.createLinearGradient(0,0,0,h),[[0,'#809dda'],[.21,'#fff7dd'],[.32,'#dfb391'],[.37,'#624042'],[.49,'#261930'],[.53,'#ffdc97'],[.56,'#684040'],[.76,'#bc6c42'],[.94,'#432529'],[1,'#ffbb78']]),0,0,w,h);
    for(const x of [29,56,167,206]){
      rect(c,'#fffce3c4',x,23,10,160);rect(c,'#321d28a8',x+10,23,7,164);
    }
  })});
  const cube=new T.BoxGeometry(), plane=new T.PlaneGeometry(), tube=new T.CylinderGeometry(1,1,1,10);
  const ball=new T.IcosahedronGeometry(1,0), round=new T.SphereGeometry(1,12,8);
  const batches=new Map(), pose=new T.Object3D(), color=new T.Color(), up=V(0,1,0);
  // Batch in local coordinates: the concert, shutter and moving cabs keep their own transforms.
  function put(g,shape,mat,tint,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    const key=`${g.id}/${shape.id}/${mat.id}`;
    if(!batches.has(key)) batches.set(key,{g,shape,mat,items:[]});
    pose.position.set(x,y,z);pose.scale.set(w,h,d);
    if(rx.isQuaternion) pose.quaternion.copy(rx); else pose.rotation.set(rx,ry,rz,'YXZ');
    pose.updateMatrix(); batches.get(key).items.push([pose.matrix.clone(),tint]);
  }
  function box(g,x,y,z,w,h,d,col,mat=satin,...a) { put(g,cube,mat,col,x,y,z,w,h,d,...a); }
  function cyl(g,x,y,z,r,h,col,mat=satin,...a) { put(g,tube,mat,col,x,y,z,r,h,r,...a); }
  function orb(g,x,y,z,r,col,mat=satin,h=r,d=r,shape=ball) { put(g,shape,mat,col,x,y,z,r,h,d); }
  function panel(g,x,y,z,w,h,col,mat,...a) { put(g,plane,mat,col,x,y,z,w,h,1,...a); }
  function bar(g,a,b,r,col,mat=satin) {
    const v=V(...b).sub(V(...a)), q=new T.Quaternion().setFromUnitVectors(up,v.clone().normalize());
    cyl(g,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,v.length(),col,mat,q);
  }
  const radial = (stops,ink) => paint(128,128,c=>{
    const gradient=c.createRadialGradient(64,64,0,64,64,64);
    for(const [r,a] of stops) gradient.addColorStop(r,`rgba(${ink},${a})`);
    rect(c,gradient,0,0,128,128);
  });
  const soft = {transparent:true,depthWrite:false};
  const haze=light(radial([[0,.95],[.09,.6],[.24,.23],[.58,.055],[1,0]],'255,255,255'),{...soft,blending:T.AdditiveBlending});
  const shade=light(radial([[0,.91],[.41,.63],[.75,.21],[1,0]],'26,7,15'),soft);
  const shadow=(g,x,y,z,w,d)=>panel(g,x,y,z,w,d,0xffffff,shade,-pi/2);
  const halo=(g,x,y,z,w,col=0xff9a39)=>panel(g,x,y,z,w,w,col,haze);
  const pool=(g,x,y,z,w,d,col)=>panel(g,x,y,z,w,d,col,haze,-pi/2);
  const iron=0x291f29, brass=0xc37c38, ivory=0xffe2af, bulb=0xfff2ad, white=0xffffff;
  scene.background=new T.Color(day?0xb4e0ff:0xe2928c);
  scene.fog=new T.Fog(day?0xc9e4fa:0xf29885,22,357);
  scene.add(day?new T.HemisphereLight(0xddecff,0xdec4af,1.98):new T.HemisphereLight(0xd8e2ff,0x996178,1.31));
  const sun=day?new T.DirectionalLight(0xfff4dc,3.38):new T.DirectionalLight(0xffb75d,5.45);
  sun.position.set(-6,day?10:4,day?-5:-9);scene.add(sun);
  const fill=day?new T.DirectionalLight(0xeaf4ff,1.18):new T.DirectionalLight(0xffe4dc,.96);
  fill.position.set(4,5,8);scene.add(fill);
  function lamp(g,x,y,z,col,power,range) {
    const l=new T.PointLight(col,power,range); l.position.set(x,y,z);g.add(l);return l;
  }

  const pyramid=new T.ConeGeometry(1,1,4);
  const cityTime=day ? {value:0} : null;
  if(day) {
    NightVisits.midtown(T,scene,cityTime);
    // Start at the same wood grain, brick courses and pencil arrangement
    // without building the painted horizon to advance the room's seed.
    if(editable)seed=1086031693;
  } else skyline();
  function skyline(){
    // Only the last mile of buildings is painted. Keep the old skyline's towers and
    // water, but cut away its office, mullions and sky along the distant shore.
    const city=group('Manhattan'); city.scale.x=1.22;
    const horizon=paint(4096,1536,(c,w,h)=>{
      evening(c,w,h);
      distantShore(c);
    });
    function evening(c,w,h) {
      const sky=ramp(c.createLinearGradient(0,0,0,960),[[0,'#141939'],[.42,'#344879'],[.67,'#77639b'],[.79,'#d07690'],[.9,'#ff9362'],[1,'#ffdf97']]);
      rect(c,sky,0,0,w,h);
      const sx=2000,sy=830;
      for(let i=0;i<1350;i++)disc(c,rand()*w,rand()*635,.2+rand(),one(['#fee7c763','#ffe2bd9a','#ffe2bd3c']));
      // Scalloped, backlit cloud banks. Their ragged undersides catch the sun.
      function cirrus(x,y,span,depth) {
        const base=[],top=[],tilt=(x-sx)*.000045;
        let ripple=0;
        for(let i=0;i<=100;i++) {
          const u=i/100,k=Math.sin(pi*u),dx=(u-.5)*span;
          ripple=ripple*.79+(rand()-.5)*.23;
          const v=y-dx*tilt+depth*(ripple*.5+.08*Math.sin(i*.19))*k;
          base.push([x+dx,v]);top.unshift([x+dx,v-depth*k*(.73+.2*Math.sin(i*.27)+ripple)]);
        }
        path(c,ramp(c.createLinearGradient(0,y-depth,0,y),[[0,'#6642782a'],[.65,'#b6597968'],[1,'#ffad7c99']]),base.concat(top));
        path(c,'#ffdda08a',base,1.4);
      }
      for(let i=0;i<160;i++)cirrus(rand()*w,395+rand()*510,56+rand()*384,3+rand()**2*42);
      for(const args of [[1700,790,442,31],[2139,765,361,24],[2240,813,435,10],[1981,658,406,25]])cirrus(...args);
      const corona=ramp(c.createRadialGradient(sx,sy,27,sx,sy,415),[[0,'#ffef9e'],[.05,'#ffda65e6'],[.24,'#ffad507d'],[.65,'#ff8c511e'],[1,'#ff905700']]);
      rect(c,corona,0,0,w,h);disc(c,sx,sy,36,'#fffede');
      cirrus(sx-104,866,274,3);cirrus(sx+149,884,286,5);
      for(let j=0;j<13;j++) {
        const x=sx+94+j*11,y=814+9*Math.sin(j*.44)+rand()*15,r=1.2+rand()*3;
        path(c,'#763c50c9',[[x-r,y-r*.5],[x,y],[x+r,y-r*.7]],1.14);
      }
    }
    function distantShore(c) {
      const strip=document.createElement('canvas');strip.width=920;strip.height=164;
      const d=strip.getContext('2d');
      d.drawImage(images.sky,280,172,920,164,0,0,920,164);
      const pixels=d.getImageData(0,0,920,164), p=pixels.data;
      for(let i=0;i<p.length;i+=4) {
        const y=Math.floor(i/4/920),v=p[i+2];
        if(y<72 && i/4%920<268)p[i+3]=0;
        else if(y<86&&p[i+3])p[i+3]=Math.max(0,Math.min(255,(205-v)*8));
        p[i]=p[i]*.82+52;p[i+1]=p[i+1]*.55+31;p[i+2]=v*.48+45;
      }
      d.putImageData(pixels,0,0);
      c.globalAlpha=.71;
      for(let i=-3;i<=3;i++)c.drawImage(strip,780+i*1656,815,1656,296);
    }
    // Wrap the backdrop past the side windows, keeping the skyline behind the park.
    const skyWall=new T.CylinderGeometry(343,343,538,96,1,true,pi-2.09,4.18);
    const uv=skyWall.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));
    const sunset=light(horizon,{fog:false,side:T.BackSide});
    put(scene,skyWall,sunset,white,0,65,0,1,1,1);
    const ground=-20;
    const lakes=[[350,620,152,118],[255,1290,125,98],[375,1640,112,74]];
    const trail=(i,y)=>i===0?38:i===4?602:47+i*139+Math.sin(y*.014+i*4)*74+Math.cos(y*.021)*36;
    const landscape=paint(640,2048,(c,w,h)=>{
      rect(c,ramp(c.createLinearGradient(0,0,w,0),[[0,'#1d383e'],[.25,'#608034'],[.57,'#a4ad42'],[.83,'#56762d'],[1,'#273d38']]),0,0,w,h);
      for(let i=0;i<12800;i++)disc(c,rand()*w,rand()*h,rand()*14,one(['#a4a22b28','#21433737','#d3b94520']));
      for(let i=0;i<5;i++) {
        const pts=[];
        for(let y=0;y<=h;y+=5)pts.push([trail(i,y),y]);
        path(c,'#515226',pts,8);path(c,'#e7c470',pts,5);
      }
      for(const [x,y,rx,ry] of lakes){
        c.save();c.translate(x,y);c.beginPath();
        for(let i=0;i<96;i++) {
          const a=pi*i/48,r=1+.18*Math.sin(a*3)+.09*Math.cos(a*5)+rand()*.05;
          c.lineTo(Math.cos(a)*r*rx,Math.sin(a)*r*ry);
        }
        c.closePath();c.strokeStyle='#4b562a';c.lineWidth=13;c.stroke();c.strokeStyle='#ddbc73';c.lineWidth=6;c.stroke();c.clip();
        const water=[[0,'#273d54'],[.24,'#a67482'],[.51,'#ec957b'],[.78,'#8782ac'],[1,'#3e6380']];
        rect(c,ramp(c.createLinearGradient(0,-ry,0,ry),water),-2*rx,-2*ry,4*rx,4*ry);
        for(let i=0;i<740;i++) {
          const glint=i%4===0;
          rect(c,glint?'#ffec9eaa':one(['#ffb39284','#26365466','#ffdeab66']),glint?-rx*.27+(rand()-.5)*rx*.46:(rand()-.5)*rx*2.5,(rand()-.5)*ry*2.4,rand()*23,1+rand()*2);
        }
        c.restore();
      }
    });
    panel(city,0,ground,-136,49,232,white,light(landscape),-pi/2);
    box(city,0,ground-.7,-136,570,1,268,0x614650,lit);
    // A low bow over the cove, with individual lamps reflected in the lake.
    const bridge=group('Footbridge',7.2,ground,-58.97,city);
    shadow(bridge,0,.042,.36,8.91,2.94);
    for(let i=-8;i<=8;i++) {
      const x=i*.453,y=.29+.82*(1-(i/8)**2),a=-.056*i;
      box(bridge,x,y,0,.51,.175,.67,0xdeb985,satin,0,0,a);
      for(const side of [-1,1]){
        box(bridge,x,y+.363,side*.334,.51,.064,.057,ivory,satin,0,0,a);
        box(bridge,x,y+.182,side*.334,.053,.384,.058,0xae8d6f);
      }
      if(i%4===0) {
        cyl(bridge,x,y+.53,.335,.043,.36,iron);
        orb(bridge,x,y+.72,.335,.087,bulb,lit);halo(bridge,x,y+.72,.416,1.16);
        pool(bridge,x,.028,.75,.23,1.52,0xffb24c);
      }
    }
    for(const [x,z] of [[-.62,-65.3],[.43,-67.2],[5.94,-69.34]]) {
      shadow(city,x+.087,ground+.033,z+.15,1.6,.89);
      orb(city,x,ground+.106,z,.49,ivory,satin,.161,.245);
      orb(city,x,ground+.179,z,.386,0x7b3836,satin,.108,.167);
      bar(city,[x-.16,ground+.242,z-.48],[x+.11,ground+.25,z+.48],.028,ivory);
    }
    const leaves=[0x257353,0x19493e,0x92ae3e,0x396c38,0x80a842,0xbd9032,0x466a2b,0xc66327];
    for(let i=0;i<1200;i++) {
      const z=-23-rand()*225,x=one([-1,1])*(i%3?14+rand()*9:rand()*19);
      const px=(x/49+.5)*640,py=(z+252)/232*2048;
      if(lakes.some(([cx,cy,w,h])=>((px-cx)/w)**2+((py-cy)/h)**2<1.36))continue;
      const r=.44+rand()*1.02,tint=one(leaves);
      // One broader crown per distant tree. Keep the seeded skyline identical.
      if (NightQuality.low && z < -70) {
        put(city,ball,satin,tint,x,ground+r,z,1.35*r,1.43*r,1.33*r,r,x);
        if(i%2) one(leaves);
        continue;
      }
      shadow(city,x+r*.65,ground+.07,z+r,4.4*r,5*r);
      put(city,ball,satin,tint,x,ground+r,z,r,r*1.24,r,r,x);
      put(city,ball,satin,tint,x-.62*r,ground+1.12*r,z-.54*r,.82*r,.8*r,.86*r,x,r);
      if(i%2)orb(city,x+.66*r,ground+.6*r,z+.64*r,.78*r,one(leaves));
      if(i%4===0) {
        orb(city,x-.19*r,ground+1.89*r,z-.23*r,.51*r,0xc9bd58);
        if(Math.abs(x)<15) {
          orb(city,x-r,ground+.52,z+r,.108,bulb,lit);
          halo(city,x-r,ground+.52,z+r,1.76);
        }
      }
    }
    // Curtain-wall glass, stepped stone ribs and dark strip windows. Bright
    // western edges catch the last sun; the bottom stories are in shadow.
    const bays=[[14,36],[10,31],[13,22],[16,49],[8,18]];
    const facades=bays.map(([cols,rows],type)=>light(paint(192,512,(c,w,h)=>{
      const masonry=['#483d54','#8a6263','#22273e','#364159','#ae7863'];
      rect(c,masonry[type],0,0,w,h);
      const dw=w/cols,dh=h/rows;
      for(let i=0;i<cols;i++) {
        const x=i*dw;
        for(let j=0;j<rows;j++) {
          const y=j*dh, on=rand();
          const tint=on>.966?'#ffe594':on>.884?'#ff9444':on>.71?'#694357':on>.57?'#47425d':'#242640';
          rect(c,tint,x,y,dw*[.92,.56,.95,.92,.61][type],dh*[.82,.8,.43,.87,.59][type]);
        }
        if(type===1||type===4)rect(c,'#ffb75eb8',x,0,1.9,h);
        if(type===3)rect(c,i%4?'#878fba26':'#ffc89b69',x,0,i%4?dw:1.5,h);
      }
      const glass=type===0||type===3;
      const sky=[[0,glass?'#7585bcb8':'#ffa87d52'],[.27,glass?'#fa796e75':'#d9615018'],[.57,'#48314b23'],[1,'#0f1335bd']];
      rect(c,ramp(c.createLinearGradient(0,0,0,h),sky),0,0,w,h);
      if(glass)for(let i=0;i<12;i++) {
        const y=h*(.23+rand()*.39);
        rect(c,'#171e392e',i*16,y,16,h-y);
      }
      for(let i=type===2?4:10;i<rows;i+=type===2?5:12) {
        rect(c,'#15132aa0',0,dh*i-3,w,5);rect(c,'#ffdfab85',0,dh*i-3,w,1.3);
      }
      rect(c,'#ffb352b0',0,0,2,h);rect(c,'#ffec9180',0,0,w,2);
    }),{vertexColors:true}));

    const towerShape=cube.clone(),sides=[];
    const faces=[[.42,.48,.76],[2.65,1.44,.74],[1.35,1,.89],[.3,.3,.35],[.95,.88,1],[.65,.58,.75]];
    for(const [r,g,b] of faces)
      for(let i=0;i<4;i++)sides.push(r,g,b);
    towerShape.setAttribute('color',new T.Float32BufferAttribute(sides,3));
    const west=light(null,{vertexColors:true});
    const beacon=0xff662f;
    function tower(x,z,w,h,crown='') {
      const style=crown==='spire'||crown==='copper'?1:crown==='glass'?3:h<18?one([2,4]):one([0,1,3]);
      const facade=facades[style],y=ground+h,d=w*(.72+rand()*.42);
      const tint=one([0xffdccb,0xfffff9,0xffcba0,0xb9bdde,0xd5c2d4]);
      put(city,towerShape,facade,tint,x,y-h/2,z,w,h,d);
      put(city,towerShape,west,0x795969,x,y+.08,z,w+.07,.2,d+.07);
      put(city,towerShape,west,0x493e56,x,y+.18,z,w-.36,.07,d-.36);
      if(!crown) {
        put(city,towerShape,west,0x594559,x+w*.13,y+.58,z-.22,w*.43,.79,d*.4);
        if(Math.abs(x)<47) {
          put(city,towerShape,west,0x987677,x-w*.26,y+.43,z+.5,w*.16,.48,d*.26);
          if(rand()<.44)cyl(city,x+w*.22,y+1.56,z,.05,2.7,iron,lit);
        }
        return;
      }
      // Crown details are solid, not a stretched second copy of the window grid.
      for(const s of [-1,1]) {
        const edge=x+s*w*.47;
        box(city,edge,y-h*.28,z+d*.5,.076,h*.56,.08,s<0?0xffc977:0x794663,lit);
        box(city,x-w*.5,y-h*.32,z+s*d*.48,.09,h*.64,.08,0xffbf65,lit);
      }
      if(crown==='glass') {
        put(city,towerShape,west,0x333450,x+.44,y+1.6,z,w*.72,3,d*.88);
        for(const dy of [.22,2.63,3.03])box(city,x+.44,y+dy,z,w*.74,.098,d*.89,0xffac53,lit);
        for(const s of [-1,1])cyl(city,x+s*w*.28,y+3.4,z,.04,s<0?8:11,iron,lit);
        return;
      }
      const copper=crown==='copper';
      for(let j=0;j<(copper?1:3);j++) {
        const a=w*(.77-.23*j),b=d*(.77-.23*j),base=y+j*2.42;
        put(city,towerShape,west,0x5e4b62,x,base+1.28,z,a,2.51,b);
        for(let k=-3;k<=3;k++) {
          box(city,x+k*a*.145,base+1.33,z+b*.51,a*.045,2.24,.07,k%3?0xba795a:0xffcc79,lit);
          box(city,x-a*.51,base+1.33,z+k*b*.145,.07,2.24,b*.057,0xffc26b,lit);
        }
        box(city,x,base+2.49,z,a+.1,.108,b+.12,0xffd58a,lit);
      }
      if(copper) {
        put(city,pyramid,metal,0x32777b,x,y+4.63,z,w*.58,4.28,d*.58,0,pi/4);
        for(let k=-2;k<=2;k++)bar(city,[x,y+6.81,z],[x+k*w*.206,y+2.5,z+d*.418],.04,0xffb952,lit);
      }
      else cyl(city,x,y+8.54,z,w*.087,2.51,0xffbd67,lit);
      const tip=y+(copper?9:14);
      cyl(city,x,tip-2.45,z,.083,4.93,0x433450,lit);orb(city,x,tip,z,.163,beacon,lit);
      halo(city,x,tip,z+.17,1.35,beacon);
    }
    // Keep a low break on the west side, opposite the needle on the east.
    const avenues=[{4:[27,'copper'],9:[33,'glass'],16:[28,'spire'],22:[31,'copper']},
      {3:[24,'glass'],7:[28,'spire'],14:[24,'copper'],19:[38,'glass']}];
    for(const side of [-1,1]) {
      for(let i=0;i<7;i++)for(let j=0;j<27;j++){
        const x=side*(29+i*8+rand()),z=-32-j*7.8+rand()*1.6;
        const landmark=i===0&&avenues[side<0?0:1][j];
        if(landmark)tower(x,z,5.9,...landmark);
        else tower(x,z,4+rand()*2.2,9+rand()**2*13+(i?rand()**3*17:0));
      }
      for(let j=0;j<71;j++) {
        const z=-32-j*3;
        cyl(city,side*24.86,ground+.43,z,.043,.87,iron);
        orb(city,side*24.86,ground+.94,z,.14,bulb,lit);
        halo(city,side*24.86,ground+.94,z,2.04);
        if(rand()<.52)box(city,side*25.53,ground+.17,z,.14,.13,rand()*.84+.3,side<0?0xff4427:bulb,lit);
      }
    }
    tower(15,-231,8,40,'spire');tower(-18,-235,6,26,'glass');tower(5,-238,5,24,'glass');
  }

  // Materials shared by the drawing room and the miniature.
  const timber=new T.MeshPhongMaterial({specular:0x59382c,shininess:19,map:paint(1024,512,(c,w,h)=>{
    rect(c,'#ce8151',0,0,w,h);
    for(let j=0;j<7;j++) {
      rect(c,'#38171982',0,j*76,w,2);
      for(let i=0;i<460;i++) {
        const x=rand()*w,y=j*76+rand()*76;
        rect(c,one(['#46222122','#fff7bf23','#9d4f3c4d']),x,y,rand()*280,rand()*2);
      }
    }
  })});
  const bricks=solid(paint(512,512,(c,w,h)=>{
    rect(c,'#b88e7c',0,0,w,h);
    for(let j=0;j<42;j++)for(let i=-1;i<16;i++) {
      const x=i*32+j%2*16,y=j*h/42;
      rect(c,one(['#8a4d47','#88453a','#ae5642','#aa583f','#a85645','#8e463b','#bd7056']),x,y,31,11.6);
      rect(c,'#36141f50',x,y,31,1.4);
    }
    for(let i=0;i<8400;i++)rect(c,i%2?'#3a182438':'#fed49730',rand()*w,rand()*h,rand()*4,1.6);
    rect(c,ramp(c.createLinearGradient(0,0,0,h),[[0,'#210e20a6'],[.12,'#29132905'],[.63,'#6c1e2800'],[1,'#150f298f']]),0,0,w,h);
  }));
  const gold=0xffcc73;
  // Only the interactive visit needs independently removable pieces. Studio
  // proofs and the classic tour keep the original groups and seeded layout.
  let postPlan, posted;
  // Only build the old brick loft and its fittings in the Original edition.
  // Room construction must not alter the seed of the scale model below.
  if(daylight)seed=1835319591;
  else {
    const room=group('Planning studio');
    const raise=(editable?3:1.45)+10.7*Math.max(0,1-aspect*.93);
    const jade=0x147670;
    // A blade runs from the notch between the lobes down to the drip tip.
    // Each rib is a curved cross-section, with a crease beside the midrib.
    function heartleaf(twist) {
      const vertices=[],uv=[],indices=[];
      const ribs=[[0,.35],[.072,.418],[.166,.445],[.27,.436],[.39,.393],[.51,.328],
        [.64,.235],[.76,.145],[.87,.073],[1,.002]];
      for(const [row,[t,width]] of ribs.entries())for(let j=0;j<=8;j++) {
        const u=j/4-1,a=Math.abs(u),curl=Math.sin(pi*t);
        const lobe=Math.max(0,1-3*t)*.185*Math.sin(a*pi*.91);
        vertices.push(width*u*(1+.09*twist*u)+twist*.055*t*t,lobe-t,
          .225*curl+.07*t+width*(.42*a-.55*u*u+twist*(t-.25)*u*.57));
        uv.push((j/8+(twist>0?1:0))/2,1-t);
        const k=row*9+j;
        if(j && row)indices.push(k-10,k-1,k,k-10,k,k-9);
      }
      const shape=new T.BufferGeometry();
      shape.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      shape.setIndex(indices);shape.computeVertexNormals();
      return shape;
    }
    const blades=editable && [heartleaf(-1),heartleaf(1)];
    const wax=editable && new T.MeshPhongMaterial({side:T.DoubleSide,shininess:23,specular:0x18281a,
      map:paint(512,256,c=>{
        for(let i=0;i<2;i++) {
          c.save();c.translate(256*i,0);c.beginPath();c.rect(0,0,256,256);c.clip();
          rect(c,ramp(c.createLinearGradient(0,0,256,0),[[0,'#b9d662'],[.06,'#5c9f48'],[.42,'#428c4f'],
            [.49,'#296448'],[.54,'#60a647'],[.92,'#7ab041'],[1,'#bfd167']]),0,0,256,256);
          // Broken strokes of variegation run with the veins, not across them.
          for(let j=0;j<350;j++) {
            const x=127*Math.sin(j*84.7+i),y=128+124*Math.cos(j*13.3+i);
            c.beginPath();c.ellipse(128+x,y,1+j%11,1+j%4,.38*Math.sign(x),0,2*pi);
            c.fillStyle=j%3?'#fff59935':'#083f3724';c.fill();
          }
          c.lineCap='round';
          for(const s of [-1,1])for(let j=0;j<7;j++) {
            const y=9+j*31+s*(4+i*3),fall=j?44:-8;
            c.beginPath();c.moveTo(128,y);c.quadraticCurveTo(128+s*64,y+fall*.28,128+s*120,y+fall);
            c.lineWidth=5;c.strokeStyle='#11463348';c.stroke();
            c.lineWidth=2;c.strokeStyle='#e2e886be';c.stroke();
            for(let k=1;k<4;k++) {
              const t=k/5,v=y+fall*t*(.56+.44*t),x=128+s*t*(128-8*t);
              path(c,'#dce49587',[[x,v],[x+25*s,v+18],[x+29*s,v+26]],1.4);
            }
          }
          path(c,'#dcdf83',[[124,0],[128,255],[132,0]]);c.restore();
        }
      })});
    const planter=editable && new T.LatheGeometry([[.31,0],[.325,.04],[.355,.075],[.391,.429],
      [.421,.438],[.422,.492],[.411,.51],[.376,.51],[.365,.445]].map(p=>new T.Vector2(...p)),28);
    const clay=editable && solid(paint(128,128,c=>{
      rect(c,ramp(c.createLinearGradient(0,0,0,128),[[0,'#632d22'],[.23,'#bc5833'],[.41,'#ef9662'],
        [.5,'#a14a34'],[.66,'#da6d40'],[.87,'#e48150'],[1,'#793a2e']]),0,0,128,128);
      for(const y of [83,86])rect(c,'#ffd997',0,y,128,.84);
    }));
    // Each shoot lists [node x,y,z, blade lean,length,pitch,yaw]. Leaves
    // alternate in depth; the last two shoots arch out over the shelf edge.
    const shoots=editable && [
      [[-.13,1.13,-.23,-.74,.62,-.65,.44],[.015,1.49,-.27,.72,.55,-.65,-.24]],
      [[.29,.98,-.19,.69,.63,-.36,.44],[.66,1.33,-.21,.93,.53,-.13,-.44]],
      [[-.36,.96,.045,-.61,.54,-.13,.24],[-.72,1.28,-.09,-1.17,.58,-.13,-.44]],
      [[.07,.92,.165,.06,.57,-.36,.44],[.22,1.23,.125,.68,.61,-.36,-.66],[-.205,1.36,.18,-.41,.58,-.65,.44]],
      [[.36,.79,.28,.79,.45,-.65,-.44],[.7,.91,.54,.33,.47,-.65,.24],
        [.85,.65,.66,1.14,.43,-.13,.24],[.83,.31,.73,-.5,.37,-.36,.24]],
      [[-.22,.77,.39,-.08,.51,-.13,.66],[-.38,.78,.69,.58,.47,-.13,.24],[-.6,.57,.73,-.92,.47,-.13,-.24],
        [-.57,.29,.84,.49,.4,-.36,.24],[-.62,.04,.85,-.74,.36,-.36,-.24],[-.54,-.19,.9,.27,.32,-.65,.24]]
    ].map(nodes=>{
      const stem=new T.CatmullRomCurve3([V(0,.46,0),...nodes.map(([u,v,d])=>V(u,v,d))]);
      return {nodes,stem:new T.TubeGeometry(stem,nodes.length*4,.017,5)};
    });
    function pothos(x,y,z,size,cabinet,buds) {
      const turn=cabinet?-Math.sign(x)*pi/2:x<0?.21:-.09;
      const world=(u,v,d)=>V(u,v,d).multiplyScalar(size).applyAxisAngle(up,turn).add(V(x,y,z));
      shadow(room,x,y+.004,z,1.31*size,.92*size);
      put(room,planter,clay,white,x,y,z,size,size,size);
      cyl(room,x,y+.467*size,z,.367*size,.02*size,0x38221c);
      let index=0;
      for(const {nodes,stem} of shoots) {
        put(room,stem,satin,0x486331,x,y,z,size,size,size,0,turn);
        for(const [u,v,d,tilt,length,pitch,yaw] of nodes) {
          const [width,hue,twist,lean]=buds.pop();
          const point=world(u,v,d),tip=world(u+.11*Math.sin(tilt),v+.1,d+.127);
          bar(room,point.toArray(),tip.toArray(),.013*size,0x90a440);
          const span=length*size;
          const tint=v>1.2?0xf6ffaf:[0x91ccae,0x66968a,0x6ca09d,0xc8f39a][Math.floor(hue*4)];
          put(room,blades[index++%2],wax,tint,...tip.toArray(),span*(.89+.08*width),span,span,
            pitch+.07*(lean-.5),turn+yaw+.07*(twist-.5),tilt+.07*(lean-.5));
        }
      }
    }
    // Classic folded leaves on trailing stems.
    const leaf=new T.BufferGeometry();
    leaf.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-.5,-.42,0,0,-1.32,.28,0,0,0,0,-1.32,.28,.5,-.42,0],3));
    leaf.computeVertexNormals();
    const foliage=new T.MeshLambertMaterial({side:T.DoubleSide});
    function ivy(x,y,z,size,cabinet=false) {
      if(editable) {
        // Match the classic vine's four draws per bud to leave the books,
        // plans and pencils in the same seeded arrangement.
        const buds=[];
        for(let i=0;i<9;i++)for(let j=0;j<5+i%5;j++)buds.push([rand(),rand(),rand(),rand()]);
        return pothos(x,y,z,size,cabinet,buds);
      }
      cyl(room,x,y+size*.235,z,size*.35,size*.47,jade,metal);
      cyl(room,x,y+size*.46,z,size*.39,size*.081,gold,polished);
      cyl(room,x,y+size*.51,z,size*.35,size*.032,iron);
      for(let i=0;i<9;i++) {
        const a=i*2.4;
        let p=[x,y+size*.49,z];
        for(let j=0;j<5+i%5;j++) {
          const reach=size*Math.min(.74,j*.21+.11),s=size*(.15+rand()*.22);
          const q=[x+reach*Math.sin(a)+Math.sin(j*.92)*.088,y+size*(.68+j*.17-j*j*.041),z+reach*Math.cos(a)];
          bar(room,p,q,.011,0x658444);
          put(room,leaf,foliage,one([0x28815a,0x77a034,0x93bc60,0x235f4c,0x428454]),...q,s,s,s,rand()-.4,a*.53,(j%2?1:-1)*(.43+rand()*.8));
          p=q;
        }
      }
    }
    box(room,0,-3.5,5,23,.22,24,0x653b37,timber);
    box(room,0,8.4+raise,5,23,.24,24,editable?0xfff2d8:0x362733);
    if(!editable) {
      box(room,0,-2.63,-4.9,23,1.7,.55,0x321f26);
      box(room,0,-1.78,-4.86,23,.14,.82,0x66362a,timber);
    }
    for(const side of [-1,1]) {
      if(editable) {
        box(room,side*10.95,2+raise/2,5,.25,13+raise,24,0xffedcf);
        for(let i=0;i<14;i++)box(room,side*10.78,2+raise/2,-4.76+.22*i,.15,13+raise,.127,0xd5b996,timber);
      } else {
        box(room,side*10.95,2+raise/2,5,.25,13+raise,24,0xae8293,bricks);
        box(room,side*8.6,2+raise/2,-4.62,1.04,12+raise,1,0xb68478,bricks);
        box(room,side*8.54,2+raise/2,-4.06,1.2,12+raise,.14,iron);
        for(let i=0;i<20;i++)for(const dx of [-.48,.48])
          orb(room,side*8.54+dx,-2.1+i*.47,-3.97,.049,brass,metal);
      }
      // Frame the slim towers in the centre pane from the drawing table.
      for(const x of editable?[4.95,7.85,10.75]:[2.28,4.95,7.95,10.66]) {
        const height=(editable?13:10.3)+raise;
        box(room,side*x,3+raise/2,-4.85,.105,height,.22,editable?0x233445:iron);
        box(room,side*x+.052,3+raise/2,-4.735,.012,height,.015,editable?0xc6dce3:0xb7763b,metal);
      }
      for(let i=0;i<2;i++) {
        box(room,side*6.52,.22-i*1.9,-4,3.24,.11,1.13,0xd78a5b,timber);
        box(room,side*6.52,.246-i*1.9,-3.427,3.24,.018,.015,gold,polished);
      }
      for(let j=0;j<2;j++) for(let i=0;i<18;i++) {
        const h=.51+rand()*.46;
        const x=side*(5.28+i*.143),y=.28-j*1.9;
        box(room,x,y+h/2,-4,.133,h,.73,one([0x713648,0x984735,0x163d53,0xb4623e,0x196560]));
        for(const k of [.1,.15,.74,.79,.92])box(room,x,y+k*h,-3.631,k===.74?.066:.117,.013,.012,gold,polished);
      }
      if(editable) {
        // A bridge over the uneven book spines, supported at both ends.
        for(const u of [5.05,7.99])for(const d of [-4.39,-3.61])
          cyl(room,side*u,.775,d,.025,1,gold,polished);
        box(room,side*6.52,1.315,-4,3.24,.08,1.13,0xd78a5b,timber);
        box(room,side*6.52,1.34,-3.427,3.24,.018,.015,gold,polished);
        ivy(side<0?-7.39:6.06,1.355,-4,side<0?1.12:1.21);
      } else ivy(side*7.41,.28,-3.86,1.19);
      const px=side*7.53,py=side<0?4.51:3.61;
      cyl(room,px,(py+8+raise)/2,-3.17,.019,8+raise-py,iron);
      cyl(room,px,py+.13,-3.17,.139,.271,gold,polished);
      cyl(room,px,py+.018,-3.17,.174,.053,iron,metal);
      orb(room,px,py-.159,-3.17,.149,0xffffdc,editable?satin:lit,.22,.15,round);
      if(!editable) {halo(room,px,py-.16,-2.99,2.1);halo(room,px,py-.16,-2.98,.75,0xffdf89);}
      for(const z of [-2,2])box(room,side*5.45,-1.93,z,.39,3.4,.38,iron);
      box(room,side*5.45,-1,0,.34,.22,4.8,iron);
    }
    for(const y of [5.72,6.07,7.99])box(room,0,y+raise,-4.8,22,.13,.28,iron);
    if(!editable)for(let i=0;i<9;i++)box(room,0,6.29+raise+i*.174,-4.79,22,.05,.3,0x613933,satin,-.51);
    const reflection=light(paint(512,512,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,w,h);
      for(const [x,v] of [[0,.21],[.34,0],[.73,.008],[1,.09]])g.addColorStop(x,`rgba(255,211,141,${v})`);
      rect(c,g,0,0,w,h);
      for(const x of [18,33,39,420,429])path(c,'#ffe3b509',[[x,0],[x+8,0],[x-114,h],[x-122,h]]);
    }),soft);
    if(editable)panel(room,0,2.5+raise/2,-4.94,21.5,12+raise,white,reflection);
    else {
      for(const side of [-1,1])for(const x of [3.44,6.45,9.38])panel(room,side*x,2+raise/2,-4.94,3,7.6+raise,white,reflection);
      panel(room,0,2+raise/2,-4.94,4.56,7.6+raise,white,reflection);
    }
    box(room,0,-.285,0,13.32,.28,5.57,0xe6c3a5,timber);
    if(editable) {
      box(room,0,-1.65,-4.86,21.8,3.64,.3,0x48606a);
      box(room,0,.186,-4.73,21.8,.074,.48,ivory);
      box(room,0,.144,-4.475,21.8,.043,.034,brass,polished);
      box(room,0,-.23,-3.47,9.87,.16,1.55,0xe6c3a5,timber);
    }
    box(room,0,-.427,0,13.26,.052,5.46,0x39222a);
    box(room,0,-.55,-.19,12,.29,4.97,0x482125);
    box(room,0,-.312,2.791,13.29,.022,.01,gold,polished);
    for(let i=-48;i<=48;i++)box(room,i*.13,-.21,2.789,.009,i%5?.044:.1,.011,0xe4ad60,lit);
    for(const side of [-1,1]) {
      box(room,side*2.85,-.572,2.344,5.48,.243,.071,0xbc7956,timber);
      for(const x of [-.36,.36])cyl(room,side*2.85+x,-.572,2.428,.044,.13,gold,polished,pi/2);
      bar(room,[side*2.85-.42,-.572,2.51],[side*2.85+.42,-.572,2.51],.046,gold,polished);
    }
    shadow(room,0,-.141,.1,12.8,7.2);

    // Swivelling brass task light with a double parallelogram arm and pierced cap.
    const dx=-5.29;
    shadow(room,dx,-.139,.22,2.71,2.28);
    cyl(room,dx,-.069,.17,.63,.12,gold,polished);
    cyl(room,dx,-.047,.17,.643,.038,iron);
    put(room,new T.CylinderGeometry(.2,.56,.21,32),polished,gold,dx,.093,.17,1,1,1);
    const arm=[[dx,.17,.17],[-5.94,1.92,.17],[-4.47,3.14,.17]];
    for(const point of arm) {
      cyl(room,...point,.13,.26,iron,metal,pi/2);
      orb(room,point[0],point[1],.307,.079,gold,polished,.079,.045,round);
    }
    for(let i=0;i<2;i++)for(const da of [-.063,.063]){
      const p=arm[i],q=arm[i+1];bar(room,[p[0]+da,p[1],p[2]],[q[0]+da,q[1],q[2]],.041,gold,polished);
    }
    const head=group('Anglepoise',-4.31,2.89,.17);head.rotation.z=.34;
    const bell=new T.LatheGeometry([[.66,-.27],[.66,-.22],[.59,-.18],[.47,.14],[.35,.27],[.235,.31],[.203,.64],[0,.64]].map(p=>new T.Vector2(...p)),36);
    put(head,bell,polished,gold,0,0,0,1,1,1);
    for(const [y,r] of [[-.245,.66],[.324,.233],[.633,.213]])cyl(head,0,y,0,r,.031,0xffe79e,polished);
    bar(room,[-4.71,2.44,.19],[-4.71,1.98,.19],.007,gold,polished);
    orb(room,-4.71,1.95,.19,.04,gold,polished,.063,.04,round);
    put(head,new T.CylinderGeometry(.627,.645,.035,32),editable?satin:lit,editable?0x825537:bulb,0,-.28,0,1,1,1);
    orb(head,0,-.295,0,.28,0xfffadd,editable?satin:lit,.096,.28,round);
    for(let i=0;i<16;i++)cyl(head,Math.sin(i*pi/8)*.225,.486,Math.cos(i*pi/8)*.225,.015,.185,editable?iron:bulb,lit);
    if(editable) {
      pool(room,-3.86,.009,1.05,2.64,1.87,0x884720);
      halo(room,-4.16,2.54,.54,1.09,0x8f551c);
    } else {
      lamp(room,-4,2.43,.17,0xffbe64,13,5.6);halo(room,-4.16,2.56,.68,3.22,0xf88b38);
      halo(room,-4.19,2.57,.85,1.32,0xffd368);
      pool(room,-5,-.138,.5,4,4,0xff973b);
    }

    const plans=[0,1,2,3].map(i=>solid(paint(384,512,(c,w,h)=>{
      rect(c,i===1?'#28566b':'#f4d4a2',0,0,w,h);
      for(let i=20;i<380;i+=16)rect(c,'#48657250',i,20,1,h-40);
      for(let i=20;i<502;i+=16)rect(c,'#48657250',20,i,w-40,1);
      const ink=i===1?'#e2dcbf':'#344359';
      c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(18,18,w-36,h-36);
      c.fillStyle=ink;c.font='bold 21px Georgia';c.fillText(['01   /   STREET PLAN','02   /   ELEVATION','03   /   CROWD FLOW','04   /   STAGE'][i],31,54);
      if(i%2) {
        path(c,ink,[[41,382],[41,208],[192,126],[343,208],[343,382],[41,382]],5);
        for(let j=0;j<7;j++)c.strokeRect(60+j*39,225,28,41);
        c.strokeRect(100,283,184,99);c.strokeRect(115,298,154,84);
        for(let j=0;j<5;j++)c.strokeRect(44+j*65,396,39,16);
      } else {
        for(let j=0;j<40;j++)c.strokeRect(28+j%4*81,86+Math.floor(j/4)*35,49+rand()*23,17+rand()*11);
        path(c,'#b7412d',i?[[38,400],[184,400],[184,147],[332,147]]:[[15,155],[98,155],[98,325],[360,325]],7);
      }
      for(let k=0;k<4;k++)rect(c,ink,27,451+k*9,130+rand()*117,3);
      c.strokeRect(289,447,65,34);
    })));
    const roll=new T.CylinderGeometry(.165,.165,2.43,24,1,true),tie=new T.CylinderGeometry(.168,.168,.044,24);
    const point=new T.ConeGeometry(.039,.155,8);
    const curl=editable && light(paint(144,144,c=>{
      disc(c,72,72,71,'#ecbc86');disc(c,72,72,64,'#6c392c');
      const spiral=[];
      for(let i=0;i<=112;i++) {
        const a=.128*i, r=65-.424*i+2*Math.cos(a*3);
        spiral.push([72+r*Math.cos(a),72+r*Math.sin(a)]);
      }
      path(c,'#ffebbc',spiral,7);
    }),{alphaTest:.5});
    // The street drawing also lies under the tracing rolls. Don't stamp that copy.
    const flatPlan=editable ? solid(paint(384,512,c=>c.drawImage(plans[0].map.image,0,0))) : plans[0];
    for(const side of [-1,1]) {
      panel(room,side*5.18,-.136,1.32,1.84,2.35,white,flatPlan,-pi/2,.18*side);
      for(let i=0;i<2;i++) {
        const x=side*(4.73+.368*i),z=1.18+i*.18;
        shadow(room,x,-.131,z,.81,3.1);
        put(room,roll,satin,ivory,x,.033,z,1,1,1,pi/2,.11*side);
        if(editable)panel(room,x+.133*side,.033,z+1.21,.329,.329,white,curl,0,.11*side,i*2.91+side);
        for(const [r,d,col] of [[.16,1.19,0x703526],[.126,1.195,ivory],[.108,1.2,0x512c26]])
          cyl(room,x+.131*side,.033,z+d,r,.012,col,satin,pi/2,.11*side);
        for(const k of [-.42,.28])put(room,tie,satin,i?jade:0xad4331,x+k*.11*side,.033,z+k,1,1,1,pi/2,.11*side);
      }
    }
    if(editable) {
      const tracing=light(paint(512,160,c=>{
        rect(c,'#fff0bf',0,0,512,160);
        for(let i=0;i<30;i++)rect(c,'#ab6b53',10+16*i,127,2,i%5?13:28);
        path(c,'#485164',[[9,143],[472,14]],3);
        for(const [x,y] of [[62,128],[405,33]])path(c,'#485164',[[x-6,y-18],[x+6,y+18]],3);
        path(c,'#ebba7d',[[0,0],[46,0],[0,63]]);
      }));
      panel(room,-3.59,-.127,2.484,2.26,.46,white,tracing,-pi/2,-.056);
      // The pencil sits across the tracing, pointing to the model edge.
      const pencil=group('Drafting pencil',-3.58,-.071,2.438,room);
      pencil.rotation.y=.079;
      shadow(pencil,.025,-.045,.032,2.48,.18);
      for(const [x,w,col] of [[-.98,.12,0xcd6352],[-.864,.11,gold],[0,1.62,0xd94b23]])
        cyl(pencil,x,0,0,.052,w,col,col===gold?polished:satin,0,0,-pi/2);
      put(pencil,point,satin,ivory,.913,0,0,1.34,1.39,1.34,0,0,-pi/2);
      put(pencil,point,satin,iron,1.003,0,0,.35,.41,.35,0,0,-pi/2);
      panel(room,5.715,-.112,1.442,.83,1.52,white,flatPlan,-pi/2,.16);
      box(room,5.935,-.061,1.398,.336,.009,1.545,ivory,satin,0,.16,.3);
    }
    shadow(room,5.34,-.139,-.74,3.24,3.3);
    for(let i=0;i<3;i++) {
      const y=-.018+i*.27,ink=[0x1f4651,0xb4442d,0x59374b][i];
      for(const d of [-.113,.113])box(room,5.32,y+d,-.79,1.67,.034,1.96,ink,satin,0,i*.081);
      box(room,5.32,y,-.79,1.61,.198,1.91,ivory,satin,0,i*.081);
      for(const dy of [-.072,-.028,.016,.049])box(room,5.32,y+dy,-.79,1.612,.007,1.915,0xa87552,satin,0,i*.081);
    }
    shadow(room,5.6,.656,-.64,1.27,1.26);
    cyl(room,5.64,.995,-.66,.33,.66,0x0d6873,metal);
    cyl(room,5.64,1.339,-.66,.316,.02,iron);
    for(const y of [.706,.759,1.251,1.315])cyl(room,5.64,y,-.66,.344,.029,gold,polished);
    for(let i=0;i<14;i++) {
      const a=i*2.4,top=V(5.64+.39*Math.sin(a),1.59+rand()*.51,-.66+.39*Math.cos(a));
      const v=top.clone().sub(V(5.64,.72,-.66)).normalize();
      bar(room,[5.64,.72,-.66],top.toArray(),.038,one([0xe74132,0xe89e24,0x2d3341,0xf4dbb4]));
      put(room,point,satin,ivory,...top.addScaledVector(v,.076).toArray(),1,1,1,new T.Quaternion().setFromUnitVectors(up,v));
      orb(room,...top.addScaledVector(v,.062).toArray(),.012,iron);
    }
    // Framed festival print on the west wall, clipped from the original illustration.
    const poster=light(paint(384,512,(c,w,h)=>{
      rect(c,'#f7dca4',0,0,w,h);rect(c,'#103e44',13,13,w-26,h-26);
      c.drawImage(images.image,66,326,105,90,27,126,330,286);
      c.textAlign='center';c.fillStyle='#ffe2a3';c.font='bold 43px Georgia';c.fillText('BUSHWICK',192,72);
      c.font='22px Georgia';c.fillText('S U M M E R    S E R I E S',192,108);
      c.font='italic 32px Georgia';c.fillText('Music in the Park',192,467);
      for(const x of [47,337])disc(c,x,457,6,'#ea7b46');
    }));
    box(room,-10.72,2.35,2.5,.18,4.4,3.08,iron);
    box(room,-10.62,2.35,2.5,.042,4.21,2.91,gold,polished);
    panel(room,-10.59,2.35,2.5,2.76,4.08,0xffd79e,poster,0,pi/2);

    // Pin-up rail with alternate layouts and card swatches.
    let boardSign;
    if(editable) postPlan=plan=>{
      const sign=boardSign.image.getContext('2d');
      rect(sign,'#173c40',0,0,960,80);
      lettering(sign,'Planning board',240,59,56,400,'#fff0ca');
      lettering(sign,`Today: ${plan.today}`,695,58,47,431,'#ffcf7c','Arial');
      for(const x of [24,936])disc(sign,x,40,8,'#ebbd73');
      boardSign.needsUpdate=true;
      plans.forEach(({map},i)=>{
        const c=map.image.getContext('2d'), card=plan.cards[i];
        const paper=i===1?'#28566b':'#f4d4a2', ink=i===1?'#fff1c1':'#392639';
        rect(c,paper,22,23,340,45); rect(c,paper,22,424,340,67);
        c.fillStyle=ink; c.font='bold 25px Georgia';
        c.fillText(card ? card[0] : plan.date?'Event · '+plan.date:'Bushwick',29,55,325);
        c.font='bold 22px Georgia';
        c.fillText(card ? card[1] : `${plan.crowd} people`,29,449,325);
        // The small print on the wall fits the date and countdown. The
        // close-up adds the lead time. Undated instructions stay intact.
        const timing=card ? card[2] : plan.indoor?'Warehouse':'Street';
        c.fillText(Array.isArray(timing)?timing.slice(1).join(' · '):timing,29,478,325);
        rect(c,plan.edited?.[i]?'#ffab33':paper,270,8,74,15);
        map.needsUpdate=true;
      });
    };
    box(room,10.65,2.3,2,.16,3.3,6.15,iron);
    box(room,10.55,2.3,2,.08,3.12,5.92,0x995e46,timber);
    if(editable) {
      box(room,10.455,3.6,2,.085,.403,4.39,gold,polished);
      box(room,10.748,3.21,6.797,.084,.053,3.38,0x76402a);
      const study=light(paint(300,372,c=>{
        rect(c,'#ffefca',0,0,300,372);
        for(let i=0;i<21;i++)rect(c,'#91b2c06e',8,16*i+14,284,1);
        c.strokeStyle='#205062';c.lineWidth=5;c.beginPath();
        c.moveTo(32,268);c.lineTo(32,112);c.quadraticCurveTo(150,-19,268,112);c.lineTo(268,268);c.closePath();c.stroke();
        c.beginPath();c.moveTo(32,156);c.quadraticCurveTo(150,25,268,156);c.stroke();
        for(let j=0;j<5;j++)rect(c,j%2?'#d23f2d':'#e9b34a',54+j*43,202,22,49);
        rect(c,'#e9b34a',95,268,110,27);
        path(c,'#a87754',[[268,372],[300,334],[300,372]]);
      }));
      const elevation=solid(paint(384,512,c=>c.drawImage(plans[1].map.image,0,0)));
      for(const [i,art] of [elevation,flatPlan,study].entries()) {
        const z=5.805+i*.996;
        panel(room,10.732,2.531,z+.01,.946,1.271,0x986244,satin,0,-pi/2,.09*(1-i));
        panel(room,10.705,2.571,z,.943,1.26,white,art,0,-pi/2,.09*(1-i));
        box(room,10.667,3.196,z,.067,.213,.087,gold,polished);
      }
      bar(room,[10.69,3.156,7.847],[10.69,1.951,7.739],.009,0xe6bc86);
      boardSign=paint(960,80,()=>{});
      panel(room,10.408,3.6,2,4.32,.354,white,light(boardSign),0,-pi/2);
    }
    for(let i=0;i<4;i++) {
      const z=.07+i*1.27,y=2.36+.17*Math.sin(i*3.78);
      panel(room,10.496,y-.07,z+.05,1.22,1.71,0x58302b,satin,0,-pi/2,.068*Math.cos(i));
      panel(room,10.489,y,z,1.14,1.64,white,plans[i],0,-pi/2,.068*Math.cos(i));
      orb(room,10.46,y+.76,z,.045,0xdc2d21);
      for(let j=0;j<3;j++)panel(room,10.483,1.19,z-.32+j*.35,.296,.24,[0x5a7680,0xf0794a,0xddac32,jade,0x763432,ivory][i+j],satin,0,-pi/2);
    }
    for(const side of [-1,1]) {
      const z=side<0?2.5:2,py=side<0?4.76:4.33;
      // Picture lights, flat-file drawers and the stock of linen-bound surveys.
      bar(room,[side*10.8,py,z],[side*9.89,py,z],.049,gold,polished);
      cyl(room,side*9.89,py,z,.125,2.24,gold,polished,pi/2);
      box(room,side*9.86,py-.11,z,.158,.085,2.09,bulb,lit);
      panel(room,side*9.71,py-.16,z,4.4,1.24,0xff8843,haze,0,-side*pi/2);
      lamp(room,side*9.76,py-.29,z,0xffab54,9,5.4);
      const top=side<0?-.19:.46;
      box(room,side*10.12,top,z,1.29,.14,6.74,0xd4a483,timber);
      box(room,side*10.18,top-1.77,z,1.14,3.43,6.59,0x633529,timber);
      for(let j=0;j<6;j++)for(const k of [-1,1]) {
        const y=top-.38-j*.54;
        box(room,side*9.58,y,z+k*1.62,.13,.483,3.19,0xb57462,timber);
        box(room,side*9.48,y,z+k*1.62,.09,.17,.55,gold,polished);
        box(room,side*9.425,y,z+k*1.62,.03,.083,.41,ivory);
      }
      if(editable)ivy(side*9.87,top+.07,z+3.05,side<0?.79:.65,true);
      else ivy(side*10,top+.075,z+2.61,1.33);
      for(let i=0;i<9;i++) {
        const h=.64+rand()*.66,bz=z-2.97+i*.193;
        box(room,side*10,top+.075+h*.5,bz,.73,h,.176,one([jade,0xb54f2d,0x253d50,0x703c48]));
        for(const k of [.13,.18,.75,.78,.82])box(room,side*9.621,top+.075+k*h,bz,.015,.022,.147,gold,polished);
      }
      for(let j=0;j<3;j++)box(room,side*10.13,top+.163+j*.184,z+.18,1.12,.17,1.67,j===1?0x324862:ivory,satin,0,.16*j);
      for(const offset of [-2.2,.18,2.61])shadow(room,side*10.14,top+.073,z+offset,1.45,2.84);
    }
  }

  if(editable)seed=1835319591;
  // Bushwick. The printed base carries asphalt, paint, sidewalk seams and
  // long sunset shadows, all in the same coordinates as the buildings above it.
  const block=group('Bushwick scale model');
  const roadPrint=paint(2048,1024,(c,w,h)=>{
    rect(c,editable?'#292838':'#302d42',0,0,w,h);
    c.save(); c.translate(w/2,h/2);c.scale(w/8.8,h/4.4);
    for(const s of [-1,1]) {
      const x=s===1?.56:-4.4;
      rect(c,'#c99879',x,-2.2,3.84,3.71);
      for(let j=0;j<15;j++)for(let i=0;i<16;i++)rect(c,one(['#e8c29f','#f5cba5','#efc498']),x+i*.24,-2.2+j*.247,.236,.243);
      for(let i=0;i<7;i++){
        rect(c,'#ffecd2',s*.59,1.54+.084*i,.045,.048);
        rect(c,'#edc695',s*(.87+i*.49)-.128,1.85,.24,.019);
      }
      for(let i=0;i<23;i++)rect(c,'#eadaca',s*.49,-2.2+.16*i,.011,.11);
      path(c,'#27152689',[[s*.96,-1],[s*2.97,-1],[s*3.6,1.1],[s*1.5,.65]]);
      rect(c,ramp(c.createLinearGradient(s*.56,0,s*.29,0),[[0,'#ffac5a67'],[.17,'#2019239a'],[1,'#170d1d00']]),s*.56,-2.2,-s*.27,3.71);
      // Pools of colour from the stalls and the warehouse spill onto the asphalt.
      for(const [u,v] of [[.64,-1.27],[.64,-.19],[.64,1.296],[2.52,1.55]]) {
        const g=ramp(c.createRadialGradient(s*u,v,0,s*u,v,.54),[[0,'#ffbc6fb3'],[.38,'#ce665433'],[1,'#a1594f00']]);
        if(editable)c.globalAlpha=.6;
        rect(c,g,s*u-.54,v-.54,1.08,1.08);
        c.globalAlpha=1;
      }
    }
    if(!editable)for(let i=0;i<1500;i++){
      const x=one([-1,1])*(.46-rand()**2*.35),z=-2.2+rand()*4.4;
      rect(c,one(['#ffcb772d','#ff905538','#c4c3ff29']),x,z,.003+rand()*.068,.004+rand()*.007);
    }
    for(const [x,z] of [[-.17,.61],[.24,-1.24],[1.3,1.72],[-1.81,2.08]]){
      disc(c,x,z,.062,'#151127');disc(c,x,z,.056,'#8a615b');disc(c,x,z,.05,'#322738');
      for(let i=-3;i<=3;i++)rect(c,'#77595a',x-.031,z+i*.01,.062,.004);
    }
    for(let i=0;i<8;i++)rect(c,'#efba51',-.013,-2.18+i*.414,.026,.21);
    if(!editable)for(let i=0;i<12;i++)rect(c,'#f3e2c8',-.51+i*.087,1.315,.047,.17);
    rect(c,'#f3e2c8',-.47,1.208,.405,.025);
    rect(c,'#f3e2c8',.073,1.208,.405,.025);
    c.restore();
    if(!editable)for(let i=0;i<48000;i++)rect(c,i%2?'#241b3039':'#ffe6ab38',w*rand(),h*rand(),rand()*2,2);
  });
  const avenue=editable?solid(roadPrint):new T.MeshPhongMaterial({shininess:26,specular:0x4e3954,map:roadPrint});
  box(block,0,-.078,0,8.87,.13,4.47,0x37242e);
  box(block,0,-.028,0,8.879,.016,4.48,gold,polished);
  for(const x of [-4.29,-3.55,-1.45,1.45,3.55,4.29])cyl(block,x,-.079,2.24,.025,.014,gold,polished,pi/2);
  panel(block,0,0,0,8.8,4.4,white,avenue,-pi/2);
  if(editable) {
    // Printed face, pale mount board and a dark backing above the pins.
    box(block,0,-.012,0,8.86,.018,4.457,0x372632);
    box(block,0,-.036,0,8.894,.032,4.486,0xffdfaa,lit);
    box(block,0,-.054,0,8.898,.008,4.489,0x884736);
    box(block,0,-.015,-2.201,8.82,.078,.069,ivory);
    box(block,0,.034,-2.201,8.82,.017,.069,0x783c2a);
    for(let i=0;i<12;i++) {
      const x=-.487+i*.087;
      box(block,x,.002,1.4,.047,.004,.17,0xffecc1,satin,0,i===9?.035:0);
      if(i===2 || i===9)box(block,x+.001,.005,1.461,.048,.003,.059,0xecc899,satin,0,-.04);
    }
  }
  for(const side of [-1,1]) {
    box(block,side*.56,.011,-.347,.043,.04,3.7,ivory);
    box(block,side*2.48,.011,1.514,3.83,.04,.038,ivory);
  }
  const nightWindow=light(paint(64,128,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,h);
    g.addColorStop(0,'#a54c28');g.addColorStop(.46,'#ffae48');g.addColorStop(.82,'#ffda82');g.addColorStop(1,'#e99148');
    rect(c,g,0,0,w,h);
    for(const x of [0,29,58])rect(c,'#2f1724',x,0,6,h);
    for(const y of [0,47,122])rect(c,'#301823',0,y,w,6);
    rect(c,'#8237237f',5,5,w-10,23);
    for(let i=0;i<5;i++)rect(c,'#6526359f',6,8+4*i,w-12,1.5);
    path(c,'#6b303064',[[4,51],[24,51],[13,97],[16,122],[4,122]]);
    rect(c,'#683325af',39,108,17,14);disc(c,48,104,7,'#53243f94');
  }));
  function tenement(x,z,w,d,h,levels,tint,escape) {
    const front=z+d/2,side=Math.sign(x);
    shadow(block,x+.14,.004,z+.15,w*1.86,d*1.98);
    box(block,x,h/2,z,w,h,d,tint,bricks);
    box(block,x,h+.015,z,w+.034,.055,d+.034,iron);
    box(block,x,h+.039,z,w-.084,.017,d-.084,0x4a3941);
    box(block,x+.124,h+.108,z-.085,.26,.145,.28,0x956c54);
    box(block,x+.124,h+.186,z-.085,.29,.014,.31,0xd2a484);
    shadow(block,x+.165,h+.049,z-.049,.65,.53);
    for(let j=0;j<6;j++)box(block,x+.124,h+.195,z-.181+j*.036,.188,.008,.015,iron);
    box(block,x,h-.072,front+.023,w,.019,.027,0xc8895a);
    for(let i=0;i<8;i++) box(block,x-w*.455+i*w*.13,h-.033,front,.038,.08,.054,0x563744);
    for(let i=0;i<levels;i++){
      const y=.15+i*(h-.06)/levels;
      for(let j=0;j<4;j++) {
        const pos=x+(j-1.5)*w*.23;
        const tone=one([0x563339,0x362c42,0xffb776,0xfda563,0x5d4851,white]);
        panel(block,pos,y,front+.002,w*.142,.193,tone,nightWindow);
        box(block,pos,y+.106,front+.005,w*.18,.021,.038,0xd19869);
        box(block,pos,y-.105,front+.005,w*.176,.021,.036,0x4e3032);
        if(Math.abs(x)<2){
          const edge=x-side*(w/2+.003),pz=z+(j-1.5)*d*.24;
          panel(block,edge,y,pz,d*.149,.198,tone,nightWindow,0,-side*pi/2);
          box(block,edge,y-.105,pz,.034,.021,d*.174,iron);
          box(block,edge,y+.105,pz,.037,.023,d*.18,0xce9564);
        }
      }
      if(i&&escape) {
        box(block,x,y-.106,front+.07,.49,.016,.135,iron);
        box(block,x,y-.006,front+.136,.49,.009,.008,iron);
        for(let k=-5;k<=5;k++)box(block,x+k*.047,y-.055,front+.136,.006,.102,.008,iron);
        for(const dz of [.014,.1])bar(block,[x+.21,y-.106,front+dz],[x-.2,y-.11-(h-.06)/levels,front+dz],.008,iron);
      }
    }
    if(Math.abs(x)<2){
      const edge=x-side*(w/2+.061);
      for(let k=0;k<10;k++)box(block,edge,.259,z+(k-4.5)*d*.09,.151,.03,d*.09,k%2?ivory:0xce3631,satin,0,0,side*.23);
    }
  }
  for(const side of [-1,1]) {
    tenement(side*1.41,-1.59,.95,1.04,1.23,4,0xd0948d,false);
    tenement(side*1.41,-.532,.95,.975,1.03,3,white,true);
    tenement(side*2.53,-1.54,1.16,1.16,1.25,4,0xffdaaa,true);
    tenement(side*3.69,-1.51,1.08,1.11,1.62,5,0xba9a9a,true);
  }
  tenement(-3.77,-.448,.95,.935,1.08,3,0xf8c1a3,false);
  function tank(x,y,z) {
    for(const a of [-1,1])for(const b of [-1,1])bar(block,[x+a*.14,y,z+b*.14],[x+a*.102,y+.254,z+b*.102],.014,iron);
    for(const a of [-1,1]) {
      bar(block,[x-a*.14,y,z+.14],[x+a*.102,y+.254,z+.102],.008,iron);
      cyl(block,x+a*.043,y+.33,z+.199,.006,.66,brass,metal);
    }
    for(let j=0;j<10;j++)box(block,x,y+.06+j*.063,z+.202,.09,.008,.008,brass,metal);
    cyl(block,x,y+.41,z,.19,.366,0x9e6640,timber);
    for(let j=0;j<4;j++)cyl(block,x,y+.26+j*.094,z,.194,.018,iron);
    put(block,new T.ConeGeometry(.236,.158,14),satin,0x463644,x,y+.668,z,1,1,1);
  }
  tank(-3.7,1.67,-1.28);tank(2.08,1.32,-1.37);
  // Two inks on a cut leaf. Use the same little lino block on the backing
  // card and on the raised sprays, with the point aimed away from its twig.
  function printLeaf(c,x,y,angle,length,ink) {
    c.save();c.translate(x,y);c.rotate(angle);c.scale(length,length);
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-.56,-.39,0,-1);
    c.quadraticCurveTo(.54,-.43,0,0);c.fillStyle=ink;c.fill();
    c.lineWidth=.052;c.strokeStyle='#19453699';c.stroke();
    c.beginPath();c.moveTo(0,0);c.lineTo(0,-1);c.quadraticCurveTo(.54,-.43,0,0);
    c.fillStyle='#14534468';c.fill();
    path(c,'#fff0a7',[[0,0],[0,-.68]],.048);c.restore();
  }
  // A second die cuts the stepped overlaps and stamps their shadow on the
  // first sheet. Leave the central slot free on both sides of each fold.
  function sprays(c,under) {
    for(const s of [-1,1])for(const [x,y,a] of [[73,139,-.44],[61,230,.09]]) {
      c.save();c.translate(128+s*x,y);c.scale(s,1);c.rotate(a);
      if(under)c.translate(1,8);
      c.beginPath();c.moveTo(-41,3);c.bezierCurveTo(-24,-19,-24,-34,-4,-26);
      c.bezierCurveTo(1,-43,26,-43,29,-23);c.bezierCurveTo(52,-24,54,3,29,9);
      c.bezierCurveTo(20,29,-9,24,-13,14);c.closePath();
      c.fillStyle=under?'#082f30bb':y<200?'#588c38':'#247356';c.fill();
      if(!under) {
        c.strokeStyle='#daea8b';c.lineWidth=2.4;c.stroke();
        path(c,'#ffe9a7',[[-38,4],[-6,-1],[17,-14]],2.6);
        for(const [u,v,r,n,tint] of [[-19,1,.22,22,'#d9df67'],[-10,0,1.99,26,'#9dc649'],
          [1,-6,.61,29,'#fff2a0'],[12,-11,1.38,26,'#e7bb47']])printLeaf(c,u,v,r,n,tint);
      }
      c.restore();
    }
  }
  const paperInk={alphaTest:.42,side:T.DoubleSide};
  const paperTree=editable && light(paint(256,384,c=>{
    c.beginPath();c.moveTo(117,380);c.lineTo(115,254);
    c.bezierCurveTo(79,278,42,256,43,227);c.bezierCurveTo(3,220,0,174,29,149);
    c.bezierCurveTo(1,105,34,71,69,78);c.bezierCurveTo(65,9,143,-11,166,46);
    c.bezierCurveTo(211,33,243,87,218,119);c.bezierCurveTo(263,132,258,209,215,209);
    c.bezierCurveTo(209,266,161,264,140,248);c.lineTo(141,380);c.closePath();
    c.strokeStyle='#ffefb9';c.lineWidth=11;c.stroke();c.clip();
    rect(c,ramp(c.createLinearGradient(0,12,0,252),[[0,'#b8c54b'],[.34,'#519247'],
      [.65,'#236749'],[1,'#10463f']]),0,0,256,384);
    rect(c,'#6b3b2d',114,248,30,136);
    for(const s of [-1,1]) {
      c.save();c.translate(128,s*4);c.scale(s,1);
      // Tapered limbs, forks and the alternating leaves at their tips.
      path(c,'#ffedb7',[[0,81],[12,59],[13,39]],3);
      printLeaf(c,12,58,1.08,20,'#fff096');printLeaf(c,13,45,.24,23,'#ffcf47');
      for(const [x,y,span] of [[39,86,48],[72,125,61],[95,175,54],[52,218,33]]) {
        path(c,'#ffdf93',[[0,y+span+6],[x*.6,y+18],[x,y],[x*.54,y+12],[0,y+span-5]]);
        path(c,'#f7d47e',[[x*.56,y+16],[x*.53,y-8],[x*.67,y-25]],2.8);
        printLeaf(c,x*.54,y+4,-.35,25,'#afce58');
        printLeaf(c,x*.54,y-5,.41,29,s<0?'#f6cc46':'#ecdf6a');
        printLeaf(c,x*.32,y+span*.51,-.47,23,'#91bb55');
        printLeaf(c,x*.79,y+10,1.86,29,'#91be56');
        printLeaf(c,x-5,y+2,.56,28,'#c9d464');
        printLeaf(c,x,y+2,1.41,22,'#afce58');
      }
      c.restore();
    }
    sprays(c,true);
    rect(c,'#072f3838',128,0,128,384);
    rect(c,ramp(c.createLinearGradient(111,0,146,0),[[0,'#0e282000'],[.5,'#09233194'],[1,'#0e282000']]),106,0,46,384);
    path(c,'#ffedb7',[[121,382],[124,96],[128,18],[133,96],[135,382]]);
    rect(c,'#724437',126,11,4,131);rect(c,'#a96036',126,228,4,156);
  }),paperInk);
  const overprint=editable && light(paint(256,384,c=>sprays(c,false)),paperInk);
  const folded=editable && new T.PlaneGeometry(1,1,4);
  if(editable)for(const vertex of [1,3,6,8])folded.attributes.position.setZ(vertex,.018);
  function tree(g,x,z,h) {
    shadow(g,x+.064,.007,z+.036,h*.92,h*.58);
    if(editable) {
      const twist=.47+.18*Math.sin(x*4+z*5);
      box(g,x,.011,z,.19,.02,.172,0x723931,satin,0,twist);
      box(g,x,.029,z,.189,.019,.17,ivory,satin,0,twist);
      for(let i=0;i<2;i++) {
        const turn=twist+i*pi/2;
        box(g,x,.04,z,.154,.005,.018,0x61362b,satin,0,turn);
        const tint=i?0xffdf9e:white;
        panel(g,x,h*.5+.032,z,h*.675,h,tint,paperTree,0,turn);
        for(const angle of [turn,turn+pi])put(g,folded,overprint,tint,x,h*.5+.032,z,h*.675,h,h,0,angle);
      }
      return;
    }
    box(g,x,.037,z,.148,.069,.148,0x62372a);
    cyl(g,x,h*.35,z,h*.031,h*.64,0x60372a);
    for(let j=0;j<12;j++) {
      const a=j*2.4,r=h*(.052+rand()*.129);
      const tx=x+Math.cos(a)*r,tz=z+Math.sin(a)*r,ty=h*(.58+j*.037);
      if(j<4)bar(g,[x,h*.25,z],[tx,ty,tz],h*.019,0x673d2c);
      orb(g,tx,ty,tz,h*(.13+rand()*.095),one([0x548b38,0x2b5a31,0x84992c,0xa09832,0x43592c]));
      orb(g,tx-h*.067,ty+h*.109,tz+h*.087,h*.071,one([0x92ae4a,0xe5a036,0x68a742]));
    }
  }
  for(const s of [-1,1]) {
    for(let i=0;i<5;i++)tree(block,s*.776,-1.9+.61*i,.38+rand()*.21);
    tree(block,s*4.03,1.18,.73);tree(block,s*4.04,.57,.67);
    for(const z of [-1.27,-.19,1.296]) {
      const x=s*.623;
      shadow(block,x,.004,z,.18,.17);
      cyl(block,x,.284,z,.014,.522,iron);cyl(block,x,.094,z,.032,.176,iron);
      cyl(block,x,.516,z,.044,.062,gold,polished);
      for(const [y,r] of [[.031,.047],[.175,.04],[.21,.026],[.482,.022],[.637,.046]])cyl(block,x,y,z,r,.014,gold,polished);
      orb(block,x,.575,z,.051,bulb,lit,.07,.051,round);
      cyl(block,x,.649,z,.029,.024,iron);halo(block,x,.572,z+.05,.57);
      orb(block,x,.677,z,.016,gold,polished);
      pool(block,x,.012,z,.64,.6,0xe99641);
      pool(block,x-s*.19,.006,z+.23,.12,.93,0xe98641);
    }
  }
  const blade=light(paint(320,72,(c,w,h)=>{
    rect(c,'#104843',0,0,w,h);c.strokeStyle='#ece2bc';c.lineWidth=4;c.strokeRect(4,4,w-8,h-8);
    c.fillStyle='#fff6d8';c.font='bold 44px Arial';c.textAlign='center';c.fillText('BUSHWICK AV',160,52);
  }));
  box(block,.728,.412,1.328,.32,.076,.024,iron);
  panel(block,.728,.412,1.341,.318,.074,white,blade);
  const flag=new T.BufferGeometry();
  flag.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,0,-1,0,.5,0,0],3));
  flag.computeVertexNormals();
  const bunting=[0xe94039,0xffbb1e,0x319d99,0xffeeb2,0xf17368];
  function garland(g,x1,x2,y,z,dip,n,flags) {
    let a=[x1,y,z];
    for(let i=1;i<=n;i++) {
      const u=i/n,x=x1+u*(x2-x1),b=[x,y-4*dip*u*(1-u),z];
      bar(g,a,b,.0038,iron);
      if(i<n){
        if(flags)put(g,flag,satin,one(bunting),x,b[1],z,.082,.114,1,-.22,rand()*.6-.3);
        else {orb(g,x,b[1]-.014,z,.016,bulb,lit,.022);halo(g,x,b[1]-.014,z+.018,.214);}
      }
      a=b;
    }
  }
  for(const z of [-1.52,-.62,.27,.93]) {
    for(const s of [-1,1])cyl(block,s*.89,.51,z,.012,1.02,iron);
    garland(block,-.89,.89,1.01,z,.153,17,false);
    if(z<.7)garland(block,-.89,.89,.899,z,.16,14,true);
  }
  // Tiny painted figures, with raised arms in the crowd and instruments on stage.
  const clothes=[0xe04a31,0x2e4052,0xf1b734,0x308b84,0x762749,0xefe1c4,0x563457];
  function person(g,x,y,z,arms=false,scale=1,coat=one(clothes)) {
    const skin=one([0xae6041,0x753f31,0xf1ad72,0xffcf93]),hair=one([iron,0x51312b,0x9a4824]);
    const size=.16*scale;
    shadow(g,x+.015,y+.004,z,.139,.077);
    for(const s of [-1,1]){
      box(g,x+s*.017,y+size*.2,z,.021,size*.4,.027,iron);
      const high=arms&&rand()<.8;
      bar(g,[x+s*.022,y+size*.65,z],[x+s*(high?.067:.04),y+size*(high?1.06:.38),z+.009],.009,high?skin:coat);
    }
    box(g,x,y+size*.553,z,.057,size*.376,.04,coat);
    const face=(g===gig||g.parent===gig)&&y<.1?-1:1;
    if(editable) {
      // Printed faces, folded over a paper core. Give each cutout a pale
      // edge, an inked fringe, collar and a tab under both shoes.
      const disc=(dx,dy,dz,r,tint)=>cyl(g,x+dx,y+size*dy,z+face*dz,r,.008,tint,satin,pi/2);
      box(g,x,y+.003,z,.073,.006,.041,0xe2c49a);
      if(g===gig) {
        // The folded side catches less light than the front print.
        box(g,x,y+size*.55,z-.005,.072,size*.408,.034,ivory,lit);
        box(g,x+.023,y+size*.55,z+.021,.012,size*.365,.006,0x49253b,lit);
        box(g,x-.023,y+size*.55,z+.021,.006,size*.36,.006,ivory,lit);
      }
      disc(0,.872,-.009,.036,ivory);disc(0,.881,0,.034,hair);
      if(face<0)disc(0,.892,-.018,.033,hair);
      disc(0,.849,.009,.029,skin);disc(-.009,.983,.018,.017,hair);disc(.012,.975,.018,.014,hair);
      for(const s of [-1,1]) {
        disc(s*.012,.85,.019,.0039,iron);
        box(g,x+s*.017,y+.012,z,.023,.009,.03,0xf5d4a1);
      }
      box(g,x,y+size*.714,z+.021,.03,.007,.003,ivory);
    } else {
      orb(g,x,y+size*.857,z,.029,skin,satin,.033);
      orb(g,x,y+size*.96,z,.032,hair,satin,.02,.032);
      orb(g,x,y+size*.884,z-face*.014,.029,hair,satin,.022,.02);
      if(face>0)for(const s of [-1,1])orb(g,x+s*.011,y+size*.863,z+.024,.0037,iron);
    }
    if(coat===0xf1b734||coat===0x2e4052){
      cyl(g,x,y+size*.975,z,.042,.008,ivory);
      cyl(g,x,y+size*.975+.011,z,.029,.023,coat);
    }
    if(coat===0x308b84||coat===0xe04a31)box(g,x,y+size*.59,z,.058,.009,.042,ivory);
  }
  const X=2.53,gig=group('Festival touring company',-X);
  for(let i=0;i<38;i++) {
    const x=(i%2?1:-1)*(.67+rand()*.22),z=-2.12+Math.floor(i/2)*.189+rand()*.056;
    person(block,x,0,z,false,.84+rand()*.29);
  }
  function vehicle(g,x,z,paint,truck=false) {
    const length=truck?.69:.447;
    shadow(g,x,.005,z,length*1.52,.38);
    box(g,x,.085,z,length,.092,.188,paint,metal);
    box(g,x+.013,.156,z,.26,.077,.175,0x26314c,metal);
    box(g,x+.013,.202,z,.25,.024,.185,paint);
    for(const s of [-1,1]) {
      for(const a of [-1,1]) {
        cyl(g,x+s*length*.32,.053,z+a*.092,.047,.029,iron,satin,pi/2);
        cyl(g,x+s*length*.32,.053,z+a*.109,.021,.009,brass,metal,pi/2);
      }
      box(g,x+length/2,.11,z+s*.069,.019,.029,.031,bulb,lit);
      box(g,x-length/2,.11,z+s*.069,.012,.039,.032,0xff3821,lit);
      box(g,x+s*length*.5,.062,z,.022,.017,.19,ivory,metal);
      if(editable)box(g,x+s*(length*.5+.009),.052,z,.014,.011,.182,ivory,satin,0,0,-s*.45);
      box(g,x+.013+s*.126,.159,z,.017,.072,.181,paint);
      if(!truck) {
        for(let i=-4;i<=4;i++)box(g,x+i*.022,.11,z+s*.095,.015,.016,.005,i%2?iron:ivory);
        box(g,x+.109,.137,z+s*.101,.028,.016,.02,paint,metal);
      }
    }
    box(g,x+length*.5,.106,z,.009,.033,.09,iron);
    for(const y of [.096,.106,.116])box(g,x+length*.5+.006,y,z,.005,.004,.077,ivory);
    box(g,x-length*.5-.002,.089,z,.006,.025,.056,gold,lit);
    box(g,x,.161,z,.013,.077,.18,paint);
    if(truck) {
      box(g,x-.071,.222,z,.51,.314,.235,paint);
      box(g,x-.071,.389,z,.53,.024,.249,ivory);
      box(g,x-.084,.249,z+.119,.38,.123,.01,0xffaf41,lit);
      box(g,x-.084,.19,z+.148,.437,.021,.082,brass);
      for(let j=0;j<9;j++)box(g,x-.281+j*.049,.324,z+.153,.049,.025,.115,j%2?ivory:0xd72e29,satin,.28);
    } else {
      box(g,x,.227,z,.067,.03,.046,bulb,lit);
      pool(g,x+.28,.004,z,.37,.25,0xe9963d);
    }
  }
  const cab=group('Yellow cab');vehicle(cab,0,0,0xffab10);
  vehicle(block,-3.31,1.715,0xffac12);vehicle(block,3.486,1.731,0x40818a);
  vehicle(block,-3.68,.735,0x239ca0,true);vehicle(block,-1.361,.388,0xdd4236,true);
  for(let i=0;i<3;i++) {
    const van=group('Avenue traffic',i===1?-.264:.22,0,-1.83+i*.93);
    van.rotation.y=i===1?pi/2:-pi/2;vehicle(van,0,0,i===1?0xe24b26:0xfdaa21);
    for(const side of [-1,1]) {
      const col=i===1?0xff3420:0xffc966;
      halo(block,van.position.x+side*.069,.11,van.position.z+.238,.205,col);
      pool(block,van.position.x+side*.069,.006,van.position.z+.406,.108,.68,col);
    }
  }

  // The warehouse is hollow. A sectional loading door closes the entire opening
  // while the band plays outside. Both venues share one touring rig and crowd.
  const hall=group('Freight hall',X);
  shadow(hall,.03,.005,.18,3.77,3.55);
  box(hall,0,.018,.24,2.32,.033,2.418,0x653435);
  box(hall,0,.673,-.91,2.262,1.334,.1,0xa45d4b,bricks);
  const arch=light(paint(128,208,(c,w,h)=>{
    c.beginPath();c.arc(64,64,56,pi,0);c.lineTo(120,h);c.lineTo(8,h);c.clip();
    const glow=c.createLinearGradient(0,0,w,h);
    glow.addColorStop(0,'#bc451e');glow.addColorStop(.7,'#ffc450');glow.addColorStop(1,'#d25d21');
    rect(c,glow,0,0,w,h);
    for(let i=0;i<24;i++)rect(c,one(['#ffdaa32d','#65233826']),8+i%4*29,12+Math.floor(i/4)*36,29,36);
    for(let j=0;j<19;j++)rect(c,'#48193440',rand()*w,181+rand()*19,9,29);
    for(let i=0;i<3;i++)rect(c,'#4a2530',32+i*30,0,5,h);
    for(let i=0;i<3;i++)rect(c,'#4a2530',0,52+i*54,w,6);
    c.strokeStyle='#572333';c.lineWidth=8;c.stroke();
  }),{alphaTest:.4});
  for(const side of [-1,1]) {
    box(hall,side*1.115,.702,.229,.137,1.41,2.458,white,bricks);
    box(hall,side*1.013,.684,1.37,.393,1.368,.15,white,bricks);
    box(hall,side*.824,.566,1.453,.054,1.132,.05,iron);
    box(hall,side*1.19,.687,1.452,.082,1.374,.073,0xa85942);
    if(editable) {
      box(hall,side*1.227,.687,1.452,.014,1.374,.085,ivory);
      box(hall,side*1.208,.687,1.491,.037,1.374,.008,ivory);
      box(hall,side*1.19,.689,.228,.016,1.382,2.433,white,bricks);
    }
    for(const y of [.205,.718]) {
      panel(hall,side*1.01,y,1.45,.231,.353,white,arch);
      box(hall,side*1.01,y-.175,1.464,.253,.022,.052,0xc27b58);
    }
    for(const y of [.088,.996,1.28])box(hall,side*1.188,y,1.463,.114,.038,.085,gold,polished);
    for(let i=0;i<5;i++) {
      const z=-.64+i*.44;
      panel(hall,side*(editable?1.201:1.187),.801,z,.281,.552,white,arch,0,side*pi/2);
      if(editable) {
        for(const k of [-1,1])box(hall,side*1.211,.731,z+k*.123,.039,.411,.014,0x8e422d);
        for(let j=0;j<9;j++) {
          const a=pi*j/8;
          box(hall,side*1.211,.935+.141*Math.sin(a),z+.123*Math.cos(a),.037,.055,.02,j===4?ivory:0xc17452,satin,-a);
        }
      }
      box(hall,side*1.195,.695,z-.207,.053,1.39,.071,0x964631);
      box(hall,side*1.207,.521,z,.062,.031,.314,0xca895e);
      panel(hall,side*1.192,.787,z,.54,.91,0xe96c32,haze,0,side*pi/2);
    }
    box(hall,side*.62,1.518,.221,1.336,.068,2.626,0x6b2b32,metal,0,0,-side*.275);
    for(let j=0;j<19;j++)box(hall,side*.62,1.551,-1.055+j*.14,1.33,.019,.013,0xad5241,metal,0,0,-side*.275);
    box(hall,side*.62,1.528,1.543,1.335,.019,.026,gold,polished,0,0,-side*.275);
    for(let i=0;i<10;i++)orb(hall,side*(.073+i*.126),1.648-.035*i,1.544,.012,bulb,lit);
    box(hall,side*1.016,.493,1.48,.054,.078,.069,bulb,lit);
    for(const y of [.445,.541])box(hall,side*1.016,y,1.48,.078,.015,.083,iron);
    pool(hall,side*1.016,.008,1.532,.376,.52,0xff882b);
    halo(hall,side*1.016,.49,1.528,.53);
    garland(hall,side<0?-1.22:.82,side<0?-.82:1.22,1.083,1.5,.108,6,false);
  }
  box(hall,0,1.25,1.369,2.35,.237,.16,white,bricks);
  const gable=new T.BufferGeometry();
  gable.setAttribute('position',new T.Float32BufferAttribute([-1.25,0,0,1.25,0,0,0,.35,0],3));
  gable.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,.24],2));gable.computeVertexNormals();
  put(hall,gable,bricks,white,0,1.329,1.445,1,1,1);
  box(hall,0,1.184,1.474,1.747,.096,.109,iron);
  box(hall,0,1.139,1.515,1.63,.017,.069,bulb,lit);
  const marquee=light(paint(768,64,(c,w,h)=>{
    rect(c,'#221725',0,0,w,h);rect(c,'#d48553',0,3,w,3);rect(c,'#b46535',0,h-6,w,3);
    c.font='bold 44px Georgia';c.textAlign='center';c.fillStyle='#fff4c0';c.shadowColor='#ff813b';c.shadowBlur=9;
    c.fillText('F R E I G H T    H A L L',384,48);
    for(const x of [33,64,95,673,704,735])disc(c,x,32,6,'#ffdf93');
  }));
  panel(hall,0,1.193,1.535,1.728,.112,white,marquee);
  for(let i=-3;i<=3;i++)panel(hall,.19*i,1.354,1.451,.173,.244-.04*Math.abs(i),white,arch);
  const door=group('Sectional door',X,0,1.38);
  box(door,0,.571,0,1.638,1.124,.048,0x613731);
  for(let i=0;i<22;i++)box(door,0,.071+.049*i,.028,1.636,.043,.022,i<5?0x4c2d37:0x72434a,metal);
  for(const s of [-1,1]) {
    box(door,s*.755,.56,.05,.035,1.093,.031,0x382435,metal);
    for(let i=0;i<11;i++)orb(door,s*.755,.092+i*.093,.068,.009,gold,polished);
    panel(door,s*.43,1.108,.069,1.53,.42,0xff833c,haze);
    halo(door,s*.43,.663,.092,.77,0xb74122);
  }
  box(door,0,.061,.056,1.622,.028,.032,0xb29279,metal);
  for(const x of [-.53,0,.53]) {
    box(door,x,.807,.041,.493,.29,.028,iron);
    for(let i=-1;i<=1;i++)panel(door,x+i*.152,.81,.058,.149,.24,white,nightWindow);
    box(door,x,.222,.045,.139,.034,.027,iron);
    box(door,x,.225,.063,.124,.014,.016,gold,polished);
  }
  garland(door,-.814,.814,.635,.098,.109,16,false);
  for(const x of [1.277,3.82])person(block,x,0,1.376);

  const market=group('Community market',-X);
  function tent(g,x,z,col) {
    shadow(g,x,.005,z,.94,.75);
    for(const a of [-1,1])for(const b of [-1,1])cyl(g,x+a*.198,.155,z+b*.149,.009,.311,iron);
    box(g,x,.078,z,.42,.152,.223,col); box(g,x,.16,z,.452,.019,.25,ivory);
    put(g,pyramid,satin,col,x,.424,z,.36,.19,.302,0,pi/4);
    for(let i=0;i<9;i++)box(g,x-.224+i*.056,.306,z+.2,.056,.06,.022,i%2?col:ivory);
    for(let i=0;i<7;i++)orb(g,x-.201+i*.067,.275,z+.193,.009,bulb,lit);
    for(let j=0;j<3;j++) {
      const bx=x-.135+j*.135;
      box(g,bx,.188,z+.045,.126,.033,.12,0x9d532a,timber);
      for(let i=0;i<6;i++)orb(g,bx+(i%3-1)*.035,.211,z+.024+Math.floor(i/3)*.043,.021,[0xe32f22,0xffb818,0x9dbf45][j]);
    }
    box(g,x,.138,z+.115,.406,.014,.012,gold,polished);
    pool(g,x,.006,z+.175,.83,.45,0xff8038);
    halo(g,x,.257,z+.196,.48);
  }
  const red=editable?group('Red food stall',0,0,0,block):block;
  const green=editable?group('Green food stall',0,0,0,block):block;
  tent(red,-1.23,1.044,0xd34035);tent(green,1.063,.476,0x328778);
  tent(market,-.296,.867,0xf4ad25);tent(market,.283,.9,0xd24032);
  tree(market,-.57,.227,.995);tree(market,.33,.092,.765);
  for(let i=0;i<10;i++)person(market,rand()*1.43-.67,0,1.124+rand()*.28);
  // The original editions have a permanent outdoor canopy. The playable
  // concert instead takes its arched roof, side folds and audience with it.
  const canopy=editable ? null : group('Outdoor bandshell',-X);
  if(canopy) {
    for(const s of [-1,1]) {
      box(canopy,s*.759,.535,.176,.086,1.05,.725,0xae1c29);
      box(canopy,s*.674,1.065,.235,.29,.076,.908,0xe32829);
      for(const z of [.39,1.39])cyl(canopy,s*.774,.364,z,.016,.734,iron);
      garland(canopy,s<0?-.77:.16,s<0?-.16:.77,.266,1.44,.076,8,true);
      for(const x of [.28,.62])cyl(canopy,x*s,.138,1.434,.017,.271,brass);
    }
    box(canopy,0,1.105,.233,1.541,.071,.923,0xce2825);
    for(let i=0;i<13;i++)box(canopy,-.715+i*.119,1.146,.24,.119,.016,.922,i%2?0xe5472b:0xb71728);
    garland(canopy,-.765,.765,1.067,.713,.132,19,false);
    shadow(gig,0,.008,.546,2.36,2.44);
  }
  const castShadow=editable && group('Stage contact shadow');
  const awning=editable && group('Concert awning',0,0,0,gig);
  if(editable) {
    shadow(castShadow,0,0,.68,2.56,2.27);
    shadow(castShadow,0,.001,1.39,1.75,.36);
    // Each strip bends over the same parabola as the painted face.
    const crown=x=>1.035-.35*x*x;
    for(let i=-7;i<=7;i++) {
      const x=i*.102, angle=Math.atan(-.7*x), width=.102/Math.cos(angle)+.003;
      box(awning,x,crown(x)-.014,.416,width,.028,.994,ivory,satin,0,0,angle);
      box(awning,x,crown(x)+.004,.416,width,.01,.992,i%2?0xe53528:0xffe8ae,satin,0,0,angle);
    }
    for(const side of [-1,1]) {
      for(let j=0;j<8;j++) {
        const angle=(j%2?1:-1)*.32;
        box(gig,side*.735,.48,.008+.104*j,.026,.634,.114,j%2?0xb51e34:0xe83a27,satin,0,angle);
      }
      box(gig,side*.74,.44,.804,.053,.682,.061,ivory);
      box(gig,side*.74,.455,.839,.048,.612,.014,0x133347,lit);
      for(let i=0;i<7;i++)box(gig,side*.74,.191+i*.064,.848,.036,.021,.008,0xffbc45,lit);
      bar(gig,[side*.739,.48,.8],[side*.739,.733,.91],.013,brass);
    }
    const playbill=light(paint(768,256,(c,w,h)=>{
      c.translate(w/2,8);
      const curve=x=>.41*x*x/500;
      const band=(offset,thick,color)=>{
        c.beginPath();c.moveTo(-383,curve(383)+offset);
        c.quadraticCurveTo(0,-curve(383)+offset,383,curve(383)+offset);
        c.lineTo(383,curve(383)+offset+thick);
        c.quadraticCurveTo(0,-curve(383)+offset+thick,-383,curve(383)+offset+thick);
        c.fillStyle=color;c.fill();
      };
      band(-5,126,'#ffefbd');band(0,116,'#e48d31');band(5,106,'#083854');
      // At table distance in portrait the two rows merge into the type.
      for(let x=-360;x<=360;x+=aspect<.86?45:30) {
        if(aspect>=.86)disc(c,x,curve(x)+13,3.5,'#ffce59');
        disc(c,x,curve(x)+102,5,'#fff3b6');
      }
      [...'♪ NIGHT SHIFT ♪'].forEach((letter,i)=>{
        const x=(i-7)*48;
        c.save();c.translate(x,curve(x)+58);c.rotate(Math.atan(.82*x/500));
        lettering(c,letter,0,24,68,48,letter==='♪'?'#ffbb34':'#fff4cb','Arial');c.restore();
      });
    }),{alphaTest:.45,side:T.DoubleSide});
    panel(awning,0,.831,.92,1.536,.438,white,playbill);
    box(gig,0,-.041,.922,.769,.09,.091,0xb78964);
    box(gig,0,.024,.693,1.545,.042,1.494,0xf2d197);
    box(gig,0,.049,.693,1.55,.013,1.5,0x164053,lit);
    box(gig,0,.061,.693,1.507,.012,1.467,0x893337);
  }
  box(gig,0,.077,.355,1.477,.151,.951,0x6d1825);
  box(gig,0,.156,.355,1.503,.026,.961,0x943728,timber);
  if(editable) {
    box(gig,0,.145,.839,1.506,.031,.015,ivory,lit);
    box(gig,0,.101,.84,1.5,.057,.009,0x123748,lit);
  }
  for(let i=0;i<13;i++)orb(gig,-.675+i*.1125,.118,.844,.011,bulb,lit);
  box(gig,0,.092,.838,1.47,.013,.013,0xff932f,lit);
  const rays=light(paint(512,320,(c,w,h)=>{
    if(editable) {
      // A screen-printed record behind the drummer, not a second light.
      rect(c,'#671a31',0,0,w,h);
      for(let i=0;i<11;i++)path(c,i%2?'#d33928':'#932139',[[256,246],[-180+i*80,0],[-110+i*80,0]]);
      for(const [r,col] of [[102,'#f49a38'],[92,'#ffdc74'],[83,'#212438'],[73,'#37404a'],[70,'#212438'],[63,'#37404a'],[60,'#212438'],[36,'#eb572e'],[22,'#ffc754']])disc(c,256,153,r,col);
      return;
    }
    for(let i=0;i<32;i++) {
      const a=pi*i/32,b=a+pi/32+.002;
      path(c,i%2?'#bc212c':'#77172e',[[256,320],[256+530*Math.cos(a),320-530*Math.sin(a)],[256+530*Math.cos(b),320-530*Math.sin(b)]]);
    }
    disc(c,256,166,96,'#ff7122');disc(c,256,166,83,'#ffd366');
    for(let j=0;j<4;j++)rect(c,'#dd381c',154,169+j*20,204,3+j*3);
  }));
  panel(gig,0,editable?.47:.602,-.049,1.47,editable?.65:.947,white,rays);
  const beam=light(paint(128,256,(c,w,h)=>{
    for(let y=0;y<h;y++) {
      const f=y/h,r=3+f*61,glow=c.createLinearGradient(64-r,0,64+r,0);
      for(const a of [0,.2,.5,.8,1])glow.addColorStop(a,`rgba(255,185,84,${Math.sin(a*pi)*(.68-.59*f)})`);
      rect(c,glow,0,y,128,1);
    }
  }),{...soft,blending:T.AdditiveBlending});
  const speakers=editable?group('Stage speakers',0,0,0,gig):gig;
  for(const s of [-1,1]) {
    if(!editable)box(gig,s*.684,.585,.577,.05,.91,.063,iron);
    for(let i=0;i<2;i++) {
      const y=.274+i*.209;
      box(speakers,s*.609,y,.644,.185,.201,.185,iron);
      cyl(speakers,s*.609,y,.741,.07,.009,0x8c7780,metal,pi/2);
      cyl(speakers,s*.609,y,.748,.04,.01,iron,satin,pi/2);
      const x=s*(.541-i*.255);
      const yLamp=editable?.817-.41*x*x:.888;
      cyl(gig,x,editable?yLamp+.05:.937,.435,.046,.128,iron,satin,0,0,-s*.46);
      orb(gig,x,yLamp,.454,.047,bulb,lit);
      halo(gig,x,yLamp+.003,.487,editable?.36:.56);
      panel(gig,x-s*.173,yLamp-.357,.436,.36,.811,white,beam,0,0,-s*.47);
    }
    cyl(gig,s*.153,.338,editable?.35:.212,.007,.332,brass);
    cyl(gig,s*.153,.499,editable?.35:.212,.086,.012,brass,metal,0,0,s*.22);
    person(gig,s*.324,.168,.427,true,1.52,s<0?0x22b7b6:ivory);
    shadow(gig,s*.324,.171,.424,.228,.187);
    pool(gig,s*.324,.174,.428,.46,.37,s<0?0xec4e29:0xff9c47);
    orb(gig,s*.324,.286,.489,.054,editable&&s>0?0xda4321:0xf38c19,metal,.052,.021);
    orb(gig,s*.336,.29,.511,.018,iron);
    bar(gig,[s*.324,.286,.488],[s*.463,.377,.49],.012,ivory);
    for(let i=0;i<3;i++)cyl(gig,s*(.415+.018*i),.348+i*.011,.49,.005,.043,gold,polished,0,0,-s*.6);
  }
  if(!editable)box(gig,0,.991,.469,1.421,.045,.043,iron);
  // Set the drummer just behind the guitars, clear of the curved brow
  // even when looking down over the left end of the stage.
  const drum=editable?.415:.277;
  cyl(gig,0,.28,drum,.106,.104,0xdd3a1c,metal,pi/2);
  cyl(gig,0,.28,drum+.056,.091,.008,0x2b2236,satin,pi/2);
  cyl(gig,0,.28,drum+.062,.076,.008,ivory,satin,pi/2);
  cyl(gig,0,.28,drum+.067,.029,.009,0x82342a,satin,pi/2);
  person(gig,0,.226,drum-.115,true,1.54,editable?0x613353:white);
  person(gig,.024,.166,.678,true,1.58,0xffad18);
  shadow(gig,.024,.171,.678,.191,.183);
  cyl(gig,-.033,.293,.721,.006,.258,iron);orb(gig,-.033,.425,.721,.016,iron);
  const audience=editable?group('Concert audience',0,0,0,gig):gig;
  // Record complete figures at each tally detent, not fractions of a batch
  // (some people wear hats). Reuse the same geometry at every count.
  const crowdMeshes=[];
  for(let i=0;i<39;i++) {
    const row=Math.floor(i/13),col=i%13;
    if(editable) {
      const x=(col-6)*.107+(row%2?.023:-.023), z=.943+.171*row;
      box(audience,x,.073,z,col===5||col===12?.092:.11,.011,.082,ivory);
      person(audience,x+rand()*.016,.079,z+rand()*.023,true,.8+rand()*.34);
    } else person(audience,(col-6)*.106+rand()*.035,.001,.926+.177*row+rand()*.083,true,.89+rand()*.42);
    if(editable && [5,12,18,25,31,38].includes(i)) {
      for(const batch of batches.values()) if(batch.g===audience) (batch.counts ||= []).push(batch.items.length);
    }
  }
  const spot=lamp(gig,0,.689,.64,0xff6832,1.06,2.22);
  pool(gig,0,.014,1.09,2.29,1.42,0xff481e);
  if(!editable)halo(gig,0,.537,.616,1.17,0xc34327);

  // Pink uplights rake the brick jambs when the bay opens. The rig's
  // gels and rear projection change with the venue, including when paused.
  const uplights=group('Hall footlights',X);
  for(const side of [-1,1]) {
    for(const z of [.96,.37]) {
      panel(uplights,side*1.038,.41,z,.944,1.42,0xff3d86,haze,0,-side*pi/2);
      box(uplights,side*.99,.065,z,.069,.042,.116,0xff87cf,lit);
    }
    halo(uplights,side*.654,.221,1.03,.953,0xc52cd8);
  }
  const spread=Math.min(1,Math.max(0,(1.55-aspect)/1.09));
  const tall=spread*spread;
  const desk=editable ? {eye:[0,3.48+1.72*tall,9.93+5.2*tall],aim:[0,1.58+2.34*tall,0]} :
    {eye:[0,3.31+2.03*tall,8.45+6.7*tall],aim:[0,1.78+2.03*tall,0]};
  desk.fov=45+17*spread;
  let keepsakeGroup, ticketFace, modelPins, landing, controlAt, advanceTools;
  if(editable) {
    // The anchors belong to the sockets, not to the loose touring rig.
    // That keeps the drop zones stationary even while the rig is in hand.
    modelPins={
      street:[V(-X-.93,1.75,.76),V(-X+.93,.02,1.53)],
      warehouse:[V(X-.93,1.86,1.59),V(X+.93,.02,1.51)],
      red:[V(-1.53,.53,1.12),V(-.96,.02,1.26)],
      green:[V(.78,.51,.54),V(1.34,.02,.7)],
      stacks:[-X,X].map(x=>[-.609,.609].map(s=>[V(x+s-.116,.602,.75),V(x+s+.116,.157,.75)]))
    };
    // Pop-up letterboards riveted to the two stage frames. The second line
    // belongs to the band: moving it changes the filing, not just the lights.
    const press=[];
    function print(w,h,draw) {
      const map=paint(w,h,()=>{});
      press.push(plan=>{draw(map.image.getContext('2d'),plan);map.needsUpdate=true;});
      return light(map);
    }
    const pull=group('Folded pull tab',0,.126,1.485,gig);
    pull.rotation.x=-.34;
    box(pull,0,0,0,.78,.19,.04,ivory);
    panel(pull,0,0,.022,.77,.18,white,print(384,90,(c,p)=>{
      rect(c,p.preview?'#ffe8a1':'#ffab33',0,0,384,90);
      c.strokeStyle='#73301c';c.lineWidth=4;c.strokeRect(4,4,376,82);
      for(const x of [23,35,346,358])rect(c,'#a3451b',x,22,5,46);
      lettering(c,p.preview?'Preview':p.indoor?'← Drag':'Drag →',192,66,66,270,'#412132','Arial');
    }));
    const footprint=light(paint(512,512,(c,w,h)=>{
      rect(c,'#eccea1',0,0,w,h);
      c.strokeStyle='#714138';c.lineWidth=5;c.setLineDash([19,13]);c.strokeRect(16,16,480,444);
      for(const x of [16,496])for(const y of [16,460]) {
        path(c,'#473038',[[x-16,y],[x+16,y]],5);path(c,'#473038',[[x,y-16],[x,y+16]],5);
      }
      rect(c,'#bd754b',115,303,282,60);rect(c,'#442336',121,317,270,40);
      rect(c,'#241522',121,317,270,15);rect(c,'#fff8cf',115,362,282,7);
      for(const x of [150,362])path(c,'#714138',[[x,460],[x,505]],4);
    }));
    landing=[];
    for(const indoor of [false,true]) {
      const site=indoor?X:-X;
      const socket=group('Stage socket',site,indoor?.035:0,0,block);
      box(socket,0,.006,.707,1.574,.011,1.484,0x694134);
      box(socket,0,.016,.707,1.573,.011,1.481,ivory);
      panel(socket,0,.023,.707,1.566,1.478,white,footprint,-pi/2);
      const sign=group('Venue and filing slip',site,indoor?1.63:1.475,indoor?1.58:.76,block);
      const w=indoor?1.62:1.514,h=.218;
      const bulbs=group('Landing lights',0,0,0,sign);
      const pad=group('Footlights',0,0,0,bulbs);
      landing.push({bulbs,pad,socket});
      cyl(sign,0,.116,.014,.018,w+.043,gold,polished,0,0,pi/2);
      for(const s of [-1,1]) {
        const foot=indoor?.37:1.475, x=s*.816;
        cyl(sign,x,-foot/2,-.025,.016,foot,iron);
        bar(sign,[x,-foot,-.025],[x,-foot,-.28],.018,brass);
        box(sign,s*w*.43,-.155,.01,.029,.158,.04,gold,polished);
        orb(sign,s*w*.46,0,.03,.021,bulb,lit);
        halo(bulbs,s*w*.46,0,.065,.46,0xffd476);
        box(pad,x,-.786,.034,.024,.923,.024,0xffe892,lit);
        halo(pad,x,-.779,.067,.75,0xff8535);
      }
      box(sign,0,0,-.021,1.67,.08,.054,iron);
      box(sign,0,0,0,w,h,.024,gold,polished);
      panel(sign,0,0,.014,w-.015,h-.017,white,print(640,88,(c,p)=>{
        rect(c,p.indoor===indoor?'#93262b':'#134049',0,0,640,88);
        lettering(c,indoor?'Warehouse':'Street',320,69,79,536,'#fff2cb');
      }));
      box(sign,0,-.248,0,w-.086,.205,.021,0x984426);
      panel(sign,0,-.248,.013,w-.108,.192,white,print(640,90,(c,p)=>{
        const current=p.indoor===indoor;
        rect(c,current?'#ffedc3':'#ffcd74',0,0,640,90);
        lettering(c,current?p.rule:p.preview?'Other site':'Move here',320,70,70,601,current&&p.late?'#94221e':'#32202a','Arial');
      }));
    }
    // A festival banner on the first string of lights. At the crosswalk
    // the clipboard is behind the visitor; this opens the same close-up.
    const banner=group('Concert banner',0,.715,.93,block);
    for(const s of [-1,1])bar(banner,[s*.235,.159,0],[s*.235,.073,0],.005,brass);
    box(banner,0,0,0,.526,.166,.008,ivory);
    panel(banner,0,0,.005,.522,.162,white,light(paint(512,160,(c,w,h)=>{
      rect(c,'#8d2025',0,0,w,h);c.strokeStyle='#ffdf9e';c.lineWidth=4;c.strokeRect(8,8,w-16,h-16);
      lettering(c,'P O P E N G I N E',256,54,38,430,'#ffce78');
      lettering(c,'Plan the show →',256,122,66,462,'#fff1cf');
    })));
    modelPins.banner=face(banner,0,0,.005,.526,.166);
    // Brass toggles stay in the rack when the speaker cabinets come out.
    // The stalls use the same inlaid + on their empty fold-up pitches.
    const sockets=group('Vacant pitches',0,0,0,block);
    const vacant=[];
    function switchCap(g,x,y,z,r,ink,plus) {
      cyl(g,x,y,z,r,.035,gold,polished,pi/2);
      cyl(g,x,y,z+.02,r*.89,.015,ink,lit,pi/2);
      box(g,x,y,z+.031,r*1.19,r*.25,.008,bulb,lit);
      if(plus)box(g,x,y,z+.031,r*.25,r*1.19,.008,bulb,lit);
    }
    for(const [stall,x,z,ink] of [[red,-1.23,1.044,0x971e28],[green,1.063,.476,0x07524b]]) {
      switchCap(stall,x,.363,z+.218,.095,ink,false);
      const empty=group('Stall socket',x,0,z,sockets);
      vacant.push(empty);
      shadow(empty,0,.008,.024,.83,.77);
      box(empty,0,.023,0,.54,.031,.373,ink);
      box(empty,0,.027,.193,.358,.022,.205,ivory);
      box(empty,0,.042,.193,.335,.009,.191,ink);
      for(let j=-2;j<=2;j++)for(const s of [-1,1])box(empty,j*.102,.04,s*.156,.065,.007,.02,ivory,lit);
      bar(empty,[0,.03,0],[0,.182,0],.025,brass);
      switchCap(empty,0,.197,.018,.158,ink,true);
    }
    const unplugged=group('Speaker jacks',0,0,0,gig);
    for(const s of [-1,1]) {
      const x=.609*s;
      box(unplugged,x,.291,.629,.157,.245,.07,iron);
      bar(unplugged,[x,.199,.65],[x-s*.115,.191,.791],.014,0x112331);
      cyl(unplugged,x-s*.116,.193,.79,.023,.083,0xff8733,satin,0,0,pi/2);
      switchCap(unplugged,x,.351,.683,.117,0x12524f,true);
      // A lit pilot and a silver ring, rather than a label over the singer.
      for(const y of [.274,.483]) {
        cyl(speakers,x,y,.754,.062,.007,gold,polished,pi/2);
        cyl(speakers,x,y,.759,.051,.007,iron,satin,pi/2);
        cyl(speakers,x,y,.764,.024,.007,0xa18c86,metal,pi/2);
      }
      box(speakers,x,.595,.692,.194,.055,.105,iron);
      box(speakers,x,.595,.748,.123,.025,.012,0x6ff7bd,lit);
    }
    press.push(p=>{vacant[0].visible=!p.red;vacant[1].visible=!p.green;unplugged.visible=!p.sound;});
    // A shallow, brass-edged tool drawer pulled out below the model. Build
    // for the opening composition once, never move it with the camera.
    const narrow=aspect<.85;
    // In portrait the book and chart need clearance below the tally riser.
    const y=-.4-.83*tall-(narrow?.44:0), z=3.38+1.19*tall;
    const pitch=Math.atan2(desk.eye[1]-desk.aim[1],desk.eye[2]);
    const depth=(desk.eye[2]-z)*Math.cos(pitch)+(desk.eye[1]-y)*Math.sin(pitch);
    const halfView=aspect*depth*Math.tan(desk.fov*pi/360);
    const unit=narrow?Math.min(.32*halfView,.53+.56*spread)*.89:.62;
    // Leave room beyond the instruments for the book's full touch target,
    // even when the projected cover is much narrower on a short screen.
    const x=narrow?Math.min(3.55,halfView-1.62*unit):Math.min(3.55,halfView*.75), front=z+.78*unit;
    const tray=group('Sliding instrument drawer');
    box(tray,0,y-.165,(front+1.95)/2,10.7,.16,front-1.95,0xc88759,timber);
    box(tray,0,y-.175,front,10.86,.25,.09,0xeabd91,timber);
    box(tray,0,y-.096,front+.049,10.84,.024,.012,gold,polished);
    for(const side of [-1,1]) {
      box(tray,side*5.32,(y-.28)/2,2.03,.15,.52-y,.23,iron);
      box(tray,side*5.32,y-.07,(front+2)/2,.13,.29,front-2,0xb46c3c,timber);
    }
    // An inset cutting mat with witness marks. The shared contact shadows
    // and the feet of the tripod sit exactly on its top face.
    const mat=group('Cutting mat',x,y,z,tray);
    mat.scale.setScalar(unit);mat.rotation.y=-.11;
    const base=.085/unit;
    shadow(mat,0,.002-base,.012,3.9,1.53);
    box(mat,0,-(base+.028)/2,0,2.86,base-.028,1.02,0xe6ac62,polished);
    box(mat,0,-.014,0,2.81,.028,.99,0x18565a);
    for(let i=-13;i<=13;i++)box(mat,i*.1,.001,0,.003,.001,.93,0x5b8d84);
    for(let j=-4;j<=4;j++)box(mat,0,.001,j*.1,2.76,.001,.003,0x5b8d84);
    box(mat,-.42,.002,.438,.008,.002,.128,0xf0c48e,satin,0,-.55);
    for(let i=-13;i<=13;i++)box(mat,i*.1,.002,.425,.008,.005,i%5?.056:.116,0xe3d7af);
    keepsakeGroup=window.NVPerch?.model?.(T,'popengine');
    if(keepsakeGroup)mat.add(keepsakeGroup);

    // Tilt a clipboard on a folding leg. Keep the stock, brass clip and
    // printing on the board even when it slips partway out of frame.
    const clip=group('Show ticket',-x,y-.082,z+.29*unit,tray);
    clip.scale.setScalar(unit);clip.rotation.set(-.47,.16,0,'YXZ');
    box(clip,0,.648,-.05,2.68,1.305,.094,0x774529,timber);
    box(clip,0,.658,.005,2.61,1.278,.023,0x284a53);
    for(const dx of [-.89,.89])bar(clip,[dx,1.08,-.09],[dx,.39,-.76],.043,gold,polished);
    shadow(tray,-x,y-.081,z,3.66*unit,1.53*unit);
    const slip=paint(600,288,(c,w,h)=>{
      rect(c,ramp(c.createLinearGradient(0,0,w,h),[[0,'#f4d29d'],[.4,'#fff6dc'],[1,'#f6d795']]),0,0,w,h);
      c.strokeStyle='#994529'; c.lineWidth=3; c.strokeRect(12,12,w-24,h-24);
      c.textAlign='center'; c.fillStyle='#853628'; c.font='bold 36px Georgia';
      c.fillText('P O P E N G I N E',300,67);
      for(const dy of [88,190])rect(c,'#994529',34,dy,w-68,3);
      c.fillStyle='#382025'; c.font='bold 61px Georgia'; c.fillText('Plan the show →',300,161,528);
    });
    panel(clip,0,.656,.024,2.50,1.188,white,light(slip));
    box(clip,-.92,1.196,.049,.41,.145,.044,0xefbb72,metal);
    cyl(clip,-.92,1.254,.038,.043,.42,gold,polished,0,0,pi/2);
    press.push(plan=>{
      const c=slip.image.getContext('2d');
      rect(c,'#ffedc2',46,202,508,60);
      lettering(c,plan.summary,300,248,48,498,plan.late?'#942c1c':'#165454');
      slip.needsUpdate=true;
    });
    ticketFace=face(clip,0,.656,.025,2.62,1.27);

    // On a narrow desk the instruments sit on a second riser behind the
    // clipboard, rather than obscuring the ticket or the telescope.
    const iz=narrow?2.99:z+.105, iy=narrow?-.245:y+.265;
    const scale=(desk.eye[2]-iz)*Math.cos(pitch)+(desk.eye[1]-iy)*Math.sin(pitch);
    const reach=aspect*scale*Math.tan(desk.fov*pi/360);
    const span=narrow?Math.min(reach*.67,2.85):Math.min(1.54,x*.44);
    const size=span*(narrow?.81:.89), high=size*(narrow?.465:.544);
    const tilt=-.31, baseY=narrow?iy-high*.5*Math.cos(tilt):y-.085;
    if(narrow) {
      box(tray,0,baseY-.052,iz-.15,span*3,.104,.87,0xb27143,timber);
      for(const side of [-1,1])box(tray,side*span*1.24,(baseY+y-.18)/2,iz-.22,.127,baseY-y-.01,.65,iron);
    }
    function stand(label,tx,w) {
      const g=group(label,tx,iy,iz,tray);
      g.rotation.set(tilt,-tx*.036,0,'YXZ');
      shadow(tray,tx,baseY+.004,iz-.11,w*1.78,1.15);
      box(g,0,0,-.113,w,high,.214,iron);
      box(g,0,0,-.013,w+.01,high+.01,.037,gold,polished);
      for(const side of [-1,1]) {
        bar(g,[side*w*.34,high*.22,-.22],[side*w*.34,-high*.75,-high*.76],.034,brass);
        box(tray,tx+side*w*.34,baseY+.023,iz-.173,.145,.046,.628,0x432326);
      }
      return g;
    }
    // Graduated date pad, with torn edges, wire binding and carved chevrons.
    const cal=stand('Week calendar',-span,size);
    const paper=print(600,302,(c,p)=>{
      rect(c,ramp(c.createLinearGradient(0,0,600,260),[[0,'#ebbc86'],[.33,'#fff9e2'],[1,'#ffe7bb']]),0,0,600,302);
      // Today's date sits just below the wire. The chevrons flank the event.
      rect(c,'#98251f',0,0,600,117);
      const compact=date=>date.replace(/, \d\d(\d\d)$/,' ’$1');
      lettering(c,`Today ${compact(p.today)}`,300,101,72,558,'#fff9e3','Arial');
      lettering(c,p.days?`Event in ${p.days} days`:'Event date',300,182,67,457,'#76311e','Arial');
      lettering(c,p.date?compact(p.date):'Pick a week',300,273,97,462,'#36202a');
      for(const s of [-1,1]) {
        const x=300+s*258;
        path(c,(s<0?p.days<=7:p.days>=70)?'#c8a77f':'#8d2119',[[x-13*s,160],[x+17*s,207],[x-13*s,254]],20);
      }
    });
    for(let i=0;i<4;i++)box(cal,0,0,.017+i*.014,size-.024,high-.014,.014,i%2?ivory:0xbe8354);
    panel(cal,0,0,.069,size-.026,high-.018,white,paper);
    const leaf=group('Turning week',0,high*.405,.08,cal);
    const oldWeek=light(paint(600,302,()=>{}));
    panel(leaf,0,-high*.445,0,size-.028,high*.887,white,oldWeek);
    panel(leaf,0,-high*.445,-.003,size-.028,high*.887,ivory,satin,0,pi);
    leaf.visible=false;
    // The last turned sheet doubles back over the binding.
    box(cal,0,high*.523,-.121,size-.027,.015,.21,ivory,satin,.43);
    box(cal,0,high*.493,-.244,size-.027,.013,.087,0xd5a66d,satin,-.83);
    const loop=new T.TorusGeometry(.069,.011,5,14);
    for(let j=-2;j<=2;j++) {
      const u=j*size*.178;
      cyl(cal,u,high*.416,.072,.024,.008,iron,satin,pi/2);
      put(cal,loop,polished,gold,u,high*.5,.011,1,1,1,0,pi/2);
    }
    modelPins.calendar=face(cal,0,0,.07,size,high);

    // Counter with recessed number drums and separate brass push keys.
    const tally=stand('Audience counter',span,size);
    function paintCounter(c,p,from=p,fraction=1) {
      rect(c,ramp(c.createLinearGradient(0,0,600,270),[[0,'#493342'],[.44,'#252434'],[1,'#17222a']]),0,0,600,302);
      rect(c,'#d0985e',129,29,342,162);
      const digits=String(p.crowd).padStart(3,'0');
      const previous=String(from.crowd).padStart(3,'0');
      const step=152*Math.sign(p.crowd-from.crowd);
      for(let i=0;i<3;i++) {
        const x=190+i*110;
        rect(c,ramp(c.createLinearGradient(0,32,0,191),[[0,'#070811'],[.55,'#322f3c'],[1,'#090914']]),x-53,34,106,152);
        c.save();c.beginPath();c.rect(x-53,34,106,152);c.clip();
        const moving=fraction<1 && previous[i]!==digits[i];
        if(moving)lettering(c,previous[i],x,157-step*fraction,138,101,'#fff6d6','Consolas,monospace');
        lettering(c,digits[i],x,157+(moving?step*(1-fraction):0),138,101,'#fff6d6','Consolas,monospace');
        rect(c,ramp(c.createLinearGradient(0,34,0,186),[[0,'#070811'],[.29,'#10072300'],[.85,'#11102200'],[1,'#000012']]),x-53,34,106,152);
        rect(c,'#0306156b',x-53,110,106,3);
        c.restore();
      }
      lettering(c,'people',300,263,75,342,'#ffda94');
      for(const x of [24,576])for(const y of [22,280])disc(c,x,y,8,'#cd9563');
    }
    let turned, rolled;
    const drums=print(600,302,(c,p)=>{if(!rolled)paintCounter(c,p);});
    panel(tally,0,0,.012,size-.034,high-.04,white,drums);
    // Animate only the change. Hit surfaces and the approved plan do not
    // rotate with the sheet or wait for the drums to come to rest.
    advanceTools=(plan,t,motion)=>{
      if(motion && posted && posted.days!==plan.days) {
        oldWeek.map.image.getContext('2d').drawImage(paper.map.image,0,43,600,259,0,0,600,302);
        oldWeek.map.needsUpdate=true;
        turned=t;
      }
      if(motion && posted && posted.crowd!==plan.crowd)rolled={start:t,from:posted};
      if(turned!==undefined) {
        const u=motion?T.MathUtils.smoothstep(t-turned,0,.33):1;
        leaf.visible=u<1;
        leaf.rotation.x=-u*pi;
        if(!leaf.visible)turned=undefined;
      }
      if(rolled) {
        const u=motion?T.MathUtils.smoothstep(t-rolled.start,0,.21):1;
        paintCounter(drums.map.image.getContext('2d'),plan,rolled.from,u);
        drums.map.needsUpdate=true;
        if(u===1)rolled=null;
      }
    };
    const rims=new T.TorusGeometry(.5,.052,5,24);
    for(const s of [-1,1]) {
      const u=s*size*.385,r=size*.094;
      cyl(tally,u,0,.042,r*1.11,.045,0x492420,metal,pi/2);
      cyl(tally,u,0,.072,r,.037,gold,polished,pi/2);
      cyl(tally,u,0,.092,r*.87,.014,0xffca71,lit,pi/2);
      put(tally,rims,polished,gold,u,0,.1,1.88*r,1.88*r,1.88*r);
      box(tally,u,0,.104,r*1.26,r*.26,.012,iron);
      if(s>0)box(tally,u,0,.104,r*.26,r*1.26,.012,iron);
    }
    modelPins.tally=face(tally,0,0,.105,size,high);
    // End-on, the raised keys, book and tripod can all project onto the
    // same button. Include occluders outside the drawer, not painted shadows.
    controlAt=cast=>{
      const hit=cast.intersectObjects(scene.children,true).find(NVPerch.solid);
      if(!hit)return;
      if(hit.object.parent===tally)return tally.worldToLocal(hit.point).x<0?'less':'more';
      if(hit.object.parent===keepsakeGroup)return NVPerch.part(keepsakeGroup,hit.point);
    };

    // Two actual slips in a stacked walnut file. Removing the folded note
    // exposes the wood instead of stretching the board link into its place.
    const width=span*(narrow?1.02:.97), rack=stand('Filing rack',0,width);
    box(rack,0,0,.021,width,high,.024,0x814828,timber);
    box(rack,0,-high*.476,.039,width,.024,.074,brass,polished);
    box(rack,0,-high*.256,.035,width*.91,high*.36,.006,0x5c342e);
    box(rack,width*.328,-high*.252,.04,.012,high*.34,.006,0xba7552);
    const file=group('Board slip',0,0,0,rack);
    const fold=group('Folded alternative',0,0,0,rack);
    for(const lower of [false,true]) {
      const g=lower?fold:file, dy=high*(lower?-.254:.254);
      const w=width*(lower?.949:.984), h=high*.456;
      box(g,0,dy,.057,w,h,.046,lower?0xce8333:0xd5a06d);
      panel(g,0,dy,.082,w,h,white,light(paint(560,138,(c,w,h)=>{
        rect(c,ramp(c.createLinearGradient(0,0,130,h),lower?[[0,'#e49b49'],[1,'#ffdb80']]:[[0,'#ffe2a6'],[1,'#fff1d3']]),0,0,w,h);
        if(lower) {
          path(c,'#dea150',[[484,138],[495,69],[560,68],[560,138]]);
          path(c,'#fff3b8',[[495,138],[495,69],[560,69]]);
        } else {
          c.strokeStyle='#b77948';c.lineWidth=3;c.strokeRect(8,8,544,122);
        }
        lettering(c,lower?'Alternatives':'Board ↗',lower?267:280,97,lower?80:89,lower?441:436,'#4a2320');
      })));
    }
    for(const s of [-1,1])cyl(file,s*width*.442,high*.252,.095,.037,.026,gold,polished,pi/2);
    modelPins.file=face(rack,0,high*.25,.084,width,high*.5);
    modelPins.tab=face(rack,0,-high*.25,.084,width,high*.5);
    const postWall=postPlan;
    postPlan=plan=>{
      postWall(plan);
      fold.visible=plan.folded;
      file.visible=!plan.inHand;
      for(const set of press)set(plan);
    };
    // The scene can arrive before the saved plan. Don't stamp a provisional
    // event date or filing result onto the first sheet.
    const today=new Date().toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
    postPlan({today,crowd:100,red:true,green:true,sound:true,indoor:false,folded:true,
      summary:'Bushwick · Public concert',rule:'Street event',cards:[]});
  }
  for(const {g,shape,mat,items,counts} of batches.values()) {
    const mesh=new T.InstancedMesh(shape,mat,items.length);
    items.forEach(([matrix,tint],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(tint));});
    if(counts) {mesh.computeBoundingSphere(); crowdMeshes.push({mesh,counts});}
    g.add(mesh);
  }
  batches.clear();
  const portrait=aspect<.86;
  const dock={name:'Loading dock',eye:[1.14,1.24,3.71],aim:[2.51,.58,.813],fov:46+14*spread};
  if(editable) {
    // Frame the near jamb, not the centre of the floor behind it. Leave
    // the end of the counter visible when looking right across the drawer.
    dock.eye=[1.84,1.21,4.05];
    dock.aim=[2.51,.88,1.22];
    if(portrait) {
      const retreat=Math.max(0,.57/aspect-1);
      dock.eye=[1.8-.57*retreat,1.43+.36*retreat,3.71+2.18*retreat];
      dock.aim=[2.37,1.07,1.53];
      dock.fov=2*Math.atan(.62/Math.max(.57,aspect))*180/pi;
    }
  }
  const stops=[
    {name:'Drawing table',...desk},
    {name:'Street stage',eye:[-4.56,2.38,4.33],aim:[-1.79-spread*.54,.51,.56],fov:48+11*spread},
    {name:'Crosswalk',eye:[.008,.336,2.576],aim:[0,.539,-.28],fov:64+10*spread},
    dock,
    // Look across the meadow on a wide screen. Bring Central Park Tower
    // back into the frame as the window narrows to portrait.
    {name:'Park panorama',eye:[.24,3.56,-2.63],
      aim:editable?[-2.6+3.15*spread,1.19,-21]:[0,.11,-21],fov:editable?44+18*spread:50+10*spread}
  ];
  // Hit volumes follow the actual baseboard, the two rows and the lowered stage.
  const targets=[[-4.46,-.17,-2.24,4.46,.22,2.24],[-4.2,0,-2.18,-.87,1.63,.03],
    [.87,0,-2.18,4.2,1.63,.03],[-4.14,0,-.3,-1.01,editable?1.74:1.21,1.53],[1.17,0,-.95,3.87,editable?1.85:1.57,1.53],
    [-.94,0,-1.96,.94,.99,1.33]].map(([x,y,z,a,b,c])=>new T.Box3(V(x,y,z),V(a,b,c)));
  let inHand=false, travel;
  function seatStage(t,s,indoor) {
    const x=indoor?X:-X, y=indoor?.035:0;
    if(!s.motion || s.popCarry)travel=null;
    else if(inHand || (posted && posted.indoor!==indoor)) {
      travel={from:gig.position.clone(),start:t,duration:inHand?.28:.58,held:inHand};
    }
    inHand=!!s.popCarry;
    if(inHand)gig.position.copy(s.popCarry);
    else if(travel && t-travel.start<travel.duration) {
      // Clear the jambs before sliding sideways. On release the visitor
      // has already lifted the piece, so only the last leg is needed.
      const {from,start,duration,held}=travel, u=(t-start)/duration;
      const lift=held?1:T.MathUtils.smoothstep(u,0,.24);
      const slide=T.MathUtils.smoothstep(u,held?0:.21,held?.53:.72);
      const seat=T.MathUtils.smoothstep(u,held?.36:.72,1);
      gig.position.set(T.MathUtils.lerp(from.x,x,slide),
        T.MathUtils.lerp(held?from.y:T.MathUtils.lerp(from.y,.53,lift),y,seat),
        (held?from.z:T.MathUtils.lerp(from.z,1.69,lift))*(1-seat));
    } else {
      travel=null;
      gig.position.set(x,y,0);
    }
    door.visible=!indoor && !inHand && !travel;
    const pos=gig.position;
    // Unroll the striped awning to the inside edge of the loading bay.
    // Leaving it at street depth hides the title behind the lintel.
    const extension=T.MathUtils.smoothstep(pos.x,0,X)*(1-T.MathUtils.smoothstep(pos.z,0,1.69));
    awning.scale.z=1+.49*extension;
    awning.position.y=-.022*extension;
    castShadow.position.set(pos.x,pos.x>1.4?.04:.009,Math.min(.68,pos.z));
    landing.forEach(({bulbs,pad,socket},i)=>{
      bulbs.visible=inHand && !!i!==indoor;
      pad.visible=!!s.popReady;
      socket.visible=inHand || !!travel || !!i!==indoor;
    });
  }
  return {
    stops,limits:[45,18],keepsakes:keepsakeGroup,ticketFace,modelPins,controlAt,
    permitBoard:editable ? [V(10.46,3.95,-1.07),V(10.46,3.95,5.07),V(10.46,.65,5.07),V(10.46,.65,-1.07)] : null,
    pick(cast) {
      const {ray}=cast;
      // A resize can replace this entire model before the tools arrive.
      // Give the action, not the ray or the model, to the current visit.
      const visit=window.NVVisits?.active;
      if(editable && !posted && visit?.defer) {
        const hit=V(0,0,0);
        for(const [quad,first,last] of [[modelPins.calendar,'earlier','later'],
          [modelPins.file,'file'],[modelPins.tab,'tab'],[ticketFace,'ticket'],[modelPins.banner,'ticket']]) {
          const [a,b,c,d]=quad;
          if(ray.intersectTriangle(a,b,c,false,hit)||ray.intersectTriangle(a,c,d,false,hit)) {
            const axis=b.clone().sub(a);
            visit.defer(!last || hit.sub(a).dot(axis)<axis.lengthSq()*.5 ? first:last);
            return false;
          }
        }
        for(const [name,[a,b]] of [['red',modelPins.red],['green',modelPins.green],
          ...modelPins.stacks[0].map(pair=>['sound',pair]),['destination',modelPins.warehouse]]) {
          if(ray.intersectsBox(new T.Box3().setFromPoints([a,b]))) {
            visit.defer(name);
            return false;
          }
        }
      }
      return targets.some(b=>ray.intersectsBox(b));
    },
    inspect(s) {
      const x=s.step?X:-X;
      if(portrait) return {eye:[x+(s.step?.77:-.77),1.62,5.61],aim:[x,1.485,.68],fov:51};
      return {eye:[x*.86,1.69,5.46],aim:[x+Math.min(1.22,aspect*.59),.69,.63],fov:43+spread*10};
    },
    update(t,s) {
      if(cityTime)cityTime.value=t;
      const indoor=!!s.step;
      uplights.visible=indoor;
      const plan=editable && s.popengine;
      if(editable)seatStage(t,s,indoor);
      else {
        door.visible=canopy.visible=!indoor;
        gig.position.set(indoor?X:-X,indoor?.035:0,0);
      }
      market.visible=!plan && indoor;
      if(plan)advanceTools(plan,t,s.motion);
      if(plan && posted!==plan) {
        red.visible=plan.red;green.visible=plan.green;speakers.visible=plan.sound;
        for(const {mesh,counts} of crowdMeshes) mesh.count=counts[plan.crowd/25-1] || 0;
        postPlan(plan);posted=plan;
      }
      rays.color.setHex(indoor&&!editable?0xeaa0ff:0xffffff);
      beam.color.setHex(indoor?0xf779ff:0xffffff);
      spot.color.setHex(indoor?0xff3779:0xff872f);
      spot.intensity=editable?.125+.018*Math.sin(3*t):(indoor?1.12:.6)+.104*Math.sin(3*t);
      const u=(.37+t*.041)%1;
      cab.position.set(8.24*u-4.12,0,2.011);
      cab.scale.setScalar(Math.min(1,u*21,(1-u)*21));
    }
  };
};
