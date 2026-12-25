// The full-height windows occupy the front wall only. The side aisles are
// part of the room, with opaque returns all the way back behind the visitor.
window.NightStudio.highrise = function highrise(T,scene,{group,box,card,wire,put,pin,paint,print,matte,lit}){
  const room=group(scene,'Planning studio');
  const {sin,cos,abs,PI:pi}=Math,ink=0x192633,graphite=0x354451,alloy=0x9cabb2,porcelain=0xf4f2e9;
  const floor=-3.4,ceiling=9.5,centre=(floor+ceiling)/2,h=ceiling-floor;
  const metal=new T.MeshPhongMaterial({specular:0x8394a1,shininess:58});
  const brass=new T.MeshPhongMaterial({color:0xe4b37a,specular:0xffedbf,shininess:46});
  const panel=(x,y,z,w,height,d,color,mat=matte,...rotation)=>box(room,x,y,z,w,height,d,color,mat,...rotation);
  const rod=(a,b,r,col=ink,mat=metal)=>wire(room,a,b,r,col,mat);
  const cylinder=(x,y,z,r,height,col,mat=matte,...rotation)=>put(room,pin,mat,col,x,y,z,r,height,r,...rotation);
  let seed=191;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const glass=print(512,512,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,0);
    for(const [p,a] of [[0,.142],[.007,.06],[.019,.025],[.1,.011],[.81,.004],[.98,.027],[1,.19]])g.addColorStop(p,`rgba(187,225,242,${a})`);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    c.fillStyle='#e6faff06';c.beginPath();c.moveTo(0,15);c.lineTo(512,53);c.lineTo(512,64);c.lineTo(0,20);c.fill();
  },{transparent:true,depthWrite:false,side:T.DoubleSide});
  const half=16.25,front=-10.35,depth=32,mid=front+depth/2,opening=11.52;
  const bays=[-opening,-7.12,-2.94,3.62,7.71,opening];
  for(let i=0;i<bays.length;i++){
    const x=bays[i];
    panel(x,centre,front,.128,h,.275,ink,metal);
    panel(x,centre,front+.148,.076,h,.031,0x748898,metal);
    panel(x-.051,centre,front+.141,.012,h,.016,0xc2dbe6,lit);
    if(i)card(room,glass,(x+bays[i-1])/2,centre,front,x-bays[i-1],h);
  }
  // Flanking piers, dark reveals and a recessed perimeter grille, no blinds.
  const plaster=0xe4e0d7;
  for(const s of [-1,1]){
    panel(s*(half+.12),centre,mid,.25,h,depth,plaster);
    panel(s*(opening+half)/2,centre,front,half-opening,h,.48,plaster);
    panel(s*(opening+.075),centre,front+.21,.16,h,.61,graphite,metal);
    panel(s*(opening+.18),centre,front+.315,.06,h,.25,alloy,metal);
    for(const y of [floor+.084,ceiling-.084]){
      panel(s*half,y,mid,.079,.168,depth,graphite);
      panel(s*(opening+half)/2,y,front+.247,half-opening,.168,.076,graphite);
    }
  }
  panel(0,centre,front+depth,half*2,h,.26,plaster);
  for(let i=0;i<8;i++)panel(0,floor+.011,front+.21+.051*i,2*opening,.018,.027,graphite);
  for(const y of [floor+.08,ceiling-.08])panel(0,y,front,opening*2,.16,.29,graphite,metal);
  panel(0,ceiling+.12,mid,half*2,.24,depth,0xe8e8e1);
  for(const x of [-13.1,-7.25,-3.6,3.6,7.25,13.1]){
    panel(x,ceiling-.016,mid,.149,.033,depth,0x53606a);
    panel(x,ceiling-.035,mid,.092,.012,depth,0xf0f5f7,lit);
  }
  const tile=new T.MeshPhongMaterial({shininess:29,specular:0x2d3944,map:paint(1024,1024,(c,w,h)=>{
    c.fillStyle='#9fadb3';c.fillRect(0,0,w,h);
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      c.fillStyle=(i+j)%2?'#bfc5c1':'#bbc1bc';c.fillRect(i*w/8+1,j*h/8+1,w/8-1,h/8-1);
    }
    for(let i=0;i<30000;i++){
      c.fillStyle=i%3?'#82898d16':'#ffffff44';c.fillRect(rand()*w,rand()*h,rand()*2,rand()*2);
    }
    c.fillStyle='#23405e26';
    for(const x of bays){
      const u=(x+half)*w/(2*half),dx=w*.4;
      c.beginPath();c.moveTo(u-3,0);c.lineTo(u+3,0);c.lineTo(u+dx+4,h);c.lineTo(u+dx-4,h);c.fill();
    }
    for(const side of [0,w]){
      const fall=c.createLinearGradient(side,0,side===0?215:w-215,0);
      fall.addColorStop(0,'#24262f9e');fall.addColorStop(.57,'#23253343');fall.addColorStop(1,'#20202b00');
      c.fillStyle=fall;c.fillRect(0,0,w,h);
    }
    const shade=c.createRadialGradient(w*.51,h*.34,18,w*.51,h*.34,252);
    shade.addColorStop(0,'#162638b5');shade.addColorStop(.72,'#25344450');shade.addColorStop(1,'#26365300');
    c.fillStyle=shade;c.fillRect(0,0,w,h);
  })});
  panel(0,floor-.08,mid,half*2,.16,depth,0xffffff,tile);

  // Honed stone top on two recessed sleds; retain the exact model datum.
  const surface=new T.MeshPhongMaterial({shininess:35,specular:0x4c575c,map:paint(1024,512,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#f3eee3');g.addColorStop(.84,'#c5ced0');g.addColorStop(1,'#e4e4dc');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<23000;i++){
      c.fillStyle=i%3?'#837c7026':'#ffffff64';c.fillRect(rand()*w,rand()*h,rand()*2,rand()*1.6);
    }
  })});
  panel(0,-.244,0,13.26,.2,5.63,0xffffff,surface);
  panel(0,-.369,0,13.12,.054,5.48,ink,metal);
  panel(0,-.413,0,12.96,.042,5.35,alloy,metal);
  for(const side of [-1,1]){
    for(const z of [-1.94,1.94])panel(side*5.2,-1.88,z,.235,2.98,.21,ink,metal);
    panel(side*5.2,-3.337,0,.235,.126,4.14,graphite,metal);
    panel(side*5.2,-.536,0,.235,.23,4.14,graphite,metal);
  }
  const shade=print(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'#152536ce');g.addColorStop(.52,'#1e2b3973');g.addColorStop(1,'#17274400');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  },{transparent:true,depthWrite:false});
  function shadow(x,z,w,d,y=-.14){card(room,shade,x,y,z,w,d,0xffffff,-pi/2);}
  shadow(.08,.02,12.5,6.8);
  // Slim unlit task bar, paired hinges and a braided lead.
  const x=-5.51;
  shadow(x,-.68,2.09,1.83);cylinder(x,-.083,-.68,.56,.121,graphite,metal);
  cylinder(x,-.015,-.68,.525,.034,ink,metal);
  const foot=[x,0,-.68],hinge=[-5.91,1.73,-.77],neck=[-5.21,2.89,-.49];
  for(const [a,b] of [[foot,hinge],[hinge,neck]])rod(a,b,.049);
  for(const [u,v,w] of [foot,hinge,neck]){
    cylinder(u,v,w,.107,.179,ink,metal,pi/2);
    cylinder(u,v,w+.096,.067,.025,0xffffff,brass,pi/2);
    cylinder(u,v,w+.112,.024,.012,ink,metal,pi/2);
  }
  panel(-4.766,2.832,-.465,1.59,.107,.29,ink,metal,0,-.14,-.118);
  panel(-4.766,2.776,-.465,1.49,.02,.209,0x83929b,matte,0,-.14,-.118);
  const cord=t=>[x-.32-.26*sin(pi*t),-.13,-.99-1.79*t];
  for(let i=0;i<12;i++)rod(cord(i/12),cord((i+1)/12),.013);

  // An open plan set and a material sample fan stay outside the model's picks.
  const plan=print(384,512,(c,w,h)=>{
    c.fillStyle='#edf0ec';c.fillRect(0,0,w,h);c.strokeStyle='#677d85';c.lineWidth=2;
    c.strokeRect(15,16,w-30,h-32);c.fillStyle='#263c4b';c.font='bold 22px Arial';c.fillText('BUSHWICK   /   01',32,54);
    for(let i=0;i<4;i++)for(let j=0;j<6;j++){
      const x=32+i*83,y=87+j*56;c.strokeRect(x,y,69,45);
      for(let n=0;n<3;n++){c.fillStyle=['#c4cdd0','#b1c1c7','#d6dcdd'][n];c.fillRect(x+4+21*n,y+4,17,24+rand()*13);}
    }
    c.strokeStyle='#d45730';c.lineWidth=6;c.beginPath();c.moveTo(192,74);c.lineTo(192,361);c.lineTo(24,361);c.stroke();
    for(let i=0;i<5;i++){c.fillStyle='#53717b';c.fillRect(33,443+i*8,75+100*rand(),3);}
    c.strokeStyle='#283749';c.lineWidth=1;c.strokeRect(247,442,92,37);
  });
  const swatches=[0x344352,0xb6bfbd,0xf7ecdc,0x1c7c83,0xe1825c];
  for(const s of [-1,1]){
    shadow(s*5.52,1.2,2.53,3.43);
    panel(s*5.54,-.118,1.21,1.68,.047,2.32,s<0?graphite:0x1b4555,matte,0,-s*.103);
    card(room,plan,s*5.54,-.088,1.21,1.58,2.18,0xffffff,-pi/2,-s*.103);
  }
  for(let i=0;i<5;i++){
    const a=.18*i-.19;
    panel(5.03+.58*cos(a),-.065+.029*i,1.58-.58*sin(a),1.45,.028,.318,swatches[i],matte,0,a);
  }
  cylinder(5.03,.012,1.58,.036,.181,0xffffff,brass);
  rod([-5.89,-.046,.65],[-5.29,-.046,2.11],.035);rod([-5.29,-.046,2.11],[-5.248,-.046,2.213],.029,0xffffff,brass);
  // Split-leaf plant: a few stems, each leaf folded around its own midrib.
  const potX=5.64,potZ=-.91;
  shadow(potX,potZ,2,1.82);cylinder(potX,.302,potZ,.471,.888,porcelain);
  cylinder(potX,.75,potZ,.473,.046,alloy,metal);cylinder(potX,.777,potZ,.431,.013,0x352921);
  for(let i=0;i<24;i++){
    const a=i*pi/12;
    panel(potX+sin(a)*.47,.314,potZ+cos(a)*.47,.028,.824,.022,0xe1e5df,matte,0,a);
  }
  const foliage=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  const positions=[],pigments=[];
  for(let i=0;i<11;i++){
    const a=i*2.399,r=.2+rand()*.44,y=1.26+rand()*1.33,span=.54+.6*rand();
    const at=(u,v)=>{
      const d=r+span*u,side=v*sin(pi*u)**.72*.238;
      return [potX+d*cos(a)-side*sin(a),y+.35*sin(pi*u)+(.5-r)*2.8*u-.67*side*side-abs(v)*.061*sin(pi*u),potZ+d*sin(a)+side*cos(a)];
    };
    rod([potX+.15*cos(a),.78,potZ+.15*sin(a)],at(0,0),.017,0x4c7053,matte);
    for(let j=0;j<13;j++)for(const s of [-1,1]){
      const u=j/13,v=(j+1)/13,tone=new T.Color(s>0?0x23694e:0x458357).multiplyScalar(.78+.34*rand());
      const edge=at(u+.001,s),tip=at(v-.001,s);
      positions.push(...at(u,0),...edge,...tip,...at(u,0),...tip,...at(v,0));
      for(let k=0;k<6;k++)pigments.push(tone.r,tone.g,tone.b);
    }
  }
  const leaves=new T.BufferGeometry();
  leaves.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  leaves.setAttribute('color',new T.Float32BufferAttribute(pigments,3));leaves.computeVertexNormals();
  room.add(new T.Mesh(leaves,foliage));

  // Behind each aisle: architectural flat files and pin-up space. Front
  // pilasters carry oak fins so the window has a visible end even head-on.
  const oak=new T.MeshLambertMaterial({map:paint(256,512,(c,w,h)=>{
    c.fillStyle='#bc8e69';c.fillRect(0,0,w,h);
    for(let i=0;i<2700;i++){
      c.fillStyle=i%3?'#52291b16':'#ffeabe36';
      c.fillRect(rand()*w,rand()*h,rand()*1.8,12+rand()*135);
    }
  })});
  const returnWall=print(1024,512,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,0);
    for(const [p,color] of [[0,'#746456'],[.035,'#b5a390'],[.14,'#efe9dc'],[.54,'#ddd7cd'],[1,'#aaa397']])g.addColorStop(p,color);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<10;i++){
      c.fillStyle='#39302b31';c.fillRect(i*w/10,0,2,h);
      c.fillStyle='#ffffff57';c.fillRect(i*w/10+2,0,1,h);
    }
    const v=c.createLinearGradient(0,0,0,h);
    for(const [p,color] of [[0,'#23222a73'],[.11,'#211c2200'],[.46,'#211c2200'],[.78,'#14162257'],[1,'#1416228a']])v.addColorStop(p,color);
    c.fillStyle=v;c.fillRect(0,0,w,h);
  });
  const palette=[0x224859,0x435462,0xdf7341,0xf3e4cf,0x99604c,0x477975];
  for(const s of [-1,1]){
    const u=s*(half+opening)/2;
    panel(u,centre,front+.25,half-opening-.27,h-.19,.095,0x422e24);
    for(let i=0;i<7;i++){
      const x=s*(opening+.57+i*.637);
      panel(x,centre,front+.39,.613,h-.19,.221,i%4===1?0xf7e6d4:0xfff8ed,oak);
      panel(x-.299,centre,front+.506,.014,h-.19,.009,0xe9c69c);
    }
    card(room,returnWall,s*(half-.05),centre,mid,depth,h-.26,s>0?0xfff8ee:0xe2e6ed,0,-s*pi/2);
    // Low continuous cabinets and recessed pulls. Clear walking space
    // between the drawing table and these cabinets is wider than a doorway.
    const cabinet=(off,y,z,w,height,d,col,mat=matte)=>panel(s*(half-off),y,z,w,height,d,col,mat);
    const run=1.3;
    cabinet(1.02,-3.214,run,1.73,.36,18.1,graphite);
    cabinet(1.13,-1.78,run,2.08,2.52,18.44,ink);
    cabinet(1.18,-.444,run,2.26,.15,18.59,0xedeae4);
    for(let j=0;j<6;j++){
      const z=run+(j-2.5)*3.065;
      for(let i=0;i<4;i++){
        const y=-2.72+i*.625;
        cabinet(2.2,y,z,.102,.598,3.03,0xf6eada,oak);
        cabinet(2.256,y+.217,z,.024,.06,1.04,ink);
        cabinet(2.274,y+.19,z,.05,.017,1.07,alloy,metal);
      }
    }
    // Layout folios, sample boxes and rolls at either end of the counter.
    for(const z of [-6.85,6.74]){
      shadow(s*(half-1.28),z,3.11,4.57,-.365);
      for(let j=0;j<8;j++){
        const y=1+rand()*.57,at=z+j*.187;
        cabinet(1.09,y/2-.367,at,1.18,y,.173,palette[(j+(s>0?2:0))%6]);
        cabinet(1.686,y*.72-.37,at,.018,.245,.111,porcelain);
        cabinet(1.689,-.19,at,.02,.032,.17,0xd2ab6e);
      }
      for(let j=0;j<3;j++)cabinet(1.27,-.269+j*.193,z+2.39,1.59,.191,1.81,palette[(j+3)%6]);
    }
    // Two real objects either side of the glass anchor the scale of the room.
    shadow(u,front+1.43,5.05,4.22,floor+.023);
    panel(u,-1.96,front+1.22,3.53,2.52,1.77,graphite);
    panel(u,-3.245,front+1.22,3.12,.31,1.45,ink);
    panel(u,-.653,front+1.22,3.61,.106,1.86,0xdfd9cc);
    for(const dx of [-.88,.88]){
      panel(u+dx,-1.96,front+2.124,1.741,2.46,.046,0x455360);
      panel(u+dx,-.883,front+2.16,1.53,.035,.04,alloy,metal);
    }
    for(let j=0;j<3;j++)panel(u-.46*s,-.498+j*.209,front+1.27,1.79,.198,1.08,palette[j+1],matte,0,s*(j-1)*.117);
    cylinder(u+.96*s,-.018,front+1.35,.319,1.154,0x2c4443);
    for(let j=0;j<5;j++){
      const a=pi*2*j/5,dx=u+.96*s+.18*cos(a),dz=front+1.35+.18*sin(a),y=1.04+rand()*.79;
      cylinder(dx,y*.5+.19,dz,.082,y+.38,porcelain);
      cylinder(dx,y+.385,dz,.056,.018,ink);
    }
  }
  // Two-colour festival proofs on the long wall. Drawn on paper, not a
  // second window or a photograph of a different skyline.
  for(let i=0;i<3;i++){
    const poster=print(384,512,(c,w,h)=>{
      const [page,base,accent]=[['#e8dfcb','#143e46','#ed6d44'],['#d36538','#2b2934','#f4dfad'],['#1f494a','#f4dfad','#cf7041']][i];
      c.fillStyle=page;c.fillRect(0,0,w,h);c.fillStyle=base;
      c.font='bold 18px Arial';c.fillText('B U S H W I C K',23,38);
      c.font='bold 62px Arial';c.fillText(['BLOCK','PARTY','LIVE'][i],22,103);
      c.beginPath();c.rect(22,127,340,324);c.clip();
      for(let j=0;j<17;j++){
        c.beginPath();c.arc([201,56,297][i],i===1?158:414,310-j*17,0,2*pi);
        c.fillStyle=j%2?page:base;c.fill();
      }
      c.fillStyle=accent;c.beginPath();c.arc([296,234,83][i],194+i*73,67,0,2*pi);c.fill();
    });
    const z=-3.81+i*3.99;
    panel(half-.16,3.16,z,.172,4.77,3.63,ink);
    panel(half-.255,3.16,z,.034,4.61,3.48,porcelain);
    card(room,poster,half-.281,3.16,z,3.22,4.32,0xffffff,0,-pi/2);
  }
  panel(-half+.146,3.12,0,.177,4.95,11.66,0x313e44);
  panel(-half+.246,3.12,0,.068,4.77,11.48,0x656b67);
  // One print for the whole pinboard. Follow the site plan with a stage
  // elevation, load-in schedule, seating diagram and the running order.
  const proofs=print(1600,480,(c,w,h)=>{
    c.fillStyle='#656b67';c.fillRect(0,0,w,h);
    for(let j=0;j<5;j++){
      c.save();c.translate(160+j*320,240-22*sin(j*3.73));c.rotate(.035*cos(j*5));c.translate(-139,-198);
      c.fillStyle='#454c48';c.fillRect(5,7,278,396);
      if(!j)c.drawImage(plan.map.image,0,0,278,396);
      else{
        const ink=j%2?'#edeee3':'#344754';
        c.fillStyle=j%2?'#315269':'#e8e4da';c.fillRect(0,0,278,396);
        c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(11,11,256,374);
        c.fillStyle=ink;c.font='bold 17px Arial';c.fillText(['','02  /  STAGE','03  /  LOAD IN','04  /  SEATING','05  /  LINEUP'][j],24,40);
        if(j%2){
          for(let i=0;i<7;i++){
            c.beginPath();c.arc(139,222,110-i*11,pi,2*pi);c.stroke();
            if(j===3)for(let k=0;k<11;k++)c.strokeRect(30+k*20,231+i*15,13,9);
          }
          c.fillRect(24,219,230,6);if(j===1)c.strokeRect(37,225,204,21);
        }else for(let i=0;i<14;i++){
          const y=64+i*21;c.fillStyle=i%4?'#61818a':'#c86741';
          c.fillRect(24,y,32,8);c.fillRect(68+(j===2?i*7:0),y,38+rand()*65,8);
          c.fillStyle=ink;c.fillRect(24,y+13,228,1);
        }
        c.fillRect(24,360,70,4);c.fillRect(187,360,65,4);
      }
      c.restore();
    }
  });
  card(room,proofs,-half+.291,3.21,0,10.75,3.3,0xffffff,0,pi/2);
  for(let j=0;j<5;j++){
    const z=(j-2)*2.15,y=3.21+sin(j*3.73)*.16;
    cylinder(-half+.32,y+1.28,z,.052,.072,palette[j],matte,0,0,pi/2);
    for(let i=0;i<4;i++)panel(-half+.313,1.21,z-.71+i*.48,.035,.34,.418,palette[(i+j)%6]);
  }
};
