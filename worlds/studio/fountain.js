// The market's lower bowl has broken down the middle. Its fluted back and
// a few lengths of the brass inlay still stand above the rubble.
window.NightStudio.fountain = function fountain(T){
  // The breach opens to the left, under the market half of the initial wipe.
  const seat={x:-.7,y:.535,z:.84,angle:1.06};
  const {sin,cos,PI}=Math,tau=2*PI;
  let seed=749;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const pick=a=>a[Math.floor(rand()*a.length)];
  const lime=[0x948780,0x786f6a,0xa19584,0x827876,0x726d70,0x8c8380];
  const blue=[0x68818a,0x687687,0x577181,0x647786],patina=0x48817b;
  const vertices=[],colors=[];
  const tint=new T.Color();
  function tri(a,b,c,col,k=1){
    vertices.push(...a,...b,...c);tint.setHex(col).multiplyScalar(k);
    for(let i=0;i<3;i++)colors.push(tint.r,tint.g,tint.b);
  }
  function quad(a,b,c,d,col,k=1){tri(a,b,c,col,k);tri(a,c,d,col,k);}
  // Join two unequal stone courses. The top bevel has a fresh, pale edge;
  // the dark fractured ends show where the neighbouring pieces fell out.
  function join(a,b,col,k){
    for(let j=0;j<a.length;j++){
      const n=(j+1)%a.length;
      quad(a[j],b[j],b[n],a[n],col,k*(.87+.23*rand()));
    }
  }
  function cap(ring,mid,col,k=1){
    ring.forEach((p,i)=>tri(p,ring[(i+1)%ring.length],mid,col,k));
  }
  function polar(a,y,r){return [sin(a)*r,y,cos(a)*r];}
  function band(a,b,r,y,h,col){
    const at=(angle,dy,dr)=>polar(angle,y+dy,r+dr);
    quad(at(a,0,0),at(b,0,0),at(b,h,0),at(a,h,0),col);
    quad(at(a,h,0),at(b,h,0),at(b,h,-.026),at(a,h,-.026),col,1.13);
  }
  function crack(at,x,y,dx,dy,n,width){
    for(let i=0;i<n;i++){
      const u=x+dx+(rand()-.5)*.085,v=y+dy;
      quad(at(x-width,y),at(u-width*.77,v),at(u+width*.77,v),at(x+width,y),0x201f26);
      if(i===2 && n>4)crack(at,u,v,-dx*.6-.026,dy*.6,3,width*.52);
      x=u;y=v;width*=.83;
    }
  }
  const step=tau/28;
  for(let j=1;j<=2;j++)for(let i=-14;i<14;i++){
    // A low breach in front of the fallen bowl, with scattered capstones.
    if(j===2 && (i>=-9&&i<=-1 || i===5 || i===7 || i===-13))continue;
    if(j===1 && (i===-2||i===-3||i===-7||i===7))continue;
    const a=step*(i+j*.5),base=.21*j,top=base+.211-rand()*.016;
    const r=j===2?1.833:1.782,inner=j===2?1.444:1.49,stone=pick(lime);
    const broken=j===2 && (i===0||i===-10||i===4) || j===1 && (i===-1||i===-4);
    const chip=broken?.42:.06+.19*rand();
    const outline=[[-.49,0],[.49-chip*.38,0],[.49,chip],[.49,.92],[.4,1],[-.49+chip,1],[-.49,1-chip],[-.49,.13]];
    const points=(inset,height)=>outline.map(([u,v])=>polar(a+step*u*(1-inset),height,r-(r-inner)*(inset*.5+(1-inset)*v)));
    const bottom=points(.018,base-.012),lip=points(0,top-.032),face=points(.097,top);
    for(let k=0;k<lip.length;k++){
      const drop=k<3&&broken?.08*rand():.016*rand();lip[k][1]-=drop;face[k][1]-=drop;
    }
    join(bottom,lip,stone,.88);join(lip,face,stone,1.45);cap(face,polar(a,top-.002,(inner+r)/2),stone);
    if(j===2 && !broken){
      band(a-.108,a+.107,1.844,.45,.028,rand()<.63?patina:0xb08b54);
      if(i%3)quad(polar(a,.56,1.84),polar(a+.022,.518,1.84),polar(a,.476,1.84),polar(a-.022,.518,1.84),patina);
    }
    if(!broken && i%3!==0){
      const at=(x,y)=>polar(a+x/r,y,r+.003);
      crack(at,-.07,top-.04,.018,-.031,5,.009);
      crack((x,z)=>polar(a+x/r,top+.003,r-z),-.07,.027,.016,.044,6,.008);
    }
  }
  // Torn flute ends, fractured neck and the crescent of the surviving lip.
  const facets=36;
  let prev;
  for(let i=0;i<facets;i++){
    const a=i*tau/facets,b=(i+1)*tau/facets;
    const shoulder=angle=>.92-.19*cos(angle)+.062*cos(5*angle)+.057*sin(8*angle);
    const at=(angle,h)=>polar(angle,h,.46-.257*(h-.5)+.021*cos(12*angle));
    const low=at(a,.47),next=at(b,.47),end=at(a,shoulder(a)),top=at(b,shoulder(b));
    quad(low,next,top,end,pick(blue));tri(end,top,[0,.9,0],pick(lime));
    if(i%7)band(a,b,.466,.503,.04,patina);
    if(i%5)band(a,b,.45,.608,.033,0x937941);
    if(i%3===0){
      const m=(a+b)*.5;
      tri(polar(m-.081,.69,.429),polar(m+.081,.69,.429),at(m,shoulder(m)-.018),patina);
    }
    if(i<6||i>20)continue;
    const height=t=>1.28+.11*sin(t)+.037*cos(t*4);
    const point=(angle,r,h)=>polar(angle,height(angle)+h,r);
    const profile=[[.095,-.24],[.33,-.22],[.56,-.138],[.82,.026],[.91,.134],[.89,.192],[.808,.126],[.74,.054],[.5,.013],[.094,-.046]];
    const slice=(angle,k)=>profile.map(([r,h])=>point(angle,r*(k===6||k===21?.79+.19*rand():1),h+.019*rand()));
    if(i===6)prev=slice(a,i);
    const curr=slice(b,i+1);
    for(let j=1;j<curr.length;j++)quad(prev[j-1],curr[j-1],curr[j],prev[j],j===4?patina:pick(blue));
    if(i===6)cap(prev,point(a,.46,-.08),0xb6a58c);
    if(i===20)cap(curr,point(b,.46,-.08),0xb6a58c);
    prev=curr;
  }
  // Flat split faces rather than whole pebbles. The slab under the toy has a
  // level contact patch so the back and its shadow meet the same surface.
  function slab(x,y,z,w,h,d,angle,col,flat=false){
    const outline=Array.from({length:9},(_,i)=>{
      const a=i*tau/9,r=.85+rand()*.22;
      return [w*r*cos(a),d*r*sin(a)];
    });
    const ring=(k,b)=>outline.map(([u,v])=>[x+k*(u*cos(angle)+v*sin(angle)),b,z+k*(v*cos(angle)-u*sin(angle))]);
    const bottom=ring(.84,y-h),edge=ring(1,y-h*.39),top=ring(flat?.83:.64,y);
    for(let j=0;j<top.length;j++){
      edge[j][1]-=rand()*h*.27;
      if(!flat)top[j][1]-=rand()*h*.28;
    }
    join(bottom,edge,col,.74);join(edge,top,col,1.1);cap(top,[x,y,z],col);
  }
  const along=seat.angle+PI/2;
  slab(seat.x,.375,seat.z,.84,.27,.61,along,0x655c56);
  slab(seat.x,seat.y,seat.z,.81,.205,.56,along,0xa09181,true);
  slab(.51,.55,.61,.43,.35,.42,-.55,0x71696b);
  slab(.67,.666,.64,.458,.22,.33,.44,0x697f87,true);
  slab(-.99,.397,.82,.28,.286,.37,-.47,0x988878,true);
  for(let i=0;i<100;i++){
    const a=tau*rand(),r=1.14+.23*rand(),x=r*sin(a),z=r*cos(a),k=.037+.116*rand();
    if(z>.41 && x<.25)continue;
    slab(x,.195+k*1.16,z,k*1.4,k*1.72,k*1.12,a,pick(lime));
  }
  for(let i=0;i<64;i++){
    const a=.27-rand()*1.06,r=1.61+rand()*.67,k=.018+.116*rand();
    slab(r*sin(a),k*.91,r*cos(a),k*1.32,k,k,rand()*tau,pick(i%3?lime:blue));
  }
  slab(-.02,.414,1.08,.365,.246,.31,-.22,0x685850);
  slab(-.018,.481,1.118,.28,.124,.235,-.17,0x998976,true);
  // Crumbled plaster and tile splinters break up the apron of the basin.
  for(let i=0;i<54;i++){
    const x=seat.x+(rand()-.5)*.81,z=seat.z+.12+rand()*.18,k=.007+rand()*.021;
    if(Math.hypot((x-seat.x)/.41,(z-seat.z)/.32)<1)slab(x,seat.y+k*.55,z,k,k*.87,k*.69,rand()*tau,pick(lime));
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=p=>{
    p.vertexShader='varying vec3 bed;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbed=position;');
    p.fragmentShader='varying vec3 bed;\n'+p.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 q=bed.xz+bed.y*vec2(.31,.98);
      float grit=fract(sin(dot(floor(q*219.),vec2(17.17,33.93)))*43758.);
      float stratum=sin(q.x*35.+q.y*21.+sin(q.x*13.)+sin(bed.y*22.));
      float stain=smoothstep(.28,.85,sin(14.*q.x)*sin(8.*q.y)+stratum*.38+grit*.19);
      diffuseColor.rgb*=.84+.23*grit+.065*stratum;
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.49,.68,.58),stain*.82);`);
  };
  const mesh=new T.Mesh(geo,material);mesh.castShadow=mesh.receiveShadow=true;mesh.name='Broken fountain';
  // Cast down onto the finished stone, not the bounding box of each chunk.
  // On the approach from the toymaker the cobbles themselves are at y=0.
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  function settle([x,z,...detail]){
    ray.ray.origin.set(x,2,z);
    const y=ray.intersectObject(mesh,false)[0]?.point.y || 0;
    return [x,y,z,...detail];
  }
  const ear=settle([-.095,1.18]);
  const tufts=[
    [-1.03,1.08,.069],[-1.25,.82,.066],[-.81,1.43,.042],[.10,1.24,.038],
    [.68,.678,.083],[.83,.663,.039],[-.521,1.51,.056],[-1.24,1.087,.069],
    [-1.84,1.37,.051],[-2.13,1.06,.092],[-2.28,1.14,.048],[-2.59,.87,.035],
    [-2.98,.86,.079],[-3.34,.53,.057],[-3.44,.56,.028],[-3.92,.662,.065],
    [-1.45,2.14,.057],[-.85,2.47,.071],[1.47,2.24,.057],[1.59,2.13,.044]
  ].map(settle);
  const patches=[[.567,.763,.097,-.49],[-.532,1.328,.054,-.52],[-.62,1.57,.092,.8],
    [-1.87,1.27,.097,.4],[-2.33,1.07,.113,-.45],[-3.11,.87,.078,.22],[-.71,2.5,.093,.65],
    [1.41,2.37,.077,-.76]].map(settle);
  return {mesh,seat,ear,tufts,patches};
};
