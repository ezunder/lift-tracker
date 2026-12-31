import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';
import { db } from './lib/db.ts';
import { deleteAutoBackups } from './lib/backup.ts';
import { applyMerge, planMerge } from './lib/importMerge.ts';
// Loaded first, to catch the browser's offer to install the app.
import './lib/install.svelte.ts';
// Then the code from a friend's setup link, before anything changes the address.
import './lib/setup.svelte.ts';
import { startOfflineSupport } from './lib/update.svelte.ts';

// Ask the browser not to clear this app's data when storage runs low.
navigator.storage?.persist?.().catch(() => {});

if (import.meta.env.DEV) {
  // Testing helpers for the browser console during development only.
  Object.assign(window, {
    __importFromUrl: async (url: string) => {
      const buf = await (await fetch(url)).arrayBuffer();
      const { parseWorkbook } = await import('./lib/importSheet.ts');
      const parsed = parseWorkbook(buf);
      return { ...(await applyMerge(await planMerge(parsed))), warnings: parsed.warnings };
    },
    __resetDb: async () => {
      await db.delete();
      await deleteAutoBackups();
    },
  });
}

startOfflineSupport();

const app = mount(App, { target: document.getElementById('app')! });

export default app;
