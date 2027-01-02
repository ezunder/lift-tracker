// A friend's personal setup link: the app's address, then #setup= and a code. The code unlocks a file of
// exercises, pictures and routines that is published with the app, encrypted. Someone who starts with that link
// sees only that, and someone who starts with the plain address sees only the other ways to begin.
import { autoBackup, base64ToBlob } from './backup.ts';
import { db } from './db.ts';
import { blankExercise, parseExerciseUpdate, type ExerciseChange, type ExerciseUpdate } from './exerciseUpdate.ts';
import { standalone } from './install.svelte.ts';
import { setOf } from './photoSets.ts';
import info from './setupInfo.json';
import { addNewVictory } from './pictures.ts';
import type { Exercise, Photo } from './types.ts';

interface SetupFile extends ExerciseUpdate {
  routines: { name: string; exercises: string[]; onHome: boolean }[];
}

export interface SetupResult {
  exercises: number;
  pictures: number;
  victory: number;
  routines: number;
}

const FILE = `${import.meta.env.BASE_URL}setup.bin`;
/** Waiting to be used. On Android, the installed app sees what the browser saved here. */
const WAITING_KEY = 'setupCode';
/**
 * On an iPhone, the installed app gets nothing from Safari but a copy of its cookies, made when it's added to the
 * home screen (iOS 17.2 or later). Real iPhones drop the code from the address, with or without a manifest.
 */
const COOKIE = 'setupCode';
/** The code that was used or turned down. */
const DONE_KEY = 'setupDone';
/** In a browser: the code this tab was opened with. */
const SEEN_KEY = 'setupSeen';
/** Which version of the file was added to this phone. */
const GOT_KEY = 'setupGot';

function stored(store: () => Storage, key: string, value?: string | null): string | null {
  try {
    if (value === undefined) return store().getItem(key);
    if (value === null) store().removeItem(key);
    else store().setItem(key, value);
  } catch {
    // Private browsing: it lasts until the page closes.
  }
  return null;
}
const local = () => localStorage;
const session = () => sessionStorage;

/** The code in a setup link, or typed by itself. Null if it can't be one. */
export function readCode(text: string): string | null {
  const raw = /setup=([^&\s]*)/i.exec(text)?.[1] ?? text;
  // Letters that look like numbers aren't used, so they can only be a misreading.
  const code = raw.toUpperCase().replace(/%2D|[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  return /^[0-9A-HJKMNP-TV-Z]{16}$/.test(code) ? code : null;
}

export const showCode = (code: string) => code.match(/.{4}/g)!.join('-');
export const setupLink = (code: string) => `${location.origin}${location.pathname}#setup=${showCode(code)}`;

function cookie(value?: string | null): string | null {
  if (value !== undefined) document.cookie = `${COOKIE}=${value ?? ''}; path=${import.meta.env.BASE_URL}; max-age=${value ? 7 * 86400 : 0}; samesite=strict${location.protocol === 'https:' ? '; secure' : ''}`;
  return new RegExp(`(?:^|; )${COOKIE}=([^;]+)`).exec(document.cookie)?.[1] ?? null;
}

function codeAtStart(): string | null {
  const linked = location.hash.includes('setup=') ? readCode(location.hash) : null;
  if (standalone) {
    const copied = readCode(cookie() ?? '');
    cookie(null);
    // In a browser the address keeps the code, so that installing, sharing or reloading the page does too.
    if (linked) history.replaceState(history.state, '', location.pathname + location.search);
    const code = linked ?? copied;
    if (code) stored(local, WAITING_KEY, code);
    return code ?? stored(local, WAITING_KEY);
  }
  // In a browser, the address alone decides which way to start, whatever was opened there before.
  cookie(linked);
  if (linked) {
    // Opening the link offers it, even a second time. A tab that was left open may load again by itself, which
    // mustn't bring back an offer that the installed Android app has already dealt with.
    const again = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type !== 'navigate' || location.search === '?new';
    if (!again || stored(session, SEEN_KEY) !== linked) stored(local, DONE_KEY, null);
    stored(session, SEEN_KEY, linked);
    const waiting = stored(local, DONE_KEY) !== linked ? linked : null;
    stored(local, WAITING_KEY, waiting);
    return waiting;
  }
  // An installed Android app reads what's waiting here, and a browser may load the plain address by itself while
  // installing. So it's dropped only once someone uses this page, or installs from it.
  const drop = () => stored(local, WAITING_KEY, null);
  for (const type of ['pointerdown', 'appinstalled']) addEventListener(type, drop, { once: true });
  return null;
}

export const setup = $state<{ code: string | null }>({ code: codeAtStart() });

/** This phone has what the file holds now. Once a new one is published, the link offers that. */
export const hasEverything = () => stored(local, GOT_KEY) === info.id;

/** Used, or turned down: don't offer it again. */
export function forgetCode(): void {
  if (setup.code) stored(local, DONE_KEY, setup.code);
  stored(local, WAITING_KEY, null);
}

// The link was opened in a page that already shows the app.
addEventListener('hashchange', () => {
  if (!location.hash.includes('setup=') || !readCode(location.hash)) return;
  // A new visit, though loading again doesn't look like one.
  stored(session, SEEN_KEY, null);
  location.reload();
});

async function download(onProgress: (part: number) => void): Promise<Uint8Array<ArrayBuffer>> {
  const offline = () => new Error("The exercises couldn't be downloaded. Check your internet connection and try again.");
  const res = await fetch(FILE, { cache: 'no-cache' }).catch(() => null);
  if (!res?.ok || !res.body) throw offline();
  const total = Number(res.headers.get('content-length')) || 0;
  const reader = res.body.getReader();
  const parts: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      size += value.length;
      if (total) onProgress(Math.min(1, size / total));
    }
  } catch {
    throw offline();
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}

/** The file is "LTS1", 16 bytes of salt, 12 of nonce, then the encrypted, compressed JSON. */
async function unlock(file: Uint8Array<ArrayBuffer>, code: string): Promise<string> {
  if (new TextDecoder().decode(file.slice(0, 4)) !== 'LTS1') throw new Error('These exercises need a newer version of the app. Close the app fully, open it again, and try once more.');
  const secret = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: file.slice(4, 20), iterations: 600_000 }, secret, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  let packed: ArrayBuffer;
  try {
    packed = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: file.slice(20, 32) }, key, file.slice(32));
  } catch {
    throw new Error("That link didn't work. Ask your friend for a new one.");
  }
  return new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
}

