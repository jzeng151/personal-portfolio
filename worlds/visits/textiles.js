// Use the attic artwork as a sewing pattern. Measurements are in the supplied
// portrait's 688 × 647 space. Both sides close on a seam; the reverse samples
// plain fabric, not a second face. Nothing here depends on the viewing camera.
(() => {
  'use strict';
  const perch=window.NVPerch;
  if (!perch) return; // The standalone Wellspring page loads these scripts independently.
  const swatch=new Image(),art=new URL('../assets/night/',document.currentScript.src);
  let loading;
  function load() {
    return new Promise(resolve=>{
      // Let this visit use plain cloth. Only the next shelf should retry.
      const failed=()=>{loading=null;resolve();};
      swatch.onload=()=>resolve();
      swatch.onerror=failed;
      if (location.protocol!=='file:') {
        swatch.src=new URL('sprouts.webp',art).href;
        return;
      }
      // A local image can be displayed in an <img> but not uploaded to WebGL.
      // Reuse the room's embedded portrait for offline previews instead.
      window.NightVisits ||= {artwork:{}};
      const embedded=NightVisits.artwork.study?.sprouts;
      // Don't reuse an embedded image that already failed to load.
      if (embedded && embedded!==swatch.src) {swatch.src=embedded;return;}
      const script=document.createElement('script');
      script.onload=script.onerror=()=>{
        script.remove();
        const src=NightVisits.artwork.study?.sprouts;
        if (src) swatch.src=src;
        else failed(); // An empty script still fires load.
      };
      script.src=new URL('study.js',art).href;
      document.head.append(script);
    });
  }
  Object.defineProperty(perch,'ready',{get:()=>loading ||= load()});

  function pattern(T) {
    const vertices=[],texels=[],lining=[],indices=[];
    // Every part has two poles and closed rings. Join the poles only once so
    // normals are continuous even when the desk is viewed from the side.
    function sew(rows,columns,fit) {
      let previous;
      for(let row=0;row<=rows;row++) {
        const ring=[],pole=!row||row===rows;
        const latitude=Math.PI*row/rows, radius=Math.sin(latitude);
        for(let i=0;i<(pole?1:columns);i++) {
          const a=i*2*Math.PI/columns;
          const [x,y,z,u=x,v=y,backU=0,backV=0,blend=0]=fit(radius*Math.cos(a),-Math.cos(latitude),radius*Math.sin(a));
          ring.push(vertices.length/3);
          vertices.push(x/688-.5,(640-y)/688,z/688);
          texels.push(u/688,1-v/647);
          lining.push(backU/688,1-backV/647,blend);
        }
        if(previous) for(let i=0;i<columns;i++) {
          const j=(i+1)%columns;
          if(previous.length>1) indices.push(previous[i],previous[j],ring[i]??ring[0]);
          if(!pole) indices.push(previous[j]??previous[0],ring[j],ring[i]);
        }
        previous=ring;
      }
    }
    for(const brown of [false,true]) {
      const cx=brown?513:170, cy=473;
      const nose=brown?474:164, billY=brown?438:442;
      sew(28,48,(a,b,c)=>{
        const x=cx+146*a,y=cy+147*b;
        const u=cx+a*140, v=cy+b*140+c*26;
        // Raise the bill under its actual stitching. Keep the image UVs on
        // the rounded front. Blend *colors*, not UVs, at the side seams:
        // interpolating across the photo would repeat the eyes on the back.
        const lift=Math.max(0,1-((u-nose)/30)**2-((v-billY)/27)**2);
        const z=139*c+(c>0?21*lift:0);
        return [x,y,z,u,v,cx+84+23*a,cy+80*b,Math.min(1,Math.max(0,-c*4))];
      });
      for(const side of [-1,1]) {
        sew(8,12,(a,b,c)=>[cx+side*(138+23*b)+12*a,534+32*b,22*c,
          cx+side*(104+8*b)+7*a,533+19*b]);
        sew(8,12,(a,b,c)=>[cx+side*54+17*a,610+30*b,19+25*c+9*b,
          cx+side*54+10*a,603+17*b]);
      }
      // The stalk curves through the leaf and into the top seam of the toy.
      sew(16,12,(a,b,c)=>{
        const f=Math.acos(-b)/Math.PI,y=106+242*f;
        const mid=cx-15+45*Math.sin(Math.PI*f)+(brown?21-14*f:0);
        const r=(13+16*f*f)/Math.max(.001,Math.sin(Math.PI*f))**.8;
        return [mid+r*a,y,r*c,
          brown?544+9*a:196+9*a,206+19*b];
      });
      const leaf=brown?521:151;
      sew(12,28,(a,b,c)=>{
        const x=leaf+139*a,y=78+38*b-33*a+12*a*a-26*c;
        return [x,y,113*c,leaf+117*a,brown?59+20*b-14*a-5*c:76+28*b-30*a+6*a*a-7*c];
      });
      const drop=brown?505:98;
      sew(8,16,(a,b,c)=>[drop+40*a, (brown?44:53)+37*b,26+34*c,
        drop+30*a,(brown?41:54)+23*b]);
      if(brown) {
        for(const side of [-1,1]) sew(10,18,(a,b,c)=>{
          const x=534+side*39+a*42,y=147+b*(42+side*21*a);
          return [x,y,39+23*c,534+side*39+a*35,147+b*(31+side*18*a)];
        });
        sew(8,12,(a,b,c)=>[534+15*a,145+15*b,55+14*c]);
      }
    }
    const fabric=new T.BufferGeometry();
    fabric.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    fabric.setAttribute('uv',new T.Float32BufferAttribute(texels,2));
    fabric.setAttribute('lining',new T.Float32BufferAttribute(lining,3));
    fabric.setIndex(indices);fabric.computeVertexNormals();
    return fabric;
  }

  perch.textiles=(T,image=swatch)=>{
    const map=image.naturalWidth ? new T.Texture(image) : null;
    if(map) {map.needsUpdate=true;map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;}
    const cloth=new T.MeshStandardMaterial({map,roughness:1,emissiveMap:map,
      emissive:map?0xffffff:0x78623b,emissiveIntensity:image===swatch ? .68 : .38});
    if(map) cloth.onBeforeCompile=shader=>{
      shader.vertexShader='attribute vec3 lining; varying vec3 backPatch;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\nbackPatch = lining;');
      shader.fragmentShader='varying vec3 backPatch;\n'+shader.fragmentShader
        .replace('#include <map_fragment>',`vec3 thread=mix(texture2D(map,vMapUv).rgb,
          texture2D(map,backPatch.xy).rgb,backPatch.z); diffuseColor.rgb *= thread;`)
        .replace('#include <emissivemap_fragment>','totalEmissiveRadiance *= thread;');
    };
    const pair=new T.Mesh(pattern(T),cloth);
    pair.name='Korpokkur & Chocorpokkur';
    pair.castShadow=pair.receiveShadow=true;
    return pair;
  };
})();
