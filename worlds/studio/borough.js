// The touring band and Bushwick model keep the original pivots and picks;
// Studio furnishes its own office around the shared daylight skyline.
(window.NightStudio ||= {}).borough = function borough(T, scene, ctx, base) {
  const place=base({daylight:true});
  const portraitMix=Math.min(1,Math.max(0,(1.55-ctx.aspect)/1.09));
  const rise=1.12*portraitMix;
  Object.assign(place.stops[0],{eye:[0,3.97+rise,12.55+2.7*portraitMix],aim:[0,1.99+rise,0],fov:43.5+14*portraitMix});
  Object.assign(place.stops[4],{eye:[.24,3.5,-5.46],aim:[0,1.83,-21],fov:41+14*portraitMix});
  const part=name=>scene.getObjectByName(name);
  const block=part('Bushwick scale model'), hall=part('Freight hall'), door=part('Sectional door');
  const shell=part('Outdoor bandshell'), show=part('Festival touring company'), market=part('Community market');
  const taxi=part('Yellow cab'), traffic=scene.children.filter(o=>o.name==='Avenue traffic');
  const model=[block,hall,door,shell,show,market,taxi,...traffic];
  const pi=Math.PI, V=(x,y,z)=>new T.Vector3(x,y,z);
  let seed=231;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const pick=a=>a[Math.floor(random()*a.length)];
  function paint(w,h,draw,srgb=true) {
    const texture=new T.CanvasTexture(NightQuality.paint(w,h,draw));
    if(srgb) texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=4;
    return texture;
  }

  // Stipple and the longer strands in the pulp are different scales. Map in
  // model space so a tenement and the edge of a tiny cornice have the same tooth.
  const pulp=paint(512,512,(c,w,h)=>{
    const im=c.createImageData(w,h), p=im.data;
    for(let i=0;i<p.length;i+=4){
      p[i]=p[i+1]=p[i+2]=128+115*(random()+random()-1);p[i+3]=255;
    }
    c.putImageData(im,0,0);
    for(let j=0;j<5200;j++) {
      const x=random()*w,y=random()*h;
      c.strokeStyle=j%2?'#fff6':'#0005';c.lineWidth=random()+.32;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+4,y+random()*6-3,x+12*random(),y+10*random()-5);c.stroke();
    }
  },false);
  pulp.wrapS=pulp.wrapT=T.RepeatWrapping;
  const stock=new Map();
  function paper(material) {
    if(stock.has(material))return stock.get(material);
    const m=material.clone();
    m.onBeforeCompile=program=>{
      program.uniforms.paperGrain={value:pulp};
      program.vertexShader='varying vec3 sheet;\n'+program.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        #ifdef USE_INSTANCING
          sheet=(instanceMatrix*vec4(transformed,1.)).xyz;
        #else
          sheet=transformed;
        #endif`);
      program.fragmentShader='uniform sampler2D paperGrain; varying vec3 sheet;\n'+program.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 page=sheet.xy+sheet.z*vec2(-.74,.86);
        float nap=texture2D(paperGrain,page*1.31).r-.5;
        float press=texture2D(paperGrain,page*.18).r-.5;
        outgoingLight*=1.+nap*.94+press*.42;
        outgoingLight+=diffuseColor.rgb*vec3(.017,.034,.075);
        #include <opaque_fragment>`);
    };
    stock.set(material,m);
    return m;
  }

  // Save the pivots, moving practical, housing, street and roof lights. The
  // touring set is a separate insert so the very same band plays at both stops.
  for(const child of show.children) if(child.isMesh)child.visible=false;
  for(const child of shell.children) child.visible=false;
  const balanced=0xffecbe, gold=0xf5b454, copper=0xb45432, black=0x241c2e, blue=0x104454;
  const matte=new T.MeshLambertMaterial(), lit=new T.MeshBasicMaterial();
  const foil=new T.MeshPhongMaterial({shininess:38,specular:0xd29162});
  const cube=new T.BoxGeometry(),plateFace=new T.PlaneGeometry(),pin=new T.CylinderGeometry(1,1,1,14);
  const button=new T.SphereGeometry(1,8,6), pose=new T.Object3D(), batches=new Map();
  function group(parent,name,x=0,y=0,z=0) {
    const g=new T.Group();g.position.set(x,y,z);g.name=name;parent.add(g);return g;
  }
  function put(g,shape,m,col,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0){
    const key=g.id+'/'+shape.id+'/'+m.id;
    if(!batches.has(key))batches.set(key,{g,shape,m,items:[]});
    pose.position.set(x,y,z);pose.scale.set(w,h,d);
    if(rx.isQuaternion)pose.quaternion.copy(rx);else pose.rotation.set(rx,ry,rz,'YXZ');
    pose.updateMatrix();batches.get(key).items.push({matrix:pose.matrix.clone(),tint:new T.Color(col)});
  }
  function box(g,x,y,z,w,h,d,col,m=matte,...angle){put(g,cube,m,col,x,y,z,w,h,d,...angle);}
  function disc(g,x,y,z,r,d,col,m=matte){put(g,pin,m,col,x,y,z,r,d,r,pi/2);}
  function bulb(g,x,y,z,r=.012,col=0xffefaa){put(g,button,lit,col,x,y,z,r,r,r);}
  function wire(g,a,b,r,col,m=matte){
    const start=V(...a),v=V(...b).sub(start),mid=start.addScaledVector(v,.5);
    const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),v.clone().normalize());
    put(g,pin,m,col,mid.x,mid.y,mid.z,r,v.length(),r,q);
  }
  function card(g,m,x,y,z,w,h,col=0xffffff,...angle){put(g,plateFace,m,col,x,y,z,w,h,1,...angle);}
  function print(w,h,draw,options={}){
    return new T.MeshBasicMaterial({map:paint(w,h,draw),...options});
  }
  function circle(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,pi*2);c.fill();}
  function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h);}
  function line(c,path,width,col){
    c.beginPath();for(const [x,y] of path)c.lineTo(x,y);
    if(width){c.strokeStyle=col;c.lineWidth=width;c.stroke();}else {c.fillStyle=col;c.fill();}
  }
  function flecks(c,w,h,n){
    for(let j=0;j<n;j++) rect(c,random()*w,random()*h,random()*3,.7+random()*2,j%2?'#fff5d638':'#34162f55');
  }
  function gradient(c,stops){for(const [at,col] of stops)c.addColorStop(at,col);return c;}
  const falloff=print(128,128,(c,w,h)=>{
    rect(c,0,0,w,h,gradient(c.createRadialGradient(64,64,0,64,64,64),[[0,'#fff'],[.3,'#fff9'],[.72,'#fff2'],[1,'#fff0']]));
  },{transparent:true,depthWrite:false});
  const flare=falloff.clone();flare.blending=T.AdditiveBlending;
  const foot=(g,x,y,z,w,d)=>card(g,falloff,x,y+.003,z,w,d,0x211424,-pi/2);
  function cut(shape,thickness,bevel=.003){
    return new T.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:!!bevel,bevelSegments:1,
      bevelThickness:bevel,bevelSize:bevel,curveSegments:8});
  }

  // A strip of hand-inked, die-cut figures. Musicians, backs of dancing
  // neighbours and pedestrians share an atlas, not dozens of draw calls.
  const figures=print(2048,768,c=>{
    const night='#21172a',chalk='#ffe7ad',skins=['#854029','#ca7345','#f6b479','#a65530','#653128'];
    const coats=['#314f67','#da3e35','#f39c17','#f1db93','#008b86','#9f3151','#356b79'];
    c.lineCap='round';c.lineJoin='round';
    for(let i=0;i<24;i++){
      c.save();c.translate((i%8)*256+128,256*Math.floor(i/8)+246);
      const musician=i<4,solo=i===0,drums=i===3,dance=i>=8&&i<16;
      const skin=solo?'#bc6040':skins[i%skins.length],coat=musician?['#ffbe25','#27bcb2','#ffe8af','#db5742'][i]:pick(coats);
      const hair=solo?night:pick([night,'#552430','#2c1c24','#83401f']),pants=pick([night,'#263444','#422336']);
      const tilt=musician||dance?(i%2?11:-11):random()*18-9;
      const lean=musician?1:.84;
      c.scale(lean,lean);
      for(const s of [-1,1]){
        const x=s*(musician?34:21)+tilt;
        line(c,[[s*10,-94],[s*19+tilt,-52],[x,-9]],17,pants);
        line(c,[[x-2,-8],[x+s*12,-7]],10,chalk);
        line(c,[[x-2,-5],[x+s*15,-4]],5,night);
      }
      const skirt=solo||i%4===2&&!musician;
      line(c,[[-35,-139],[-16,-150],[19,-149],[34,-141],[skirt?44:26,skirt?-61:-78],[skirt?-49:-30,skirt?-64:-80]],0,coat);
      if(i%3!==1)for(let j=0;j<3;j++)line(c,[[-27,-92-j*12],[26,-90-j*12]],3,chalk);
      line(c,[[-23,-130],[-20,-105],[-26,-86]],6,'#3d182639');
      line(c,[[0,-144],[tilt*.4,-170]],20,skin);
      const hx=tilt*.45;
      circle(c,hx,-180,31,hair);
      if(i%4===0)for(let j=0;j<10;j++)circle(c,hx+30*Math.sin(j*.62),-182+25*Math.cos(j*.62),13,hair);
      if(!dance){
        circle(c,hx,-174,23,skin);circle(c,hx-19,-190,10,hair);
        line(c,[[hx-20,-197],[hx+17,-197],[hx+6,-184],[hx-21,-189]],0,hair);
        for(const s of [-1,1])circle(c,hx+s*10,-174,3.7,night);
        if(i===1||i===18){line(c,[[hx-22,-176],[hx+21,-176]],4,night);for(const s of [-1,1])circle(c,hx+s*11,-174,8,night);}
        if(solo)circle(c,hx,-161,5,night);
      }
      if(i%3===2||i===3){
        c.save();c.translate(hx,-196);c.rotate(-.08);rect(c,-25,-20,51,25,chalk);rect(c,-26,-7,53,11,'#b4422a');
        line(c,[[-39,5],[40,5]],9,chalk);c.restore();
      }
      for(const s of [-1,1]){
        let elbow=[s*42,-102],wrist=[s*39,-79];
        if(solo&&s<0){elbow=[-54,-121];wrist=[-18,-149];}
        else if(!solo&&musician&&!drums){elbow=[s*45,-107];wrist=[s*(s<0?19:60),s<0?-97:-127];}
        else if(musician||dance&&(i%3||s<0)){
          elbow=[s*57,-156-random()*18];wrist=[s*(42+random()*43),-218+random()*20];
        }
        line(c,[[s*24,-134],elbow,wrist],13,skin);line(c,[[s*24,-135],elbow],18,coat);
        circle(c,...wrist,9,skin);
        if(drums)line(c,[wrist,[wrist[0]+24,-236]],4,chalk);
        if(dance)line(c,[wrist,[wrist[0]-3,wrist[1]-13]],5,skin);
      }
      if(i===1||i===2){
        const body=i===2?'#d73326':'#ffb524';
        c.rotate(-.49);c.translate(25,-94);
        rect(c,10,-7,121,14,night);rect(c,101,-11,32,20,chalk);
        for(const [x,r] of [[-11,31],[20,23]])circle(c,x,0,r,chalk);
        for(const [x,r] of [[-11,28],[20,20]])circle(c,x,0,r,body);
        circle(c,8,0,11,night);rect(c,-23,-3,138,3,chalk);rect(c,-22,-10,6,20,night);
        for(let k=0;k<5;k++)rect(c,47+9*k,-7,2,14,chalk);
        circle(c,-9,-3,8,skin);circle(c,83,2,8,skin);
      }
      c.restore();
    }
  },{side:T.DoubleSide,alphaTest:.42});
  const beat={value:0};
  NightStudio.highrise(T,scene,{group,box,card,wire,put,pin,paint,print,matte,lit});
  figures.onBeforeCompile=p=>{
    p.uniforms.beat=beat;
    p.vertexShader='uniform float beat; attribute vec2 dance;\n'+p.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.x+=dance.y*.011*sin(beat+dance.x);
      transformed.y+=dance.y*.008*cos(2.*beat+dance.x);`);
  };
  function cast(g){
    const geometry=new T.BufferGeometry(),points=[],uv=[],dance=[],idx=[];
    const mesh=new T.Mesh(geometry,figures);g.add(mesh);
    return (id,x,y,z,size,angle=0)=>{
      if(id===undefined){
        geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
        geometry.setAttribute('dance',new T.Float32BufferAttribute(dance,2));
        geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(idx);return;
      }
      const start=points.length/3,k=id<4?1:id>=8&&id<16?.72:0,phase=random()*2*pi;
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
        const dx=(u-.5)*size;
        points.push(x+dx*Math.cos(angle),y+size*v*.957,z-dx*Math.sin(angle));
        uv.push((id%8+u)/8,1-(Math.floor(id/8)+.963-v*.957)/3);dance.push(phase,k*v);
      }
      idx.push(start,start+1,start+2,start,start+2,start+3);foot(g,x,y,z,size*.77,size*.38);
    };
  }

  const band=group(show,'Paper band'), people=cast(band);
  const dusk=print(1024,640,(c,w,h)=>{
    const g=gradient(c.createLinearGradient(0,0,0,h),[[0,'#102339'],[.5,'#274256'],[1,'#ab3241']]);
    rect(c,0,0,w,h,g);
    for(let j=0;j<61;j++){
      const a=j*pi/60;
      line(c,[[512,628],[512+971*Math.cos(a),628-971*Math.sin(a)]],j%4===2?9:2,'#ffa35e4d');
    }
    for(let i=0;i<45;i++)circle(c,random()*w,random()*500,random()*3,'#fff4c288');
    for(let i=0;i<7;i++)circle(c,512,392,346-23*i,['#301e36','#ff9e42','#c83936','#f95c34','#f6a339','#ffda74','#ff9f3d'][i]);
    circle(c,512,392,194,'#162438');
    for(let i=0;i<17;i++){
      c.beginPath();c.arc(512,392,80+6.5*i,0,2*pi);c.lineWidth=3.2;c.strokeStyle='#8798ac44';c.stroke();
    }
    circle(c,512,392,74,'#ff4c29');circle(c,512,392,55,'#ffbe4e');circle(c,512,392,11,'#302031');
    flecks(c,w,h,53000);
  });
  // Cut the two corners to follow the inside of the pitched canopy.
  const cyclorama=new T.PlaneGeometry(1.461,.922,16,1);
  for(let i=0;i<=16;i++){
    const x=cyclorama.attributes.position.getX(i),y=Math.min(1.082,1.185-.518*x*x);
    cyclorama.attributes.position.setY(i,y-.621);
    cyclorama.attributes.uv.setY(i,(y-.16)/.922);
  }
  put(band,cyclorama,dusk,0xffffff,0,.621,.052);
  box(band,0,.086,.432,1.51,.162,.835,blue);
  for(let i=0;i<12;i++)box(band,0,.174,.054+i*.069,1.52,.019,.068,pick([0xd6804b,0xe9914f,0xb97844]));
  for(const y of [.036,.14]) box(band,0,y,.855,1.524,.013,.013,gold,foil);
  for(let i=-9;i<=9;i++)bulb(band,i*.077,.093,.862,.013);
  for(const side of [-1,1]){
    const x=side*.618;
    box(band,x,.415,.64,.201,.465,.205,black);
    for(const y of [.296,.512]){
      for(const [r,z,col] of [[.085,.745,0x86685d],[.072,.751,0x211724],[.046,.756,0x474059],[.026,.761,black]])disc(band,x,y,z,r,.009,col);
    }
    for(const k of [-1,1])box(band,x+k*.095,.417,.743,.007,.46,.007,gold,foil);
    // Brass cymbals and angled floor monitors.
    put(band,pin,foil,gold,side*.13-.088,.333,.34,.005,.296,.005);
    put(band,pin,foil,gold,side*.13-.088,.485,.34,.07,.012,.07,0,0,.17*side);
    box(band,side*.35,.213,.797,.14,.058,.086,0x21172a,matte,-.26);
    people(side===1?1:2,side*.333,.186,.625,.407,.1*side);
  }
  for(const [r,z,col] of [[.101,.386,copper],[.09,.418,black],[.078,.425,balanced],[.032,.431,0xbd2928]])disc(band,-.088,.287,z,r,.036,col);
  people(3,-.088,.283,.288,.356);people(0,.074,.19,.703,.453);
  wire(band,[.019,.19,.751],[.03,.462,.75],.005,black);
  wire(band,[.017,.451,.752],[.053,.475,.753],.01,black);disc(band,.054,.476,.757,.013,.023,balanced,foil);
  for(let row=0;row<3;row++)for(let i=0;i<11;i++){
    const x=(i-5)*.128+random()*.039-.019;
    people(8+Math.floor(random()*8),x,.004,.956+row*.181+random()*.063,.21+random()*.09,(random()-.5)*.87);
  }
  people();
  // Scored accordion wings, a strip-built barrel roof, and a layered die-cut
  // fascia. The illuminated lip stands proud of the red-and-cream folds.
  const crown=x=>1.436-.518*x*x;
  function arch(width,drop,depth){
    const shape=new T.Shape();shape.moveTo(-width,crown(width));
    shape.quadraticCurveTo(0,2*crown(0)-crown(width),width,crown(width));
    shape.lineTo(width,crown(width)-drop);
    shape.quadraticCurveTo(0,2*crown(0)-crown(width)-drop,-width,crown(width)-drop);
    shape.closePath();return cut(shape,depth);
  }
  const sign=print(1536,512,(c,w,h)=>{
    c.textAlign='center';c.textBaseline='middle';c.font='900 139px Arial';
    const title='BLOCK PARTY';
    [...title].forEach((ch,j)=>{
      const x=(j-5)*.106;
      c.save();c.translate(768+x*852,131+x*x*442);c.rotate(Math.atan(x*1.036));
      c.scale(.88,1);c.fillStyle='#8e2826';c.fillText(ch,3,6);
      c.fillStyle='#fff2bc';c.fillText(ch,0,0);c.restore();
    });
    for(const s of [-1,1]){
      c.save();c.translate(768+s*593,334);c.rotate(s*.6);c.fillStyle='#ffb535';
      for(const x of [-32,28]){circle(c,x-9,33-x*.25,22,'#ffca49');rect(c,x,-51-x*.25,12,85,'#ffca49');}
      line(c,[[-32,-46],[39,-65],[39,-38],[-32,-19]],0,'#ffca49');c.restore();
    }
  },{alphaTest:.38});
  const backing=arch(.876,.281,.066), face=arch(.85,.226,.025);
  put(shell,backing,matte,0xc93224,0,.011,.702);
  put(shell,backing,foil,gold,0,0,.753);
  put(shell,face,matte,0x104956,0,-.024,.824);
  card(shell,sign,0,1.136,.855,1.8,.6);
  for(let i=-12;i<=12;i++){
    const x=i*.068;
    for(const dy of [-.021,-.252])bulb(shell,x,crown(x)+dy,.859,.0112);
    if(i%2===0)card(shell,flare,x,crown(x)-.252,.871,.122,.122,0xf67528);
  }
  for(let j=-8;j<=8;j++){
    const x=j*.101,slope=Math.atan(-1.036*x);
    box(shell,x,crown(x)-.209,.361,.101/Math.cos(slope)+.004,.041,.825,j%2?0xdf3322:0xfcc67c,matte,0,0,slope);
  }
  const folds=new T.CylinderGeometry(1,1,1,10);
  const stripe=print(512,128,(c,w,h)=>{
    for(let i=0;i<14;i++)line(c,[[i*42-12,0],[i*42-39,128]],19,'#ffdd84');
  },{alphaTest:.4});
  for(const s of [-1,1]){
    box(shell,.741*s,.473,.361,.046,.892,.766,0x812127);
    box(shell,.776*s,.459,.364,.026,.876,.79,0xbe2d29);
    for(let j=0;j<10;j++){
      const x=s*(.781+.013*(j%2));
      put(shell,folds,matte,j%2?0xe1482d:0xb82526,x,.463,-.009+j*.08,.046,.864,.052);
    }
    for(const z of [-.022,.759]){
      put(shell,pin,foil,gold,.808*s,.441,z,.029,.871,.029);
      for(const y of [.083,.148,.764,.828])put(shell,pin,foil,gold,.808*s,y,z,.05,.031,.05);
    }
    box(shell,.789*s,.453,.787,.105,.585,.099,blue);
    for(const dx of [-.049,.049])box(shell,.789*s+dx,.453,.837,.009,.591,.013,gold,foil);
    card(shell,stripe,.789*s,.451,.843,.526,.078,0xffffff,0,0,pi/2);
    foot(shell,s*.795,.002,.702,.36,.62);
  }
  // Traveller on the front truss: translucent gels cross in front of the
  // record but behind the singer, leaving the inked faces clean.
  const lightCone=print(128,256,(c,w,h)=>{
    for(let y=0;y<h;y++){
      const u=y/h,r=5+u*59;
      rect(c,64-r,y,2*r,1,gradient(c.createLinearGradient(64-r,0,64+r,0),
        [[0,'#fff0'],[.28,`rgba(255,229,186,${.43*(1-u)})`],[.75,`rgba(255,194,146,${.47*(1-u)})`],[1,'#fff0']]));
    }
  },{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const spots=[];
  box(band,0,1.012,.416,1.12,.038,.045,black);
  for(const s of [-1,1]){
    box(band,s*.542,.595,.416,.036,.812,.043,black);
    for(const j of [0,1]){
      const x=(.246+.255*j)*s,y=.941-.013*j;
      const pivot=group(band,'Gelled spot',x,y,.451);
      const beam=new T.Mesh(plateFace,lightCone);beam.position.y=-.41;beam.scale.set(.34,.827,1);
      pivot.add(beam);spots.push({pivot,j,s});
      put(band,pin,matte,black,x,y+.024,.426,.053,.108,.053,.36,0,-s*.3);
      bulb(band,x,y-.019,.465,.039);
      card(band,flare,x,y-.015,.487,.36,.36,0xff8e29);
      card(band,flare,x*.71,.188,.572,.405,.337,j?0xe85d27:0xf5bd68,-pi/2);
    }
  }
  card(band,flare,0,.009,1.13,1.89,1.04,0xe4592b,-pi/2);
  // The original blocks are batched by material. Reuse the tree and figure
  // locations from their own trunk and head profiles; don't assume batch IDs
  // or insertion order. Compact only the batches with pieces being recut.
  const parked=[[-3.31,1.715,0xffae19],[3.486,1.731,0x30959a]];
  function recut(g){
    const row=cast(g),crowns=group(g,'Felt canopies');
    const rgb=new T.Color(),mat=new T.Matrix4(),p=V(),scale=V(),q=new T.Quaternion();
    const near=(a,b)=>Math.abs(a-b)<.0002;
    for(const obj of g.children){
      if(!obj.isInstancedMesh||obj.material.transparent)continue;
      const {type}=obj.geometry;let keep=0;
      for(let i=0;i<obj.count;i++){
        obj.getMatrixAt(i,mat);obj.getColorAt(i,rgb);mat.decompose(p,q,scale);
        const {x,y,z}=p,tint=rgb.getHex(),w=scale.x,h=scale.y;
        if(g===block&&y<.25&&parked.some(([cx,cz])=>Math.abs(x-cx)<.238&&Math.abs(z-cz)<.125))continue;
        if(type==='IcosahedronGeometry'){
          if(near(w,.029)&&near(h,.033))row(16+Math.floor(8*random()),x,.004,z,y*1.56,-Math.sign(x)*random()*.55);
          if(!obj.material.isMeshBasicMaterial&&!near(w,.021))continue;
        }else if(type==='BoxGeometry'){
          if(y<.21&&(near(w,.021)&&near(scale.z,.027)||near(w,.057)||near(w,.058)))continue;
        }else if(type==='CylinderGeometry'){
          if(tint===0x60372a)tree(crowns,x,z,h/.64);
          if(y<.23&&(near(w,.009)&&h<.15||near(w,.042)||near(w,.029)&&near(h,.023)))continue;
        }
        if(i!==keep){obj.setMatrixAt(keep,mat);obj.setColorAt(keep,rgb);}keep++;
      }
      obj.count=keep;
    }
    row();
  }
  // Felt is stacked in scalloped, slightly uneven shapes. The raised veins
  // and little folded leaves sit clear of the wool so the light catches them.
  const tuft=new T.Shape();
  for(let i=0;i<48;i++){
    const a=i*pi/24,r=.954-.079*Math.cos(a*8)+.039*random();
    const x=Math.cos(a)*r,y=Math.sin(a)*r;
    if(i)tuft.lineTo(x,y);else tuft.moveTo(x,y);
  }
  tuft.closePath();
  const fluff=cut(tuft,.45,.024);fluff.translate(0,0,-.225);
  const leaf=new T.BufferGeometry();
  leaf.setAttribute('position',new T.Float32BufferAttribute([0,0,0, .41,.45,-.17, 0,1,0, 0,0,0, 0,1,0, -.41,.45,-.17],3));
  leaf.computeVertexNormals();
  function tree(g,x,z,height){
    const warm=random()<.29;
    const felt=warm?[0xb34416,0xcf581b,0xe7781a,0xf3a92c,0xffc949]:[0x16493e,0x246253,0x53853a,0x83a33b,0xb2bd47];
    foot(g,x,.003,z,.33,.302);
    for(let j=0;j<7;j++){
      const a=2.4*j,r=j===6?0:height*.17;
      const u=x+Math.cos(a)*r,v=z+Math.sin(a)*r,y=height*(.57+.054*j),size=height*(.18+random()*.062);
      wire(g,[x,.29*height,z],[u,y,v],.01,0x692f1f);
      put(g,fluff,matte,felt[Math.floor(j*.65)],u,y,v,size,size*1.07,size,.18*Math.cos(a),a*.48,a*.3);
    }
    for(let j=0;j<4;j++){
      const side=j%2?1:-1,u=x+side*height*(j<2?.165:.04),v=z+height*(j<2?.185:.24);
      const y=height*(j<2?.62:.84)+random()*height*.044,r=height*(j<2?.168:.151);
      put(g,fluff,matte,felt[j],u,y,v,r,r*1.2,r,-.16,side*.15,.12*Math.sin(j*3.7));
      const stem=v+.34*r;
      wire(g,[u,y-r*.96,stem],[u,y+r*.62,stem],r*.035,felt[j+1]);
      for(let k=0;k<6;k++){
        const s=k%2?1:-1,sz=r*(.68-.05*k);
        put(g,leaf,matte,felt[Math.min(j+1+k%2,4)],u,y+(.24*k-.66)*r,stem+.015*r,sz,sz,sz,-.05,0,-s*.83);
      }
    }

  }
  recut(block);recut(market);
  for(const g of [taxi,...traffic])for(const o of g.children)if(!o.material.transparent)o.visible=false;

  // Checker cabs pressed from a single curved outline with inset dark glass,
  // spun hubs, running lights, and two rows of tiny black squares on the sides.
  function profile(points,depth){
    const s=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));s.closePath();
    const shape=cut(s,depth,.005);shape.translate(0,0,-depth/2);return shape;
  }
  const body=profile([[-.22,.047],[-.226,.109],[-.14,.131],[-.088,.186],[-.063,.197],[.061,.197],[.084,.185],[.13,.13],[.207,.123],[.224,.101],[.223,.05]],.184);
  const glasswork=profile([[-.135,.13],[-.077,.184],[.066,.184],[.125,.13]],.188);
  const taxiLamp=print(128,48,(c,w,h)=>{
    rect(c,0,0,w,h,'#fff3aa');c.font='900 39px Arial';c.textAlign='center';c.fillStyle='#211724';c.fillText('TAXI',64,38);
  });
  function car(g,x,z,color){
    put(g,body,matte,color,x,0,z);put(g,glasswork,foil,0x22283a,x,0,z);
    box(g,x,.158,z,.012,.061,.203,color);
    for(const side of [-1,1]){
      box(g,x+side*.116,.162,z,.087,.006,.152,0x26354c,matte,0,0,-side*.84);
      box(g,x+side*.126,.158,z-.046,.052,.007,.012,0x596981,matte,0,0,-side*.84);
    }
    box(g,x,.214,z,.076,.025,.047,black);card(g,taxiLamp,x,.215,z+.025,.072,.026);
    for(const s of [-1,1]){
      const v=z+s*.099;
      for(const a of [-1,1]){
        const u=x+a*.141;
        disc(g,u,.054,v,.048,.024,black);disc(g,u,.054,v+s*.013,.028,.008,0xbdb29e,foil);
        disc(g,u,.054,v+s*.018,.016,.006,black,foil);
      }
      box(g,x,.103,v,.23,.018,.004,balanced);
      for(let j=0;j<15;j++)box(g,x+(j-7)*.014,.103+(j%2-.5)*.009,v+s*.003,.014,.009,.004,black);
      box(g,x+s*.219,.059,z,.026,.019,.195,balanced,foil);
      box(g,x-.223,.096,z+s*.066,.016,.027,.045,0xe63625,lit);
      bulb(g,x+.224,.099,z+s*.072,.016);
    }
    box(g,x+.228,.094,z,.007,.033,.098,black);
    for(let j=-3;j<=3;j++)box(g,x+.232,.095,z+j*.013,.006,.024,.005,balanced,foil);
    box(g,x-.231,.084,z,.007,.021,.045,0xf69527,lit);
    foot(g,x,.004,z,.594,.272);
  }
  for(const cab of parked)car(block,...cab);
  car(taxi,0,0,0xffb616);traffic.forEach((van,i)=>car(van,0,0,i===1?0xc93720:0xffb316));
  // Freight Hall. A standing-seam copper skin, north-light glazing, terracotta
  // voussoirs and a printed roll-up door, all lifted away from the brickwork.
  const roof=group(hall,'North lights');
  box(roof,0,1.746,.219,.085,.064,2.637,0xb47749,foil);
  for(const s of [-1,1]){
    const pitch=-s*.275;
    function tile(x,offset,z,w,h,d,col,m=matte){
      box(roof,s*x,1.757-.282*x+offset,z,w,h,d,col,m,0,0,pitch);
    }
    // Seams hide the wafer edges and break up the long run to the ridge.
    for(let i=0;i<13;i++){
      const z=-.986+i*.202;
      tile(.645,0,z,1.337,.023,.202,pick([0x235154,0x29585c,0x305358,0x255854]));
      tile(.645,.018,z-.099,1.34,.018,.014,0x4b8580,foil);
    }
    for(const z of [-.376,.687]){
      tile(.498,.053,z,.602,.087,.841,0x1e3441);
      for(let k=-2;k<=2;k++)for(const j of [-1,1]){
        const x=.498+j*.135;
        tile(x,.109,z+k*.157,.263,.013,.145,pick([0xc2793e,0xfacc78,0xe9a357,0xffd889]),lit);
      }
      for(const x of [.211,.494,.784])tile(x,.121,z,.023,.024,.842,0x856141,foil);
      for(let k=0;k<=5;k++)tile(.498,.121,z+(k-2.5)*.157,.59,.02,.017,black);
    }
    tile(.645,.017,1.544,1.337,.047,.046,0x2c4142);
    tile(.645,.048,1.559,1.339,.016,.042,gold,foil);
    tile(.645,-.111,1.496,1.31,.019,.048,0xad6739,foil);
    // Punched limestone slips over each window; keystones project past the arch.
    for(const y of [.205,.718]){
      for(let k=-4;k<=4;k++){
        const a=k*.36;
        box(hall,s*1.01+.117*Math.sin(a),y+.065+.12*Math.cos(a),1.462,.039,k?.043:.074,.045,k?0xc27854:0xffce8a,matte,0,0,-a);
      }
      for(const a of [-1,1])box(hall,s*1.01+.116*a,y-.059,1.462,.022,.23,.039,0x713538);
    }
    for(let i=0;i<16;i++){
      const y=.155+i*.071;
      box(hall,s*1.189,y,1.493,.081,.068,.022,i%2?0xb36143:0xc76a47);
      if(i%2)disc(hall,s*1.189,y,1.505,.009,.01,gold,foil);
    }
    for(let j=0;j<5;j++)for(let k=-5;k<=5;k++){
      const a=k*.286;
      box(hall,s*1.203,.907+.157*Math.cos(a),-.64+j*.44+.143*Math.sin(a),.04,k?.044:.066,.037,k?0xab674b:0xffb668,matte,a);
    }
    // Bronze bollards and central dock bumpers.
    for(const dx of [-.019,.019])box(hall,.808*s+dx,.162,1.488,.023,.273,.033,black);
    for(let j=0;j<4;j++)box(hall,.808*s,.071+j*.064,1.506,.057,.028,.024,0xf5b84f,matte,0,0,s*.19);
    for(let j=0;j<10;j++){
      const x=s*(.073+j*.126),y=1.648-.035*j;
      bulb(hall,x,y,1.564,.016);card(hall,flare,x,y,1.587,.141,.147,0xea7848);
    }
  }
  box(hall,0,1.531,1.458,.531,.019,.046,0xba7240,foil);
  // Use a condensed setting in the portrait dock view. The camera and the
  // physical shell stay put, and neither end of the name leaves the frame.
  const narrow=ctx.aspect<.72;
  const lettering=group(hall,'Freight Hall lettering',narrow?-.119:0,1.193,1.569);
  lettering.scale.set(narrow?.92:1.164,.113,1);
  const nameplate=print(768,88,(c,w,h)=>{
    rect(c,0,0,w,h,'#15202f');c.textAlign='center';c.textBaseline='middle';
    c.font='bold 68px Georgia';c.fillStyle='#fff1b9';c.shadowBlur=9;c.shadowColor='#ffae5e';
    const title='F R E I G H T   H A L L';
    c.translate(w/2,h/2+4);c.scale((w-18)/c.measureText(title).width,1);c.fillText(title,0,0);
  });
  box(hall,0,1.193,1.547,1.763,.134,.022,0x15202f,lit);
  card(lettering,nameplate,0,0,0,1,1);
  for(const s of [-1,1])for(let i=0;i<3;i++)bulb(hall,s*(.696+i*.068),1.193,1.566,.013);
  for(const y of [1.129,1.257])box(hall,0,y,1.568,1.778,.013,.025,0xd5a15d,foil);
  for(const s of [-1,1])for(let i=0;i<3;i++)box(hall,s*(.971-i*.029),1.233-i*.035,1.482,.19-.056*i,.017,.026,0xe59c50,foil);
  const mural=print(1024,384,(c,w,h)=>{
    const ochre='#eeb566',light='#ffe2a7',plum='#342533';
    rect(c,0,0,w,h,gradient(c.createLinearGradient(0,0,0,h),[[0,'#092333'],[.44,'#275459'],[1,'#102430']]));
    for(const s of [-1,1]){
      c.save();c.translate(512,214);c.scale(s,1);
      for(let j=0;j<5;j++){
        const y=23-j*24;
        line(c,[[52,y],[203+j*30,y],[240+j*29,y-17],[52,y-17]],0,j%2?ochre:'#df703c');
      }
      for(let j=0;j<3;j++)line(c,[[314+j*19,30],[371+j*19,-20]],7,light);
      c.restore();
    }
    for(const [r,col] of [[122,ochre],[109,plum],[100,light],[89,plum],[73,'#c54a29'],[54,'#f5a838']])circle(c,512,193,r,col);
    circle(c,512,193,13,plum);
    for(let j=0;j<8;j++){
      const y=48*j;
      rect(c,0,y,w,7,'#0e132598');rect(c,0,y+8,w,2,'#f2bc8656');
      for(const x of [18,1004])circle(c,x,y+22,3,'#e89d63');
    }
    flecks(c,w,h,24000);
  });
  card(door,mural,0,.346,.044,1.458,.414);
  for(const y of [.144,.555])box(door,0,y,.046,1.483,.015,.014,0x9c6d46,foil);
  // Purple folds close the gap beside the record when the door goes up.
  const wings=part('Hall footlights');
  for(const s of [-1,1])for(let i=0;i<8;i++){
    const x=s*(.708+i*.046);
    put(wings,folds,matte,i%2?0x5e1638:0x391732,x,.583,.015,.044,1.097,.063);
    if(i%2===0)wire(wings,[x,.096,.081],[x,1.037,.081],.003,gold,foil);
  }
  // Etched brass rule and exposed board laminations. They follow the model,
  // not the camera: the foreshortening reads particularly well by the stage.
  const rule=print(2048,64,(c,w,h)=>{
    rect(c,0,0,w,h,'#48302b');
    for(let i=0;i<160;i++){
      const x=13+i*12.72;
      rect(c,x,3,i%5?1.3:2.6,i%10?i%5?12:23:36,'#fed49d');
      if(i%10===0){c.font='bold 20px monospace';c.fillStyle='#f7d39a';c.fillText(String(i/10),x+9,46);}
    }
    rect(c,0,55,w,2,'#c98045');flecks(c,w,h,7000);
  });
  for(const s of [-1,1]){
    card(block,rule,s*2.208,-.081,2.243,4.407,.093);
    box(block,s*4.442,-.07,0,.023,.118,4.477,0xaa7441);
    for(const [y,col] of [[-.016,0xf7d6a8],[-.036,0xd39b5d],[-.136,0xd2a86e]]){
      if(s>0)box(block,0,y,2.237,8.86,.009,.024,col);
      box(block,s*4.449,y,0,.013,.009,4.481,col);
    }
    for(const x of [.045,3.55,4.289]){
      disc(block,x*s,-.078,2.248,.028,.011,gold,foil);
      box(block,x*s,-.078,2.256,.033,.005,.003,black,matte,0,0,x);
    }
  }
  // Rooftop flues and two clotheslines suspended from dressmaker pins.
  for(const [x,y,z] of [[-3.77,1.08,-.448],[-2.53,1.25,-1.54],[-1.41,1.03,-.532],[1.41,1.23,-1.59],[3.69,1.62,-1.51]]){
    const side=Math.sign(x);
    for(let j=0;j<3;j++){
      const u=x+side*(.33-.073*j);
      put(block,pin,matte,0xb65639,u,y+.128,z-.263,.029,.168,.029);
      put(block,pin,matte,0xf8ac6c,u,y+.214,z-.263,.034,.023,.034);
      put(block,pin,matte,black,u,y+.227,z-.263,.021,.004,.021);
    }
    box(block,x,y+.079,z+.453,.946,.049,.049,0x934b30);
    if(x!==-3.77&&x!==1.41)continue;
    for(const u of [-.401,.401])wire(block,[x+u,y+.034,z+.32],[x+u,y+.343,z+.32],.007,black);
    let a=[x-.401,y+.323,z+.32];
    for(let i=1;i<=8;i++){
      const u=x-.401+i*.1,h=y+.323-.004*i*(8-i),b=[u,h,z+.32];
      wire(block,a,b,.003,black);
      if(i<8){
        const length=.065+random()*.071;
        box(block,u,h-length/2,z+.32,.069,length,.006,pick([0xdc7132,0x1b6065,0xf7cd9f,0xab2940]),matte,.068,random()*.16,(i-4)*.015);
        box(block,u-.017,h,z+.323,.013,.024,.013,balanced);
      }
      a=b;
    }
  }
  // Folded newsstand signs, signal box, hydrants and hand-bent bicycle.
  const curb=group(block,'Bushwick crossing');
  const oneWay=print(320,88,(c,w,h)=>{
    rect(c,0,0,w,h,'#fff3cc');rect(c,5,5,w-10,h-10,'#201929');
    line(c,[[304,44],[229,12],[229,20],[17,20],[17,68],[229,68],[229,76]],0,'#fff5d9');
    c.fillStyle='#19162a';c.font='900 39px Arial';c.fillText('ONE WAY',29,58);
  });
  box(curb,-.706,.397,1.321,.276,.082,.032,black);
  card(curb,oneWay,-.706,.397,1.339,.27,.078);
  box(curb,-.574,.325,1.294,.112,.121,.054,0xff9e24);
  box(curb,-.574,.325,1.327,.097,.106,.018,black);
  const walk=print(96,96,c=>{
    rect(c,0,0,96,96,'#251e2a');
    c.lineCap='round';circle(c,54,18,9,'#fff8bd');
    for(const p of [[[27,50],[33,35],[48,33],[61,50],[74,52]],[[48,33],[43,55],[57,69],[62,84]],[[42,53],[34,71],[22,83]]])line(c,p,10,'#fff8bd');
  });
  card(curb,walk,-.574,.325,1.339,.088,.092);
  for(const x of [-3.673,-.946,1.208,4.181]){
    const z=1.403;
    foot(curb,x,.002,z,.173,.128);
    for(const [y,r,h,col] of [[.065,.027,.125,0xd43024],[.021,.039,.036,black],[.116,.036,.016,gold]])put(curb,pin,matte,col,x,y,z,r,h,r);
    wire(curb,[x-.048,.087,z],[x+.048,.087,z],.017,0xbd291d);
    put(curb,button,matte,0xde4326,x,.124,z,.031,.027,.031);
    disc(curb,x,.076,z+.025,.016,.016,balanced,foil);
  }
  const rim=new T.TorusGeometry(.055,.006,5,20);
  for(const x of [-1.317,.943]){
    const z=1.419;
    foot(curb,x,.003,z,.326,.093);
    for(const s of [-1,1]){
      const u=x+s*.082;
      put(curb,rim,matte,black,u,.065,z);disc(curb,u,.065,z,.012,.014,balanced,foil);
      for(let i=0;i<6;i++){
        const a=i*pi/3;
        wire(curb,[u,.065,z],[u+.05*Math.cos(a),.065+.05*Math.sin(a),z],.0013,0xa88d6e);
      }
    }
    const bars=[[-.082,.065],[-.033,.123],[.056,.123],[.082,.065],[.056,.123],[.05,.16],[.073,.173],[.05,.16],[.056,.123],[0,.055],[-.082,.065],[0,.055],[-.041,.151]];
    for(let i=1;i<bars.length;i++)wire(curb,[x+bars[i-1][0],bars[i-1][1],z],[x+bars[i][0],bars[i][1],z],.005,0x14b9b1);
    box(curb,x-.042,.148,z,.047,.012,.019,black);
  }
  const bills=print(256,320,(c,w,h)=>{
    rect(c,0,0,w,h,'#ffebbb');rect(c,11,11,w-22,h-22,'#bd392a');
    c.font='900 72px Arial';c.fillStyle='#ffdf9c';c.textAlign='center';c.fillText('LIVE',128,81);
    for(const [r,col] of [[86,'#ffd385'],[76,'#102c35'],[42,'#fbd294'],[23,'#d14228']])circle(c,128,181,r,col);
    for(const y of [279,291])rect(c,41,y,174,4,'#ffeaad');flecks(c,w,h,5000);
  });
  for(const x of [-1.618,1.126]){
    const z=1.184;
    for(const s of [-1,1])box(curb,x,.104,z+s*.041,.153,.216,.016,0x4d2d21,matte,-s*.367);
    card(curb,bills,x,.108,z+.053,.134,.17,0xffffff,-.367);
    foot(curb,x,.003,z,.243,.194);
  }
  for(const s of [-1,1]){
    // A few curb stones have a punched drain; pinpricks of fallen confetti
    // collect on the pavement, well away from the moving cab's kerb lane.
    for(let j=0;j<16;j++)box(curb,s*(.678+j*.236),.022,1.53,.231,.024,.026,j%4?0xcd9972:0xfcd194);
    for(let j=0;j<65;j++){
      const x=s*(.683+random()*3.642),z=1.401+random()*.314;
      box(curb,x,.008,z,.019+random()*.021,.005,.011,pick([gold,0xba392b,balanced,0x2e9893]),matte,0,random()*pi);
    }
    box(curb,s*.871,.004,1.592,.157,.006,.078,black);
    for(let i=-4;i<=4;i++)box(curb,s*.871+i*.016,.009,1.592,.005,.006,.073,0x76514e);
  }

  for(const {g,shape,m,items} of batches.values()){
    const mesh=new T.InstancedMesh(shape,m,items.length);
    items.forEach(({matrix,tint},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tint);});g.add(mesh);
  }
  batches.clear();

  for(const group of [...model,wings])group.traverse(o=>{
    if(!o.visible || !o.isMesh || o.material.transparent)return;
    if(o.material.isMeshLambertMaterial||o.material.isMeshPhongMaterial)o.material=paper(o.material);
    if(group!==taxi && !o.material.alphaTest)o.layers.enable(2);
  });

  // A single exposure looking down through the sunlit window. Only opaque model
  // pieces cast into it; an inspection or a trip down the road can reuse it.
  const sunView=new T.OrthographicCamera(-5.3,5.3,4.6,-4.6,.1,21);
  sunView.position.set(-6,10,-5);sunView.lookAt(0,0,0);sunView.updateMatrixWorld();sunView.layers.set(2);
  const ink=new T.MeshDepthMaterial({colorWrite:false,side:T.DoubleSide});
  const shadow=new T.WebGLRenderTarget(1536,1536,{depthTexture:new T.DepthTexture(1536,1536)});
  const plate=new T.WebGLRenderTarget(1,1,{colorSpace:T.SRGBColorSpace,depthTexture:new T.DepthTexture(1,1)});
  const pass=new T.Scene(), lens=new T.OrthographicCamera(-1,1,1,-1,0,1), size=new T.Vector2();
  const uniforms={
    film:{value:plate.texture},depthMap:{value:plate.depthTexture},shades:{value:shadow.depthTexture},
    projectSun:{value:new T.Matrix4().multiplyMatrices(sunView.projectionMatrix,sunView.matrixWorldInverse)},
    cameraToWorld:{value:null},view:{value:new T.Vector4()},low:{value:false}
  };
  const lensShader=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
    vertexShader:`varying vec2 st;
      void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D film,depthMap,shades;
      uniform mat4 cameraToWorld,projectSun;
      uniform vec4 view;
      uniform bool low;
      float distanceAt(vec2 uv){return view.z/(1.-texture2D(depthMap,uv).x*view.w);}
      vec3 at(vec2 uv,float depth){return vec3((uv*2.-1.)*view.xy,-1.)*depth;}

      const mat2 spin=mat2(-.73737,.67549,-.67549,-.73737);

      // Short-range horizon occlusion seats the cutouts on the pavement;
      // a much wider, cached depth comparison gives the shadows direction.
      vec2 contact(vec3 p,vec3 world,vec3 n,vec2 turn){
        vec3 q=(projectSun*vec4(world,1.)).xyz*.5+.5;
        float ao=0.,shade=0.;
        vec2 scale=.086/(-p.z*view.xy);
        for(int i=0;i<10;i++){
          float r=(float(i)+.5)*.1;
          vec2 uv=st+turn*r*r*scale;
          vec3 d=at(uv,distanceAt(uv))-p;
          float h=length(d);
          ao+=max(0.,(dot(n,d)-.0014)/(h+.001)-.08)*(1.-smoothstep(.016,.17,h));
          float z=texture2D(shades,q.xy+turn*r*.0024).x;
          shade+=smoothstep(.00075,.003,q.z-z);
          turn=spin*turn;
        }
        return vec2(min(.58,ao*.235),shade*.1);
      }
      void main(){
        vec2 turn=vec2(1.,0.);
        float z=distanceAt(st);
        vec3 p=at(st,z),world=(cameraToWorld*vec4(p,1.)).xyz;
        vec3 col=texture2D(film,st).rgb;

        float model=1.-smoothstep(0.,.38,max(max(abs(world.x)-4.46,abs(world.z)-2.23),abs(world.y-.99)-1.23));
        vec2 occlusion=vec2(0.);
        vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
        if(model>.001 && !low)occlusion=contact(p,world,normal,turn)*model;


        float keep=1.-smoothstep(.23,.84,max(col.r,max(col.g,col.b)));
        float shade=min(.91,occlusion.x*1.42+.58*occlusion.y);
        col*=1.-vec3(.97,.84,.61)*shade*mix(.29,1.,keep);
        col+=vec3(.002,.004,.011)*model*keep;
        col*=mix(vec3(1.),vec3(1.08,1.12,1.18),model);
        vec2 center=st-.5;
        col*=1.-.18*dot(center,center);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>

      }`});
  const glass=new T.PlaneGeometry(2,2);
  pass.add(new T.Mesh(glass,lensShader));
  let indoor=false, exposed;
  function draw(renderer,world,camera) {
    if(!renderer.capabilities.isWebGL2||camera.position.z<=-1.5){renderer.render(world,camera);return;}
    const target=renderer.getRenderTarget(),override=world.overrideMaterial;
    const face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel();
    try {
      const quality=document.body.dataset.quality;
      if(quality!=='low' && exposed!==indoor) {
        renderer.setRenderTarget(shadow);world.overrideMaterial=ink;
        renderer.render(world,sunView);world.overrideMaterial=override;exposed=indoor;
      }
      renderer.getDrawingBufferSize(size);
      const aa=quality==='high'?Math.min(4,renderer.capabilities.maxSamples):0;
      if(plate.samples!==aa){plate.dispose();plate.samples=aa;}
      plate.setSize(size.x,size.y);
      renderer.setRenderTarget(plate);renderer.render(world,camera);
      uniforms.cameraToWorld.value=camera.matrixWorld;
      const proj=camera.projectionMatrix.elements;
      uniforms.view.value.set(1/proj[0],1/proj[5],camera.near,1-camera.near/camera.far);

      uniforms.low.value=quality==='low';
      uniforms.shades.value=uniforms.low.value?plate.depthTexture:shadow.depthTexture;

      renderer.setRenderTarget(target,face,level);renderer.render(pass,lens);
    } finally {
      world.overrideMaterial=override;renderer.setRenderTarget(target,face,level);
    }
  }
  return {...place,draw,
    update(t,s) {
      place.update(t,s);indoor=!!s.step;
      beat.value=t*3.44;
      dusk.color.setHex(indoor?0xff96e8:0xffffff);
      lightCone.color.setHex(indoor?0xff55e4:0xffcd6d);
      for(const {pivot,s,j} of spots)pivot.rotation.z=-s*(.29+.18*j)+.21*Math.sin(t*1.48+s+j);
    },
    dispose() {
      // Host traversal releases all live meshes, materials and their maps.
      // Release pass-only buffers, uniforms and displaced paints here.
      for(const resource of [shadow,plate,glass,lensShader,ink,pulp,...stock.keys()])resource.dispose();
      place.dispose?.();
    }
  };
};
