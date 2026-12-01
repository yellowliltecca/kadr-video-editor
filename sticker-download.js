// Keep one named sticker export available for downloads and the system share sheet.
const stickerDownloads = (() => {
  let current;
  const sw = navigator.serviceWorker;
  const workerURL = new URL("download-worker.js?v=20",document.baseURI);
  const controlled = () => sw?.controller?.scriptURL === workerURL.href;
  const started = sw && location.protocol !== "file:" ?
    sw.register(workerURL).then(()=>sw.ready).catch(()=>null) : null;
  sw?.addEventListener("message", event=>{
    if(event.source?.scriptURL !== workerURL.href || event.data?.kind!=="kadr-export-request")return;
    event.ports[0]?.postMessage(current?.key===event.data.key ? current.files.find(file=>file.name===event.data.name) : null);
  });
  return {
    clear(){current=null;},
    async prepare(file, archive){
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
      current={key,files:[file,archive]};
      return new URL("exports/"+key+"/"+file.name,document.baseURI).href;
    }
  };
})();
