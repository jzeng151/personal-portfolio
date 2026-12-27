// Wellspring before and after the siege. One survey in metres, Y up.
window.buildWellspring = function buildWellspring(T, renderer, storyVisit = false, prepare = false) {
  const {sin,cos,PI}=Math, tau=PI*2;
  const V=(x,y,z)=>new T.Vector3(x,y,z);
  const box=new T.BoxGeometry(), rock=new T.DodecahedronGeometry(1),
    sphere=NightQuality.low?new T.SphereGeometry(1,8,6):new T.SphereGeometry(1,12,8), pole=new T.CylinderGeometry(1,1,1,8),
    cone=new T.ConeGeometry(1,1,9), skirt=new T.CylinderGeometry(.48,1,1,12),
    ring=new T.TorusGeometry(1,.075,6,32),bezel=storyVisit?new T.TorusGeometry(1,.075,4,16):ring;
  function canvas(w,h,paint) {
    const c=NightQuality.paint(w,h,paint);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return map;
  }
  const halo=canvas(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    for(const [x,a] of [[0,1],[.09,.72],[.27,.26],[.6,.07],[1,0]]) g.addColorStop(x,`rgba(255,255,255,${a})`);
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  // Brushwork belongs to the objects: grain, limestone, leaded glass and
  // woven borders all turn and take light with their meshes.
  let brushSeed=149;
  const brush=()=>((brushSeed=Math.imul(brushSeed,16807)>>>0)/4294967296);
  // Dry brush over wet colour. Repeat bristles along the direction of a
  // larger stroke, not a field of independent screen-space noise.
  function scumble(c,w,h,count){
    c.save();
    for(let j=0;j<count;j++){
      const x=brush()*w,y=brush()*h,d=(2+brush()**2*21)*w/256,k=.45*sin(y*.077+x*.019);
      c.strokeStyle=['#ffe28d2c','#35273a32','#00232b30','#fff7c924'][j%4];
      c.beginPath();
      for(let i=0;i<4;i++){
        const a=brush()*d*.35,b=brush()*d*.27;
        c.moveTo(x+a,y+b+k*a);c.lineTo(x+d-a,y+b+k*(d-a));
      }
      c.lineWidth=.5+brush()*1.32;c.stroke();
    }
    c.restore();
  }
  // The paired petals are the town's weaver's mark. One Jacquard chart
  // dresses the hanging standards, counter cloths and curved valances.
  function embroider(c,cx,cy,r,ink){
    c.save();c.translate(cx,cy);c.scale(r/100,r/100);
    c.strokeStyle=c.fillStyle=ink;c.lineWidth=3;
    for(const sign of [-1,1]){
      c.save();c.scale(sign,1);
      for(const y of [-1,1]){
        c.save();c.scale(1,y);
        c.beginPath();c.moveTo(0,106);c.bezierCurveTo(7,54,76,92,87,5);
        c.moveTo(0,106);c.bezierCurveTo(10,74,98,87,93,21);
        c.moveTo(80,94);c.bezierCurveTo(97,86,89,74,79,83);c.bezierCurveTo(65,96,52,69,54,56);c.stroke();
        c.beginPath();c.moveTo(84,54);c.bezierCurveTo(88,17,62,30,72,4);c.bezierCurveTo(56,32,72,43,84,54);c.fill();
        c.beginPath();c.moveTo(10,83);c.quadraticCurveTo(17,57,51,51);c.quadraticCurveTo(26,74,10,83);c.fill();
        c.restore();
      }
      c.restore();
    }
    for(const radius of [42,48,62]){c.beginPath();c.arc(0,0,radius,0,tau);c.stroke();}
    for(let j=0;j<24;j++){
      c.rotate(PI/12);c.fillRect(-1.5,-58,3,6);
      if(j%3===0){c.beginPath();c.moveTo(0,-77);c.lineTo(5,-62);c.lineTo(-5,-62);c.fill();}
    }
    c.beginPath();c.moveTo(-36,13);c.lineTo(-17,-15);c.lineTo(-3,-2);c.lineTo(15,-25);c.lineTo(35,13);c.fill();
    c.restore();
  }
  const wood=canvas(256,512,(c,w,h)=>{
    c.fillStyle='#eacbb1';c.fillRect(0,0,w,h);
    for(let j=0;j<270;j++){
      const x=brush()*w,y=brush()*h;
      c.strokeStyle=j%3?'#58263a28':'#ffefd764';c.lineWidth=.6+brush()*3;
      c.beginPath();c.moveTo(x,y-260);c.bezierCurveTo(x+5,y-50,x-12,y+25,x,y+280);c.stroke();
    }
    for(const x of [0,w-5]){c.fillStyle='#55223655';c.fillRect(x,0,5,h);}
  });
  const mineral=canvas(256,256,(c,w,h)=>{
    c.fillStyle='#ebe6df';c.fillRect(0,0,w,h);
    for(let i=0;i<5400;i++){
      const r=i<500?8:1.6;
      c.fillStyle=i%2?'#59324c12':'#ffffee3b';c.fillRect(brush()*w,brush()*h,r*brush()*2,r*brush());
    }
    c.strokeStyle='#48374943';c.lineWidth=9;c.strokeRect(0,0,w,h);
    c.strokeStyle='#fff9dcaf';c.lineWidth=3;c.strokeRect(6,6,w-12,h-12);
    if(storyVisit){
      scumble(c,w,h,930);
      const wash=c.createLinearGradient(0,0,5,h);
      wash.addColorStop(0,'#6848222d');wash.addColorStop(.16,'#ffffe333');wash.addColorStop(.63,'#bca38513');wash.addColorStop(1,'#00162867');
      c.fillStyle=wash;c.fillRect(0,0,w,h);
      for(let i=0;i<18;i++){
        c.strokeStyle=i%2?'#3a342c33':'#fae99938';c.lineWidth=.52+brush();
        c.beginPath();let x=brush()*w,y=brush()*h;c.moveTo(x,y);
        for(let j=0;j<26;j++){x+=brush()*10;y+=(brush()-.34)*11;c.lineTo(x,y);}c.stroke();
      }
    }
  });
  // Clear shards are cut out of the same leaded lights that glow at dusk.
  // The unlit recess behind them is visible through the missing glass.
  function glazing(ruined,breaks,reflected=false) {
    const map=canvas(192,256,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,36,h);
      g.addColorStop(0,ruined?'#324d66':'#a45336');
      g.addColorStop(.46,ruined?'#9ccbdd':'#ffdea1');
      g.addColorStop(1,ruined?'#43637a':'#fffcec');
      c.fillStyle=g;c.fillRect(0,0,w,h);
      for(let i=-5;i<9;i++)for(const s of [-1,1]){
        c.strokeStyle=ruined?'#1e344cbd':'#702d3a78';c.lineWidth=3;
        c.beginPath();c.moveTo(i*48,0);c.lineTo(i*48+s*192,h);c.stroke();
      }
      c.strokeStyle=ruined?'#e6fcff77':'#fff4bf';c.lineWidth=4;c.strokeRect(7,7,w-14,h-14);
      if(storyVisit){
        // Iris transom: the same lead seams survive in the shattered bays.
        c.strokeStyle=ruined?'#192633':'#452e2a';c.lineWidth=7;
        for(const s of [-1,1]){
          c.beginPath();c.moveTo(96,187);c.bezierCurveTo(96+s*14,95,96+s*78,101,96+s*92,71);
          c.moveTo(96,107);c.bezierCurveTo(96+s*61,92,96+s*40,48,96,6);c.stroke();
          c.beginPath();c.moveTo(96+s*43,256);c.lineTo(96+s*43,74);c.stroke();
        }
        c.beginPath();c.arc(96,59,16,0,tau);c.fillStyle=ruined?'#81b6c0':'#ffdb84';c.fill();c.stroke();
        c.beginPath();c.moveTo(96,105);c.lineTo(96,256);c.stroke();
        if(reflected){
          const glow=c.createLinearGradient(0,0,w,h*.42);
          glow.addColorStop(0,'#fee9cb20');glow.addColorStop(.62,'#ffefcadb');glow.addColorStop(1,'#fae1ae55');
          c.fillStyle=glow;c.fillRect(0,0,w,h);
        }
        c.globalCompositeOperation='destination-in';c.beginPath();c.roundRect(0,0,w,h,[96,96,0,0]);c.fill();
        c.globalCompositeOperation='source-over';
      }
      if(!breaks)return;
      // Fail along a few individual lead seams, not a repeated impact symbol.
      const [cx,cy,edge]=[
        [48,157,[[0,80],[25,95],[48,64],[47,107],[73,135],[61,154],[89,189],[66,201],
          [78,228],[52,216],[32,255],[18,217],[0,233]]],
        [126,130,[[102,0],[125,47],[146,60],[157,45],[174,84],[192,68],[192,214],
          [164,224],[146,195],[108,236],[121,193],[82,158],[95,127],[72,99],[115,78]]],
        [108,206,[[0,184],[40,207],[48,168],[65,179],[89,128],[110,152],[126,103],
          [142,126],[135,148],[156,165],[173,151],[192,163],[192,256],[0,256]]],
        [135,151,[[98,108],[119,115],[142,68],[173,99],[160,121],[188,152],[161,170],
          [151,209],[131,189],[98,215],[116,171],[101,151]]],
      ][breaks-1];
      c.beginPath();
      for(const [x,y] of edge)c.lineTo(x,y);
      c.closePath();c.lineJoin='bevel';c.lineWidth=4;c.strokeStyle='#cef3ff';c.stroke();
      c.globalCompositeOperation='destination-out';c.fill();
      c.globalCompositeOperation='source-atop';
      for(let i=0;i<6;i++){
        const a=tau*i/6+breaks*.72;
        c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+90*cos(a),cy+115*sin(a));
        c.lineTo(cx+119*cos(a+.15),cy+147*sin(a+.15));c.lineTo(cx+222*cos(a),cy+280*sin(a));
        c.lineWidth=4;c.strokeStyle='#142443';c.stroke();c.lineWidth=1.5;c.strokeStyle='#efffff';c.stroke();
      }
    });
    return new T.MeshBasicMaterial({map,alphaTest:.5});
  }
  const shingles=canvas(256,384,(c,w,h)=>{
    c.fillStyle='#553849';c.fillRect(0,0,w,h);
    for(let i=-1;i<8;i++)for(let j=-1;j<12;j++){
      const x=i*32,y=(j+(i&1)*.5)*32;
      c.beginPath();c.roundRect(x,y,36,31,[6,1,1,6]);
      c.fillStyle=`hsl(12 23% ${67+brush()*19}%)`;c.fill();
      c.fillStyle='#fff2c757';c.fillRect(x+3,y+4,2,22);
    }
  });
  const weave=canvas(256,256,(c,w,h)=>{
    c.fillStyle='#fbe9dc';c.fillRect(0,0,w,h);
    for(let i=0;i<256;i+=3){c.fillStyle='#753a3a1c';c.fillRect(i,0,1,h);c.fillRect(0,i,w,1);}
    for(const i of [7,14,234,243]){c.fillStyle='#8c462b8c';c.fillRect(0,i,w,4);}
    c.translate(0,128);c.rotate(PI/4);c.strokeStyle='#fff3bf';c.lineWidth=5;
    for(let i=0;i<8;i++)c.strokeRect(i*23-11,-i*23-11,22,22);
  });
  const stone=canvas(2048,2048,(c,w,h)=>{
    let seed=791;
    const r=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
    c.fillStyle=storyVisit?'#101a25':'#594a44';c.fillRect(0,0,w,h);c.translate(w/2,h/2);
    for(let row=1;row<85;row++) {
      const radius=row*19,count=Math.ceil(radius*tau/35),step=tau/count;
      c.save();c.rotate(r()*step);
      for(let i=0;i<count;i++) {
        c.rotate(step);
        const light=46+r()*21, width=radius*step-1.5-r()*1.2;
        c.beginPath();c.roundRect(-width/2,radius,width,17,2+r()*3);
        c.fillStyle=storyVisit?`hsl(${183+r()*42} ${7+r()*12}% ${light-17}%)`:`hsl(${19+r()*17} ${8+r()*13}% ${light}%)`;c.fill();
        c.fillStyle='#fff5dc69';c.fillRect(-width/2+3,radius+1,width-6,1);
        c.fillStyle='#3b282338';c.fillRect(-width/2+2,radius+14,width-4,2);
      }
      c.restore();
    }
    for(let i=0;i<56000;i++) {c.fillStyle=i%2?'#f5dabf25':'#39262326';c.fillRect(2048*r()-1024,2048*r()-1024,1+r()*3,2);}
    // Ambient contact and bounced light in the plaza's survey coordinates.
    c.scale(w/34,h/34);
    if(storyVisit){
      // Broken star inlaid in the paving. The gilt points and small pools
      // of lamplight are in metres, not anchored to the viewing angle.
      c.save();
      for(const r of [2.39,2.45,2.78,3.8,3.9,5.447]){
        c.strokeStyle='#cab57796';c.lineWidth=.023;
        c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
      }
      for(let i=0;i<32;i++){
        c.rotate(PI/16);const L=i%4?3.5:4.64;
        c.fillStyle='#0a1f2fb2';c.strokeStyle='#bba266bd';c.lineWidth=.018;
        c.beginPath();c.moveTo(0,2.51);c.lineTo(.109,2.83);c.lineTo(0,L);c.lineTo(-.109,2.83);c.closePath();c.fill();c.stroke();
        c.fillStyle='#f6be5da9';c.fillRect(-.014,2.92,.03,.23);
      }
      for(let j=0;j<2700;j++){
        const x=(r()-.5)*14,z=(r()-.5)*15;
        c.fillStyle=j%5?'#18232c36':'#fff5cf57';c.fillRect(x,z,.01+r()**3*.28,.01+r()*.027);
      }
      c.restore();
    }
    function wash(x,z,rx,rz,tint){
      c.save();c.translate(x,z);c.scale(rx,rz);
      const shade=c.createRadialGradient(0,0,.22,0,0,1);
      shade.addColorStop(0,tint);shade.addColorStop(1,'#1c162300');
      c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore();
    }
    for(const s of [-1,1]){
      wash(s*6,0,2.5,23,'#190f26fa');
      if(storyVisit){
        for(const z of [2.96,-.44,-3.4])wash(s*2.74,z,.83,2.06,'#ffaa4a76');
        wash(s*3.01,-.44,.74,.59,'#001126f0');
      }else for(let z=10;z>-8;z-=3.69)wash(s*2.6,z,1.45,1.84,'#ffc25697');
    }
    for(const [x,z] of [[-3.69,1.19],[3.74,.52],[-3.63,-3.4],[0,0],[0,10]])wash(x,z,x?2:3.1,x?1.95:3.1,'#190e24ff');
    if(storyVisit){
      for(const [x,z] of [[-3.69,1.19],[3.74,.52],[-3.63,-3.4]]){
        for(const s of [-1,1])wash(x+s*1.122*cos(.91)-.702*sin(Math.sign(x)*.91),z+.702*cos(.91)+s*1.122*sin(Math.sign(x)*.91),.43,.38,'#0a0e19ff');
      }
      for(const s of [-1,1])wash(s*2.966,3.107,.69,.52,'#0b0d17fe');
    }
  });
  // The jug stays on the coping. Only the Original edition uses a trough.
  const jugBase=V(.44,.63,1.56);
  const trough=V(-3.12,.30,1.01),radius=.94;
  const scorched=canvas(2048,2048,(c,w,h)=>{
    c.drawImage(stone.image,0,0,w,h);c.translate(w/2,h/2);c.scale(w/34,h/34);
    for(const [x,z,r] of [[0,0,2.7],[3.3,1.8,2.9],[-4.7,-1,3.1],[.8,4.85,1.34],[-.4,-5,2.8],[2.4,10,1.87],[-3.8,9,1.6]]){
      c.save();c.translate(x,z);
      for(let n=0;n<38;n++){
        const a=brush()*tau,d=brush()*r*.84,l=(.21+brush()*.45)*r;
        c.save();c.translate(d*cos(a),d*sin(a));c.rotate(a);c.scale(l,l*.61);
        const g=c.createRadialGradient(0,0,.11,0,0,1);
        g.addColorStop(0,'#17121bb0');g.addColorStop(.58,'#301d183e');g.addColorStop(1,'#44343400');
        c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
      }
      for(let i=0;i<12;i++){
        let a=brush()*tau,px=0,pz=0;
        for(let j=0;j<13;j++){
          a+=brush()*.97-.48;
          const d=(.053+.082*brush())*r;
          c.beginPath();c.moveTo(px,pz);px+=d*cos(a);pz+=d*sin(a);c.lineTo(px,pz);
          c.lineWidth=.014+.004*(13-j);c.strokeStyle='#17111ad9';c.stroke();
          c.strokeStyle='#ead4b342';c.lineWidth=.015;c.translate(0,.027);c.stroke();c.translate(0,-.027);
        }
      }
      c.restore();
    }
  });
  const patina=storyVisit&&canvas(512,512,(c,w,h)=>{
    c.fillStyle='#838383';c.fillRect(0,0,w,h);
    scumble(c,w,h,4000);
    for(let i=0;i<23000;i++){
      c.fillStyle=i%2?'#f8f7bf39':'#04182b56';
      const x=brush()*w,y=brush()*h;c.fillRect(x,y,1+brush()**3*8,.6+brush()*1.5);
    }
  });
  if(patina){patina.wrapS=patina.wrapT=T.RepeatWrapping;patina.colorSpace=T.NoColorSpace;}
  // Rub the recesses cool, catch a thin warm edge in the varnish. Sampling
  // in model space keeps the brush marks pinned through camera transitions.
  function varnish(material){
    material.onBeforeCompile=shader=>{
      shader.uniforms.etch={value:patina};
      shader.vertexShader='varying vec2 strokes;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec4 grainPos=vec4(position,1.);
        #ifdef USE_INSTANCING
          grainPos=instanceMatrix*grainPos;
        #endif
        grainPos=modelMatrix*grainPos;
        strokes=.63*(grainPos.xy+grainPos.z*vec2(.53,-.88));`);
      shader.fragmentShader='varying vec2 strokes;uniform sampler2D etch;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 rub=texture2D(etch,strokes).rgb;
        float lip=clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.);
        float drag=clamp(1.65*(rub.r-.49)+.65*(texture2D(etch,strokes*.247).r-.49),-.5,.63);
        outgoingLight*=1.+drag;
        outgoingLight+=vec3(.012,.036,.052)*max(0.,-drag);
        outgoingLight+=vec3(.165,.118,.071)*(lip*lip*lip)*rub.r;
        #include <opaque_fragment>`);
    };
  }
  // The same twelve-ray eclipse die as the choice illustration. A flat
  // impression on a thick blank: the rim, not the face, catches the sun.
  const stamp=storyVisit && new T.MeshBasicMaterial({map:canvas(128,128,c=>{
    c.translate(64,64);c.scale(3,3);
    const copper=c.createLinearGradient(-10,-21,8,20);
    for(const [t,tint] of [[0,'#ffd38a'],[.39,'#e48b48'],[.66,'#c06532'],[1,'#8d3826']])copper.addColorStop(t,tint);
    c.fillStyle=copper;c.fillRect(-22,-22,44,44);
    c.strokeStyle='#60261f';c.lineWidth=2;
    c.beginPath();c.arc(0,0,21,0,tau);c.stroke();
    c.setLineDash([1,3]);c.beginPath();c.arc(0,0,18,0,tau);c.stroke();
    c.fillStyle='#fff1ba';c.fill(new Path2D('M-20-5Q-16-22 1-21L-7-18Z'));
    c.scale(1.1,1.1);c.fillStyle='#153840';c.beginPath();c.arc(0,0,8,0,tau);c.fill();
    c.fillStyle='#ffdc8d';c.fill(new Path2D('M0-6A6 6 0 1 0 6 0A5 5 0 0 1 0-6'));
    const ray=new Path2D('M-1-9Q-3-13 0-15Q0-12 1-10Z');
    for(let i=0;i<12;i++){c.fill(ray);c.rotate(tau/12);}
  })});
  function history(ruined) {
    const scene=new T.Scene(), lamps=[], drift=[];
    let batches=new Map();
    let inCrowd=false,originalProp=false;
    const moss=window.createMoss(T,scene,ruined);
    const toyParts=scene.children.slice();
    // One cached shadow atlas can show two different purchases at once.
    // Keep this small movable prop out of its static bake on story visits.
    if(storyVisit) {
      for(const part of toyParts)part.traverse(node=>{node.castShadow=false;});
    }
    let seed=421;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const pick=a=>a[Math.floor(rand()*a.length)];
    const fog=storyVisit?(ruined?0x80a4ac:0x9baba5):ruined?0xb99b90:0xffb37c;
    scene.background=new T.Color(fog);scene.fog=new T.FogExp2(fog,storyVisit?(ruined?.041:.036):ruined?.041:.031);
    const fill=new T.HemisphereLight(ruined?0xc6d0ec:0xffeaf7,ruined?0x826558:0xb87892,ruined?1.4:1.22);
    const sun=new T.DirectionalLight(ruined?0xffd4ad:0xffd990,ruined?3.38:4.65);
    sun.position.set(-4,9,-10);sun.target.position.set(0,0,1);
    const rim=new T.DirectionalLight(ruined?0xa5c8f2:0xffcdad,ruined?.68:1.02);rim.position.set(3,4,6);
    if(storyVisit){
      fill.color.set(ruined?0x74b8d3:0x83c4dc);fill.groundColor.set(ruined?0x283450:0x364868);
      fill.intensity=ruined?1.14:1.09;
      sun.color.set(ruined?0xffd6a6:0xffcf87);
      sun.position.set(-4.8,8.6,-11);
      rim.color.set(0x9cd0dc);rim.intensity=ruined?.34:.39;
    }
    scene.add(fill,sun,sun.target,rim);
    const shadowSize=NightQuality.low?768:NightQuality.high?1536:1024;
    sun.castShadow=true;sun.shadow.mapSize.set(shadowSize,shadowSize);
    Object.assign(sun.shadow.camera,{left:-11,right:11,top:12,bottom:-12,near:.2,far:38});
    sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.022;sun.shadow.bias=-.00022;
    const matte=new T.MeshLambertMaterial({flatShading:true}), lit=new T.MeshBasicMaterial();
    const timber=new T.MeshLambertMaterial({map:wood}),wall=new T.MeshLambertMaterial({map:mineral}),
      silk=new T.MeshLambertMaterial({map:weave,side:T.DoubleSide}),slate=new T.MeshLambertMaterial({map:shingles}),
      bronze=new T.MeshPhongMaterial({specular:0xffdf96,shininess:28}),
      glaze=new T.MeshPhongMaterial({specular:0xffdbba,shininess:18,emissive:0x5b0905}),
      soft=new T.MeshLambertMaterial();
    if(storyVisit)for(const m of [bronze,wall,timber,silk])varnish(m);
    const gold=ruined?0x978268:storyVisit?0xdeb469:0xffbf55;
    function bounce(x,y,z,hue,power,reach){
      const point=new T.PointLight(hue,power,reach,2);
      point.position.set(x,y,z);scene.add(point);
    }
    if(ruined){
      bounce(-2.48,1.94,1.89,0xf8dfbb,4.1,3.8);
      bounce(.84,1.72,2.13,0xffe0c2,1.9,2.25);
      // The fountain is dark here. Keep its slot at zero intensity so
      // Three can share the market's lighting programs across histories.
      if(storyVisit)bounce(.27,1.89,.57,0x7ce3ea,0,1.49);
    }else if(storyVisit){
      bounce(-3.16,1.97,1.93,0xffb55c,2.5,2.93);
      bounce(.18,1.58,2.26,0xffd18b,1.83,2.27);
      bounce(.27,1.89,.57,0x7ce3ea,.46,1.49);
    }else{
      bounce(-3.06,2.1,1.89,0xffa331,3.5,3.2);bounce(.44,2.34,2.26,0xffb579,2.86,3.9);
      bounce(-1.1,2.76,10.85,0xff9e2c,8,4.5);
    }
    const pen=new T.Object3D(),matrix=new T.Matrix4(),color=new T.Color();
    // Transform local clusters into one instanced draw per shape and finish.
    function put(geo,x,y,z,w,h,d,tint,rx=0,ry=0,rz=0,material=matte) {
      if (!batches.has(material)) batches.set(material,new Map());
      const atlas=batches.get(material);
      if(!atlas.has(geo)) atlas.set(geo,[]);
      pen.position.set(x,y,z);pen.rotation.set(rx,ry,rz,'YXZ');pen.scale.set(w,h,d);pen.updateMatrix();
      atlas.get(geo).push([matrix.clone().multiply(pen.matrix),color.set(tint).clone(),inCrowd,originalProp]);
    }
    function group(x,y,z,yaw,roll,fn) {
      const old=matrix.clone();
      pen.position.set(x,y,z);pen.rotation.set(0,yaw,roll,'YXZ');pen.scale.setScalar(1);pen.updateMatrix();
      matrix.multiply(pen.matrix);fn();matrix.copy(old);
    }
    // Moving props keep local instance batches. They receive the square's
    // light, but never leave a ghost in the cached sun shadow after a choice.
    function prop(parent,build){
      const outer=batches,root=new T.Group();
      batches=new Map();build();
      for(const [material,geos] of batches)for(const [geo,list] of geos){
        const mesh=new T.InstancedMesh(geo,material,list.length);
        list.forEach(([pose,dye],i)=>{mesh.setMatrixAt(i,pose);mesh.setColorAt(i,dye);});
        mesh.receiveShadow=true;root.add(mesh);
      }
      batches=outer;parent.add(root);return root;
    }
    function beam(a,b,r,tint,r2=r,geo=box,finish=matte) {
      const dir=V(...b).sub(V(...a)),mid=V(...a).lerp(V(...b),.5);
      const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.clone().normalize()),'YXZ');
      put(geo,...mid.toArray(),r,dir.length(),r2,tint,rot.x,rot.y,rot.z,finish);
    }
    function light(x,y,z,size,tint,opacity,animate=false) {
      const lamp=new T.Sprite(new T.SpriteMaterial({map:halo,color:tint,opacity,blending:T.AdditiveBlending,depthWrite:false,fog:false}));
      lamp.position.set(x,y,z).applyMatrix4(matrix);lamp.scale.set(size,size,1);scene.add(lamp);
      if(animate) lamps.push({lamp,opacity,size});
    }
    function place(geometry,material,x,y,z) {
      const m=new T.Mesh(geometry,material);m.position.set(x,y,z);scene.add(m);return m;
    }
    // Chased metalwork. Sweep a bevelled lozenge round each pen stroke in
    // its local XY plane. The gilt ridge, oxidised edge and back are part
    // of one indexed relief, including the returns seen from the side.
    const chase=[],hues=[],indices=[];
    const ormolu=ruined?0xb88d63:0xffc366,pearl=ruined?0x8c9c9d:0xffedbc,enamel=ruined?0x19303a:0x12535a;
    function stroke(path,w,tint,end=w,n=16){
      const ridge=new T.Color(tint),edge=ridge.clone().multiplyScalar(.33),back=edge.clone().multiplyScalar(.35);
      let last=path(0),p=last;
      for(let i=0;i<=n;i++){
        const u=i/n,next=path(Math.min(1,(i+1)/n));
        const a=Math.atan2(next[1]-last[1],next[0]-last[0]);
        const radius=typeof w==='number'?w*(1-u)+end*u:w(u);
        const base=chase.length/3;
        for(let j=0;j<4;j++){
          const d=j===0?radius:j===2?-radius:0;
          const q=V(p[0]-d*sin(a),p[1]+d*cos(a),(p[2]||0)+(j===1?.83:j===3?-.76:0)*radius).applyMatrix4(matrix);
          chase.push(q.x,q.y,q.z);
          const dye=j===1?ridge:j===3?back:edge;
          hues.push(dye.r,dye.g,dye.b);
          if(i){
            const x=base+j,y=base+(j+1)%4;
            indices.push(x-4,y-4,x,x,y-4,y);
          }
        }
        last=p;p=next;
      }
    }
    function curl(z,pts,w,tint=ormolu,end=.004,n=16){
      const [x,y,a,b,c,d,e,f]=pts;
      stroke(t=>{
        const s=1-t,l=s*s*s,r=t*t*t,k=3*s*t;
        return [l*x+k*(s*a+t*c)+r*e,l*y+k*(s*b+t*d)+r*f,z];
      },w,tint,end,n);
    }
    function arc(x,y,z,r,w,tint,a=0,sweep=tau,n=32){
      stroke(t=>[x+r*cos(a+t*sweep),y+r*sin(a+t*sweep),z],w,tint,w,n);
    }
    // Sky vault, then true ridgelines. The snow and reflected light on each
    // folded face are baked into one mountain mesh, not the sky texture.
    const sky=canvas(2048,1024,(c,w,h)=>{
      if(storyVisit){
        // The sphere's western seam is behind the houses. Wet-on-wet sky,
        // then wind-combed banks with a dry illuminated edge. All angular
        // detail stays on the vault when the visitor moves the lens.
        const g=c.createLinearGradient(0,195,0,507);
        const colors=ruined?['#060e1f','#152b3c','#345163','#628187','#dcc39a','#c3c0a5']:
          ['#071727','#0e3142','#245163','#78a1a1','#ffe1a5','#ffeaad'];
        [0,.38,.56,.73,.88,1].forEach((p,i)=>g.addColorStop(p,colors[i]));
        c.fillStyle=g;c.fillRect(0,0,w,h);
        for(let j=0;j<74;j++){
          const x=1024+brush()*1024,y=303+brush()*155,L=22+brush()*97;
          c.save();c.translate(x,y);c.rotate(.09-.0006*(x-1450));
          for(let i=0;i<65;i++){
            const d=(brush()-.5)*L,r=brush()*(1-4*d*d/(L*L)),l=L*(.035+r*.36);
            c.fillStyle=i<50?(ruined?'#10213035':'#15364837'):(ruined?'#d7b7921c':'#f8d5982d');
            c.beginPath();c.ellipse(d,i<50?-r*L*.17:brush()*2,l,brush()*(i<50?5:1.1),-.027,0,tau);c.fill();
          }
          c.restore();
        }
        const cx=ruined?1569:1507,cy=ruined?446:454;
        const glare=c.createRadialGradient(cx,cy,2,cx,cy,107);
        glare.addColorStop(0,'#fff5c7');glare.addColorStop(.34,ruined?'#c7855f6a':'#ffe29cbd');glare.addColorStop(1,'#ffac4f00');
        c.fillStyle=glare;c.fillRect(cx-107,cy-107,214,214);
        for(let i=0;i<6700;i++){
          const x=1060+brush()*960,y=290+brush()*210;
          c.fillStyle=i%2?'#efa45015':'#2e3c4717';c.fillRect(x,y,2+brush()*8,.3+brush()*1.9);
        }
        return;
      }
      const g=c.createLinearGradient(0,258,0,502);
      const colors=ruined?['#272133','#3a3543','#736270','#bd8175','#ffdfb1','#c18e72']:
        ['#162748','#2a4988','#86638b','#fc907e','#ffdd90','#fff6bd'];
      [0,.29,.48,.67,.84,1].forEach((p,i)=>g.addColorStop(p,colors[i]));
      c.fillStyle=g;c.fillRect(0,0,w,h);
      for(let i=0;i<1350;i++){
        const x=rand()*w,y=270+rand()*178;
        c.fillStyle=`rgba(255,253,223,${rand()*(ruined?.13:.8)})`;c.fillRect(x,y,1,1);
      }
      for(let i=0;i<228;i++){
        const x=rand()*w,y=312+rand()*158,l=20+rand()*92;
        c.fillStyle=ruined?'#38273036':'#ffbd9b4d';
        for(let j=0;j<12;j++){
          const r=rand()*l*.24,cx=x+rand()*l,cy=y-r*.18+rand()*2;
          c.beginPath();c.ellipse(cx,cy,r*1.85,r*(ruined?.21:.08),-.025,0,tau);c.fill();
          if(cx+r*2>=w){c.beginPath();c.ellipse(cx-w,cy,r*1.85,r*(ruined?.21:.08),-.025,0,tau);c.fill();}
          if(cx<r*2){c.beginPath();c.ellipse(cx+w,cy,r*1.85,r*(ruined?.21:.08),-.025,0,tau);c.fill();}
        }
      }
    });
    const vault=place(new T.SphereGeometry(116,48,32),new T.MeshBasicMaterial({map:sky,side:T.BackSide,fog:false}),0,0,0);
    const vertices=[],pigments=[],mist=new T.Color(storyVisit?(ruined?0xb4b9ad:0xffdfa4):ruined?0xdfac8f:0xffddab);
    function peak(x,z,h,r,broken=false){
      const sides=64,rows=14;
      let last=[];
      for(let j=0;j<=rows;j++){
        const row=[],u=j/rows;
        for(let i=0;i<sides;i++){
          const a=tau*i/sides,fold=sin(7*a+x)*.19+sin(17*a)*.093+sin(27*a)*.054;
          const width=broken?.39+u*u*.61:u;
          const reach=r*width*(1+fold+rand()*.085);
          const px=x+reach*cos(a)+u*1.6+sin(5*u)*(x>0?1.87:-1.51);
          // Teeth of the sheared summit: truncate the eastern peak, leaving
          // two narrow spurs and a deep bite against the sky between them.
          const tooth=(center,width)=>Math.max(0,1-Math.abs(px-center)/width);
          const split=broken?1.14*tooth(1.4,1.5)+1.99*tooth(10.3,2.31)-1.32*tooth(5.11,3.72)+1.1*sin(a*23):0;
          const y=(h+split)*(1-u)-u*2+Math.sqrt(width)*(rand()-.48)*1.84;
          row.push(V(px,y,z+reach*sin(a)*.77));
        }
        if(j)for(let i=0;i<sides;i++){
          const k=(i+1)%sides;
          face(row[i],last[i],row[k]);face(last[i],last[k],row[k]);
        }
        last=row;
      }
      function face(a,b,c){
        const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
        const snow=!broken&&a.y>h*(.84-.25*n.y-.12*rand())&&h>11;
        const light=T.MathUtils.clamp(-.77*n.x+.6*n.y,0,1);
        const shade=new T.Color(snow?(ruined?0x827788:0xc49eca):(ruined?0x231e30:0x44375f));
        if(storyVisit){
          shade.set(snow?(ruined?0x65869b:0x7294a4):(ruined?0x233d4e:0x265167));
          shade.lerp(new T.Color(snow?0xfff0c4:ruined?0x7e8582:0xd79f65),light**2.6);
          // A long stroke down each sunward flank crosses the small facets.
          const depth=1-a.y/h,offset=(a.x-x)/r+.56*depth;
          const width=.035+.18*depth+.033*sin(7*a.y);
          if(!broken&&h>11&&Math.abs(offset)<width)shade.lerp(new T.Color(0xffe3a9),.45*(1-depth));
        }else shade.lerp(new T.Color(snow?(ruined?0xfbe4c5:0xfff4d1):(ruined?0xaf795d:0xfb8960)),light*light);
        for(const point of [a,b,c]){
          vertices.push(point.x,point.y,point.z);
          const air=storyVisit?.05+1.32*Math.pow(Math.max(0,1-point.y/22),2):.88*Math.pow(Math.max(0,1-point.y/16),3);
          const col=shade.clone().lerp(mist,Math.min(.96,air));pigments.push(col.r,col.g,col.b);
        }
      }
    }
    for(const s of [-1,1]){peak(s*22,-53,14,19);peak(s*13,-32,8.2,10);}
    peak(-6.7,-43,16.8,14);peak(5.9,-44,ruined?9.11:18.55,14,ruined);
    peak(-3.86,-40,12.3,8.2);peak(10.36,-43,ruined?6.2:14.45,8.3,ruined);
    const range=new T.BufferGeometry();
    range.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    range.setAttribute('color',new T.Float32BufferAttribute(pigments,3));
    const peaks=place(range,new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide}),0,0,0);
    if(storyVisit){
      // Drag thin veins down the folds of rock. Both ridges are still
      // modelled, including the visible bite out of the eastern summit.
      peaks.material.onBeforeCompile=shader=>{
        shader.uniforms.chalk={value:patina};
        shader.vertexShader='varying vec2 vein;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          vein=vec2(position.x*.17+position.y*.037,position.y*.067+position.z*.043);`);
        shader.fragmentShader='varying vec2 vein;uniform sampler2D chalk;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          float grit=texture2D(chalk,vein).g+texture2D(chalk,vein*.37).r-1.;
          outgoingLight*=1.+grit*.31;
          #include <opaque_fragment>`);
      };
    }
    const far=new T.MeshBasicMaterial({fog:false});
    const leaf=new T.OctahedronGeometry(),twig=new T.CylinderGeometry(.64,1,1,7);
    // Crossed rows of individually brushed boughs break up the far ridge.
    const needles=canvas(128,256,(c,w,h)=>{
      c.fillStyle='#c1abb5';c.fillRect(62,7,4,h);
      for(let j=0;j<75;j++){
        const y=8+j*3,r=4+y*(.128+.109*brush()),s=j%2?1:-1;
        c.fillStyle=`hsl(28 20% ${54+brush()*37}%)`;
        c.beginPath();c.moveTo(64-s*2,y-6);
        for(let i=1;i<=8;i++)c.lineTo(64+s*r*i/8,y+r*(.38+brush()*.29)*i/8);
        for(let i=8;i>=1;i--)c.lineTo(64+s*r*i/8,y+4+r*(.49+brush()*.37));
        c.lineTo(64-s*2,y+8);c.fill();
      }
    });
    const pine=new T.PlaneGeometry(),forest=new T.MeshBasicMaterial({map:needles,alphaTest:.52,side:T.DoubleSide,fog:false});
    // Continue the valley behind the demolished houses, even at full pan.
    for(let i=0;i<54;i++){
      const a=tau*i/54,h=4+1.4*sin(7*a)+.9*sin(13*a);
      if(Math.abs(a-PI)<.62)continue;
      put(rock,31*sin(a),-.42,31*cos(a),6,h*1.65,6,pick(ruined?[0x634b59,0x513a4b]:[0x99577c,0x825e79]),0,a,0,far);
    }
    const trees=NightQuality.low?316:410;
    for(let i=0;i<trees;i++){
      const a=i*tau/trees,r=19+rand()*4,above=Math.abs(a-PI);
      const y=(.54+Math.min(1,above*1.58)*2.65)*(1+.14*sin(21*a));
      const back=r>21;
      const tint=storyVisit?(back?0x668485:0x375664):ruined?(back?0x715962:0x403341):(back?0xc57c7c:0x834b67);
      const top=y+.4+rand()*1.21;
      const breadth=.37*top+.19+.08*sin(i*34);
      color.set(tint).multiplyScalar(1.34+.24*sin(i*4));
      for(const angle of [a,a+PI/2])put(pine,r*sin(a),top*.45,r*cos(a),breadth,top*1.1,1,color,0,angle,0,forest);
    }
    const clock={value:0},smokeDensity={value:.56};
    if(ruined){
      // Sun through the pall, just above the hollow left in the skyline.
      light(4.4,11.4,-38,18,0xffce87,.56);
      place(new T.CircleGeometry(1.24,44),new T.MeshBasicMaterial({fog:false,color:0xffebbb}),6.27,15.44,-57);
      if(storyVisit){
        // The eclipsed companion clears the sheared eastern summit.
        const moon=place(new T.SphereGeometry(.96,24,16),new T.MeshBasicMaterial({fog:false,color:0xf8d48b}),10.78,19.84,-59);
        light(moon.position.x,moon.position.y,moon.position.z+1,9,0xffbd63,.42);
      }
      // Coiling ash in the breach and above the shattered rooflines. A
      // single draw of soft, wind-sheared cards, sorted far to near.
      const soot=canvas(128,128,(c,w,h)=>{
        for(let i=0;i<480;i++){
          const a=tau*brush(),r=brush()*47,s=4+brush()*17;
          const x=w*.5+r*cos(a),y=h*.5+r*sin(a);
          const g=c.createRadialGradient(x,y,0,x,y,s);
          g.addColorStop(0,'#ffffff56');g.addColorStop(1,'#ffffff00');
          c.fillStyle=g;c.fillRect(x-s,y-s,2*s,2*s);
        }
      });
      const smoke=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock,smokeDensity,soot:{value:soot}},
        vertexShader:`uniform float clock;varying vec2 st;varying float age;
          void main(){
            age=fract(instanceMatrix[3].y+clock*.087);
            vec3 base=vec3(instanceMatrix[3].x,0.,instanceMatrix[3].z);
            float height=instanceMatrix[1].y;
            float seed=base.z*2.3+base.x;
            float phase=seed+age*6.;
            float extent=height*(.15+age*.48);
            base.y=height*(age+instanceMatrix[0].x);
            base.x+=height*(.49*age*age+.046*sin(phase));
            vec4 eye=viewMatrix*vec4(base,1.);
            eye.xy+=position.xy*extent;
            gl_Position=projectionMatrix*eye;
            st=mat2(cos(phase),-sin(phase),sin(phase),cos(phase))*(uv-.5)+.5;
          }`,
        fragmentShader:`uniform sampler2D soot;uniform float smokeDensity;varying vec2 st;varying float age;
          void main(){float a=texture2D(soot,st).a;
            vec3 tint=mix(vec3(.025,.017,.023),vec3(.25,.185,.16),age);
            gl_FragColor=vec4(tint,smokeDensity*a*(1.-smoothstep(.26,1.,age))*smoothstep(0.,.17,age));
            #include <colorspace_fragment>
          }`});
      const billow=new T.PlaneGeometry();
      for(const [x,y,z,h] of [[7.1,7.5,-36,12],[9.2,8,-35,8],[-11,1,-17,13],[4.1,1,-10,7.3],[-6.4,1,-4,9.2],[5.85,.47,.3,7.4],[-4.2,.41,5,5.9]]){
        for(let i=0;i<10;i++)put(billow,x+brush()*.36,i/10,z+brush()*.38,y/h,h,1,0xffffff,0,0,0,smoke);
      }
    }else {
      light(-2,7,-29,29,storyVisit?0xffca76:0xffb157,storyVisit?.96:.74);
      if(!storyVisit)for(let i=0;i<7;i++){
        const x=-3.22+i*.58,y=8.76+.54*sin(i*.72),z=-20+i*.36;
        for(const s of [-1,1])put(leaf,x+.126*s,y,z,.187,.036,.088,0x61344d,0,.52,s*.44-.31,far);
      }
    }
    if(storyVisit){
      // Crowded upper town, across the channel. Two ranks of spires cut
      // through different depths of the haze. No shadow casters out here.
      const skyline=new T.MeshBasicMaterial();
      for(const s of [-1,1])for(let i=0;i<14;i++){
        const x=s*(1.82+i*.67),z=-16.07-(i%3)*2.23;
        const h=1.46+i*.196+1.76*(.5+.5*cos(i*3.84+s))-(ruined&&s>0?1.15:0);
        const tint=ruined?[0x172937,0x385865,0x5b727d][i%3]:[0x343341,0x565256,0xb19c83][i%3];
        put(box,x,h*.5,z,1.23,h,1.38,tint,0,0,0,skyline);
        put(box,x+s*.44,h*.49,z+.683,.329,h,.055,ruined?0x3b5962:0x88785b,0,0,0,skyline);
        if(ruined&&s>0&&i%3===0)continue;
        const roof=ruined?0x132636:0x2c3841;
        put(skirt,x,h+.489,z,.871,1.029,.871,roof,0,.44,0,skyline);
        put(box,x,h+1.027,z,.842,.11,.847,roof,0,0,0,skyline);
        put(box,x,h-.057,z,1.42,.15,1.59,tint,0,0,0,skyline);
        put(box,x-.402,h+.796,z,.115,1.049,.134,tint,0,0,0,skyline);
        if(i%4===2){
          put(pole,x,h+1.14,z,.27,2.32,.27,tint,0,0,0,skyline);
          put(skirt,x,h+2.23,z,.429,.358,.429,tint,0,.13,0,skyline);
          put(cone,x,h+2.97,z,.269,1.31,.269,tint,0,.13,0,skyline);
          put(pole,x,h+3.69,z,.026,.975,.026,tint,0,0,0,skyline);
          for(const dx of [-.26,.26])put(pole,x+dx,h+1.95,z+.09,.072,1.48,.072,tint,0,0,0,skyline);
        }
        for(let j=0;j<3;j++){
          for(const dy of [.6,1.32])if(h>dy)put(box,x+(j-1)*.229,h-dy,z+.712,.091,.397,.081,ruined?(i+j===3?0xb27957:0x0a171e):0xd3a365,0,0,0,skyline);
          if(!(j%2))put(box,x+(j-1)*.522,h+.066,z+.682,.119,.583,.12,roof,0,0,0,skyline);
        }
      }
      // The shafts terminate in the lane behind the fountain. Surface
      // detail is fixed to slanted curtains of air, never to the viewport.
      const haze=canvas(512,256,(c,w,h)=>{
        for(let j=0;j<100;j++){
          const x=w*(.5+(brush()-.5)*brush()),width=1+brush()**4*69;
          const ray=c.createLinearGradient(x-width,0,x+width,0);
          ray.addColorStop(0,'#fff0c100');ray.addColorStop(.5,'#fff0c134');ray.addColorStop(1,'#fff0c100');
          c.fillStyle=ray;c.fillRect(x-width,0,width*2,h);
        }
        const fall=c.createLinearGradient(0,0,0,h);
        for(const [p,a] of [[0,0],[.32,1],[.62,.92],[1,0]])fall.addColorStop(p,`rgba(255,255,255,${a})`);
        c.globalCompositeOperation='destination-in';c.fillStyle=fall;c.fillRect(0,0,w,h);
      });
      const rays=new T.MeshBasicMaterial({map:haze,color:ruined?0x9dcfd9:0xffd88a,transparent:true,opacity:ruined?.14:.29,
        blending:T.AdditiveBlending,depthWrite:false,fog:false});
      for(const [x,y,z,w,h] of [[-1.92,3.86,-6,4.91,10.72],[.71,2.74,-3.29,2.23,7.89],[1.35,1.92,-.71,1.56,5.43]])
        put(pine,x,y,z,w,h,1,0xffffff,0,-.12,-.51,rays);
    }
    const plaza=place(new T.PlaneGeometry(34,34),new T.MeshPhongMaterial({map:ruined?scorched:stone,color:ruined?0xaca19b:0xcabebd,specular:ruined?0x100f0f:0x775649,shininess:15}),0,0,0);
    plaza.rotation.x=-PI/2;plaza.receiveShadow=true;
    if(storyVisit){
      plaza.material.specular.set(ruined?0x354954:0xa99363);plaza.material.shininess=36;
      plaza.material.specularMap=patina;varnish(plaza.material);
    }
    const oak=ruined?0x2b2926:storyVisit?0x322839:0x55332a, iron=storyVisit?0x17252d:0x303037, trim=ruined?0x443734:storyVisit?0x754632:0x783d29;
    const grey=()=>pick(ruined?[0x716768,0x8a8077,0x584e51,0x736e71]:[0xc4a482,0xb89e86,0xae8768,0xc1a692]);
    const pane=ruined?0x948c8d:0xffdc9b;
    const paneLight=glazing(ruined,0),broken=ruined?[1,2,3,4].map(n=>glazing(true,n)):[];
    const reflectedPane=storyVisit&&!ruined?glazing(false,0,true):paneLight;
    const windowGlass=new T.PlaneGeometry(1,1);
    // Fold along the midrib and turn the tip back towards the light.
    // Both geometries grow out of their local origin rather than through it.
    function blade(widths,curl){
      const g=new T.PlaneGeometry(1,1,2,widths.length-1),p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const u=p.getY(i)+.5,x=p.getX(i);
        p.setXYZ(i,x*widths[widths.length-1-Math.floor(i/3)]+.057*u*u,u,curl*u*u+.26*Math.abs(x)*sin(u*PI));
      }
      g.computeVertexNormals();return g;
    }
    const bladeLeaf=blade(storyVisit?[.02,.97,.015]:[.02,.76,1,.58,.015],.48),
      petal=blade(storyVisit?[.09,.76,1,.89,.38]:[.09,.7,1,.86,.28],-.24);
    const sap=canvas(96,160,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#fffee0');g.addColorStop(.59,'#e5eac0');g.addColorStop(1,'#735f54');
      c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#ffeeaf60';c.fillRect(w/2,0,2,h);
      c.lineWidth=1.4;c.strokeStyle='#fff8c246';
      for(const s of [-1,1])for(let j=0;j<9;j++){
        c.beginPath();c.moveTo(48,j*18+17);c.quadraticCurveTo(48+s*18,j*18+6,48+s*51,j*18-23);c.stroke();
      }
    });
    const greens=new T.MeshLambertMaterial({map:sap,side:T.DoubleSide});
    function bouquet(x,y,z,k,blossom=true){
      const start=rand()*tau;
      for(let j=0;j<6;j++){
        const a=j*2.4+start,len=k*(.12+.11*rand());
        put(bladeLeaf,x,y-.078*k,z,len*.45,len,len,
          pick(storyVisit?[0x31645c,0x5b874e,0x2e7769,0xa0a249,0x214750]:[0x357258,0x79a544,0x519962,0xb1bc48,0x206451]),.12+.76*rand(),a,.14,greens);
      }
      if(!blossom)return;
      const hue=pick(storyVisit?[0xfaba3e,0xb23435,0xffefd4,0x8c2331,0xef8b47,0xf6caa4]:[0xffad1e,0xff572d,0xffffd5,0xe03365,0xfab655,0xe37994]);
      const h=.113+.073*rand(),size=k*(.049+.038*rand());
      group(x,y+h*k,z+.048*k,start*.27-.85,rand()*.67-.32,()=>{
        const tilt=-.41-.94*rand();
        const count=storyVisit?5:6;
        for(let j=0;j<count;j++){
          const a=j*tau/count, length=storyVisit?size*(.87+.21*sin(11*a+start)):size;
          put(petal,-.007*sin(a),.007*cos(a)*cos(tilt),.007*cos(a)*sin(tilt),size*.83,length,size,hue,tilt,0,a,greens);
        }
        const core=storyVisit?.17:.34;
        put(rock,0,-sin(tilt)*.012,cos(tilt)*.012,size*core,size*core,size*core,storyVisit?0xb86328:0xffc345,0,0,0,storyVisit?soft:lit);
      });
    }
    function lantern(x,y,z) {
      put(pole,x,y,z,.094,.25,.094,storyVisit?0xf4be7a:0xffefd1,0,0,0,lit);
      for(const sign of [-1,1]){
        put(pole,x,y+sign*.15,z,.122,.058,.122,iron);
        put(pole,x,y+sign*.115,z,.108,.019,.108,gold,0,0,0,bronze);
        for(const t of [-1,1])put(box,x+sign*.071,y,z+t*.071,.013,.26,.013,iron);
      }
      put(cone,x,y+.233,z,.157,.15,.157,iron);
      put(leaf,x,y+.31,z,.038,.058,.038,gold);
      light(x,y,z+.09,storyVisit?1.56:2.19,0xff982f,storyVisit?.44:1,true);
    }
    // Socket the glass between the jambs and the darkened interior, not on
    // top of the timberwork. Leave a whole pane next to each broken light.
    function windowBay(x,y,z,width,height,id) {
      const cracked=ruined && id%4!==0 && id%7!==0;
      const glass=cracked?broken[(id+Math.floor(id/4))%broken.length]:paneLight;
      const hue=ruined?pane:id%3?0xffc879:0xffefbc;
      put(box,x,y,z+.023,width+.12,height+.12,.077,oak);
      put(box,x,y,z+.066,width,height,.017,0x0a101d);
      put(windowGlass,x,y,z+.081,width,height,1,hue,0,0,cracked&&id%3===0?PI:0,glass);
      for(const s of [-1,1]){
        put(box,x+s*(width+.053)/2,y,z+.093,.06,height+.09,.083,trim);
        put(box,x,y+s*(height+.041)/2,z+.107,width+.15,.065,.106,oak);
      }
      if(!cracked || glass!==broken[2])put(box,x,y,z+.106,.046,height,.038,oak);
      put(box,x,y+height*.24,z+.113,width,.044,.042,oak);
    }
    // The back corner and the flue are the last to go. Every course bears
    // on the one below; the breach runs all the way down to the paving.
    function foundation(style){
      const s=style%2?1:-1;
      const stone=()=>pick([0x7a7273,0x8e8379,0x5f5353,0x9b9386,0x66565d]);
      const course=.283;
      function stack(x,z,width,depth,rows){
        for(let j=0;j<rows;j++)put(box,x,course*(j+.5),z,width,course,depth,stone(),0,0,0,wall);
      }
      for(let i=0;i<8;i++){
        const x=s*(i-3.5)*.47;
        stack(x,-.18,.47,.36,[6,4,2,1,1,2,3,5][i]);
        stack(x,-2.98,.47,.36,[4,4,3,4,5,7,9,10][i]);
      }
      for(let i=0;i<5;i++){
        const z=-.604-i*.488;
        stack(-s*1.7,z,.36,.488,[5,3,2,3,4][i]);
        stack(s*1.7,z,.36,.488,[4,3,5,6,8][i]);
      }
      const flue=style%3+9;
      stack(s*1.12,-2.35,.65,.7,flue);
      put(box,s*1.12,course*2,-2.35,.735,.123,.752,stone(),0,0,0,wall);
      for(let i=0;i<2;i++)put(box,s*1.12+(i-1)*.21,(flue+.5)*course,-2.47,.208,course,.41,stone(),0,0,0,wall);
      put(rock,s*1.16,(flue+1)*course,-2.422,.191,.149,.212,stone(),.21,.47);
      // Fractured infill and courses of dislodged tiles. The rubble bed
      // wedges between the two party walls.
      for(let i=-2;i<=2;i++)for(let j=0;j<4;j++){
        const x=i*.56,z=-.43-.58*j,depth=.48+.16*j+.33*rand()+.11*sin(i*4+j*9+style);
        if(i===s*2&&j===3)continue;
        put(rock,x,.23,z,.53,depth,.57,stone(),.12,rand(),.16);
        put(rock,x+.085*sin(j+style),.21+depth*.78,z+.086*cos(i*3),.34,.21,.36,
          pick([0x815453,0x583f45,0x925b53,0x877875]),.23,rand(),.26);
      }
      for(const edge of [-1,1])for(let i=0;i<5;i++){
        const x=edge*(.75+.22*i),r=.27+.23*rand();
        put(rock,x,.27,.16+.38*rand(),r,r*1.24,r,stone(),.37,i,.31);
      }
      for(let i=0;i<5;i++){
        const x=s*(i*.72-1.45),z=-.46-i*.404;
        beam([x,.64,z],[x+s*(.47+rand()),1.65+.3*i+rand()*.77,z+.51],.158,0x251e24,.107,box,timber);
      }
      beam([-1.65,1.48,-.23],[1.56,.23,.93],.16,oak,.2,box,timber);
      beam([1.56,1.35,-.2],[.32,.16,1.34],.15,trim,.13,box,timber);
    }
    const gable=new T.ExtrudeGeometry(new T.Shape([
      new T.Vector2(-1.86,0),new T.Vector2(1.86,0),new T.Vector2(0,1.86)
    ]),{depth:3.16,bevelEnabled:false});
    const railing=storyVisit&&new T.MeshLambertMaterial({alphaTest:.42,side:T.DoubleSide,map:canvas(512,128,(c,w,h)=>{
      c.strokeStyle='#254551';c.lineWidth=7;c.fillStyle='#e6b978';
      for(let i=0;i<8;i++){
        for(const s of [-1,1]){
          c.beginPath();c.moveTo(32,129);c.bezierCurveTo(32,69,32+s*66,62,32+s*16,0);
          c.moveTo(32,94);c.bezierCurveTo(32+s*14,72,32+s*23,36,32,17);c.stroke();
        }
        c.beginPath();c.ellipse(32,53,7,19,0,0,tau);c.fill();c.translate(64,0);
      }
    })});
    // The arcade is a run of narrow town houses. Recessed iron balconies,
    // half-round fanlights and steep zinc roofs replace the alpine gables.
    function arcade(style,exposed){
      const lime=ruined?0x747986:[0xc7bba0,0xc4b197,0xd3c4a7,0xb59c82][style%4];
      const cap=ruined?0x596472:0xe4d0af,zinc=ruined?0x1b2939:0x274659;
      const h=5.47+(style%3)*.46,brokenRoof=ruined&&style!==4;
      put(box,0,h/2,-1.58,3.74,h,3.16,lime,0,0,0,wall);
      function bay(x,y,height,id){
        const cracked=ruined&&id%4!==0;
        const radius=.421;
        const dye=ruined?0x6d8194:[0xe9a956,0x977469,0xffdf92,0x815859,0x593e43][id%5];
        put(box,x,y+height/2-radius/2,.033,.934,height-radius+.035,.087,iron);
        put(pole,x,y+height-radius,.036,.463,.084,.463,iron,PI/2);
        const pane=cracked?broken[id%4]:y>2||style>2||x>0?reflectedPane:paneLight;
        put(windowGlass,x,y+height/2,.087,.82,height,1,dye,0,0,0,pane);
        arc(x,y+height-radius,.091,.457,.058,cap,0,PI,7);
        put(leaf,x,y+height+.032,.125,.072,.119,.073,ormolu,0,0,0,bronze);
        for(const s of [-1,1])put(box,x+s*.458,y+(height-radius)*.5,.087,.092,height-radius,.133,cap,0,0,0,wall);
        put(box,x,y+height-radius,.108,.94,.055,.097,iron);
        put(box,x,y-.034,.133,1.067,.096,.229,cap,0,0,0,wall);
        if(cracked&&id%3===1)beam([x-.45,y+.23,.163],[x+.485,y+.63,.175],.157,trim,.068,box,timber);
      }
      const face=()=>{
        for(const x of [-1.16,0,1.16]){
          const id=style*3+Math.round(x)+1;
          bay(x,.39,2.04,id);bay(x,3.023,h-3.47,id+2);
          if(x===0){
            put(box,0,.864,.131,.8,1.632,.098,oak,0,0,0,timber);
            put(box,0,.829,.192,.025,1.58,.026,ormolu);
            for(const s of [-1,1])put(sphere,s*.093,.959,.221,.041,.069,.041,gold,0,0,0,bronze);
          }
        }
        for(const x of [-1.785,-.57,.57,1.785]){
          put(box,x,h/2,.106,.158,h,.173,cap,0,0,0,wall);
          for(const y of [.387,2.47,h-.34])put(box,x,y,.106,.255,.137,.246,lime,0,0,0,wall);
          put(box,x,1.36,.201,.04,1.8,.018,ormolu);
        }
        for(const [y,d] of [[.149,.344],[2.62,.26],[2.766,.483],[h-.17,.26],[h,.41]]){
          put(box,0,y,d*.5,3.81,.142,d,lime,0,0,0,wall);
          put(box,0,y+.071,d,3.81,.041,.074,iron);
        }
        if(!brokenRoof){
          put(windowGlass,0,3.196,.474,3.73,.742,1,0xffffff,0,0,0,railing);
          put(box,0,3.57,.477,3.78,.068,.072,iron);
          for(let j=-3;j<=3;j++)put(pole,j*.608,3.193,.472,.025,.76,.025,iron);
        }else{
          put(windowGlass,.857,3.169,.562,1.756,.742,1,0x806969,.35,0,.093,railing);
          beam([-1.734,2.754,.36],[.283,3.226,.67],.071,iron);
        }
      };
      face();
      for(const s of [-1,1])if(exposed===s||exposed===2)group(1.87*s,0,-1.58,s*PI/2,0,()=>{
        matrix.scale(V(.835,1,1));face();
      });
      put(box,0,h,-1.58,3.82,.216,3.32,zinc);
      if(brokenRoof){
        for(let i=-4;i<=4;i++){
          const x=i*.431,k=.43+.92*rand();
          beam([x,h,.156],[x+k*.23,h+k,-.92*k],.148,oak,.16,box,timber);
          if(i%3)put(box,x,h+.161,-.32,.439,.157,.97,zinc,-.61,0,-.073,slate);
        }
        return;
      }
      // A flared skirt and a raised lantern, with copper standing seams.
      put(box,0,h+.93,-1.65,3.744,1.9,2.32,zinc);
      for(const s of [-1,1]){
        put(box,0,h+.941,-1.65+s*1.56,3.85,2.155,.18,zinc,-s*.395,0,0,slate);
        for(let i=-4;i<=4;i++)put(box,i*.45,h+.939,-1.65+s*1.666,.044,2.17,.036,iron,-s*.395);
      }
      put(box,0,h+1.98,-1.65,3.856,.139,2.57,iron);
      for(const x of [-1.24,0,1.24]){
        put(box,x,h+.643,-.073,.677,1.081,.916,cap,0,0,0,wall);
        put(pole,x,h+1.123,-.073,.374,.925,.374,cap,PI/2);
        put(pole,x,h+1.047,.403,.279,.062,.279,zinc,PI/2);
        put(bezel,x,h+1.049,.453,.272,.279,.273,ormolu,0,0,0,bronze);
        put(leaf,x,h+1.558,.405,.064,.194,.064,ormolu,0,0,0,bronze);
      }
      if(!ruined&&style%2===0){
        put(box,-.58,2.478,.391,.068,.06,.746,iron);
        lantern(-.58,2.149,.701);
      }
    }
    function house(x,z,angle,style,lost,exposed=0) {
      group(x,0,z,angle,0,()=>{
        if(ruined&&lost){foundation(style);return;}
        if(storyVisit)return arcade(style,exposed);
        const plaster=ruined?[0x877472,0x9d8c7c,0x615664][style%3]:[0xffda9c,0xe39c77,0xf3c69a,0xf4c47f][style%4];
        const roof=ruined?0x473645:[0x994639,0x66526d,0xa34532,0x803f39][style%4];
        const h=4.52+(style%3)*.39;
        put(box,0,h/2,-1.58,3.74,h,3.16,plaster,0,0,0,wall);
        const roofGone=ruined&&style!==4;
        if(!roofGone)put(gable,0,h,-3.16,1,1,1,plaster);
        else{
          // Expose the attic. Rafters burn through at unequal heights and
          // there is no intact triangular wall behind the missing slates.
          put(box,0,h,-1.57,3.78,.094,3.27,0x2b2025);
          for(let j=0;j<8;j++)for(const sign of [-1,1]){
            const z=.2-j*.46,len=.27+rand()*1.23;
            beam([sign*1.87,h,z],[sign*(1.87-len),h+len*.91,z-.19*rand()],.122,oak,.103,box,timber);
            if(j%3===0)put(box,1.66*sign,h+.263,z,.68,.082,.67,roof,0,0,-sign*.71,slate);
          }
          for(let j=0;j<8;j++){
            const x=(j-3.5)*.418;
            for(let k=0;k<[2,3,4,2,1,0,1,1][j];k++)put(box,x,h+.13+k*.26,-2.97,.418,.26,.34,grey(),0,0,0,wall);
          }
        }
        for(const y of [.29,2.36,2.57,h-.08])put(box,0,y,.048,3.86,.133,.17,oak);
        for(const y of [2.24,2.69,h-.19])put(box,0,y,.073,3.8,.056,.079,trim);
        for(const i of [-1.8,-.619,.619,1.8])put(box,i,h/2,.044,.131,h,.203,oak,0,0,0,timber);
        for(const s of [-1,1]) {
          if(!roofGone){
            // The verge, fascia and gable all share a single 45 degree rake.
            put(box,.959*s,h+.96,-1.47,2.715,.146,3.7,roof,0,0,-s*PI/4,slate);
            put(box,.944*s,h+.945,.377,2.67,.171,.127,oak,0,0,-s*PI/4,timber);
            put(box,.916*s,h+.841,.446,2.54,.046,.026,trim,0,0,-s*PI/4);
            beam([1.74*s,h,.08],[.4*s,h+.91,.08],.11,oak,.132);
            for(let j=0;j<4;j++)put(box,(.54+j*.338)*s,h+.24-j*.057,.069,.057,.48-j*.114,.085,trim);
          }
          put(box,s*1.21,.42,.065,1.035,.62,.164,grey(),0,0,0,wall);
          windowBay(s*1.21,1.424,0,.84,1.086,style+3+s);
          put(box,s*1.21,.786,.16,1.08,.094,.344,trim,0,0,0,timber);
          put(box,s*1.21,2.095,.089,1.001,.119,.135,trim,0,0,0,timber);
        }
        if(!roofGone){
          put(box,0,h+1.882,-1.47,.185,.172,3.71,trim);
          put(box,0,h+1.42,.049,.113,.8,.146,oak);
          put(box,0,h+.664,.052,.705,.705,.151,oak,0,0,PI/4);
          put(windowGlass,0,h+.664,.135,.528,.528,1,pane,0,0,PI/4,ruined?broken[0]:paneLight);
          for(const s of [-1,1])put(box,0,h+.664,.157,.05,.754,.044,oak,0,0,s*PI/4);
        }
        for(let i=-1;i<=1;i++) {
          const wx=i*1.21,wh=.953+(style%3)*.189;
          windowBay(wx,3+wh/2,0,.733,wh,style+6+i);
          put(box,wx,2.882,.142,.947,.119,.302,trim,0,0,0,timber);
          for(const s of [-1,1])beam([wx+s*.454,h-.176,.05],[wx+s*.238,3.047+wh,.05],.083,oak,.077);
          if(!ruined){
            put(box,wx,2.98,.223,.877,.107,.205,0x96402c);
            for(let k=0;k<4;k++)bouquet(wx+k*.203-.3,3.06,.283,.94);
          }
        }
        put(box,0,1.104,.038,1.075,2.206,.119,oak);
        for(let j=0;j<6;j++)put(box,-.435+j*.174,1.068,.108,.168,1.865,.069,trim,0,0,0,timber);
        for(let j=0;j<4;j++)put(box,-.405+j*.27,.105,.316,.27,.21,.57,grey(),0,0,0,wall);
        for(const y of [.46,1.72])put(box,0,y,.155,1.02,.061,.043,iron);
        put(sphere,.33,.96,.207,.06,.06,.06,gold);
        // Only exposed end walls have windows. No trim between neighbours.
        for(const s of [-1,1])if(exposed===s || exposed===2){
          group(1.87*s,0,-1.58,s*PI/2,0,()=>{
            for(const y of [.23,2.33,h-.12])put(box,0,y,.026,3.15,.14,.102,oak);
            for(const x of [-1.5,0,1.5])put(box,x,h/2,.021,.125,h,.122,oak);
            for(const y of [1.32,3.52])for(const i of [-1,1])windowBay(.746*i,y,0,.69,.964,3+i+style);
          });
        }
        if(roofGone){
          for(let j=0;j<6;j++)put(box,-1.18,h+.14+j*.28,-2.16,.52,.28,.53,grey(),0,0,0,wall);
          // Hastily boarded windows and a broken shutter still on one hinge.
          for(const sign of [-1,1]){
            beam([1.21-sign*.52,.99,.29],[1.21+sign*.52,1.75,.29+sign*.05],.13,0x6d4939,.044,box,timber);
            put(box,-1.91,1.36+sign*.25,.3,.283,.643,.06,trim,-.13,-.4,.21,timber);
          }
          return;
        }
        const top=h+2.2+.157*(style%3);
        put(box,-1.18,h+1.03,-2.16,.47,2.18,.51,grey(),0,0,0,wall);
        put(box,-1.18,top-.19,-2.16,.511,.43,.546,grey(),0,0,0,wall);
        put(box,-1.18,top,-2.16,.6,.168,.61,trim);
        if(!ruined){
          put(box,-.621,2.39,.305,.074,.083,.622,iron);
          lantern(-.621,2.07,.56);if(style%2===0)light(0,3.3,.42,3,0xffbb7a,.41);
        }
      });
    }
    // Stop the side rows short of the cross street and leave a square for
    // the watchtower. The survey is identical on both sides of the wipe.
    for(const side of [-1,1])for(let i=0;i<5;i++){
      const lost=j=>ruined&&(side<0?j===1||j===3:j===2||j===4);
      const front=i===0||i===4||lost(i-1),back=i===3||i===4||lost(i+1);
      const exposed=front&&back?2:front?side:back?-side:0;
      house(side*(i===4?6.84:5.7),9-i*3.98,-side*PI/2,i,lost(i),exposed);
    }
    for(const side of [-1,1])for(let i=0;i<2;i++){
      house(side*(5.74+3.98*i),-10.94,0,i+1,i===0,i===0||ruined?-side:0);
    }
    // Three short spans on stone piers. The siege takes out the middle
    // arch and drops its voussoirs into the channel, not into the sky.
    for(let span=-1;span<=1;span++){
      const x=span*2.36;
      if(ruined&&!span){
        for(let i=0;i<9;i++){
          const r=.21+.13*rand();
          put(rock,x+rand()*2-1,.25,-10+rand()*.8,r,r*1.36,r,grey(),.36,i,.1);
        }
        continue;
      }
      for(let i=0;i<9;i++){
        const a=(i+.5)*PI/9;
        put(box,x+1.076*cos(a),.12+.92*sin(a),-10.45,.384,.266,.339,grey(),0,0,a-PI/2,wall);
        const u=(i-4)*.262,base=.17+.86*Math.sqrt(Math.max(0,1-u*u/1.16));
        put(box,x+u,(1.21+base)/2,-10.97,.262,1.21-base,1.178,grey());
      }
      for(let i=-2;i<=2;i++){
        put(box,x+i*.472,1.302,-10.52,.472,.187,.437,grey(),0,0,0,wall);
        if(!ruined)put(box,x+i*.472,1.515,-10.52,.47,.246,.375,grey(),0,0,0,wall);
      }
    }
    for(const x of [-3.54,-1.18,1.18,3.54]){
      const rows=ruined&&x>0?3:6;
      for(let j=0;j<rows;j++)put(box,x,.156+j*.312,-10.49,.486,.312,.584,grey(),0,0,0,wall);
      if(!ruined){
        put(box,x,1.924,-10.49,.573,.136,.672,trim);
        lantern(x,2.16,-10.49);
      }
    }
    // The watchtower is built in sectors; omit complete courses above a
    // fracture, never isolated blocks or braces. Recessed lancets survive
    // along the low section of the stump.
    const blockAngle=PI/16;
    const wedge=new T.ExtrudeGeometry(new T.Shape([
      new T.Vector2(-.85*Math.tan(blockAngle),-.85),new T.Vector2(.85*Math.tan(blockAngle),-.85),
      new T.Vector2(1.25*Math.tan(blockAngle),-1.25),new T.Vector2(-1.25*Math.tan(blockAngle),-1.25)
    ]),{depth:.344,bevelEnabled:false});
    group(-4.62,0,-7.55,0,0,()=>{
      const crown=[10,9,8,9,11,11,10,12,13,14,14,16,17,15,13,10];
      for(let i=0;i<16;i++){
        const a=i*tau/16,rows=ruined?crown[i]:19;
        for(let j=0;j<rows;j++){
          if(!ruined&&j>=14&&j<18&&i%2===0)continue;
          const tint=ruined&&j===rows-1?0x909e9f:grey();
          put(wedge,0,j*.344,0,1,1,1,tint,-PI/2,a,0,wall);
          if(ruined&&j===rows-1&&i%3)put(rock,1.077*sin(a),rows*.344-.043,1.077*cos(a),.234,.22,.194,0x829096,.17,a,.51);
        }
      }
      for(const y of [.45,1.96,2.096,...(ruined?[]:[4.6,4.77,6.52])]){
        put(pole,0,y,0,1.393,.12,1.393,grey(),0,PI/8,0,wall);
      }
      for(let i=0;i<8;i++){
        if(ruined&&crown[i*2]<13)continue;
        group(0,0,0,i*PI/4,0,()=>{
          put(box,0,3.155,1.249,.43,1.601,.095,oak);
          put(windowGlass,0,3.164,1.301,.303,1.414,1,pane,0,0,0,ruined?broken[i%2]:paneLight);
          for(const side of [-1,1]){
            put(box,.206*side,3.17,1.288,.079,1.58,.106,grey(),0,0,0,wall);
            put(box,.112*side,3.997,1.283,.333,.128,.123,grey(),0,0,-side*.73,wall);
          }
          put(box,0,2.348,1.287,.544,.124,.165,grey(),0,0,0,wall);
        });
      }
      if(ruined){
        for(let j=0;j<19;j++){
          const a=j*.14,r=1.382+.188*rand();
          put(rock,r*cos(a),.291,r*sin(a),.332,.19+.38*rand(),.32,grey(),.31,a,.19);
        }
      }else if(storyVisit){
        const cap=turn([[1.61,6.5],[1.54,6.74],[1.28,6.92],[1.17,7.42],[.95,7.93],[.75,8.12],[.68,8.29],[0,8.29]],24);
        put(cap,0,0,0,1,1,1,0x304553,0,0,0,slate);
        for(let i=0;i<12;i++)group(0,0,0,i*PI/6,0,()=>{
          beam([0,6.53,1.59],[0,8.27,.711],.05,ormolu,.06,pole,bronze);
          put(leaf,0,6.408,1.395,.107,.512,.11,0x294957);
        });
      }else{
        put(cone,0,7.989,0,1.58,2.963,1.58,0x54475a,0,0,0,slate);
        put(pole,0,9.507,0,.041,.952,.041,gold);
        put(leaf,0,9.966,0,.118,.269,.118,gold);
      }
    });
    // Wool coats, caps, aprons and market baskets. Keep the middle of the
    // lane open all the way to the basin, including the travelling camera.
    function villager(x,z,yaw,k){
      group(x,0,z,yaw,0,()=>{
        matrix.scale(V(k,k,k));
        const coat=pick(storyVisit?[0x244554,0x442136,0x4d564f,0x4b6678,0x79594b]:[0x316075,0x963657,0x637336,0x265862,0xbe5837]),
          cap=pick(storyVisit?[0x854638,0x8c683f,0x604653]:[0xca4629,0xf4ac39,0x5e3552]),skin=pick([0xe8a578,0xb36b4a,0xffbb83]);
        for(const s of [-1,1]){
          put(pole,s*.103,.28,s*.082,.079,.52,.079,oak,s*.26);
          put(rock,s*.103,.094,s*.14+.043,.09,.084,.16,iron);
          beam([s*.19,1.23,0],[s*.295,.937,.084],.109,coat,.103,twig);
          beam([s*.295,.937,.084],[s*.2,1.008,.244],.088,coat,.09,twig);
          put(rock,s*.194,1.016,.255,.067,.07,.069,skin);
          put(leaf,s*.06,1.541,.145,.015,.024,.014,oak);
        }
        put(skirt,0,.82,0,.304,.95,.253,coat,0,0,0,silk);
        put(rock,0,1.18,0,.253,.22,.19,coat);
        put(box,0,.91,.202,.306,.67,.024,storyVisit?0xad9077:0xf4d69f,-.135,0,0,silk);
        put(pole,0,1.312,0,.191,.095,.171,cap);
        put(sphere,0,1.54,0,.169,.192,.157,skin,0,0,0,soft);
        put(rock,0,1.547,-.071,.18,.197,.15,oak);
        if(storyVisit){
          put(pole,0,1.687,0,.266,.046,.236,iron,0,0,.09);
          put(skirt,0,1.78,0,.189,.174,.189,iron,0,0,.09);
          put(pole,0,1.742,0,.166,.039,.166,cap,0,0,.09,silk);
          put(bladeLeaf,-.118,1.722,.134,.101,.283,.25,ormolu,.08,.1,.44,greens);
        }else{
          put(rock,.035,1.712,0,.216,.13,.206,cap,0,0,.18);
          put(pole,0,1.662,0,.192,.038,.192,0xffce86);
        }
        put(skirt,0,.966,.324,.214,.184,.167,0xc78341,PI);
        put(ring,0,1.033,.324,.18,.15,.11,oak);
        for(let j=0;j<6;j++)put(rock,rand()*.24-.12,1.067,.321+rand()*.091,.061,.052,.058,pick([0xde6021,0xffbb49]));
      });
    }
    // Keep the original instance order and seed when switching editions.
    inCrowd=!!window.NightStudio?.folk;
    if(!ruined)for(const [x,z,a,k] of [[-.67,-6.8,-.43,.94],[.31,-6.28,-1.96,.73],[1.19,-8.42,2.45,1]])villager(x,z,a,k);
    inCrowd=false;
    // A weaver's mountain crest, in gold thread before the sack. Cuts and
    // punctures remove the fabric itself, so the sky shows through the rips.
    const standard=canvas(256,512,(c,w,h)=>{
      c.drawImage(weave.image,0,0,w,h);c.globalCompositeOperation='multiply';
      c.fillStyle=storyVisit?(ruined?'#502f39':'#84223a'):ruined?'#933744':'#d31c41';c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over';
      c.strokeStyle=c.fillStyle=ruined?'#ce9567':'#ffc867';c.lineWidth=5;
      for(const u of [11,22,234,245])c.fillRect(u,0,3,h);
      if(storyVisit){
        embroider(c,128,155,111,ruined?'#b3856c':'#fed690');
        c.beginPath();c.moveTo(108,268);c.lineTo(128,413);c.lineTo(148,268);c.fill();
        for(let j=0;j<6;j++){c.beginPath();c.arc(128,277+j*19,10-j,0,tau);c.fillStyle='#51223b';c.fill();}
        scumble(c,w,h,1100);
      }else{
        c.beginPath();c.arc(128,154,65,0,tau);c.stroke();
        c.beginPath();c.moveTo(56,184);c.lineTo(102,115);c.lineTo(126,145);c.lineTo(151,105);c.lineTo(201,184);c.closePath();c.fill();
        c.beginPath();c.moveTo(115,234);c.lineTo(128,296);c.lineTo(141,234);c.fill();
      }
      c.globalCompositeOperation='destination-out';
      for(let i=0;i<128;i++){
        const cut=ruined?62+brush()*164+38*sin(i)+36*sin(i*.15):Math.abs(i-64)*1.44;
        c.fillRect(i*2,h-cut,2,cut);
      }
      if(ruined)for(let j=0;j<90;j++){
        c.beginPath();c.ellipse(brush()*w,brush()*h,brush()*7,brush()*37,-.42,0,tau);c.fill();
      }
    });
    const heraldry=new T.MeshLambertMaterial({map:standard,side:T.DoubleSide,alphaTest:.46});
    const banner=new T.PlaneGeometry(1,1,14,11),clothPos=banner.attributes.position;
    for(let i=0;i<clothPos.count;i++){
      const x=clothPos.getX(i),y=clothPos.getY(i),v=.5-y;
      clothPos.setXYZ(i,x+v*v*.26,y+.022*v*sin(x*17),.058*sin(21*x+v*2)+v*v*.16);
    }
    banner.computeVertexNormals();
    for(const [x,z,yaw,h,scale] of [[2.9,-4.35,-.57,4.45,1.15],[-3.34,-4.34,.44,4.25,.94],[4.77,3.2,-1,3.95,1.03],[-4.82,5.42,.91,4.28,1.1]]){
      const height=ruined?h*.76:h;
      group(x,0,z,yaw,ruined?(x>0?-.32:.27):0,()=>{
        put(pole,0,height/2,0,.055,height,.055,oak,0,0,0,timber);
        put(box,0,height-.09,.076,1.08*scale,.054,.06,gold);
        put(banner,0,height-.09-scale,.11,.91*scale,2*scale,1,0xffffff,0,0,0,heraldry);
        put(leaf,0,height+.1,0,.094,.164,.094,gold,0,0,0,bronze);
        put(skirt,0,.16,0,.185,.36,.185,iron);
      });
    }
    const scallop=new T.SphereGeometry(1,12,6);
    const fringe=new T.TorusGeometry(1,.035,3,11,PI);
    function turn(profile,sides=18){
      return new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),sides);
    }
    const fruitSkin=canvas(128,128,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,24,h);
      g.addColorStop(0,'#875330');g.addColorStop(.27,'#fffaac');g.addColorStop(.51,'#ffe6c7');g.addColorStop(1,'#895853');
      c.fillStyle=g;c.fillRect(0,0,w,h);
      for(let i=0;i<340;i++){
        c.fillStyle=i%3?'#ffe5b58f':'#8c402c5e';
        c.fillRect(brush()*w,brush()*h,.6+brush()*1.8,1+brush()*2.3);
      }
    });
    const wax=storyVisit?new T.MeshLambertMaterial({map:fruitSkin}):new T.MeshPhongMaterial({map:fruitSkin,specular:0x766037,shininess:32});
    const apple=turn([[0,-.69],[.43,-.83],[.75,-.57],[1,.13],[.93,.58],[.63,.86],[.36,.83],[0,.57]],NightQuality.low?9:14);
    const pear=turn([[0,-.95],[.52,-.94],[.83,-.62],[.87,-.21],[.56,.43],[.33,1.03],[.19,1.17],[0,1.12]],NightQuality.low?9:14);
    const produce=[[0xcb1f21,0xe13a1c,0xff462a,0xe32937],[0xff9d12,0xf97c13,0xffb72c],[0x9db942,0xc3cb4b,0xcbd854]];
    function crate(pos){
      const x=pos*.77;
      put(box,x,1.099,0,.703,.077,.763,oak,0,0,0,timber);
      for(const s of [-1,1]){
        for(let j=0;j<2;j++){
          put(box,x,1.135+j*.082,.359*s,.696,.068,.026,j?0xd59c62:0xbd8754,0,0,0,timber);
          put(box,x+.356*s,1.135+j*.082,0,.029,.068,.75,0xb57746,0,0,0,timber);
        }
        for(const t of [-1,1]){
          put(box,x+s*.322,1.18,.31*t,.049,.222,.055,0xda9859,0,0,0,timber);
          put(pole,x+s*.32,1.176+t*.042,.376,.012,.009,.012,iron,PI/2);
        }
      }
      if(storyVisit){
        // Low masses of colour in shadow, with only the upper contour and
        // the near pear described individually. No rows of polished goods.
        const wash=[0x982438,0xba5a28,0x858334][pos+1];
        put(box,x,1.264,.375,.702,.018,.021,0xd29f69,0,0,0,timber);
        put(sphere,x,1.204,0,.345,.115,.341,wash,0,0,0,soft);
        for(let j=0;j<11;j++){
          const a=j*2.41,r=.08+.01*sin(7*j),reach=.25*Math.sqrt(j/10);
          const px=x+reach*sin(a),pz=reach*cos(a),y=1.278-.024*reach+.019*sin(5*j);
          const hero=pos===1&&j===8;
          put([apple,sphere,pear][pos+1],px,y,pz,r*1.19,hero?.137:r*.83,r*1.16,
            hero?0xe6c857:j%3?wash:produce[pos+1][0],0,a,hero?.28:.09*sin(a),wax);
          if(!hero&&(pos!==-1||j!==3&&j!==7))continue;
          const tip=y+(hero?.144:.05);
          put(twig,px,tip+.009,pz,.006,.052,.007,oak,0,0,.23);
          put(bladeLeaf,px,tip+.025,pz,.042,.084,.08,0x81953a,1.16,a,0,greens);
        }
        return;
      }
      // Ruby apples, citrus, then Bosc pears. Nest each second layer in
      // the hollows of the first; a few loose stems break the silhouette.
      for(let n=4;n>=3;n--)for(let j=0;j<n*n;j++){
        const fx=x+(j%n-(n-1)/2)*.161+.009*sin(j*3),fz=(Math.floor(j/n)-(n-1)/2)*.166+.011*cos(j*5);
        const r=.073+rand()*.012,fy=1.199+(4-n)*(pos===1?.137:.112)+rand()*.019;
        group(fx,fy,fz,rand()*tau,rand()*.64-.32,()=>{
          put([apple,sphere,pear][pos+1],0,0,0,r,r,r,pick(produce[pos+1]),0,0,0,wax);
          if(n===4)return;
          const stem=[.69,.93,1.13][pos+1]*r;
          put(twig,0,stem+.008,0,.005,.044,.005,oak,0,0,.18);
          if(rand()<.68)put(bladeLeaf,-.004,stem+.024,0,.042,.083,.079,pick([0x779833,0x47813c,0x88bc48]),1.24,rand()*tau,0,greens);
        });
      }
    }
    function rockingHorse(){
      const paint=0xf3c883;
      for(const s of [-1,1]){
        for(let j=0;j<8;j++){
          const runner=i=>[i*.071,.016+i*i*.0036,s*.104];
          beam(runner(j-4),runner(j-3),.035,j===1?0x853324:0xb12320,.034,box,timber);
          if(j===1||j===4||j===7){
            const [x,y,z]=runner(j-3.34);
            put(rock,x,y+.011,z+s*.017,j===4?.029:.014,.007,.004,0xf3b96e,0,0,(j-4)*.09);
          }
        }
        for(const t of [-1,1])beam([t*.152,.036,s*.106],[t*.099,.252,s*.054],.038,paint,.036,twig);
        put(cone,.165,.529,s*.04,.023,.089,.033,paint,.21,s*.34,.28);
        put(sphere,.202,.463,s*.06,.013,.014,.012,0x2b1615);
        put(pole,0,.253,s*.094,.032,.013,.032,gold,PI/2,0,0,bronze);
      }
      put(sphere,0,.248,0,.198,.098,.097,paint,0,0,0,soft);
      put(sphere,-.018,.293,0,.123,.063,.106,0x2c7581,0,0,0,soft);
      put(sphere,.132,.353,0,.069,.155,.058,paint,0,0,-.28,soft);
      put(sphere,.205,.453,0,.117,.064,.067,paint,0,0,-.31,soft);
      put(sphere,.284,.419,0,.041,.04,.055,oak,0,0,0,soft);
      for(let i=0;i<6;i++)put(sphere,.059+i*.012,.327+i*.028,0,.044,.035,.058,0xa44025);
      put(sphere,-.214,.219,0,.044,.115,.049,0x963723,0,0,-.55,soft);
    }
    function toyShip(){
      // Shaped keel on a cradle. Each little linen sail bows independently.
      put(box,0,.034,0,.34,.068,.177,0xb65831,0,0,0,timber);
      const hull=turn([[0,0],[.56,0],[.83,.043],[1,.144],[.981,.191],[.91,.191],[.82,.121],[0,.114]],22);
      put(hull,0,.061,0,.308,1,.124,0x116779,0,0,0,soft);
      put(ring,0,.242,0,.298,.125,.221,gold,PI/2,0,0,bronze);
      for(let j=-3;j<=3;j++){
        const x=j*.061,z=.116*Math.sqrt(1-x*x/.089);
        put(pole,x,.189,z,.016,.02,.016,gold,PI/2,0,0,bronze);
      }
      const sail=new T.PlaneGeometry(1,1,7,5),cloth=sail.attributes.position;
      for(let i=0;i<cloth.count;i++){
        const x=cloth.getX(i),y=cloth.getY(i);
        cloth.setXYZ(i,x*(1-y*.44),y-.059*cos(x*PI),.17*cos(y*PI)+.094*sin(x*PI));
      }
      sail.computeVertexNormals();
      for(const [x,h,w] of [[-.107,.612,.22],[.127,.502,.164]]){
        put(pole,x,h/2+.12,0,.012,h-.15,.012,oak);
        put(box,x,h-.069,.009,w+.041,.011,.014,trim);
        put(sail,x,(h+.197)*.5,.021,w,h-.32,w,0xffe8bb,0,0,0,silk);
        // Backstitch along the bow of the linen, just proud of the cloth.
        for(const u of [-.34,.31]){
          const seam=v=>[x+w*u*(1-v*.44),(h+.197)*.5+(h-.32)*(v-.059*cos(u*PI)),.024+w*(.17*cos(v*PI)+.094*sin(u*PI))];
          for(let j=0;j<7;j++)beam(seam(j*.135-.46),seam(j*.135-.38),.005,0x944531,.004);
        }
        put(box,x+.062,h+.014,0,.124,.059,.007,0xbf1e2e,0,0,.07,silk);
      }
      put(box,-.107,.391,.079,.056,.056,.006,0xba2424,0,.27,PI/4,silk);
      beam([-.284,.245,0],[-.107,.571,0],.006,oak);
      beam([.269,.245,0],[.127,.493,0],.006,oak);
    }
    const flowerpot=turn([[0,0],[.104,0],[.123,.019],[.137,.092],[.176,.226],[.169,.318],[.183,.334],[.181,.362],[.149,.364],[.13,.31],[0,.292]]);
    if(storyVisit){
      // Street-edge urns give way to the counter as we enter the lane.
      // Their high oat heads frame, but don't sit in front of, the toys.
      for(const s of [-1,1])group(s*2.966,0,3.107,-s*.38,0,()=>{
        if(ruined){
          group(.062,.166,.036,-.24,s*1.462,()=>{
            put(flowerpot,0,0,0,1.19,1.43,1.19,0x283641,0,0,0,wall);
            put(bezel,0,.48,0,.211,.211,.154,ormolu,PI/2,0,0,bronze);
          });
          for(let i=0;i<10;i++)put(bladeLeaf,s*(-.41-i*.049),.013,.22*sin(i*4),.053,.156,.1,0x7f654a,1.59,i*1.9,.34,greens);
          return;
        }
        put(flowerpot,0,0,0,1.28,1.45,1.28,enamel,0,0,0,bronze);
        for(const [r,h] of [[.148,.021],[.217,.297],[.223,.481]])put(bezel,0,h,0,r,r,.148,ormolu,PI/2,0,0,bronze);
        for(let j=0;j<15;j++){
          const a=j*2.39,x=.174*sin(a),z=.174*cos(a),y=.594+.115*cos(2.73*j);
          bouquet(x,y,z,1.29,j%3===0);
          if(j%3)put(bladeLeaf,x,.484,z,.073,.177+.247*sin(j)**2,.35,j%2?0x4d9180:0xb7a44e,.136,a,.36,greens);
          else{
            const tip=[x*1.67,.967+.179*cos(j),z*1.55];
            beam([x,.46,z],tip,.011,ormolu);
            put(leaf,...tip,.023,.097,.025,pearl,.36,a,.08,bronze);
          }
        }
      });
    }
    const jacquards=[];
    function fabric(fruit){
      const id=Number(fruit);
      if(jacquards[id])return jacquards[id];
      const cloth=canvas(256,320,(c,w,h)=>{
        c.drawImage(weave.image,0,0,w,h);
        c.globalCompositeOperation='multiply';
        const g=c.createLinearGradient(0,0,0,h);
        g.addColorStop(0,'#091422');g.addColorStop(.24,fruit?'#913643':'#276674');
        g.addColorStop(.53,fruit?'#7b1533':'#0c515c');g.addColorStop(1,'#171826');
        c.fillStyle=g;c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over';
        for(let i=0;i<4;i++){
          c.strokeStyle=i%2?'#b88239':'#ffd79f';c.lineWidth=i===2?5:1.5;
          const d=i*4+3;c.strokeRect(d,d,w-2*d,h-2*d);
        }
        embroider(c,128,151,111,'#f5cc85');scumble(c,w,h,620);
        for(let i=0;i<128;i++){c.fillStyle=i%2?'#11202826':'#ffedc617';c.fillRect(i*2,0,1,h);}
      });
      const damask=new T.MeshPhongMaterial({map:cloth,shininess:12,specular:0x5e3923,side:T.DoubleSide});
      // The outside panels are hung by their top edges. A pulled corner
      // shortens the hem; the same panel stays snagged after the siege.
      const fold=new T.PlaneGeometry(.687,.739,16,8),thread=fold.attributes.position;
      for(let i=0;i<thread.count;i++){
        const x=thread.getX(i),y=thread.getY(i),v=.5-y/.739;
        const snag=Math.max(0,(fruit?x:-x)*3.1-.43)*v*v;
        const crease=sin(x*32+v*.9)+.4*cos(x*17-2*v);
        thread.setXYZ(i,x-.014*crease*v,y+snag*(ruined?.51:.29),.027+.025*crease+.063*snag);
      }
      fold.computeVertexNormals();
      if(ruined)return jacquards[id]={damask,fold};
      const satin=canvas(512,384,(c,w,h)=>{
        c.fillStyle=fruit?'#572132':'#123742';c.fillRect(0,0,w,h);
        for(let i=0;i<5;i++){
          const g=c.createLinearGradient(0,0,102.4,0);
          g.addColorStop(0,'#151e2a');g.addColorStop(.35,fruit?'#913444':'#347686');g.addColorStop(.89,fruit?'#602537':'#12404e');g.addColorStop(1,'#051823');
          c.fillStyle=g;c.fillRect(0,0,103,h);
          c.strokeStyle='#dab77e';c.lineWidth=3;
          c.beginPath();c.moveTo(6,0);c.lineTo(6,267);c.quadraticCurveTo(6,338,51,366);c.quadraticCurveTo(96,338,96,267);c.lineTo(96,0);c.stroke();
          for(const s of [-1,1]){
            c.beginPath();c.moveTo(51,344);c.bezierCurveTo(51+13*s,302,51+60*s,261,51,143);c.quadraticCurveTo(51+19*s,249,51,344);
            c.fillStyle='#d4a962';c.fill();
          }
          c.beginPath();c.ellipse(51,271,5,28,0,0,tau);c.fill();c.translate(102.4,0);
        }
        c.translate(-w,0);c.fillStyle='#eec385';c.fillRect(0,366,w,4);c.fillRect(0,377,w,3);
        scumble(c,w,h,830);
      });
      const silk=new T.MeshPhongMaterial({map:satin,shininess:12,specular:0x675638,side:T.DoubleSide});
      const awning=new T.PlaneGeometry(1,1,40,8),pos=awning.attributes.position;
      for(let i=0;i<pos.count;i++){
        const u=pos.getX(i)+.5,t=.5-pos.getY(i);
        const y=(fruit?2.86:2.96)-.54*t-.127*sin(t*PI)+.163*(u*2-1)**2+.029*sin(u*PI*5)**2;
        pos.setXYZ(i,(u-.5)*2.79,y,1.8*t-.8);
      }
      awning.computeVertexNormals();
      const hem=new T.PlaneGeometry(1,1,40,1),border=hem.attributes.position;
      for(let i=0;i<border.count;i++){
        const x=border.getX(i),y=border.getY(i);
        const crest=(fruit?2.32:2.42)+.163*(2*x)**2+.029*sin((x+.5)*PI*5)**2;
        border.setXYZ(i,2.79*x,crest-.08+.16*y,1);
      }
      hem.computeVertexNormals();
      return jacquards[id]={damask,silk,awning,hem,fold};
    }
    function stall(x,z,side,fruit) {
      group(x,ruined?-.28:0,z,-side*.91,ruined?side*.26:0,()=>{
        put(box,0,.469,0,2.3,.938,.85,oak);
        for(let i=-8;i<=8;i++)put(box,.133*i,.5,.445,.124,.87,.042,i%2?trim:ruined?0x705146:0xab6b41,0,0,0,timber);
        put(box,0,.99,0,2.53,.14,1.04,ruined?0x38262b:0x8f5e37,0,0,0,timber);
        for(const y of [.14,.85,1.03])put(box,0,y,.492,2.28,.05,ruined?.046:.07,gold,0,0,0,bronze);
        const cloth=storyVisit?(fruit?0x70283a:0x12414b):fruit?(ruined?0x812639:0xb42042):(ruined?0x225153:0x0d827e);
        const rug=storyVisit&&fabric(fruit);
        if(!ruined)for(let i=-1;i<=1;i++){
          if(rug){
            if(i)put(rug.fold,i*.76,.589,.529,1,1,1,i<0?0xb3988d:0xbca187,0,0,0,rug.damask);
            else put(box,0,.589,.522,.687,.739,.023,0xffffff,0,0,0,rug.damask);
            for(let j=-5;j<=5;j++){
              if(i&&(fruit?j:-j)>2)continue;
              put(skirt,i*.76+j*.061,.191,i?.553:.529,.012,.075,.012,ormolu);
            }
            continue;
          }
          put(box,i*.76,.667,.528,.553,.64,.022,cloth,0,0,0,silk);
          put(box,i*.76,.657,.55,.165,.165,.014,gold,0,0,PI/4,bronze);
          put(box,i*.76,.657,.559,.104,.104,.014,cloth,0,0,PI/4);
          for(const sign of [-1,1]){
            put(box,i*.76+sign*.237,.648,.544,.012,.594,.008,gold);
            put(box,i*.76,.657+sign*.213,.553,.048,.048,.013,gold,0,0,PI/4,bronze);
            put(box,i*.76+sign*.159,.657,.553,.047,.047,.011,gold,0,0,PI/4,bronze);
          }
          for(let j=-4;j<=4;j++)put(skirt,i*.76+j*.06,.31,.538,.014,.082,.014,gold);
        }
        if(ruined){
          // The awning is caught under a broken spar. Only scraps of its
          // striped linen still hang over the torn edge of the counter.
          for(let i=-5;i<=5;i++){
            const x=.196*i,col=i%2?cloth:0xa58a75;
            if(i===2||i===-4)continue;
            put(box,x,1.077,.069,.196,.034,.969,col,0,0,0,silk);
            for(let j=-1;j<=1;j++){
              const drop=.09+rand()*.42;
              put(box,x+j*.064,1.061-drop/2,.56,.064,drop,.022,col,-.08,0,0,silk);
            }
          }
          beam([-1.07,.75,-.38],[-1.18,2.27,-.14],.094,oak,.085,box,timber);
          beam([-1.18,2.16,-.14],[.79,1.14,.39],.084,trim,.074,box,timber);
          beam([.89,.6,-.36],[1.16,1.45,-.42],.1,oak,.07,box,timber);
          if(rug){
            put(rug.fold,.76*side,.589,.595,1,1,1,0x927a68,0,0,-side*.083,rug.damask);
            // The scalloped valance gave way at a seam, just above the wheel.
            for(let j=-3;j<=2;j++){
              if(j===0)continue;
              const x=j*.186+.017*side,y=j<0?.951:.928-.061*j;
              put(scallop,x,y,.621,.094,.097,.025,cloth,0,0,0,soft);
              put(fringe,x,y-.002,.646,.088,.086,.067,gold,0,0,PI,soft);
              put(leaf,x,y-.015,.65,.024,.036,.011,ormolu);
            }
            for(let j=0;j<12;j++)put(rock,.24*sin(7*j),.301,.63+.024*j,.043,.038,.068,grey(),.14,j,.21,wall);
          }else for(let i=0;i<7;i++)put(rock,rand()*1.87-.93,1.16,rand()*.54-.21,.114,.077,.113,grey(),.35,i,.22);
          return;
        }
        // Follow the canvas seams with bent ribs. A straight rafter cuts
        // through the low point halfway between the upright and the hem.
        const canopy=(x,t,drop=0)=>[x,(fruit?2.86:2.96)-.54*t-(rug?.127:.106)*sin(t*PI)+(rug?.163*(x/1.395)**2:0)-drop,1.8*t-.8];
        const rib=(x,t)=>canopy(x,t,.046);
        for(const x of [-1.09,1.09]){
          const [,height,z]=rib(x,.25);
          put(box,x,height/2,z,.079,height,.079,oak);
          for(let j=0;j<4;j++)beam(rib(x,Math.max(.01,j/4)),rib(x,Math.min(.98,(j+1)/4)),.052,oak);
        }
        beam(rib(-1.09,.75),rib(1.09,.75),.044,oak);
        if(rug){
          put(rug.awning,0,0,0,1,1,1,0xffffff,0,0,0,rug.silk);
          put(rug.hem,0,0,0,1,1,1,cloth,0,0,0,silk);
          for(const s of [-1,1]){
            curl(-.306,[s*1.09,1.614,s*1.06,2.319,s*.823,2.373,s*.446,2.446],.049,enamel,.015);
            curl(-.285,[s*1.09,2.087,s*.977,2.499,s*.533,2.377,s*.421,2.45],.023,ormolu);
          }
        }
        for(let i=-7;i<=7;i++) {
          const col=rug?cloth:i%2?cloth:0xffdfaa;
          const point=t=>canopy(i*.186,t);
          if(!rug)for(let j=0;j<4;j++)beam(point(j/4),point((j+1)/4),.186,col,.03,box,silk);
          const hem=point(1)[1]-.135;
          if(!rug)put(box,i*.186,hem+.063,1,.185,.169,.04,col,0,0,0,silk);
          put(scallop,i*.186,hem,1,.094,.097,.025,col,0,0,0,soft);
          put(fringe,i*.186,hem-.002,1.024,.088,.086,.067,gold,0,0,PI,bronze);
          if(i%2){
            put(pole,i*.186,hem-.113,1.018,.008,.052,.008,gold);
            put(skirt,i*.186,hem-.138,1.018,.019,.048,.019,gold,0,0,0,silk);
          }
          put(leaf,i*.186,hem-.015,1.025,.024,.036,.011,gold);
        }
        for(const i of [-1,1]){
          group(i*1.122,0,.702,0,0,()=>{
            put(flowerpot,0,0,0,1,1,1,0xc45b33,0,0,0,soft);
            for(const [h,r] of [[.187,.168],[.228,.178],[.328,.18]])put(bezel,0,h,0,r,r,.099,0xffcf85,PI/2,0,0,soft);
            for(let j=0;j<9;j++)bouquet(.086*sin(j*2.4),.397+rand()*.112,.086*cos(j*2.4),1.19);
          });
        }
        if(fruit)for(let pos=-1;pos<=1;pos++)crate(pos);
        else{
          for(const pos of [-1,0,1]){
            const x=pos*.792,w=pos?.657:.838;
            put(box,x,1.106,0,w,.092,.682,0xbf814c,0,0,0,timber);
            put(box,x,1.145,0,w+.012,.023,.692,gold,0,0,0,bronze);
            put(box,x,1.164,0,w,.026,.677,0x245865,0,0,0,silk);
            put(sphere,x,1.178,.06,w*.52,.003,.201,0x16232b);
            for(let j=-3;j<=3;j++)put(box,x+j*.079,1.1,.349,.022,.022,.009,gold,0,0,PI/4,bronze);
          }
          moss.place(matrix.clone(),0,1.177,.075,1.31);
          group(-.792,1.177,.067,-.17,0,rockingHorse);
          group(.792,1.177,.044,-.29,0,toyShip);
        }
        const [hookX,hookY,hookZ]=rib(.923,.75);
        lantern(hookX,hookY-.434,hookZ);
        put(pole,hookX,hookY-.054,hookZ,.012,.108,.012,iron);
      });
    }
    if(ruined){
      stall(-4.34,.01,-1,false);stall(3.96,.49,1,true);
      if(storyVisit){
        // The broken bowl fell into the same pool. Prop Moss face up on
        // its lintel and keep his loose ear and the trail on the stone.
        const seat={x:-.82,y:.55,z:.84,angle:1.17};
        put(box,-.8,.272,.8,.9,.29,.54,0x716369,0,-.37,.07,wall);
        put(box,seat.x,.465,seat.z,.89,.17,.54,0x9a8680,0,-.37,0,wall);
        put(box,-.34,.32,1.29,.32,.25,.32,0x746162,0,.3,0,wall);
        moss.place(matrix.clone(),0,0,0,1.42);
        moss.rest(true,seat);
        const scraps=moss.scraps({ear:[-.36,.445,1.25],
          tufts:[[-.55,.55,1.04,.054],[-1.04,.55,.87,.058],[-1.26,.42,1.03,.05],[-1.82,0,1.1,.06],[-2.07,0,1.14,.081],[-2.94,0,.94,.067]],
          patches:[[-1.14,.55,.91,.054,.35],[-1.98,0,1.14,.044,.93],[-2.59,0,.93,.075,.35],[-3.31,0,.99,.068,.41]]});
        scene.add(scraps);toyParts.push(scraps);
        for(const part of toyParts)part.traverse(node=>{node.castShadow=false;});
      } else {
      originalProp=true;
      const {x,y,z}=trough;
      put(pole,x,.105,z,.99,.21,.99,0x3b2c2c,0,0,0,wall);
      moss.place(matrix.clone(),x,y,z,1.5);
      for(let j=0;j<26;j++){
        const a=tau*j/26,r=radius+.079,h=y+.018+rand()*.07;
        put(box,x+r*sin(a),h/2,z+r*cos(a),.247,h,.191,grey(),0,a,0,wall);
        if(j%4)put(box,x+(r+.089)*sin(a),h-.064,z+(r+.089)*cos(a),.246,.026,.039,0x8e7662,0,a,0,wall);
      }
      originalProp=false;
      }
    }else{
      stall(-3.69,1.19,-1,false);stall(3.74,.52,1,true);stall(-3.63,-3.4,-1,true);
    }
    // A common stone basin anchors the two histories.
    const marble=ruined?0x617784:storyVisit?0xf7e6c4:0xe5caa2;
    const pool=new T.MeshPhongMaterial({specular:0x578995,shininess:29,emissive:0x155457});
    pool.userData.flowing=true;
    pool.onBeforeCompile=shader=>{
      shader.uniforms.flow=clock;
      if(storyVisit){
        shader.uniforms.surface={value:patina};shader.uniforms.heavens={value:sky};
        shader.vertexShader='varying vec3 basin;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          basin=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;`);
        // A single sample from the actual vault, plus an analytic reflection
        // of the ecliptic. No second scene draw on either side of the wipe.
        shader.fragmentShader='varying vec3 basin;uniform float flow;uniform sampler2D surface,heavens;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec2 p=basin.xz;
          float d=length(p);
          // Fold the seven streams into one sector. Only their landings
          // disturb the green wash; the little upper bowl stays still.
          float sector=mod(atan(p.y,p.x)+.448799,.897598)-.448799;
          float hit=length(vec2(d-1.37,1.37*sector));
          vec2 nib=texture2D(surface,p*vec2(.28,.79)).rg-.5;
          float wake=(1.-smoothstep(.04,.22,hit))*sin(77.*hit-flow*2.7+nib.r);
          float roll=.15*sin(12.*p.y+2.4*p.x+.31*flow)+wake;
          vec3 ripple=normalize(vec3(.02*roll+.08*nib.y,1.,.04*roll+.06*nib.x));
          vec3 r=reflect(normalize(basin-cameraPosition),ripple);
          vec2 st=vec2(fract(atan(r.z,-r.x)*.159155),.5+asin(clamp(r.y,-1.,1.))*.31831);
          vec3 lightWell=texture2D(heavens,st).rgb;
          float bank=basin.y>.9?.82:1.46;
          float shade=smoothstep(.12,.55,d)*(1.-smoothstep(bank-.21,bank,d));
          vec3 water=mix(vec3(.007,.047,.068),vec3(.033,.185,.168),.52+roll*.29+nib.x);
          water+=lightWell*.135+vec3(.59,.51,.32)*smoothstep(.54,.97,wake);
          // Compress the reflected disc and its gilt limb into the visible
          // strip between the foot and the coping. Break it along the grain.
          vec2 eye=normalize(cameraPosition.xz);
          vec2 mark=vec2(dot(p,vec2(eye.y,-eye.x)),dot(p,eye)-.89);
          float grain=sin(51.*mark.y+2.3*sin(27.*mark.y+mark.x*5.)+.43*flow);
          float drag=.066*grain+nib.x*.42;
          float inlay=length(vec2(mark.x+drag,1.29*mark.y+nib.y*.14));
          float ink=1.-smoothstep(.31,.4,inlay);
          float rim=1.-smoothstep(.007,.03,abs(inlay-.413));
          if(basin.y<.9){
            water=mix(water,vec3(.004,.019,.036),ink*(.71+.27*grain));
            water+=vec3(.46,.29,.09)*rim*smoothstep(-.03,.073,drag);
          }
          outgoingLight=.033*outgoingLight+water*(.25+.75*shade);
          #include <opaque_fragment>`);
        return;
      }
      shader.vertexShader='varying vec2 basin;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nbasin=position.xz;');
      shader.fragmentShader='varying vec2 basin; uniform float flow;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float rings=sin(length(basin)*72.-flow*5.+sin(basin.x*13.+flow));
        float wave=sin(basin.y*103.+sin(basin.x*31.+flow*1.5)+rings)+rings;
        outgoingLight*=.89+.16*wave;
        outgoingLight+=vec3(.43,.7,.77)*smoothstep(1.69,1.99,wave);
        #include <opaque_fragment>`);
    };
    const basin=new T.CylinderGeometry(1,1,1,36);
    // Taper each coping stone to meet its neighbours at the inner and
    // outer edges. The jug sits on the top course, not a floating decal.
    const coping=new T.BoxGeometry(1,.21,.39),corners=coping.attributes.position;
    for(let i=0;i<corners.count;i++){
      const width=2*(1.64+corners.getZ(i))*Math.tan(PI/28);
      corners.setX(i,corners.getX(i)*width);
    }
    coping.computeVertexNormals();
    for(let row=0;row<3;row++)for(let i=0;i<28;i++) {
      const a=tau*(i+row*.5)/28;
      if(ruined&&row===2&&i>=4&&i<=7)continue;
      if(storyVisit&&ruined&&row>0&&i>=23&&i<27&& (row===2||i===25))continue;
      originalProp=ruined && row>0;
      if(row===2){
        put(coping,sin(a)*1.64,.525,cos(a)*1.64,1,1,1,grey(),0,a,0,wall);
        if(storyVisit){
          group(0,0,0,a,0,()=>{
            // Recessed champlevé band. Leave each break open all the way
            // through the trim rather than suspending a ring in midair.
            put(box,0,.521,1.836,.406,.131,.023,enamel,0,0,0,bronze);
            for(const h of [.445,.602])put(box,0,h,1.843,.418,.029,.033,ormolu,0,0,0,bronze);
            for(const s of [-1,1]){
              curl(1.849,[s*.013,.5,s*.099,.671,s*.144,.409,s*.211,.54],.012,ormolu,.008,8);
              put(leaf,.1*s,.52,1.86,.019,.049,.016,pearl,0,0,.89*s,bronze);
              if(!ruined||![3,8,22,27].includes(i))put(box,0,.631,1.63+.163*s,.381+s*.035,.004,.017,ormolu,0,0,0,bronze);
            }
            put(leaf,0,.519,1.86,.029,.063,.028,ormolu,0,0,0,bronze);
          });
        }else{
          put(box,sin(a)*1.834,.465,cos(a)*1.834,.413,.029,.027,gold,0,a,0,bronze);
          put(box,sin(a)*1.839,.514,cos(a)*1.839,.067,.067,.018,gold,0,a,PI/4,bronze);
        }
      }else put(box,sin(a)*1.64,.105+row*.21,cos(a)*1.64,.37,.21,.29,grey(),0,a,0,wall);
    }
    originalProp=false;
    if(!ruined)put(basin,0,.51,0,1.51,.068,1.51,0x2ba8a5,0,0,0,pool);
    if(ruined){
      // With the basin drained, expose the foot, recess and fallen ornament.
      put(basin,0,.075,0,1.523,.15,1.523,0x574745,0,0,0,wall);
      put(basin,0,.242,0,.538,.184,.538,grey(),0,0,0,wall);
      put(basin,0,.414,0,.469,.174,.469,marble,0,0,0,wall);
      for(let i=0;i<36;i++){
        const a=i*2.4,r=.69+rand()*.6,d=.084+rand()*.21;
        put(rock,cos(a)*r,.139+d*.32,sin(a)*r,d,d*.63,d*.77,grey(),.22,a,rand());
      }
      if(!storyVisit)put(ring,-.65,.29,.72,.51,.49,.47,gold,1.29,-.57,.21,bronze);
    }
    originalProp=ruined;
    put(skirt,0,.92,0,.46,.85,.46,marble,0,0,0,wall);
    for(const y of [.61,.682,1.051,1.104]){
      const r=.65-y*.283;put(pole,0,y,0,r,.043,r,gold,0,0,0,bronze);
    }
    for(let i=0;i<12;i++){
      const a=i*tau/12;
      put(leaf,sin(a)*.381,.851,cos(a)*.381,.056,.153,.038,0x136a75,-.27,a);
      if(storyVisit)group(0,0,0,a+PI/12,0,()=>{
        for(const s of [-1,1])curl(.353,[.09*s,.67,.135*s,.82,.025*s,.85,0,1.132],.017,ormolu,.006,8);
      });
    }
    const bowl=turn([[0,-.175],[.27,-.175],[.34,-.161],[.46,-.11],[.77,-.033],[.94,.071],[1,.166],[.934,.172],[.86,.078],[.55,.018],[0,.018]],36);
    for (let i=0;i<(ruined||storyVisit?1:3);i++) {
      const y=1.29+i*.733,r=.89-i*.248;
      if(storyVisit&&ruined){
        const arc=new T.LatheGeometry(bowl.parameters.points,22,.38,3.58);
        put(arc,0,y,0,r,1,r,marble,0,0,0,wall);
        put(new T.TorusGeometry(1,.073,6,20,3.58),0,y+.174,0,r,r,r,marble,PI/2,0,-2.39,soft);
        put(rock,.77,.35,-.3,.34,.32,.37,marble,.42,.09,.22,wall);
        continue;
      }
      put(bowl,0,y,0,r,1,r,marble,0,0,0,wall);
      put(ring,0,y+.174,0,r,r,r,storyVisit?enamel:marble,PI/2,0,0,storyVisit?bronze:soft);
      if(storyVisit){
        const reed=new T.TorusGeometry(.923,.014,5,56);
        for(const h of [.135,.209])put(reed,0,y+h,0,1,1,1,ormolu,PI/2,0,0,bronze);
      }
      put(ring,0,y+.12,0,r*.975,r*.975,r*.55,gold,PI/2,0,0,bronze);
      if(!ruined)put(basin,0,y+.168,0,r*.94,.042,r*.94,0x75c0c4,0,0,0,pool);
      for(let j=0;j<14;j++) {
        const a=j*tau/14;
        put(bladeLeaf,r*.53*cos(a),y-.09,r*.53*sin(a),r*.246,r*.41,.285,marble,.88,PI/2-a,0,greens);
        put(leaf,r*.904*cos(a),y+.045,r*.904*sin(a),r*.054,.097,r*.067,gold,0,-a,-.51,bronze);
        if(!ruined && j%2===0) {
          const end=i===0?1.37:r+.329;
          const height=storyVisit?.989:i===0?.89:.733;
          for(let n=0;n<9;n++) {
            const p=u=>[(r+(end-r)*u)*cos(a),y+(storyVisit?.247:.18)-height*u*u,(r+(end-r)*u)*sin(a)];
            beam(p(n/9),p((n+1)/9),storyVisit?.008:.014,storyVisit?0x97ccc0:0x83cfd5,.012,pole,soft);
          }
          drift.push({a,r,end,y:y+(storyVisit?.247:.18),height});
          if(storyVisit){
            for(const s of [-1,1]){
              const splash=u=>[end*cos(a)+s*u*.046,.549+(.026+.012*sin(a+s))*sin(PI*u),end*sin(a)+u*.022];
              for(let n=0;n<5;n++)beam(splash(n/5),splash((n+1)/5),.006,0xffefbc,.006,box,lit);
            }
          }else if(!i)for(let q=0;q<12;q++)put(leaf,end*cos(a)+rand()*.12-.06,.548+rand()*.06,end*sin(a)+rand()*.12-.06,.018,.038,.018,0xbcffff,0,a,rand(),lit);
        }
      }
      if(!ruined&&!storyVisit){
        put(skirt,0,y+.385,0,.182,.55,.182,marble,0,0,0,wall);
        for(const h of [.26,.48,.527])put(pole,0,y+h,0,h===.26?.18:.146,.031,h===.26?.18:.146,gold,0,0,0,bronze);
      }
    }
    originalProp=false;
    if(storyVisit){
      // The pass is measured by a black sun in a gilded seed pod. Rather
      // than rotating to face us, its brass ecliptic passes behind one horn
      // and in front of the other. In the dry history it has hit the bowl.
      const y=2.86;
      const flare=t=>.007+.086*sin(t*PI)**1.3;
      for(const s of [-1,1]){
        group(0,0,0,s<0?PI:0,0,()=>{
          const tip=ruined?(s>0?2.23:1.79):2.51;
          const x=ruined?(s>0?.89:.53):.58;
          curl(0,[.015,1.42,.13,1.87,.42,1.96,x,tip],.12,enamel,.049);
          for(const face of [-1,1]){
            curl(face*.054,[.04,1.43,.13,1.83,.382,1.98,x,tip],.031,ormolu,.013);
            curl(face*.079,[.06,1.43,.57,1.51,.35,1.9,.79,2.02],flare,ruined?enamel:pearl);
            curl(face*.134,[.11,1.458,.49,1.576,.46,1.88,.775,2.012],.017,ormolu);
          }
          if(ruined){
            put(leaf,x,tip,0,.077,.195,.067,enamel,-.08,.14,-.55,bronze);
            curl(.03,[x,tip,x+.135,tip+.24,x+.27,tip+.15,x+.29,tip+.23],.024,ormolu);
          }else {
            curl(0,[.31,1.91,.87,2.21,1.025,2.71,.69,3.44],.087,enamel,.009,24);
            for(const face of [-1,1]){
              curl(face*.047,[.31,1.91,.81,2.24,1.03,2.72,.69,3.44],.026,ormolu,.007,24);
              curl(face*.058,[.32,1.94,1.56,2.43,.79,3.08,.89,3.48],.034,ormolu,.002,22);
              curl(face*.056,[.45,2.03,1.04,2.45,.75,2.78,.69,2.52],.022,ormolu);
            }
            put(leaf,.864,2.806,0,.046,.19,.038,0xffda82,0,0,.13,bronze);
          }
        });
      }
      if(!ruined){
        put(skirt,0,1.786,0,.206,.712,.206,enamel,0,0,0,bronze);
        put(leaf,0,2.132,0,.117,.183,.106,ormolu,0,0,0,bronze);
        for(const h of [1.5,1.65,1.93,2.045])put(ring,0,h,0,.56-h*.21,.56-h*.21,.21,ormolu,PI/2,0,0,bronze);
        const jewel=canvas(512,256,(c,w,h)=>{
          const g=c.createLinearGradient(0,0,0,h);
          for(const [at,dye] of [[0,'#69989c'],[.29,'#082b39'],[.52,'#020e19'],[.77,'#073041'],[1,'#35868d']])g.addColorStop(at,dye);
          c.fillStyle=g;c.fillRect(0,0,w,h);
          for(let i=0;i<2600;i++){
            const x=brush()*w,y=brush()*h;
            c.fillStyle=i%17?'#08142531':'#ffcb854e';
            c.fillRect(x,y,1+brush()*6,brush()*2);
          }
        });
        const core=new T.MeshPhongMaterial({map:jewel,specular:0x1c2730,shininess:87});
        put(new T.SphereGeometry(1,40,22),0,y,0,.386,.386,.293,0xffffff,0,0,0,core);
        arc(0,y,0,.389,.023,pearl,0,tau,64);
        arc(0,y,-.03,.433,.011,ormolu,0,tau,64);
        arc(0,y,0,.588,.034,enamel,0,tau,64);
        arc(0,y,.035,.582,.012,ormolu,0,tau,64);
        arc(0,y,.028,.633,.009,ormolu,0,tau,64);
        // The thin corona is real metal set just inside the limb.
        put(new T.TorusGeometry(.378,.011,4,64),0,y,.078,1,1,1,0xffe5a1,0,0,0,lit);
        for(let j=0;j<60;j++){
          const a=tau*j/60,h=j%5?.048:.113;
          put(box,.539*cos(a),y+.539*sin(a),.002,h,j%5?.009:.023,.022,ormolu,0,0,a,bronze);
          if(!(j%5))put(leaf,.651*cos(a),y+.651*sin(a),.012,j%15?.067:.132,.033,.033,pearl,0,0,a,bronze);
        }
        group(0,y,0,.27,-.29,()=>{
          stroke(t=>[1.07*cos(t*tau),.204*sin(t*tau),.45*sin(t*tau)],.015,ormolu,.015,72);
          for(const s of [-1,1])put(sphere,s*1.069,0,0,.047,.047,.047,pearl,0,0,0,bronze);
        });
        for(const s of [-1,1]){
          curl(0,[.45*s,3.278,.28*s,3.44,.14*s,3.53,0,3.96],.023,ormolu);
          put(leaf,.386*s,3.412,0,.036,.175,.032,ormolu,0,0,.52*s,bronze);
        }
        put(leaf,0,3.728,0,.065,.223,.067,pearl,0,0,0,bronze);
        light(.34,3.067,.092,1.36,0xffad39,.74);
      }else{
        group(.07,1.462,-.16,-.31,-.53,()=>{
          for(const r of [.537,.618])arc(0,0,0,r,.035,ormolu,0,2.39);
          for(let i=0;i<18;i++)put(box,.57*cos(i*.14),.57*sin(i*.14),0,.132,.021,.031,enamel,0,0,i*.14,bronze);
        });
        put(rock,.89,.26,.53,.375,.276,.324,0x16363d,.31,.56,.28,bronze);
      }
    }else if(!ruined){
      put(leaf,0,3.53,0,.153,.298,.153,0x21b8b0,0,0,0,bronze);
      for(let i=0;i<6;i++)put(leaf,.146*cos(i*PI/3),3.43,.146*sin(i*PI/3),.066,.206,.061,gold,0,-i*PI/3,-.53,bronze);
      light(0,3.61,.17,1.03,0xffe984,.74);
    }
    originalProp=true;
    group(...jugBase.toArray(),.17,0,()=>{
      const shape=[[0,0],[.082,0],[.09,.018],[.089,.027],[.135,.086],[.145,.164],[.122,.222],[.076,.271],[.068,.315],[.088,.341],[.088,.357],[.068,.357],[.055,.315],[0,.278]];
      const pottery=new T.LatheGeometry(shape.map(p=>new T.Vector2(...p)),28);
      // A single fired-in crescent around the shoulder, ash at the foot.
      // It turns with the handle instead of following the visitor's eye.
      const clay=storyVisit?new T.MeshLambertMaterial({map:canvas(256,128,c=>{
        const wash=c.createLinearGradient(0,28,0,128);
        wash.addColorStop(0,ruined?'#a23629':'#d53c28');wash.addColorStop(.5,ruined?'#94352d':'#bf3023');
        wash.addColorStop(1,ruined?'#3f3032':'#692525');
        c.fillStyle=wash;c.fillRect(0,0,256,128);
        c.fillStyle=ruined?'#bd6750':'#eda366';
        c.fill(new Path2D('M219 82Q216 70 233 58Q223 70 222 79Z'));
      })}):glaze;
      const band=storyVisit&&ruined?0xb0764c:0xffb75b,finish=storyVisit?soft:bronze;
      put(pottery,0,0,0,1,1,1,storyVisit?0xffffff:0xdd1a0e,0,0,0,clay);
      if(storyVisit)put(pole,0,.002,0,.094,.004,.094,0x271319);
      put(pole,0,.336,0,.064,.008,.064,0x421015);
      put(ring,0,.343,0,.086,.086,.074,band,PI/2,0,0,finish);
      for(const [y,r] of [[.021,.091],[.104,.14],[.181,.141],[.213,.129]])put(basin,0,y,0,r,.009,r,band,0,0,0,finish);
      for(let i=0;i<16;i++){
        const a=i*tau/16;
        put(box,.144*sin(a),.144,.144*cos(a),.028,.028,.005,storyVisit&&ruined?0xe2a463:0xffdc9a,0,a,PI/4,finish);
      }
      put(ring,.135,.204,0,.084,.098,.211,storyVisit&&ruined?0x9b3225:0xc52414,0,0,0,storyVisit?soft:glaze);
    });
    originalProp=false;
    if(!ruined){
      if(storyVisit){
        // Clumps, not a garland. Leave the letter and the path from the toy
        // stall clear, including where the loose thread will be in the ruin.
        for(const [a,count,k] of [[.46,4,.7],[.84,9,1.15],[1.21,4,.77],[1.99,7,.8],[2.32,5,1.09],[2.97,6,.84],[3.65,9,.86],[4.49,7,.74],[5.08,5,1]]){
          for(let j=0;j<count;j++){
            const angle=a+.04*(j-count*.5),r=1.98+rand()*.18;
            const x=r*cos(angle),z=r*sin(angle),scale=k*(.63+rand()*.58);
            put(rock,x,.024,z,.131,.052,.137,0x163834,0,angle,0,soft);
            for(let i=0;i<5;i++)put(bladeLeaf,x,.02,z,.088,.166+.062*sin(i+j),.21,
              [0x174c41,0x406039,0x246052][(i+j)%3],.64,angle+i*2.4,.13,greens);
            const h=.115+scale*rand()*.104;
            beam([x,.053,z],[x,h+.09*scale,z+.035],.007,0x617530);
            bouquet(x,h,z,scale,j%3!==1);
          }
        }
      }else for(let j=0;j<102;j++) {
        const a=.46+rand()*4.7,r=1.99+rand()*.235;
        const h=.035+rand()*.073;
        for(let i=0;i<3;i++)put(bladeLeaf,cos(a)*r,h*.3,sin(a)*r,.097,.21,.206,pick([0x2d7149,0x468744,0x8db532]),.33+rand()*.6,rand()*tau,0,greens);
        bouquet(cos(a)*r,.107+h*.69,sin(a)*r,.84+rand()*.44,j%3!==0);
      }
      for(let j=0;j<140;j++){
        const a=rand()*tau,r=2.27+rand()**2*1.15;
        put(petal,r*cos(a),.012,r*sin(a),.027,.053,.04,pick([0xee592e,0xf6993a,0xffaf9e,0xffcc55]),1.52,a*6,0,greens);
      }
    } else {
      // Sink each chip into the street. The ring around the trough must
      // remain clear of even the largest fragments.
      const shard=new T.IcosahedronGeometry(),chips=shard.attributes.position;
      for(let i=0;i<chips.count;i++){
        const x=chips.getX(i),y=chips.getY(i),z=chips.getZ(i);
        chips.setXYZ(i,x+.24*y,.82*y+.17*x,z-.25*x);
      }
      shard.computeVertexNormals();
      function wreckage(x,z,spread,count){
        for(let j=0;j<count;j++){
          const angle=rand()*tau,r=spread*Math.sqrt(rand());
          const px=x+r*sin(angle),pz=z+r*cos(angle),s=.029+.297*rand()**2*(1.26-r/spread);
          if(storyVisit && Math.abs(px-1.2)<1+s && Math.abs(pz-2.49)<.31+s)continue;
          if(storyVisit && ((Math.abs(px+.844)<.701+s&&Math.abs(pz-3.03)<.34+s)||
            (Math.abs(px+.215)<.701+s&&Math.abs(pz-4.27)<.32+s)))continue;
          if((!storyVisit && Math.hypot(px-trough.x,pz-trough.z)<1.14+s)||Math.hypot(px,pz)<1.88+s)continue;
          if(j%7===0)put(box,px,s*.24,pz,1.44*s,.64*s,1.99*s,pick([0x865445,0x655a53,0x59383c]),.35,angle,.19,wall);
          else put(shard,px,.32*s,pz,s*1.27,s*.76,s,grey(),rand()*.39,angle,rand()*.43,storyVisit?wall:matte);
        }
      }
      for(const [x,z,r,n] of [[-3.45,-1.22,1.9,87],[-3.84,2.59,1.63,53],[2.28,1.67,1.33,64],[2.87,-2.81,2.69,97],
        [-1.76,2.78,1.32,47],[.85,4.59,1.26,42],[1,-6.8,2.71,88],[4.59,4,2.14,70],[-3,6,2.6,78],[2.34,10,1.91,39]])wreckage(x,z,r,n);
      // A handcart has shed one wheel; its staves lie across the cobbles.
      group(3.38,0,1.28,-.73,0,()=>{
        for(let j=0;j<6;j++)put(box,(j-3)*.174,.077+j*.012,.08,.142,.107,1.84-rand()*.52,trim,.094,.31*rand(),-.21,timber);
        const rim=new T.TorusGeometry(.531,.046,6,28);
        const arch=new T.TorusGeometry(.474,.047,6,21,4.95);
        group(-.38,.552,.10,-.08,.23,()=>{
          put(rim,0,0,0,1,1,1,iron,.18);
          put(arch,0,0,0,1,1,1,0x905937,.18,0,0,timber);
          put(pole,0,0,0,.11,.262,.107,oak,PI/2+.18);
          put(pole,0,-.025,.135,.068,.042,.068,gold,PI/2+.18,0,0,bronze);
          for(let j=0;j<11;j++){
            const a=tau*j/11,r=j>8?.181:.47;
            beam([0,0,0],[r*cos(a),r*.985*sin(a),r*.179*sin(a)],.037,0x8a5d3d,.034,box,timber);
          }
        });
      });
      for(const [x,z,yaw,len] of [[-1.88,2.61,-1.03,1.78],[2.14,1.4,.11,2.47],[1.1,4.67,-.88,1.92],[3.72,-2.55,2.04,3.3],[-3.1,-1.82,1.4,1.95]]){
        group(x,.054,z,yaw,0,()=>{
          put(box,0,0,0,.098,.09,len,0x332929,0,0,.31,timber);
          put(box,.24,.017,.16,.119,.069,len*.62,0x71403a,-.066,.52,0,timber);
          for(let j=0;j<9;j++)put(box,rand()*.8-.4,-.022,rand()*len-len/2,.031,.036,.12+.24*rand(),trim,0,rand()*1.9,0,timber);
        });
      }
      originalProp=true;
      // A splintered socket remains where the column carried the upper bowls.
      for(let i=0;i<9;i++) {
        const a=i*tau/9;
        put(rock,.197*cos(a),1.462,.197*sin(a),.146,.114+rand()*.226,.133,grey(),.37,a);
      }
      originalProp=false;
    }
    // A branching lime tree divides the paths. Its silhouette aligns in both
    // timelines so the first comparison is part of the architecture.
    const sprayMap=canvas(192,192,(c,w,h)=>{
      for(let j=0;j<530;j++){
        const a=brush()*tau,r=brush()**.64*82;
        c.save();c.translate(w/2+r*sin(a),h/2+r*cos(a)*.86);c.rotate(a+brush()*2);
        c.beginPath();c.moveTo(0,-11);c.quadraticCurveTo(13,0,0,14);c.quadraticCurveTo(-10,2,0,-11);
        c.fillStyle=`hsl(${30+20*brush()} 58% ${48+35*brush()}%)`;c.fill();c.restore();
      }
    });
    const autumn=new T.MeshLambertMaterial({map:sprayMap,alphaTest:.48,side:T.DoubleSide});
    group(0,0,10,0,0,()=>{
      for(let i=0;i<18;i++) {
        const a=tau*i/18;
        for(let row=0;row<2;row++)put(box,1.25*cos(a),row*.24+.12,1.25*sin(a),.36,.235,.44,grey(),0,-a,0,wall);
        put(box,1.25*cos(a),.502,1.25*sin(a),.43,.06,.467,grey(),0,-a,0,wall);
        if(!ruined){
          put(box,1.443*cos(a),.346,1.443*sin(a),.026,.081,.081,gold,0,-a,0,bronze);
          for(let j=0;j<3;j++)bouquet(cos(a+j*.112)*1.09,.53+rand()*.159,sin(a+j*.112)*1.09,1.18);
        }
      }
      put(pole,0,.31,0,1.11,.26,1.11,0x4c4731);
      for(let i=0;i<9;i++) {
        const a=tau*i/9;
        const a0=[cos(a)*1.05,.41,sin(a)*1.05],a1=[cos(a+.42)*.287,1.15+sin(i)*.21,sin(a+.42)*.287];
        const a2=[.065+cos(a-.32)*.202,2.24+sin(i*7)*.18,sin(a-.32)*.223],a3=[cos(a)*1.46,3.46+i*.109,sin(a)*1.31];
        const bark=ruined?0x3e393f:i%2?0x783d27:0x93513a;
        beam(a0,a1,.247,bark,.212,twig,timber);beam(a1,a2,.22,bark,.205,twig,timber);beam(a2,a3,.19,bark,.18,twig,timber);
        put(rock,...a2,.163,.175,.174,bark);
        for(let j=0;j<5;j++) {
          const end=[a3[0]+cos(a+j)*1.79,a3[1]+.75+j*.27,a3[2]+sin(a+j)*1.83];
          beam(a3,end,.072,bark,.061,twig);
          if(!ruined){
            for(let n=0;n<11;n++){
              const angle=2.399*n,rad=.28+.64*rand();
              put(pine,end[0]+sin(angle)*rad,end[1]+rand()*1.34-.56,end[2]+cos(angle)*rad,
                1.62,1.43,1,pick([0xff9429,0xe76412,0xffc543,0xf89d16,0xe94a18]),.77-rand()*1.38,n,rand(),autumn);
            }
            for(let n=0;n<7;n++)put(bladeLeaf,end[0]+sin(n)*.92,end[1]-rand()*1.06,end[2]+cos(n)*.87,.107,.24,.25,
              pick([0xd7411e,0xf29b21,0xf4b11c,0xbd2419,0xec6227]),2.39,n,rand(),greens);
          }else for(let n=0;n<3;n++){
            const tip=[end[0]*1.14,end[1]+n*.21,end[2]+cos(n)*.35];
            beam(end,tip,.026,bark,.026,twig);
          }
        }
      }
      if(!ruined){
        for(let i=0;i<25;i++){
          const a=i*.15+1.19;
          bouquet(.473*cos(a),.91+i*.093,.49*sin(a),.78,i%5===0);
        }
        for(const [x,y,z] of [[-1.24,2.53,.78],[-.69,2.02,1.06],[-1.75,3.04,.083]]){
          beam([x,y+.23,z],[x,4.58,z],.012,iron);lantern(x,y,z);
        }
        for(let i=0;i<145;i++){
          const a=rand()*tau,r=1.53+rand()*3.1;
          put(bladeLeaf,r*sin(a),.017,r*cos(a),.055,.131,.043,pick([0xf0961a,0xb84317,0xedb829,0xd55610]),1.44,rand()*tau,0,greens);
        }
      }else{
        beam([.96,3.47,.72],[.96,2.31,.72],.013,iron);
        group(.96,2.19,.72,0,.32,()=>{
          for(const s of [-1,1]){
            put(pole,0,s*.15,0,.127,.045,.123,iron);
            put(box,s*.081,0,.045,.024,.29,.022,iron);
          }
          put(cone,0,.21,0,.15,.146,.15,iron);
        });
        for(let i=0;i<14;i++){
          const a=i*.38;
          beam([cos(a)*1.05,.485,sin(a)*1.05],[cos(a)*1.24,.61+.22*sin(i),sin(a)*1.24],.028,oak,.027,twig);
        }
      }
    });
    // Keep the lamp standards behind the approach to each stall. Swags
    // terminate at hooks on a particular gable, not mid-air between them.
    if(storyVisit&&!ruined){
      put(leaf,0,5.28,-.44,.112,.281,.156,ormolu,0,0,0,bronze);
      arc(0,5.152,-.301,.151,.022,ormolu,0,tau,19);
      put(leaf,0,5.074,-.298,.047,.161,.036,pearl,0,0,0,lit);
    }
    if(storyVisit)for(const side of [-1,1]){
      // The winter garden used to bridge the lane. The two ribs land on
      // their own piers, flanked by lower outriggers over the market stalls.
      group(0,0,-.44,side===1?0:PI,0,()=>{
        const pier=3.01;
        put(skirt,pier,.28,0,.279,.56,.279,iron);
        put(pole,pier,1.81,0,.099,2.73,.099,enamel,0,0,0,bronze);
        for(const y of [.142,.44,.545,.639,2.373,2.508,2.669,3.088])put(pole,pier,y,0,y===.142?.271:.155,.046,y===.142?.271:.155,ormolu,0,0,0,bronze);
        for(const x of [2.89,3.13])put(pole,x,1.718,0,.018,2.892,.018,ormolu,0,0,0,bronze);
        if(ruined&&side===1){
          curl(0,[pier,2.799,2.977,3.571,3.288,3.373,3.921,3.955],.126,iron,.047);
          curl(.042,[pier,2.477,2.668,3.473,2.804,3.516,2.808,3.848],.099,enamel,.02);
          curl(0,[3.36,3.514,3.654,3.129,3.764,3.641,4.13,3.363],.028,ormolu);
          beam([3.019,2.606,.173],[4.61,.422,1.1],.094,iron);
          return;
        }
        const end=ruined?1.22:0,top=ruined?4.4:5.254;
        for(const z of [-.114,.114]){
          const ink=0x101d27;
          curl(z,[3.01,2.517,2.861,4.51,1.66,4.428,end,top],.139,ink,.061,26);
          curl(z,[3.014,2.963,2.74,4.653,2.08,4.64,ruined?1.05:0,top+.23],.065,enamel,.043,20);
          curl(z,[3.01,2.777,3.171,4.429,4.231,4.629,5.719,4.833],.109,ink,.076,20);
          curl(z,[3.01,2.63,3.548,4.066,3.769,3.212,4.138,4.424],.062,ink,.023);
          curl(z,[3.01,2.66,2.568,3.799,2.271,3.217,1.889,4.332],.061,ink,.023);
          curl(z,[3.04,2.99,3.271,4.327,2.819,4.61,3.051,5.34],.047,enamel,.003);
          if(z*side>0){
            // Taper off the gold where the shoulder turns out of the light.
            curl(z+side*.093,[3.005,3.159,2.812,4.021,2.315,4.235,1.614,4.537],u=>.017*sin(u*PI),ormolu);
            curl(z+side*.101,[3.035,3.042,3.193,3.874,3.625,4.2,4.212,4.424],u=>.012*sin(u*PI),pearl);
          }
          for(const s of [-1,1]){
            const front=z*1.57;
            curl(front,[3,2.524,3+s*.338,3.752,3+s*.998,3.389,3+s*1.039,4.37],.032,ink,.005);
            curl(front,[3,2.86,3+s*.033,4.17,3+s*.737,4.342,3+s*1.416,4.55],.042,s>0?ink:0x906442,.009);
            curl(front,[3,3.863,3+s*.6,4.944,3+s*.146,4.941,3,4.157],.025,ormolu,.016);
            arc(3+s*.886,3.97,front,.151,.02,ormolu,.17,5.71,15);
          }
        }
        for(let j=0;j<9;j++){
          const a=tau*j/9;
          put(leaf,3+.14*cos(a),4.084+.18*sin(a),0,.078,.303,.086,j%2?enamel:ormolu,0,0,a-PI/2,bronze);
        }
        for(const x of [2.09,3.89]){
          put(pole,x,3.568,0,.017,1.011,.017,iron);
          put(pole,x,4.056,0,.026,.344,.026,ormolu,PI/2,0,0,bronze);
          for(const y of [3.193,3.75])put(leaf,x,y,0,.036,.083,.036,ormolu,0,0,0,bronze);
          if(!ruined)lantern(x,2.79,0);
          else put(leaf,x,3.117,0,.056,.107,.066,iron);
        }
        if(ruined){
          // The upper chord tore clear. Two lengths of cable and bent
          // gussets hang from the split ends rather than a clean cut.
          curl(0,[1.49,4.44,1.059,3.989,1.614,3.54,1.016,3.405],.018,iron,.009);
          curl(-.116,[1.193,4.62,.713,4.205,1.273,4.161,.959,3.74],.016,ormolu,.009);
          for(let j=0;j<8;j++){
            const x=.91+.11*sin(j*2.78),y=4.445+.12*cos(j*1.67),z=j%2?.114:-.114;
            beam([1.36,j%3?4.441:4.62,z],[x,y,z+.09*sin(j)],.048,iron,.062);
          }
        }else for(let j=0;j<7;j++){
          const x=1.314+.119*j,drop=.32+.127*sin(j*.92),y=4.761-.051*j;
          put(pole,x,y-drop*.5,0,.01,drop,.01,ormolu);
          put(leaf,x,y-drop,0,.034,.071,.035,pearl,0,0,0,lit);
        }
      });
    }
    else if(!ruined)for(const side of [-1,1])for(let i=0;i<5;i++){
      const x=side*(i===2?3.91:2.6),z=i===2?(side>0?2.61:3.38):10-i*3.69;
      const endX=side*(i===4?6.84:5.7),endY=4.44+(i%3)*.39,endZ=9-i*3.98;
      const pt=u=>[x+(endX-side*.247-x)*u,4.62+(endY-4.62)*u-.36*sin(u*PI),z+(endZ-z)*u];
      put(box,endX-side*.175,endY,endZ,.223,.088,.088,iron);
      for(let j=0;j<12;j++){
        const a=j/12,b=(j+1)/12;
        beam(pt(a),pt(b),.015,iron);
        if(j%3===1){
          const [fx,fy,fz]=pt(a);
          put(cone,fx,fy-.166,fz,.117,.368,.117,pick([0xbd3033,0xcd8530,0x30576a,0x934135]),PI);
        }
      }
      put(pole,x,2.33,z,.044,4.66,.044,oak);lantern(x,2.85,z);
      put(skirt,x,.21,z,.126,.416,.126,iron);
      for(const y of [.13,.4,2.55,3.21,4.51])put(pole,x,y,z,.081,.048,.081,gold,0,0,0,bronze);
    }
    // Nell weighs three coppers. Cut the patterns in millimetres, then bake
    // the coloured panels together at each joint. No per-lock or stitch draws.
    const routines=[];
    function resident(cloth,shawl,skin,hair,isNell){
      // The caller identifies each merchant by the dye of their coat.
      const florist=cloth===0x8b284b, grocer=cloth===0x543647;
      const body=new T.Group(),head=new T.Group(),arm=new T.Group();
      scene.add(body);body.add(head,arm);
      body.name=isNell?'Nell':florist?'Flower seller':grocer?'Grocer':'Orchard keeper';
      const ivory=0xffeac1,gilt=0xffc661,brass=0xb37531,leather=0x562e30,sole=0x231c2a;
      const ink=0x1b2737,lining=isNell?0x123048:grocer?0x271e2c:0x42243a;
      const dye=(t,k)=>new T.Color(t).multiplyScalar(k);
      // Dry strokes lie along the grain of the coat and hair, fixed to the
      // pattern even when the head turns. Share one swatch across the pieces.
      const nap=canvas(128,128,c=>{
        c.fillStyle='#fbf6f4';c.fillRect(0,0,128,128);
        for(let i=0;i<600;i++){
          const x=i*69%128,y=(i*i*31+i*5)%151-23;
          c.fillStyle=i%3?'#76404012':'#12416515';c.fillRect(x,y,1+i%2,4+i%19);
        }
        c.fillStyle='#fff';c.fillRect(0,0,8,8);
      });
      nap.wrapS=nap.wrapT=T.RepeatWrapping;
      const wool=new T.MeshLambertMaterial({map:nap,vertexColors:true,side:T.DoubleSide});
      const fine=isNell&&!NightQuality.low;
      const vertices=[],colors=[],indices=[],uv=[],paint=new T.Color();
      function vertex(x,y,z,tint,light=1,u=.004*x+.002*z,v=.004*y+.001*z){
        // Skin samples an unpainted corner of the swatch.
        if(tint===skin)uv.push(.03,.97);
        else uv.push(u,v);
        vertices.push(x*.001,y*.001,z*.001);
        paint.set(tint).multiplyScalar(light);
        colors.push(paint.r,paint.g,paint.b);
      }
      // Join successive rings, or leave a sheet open along its two edges.
      function surface(rows,sides,draw,open=false){
        const start=vertices.length/3, stride=sides+Number(open);
        for(let i=0;i<rows;i++)for(let j=0;j<stride;j++){
          draw(i,tau*j/sides,j/sides);
          if(!i||j===sides)continue;
          const a=start+(i-1)*stride+j,b=start+(i-1)*stride+(j+1)%stride;
          indices.push(a,b,a+stride,b,b+stride,a+stride);
        }
      }
      function finish(parent,material=wool){
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
        geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        geo.setIndex(indices);geo.computeVertexNormals();
        const mesh=new T.Mesh(geo,material);mesh.receiveShadow=true;parent.add(mesh);
        vertices.length=colors.length=indices.length=uv.length=0;
        return mesh;
      }
      // Profiles run from hem to collar: height, half-width, depth, forward
      // offset, lateral offset, optional change of dye at the selvage.
      function cut(tint,rows,sides=14,shape){
        surface(rows.length,isNell?sides:Math.max(8,Math.round(sides*.64)),(i,a)=>{
          const [y,w,d,z=0,x=0,t=tint]=rows[i];
          if(shape)shape(a,y,w,d,z,x,t);
          else vertex(x+w*sin(a),y,z+d*cos(a),t,1+.065*cos(3*a+i*.6));
        });
      }
      // Swept, tapered brush strokes. Carry the same cross-section round a
      // bend so the copper ridges on a lock continue all the way to its tip.
      function stroke(tint,r,path,sides=5,highlight=0){
        const points=path.map(([x,y,z])=>V(x,y,z));
        const dir=V(),across=V(),out=V(0,0,1),p=V();
        surface(points.length,isNell?sides:Math.max(4,Math.round(sides*.7)),(i,a)=>{
          if(!a){
            dir.subVectors(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)]).normalize();
            if(Math.abs(dir.dot(out))>.98)out.set(0,1,0);
            if(Math.abs(dir.dot(out))>.98)out.set(1,0,0);
            across.crossVectors(dir,out).normalize();out.crossVectors(across,dir);
          }
          const width=path[i][3]??r;
          p.copy(points[i]).addScaledVector(across,sin(a)*width).addScaledVector(out,cos(a)*width);
          const light=1.08+highlight*(.56*cos(3*a)+.34*sin(i*1.56)+.48*cos(2*a));
          vertex(p.x,p.y,p.z,tint,light);
        });
      }
      function bead(tint,x,y,z,w,d=w,h=w,n=8){
        surface(5,isNell?n:6,(i,a)=>{
          const b=(i-2)*PI/4;
          vertex(x+w*cos(b)*sin(a),y+h*sin(b),z+d*cos(b)*cos(a),tint);
        });
      }
      const sides=[-1,1];
      for(const s of sides){
        // A planted heel, worn welt and a turned-out toe on the leading foot.
        const x=s*75,z=s*39;
        cut(leather,[[0,0,0,30],[0,49,94,30],[13,50,95,30],[15,49,95,30,0,brass],
          [20,48,94,30,0,leather],[39,47,92,30],[51,42,79,24],[65,38,51,3],
          [92,37,42],[147,44,46],[166,47,47],[167,48,49,0,0,brass],[173,48,49,0,0,brass],
          [174,44,45],[245,37,40]],12,(a,y,w,d,dz,dx,t)=>{
          const toe=dz+d*cos(a);
          vertex(x+w*sin(a)+s*toe*.17,y,z+toe,y<15?sole:t);
        });
        for(let i=0;i<3;i++)stroke(0xb5774c,2,[[x-16,86+i*19,z+38],[x+7,92+i*19,z+45],[x+24,98+i*19,z+40]],4);
      }
      const width=grocer?1.13:florist?1.04:1;
      if(grocer){
        for(const s of sides)cut(ink,[[169,40,45,s*39,s*75],[191,52,54,s*35,s*74],
          [277,59,60,s*23,s*72],[311,62,66,21,s*69],[340,59,66,19,s*65],[469,69,86,0,s*63],[591,65,81,0,s*62]],10);
        cut(cloth,[[427,136,115,0,0,brass],[435,143,121],[597,135,109]],16);
      }else{
        // The petticoat and heavier outer coat swing in different directions.
        function pleat(a,y,w,d,z,x,t){
          const flare=(620-y)/440,fold=cos(10*a+.004*y)+.36*sin(5*a-.006*y);
          const k=1+.065*fold*flare;
          const shade=isNell&&t===cloth&&sin(a)<-.68 ? ink : t;
          vertex(x+width*w*sin(a)*k,y+flare*(7*sin(3*a)+4*fold),z+d*cos(a)*k,shade,1+.16*fold);
        }
        cut(lining,[[162,0,0],[162,202,151],[176,204,152,0,0,ivory],[186,204,152,0,0,ivory],
          [191,203,151],[202,202,148],[348,157,118],[603,97,77]],fine?60:36,pleat);
        cut(cloth,[[199,177,134,-11,0,lining],[204,228,172,-12,0,gilt],[211,226,171,-12,0,gilt],
          [216,224,170,-12,0,lining],[224,224,170,-12],[250,216,165,-12],[256,215,164,-12,0,brass],
          [263,212,162,-12],[430,164,130,-6],[535,133,105,-2],[605,103,86]],fine?60:36,pleat);
        // An inset of cream linen flares over the skirt. The point of the bib
        // follows the belt rather than floating in front of the wearer's hips.
        const apron=[[223,112,179],[232,111,179],[241,110,177],[258,105,175],[278,103,171],[356,89,151],[480,75,125],[592,55,97]];
        surface(apron.length,12,(i,a,u)=>{
          const [y,w,z]=apron[i],f=u*2-1;
          const t=i===1||i===3?brass:Math.abs(f)>.84?gilt:ivory;
          vertex(f*w,y+14*f*f,z+7-18*f*f+2*cos(11*f),t,.99+.15*cos(11*f));
        },true);
        if(isNell){
          for(const s of sides){
            const thread=[];
            for(let j=0;j<=14;j++){
              const a=2.96*j/14,x=54*sin(a),y=332-54*cos(a);
              thread.push([s*x,y,184-(y-278)*.22-.002*x*x,j===14?0:3]);
            }
            stroke(0x125269,3,thread,4);
            stroke(brass,3,[[s*6,284,185],[s*46,320,177],[s*48,351,168],[s*36,366,165],[s*18,361,166,0]],4);
            stroke(0xbf7438,4,[[s*4,303,183,0],[s*20,325,178,8],[s*16,346,174,0]]);
          }
          stroke(0x12797c,8,[[0,302,185,0],[0,343,175,12],[0,406,160,0]],6);
        }
      }
      cut(cloth,[[566,117,92],[612,112,93],[664,118,95],[775,151,107],[826,157,95],
        [860,129,78],[887,57,56]],20,(a,y,w,d,z,x,t)=>vertex(width*w*sin(a),y,z+d*cos(a),t,.95+.12*sin(8*a+y*.01)));
      cut(leather,[[567,123,98,0,0,brass],[574,124,99],[610,118,98],[617,118,97,0,0,gilt]],18);
      for(const s of sides){
        stroke(gilt,4,[[s*69,613,79],[s*86,710,87],[s*90,792,95],[s*77,838,88]]);
        stroke(ivory,12,[[0,719,115,1],[s*46,799,108,17],[s*76,864,68,8]]);
      }
      for(let i=0;i<3;i++)bead(gilt,0,627+i*42,101+i*5,8);
      bead(gilt,0,593,102,26,10,23);bead(cloth,0,594,111,15,6,14);
      cut(skin,[[830,52,51],[914,44,44,9],[964,44,46,10],[1013,63,54,13]],14,
        (a,y,w,d,z)=>vertex(w*sin(a),y,z+d*cos(a),skin,.57+.15*cos(a)));
      for(const s of sides){
        stroke(cloth,54,[[s*112,827,0,34],[s*149,804,0,63],[s*163,766,0,65],[s*166,725,7,49],
          [s*177,636,35,52],[s*178,600,54,52],[s*179,581,60,37],[s*181,562,63,0]],12,.37);
      }
      // Bias folds of the vermilion scarf; a breeze lifts two cut ends, not
      // the whole coat. An enamel slide picks up the broken sun at the well.
      const red=isNell?0xff3420:shawl,ox=dye(shawl,.42);
      cut(shawl,[[804,175,121,0,0,ox],[816,193,127,0,0,red],[836,190,129],[847,172,120,0,0,ox],
        [852,165,122,0,0,red],[873,142,116],[886,116,104,0,0,ox],[891,112,104,0,0,red],
        [915,96,94],[926,87,86,0,0,red],[925,51,50,0,0,ox]],26,(a,y,w,d,z,x,t)=>{
          vertex(w*sin(a),y+14*sin(a+y*.02)-10*cos(a)+.12*(y-804),d*cos(a)+5,t,1+.12*sin(a*6));
        });
      if(isNell){
        for(const k of [0,1]){
          const tail=[[-98,863,116,22],[-148,855,111,46],[-196,819,94,55],[-215,782,77,60],
            [-222,728-18*k,48,69],[-249,688-38*k,5,68],[-282,669-63*k,-36,65],[-306,677-74*k,-68,61],
            [-311,682-75*k,-74,61],[-320,694-77*k,-83,64],[-325,699-79*k,-94,63],[-344,725-82*k,-126,65]];
          surface(tail.length,8,(i,a,u)=>{
            const [x,y,z,w]=tail[i],d=(u-.5)*w,twist=i*.27;
            const t=i===7||i===9||u===0||u===1?gilt:k?shawl:red;
            vertex(x+d*sin(twist),y-d*cos(twist)+(i===11?31*Math.abs(u-.5):0),z+9*sin(a+i*.5)+k*6,t,1+.32*sin(a+i));
          },true);
        }
      }
      bead(gilt,-98,845,113,27,15,26);bead(lining,-98,845,126,18,8,18);
      stroke(ivory,6,[[-98,824,134,0],[-98,845,136,9],[-98,868,134,0]]);
      if(isNell){
        bead(0xffefae,-111,857,137,6,3,5);
        // A chain stitched across the lowest fold with a single pearl drop.
        const chain=[];
        for(let j=0;j<=12;j++){
          const a=-.50+j*.108;
          chain.push([194*sin(a),831-22*sin(j*PI/12),132*cos(a)+9]);
        }
        stroke(gilt,2.4,chain,5);
        bead(ivory,27,801,141,6,5,9);
      }
      finish(body);

      // Paint in cheek coordinates. The lids cross the actual eye sockets;
      // the edge of the nose is the profile of the mesh, not a painted line.
      const face=canvas(isNell?512:256,isNell?512:256,(c,w,h)=>{
        c.scale(w/256,h/256);c.translate(128,116);
        const fill=(color,path)=>{c.fillStyle=color;c.fill(new Path2D(path));};
        const oval=(color,x,y,rx,ry)=>{
          c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fill();
        };
        function wash(color,x,y,rx,ry){
          c.save();c.translate(x,y);c.scale(rx,ry);
          const g=c.createRadialGradient(0,0,0,0,0,1);
          g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
          c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
        }
        c.fillStyle='#'+skin.toString(16);c.fillRect(-128,-128,256,256);
        wash('#fff0cf87',-8,2,116,157);wash('#af3a35bf',0,62,23,16);
        wash('#ffedd2ae',-4,45,11,29);wash('#a641547a',0,94,37,15);
        for(const s of sides){
          c.save();c.scale(s,1);
          wash('#c0474e93',53,49,55,35);
          wash('#942f39ab',48,18,42,22);wash('#6434479d',48,10,38,11);
          wash('#ffefd383',43,39,27,7);
          if(isNell)for(let j=0;j<8;j++)oval('#9b483272',24+((j*17)%46),43+8*sin(13*j+s)+.04*j,1.35,.96);
          // Brows lift towards the bridge. Both irises look down and just
          // across the stall, with a dark limbus and two reflected lights.
          c.translate(0,(s===1?1:-1)+(grocer?-4:0));
          fill(grocer?'#291719':'#653024',grocer?'M15 -3 Q45 -21 84 3 L56 -1 L31 6Z':
            isNell?'M17 -6 Q20 -12 31 -9 C48 -7 61 -10 78 4 Q61 -3 46 -2 Q20 -1 17 -6':'M17 1 Q43 -19 79 0 Q52 -7 38 1 T17 1');
          fill('#ac5c4f','M18 20 Q43 -6 72 15 Q47 0 18 20');
          const aperture=new Path2D('M20 28 Q41 3 72 21 C61 34 42 42 20 28');
          c.save();c.clip(aperture);
          c.fillStyle='#fff2db';c.fillRect(8,-2,74,49);
          const x=45+s*(isNell?-5:florist?1:grocer?5:-2);
          oval('#231624',x,24,14,15);oval(isNell?'#376669':'#835034',x,25,11,13);
          oval(isNell?'#87ae94':'#d99654',x,30,9,6);oval('#191425',x,23,7.6,10);
          fill('#29182844','M11 30 Q45 13 81 24 L75 2 H16Z');
          oval('#ffffee',x-s*5,20,3.8,3.8);oval('#ffdd99',x+s*4,29,1.7,2.1);c.restore();
          fill('#361c24','M18 30 Q38 4 67 17 Q73 20 78 16 Q72 24 64 25 C61 17 37 13 18 30');
          fill('#712c2c','M31 34 Q51 40 70 23 Q53 42 31 34');
          if(!grocer)fill('#452022','M60 18 Q69 19 73 13 L70 21Z');
          fill('#924438','M6 66 Q12 61 16 65 Q12 65 6 66');
          c.restore();
        }
        oval('#fff0c2ba',-3,56,5,2.4);
        fill('#b84942','M-24 88 Q-9 80 -3 83 Q2 80 8 83 L23 87 Q0 105 -24 88');
        fill('#e07963','M-18 89 Q0 91 18 88 Q0 104 -18 89');
        fill('#602935',isNell?'M-24 88 Q-9 85 24 87 Q10 91 -4 89 Q-15 87 -24 88':'M-26 85 Q1 91 25 83 Q3 97 -26 85');
        oval('#ffbea4',-3,93,7,1.25);
      });
      const cheeks=[[-3,2,2,73],[2,26,30,67],[12,48,59,46],[27,69,86,28],[41,82,97,21],
        [54,93,104,16],[62,98,107,14],[69,101,109,12.5],[74,103,110,11.8],[83,106,112,10],
        [96,108,114,8],[107,109,115,7],[117,109,115,6],[130,109,118,5],[152,107,117,3],
        [179,99,107,1],[205,79,91],[222,49,55],[230,0,0]];
      const bump=t=>Math.exp(-t*t);
      surface(cheeks.length,isNell?48:22,(i,a,u)=>{
        const [y,w,d,z=0]=cheeks[i],angle=PI*(.49*(2*u-1)+.51*(2*u-1)**3);
        const x=w*sin(angle)*(grocer?1.045:florist?.95:1),side=Math.abs(x),f=cos(angle);
        const bridge=(grocer?23:13)*bump(x/19)*bump((y-72)/13)+11*bump(x/15)*bump((y-89)/29);
        const socket=bump((side-45)/27)*(2.5*bump((y-83)/23)-2*bump((y-112)/16));
        const depth=z+d*f+Math.max(0,f)*(bridge+socket+4*bump(x/29)*bump((y-41)/10));
        vertex(x,y,depth,0xffffff,.86+.14*f-.13*bump((y-146)/18),.5+x/256,(y+12)/256);
      },true);
      // A little reflected warmth keeps the shadow under the nose legible
      // in the blue light of the ruined square without lifting the pupils.
      finish(head,new T.MeshLambertMaterial({map:face,vertexColors:true,emissiveMap:face,emissive:0x753d27}));
      for(const s of sides){
        bead(skin,106*s,85,-4,19,14,29);bead(0xc96752,112*s,86,8,9,6,17);
        if(!grocer){
          bead(gilt,112*s,63,9,7);stroke(ivory,6,[[s*112,32,8,0],[s*112,46,9,8],[s*112,60,9,1]]);
        }
      }
      // The crown falls to the nape but leaves an asymmetric hairline. Locks
      // are swept across the forehead from one high part, not stacked spheres.
      const umber=dye(hair,.51),copper=isNell?0xab4928:0x80402a;
      cut(umber,[[6,32,22,-52],[42,90,85,-45],[93,121,108,-34],[149,129,120,-11],
        [192,120,122,-3],[231,88,98,-10],[249,40,55,-11],[253,0,0,-12]],24,
        (a,y,w,d,z,x,t)=>vertex(w*sin(a),y,z+d*cos(a),t,.99+.23*cos(19*a+y*.019)));
      function lock(t,path){
        if(!fine)return stroke(t,0,path,isNell?7:6,isNell?.25:.71);
        // Ease the long sweeps of hair; keep short plait segments angular.
        if(path.length<5)return stroke(t,0,path,8,.23);
        const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>V(x,y,z)));
        stroke(t,0,curve.getPoints(2*(path.length-1)).map((p,i)=>
          [...p.toArray(),(path[i>>1][3]+path[(i+1)>>1][3])*.5]),9,.25);
      }
      for(const s of sides){
        for(let i=0;i<5;i++){
          const a=1.1+i*.41;
          lock(i%2?umber:hair,[[s*26,231,4,15],[s*79*sin(a),210,90*cos(a),33],
            [s*105*sin(a),150,117*cos(a)-5,32],[s*101*sin(a),85,113*cos(a)-21,24],
            [s*82*sin(a),47,90*cos(a)-42,20],[s*60*sin(a),22,78*cos(a)-42,2]]);
        }
        lock(hair,[[s*44,209,71,9],[s*92,173,87,33],[s*106,131,58,24],
          [s*96,94,66,12],[s*100,70,60,6],[s*105,57,48,0]]);
      }
      for(let j=0;j<4;j++){
        const y=j*16,z=j*j*5;
        lock(j===1?copper:hair,[[35,188+y,94-z,5],[18,184+y,114-z,19],[-25,169+y,127-z,19],
          [-68,160+y,104-z,23],[-98,160+y*.6,80-z,20],[-108,123+y*.46,40-z,0]]);
        lock(hair,[[26,188+y,93-z,4],[61,170+y,103-z,24],[87,143+y*.95,89-z,19],
          [108,129+y*.93,51-z,14],[112,117+y*.7,25-z,0]]);
      }
      if(isNell){
        lock(hair,[[54,207,87,0],[22,222,106,19],[-29,220,108,27],[-92,197,85,21],[-109,140,79,6],[-102,113,80,0]]);
        for(const s of sides){
          lock(copper,[[s*88,158,69,2],[s*112,122,59,9],[s*108,86,58,7],[s*97,73,59,4],[s*96,59,58,1]]);
        }
        stroke(0xc35c31,1.6,[[19,200,128,0],[2,191,136],[-17,182,144],[-34,177,143],
          [-60,173,132],[-75,174,120],[-96,166,101,0]]);
        // Enamel spray, three ivory petals and a missing fourth.
        for(let j=0;j<3;j++){
          const a=j*1.59+.09;
          stroke(ivory,10,[[95,163,119,4],[95+16*cos(a),163+17*sin(a),122,11],
            [95+36*cos(a),163+36*sin(a),116,0]],7);
        }
        bead(gilt,95,163,128,12);bead(0x127981,95,163,137,7);
        // Carry the plait forward over the right shoulder. Crossing two
        // tapered sections per link leaves a real notch on either silhouette.
        lock(hair,[[50,83,-91,32],[94,55,-78,45],[126,24,-37,43],[143,13,2,40],[151,0,41,38]]);
        lock(umber,[[151,14,34,35],[156,-54,67,34],[149,-124,95,29],[136,-213,135,16]]);
        for(let j=0;j<7;j++){
          const x=147+12*sin(j*.71),y=24-36*j,z=36+15*j,r=34-j*2;
          for(const s of sides)lock(s>0?hair:umber,[[x-12*s,y+15,z-12,r*.5],[x+20*s,y-10,z,r*.78],
            [x+14*s,y-26,z+13*s,r*.82],[x-19*s,y-43,z+15,r*.42]]);
          if(j%2===0)stroke(0xc45d35,3,[[x+18,y-15,z+r,0],[x+8,y-28,z+r+5],[x-12,y-38,z+r-2,0]]);
        }
        lock(copper,[[138,-213,133,16],[139,-232,141,26],[150,-259,153,21],[173,-275,151,0]]);
        for(const s of sides)stroke(red,18,[[136,-214,144,9],[136+32*s,-205,153,19],[136+40*s,-220,150,16],[136,-216,144,4]]);
        bead(gilt,136,-214,162,11);
      }else if(grocer){
        // A dignified silhouette behind the counter: greying whiskers and a
        // silk stovepipe, rather than a larger copy of the girl's bonnet.
        cut(ink,[[181,36,31],[180,185,174],[194,184,174,0,0,brass],[199,133,136],
          [211,128,132,0,0,shawl],[247,133,135,0,0,shawl],[254,134,136],[355,147,145],[365,142,141],[365,0,0]],20);
        for(const s of sides){
          lock(umber,[[102*s,85,41,12],[85*s,38,70,23],[47*s,7,97,31],[0,-21,94,30],[4,-51,85,0]]);
          const specs=[];
          for(let j=0;j<=16;j++){
            const a=tau*j/16;
            specs.push([s*(48+32*cos(a)),107+30*sin(a),136-16*cos(a)]);
          }
          stroke(gilt,3,specs);
          stroke(brass,3,[[0,115,152],[s*16,111,151]]);
          stroke(brass,3,[[80*s,114,119],[98*s,110,86],[111*s,105,4]]);
          lock(0x9d765c,[[2*s,54,141,5],[21*s,48,139,13],[45*s,38,126,13],[67*s,43,110,7],[76*s,55,102,0]]);
        }
      }else{
        const brim=florist?233:155;
        cut(shawl,[[163,72,73],[169,brim,brim,0,0,brass],[177,brim,brim],[184,137,135],
          [202,136,137,0,0,lining],[212,134,134,0,0,gilt],[220,136,136],
          [251,florist?124:164,136,0,23],[282,97,101,0,35],[298,0,0,0,22]],20,
          (a,y,w,d,z,x,t)=>vertex(x+w*sin(a),y+.13*w*sin(a),z+d*cos(a),t,1+.15*sin(a*9)));
        for(let i=0;i<3;i++)stroke(i===0?gilt:ivory,13,[[82,213,113,3],[101+i*16,251-i*11,117,13],[112+32*i,319-i*22,87,0]]);
        if(!florist){
          bead(hair,0,69,-129,82,67,74);
          stroke(shawl,14,[[-74,145,-84],[-56,126,-151],[0,116,-176],[56,126,-151],[74,145,-84]],7);
        }
      }
      finish(head);
      head.position.set(0,.945,.023);head.scale.setScalar(isNell?1.04:grocer?.91:.93);

      // Open, cupped palms under the sloping row of coppers.
      for(const s of sides){
        const y=isNell?701+s*12:666;
        stroke(cloth,45,[[177*s,589,25,0],[178*s,594,54,47],[176*s,604,77,53],[165*s,y-60,118,51],[138*s,y-24,176,43]],12,.36);
        stroke(gilt,46,[[155*s,y-47,140,41],[150*s,y-40,151,48],[140*s,y-25,175,50]],12);
        stroke(ivory,46,[[146*s,y-33,162,48],[136*s,y-22,181,52],[128*s,y-15,199,49],[120*s,y-11,213,52],[120*s,y-12,214,31]],12,.29);
        stroke(skin,34,[[135*s,y-20,181],[113*s,y-8,223],[83*s,y-2,255,35],[60*s,y,266,29],[41*s,y,269,19],[35*s,y,269,0]],10);
        for(let j=0;j<4;j++){
          const z=243+j*15,x=47+(j-2)**2*4;
          stroke(skin,10,[[93*s,y-5,z-6,14],[x*s,y-11,z+5,12],[s*(x-23),y,z+9,11],
            [s*(x-33),y+12,z+9,9],[s*(x-37),y+18,z+5,4],[s*(x-38),y+18,z+5,0]],6);
        }
        stroke(skin,14,[[111*s,y-5,239,21],[115*s,y+11,263,17],[104*s,y+25,283,14],[94*s,y+31,291,11],[87*s,y+34,293,0]],8);
      }
      if(!isNell){
        cut(0xc27835,[[659,0,0,254],[660,102,84,254],[689,139,103,254],[748,174,132,254],
          [778,175,135,254,0,leather],[790,175,135,254,0,gilt],[790,0,0,254,0,leather]],24,
          (a,y,w,d,z,x,t)=>vertex(x+w*sin(a),y,z+d*cos(a),t,1+.32*cos(12*a+y*.087)));
        for(let j=0;j<8;j++){
          const a=j*2.4,x=112*sin(a),z=254+76*cos(a),y=793+(j%3)*19;
          if(florist){
            const petal=[ivory,0xe7416c,0xff9366][j%3];
            for(let k=0;k<5;k++){
              const b=tau*k/5+j;
              stroke(petal,19,[[x,y,z,4],[x+31*cos(b),y+28*sin(b),z+12,20],
                [x+52*cos(b),y+45*sin(b),z+23,0]]);
            }
            bead(gilt,x,y,z+16,16);
          }else bead(grocer?0xc75223:j%2?0xe59c26:0xed6b26,x,y,z,47,44,45);
          stroke(0x497055,12,[[x,y+30,z,0],[x+17,y+50,z,17],[x+48,y+67,z-21,0]]);
        }
      }
      const palms=finish(arm);
      // For Moss, drop the wrists and reach under the seat. His feet point
      // out over her fingers and his elbows fit between her two thumbs.
      if(isNell)for(const s of sides){
        stroke(cloth,48,[[176*s,587,28,0],[181*s,596,54,47],[170*s,590,109,56],
          [162*s,569,148,52],[141*s,554,199,40]],12,.36);
        stroke(gilt,47,[[157*s,571,159],[144*s,555,193]],12);
        stroke(ivory,48,[[150*s,561,176],[142*s,554,204,54],[126*s,548,231,47],[120*s,547,247,51],[118*s,547,248,30]],12,.24);
        stroke(skin,33,[[132*s,550,218],[112*s,540,266],[86*s,531,300,37],[61*s,524,315,28],[42*s,527,321,0]],10);
        stroke(skin,14,[[114*s,551,266,22],[126*s,572,289,17],[135*s,592,310,12],[138*s,603,320,0]],8);
        for(let j=0;j<4;j++){
          const z=292+j*17;
          stroke(skin,10,[[92*s,526,z-12,13],[62*s,513,z,12],[32*s,515,z+9],[13*s,524,z+8,8],[7*s,531,z+8,0]],6);
        }
      }
      const cradle=isNell?finish(arm):null;
      const contact=canvas(128,128,c=>{
        for(const [x,y,w,d,alpha] of [[64,64,64,61,.67],[54,72,13,29,.96],[74,56,13,30,.96]]){
          c.save();c.translate(x,y);c.scale(w,d);
          const g=c.createRadialGradient(0,0,.17,0,0,1);
          g.addColorStop(0,`rgba(19,13,24,${alpha})`);g.addColorStop(1,'rgba(19,13,24,0)');
          c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
        }
      });
      const shade=new T.Mesh(new T.PlaneGeometry(.96,.67),new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false}));
      shade.position.set(0,.004,.03);shade.rotation.x=-PI/2;body.add(shade);
      routines.push(t=>{
        // Both props exist by the first pose. Attach once in place, so a
        // purchase or a split changes hands on the same draw as the object.
        if(cradle&&cradle.parent===arm){
          coins.attach(palms);nell.carried.attach(cradle);
        }
        const beat=t*.84+(isNell?0:body.position.x),weigh=.5-.5*cos(beat);
        const glance=isNell?-.12:florist?-.27:grocer?.32:-.33;
        head.rotation.set(isNell?.05+.28*weigh:grocer?.22+.06*weigh:.12*sin(beat),glance+.17*sin(beat*.64),-.04+.054*sin(beat));
        // Rotate the forearms about the elbows rather than the sole pivot.
        const tilt=-.04-.103*weigh;
        arm.rotation.x=tilt;
        arm.position.set(0,.599*(1-cos(tilt))+.059*sin(tilt),.059*(1-cos(tilt))-.599*sin(tilt));
      });
      return {body,arm};
    }
    let nell,coins,signal,flame,letter,blue,signalLight,roadGlow,postLight;
    if(storyVisit){
      nell=resident(0x146670,0xba2c31,0xffb473,0x7b3526,true);
      nell.body.rotation.y=.035;
      const blank=new T.CylinderGeometry(1,1,1,24),face=new T.CircleGeometry(1,24);
      coins=prop(nell.arm,()=>{
        for(let n=-1;n<=1;n++){
          const x=n*.073,y=.745+.014*n,z=n?.258:.275,angle=.14*n,tilt=.56;
          put(blank,x,y,z,.046,.015,.046,0x8b3d28,PI/2-tilt,angle,0,soft);
          put(face,x+.008*sin(angle)*cos(tilt),y+.008*sin(tilt),z+.008*cos(angle)*cos(tilt),
            .046,.046,1,0xffffff,-tilt,angle,-.26*n,stamp);
        }
      });
      if(!ruined){
        for(const [x,z,a,k,robe,cap] of [[-1.94,-1.74,1.5,1.29,0x2e586e,0xd2863a],[1.63,-3.68,-.62,1.17,0x8b284b,0x348586],[4.31,.02,-1,1.55,0x543647,0xb53b23]]){
          const {body}=resident(robe,cap,0xe79b62,0x5c3023,false);
          body.position.set(x,0,z);body.rotation.y=a;body.scale.setScalar(k);
          if(robe===0x543647)body.rotateX(.065);
        }
      }
      bounce(-1.7,1.51,3.2,0xffc489,1.84,2.24);
      bounce(1.35,1.26,3.21,0xffcb84,2.65,2.81);
      // The signal fire has its own iron bracket, not a second icon
      // beside one of the ordinary market lights.
      group(1.96,1.91,-1.32,0,0,()=>{
        put(pole,.47,-.66,0,.042,2.5,.042,iron);
        put(skirt,.47,-1.7,0,.13,.42,.13,iron);
        curl(.01,[.47,-.588,.47,.33,.156,.305,.011,.503],.049,iron,.017);
        curl(.036,[.47,-.346,.392,.173,.148,.361,.295,.39],.017,ormolu);
        curl(.008,[.47,.247,.31,.81,.073,.43,-.218,.607],.031,ormolu);
        for(const h of [.553,.246,-.362,-1.54])put(pole,.47,h,0,.069,.041,.069,ormolu,0,0,0,bronze);
        put(leaf,.47,.687,0,.049,.186,.046,ormolu,0,0,0,bronze);
        put(box,.22,.49,0,.69,.044,.046,iron);
        put(ring,0,.394,0,.068,.091,.15,gold,0,0,0,bronze);
        put(cone,0,.262,0,.31,.183,.31,0xd28743,0,0,0,bronze);
        put(cone,0,-.253,0,.248,.154,.248,iron,PI);
        put(leaf,0,-.342,0,.039,.077,.039,gold,0,0,0,bronze);
        for(const s of [-1,1]){
          put(pole,0,s*.188,0,.224,.057,.224,iron);
          put(pole,0,s*.172,0,.23,.023,.23,gold,0,0,0,bronze);
          for(const t of [-1,1])put(pole,s*.143,0,t*.143,.024,.34,.024,iron);
        }
      });
      signal=place(pole,new T.MeshBasicMaterial(),1.96,1.91,-1.32);
      signal.scale.set(.195,.345,.195);
      flame=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
      flame.scale.set(2.15,2.15,1);flame.position.set(1.96,1.9,-1.05);scene.add(flame);
      signalLight=new T.PointLight(0xffb060,0,4.1,2);
      signalLight.position.set(1.96,1.8,-1.04);scene.add(signalLight);
      // Ground the signal on the paving, not on the screen. Reuse the glass
      // colour for a crescent on the wrought-iron standard after lighting.
      const spill=canvas(128,128,c=>{
        const g=c.createRadialGradient(64,64,0,64,64,64);
        for(const [t,a] of [[0,.84],[.32,.59],[.61,.23],[.86,.06],[1,0]])g.addColorStop(t,`rgba(255,255,255,${a})`);
        c.fillStyle=g;c.fillRect(0,0,128,128);
      });
      roadGlow=place(new T.PlaneGeometry(2.08,2.97),new T.MeshBasicMaterial({map:spill,
        transparent:true,opacity:.62,blending:T.AdditiveBlending,depthWrite:false}),2.19,.005,-1.13);
      roadGlow.rotation.set(-PI/2,0,.22);
      postLight=place(new T.CylinderGeometry(.045,.045,.68,8,1,true,-1.68,1.18),
        new T.MeshBasicMaterial(),2.43,1.94,-1.32);
      routines.push(t=>{flame.material.opacity=.8+.07*sin(t*4.1);});
      blue=place(sphere,new T.MeshLambertMaterial({color:0x18658a,emissive:ruined?0x0d293d:0x075783}),.44,.971,1.56);
      blue.scale.set(.058,.023,.056);
      // Folded parchment held against the front of the coping by the
      // double seal. A ribbon stays behind when the letter goes away.
      group(-.18,.56,1.89,-.08,.083,()=>{
        put(box,0,-.03,-.048,.139,.194,.093,iron);
        put(box,0,-.048,0,.111,.277,.027,0xac1731,0,0,0,silk);
        put(box,0,.082,-.139,.105,.024,.28,0xac1731,0,0,0,silk);
        put(pole,0,.099,-.256,.032,.017,.032,ormolu,0,0,0,bronze);
        put(box,.024,-.014,.028,.141,.068,.066,0x89352d,0,0,-.5);
        put(pole,.076,-.051,.063,.034,.056,.034,0x073937,PI/2);
        put(pole,0,0,.057,.061,.027,.061,0xd11e1b,PI/2,0,0,glaze);
        put(ring,0,0,.074,.049,.048,.07,0xffd376,0,0,0,bronze);
        put(box,0,0,.076,.027,.027,.006,0xffec9c,0,0,.785,lit);
      });
      letter=prop(scene,()=>{
        put(box,0,0,0,.468,.293,.036,0xffe0a1,0,0,0,soft);
        for(const sign of [-1,1]){
          beam([.228*sign,.14,.021],[0,-.025,.021],.011,0x873725);
          beam([.228*sign,-.14,.021],[.041*sign,.002,.021],.009,0xc49157);
          put(box,0,sign*.131,.019,.448,.007,.006,0xcb9852);
        }
      });
      letter.position.set(-.18,.56,1.923);letter.rotation.set(-.12,-.08,.083);
      light(-.18,.75,1.99,1.2,0xffb752,.31);
      if(!ruined){
        // Backlit leaf tips in loose clusters instead of solid canopies.
        const foliage=new T.MeshLambertMaterial({map:sprayMap,alphaTest:.62,side:T.DoubleSide,emissive:0x592114});
        for(const side of [-1,1]){
          const x=side*3.12,z=-6.71;
          beam([x,0,z],[x,1.13,z],.114,oak,.097,twig,timber);
          for(let i=0;i<6;i++){
            const tip=[x+cos(i*3.31)*.97,2.46+.41*sin(i*2.4),z+sin(i*3.31)*.51];
            beam([x,1.04,z],tip,.051,oak,.041,twig,timber);
            for(let j=0;j<11;j++){
              const a=i*3.7+j*2.41,k=.48+.28*cos(j*.8),dy=.52*cos(a*1.29);
              const px=tip[0]+.61*sin(a),py=tip[1]+dy,pz=tip[2]+.49*sin(j*1.33);
              if(j%3===0)beam(tip,[px,py,pz],.023,oak,.013,twig,timber);
              put(pine,px,py,pz,k,k*.78,1,dy>.15?0xffd55d:j%3?0xfa8934:0xda3122,.2,j,a,foliage);
              put(bladeLeaf,px,py+.12,pz+.09,.09,.17,.17,0xffac40,a,j,0,greens);
            }
          }
          light(x,3.08,z+.84,5.73,0xff993c,.42);
        }
        const birds=new T.InstancedMesh(leaf,far,14);
        birds.material=far.clone();birds.material.color.set(0x482b46);
        birds.frustumCulled=false;scene.add(birds);
        routines.push(t=>{
          for(let i=0;i<7;i++)for(const sign of [-1,1]){
            pen.position.set(-3.22+i*.58+sign*.126+((t+8)%24-8)*1.47,8.76+.54*sin(i*.72)+.11*sin(t*2+i),-20+i*.36);
            pen.scale.set(.18,.027,.065);pen.rotation.set(0,.52,sign*(.38+.45*sin(t*5+i*2))-.26);
            pen.updateMatrix();birds.setMatrixAt(2*i+(sign>0?1:0),pen.matrix);
          }
          birds.instanceMatrix.needsUpdate=true;
        });
      }
    }
    const villagers=[],originalProps=[];
    if(storyVisit){
      // One draw of windblown leaf-gold in the backlight. The captured
      // instant, including every fold and tilt, follows the existing clock.
      const foil=new T.InstancedMesh(petal,new T.MeshBasicMaterial({side:T.DoubleSide}),ruined?37:52);
      foil.frustumCulled=false;
      for(let i=0;i<foil.count;i++)foil.setColorAt(i,color.set(ruined?
        [0x607986,0xc3b39c,0x594e48,0x243d46][i%4]:[0xffd77d,0xfdedb9,0xdd863e,0xae5d36][i%4]));
      scene.add(foil);
      routines.push(t=>{
        for(let i=0;i<foil.count;i++){
          const u=(.618034*i+t*(.032+.004*(i%5)))%1,phase=i*23.71+t*.71;
          const x=sin(i*37.1)*3.85+(u-.5)*3.5+.44*sin(phase);
          const y=5.39*(1-u)+.18*sin(phase*1.64);
          const z=-5.49+6.61*(.5+.5*cos(i*19))+.19*sin(phase*.56);
          const r=(.041+.012*(i%4))*Math.min(1,8*u,9*(1-u));
          pen.position.set(x,y,z);pen.rotation.set(phase*.88,.56*sin(phase*1.92),i+phase*1.42);
          pen.scale.set(.54*r,r,.71*r);pen.updateMatrix();foil.setMatrixAt(i,pen.matrix);
        }
        foil.instanceMatrix.needsUpdate=true;
      });
    }
    if(chase.length){
      const relief=new T.BufferGeometry();
      relief.setAttribute('position',new T.Float32BufferAttribute(chase,3));
      relief.setAttribute('color',new T.Float32BufferAttribute(hues,3));
      relief.setIndex(indices);relief.computeVertexNormals();
      const metal=place(relief,new T.MeshPhongMaterial({vertexColors:true,specular:storyVisit?0x533622:0x9a754f,shininess:18}),0,0,0);
      metal.castShadow=metal.receiveShadow=true;
    }
    let stillFlock;
    for (const [material,geos] of batches)for(const [geometry,list] of geos) {
      const mesh=new T.InstancedMesh(geometry,material,list.length);
      if(material===far && geometry===leaf)stillFlock=mesh;
      list.forEach(([matrix,color,extra,legacy],i)=>{
        mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);
        if(extra)villagers.push({mesh,i,matrix});
        if(legacy && window.NightStudio)originalProps.push({mesh,i,matrix});
      });
      mesh.castShadow=mesh.receiveShadow=!material.isMeshBasicMaterial&&!material.transparent;
      if(material.isShaderMaterial)mesh.frustumCulled=false;
      scene.add(mesh);
    }
    const points=new T.BufferGeometry();
    const dots=new T.BufferAttribute(new Float32Array((drift.length*9+142)*3),3);
    points.setAttribute('position',dots);
    const spray=new T.Points(points,new T.PointsMaterial({map:halo,size:ruined?.046:.119,color:ruined?0xf1dec5:0xfff1cd,blending:T.AdditiveBlending,transparent:true,opacity:ruined?.56:.9,depthWrite:false}));
    spray.frustumCulled=false;scene.add(spray);
    const animate=t=>{
      clock.value=t;moss.animate(t);
      for(const routine of routines)routine(t);
      let n=0;
      for(const {a,r,end,y,height} of drift) for(let i=0;i<9;i++) {
        const u=(i/9+t*1.42+.6*a)%1,rad=r+u*(end-r);
        dots.setXYZ(n++,rad*cos(a),y-height*u*u,rad*sin(a));
      }
      for(let j=0;j<142;j++){
        const u=(j*.0451+t*(ruined?.063:.07))%1;
        if(ruined)dots.setXYZ(n++,sin(j*43.36)*5+u*2.5-1,u*5+.14*sin(j+t),cos(j*19.4)*7+2);
        else dots.setXYZ(n++,sin(j*43.36)*5+sin(j+t*.7)*.23,u*5,cos(j*19.4)*6+4);
      }
      dots.needsUpdate=true;
      lamps.forEach(({lamp,opacity},i)=>{lamp.material.opacity=opacity*(.934+.09*sin(i*8+t*4.3));});
    };
    function dress(sheet) {
      for(const part of toyParts)part.visible=part!==moss.wake&&!sheet.carried;
      coins.visible=!sheet.bought;
      nell.carried.visible=sheet.bought;
      nell.rescued.visible=!!sheet.rescue;
      if(sheet.rescue)nell.rescued.position.set(-.82,ruined?.81:.9,ruined?.84:1.4);
      blue.visible=sheet.jug!=='take';
      // Only a corner of the parchment shows in the gap below the rim.
      // On delivery the double seal remains on its own, on the ribbon.
      letter.visible=sheet.letter!=='send';
      const hidden=sheet.letter==='hide';
      letter.position.set(hidden?-.085:-.18,hidden?.463:.56,1.923);
      letter.scale.set(hidden?.6:1,hidden?.19:1,1);
      letter.rotation.z=hidden?-.07:.083;
      const ferry=sheet.relief||sheet.lamp==='ferry';
      signal.material.color.set(ferry?0x73faff:sheet.lamp==='dark'?0x342443:sheet.lamp?0xfffee0:0xffb646);
      flame.visible=!!ferry||sheet.lamp==='road';
      flame.material.color.set(ferry?0x37d9ff:0xff9125);
      signalLight.intensity=flame.visible?3.4:0;
      signalLight.color.set(ferry?0x4cdfff:0xffa249);
      roadGlow.visible=postLight.visible=flame.visible;
      roadGlow.material.color.copy(signalLight.color);postLight.material.color.set(ferry?0xa9fff5:0xffd17a);
      if(ruined)return;
      sun.intensity=sheet.sunlight;
      heraldry.color.setHex(sheet.flag);
      rim.color.setHex(sheet.beacon);
    }
    return {scene,sun,animate,moss,dress,nell,bearModel:toyParts[0],smokeDensity,stillFlock,heraldry,banner,bronze,villagers,originalProps,vault,peaks};
  }
  const market=history(false),ruin=history(true);
  if(storyVisit)for(const {nell,scene} of [market,ruin]){
    // Reuse Moss's actual stitches and scarf, including after a revision.
    nell.carried=market.bearModel.clone();nell.carried.scale.setScalar(.58);
    nell.carried.position.set(0,.694,.321);nell.arm.add(nell.carried);
    // The rescue dries Moss but does not mend his ear. Only the rebuilt
    // square has the newly stitched toy. Leave the pool's original alone.
    const torn=scene===ruin.scene;
    nell.rescued=(torn?ruin:market).bearModel.clone();nell.rescued.scale.setScalar(.82);
    if(torn){
      nell.rescued.rotation.set(0,.15,0);
      const linen=new T.MeshLambertMaterial({color:0xffe1a4,map:weave});
      for(const side of [-1,1]){
        const fold=new T.Mesh(sphere,linen);
        fold.scale.set(.247,.117,.175);fold.rotation.z=side*.44;
        fold.position.set(side*.044,-.158,side*.028+.05);nell.rescued.add(fold);
      }
      // Lay a running stitch on the curved outside of the nearer fold.
      const thread=new T.MeshBasicMaterial({color:0xdf3829});
      const seam=new T.InstancedMesh(sphere,thread,7),stitch=new T.Object3D();
      for(let i=0;i<7;i++){
        const a=(i-3)*.209;
        stitch.position.set(.226*sin(a),.045,.16*cos(a));
        stitch.rotation.y=a;stitch.scale.set(.017,.008,.01);stitch.updateMatrix();
        seam.setMatrixAt(i,stitch.matrix);
      }
      seam.position.set(.044,-.158,.078);seam.rotation.z=.44;nell.rescued.add(seam);
    }
    nell.rescued.position.set(-.84,.893,1.4);scene.add(nell.rescued);
  }
  const keepsake=storyVisit && window.NVPerch?.model?.(T,'betwixt');
  const keepsakes=keepsake ? [keepsake,keepsake.clone()] : null;
  if(keepsakes){
    market.scene.add(keepsakes[0]);ruin.scene.add(keepsakes[1]);
  }
  const mirror=new T.WebGLRenderTarget(432,288,{depthBuffer:true});
  const reflect=NightQuality.reflection(T,mirror);
  const mirrorEye=new T.PerspectiveCamera(),frustum=new T.Frustum(),lens=new T.Matrix4();
  const waterBounds=new T.Sphere(trough,radius);
  let primed=false;
  const uniforms={clock:{value:0},reflection:{value:mirror.texture},size:{value:new T.Vector2()}};
  const water=new T.Mesh(new T.CircleGeometry(radius,48),new T.ShaderMaterial({uniforms,
    vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D reflection;uniform vec2 size;uniform float clock;varying vec3 p;
      void main(){
        float d=length(p.xy);
        float wave=sin(27.*d-2.4*clock+.4*sin(p.x*9.))+.29*sin(p.y*31.+5.*p.x+clock);
        float shimmer=sin(p.y*63.+2.*wave+clock)+.42*sin(24.*p.x+wave);
        vec2 uv=gl_FragCoord.xy/size;
        vec3 image=texture2D(reflection,vec2(uv.x+.002*shimmer,1.-uv.y+.012*wave)).rgb;
        vec3 c=mix(vec3(.013,.125,.153),image*vec3(.56,.81,.86),.53);
        c+=vec3(.19,.33,.41)*smoothstep(1.05,1.47,shimmer)*smoothstep(.24,.45,d);
        c*=.38+.62*smoothstep(.23,.62,d);
        c*=1.-.68*smoothstep(.75,.95,d);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`}));
  water.rotation.x=-PI/2;water.position.copy(trough);
  if(!storyVisit)ruin.scene.add(water);
  const dolly=new T.PerspectiveCamera(52,1,.035,180);
  const press=window.NightStudio?.wellspring?.(T,renderer,market,ruin,water,bake);
  const pin=V(0,0,0),look=V(0,0,0);
  function route(aspect) {
    const narrow=aspect<.86;
    if(storyVisit)for(const square of [market,ruin])square.nell.body.position.set(narrow?-1.32:-2.05,0,2.42);
    if(keepsakes)for(const model of keepsakes){
      model.position.set(narrow?.93:1.53,.008,narrow?2.59:2.34);
      model.scale.setScalar(narrow?.553:.47);
      model.rotation.y=-.09;
    }
    dolly.aspect=aspect;dolly.updateProjectionMatrix();
    return {limits:[54,22],stops:[
      {name:'The square',eye:[0,2.28,narrow?8.27:7.28],aim:[0,1.88,0],fov:narrow?66:51},
      // Frame both halves of the decision: the bear on the stall and the
      // child weighing her coins. The classic route only examines the bear.
      storyVisit ? {name:'The toymaker',eye:narrow?[.15,1.59,4.9]:[-2.49,1.43,4.61],
        aim:narrow?[-2.67,.94,1.51]:[-2.93,.82,1.61],fov:narrow?64:51} :
        {name:'The toymaker',eye:[-1.97,2.04,3.81],aim:[-3.42,narrow?1.02:1.05,1.08],fov:narrow?67:54},
      {name:'Fountain steps',get eye(){
        // Step back on phones so the bear clears the divider's left handle.
        if(storyVisit)return narrow?[0,3.29,4.92]:[0,2.68,3.85];
        return press && !NightStudio.original ? (narrow?[0,3.4,4.1]:[0,2.56,3.18]) : [.45,1.49,3.64];
      },get aim(){
        if(storyVisit)return [-.05,.81,.95];
        return press && !NightStudio.original ? (narrow?[-.10,.58,.88]:[0,.87,.88]) : [.68,1.08,1.18];
      },fov:narrow?69:54},
      {name:'The east lane',eye:[1.72,1.99,3.48],aim:[narrow?3.8:2.98,1.22,.52],fov:narrow?71:56},
    ]};
  }
  function render(t,split,sheets) {
    const cam=dolly;
    renderer.getDrawingBufferSize(uniforms.size.value);
    const {x:w,y:h}=uniforms.size.value;
    const edge=sheets ? (sheets.some(s=>s.ruined)?0:w) : Math.round(w*split);
    if(sheets && edge<w)ruin.dress(sheets.find(s=>s.ruined));
    const print=press?.begin(cam,t,w,h,edge);
    if(edge<w) {ruin.animate(t);uniforms.clock.value=t;}
    // Only the original print has a reflecting pool.
    if(!storyVisit && !print && edge<w)frustum.setFromProjectionMatrix(lens.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    if(!storyVisit && !print && edge<w && (!primed||frustum.intersectsSphere(waterBounds)) && reflect(cam,t,print)) {
      primed=true;
      mirrorEye.copy(cam);mirrorEye.position.y=2*trough.y-cam.position.y;
      const dir=cam.getWorldDirection(look);dir.y*=-1;mirrorEye.lookAt(look.add(mirrorEye.position));
      water.visible=false;renderer.setRenderTarget(mirror);
      renderer.render(ruin.scene,mirrorEye);
      renderer.setRenderTarget(null);water.visible=true;
    }
    if(edge>0 || sheets?.some(s=>!s.ruined)) market.animate(t);
    if(print) return press.draw();
    renderer.setScissorTest(true);
    if(sheets) {
      for(const sheet of sheets) {
        const square=sheet.ruined?ruin:market;
        const start=Math.round(w*sheet.left),end=Math.round(w*sheet.right);
        if(end<=start)continue;
        square.dress(sheet);
        renderer.setScissor(start,0,end-start,h);renderer.render(square.scene,cam);
      }
    } else {
      if(edge>0) {renderer.setScissor(0,0,edge,h);renderer.render(market.scene,cam);}
      if(edge<w) {renderer.setScissor(edge,0,w-edge,h);renderer.render(ruin.scene,cam);}
    }
    renderer.setScissorTest(false);
  }
  function project(point) {
    if(!point)return [-1,-1];
    pin.copy(point).project(dolly);
    return pin.z>1 ? [-1,-1] : [(pin.x+1)*.5,(1-pin.y)*.5];
  }
  const jugCenter=jugBase.clone().add(V(0,.18,0));
  const landmark=()=>project(jugCenter);
  const bear=ruined=>{press?.edition();return (ruined?ruin:market).moss;};
  const bearLandmark=ruined=>project(bear(ruined).center);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  // Bake from a fixed pose, before either scissor is set. A change of props
  // invalidates the shadows, but a camera move or divider drag never does.
  const bakeLens=dolly.clone();
  function bake(){
    for(const {scene,sun} of [market,ruin]) {
      sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
      renderer.shadowMap.needsUpdate=true;
      renderer.render(scene,bakeLens);
    }
  }
  // The shadow bake itself draws both histories. Queue their materials
  // before that first pass, not after it. Older viewers still bake inline.
  async function prepareSquare() {
    const active=()=>!renderer.getContext().isContextLost();
    renderer.compile(market.scene,dolly);
    renderer.compile(ruin.scene,dolly);
    await NightQuality.preparePrograms(renderer,active);
    if (active()) bake();
  }
  const world={camera:dolly,route,render,landmark,bearLandmark,bear,project,keepsakes,jugCenter};
  if(press)press.edition();
  else if(prepare && NightQuality.preparePrograms) world.prepare=prepareSquare;
  else bake();
  return world;
};
