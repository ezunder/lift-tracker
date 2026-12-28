/**
 * Keeps the screen on while a workout is open, so the phone doesn't lock between sets.
 * Phones release the lock when the app goes to the background; it's asked for again on return.
 * Needs a secure page (https, or localhost), so it does nothing over a plain-http Wi-Fi address.
 * Returns a function that lets the screen sleep again.
 */
export function keepScreenOn(): () => void {
  if (!('wakeLock' in navigator)) return () => {};
  let lock: WakeLockSentinel | null = null;
  let stopped = false;
  const request = async () => {
    if (stopped || document.visibilityState !== 'visible') return;
    try {
      const got = await navigator.wakeLock.request('screen');
      // The workout may have been left while the phone was answering.
      if (stopped) await got.release();
      else lock = got;
    } catch {
      // Refused, e.g. battery saver: the screen just sleeps as usual.
    }
  };
  const onVisible = () => void request();
  document.addEventListener('visibilitychange', onVisible);
  request();
  return () => {
    stopped = true;
    document.removeEventListener('visibilitychange', onVisible);
    lock?.release().catch(() => {});
  };
}
