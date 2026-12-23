const CACHE = "di77-v115";
/* 只缓存图标这类静态资源；HTML 永远走网络，避免旧页面残留 */
const ASSETS = ["./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith("di") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;

  /* 导航请求：网络优先，绝不返回缓存 HTML */
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req, { cache: "no-store" }).catch(() =>
        new Response(
          '<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">' +
          '<div style="font:15px/1.7 -apple-system,sans-serif;padding:40px 24px;text-align:center;color:#0f1117">' +
          '<p style="font-size:17px;font-weight:700;margin:0 0 8px">暂时连不上</p>' +
          '<p style="color:#787f8c;margin:0 0 20px">检查一下网络，再点下面重试</p>' +
          '<button onclick="location.reload()" style="border:0;background:#0f1117;color:#fff;font-size:15px;font-weight:600;padding:12px 28px;border-radius:12px">重试</button>' +
          '</div>',
          { headers: { "Content-Type": "text/html; charset=utf-8" } }
        )
      )
    );
    return;
  }

  /* 其它资源：缓存优先，回源后更新 */
  e.respondWith(
    caches.match(req, { ignoreSearch: /di_dict\.js/.test(req.url) }).then(hit => {
      if (hit) return hit;
      return fetch(req).then(r => {
        if (r && r.ok && r.type === "basic") {
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return r;
      });
    }).catch(() => fetch(req))
  );
});
