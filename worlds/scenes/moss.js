// Moss is sewn from the same pattern in both histories. Distances are in metres;
// the undamaged pattern stands on y=0 and faces +Z on the counter.
window.createMoss = function createMoss(T, scene, torn) {
  const {sin,cos,PI}=Math, tau=2*PI, low=window.NightQuality?.low;
  const vec=(...p)=>new T.Vector3(...p);
  let seed=28739;
  const rand=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
  const toy=new T.Group(), center=vec(), pivot=vec(), size=vec();
  const wool=new T.MeshLambertMaterial({vertexColors:true});
  const surface={value:-100};
  // Small variations in the cloth stay attached as he turns. The damp edge
  // follows the actual water surface rather than a stripe on his body.
  wool.onBeforeCompile=shader=>{
    shader.uniforms.waterline=surface;
    shader.vertexShader='varying vec3 cloth; varying float elevation;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\ncloth = position; elevation = (modelMatrix * vec4(position,1.)).y;');
    shader.fragmentShader='varying vec3 cloth; varying float elevation; uniform float waterline;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec3 cell = floor(cloth * 312.);
        float yarn = fract(sin(dot(cell, vec3(12.153,38.413,61.254))) * 4327.);
        diffuseColor.rgb *= .82 + .36*yarn;
        float damp = smoothstep(-.01,.115, elevation-waterline+.01*yarn);
        diffuseColor.rgb *= mix(vec3(.26,.32,.39),vec3(1.),damp);`);
  };
  const glass=new T.MeshPhongMaterial({vertexColors:true,specular:0xcbd2dd,shininess:74});
  const glint=new T.MeshBasicMaterial({vertexColors:true});
  // Bake the seams, tufts and cloth panels into one draw per material. Only
  // the finished toy moves, not thousands of individual stitches.
  const batches=new Map();
  function batch(material) {
    if(!batches.has(material)) batches.set(material,{positions:[],normals:[],colors:[],indices:[]});
    return batches.get(material);
  }
  function bake(geo,tint,material=wool,nap=0) {
    const dest=batch(material), start=dest.positions.length/3;
    const {position,normal}=geo.attributes, tone=new T.Color(tint), shade=new T.Color();
    const v=vec(),n=vec(),u=vec(),tip=vec();
    for(let i=0;i<position.count;i++) {
      v.fromBufferAttribute(position,i);n.fromBufferAttribute(normal,i);
      const grain=sin(73*v.x+sin(v.y*105))*sin(90*v.z+v.y*56);
      const scorch=torn && nap && tint!==cotton ? Math.max(0,sin(v.x*26+v.y*18)*sin(v.z*53-v.x*16)+grain*.43) : 0;
      shade.copy(tone).multiplyScalar(nap ? (.91+grain*.095+rand()*.19)*(1-.51*scorch) : 1);
      dest.positions.push(v.x,v.y,v.z);dest.normals.push(n.x,n.y,n.z);dest.colors.push(shade.r,shade.g,shade.b);
    }
    for(const i of geo.index.array) dest.indices.push(start+i);
    if(!nap) return;
    // Short tapered fibres sit across (rather than straight out of) the
    // surface. On the wet toy the pile gathers into longer, uneven wisps.
    const ids=geo.index.array;
    for(let j=0;j<ids.length;j+=3) {
      const a=ids[j],b=ids[j+1],c=ids[j+2];
      v.fromBufferAttribute(position,a);
      const side=u.fromBufferAttribute(position,b).sub(v);
      const other=tip.fromBufferAttribute(position,c).sub(v);
      const count=Math.floor(side.cross(other).length()*(low?2600:7900)+rand());
      for(let k=0;k<count;k++) {
        const f=Math.sqrt(rand()),g=rand()*f;
        v.fromBufferAttribute(position,a).multiplyScalar(1-f)
          .addScaledVector(u.fromBufferAttribute(position,b),f-g).addScaledVector(u.fromBufferAttribute(position,c),g);
        n.fromBufferAttribute(normal,a).multiplyScalar(1-f)
          .addScaledVector(u.fromBufferAttribute(normal,b),f-g).addScaledVector(u.fromBufferAttribute(normal,c),g).normalize();
        const length=nap*(.42+rand()*(torn?1.18:.78));
        u.set(rand()-.5,rand()-.5,rand()-.5).cross(n).normalize().multiplyScalar(length*.25);
        tip.copy(v).addScaledVector(n,length*.77);
        tip.x+=length*(rand()-.5);tip.y-=length*(.19+rand()*.6);tip.z+=length*(rand()-.5);
        const index=dest.positions.length/3;
        shade.fromArray(dest.colors,(start+a)*3).multiplyScalar(.68+rand()*.9);
        for(let h=-1;h<=1;h++) {
          const p=h===0?tip:v;
          dest.positions.push(p.x+h*u.x,p.y+h*u.y,p.z+h*u.z);
          dest.normals.push(n.x,n.y,n.z);dest.colors.push(shade.r,shade.g,shade.b);
        }
        dest.indices.push(index,index+1,index+2);
      }
    }
  }
  const fur=torn?0x935532:0xc47b3c, felt=torn?0xc0895d:0xf0bb79, thread=0x43261d, cotton=0xfff6dc;
  const red=torn?0xed2330:0xd02326, piping=torn?0xffcd87:0xffcf82;
  let frame=new T.Matrix4(),loose=false;
  function at(x,y,z,rx,ry,rz,draw) {
    const parent=frame;
    const local=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z);
    frame=parent.clone().multiply(local);draw();frame=parent;
  }
  function panel(x,y,z,w,h,d,tint,nap=0,shape,material=wool) {
    const steps=loose?8:(w>.115?32:w>.047?20:12)*(low?.75:1);
    const geo=new T.SphereGeometry(1,steps,Math.ceil(steps*.68));
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++) {
      const a=p.getX(i),b=p.getY(i),c=p.getZ(i);
      const ripple=nap ? 1+.022*sin(7*a+6*c)*cos(8*b-3*a)+.009*sin(13*c+4*b) : 1;
      const [dx,dy,dz]=shape?shape(a,b,c):[a,b,c];
      p.setXYZ(i,x+w*dx*ripple,y+h*dy*ripple,z+d*dz*ripple);
    }
    if(nap || shape) geo.computeVertexNormals();
    bake(geo.applyMatrix4(frame),tint,material,nap);
  }
  function sew(points,r,tint=thread,material=wool) {
    const path=new T.CatmullRomCurve3(points.map(p=>vec(...p).applyMatrix4(frame)));
    bake(new T.TubeGeometry(path,points.length===2?1:points.length*2,r,5),tint,material);
  }
  // A ripped seam has a dark folded lip, tufts at different depths and
  // loose ends curling back over the cloth. Local +Z points out of the tear.
  function split(w,h) {
    panel(0,0,0,w,h,.016,0x43241b,.004);
    for(let i=0;i<17;i++) {
      const a=tau*i/17,x=w*cos(a),y=h*sin(a);
      const tip=[x*(1.08+rand()*.35),y*(1.14+rand()*.32),.016+rand()*.023];
      sew([[x,y,-.004],[x*.91,y*.84,.018],tip],.004,i%3?fur:felt);
      if(i%5===0)sew([tip,[x*1.37,y+.008,.046],[x*1.3-.015,y-.028,.048]],.0019,thread);
    }
    for(let i=0;i<13;i++) {
      const a=i*2.4,f=.72*Math.sqrt(i/13),r=(.33+.26*rand())*Math.min(w,h);
      panel(w*f*cos(a),h*f*sin(a),.017+rand()*.015,r*1.2,r,r*1.25,cotton,.009,
        (x,y,z)=>[x+.17*sin(5*y+3*z),y+.12*cos(5*z+6*x),z+.12*sin(7*x+3*y)]);
    }
  }
  panel(0,.181,0,.154,.182,.133,fur,.01,(x,y,z)=>[x*(1-.19*y),y,z*(1-.14*y)]);
  panel(.001,.168,.091,.109,.126,.054,felt,.005);
  if(torn) at(-.023,.187,.141,.04,-.15,.49,()=>split(.041,.069));
  else for(let i=-3;i<=2;i++) sew([[0,.158+.014*i,.146],[0,.166+.014*i,.146]],.0014,0xb87740);
  for(const s of [-1,1]) {
    at(s*.175,.215,.024,torn?-.04:-.31,s*.15,s*(torn?.81:.41),()=>{
      panel(0,0,0,.077,.144,.08,fur,.01,(x,y,z)=>[x*(1-.08*y),y,z*(1-.1*y)]);
      if(torn && s===1) at(.014,-.083,.064,.49,.1,-.56,()=>split(.04,.033));
      else panel(0,-.074,.058,.046,.054,.021,felt,.003);
    });
    at(s*.119,torn?.072:.091,torn?.016:.132,torn?-.24:-.13,s*.23,s*-.1,()=>{
      panel(0,0,0,.091,.092,.126,fur,.008);
      panel(0,0,.108,.064,.064,.026,felt,.003);
      for(let i=0;i<14;i++) {
        const stitch=a=>[.055*cos(a),.055*sin(a),.122];
        sew([stitch(i*tau/14),stitch((i+.54)*tau/14)],.0016,0x8f542e);
      }
      for(let i=-1;i<=1;i++)panel(.023*i,.027-i*i*.007,.131,.007,.01,.003,0x98512c);
      panel(0,-.011,.134,.024,.017,.005,0xa85e36);
    });
  }
  // Two folded lengths of carmine wool. The gold edging identifies the toy
  // even when the rest is soaked, scorched and missing its right ear.
  for(const [y,r,h,tint] of [[.313,.164,.048,red],[.337,.166,.026,0xb31124]])
    panel(0,y,0,r,h,r*.91,tint,.003,(x,y,z)=>[x,y+.17*x,z]);
  // Blanket stitches follow the front and both sides of the twisted fold.
  const hem=a=>[.166*sin(a),.295+.028*sin(a),.151*cos(a)];
  for(let i=-8;i<=7;i++)sew([hem(i*.19),hem(i*.19+.104)],.0035,piping,glint);
  at(.119,.286,.116,-.41,.19,torn?.64:.4,()=>{
    panel(0,-.064,0,.045,.103,.025,red,.003,(x,y,z)=>[x*(1-.17*y),y,z+.23*sin(4*y)]);
    for(let i=0;i<5;i++){
      const y=-.027-.019*i;
      sew([[-.029,y,.023],[-.027,y-.011,.024]],.0032,piping,glint);
    }
    for(const y of [-.129,-.144])sew([[-.033,y,.017],[0,y,.022],[.033,y,.017]],.003,piping);
    for(let i=-3;i<=3;i++)sew([[.01*i,-.146,.007],[.012*i,-.16,.006],[.014*i,-.18+.009*sin(5*i),.011]],.003,red);
    panel(0,0,.006,.047,.048,.036,red,.004);
  });
  at(0,.467,.008,torn?.13:-.07,torn?-.06:.04,torn?-.15:-.065,()=>{
    panel(0,0,0,.191,.164,.153,fur,.009,(x,y,z)=>[x*(1-y*.087),y,z]);
    for(const s of [-1,1]) {
      if(s===1 && torn) {
        at(.127,.116,.027,-.73,.87,-.23,()=>split(.057,.041));
        at(.083,.008,.14,.04,.38,-.14,()=>{
          panel(0,0,0,.027,.024,.009,0x61351e,.003);
          for(const j of [-1,1])sew([[-.023,j*.022,.01],[0,0,.015],[.022,-j*.023,.009]],.005,0x281814);
          sew([[.016,-.015,.011],[.026,-.028,.019],[.021,-.06,.02]],.002);
        });
      } else {
        at(s*.147,.126,-.005,.07,s*.28,s*-.43,()=>{
          panel(0,0,0,.073,.079,.046,fur,.009);
          panel(0,0,.034,.047,.054,.017,0xe29b69,.005);
        });
        at(s*.083,.009,.138,0,s*.32,0,()=>{
          panel(0,0,0,.03,.03,.008,0x8b4c29,.003);
          panel(0,0,.006,.023,.024,.019,0x241414,0,null,glass);
          panel(-.006,.009,.023,.0058,.0058,.003,0xfff8df,0,null,glint);
          panel(.007,-.009,.023,.0023,.0023,.002,0xf5c4af,0,null,glint);
        });
      }
    }
    // Embroidered velvet muzzle, centre gore and a little crooked smile.
    panel(0,-.05,.129,.097,.071,.055,felt,.004);
    panel(0,-.024,.181,.042,.029,.021,0x41241b,.002,(x,y,z)=>[x*(1+.35*y),y,z]);
    sew([[0,-.043,.188],[0,-.061,.185],[0,-.067,.183]],.0036);
    for(const s of [-1,1])sew([[0,-.066,.183],[s*.021,-.078,.18],[s*.037,-.069,.177]],.0031);
    for(let i=0;i<9;i++) {
      const stitch=a=>[.002*sin(a*17),.164*sin(a),.155*cos(a)];
      sew([stitch(.26+i*.145),stitch(.346+i*.145)],.0021,0x78401d);
    }
  });
  function stitchMesh(mat,part){
    const geo=new T.BufferGeometry();
    for(const [key,values] of [['position',part.positions],['normal',part.normals],['color',part.colors]])
      geo.setAttribute(key,new T.Float32BufferAttribute(values,3));
    geo.setIndex(part.indices);
    const mesh=new T.Mesh(geo,mat);mesh.receiveShadow=true;return mesh;
  }
  for(const [mat,part] of batches){
    const mesh=stitchMesh(mat,part);mesh.geometry.translate(0,-.32,0);
    mesh.castShadow=!torn;toy.add(mesh);
  }
  scene.add(toy);
  batches.clear();

  // Use the toy's cloth, fibre generator and stitch pattern at world scale.
  // These pieces are one static mesh, never children of the moving toy.
  function scraps({ear,tufts,patches}){
    loose=true;
    function lint(x,y,z,r){
      for(let i=0;i<8;i++){
        const a=i*2.4,u=r*Math.sqrt(i/8),s=r*(.24+rand()*.22);
        panel(x+cos(a)*u,y+.53*s,z+sin(a)*u*.56,s*1.22,s*.91,s,cotton,.013,
          (x,y,z)=>[x+.24*sin(4*y+z),y+.15*sin(4*z-x),z+.17*cos(6*x)]);
      }
      for(let i=0;i<4;i++){
        const a=rand()*tau,dx=r*cos(a),dz=r*sin(a);
        sew([[x,y+.28*r,z],[x+dx,y+.41*r,z+dz*.48],[x+dx*1.48,y+.007,z+dz*.6]],.0023,cotton);
      }
    }
    const [x,y,z]=ear;
    panel(x,y+.003,z,.128,.009,.113,0x30191d);
    at(x,y+.087,z,-.69,.21,-.85,()=>{
      panel(0,0,0,.11,.119,.069,fur,.014);
      panel(0,.006,.052,.071,.081,.026,0xf3b376,.007);
      for(let i=0;i<12;i++){
        const point=a=>[.076*cos(a),.086*sin(a),.056];
        sew([point(i*tau/12),point((i+.55)*tau/12)],.004,i<6?0xffcf86:0x542823);
      }
      for(let i=-2;i<=2;i++)sew([[i*.029,-.079,.023],[i*.024,-.127,.039],[i*.041,-.151,.01]],.0036,thread);
    });
    lint(x-.082,y,z+.092,.049);
    for(const [x,y,z,r] of tufts){
      lint(x,y,z,r);
      if(y===0)sew([[x-r*2,.009,z+r],[x-r,.017,z+r*.3],[x,y+r*.84,z],[x+r*.73,.011,z-r*.57],[x+r*1.43,.009,z-r*.33]],.005,red);
    }
    for(const [x,y,z,r,a] of patches){
      at(x,y+.008,z,0,a,0,()=>{
        panel(0,0,0,r,.016,r*.57,fur,.018,(u,v,w)=>[u+.145*sin(7*w),v+1.5*u*u+.45*sin(6*w),w+.24*cos(7*u)]);
        for(let i=0;i<3;i++){
          const d=r*(rand()-.5),u=r*(rand()-.5);
          sew([[d,.012,.006],[d+u,.03,r*.53],[d+u-.022,.003,r*(.6+.4*rand())]],.0018,thread);
        }
      });
    }
    const mesh=stitchMesh(wool,batch(wool));mesh.name='Moss scraps';mesh.castShadow=true;
    batches.clear();loose=false;return mesh;
  }
  const time={value:0};
  let wake;
  if(torn) {
    wake=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
      uniforms:{time},transparent:true,depthWrite:false,
      vertexShader:`varying vec2 p; void main() {
        p=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader:`varying vec2 p; uniform float time;
        void main(){
          float d=length(p*vec2(1.,1.38))+.009*sin(66.*p.y+2.1*time)+.007*cos(43.*p.x+time);
          float shade=.66*(1.-smoothstep(.19,.335,d));
          float wave=fract((d-.2)*10.-.74*time);
          float rim=(1.-smoothstep(.0,.061,abs(wave-.5)))*smoothstep(.18,.24,d)*(1.-smoothstep(.28,.46,d));
          gl_FragColor=vec4(mix(vec3(.018,.044,.073),vec3(.73,.84,.84),rim),shade+.67*rim);
        }`,
    }));
    wake.rotation.set(-PI/2,0,.19);scene.add(wake);
  }
  // Both the portrait and the tap target use the fallen slab's world position.
  let resting=false;
  function rest(on,seat){
    if(!torn||resting===on)return;
    resting=on;wake.visible=!on;
    for(const mesh of toy.children)mesh.castShadow=on;
    surface.value=on?-100:pivot.y;
    if(!on){animate(time.value);return;}
    // His sewn front is local +Z. Lay his back against the slab and let
    // his head fall a little toward the near side of the broken basin.
    toy.rotation.set(-PI/2,seat.angle,0,'YXZ');
    toy.rotateY(-.14);
    toy.position.set(0,0,0);
    const bottom=new T.Box3().setFromObject(toy,true).min.y;
    toy.position.set(seat.x,seat.y-bottom-.018,seat.z);
    center.copy(toy.position);
  }
  function animate(t) {
    if(!torn||resting)return;
    time.value=t;
    toy.position.copy(pivot);
    toy.position.x+=.028*sin(t*.52);
    toy.position.y+=.015+.012*sin(t*1.8)+.004*cos(t*2.7);
    toy.position.z+=.017*cos(t*.63);
    toy.rotation.set(-1.27+.048*sin(t*1.9),.34+.061*sin(t*.39),1.05+.048*sin(t*1.23),'YXZ');
    center.copy(toy.position);
    wake.position.copy(center);wake.position.y=surface.value+.004;
  }
  function place(parent,x,y,z,k) {
    pivot.set(x,y,z).applyMatrix4(parent);
    parent.decompose(toy.position,toy.quaternion,size);
    toy.scale.copy(size).multiplyScalar(k);
    toy.position.copy(pivot);
    if(!torn) {
      toy.position.y+=.32*k;
      toy.rotateY(-.19);
      center.copy(toy.position);
    } else {
      surface.value=pivot.y;
      wake.scale.setScalar(k);
      animate(0);
    }
  }
  // Use the actual toy in the square, not a separate model in the note.
  function portrait(camera,width,height,space) {
    const k=toy.scale.x;
    const eye=resting ? vec(.45,1.72,.94) : torn ? vec(.43,1.56,1.39) : vec(-.27,.31,1.73).applyQuaternion(toy.quaternion);
    const range=eye.length();
    camera.position.copy(center).addScaledVector(eye,k);
    camera.lookAt(center);
    const span=resting ? Math.max(.86*height/space.h,1.06*height/space.w)
      : Math.max((torn?.85:.86)*height/space.h,(torn?1.04:.82)*height/space.w);
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(span/(2*range)));
    camera.setViewOffset(width,height,width/2-space.x,height/2-space.y,width,height);
    camera.updateMatrixWorld();
  }
  return {place,animate,center,portrait,rest,wake,scraps};
};
