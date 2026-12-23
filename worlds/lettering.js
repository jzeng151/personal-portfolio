// Fit the type once in the opening composition. Each plate is then a solid
// object in the room; the native button follows the object, never vice versa.
window.fitLettering = function fitLettering(T, scene, place, labels, width, height, atlas) {
  const camera=new T.PerspectiveCamera(46,width/height,.035,1500);
  camera.position.fromArray(place.eye);camera.lookAt(...place.aim);camera.updateMatrixWorld();
  const tall=width/height<1.02;
  const group=new T.Group();group.name=atlas?'Engraved star finder':'Desk plates';
  scene.add(group);
  const clamp=T.MathUtils.clamp,rows=[];
  const rim=new T.MeshStandardMaterial({color:0x75482c,roughness:.56,metalness:.27});
  const blocks=new T.BoxGeometry();
  function block(parent,x,y,z,w,h,d) {
    const piece=new T.Mesh(blocks,rim);
    piece.scale.set(w,h,d);piece.position.set(x,y,z);parent.add(piece);
  }
  function at(x,y,z) {
    const line=new T.Vector3(x/width*2-1,1-y/height*2,.5).unproject(camera).sub(camera.position);
    return line.multiplyScalar((z-camera.position.z)/line.z).add(camera.position);
  }
  // Project the actual meshes once, including rings, moons and pixel orbits.
  // A projected world bounding box would include empty corners and the glow.
  function silhouette(body) {
    const bounds=new T.Box3(),v=new T.Vector3(),model=new T.Matrix4();
    const view=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    body.updateMatrixWorld();
    body.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const vertices=mesh.geometry.attributes.position;
      for(let i=0;i<(mesh.isInstancedMesh?mesh.count:1);i++) {
        if(mesh.isInstancedMesh){mesh.getMatrixAt(i,model);model.premultiply(mesh.matrixWorld);}
        else model.copy(mesh.matrixWorld);
        model.premultiply(view);
        for(let j=0;j<vertices.count;j++)bounds.expandByPoint(v.fromBufferAttribute(vertices,j).applyMatrix4(model));
      }
    });
    return bounds;
  }
  // Move each globe and its full native button together, preserving the
  // artist's original center wherever there is room for both footprints.
  function fitChart() {
    const entries=labels.map(({node,point})=>{
      const id=node.dataset.to,body=scene.children.find(o=>o.userData.destination===id);
      const center=body.position.clone().project(camera),bounds=silhouette(body);
      const x=(1+center.x)*width/2,y=(1-center.y)*height/2;
      const left=(1+bounds.min.x)*width/2-x,right=(1+bounds.max.x)*width/2-x;
      const top=(1-bounds.max.y)*height/2-y,bottom=(1-bounds.min.y)*height/2-y;
      const limb=Math.max(bottom+1,(1-point.clone().project(camera).y)*height/2-y);
      const w=node.offsetWidth/2,h=node.offsetHeight;
      return {id,body,point,x,y,limb,parts:[{left,right,top,bottom},{left:-w,right:w,top:limb,bottom:limb+h}],
        minX:5+Math.max(-left,w),maxX:width-5-Math.max(right,w),minY:4-top,maxY:height-6-limb-h};
    });
    // Corner controls are fixed, including the optional sound switch.
    const controls=[...document.querySelectorAll('#leave-telescope,#motion,#mute-room')]
      .filter(node=>node.offsetWidth&&getComputedStyle(node).visibility==='visible')
      .map(node=>({x:0,y:0,parts:[node.getBoundingClientRect()],fixed:true}));
    const obstacles=entries.concat(controls);
    // Split the smaller move as a fraction of the field of view. When one
    // side meets an edge or another neighbor, keep sharing the remainder.
    for(let pass=0;pass<24;pass++) {
      let moved=false;
      for(const [i,a] of entries.entries())for(const b of obstacles.slice(i+1)) {
        for(const p of a.parts)for(const q of b.parts) {
          const dx=b.x-a.x,dy=b.y-a.y;
          const east=p.right-q.left-dx+3,west=q.right-p.left+dx+3;
          const south=p.bottom-q.top-dy+3,north=q.bottom-p.top+dy+3;
          if(Math.min(east,west,south,north)<.01)continue;
          const across=east<west?east:-west,down=south<north?south:-north;
          const horizontal=Math.abs(across)/width<Math.abs(down)/height;
          const axis=horizontal?'x':'y',move=(horizontal?across:down)/(b.fixed?1:2);
          a[axis]-=move;
          if(!b.fixed)b[axis]+=move;
          moved=true;
        }
      }
      for(const a of entries){
        const x=clamp(a.x,a.minX,a.maxX),y=clamp(a.y,a.minY,a.maxY);
        if(x!==a.x||y!==a.y)moved=true;
        a.x=x;a.y=y;
      }
      if(!moved)break;
    }
    for(const {id,body,point,x,y,limb} of entries) {
      body.position.copy(at(x,y,point.z)).toArray(place.targets[id]);
      point.copy(at(x,y+limb,point.z)).toArray(place.anchors[id]);
    }
  }
  // On short screens give the plaque a longer bracket. Do this once, not
  // during camera movement, so a label can never slide around its neighbor.
  function spaceFor(x,top,w,h) {
    const neighbors=rows.filter(r=>Math.abs(x-r.x)<(w+r.w)/2+3);
    const free=y=>y>=4 && y+h<=height-6 && neighbors.every(r=>y+h+3<=r.y || y>=r.y+r.h+3);
    const slots=neighbors.flatMap(r=>[r.y-h-3,r.y+r.h+3]).filter(free);
    const y=free(top)||!slots.length ? top : slots.reduce((a,b)=>Math.abs(a-top)<Math.abs(b-top)?a:b);
    rows.push({x,y,w,h});return y;
  }
  function paint(title,subtitle,w,h,visited) {
    const sheet=document.createElement('canvas');
    sheet.width=Math.round(4*w);sheet.height=Math.round(4*h);
    const c=sheet.getContext('2d');c.scale(4,4);
    if(atlas) {
      const wash=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w*.52);
      wash.addColorStop(0,'#030816e8');wash.addColorStop(1,'#040b1800');
      c.fillStyle=wash;c.fillRect(0,0,w,h);
      c.strokeStyle='#f2cb7b';c.lineWidth=.8;c.beginPath();
      c.moveTo(w*.14,h*.547);c.lineTo(w*.86,h*.547);c.stroke();
      c.fillStyle='#ffe5a5';
      for(const x of [w*.13,w*.87]) {c.beginPath();c.arc(x,h*.547,1.35,0,Math.PI*2);c.fill();}
    } else {
      const ink=c.createLinearGradient(0,0,0,h);
      ink.addColorStop(0,'#95522c');ink.addColorStop(.44,'#532b16');
      ink.addColorStop(.5,'#361b11');ink.addColorStop(1,'#713c20');
      c.fillStyle=ink;
      c.fillRect(0,0,w,h);
      c.lineWidth=1;c.strokeStyle='#f6c578';c.strokeRect(1,1,w-2,h-2);
    }
    c.fillStyle='#e8b662';
    if(!atlas) for(const x of [5,w-5]) {
      c.beginPath();c.arc(x,h/2,1.3,0,2*Math.PI);c.fill();
    }
    c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff2d5';
    c.shadowColor='#160c08';c.shadowOffsetY=2;c.shadowBlur=2;
    if (atlas) {
      c.font=`italic ${Math.round(h*.415)}px Georgia,serif`;c.fillText(title,w/2,h*.318,w-10);
      c.fillStyle='#f4d99d';c.font=`${Math.round(h*.272)}px sans-serif`;
      c.fillText((visited?'✦  ':'')+subtitle,w/2,h*.735,w-8);
    } else {
      c.font=`bold ${Math.round(h*.56)}px Georgia,serif`;c.fillText(title,w/2,h*.54,w-17);
    }
    const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return new T.MeshBasicMaterial({map,transparent:atlas,depthWrite:!atlas});
  }
  function mount(id,position,yaw,w,h,title,subtitle='',visited=false) {
    const plaque=new T.Group();group.add(plaque);plaque.position.copy(position);
    plaque.rotation.y=yaw;plaque.name=`Engraving · ${title}`;plaque.userData.destination=id;
    const projected=position.clone().project(camera);
    const unit=position.distanceTo(at((projected.x+1)*width/2+1,(1-projected.y)*height/2,position.z));
    const face=new T.Mesh(new T.PlaneGeometry(w*unit,h*unit),paint(title,subtitle,w,h,visited));
    plaque.add(face);
    if(!atlas) block(plaque,0,0,-unit*1.7,(w+.4)*unit,(h+.4)*unit,3*unit);
    if(id==='signature') {
      for(const side of [-1,1]) block(plaque,side*w*.37*unit,1.5,-unit,1.4*unit,3,1.4*unit);
    } else if(!atlas) {
      const reach=id==='explore'?1.32:id==='library'?.65:.23;
      block(plaque,0,0,-reach/2-3*unit,Math.min(.12,w*unit*.5),h*unit*.36,reach);
    }
    return {point:position,face};
  }
  const low=height<540;
  const fixings={ // Front of the tripod, drawers, radio and book rail, respectively.
    explore:[tall?.05:.13,0],personal:[tall?2.045:1.34,.035],resume:[tall?3.47:2.09,-.14],
    contact:[tall?.43:.08,-.20],library:[tall?3.17:low?-.95:-1.79,tall?.09:-.075]
  };
  const fitted=new Map();
  if(atlas)fitChart();
  for(const {node,point} of labels) {
    const id=node.dataset.to;
    if(id==='hatch')continue;
    const projected=point.clone().project(camera);
    const w=node.offsetWidth,h=node.offsetHeight,half=Math.min(width/2,w/2+5);
    const shelf=id==='library' && !tall;
    const compact=tall && low;
    let shiftX=0;
    if(tall && id==='personal') shiftX=-Math.max(0,(735-height)*.085);
    if(compact && id==='library') shiftX=-w*.6;
    if(compact && id==='contact') shiftX=w*.2;
    if(shelf && !low) shiftX=12;
    const x=clamp((1+projected.x)*width/2+shiftX,half,width-half-(shelf?width*.025:0));
    let shiftY=id==='explore' ? (low?-22:tall?14:0) : shelf&&low ? -height*.18 : 0;
    if(compact && id==='personal') shiftY=-9;
    // The book trolley and writing desk share a row on a short phone. The
    // trolley plate must stay on the drawer, above the foreground boards.
    const top=compact && id==='library' ? Math.min(height*.853,height-28)-h/2 : clamp((1-projected.y)*height/2+shiftY,4,height-h-6);
    const y=(atlas?top:spaceFor(x,top,w,h))+h/2;
    const [depth,yaw]=atlas?[point.z,0]:fixings[id];
    const text=node.querySelector('span');
    const plateWidth=shelf ? Math.min(w-9,height*.235) : w-9;
    const plate=mount(id,at(x,y,depth),yaw,atlas?w-1:plateWidth,atlas?h-1:Math.max(24,text.offsetHeight),
      text.firstChild.textContent,text.querySelector('small')?.textContent,!!node.ariaDescription);
    fitted.set(id,plate);
  }
  if(!atlas) {
    const name=document.querySelector('#signature span').textContent;
    mount('signature',at(width/2,Math.max(22,height*(tall?.088:.048)),tall?1.25:-1.77),0,124,27,`✦  ${name}`);
  }
  return fitted;
};
