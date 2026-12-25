// Wellspring is an illustrated town, not a toy village. Cut the garments to
// the wearer, rig the hands to their work and keep the original walking lane.
window.NightStudio.folk = function folk(T, material) {
  'use strict';
  const {sin,cos,PI,abs,max,min}=Math, tau=2*PI;
  const {joint,loft,stroke,bead,finish}=NightStudio.tailor(T);
  const ink=0x281d2b,brass=0xfbb854,linen=0xf9d7a1,chestnut=0x6c3928,boot=0x41212a;
  const cast=[],feet=[];
  const lanePoints=[[-2.03,-1.71],[-1.56,-1.77],[0,-2.41],[1.53,-1.79],[2.24,-1.63],
    [2.49,-2.7],[2,-4.44],[.55,-5.12],[-1.36,-5.28],[-1.71,-4.22],[-1.97,-2.88]];
  const lane=new T.CatmullRomCurve3(lanePoints.map(([x,z])=>new T.Vector3(x,0,z)),true);
  const direction=new T.Vector3();
  function dresser(role,size,coat,accent,skin,hair,offset,station){
    const vendor=role==='seller',basket=role==='picker',young=role==='courier',distant=!!station;
    const N=distant?8:vendor?28:16;
    const base=joint(null),body=joint(base,0,.9,0),head=joint(body,0,1.51,.024);
    base.scale.setScalar(size);feet.push(base);
    const legs=[],arms=[],eyes=[];
    const folds=(p,s,c,k,a)=>{
      const ripple=.65*sin(a*6+.27*k)+.32*cos(a*11-.18*k);
      p[2]+=.015*ripple*c;p[0]+=.008*s*ripple;p[4]*=1+.21*ripple;
    };
    // Interpolate the boot shaft between the ankle and knee so the cuff
    // travels with the shin even at the widest part of a stride.
    for(const side of [-1,1]){
      const x=.091*side,foot=joint(base,x,.09,0),knee=joint(base,x,.477,0);
      const shaft=[.156,.237,.33].map(h=>joint(base,x,h,0));
      legs.push({foot,knee,shaft,side});
      loft(foot,boot,[[.006,.042,.111,.043,x,.44],[.014,.055,.139,.048,x,.45],[.029,.054,.138,.048,x],
        [.056,.054,.127,.04,x],[.085,.048,.087,.014,x],[.114,.048,.059,0,x],
        [.156,.044,.054,-.002,x,1,shaft[0]],[.237,.051,.064,-.009,x,1,shaft[1]],[.303,.066,.071,-.01,x,.78,shaft[2]],
        [.305,.075,.078,-.01,x,1.44],[.348,.07,.076,-.01,x],[.352,.055,.052,0,x,.54]],10);
      loft(shaft[2],young?0x294059:0x4e3440,[[.311,.053,.063,0,x],[.37,.068,.066,0,x],[.44,.061,.064,.011,x,1,knee],
        [.486,.067,.075,.012,x],[.543,.065,.074,0,x],[.622,.077,.082,-.004,x],
        [.734,.088,.105,-.014,x,1,base],[.869,.096,.116,-.014,x],[.955,.062,.088,0,x]],10,folds);
    }
    // Sleeveless fitted bodice, linen undershirt and open collar.
    const breadth=vendor?1.16:basket?.87:1;
    const cloak=joint(body,0,.95,0);
    loft(body,coat,[[.756,.2,.143,-.015,0,.58,cloak],[.776,.204,.14,-.015],[.899,.176,.124,-.005],
      [1.01,.147,.11,0,0,.75,body],[1.12,.156,.112],[1.245,.179,.128,.007],[1.336,.196,.122,.005],
      [1.399,.204,.104,0],[1.443,.148,.085,-.008],[1.477,.079,.061,0],[1.476,0,0]],N,(p,s,c,k,a)=>{
      folds(p,s,c,k,a);p[0]*=breadth;
      if(c>.1&&abs(s)<(k-4)*.097&&k>=6)p[3]=linen;
      if(k>=7&&c>.65)p[4]*=.74;
    });
    if(basket){
      // The skirt is deeply pleated, with a contrasting apron and an uneven
      // hem. A gathered waist leaves both boots and the walking stride visible.
      loft(cloak,coat,[[.216,.241,.318,-.044,0,.45],[.235,.255,.323,-.04,0,.92],[.258,.251,.318,-.039],
        [.29,.247,.306,-.034],[.54,.229,.242,-.021],[.762,.2,.165,-.014],[.888,.192,.144,0],[1,.148,.124]],36,(p,s,c,k,a)=>{
        const tuck=(1-k/8)*(.018*sin(11*a+.17*k)+.013*cos(6*a));
        p[0]+=s*tuck;p[2]+=c*tuck;p[1]+=(.017*sin(4*a)+.043*c)*(1-k/7);p[4]*=1+14*tuck;
        if(k===2)p[3]=brass;
        if(k>=3&&c>.66)p[3]=linen;
      });
    }
    if(!distant){
      loft(body,chestnut,[[.944,.168,.134],[.994,.158,.13]],20,(p,s,c)=>{p[0]*=breadth;p[1]-=.019*s;});
      bead(body,brass,0,.968,.132,.032,.031,.009);
      for(let k=0;k<4;k++)bead(body,brass,.018,1.038+k*.064,.125+k*.006,.011,.011,.007);
      for(const s of [-1,1])stroke(body,accent,[[s*.063,1.463,.056,.026],[s*.112,1.422,.085,.025],
        [s*.077,1.364,.111,.017],[0,1.243,.151,.006]],7);
    }
    if(vendor){
      loft(body,0x3c5753,[[.69,.212,.156,-.009],[.939,.202,.141],[1.14,.185,.136],[1.262,.193,.144],
        [1.34,.212,.136]],26,(p,s,c,k,a)=>{folds(p,s,c,k,a);if(c<.67)p[3]=coat;});
      for(const s of [-1,1])stroke(body,0x71432b,[[s*.111,1.25,.13,.015],[s*.128,1.387,.108,.016],
        [s*.158,1.441,.018,.015],[s*.118,1.368,-.107,.015]]);
    }
    if(young){
      stroke(body,boot,[[-.178,1.42,-.04,.023],[-.156,1.396,.081,.025],[-.046,1.246,.15,.024],
        [.081,1.065,.123,.023],[.19,.877,.095,.023]]);
      loft(cloak,chestnut,[[.665,.055,.084,.045,.185,.6],[.699,.083,.121,.039,.189],
        [.803,.088,.136,.039,.188],[.826,.095,.139,.039,.19,.6],[.892,.08,.124,.039,.189],[.902,0,0,.039,.19]],12);
      bead(cloak,brass,.279,.814,.049,.012,.016,.015);
    }
    // Neck, jaw, cheekbones, eye sockets and brow. The planes of the face
    // and the nose belong to one surface instead of dots glued to a ball.
    loft(body,skin,[[1.404,.067,.066,0],[1.491,.057,.057,.012],[1.56,.059,.062,.019,0,.73,head]],12);
    const profile=[[1.498,.008,.013,.078,.64],[1.505,.042,.046,.059,.76],[1.53,.068,.075,.031,.93],
      [1.55,.075,.084,.023,1],[1.568,.08,.086,.023,.89],[1.578,.083,.088,.021,.97],
      [1.599,.086,.092,.016,1.08],[1.617,.086,.092,.011,.91],[1.634,.087,.098,.012,.83],
      [1.66,.088,.103,.009,1.06],[1.705,.083,.093,.004,1],[1.732,.058,.067,-.002,1],[1.747,0,0,0,1]];
    loft(head,skin,profile.map(([h,w,d,f,l])=>[h,w,d,f,0,l]),distant?12:32,(p,s,c,k)=>{
      if(c<=0)return;
      const ridge=max(0,1-abs(s)*3.65);
      p[2]+=ridge*[0,0,.003,.006,.008,.031,.022,.014,.006,.002,0,0,0][k];
      if(k===7)p[2]-=.003*abs(s);
      if(k===6&&abs(s)>.4)p[4]*=1.11;
      if(k<=3&&vendor)p[3]=hair;
    });
    if(vendor)loft(head,hair,[[1.468,.003,.006,.079],[1.484,.039,.043,.068],
      [1.51,.069,.065,.048],[1.534,.078,.079,.032],[1.567,.079,.081,.025]],32,(p,s,c,k,a)=>{
      p[1]+=.028*(1-c)+.004*sin(6*a);p[4]=.75+.15*k+.17*cos(12*a+.43*k);
    });
    for(const side of [-1,1]){
      bead(head,skin,side*.087,1.591,.006,.016,.029,.019);
      if(distant)continue;
      const eye=joint(head,.036*side,1.611,.092);eyes.push(eye);
      const strip=(dy,width,shade)=>stroke(eye,shade,[[.015*side,1.612+dy,.103,.0015],
        [.031*side,1.615+dy,.098,width],[.046*side,1.615+dy,.091,width*.8],[.057*side,1.613+dy,.083,.0015]],5);
      strip(-.004, .0047,0xe5c198);strip(.001,.0031,ink);
      bead(eye,ink,.036*side,1.611,.098,.0057,.0057,.004);
      stroke(head,hair,[[side*.014,1.629,.111,.003],[side*.032,1.636,.105,.006],
        [side*.05,1.636,.095,.005],[side*.067,1.628,.077,.001]],6);
      stroke(head,hair,[[side*.076,1.676,.059,.018],[side*.082,1.628,.047,.013],[side*.08,1.581,.04,.005]]);
      if(vendor){
        stroke(head,0x48271f,[[0,1.561,.117,.006],[side*.022,1.558,.115,.011],[side*.042,1.547,.103,.009],[side*.052,1.536,.097,.002]]);
      }
    }
    if(!distant)stroke(head,0x79342d,[[-.023,1.546,.103,.001],[0,1.543,.112,.003],[.021,1.549,.104,.001]]);
    // Sculpt hair down the back and over the temples; keep the forehead open.
    loft(head,hair,[[1.527,.071,.067,-.035],[1.586,.098,.092,-.014],[1.651,.104,.111,.002],
      [1.697,.099,.114,.006],[1.733,.079,.084,.005],[1.758,.006,.008]],N,(p,s,c,k,a)=>{
      const fringe=max(0,c)*(.16+.016*sin(8*a)+.016*s);
      if(k<3)p[1]+=fringe*(1-k*.37);
      p[4]=.91+.31*cos(9*a+.5*k);
    });
    if(basket){
      for(let k=0;k<9;k++)bead(body,hair,.023*sin(k*2.46),1.554-.045*k,-.102-.009*k,.048-.002*k,.05,.042);
      loft(head,0xc79040,[[1.674,.113,.139],[1.66,.234,.236],[1.676,.237,.239],[1.705,.126,.144],
        [1.715,.124,.138],[1.728,.118,.135],[1.793,.097,.113],[1.803,.061,.074],[1.804,0,0]],28,
        (p,s,c,k,a)=>{p[1]+=.017*s+.011*sin(a*3);if(k===4||k===5)p[3]=accent;});
    }else if(!young){
      // Soft folded head wrap, tied off behind one ear.
      loft(head,accent,[[1.672,.103,.121],[1.681,.107,.122],[1.701,.109,.121],
        [1.717,.107,.117],[1.75,.103,.12,-.016,.013],[1.78,.074,.084,-.024,.021],[1.796,0,0,0,.033]],N,
        (p,s,c,k,a)=>{p[1]+=.012*s+.007*sin(a*3+k*.6);p[4]*=k===2?.56:1+.15*cos(a*5);});
      stroke(head,accent,[[.063,1.701,-.088,.026],[.098,1.642,-.114,.025],[.11,1.553,-.12,.012],[.104,1.519,-.148,.001]]);
    }else{
      for(let i=0;i<7;i++)stroke(head,hair,[[.076-.018*i,1.718,.054,.023],[.05-.018*i,1.692,.094,.018],
        [.027-.016*i,1.65+.022*sin(i),.117-.003*i,.002]]);
    }
    for(const s of [-1,1]){
      const x=s*.19*breadth;
      const shoulder=joint(body,x,1.374,0),elbow=joint(shoulder,x,1.082,0),hand=joint(elbow,x,.83,0);
      arms.push({shoulder,elbow,hand,s});
      const sleeve=vendor||basket?linen:coat;
      loft(shoulder,sleeve,[[1.024,.044,.042,0,x,.66],[1.053,.067,.066,0,x],[1.069,.061,.063,0,x,.67],
        [1.088,.074,.076,0,x],[1.128,.068,.073,0,x,.78],[1.17,.06,.067,0,x],[1.287,.073,.084,0,x],
        [1.362,.081,.092,0,x],[1.414,.051,.056,0,x],[1.429,0,0,0,x]],12,folds);
      loft(elbow,vendor?skin:sleeve,[[.799,.032,.028,0,x],[.873,.035,.037,0,x],[.966,.049,.053,0,x],
        [1.029,.054,.059,0,x],[1.083,.055,.06,0,x],[1.111,.021,.024,0,x]],10);
      loft(elbow,vendor?linen:accent,[[1,.053,.06,0,x],[1.016,.063,.064,0,x],[1.053,.062,.065,0,x],[1.066,.052,.055,0,x]],12,folds);
      loft(hand,skin,[[.725,.02,.029,0,x],[.76,.024,.047,0,x],[.811,.028,.037,0,x],[.846,.027,.027,0,x]],9);
      if(!distant){
        for(let i=-1;i<=2;i++){
          const z=.018*i-.008;
          stroke(hand,skin,[[x,.755,z,.012],[x-s*.009,.71,z,.01],[x-s*.036,.693+abs(i)*.009,z,.006]],5);
        }
        stroke(hand,skin,[[x,.79,.024,.015],[x-.029*s,.75,.049,.014],[x-.042*s,.726,.039,.009]]);
      }
      if(vendor&&s>0){
        bead(hand,0xe14319,x-.048,.735,0,.055,.054,.053,14);
        stroke(hand,0x52632a,[[x-.089,.728,0,.004],[x-.124,.733,.014,.008],[x-.136,.718,.023,.001]]);
      }
    }
    if(basket){
      loft(body,0xad662c,[[.866,.118,.115,.282],[.878,.165,.123,.282],[1.035,.215,.171,.282],
        [1.056,.222,.176,.282],[1.066,.211,.164,.282],[.994,.145,.143,.282]],24,(p,s,c,k,a)=>{p[4]=k===3?1.67:.8+.38*cos(a*12);});
      for(let j=0;j<10;j++)bead(body,j%3?0xf79a16:0xbd3520,.145*sin(j*2.4),1.068+.036*sin(j),.28+.092*cos(j*2.4),.047,.049,.048);
      const handle=[];
      for(let i=0;i<=14;i++)handle.push([.2*cos(PI*i/14),1.043+.182*sin(PI*i/14),.301,.009]);
      stroke(body,0xb4733f,handle);
    }
    const strides=young?15:12,reach=lane.getLength()/(4*strides*size);
    cast.push(t=>{
      const time=t+offset,beat=time*tau/16,delay=basket?.87:young?.31:.56;
      const u=((beat-delay*sin(beat))/tau)%1,step=u*tau*strides;
      const pace=station||vendor?0:min(1,1.25*(1-delay*cos(beat)));
      const offer=T.MathUtils.smoothstep(sin(time*1.04),-.56,.88);
      if(vendor){base.position.set(4.32,0,.06);base.rotation.y=-.92+.095*sin(time*.93);}
      else if(station){base.position.set(station[0],0,station[1]);base.rotation.y=station[2];}
      else{
        lane.getPointAt(u,base.position);lane.getTangentAt(u,direction);
        base.rotation.y=Math.atan2(direction.x,direction.z);
      }
      const sway=pace*sin(step);
      body.position.y=.9+.021*pace*cos(2*step)+.005*sin(time*2.06);
      body.rotation.set(vendor?.136-.098*offer:.044,.104*sway,.028*sway);
      cloak.rotation.set(.072*sway,.035*sin(time*1.75),-.04*sway);
      head.rotation.set(vendor?.33-.36*offer:.076+.06*cos(time*2),vendor?.32*offer-.08:.34*sin(time*1.25)-(basket?.55*(1-pace):0),.057*cos(time));
      for(const eye of eyes)eye.scale.y=1-.94*max(0,cos(time*1.67))**120;
      for(const {side,knee,foot,shaft} of legs){
        const swing=side*sway,lift=pace*max(0,side*cos(step));
        // The planted foot travels backwards at the speed of the path.
        const travel=pace===0?0:side*reach*(lift>0?sin(step):2/PI*Math.asin(sin(step)));
        foot.position.z=travel;foot.position.y=.09+.082*lift;
        knee.position.z=.49*travel+.103*lift;knee.position.y=.477-.04*swing*swing+.04*lift;
        foot.rotation.x=.21*lift;
        for(const bone of shaft)bone.position.lerpVectors(foot.position,knee.position,(bone.origin.y-.09)/.387);
      }
      for(const {s,shoulder,elbow,hand} of arms){
        shoulder.rotation.set(vendor?-.51-.31*offer: basket?-.06:.31*s*sway-.012,0,s*(basket?.18:.097));
        elbow.rotation.set(vendor?s>0?-.95-1.07*offer:-.94:basket?-1.4:-.25-.18*max(0,-s*sway),-s*(basket?.27:.074),0);
        hand.rotation.x=vendor?.42*offer:basket?.43:.06;
      }
    });
  }
  dresser('picker',.96,0x25556c,0xa53632,0xe59c6a,0x452333,.03);
  dresser('courier',.88,0xbf6126,0x164352,0xb66c4b,0x382128,5.4);
  dresser('walker',1.02,0x78314a,0x36706a,0xebae78,0x43282c,10.5);
  dresser('seller',1.035,0xf3c486,0xa1362a,0xde9260,0x56352d,1.8);
  // The people by the bridge share the baked shadows of their counterparts.
  dresser('neighbour',.94,0x476442,0x573950,0xc98960,0x583929,0,[-.67,-6.8,-.43]);
  dresser('neighbour',.73,0x78492e,0x224957,0xe3ac81,0x412326,3,[.31,-6.28,-1.96]);
  dresser('neighbour',1,0x2e566a,0xa24a2e,0xad644a,0x362627,5,[1.19,-8.42,2.45]);
  const skin=finish(material);
  function pose(t){for(const move of cast)move(t);skin.pose();}
  return {mesh:skin.mesh,pose,feet};
};
