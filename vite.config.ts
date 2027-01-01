import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// https://vite.dev/config/
/**
 * On an iPhone, the installed app opens at the address in the manifest, which would lose the code in a friend's
 * setup link. Without a manifest it opens at the page's own address, so for a setup link this takes the manifest
 * out as soon as it's read, before Safari can use it. The name and icon come from other tags in index.html.
 */
const setupLinkOnIphone = (): Plugin => ({
  name: 'setup-link-on-iphone',
  enforce: 'post',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler(html) {
      const link = /<link rel="manifest"[^>]*>/;
      if (!link.test(html)) throw new Error('index.html has no manifest link');
      const script = `<script>
      if (location.hash.includes('setup=') && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1))) {
        document.querySelector('link[rel="manifest"]').remove();
        document.head.insertAdjacentHTML('beforeend', '<meta name="apple-mobile-web-app-capable" content="yes" />');
      }
    </script>`;
      return html.replace(link, (tag) => tag + script);
    },
  },
});

export default defineConfig(({ command, isPreview }) => ({
  // GitHub Pages serves the app from https://<user>.github.io/lift-tracker/
  base: command === 'build' || isPreview ? '/lift-tracker/' : '/',
  plugins: [
    svelte(),
    VitePWA({
      // A new version waits until you tap "Update" on the start screen, so it never reloads mid-workout.
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Lift Tracker',
        short_name: 'Lift Tracker',
        description: 'An offline workout tracker. All data stays on the phone.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#000000',
        theme_color: '#000000',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,webmanifest}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        // Video preview pictures are kept once seen, so they show offline too.
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/i\.ytimg\.com\/vi\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'video-previews',
              expiration: { maxEntries: 200, maxAgeSeconds: 180 * 24 * 60 * 60 },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
    }),
    setupLinkOnIphone(),
  ],
}));
