// Loaded by the generated service worker. When a new version activates,
// reload every open tab once so visitors never stay on a stale build.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((clients) =>
      Promise.all(clients.map((c) => (c.url && 'navigate' in c ? c.navigate(c.url).catch(() => undefined) : undefined)))
    )
  );
});
