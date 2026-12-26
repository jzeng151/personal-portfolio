// The two native buttons remain the keyboard and touch targets. The scene owns
// their visible objects: a cloth book, brass refractor and the attic's soft toys.
(() => {
  'use strict';
  const perch = window.NVPerch;
  if (!perch) return;

  // Batch the little fittings by finish. A separate draw for every brass collar,
  // page edge or stitch costs more than all the triangles put together.
  function batch(T, parent, gloss, stepped=false) {
    const position = [], normal = [], color = [], indices = [];
    const pose = new T.Object3D(), n = new T.Matrix3(), point = new T.Vector3();
    function add(shape, tint, at, size, rotation = [0,0,0], placement) {
      const rgb = new T.Color(tint), offset = position.length / 3;
      pose.position.fromArray(at);
      pose.scale.fromArray(size);
      pose.rotation.set(...rotation);
      pose.updateMatrix();
      if (placement) pose.matrix.premultiply(placement);
      n.getNormalMatrix(pose.matrix);
      const a = shape.attributes;
      for (let i = 0; i < a.position.count; i++) {
        point.fromBufferAttribute(a.position,i).applyMatrix4(pose.matrix).toArray(position, position.length);
        point.fromBufferAttribute(a.normal,i).applyNormalMatrix(n).toArray(normal, normal.length);
        // A little baked sky fill keeps silhouettes readable in unlit scenes.
        const k = .68 + .32 * point.y;
        color.push(rgb.r*k, rgb.g*k, rgb.b*k);
      }
      for (const index of shape.index.array) indices.push(index + offset);
    }
    function build() {
      const geo = new T.BufferGeometry();
      for (const [name,data] of Object.entries({position,normal,color})) geo.setAttribute(name,new T.Float32BufferAttribute(data,3));
      geo.setIndex(indices);
      const mat = new T.MeshPhongMaterial({vertexColors:true,shininess:gloss ? 38 : 5,specular:gloss ? 0x887055 : 0x12100e});
      // Keep color in the shaded side of the cloth even in the pixel garden,
      // whose other objects use their own baked lighting rather than scene lights.
      mat.defines = gloss ? {POLISHED_BRASS:1} : {};
      if (stepped) mat.defines.STEPPED_BRASS=1;
      mat.onBeforeCompile = shader => {
        shader.vertexShader = 'varying vec3 localPoint;\n' + shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nlocalPoint = position;');
        shader.fragmentShader = 'varying vec3 localPoint;\n' + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',
          `outgoingLight = outgoingLight * .72 + diffuseColor.rgb * .41;
          float rim = pow(1.0 - clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),2.0);
          #ifdef POLISHED_BRASS
            vec3 reflection = reflect(-normalize(vViewPosition),normal);
            float stripe = smoothstep(.59,.73,reflection.y) * (1.0 - smoothstep(.78,.94,reflection.y));
            #ifdef STEPPED_BRASS
              float band=step(.18,outgoingLight.r)+step(.55,outgoingLight.r);
              outgoingLight=diffuseColor.rgb*(.24+.35*band)+vec3(.89,.61,.16)*step(.55,stripe);
            #else
              outgoingLight += vec3(1.0,.78,.43) * (.48 * stripe + .12 * rim);
            #endif
          #else
            if(localPoint.x > .18) {
              vec3 fibers = fract(floor(localPoint * 62.0) * vec3(.1031,.1030,.0973));
              fibers += dot(fibers,fibers.yxz+33.33);
              float nap = fract((fibers.x+fibers.y)*fibers.z);
              outgoingLight *= .92 + .16 * nap;
              outgoingLight += vec3(.15,.11,.065) * rim * (.3 + .6 * nap);
            }
          #endif
          #include <opaque_fragment>`);
      };
      parent.add(new T.Mesh(geo,mat));
    }
    return {add, build};
  }

  function cover(T, group, id, placement) {
    const paper = perch.jacket(id, true);
    const map = new T.CanvasTexture(paper);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    paper.ready.then(() => { map.needsUpdate=true; });

    // A continuous strip from the rear hinge around the rounded spine to
    // the front fore edge. Keep the projected outline and ray split intact.
    const profile = [
      [-1.14,-.111,0], [-1.192,-.094,8], [-1.213,-.068,20],
      [-1.216,0,64], [-1.213,.068,108], [-1.192,.094,120],
      [-1.14,.121,128], [-1.094,.112,154], [-.597,.112,448]
    ];
    const wrap = new T.PlaneGeometry(1,1,profile.length-1,1);
    for (let row=0; row<2; row++) {
      profile.forEach(([x,z,u],i) => {
        const vertex = row*profile.length+i;
        wrap.attributes.position.setXYZ(vertex,x,row ? -.3975 : .3975,z);
        wrap.attributes.uv.setX(vertex,u/paper.width);
      });
    }
    const face = new T.Mesh(wrap,new T.MeshBasicMaterial({map}));
    face.name = `${id} · book jacket`;
    face.rotation.x=-.19; face.position.set(0,.393,.01);
    face.applyMatrix4(placement);
    group.add(face);
  }

  function shadows(T,group,stepped) {
    const sheet = document.createElement('canvas'); sheet.width=256; sheet.height=64;
    const c=sheet.getContext('2d');
    for (const [x,y,r,h] of [[37,32,47,22],[110,33,41,28],[177,31,38,32],[229,33,36,31]]) {
      c.save(); c.translate(x,y); c.scale(r,h);
      if(stepped){
        c.fillStyle='#1c133b73';c.fillRect(-1,-.47,2,.94);c.fillRect(-.66,-.68,1.32,1.36);
        c.restore();continue;
      }
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,'#130b10fa');g.addColorStop(.55,'#160d11af');g.addColorStop(1,'#160b1200');
      c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
    }
    const mesh=new T.Mesh(new T.PlaneGeometry(2.45,.6),new T.MeshBasicMaterial({
      map:new T.CanvasTexture(sheet),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
    }));
    mesh.rotation.x=-Math.PI/2;mesh.position.y=.009;group.add(mesh);
  }

  perch.model = (T,id) => {
    const group=new T.Group();group.name=`${id} · observatory keepsakes`;
    const pixel=id==='planet';
    const soft=batch(T,group,false), metal=batch(T,group,true,pixel);
    const box=new T.BoxGeometry(), ball=new T.SphereGeometry(1,16,12), tube=new T.CylinderGeometry(1,1,1,16);
    const brass=0xffbc55, copper=0xa95b2e, ebony=0x291826;
    // The book leans back onto its boards. Reveal the fore edge, the top of the
    // page block, a ribbon and a stamped emblem specific to this project.
    const spine=perch.covers[id].cloth;
    // Turn only the volume about its base to show the bound edge, leaving
    // the tripod and its shared batch on their original marks.
    const book = new T.Matrix4().makeTranslation(-.59,0,.12)
      .multiply(new T.Matrix4().makeRotationY(.22))
      .multiply(new T.Matrix4().makeTranslation(.59,0,-.12));
    soft.add(box,0xf7cf90,[-.88,.391,.012],[.54,.76,.174],[-.19,0,0],book);
    for (const z of [-.095,.095]) soft.add(box,spine,[-.88,.393+z*.19,.01+z],[.58,.80,.026],[-.19,0,0],book);
    soft.add(tube,spine,[-1.14,.393,.01],[.069,.79,.108],[-.19,0,0],book);
    soft.add(box,0xb43632,[-.71,.071,.209],[.074,.134,.018],[-.27,0,-.08],book);
    cover(T,group,id,book);

    // Tripod, cradle, counterweight, drawtube and an angled objective lens.
    for (const [x,z] of [[-.21,.16],[.21,.16],[0,-.19]]) {
      const len=Math.hypot(x,z,.54);
      const tilt=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0,1,0),new T.Vector3(-x,.54,-z).normalize()));
      soft.add(tube,0xa25b30,[-.182+x/2,.29,z/2],[.034,len,.034],[tilt.x,tilt.y,tilt.z]);
      metal.add(tube,brass,[-.182+x,.036,z],[.043,.072,.043]);
    }
    metal.add(tube,brass,[-.182,.54,0],[.106,.16,.102]);
    metal.add(tube,ebony,[-.182,.57,.093],[.071,.06,.071],[Math.PI/2,0,0]);
    metal.add(ball,brass,[-.182,.57,.132],[.047,.047,.024]);
    const direction=new T.Vector3(-.815,.43,.39).normalize();
    const axis=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction));
    function barrel(t,radius,length,tint) {
      const at=direction.clone().multiplyScalar(t).add(new T.Vector3(-.17,.695,0));
      metal.add(tube,tint,at.toArray(),[radius,length,radius],[axis.x,axis.y,axis.z]);
    }
    barrel(-.20,.067,.46,copper);barrel(-.395,.088,.08,ebony);barrel(-.335,.07,.02,brass);
    barrel(.061,.119,.516,brass);barrel(-.192,.135,.047,copper);barrel(-.13,.126,.023,ebony);
    barrel(.23,.124,.018,copper);barrel(.3,.143,.076,copper);barrel(.34,.147,.027,brass);
    barrel(.356,.116,.012,0x102a3e);barrel(.364,.084,.005,0x2b8294);
    if(pixel)metal.add(box,0xd7ffff,[-.453,.874,.181],[.04,.04,.03]);
    else metal.add(ball,0xd7ffff,[-.453,.874,.181],[.024,.025,.014]);

    const pair=perch.textiles(T);
    pair.position.x=.704;group.add(pair);
    soft.build();metal.build();shadows(T,group,pixel);
    return group;
  };

  // The binding and tripod share a batch. Split in shelf space even
  // when a neighbouring instrument handles the ray through both targets.
  perch.part = (model,point) => model.worldToLocal(point).x<-.567 ? 'book':'chart';

  perch.solid = ({object}) => {
    if (!object.isMesh || object.material.transparent) return false;
    for (let part=object; part; part=part.parent) if (!part.visible) return false;
    return true;
  };

  // The ribbon and the lens can each cross the projected button split.
  // A nearer wall must win, but not a painted shadow. Leave padding to HTML.
  perch.controlAt = (model,ray,scene) => {
    if (!model?.visible) return;
    const hit=ray.intersectObject(model,true).find(perch.solid);
    if (!hit || ray.intersectObjects(scene.children,true).find(perch.solid)?.object!==hit.object) return;
    return perch.part(model,hit.point);
  };

  // Project all eight corners, not just the center. The return route stays
  // usable in the illustrated edition and when the visitor walks past the prop.
  perch.align = (node,model,camera,width,height) => {
    if (!node || !model) return false;
    model.updateWorldMatrix(true,false);
    const p=model.userData.corner ||= model.position.clone();
    let left=Infinity, right=-Infinity, top=Infinity, bottom=-Infinity, visible=true;
    for (const x of [-1.225,1.225]) for (const y of [0,.96]) for (const z of [-.3,.3]) {
      p.set(x,y,z).applyMatrix4(model.matrixWorld).project(camera);
      if (p.z < -1 || p.z > 1) visible=false;
      const px=(1+p.x)*width/2, py=(1-p.y)*height/2;
      left=Math.min(left,px); right=Math.max(right,px);
      top=Math.min(top,py); bottom=Math.max(bottom,py);
    }
    // The gap between the cover's top corner (x=-.59) and the brass rim
    // (x=-.543) moves with perspective, independently of the outer bounds.
    p.set(-.567,.78,.05).applyMatrix4(model.matrixWorld).project(camera);
    const split=(1+p.x)*width/2, minTarget=44;
    const w=Math.max(114,right-left),h=Math.max(minTarget,bottom-top);
    const x=(left+right-w)/2, y=(top+bottom-h)/2;
    const fits=visible && right-left>=76 && w<=Math.min(width*.57,373) && x>=-3 && x+w<=width+3 &&
      split>=minTarget && split<=width-minTarget && y>60 && y+h<=height+6;
    // The field guide and keyboard still work when the objects leave view.
    model.visible=true;
    node.classList.toggle('nv-modeled',fits);
    node.classList.toggle('nv-away',!fits);
    if (fits) {
      // Grow outwards, into the margin if needed, never across the split.
      const start=Math.max(3,Math.min(width-w-3,x));
      const book=Math.max(minTarget,split-start), chart=Math.max(minTarget,start+w-split);
      // Snap the transparent overlay to CSS pixels so adjacent edges coincide.
      const box=`${Math.round(split-book)}px ${Math.round(Math.max(3,Math.min(height-h-10,y)))}px`;
      if (node.style.getPropertyValue('--nv-place')!==box) node.style.setProperty('--nv-place',box);
      const widthCSS=`${(book+chart).toFixed(1)}px`, heightCSS=`${h.toFixed(1)}px`, bookCSS=`${book.toFixed(1)}px`;
      if (node.style.getPropertyValue('--nv-book-width')!==bookCSS) node.style.setProperty('--nv-book-width',bookCSS);
      if (node.style.getPropertyValue('--nv-width')!==widthCSS) node.style.setProperty('--nv-width',widthCSS);
      if (node.style.getPropertyValue('--nv-height')!==heightCSS) node.style.setProperty('--nv-height',heightCSS);
    }
    return fits;
  };
})();
