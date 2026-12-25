// Field survey. The land, optical captures and signal bands are drawn studies,
// not satellite imagery, historical observations or a live data feed.
(() => {
'use strict';
const TAU = 2 * Math.PI, SIZE = 1024;
const boundary = [[322,359],[596,359],[678,441],[678,609],[322,609]];
const creekX=y=>762+34*Math.sin(y*.013)+18*Math.sin(y*.037)+7*Math.sin(y*.081);
function random(seed) {
  return () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
}
function canvas(w,h,paint) {
  const c = document.createElement('canvas'); c.width=w; c.height=h;
  paint(c.getContext('2d'),w,h); return c;
}
function path(c,pts,close=false) {
  c.beginPath(); pts.forEach(([x,y],i)=> i ? c.lineTo(x,y) : c.moveTo(x,y)); if(close)c.closePath();
}
// Both altitudes use the very same field plan, including the clipped NE corner,
// one pivot and the meandering tree-lined drainage east of the service road.
function fieldPlan() {
  const rng=random(4409), palette=['#626944','#817d4d','#536341','#997c50','#848343','#6c714a','#a49761','#495d43','#867450'];
  return canvas(SIZE,SIZE,c=>{
    c.fillStyle='#746c4e';c.fillRect(0,0,SIZE,SIZE);
    const field=(x,y,w,h)=>{
      c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
      c.fillStyle=palette[Math.floor(rng()*palette.length)];c.fillRect(x,y,w,h);
      if(rng()>.61){const r=Math.min(w,h)*.47; c.fillStyle=palette[Math.floor(rng()*palette.length)];c.beginPath();c.arc(x+w*.5,y+h*.5,r,0,TAU);c.fill();
        c.strokeStyle='rgba(241,220,145,.17)';c.lineWidth=1;for(let k=4;k<r;k+=5){c.beginPath();c.arc(x+w*.5,y+h*.5,k,0,TAU);c.stroke();}}
      const vert=rng()>.5;c.lineWidth=.8;for(let j=0;j<(vert?w:h);j+=3+rng()*2){c.strokeStyle=rng()>.5?'rgba(219,203,150,.22)':'rgba(36,48,27,.27)';path(c,vert?[[x+j,y],[x+j+1,y+h]]:[[x,y+j],[x+w,y+j-1]]);c.stroke();} c.restore();
    };
    for(let row=0;row<10;row++){let x=-63*rng(),y=row*106-17;while(x<SIZE){let w=36+Math.floor(rng()*126);field(x+1,y+1,w-2,103);x+=w;}}
    c.strokeStyle='#b9a57a';c.lineWidth=2.3;[157,314,687,902].forEach(x=>{path(c,[[x,0],[x,1024]]);c.stroke();});
    c.strokeStyle='#564e37';c.lineWidth=7;path(c,boundary,true);c.stroke();
    c.save();path(c,boundary,true);c.clip();c.fillStyle='#a69557';c.fillRect(320,355,365,260);
    field(322,359,356,250);c.fillStyle='#697741';c.beginPath();c.arc(454,482,114,0,TAU);c.fill();
    for(let i=2;i<114;i+=2.4){c.lineWidth=i%3<1?2:1;c.strokeStyle=rng()>.42?'rgba(199,201,111,.38)':'rgba(36,66,34,.4)';c.beginPath();c.arc(454,482,i,0,TAU);c.stroke();}
    c.fillStyle='rgba(169,168,77,.4)';c.beginPath();c.moveTo(454,482);c.arc(454,482,114,-1.3,.18);c.fill();
    c.strokeStyle='#d3bb7d';c.lineWidth=1.3;path(c,[[454,482],[544,550]]);c.stroke();c.restore();
    const creek=[];for(let y=-6;y<1034;y+=5)creek.push([creekX(y),y]);
    c.lineJoin='round';for(const [w,color] of [[14,'#536448'],[8,'#4b5a49'],[3,'#7b9687']]){c.strokeStyle=color;c.lineWidth=w;path(c,creek);c.stroke();}
    for(const [x,y] of creek){for(let k=0;k<4;k++){c.fillStyle=rng()>.6?'#677449':'#41563c';c.beginPath();c.arc(x+(rng()-.5)*25,y+(rng()-.5)*8,1+rng()*3,0,TAU);c.fill();}}
    for(let i=0;i<18000;i++){c.fillStyle=i%2?'rgba(255,229,161,.07)':'rgba(37,39,29,.09)';c.fillRect(rng()*SIZE,rng()*SIZE,1+rng()*5,1+rng()*2);}
    for(const [x,y] of [[310,610],[690,352],[165,182],[903,821],[160,722]]){c.fillStyle='#c4b38b';c.fillRect(x-7,y-5,13,9);c.fillStyle='#4e5044';c.fillRect(x-4,y-3,7,4);c.fillStyle='#c3c5b5';c.fillRect(x-5,y-4,7,3);}
  });
}
// A rotation changes the planting inside the property line only. Keep the
// pivot, tramlines, and the southeast-pointing irrigation arm registered.
function plantParcel(c,crop,small=false) {
  // Line weight is a print convention, not a reading about the crop.
  const gap=small?21:12;
  const [shade,leaf,sun]={
    Soybean:['#17573c','#57a748','#b1d870'],
    Wheat:['#ad581c','#e9a837','#ffe699'],
    Sorghum:['#7d2531','#c85332','#ffa775'],
  }[crop];
  const rng=random(71);
  c.save();path(c,boundary,true);c.clip();
  const glow=c.createLinearGradient(324,353,650,648);
  glow.addColorStop(0,sun);glow.addColorStop(.38,leaf);glow.addColorStop(1,shade);
  c.fillStyle=glow;c.fillRect(320,355,365,260);
  for(let x=322;x<679;x+=gap){
    c.fillStyle=shade+(small?'66':'93');c.fillRect(x,357,gap*.22,255);
    c.fillStyle=sun+(small?'58':'9c');c.fillRect(x+gap*.22,357,1.3,255);
  }
  c.beginPath();c.arc(454,482,114,0,TAU);c.fillStyle=glow;c.fill();c.clip();
  c.strokeStyle=shade;c.lineWidth=6;c.stroke();
  for(let r=gap;r<114;r+=gap){
    c.beginPath();c.arc(454,482,r,0,TAU);
    c.lineWidth=gap*.22;c.strokeStyle=shade+(small?'84':'a4');c.stroke();
    c.beginPath();c.arc(454,482,r-gap*.3,0,TAU);
    c.lineWidth=gap*.12;c.strokeStyle=sun+(small?'6a':'9a');c.stroke();
    if(small)continue;
    c.fillStyle=leaf;
    for(let a=0;a<TAU;a+=4/r) c.fillRect(453+r*Math.cos(a),481+r*Math.sin(a),2+rng()*2,2);
  }
  c.fillStyle='#fffcb629';c.beginPath();c.moveTo(454,482);c.arc(454,482,114,-1.3,.64);c.fill();
  c.translate(454,482);c.rotate(.64);
  c.fillStyle='#10201e99';c.fillRect(0,2,115,4);
  c.fillStyle='#ffefbf';c.fillRect(0,small?-2:-1,115,small?4:2);
  for(let x=0;x<114;x+=21)c.fillRect(x,-3,3,6);
  c.beginPath();c.arc(0,0,6,0,TAU);c.fill();c.restore();
}

// The same planimetric print as the survey, with landmarks drawn flat so
// the comparison also works with no engine, or after a lost WebGL context.
function landscape() {
  const map=fieldPlan(), c=map.getContext('2d'), rng=random(282);
  c.fillStyle='#10273965';c.fillRect(0,0,SIZE,SIZE);
  // Paint the shadow of the whole shelterbelt first. Break its sunward edge
  // into overlapping brush marks rather than outlining individual trees.
  function windbreak(points) {
    c.save();c.lineJoin=c.lineCap='round';
    for(const [offset,width,ink] of [[9,19,'#091b2077'],[4,17,'#142c28'],[0,12,'#304932']]){
      c.save();c.translate(offset,offset);path(c,points);c.strokeStyle=ink;c.lineWidth=width;c.stroke();c.restore();
    }
    for(const [x,y] of points){
      c.fillStyle=rng()>.8?'#73783c':'#476334';
      const w=4+rng()*7, h=2+rng()*6;
      path(c,[[x-w,y-2],[x-w*.4,y-h],[x+1,y-h-2],[x+w,y-h*.6],[x+w*.5,y],[x-1,y+2]],true);c.fill();
      c.fillStyle='#9c9d5170';c.fillRect(x-4,y-h,2+rng()*4,1.7);
    }
    c.restore();
  }
  const east=[];
  for(let y=256;y<724;y+=4) east.push([creekX(y)+rng()*9-4,y]);
  windbreak(east);
  for(const [start,end,y] of [[212,587,307],[212,296,653],[438,680,653]]){
    const row=[];
    for(let x=start;x<end;x+=4+rng()*5) row.push([x,y+rng()*6]);
    windbreak(row);
  }
  for(const [x,y] of [[258,559],[583,667],[728,376]]){
    c.fillStyle='#b39764';c.fillRect(x-26,y-15,53,38);
    c.fillStyle='#1c2425aa';c.fillRect(x-9,y,45,30);
    c.fillStyle='#9f3019';c.fillRect(x-19,y,38,17);
    c.fillStyle='#fce4b4';c.fillRect(x-21,y-17,42,17);
    c.fillStyle='#bbc2b1';c.fillRect(x-21,y-10,42,11);
    c.fillStyle='#302829';c.fillRect(x-4,y+5,9,12);
    c.fillStyle='#979783';c.fillRect(x-30,y-13,10,25);
    c.fillStyle='#ffeabf';c.beginPath();c.arc(x-25,y-14,6,0,TAU);c.fill();
    windbreak(Array.from({length:6},(_,i)=>[x+31+rng()*5,y-23+8*i]));
  }
  return map;
}
// A pressed specimen beside the print gives each crop a silhouette as well
// as a color: a soybean trifoliate, a wheat spike, or a sorghum panicle.
function specimen(c,crop) {
  const soy=crop==='Soybean', wheat=crop==='Wheat';
  const ink=soy?'#bbed81':wheat?'#ffda79':'#ff9871';
  c.save();c.resetTransform();c.translate(907,c.canvas.height/2+139);
  c.beginPath();c.arc(0,0,87,0,TAU);c.fillStyle='#0c1920f5';c.fill();
  c.strokeStyle=ink;c.lineWidth=3;c.stroke();
  c.rotate(.27);c.lineCap='round';c.lineWidth=6;
  path(c,[[0,62],[0,soy?-12:-49]]);c.stroke();
  function leaf(x,y,angle,w,h,color){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h);
    c.fillStyle=color;c.beginPath();c.moveTo(0,0);
    c.bezierCurveTo(-.72,-.13,-.56,-.77,0,-1);
    c.bezierCurveTo(.56,-.77,.72,-.13,0,0);c.fill();c.restore();
  }
  if(soy){
    leaf(0,-6,0,44,62,ink);
    for(const s of [-1,1]) leaf(0,7,s*1.24,38,68,s>0?ink:'#7cca76');
    for(const s of [-1,1]) leaf(0,32,s*1.85,17,45,'#7cca76');
  }else{
    for(const s of [-1,1]) leaf(0,56,s*.91,16,66,wheat?'#e6ad4f':'#b5ce74');
    if(wheat){
      leaf(0,-39,0,14,30,ink);
      for(const s of [-1,1]) for(let i=0;i<5;i++) leaf(s*3,27-i*15,.84*s,11,30,s>0?ink:'#e6ad4f');
    }else{
      const rng=random(12);
      for(let y=-55;y<=16;y+=8)for(let x=y*.24-14;x<14-y*.24;x+=9){
        c.fillStyle=rng()>.45?ink:'#d85b40';c.beginPath();c.arc(x,y+rng()*4,6,0,TAU);c.fill();
      }
    }
  }
  c.restore();
}
// The layer key is printed on the end of the measuring rail, not on the
// viewport. The same artwork is used on the raised key and the flat print.
function layerKey(){
  return canvas(160,160,c=>{
    c.fillStyle='#122d34';c.fillRect(0,0,160,160);
    c.strokeStyle='#bdfdef';c.lineJoin='round';c.lineWidth=7;c.strokeRect(6,6,148,148);
    path(c,[[28,62],[80,33],[132,62],[80,91]],true);c.fillStyle='#bdfdef';c.fill();
    for(const y of [81,102]){path(c,[[28,y],[80,y+28],[132,y]]);c.stroke();}
  });
}
// Registered contour plate shared by the lens and the paper survey. These
// bands illustrate the comparison tool, not readings from the Earth maps.
function contours(){
  return canvas(712,500,(c,w,h)=>{
    const data=c.createImageData(w,h),px=data.data;
    const gradient=[[26,68,83],[26,119,118],[89,164,111],[194,188,91],[220,118,57]];
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=i/w,y=j/h;
      const value=.49+.21*Math.sin(5.1*x+4.5*y+.8*Math.sin(6*y))+.17*Math.cos(7.2*x-3.6*y)+.12*Math.sin(8*y-1.1*Math.cos(8*x));
      const band=Math.min(3.999,Math.max(0,value*4)),k=Math.floor(band),u=band-k;
      const ink=Math.abs(value*13-Math.round(value*13))<.045?38:0;
      const index=(j*w+i)*4;
      for(let channel=0;channel<3;channel++)px[index+channel]=gradient[k][channel]*(1-u)+gradient[k+1][channel]*u+ink;
      px[index+3]=255;
    }
    c.putImageData(data,0,0);
  });
}
function register(field){
  const c=field.getContext('2d');
  c.translate(field.width/2,field.height/2);c.transform(1.74,.09,-.28,1.51,0,0);c.translate(-500,-484);
  return c;
}
window.NightVisits.parcelView=(field,survey=false,plain=false)=>{
  const map=landscape(),c=register(field);
  return (crop,small=false)=>{
    if(survey){
      c.fillStyle=c.createPattern(map,'repeat');c.fillRect(-500,-500,2000,2000);
    } else c.drawImage(map,0,0);
    path(c,boundary,true);c.lineJoin='round';c.lineWidth=11;c.strokeStyle='#101e23ce';c.stroke();
    c.lineWidth=6;c.strokeStyle='#ffefc3';c.stroke();
    plantParcel(c,crop,small);
    // The planting table puts crop specimens on the seed packets instead.
    if(!survey){if(!plain)specimen(c,crop);return;}
    c.fillStyle='#163334';c.fillRect(322,335,356,19);
    c.fillStyle='#bdfdef';for(let i=0;i<25;i++)c.fillRect(322+i*14,338,1,i%4?7:13);
    c.drawImage(layerKey(),629,307,66,66);
  };
};
// Slide a separate transparent print. Scrubbing never redraws the landscape.
window.NightVisits.parcelLayer=field=>{
  const c=register(field),signal=contours();
  path(c,boundary,true);c.clip();
  return cut=>{
    c.clearRect(315,350,375,270);
    if(cut>0)c.drawImage(signal,0,0,cut*712,500,322,359,cut*356,250);
    c.fillStyle='#bdfdef';c.fillRect(320+cut*356,357,4,256);
  };
};
window.NightVisits.buildSoilsense=function buildSoilsense(T,scene,{aspect=1.6}={}) {
  const rng=random(97431);
  const root=new T.Group();root.name='Parcel 07 · illustrated survey';scene.add(root);
  const anchors={},targets={}, V=a=>new T.Vector3(...a), boxGeo=new T.BoxGeometry();
  const paint=(color,extra={})=>new T.MeshBasicMaterial({color,...extra});
  function texture(image){const m=new T.CanvasTexture(image);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;return m;}
  function group(parent,name,id){const o=new T.Group();o.name=name;if(id)o.userData.destination=id;parent.add(o);return o;}
  function mesh(parent,geo,mat,pos=[0,0,0]){const o=new T.Mesh(geo,mat);o.position.set(...pos);parent.add(o);return o;}
  function box(p,x,y,z,w,h,d,m){const o=mesh(p,boxGeo,m,[x,y,z]);o.scale.set(w,h,d);return o;}
  function line(p,points,color,closed=false){const g=new T.BufferGeometry().setFromPoints(points.map(V));const o=new (closed?T.LineLoop:T.Line)(g,new T.LineBasicMaterial({color}));o.raycast=()=>{};p.add(o);return o;}
  function pin(id,g,focus,offset=focus){g.updateWorldMatrix(true,false);targets[id]=g.localToWorld(V(focus)).toArray();anchors[id]=g.localToWorld(V(offset)).toArray();}
  function label(p,w,h,x,y,z,large,small){const tex=texture(canvas(512,128,c=>{c.fillStyle='#15262b';c.fillRect(0,0,512,128);c.fillStyle='#e3b968';c.fillRect(0,0,10,128);c.font='bold 57px monospace';c.fillStyle='#ece6c6';c.fillText(large,22,65);c.font='25px monospace';c.fillStyle='#a4c5bd';c.fillText(small,24,104);}));return mesh(p,new T.PlaneGeometry(w,h),paint(0xffffff,{map:tex}),[x,y,z]);}
  const mapImage=fieldPlan(), land=texture(mapImage);land.wrapS=land.wrapT=T.RepeatWrapping;
  const step=1/58;
  const ground=(u,v,lift=0)=>[(u-512)*step,lift,(v-512)*step];
  function footprint(p,id){const face=group(p,'Chamfered pivot parcel 07',id);
    const pts=boundary.map(([u,v])=>ground(u,v,.028));
    const geo=new T.BufferGeometry().setFromPoints(pts.map(V));geo.setIndex([0,2,1,0,3,2,0,4,3]);
    mesh(face,geo,paint('#ffde87',{side:T.DoubleSide,transparent:true,opacity:.055,depthWrite:false}));
    line(face,pts,'#ffdf88',true);return face;
  }
  const {crops,crop,season,plan}=Nightfall.rotation;
  scene.background=new T.Color('#20364b');scene.fog=new T.FogExp2('#20364b',.029);
  // A small landscape built in the survey's own pixel coordinates. Bake
  // long shadows into the print so the wipe stays clear of adjacent trees.
  const c=mapImage.getContext('2d');
  plantParcel(c,crop);
  const light=new T.DirectionalLight(0xffda92,3.25);light.position.set(-6,4,-3);
  scene.add(light,new T.HemisphereLight(0xc0dbff,0x725433,1.37));
  const canopies=[],buildings=[],towers=[];
  function shadow(u,v,w,length){
    c.fillStyle='rgba(9,23,29,.48)';c.beginPath();c.ellipse(u+length*.8,v+length*.4,length,w,.47,0,TAU);c.fill();
  }
  function tree(u,v,r){
    if(Math.abs(u-678)<42 && Math.abs(v-350)<51)return; // Keep the layers key clear.
    const h=r*(1.3+rng()*1.4);
    shadow(u,v,r,h);
    canopies.push([u,v,h*.54,r,h*.64,r*.94,[0x4a612d,0x667536,0x3a5834,0xb69235,0x42694a][Math.floor(rng()*5)],rng()*3]);
  }
  // Stream banks, windbreaks and gaps for the service roads.
  for(let v=7;v<1016;v+=2.2)tree(creekX(v)+(rng()<.5?-1:1)*(4+rng()*11),v,2+rng()*4.7);
  for(const [v,a,b] of [[196,84,620],[299,250,591],[620,39,306],[702,260,919],[833,94,640]]){
    for(let u=a;u<b;u+=4+rng()*4) if(rng()>.19 && Math.abs(u-creekX(v))>12)tree(u,v+rng()*5,3+rng()*5);
  }
  for(const u of [147,303,697,911])for(let v=30;v<1000;v+=7+rng()*8){
    if((v<315||v>695||u<200||u>680)&&rng()>.38)tree(u,v,3.6+rng()*4);
  }
  for(const [x,z] of [[258,559],[629,232],[583,667],[197,342],[829,466],[404,791],[519,95]]){
    shadow(x,z,17,23);c.fillStyle='#ac8b5e';c.fillRect(x-19,z-14,41,33);
    buildings.push([x,z,6,29,12,18,0x9f3726],[x-5,z+9,4,9,8,1,0x40282b],
      [x+7,z+9,6,5,4,1,0xffd58b],[x+19,z-6,4,2,8,2,0x553126]);
    for(const s of [-1,1]){
      buildings.push([x,z+5*s,14,33,1.6,12,0x627786,.46*s]);
      const u=x-22,v=z+s*6;shadow(u,v,5,20);
      towers.push([u,v,9,5,18,5,0xc2bb99],[u,v,18.5,5.5,1.8,5.5,0x37444b],
        [u,v,20,4,2,4,0xdedabe],[u,v,21.5,2.7,1,2.7,0xc2bbc0]);
    }
    for(let i=0;i<8;i++)tree(x+26+rng()*10,z-20+rng()*36,4+rng()*4);
  }
  function plant(rows,geometry){
    const batch=new T.InstancedMesh(geometry,new T.MeshLambertMaterial({flatShading:true}),rows.length);
    const pose=new T.Object3D(),tint=new T.Color();
    rows.forEach(([x,z,y,w,h,d,color,angle=0],i)=>{
      pose.position.set(...ground(x,z,y*step));
      if(rows===canopies)pose.rotation.y=angle;else pose.rotation.x=angle;
      pose.scale.set(w*step,h*step,d*step);pose.updateMatrix();
      batch.setMatrixAt(i,pose.matrix);batch.setColorAt(i,tint.set(color));
    });
    // Context only: don't intercept the parcel's physical pick targets.
    batch.raycast=()=>{};root.add(batch);
  }
  plant(canopies,new T.IcosahedronGeometry(1));plant(buildings,boxGeo);plant(towers,new T.CylinderGeometry(1,1,1,12));
  const dusk=c.createRadialGradient(483,487,135,487,510,530);
  dusk.addColorStop(0,'rgba(255,198,91,.04)');dusk.addColorStop(.52,'rgba(15,39,50,.12)');dusk.addColorStop(1,'rgba(8,28,45,.63)');
  c.fillStyle=dusk;c.fillRect(0,0,SIZE,SIZE);
  const floor=mesh(root,new T.PlaneGeometry(110,110),paint(0xffffff,{map:land}));floor.rotation.x=-Math.PI/2;
  const repeat=110/(SIZE*step);land.repeat.set(repeat,repeat);land.offset.set((1-repeat)/2,(1-repeat)/2);
  const field=footprint(root,'problem');pin('problem',field,ground(454,482,.036),ground(454,466,.05));
  const fieldTag=label(field,1.79,.44,...ground(367,327,.036),'PARCEL 07',`${plan.toUpperCase()} / ${season} ${crop.toUpperCase()}`);fieldTag.rotation.x=-Math.PI/2;
  // A registered analytical print, clipped to the actual polygon, not a tint on
  // the entire camera. Contour bands and halftone cells are illustrative only.
  const pts=boundary.map(([u,v])=>ground(u,v,.043));const geo=new T.BufferGeometry().setFromPoints(pts.map(V));geo.setIndex([0,2,1,0,3,2,0,4,3]);
  geo.setAttribute('uv',new T.Float32BufferAttribute(boundary.flatMap(([u,v])=>[(u-322)/356,(v-359)/250]),2));
  const signal=new T.ShaderMaterial({
    uniforms:{cut:{value:0},bands:{value:texture(contours())}},
    vertexShader:`varying vec2 pos;void main(){pos=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 pos;uniform float cut;uniform sampler2D bands;
      void main(){
        if(pos.x>cut)discard;
        gl_FragColor=texture2D(bands,vec2(pos.x,1.-pos.y));
        #include <colorspace_fragment>
      }`});
  mesh(root,geo,signal).raycast=()=>{};
  const wipe=group(root,'Registration rail and moving blade','engineering'), mint=paint('#c2fff2'),dark=paint('#203e40');
  const [left,,back]=ground(322,350),[right]=ground(678,350);
  box(wipe,(left+right)/2,.055,back,right-left+.25,.07,.105,dark);
  for(let i=0;i<=24;i++){const x=left+(right-left)*i/24;box(wipe,x,.10,back,.016,.02,i%4===0?.22:.09,mint);}
  const keySize=Math.max(.55,Math.min(1.1,.55/aspect));
  box(wipe,right,.125,back,keySize,.15,keySize,dark);
  mesh(wipe,new T.PlaneGeometry(keySize,keySize),paint(0xffffff,{map:texture(layerKey())}),[right,.207,back]).rotation.x=-Math.PI/2;
  pin('engineering',wipe,[right,.21,back],[right,.23,back-.22]);
  const blade=box(wipe,0,.082,0,.035,.07,1,mint),handle=box(wipe,0,.14,back,.20,.12,.30,mint);
  const plate=group(root,'Three seasons on Parcel 07','problem');
  const ink=paint('#232e31');
  for(let i=0;i<3;i++){
    const holder=group(plate,`Capture ${i+1}`);holder.position.set(-2.45+i*.9,.17+i*.033,2.57+.07*Math.abs(i-1));holder.rotation.y=(i-1)*-.075;
    box(holder,0,0,0,1.03,.095,1.02,ink);
    const image=texture(canvas(220,220,c=>{
      c.fillStyle=i+1===season?'#ffda97':'#e9e2c9';c.fillRect(0,0,220,220);
      c.save();c.translate(7,7);c.scale(206/407,164/310);c.translate(-296,-340);
      c.drawImage(mapImage,296,340,407,310,296,340,407,310);
      plantParcel(c,crops[i]);c.restore();
      c.fillStyle='#172a30';c.font='bold 23px monospace';c.fillText(`${i+1} ${crops[i].toUpperCase()}`,12,202);
    }));
    mesh(holder,new T.PlaneGeometry(1,.99),paint(0xffffff,{map:image}),[0,.051,0]).rotation.x=-Math.PI/2;
  }
  const update=(_t,state={})=>{const layer=Number.isFinite(state.layer)?Math.min(1,Math.max(0,state.layer)):.5;signal.uniforms.cut.value=layer;
    const u=322+356*layer,tip=ground(u,359+Math.max(0,u-596))[2],end=ground(u,609)[2];blade.position.set(left+(right-left)*layer,.083,(tip+end)/2);blade.scale.z=end-tip;handle.position.x=blade.position.x;};update(0);
  const zoom=Math.max(1,1.01/aspect);return {eye:[.52*zoom,6.65*zoom,5.9*zoom],aim:[-.17,0,-.15],anchors,targets,update};
};
})();