// A friend's personal setup link: the app's address, then #setup= and a code. The code unlocks a file of
// exercises, pictures and routines that is published with the app, encrypted. Browsers don't send the part
// after # to the website, so the code stays on the phone.
import { autoBackup, base64ToBlob } from './backup.ts';
import { db } from './db.ts';
import { blankExercise, parseExerciseUpdate, type ExerciseChange, type ExerciseUpdate } from './exerciseUpdate.ts';
import { phone, standalone } from './install.svelte.ts';
import { setOf } from './photoSets.ts';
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
const DONE_KEY = 'setupDone';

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

function codeAtStart(): string | null {
  const linked = location.hash.includes('setup=') ? readCode(location.hash) : null;
  if (linked) {
    // An iPhone opens the installed app at the link every time, so it counts only until it has been used.
    const used = standalone && phone === 'iphone' ? stored(local, DONE_KEY) : stored(session, DONE_KEY);
    // In a browser the address keeps the code, so that installing, sharing or reloading the page does too.
    if (standalone) history.replaceState(history.state, '', location.pathname + location.search);
    if (used !== linked) {
      stored(local, WAITING_KEY, linked);
      return linked;
    }
  }
  return stored(local, WAITING_KEY);
}

export const setup = $state<{ code: string | null }>({ code: codeAtStart() });

/** Used, or turned down: don't offer it again. */
export function forgetCode(): void {
  if (setup.code) {
    stored(local, DONE_KEY, setup.code);
    stored(session, DONE_KEY, setup.code);
  }
  stored(local, WAITING_KEY, null);
}

// The link was opened in a page that already shows the app.
addEventListener('hashchange', () => {
  if (location.hash.includes('setup=') && readCode(location.hash)) location.reload();
});

/**
 * An installed iPhone app gets nothing from Safari except the address it opens at. The app's manifest sets
 * that to the plain address, so for a setup link this puts in one that keeps the code.
 */
async function keepCodeOnIphone(): Promise<void> {
  const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  // If the new manifest can't be read, the iPhone uses the page's own address, code and all, and these.
  for (const name of ['apple-mobile-web-app-capable', 'mobile-web-app-capable']) {
    const meta = document.createElement('meta');
    meta.name = name;
    meta.content = 'yes';
    document.head.append(meta);
  }
  if (!link) return;
  const from = link.href;
  link.remove();
  try {
    const m = await (await fetch(from)).json();
    const full = (path: string) => new URL(path, from).href;
    const own = { ...m, start_url: location.href, scope: full(m.scope ?? './'), id: full(m.id ?? './'), icons: m.icons.map((i: { src: string }) => ({ ...i, src: full(i.src) })) };
    const mine = document.createElement('link');
    mine.rel = 'manifest';
    mine.href = `data:application/manifest+json,${encodeURIComponent(JSON.stringify(own))}`;
    document.head.append(mine);
  } catch {
    // See above.
  }
}
if (phone === 'iphone' && !standalone && location.hash.includes('setup=') && setup.code) void keepCodeOnIphone();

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
    throw new Error("That code didn't work. Check it, or ask your friend for a new link.");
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
  return addMissing(file);
}
