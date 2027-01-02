import { execSync } from 'node:child_process';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/** When this version was made, shown in Settings > Data. */
function versionDate(): string {
  try {
    return execSync('git log -1 --format=%cI').toString().trim();
  } catch {
    return new Date().toISOString();
  }
}

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => ({
  // GitHub Pages serves the app from https://<user>.github.io/lift-tracker/
  base: command === 'build' || isPreview ? '/lift-tracker/' : '/',
  define: { __VERSION_DATE__: JSON.stringify(versionDate()) },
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
        importScripts: ['setup-link.js'],
        globIgnores: ['setup-link.js'],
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
  ],
}));
