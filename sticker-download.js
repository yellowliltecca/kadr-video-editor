// Keep one named sticker export available for downloads and the system share sheet.
const stickerDownloads = (() => {
  let current;
  const sw = navigator.serviceWorker;
  const workerURL = new URL("download-worker.js?v=21",document.baseURI);
  const controlled = () => sw?.controller?.scriptURL === workerURL.href;
  const started = sw && location.protocol !== "file:" ?
    sw.register(workerURL).then(()=>sw.ready).catch(()=>null) : null;
  sw?.addEventListener("message", event=>{
    if(event.source?.scriptURL !== workerURL.href || event.data?.kind!=="kadr-export-request")return;
    event.ports[0]?.postMessage(current?.key===event.data.key && current.file.name===event.data.name ? current.file : null);
  });
  return {
    clear(){current=null;},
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
      current={key,file};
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
