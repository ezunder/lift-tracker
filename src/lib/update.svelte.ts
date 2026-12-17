// Offline support: the service worker keeps a copy of the app on the phone. When a new version
// has been downloaded, the start screen offers to switch to it.
import { registerSW } from 'virtual:pwa-register';

export const update = $state({ ready: false });

let apply: ((reload?: boolean) => Promise<void>) | undefined;

export function startOfflineSupport(): void {
  if (import.meta.env.DEV) return;
  apply = registerSW({
    onNeedRefresh: () => (update.ready = true),
    // Look for a new version whenever the app is opened again, and every hour while it stays open.
    onRegisteredSW: (_url, reg) => {
      if (!reg) return;
      const check = () => navigator.onLine && reg.update().catch(() => {});
      setInterval(check, 60 * 60 * 1000);
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check());
    },
  });
}

export const applyUpdate = () => apply?.(true);
