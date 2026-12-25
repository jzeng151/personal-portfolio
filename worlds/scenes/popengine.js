// The north room: a Manhattan event-planning studio, looking across 59th Street.
// Z decreases uptown; west (and the Hudson) is to the viewer's left.
(() => {
'use strict';
window.NightVisits.buildPopengine = function buildPopengine(T, scene, {aspect = 1.6} = {}) {
  const narrow = aspect < 1, pi = Math.PI, root = new T.Group();
  root.name = 'PopEngine / North room';
  const anchors = {}, targets = {};
  let seed = 591106;
  const rnd = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
  const pick = a => a[Math.floor(rnd()*a.length)];
  const ink='#26363a', brass='#b28b59', ivory='#ede8d9', oak='#c99865', red='#c34132';
  const cube=new T.BoxGeometry(), card=new T.PlaneGeometry(), trunk=new T.CylinderGeometry(1,1,1,16), leaf=new T.IcosahedronGeometry(1,0);
  const matte=new T.MeshStandardMaterial({roughness:.88}), metal=new T.MeshStandardMaterial({roughness:.48,metalness:.32});
  const basic=new T.MeshBasicMaterial(), batches=new Map(), dummy=new T.Object3D();
  function group(name,x=0,y=0,z=0,yaw=0,id) {
    const g=new T.Group(); g.name=name; g.position.set(x,y,z); g.rotation.y=yaw;
    if(id) g.userData.destination=id;
    root.add(g); return g;
  }
  function texture(w,h,draw) {
    const canvas=document.createElement('canvas'); canvas.width=w; canvas.height=h;
    draw(canvas.getContext('2d'),w,h);
    const t=new T.CanvasTexture(canvas); t.colorSpace=T.SRGBColorSpace; t.anisotropy=4; return t;
  }
  function print(w,h,draw,lit=false) {
    const map=texture(w,h,draw);
    return lit ? new T.MeshBasicMaterial({map}) : new T.MeshStandardMaterial({map,roughness:.90});
  }
  function shape(g,geo,mat,color,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    const key=g.id+'/'+geo.id+'/'+mat.id;
    if(!batches.has(key)) batches.set(key,{g,geo,mat,parts:[]});
    dummy.position.set(x,y,z); dummy.scale.set(w,h,d); dummy.rotation.set(rx,ry,rz); dummy.updateMatrix();
    batches.get(key).parts.push([dummy.matrix.clone(),new T.Color(color)]);
  }
  const box=(g,x,y,z,w,h,d,col,mat=matte,rx=0,ry=0,rz=0)=>shape(g,cube,mat,col,x,y,z,w,h,d,rx,ry,rz);
  const cyl=(g,x,y,z,r,h,col,mat=metal,rx=0,rz=0)=>shape(g,trunk,mat,col,x,y,z,r,h,r,rx,0,rz);
  const face=(g,x,y,z,w,h,mat,rx=0)=>shape(g,card,mat,'#ffffff',x,y,z,w,h,1,rx);
  function rod(g,a,b,r,col,mat=metal) {
    const p=new T.Vector3(...a), q=new T.Vector3(...b), dir=q.clone().sub(p), m=p.lerp(q,.5);
    const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize()));
    shape(g,trunk,mat,col,m.x,m.y,m.z,r,dir.length(),r,rot.x,rot.y,rot.z);
  }
  function pin(g,key,a,b) {
    g.updateWorldMatrix(true,false);
    [anchors[key],targets[key]]=[a,b].map(p=>new T.Vector3(...p).applyMatrix4(g.matrixWorld).toArray());
  }
  function rect(c,x,y,w,h,col) { c.fillStyle=col; c.fillRect(x,y,w,h); }
  function type(c,s,x,y,size,col,weight='normal',family='Arial') {
    c.fillStyle=col; c.font=`${weight} ${size}px ${family}`; c.fillText(s,x,y);
  }
  function line(c,points,col,width) {
    c.strokeStyle=col; c.lineWidth=width; c.beginPath(); points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y)); c.stroke();
  }
  const wood=print(384,128,(c,w,h)=>{
    rect(c,0,0,w,h,'#f1e1c9');
    for(let i=0;i<520;i++) { const x=rnd()*w-100,y=rnd()*h,l=15+130*rnd();
      c.beginPath(); c.moveTo(x,y); c.bezierCurveTo(x+l*.32,y-1.8,x+l*.75,y+1.4,x+l,y);
      c.lineWidth=.35+rnd(); c.strokeStyle=pick(['#dfcdb4','#f7ecdb','#ddcbb4']); c.stroke(); }
  });
  // Two scales of the same street grid: first the distant lived-in city, then the physical permit model.
  scene.background=new T.Color('#c6dce2'); scene.fog=new T.Fog('#d2dcdb',25,116);
  const sky=print(896,320,(c,w,h)=>{
    const grad=c.createLinearGradient(0,0,0,h);
    for(const [k,v] of [[0,'#79b6d3'],[.57,'#b6d8e6'],[.83,'#d5e2e1'],[1,'#f6e3c8']]) grad.addColorStop(k,v);
    c.fillStyle=grad;c.fillRect(0,0,w,h);
    for(let i=0;i<32;i++) {let x=rnd()*w,y=75+rnd()*130;
      c.save();c.translate(x,y);c.scale(5,.45);const glaze=c.createRadialGradient(0,0,0,0,0,10+rnd()*15);
      glaze.addColorStop(0,'rgba(255,251,238,.40)');glaze.addColorStop(1,'rgba(255,251,238,0)');c.fillStyle=glaze;c.fillRect(-30,-30,60,60);c.restore();}
  },true); sky.fog=false;
  face(root,0,16,-126,360,56,sky);
  const land=group('Manhattan / park, water and perimeter blocks');
  const ground=-5.1, near=-19, far=-67, pw=13.8;
  box(land,1,ground-.26,-44,112,.47,96,'#afa99a');
  const park=print(360,960,(c,w,h)=>{
    rect(c,0,0,w,h,'#8ea563');rect(c,5,4,w-10,h-8,'#9daf6f');
    for(let i=0;i<460;i++) {c.fillStyle=pick(['#9eb77a','#89a46b','#afbb7d','#7e9b65']);c.beginPath();c.ellipse(rnd()*w,rnd()*h,4+rnd()*19,4+rnd()*25,rnd()*pi,0,pi*2);c.fill();}
    function water(x,y,rx,ry) {c.fillStyle='#719d9d';c.beginPath();for(let i=0;i<=80;i++){const a=i*pi/40,k=1+.10*Math.sin(a*3)+.06*Math.cos(a*5);const xx=x+k*rx*Math.cos(a),yy=y+k*ry*Math.sin(a);if(i)c.lineTo(xx,yy);else c.moveTo(xx,yy);}c.closePath();c.fill();}
    water(174,312,107,74); water(94,654,52,30);water(244,868,40,24);
    c.lineCap='round'; for(const side of [-1,1]) {c.beginPath();c.moveTo(180+side*116,0);for(let i=1;i<=14;i++){const y=i*h/14;c.quadraticCurveTo(180+side*(108+44*Math.sin(i*2)),y-27,180+side*(112+26*Math.cos(i)),y);}c.lineWidth=4;c.strokeStyle='#d4c99c';c.stroke();}
    for(let i=0;i<6;i++){let y=96+i*148;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(78,y-27,245,y+54,w,y+16);c.strokeStyle='#c6c29a';c.lineWidth=4;c.stroke();}
    for(const [x,y] of [[223,555],[102,763],[153,490]]) {c.fillStyle='#bad08d';c.beginPath();c.ellipse(x,y,44,30,-.15,0,2*pi);c.fill();}
    for(let i=0;i<4;i++){rect(c,39+i%2*25,160+Math.floor(i/2)*36,21,31,'#92aa8c');c.strokeStyle='#d4d5b2';c.strokeRect(41+i%2*25,162+Math.floor(i/2)*36,17,27);}
  });
  box(land,0,ground,-43,pw+.7,.16,near-far+.8,'#cec8ac'); face(land,0,ground+.087,(near+far)/2,pw,near-far,park,-pi/2);
  const treeColors=['#648762','#6f915b','#86a45e','#769461','#a0ae65','#597e62'];
  for(let i=0;i<1250;i++) {const u=rnd(),v=rnd(),x=(u-.5)*pw,z=far+v*(near-far);
    if(((u-.48)/.34)**2+((v-.325)/.09)**2<1 || ((u-.26)/.16)**2+((v-.68)/.04)**2<1 || ((u-.62)/.17)**2+((v-.58)/.065)**2<1 || ((u-.67)/.18)**2+((v-.90)/.05)**2<1)continue;
    const r=.08+rnd()*.2;shape(land,leaf,matte,pick(treeColors),x,ground+.13+r*.55,z,r,r*.83,r*1.13,0,rnd()*pi,.12);}
  const river=print(192,512,(c,w,h)=>{rect(c,0,0,w,h,'#8db9c2'); for(let i=0;i<1100;i++)rect(c,rnd()*w,rnd()*h,2+rnd()*17,.5+rnd(),pick(['#a3c8ca','#96c1c8','#81aeb9']));});
  face(land,-24.5,ground+.04,-46,14,87,river,-pi/2);
  box(land,-31.8,ground+.05,-46,.44,.2,87,'#879984');
  const facades=['#d0c2ac','#c6b6a8','#9cabb0','#c2cac6','#aa9f96','#c7b59e'];
  function facade(kind){return print(96,192,(c,w,h)=>{rect(c,0,0,w,h,'#eee8dc');for(let j=0;j<18;j++)for(let i=0;i<8;i++){
    rect(c,i*12+2,j*10.6+2,kind?8:6,6,pick(['#879ba0','#9da7a2','#bac4c1','#89979a','#c3b9a1']));
    if(!kind)rect(c,i*12+1,j*10.6+8,9,1,'#d1ccbc');}
    if(kind) for(let i=0;i<=8;i++)rect(c,i*12,0,1.5,h,'#bcbdb5');});}
  const facadeMats=[facade(0),facade(1)];
  function building(x,z,w,d,h,distant=false){const col=pick(facades);box(land,x,ground+h/2,z,w,h,d,col,pick(facadeMats));
    box(land,x,ground+h+.04,z,w+.035,.08,d+.035,col);box(land,x,ground+h+.09,z,w*.84,.065,d*.85,'#9a9d95');
    if(rnd()<.54){const cap=.16+rnd()*h*.17;box(land,x+.04,ground+h+cap/2,z,w*.67,cap,d*.65,col);}
    if(!distant && rnd()<.13){const r=w*.12;cyl(land,x+w*.21,ground+h+.33,z,r,.48,'#947d6b');shape(land,roof,matte,'#79776d',x+w*.21,ground+h+.64,z,r*1.14,.17,r*1.14);} }
  const roof=new T.ConeGeometry(1,1,10);
  for(const side of [-1,1])for(let row=0;row<4;row++)for(let j=0;j<27;j++){
    const z=near+2-j*2.04+rnd()*.2,x=side*(7.9+row*2.34+rnd()*.27),h=1+rnd()**1.6*(z>-28?4.8:6.6);
    building(x,z,1.24+rnd()*.65,1.15+rnd()*.57,h);}
  for(let i=0;i<83;i++)building((i%35-17)*1.84,-70-Math.floor(i/35)*3-rnd(),1.24+rnd()*.85,1.5,1.8+rnd()**1.7*5.6,true);
  // The southern cross street sets off all four edges of the park rectangle.
  box(land,0,ground+.045,near+.90,21,.08,1.12,'#888d87');
  for(let i=-9;i<10;i++)box(land,i,ground+.092,near+.95,.45,.009,.034,'#e5d6a3');
  for(const x of [-6.9,6.9])for(let i=0;i<7;i++)box(land,x,ground+.099,near+.46+i*.135,.47,.012,.059,'#ebe6d7');
  for(let i=0;i<12;i++){const x=-8+i*1.35+rnd()*.4,z=near+(i%2?.64:1.19);
    box(land,x,ground+.15,z,.30,.115,.14,i%3?'#dcad48':'#89979c');box(land,x,ground+.23,z,.16,.057,.13,'#b7b9a4');}
  for(let i=-8;i<=8;i++){
    const h=.48+rnd()*.75;building(i*1.64,near+3.15,1.20+rnd()*.30,1.30,h,true);
  }
  // Continue the grid beyond Fifth Avenue and below the sill; the glazed side bays
  // should show neighborhoods, not the blank edge of the landscape slab.
  for(let i=0;i<11;i++)for(let j=0;j<19;j++){
    building(17+i*2.38,-9-j*3.15,1.60+rnd()*.46,1.75+rnd()*.54,1.1+rnd()**1.45*4.5,true);
  }
  for(let j=0;j<4;j++)for(let i=-7;i<9;i++){
    const x=i*1.93,z=near+5.65+j*2.58,h=.65+rnd()*1.25;
    building(x,z,1.45+rnd()*.25,1.65+rnd()*.35,h,true);
    if(i%4===0){const y=ground+h;box(land,x-.25,y+.16,z,.41,.29,.44,'#807d72');cyl(land,x-.25,y+.51,z,.19,.41,'#a28a72');
      shape(land,roof,matte,'#767a73',x-.25,y+.79,z,.22,.17,.22);}
  }
  // Compose the compressed city vista behind the narrower glazing, preserving
  // the river–West Side–park ordering instead of cropping off the Hudson.
  land.position.set(narrow ? 1.55 : 0,0,-13);land.scale.x=narrow ? .51 : 1;
  // Near West Side setbacks frame rather than obscure the park; river remains beyond them.
  for(const [x,z,h] of [[-10,-34,7.3],[11,-36,7.8],[15,-49,8.6],[-14,-54,7.6]]) {
    building(x,z,1.5,1.8,h);box(land,x,ground+h+.52,z,.83,1.04,.93,'#beb9ac',facadeMats[0]);
    shape(land,roof,matte,'#889995',x,ground+h+1.38,z,.63,.72,.69);cyl(land,x,ground+h+1.95,z,.025,.55,'#a3a9a4');}
  for(let i=0;i<65;i++) building(-33-rnd()*7,-9-i*1.12,1.2+rnd(),1.4,1+rnd()*3.1,true);
  const ferry=group('Hudson ferry',-22,ground+.12,-58);
  land.add(ferry);
  box(ferry,0,0,0,.32,.13,.89,'#d4e3df');box(ferry,0,.106,.03,.23,.09,.63,'#769899');box(ferry,0,.17,.03,.24,.035,.65,'#eeece0');
  // Room shell. All joinery is supported by the slab; no ground plane extends into the city.
  const room=group('North room / glazing and joinery'); const back=-4.1, ht=4.25;
  const floor=print(384,384,(c,w,h)=>{rect(c,0,0,w,h,'#cec5b4');for(let i=0;i<7200;i++){
    let x=rnd()*w,y=rnd()*h,r=.3+rnd()*1.75;c.fillStyle=pick(['#bbafa0','#dbd3c3','#c4bba9','#eee3ce','#c9bdad']);c.beginPath();c.moveTo(x,y);c.lineTo(x+r*1.7,y+.3);c.lineTo(x+r,y+r);c.closePath();c.fill();} });
  const roomDepth=32,roomZ=back+roomDepth/2;
  floor.map.wrapS=floor.map.wrapT=T.RepeatWrapping;floor.map.repeat.set(7,14);
  box(room,0,-.11,roomZ,15,.22,roomDepth,'#f3ede3',floor);
  for(let j=0;j*1.47<roomDepth;j++)box(room,0,.002,back+j*1.47,15,.004,.012,'#b5ac9a');
  for(let j=-4;j<=4;j++)box(room,j*1.68,.002,roomZ,.012,.004,roomDepth,'#b5ac9a');
  box(room,0,ht+.09,roomZ,15,.18,roomDepth,'#e3dfd0');
  for(const side of [-1,1])box(room,side*7.44,ht/2,roomZ,.13,ht,roomDepth,'#e2dbca');
  const wing=narrow?2.14:4.19, leftX=-wing, rightX=wing;
  const bayWidth=narrow?1.48:2.32;
  for(const x of [leftX,rightX]){
    // On the shorter wall the calendar is a hung oak valance. The clear lower
    // light keeps the west-bank water visible without shrinking the calendar.
    const bottom=narrow && x===leftX?1.40:0, mid=(ht+bottom)/2;
    box(room,x,mid,back,bayWidth,ht-bottom,.38,'#ab845e',wood);
    for(let j=0;j<Math.floor(bayWidth/.072);j++)box(room,x-bayWidth/2+.043+j*.072,mid,back+.213,.047,ht-bottom,.068,'#caa373',wood);
    if(bottom){box(room,x,bottom-.025,back+.025,bayWidth,.050,.46,ink,metal);box(room,x-bayWidth*.49,bottom*.5,back,.041,bottom,.11,ink,metal);}
    box(room,x,.075,back+.23,bayWidth+.022,.15,.08,ink,metal);
  }
  for(const x of [-7.4,-5.9,-wing+bayWidth/2,-(wing-bayWidth/2)*.45,(wing-bayWidth/2)*.55,wing-bayWidth/2,5.9,7.4]){
    box(room,x,ht/2,back-.02,.05,ht,.14,'#526062',metal);box(room,x+.028,ht/2,back+.048,.013,ht,.028,'#c3c9be',metal);}
  for(const y of [.052,ht-.052,ht-.62])box(room,0,y,back-.05,14.88,y===ht-.62?.038:.104,.13,'#526062',metal);
  box(room,0,.07,back+.02,14.88,.14,.24,'#9ca6a0',metal);
  // Continuous ceiling baffles and slim linears terminate in the glazing head.
  for(let i=-8;i<=8;i++)box(room,i*.87,ht-.033,roomZ,.036,.068,roomDepth,'#bcb8a9');
  for(const x of [-3.65,2.85]) {box(room,x,ht-.11,1,.09,.09,7.2,ink,metal);box(room,x,ht-.161,1,.064,.014,7.13,'#fff3d8',basic);}
  // Suspended drafting light: a thin extrusion, end caps and two steel drops.
  const pendantW=narrow?2.16:3.25;
  for(const x of [-pendantW*.38,pendantW*.38])cyl(room,x,ht-.16,-.24,.009,.32,ink);
  box(room,0,ht-.35,-.24,pendantW,.078,.10,'#58635e',metal);
  box(room,0,ht-.394,-.24,pendantW-.045,.012,.074,'#fff3d0',basic);
  for(const s of [-1,1])box(room,s*pendantW*.5,ht-.35,-.24,.035,.084,.106,brass,metal);
  // Soft contact and sunlight on the terrazzo, independent of renderer shadow settings.
  const shadowMap=texture(96,96,(c)=>{const g=c.createRadialGradient(48,48,5,48,48,47);g.addColorStop(0,'rgba(48,40,28,.40)');g.addColorStop(.55,'rgba(48,40,28,.23)');g.addColorStop(1,'rgba(48,40,28,0)');c.fillStyle=g;c.fillRect(0,0,96,96);});
  const shadowMat=new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false});
  const shade=(g,x,z,w,d)=>face(g,x,.009,z,w,d,shadowMat,-pi/2);
  const wash=texture(256,256,(c,w,h)=>{const a=c.createLinearGradient(0,0,0,h);a.addColorStop(0,'rgba(255,238,175,.29)');a.addColorStop(.84,'rgba(255,245,201,.22)');a.addColorStop(1,'rgba(255,245,201,0)');c.fillStyle=a;
    for(let j=-1;j<6;j++){c.beginPath();c.moveTo(j*61,0);c.lineTo(j*61+58,0);c.lineTo(j*61-15,h);c.lineTo(j*61-73,h);c.fill();}});
  face(room,0,.006,back+2.82,8.9,5.62,new T.MeshBasicMaterial({map:wash,transparent:true,depthWrite:false}),-pi/2);
  // Tear-off paper calendar, metal binding, overprinted dates and hand-circled deadline.
  const cal=group('01 / Production calendar',leftX,2.31,back+.32,0,'problem');if(narrow)cal.scale.setScalar(.83);
  box(cal,0,0,0,1.44,1.82,.095,'#87382b');box(cal,0,-.018,.065,1.36,1.69,.07,'#d9cdb2');
  const calArt=print(416,508,(c,w,h)=>{
    rect(c,0,0,w,h,'#b93828');rect(c,13,13,w-26,1,'#ef9473');type(c,'FIELD CALENDAR',21,56,27,'#fff3d6','bold');type(c,'NEW YORK   /   PROGRAMMING',22,82,13,'#ffc8a1','bold');
    rect(c,21,105,w-42,3,'#f2c3a3');type(c,'JUNE',18,168,61,'#fff0d8','bold');type(c,'06',318,164,52,'#f7a17b');
    rect(c,0,188,w,320,'#efe9d6');const dates=['M','T','W','T','F','S','S'];
    dates.forEach((s,i)=>type(c,s,26+i*55,217,14,'#817d6c','bold'));for(let j=0;j<5;j++){rect(c,18,225+j*46,380,1,'#bbb8a6');for(let i=0;i<7;i++){let n=j*7+i+1;if(n<=30)type(c,String(n),24+i*55,258+j*46,26,n===21?'#b82e20':'#303b39','bold');}}
    c.beginPath();c.ellipse(365,340,24,17,-.14,0,pi*2);c.strokeStyle='#bf392b';c.lineWidth=3;c.stroke();type(c,'21   /   SITE WALK',22,482,18,'#ac3425','bold');
  });face(cal,0,-.014,.103,1.32,1.65,calArt);
  const binding=new T.TorusGeometry(.043,.009,6,12);
  for(let i=0;i<9;i++){const x=(i-4)*.143;shape(cal,binding,metal,ink,x,.85,.083,1,1,1,0,pi/2,0);}
  for(let i=0;i<3;i++)box(cal,0,-.845-i*.011,.080-i*.013,1.31,.008,.03,'#f6ead4');
  // Adjacent correspondence rack is fixed to the wall, not a click target.
  const rack=group('Permit folios',narrow?rightX:leftX,.70,back+.32);if(narrow)rack.scale.setScalar(.78);
  box(rack,0,0,.09,1.12,.064,.32,ink,metal);box(rack,0,.10,.245,1.12,.20,.035,'#80928a',metal);
  for(let j=0;j<7;j++){const x=(j-3)*.136,h=.26+rnd()*.13;box(rack,x,h/2,.095,.126,h,.20,pick(['#caa168','#b98765','#c2bd9f','#6b8276']));box(rack,x,h-.067,.20,.083,.028,.007,ivory);}
  pin(cal,'problem',[0,-.91,.1],[0,.02,.11]);
  // The festival is a self-contained illustrated frame, not a network video.
  const festival=group('02 / Built-in festival monitor',rightX,2.58,back+.27,0,'demo');if(narrow)festival.scale.setScalar(.655);
  box(festival,0,0,.035,2.27,1.48,.12,ink,metal);box(festival,0,.017,.12,2.17,1.34,.10,'#152023');
  const poster=print(768,432,(c,w,h)=>{
    const grad=c.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#e8b469');grad.addColorStop(.75,'#e77550');grad.addColorStop(1,'#b15242');c.fillStyle=grad;c.fillRect(0,0,w,h);
    c.fillStyle='#ffdd83';c.beginPath();c.arc(568,164,94,0,pi*2);c.fill();
    for(let i=0;i<36;i++){const x=i*24-16,hh=23+rnd()*54;rect(c,x,257-hh,21,hh,'#9d7663');}
    type(c,'NORTH MEADOW',26,42,18,'#413c32','bold'); type(c,'Summer',19,141,101,'#302f2c','bold','Georgia');type(c,'Sessions',17,218,98,'#302f2c','italic','Georgia');
    type(c,'21 JUN     /     OPEN AIR',30,253,19,'#fff1c7','bold');
    rect(c,468,181,237,15,'#3c3d36');rect(c,471,192,10,119,'#3c3d36');rect(c,693,192,10,119,'#3c3d36');rect(c,484,202,200,96,'#513e38');
    for(let i=0;i<5;i++){let x=496+i*40;line(c,[[x,191],[x+17,180],[x+34,191]],'#d4b387',2);c.fillStyle=i%2?'#cf7654':'#e7a569';c.beginPath();c.moveTo(x,201);c.lineTo(x+23,284);c.lineTo(x-12,284);c.fill();}
    for(let i=0;i<3;i++){let x=43+i*129;c.fillStyle=i%2?'#e8d8ae':'#f8e6ba';c.beginPath();c.moveTo(x,302);c.lineTo(x+42,264);c.lineTo(x+85,302);c.fill();rect(c,x+4,302,77,27,'#ba7655');}
    for(let j=0;j<3;j++)for(let i=0;i<77;i++){const x=i*11+rnd()*8,y=317+j*13+rnd()*19;const col=['#8a5948','#654a40','#3d3932'][j];c.fillStyle=col;c.beginPath();c.arc(x,y,3.7+j*.5,0,pi*2);c.fill();rect(c,x-4,y+1,8,24,col);}
    rect(c,0,374,w,58,'#223332');rect(c,24,397,9,9,'#eca56b');type(c,'FESTIVAL FEED     /     CAMERA 01',45,410,16,'#f1ddba','bold');type(c,'MANHATTAN     NY',582,410,15,'#c2c9b7');
  },true);
  poster.color.set('#a8a399');face(festival,0,.024,.174,2.08,1.17,poster);
  const meters=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:'#aaca94'}),8);
  festival.add(meters); meters.name='Broadcast levels';
  function levels(t){for(let i=0;i<8;i++){
    const height=.009+.03*(.5+.5*Math.sin(t*(1.73+i*.12)+i*2.9));
    dummy.position.set(.17+i*.022,-.514+height*.5,.178);dummy.scale.set(.014,height,.004);dummy.rotation.set(0,0,0);dummy.updateMatrix();meters.setMatrixAt(i,dummy.matrix);
  }meters.instanceMatrix.needsUpdate=true;}
  levels(0);
  for(let i=0;i<31;i++)box(festival,(i-15)*.039,-.642,.152,.021,.015,.015,'#59625e',metal);
  pin(festival,'demo',[0,-.78,.16],[0,.02,.18]);
  // Basswood permit study on a quarter-sawn oak plinth. Streets are negative space between blocks.
  const table=group('03 / Permit model table',narrow?-.16:-.79,0,narrow?2.12:1.65,-.24,'engineering');
  table.scale.setScalar(narrow?.92:1.16);
  shade(table,.04,.06,3.8,2.18);
  box(table,0,.068,0,2.26,.136,.94,'#514e42');box(table,0,.49,0,2.42,.72,1.02,oak,wood);
  for(let i=0;i<47;i++) box(table,-1.18+i*.051,.51,.519,.028,.65,.034,'#b78d61',wood);
  box(table,0,.875,0,3.12,.13,1.67,oak,wood);box(table,0,.963,0,3.06,.064,1.60,'#e1c997',wood);
  box(table,0,1.006,0,2.94,.038,1.49,'#9bb8b5');
  const modelMap=print(720,360,(c,w,h)=>{rect(c,0,0,w,h,'#d9c9a6');
    for(let i=0;i<480;i++)rect(c,rnd()*w,rnd()*h,3+rnd()*13,1,'#e0d3b8');
    for(let i=0;i<11;i++)line(c,[[90+i*56,0],[122+i*56,h]],'#f7ebcd',5);
    for(let i=0;i<8;i++)line(c,[[78+i*7,i*51],[w,i*51]],'#f7ebcd',4);
    rect(c,290,105,161,130,'#a49c89');for(let i=0;i<9;i++)rect(c,295+i*17,112,1,37,'#d4c9af');
    type(c,'BUSHWICK   /   VENUE STUDY',12,345,12,'#42534b','bold');type(c,'N',664,35,16,'#456260','bold');line(c,[[670,43],[670,70]],'#456260',2);
  });face(table,0,1.026,0,2.90,1.46,modelMap,-pi/2);
  const scaleColors=['#e4d9c1','#e8e0cb','#d3c6aa','#cabda5','#bac4bb'];
  for(let j=0;j<7;j++)for(let i=0;i<10;i++){
    const x=-.99+i*.228+j*.013,z=-.616+j*.205;if(i>=3&&i<=5&&j>=2&&j<=4)continue;
    const h=.046+rnd()**2*.24,selected=(i===6&&j===4)||(i===2&&j===3)||(i===7&&j===1);
    for(let n=0;n<2;n++){const hh=h*(n?.72:1),xx=x+n*.097;box(table,xx,1.027+hh/2,z,.076,hh,.14,selected?(n?'#c2764d':'#bf4e36'):pick(scaleColors));
      if(hh>.18)box(table,xx,1.027+hh+.019,z,.055,.038,.095,'#ddd3bb');}}
  // A cutaway brick venue with an open loading bay, rather than a second
  // model of the park outside. Both briefs use the same building and street.
  box(table,0,1.041,-.1,.49,.028,.33,'#796854');box(table,0,1.127,-.255,.49,.16,.022,'#9f6850');
  for(const x of [-.234,.234])box(table,x,1.127,-.10,.022,.16,.33,'#af755a');
  for(let j=0;j<5;j++)box(table,-.18+j*.09,1.146,-.239,.057,.063,.007,'#374a45');
  for(let j=0;j<5;j++)box(table,-.18+j*.09,1.218,-.12,.017,.016,.29,'#82644f');
  // Both alternatives stay on the board in relief. Selecting a brief changes the enamel inlay,
  // not the site geometry. Pinheads are enlarged just enough to read across the room.
  const routeColors=['#b43524','#006057'], dormant='#afa994';
  const routes=[
    [[-1.13,.51],[-.36,.51],[-.36,.303],[.56,.303],[.56,.097]],
    [[-.94,.405],[-.245,.405],[-.245,.105],[.06,.105],[.06,-.085]]
  ].map((points,i)=>{
    const paint=new T.MeshBasicMaterial({color:i?dormant:routeColors[0]});
    for(let j=1;j<points.length;j++){
      const [x,z]=points[j-1],[xx,zz]=points[j];
      box(table,(x+xx)/2,1.051,(z+zz)/2,Math.abs(xx-x)+.049,.033,Math.abs(zz-z)+.049,'#ffffff',paint);
    }
    for(const k of [0,2,4]){const [x,z]=points[k];cyl(table,x,1.055,z,.051,.032,'#ffffff',paint);cyl(table,x,1.076,z,.022,.011,ivory);}
    return paint;
  });
  // A brass site beacon shifts between the actual endpoints. The change reads
  // by silhouette and position as well as by the inlay color, even with motion off.
  const beacon=new T.Group();table.add(beacon);
  cyl(beacon,0,.14,0,.012,.28,brass);box(beacon,.074,.246,0,.145,.08,.017,'#172d2c');
  face(beacon,.074,.246,.010,.115,.052,print(144,64,(c,w,h)=>{rect(c,0,0,w,h,'#172d2c');type(c,'SITE',8,49,46,'#fff4ce','bold');}));
  let activeRoute=-1;
  const label=print(512,80,(c,w,h)=>{rect(c,0,0,w,h,'#34423e');type(c,'BUSHWICK',16,35,26,'#f4e4bf','bold');type(c,'PERMIT STUDY   /   SITE INDEX',17,60,16,'#d1ccac');type(c,'BK—01',386,48,29,'#e7be7f','bold');});
  face(table,0,.68,.543,1.16,.18,label);pin(table,'engineering',[0,.77,.79],[0,1.10,.03]);
  // A working dispatch desk: powder-coated drawer stack, keyboard, task light and shell chair.
  const desk=group('04 / Dispatch workstation',narrow?1.02:2.22,0,narrow?-.65:-.03,-.20,'live');if(narrow)desk.scale.setScalar(.75);
  shade(desk,0,.13,3.06,1.91);box(desk,0,.92,0,2.48,.10,1.13,oak,wood);box(desk,0,.849,0,2.39,.044,1.04,ink,metal);
  box(desk,.785,.415,-.015,.69,.83,.88,'#57706d',metal);for(let i=0;i<3;i++){box(desk,.785,.155+i*.256,.444,.64,.229,.033,'#697f76',metal);box(desk,.785,.207+i*.256,.469,.23,.019,.024,ink,metal);}
  for(const z of [-.43,.43])box(desk,-1.035,.425,z,.058,.85,.068,ink,metal);box(desk,-1.035,.042,0,.058,.06,.89,ink,metal);
  box(desk,-.11,1.002,-.15,.52,.055,.27,'#566261',metal);box(desk,-.11,1.195,-.21,.12,.36,.09,'#738180',metal);
  box(desk,-.11,1.543,-.20,1.42,.83,.087,ink,metal);
  const terminalScreen=print(480,264,(c,w,h)=>{
    rect(c,0,0,w,h,'#192f32');rect(c,0,0,w,38,'#314c4d');type(c,'POPENGINE',12,26,21,'#edf1d1','bold');type(c,'OPERATIONS   /   01',302,25,13,'#bdd4c1');
    rect(c,10,48,268,205,'#749995');for(let j=0;j<8;j++)for(let i=0;i<11;i++){const x=32+i*22+j*1.8,y=53+j*25;if(x>278)continue;rect(c,x,y,16,18,(i>3&&i<7&&j>1&&j<6)?'#8da77b':'#cabf9f');}
    line(c,[[63,220],[101,172],[138,172],[180,116],[213,116]],'#e5986a',4);for(const [x,y] of [[101,172],[180,116],[63,220]]){c.fillStyle='#b84c36';c.beginPath();c.arc(x,y,6,0,pi*2);c.fill();}
    type(c,'SITE QUEUE',290,69,16,'#ecdcb4','bold');['STREET FAIR','OPEN AIR','LOAD IN','SITE WALK'].forEach((s,i)=>{rect(c,290,88+i*38,9,9,i===1?'#ec9e70':'#9dbda7');type(c,s,312,97+i*38,13,'#d6ded0');rect(c,290,108+i*38,170,1,'#456260');});
  },true);face(desk,-.11,1.55,-.151,1.34,.738,terminalScreen);
  box(desk,-.12,.991,.269,.85,.037,.264,'#3b4948',metal);for(let j=0;j<4;j++)for(let i=0;i<14;i++)box(desk,-.495+i*.057,1.016,.177+j*.054,.046,.014,.038,'#87918b');
  shape(desk,leaf,matte,'#596765',.50,1.023,.25,.064,.043,.094);box(desk,.79,.986,.09,.37,.032,.57,'#eadfc7',matte,0,-.12);box(desk,.81,1.014,.10,.03,.028,.40,red,matte,0,.23);
  cyl(desk,-.96,1.00,-.22,.135,.055,ink);rod(desk,[-.96,1.01,-.22],[-1.07,1.43,-.23],.020,brass);rod(desk,[-1.07,1.43,-.23],[-.89,1.61,-.20],.020,brass);
  shape(desk,new T.CylinderGeometry(.065,.14,.12,20),metal,'#586d62',-.88,1.55,-.20,1,1,1,0,0,.28);
  const cx=-.43,cz=.88;cyl(desk,cx,.29,cz,.034,.46,ink);for(let i=0;i<5;i++){const a=i*pi*.4,x=cx+Math.cos(a)*.29,z=cz+Math.sin(a)*.29;rod(desk,[cx,.19,cz],[x,.072,z],.025,ink);cyl(desk,x,.049,z,.045,.055,ink,metal,pi/2);}
  const shell=new T.SphereGeometry(1,20,10);shape(desk,shell,matte,'#ab674a',cx,.504,cz,.34,.072,.29);
  for(const s of [-1,1])rod(desk,[cx+s*.20,.48,cz+.14],[cx+s*.18,.76,cz+.26],.018,brass);
  // Steam-bent seat back: hand hole and radius corners, cupped toward the sitter.
  const backrest=new T.Shape();backrest.moveTo(-.21,-.145);backrest.quadraticCurveTo(-.28,-.14,-.31,.08);
  backrest.quadraticCurveTo(-.34,.197,-.233,.211);backrest.quadraticCurveTo(0,.246,.233,.211);
  backrest.quadraticCurveTo(.34,.197,.31,.08);backrest.quadraticCurveTo(.28,-.14,.21,-.145);backrest.closePath();
  const grip=new T.Path();grip.absellipse(0,.128,.090,.022,0,pi*2,true,0);backrest.holes.push(grip);
  const restGeo=new T.ExtrudeGeometry(backrest,{depth:.028,bevelThickness:.009,bevelSize:.009,bevelSegments:2,curveSegments:12});
  const verts=restGeo.attributes.position;for(let i=0;i<verts.count;i++)verts.setZ(i,verts.getZ(i)-.76*verts.getX(i)**2+.13*verts.getY(i));restGeo.computeVertexNormals();
  shape(desk,restGeo,wood,'#bf8464',cx,.775,cz+.255,1,1,1);
  pin(desk,'live',[-.12,.98,.49],[-.11,1.53,-.15]);
  // Finishing the batches within their owners preserves per-object raycasting.
  for(const {g,geo,mat,parts} of batches.values()){
    const m=new T.InstancedMesh(geo,mat,parts.length);parts.forEach(([matrix,col],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,col);});
    if(mat===shadowMat || (mat.transparent && g===room) || g===land || g===ferry)m.raycast=()=>{};
    g.add(m);
  }
  const sun=new T.DirectionalLight('#fff0d2',2.04);sun.position.set(-7,11,-5);
  const fill=new T.DirectionalLight('#edf3ef',.60);fill.position.set(4,5,5);
  root.add(sun,fill,new T.HemisphereLight('#eaf5fb','#dbcab4',1.58),new T.AmbientLight('#e2e7e3',.21)); scene.add(root);
  const eyeZ=narrow?Math.max(6.6,2.70/(.849*Math.max(.21,aspect))+1.2):Math.max(5.4,5.3/aspect+1.4);
  return {eye:[narrow?.52:1.12,narrow?3.25:3.13,eyeZ],aim:[narrow?-.2:-.58,narrow?1.57:1.33,.24],anchors,targets,
    update(t,state={}) {
      const next=state.step===1?1:0;
      if(next!==activeRoute){if(activeRoute>=0)routes[activeRoute].color.set(dormant);routes[next].color.set(routeColors[next]);beacon.position.set(next?.06:.56,1.08,next?-.085:.097);activeRoute=next;}
      ferry.position.z=-57+(state.motion?Math.sin(t*.042)*6:0);
      levels(state.motion?t:0);
    } };
};
})();
