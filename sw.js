// 苍岚军纪 · Service Worker
// index.html / 导航：网络优先（离线再回退缓存）；图标等静态资源：缓存优先。
// 不拦截 sw.js，更新检查交给浏览器（配合页面上的 updateViaCache:'none'）。
// 所有路径相对 sw.js 所在目录，GitHub Pages 子路径下也能用。
const VERSION = "1c63a6df93";
const CACHE = "canglan-" + VERSION;
const CORE = ["./", "index.html", "manifest.webmanifest", "manifest.en.webmanifest", "assets/manifest.json", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-512-maskable.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(CORE.map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("canglan-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function isIndexRequest(req, url) {
  if (req.mode === "navigate" || req.destination === "document") return true;
  const path = url.pathname;
  return path.endsWith("/index.html") || /\/$/.test(path);
}

async function networkFirst(req) {
  try {
    // 导航请求不能改 Request.cache，用 URL 发起以免浏览器抛错
    const res = await fetch(req.mode === "navigate" ? req.url : req, { cache: "no-store", credentials: "same-origin" });
    if (res && res.ok && (res.type === "basic" || res.type === "cors")) {
      const cache = await caches.open(CACHE);
      await cache.put(req, res.clone());
      try {
        await cache.put("index.html", res.clone());
      } catch {}
    }
    return res;
  } catch {
    return (
      (await caches.match(req, { ignoreSearch: true })) ||
      (await caches.match("index.html")) ||
      (await caches.match("./")) ||
      Response.error()
    );
  }
}

async function cacheFirst(req) {
  const hit = await caches.match(req);
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res && res.ok && res.type === "basic") {
      const copy = res.clone();
      caches.open(CACHE).then((cache) => cache.put(req, copy));
    }
    return res;
  } catch {
    return Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // 不拦截 service worker 脚本，避免干扰浏览器的更新检查
  if (url.pathname.endsWith("/sw.js")) return;
  // 版本探测文件绝不能进缓存
  if (url.pathname.endsWith("/version.json")) {
    event.respondWith(fetch(req.url, { cache: "no-store", credentials: "same-origin" }).catch(() => Response.error()));
    return;
  }
  if (isIndexRequest(req, url)) {
    event.respondWith(networkFirst(req));
    return;
  }
  event.respondWith(cacheFirst(req));
});
