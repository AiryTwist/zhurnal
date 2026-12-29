// сначала сеть, без сети — сохранённое; запросы к базе не трогаем
const C = "zhurnal-38", F = ["./","app.js","look.js","demo.js","pult.js","tabl.js","gtab.js","deti.js","shablon.js","zamena.js","prikaz.js","nast.js","prosto.js","svyaz.js","zayavki.js","pochta.js","vozvrat.js","icon.svg","fonts/inter-cyr.woff2","fonts/inter-lat.woff2","tw.css","manifest.webmanifest","icon-192.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(async k => { const old = k.filter(x => x.startsWith("zhurnal-") && x!==C); await Promise.all(old.map(x => caches.delete(x))); await self.clients.claim();
  // версии до девятой сами не обновлялись: открытую страницу перечитываем один раз
  if(old.some(x => +x.split("-")[1]<9)) for(const c of await self.clients.matchAll({type:"window"})) if(!c.url.includes("#")) c.navigate(c.url).catch(() => {}); })));
self.addEventListener("fetch", e => { if(e.request.method!=="GET" || new URL(e.request.url).origin!==location.origin) return; e.respondWith(fetch(e.request.url,{cache:"no-cache"}).then(r => { if(r.ok){ const c = r.clone(); caches.open(C).then(x => x.put(e.request,c)); } return r; }).catch(() => caches.match(e.request,{ignoreSearch:true}))); });
