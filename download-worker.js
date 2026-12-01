// Serve only the export prepared by this tab. The media stays in page memory.
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

const prefix = new URL("exports/", self.registration.scope).href;
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || !event.request.url.startsWith(prefix)) return;
  const path = event.request.url.slice(prefix.length);
  const match = /^([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\/(kadr-(?:sticker|emoji)\.webm)$/.exec(path);
  if (!match) return;
  // Export URLs are bearer capabilities; never serve to an explicitly cross-site request.
  if(event.request.headers.get("Sec-Fetch-Site")==="cross-site"){
    event.respondWith(new Response("Forbidden",{status:403,headers:{"Cache-Control":"no-store"}}));return;
  }
  event.respondWith(resolveExport(match[1], match[2], event.clientId));
});

async function resolveExport(key, name, clientId) {
  const client = clientId && await self.clients.get(clientId);
  const scoped=tab=>tab && tab.type==="window" && tab.url.startsWith(self.registration.scope);
  const tabs = clientId ? (scoped(client)?[client]:[]) : (await self.clients.matchAll({type:"window"})).filter(scoped);
  const results = await Promise.all(tabs.map(tab => new Promise(resolve => {
    const channel = new MessageChannel();
    let done=false;
    const finish = file => {
      if(done)return;done=true;
      clearTimeout(timer);
      channel.port1.close();
      resolve(file);
    };
    const timer = setTimeout(()=>finish(null),1800);
    channel.port1.onmessage = event => finish(event.data);
    try{tab.postMessage({kind:"kadr-export-request",key,name},[channel.port2]);}catch{finish(null);}
  })));
  const file = results.find(item => item instanceof Blob && item.size>0 && item.size<=1024*1024 && item.type==="video/webm");
  if (!file) return new Response("Этот экспорт устарел. Вернитесь в редактор и повторите экспорт.", {status:410,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
  return new Response(file, {headers:{
    "Content-Type":"video/webm",
    "Content-Disposition":'attachment; filename="'+name+'"',
    "Content-Length":String(file.size),
    "Cache-Control":"no-store",
    "X-Content-Type-Options":"nosniff",
    "Cross-Origin-Resource-Policy":"same-origin",
    "Referrer-Policy":"no-referrer"
  }});
}
