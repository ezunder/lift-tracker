// The app is also a web page, so a new user first sees it in a browser. There it asks to be installed,
// instead of letting them start: on an iPhone, the installed app doesn't get what was added in Safari.

/** Chrome's offer to install the page, which it makes on Android and computers. Not in TypeScript's own types. */
interface InstallPrompt extends Event {
  prompt(): Promise<unknown>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const SKIP_KEY = 'useInBrowser';
/** On Android, the app and its browser share this, and it stays when the app is removed, as the exercises do. */
const INSTALLED_KEY = 'installed';
const ua = navigator.userAgent;

export const standalone =
  matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

function markInstalled(): void {
  try {
    localStorage.setItem(INSTALLED_KEY, 'yes');
  } catch {
    // Private browsing.
  }
}

function installedBefore(): boolean {
  try {
    return localStorage.getItem(INSTALLED_KEY) === 'yes';
  } catch {
    return false;
  }
}

if (standalone) markInstalled();

function skipped(): boolean {
  try {
    return sessionStorage.getItem(SKIP_KEY) === 'yes';
  } catch {
    return false;
  }
}

/** iPads say they are Macs, but Macs have no touch screen. */
const iphone = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);

export const phone: 'android' | 'iphone' | null = iphone ? 'iphone' : /Android/.test(ua) ? 'android' : null;

/** The browser to open the page in first, when it's showing inside another app that can't install it. */
export const openIn: 'Safari' | 'Chrome' | null =
  phone === 'iphone' && (!/Safari\//.test(ua) || /FBAN|FBAV|Instagram|GSA\//.test(ua)) ? 'Safari' : phone === 'android' && /; wv\)|FBAN|FBAV|Instagram/.test(ua) ? 'Chrome' : null;

/** Its own dark mode recolors every page, and a page can neither stop it nor tell that it's on. */
export const samsungInternet = /SamsungBrowser/.test(ua);

/**
 * What to tap in the iPhone's browser to get to Share: the three lines in the address bar since iOS 27, ⋯ in iOS 26,
 * and Share itself before that or in another browser. Only Safari's own version tells: the iOS version in there stays at 18.
 */
const safari = Number(/Version\/(\d+)/.exec(ua)?.[1]);
export const shareMenu: 'lines' | 'dots' | null = /CriOS|FxiOS|EdgiOS/.test(ua) || safari < 26 ? null : safari === 26 ? 'dots' : 'lines';

export const install = $state({
  /** Ask to install before anything else. */
  ask: !standalone && !skipped(),
  /** It has been installed from this browser. It may still be, or it was removed and its exercises are still here. */
  before: phone !== null && !standalone && installedBefore(),
  /** The browser can install it with one tap. */
  oneTap: false,
  done: false,
});

let offer: InstallPrompt | null = null;

addEventListener('beforeinstallprompt', (e) => {
  // Keeps Chrome's own banner away: the page has a button for it.
  e.preventDefault();
  offer = e as InstallPrompt;
  install.oneTap = true;
});

addEventListener('appinstalled', () => {
  install.done = true;
  markInstalled();
});

export async function installNow(): Promise<void> {
  const o = offer;
  if (!o) return;
  // An offer works only once. If it's turned down, the steps by hand still work.
  offer = null;
  install.oneTap = false;
  await o.prompt();
  await o.userChoice;
}

/** For this visit only, so the next one asks again. */
export function useInBrowser(): void {
  install.ask = false;
  try {
    sessionStorage.setItem(SKIP_KEY, 'yes');
  } catch {
    // Private browsing: it asks again after a reload.
  }
}
