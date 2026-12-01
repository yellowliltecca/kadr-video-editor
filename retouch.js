/* Local video retouch. Detection runs on normalized coordinates; reconstruction
   is limited to a small native-resolution region. No uploads or external CDN. */
const KADR_LOGO_PAIRS=[[27,39,3,-3],[46,12,3,-3],[24,41,-3,3],[27,43,-3,3],[50,15,3,-3],[22,37,-3,3],[53,17,3,-3],[43,7,3,-3],[31,22,3,-3],[31,40,0,-4],[43,34,4,0],[50,19,0,4],[43,29,4,0],[31,44,-3,3],[43,25,4,0],[25,35,4,0],[47,17,0,4],[40,18,-4,0],[40,12,-4,0],[40,32,-4,0],[43,21,4,0],[40,23,-4,0],[40,27,-4,0],[21,33,-4,0],[35,40,-3,-3],[24,25,-3,-3],[22,28,-3,-3],[26,28,3,3],[9,57,0,-4],[67,67,-3,3],[22,68,0,4],[8,61,4,0],[61,68,3,3],[61,57,4,0],[55,65,-4,0],[39,57,0,-4],[28,67,4,0],[8,67,-4,0],[5,57,0,-4],[65,63,4,0],[47,66,3,-3],[39,68,3,3],[39,64,3,3],[47,61,3,3],[35,57,-4,0],[61,62,3,-3],[53,68,-3,-3],[26,64,4,0],[17,68,0,4],[53,60,3,-3],[22,57,3,-3],[28,60,3,-3],[17,64,-4,0],[17,57,0,-4],[22,62,-3,-3],[67,60,0,-4]];
const KADR_LOGO_COLORS=[[36,38,1],[25,23,1],[23,25,1],[21,27,1],[39,7,1],[39,18,1],[20,30,1],[39,21,1],[39,10,1],[45,27,-1],[45,24,-1],[45,30,-1],[27,32,-1],[45,38,-1],[27,29,-1],[41,43,-1],[45,33,-1],[39,45,-1]];
const KADR_LOGO_MASK=Uint8Array.from(atob("AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgfwAAAAAAAAAA/wcAAAAAAAAA+H8AAAAAAAAAwP8DAAAAAAAAAP4/AAAAAAAAAPD/AQAAAAAAAID/HwAAAAAAAAD8/wEAAAAAAADg/x8AAAAAAAAA//8HAAAAAAAA+P9/AAAAAAAAwP//DwAAAAAAAP7/fwAAAAAAAPD//wcAAAAAAIf//z8AAAAAAP/9//8BAAAAAP7///8PAAAAAPj///9/AAAAAPD/////AwAAAMD/////HwAAAAD//////wAAAAD4/////wcAAADg////Dw8AAAAA////fwAAAAAA/P///wMAAAAA4P///x8AAAAAAP////8AAAAAAPj///8DAAAAAMD///8fAAAAAAD/f/D/AAAAAAD4/8H/BwAAAADA/w/+PwAAAAAA/H/8/wEAAAAA4P/3/w8AAAAAAP///38AAAAAAPj///8DAAAAAMD///8fAAAAAAD+////AAAAAADA////BwAAAAAA/P//PwAAAAAAwP///wAAAAAAAPz//wMAAAAAAMD//x8AAAAAAAD8/z8AAAAAAACA//8BAAAAAAAA8P8BAAAAAAAAgP8PAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD8H3gA/w8AfADw//8P/P8B8AeA//9/4P8PgD8A/P//g/9/APwB4P//H/z///cPAP//////////f/j//////////wP//////////x/w9////P///3+Av///4/////8B/P3/D/////8H4O//f/j/8/8/AH///8f/////A/j7/z/+////P8Df///j/////wH+/v8//////x/w9///+f////+Av///z9////8H/P3/f/78v78/wM//+fGD//z4AQAAAAAAAAAAAAAAAAAAAAAAAAA="),c=>c.charCodeAt(0));
const kadrClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function createKadrDetector(){
  const scales=[1,.85,1.15,.7,1.35,1.55,.55,1.8];
  function detect(rgba,w,h,previous){
    const gray=new Uint8Array(w*h),cyan=new Int16Array(w*h),pink=new Int16Array(w*h);
    for(let i=0,p=0;i<gray.length;i++,p+=4){
      const r=rgba[p],g=rgba[p+1],b=rgba[p+2];
      gray[i]=(r+2*g+b)>>2;cyan[i]=Math.min(g,b)-r;pink[i]=r-Math.max(g,b);
    }
    const templates=scales.map(s=>({
      s,size:Math.round(75*s),
      pairs:KADR_LOGO_PAIRS.map(([x,y,dx,dy])=>[Math.round(y*s)*w+Math.round(x*s),Math.round((y+dy)*s)*w+Math.round((x+dx)*s)]),
      colors:KADR_LOGO_COLORS.map(([x,y,sign])=>[Math.round(y*s)*w+Math.round(x*s),sign])
    }));
    function score(t,x,y,quick){
      if(x<0||y<0||x+t.size>w||y+t.size>h)return -Infinity;
      const p=y*w+x, step=quick?4:1;let a=0,b=0,c=0;
      for(let j=0;j<56;j+=step){
        const q=t.pairs[j],d=kadrClamp(gray[p+q[0]]-gray[p+q[1]],-80,80);
        if(j<28)a+=d;else b+=d;
      }
      a/=28/step;b/=28/step;
      if(quick&&(a<7||b<7))return -Infinity;
      const cs=quick?3:1;
      for(let j=0;j<18;j+=cs){const q=t.colors[j];c+=kadrClamp((q[1]>0?cyan:pink)[p+q[0]],-30,90);}
      c/=18/cs;
      if(!quick&&(a<12||b<12||(c<8&&Math.min(a,b)<36)))return -Infinity;
      return Math.min(a,b)*.7+(a+b)*.15+kadrClamp(c,0,65)*.32;
    }
    let best=null,high=38;
    function refine(t,x,y,r){
      for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
        const s=score(t,x+dx,y+dy,false);
        if(s>high){high=s;best={x:x+dx,y:y+dy,s:t.s,score:s,right:x+dx>w/2};}
      }
    }
    if(previous){
      const t=templates.find(t=>t.s===previous.s);
      if(t){
        const stable=score(t,previous.x,previous.y,false);
        if(stable>=48)return {...previous,score:stable};
        refine(t,previous.x,previous.y,3);
        if(high>=48)return best;
      }
    }
    for(const t of templates){
      if(t.size>w||t.size>h)continue;
      for(const right of [false,true]){
        const lo=right?Math.max(0,w-t.size-145):0,hi=right?w-t.size:Math.min(w-t.size,105);
        const candidates=[];
        for(let y=0;y<=h-t.size;y+=3)for(let x=lo;x<=hi;x+=3){
          const q=score(t,x,y,true);
          if(q<18||!Number.isFinite(q))continue;
          if(candidates.length>=5&&q<=candidates[4].q)continue;
          candidates.push({x,y,q});candidates.sort((a,b)=>b.q-a.q);if(candidates.length>5)candidates.pop();
        }
        for(const v of candidates)refine(t,v.x,v.y,2);
      }
    }
    return best;
  }
  return detect;
}
function createLogoRetoucher(){
  const clean=document.createElement("canvas"), frame=clean.getContext("2d",{willReadFrequently:true});
  const sample=document.createElement("canvas"), sc=sample.getContext("2d",{willReadFrequently:true});
  const detect=createKadrDetector();
  let hit=null,lastTime=-Infinity,lastScan=-Infinity,lastSource="",lastW=0,lastH=0,learned=null;
  function repair(vw,vh,u,hit){
    const s=hit.s, right=hit.right, ox=hit.x*u,oy=hit.y*u, k=s*u;
    const px=Math.max(0,Math.floor(ox-(right?112:5)*k)-8),py=Math.max(0,Math.floor(oy)-8);
    const ex=Math.min(vw,Math.ceil(ox+(right?80:185)*k)+8),ey=Math.min(vh,Math.ceil(oy+106*k)+8);
    const w=ex-px,h=ey-py;if(w<3||h<3)return;
    const image=frame.getImageData(px,py,w,h),src=image.data, mask=new Uint8Array(w*h);
    const gray=new Uint8Array(w*h);
    for(let i=0;i<gray.length;i++)gray[i]=(src[i*4]+2*src[i*4+1]+src[i*4+2])>>2;
    const lx=(ox-px)/k,ly=(oy-py)/k;
    const mark=(x,y,r=1)=>{for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const a=x+dx,b=y+dy;if(a>=0&&a<w&&b>=0&&b<h)mask[b*w+a]=1;}};
    const rad=Math.max(1,Math.round(k*1.4));
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const tx=Math.round(x/k-lx),ty=Math.round(y/k-ly);
      if(tx>=0&&tx<75&&ty>=0&&ty<75){const n=ty*75+tx;if(KADR_LOGO_MASK[n>>3]&(1<<(n%8)))mark(x,y,rad);}
    }
    // Learn the account glyphs from high-contrast dark frames. Right and left
    // versions share the same username but use different text alignment.
    const start=right?-110:0,end=right?76:185;
    const ink=[];let dark=0,total=0,minX=Infinity,maxX=-Infinity;
    for(let ty=75;ty<=104;ty++)for(let tx=start;tx<end;tx++){
      const x=Math.round((lx+tx)*k),y=Math.round((ly+ty)*k);
      if(x<1||x>=w-1||y<1||y>=h-1)continue;
      const g=gray[y*w+x];total++;if(g<55)dark++;
      if(g>105){ink.push([tx,ty]);minX=Math.min(minX,tx);maxX=Math.max(maxX,tx);}
    }
    if(total&&dark/total>.77&&ink.length>25&&ink.length<total*.32&&maxX-minX>=20&&maxX-minX<170&&hit.score>=65){
      learned={points:ink.map(([x,y])=>[x-minX,y]),width:maxX-minX};
    }
    if(learned){
      const anchor=right?73:3;
      for(const [x,y] of learned.points){
        // Stored points are left-aligned canonically, regardless of where learned.
        const tx=anchor+x-(right?learned.width:0);
        mark(Math.round((lx+tx)*k),Math.round((ly+y)*k),Math.max(1,Math.round(2*k)));
      }
    } else {
      // Conservative fallback: only bright, locally contrasting text strokes.
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const ty=y/k-ly,tx=x/k-lx;
        if(ty<75||ty>104||tx<start||tx>=end)continue;
        const i=y*w+x,d=Math.max(2,Math.round(3*k));
        const near=Math.min(gray[y*w+Math.max(0,x-d)],gray[y*w+Math.min(w-1,x+d)],gray[Math.max(0,y-d)*w+x],gray[Math.min(h-1,y+d)*w+x]);
        if(gray[i]>125&&gray[i]-near>27)mark(x,y,rad);
      }
    }
    // Seed covered pixels from the surrounding unmasked pixels, then perform
    // bounded edge-aware harmonic inpainting. No changes outside the mask.
    const ids=[], work=new Float32Array(src.length);
    work.set(src);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=y*w+x;if(!mask[i])continue;ids.push(i);
      let l=x,r=x,t=y,b=y;
      while(l>0&&mask[y*w+l])l--;while(r<w-1&&mask[y*w+r])r++;
      while(t>0&&mask[t*w+x])t--;while(b<h-1&&mask[b*w+x])b++;
      const ns=[y*w+l,y*w+r,t*w+x,b*w+x],ds=[x-l,r-x,y-t,b-y];
      let total=0;const sum=[0,0,0];
      for(let j=0;j<4;j++){if(mask[ns[j]])continue;const q=1/Math.max(1,ds[j]*ds[j]);total+=q;for(let c=0;c<3;c++)sum[c]+=q*src[4*ns[j]+c];}
      if(total)for(let c=0;c<3;c++)work[i*4+c]=sum[c]/total;
    }
    for(let iter=0;iter<10;iter++)for(let n=0;n<ids.length;n++){
      const i=ids[iter%2?ids.length-1-n:n],x=i%w,y=Math.floor(i/w);
      const neighbors=[y*w+Math.max(0,x-1),y*w+Math.min(w-1,x+1),Math.max(0,y-1)*w+x,Math.min(h-1,y+1)*w+x];
      for(let c=0;c<3;c++){let a=0;for(const j of neighbors)a+=work[j*4+c];work[4*i+c]=a*.25;}
    }
    for(const i of ids)for(let c=0;c<3;c++)src[i*4+c]=work[i*4+c];
    frame.putImageData(image,px,py);
  }
  return function retouch(video){
    const vw=video.videoWidth,vh=video.videoHeight;if(!vw||!vh||video.readyState<2)return clean;
    const source=video.currentSrc||video.src||"",time=video.currentTime||0;
    if(vw!==lastW||vh!==lastH||source!==lastSource){
      clean.width=vw;clean.height=vh;lastW=vw;lastH=vh;lastSource=source;
      hit=null;learned=null;lastTime=-Infinity;lastScan=-Infinity;
    }
    if(time===lastTime)return clean;
    if(time<lastTime||time-lastTime>.5){hit=null;lastScan=-Infinity;}
    lastTime=time;
    frame.drawImage(video,0,0,vw,vh);
    const u=Math.min(vw,vh)/576,w=Math.round(vw/u),h=Math.round(vh/u);
    if(w>4096||h>4096)return clean;
    if(!hit&&time-lastScan<.1)return clean;
    if(sample.width!==w||sample.height!==h){sample.width=w;sample.height=h;}
    sc.drawImage(video,0,0,w,h);
    const data=sc.getImageData(0,0,w,h).data;
    hit=detect(data,w,h,hit);lastScan=time;
    if(hit)repair(vw,vh,u,hit);
    return clean;
  };
}
