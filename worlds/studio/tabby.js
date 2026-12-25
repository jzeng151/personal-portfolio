// Two cats, drawn with the same anatomy. The shop cat sits with its tail
// wrapped around its feet; the tabby in Wellspring picks its way over stone.
window.NightStudio.tabby = function tabby(T, seated, material) {
  'use strict';
  const {sin,cos,PI,abs,max}=Math;
  const {joint,loft,stroke,bead,finish}=NightStudio.tailor(T);
  const fur=seated?0xbc7350:0xce7137,shadow=seated?0x4b3030:0x7e3921,cream=0xffedcd,
    chin=0xfff3da,ink=0x301e2a,rose=0xb36551,gold=0xe9bb4c;
  const base=joint(null),back=joint(base,0,.24,0);
  const y=seated?.375:.318,z=seated?.095:.249;
  const head=joint(back,0,y,z),ears=[],lids=[],legs=[];
  // Round the pelvis, tuck the flank, widen at the ribs. The markings are
  // in the coat itself, so they flex with the shoulder rather than floating.
  const body=seated?[
    [.013,.012,.012,-.061],[.025,.094,.109,-.056],[.074,.116,.136,-.058],
    [.137,.099,.126,-.055],[.19,.076,.105,-.027],[.244,.07,.086,.008],
    [.29,.069,.073,.036],[.325,.054,.067,.057],[.374,.05,.054,.071],[.398,0,0,.083]
  ]:[
    [-.271,0,0,.242],[-.251,.052,.065,.249],[-.195,.081,.098,.244],[-.148,.074,.094,.243],
    [-.094,.067,.084,.25],[-.05,.07,.092,.245],[.021,.078,.104,.234],[.084,.081,.109,.229],
    [.136,.079,.106,.235],[.177,.068,.095,.25],[.211,.056,.073,.273],[.248,.046,.054,.301],[.276,0,0,.31]
  ];
  // Use closely spaced sections to paint broken mackerel stripes into the
  // flanks. The white bib and paws are a single sweep on the sitting cat.
  const coat=[body[0]];
  for(let i=1;i<body.length;i++){
    const steps=Math.ceil((body[i][0]-body[i-1][0])/.009);
    for(let j=1;j<=steps;j++)coat.push(body[i].map((v,k)=>T.MathUtils.lerp(body[i-1][k],v,j/steps)));
  }
  loft(back,fur,coat,28,(p,s,c,k,a)=>{
    const bib=seated?c>.72+.11*sin(p[1]*29)&&p[1]>.09:p[2]*2.4-c*.46>.57||c<-.66;
    const stripe=seated?cos(p[1]*84-2.8*c+.33*cos(6*a)):cos(p[2]*104+1.7*c+.46*sin(7*a)+.24*sin(k*.72));
    p[4]*=.86+.18*(seated?s:c)+.043*sin(a*4+k*.67);
    if(bib)p[3]=cream;
    else if(stripe>(seated?.62+c*.5:.61-c*.43)&&(seated?c<.42:c>-.42))p[3]=shadow;
  },!seated);
  // A fine collar under the jaw and a brass tag, rather than a raised ring.
  const throat=seated?.061:.207;
  loft(back,0x8e2831,[[y-.048,.059,.062,throat],[y-.034,.058,.063,throat]],18,p=>{p[1]-=.33*(p[2]-throat);});
  bead(back,gold,0,y-.076,throat+.065,.011,.012,.006);
  // Cheek tufts lead into the tapered muzzle; no separate ball for the snout.
  const shape=[[-.074,.004,.007,.025],[-.066,.038,.046,.018],[-.055,.068,.058,.015],
    [-.036,.084,.075,.012],[-.016,.089,.074,.004],[.006,.081,.074,0],[.025,.078,.072,-.003],
    [.042,.074,.064,-.006],[.058,.058,.052,-.009],[.07,.029,.033,-.01],[.074,0,0,-.012]];
  loft(head,fur,shape.map(([h,w,d,f])=>[y+h,w,d,z+f]),32,(p,s,c,k,a)=>{
    if(k===3||k===4)p[0]*=1+.067*cos(13*a);
    if(k<=2||c>.72&&abs(s)<.44-.07*(k-3))p[3]=chin;
    else if(k>6&&c>.16&&cos(22*a+1.2*k)>.32 || abs(s)>.79&&(k===4||k===6))p[3]=shadow;
    p[4]*=.8+.045*k;
  });
  for(const s of [-1,1]){
    const ear=joint(head,.057*s,y+.038,z-.01);ears.push(ear);
    loft(ear,shadow,[[y+.018,.044,.032,z-.011,.051*s],[y+.046,.038,.023,z-.007,.057*s],
      [y+.079,.025,.019,z-.018,.069*s],[y+.103,.011,.01,z-.025,.079*s],[y+.112,.001,.002,z-.026,.081*s]],14,
      (p,u,c,k)=>{if(c>.45&&k>0&&k<4)p[3]=c>.86?rose:0xf4b184;else if(k<3)p[3]=fur;});
    // Almond lids, gold-green irises, slit pupils and tiny reflected sky.
    const eye=joint(head,s*.036,y+.004,z+.066);lids.push(eye);
    function almond(dye,w,h,d){
      loft(eye,dye,[[-1,0],[-.57,.63],[0,1],[.53,.85],[1,0]].map(([v,r])=>[y+.004+h*v,w*r,.004*r,z+.067+d,s*.036]),12,
        p=>{const dx=p[0]*s-.036;p[1]+=dx*.25;p[2]-=dx*.53;});
    }
    almond(ink,.022,.014,.001);almond(0xc8bd63,.016,.0105,.003);almond(ink,.006,.01,.005);
    bead(eye,0xfff7da,s*.034,y+.009,z+.078,.0029,.0028,.0017);
    stroke(head,shadow,[[s*.043,y+.014,z+.063,.002],[s*.058,y+.013,z+.053,.004],[s*.074,y+.019,z+.029,.0005]]);
    stroke(head,ink,[[0,y-.034,z+.094,.0018],[s*.012,y-.042,z+.09,.0017],[s*.027,y-.038,z+.081,.0003]]);
    for(let j=0;j<3;j++)stroke(head,cream,[[s*.023,y-.029-j*.005,z+.083,.0014],
      [s*.077,y-.022-j*.011,z+.094,.00095],[s*(.131+.015*cos(j)),y-.028-j*.019,z+.069,.00015]],4);
  }
  loft(head,rose,[[y-.037,.001,.004,z+.091],[y-.023,.016,.009,z+.087],[y-.019,.011,.006,z+.086]],9);
  // Forelegs hinge at the wrist; hind legs have a raised hock and a long
  // foot. Each contour is continuous between its hip and its white toes.
  for(const side of [-1,1])for(const front of [false,true]){
    const x=(front?.044:.055)*side,b=front?(seated?.083:.146):(seated?-.043:-.191);
    const foot=joint(base,x,.025,b),wrist=joint(base,x,.075,b),knee=joint(base,x,.15,b);
    legs.push({foot,wrist,knee,front,side});
    const thick=front?.031:.051;
    const leg=[
      [0,.016,.026,b+.012,x,.57,foot],[.008,.024,.034,b+.012,x,.92],[.021,.022,.03,b+.006,x],
      [.032,.019,.021,b,x],[.05,.017,.018,b-.004,x,1,wrist],[.079,.018,.019,b-(front?.003:.015),x],
      [.104,.019,.021,b-(front?.008:.023),x],[.129,.022,.027,b-(front?.016:.013),x,.95,knee],
      [.167,thick,.036,b+(front?-.021:.021),x],[.212,thick+.004,.053,b+(front?-.012:.017),x,1,back],
      [.262,thick,.048,b,x],[.311,.016,.023,b,x],[.318,.002,.002,b,x]
    ];
    if(seated&&!front){
      loft(base,fur,[[.006,.025,.068,-.026,x],[.03,.058,.105,-.034,x],[.085,.057,.117,-.052,x],
        [.141,.054,.079,-.052,x],[.182,.032,.055,-.057,x],[.198,0,0,-.063,x]],16,(p,s,c,k)=>{if(k<2)p[3]=cream;});
    }else loft(foot,fur,leg,12,(p,s,c,k)=>{
      if(k<5+(side<0?1:0)||seated&&k>8&&c>.21)p[3]=cream;
      else if(k===7||k===9)p[4]*=.58;
      if(seated&&k>7){p[2]-=.021*(k-7);p[0]*=1-.075*(k-7);}
    });
  }
  // Ringed tail: each section inherits the previous bend, from root to tip.
  const tail=[],curve=seated?[[0,.058,-.146],[-.08,.05,-.174],[-.141,.038,-.123],[-.163,.033,-.056],[-.158,.03,.024],[-.12,.029,.087],[-.069,.029,.149],[.012,.031,.165],[.079,.026,.159]]:
    [[0,.26,-.206],[0,.272,-.276],[0,.28,-.344],[0,.303,-.41],[0,.337,-.471],[0,.383,-.522],[0,.43,-.553],[0,.472,-.549],[0,.494,-.519]];
  for(const p of curve)tail.push(joint(tail.at(-1)||base,...p));
  const arc=new T.CatmullRomCurve3(curve.map(p=>new T.Vector3(...p)));
  stroke(tail[0],fur,arc.getPoints(32).map((p,i)=>{
    const radius=(.026-i*.00031)*(i===32?.12:i===31?.83:1);
    return [p.x,p.y,p.z,radius,i>29?1.7:.72+.31*cos(i*1.12),tail[Math.round(i/4)]];
  }),12);
  const skin=finish(material);
  function pose(t){
    // A short patrol from the toy stall to the fountain, wholly on the
    // market side at the opening split. Moving the divider reveals history;
    // it never pushes the cat around the square.
    const u=t*2*PI/9+.33,x=-1.38+.74*sin(u),speed=cos(u),walk=Math.min(1,abs(speed)*2.6);
    const turn=T.MathUtils.smoothstep(speed,-.4,.4),stride=10.8*sin(u);
    if(!seated){
      base.position.set(x,0,2.29-.034*x*x);
      base.rotation.y=PI*(turn-.5)+.069*x;
      back.position.y=.24+.007*walk*cos(stride*2);
      back.rotation.y=.053*walk*sin(stride);
      for(const {foot,knee,wrist,side,front} of legs){
        const phase=stride+(side===-1?PI:0)+(front?0:1.32);
        const lift=.04*max(0,cos(phase))*walk;
        const dz=.108*walk*Math.sign(speed)*(lift>0?sin(phase):2/PI*Math.asin(sin(phase)));
        foot.position.z=foot.origin.z+dz;foot.position.y=foot.origin.y+lift;
        wrist.position.z=wrist.origin.z+dz*.81-.08*lift;wrist.position.y=wrist.origin.y+.77*lift;
        knee.position.z=knee.origin.z+dz*.5+(front?-.26:.33)*lift;knee.position.y=knee.origin.y+.38*lift;
      }
    }
    for(let i=0;i<tail.length;i++){
      const part=tail[i];
      part.rotation.y=seated?.028*sin(2.37*t-i*.65):.064*sin(2.2*t-.56*i);
      part.rotation.x=seated?i>5?.048*sin(2*t-i):0:.041*sin(t*1.51-.44*i);
    }
    head.rotation.set(.086*sin(t*1.37)+.016,.43*sin(t*1.1)+(seated?.28:.4*(1-walk)),.061*cos(t*1.8));
    ears[0].rotation.x=.56*max(0,cos(2.47*t))**24;
    ears[1].rotation.z=.27*max(0,sin(1.51*t))**10;
    for(const lid of lids)lid.scale.y=1-.95*max(0,cos(t*1.76-2.9))**80;
    skin.pose();
  }
  pose(0);return {mesh:skin.mesh,pose,base};
};
