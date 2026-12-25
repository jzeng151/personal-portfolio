// The abandoned square has no inhabitants, including their contact shadows.
window.NightStudio.square = function square(T, ash) {
  'use strict';
  if(ash || !NightStudio.tailor || !NightStudio.tabby || !NightStudio.folk)return;
  const cloth=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const cat=NightStudio.tabby(T,false,cloth);
  const people=NightStudio.folk(T,cloth);
  const bases=[cat.base,...people.feet];
  // Ground contact follows the actor rather than being baked into the plaza.
  const shadow=new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`varying vec2 st;void main(){st=uv-.5;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;void main(){float k=max(0.,1.-4.*dot(st,st));gl_FragColor=vec4(.017,.009,.04,.64*k*k);}`});
  const shade=new T.InstancedMesh(new T.PlaneGeometry(),shadow,bases.length);
  shade.frustumCulled=false;shade.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const meshes=[cat.mesh,shade,people.mesh];
  cat.mesh.receiveShadow=people.mesh.receiveShadow=true;
  const anchor=new T.Object3D();
  let previous;
  function pose(t){
    if(t===previous)return;
    previous=t;cat.pose(t);people.pose(t);
    bases.forEach((base,i)=>{
      anchor.position.set(base.position.x,.009,base.position.z);
      anchor.rotation.set(-Math.PI/2,base.rotation.y,0,'YXZ');
      anchor.scale.set(i?.95:.42,i?1.16:.97,1);anchor.updateMatrix();
      shade.setMatrixAt(i,anchor.matrix);
    });
    shade.instanceMatrix.needsUpdate=true;
  }
  pose(0);
  return {meshes,pose};
};
