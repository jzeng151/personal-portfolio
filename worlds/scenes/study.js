// The high pass • a circular reading room, high above the lights of a lake.
// Reuse the site's joinery, flexible book binding and tuning dial.
(() => {
// Paint the two busiest surfaces while the engine downloads. Only the source
// canvases survive a visit; every room owns and disposes its GPU textures.
function paint(w,h,draw) {
  const canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  draw(canvas.getContext('2d',{willReadFrequently:true}),w,h);
  return canvas;
}
function random(seed) {
  const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  next.state=()=>seed;
  return next;
}
const rand=random(58327);
const boards=paint(256,96,(c,w,h)=>{
  c.fillStyle = '#dfd6c8'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 520; i++) {
    const x = rand() * w - 55, y = rand() * h, l = 5 + rand() ** 2 * 140;
    c.strokeStyle = rand() < .5 ? 'rgba(59,32,17,.15)' : 'rgba(255,249,224,.37)';
    c.lineWidth = .3 + rand(); c.beginPath(); c.moveTo(x, y);
    c.bezierCurveTo(x + l * .4, y - 2, x + l * .6, y + 2, x + l, y); c.stroke();
  }
});
const wall=paint(224,224,c=>{
  c.fillStyle='#f6f8ff';c.fillRect(0,0,224,224);
  c.fillStyle='rgb(46,40,56)';
  for(let i=0;i<9700;i++) {
    c.globalAlpha=rand()*.19;
    c.fillRect(rand()*224,rand()*224,1+rand()*2,rand()*1.4);
  }
});
const roomSeed=rand.state();

window.NightVisits.buildStudy = function buildStudy(T,scene,{aspect=1.6,images}) {
  const tall = aspect < 1.02, short = innerHeight < 530;
  const pi = Math.PI, tau = 2 * pi;
  const root = new T.Group();
  root.name = 'Night surveyor’s loft';
  const rand = random(roomSeed);
  const v = a => new T.Vector3(...a);
  const anchors = {}, targets = {};
  const birch = '#b17a4e', oak = '#885333', walnut = '#513124', beam = '#654631';
  const brass = '#cd9f56', aged = '#957042', iron = '#33393a', teal = '#385b59';
  const vellum = '#e7cfaa', gilt = '#ba9862';

  function mapped(canvas) {
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }
  const painted = (...args) => mapped(paint(...args));
  const grain = mapped(boards);
  // An unpainted surface can use the same shader as a painted one: white
  // multiplies the original tint and emission by one.
  const white = painted(1,1,c=>{c.fillStyle='#fff';c.fillRect(0,0,1,1);});
  const surface = options => new T.MeshStandardMaterial({map:white,emissiveMap:white,...options});
  const wood = surface({ map: grain, roughness: .78 });
  const matte = surface({ roughness: .91 });
  const metal = surface({ metalness: .48, roughness: .34 });
  const lampSilk = surface({ emissive: '#f3a458', emissiveIntensity: .76, side: T.DoubleSide });
  const lit = new T.MeshBasicMaterial({map:white});
  const cube = new T.BoxGeometry(), tube = new T.CylinderGeometry(1, 1, 1, 24);
  const ball = new T.SphereGeometry(1, 20, 12), plane = new T.PlaneGeometry();
  const groups = new Map(), dummy = new T.Object3D(), tints = new Map();
  function space(parent, x, y, z, yaw = 0, destination) {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = yaw;
    if (destination) g.userData.destination = destination;
    parent.add(g); return g;
  }
  // Batch within a pickable object, never across one: even a brass rivet raycasts
  // through the same destination group as the cabinet it belongs to.
  function part(g, geo, mat, tint, pos, scale, rot = [0, 0, 0]) {
    let owner = g;
    while (owner !== root && !owner.userData.destination) owner = owner.parent;
    g.updateWorldMatrix(true, false);
    dummy.position.set(...pos); dummy.scale.set(...scale); dummy.rotation.set(...rot); dummy.updateMatrix();
    const matrix = owner.matrixWorld.clone().invert().multiply(g.matrixWorld).multiply(dummy.matrix);
    const key = `${owner.id}/${geo.id}/${mat.id}`;
    if (!groups.has(key)) groups.set(key, { owner, geo, mat, pieces: [] });
    if (!tints.has(tint)) tints.set(tint,new T.Color(tint));
    groups.get(key).pieces.push([matrix,tints.get(tint)]);
  }
  const box = (g, x, y, z, w, h, d, tint, mat = wood, rot) => part(g, cube, mat, tint, [x, y, z], [w, h, d], rot);
  const cyl = (g, x, y, z, r, h, tint, mat = metal, rot) => part(g, tube, mat, tint, [x, y, z], [r, h, r], rot);
  const oval = (g, x, y, z, a, b, c, tint, mat = matte) => part(g, ball, mat, tint, [x, y, z], [a, b, c]);
  function rail(g, a, b, width, depth, tint, mat = wood, round = false) {
    const axis = v(b).sub(v(a)), mid = v(a).lerp(v(b), .5);
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.clone().normalize());
    const e = new T.Euler().setFromQuaternion(q);
    part(g, round ? tube : cube, mat, tint, mid.toArray(), [width, axis.length(), depth], [e.x, e.y, e.z]);
  }
  function point(g, x, y, z, color, intensity, reach) {
    const light = new T.PointLight(color, intensity, reach, 2);
    light.position.set(x, y, z); g.add(light);
  }
  function pin(key, g, offset, focus) {
    g.updateWorldMatrix(true, false); anchors[key] = v(offset).applyMatrix4(g.matrixWorld).toArray();
    targets[key] = v(focus).applyMatrix4(g.matrixWorld).toArray();
  }
  const back=-2.65, wx=0, center=tall?3.30:3.16, R=tall?2.05:2.29, rad=tall?1.70:2.36;
  const indigo='#173547', blue='#104253', red='#863c32', gold='#ffce80', ebony='#261d23', trim='#542e20';
  const met=painted(256,256,(c,w,h)=>{let a=c.createLinearGradient(0,0,0,h);for(const [t,hue] of [[0,'#b6caef'],[.16,'#fff7fa'],[.26,'#a3b7da'],[.32,'#3b364f'],[.46,'#271929'],[.51,'#ffce86'],[.57,'#412528'],[.84,'#613535'],[1,'#fff5bd']])a.addColorStop(t,hue);c.fillStyle=a;c.fillRect(0,0,w,h);for(const k of [26,167,229]){c.fillStyle='#fff9dfab';c.fillRect(k,17,12,182);c.fillStyle='#38283588';c.fillRect(k+13,10,8,175)}});
  const brassware=new T.MeshMatcapMaterial({matcap:met}), lit2=new T.MeshBasicMaterial({side:T.DoubleSide});
  const TINY=1e-3;
  const torus=(g,x,y,z,r,t,col=brass,rot=[0,0,0],m=brassware,arc=tau)=>part(g,new T.TorusGeometry(r,t,7,80,arc),m,col,[x,y,z],[1,1,1],rot);
  const soft=painted(128,128,(c)=>{const a=c.createRadialGradient(64,64,0,64,64,64);for(const [t,val] of [[0,1],[.09,.72],[.2,.33],[.38,.13],[.65,.044],[1,0]])a.addColorStop(t,'rgba(255,255,255,'+val+')');c.fillStyle=a;c.fillRect(0,0,128,128)});
  function glow(g,x,y,z,s,color,opacity){const sp=new T.Sprite(new T.SpriteMaterial({map:soft,color,opacity,depthTest:true,blending:T.AdditiveBlending,depthWrite:false}));sp.position.set(x,y,z);sp.scale.set(s,s,1);sp.raycast=()=>{};g.add(sp);return sp}
  function bulge(g,x,y,z,profile,col,material=brassware){part(g,new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),32),material,col,[x,y,z],[1,1,1])}
  const tex=name=>{const img=images[name],t=new T.Texture(img);t.needsUpdate=true;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
  const outer=space(root,0,center,back);const shape=new T.Shape();shape.moveTo(-9,-4);shape.lineTo(9,-4);shape.lineTo(9,5.5);shape.lineTo(-9,5.5);shape.closePath();const hole=new T.Path();hole.absarc(0,0,R,0,tau,true);shape.holes.push(hole);
  const plaster=mapped(wall);plaster.wrapS=plaster.wrapT=T.RepeatWrapping;
  part(outer,new T.ShapeGeometry(shape,84),surface({map:plaster}),indigo,[0,0,0],[1,1,1]);
  const nightView=new T.MeshBasicMaterial({map:tex('pass')});const hh=tall?7.1:8.3;
  part(root,plane,nightView,'#ffffff',[0,center+.28,-6.39],[hh*2304/1408,hh,1]);
  for(const side of [-1,1]){
    const slope=.45;
    for(let i=0;i<28;i++){let x=(i+.5)*.32;box(root,side*x,6.27-slope*x,2.8,.346,.11,11.5,i%3?'#684035':'#745042',wood,[0,0,-side*Math.atan(slope)])}
    for(const z of [back+.14,-.5,1.6,3.6,5.5,7.6]){rail(root,[side*7,2.99,z],[0,6.14,z],.24,.28,walnut);rail(root,[side*7,2.87,z],[0,6.02,z],.034,.31,birch);box(root,side*6,1.69,z,.24,3.45,.28,walnut)}
    box(root,6.15*side,1.66,2.8,.1,3.8,12,indigo);for(let j=0;j<24;j++)box(root,side*(.158+j*.319),.394,back+.06,.31,.796,.09,blue);
    for(const [dy,sz,d,col]of[[.78,.122,.17,walnut],[.87,.03,.19,brass],[.135,.27,.19,walnut]])box(root,side*3.5,dy,back+.1,7,sz,d,col);
  }
  // Cross-cut two boards without restarting the grain. Keep the same top
  // elevation and UVs all the way across the room, including the cut ends.
  const first=tall?19:6,half=tall?.414:.354;
  const hatch=space(root,tall?.28:-.26,-.005,back+(first+.5)*.33,0,'hatch');
  hatch.name='Floor hatch';
  function board(left,right,name){
    const geo=cube.clone(),uv=geo.attributes.uv;
    geo.name=name;
    for(let i=0;i<uv.count;i++)uv.setX(i,(left+7+(right-left)*uv.getX(i))/14);
    return geo;
  }
  const start=hatch.position.x-half,end=hatch.position.x+half;
  const lift=board(start,end,'Lift boards');
  const left=board(-7,start-.011,'Left boards'),right=board(end+.011,7,'Right boards');
  for(let j=0;j<39;j++){
    const tone=j%2?oak:walnut,z=back+j*.33;
    if(j!==first && j!==first+1){box(root,0,-.065,z,14,.12,.326,tone);continue;}
    part(root,left,wood,tone,[(start-.011-7)/2,-.065,z],[7+start-.011,.12,.326]);
    part(root,right,wood,tone,[(7+end+.011)/2,-.065,z],[7-end-.011,.12,.326]);
    const side=j===first?-1:1;
    part(hatch,lift,wood,tone,[0,-.06,side*.159],[2*half,.12,.314]);
  }
  // Dark reveals, two inset strap hinges, and a folding ring in a brass cup.
  box(hatch,0,-.022,0,2*half+.02,.026,.658,'#180f0e',matte);
  for(const s of [-1,1]){
    const x=s*half*.66;
    box(hatch,x,.004,-.296,.073,.009,.182,aged,brassware);
    cyl(hatch,x,.014,-.327,.013,.091,gold,brassware,[0,0,pi/2]);
    for(const z of [-.36,-.249])cyl(hatch,x,.01,z,.01,.005,gold,metal);
  }
  cyl(hatch,0,.003,.13,.105,.008,aged,brassware);
  cyl(hatch,0,.008,.13,.089,.004,'#311c16',matte);
  torus(hatch,0,.025,.128,.065,.012,gold,[-pi/2+.16,0,0]);
  cyl(hatch,0,.017,.062,.016,.075,brass,brassware,[0,0,pi/2]);
  pin('hatch',hatch,[0,0,-.305],[0,0,.13]);

  // Light escapes only along the lip, never around the entire outline.
  const spill=painted(256,64,(c,w,h)=>{
    const wash=c.createLinearGradient(0,0,0,h);
    for(const [offset,tint] of [[0,'#ff943000'],[.44,'#ff9a3844'],[.48,'#ffbc5caf'],
      [.49,'#ffe6a1'],[.54,'#ffd284'],[.567,'#ffc25477'],[1,'#ff8a2200']])wash.addColorStop(offset,tint);
    c.fillStyle=wash;c.fillRect(0,0,w,h);
    c.globalCompositeOperation='destination-in';
    const ends=c.createLinearGradient(0,0,w,0);
    for(const [offset,tint] of [[0,'#fff0'],[.18,'#fff'],[.8,'#fff'],[1,'#fff0']])ends.addColorStop(offset,tint);
    c.fillStyle=ends;c.fillRect(0,0,w,h);
  });
  const lightLeak=new T.MeshBasicMaterial({map:spill,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  part(hatch,plane,lightLeak,'#ffffff',[0,.003,.323],[half*2,.32,1],[-pi/2,0,0]);
  lightLeak.visible=false;
  const windowBody=new T.CylinderGeometry(R,R,.24,110,1,true);part(outer,windowBody,surface({side:T.DoubleSide}),'#704333',[0,0,-.1],[1,1,1],[pi/2,0,0]);
  for(const [r,t,z,col,m]of[[R+.096,.145,0,walnut,wood],[R+.23,.038,.08,birch,wood],[R+.195,.014,.119,brass,brassware],[R+.018,.032,.101,gold,brassware],[R-.073,.016,.007,'#9d7955',brassware],[R-.27,.014,0,'#5e3932',wood]])torus(outer,0,0,z,r,t,col,[0,0,0],m);
  const angle=(a,r,z=.078)=>[Math.sin(a)*r,Math.cos(a)*r,z];
  for(let j=0;j<120;j++){const a=tau*j/120,major=j%10===0;rail(outer,angle(a,R-.065),angle(a,R-(major?.27:j%5?.104:.17)),major?.024:.013,.018,major?gold:'#ddac6a',brassware);if(major){const q=angle(a,R+.103,.157);oval(outer,...q,.041,.041,.04,brass,brassware);const [u,vv]=angle(a,R-.26);box(outer,u,vv,.03,.082,.082,.031,gold,brassware,[0,0,pi/4-a])}}
  for(const side of [-1,1]){const px=R*.69*side,py=R*Math.sqrt(1-.69**2);box(outer,px,0,-.018,.066,2*py,.10,walnut);for(const sy of [-1,1]){const lo=R*.45,hi=R*.89;rail(outer,[px,sy*lo,0],[hi*side,sy*lo,0],.049,.065,walnut);box(outer,px,sy*lo,.035,.107,.117,.054,brass,brassware)}}
    const stain = painted(64, 64, (c) => {
    const grad = c.createRadialGradient(32, 32, 2, 32, 32, 31);
    grad.addColorStop(0, 'rgba(28,16,16,.55)'); grad.addColorStop(.59, 'rgba(28,16,16,.27)');
    grad.addColorStop(1, 'rgba(28,16,16,0)'); c.fillStyle = grad; c.fillRect(0, 0, 64, 64);
  });
  const shade = new T.MeshBasicMaterial({ map: stain, transparent: true, depthWrite: false });
  const shadow = (g, x, y, z, w, d) => part(g, plane, shade, '#ffffff', [x, y, z], [w, d, 1], [-pi / 2, 0, 0]);

  function desk(g, w, d, h, drawers = 2) {
    shadow(g, 0, .01, .03, w + .8, d + .75);
    box(g, 0, h - .085, 0, w - .08, .13, d - .07, walnut);
    box(g, 0, h - .038, 0, w, .076, d, birch);
    box(g, 0, h - .2, 0, w - .15, .23, d - .13, walnut);
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      const inset = w > 3 ? .081 : .13;
      const x = s * (w / 2 - inset), z = t * (d / 2 - .13);
      box(g, x, h / 2 - .04, z, .125, h - .08, .125, oak);
      box(g, x, .08, z, .14, .08, .14, aged, metal);
    }
    for (let i = 0; i < drawers; i++) {
      const dw = (w - .32) / drawers, x = (i + .5 - drawers / 2) * dw;
      box(g, x, h - .195, d / 2 - .043, dw - .025, .175, .063, oak);
      oval(g, x, h - .19, d / 2 + .015, .058, .027, .028, brass, metal);
    }
  }
  // Floor-to-rafter library alcoves. Quarter-bound volumes, reading lights and trailing vines.
  // Each blade starts at its stem. A folded spine, curled tip and slightly
  // uneven edges catch the desk light even when seen from the side.
  function blade(kind,widths,bend,fold){
    const rows=widths.length-1,geo=new T.PlaneGeometry(1,1,6,rows);
    geo.name='Leaf: '+kind;
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const j=rows-Math.floor(i/7),t=j/rows,u=2*p.getX(i),edge=Math.abs(u);
      const x=u*widths[j]*(1+.08*Math.sin(8*t+u))+.046*t*t;
      const lobe=kind==='pothos'?.36*edge*edge*Math.sin(pi*t)**.55*(1-t)**3:0;
      const z=bend*t*t+Math.sin(pi*t)*(.12-fold*edge+.08*u*Math.sin(5*t));
      p.setXYZ(i,x,t-lobe,z);
    }
    geo.computeVertexNormals();
    return geo;
  }
  const heart=blade('pothos',[.012,.25,.368,.416,.418,.388,.335,.267,.19,.106,.054,.022,.002],.18,.125);
  const pinna=blade('fern',[.009,.125,.166,.155,.128,.079,.036,.002],.12,.10);
  const lance=blade('prayer plant',[.016,.152,.22,.26,.268,.254,.226,.19,.14,.08,.002],.25,.15);
  function veins(striped){
    const map=painted(128,256,(c,w,h)=>{
      const color=c.createLinearGradient(0,h,0,0);
      color.addColorStop(0,'#96aa93');color.addColorStop(.55,'#e8f3d8');color.addColorStop(1,'#fffcd8');
      c.fillStyle=color;c.fillRect(0,0,w,h);
      c.fillStyle='#0943423b';c.fillRect(0,0,w/2,h);
      for(const side of [-1,1])for(let j=0;j<8;j++){
        const y=246-30*j+side*3+4*Math.sin(j*2+side);
        if(striped){
          const tip=64+side*(49+6*Math.sin(j*3.7+side));
          c.beginPath();c.moveTo(64+side*5,y);
          c.bezierCurveTo(64+side*9,y-14,tip,y-31,tip,y-47);
          c.quadraticCurveTo(tip,y-15,64+side*5,y+6);
          c.fillStyle='#0640348a';c.fill();
        }
        c.beginPath();c.moveTo(64,y);c.quadraticCurveTo(64+side*32,y-12,64+side*63,y-59);
        c.lineWidth=striped?1.6:2.7;c.strokeStyle=striped?'#ffe19572':'#fffbc29a';c.stroke();
      }
      c.fillStyle=striped?'#ffcb99':'#fff9b9d0';c.fillRect(61.5,0,5,h);
      c.fillStyle='#fff5ae55';c.fillRect(0,0,3,h);c.fillRect(w-3,0,3,h);
    });
    return surface({map,side:T.DoubleSide,roughness:.72,emissive:'#06211a',emissiveIntensity:.6});
  }
  const leafMat=veins(false),stripedMat=veins(true);
  function pot(g,x,y,z,s,species='pothos'){
    const urn=space(g,x,y,z);urn.scale.setScalar(s);
    bulge(urn,0,0,0,[[.121,0],[.16,.03],[.188,.23],[.161,.28],[.19,.3],[.19,.32],[.147,.32]],blue,matte);
    cyl(urn,0,.28,0,.175,.018,brass,brassware);cyl(urn,0,.31,0,.17,.01,'#30211d',matte);
    shadow(urn,0,.008,0,.57,.52);
    // Reserve the existing random sequence per pot so new growth never
    // rearranges the books on the next shelf or the ink on the desk.
    const samples=Array.from({length:15*(2+8*4)},rand);
    let n=0;
    const vary=()=>samples[n++%samples.length];
    const stem=(a,b,r=.005)=>rail(urn,a,b,r,r,'#58743b',matte,true);
    const greens=['#6bb46c','#399965','#91bf68','#26836a','#57ae6f','#a9c866'];
    function leaf(geo,base,dir,len,roll,tone){
      const axis=v(dir).normalize(),across=axis.clone().cross(v([0,0,1])).normalize();
      across.applyAxisAngle(axis,roll);
      const frame=new T.Matrix4().makeBasis(across,axis,across.clone().cross(axis));
      const rotation=new T.Euler().setFromRotationMatrix(frame);
      part(urn,geo,geo===lance?stripedMat:leafMat,tone,base,[len,len,len],[rotation.x,rotation.y,rotation.z]);
    }
    const phase=vary()*tau;
    if(species==='fern'){
      // Taper the pairs of leaflets as each frond unrolls over the rim.
      for(let i=0;i<10;i++){
        const a=phase+i*2.4,dx=Math.cos(a),dz=Math.sin(a),reach=.31+.22*vary();
        const lift=i<3?.68:.47+.15*vary(),fall=i<3?.16:.45+.17*vary();
        let last=[.042*dx,.312,.042*dz];
        for(let j=1;j<=10;j++){
          const t=j/10,r=.042+reach*t**1.45;
          const b=[dx*r,.313+lift*(2*t-t*t)-fall*t*t,dz*r];
          stem(last,b,.006-.003*t);last=b;
          if(j<2)continue;
          const length=(.058+.132*Math.sin(pi*t))*(.88+.23*vary());
          for(const side of [-1,1]){
            const dir=[dx*.6-side*dz,.32+lift*(1-t)-fall*t+side*.21,dz*.6+side*dx];
            leaf(pinna,b,dir,length,side*.37,greens[(i+(j>7?2:0))%greens.length]);
          }
        }
      }
      return;
    }
    const upright=species==='prayer';
    for(let i=0;i<(upright?15:12);i++){
      const a=phase+2.4*i,dx=Math.cos(a),dz=Math.sin(a),spread=i/15;
      const h=(upright?.47:.22)+vary()*.12-spread*.14,r=.06+spread*.24;
      const b=[r*dx,.32+h,r*dz];
      stem([.07*dx,.306,.07*dz],b,upright?.009:.006);
      const dir=[dx*(.45+spread),.93-spread*(upright?1.23:2.7),dz*.57+.15];
      const length=upright?.42+.21*vary():.215+.105*vary();
      leaf(upright?lance:heart,b,dir,length,(vary()-.5)*1.65,greens[i%greens.length]);
    }
    if(upright)return;
    // Pothos spills forward over the shelf before dropping, with each
    // heart attached to its own short stalk, alternating down the vine.
    for(let i=0;i<4;i++){
      const side=i%2?1:-1,reach=side*(i<2?.12:.30),fall=.59+.52*vary();
      let last=[reach*.23,.312,.06];
      for(let j=1;j<=10;j++){
        const t=j/10,u=Math.min(1,t*3.5);
        const b=[reach*u+.048*Math.sin(t*7+i),.32+.14*Math.sin(pi*u)-fall*t*t,.07+.32*u+.052*Math.sin(i+4*t)];
        stem(last,b);last=b;
        if(j<2)continue;
        const sign=j%2?1:-1,petiole=[b[0]+sign*.042,b[1]+.012,b[2]+.048];
        stem(b,petiole,.004);
        leaf(heart,petiole,[sign*(.38+vary()*.8),-.8,.18],(.24-.09*t)*(.8+.33*vary()),(vary()-.5)*1.23,greens[~~(vary()*greens.length)]);
      }
    }
  }
  function pile(g,x,y,z,amount,size=1){const stack=space(g,x,y,z);stack.scale.setScalar(size);for(let j=0;j<amount;j++){const book=space(stack,.035*rand(),j*.105,z*0,rand()*.34-.17);let col=[red,blue,walnut,'#8e673e'][j%4];box(book,0,.052,0,.59,.071,.39,vellum,matte);for(let l of [.012,.093])box(book,0,l,0,.62,.018,.42,col);box(book,0,.05,-.202,.62,.083,.029,col)}}
  function pendent(g,x,y,z,s){const a=space(g,x,y,z);a.scale.setScalar(s);cyl(a,0,1.8,0,.009,3.6,ebony);cyl(a,0,.11,0,.054,.19,aged,brassware);bulge(a,0,0,0,[[.09,.03],[.09,.09],[.055,.155]],brass);oval(a,0,-.068,0,.067,.106,.067,'#fff4c2',lit);glow(a,0,-.06,.08,1.54,'#ff943e',.84);glow(a,0,-.06,.075,.52,'#ffbc61',.88)}
  const bookcolors=['#314658','#133844','#514355','#a2543b','#854332','#3c6861','#574237','#b98c56','#815746'];
  // Both alcoves and the portrait bookstand open the same shelf. Give them
  // one picking/batching root so matching foliage can share a single draw.
  const library=space(root,0,0,0,0,'library');
  function projectBooks(shelf,x,y,z,scale){
    const row=space(shelf,x,y,z);
    row.scale.setScalar(scale);
    // Cloth and stamps from the five covers, without loading the reader.
    const bindings=[
      ['#268579',.558,'M6 26l7-2L32 5l-4-4-19 19-3 6Zm5-8 5 5M6 30h23M4 6h5v5H4zM23 17h5v5h-5z'],
      ['#325791',.626,'M16 30V13C8 13 5 9 4 3c7 0 12 3 12 10Zm0 7Q16 7 29 7q0 12-13 13ZM4 29q12-12 24 0M2 24q3-4 7-5m14 0q4 1 7 5'],
      ['#b3532f',.59,'M1 29h30M4 29V14h7v15m0-19h3V6h6v4h3v19m-6-23V1m-6 9v4m12 2h5v13m-13-15h4m-4 4h4m-4 4h4m-12-3h1m-1 4h1'],
      ['#9c3752',.52,'M16 0v5M9 5h14v3H9zm0 18h14v3H9zM9 8c-8 2-8 13 0 15m14-15c8 2 8 13 0 15M5 12h22M4 16h24M5 20h22M16 26v6m-3-4v3m6-3v3'],
      ['#635084',.609,'M3 6q7-3 13 2 6-5 13-2v20q-7-3-13 2-6-5-13-2ZM16 8v20M7 12l5 1m-5 4 5 1m8-5 5-1m-5 6 5-1'],
    ];
    const spine=new T.PlaneGeometry(1,1,12,1);
    spine.name='Project spine';
    const p=spine.attributes.position;
    for(let i=0;i<p.count;i++)p.setZ(i,1-(2*p.getX(i))**2);
    spine.computeVertexNormals();
    bindings.forEach(([color,h,stamp],index)=>{
      const book=space(row,(index-2)*.204,0,[0,-.021,.003,-.01,-.026][index]);
      box(book,0,h/2,-.175,.17,h-.022,.319,vellum,matte);
      for(const side of [-1,1])box(book,side*.091,h/2,-.17,.016,h,.346,color,matte);
      const map=painted(96,288,(c,w,d)=>{
        c.fillStyle=color;c.fillRect(0,0,w,d);
        for(let k=0;k<d;k+=3){c.fillStyle='#1d0d151b';c.fillRect(0,k,w,1);}
        c.fillStyle=c.strokeStyle='#ffdf91';
        for(const line of [12,36,244,267])c.fillRect(0,line,w,5);
        c.lineWidth=2;c.strokeRect(11,47,w-22,185);
        c.textAlign='center';c.font='bold 27px Georgia';c.fillText(['I','II','III','IV','V'][index],48,208);
        c.translate(20,76);c.scale(1.75,1.75);c.lineWidth=2.8;c.stroke(new Path2D(stamp));
      });
      const leather=surface({map,emissiveMap:map,emissive:'#ffffff',emissiveIntensity:.34,roughness:.67});
      leather.userData.volume=['planet','soilsense','popengine','renshuu','betwixt'][index];
      part(book,spine,leather,'#ffffff',[0,h/2,.004],[.198,h,.026]);
    });
    shadow(row,0,.002,-.11,1.38,.48);
    pin('library',row,[0,-.014,.055],[0,.27,0]);
  }
  if(tall){
    // A short book trolley beside the writing desk, clear of all four legs.
    const stand=space(library,-.938,0,2.8,.09);
    box(stand,0,.332,0,.819,.166,.39,walnut);
    box(stand,0,.389,0,.842,.052,.405,birch);
    box(stand,0,.373,.208,.837,.013,.014,gold,brassware);
    box(stand,0,.163,0,.798,.24,.35,oak);
    box(stand,0,.042,0,.833,.084,.389,walnut);
    for(const side of [-1,1]){
      box(stand,side*.392,.603,0,.045,.376,.38,oak);
      box(stand,side*.392,.792,0,.05,.014,.394,brass,brassware);
    }
    shadow(stand,0,.002,0,1.26,.89);
    projectBooks(stand,0,.415,.155,.706);
  }
  for(const s of [-1,1]){
    const shelf=space(library,s*(R+1.86),0,back+.37,-s*.075);
    for(const k of [-1,1])box(shelf,1.275*k,1.84,0,.135,3.72,.53,walnut);
    box(shelf,0,1.8,-.237,2.65,3.6,.11,ebony);
    for(let j=0;j<5;j++){
      const height=.54+.731*j;
      box(shelf,0,height,0,2.72,.085,.545,oak);
      box(shelf,0,height-.048,.267,2.62,.056,.044,walnut);
      box(shelf,0,height+.025,.279,2.68,.013,.015,brass,brassware);
      const featured=!tall && s>0 && j===3;
      if(featured)projectBooks(shelf,-.47,height+.0425,.218,1);
      let x=featured?.68:-1.185;
      while(x<1.1){const w=.073+.104*rand(),h=.32+.32*rand(),z=rand()*.044+.06,col=bookcolors[~~(rand()*bookcolors.length)];if((s>0&&j===3&&x<-.45)||(s<0&&j===4&&x>.16)){x+=w+.015;continue}let book=space(shelf,x+w/2,height+.043,z);box(book,0,h/2,0,w,h,.274,col,matte);box(book,0,h/2,.14,w*.91,h,.028,col,wood);for(const y of [.068,.126,.84,.897])box(book,0,h*y,.157,w*.94,.008,.007,brass,brassware);if(rand()<.79)for(let line=0;line<3;line++)box(book,0,h*(.61-.047*line),.158,w*(.39+.34*rand()),.009,.006,'#d1ae73',matte);x+=w+.013}
    }
    pot(shelf,s<0?.64:tall?-.9:.39,s<0?3.52:2.78,.135,s<0?1.24:.78);
    for(const j of [1,2,3,4])for(const t of [-1,1])cyl(shelf,t*1.27,.65+j*.73,.276,.032,.027,brass,brassware,[pi/2,0,0]);
    pendent(root,s*(R+.3),3.13,back+1.26,1.13);pendent(root,s*(R+.61),3.45,back+1.26,.77);point(root,s*(R+.345),2.94,back+1.37,'#ffab58',4.1,3.3);
    let h=space(root,s*(R+.36),0,back+.3);box(h,0,1.18,.2,.48,.1,.62,oak);pot(h,0,1.23,.27,1.13,'fern');
    const post=space(root,s*3.79,0,-.38);box(post,0,2.13,0,.21,4.25,.24,walnut);rail(post,[0,3.18,0],[-s*.82,4.53,0],.1,.19,birch);for(let j=0;j<5;j++)cyl(post,0,2.51+.052*j,0,.173,.021,brass,brassware);
  }
  // The equatorial refractor. Every bolt belongs to the same project destination.
  const X=tall?-.46:-.83,Z=back+1.42,K=tall?.81:1,cY=tall?3.04:2.65;
  const scope=space(root,X,0,Z,0,'explore');scope.scale.setScalar(K);
  for(const a of [tall?.32:.035,2.34,4.44]){const foot=(y,dx=0)=>[(.14+(1-y/(cY-.4))*.64)*Math.sin(a)+dx*Math.cos(a),y,(.14+(1-y/(cY-.4))*.64)*Math.cos(a)-dx*Math.sin(a)];for(const sign of [-1,1])rail(scope,foot(.37,.038*sign),foot(cY-.38,.061*sign),.067,.095,oak);rail(scope,foot(0),foot(1.27),.061,.058,birch);for(const j of [.10,.41,1.36,cY-.46])rail(scope,foot(j),foot(j+.084),.18,.118,aged,brassware);rail(scope,[0,1.1,0],foot(1.05),.023,.023,brass,brassware,true)}
  bulge(scope,0,cY-.52,0,[[.19,0],[.235,.035],[.235,.11],[.158,.15],[.124,.245],[.111,.335],[.18,.35],[.185,.48]],'#e3ae68');
  // Sight through the clear pane above the horizon, from the scaled tripod head.
  const sight=v([wx+(tall?.33:0),center+.51,back]).sub(v([X,cY*K,Z])).normalize();
  const stock=space(scope,0,cY,0);
  stock.quaternion.setFromUnitVectors(v([0,1,0]),sight);
  const barrel=(a,b,r,col,m=brassware)=>cyl(stock,0,(a+b)/2,0,r,b-a,col,m);
  barrel(-1.46,1.29,.177,'#265666',brassware);barrel(-1.64,-.89,.139,'#dfa965');barrel(-1.78,-1.54,.095,ebony);barrel(-1.83,-1.73,.129,'#2c3847');barrel(.88,1.44,.219,gold);barrel(1.32,1.46,.257,brass);barrel(1.46,1.488,.245,ebony);barrel(1.485,1.495,.19,'#369bc4');
  // The near end now shows the eyepiece and its inset glass.
  barrel(-1.836,-1.829,.104,brass);barrel(-1.842,-1.835,.088,ebony);barrel(-1.844,-1.842,.054,blue,matte);
  for(const t of [-.96,-.903,-.65,-.22,.25,.74,.873,1.07,1.28,1.405])barrel(t,t+.036,t>1.27?.265:t>.88?.228:.198,gold);
  for(const t of [-.54,.22]){cyl(stock,0,t,.246,.033,.15,gold,brassware,[pi/2,0,0]);box(stock,0,t-.24,.26,.033,.032,.23,aged,brassware)}
  cyl(stock,0,-.36,.323,.058,.95,'#e0a656',brassware);for(const t of [-.86,-.82,.039,.091])cyl(stock,0,t,.323,.075,.03,ebony,brassware);
  for(const [r,z,h,col]of[[.195,.167,.139,brass],[.16,.241,.075,ebony],[.138,.28,.043,gold],[.101,.31,.04,blue],[.048,.34,.07,gold]])cyl(scope,0,cY-.02,z,r,h,col,brassware,[pi/2,0,0]);
  for(let j=0;j<36;j++)box(scope,.122*Math.cos(j*tau/36),cY-.02+.122*Math.sin(j*tau/36),.304,.014,.014,.01,ebony,matte);
  const label=short && !tall ? [.92,cY+.19,.2] : [tall?.68:.63,cY-.15,.2];
  pin('explore',scope,label,stock.position.clone().addScaledVector(sight,.63).toArray());
  // A brass orrery hangs from the rafters. Its brass rings are almost edge-on to the light.
  const mobile=space(root,tall?1.34:1.94,tall?3.98:3.84,tall?-1.27:-1.62);mobile.scale.setScalar(tall?.69:1);cyl(mobile,0,1.17,0,.006,2.36,gold,brassware);for(const [r,z,tilt] of [[.49,.26,.5],[.65,-.38,1.24],[.76,.64,1.26]])torus(mobile,0,0,0,r,.009,gold,[tilt,0,z],brassware);
  oval(mobile,0,0,0,.133,.133,.133,'#ffc265',lit);glow(mobile,0,0,.14,1.6,'#ffad5e',.69);for(const [x,y,z,r,c]of[[.43,.14,.13,.071,red],[-.53,.155,.05,.109,'#7690ad'],[.44,.46,0,.06,gold],[.23,-.41,.01,.058,gold]]){rail(mobile,[0,0,0],[x,y,z],.006,.006,gold,brassware,true);oval(mobile,x,y,z,r,r,r,c,brassware)}
  const tx=tall?1.11:1.92,tz=tall?-.09:-.60,stand=space(root,tx,0,tz,-.20);stand.scale.setScalar(tall?.82:1.14);desk(stand,1.42,.81,1.18,1);
  {
    const r = space(stand, 0, 1.18, 0, 0, 'contact');
    // Bent walnut shoulders and an inset sunburst speaker. The same profile
    // forms the veneered case, brass reveal and dark cloth without stacked boxes.
    function crown(w, shoulder, rise, depth, z, tint, mat) {
      const s = new T.Shape(); s.moveTo(-w,.08); s.lineTo(w,.08); s.lineTo(w,shoulder);
      s.bezierCurveTo(w,shoulder+rise*.60,w*.65,shoulder+rise,0,shoulder+rise);
      s.bezierCurveTo(-w*.65,shoulder+rise,-w,shoulder+rise*.60,-w,shoulder); s.closePath();
      const geo = new T.ExtrudeGeometry(s,{depth,curveSegments:12,bevelThickness:.012,bevelSize:.012,bevelSegments:2});
      part(r,geo,mat,tint,[0,0,z],[1,1,1]);
    }
    crown(.52,.58,.32,.39,-.20,oak,wood);
    crown(.47,.56,.29,.025,.198,gold,brassware);
    crown(.456,.553,.28,.019,.235,'#533c31',wood);
    const cloth = painted(64,64,(c,w,h) => {
      c.fillStyle='#544d40'; c.fillRect(0,0,w,h);
      c.fillStyle='#a28a65'; for(let x=0;x<w;x+=4)c.fillRect(x,0,1.4,h);
      c.fillStyle='rgba(25,22,21,.55)'; for(let y=0;y<h;y+=3)c.fillRect(0,y,w,1.2);
    });
    cloth.wrapS=cloth.wrapT=T.RepeatWrapping; cloth.repeat.set(3,3);
    crown(.416,.545,.242,.012,.267,'#f2d9b1',surface({map:cloth,roughness:.96}));
    for(let i=-3;i<=3;i++) {
      const a=i*.47;
      rail(r,[Math.sin(a)*.08,.46+Math.cos(a)*.04,.302],
        [Math.sin(a)*.414,.54+Math.cos(a)*.23,.302],.028,.019,birch);
    }
    box(r,0,.256,.295,.88,.35,.045,walnut);
    const dial=painted(256,52,(c,w,h)=>{
      c.fillStyle='#eac487'; c.fillRect(0,0,w,h); c.fillStyle='#584334';
      for(let i=0;i<46;i++)c.fillRect(12+i*5,7,1,i%5?7:13);
      c.font='bold 13px Georgia'; c.textAlign='center';
      for (let i=0;i<5;i++)c.fillText(String(60+i*20),24+i*51,40);
      c.fillStyle='#a04432'; c.fillRect(159,3,3,43);
    });
    box(r,0,.342,.329,.69,.128,.022,aged,metal);
    part(r,plane,new T.MeshBasicMaterial({map:dial}),'#ffffff',[0,.342,.343],[.65,.098,1]);
    for (const x of [-.29,.29]) {
      cyl(r,x,.174,.337,.078,.045,gold,brassware,[pi/2,0,0]);
      cyl(r,x,.174,.378,.059,.060,'#3c342d',matte,[pi/2,0,0]);
      box(r,x,.202,.410,.009,.028,.006,gold,brassware);
    }
    for (const [w,y,d] of [[1.08,.081,.47],[1.13,.041,.49]]) box(r,0,y,0,w,.044,d,walnut);
    rail(r, [.36,.72,-.08], [.60,1.21,-.14], .012,.012,aged,metal,true);
    const dialLabel=tall ? [.21,short?.26:.17,.22] : [0,short?.33:.025,.22];
    pin('contact', r, dialLabel, [0,.45,.30]);
}
  // Stagger the desks in portrait. On wide screens leave a visible gap
  // between the angled corners, including the overhang of each top.
  const bench=space(root,tall?-.452:-1.32,0,tall?1.391:.69,.035),bh=tall?1.04:1.155;
  desk(bench,tall?2.15:3.25,1.13,bh);
    const ink = painted(512, 320, (c, w, h) => {
    c.fillStyle = '#ead5b1'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 7500; i++) { c.fillStyle = rand() < .5 ? '#ddc8a6' : '#f1dfbd'; c.fillRect(rand() * w, rand() * h, rand() * 2 + 1, 1); }
    c.strokeStyle = '#9a7952'; c.lineWidth = 2; c.strokeRect(14, 12, 484, 296);
    c.fillStyle = '#553f36'; c.font = 'italic 24px Georgia, serif'; c.fillText('Nocturnal observations', 28, 48);
    c.font = '12px Georgia, serif'; c.fillText('FIELD BOOK     /     VII', 30, 70);
    c.save(); c.translate(369, 165); c.strokeStyle = '#826a56';
    for (const r of [77, 68, 43]) { c.beginPath(); c.arc(0, 0, r, 0, tau); c.stroke(); }
    for (let i = 0; i < 32; i++) { c.rotate(tau / 32); c.fillRect(-.8, -76, 1.6, i % 4 ? 4 : 9); }
    c.beginPath(); c.ellipse(0, 0, 28, 70, -.57, 0, tau); c.stroke(); c.restore();
    for (let row = 0; row < 12; row++) {
      c.beginPath(); const y = 103 + row * 14; c.moveTo(30, y);
      const length = 100 + rand() * 103;
      for (let x = 32; x < length + 30; x += 3) c.lineTo(x, y - rand() * 3.8);
      c.lineWidth = 1.1; c.stroke();
    }
  });
  // Curved leaves rise from the sewn gutter. A single UV spread crosses the two leaves.
  {
    const key = 'personal', g = space(bench, tall ? -.19 : -.068, bh, 0, -.08, key);
    const w = tall ? .72 : 1.14, d = .77;
    g.rotation.x = .141;
    g.position.y += .052;
    box(g, 0, .035, 0, w + .08, .07, d + .07, '#824336', matte);
    const sheet = new T.PlaneGeometry(w, d, 32, 2); sheet.rotateX(-pi / 2);
    const p = sheet.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = Math.abs(p.getX(i)) / (w / 2);
      p.setY(i, .095 + .065 * Math.sin(pi * u) + .012 * u);
    }
    sheet.computeVertexNormals(); part(g, sheet, surface({ map: ink }), '#ffffff', [0, 0, 0], [1, 1, 1]);
    for (const s of [-1, 1]) box(g, s * w / 4, .085, 0, w / 2 - .008, .032, d, vellum, matte);
    box(g, .065, .12, d * .42, .045, .008, .23, '#863b35', matte);
    pin(key, g, [0, .015, d / 2 + .035], [0,.095,0]);
  }
  const fw=tall?1.60:2.09,top=tall?.89:1.02,writing=space(root,tall?.36:1.505,0,tall?2.807:1.44,-.14);
  desk(writing,fw,1.19,top);
  {
    const paper = space(writing, -fw * .237, top + .012, .06, .13, 'resume');
    const w = tall ? .66 : .85, d = .86;
    box(paper, -.015, .014, -.02, w, .027, d, '#d4b590', matte, [0, -.04, 0]);
    const letter = painted(224, 300, (c, w, h) => {
      c.fillStyle = '#f0e0c2'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#775034'; c.fillRect(20, 22, 4, 38); c.font = '23px Georgia, serif'; c.fillText('Curriculum vitæ', 32, 49);
      c.fillRect(21, 73, w - 42, 1); c.fillStyle = '#605653';
      for (let j = 0; j < 3; j++) {
        const y = 92 + 61 * j; c.fillRect(24, y, 49, 4);
        for (let i = 0; i < 5; i++) c.fillRect(78, y + 8 * i, 75 + rand() * 48, 1.6);
      }
      c.font = 'italic 16px Georgia'; c.fillText('J. Zeng', 131, 275);
    });
    part(paper, plane, surface({ map: letter }), '#ffffff', [0, .031, .013], [w, d, 1], [-pi / 2, 0, 0]);
    pin('resume', paper, [0, -.005, d / 2], [0,.031,0]);
  }
  // Banker's lamp, milky green fluted glass. Small light sources, not a wash over the whole scene.
  const lampGlass=surface({emissive:'#00a57f',emissiveIntensity:.52,metalness:.35,roughness:.22});
  lampGlass.userData.lightSwitch=true;
  function greenLamp(g,x,y,z,s){let l=space(g,x,y,z,-.21);l.scale.setScalar(s);bulge(l,0,0,0,[[0,0],[.284,0],[.295,.029],[.28,.07],[.23,.09],[.222,.114],[.106,.145],[.06,.22],[.034,.24],[.034,.67],[.06,.69],[.06,.72]],gold);for(const t of [-1,1]){rail(l,[0,.61,0],[t*.417,.655,0],.014,.014,gold,brassware,true);cyl(l,t*.415,.79,0,.018,.28,brass,brassware);oval(l,t*.415,.94,0,.044,.045,.044,gold,brassware)}
    const hood=space(l,0,.933,0);hood.rotation.x=.12;part(hood,new T.CylinderGeometry(.225,.225,.764,32,1,false,0,pi),lampGlass,'#098569',[0,0,0],[1,1,1],[0,0,pi/2]);box(hood,0,-.012,0,.76,.027,.449,'#fff2ac',lit);for(const t of [-1,1]){box(hood,0,-.013,t*.22,.777,.029,.023,gold,brassware);torus(hood,t*.373,0,0,.223,.014,gold,[0,pi/2,0],brassware,pi)}
    cyl(l,.326,.699,.087,.006,.43,gold,brassware);oval(l,.326,.485,.087,.018,.037,.018,gold,brassware);glow(l,0,.80,.176,1.42,'#ffb744',.59);glow(l,0,1.046,.247,1.03,'#159668',.24);point(l,-.06,.689,.10,'#ffb353',7.6*s*s,4);shadow(l,0,.008,0,.86,.73)}
  greenLamp(bench,tall?-.826:-1.12,bh,-.08,tall?.49:1.01);
  const cup=space(writing,.075,top,-.25,tall?2.8:2.94);
  if(tall)cup.scale.setScalar(.84);
  bulge(cup,0,0,0,[[.085,0],[.11,.02],[.116,.18],[.122,.213],[.117,.22],[.11,.217],[.104,.067]],'#9bacb0',matte);
  cyl(cup,0,.198,0,.111,.007,'#351913',matte);torus(cup,.112,.112,0,.065,.015,'#99a7ab',[0,0,0],matte);shadow(cup,0,.006,0,.44,.42);
  const cupRim=cup.localToWorld(v([0,.216,0]));
  if(!tall){
    const mat=space(root,-3.88,0,1,.4);desk(mat,1.02,.9,1.4,1);pot(mat,0,1.4,0,1.36);
    pile(root,3.08,.01,.38,7,1.39);pot(root,3.49,.012,1.13,1.54,'prayer');
  }
  // Both the bench and the travelling keepsakes use the same sewing pattern.
  function plush(table,name,key,x,y,z,width,yaw) {
    const base=space(table,x,y,z,yaw);
    base.scale.setScalar(width);
    if (key==='sprouts') {
      const toy=NVPerch.textiles(T,images[key]);
      toy.userData.destination='explore';
      base.add(toy);
      return {base,cloth:toy.material};
    }
    const image=images[key],height=image.height/image.width;
    const fabric=new T.PlaneGeometry(1,height,58,48),p=fabric.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=p.getX(i)+.5,v=.5-p.getY(i)/height;
      const puff=(cx,cy,rx,ry)=>Math.max(0,1-((u-cx)/rx)**2-((v-cy)/ry)**2)**.78;
      const depth=.115*puff(.48,.46,.414,.456)+.068*puff(.342,.417,.252,.35)
          +.149*puff(.226,.733,.242,.292)+.08*puff(.677,.768,.124,.23);
      // Compensate for the initial downward sightline; a turn then reveals
      // the relief as real parallax rather than a second silhouette.
      p.setXYZ(i,p.getX(i)-.14*depth,p.getY(i)+depth*.24,depth);
    }
    fabric.computeVertexNormals();
    const map=tex(key);
    const cloth=surface({map,alphaTest:.45,roughness:1,emissiveMap:map,emissive:'#ffffff',emissiveIntensity:.38});
    const toy=new T.Mesh(fabric,cloth);
    toy.name=name;toy.position.y=height/2;toy.receiveShadow=true;
    toy.castShadow=true;
    toy.raycast=()=>{};
    base.add(toy);
    return {base,cloth};
  }
  const pairX=tall?.642:1.072,pairWidth=tall?.773:.954;
  const pair=plush(bench,'Korpokkur & Chocorpokkur','sprouts',pairX,bh,.02,pairWidth,0);
  // The window casts the cut-out silhouette. Keep soft contact at each
  // foot even with the window light off, using the artwork's own axes.
  for(const x of [-.256,.219]){
    shadow(pair.base,x-.024,.003,.096,.65,.64);
    shadow(pair.base,x,.004,.014,.56,.36);
    shadow(pair.base,x,.005,-.024,.43,.23);
    for(const foot of [-.076,.076])shadow(pair.base,x+foot,.006,-.014,.149,.098);
  }
  const petX=tall?.432:.518,petWidth=tall?.60:.76;
  const pet=plush(writing,'Platypus','platypus',petX,top,.127,petWidth,tall?.015:-.26);
  // Belly, broad bill and front paw sit at different depths on the wood.
  shadow(pet.base,-.055,.003,.142,1.12,.84);
  shadow(pet.base,-.009,.004,-.117,.91,.62);
  shadow(pet.base,-.036,.005,-.10,.70,.54);
  shadow(pet.base,-.296,.006,.006,.47,.30);
  shadow(pet.base,.24,.006,-.007,.29,.22);
  point(writing,.45,top+.87,.52,'#ffb966',3.8,3.15);
  // Fine lamplit dust is batched and driven by the same pausable clock as the room.
  const dots=[],tones=[];for(let i=0;i<295;i++){dots.push((rand()-.5)*8,.57+rand()*4.88,rand()*3.66-2.39);const value=.15+.71*rand();tones.push(value,value*.74,value*.41)}const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(dots,3));gg.setAttribute('color',new T.Float32BufferAttribute(tones,3));const motes=new T.Points(gg,new T.PointsMaterial({size:.061,map:soft,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.88}));motes.raycast=()=>{};root.add(motes);
  const keyLight=new T.DirectionalLight('#adcaff',3.6);keyLight.position.set(.96,4.38,-5.7);keyLight.target.position.set(-.58,.35,.63);root.add(keyLight,keyLight.target);keyLight.castShadow=true;Object.assign(keyLight.shadow.camera,{left:-6,right:6,top:5,bottom:-5,near:.35,far:21});keyLight.shadow.camera.updateProjectionMatrix();keyLight.shadow.mapSize.set(1024,1024);keyLight.shadow.normalBias=.015;keyLight.shadow.bias=-.00025;keyLight.shadow.autoUpdate=false;keyLight.shadow.needsUpdate=true;
  const hemi=new T.HemisphereLight('#a6c7ff','#ed9878',1.14);root.add(hemi);const bounce=new T.DirectionalLight('#ffca90',.58);bounce.position.set(-3,4,3);root.add(bounce);point(root,0,3.75,-2.2,'#75b6ff',12,6.25);point(root,tx,2.24,.40,'#ffae60',2.18,2.85);point(root,tall?.07:.37,2.11,1.35,'#ffd187',2.52,3.32);
  glow(root,.95,3.9,-2.02,4.9,'#729aff',.115);scene.background=new T.Color('#111928');
  function update(t,s){
    // Three also keys its lighting shader on the number of shadow casters.
    // Disabling the renderer's shadow pass alone leaves the previous map visible.
    lightLeak.visible=!!window.NVLoft?.unlocked;
    keyLight.castShadow=s.windowShadow;
    motes.position.set(.14*Math.cos(t*.17),.088*Math.sin(t*.26),.14*Math.sin(t*.17));
    nightView.color.set(s.moonlit?'#82a9fa':'#ffffff');hemi.intensity=s.moonlit?.53:1.14;
    bounce.intensity=s.moonlit?.14:.58;keyLight.intensity=s.moonlit?2.1:3.6;
    pair.cloth.color.set(s.moonlit?'#9cb6f2':'#ddd6cd');
    pet.cloth.color.set(s.moonlit?'#a9bfe7':'#babac6');
  }
    for (const { owner, geo, mat, pieces } of groups.values()) {
    const mesh = new T.InstancedMesh(geo, mat, pieces.length);
    mesh.castShadow = mesh.receiveShadow = !!mat.isMeshStandardMaterial;
    if (mat === shade) mesh.raycast = () => {};
    pieces.forEach(([matrix, color], i) => { mesh.setMatrixAt(i, matrix); mesh.setColorAt(i, color); });
    owner.add(mesh);
  }
  scene.add(root);
  // Frame the near edge of the writing desk even at a laptop's aspect ratio.
  const zEye=tall?Math.max(9.94,3.64/(.849*Math.max(.32,aspect))):Math.max(short?5.84:5.32,7.18/(.849*aspect));
  if(tall) anchors.resume[2]-=.34;
  return {eye:[0,tall?3.53:2.48,zEye],aim:[0,tall?1.72:short?1.98:2.195,-1.20],anchors,targets,update,nightView,cupRim};
};
})();
