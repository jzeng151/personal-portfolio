// Morning at Hiyori Shōtengai. Metres, Y up; the viewer owns the camera and clock.
(() => {
'use strict';
window.NightVisits = window.NightVisits || {};
window.NightVisits.buildRenshuu = function buildRenshuu(T, scene, {aspect = 1.6} = {}) {
  const pi = Math.PI, v = a => new T.Vector3(...a);
  let seed = 0x8ca42e;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const root = new T.Group(); root.name = '日和商店街 · Morning arcade'; scene.add(root);
  const sea = '#77938b', steel = '#536965', ivory = '#eee4c9', ink = '#28423f', red = '#a5412b';
  const oak = '#ae7f52', dark = '#654632', zinc = '#99a59e', blue = '#243d5d';
  const std = new T.MeshStandardMaterial({roughness:.84});
  const metal = new T.MeshStandardMaterial({roughness:.51,metalness:.24});
  const glow = new T.MeshBasicMaterial();
  function texture(w,h,paint) {
    const c = document.createElement('canvas'); c.width=w; c.height=h; paint(c.getContext('2d'),w,h);
    const t = new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.anisotropy=4; return t;
  }
  const surface = (map,opts={}) => new T.MeshStandardMaterial({map,roughness:.88,...opts});
  const wood = surface(texture(256,96,(c,w,h)=>{
    c.fillStyle='#eee1cf';c.fillRect(0,0,w,h);
    for(let i=0;i<330;i++){const x=random()*w-60,y=random()*h,l=8+random()*95;c.strokeStyle=`rgba(93,60,40,${random()*.16})`;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+l*.3,y-1,x+l*.7,y+2,x+l,y);c.stroke();}
  }));
  const cube=new T.BoxGeometry(), ball=new T.SphereGeometry(1,18,14), cylinder=new T.CylinderGeometry(1,1,1,20), plane=new T.PlaneGeometry();
  const dummy = new T.Object3D(), batches = new Map();
  function group(parent,x,y,z,ry=0,id) {const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;if(id)g.userData.destination=id;parent.add(g);return g;}
  // Keep static details in batches local to each landmark. A hit on any instance
  // still has the destination, including tiny objects on the shop shelves.
  function piece(g,geo,mat,col,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
    // The shutters and other background bays never move; collect them in the
    // root's coordinates instead of submitting one draw per bay per material.
    let tagged=false;for(let o=g;o&&o!==root;o=o.parent)if(o.userData.destination){tagged=true;break;}
    const owner=tagged?g:root,key=`${owner.id}:${geo.id}:${mat.id}`;let b=batches.get(key);
    if(!b){b={g:owner,geo,mat,matrices:[],colors:[]};batches.set(key,b);}
    dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();
    const matrix=dummy.matrix.clone();if(owner!==g){g.updateWorldMatrix(true,false);matrix.premultiply(root.matrixWorld.clone().invert().multiply(g.matrixWorld));}
    b.matrices.push(matrix);b.colors.push(new T.Color(col));
  }
  const box=(g,x,y,z,w,h,d,col,mat=std,rx=0,ry=0,rz=0)=>piece(g,cube,mat,col,x,y,z,w,h,d,rx,ry,rz);
  const ell=(g,x,y,z,a,b,c,col,mat=std,rx=0,ry=0,rz=0)=>piece(g,ball,mat,col,x,y,z,a,b,c,rx,ry,rz);
  const cyl=(g,x,y,z,r,h,col,mat=metal,rx=0,rz=0)=>piece(g,cylinder,mat,col,x,y,z,r,h,r,rx,0,rz);
  function rod(g,a,b,r,col,mat=metal){const d=v(b).sub(v(a)),m=v(a).lerp(v(b),.5),e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()));piece(g,cylinder,mat,col,...m.toArray(),r,d.length(),r,e.x,e.y,e.z);}
  function label(g,x,y,z,w,h,mat){piece(g,plane,mat,'#ffffff',x,y,z,w,h,1);}
  const jp='"Yu Mincho", "Noto Serif JP", "Hiragino Mincho ProN", serif', sans='"Yu Gothic", "Noto Sans JP", sans-serif';
  function text(c,s,x,y,size,color,font=jp,weight=700){c.fillStyle=color;c.font=`${weight} ${size}px ${font}`;c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y);}
  function graphic(w,h,paint){return surface(texture(w,h,paint));}
  const flat=(c,w,h,color)=>{c.fillStyle=color;c.fillRect(0,0,w,h);};
  function sign(title,small,bg,fg){return graphic(512,152,(c,w,h)=>{flat(c,w,h,bg);c.strokeStyle=fg;c.lineWidth=2;c.strokeRect(10,9,w-20,h-18);text(c,title,w/2,65,54,fg);text(c,small,w/2,117,15,fg,sans,600);});}
  const anchors={}, targets={};
  function pin(g,id,a,b){g.updateWorldMatrix(true,false);anchors[id]=g.localToWorld(v(a)).toArray();targets[id]=g.localToWorld(v(b)).toArray();}
  scene.background=new T.Color('#d7e9ec');scene.fog=new T.FogExp2('#d9e1d9',.019);
  scene.add(new T.HemisphereLight('#f3f7fa','#b5a995',1.80));
  const sun=new T.DirectionalLight('#ffe8c1',2.05);sun.position.set(-5,10,5);scene.add(sun);
  const floorMap=texture(960,2048,(c,w,h)=>{
    // One continuous pavement: staggered aggregate setts, drainage channels,
    // and broken bars of morning sun cast by the clerestory and roof mullions.
    const tw=60,th=33;flat(c,w,h,'#958f81');
    for(let j=-1;j<h/th;j++)for(let i=-1;i<w/tw;i++){
      const x=(i+(j%2)*.5)*tw,y=j*th,k=Math.round(random()*13);
      c.fillStyle=`rgb(${167+k},${159+k},${142+k})`;c.fillRect(x+.7,y+.7,tw-1.5,th-1.6);
      c.fillStyle='rgba(246,236,204,.21)';c.fillRect(x+1,y+1,tw-2,1);
    }
    for(let i=0;i<36000;i++){c.fillStyle=random()<.45?'rgba(255,245,220,.22)':'rgba(62,56,42,.10)';c.fillRect(random()*w,random()*h,1+random()*2,1.2);}
    c.save();c.transform(1,-.30,0,1,0,0);
    for(let y=0;y<h+w*.30;y+=166){const g=c.createLinearGradient(100,y,730,y);g.addColorStop(0,'rgba(255,239,190,0)');g.addColorStop(.29,'rgba(255,234,177,.50)');g.addColorStop(.93,'rgba(255,240,201,.54)');g.addColorStop(1,'rgba(255,238,205,0)');c.fillStyle=g;for(let i=0;i<3;i++)c.fillRect(70,y+i*30,710,26);}
    c.restore();const shade=c.createLinearGradient(0,0,w,0);shade.addColorStop(0,'rgba(60,53,45,.50)');shade.addColorStop(.30,'rgba(70,66,51,0)');shade.addColorStop(.7,'rgba(70,66,51,0)');shade.addColorStop(1,'rgba(60,53,45,.50)');c.fillStyle=shade;c.fillRect(0,0,w,h);
  });
  piece(root,plane,surface(floorMap),'#ffffff',0,-.005,-9,10,60,1,-pi/2);
  // Puddled contact shade underneath individual props; no shadow-map dependency.
  const shadeMap=texture(64,64,(c,w,h)=>{const l=c.createRadialGradient(32,32,3,32,32,31);l.addColorStop(0,'rgba(42,33,24,.66)');l.addColorStop(.65,'rgba(42,33,24,.35)');l.addColorStop(1,'rgba(42,33,24,0)');c.fillStyle=l;c.fillRect(0,0,w,h);});
  const shadow=new T.MeshBasicMaterial({map:shadeMap,transparent:true,depthWrite:false});
  const foot=(g,x,z,w,d)=>piece(g,plane,shadow,'#ffffff',x,.007,z,w,d,1,-pi/2);
  // Roof segments follow an elliptical vault. Alternating opal and clear ribs
  // give the canopy depth even on renderers without transmission or shadows.
  const flutes=texture(128,256,(c,w,h)=>{const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#c4d9da');sky.addColorStop(.34,'#e8ede2');sky.addColorStop(.69,'#d7e4e1');sky.addColorStop(1,'#c4d9da');c.fillStyle=sky;c.fillRect(0,0,w,h);for(let x=0;x<w;x+=12){c.fillStyle='rgba(142,165,163,.35)';c.fillRect(x,0,1.5,h);c.fillStyle='rgba(255,255,246,.55)';c.fillRect(x+2,0,2,h);}});flutes.wrapT=T.RepeatWrapping;flutes.repeat.y=9;
  const roof=new T.MeshStandardMaterial({map:flutes,color:'#e6eee6',emissive:'#c1d3cf',emissiveIntensity:.55,transparent:true,opacity:.74,roughness:.62,side:T.DoubleSide,depthWrite:false});
  const rx=4.8, spring=4.05, rise=2.45, arc=a=>[rx*Math.cos(a),spring+rise*Math.sin(a)];
  for(let i=0;i<16;i++){
    const a=arc(i*pi/16),b=arc((i+1)*pi/16),angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
    box(root,(a[0]+b[0])/2,(a[1]+b[1])/2,-9,Math.hypot(b[0]-a[0],b[1]-a[1]),.035,60,'#ffffff',roof,0,0,angle);
    if(i%2===0)box(root,a[0],a[1]-.05,-9,.037,.06,60,'#7d918a',metal);
  }
  const shutter=surface(texture(128,256,(c,w,h)=>{for(let j=0;j<16;j++){const y=j*16,g=c.createLinearGradient(0,y,0,y+16);g.addColorStop(0,'#908f85');g.addColorStop(.16,'#d1d1c4');g.addColorStop(.42,'#f3eedd');g.addColorStop(.84,'#dfded1');g.addColorStop(1,'#aaa89a');c.fillStyle=g;c.fillRect(0,y,w,16);}for(let i=0;i<110;i++){c.fillStyle='rgba(110,90,72,.07)';c.fillRect(random()*w,random()*h,1,random()*24);}}));
  const shopNames=[['竹内青果','FRUIT  &  VEGETABLES'],['小川茶舗','OGAWA   /   TEA'],['花のいとう','FRESH FLOWERS'],['丸山書店','MARUYAMA   BOOKS']];
  const backSigns=shopNames.map(([a,b],i)=>sign(a,b,['#d1c7aa','#61796e','#c7ad97','#798680'][i],i%2?'#f3ebd1':'#4a534b'));
  for(let side of [-1,1]){
    box(root,side*6.08,2,-9,.25,4.2,60,'#b9b8a6');box(root,side*4.76,4.1,-9,.24,.27,60,sea,metal);
    box(root,side*4.04,.054,-9,1.5,.11,60,'#aca694');box(root,side*3.26,.012,-9,.085,.027,60,'#70756b',metal);
    for(let j=0;j<15;j++){
      const z=19-j*4,g=group(root,side*4.64,.11,z,-side*pi/2);
      const occupied=(side<0&&z===-1)||(side>0&&z===-5);
      box(g,0,1.36,occupied?-1.21:.02,3.78,2.72,.10,['#a7b0a8','#c2bda9','#aeb7af','#a3aaa4'][j%4],shutter);
      box(g,0,2.93,.11,3.92,.38,.33,steel,metal);box(g,0,.085,.09,3.77,.15,.10,'#8f9790',metal);
      box(g,0,.30,.095,.17,.066,.028,'#59645f',metal);
      for(const x of [-1.91,1.91])box(g,x,1.44,.12,.10,2.88,.14,sea,metal);
      if(j%2===0){label(g,0,2.96,.287,2.75,.55,backSigns[(j/2+(side>0?1:0))%4]);}
      for(const y of [3.40,3.90])box(g,0,y,.06,3.95,.055,.065,'#89988d',metal);
    }
  }
  for(let z=-37;z<=21;z+=4){
    for(let i=0;i<16;i++){const a=arc(i*pi/16),b=arc((i+1)*pi/16);rod(root,[...a,z],[...b,z],.063,steel);}
    for(let s of [-1,1]){
      box(root,s*4.54,spring/2,z,.17,spring,.19,sea,metal);box(root,s*4.54,.22,z,.26,.44,.27,'#879184',metal);
      rod(root,[s*4.53,3.45,z],[s*3.61,5.65,z],.046,sea);rod(root,[s*4.5,3.74,z],[s*3.33,4.63,z],.042,steel);
    }
    rod(root,[-4.38,4.63,z],[4.38,4.63,z],.034,steel);
    for(let x=-3;x<=3;x+=3){const top=spring+rise*Math.sqrt(1-(x/rx)**2);rod(root,[x,4.63,z],[x,top-.06,z],.021,'#84968c');}
    if((z+37)%8===0){rod(root,[0,6.42,z],[0,5.15,z],.018,ink);cyl(root,0,5.10,z,.105,.09,steel);ell(root,0,5.02,z,.23,.115,.23,steel,metal);ell(root,0,4.965,z,.19,.056,.19,'#fff2ce',glow);}
  }
  function board(g,x,y,z,w,h,mat,frame=dark){box(g,x,y,z,w+.09,h+.09,.10,frame,wood);label(g,x,y,z+.052,w,h,mat);}
  // Market crest: a swallow in flight, reused on the enamel entrance tablet.
  const gateway=graphic(800,150,(c,w,h)=>{flat(c,w,h,'#2d554f');c.strokeStyle='#ceba8d';c.lineWidth=3;c.strokeRect(9,9,w-18,h-18);c.save();c.translate(93,75);c.beginPath();c.arc(0,0,44,0,2*pi);c.stroke();c.fillStyle='#eadcbb';c.beginPath();c.moveTo(-34,1);c.quadraticCurveTo(-20,-1,-23,-27);c.quadraticCurveTo(-3,-15,1,-1);c.quadraticCurveTo(13,-24,34,-27);c.quadraticCurveTo(17,-8,14,1);c.lineTo(29,0);c.lineTo(13,8);c.lineTo(2,26);c.lineTo(1,12);c.lineTo(-12,24);c.lineTo(-7,9);c.closePath();c.fill();c.restore();text(c,'日 和 商 店 街',454,59,63,'#f4e6c9');text(c,'H I Y O R I   ·   S H O T E N G A I',454,117,17,'#e3d2a9',sans,600);});
  const gate=group(root,0,0,-8.9);board(gate,0,4.05,0,3.62,.68,gateway,steel);
  for(const x of [-1.47,1.47])rod(gate,[x,4.42,0],[x,4.64,0],.023,steel);
  // A framed A-board stands on all four feet at the edge of the counter queue.
  const menu=group(root,-2.32,0,3.45,.17,'problem');foot(menu,0,0,1.47,1.16);
  for(const x of [-.505,.505]){rod(menu,[x,.025,.32],[x,1.57,-.08],.037,dark,wood);rod(menu,[x,.025,-.47],[x,1.57,-.08],.037,oak,wood);rod(menu,[x,.61,-.31],[x,.61,.16],.013,zinc);}
  const menuMat=graphic(400,500,(c,w,h)=>{flat(c,w,h,'#f1e4be');c.strokeStyle='#b65b3b';c.lineWidth=4;c.strokeRect(13,12,w-26,h-24);text(c,'本日のお品書き',200,55,32,red);text(c,'コロッケ',200,134,74,'#4c3e31');
    c.save();c.translate(175,237);for(let j=0;j<2;j++){c.save();c.translate(j*66,j*-17);c.rotate(j*.48-.42);c.fillStyle=j?'#b76e34':'#c98640';c.beginPath();c.ellipse(0,0,65,40,0,0,pi*2);c.fill();c.strokeStyle='#81502d';c.lineWidth=3;c.stroke();c.clip();for(let i=0;i<320;i++){c.fillStyle=i%3?'#dfa85e':'#956132';c.fillRect(random()*130-65,random()*80-40,3,2);}c.restore();}c.restore();
    text(c,'ひとつ  120円',200,334,39,'#493d31');c.fillStyle='#a89773';c.fillRect(43,378,314,2);text(c,'店内で揚げています',200,418,27,red);text(c,'HIYORI   /   DELICATESSEN',200,460,13,'#685e4b',sans);});
  const face=group(menu,0,.89,.13);face.rotation.x=-.25;board(face,0,0,0,.94,1.11,menuMat,oak);pin(menu,'problem',[0,.42,.31],[0,.99,.23]);
  // The angled bay is a working deli: open counter, overhead hood, hot case,
  // draining trays, paper sleeves and a vendor passing one across the counter.
  const deli=group(root,-3.47,.109,-.65,.88,'demo');
  box(deli,0,-.054,.05,3.19,.11,1.87,'#918b78');
  box(deli,0,1.55,-.81,3.17,3.10,.14,'#92795d',wood);box(deli,0,1.4,-.72,2.99,2.53,.08,'#b3a78b');
  const tiles=graphic(512,256,(c,w,h)=>{flat(c,w,h,'#aaa693');for(let j=0;j<7;j++)for(let i=-1;i<10;i++){const x=(i+(j%2)*.5)*57,y=j*38;const n=Math.floor(random()*15);c.fillStyle=`rgb(${194+n},${193+n},${166+n})`;c.fillRect(x+1,y+1,55,36);c.fillStyle='rgba(255,250,220,.50)';c.fillRect(x+2,y+2,53,1.4);}});label(deli,0,1.76,-.669,2.94,1.33,tiles);
  for(let i=0;i<12;i++){box(deli,-1.43+i*.26,.72,-.64,.247,1.33,.06,oak,wood);}
  for(const x of [-1.5,1.5])box(deli,x,1.52,-.1,.10,3.04,1.38,dark,wood);
  box(deli,0,1.18,-.39,2.94,.095,.58,zinc,metal);box(deli,0,2.29,-.43,1.21,.23,.55,'#89958c',metal);
  for(let i=0;i<10;i++)box(deli,-.52+i*.11,2.27,-.142,.052,.12,.013,steel,metal);
  const ticket=sign('揚げたて','FRESH FROM THE FRYER','#f0ddae',red);board(deli,-.97,1.85,-.63,.80,.38,ticket);
  // Rust-and-cream canvas, individual hanging tabs and a traditional fascia.
  box(deli,0,2.87,.02,3.30,.47,.39,dark,wood);board(deli,0,2.89,.25,3.10,.42,sign('おそうざい　まる福','M A R U F U K U     /     D E L I','#efe0be','#603e30'));
  for(let i=0;i<12;i++){const x=-1.57+i*.285,k=i%2?'#eddfbf':'#a44e35';box(deli,x,2.55,.65,.285,.042,.86,k,std,.17);box(deli,x,2.405,1.074,.285,.16,.042,k);ell(deli,x,2.33,1.073,.1425,.048,.021,k);}
  box(deli,0,.47,.55,2.96,.94,.78,oak,wood);
  for(let i=0;i<17;i++)box(deli,-1.40+i*.174,.47,.957,.165,.84,.035,i%3?'#9e704a':'#ab7e55',wood);
  box(deli,0,.945,.58,3.08,.10,.92,'#bdbdb0',metal);box(deli,0,.1,.97,2.93,.09,.05,dark,wood);
  const glass=new T.MeshStandardMaterial({color:'#d7eee9',transparent:true,opacity:.13,depthWrite:false,roughness:.19,metalness:.04});
  for(const x of [-1.26,-.08]){box(deli,x,1.20,.78,.027,.42,.42,zinc,metal);}
  box(deli,-.67,1.43,.77,1.27,.051,.49,zinc,metal);box(deli,-.67,1.23,.99,1.20,.34,.022,'#ffffff',glass);
  box(deli,-.67,1.43,.96,1.18,.027,.027,'#ffe8ae',glow);box(deli,-.67,1.04,.76,1.18,.035,.45,'#dfdccb',metal);
  const panko=surface(texture(128,96,(c,w,h)=>{flat(c,w,h,'#cd9650');for(let i=0;i<2600;i++){c.fillStyle=['#b57839','#e8bb72','#ac682f','#deb16b'][i%4];c.fillRect(random()*w,random()*h,1+random()*4,1+random()*2);}}));
  for(let j=0;j<3;j++)for(let i=0;i<5;i++){ell(deli,-1.11+i*.218,1.10,.60+j*.14,.102,.053,.080,['#fff6db','#f7ddbc','#ffe9c5'][(i+j)%3],panko,0,random()*.42);}
  board(deli,-.88,1.00,1.051,.34,.14,sign('コロッケ','120 円','#f4e8c9',red));
  // A ribbed chōchin hangs from the left end of the awning bracket.
  rod(deli,[-1.46,2.39,.78],[-1.46,2.17,.78],.012,ink);const lantern=group(deli,-1.46,1.94,.78,-.63);
  const lanternMat=surface(texture(256,192,(c,w,h)=>{flat(c,w,h,'#bd5036');for(let y=3;y<h;y+=12){c.fillStyle='rgba(77,34,23,.40)';c.fillRect(0,y,w,1);c.fillStyle='rgba(255,195,122,.30)';c.fillRect(0,y+2,w,2);}for(let x of [64,192]){text(c,'ま',x,70,41,'#fff0cc');text(c,'る',x,112,41,'#fff0cc');}}),{emissive:'#8b361d',emissiveIntensity:.23});
  ell(lantern,0,0,0,.146,.245,.146,'#ffffff',lanternMat);for(let s of [-1,1])cyl(lantern,0,s*.227,0,.073,.038,ink);
  for(let i=0;i<9;i++)box(deli,.98,1.005+i*.006,.65,.38,.006,.30,i%2?ivory:'#cfc6a5',std,0,i*.009);
  function worker(g){
    const shirt='#e4d7bd',skin='#c99370',hair='#504137';
    ell(g,0,1.24,0,.236,.36,.16,shirt,std,0,0,-.045);box(g,0,1.17,.13,.31,.38,.035,'#4e665e');
    for(let side of [-1,1])rod(g,[side*.18,1.54,.014],[side*.114,1.33,.145],.023,'#4e665e',std);
    cyl(g,0,1.57,0,.074,.16,skin,std);ell(g,0,1.76,.015,.145,.188,.143,skin);
    ell(g,0,1.82,-.032,.155,.152,.141,hair);ell(g,0,1.89,.008,.167,.082,.158,'#e9dfc7');box(g,0,1.854,.014,.292,.052,.247,ivory,std,0,0,-.06);
    ell(g,-.109,1.76,.072,.040,.065,.04,hair);ell(g,.117,1.755,.063,.033,.052,.034,hair);
    for(let s of [-1,1]){ell(g,s*.056,1.77,.141,.018,.006,.007,hair);rod(g,[s*.046,1.792,.138],[s*.078,1.794,.130],.005,hair,std);}
    ell(g,.004,1.73,.146,.023,.025,.023,skin);rod(g,[-.034,1.69,.139],[.033,1.69,.138],.005,'#91634d',std);
    for(const [a,b,c] of [[[.17,1.46,0],[.36,1.25,.14],[.45,1.34,.41]],[[-.17,1.44,0],[-.31,1.23,.09],[-.20,1.14,.28]]]){rod(g,a,b,.084,shirt,std);ell(g,...b,.080,.078,.076,shirt);rod(g,b,c,.049,skin,std);ell(g,...c,.060,.040,.049,skin);}
    box(g,.46,1.39,.43,.15,.16,.052,'#dbc6a0',std,.20,0,-.20);ell(g,.475,1.463,.45,.065,.037,.04,'#cb8c43');
  }
  worker(group(deli,.19,0,.19,-.61));foot(deli,0,.71,3.34,1.28);pin(deli,'demo',[.26,2.04,.27],[.22,1.77,.34]);
  // A post office card sorter set into a timber kiosk. Prints are miniature
  // editions, not patterned blocks: tide, mountain and citrus woodcuts.
  function printCard(i){return graphic(144,96,(c,w,h)=>{flat(c,w,h,'#f1e6cb');const pal=[['#b4c0ab','#c16e4a','#486a64'],['#d7b89b','#ae5c45','#5d7975'],['#adc2bb','#d09242','#526c56']][i];c.fillStyle=pal[0];c.fillRect(7,7,130,74);c.save();c.beginPath();c.rect(7,7,130,74);c.clip();c.fillStyle=pal[1];c.beginPath();c.arc(i===0?105:36,30,i===2?18:12,0,2*pi);c.fill();c.fillStyle=pal[2];c.beginPath();if(i===1){c.moveTo(0,81);c.lineTo(70,22);c.lineTo(140,80);}else if(i===0){c.moveTo(0,69);c.bezierCurveTo(42,71,41,29,73,42);c.quadraticCurveTo(57,42,60,54);c.quadraticCurveTo(79,72,146,52);c.lineTo(146,84);}else{c.moveTo(0,81);c.quadraticCurveTo(53,32,102,55);c.quadraticCurveTo(120,53,145,30);c.lineTo(145,84);}c.fill();c.restore();text(c,['海','山','庭'][i],125,88,10,'#795c49');});}
  const cards=[0,1,2].map(printCard), rack=group(root,3.54,.11,1.45,-.99,'engineering');
  box(rack,0,-.055,-.32,2.13,.11,1.08,'#928972');
  box(rack,0,1.25,-.39,2.06,2.50,.67,dark,wood);box(rack,0,1.37,-.031,1.90,2.12,.10,'#614b39',wood);
  for(const x of [-1,1])box(rack,x,1.26,.12,.11,2.54,.37,oak,wood);
  board(rack,0,2.33,.17,1.89,.38,sign('旅の絵はがき','P O S T C A R D S','#ddd1b1','#435951'),oak);
  for(let j=0;j<4;j++){
    const y=.54+j*.385;box(rack,0,y,.12,1.94,.048,.34,oak,wood);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.463;box(rack,x-.21,y+.17,.105,.025,.30,.24,dark,wood);
      for(let k=0;k<2;k++)box(rack,x+.01*k,y+.139,.076+k*.025,.37,.24,.018,ivory,std,-.08,0,(k-1)*.04);
      label(rack,x+.01,y+.142,.118,.359,.23,cards[(i+2*j)%3]);}
    box(rack,0,y+.086,.246,1.90,.087,.044,oak,wood);rod(rack,[-.945,y+.167,.268],[.945,y+.167,.268],.009,'#ad996c');
  }
  for(let x of [-.50,.50]){box(rack,x,.263,.13,.93,.30,.12,'#95714f',wood);box(rack,x,.30,.202,.13,.026,.025,'#b9aa7c',metal);}
  const review=group(rack,-.6945,1.47,.187);review.name='Review postcard';review.rotation.z=.045;
  box(review,0,0,0,.368,.248,.012,ivory);label(review,0,0,.007,.36,.24,sign('復習','R E V I E W','#ba5239','#fcf1ce'));
  pin(rack,'engineering',[0,.55,.24],[0,1.42,.15]);foot(rack,0,.1,2.65,1.27);
  // A genuine opening behind the split indigo noren, with a visible writing
  // board, low desk, stool, genkan step and a pair of indoor slippers.
  const door=group(root,3.40,.108,-5.12,-.80,'live');
  box(door,0,.055,-.72,2.83,.11,2.40,'#ad8e61',wood);box(door,0,1.45,-1.85,2.86,2.9,.12,'#d6c7a4');
  for(let s of [-1,1]){box(door,s*1.39,1.48,-.7,.12,2.96,2.42,'#ad966e',wood);box(door,s*1.32,1.5,.48,.15,3,.18,dark,wood);}
  box(door,0,2.91,-.7,2.89,.18,2.44,oak,wood);box(door,0,2.82,.50,2.83,.30,.21,dark,wood);
  board(door,0,2.91,.62,2.60,.37,sign('まちの日本語教室','N E I G H B O R H O O D   L A N G U A G E   R O O M','#dedbc0',ink));
  board(door,0,1.70,-1.72,1.65,.79,sign('おはようございます','きょうの あいさつ','#49675c','#e8e4ca'));
  box(door,0,.85,-1.13,1.46,.087,.64,oak,wood);for(let x of [-.62,.62])for(let z of [-1.36,-.90])box(door,x,.47,z,.065,.75,.065,dark,wood);
  cyl(door,.23,.51,-.61,.24,.08,'#99784e',wood);for(let i=0;i<3;i++){const a=i*pi*2/3;rod(door,[.23+.18*Math.cos(a),.11,-.61+.18*Math.sin(a)],[.23+.13*Math.cos(a),.49,-.61+.13*Math.sin(a)],.025,dark,wood);}
  for(const x of [.72,.92]){ell(door,x,.064,.69,.09,.044,.18,'#826955');ell(door,x,.080,.75,.067,.040,.10,'#c4ac83');}
  rod(door,[-1.48,2.55,.69],[1.48,2.55,.69],.032,oak,wood);
  const curtains=[];const cloth=(s,i)=>graphic(150,198,(c,w,h)=>{const grad=c.createLinearGradient(0,0,w,0);grad.addColorStop(0,'#213c58');grad.addColorStop(.23,'#384e67');grad.addColorStop(.47,'#304962');grad.addColorStop(.85,'#243c56');grad.addColorStop(1,'#334b64');c.fillStyle=grad;c.fillRect(0,0,w,h);for(let j=0;j<h;j+=3){c.fillStyle='rgba(215,202,177,.045)';c.fillRect(0,j,w,1);}c.fillStyle='#b6b5a5';c.fillRect(0,h-12,w,2);text(c,s,w/2,98,72,'#e9e4d0');});
  for(let i=0;i<4;i++){
    const g=group(door,(i-1.5)*.65,2.55,.699);const fabric=new T.PlaneGeometry(.633,.88,10,5), p=fabric.attributes.position;
    for(let j=0;j<p.count;j++){const x=p.getX(j),y=p.getY(j);p.setXYZ(j,x,y-.44,.027*Math.cos(x*25+i)+.042*(.44-y)*Math.sin(i+.5));}fabric.computeVertexNormals();const m=cloth('日本語塾'[i],i);m.side=T.DoubleSide;const mesh=new T.Mesh(fabric,m);g.add(mesh);curtains.push(g);}
  pin(door,'live',[.06,2.68,.59],[.12,2.04,.72]);foot(door,0,.50,3.1,1.2);
  // Receding blade signs, wall-mounted utilities, planters and street furniture.
  const blades=[['茶','TEA','#566f5b'],['本','BOOKS','#84664b'],['花','FLOWERS','#a9624c']].map(([a,b,k])=>graphic(136,230,(c,w,h)=>{flat(c,w,h,k);c.strokeStyle='#ddd0a7';c.strokeRect(7,7,w-14,h-14);text(c,a,68,91,87,'#f2e6cb');text(c,b,68,179,15,'#f2e6cb',sans);}));
  for(let j=0;j<7;j++)for(const s of [-1,1]){
    const z=-5-j*4+(s>0?-2:0);if(s>0&&j===0)continue;
    const g=group(root,s*3.99,0,z);rod(g,[s*.56,3.70,0],[-s*.21,3.7,0],.030,ink);rod(g,[0,3.70,0],[0,3.44,0],.022,ink);board(g,0,3.02,0,.49,.82,blades[(j+(s>0?1:0))%3],steel);
  }
  const leafGeo=new T.SphereGeometry(1,7,5), planters=group(root,0,0,0);
  function plant(x,z,r,h){foot(planters,x,z,r*3,r*2.5);cyl(planters,x,.11+h*.5,z,r,h,'#a47256',std);cyl(planters,x,.11+h-.02,z,r*1.09,.059,'#c38e68',std);cyl(planters,x,.11+h+.009,z,r*.88,.018,'#544734',std);
    for(let k=0;k<10;k++){const a=k*2.40,l=.22+random()*.25,sx=x+Math.cos(a)*r*1.1,sz=z+Math.sin(a)*r*1.1,y=.11+h+l;rod(planters,[x,.11+h,z],[sx,y,sz],.008,'#707958',std);for(let j=0;j<3;j++){const f=.52+j*.19;piece(planters,leafGeo,std,['#61765d','#82926d','#748258'][k%3],x+(sx-x)*f,y-l*(1-f),z+(sz-z)*f,.050,.097,.026,.44,a,(j%2?.72:-.62));}}}
  plant(3.53,-3.13,.22,.34);plant(3.84,-2.72,.17,.26);plant(-3.58,-4.59,.23,.36);
  for(let j=0;j<5;j++)plant((j%2?1:-1)*3.96,-11-j*3.6,.19,.29);
  // A delivery bicycle on its stand and a stack of vented produce boxes.
  const bike=group(root,-3.38,.11,-7.61,.95),ring=new T.TorusGeometry(1,.045,6,30);
  for(const x of [-.56,.56]){
    piece(bike,ring,std,'#414741',x,.35,0,.34,.34,.34);for(let i=0;i<10;i++){const a=i*pi/5;rod(bike,[x,.35,0],[x+.326*Math.cos(a),.35+.326*Math.sin(a),0],.004,zinc);}
  }
  for(const [a,b] of [[[-.56,.35,0],[-.16,.77,0]],[[-.56,.35,0],[-.03,.36,0]],[[-.03,.36,0],[-.16,.77,0]],[[-.03,.36,0],[.37,.71,0]],[[-.16,.73,0],[.33,.63,0]],[[.56,.35,0],[.34,.87,0]]])rod(bike,a,b,.023,'#687e72');
  rod(bike,[-.16,.76,0],[-.18,.86,0],.018,zinc);ell(bike,-.19,.88,0,.115,.035,.077,dark);rod(bike,[.34,.85,0],[.27,.95,0],.016,zinc);rod(bike,[.27,.95,-.185],[.27,.95,.185],.018,zinc);rod(bike,[-.03,.36,0],[-.09,.006,.17],.013,steel);
  for(let z of [-.13,.13])for(let y of [.80,.86,.93])rod(bike,[.43,y,z],[.76,y,z],.009,zinc);for(let x of [.43,.76])for(let z of [-.13,.13])rod(bike,[x,.76,z],[x,.94,z],.01,zinc);for(let x of [.43,.76])rod(bike,[x,.94,-.13],[x,.94,.13],.01,zinc);
  for(let j=0;j<3;j++){const bin=group(root,-3.58,.11+j*.225,-10.45,j*.055);for(const z of [-.22,.22])for(let k=0;k<3;k++)box(bin,0,.038+k*.070,z,.72,.047,.036,'#91845a');for(const x of [-.34,.34])box(bin,x,.11,0,.042,.22,.45,'#827858');if(j===2)for(let i=0;i<8;i++)ell(bin,(i%4-1.5)*.154,.166,((i>>2)-.5)*.19,.081,.073,.074,'#cb8c46');}
  // At the open end of the arcade, sunlit townhouses and trees, not a blank wall.
  box(root,0,-.10,-43,38,.16,11,'#a5a496');box(root,0,.03,-41.1,36,.15,1.45,'#b8b4a2');
  const shopfront=graphic(384,192,(c,w,h)=>{flat(c,w,h,'#a79278');c.fillStyle='#5b7372';c.fillRect(7,7,w-14,h-24);for(let x=12;x<w;x+=47){c.fillStyle='#ac9b7e';c.fillRect(x,7,4,h-24);}c.fillStyle='#8c816c';c.fillRect(8,54,w-16,5);c.fillRect(8,143,w-16,5);});
  for(let j=0;j<6;j++){const x=-12+j*4.3,z=-41.13-j%2;box(root,x,2.28,z,3.66,.11,.83,j%2?'#799792':'#bd8671',std,.17);piece(root,plane,shopfront,'#ffffff',x,1.15,z+.015,3.17,2.03,1);}
  for(let j=0;j<6;j++){const x=-12+j*4.3,h=3.6+random()*3;box(root,x,h/2,-43-j%2,4.1,h,3.6,['#d3bca2','#c3c8b6','#d7c8a6'][j%3]);box(root,x,h,-43-j%2,4.35,.20,3.93,steel);for(let k=0;k<3;k++)box(root,x-.99+k,2.69,-41.14-j%2,.64,1.05,.05,'#829992');}
  for(let j=0;j<3;j++){const x=-7.2+j*5.8;box(root,x,1.5,-40,.19,3,.18,'#756f5c');for(let k=0;k<19;k++){const a=random()*2*pi,rr=Math.sqrt(random())*1.21,sx=x+rr*Math.cos(a),sz=-40+rr*Math.sin(a),sy=2.98+random()*.85-.31*rr;ell(root,sx,sy,sz,.55+random()*.3,.4+random()*.34,.55,['#849770','#95a77c','#789076'][k%3]);if(k%4===0)rod(root,[x,1.89,-40],[sx,sy,sz],.065,'#796c58',wood);}}
  for(const x of [-5,3.9]){cyl(root,x,3.7,-38,.085,7.4,'#9b9789');box(root,x,6.85,-38,1.13,.09,.1,steel);}
  for(let k=0;k<3;k++)for(let i=0;i<6;i++){const x=-5+i*1.483+k*.34-.34;rod(root,[x,6.83-.42*Math.sin(i*pi/6),-38],[x+1.483,6.83-.42*Math.sin((i+1)*pi/6),-38],.018,steel);}
  for(const {g,geo,mat,matrices,colors} of batches.values()){
    const mesh=new T.InstancedMesh(geo,mat,matrices.length);matrices.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,colors[i]);});
    for(let owner=g;owner;owner=owner.parent){if(owner.userData.destination){mesh.userData.destination=owner.userData.destination;break;}}
    g.add(mesh);
  }
  const eyeZ=Math.max(8.7,Math.min(24,3.38/(Math.tan(23*pi/180)*aspect)+2.3));
  return {eye:[.04,1.74,eyeZ],aim:[0,1.96,-4],anchors,targets,
    update(time,state={}){review.position.x=state.step===1?.6945:-.6945;for(let i=0;i<curtains.length;i++)curtains[i].rotation.x=.021*Math.sin(time*.94+i*.69)+.014*Math.sin(time*.57+i*.3);}};
};
})();
