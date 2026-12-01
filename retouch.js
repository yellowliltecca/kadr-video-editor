const logoBits=Uint8Array.from(atob("AAAAAPg/AAAAAAAAAOD/AAAAAAAAAID/DwAAAAAAAAD/PwAAAAAAAAD8/wAAAAAAAADw/wcAAAAAAADA/x8AAAAAAAAA//8AAAAAAAAA/P8HAAAAAAAA8P9/AAAAAAAAwP//DwAAAAAAAP//PwAAAAAAAPz//wMAAAAAAPD//w8AAAAAAMD//z8AAAAAAP7///8AAAAAgP////8DAAAAgP////8PAAAAAP////8/AAAAAP7/////AAAAAPz/////AwAAAPj/////DwAAAOD/////PwAAAMD///8/AAAAAAD/////AAAAAAD8////AwAAAADw////DwAAAADg////PwAAAACA/////wAAAAAA/v/x/wMAAAAA+P/H/w8AAAAA4P8H/z8AAAAAgP8f/v8AAAAAAP7//P8DAAAAAPj///8PAAAAAMD///8/AAAAAAD/////AAAAAAD8////AwAAAADg////BwAAAACA////HwAAAAAA/P//fwAAAAAA4P///wAAAAAAAP///wEAAAAAAPj//wMAAAAAAMD//w8AAAAAAAD+/w8AAAAAAADg/x8AAAAAAAAA+AMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwP//f/D/D8B/AP///8H/PwD/Afz//wf//wD8B/D//z/8///3H8D//////////z/////////////8///////////z//////////8P/v//f/////8/+P////z///9/4P////H/////gP///8f/////A/7//z//////H/j////8/////+D////3/////4P//////////x/+/////////3/4///////////h/////+////8H/////z////8fAAAAAAAAAAAA"),c=>c.charCodeAt(0));
const logoEdges=[[39,3,-4],[37,4,-4],[43,4,4],[44,5,4],[42,6,4],[43,7,4],[44,8,4],[45,9,4],[46,10,4],[47,11,4],[51,12,4],[40,13,-4],[38,14,-4],[39,15,-4],[52,16,4],[53,17,4],[30,18,4],[25,19,-4],[43,19,4],[23,20,-4],[42,21,4],[31,22,4],[20,23,-4],[42,24,4],[43,25,4],[21,27,-4],[42,27,4],[43,28,4],[23,29,4],[18,30,-4],[39,30,-4],[19,31,-4],[20,32,-4],[38,32,-4],[24,33,4],[42,33,4],[25,34,4],[20,35,-4],[35,35,-4],[42,36,4],[23,38,-4],[24,39,-4],[23,41,-4],[27,42,-4],[20,53,4],[59,53,-4],[33,54,-4],[60,54,4],[4,55,-4],[22,55,-4],[40,55,4],[61,55,4],[5,56,-4],[35,56,-4],[59,56,4],[6,57,4],[21,57,4],[27,57,4],[36,57,-4],[39,57,-4],[51,57,4],[60,57,-4],[69,57,4],[7,58,-4],[28,58,4],[37,58,4],[46,58,-4],[61,58,-4],[67,58,-4],[8,59,-4],[26,59,4],[38,59,-4],[53,59,4],[6,60,4],[15,60,-4],[27,60,4],[36,60,-4],[45,60,4],[54,60,-4],[66,60,4],[7,61,-4],[22,61,-4],[37,61,4],[46,61,4],[61,61,-4],[8,62,4],[17,62,-4],[38,62,-4],[44,62,-4],[53,62,-4],[65,62,4],[6,63,-4],[24,63,4],[36,63,4],[39,63,-4],[45,63,-4],[63,63,4],[7,64,4],[16,64,-4],[25,64,4],[37,64,-4],[46,64,-4],[61,64,-4],[67,64,4],[8,65,-4],[14,65,-4],[20,65,4],[38,65,4],[44,65,-4],[59,65,4],[6,66,4],[15,66,-4],[36,66,4],[39,66,4],[45,66,-4],[60,66,-4],[7,67,4],[16,67,-4],[28,67,4],[37,67,4],[46,67,-4],[61,67,4],[67,67,4],[8,68,4],[14,68,4],[17,68,-4],[29,68,4],[38,68,4],[47,68,-4],[59,68,4],[68,68,4]];
// Coordinates below use a 576-pixel short edge. Only the generic note and
// wordmark have a fixed shape. The account line can vary in length.
function createLogoRetoucher() {
  const clean=document.createElement("canvas"), frame=clean.getContext("2d");
  const tile=document.createElement("canvas"), context=tile.getContext("2d",{willReadFrequently:true});
  const height=110;
  function repair(video, corner, scale, width) {
    tile.width=width;tile.height=height;
    const right=corner==="right";
    const left=right?video.videoWidth-width*scale:0;
    const top=right?video.videoHeight-height*scale:0;
    context.drawImage(video,left,top,width*scale,height*scale,0,0,width,height);
    const pixels=context.getImageData(0,0,width,height),data=pixels.data;
    const gray=new Uint8Array(width*height);
    for(let i=0;i<gray.length;i++)gray[i]=(data[4*i]+2*data[4*i+1]+data[4*i+2])/4;
    const anchorX=right?width-81:8,anchorY=right?height-101:7;
    let score=-Infinity,ox=anchorX,oy=anchorY;
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
      let total=0;
      for(const [x,y,delta] of logoEdges){
        const i=(anchorY+dy+y)*width+anchorX+dx+x;
        total+=Math.max(-80,Math.min(80,gray[i]-gray[i+delta]));
      }
      if(total>score){score=total;ox=anchorX+dx;oy=anchorY+dy;}
    }
    if(score/logoEdges.length<12)return false;
    const mask=new Uint8Array(gray.length);
    for(let y=0;y<72;y++)for(let x=0;x<74;x++){
      const n=y*74+x;
      if(logoBits[n>>3]&(1<<(n%8)))mask[(oy+y)*width+ox+x]=1;
    }
    const labelStart=right?3:6,labelEnd=right?width-3:width-2;
    for(let y=oy+71;y<Math.min(height-1,oy+97);y++)mask.fill(1,y*width+labelStart,y*width+labelEnd);
    // Interpolate only covered pixels from the closest unaffected samples.
    // The full-resolution source stays unchanged everywhere else.
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const i=y*width+x;
      if(!mask[i]){data[i*4+3]=0;continue;}
      let l=x,r=x,t=y,b=y;
      while(l>0&&mask[y*width+l])l--;while(r<width-1&&mask[y*width+r])r++;
      while(t>0&&mask[t*width+x])t--;while(b<height-1&&mask[b*width+x])b++;
      const ids=[y*width+l,y*width+r,t*width+x,b*width+x];
      const weights=[x-l,r-x,y-t,b-y].map((n,j)=>mask[ids[j]]?0:1/Math.max(1,n*n));
      const sum=weights.reduce((a,b)=>a+b,0);
      if(!sum){data[i*4+3]=0;continue;}
      for(let k=0;k<3;k++)data[i*4+k]=ids.reduce((v,n,j)=>v+data[n*4+k]*weights[j],0)/sum;
    }
    context.putImageData(pixels,0,0);
    frame.drawImage(tile,left,top,width*scale,height*scale);
    return true;
  }
  return function retouch(video,percent) {
    if(clean.width!==video.videoWidth||clean.height!==video.videoHeight){
      clean.width=video.videoWidth;clean.height=video.videoHeight;
    }
    frame.drawImage(video,0,0);
    const scale=Math.min(clean.width,clean.height)/576;
    const width=Math.max(102,Math.round(576*percent/100)+6);
    repair(video,"left",scale,width);repair(video,"right",scale,width);
    return clean;
  };
}

