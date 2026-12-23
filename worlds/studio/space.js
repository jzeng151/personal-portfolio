// Occultations. Five surface studies on the existing projections and hit volumes.
window.NightStudio.space = function space(T, scene, ctx, base) {
  const place=base();
  const time={value:0},orbits=[];
  // A sidereal track behind the chart: distant dust barely moves, the
  // nearer points cross it at different rates. Never move a project label.
  const dust=scene.background,origin=dust.offset.clone();
  dust.repeat.multiplyScalar(.964);
  orbits.push(t=>{
    const drift=Math.sin(t*.075);
    dust.offset.set(origin.x+.018+.016*drift,origin.y+.018+.009*Math.sin(t*.053));
    place.disk.rotation.z=t*.051;
  });
  for(const stars of scene.children.filter(o=>o.isPoints)){
    const travel=stars.material.size*.031;
    orbits.push(t=>{stars.rotation.y=travel*Math.sin(t*.147);});
    stars.material.onBeforeCompile=shader=>{
      shader.uniforms.time=time;
      shader.vertexShader='uniform float time;\n'+shader.vertexShader.replace('#include <color_vertex>',`
        #include <color_vertex>
        float phase=dot(position,vec3(18.21,29.17,6.34));
        float glint=pow(max(0.,cos(time*(.7+.25*sin(phase))+phase)),6.);
        vColor.rgb*=.69+1.65*glint;`);
    };
  }
  const bodies={planet:0,soilsense:1,popengine:2,betwixt:3,renshuu:4};
  for(const system of scene.children){
    const index=bodies[system.userData.destination];
    if(index===undefined)continue;
    const globe=system.children.find(o=>o.material?.uniforms?.tex);
    const m=globe.material;
    m.uniforms.time=time;
    const longitude=globe.rotation.y,speed=[0,.043,.057,.028,.036][index];
    orbits.push(t=>{globe.rotation.y=longitude+t*speed;});
    if(index===1){
      const satellite=system.children.find(o=>o.isGroup),radius=globe.geometry.parameters.radius;
      orbits.push(t=>{
        const a=t*.32;
        satellite.position.set(radius*(.96*Math.cos(a)-.22*Math.sin(a)),
          radius*(.79*Math.cos(a)+.25*Math.sin(a)),radius*(.26*Math.cos(a)+1.29*Math.sin(a)));
        satellite.rotation.z=.59+.31*Math.sin(a);
      });
    }
    m.defines={BODY:index};
    m.fragmentShader=`
      uniform sampler2D tex;
      uniform float time;
      uniform vec3 hue;
      varying vec2 vUv;
      varying vec3 N,V;
      float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float noise(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);}
      void main(){
        vec3 n=normalize(N),v=normalize(V),l=normalize(vec3(-.93,.77,.36));
        float d=dot(n,l),facing=max(0.,dot(n,v)),rim=1.-facing;
        vec3 albedo=texture2D(tex,vUv).rgb;
        float light=smoothstep(-.18,.38,d);
        vec3 c=albedo*vec3(.018,.04,.092)+albedo*light*(.19+1.17*max(d,0.));
        c+=pow(rim,3.)*hue*(.145+1.22*light)+pow(rim,7.)*light*vec3(.7,.93,1.);
        #if BODY==0
          // Broad pixel clouds, a lavender terminator and starry night side.
          vec2 st=floor(n.xy*29.)/29.;
          float crest=noise(st*vec2(5.,12.))+.42*noise(st*18.);
          float g=dot(vec3(st,sqrt(max(.0,1.-dot(st,st)))),l);
          vec3 ocean=mix(vec3(.009,.023,.117),vec3(.045,.43,.75),step(.08,g));
          vec3 land=mix(vec3(.091,.049,.29),vec3(.04,.75,.52),step(.11,g));
          vec3 pixel=mix(ocean,land,step(.69,crest));
          pixel=mix(pixel,vec3(.45,1.,.72),step(.94,crest)*step(.4,g));
          pixel=mix(pixel,mix(vec3(.76,.117,.38),vec3(1.,.64,.4),step(.12,g)),step(.82,noise(st*vec2(3.4,31.)-vec2(floor(time*3.)*.12,0.))));
          c=pixel*(.41+.74*step(.41,g)+.28*step(.75,g));
          c+=(vec3(.08,.43,.55)*step(.65,rim)+vec3(.36,.66,.66)*step(.84,rim))*(.22+.78*light);
          if(hash(st*29.)>.985&&g<.28)c=vec3(1.,.67,.31);
        #elif BODY==1
          float ocean=clamp((albedo.b-albedo.r)*4.,0.,1.);
          c+=vec3(.2,.57,1.)*pow(rim,2.)*smoothstep(-.32,.22,d);
          c+=vec3(1.,.77,.5)*ocean*pow(max(0.,dot(n,normalize(v+l))),60.)*.72;
        #elif BODY==2
          vec2 grid=vec2(vUv.x*149.,vUv.y*100.);
          float roads=1.-smoothstep(.0,.13,min(abs(fract(grid.x)-.5),abs(fract(grid.y)-.5)));
          c+=vec3(1.,.29,.067)*roads*pow(albedo.r,.75)*(.16+.84*hash(floor(grid)));
          c+=.3*albedo*vec3(1.,.73,.28);
        #elif BODY==3
          // The same meridian cuts the habitable and ashen halves of Wellspring.
          float seam=n.x+n.y*.19+.02*sin(n.y*21.);
          float coast=noise(vUv*vec2(24.,13.))+.32*noise(vUv*66.)+.14*noise(vUv*137.);
          vec3 green=mix(vec3(.006,.126,.2),vec3(.22,.48,.21),smoothstep(.54,.62,coast));
          green=mix(green,vec3(.92,.60,.125),smoothstep(.76,.83,coast));
          vec3 summer=mix(green,vec3(1.,.89,.65),smoothstep(.87,1.18,coast))*max(.1,d*1.41);
          summer+=vec3(1.,.63,.16)*(.09+.85*light)*pow(rim,2.3);
          vec3 winter=vec3(.06,.049,.109)+vec3(.34,.37,.4)*coast*coast*(.19+.44*max(0.,d));
          winter+=albedo*vec3(1.29,.92,.59)+vec3(.22,.49,.89)*pow(rim,3.);
          c=mix(summer,winter,smoothstep(-.01,.01,seam));
          c+=vec3(.98,.54,.25)*(.66*exp(-abs(seam)*110.)+.14*exp(-abs(seam)*13.));
        #else
          float ribbons=sin(vUv.y*161.+noise(vUv*15.)*8.);
          c=c*vec3(1.13,.97,1.18)+vec3(.06,.018,.09)+vec3(.16,.049,.058)*smoothstep(.52,.92,ribbons)*light;
        #endif
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`;
    m.needsUpdate=true;
  }
  // The anchors never move; only the planet surfaces and satellite orbit.
  place.update=t=>{time.value=t;for(const orbit of orbits)orbit(t);};
  return place;
};
