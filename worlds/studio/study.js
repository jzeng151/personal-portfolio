// The long exposure. The room is an optical plate: the lake, motes, steam
// and northern lights can move without re-drawing every volume on every shelf.
window.NightStudio.study = function longExposure(T,scene,context,base) {
  'use strict';
  const place=base(),portrait=context.aspect<1.02;
  const points=[];
  scene.traverse(o=>{if(o.isPoints)points.push(o);});
  const pose=new T.Matrix4(),lens=new T.Matrix4(),size=new T.Vector2();
  const params=new URL(location.href).searchParams;
  const cache=params.get('cache')!=='off';
  let target,dirty=true,lastShadow,lastNight;
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1),film=new T.Scene();
  const uniforms={room:{value:null},depthMap:{value:null},px:{value:new T.Vector2()},
    clock:{value:0},night:{value:0},invLens:{value:new T.Matrix4()},camWorld:{value:new T.Matrix4()},
    cup:{value:place.cupRim}};
  // Map the view back to the lake illustration. One ferry traces a wake
  // under the far shore; moonlight breaks into glints across moving ripples.
  // Share the same coordinates with the direct (low quality/WebGL 1) path.
  const crossing=`
    vec3 eveningLake(vec3 c,vec2 uv,float t){
      float x=uv.x, y=uv.y;
      if(y>.45 && y<.77){
        float u=x*39.-.51*t;
        float billow=.45*sin(u)+.22*sin(u*2.31)+.23*cos(u*4.1)+.1*sin(13.*u);
        float bank=abs((y-.57)*32.+.54*sin(1.64*u)+.22*billow);
        float veil=(1.-smoothstep(.05,.8,bank))*(.5+.47*billow);
        c=mix(c,vec3(.19,.245,.48),.54*veil);
        c+=vec3(.18,.113,.087)*max(0.,1.-abs(bank-.49)*5.)*veil;
      }
      float v=.276-y;
      if(v<-.02 || v>.15)return c;
      float chop=sin(v*746.+t*1.84+sin(68.*x+v*177.-t))*.52+.48*sin(v*421.-2.49*t+x*74.);
      float glint=smoothstep(.29,.85,chop);
      float lake=smoothstep(.0,.009,v)*(1.-smoothstep(.081,.14,v));
      float beam=abs(x-.584+.011*sin(v*137.+t*.64)+.006*chop);
      c+=vec3(.33,.34,.49)*glint*exp(-beam*45.)*lake;
      // Keep the boat inside the gap between the two forested headlands.
      float route=fract(t/38.+.57),dx=x-(.24+.52*route);
      float light=smoothstep(.0,.12,route)*(1.-smoothstep(.84,1.,route));
      float dy=v-.024-.0008*chop;
      float hull=(1.-smoothstep(.011,.015,abs(dx)))*(1.-smoothstep(.002,.004,abs(dy)));
      float cabin=(1.-smoothstep(.007,.009,abs(dx)))*(1.-smoothstep(.002,.0036,abs(dy+.005)));
      float panes=smoothstep(.15,.35,fract(dx*230.));
      float mast=(1.-smoothstep(.0004,.0013,abs(dx+.004)))*(1.-smoothstep(.004,.005,abs(dy+.009)));
      float wake=exp(-400.*abs(dy+dx*.09))*smoothstep(.0,.082,.082+dx)*step(dx,0.);
      float shine=exp(-abs(dx+.002*chop)*163.-abs(dy)*72.);
      c=mix(c,vec3(.017,.023,.062),light*max(hull,mast));
      c+=light*(vec3(.84,.39,.094)*(cabin*(.22+.78*panes)+shine*(.18+glint)*smoothstep(0.,.006,dy))
        +vec3(.19,.28,.41)*wake*(.33+glint));
      return c;
    }`;
  const direct={value:false};
  place.nightView.onBeforeCompile=program=>{
    program.uniforms.clock=uniforms.clock;program.uniforms.directView=direct;
    program.fragmentShader='uniform float clock;uniform bool directView;\n'+crossing+program.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      if(directView)diffuseColor.rgb=eveningLake(diffuseColor.rgb,vMapUv,clock);`);
  };
  const emulsion=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,
    vertexShader:`varying vec2 st;void main(){st=.5*position.xy+.5;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D room,depthMap;
      uniform vec2 px;
      uniform float clock,night;
      uniform vec3 cup;
      uniform mat4 invLens,camWorld;
      ${crossing}
      float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float grain(float t){return hash(vec2(t,.633));}
      float ribbon(float x){float k=floor(x);float s=fract(x);return mix(grain(k),grain(k+1.),s*s*(3.-2.*s));}
      float depth(vec2 uv){float z=texture2D(depthMap,uv).x*2.-1.;return 1./(z*invLens[2].w+invLens[3].w);}
      vec3 aurora(vec2 p){
        float t=clock*.11,x=p.x;
        float tilt=.235*x+.41*sin(x*1.64+t)+.18*sin(3.45*x+t*.7)+.047*ribbon(11.*x+t);
        float dy=p.y-tilt;
        float thread=.6+.27*ribbon(48.*x+t*2.)+.22*ribbon(125.*x+t)+.19*sin(8.*x-t);
        float hem=smoothstep(-.085,.07,dy)*exp(-2.15*max(0.,dy));
        float glow=exp(-2.19*abs(dy));
        vec3 color=mix(vec3(.04,.79,.58),vec3(.36,.125,.72),smoothstep(0.,.8,dy));
        return color*(hem*thread+.21*glow)*(.45+.41*ribbon(x*2.24+t));
      }
      float dust(vec2 q,float t){
        vec2 tile=floor(q);float k=hash(tile);vec2 center=.47+.35*vec2(sin(k*27.+t),cos(k*39.+t*1.43));
        return step(.51,k)*exp(-length(fract(q)-center)*(94.-53.*k))*(.67+.33*sin(k*86.+2.*t));
      }
      void main(){
        float dist=depth(st);
        vec4 fragment=invLens*vec4(st*2.-1.,1.,1.);
        vec3 ray=mat3(camWorld)*(fragment.xyz/-fragment.z),eye=camWorld[3].xyz;
        vec3 here=eye+ray*dist;
        vec3 c=texture2D(room,st).rgb;
        // Parallax and occlusion come from the same camera as the selectable objects.
        vec2 glass=eye.xy+ray.xy*((-2.65-eye.z)/ray.z)-vec2(0.,${portrait?'3.30':'3.16'});
        vec2 lake=here.xy-vec2(0.,${portrait?'3.58':'3.44'});
        if(here.z< -6.27){
          vec3 veil=aurora(lake-vec2(0.,1.11))+aurora(lake*vec2(1.31,.84)-vec2(.3,1.2))*.5;
          c+=veil*smoothstep(.02,.76,lake.y)*(.28+night*.76);
          vec2 uv=.5+lake/vec2(2304./1408.,1.)/${portrait?'7.1':'8.3'};
          c=eveningLake(c,uv,clock);
          if(uv.y<.276){
            float v=lake.y*190.;
            float ripple=ribbon(v+clock*.94)*ribbon(v*2.1-clock*.49+lake.x*5.2);
            c+=vec3(.38,.62,1.)*(.014+.042*night)*ripple*(.61+cos(lake.x*3.1+v)*.39);
          }
        }
        // Contact shading: ignore separated silhouettes and distant scenery.
        float occ=0.;vec3 scatter=vec3(0.);
        for(int i=0;i<8;i++){
          float u=float(i);vec2 d=vec2(cos(2.4*u),sin(2.4*u));
          vec2 tap=st+px*d*(1.9+u*.97);
          float lead=dist-depth(tap);
          occ+=smoothstep(.012,.105,lead)*(1.-smoothstep(.15,.64,lead));
          vec3 sampleLight=texture2D(room,st+px*d*(2.+u*1.67)).rgb;
          scatter+=max(sampleLight-vec3(.34),0.);
        }
        c*=max(.56,1.-occ*.098);
        c+=scatter*.023;
        // The shaft is measured along the window's diagonal, breaking at the mullions.
        float band=glass.x-.39*glass.y;
        float shaft=exp(-1.2*pow(abs(band-.59),1.55))*(.54+.46*ribbon(band*4.5));
        // Two shafts at different depths, cut off by nearer furniture.
        float nearBeam=(cup.z-.34-eye.z)/ray.z,farBeam=(-1.85-eye.z)/ray.z;
        float spark=0.;
        if(nearBeam>0. && nearBeam<dist)spark=dust((eye.xy+nearBeam*ray.xy)*6.,clock*.32);
        if(farBeam>0. && farBeam<dist)spark+=dust((eye.xy+farBeam*ray.xy)*3.5,clock*.17)*.7;
        // The window shaft fades at the desks, before the reading lamp takes over.
        c+=vec3(.104,.27,.51)*shaft*(1.-smoothstep(-1.65,.95,here.z))*(.1+night*.15);
        c+=spark*vec3(.91,.66,.32)*(.18+shaft);
        // A curl of vapour, attached to the coffee just above the desk.
        float span=(cup.z-eye.z)/ray.z;
        vec2 puff=eye.xy+span*ray.xy-cup.xy;
        if(span>0. && span<dist+.06 && puff.y>0. && puff.y<.48 && abs(puff.x)<.16){
          float curl=puff.y*17.-clock*1.89;
          float w=.016+.041*puff.y;
          float a=abs(puff.x-.032*sin(curl)-.052*puff.y);
          float b=abs(puff.x+.03*cos(curl*1.16)+.037);
          c+=vec3(.85,.76,.72)*.125*(exp(-a/w)+.43*exp(-b/w))*smoothstep(0.,.074,puff.y)*(1.-smoothstep(.11,.44,puff.y));
        }
        float v=dot(st-.5,st-.5);
        c*=mix(vec3(1.08,.968,.864),vec3(.97,1.,1.08),night)*(1.03-.65*v);
        c=c/(.89+.21*c);c+=vec3(.0015,.0024,.0075);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  });
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),emulsion);screen.frustumCulled=false;film.add(screen);
  const update=place.update;
  place.update=(t,s)=>{
    update(t,s);uniforms.clock.value=t;uniforms.night.value=s.moonlit?1:0;
    if(s.moonlit!==lastNight||s.windowShadow!==lastShadow)dirty=true;
    lastShadow=s.windowShadow;lastNight=s.moonlit;
  };
  place.draw=(gpu,world,camera)=>{
    direct.value=!gpu.capabilities.isWebGL2 || NightQuality.low;
    if(direct.value){dirty=true;gpu.render(world,camera);return;}
    gpu.getDrawingBufferSize(size);
    if(!target){
      target=new T.WebGLRenderTarget(size.x,size.y,{colorSpace:T.SRGBColorSpace,depthTexture:new T.DepthTexture(size.x,size.y)});
      uniforms.room.value=target.texture;uniforms.depthMap.value=target.depthTexture;
    }
    if(!cache||dirty||!pose.equals(camera.matrixWorld)||!lens.equals(camera.projectionMatrix)||target.width!==size.x||target.height!==size.y){
      pose.copy(camera.matrixWorld);lens.copy(camera.projectionMatrix);dirty=false;
      uniforms.invLens.value.copy(camera.projectionMatrixInverse);uniforms.camWorld.value.copy(pose);
      uniforms.px.value.set(1/size.x,1/size.y);
      target.setSize(size.x,size.y);
      for(const o of points)o.visible=false;
      try{gpu.setRenderTarget(target);gpu.render(world,camera);}
      finally{gpu.setRenderTarget(null);for(const o of points)o.visible=true;}
    }
    gpu.render(film,ortho);
  };
  place.dispose=()=>{target?.dispose();screen.geometry.dispose();emulsion.dispose();};
  return place;
};
