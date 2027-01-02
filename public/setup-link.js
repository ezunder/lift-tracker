// Part of the service worker. A browser that has shown the app before opens its saved version first, which may be too
// old to know a friend's setup link. So when a new version arrives while such a link is open, it takes over at once
// and loads the link again. That's needed only once: this note, kept with the saved version, says it knows the link.
// Otherwise a new version waits until "Update" is tapped.
const KNOWS_LINK = 'knows-setup-link';
const linkPages = async () => (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter((c) => c.url.includes('#setup='));
let tookOver = false;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      if (!self.registration.active || (await caches.has(KNOWS_LINK)) || !(await linkPages()).length) return;
      tookOver = true;
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      await caches.open(KNOWS_LINK);
      if (!tookOver) return;
      for (const page of await linkPages()) {
        const url = new URL(page.url);
        // The same address would only jump within the page.
        url.search = '?new';
        // Not waited for: the page can't load until this is done.
        page.navigate(url.href).catch(() => {});
      }
    })(),
  );
});
