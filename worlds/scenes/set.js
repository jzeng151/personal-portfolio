// A digital set is built along rays from the illustration's original lens.
// d = 1 is one focal length away. The drawing supplies albedo and baked light;
// the new camera is free to truck across the set within its painted margins.
window.NightVisits.makeSet = function makeSet(T,scene,{world,images,aspect}) {
  const focal=700, unit=.01;
  const at=(x,y,d=1,out=new T.Vector3())=>out.set(x-512,288-y,-focal).multiplyScalar(d*unit);
  const targets=[], animation=[];
  let seed=15883;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function model(o,x,y,d,scale=1) {
    o.position.copy(at(x,y,d));o.scale.setScalar(d*unit*scale);scene.add(o);return o;
  }
  function texture(img) {
    const map=new T.Texture(img);map.needsUpdate=true;
    map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
    return map;
  }
  function lights(sky,ground,key,power=2,ambient=1.1) {
    const sun=new T.DirectionalLight(key,power);sun.position.set(4,6,-3);
    scene.add(sun,new T.HemisphereLight(sky,ground,ambient));
  }
  const time={value:0}, choice={value:0}, day={value:0};
  // Construct the permanent architecture and terrain as a continuous surface.
  // Project in the fragment shader so even a steep wall keeps straight edges.
  function surface(depth,shade='',effect='',extra={}) {
    const geo=new T.PlaneGeometry(1,1,192,108), a=geo.attributes.position;
    for(let i=0;i<a.count;i++) {
      const x=512+a.getX(i)*1120,y=288-a.getY(i)*640;
      const v=at(x,y,depth(x,y)); a.setXYZ(i,v.x,v.y,v.z);
    }
    const mat=new T.ShaderMaterial({
      uniforms:{painting:{value:texture(images.image)},time,choice,day,...extra},
      vertexShader:`varying vec3 point;
        void main(){point=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec3 point;
        uniform sampler2D painting;
        uniform float time,choice,day;
        vec2 film(vec2 p){return vec2(p.x/1024.,1.-p.y/576.);}
        float spot(vec2 delta,vec2 size){vec2 q=delta/size;return exp(-dot(q,q));}
        ${effect}
        void main(){
          vec2 p=vec2(512.,288.)+vec2(point.x,-point.y)*700./-point.z;
          vec3 color=texture2D(painting,film(p)).rgb;
          ${shade}
          gl_FragColor=vec4(color,1.);
        }`,
    });
    const ground=new T.Mesh(geo,mat);scene.add(ground);return ground;
  }
  // The ray lands on the painted face, not on an invisible HTML rectangle.
  function pickArea(mesh,area=()=>world.hit) {
    targets.push(ray=>{
      const point=ray.intersectObject(mesh,false)[0]?.point;
      if (!point) return false;
      const [x,y,w,h]=area();
      return Math.abs(512-point.x*focal/point.z-x)<w/2 && Math.abs(288+point.y*focal/point.z-y)<h/2;
    });
  }
  function pickModel(root) {targets.push(ray=>ray.intersectObject(root,true).length>0);}
  let halo;
  function glow(x,y,d,size,color,opacity) {
    if (!halo) {
      const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
      const ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);
      for (const [t,a] of [[0,1],[.09,.63],[.29,.28],[.62,.073],[1,0]]) grad.addColorStop(t,`rgba(255,255,255,${a})`);
      ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);halo=new T.CanvasTexture(canvas);
    }
    const sprite=new T.Sprite(new T.SpriteMaterial({map:halo,color,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
    return model(sprite,x,y,d,size);
  }
  function finish() {
    let focus, lastTime;
    return {
      anchors:{},pick:ray=>targets.some(check=>check(ray)),
      frame(camera,yaw,tilt) {
        const {left,top,w,h,pitch}=Nightfall.gate(world,aspect,yaw,tilt,focus);
        const dx=26*yaw/.43, dy=8*pitch/.15;
        camera.fov=2*Math.atan(288/focal)*180/Math.PI;
        camera.position.set(dx*unit,dy*unit,0);camera.rotation.set(0,0,0);
        camera.setViewOffset(1024,576,left-dx*.61,top+dy*.61,w,h);
        camera.updateMatrixWorld();
      },
      update(t,s) {
        // Only change framing for an encounter, never for supporting notes.
        const dt=lastTime===undefined || !s.motion ? Infinity : t-lastTime;
        lastTime=t;
        const target=Nightfall.subject(world);
        focus=T.MathUtils.lerp(focus??target,target,1-Math.exp(-dt*8));
        time.value=t;choice.value=T.MathUtils.lerp(choice.value,s.step,1-Math.exp(-dt*4));
        day.value=T.MathUtils.lerp(day.value,Number(s.sunrise),1-Math.exp(-dt*2.1));
        for(const fn of animation) fn(t,s,choice.value);
      },
    };
  }
  return {at,model,lights,surface,texture,glow,animation,pickModel,pickArea,finish,random};
};
