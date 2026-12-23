// The crossing. The keel rests on y=0; the near side of the skiff faces +Z.
(() => {
'use strict';
window.NightVisits.ferry = function ferry(T) {
  const boat=new T.Group(); boat.name='The night ferry';
  const {sin,cos,PI}=Math, mix=(a,b,t)=>a+(b-a)*t;
  const ring=(n,point)=>Array.from({length:n},(_,i)=>point(2*PI*i/n));
  const dye=(hex,k)=>new T.Color(hex).multiplyScalar(k);
  const matte=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const iron=new T.MeshLambertMaterial({color:0x221c18});
  const brass=new T.MeshLambertMaterial({color:0x845023});
  function mesh(name,geometry,material) {
    const m=new T.Mesh(geometry,material); m.name=name; boat.add(m); return m;
  }
  // Stitch successive cross sections. Each point carries its own stain or fabric shade.
  function loft(name,rows,material=matte) {
    const p=[], colors=[], indices=[], n=rows[0].length;
    rows.forEach((row,j)=>row.forEach(([x,y,z,tint],i)=>{
      p.push(x,y,z);
      const c=typeof tint==='number'?new T.Color(tint):tint;
      colors.push(c.r,c.g,c.b);
      if(!j) return;
      const a=(j-1)*n+i, b=(j-1)*n+(i+1)%n;
      indices.push(a,b,a+n,b,b+n,a+n);
    }));
    const g=new T.BufferGeometry(); g.setIndex(indices);
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3)); g.computeVertexNormals();
    return mesh(name,g,material);
  }
  function binding(name,points,r,material) {
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    mesh(name,new T.TubeGeometry(path,points.length*3,r,6),material);
  }

  // Keel x/y, rail x, near and far sheer heights, half beam. The high far
  // rail shows the inside of the prow above the nearer sweep of dark planks.
  const ribs=[
    [-49,29,-49,29,29,0], [-46.7,27.5,-45,28.85,28.85,.85],
    [-46,25.5,-43.6,27.8,27.8,1.1],[-46.4,20,-43.4,25,25,1.5], [-47,15,-43,22.2,22.4,2.2],
    [-46.3,10,-41,20,20.4,3], [-45.3,6,-38.6,17.6,18,4.5],
    [-44,3,-35,15.2,15.7,6.4], [-41,1,-30,13.4,13.8,7.9],
    [-38,0,-24,11.6,12,9.2], [-29,0,-18,10.7,11.2,10.2],
    [-16,0,-10,10.3,11.6,11], [0,0,0,9.9,12.6,11.2],
    [16,0,12,10.1,13.7,10.7], [29,0,22,10.6,14.6,9.4],
    [35,.6,30,11.4,15.15,7.8], [39.6,3,36,12.6,16.7,6],
    [43,7,40,14.2,18.5,4.5], [45.8,11.3,43.3,16.4,21,3.2],
    [47.9,16,45.6,19.7,23.7,2], [48.8,21,47.3,23.5,26.5,1.2],
    [49,29,49,29,29,0]
  ];
  for(const side of [1,-1]) {
    loft(side>0?'Clinker planking':'Inside the rising bow',ribs.map(([x,y,u,near,far,w])=>{
      const h=side>0?near:far, bow=Math.max(0,(u-21)/28);
      const at=(t,d,c)=>[mix(x,u,t),mix(y,h,t),side*d*w,c];
      const wood=dye(0x101923,.49+bow*2), lip=dye(0x687984,.15+bow*.6);
      const glint=dye(0xd7bb90,.02+Math.exp(-Math.pow((u-34)/11,2))*2.4);
      const oak=new T.Color(0x150e0b).lerp(new T.Color(0xe98117),bow);
      return [at(0,0,0x030506),at(0,.52,0x04070a),at(.32,.8,wood),
        at(.33,.83,0x05090d),at(.61,.93,wood),at(.62,.95,0x07090d),
        at(.9,.979,wood),at(.92,1,0x080a0f),at(.963,1,wood),
        at(.976,1,side>0?glint:lip),at(1,.98,side>0?glint:lip),
        at(1,.9,lip),at(.96,.88,oak),at(.55,.79,oak),
        at(.35,.69,0x160f0b),at(.22,0,0x070504)];
    }));
  }
  const timber=new T.MeshLambertMaterial({color:0x211713});
  for(const [x,y,length,width] of [[-26,10.2,4,14],[-4,11.5,21,18],[15,11.5,4,16],[27,11.4,4,13]]) {
    mesh('Oak thwart',new T.BoxGeometry(length,1,width),timber).position.set(x,y,0);
  }
  binding('Bow lashing',[[21,14,-9.4],[22,13.7,-6],[23,11.2,7.6],[24,10.8,9.3],[24.4,9.2,9.3]],.27,brass);

  // A planted stance under the windward, lifted edge of the cloak.
  for(const [x,z] of [[-10,-2],[.9,2]]) {
    loft('Leather boot',[[12,3,1.5,0],[12.5,3.2,1.7,0],[13.6,2.9,1.6,0],[14.4,1.8,1.5,-1],[18,1.7,1.6,-1]].map(
      ([y,w,d,lean])=>ring(12,a=>[x+lean+w*cos(a),y,z+d*sin(a),0x151110])));
  }
  // Carry each pleat from the gathered shoulder into a deeper, twisting fold at the hem.
  function mantle(name,sections) {
    loft(name,sections.map(([y,x,w,d,depth,edge=0,stitch=1])=>ring(48,a=>{
      const fold=cos(7*a+.048*y)+.45*sin(4*a-.07*y), r=1+depth*fold;
      const shade=.79+.34*fold+.7*Math.pow(Math.abs(cos(a)),8);
      return [x+w*r*cos(a),y+edge*(.42*fold-.6*cos(a)+.75*sin(2*a)),d*r*sin(a),dye(0x121923,shade*stitch)];
    })));
  }
  mantle('Inner robe',[[12,-4.2,7,3.2,.04],[19,-4.3,7.8,4,.06]]);
  mantle('Trailing wool',[[14.7,-5.1,10.9,6.1,.069,1,2.8],[15,-5.1,10.9,6.1,.069,1],[18,-5,10.4,6,.082,.67],
    [26,-4.8,9.2,5.7,.09],[35,-4.2,8.2,5.5,.084],[43,-3.8,7.4,5.8,.054],
    [48,-3.4,6.3,5.1,.043],[51,-2.7,4.4,3.4,.02],[53,-2,3,2.8,0]]);
  mantle('Folded shoulder cape',[[43,-3.65,7.58,6.1,.056,1.55,4],[43.4,-3.65,7.58,6.1,.056,1.55],
    [46,-3.7,7.1,6,.05,.8],[49.4,-3.25,6.3,5.1,.037],[51.8,-2.5,5.1,4.2,.03],[53.5,-1.7,3.5,3.6,.018,0,4]]);

  // The hood is swept forward, then turned in at the brow to leave a dark recess.
  loft('Deep cowl',[
    [-6.2,53,1.1,1.4,.4,0x1b2933],[-4,54,3.5,3.1,.64,0x131d29],
    [-3,55.2,4.9,3.7,.54,0x15212f],[-1.3,55.7,5.3,4,.2,0x101824],
    [.9,55.6,5.1,3.7,.48,0x1b2734],[2.3,55.7,4.2,3.1,.77,0x17212d],
    [3.05,56.1,2.6,2.6,1.23,0x405263],[2.85,56.1,2.35,2.35,1.23,0x100c0b],
    [1.7,56,1.8,2,.45,0x020305],[1.2,56,0,0,0,0x010103]
  ].map(([x,y,h,d,tilt,c])=>ring(24,a=>[
    x+tilt*cos(a)-.44*d*sin(a),y+h*cos(a),d*sin(a),dye(c,1+2*Math.max(0,cos(a))**12)
  ])));

  // Bent sleeve: the section rotates from the shoulder to the extended wrist.
  loft('Lantern sleeve',[[-.4,49,1.3,2.3,2.6,1.35],[.5,46,1.5,3.6,3,1.32],[1.6,42.5,2.6,3.4,3,1.19],
    [3.8,38.4,3,3.35,2.9,.85],[6.4,36.9,2.8,2.55,2.6,.39],
    [9,36,2.1,2.28,2.1,.24],[11.7,35.4,1.3,2,1.95,.09],
    [12,35.4,1.2,1.5,1.6,.09]].map(([x,y,z,w,d,t],i)=>ring(20,a=>{
      const r=1+.084*sin(5*a+i*.6);
      return [x+w*sin(t)*r*cos(a),y+w*cos(t)*r*cos(a),z+d*r*sin(a),i===6?0x332b27:0x141820];
    })));
  const glove=new T.MeshLambertMaterial({color:0x261811});
  function grip(x,y,z,w,h,d) {
    const hand=mesh('Gloved grip',new T.SphereGeometry(1,10,8),glove);
    hand.scale.set(w,h,d); hand.position.set(x,y,z);
  }
  grip(13.5,35.3,.73,2.6,1.17,1.26);
  for(let i=0;i<3;i++) grip(16.1,34.74+i*.57,.17,.94,.42,.83);
  grip(15.33,36.28,.74,1.07,.51,.78);
  binding('Lamp standard',[[16.6,12,-2.8],[16.3,27,-3.2],[16.2,33,-3.1],[16.1,35.7,-.7],[17.52,37.6,0],[17,35.25,0]],.55,iron);

  // A hot centre behind the dark cage; illumination stays local to the crossing.
  function lamp(name,profile,material) {
    loft(name,profile.map(([dy,r,c])=>ring(16,a=>[17+r*cos(a),30+dy,-r*sin(a),c])),material);
  }
  lamp('Amber glass',[[-3,1.8,0xff7706],[-2.35,2.19,0xffb718],[-.65,2.37,0xffff91],
    [.75,2.38,0xfffed1],[2.34,2.14,0xffc023],[3,1.8,0xff7806]],
    new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false}));
  lamp('Crimped lamp foot',[[-4.45,0,0x201511],[-3.5,2.5,0x43230c],[-3,2.6,0x9f5c1a],[-2.85,2.19,0xe39a29]]);
  lamp('Vented lamp cap',[[2.8,2.4,0xfca32d],[3.25,2.75,0x64330d],[4.1,1.18,0x281a12],[4.9,.83,0x634122],[5.36,0,0x321e11]]);
  for(const s of [-1,1]) binding('Lamp cage',[[17+s*2.13,27,.63],[17+s*2.39,30,.77],[17+s*2.13,33,.63]],.19,brass);
  const light=new T.PointLight(0xffac3d,460,46,2); light.position.set(17,30,0); boat.add(light);
  return boat;
};
})();
