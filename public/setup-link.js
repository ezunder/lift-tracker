// Part of the service worker. A browser that has shown the app before opens its saved version first, which may be too
// old to know a friend's setup link. So when a new version arrives while such a link is open, it takes over at once
// and loads the link again. Otherwise a new version waits until "Update" is tapped.
const linkPages = async () => (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter((c) => c.url.includes('#setup='));

self.addEventListener('install', (event) => {
  event.waitUntil(
    linkPages().then((pages) => {
      if (self.registration.active && pages.length) return self.skipWaiting();
    }),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    linkPages().then((pages) => {
      for (const page of pages) {
        const url = new URL(page.url);
        // The same address would only jump within the page.
        url.search = '?new';
        // Not waited for: the page can't load until this is done.
        page.navigate(url.href).catch(() => {});
      }
    }),
  );
});
