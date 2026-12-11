// Loaded by the generated service worker. When a new version replaces an old one,
// reload open tabs once so returning visitors never stay on a stale build.
// First-time installs do not reload.
let replacingOldVersion = false;
self.addEventListener('install', () => {
  replacingOldVersion = !!self.registration.active;
});
self.addEventListener('activate', (event) => {
  if (!replacingOldVersion) return;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) =>
      Promise.all(clients.map((c) => ('navigate' in c ? c.navigate(c.url).catch(() => undefined) : undefined)))
    )
  );
});
