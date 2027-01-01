// End-of-workout pictures, and "picture packs": a file of pictures that is added to what's
// already in the app, unlike a backup, which replaces everything.
import { base64ToBlob, blobToBase64, fileStamp, picturesChanged, picturesSaved } from './backup.ts';
import { db } from './db.ts';
import { DATA_FILE_EXT, DATA_FILE_TYPE, saveFile } from './files.ts';
import { shrinkImage } from './images.ts';
import { setOf, type InSet } from './photoSets.ts';
import type { VictoryPicture } from './types.ts';

export interface PackPicture {
  type: string;
  data: string;
}

export interface PicturePack {
  app: 'lift-tracker';
  kind: 'pictures';
  version: 1;
  victory: PackPicture[];
  /** Exercise photos, matched to exercises by name. */
  exercisePhotos: (PackPicture & InSet & { exercise: string })[];
}

export interface PackResult {
  victoryAdded: number;
  photosAdded: number;
  skipped: number;
  unmatched: string[];
}

export const getVictory = (): Promise<VictoryPicture[]> => db.victory.toArray();

export async function addVictory(files: Blob[]): Promise<number> {
  const blobs = await Promise.all(files.map((f) => shrinkImage(f)));
  await db.victory.bulkAdd(blobs.map((blob) => ({ addedAt: Date.now(), blob })));
  if (blobs.length) await picturesChanged();
  return blobs.length;
}

export async function removeVictory(id: number): Promise<void> {
  await db.victory.delete(id);
  await picturesChanged();
}

export async function randomVictory(): Promise<Blob | null> {
  const keys = await db.victory.toCollection().primaryKeys();
  if (keys.length === 0) return null;
  return (await db.victory.get(keys[Math.floor(Math.random() * keys.length)]))?.blob ?? null;
}

/** Small JPEGs are kept as they are, so a picture saved from the app comes back byte for byte. */
const prepare = (b: Blob) => (b.type === 'image/jpeg' && b.size < 400_000 ? Promise.resolve(b) : shrinkImage(b));

/** A quick fingerprint, to skip pictures that are already in the app. */
async function fingerprint(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let h = 2166136261;
  for (let i = 0; i < bytes.length; i++) h = Math.imul(h ^ bytes[i], 16777619);
  return `${bytes.length}:${h >>> 0}`;
}

export async function savePicturePack(): Promise<boolean> {
  const [victory, photos, exercises] = await Promise.all([db.victory.toArray(), db.photos.orderBy('exerciseId').toArray(), db.exercises.toArray()]);
  const nameById = new Map(exercises.map((e) => [e.id!, e.name]));
  const pic = async (b: Blob): Promise<PackPicture> => ({ type: b.type || 'image/jpeg', data: await blobToBase64(b) });
  const pack: PicturePack = {
    app: 'lift-tracker',
    kind: 'pictures',
    version: 1,
    victory: await Promise.all(victory.map((v) => pic(v.blob))),
    exercisePhotos: await Promise.all(
      [...photos].sort((a, b) => a.exerciseId - b.exerciseId || a.position - b.position).map(async (p) => ({ exercise: nameById.get(p.exerciseId) ?? '', ...setOf(p), ...(await pic(p.blob)) })),
    ),
  };
  const blob = new Blob([JSON.stringify(pack)], { type: DATA_FILE_TYPE });
  if ((await saveFile(blob, `lift-tracker-pictures-${fileStamp(Date.now())}${DATA_FILE_EXT}`)) === 'cancelled') return false;
  await picturesSaved();
  return true;
}

export function parsePicturePack(text: string): PicturePack {
  let p: PicturePack;
  try {
    p = JSON.parse(text);
  } catch {
    throw new Error("This file isn't a Lift Tracker picture pack.");
  }
  if (p?.app !== 'lift-tracker' || p.kind !== 'pictures' || !Array.isArray(p.victory) || !Array.isArray(p.exercisePhotos))
    throw new Error("This file isn't a Lift Tracker picture pack.");
  return p;
}

/** Adds end-of-workout pictures from a file, leaving out any already in the app. Returns how many were added. */
export async function addNewVictory(pictures: PackPicture[]): Promise<number> {
  const seen = new Set(await Promise.all((await db.victory.toArray()).map((v) => fingerprint(v.blob))));
  let added = 0;
  for (const p of pictures) {
    const blob = await prepare(base64ToBlob(p.data, p.type));
    const fp = await fingerprint(blob);
    if (seen.has(fp)) continue;
    seen.add(fp);
    await db.victory.add({ addedAt: Date.now(), blob });
    added++;
  }
  return added;
}

/** Adds the pack's pictures, skipping any already in the app. Exercise photos go to exercises with the same name. */
export async function addPicturePack(pack: PicturePack): Promise<PackResult> {
  const result: PackResult = { victoryAdded: 0, photosAdded: 0, skipped: 0, unmatched: [] };
  // If the phone had no pictures, the pack itself is the saved copy; otherwise the mix is new.
  const hadPictures = (await db.photos.count()) + (await db.victory.count()) > 0;
  const added = await addNewVictory(pack.victory);
  result.victoryAdded = added;
  result.skipped = pack.victory.length - added;

  const exercises = await db.exercises.toArray();
  const idByName = new Map(exercises.map((e) => [e.name.trim().toLowerCase(), e.id!]));

  const photos = await db.photos.toArray();
  const photoPrints = new Set(await Promise.all(photos.map(async (p) => `${p.exerciseId}|${await fingerprint(p.blob)}`)));
  const nextPos = new Map<number, number>();
  for (const p of photos) nextPos.set(p.exerciseId, Math.max(nextPos.get(p.exerciseId) ?? 0, p.position + 1));
  for (const p of pack.exercisePhotos) {
    const exerciseId = idByName.get(p.exercise.trim().toLowerCase());
    if (exerciseId == null) {
      if (!result.unmatched.includes(p.exercise)) result.unmatched.push(p.exercise);
      continue;
    }
    const blob = await prepare(base64ToBlob(p.data, p.type));
    const key = `${exerciseId}|${await fingerprint(blob)}`;
    if (photoPrints.has(key)) {
      result.skipped++;
      continue;
    }
    photoPrints.add(key);
    const position = nextPos.get(exerciseId) ?? 0;
    nextPos.set(exerciseId, position + 1);
    await db.photos.add({ exerciseId, position, ...setOf(p), blob });
    result.photosAdded++;
  }
  if (result.victoryAdded + result.photosAdded > 0) await (hadPictures ? picturesChanged() : picturesSaved());
  return result;
}
