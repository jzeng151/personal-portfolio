// Both optimized garden renderers use the same sheet, attribute layout and
// sampling math. Keep the editable sign separate from the immutable scenery.
window.NightStudio.packCels = function packCels(paper,ink,sign){
  const source=paper.children.filter(o=>o.material.map && o!==sign);
  const rects=new Map(),width=2048;
  let x=0,y=0,row=0;
  for(const o of source){
    const src=o.material.map.image;
    if(rects.has(src))continue;
    if(x+src.width>width){x=0;y+=row;row=0;}
    rects.set(src,[x,y,src.width,src.height]);x+=src.width;row=Math.max(row,src.height);
  }
  const page=document.createElement('canvas');page.width=width;page.height=y+row;
  const c=page.getContext('2d');
  for(const [src,rect] of rects)c.drawImage(src,rect[0],page.height-rect[1]-src.height);
  const rect=o=>rects.get(o.material.map.image);
  // Clip each nearest lookup to its own rectangle so grazing angles never
  // sample a neighbouring leaf. Signs and water are drawn separately.
  const fragment=`in vec2 coord;flat in vec4 box;uniform sampler2D sheet;uniform float glow;
    void main(){ivec2 p=ivec2(box.xy)+clamp(ivec2(coord*box.zw),ivec2(0),ivec2(box.zw)-1);
      vec4 c=texelFetch(sheet,p,0);if(glow>0.)c.a*=glow;else if(c.a<.5)discard;gl_FragColor=c;}`;
  const cardVertex=`out vec2 coord;flat out vec4 box;
    void main(){coord=uv;box=abs(cell);vec4 p=instanceMatrix*vec4(position,1.);
      if(cell.w>0.)p=modelViewMatrix*p;gl_Position=projectionMatrix*p;}`;
  const hillVertex=`out vec2 coord;flat out vec4 box;
    void main(){coord=uv;box=cell;gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));}`;
  const pos=[],uv=[],boxes=[];
  for(const mesh of source.filter(o=>o.geometry!==ink)){
    const g=mesh.geometry;
    for(const i of g.index.array){
      pos.push(g.attributes.position.getX(i),g.attributes.position.getY(i),g.attributes.position.getZ(i));
      uv.push(g.attributes.uv.getX(i),g.attributes.uv.getY(i));boxes.push(...rect(mesh));
    }
  }
  function stack(glowing){
    const objects=source.filter(o=>o.geometry===ink && o.material.transparent===glowing);
    const count=objects.reduce((n,o)=>n+(o.count||1),0),cells=new Float32Array(count*4),data=new Float32Array(count*16);
    const singles=[];let i=0;
    for(const o of objects){
      const box=rect(o);
      if(o.isInstancedMesh){
        data.set(o.instanceMatrix.array,i*16);
        for(let j=0;j<o.count;j++)cells.set(box,i++*4);
      }else{
        // Negative height means this card already has its own model-view.
        // Match the reference order of operations at pixel boundaries.
        o.updateMatrix();singles.push([o,i*16]);cells.set(box,i*4);cells[i*4+3]*=-1;i++;
      }
    }
    return {count,cells,data,singles,material:objects[0].material};
  }
  return {page,source,fragment,cardVertex,hillVertex,pos,uv,boxes,stack};
};

// Control experiment: let Three.js do the same batched draws as raw WebGL.
window.NightStudio.batchCels = function batchCels(T,paper,ink,sign){
  const {page,source,fragment,cardVertex,hillVertex,pos,uv,boxes,stack}=NightStudio.packCels(paper,ink,sign);
  const map=new T.CanvasTexture(page);map.generateMipmaps=false;map.minFilter=map.magFilter=T.NearestFilter;
  function material(vertex,glow=false){
    return new T.ShaderMaterial({side:T.DoubleSide,transparent:glow,depthWrite:!glow,forceSinglePass:true,
      blending:glow?T.AdditiveBlending:T.NormalBlending,uniforms:{sheet:{value:map},glow:{value:0}},
      vertexShader:'attribute vec4 cell;'+vertex,fragmentShader:fragment});
  }
  // Keep source transforms for picking and animation, but do not submit their paints.
  for(const o of source)o.visible=false;
  const ridge=new T.BufferGeometry();
  for(const [name,list,n] of [['position',pos,3],['uv',uv,2],['cell',boxes,4]])ridge.setAttribute(name,new T.Float32BufferAttribute(list,n));
  paper.add(new T.Mesh(ridge,material(hillVertex)));
  const view=new T.Matrix4(),mv=new T.Matrix4();
  for(const glow of [false,true]){
    const {count,cells,data,singles,material:paint}=stack(glow);
    const g=ink.clone();g.setAttribute('cell',new T.InstancedBufferAttribute(cells,4));
    const group=new T.InstancedMesh(g,material(cardVertex,glow),count);
    group.frustumCulled=false;group.instanceMatrix.array.set(data);
    if(singles.length)group.instanceMatrix.setUsage(T.DynamicDrawUsage);
    if(glow)group.onBeforeRender=()=>{group.material.uniforms.glow.value=paint.opacity;};
    // Three uploads instance data when collecting the scene. The mesh's own
    // onBeforeRender is too late and would show the previous reflection pass.
    if(singles.length)paper.parent.onBeforeRender=(renderer,scene,camera)=>{
      view.multiplyMatrices(camera.matrixWorldInverse,paper.matrixWorld);
      for(const [mesh,offset] of singles)mv.multiplyMatrices(view,mesh.matrix).toArray(group.instanceMatrix.array,offset);
      group.instanceMatrix.needsUpdate=true;
    };
    paper.add(group);
  }
};
