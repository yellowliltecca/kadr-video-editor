// Keep one named sticker export available for downloads and the system share sheet.
const stickerDownloads = (() => {
  let current,expiry;
  const official=(location.origin==="https://yellowliltecca.github.io"&&location.pathname.startsWith("/kadr-video-editor/"))||["localhost","127.0.0.1","[::1]"].includes(location.hostname);
  const sw = official ? navigator.serviceWorker : null;
  const workerURL = new URL("download-worker.js?v=22",document.baseURI);
  const controlled = () => sw?.controller?.scriptURL === workerURL.href;
  const started = sw && location.protocol !== "file:" ?
    sw.register(workerURL).then(()=>sw.ready).catch(()=>null) : null;
  sw?.addEventListener("message", event=>{
    if(event.source?.scriptURL !== workerURL.href || event.data?.kind!=="kadr-export-request" || !event.ports?.length)return;
    event.ports[0]?.postMessage(current?.key===event.data.key && current.file.name===event.data.name ? current.file : null);
  });
  return {
    clear(){clearTimeout(expiry);current=null;},
    async prepare(file){
      if(!started || !globalThis.crypto?.randomUUID)return null;
      if(!controlled()){
        await new Promise(resolve=>{
          const finish=()=>{clearTimeout(timer);sw.removeEventListener("controllerchange",finish);resolve();};
          const timer=setTimeout(finish,1500);
          sw.addEventListener("controllerchange",finish);
          started.then(reg=>{if(!reg||controlled())finish();});
        });
      }
      if(!controlled())return null;
      const key=crypto.randomUUID();
      clearTimeout(expiry);
      current={key,file};
      expiry=setTimeout(()=>{if(current?.key===key)current=null;},30*60*1000);
      return new URL("exports/"+key+"/"+file.name,document.baseURI).href;
    }
  };
})();

function isAppleMobile(){
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.maxTouchPoints>1 && /Mac/.test(navigator.platform));
}
function canShareFile(file){
  try{return !!(file&&navigator.share&&navigator.canShare?.({files:[file]}));}
  catch{return false;}
}
