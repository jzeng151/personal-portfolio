// Only the water remembers the buildings. The bridge is empty above it.
window.NightVisits.buildRiver = function buildRiver(T,scene,context) {
  const {model,at,lights,surface,glow,pickModel,animation,random,finish}=NightVisits.makeSet(T,scene,context);
  lights(0xadddf6,0x3a5369,0xcefaff,2);
  surface((x,y)=>{
    const stone=Math.max((Math.abs(x-554)-274)/232,(172-y)/357);
    const water=(y-278)/214;
    const bridge = x>575 && x<899 && y>224 ? .235 : 0;
    return 1/Math.max(.16,stone,water,bridge);
  },`
    float lake=smoothstep(289.,323.,p.y)*smoothstep(260.,438.,p.x);
    float ripples=sin(p.y*1.2-time*1.77+sin(p.x*.06))+.63*sin(p.y*.52+time*1.27);
    vec2 offset=lake*vec2(ripples*.98,sin(time+p.x*.038)*.45);
    color=texture2D(painting,film(p+offset)).rgb;
    vec2 beam=p-vec2(771.,0.);beam.x+=beam.y*.45;
    float rays=spot(beam,vec2(85.,269.))*(.065+.034*sin(time*.52+beam.x*.052));
    color+=vec3(.58,.86,1.)*rays;
    float mist=spot(p-vec2(530.+sin(time*.19)*112.,273.),vec2(187.,30.));
    color+=vec3(.075,.104,.129)*mist;
    float memory=step(1.5,choice);
    color+=vec3(1.,.58,.2)*memory*lake*max(color.r-color.b,0.)*.84;
    color+=vec3(.19,.115,.053)*memory*spot(p-vec2(705.,496.),vec2(46.,104.));
    color+=vec3(.25,.156,.07)*step(.5,choice)*(1.-memory)*spot(p-vec2(774.,250.),vec2(68.,26.));
  `);
  const boat=model(NightVisits.ferry(T),608,302,1.38);
  // Point-light falloff is in world units, not the model's centimetres.
  boat.traverse(o=>{if(o.isPointLight){o.intensity*=boat.scale.x**2;o.distance*=boat.scale.x;}});
  pickModel(boat);
  // Reflect the actual hull and traveler, but not the point light itself.
  const mirror=boat.clone(),lamps=[];
  const rippleTime={value:0};
  const reflection=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{time:rippleTime},
    vertexShader:`varying float depth;
      void main(){depth=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying float depth;uniform float time;
      void main(){float band=sin(gl_FragCoord.y*1.32+sin(gl_FragCoord.x*.14)+time*2.3);
        float fade=smoothstep(0.,60.,depth);
        gl_FragColor=vec4(.015,.052,.085,.82-fade*(.37+.26*band));}`});
  mirror.traverse(o=>{if(o.isLight)lamps.push(o);if(o.isMesh)o.material=reflection;});
  lamps.forEach(o=>o.removeFromParent());mirror.scale.y*=-.91;scene.add(mirror);
  const fire=glow(625,272,1.26,54,0xff9f25,.8),wake=glow(625,333,1.26,49,0xff9825,.54);
  const particles=new T.BufferGeometry();
  particles.setFromPoints(Array.from({length:220},()=>at(483+random()*377,random()*285,.84+random()*2.2)));
  const dust=new T.Points(particles,new T.PointsMaterial({color:0xf3f9ff,size:.027,transparent:true,opacity:.39,depthWrite:false}));scene.add(dust);
  animation.push((t,state,crossing)=>{
    rippleTime.value=t;
    const x=608+crossing*43+6*Math.sin(t*.28),y=302-3*crossing+1.1*Math.sin(t*1.21);
    boat.position.copy(at(x,y,1.38));boat.rotation.z=.014*Math.sin(t*1.5);
    mirror.position.copy(boat.position);mirror.rotation.z=-boat.rotation.z;
    fire.position.copy(at(x+17,y-30,1.26));fire.material.opacity=.86+.08*Math.sin(t*6.8);
    wake.position.copy(at(x+17+Math.sin(t*2),y+27,1.26));wake.scale.x=.175+.026*Math.cos(t*3);
    dust.position.set(.24*Math.sin(t*.27),.14*Math.cos(t*.13),0);
  });
  return finish();
};
