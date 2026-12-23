// Surveyor 07, viewed from the dry side of the observation port.
// The visitor can lean past the flight deck. Nothing here is camera-mounted.
(window.NightStudio ||= {}).orbit = function orbit(T,scene,ctx,base) {
  'use strict';
  // The original orbit owns Earth, weather, picking and controls. Supply the
  // cabin before construction so it never builds a second set of fittings.
  const bay=new T.Group();
  const place=base({cabin:bay,twinkle:true});
  const day={value:0};
  const earth=scene.getObjectByName('Earth');
  const low=window.NightQuality?.low;
  const pi=Math.PI, sides=[-1,1], a=ctx.aspect, p=T.MathUtils.clamp((1.22-a)/.76,0,1);
  const w=.81*a, h=.674-.061*p, cy=.076+.016*p, scale=Math.min(1,Math.max(.55,a));
  let seed=1703;
  const rand=()=>((seed=Math.imul(seed,48271)>>>0)/4294967296);

  // Each station of a machined section carries its own finish: linear albedo,
  // roughness, metallic fraction, cavity visibility, self illumination.
  function finish(hex,rough=.45,metal=.1,ao=1,emit=0) {
    return [...new T.Color(hex).toArray(),rough,metal,ao,emit];
  }
  const alloy=finish(0xb2b9bd,.28,.77), edge=finish(0xdee0dc,.2,.88),
    blued=finish(0x56616d,.32,.69), dark=finish(0x2a343e,.36,.56),
    recess=finish(0x0c1117,.74,.08,.31), rubber=finish(0x15181d,.65,.04,.8),
    paint=finish(0x99a2a6,.49), ceramic=finish(0xc0bfb7,.46),
    shell=finish(0x485562,.49), panel=finish(0x34404c,.48), graphite=finish(0x212932,.57),
    amber=finish(0xd4a25e,.29,.68), red=finish(0xe65a23,.36),
    lamp=finish(0xffcd80,.3,.1,1,3.6), mint=finish(0x9cf6e7,.3,.1,1,1.8),
    honey=finish(0xffb74c,.3,.1,1,1.9);

  // Bake all static parts into one indexed mesh. Hard edges split at a change
  // of machining angle; the corner arcs keep a continuous highlight.
  const pos=[],norm=[],rgb=[],params=[],uv=[],idx=[];
  function vertex(x,y,z,nx,ny,nz,f,u=-1,v=-1) {
    pos.push(x,y,z);norm.push(nx,ny,nz);rgb.push(f[0],f[1],f[2]);
    params.push(f[3],f[4],f[5],f[6]);uv.push(u,v);
  }
  function bridge(i,j,n,flip) {
    for(let k=0;k<n;k++) {
      const m=(k+1)%n;
      if(flip) idx.push(i+k,j+k,i+m,i+m,j+k,j+m);
      else idx.push(i+k,i+m,j+k,i+m,j+m,j+k);
    }
  }
  const loops=new Map();
  // Positive resolution: filleted rectangle. Negative: circular or hexagonal.
  function loop(res) {
    if(!loops.has(res)) {
      const list=[];
      for(let c=0;c<(res>0?4:1);c++) for(let i=0;i<=(res>0?res:-res-1);i++) {
        const angle=res>0?(c+i/res)*pi/2:-2*pi*i/res;
        list.push([c===0||c===3?1:-1,c<2?1:-1,Math.cos(angle),Math.sin(angle)]);
      }
      loops.set(res,list);
    }
    return loops.get(res);
  }
  // Profiles run from the opening outwards, or the back of a part to its cap.
  function section(x,y,bx,by,profile,res=3,cap=false,angle=0) {
    const points=loop(res),n=points.length,co=Math.cos(angle),si=Math.sin(angle);
    function ring(r,z,radial,axial,f) {
      for(const [sx,sy,u,v] of points) {
        const dx=sx*bx+r*u,dy=sy*by+r*v;
        vertex(x+co*dx-si*dy,y+si*dx+co*dy,z,radial*(u*co-v*si),radial*(v*co+u*si),axial,f);
      }
    }
    for(let k=1;k<profile.length;k++) {
      const [r0,z0]=profile[k-1],[r,z,f]=profile[k];
      const q=(cap?1:-1)/Math.hypot(r-r0,z-z0);
      const start=pos.length/3;
      ring(r0,z0,(z-z0)*q,(r0-r)*q,f);ring(r,z,(z-z0)*q,(r0-r)*q,f);
      bridge(start,start+n,n,!cap);
    }
    if(cap) {
      const [r,z,f]=profile[profile.length-1],start=pos.length/3;
      ring(r,z,0,1,f);
      for(let k=1;k<n-1;k++)idx.push(start,start+k,start+k+1);
    }
  }
  // z denotes the front face, not the centre. Countersinks and backplates
  // therefore stay registered when changing the panel thickness.
  function box(x,y,z,width,height,depth,f,r=.012,bevel=.004,angle=0) {
    r=Math.min(r,width*.49,height*.49);
    const b=Math.min(bevel,r*.8,depth*.75);
    section(x,y,width/2-r,height/2-r,[[r,z-depth],[r,z-b,f],[r-b,z,f]],r>.014?5:r>.005?3:1,true,angle);
  }
  function cap(x,y,z,r,d,f,n=16,b=r*.11) {
    section(x,y,0,0,[[r,z-d],[r,z-b,f],[r-b,z,f]],-n,true);
  }
  function bolt(x,y,z,r=.011) {
    section(x,y,0,0,[[1.4*r,z-.001],[1.3*r,z+.002,dark],[r,z+.002,recess],
      [r,z+r*.55,blued],[.83*r,z+r*.74,alloy],[.53*r,z+r*.74,alloy]],-12,true);
    cap(x,y,z+.76*r,r*.48,.002,recess,6,r*.065);
  }
  function pipe(points,radius,f,count=24,sides=10) {
    const line=new T.CatmullRomCurve3(points.map(t=>new T.Vector3(...t)));
    const tube=new T.TubeGeometry(line,count,radius,sides,false),start=pos.length/3;
    const {position:m,normal:n}=tube.attributes;
    for(let i=0;i<m.count;i++)vertex(m.getX(i),m.getY(i),m.getZ(i),n.getX(i),n.getY(i),n.getZ(i),f);
    for(const i of tube.index.array)idx.push(start+i);
    tube.dispose();
  }

  // Deep return, laminated glass seats, black silicone, silver compression
  // ring and an enamelled outer flange. Wrap the pressure hull well past the
  // ends of the camera sweep, including the low corner at the console stop.
  const cr=Math.min(.323,w*.56,h*.53);
  const rim=[[-.005,-.135],[0,-.112,blued],[0,-.093,edge],[.004,-.088,dark],
    [.012,-.083,rubber],[.014,-.068,rubber],[.017,-.064,blued],
    [.022,-.064,alloy],[.024,-.069,recess],[.027,-.069,recess],[.029,-.05,blued],
    [.034,-.042,edge],[.041,-.04,alloy],[.044,-.045,dark],[.047,-.046,recess],
    [.049,-.031,rubber],[.05,.006,rubber],[.054,.012,dark],[.059,.014,rubber],
    [.064,.008,recess],[.066,.008,recess],[.067,.021,blued],[.071,.026,edge],
    [.077,.027,alloy],[.081,.022,dark],[.084,.019,recess],[.089,.029,shell],
    [.103,.105,paint],[.11,.116,ceramic],[.119,.12,paint],[.127,.12,alloy],
    [.13,.124,amber],[.134,.124,amber],[.137,.112,dark],[.145,.1,recess],
    [.148,.104,rubber],[.155,.14,shell],[.167,.153,paint],[.176,.156,ceramic],
    [.243,.156,ceramic],[.25,.153,paint],[.261,.14,shell],[.266,.107,graphite],
    [.276,.093,recess],[.28,.055,dark],[.31,.045,rubber],[12+a*3,.045,rubber]];
  section(0,cy,w-cr,h-cr,rim.map(([d,z,f])=>[cr+d*scale,z,f]),low?12:22);
  for(const side of sides) {
    const x=side*(w+.204*scale);
    for(let i=-3;i<=3;i++)bolt(x,cy+i*.105,.156,.013*scale);
    const num=Math.max(1,Math.round((w-cr)/.148));
    for(let i=-num;i<=num;i++)bolt(i*(w-cr)/num,cy+side*(h+.204*scale),.156,.013*scale);
    for(const top of sides)for(let i=1;i<=5;i++) {
      const t=i*pi/12,r=cr+.204*scale;
      bolt(side*(w-cr+r*Math.cos(t)),cy+top*(h-cr+r*Math.sin(t)),.156,.013*scale);
    }
    // The rail sweeps inwards far enough to grip with a gloved hand.
    const grip=side*.791*a, mount=side*(w+.112*scale),y=cy-.034,rr=.021*Math.sqrt(scale);
    for(const s of sides){
      const v=y+s*.258;
      box(mount,v,.15,.121*scale,.091,.095,dark,.018);
      box(mount,v,.181,.107*scale,.079,.048,alloy,.014);
      bolt(mount+side*.034*scale,v,.181,.01*scale);
      cap(mount-side*.015*scale,v,.197,rr*1.48,.021,blued);
      cap(mount-side*.015*scale,v,.21,rr*1.22,.015,edge);
    }
    const bend=(s)=>[[mount-side*.015*scale,y+s*.258,.199],[mount-side*.025*scale,y+s*.258,.231],
      [grip+side*.037*scale,y+s*.247,.26],[grip+side*.006*scale,y+s*.214,.268],[grip,y+s*.168,.268]];
    pipe([...bend(-1),[grip,y-.114,.268],[grip,y+.114,.268],...bend(1).reverse()],rr,red,40,18);
    const gripBand=(v,d,r,f)=>pipe([[grip,v-d,.268],[grip,v,.268],[grip,v+d,.268]],rr*r,f,2,16);
    gripBand(y,.136,1.11,graphite);
    for(let j=-10;j<=10;j++)gripBand(y+j*.012,.004,1.142,rubber);
    for(const s of sides)for(let j=0;j<3;j++){
      const v=y+s*(.176-j*.012);
      gripBand(v,j===2?.009:.003,j===2?1.13:1.04,j===2?alloy:j?rubber:amber);
    }
  }

  // A single atlas holds the printed legends, scale plates and the faces of
  // the two displays. The map is a crop of the same atlas as the planet.
  const artwork=document.createElement('canvas');artwork.width=low?1024:2048;artwork.height=artwork.width/2;
  const ink=artwork.getContext('2d');
  if(low)ink.scale(.5,.5);
  const white='#dce7de',gold='#ffbc65',cyan='#8ceee0',teal='#479eaa';
  function tile(x,y,width,height,draw){
    ink.save();ink.translate(x,y);ink.beginPath();ink.rect(0,0,width,height);ink.clip();draw();ink.restore();
    return [(x+1)/2048,1-(y+height-1)/1024,(x+width-1)/2048,1-(y+1)/1024];
  }
  function text(label,x,y,size,color=white,align='left') {
    ink.fillStyle=color;ink.font=`bold ${size}px Consolas,monospace`;ink.textAlign=align;ink.fillText(label,x,y);
  }
  function line(x,y,dx,dy,color,thick=2){
    ink.strokeStyle=color;ink.lineWidth=thick;ink.beginPath();ink.moveTo(x,y);ink.lineTo(x+dx,y+dy);ink.stroke();
  }
  function scope(side) {
    return tile(side<0?0:1024,0,1000,400,()=>{
      ink.fillStyle='#061924';ink.fillRect(0,0,1000,400);
      if(side<0) {
        const map=ctx.images.earth;
        ink.globalAlpha=.62;
        ink.drawImage(map,map.width*.074,map.height*.19,map.width*.33,map.height*.23,0,36,735,349);
        ink.globalAlpha=1;ink.fillStyle='#05425791';ink.fillRect(0,36,735,349);
      }
      for(let i=0;i<19;i++)line(10+i*40,49,0,324,'#62c9cd40',1.6);
      for(let i=0;i<9;i++)line(10,50+i*40,720,0,'#62c9cd52',1.6);
      if(side<0){
        ink.save();ink.translate(336,186);ink.rotate(-.64);
        ink.fillStyle='#8ff6e534';ink.fillRect(-320,-36,715,72);
        for(const y of [-36,36])line(-320,y,715,0,'#91ccdf',2);
        ink.setLineDash([22,10]);line(-320,0,715,0,gold,4);ink.restore();
        ink.strokeStyle='#fff8cb';ink.lineWidth=4;ink.beginPath();ink.arc(336,186,26,0,pi*2);ink.stroke();
        line(280,186,112,0,white,3);line(336,128,0,116,white,3);
        text('38° N',787,116,48,cyan);text('99° W',787,181,48,white);
        line(780,205,186,0,teal);text('KANSAS',789,271,42,gold);text('PARCEL 07',789,326,32,white);
      } else {
        for(let j=0;j<2;j++){
          const col=j?gold:cyan;
          ink.beginPath();
          for(let x=10;x<730;x+=2) {
            const t=x*(j?.033:.029)+j*.72;
            const y=136+j*153+Math.sin(t)*42+Math.sin(3*t+.7)*15+Math.cos(7*t)*6+rand()*9;
            ink.lineTo(x,y);
          }
          ink.shadowColor=col;ink.shadowBlur=7;ink.strokeStyle=col;ink.lineWidth=4;ink.stroke();ink.shadowBlur=0;
          text(j?'CH B':'CH A',793,91+j*157,28,col);
          for(let k=0;k<6;k++){
            const len=3+Math.floor(9*rand());
            for(let i=0;i<12;i++){
              ink.fillStyle=i<len?col:'#254353';ink.fillRect(794+i*14,107+k*16+j*157,10,9);
            }
          }
        }
      }
      for(let i=0;i<=72;i++)line(10+i*10,375,0,-(i%4?6:16),teal);
      line(750,27,0,350,teal);line(0,40,1000,0,teal,3);
      text(side<0?'GROUND TRACK':'RECEIVER',15,30,29,cyan);
      text(side<0?'NADIR':'SIGNAL',964,30,25,cyan,'right');
      for(let i=0;i<400;i+=4)line(0,i,1000,0,'#00091345',1);
      const falloff=ink.createRadialGradient(510,200,160,500,200,550);
      falloff.addColorStop(0,'#00000000');falloff.addColorStop(1,'#00060e80');
      ink.fillStyle=falloff;ink.fillRect(0,0,1000,400);
    });
  }
  const dial=tile(0,420,480,480,()=>{
    ink.translate(240,240);ink.fillStyle='#142332';ink.beginPath();ink.arc(0,0,239,0,pi*2);ink.fill();
    text('V',0,87,54,white,'center');
    for(let i=0;i<=40;i++){
      ink.save();ink.rotate((i-20)*.108);
      line(0,-208,0,i%5?14:33,i>35?gold:white,i%5?4:8);
      if(i%10===0)text(String(i),0,-132,40,white,'center');
      ink.restore();
    }
    ink.rotate(.89);line(0,25,0,-193,gold,12);
  });
  const legends=['CABIN','OPTICS','BUS A','BUS B','PWR','GAIN','TEMP','VENT','AUX','FAN','MODE','AUTO',
    'PORT 07','DO NOT STEP','RECEIVER','SURVEY','SERVICE','J 01','J 02','LIGHT','PANEL','HEAT','LOCK','RETURN'];
  const plates={};
  legends.forEach((label,i)=>{
    plates[label]=tile(502+i%6*253,427+Math.floor(i/6)*85,244,76,()=>{
      const squeeze=Math.min(1,7/label.length);
      ink.scale(squeeze,1);text(label,122/squeeze,55,53,'#dae1dc','center');
    });
  });
  const sheet=new T.CanvasTexture(artwork);sheet.anisotropy=4;
  const display=finish(0xffffff,.21,0,1,1.95),silk=finish(0xffffff,.53,0,1,.28);
  function label(x,y,z,width,height,area,f=silk){
    const [l,b,r,t]=area,i=pos.length/3;
    vertex(x-width/2,y-height/2,z,0,0,1,f,l,b);vertex(x+width/2,y-height/2,z,0,0,1,f,r,b);
    vertex(x+width/2,y+height/2,z,0,0,1,f,r,t);vertex(x-width/2,y+height/2,z,0,0,1,f,l,t);
    idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  function etch(name,x,y,z,width,height=.016) {label(x,y,z+.0006,width,height,plates[name]);}

  // Peripheral structure is in view at full yaw. The raceway turns up behind
  // the overhead cover; its wire bundles end in ferrules, not at the crop.
  const orange=finish(0xce7332,.51),braid=finish(0xb4b6ac,.75,.05),cloth=finish(0x9a9992,.91,.01);
  function connector(x,y,z,r){
    cap(x,y,z+.01,r*1.21,.016,dark,6);
    cap(x,y,z+.031,r,.023,alloy,20);
    cap(x,y,z+.036,r*.98,.008,amber,20);
    cap(x,y,z+.056,r*.91,.023,blued,20);
    cap(x,y,z+.064,r*.78,.016,rubber,16);
  }
  function blanket(x,y,width,height) {
    // Stitched thermal liner. A little puckering at the compressed borders;
    // normalized central differences make the soft folds catch the light.
    const nx=low?18:32,ny=low?16:26,start=pos.length/3;
    const fold=(u,v)=>{
      const d=Math.min(u,1-u,v,1-v);
      return .097+Math.min(1,d*16)*(.056+.007*Math.sin(u*17+v*3)+.009*Math.cos(v*11+u*5)
        +.012*Math.sin(u*50+v*43)*Math.exp(-d*10))+.034*Math.sin(u*pi)*Math.sin(v*pi);
    };
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++) {
      const u=i/nx,v=j/ny,k=start+j*(nx+1)+i;
      vertex(x+width*(u-.5),y+height*(v-.5),fold(u,v),
        (fold(u-.015,v)-fold(u+.015,v))/(width*.03),(fold(u,v-.015)-fold(u,v+.015))/(height*.03),1,cloth);
      if(i&&j)idx.push(k-nx-2,k-nx-1,k,k,k-1,k-nx-2);
    }
    for(const s of sides){
      const strap=x+s*width*.348;
      box(strap,y,.202,.051,height,.052,graphite,.009);
      for(const t of sides){
        const anchor=y+t*(height*.5-.027);
        box(strap,anchor,.211,.068,.041,.12,blued,.007);
        cap(strap,anchor,.215,.008,.005,alloy,8);
      }
    }
  }
  for(const side of sides){
    const baseX=w+.28*scale,X=d=>side*(baseX+d);
    box(X(.415),.08,.084,.80,2.95,.077,panel,.061,.021);
    box(X(.115),.1,.116,.192,2.78,.067,graphite,.029,.009);
    for(let i=0;i<4;i++){
      const d=.054+i*.039;
      pipe([[X(d),-1.21,.139],[X(d+.014),-.66,.145],[X(d),-.24,.131],
        [X(d+.01),.24,.143],[X(d),.63,.148],[X(d-.04),.86,.127],[X(d-.28),1.06,.13],
        [X(d-.4),1.13,.112]],i===1?.021:.016,[rubber,braid,orange,dark][i],38);
    }
    box(X(.118),-1.214,.188,.227,.142,.113,shell,.019);
    box(X(.118),-1.212,.196,.203,.107,.013,rubber,.009);
    etch('RETURN',X(.118),-1.212,.196,.145,.042);
    for(const y of [-.89,-.41,.01,.58]) {
      box(X(.118),y,.174,.222,.053,.064,dark);
      box(X(.118),y,.179,.217,.03,.008,paint,.005);
      for(const s of sides)bolt(X(.118+s*.087),y,.179,.008);
    }
    box(X(.495),.14,.152,.535,.79,.08,shell,.038,.012);
    box(X(.495),.14,.172,.514,.767,.023,graphite,.028);
    for(const dy of sides)for(const dx of sides)bolt(X(.495+dx*.224),.14+dy*.346,.172,.014);
    box(X(.493),.414,.182,.286,.079,.015,rubber);
    etch(side>0?'SERVICE':'PORT 07',X(.493),.414,.182,.223,.048);
    for(let i=0;i<10;i++){
      const x=X(.307+i*.041);
      box(x,.275,.176,.022,.122,.008,recess,.009,.002,-.17);
      box(x+.007,.273,.18,.009,.116,.007,blued,.004,.002,-.17);
    }
    for(let i=0;i<2;i++){
      const x=.381+.22*i;
      etch(i?'J 02':'J 01',X(x),.152,.172,.112,.027);
      connector(X(x),.03,.172,.077);
      const material=i?braid:rubber;
      pipe([[X(x),.03,.225],[X(x),.015,.297],[X(x-.025),-.073,.329],
        [X(x-.062),-.315,.403],[X(x+.003),-.518,.34],[X(x+.006),-.57,.208]],.032,material,32,14);
      box(X(x+.006),-.58,.163,.187,.17,.1,dark,.015);
      connector(X(x+.006),-.57,.163,.069);
    }
    for(let i=-1;i<3;i++){
      blanket(X(1.17),.08+(i-1)*.94,.681,.9);
      blanket(X(2.003),.08+(i-1)*.94,.917,.9);
    }
    blanket(X(.481),.825,.51,.526);blanket(X(.481),-1.035,.51,.683);
    box(X(.798),.08,.167,.044,3,.092,blued,.011);
    box(X(.798),.08,.18,.021,3,.018,alloy,.009);
    for(let i=0;i<5;i++) {
      const y=cy+(i-2)*.087;
      for(let k=0;k<4;k++)box(side*(w+.118*scale),y+k*.014,.122,(k?.011:.021)*scale,.002,.004,dark,.0008);
    }
  }
  for(const s of sides) {
    box(0,s*1.19,.099,2*w+.133,.444,.074,panel,.052);
    for(let i=-1;i<=1;i++)blanket(i*w*.65,s*1.225,.641*w,.496);
  }
  box(0,-1.493,.231,2*w+1.98,.243,.12,panel,.052);
  box(0,-1.412,.246,2*w+1.87,.055,.035,blued,.011);
  box(0,1.53,.211,2*w+5.26,.149,.124,panel,.039);
  box(0,1.487,.223,2*w+5.21,.017,.019,alloy,.006);

  // Split overhead lamp housings. The passage controls land on the central
  // dark shield rather than on the emitters or the glass.
  const ly=.79-.052*p;
  box(0,ly+.102,.19,1.53*a,.229,.122,graphite,.054,.016);
  box(0,ly+.071,.237,.54*a,.153,.099,dark,.026,.008);
  box(0,ly+.069,.246,.49*a,.119,.011,recess,.017);
  for(const side of sides)for(let i=0;i<3;i++){
    box(side*.193*a,ly+.034+i*.022,.249,.061*a,.01,.006,dark,.004);
  }
  for(const side of sides){
    const x=side*.484*a,width=a*.385;
    box(x,ly+.066,.225,width+.047*scale,.14,.119,blued,.023,.008);
    box(x,ly+.06,.24,width,.113,.018,graphite,.014);
    box(x,ly+.018,.251,width*.88,.043,.034,rubber,.013);
    box(x,ly+.018,.257,width*.8,.027,.008,amber,.007);
    box(x,ly+.018,.259,width*.78,.016,.004,lamp,.005);
    for(let i=-3;i<=3;i++)box(x+i*.104*width,ly+.018,.264,.004,.031,.007,blued,.001);
    for(let i=-8;i<=8;i++)box(x+i*.045*width,ly+.078,.242,width*.024,.041,.005,recess,.005,.001,-.29);
    for(const s of sides){
      const ear=x+s*width*.475;
      box(ear,ly+.062,.261,.036*scale,.139,.039,paint,.008);
      bolt(ear,ly+.028,.261,.009*scale);bolt(ear,ly+.099,.261,.009*scale);
    }
  }

  // Inclined deck. The displays sit above the real keys on a narrow phone.
  // Otherwise size the recess for a fixed CSS-pixel keypad at z=.416, even
  // in short landscape windows, where it would overlap the instrument glass.
  const deck=-.53+.048*p,compact=a<.98;
  const deckStart=pos.length;
  box(0,deck-.45,.308,2*w+.39,.9,.26,graphite,.055,.013);
  box(0,deck-.012,.363,2*w+.25,.027,.21,blued,.012,.005);
  box(0,deck-.032,.373,2*w+.21,.024,.061,rubber,.01);
  for(const side of sides){
    // Ribbed anti-glare cover, split in the middle to clear the key plate.
    const width=.52*a,x=side*.431*a;
    for(let i=0;i<4;i++){
      const z=.158+i*.037;
      box(x,deck+.001,z,width,.003,.02,rubber,.001);
      for(let j=-4;j<=4;j++)box(x+j*.105*width,deck+.003,z+.002,.009,.004,.025,blued,.001);
    }
  }
  const viewHeight=document.getElementById('world-view').clientHeight || innerHeight;
  const gap=compact?.006:Math.min(.31*a,Math.max(.207,141/viewHeight));
  const width=Math.min(.68,compact?.472*a:.56*a-gap),height=compact?.118+.047*p:.279;
  const mainY=deck-.01-height/2,limit=gap+width;
  function gauge(x,y,z,r){
    cap(x,y,z+.012,r,.021,blued,36);
    cap(x,y,z+.023,.94*r,.018,graphite,36);
    cap(x,y,z+.029,.84*r,.009,alloy,36);
    cap(x,y,z+.031,.79*r,.012,recess,36);
    label(x,y,z+.032,r*1.47,r*1.47,dial,finish(0xffffff,.18,0,1,.58));
    cap(x,y,z+.039,r*.103,.008,edge);
  }
  function knob(x,y,z,r,phase){
    cap(x,y,z+.004,r*1.34,.012,recess,30);
    cap(x,y,z+.012,r*1.2,.009,alloy,30);
    cap(x,y,z+.049,r,.04,rubber,30);
    for(let i=0;i<15;i++){
      const t=i*2*pi/15;
      cap(x+Math.cos(t)*r,y+Math.sin(t)*r,z+.046,r*.078,.029,dark,6);
    }
    cap(x,y,z+.051,r*.82,.004,panel,24);
    box(x-Math.sin(phase)*r*.55,y+Math.cos(phase)*r*.55,z+.053,.005,r*.82,.003,ceramic,.002,.001,phase);
  }
  function toggle(x,y,z,r,on,color){
    cap(x,y,z+.004,r*1.2,.007,recess);
    cap(x,y,z+.012,r,.01,alloy,6);
    cap(x,y,z+.016,r*.72,.009,blued);
    const end=y+(on?1:-1)*r*1.43;
    pipe([[x,y,z+.014],[x,(end+y)/2,z+.036],[x,end,z+.055]],r*.34,edge,3);
    cap(x,end,z+.066,r*.58,.02,color,12);
  }
  for(const side of sides){
    const x=side*(gap+width/2),y=mainY;
    const bezel=(compact?.028:.051)*scale,sw=width-2*bezel,sh=height-(compact?.046:.084);
    box(x,y,.389,width,height,.108,shell,.022,.009);
    box(x,y,.406,width-.009,height-.011,.027,graphite,.017,.005);
    box(x,y,.413,sw+.025*scale,sh+.021,.014,blued,.009);
    box(x,y,.418,sw+.018*scale,sh+.016,.009,recess,.007);
    label(x,y,.419,sw,sh,scope(side),display);
    for(const dx of sides)for(const dy of sides)
      bolt(x+dx*(width/2-.018*scale),y+dy*(height/2-.018*scale),.406,.0075*scale);
    if(!compact){
      etch(side<0?'SURVEY':'RECEIVER',x-side*width*.24,y+height/2-.021,.406,.113,.021);
      for(let i=0;i<6;i++){
        const cx=x+side*(.12+i*.039)*width;
        box(cx,y+height/2-.021,.41,.017,.01,.005,rubber,.002);
        box(cx,y+height/2-.021,.412,.012,.005,.003,i===4?honey:i===0||i===1?mint:blued,.001);
      }
      for(let i=0;i<7;i++)box(x+(i-3)*.093*width,y-height/2+.023,.419,width*.069,.019,.014,shell,.005);
    }
    const start=limit+.01,end=a*.821,bw=end-start,bx=side*(start+end)/2;
    const z=.369;
    box(bx,deck-.196,z,bw,.329,.095,panel,.021,.009);
    box(bx,deck-.193,z+.003,bw-.022,.30,.008,graphite,.015);
    for(const dy of sides)for(const dx of sides)bolt(bx+dx*(bw*.5-.019),deck-.196+dy*.136,z+.003,.008);
    if(side>0&&bw>.31){
      gauge(start+bw*.31,deck-.166,z+.004,Math.min(.101,bw*.23));
      for(let i=0;i<2;i++){
        const cx=start+bw*(.64+i*.19);
        etch(i?'BUS B':'BUS A',cx,deck-.084,z+.003,.073,.019);
        toggle(cx,deck-.159,z+.004,.024,!i,i?red:ceramic);
        cap(cx,deck-.22,z+.008,.014,.008,recess);cap(cx,deck-.22,z+.012,.009,.006,i?honey:mint);
      }
    }else{
      const count=Math.min(6,Math.max(2,Math.round(bw/.092))),pitch=bw/(count+.27),r=Math.min(.024,pitch*.25);
      for(let i=0;i<count;i++){
        const cx=bx+(i-(count-1)/2)*pitch;
        etch(legends[i+(side>0?6:0)],cx,deck-.09,z+.003,Math.min(.086,pitch*.84),.019);
        box(cx,deck-.128,z+.008,pitch*.48,.019,.008,recess,.004);
        box(cx,deck-.128,z+.012,pitch*.36,.01,.006,i===1?honey:i===3?dark:mint,.003);
        toggle(cx,deck-.20,z+.004,r,i!==1,i===1?red:alloy);
        if(i && !compact){
          const g=cx-pitch*.5;
          pipe([[g,deck-.26,z],[g,deck-.239,z+.067],[g,deck-.158,z+.067],[g,deck-.14,z]],.0055,alloy,10,8);
        }
      }
    }
    for(let i=0;i<4;i++)box(bx,deck-.286-i*.013,z+.006,bw*.64,.008,.006,recess,.003);
  }
  const switchY=-.694-.052*p;
  box(0,switchY,.395,compact?.92*a:gap*1.92,.187,.105,shell,.019,.008);
  box(0,switchY,.409,compact?.85*a:gap*1.78,.145,.021,rubber,.015,.003);
  for(const s of sides) for(const t of sides)bolt(s*(compact?.416*a:gap*.85),switchY+t*.079,.395,.006);
  // Breaker rail and rotary trims seen when leaning down into the panel.
  const rowY=compact?deck-.49:deck-.437;
  box(0,rowY,.365,limit*2,.196,.07,panel,.022,.009);
  const count=Math.max(1,Math.floor(limit/.136)-1);
  for(let i=-count;i<=count;i++){
    const x=i*limit/(count+1);
    etch(legends[(i+count)%12],x,rowY+.068,.365,.093,.023);
    if(Math.abs(i)%3===1)knob(x,rowY-.015,.365,.044,i*.43);
    else {
      box(x,rowY-.01,.381,.086,.104,.027,recess,.014);
      box(x,rowY-.008,.405,.072,.091,.032,i===2?red:blued,.009,.005);
      box(x,rowY+.014,.407,.04,.008,.003,i%4?mint:honey,.002);
      for(let k=0;k<3;k++)box(x,rowY-.018-k*.01,.409,.049,.004,.007,dark,.001);
    }
  }
  for(const side of sides){
    const x=side*w*.54,y=rowY-.248;
    box(x,y,.338,w*.843,.235,.06,dark,.026);
    box(x,y,.35,w*.808,.196,.019,graphite,.022,.008);
    for(const b of sides) {
      const k=x+b*w*.29;
      box(k,y,.387,.079,.129,.055,blued,.012,.004);
      for(const s of sides)bolt(k,y+s*.044,.387,.008);
    }
    pipe([[x-w*.29,y,.385],[x-w*.26,y,.441],[x-w*.17,y,.454],
      [x+w*.17,y,.454],[x+w*.26,y,.441],[x+w*.29,y,.385]],.018,alloy,24,12);
    if(!compact){
      const width=a*.82-limit-.012,x=side*(limit+.011+width*.5);
      box(x,deck-.473,.364,width,.2,.07,blued,.018);
      box(x,deck-.473,.373,width-.021,.164,.015,graphite,.014);
      for(let i=-5;i<=5;i++)box(x+width*.07*i,deck-.473,.376,width*.032,.105,.013,recess,.008);
    }
  }
  for(let i=deckStart;i<pos.length;i+=3){
    pos[i+2]+=(deck-pos[i+1]-.158)*.245;
    norm[i+1]+=norm[i+2]*.245;
  }

  // Light does not come from a neutral HDRI: a blue planet through the port,
  // two warm practicals overhead, and cyan return from the instruments. The
  // lobes are evaluated in cabin space so they move across the bevels on lean.
  const bounds=new T.Vector2(Math.max(1.3,w+.78),1.43);
  const {grain:grainMap,sun}=earth.material.uniforms;
  const uniforms={day,bounds:{value:bounds},span:{value:a},heightMap:{value:null},sheet:{value:sheet},lampY:{value:ly+.018},grainMap};
  const material=new T.ShaderMaterial({uniforms,vertexShader:`
    attribute vec3 tint; attribute vec4 coat;
    varying vec3 P,N,albedo; varying vec4 surface; varying vec2 st;
    void main(){
      P=position; N=normal; albedo=tint; surface=coat; st=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,fragmentShader:`
    varying vec3 P,N,albedo; varying vec4 surface; varying vec2 st;
    uniform float day,span,lampY; uniform vec2 bounds;
    uniform sampler2D heightMap,sheet,grainMap;
    float sq(float x){return x*x;}
    float sat(float x){return clamp(x,0.,1.);}

    // Surface height is baked once for local self shadow and contact darkening.
    float block(vec2 d,float bias){
      vec2 at=(P.xy+d)/bounds;
      float z=texture2D(heightMap,.5+.5*at).r-.2;
      return sat((z-P.z-bias)*56.)*(1.-smoothstep(.95,1.,max(abs(at.x),abs(at.y))));
    }
    float contact(vec2 d){
      vec2 b=vec2(-d.y,d.x);
      return block(d,.002)+block(-d,.002)+block(b,.002)+block(-b,.002);
    }
    float spot(vec3 r,vec3 dir,float k){return exp((dot(r,normalize(dir))-1.)*k);}
    void main(){
      vec2 steel=P.xy+P.z*vec2(.46,.71);
      vec3 micro=texture2D(grainMap,steel*1.84).rgb-.5;
      vec2 patina=texture2D(grainMap,steel*.091).gb-.5;
      float brush=texture2D(grainMap,steel*vec2(.033,2.05)).r-.5;
      float rough=surface.x+.041*micro.x+.038*patina.x,metal=surface.y;
      vec3 n=normalize(N+vec3(micro.xy,0.)*.017);
      vec3 v=normalize(cameraPosition-P);
      vec3 r=reflect(-v,n);
      float ao=surface.z*(1.-.104*contact(vec2(.008,.003))-.064*contact(vec2(.016,-.021)));
      vec2 start=vec2(-.72,.71);
      float shade=1.-.3*block(start*.008,.01)-.24*block(start*.021,.027)-.2*block(start*.045,.061)-.15*block(start*.094,.132);
      shade=mix(1.,shade,sat(n.z+.24));
      vec3 earth=normalize(vec3(-P.xy,-.65)),key=normalize(vec3(-.83,.7,.88));
      float horizon=max(0.,dot(earth,n));
      float darken=1.-smoothstep(.66,1.95,abs(P.x)-span*.42)*.69;
      float pool=exp(-sq((abs(P.x)/span-.49)*4.8)-sq((P.y-lampY)*4.8));
      float flight=exp(-sq((abs(P.x)/span-.31)*4.1)-sq((P.y+.67)*5.));
      vec3 warm=vec3(1.,.61,.29),cool=vec3(.30,.60,1.);
      float falloff=1.-.50*smoothstep(.43,1.25,abs(P.y-.14));
      float kick=exp(-sq((P.y-.13)*1.86)-sq((P.x/span+.7)*2.1));
      vec3 diffuse=vec3(.053,.093,.168)*(.79+.42*n.y+.33*day)
        +cool*(.68+.69*day)*falloff*horizon+vec3(1.,.8,.6)*(.08+day*.87)*max(dot(n,key),0.)*shade
        +warm*pool*1.18*(.58+.42*n.y)+vec3(.06,.23,.30)*flight*(.65+.44*n.y)
        +vec3(1.,.66,.41)*kick*.26*max(dot(n,normalize(vec3(-.13,.52,.4))),0.);
      float sill=exp(-sq((P.y+.705)*7.)-sq((abs(P.x)/span-.723)*8.));
      diffuse+=vec3(.14,.23,.29)*sill*max(dot(n,normalize(vec3(-sign(P.x),.53,.44))),0.);
      vec3 f0=mix(vec3(.048),albedo,metal);
      vec3 fresnel=f0+(1.-f0)*pow(1.-sat(dot(n,v)),5.);
      float gloss=1./(rough*rough+.015);
      vec3 reflection=cool*(.085+1.25*spot(r,earth,5.)+5.7*spot(r,earth,4.*gloss))*(.6+day)
        +warm*shade*(.21+day*2.7)*(spot(r,key,11.)+gloss*spot(r,key,gloss*4.))
        +vec3(.47,.67,.93)*(.4*spot(r,vec3(.31,.86,.23),9.)+gloss*spot(r,vec3(.28,.93,.18),gloss*5.));
      // Long white softbox in the bay and reflected edge of the blue planet.
      // Their wide and narrow lobes give satin paint and metal different reads.
      float vertical=exp(-sq((r.z-.28)*gloss*1.15)-sq(r.y*3.9))*smoothstep(.2,.85,abs(r.x));
      float strip=exp(-sq((r.y-.31)*gloss*1.53)-sq((r.x+.38)*2.8))*sat(r.z);
      reflection+=vec3(.60,.83,1.)*falloff*vertical*gloss*.68+vec3(.76,.9,1.)*strip*gloss*.39;
      reflection+=cool*spot(r,vec3(-.4,.6,-.66),17.)*flight*6.;
      vec3 dir=vec3(abs(P.x)-.49*span,lampY-P.y,.31-P.z);
      vec3 stripe=normalize(vec3(r.x*sign(P.x),r.yz));
      dir.x=clamp(dir.x,-.19*span,.19*span)-dir.x;
      reflection+=warm*(2.2*pool+.18)*gloss*spot(stripe,dir,gloss*3.);
      vec3 pigment=albedo;
      if(st.x>=0.) {
        vec4 ink=texture2D(sheet,st);
        if(ink.a<.36)discard;
        pigment*=ink.rgb*ink.rgb*ink.a;
      }
      vec3 lit=pigment*(1.-metal*.77)*diffuse+fresnel*reflection;
      // A weak reflection on the optical coatings, not a second overlay.
      if(st.x>=0. && surface.w>1.){
        float sliver=exp(-sq(32.*(r.y+.24*r.x-.145)));
        lit+=vec3(.017,.03,.04)*sliver*(.4+day);
      }
      lit*=ao*darken*(1.+micro.z*.28+brush*metal*.3+patina.y*.073);
      vec2 delta=vec2(max(abs(abs(P.x)-span*.484)-.15*span,0.),P.y-lampY);
      float lamp=length(vec3(delta,(P.z-.259)*.43));
      lit+=vec3(1.,.37,.076)*(.19*exp(-lamp*69.)+.029*exp(-lamp*13.));
      lit+=pigment*surface.w;
      lit=lit*(1.+lit*.17)/(1.+lit);
      gl_FragColor=vec4(sqrt(lit),1.);
    }`});
  const geometry=new T.BufferGeometry();
  for(const [key,values,size] of [['position',pos,3],['normal',norm,3],['tint',rgb,3],['coat',params,4],['uv',uv,2]])
    geometry.setAttribute(key,new T.Float32BufferAttribute(values,size));
  geometry.setIndex(idx);
  const assembly=new T.Mesh(geometry,material);assembly.name='Port and flight deck';bay.add(assembly);

  // Keep one GPU draw, but do not test the entire triangle soup on every
  // pointermove. Adjacent index runs are spatially coherent (one fitting or a
  // few adjacent parts). Cull them on the CPU, then test the real triangles.
  const testShape=new T.BufferGeometry(),parts=[],corner=new T.Vector3();
  testShape.setAttribute('position',geometry.attributes.position);testShape.setIndex(geometry.index);
  const probe=new T.Mesh(testShape,material),batchSize=384*3;
  for(let start=0;start<idx.length;start+=batchSize){
    const end=Math.min(start+batchSize,idx.length),box=new T.Box3();
    for(let i=start;i<end;i++)box.expandByPoint(corner.fromBufferAttribute(geometry.attributes.position,idx[i]));
    parts.push({box,start,count:end-start});
  }
  assembly.raycast=(ray,hits)=>{
    const from=hits.length;
    for(const part of parts)if(ray.ray.intersectsBox(part.box)){
      testShape.setDrawRange(part.start,part.count);
      probe.raycast(ray,hits);
    }
    for(let i=from;i<hits.length;i++)hits[i].object=assembly;
  };
  // Reuse the hull profiles for a single, independently moving survey craft.
  // The cabin and its picking proxy already own a copy of their buffers.
  for(const values of [pos,norm,rgb,params,uv,idx])values.length=0;
  const cell=finish(0x3057a1),foil=finish(0xf3a647);
  for(const side of sides){
    box(.21*side,0,0,.22,.026,.03,alloy);
    box(.54*side,0,.009,.58,.205,.024,edge,.005);
    for(let i=0;i<4;i++){
      box((.33+i*.14)*side,0,.013,.128,.18,.006,cell,.003);
    }
    box(.54*side,0,.016,.56,.009,.004,blued);
    box(.184*side,0,.018,.055,.084,.056,foil);
  }
  box(0,0,.097,.31,.25,.22,alloy,.023,.012);
  box(-.055,0,.108,.155,.244,.045,foil);
  box(0,.143,.064,.16,.058,.12,edge);
  box(.048,-.15,.067,.133,.08,.15,dark);
  cap(.049,-.155,.085,.047,.027,edge);
  cap(.049,-.155,.092,.033,.015,recess);
  cap(-.055,.026,.127,.065,.03,ceramic);
  cap(-.055,.026,.141,.026,.021,blued);
  const craftMesh=new T.BufferGeometry();
  for(const [key,values] of [['position',pos],['normal',norm],['color',rgb]])
    craftMesh.setAttribute(key,new T.Float32BufferAttribute(values,3));
  craftMesh.setIndex(idx);
  for(const values of [pos,norm,rgb,params,uv,idx])values.length=0;
  const craft=new T.Mesh(craftMesh,new T.ShaderMaterial({
    uniforms:{sun,day},vertexColors:true,
    vertexShader:`varying vec3 lit;
      uniform vec3 sun;uniform float day;
      void main(){
        vec3 n=normalize(mat3(modelMatrix)*normal);
        vec3 rim=vec3(1.,.86,.63)*max(0.,dot(n,sun));
        vec3 bounce=vec3(.16,.27,.47)*(.7+.6*day+max(0.,-n.y));
        lit=sqrt(color*(bounce+rim*1.8));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 lit;void main(){gl_FragColor=vec4(lit,1.);}`
  }));
  craft.name='Survey satellite';craft.scale.setScalar(10);scene.add(craft);

  // A short luminous trail in the distant sky. Like the stars, it is hidden
  // by the planet and the window frame, and never travels with a camera drag.
  const glow={value:0};
  const streak=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    uniforms:{glow},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`varying vec2 st;void main(){
      st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 st;uniform float glow;
      void main(){
        vec2 q=st-vec2(.08,.5);
        float head=exp(-length(q*vec2(32.,4.))*2.6);
        float tail=smoothstep(-.012,.01,q.x)*pow(1.-st.x,2.);
        float line=exp(-abs(q.y)*24.)+.15*exp(-abs(q.y)*7.);
        gl_FragColor=vec4(glow*(vec3(1.,.91,.72)*head*2.+vec3(.53,.79,1.)*tail*line),1.);
      }`
  }));
  streak.name='Shooting star';scene.add(streak);
  const trail=74-31*p;
  streak.scale.set(trail,10,1);
  bay.userData.illuminate=(light,t)=>{
    day.value=light;
    // A tilted circular orbit about Earth's centre, not its rotating surface.
    const angle=t*.057-.59,arc=126*Math.cos(angle);
    craft.position.set(126*Math.sin(angle),arc*.963,-arc*.27).add(earth.position);
    craft.rotation.set(-.29,.27+.18*Math.sin(angle),-angle-.17,'ZXY');
    const age=(t+19)%22;
    streak.visible=age<.97;
    if(!streak.visible)return;
    const pass=Math.floor((t-3)/22),side=pass%2?-1:1;
    const slope=.34+.06*Math.sin(pass*7.3);
    const x=(.46-.30*p)-age*(.28-.10*p);
    const y=.29+.01*p-age*(.28-.10*p)*slope;
    streak.rotation.z=Math.atan2(slope,side);
    streak.position.set(side*x*550,y*550,-550);
    streak.translateX(.42*trail);
    glow.value=Math.sin(pi*age/.97);
  };

  // Anti-reflective glass. Trace both warm ghosts back to the actual fixtures
  // in cabin space; stop short of the centre so the original Earth stays clear.
  const pane=new T.Mesh(new T.PlaneGeometry(2*w+.03,2*h+.03),new T.ShaderMaterial({
    uniforms:{lampY:uniforms.lampY,span:uniforms.span,grainMap,port:{value:new T.Vector3(w,h,cy)}},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`varying vec3 P; void main(){
      P=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`,fragmentShader:`varying vec3 P;
      uniform float lampY,span; uniform vec3 port; uniform sampler2D grainMap;
      float ghostImage(vec2 p){
        float x=abs(abs(p.x)/span-.484),y=abs(p.y-lampY);
        float strip=1.-smoothstep(.133,.163,x);
        return strip*(.072*exp(-y*145.)+.024*exp(-y*21.));
      }
      void main(){
        vec2 edge=abs(P.xy-vec2(0.,port.z))/port.xy;
        float border=max(edge.x,edge.y);
        if(border<.68) discard;
        vec2 dir=(P.xy-cameraPosition.xy)/(cameraPosition.z-P.z);
        vec2 first=P.xy+dir*(.259-P.z);
        float ghost=ghostImage(first)+.48*ghostImage(first+.066*dir);
        float film=texture2D(grainMap,P.xy*1.7).r;
        float bloom=exp((border-1.)*42.)*(.77+.25*film);
        vec3 color=vec3(.94,.52,.24)*ghost+bloom*vec3(.022,.058,.088);
        gl_FragColor=vec4(color*smoothstep(.68,.89,border),1.);
      }`}));
  pane.name='Laminated observation glass';pane.position.set(0,cy,-.102);pane.raycast=()=>{};bay.add(pane);

  // Static relief map, separate from the viewer's scene and shadow settings.
  // Reuse the geometry and restore the incoming target before drawing Earth.
  const relief=new T.WebGLRenderTarget(low?768:1536,low?512:1024);
  const reliefMaterial=new T.ShaderMaterial({uniforms:{bounds:uniforms.bounds},vertexShader:`
    uniform vec2 bounds; varying float z;
    void main(){z=.2+position.z;gl_Position=vec4(position.xy/bounds,-position.z,1.);}`,
    fragmentShader:`varying float z;void main(){gl_FragColor=vec4(z,0.,0.,1.);}`});
  const reliefScene=new T.Scene(),reliefMesh=new T.Mesh(geometry,reliefMaterial);
  reliefMesh.frustumCulled=false;reliefScene.add(reliefMesh);
  place.draw=(renderer,world,camera)=>{
    if(!uniforms.heightMap.value) {
      const previous=renderer.getRenderTarget();
      try {
        renderer.setRenderTarget(relief);renderer.render(reliefScene,camera);
        uniforms.heightMap.value=relief.texture;
      } finally {renderer.setRenderTarget(previous);}
    }
    renderer.render(world,camera);
  };
  const dispose=place.dispose;
  place.dispose=()=>{
    uniforms.heightMap.value=null;relief.dispose();reliefMaterial.dispose();dispose();
  };
  return place;
};
