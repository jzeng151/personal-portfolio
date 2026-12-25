// A small WebGL 2 backend for the animation garden. The model, lens, artwork,
// hit surfaces and clock are shared with the Three.js version; no Three draw
// calls, texture handles or internal renderer properties are used in this path.
window.NightStudio.cels = function makeCels(T,renderer,set) {
  'use strict';
  const {paper,ink,sign,cue,wind,water,vault,motes,shoreMesh,time}=set;
  const gl=renderer.getContext(),releases=[];
  const texture=gl.TEXTURE_2D,array=gl.ARRAY_BUFFER,framebuffer=gl.FRAMEBUFFER;
  const view=new T.Matrix4(),mv=new T.Matrix4(),flip=new T.Matrix4().makeScale(1,-1,1);
  let camera,mirror,print,signVersion=-1;
  // The host suspends other worlds during a visit. Reset once at each handoff,
  // not on each frame; in particular never leave a private VAO bound on exit.
  renderer.resetState();
  function dispose(){
    gl.bindVertexArray(null);gl.bindFramebuffer(framebuffer,null);gl.bindTexture(texture,null);
    gl.bindBuffer(array,null);gl.bindRenderbuffer(gl.RENDERBUFFER,null);gl.useProgram(null);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    while(releases.length)releases.pop()();
    renderer.resetState();
  }
  function own(kind){
    const resource=gl['create'+kind]();
    if(!resource)throw Error('Could not allocate '+kind);
    releases.push(()=>gl['delete'+kind](resource));
    return resource;
  }
  function program(vertex,fragment){
    const object=own('Program');
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);
      const header=type===gl.VERTEX_SHADER ? `
        #define varying out
        layout(location=0) in vec3 position;
        layout(location=1) in vec2 uv;
        layout(location=2) in vec3 color;
        layout(location=3) in mat4 instanceMatrix;
        layout(location=7) in vec4 cell;
        layout(location=8) in vec3 instanceColor;
        uniform mat4 projectionMatrix,modelViewMatrix,viewMatrix,modelMatrix;
      ` : `
        #define varying in
        #define texture2D texture
        out vec4 frag;
        #define gl_FragColor frag
      `;
      gl.shaderSource(shader,'#version 300 es\nprecision highp float;\nprecision highp int;\nuniform vec3 cameraPosition;\n'+header+source);
      gl.compileShader(shader);gl.attachShader(object,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(object);
    if(!gl.getProgramParameter(object,gl.LINK_STATUS))throw Error('Cel shader: '+gl.getProgramInfoLog(object));
    const u={};
    for(let i=0;i<gl.getProgramParameter(object,gl.ACTIVE_UNIFORMS);i++){
      const key=gl.getActiveUniform(object,i).name;u[key]=gl.getUniformLocation(object,key);
    }
    return {object,u};
  }
  function procedural(o){return program(o.material.vertexShader,o.material.fragmentShader);}
  function buffer(data,dynamic=false){
    const b=own('Buffer');gl.bindBuffer(array,b);gl.bufferData(array,data,dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);return b;
  }
  function upload(b,data){gl.bindBuffer(array,b);gl.bufferSubData(array,0,data);}
  function attribute(index,size,stride=0,offset=0,perCel=0){
    gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,size,gl.FLOAT,false,stride*4,offset*4);
    if(perCel)gl.vertexAttribDivisor(index,1);
  }
  function geometry(g){
    const vao=own('VertexArray');gl.bindVertexArray(vao);
    for(const [i,k] of ['position','uv','color'].entries()){
      const a=g.attributes[k];if(a){buffer(a.array);attribute(i,a.itemSize);}
    }
    if(g.index){
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,own('Buffer'));
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,g.index.array,gl.STATIC_DRAW);
    }
    return {vao,count:g.index?.count||g.attributes.position.count,
      type:g.index?(g.index.array instanceof Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT):0};
  }
  function matrices(data,dynamic){
    const b=buffer(data,dynamic);
    for(let i=0;i<4;i++)attribute(3+i,4,16,i*4,1);
    return b;
  }
  function image(source,filter=gl.NEAREST){
    const t=own('Texture');gl.bindTexture(texture,t);
    gl.texParameteri(texture,gl.TEXTURE_MIN_FILTER,filter);gl.texParameteri(texture,gl.TEXTURE_MAG_FILTER,filter);
    gl.texParameteri(texture,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(texture,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    if(source)gl.texImage2D(texture,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    return t;
  }
  function target(filter){return {tex:image(null,filter),depth:own('Renderbuffer'),frame:own('Framebuffer')};}
  function size(target,w,h){
    if(target.w===w && target.h===h)return;
    gl.bindTexture(texture,target.tex);gl.texImage2D(texture,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.bindFramebuffer(framebuffer,target.frame);gl.bindRenderbuffer(gl.RENDERBUFFER,target.depth);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
    gl.framebufferTexture2D(framebuffer,gl.COLOR_ATTACHMENT0,texture,target.tex,0);
    gl.framebufferRenderbuffer(framebuffer,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,target.depth);
    if(gl.checkFramebufferStatus(framebuffer)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Garden framebuffer unavailable');
    target.w=w;target.h=h;
  }

  function apply(pass,modelView){
    const {u,object}=pass;gl.useProgram(object);
    if(u.projectionMatrix)gl.uniformMatrix4fv(u.projectionMatrix,false,camera.projectionMatrix.elements);
    if(u.modelViewMatrix)gl.uniformMatrix4fv(u.modelViewMatrix,false,modelView.elements);
    if(u.viewMatrix)gl.uniformMatrix4fv(u.viewMatrix,false,camera.matrixWorldInverse.elements);
    if(u.cameraPosition)gl.uniform3f(u.cameraPosition,camera.position.x,camera.position.y,camera.position.z);
    if(u.time)gl.uniform1f(u.time,time.value);
  }
  function submit(g,instances){
    gl.bindVertexArray(g.vao);
    if(instances)gl.drawElementsInstanced(gl.TRIANGLES,g.count,g.type,0,instances);
    else if(g.type)gl.drawElements(gl.TRIANGLES,g.count,g.type,0);
    else gl.drawArrays(gl.TRIANGLES,0,g.count);
  }
  try{
    gl.activeTexture(gl.TEXTURE0);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.disable(gl.CULL_FACE);gl.disable(gl.SCISSOR_TEST);gl.depthFunc(gl.LEQUAL);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.clearColor(0,0,0,1);
    const sky=procedural(vault),skyGeo=geometry(vault.geometry),pool=procedural(water),quad=geometry(ink);
    const motesProgram=procedural(motes),lightGeo=geometry(ink);
    const poses=matrices(motes.instanceMatrix.array,true),colors=buffer(motes.instanceColor.array,true);
    attribute(8,3,0,0,1);
    const rocks=geometry(shoreMesh),solid=program(`out vec3 pigment;void main(){pigment=color;
      gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));}`,`in vec3 pigment;void main(){frag=vec4(pigment,1.);}`);
    const {page,cardVertex,hillVertex,fragment,pos,uv,boxes,stack}=NightStudio.packCels(paper,ink,sign);
    const atlas=image(page),cards=program(cardVertex,fragment),hills=program(hillVertex,fragment);
    const ridge={vao:own('VertexArray'),count:pos.length/3};gl.bindVertexArray(ridge.vao);
    buffer(new Float32Array(pos));attribute(0,3);buffer(new Float32Array(uv));attribute(1,2);
    buffer(new Float32Array(boxes));attribute(7,4);
    function batch(glowing){
      const {count,cells,data,singles,material}=stack(glowing),shape=geometry(ink);
      const transforms=matrices(data,!!singles.length);buffer(cells);attribute(7,4,0,0,1);
      return ()=>{
        if(singles.length){
          for(const [mesh,offset] of singles)mv.multiplyMatrices(view,mesh.matrix).toArray(data,offset);
          upload(transforms,data);
        }
        apply(cards,view);gl.uniform1f(cards.u.glow,glowing?material.opacity:0);
        gl.bindTexture(texture,atlas);submit(shape,count);
      };
    }
    const garden=batch(false),halos=batch(true);
    const flat=program(`out vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy*2.,0.,1.);}`,
      `in vec2 coord;uniform sampler2D sheet;void main(){frag=texture(sheet,coord);}`);
    const sprite=program(`out vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      `in vec2 coord;uniform sampler2D sheet;void main(){vec4 c=texture(sheet,coord);if(c.a<.5)discard;frag=c;}`);
    const drawing=sign.material.map,signTex=image(drawing.image);
    signVersion=drawing.version;mirror=target(gl.LINEAR);print=target();
    water.updateMatrix();sign.updateMatrix();paper.updateMatrixWorld(true);
    function drawSign(){
      apply(sprite,mv.multiplyMatrices(view,sign.matrix));gl.bindTexture(texture,signTex);submit(quad);
    }
    function layer(target,reflected){
      view.copy(camera.matrixWorldInverse);if(reflected)view.multiply(flip);
      gl.bindFramebuffer(framebuffer,target.frame);gl.viewport(0,0,target.w,target.h);
      gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.depthMask(false);apply(sky);
      gl.uniformMatrix4fv(sky.u.modelMatrix,false,reflected?flip.elements:paper.matrix.elements);submit(skyGeo);
      gl.depthMask(true);gl.bindTexture(texture,atlas);apply(hills,view);submit(ridge);
      garden();apply(solid,view);submit(rocks);
      if(reflected)drawSign();
      else{
        apply(pool);gl.uniformMatrix4fv(pool.u.modelMatrix,false,water.matrix.elements);
        gl.uniform2f(pool.u.grid,target.w,target.h);gl.bindTexture(texture,mirror.tex);submit(quad);
      }
      gl.depthMask(false);gl.enable(gl.BLEND);halos();apply(motesProgram,view);submit(lightGeo,motes.count);gl.disable(gl.BLEND);
    }
    function draw(lens,w,h,refresh){
      camera=lens;
      if(refresh){
        size(mirror,Math.ceil(w/2),Math.ceil(h/2));size(print,w,h);
        if(signVersion!==drawing.version){
          gl.bindTexture(texture,signTex);gl.texSubImage2D(texture,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,drawing.image);signVersion=drawing.version;
        }
        for(const {mesh} of wind)mesh.updateMatrix();cue.updateMatrix();
        upload(poses,motes.instanceMatrix.array);upload(colors,motes.instanceColor.array);
        layer(mirror,true);layer(print,false);
        gl.bindFramebuffer(framebuffer,null);gl.disable(gl.DEPTH_TEST);
      }
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
      apply(flat);gl.bindTexture(texture,print.tex);submit(quad);drawSign();
    }
    return {draw,dispose};
  }catch(error){dispose();throw error;}
};
