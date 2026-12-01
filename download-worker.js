// Serve only the export prepared by this tab. The media stays in page memory.
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

const prefix = new URL("exports/", self.registration.scope).href;
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || !event.request.url.startsWith(prefix)) return;
  const path = event.request.url.slice(prefix.length);
  const match = /^([0-9a-f-]{36})\/(kadr-(?:sticker|emoji)\.(?:webm|zip))$/.exec(path);
  if (!match) return;
  event.respondWith(resolveExport(match[1], match[2], event.clientId));
});

async function resolveExport(key, name, clientId) {
  const client = clientId && await self.clients.get(clientId);
  const tabs = client ? [client] : await self.clients.matchAll({type:"window"});
  const results = await Promise.all(tabs.map(tab => new Promise(resolve => {
    const channel = new MessageChannel();
    const finish = file => {
      clearTimeout(timer);
      channel.port1.close();
      resolve(file);
    };
    const timer = setTimeout(()=>finish(null),1800);
    channel.port1.onmessage = event => finish(event.data);
    tab.postMessage({kind:"kadr-export-request",key,name},[channel.port2]);
  })));
  const file = results.find(item => item instanceof Blob && item.size);
  if (!file) return new Response("Этот экспорт устарел. Вернитесь в редактор и повторите экспорт.", {status:410,headers:{"Content-Type":"text/plain; charset=utf-8"}});
  return new Response(file, {headers:{
    "Content-Type":name.endsWith(".zip")?"application/zip":"video/webm",
    "Content-Disposition":'attachment; filename="'+name+'"',
    "Content-Length":String(file.size),
    "Cache-Control":"no-store",
    "X-Content-Type-Options":"nosniff"
  }});
}
