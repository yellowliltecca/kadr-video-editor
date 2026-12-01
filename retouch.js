const logoBits=Uint8Array.from(atob("AAAAAPg/AAAAAAAAAOD/AAAAAAAAAID/DwAAAAAAAAD/PwAAAAAAAAD8/wAAAAAAAADw/wcAAAAAAADA/x8AAAAAAAAA//8AAAAAAAAA/P8HAAAAAAAA8P9/AAAAAAAAwP//DwAAAAAAAP//PwAAAAAAAPz//wMAAAAAAPD//w8AAAAAAMD//z8AAAAAAP7///8AAAAAgP////8DAAAAgP////8PAAAAAP////8/AAAAAP7/////AAAAAPz/////AwAAAPj/////DwAAAOD/////PwAAAMD///8/AAAAAAD/////AAAAAAD8////AwAAAADw////DwAAAADg////PwAAAACA/////wAAAAAA/v/x/wMAAAAA+P/H/w8AAAAA4P8H/z8AAAAAgP8f/v8AAAAAAP7//P8DAAAAAPj///8PAAAAAMD///8/AAAAAAD/////AAAAAAD8////AwAAAADg////BwAAAACA////HwAAAAAA/P//fwAAAAAA4P///wAAAAAAAP///wEAAAAAAPj//wMAAAAAAMD//w8AAAAAAAD+/w8AAAAAAADg/x8AAAAAAAAA+AMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwP//f/D/D8B/AP///8H/PwD/Afz//wf//wD8B/D//z/8///3H8D//////////z/////////////8///////////z//////////8P/v//f/////8/+P////z///9/4P////H/////gP///8f/////A/7//z//////H/j////8/////+D////3/////4P//////////x/+/////////3/4///////////h/////+////8H/////z////8fAAAAAAAAAAAA"),c=>c.charCodeAt(0));
const logoEdges=[[39,3,-4],[37,4,-4],[43,4,4],[44,5,4],[42,6,4],[43,7,4],[44,8,4],[45,9,4],[46,10,4],[47,11,4],[51,12,4],[40,13,-4],[38,14,-4],[39,15,-4],[52,16,4],[53,17,4],[30,18,4],[25,19,-4],[43,19,4],[23,20,-4],[42,21,4],[31,22,4],[20,23,-4],[42,24,4],[43,25,4],[21,27,-4],[42,27,4],[43,28,4],[23,29,4],[18,30,-4],[39,30,-4],[19,31,-4],[20,32,-4],[38,32,-4],[24,33,4],[42,33,4],[25,34,4],[20,35,-4],[35,35,-4],[42,36,4],[23,38,-4],[24,39,-4],[23,41,-4],[27,42,-4],[20,53,4],[59,53,-4],[33,54,-4],[60,54,4],[4,55,-4],[22,55,-4],[40,55,4],[61,55,4],[5,56,-4],[35,56,-4],[59,56,4],[6,57,4],[21,57,4],[27,57,4],[36,57,-4],[39,57,-4],[51,57,4],[60,57,-4],[69,57,4],[7,58,-4],[28,58,4],[37,58,4],[46,58,-4],[61,58,-4],[67,58,-4],[8,59,-4],[26,59,4],[38,59,-4],[53,59,4],[6,60,4],[15,60,-4],[27,60,4],[36,60,-4],[45,60,4],[54,60,-4],[66,60,4],[7,61,-4],[22,61,-4],[37,61,4],[46,61,4],[61,61,-4],[8,62,4],[17,62,-4],[38,62,-4],[44,62,-4],[53,62,-4],[65,62,4],[6,63,-4],[24,63,4],[36,63,4],[39,63,-4],[45,63,-4],[63,63,4],[7,64,4],[16,64,-4],[25,64,4],[37,64,-4],[46,64,-4],[61,64,-4],[67,64,4],[8,65,-4],[14,65,-4],[20,65,4],[38,65,4],[44,65,-4],[59,65,4],[6,66,4],[15,66,-4],[36,66,4],[39,66,4],[45,66,-4],[60,66,-4],[7,67,4],[16,67,-4],[28,67,4],[37,67,4],[46,67,-4],[61,67,4],[67,67,4],[8,68,4],[14,68,4],[17,68,-4],[29,68,4],[38,68,4],[47,68,-4],[59,68,4],[68,68,4]];
const alternateLogoEdges=[[24,44,-4],[22,35,4],[21,38,-4],[24,37,4],[51,18,4],[41,8,4],[30,25,4],[22,42,-4],[40,39,4],[42,28,4],[42,24,4],[22,31,4],[42,33,4],[45,12,4],[41,36,4],[40,13,-4],[20,33,-4],[40,30,-4],[40,26,-4],[38,42,4],[40,17,-4],[52,21,4],[40,21,-4],[47,14,4],[39,10,-4],[26,39,4],[39,34,-4],[19,36,-4],[43,10,4],[36,44,4],[24,29,4],[24,33,4],[38,37,-4],[21,28,-4],[31,22,4],[19,30,-4],[38,28,-4],[38,15,-4],[28,46,-4],[38,7,-4],[7,62,4],[64,64,4],[38,62,-4],[7,66,4],[54,64,-4],[25,64,4],[45,64,4],[7,70,4],[21,58,4],[38,66,-4],[60,70,-4],[4,58,-4],[60,59,-4],[15,64,-4],[66,67,4],[38,70,-4],[26,67,4],[16,67,-4],[28,70,4],[47,70,-4],[47,61,-4],[15,70,-4],[34,58,-4],[52,69,4],[66,62,4],[61,65,-4],[52,61,4],[68,70,4],[45,68,-4],[41,58,4],[27,62,4],[21,70,4],[68,60,4],[29,60,4],[36,64,-4],[36,68,-4],[36,60,-4],[20,61,4],[9,59,4],[17,62,-4]];
const alternateLogoBits=Uint8Array.from(atob("AAAAAAAAAAAAAAAAAACAPwAAAAAAwP////8AAADg/////w8AAADg/////wAAAACA///BHwAAAAAAAAAA/wAAAAAAAAAA/AcAAAAAAAAA4B8AAAAAAAAAgH8AAAAAAAAAAP4DAAAAAAAAAPgfAAAAAAAAAOB/AAAAAAAAAID/AwAAAAAAAAD+PwAAAAAAAAD4/wEAAAAAAADg/x8AAAAAAACA//8BAAAAAAAA/v8HAAAAAAAA+P8/AAAAAAAA4P//AAAAAAD4g//9AwAAAAD4D/7HBwAAAADw//gPHAAAAADw/+M/AAAAAADA/4//AAAAAACA/z/+AwAAAAAA/v/4DwAAAAAA/P/jPwAAAAAA8P+H/wAAAAAAwP8D/gMAAAAAAP8D+A8AAAAAAP4H8D8AAAAAAPgfwP8AAAAAAMB/AP8DAAAAAAD/AfwPAAAAAAD8B/A/AAAAAADwD+D/AAAAAADAf+D/AwAAAAAA/sf/BwAAAAAA8P//HwAAAAAAwP//fwAAAAAAAP7//wAAAAAAAPD//wEAAAAAAID//wMAAAAAAAD8/wcAAAAAAADA/w8AAAAAAAAA/g8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAAAAMADgf8YB+D8A4ADA/3kP8P8AgAMA/uM+gP8AAA4AwAP4PPDAPzgcAA/k+8CD/+F4ADz47wEP/4f3APDw/wM8PDz+AcDD/wfw+OD4BwAP/x/A44HnHwA8/P8AjweOfwDw8L8HPD443gPAw/8+8PD/OB4AD//zwIP/4XgAPPyPBw/+g8MDcOAcDhjgBw4H"),c=>c.charCodeAt(0));
// Search in source-video coordinates, independently of the output crop.
function createLogoRetoucher() {
  const clean=document.createElement("canvas"), frame=clean.getContext("2d");
  const tile=document.createElement("canvas"), ctx=tile.getContext("2d",{willReadFrequently:true});
  const patch=document.createElement("canvas"), pc=patch.getContext("2d");
  const scales=[1,.87,1.14,.74,1.3,1.5,.62];
  const templates=[{raw:alternateLogoEdges,bits:alternateLogoBits},{raw:logoEdges,bits:logoBits}].flatMap(v=>scales.map(s=>({s,w:Math.ceil(74*s),h:Math.ceil(72*s),raw:v.raw,bits:v.bits,quick:v.raw.map((_,i)=>i).filter(i=>i%4===0),edges:v.raw.map(([x,y,d])=>[Math.round(x*s),Math.round(y*s),Math.sign(d)*Math.max(1,Math.round(Math.abs(d)*s))])})));
  let previous=[],lastScan=-Infinity,lastTime=-Infinity,lastSource="",lastW=0,lastH=0;
  function grayOf(data) {
    const g=new Uint8Array(data.length/4);
    for(let i=0;i<g.length;i++)g[i]=(data[i*4]+2*data[i*4+1]+data[i*4+2])>>2;
    return g;
  }
  function evaluate(g,w,h,t,x,y,quick=false) {
    if(x<5||y<0||x+t.w+5>=w||y+t.h>=h)return -Infinity;
    let a=0,b=0,na=0,nb=0;
    const es=t.edges, n=quick?t.quick.length:es.length;
    for(let i=0;i<n;i++){
      const j=quick?t.quick[i]:i,[ex,ey,d]=es[j];
      const p=(y+ey)*w+x+ex;
      const v=Math.max(-80,Math.min(80,g[p]-g[p+d]));
      if(t.raw[j][1]<50){a+=v;na++;}else{b+=v;nb++;}
    }
    const aa=a/Math.max(1,na),bb=b/Math.max(1,nb);
    return Math.min(aa,bb)*.65+(aa+bb)*.175;
  }
  function find(g,w,h,right,prior,full) {
    let best=null,score=12;
    function refine(t,x,y,radius=2) {
      for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
        const v=evaluate(g,w,h,t,x+dx,y+dy);
        if(v>score){score=v;best={x:x+dx,y:y+dy,t,score:v};}
      }
    }
    if(prior){
      refine(prior.t,prior.x,prior.y,3);
      if(best&&score>=15)return best;
    }
    if(!full)return best;
    // Keep only strong coarse matches, then refine at individual pixel precision.
    const candidates=[];
    function offer(t,x,y,q){
      if(candidates.length>=30&&q<=candidates[candidates.length-1].q)return;
      candidates.push({t,x,y,q});candidates.sort((a,b)=>b.q-a.q);
      if(candidates.length>30)candidates.pop();
    }
    for(const t of templates){
      const minX=right?Math.max(5,w-t.w-135):5;
      const maxX=right?w-t.w-6:Math.min(65,w-t.w-6);
      for(let y=0;y<h-t.h;y+=3)for(let x=minX;x<=maxX;x+=3){
        const q=evaluate(g,w,h,t,x,y,true);
        if(q>=5)offer(t,x,y,q);
      }
    }
    for(const c of candidates)refine(c.t,c.x,c.y);
    return best&&best.score>=15?best:null;
  }
  function repair(data,g,w,h,hit,left,unit) {
    const {x:ox,y:oy,t}=hit,s=t.s;
    const mask=new Uint8Array(w*h);
    const x0=Math.max(0,ox-3),x1=Math.min(w,ox+t.w+3);
    const y0=Math.max(0,oy-3),y1=Math.min(h,oy+Math.ceil(100*s)+3);
    // Dilate the logo silhouette slightly to include antialiasing and chromatic edges.
    for(let y=y0;y<Math.min(y1,oy+t.h+3);y++)for(let x=x0;x<x1;x++){
      const tx=Math.round((x-ox)/s),ty=Math.round((y-oy)/s);
      let on=false;
      for(let dy=-2;dy<=2&&!on;dy++)for(let dx=-2;dx<=2;dx++){
        const a=tx+dx,b=ty+dy;
        if(a<0||a>=74||b<0||b>=72)continue;
        const n=b*74+a;
        if(t.bits[n>>3]&(1<<(n%8))){on=true;break;}
      }
      if(on)mask[y*w+x]=1;
    }
    // The username can be wider than the logo. Detect its bright strokes rather
    // than painting a solid rectangle over the underlying video.
    const ax0=Math.max(1,ox-Math.round(8*s)),ax1=Math.min(w-1,ox+Math.round(210*s));
    const ay0=Math.max(1,oy+Math.round(70*s)),ay1=Math.min(h-1,oy+Math.round(100*s));
    // Right-aligned usernames extend to the left of the wordmark.
    const right=hit.right;
    const lx=right?Math.max(1,ox-Math.round(160*s)):ax0;
    const rx=right?Math.min(w-1,ox+t.w+Math.round(10*s)):ax1;
    for(let y=ay0;y<ay1;y++)for(let x=lx;x<rx;x++){
      const i=y*w+x;
      const d=Math.max(2,Math.round(3*s));
      const neighbors=[g[y*w+Math.max(0,x-d)],g[y*w+Math.min(w-1,x+d)],g[Math.max(0,y-d)*w+x],g[Math.min(h-1,y+d)*w+x]];
      if(g[i]>=125&&g[i]-Math.min(...neighbors)>20){
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)mask[(y+dy)*w+x+dx]=1;
      }
    }
    // Work on a separate transparent patch; all pixels outside the mask are untouched.
    const out=pc.createImageData(w,h),dst=out.data,src=data.data;
    const loX=Math.min(x0,lx-1),hiX=Math.max(x1,rx+1);
    for(let y=Math.max(0,y0);y<y1;y++)for(let x=Math.max(0,loX);x<Math.min(w,hiX);x++){
      const i=y*w+x;if(!mask[i])continue;
      let l=x,r=x,u=y,b=y;
      while(l>0&&mask[y*w+l])l--;while(r<w-1&&mask[y*w+r])r++;
      while(u>0&&mask[u*w+x])u--;while(b<h-1&&mask[b*w+x])b++;
      const ids=[y*w+l,y*w+r,u*w+x,b*w+x];
      const ds=[x-l,r-x,y-u,b-y];
      let total=0,rr=0,gg=0,bb=0;
      for(let j=0;j<4;j++){if(mask[ids[j]])continue;const weight=1/Math.max(1,ds[j]*ds[j]),p=ids[j]*4;total+=weight;rr+=src[p]*weight;gg+=src[p+1]*weight;bb+=src[p+2]*weight;}
      if(total){const p=i*4;dst[p]=rr/total;dst[p+1]=gg/total;dst[p+2]=bb/total;dst[p+3]=255;}
    }
    patch.width=w;patch.height=h;pc.putImageData(out,0,0);
    frame.drawImage(patch,left,0,w*unit,h*unit);
  }
  return function retouch(video) {
    const vw=video.videoWidth,vh=video.videoHeight;
    if(!vw||!vh)return clean;
    const source=video.currentSrc||video.src||"";
    const time=video.currentTime||0;
    if(vw!==lastW||vh!==lastH||source!==lastSource){
      clean.width=vw;clean.height=vh;lastW=vw;lastH=vh;lastSource=source;
      previous=[];lastScan=-Infinity;lastTime=-Infinity;
    }
    const seek=time<lastTime-.01||Math.abs(time-lastTime)>.5;
    if(seek){previous=[];lastScan=-Infinity;}
    if(time===lastTime&&!seek)return clean;
    frame.drawImage(video,0,0,vw,vh);
    lastTime=time;
    const unit=Math.min(vw,vh)/576;
    const h=Math.round(vh/unit),w=Math.min(Math.floor(vw/unit),245);
    if(h<72||w<90)return clean;
    // Throttle global scans when the watermark is not visible; track the
    // last position on intervening frames. A missed track triggers a new scan.
    const full=time-lastScan>=.20||!Number.isFinite(lastScan);
    if(!full&&!previous.some(Boolean))return clean;
    const next=[];
    for(let side=0;side<2;side++){
      const right=side===1,left=right?vw-w*unit:0;
      tile.width=w;tile.height=h;ctx.drawImage(video,left,0,w*unit,vh,0,0,w,h);
      const data=ctx.getImageData(0,0,w,h),g=grayOf(data.data);
      const hit=find(g,w,h,right,previous[side],full||!!previous[side]);
      next[side]=hit;
      if(hit){hit.right=right;repair(data,g,w,h,hit,left,unit);}
    }
    previous=next;if(full)lastScan=time;
    return clean;
  };
}
