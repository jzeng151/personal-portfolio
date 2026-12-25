// Only for pixel comparisons. Multisampling produces inconsistent coverage
// at subpixel edges on repeat visits. Ordinary journeys use the real defaults.
function singleSample(page){
  return page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,options){
      return get.call(this,kind,kind.startsWith('webgl')?{...options,antialias:false}:options);
    };
  });
}

// The browser can still round a color channel one shade differently when
// compositing the translucent gradient over the canvas.
async function sameView(page,first,second){
  if(first.equals(second)) return true;
  return page.evaluate(async shots=>{
    const [a,b]=await Promise.all(shots.map(async data=>{
      const image=new Image();
      image.src='data:image/png;base64,'+data;
      await image.decode();
      const canvas=document.createElement('canvas');
      canvas.width=image.width;canvas.height=image.height;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(image,0,0);
      return ctx.getImageData(0,0,image.width,image.height);
    }));
    return a.width===b.width && a.height===b.height &&
      a.data.every((channel,i)=>Math.abs(channel-b.data[i])<=1);
  },[first.toString('base64'),second.toString('base64')]);
}
module.exports={singleSample,sameView};
