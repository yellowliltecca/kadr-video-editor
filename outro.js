// Locate the beginning of a continuous TikTok end card at the end of the file.
// A dark scene alone is insufficient: require the characteristic chromatic logo.
async function findTikTokOutro(url, duration) {
  if (!Number.isFinite(duration) || duration < 1) return null;
  const clip = document.createElement("video");
  clip.preload = "auto";
  clip.muted = clip.playsInline = true;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext("2d", {willReadFrequently:true});
  function until(event, action) {
    return new Promise((resolve,reject)=>{
      const finish = error => {
        clearTimeout(timer);
        clip.removeEventListener(event,ok);clip.removeEventListener("error",fail);
        error ? reject(error) : resolve();
      };
      const ok=()=>finish(),fail=()=>finish(new Error("Video unavailable"));
      const timer=setTimeout(fail,4000);
      clip.addEventListener(event,ok);clip.addEventListener("error",fail);action();
    });
  }
  async function matches(t) {
    if(Math.abs(clip.currentTime-t)>.0005) await until("seeked",()=>{clip.currentTime=t;});
    ctx.drawImage(clip,0,0,96,96);
    const data=ctx.getImageData(0,0,96,96).data;
    let flat=0, border=0,white=0,cyan=0,pink=0;
    for(let y=0;y<96;y++)for(let x=0;x<96;x++){
      const n=(96*y+x)*4,r=data[n],g=data[n+1],b=data[n+2];
      if(x<8||x>=88||y<8||y>=88){
        border++;
        if(Math.max(r,g,b)<48 && Math.max(Math.abs(r-data[0]),Math.abs(g-data[1]),Math.abs(b-data[2]))<12) flat++;
      } else if(x>30&&x<66&&y>16&&y<55){
        if(Math.min(r,g,b)>185)white++;
        if(g-r>25&&b-r>18&&g>75)cyan++;
        if(r-g>35&&r>95)pink++;
      }
    }
    return flat/border>.95&&white>=6&&cyan>=2&&pink>=2;
  }
  try{
    await until("loadeddata",()=>{clip.src=url;});
    let hi=Math.max(0,duration-.12);
    if(!await matches(hi))return null;
    const floor=Math.max(0,duration-9);
    while(hi>floor){
      const lo=Math.max(floor,hi-.4);
      if(!await matches(lo)){
        let a=lo,b=hi;
        while(b-a>.012){const mid=(a+b)/2;if(await matches(mid))b=mid;else a=mid;}
        return Math.max(0,a-.04);
      }
      hi=lo;
    }
    return null;
  } finally {clip.removeAttribute("src");clip.load();}
}