const lower = (s: string) => s.trim().toLowerCase();

/** Adds what the phone doesn't have yet. Nothing that is already there changes. */
async function addMissing(file: SetupFile): Promise<SetupResult> {
  const result: SetupResult = { exercises: 0, pictures: 0, victory: 0, routines: 0 };
  await db.transaction('rw', [db.exercises, db.photos, db.routines], async () => {
    const ids = new Map((await db.exercises.toArray()).map((e) => [lower(e.name), e.id!]));
    for (const { name, set, photos = [] } of file.exercises as { name: string; set: Partial<Exercise>; photos?: ExerciseChange['photos'] }[]) {
      let id = ids.get(lower(name));
      if (id === undefined) {
        id = (await db.exercises.add({ ...blankExercise(), ...set, name: name.trim() })) as number;
        ids.set(lower(name), id);
        result.exercises++;
      } else if (await db.photos.where('exerciseId').equals(id).count()) continue;
      await db.photos.bulkAdd(photos.map((p, position) => ({ exerciseId: id, position, ...setOf(p), blob: base64ToBlob(p.data, p.type) })) as Photo[]);
      result.pictures += photos.length;
    }
    const mine = await db.routines.toArray();
    const names = new Set(mine.map((r) => lower(r.name)));
    let position = Math.max(-1, ...mine.map((r) => r.position)) + 1;
    for (const r of file.routines) {
      if (names.has(lower(r.name))) continue;
      const exerciseIds = r.exercises.map((n) => ids.get(lower(n))).filter((id) => id !== undefined);
      await db.routines.add({ name: r.name, position: position++, exerciseIds, importedLastDone: null, onHome: r.onHome });
      result.routines++;
    }
  });
  result.victory = await addNewVictory(file.victory ?? []);
  return result;
}

export async function getEverything(code: string, onProgress: (part: number) => void): Promise<SetupResult> {
  const text = await unlock(await download(onProgress), code);
  const file = parseExerciseUpdate(text) as SetupFile;
  file.routines ??= [];
  await autoBackup('Before adding exercises from a friend');
  const result = await addMissing(file);
  stored(local, GOT_KEY, info.id);
  return result;
}
