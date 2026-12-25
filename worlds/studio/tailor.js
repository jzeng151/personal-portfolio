// Loft a profile through a series of cross sections. Positions are in metres
// in the figure's rest pose. Adjacent sections can follow different joints.
// Skin into one reusable vertex buffer so WebGL 1 doesn't need bone textures.
window.NightStudio.tailor = function tailor(T) {
  'use strict';
  const root=new T.Object3D(),joints=[],positions=[],colors=[],indices=[],links=[];
  const {sin,cos,PI}=Math,color=new T.Color();
  function joint(parent,x=0,y=0,z=0){
    const link=new T.Object3D();
    link.origin=new T.Vector3(x,y,z);
    link.position.copy(link.origin);
    if(parent)link.position.sub(parent.origin);
    (parent||root).add(link);
    link.skin=new T.Matrix4();link.inverse=new T.Matrix4().makeTranslation(-x,-y,-z);
    joints.push(link);return link;
  }
  function row(link,n,sample,close=true){
    const start=positions.length/3;
    links.push([start*3,link.skin.elements]);
    for(let i=0;i<n;i++){
      const a=i*2*PI/n;
      const [x,y,z,dye,light=1]=sample(sin(a),cos(a),a,i);
      color.set(dye).multiplyScalar(light);
      positions.push(x,y,z);colors.push(color.r,color.g,color.b);
    }
    if(close)for(let i=0;i<n;i++){
      const a=start+i,b=start+(i+1)%n;
      indices.push(a-n,b-n,a,b-n,b,a);
    }
  }
  // Rings run up Y (or along Z for a back or a muzzle). A brush can
  // change both the silhouette and pigment, for folds, hairlines and fur.
  function loft(link,dye,rings,n=12,brush,alongZ=false){
    let last=link;
    rings.forEach(([y,rx,rz,z=0,x=0,light=1,bone],k)=>{
      if(bone)last=bone;
      row(last,n,(s,c,a,i)=>{
        const p=alongZ?[x+s*rx,z-c*rz,y,dye,light]:[x+s*rx,y,z+c*rz,dye,light];
        if(brush)brush(p,s,alongZ?-c:c,k,a,i);
        return p;
      },k>0);
    });
  }
  // Small curved strokes, with a continuous section frame around bends.
  function stroke(link,dye,path,n=6){
    const axis=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),a=new T.Vector3();
    path.forEach(([x,y,z,r,light=1,joint=link],k)=>{
      axis.fromArray(path[Math.min(path.length-1,k+1)]).sub(a.fromArray(path[Math.max(0,k-1)])).normalize();
      if(!k)u.set(Math.abs(axis.x)<.85?1:0,Math.abs(axis.x)<.85?0:1,0);
      v.crossVectors(u,axis).normalize();u.crossVectors(axis,v).normalize();
      row(joint,n,(s,c)=>[x+r*(u.x*s+v.x*c),y+r*(u.y*s+v.y*c),z+r*(u.z*s+v.z*c),dye,light],k>0);
    });
  }
  function bead(link,dye,x,y,z,w,h,d,n=8){
    loft(link,dye,[[-1,0],[-.71,.71],[0,1],[.71,.71],[1,0]].map(([a,r])=>[y+h*a,w*r,d*r,z,x,1+.22*a]),n);
  }
  function finish(material){
    const geo=new T.BufferGeometry();geo.setIndex(indices);
    const source=new Float32Array(positions);
    const pos=new T.BufferAttribute(source.slice(),3).setUsage(T.DynamicDrawUsage);
    geo.setAttribute('position',pos);geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    const norm=geo.attributes.normal.setUsage(T.DynamicDrawUsage),rest=norm.array.slice();
    const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;
    material.userData.flowing=true;
    function pose(){
      root.updateMatrixWorld();
      for(const j of joints)j.skin.multiplyMatrices(j.matrixWorld,j.inverse);
      const p=pos.array,n=norm.array;
      for(let k=0;k<links.length;k++){
        const m=links[k][1],stop=links[k+1]?.[0]??p.length;
        for(let i=links[k][0];i<stop;i+=3){
          const x=source[i],y=source[i+1],z=source[i+2],a=rest[i],b=rest[i+1],c=rest[i+2];
          p[i]=m[0]*x+m[4]*y+m[8]*z+m[12];p[i+1]=m[1]*x+m[5]*y+m[9]*z+m[13];p[i+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
          n[i]=m[0]*a+m[4]*b+m[8]*c;n[i+1]=m[1]*a+m[5]*b+m[9]*c;n[i+2]=m[2]*a+m[6]*b+m[10]*c;
        }
      }
      pos.needsUpdate=norm.needsUpdate=true;
    }
    pose();return {mesh,pose};
  }
  return {joint,loft,stroke,bead,finish};
};
