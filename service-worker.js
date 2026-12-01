importScripts("./app-config.js", "./offline-assets.js");

const CACHE_PREFIX = "advents-";
const CACHE_NAME = `${globalThis.AdventAppConfig.cacheName}-${self.ADVENT_RELEASE}`;
const resources = new Map(Object.entries(self.ADVENT_ASSETS).map(([file, hash]) => {
  const url = new URL(file, self.location.href).href;
  return [url, `${url}?v=${hash}`];
}));
resources.set(new URL("./", self.location.href).href, resources.get(new URL("./index.html", self.location.href).href));

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const queue = [...new Set(resources.values())];
    await Promise.all(Array.from({ length: 6 }, async () => {
      while (queue.length) {
        const url = queue.pop();
        // Reuse byte-identical resources from the preceding release.
        const existing = await caches.match(url);
        const response = existing || await fetch(url, { cache: "reload" });
        if (!response.ok) throw new Error(`Offline asset failed: ${url}`);
        await cache.put(url, response);
      }
    }));
    if (!self.registration.active) await self.skipWaiting();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "ACTIVATE_UPDATE") event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function storeResponse(cache, request, response) {
  if (response.ok && response.type !== "opaque") {
    // Cache quota/write failures must not turn a successful response into a failure.
    await cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

async function handleRequest(request) {
  const cache = await caches.open(CACHE_NAME);
  const url = new URL(request.url);
  url.search = "";
  const key = resources.get(url.href) || request;
  const cached = await cache.match(key);
  if (cached) return cached;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(request, { signal: controller.signal });
    return await storeResponse(cache, key, response);
  } catch {
    return new Response(request.mode === "navigate"
      ? '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Нет подключения</title><p>Подключитесь к интернету, чтобы загрузить эту страницу.</p></html>'
      : "Offline", {
      status: 503,
      headers: { "Content-Type": request.mode === "navigate" ? "text/html; charset=utf-8" : "text/plain; charset=utf-8" },
    });
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener("fetch", (event) => {
  const requestUrl = new URL(event.request.url);
  if (event.request.method !== "GET" || requestUrl.origin !== self.location.origin) return;
  event.respondWith(handleRequest(event.request));
});
